import { ApiError } from "./api.js";

interface FullscreenDocument {
  fullscreenEnabled: boolean;
  fullscreenElement: unknown;
  documentElement: { requestFullscreen?: () => Promise<void> };
}

export async function requestExamFullscreen(
  doc: FullscreenDocument = document,
) {
  if (doc.fullscreenElement === doc.documentElement) return;
  if (
    !doc.fullscreenEnabled ||
    typeof doc.documentElement.requestFullscreen !== "function"
  )
    throw new ApiError(
      0,
      "EXAM_FULLSCREEN_UNSUPPORTED",
      "Fullscreen is unavailable.",
    );
  try {
    await doc.documentElement.requestFullscreen();
  } catch {
    throw new ApiError(
      0,
      "EXAM_FULLSCREEN_REFUSED",
      "Fullscreen was not allowed.",
    );
  }
  if (doc.fullscreenElement !== doc.documentElement)
    throw new ApiError(
      0,
      "EXAM_FULLSCREEN_INTERRUPTED",
      "Return to fullscreen before starting.",
    );
}
