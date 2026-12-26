import React, { useEffect, useRef } from "react";
import { createPortal } from "react-dom";

let active3dModalCount = 0;
let activeModalCount = 0;

function focusableElements(container: HTMLElement): HTMLElement[] {
  return Array.from(
    container.querySelectorAll<HTMLElement>(
      'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])',
    ),
  ).filter((el) => el.getClientRects().length > 0 && !el.closest("[inert]"));
}

export interface AccessibleModalProps {
  open?: boolean;
  onClose: () => void;
  labelledBy?: string;
  label?: string;
  className?: string;
  dialogClassName?: string;
  modal3d?: boolean;
  dataTestId?: string;
  children: React.ReactNode;
}

export function AccessibleModal({
  open = true,
  onClose,
  labelledBy,
  label,
  className = "modal-backdrop",
  dialogClassName = "modal-panel",
  modal3d = false,
  dataTestId,
  children,
}: AccessibleModalProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const pointerDownOnBackdrop = useRef(false);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open || typeof document === "undefined") return;
    const dialog = dialogRef.current;
    if (!dialog) return;

    const previousFocus =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    if (modal3d) {
      active3dModalCount++;
      document.documentElement.dataset["3dModalOpen"] = "true";
    }
    activeModalCount++;
    if (activeModalCount === 1 && typeof window !== "undefined") {
      window.dispatchEvent(new Event("polyglot.modal-pause"));
    }

    const controls = focusableElements(dialog);
    if (controls.length > 0) {
      controls[0]!.focus();
    } else {
      dialog.focus();
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      const assistant = document.getElementById("lesson-assistant");
      if (
        assistant &&
        (e.key === "Escape" || assistant.contains(e.target as Node))
      ) {
        return;
      }
      if (e.key === "Escape") {
        e.preventDefault();
        onCloseRef.current();
        return;
      }
      if (e.key !== "Tab") return;
      const items = focusableElements(dialog);
      if (!items.length) {
        e.preventDefault();
        dialog.focus();
        return;
      }
      const first = items[0]!;
      const last = items[items.length - 1]!;
      if (e.shiftKey) {
        if (
          document.activeElement === first ||
          !dialog.contains(document.activeElement)
        ) {
          e.preventDefault();
          last.focus();
        }
      } else if (
        document.activeElement === last ||
        !dialog.contains(document.activeElement)
      ) {
        e.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      activeModalCount = Math.max(0, activeModalCount - 1);
      if (activeModalCount === 0 && typeof window !== "undefined") {
        window.dispatchEvent(new Event("polyglot.modal-resume"));
      }
      if (modal3d) {
        active3dModalCount = Math.max(0, active3dModalCount - 1);
        if (active3dModalCount === 0) {
          delete document.documentElement.dataset["3dModalOpen"];
        }
      }
      if (previousFocus?.isConnected) {
        previousFocus.focus();
      }
    };
  }, [open, modal3d]);

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div
      className={className}
      data-testid={dataTestId}
      style={{ overscrollBehavior: "contain" }}
      onPointerDown={(e) => {
        pointerDownOnBackdrop.current = e.target === e.currentTarget;
      }}
      onClick={(e) => {
        if (pointerDownOnBackdrop.current && e.target === e.currentTarget) {
          onClose();
        }
        pointerDownOnBackdrop.current = false;
      }}
    >
      <div
        ref={dialogRef}
        className={dialogClassName}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        aria-label={labelledBy ? undefined : label}
        tabIndex={-1}
        style={{ overscrollBehavior: "contain" }}
        onClick={(e) => e.stopPropagation()}
      >
        {children}
      </div>
    </div>,
    document.body,
  );
}
