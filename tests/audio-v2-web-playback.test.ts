import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  activeAudioToken,
  audioAlignment,
  findAudioSample,
  type AudioAsset,
  type AudioToken,
} from "../packages/contracts/audio.js";
import {
  selectOptimalAudioSources,
  type CompressedAudioManifest,
} from "../packages/contracts/audio-codec.js";
import {
  loadCompressedAudioManifest,
  readVerifiedAudioAsset,
  resetCompressedAudioManifestCacheForTests,
  resolveAudioAsset,
  textDigest,
} from "../apps/web/src/audio-data.js";
import { SampleText } from "../apps/web/src/audio-sample.js";
import { allLessons, vietnameseLessons } from "../apps/learning/content.js";
import {
  buildMultiVoiceDialogueAlignment,
  parseMultiSpeakerDialogue,
  tokenizeSourceUnits,
  type MultiVoiceTurnTiming,
} from "../scripts/audio/dialogue-turns.js";

function sha256Hex(value: string | Uint8Array): string {
  return createHash("sha256").update(value).digest("hex");
}

function makeBinaryResponse(bytes: Uint8Array, contentType: string): Response {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return new Response(copy, {
    status: 200,
    headers: {
      "content-type": contentType,
      "content-length": String(copy.byteLength),
    },
  });
}

function makeJsonResponse(payload: unknown): Response {
  const bytes = new TextEncoder().encode(JSON.stringify(payload));
  return makeBinaryResponse(bytes, "application/json");
}

function withMockedFetch<T>(
  routes: Map<string, () => Response>,
  run: () => Promise<T>,
): Promise<T> {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = (async (input: RequestInfo | URL) => {
    const key = typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
    const handler = routes.get(key);
    if (!handler) {
      return new Response("Not Found", { status: 404 });
    }
    return handler();
  }) as typeof fetch;
  return run().finally(() => {
    globalThis.fetch = originalFetch;
    resetCompressedAudioManifestCacheForTests();
  });
}

function synthesizeTurnTimings(
  text: string,
  language: "en" | "zh" | "vi",
): { turns: MultiVoiceTurnTiming[]; totalDurationSeconds: number } {
  const parsed = parseMultiSpeakerDialogue(text, language);
  const timings: MultiVoiceTurnTiming[] = [];
  let cursor = 0.05;
  for (let i = 0; i < parsed.turns.length; i++) {
    const turn = parsed.turns[i]!;
    const units = tokenizeSourceUnits(turn.spokenText);
    const tokens = units.map((unit) => {
      const startSeconds = Number(cursor.toFixed(6));
      cursor += 0.18;
      const endSeconds = Number(cursor.toFixed(6));
      cursor += 0.02;
      return {
        startOffset: unit.start,
        endOffset: unit.end,
        startSeconds,
        endSeconds,
      };
    });
    timings.push({
      turnIndex: i,
      speaker: turn.speaker,
      labelStartOffset: turn.labelStartOffset,
      labelEndOffset: turn.labelEndOffset,
      turnStartOffset: turn.startOffset,
      tokens,
    });
    cursor += 0.25;
  }
  return { turns: timings, totalDurationSeconds: Number((cursor + 0.1).toFixed(6)) };
}

