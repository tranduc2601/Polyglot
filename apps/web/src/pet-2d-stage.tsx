import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { HeartIcon as Heart } from "@phosphor-icons/react/dist/icons/Heart";
import { SparkleIcon as Sparkle } from "@phosphor-icons/react/dist/icons/Sparkle";
import type { PetMood, PetSpecies, PetStage } from "../../../packages/contracts/pet.js";
import { defaultTierForStage } from "./pet-evolution.js";
import { getEvolutionVisualMeta, getPetAssetPaths, PET_SPECIES_VISUAL } from "./pet-assets.js";

export interface Pet2DStageProps {
  species: PetSpecies;
  stage: PetStage;
  mood: PetMood;
  size?: number;
  animatePulse?: boolean;
  evolutionTier?: number;
  interactive?: boolean;
}

export function Pet2DStage({
  species,
  stage,
  mood,
  size = 200,
  animatePulse = false,
  evolutionTier,
  interactive = true,
}: Pet2DStageProps) {
  const tier = evolutionTier ?? defaultTierForStage(stage);
  const assets = getPetAssetPaths("2d", species, stage);
  const palette = PET_SPECIES_VISUAL[species];
  const evo = getEvolutionVisualMeta(tier);

  const compact = size <= 120;
  const [patCount, setPatCount] = useState(0);
  const [isHappy, setIsHappy] = useState(false);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const triggerPat = () => {
    if (!interactive) return;
    setPatCount((c) => c + 1);
    setIsHappy(true);
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setIsHappy(false), 780);
  };

  const handleMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!interactive || compact) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / Math.max(rect.width, 1) - 0.5;
    const py = (e.clientY - rect.top) / Math.max(rect.height, 1) - 0.5;
    setTilt({
      rx: Number((-py * 10).toFixed(2)),
      ry: Number((px * 12).toFixed(2)),
    });
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!interactive) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      triggerPat();
    }
  };

  const frameSize = Math.max(64, size);
  const vars = {
    width: `min(${frameSize}px, 100%)`,
    aspectRatio: "1 / 1",
    borderRadius: compact ? "16px" : "22px",
    "--pet-rx": `${tilt.rx}deg`,
    "--pet-ry": `${tilt.ry}deg`,
    "--pet-aura": palette.aura,
    "--pet-ring": palette.ring,
    "--pet-rim": palette.rim,
    "--pet-glow": palette.glow,
    "--pet-aura-opacity": evo.auraOpacity,
  } as CSSProperties;

  return (
    <div
      className={`pet-storybook-2d is-mood-${mood} ${compact ? "is-compact" : "is-stage"} ${isHappy ? "is-petted" : ""} ${animatePulse ? "is-pulsing" : ""} ${evo.mythic ? "is-mythic" : ""}`}
      data-species={species}
      data-stage={stage}
      data-mood={mood}
      data-tier={tier}
      style={vars}
      role={interactive ? "button" : undefined}
      tabIndex={interactive ? 0 : undefined}
      aria-label={interactive ? `${species} ${stage} (${mood})` : undefined}
      onClick={triggerPat}
      onPointerMove={handleMove}
      onPointerLeave={() => setTilt({ rx: 0, ry: 0 })}
      onKeyDown={handleKeyDown}
    >
      <div className="pet-storybook-frame">
        <picture className="pet-storybook-picture">
          <source srcSet={assets.webp} type="image/webp" />
          <img
            className="pet-storybook-art"
            src={assets.png}
            alt={`${species} ${stage}`}
            width={512}
            height={512}
            decoding="async"
            draggable={false}
          />
        </picture>
        {!compact && <div className="pet-storybook-vignette" aria-hidden="true" />}
      </div>

      {!compact && evo.ringCount >= 1 && (
        <span className="pet-storybook-halo" aria-hidden="true" />
      )}

      {!compact && mood === "sleepy" && (
        <span className="pet-diorama-sleep" aria-hidden="true">
          z z
        </span>
      )}

      {!compact && (isHappy || animatePulse) && (
        <div key={patCount} className="pet-diorama-burst" aria-hidden="true">
          {animatePulse && !isHappy ? <Sparkle size={20} weight="fill" /> : <Heart size={18} weight="fill" />}
        </div>
      )}
    </div>
  );
}
