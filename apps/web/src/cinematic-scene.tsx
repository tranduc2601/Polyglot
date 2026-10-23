import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { detectWebGLSupport } from "./presentation.js";

interface CinematicSceneProps {
  variant?: "home" | "catalog" | "course" | "general";
  interactive?: boolean;
}

export function CinematicScene({
  variant = "home",
  interactive = true,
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
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    // Setup Three.js scene
    const scene = new THREE.Scene();

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 1000);
    camera.position.z = 18;

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: "high-performance",
      });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      renderer.setSize(width, height);
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.1;
      container.appendChild(renderer.domElement);
    } catch {
      setSupported(false);
      return;
    }

    const domElement = renderer.domElement;
    domElement.style.width = "100%";
    domElement.style.height = "100%";
    domElement.style.position = "absolute";
    domElement.style.top = "0";
    domElement.style.left = "0";
    domElement.style.pointerEvents = "none";

    // Lighting setup (Studio / Blender aesthetic lighting)
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0x60a5fa, 1.8);
    keyLight.position.set(10, 15, 12);
    scene.add(keyLight);

    const rimLight = new THREE.PointLight(0x34d399, 2.5, 50);
    rimLight.position.set(-12, -8, 8);
    scene.add(rimLight);

    const accentLight = new THREE.PointLight(0xf59e0b, 1.5, 40);
    accentLight.position.set(8, -10, -5);
    scene.add(accentLight);

    // Root Group
    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    // Central Polyglot Core (Geometric Language Core)
    const coreGeometry = new THREE.IcosahedronGeometry(2.4, 1);
    const coreMaterial = new THREE.MeshPhysicalMaterial({
      color: 0x1e293b,
      emissive: 0x0f172a,
      roughness: 0.15,
      metalness: 0.85,
      clearcoat: 1.0,
      clearcoatRoughness: 0.1,
      wireframe: false,
    });
    const coreMesh = new THREE.Mesh(coreGeometry, coreMaterial);
    rootGroup.add(coreMesh);

    // Outer Wireframe Cage (Precision 3D structure)
    const cageGeometry = new THREE.IcosahedronGeometry(2.8, 2);
    const cageMaterial = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      wireframe: true,
      transparent: true,
      opacity: 0.25,
    });
    const cageMesh = new THREE.Mesh(cageGeometry, cageMaterial);
    rootGroup.add(cageMesh);

    // Orbital Language Rings
    const ringGroup = new THREE.Group();
    rootGroup.add(ringGroup);

    const ringRadii = [3.8, 4.8, 5.8];
    const ringColors = [0x38bdf8, 0x34d399, 0xf59e0b];
    const ringMeshes: THREE.Line[] = [];

    ringRadii.forEach((radius, idx) => {
      const ringGeo = new THREE.BufferGeometry();
      const points: THREE.Vector3[] = [];
      const segments = 64;
      for (let i = 0; i <= segments; i++) {
        const theta = (i / segments) * Math.PI * 2;
        points.push(new THREE.Vector3(Math.cos(theta) * radius, 0, Math.sin(theta) * radius));
      }
      ringGeo.setFromPoints(points);
      const ringMat = new THREE.LineBasicMaterial({
        color: ringColors[idx],
        transparent: true,
        opacity: 0.35 - idx * 0.08,
      });
      const ringMesh = new THREE.Line(ringGeo, ringMat);
      ringMesh.rotation.x = (idx * Math.PI) / 4 + 0.3;
      ringMesh.rotation.y = (idx * Math.PI) / 6;
      ringGroup.add(ringMesh);
      ringMeshes.push(ringMesh);
    });

    // Language Glyph Texture Generation (Canvas-based crisp glyph textures)
    const glyphs = [
      // Tiếng Việt
      { char: "Á", sub: "vi" },
      { char: "Tiếng", sub: "vi" },
      { char: "Học", sub: "vi" },
      { char: "Trí", sub: "vi" },
      // English
      { char: "A", sub: "en" },
      { char: "Word", sub: "en" },
      { char: "Voice", sub: "en" },
      { char: "Flow", sub: "en" },
      // Chinese
      { char: "学", sub: "zh" },
      { char: "言", sub: "zh" },
      { char: "语", sub: "zh" },
      { char: "智", sub: "zh" },
    ];

    const glyphNodes: {
      mesh: THREE.Mesh;
      basePos: THREE.Vector3;
      speed: number;
      orbitRadius: number;
      orbitAngle: number;
      verticalPhase: number;
    }[] = [];

    glyphs.forEach((item, index) => {
      // Render text on high-res canvas
      const canvas = document.createElement("canvas");
      canvas.width = 256;
      canvas.height = 256;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.clearRect(0, 0, 256, 256);

        // Glass card background
        ctx.fillStyle = "rgba(15, 23, 42, 0.75)";
        ctx.beginPath();
        ctx.roundRect(16, 16, 224, 224, 24);
        ctx.fill();

        // Border glow
        ctx.strokeStyle =
          item.sub === "vi"
            ? "rgba(52, 211, 153, 0.8)"
            : item.sub === "zh"
              ? "rgba(245, 158, 11, 0.8)"
              : "rgba(56, 189, 248, 0.8)";
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.roundRect(16, 16, 224, 224, 24);
        ctx.stroke();

        // Main Glyph Text
        ctx.fillStyle = "#ffffff";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.font = item.char.length > 2 ? "bold 56px sans-serif" : "bold 84px sans-serif";
        ctx.fillText(item.char, 128, 116);

        // Subtitle tag (vi / en / zh)
        ctx.fillStyle = "rgba(203, 213, 225, 0.8)";
        ctx.font = "bold 24px monospace";
        ctx.fillText(item.sub.toUpperCase(), 128, 185);
      }

      const texture = new THREE.CanvasTexture(canvas);
      texture.generateMipmaps = true;

      const cardGeo = new THREE.PlaneGeometry(1.6, 1.6);
      const cardMat = new THREE.MeshBasicMaterial({
        map: texture,
        transparent: true,
        side: THREE.DoubleSide,
      });

      const cardMesh = new THREE.Mesh(cardGeo, cardMat);

      // Distribute in 3D sphere / torus shell disciplined behind focal plane
      const orbitRadius = 3.6 + (index % 3) * 1.2;
      const angle = (index / glyphs.length) * Math.PI * 2;
      const yOffset = ((index % 5) - 2) * 1.0;

      const pos = new THREE.Vector3(
        Math.cos(angle) * orbitRadius,
        yOffset,
        -1.5 - Math.abs(Math.sin(angle) * orbitRadius * 0.5),
      );
      cardMesh.position.copy(pos);

      rootGroup.add(cardMesh);
      glyphNodes.push({
        mesh: cardMesh,
        basePos: pos,
        speed: 0.003 + (index % 3) * 0.002,
        orbitRadius,
        orbitAngle: angle,
        verticalPhase: index * 0.5,
      });
    });

    // Particle Constellation (Space depth field)
    const particleCount = 200;
    const particleGeometry = new THREE.BufferGeometry();
    const particlePositions = new Float32Array(particleCount * 3);
    const particleColors = new Float32Array(particleCount * 3);

    const pColorChoices = [
      new THREE.Color(0x38bdf8),
      new THREE.Color(0x34d399),
      new THREE.Color(0xf59e0b),
      new THREE.Color(0xffffff),
    ];

    for (let i = 0; i < particleCount; i++) {
      const i3 = i * 3;
      particlePositions[i3] = (Math.random() - 0.5) * 40;
      particlePositions[i3 + 1] = (Math.random() - 0.5) * 30;
      particlePositions[i3 + 2] = (Math.random() - 0.5) * 30;

      const color = pColorChoices[i % pColorChoices.length]!;
      particleColors[i3] = color.r;
      particleColors[i3 + 1] = color.g;
      particleColors[i3 + 2] = color.b;
    }

    particleGeometry.setAttribute(
      "position",
      new THREE.BufferAttribute(particlePositions, 3),
    );
    particleGeometry.setAttribute("color", new THREE.BufferAttribute(particleColors, 3));

    const particleMaterial = new THREE.PointsMaterial({
      size: 0.12,
      vertexColors: true,
      transparent: true,
      opacity: 0.65,
    });
    const particleSystem = new THREE.Points(particleGeometry, particleMaterial);
    scene.add(particleSystem);

    const particleBasePositions = new Float32Array(particlePositions);
    const particleVelocities = new Float32Array(particleCount * 3);

    // Mouse Parallax & Physics
    let targetMouseX = 0;
    let targetMouseY = 0;
    let mouseX = 0;
    let mouseY = 0;

    const handlePointerMove = (e: MouseEvent) => {
      if (!interactive) return;
      targetMouseX = (e.clientX / window.innerWidth - 0.5) * 2;
      targetMouseY = (e.clientY / window.innerHeight - 0.5) * 2;
    };

    window.addEventListener("mousemove", handlePointerMove, { passive: true });

    // Scroll Parallax (Camera glide on scroll)
    let scrollY = 0;
    const handleScroll = () => {
      scrollY = window.scrollY || document.documentElement.scrollTop;
    };
    window.addEventListener("scroll", handleScroll, { passive: true });

    // Whole-UI Click Spatial Impulse (Core & Camera shockwave + Particle bloom)
    const onSpatialImpulse = (e: Event) => {
      const custom = e as CustomEvent<{ x: number; y: number; intensity: number }>;
      if (!custom.detail) return;
      coreMesh.scale.set(1.2, 1.2, 1.2);
      cageMesh.scale.set(1.25, 1.25, 1.25);
      camera.position.z -= 0.65;

      // Particle stellar bloom burst
      for (let i = 0; i < particleCount; i++) {
        const i3 = i * 3;
        const angle = Math.random() * Math.PI * 2;
        const speed = (0.25 + Math.random() * 0.75) * 2.2;
        particleVelocities[i3] = (particleVelocities[i3] || 0) + Math.cos(angle) * speed;
        particleVelocities[i3 + 1] = (particleVelocities[i3 + 1] || 0) + Math.sin(angle) * speed;
        particleVelocities[i3 + 2] = (particleVelocities[i3 + 2] || 0) + (Math.random() - 0.5) * speed;
      }
    };
    window.addEventListener("polyglot:spatial-impulse", onSpatialImpulse);

    // Handle Resize
    const handleResize = () => {
      if (!container || !renderer) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    // WebGL Context Loss Handling
    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
      if (animFrameId) cancelAnimationFrame(animFrameId);
    };

    const handleContextRestored = () => {
      setContextLost(false);
      handleResize();
    };

    domElement.addEventListener("webglcontextlost", handleContextLost, false);
    domElement.addEventListener("webglcontextrestored", handleContextRestored, false);

    // Animation Loop
    let animFrameId: number | null = null;
    let clock = new THREE.Clock();

    const animate = () => {
      if (prefersReducedMotion) {
        // Render one static frame
        renderer?.render(scene, camera);
        return;
      }

      const elapsedTime = clock.getElapsedTime();

      // Smooth mouse follow (damped physics)
      mouseX += (targetMouseX - mouseX) * 0.05;
      mouseY += (targetMouseY - mouseY) * 0.05;

      // 4-Chapter Scrollytelling Camera and Core Orchestration
      const docHeight = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight,
      );
      const scrollProgress = Math.min(1, Math.max(0, scrollY / docHeight));
      const isMobile = window.innerWidth <= 820;

      let targetCamX = 0;
      let targetCamY = 0;
      let targetCamZ = 18;
      let targetRootX = 0;
      let targetRootY = 0;
      let targetRootZ = isMobile ? -4.0 : 0;
      let targetCoreScale = isMobile ? 0.75 : 1.0;

      if (variant === "home") {
        if (scrollProgress < 0.25) {
          // Chapter 1: Exploration (Hero)
          targetCamX = isMobile ? 0 : 0.5;
          targetCamY = 0;
          targetCamZ = isMobile ? 20 : 18;
          targetRootX = isMobile ? 0 : 0.8;
          targetRootY = 0;
          targetRootZ = isMobile ? -4.5 : -1.0;
          targetCoreScale = isMobile ? 0.7 : 1.0;
        } else if (scrollProgress < 0.55) {
          // Chapter 2: Interactive Showcase
          const t = (scrollProgress - 0.25) / 0.3;
          targetCamX = THREE.MathUtils.lerp(isMobile ? 0 : 0.5, isMobile ? 0 : 2.5, t);
          targetCamY = THREE.MathUtils.lerp(0, -1.5, t);
          targetCamZ = THREE.MathUtils.lerp(isMobile ? 20 : 18, 15, t);
          targetRootX = THREE.MathUtils.lerp(isMobile ? 0 : 0.8, isMobile ? 0 : 3.0, t);
          targetRootY = THREE.MathUtils.lerp(0, -1.2, t);
          targetRootZ = THREE.MathUtils.lerp(isMobile ? -4.5 : -1.0, -3.0, t);
          targetCoreScale = THREE.MathUtils.lerp(isMobile ? 0.7 : 1.0, 0.75, t);
        } else if (scrollProgress < 0.8) {
          // Chapter 3: Journey / Odyssey Roadmap
          const t = (scrollProgress - 0.55) / 0.25;
          targetCamX = THREE.MathUtils.lerp(isMobile ? 0 : 2.5, isMobile ? 0 : -3.0, t);
          targetCamY = THREE.MathUtils.lerp(-1.5, 1.0, t);
          targetCamZ = THREE.MathUtils.lerp(15, 16.5, t);
          targetRootX = THREE.MathUtils.lerp(isMobile ? 0 : 3.0, isMobile ? 0 : -3.2, t);
          targetRootY = THREE.MathUtils.lerp(-1.2, 0.8, t);
          targetRootZ = THREE.MathUtils.lerp(-3.0, -4.0, t);
          targetCoreScale = THREE.MathUtils.lerp(0.75, 0.85, t);
        } else {
          // Chapter 4: Gateway / Auth Station (Push core deep into background)
          const t = (scrollProgress - 0.8) / 0.2;
          targetCamX = THREE.MathUtils.lerp(isMobile ? 0 : -3.0, 0, t);
          targetCamY = THREE.MathUtils.lerp(1.0, -0.5, t);
          targetCamZ = THREE.MathUtils.lerp(16.5, 18.5, t);
          targetRootX = THREE.MathUtils.lerp(isMobile ? 0 : -3.2, 0, t);
          targetRootY = THREE.MathUtils.lerp(0.8, -1.0, t);
          targetRootZ = THREE.MathUtils.lerp(-4.0, -9.0, t);
          targetCoreScale = THREE.MathUtils.lerp(0.85, 0.7, t);
        }
      }

      // Smooth camera interpolation
      camera.position.x += (targetCamX - camera.position.x) * 0.06;
      camera.position.y += (targetCamY - camera.position.y) * 0.06;
      camera.position.z += (targetCamZ - camera.position.z) * 0.06;

      // Smooth rootGroup position & scale
      rootGroup.position.x += (targetRootX - rootGroup.position.x) * 0.06;
      rootGroup.position.y += (targetRootY - rootGroup.position.y) * 0.06;
      rootGroup.position.z += (targetRootZ - rootGroup.position.z) * 0.06;
      rootGroup.scale.setScalar(
        rootGroup.scale.x + (targetCoreScale - rootGroup.scale.x) * 0.06,
      );

      rootGroup.rotation.y = elapsedTime * 0.15 + mouseX * 0.4;
      rootGroup.rotation.x = mouseY * 0.25;

      // Smooth recovery from click impulse
      coreMesh.scale.lerp(new THREE.Vector3(1, 1, 1), 0.08);
      cageMesh.scale.lerp(new THREE.Vector3(1, 1, 1), 0.08);

      coreMesh.rotation.y = -elapsedTime * 0.3;
      coreMesh.rotation.z = elapsedTime * 0.15;
      cageMesh.rotation.y = elapsedTime * 0.2;

      // Animate rings
      ringMeshes.forEach((ring, i) => {
        ring.rotation.z = elapsedTime * (0.1 + i * 0.05);
      });

      // Animate glyph nodes to orbit smoothly and always stay behind focal plane
      const responsiveGlyphScale = isMobile ? 0.6 : 1.0;
      glyphNodes.forEach((node) => {
        node.orbitAngle += node.speed;
        const radius = node.orbitRadius * responsiveGlyphScale;
        node.mesh.position.x = Math.cos(node.orbitAngle) * radius;
        // Keep z strictly negative (behind core and camera focal plane)
        node.mesh.position.z = -1.5 - Math.abs(Math.sin(node.orbitAngle) * radius * 0.6);
        node.mesh.position.y =
          node.basePos.y * responsiveGlyphScale +
          Math.sin(elapsedTime * 1.5 + node.verticalPhase) * 0.25;

        // In Chapter 4 (Gateway), fade glyph cards so they never clash with form
        if (Array.isArray(node.mesh.material)) {
          node.mesh.material.forEach((m) => {
            (m as THREE.Material).opacity = Math.max(0.12, 0.85 - scrollProgress * 0.6);
          });
        } else {
          (node.mesh.material as THREE.Material).opacity = Math.max(
            0.12,
            0.85 - scrollProgress * 0.6,
          );
        }

        // Face the camera
        node.mesh.quaternion.copy(camera.quaternion);
      });

      // Interactive 3D Fluid Particle Physics (Mouse Repulsion & Curl Swirl)
      const posAttr = particleGeometry.attributes.position as THREE.BufferAttribute;
      const posArray = posAttr.array as Float32Array;

      const mouseWorldX = mouseX * 14;
      const mouseWorldY = -mouseY * 9;

      for (let i = 0; i < particleCount; i++) {
        const i3 = i * 3;
        const px = posArray[i3]!;
        const py = posArray[i3 + 1]!;
        const pz = posArray[i3 + 2]!;

        const bx = particleBasePositions[i3]!;
        const by = particleBasePositions[i3 + 1]!;
        const bz = particleBasePositions[i3 + 2]!;

        const dx = px - mouseWorldX;
        const dy = py - mouseWorldY;
        const distSq = dx * dx + dy * dy;

        if (distSq < 48 && distSq > 0.04) {
          const force = ((48 - distSq) / 48) * 0.18;
          const angle = Math.atan2(dy, dx);
          particleVelocities[i3] = (particleVelocities[i3] || 0) + Math.cos(angle) * force;
          particleVelocities[i3 + 1] = (particleVelocities[i3 + 1] || 0) + Math.sin(angle) * force;
          // Curl vortex
          particleVelocities[i3] = (particleVelocities[i3] || 0) - Math.sin(angle) * force * 0.6;
          particleVelocities[i3 + 1] = (particleVelocities[i3 + 1] || 0) + Math.cos(angle) * force * 0.6;
        }

        // Return spring
        particleVelocities[i3] = (particleVelocities[i3] || 0) + (bx - px) * 0.025;
        particleVelocities[i3 + 1] = (particleVelocities[i3 + 1] || 0) + (by - py) * 0.025;
        particleVelocities[i3 + 2] = (particleVelocities[i3 + 2] || 0) + (bz - pz) * 0.025;

        // Damping
        particleVelocities[i3] = (particleVelocities[i3] || 0) * 0.92;
        particleVelocities[i3 + 1] = (particleVelocities[i3 + 1] || 0) * 0.92;
        particleVelocities[i3 + 2] = (particleVelocities[i3 + 2] || 0) * 0.92;

        posArray[i3] = px + particleVelocities[i3]!;
        posArray[i3 + 1] = py + particleVelocities[i3 + 1]!;
        posArray[i3 + 2] = pz + particleVelocities[i3 + 2]!;
      }
      posAttr.needsUpdate = true;

      // Subtle particle drift
      particleSystem.rotation.y = elapsedTime * 0.02;

      renderer?.render(scene, camera);
      animFrameId = requestAnimationFrame(animate);
    };

    // Tab visibility handling (pause when hidden)
    const handleVisibilityChange = () => {
      if (document.hidden) {
        if (animFrameId) {
          cancelAnimationFrame(animFrameId);
          animFrameId = null;
        }
      } else {
        if (!animFrameId && !prefersReducedMotion) {
          clock.start();
          animFrameId = requestAnimationFrame(animate);
        }
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);

    animFrameId = requestAnimationFrame(animate);

    // Cleanup function
    return () => {
      if (animFrameId) cancelAnimationFrame(animFrameId);
      window.removeEventListener("mousemove", handlePointerMove);
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("polyglot:spatial-impulse", onSpatialImpulse);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      resizeObserver.disconnect();

      domElement.removeEventListener("webglcontextlost", handleContextLost);
      domElement.removeEventListener("webglcontextrestored", handleContextRestored);

      // Dispose Geometries and Materials
      coreGeometry.dispose();
      coreMaterial.dispose();
      cageGeometry.dispose();
      cageMaterial.dispose();
      particleGeometry.dispose();
      particleMaterial.dispose();

      glyphNodes.forEach((node) => {
        node.mesh.geometry.dispose();
        if (Array.isArray(node.mesh.material)) {
          node.mesh.material.forEach((m) => m.dispose());
        } else {
          node.mesh.material.dispose();
        }
      });

      if (renderer) {
        renderer.dispose();
        if (renderer.domElement.parentElement) {
          renderer.domElement.parentElement.removeChild(renderer.domElement);
        }
      }
    };
  }, [variant, interactive]);

  if (!supported || contextLost) {
    return (
      <div className="cinematic-fallback-banner" role="status">
        <span>3D Scene Fallback: Hệ thống đang hiển thị giao diện phẳng tương thích.</span>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={`cinematic-scene-container variant-${variant}`}
      aria-hidden="true"
    />
  );
}
