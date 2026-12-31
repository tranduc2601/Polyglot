import React, { useEffect, useRef, useState } from "react";
import {
  ACESFilmicToneMapping,
  AmbientLight,
  BufferAttribute,
  BufferGeometry,
  Color,
  PerspectiveCamera,
  Points,
  Raycaster,
  Scene,
  Vector2,
  WebGLRenderer,
} from "three";
import { createSceneLoop } from "./scene-loop.js";
import { disposeScene } from "./dispose-scene.js";
import { detectWebGLSupport } from "./presentation.js";
import { createStarTexture, createStarMaterial, STAR_COLORS } from "./scene-particles.js";
import { reportLoadingProgress, resetLoadingProgress } from "./loading-progress.js";
import {
  createCinematicEarth,
  type CinematicAuthMode,
  type CinematicEarthVariant,
  type EarthBeaconCountry,
} from "./cinematic-earth.js";

export type CinematicSceneVariant = CinematicEarthVariant;
export type { CinematicAuthMode, EarthBeaconCountry };

export interface CinematicCameraFraming {
  baseX: number;
  baseY: number;
  baseZ: number;
  lookAtX: number;
  lookAtY: number;
  parallaxX: number;
  parallaxY: number;
}

export interface CinematicEarthController {
  focusCountry: (code: EarthBeaconCountry) => void;
  addDeltaRotation: (dx: number, dy: number) => void;
  adjustZoom: (delta: number) => void;
  pickBeaconAt: (clientX: number, clientY: number) => EarthBeaconCountry | null;
  setHoveredBeacon: (code: EarthBeaconCountry | null) => void;
  setAutoRotate: (enabled: boolean) => void;
}

export interface HoveredBeaconOverlay {
  code: EarthBeaconCountry;
  x: number;
  y: number;
}

export function getCinematicCameraFraming(
  variant: CinematicSceneVariant,
): CinematicCameraFraming {
  if (variant === "auth") {
    return {
      baseX: -0.35,
      baseY: 0.1,
      baseZ: 21.8,
      lookAtX: 1.15,
      lookAtY: -0.15,
      parallaxX: 0.75,
      parallaxY: 0.45,
    };
  }
  if (variant === "spatial-home") {
    return {
      baseX: 0,
      baseY: 0,
      baseZ: 18.2,
      lookAtX: 0,
      lookAtY: 0,
      parallaxX: 0.3,
      parallaxY: 0.2,
    };
  }
  return {
    baseX: 0,
    baseY: 0,
    baseZ: 24,
    lookAtX: 0,
    lookAtY: 0,
    parallaxX: 1.5,
    parallaxY: 1.0,
  };
}

let earthInstanceCounter = 0;

const SCROLL_THROTTLE_IDLE_MS = 150;

function resolveTargetMaxFps(
  variant: CinematicSceneVariant,
  isMobile: boolean,
  isScrolling = false,
): number {
  const isHeroVariant = variant === "auth" || variant === "spatial-home";
  if (!isHeroVariant && isScrolling) {
    return isMobile ? 24 : 30;
  }
  return 60;
}

interface CinematicSceneProps {
  variant?: CinematicSceneVariant;
  interactive?: boolean;
  staticMode?: boolean;
  hidden?: boolean;
  focusCountry?: EarthBeaconCountry;
  authMode?: CinematicAuthMode;
  authInputFocused?: boolean;
  controllerRef?: React.MutableRefObject<CinematicEarthController | null>;
  onBeaconHover?: (info: HoveredBeaconOverlay | null) => void;
}

