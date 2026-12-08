import { readdir, readFile, stat, writeFile, mkdir } from "node:fs/promises";
import { dirname, extname, join, relative, resolve, sep } from "node:path";
import { pathToFileURL } from "node:url";

async function walkFiles(dir) {
  const entries = await readdir(dir, { withFileTypes: true }).catch(() => []);
  const out = [];
  for (const entry of entries) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await walkFiles(full)));
    else if (entry.isFile()) out.push(full);
  }
  return out;
}

export async function auditWave5Readiness(repoRoot = ".") {
  const root = resolve(repoRoot);
  const appsDir = join(root, "apps");
  const packagesDir = join(root, "packages");

  const appFiles = (await walkFiles(appsDir)).filter((f) => /\.(ts|tsx|mjs)$/i.test(f));
  const packageFiles = (await walkFiles(packagesDir)).filter((f) => /\.(ts|tsx|mjs)$/i.test(f));

  const crossServiceImports = [];
  let inlineMigrationsCount = 0;

  for (const file of [...appFiles, ...packageFiles]) {
    const text = await readFile(file, "utf8");
    const rel = relative(root, file).replaceAll(sep, "/");
    const serviceMatch = /^apps\/([^/]+)\//.exec(rel);

    const migMatches = text.match(/\bdb\.migrate\s*\(/g);
    if (migMatches) inlineMigrationsCount += migMatches.length;

    if (serviceMatch) {
      const ownService = serviceMatch[1];
      const importRegex = /from\s+["']([^"']*\/\.\.\/[^"']+)["']|from\s+["'](\.\.\/(gateway|identity|learning|community|tutor)\/[^"']+)["']/g;
      let m;
      while ((m = importRegex.exec(text)) !== null) {
        const spec = m[1] || m[2] || "";
        const targetMatch = /(?:^|\/)(gateway|identity|learning|community|tutor)\//.exec(spec);
        if (targetMatch && targetMatch[1] !== ownService) {
          crossServiceImports.push({ file: rel, target: spec });
        }
      }
    }
  }

  const audioFiles = await walkFiles(join(root, "apps/web/public/audio"));
  let publicAudioWavCount = 0;
  let publicAudioTotalBytes = 0;
  for (const f of audioFiles) {
    const info = await stat(f);
    publicAudioTotalBytes += info.size;
    if (extname(f).toLowerCase() === ".wav") publicAudioWavCount += 1;
  }

  const textureFiles = await walkFiles(join(root, "apps/web/public/textures"));
  let publicTexturesTotalBytes = 0;
  for (const f of textureFiles) {
    publicTexturesTotalBytes += (await stat(f)).size;
  }

  const testbankFormsDir = join(root, "data/testbank/forms");
  const testbankFormFiles = await readdir(testbankFormsDir).catch(() => []);

  const agentSrsFiles = await walkFiles(join(root, ".agent/v4-srs-fixtures"));
  let agentSrsBytes = 0;
  for (const f of agentSrsFiles) {
    agentSrsBytes += (await stat(f)).size;
  }

  const readinessChecklist = [
    {
      id: "BE-09",
      title: "Zero cross-service relative imports in apps/*",
      current: crossServiceImports.length,
      target: 0,
      ready: crossServiceImports.length === 0,
    },
    {
      id: "DB-06",
      title: "Centralize inline db.migrate() blocks",
      current: inlineMigrationsCount,
      target: 4,
      ready: inlineMigrationsCount <= 4,
    },
    {
      id: "UI-04",
      title: "Decouple 5.16 GB public/audio WAVs from Vite public/",
      current: publicAudioWavCount,
      target: 0,
      ready: publicAudioWavCount === 0,
    },
    {
      id: "DB-12",
      title: "Clean .agent/v4-srs-fixtures PGlite binaries from workspace",
      current: agentSrsFiles.length,
      target: 0,
      ready: agentSrsFiles.length === 0,
    },
  ];

  return {
    auditedAt: new Date().toISOString(),
    repoRoot: root,
    metrics: {
      crossServiceAppImportsCount: crossServiceImports.length,
      crossServiceImportsSample: crossServiceImports.slice(0, 15),
      inlineMigrationsCount,
      publicAudioWavCount,
      publicAudioTotalMB: Number((publicAudioTotalBytes / (1024 * 1024)).toFixed(2)),
      publicTexturesTotalMB: Number((publicTexturesTotalBytes / (1024 * 1024)).toFixed(2)),
      testbankFormFilesOnDisk: testbankFormFiles.length,
      agentSrsFixtureFiles: agentSrsFiles.length,
      agentSrsFixtureMB: Number((agentSrsBytes / (1024 * 1024)).toFixed(2)),
    },
    readinessChecklist,
  };
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const argv = process.argv.slice(2);
  let outPath = "";
  let repoRoot = ".";
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--out") outPath = argv[++i] ?? "";
    else if (argv[i] === "--repo") repoRoot = argv[++i] ?? ".";
  }
  const report = await auditWave5Readiness(repoRoot);
  if (outPath) {
    await mkdir(dirname(resolve(outPath)), { recursive: true });
    await writeFile(resolve(outPath), `${JSON.stringify(report, null, 2)}\n`, "utf8");
  }
  console.log(JSON.stringify(report, null, 2));
}
