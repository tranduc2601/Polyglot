import {
  AdditiveBlending,
  BackSide,
  BufferAttribute,
  BufferGeometry,
  Camera,
  CanvasTexture,
  Color,
  DirectionalLight,
  DoubleSide,
  Euler,
  Group,
  HemisphereLight,
  LineBasicMaterial,
  LineSegments,
  LoadingManager,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Quaternion,
  Raycaster,
  RingGeometry,
  SRGBColorSpace,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  Texture,
  TextureLoader,
  Vector3,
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
import { reportLoadingProgress } from "./loading-progress.js";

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

export type CinematicEarthVariant =
  | "home"
  | "spatial-home"
  | "catalog"
  | "course"
  | "general"
  | "auth";

export type CinematicAuthMode = "login" | "signup" | "";

export type EarthBeaconCountry = "en" | "zh" | "vi";

export interface EarthBeaconDefinition {
  code: EarthBeaconCountry;
  tag: string;
  lat: number;
  lng: number;
  color: number;
  halo: number;
}

export const EARTH_BEACON_COUNTRIES: Record<EarthBeaconCountry, EarthBeaconDefinition> = {
  en: {
    code: "en",
    tag: "UK",
    lat: 54.0,
    lng: -2.0,
    color: 0x38bdf8,
    halo: 0x7dd3fc,
  },
  zh: {
    code: "zh",
    tag: "CN",
    lat: 35.0,
    lng: 104.0,
    color: 0xf43f5e,
    halo: 0xfb7185,
  },
  vi: {
    code: "vi",
    tag: "VN",
    lat: 16.0,
    lng: 108.0,
    color: 0xf43f5e,
    halo: 0xfda4af,
  },
};

export function latLngToXYZ(lat: number, lng: number, radius: number): Vector3 {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lng + 180) * (Math.PI / 180);
  return new Vector3(
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta),
  );
}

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
        x: Math.min(aspect * 1.85, 3.1),
        y: -0.35,
        z: -3.6,
        scale: 1.28,
      };
    }
    return {
      x: 0,
      y: 0.3,
      z: -3.4,
      scale: Math.max(1.02, aspect * 1.18),
    };
  }
  if (variant === "spatial-home") {
    return {
      x: 0,
      y: aspect > 1 ? -0.08 : 0.14,
      z: -1.6,
      scale: aspect < 0.85 ? Math.max(0.84, aspect * 1.08) : 1.06,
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

const AXIS_Y = new Vector3(0, 1, 0);
const AXIS_X = new Vector3(1, 0, 0);
const SCRATCH_QY = new Quaternion();
const SCRATCH_QX = new Quaternion();
const SCRATCH_DELTA = new Quaternion();
const SCRATCH_EULER = new Euler(0, 0, 0, "YXZ");
const SCRATCH_WORLD_POS = new Vector3();
const SCRATCH_WORLD_NORM = new Vector3();
const SCRATCH_TO_CAM = new Vector3();
const SCRATCH_PROJ = new Vector3();

function createCountryFocusQuaternion(lat: number, lng: number): Quaternion {
  const v = latLngToXYZ(lat, lng, 1.0).normalize();
  const h = Math.hypot(v.x, v.z);
  const yaw = Math.atan2(-v.x, v.z);
  const pitch = Math.max(-0.44, Math.min(0.44, Math.atan2(v.y, h)));
  const qYaw = new Quaternion().setFromAxisAngle(AXIS_Y, yaw);
  const qPitch = new Quaternion().setFromAxisAngle(AXIS_X, pitch);
  return qPitch.multiply(qYaw).normalize();
}

export interface CinematicEarthOptions {
  onAssetsReady?: () => void;
  mobile?: boolean;
}

export function createCinematicEarth(
  scene: Scene,
  invalidate: () => void,
  options?: CinematicEarthOptions,
) {
  const group = new Group();
  group.name = "cinematic-earth";
  scene.add(group);
  let disposed = false;
  const textures: Texture[] = [];
  const loadingManager = new LoadingManager();
  let pendingLoads = 0;
  let readyNotified = false;
  const notifyReady = () => {
    if (disposed || readyNotified) return;
    readyNotified = true;
    reportLoadingProgress("world3d", 0.94, "shaders", true);
    options?.onAssetsReady?.();
  };
  loadingManager.onProgress = (_url, loaded, total) => {
    if (disposed || total <= 0) return;
    const ratio = Math.min(0.9, Math.max(0.15, (loaded / total) * 0.9));
    reportLoadingProgress("world3d", ratio, "assets", true);
  };
  loadingManager.onLoad = () => {
    notifyReady();
  };
  const loader = new TextureLoader(loadingManager);
  const createFallbackRoughnessTexture = (): CanvasTexture | null => {
    if (typeof document === "undefined") return null;
    const W = 512;
    const H = 256;
    const roughCanvas = document.createElement("canvas");
    roughCanvas.width = W;
    roughCanvas.height = H;
    const roughCtx = roughCanvas.getContext("2d");
    if (!roughCtx) return null;
    roughCtx.fillStyle = "#020202";
    roughCtx.fillRect(0, 0, W, H);
    const tex = new CanvasTexture(roughCanvas);
    textures.push(tex);
    return tex;
  };
  const isLightTheme = () =>
    typeof document !== "undefined" && document.documentElement?.dataset?.theme === "light";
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
    pendingLoads += 1;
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
  const mobileDetail = Boolean(options?.mobile);
  const EARTH_RADIUS = 7.2;
  const earthMat = new MeshStandardMaterial({
    color: new Color(0x1d4e89),
    bumpScale: 0.14,
    roughness: 0.72,
    metalness: 0.08,
    emissive: new Color(0xfde68a),
    emissiveIntensity: isLightTheme() ? 0.06 : 0.62,
  });
  group.visible = true;
  const earth = new Mesh(
    new SphereGeometry(EARTH_RADIUS, mobileDetail ? 40 : 72, mobileDetail ? 28 : 48),
    earthMat,
  );
  group.add(earth);
  const cloudUniforms = {
    uMap: { value: null as Texture | null },
    uOpacity: { value: 0.44 },
  };
  const cloudLayer = new Mesh(
    new SphereGeometry(7.26, mobileDetail ? 28 : 56, mobileDetail ? 20 : 36),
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
  const loadWithFallback = (
    primaryName: string,
    fallbackName: string,
    color: boolean,
    onReady: (tex: Texture) => void,
    onFinalError?: () => void,
  ) => {
    load(primaryName, color, onReady, () => {
      load(fallbackName, color, onReady, onFinalError);
    });
  };
  loadWithFallback(
    "earth-blue-marble.webp",
    "earth-blue-marble.jpg",
    true,
    (loaded) => {
      earthMat.color.setHex(0xffffff);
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
  loadWithFallback("earth-topology.webp", "earth-topology.png", false, (loaded) => {
    earthMat.bumpMap = loaded;
    earthMat.needsUpdate = true;
  });
  loadWithFallback(
    "earth-water.webp",
    "earth-water.png",
    false,
    (loaded) => {
      earthMat.roughnessMap = loaded;
      earthMat.needsUpdate = true;
    },
    () => {
      const fallback = createFallbackRoughnessTexture();
      if (fallback && !earthMat.roughnessMap) {
        earthMat.roughnessMap = fallback;
        earthMat.needsUpdate = true;
        invalidate();
      }
    },
  );
  loadWithFallback("earth-night.webp", "earth-night.jpg", true, (loaded) => {
    window.setTimeout(() => {
      if (disposed) return;
      const sanitized = sanitizeNightCityLightsTexture(loaded, mobileDetail ? 256 : 1024);
      if (sanitized) {
        textures.push(sanitized);
        earthMat.emissiveMap = sanitized;
        earthMat.emissiveIntensity = isLightTheme() ? 0.06 : 0.62;
        earthMat.needsUpdate = true;
        invalidate();
      }
    }, 0);
  });
  loadWithFallback("earth-clouds.webp", "earth-clouds.png", false, (loaded) => {
    cloudUniforms.uMap.value = loaded;
    cloudLayer.visible = true;
  });
  const atmosphere = new Mesh(
    new SphereGeometry(7.42, mobileDetail ? 28 : 56, mobileDetail ? 20 : 36),
    new ShaderMaterial({
      uniforms: { rimColor: { value: new Color(0x38bdf8) } },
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
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
    }),
  );
  group.add(atmosphere);
  const outerAtmosphere = new Mesh(
    new SphereGeometry(7.68, mobileDetail ? 24 : 48, mobileDetail ? 16 : 32),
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
  group.add(
    new LineSegments(
      borderGeometry,
      new LineBasicMaterial({ color: 0xf43f5e, transparent: true, opacity: 0.22, depthWrite: false }),
    ),
  );

  const buildCountryHighlight = (rings: [number, number][][], color: number) => {
    const pts: number[] = [];
    for (const ring of rings) {
      for (let i = 0; i < ring.length; i++) {
        const p1 = ring[i]!;
        const p2 = ring[(i + 1) % ring.length]!;
        const v1 = latLngToXYZ(p1[1], p1[0], 7.235);
        const v2 = latLngToXYZ(p2[1], p2[0], 7.235);
        pts.push(v1.x, v1.y, v1.z, v2.x, v2.y, v2.z);
      }
    }
    const geo = new BufferGeometry();
    geo.setAttribute("position", new BufferAttribute(new Float32Array(pts), 3));
    const mat = new LineBasicMaterial({
      color,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    });
    return new LineSegments(geo, mat);
  };

  const highlightBorders: Record<EarthBeaconCountry, LineSegments> = {
    vi: buildCountryHighlight(VIETNAM_BORDER_RINGS, 0xfb7185),
    zh: buildCountryHighlight(CHINA_BORDER_RINGS, 0xf43f5e),
    en: buildCountryHighlight([...UK_BORDER_RINGS, ...US_BORDER_RINGS], 0x38bdf8),
  };
  for (const line of Object.values(highlightBorders)) {
    line.visible = false;
    group.add(line);
  }

  const beaconsGroup = new Group();
  beaconsGroup.name = "orbital-country-beacons";
  beaconsGroup.visible = false;
  group.add(beaconsGroup);

  const beacons: Array<{
    code: EarthBeaconCountry;
    root: Group;
    core: Mesh;
    innerRing: Mesh;
    pulseRing: Mesh;
    hitSphere: Mesh;
    localPos: Vector3;
  }> = [];

  for (const def of Object.values(EARTH_BEACON_COUNTRIES)) {
    const root = new Group();
    const localPos = latLngToXYZ(def.lat, def.lng, EARTH_RADIUS + 0.045);
    const normal = localPos.clone().normalize();
    root.position.copy(localPos);
    root.quaternion.setFromUnitVectors(AXIS_Y, normal);

    const core = new Mesh(
      new SphereGeometry(0.13, 18, 18),
      new MeshBasicMaterial({ color: 0xffffff }),
    );
    core.position.y = 0.05;
    core.userData = { beaconCountry: def.code };

    const glowCore = new Mesh(
      new SphereGeometry(0.21, 18, 18),
      new MeshBasicMaterial({
        color: def.color,
        transparent: true,
        opacity: 0.58,
        blending: AdditiveBlending,
        depthWrite: false,
      }),
    );
    glowCore.position.y = 0.05;

    const innerRing = new Mesh(
      new RingGeometry(0.21, 0.30, 32),
      new MeshBasicMaterial({
        color: def.halo,
        side: DoubleSide,
        transparent: true,
        opacity: 0.88,
        depthWrite: false,
      }),
    );
    innerRing.rotation.x = -Math.PI / 2;
    innerRing.position.y = 0.025;

    const pulseRing = new Mesh(
      new RingGeometry(0.32, 0.43, 36),
      new MeshBasicMaterial({
        color: def.color,
        side: DoubleSide,
        transparent: true,
        opacity: 0.52,
        blending: AdditiveBlending,
        depthWrite: false,
      }),
    );
    pulseRing.rotation.x = -Math.PI / 2;
    pulseRing.position.y = 0.02;

    const hitSphere = new Mesh(
      new SphereGeometry(0.76, 12, 12),
      new MeshBasicMaterial({ visible: false }),
    );
    hitSphere.position.y = 0.08;
    hitSphere.userData = { beaconCountry: def.code };

    root.add(core, glowCore, innerRing, pulseRing, hitSphere);
    beaconsGroup.add(root);
    beacons.push({ code: def.code, root, core, innerRing, pulseRing, hitSphere, localPos });
  }

  const sunlight = new DirectionalLight(0xfff9f0, 3.1);
  sunlight.position.set(6, 10, 26);
  scene.add(sunlight);
  const rimLight = new DirectionalLight(0x38bdf8, 1.35);
  rimLight.position.set(-14, -2, -10);
  scene.add(rimLight);
  const daylightHemi = new HemisphereLight(0xfaf8f4, 0xdcd8ce, 0.22);
  scene.add(daylightHemi);
  let lastLight = !isLightTheme();
  let lastCalmApplied = -1;
  let calmFactor = 0;
  const syncThemeLighting = () => {
    const light = isLightTheme();
    if (light === lastLight && Math.abs(calmFactor - lastCalmApplied) < 0.002) return;
    lastLight = light;
    lastCalmApplied = calmFactor;
    const sunCalm = 1 - (light ? 0.08 : 0.16) * calmFactor;
    const rimCalm = 1 - 0.14 * calmFactor;
    const emissiveCalm = 1 - 0.18 * calmFactor;
    daylightHemi.intensity = light ? 1.65 : 0.22;
    sunlight.intensity = (light ? 2.15 : 3.1) * sunCalm;
    rimLight.color.setHex(light ? 0xeae7e0 : 0x38bdf8);
    rimLight.intensity = (light ? 1.25 : 1.35) * rimCalm;
    earthMat.emissiveIntensity = (light ? 0.06 : 0.62) * emissiveCalm;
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
  let targetFraming = getCinematicEarthFraming(lastAspect, activeVariant);
  let initializedFraming = false;
  let focusCountry: EarthBeaconCountry = "en";
  let hoveredCountry: EarthBeaconCountry | null = null;
  let autoRotate = true;
  let focusHoldRemaining = 0;
  let authMode: CinematicAuthMode = "";
  let authInputFocused = false;
  let authAngularImpulse = 0;
  let currentTiltX = 0;
  let targetTiltX = 0;
  const baseQuaternion = new Quaternion().setFromAxisAngle(AXIS_Y, -0.7);
  const targetQuaternion = baseQuaternion.clone();
  group.quaternion.copy(baseQuaternion);

  const syncVariantMode = (variant: CinematicEarthVariant) => {
    const isSpatialHome = variant === "spatial-home";
    beaconsGroup.visible = isSpatialHome;
    if (variant !== "auth") {
      authMode = "";
      authInputFocused = false;
      authAngularImpulse = 0;
      targetTiltX = 0;
    }
    if (isSpatialHome) {
      const def = EARTH_BEACON_COUNTRIES[focusCountry];
      targetQuaternion.copy(createCountryFocusQuaternion(def.lat, def.lng));
      focusHoldRemaining = 0.65;
    } else {
      focusHoldRemaining = 0;
    }
    autoRotate = true;
  };

  const applyFraming = (aspect: number, variant: CinematicEarthVariant, immediate = false) => {
    const variantChanged = variant !== activeVariant;
    lastAspect = aspect;
    activeVariant = variant;
    targetFraming = getCinematicEarthFraming(aspect, variant);
    if (immediate || !initializedFraming) {
      initializedFraming = true;
      group.position.set(targetFraming.x, targetFraming.y, targetFraming.z);
      group.scale.setScalar(targetFraming.scale);
      syncVariantMode(variant);
    } else if (variantChanged) {
      syncVariantMode(variant);
    }
  };

  if (pendingLoads === 0) {
    queueMicrotask(notifyReady);
  }

  return {
    textures,
    resize(aspect: number, variant: CinematicEarthVariant = activeVariant) {
      applyFraming(aspect, variant, !initializedFraming);
    },
    setVariant(variant: CinematicEarthVariant) {
      applyFraming(lastAspect, variant, false);
      invalidate();
    },
    setFocusCountry(country: EarthBeaconCountry, holdStill = false) {
      focusCountry = country;
      if (activeVariant === "spatial-home") {
        if (holdStill) {
          autoRotate = false;
        } else {
          focusHoldRemaining = 0.65;
        }
        const def = EARTH_BEACON_COUNTRIES[country];
        targetQuaternion.copy(createCountryFocusQuaternion(def.lat, def.lng));
      }
      invalidate();
    },
    setAutoRotate(enabled: boolean) {
      autoRotate = enabled;
      invalidate();
    },
    setAuthMode(mode: CinematicAuthMode) {
      if (mode === authMode) return;
      if (authMode !== "" && mode !== "") {
        authAngularImpulse = mode === "signup" ? 0.92 : -0.82;
      }
      authMode = mode;
      targetTiltX = mode === "signup" ? -0.16 : mode === "login" ? 0.05 : 0;
      invalidate();
    },
    setAuthInputFocused(focused: boolean) {
      if (authInputFocused === focused) return;
      authInputFocused = focused;
      invalidate();
    },
    getAuthMode(): CinematicAuthMode {
      return authMode;
    },
    isAuthInputFocused(): boolean {
      return authInputFocused;
    },
    getTiltX(): number {
      return currentTiltX;
    },
    setHoveredBeacon(country: EarthBeaconCountry | null) {
      hoveredCountry = country;
      invalidate();
    },
    addDeltaRotation(deltaX: number, deltaY: number) {
      SCRATCH_QY.setFromAxisAngle(AXIS_Y, deltaX * 0.0055);
      SCRATCH_QX.setFromAxisAngle(AXIS_X, deltaY * 0.0055);
      SCRATCH_DELTA.multiplyQuaternions(SCRATCH_QY, SCRATCH_QX);
      targetQuaternion.premultiply(SCRATCH_DELTA).normalize();
      invalidate();
    },
    pickBeacon(raycaster: Raycaster, camera: Camera): EarthBeaconCountry | null {
      if (!beaconsGroup.visible) return null;
      const targets = beacons.flatMap((b) => [b.hitSphere, b.core]);
      const hits = raycaster.intersectObjects(targets, false);
      if (!hits.length) return null;
      const surface = raycaster.intersectObject(earth, false)[0];
      for (const hit of hits) {
        const code = hit.object.userData.beaconCountry as EarthBeaconCountry | undefined;
        if (!code) continue;
        const item = beacons.find((b) => b.code === code);
        if (!item) continue;
        item.root.getWorldPosition(SCRATCH_WORLD_POS);
        SCRATCH_WORLD_NORM.copy(SCRATCH_WORLD_POS).sub(group.position).normalize();
        SCRATCH_TO_CAM.copy(camera.position).sub(SCRATCH_WORLD_POS).normalize();
        if (SCRATCH_WORLD_NORM.dot(SCRATCH_TO_CAM) > 0.06) {
          if (!surface || hit.distance <= surface.distance + 1.2) {
            return code;
          }
        }
      }
      return null;
    },
    projectBeacon(
      code: EarthBeaconCountry,
      camera: Camera,
      width: number,
      height: number,
    ): { code: EarthBeaconCountry; x: number; y: number } | null {
      if (!beaconsGroup.visible) return null;
      const item = beacons.find((b) => b.code === code);
      if (!item) return null;
      group.updateMatrixWorld();
      item.root.getWorldPosition(SCRATCH_WORLD_POS);
      SCRATCH_WORLD_NORM.copy(SCRATCH_WORLD_POS).sub(group.position).normalize();
      SCRATCH_TO_CAM.copy(camera.position).sub(SCRATCH_WORLD_POS).normalize();
      if (SCRATCH_WORLD_NORM.dot(SCRATCH_TO_CAM) <= 0.08) return null;
      SCRATCH_PROJ.copy(SCRATCH_WORLD_POS).project(camera);
      const x = (SCRATCH_PROJ.x * 0.5 + 0.5) * width;
      const y = (-SCRATCH_PROJ.y * 0.5 + 0.5) * height;
      return { code, x: Math.round(x), y: Math.round(y) };
    },
    getRotationY() {
      return SCRATCH_EULER.setFromQuaternion(group.quaternion, "YXZ").y;
    },
    getFocusCountry() {
      return focusCountry;
    },
    isAutoRotating() {
      return autoRotate;
    },
    getBeaconCount() {
      return beacons.length;
    },
    update(elapsed: number, delta = 0.016, reducedMotion = false) {
      const safeDelta = Math.max(0.001, Math.min(delta, 0.1));
      const targetCalm = activeVariant === "auth" && authInputFocused ? 1 : 0;
      const calmLerp = reducedMotion ? 1 : 1 - Math.exp(-5.0 * safeDelta);
      calmFactor += (targetCalm - calmFactor) * calmLerp;
      syncThemeLighting();

      const lerp = reducedMotion ? 1 : 1 - Math.exp(-4.5 * safeDelta);
      group.position.x += (targetFraming.x - group.position.x) * lerp;
      group.position.y += (targetFraming.y - group.position.y) * lerp;
      group.position.z += (targetFraming.z - group.position.z) * lerp;
      const curScale = group.scale.x;
      group.scale.setScalar(curScale + (targetFraming.scale - curScale) * lerp);

      const desiredTilt = activeVariant === "auth" ? targetTiltX : 0;
      const tiltLerp = reducedMotion ? 1 : 1 - Math.exp(-4.6 * safeDelta);
      currentTiltX += (desiredTilt - currentTiltX) * tiltLerp;

      if (focusHoldRemaining > 0) {
        focusHoldRemaining = reducedMotion ? 0 : Math.max(0, focusHoldRemaining - safeDelta);
      }

      if (autoRotate && focusHoldRemaining <= 0) {
        const baseSpin =
          (activeVariant === "spatial-home" ? 0.055 : 0.12) * (1 - 0.58 * calmFactor);
        const spinRate = reducedMotion ? baseSpin * 0.38 : baseSpin;
        const angularVel =
          spinRate + (!reducedMotion && activeVariant === "auth" ? authAngularImpulse : 0);
        SCRATCH_QY.setFromAxisAngle(AXIS_Y, angularVel * safeDelta);
        targetQuaternion.premultiply(SCRATCH_QY).normalize();
      }
      if (Math.abs(authAngularImpulse) > 0.0005) {
        authAngularImpulse = reducedMotion ? 0 : authAngularImpulse * Math.exp(-3.0 * safeDelta);
      } else {
        authAngularImpulse = 0;
      }

      const rotLerp = reducedMotion
        ? 1 - Math.exp(-3.2 * safeDelta)
        : 1 - Math.exp(-5.4 * safeDelta);
      baseQuaternion.slerp(targetQuaternion, rotLerp);
      group.quaternion.copy(baseQuaternion);
      if (Math.abs(currentTiltX) > 0.0001) {
        SCRATCH_QX.setFromAxisAngle(AXIS_X, currentTiltX);
        group.quaternion.premultiply(SCRATCH_QX);
      }
      cloudLayer.rotation.y += safeDelta * (reducedMotion ? 0.017 : 0.045);

      const isSpatialHome = activeVariant === "spatial-home";
      for (const [code, line] of Object.entries(highlightBorders) as Array<
        [EarthBeaconCountry, LineSegments]
      >) {
        line.visible = isSpatialHome && code === focusCountry;
        if (line.visible) {
          (line.material as LineBasicMaterial).opacity = reducedMotion
            ? 0.85
            : 0.72 + Math.sin(elapsed * 2.4) * 0.16;
        }
      }

      if (beaconsGroup.visible) {
        for (const item of beacons) {
          const isActive = item.code === focusCountry;
          const isHovered = item.code === hoveredCountry;
          const pulsePhase = reducedMotion ? 0.5 : (Math.sin(elapsed * 3.1 + (isActive ? 0 : 1.2)) + 1) * 0.5;
          const ringScale = isHovered ? 1.38 + pulsePhase * 0.25 : isActive ? 1.18 + pulsePhase * 0.28 : 0.92 + pulsePhase * 0.14;
          item.pulseRing.scale.setScalar(ringScale);
          (item.pulseRing.material as MeshBasicMaterial).opacity = isHovered
            ? 0.85
            : isActive
              ? 0.42 + (1 - pulsePhase) * 0.42
              : 0.26 + (1 - pulsePhase) * 0.22;
          item.core.scale.setScalar(isHovered ? 1.28 : isActive ? 1.12 : 0.92);
          (item.innerRing.material as MeshBasicMaterial).opacity = isActive || isHovered ? 0.96 : 0.58;
        }
      }
    },
    dispose() {
      disposed = true;
    },
  };
}
