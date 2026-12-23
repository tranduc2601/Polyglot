import * as THREE from "three";
import {
  WORLD_BORDER_SEGMENTS,
  VIETNAM_BORDER_RINGS,
  CHINA_BORDER_RINGS,
  UK_BORDER_RINGS,
  US_BORDER_RINGS,
} from "./geo-borders.js";
import { buildBorderPositions } from "./geo-coords.js";
import { sanitizeNightCityLightsTexture } from "./earth-night-sanitize.js";

const EARTH_IMAGE_CACHE = new Map<string, HTMLImageElement>();

export function getCachedEarthImage(name: string): HTMLImageElement | undefined {
  return EARTH_IMAGE_CACHE.get(name);
}

export function cacheEarthImage(name: string, image: unknown): void {
  if (
    typeof HTMLImageElement !== "undefined" &&
    image instanceof HTMLImageElement &&
    image.complete &&
    image.naturalWidth > 0
  ) {
    EARTH_IMAGE_CACHE.set(name, image);
  }
}

export function createCinematicEarth(scene: THREE.Scene, invalidate: () => void) {
  const group = new THREE.Group();
  group.name = "cinematic-earth";
  scene.add(group);
  let disposed = false;
  const textures: THREE.Texture[] = [];
  const loader = new THREE.TextureLoader();
  const isLightTheme = () =>
    typeof document !== "undefined" && document.documentElement.dataset.theme === "light";
  const makeTextureFromImage = (img: HTMLImageElement, color = false) => {
    const tex = new THREE.Texture(img);
    if (color) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    textures.push(tex);
    return tex;
  };
  const load = (
    name: string,
    color = false,
    onReady?: (tex: THREE.Texture) => void,
    onError?: () => void,
  ): THREE.Texture | null => {
    const cached = getCachedEarthImage(name);
    if (cached) {
      const tex = makeTextureFromImage(cached, color);
      onReady?.(tex);
      return tex;
    }
    const texture = loader.load(
      `/textures/${name}`,
      (loaded) => {
        if (disposed) {
          loaded.dispose();
        } else {
          cacheEarthImage(name, loaded.image);
          onReady?.(loaded);
          invalidate();
        }
      },
      undefined,
      () => {
        if (!disposed) {
          onError?.();
        }
      },
    );
    if (color) texture.colorSpace = THREE.SRGBColorSpace;
    textures.push(texture);
    return null;
  };
  const earthMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(0xffffff),
    bumpScale: 0.14,
    roughness: 0.72,
    metalness: 0.08,
    emissive: new THREE.Color(0xfde68a),
    emissiveIntensity: isLightTheme() ? 0.06 : 0.62,
  });
  group.visible = false;
  const earth = new THREE.Mesh(
    new THREE.SphereGeometry(7.2, 72, 48),
    earthMat,
  );
  group.add(earth);
  const cloudUniforms = {
    uMap: { value: null as THREE.Texture | null },
    uOpacity: { value: 0.44 },
  };
  const cloudLayer = new THREE.Mesh(
    new THREE.SphereGeometry(7.26, 56, 36),
    new THREE.ShaderMaterial({
      uniforms: cloudUniforms,
      vertexShader: `
        varying vec2 vUv;
        varying float vPolarFade;
        varying float vLit;
        void main() {
          vUv = uv;
          vec3 nObj = normalize(normal);
          vPolarFade = 1.0 - smoothstep(0.76, 0.94, abs(nObj.y));
          vec3 nWorld = normalize(mat3(modelMatrix) * nObj);
          vLit = 0.62 + 0.38 * max(dot(nWorld, normalize(vec3(-0.32, 0.48, 0.82))), 0.0);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform sampler2D uMap;
        uniform float uOpacity;
        varying vec2 vUv;
        varying float vPolarFade;
        varying float vLit;
        void main() {
          vec4 tex = texture2D(uMap, vUv);
          float alpha = tex.a * uOpacity * vPolarFade;
          if (alpha < 0.01) discard;
          gl_FragColor = vec4(tex.rgb * vLit, alpha);
        }
      `,
      transparent: true,
      depthWrite: false,
    }),
  );
  cloudLayer.visible = false;
  group.add(cloudLayer);
  load(
    "earth-blue-marble.jpg",
    true,
    (loaded) => {
      earthMat.map = loaded;
      earthMat.needsUpdate = true;
      group.visible = true;
    },
    () => {
      earthMat.color.setHex(0x1d4e89);
      earthMat.needsUpdate = true;
      group.visible = true;
      invalidate();
    },
  );
  load("earth-topology.png", false, (loaded) => {
    earthMat.bumpMap = loaded;
    earthMat.needsUpdate = true;
  });
  load("earth-water.png", false, (loaded) => {
    earthMat.roughnessMap = loaded;
    earthMat.needsUpdate = true;
  });
  load("earth-night.jpg", true, (loaded) => {
    const sanitized = sanitizeNightCityLightsTexture(loaded);
    if (sanitized) {
      textures.push(sanitized);
      earthMat.emissiveMap = sanitized;
      earthMat.emissiveIntensity = isLightTheme() ? 0.06 : 0.62;
      earthMat.needsUpdate = true;
    }
  });
  load("earth-clouds.png", false, (loaded) => {
    cloudUniforms.uMap.value = loaded;
    cloudLayer.visible = true;
  });
  const atmosphere = new THREE.Mesh(
    new THREE.SphereGeometry(7.42, 56, 36),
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
          float rim = pow(1.0 - max(dot(normalize(vNormal), normalize(vView)), 0.0), 3.4);
          gl_FragColor = vec4(rimColor, rim * 0.78);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    }),
  );
  group.add(atmosphere);
  const outerAtmosphere = new THREE.Mesh(
    new THREE.SphereGeometry(7.68, 48, 32),
    new THREE.ShaderMaterial({
      uniforms: { rimColor: { value: new THREE.Color(0x60a5fa) } },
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
          float rim = pow(max(0.55 - dot(-normalize(vNormal), normalize(vView)), 0.0), 2.8);
          gl_FragColor = vec4(rimColor, rim * 0.28);
        }`,
      side: THREE.BackSide,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  group.add(outerAtmosphere);
  const vertices = buildBorderPositions(
    WORLD_BORDER_SEGMENTS,
    [VIETNAM_BORDER_RINGS, CHINA_BORDER_RINGS, UK_BORDER_RINGS, US_BORDER_RINGS],
    7.22,
  );
  const borderGeometry = new THREE.BufferGeometry();
  borderGeometry.setAttribute("position", new THREE.BufferAttribute(vertices, 3));
  group.add(new THREE.LineSegments(borderGeometry, new THREE.LineBasicMaterial({color: 0xf43f5e, transparent: true, opacity: 0.22, depthWrite: false})));
  const sunlight = new THREE.DirectionalLight(0xfff9f0, 3.1);
  sunlight.position.set(6, 10, 26);
  scene.add(sunlight);
  const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.35);
  rimLight.position.set(-14, -2, -10);
  scene.add(rimLight);
  const daylightHemi = new THREE.HemisphereLight(0xfaf8f4, 0xdcd8ce, 0.22);
  scene.add(daylightHemi);
  let lastLight = !isLightTheme();
  const syncThemeLighting = () => {
    const light = isLightTheme();
    if (light === lastLight) return;
    lastLight = light;
    daylightHemi.intensity = light ? 1.65 : 0.22;
    sunlight.intensity = light ? 2.15 : 3.1;
    rimLight.color.setHex(light ? 0xeae7e0 : 0x38bdf8);
    rimLight.intensity = light ? 1.25 : 1.35;
    earthMat.emissiveIntensity = light ? 0.06 : 0.62;
    (atmosphere.material as THREE.ShaderMaterial).uniforms.rimColor?.value.setHex(
      light ? 0x9aa4b2 : 0x38bdf8,
    );
    (outerAtmosphere.material as THREE.ShaderMaterial).uniforms.rimColor?.value.setHex(
      light ? 0xb4bcc8 : 0x60a5fa,
    );
  };
  syncThemeLighting();
  return {
    textures,
    resize(aspect: number) {
      const xOffset = aspect > 1 ? Math.min(aspect * 0.45, 0.9) : 0;
      const yOffset = aspect > 1 ? -0.35 : -0.2;
      group.position.set(xOffset, yOffset, -4.4);
      group.scale.setScalar(aspect < 0.85 ? Math.max(0.92, aspect * 1.18) : 1.24);
    },
    update(elapsed: number) {
      syncThemeLighting();
      group.rotation.y = -0.7 + elapsed * 0.055;
      cloudLayer.rotation.y = elapsed * 0.032;
    },
    dispose() { disposed = true; },
  };
}
