import React, { useContext, useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { disposeScene } from "./dispose-scene.js";
import { createSceneLoop } from "./scene-loop.js";
import { createStarTexture, createStarMaterial, STAR_COLORS } from "./scene-particles.js";
import type {
  Locale,
  Course,
  User,
  ThemeMode,
  PresentationMode,
} from "../../../packages/contracts/index.js";
import {
  Sparkle,
  Globe,
  X,
  SignIn,
  GraduationCap,
  CaretRight,
  ArrowsInSimple,
} from "@phosphor-icons/react";
import { Auth } from "./auth-form.js";
import { api } from "./api.js";
import { PresentationPicker } from "./presentation-picker.js";
import { SpatialAudioToggle } from "./spatial-audio-toggle.js";
import { StudyAssistant } from "./lesson-assistant.js";
import { spatialAudio } from "./spatial-audio.js";
import { translator } from "./i18n.js";
import { SpatialDock } from "./spatial-dock.js";
import { SpatialLearningDeck } from "./spatial-learning-deck.js";
import { AppContext } from "./context.js";
import {
  VIETNAM_BORDER_RINGS,
  CHINA_BORDER_RINGS,
  UK_BORDER_RINGS,
  US_BORDER_RINGS,
  WORLD_BORDER_SEGMENTS,
} from "./geo-borders.js";

const GLOBAL_FONT_STACK =
  '"Inter", system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Noto Sans", "Noto Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';

export interface SpatialWorldProps {
  locale: Locale;
  changeLocale: (l: Locale) => void;
  themeMode: ThemeMode;
  changeTheme: (m: ThemeMode) => void;
  presentationMode: PresentationMode;
  changePresentationMode: (p: PresentationMode) => void;
  pendingPreferences: number;
  onUser?: (u: User) => void;
  user?: User | null;
  onNavigate?: (route: string) => void;
  onLogout?: () => void;
}

export type LearningCountry = "vi" | "en" | "zh";

// Helper to convert Spherical Latitude / Longitude to 3D Cartesian coordinates
function latLngToVector3(lat: number, lng: number, radius: number): THREE.Vector3 {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lng + 180) * (Math.PI / 180);
  return new THREE.Vector3(
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta)
  );
}

// Procedural Equirectangular High-Res Texture Generator for Photorealistic Earth
function generatePhotorealisticEarthTextures(): {
  colorMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  cloudsMap: THREE.CanvasTexture;
  nightMap: THREE.CanvasTexture;
} {
  const W = 2048;
  const H = 1024;

  const toX = (lng: number) => ((lng + 180) / 360) * W;
  const toY = (lat: number) => ((90 - lat) / 180) * H;

  // 1. Color Map
  const colorCanvas = document.createElement("canvas");
  colorCanvas.width = W;
  colorCanvas.height = H;
  const ctx = colorCanvas.getContext("2d")!;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";

  // Deep ocean vertical depth gradient
  const oceanGrad = ctx.createLinearGradient(0, 0, 0, H);
  oceanGrad.addColorStop(0, "#010814");
  oceanGrad.addColorStop(0.2, "#031733");
  oceanGrad.addColorStop(0.5, "#05274d");
  oceanGrad.addColorStop(0.8, "#031733");
  oceanGrad.addColorStop(1, "#010814");
  ctx.fillStyle = oceanGrad;
  ctx.fillRect(0, 0, W, H);

  // 2. Bump Map
  const bumpCanvas = document.createElement("canvas");
  bumpCanvas.width = W;
  bumpCanvas.height = H;
  const bumpCtx = bumpCanvas.getContext("2d")!;
  bumpCtx.fillStyle = "#111111";
  bumpCtx.fillRect(0, 0, W, H);

  // 3. Roughness Map
  const roughCanvas = document.createElement("canvas");
  roughCanvas.width = W;
  roughCanvas.height = H;
  const roughCtx = roughCanvas.getContext("2d")!;
  roughCtx.fillStyle = "#020202"; // Ocean is glossy

  // 4. Clouds Map
  const cloudCanvas = document.createElement("canvas");
  cloudCanvas.width = W;
  cloudCanvas.height = H;
  const cloudCtx = cloudCanvas.getContext("2d")!;
  cloudCtx.fillStyle = "#000000";
  cloudCtx.fillRect(0, 0, W, H);

  // 5. Night Lights Map
  const nightCanvas = document.createElement("canvas");
  nightCanvas.width = W;
  nightCanvas.height = H;
  const nightCtx = nightCanvas.getContext("2d")!;
  nightCtx.fillStyle = "#000000";
  nightCtx.fillRect(0, 0, W, H);

  const drawMajorContinent = (
    pts: [number, number][],
    landColor: string,
    bumpVal: number
  ) => {
    ctx.fillStyle = landColor;
    ctx.beginPath();
    pts.forEach(([lng, lat], i) => {
      const x = toX(lng);
      const y = toY(lat);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();
    ctx.fill();

    bumpCtx.fillStyle = `rgb(${bumpVal},${bumpVal},${bumpVal})`;
    bumpCtx.beginPath();
    pts.forEach(([lng, lat], i) => {
      const x = toX(lng);
      const y = toY(lat);
      if (i === 0) bumpCtx.moveTo(x, y);
      else bumpCtx.lineTo(x, y);
    });
    bumpCtx.closePath();
    bumpCtx.fill();

    roughCtx.fillStyle = "#c5c5c5";
    roughCtx.beginPath();
    pts.forEach(([lng, lat], i) => {
      const x = toX(lng);
      const y = toY(lat);
      if (i === 0) roughCtx.moveTo(x, y);
      else roughCtx.lineTo(x, y);
    });
    roughCtx.closePath();
    roughCtx.fill();
  };

  // Eurasia & Africa
  drawMajorContinent(
    [
      [-10, 36], [0, 42], [10, 44], [30, 46], [60, 50], [90, 55], [120, 50], [140, 40],
      [130, 25], [110, 18], [100, 10], [80, 12], [60, 22], [45, 12], [40, -10],
      [30, -32], [18, -34], [10, -5], [0, 5], [-16, 12], [-10, 36]
    ],
    "#223e20",
    180
  );

  // Americas
  drawMajorContinent(
    [
      [-165, 65], [-140, 68], [-100, 70], [-60, 50], [-70, 40], [-80, 25], [-75, 10],
      [-50, -5], [-35, -10], [-40, -25], [-55, -45], [-70, -55], [-75, -40], [-80, -10],
      [-90, 15], [-105, 20], [-120, 35], [-130, 50], [-165, 65]
    ],
    "#264223",
    175
  );

  // Australia
  drawMajorContinent(
    [
      [115, -22], [125, -14], [140, -12], [150, -22], [152, -35], [140, -38],
      [130, -32], [115, -34], [115, -22]
    ],
    "#3a3b20",
    160
  );

  // Vietnam S-Curve & Archipelago
  drawMajorContinent(
    [
      [102, 22], [106, 23], [108, 21.5], [107, 18], [108.5, 15], [109.3, 12],
      [108, 10.5], [105, 9.5], [104, 10.5], [105.5, 12], [105.5, 16], [103.5, 19], [102, 22]
    ],
    "#183d1c",
    230
  );

  const drawCityGlow = (lng: number, lat: number, r: number, intensity = 1.0) => {
    const x = toX(lng);
    const y = toY(lat);
    const rad = nightCtx.createRadialGradient(x, y, 0, x, y, r);
    rad.addColorStop(0, `rgba(255, 235, 170, ${intensity})`);
    rad.addColorStop(0.35, `rgba(255, 180, 60, ${intensity * 0.6})`);
    rad.addColorStop(1, "rgba(255, 140, 0, 0)");
    nightCtx.fillStyle = rad;
    nightCtx.beginPath();
    nightCtx.arc(x, y, r, 0, Math.PI * 2);
    nightCtx.fill();
  };

  drawCityGlow(105.8, 21.0, 16, 1.0);  // Hanoi
  drawCityGlow(106.7, 10.8, 18, 1.0);  // Ho Chi Minh City
  drawCityGlow(108.2, 16.0, 12, 0.9);  // Da Nang
  drawCityGlow(116.4, 39.9, 28, 1.0);  // Beijing
  drawCityGlow(121.5, 31.2, 32, 1.0);  // Shanghai
  drawCityGlow(114.1, 22.3, 24, 1.0);  // Hong Kong / Shenzhen
  drawCityGlow(113.3, 23.1, 26, 1.0);  // Guangzhou
  drawCityGlow(-0.12, 51.5, 26, 1.0);  // London
  drawCityGlow(-74.0, 40.7, 30, 1.0);  // New York
  drawCityGlow(-118.2, 34.0, 26, 1.0); // Los Angeles
  drawCityGlow(139.7, 35.7, 36, 1.0);  // Tokyo

  return {
    colorMap: new THREE.CanvasTexture(colorCanvas),
    bumpMap: new THREE.CanvasTexture(bumpCanvas),
    roughnessMap: new THREE.CanvasTexture(roughCanvas),
    cloudsMap: new THREE.CanvasTexture(cloudCanvas),
    nightMap: new THREE.CanvasTexture(nightCanvas),
  };
}

// 100% Authentic Flag of Vietnam (2:3 aspect ratio, precise five-pointed star)
function createVietnamFlagCanvas(): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = 768;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#da251d";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const cx = 384;
  const cy = 256;
  const R = 512 * 0.3;
  const r = R * 0.381966;

  ctx.fillStyle = "#ffff00";
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const angle = (i * Math.PI) / 5 - Math.PI / 2;
    const rad = i % 2 === 0 ? R : r;
    const x = cx + Math.cos(angle) * rad;
    const y = cy + Math.sin(angle) * rad;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  return canvas;
}

// 100% Authentic Flag of the People's Republic of China (GB 12982-2004 standard)
function createChinaFlagCanvas(): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = 768;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#de2910";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const u = 512 / 20;

  const drawStar = (cx: number, cy: number, R: number, rot: number) => {
    const r = R * 0.381966;
    ctx.fillStyle = "#ffde00";
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const angle = (i * Math.PI) / 5 - Math.PI / 2 + rot;
      const rad = i % 2 === 0 ? R : r;
      const x = cx + Math.cos(angle) * rad;
      const y = cy + Math.sin(angle) * rad;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
  };

  const largeCx = 5 * u;
  const largeCy = 5 * u;
  drawStar(largeCx, largeCy, 3 * u, 0);

  const smallStars = [
    { x: 10 * u, y: 2 * u },
    { x: 12 * u, y: 4 * u },
    { x: 12 * u, y: 7 * u },
    { x: 10 * u, y: 9 * u },
  ];

  smallStars.forEach((s) => {
    const angle = Math.atan2(largeCy - s.y, largeCx - s.x) + Math.PI / 2;
    drawStar(s.x, s.y, 1 * u, angle);
  });

  return canvas;
}

