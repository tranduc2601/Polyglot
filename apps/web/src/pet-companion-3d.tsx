import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { Heart, Sparkle } from "@phosphor-icons/react";
import type { PetMood, PetSpecies, PetStage } from "../../../packages/contracts/pet.js";
import { defaultTierForStage } from "./pet-evolution.js";
import { getEvolutionVisualMeta, getPetAssetPaths, PET_SPECIES_VISUAL } from "./pet-assets.js";

export interface PetCompanion3DProps {
  species: PetSpecies;
  stage: PetStage;
  mood: PetMood;
  evolutionTier?: number;
  feedPulse?: number;
  ariaLabel: string;
  onContextLost?: () => void;
}

const MOTE_COORDS = [
  { x: "12%", y: "18%", delay: "0s", dur: "4.6s", size: 6 },
  { x: "86%", y: "20%", delay: "0.9s", dur: "5.2s", size: 5 },
  { x: "16%", y: "80%", delay: "1.6s", dur: "4.9s", size: 7 },
  { x: "84%", y: "76%", delay: "2.3s", dur: "5.4s", size: 6 },
  { x: "50%", y: "8%", delay: "0.5s", dur: "4.4s", size: 5 },
  { x: "8%", y: "52%", delay: "1.9s", dur: "5.1s", size: 5 },
  { x: "91%", y: "48%", delay: "2.7s", dur: "4.7s", size: 6 },
  { x: "52%", y: "91%", delay: "1.2s", dur: "5.5s", size: 5 },
];

