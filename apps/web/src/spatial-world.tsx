import React, { useContext, useEffect, useId, useRef, useState } from "react";
import {
  ACESFilmicToneMapping,
  AdditiveBlending,
  AmbientLight,
  BackSide,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  CatmullRomCurve3,
  Color,
  CylinderGeometry,
  DirectionalLight,
  DoubleSide,
  Float32BufferAttribute,
  FrontSide,
  Group,
  HemisphereLight,
  LineBasicMaterial,
  LineSegments,
  LoadingManager,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  NormalBlending,
  PerspectiveCamera,
  PlaneGeometry,
  Points,
  Quaternion,
  Raycaster,
  RingGeometry,
  SRGBColorSpace,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  Texture,
  TextureLoader,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three";
import { AccessibleModal } from "./accessible-modal.js";
import { disposeScene } from "./dispose-scene.js";
import {
  createSceneLoop,
  readMotion3dPreference,
  setMotion3dPreference,
  type Motion3dPreference,
} from "./scene-loop.js";
import { createStarTexture, createStarMaterial, STAR_COLORS } from "./scene-particles.js";
import type {
  Locale,
  Course,
  User,
  ThemeMode,
  PresentationMode,
} from "../../../packages/contracts/index.js";
import { CompassIcon as Compass } from "@phosphor-icons/react/dist/icons/Compass";
import { XIcon as X } from "@phosphor-icons/react/dist/icons/X";
import { GraduationCapIcon as GraduationCap } from "@phosphor-icons/react/dist/icons/GraduationCap";
import { CaretRightIcon as CaretRight } from "@phosphor-icons/react/dist/icons/CaretRight";
import { ArrowsInSimpleIcon as ArrowsInSimple } from "@phosphor-icons/react/dist/icons/ArrowsInSimple";
import { PlayIcon as Play } from "@phosphor-icons/react/dist/icons/Play";
import { PauseIcon as Pause } from "@phosphor-icons/react/dist/icons/Pause";
import { Auth } from "./auth-form.js";
import { api } from "./api.js";
import { StudyAssistant } from "./lesson-assistant.js";
import { spatialAudio } from "./spatial-audio.js";
import { translator } from "./i18n.js";
import { SpatialDock } from "./spatial-dock.js";
import { SpatialLearningDeck } from "./spatial-learning-deck.js";
import { UnifiedTopbar } from "./shell/UnifiedTopbar.js";
import { AppContext } from "./context.js";
import { BootLoadingOverlay } from "./boot-loading-overlay.js";
import { isRepeatVisitFastPath, type LoadingPhase } from "./loading-progress.js";
import {
  VIETNAM_BORDER_RINGS,
  CHINA_BORDER_RINGS,
  UK_BORDER_RINGS,
  US_BORDER_RINGS,
  WORLD_BORDER_SEGMENTS,
} from "./geo-borders.js";
import { buildBorderPositions, fitGlobeDistance } from "./geo-coords.js";
import { sanitizeNightCityLightsTexture } from "./earth-night-sanitize.js";
import { cacheEarthImage, getCachedEarthImage } from "./cinematic-earth.js";
export { fitGlobeDistance };

const SCRATCH_AXIS_Y = new Vector3(0, 1, 0);
const SCRATCH_AXIS_X = new Vector3(1, 0, 0);
const SCRATCH_QY = new Quaternion();
const SCRATCH_QX = new Quaternion();
const SCRATCH_DELTA_Q = new Quaternion();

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
  streakDays?: number;
  onUser?: (u: User) => void;
  user?: User | null;
  onNavigate?: (route: string) => void;
  onLogout?: () => void;
}

export type LearningCountry = "vi" | "en" | "zh";

function MiniCountryFlag({ country }: { country: LearningCountry }) {
  if (country === "vi") {
    return (
      <svg className="country-svg-flag" width="22" height="15" viewBox="0 0 30 20" aria-hidden="true">
        <rect width="30" height="20" rx="3" fill="#DA251D" />
        <polygon
          points="15,4.2 16.5,8.6 21.1,8.6 17.4,11.3 18.8,15.7 15,13 11.2,15.7 12.6,11.3 8.9,8.6 13.5,8.6"
          fill="#FDE047"
        />
      </svg>
    );
  }
  if (country === "zh") {
    return (
      <svg className="country-svg-flag" width="22" height="15" viewBox="0 0 30 20" aria-hidden="true">
        <rect width="30" height="20" rx="3" fill="#DE2910" />
        <polygon points="6,2.8 6.8,5.1 9.2,5.1 7.3,6.5 8,8.8 6,7.4 4,8.8 4.7,6.5 2.8,5.1 5.2,5.1" fill="#FDE047" />
        <circle cx="11.2" cy="3.2" r="0.85" fill="#FDE047" />
        <circle cx="12.8" cy="5.1" r="0.85" fill="#FDE047" />
        <circle cx="12.8" cy="7.5" r="0.85" fill="#FDE047" />
        <circle cx="11.2" cy="9.2" r="0.85" fill="#FDE047" />
      </svg>
    );
  }
  return (
    <svg className="country-svg-flag" width="22" height="15" viewBox="0 0 30 20" aria-hidden="true">
      <clipPath id="polyglot-uk-clip">
        <rect width="30" height="20" rx="3" />
      </clipPath>
      <g clipPath="url(#polyglot-uk-clip)">
        <rect width="30" height="20" fill="#012169" />
        <path d="M0 0 L30 20 M30 0 L0 20" stroke="#FFFFFF" strokeWidth="3.6" />
        <path d="M0 0 L30 20 M30 0 L0 20" stroke="#C8102E" strokeWidth="1.6" />
        <path d="M15 0 V20 M0 10 H30" stroke="#FFFFFF" strokeWidth="5.4" />
        <path d="M15 0 V20 M0 10 H30" stroke="#C8102E" strokeWidth="3" />
      </g>
    </svg>
  );
}

// Helper to convert Spherical Latitude / Longitude to 3D Cartesian coordinates
function latLngToVector3(lat: number, lng: number, radius: number): Vector3 {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lng + 180) * (Math.PI / 180);
  return new Vector3(
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta)
  );
}

// Procedural Equirectangular High-Res Texture Generator for Photorealistic Earth
function generatePhotorealisticEarthTextures(): {
  colorMap: CanvasTexture;
  bumpMap: CanvasTexture;
  roughnessMap: CanvasTexture;
  cloudsMap: CanvasTexture;
  nightMap: CanvasTexture;
} {
  const W = 1024;
  const H = 512;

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
  roughCtx.fillRect(0, 0, W, H);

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
    colorMap: new CanvasTexture(colorCanvas),
    bumpMap: new CanvasTexture(bumpCanvas),
    roughnessMap: new CanvasTexture(roughCanvas),
    cloudsMap: new CanvasTexture(cloudCanvas),
    nightMap: new CanvasTexture(nightCanvas),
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
    pinColor: 0xe11d48,
    hologramColor: 0xf43f5e,
    headline: "6 Thanh điệu F0, Ngữ âm & Hệ chữ Quốc Ngữ",
  },
  en: {
    name: "United Kingdom & Global",
    flagCode: "GB",
    langName: "English (Global)",
    lat: 54.0,
    lng: -2.0,
    pinColor: 0x60a5fa,
    hologramColor: 0x38bdf8,
    headline: "CEFR A1 — C2 European Framework",
  },
  zh: {
    name: "China (中国)",
    flagCode: "CN",
    langName: "Chinese (中文)",
    lat: 35.0,
    lng: 104.0,
    pinColor: 0xe11d48,
    hologramColor: 0xf43f5e,
    headline: "Hanzi, Pinyin Tones & 214 Radicals 3D",
  },
};

function localizedCountryInfo(code: LearningCountry, locale: Locale) {
  const base = COUNTRIES_DATA[code];
  if (locale === "vi") {
    if (code === "vi") return { ...base, name: "Việt Nam", langName: "Tiếng Việt", headline: "6 Thanh điệu F0, Ngữ âm & Hệ chữ Quốc Ngữ" };
    if (code === "en") return { ...base, name: "Anh Quốc & Toàn cầu", langName: "English (Toàn cầu)", headline: "Khung tham chiếu Châu Âu CEFR A1 — C2" };
    return { ...base, name: "Trung Quốc (中国)", langName: "Tiếng Trung (中文)", headline: "Hán tự, Pinyin thanh điệu & 214 Bộ thủ 3D" };
  }
  if (locale === "zh") {
    if (code === "vi") return { ...base, name: "越南 (Việt Nam)", langName: "越南语 (Tiếng Việt)", headline: "6 声调 F0、语音与国语字体系" };
    if (code === "en") return { ...base, name: "英国与全球", langName: "英语 (English)", headline: "欧洲 CEFR A1 — C2 分级体系" };
    return { ...base, name: "中国", langName: "中文 (汉语)", headline: "汉字、拼音声调与 214 部首 3D" };
  }
  if (code === "vi") return { ...base, name: "Vietnam", langName: "Vietnamese", headline: "6 F0 Tones, Phonetics & Quốc Ngữ Script" };
  if (code === "en") return { ...base, name: "United Kingdom & Global", langName: "English (Global)", headline: "CEFR A1 — C2 Proficiency Track" };
  return { ...base, name: "China", langName: "Chinese (中文)", headline: "Hanzi, Pinyin Tones & 214 3D Radicals" };
}

