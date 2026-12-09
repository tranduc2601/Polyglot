import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { useApp } from "./context.js";
import {
  ArrowsClockwise,
  Cube,
  Eye,
  SpeakerHigh,
  Compass,
  Planet,
  Lightbulb,
} from "@phosphor-icons/react";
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
  const [flippedCards, setFlippedCards] = useState<Record<string, boolean>>({});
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
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    rootGroup: THREE.Group;
    radicalGroup: THREE.Group;
    radicalMeshes: THREE.Mesh[];
    toneGroup: THREE.Group;
    toneMeshes: THREE.Mesh[];
    targetCamPos: THREE.Vector3;
    targetLookAt: THREE.Vector3;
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

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    const initialDist = width / Math.max(height, 1) < 0.9 ? 22.5 : 19.2;
    camera.position.set(0, 3.6, initialDist);

    const rawDpr = window.devicePixelRatio || 1;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: rawDpr < 1.5,
        alpha: true,
        powerPreference: "high-performance",
      });
      renderer.setPixelRatio(Math.min(rawDpr, 1.5));
      renderer.setSize(width, height);
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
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
    let studioEnv: THREE.WebGLRenderTarget | null = null;
    try {
      const pmrem = new THREE.PMREMGenerator(renderer);
      const envScene = new THREE.Scene();
      envScene.background = new THREE.Color(0x050914);
      const keyPanelGeo = new THREE.PlaneGeometry(18, 8);
      const keyPanelMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe, side: THREE.DoubleSide });
      const keyPanel = new THREE.Mesh(keyPanelGeo, keyPanelMat);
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
    const ambient = new THREE.AmbientLight(0xffffff, 0.72);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0x38bdf8, 2.2);
    keyLight.position.set(8, 12, 10);
    scene.add(keyLight);

    const fillLight = new THREE.PointLight(0x34d399, 1.9, 32);
    fillLight.position.set(-8, -4, 6);
    scene.add(fillLight);

    const rimLight = new THREE.PointLight(0xe2be68, 1.6, 32);
    rimLight.position.set(6, -8, -6);
    scene.add(rimLight);

    // Root Group
    const rootGroup = new THREE.Group();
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
    const dialTex = new THREE.CanvasTexture(dialCanvas);
    dialTex.colorSpace = THREE.SRGBColorSpace;
    const observatoryDisc = new THREE.Mesh(
      new THREE.CircleGeometry(8.6, 64),
      new THREE.MeshBasicMaterial({ map: dialTex, transparent: true, opacity: 0.68, side: THREE.DoubleSide, depthWrite: false }),
    );
    observatoryDisc.rotation.x = -Math.PI / 2;
    observatoryDisc.position.y = -2.85;
    const observatoryRim = new THREE.Mesh(
      new THREE.TorusGeometry(8.6, 0.042, 16, 96),
      new THREE.MeshStandardMaterial({ color: 0xe2be68, metalness: 0.9, roughness: 0.22 }),
    );
    observatoryRim.rotation.x = Math.PI / 2;
    observatoryRim.position.y = -2.85;
    scene.add(observatoryDisc, observatoryRim);

    // Central Faceted Polyglot Sphere Core + Dual Astrolabe Gimbal Rings
    const coreGeo = new THREE.IcosahedronGeometry(2.0, 2);
    const coreMat = new THREE.MeshPhysicalMaterial({
      color: 0x0b1224,
      emissive: 0x0284c7,
      emissiveIntensity: 0.34,
      roughness: 0.14,
      metalness: 0.75,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      iridescence: 0.55,
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    rootGroup.add(coreMesh);

    const innerCrystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(1.15, 0),
      new THREE.MeshPhysicalMaterial({ color: 0x7dd3fc, emissive: 0x38bdf8, emissiveIntensity: 0.75, roughness: 0.08, clearcoat: 1 }),
    );
    rootGroup.add(innerCrystal);

    const cageGeo = new THREE.IcosahedronGeometry(2.38, 1);
    const cageMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      wireframe: true,
      transparent: true,
      opacity: 0.12,
    });
    const cageMesh = new THREE.Mesh(cageGeo, cageMat);
    rootGroup.add(cageMesh);

    const gimbalMat = new THREE.MeshStandardMaterial({ color: 0xe2be68, metalness: 0.92, roughness: 0.18 });
    const coreRingOuter = new THREE.Mesh(new THREE.TorusGeometry(2.45, 0.042, 16, 80), gimbalMat);
    coreRingOuter.rotation.set(0.55, 0.25, 0);
    const coreRingInner = new THREE.Mesh(new THREE.TorusGeometry(2.18, 0.030, 14, 72), gimbalMat);
    coreRingInner.rotation.set(-0.62, 0.4, 0.3);
    rootGroup.add(coreRingOuter, coreRingInner);

    // 1. Vietnamese Tone Nodes (6 Volumetric Faceted Crystal Prisms + F0 Pitch-Contour Ribbons + Contrast Pill Labels)
    const toneGroup = new THREE.Group();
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

    const toneMeshes: THREE.Mesh[] = [];
    tones.forEach((tone) => {
      const geo = new THREE.OctahedronGeometry(0.46, 0);
      geo.scale(0.85, 1.38, 0.85);
      const mat = new THREE.MeshPhysicalMaterial({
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
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(tone.pos[0]!, tone.pos[1]!, tone.pos[2]!);
      mesh.userData.baseY = mesh.position.y;
      toneGroup.add(mesh);
      toneMeshes.push(mesh);

      // Thick 3D F0 Pitch Contour Ribbon + Crisp Sprite Label
      const px = tone.pos[0]!;
      const py = tone.pos[1]! - 0.72;
      const pz = tone.pos[2]!;
      const f0Curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(px - 0.54, py + tone.curve[0]!, pz),
        new THREE.Vector3(px, py + tone.curve[1]!, pz + 0.10),
        new THREE.Vector3(px + 0.54, py + tone.curve[2]!, pz),
      ]);
      const ribbonMesh = new THREE.Mesh(
        new THREE.TubeGeometry(f0Curve, 22, 0.068, 12, false),
        new THREE.MeshBasicMaterial({ color: tone.color }),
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
      const lblTex = new THREE.CanvasTexture(lblCanvas);
      lblTex.colorSpace = THREE.SRGBColorSpace;
      const lblSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: lblTex, transparent: true }));
      lblSprite.position.set(px, py - 0.68, pz);
      lblSprite.scale.set(2.35, 0.62, 1);
      toneGroup.add(lblSprite);
    });

    // 2. Chinese 3D Radical Exploder (Self-lit Face-On Hanzi CAD Plaques with Crisp Vector 讠)
    const radicalGroup = new THREE.Group();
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

    const radicalMeshes: THREE.Mesh[] = [];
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
      const texture = new THREE.CanvasTexture(canvas);
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.generateMipmaps = true;
      const geo = new THREE.PlaneGeometry(layer.w, layer.h);
      const plaqueMat = new THREE.MeshStandardMaterial({
        map: texture,
        emissiveMap: texture,
        emissive: new THREE.Color(0xffffff),
        emissiveIntensity: 0.65,
        color: 0xffffff,
        roughness: 0.25,
        metalness: 0.08,
        transparent: true,
        alphaTest: 0.04,
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(geo, plaqueMat);
      mesh.position.set(idx === 0 ? -1.35 : 1.18, idx === 0 ? -0.15 : idx === 1 ? 1.15 : -1.15, layer.zOffset);
      radicalGroup.add(mesh);
      radicalMeshes.push(mesh);
    });

    // Coplanar Observatory Framing Ring cleanly below all tones and plaques
    const ringGeo = new THREE.TorusGeometry(8.8, 0.036, 16, 120);
    const ringMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.45,
      metalness: 0.7,
      roughness: 0.2,
    });
    const orbitRing = new THREE.Mesh(ringGeo, ringMat);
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
      rootGroup.rotation.x += deltaY * 0.01;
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
    const raycaster = new THREE.Raycaster();
    const mouseCoord = new THREE.Vector2();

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
    const targetCamPos = new THREE.Vector3(0, 4, initialDist);
    const targetLookAt = new THREE.Vector3(0, 0, 0);
    const currentLookAt = new THREE.Vector3(0, 0, 0);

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
        mesh.position.z = THREE.MathUtils.lerp(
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
        title: "Language Atlas 3D",
        ipa: "/'pɒliɡlɒt/",
        meaning: "Không gian kết nối đa ngữ: Tiếng Việt • English • 中文",
        lang: "vi",
        detail: "Tương tác ba chiều với thanh điệu, cấu trúc câu và phép phân tích bộ thủ Hán tự.",
      });
    } else if (focus === "vi") {
      refs.targetCamPos.set(-6.0, 2.1, 7.8);
      refs.targetLookAt.set(-6.0, 0.9, 0);
      setSelectedNode({
        title: "Thanh điệu Tiếng Việt (6 Cung Bậc)",
        ipa: "[a] [á] [à] [ả] [ã] [ạ]",
        meaning: "Hệ thống thanh điệu âm vực cao - trầm tạo giai điệu cho tiếng nói",
        lang: "vi",
        detail: "Mỗi thanh điệu mang đường cong cao độ (F0 contour) đặc thù biểu thị ý nghĩa độc lập.",
      });
    } else if (focus === "en") {
      refs.targetCamPos.set(0, 2.0, 7.8);
      refs.targetLookAt.set(0, 0, 0);
      setSelectedNode({
        title: "English Linguistic Core",
        ipa: "/ˈɪŋɡlɪʃ ˈsɪntæks/",
        meaning: "Stress-timed rhythm, Germanic roots, and Greek-Latin prefixes",
        lang: "en",
        detail: "Vowel reduction (Schwa /ə/) and connected speech assimilation in real dialogue.",
      });
    } else if (focus === "zh" || focus === "explode") {
      refs.targetCamPos.set(5.85, 2.0, 7.8);
      refs.targetLookAt.set(5.85, 0.72, 0);
      setSelectedNode({
        title: "Hán tự 3D: Bộ Ngôn 讠+ Ngũ 五 + Khẩu 口 = Ngữ 语",
        ipa: "/y²¹⁴/ (yǔ)",
        meaning: "Phân rã không gian 3 chiều của cấu trúc chữ hình thanh",
        lang: "zh",
        detail: "Bộ Ngôn chỉ ý nghĩa (lời nói), Ngũ chỉ âm đọc, Khẩu diễn tả cơ quan phát âm.",
      });
    }
  };
  handleFocusChangeRef.current = handleFocusChange;

  useEffect(() => {
    sceneRefs.current?.invalidate();
  }, [activeFocus, autoRotate, explodeRatio]);

  const toggleCardFlip = (id: string) => {
    spatialAudio.playClickSound();
    setFlippedCards((prev) => ({ ...prev, [id]: !prev[id] }));
  };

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

      {/* Interactive 3D Flip Flashcards Row */}
      <div className="spatial-flashcards-grid">
        {/* Flashcard 1: Tiếng Việt */}
        <div
          className={`flip-card-3d ${flippedCards["card-vi"] ? "flipped" : ""}`}
          onClick={() => toggleCardFlip("card-vi")}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") { event.preventDefault(); toggleCardFlip("card-vi"); }
          }}
          role="button"
          tabIndex={0}
          aria-label="Thẻ lật 3D Tiếng Việt"
        >
          <div className="flip-card-inner">
            <div className="flip-card-front">
              <span className="card-lang-badge vi-badge">TIẾNG VIỆT</span>
              <div className="glyph-3d-symbol">Trí</div>
              <h5>Trí tuệ</h5>
              <p className="card-phonetic">/ʈi³⁵ twe³²ˀ/</p>
              <div className="flip-prompt">
                <Eye size={14} />
                <span>Nhấn để lật 3D xem ngữ nghĩa</span>
              </div>
            </div>
            <div className="flip-card-back">
              <span className="card-lang-badge vi-badge">PHÂN TÍCH THANH ĐIỆU</span>
              <p className="card-definition">
                <strong>Trí</strong>: Thanh sắc (cao độ 35). Khả năng hiểu biết sâu rộng.
              </p>
              <div className="tone-contour-visual">
                <span className="tone-bar bar-low" />
                <span className="tone-bar bar-mid" />
                <span className="tone-bar bar-high" />
              </div>
              <small className="example-sentence">
                "Học một ngày đàng, học một sàng trí khôn."
              </small>
            </div>
          </div>
        </div>

        {/* Flashcard 2: English */}
        <div
          className={`flip-card-3d ${flippedCards["card-en"] ? "flipped" : ""}`}
          onClick={() => toggleCardFlip("card-en")}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") { event.preventDefault(); toggleCardFlip("card-en"); }
          }}
          role="button"
          tabIndex={0}
          aria-label="Thẻ lật 3D English"
        >
          <div className="flip-card-inner">
            <div className="flip-card-front">
              <span className="card-lang-badge en-badge">ENGLISH</span>
              <div className="glyph-3d-symbol">Break</div>
              <h5>Breakthrough</h5>
              <p className="card-phonetic">/ˈbreɪkˌθruː/</p>
              <div className="flip-prompt">
                <Eye size={14} />
                <span>Nhấn để lật 3D xem nguồn gốc</span>
              </div>
            </div>
            <div className="flip-card-back">
              <span className="card-lang-badge en-badge">ETYMOLOGY & ROOTS</span>
              <p className="card-definition">
                Compound of <em>break</em> (OE brecan) + <em>through</em> (OE þurh).
              </p>
              <div className="tone-contour-visual">
                <span className="tone-bar bar-stress" />
                <span className="tone-bar bar-unstress" />
              </div>
              <small className="example-sentence">
                "A significant breakthrough in spatial language models."
              </small>
            </div>
          </div>
        </div>

        {/* Flashcard 3: Chinese */}
        <div
          className={`flip-card-3d ${flippedCards["card-zh"] ? "flipped" : ""}`}
          onClick={() => toggleCardFlip("card-zh")}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") { event.preventDefault(); toggleCardFlip("card-zh"); }
          }}
          role="button"
          tabIndex={0}
          aria-label="Thẻ lật 3D 中文"
        >
          <div className="flip-card-inner">
            <div className="flip-card-front">
              <span className="card-lang-badge zh-badge">中文</span>
              <div className="glyph-3d-symbol"><ruby>语<rt>yǔ</rt></ruby></div>
              <h5>语言 (Ngữ ngôn)</h5>
              <p className="card-phonetic">yǔ yán</p>
              <div className="flip-prompt">
                <Eye size={14} />
                <span>Nhấn để lật 3D xem cấu trúc bộ thủ</span>
              </div>
            </div>
            <div className="flip-card-back">
              <span className="card-lang-badge zh-badge">BỘ THỦ HÌNH THANH</span>
              <p className="card-definition">
                <strong>语</strong>: Gồm bộ <em>Ngôn 讠</em> (ý niệm lời nói) kết hợp chữ <em>Ngô 吾</em> (ngũ 五 + khẩu 口).
              </p>
              <div className="tone-contour-visual">
                <span className="tone-bar bar-zh3" />
                <span className="tone-bar bar-zh2" />
              </div>
              <small className="example-sentence">
                "学一门语言，打开一扇世界的窗。"
              </small>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