export function PetCompanion3D({
  species,
  stage,
  mood,
  evolutionTier,
  feedPulse = 0,
  ariaLabel,
  onContextLost: _onContextLost,
}: PetCompanion3DProps) {
  const resolvedTier = evolutionTier ?? defaultTierForStage(stage);
  const assets = getPetAssetPaths("3d", species, stage);
  const palette = PET_SPECIES_VISUAL[species];
  const evo = getEvolutionVisualMeta(resolvedTier);

  const stageRef = useRef<HTMLDivElement>(null);
  const dragOriginRef = useRef<{ x: number; y: number } | null>(null);
  const petTimerRef = useRef<number | null>(null);
  const feedTimerRef = useRef<number | null>(null);
  const prevFeedRef = useRef(feedPulse);

  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 35 });
  const [isPetted, setIsPetted] = useState(false);
  const [petCount, setPetCount] = useState(0);
  const [isFed, setIsFed] = useState(false);

  useEffect(() => {
    return () => {
      if (petTimerRef.current !== null) window.clearTimeout(petTimerRef.current);
      if (feedTimerRef.current !== null) window.clearTimeout(feedTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (feedPulse > prevFeedRef.current) {
      setIsFed(true);
      if (feedTimerRef.current !== null) window.clearTimeout(feedTimerRef.current);
      feedTimerRef.current = window.setTimeout(() => setIsFed(false), 1100);
    }
    prevFeedRef.current = feedPulse;
  }, [feedPulse]);

  const triggerPetReaction = () => {
    setPetCount((c) => c + 1);
    setIsPetted(true);
    if (petTimerRef.current !== null) window.clearTimeout(petTimerRef.current);
    petTimerRef.current = window.setTimeout(() => setIsPetted(false), 820);
  };

  const updateTiltFromClient = (clientX: number, clientY: number) => {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = Math.min(1, Math.max(0, (clientX - rect.left) / Math.max(rect.width, 1)));
    const py = Math.min(1, Math.max(0, (clientY - rect.top) / Math.max(rect.height, 1)));
    const ry = Number(((px - 0.5) * 22).toFixed(2));
    const rx = Number(((0.5 - py) * 18).toFixed(2));
    setTilt({
      rx,
      ry,
      gx: Math.round(px * 100),
      gy: Math.round(py * 100),
    });
  };

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    dragOriginRef.current = { x: e.clientX, y: e.clientY };
    updateTiltFromClient(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    updateTiltFromClient(e.clientX, e.clientY);
  };

  const handlePointerUp = (e: PointerEvent<HTMLDivElement>) => {
    const start = dragOriginRef.current;
    dragOriginRef.current = null;
    if (!start) return;
    const dist = Math.hypot(e.clientX - start.x, e.clientY - start.y);
    if (dist < 10) {
      triggerPetReaction();
    }
  };

  const handlePointerLeave = () => {
    dragOriginRef.current = null;
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 35 });
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowLeft") {
      setTilt((t) => ({ ...t, ry: Math.max(-13, t.ry - 3.5) }));
      e.preventDefault();
    } else if (e.key === "ArrowRight") {
      setTilt((t) => ({ ...t, ry: Math.min(13, t.ry + 3.5) }));
      e.preventDefault();
    } else if (e.key === "ArrowUp") {
      setTilt((t) => ({ ...t, rx: Math.min(11, t.rx + 3) }));
      e.preventDefault();
    } else if (e.key === "ArrowDown") {
      setTilt((t) => ({ ...t, rx: Math.max(-11, t.rx - 3) }));
      e.preventDefault();
    } else if (e.key === "Home") {
      setTilt({ rx: 0, ry: 0, gx: 50, gy: 35 });
      e.preventDefault();
    } else if (e.key === "Enter" || e.key === " ") {
      triggerPetReaction();
      e.preventDefault();
    }
  };

  const vars = {
    "--pet-rx": `${tilt.rx}deg`,
    "--pet-ry": `${tilt.ry}deg`,
    "--pet-gx": `${tilt.gx}%`,
    "--pet-gy": `${tilt.gy}%`,
    "--pet-aura": palette.aura,
    "--pet-ring": palette.ring,
    "--pet-rim": palette.rim,
    "--pet-glow": palette.glow,
    "--pet-mote": palette.mote,
    "--pet-aura-opacity": evo.auraOpacity,
  } as CSSProperties;

  return (
    <div
      ref={stageRef}
      className={`pet-3d-viewport pet-diorama-3d is-mood-${mood} ${isPetted ? "is-petted" : ""} ${isFed ? "is-fed" : ""} ${evo.mythic ? "is-mythic" : ""}`}
      data-testid="pet-3d-viewport"
      data-species={species}
      data-stage={stage}
      data-mood={mood}
      data-tier={resolvedTier}
      role="img"
      aria-label={ariaLabel}
      tabIndex={0}
      style={vars}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerLeave}
      onPointerLeave={handlePointerLeave}
      onKeyDown={handleKeyDown}
    >
      <div className="pet-diorama-aura" aria-hidden="true" />
      <div className="pet-diorama-card">
        {evo.ringCount >= 1 && <span className="pet-diorama-ring is-ring-1" aria-hidden="true" />}
        {evo.ringCount >= 2 && <span className="pet-diorama-ring is-ring-2" aria-hidden="true" />}
        {evo.ringCount >= 3 && <span className="pet-diorama-ring is-ring-3" aria-hidden="true" />}

        <div className="pet-diorama-frame">
          <picture className="pet-diorama-picture">
            <source srcSet={assets.webp} type="image/webp" />
            <img
              className="pet-diorama-art"
              src={assets.png}
              alt={ariaLabel}
              width={512}
              height={512}
              decoding="async"
              draggable={false}
            />
          </picture>
          <div className="pet-diorama-glare" aria-hidden="true" />
        </div>

        <div className="pet-diorama-motes" aria-hidden="true">
          {MOTE_COORDS.slice(0, evo.moteCount).map((m, idx) => (
            <span
              key={idx}
              className="pet-diorama-mote"
              style={
                {
                  left: m.x,
                  top: m.y,
                  width: `${m.size}px`,
                  height: `${m.size}px`,
                  animationDelay: m.delay,
                  animationDuration: m.dur,
                } as CSSProperties
              }
            />
          ))}
        </div>

        {mood === "sleepy" && (
          <span className="pet-diorama-sleep" aria-hidden="true">
            z z
          </span>
        )}

        {(isPetted || isFed) && (
          <div key={petCount + feedPulse * 100} className="pet-diorama-burst" aria-hidden="true">
            {isFed ? (
              <Sparkle size={22} weight="fill" />
            ) : (
              <Heart size={20} weight="fill" />
            )}
          </div>
        )}
      </div>
    </div>
  );
}
