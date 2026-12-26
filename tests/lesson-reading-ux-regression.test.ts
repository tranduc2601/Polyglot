import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { curriculumLessons } from "../apps/learning/curriculum/index.js";
import { SampleText } from "../apps/web/src/audio-sample.js";
import {
  assignSpeakerVoiceProfiles,
  computeDialogueTurnSpans,
  computeFullPassageProgressRatio,
  hasMatchingSpeechVoice,
  mapProgressRatioToTurn,
  parseDialogueTurns,
  parseDialogueTurnsWithOffsets,
  playDialogueSpeech,
  stripSpeakerLabelsForSpeech,
} from "../apps/web/src/dialogue-speech.js";
import { ensureHanziPinyinLoaded } from "../apps/web/src/lesson-phonetics.js";
import type { AudioAlignment } from "../packages/contracts/audio.js";

const WEB_SRC = path.resolve(process.cwd(), "apps/web/src");
const readWeb = (file: string) => fs.readFileSync(path.join(WEB_SRC, file), "utf8");

test("zh-1-01 dialogue parses all Chinese speaker turns without misclassifying inline prompt colons", () => {
  const zhLesson = curriculumLessons.find((l) => l.id === "zh-1-01");
  assert.ok(zhLesson);
  const turns = parseDialogueTurnsWithOffsets(zhLesson.text);
  assert.equal(turns.length, 10);
  assert.deepEqual(
    turns.map((t) => t.speaker),
    ["老师", "安", "老师", "安", "老师", "安", "老师", "安", "老师", "安"],
  );
  assert.ok(turns[4]?.text.includes("请再说一次：你好。"));
  const stripped = stripSpeakerLabelsForSpeech(zhLesson.text);
  assert.doesNotMatch(stripped, /老师\s*[:：]/);
  assert.doesNotMatch(stripped, /安\s*[:：]/);
  assert.ok(stripped.includes("请再说一次：你好。"));
});

