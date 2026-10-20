import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { mkdtemp, readFile, rmdir, unlink, writeFile } from "node:fs/promises";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { lessons } from "../apps/learning/content.js";
import { buildAudioCatalog } from "../scripts/audio-catalog.js";

test("an updated source cannot retarget an already published audio source ID", () => {
  const current = structuredClone(
    lessons.find((l) => l.audioLocale.startsWith("en"))!,
  );
  const retained = [
    {
      id: current.id,
      language: "en",
      text: "An earlier published reading stays available.",
    },
  ];
  current.text = "A revised reading needs its own audio identity.";
  const before = structuredClone(retained);
  const result = buildAudioCatalog([current], retained);
  assert.deepEqual(result[0], retained[0]);
  const revised = result.find((item) => item.text === current.text)!;
  assert.ok(revised);
  assert.notEqual(revised.id, retained[0]!.id);
  assert.equal(new Set(result.map((item) => item.id)).size, result.length);
  assert.deepEqual(buildAudioCatalog([current], retained), result);
  assert.deepEqual(retained, before);
});

test("frozen lesson readings and productive models remain represented alongside the current version", () => {
  const current = lessons.find((l) => l.audioLocale.startsWith("en"))!;
  const historical = structuredClone(current);
  historical.text =
    "This earlier release has an independently retained reading.";
  historical.unit!.tasks[0]!.model =
    "My previous productive example is retained.";
  const result = buildAudioCatalog([current], [], [historical]);
  for (const text of [
    current.text,
    historical.text,
    current.unit!.tasks[0]!.model,
    historical.unit!.tasks[0]!.model,
  ])
    assert.ok(
      result.some((item) => item.language === "en" && item.text === text),
      text,
    );
  assert.equal(
    new Set(result.map((item) => `${item.language}:${item.text}`)).size,
    result.length,
  );
});

test("malformed retained catalogs fail before export and source languages remain distinct", () => {
  assert.throws(() => buildAudioCatalog([], {}), /catalog|array/i);
  assert.throws(
    () =>
      buildAudioCatalog([], [{ id: "old", language: "fr", text: "bonjour" }]),
    /language|catalog/i,
  );
  assert.throws(
    () =>
      buildAudioCatalog(
        [],
        [
          { id: "old", language: "en", text: "a" },
          { id: "old", language: "en", text: "b" },
        ],
      ),
    /duplicate.*id/i,
  );
  const result = buildAudioCatalog(
    [],
    [
      { id: "en-year", language: "en", text: "2026" },
      { id: "zh-year", language: "zh", text: "2026" },
    ],
  );
  assert.ok(
    result.some((item) => item.id === "en-year" && item.language === "en"),
  );
  assert.ok(
    result.some((item) => item.id === "zh-year" && item.language === "zh"),
  );
});

test("the complete export plan retains every published input and covers all 340 canonical readings and task models", () => {
  const retained = JSON.parse(
    readFileSync(
      new URL("../scripts/audio-input.json", import.meta.url),
      "utf8",
    ),
  ) as { id: string; language: string; text: string }[];
  const result = buildAudioCatalog(lessons, retained);
  assert.deepEqual(result.slice(0, retained.length), retained);
  assert.equal(new Set(result.map((item) => item.id)).size, result.length);
  for (const lesson of lessons) {
    const language = lesson.audioLocale.startsWith("zh") ? "zh" : "en";
    for (const text of [lesson.text, ...lesson.unit!.tasks.map((t) => t.model)])
      assert.ok(
        result.some((item) => item.language === language && item.text === text),
        lesson.id,
      );
  }
});

test("the export command merges retained and frozen sources atomically in a private destination", async () => {
  const folder = await mkdtemp(join(tmpdir(), "polyglot-audio-export-"));
  const destination = join(folder, "input.json");
  const historyPath = join(folder, "history.json");
  const realInput = new URL("../scripts/audio-input.json", import.meta.url);
  const before = await readFile(realInput);
  const retained = [
    {
      id: lessons[0]!.id,
      language: "en",
      text: "The old published source stays intact.",
    },
  ];
  const historical = {
    ...structuredClone(lessons[0]!),
    text: "A separately frozen lesson also stays intact.",
  };
  try {
    await writeFile(destination, JSON.stringify(retained));
    await writeFile(historyPath, JSON.stringify([historical]));
    const { stdout } = await promisify(execFile)(
      process.execPath,
      [
        "--import",
        "tsx",
        fileURLToPath(new URL("../scripts/export-audio.ts", import.meta.url)),
        destination,
        "--history",
        historyPath,
      ],
      { cwd: fileURLToPath(new URL("../", import.meta.url)), timeout: 30000 },
    );
    const exported = JSON.parse(await readFile(destination, "utf8")) as {
      id: string;
      text: string;
    }[];
    assert.deepEqual(exported[0], retained[0]);
    assert.ok(exported.some((item) => item.text === historical.text));
    assert.ok(
      exported.some(
        (item) => item.text === lessons[0]!.text && item.id !== retained[0]!.id,
      ),
    );
    assert.match(stdout, /retained 1 published sources/u);
    assert.deepEqual(
      await readFile(realInput),
      before,
      "the test must not replace the producer's actual input",
    );
  } finally {
    for (const path of [destination, historyPath])
      await unlink(path).catch((error: NodeJS.ErrnoException) => {
        if (error.code !== "ENOENT") throw error;
      });
    await rmdir(folder);
  }
});