// 100% Authentic Flag of the United Kingdom (Union Jack, 1:2 aspect ratio)
function createUKFlagCanvas(): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = 768;
  canvas.height = 384;
  const ctx = canvas.getContext("2d")!;
  const w = canvas.width;
  const h = canvas.height;

  ctx.fillStyle = "#012169";
  ctx.fillRect(0, 0, w, h);

  // St Andrew's White Saltire
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = h / 5;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(w, h);
  ctx.moveTo(w, 0);
  ctx.lineTo(0, h);
  ctx.stroke();

  // St Patrick's Red Saltire with Quadrant Offsets
  ctx.strokeStyle = "#c8102e";
  ctx.lineWidth = h / 15;
  const dX = (h / 30) * Math.sin(Math.atan2(h, w));
  const dY = (h / 30) * Math.cos(Math.atan2(h, w));

  ctx.beginPath();
  ctx.moveTo(0 - dX, h - dY);
  ctx.lineTo(w / 2 - dX, h / 2 - dY);
  ctx.moveTo(w / 2 + dX, h / 2 - dY);
  ctx.lineTo(w + dX, 0 - dY);
  ctx.moveTo(0 + dX, 0 - dY);
  ctx.lineTo(w / 2 + dX, h / 2 - dY);
  ctx.moveTo(w / 2 - dX, h / 2 + dY);
  ctx.lineTo(w - dX, h + dY);
  ctx.stroke();

  // St George's Central White Cross
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(w / 2 - h / 6, 0, h / 3, h);
  ctx.fillRect(0, h / 2 - h / 6, w, h / 3);

  // St George's Central Red Cross
  ctx.fillStyle = "#c8102e";
  ctx.fillRect(w / 2 - h / 10, 0, h / 5, h);
  ctx.fillRect(0, h / 2 - h / 10, w, h / 5);

  return canvas;
}

export const COUNTRIES_DATA = {
  vi: {
    name: "Việt Nam",
    flagCode: "VN",
    langName: "Tiếng Việt",
    lat: 16.0,
    lng: 108.0,
    pinColor: 0xf59e0b,
    hologramColor: 0xf59e0b,
    headline: "6 Thanh điệu F0, Ngữ âm & Hệ chữ Quốc Ngữ",
  },
  en: {
    name: "United Kingdom & Global",
    flagCode: "GB",
    langName: "English (Toàn cầu)",
    lat: 54.0,
    lng: -2.0,
    pinColor: 0xf59e0b,
    hologramColor: 0xf59e0b,
    headline: "Khung tham chiếu Châu Âu CEFR A1 — C2",
  },
  zh: {
    name: "Trung Quốc (中国)",
    flagCode: "CN",
    langName: "Trung Văn (中文)",
    lat: 35.0,
    lng: 104.0,
    pinColor: 0xf59e0b,
    hologramColor: 0xf59e0b,
    headline: "Hán tự, Pinyin ngữ điệu & 214 Bộ thủ CAD 3D",
  },
};

