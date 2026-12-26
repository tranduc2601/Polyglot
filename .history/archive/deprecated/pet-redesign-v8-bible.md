---
status: deprecated
owner: design-3d
last_verified: 2026-12-19
superseded_by: docs/design/3d-and-pet-assets.md
---

# Polyglot Pet Redesign v8 — Master Benchmark Audit, Identity Bible & Production Pipeline

> **DEPRECATED:** Quy chuẩn vận hành tài nguyên 3D, manifest và quy trình đồng bộ Pet hiện hành được duy trì tập trung tại [Tài nguyên 3D, Pet & assets:sync](3d-and-pet-assets.md). Tài liệu v8 Bible này giữ lại làm hồ sơ thiết kế gốc (historical benchmark reference).

**Historical Benchmark Reference:** `dragon_dark_emperor_v8_master.glb` (`newpet/dragon_dark_emperor_v8_master.blend`)  
**Target Species Replaced:** `astra_fox` (Astral Kitsune), `celestial_owl` (Astrolabe Sentinel), `ink_dragon` (Sumi-e Calligraphy Dragon)

---

## 1. Master Benchmark Audit (`dragon_dark_emperor_v8_master.glb`)

All metrics below were directly measured from `dragon_dark_emperor_v8_master.glb`, `newpet/dragon_dark_emperor_v8_master.blend`, and `outputs/polyglot-platform` source files on `2026-12-17`.

| Metric | Measured Benchmark Value | Requirement for New Master Pets |
|---|---|---|
| **Container & Version** | glTF 2.0 binary (`.glb`), `13,338,336` bytes (`12.72 MiB`) | glTF 2.0 binary, `100 KB .. <= 20,000,000 B` |
| **Generator** | `Khronos glTF Blender I/O v5.3.43` | Blender `5.3.1` glTF 2.0 exporter |
| **CSP / Extensions** | `extensionsUsed: []`, `extensionsRequired: []`, 0 external URIs | `extensionsUsed: []`, zero Draco/Meshopt/BasisU, all buffers/images embedded |
| **Mesh & Primitives** | 1 mesh (`geometry_0`), 2 primitives (`Material_0` + `Dragon_Oral_PBR_Mat`) | `>= 1` mesh, split material primitives where oral/armor/emissive contrast benefits |
| **Polycount** | `41,534` vertices / `63,399` triangles (`55,535` body + `7,864` mouth/jaw) | `>= 20,000` triangles (`35,000–68,000` target), `0` NaN/Inf, `0` degenerate tris |
| **Vertex Attributes** | `POSITION`, `NORMAL`, `TEXCOORD_0`, `JOINTS_0`, `WEIGHTS_0` | All 5 attributes present on all skinned primitives |
| **Bounding Box (Rest)** | `min=[-0.9894, 0.0000, -1.0003]`, `max=[0.9848, 1.8737, 0.9953]`, `size=1.9742 x 1.8737 x 1.9956` | Facing `+Z` in glTF (`-Y` in Blender), `height >= 1.50`, centered in `X/Z`, `minY == 0.0` |
| **Grounding (`minY`)** | `0.00000` in rest pose AND across `0%/25%/50%/75%/100%` of `Idle`, `Pet`, `Play` | `|minY| <= 0.002` in rest pose AND across all animated keyframes (`0.0` exact target) |
| **PBR Maps (`Material_0`)** | 4x `2048x2048` RGB PNGs: BaseColor (`1.40 MB`), Normal (`4.70 MB`), packed ORM (`4.07 MB`), Emissive (`13.35 KB`) | `>= 1` material with BaseColor + Normal + MetallicRoughness + non-zero Emissive texture (`2048x2048` target) |
| **Oral / Accent Mat** | `Dragon_Oral_PBR_Mat`: 3x `512x512` RGB PNGs (`basecolor`, `normal` scale `0.85`, `roughness`, `metallicFactor: 0`) | Separate oral/beak/metal material where applicable for crisp roughness/metalness contrast |
| **Emissive Eye Check** | `Image_1` (`2048x2048`): `257` pixels `> 5` (`0.006%`), `maxRGB=[248, 211, 110]`, `emissiveFactor=[1,1,1]` | Non-zero embedded `emissiveTexture` (`> 0` pixels `> 5`) mapped cleanly to eyes/accents |
| **Skeletal Rig** | `DarkDragon_Rig`: `15` joints (`Root`, `Chest`, `NeckMid`, `Neck`, `Head`, `Jaw`, `Wing_L_1..3`, `Wing_R_1..3`, `Tail_1..3`) | `>= 15` named joints (`16–22` species-tailored joints), clean parent hierarchy |
| **Animation Clips** | `Idle` (`4.0000s`, 97 keys), `Pet` (`3.5833s`, 87 keys), `Play` (`3.0000s`, 73 keys), 45 channels each @ 24 fps | Exact names `Idle`, `Play`, `Pet` (`duration > 0.5s`, `>= 2` keyframes, `0` NaN/Inf, loops cleanly on `Idle`) |

