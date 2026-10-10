import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createWriteStream } from 'node:fs';
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { fileURLToPath } from 'node:url';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const config = JSON.parse(await readFile(join(root, 'scripts/audio-models.json'), 'utf8'));
const args = process.argv.slice(2);
const offline = args.includes('--offline') || args.includes('--verify-only');

function run(command, arguments_, options = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, arguments_, { cwd: root, windowsHide: true, stdio: 'inherit', ...options });
    child.once('error', reject);
    child.once('exit', (code) => code === 0 ? resolve() : reject(new Error(`${command} exited ${code}`)));
  });
}

async function verifiedDownload(specification, path) {
  try {
    const cached = await readFile(path);
    if (createHash('sha256').update(cached).digest('hex') === specification.sha256) return;
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
  if (offline) throw new Error(`Missing verified runtime file in offline mode: ${path}`);
  console.log(`Downloading pinned local audio runtime: ${path}`);
  const response = await fetch(specification.url);
  if (!response.ok) throw new Error(`Runtime download HTTP ${response.status}`);
  const temporary = `${path}.download`;
  await pipeline(Readable.fromWeb(response.body), createWriteStream(temporary));
  const downloaded = await readFile(temporary);
  if (createHash('sha256').update(downloaded).digest('hex') !== specification.sha256) {
    await rm(temporary);
    throw new Error('Audio runtime download checksum mismatch');
  }
  await rename(temporary, path);
}

try {
  let python = process.env.POLYGLOT_AUDIO_PYTHON;
  if (!python && process.platform === 'win32' && process.arch === 'x64') {
    const directory = join(root, '.data/tools/audio-python');
    python = join(directory, 'python.exe');
    try {
      await run(python, ['-c', 'import sherpa_onnx,numpy,onnx,onnxruntime,rapidfuzz; assert (sherpa_onnx.__version__,numpy.__version__,onnx.__version__,onnxruntime.__version__,rapidfuzz.__version__) == ("1.13.8","2.2.6","1.20.1","1.24.4","3.14.3")'], { stdio: 'ignore' });
    } catch {
      if (offline) throw new Error('Local audio Python runtime is unavailable; run preparation online once');
      await mkdir(directory, { recursive: true });
      const archive = join(directory, 'python-3.12.8-embed-amd64.zip');
      await verifiedDownload(config.python, archive);
      await run('tar', ['-xf', archive, '-C', directory]);
      const packages = join(directory, 'Lib/site-packages');
      await mkdir(packages, { recursive: true });
      await writeFile(join(directory, 'python312._pth'), 'python312.zip\n.\nLib/site-packages\nimport site\n', 'ascii');
      const wheel = join(directory, 'pip-25.2-py3-none-any.whl');
      await verifiedDownload(config.pip, wheel);
      await run('tar', ['-xf', wheel, '-C', packages]);
      await run(python, ['-m', 'pip', 'install', '--cache-dir', join(directory, 'pip-cache'), '--no-warn-script-location', '--disable-pip-version-check', ...config.requirements]);
    }
  }
  python ||= 'python3';
  await run(python, ['-X', 'utf8', '-u', join(root, 'scripts/prepare-audio.py'), ...args]);
} catch (error) {
  console.error(`Audio preparation failed: ${error.message}`);
  process.exitCode = 1;
}
