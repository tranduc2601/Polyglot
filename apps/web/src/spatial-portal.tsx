import React, { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { Cube, X } from "@phosphor-icons/react";
import { SpatialLanguageHub } from "./deferred-scenes.js";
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
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        setIsOpen(false);
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [isOpen]);

  useEffect(() => {
    if (typeof document === "undefined") return;
    if (isOpen) {
      const prevOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      document.documentElement.dataset.spatialModal = "true";
      wasOpenRef.current = true;
      closeBtnRef.current?.focus();
      return () => {
        document.body.style.overflow = prevOverflow;
        delete document.documentElement.dataset.spatialModal;
      };
    } else if (wasOpenRef.current) {
      delete document.documentElement.dataset.spatialModal;
      wasOpenRef.current = false;
      triggerRef.current?.focus();
    }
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
          ref={triggerRef}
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
          ref={triggerRef}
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

      {isOpen && createPortal(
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
              ref={closeBtnRef}
              type="button"
              className="spatial-modal-close"
              onClick={() => setIsOpen(false)}
              aria-label="Đóng 3D Studio"
            >
              <X size={20} weight="bold" />
            </button>
            <SpatialLanguageHub isModal onClose={() => setIsOpen(false)} />
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