---

## 2. Existing Repo Setup & Legacy-to-Master Mapping (`outputs/polyglot-platform`)

### 2.1 Runtime Wiring Audit
- **`apps/web/public/pets/models/manifest.json`**: Lists `16` entries (`4 species x 4 stages`: `egg`, `hatchling`, `scholar`, `guardian`).
  - `dark_emperor_dragon-{egg,hatchling,scholar,guardian}` all map to `"file": "dragon_dark_emperor_v8_master.glb"` with `"qualityTier": "master"` and `"animations": ["Idle", "Pet", "Play"]`.
  - Legacy `astra_fox`, `celestial_owl`, `ink_dragon` currently map to 12 separate unrigged static TRELLIS GLBs (`11,104..48,401` tris, `469 KB..1.37 MB`, `skins: 0`, `animations: 0`, single chalky material).
- **`apps/web/src/pet-assets.ts`**:
  - `getPetModelPath(species, stage)` returns `"/pets/models/dragon_dark_emperor_v8_master.glb"` for `dark_emperor_dragon` (all 4 stages) and `"/pets/models/${species}-${stage}.glb"` for the other 3 species.
  - `PET_3D_DEFAULT_CLIP_MAP`: `idle -> ["idle", ...]`, `pet -> ["pet", ...]`, `play -> ["play", ...]`, `eat -> ["eat", ..., "pet"]`, `sleep -> ["sleep", ..., "idle"]`, `evolve -> ["evolve", ..., "play"]`.
- **`apps/web/src/pet-3d-loader.ts` & `pet-3d-shader.ts`**:
  - Uses CSP-safe `THREE.TextureLoader` (HTMLImageElement, never `ImageBitmapLoader`).
  - `patchPetOrganicMaterial` detects `hasAuthoredPbr = Boolean(std.roughnessMap || std.metalnessMap || std.emissiveMap)`. When true, it preserves authored roughness/metalness, sets `envMapIntensity = 1.05`, and boosts `emissiveIntensity >= 1.35`.
- **`apps/web/src/pet-companion-3d.tsx`**:
  - When `loadedRef.current.hasSkeletalAnimation` is true, disables rigid-body squash/stretch (`petAnchor.position=(0,0,0), scale=(1,1,1)`) and drives skeletal clips + subtle head look yaw (`uHeadYaw * 0.35`).
  - **Important Bug/Polish Note for Prompt 7:** Currently `renderFrame` calls `getPet3DEyeSpec(species, stage)` unconditionally and feeds it to `syncPetShaderUniforms`. Once `astra_fox`, `celestial_owl`, and `ink_dragon` have authored emissive eye textures + skeletal animation, `pet-companion-3d.tsx` MUST pass `null` for `eyeSpec` when `loadedRef.current?.hasSkeletalAnimation` is true so the procedural shader eye circles do not paint over the sculpted 3D emissive eyes.

