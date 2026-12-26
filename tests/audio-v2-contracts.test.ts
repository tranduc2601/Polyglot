import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import {
  audioAlignment,
  activeAudioToken,
  findAudioSample,
  type AudioAsset,
  type AudioToken,
} from "../packages/contracts/audio.js";
import { selectOptimalAudioSources } from "../packages/contracts/audio-codec.js";
import {
  allLessons,
  lessons,
  vietnameseLessons,
} from "../apps/learning/content.js";
import { buildAudioCatalog } from "../scripts/audio-catalog.js";
import {
  parseMultiSpeakerDialogue,
  buildMultiVoiceDialogueAlignment,
  tokenizeSourceUnits,
  type MultiVoiceTurnTiming,
} from "../scripts/audio/dialogue-turns.js";

function sha256Hex(value: string): string {
  return createHash("sha256").update(value).digest("hex");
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

test("vi audio lookup, manifest validation, sidecar validation, and codec negotiation pass across real Vietnamese diacritics while failing closed on invalid inputs", () => {
  const viSamples = [
    "Xin chào! Tôi là người Việt Nam.",
    vietnameseLessons[0]!.text,
    vietnameseLessons[1]!.text,
    ...vietnameseLessons.slice(0, 3).map((lesson) => lesson.vocabulary[0]!.term),
  ];

  for (const sampleText of viSamples) {
    const contentHash = sha256Hex(`vi:${sampleText}`);
    const wavSha256 = sha256Hex(`wav:${sampleText}`);
    const alignSha256 = sha256Hex(`align:${sampleText}`);
    const units = tokenizeSourceUnits(sampleText.normalize("NFC"));
    assert.ok(units.length > 0, `expected Vietnamese tokens for ${sampleText}`);
    const tokens = units.map((unit, idx) => ({
      startOffset: unit.start,
      endOffset: unit.end,
      startSeconds: Number((idx * 0.25 + 0.05).toFixed(6)),
      endSeconds: Number((idx * 0.25 + 0.22).toFixed(6)),
    }));
    const durationSeconds = Number((units.length * 0.25 + 0.2).toFixed(6));
    const textSha256 = sha256Hex(sampleText.normalize("NFC"));
    const asset: AudioAsset = {
      id: `vi-sample-${contentHash.slice(0, 8)}`,
      language: "vi",
      text: sampleText.normalize("NFC"),
      src: `/audio/vi/${contentHash}.wav`,
      contentHash,
      sha256: wavSha256,
      durationSeconds,
      sampleRate: 24000,
      channels: 1,
      source: "local-tts",
      voice: "vi_vn_female_01",
      synthetic: true,
      reviewStatus: "reviewed",
      alignmentSrc: `/audio/vi/${contentHash}.json`,
      alignmentSha256: alignSha256,
      alignment: {
        schemaVersion: 1,
        method: "acoustic-forced-v1",
        textSha256,
        wavSha256,
        tokens,
      },
    };
    const manifest = { schemaVersion: 1, assets: [asset] };
    const found = findAudioSample(manifest, sampleText.normalize("NFD"), "vi-VN");
    assert.ok(found, `expected vi lookup match for ${sampleText}`);
    assert.equal(found.language, "vi");
    assert.equal(found.src, `/audio/vi/${contentHash}.wav`);
    assert.equal(found.alignmentSrc, `/audio/vi/${contentHash}.json`);

    const verifiedAlignment = audioAlignment(found, textSha256);
    assert.ok(verifiedAlignment, `expected valid alignment for ${sampleText}`);
    assert.equal(activeAudioToken(verifiedAlignment, tokens[0]!.startSeconds + 0.01), 0);

    const codecSources = selectOptimalAudioSources(
      found,
      {
        sourceWavSha256: wavSha256,
        opus: `/audio-compressed/vi/${contentHash}.ogg`,
        aac: `/audio-compressed/vi/${contentHash}.m4a`,
        opusSha256: sha256Hex(`opus:${sampleText}`),
        aacSha256: sha256Hex(`aac:${sampleText}`),
        opusPreSkipMs: 6.5,
        aacPrimingMs: 42.667,
      },
      () => true,
    );
    assert.deepEqual(
      codecSources.map((c) => c.codec),
      ["opus", "aac", "wav"],
    );
    assert.equal(codecSources[0]!.src, `/audio-compressed/vi/${contentHash}.ogg`);
    assert.equal(codecSources[1]!.src, `/audio-compressed/vi/${contentHash}.m4a`);
    assert.equal(codecSources[2]!.src, `/audio/vi/${contentHash}.wav`);
  }

  const badHash = "a".repeat(64);
  const badAsset: AudioAsset = {
    id: "vi-bad",
    language: "vi",
    text: "Xin chào!",
    src: `/audio/vi/${badHash}.wav`,
    contentHash: badHash,
    sha256: "b".repeat(64),
    durationSeconds: 1.0,
    sampleRate: 24000,
    channels: 1,
    source: "local-tts",
    voice: "vi_vn_female_01",
    synthetic: true,
    reviewStatus: "pending",
  };
  assert.equal(
    findAudioSample({ schemaVersion: 1, assets: [badAsset] }, "Xin chào!", "fr-FR"),
    null,
  );
  assert.equal(
    findAudioSample(
      {
        schemaVersion: 1,
        assets: [{ ...badAsset, src: `/audio/vi/../en/${badHash}.wav` }],
      },
      "Xin chào!",
      "vi-VN",
    ),
    null,
  );
  assert.equal(
    findAudioSample(
      {
        schemaVersion: 1,
        assets: [{ ...badAsset, alignmentSrc: `/audio/en/${badHash}.json`, alignmentSha256: "c".repeat(64) }],
      },
      "Xin chào!",
      "vi-VN",
    ),
    null,
  );
  assert.deepEqual(
    selectOptimalAudioSources(
      {
        src: `/audio/vi/../../etc/passwd.wav`,
        contentHash: badHash,
        language: "vi",
      },
      {
        opus: `/audio-compressed/vi/../secret.ogg`,
        aac: `https://evil.example/audio.m4a`,
      },
      () => true,
    ),
    [],
  );
  assert.deepEqual(
    selectOptimalAudioSources(
      {
        src: `/audio/fr/${badHash}.wav`,
        contentHash: badHash,
        language: "fr" as "en",
      },
      undefined,
      () => true,
    ),
    [],
  );
});

test("buildAudioCatalog extracts all 141 unique VI items when opted in while default remains byte-identical for 340 canonical EN+ZH lessons", () => {
  const retained = JSON.parse(
    readFileSync(new URL("../scripts/audio-input.json", import.meta.url), "utf8"),
  ) as { id: string; language: string; text: string }[];

  const defaultCatalog = buildAudioCatalog(lessons, retained);
  const explicitFalseCatalog = buildAudioCatalog(lessons, retained, [], {
    includeVietnamese: false,
  });
  assert.deepEqual(defaultCatalog, explicitFalseCatalog);
  assert.equal(
    defaultCatalog.filter((item) => item.language === "vi").length,
    0,
  );

  const withViCatalog = buildAudioCatalog(lessons, retained, [], {
    includeVietnamese: true,
  });
  const viItems = withViCatalog.filter((item) => item.language === "vi");
  assert.equal(viItems.length, 141);
  assert.equal(
    new Set(viItems.map((item) => item.text)).size,
    141,
  );
  assert.deepEqual(
    withViCatalog.slice(0, defaultCatalog.length),
    defaultCatalog,
  );
  for (const lesson of vietnameseLessons) {
    assert.ok(
      viItems.some((item) => item.text === lesson.text),
      `missing Vietnamese lesson text for ${lesson.id}`,
    );
  }
});

test("parseMultiSpeakerDialogue identifies exactly 47 multi-speaker dialogues (17 EN + 30 ZH, 0 VI) and flags all 11 single-label false positives as non-multi-speaker", () => {
  const seenLessonIds = new Set<string>();
  const combinedLessons = [...allLessons, ...vietnameseLessons].filter((lesson) => {
    if (seenLessonIds.has(lesson.id)) return false;
    seenLessonIds.add(lesson.id);
    return true;
  });

  const multiCounts = { en: 0, zh: 0, vi: 0 };
  for (const lesson of combinedLessons) {
    const language = lesson.audioLocale.startsWith("zh")
      ? "zh"
      : lesson.audioLocale.startsWith("vi")
        ? "vi"
        : "en";
    const parsed = parseMultiSpeakerDialogue(lesson.text, language);
    if (parsed.isMultiSpeaker) {
      multiCounts[language] += 1;
      assert.ok(parsed.distinctSpeakers.length >= 2, lesson.id);
    }
  }
  assert.equal(multiCounts.en, 17);
  assert.equal(multiCounts.zh, 30);
  assert.equal(multiCounts.vi, 0);
  assert.equal(multiCounts.en + multiCounts.zh + multiCounts.vi, 47);

  const audioInputs = JSON.parse(
    readFileSync(new URL("../scripts/audio-input.json", import.meta.url), "utf8"),
  ) as { id: string; language: "en" | "zh"; text: string }[];

  const singleLabelIds = [
    "zh-7-06-speaking-model",
    "zh-9-04",
    "en-b1-14-writing-extended-model",
    "zh-foundations-04",
    "zh-foundations-11",
    "zh-foundations-16",
    "zh-foundations-19",
    "zh-1-12",
    "zh-3-20",
    "zh-8-12",
    "zh-9-12",
  ];
  assert.equal(singleLabelIds.length, 11);

  for (const targetId of singleLabelIds) {
    const item = audioInputs.find((entry) => entry.id === targetId);
    assert.ok(item, `expected single-label item ${targetId} in audio-input.json`);
    const parsed = parseMultiSpeakerDialogue(item.text, item.language);
    assert.equal(
      parsed.isMultiSpeaker,
      false,
      `expected ${targetId} to be flagged as isMultiSpeaker: false`,
    );
    assert.equal(parsed.turns.length, 1);
    assert.equal(parsed.turns[0]!.spokenText, item.text);
  }
});

test("buildMultiVoiceDialogueAlignment produces valid Option A micro-slot alignment accepted by audioAlignment for real EN (en-a1-01) and ZH (zh-1-01) dialogues", () => {
  const cases: { id: string; language: "en" | "zh" }[] = [
    { id: "en-a1-01", language: "en" },
    { id: "zh-1-01", language: "zh" },
  ];

  for (const { id, language } of cases) {
    const lesson = allLessons.find((l) => l.id === id);
    assert.ok(lesson, `missing lesson ${id}`);
    const parsed = parseMultiSpeakerDialogue(lesson.text, language);
    assert.equal(parsed.isMultiSpeaker, true, `expected ${id} to be multi-speaker`);

    const { turns, totalDurationSeconds } = synthesizeTurnTimings(lesson.text, language);
    const wavSha256 = sha256Hex(`wav:${id}`);
    const textSha256 = sha256Hex(lesson.text);
    const alignment = buildMultiVoiceDialogueAlignment(
      lesson.text,
      turns,
      totalDurationSeconds,
      { wavSha256, textSha256 },
    );

    const contentHash = sha256Hex(`${language}:${lesson.text}`);
    const asset: AudioAsset = {
      id,
      language,
      text: lesson.text,
      src: `/audio/${language}/${contentHash}.wav`,
      contentHash,
      sha256: wavSha256,
      durationSeconds: totalDurationSeconds,
      sampleRate: 24000,
      channels: 1,
      source: "local-tts",
      voice: language === "en" ? "en_multi_v2" : "zh_multi_v2",
      synthetic: true,
      reviewStatus: "reviewed",
      alignment,
    };

    const validated = audioAlignment(asset, textSha256);
    assert.ok(validated, `audioAlignment() rejected generated alignment for ${id}`);

    for (let i = 0; i < validated.tokens.length; i++) {
      const token = validated.tokens[i]!;
      assert.ok(token.startSeconds < token.endSeconds, `non-monotonic token ${i} in ${id}`);
      if (i > 0) {
        assert.ok(
          token.startSeconds >= validated.tokens[i - 1]!.endSeconds,
          `overlapping tokens ${i - 1} and ${i} in ${id}`,
        );
      }
    }

    const labelTurns = parsed.turns.filter((t) => t.speaker.length > 0);
    assert.ok(labelTurns.length >= 2);
    for (const labelTurn of labelTurns) {
      const labelTokens: AudioToken[] = validated.tokens.filter(
        (token: AudioToken) =>
          token.startOffset >= labelTurn.labelStartOffset &&
          token.endOffset <= labelTurn.labelEndOffset,
      );
      assert.ok(labelTokens.length >= 1, `missing micro-slot token for label ${labelTurn.speaker} in ${id}`);
      for (const lt of labelTokens) {
        const dur = Number((lt.endSeconds - lt.startSeconds).toFixed(6));
        assert.equal(dur, 0.001, `expected 0.001s micro-slot for ${labelTurn.speaker} in ${id}`);
      }
    }
  }
});

test("scripts/audio/alignment.py regex covers all Vietnamese Unicode diacritics and preserves EN/ZH tokenization parity", () => {
  const pySource = readFileSync(
    new URL("../scripts/audio/alignment.py", import.meta.url),
    "utf8",
  );
  assert.match(pySource, /\\u0100-\\u024f/u);
  assert.match(pySource, /\\u1e00-\\u1eff/u);
  assert.match(pySource, /\\u0300-\\u036f/u);
  assert.match(pySource, /def source_units\(text\):/u);
  assert.match(pySource, /def utf16_offset\(text, offset\):/u);

  const latinLetter = "A-Za-z\\u00c0-\\u00d6\\u00d8-\\u00f6\\u00f8-\\u00ff\\u0100-\\u024f\\u1e00-\\u1eff";
  const latinWord = `(?:[${latinLetter}][\\u0300-\\u036f]*)+`;
  const unitRe = new RegExp(
    `[0-9]{2,4}年(?:[0-9]{1,2}月(?:[0-9]{1,2}[日号])?)?` +
      `|[0-9]{1,2}月[0-9]{1,2}[日号]` +
      `|[0-9]+(?:,[0-9]{3})*(?:[.:/][0-9]+)*(?:st|nd|rd|th)?(?:\\s*[%％])?` +
      `|[\\u3400-\\u9fff〇]儿?` +
      `|${latinWord}(?:['’\\-]${latinWord})*`,
    "gu",
  );

  const viCatalog = buildAudioCatalog([], [], [], { includeVietnamese: true }).filter(
    (item) => item.language === "vi",
  );
  assert.equal(viCatalog.length, 141);

  for (const item of viCatalog) {
    const text = item.text.normalize("NFC");
    let offset = 0;
    let count = 0;
    for (const match of text.matchAll(unitRe)) {
      const start = match.index!;
      const gap = text.slice(offset, start);
      assert.equal(
        /[\p{L}\p{N}]/u.test(gap),
        false,
        `uncovered alphanumeric in gap "${gap}" for ${item.id}: ${text}`,
      );
      offset = start + match[0].length;
      count += 1;
    }
    const tail = text.slice(offset);
    assert.equal(
      /[\p{L}\p{N}]/u.test(tail),
      false,
      `uncovered alphanumeric in tail "${tail}" for ${item.id}: ${text}`,
    );
    assert.ok(count > 0, `no units matched for ${item.id}`);
  }
});
