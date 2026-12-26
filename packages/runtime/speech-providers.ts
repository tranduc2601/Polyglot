import { pcm16WavDuration } from "./pcm-wav.js";
import { AppError } from "./security.js";

export const unavailableAnswer = () =>
  new AppError(
    503,
    "HELP_AI_UNAVAILABLE",
    "AI response invalid or unavailable.",
  );

export async function readProviderResponse(
  fetchResponse: () => Promise<Response>,
  signal: AbortSignal,
  maxBytes = 65536,
): Promise<unknown> {
  let response: Response | undefined;
  let reader: ReadableStreamDefaultReader<Uint8Array> | undefined;
  let complete = false;
  const cancel = () => {
    void reader?.cancel().catch(() => {});
  };
  try {
    signal.throwIfAborted();
    response = await fetchResponse();
    signal.throwIfAborted();
    if (!response.ok || !response.body) throw unavailableAnswer();
    reader = response.body.getReader();
    signal.addEventListener("abort", cancel, { once: true });
    const decoder = new TextDecoder("utf-8", { fatal: true });
    let bytes = 0,
      text = "";
    while (true) {
      signal.throwIfAborted();
      const { done, value } = await reader.read();
      signal.throwIfAborted();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > maxBytes) throw unavailableAnswer();
      text += decoder.decode(value, { stream: true });
    }
    text += decoder.decode();
    const result: unknown = JSON.parse(text);
    complete = true;
    return result;
  } catch {
    throw unavailableAnswer();
  } finally {
    signal.removeEventListener("abort", cancel);
    if (!complete) {
      if (reader) await reader.cancel().catch(() => {});
      else await response?.body?.cancel().catch(() => {});
    }
    reader?.releaseLock();
  }
}

export async function assessPronunciation(
  input: {
    wav: string;
    reference: string;
    locale: string;
    signal?: AbortSignal;
  },
  config?: {
    key: string;
    region: string;
    beforeRequest?: (seconds: number, signal: AbortSignal) => Promise<void>;
  },
) {
  const key = config?.key ?? process.env.AZURE_SPEECH_KEY,
    region = config?.region ?? process.env.AZURE_SPEECH_REGION;
  if (!key || !region || !/^[a-z][a-z0-9-]{2,39}$/.test(region))
    throw new Error("Pronunciation provider not configured");
  const signal = input.signal
    ? AbortSignal.any([input.signal, AbortSignal.timeout(3500)])
    : AbortSignal.timeout(3500);
  signal.throwIfAborted();
  let seconds: number;
  try {
    if (
      !["en-US", "zh-CN"].includes(input.locale) ||
      !input.reference.trim() ||
      input.reference.length > 16000
    )
      throw new Error("Invalid pronunciation input");
    seconds = pcm16WavDuration(input.wav, 30);
  } catch {
    throw new AppError(
      400,
      "SPEECH_AUDIO_INVALID",
      "Use a short PCM16 mono16k recording and supported lesson.",
    );
  }
  const wav = Buffer.from(input.wav, "base64");
  const assessment = Buffer.from(
    JSON.stringify({
      ReferenceText: input.reference,
      GradingSystem: "HundredMark",
      Granularity: "Phoneme",
      Dimension: "Comprehensive",
      EnableMiscue: true,
    }),
  ).toString("base64");
  await config?.beforeRequest?.(seconds, signal);
  signal.throwIfAborted();
  try {
    const result = (await readProviderResponse(
      () =>
        fetch(
          `https://${region}.stt.speech.microsoft.com/speech/recognition/conversation/cognitiveservices/v1?language=${input.locale}&format=detailed`,
          {
            method: "POST",
            redirect: "error",
            signal,
            headers: {
              "Ocp-Apim-Subscription-Key": key,
              "Pronunciation-Assessment": assessment,
              "content-type": "audio/wav; codecs=audio/pcm; samplerate=16000",
            },
            body: wav,
          },
        ),
      signal,
    )) as {
      RecognitionStatus?: string;
      NBest?: { PronScore?: number; Words?: unknown[] }[];
    };
    const best = Array.isArray(result?.NBest) ? result.NBest[0] : undefined;
    if (
      result?.RecognitionStatus !== "Success" ||
      !best ||
      typeof best.PronScore !== "number" ||
      !Number.isFinite(best.PronScore) ||
      best.PronScore < 0 ||
      best.PronScore > 100 ||
      (best.Words !== undefined &&
        (!Array.isArray(best.Words) || best.Words.length > 1000))
    )
      throw new Error("Speech assessment uncertain");
    return {
      provider: "azure",
      score: best.PronScore,
      words: best.Words ?? [],
      requiresHumanCalibration: true,
    };
  } catch {
    throw new AppError(
      503,
      "SPEECH_UNCERTAIN",
      "No reliable pronunciation result was returned.",
    );
  }
}
