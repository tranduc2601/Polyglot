import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import * as THREE from "three";
import { CSS3DRenderer, CSS3DObject } from "three/examples/jsm/renderers/CSS3DRenderer.js";
import type {
  Locale,
  User,
  ThemeMode,
  PresentationMode,
} from "../../../packages/contracts/index.js";
import {
  Sparkle,
  Compass,
  SpeakerHigh,
  Cube,
  ArrowDown,
  ArrowRight,
  ShieldCheck,
  Lightning,
  Globe,
  TreeStructure,
  SoundcloudLogo,
  CaretDoubleDown,
  Planet,
  Atom,
  Waveform,
  GlobeHemisphereWest,
} from "@phosphor-icons/react";
import { Auth } from "./auth-form.js";
import { ThemePicker } from "./theme-picker.js";
import { PresentationPicker } from "./presentation-picker.js";
import { SpatialAudioToggle } from "./spatial-audio-toggle.js";
import { StudyAssistant } from "./lesson-assistant.js";
import { spatialAudio } from "./spatial-audio.js";
import { translator } from "./i18n.js";

export interface SpatialWorldProps {
  locale: Locale;
  changeLocale: (l: Locale) => void;
  themeMode: ThemeMode;
  changeTheme: (m: ThemeMode) => void;
  presentationMode: PresentationMode;
  changePresentationMode: (p: PresentationMode) => void;
  pendingPreferences: number;
  onUser: (u: User) => void;
}

