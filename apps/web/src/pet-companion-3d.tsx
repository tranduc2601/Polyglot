import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import type { PetMood, PetSpecies, PetStage } from "../../../packages/contracts/pet.js";
import { createSceneLoop } from "./scene-loop.js";
import { disposeScene } from "./dispose-scene.js";
import { detectWebGLSupport } from "./presentation.js";

export interface PetCompanion3DProps {
  species: PetSpecies;
  stage: PetStage;
  mood: PetMood;
  feedPulse?: number;
  ariaLabel: string;
  onContextLost?: () => void;
}

const SPECIES_PALETTE: Record<
  PetSpecies,
  { body: number; accent: number; glow: number; belly: number }
> = {
  astra_fox: {
    body: 0x2563eb,
    accent: 0x38bdf8,
    glow: 0x818cf8,
    belly: 0xe0f2fe,
  },
  ink_dragon: {
    body: 0x0d9488,
    accent: 0x34d399,
    glow: 0x2dd4bf,
    belly: 0xd1fae5,
  },
  celestial_owl: {
    body: 0x6d28d9,
    accent: 0xc084fc,
    glow: 0xf472b6,
    belly: 0xf3e8ff,
  },
};

function buildCompanionRig(species: PetSpecies, stage: PetStage) {
  const palette = SPECIES_PALETTE[species];
  const root = new THREE.Group();
  const pivot = new THREE.Group();
  root.add(pivot);

  const primaryMat = new THREE.MeshStandardMaterial({
    color: palette.body,
    roughness: 0.34,
    metalness: 0.16,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: palette.accent,
    roughness: 0.25,
    metalness: 0.28,
    emissive: palette.accent,
    emissiveIntensity: 0.22,
  });
  const bellyMat = new THREE.MeshStandardMaterial({
    color: palette.belly,
    roughness: 0.48,
    metalness: 0.05,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: palette.glow,
    emissive: palette.glow,
    emissiveIntensity: 0.8,
    roughness: 0.2,
    metalness: 0.1,
  });
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });

  if (stage === "egg") {
    const eggGeo = new THREE.SphereGeometry(0.95, 24, 24);
    eggGeo.scale(0.86, 1.18, 0.86);
    const egg = new THREE.Mesh(eggGeo, bellyMat);
    pivot.add(egg);

    const band = new THREE.Mesh(new THREE.TorusGeometry(0.82, 0.075, 12, 36), accentMat);
    band.rotation.x = Math.PI * 0.42;
    band.rotation.y = 0.28;
    pivot.add(band);

    const crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), glowMat);
    crest.position.set(0, 1.32, 0);
    pivot.add(crest);
  } else {
    const scaleFactor =
      stage === "hatchling" ? 0.82 : stage === "scholar" ? 1.0 : 1.14;
    const figure = new THREE.Group();
    figure.scale.setScalar(scaleFactor);
    pivot.add(figure);

    // Core torso
    const torsoGeo = new THREE.SphereGeometry(0.76, 22, 18);
    torsoGeo.scale(0.95, 1.08, 0.9);
    const torso = new THREE.Mesh(torsoGeo, primaryMat);
    torso.position.set(0, -0.22, 0);
    figure.add(torso);

    // Belly medallion
    const bellyGeo = new THREE.SphereGeometry(0.5, 18, 14);
    bellyGeo.scale(0.85, 0.96, 0.55);
    const belly = new THREE.Mesh(bellyGeo, bellyMat);
    belly.position.set(0, -0.24, 0.42);
    figure.add(belly);

    // Head
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.62, 22, 18), primaryMat);
    head.position.set(0, 0.64, 0.08);
    figure.add(head);

    // Eyes
    const leftEye = new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 12), eyeMat);
    leftEye.position.set(-0.22, 0.7, 0.57);
    const rightEye = leftEye.clone();
    rightEye.position.x = 0.22;
    figure.add(leftEye, rightEye);

    if (species === "astra_fox") {
      // Twin fox ears
      const earGeo = new THREE.ConeGeometry(0.22, 0.58, 10);
      const earL = new THREE.Mesh(earGeo, accentMat);
      earL.position.set(-0.34, 1.24, 0.04);
      earL.rotation.z = 0.28;
      const earR = new THREE.Mesh(earGeo, accentMat);
      earR.position.set(0.34, 1.24, 0.04);
      earR.rotation.z = -0.28;
      figure.add(earL, earR);

      // Swept luminous tail
      const tail = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.05, 12), accentMat);
      tail.position.set(0, -0.35, -0.78);
      tail.rotation.x = -Math.PI * 0.36;
      figure.add(tail);

      const tailTip = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 12), glowMat);
      tailTip.position.set(0, -0.02, -1.16);
      figure.add(tailTip);
    } else if (species === "ink_dragon") {
      // Calligraphic horns
      const hornGeo = new THREE.ConeGeometry(0.11, 0.52, 8);
      const hornL = new THREE.Mesh(hornGeo, glowMat);
      hornL.position.set(-0.25, 1.28, -0.04);
      hornL.rotation.z = 0.22;
      hornL.rotation.x = -0.24;
      const hornR = hornL.clone();
      hornR.position.x = 0.25;
      hornR.rotation.z = -0.22;
      figure.add(hornL, hornR);

      // Dragon dorsal crest + orb
      const crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), accentMat);
      crest.position.set(0, 0.16, -0.68);
      figure.add(crest);

      const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 14), glowMat);
      pearl.position.set(0.86, 0.45, 0.38);
      figure.add(pearl);
    } else {
      // Celestial owl brows & star-quill wings
      const browGeo = new THREE.ConeGeometry(0.16, 0.44, 6);
      const browL = new THREE.Mesh(browGeo, accentMat);
      browL.position.set(-0.32, 1.15, 0.18);
      browL.rotation.z = 0.46;
      const browR = browL.clone();
      browR.position.x = 0.32;
      browR.rotation.z = -0.46;
      figure.add(browL, browR);

      const beak = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.22, 6), glowMat);
      beak.position.set(0, 0.58, 0.68);
      beak.rotation.x = Math.PI * 0.52;
      figure.add(beak);

      const wingGeo = new THREE.BoxGeometry(0.24, 0.68, 0.46);
      const wingL = new THREE.Mesh(wingGeo, accentMat);
      wingL.position.set(-0.78, -0.15, -0.04);
      wingL.rotation.z = 0.26;
      const wingR = wingL.clone();
      wingR.position.x = 0.78;
      wingR.rotation.z = -0.26;
      figure.add(wingL, wingR);
    }

    if (stage === "scholar" || stage === "guardian") {
      // Orbiting scholar tome / wisdom ring
      const studyRing = new THREE.Mesh(
        new THREE.TorusGeometry(1.18, 0.045, 10, 40),
        accentMat,
      );
      studyRing.rotation.x = Math.PI * 0.44;
      studyRing.position.y = -0.35;
      figure.add(studyRing);
    }

    if (stage === "guardian") {
      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.045, 10, 32), glowMat);
      halo.position.set(0, 1.48, -0.08);
      halo.rotation.x = Math.PI * 0.38;
      figure.add(halo);
    }
  }

  // Orbiting starlight shards
  const orbitGroup = new THREE.Group();
  const shardCount = stage === "guardian" ? 6 : stage === "scholar" ? 4 : 3;
  const shardGeo = new THREE.OctahedronGeometry(0.1, 0);
  for (let i = 0; i < shardCount; i++) {
    const angle = (i / shardCount) * Math.PI * 2;
    const shard = new THREE.Mesh(shardGeo, glowMat);
    shard.position.set(
      Math.cos(angle) * 1.45,
      Math.sin(i * 1.4) * 0.32,
      Math.sin(angle) * 1.45,
    );
    orbitGroup.add(shard);
  }
  root.add(orbitGroup);

  return { root, pivot, orbitGroup };
}

