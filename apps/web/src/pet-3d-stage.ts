import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { FoodKind, PetMood, PetSpecies } from "../../../packages/contracts/pet.js";
import { disposeScene } from "./dispose-scene.js";
import { PET_SPECIES_3D_LIGHTING } from "./pet-assets.js";

export interface PetSanctuaryStageHandle {
  petAnchor: THREE.Group;
  setAppearance(species: PetSpecies, tierIndex: number, isLightTheme: boolean): void;
  spawnBurst(worldPos: THREE.Vector3, kind: "heart" | "sparkle" | "evolve"): void;
  launchFoodTreat(foodKind: FoodKind, onImpact: () => void): void;
  update(
    delta: number,
    elapsed: number,
    mood: PetMood,
    excitement: number,
    reducedMotion: boolean,
  ): void;
  dispose(): void;
}

interface PooledParticle {
  sprite: THREE.Sprite;
  active: boolean;
  age: number;
  maxAge: number;
  vel: THREE.Vector3;
  baseScale: number;
}

interface AnimatedTierProp {
  obj: THREE.Object3D;
  kind: "mote" | "ring" | "crystal" | "crown";
  speed: number;
  baseY: number;
  phase: number;
  radius: number;
}

interface ActiveTreat {
  mesh: THREE.Object3D;
  age: number;
  duration: number;
  onImpact: () => void;
}

function makeSpriteTexture(kind: "heart" | "sparkle" | "sleep_z"): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, 64, 64);

  if (kind === "heart") {
    const hg = ctx.createRadialGradient(32, 30, 4, 32, 32, 24);
    hg.addColorStop(0, "#ffd1dc");
    hg.addColorStop(0.55, "#ff5c93");
    hg.addColorStop(1, "#e11d48");
    ctx.fillStyle = hg;
    ctx.shadowColor = "rgba(255, 110, 160, 0.9)";
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.moveTo(32, 54);
    ctx.bezierCurveTo(9, 39, 7, 17, 22, 13);
    ctx.bezierCurveTo(29, 11, 32, 19, 32, 21);
    ctx.bezierCurveTo(32, 19, 35, 11, 42, 13);
    ctx.bezierCurveTo(57, 17, 55, 39, 32, 54);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = "rgba(255, 241, 245, 0.85)";
    ctx.lineWidth = 2;
    ctx.stroke();
  } else if (kind === "sparkle") {
    const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 28);
    g.addColorStop(0, "rgba(255, 255, 255, 1)");
    g.addColorStop(0.45, "rgba(232, 203, 133, 0.88)");
    g.addColorStop(1, "rgba(232, 203, 133, 0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(32, 6);
    ctx.quadraticCurveTo(35, 29, 58, 32);
    ctx.quadraticCurveTo(35, 35, 32, 58);
    ctx.quadraticCurveTo(29, 35, 6, 32);
    ctx.quadraticCurveTo(29, 29, 32, 6);
    ctx.fill();
  } else {
    ctx.fillStyle = "#cbd5e1";
    ctx.font = "700 34px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("z", 32, 34);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeSigilTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, 256, 256);

  ctx.strokeStyle = "rgba(232, 203, 133, 0.65)";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(128, 128, 114, 0, Math.PI * 2);
  ctx.stroke();

  ctx.setLineDash([7, 7]);
  ctx.strokeStyle = "rgba(158, 177, 255, 0.55)";
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(128, 128, 92, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.strokeStyle = "rgba(232, 203, 133, 0.42)";
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    ctx.beginPath();
    ctx.moveTo(128 + Math.cos(a) * 62, 128 + Math.sin(a) * 62);
    ctx.lineTo(128 + Math.cos(a) * 110, 128 + Math.sin(a) * 110);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeFoodMesh(kind: FoodKind): THREE.Object3D {
  if (kind === "star_kibble") {
    return new THREE.Mesh(
      new THREE.OctahedronGeometry(0.14, 0),
      new THREE.MeshStandardMaterial({
        color: 0xe8cb85,
        emissive: 0xc29b45,
        emissiveIntensity: 0.45,
        roughness: 0.25,
        metalness: 0.65,
      }),
    );
  }
  if (kind === "ink_biscuit") {
    return new THREE.Mesh(
      new THREE.CylinderGeometry(0.15, 0.15, 0.055, 8),
      new THREE.MeshStandardMaterial({
        color: 0x34d399,
        emissive: 0x059669,
        emissiveIntensity: 0.35,
        roughness: 0.35,
        metalness: 0.35,
      }),
    );
  }
  return new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.13, 0),
    new THREE.MeshStandardMaterial({
      color: 0x9eb1ff,
      emissive: 0x60a5fa,
      emissiveIntensity: 0.5,
      roughness: 0.18,
      metalness: 0.45,
    }),
  );
}

