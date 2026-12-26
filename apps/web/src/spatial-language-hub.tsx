import React, { useEffect, useRef, useState } from "react";
import {
  ACESFilmicToneMapping,
  AmbientLight,
  CanvasTexture,
  CatmullRomCurve3,
  CircleGeometry,
  Color,
  DirectionalLight,
  DoubleSide,
  Group,
  IcosahedronGeometry,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  OctahedronGeometry,
  PMREMGenerator,
  PerspectiveCamera,
  PlaneGeometry,
  PointLight,
  Raycaster,
  SRGBColorSpace,
  Scene,
  Sprite,
  SpriteMaterial,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
  WebGLRenderTarget,
  WebGLRenderer,
} from "three";
import { useApp } from "./context.js";
import { ArrowsClockwiseIcon as ArrowsClockwise } from "@phosphor-icons/react/dist/icons/ArrowsClockwise";
import { CubeIcon as Cube } from "@phosphor-icons/react/dist/icons/Cube";
import { SpeakerHighIcon as SpeakerHigh } from "@phosphor-icons/react/dist/icons/SpeakerHigh";
import { CompassIcon as Compass } from "@phosphor-icons/react/dist/icons/Compass";
import { PlanetIcon as Planet } from "@phosphor-icons/react/dist/icons/Planet";
import { LightbulbIcon as Lightbulb } from "@phosphor-icons/react/dist/icons/Lightbulb";
import { spatialAudio } from "./spatial-audio.js";
import { createSceneLoop } from "./scene-loop.js";
import { disposeScene } from "./dispose-scene.js";
import { detectWebGLSupport } from "./presentation.js";
import { SpatialReviewActions } from "./spatial-review-actions.js";

type LanguageFocus = "overview" | "vi" | "en" | "zh" | "explode";

export interface SpatialLanguageHubProps {
  initialFocus?: LanguageFocus;
  isModal?: boolean;
  onClose?: () => void;
}

