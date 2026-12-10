import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import type { PetSpecies, PetStage } from "../../../packages/contracts/pet.js";
import { disposeScene } from "./dispose-scene.js";
import {
  patchPetOrganicMaterial,
  type PetShaderUniformBindings,
} from "./pet-3d-shader.js";

export interface LoadedPetModel {
  group: THREE.Group;
  meshes: THREE.Mesh[];
  height: number;
  dispose(): void;
}

const sharedLoader = new GLTFLoader();
// Use HTMLImageElement-backed TextureLoader (allowed by CSP img-src 'self' data: blob:)
// instead of ImageBitmapLoader (whose fetch(blob:) is blocked by connect-src 'self').
sharedLoader.register((parser) => {
  const target = parser as unknown as {
    textureLoader: THREE.Loader;
    options: { manager: THREE.LoadingManager; crossOrigin: string };
  };
  const textureLoader = new THREE.TextureLoader(target.options.manager);
  textureLoader.setCrossOrigin(target.options.crossOrigin);
  target.textureLoader = textureLoader;
  return { name: "polyglot-csp-safe-textures" };
});
let cachedManifestKeys: Set<string> | null = null;
let inflightManifestPromise: Promise<Set<string>> | null = null;

export function resetPetModelManifestCache(): void {
  cachedManifestKeys = null;
  inflightManifestPromise = null;
}

async function fetchManifestKeys(): Promise<Set<string>> {
  if (cachedManifestKeys) return cachedManifestKeys;
  if (typeof window === "undefined" || typeof fetch !== "function") {
    return new Set();
  }
  if (!inflightManifestPromise) {
    inflightManifestPromise = fetch("/pets/models/manifest.json", {
      cache: "no-cache",
    })
      .then(async (res) => {
        if (!res.ok) return new Set<string>();
        const data = (await res.json()) as { models?: Record<string, unknown> };
        const keys = new Set(Object.keys(data?.models ?? {}));
        cachedManifestKeys = keys;
        return keys;
      })
      .catch(() => new Set<string>())
      .finally(() => {
        inflightManifestPromise = null;
      });
  }
  return inflightManifestPromise;
}

export async function isPetModelAvailable(
  species: PetSpecies,
  stage: PetStage,
  signal?: AbortSignal,
): Promise<boolean> {
  if (signal?.aborted) return false;
  const keys = await fetchManifestKeys();
  if (signal?.aborted) return false;
  return keys.has(`${species}-${stage}`);
}

export async function loadNormalizedPetModel(options: {
  url: string;
  targetHeight: number;
  uniforms: PetShaderUniformBindings;
  signal?: AbortSignal;
}): Promise<LoadedPetModel> {
  const { url, targetHeight, uniforms, signal } = options;

  const response = await fetch(url, { signal });
  if (!response.ok) {
    throw new Error(`Failed to fetch pet 3D model (${response.status}): ${url}`);
  }
  const buffer = await response.arrayBuffer();
  if (signal?.aborted) {
    throw new DOMException("Aborted", "AbortError");
  }

  const gltf = await sharedLoader.parseAsync(buffer, "");
  if (signal?.aborted) {
    disposeScene(gltf.scene);
    throw new DOMException("Aborted", "AbortError");
  }

  const rootGroup = new THREE.Group();
  const modelNode = gltf.scene;
  rootGroup.add(modelNode);

  // Measure bounding box and normalize to canonical pedestal ground (minY = 0) & height
  const box = new THREE.Box3().setFromObject(modelNode);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  const rawHeight = Math.max(size.y, 1e-4);
  const scale = targetHeight / rawHeight;
  modelNode.scale.setScalar(scale);
  modelNode.position.set(
    -center.x * scale,
    -box.min.y * scale,
    -center.z * scale,
  );
  rootGroup.updateMatrixWorld(true);

  const rootInverse = new THREE.Matrix4().copy(rootGroup.matrixWorld).invert();
  const bakedMeshes: THREE.Mesh[] = [];
  rootGroup.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    const relMatrix = new THREE.Matrix4().multiplyMatrices(rootInverse, mesh.matrixWorld);
    mesh.geometry.applyMatrix4(relMatrix);
    mesh.geometry.computeBoundingBox();
    mesh.geometry.computeBoundingSphere();
    mesh.position.set(0, 0, 0);
    mesh.rotation.set(0, 0, 0);
    mesh.scale.set(1, 1, 1);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.frustumCulled = true;
    bakedMeshes.push(mesh);
  });

  // Re-parent baked meshes directly at identity under rootGroup so shader transformed/position equals exact normalized coords
  rootGroup.remove(modelNode);
  for (const mesh of bakedMeshes) {
    rootGroup.add(mesh);
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const mat of mats) {
      if (mat) {
        patchPetOrganicMaterial(mat, uniforms);
      }
    }
  }
  const meshes = bakedMeshes;

  return {
    group: rootGroup,
    meshes,
    height: targetHeight,
    dispose() {
      disposeScene(rootGroup);
    },
  };
}