export function PetCompanion3D({
  species,
  stage,
  mood,
  feedPulse = 0,
  ariaLabel,
  onContextLost,
}: PetCompanion3DProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [supported, setSupported] = useState(true);
  const [contextLost, setContextLost] = useState(false);

  const moodRef = useRef<PetMood>(mood);
  const pulseTimerRef = useRef(0);
  const onContextLostRef = useRef(onContextLost);
  onContextLostRef.current = onContextLost;
  const userYawRef = useRef(0.28);
  const userPitchRef = useRef(0.08);
  const draggingRef = useRef<{ active: boolean; x: number; y: number }>({
    active: false,
    x: 0,
    y: 0,
  });
  const loopRef = useRef<ReturnType<typeof createSceneLoop> | null>(null);

  useEffect(() => {
    moodRef.current = mood;
    loopRef.current?.invalidate();
  }, [mood]);

  useEffect(() => {
    if (feedPulse > 0) {
      pulseTimerRef.current = 1.0;
      loopRef.current?.invalidate();
    }
  }, [feedPulse]);

  useEffect(() => {
    if (!detectWebGLSupport()) {
      setSupported(false);
      onContextLostRef.current?.();
      return;
    }

    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    const width = Math.max(container.clientWidth || 300, 180);
    const height = Math.max(container.clientHeight || 260, 180);

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    camera.position.set(0, 0.25, 4.4);
    camera.lookAt(0, 0.1, 0);

    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: dpr < 1.5,
        powerPreference: "high-performance",
      });
      renderer.setPixelRatio(dpr);
      renderer.setSize(width, height);
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.08;
      container.appendChild(renderer.domElement);
    } catch {
      renderer?.dispose();
      setSupported(false);
      onContextLostRef.current?.();
      return;
    }

    const domElement = renderer.domElement;
    domElement.style.width = "100%";
    domElement.style.height = "100%";
    domElement.style.display = "block";
    domElement.style.touchAction = "none";

    const palette = SPECIES_PALETTE[species];
    const ambient = new THREE.AmbientLight(0xffffff, 0.82);
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.35);
    keyLight.position.set(2.8, 3.8, 4.2);
    const rimLight = new THREE.PointLight(palette.accent, 1.4, 12);
    rimLight.position.set(-2.6, 1.6, -2.2);
    scene.add(ambient, keyLight, rimLight);

    const rig = buildCompanionRig(species, stage);
    scene.add(rig.root);

    let elapsed = 0;
    const animate = (reducedMotion: boolean, delta: number) => {
      if (!reducedMotion) {
        elapsed += delta;
        pulseTimerRef.current = Math.max(0, pulseTimerRef.current - delta * 1.4);
      } else {
        pulseTimerRef.current = 0;
      }

      const activeMood = moodRef.current;
      const speed =
        activeMood === "thriving"
          ? 2.4
          : activeMood === "content"
            ? 1.5
            : activeMood === "hungry"
              ? 0.9
              : 0.55;
      const amp =
        activeMood === "thriving"
          ? 0.12
          : activeMood === "content"
            ? 0.08
            : activeMood === "hungry"
              ? 0.04
              : 0.025;

      const hop = pulseTimerRef.current > 0 ? Math.sin(pulseTimerRef.current * Math.PI) * 0.35 : 0;
      const bob = reducedMotion ? 0 : Math.sin(elapsed * speed) * amp;

      rig.pivot.position.y = bob + hop + (activeMood === "sleepy" ? -0.14 : 0);
      rig.pivot.rotation.z = activeMood === "sleepy" ? 0.16 : 0;
      rig.pivot.rotation.x = userPitchRef.current;
      rig.pivot.rotation.y =
        userYawRef.current + (reducedMotion || draggingRef.current.active ? 0 : Math.sin(elapsed * 0.55) * 0.18) +
        (pulseTimerRef.current > 0 ? (1 - pulseTimerRef.current) * Math.PI * 2 : 0);

      rig.orbitGroup.rotation.y = reducedMotion ? 0 : elapsed * (activeMood === "sleepy" ? 0.2 : 0.75);
      rig.orbitGroup.rotation.z = 0.22;

      renderer?.render(scene, camera);
    };

    const loop = createSceneLoop(domElement, animate, {
      paused: document.documentElement.dataset["3dModalOpen"] === "true",
    });
    loopRef.current = loop;

    const modalObserver = new MutationObserver(() => {
      loop.setPaused(document.documentElement.dataset["3dModalOpen"] === "true");
    });
    modalObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-3d-modal-open"],
    });

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(entry.contentRect.width, 180);
        const h = Math.max(entry.contentRect.height, 180);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer?.setSize(w, h);
        loop.invalidate();
      }
    });
    resizeObserver.observe(container);

    const handleContextLost = (event: Event) => {
      event.preventDefault();
      loop.setPaused(true);
      setContextLost(true);
      onContextLostRef.current?.();
    };
    domElement.addEventListener("webglcontextlost", handleContextLost, false);

    return () => {
      loopRef.current = null;
      modalObserver.disconnect();
      resizeObserver.disconnect();
      domElement.removeEventListener("webglcontextlost", handleContextLost);
      loop.dispose();
      disposeScene(scene);
      renderer?.dispose();
      if (domElement.parentElement) {
        domElement.parentElement.removeChild(domElement);
      }
    };
  }, [species, stage]);

  if (!supported || contextLost) {
    return null;
  }

  return (
    <div
      ref={containerRef}
      className="pet-3d-viewport"
      role="img"
      aria-label={ariaLabel}
      tabIndex={0}
      onPointerDown={(e) => {
        draggingRef.current = { active: true, x: e.clientX, y: e.clientY };
        e.currentTarget.setPointerCapture?.(e.pointerId);
      }}
      onPointerMove={(e) => {
        if (!draggingRef.current.active) return;
        const dx = e.clientX - draggingRef.current.x;
        const dy = e.clientY - draggingRef.current.y;
        draggingRef.current.x = e.clientX;
        draggingRef.current.y = e.clientY;
        userYawRef.current += dx * 0.012;
        userPitchRef.current = Math.max(
          -0.45,
          Math.min(0.45, userPitchRef.current + dy * 0.008),
        );
        loopRef.current?.invalidate();
      }}
      onPointerUp={(e) => {
        draggingRef.current.active = false;
        e.currentTarget.releasePointerCapture?.(e.pointerId);
      }}
      onPointerCancel={() => {
        draggingRef.current.active = false;
      }}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") {
          e.preventDefault();
          userYawRef.current -= 0.22;
          loopRef.current?.invalidate();
        } else if (e.key === "ArrowRight") {
          e.preventDefault();
          userYawRef.current += 0.22;
          loopRef.current?.invalidate();
        }
      }}
    />
  );
}
