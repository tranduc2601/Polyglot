import { AppError } from "../../packages/runtime/security.js";
import { pcm16WavDuration } from "../../packages/runtime/pcm-wav.js";
import type { SpeechProvider } from "./local-speech.js";
import { fetchTranscription, transcriptionResult } from "./transcription.js";
import { readProviderResponse } from "./provider-response.js";
import { CircuitBreaker, assertAllowedRemoteAiUrl } from "./ai-security.js";

export interface HybridSpeakingOptions {
  localProvider?: SpeechProvider;
  groqApiKey?: string;
  groqModel?: string;
  cfAccountId?: string;
  cfApiToken?: string;
  cfModel?: string;
  fetchFn?: typeof fetch;
  beforeRemoteRequest?: (
    seconds: number,
    signal: AbortSignal,
    userId?: string,
  ) => Promise<void>;
}

const DEFAULT_GROQ_SPEECH_MODEL = "whisper-large-v3-turbo";
const DEFAULT_CF_SPEECH_MODEL = "@cf/openai/whisper-large-v3-turbo";
const GROQ_TRANSCRIPTION_URL = "https://api.groq.com/openai/v1/audio/transcriptions";

export function createHybridSpeakingProvider(
  options: HybridSpeakingOptions = {},
): SpeechProvider {
  const fetchFn = options.fetchFn ?? globalThis.fetch;
  const groqBreaker = new CircuitBreaker({ failureThreshold: 3, cooldownMs: 30_000 });
  const cfBreaker = new CircuitBreaker({ failureThreshold: 3, cooldownMs: 30_000 });

  const groqKey = options.groqApiKey?.trim() || "";
  const groqModel = options.groqModel?.trim() || DEFAULT_GROQ_SPEECH_MODEL;
  const cfAccountId = options.cfAccountId?.trim() || "";
  const cfToken = options.cfApiToken?.trim() || "";
  const cfModel = options.cfModel?.trim() || DEFAULT_CF_SPEECH_MODEL;

  const provider = async (input: {
    wav: string;
    language: string;
    signal: AbortSignal;
    userId?: string;
  }) => {
    input.signal.throwIfAborted();
    let durationSeconds: number;
    try {
      if (!["en", "zh"].includes(input.language)) {
        throw new Error("Unsupported language");
      }
      durationSeconds = pcm16WavDuration(input.wav, 30);
    } catch {
      throw new AppError(
        400,
        "SPEECH_AUDIO_INVALID",
        "Invalid speaking recording.",
      );
    }

    // Tier 1: Local sherpa-onnx + silero_vad (0 USD, 0 remote quota)
    if (options.localProvider) {
      try {
        return await options.localProvider(input);
      } catch (err) {
        if (input.signal.aborted) throw err;
        if (err instanceof AppError && (err.status === 400 || err.status === 422)) {
          throw err;
        }
      }
    }

    let remoteAdmitted = false;
    const admitRemote = async (reqSignal: AbortSignal) => {
      if (remoteAdmitted) return;
      await options.beforeRemoteRequest?.(Math.ceil(durationSeconds), reqSignal, input.userId);
      remoteAdmitted = true;
    };

    // Tier 2: Groq Free Whisper (12s)
    if (groqKey && groqBreaker.canAttempt()) {
      const reqSignal = AbortSignal.any([input.signal, AbortSignal.timeout(12_000)]);
      await admitRemote(reqSignal);
      try {
        const data = await readProviderResponse(
          () =>
            fetchTranscription(
              { key: groqKey, model: groqModel, endpointUrl: GROQ_TRANSCRIPTION_URL },
              input,
              reqSignal,
              "speaking.wav",
              fetchFn,
            ),
          reqSignal,
          131072,
        );
        const result = transcriptionResult(data, durationSeconds);
        groqBreaker.recordSuccess();
        return result;
      } catch (err) {
        if (input.signal.aborted) throw err;
        if (err instanceof AppError && err.status === 422) throw err;
        if (err instanceof AppError && err.status === 429) throw err;
        groqBreaker.recordFailure();
      }
    }

    // Tier 3: Cloudflare Workers AI Whisper (12s)
    if (cfAccountId && cfToken && cfBreaker.canAttempt()) {
      const reqSignal = AbortSignal.any([input.signal, AbortSignal.timeout(12_000)]);
      await admitRemote(reqSignal);
      try {
        const endpoint = assertAllowedRemoteAiUrl(
          `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(cfAccountId)}/ai/v1/audio/transcriptions`,
        ).toString();
        const data = await readProviderResponse(
          () =>
            fetchTranscription(
              { key: cfToken, model: cfModel, endpointUrl: endpoint },
              input,
              reqSignal,
              "speaking.wav",
              fetchFn,
            ),
          reqSignal,
          131072,
        );
        const result = transcriptionResult(data, durationSeconds);
        cfBreaker.recordSuccess();
        return result;
      } catch (err) {
        if (input.signal.aborted) throw err;
        if (err instanceof AppError && err.status === 422) throw err;
        if (err instanceof AppError && err.status === 429) throw err;
        cfBreaker.recordFailure();
      }
    }

    throw new AppError(
      503,
      "SPEECH_UNCERTAIN",
      "No reliable speech recognition result was returned.",
    );
  };

  return Object.assign(provider as SpeechProvider, {
    processor: (options.localProvider ? "local" : "openai") as "local" | "openai",
  });
}