export function CinematicScene({
  variant = "home",
  interactive = true,
  staticMode = false,
  hidden = false,
  focusCountry = "en",
  authMode = "",
  authInputFocused = false,
  controllerRef,
  onBeaconHover,
}: CinematicSceneProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [contextLost, setContextLost] = useState(false);
  const [supported, setSupported] = useState(true);
  const [recoveryKey, setRecoveryKey] = useState(0);
  const interactiveRef = useRef(interactive);
  const staticModeRef = useRef(staticMode);
  const variantRef = useRef<CinematicSceneVariant>(variant);
  const focusCountryRef = useRef<EarthBeaconCountry>(focusCountry);
  const authModeRef = useRef<CinematicAuthMode>(authMode);
  const authInputFocusedRef = useRef<boolean>(authInputFocused);
  const onBeaconHoverRef = useRef(onBeaconHover);
  const hoveredBeaconRef = useRef<EarthBeaconCountry | null>(null);
  const lastHoverSentRef = useRef<HoveredBeaconOverlay | null>(null);
  const zoomOffsetRef = useRef(0);
  const earthRef = useRef<ReturnType<typeof createCinematicEarth> | null>(null);
  const loopRef = useRef<ReturnType<typeof createSceneLoop> | null>(null);
  const isMobileRef = useRef(false);
  const isScrollingRef = useRef(false);

  onBeaconHoverRef.current = onBeaconHover;

  useEffect(() => {
    const prevVariant = variantRef.current;
    interactiveRef.current = interactive;
    staticModeRef.current = staticMode;
    variantRef.current = variant;
    if (prevVariant !== variant) {
      zoomOffsetRef.current = 0;
      hoveredBeaconRef.current = null;
      earthRef.current?.setHoveredBeacon(null);
      onBeaconHoverRef.current?.(null);
    }
    earthRef.current?.setVariant(variant);
    loopRef.current?.setStatic(staticMode);
    loopRef.current?.setMaxFps(
      resolveTargetMaxFps(variant, isMobileRef.current, isScrollingRef.current),
    );
    loopRef.current?.invalidate();
  }, [interactive, staticMode, variant]);

  useEffect(() => {
    focusCountryRef.current = focusCountry;
    zoomOffsetRef.current = 0;
    earthRef.current?.setFocusCountry(focusCountry, false);
    loopRef.current?.invalidate();
  }, [focusCountry]);

  useEffect(() => {
    authModeRef.current = authMode;
    earthRef.current?.setAuthMode(authMode);
    loopRef.current?.invalidate();
  }, [authMode]);

  useEffect(() => {
    authInputFocusedRef.current = authInputFocused;
    earthRef.current?.setAuthInputFocused(authInputFocused);
    loopRef.current?.invalidate();
  }, [authInputFocused]);

  useEffect(() => {
    if (!detectWebGLSupport()) {
      setSupported(false);
      return;
    }

    const container = containerRef.current;
    if (!container) return;

    let cancelled = false;
    let mountRaf: number | null = null;
    let mountTimer: number | null = null;
    let cleanupScene: (() => void) | null = null;
    const yieldSlice = () =>
      new Promise<void>((resolve) => {
        mountTimer = window.setTimeout(() => {
          mountTimer = null;
          resolve();
        }, 0);
      });

    const mountWebGLScene = async () => {
      if (cancelled || !containerRef.current) return;
      const host = containerRef.current;
      const scene = new Scene();

      const width = host.clientWidth || window.innerWidth;
      const height = host.clientHeight || window.innerHeight;
      const isMobile = Math.min(width, height) <= 820;
      isMobileRef.current = isMobile;

      const initialCameraFraming = getCinematicCameraFraming(variantRef.current);
      const camera = new PerspectiveCamera(50, width / height, 0.1, 1000);
      camera.position.set(
        initialCameraFraming.baseX,
        initialCameraFraming.baseY,
        initialCameraFraming.baseZ,
      );

      const dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.0 : 1.5);
      let renderer: WebGLRenderer | null = null;
      try {
        renderer = new WebGLRenderer({
          alpha: true,
          antialias: !isMobile && dpr < 1.5,
          powerPreference: "high-performance",
        });
        renderer.setPixelRatio(dpr);
        renderer.setSize(width, height);
        renderer.toneMapping = ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.18;
        host.appendChild(renderer.domElement);
      } catch {
        renderer?.dispose();
        setSupported(false);
        return;
      }

      earthInstanceCounter += 1;
      const instanceId = `earth-${earthInstanceCounter}`;
      const domElement = renderer.domElement;
      domElement.setAttribute("aria-hidden", "true");
      domElement.dataset.earthInstanceId = instanceId;
      domElement.style.width = "100%";
      domElement.style.height = "100%";
      domElement.style.position = "fixed";
      domElement.style.top = "0";
      domElement.style.left = "0";
      domElement.style.pointerEvents = "none";
      domElement.style.zIndex = "0";
      domElement.style.contain = "strict";
      domElement.style.transform = "translateZ(0)";
      domElement.style.opacity = "0";
      domElement.style.transition = "opacity 220ms ease-out";

      cleanupScene = () => {
        renderer?.dispose();
        if (domElement.parentElement) {
          domElement.parentElement.removeChild(domElement);
        }
      };

      await yieldSlice();
      if (cancelled) return;

      const ambientLight = new AmbientLight(0xffffff, 1.05);
      scene.add(ambientLight);
      const starTexture = createStarTexture();

      const starCount = isMobile ? 360 : 1200;
      const starGeometry = new BufferGeometry();
      const starPositions = new Float32Array(starCount * 3);
      const starColors = new Float32Array(starCount * 3);
      const colorPalette = STAR_COLORS.map((color) => new Color(color));

      for (let i = 0; i < starCount; i++) {
        const i3 = i * 3;
        const radius = 30 + Math.random() * 80;
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(Math.random() * 2 - 1);

        starPositions[i3] = radius * Math.sin(phi) * Math.cos(theta);
        starPositions[i3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
        starPositions[i3 + 2] = radius * Math.cos(phi);

        const color = colorPalette[Math.floor(Math.random() * colorPalette.length)]!;
        starColors[i3] = color.r;
        starColors[i3 + 1] = color.g;
        starColors[i3 + 2] = color.b;
      }

      starGeometry.setAttribute("position", new BufferAttribute(starPositions, 3));
      starGeometry.setAttribute("color", new BufferAttribute(starColors, 3));
      const starMaterial = createStarMaterial(starTexture, 1.5);
      const starField = new Points(starGeometry, starMaterial);
      scene.add(starField);

      const dustCount = isMobile ? 48 : 160;
      const dustGeometry = new BufferGeometry();
      const dustPositions = new Float32Array(dustCount * 3);
      const dustColors = new Float32Array(dustCount * 3);

      const dustColorA = new Color(0xf8fafc);
      const dustColorB = new Color(0xbae6fd);
      const dustColorC = new Color(0xfde68a);

      for (let i = 0; i < dustCount; i++) {
        const i3 = i * 3;
        dustPositions[i3] = (Math.random() - 0.5) * 50;
        dustPositions[i3 + 1] = (Math.random() - 0.5) * 35;
        dustPositions[i3 + 2] = (Math.random() - 0.5) * 20 - 5;

        const mixFactor = Math.random();
        const col =
          mixFactor < 0.5
            ? dustColorA.clone().lerp(dustColorB, mixFactor * 2)
            : dustColorB.clone().lerp(dustColorC, (mixFactor - 0.5) * 2);

        dustColors[i3] = col.r;
        dustColors[i3 + 1] = col.g;
        dustColors[i3 + 2] = col.b;
      }

      dustGeometry.setAttribute("position", new BufferAttribute(dustPositions, 3));
      dustGeometry.setAttribute("color", new BufferAttribute(dustColors, 3));
      const dustMaterial = createStarMaterial(starTexture, 1, 0.3);
      const dustParticles = new Points(dustGeometry, dustMaterial);
      scene.add(dustParticles);

      cleanupScene = () => {
        disposeScene(scene, [starTexture]);
        renderer?.dispose();
        if (domElement.parentElement) {
          domElement.parentElement.removeChild(domElement);
        }
      };

      await yieldSlice();
      if (cancelled) return;

      let disposed = false;
      let warmupStarted = false;
      let warmupTimer: number | null = null;
      resetLoadingProgress("world3d");

      const runShaderWarmup = () => {
        if (disposed || warmupStarted || !renderer) return;
        warmupStarted = true;
        if (warmupTimer !== null) {
          window.clearTimeout(warmupTimer);
          warmupTimer = null;
        }
        reportLoadingProgress("world3d", 0.94, "shaders", true);
        const finishWarmup = () => {
          if (disposed) return;
          reportLoadingProgress("world3d", 1, "ready", false);
          loopRef.current?.invalidate();
        };
        if (typeof renderer.compileAsync === "function") {
          void renderer.compileAsync(scene, camera).then(
            () => {
              finishWarmup();
            },
            () => {
              finishWarmup();
            },
          );
        } else {
          finishWarmup();
        }
      };

      const earth = createCinematicEarth(scene, () => loopRef.current?.invalidate(), {
        onAssetsReady: runShaderWarmup,
        mobile: isMobile,
      });
      warmupTimer = window.setTimeout(runShaderWarmup, 4500);
      earthRef.current = earth;
      earth.setFocusCountry(focusCountryRef.current, false);
      earth.resize(width / height, variantRef.current);
      earth.setAuthMode(authModeRef.current);
      earth.setAuthInputFocused(authInputFocusedRef.current);

      const raycaster = new Raycaster();
      const pointerNdc = new Vector2();

      if (controllerRef) {
        controllerRef.current = {
          focusCountry(code) {
            focusCountryRef.current = code;
            zoomOffsetRef.current = 0;
            earth.setFocusCountry(code, false);
            loop.invalidate();
          },
          addDeltaRotation(dx, dy) {
            earth.addDeltaRotation(dx, dy);
            loop.invalidate();
          },
          adjustZoom(delta) {
            zoomOffsetRef.current = Math.max(-2.2, Math.min(4.6, zoomOffsetRef.current + delta));
            loop.invalidate();
          },
          pickBeaconAt(clientX, clientY) {
            const rect = domElement.getBoundingClientRect();
            if (!rect.width || !rect.height) return null;
            pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
            pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
            raycaster.setFromCamera(pointerNdc, camera);
            return earth.pickBeacon(raycaster, camera);
          },
          setHoveredBeacon(code) {
            hoveredBeaconRef.current = code;
            earth.setHoveredBeacon(code);
            if (!code) {
              lastHoverSentRef.current = null;
              onBeaconHoverRef.current?.(null);
            }
            loop.invalidate();
          },
          setAutoRotate(enabled) {
            earth.setAutoRotate(enabled);
            loop.invalidate();
          },
        };
      }

      let mouseX = 0;
      let mouseY = 0;
      let targetMouseX = 0;
      let targetMouseY = 0;

      const handlePointerMove = (e: MouseEvent) => {
        if (!interactiveRef.current) return;
        targetMouseX = (e.clientX / window.innerWidth) * 2 - 1;
        targetMouseY = (e.clientY / window.innerHeight) * 2 - 1;
      };

      window.addEventListener("mousemove", handlePointerMove, { passive: true });

      let viewWidth = width;
      let viewHeight = height;

      const resizeObserver = new ResizeObserver((entries) => {
        for (const entry of entries) {
          const w = entry.contentRect.width || window.innerWidth;
          const h = entry.contentRect.height || window.innerHeight;
          viewWidth = w;
          viewHeight = h;
          isMobileRef.current = Math.min(w, h) <= 820;
          camera.clearViewOffset();
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
          earth.resize(w / h, variantRef.current);
          renderer?.setSize(w, h);
          loop.setMaxFps(
            resolveTargetMaxFps(variantRef.current, isMobileRef.current, isScrollingRef.current),
          );
          loop.invalidate();
        }
      });
      resizeObserver.observe(host);

      const handleContextLost = (event: Event) => {
        event.preventDefault();
        loop.setPaused(true);
        setContextLost(true);
      };

      const handleContextRestored = () => {
        setContextLost(false);
        setRecoveryKey((k) => k + 1);
      };

      domElement.addEventListener("webglcontextlost", handleContextLost, false);
      domElement.addEventListener("webglcontextrestored", handleContextRestored, false);

      let elapsed = 0;
      let frameCount = 0;
      let currentLookX = initialCameraFraming.lookAtX;
      let currentLookY = initialCameraFraming.lookAtY;

      const animate = (reducedMotion: boolean, delta: number) => {
        if (!staticModeRef.current) {
          elapsed += Math.min(delta, 0.1) * (reducedMotion ? 0.38 : 1);
        }
        const currentElapsed = staticModeRef.current ? 0 : elapsed;
        if (reducedMotion) {
          mouseX = 0;
          mouseY = 0;
        } else {
          const damping = 1 - Math.exp(-3 * delta);
          mouseX += (targetMouseX - mouseX) * damping;
          mouseY += (targetMouseY - mouseY) * damping;
        }

        starField.rotation.y = currentElapsed * 0.024;
        starField.rotation.x = mouseY * 0.08;

        dustParticles.rotation.y = -currentElapsed * 0.042;
        dustParticles.rotation.z = currentElapsed * 0.016;
        dustParticles.position.y = Math.sin(currentElapsed * 0.6) * 0.45;
        earth.update(currentElapsed, delta, reducedMotion);

        const camTarget = getCinematicCameraFraming(variantRef.current);
        const camLerp = reducedMotion ? 1 : 1 - Math.exp(-4.2 * delta);
        const nextX = camTarget.baseX + mouseX * camTarget.parallaxX;
        const nextY = camTarget.baseY - mouseY * camTarget.parallaxY;
        const targetZ =
          variantRef.current === "spatial-home"
            ? camTarget.baseZ + zoomOffsetRef.current
            : camTarget.baseZ;
        camera.position.x += (nextX - camera.position.x) * camLerp;
        camera.position.y += (nextY - camera.position.y) * camLerp;
        camera.position.z += (targetZ - camera.position.z) * camLerp;
        currentLookX += (camTarget.lookAtX - currentLookX) * camLerp;
        currentLookY += (camTarget.lookAtY - currentLookY) * camLerp;
        camera.lookAt(currentLookX, currentLookY, 0);

        frameCount += 1;
        if (frameCount === 1) {
          domElement.style.opacity = "1";
        }
        domElement.dataset.earthRotationY = earth.getRotationY().toFixed(5);
        domElement.dataset.earthFrameCount = String(frameCount);
        domElement.dataset.earthVariant = variantRef.current;
        domElement.dataset.earthCamZ = camera.position.z.toFixed(3);
        domElement.dataset.earthFocusCountry = earth.getFocusCountry();
        domElement.dataset.earthAutoRotate = earth.isAutoRotating() ? "true" : "false";
        domElement.dataset.earthBeaconCount = String(earth.getBeaconCount());
        domElement.dataset.earthFlagMeshCount = "0";
        domElement.dataset.earthAuthMode = earth.getAuthMode();
        domElement.dataset.earthInputFocused = earth.isAuthInputFocused() ? "true" : "false";
        domElement.dataset.earthTiltX = earth.getTiltX().toFixed(4);
        domElement.dataset.earthTargetFps = String(
          resolveTargetMaxFps(variantRef.current, isMobileRef.current, isScrollingRef.current),
        );

        renderer?.render(scene, camera);

        const hoveredCode = hoveredBeaconRef.current;
        if (hoveredCode && variantRef.current === "spatial-home" && onBeaconHoverRef.current) {
          const projected = earth.projectBeacon(hoveredCode, camera, viewWidth, viewHeight);
          const prev = lastHoverSentRef.current;
          if (
            projected &&
            (!prev ||
              prev.code !== projected.code ||
              Math.abs(prev.x - projected.x) > 1 ||
              Math.abs(prev.y - projected.y) > 1)
          ) {
            lastHoverSentRef.current = projected;
            onBeaconHoverRef.current(projected);
          } else if (!projected && prev) {
            lastHoverSentRef.current = null;
            onBeaconHoverRef.current(null);
          }
        }
      };

      const loop = createSceneLoop(domElement, animate, {
        static: staticModeRef.current,
        paused: document.documentElement.dataset["3dModalOpen"] === "true",
        maxFps: resolveTargetMaxFps(variantRef.current, isMobile, false),
        continuousOnReducedMotion: true,
      });
      loopRef.current = loop;

      let scrollRestoreTimer: number | null = null;
      const syncScrollThrottle = () => {
        const isHeroVariant =
          variantRef.current === "auth" || variantRef.current === "spatial-home";
        if (isHeroVariant) return;
        if (!isScrollingRef.current) {
          isScrollingRef.current = true;
          loop.setMaxFps(resolveTargetMaxFps(variantRef.current, isMobileRef.current, true));
        }
        if (scrollRestoreTimer !== null) {
          window.clearTimeout(scrollRestoreTimer);
        }
        scrollRestoreTimer = window.setTimeout(() => {
          scrollRestoreTimer = null;
          if (!isScrollingRef.current) return;
          isScrollingRef.current = false;
          loop.setMaxFps(resolveTargetMaxFps(variantRef.current, isMobileRef.current, false));
          loop.invalidate();
        }, SCROLL_THROTTLE_IDLE_MS);
      };
      window.addEventListener("wheel", syncScrollThrottle, { passive: true });
      window.addEventListener("scroll", syncScrollThrottle, { passive: true });
      window.addEventListener("touchmove", syncScrollThrottle, { passive: true });

      const modalObserver = new MutationObserver(() => {
        loop.setPaused(document.documentElement.dataset["3dModalOpen"] === "true");
        loop.invalidate();
      });
      modalObserver.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["data-3d-modal-open", "data-theme"],
      });

      cleanupScene = () => {
        disposed = true;
        if (scrollRestoreTimer !== null) {
          window.clearTimeout(scrollRestoreTimer);
          scrollRestoreTimer = null;
        }
        isScrollingRef.current = false;
        window.removeEventListener("wheel", syncScrollThrottle);
        window.removeEventListener("scroll", syncScrollThrottle);
        window.removeEventListener("touchmove", syncScrollThrottle);
        if (warmupTimer !== null) {
          window.clearTimeout(warmupTimer);
          warmupTimer = null;
        }
        if (controllerRef) controllerRef.current = null;
        loopRef.current = null;
        modalObserver.disconnect();
        loop.dispose();
        window.removeEventListener("mousemove", handlePointerMove);
        resizeObserver.disconnect();

        domElement.removeEventListener("webglcontextlost", handleContextLost);
        domElement.removeEventListener("webglcontextrestored", handleContextRestored);

        earthRef.current = null;
        earth.dispose();
        disposeScene(scene, [starTexture, ...earth.textures]);

        if (renderer) {
          renderer.dispose();
          if (renderer.domElement.parentElement) {
            renderer.domElement.parentElement.removeChild(renderer.domElement);
          }
        }
      };
    };

    const scheduleMount = () => {
      mountRaf = window.requestAnimationFrame(() => {
        mountRaf = null;
        void mountWebGLScene();
      });
    };
    scheduleMount();

    return () => {
      cancelled = true;
      if (mountRaf !== null) window.cancelAnimationFrame(mountRaf);
      if (mountTimer !== null) window.clearTimeout(mountTimer);
      cleanupScene?.();
    };
  }, [recoveryKey]);

  if (!supported) {
    return null;
  }

  return (
    <div
      ref={containerRef}
      className={`cinematic-scene-container variant-${variant}`}
      data-static={staticMode || undefined}
      hidden={contextLost || undefined}
      aria-hidden="true"
      style={{
        position: "fixed",
        inset: 0,
        width: "100vw",
        height: "100vh",
        pointerEvents: "none",
        zIndex: 0,
        visibility: hidden ? "hidden" : "visible",
      }}
    />
  );
}
