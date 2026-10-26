import * as THREE from "three";
import { WORLD_BORDER_SEGMENTS } from "./geo-borders.js";

export function createCinematicEarth(scene: THREE.Scene, invalidate: () => void) {
  const group = new THREE.Group();
  group.name = "cinematic-earth";
  scene.add(group);
  let disposed = false;
  const textures: THREE.Texture[] = [];
  const loader = new THREE.TextureLoader();
  const load = (name: string, color = false) => {
    const texture = loader.load(`/textures/${name}`, (loaded) => {
      if (disposed) loaded.dispose();
      else invalidate();
    });
    if (color) texture.colorSpace = THREE.SRGBColorSpace;
    textures.push(texture);
    return texture;
  };
  const day = load("earth-blue-marble.jpg", true);
  const night = load("earth-night.jpg", true);
  const clouds = load("earth-clouds.png");
  const earth = new THREE.Mesh(
    new THREE.SphereGeometry(7.2, 96, 64),
    new THREE.MeshStandardMaterial({
      map: day, roughness: 0.92, emissiveMap: night,
      emissive: new THREE.Color(0xfde68a), emissiveIntensity: 0.45,
    }),
  );
  group.add(earth);
  const cloudLayer = new THREE.Mesh(
    new THREE.SphereGeometry(7.25, 64, 48),
    new THREE.MeshStandardMaterial({map: clouds, transparent: true, opacity: 0.4, depthWrite: false}),
  );
  group.add(cloudLayer);
  const atmosphere = new THREE.Mesh(
    new THREE.SphereGeometry(7.42, 64, 48),
    new THREE.ShaderMaterial({
      uniforms: {rimColor: {value: new THREE.Color(0x38bdf8)}},
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vView;
        void main() {
          vec4 viewPosition = modelViewMatrix * vec4(position, 1.0);
          vNormal = normalize(normalMatrix * normal);
          vView = -viewPosition.xyz;
          gl_Position = projectionMatrix * viewPosition;
        }`,
      fragmentShader: `
        uniform vec3 rimColor;
        varying vec3 vNormal;
        varying vec3 vView;
        void main() {
          float rim = pow(1.0 - max(dot(normalize(vNormal), normalize(vView)), 0.0), 3.5);
          gl_FragColor = vec4(rimColor, rim * 0.85);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    }),
  );
  group.add(atmosphere);
  const vertices: number[] = [];
  for (let i = 0; i < WORLD_BORDER_SEGMENTS.length; i += 2) {
    const lng = THREE.MathUtils.degToRad(WORLD_BORDER_SEGMENTS[i]!);
    const lat = THREE.MathUtils.degToRad(WORLD_BORDER_SEGMENTS[i + 1]!);
    vertices.push(-7.22 * Math.cos(lat) * Math.cos(lng), 7.22 * Math.sin(lat), 7.22 * Math.cos(lat) * Math.sin(lng));
  }
  const borderGeometry = new THREE.BufferGeometry();
  borderGeometry.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
  group.add(new THREE.LineSegments(borderGeometry, new THREE.LineBasicMaterial({color: 0xf59e0b, transparent: true, opacity: 0.48, depthWrite: false})));
  const sunlight = new THREE.DirectionalLight(0xf8fafc, 2.8);
  sunlight.position.set(-8, 12, 20);
  scene.add(sunlight);
  const rimLight = new THREE.DirectionalLight(0x0ea5e9, 1.2);
  rimLight.position.set(15, -2, -12);
  scene.add(rimLight);
  return {
    textures,
    resize(aspect: number) {
      group.position.set(aspect > 1 ? Math.min(aspect * 8, 15) : 2, -4.5, -9);
      group.scale.setScalar(aspect < 0.8 ? 0.85 : 1);
    },
    update(elapsed: number) {
      group.rotation.y = -0.7 + elapsed * 0.012;
      cloudLayer.rotation.y = elapsed * 0.008;
    },
    dispose() { disposed = true; },
  };
}
