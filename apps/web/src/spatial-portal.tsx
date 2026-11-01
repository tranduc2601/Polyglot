import React, { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { Cube, X } from "@phosphor-icons/react";
import { SpatialLanguageHub } from "./deferred-scenes.js";
import { useApp } from "./context.js";
import { spatialAudio } from "./spatial-audio.js";
import { AppIcon } from "./app-icons.js";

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
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (presentationMode !== "cinematic") setIsOpen(false);
  }, [presentationMode]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        setIsOpen(false);
      }
      if (e.key === "Tab" && isOpen) {
        const controls = Array.from(dialogRef.current?.querySelectorAll<HTMLElement>(
          'button:not(:disabled), input:not(:disabled), select:not(:disabled), a[href], [tabindex="0"]',
        ) ?? []).filter((element) => element.getClientRects().length > 0 && !element.closest('[inert]'));
        const first = controls[0];
        const last = controls.at(-1);
        if (e.shiftKey && (document.activeElement === first || !dialogRef.current?.contains(document.activeElement))) {
          e.preventDefault();
          last?.focus();
        } else if (!e.shiftKey && (document.activeElement === last || !dialogRef.current?.contains(document.activeElement))) {
          e.preventDefault();
          first?.focus();
        }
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
      document.documentElement.setAttribute("data-3d-modal-open", "true");
      wasOpenRef.current = true;
      closeBtnRef.current?.focus();
      return () => {
        document.body.style.overflow = prevOverflow;
        document.documentElement.removeAttribute("data-3d-modal-open");
      };
    } else if (wasOpenRef.current) {
      wasOpenRef.current = false;
      document.documentElement.removeAttribute("data-3d-modal-open");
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
          aria-haspopup="dialog"
          aria-expanded={isOpen}
          aria-label={displayLabel}
          title={displayLabel}
        >
          <Cube size={18} weight="light" />
          <span>{displayLabel}</span>
          <span className="portal-arrow" style={{ display: "inline-flex", alignItems: "center" }}>
            <AppIcon name="external-link" size={12} />
          </span>
        </button>
      ) : (
        <button
          ref={triggerRef}
          type="button"
          className={`spatial-portal-btn picker-control ${className || ""}`}
          onClick={handleOpen}
          aria-haspopup="dialog"
          aria-expanded={isOpen}
          aria-label={displayLabel}
          title={displayLabel}
        >
          <span className="picker-label">
            <Cube size={15} weight="light" className="picker-icon" />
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
          <div ref={dialogRef} className="spatial-modal-content">
            <button
              ref={closeBtnRef}
              type="button"
              className="spatial-modal-close"
              onClick={() => setIsOpen(false)}
              aria-label={locale === "vi" ? "Đóng 3D Studio" : locale === "zh" ? "关闭3D空间工坊" : "Close 3D Studio"}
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
