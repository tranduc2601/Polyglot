import { AppError } from "../../packages/runtime/security.js";
import { assertAllowedRemoteAiUrl } from "./ai-security.js";

export const transcriptionModels = new Set([
  "whisper-1",
  "gpt-4o-transcribe",
  "gpt-4o-mini-transcribe",
  "gpt-4o-mini-transcribe-2025-12-15",
  "whisper-large-v3-turbo",
  "whisper-large-v3",
  "@cf/openai/whisper-large-v3-turbo",
  "@cf/openai/whisper",
]);

export function fetchTranscription(
  config: { key: string; model: string; endpointUrl?: string },
  input: { wav: string; language: string },
  signal: AbortSignal,
  filename: "caption.wav" | "speaking.wav",
  fetchFn: typeof fetch = globalThis.fetch,
) {
  const endpoint = assertAllowedRemoteAiUrl(
    config.endpointUrl ?? "https://api.openai.com/v1/audio/transcriptions",
  ).toString();
  const body = new FormData();
  body.set("model", config.model);
  body.set("language", input.language);
  body.set("response_format", "json");
  body.set(
    "file",
    new Blob([Buffer.from(input.wav, "base64")], { type: "audio/wav" }),
    filename,
  );
  return fetchFn(endpoint, {
    method: "POST",
    redirect: "error",
    signal,
    headers: { authorization: `Bearer ${config.key}` },
    body,
  });
}

export function transcriptionResult(result: unknown, durationSeconds: number) {
  let rawText: unknown;
  if (result && typeof result === "object" && !Array.isArray(result)) {
    if ("text" in result) rawText = result.text;
    else if (
      "result" in result &&
      result.result &&
      typeof result.result === "object" &&
      "text" in result.result
    ) {
      rawText = (result.result as { text?: unknown }).text;
    }
  }
  if (typeof rawText !== "string" || rawText.length > 2000)
    throw new AppError(
      503,
      "SPEECH_UNCERTAIN",
      "No reliable transcription was returned.",
    );
  if (!rawText.trim())
    throw new AppError(
      422,
      "SPEECH_UNCERTAIN",
      "No clear speech was recognized.",
    );
  return {
    transcript: rawText.trim(),
    engine: "openai-transcription",
    durationSeconds,
  };
}