### 2.2 Locked Base Test Contracts (DO NOT BREAK)
1. **`tests/pet-true-3d.test.ts` (`TRUE3D-01`, `TRUE3D-04`, `TRUE3D-06`):**
   - `TRUE3D-01` & `TRUE3D-06` assert `getPetModelPath(species, stage) === "/pets/models/${species}-${stage}.glb"` and `manifest.models[key].file === "${key}.glb"` for `astra_fox`, `celestial_owl`, and `ink_dragon` across all 4 stages (`egg`, `hatchling`, `scholar`, `guardian`).
   - `TRUE3D-04` enforces on any entry with `"qualityTier": "master"`: `bytes <= 20_000_000`, `emissiveTexture` present, `skins.joints.length >= 15`, and clips `["Idle", "Pet", "Play"]`.
   - `TRUE3D-06` skips the strict `PET_MODEL_HEIGHT_BY_STAGE[stage]` check when `qualityTier === "master"` and only checks `height >= 1.5`.
   - **Legacy 4-Stage Mapping Rule:** Per-user locked test contract, keep `manifest.json` keys `${species}-${stage}` pointing to `${species}-${stage}.glb` (or only update `pet-assets.ts` if base tests are explicitly unlocked). For `hatchling`/`scholar`/`guardian` (and `egg` if unified like `dark_emperor_dragon`, or keep/upgrade stage-scaled variants), every shipped master `.glb` file referenced by a `"qualityTier": "master"` entry MUST pass `verify_glb.py` independently.
2. **`tests/ui-glass-dock-pet-polish.test.ts` (`UX5-07`):**
   - Asserts `Object.keys(PET_3D_EYE_SPECS).length === 9` and checks iris hexes against banned amber hexes. Keep all 9 entries in `pet-3d-eyes.ts` intact; suppress shader eye overlay dynamically at runtime via `hasSkeletalAnimation` in `pet-companion-3d.tsx`.
3. **Banned Amber Hexes (`TRUE3D-01`, `TRUE3D-05`, `UX5-07`):**
   - `#F59E0B`, `#D97706`, `#FBBF24`, `#FCD34D` are strictly banned in `apps/web/src/pet-*.ts` and CSS. Use safe antique-brass / warm-gold hexes (`#C9A45C`, `#E8B84B`, `#F0CA6E`) for `celestial_owl` lighting/eyes/CSS.

---

## 3. Anti-Slop Visual Direction Rules (Mandatory)

1. **Banned AI Figurine Clichés:**
   - **NO** porcelain/marshmallow cloud bases or cloud tufts glued around paws.
   - **NO** generic floating golden angel halos behind heads.
   - **NO** identical held crystal orbs/spheres in front of chests.
   - **NO** soft clay symmetry (sculpted hair/fur/feathers/scales must have crisp directional edge flow and asymmetric silhouette interest).
   - **NO** uniform `roughness: 1.0` chalky materials (must separate matte fur/feathers from satin lacquer/jade and brushed metal).
   - **NO** fused blobs for tails, wings, ears, or coils (each tail, primary feather tier, ear tuft, antler tine, and whisker must read cleanly in 360-degree silhouette).
2. **Material Contrast Standard:**
   - Every species must pair **at least 3 distinct PBR roughness/metalness regimes**: matte-organic (`0.72–0.90` fur/feathers), satin-lacquer or jade (`0.22–0.46` scales/claws/beak), and brushed metal (`metalness 0.80–0.90, roughness 0.22–0.32` armor/collar/antlers), plus focused emissive catchlights (`emissiveFactor [1,1,1]`, >0 non-zero emissive pixels).
3. **Grounding Standard:**
   - Every pet stands/coils naturally on the sanctuary dais with **zero floating gaps** and **zero ground penetration** (`minY == 0.000` in rest and throughout `Idle`, `Play`, and `Pet`).

---

## 4. Three Distinct High-Appeal Pet Identities

