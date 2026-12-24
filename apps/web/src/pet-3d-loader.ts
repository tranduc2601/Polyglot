import {
  AnimationAction,
  AnimationClip,
  AnimationMixer,
  Box3,
  Group,
  Loader,
  LoadingManager,
  LoopOnce,
  LoopRepeat,
  Mesh,
  MeshStandardMaterial,
  SkinnedMesh,
  TextureLoader,
  Vector3,
} from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import type { PetSpecies, PetStage } from "../../../packages/contracts/pet.js";
import { disposeScene } from "./dispose-scene.js";
import { PET_3D_DEFAULT_CLIP_MAP, type PetClipAction } from "./pet-assets.js";
import {
  patchPetOrganicMaterial,
  setPetShaderNormalization,
  type PetShaderUniformBindings,
} from "./pet-3d-shader.js";

export interface LoadedPetModel {
  group: Group;
  meshes: Mesh[];
  height: number;
  hasSkeletalAnimation: boolean;
  clipNames: string[];
  playClip(action: PetClipAction): boolean;
  updateAnimation(deltaSeconds: number, paused: boolean): void;
  dispose(): void;
}

const sharedLoader = new GLTFLoader();
// Use HTMLImageElement-backed TextureLoader (allowed by CSP img-src 'self' data: blob:)
// instead of ImageBitmapLoader (whose fetch(blob:) is blocked by connect-src 'self').
sharedLoader.register((parser) => {
  const target = parser as unknown as {
    textureLoader: Loader;
    options: { manager: LoadingManager; crossOrigin: string };
  };
  const textureLoader = new TextureLoader(target.options.manager);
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

function findMatchingClip(
  clips: readonly AnimationClip[],
  candidates: readonly string[],
): AnimationClip | undefined {
  for (const cand of candidates) {
    const lc = cand.toLowerCase();
    const exact = clips.find((c) => c.name.trim().toLowerCase() === lc);
    if (exact) return exact;
  }
  for (const cand of candidates) {
    const lc = cand.toLowerCase();
    const partial = clips.find((c) => c.name.toLowerCase().includes(lc));
    if (partial) return partial;
  }
  return undefined;
}

export async function loadNormalizedPetModel(options: {
  url: string;
  targetHeight: number;
  uniforms: PetShaderUniformBindings;
  groundOffsetY?: number;
  facingYaw?: number;
  clipMap?: Record<PetClipAction, readonly string[]>;
  signal?: AbortSignal;
  onProgress?: (ratio: number) => void;
}): Promise<LoadedPetModel> {
  const {
    url,
    targetHeight,
    uniforms,
    groundOffsetY = 0,
    facingYaw = 0,
    clipMap = PET_3D_DEFAULT_CLIP_MAP,
    signal,
    onProgress,
  } = options;

  onProgress?.(0.05);
  const response = await fetch(url, { signal });
  if (!response.ok) {
    throw new Error(`Failed to fetch pet 3D model (${response.status}): ${url}`);
  }
  let buffer: ArrayBuffer;
  const contentLength = Number(response.headers.get("content-length") ?? 0);
  if (response.body && typeof response.body.getReader === "function" && contentLength > 0) {
    const reader = response.body.getReader();
    const chunks: Uint8Array[] = [];
    let received = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        chunks.push(value);
        received += value.byteLength;
        onProgress?.(Math.min(0.85, 0.05 + (received / contentLength) * 0.8));
      }
    }
    const merged = new Uint8Array(received);
    let offset = 0;
    for (const chunk of chunks) {
      merged.set(chunk, offset);
      offset += chunk.byteLength;
    }
    buffer = merged.buffer;
  } else {
    buffer = await response.arrayBuffer();
    onProgress?.(0.85);
  }
  if (signal?.aborted) {
    throw new DOMException("Aborted", "AbortError");
  }

  const gltf = await sharedLoader.parseAsync(buffer, "");
  onProgress?.(0.9);
  if (signal?.aborted) {
    disposeScene(gltf.scene);
    throw new DOMException("Aborted", "AbortError");
  }

  const rootGroup = new Group();
  const modelPivot = new Group();
  const modelNode = gltf.scene;
  modelPivot.add(modelNode);
  rootGroup.add(modelPivot);

  // Measure bounding box and normalize cleanly to pedestal ground (minY = groundOffsetY) & height
  modelNode.updateMatrixWorld(true);
  const box = new Box3().setFromObject(modelNode);
  const size = new Vector3();
  const center = new Vector3();
  box.getSize(size);
  box.getCenter(center);

  const rawHeight = Math.max(size.y, 1e-4);
  const scale = targetHeight / rawHeight;
  modelNode.scale.setScalar(scale);
  modelNode.position.set(
    -center.x * scale,
    -box.min.y * scale + groundOffsetY,
    -center.z * scale,
  );
  setPetShaderNormalization(uniforms, scale, modelNode.position);
  modelPivot.rotation.y = facingYaw;
  rootGroup.updateMatrixWorld(true);

  const meshes: Mesh[] = [];
  modelNode.traverse((obj) => {
    const mesh = obj as Mesh;
    if (!mesh.isMesh) return;
    if (mesh.geometry && !mesh.geometry.getAttribute("normal")) {
      mesh.geometry.computeVertexNormals();
    }
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    mesh.frustumCulled = !(mesh as SkinnedMesh).isSkinnedMesh;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const mat of mats) {
      if (!mat) continue;
      if ("flatShading" in mat && (mat as MeshStandardMaterial).flatShading) {
        (mat as MeshStandardMaterial).flatShading = false;
        mat.needsUpdate = true;
      }
      patchPetOrganicMaterial(mat, uniforms);
    }
    meshes.push(mesh);
  });

  const clips = gltf.animations ?? [];
  const clipNames = clips.map((c) => c.name);
  let mixer: AnimationMixer | null = null;
  const actionsByKind = new Map<PetClipAction, AnimationAction>();
  let currentAction: AnimationAction | null = null;
  let idleAction: AnimationAction | null = null;

  const onMixerFinished = (ev: { action: AnimationAction }) => {
    if (!idleAction || ev.action === idleAction || ev.action !== currentAction) return;
    ev.action.fadeOut(0.25);
    idleAction.reset().setLoop(LoopRepeat, Infinity).fadeIn(0.25).play();
    currentAction = idleAction;
  };

  if (clips.length > 0) {
    // Master v8 skeletal models carry authored 2K eyes + lossless emissiveTexture; disable legacy procedural eye overlay
    uniforms.uEyeEnabled.value = 0;
    mixer = new AnimationMixer(modelNode);
    const idleClip = findMatchingClip(clips, clipMap.idle) ?? clips[0];
    if (idleClip) {
      idleAction = mixer.clipAction(idleClip);
      actionsByKind.set("idle", idleAction);
      idleAction.reset().setLoop(LoopRepeat, Infinity).play();
      currentAction = idleAction;
      mixer.update(0);
    }
    for (const kind of ["pet", "play", "eat", "sleep", "evolve"] as const) {
      const matched = findMatchingClip(clips, clipMap[kind]);
      if (matched) {
        actionsByKind.set(kind, mixer.clipAction(matched));
      }
    }
    mixer.addEventListener("finished", onMixerFinished);
  }

  return {
    group: rootGroup,
    meshes,
    height: targetHeight,
    hasSkeletalAnimation: clips.length > 0,
    clipNames,
    playClip(action: PetClipAction) {
      if (!mixer) return false;
      const next = actionsByKind.get(action);
      if (!next) return false;
      const isLoop = action === "idle" || action === "sleep";
      next.enabled = true;
      next.clampWhenFinished = false;
      next
        .reset()
        .setLoop(isLoop ? LoopRepeat : LoopOnce, isLoop ? Infinity : 1)
        .setEffectiveTimeScale(1)
        .setEffectiveWeight(1)
        .play();
      if (currentAction && currentAction !== next) {
        currentAction.crossFadeTo(next, 0.25, false);
      }
      currentAction = next;
      return true;
    },
    updateAnimation(deltaSeconds: number, paused: boolean) {
      if (!mixer || paused || deltaSeconds <= 0) return;
      mixer.update(deltaSeconds);
    },
    dispose() {
      if (mixer) {
        mixer.removeEventListener("finished", onMixerFinished);
        mixer.stopAllAction();
        mixer.uncacheRoot(modelNode);
      }
      disposeScene(rootGroup);
    },
  };
}
