import {
  CanvasTexture,
  CircleGeometry,
  CylinderGeometry,
  DirectionalLight,
  Group,
  HemisphereLight,
  IcosahedronGeometry,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  OctahedronGeometry,
  PMREMGenerator,
  PointLight,
  SRGBColorSpace,
  Scene,
  Sprite,
  SpriteMaterial,
  TorusGeometry,
  Vector3,
  WebGLRenderer,
} from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { FoodKind, PetMood, PetSpecies } from "../../../packages/contracts/pet.js";
import { disposeScene } from "./dispose-scene.js";
import { PET_SPECIES_3D_LIGHTING } from "./pet-assets.js";

export interface PetSanctuaryStageHandle {
  petAnchor: Group;
  setAppearance(species: PetSpecies, tierIndex: number, isLightTheme: boolean): void;
  setFraming(petHeight: number, contactShadowRadius: number): void;
  spawnBurst(worldPos: Vector3, kind: "heart" | "sparkle" | "evolve"): void;
  launchFoodTreat(foodKind: FoodKind, onImpact: () => void): void;
  hasActiveTreat(): boolean;
  update(
    delta: number,
    elapsed: number,
    mood: PetMood,
    excitement: number,
    reducedMotion: boolean,
    petHopY?: number,
  ): void;
  dispose(): void;
}

interface PooledParticle {
  sprite: Sprite;
  active: boolean;
  age: number;
  maxAge: number;
  vel: Vector3;
  baseScale: number;
}

interface AnimatedTierProp {
  obj: Object3D;
  kind: "mote" | "ring" | "backHalo" | "crystal" | "crown";
  speed: number;
  baseY: number;
  phase: number;
  radius: number;
}

interface ActiveTreat {
  mesh: Object3D;
  age: number;
  duration: number;
  onImpact: () => void;
}