export function SpatialWorld({
  locale,
  changeLocale,
  themeMode: _themeMode,
  changeTheme: _changeTheme,
  presentationMode,
  changePresentationMode,
  pendingPreferences,
  onUser,
  user,
  onNavigate,
  onLogout,
}: SpatialWorldProps) {
  const app = useContext(AppContext);
  const containerRef = useRef<HTMLDivElement>(null);
  const globeInputRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLElement>(null);
  const authDialogRef = useRef<HTMLDivElement>(null);
  const invalidateScene = useRef(() => {});
  const [activeCountry, setActiveCountry] = useState<LearningCountry>(app?.activeCourseLanguage === "zh" || app?.activeCourseLanguage === "vi" ? app.activeCourseLanguage : "en");
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [courseCapsuleOpen, setCourseCapsuleOpen] = useState(true);
  const [webglError, setWebglError] = useState(false);
  const [publishedCourses, setPublishedCourses] = useState<Course[] | null>(null);
  const [catalogError, setCatalogError] = useState(false);
  const [catalogRevision, setCatalogRevision] = useState(0);

  useEffect(() => {
    if (!authModalOpen) return;
    const dialog = authDialogRef.current;
    if (!dialog) return;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const controls = () => Array.from(dialog.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled), select:not(:disabled), a[href], [tabindex="0"]')).filter(node => node.getClientRects().length && !node.closest('[inert]'));
    controls()[0]?.focus();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const siblings = Array.from(dialog.parentElement?.parentElement?.children ?? []).filter(node => node !== dialog.parentElement && node instanceof HTMLElement) as HTMLElement[];
    const priorInert = siblings.map(node => node.inert);
    siblings.forEach(node => { node.inert = true; });
    const keydown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); setAuthModalOpen(false); }
      if (event.key !== 'Tab') return;
      const items = controls(), first = items[0], last = items.at(-1);
      if (event.shiftKey && (document.activeElement === first || !dialog.contains(document.activeElement))) { event.preventDefault(); last?.focus(); }
      else if (!event.shiftKey && (document.activeElement === last || !dialog.contains(document.activeElement))) { event.preventDefault(); first?.focus(); }
    };
    document.addEventListener('keydown', keydown);
    return () => {
      document.removeEventListener('keydown', keydown);
      document.body.style.overflow = overflow;
      siblings.forEach((node, index) => { node.inert = priorInert[index]!; });
      if (previous?.isConnected) previous.focus();
    };
  }, [authModalOpen]);

  useEffect(() => {
    const header = headerRef.current;
    const container = containerRef.current;
    if (!header || !container) return;
    const update = () => container.style.setProperty("--spatial-header-height", `${header.getBoundingClientRect().height}px`);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(header);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    setPublishedCourses(null);
    setCatalogError(false);
    if (!user) return;
    const controller = new AbortController();
    api<Course[]>("/courses", "GET", undefined, controller.signal)
      .then((courses) => {
        if (!controller.signal.aborted) setPublishedCourses(courses);
      })
      .catch(() => {
        if (!controller.signal.aborted) setCatalogError(true);
      });
    return () => controller.abort();
  }, [user?.id, catalogRevision]);

  const t = translator(locale);

  // Smooth rotation state with 360-degree tumbling via Quaternions
  const stateRef = useRef({
    activeCountry: "en" as LearningCountry,
    targetCamDist: 430,
    currentCamDist: 430,
    isInteracting: false,
    prevPointerX: 0,
    prevPointerY: 0,
    dragDistance: 0,
    pinHeightOffset: 0,
  });
  stateRef.current.activeCountry = activeCountry;
  useEffect(() => invalidateScene.current(), [activeCountry]);

  // Rotation controller reference for smooth orientation updates
  const rotationControl = useRef<{
    setTargetOrientation: (q: THREE.Quaternion, dist?: number) => void;
    addDeltaRotation: (deltaX: number, deltaY: number) => void;
  }>({
    setTargetOrientation: () => {},
    addDeltaRotation: () => {},
  });

  const selectCountry = (c: LearningCountry) => {
    setActiveCountry(c);
    app?.setActiveCourseLanguage?.(c);
    setCourseCapsuleOpen(true);
    stateRef.current.pinHeightOffset = 50;
    spatialAudio.playShockwaveSound();

    const data = COUNTRIES_DATA[c];
    // Calculate normal vector of selected country
    const countryNormal = latLngToVector3(data.lat, data.lng, 1.0).normalize();
    // Target rotation brings this normal to face camera (0, 0, 1)
    const targetQ = new THREE.Quaternion().setFromUnitVectors(
      countryNormal,
      new THREE.Vector3(0, 0, 1)
    );
    rotationControl.current.setTargetOrientation(targetQ, 400);
  };

  useEffect(() => {
    const container = containerRef.current;
    const input = globeInputRef.current;
    if (!container || !input) return;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    let disposed = false;

    // 1. Scene & Camera Setup
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, width / height, 1, 10000);
    camera.position.set(0, 0, stateRef.current.targetCamDist);
    camera.lookAt(0, 0, 0);

    // 2. WebGL Renderer
    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: "high-performance",
      });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(width, height);
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.15;
      container.appendChild(renderer.domElement);
    } catch {
      renderer?.dispose();
      renderer?.forceContextLoss();
      setWebglError(true);
      return;
    }

    const domElement = renderer.domElement;
    domElement.style.width = "100%";
    domElement.style.height = "100%";
    domElement.style.position = "fixed";
    domElement.style.inset = "0";
    domElement.style.zIndex = "0";
    domElement.style.pointerEvents = "none";
    domElement.style.top = "0";
    domElement.style.left = "0";
    domElement.style.cursor = "grab";

    // 3. Realistic Sunlight & Cosmic Lighting
    const sunLight = new THREE.DirectionalLight(0xfff8ee, 2.8);
    sunLight.position.set(400, 200, 300);
    scene.add(sunLight);

    const cosmicRimLight = new THREE.DirectionalLight(0x38bdf8, 1.2);
    cosmicRimLight.position.set(-400, -180, -320);
    scene.add(cosmicRimLight);

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.65);
    scene.add(ambientLight);

    // 4. Photorealistic Starfield
    const starCount = 3800;
    const starGeo = new THREE.BufferGeometry();
    const starPos = new Float32Array(starCount * 3);
    const starCol = new Float32Array(starCount * 3);

    const palette = STAR_COLORS.map((color) => new THREE.Color(color));

    for (let i = 0; i < starCount; i++) {
      const i3 = i * 3;
      const r = 1800 + Math.random() * 2600;
      const th = Math.random() * Math.PI * 2;
      const ph = Math.acos(Math.random() * 2 - 1);
      starPos[i3] = r * Math.sin(ph) * Math.cos(th);
      starPos[i3 + 1] = r * Math.sin(ph) * Math.sin(th);
      starPos[i3 + 2] = r * Math.cos(ph);

      const c = palette[Math.floor(Math.random() * palette.length)]!;
      starCol[i3] = c.r;
      starCol[i3 + 1] = c.g;
      starCol[i3 + 2] = c.b;
    }

    starGeo.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
    starGeo.setAttribute("color", new THREE.BufferAttribute(starCol, 3));
    const starTexture = createStarTexture();
    const starMat = createStarMaterial(starTexture, 1.6, 0.88);
    const stars = new THREE.Points(starGeo, starMat);
    scene.add(stars);

    // 5. Solid Photorealistic Earth Globe Group
    const GLOBE_RADIUS = 160;
    const globeGroup = new THREE.Group();
    scene.add(globeGroup);

    // Procedural Fallback Earth Textures
    const { colorMap, bumpMap, roughnessMap, cloudsMap, nightMap } =
      generatePhotorealisticEarthTextures();

    // High-Resolution NASA Texture Loader
    const textureLoader = new THREE.TextureLoader();

    const colorTexture = textureLoader.load(
      "/textures/earth-blue-marble.jpg",
      (tex) => {
        if (disposed) { tex.dispose(); return; }
        tex.colorSpace = THREE.SRGBColorSpace;
        earthMat.needsUpdate = true;
        invalidateScene.current();
      },
      undefined,
      () => {
        if (disposed) return;
        earthMat.map = colorMap;
        earthMat.needsUpdate = true;
        invalidateScene.current();
      }
    );
    colorTexture.colorSpace = THREE.SRGBColorSpace;

    const bumpTexture = textureLoader.load(
      "/textures/earth-topology.png",
      (tex) => {
        if (disposed) { tex.dispose(); return; }
        earthMat.needsUpdate = true;
        invalidateScene.current();
      },
      undefined,
      () => {
        if (disposed) return;
        earthMat.bumpMap = bumpMap;
        earthMat.needsUpdate = true;
        invalidateScene.current();
      }
    );

    const waterTexture = textureLoader.load(
      "/textures/earth-water.png",
      (tex) => {
        if (disposed) { tex.dispose(); return; }
        earthMat.needsUpdate = true;
        invalidateScene.current();
      },
      undefined,
      () => {
        if (disposed) return;
        earthMat.roughnessMap = roughnessMap;
        earthMat.needsUpdate = true;
        invalidateScene.current();
      }
    );

    const nightTexture = textureLoader.load(
      "/textures/earth-night.jpg",
      (tex) => {
        if (disposed) { tex.dispose(); return; }
        earthMat.needsUpdate = true;
        invalidateScene.current();
      },
      undefined,
      () => {
        if (disposed) return;
        earthMat.emissiveMap = nightMap;
        earthMat.needsUpdate = true;
        invalidateScene.current();
      }
    );

    const cloudsTexture = textureLoader.load(
      "/textures/earth-clouds.png",
      (tex) => {
        if (disposed) { tex.dispose(); return; }
        cloudMat.needsUpdate = true;
        invalidateScene.current();
      },
      undefined,
      () => {
        if (disposed) return;
        cloudMat.map = cloudsMap;
        cloudMat.needsUpdate = true;
        invalidateScene.current();
      }
    );

    // High-Polygon Solid Earth Sphere
    const earthGeo = new THREE.SphereGeometry(GLOBE_RADIUS, 128, 96);
    const earthMat = new THREE.MeshStandardMaterial({
      map: colorTexture,
      bumpMap: bumpTexture,
      bumpScale: 2.2,
      roughnessMap: waterTexture,
      roughness: 0.85,
      metalness: 0.05,
      emissiveMap: nightTexture,
      emissive: new THREE.Color(0xfff1c2),
      emissiveIntensity: 0.85,
    });
    const earthMesh = new THREE.Mesh(earthGeo, earthMat);
    globeGroup.add(earthMesh);

    // Cartographic Graticule Grid
    const graticuleGroup = new THREE.Group();
    globeGroup.add(graticuleGroup);

    // Parallels
    for (let lat = -75; lat <= 75; lat += 15) {
      const isEquator = lat === 0;
      const isTropic = Math.abs(lat) === 23.5;
      const radius = GLOBE_RADIUS * 1.0016;
      const phi = (90 - lat) * (Math.PI / 180);
      const y = radius * Math.cos(phi);
      const ringRadius = radius * Math.sin(phi);

      const segments = 96;
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= segments; i++) {
        const theta = (i / segments) * Math.PI * 2;
        pts.push(new THREE.Vector3(Math.cos(theta) * ringRadius, y, Math.sin(theta) * ringRadius));
      }
      const lineGeo = new THREE.BufferGeometry().setFromPoints(pts);
      const lineMat = new THREE.LineBasicMaterial({
        color: isEquator ? 0xfacc15 : isTropic ? 0x38bdf8 : 0x0284c7,
        transparent: true,
        opacity: isEquator ? 0.45 : isTropic ? 0.3 : 0.14,
        depthWrite: false,
      });
      graticuleGroup.add(new THREE.Line(lineGeo, lineMat));
    }

    // Meridians
    for (let lng = -180; lng < 180; lng += 30) {
      const isPrime = lng === 0;
      const radius = GLOBE_RADIUS * 1.0016;
      const theta = (lng + 180) * (Math.PI / 180);
      const segments = 64;
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= segments; i++) {
        const phi = (i / segments) * Math.PI;
        pts.push(
          new THREE.Vector3(
            -radius * Math.sin(phi) * Math.cos(theta),
            radius * Math.cos(phi),
            radius * Math.sin(phi) * Math.sin(theta)
          )
        );
      }
      const lineGeo = new THREE.BufferGeometry().setFromPoints(pts);
      const lineMat = new THREE.LineBasicMaterial({
        color: isPrime ? 0x38bdf8 : 0x0284c7,
        transparent: true,
        opacity: isPrime ? 0.4 : 0.14,
        depthWrite: false,
      });
      graticuleGroup.add(new THREE.Line(lineGeo, lineMat));
    }

    // Global Sovereign Country Borders for all 177 nations on Earth
    const worldBorderPts: THREE.Vector3[] = [];
    for (let i = 0; i < WORLD_BORDER_SEGMENTS.length; i += 4) {
      const lng1 = WORLD_BORDER_SEGMENTS[i]!;
      const lat1 = WORLD_BORDER_SEGMENTS[i + 1]!;
      const lng2 = WORLD_BORDER_SEGMENTS[i + 2]!;
      const lat2 = WORLD_BORDER_SEGMENTS[i + 3]!;
      worldBorderPts.push(
        latLngToVector3(lat1, lng1, GLOBE_RADIUS * 1.0025),
        latLngToVector3(lat2, lng2, GLOBE_RADIUS * 1.0025)
      );
    }
    const worldBorderGeo = new THREE.BufferGeometry().setFromPoints(worldBorderPts);
    const worldBorderMat = new THREE.LineBasicMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    });
    const worldBorderMesh = new THREE.LineSegments(worldBorderGeo, worldBorderMat);
    globeGroup.add(worldBorderMesh);

    // Subtle Horizon Rim Limb Glow
    const atmosphereGeo = new THREE.SphereGeometry(GLOBE_RADIUS * 1.018, 96, 64);
    const atmosphereMat = new THREE.ShaderMaterial({
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vViewPosition;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          vViewPosition = -mvPosition.xyz;
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        varying vec3 vNormal;
        varying vec3 vViewPosition;
        uniform vec3 color;
        void main() {
          vec3 normal = normalize(vNormal);
          vec3 viewDir = normalize(vViewPosition);
          float fresnel = pow(1.0 - max(dot(normal, viewDir), 0.0), 4.8);
          gl_FragColor = vec4(color, fresnel * 0.9);
        }
      `,
      uniforms: {
        color: { value: new THREE.Color(0x38bdf8) },
      },
      blending: THREE.AdditiveBlending,
      side: THREE.FrontSide,
      transparent: true,
      depthWrite: false,
    });
    const atmosphereMesh = new THREE.Mesh(atmosphereGeo, atmosphereMat);
    globeGroup.add(atmosphereMesh);

    // Volumetric Atmospheric Cloud Sphere
    const cloudGeo = new THREE.SphereGeometry(GLOBE_RADIUS * 1.008, 96, 64);
    const cloudMat = new THREE.MeshStandardMaterial({
      map: cloudsTexture,
      transparent: true,
      opacity: 0.62,
      roughness: 0.9,
      blending: THREE.NormalBlending,
      depthWrite: false,
    });
    const cloudMesh = new THREE.Mesh(cloudGeo, cloudMat);
    globeGroup.add(cloudMesh);

    // Typographic Ocean & Reference Labels
    const createGeoLabel = (text: string, lat: number, lng: number, color = "#94a3b8") => {
      const canvas = document.createElement("canvas");
      canvas.width = 512;
      canvas.height = 128;
      const lCtx = canvas.getContext("2d")!;
      lCtx.font = `bold 38px ${GLOBAL_FONT_STACK}`;
      lCtx.textAlign = "center";
      lCtx.textBaseline = "middle";
      lCtx.fillStyle = color;
      lCtx.fillText(text, 256, 64);

      const tex = new THREE.CanvasTexture(canvas);
      const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, opacity: 0.75, depthWrite: false });
      const sprite = new THREE.Sprite(mat);
      sprite.scale.set(34, 8.5, 1);
      const pos = latLngToVector3(lat, lng, GLOBE_RADIUS * 1.012);
      sprite.position.copy(pos);
      return sprite;
    };

    const labelsGroup = new THREE.Group();
    globeGroup.add(labelsGroup);
    labelsGroup.add(createGeoLabel("PACIFIC OCEAN", 0, -160, "rgba(56, 189, 248, 0.6)"));
    labelsGroup.add(createGeoLabel("ATLANTIC OCEAN", 5, -30, "rgba(56, 189, 248, 0.6)"));
    labelsGroup.add(createGeoLabel("INDIAN OCEAN", -15, 75, "rgba(56, 189, 248, 0.6)"));
    labelsGroup.add(createGeoLabel("BIỂN ĐÔNG", 13.5, 114, "rgba(250, 204, 21, 0.95)"));
    labelsGroup.add(createGeoLabel("VIỆT NAM", 16.5, 107.5, "rgba(250, 204, 21, 0.95)"));
    labelsGroup.add(createGeoLabel("Q.Đ HOÀNG SA (VN)", 16.5, 112.2, "rgba(250, 204, 21, 0.95)"));
    labelsGroup.add(createGeoLabel("Q.Đ TRƯỜNG SA (VN)", 9.5, 114.5, "rgba(250, 204, 21, 0.95)"));

    // 6. Interactive 3D National Flagpoles & Waving National Flags
    const pinsGroup = new THREE.Group();
    globeGroup.add(pinsGroup);

    // Country Territorial Boundaries
    const boundariesGroup = new THREE.Group();
    globeGroup.add(boundariesGroup);

    const createCountryBorders = (rings: [number, number][][], color: number) => {
      const pts: THREE.Vector3[] = [];
      rings.forEach((ring) => {
        for (let i = 0; i < ring.length; i++) {
          const p1 = ring[i]!;
          const p2 = ring[(i + 1) % ring.length]!;
          pts.push(
            latLngToVector3(p1[1], p1[0], GLOBE_RADIUS * 1.0035),
            latLngToVector3(p2[1], p2[0], GLOBE_RADIUS * 1.0035)
          );
        }
      });
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      const mat = new THREE.LineBasicMaterial({
        color,
        linewidth: 1,
        transparent: true,
        opacity: 0.95,
        depthWrite: false,
      });
      return new THREE.LineSegments(geo, mat);
    };

    const viBorderMesh = createCountryBorders(VIETNAM_BORDER_RINGS, 0xf59e0b);
    boundariesGroup.add(viBorderMesh);

    const zhBorderMesh = createCountryBorders(CHINA_BORDER_RINGS, 0xf59e0b);
    boundariesGroup.add(zhBorderMesh);

    const ukBorderMesh = createCountryBorders(
      [...UK_BORDER_RINGS, ...US_BORDER_RINGS],
      0xf59e0b
    );
    boundariesGroup.add(ukBorderMesh);

    const flagMeshes: {
      country: LearningCountry;
      root: THREE.Group;
      pole: THREE.Mesh;
      finial: THREE.Mesh;
      pedestal: THREE.Mesh;
      pulseRing: THREE.Mesh;
      flagMesh: THREE.Mesh;
      hitMesh: THREE.Mesh;
      flagGeo: THREE.PlaneGeometry;
      flagW: number;
      flagH: number;
      beam: THREE.Mesh;
      basePos: THREE.Vector3;
      normal: THREE.Vector3;
    }[] = [];

    // Pre-create authentic textures
    const viFlagTex = new THREE.CanvasTexture(createVietnamFlagCanvas());
    viFlagTex.colorSpace = THREE.SRGBColorSpace;
    const zhFlagTex = new THREE.CanvasTexture(createChinaFlagCanvas());
    zhFlagTex.colorSpace = THREE.SRGBColorSpace;
    const ukFlagTex = new THREE.CanvasTexture(createUKFlagCanvas());
    ukFlagTex.colorSpace = THREE.SRGBColorSpace;

    (Object.entries(COUNTRIES_DATA) as [LearningCountry, (typeof COUNTRIES_DATA)["vi"]][]).forEach(
      ([code, data]) => {
        const countryGroup = new THREE.Group();
        const basePos = latLngToVector3(data.lat, data.lng, GLOBE_RADIUS);
        const normal = basePos.clone().normalize();

        countryGroup.position.copy(basePos);
        countryGroup.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), normal);

        // 1. Pedestal Mount
        const pedGeo = new THREE.CylinderGeometry(2.4, 3.4, 2.2, 24);
        pedGeo.translate(0, 1.1, 0);
        const pedMat = new THREE.MeshStandardMaterial({
          color: 0x94a3b8,
          metalness: 0.9,
          roughness: 0.2,
        });
        const pedMesh = new THREE.Mesh(pedGeo, pedMat);
        pedMesh.userData = { country: code, type: "flag" };
        countryGroup.add(pedMesh);

        // 2. Glowing pulse beacon ring
        const ringGeo = new THREE.RingGeometry(2.6, 4.4, 32);
        const ringMat = new THREE.MeshBasicMaterial({
          color: data.pinColor,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.5,
        });
        const ringMesh = new THREE.Mesh(ringGeo, ringMat);
        ringMesh.rotation.x = -Math.PI / 2;
        ringMesh.position.y = 0.2;
        countryGroup.add(ringMesh);

        // 3. Stainless Steel Flagpole
        const mastHeight = 40;
        const poleGeo = new THREE.CylinderGeometry(0.55, 0.75, mastHeight, 16);
        poleGeo.translate(0, mastHeight / 2, 0);
        const poleMat = new THREE.MeshStandardMaterial({
          color: 0xf1f5f9,
          metalness: 0.95,
          roughness: 0.12,
        });
        const poleMesh = new THREE.Mesh(poleGeo, poleMat);
        poleMesh.userData = { country: code, type: "flag" };
        countryGroup.add(poleMesh);

        // 4. Golden Finial Ball
        const finialGeo = new THREE.SphereGeometry(1.35, 24, 24);
        finialGeo.translate(0, mastHeight + 0.6, 0);
        const finialMat = new THREE.MeshPhysicalMaterial({
          color: 0xfacc15,
          emissive: 0xb45309,
          emissiveIntensity: 0.45,
          metalness: 0.9,
          roughness: 0.1,
          clearcoat: 1.0,
        });
        const finialMesh = new THREE.Mesh(finialGeo, finialMat);
        finialMesh.userData = { country: code, type: "flag" };
        countryGroup.add(finialMesh);

        // 5. Authentic Waving National Flag Cloth Mesh
        const flagW = code === "en" ? 30 : 27;
        const flagH = code === "en" ? 15 : 18;
        const flagGeo = new THREE.PlaneGeometry(flagW, flagH, 32, 20);
        flagGeo.translate(flagW / 2, mastHeight - 1.2 - flagH / 2, 0);

        const flagTex = code === "vi" ? viFlagTex : code === "zh" ? zhFlagTex : ukFlagTex;
        const flagMat = new THREE.MeshStandardMaterial({
          map: flagTex,
          roughness: 0.4,
          metalness: 0.05,
          side: THREE.DoubleSide,
        });
        const flagMesh = new THREE.Mesh(flagGeo, flagMat);
        flagMesh.userData = { country: code, type: "flag" };
        countryGroup.add(flagMesh);

        // 6. Ascending Light Beam
        const beamGeo = new THREE.CylinderGeometry(10, 2.5, 80, 32, 1, true);
        beamGeo.translate(0, 40, 0);
        const beamMat = new THREE.MeshBasicMaterial({
          color: data.hologramColor,
          transparent: true,
          opacity: 0.35,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
        });
        const beamMesh = new THREE.Mesh(beamGeo, beamMat);
        countryGroup.add(beamMesh);

        // 7. Generous Hit Cylinder for responsive click
        const hitGeo = new THREE.CylinderGeometry(18, 18, mastHeight + 12, 16);
        hitGeo.translate(flagW / 4, (mastHeight + 12) / 2, 0);
        const hitMat = new THREE.MeshBasicMaterial({ visible: false });
        const hitMesh = new THREE.Mesh(hitGeo, hitMat);
        hitMesh.userData = { country: code, type: "flag" };
        countryGroup.add(hitMesh);

        pinsGroup.add(countryGroup);
        flagMeshes.push({
          country: code,
          root: countryGroup,
          pole: poleMesh,
          finial: finialMesh,
          pedestal: pedMesh,
          pulseRing: ringMesh,
          flagMesh,
          hitMesh,
          flagGeo,
          flagW,
          flagH,
          beam: beamMesh,
          basePos,
          normal,
        });
      }
    );

    // 7. Quaternion-Based 360-Degree Continuous Tumbling & Orientation
    const targetQuaternion = new THREE.Quaternion();
    const initialCountry = COUNTRIES_DATA[stateRef.current.activeCountry];
    targetQuaternion.setFromUnitVectors(latLngToVector3(initialCountry.lat, initialCountry.lng, 1).normalize(), new THREE.Vector3(0, 0, 1));
    globeGroup.quaternion.copy(targetQuaternion);

    rotationControl.current.setTargetOrientation = (q: THREE.Quaternion, dist?: number) => {
      targetQuaternion.copy(q);
      if (dist) stateRef.current.targetCamDist = dist;
    };

    rotationControl.current.addDeltaRotation = (deltaX: number, deltaY: number) => {
      // Natural direct manipulation without inversion:
      // Dragging right rotates right (positive yaw)
      // Dragging down tilts down towards viewer (positive pitch)
      const rotY = deltaX * 0.005;
      const rotX = deltaY * 0.005;
      const qY = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rotY);
      const qX = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), rotX);
      const deltaQ = new THREE.Quaternion().multiplyQuaternions(qY, qX);
      targetQuaternion.premultiply(deltaQ);
    };

    // 8. Event Listeners for Smooth Tumbling, Drag & Click
    const raycaster = new THREE.Raycaster();
    const mouseCoord = new THREE.Vector2();

    const onPointerDown = (e: MouseEvent | TouchEvent) => {
      stateRef.current.isInteracting = true;
      stateRef.current.dragDistance = 0;
      const clientX = "touches" in e && e.touches[0] ? e.touches[0].clientX : (e as MouseEvent).clientX;
      const clientY = "touches" in e && e.touches[0] ? e.touches[0].clientY : (e as MouseEvent).clientY;
      stateRef.current.prevPointerX = clientX;
      stateRef.current.prevPointerY = clientY;
      input.style.cursor = "grabbing";
    };

    const onPointerMove = (e: MouseEvent | TouchEvent) => {
      if (!stateRef.current.isInteracting) return;
      const clientX = "touches" in e && e.touches[0] ? e.touches[0].clientX : (e as MouseEvent).clientX;
      const clientY = "touches" in e && e.touches[0] ? e.touches[0].clientY : (e as MouseEvent).clientY;
      const deltaX = clientX - stateRef.current.prevPointerX;
      const deltaY = clientY - stateRef.current.prevPointerY;
      stateRef.current.dragDistance += Math.abs(deltaX) + Math.abs(deltaY);
      stateRef.current.prevPointerX = clientX;
      stateRef.current.prevPointerY = clientY;

      // Unclamped 360-degree tumbling in both axes
      rotationControl.current.addDeltaRotation(deltaX, deltaY);
    };

    const onPointerUp = () => {
      stateRef.current.isInteracting = false;
      input.style.cursor = "grab";
    };

    const updateInputBounds = () => {
      const distance = stateRef.current.targetCamDist;
      const diameter = (container.clientHeight || window.innerHeight) * (GLOBE_RADIUS + 40) / (Math.sqrt(distance * distance - GLOBE_RADIUS * GLOBE_RADIUS) * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
      input.style.width = `${diameter}px`;
      input.style.height = `${diameter}px`;
    };
    updateInputBounds();
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      stateRef.current.targetCamDist = Math.max(
        300,
        Math.min(680, stateRef.current.targetCamDist + e.deltaY * 0.35)
      );
      updateInputBounds();
    };

    const onClick = (e: MouseEvent) => {
      if (stateRef.current.dragDistance > 6) return;
      const rect = domElement.getBoundingClientRect();
      mouseCoord.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouseCoord.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(mouseCoord, camera);

      const clickableFlags = flagMeshes.flatMap((f) => [
        f.flagMesh,
        f.pole,
        f.finial,
        f.pedestal,
        f.hitMesh,
      ]);
      const flagHits = raycaster.intersectObjects(clickableFlags);
      const surface = raycaster.intersectObject(earthMesh)[0];
      if (flagHits[0] && (!surface || flagHits[0].distance < surface.distance)) {
        const country = flagHits[0]!.object.userData.country as LearningCountry;
        if (country) {
          selectCountry(country);
        }
      }
    };

    input.addEventListener("mousedown", onPointerDown);
    window.addEventListener("mousemove", onPointerMove);
    window.addEventListener("mouseup", onPointerUp);
    input.addEventListener("touchstart", onPointerDown, { passive: true });
    window.addEventListener("touchmove", onPointerMove, { passive: true });
    window.addEventListener("touchend", onPointerUp);
    input.addEventListener("wheel", onWheel, { passive: false });
    input.addEventListener("click", onClick);

    // 9. 60fps Animation Loop
    const clock = new THREE.Clock();

    const animate = (reducedMotion: boolean, delta: number) => {
      const elapsed = reducedMotion ? 0 : clock.getElapsedTime();
      const damping = reducedMotion ? 1 : 1 - Math.exp(-5 * delta);

      // Smooth camera zoom interpolation
      stateRef.current.currentCamDist +=
        (stateRef.current.targetCamDist - stateRef.current.currentCamDist) * damping;
      camera.position.z = stateRef.current.currentCamDist;

      // Smooth spherical orientation slerp (Zero gimbal lock, full 360 tumbling)
      globeGroup.quaternion.slerp(targetQuaternion, damping);

      // Subtle atmospheric cloud drift
      cloudMesh.rotation.y = elapsed * 0.012;

      // Pin Drop Spring Physics
      if (reducedMotion) stateRef.current.pinHeightOffset = 0;
      if (stateRef.current.pinHeightOffset > 0.05) {
        stateRef.current.pinHeightOffset *= Math.exp(-7.7 * delta);
      } else {
        stateRef.current.pinHeightOffset = 0;
      }

      // Update flags, active country beam, and realistic cloth wind wave
      flagMeshes.forEach((item) => {
        const isActive = item.country === stateRef.current.activeCountry;
        const offset = isActive ? stateRef.current.pinHeightOffset : 0;
        item.root.position.copy(item.basePos).addScaledVector(item.normal, offset);
        item.beam.visible = isActive;
        if (isActive) {
          item.beam.scale.set(
            1 + Math.sin(elapsed * 4) * 0.08,
            1,
            1 + Math.sin(elapsed * 4) * 0.08
          );
          item.pulseRing.scale.setScalar(1 + Math.sin(elapsed * 3) * 0.15);
          (item.pulseRing.material as THREE.MeshBasicMaterial).opacity =
            0.6 + Math.sin(elapsed * 3) * 0.3;
        } else {
          item.pulseRing.scale.setScalar(1);
          (item.pulseRing.material as THREE.MeshBasicMaterial).opacity = 0.35;
        }

        // Realistic cloth wave ripple in wind
        const posAttr = item.flagGeo.attributes.position;
        if (posAttr) {
          const W = item.flagW;
          const waveSpeed = 5.2;
          const waveFreq = (3.2 * Math.PI) / W;
          for (let i = 0; i < posAttr.count; i++) {
            const x = posAttr.getX(i);
            const u = Math.max(0, Math.min(1, x / W));
            const wave1 = Math.sin(x * waveFreq - elapsed * waveSpeed) * (u * 2.8);
            const wave2 = Math.sin(x * waveFreq * 2.1 - elapsed * (waveSpeed * 1.5)) * (u * 0.9);
            const flutter = Math.cos(u * Math.PI * 4 - elapsed * 7.5) * (u * u * 0.5);
            posAttr.setZ(i, wave1 + wave2 + flutter);
          }
          posAttr.needsUpdate = true;
          item.flagGeo.computeVertexNormals();
        }
      });

      // Territorial boundary illumination
      const borderPulse = reducedMotion ? 0.95 : 0.85 + Math.sin(elapsed * 2) * 0.1;
      const curCountry = stateRef.current.activeCountry;
      viBorderMesh.visible = curCountry === "vi";
      (viBorderMesh.material as THREE.LineBasicMaterial).opacity = borderPulse;
      zhBorderMesh.visible = curCountry === "zh";
      (zhBorderMesh.material as THREE.LineBasicMaterial).opacity = borderPulse;
      ukBorderMesh.visible = curCountry === "en";
      (ukBorderMesh.material as THREE.LineBasicMaterial).opacity = borderPulse;

      renderer?.render(scene, camera);
    };

    const loop = createSceneLoop(domElement, animate);
    invalidateScene.current = loop.invalidate;

    const handleResize = () => {
      if (!container || !renderer) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      updateInputBounds();
    };
    window.addEventListener("resize", handleResize);
    const handleContextLost = (event: Event) => {
      event.preventDefault();
      loop.dispose();
      setWebglError(true);
    };
    domElement.addEventListener("webglcontextlost", handleContextLost);

    return () => {
      disposed = true;
      invalidateScene.current = () => {};
      domElement.removeEventListener("webglcontextlost", handleContextLost);
      loop.dispose();
      window.removeEventListener("resize", handleResize);
      input.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("mousemove", onPointerMove);
      window.removeEventListener("mouseup", onPointerUp);
      input.removeEventListener("touchstart", onPointerDown);
      window.removeEventListener("touchmove", onPointerMove);
      window.removeEventListener("touchend", onPointerUp);
      input.removeEventListener("wheel", onWheel);
      input.removeEventListener("click", onClick);
      disposeScene(scene, [colorMap, bumpMap, roughnessMap, cloudsMap, nightMap,
        colorTexture, bumpTexture, waterTexture, nightTexture, cloudsTexture, starTexture]);
      renderer?.dispose();
      renderer?.forceContextLoss();
      if (domElement.parentElement) {
        domElement.parentElement.removeChild(domElement);
      }
    };
  }, []);

  const activeCountryData = COUNTRIES_DATA[activeCountry];
  const languageCourses = publishedCourses?.filter((course) => course.language === activeCountry) ?? [];
  const primaryCourse = languageCourses[0];
  const copy = locale === "vi" ? {
    recovery: "Không thể hiển thị 3D trên thiết bị này. Bạn vẫn có thể học bằng giao diện cơ bản.",
    basic: "Chuyển sang giao diện cơ bản",
    login: "Đăng nhập để xem các khóa học đã xuất bản.",
    empty: "Chưa có khóa học được xuất bản cho ngôn ngữ này.",
    error: "Chưa tải được danh sách khóa học.",
    count: "bài học",
  } : locale === "zh" ? {
    recovery: "此设备无法显示3D。您仍然可以使用基本界面学习。",
    basic: "切换到基本界面", login: "登录以查看已发布的课程。",
    empty: "该语言暂无已发布的课程。", error: "暂时无法加载课程。", count: "课",
  } : {
    recovery: "3D is unavailable on this device. You can keep learning in Basic mode.",
    basic: "Switch to Basic mode", login: "Sign in to see published courses.",
    empty: "No published courses are available for this language yet.",
    error: "Courses could not be loaded.", count: "lessons",
  };

  return (
    <div
      ref={containerRef}
      className="spatial-world-universe"
      aria-label="3D Spatial Photorealistic Globe Universe"
    >
      <div ref={globeInputRef} className="spatial-globe-input" aria-hidden="true" />
      {webglError && (
        <section className="spatial-webgl-recovery" role="alert">
          <p>{copy.recovery}</p>
          <button type="button" onClick={() => {
            const url = new URL(location.href);
            url.searchParams.set("view", "basic");
            location.assign(url);
          }}>
            {copy.basic}
          </button>
        </section>
      )}
      <header
        ref={headerRef}
        className="spatial-hud-topbar"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="spatial-hud-brand">
          <a className="wordmark" href="#home">
            polyglot<span>●</span>
          </a>
          <span className="spatial-glint-badge">EARTH 3D</span>
        </div>

        {/* Balanced Language Selection Pills on Topbar */}
        <div className="spatial-country-pills" role="group" aria-label="Chọn ngôn ngữ học tập">
          {(["en", "zh", "vi"] as LearningCountry[]).map((c) => {
            const data = COUNTRIES_DATA[c];
            const isSelected = activeCountry === c;
            return (
              <button
                key={c}
                type="button"
                aria-pressed={isSelected}
                className={`country-pill-btn ${isSelected ? "active" : ""}`}
                onClick={() => selectCountry(c)}
              >
                <span className="flag-icon">{data.flagCode}</span>
                <span className="country-name">{c === "en" ? "English" : c === "zh" ? "中文" : "Tiếng Việt"}</span>
              </button>
            );
          })}
        </div>

        {/* Global Preference Controls */}
        <div className="spatial-hud-controls header-controls">
          <label className="locale-picker picker-control" title="Ngôn ngữ giao diện">
            <span className="picker-label">
              <Globe size={15} weight="bold" className="picker-icon" />
              <span className="picker-text">VI / EN / 中文</span>
            </span>
            <select
              aria-label="Ngôn ngữ giao diện"
              value={locale}
              disabled={pendingPreferences > 0}
              onChange={(e) => void changeLocale(e.target.value as Locale)}
            >
              <option value="vi">Tiếng Việt</option>
              <option value="en">English</option>
              <option value="zh">中文</option>
            </select>
          </label>

          <PresentationPicker
            locale={locale}
            mode={presentationMode}
            onChange={changePresentationMode}
            disabled={pendingPreferences > 0}
          />

          <SpatialAudioToggle
            presentationMode={presentationMode}
            locale={locale}
          />

          {user ? (
            <div className="spatial-user-pill" title={`Đã đăng nhập: ${user.name}`}>
              <span className="user-avatar-tag">{user.name.slice(0, 2).toUpperCase()}</span>
              <span className="user-name-text">{user.name}</span>
            </div>
          ) : (
            <button
              type="button"
              className="spatial-auth-toggle-btn"
              onClick={() => setAuthModalOpen(true)}
              title="Đăng nhập / Bắt đầu"
              aria-label="Đăng nhập / Bắt đầu"
            >
              <SignIn size={16} weight="bold" />
              <span>{t("login")}</span>
            </button>
          )}
        </div>
      </header>

      {/* Interactive Language & Lesson Mission Capsule */}
      {courseCapsuleOpen ? (
        <aside
          className="spatial-course-capsule"
          role="region"
          aria-label={`Khóa học và lộ trình ${activeCountryData.name}`}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="course-capsule-header">
            <div className="capsule-title-group">
              <span className="capsule-flag-badge">{activeCountryData.flagCode}</span>
              <div>
                <div className="capsule-lang-tag">{t("courses")}</div>
                <h2 className="capsule-country-title">{activeCountryData.langName}</h2>
              </div>
            </div>
            <button
              type="button"
              className="capsule-collapse-btn"
              onClick={() => setCourseCapsuleOpen(false)}
              title="Thu gọn bảng bài học"
              aria-label="Thu gọn bảng bài học"
            >
              <ArrowsInSimple size={18} weight="bold" />
            </button>
          </div>

          <div className="capsule-headline-banner">
            <Sparkle
              size={16}
              weight="fill"
              color={
                activeCountry === "vi"
                  ? "#facc15"
                  : activeCountry === "zh"
                  ? "#f59e0b"
                  : "#38bdf8"
              }
            />
            <span>{activeCountryData.headline}</span>
          </div>

          <SpatialLearningDeck key={`${user?.id ?? "guest"}:${activeCountry}`} userId={user?.id} language={activeCountry} locale={locale} course={primaryCourse} go={onNavigate ?? (() => {})} onAuth={() => setAuthModalOpen(true)} revision={app?.revision} />
          {/* Catalog navigation remains secondary to the direct lesson. */}
          <details className="spatial-course-options"><summary>{t("courses")}</summary>
          {/* Structured Curriculum Levels List */}
          <div className="capsule-levels-list" aria-busy={Boolean(user && !publishedCourses && !catalogError)}>
            <div className="capsule-section-heading">{t("courses")}</div>
            {!user ? <p>{copy.login}</p> : catalogError ? (
              <div role="alert">
                <p>{copy.error}</p>
                <button type="button" onClick={() => setCatalogRevision((revision) => revision + 1)}>{t("retry")}</button>
              </div>
            ) : !publishedCourses ? <p role="status">{t("loading")}</p>
              : !languageCourses.length ? <p>{copy.empty}</p> : null}
            {languageCourses.map((lvl) => (
              <button
                key={lvl.id}
                type="button"
                className="capsule-level-card"
                onClick={() => {
                  if (!user) {
                    setAuthModalOpen(true);
                  } else {
                    onNavigate?.(`courses/${lvl.id}`);
                  }
                }}
              >
                <div className="level-card-info">
                  <strong>{lvl.title[locale] ?? lvl.title.en}</strong>
                  <p>{lvl.description[locale] ?? lvl.description.en}</p>
                </div>
                <div className="level-card-meta">
                  <span className="level-count-pill">{lvl.lessonCount} {copy.count}</span>
                  <CaretRight size={15} weight="bold" />
                </div>
              </button>
            ))}
          </div>

          {/* Quick Auxiliary Action */}
          <div className="capsule-quick-actions">
            <button
              type="button"
              className="capsule-quick-btn"
              onClick={() => user ? onNavigate?.("courses") : setAuthModalOpen(true)}
              title="Xem tất cả khóa học"
            >
              <GraduationCap size={16} weight="bold" />
              <span>Tất Cả Khóa Học</span>
            </button>
          </div>
          </details>
        </aside>
      ) : (
        <button
          type="button"
          className="spatial-course-toggle-pill"
          onClick={() => setCourseCapsuleOpen(true)}
          title={`Mở lộ trình học ${activeCountryData.name}`}
          aria-label={`Mở lộ trình học ${activeCountryData.name}`}
        >
          <span className="pill-flag">{activeCountryData.flagCode}</span>
          <span className="pill-title">BÀI HỌC: {activeCountryData.langName.toUpperCase()}</span>
          <span className="pill-indicator">
            <Sparkle size={14} weight="fill" color="#38bdf8" />
          </span>
        </button>
      )}

      {/* Celestial Moon Widget at Bottom-Left Corner */}
      <SpatialDock
        page="home"
        go={onNavigate ?? ((route) => { if (route !== "home") setAuthModalOpen(true); })}
        user={user}
        onLogout={onLogout}
        onOpenAuth={() => setAuthModalOpen(true)}
        locale={locale}
        presentationMode={presentationMode}
      />

      {/* Centered Liquid Glass Auth Modal for Guest Users */}
      {authModalOpen && (
        <div
          className="spatial-auth-modal-overlay"
          onClick={() => setAuthModalOpen(false)}
        >
          <div
            ref={authDialogRef}
            className="spatial-auth-modal-card"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="Cổng thành viên Polyglot"
          >
            <div className="auth-modal-header">
              <div className="auth-modal-title-group">
                <Sparkle size={20} weight="fill" className="text-cyan" />
                <div>
                  <h3>CỔNG THÀNH VIÊN POLYGLOT</h3>
                  <small>Đăng nhập để lưu tiến độ và lộ trình học 3D</small>
                </div>
              </div>
              <button
                type="button"
                className="auth-modal-close-btn"
                onClick={() => setAuthModalOpen(false)}
                aria-label="Đóng cửa sổ"
              >
                <X size={18} weight="bold" />
              </button>
            </div>
            <div className="auth-modal-body">
              <Auth
                locale={locale}
                onUser={(u) => {
                  setAuthModalOpen(false);
                  onUser?.(u);
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Assistant Bubble: Render ONLY when user is logged in, fixed bottom-right */}
      {user && (
        <StudyAssistant
          scope={{ kind: "product" }}
          explanation={locale}
          locale={locale}
        />
      )}
    </div>
  );
}