test("SampleText unified renderer preserves DialogueLine, SpeakerBadge, and Pinyin ruby identically between idle and playing states", async () => {
  await ensureHanziPinyinLoaded();
  const zhLesson = curriculumLessons.find((l) => l.id === "zh-1-01")!;
  const enLesson = curriculumLessons.find((l) => l.id === "en-a1-01")!;

  const zhAlignment: AudioAlignment = {
    schemaVersion: 1,
    method: "native-duration-v1",
    textSha256: "a".repeat(64),
    wavSha256: "b".repeat(64),
    tokens: [
      { startOffset: 0, endOffset: 2, startSeconds: 0.05, endSeconds: 0.4 },
      { startOffset: 3, endOffset: 5, startSeconds: 0.5, endSeconds: 1.0 },
      { startOffset: 6, endOffset: 9, startSeconds: 1.1, endSeconds: 1.6 },
    ],
  };

  const zhIdleHtml = renderToStaticMarkup(
    React.createElement(SampleText, {
      text: zhLesson.text,
      alignment: zhAlignment,
      current: -1,
      activeTurnIndex: -1,
      activeCharRange: null,
      lesson: zhLesson,
      showPhonetics: true,
      pinyinReady: true,
    }),
  );

  const zhPlayingAlignmentHtml = renderToStaticMarkup(
    React.createElement(SampleText, {
      text: zhLesson.text,
      alignment: zhAlignment,
      current: 1,
      activeTurnIndex: -1,
      activeCharRange: null,
      lesson: zhLesson,
      showPhonetics: true,
      pinyinReady: true,
    }),
  );

  const zhPlayingTtsHtml = renderToStaticMarkup(
    React.createElement(SampleText, {
      text: zhLesson.text,
      alignment: zhAlignment,
      current: -1,
      activeTurnIndex: 1,
      activeCharRange: { startOffset: 18, endOffset: 20 },
      lesson: zhLesson,
      showPhonetics: true,
      pinyinReady: true,
    }),
  );

  const count = (html: string, re: RegExp) => (html.match(re) ?? []).length;

  assert.equal(count(zhIdleHtml, /class="dialogue-turn-row"/g), 10);
  assert.equal(count(zhPlayingAlignmentHtml, /class="dialogue-turn-row"/g), 10);
  assert.equal(count(zhPlayingTtsHtml, /class="dialogue-turn-row"/g), 10);

  assert.equal(count(zhIdleHtml, /class="speaker-badge-chip"/g), 10);
  assert.equal(count(zhPlayingAlignmentHtml, /class="speaker-badge-chip"/g), 10);
  assert.equal(count(zhPlayingTtsHtml, /class="speaker-badge-chip"/g), 10);

  const idleRubyCount = count(zhIdleHtml, /<ruby class="phonetic-word">/g);
  assert.ok(idleRubyCount > 20);
  assert.equal(count(zhPlayingAlignmentHtml, /<ruby class="phonetic-word">/g), idleRubyCount);
  assert.equal(count(zhPlayingTtsHtml, /<ruby class="phonetic-word">/g), idleRubyCount);

  assert.match(zhPlayingAlignmentHtml, /data-current="true"/);
  assert.match(zhPlayingTtsHtml, /data-active-turn="true"/);
  assert.match(zhPlayingTtsHtml, /data-current="true"/);

  const enIdleHtml = renderToStaticMarkup(
    React.createElement(SampleText, {
      text: enLesson.text,
      alignment: null,
      current: -1,
      activeTurnIndex: -1,
      activeCharRange: null,
      lesson: enLesson,
      showPhonetics: true,
    }),
  );
  const enPlayingHtml = renderToStaticMarkup(
    React.createElement(SampleText, {
      text: enLesson.text,
      alignment: null,
      current: -1,
      activeTurnIndex: 1,
      activeCharRange: { startOffset: 170, endOffset: 175 },
      lesson: enLesson,
      showPhonetics: true,
    }),
  );
  assert.equal(count(enIdleHtml, /class="dialogue-turn-row"/g), 5);
  assert.equal(count(enPlayingHtml, /class="dialogue-turn-row"/g), 5);
  assert.equal(count(enIdleHtml, /class="speaker-badge-chip"/g), 5);
  assert.equal(count(enPlayingHtml, /class="speaker-badge-chip"/g), 5);
  assert.doesNotMatch(enPlayingHtml, />Ben:/);
  assert.doesNotMatch(enPlayingHtml, />Linh:/);
});