test("Vietnamese accented lesson resolves manifest + Opus variant and progresses alignment highlight", async () => {
  const lesson = vietnameseLessons[0]!;
  assert.equal(lesson.audioLocale, "vi-VN");
  const normalizedText = lesson.text.normalize("NFC").trim();
  const contentHash = sha256Hex(`vi:${normalizedText}`);
  const wavBytes = new Uint8Array([82, 73, 70, 70, 1, 2, 3, 4]);
  const opusBytes = new Uint8Array([79, 103, 103, 83, 5, 6, 7, 8, 9]);
  const wavSha256 = sha256Hex(wavBytes);
  const opusSha256 = sha256Hex(opusBytes);
  const textSha256 = await textDigest(normalizedText);

  const units = tokenizeSourceUnits(normalizedText);
  assert.ok(units.length >= 4);
  const tokens = units.map((unit, idx) => ({
    startOffset: unit.start,
    endOffset: unit.end,
    startSeconds: Number((idx * 0.25 + 0.05).toFixed(6)),
    endSeconds: Number((idx * 0.25 + 0.22).toFixed(6)),
  }));
  const durationSeconds = Number((units.length * 0.25 + 0.2).toFixed(6));

  const sidecarPayload = {
    id: lesson.id,
    language: "vi" as const,
    text: normalizedText,
    src: `/audio/vi/${contentHash}.wav`,
    contentHash,
    sha256: wavSha256,
    durationSeconds,
    sampleRate: 24000,
    channels: 1,
    source: "local-tts" as const,
    voice: "edge-tts:vi-VN-HoaiMyNeural",
    synthetic: true as const,
    reviewStatus: "reviewed" as const,
    alignment: {
      schemaVersion: 1 as const,
      method: "acoustic-forced-v1" as const,
      textSha256,
      wavSha256,
      tokens,
    },
  };
  const sidecarBytes = new TextEncoder().encode(JSON.stringify(sidecarPayload));
  const alignmentSha256 = sha256Hex(sidecarBytes);

  const manifestAsset: AudioAsset = {
    id: lesson.id,
    language: "vi",
    text: normalizedText,
    src: `/audio/vi/${contentHash}.wav`,
    contentHash,
    sha256: wavSha256,
    durationSeconds,
    sampleRate: 24000,
    channels: 1,
    source: "local-tts",
    voice: "edge-tts:vi-VN-HoaiMyNeural",
    synthetic: true,
    reviewStatus: "reviewed",
    alignmentSrc: `/audio/vi/${contentHash}.json`,
    alignmentSha256,
  };
  const manifest = { schemaVersion: 1, assets: [manifestAsset] };
  const compressedManifest: CompressedAudioManifest = {
    schemaVersion: 1,
    variants: {
      [manifestAsset.src]: {
        sourceWavSha256: wavSha256,
        opus: `/audio-compressed/vi/${contentHash}.ogg`,
        opusSha256,
        opusPreSkipMs: 6.5,
        durationSeconds,
      },
    },
  };

  const routes = new Map<string, () => Response>([
    ["/audio/manifest.json", () => makeJsonResponse(manifest)],
    [manifestAsset.alignmentSrc!, () => makeBinaryResponse(sidecarBytes, "application/json")],
    [
      "/audio-compressed/audio-compressed-manifest.json",
      () => makeJsonResponse(compressedManifest),
    ],
    [
      `/audio-compressed/vi/${contentHash}.ogg`,
      () => makeBinaryResponse(opusBytes, 'audio/ogg; codecs="opus"'),
    ],
  ]);

  await withMockedFetch(routes, async () => {
    resetCompressedAudioManifestCacheForTests();
    const selected = findAudioSample(manifest, normalizedText.normalize("NFD"), lesson.audioLocale);
    assert.ok(selected);
    assert.equal(selected.language, "vi");

    const controller = new AbortController();
    const resolved = await resolveAudioAsset(selected, textSha256, controller.signal);
    const verifiedAlignment = audioAlignment(resolved, textSha256);
    assert.ok(verifiedAlignment);

    const loadedCompressed = await loadCompressedAudioManifest();
    assert.ok(loadedCompressed);
    const candidates = selectOptimalAudioSources(
      resolved,
      loadedCompressed.variants[resolved.src],
      () => true,
    );
    assert.equal(candidates[0]?.codec, "opus");
    assert.equal(candidates[0]?.src, `/audio-compressed/vi/${contentHash}.ogg`);

    const verifiedPayload = await readVerifiedAudioAsset(
      resolved,
      loadedCompressed,
      controller.signal,
      () => true,
    );
    assert.equal(verifiedPayload.codec, "opus");
    assert.equal(verifiedPayload.src, `/audio-compressed/vi/${contentHash}.ogg`);
    assert.equal(verifiedPayload.blob.size, opusBytes.byteLength);

    for (let idx = 0; idx < Math.min(5, verifiedAlignment.tokens.length); idx++) {
      const tok = verifiedAlignment.tokens[idx]!;
      const activeIndex = activeAudioToken(verifiedAlignment, tok.startSeconds + 0.01);
      assert.equal(activeIndex, idx);
      const html = renderToStaticMarkup(
        React.createElement(SampleText, {
          text: normalizedText,
          alignment: verifiedAlignment,
          current: activeIndex,
          lesson,
        }),
      );
      const expectedWord = normalizedText.slice(tok.startOffset, tok.endOffset);
      assert.ok(html.includes(`data-current="true">${expectedWord}<`));
      assert.equal(html.includes("edge-tts:"), false);
    }
  });
});

