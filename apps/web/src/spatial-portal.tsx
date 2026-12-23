import React, { useEffect, useState } from "react";
import { Cube, X } from "@phosphor-icons/react";
import { SpatialLanguageHub } from "./deferred-scenes.js";
import { AccessibleModal } from "./accessible-modal.js";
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
  variant: _variant = "pill",
}: SpatialPortalButtonProps = {}) {
  const { presentationMode, locale } = useApp();
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (presentationMode !== "cinematic") setIsOpen(false);
  }, [presentationMode]);

  // Only available in Cinematic 3D presentation mode
  if (presentationMode !== "cinematic") return null;

  const displayLabel =
    label ||
    (locale === "vi"
      ? "Xưởng 3D"
      : locale === "zh"
        ? "3D 空间工坊"
        : "3D Studio");
  const closeLabel =
    locale === "vi"
      ? "Đóng 3D Studio"
      : locale === "zh"
        ? "关闭3D空间工坊"
        : "Close 3D Studio";

  return (
    <>
      <button
        type="button"
        className={`spatial-portal-btn picker-control header-icon-btn ${className || ""}`.trim()}
        onClick={() => {
          spatialAudio.playClickSound();
          setIsOpen(true);
        }}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        aria-label={displayLabel}
        title={displayLabel}
      >
        <Cube size={18} weight="bold" className="picker-icon" aria-hidden="true" />
      </button>

      <AccessibleModal
        open={isOpen}
        onClose={() => setIsOpen(false)}
        modal3d
        label="3D Spatial Language Hub"
        className="spatial-modal-overlay"
        dialogClassName="spatial-modal-content"
      >
        <button
          type="button"
          className="spatial-modal-close"
          onClick={() => setIsOpen(false)}
          aria-label={closeLabel}
          title={closeLabel}
        >
          <X size={20} weight="bold" aria-hidden="true" />
        </button>
        <SpatialLanguageHub isModal onClose={() => setIsOpen(false)} />
      </AccessibleModal>
    </>
  );
}
