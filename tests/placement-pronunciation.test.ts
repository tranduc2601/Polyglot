import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { openDatabase } from "../packages/runtime/database.js";
import { createPlacementPronunciation } from "../apps/learning/placement-pronunciation.js";

test("placement pronunciation is off by default and requires an explicit provider and positive allowance", async () => {
  const db = await openDatabase({
    name: `placement-provider-off-${randomUUID()}`,
  });
  try {
    assert.equal(await createPlacementPronunciation(db, {}), undefined);
    assert.equal(
      await createPlacementPronunciation(db, {
        PLACEMENT_PRONUNCIATION_PROVIDER: "azure",
        PLACEMENT_PRONUNCIATION_MAX_SECONDS_PER_DAY: "0",
      }),
      undefined,
    );
    await assert.rejects(
      createPlacementPronunciation(db, {
        PLACEMENT_PRONUNCIATION_PROVIDER: "wrong",
      }),
      /Invalid/,
    );
    await assert.rejects(
      createPlacementPronunciation(db, {
        PLACEMENT_PRONUNCIATION_PROVIDER: "azure",
        PLACEMENT_PRONUNCIATION_MAX_SECONDS_PER_DAY: "1",
      }),
      /Incomplete/,
    );
    assert.equal(
      (
        await db.query(
          "SELECT 1 FROM information_schema.tables WHERE table_name='learning_placement_pronunciation_usage'",
        )
      ).rows.length,
      0,
    );
  } finally {
    await db.close();
  }
});

test("placement adapter reserves its own server UTC allowance before a mocked provider request and never writes Tutor usage", async () => {
  const db = await openDatabase({
    name: `placement-provider-budget-${randomUUID()}`,
  });
  const original = globalThis.fetch;
  let calls = 0;
  try {
    const provider = await createPlacementPronunciation(db, {
      PLACEMENT_PRONUNCIATION_PROVIDER: "azure",
      PLACEMENT_PRONUNCIATION_MAX_SECONDS_PER_DAY: "1",
      AZURE_SPEECH_KEY: "dummy-placement-key",
      AZURE_SPEECH_REGION: "eastus",
    });
    globalThis.fetch = async (input, init) => {
      calls++;
      assert.ok(
        String(input).startsWith("https://eastus.stt.speech.microsoft.com/"),
      );
      assert.equal(init?.method, "POST");
      return new Response(
        JSON.stringify({
          RecognitionStatus: "Success",
          NBest: [{ PronScore: 81, Words: [] }],
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      );
    };
    const wav = Buffer.alloc(32044);
    wav.write("RIFF");
    wav.writeUInt32LE(wav.length - 8, 4);
    wav.write("WAVEfmt ", 8);
    wav.writeUInt32LE(16, 16);
    wav.writeUInt16LE(1, 20);
    wav.writeUInt16LE(1, 22);
    wav.writeUInt32LE(16000, 24);
    wav.writeUInt32LE(32000, 28);
    wav.writeUInt16LE(2, 32);
    wav.writeUInt16LE(16, 34);
    wav.write("data", 36);
    wav.writeUInt32LE(32000, 40);
    const input = {
      wav: wav.toString("base64"),
      reference: "Hello.",
      locale: "en-US",
      signal: AbortSignal.timeout(5000),
    };
    const result = await provider!(input);
    assert.equal(result.score, 81);
    assert.equal(result.requiresHumanCalibration, true);
    await assert.rejects(provider!(input), { code: "SPEECH_LIMIT" });
    assert.equal(calls, 1, "a quota denial must happen before fetch");
    assert.equal(
      (
        await db.query(
          "SELECT 1 FROM information_schema.tables WHERE table_name='tutor_pronunciation_usage'",
        )
      ).rows.length,
      0,
    );
    assert.equal(
      Number(
        (
          await db.query<{ seconds: number }>(
            "SELECT seconds FROM learning_placement_pronunciation_usage",
          )
        ).rows[0]!.seconds,
      ),
      1,
    );
  } finally {
    globalThis.fetch = original;
    await db.close();
  }
});