export function SpatialLanguageHub({
  initialFocus = "overview",
  isModal = false,
  onClose,
}: SpatialLanguageHubProps = {}) {
  const { locale, user, go } = useApp();
  const canvasContainerRef = useRef<HTMLDivElement>(null);
  const [activeFocus, setActiveFocus] = useState<LanguageFocus>(initialFocus);
  const [autoRotate, setAutoRotate] = useState(true);
  const [explodeRatio, setExplodeRatio] = useState(0.4);
  const [webglError, setWebglError] = useState(false);
  const [recoveryKey, setRecoveryKey] = useState(0);
  const [selectedNode, setSelectedNode] = useState<{
    title: string;
    ipa: string;
    meaning: string;
    lang: "vi" | "en" | "zh";
    detail: string;
  }>({
    title: "Tiếng Việt",
    ipa: "/tiəŋ³⁵ viət³²ˀ/",
    meaning: "Ngôn ngữ đơn lập, thanh điệu 6 cung bậc phong phú",
    lang: "vi",
    detail: "Âm điệu du dương với hệ thống 5 dấu thanh và nguyên âm đa dạng.",
  });

  const hubStateRef = useRef({
    autoRotate,
    explodeRatio,
  });
  hubStateRef.current = { autoRotate, explodeRatio };

  const handleFocusChangeRef = useRef<(focus: LanguageFocus) => void>(() => {});

  const sceneRefs = useRef<{
    scene: Scene;
    camera: PerspectiveCamera;
    renderer: WebGLRenderer;
    rootGroup: Group;
    radicalGroup: Group;
    radicalMeshes: Mesh[];
    toneGroup: Group;
    toneMeshes: Mesh[];
    targetCamPos: Vector3;
    targetLookAt: Vector3;
    invalidate: () => void;
  } | null>(null);

  useEffect(() => {
    const container = canvasContainerRef.current;
    if (!container) return;
    if (!detectWebGLSupport()) {
      setWebglError(true);
      return;
    }

    const width = container.clientWidth || 800;
    const height = container.clientHeight || (window.innerWidth <= 900 ? 280 : 360);

    const scene = new Scene();
    const camera = new PerspectiveCamera(45, width / height, 0.1, 100);
    const initialDist = width / Math.max(height, 1) < 0.9 ? 22.5 : 19.2;
    camera.position.set(0, 3.6, initialDist);

    const rawDpr = window.devicePixelRatio || 1;
    let renderer: WebGLRenderer;
    try {
      renderer = new WebGLRenderer({
        antialias: rawDpr < 1.5,
        alpha: true,
        powerPreference: "high-performance",
      });
      renderer.setPixelRatio(Math.min(rawDpr, 1.5));
      renderer.setSize(width, height);
      renderer.toneMapping = ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.2;
      container.appendChild(renderer.domElement);
    } catch {
      setWebglError(true);
      return;
    }

    const domElement = renderer.domElement;
    domElement.style.width = "100%";
    domElement.style.height = "100%";
    domElement.style.borderRadius = "16px";
    domElement.style.cursor = "grab";
    domElement.style.touchAction = "none";

    // Procedural Observatory Studio Environment (adds crisp metallic/crystal specular reflections)
    let studioEnv: WebGLRenderTarget | null = null;
    try {
      const pmrem = new PMREMGenerator(renderer);
      const envScene = new Scene();
      envScene.background = new Color(0x050914);
      const keyPanelGeo = new PlaneGeometry(18, 8);
      const keyPanelMat = new MeshBasicMaterial({ color: 0xe0f2fe, side: DoubleSide });
      const keyPanel = new Mesh(keyPanelGeo, keyPanelMat);
      keyPanel.position.set(0, 12, 6);
      keyPanel.lookAt(0, 0, 0);
      envScene.add(keyPanel);
      studioEnv = pmrem.fromScene(envScene, 0.04);
      scene.environment = studioEnv.texture;
      keyPanelGeo.dispose();
      keyPanelMat.dispose();
      pmrem.dispose();
    } catch {
      /* Fallback to directional lighting */
    }

    // Lighting (Studio 3-point light)
    const ambient = new AmbientLight(0xffffff, 0.72);
    scene.add(ambient);

    const keyLight = new DirectionalLight(0x38bdf8, 2.2);
    keyLight.position.set(8, 12, 10);
    scene.add(keyLight);

    const fillLight = new PointLight(0x34d399, 1.9, 32);
    fillLight.position.set(-8, -4, 6);
    scene.add(fillLight);

    const rimLight = new PointLight(0xe2be68, 1.6, 32);
    rimLight.position.set(6, -8, -6);
    scene.add(rimLight);

    // Root Group
    const rootGroup = new Group();
    scene.add(rootGroup);

    // Sculpted Concentric Observatory Compass Floor Disc
    const dialCanvas = document.createElement("canvas");
    dialCanvas.width = 512;
    dialCanvas.height = 512;
    const dCtx = dialCanvas.getContext("2d");
    if (dCtx) {
      dCtx.clearRect(0, 0, 512, 512);
      dCtx.strokeStyle = "rgba(125, 211, 252, 0.34)";
      dCtx.lineWidth = 2;
      for (const r of [244, 210, 162, 108]) {
        dCtx.beginPath();
        dCtx.arc(256, 256, r, 0, Math.PI * 2);
        dCtx.stroke();
      }
      for (let i = 0; i < 36; i++) {
        const a = (i / 36) * Math.PI * 2;
        const r0 = i % 3 === 0 ? 194 : 210;
        dCtx.beginPath();
        dCtx.moveTo(256 + Math.cos(a) * r0, 256 + Math.sin(a) * r0);
        dCtx.lineTo(256 + Math.cos(a) * 244, 256 + Math.sin(a) * 244);
        dCtx.stroke();
      }
    }
    const dialTex = new CanvasTexture(dialCanvas);
    dialTex.colorSpace = SRGBColorSpace;
    const observatoryDisc = new Mesh(
      new CircleGeometry(8.6, 64),
      new MeshBasicMaterial({ map: dialTex, transparent: true, opacity: 0.68, side: DoubleSide, depthWrite: false }),
    );
    observatoryDisc.rotation.x = -Math.PI / 2;
    observatoryDisc.position.y = -2.85;
    const observatoryRim = new Mesh(
      new TorusGeometry(8.6, 0.042, 16, 96),
      new MeshStandardMaterial({ color: 0xe2be68, metalness: 0.9, roughness: 0.22 }),
    );
    observatoryRim.rotation.x = Math.PI / 2;
    observatoryRim.position.y = -2.85;
    scene.add(observatoryDisc, observatoryRim);

    // Central Faceted Polyglot Sphere Core + Dual Astrolabe Gimbal Rings
    const coreGeo = new IcosahedronGeometry(2.0, 2);
    const coreMat = new MeshPhysicalMaterial({
      color: 0x0b1224,
      emissive: 0x0284c7,
      emissiveIntensity: 0.34,
      roughness: 0.14,
      metalness: 0.75,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      iridescence: 0.55,
    });
    const coreMesh = new Mesh(coreGeo, coreMat);
    rootGroup.add(coreMesh);

    const innerCrystal = new Mesh(
      new OctahedronGeometry(1.15, 0),
      new MeshPhysicalMaterial({ color: 0x7dd3fc, emissive: 0x38bdf8, emissiveIntensity: 0.75, roughness: 0.08, clearcoat: 1 }),
    );
    rootGroup.add(innerCrystal);

    const cageGeo = new IcosahedronGeometry(2.38, 1);
    const cageMat = new MeshBasicMaterial({
      color: 0x38bdf8,
      wireframe: true,
      transparent: true,
      opacity: 0.12,
    });
    const cageMesh = new Mesh(cageGeo, cageMat);
    rootGroup.add(cageMesh);

    const gimbalMat = new MeshStandardMaterial({ color: 0xe2be68, metalness: 0.92, roughness: 0.18 });
    const coreRingOuter = new Mesh(new TorusGeometry(2.45, 0.042, 16, 80), gimbalMat);
    coreRingOuter.rotation.set(0.55, 0.25, 0);
    const coreRingInner = new Mesh(new TorusGeometry(2.18, 0.030, 14, 72), gimbalMat);
    coreRingInner.rotation.set(-0.62, 0.4, 0.3);
    rootGroup.add(coreRingOuter, coreRingInner);

    // 1. Vietnamese Tone Nodes (6 Volumetric Faceted Crystal Prisms + F0 Pitch-Contour Ribbons + Contrast Pill Labels)
    const toneGroup = new Group();
    toneGroup.position.set(-6.0, 0.90, 0);
    rootGroup.add(toneGroup);

    const tones = [
      { name: "Ngang", pitch: "33 level", color: 0x38bdf8, css: "#38bdf8", pos: [0, 2.1, 0], curve: [0, 0, 0] },
      { name: "Sắc", pitch: "35 rise", color: 0xf43f5e, css: "#f43f5e", pos: [1.75, 1.05, 0], curve: [-0.26, 0.06, 0.32] },
      { name: "Huyền", pitch: "21 fall", color: 0x34d399, css: "#34d399", pos: [-1.75, 1.05, 0], curve: [0.24, 0.02, -0.26] },
      { name: "Hỏi", pitch: "313 dip", color: 0xa855f7, css: "#a855f7", pos: [-1.78, -1.12, 0], curve: [0.20, -0.26, 0.16] },
      { name: "Ngã", pitch: "35 glottal", color: 0xec4899, css: "#ec4899", pos: [0, -1.92, 0], curve: [-0.18, 0.18, 0.28] },
      { name: "Nặng", pitch: "21 drop", color: 0xef4444, css: "#ef4444", pos: [1.78, -1.12, 0], curve: [0.16, -0.14, -0.28] },
    ];

    const toneMeshes: Mesh[] = [];
    tones.forEach((tone) => {
      const geo = new OctahedronGeometry(0.46, 0);
      geo.scale(0.85, 1.38, 0.85);
      const mat = new MeshPhysicalMaterial({
        color: tone.color,
        emissive: tone.color,
        emissiveIntensity: 0.48,
        roughness: 0.10,
        metalness: 0.14,
        transparent: true,
        opacity: 0.90,
        clearcoat: 1.0,
        clearcoatRoughness: 0.06,
        iridescence: 0.52,
      });
      const mesh = new Mesh(geo, mat);
      mesh.position.set(tone.pos[0]!, tone.pos[1]!, tone.pos[2]!);
      mesh.userData.baseY = mesh.position.y;
      toneGroup.add(mesh);
      toneMeshes.push(mesh);

      // Thick 3D F0 Pitch Contour Ribbon + Crisp Sprite Label
      const px = tone.pos[0]!;
      const py = tone.pos[1]! - 0.72;
      const pz = tone.pos[2]!;
      const f0Curve = new CatmullRomCurve3([
        new Vector3(px - 0.54, py + tone.curve[0]!, pz),
        new Vector3(px, py + tone.curve[1]!, pz + 0.10),
        new Vector3(px + 0.54, py + tone.curve[2]!, pz),
      ]);
      const ribbonMesh = new Mesh(
        new TubeGeometry(f0Curve, 22, 0.068, 12, false),
        new MeshBasicMaterial({ color: tone.color }),
      );
      toneGroup.add(ribbonMesh);

      const lblCanvas = document.createElement("canvas");
      lblCanvas.width = 320;
      lblCanvas.height = 88;
      const lCtx = lblCanvas.getContext("2d");
      if (lCtx) {
        lCtx.fillStyle = "rgba(7, 11, 22, 0.96)";
        lCtx.beginPath();
        lCtx.roundRect(6, 6, 308, 76, 38);
        lCtx.fill();
        lCtx.strokeStyle = tone.css;
        lCtx.lineWidth = 4;
        lCtx.stroke();
        lCtx.fillStyle = tone.css;
        lCtx.beginPath();
        lCtx.arc(48, 44, 11, 0, Math.PI * 2);
        lCtx.fill();
        lCtx.font = "bold 40px Inter, system-ui, sans-serif";
        lCtx.fillStyle = "#ffffff";
        lCtx.textAlign = "center";
        lCtx.textBaseline = "middle";
        lCtx.fillText(tone.name, 182, 45);
      }
      const lblTex = new CanvasTexture(lblCanvas);
      lblTex.colorSpace = SRGBColorSpace;
      const lblSprite = new Sprite(new SpriteMaterial({ map: lblTex, transparent: true }));
      lblSprite.position.set(px, py - 0.68, pz);
      lblSprite.scale.set(2.35, 0.62, 1);
      toneGroup.add(lblSprite);
    });

    // 2. Chinese 3D Radical Exploder (Self-lit Face-On Hanzi CAD Plaques with Crisp Vector 讠)
    const radicalGroup = new Group();
    radicalGroup.position.set(5.85, 0.72, 0.6);
    rootGroup.add(radicalGroup);

    const radicalLayers = [
      { label: "讠 (Ngôn)", zOffset: -0.65, strokeColor: "#f43f5e", w: 2.65, h: 2.75 },
      { label: "五 (Ngũ)", zOffset: 0.0, strokeColor: "#60a5fa", w: 2.40, h: 2.40 },
      { label: "口 (Khẩu)", zOffset: 0.65, strokeColor: "#e2be68", w: 2.40, h: 2.40 },
    ];

    const CJK_FONT_STACK =
      '"Microsoft YaHei", "PingFang SC", "Noto Sans SC", "Heiti SC", "Segoe UI", sans-serif';
    const UI_FONT_STACK =
      '"Inter", "Segoe UI", system-ui, -apple-system, sans-serif';

    const radicalMeshes: Mesh[] = [];
    radicalLayers.forEach((layer, idx) => {
      const canvas = document.createElement("canvas");
      canvas.width = 1024;
      canvas.height = 1024;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
        const bgGrad = ctx.createLinearGradient(0, 0, 1024, 1024);
        bgGrad.addColorStop(0, "rgba(22, 34, 62, 0.96)");
        bgGrad.addColorStop(1, "rgba(9, 14, 28, 0.98)");
        ctx.fillStyle = bgGrad;
        ctx.beginPath();
        ctx.roundRect(28, 28, 968, 968, 108);
        ctx.fill();

        ctx.strokeStyle = layer.strokeColor;
        ctx.lineWidth = 26;
        ctx.stroke();

        const glyph = layer.label.split(" ")[0]!;
        if (glyph === "讠") {
          // Architectural brush stroke geometry for simplified Speech Radical 讠 (clear top dot + horizontal shoulder + vertical hook)
          ctx.strokeStyle = "#ffffff";
          ctx.lineWidth = 58;
          ctx.lineCap = "round";
          ctx.lineJoin = "round";
          // Top diagonal dot
          ctx.beginPath();
          ctx.moveTo(455, 165);
          ctx.lineTo(548, 232);
          ctx.stroke();
          // Horizontal break, vertical stem, and upward right tick
          ctx.beginPath();
          ctx.moveTo(350, 325);
          ctx.lineTo(525, 325);
          ctx.lineTo(525, 535);
          ctx.lineTo(665, 445);
          ctx.stroke();
        } else {
          ctx.fillStyle = "#ffffff";
          ctx.font = `700 440px ${CJK_FONT_STACK}`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(glyph, 512, 335, 820);
        }

        ctx.fillStyle = "rgba(7, 11, 22, 0.96)";
        ctx.beginPath();
        ctx.roundRect(72, 625, 880, 275, 76);
        ctx.fill();
        ctx.strokeStyle = layer.strokeColor;
        ctx.lineWidth = 14;
        ctx.stroke();

        ctx.fillStyle = "#ffffff";
        ctx.font = `700 182px ${UI_FONT_STACK}`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(layer.label.split(" ")[1] || "", 512, 766, 820);
      }
      const texture = new CanvasTexture(canvas);
      texture.colorSpace = SRGBColorSpace;
      texture.generateMipmaps = true;
      const geo = new PlaneGeometry(layer.w, layer.h);
      const plaqueMat = new MeshStandardMaterial({
        map: texture,
        emissiveMap: texture,
        emissive: new Color(0xffffff),
        emissiveIntensity: 0.65,
        color: 0xffffff,
        roughness: 0.25,
        metalness: 0.08,
        transparent: true,
        alphaTest: 0.04,
        side: DoubleSide,
      });
      const mesh = new Mesh(geo, plaqueMat);
      mesh.position.set(idx === 0 ? -1.35 : 1.18, idx === 0 ? -0.15 : idx === 1 ? 1.15 : -1.15, layer.zOffset);
      radicalGroup.add(mesh);
      radicalMeshes.push(mesh);
    });

    // Coplanar Observatory Framing Ring cleanly below all tones and plaques
    const ringGeo = new TorusGeometry(8.8, 0.036, 16, 120);
    const ringMat = new MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.45,
      metalness: 0.7,
      roughness: 0.2,
    });
    const orbitRing = new Mesh(ringGeo, ringMat);
    orbitRing.rotation.x = Math.PI / 2.02;
    orbitRing.position.y = -2.75;
    rootGroup.add(orbitRing);

    // Pointer Drag Interaction
    let isDragging = false;
    let activePointerId: number | null = null;
    let prevPointerX = 0;
    let prevPointerY = 0;
    let dragDistance = 0;

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      e.preventDefault();
      try {
        domElement.setPointerCapture(e.pointerId);
      } catch {
        /* Fallback if pointer capture unavailable */
      }
      isDragging = true;
      activePointerId = e.pointerId;
      dragDistance = 0;
      prevPointerX = e.clientX;
      prevPointerY = e.clientY;
      domElement.style.cursor = "grabbing";
      loop.invalidate();
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!isDragging || (activePointerId !== null && e.pointerId !== activePointerId)) return;
      const deltaX = e.clientX - prevPointerX;
      const deltaY = e.clientY - prevPointerY;
      dragDistance += Math.abs(deltaX) + Math.abs(deltaY);
      prevPointerX = e.clientX;
      prevPointerY = e.clientY;

      rootGroup.rotation.y += deltaX * 0.01;
      rootGroup.rotation.x = Math.max(-0.55, Math.min(0.55, rootGroup.rotation.x + deltaY * 0.01));
      loop.invalidate();
    };

    const onPointerUp = (e: PointerEvent) => {
      if (activePointerId !== null && e.pointerId !== activePointerId) return;
      try {
        if (domElement.hasPointerCapture?.(e.pointerId)) {
          domElement.releasePointerCapture(e.pointerId);
        }
      } catch {
        /* Safe cleanup */
      }
      isDragging = false;
      activePointerId = null;
      domElement.style.cursor = "grab";
    };

    // Raycaster selection on click/tap
    const raycaster = new Raycaster();
    const mouseCoord = new Vector2();

    const onCanvasClick = (e: MouseEvent) => {
      // If user dragged more than 5px, treat as rotation, not a click
      if (dragDistance > 5) return;
      const rect = domElement.getBoundingClientRect();
      mouseCoord.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouseCoord.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(mouseCoord, camera);
      const toneIntersects = raycaster.intersectObjects(toneMeshes);
      if (toneIntersects.length > 0) {
        handleFocusChangeRef.current("vi");
        return;
      }
      const radicalIntersects = raycaster.intersectObjects(radicalMeshes);
      if (radicalIntersects.length > 0) {
        handleFocusChangeRef.current("zh");
        return;
      }
      const coreIntersects = raycaster.intersectObject(coreMesh);
      if (coreIntersects.length > 0) {
        handleFocusChangeRef.current("overview");
        return;
      }
    };

    const onWheel = (e: WheelEvent) => {
      if (!isModal && !e.ctrlKey) return;
      e.preventDefault();
      targetCamPos.z = Math.max(8, Math.min(24, targetCamPos.z + e.deltaY * 0.015));
      loop.invalidate();
    };

    domElement.addEventListener("pointerdown", onPointerDown);
    domElement.addEventListener("pointermove", onPointerMove);
    domElement.addEventListener("pointerup", onPointerUp);
    domElement.addEventListener("pointercancel", onPointerUp);
    domElement.addEventListener("wheel", onWheel, { passive: false });
    domElement.addEventListener("click", onCanvasClick);

    // Camera Targets
    const targetCamPos = new Vector3(0, 4, initialDist);
    const targetLookAt = new Vector3(0, 0, 0);
    const currentLookAt = new Vector3(0, 0, 0);

    sceneRefs.current = {
      scene,
      camera,
      renderer,
      rootGroup,
      radicalGroup,
      radicalMeshes,
      toneGroup,
      toneMeshes,
      targetCamPos,
      targetLookAt,
      invalidate: () => {},
    };

    if (initialFocus !== "overview") {
      handleFocusChangeRef.current(initialFocus);
    }

    // Animation Loop
    let elapsed = 0;

    const animate = (reducedMotion: boolean, delta: number) => {
      if (!reducedMotion) {
        elapsed += Math.min(delta, 0.1);
      }
      const currentElapsed = reducedMotion ? 0 : elapsed;
      const damping = reducedMotion ? 1 : 1 - Math.exp(-5 * delta);

      // Auto-rotation if not actively dragged
      if (!reducedMotion && hubStateRef.current.autoRotate && !isDragging) {
        rootGroup.rotation.y += 0.24 * delta;
        coreMesh.rotation.y = -currentElapsed * 0.2;
        cageMesh.rotation.y = currentElapsed * 0.15;
        coreRingOuter.rotation.y = currentElapsed * 0.35;
        coreRingInner.rotation.y = -currentElapsed * 0.48;
      }

      // Animate tone nodes gently
      toneMeshes.forEach((mesh, i) => {
        mesh.rotation.x = reducedMotion ? 0 : currentElapsed * 0.5 + i;
        mesh.rotation.y = reducedMotion ? 0 : currentElapsed * 0.8 + i;
        mesh.position.y = mesh.userData.baseY + (reducedMotion ? 0 : Math.sin(currentElapsed * 2 + i) * 0.08);
      });

      // Animate radical explosion distance and keep plaques face-on toward camera
      radicalGroup.rotation.y = -rootGroup.rotation.y;
      radicalMeshes.forEach((mesh, idx) => {
        const baseZ = idx === 0 ? -0.65 : idx === 1 ? 0.0 : 0.65;
        mesh.position.z = MathUtils.lerp(
          mesh.position.z,
          baseZ * (1 + hubStateRef.current.explodeRatio * 2.5),
          damping,
        );
      });

      // Smooth camera interpolation
      camera.position.lerp(targetCamPos, damping);
      currentLookAt.lerp(targetLookAt, damping);
      camera.lookAt(currentLookAt);

      renderer.render(scene, camera);
    };

    const loop = createSceneLoop(domElement, animate);
    sceneRefs.current.invalidate = loop.invalidate;
    const onContextLost = (event: Event) => {
      event.preventDefault();
      loop.setPaused(true);
      setWebglError(true);
    };
    const onContextRestored = () => {
      setWebglError(false);
      setRecoveryKey((k) => k + 1);
    };
    domElement.addEventListener("webglcontextlost", onContextLost);
    domElement.addEventListener("webglcontextrestored", onContextRestored);

    const resizeObserver = new ResizeObserver((entries) => {
      if (!container || !renderer) return;
      for (const entry of entries) {
        const w = entry.contentRect.width || 800;
        const h = entry.contentRect.height || (window.innerWidth <= 900 ? 280 : 360);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        if (w / Math.max(h, 1) < 0.9 && targetCamPos.z < 20) {
          targetCamPos.z = 20;
        }
        renderer.setSize(w, h);
        loop.invalidate();
      }
    });
    resizeObserver.observe(container);

    return () => {
      loop.dispose();
      sceneRefs.current = null;
      domElement.removeEventListener("webglcontextlost", onContextLost);
      domElement.removeEventListener("webglcontextrestored", onContextRestored);
      domElement.removeEventListener("pointerdown", onPointerDown);
      domElement.removeEventListener("pointermove", onPointerMove);
      domElement.removeEventListener("pointerup", onPointerUp);
      domElement.removeEventListener("pointercancel", onPointerUp);
      domElement.removeEventListener("wheel", onWheel);
      domElement.removeEventListener("click", onCanvasClick);
      resizeObserver.disconnect();

      disposeScene(scene, studioEnv ? [studioEnv] : []);
      renderer.dispose();
      if (domElement.parentElement) {
        domElement.parentElement.removeChild(domElement);
      }
    };
  }, [recoveryKey]);

  // Handle focus switching
  const handleFocusChange = (focus: LanguageFocus) => {
    setActiveFocus(focus);
    if (focus === "vi") {
      spatialAudio.playToneContour("sắc");
    } else if (focus === "zh" || focus === "explode") {
      spatialAudio.playRadicalSnapSound(0.5);
    } else {
      spatialAudio.playClickSound();
    }

    const refs = sceneRefs.current;
    if (!refs) return;

    if (focus === "overview") {
      refs.targetCamPos.set(0, 3.6, 19.2);
      refs.targetLookAt.set(0, -0.25, 0);
      setSelectedNode({
        title: locale === "vi" ? "Bản đồ Ngôn ngữ 3D" : locale === "zh" ? "3D 多语语言图谱" : "Language Atlas 3D",
        ipa: "/'pɒliɡlɒt/",
        meaning:
          locale === "vi"
            ? "Không gian kết nối đa ngữ: Tiếng Việt • English • 中文"
            : locale === "zh"
              ? "三语对比实验室：越南语 • 英语 • 中文"
              : "Connected multilingual lab: Tiếng Việt • English • 中文",
        lang: "vi",
        detail:
          locale === "vi"
            ? "Tương tác ba chiều với thanh điệu, cấu trúc câu và phép phân tích bộ thủ Hán tự."
            : locale === "zh"
              ? "三维交互探索声调轮廓、重音节奏与汉字偏旁拆解。"
              : "Interactive 3D exploration of pitch contours, word stress, and Hanzi radical decomposition.",
      });
    } else if (focus === "vi") {
      refs.targetCamPos.set(-6.0, 2.1, 7.8);
      refs.targetLookAt.set(-6.0, 0.9, 0);
      setSelectedNode({
        title: locale === "vi" ? "Thanh điệu Tiếng Việt (6 Cung Bậc)" : locale === "zh" ? "越南语六声调图谱" : "Vietnamese Six-Tone Profile",
        ipa: "[a] [á] [à] [ả] [ã] [ạ]",
        meaning:
          locale === "vi"
            ? "Hệ thống thanh điệu âm vực cao - trầm tạo giai điệu cho tiếng nói"
            : locale === "zh"
              ? "高低抑扬的六个独立声调决定词汇语义"
              : "Six contrastive pitch & voice-quality contours distinguishing syllable meaning",
        lang: "vi",
        detail:
          locale === "vi"
            ? "Mỗi thanh điệu mang đường cong cao độ (F0 contour) đặc thù biểu thị ý nghĩa độc lập."
            : locale === "zh"
              ? "每个声调拥有独特的 F0 音高曲线与发声态。"
              : "Each tone follows a distinct fundamental frequency (F0) contour across the syllable.",
      });
    } else if (focus === "en") {
      refs.targetCamPos.set(0, 2.0, 7.8);
      refs.targetLookAt.set(0, 0, 0);
      setSelectedNode({
        title: locale === "vi" ? "Trọng tâm Ngữ âm Tiếng Anh" : locale === "zh" ? "英语重音与语调核心" : "English Linguistic Core",
        ipa: "/ˈɪŋɡlɪʃ ˈsɪntæks/",
        meaning:
          locale === "vi"
            ? "Nhịp điệu theo trọng âm, gốc từ German & tiền tố Hy-La"
            : locale === "zh"
              ? "重音计时节奏与日耳曼/拉丁词根"
              : "Stress-timed rhythm, Germanic roots, and Greek-Latin prefixes",
        lang: "en",
        detail:
          locale === "vi"
            ? "Hiện tượng giảm âm nguyên âm (Schwa /ə/) và nối âm tự nhiên trong hội thoại."
            : locale === "zh"
              ? "自然对话中的央元音弱读 (Schwa /ə/) 与连读同化。"
              : "Vowel reduction (Schwa /ə/) and connected speech assimilation in real dialogue.",
      });
    } else if (focus === "zh" || focus === "explode") {
      refs.targetCamPos.set(5.85, 2.0, 7.8);
      refs.targetLookAt.set(5.85, 0.72, 0);
      setSelectedNode({
        title: locale === "vi" ? "Hán tự 3D: Bộ Ngôn 讠+ Ngũ 五 + Khẩu 口 = Ngữ 语" : locale === "zh" ? "3D 汉字拆解：讠+ 五 + 口 = 语" : "3D Hanzi: 讠+ 五 + 口 = 语",
        ipa: "/y²¹⁴/ (yǔ)",
        meaning:
          locale === "vi"
            ? "Phân rã không gian 3 chiều của cấu trúc chữ hình thanh"
            : locale === "zh"
              ? "形声字声旁与形旁的三维结构拆解"
              : "3D decomposition of phono-semantic Hanzi components",
        lang: "zh",
        detail:
          locale === "vi"
            ? "Bộ Ngôn chỉ ý nghĩa (lời nói), Ngũ chỉ âm đọc, Khẩu diễn tả cơ quan phát âm."
            : locale === "zh"
              ? "言字旁表意（言语），五与口组合构字记录音韵。"
              : "Speech radical (讠) carries meaning while phonetic components anchor pronunciation.",
      });
    }
  };
  handleFocusChangeRef.current = handleFocusChange;

  useEffect(() => {
    sceneRefs.current?.invalidate();
  }, [activeFocus, autoRotate, explodeRatio]);

  return (
    <div className={`spatial-hub-wrapper ${isModal ? "spatial-hub-modal-mode" : ""}`}>
      <SpatialReviewActions userId={user?.id} locale={locale} go={go} onNavigate={onClose} />
      {/* Top Bar Navigation */}
      <div className="spatial-hub-header">
        <div className="hub-title-block">
          <div className="hub-badge">
            <span>{locale === "vi" ? "Ngữ âm 3D" : locale === "zh" ? "3D 语音实验室" : "3D Phonetics"}</span>
          </div>
          <h3>
            {locale === "vi"
              ? "Mô hình Thanh điệu & Ngữ âm 3D"
              : locale === "zh"
                ? "3D 声调曲线与发音参考"
                : "3D Tone & Phonetics Reference"}
          </h3>
        </div>

        {/* Viewport Control Buttons */}
        <div className="hub-controls-bar spatial-control-pill" role="group" aria-label={locale === "vi" ? "Điều khiển 3D" : locale === "zh" ? "3D控制" : "3D controls"}>
          <button
            type="button"
            className={`hub-btn ${activeFocus === "overview" ? "active" : ""}`}
            onClick={() => handleFocusChange("overview")}
          >
            <Planet size={15} weight="bold" />
            <span>{locale === "vi" ? "Toàn cảnh" : locale === "zh" ? "全景" : "Atlas"}</span>
          </button>
          <button
            type="button"
            className={`hub-btn ${activeFocus === "vi" ? "active" : ""}`}
            onClick={() => handleFocusChange("vi")}
          >
            <span>{locale === "vi" ? "Thanh điệu" : "Vietnamese"}</span>
          </button>
          <button
            type="button"
            className={`hub-btn ${activeFocus === "en" ? "active" : ""}`}
            onClick={() => handleFocusChange("en")}
          >
            <span>{locale === "vi" ? "Ngữ âm" : "English"}</span>
          </button>
          <button
            type="button"
            className={`hub-btn ${activeFocus === "zh" ? "active" : ""}`}
            onClick={() => handleFocusChange("zh")}
          >
            <span>{locale === "vi" ? "Tách Hán tự" : "Hanzi 3D"}</span>
          </button>
          <button
            type="button"
            className={`hub-btn icon-only ${autoRotate ? "active" : ""}`}
            onClick={() => setAutoRotate(!autoRotate)}
            aria-pressed={autoRotate}
            aria-label={locale === "vi" ? "Tự xoay" : locale === "zh" ? "自动旋转" : "Auto rotate"}
            title="Bật/Tắt tự xoay"
          >
            <ArrowsClockwise size={15} weight="bold" />
          </button>
        </div>
      </div>

      {/* Main 3D Canvas Stage */}
      <div
        className="spatial-canvas-stage"
        ref={canvasContainerRef}
        tabIndex={0}
        role="region"
        aria-label={locale === "vi" ? "Sân khấu ngôn ngữ 3D" : locale === "zh" ? "3D 语言实验台" : "3D Spatial Language Stage"}
        onKeyDown={(e) => {
          const refs = sceneRefs.current;
          if (!refs) return;
          if (e.key === "ArrowLeft") {
            e.preventDefault();
            refs.rootGroup.rotation.y -= 0.2;
            refs.invalidate();
          } else if (e.key === "ArrowRight") {
            e.preventDefault();
            refs.rootGroup.rotation.y += 0.2;
            refs.invalidate();
          }
        }}
      >
        {webglError && (
          <div className="spatial-webgl-recovery" role="alert">
            <p>
              {locale === "vi"
                ? "Không thể khởi tạo khung hình 3D trên thiết bị này."
                : locale === "zh"
                  ? "当前设备无法初始化 3D 渲染画面。"
                  : "Unable to initialize the 3D viewport on this device."}
            </p>
          </div>
        )}
        {/* Floating Inspector HUD overlay */}
        <div className="spatial-hud-card" data-liquid-glass="slab">
          <div className="hud-card-header">
            <span className="hud-tag">{selectedNode.lang.toUpperCase()}</span>
            <h4>{selectedNode.title}</h4>
          </div>
          <p className="hud-ipa">{selectedNode.ipa}</p>
          <p className="hud-meaning">{selectedNode.meaning}</p>
          <small className="hud-detail">{selectedNode.detail}</small>

          {activeFocus === "vi" && (
            <div className="tone-audition-box">
              <span className="audition-label">{locale === "vi" ? "Âm mẫu F0:" : locale === "zh" ? "F0 参考音频：" : "F0 Pitch Reference:"}</span>
              <div className="tone-pill-row">
                {[
                  { name: "Ngang", key: "ngang", pitch: "33" },
                  { name: "Sắc", key: "sắc", pitch: "35→45" },
                  { name: "Huyền", key: "huyền", pitch: "21" },
                  { name: "Hỏi", key: "hỏi", pitch: "313" },
                  { name: "Ngã", key: "ngã", pitch: "35~" },
                  { name: "Nặng", key: "nặng", pitch: "21." },
                ].map((tone) => (
                  <button
                    key={tone.key}
                    type="button"
                    className="tone-audition-pill"
                    data-spatial-audio-handled="true"
                    onClick={() => spatialAudio.playToneContour(tone.key)}
                    title={`Nghe cao độ thanh ${tone.name}`}
                  >
                    <SpeakerHigh size={12} weight="bold" />
                    <span>{tone.name}</span>
                    <small>{tone.pitch}</small>
                  </button>
                ))}
              </div>
            </div>
          )}

          {activeFocus === "zh" && (
            <div className="explode-slider-box">
              <label htmlFor="explode-range">
                <span>Khoảng cách tách nét 3D:</span>
                <strong>{Math.round(explodeRatio * 100)}%</strong>
              </label>
              <input
                id="explode-range"
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={explodeRatio}
                onChange={(e) => {
                  const v = parseFloat(e.target.value);
                  setExplodeRatio(v);
                  spatialAudio.playRadicalSnapSound(v);
                }}
              />
            </div>
          )}
        </div>

        {/* Canvas instruction badge */}
        <div className="canvas-instruction-pill" data-liquid-glass="pill">
          <Compass size={14} weight="bold" />
          <span>Kéo chuột để xoay 3D • Cuộn để phóng to</span>
        </div>
      </div>
    </div>
  );
}