### 4.1 `astra_fox` — Astral Kitsune (Agile Celestial Spirit Fox)
- **Silhouette & Stance:** Lithe quadruped fox in an alert, nimble **4-paw stance** (`minY = 0.0` across all 4 paw pads; NO sitting clay blob, NO cloud pedestal). Sharp tapered fox muzzle with articulated lower jaw, sleek arched neck, deep chest fur ruff, and **3 distinct separated layered tails** sweeping outward in asymmetric S-curves (never merged into a single pillow).
- **Proportions & Features:**
  - Head-to-body ratio `~1:2.1`; large expressive tufted fox ears (`Ear_L`, `Ear_R`) angled slightly asymmetrically with delicate inner nebula luminescence.
  - **Woven Astral Ribbon Collar:** Sculpted dark-indigo braided cord collar with brushed silver-gold clasp medallion sitting cleanly on the collarbone (replaces generic floating ring/halo).
  - **Eyes:** Almond-shaped predatory/playful fox eyes with glowing sapphire-cyan emissive iris + vertical slit/crescent catchlight (`#38BDF8` / `#7CE8FF`, zero dead black sockets).
- **PBR Palette:**
  - Dorsal pelt & ear tips: Deep Obsidian-Indigo (`#14192E`, `roughness 0.74–0.86`, `metalness 0.0`, directional normal fur strokes).
  - Cheek ruffs, chest mane, paw socks, tail tips: Silver-Ivory (`#E6ECF8`, `roughness 0.68–0.80`).
  - Collar clasp & celestial trim: Brushed Pale Gold/Platinum (`#D8C38A`, `metalness 0.82`, `roughness 0.26`).
  - Paw pads & nose: Dark satin obsidian (`#1E2233`, `roughness 0.36`).
  - Emissive: Eyes (`#38BDF8` / `#93E5FF`) + subtle inner-ear astral veins (`#5B7CFA` at 35% intensity).
- **Skeletal Rig (`AstraFox_Rig`, 20 joints):**
  `Root` -> `Spine` -> `Chest` -> `Neck` -> `Head` -> (`Jaw`, `Ear_L_1` -> `Ear_L_2`, `Ear_R_1` -> `Ear_R_2`); `Root` -> (`Tail_C_1` -> `Tail_C_2`, `Tail_L_1` -> `Tail_L_2`, `Tail_R_1` -> `Tail_R_2`); `Chest` -> (`Leg_FL`, `Leg_FR`); `Root` -> (`Leg_BL`, `Leg_BR`) *(leg anchors keep paws grounded at `Y=0` during chest/spine motion)*.
- **Animation Clips (`24 fps`):**
  - `Idle` (`4.0s`, 97 keys): Alert ribcage breath, asymmetric ear twitch (`Ear_L` flick at `1.2s`, `Ear_R` micro-tilt at `2.6s`), staggered figure-8 sway across all 3 tails; paws remain locked at `minY=0`.
  - `Play` (`3.0s`, 73 keys): Playful low front-pounce bow + lively 360/arc torso twist, wide-fanned 3 tails, happy open `Jaw` grin, perky forward ears; at least one paw stays at `minY=0` at every frame.
  - `Pet` (`3.5s`, 85 keys): Affectionate cheek/head lean (`+14 deg` roll), relaxed lowered ears, rhythmic warm wag of all 3 tails, gentle happy jaw breath.

### 4.2 `celestial_owl` — Astrolabe Sentinel (Regal Astronomical Owl)
- **Silhouette & Stance:** Upright, proud owl sentinel grounded firmly on **sculpted antique-bronze talons** (`minY = 0.0` at talon soles/claws). Layered sculpted plumage tiers (brow facial disc, overlapping chest feather scallops, layered primary/secondary wing feathers, fanned tail feathers) framed by asymmetric **brushed antique-brass astrolabe shoulder pauldrons & crescent brow crest** (never a floating angel halo).
- **Proportions & Features:**
  - Broad horned-owl facial disc (`width ~1.55`, `height ~1.88`) with prominent articulated brass-rimmed brow arcs (`Brow_L`, `Brow_R`) and hooked **articulated beak** (`Beak_Upper` + `Beak_Lower`).
  - **Articulated Primary Wings:** Multi-joint folded wings (`Wing_L_1..3`, `Wing_R_1..3`) with distinct sculpted primary flight feathers capable of dramatic 130-degree wide flare in `Play`.
  - **Eyes:** Large deeply recessed round sentinel eyes with warm glowing **amber-gold emissive irises** (`#E8B84B` / `#F5D06B` — strictly avoiding banned `#F59E0B/#FBBF24`) and crisp dark pupil + catchlight ring.
