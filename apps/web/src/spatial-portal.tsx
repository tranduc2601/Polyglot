import React, { useState, useEffect } from "react";
import { Cube, X } from "@phosphor-icons/react";
import { SpatialLanguageHub } from "./spatial-language-hub.js";
import { useApp } from "./context.js";
import { spatialAudio } from "./spatial-audio.js";

export interface SpatialPortalButtonProps {
  label?: string;
  className?: string;
  variant?: "pill" | "hero";
}

export function SpatialPortalButton({
  label,
  className,
  variant = "pill",
}: SpatialPortalButtonProps = {}) {
  const { presentationMode, locale } = useApp();
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        setIsOpen(false);
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [isOpen]);

  // Only available in Cinematic 3D presentation mode
  if (presentationMode !== "cinematic") return null;

  const defaultLabel =
    locale === "vi"
      ? "3D Studio"
      : locale === "zh"
        ? "3D 空间工坊"
        : "3D Studio";

  const displayLabel = label || defaultLabel;

  const handleOpen = () => {
    spatialAudio.playClickSound();
    setIsOpen(true);
  };

  return (
    <>
      {variant === "hero" ? (
        <button
          type="button"
          className={`spatial-portal-hero-btn ${className || ""}`}
          onClick={handleOpen}
          aria-label={displayLabel}
          title={displayLabel}
        >
          <Cube size={18} weight="bold" color="#38bdf8" />
          <span>{displayLabel}</span>
          <span className="portal-arrow">↗</span>
        </button>
      ) : (
        <button
          type="button"
          className={`spatial-portal-btn picker-control ${className || ""}`}
          onClick={handleOpen}
          aria-label={displayLabel}
          title={displayLabel}
        >
          <span className="picker-label">
            <Cube size={15} weight="bold" className="picker-icon" color="#38bdf8" />
            <span className="picker-text">{displayLabel}</span>
          </span>
        </button>
      )}

      {isOpen && (
        <div
          className="spatial-modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-label="3D Spatial Language Hub"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsOpen(false);
          }}
        >
          <div className="spatial-modal-content">
            <button
              type="button"
              className="spatial-modal-close"
              onClick={() => setIsOpen(false)}
              aria-label="Đóng 3D Studio"
            >
              <X size={20} weight="bold" />
            </button>
            <SpatialLanguageHub isModal onClose={() => setIsOpen(false)} />
          </div>
        </div>
      )}
    </>
  );
}