test("assignSpeakerVoiceProfiles and playDialogueSpeech strip speaker labels and assign distinct voices per speaker", () => {
  const enLesson = curriculumLessons.find((l) => l.id === "en-a1-01")!;
  const turns = parseDialogueTurns(enLesson.text);
  const mockVoices = [
    { name: "Microsoft David - English (United States)", lang: "en-US" },
    { name: "Microsoft Zira - English (United States)", lang: "en-US" },
    { name: "Google UK English Female", lang: "en-GB" },
  ];

  const assignments = assignSpeakerVoiceProfiles(turns, mockVoices, "en-US");
  const ben = assignments.get("ben");
  const linh = assignments.get("linh");
  const maya = assignments.get("maya");
  assert.ok(ben && linh && maya);
  assert.notEqual(ben.voice?.name, linh.voice?.name);
  assert.notEqual(linh.voice?.name, maya.voice?.name);
  assert.notEqual(ben.voice?.name, maya.voice?.name);
  assert.notEqual(ben.pitch, linh.pitch);
  assert.notEqual(linh.pitch, maya.pitch);

  const singleVoiceAssignments = assignSpeakerVoiceProfiles(
    turns,
    [mockVoices[0]!],
    "en-US",
  );
  const sBen = singleVoiceAssignments.get("ben")!;
  const sLinh = singleVoiceAssignments.get("linh")!;
  const sMaya = singleVoiceAssignments.get("maya")!;
  assert.notEqual(sBen.pitch, sLinh.pitch);
  assert.notEqual(sLinh.pitch, sMaya.pitch);

  const spoken: { text: string; voice: string | null; pitch: number; rate: number }[] = [];
  const prevWindow = (globalThis as Record<string, unknown>).window;
  const prevUtterance = (globalThis as Record<string, unknown>).SpeechSynthesisUtterance;
  const prevSetTimeout = globalThis.setTimeout;

  class MockUtterance {
    text: string;
    lang = "";
    rate = 1;
    pitch = 1;
    voice: { name: string; lang: string } | null = null;
    onend: (() => void) | null = null;
    onerror: (() => void) | null = null;
    onboundary: ((e: unknown) => void) | null = null;
    constructor(t: string) {
      this.text = t;
    }
  }

  (globalThis as Record<string, unknown>).SpeechSynthesisUtterance = MockUtterance;
  (globalThis as Record<string, unknown>).setTimeout = ((fn: () => void) => {
    fn();
    return 0 as unknown as ReturnType<typeof setTimeout>;
  }) as typeof setTimeout;
  (globalThis as Record<string, unknown>).window = {
    speechSynthesis: {
      cancel: () => {},
      getVoices: () => mockVoices,
      speak: (u: MockUtterance) => {
        spoken.push({
          text: u.text,
          voice: u.voice?.name ?? null,
          pitch: u.pitch,
          rate: u.rate,
        });
        u.onend?.();
      },
    },
  };

  try {
    let ended = false;
    const cancel = playDialogueSpeech(
      enLesson.text,
      "en-US",
      () => {
        ended = true;
      },
      undefined,
      { rate: 1 },
    );
    assert.equal(ended, true);
    assert.ok(spoken.length >= 6);
    for (const item of spoken) {
      assert.doesNotMatch(item.text, /\b(?:Ben|Linh|Maya)\s*:/);
    }
    const distinctVoices = new Set(spoken.map((item) => item.voice).filter(Boolean));
    const distinctPitches = new Set(spoken.map((item) => item.pitch));
    assert.ok(distinctVoices.size >= 3);
    assert.ok(distinctPitches.size >= 3);
    cancel();
  } finally {
    globalThis.setTimeout = prevSetTimeout;
    if (prevWindow === undefined) {
      delete (globalThis as Record<string, unknown>).window;
    } else {
      (globalThis as Record<string, unknown>).window = prevWindow;
    }
    if (prevUtterance === undefined) {
      delete (globalThis as Record<string, unknown>).SpeechSynthesisUtterance;
    } else {
      (globalThis as Record<string, unknown>).SpeechSynthesisUtterance = prevUtterance;
    }
  }
});