export function createPetSanctuaryStage(
  scene: THREE.Scene,
  renderer: THREE.WebGLRenderer,
  init: { species: PetSpecies; tierIndex: number; isLightTheme: boolean },
): PetSanctuaryStageHandle {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
  pmrem.dispose();
  scene.environment = envRT.texture;
  scene.environmentIntensity = init.isLightTheme ? 1.32 : 1.15;

  const hemi = new THREE.HemisphereLight(
    init.isLightTheme ? 0xffffff : 0xf0f6ff,
    init.isLightTheme ? 0xdbeafe : 0x64748b,
    init.isLightTheme ? 1.35 : 1.18,
  );
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xf8faff, 1.95);
  keyLight.position.set(2.4, 4.6, 5.2);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.left = -2.4;
  keyLight.shadow.camera.right = 2.4;
  keyLight.shadow.camera.top = 2.6;
  keyLight.shadow.camera.bottom = -1.2;
  keyLight.shadow.camera.near = 0.5;
  keyLight.shadow.camera.far = 14;
  keyLight.shadow.bias = -0.0005;
  keyLight.shadow.normalBias = 0.02;
  keyLight.shadow.radius = 3;
  keyLight.target.position.set(0, 0.7, 0);
  scene.add(keyLight, keyLight.target);

  const frontFill = new THREE.DirectionalLight(0xfef3e8, init.isLightTheme ? 1.05 : 0.92);
  frontFill.position.set(-1.6, 2.2, 4.8);
  frontFill.target.position.set(0, 0.72, 0);
  scene.add(frontFill, frontFill.target);

  const rimLight = new THREE.DirectionalLight(0x9eb1ff, 1.35);
  rimLight.position.set(-2.8, 3.4, -3.6);
  scene.add(rimLight);

  const underGlow = new THREE.PointLight(0x60a5fa, 1.05, 6.2, 1.8);
  underGlow.position.set(0, 0.42, 0.95);
  scene.add(underGlow);

  // Pedestal group (top surface aligns cleanly to y = 0)
  const pedestalGroup = new THREE.Group();
  scene.add(pedestalGroup);

  const plinthMat = new THREE.MeshStandardMaterial({
    color: 0x152042,
    roughness: 0.38,
    metalness: 0.28,
  });
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.24, 0.2, 48), plinthMat);
  plinth.position.y = -0.105;
  plinth.receiveShadow = true;
  pedestalGroup.add(plinth);

  const goldRingMat = new THREE.MeshStandardMaterial({
    color: 0xe8cb85,
    roughness: 0.24,
    metalness: 0.84,
  });
  const inlayRing = new THREE.Mesh(new THREE.TorusGeometry(1.12, 0.026, 14, 64), goldRingMat);
  inlayRing.rotation.x = Math.PI / 2;
  inlayRing.position.y = 0.002;
  pedestalGroup.add(inlayRing);

  const lowerDaisMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.45,
    metalness: 0.22,
  });
  const lowerDais = new THREE.Mesh(
    new THREE.CylinderGeometry(1.32, 1.44, 0.1, 48),
    lowerDaisMat,
  );
  lowerDais.position.y = -0.255;
  lowerDais.receiveShadow = true;
  pedestalGroup.add(lowerDais);

  const sigilTex = makeSigilTexture();
  const sigilMat = new THREE.MeshBasicMaterial({
    map: sigilTex,
    transparent: true,
    opacity: 0.68,
    depthWrite: false,
  });
  const sigilDisc = new THREE.Mesh(new THREE.CircleGeometry(0.96, 48), sigilMat);
  sigilDisc.rotation.x = -Math.PI / 2;
  sigilDisc.position.y = 0.001;
  pedestalGroup.add(sigilDisc);

  const petAnchor = new THREE.Group();
  scene.add(petAnchor);

  const tierGroup = new THREE.Group();
  scene.add(tierGroup);
  let animatedProps: AnimatedTierProp[] = [];

  // Particle sprite pool
  const heartTex = makeSpriteTexture("heart");
  const sparkleTex = makeSpriteTexture("sparkle");
  const sleepZTex = makeSpriteTexture("sleep_z");

  const particleGroup = new THREE.Group();
  scene.add(particleGroup);
  const particles: PooledParticle[] = [];
  for (let i = 0; i < 28; i++) {
    const mat = new THREE.SpriteMaterial({
      map: sparkleTex,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const sprite = new THREE.Sprite(mat);
    sprite.visible = false;
    particleGroup.add(sprite);
    particles.push({
      sprite,
      active: false,
      age: 0,
      maxAge: 1,
      vel: new THREE.Vector3(),
      baseScale: 0.24,
    });
  }

  let sleepTimer = 0;
  let affectionTimer = 1.6;
  let affectionStep = 0;
  let activeTreat: ActiveTreat | null = null;
  let currentAppearance = { ...init };

  const rebuildTierProps = (species: PetSpecies, tierIndex: number, isLight: boolean) => {
    disposeScene(tierGroup);
    while (tierGroup.children.length > 0) {
      tierGroup.remove(tierGroup.children[0]!);
    }
    animatedProps = [];

    const pal = PET_SPECIES_3D_LIGHTING[species];
    scene.environmentIntensity = isLight ? 1.32 : 1.15;
    hemi.color.setHex(isLight ? 0xffffff : 0xf0f6ff);
    hemi.groundColor.setHex(isLight ? 0xdbeafe : 0x64748b);
    hemi.intensity = isLight ? 1.35 : 1.18;

    keyLight.color.setHex(pal.keyHex);
    frontFill.intensity = isLight ? 1.05 : 0.92;
    rimLight.color.setHex(pal.rimHex);
    underGlow.color.setHex(pal.glowHex);

    plinthMat.color.setHex(isLight ? 0x3b4c6b : pal.pedestalHex);
    lowerDaisMat.color.setHex(isLight ? 0x2b3a55 : pal.pedestalHex);
    goldRingMat.color.setHex(pal.ringHex);
    sigilMat.opacity = tierIndex === 1 ? 0.92 : isLight ? 0.68 : 0.72;
    lowerDais.visible = tierIndex >= 6;

    const moteCounts = [3, 4, 5, 5, 6, 7, 8, 9, 12];
    const moteCount = moteCounts[Math.min(8, Math.max(0, tierIndex))]!;
    const moteMat = new THREE.MeshStandardMaterial({
      color: pal.rimHex,
      emissive: pal.glowHex,
      emissiveIntensity: 0.9,
      roughness: 0.2,
      metalness: 0.3,
    });

    for (let i = 0; i < moteCount; i++) {
      const m = new THREE.Mesh(
        new THREE.OctahedronGeometry(tierIndex >= 7 ? 0.068 : 0.052, 0),
        moteMat,
      );
      const radius = 1.02 + (i % 3) * 0.16;
      const baseY = 0.28 + ((i * 0.23) % 1.45);
      const phase = (i / moteCount) * Math.PI * 2;
      m.position.set(Math.cos(phase) * radius, baseY, Math.sin(phase) * radius);
      tierGroup.add(m);
      animatedProps.push({
        obj: m,
        kind: "mote",
        speed: (i % 2 === 0 ? 1 : -1) * (0.45 + (i % 3) * 0.15),
        baseY,
        phase,
        radius,
      });
    }

    const ringCount = tierIndex <= 2 ? 0 : tierIndex <= 4 ? 1 : tierIndex <= 6 ? 2 : 3;
    for (let r = 0; r < ringCount; r++) {
      const ringRadius = 1.2 + r * 0.14;
      const ringMesh = new THREE.Mesh(
        new THREE.TorusGeometry(ringRadius, 0.015, 10, 64),
        new THREE.MeshStandardMaterial({
          color: r % 2 === 0 ? pal.ringHex : pal.fillHex,
          emissive: pal.glowHex,
          emissiveIntensity: 0.24,
          roughness: 0.28,
          metalness: 0.78,
        }),
      );
      ringMesh.position.y = 0.72 + r * 0.16;
      ringMesh.rotation.x = Math.PI * (0.34 + r * 0.12);
      ringMesh.rotation.z = (r % 2 === 0 ? 1 : -1) * 0.25;
      tierGroup.add(ringMesh);
      animatedProps.push({
        obj: ringMesh,
        kind: "ring",
        speed: (r % 2 === 0 ? 1 : -1) * (0.38 + r * 0.12),
        baseY: ringMesh.position.y,
        phase: r * 1.1,
        radius: ringRadius,
      });
    }

    if (tierIndex >= 3) {
      const gemCount = tierIndex >= 6 ? 2 : 1;
      for (let g = 0; g < gemCount; g++) {
        const crystal = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.11, 0),
          new THREE.MeshStandardMaterial({
            color: pal.fillHex,
            emissive: pal.glowHex,
            emissiveIntensity: 0.55,
            roughness: 0.14,
            metalness: 0.5,
          }),
        );
        const phase = g * Math.PI;
        crystal.position.set(Math.cos(phase) * 1.12, 1.18, Math.sin(phase) * 1.12);
        tierGroup.add(crystal);
        animatedProps.push({
          obj: crystal,
          kind: "crystal",
          speed: 0.55,
          baseY: 1.18,
          phase,
          radius: 1.12,
        });
      }
    }

    if (tierIndex >= 6) {
      const beamMat = new THREE.MeshBasicMaterial({
        color: pal.glowHex,
        transparent: true,
        opacity: tierIndex === 8 ? 0.11 : 0.075,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const beam = new THREE.Mesh(new THREE.ConeGeometry(1.06, 2.55, 32, 1, true), beamMat);
      beam.position.y = 1.25;
      tierGroup.add(beam);
    }

    if (tierIndex >= 7) {
      const crown = new THREE.Mesh(
        new THREE.TorusGeometry(0.32, 0.017, 10, 44),
        new THREE.MeshStandardMaterial({
          color: pal.ringHex,
          emissive: pal.glowHex,
          emissiveIntensity: 0.55,
          roughness: 0.2,
          metalness: 0.85,
        }),
      );
      crown.rotation.x = Math.PI / 2;
      const crownY = tierIndex === 8 ? 2.18 : 2.04;
      crown.position.y = crownY;
      tierGroup.add(crown);
      animatedProps.push({
        obj: crown,
        kind: "crown",
        speed: 0.8,
        baseY: crownY,
        phase: 0,
        radius: 0,
      });
    }
  };

  rebuildTierProps(init.species, init.tierIndex, init.isLightTheme);

  const spawnSingleSprite = (
    worldPos: THREE.Vector3,
    tex: THREE.CanvasTexture,
    vel: THREE.Vector3,
    baseScale: number,
    maxAge: number,
  ) => {
    const slot = particles.find((p) => !p.active);
    if (!slot) return;
    slot.active = true;
    slot.age = 0;
    slot.maxAge = maxAge;
    slot.baseScale = baseScale;
    slot.vel.copy(vel);
    const mat = slot.sprite.material as THREE.SpriteMaterial;
    mat.map = tex;
    mat.opacity = 0;
    slot.sprite.position.copy(worldPos);
    slot.sprite.scale.setScalar(baseScale);
    slot.sprite.visible = true;
  };

  return {
    petAnchor,

    setAppearance(species: PetSpecies, tierIndex: number, isLightTheme: boolean) {
      if (
        currentAppearance.species === species &&
        currentAppearance.tierIndex === tierIndex &&
        currentAppearance.isLightTheme === isLightTheme
      ) {
        return;
      }
      currentAppearance = { species, tierIndex, isLightTheme };
      rebuildTierProps(species, tierIndex, isLightTheme);
    },

    spawnBurst(worldPos: THREE.Vector3, kind: "heart" | "sparkle" | "evolve") {
      const count = kind === "evolve" ? 16 : 11;
      const tex = kind === "heart" ? heartTex : sparkleTex;
      for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2 + Math.random() * 0.4;
        const radial = kind === "evolve" ? 1.2 : 0.85;
        const vel = new THREE.Vector3(
          Math.cos(angle) * radial * (0.55 + Math.random() * 0.65),
          1.05 + Math.random() * 0.95,
          Math.sin(angle) * radial * (0.45 + Math.random() * 0.55) + 0.25,
        );
        const jitterPos = worldPos.clone().add(
          new THREE.Vector3(
            (Math.random() - 0.5) * 0.52,
            0.12 + Math.random() * 0.3,
            0.22 + (Math.random() - 0.5) * 0.3,
          ),
        );
        const scale = kind === "evolve" ? 0.36 : kind === "heart" ? 0.34 : 0.3;
        spawnSingleSprite(jitterPos, tex, vel, scale, 1.0 + Math.random() * 0.35);
      }
    },

    launchFoodTreat(foodKind: FoodKind, onImpact: () => void) {
      if (activeTreat) {
        scene.remove(activeTreat.mesh);
        disposeScene(activeTreat.mesh);
        activeTreat = null;
      }
      const mesh = makeFoodMesh(foodKind);
      mesh.position.set(0.35, 0.48, 2.35);
      scene.add(mesh);
      activeTreat = { mesh, age: 0, duration: 0.48, onImpact };
    },

    update(
      delta: number,
      elapsed: number,
      mood: PetMood,
      excitement: number,
      reducedMotion: boolean,
    ) {
      underGlow.intensity = 1.05 + excitement * 0.95;
      sigilDisc.rotation.z = reducedMotion ? 0 : elapsed * 0.14;

      for (const prop of animatedProps) {
        if (prop.kind === "mote" || prop.kind === "crystal") {
          const a = prop.phase + (reducedMotion ? 0 : elapsed * prop.speed);
          prop.obj.position.set(
            Math.cos(a) * prop.radius,
            prop.baseY + (reducedMotion ? 0 : Math.sin(elapsed * 1.9 + prop.phase) * 0.08),
            Math.sin(a) * prop.radius,
          );
          if (!reducedMotion) {
            prop.obj.rotation.y += delta * 1.4;
          }
        } else if (prop.kind === "ring") {
          if (!reducedMotion) {
            prop.obj.rotation.y += delta * prop.speed;
          }
        } else if (prop.kind === "crown") {
          prop.obj.position.y =
            prop.baseY + (reducedMotion ? 0 : Math.sin(elapsed * 2.2) * 0.045);
          if (!reducedMotion) {
            prop.obj.rotation.z += delta * 0.8;
          }
        }
      }

      if (activeTreat) {
        activeTreat.age += Math.max(delta, 0.008);
        const t = Math.min(1, activeTreat.age / activeTreat.duration);
        const omt = 1 - t;
        // Quadratic Bezier arc from front camera toward pet torso
        const p0x = 0.35, p0y = 0.48, p0z = 2.35;
        const p1x = 0.0, p1y = 2.05, p1z = 1.0;
        const p2x = 0.0, p2y = 0.92, p2z = 0.14;
        activeTreat.mesh.position.set(
          omt * omt * p0x + 2 * omt * t * p1x + t * t * p2x,
          omt * omt * p0y + 2 * omt * t * p1y + t * t * p2y,
          omt * omt * p0z + 2 * omt * t * p1z + t * t * p2z,
        );
        activeTreat.mesh.rotation.y += delta * 8;
        activeTreat.mesh.rotation.x += delta * 6;
        if (t >= 1) {
          const cb = activeTreat.onImpact;
          scene.remove(activeTreat.mesh);
          disposeScene(activeTreat.mesh);
          activeTreat = null;
          this.spawnBurst(new THREE.Vector3(0, 0.98, 0.16), "sparkle");
          cb();
        }
      }

      if (mood === "sleepy" && !reducedMotion) {
        sleepTimer += delta;
        if (sleepTimer >= 1.75) {
          sleepTimer = 0;
          spawnSingleSprite(
            new THREE.Vector3(0.24, 1.55, 0.2),
            sleepZTex,
            new THREE.Vector3(0.14, 0.65, 0.05),
            0.26,
            1.35,
          );
        }
        affectionTimer = 0;
      } else {
        sleepTimer = 0;
        if (!reducedMotion && (mood === "thriving" || mood === "content")) {
          affectionTimer += delta;
          if (affectionTimer >= 3.2) {
            affectionTimer = 0;
            affectionStep += 1;
            const side = affectionStep % 2 === 0 ? 1 : -1;
            const useHeart = affectionStep % 2 === 1;
            spawnSingleSprite(
              new THREE.Vector3(side * 0.34, 1.18, 0.26),
              useHeart ? heartTex : sparkleTex,
              new THREE.Vector3(side * 0.08, 0.46, 0.06),
              0.19,
              1.45,
            );
          }
        } else {
          affectionTimer = 0;
        }
      }

      for (const p of particles) {
        if (!p.active) continue;
        p.age += delta;
        const progress = p.age / p.maxAge;
        if (progress >= 1) {
          p.active = false;
          p.sprite.visible = false;
          continue;
        }
        p.sprite.position.addScaledVector(p.vel, delta);
        p.vel.multiplyScalar(0.98);
        const fade = Math.min(1, progress * 5) * (1 - progress);
        (p.sprite.material as THREE.SpriteMaterial).opacity = fade;
        p.sprite.scale.setScalar(p.baseScale * (0.85 + 0.35 * Math.sin(progress * Math.PI)));
      }
    },

    dispose() {
      if (activeTreat) {
        scene.remove(activeTreat.mesh);
        disposeScene(activeTreat.mesh);
        activeTreat = null;
      }
      disposeScene(tierGroup);
      disposeScene(pedestalGroup);
      disposeScene(particleGroup, [sigilTex, heartTex, sparkleTex, sleepZTex]);
      scene.environment = null;
      envRT.dispose();
    },
  };
}
