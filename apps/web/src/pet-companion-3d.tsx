import {
  useEffect,
  useRef,
  useState,
  type ReactElement,
} from "react";
import {
  ACESFilmicToneMapping,
  PerspectiveCamera,
  Raycaster,
  Scene,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { ArrowCounterClockwiseIcon as ArrowCounterClockwise } from "@phosphor-icons/react/dist/icons/ArrowCounterClockwise";
import { ArrowsClockwiseIcon as ArrowsClockwise } from "@phosphor-icons/react/dist/icons/ArrowsClockwise";
import { HeartIcon as Heart } from "@phosphor-icons/react/dist/icons/Heart";
import { PauseIcon as Pause } from "@phosphor-icons/react/dist/icons/Pause";
import { PlayIcon as Play } from "@phosphor-icons/react/dist/icons/Play";
import { SparkleIcon as Sparkle } from "@phosphor-icons/react/dist/icons/Sparkle";
import type { Locale } from "../../../packages/contracts/index.js";
import type { FoodKind, PetMood, PetSpecies, PetStage } from "../../../packages/contracts/pet.js";
import { createSceneLoop } from "./scene-loop.js";
import { disposeScene } from "./dispose-scene.js";
import { detectWebGLSupport } from "./presentation.js";
import { spatialAudio } from "./spatial-audio.js";
import { Pet2DStage } from "./pet-2d-stage.js";
import { defaultTierForStage } from "./pet-evolution.js";
import {
  getPet3DFramingSpec,
  getPetModelPath,
  getTierScaleMultiplier,
  PET_SPECIES_3D_LIGHTING,
} from "./pet-assets.js";
import {
  createPetMotionController,
  type Pet3DAction,
  type PetMotionController,
} from "./pet-3d-motion.js";
import {
  createPetShaderUniforms,
  syncPetShaderUniforms,
  type PetShaderUniformBindings,
} from "./pet-3d-shader.js";
import { getPet3DEyeSpec } from "./pet-3d-eyes.js";
import {
  createPetSanctuaryStage,
  type PetSanctuaryStageHandle,
} from "./pet-3d-stage.js";
import {
  isPetModelAvailable,
  loadNormalizedPetModel,
  type LoadedPetModel,
} from "./pet-3d-loader.js";
import { BootLoadingOverlay } from "./boot-loading-overlay.js";
import type { LoadingPhase } from "./loading-progress.js";

export interface PetCompanion3DProps {
  species: PetSpecies;
  stage: PetStage;
  mood: PetMood;
  evolutionTier?: number;
  feedPulse?: number;
  lastFedKind?: FoodKind | null;
  locale?: Locale;
  ariaLabel: string;
  onContextLost?: () => void;
}

type ModelAvailability = { key: string; available: boolean } | null;
type LoadStatus = "loading" | "ready" | "pending" | "fallback";

const TOOLBAR_COPY: Record<
  Locale,
  {
    pet: string;
    play: string;
    spin: string;
    reset: string;
    pause: string;
    resume: string;
    loading: string;
    reactions: Record<Pet3DAction | "fed", string>;
  }
> = {
  vi: {
    pet: "Vuốt ve",
    play: "Chơi đùa",
    spin: "Xoay 360°",
    reset: "Đặt lại",
    pause: "Tạm dừng",
    resume: "Tiếp tục",
    loading: "Đang tải mô hình 3D...",
    reactions: {
      idle: "",
      petted: "Thích thú",
      happy_spin: "Xoay vòng vui vẻ",
      play_trick: "Biểu diễn 3D",
      eating: "Ngon tuyệt",
      evolving: "Tiến hóa thăng cấp",
      egg_wobble: "Trứng khẽ rung",
      fed: "Đang thưởng thức",
    },
  },
  en: {
    pet: "Pet",
    play: "Play trick",
    spin: "360° Spin",
    reset: "Reset",
    pause: "Pause",
    resume: "Resume",
    loading: "Loading 3D companion...",
    reactions: {
      idle: "",
      petted: "Happy",
      happy_spin: "Joyful spin",
      play_trick: "3D Trick",
      eating: "Delicious",
      evolving: "Tier Awakened",
      egg_wobble: "Shell stirs",
      fed: "Treat incoming",
    },
  },
  zh: {
    pet: "轻抚",
    play: "互动玩耍",
    spin: "360° 旋转",
    reset: "重置视角",
    pause: "暂停动画",
    resume: "继续动画",
    loading: "正在加载 3D 模型...",
    reactions: {
      idle: "",
      petted: "开心互动",
      happy_spin: "欢快转圈",
      play_trick: "立体绝活",
      eating: "美味享用",
      evolving: "进阶觉醒",
      egg_wobble: "星卵轻晃",
      fed: "美味飞来",
    },
  },
};

function readIsLightTheme(): boolean {
  if (typeof document === "undefined") return false;
  return document.documentElement?.dataset?.theme === "light";
}

function ActionReactionBadge({
  action,
  locale,
}: {
  action: Pet3DAction | "fed";
  locale: Locale;
}): ReactElement | null {
  const label = TOOLBAR_COPY[locale].reactions[action];
  if (!label) return null;
  const isHeart = action === "petted" || action === "egg_wobble";
  return (
    <span className="pet-3d-reaction-pill" role="status" aria-live="polite">
      {isHeart ? <Heart size={14} weight="fill" /> : <Sparkle size={14} weight="fill" />}
      <span>{label}</span>
    </span>
  );
}

export function PetCompanion3D({
  species,
  stage,
  mood,
  evolutionTier,
  feedPulse = 0,
  lastFedKind = null,
  locale = "vi",
  ariaLabel,
  onContextLost,
}: PetCompanion3DProps) {
  const resolvedTier = evolutionTier ?? defaultTierForStage(stage);
  const copy = TOOLBAR_COPY[locale];

  const canvasWrapRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<PetSanctuaryStageHandle | null>(null);
  const motionRef = useRef<PetMotionController | null>(null);
  const uniformsRef = useRef<PetShaderUniformBindings | null>(null);
  const loadedRef = useRef<LoadedPetModel | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraRef = useRef<PerspectiveCamera | null>(null);
  const loopRef = useRef<ReturnType<typeof createSceneLoop> | null>(null);

  const loadSeqRef = useRef(0);
  const prevModelKeyRef = useRef<string | null>(null);
  const prevTierRef = useRef<number>(resolvedTier);
  const prevMoodRef = useRef<PetMood>(mood);
  const prevFeedRef = useRef<number>(feedPulse);
  const reactionTimerRef = useRef<number | null>(null);
  const contextLostTimerRef = useRef<number | null>(null);
  const resetAnimRef = useRef<{
    elapsed: number;
    duration: number;
    startPos: Vector3;
    startTarget: Vector3;
    endPos: Vector3;
    endTarget: Vector3;
  } | null>(null);

  const speciesRef = useRef(species);
  const stagePropRef = useRef(stage);
  const moodRef = useRef(mood);
  const tierRef = useRef(resolvedTier);
  const autoRotateRef = useRef(false);
  const isPausedRef = useRef(false);
  const onContextLostRef = useRef(onContextLost);
  const interactionPlayingRef = useRef(false);

  speciesRef.current = species;
  stagePropRef.current = stage;
  moodRef.current = mood;
  tierRef.current = resolvedTier;
  onContextLostRef.current = onContextLost;

  const rendererRef = useRef<WebGLRenderer | null>(null);
  const sceneRef = useRef<Scene | null>(null);
  const [availability, setAvailability] = useState<ModelAvailability>(null);
  const [loadStatus, setLoadStatus] = useState<LoadStatus>("loading");
  const [loadProgress, setLoadProgress] = useState<number>(10);
  const [loadPhase, setLoadPhase] = useState<LoadingPhase>("assets");
  const [glbLoadCount, setGlbLoadCount] = useState(0);
  const [webglFailed, setWebglFailed] = useState(false);
  const [recoveryKey, setRecoveryKey] = useState(0);
  const [interactionCount, setInteractionCount] = useState(0);
  const [autoRotate, setAutoRotate] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [reaction, setReaction] = useState<{
    key: number;
    kind: Pet3DAction | "fed";
  } | null>(null);

  autoRotateRef.current = autoRotate;
  isPausedRef.current = isPaused;

  const showReaction = (kind: Pet3DAction | "fed") => {
    setReaction({ key: Date.now() + Math.random(), kind });
    if (typeof window !== "undefined") {
      if (reactionTimerRef.current !== null) {
        window.clearTimeout(reactionTimerRef.current);
      }
      reactionTimerRef.current = window.setTimeout(() => {
        setReaction(null);
      }, 1150);
    }
  };

  useEffect(() => {
    return () => {
      if (typeof window !== "undefined" && reactionTimerRef.current !== null) {
        window.clearTimeout(reactionTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const targetKey = `${species}-${stage}`;
    if (!detectWebGLSupport()) {
      setWebglFailed(true);
      setLoadStatus("fallback");
      onContextLostRef.current?.();
      return;
    }
    const ac = new AbortController();
    isPetModelAvailable(species, stage, ac.signal).then((available) => {
      if (ac.signal.aborted) return;
      setAvailability({ key: targetKey, available });
      if (!available) {
        setLoadStatus("pending");
      }
    });
    return () => ac.abort();
  }, [species, stage]);

  const isModelReadyForWebgl =
    !webglFailed &&
    availability !== null &&
    availability.available;

  useEffect(() => {
    if (!isModelReadyForWebgl) return;
    if (!detectWebGLSupport()) {
      setWebglFailed(true);
      setLoadStatus("fallback");
      onContextLostRef.current?.();
      return;
    }

    const container = canvasWrapRef.current;
    if (!container) return;

    const width = Math.max(220, container.clientWidth || 320);
    const height = Math.max(220, container.clientHeight || 336);

    const initFraming = getPet3DFramingSpec(speciesRef.current, stagePropRef.current);
    const scene = new Scene();
    sceneRef.current = scene;
    const camera = new PerspectiveCamera(initFraming.fov, width / height, 0.1, 40);
    camera.position.set(0, initFraming.cameraHeight, initFraming.cameraDistance);
    cameraRef.current = camera;

    let renderer: WebGLRenderer | null = null;
    try {
      renderer = new WebGLRenderer({
        alpha: true,
        antialias: true,
        preserveDrawingBuffer: false,
        powerPreference: "high-performance",
      });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      renderer.setSize(width, height);
      renderer.toneMapping = ACESFilmicToneMapping;
      renderer.toneMappingExposure = 0.96;
      renderer.shadowMap.enabled = false;
      rendererRef.current = renderer;
      container.appendChild(renderer.domElement);
    } catch {
      renderer?.dispose();
      setWebglFailed(true);
      setLoadStatus("fallback");
      onContextLostRef.current?.();
      return;
    }

    const canvas = renderer.domElement;
    canvas.className = "pet-3d-canvas";
    canvas.setAttribute("aria-hidden", "true");

    const controls = new OrbitControls(camera, canvas);
    controls.target.set(0, initFraming.lookAtY, 0);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.minDistance = initFraming.cameraDistance * 0.62;
    controls.maxDistance = initFraming.cameraDistance * 1.45;
    controls.minPolarAngle = Math.PI * 0.18;
    controls.maxPolarAngle = Math.PI * 0.54;
    controls.autoRotateSpeed = 1.65;
    controls.update();
    controlsRef.current = controls;

    const motion = createPetMotionController({
      species: speciesRef.current,
      stage: stagePropRef.current,
      mood: moodRef.current,
      tierIndex: tierRef.current,
    });
    motionRef.current = motion;

    const initStep = motion.step(0, false);
    const initPal = PET_SPECIES_3D_LIGHTING[speciesRef.current];
    const initEyeSpec = getPet3DEyeSpec(speciesRef.current, stagePropRef.current);
    const uniforms = createPetShaderUniforms(initPal.rimHex, initStep.uniforms, initEyeSpec);
    uniformsRef.current = uniforms;
    let gazeTargetX = 0;
    let gazeTargetY = 0;

    const stageHandle = createPetSanctuaryStage(scene, renderer, {
      species: speciesRef.current,
      tierIndex: tierRef.current,
      isLightTheme: readIsLightTheme(),
    });
    stageHandle.setFraming(initFraming.targetHeight, initFraming.contactShadowRadius);
    stageRef.current = stageHandle;

    const raycaster = new Raycaster();
    const pointerNdc = new Vector2();
    let pointerDownInfo: { x: number; y: number; t: number; maxDrag: number } | null = null;

    const updateNdc = (clientX: number, clientY: number) => {
      const rect = canvas.getBoundingClientRect();
      const nx = ((clientX - rect.left) / Math.max(rect.width, 1)) * 2 - 1;
      const ny = -(((clientY - rect.top) / Math.max(rect.height, 1)) * 2 - 1);
      pointerNdc.set(nx, ny);
      return { nx, ny };
    };

    const handlePointerDown = (e: PointerEvent) => {
      pointerDownInfo = {
        x: e.clientX,
        y: e.clientY,
        t: performance.now(),
        maxDrag: 0,
      };
      const { nx, ny } = updateNdc(e.clientX, e.clientY);
      gazeTargetX = nx;
      gazeTargetY = ny;
      motion.setCursorNdc(nx, ny, true);
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (pointerDownInfo) {
        const d = Math.hypot(e.clientX - pointerDownInfo.x, e.clientY - pointerDownInfo.y);
        if (d > pointerDownInfo.maxDrag) pointerDownInfo.maxDrag = d;
      }
      const { nx, ny } = updateNdc(e.clientX, e.clientY);
      gazeTargetX = nx;
      gazeTargetY = ny;
      motion.setCursorNdc(nx, ny, true);
      loopRef.current?.invalidate();
    };

    const handlePointerUp = (e: PointerEvent) => {
      const down = pointerDownInfo;
      pointerDownInfo = null;
      if (!down) return;
      const elapsedTap = performance.now() - down.t;
      const endDist = Math.hypot(e.clientX - down.x, e.clientY - down.y);
      if (Math.max(down.maxDrag, endDist) < 8 && elapsedTap < 360) {
        updateNdc(e.clientX, e.clientY);
        raycaster.setFromCamera(pointerNdc, camera);
        const meshes = loadedRef.current?.meshes ?? [];
        const hits = meshes.length > 0 ? raycaster.intersectObjects(meshes, false) : [];
        const modelHeight = loadedRef.current?.height ?? 1.6;
        const burstPoint =
          hits[0]?.point.clone() ?? new Vector3(0, modelHeight * 0.62, 0.35);

        const petRes = motion.triggerPet();
        interactionPlayingRef.current = true;
        loadedRef.current?.playClip("pet");
        stageHandle.spawnBurst(
          burstPoint,
          petRes.action === "happy_spin" ? "sparkle" : "heart",
        );
        spatialAudio.playPetPurrSound(speciesRef.current);
        setInteractionCount((c) => c + 1);
        showReaction(petRes.action);
        loopRef.current?.invalidate();
      }
    };

    const handlePointerLeave = () => {
      pointerDownInfo = null;
      gazeTargetX = 0;
      gazeTargetY = 0;
      motion.setCursorNdc(0, 0, false);
    };

    const handleDoubleClick = () => {
      const trick = motion.triggerPlayTrick();
      interactionPlayingRef.current = true;
      loadedRef.current?.playClip("play");
      const modelHeight = loadedRef.current?.height ?? 1.6;
      stageHandle.spawnBurst(new Vector3(0, modelHeight * 0.72, 0.25), "sparkle");
      spatialAudio.playPetEvolveSound();
      setInteractionCount((c) => c + 1);
      showReaction(trick);
      loopRef.current?.invalidate();
    };

    canvas.addEventListener("pointerdown", handlePointerDown);
    canvas.addEventListener("pointermove", handlePointerMove, { passive: true });
    canvas.addEventListener("pointerup", handlePointerUp);
    canvas.addEventListener("pointercancel", handlePointerLeave);
    canvas.addEventListener("pointerleave", handlePointerLeave);
    canvas.addEventListener("dblclick", handleDoubleClick);

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(220, Math.round(entry.contentRect.width));
        const h = Math.max(220, Math.round(entry.contentRect.height));
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer?.setSize(w, h);
        loopRef.current?.invalidate();
      }
    });
    resizeObserver.observe(container);

    const rootObserver = new MutationObserver((mutations) => {
      for (const m of mutations) {
        if (m.attributeName === "data-theme") {
          stageHandle.setAppearance(speciesRef.current, tierRef.current, readIsLightTheme());
          loopRef.current?.invalidate();
        }
        if (m.attributeName === "data-3d-modal-open") {
          const open = document.documentElement.dataset["3dModalOpen"] === "true";
          loopRef.current?.setPaused(open);
        }
      }
    });
    rootObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme", "data-3d-modal-open"],
    });

    const triggerContextFallback = () => {
      contextLostTimerRef.current = null;
      setWebglFailed(true);
      setLoadStatus("fallback");
      onContextLostRef.current?.();
    };
    const handleContextLost = (ev: Event) => {
      ev.preventDefault();
      loopRef.current?.setPaused(true);
      if (contextLostTimerRef.current !== null) {
        window.clearTimeout(contextLostTimerRef.current);
      }
      contextLostTimerRef.current = window.setTimeout(triggerContextFallback, 4500);
    };
    const handleContextRestored = () => {
      if (contextLostTimerRef.current !== null) {
        window.clearTimeout(contextLostTimerRef.current);
        contextLostTimerRef.current = null;
      }
      setWebglFailed(false);
      setLoadStatus("loading");
      setRecoveryKey((k) => k + 1);
    };
    canvas.addEventListener("webglcontextlost", handleContextLost, false);
    canvas.addEventListener("webglcontextrestored", handleContextRestored, false);

    let elapsed = 0;
    const renderFrame = (reducedMotion: boolean, delta: number) => {
      const userActionActive =
        interactionPlayingRef.current ||
        autoRotateRef.current ||
        resetAnimRef.current !== null ||
        stageHandle.hasActiveTreat();
      const pausedOrReduced =
        isPausedRef.current || (reducedMotion && !userActionActive);
      const effectiveDelta = pausedOrReduced ? 0 : delta;
      if (!pausedOrReduced) {
        elapsed += delta;
      }
      const { transform, uniforms: nextUniforms } = motion.step(
        effectiveDelta,
        pausedOrReduced,
      );
      if (
        transform.action === "idle" &&
        !stageHandle.hasActiveTreat() &&
        !autoRotateRef.current &&
        resetAnimRef.current === null
      ) {
        interactionPlayingRef.current = false;
      }
      const pal = PET_SPECIES_3D_LIGHTING[speciesRef.current];
      const eyeSpec = loadedRef.current?.hasSkeletalAnimation
        ? null
        : getPet3DEyeSpec(speciesRef.current, stagePropRef.current);
      syncPetShaderUniforms(
        uniforms,
        nextUniforms,
        pal.rimHex,
        eyeSpec,
        pausedOrReduced ? 0 : gazeTargetX,
        pausedOrReduced ? 0 : gazeTargetY,
      );

      if (resetAnimRef.current) {
        const anim = resetAnimRef.current;
        anim.elapsed += Math.min(0.05, Math.max(delta, 0.016));
        const t = Math.min(1, anim.elapsed / anim.duration);
        const eased = 1 - Math.pow(1 - t, 3);
        camera.position.lerpVectors(anim.startPos, anim.endPos, eased);
        controls.target.lerpVectors(anim.startTarget, anim.endTarget, eased);
        if (t >= 1) {
          resetAnimRef.current = null;
        }
      }

      loadedRef.current?.updateAnimation(effectiveDelta, pausedOrReduced);

      if (loadedRef.current?.hasSkeletalAnimation) {
        stageHandle.petAnchor.position.set(0, 0, 0);
        stageHandle.petAnchor.scale.set(1, 1, 1);
        const lookYaw = pausedOrReduced ? 0 : nextUniforms.uHeadYaw * 0.35;
        stageHandle.petAnchor.rotation.set(0, transform.rotY * 0.18 + lookYaw, 0);
      } else {
        stageHandle.petAnchor.position.set(0, transform.posY, 0);
        stageHandle.petAnchor.scale.set(
          transform.scaleX,
          transform.scaleY,
          transform.scaleZ,
        );
        const lookYaw = pausedOrReduced ? 0 : nextUniforms.uHeadYaw * 0.45;
        const lookPitch = pausedOrReduced
          ? 0
          : nextUniforms.uHeadPitch * 0.28 + nextUniforms.uDroop * 0.22;
        stageHandle.petAnchor.rotation.set(
          transform.rotX + lookPitch,
          transform.rotY + lookYaw,
          transform.rotZ,
        );
      }

      stageHandle.update(
        effectiveDelta,
        elapsed,
        moodRef.current,
        nextUniforms.uExcitement,
        pausedOrReduced,
        transform.posY,
      );

      controls.autoRotate = !pausedOrReduced && autoRotateRef.current;
      controls.update();
      renderer?.render(scene, camera);
    };

    const modalOpen = document.documentElement.dataset["3dModalOpen"] === "true";
    const loop = createSceneLoop(canvas, renderFrame, {
      static: isPausedRef.current,
      paused: modalOpen,
      maxFps: 60,
      continuousOnReducedMotion: true,
    });
    loopRef.current = loop;

    const onControlStart = () => {
      resetAnimRef.current = null;
    };
    const onControlChange = () => {
      loop.invalidate();
    };
    controls.addEventListener("start", onControlStart);
    controls.addEventListener("change", onControlChange);

    return () => {
      if (contextLostTimerRef.current !== null) {
        window.clearTimeout(contextLostTimerRef.current);
        contextLostTimerRef.current = null;
      }
      loopRef.current = null;
      loop.dispose();
      controls.removeEventListener("start", onControlStart);
      controls.removeEventListener("change", onControlChange);
      controls.dispose();
      controlsRef.current = null;
      cameraRef.current = null;
      resetAnimRef.current = null;

      rootObserver.disconnect();
      resizeObserver.disconnect();

      canvas.removeEventListener("pointerdown", handlePointerDown);
      canvas.removeEventListener("pointermove", handlePointerMove);
      canvas.removeEventListener("pointerup", handlePointerUp);
      canvas.removeEventListener("pointercancel", handlePointerLeave);
      canvas.removeEventListener("pointerleave", handlePointerLeave);
      canvas.removeEventListener("dblclick", handleDoubleClick);
      canvas.removeEventListener("webglcontextlost", handleContextLost);
      canvas.removeEventListener("webglcontextrestored", handleContextRestored);

      if (loadedRef.current) {
        stageHandle.petAnchor.remove(loadedRef.current.group);
        loadedRef.current.dispose();
        loadedRef.current = null;
      }
      prevModelKeyRef.current = null;
      stageHandle.dispose();
      stageRef.current = null;
      motionRef.current = null;
      uniformsRef.current = null;
      sceneRef.current = null;
      rendererRef.current = null;
      disposeScene(scene);

      renderer?.dispose();
      if (canvas.parentElement) {
        canvas.parentElement.removeChild(canvas);
      }
    };
  }, [isModelReadyForWebgl, recoveryKey]);

  useEffect(() => {
    if (!isModelReadyForWebgl) return;
    const stageHandle = stageRef.current;
    const uniforms = uniformsRef.current;
    const motion = motionRef.current;
    if (!stageHandle || !uniforms || !motion) return;

    const modelKey = `${species}-${stage}`;
    if (loadedRef.current && prevModelKeyRef.current === modelKey) {
      return;
    }

    const seq = ++loadSeqRef.current;
    const ac = new AbortController();
    setGlbLoadCount((c) => c + 1);
    setLoadStatus("loading");
    setLoadProgress(12);
    setLoadPhase("assets");

    const wasLoadedBefore = prevModelKeyRef.current !== null && prevModelKeyRef.current !== modelKey;
    const framing = getPet3DFramingSpec(species, stage);

    loadNormalizedPetModel({
      url: getPetModelPath(species, stage),
      targetHeight: framing.targetHeight,
      groundOffsetY: framing.groundOffsetY,
      facingYaw: framing.facingYaw,
      uniforms,
      signal: ac.signal,
      onProgress: (ratio) => {
        if (!ac.signal.aborted && seq === loadSeqRef.current) {
          setLoadProgress(Math.min(90, Math.max(12, Math.round(ratio * 100))));
          setLoadPhase("assets");
        }
      },
    })
      .then(async (nextModel) => {
        if (ac.signal.aborted || seq !== loadSeqRef.current) {
          nextModel.dispose();
          return;
        }
        if (loadedRef.current) {
          stageHandle.petAnchor.remove(loadedRef.current.group);
          loadedRef.current.dispose();
        }
        nextModel.group.scale.setScalar(getTierScaleMultiplier(tierRef.current));
        loadedRef.current = nextModel;
        stageHandle.petAnchor.add(nextModel.group);
        stageHandle.setFraming(framing.targetHeight, framing.contactShadowRadius);
        stageHandle.setAppearance(species, resolvedTier, readIsLightTheme());

        const cam = cameraRef.current;
        const ctrl = controlsRef.current;
        if (cam && ctrl) {
          resetAnimRef.current = null;
          cam.fov = framing.fov;
          cam.updateProjectionMatrix();
          cam.position.set(0, framing.cameraHeight, framing.cameraDistance);
          ctrl.target.set(0, framing.lookAtY, 0);
          ctrl.minDistance = framing.cameraDistance * 0.62;
          ctrl.maxDistance = framing.cameraDistance * 1.45;
          ctrl.update();
        }

        // Pre-compile WebGL shaders + warm up 1 hidden frame during 90% -> 100%
        setLoadPhase("shaders");
        setLoadProgress(93);
        const rdr = rendererRef.current;
        const scn = sceneRef.current;
        if (rdr && scn && cam) {
          try {
            if (typeof rdr.compileAsync === "function") {
              await rdr.compileAsync(nextModel.group, cam, scn);
            } else {
              rdr.compile(scn, cam);
            }
            if (!ac.signal.aborted && seq === loadSeqRef.current) {
              rdr.render(scn, cam);
            }
          } catch {
            // Non-fatal fallback if compileAsync is unsupported in software WebGL
          }
        }
        if (ac.signal.aborted || seq !== loadSeqRef.current) return;
        setLoadProgress(100);
        setLoadPhase("ready");
        setLoadStatus("ready");

        if (wasLoadedBefore) {
          motion.triggerEvolve();
          nextModel.playClip("evolve");
          stageHandle.spawnBurst(new Vector3(0, nextModel.height * 0.68, 0), "evolve");
          spatialAudio.playPetEvolveSound();
          showReaction("evolving");
        } else if (moodRef.current === "sleepy") {
          nextModel.playClip("sleep");
        }
        prevModelKeyRef.current = modelKey;
        loopRef.current?.invalidate();
      })
      .catch((err) => {
        if (ac.signal.aborted || (err as Error)?.name === "AbortError") return;
        setLoadStatus("fallback");
      });

    return () => {
      ac.abort();
    };
  }, [isModelReadyForWebgl, species, stage, recoveryKey]);

  // 4. Sync mood + 9-tier evolution props without reloading GLB
  useEffect(() => {
    motionRef.current?.setState({
      species,
      stage,
      mood,
      tierIndex: resolvedTier,
    });
    if (isModelReadyForWebgl && stageRef.current) {
      stageRef.current.setAppearance(species, resolvedTier, readIsLightTheme());
      if (loadedRef.current) {
        loadedRef.current.group.scale.setScalar(getTierScaleMultiplier(resolvedTier));
        if (mood === "sleepy" && prevMoodRef.current !== "sleepy") {
          loadedRef.current.playClip("sleep");
        } else if (mood !== "sleepy" && prevMoodRef.current === "sleepy") {
          loadedRef.current.playClip("idle");
        }
      }
      if (prevTierRef.current !== resolvedTier && loadedRef.current) {
        motionRef.current?.triggerEvolve();
        loadedRef.current.playClip("evolve");
        stageRef.current.spawnBurst(
          new Vector3(0, (loadedRef.current?.height ?? 1.6) * 0.72, 0),
          "evolve",
        );
        spatialAudio.playPetEvolveSound();
        showReaction("evolving");
      }
      loopRef.current?.invalidate();
    }
    prevMoodRef.current = mood;
    prevTierRef.current = resolvedTier;
  }, [isModelReadyForWebgl, species, stage, mood, resolvedTier]);

  // 5. Launch 3D parabolic food treat projectile on feed
  useEffect(() => {
    if (feedPulse <= prevFeedRef.current) {
      prevFeedRef.current = feedPulse;
      return;
    }
    prevFeedRef.current = feedPulse;

    if (isModelReadyForWebgl && stageRef.current && motionRef.current) {
      interactionPlayingRef.current = true;
      if (isPausedRef.current) {
        isPausedRef.current = false;
        setIsPaused(false);
        loopRef.current?.setStatic(false);
      }
      showReaction("fed");
      stageRef.current.launchFoodTreat(lastFedKind ?? "star_kibble", () => {
        interactionPlayingRef.current = true;
        motionRef.current?.triggerFeed();
        loadedRef.current?.playClip("eat");
        spatialAudio.playPetFeedSound();
        showReaction("eating");
        loopRef.current?.invalidate();
      });
      loopRef.current?.invalidate();
    }
  }, [feedPulse, lastFedKind, isModelReadyForWebgl]);

  // 6. Sync explicit WCAG 2.2.2 Pause/Play control
  useEffect(() => {
    loopRef.current?.setStatic(isPaused);
  }, [isPaused]);

  const handleTapPetButton = () => {
    const motion = motionRef.current;
    const stageHandle = stageRef.current;
    if (!motion || !stageHandle) return;
    interactionPlayingRef.current = true;
    if (isPausedRef.current) {
      isPausedRef.current = false;
      setIsPaused(false);
      loopRef.current?.setStatic(false);
    }
    const res = motion.triggerPet();
    loadedRef.current?.playClip("pet");
    const h = loadedRef.current?.height ?? 1.6;
    stageHandle.spawnBurst(
      new Vector3(0, h * 0.72, 0.05),
      res.action === "happy_spin" ? "sparkle" : "heart",
    );
    spatialAudio.playPetPurrSound(species);
    setInteractionCount((c) => c + 1);
    showReaction(res.action);
    loopRef.current?.invalidate();
  };

  const handlePlayTrickButton = () => {
    const motion = motionRef.current;
    const stageHandle = stageRef.current;
    if (!motion || !stageHandle) return;
    interactionPlayingRef.current = true;
    if (isPausedRef.current) {
      isPausedRef.current = false;
      setIsPaused(false);
      loopRef.current?.setStatic(false);
    }
    const trick = motion.triggerPlayTrick();
    loadedRef.current?.playClip("play");
    const h = loadedRef.current?.height ?? 1.6;
    stageHandle.spawnBurst(new Vector3(0, h * 0.76, 0.05), "sparkle");
    spatialAudio.playPetEvolveSound();
    setInteractionCount((c) => c + 1);
    showReaction(trick);
    loopRef.current?.invalidate();
  };

  const handleToggleSpin = () => {
    setAutoRotate((prev) => {
      const next = !prev;
      autoRotateRef.current = next;
      if (next) {
        interactionPlayingRef.current = true;
        if (isPausedRef.current) {
          isPausedRef.current = false;
          setIsPaused(false);
          loopRef.current?.setStatic(false);
        }
      }
      loopRef.current?.invalidate();
      return next;
    });
  };

  const handleResetCamera = () => {
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    if (cam && ctrl) {
      interactionPlayingRef.current = true;
      if (isPausedRef.current) {
        isPausedRef.current = false;
        setIsPaused(false);
        loopRef.current?.setStatic(false);
      }
      const framing = getPet3DFramingSpec(speciesRef.current, stagePropRef.current);
      resetAnimRef.current = {
        elapsed: 0,
        duration: 0.45,
        startPos: cam.position.clone(),
        startTarget: ctrl.target.clone(),
        endPos: new Vector3(0, framing.cameraHeight, framing.cameraDistance),
        endTarget: new Vector3(0, framing.lookAtY, 0),
      };
      loopRef.current?.invalidate();
    }
  };

  const handleTogglePause = () => {
    setIsPaused((prev) => !prev);
  };

  const showFallback2D = !isModelReadyForWebgl || loadStatus === "fallback";
  const renderEngine =
    isModelReadyForWebgl && loadStatus !== "fallback" ? "webgl2-glb" : "fallback-2d";

  return (
    <div
      className={`pet-3d-viewport pet-3d-stage-shell is-mood-${mood}`}
      data-testid="pet-3d-viewport"
      data-render-engine={renderEngine}
      data-model-status={loadStatus}
      data-glb-load-count={glbLoadCount}
      data-interaction-count={interactionCount}
      data-auto-rotate={String(autoRotate)}
      data-paused={String(isPaused)}
      data-species={species}
      data-stage={stage}
      data-mood={mood}
      data-tier={resolvedTier}
      role="region"
      aria-label={ariaLabel}
    >
      {reaction && (
        <div key={reaction.key} className="pet-3d-reaction-slot">
          <ActionReactionBadge action={reaction.kind} locale={locale} />
        </div>
      )}

      {showFallback2D && availability !== null && (
        <div className="pet-3d-fallback-wrap">
          <Pet2DStage
            species={species}
            stage={stage}
            mood={mood}
            evolutionTier={resolvedTier}
            size={276}
            animatePulse={feedPulse > 0}
            interactive
          />
        </div>
      )}

      {!showFallback2D && (
        <div
          ref={canvasWrapRef}
          className={`pet-3d-canvas-wrap ${loadStatus === "loading" ? "is-loading" : "is-ready"}`}
          data-species={species}
        >
          {loadStatus === "loading" && (
            <BootLoadingOverlay
              variant="stage"
              progress={loadProgress}
              phase={loadPhase}
              locale={locale}
            />
          )}
        </div>
      )}

      {isModelReadyForWebgl && loadStatus !== "fallback" && (
        <div className="pet-3d-controls-bar" role="toolbar" aria-label={ariaLabel}>
          <button
            type="button"
            className="pet-3d-action-btn"
            onClick={handleTapPetButton}
            aria-label={copy.pet}
            title={copy.pet}
            data-testid="pet-3d-action-pet"
          >
            <Heart size={18} weight="duotone" aria-hidden="true" />
          </button>
          <button
            type="button"
            className="pet-3d-action-btn"
            onClick={handlePlayTrickButton}
            aria-label={copy.play}
            title={copy.play}
            data-testid="pet-3d-action-play"
          >
            <Sparkle size={18} weight="duotone" aria-hidden="true" />
          </button>
          <button
            type="button"
            className={`pet-3d-action-btn ${autoRotate ? "is-active" : ""}`}
            aria-pressed={autoRotate}
            onClick={handleToggleSpin}
            aria-label={copy.spin}
            title={copy.spin}
            data-testid="pet-3d-action-spin"
          >
            <ArrowsClockwise size={18} weight="bold" aria-hidden="true" />
          </button>
          <button
            type="button"
            className="pet-3d-action-btn"
            onClick={handleResetCamera}
            aria-label={copy.reset}
            title={copy.reset}
            data-testid="pet-3d-action-reset"
          >
            <ArrowCounterClockwise size={18} weight="bold" aria-hidden="true" />
          </button>
          <button
            type="button"
            className={`pet-3d-action-btn ${isPaused ? "is-active" : ""}`}
            aria-pressed={isPaused}
            onClick={handleTogglePause}
            aria-label={isPaused ? copy.resume : copy.pause}
            title={isPaused ? copy.resume : copy.pause}
            data-testid="pet-3d-action-pause"
          >
            {isPaused ? (
              <Play size={18} weight="fill" aria-hidden="true" />
            ) : (
              <Pause size={18} weight="fill" aria-hidden="true" />
            )}
          </button>
        </div>
      )}

      {availability !== null && (
        <span className="pet-orbit-hint" aria-hidden="true">
          {isModelReadyForWebgl && loadStatus !== "fallback"
            ? locale === "vi"
              ? "Kéo xoay 360° · Chạm vuốt ve · Nháy đúp chơi đùa"
              : locale === "zh"
                ? "拖动 360° 旋转 · 点击轻抚 · 双击互动"
                : "Drag to orbit 360° · Tap to pet · Double-click to play"
            : locale === "vi"
              ? "Chạm để vuốt ve"
              : locale === "zh"
                ? "点击轻抚互动"
                : "Tap to pet"}
        </span>
      )}
    </div>
  );
}