test("reading passage CSS and Lenis config have no wheel-scroll trap, nested card borders, dock overlap, or white-on-white button contrast", () => {
  const smoothScroll = readWeb("smooth-scroll.ts");
  const mediaCss = readWeb("media-controls.css");
  const styleCss = readWeb("style.css");
  const polishCss = readWeb("impeccable-polish.css");
  const cinematicCss = readWeb("cinematic.css");

  assert.equal(smoothScroll.includes("allowNestedScroll: true"), true);
  assert.equal(smoothScroll.includes("naiveDimensions: true"), true);

  assert.match(polishCss, /#lesson-reading \.audio-sample-text\s*\{[^}]*overflow:\s*visible\s*!important/s);
  assert.match(polishCss, /#lesson-reading \.audio-sample-text\s*\{[^}]*overscroll-behavior:\s*auto\s*!important/s);
  assert.match(polishCss, /#lesson-reading \.audio-sample\s*\{[^}]*border:\s*0\s*!important/s);
  assert.match(polishCss, /#lesson-reading \.audio-sample-text\s*\{[^}]*border:\s*0\s*!important/s);

  assert.doesNotMatch(mediaCss, /\.target-text\.audio-sample-text\s*\{[^}]*overscroll-behavior:\s*contain/s);
  assert.doesNotMatch(mediaCss, /\.target-text\.audio-sample-text\s*\{[^}]*overflow-x:\s*hidden/s);
  assert.doesNotMatch(styleCss, /\.audio-sample-text\s*\{[^}]*overscroll-behavior:\s*contain/s);

  assert.doesNotMatch(mediaCss, /\.audio-controls button:first-child\s*\{[^}]*background:\s*var\(--ink\)/s);
  assert.match(mediaCss, /\.audio-controls \.audio-play-btn\s*\{[^}]*background:\s*var\(--accent\)/s);
  assert.match(polishCss, /\.audio-controls \.audio-play-btn\[data-playing="true"\][^}]*background:\s*var\(--accent\)\s*!important/s);
  assert.match(polishCss, /\.lesson-layout\s*\{[^}]*padding-bottom:\s*calc\(112px/s);
  assert.doesNotMatch(cinematicCss, /html\[data-presentation-mode="cinematic"\] \.workspace\s*\{[^}]*padding-bottom:\s*40px/s);
});

test("playDialogueSpeech falls back immediately when target-locale OS voices are missing", () => {
  const englishOnlyVoices = [
    { name: "Microsoft David - English (United States)", lang: "en-US" },
    { name: "Microsoft Zira - English (United States)", lang: "en-US" },
  ];
  assert.equal(hasMatchingSpeechVoice(englishOnlyVoices, "zh-CN"), false);
  assert.equal(hasMatchingSpeechVoice(englishOnlyVoices, "en-US"), true);
  assert.equal(hasMatchingSpeechVoice([], "zh-CN"), false);

  const prevWindow = (globalThis as Record<string, unknown>).window;
  const prevUtterance = (globalThis as Record<string, unknown>).SpeechSynthesisUtterance;
  let speakCalled = 0;
  let errorCalled = 0;
  let cancelCalled = 0;

  class MockUtterance {
    text: string;
    lang = "";
    rate = 1;
    pitch = 1;
    constructor(t: string) {
      this.text = t;
    }
  }

  (globalThis as Record<string, unknown>).SpeechSynthesisUtterance = MockUtterance;
  (globalThis as Record<string, unknown>).window = {
    speechSynthesis: {
      speaking: false,
      pending: false,
      cancel: () => {
        cancelCalled += 1;
      },
      getVoices: () => englishOnlyVoices,
      speak: () => {
        speakCalled += 1;
      },
    },
  };

  try {
    const cancel = playDialogueSpeech(
      "老师：你好。安：我叫安。",
      "zh-CN",
      undefined,
      () => {
        errorCalled += 1;
      },
      { rate: 1 },
    );
    assert.equal(errorCalled, 1);
    assert.equal(speakCalled, 0);
    assert.equal(cancelCalled, 0);
    cancel();
  } finally {
    if (prevWindow === undefined) {
      delete (globalThis as Record<string, unknown>).window;
    } else {
      (globalThis as Record<string, unknown>).window = prevWindow;
    }
    if (prevUtterance === undefined) {
      delete (globalThis as Record<string, unknown>).SpeechSynthesisUtterance;
    } else {
      (globalThis as Record<string, unknown>).SpeechSynthesisUtterance = prevUtterance;
    }
  }
});

test("playDialogueSpeech watchdog falls back when onstart stalls and delays cancel+speak when busy", async () => {
  const zhVoices = [{ name: "Microsoft Huihui - Chinese (Simplified)", lang: "zh-CN" }];
  const prevWindow = (globalThis as Record<string, unknown>).window;
  const prevUtterance = (globalThis as Record<string, unknown>).SpeechSynthesisUtterance;
  let speakCalled = 0;
  let cancelCalled = 0;
  let errorCalled = 0;
  let resumeCalled = 0;

  class MockUtterance {
    text: string;
    lang = "";
    rate = 1;
    pitch = 1;
    onstart: (() => void) | null = null;
    onend: (() => void) | null = null;
    onerror: (() => void) | null = null;
    constructor(t: string) {
      this.text = t;
    }
  }

  (globalThis as Record<string, unknown>).SpeechSynthesisUtterance = MockUtterance;
  (globalThis as Record<string, unknown>).window = {
    speechSynthesis: {
      speaking: true,
      pending: false,
      paused: true,
      resume: () => {
        resumeCalled += 1;
      },
      cancel: () => {
        cancelCalled += 1;
      },
      getVoices: () => zhVoices,
      speak: () => {
        speakCalled += 1;
      },
    },
  };

  try {
    const cancel = playDialogueSpeech(
      "老师：你好。安：我叫安。",
      "zh-CN",
      undefined,
      () => {
        errorCalled += 1;
      },
      { rate: 1, watchdogMs: 40 },
    );
    assert.equal(cancelCalled, 1);
    assert.equal(speakCalled, 0);
    await new Promise((resolve) => setTimeout(resolve, 140));
    assert.equal(resumeCalled, 1);
    assert.equal(speakCalled, 1);
    assert.equal(errorCalled, 1);
    assert.equal(cancelCalled, 2);
    cancel();
  } finally {
    if (prevWindow === undefined) {
      delete (globalThis as Record<string, unknown>).window;
    } else {
      (globalThis as Record<string, unknown>).window = prevWindow;
    }
    if (prevUtterance === undefined) {
      delete (globalThis as Record<string, unknown>).SpeechSynthesisUtterance;
    } else {
      (globalThis as Record<string, unknown>).SpeechSynthesisUtterance = prevUtterance;
    }
  }
});

test("full-passage scrubber progress advances monotonically across all zh-1-01 turns without resetting", () => {
  const zhLesson = curriculumLessons.find((l) => l.id === "zh-1-01")!;
  const turns = parseDialogueTurnsWithOffsets(zhLesson.text);
  const spans = computeDialogueTurnSpans(turns);
  assert.equal(spans.length, turns.length);
  assert.equal(spans[0]!.startRatio, 0);
  assert.equal(spans[spans.length - 1]!.endRatio, 1);

  let prevRatio = -1;
  for (let i = 0; i < spans.length; i++) {
    for (const frac of [0, 0.25, 0.5, 0.75, 1]) {
      const ratio = computeFullPassageProgressRatio(spans, i, frac);
      assert.ok(ratio >= prevRatio, `ratio dropped at turn ${i} frac ${frac}: ${ratio} < ${prevRatio}`);
      prevRatio = ratio;
    }
    if (i + 1 < spans.length) {
      assert.equal(
        computeFullPassageProgressRatio(spans, i, 1),
        computeFullPassageProgressRatio(spans, i + 1, 0),
      );
    }
  }
  assert.equal(prevRatio, 1);

  const midTurn = spans[4]!;
  const midRatio = (midTurn.startRatio + midTurn.endRatio) / 2;
  const mapped = mapProgressRatioToTurn(spans, midRatio);
  assert.equal(mapped.turnIndex, 4);
  assert.ok(mapped.turnFraction > 0.45 && mapped.turnFraction < 0.55);
  assert.equal(mapProgressRatioToTurn(spans, 0).turnIndex, 0);
  assert.equal(mapProgressRatioToTurn(spans, 1).turnIndex, spans.length - 1);

  const audioSampleSource = readWeb("audio-sample.tsx");
  assert.ok(audioSampleSource.includes("if (!playing || ttsPlaying) return;"));
  assert.ok(audioSampleSource.includes("setTtsUnavailable(true)"));
  assert.ok(audioSampleSource.includes("computeFullPassageProgressRatio"));
  assert.ok(audioSampleSource.includes("const preferDialogueTts = (!asset || failed) && hasMultiSpeakerDialogue"));
  assert.ok(audioSampleSource.includes("if (!asset || !element || failed) {"));
  assert.ok(audioSampleSource.includes("onTurnStart:"));
  assert.ok(audioSampleSource.includes("startedAt: 0,"));

  const dialogueSpeechSource = readWeb("dialogue-speech.tsx");
  assert.ok(dialogueSpeechSource.includes("onTurnStart?: (turnIndex: number) => void;"));
  assert.ok(dialogueSpeechSource.includes("options?.onTurnStart?.(item.turnIndex);"));
});
