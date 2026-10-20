import test from "node:test";
import assert from "node:assert/strict";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import type { AssessmentPassage } from "../packages/contracts/index.js";

test("assessment passage: listening uses the frozen native audio source without transcript or read-along hints", async () => {
  const { AssessmentPassageView } =
    await import("../apps/web/src/assessment-passage.js");
  const passage: AssessmentPassage = {
    id: "listen-1",
    kind: "listening",
    audioLocale: "en-US",
    audio: {
      src: `/audio/en/${"a".repeat(64)}.wav`,
      sha256: "b".repeat(64),
      durationSeconds: 12,
    },
  };
  Object.assign(passage, {
    text: "Server-only transcript",
    phonetics: "hidden hints",
  });
  const html = renderToStaticMarkup(
    createElement(AssessmentPassageView, {
      passage,
      readingLabel: "Reading",
      listeningLabel: "Listening",
    }),
  );
  assert.match(html, /<audio[^>]+controls=""[^>]+preload="none"/);
  assert.ok(html.includes(passage.audio.src));
  assert.match(html, /aria-label="Listening"/);
  assert.doesNotMatch(
    html,
    /Server-only transcript|hidden hints|target-text|track/,
  );
});

test("assessment passage: legacy and checkpoint reading remain readable with the source language", async () => {
  const { AssessmentPassageView } =
    await import("../apps/web/src/assessment-passage.js");
  for (const kind of [undefined, "reading"] as const) {
    const html = renderToStaticMarkup(
      createElement(AssessmentPassageView, {
        passage: {
          id: "read-1",
          text: "你好。",
          audioLocale: "zh-CN",
          ...(kind ? { kind } : {}),
        },
        readingLabel: "阅读材料",
        listeningLabel: "听力材料",
      }),
    );
    assert.match(html, /lang="zh-CN"/);
    assert.match(html, /你好。/);
    assert.doesNotMatch(html, /<audio/);
  }
});
