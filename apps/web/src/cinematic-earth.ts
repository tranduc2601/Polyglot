import * as THREE from "three";
import {
  WORLD_BORDER_SEGMENTS,
  VIETNAM_BORDER_RINGS,
  CHINA_BORDER_RINGS,
  UK_BORDER_RINGS,
  US_BORDER_RINGS,
} from "./geo-borders.js";
import { buildBorderPositions } from "./geo-coords.js";

export function createCinematicEarth(scene: THREE.Scene, invalidate: () => void) {
  const group = new THREE.Group();
  group.name = "cinematic-earth";
  scene.add(group);
  let disposed = false;
  const textures: THREE.Texture[] = [];
  const loader = new THREE.TextureLoader();
  const load = (name: string, color = false) => {
    const texture = loader.load(
      `/textures/${name}`,
      (loaded) => {
        if (disposed) loaded.dispose();
        else invalidate();
      },
      undefined,
      () => {
        // Fallback softly to base spherical shading on texture failure.
      },
    );
    if (color) texture.colorSpace = THREE.SRGBColorSpace;
    textures.push(texture);
    return texture;
  };
  const day = load("earth-blue-marble.jpg", true);
  const night = load("earth-night.jpg", true);
  const clouds = load("earth-clouds.png");
  const earth = new THREE.Mesh(
    new THREE.SphereGeometry(7.2, 56, 36),
    new THREE.MeshStandardMaterial({
      map: day, roughness: 0.92, emissiveMap: night,
      emissive: new THREE.Color(0xfde68a), emissiveIntensity: 0.45,
    }),
  );
  group.add(earth);
  const cloudLayer = new THREE.Mesh(
    new THREE.SphereGeometry(7.25, 40, 28),
    new THREE.MeshStandardMaterial({map: clouds, transparent: true, opacity: 0.4, depthWrite: false}),
  );
  group.add(cloudLayer);
  const atmosphere = new THREE.Mesh(
    new THREE.SphereGeometry(7.42, 40, 28),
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
  const vertices = buildBorderPositions(
    WORLD_BORDER_SEGMENTS,
    [VIETNAM_BORDER_RINGS, CHINA_BORDER_RINGS, UK_BORDER_RINGS, US_BORDER_RINGS],
    7.22,
  );
  const borderGeometry = new THREE.BufferGeometry();
  borderGeometry.setAttribute("position", new THREE.BufferAttribute(vertices, 3));
  group.add(new THREE.LineSegments(borderGeometry, new THREE.LineBasicMaterial({color: 0xe11d48, transparent: true, opacity: 0.48, depthWrite: false})));
  const sunlight = new THREE.DirectionalLight(0xf8fafc, 2.8);
  sunlight.position.set(-8, 12, 20);
  scene.add(sunlight);
  const rimLight = new THREE.DirectionalLight(0x0ea5e9, 1.2);
  rimLight.position.set(15, -2, -12);
  scene.add(rimLight);
  return {
    textures,
    resize(aspect: number) {
      const xOffset =
        aspect > 1
          ? Math.min(Math.max(aspect * 7.8, 7.2), 18.5)
          : Math.max(aspect * 3.8, 2.2);
      group.position.set(xOffset, -4.5, -9);
      group.scale.setScalar(aspect < 0.85 ? Math.max(0.68, aspect * 0.95) : 1);
    },
    update(elapsed: number) {
      group.rotation.y = -0.7 + elapsed * 0.012;
      cloudLayer.rotation.y = elapsed * 0.008;
    },
    dispose() { disposed = true; },
  };
}
