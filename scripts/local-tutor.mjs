import { existsSync } from "node:fs";
import { resolve, join } from "node:path";
import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";

export const localTutorModel =
  process.env.TUTOR_OLLAMA_MODEL || "qwen3:4b-instruct";
export const localTutorDigest =
  process.env.TUTOR_OLLAMA_DIGEST ||
  "0edcdef34593eac1aa2be9c7d06c432dcf81945adca5eca2f27662c18f168ba0";
export const localTutorUrl = "http://127.0.0.1:11435";

async function compatible() {
  try {
    const response = await fetch(localTutorUrl + "/api/tags", {
      signal: AbortSignal.timeout(700),
    });
    const data = await response.json();
    return data.models?.some(
      (model) =>
        model.name === localTutorModel &&
        (localTutorDigest === "any" || model.digest === localTutorDigest),
    );
  } catch {
    return false;
  }
}

export async function startLocalTutor(env, registerChild) {
  if (
    !["ollama", "hybrid"].includes(env.TUTOR_PROVIDER ?? "") ||
    process.argv.includes("--no-tutor-model")
  )
    return;
  const cache = resolve(".data/tutor-models");
  if (
    !existsSync(
      join(cache, "manifests/registry.ollama.ai/library/qwen3/4b-instruct"),
    )
  )
    return;
  if (!(await compatible())) {
    try {
      // A listening service is left alone even if it has a different model.
      await fetch(localTutorUrl + "/api/version", {
        signal: AbortSignal.timeout(700),
      });
      console.warn(
        "Local tutor port is in use without the pinned model; using authored lesson help.",
      );
      return;
    } catch {}
    const binary =
      process.platform === "win32"
        ? join(env.LOCALAPPDATA ?? "", "Programs/Ollama/ollama.exe")
        : "ollama";
    if (process.platform === "win32" && !existsSync(binary)) return;
    const child = spawn(binary, ["serve"], {
      windowsHide: true,
      env: {
        ...env,
        OLLAMA_HOST: "127.0.0.1:11435",
        OLLAMA_MODELS: cache,
        OLLAMA_NO_CLOUD: "1",
        OLLAMA_NUM_PARALLEL: "1",
        OLLAMA_MAX_LOADED_MODELS: "1",
        OLLAMA_MAX_QUEUE: "2",
        OLLAMA_FLASH_ATTENTION: "1",
        OLLAMA_KV_CACHE_TYPE: "q8_0",
      },
      stdio: ["ignore", "ignore", "ignore"],
    });
    let failed = false;
    child.on("error", () => {
      failed = true;
    });
    registerChild(child);
    for (let tries = 0; tries < 40; tries++) {
      if (failed || child.exitCode !== null) return;
      if (await compatible()) break;
      await delay(250);
    }
  }
  if (!(await compatible())) return;
  if (env.TUTOR_PROVIDER !== "hybrid") env.TUTOR_PROVIDER = "ollama";
  env.TUTOR_OLLAMA_URL = localTutorUrl;
  env.TUTOR_OLLAMA_MODEL = localTutorModel;
  console.log(
    "Local lesson evidence selection ready; no cloud calls or model downloads.",
  );
}