function makeSpriteTexture(kind: "heart" | "sparkle" | "sleep_z"): CanvasTexture {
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

  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

function makeContactShadowTexture(): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, 128, 128);

  const g = ctx.createRadialGradient(64, 64, 8, 64, 64, 62);
  g.addColorStop(0, "rgba(4, 7, 16, 0.68)");
  g.addColorStop(0.55, "rgba(4, 7, 16, 0.30)");
  g.addColorStop(1, "rgba(4, 7, 16, 0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);

  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

function makeSigilTexture(): CanvasTexture {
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

  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

function makeFoodMesh(kind: FoodKind): Object3D {
  if (kind === "star_kibble") {
    return new Mesh(
      new OctahedronGeometry(0.14, 0),
      new MeshStandardMaterial({
        color: 0xe8cb85,
        emissive: 0xc29b45,
        emissiveIntensity: 0.45,
        roughness: 0.25,
        metalness: 0.65,
      }),
    );
  }
  if (kind === "ink_biscuit") {
    return new Mesh(
      new CylinderGeometry(0.15, 0.15, 0.055, 8),
      new MeshStandardMaterial({
        color: 0x34d399,
        emissive: 0x059669,
        emissiveIntensity: 0.35,
        roughness: 0.35,
        metalness: 0.35,
      }),
    );
  }
  return new Mesh(
    new IcosahedronGeometry(0.13, 0),
    new MeshStandardMaterial({
      color: 0x9eb1ff,
      emissive: 0x60a5fa,
      emissiveIntensity: 0.5,
      roughness: 0.18,
      metalness: 0.45,
    }),
  );
}

export function createPetSanctuaryStage(
  scene: Scene,
  renderer: WebGLRenderer,
  init: { species: PetSpecies; tierIndex: number; isLightTheme: boolean },
): PetSanctuaryStageHandle {
  const stageCanvas = renderer.domElement;
  if (stageCanvas && typeof stageCanvas.setAttribute === "function") {
    stageCanvas.setAttribute("role", "img");
    stageCanvas.setAttribute(
      "aria-label",
      `Interactive 3D study companion stage (${init.species})`,
    );
  }
  const pmrem = new PMREMGenerator(renderer);
  const envScene = new RoomEnvironment();
  const envRT = pmrem.fromScene(envScene, 0.04);
  envScene.dispose();
  pmrem.dispose();
  scene.environment = envRT.texture;
  scene.environmentIntensity = init.isLightTheme ? 0.56 : 0.44;

  const hemi = new HemisphereLight(
    init.isLightTheme ? 0xffffff : 0xeaf2ff,
    init.isLightTheme ? 0xcbd5e1 : 0x334155,
    init.isLightTheme ? 0.56 : 0.40,
  );
  scene.add(hemi);

  const keyLight = new DirectionalLight(
    0xf8faff,
    init.isLightTheme ? 1.18 : 1.24,
  );
  keyLight.position.set(2.8, 4.4, 3.8);
  keyLight.castShadow = false;
  keyLight.target.position.set(0, 0.75, 0);
  scene.add(keyLight, keyLight.target);

  const frontFill = new DirectionalLight(
    0xf5f3ff,
    init.isLightTheme ? 0.58 : 0.52,
  );
  frontFill.position.set(-2.6, 2.0, 2.8);
  frontFill.target.position.set(0, 0.75, 0);
  scene.add(frontFill, frontFill.target);

  const rimLight = new DirectionalLight(
    0x9eb1ff,
    init.isLightTheme ? 0.95 : 1.05,
  );
  rimLight.position.set(-2.2, 3.2, -3.4);
  scene.add(rimLight);

  const backFill = new DirectionalLight(
    0xe0f2fe,
    init.isLightTheme ? 0.44 : 0.48,
  );
  backFill.position.set(2.2, 2.4, -3.4);
  backFill.target.position.set(0, 0.85, 0);
  scene.add(backFill, backFill.target);

  const underGlow = new PointLight(0x60a5fa, 0.36, 5.5, 1.8);
  underGlow.position.set(0, 0.34, 0.85);
  scene.add(underGlow);

  // Subtle frontal studio eye catchlight for the 3 upgraded Master v8 species ONLY (0 on dark_emperor_dragon)
  const eyeCatchLight = new PointLight(
    0xffffff,
    init.species === "dark_emperor_dragon" ? 0 : init.isLightTheme ? 0.42 : 0.50,
    4.2,
    1.6,
  );
  eyeCatchLight.position.set(0.42, 1.82, 2.35);
  scene.add(eyeCatchLight);

  // Pedestal group (top surface aligns cleanly to y = 0; compact height prevents canvas bottom clipping)
  const pedestalGroup = new Group();
  scene.add(pedestalGroup);

  const plinthMat = new MeshStandardMaterial({
    color: init.isLightTheme ? 0xe2e8f0 : 0x152042,
    roughness: 0.42,
    metalness: 0.28,
  });
  const plinth = new Mesh(new CylinderGeometry(1.08, 1.18, 0.14, 48), plinthMat);
  plinth.position.y = -0.072;
  plinth.receiveShadow = false;
  pedestalGroup.add(plinth);

  const goldRingMat = new MeshStandardMaterial({
    color: 0xe8cb85,
    roughness: 0.24,
    metalness: 0.84,
  });
  const inlayRing = new Mesh(new TorusGeometry(1.08, 0.024, 14, 64), goldRingMat);
  inlayRing.rotation.x = Math.PI / 2;
  inlayRing.position.y = 0.002;
  pedestalGroup.add(inlayRing);

  const lowerDaisMat = new MeshStandardMaterial({
    color: init.isLightTheme ? 0xcbd5e1 : 0x0f172a,
    roughness: 0.45,
    metalness: 0.22,
  });
  const lowerDais = new Mesh(
    new CylinderGeometry(1.24, 1.32, 0.06, 48),
    lowerDaisMat,
  );
  lowerDais.position.y = -0.172;
  lowerDais.receiveShadow = false;
  pedestalGroup.add(lowerDais);

  const sigilTex = makeSigilTexture();
  const sigilMat = new MeshBasicMaterial({
    map: sigilTex,
    transparent: true,
    opacity: 0.64,
    depthWrite: false,
  });
  const sigilDisc = new Mesh(new CircleGeometry(0.94, 48), sigilMat);
  sigilDisc.rotation.x = -Math.PI / 2;
  sigilDisc.position.y = 0.001;
  pedestalGroup.add(sigilDisc);

  const contactShadowTex = makeContactShadowTexture();
  const contactShadowMat = new MeshBasicMaterial({
    map: contactShadowTex,
    transparent: true,
    opacity: init.isLightTheme ? 0.56 : 0.84,
    depthWrite: false,
  });
  const contactShadowMesh = new Mesh(
    new CircleGeometry(1, 48),
    contactShadowMat,
  );
  contactShadowMesh.rotation.x = -Math.PI / 2;
  contactShadowMesh.position.y = 0.004;
  contactShadowMesh.scale.setScalar(0.78);
  pedestalGroup.add(contactShadowMesh);

  const petAnchor = new Group();
  scene.add(petAnchor);

  const tierGroup = new Group();
  scene.add(tierGroup);
  let animatedProps: AnimatedTierProp[] = [];

  // Particle sprite pool
  const heartTex = makeSpriteTexture("heart");
  const sparkleTex = makeSpriteTexture("sparkle");
  const sleepZTex = makeSpriteTexture("sleep_z");

  const particleGroup = new Group();
  scene.add(particleGroup);
  const particles: PooledParticle[] = [];
  for (let i = 0; i < 28; i++) {
    const mat = new SpriteMaterial({
      map: sparkleTex,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const sprite = new Sprite(mat);
    sprite.visible = false;
    particleGroup.add(sprite);
    particles.push({
      sprite,
      active: false,
      age: 0,
      maxAge: 1,
      vel: new Vector3(),
      baseScale: 0.24,
    });
  }

  let sleepTimer = 0;
  let affectionTimer = 1.6;
  let affectionStep = 0;
  let activeTreat: ActiveTreat | null = null;
  let currentAppearance = { ...init };
  let currentPetHeight = 1.68;
  let currentShadowRadius = 0.78;

  const applyThemeLighting = (species: PetSpecies, tierIndex: number, isLight: boolean) => {
    const pal = PET_SPECIES_3D_LIGHTING[species];
    const isDarkDragon = !isLight && species === "dark_emperor_dragon";
    scene.environmentIntensity = isLight ? 0.56 : isDarkDragon ? 0.78 : 0.44;
    hemi.color.setHex(isLight ? 0xffffff : isDarkDragon ? 0xf1f5f9 : 0xeaf2ff);
    hemi.groundColor.setHex(isLight ? 0xcbd5e1 : isDarkDragon ? 0x475569 : 0x334155);
    hemi.intensity = isLight ? 0.56 : isDarkDragon ? 0.74 : 0.40;

    keyLight.color.setHex(isDarkDragon ? 0xf8fafc : pal.keyHex);
    keyLight.intensity = isLight ? 1.18 : isDarkDragon ? 1.52 : 1.24;
    frontFill.intensity = isLight ? 0.58 : isDarkDragon ? 0.82 : 0.52;
    rimLight.color.setHex(isDarkDragon ? 0xe2e8f0 : pal.rimHex);
    rimLight.intensity = isLight ? 0.95 : isDarkDragon ? 1.68 : 1.05;
    backFill.color.setHex(isDarkDragon ? 0xcbd5e1 : pal.fillHex);
    backFill.intensity = isLight ? 0.44 : isDarkDragon ? 0.88 : 0.48;
    underGlow.color.setHex(isDarkDragon ? 0x818cf8 : pal.glowHex);
    underGlow.intensity = isDarkDragon ? 0.58 : 0.36;
    eyeCatchLight.intensity = species === "dark_emperor_dragon" ? 0 : isLight ? 0.42 : 0.50;

    plinthMat.color.setHex(isLight ? 0x3b4c6b : isDarkDragon ? 0x2c2547 : pal.pedestalHex);
    lowerDaisMat.color.setHex(isLight ? 0x2b3a55 : isDarkDragon ? 0x211b38 : pal.pedestalHex);
    goldRingMat.color.setHex(isDarkDragon ? 0xa5b4fc : pal.ringHex);
    sigilMat.opacity = tierIndex === 1 ? 0.88 : isLight ? 0.62 : isDarkDragon ? 0.84 : 0.68;
    lowerDais.visible = tierIndex >= 6;
  };

  const rebuildTierProps = (species: PetSpecies, tierIndex: number, isLight: boolean) => {
    disposeScene(tierGroup);
    while (tierGroup.children.length > 0) {
      tierGroup.remove(tierGroup.children[0]!);
    }
    animatedProps = [];

    const pal = PET_SPECIES_3D_LIGHTING[species];
    applyThemeLighting(species, tierIndex, isLight);

    const moteCounts = [3, 4, 5, 5, 6, 7, 8, 9, 10];
    const moteCount = moteCounts[Math.min(8, Math.max(0, tierIndex))]!;
    const moteMat = new MeshStandardMaterial({
      color: pal.rimHex,
      emissive: pal.glowHex,
      emissiveIntensity: 0.78,
      roughness: 0.24,
      metalness: 0.3,
    });

    for (let i = 0; i < moteCount; i++) {
      const m = new Mesh(
        new OctahedronGeometry(tierIndex >= 7 ? 0.052 : 0.042, 0),
        moteMat,
      );
      const radius = 1.18 + (i % 2) * 0.14;
      // Keep orbiting motes low around the pedestal aura so none ever cross in front of pet faces/chests
      const baseY = 0.09 + (i % 3) * 0.09;
      const phase = (i / moteCount) * Math.PI * 2;
      m.position.set(Math.cos(phase) * radius, baseY, Math.sin(phase) * radius);
      tierGroup.add(m);
      animatedProps.push({
        obj: m,
        kind: "mote",
        speed: (i % 2 === 0 ? 1 : -1) * (0.42 + (i % 3) * 0.14),
        baseY,
        phase,
        radius,
      });
    }

    // Horizontal pedestal rings (never cross the pet's body or face)
    const pedestalRingCount =
      tierIndex <= 1 ? 0 : tierIndex <= 3 ? 1 : tierIndex <= 6 ? 2 : 3;
    for (let r = 0; r < pedestalRingCount; r++) {
      const ringRadius = pedestalRingCount === 1 ? 1.16 : 1.14 + r * 0.09;
      const ringMesh = new Mesh(
        new TorusGeometry(ringRadius, 0.014, 10, 64),
        new MeshStandardMaterial({
          color: r % 2 === 0 ? pal.ringHex : pal.fillHex,
          emissive: pal.glowHex,
          emissiveIntensity: 0.24,
          roughness: 0.28,
          metalness: 0.78,
        }),
      );
      const ringY = 0.008 + r * 0.016;
      ringMesh.position.y = ringY;
      ringMesh.rotation.x = Math.PI / 2;
      tierGroup.add(ringMesh);
      animatedProps.push({
        obj: ringMesh,
        kind: "ring",
        speed: (r % 2 === 0 ? 1 : -1) * (0.35 + r * 0.1),
        baseY: ringY,
        phase: r * 1.1,
        radius: ringRadius,
      });
    }

    // Back sanctuary halo crest for Lv 5-9 (elevated cleanly above torso & clear of pedestal on 120-deg orbit)
    if (tierIndex >= 4) {
      const backHaloCount = tierIndex >= 7 ? 2 : 1;
      for (let h = 0; h < backHaloCount; h++) {
        const haloRadius = h === 0 ? 0.48 : 0.60;
        const backHalo = new Mesh(
          new TorusGeometry(haloRadius, 0.011, 10, 64),
          new MeshStandardMaterial({
            color: h === 0 ? pal.ringHex : pal.fillHex,
            emissive: pal.glowHex,
            emissiveIntensity: 0.34,
            roughness: 0.25,
            metalness: 0.82,
          }),
        );
        const haloY = Math.max(1.02, currentPetHeight * 0.72);
        const haloZ = species === "dark_emperor_dragon" ? -0.82 - h * 0.08 : -1.08 - h * 0.08;
        backHalo.position.set(0, haloY, haloZ);
        backHalo.rotation.x = h === 0 ? 0.08 : -0.06;
        tierGroup.add(backHalo);
        animatedProps.push({
          obj: backHalo,
          kind: "backHalo",
          speed: (h === 0 ? 1 : -1) * 0.32,
          baseY: haloY,
          phase: h * 0.8,
          radius: haloRadius,
        });
      }
    }

    // Pedestal rim crystals for Lv 4-9
    if (tierIndex >= 3) {
      const gemCount = tierIndex >= 6 ? 4 : 2;
      for (let g = 0; g < gemCount; g++) {
        const crystal = new Mesh(
          new OctahedronGeometry(0.085, 0),
          new MeshStandardMaterial({
            color: pal.fillHex,
            emissive: pal.glowHex,
            emissiveIntensity: 0.55,
            roughness: 0.16,
            metalness: 0.48,
          }),
        );
        const phase = (g / gemCount) * Math.PI * 2;
        crystal.position.set(Math.cos(phase) * 1.20, 0.20, Math.sin(phase) * 1.20);
        tierGroup.add(crystal);
        animatedProps.push({
          obj: crystal,
          kind: "crystal",
          speed: 0.48,
          baseY: 0.20,
          phase,
          radius: 1.20,
        });
      }
    }

    // Mythic crown halo floating cleanly ABOVE head for Lv 8-9
    if (tierIndex >= 7) {
      const crown = new Mesh(
        new TorusGeometry(0.28, 0.014, 10, 44),
        new MeshStandardMaterial({
          color: pal.ringHex,
          emissive: pal.glowHex,
          emissiveIntensity: 0.46,
          roughness: 0.2,
          metalness: 0.85,
        }),
      );
      crown.rotation.x = Math.PI / 2;
      const crownY = currentPetHeight + 0.14;
      crown.position.y = crownY;
      tierGroup.add(crown);
      animatedProps.push({
        obj: crown,
        kind: "crown",
        speed: 0.72,
        baseY: crownY,
        phase: 0,
        radius: 0,
      });
    }
  };

  rebuildTierProps(init.species, init.tierIndex, init.isLightTheme);

  const spawnSingleSprite = (
    worldPos: Vector3,
    tex: CanvasTexture,
    vel: Vector3,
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
    const mat = slot.sprite.material as SpriteMaterial;
    mat.map = tex;
    mat.opacity = 0;
    slot.sprite.position.copy(worldPos);
    slot.sprite.scale.setScalar(baseScale);
    slot.sprite.visible = true;
  };

  return {
    petAnchor,

    setAppearance(species: PetSpecies, tierIndex: number, isLightTheme: boolean) {
      const geometryChanged =
        currentAppearance.species !== species ||
        currentAppearance.tierIndex !== tierIndex;
      if (!geometryChanged && currentAppearance.isLightTheme === isLightTheme) {
        return;
      }
      currentAppearance = { species, tierIndex, isLightTheme };
      if (!geometryChanged) {
        applyThemeLighting(species, tierIndex, isLightTheme);
        return;
      }
      rebuildTierProps(species, tierIndex, isLightTheme);
    },

    setFraming(petHeight: number, contactShadowRadius: number) {
      const heightChanged = Math.abs(currentPetHeight - petHeight) > 0.02;
      currentPetHeight = petHeight;
      currentShadowRadius = contactShadowRadius;
      contactShadowMesh.scale.setScalar(contactShadowRadius);
      if (heightChanged) {
        rebuildTierProps(
          currentAppearance.species,
          currentAppearance.tierIndex,
          currentAppearance.isLightTheme,
        );
      }
    },

    spawnBurst(worldPos: Vector3, kind: "heart" | "sparkle" | "evolve") {
      const count = kind === "evolve" ? 12 : 8;
      const tex = kind === "heart" ? heartTex : sparkleTex;
      for (let i = 0; i < count; i++) {
        const side = i % 2 === 0 ? 1 : -1;
        const lane = Math.floor(i / 2);
        const lateral = (kind === "evolve" ? 0.90 : 0.84) + lane * 0.10 + Math.random() * 0.10;
        const vel = new Vector3(
          side * (0.28 + Math.random() * 0.28),
          0.78 + Math.random() * 0.45,
          -0.08 + (Math.random() - 0.5) * 0.12,
        );
        const jitterPos = new Vector3(
          side * lateral,
          Math.max(0.95, worldPos.y * 0.82 + 0.15 + lane * 0.14),
          -0.12 + (Math.random() - 0.5) * 0.14,
        );
        const scale = kind === "evolve" ? 0.25 : kind === "heart" ? 0.22 : 0.20;
        spawnSingleSprite(jitterPos, tex, vel, scale, 0.90 + Math.random() * 0.22);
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

    hasActiveTreat() {
      return activeTreat !== null;
    },

    update(
      delta: number,
      elapsed: number,
      mood: PetMood,
      excitement: number,
      reducedMotion: boolean,
      petHopY = 0,
    ) {
      underGlow.intensity = 0.42 + excitement * 0.72;
      sigilDisc.rotation.z = reducedMotion ? 0 : elapsed * 0.14;

      const hopFactor = Math.max(0, Math.min(1, petHopY / 0.45));
      contactShadowMesh.scale.setScalar(currentShadowRadius * (1 + hopFactor * 0.16));
      contactShadowMat.opacity =
        (currentAppearance.isLightTheme ? 0.56 : 0.84) * (1 - hopFactor * 0.55);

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
            prop.obj.rotation.z += delta * prop.speed;
          }
        } else if (prop.kind === "backHalo") {
          if (!reducedMotion) {
            prop.obj.rotation.z += delta * prop.speed;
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
          this.spawnBurst(new Vector3(0, 0.98, 0.16), "sparkle");
          cb();
        }
      }

      if (mood === "sleepy" && !reducedMotion) {
        sleepTimer += delta;
        if (sleepTimer >= 1.75) {
          sleepTimer = 0;
          spawnSingleSprite(
            new Vector3(0.24, 1.55, 0.2),
            sleepZTex,
            new Vector3(0.14, 0.65, 0.05),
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
              new Vector3(side * 0.92, Math.max(1.15, currentPetHeight * 0.88), -0.14),
              useHeart ? heartTex : sparkleTex,
              new Vector3(side * 0.18, 0.44, -0.04),
              0.15,
              1.3,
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
        (p.sprite.material as SpriteMaterial).opacity = fade;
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
      disposeScene(particleGroup, [sigilTex, contactShadowTex, heartTex, sparkleTex, sleepZTex]);
      scene.environment = null;
      envRT.dispose();
    },
  };
}