test("Multi-voice EN and ZH dialogues prefer verified static assets and advance smoothly across 0.001s micro-slots", async () => {
  const cases = [
    {
      id: "en-a1-01",
      language: "en" as const,
      voice: "edge-tts:en-US-EmmaNeural+en-US-BrianNeural",
    },
    {
      id: "zh-1-01",
      language: "zh" as const,
      voice: "edge-tts:zh-CN-XiaoxiaoNeural+zh-CN-YunxiNeural",
    },
  ];

  for (const item of cases) {
    const lesson = allLessons.find((entry) => entry.id === item.id);
    assert.ok(lesson);
    const normalizedText = lesson.text.normalize("NFC").trim();
    const parsed = parseMultiSpeakerDialogue(normalizedText, item.language);
    assert.equal(parsed.isMultiSpeaker, true);
    assert.ok(parsed.distinctSpeakers.length >= 2);

    const { turns, totalDurationSeconds } = synthesizeTurnTimings(normalizedText, item.language);
    const wavBytes = new Uint8Array([82, 73, 70, 70, 11, 22, 33, 44]);
    const opusBytes = new Uint8Array([79, 103, 103, 83, 44, 55, 66, 77]);
    const wavSha256 = sha256Hex(wavBytes);
    const opusSha256 = sha256Hex(opusBytes);
    const textSha256 = await textDigest(normalizedText);
    const contentHash = sha256Hex(`${item.language}:${normalizedText}`);

    const alignment = buildMultiVoiceDialogueAlignment(
      normalizedText,
      turns,
      totalDurationSeconds,
      { wavSha256, textSha256 },
    );

    const sidecarPayload = {
      id: lesson.id,
      language: item.language,
      text: normalizedText,
      src: `/audio/${item.language}/${contentHash}.wav`,
      contentHash,
      sha256: wavSha256,
      durationSeconds: totalDurationSeconds,
      sampleRate: 24000,
      channels: 1,
      source: "local-tts" as const,
      voice: item.voice,
      synthetic: true as const,
      reviewStatus: "reviewed" as const,
      alignment,
    };
    const sidecarBytes = new TextEncoder().encode(JSON.stringify(sidecarPayload));
    const alignmentSha256 = sha256Hex(sidecarBytes);

    const manifestAsset: AudioAsset = {
      id: lesson.id,
      language: item.language,
      text: normalizedText,
      src: `/audio/${item.language}/${contentHash}.wav`,
      contentHash,
      sha256: wavSha256,
      durationSeconds: totalDurationSeconds,
      sampleRate: 24000,
      channels: 1,
      source: "local-tts",
      voice: item.voice,
      synthetic: true,
      reviewStatus: "reviewed",
      alignmentSrc: `/audio/${item.language}/${contentHash}.json`,
      alignmentSha256,
    };
    const manifest = { schemaVersion: 1, assets: [manifestAsset] };
    const compressedManifest: CompressedAudioManifest = {
      schemaVersion: 1,
      variants: {
        [manifestAsset.src]: {
          sourceWavSha256: wavSha256,
          opus: `/audio-compressed/${item.language}/${contentHash}.ogg`,
          opusSha256,
          opusPreSkipMs: 6.5,
          durationSeconds: totalDurationSeconds,
        },
      },
    };

    const routes = new Map<string, () => Response>([
      ["/audio/manifest.json", () => makeJsonResponse(manifest)],
      [manifestAsset.alignmentSrc!, () => makeBinaryResponse(sidecarBytes, "application/json")],
      [
        "/audio-compressed/audio-compressed-manifest.json",
        () => makeJsonResponse(compressedManifest),
      ],
      [
        `/audio-compressed/${item.language}/${contentHash}.ogg`,
        () => makeBinaryResponse(opusBytes, 'audio/ogg; codecs="opus"'),
      ],
    ]);

    await withMockedFetch(routes, async () => {
      resetCompressedAudioManifestCacheForTests();
      const selected = findAudioSample(manifest, normalizedText, lesson.audioLocale);
      assert.ok(selected);
      assert.equal(selected.voice, item.voice);

      const controller = new AbortController();
      const resolved = await resolveAudioAsset(selected, textSha256, controller.signal);
      const verifiedAlignment = audioAlignment(resolved, textSha256);
      assert.ok(verifiedAlignment);

      const loadedCompressed = await loadCompressedAudioManifest();
      const payload = await readVerifiedAudioAsset(
        resolved,
        loadedCompressed,
        controller.signal,
        () => true,
      );
      assert.equal(payload.codec, "opus");

      const microSlots = verifiedAlignment.tokens
        .map((token, index) => ({ token, index }))
        .filter(({ token }) => Number((token.endSeconds - token.startSeconds).toFixed(6)) === 0.001);
      assert.ok(microSlots.length >= 2);

      let previousSpokenIndex = -1;
      for (const turn of parsed.turns.filter((t) => t.speaker.length > 0).slice(0, 4)) {
        const labelSlotIndices: Array<{ token: AudioToken; index: number }> =
          verifiedAlignment.tokens
            .map((token, index) => ({ token, index }))
            .filter(
              ({ token }) =>
                token.startOffset >= turn.labelStartOffset &&
                token.endOffset <= turn.labelEndOffset,
            );
        assert.ok(labelSlotIndices.length >= 1);
        for (const slot of labelSlotIndices) {
          assert.equal(
            Number((slot.token.endSeconds - slot.token.startSeconds).toFixed(6)),
            0.001,
          );
          const atMicroSlot = activeAudioToken(
            verifiedAlignment,
            slot.token.startSeconds + 0.0005,
          );
          assert.equal(atMicroSlot, slot.index);
        }

        const firstSpokenIndex: number = labelSlotIndices[labelSlotIndices.length - 1]!.index + 1;
        const firstSpokenToken: AudioToken | undefined = verifiedAlignment.tokens[firstSpokenIndex];
        assert.ok(firstSpokenToken);
        const afterMicroSlot = activeAudioToken(
          verifiedAlignment,
          firstSpokenToken.startSeconds + 0.01,
        );
        assert.equal(afterMicroSlot, firstSpokenIndex);
        assert.ok(afterMicroSlot > previousSpokenIndex);
        previousSpokenIndex = afterMicroSlot;

        const html = renderToStaticMarkup(
          React.createElement(SampleText, {
            text: normalizedText,
            alignment: verifiedAlignment,
            current: afterMicroSlot,
            lesson,
          }),
        );
        assert.match(html, /data-active-turn="true"/);
        assert.match(html, /data-current="true"/);
        assert.equal(html.includes("edge-tts:"), false);
      }
    });
  }
});

test("AudioSample prefers static playback over browser TTS when asset exists and does not expose raw voice strings", () => {
  const source = readFileSync(
    new URL("../apps/web/src/audio-sample.tsx", import.meta.url),
    "utf8",
  );
  assert.match(
    source,
    /const preferDialogueTts\s*=\s*\(!asset \|\| failed\) && hasMultiSpeakerDialogue/,
  );
  assert.match(
    source,
    /async function play\(restart = false\)[\s\S]*if \(!asset \|\| !element \|\| failed\)[\s\S]*startDialogueTts\(0, rate\);[\s\S]*return;[\s\S]*\}[\s\S]*await playStaticAsset\(restart\);/,
  );
  assert.equal(source.includes("asset.voice"), false);
  assert.equal(source.includes('language === "en" || language === "zh"'), false);
});