- **PBR Palette:**
  - Mantle, wing coverts, primaries: Midnight-Indigo (`#151E3B`, `roughness 0.78–0.90`, `metalness 0.0`, sculpted barbule normal detail).
  - Facial disc & chest plumage: Warm Ivory-Parchment (`#ECE9DF`, `roughness 0.74–0.86`, subtle slate feather tips `#4A5678`).
  - Astrolabe shoulder/brow armor & talons: Brushed Antique Brass (`#B8934A` / `#C9A760`, `metalness 0.88`, `roughness 0.24–0.32`, engraved tick normal map) — high specular contrast against matte feathers.
  - Beak: Dark polished horn (`#232630`, `roughness 0.28`, `metalness 0.08`).
  - Emissive: Amber-gold irises (`#E8B84B`, `emissiveFactor [1,1,1]`) + tiny engraved astrolabe star pips on pauldrons (`#7DD3FC` subtle).
- **Skeletal Rig (`CelestialOwl_Rig`, 16 joints):**
  `Root` -> `Pelvis` -> `Chest` -> `Neck` -> `Head` -> (`Beak_Lower`, `Brow_L`, `Brow_R`); `Chest` -> (`Wing_L_1` -> `Wing_L_2` -> `Wing_L_3`, `Wing_R_1` -> `Wing_R_2` -> `Wing_R_3`); `Pelvis` -> (`Tail_1` -> `Tail_2`).
- **Animation Clips (`24 fps`):**
  - `Idle` (`4.0s`, 97 keys): Signature crisp owl head-tilt & horizontal scan (`+18 deg` snap-hold -> `-15 deg` scan), steady chest breath, subtle brow micro-shift, folded wing settle.
  - `Play` (`3.0s`, 73 keys): Dramatic wide `Wing_L/R` extension & upward flare, chest puff, proud hoot with `Beak_Lower` opening `22 deg`, tail fan balance; talons remain anchored at `minY=0`.
  - `Pet` (`3.5s`, 85 keys): Cozy vertical chest fluff-bounce, warm affectionate `16 deg` head tilt, relaxed softened brows, gentle wing tuck.

### 4.3 `ink_dragon` — Sumi-e Calligraphy Dragon (Eastern Jade-Lacquer Lung)
- **Silhouette & Stance:** Sleek, **wingless** Eastern lung dragon in an elegant vertical-rising **sinuous S-coil** anchored solidly at `minY = 0.0` on its lower body coil + calligraphy tail tuft (clear visual counterpart to Western winged `dark_emperor_dragon`; zero held orb, zero porcelain cloud base).
- **Proportions & Features:**
  - Long serpentine torso tapering smoothly into a wispy calligraphy brush-tail tuft; rhythmic dorsal **calligraphy ink-fin tendrils** along spine and elbows.
  - **Sculpted Eastern Dragon Head:** Long snout, articulated lower jaw (`Jaw`), twin flowing **curved whiskers** (`Whisker_L_1..2`, `Whisker_R_1..2`), and **branching brushed-gold antlers** (`#D4B36A`) sweeping cleanly backward.
  - **Eyes:** Focused serpentine eyes with luminous celadon-jade emissive glow (`#5EEAD4`) and crisp dark slit pupil.
- **PBR Palette:**
  - Dorsal carapace & spine ridges: Sumi-Ink Black Lacquer (`#11151B`, `roughness 0.22–0.30`, `metalness 0.12`, crisp scale normal relief).
  - Ventral belly plates & flank scales: Satin Celadon-Jade (`#5FB39A` / `#8AD4BC`, `roughness 0.36–0.46`, `metalness 0.04`).
  - Seal stamps / fin tips / inner mouth accents: Vermilion Red Seal (`#C8372D`, `roughness 0.42`, `metalness 0.0`).
  - Branching antlers & claw tips: Brushed Gold (`#D4B36A`, `metalness 0.88`, `roughness 0.26`).
  - Emissive: Jade-cyan eyes (`#5EEAD4`) + subtle ink-rune gleam along dorsal fin tips (`#34D399` at 25%).