export function SpatialWorld({
  locale,
  changeLocale,
  themeMode,
  changeTheme,
  presentationMode,
  changePresentationMode,
  pendingPreferences,
  onUser,
}: SpatialWorldProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [activeStation, setActiveStation] = useState(0);
  const [activeTone, setActiveTone] = useState<string>("Sắc (á)");
  const [cadExplosion, setCadExplosion] = useState(0.45);
  const [activeStressMode, setActiveStressMode] = useState<"primary" | "secondary">("primary");

  // Portal mount nodes created imperatively for CSS3D objects
  const [mounts, setMounts] = useState<{
    sun: HTMLDivElement | null;
    earth: HTMLDivElement | null;
    saturn: HTMLDivElement | null;
    amber: HTMLDivElement | null;
    gateway: HTMLDivElement | null;
  }>({ sun: null, earth: null, saturn: null, amber: null, gateway: null });

  // Dynamic values stored in refs for the 60fps RAF loop
  const stateRef = useRef({
    targetProgress: 0,
    currentProgress: 0,
    mouseX: 0,
    mouseY: 0,
    targetMouseX: 0,
    targetMouseY: 0,
    cadExplosion: 0.45,
    activeTone: "Sắc (á)",
  });
  stateRef.current.cadExplosion = cadExplosion;
  stateRef.current.activeTone = activeTone;

  const t = translator(locale);

  // 5 Primary Celestial Stations in the Polyglot Solar System
  const STATIONS = [
    {
      id: "sun",
      title: "01. Khởi Nguyên",
      subtitle: "Ngôi Sao Tri Thức",
      planetPos: new THREE.Vector3(0, 0, 0),
      camPos: new THREE.Vector3(0, 80, 850),
      lookAt: new THREE.Vector3(0, 0, 0),
      hudPos: new THREE.Vector3(0, -240, 0),
    },
    {
      id: "earth",
      title: "02. Địa Cầu (VI)",
      subtitle: "6 Thanh Điệu & Ngữ Âm F0",
      planetPos: new THREE.Vector3(-440, -150, -1800),
      camPos: new THREE.Vector3(-440, -80, -1000),
      lookAt: new THREE.Vector3(-440, -150, -1800),
      hudPos: new THREE.Vector3(-440, -380, -1800),
    },
    {
      id: "saturn",
      title: "03. Vành Đai (EN)",
      subtitle: "Stress & Pitch Contours",
      planetPos: new THREE.Vector3(480, -320, -3600),
      camPos: new THREE.Vector3(480, -240, -2700),
      lookAt: new THREE.Vector3(480, -320, -3600),
      hudPos: new THREE.Vector3(480, -560, -3600),
    },
    {
      id: "amber",
      title: "04. Kim Tinh (ZH)",
      subtitle: "214 Bộ Thủ CAD 3D",
      planetPos: new THREE.Vector3(-380, -500, -5400),
      camPos: new THREE.Vector3(-380, -420, -4500),
      lookAt: new THREE.Vector3(-380, -500, -5400),
      hudPos: new THREE.Vector3(-380, -740, -5400),
    },
    {
      id: "gateway",
      title: "05. Trạm Vũ Trụ",
      subtitle: "Cổng Học Viên",
      planetPos: new THREE.Vector3(0, -750, -7200),
      camPos: new THREE.Vector3(0, -750, -6250),
      lookAt: new THREE.Vector3(0, -750, -7200),
      hudPos: new THREE.Vector3(0, -750, -7200),
    },
  ];

  const flyToStation = (index: number) => {
    setActiveStation(index);
    const target = index / (STATIONS.length - 1);
    stateRef.current.targetProgress = target;
    spatialAudio.playClickSound();
  };

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    // 1. Perspective Camera
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(50, width / height, 1, 14000);
    camera.position.copy(STATIONS[0]!.camPos);

    // 2. WebGL Renderer
    let webglRenderer: THREE.WebGLRenderer | null = null;
    try {
      webglRenderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: "high-performance",
      });
      webglRenderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      webglRenderer.setSize(width, height);
      webglRenderer.toneMapping = THREE.ACESFilmicToneMapping;
      webglRenderer.toneMappingExposure = 1.2;
      webglRenderer.domElement.style.position = "absolute";
      webglRenderer.domElement.style.top = "0";
      webglRenderer.domElement.style.left = "0";
      webglRenderer.domElement.style.width = "100%";
      webglRenderer.domElement.style.height = "100%";
      webglRenderer.domElement.style.zIndex = "1";
      webglRenderer.domElement.style.pointerEvents = "auto";
      container.appendChild(webglRenderer.domElement);
    } catch (err) {
      console.warn("WebGL not supported:", err);
    }

    // 3. CSS3D Renderer for Floating Liquid Glass HUDs
    const cssRenderer = new CSS3DRenderer();
    cssRenderer.setSize(width, height);
    cssRenderer.domElement.style.position = "absolute";
    cssRenderer.domElement.style.top = "0";
    cssRenderer.domElement.style.left = "0";
    cssRenderer.domElement.style.width = "100%";
    cssRenderer.domElement.style.height = "100%";
    cssRenderer.domElement.style.zIndex = "2";
    cssRenderer.domElement.style.pointerEvents = "none";
    container.appendChild(cssRenderer.domElement);

    // 4. Lighting Rig
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.95);
    scene.add(ambientLight);

    // Central Sun light
    const sunLight = new THREE.PointLight(0xffedd5, 3.8, 8000, 0.45);
    sunLight.position.set(0, 0, 0);
    scene.add(sunLight);

    const keyLight = new THREE.DirectionalLight(0x38bdf8, 2.2);
    keyLight.position.set(400, 600, 800);
    scene.add(keyLight);

    const cyanRim = new THREE.PointLight(0x06b6d4, 2.8, 5000);
    cyanRim.position.set(-500, -200, -1700);
    scene.add(cyanRim);

    const amberRim = new THREE.PointLight(0xf59e0b, 2.8, 5000);
    amberRim.position.set(500, -300, -3500);
    scene.add(amberRim);

    const purpleRim = new THREE.PointLight(0xa855f7, 3.2, 5000);
    purpleRim.position.set(0, -700, -7000);
    scene.add(purpleRim);

    // 5. Starfield & Cosmic Corridor
    const starCount = 1200;
    const starGeo = new THREE.BufferGeometry();
    const starPos = new Float32Array(starCount * 3);
    const starColors = new Float32Array(starCount * 3);

    const palette = [
      new THREE.Color(0x38bdf8),
      new THREE.Color(0x34d399),
      new THREE.Color(0xf59e0b),
      new THREE.Color(0xa855f7),
      new THREE.Color(0xe0f2fe),
      new THREE.Color(0xfef08a),
    ];

    for (let i = 0; i < starCount; i++) {
      const i3 = i * 3;
      starPos[i3] = (Math.random() - 0.5) * 4200;
      starPos[i3 + 1] = Math.random() * -8200 + 800;
      starPos[i3 + 2] = Math.random() * -8500 + 1200;

      const c = palette[i % palette.length]!;
      starColors[i3] = c.r;
      starColors[i3 + 1] = c.g;
      starColors[i3 + 2] = c.b;
    }

    starGeo.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
    starGeo.setAttribute("color", new THREE.BufferAttribute(starColors, 3));

    const starMat = new THREE.PointsMaterial({
      size: 4.8,
      vertexColors: true,
      transparent: true,
      opacity: 0.85,
    });
    const starSystem = new THREE.Points(starGeo, starMat);
    scene.add(starSystem);

    // =========================================================================
    // 6. CELESTIAL BODY 1: CENTRAL SUN (Ngôi Sao Tri Thức)
    // =========================================================================
    const sunGroup = new THREE.Group();
    sunGroup.position.copy(STATIONS[0]!.planetPos);
    scene.add(sunGroup);

    // Sun core (radiant volumetric sphere)
    const sunGeo = new THREE.SphereGeometry(140, 64, 64);
    const sunMat = new THREE.MeshPhysicalMaterial({
      color: 0xffaa00,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.95,
      roughness: 0.15,
      metalness: 0.1,
      clearcoat: 1.0,
      clearcoatRoughness: 0.1,
    });
    const sunMesh = new THREE.Mesh(sunGeo, sunMat);
    sunMesh.userData = { stationIndex: 0 };
    sunGroup.add(sunMesh);

    // Sun glowing corona
    const coronaGeo = new THREE.SphereGeometry(158, 32, 32);
    const coronaMat = new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.28,
      blending: THREE.AdditiveBlending,
      side: THREE.BackSide,
    });
    const coronaMesh = new THREE.Mesh(coronaGeo, coronaMat);
    sunGroup.add(coronaMesh);

    // Solar flare particle ring
    const flareCount = 140;
    const flareGeo = new THREE.BufferGeometry();
    const flarePos = new Float32Array(flareCount * 3);
    for (let i = 0; i < flareCount; i++) {
      const angle = (i / flareCount) * Math.PI * 2;
      const rad = 175 + Math.random() * 30;
      flarePos[i * 3] = Math.cos(angle) * rad;
      flarePos[i * 3 + 1] = (Math.random() - 0.5) * 40;
      flarePos[i * 3 + 2] = Math.sin(angle) * rad;
    }
    flareGeo.setAttribute("position", new THREE.BufferAttribute(flarePos, 3));
    const flareMat = new THREE.PointsMaterial({
      size: 6.0,
      color: 0xfef08a,
      transparent: true,
      opacity: 0.8,
      blending: THREE.AdditiveBlending,
    });
    const flarePoints = new THREE.Points(flareGeo, flareMat);
    sunGroup.add(flarePoints);

    // Orbital ellipse paths for planets
    const createOrbitLine = (radiusX: number, radiusZ: number, color: number, yOffset: number) => {
      const pts: THREE.Vector3[] = [];
      const segments = 128;
      for (let i = 0; i <= segments; i++) {
        const theta = (i / segments) * Math.PI * 2;
        pts.push(new THREE.Vector3(Math.cos(theta) * radiusX, yOffset, Math.sin(theta) * radiusZ));
      }
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      const mat = new THREE.LineBasicMaterial({
        color,
        transparent: true,
        opacity: 0.28,
      });
      return new THREE.Line(geo, mat);
    };

    const orbit1 = createOrbitLine(700, 1800, 0x38bdf8, -100);
    const orbit2 = createOrbitLine(1200, 3600, 0x34d399, -250);
    const orbit3 = createOrbitLine(1700, 5400, 0xf59e0b, -400);
    scene.add(orbit1, orbit2, orbit3);

    // =========================================================================
    // 7. CELESTIAL BODY 2: EARTH - TIẾNG VIỆT (6 Thanh Điệu & Ngữ Âm Học)
    // =========================================================================
    const earthGroup = new THREE.Group();
    earthGroup.position.copy(STATIONS[1]!.planetPos);
    scene.add(earthGroup);

    // Procedural Earth surface texture using 2D canvas
    const earthCanvas = document.createElement("canvas");
    earthCanvas.width = 512;
    earthCanvas.height = 256;
    const earthCtx = earthCanvas.getContext("2d");
    if (earthCtx) {
      // Ocean base
      earthCtx.fillStyle = "#0369a1";
      earthCtx.fillRect(0, 0, 512, 256);

      // Continent landmass blobs (Emerald & Jade greens)
      earthCtx.fillStyle = "#10b981";
      earthCtx.beginPath();
      earthCtx.ellipse(140, 100, 75, 55, 0.4, 0, Math.PI * 2);
      earthCtx.fill();
      earthCtx.beginPath();
      earthCtx.ellipse(220, 150, 60, 45, -0.3, 0, Math.PI * 2);
      earthCtx.fill();
      earthCtx.beginPath();
      earthCtx.ellipse(360, 95, 90, 60, 0.2, 0, Math.PI * 2);
      earthCtx.fill();
      earthCtx.beginPath();
      earthCtx.ellipse(420, 160, 50, 40, 0.5, 0, Math.PI * 2);
      earthCtx.fill();

      // Atmospheric cloud wisps
      earthCtx.fillStyle = "rgba(255, 255, 255, 0.35)";
      earthCtx.beginPath();
      earthCtx.ellipse(180, 70, 100, 22, -0.2, 0, Math.PI * 2);
      earthCtx.fill();
      earthCtx.beginPath();
      earthCtx.ellipse(340, 180, 120, 26, 0.15, 0, Math.PI * 2);
      earthCtx.fill();
    }
    const earthTexture = new THREE.CanvasTexture(earthCanvas);

    const earthGeo = new THREE.SphereGeometry(95, 64, 64);
    const earthMat = new THREE.MeshPhysicalMaterial({
      map: earthTexture,
      roughness: 0.3,
      metalness: 0.15,
      clearcoat: 0.85,
      clearcoatRoughness: 0.15,
    });
    const earthMesh = new THREE.Mesh(earthGeo, earthMat);
    earthMesh.userData = { stationIndex: 1 };
    earthGroup.add(earthMesh);

    // Rotating cloud layer
    const cloudsGeo = new THREE.SphereGeometry(99, 32, 32);
    const cloudsMat = new THREE.MeshBasicMaterial({
      color: 0xe0f2fe,
      wireframe: true,
      transparent: true,
      opacity: 0.15,
    });
    const cloudsMesh = new THREE.Mesh(cloudsGeo, cloudsMat);
    earthGroup.add(cloudsMesh);

    // 6 Orbiting Tone Moons around Earth
    const toneDefinitions = [
      { name: "Ngang (a)", f0: "33", pitch: 220, color: 0x10b981, rad: 160, speed: 0.8, yAngle: 0.1 },
      { name: "Huyền (à)", f0: "21", pitch: 190, color: 0x06b6d4, rad: 185, speed: 0.7, yAngle: 0.4 },
      { name: "Sắc (á)", f0: "35", pitch: 280, color: 0xf59e0b, rad: 210, speed: 0.9, yAngle: -0.3 },
      { name: "Hỏi (ả)", f0: "313", pitch: 210, color: 0x38bdf8, rad: 235, speed: 0.75, yAngle: 0.6 },
      { name: "Ngã (ã)", f0: "35~", pitch: 290, color: 0x8b5cf6, rad: 260, speed: 0.85, yAngle: -0.5 },
      { name: "Nặng (ạ)", f0: "21.", pitch: 175, color: 0xf43f5e, rad: 285, speed: 0.65, yAngle: 0.2 },
    ];

    const toneMoons: { mesh: THREE.Mesh; def: (typeof toneDefinitions)[0] }[] = [];
    const moonGeo = new THREE.SphereGeometry(13, 32, 32);

    toneDefinitions.forEach((def) => {
      const mat = new THREE.MeshPhysicalMaterial({
        color: def.color,
        emissive: def.color,
        emissiveIntensity: 0.6,
        roughness: 0.2,
        metalness: 0.8,
        clearcoat: 1.0,
      });
      const moon = new THREE.Mesh(moonGeo, mat);
      earthGroup.add(moon);
      toneMoons.push({ mesh: moon, def });
    });

    // =========================================================================
    // 8. CELESTIAL BODY 3: GAS GIANT / SATURN - ENGLISH (Pitch & Rhythm)
    // =========================================================================
    const saturnGroup = new THREE.Group();
    saturnGroup.position.copy(STATIONS[2]!.planetPos);
    scene.add(saturnGroup);

    // Procedural banded atmosphere texture
    const saturnCanvas = document.createElement("canvas");
    saturnCanvas.width = 512;
    saturnCanvas.height = 256;
    const saturnCtx = saturnCanvas.getContext("2d");
    if (saturnCtx) {
      const grad = saturnCtx.createLinearGradient(0, 0, 0, 256);
      grad.addColorStop(0.0, "#1e1b4b");
      grad.addColorStop(0.2, "#0369a1");
      grad.addColorStop(0.35, "#0284c7");
      grad.addColorStop(0.5, "#38bdf8");
      grad.addColorStop(0.65, "#0284c7");
      grad.addColorStop(0.8, "#0ea5e9");
      grad.addColorStop(1.0, "#1e1b4b");
      saturnCtx.fillStyle = grad;
      saturnCtx.fillRect(0, 0, 512, 256);

      // Subtle atmospheric streaks
      saturnCtx.fillStyle = "rgba(255, 255, 255, 0.12)";
      saturnCtx.fillRect(0, 70, 512, 16);
      saturnCtx.fillRect(0, 140, 512, 24);
      saturnCtx.fillRect(0, 190, 512, 12);
    }
    const saturnTexture = new THREE.CanvasTexture(saturnCanvas);

    const saturnGeo = new THREE.SphereGeometry(120, 64, 64);
    const saturnMat = new THREE.MeshPhysicalMaterial({
      map: saturnTexture,
      roughness: 0.35,
      metalness: 0.2,
      clearcoat: 0.7,
    });
    const saturnMesh = new THREE.Mesh(saturnGeo, saturnMat);
    saturnMesh.userData = { stationIndex: 2 };
    saturnGroup.add(saturnMesh);

    // Majestic Saturnian Rings
    const ringGeo = new THREE.RingGeometry(150, 260, 64);
    const ringMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.75,
      roughness: 0.4,
      metalness: 0.6,
    });
    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.rotation.x = Math.PI / 2.7;
    ringMesh.rotation.y = Math.PI / 9;
    saturnGroup.add(ringMesh);

    // 2 Orbiting Stress Moons (Primary & Secondary Stress)
    const stressMoonGeo = new THREE.SphereGeometry(14, 32, 32);
    const stressMoonMat1 = new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.8,
      metalness: 0.9,
    });
    const stressMoonMat2 = new THREE.MeshPhysicalMaterial({
      color: 0xa855f7,
      emissive: 0x7c3aed,
      emissiveIntensity: 0.8,
      metalness: 0.9,
    });
    const primaryStressMoon = new THREE.Mesh(stressMoonGeo, stressMoonMat1);
    const secondaryStressMoon = new THREE.Mesh(stressMoonGeo, stressMoonMat2);
    saturnGroup.add(primaryStressMoon, secondaryStressMoon);

    // =========================================================================
    // 9. CELESTIAL BODY 4: AMBER CRYSTALLINE PLANET - 中文 (CAD 3D Radicals)
    // =========================================================================
    const amberGroup = new THREE.Group();
    amberGroup.position.copy(STATIONS[3]!.planetPos);
    scene.add(amberGroup);

    const amberGeo = new THREE.SphereGeometry(105, 64, 64);
    const amberMat = new THREE.MeshPhysicalMaterial({
      color: 0xd97706,
      emissive: 0xb45309,
      emissiveIntensity: 0.35,
      roughness: 0.22,
      metalness: 0.82,
      clearcoat: 1.0,
      clearcoatRoughness: 0.12,
    });
    const amberMesh = new THREE.Mesh(amberGeo, amberMat);
    amberMesh.userData = { stationIndex: 3 };
    amberGroup.add(amberMesh);

    // 3 Orbiting Volumetric CAD Radical Moonlets (讠, 五, 口)
    const createRadicalMesh = (glyph: string, color: number) => {
      const canvas = document.createElement("canvas");
      canvas.width = 128;
      canvas.height = 128;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.fillStyle = "rgba(15, 23, 42, 0.95)";
        ctx.beginPath();
        ctx.roundRect(8, 8, 112, 112, 20);
        ctx.fill();
        ctx.strokeStyle = "#f59e0b";
        ctx.lineWidth = 6;
        ctx.stroke();

        ctx.fillStyle = "#ffffff";
        ctx.font = 'bold 54px system-ui, -apple-system, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif';
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(glyph, 64, 64);
      }
      const tex = new THREE.CanvasTexture(canvas);
      const boxGeo = new THREE.BoxGeometry(42, 42, 18);
      const boxMat = new THREE.MeshStandardMaterial({
        map: tex,
        color: 0xffffff,
        roughness: 0.25,
        metalness: 0.7,
      });
      return new THREE.Mesh(boxGeo, boxMat);
    };

    const rad1 = createRadicalMesh("讠", 0xf59e0b);
    const rad2 = createRadicalMesh("五", 0xfbbf24);
    const rad3 = createRadicalMesh("口", 0xfdba74);
    amberGroup.add(rad1, rad2, rad3);

    // =========================================================================
    // 10. CELESTIAL BODY 5: GATEWAY STARGATE (Trạm Vũ Trụ Học Viên)
    // =========================================================================
    const gatewayGroup = new THREE.Group();
    gatewayGroup.position.copy(STATIONS[4]!.planetPos);
    scene.add(gatewayGroup);

    const stargateGeo1 = new THREE.TorusGeometry(320, 12, 16, 100);
    const stargateMat1 = new THREE.MeshPhysicalMaterial({
      color: 0x0284c7,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.75,
      metalness: 0.9,
      roughness: 0.15,
      clearcoat: 1.0,
    });
    const stargateHalo1 = new THREE.Mesh(stargateGeo1, stargateMat1);
    gatewayGroup.add(stargateHalo1);

    const stargateGeo2 = new THREE.TorusGeometry(350, 4, 16, 100);
    const stargateMat2 = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      wireframe: true,
      transparent: true,
      opacity: 0.45,
    });
    const stargateHalo2 = new THREE.Mesh(stargateGeo2, stargateMat2);
    gatewayGroup.add(stargateHalo2);

    // =========================================================================
    // 11. CSS3D PORTAL MOUNTS FOR FLOATING LIQUID GLASS HUDS
    // =========================================================================
    const computeScale = (w: number) =>
      w < 480 ? 0.65 : w < 768 ? 0.8 : w < 1024 ? 0.92 : 1.0;
    const initialScale = computeScale(width);

    const createCssMount = (className: string, pos: THREE.Vector3) => {
      const div = document.createElement("div");
      div.className = `spatial-hud-mount ${className}`;
      const obj = new CSS3DObject(div);
      obj.position.copy(pos);
      obj.scale.set(initialScale, initialScale, initialScale);
      scene.add(obj);
      return { div, obj };
    };

    const sunMount = createCssMount("sun-hud-mount", STATIONS[0]!.hudPos);
    const earthMount = createCssMount("earth-hud-mount", STATIONS[1]!.hudPos);
    const saturnMount = createCssMount("saturn-hud-mount", STATIONS[2]!.hudPos);
    const amberMount = createCssMount("amber-hud-mount", STATIONS[3]!.hudPos);
    const gatewayMount = createCssMount("gateway-hud-mount", STATIONS[4]!.hudPos);

    setMounts({
      sun: sunMount.div,
      earth: earthMount.div,
      saturn: saturnMount.div,
      amber: amberMount.div,
      gateway: gatewayMount.div,
    });

    // =========================================================================
    // 12. INTERACTION: RAYCASTING ON PLANETS
    // =========================================================================
    const raycaster = new THREE.Raycaster();
    const mouseVector = new THREE.Vector2();
    const interactiveMeshes = [sunMesh, earthMesh, saturnMesh, amberMesh, stargateHalo1];

    const onPointerMove = (e: MouseEvent) => {
      stateRef.current.targetMouseX = (e.clientX / window.innerWidth - 0.5) * 2;
      stateRef.current.targetMouseY = (e.clientY / window.innerHeight - 0.5) * 2;

      // Raycast for hover cursor
      mouseVector.x = (e.clientX / window.innerWidth) * 2 - 1;
      mouseVector.y = -(e.clientY / window.innerHeight) * 2 + 1;
      raycaster.setFromCamera(mouseVector, camera);
      const intersects = raycaster.intersectObjects(interactiveMeshes);
      if (webglRenderer) {
        webglRenderer.domElement.style.cursor = intersects.length > 0 ? "pointer" : "default";
      }
    };
    window.addEventListener("mousemove", onPointerMove, { passive: true });

    // Click on planet to fly directly
    const onCanvasClick = (e: MouseEvent) => {
      mouseVector.x = (e.clientX / window.innerWidth) * 2 - 1;
      mouseVector.y = -(e.clientY / window.innerHeight) * 2 + 1;
      raycaster.setFromCamera(mouseVector, camera);
      const intersects = raycaster.intersectObjects(interactiveMeshes);
      if (intersects.length > 0 && intersects[0]?.object) {
        const targetIdx = (intersects[0].object.userData as { stationIndex?: number })
          ?.stationIndex;
        if (typeof targetIdx === "number") {
          flyToStation(targetIdx);
          return;
        }
      }

      // Gravitational pulse shockwave
      sunMesh.scale.set(1.15, 1.15, 1.15);
      spatialAudio.playShockwaveSound();
    };
    if (webglRenderer) {
      webglRenderer.domElement.addEventListener("click", onCanvasClick);
    }

    // Wheel Scroll Travel along Trajectory
    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      const delta = e.deltaY * 0.00065;
      stateRef.current.targetProgress = Math.max(
        0,
        Math.min(1, stateRef.current.targetProgress + delta),
      );
    };
    window.addEventListener("wheel", handleWheel, { passive: false });

    // Touch Drag Travel for Mobile
    let touchStartY = 0;
    const handleTouchStart = (e: TouchEvent) => {
      touchStartY = e.touches[0]?.clientY || 0;
    };
    const handleTouchMove = (e: TouchEvent) => {
      const currentY = e.touches[0]?.clientY || 0;
      const delta = (touchStartY - currentY) * 0.0014;
      touchStartY = currentY;
      stateRef.current.targetProgress = Math.max(
        0,
        Math.min(1, stateRef.current.targetProgress + delta),
      );
    };
    window.addEventListener("touchstart", handleTouchStart, { passive: true });
    window.addEventListener("touchmove", handleTouchMove, { passive: true });

    // Window Resize Handler
    const handleResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      webglRenderer?.setSize(w, h);
      cssRenderer.setSize(w, h);

      const s = computeScale(w);
      [sunMount.obj, earthMount.obj, saturnMount.obj, amberMount.obj, gatewayMount.obj].forEach(
        (obj) => obj.scale.set(s, s, s),
      );
    };
    window.addEventListener("resize", handleResize);

    // =========================================================================
    // 13. 60FPS SMOOTH ANIMATION & INTERPOLATION LOOP
    // =========================================================================
    let animFrame: number;
    const clock = new THREE.Clock();

    const animate = () => {
      const delta = clock.getDelta();
      const elapsed = clock.getElapsedTime();

      // Smooth progress lerp
      stateRef.current.currentProgress +=
        (stateRef.current.targetProgress - stateRef.current.currentProgress) * 0.08;
      const p = stateRef.current.currentProgress;

      // Update active station
      const currentIdx = Math.round(p * (STATIONS.length - 1));
      if (currentIdx !== activeStation) {
        setActiveStation(currentIdx);
      }

      // Parallax lerp
      stateRef.current.mouseX +=
        (stateRef.current.targetMouseX - stateRef.current.mouseX) * 0.06;
      stateRef.current.mouseY +=
        (stateRef.current.targetMouseY - stateRef.current.mouseY) * 0.06;
      const mx = stateRef.current.mouseX;
      const my = stateRef.current.mouseY;

      // Multi-segment Camera Spline Interpolation
      const totalSegs = STATIONS.length - 1;
      const segProg = p * totalSegs;
      const segIdx = Math.min(Math.floor(segProg), totalSegs - 1);
      const segT = segProg - segIdx;

      const sA = STATIONS[segIdx]!;
      const sB = STATIONS[segIdx + 1]!;

      const camTargetPos = new THREE.Vector3().lerpVectors(sA.camPos, sB.camPos, segT);
      const lookAtTarget = new THREE.Vector3().lerpVectors(sA.lookAt, sB.lookAt, segT);

      // Camera position with smooth fluid parallax
      camera.position.x = camTargetPos.x + mx * 55;
      camera.position.y = camTargetPos.y - my * 35;
      camera.position.z = camTargetPos.z;
      camera.lookAt(lookAtTarget.x + mx * 18, lookAtTarget.y - my * 12, lookAtTarget.z);

      // Smooth Distance-based HUD Fading (eliminates visual clutter)
      const mountsList = [sunMount, earthMount, saturnMount, amberMount, gatewayMount];
      mountsList.forEach((item, idx) => {
        const stationP = idx / totalSegs;
        const distP = Math.abs(p - stationP);
        // Full opacity within 0.12, smoothly fades out by 0.28
        const opacity = Math.max(0, Math.min(1, 1 - distP * 3.6));
        item.div.style.opacity = opacity.toFixed(3);
        const isVisible = opacity > 0.01;
        item.div.style.visibility = isVisible ? "visible" : "hidden";
        item.div.style.pointerEvents = opacity > 0.65 ? "auto" : "none";
        item.obj.visible = isVisible;
      });

      // 3D Planetary Rotations & Dynamics
      // 1. Sun
      sunMesh.rotation.y = elapsed * 0.2;
      coronaMesh.rotation.y = -elapsed * 0.15;
      flarePoints.rotation.y = elapsed * 0.1;
      sunMesh.scale.lerp(new THREE.Vector3(1, 1, 1), 0.08);

      // 2. Earth & 6 Tone Moons
      earthMesh.rotation.y = elapsed * 0.28;
      cloudsMesh.rotation.y = elapsed * 0.35;

      toneMoons.forEach(({ mesh, def }, idx) => {
        const angle = elapsed * def.speed + (idx / toneMoons.length) * Math.PI * 2;
        mesh.position.set(
          Math.cos(angle) * def.rad,
          Math.sin(angle * 1.5) * 35 + def.yAngle * 40,
          Math.sin(angle) * def.rad,
        );
        mesh.rotation.y = elapsed * 1.5;

        // Active tone pulse
        if (stateRef.current.activeTone.includes(def.name.split(" ")[0]!)) {
          mesh.scale.lerp(new THREE.Vector3(1.4, 1.4, 1.4), 0.12);
        } else {
          mesh.scale.lerp(new THREE.Vector3(1, 1, 1), 0.08);
        }
      });

      // 3. Saturn & Rings & Stress Moons
      saturnMesh.rotation.y = elapsed * 0.18;
      ringMesh.rotation.z = elapsed * 0.05;

      const stressAngle1 = elapsed * 0.9;
      primaryStressMoon.position.set(
        Math.cos(stressAngle1) * 300,
        Math.sin(stressAngle1) * 60,
        Math.sin(stressAngle1) * 300,
      );
      const stressAngle2 = elapsed * 0.6 + Math.PI;
      secondaryStressMoon.position.set(
        Math.cos(stressAngle2) * 340,
        Math.sin(stressAngle2 * 1.2) * 50,
        Math.sin(stressAngle2) * 340,
      );

      // 4. Amber Planet & 3 CAD Radical Moonlets
      amberMesh.rotation.y = elapsed * 0.22;
      const cadDist = 180 + stateRef.current.cadExplosion * 140;

      rad1.position.set(
        Math.cos(elapsed * 0.4) * cadDist,
        Math.sin(elapsed * 0.6) * 30,
        Math.sin(elapsed * 0.4) * cadDist,
      );
      rad1.rotation.y = elapsed * 0.5;

      rad2.position.set(
        Math.cos(elapsed * 0.4 + (Math.PI * 2) / 3) * cadDist,
        Math.sin(elapsed * 0.6 + 1) * 30,
        Math.sin(elapsed * 0.4 + (Math.PI * 2) / 3) * cadDist,
      );
      rad2.rotation.y = elapsed * 0.5;

      rad3.position.set(
        Math.cos(elapsed * 0.4 + (Math.PI * 4) / 3) * cadDist,
        Math.sin(elapsed * 0.6 + 2) * 30,
        Math.sin(elapsed * 0.4 + (Math.PI * 4) / 3) * cadDist,
      );
      rad3.rotation.y = elapsed * 0.5;

      // 5. Gateway Stargate Halos
      stargateHalo1.rotation.z = elapsed * 0.18;
      stargateHalo2.rotation.z = -elapsed * 0.24;

      // Render WebGL and CSS3D engines
      webglRenderer?.render(scene, camera);
      cssRenderer.render(scene, camera);

      animFrame = requestAnimationFrame(animate);
    };

    animFrame = requestAnimationFrame(animate);

    // Cleanup on unmount
    return () => {
      cancelAnimationFrame(animFrame);
      window.removeEventListener("mousemove", onPointerMove);
      window.removeEventListener("wheel", handleWheel);
      window.removeEventListener("touchstart", handleTouchStart);
      window.removeEventListener("touchmove", handleTouchMove);
      window.removeEventListener("resize", handleResize);

      sunGeo.dispose();
      sunMat.dispose();
      coronaGeo.dispose();
      coronaMat.dispose();
      earthGeo.dispose();
      earthMat.dispose();
      earthTexture.dispose();
      cloudsGeo.dispose();
      cloudsMat.dispose();
      moonGeo.dispose();
      saturnGeo.dispose();
      saturnMat.dispose();
      saturnTexture.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      amberGeo.dispose();
      amberMat.dispose();
      stargateGeo1.dispose();
      stargateMat1.dispose();
      stargateGeo2.dispose();
      stargateMat2.dispose();
      starGeo.dispose();
      starMat.dispose();

      if (webglRenderer) {
        webglRenderer.dispose();
        if (webglRenderer.domElement.parentElement) {
          webglRenderer.domElement.parentElement.removeChild(webglRenderer.domElement);
        }
      }
      if (cssRenderer.domElement.parentElement) {
        cssRenderer.domElement.parentElement.removeChild(cssRenderer.domElement);
      }
    };
  }, []);

  return (
    <div className="spatial-world-universe" ref={containerRef}>
      {/* Top Floating Spatial HUD Header */}
      <header className="spatial-hud-topbar" onClick={(e) => e.stopPropagation()}>
        <div className="spatial-hud-brand">
          <span className="wordmark">
            polyglot<span>●</span>
          </span>
          <span className="spatial-glint-badge">SOLAR 3D SYSTEM</span>
        </div>

        {/* 3D Waypoint Orbit Dock */}
        <nav className="spatial-waypoint-dock" aria-label="3D Celestial Waypoints">
          {STATIONS.map((station, idx) => (
            <button
              key={station.id}
              type="button"
              className={`waypoint-pill-btn ${activeStation === idx ? "active" : ""}`}
              onClick={() => flyToStation(idx)}
            >
              <span>{station.title}</span>
            </button>
          ))}
        </nav>

        {/* Global Preference Controls */}
        <div className="spatial-hud-controls header-controls">
          <label className="locale-picker" title="Ngôn ngữ giao diện">
            <span className="picker-label">
              <Globe size={15} weight="bold" />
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

          <ThemePicker
            locale={locale}
            mode={themeMode}
            onChange={changeTheme}
            disabled={pendingPreferences > 0}
          />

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
        </div>
      </header>

      {/* Liquid Glass Bottom Orbit Dock */}
      <nav className="spatial-dock" aria-label="Celestial Orbit Dock" onClick={(e) => e.stopPropagation()}>
        <div className="spatial-dock-glass">
          <button
            type="button"
            className="spatial-dock-brand"
            onClick={() => flyToStation(0)}
            title="Thái Dương Hệ"
            aria-label="Thái Dương Hệ"
          >
            <Planet size={20} weight="fill" className="brand-icon" />
          </button>

          <div className="spatial-dock-separator" />

          <div className="spatial-dock-items" role="menubar">
            {STATIONS.map((station, idx) => {
              const isActive = activeStation === idx;
              const IconComponent =
                idx === 0
                  ? Atom
                  : idx === 1
                    ? GlobeHemisphereWest
                    : idx === 2
                      ? Waveform
                      : idx === 3
                        ? TreeStructure
                        : Sparkle;
              return (
                <button
                  key={station.id}
                  type="button"
                  role="menuitem"
                  className={`spatial-dock-btn ${isActive ? "active" : ""}`}
                  onClick={() => flyToStation(idx)}
                  title={station.title}
                  aria-label={station.title}
                  aria-current={isActive ? "page" : undefined}
                >
                  <IconComponent
                    size={20}
                    weight={isActive ? "fill" : "bold"}
                    className="spatial-dock-icon"
                  />
                  <span className="spatial-dock-tooltip">{station.title}</span>
                </button>
              );
            })}
          </div>

          <div className="spatial-dock-separator" />

          <div className="spatial-dock-profile">
            <SpatialAudioToggle
              presentationMode={presentationMode}
              locale={locale}
            />
          </div>
        </div>
      </nav>

      {/* 
        ========================================================================
        PORTAL DOM TREES INTO CSS3D LIQUID GLASS HUDS (NON-CLUTTERED)
        ========================================================================
      */}

      {/* 1. Station 1: The Central Sun HUD */}
      {mounts.sun &&
        createPortal(
          <div
            className="spatial-hud-tag sun-hud-tag"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="hud-badge accent-amber">
              <Atom size={14} weight="bold" />
              <span>HỆ MẶT TRỜI ĐA NGÔN NGỮ</span>
            </div>
            <h1 className="hud-title">Vũ Trụ Không Gian 3D</h1>
            <p className="hud-desc">
              Chạm vào bất kỳ hành tinh nào hoặc cuộn chuột để du hành qua Tiếng Việt, Tiếng Anh và Trung văn.
            </p>
            <div className="hud-action-row">
              <button
                type="button"
                className="primary spatial-glow-btn"
                onClick={() => flyToStation(1)}
              >
                <span>Đến Địa Cầu Tiếng Việt</span>
                <ArrowDown size={16} weight="bold" />
              </button>
              <button
                type="button"
                className="secondary spatial-glass-btn"
                onClick={() => flyToStation(4)}
              >
                <span>Cổng học viên</span>
                <ArrowRight size={16} weight="bold" />
              </button>
            </div>
          </div>,
          mounts.sun,
        )}

      {/* 2. Station 2: Earth - Vietnamese Tone Lab HUD */}
      {mounts.earth &&
        createPortal(
          <div
            className="spatial-hud-tag earth-hud-tag"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="hud-badge accent-emerald">
              <SpeakerHigh size={14} weight="bold" />
              <span>ĐỊA CẦU TIẾNG VIỆT · 6 THANH ĐIỆU</span>
            </div>
            <h2 className="hud-title">Ngữ Điệu Cao Độ F0</h2>
            <p className="hud-desc">
              Bấm vào từng thanh điệu để kích hoạt sóng âm thực nghiệm (Web Audio) và làm bừng sáng mặt trăng tương ứng trong quỹ đạo 3D.
            </p>

            <div className="tones-pill-grid">
              {[
                { name: "Ngang (a)", f0: "33", ex: "Ba" },
                { name: "Huyền (à)", f0: "21", ex: "Bà" },
                { name: "Sắc (á)", f0: "35", ex: "Bá" },
                { name: "Hỏi (ả)", f0: "313", ex: "Bả" },
                { name: "Ngã (ã)", f0: "35~", ex: "Bã" },
                { name: "Nặng (ạ)", f0: "21.", ex: "Bạ" },
              ].map((tone) => (
                <button
                  key={tone.name}
                  type="button"
                  className={`tone-pill-btn ${activeTone === tone.name ? "selected" : ""}`}
                  onClick={() => {
                    setActiveTone(tone.name);
                    spatialAudio.playToneContour(tone.name);
                  }}
                >
                  <strong>{tone.name}</strong>
                  <small>F0: {tone.f0} · {tone.ex}</small>
                </button>
              ))}
            </div>
          </div>,
          mounts.earth,
        )}

      {/* 3. Station 3: Saturn Giant - English Acoustic HUD */}
      {mounts.saturn &&
        createPortal(
          <div
            className="spatial-hud-tag saturn-hud-tag"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="hud-badge accent-sky">
              <Waveform size={14} weight="bold" />
              <span>KHÍ KHỔNG LỒ VÀNH ĐAI · ENGLISH</span>
            </div>
            <h2 className="hud-title">Trọng Âm & Ngữ Điệu</h2>
            <p className="hud-desc">
              Khảo sát nhịp điệu trọng âm tiếng Anh và đường cong ngữ điệu qua hai vệ tinh quỹ đạo quanh vành đai khí.
            </p>

            <div className="stress-mode-row">
              <button
                type="button"
                className={`stress-btn ${activeStressMode === "primary" ? "active" : ""}`}
                onClick={() => {
                  setActiveStressMode("primary");
                  spatialAudio.playToneContour("sắc");
                }}
              >
                <strong>Primary Stress (ˈ)</strong>
                <small>Nhấn chính · Cao độ bổng F0</small>
              </button>
              <button
                type="button"
                className={`stress-btn ${activeStressMode === "secondary" ? "active" : ""}`}
                onClick={() => {
                  setActiveStressMode("secondary");
                  spatialAudio.playToneContour("ngang");
                }}
              >
                <strong>Secondary Stress (ˌ)</strong>
                <small>Nhấn phụ · Nhịp đệm âm tiết</small>
              </button>
            </div>
          </div>,
          mounts.saturn,
        )}

      {/* 4. Station 4: Amber Planet - Chinese CAD 3D HUD */}
      {mounts.amber &&
        createPortal(
          <div
            className="spatial-hud-tag amber-hud-tag"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="hud-badge accent-amber">
              <TreeStructure size={14} weight="bold" />
              <span>KIM TINH HÁN TỰ · 214 BỘ THỦ CAD</span>
            </div>
            <h2 className="hud-title">Giải Phẫu Hán Tự 3D</h2>
            <p className="hud-desc">
              Kéo thanh trượt để điều khiển khoảng cách phân rã 3 khối bộ thủ (语 = 讠+ 五 + 口) trong không gian ba chiều.
            </p>

            <div className="cad-slider-box">
              <div className="cad-slider-header">
                <span>Khoảng cách phân rã CAD:</span>
                <strong>{Math.round(cadExplosion * 100)}%</strong>
              </div>
              <input
                type="range"
                min="0"
                max="1"
                step="0.01"
                value={cadExplosion}
                onChange={(e) => {
                  const val = parseFloat(e.target.value);
                  setCadExplosion(val);
                  spatialAudio.playRadicalSnapSound(val);
                }}
              />
            </div>

            <div className="cad-glyphs-row">
              <div className="glyph-chip">
                <strong>讠</strong>
                <span>Bộ Ngôn (Lời nói)</span>
              </div>
              <div className="glyph-chip">
                <strong>五</strong>
                <span>Chữ Ngũ (Số 5 / Âm)</span>
              </div>
              <div className="glyph-chip">
                <strong>口</strong>
                <span>Bộ Khẩu (Miệng)</span>
              </div>
            </div>
          </div>,
          mounts.amber,
        )}

      {/* 5. Station 5: Gateway Stargate - Auth Station HUD */}
      {mounts.gateway &&
        createPortal(
          <div
            className="spatial-hud-tag gateway-hud-tag"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="hud-badge accent-sky">
              <Sparkle size={14} weight="fill" />
              <span>TRẠM VŨ TRỤ HỌC VIÊN</span>
            </div>
            <h2 className="hud-title">Cổng Gia Nhập Không Gian</h2>
            <p className="hud-desc">
              Đăng nhập hoặc đăng ký tài khoản để lưu giữ tiến độ, huy hiệu và bảng xếp hạng trên mọi thiết bị.
            </p>

            <div className="gateway-auth-wrapper">
              <Auth locale={locale} onUser={onUser} />
            </div>

            <div className="gateway-assistant-wrapper">
              <StudyAssistant
                scope={{ kind: "product" }}
                explanation={locale}
                locale={locale}
                publicMode
              />
            </div>
          </div>,
          mounts.gateway,
        )}
    </div>
  );
}
