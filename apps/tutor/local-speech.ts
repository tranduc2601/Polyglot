import { existsSync, readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { resolve, join } from "node:path";
import { spawn, spawnSync } from "node:child_process";
import { AppError } from "../../packages/runtime/security.js";

export type SpeechProvider = ((input: {
  wav: string;
  language: string;
  signal: AbortSignal;
  userId?: string;
}) => Promise<{
  transcript: string;
  engine: string;
  durationSeconds: number;
}>) & { processor?: "local" | "openai" };
const hashes: Record<string, string> = {
  "sherpa-onnx-whisper-base/base-encoder.int8.onnx":
    "0b8fb1304b6109976038efff5ace81720e00386f3ff6b54ee8c75291ca0a1e11",
  "sherpa-onnx-whisper-base/base-decoder.int8.onnx":
    "9759d217388a01b3a4c7c15533201067b48ae819c4daafc8624e64b9409dc02d",
  "sherpa-onnx-whisper-base/base-tokens.txt":
    "b34b360dbb493e781e479794586d661700670d65564001f23024971d1f2fa126",
  "silero_vad.onnx":
    "9e2449e1087496d8d4caba907f23e0bd3f78d91fa552479bb9c23ac09cbb1fd6",
};
const verifiedSpeechChecks = new Map<string, boolean>();

export function localSpeechProvider(config?: {
  python?: string;
}): SpeechProvider | undefined {
  if (!config && process.env.SPEECH_LOCAL !== "1") return;
  const python =
    config?.python ??
    process.env.SPEECH_PYTHON ??
    resolve(".data/tools/audio-python/python.exe");
  const models = resolve(".data/speech-models"),
    worker = resolve("scripts/transcribe-speech.py");
  const cachedReady = verifiedSpeechChecks.get(python);
  if (cachedReady === false) return;
  if (cachedReady === undefined) {
    if (!existsSync(python) || !existsSync(worker)) {
      verifiedSpeechChecks.set(python, false);
      return;
    }
    for (const [path, hash] of Object.entries(hashes)) {
      const file = join(models, path);
      if (
        !existsSync(file) ||
        createHash("sha256").update(readFileSync(file)).digest("hex") !== hash
      ) {
        verifiedSpeechChecks.set(python, false);
        return;
      }
    }
    const check = spawnSync(python, ["-X", "utf8", worker, "--check"], {
      windowsHide: true,
      timeout: 5000,
      maxBuffer: 4096,
    });
    const ok = check.status === 0 && check.stdout.toString().includes('"ready": true');
    verifiedSpeechChecks.set(python, ok);
    if (!ok) return;
  }
  return (input) =>
    new Promise((resolveResult, reject) => {
      if (input.signal.aborted)
        return reject(
          new AppError(
            503,
            "SPEECH_UNCERTAIN",
            "Hãy thử thu lại một đoạn ngắn, rõ tiếng.",
          ),
        );
      const child = spawn(python, ["-X", "utf8", worker], {
        windowsHide: true,
        stdio: ["pipe", "pipe", "pipe"],
      });
      let output = "",
        settled = false;
      const finish = (
        error?: Error,
        result?: Awaited<ReturnType<SpeechProvider>>,
      ) => {
        if (settled) return;
        settled = true;
        input.signal.removeEventListener("abort", abort);
        if (error) reject(error);
        else resolveResult(result!);
      };
      const uncertain = () =>
        new AppError(
          422,
          "SPEECH_UNCERTAIN",
          "Hãy thử thu lại một đoạn ngắn, rõ tiếng.",
        );
      const abort = () => {
        child.kill();
        finish(
          new AppError(
            503,
            "HELP_DEADLINE",
            "Hãy thử lại với đoạn thu ngắn hơn.",
          ),
        );
      };
      input.signal.addEventListener("abort", abort, { once: true });
      child.stdout.on("data", (chunk) => {
        output += chunk.toString();
        if (output.length > 12000) {
          child.kill();
          finish(uncertain());
        }
      });
      child.stderr.on("data", () => {});
      child.stdin.on("error", () => finish(uncertain()));
      child.once("error", () => finish(uncertain()));
      child.once("close", (code) => {
        if (settled) return;
        try {
          const data = JSON.parse(output);
          if (
            code !== 0 ||
            typeof data.transcript !== "string" ||
            !data.transcript.trim() ||
            data.transcript.length > 2000 ||
            data.engine !== "whisper-base-int8" ||
            !Number.isFinite(data.durationSeconds) ||
            data.durationSeconds < 0.5 ||
            data.durationSeconds > 30
          )
            return finish(uncertain());
          finish(undefined, data);
        } catch {
          finish(uncertain());
        }
      });
      child.stdin.end(JSON.stringify({ ...input, signal: undefined, models }));
    });
}
