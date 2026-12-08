import { Texture, WebGLRenderTarget, type Object3D, type Mesh, type Scene } from "three";

export function disposeScene(scene: Object3D, ownedResources: readonly (Texture | WebGLRenderTarget)[] = []) {
  const resources = new Set<{ dispose(): void }>();
  const visited = new WeakSet<object>();
  const track = (value: unknown) => {
    if (!value || typeof value !== "object" || visited.has(value)) return;
    visited.add(value);
    if (value instanceof Texture) {
      resources.add(value);
    } else if (value instanceof WebGLRenderTarget) {
      resources.add(value);
      track(value.textures);
      track(value.depthTexture);
    } else if (Array.isArray(value)) {
      value.forEach(track);
    } else if (Object.getPrototypeOf(value) === Object.prototype) {
      Object.values(value).forEach(track);
    }
  };
  ownedResources.forEach(track);
  const world = scene as Scene;
  track(world.background);
  track(world.environment);
  scene.traverse((object) => {
    const mesh = object as Mesh;
    if (mesh.geometry) resources.add(mesh.geometry);
    const materials = Array.isArray(mesh.material) ? [...mesh.material] : [mesh.material];
    if (world.overrideMaterial) materials.push(world.overrideMaterial);
    for (const material of materials) {
      if (!material) continue;
      resources.add(material);
      Object.values(material).forEach(track);
    }
    if ("skeleton" in object) track((object.skeleton as { boneTexture?: Texture })?.boneTexture);
    if ("shadow" in object) track((object as { shadow?: { map?: WebGLRenderTarget | null } }).shadow?.map);
  });
  resources.forEach((resource) => resource.dispose());
}
