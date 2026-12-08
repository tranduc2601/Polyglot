import React, { useEffect, useId, useState } from "react";

export interface LivingFlameEffectProps {
  streakDays?: number;
  size?: "xs" | "sm" | "md" | "lg";
  label?: string;
  locale?: "vi" | "en" | "zh";
  ariaLabel?: string;
  showNumber?: boolean;
  className?: string;
}

export const LivingFlameEffect: React.FC<LivingFlameEffectProps> = ({
  streakDays = 0,
  size = "md",
  label,
  locale = "en",
  ariaLabel,
  showNumber = true,
  className = "",
}) => {
  const [reducedMotion, setReducedMotion] = useState(false);
  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReducedMotion(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  const rawId = useId();
  // Sanitize id for SVG references (avoid colons in CSS selector / url references)
  const filterId = `living-flame-noise-${rawId.replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const bodyGradId = `flame-body-grad-${rawId.replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const coreGradId = `flame-core-grad-${rawId.replace(/[^a-zA-Z0-9_-]/g, "")}`;

  const defaultAria =
    ariaLabel ??
    (locale === "vi"
      ? `${streakDays} ngày học liên tiếp`
      : locale === "zh"
        ? `连续学习 ${streakDays} 天`
        : `${streakDays} days streak`);

  const dimensions = {
    xs: { w: 16, h: 20 },
    sm: { w: 20, h: 25 },
    md: { w: 28, h: 35 },
    lg: { w: 38, h: 48 },
  }[size];

  return (
    <span
      className={`living-flame-container living-flame-${size} ${className}`}
      aria-label={defaultAria}
      role="img"
    >
      {/* Outer ambient heat aura */}
      <span className="flame-aura" aria-hidden="true" />

      {/* Animated Multi-Layer SVG Flame */}
      <svg
        className="living-flame-svg"
        width={dimensions.w}
        height={dimensions.h}
        viewBox="0 0 32 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <defs>
          {/* Main outer body gradient: Crimson-Rose */}
          <linearGradient id={bodyGradId} x1="16" y1="40" x2="16" y2="2" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#BE123C" />
            <stop offset="45%" stopColor="#E11D48" />
            <stop offset="85%" stopColor="#F43F5E" />
            <stop offset="100%" stopColor="#FDA4AF" />
          </linearGradient>

          {/* Core flame gradient: Luminous Rose-White */}
          <linearGradient id={coreGradId} x1="16" y1="36" x2="16" y2="12" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#F43F5E" />
            <stop offset="40%" stopColor="#FECDD3" />
            <stop offset="100%" stopColor="#FFF1F2" />
          </linearGradient>

          {/* Organic turbulence & displacement filter */}
          <filter id={filterId} x="-20%" y="-20%" width="140%" height="140%">
              <feTurbulence
              type="fractalNoise"
              baseFrequency="0.06 0.08"
              numOctaves="2"
              result="flameNoise"
            >
              {!reducedMotion && (
                <animate
                  attributeName="baseFrequency"
                  dur="4s"
                  values="0.05 0.07;0.08 0.10;0.05 0.07"
                  repeatCount="indefinite"
                />
              )}
            </feTurbulence>
            <feDisplacementMap
              in="SourceGraphic"
              in2="flameNoise"
              scale="2.5"
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>
        </defs>

        {/* Layer 1: Animated Outer Flame Body */}
        <g className="flame-motion-wrapper" filter={`url(#${filterId})`}>
          <path
            className="flame-body-path"
            d="M16 2 C16 7 21 11 23 16 C25 21 24 26 21 30 C18 34 14 36 10 34 C6 32 4 27 5 22 C6 18 9 15 10 11 C10 11 10.5 14 12 15 C13.5 16 14 14 14 12 C14 8 16 2 16 2 Z"
            fill={`url(#${bodyGradId})`}
          />
        </g>

        {/* Layer 2: Dancing Inner Core Flame */}
        <path
          className="flame-core-path"
          d="M16 15 C16 18 19 21 20 24 C21 27 20 30 18 32 C16 34 14 34 12 33 C9 31 8 28 9 25 C10 22 12 20 13 18 C13 18 13.5 20 14.5 20.5 C15.5 21 16 19 16 17 C16 16 16 15 16 15 Z"
          fill={`url(#${coreGradId})`}
        />

        {/* Layer 3: Rising Spark Particles */}
        <circle className="flame-spark flame-spark-1" cx="13" cy="20" r="1.3" fill="#FFFBEB" />
        <circle className="flame-spark flame-spark-2" cx="19" cy="24" r="1.1" fill="#FEF08A" />
        <circle className="flame-spark flame-spark-3" cx="15" cy="14" r="0.9" fill="#FFF" />
        <circle className="flame-spark flame-spark-4" cx="21" cy="18" r="1.2" fill="#F43F5E" />
      </svg>

      {/* Streak Number & Label */}
      {showNumber && (
        <span className="flame-streak-value">
          <span className="flame-streak-number">{streakDays}</span>
          {label && <span className="flame-streak-label">{label}</span>}
        </span>
      )}
    </span>
  );
};
