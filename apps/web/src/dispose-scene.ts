import { Texture, type Object3D, type Mesh } from "three";

export function disposeScene(scene: Object3D, ownedTextures: readonly Texture[] = []) {
  const resources = new Set<{ dispose(): void }>(ownedTextures);
  scene.traverse((object) => {
    const mesh = object as Mesh;
    if (mesh.geometry) resources.add(mesh.geometry);
    const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const material of materials) {
      if (!material) continue;
      resources.add(material);
      for (const value of Object.values(material)) {
        if (value instanceof Texture) resources.add(value);
      }
    }
  });
  resources.forEach((resource) => resource.dispose());
}
