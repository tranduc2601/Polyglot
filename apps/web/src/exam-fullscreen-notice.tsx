import React, { useEffect, useState } from "react";
import type { Locale } from "../../../packages/contracts/index.js";
import { errorMessage } from "../../../packages/contracts/errors.js";
import { ApiError } from "./api.js";
import { requestExamFullscreen } from "./exam-fullscreen.js";
import { assessmentCopy } from "./assessment-copy.js";

const isFullscreen = () =>
  typeof document !== "undefined" &&
  document.fullscreenElement === document.documentElement;

export function useExamFullscreen() {
  const [fullscreen, setFullscreen] = useState(isFullscreen);
  useEffect(() => {
    const update = () => setFullscreen(isFullscreen());
    document.addEventListener("fullscreenchange", update);
    return () => document.removeEventListener("fullscreenchange", update);
  }, []);
  return fullscreen;
}

export function ExamFullscreenNotice({
  required,
  locale,
}: {
  required: boolean;
  locale: Locale;
}) {
  const [fullscreen, setFullscreen] = useState(isFullscreen);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  useEffect(() => {
    if (!required) return;
    const change = () => {
      setFullscreen(isFullscreen());
      if (isFullscreen()) setError(null);
    };
    document.addEventListener("fullscreenchange", change);
    return () => document.removeEventListener("fullscreenchange", change);
  }, [required]);
  if (!required || fullscreen) return null;
  const copy = assessmentCopy(locale);
  return (
    <div className="notice exam-fullscreen-notice">
      <p role="alert">
        {error ? errorMessage(error.code, locale) : copy.fullscreenExit}
      </p>
      <button
        type="button"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setError(null);
          try {
            await requestExamFullscreen();
            setFullscreen(isFullscreen());
          } catch (e) {
            setError(e as ApiError);
          } finally {
            setBusy(false);
          }
        }}
      >
        {copy.fullscreenReturn}
      </button>
    </div>
  );
}
