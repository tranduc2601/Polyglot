import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { useApp } from "./context.js";
import {
  Sparkle,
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
    ipa: "/tiəŋ˧˦ viət̚˧˨/",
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
    const initialDist = width / Math.max(height, 1) < 0.9 ? 20 : 16;
    camera.position.set(0, 4, initialDist);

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

    // Lighting (Studio 3-point light)
    const ambient = new THREE.AmbientLight(0xffffff, 0.7);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0x38bdf8, 2.0);
    keyLight.position.set(8, 12, 10);
    scene.add(keyLight);

    const fillLight = new THREE.PointLight(0x34d399, 1.8, 30);
    fillLight.position.set(-8, -4, 6);
    scene.add(fillLight);

    const rimLight = new THREE.PointLight(0xf43f5e, 1.5, 30);
    rimLight.position.set(6, -8, -6);
    scene.add(rimLight);

    // Root Group
    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    // Floor Perspective Grid
    const grid = new THREE.GridHelper(24, 24, 0x38bdf8, 0x1e293b);
    grid.position.y = -3.5;
    (grid.material as THREE.Material).transparent = true;
    (grid.material as THREE.Material).opacity = 0.25;
    scene.add(grid);

    // Central Polyglot Sphere Core
    const coreGeo = new THREE.IcosahedronGeometry(2.0, 2);
    const coreMat = new THREE.MeshPhysicalMaterial({
      color: 0x0f172a,
      emissive: 0x0284c7,
      emissiveIntensity: 0.25,
      roughness: 0.2,
      metalness: 0.8,
      clearcoat: 1.0,
      clearcoatRoughness: 0.1,
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    rootGroup.add(coreMesh);

    // Outer wire cage
    const cageGeo = new THREE.IcosahedronGeometry(2.35, 1);
    const cageMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      wireframe: true,
      transparent: true,
      opacity: 0.35,
    });
    const cageMesh = new THREE.Mesh(cageGeo, cageMat);
    rootGroup.add(cageMesh);

    // 1. Vietnamese Tone Nodes (6 Volumetric Crystal Orbs)
    const toneGroup = new THREE.Group();
    toneGroup.position.set(-5.5, 0.5, 0);
    rootGroup.add(toneGroup);

    const tones = [
      { name: "Ngang (-)", pitch: "33 level", color: 0x38bdf8, pos: [0, 1.9, 0] },
      { name: "Sắc (´)", pitch: "35 rise", color: 0xf43f5e, pos: [1.65, 0.95, 0] },
      { name: "Huyền (`)", pitch: "21 fall", color: 0x34d399, pos: [-1.65, 0.95, 0] },
      { name: "Hỏi (ˀ)", pitch: "313 dip", color: 0xa855f7, pos: [-1.4, -1.3, 0] },
      { name: "Ngã (~)", pitch: "35 glottal", color: 0xec4899, pos: [0, -1.8, 0] },
      { name: "Nặng (.)", pitch: "21 drop", color: 0xef4444, pos: [1.4, -1.3, 0] },
    ];

    const toneMeshes: THREE.Mesh[] = [];
    tones.forEach((tone) => {
      const geo = new THREE.IcosahedronGeometry(0.52, 1);
      const mat = new THREE.MeshPhysicalMaterial({
        color: tone.color,
        emissive: tone.color,
        emissiveIntensity: 0.45,
        roughness: 0.12,
        metalness: 0.1,
        transparent: true,
        opacity: 0.88,
        clearcoat: 1.0,
        clearcoatRoughness: 0.08,
        iridescence: 0.4,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(tone.pos[0]!, tone.pos[1]!, tone.pos[2]!);
      mesh.userData.baseY = mesh.position.y;
      toneGroup.add(mesh);
      toneMeshes.push(mesh);
    });

    // 2. Chinese 3D Radical Exploder (Exploded Hanzi CAD model)
    const radicalGroup = new THREE.Group();
    radicalGroup.position.set(5.5, 0.5, 0);
    rootGroup.add(radicalGroup);

    // Three depth layers for Hanzi "语" (Speech + Five + Mouth)
    const radicalLayers = [
      { label: "讠(Ngôn)", zOffset: -1.2, color: 0xf43f5e, w: 1.2, h: 2.2 },
      { label: "五 (Ngũ)", zOffset: 0.0, color: 0x60a5fa, w: 1.4, h: 1.1 },
      { label: "口 (Khẩu)", zOffset: 1.2, color: 0xf8fafc, w: 1.3, h: 1.1 },
    ];

    const FONT_STACK =
      '"Inter", system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Noto Sans", "Noto Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';

    const radicalMeshes: THREE.Mesh[] = [];
    radicalLayers.forEach((layer, idx) => {
      const canvas = document.createElement("canvas");
      canvas.width = 512;
      canvas.height = 512;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
        ctx.fillStyle = "rgba(15, 23, 42, 0.88)";
        ctx.beginPath();
        ctx.roundRect(24, 24, 464, 464, 56);
        ctx.fill();

        ctx.strokeStyle = "#f43f5e";
        ctx.lineWidth = 14;
        ctx.stroke();

        ctx.fillStyle = "#ffffff";
        ctx.font = `bold 180px ${FONT_STACK}`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(layer.label.split(" ")[0]!, 256, 230);

        ctx.fillStyle = "rgba(96, 165, 250, 0.92)";
        ctx.font = `bold 46px ${FONT_STACK}`;
        ctx.fillText(layer.label.split(" ")[1] || "", 256, 380);
      }
      const texture = new THREE.CanvasTexture(canvas);
      texture.generateMipmaps = true;
      // Realistic volumetric block: thickness 0.55 instead of razor-thin 0.15 sheet
      const geo = new THREE.BoxGeometry(layer.w, layer.h, 0.55);
      const mat = new THREE.MeshPhysicalMaterial({
        map: texture,
        color: 0xffffff,
        roughness: 0.18,
        metalness: 0.15,
        transparent: true,
        opacity: 0.92,
        clearcoat: 0.9,
        clearcoatRoughness: 0.08,
        iridescence: 0.35,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(idx === 0 ? -1.0 : 0.8, idx === 1 ? 0.7 : -0.6, layer.zOffset);
      radicalGroup.add(mesh);
      radicalMeshes.push(mesh);
    });

    // Orbital dust ring
    const ringGeo = new THREE.TorusGeometry(8.5, 0.04, 16, 100);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.4,
    });
    const orbitRing = new THREE.Mesh(ringGeo, ringMat);
    orbitRing.rotation.x = Math.PI / 2.3;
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
      }

      // Animate tone nodes gently
      toneMeshes.forEach((mesh, i) => {
        mesh.rotation.x = reducedMotion ? 0 : currentElapsed + i;
        mesh.rotation.y = reducedMotion ? 0 : currentElapsed * 0.8 + i;
        mesh.position.y = mesh.userData.baseY + (reducedMotion ? 0 : Math.sin(currentElapsed * 2 + i) * 0.08);
      });

      // Animate radical explosion distance based on explodeRatio
      radicalMeshes.forEach((mesh, idx) => {
        const baseZ = idx === 0 ? -1.2 : idx === 1 ? 0.0 : 1.2;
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

      disposeScene(scene);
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
      refs.targetCamPos.set(0, 4, 16);
      refs.targetLookAt.set(0, 0, 0);
      setSelectedNode({
        title: "Language Atlas 3D",
        ipa: "/'pɒliɡlɒt/",
        meaning: "Không gian kết nối đa ngữ: Tiếng Việt • English • 中文",
        lang: "vi",
        detail: "Tương tác ba chiều với thanh điệu, cấu trúc câu và phép phân tích bộ thủ Hán tự.",
      });
    } else if (focus === "vi") {
      refs.targetCamPos.set(-5.5, 2.0, 7.5);
      refs.targetLookAt.set(-5.5, 0.5, 0);
      setSelectedNode({
        title: "Thanh điệu Tiếng Việt (6 Cung Bậc)",
        ipa: "[a] [á] [à] [ả] [ã] [ạ]",
        meaning: "Hệ thống thanh điệu âm vực cao - trầm tạo giai điệu cho tiếng nói",
        lang: "vi",
        detail: "Mỗi thanh điệu mang đường cong cao độ (F0 contour) đặc thù biểu thị ý nghĩa độc lập.",
      });
    } else if (focus === "en") {
      refs.targetCamPos.set(0, 2.0, 7.5);
      refs.targetLookAt.set(0, 0, 0);
      setSelectedNode({
        title: "English Linguistic Core",
        ipa: "/ˈɪŋɡlɪʃ ˈsɪntæks/",
        meaning: "Stress-timed rhythm, Germanic roots, and Greek-Latin prefixes",
        lang: "en",
        detail: "Vowel reduction (Schwa /ə/) and connected speech assimilation in real dialogue.",
      });
    } else if (focus === "zh" || focus === "explode") {
      refs.targetCamPos.set(5.5, 2.0, 7.5);
      refs.targetLookAt.set(5.5, 0.5, 0);
      setSelectedNode({
        title: "Hán tự 3D: Bộ Ngôn 讠+ Ngũ 五 + Khẩu 口 = Ngữ 语",
        ipa: "/y˧˥/ (yǔ)",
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
            <Sparkle size={13} weight="fill" />
            <span>POLYGLOT · 3D LAB</span>
          </div>
          <h3>
            {locale === "vi"
              ? "Trạm Nghiên cứu Ngôn ngữ Không gian 3D"
              : locale === "zh"
                ? "3D 空间语言实验室"
                : "3D Spatial Language Hub"}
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
              <span className="audition-label">Âm vang cao độ F0 (Web Audio):</span>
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
              <p className="card-phonetic">/ʈi˧˦ twê˧˨/</p>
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
