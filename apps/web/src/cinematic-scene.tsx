import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { createSceneLoop } from "./scene-loop.js";
import { disposeScene } from "./dispose-scene.js";
import { detectWebGLSupport } from "./presentation.js";
import { createStarTexture, createStarMaterial, STAR_COLORS } from "./scene-particles.js";
import { createCinematicEarth } from "./cinematic-earth.js";

interface CinematicSceneProps {
  variant?: "home" | "catalog" | "course" | "general";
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

  useEffect(() => {
    if (!detectWebGLSupport()) {
      setSupported(false);
      return;
    }

    const container = containerRef.current;
    if (!container) return;

    // Respect user's reduced-motion preference

    // Setup Three.js scene
    const scene = new THREE.Scene();

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 1000);
    camera.position.z = 24;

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
      renderer.toneMappingExposure = 1.0;
      container.appendChild(renderer.domElement);
    } catch {
      renderer?.dispose();
      renderer?.forceContextLoss();
      setSupported(false);
      return;
    }

    const domElement = renderer.domElement;
    domElement.style.width = "100%";
    domElement.style.height = "100%";
    domElement.style.position = "fixed";
    domElement.style.top = "0";
    domElement.style.left = "0";
    domElement.style.pointerEvents = "none";
    domElement.style.zIndex = "0";

    // Ambient subtle lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.4);
    scene.add(ambientLight);
    const starTexture = createStarTexture();

    // Deep Cosmic Starfield (3,200 stars with depth and astronomical color variations)
    const starCount = 3200;
    const starGeometry = new THREE.BufferGeometry();
    const starPositions = new Float32Array(starCount * 3);
    const starColors = new Float32Array(starCount * 3);

    const colorPalette = STAR_COLORS.map((color) => new THREE.Color(color));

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
      new THREE.BufferAttribute(starPositions, 3),
    );
    starGeometry.setAttribute(
      "color",
      new THREE.BufferAttribute(starColors, 3),
    );
    const starMaterial = createStarMaterial(starTexture, 1.5);

    const starField = new THREE.Points(starGeometry, starMaterial);
    scene.add(starField);

    // Subtle Ethereal Cosmic Aurora Nebula Dust Particles
    const dustCount = 400;
    const dustGeometry = new THREE.BufferGeometry();
    const dustPositions = new Float32Array(dustCount * 3);
    const dustColors = new Float32Array(dustCount * 3);

    const dustColorA = new THREE.Color(0xf8fafc);
    const dustColorB = new THREE.Color(0xbae6fd);
    const dustColorC = new THREE.Color(0xfde68a);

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
      new THREE.BufferAttribute(dustPositions, 3),
    );
    dustGeometry.setAttribute(
      "color",
      new THREE.BufferAttribute(dustColors, 3),
    );

    const dustMaterial = createStarMaterial(starTexture, 1, 0.3);

    const dustParticles = new THREE.Points(dustGeometry, dustMaterial);
    scene.add(dustParticles);
    const earth = createCinematicEarth(scene, () => loop.invalidate());
    earth.resize(width / height);

    // Interactive pointer parallax
    let mouseX = 0;
    let mouseY = 0;
    let targetMouseX = 0;
    let targetMouseY = 0;

    const handlePointerMove = (e: MouseEvent) => {
      if (!interactive) return;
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
        earth.resize(w / h);
        renderer?.setSize(w, h);
        loop.invalidate();
      }
    });
    resizeObserver.observe(container);

    const handleContextLost = (event: Event) => {
      event.preventDefault();
      loop.dispose();
      setContextLost(true);
    };

    const handleContextRestored = () => {
      setContextLost(false);
    };

    domElement.addEventListener("webglcontextlost", handleContextLost, false);
    domElement.addEventListener("webglcontextrestored", handleContextRestored, false);

    // Animation Loop
    const clock = new THREE.Clock();

    const animate = (reducedMotion: boolean, delta: number) => {
      const elapsed = reducedMotion ? 0 : clock.getElapsedTime();
      if (reducedMotion) { mouseX = targetMouseX; mouseY = targetMouseY; }

      // Smooth pointer interpolation
      const damping = reducedMotion ? 1 : 1 - Math.exp(-3 * delta);
      mouseX += (targetMouseX - mouseX) * damping;
      mouseY += (targetMouseY - mouseY) * damping;

      // Gentle stellar rotation
      starField.rotation.y = elapsed * 0.008;
      starField.rotation.x = mouseY * 0.08;

      // Gentle cosmic dust flow
      dustParticles.rotation.y = elapsed * 0.012;
      dustParticles.rotation.z = elapsed * 0.005;
      earth.update(elapsed);

      // Camera parallax
      camera.position.x = mouseX * 1.5;
      camera.position.y = -mouseY * 1.0;
      camera.lookAt(0, 0, 0);

      renderer?.render(scene, camera);
    };



    const loop = createSceneLoop(domElement, animate, { static: staticMode });

    return () => {
      loop.dispose();
      window.removeEventListener("mousemove", handlePointerMove);
      resizeObserver.disconnect();

      domElement.removeEventListener("webglcontextlost", handleContextLost);
      domElement.removeEventListener("webglcontextrestored", handleContextRestored);

      earth.dispose();
      disposeScene(scene, [starTexture, ...earth.textures]);

      if (renderer) {
        renderer.dispose();
        renderer.forceContextLoss();
        if (renderer.domElement.parentElement) {
          renderer.domElement.parentElement.removeChild(renderer.domElement);
        }
      }
    };
  }, [variant, interactive, staticMode]);

  if (!supported || contextLost) {
    return null;
  }

  return (
    <div
      ref={containerRef}
      className={`cinematic-scene-container variant-${variant}`}
      data-static={staticMode || undefined}
      aria-hidden="true"
    />
  );
}
