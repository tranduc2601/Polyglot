import { AppError } from "../../packages/runtime/security.js";

export const transcriptionModels = new Set([
  "whisper-1",
  "gpt-4o-transcribe",
  "gpt-4o-mini-transcribe",
  "gpt-4o-mini-transcribe-2025-12-15",
]);

export function fetchTranscription(
  config: { key: string; model: string },
  input: { wav: string; language: string },
  signal: AbortSignal,
  filename: "caption.wav" | "speaking.wav",
) {
  const body = new FormData();
  body.set("model", config.model);
  body.set("language", input.language);
  body.set("response_format", "json");
  body.set(
    "file",
    new Blob([Buffer.from(input.wav, "base64")], { type: "audio/wav" }),
    filename,
  );
  return fetch("https://api.openai.com/v1/audio/transcriptions", {
    method: "POST",
    redirect: "error",
    signal,
    headers: { authorization: `Bearer ${config.key}` },
    body,
  });
}

export function transcriptionResult(result: unknown, durationSeconds: number) {
  if (
    !result ||
    typeof result !== "object" ||
    Array.isArray(result) ||
    !("text" in result) ||
    typeof result.text !== "string" ||
    result.text.length > 2000
  )
    throw new AppError(
      503,
      "SPEECH_UNCERTAIN",
      "No reliable transcription was returned.",
    );
  if (!result.text.trim())
    throw new AppError(
      422,
      "SPEECH_UNCERTAIN",
      "No clear speech was recognized.",
    );
  return {
    transcript: result.text.trim(),
    engine: "openai-transcription",
    durationSeconds,
  };
}
