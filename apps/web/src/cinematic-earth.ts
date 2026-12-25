import {
  AdditiveBlending,
  BackSide,
  BufferAttribute,
  BufferGeometry,
  Color,
  DirectionalLight,
  Group,
  HemisphereLight,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshStandardMaterial,
  SRGBColorSpace,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  Texture,
  TextureLoader,
} from "three";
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

export type CinematicEarthVariant = "home" | "catalog" | "course" | "general" | "auth";

export interface CinematicEarthFraming {
  x: number;
  y: number;
  z: number;
  scale: number;
}

export function getCinematicEarthFraming(
  aspect: number,
  variant: CinematicEarthVariant = "home",
): CinematicEarthFraming {
  if (variant === "auth") {
    if (aspect > 1) {
      return {
        x: Math.min(aspect * 2.05, 3.6),
        y: -0.45,
        z: -1.1,
        scale: 1.48,
      };
    }
    return {
      x: 0,
      y: 0.4,
      z: -2.4,
      scale: Math.max(1.06, aspect * 1.26),
    };
  }
  const xOffset = aspect > 1 ? Math.min(aspect * 0.45, 0.9) : 0;
  const yOffset = aspect > 1 ? -0.35 : -0.2;
  return {
    x: xOffset,
    y: yOffset,
    z: -4.4,
    scale: aspect < 0.85 ? Math.max(0.92, aspect * 1.18) : 1.24,
  };
}

export function createCinematicEarth(scene: Scene, invalidate: () => void) {
  const group = new Group();
  group.name = "cinematic-earth";
  scene.add(group);
  let disposed = false;
  const textures: Texture[] = [];
  const loader = new TextureLoader();
  const isLightTheme = () =>
    typeof document !== "undefined" && document.documentElement.dataset.theme === "light";
  const makeTextureFromImage = (img: HTMLImageElement, color = false) => {
    const tex = new Texture(img);
    if (color) tex.colorSpace = SRGBColorSpace;
    tex.needsUpdate = true;
    textures.push(tex);
    return tex;
  };
  const load = (
    name: string,
    color = false,
    onReady?: (tex: Texture) => void,
    onError?: () => void,
  ): Texture | null => {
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
    if (color) texture.colorSpace = SRGBColorSpace;
    textures.push(texture);
    return null;
  };
  const earthMat = new MeshStandardMaterial({
    color: new Color(0xffffff),
    bumpScale: 0.14,
    roughness: 0.72,
    metalness: 0.08,
    emissive: new Color(0xfde68a),
    emissiveIntensity: isLightTheme() ? 0.06 : 0.62,
  });
  group.visible = false;
  const earth = new Mesh(
    new SphereGeometry(7.2, 72, 48),
    earthMat,
  );
  group.add(earth);
  const cloudUniforms = {
    uMap: { value: null as Texture | null },
    uOpacity: { value: 0.44 },
  };
  const cloudLayer = new Mesh(
    new SphereGeometry(7.26, 56, 36),
    new ShaderMaterial({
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
  const atmosphere = new Mesh(
    new SphereGeometry(7.42, 56, 36),
    new ShaderMaterial({
      uniforms: {rimColor: {value: new Color(0x38bdf8)}},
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
      transparent: true, depthWrite: false, blending: AdditiveBlending,
    }),
  );
  group.add(atmosphere);
  const outerAtmosphere = new Mesh(
    new SphereGeometry(7.68, 48, 32),
    new ShaderMaterial({
      uniforms: { rimColor: { value: new Color(0x60a5fa) } },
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
      side: BackSide,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
    }),
  );
  group.add(outerAtmosphere);
  const vertices = buildBorderPositions(
    WORLD_BORDER_SEGMENTS,
    [VIETNAM_BORDER_RINGS, CHINA_BORDER_RINGS, UK_BORDER_RINGS, US_BORDER_RINGS],
    7.22,
  );
  const borderGeometry = new BufferGeometry();
  borderGeometry.setAttribute("position", new BufferAttribute(vertices, 3));
  group.add(new LineSegments(borderGeometry, new LineBasicMaterial({color: 0xf43f5e, transparent: true, opacity: 0.22, depthWrite: false})));
  const sunlight = new DirectionalLight(0xfff9f0, 3.1);
  sunlight.position.set(6, 10, 26);
  scene.add(sunlight);
  const rimLight = new DirectionalLight(0x38bdf8, 1.35);
  rimLight.position.set(-14, -2, -10);
  scene.add(rimLight);
  const daylightHemi = new HemisphereLight(0xfaf8f4, 0xdcd8ce, 0.22);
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
    (atmosphere.material as ShaderMaterial).uniforms.rimColor?.value.setHex(
      light ? 0x9aa4b2 : 0x38bdf8,
    );
    (outerAtmosphere.material as ShaderMaterial).uniforms.rimColor?.value.setHex(
      light ? 0xb4bcc8 : 0x60a5fa,
    );
  };
  syncThemeLighting();
  let lastAspect = 1.6;
  let activeVariant: CinematicEarthVariant = "home";
  const applyFraming = (aspect: number, variant: CinematicEarthVariant) => {
    lastAspect = aspect;
    activeVariant = variant;
    const f = getCinematicEarthFraming(aspect, variant);
    group.position.set(f.x, f.y, f.z);
    group.scale.setScalar(f.scale);
  };
  return {
    textures,
    resize(aspect: number, variant: CinematicEarthVariant = activeVariant) {
      applyFraming(aspect, variant);
    },
    setVariant(variant: CinematicEarthVariant) {
      applyFraming(lastAspect, variant);
      invalidate();
    },
    update(elapsed: number) {
      syncThemeLighting();
      group.rotation.y = -0.7 + elapsed * 0.055;
      cloudLayer.rotation.y = elapsed * 0.032;
    },
    dispose() { disposed = true; },
  };
}
