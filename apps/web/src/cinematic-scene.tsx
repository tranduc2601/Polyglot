import React, { useEffect, useRef, useState } from "react";
import {
  ACESFilmicToneMapping,
  AmbientLight,
  BufferAttribute,
  BufferGeometry,
  Color,
  PerspectiveCamera,
  Points,
  Scene,
  WebGLRenderer,
} from "three";
import { createSceneLoop } from "./scene-loop.js";
import { disposeScene } from "./dispose-scene.js";
import { detectWebGLSupport } from "./presentation.js";
import { createStarTexture, createStarMaterial, STAR_COLORS } from "./scene-particles.js";
import { createCinematicEarth, type CinematicEarthVariant } from "./cinematic-earth.js";

export type CinematicSceneVariant = CinematicEarthVariant;

export interface CinematicCameraFraming {
  baseX: number;
  baseY: number;
  baseZ: number;
  lookAtX: number;
  lookAtY: number;
  parallaxX: number;
  parallaxY: number;
}

export function getCinematicCameraFraming(
  variant: CinematicSceneVariant,
): CinematicCameraFraming {
  if (variant === "auth") {
    return {
      baseX: -0.55,
      baseY: 0.15,
      baseZ: 17.6,
      lookAtX: 1.75,
      lookAtY: -0.2,
      parallaxX: 0.85,
      parallaxY: 0.55,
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

interface CinematicSceneProps {
  variant?: CinematicSceneVariant;
  interactive?: boolean;
  staticMode?: boolean;
}

export function CinematicScene({
  variant = "home",
  interactive = true,
  staticMode = false,
}: CinematicSceneProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [contextLost, setContextLost] = useState(false);
  const [supported, setSupported] = useState(true);
  const [recoveryKey, setRecoveryKey] = useState(0);
  const interactiveRef = useRef(interactive);
  const staticModeRef = useRef(staticMode);
  const variantRef = useRef<CinematicSceneVariant>(variant);
  const earthRef = useRef<ReturnType<typeof createCinematicEarth> | null>(null);
  const loopRef = useRef<ReturnType<typeof createSceneLoop> | null>(null);

  useEffect(() => {
    interactiveRef.current = interactive;
    staticModeRef.current = staticMode;
    variantRef.current = variant;
    earthRef.current?.setVariant(variant);
    loopRef.current?.setStatic(staticMode);
    loopRef.current?.invalidate();
  }, [interactive, staticMode, variant]);

  useEffect(() => {
    if (!detectWebGLSupport()) {
      setSupported(false);
      return;
    }

    const container = containerRef.current;
    if (!container) return;

    // Setup Three.js scene
    const scene = new Scene();

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const initialCameraFraming = getCinematicCameraFraming(variantRef.current);
    const camera = new PerspectiveCamera(50, width / height, 0.1, 1000);
    camera.position.set(
      initialCameraFraming.baseX,
      initialCameraFraming.baseY,
      initialCameraFraming.baseZ,
    );

    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    let renderer: WebGLRenderer | null = null;
    try {
      renderer = new WebGLRenderer({
        alpha: true,
        antialias: dpr < 1.5,
        powerPreference: "high-performance",
      });
      renderer.setPixelRatio(dpr);
      renderer.setSize(width, height);
      renderer.toneMapping = ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.18;
      container.appendChild(renderer.domElement);
    } catch {
      renderer?.dispose();
      setSupported(false);
      return;
    }

    const domElement = renderer.domElement;
    domElement.setAttribute("aria-hidden", "true");
    domElement.style.width = "100%";
    domElement.style.height = "100%";
    domElement.style.position = "fixed";
    domElement.style.top = "0";
    domElement.style.left = "0";
    domElement.style.pointerEvents = "none";
    domElement.style.zIndex = "0";

    // Balanced cosmic ambient illumination matching main Earth globe
    const ambientLight = new AmbientLight(0xffffff, 1.05);
    scene.add(ambientLight);
    const starTexture = createStarTexture();

    // Cosmic Starfield
    const starCount = 1200;
    const starGeometry = new BufferGeometry();
    const starPositions = new Float32Array(starCount * 3);
    const starColors = new Float32Array(starCount * 3);

    const colorPalette = STAR_COLORS.map((color) => new Color(color));

    for (let i = 0; i < starCount; i++) {
      const i3 = i * 3;
      // Spherical distribution around outer shell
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

    starGeometry.setAttribute(
      "position",
      new BufferAttribute(starPositions, 3),
    );
    starGeometry.setAttribute(
      "color",
      new BufferAttribute(starColors, 3),
    );
    const starMaterial = createStarMaterial(starTexture, 1.5);

    const starField = new Points(starGeometry, starMaterial);
    scene.add(starField);

    // Subtle Ethereal Cosmic Aurora Nebula Dust Particles
    const dustCount = 160;
    const dustGeometry = new BufferGeometry();
    const dustPositions = new Float32Array(dustCount * 3);
    const dustColors = new Float32Array(dustCount * 3);

    const dustColorA = new Color(0xf8fafc);
    const dustColorB = new Color(0xbae6fd);
    const dustColorC = new Color(0xfde68a);

    for (let i = 0; i < dustCount; i++) {
      const i3 = i * 3;
      const x = (Math.random() - 0.5) * 50;
      const y = (Math.random() - 0.5) * 35;
      const z = (Math.random() - 0.5) * 20 - 5;

      dustPositions[i3] = x;
      dustPositions[i3 + 1] = y;
      dustPositions[i3 + 2] = z;


      const mixFactor = Math.random();
      const col = mixFactor < 0.5
        ? dustColorA.clone().lerp(dustColorB, mixFactor * 2)
        : dustColorB.clone().lerp(dustColorC, (mixFactor - 0.5) * 2);

      dustColors[i3] = col.r;
      dustColors[i3 + 1] = col.g;
      dustColors[i3 + 2] = col.b;
    }

    dustGeometry.setAttribute(
      "position",
      new BufferAttribute(dustPositions, 3),
    );
    dustGeometry.setAttribute(
      "color",
      new BufferAttribute(dustColors, 3),
    );

    const dustMaterial = createStarMaterial(starTexture, 1, 0.3);

    const dustParticles = new Points(dustGeometry, dustMaterial);
    scene.add(dustParticles);
    const earth = createCinematicEarth(scene, () => loop.invalidate());
    earthRef.current = earth;
    earth.resize(width / height, variantRef.current);

    // Interactive pointer parallax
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

    // Handle Resize
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = entry.contentRect.width || window.innerWidth;
        const h = entry.contentRect.height || window.innerHeight;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        earth.resize(w / h, variantRef.current);
        renderer?.setSize(w, h);
        loop.invalidate();
      }
    });
    resizeObserver.observe(container);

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

    // Animation Loop
    let elapsed = 0;

    const animate = (reducedMotion: boolean, delta: number) => {
      if (!reducedMotion) {
        elapsed += Math.min(delta, 0.1);
      }
      const currentElapsed = reducedMotion ? 0 : elapsed;
      if (reducedMotion) { mouseX = targetMouseX; mouseY = targetMouseY; }

      // Smooth pointer interpolation
      const damping = reducedMotion ? 1 : 1 - Math.exp(-3 * delta);
      mouseX += (targetMouseX - mouseX) * damping;
      mouseY += (targetMouseY - mouseY) * damping;

      // Gentle stellar rotation
      starField.rotation.y = currentElapsed * 0.024;
      starField.rotation.x = mouseY * 0.08;

      // Gentle cosmic dust flow
      dustParticles.rotation.y = -currentElapsed * 0.042;
      dustParticles.rotation.z = currentElapsed * 0.016;
      dustParticles.position.y = Math.sin(currentElapsed * 0.6) * 0.45;
      earth.update(currentElapsed);

      const camTarget = getCinematicCameraFraming(variantRef.current);
      const camLerp = reducedMotion ? 1 : 1 - Math.exp(-4.2 * delta);
      const nextX = camTarget.baseX + mouseX * camTarget.parallaxX;
      const nextY = camTarget.baseY - mouseY * camTarget.parallaxY;
      camera.position.x += (nextX - camera.position.x) * camLerp;
      camera.position.y += (nextY - camera.position.y) * camLerp;
      camera.position.z += (camTarget.baseZ - camera.position.z) * camLerp;
      camera.lookAt(camTarget.lookAtX, camTarget.lookAtY, 0);

      renderer?.render(scene, camera);
    };

    const loop = createSceneLoop(domElement, animate, {
      static: staticModeRef.current,
      paused: document.documentElement.dataset["3dModalOpen"] === "true",
    });
    loopRef.current = loop;

    const modalObserver = new MutationObserver(() => {
      loop.setPaused(document.documentElement.dataset["3dModalOpen"] === "true");
      loop.invalidate();
    });
    modalObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-3d-modal-open", "data-theme"],
    });

    return () => {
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
    />
  );
}