export function SpatialWorld({
  locale,
  changeLocale,
  themeMode: _themeMode,
  changeTheme: _changeTheme,
  presentationMode,
  changePresentationMode,
  pendingPreferences,
  streakDays: propStreakDays,
  onUser,
  user,
  onNavigate,
  onLogout,
}: SpatialWorldProps) {
  const app = useContext(AppContext);
  const effectiveStreakDays = propStreakDays ?? app?.streakDays ?? 0;
  const containerRef = useRef<HTMLDivElement>(null);
  const globeInputRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLElement>(null);
  const authModalTitleId = useId();
  const invalidateScene = useRef(() => {});
  const loopRef = useRef<ReturnType<typeof createSceneLoop> | null>(null);
  const [activeCountry, setActiveCountry] = useState<LearningCountry>(
    app?.activeCourseLanguage === "zh" || app?.activeCourseLanguage === "vi"
      ? app.activeCourseLanguage
      : "en",
  );
  useEffect(() => {
    const syncLang = app?.activeCourseLanguage;
    if (syncLang === "en" || syncLang === "zh" || syncLang === "vi") {
      setActiveCountry(syncLang);
    }
  }, [app?.activeCourseLanguage]);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const authModalOpenRef = useRef(false);
  authModalOpenRef.current = authModalOpen;
  useEffect(() => {
    loopRef.current?.setPaused(
      authModalOpen || document.documentElement.dataset["3dModalOpen"] === "true",
    );
  }, [authModalOpen]);
  const [courseCapsuleOpen, setCourseCapsuleOpen] = useState(true);
  const [webglError, setWebglError] = useState(false);
  const [recoveryKey, setRecoveryKey] = useState(0);
  const [publishedCourses, setPublishedCourses] = useState<Course[] | null>(null);
  const [catalogError, setCatalogError] = useState(false);
  const [catalogRevision, setCatalogRevision] = useState(0);
  const [worldReady, setWorldReady] = useState<boolean>(() => isRepeatVisitFastPath());
  const [worldProgress, setWorldProgress] = useState<number>(() => (isRepeatVisitFastPath() ? 100 : 15));
  const [worldPhase, setWorldPhase] = useState<LoadingPhase>("assets");
  useEffect(() => {
    if (worldReady) return;
    const timer = window.setTimeout(() => {
      setWorldProgress(100);
      setWorldPhase("ready");
      setWorldReady(true);
    }, 3500);
    return () => window.clearTimeout(timer);
  }, [worldReady]);
  const [motionPref, setMotionPref] = useState<Motion3dPreference>(() => readMotion3dPreference());
  const [osReducedMotion, setOsReducedMotion] = useState(() =>
    typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches,
  );
  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = () => setOsReducedMotion(mq.matches);
    const onPref = () => setMotionPref(readMotion3dPreference());
    mq.addEventListener("change", onChange);
    window.addEventListener("polyglot:motion3d-changed", onPref);
    return () => {
      mq.removeEventListener("change", onChange);
      window.removeEventListener("polyglot:motion3d-changed", onPref);
    };
  }, []);
  const motionActive = motionPref === "on" || (motionPref === "auto" && !osReducedMotion);
  const toggle3dMotion = () => {
    const next: Motion3dPreference = motionActive ? "off" : "on";
    setMotion3dPreference(next);
    setMotionPref(next);
    invalidateScene.current();
  };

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
    courseCapsuleOpen: true,
    targetCamDist: 430,
    currentCamDist: 430,
    isInteracting: false,
    prevPointerX: 0,
    prevPointerY: 0,
    dragDistance: 0,
    pinHeightOffset: 0,
  });
  stateRef.current.activeCountry = activeCountry;
  stateRef.current.courseCapsuleOpen = courseCapsuleOpen;
  useEffect(() => invalidateScene.current(), [activeCountry, courseCapsuleOpen]);

  // Rotation controller reference for smooth orientation updates
  const rotationControl = useRef<{
    setTargetOrientation: (q: Quaternion, dist?: number) => void;
    addDeltaRotation: (deltaX: number, deltaY: number) => void;
  }>({
    setTargetOrientation: () => {},
    addDeltaRotation: () => {},
  });

  const createUprightGlobeQuaternion = (lat: number, lng: number) => {
    const v = latLngToVector3(lat, lng, 1.0).normalize();
    const h = Math.hypot(v.x, v.z);
    const yaw = Math.atan2(-v.x, v.z);
    const pitch = Math.max(-0.46, Math.min(0.46, Math.atan2(v.y, h)));
    const qYaw = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), yaw);
    const qPitch = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), pitch);
    return qPitch.multiply(qYaw).normalize();
  };

  const selectCountry = (c: LearningCountry) => {
    setActiveCountry(c);
    app?.setActiveCourseLanguage?.(c);
    setCourseCapsuleOpen(true);
    stateRef.current.pinHeightOffset = 50;
    spatialAudio.playShockwaveSound();

    const data = COUNTRIES_DATA[c];
    const targetQ = createUprightGlobeQuaternion(data.lat, data.lng);
    const w = containerRef.current?.clientWidth || window.innerWidth;
    const h = containerRef.current?.clientHeight || window.innerHeight;
    rotationControl.current.setTargetOrientation(
      targetQ,
      Math.max(430, fitGlobeDistance(w, h) * 1.16),
    );
  };

  useEffect(() => {
    const container = containerRef.current;
    const input = globeInputRef.current;
    if (!container || !input) return;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    const initialDist = fitGlobeDistance(width, height) * 1.22;
    stateRef.current.targetCamDist = initialDist;
    stateRef.current.currentCamDist = initialDist;
    let disposed = false;

    // 1. Scene & Camera Setup
    const scene = new Scene();
    const camera = new PerspectiveCamera(45, width / height, 1, 10000);
    const applyDesktopCameraFrame = (w: number, h: number) => {
      camera.clearViewOffset();
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    applyDesktopCameraFrame(width, height);
    camera.position.set(0, 0, initialDist);
    camera.lookAt(0, 0, 0);

    // 2. WebGL Renderer
    const rawDpr = window.devicePixelRatio || 1;
    let renderer: WebGLRenderer | null = null;
    try {
      renderer = new WebGLRenderer({
        alpha: true,
        antialias: rawDpr < 1.5,
        powerPreference: "high-performance",
      });
      renderer.setPixelRatio(Math.min(rawDpr, 1.5));
      renderer.setSize(width, height);
      renderer.toneMapping = ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.15;
      container.appendChild(renderer.domElement);
    } catch {
      renderer?.dispose();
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

    // 3. Warm Sunlit Front Hemisphere & Atmospheric Cosmic Rim Lighting
    const sunLight = new DirectionalLight(0xfff8ee, 2.9);
    sunLight.position.set(220, 180, 480);
    scene.add(sunLight);

    const cosmicRimLight = new DirectionalLight(0x38bdf8, 1.35);
    cosmicRimLight.position.set(-400, -180, -320);
    scene.add(cosmicRimLight);

    const ambientLight = new AmbientLight(0xffffff, 0.95);
    scene.add(ambientLight);
    const daylightHemi = new HemisphereLight(
      0xfaf8f4,
      0xdcd8ce,
      document.documentElement.dataset.theme === "light" ? 1.55 : 0.2,
    );
    scene.add(daylightHemi);

    // 4. Photorealistic Starfield
    const starCount = 1800;
    const starGeo = new BufferGeometry();
    const starPos = new Float32Array(starCount * 3);
    const starCol = new Float32Array(starCount * 3);

    const palette = STAR_COLORS.map((color) => new Color(color));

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

    starGeo.setAttribute("position", new BufferAttribute(starPos, 3));
    starGeo.setAttribute("color", new BufferAttribute(starCol, 3));
    const starTexture = createStarTexture();
    const starMat = createStarMaterial(starTexture, 1.85, 0.92);
    const stars = new Points(starGeo, starMat);
    scene.add(stars);

    // Near-field Orbital Aurora / Stardust Bokeh Particles (drifts gracefully around Earth)
    const dustCount = 240;
    const dustGeo = new BufferGeometry();
    const dustPos = new Float32Array(dustCount * 3);
    const dustCol = new Float32Array(dustCount * 3);
    const dustPalette = [new Color(0x8aa0ff), new Color(0xe0f2fe), new Color(0xf5dc9b)];
    for (let i = 0; i < dustCount; i++) {
      const i3 = i * 3;
      const r = 235 + Math.random() * 480;
      const th = Math.random() * Math.PI * 2;
      const ph = (Math.random() - 0.5) * Math.PI * 0.72;
      dustPos[i3] = r * Math.cos(ph) * Math.cos(th);
      dustPos[i3 + 1] = r * Math.sin(ph);
      dustPos[i3 + 2] = r * Math.cos(ph) * Math.sin(th);
      const dc = dustPalette[i % dustPalette.length]!;
      dustCol[i3] = dc.r;
      dustCol[i3 + 1] = dc.g;
      dustCol[i3 + 2] = dc.b;
    }
    dustGeo.setAttribute("position", new BufferAttribute(dustPos, 3));
    dustGeo.setAttribute("color", new BufferAttribute(dustCol, 3));
    const dustMat = createStarMaterial(starTexture, 4.4, 0.62);
    const cosmicDust = new Points(dustGeo, dustMat);
    scene.add(cosmicDust);

    // 5. Solid Photorealistic Earth Globe Group
    const GLOBE_RADIUS = 160;
    const globeGroup = new Group();
    scene.add(globeGroup);

    // Lazy Procedural Fallback Earth Textures (allocated ONLY if NASA textures error)
    let fallbackTextures: ReturnType<typeof generatePhotorealisticEarthTextures> | null = null;
    const getFallbacks = () => {
      if (!fallbackTextures) fallbackTextures = generatePhotorealisticEarthTextures();
      return fallbackTextures;
    };

    // High-Resolution NASA Texture Loader wired to THREE.LoadingManager
    const loadingManager = new LoadingManager();
    loadingManager.onProgress = (_url, loaded, total) => {
      if (disposed || total <= 0) return;
      setWorldPhase("assets");
      setWorldProgress(Math.min(90, Math.max(15, Math.round((loaded / total) * 90))));
    };
    loadingManager.onLoad = () => {
      if (disposed) return;
      setWorldPhase("shaders");
      setWorldProgress(94);
      const finishWarmup = () => {
        if (disposed) return;
        setWorldProgress(100);
        setWorldPhase("ready");
        setWorldReady(true);
      };
      if (renderer && typeof renderer.compileAsync === "function") {
        void renderer.compileAsync(scene, camera).then(
          () => {
            if (!disposed) {
              renderer?.render(scene, camera);
              finishWarmup();
            }
          },
          finishWarmup,
        );
      } else {
        renderer?.compile(scene, camera);
        finishWarmup();
      }
    };
    const textureLoader = new TextureLoader(loadingManager);

    const cachedColorImg = getCachedEarthImage("earth-blue-marble.jpg");
    const cachedColorTexture = cachedColorImg ? new Texture(cachedColorImg) : null;
    if (cachedColorTexture) {
      cachedColorTexture.colorSpace = SRGBColorSpace;
      cachedColorTexture.needsUpdate = true;
    }
    const colorTexture = textureLoader.load(
      "/textures/earth-blue-marble.jpg",
      (tex) => {
        if (disposed) { tex.dispose(); return; }
        cacheEarthImage("earth-blue-marble.jpg", tex.image);
        tex.colorSpace = SRGBColorSpace;
        earthMat.map = tex;
        earthMat.needsUpdate = true;
        invalidateScene.current();
      },
      undefined,
      () => {
        if (disposed) return;
        earthMat.map = getFallbacks().colorMap;
        earthMat.needsUpdate = true;
        invalidateScene.current();
      }
    );
    colorTexture.colorSpace = SRGBColorSpace;

    const bumpTexture = textureLoader.load(
      "/textures/earth-topology.png",
      (tex) => {
        if (disposed) { tex.dispose(); return; }
        cacheEarthImage("earth-topology.png", tex.image);
        earthMat.needsUpdate = true;
        invalidateScene.current();
      },
      undefined,
      () => {
        if (disposed) return;
        earthMat.bumpMap = getFallbacks().bumpMap;
        earthMat.needsUpdate = true;
        invalidateScene.current();
      }
    );

    const waterTexture = textureLoader.load(
      "/textures/earth-water.png",
      (tex) => {
        if (disposed) { tex.dispose(); return; }
        cacheEarthImage("earth-water.png", tex.image);
        earthMat.needsUpdate = true;
        invalidateScene.current();
      },
      undefined,
      () => {
        if (disposed) return;
        earthMat.roughnessMap = getFallbacks().roughnessMap;
        earthMat.needsUpdate = true;
        invalidateScene.current();
      }
    );

    let cleanNightTexture: CanvasTexture | null = null;
    const nightTexture = textureLoader.load(
      "/textures/earth-night.jpg",
      (tex) => {
        if (disposed) { tex.dispose(); return; }
        cacheEarthImage("earth-night.jpg", tex.image);
        const sanitized = sanitizeNightCityLightsTexture(tex);
        if (sanitized) {
          cleanNightTexture?.dispose();
          cleanNightTexture = sanitized;
          earthMat.emissiveMap = sanitized;
          earthMat.emissiveIntensity = 0.72;
        }
        earthMat.needsUpdate = true;
        invalidateScene.current();
      },
      undefined,
      () => {
        if (disposed) return;
        earthMat.emissiveMap = getFallbacks().nightMap;
        earthMat.needsUpdate = true;
        invalidateScene.current();
      }
    );

    const cloudsTexture = textureLoader.load(
      "/textures/earth-clouds.png",
      (tex) => {
        if (disposed) { tex.dispose(); return; }
        cacheEarthImage("earth-clouds.png", tex.image);
        cloudMat.needsUpdate = true;
        invalidateScene.current();
      },
      undefined,
      () => {
        if (disposed) return;
        if (cloudMat.uniforms.uMap) {
          cloudMat.uniforms.uMap.value = getFallbacks().cloudsMap;
        }
        cloudMat.needsUpdate = true;
        invalidateScene.current();
      }
    );

    const earthGeo = new SphereGeometry(GLOBE_RADIUS, 96, 64);
    const earthMat = new MeshStandardMaterial({
      map: cachedColorTexture ?? colorTexture,
      bumpMap: bumpTexture,
      bumpScale: 2.6,
      roughnessMap: waterTexture,
      roughness: 0.78,
      metalness: 0.07,
      emissiveMap: nightTexture,
      emissive: new Color(0xfff1c2),
      emissiveIntensity: 0.9,
    });
    const earthMesh = new Mesh(earthGeo, earthMat);
    globeGroup.add(earthMesh);

    // Cartographic Graticule Grid batched into 2 LineSegments draw calls
    const majorGraticulePts: number[] = [];
    const minorGraticulePts: number[] = [];
    const graticuleRadius = GLOBE_RADIUS * 1.0016;

    for (const lat of [-75, -60, -45, -30, -23.5, -15, 0, 15, 23.5, 30, 45, 60, 75]) {
      const target = lat === 0 || Math.abs(lat) === 23.5 ? majorGraticulePts : minorGraticulePts;
      const phi = (90 - lat) * (Math.PI / 180);
      const y = graticuleRadius * Math.cos(phi);
      const ringRadius = graticuleRadius * Math.sin(phi);
      const segments = 96;
      for (let i = 0; i < segments; i++) {
        const th1 = (i / segments) * Math.PI * 2;
        const th2 = ((i + 1) / segments) * Math.PI * 2;
        target.push(
          Math.cos(th1) * ringRadius, y, Math.sin(th1) * ringRadius,
          Math.cos(th2) * ringRadius, y, Math.sin(th2) * ringRadius,
        );
      }
    }

    const minMeridianPhi = (15 * Math.PI) / 180;
    const maxMeridianPhi = (165 * Math.PI) / 180;
    for (let lng = -180; lng < 180; lng += 30) {
      const target = lng === 0 ? majorGraticulePts : minorGraticulePts;
      const theta = (lng + 180) * (Math.PI / 180);
      const segments = 56;
      for (let i = 0; i < segments; i++) {
        const ph1 = minMeridianPhi + (i / segments) * (maxMeridianPhi - minMeridianPhi);
        const ph2 = minMeridianPhi + ((i + 1) / segments) * (maxMeridianPhi - minMeridianPhi);
        target.push(
          -graticuleRadius * Math.sin(ph1) * Math.cos(theta),
          graticuleRadius * Math.cos(ph1),
          graticuleRadius * Math.sin(ph1) * Math.sin(theta),
          -graticuleRadius * Math.sin(ph2) * Math.cos(theta),
          graticuleRadius * Math.cos(ph2),
          graticuleRadius * Math.sin(ph2) * Math.sin(theta),
        );
      }
    }

    const majorGeo = new BufferGeometry();
    majorGeo.setAttribute("position", new Float32BufferAttribute(majorGraticulePts, 3));
    globeGroup.add(
      new LineSegments(
        majorGeo,
        new LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.24, depthWrite: false }),
      ),
    );
    const minorGeo = new BufferGeometry();
    minorGeo.setAttribute("position", new Float32BufferAttribute(minorGraticulePts, 3));
    globeGroup.add(
      new LineSegments(
        minorGeo,
        new LineBasicMaterial({ color: 0x0284c7, transparent: true, opacity: 0.09, depthWrite: false }),
      ),
    );

    // Global Sovereign Country Borders for all 177 nations directly into Float32Array
    const worldBorderGeo = new BufferGeometry();
    worldBorderGeo.setAttribute(
      "position",
      new BufferAttribute(
        buildBorderPositions(WORLD_BORDER_SEGMENTS, [], GLOBE_RADIUS * 1.0025),
        3,
      ),
    );
    const worldBorderMat = new LineBasicMaterial({
      color: 0x60a5fa,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    });
    const worldBorderMesh = new LineSegments(worldBorderGeo, worldBorderMat);
    globeGroup.add(worldBorderMesh);

    // Dual Rayleigh Atmospheric Limb Glow (Inner Fresnel + Outer BackSide Scatter)
    const atmosphereGeo = new SphereGeometry(GLOBE_RADIUS * 1.022, 64, 40);
    const atmosphereMat = new ShaderMaterial({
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
          float fresnel = pow(1.0 - max(dot(normal, viewDir), 0.0), 4.4);
          gl_FragColor = vec4(color, fresnel * 0.72);
        }
      `,
      uniforms: {
        color: { value: new Color(0x38bdf8) },
      },
      blending: AdditiveBlending,
      side: FrontSide,
      transparent: true,
      depthWrite: false,
    });
    const atmosphereMesh = new Mesh(atmosphereGeo, atmosphereMat);
    globeGroup.add(atmosphereMesh);

    const outerHaloGeo = new SphereGeometry(GLOBE_RADIUS * 1.058, 48, 32);
    const outerHaloMat = new ShaderMaterial({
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
          float glow = pow(max(0.58 - dot(-normal, viewDir), 0.0), 2.8);
          gl_FragColor = vec4(color, glow * 0.34);
        }
      `,
      uniforms: { color: { value: new Color(0x60a5fa) } },
      blending: AdditiveBlending,
      side: BackSide,
      transparent: true,
      depthWrite: false,
    });
    globeGroup.add(new Mesh(outerHaloGeo, outerHaloMat));

    // Great-Circle Learning Flight Arcs + Traveling Pulse Orbs (VI <-> ZH <-> EN)
    const arcsGroup = new Group();
    globeGroup.add(arcsGroup);
    const isLightMode = document.documentElement.dataset.theme === "light";
    const arcPairs: Array<[LearningCountry, LearningCountry, number, number]> = [
      ["vi", "zh", 0x34d399, 0x047857],
      ["vi", "en", 0x60a5fa, 0x1d4ed8],
      ["zh", "en", 0x9eb1ff, 0x7c2d12],
    ];
    const learningArcOrbs: Array<{ curve: CatmullRomCurve3; mesh: Mesh; phase: number; speed: number }> = [];
    const arcMaterials: Array<{ mat: MeshBasicMaterial; darkHex: number; lightHex: number }> = [];
    arcPairs.forEach(([fromCode, toCode, darkColor, lightColor], idx) => {
      const fromData = COUNTRIES_DATA[fromCode];
      const toData = COUNTRIES_DATA[toCode];
      const pStart = latLngToVector3(fromData.lat, fromData.lng, GLOBE_RADIUS + 1.5);
      const pEnd = latLngToVector3(toData.lat, toData.lng, GLOBE_RADIUS + 1.5);
      const midA = pStart.clone().lerp(pEnd, 0.33).normalize().multiplyScalar(GLOBE_RADIUS + 13);
      const apex = pStart.clone().add(pEnd).multiplyScalar(0.5).normalize().multiplyScalar(GLOBE_RADIUS + 18);
      const midB = pStart.clone().lerp(pEnd, 0.67).normalize().multiplyScalar(GLOBE_RADIUS + 13);
      const curve = new CatmullRomCurve3([pStart, midA, apex, midB, pEnd]);
      const arcGeo = new TubeGeometry(curve, 56, 0.6, 8, false);
      const arcMat = new MeshBasicMaterial({
        color: isLightMode ? lightColor : darkColor,
        transparent: true,
        opacity: isLightMode ? 0.72 : 0.46,
        blending: isLightMode ? NormalBlending : AdditiveBlending,
        depthWrite: false,
      });
      arcMaterials.push({ mat: arcMat, darkHex: darkColor, lightHex: lightColor });
      arcsGroup.add(new Mesh(arcGeo, arcMat));
      const orb = new Mesh(
        new SphereGeometry(1.15, 14, 14),
        new MeshBasicMaterial({ color: isLightMode ? 0x1d4ed8 : 0xe0f2fe, transparent: true, opacity: 0.9 }),
      );
      arcsGroup.add(orb);
      learningArcOrbs.push({ curve, mesh: orb, phase: 0.36 + idx * 0.18, speed: 0.11 + idx * 0.02 });
    });

    // Volumetric Atmospheric Cloud Sphere (faded at poles to prevent equirectangular pinch)
    const cloudGeo = new SphereGeometry(GLOBE_RADIUS * 1.01, 64, 40);
    const cloudMat = new ShaderMaterial({
      uniforms: {
        uMap: { value: cloudsTexture },
        uOpacity: { value: 0.56 },
      },
      vertexShader: `
        varying vec2 vUv;
        varying float vPolarFade;
        varying float vLit;
        void main() {
          vUv = uv;
          vec3 nObj = normalize(normal);
          vPolarFade = 1.0 - smoothstep(0.76, 0.94, abs(nObj.y));
          vec3 nWorld = normalize(mat3(modelMatrix) * nObj);
          vLit = 0.62 + 0.38 * max(dot(nWorld, normalize(vec3(-0.35, 0.52, 0.88))), 0.0);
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
    });
    const cloudMesh = new Mesh(cloudGeo, cloudMat);
    globeGroup.add(cloudMesh);

    // Typographic Ocean & Reference Labels (crisp frosted pill badges at 1.084R: 100% immune to terrain contrast & horizon depth-clip)
    const createGeoLabel = (
      text: string,
      lat: number,
      lng: number,
      color = "#f8fafc",
      scaleW = 34,
      withPill = true,
    ) => {
      const canvas = document.createElement("canvas");
      canvas.width = 1024;
      canvas.height = 256;
      const lCtx = canvas.getContext("2d")!;
      lCtx.font = `700 108px ${GLOBAL_FONT_STACK}`;
      const measuredW = Math.min(880, Math.ceil(lCtx.measureText(text).width));
      const pillW = Math.max(360, measuredW + 104);
      const pillH = 186;
      const pillX = (1024 - pillW) / 2;
      const pillY = (256 - pillH) / 2;

      if (withPill) {
        lCtx.fillStyle = "rgba(6, 10, 20, 0.88)";
        lCtx.beginPath();
        lCtx.roundRect(pillX, pillY, pillW, pillH, 92);
        lCtx.fill();
        lCtx.strokeStyle =
          color === "#ffe4e6"
            ? "rgba(251, 113, 133, 0.72)"
            : "rgba(186, 230, 253, 0.42)";
        lCtx.lineWidth = 6;
        lCtx.stroke();
      }

      lCtx.textAlign = "center";
      lCtx.textBaseline = "middle";
      if (!withPill) {
        lCtx.lineJoin = "round";
        lCtx.strokeStyle = "rgba(2, 6, 23, 0.92)";
        lCtx.lineWidth = 14;
        lCtx.strokeText(text, 512, 128, 900);
      }
      lCtx.fillStyle = color;
      lCtx.fillText(text, 512, 130, 880);

      const tex = new CanvasTexture(canvas);
      tex.colorSpace = SRGBColorSpace;
      const mat = new SpriteMaterial({ map: tex, transparent: true, opacity: 0.98, depthWrite: false });
      const sprite = new Sprite(mat);
      sprite.scale.set(scaleW, scaleW * 0.25, 1);
      const pos = latLngToVector3(lat, lng, GLOBE_RADIUS * 1.084);
      sprite.position.copy(pos);
      return sprite;
    };

    const labelsGroup = new Group();
    globeGroup.add(labelsGroup);
    const geoLabelSprites: Array<{ sprite: Sprite; baseOpacity: number }> = [];
    const addGeoLabel = (
      text: string,
      lat: number,
      lng: number,
      color = "#f8fafc",
      scaleW = 34,
      withPill = true,
      baseOpacity = 0.96,
    ) => {
      const sp = createGeoLabel(text, lat, lng, color, scaleW, withPill);
      labelsGroup.add(sp);
      geoLabelSprites.push({ sprite: sp, baseOpacity });
    };
    addGeoLabel("PACIFIC OCEAN", 0, -160, "rgba(125, 211, 252, 0.78)", 28, false, 0.82);
    addGeoLabel("ATLANTIC OCEAN", 5, -30, "rgba(125, 211, 252, 0.78)", 28, false, 0.82);
    addGeoLabel("INDIAN OCEAN", -15, 75, "rgba(125, 211, 252, 0.88)", 30, false, 0.88);
    addGeoLabel("BIỂN ĐÔNG", 10.6, 113.8, "#f8fafc", 28, true, 0.96);
    addGeoLabel("VIỆT NAM", 13.4, 101.8, "#ffe4e6", 28, true, 0.96);
    addGeoLabel("Q.Đ HOÀNG SA (VN)", 18.8, 119.2, "#f8fafc", 36, true, 0.96);
    addGeoLabel("Q.Đ TRƯỜNG SA (VN)", 6.2, 115.6, "#f8fafc", 36, true, 0.96);

    // 6. Interactive 3D National Flagpoles & Waving National Flags
    const pinsGroup = new Group();
    globeGroup.add(pinsGroup);

    // Country Territorial Boundaries
    const boundariesGroup = new Group();
    globeGroup.add(boundariesGroup);

    const createCountryBorders = (rings: [number, number][][], color: number) => {
      const pts: Vector3[] = [];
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
      const geo = new BufferGeometry().setFromPoints(pts);
      const mat = new LineBasicMaterial({
        color,
        linewidth: 1,
        transparent: true,
        opacity: 0.95,
        depthWrite: false,
      });
      return new LineSegments(geo, mat);
    };

    const viBorderMesh = createCountryBorders(VIETNAM_BORDER_RINGS, 0xf43f5e);
    boundariesGroup.add(viBorderMesh);

    const zhBorderMesh = createCountryBorders(CHINA_BORDER_RINGS, 0xf43f5e);
    boundariesGroup.add(zhBorderMesh);

    const ukBorderMesh = createCountryBorders(
      [...UK_BORDER_RINGS, ...US_BORDER_RINGS],
      0x60a5fa
    );
    boundariesGroup.add(ukBorderMesh);

    const flagWaveTime = { value: 0 };
    const flagMeshes: {
      country: LearningCountry;
      root: Group;
      flagPivot: Group;
      pole: Mesh;
      finial: Mesh;
      pedestal: Mesh;
      pulseRing: Mesh;
      flagMesh: Mesh;
      hitMesh: Mesh;
      flagGeo: PlaneGeometry;
      flagW: number;
      flagH: number;
      beam: Mesh;
      basePos: Vector3;
      normal: Vector3;
    }[] = [];

    // Pre-create authentic textures
    const viFlagTex = new CanvasTexture(createVietnamFlagCanvas());
    viFlagTex.colorSpace = SRGBColorSpace;
    const zhFlagTex = new CanvasTexture(createChinaFlagCanvas());
    zhFlagTex.colorSpace = SRGBColorSpace;
    const ukFlagTex = new CanvasTexture(createUKFlagCanvas());
    ukFlagTex.colorSpace = SRGBColorSpace;

    (Object.entries(COUNTRIES_DATA) as [LearningCountry, (typeof COUNTRIES_DATA)["vi"]][]).forEach(
      ([code, data]) => {
        const countryGroup = new Group();
        const basePos = latLngToVector3(data.lat, data.lng, GLOBE_RADIUS);
        const normal = basePos.clone().normalize();

        countryGroup.position.copy(basePos);
        countryGroup.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), normal);

        // 1. Two-Tier Brushed Titanium + Crystal Ring Pedestal Mount
        const pedGeo = new CylinderGeometry(2.4, 3.6, 2.4, 32);
        pedGeo.translate(0, 1.2, 0);
        const pedMat = new MeshStandardMaterial({
          color: 0xcbd5e1,
          metalness: 0.94,
          roughness: 0.16,
        });
        const pedMesh = new Mesh(pedGeo, pedMat);
        pedMesh.userData = { country: code, type: "flag" };
        const collarMesh = new Mesh(
          new TorusGeometry(2.95, 0.34, 12, 32),
          new MeshBasicMaterial({ color: data.pinColor }),
        );
        collarMesh.rotation.x = Math.PI / 2;
        collarMesh.position.y = 2.15;
        countryGroup.add(pedMesh, collarMesh);

        // 2. Dual Concentric Pulse Beacon Rings
        const ringGeo = new RingGeometry(3.2, 4.8, 36);
        const ringMat = new MeshBasicMaterial({
          color: data.pinColor,
          side: DoubleSide,
          transparent: true,
          opacity: 0.54,
        });
        const ringMesh = new Mesh(ringGeo, ringMat);
        ringMesh.rotation.x = -Math.PI / 2;
        ringMesh.position.y = 0.24;
        const outerRing = new Mesh(
          new RingGeometry(5.2, 6.1, 36),
          new MeshBasicMaterial({ color: data.hologramColor, side: DoubleSide, transparent: true, opacity: 0.25 }),
        );
        outerRing.rotation.x = -Math.PI / 2;
        outerRing.position.y = 0.22;
        countryGroup.add(ringMesh, outerRing);

        // 3. Sleek Stainless Steel Flagpole
        const mastHeight = 16;
        const poleGeo = new CylinderGeometry(0.42, 0.58, mastHeight, 16);
        poleGeo.translate(0, mastHeight / 2, 0);
        const poleMat = new MeshStandardMaterial({
          color: 0xf1f5f9,
          metalness: 0.95,
          roughness: 0.12,
        });
        const poleMesh = new Mesh(poleGeo, poleMat);
        poleMesh.userData = { country: code, type: "flag" };
        countryGroup.add(poleMesh);

        // 4. Pearl-Crimson Finial Ball
        const finialGeo = new SphereGeometry(0.95, 24, 24);
        finialGeo.translate(0, mastHeight + 0.45, 0);
        const finialMat = new MeshPhysicalMaterial({
          color: 0xf8fafc,
          emissive: 0xe11d48,
          emissiveIntensity: 0.35,
          metalness: 0.9,
          roughness: 0.1,
          clearcoat: 1.0,
        });
        const finialMesh = new Mesh(finialGeo, finialMat);
        finialMesh.userData = { country: code, type: "flag" };
        countryGroup.add(finialMesh);

        // 5. Authentic Waving National Flag Cloth Mesh (VI extends West/inland clear of East Sea archipelagos)
        const flagW = code === "en" ? 17 : code === "zh" ? 16.5 : 14;
        const flagH = code === "en" ? 8.5 : code === "zh" ? 11.0 : 9.4;
        const flagGeo = new PlaneGeometry(flagW, flagH, 16, 10);
        flagGeo.translate(code === "vi" ? -flagW / 2 : flagW / 2, mastHeight - 0.8 - flagH / 2, 0);

        const flagTex = code === "vi" ? viFlagTex : code === "zh" ? zhFlagTex : ukFlagTex;
        const flagMat = new MeshStandardMaterial({
          map: flagTex,
          emissiveMap: flagTex,
          emissive: new Color(0xffffff),
          emissiveIntensity: 0.24,
          roughness: 0.36,
          metalness: 0.04,
          side: DoubleSide,
        });
        const uFlagWidth = { value: flagW };
        flagMat.onBeforeCompile = (shader) => {
          shader.uniforms.uFlagTime = flagWaveTime;
          shader.uniforms.uFlagWidth = uFlagWidth;
          shader.vertexShader =
            `uniform float uFlagTime;\nuniform float uFlagWidth;\n` +
            shader.vertexShader
              .replace(
                "#include <beginnormal_vertex>",
                `#include <beginnormal_vertex>
                float swU = clamp(abs(position.x) / uFlagWidth, 0.0, 1.0);
                float kFreq = 10.053096 / uFlagWidth;
                float dzdx = cos(abs(position.x) * kFreq - uFlagTime * 5.2) * kFreq * (swU * 2.4)
                           + cos(abs(position.x) * kFreq * 2.1 - uFlagTime * 7.8) * (kFreq * 2.1) * (swU * 0.8);
                objectNormal = normalize(vec3(-dzdx, objectNormal.y, objectNormal.z));`,
              )
              .replace(
                "#include <begin_vertex>",
                `#include <begin_vertex>
                float wU = clamp(abs(position.x) / uFlagWidth, 0.0, 1.0);
                float kf = 10.053096 / uFlagWidth;
                float w1 = sin(abs(position.x) * kf - uFlagTime * 5.2) * (wU * 2.4);
                float w2 = sin(abs(position.x) * kf * 2.1 - uFlagTime * 7.8) * (wU * 0.8);
                float fl = cos(wU * 12.56637 - uFlagTime * 7.5) * (wU * wU * 0.45);
                transformed.z += w1 + w2 + fl;`,
              );
        };
        const flagPivot = new Group();
        countryGroup.add(flagPivot);
        const flagMesh = new Mesh(flagGeo, flagMat);
        flagMesh.userData = { country: code, type: "flag" };
        flagPivot.add(flagMesh);

        // 6. Refined Pedestal Beacon
        const beamGeo = new CylinderGeometry(3.4, 1.8, 16, 24, 1, true);
        beamGeo.translate(0, 8, 0);
        const beamMat = new MeshBasicMaterial({
          color: data.hologramColor,
          transparent: true,
          opacity: 0.22,
          side: DoubleSide,
          blending: AdditiveBlending,
        });
        const beamMesh = new Mesh(beamGeo, beamMat);
        countryGroup.add(beamMesh);

        // 7. Generous Hit Cylinder for responsive click
        const hitGeo = new CylinderGeometry(18, 18, mastHeight + 12, 16);
        hitGeo.translate(code === "vi" ? -flagW / 4 : flagW / 4, (mastHeight + 12) / 2, 0);
        const hitMat = new MeshBasicMaterial({ visible: false });
        const hitMesh = new Mesh(hitGeo, hitMat);
        hitMesh.userData = { country: code, type: "flag" };
        flagPivot.add(hitMesh);

        pinsGroup.add(countryGroup);
        flagMeshes.push({
          country: code,
          root: countryGroup,
          flagPivot,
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

    // 7. Quaternion-Based 360-Degree Continuous Tumbling & Orientation (North upright, showcases Eurasia + East Sea cleanly)
    const targetQuaternion = new Quaternion();
    const initialCountry = COUNTRIES_DATA[stateRef.current.activeCountry];
    const showcaseLat = stateRef.current.activeCountry === "en" ? 8 : initialCountry.lat;
    const showcaseLng = stateRef.current.activeCountry === "en" ? 142 : initialCountry.lng;
    targetQuaternion.copy(createUprightGlobeQuaternion(showcaseLat, showcaseLng));
    globeGroup.quaternion.copy(targetQuaternion);

    let velX = 0;
    let velY = 0;

    rotationControl.current.setTargetOrientation = (q: Quaternion, dist?: number) => {
      velX = 0;
      velY = 0;
      targetQuaternion.copy(q).normalize();
      if (dist) {
        stateRef.current.targetCamDist = Math.max(300, Math.min(680, dist));
      }
      invalidateScene.current();
    };

    rotationControl.current.addDeltaRotation = (deltaX: number, deltaY: number) => {
      const rotY = deltaX * 0.005;
      const rotX = deltaY * 0.005;
      SCRATCH_QY.setFromAxisAngle(SCRATCH_AXIS_Y, rotY);
      SCRATCH_QX.setFromAxisAngle(SCRATCH_AXIS_X, rotX);
      SCRATCH_DELTA_Q.multiplyQuaternions(SCRATCH_QY, SCRATCH_QX);
      targetQuaternion.premultiply(SCRATCH_DELTA_Q).normalize();
      invalidateScene.current();
    };

    // 8. Pointer Events for Smooth Tumbling, Inertia, Pinch/Wheel Zoom & Flag Click
    const raycaster = new Raycaster();
    const mouseCoord = new Vector2();
    const activePointers = new Map<number, { x: number; y: number }>();
    let prevPinchDist: number | null = null;
    let lastMoveTime = 0;

    const getPinchDist = () => {
      if (activePointers.size !== 2) return null;
      const pts = Array.from(activePointers.values());
      return Math.hypot(pts[1]!.x - pts[0]!.x, pts[1]!.y - pts[0]!.y);
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      e.preventDefault();
      try {
        input.setPointerCapture(e.pointerId);
      } catch {
        /* Synthetic pointer events without capture support */
      }
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      stateRef.current.isInteracting = true;
      velX = 0;
      velY = 0;
      lastMoveTime = performance.now();
      if (activePointers.size === 1) {
        stateRef.current.dragDistance = 0;
        stateRef.current.prevPointerX = e.clientX;
        stateRef.current.prevPointerY = e.clientY;
        prevPinchDist = null;
      } else if (activePointers.size === 2) {
        prevPinchDist = getPinchDist();
      }
      input.style.cursor = "grabbing";
      loop.invalidate();
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!activePointers.has(e.pointerId)) return;
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (activePointers.size === 2) {
        const nextDist = getPinchDist();
        if (nextDist !== null && prevPinchDist !== null) {
          const zoomDelta = (prevPinchDist - nextDist) * 1.1;
          stateRef.current.targetCamDist = Math.max(
            300,
            Math.min(680, stateRef.current.targetCamDist + zoomDelta),
          );
          stateRef.current.dragDistance += Math.abs(zoomDelta);
          loop.invalidate();
        }
        prevPinchDist = nextDist;
        return;
      }

      if (!stateRef.current.isInteracting) return;
      const now = performance.now();
      const dt = Math.max((now - lastMoveTime) / 1000, 1 / 120);
      lastMoveTime = now;

      const deltaX = e.clientX - stateRef.current.prevPointerX;
      const deltaY = e.clientY - stateRef.current.prevPointerY;
      stateRef.current.dragDistance += Math.abs(deltaX) + Math.abs(deltaY);
      stateRef.current.prevPointerX = e.clientX;
      stateRef.current.prevPointerY = e.clientY;

      const instVx = Math.max(-1600, Math.min(1600, deltaX / dt));
      const instVy = Math.max(-1600, Math.min(1600, deltaY / dt));
      velX = velX * 0.35 + instVx * 0.65;
      velY = velY * 0.35 + instVy * 0.65;

      // Unclamped 360-degree tumbling in both axes
      rotationControl.current.addDeltaRotation(deltaX, deltaY);
    };

    const releasePointer = (e: PointerEvent) => {
      activePointers.delete(e.pointerId);
      try {
        if (input.hasPointerCapture?.(e.pointerId)) {
          input.releasePointerCapture(e.pointerId);
        }
      } catch {
        /* Safe cleanup */
      }
      if (activePointers.size < 2) prevPinchDist = null;
      if (activePointers.size === 1) {
        const remaining = Array.from(activePointers.values())[0]!;
        stateRef.current.prevPointerX = remaining.x;
        stateRef.current.prevPointerY = remaining.y;
      }
      if (activePointers.size === 0) {
        if (performance.now() - lastMoveTime > 85) {
          velX = 0;
          velY = 0;
        }
        stateRef.current.isInteracting = false;
        input.style.cursor = "grab";
      }
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      stateRef.current.targetCamDist = Math.max(
        300,
        Math.min(680, stateRef.current.targetCamDist + e.deltaY * 0.35),
      );
      loop.invalidate();
    };

    const onClick = (e: MouseEvent) => {
      if (stateRef.current.dragDistance > 6 || !pinsGroup.visible) return;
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

    input.addEventListener("pointerdown", onPointerDown);
    input.addEventListener("pointermove", onPointerMove);
    input.addEventListener("pointerup", releasePointer);
    input.addEventListener("pointercancel", releasePointer);
    input.addEventListener("wheel", onWheel, { passive: false });
    input.addEventListener("click", onClick);

    // 9. 60fps Animation Loop
    let elapsed = 0;
    const _camLocal = new Vector3();
    const _lblWorld = new Vector3();
    const _lblNorm = new Vector3();
    const _toCam = new Vector3();
    let lastThemeIsLight: boolean | null = null;

    const animate = (reducedMotion: boolean, delta: number) => {
      if (!reducedMotion) {
        elapsed += Math.min(delta, 0.1);
      }
      const currentElapsed = reducedMotion ? 0 : elapsed;
      const damping = reducedMotion ? 1 : 1 - Math.exp(-5 * delta);

      if (!reducedMotion && !stateRef.current.isInteracting) {
        if (Math.abs(velX) > 0.5 || Math.abs(velY) > 0.5) {
          SCRATCH_QY.setFromAxisAngle(SCRATCH_AXIS_Y, velX * delta * 0.005);
          SCRATCH_QX.setFromAxisAngle(SCRATCH_AXIS_X, velY * delta * 0.005);
          SCRATCH_DELTA_Q.multiplyQuaternions(SCRATCH_QY, SCRATCH_QX);
          targetQuaternion.premultiply(SCRATCH_DELTA_Q).normalize();
          const decay = Math.exp(-5.5 * delta);
          velX *= decay;
          velY *= decay;
        } else {
          velX = 0;
          velY = 0;
          // Graceful continuous Earth spin when motion is active
          SCRATCH_QY.setFromAxisAngle(SCRATCH_AXIS_Y, 0.11 * delta);
          targetQuaternion.premultiply(SCRATCH_QY).normalize();
        }
      }

      // Smooth ambient starfield & orbital dust particle rotation
      stars.rotation.y = currentElapsed * 0.022;
      stars.rotation.x = Math.sin(currentElapsed * 0.09) * 0.028;
      cosmicDust.rotation.y = -currentElapsed * 0.042;
      cosmicDust.rotation.z = currentElapsed * 0.016;

      // Smooth camera zoom interpolation
      stateRef.current.currentCamDist +=
        (stateRef.current.targetCamDist - stateRef.current.currentCamDist) * damping;
      camera.position.z = stateRef.current.currentCamDist;

      // Smooth spherical orientation slerp (Zero gimbal lock, full 360 tumbling)
      globeGroup.quaternion.slerp(targetQuaternion, damping);

      // Atmospheric cloud drift
      cloudMesh.rotation.y = currentElapsed * 0.032;

      // Pin Drop Spring Physics
      if (reducedMotion) stateRef.current.pinHeightOffset = 0;
      if (stateRef.current.pinHeightOffset > 0.05) {
        stateRef.current.pinHeightOffset *= Math.exp(-7.7 * delta);
      } else {
        stateRef.current.pinHeightOffset = 0;
      }

      // GPU cloth wave time uniform (0 CPU trig / buffer uploads)
      flagWaveTime.value = reducedMotion ? 0 : currentElapsed;

      const showSurfaceMarkers = !stateRef.current.courseCapsuleOpen;
      pinsGroup.visible = showSurfaceMarkers;
      arcsGroup.visible = showSurfaceMarkers;
      if (showSurfaceMarkers) {
        learningArcOrbs.forEach((arcOrb) => {
          const u = 0.14 + ((arcOrb.phase + currentElapsed * arcOrb.speed) % 0.72);
          arcOrb.curve.getPointAt(u, arcOrb.mesh.position);
        });
      }

      if (showSurfaceMarkers) flagMeshes.forEach((item) => {
        item.root.updateMatrixWorld();
        item.root.worldToLocal(_camLocal.copy(camera.position));
        if (Math.hypot(_camLocal.x, _camLocal.z) > 0.001) {
          item.flagPivot.rotation.y = Math.atan2(_camLocal.x, _camLocal.z) - (item.country === "zh" ? 0.04 : 0.14);
        }
        const isActive = item.country === stateRef.current.activeCountry;
        const offset = isActive ? stateRef.current.pinHeightOffset : 0;
        item.root.position.copy(item.basePos).addScaledVector(item.normal, offset);
        item.beam.visible = isActive;
        if (isActive) {
          item.beam.scale.set(
            1 + Math.sin(currentElapsed * 4) * 0.08,
            1,
            1 + Math.sin(currentElapsed * 4) * 0.08
          );
          item.pulseRing.scale.setScalar(1 + Math.sin(currentElapsed * 3) * 0.15);
          (item.pulseRing.material as MeshBasicMaterial).opacity =
            0.6 + Math.sin(currentElapsed * 3) * 0.3;
        } else {
          item.pulseRing.scale.setScalar(1);
          (item.pulseRing.material as MeshBasicMaterial).opacity = 0.35;
        }
      });

      // Territorial boundary illumination
      const borderPulse = reducedMotion ? 0.95 : 0.85 + Math.sin(elapsed * 2) * 0.1;
      const curCountry = stateRef.current.activeCountry;
      viBorderMesh.visible = curCountry === "vi";
      (viBorderMesh.material as LineBasicMaterial).opacity = borderPulse;
      zhBorderMesh.visible = curCountry === "zh";
      (zhBorderMesh.material as LineBasicMaterial).opacity = borderPulse;
      ukBorderMesh.visible = curCountry === "en";
      (ukBorderMesh.material as LineBasicMaterial).opacity = borderPulse;

      // Sync arc theme contrast only when theme changes & smoothly fade horizon labels (zero per-frame alloc)
      const nowLight = document.documentElement.dataset.theme === "light";
      if (nowLight !== lastThemeIsLight) {
        lastThemeIsLight = nowLight;
        daylightHemi.intensity = nowLight ? 1.55 : 0.2;
        sunLight.intensity = nowLight ? 2.15 : 2.9;
        cosmicRimLight.color.setHex(nowLight ? 0xeae7e0 : 0x38bdf8);
        cosmicRimLight.intensity = nowLight ? 1.2 : 1.35;
        earthMat.emissiveIntensity = nowLight ? 0.08 : 0.72;
        for (const item of arcMaterials) {
          item.mat.color.setHex(nowLight ? item.lightHex : item.darkHex);
          item.mat.opacity = nowLight ? 0.74 : 0.46;
          item.mat.blending = nowLight ? NormalBlending : AdditiveBlending;
        }
      }
      for (const entry of geoLabelSprites) {
        entry.sprite.getWorldPosition(_lblWorld);
        _toCam.copy(camera.position).sub(_lblWorld).normalize();
        const facing = _lblNorm.copy(_lblWorld).normalize().dot(_toCam);
        const fade = facing <= 0.16 ? 0 : Math.min(1, (facing - 0.16) / 0.22);
        entry.sprite.material.opacity = entry.baseOpacity * fade;
        entry.sprite.visible = fade > 0.02;
      }

      renderer?.render(scene, camera);
    };

    const loop = createSceneLoop(domElement, animate, {
      paused:
        authModalOpenRef.current ||
        document.documentElement.dataset["3dModalOpen"] === "true",
    });
    loopRef.current = loop;
    invalidateScene.current = loop.invalidate;

    const modalObserver = new MutationObserver(() => {
      loop.setPaused(
        authModalOpenRef.current ||
          document.documentElement.dataset["3dModalOpen"] === "true",
      );
    });
    modalObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-3d-modal-open"],
    });

    const resizeObserver = new ResizeObserver((entries) => {
      if (!container || !renderer) return;
      for (const entry of entries) {
        const w = entry.contentRect.width || window.innerWidth;
        const h = entry.contentRect.height || window.innerHeight;
        applyDesktopCameraFrame(w, h);
        stateRef.current.targetCamDist = fitGlobeDistance(w, h) * 1.22;
        renderer.setSize(w, h);
        loop.invalidate();
      }
    });
    resizeObserver.observe(container);

    const handleContextLost = (event: Event) => {
      event.preventDefault();
      loop.setPaused(true);
      setWebglError(true);
    };
    const handleContextRestored = () => {
      setWebglError(false);
      setRecoveryKey((k) => k + 1);
    };
    domElement.addEventListener("webglcontextlost", handleContextLost);
    domElement.addEventListener("webglcontextrestored", handleContextRestored);

    return () => {
      disposed = true;
      loopRef.current = null;
      invalidateScene.current = () => {};
      modalObserver.disconnect();
      domElement.removeEventListener("webglcontextlost", handleContextLost);
      domElement.removeEventListener("webglcontextrestored", handleContextRestored);
      loop.dispose();
      resizeObserver.disconnect();
      input.removeEventListener("pointerdown", onPointerDown);
      input.removeEventListener("pointermove", onPointerMove);
      input.removeEventListener("pointerup", releasePointer);
      input.removeEventListener("pointercancel", releasePointer);
      input.removeEventListener("wheel", onWheel);
      input.removeEventListener("click", onClick);
      disposeScene(scene, [
        ...(fallbackTextures
          ? [
              fallbackTextures.colorMap,
              fallbackTextures.bumpMap,
              fallbackTextures.roughnessMap,
              fallbackTextures.cloudsMap,
              fallbackTextures.nightMap,
            ]
          : []),
        ...(cachedColorTexture ? [cachedColorTexture] : []),
        colorTexture,
        bumpTexture,
        waterTexture,
        nightTexture,
        ...(cleanNightTexture ? [cleanNightTexture] : []),
        cloudsTexture,
        starTexture,
      ]);
      renderer?.dispose();
      if (domElement.parentElement) {
        domElement.parentElement.removeChild(domElement);
      }
    };
  }, [recoveryKey]);

  const activeCountryData = localizedCountryInfo(activeCountry, locale);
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
      aria-label={locale === "vi" ? "Thế giới ngôn ngữ 3D" : locale === "zh" ? "3D 语言世界" : "3D Language World"}
    >
      <a href="#main-content" className="visually-hidden skip-link">
        {locale === "vi" ? "Bỏ qua đến nội dung chính" : locale === "zh" ? "跳至主要内容" : "Skip to main content"}
      </a>
      <div
        ref={globeInputRef}
        className="spatial-globe-input"
        tabIndex={0}
        role="region"
        aria-label={locale === "vi" ? "Quả địa cầu tương tác 3D" : locale === "zh" ? "3D 交互地球" : "Interactive 3D globe"}
        onKeyDown={(e) => {
          const step = 28;
          if (e.key === "ArrowLeft") {
            e.preventDefault();
            rotationControl.current.addDeltaRotation(-step, 0);
          } else if (e.key === "ArrowRight") {
            e.preventDefault();
            rotationControl.current.addDeltaRotation(step, 0);
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            rotationControl.current.addDeltaRotation(0, -step);
          } else if (e.key === "ArrowDown") {
            e.preventDefault();
            rotationControl.current.addDeltaRotation(0, step);
          }
        }}
      />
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
      {(() => {
        const langNames: Record<string, string> = {
          en: "English",
          zh: "中文",
          vi: "Tiếng Việt",
        };
        const learningTooltip =
          locale === "vi"
            ? `Ngôn ngữ đang học: ${langNames[activeCountry] ?? activeCountry}`
            : locale === "zh"
              ? `正在学习的课程语言：${langNames[activeCountry] ?? activeCountry}`
              : `Learning language: ${langNames[activeCountry] ?? activeCountry}`;
        const localeTooltip =
          locale === "vi"
            ? `Ngôn ngữ giao diện: ${langNames[locale] ?? locale}`
            : locale === "zh"
              ? `系统界面语言：${langNames[locale] ?? locale}`
              : `Interface language: ${langNames[locale] ?? locale}`;
        const motionLabel =
          locale === "vi"
            ? motionActive
              ? "Tạm dừng chuyển động 3D"
              : "Bật chuyển động 3D"
            : locale === "zh"
              ? motionActive
                ? "暂停 3D 旋转"
                : "开启 3D 旋转"
              : motionActive
                ? "Pause 3D motion"
                : "Play 3D motion";
        const motionTooltip =
          locale === "vi"
            ? motionActive
              ? "Tạm dừng xoay Trái Đất & hạt 3D"
              : "Bật xoay Trái Đất & hạt 3D"
            : locale === "zh"
              ? motionActive
                ? "暂停地球与星辰旋转"
                : "开启地球与星辰旋转"
              : motionActive
                ? "Pause 3D Earth & particle motion"
                : "Play 3D Earth & particle motion";
        const signedInLabel = user
          ? locale === "vi"
            ? `Đã đăng nhập: ${user.name}`
            : locale === "zh"
              ? `已登录：${user.name}`
              : `Signed in: ${user.name}`
          : "";

        return (
          <>
            <UnifiedTopbar
              className="spatial-hud-topbar"
              headerRef={headerRef}
              dataLiquidGlass="pill"
              onClick={(e) => e.stopPropagation()}
              locale={locale}
              activeCourseLanguage={activeCountry}
              streakDays={effectiveStreakDays}
              themeMode={_themeMode}
              onChangeTheme={_changeTheme}
              presentationMode={presentationMode}
              onChangePresentationMode={changePresentationMode}
              preferencesBusy={pendingPreferences > 0}
              user={user}
              signedInLabel={signedInLabel}
              onOpenAuth={() => setAuthModalOpen(true)}
              onOpenProfile={
                user && onNavigate ? () => onNavigate("settings") : undefined
              }
              learningSelectSlot={
                <select
                  data-testid="learning-language-select"
                  aria-label={
                    locale === "vi"
                      ? "Chọn ngôn ngữ học"
                      : locale === "zh"
                        ? "选择学习语言"
                        : "Choose learning language"
                  }
                  title={learningTooltip}
                  value={activeCountry}
                  onChange={(e) => selectCountry(e.target.value as LearningCountry)}
                >
                  <option value="en">English</option>
                  <option value="zh">中文</option>
                  <option value="vi">Tiếng Việt</option>
                </select>
              }
              localeSelectSlot={
                <select
                  aria-label="Ngôn ngữ giao diện"
                  title={localeTooltip}
                  value={locale}
                  disabled={pendingPreferences > 0}
                  onChange={(e) => void changeLocale(e.target.value as Locale)}
                >
                  <option value="vi">Tiếng Việt</option>
                  <option value="en">English</option>
                  <option value="zh">中文</option>
                </select>
              }
            />
            <button
              type="button"
              className={`spatial-motion-btn spatial-stage-motion-btn picker-control header-icon-btn ${motionActive ? "active" : "muted"}`}
              data-testid="spatial-motion-toggle"
              aria-pressed={motionActive}
              onClick={(e) => {
                e.stopPropagation();
                toggle3dMotion();
              }}
              title={motionTooltip}
              aria-label={motionLabel}
            >
              {motionActive ? (
                <Pause size={18} weight="bold" aria-hidden="true" />
              ) : (
                <Play size={18} weight="fill" aria-hidden="true" />
              )}
            </button>
          </>
        );
      })()}

      {/* Non-intrusive 1-click prompt when OS prefers-reduced-motion pauses the globe */}
      {osReducedMotion && motionPref === "auto" && (
        <button
          type="button"
          className="spatial-motion-resume-pill"
          data-testid="motion3d-resume-pill"
          onClick={(e) => {
            e.stopPropagation();
            toggle3dMotion();
          }}
        >
          <Play size={13} weight="fill" />
          <span>
            {locale === "vi"
              ? "Hệ thống đang giảm hiệu ứng · Bật xoay Trái Đất & hạt"
              : locale === "zh"
                ? "系统开启了减弱动态效果 · 点击开启 3D 旋转"
                : "Reduced motion is on · Play 3D rotation"}
          </span>
        </button>
      )}

      {/* Interactive Language & Lesson Mission Capsule (3-Tier VisionOS Layout) */}
      {courseCapsuleOpen ? (
        <aside
          className="spatial-course-capsule"
          data-liquid-glass="slab"
          role="region"
          aria-label={
            locale === "vi"
              ? `Khóa học và lộ trình ${activeCountryData.name}`
              : locale === "zh"
                ? `${activeCountryData.name} 课程与学习路径`
                : `${activeCountryData.name} courses and learning path`
          }
          onClick={(e) => e.stopPropagation()}
        >
          <div className="course-capsule-header">
            <div className="capsule-title-group">
              <span className="capsule-flag-pill">
                <MiniCountryFlag country={activeCountry} />
                <span className="capsule-flag-code">{activeCountryData.flagCode}</span>
              </span>
              <div className="capsule-heading-meta">
                <h2 className="capsule-country-title">{activeCountryData.langName}</h2>
                <span className="capsule-country-sub">{activeCountryData.headline}</span>
              </div>
            </div>
            <button
              type="button"
              className="capsule-collapse-btn"
              onClick={() => setCourseCapsuleOpen(false)}
              title={locale === "vi" ? "Thu gọn bảng bài học" : locale === "zh" ? "收起课程面板" : "Collapse lesson panel"}
              aria-label={locale === "vi" ? "Thu gọn bảng bài học" : locale === "zh" ? "收起课程面板" : "Collapse lesson panel"}
            >
              <ArrowsInSimple size={17} weight="bold" />
            </button>
          </div>

          <main id="main-content" tabIndex={-1} style={{ display: "contents" }}>
            <SpatialLearningDeck key={`${user?.id ?? "guest"}:${activeCountry}`} userId={user?.id} language={activeCountry} locale={locale} course={primaryCourse} go={onNavigate ?? (() => {})} onAuth={() => setAuthModalOpen(true)} revision={app?.revision} />
          </main>
          {/* Integrated course list drawer trigger (clean footer styling, no dangling link) */}
          <details className="spatial-course-options">
            <summary>
              <GraduationCap size={15} weight="bold" />
              <span>{locale === "vi" ? "Đổi lộ trình & danh sách khóa học" : locale === "zh" ? "切换学习路径与课程列表" : t("courses")}</span>
              <CaretRight size={14} weight="bold" className="course-options-caret" />
            </summary>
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
              title={locale === "vi" ? "Xem tất cả khóa học" : locale === "zh" ? "查看全部课程" : "View all courses"}
            >
              <GraduationCap size={16} weight="bold" />
              <span>{locale === "vi" ? "Tất Cả Khóa Học" : locale === "zh" ? "全部课程" : "All Courses"}</span>
            </button>
          </div>
          </details>
        </aside>
      ) : (
        <main id="main-content" tabIndex={-1} style={{ display: "contents" }}>
          <button
            type="button"
            className="spatial-course-toggle-pill"
          data-liquid-glass="pill"
          onClick={() => setCourseCapsuleOpen(true)}
          title={locale === "vi" ? `Mở lộ trình học ${activeCountryData.name}` : locale === "zh" ? `打开${activeCountryData.name}课程` : `Open ${activeCountryData.name} course`}
          aria-label={locale === "vi" ? `Mở lộ trình học ${activeCountryData.name}` : locale === "zh" ? `打开${activeCountryData.name}课程` : `Open ${activeCountryData.name} course`}
        >
          <span className="pill-flag">{activeCountryData.flagCode}</span>
          <span className="pill-title">
            {(locale === "vi" ? "BÀI HỌC" : locale === "zh" ? "课程" : "LESSON")}: {activeCountryData.langName.toUpperCase()}
          </span>
          <span className="pill-indicator">
            <Compass size={14} weight="fill" color="#60A5FA" />
          </span>
        </button>
        </main>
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
      <AccessibleModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        labelledBy={authModalTitleId}
        className="spatial-auth-modal-overlay"
        dialogClassName="spatial-auth-modal-card"
        modal3d
      >
        <div className="auth-modal-header">
          <div className="auth-modal-title-group">
            <Compass size={20} weight="fill" className="text-cyan" />
            <div>
              <h3 id={authModalTitleId}>
                {locale === "vi" ? "CỔNG THÀNH VIÊN POLYGLOT" : locale === "zh" ? "Polyglot 会员入口" : "POLYGLOT MEMBER PORTAL"}
              </h3>
              <small>
                {locale === "vi" ? "Đăng nhập để lưu tiến độ và lộ trình học 3D" : locale === "zh" ? "登录以保存 3D 学习进度与路径" : "Sign in to save your 3D study progress"}
              </small>
            </div>
          </div>
          <button
            type="button"
            className="auth-modal-close-btn"
            onClick={() => setAuthModalOpen(false)}
            aria-label={locale === "vi" ? "Đóng cửa sổ" : locale === "zh" ? "关闭弹窗" : "Close modal"}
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
      </AccessibleModal>

      {/* Assistant Bubble: Render ONLY when user is logged in, fixed bottom-right */}
      {user && (
        <StudyAssistant
          scope={{ kind: "product" }}
          explanation={locale}
          locale={locale}
        />
      )}
      {!worldReady && (
        <BootLoadingOverlay
          variant="stage"
          progress={worldProgress}
          phase={worldPhase}
          locale={locale}
        />
      )}
    </div>
  );
}
