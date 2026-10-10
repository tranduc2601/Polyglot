import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { spawn } from "node:child_process";
const python =
  process.env.SPEECH_PYTHON ?? resolve(".data/tools/audio-python/python.exe");
function run(args) {
  return new Promise((resolveRun, reject) => {
    const child = spawn(python, ["-X", "utf8", ...args], {
      windowsHide: true,
      stdio: "inherit",
    });
    child.once("error", reject);
    child.once("exit", (code) =>
      code === 0
        ? resolveRun()
        : reject(new Error(`Speech preparation exited ${code}`)),
    );
  });
}
try {
  if (!existsSync(python))
    throw new Error(
      "Set SPEECH_PYTHON to a Python 3.12+ executable with sherpa-onnx 1.13.8 and numpy 2.2.6, or prepare the project's local audio runtime first.",
    );
  if (!process.argv.includes("--offline"))
    await run([
      "-m",
      "pip",
      "install",
      "--disable-pip-version-check",
      "sherpa-onnx==1.13.8",
      "numpy==2.2.6",
      "opencc-python-reimplemented==0.1.7",
    ]);
  await run(["scripts/transcribe-speech.py", "--check"]);
  await run(["scripts/prepare-speech.py", ...process.argv.slice(2)]);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