- **Skeletal Rig (`InkDragon_Rig`, 18 joints):**
  `Root` -> `Coil_Lower` -> `Coil_Mid` -> `Coil_Upper` -> `Neck_1` -> `Neck_2` -> `Head` -> (`Jaw`, `Whisker_L_1` -> `Whisker_L_2`, `Whisker_R_1` -> `Whisker_R_2`); `Coil_Lower` -> (`Tail_1` -> `Tail_2` -> `Tail_3`); `Coil_Mid` -> `DorsalFin_1`; `Coil_Upper` -> `DorsalFin_2`.
- **Animation Clips (`24 fps`):**
  - `Idle` (`4.0s`, 97 keys): Continuous traveling serpentine S-wave along `Coil_Mid -> Neck_2`, floating whisker drift, gentle fin undulation, lower coil & tail tip planted at `minY=0`.
  - `Play` (`3.0s`, 73 keys): Energetic coiling spiral surge (torso rises/twists without lifting base coil off `minY=0`), spirited `Jaw` roar (`28 deg`), flared whiskers, whipping tail tuft.
  - `Pet` (`3.5s`, 85 keys): Affectionate upper-coil nuzzle dip toward viewer, soft closed/smiling jaw, rhythmic calligraphy fin & whisker shimmer.

---

## 5. Chosen Production Pipeline for Prompts 2–7

**Strict Craft Rule:** NEVER generate primitive Three.js boxes/spheres or raw low-roughness TRELLIS blobs. Every asset must match or exceed `dragon_dark_emperor_v8_master.glb`.

1. **Stage 1 — Multi-View Concept & Turnaround (`image-generator` / Nano Banana):**
   - Generate 16:9 4-view studio turnaround sheets (`FRONT`, `LEFT PROFILE`, `BACK`, `RIGHT PROFILE` on dark neutral studio ground, matching `newpet/dark-dragon-emperor-sheet.png`) + close-up face sheet per species, rejecting any porcelain clouds, angel halos, orbs, or merged appendages.
2. **Stage 2 — High-Detail 3D Sculpt & Base PBR Mesh:**
   - **Primary path (when Blender MCP `localhost:9876` is live):** Update addon via `uvx mcp-for-blender install-addon`, start Blender 5.3.1 MCP server, and invoke `generate_3d` (`provider="auto"` -> Hyper3D/Meshy/Tripo/Hunyuan3D at `quality="high"`) seeded from the verified turnaround/front images.
   - **Local fallback (if `localhost:9876` is offline):** Import user-supplied high-res PBR `.glb` from `newpet/` OR run deterministic headless Blender `5.3.1` (`<blender-install-dir>/blender.exe`) high-resolution multi-part subsurf/sculpt/remesh + Cycles procedural PBR bake (`2048x2048` BaseColor, Normal, ORM, Emissive).
3. **Stage 3 — Blender `5.3.1` Master Finishing (Headless Python or MCP):**
   - Separate/refine articulated parts (jaw/beak, 3 fox tails, owl wing feathers & brass armor, ink-dragon whiskers/antlers/fins), bake/verify `2048x2048` PBR + dedicated emissive eye texture, bind species-specific `>=15`-joint armature with grounded `minY == 0.0`, author 24 fps `Idle` / `Play` / `Pet` NLA clips, export CSP-safe `.glb` (`extensionsUsed: []`, `<= 20 MB`).
4. **Stage 4 — Hang-Proof Automated QA & Visual Gate:**
   - Run `python -u .tmp/pet-redesign/verify_glb.py <glb> --log .tmp/pet-redesign/logs/<step>.log` (must exit `0`).
   - Run `python -u .tmp/pet-redesign/render_6views.py <glb> --out .tmp/pet-redesign/renders/<species>_6views.png --log ...` (must exit `0` and pass visual inspection of all 6 views: Front, 3/4, Side, Back, CloseUp-Face, Peak-Play).
   - Wire validated `.glb`s into `outputs/polyglot-platform`, fix eye-shader overlap on skeletal models in `pet-companion-3d.tsx`, and verify `npm test` + live Chrome WebGL screenshots.
