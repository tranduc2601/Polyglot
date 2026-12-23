import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  stripSpeakerLabelsForSpeech,
  parseDialogueTurns,
  parseDialogueLine,
  getSpeakerPitch,
  DialogueLine,
  SpeakerBadge,
} from "../apps/web/src/dialogue-speech.js";
import { ThemePicker } from "../apps/web/src/theme-picker.js";
import { PresentationPicker } from "../apps/web/src/presentation-picker.js";

// -----------------------------------------------------------------------------
// TASK 1: Dialogue Speech Filter & Turn Parsing
// -----------------------------------------------------------------------------
test("QUEUE-77: stripSpeakerLabelsForSpeech completely removes English speaker labels", () => {
  const input = "Ben: Are you a teacher, Linh? Linh: No, I am not... Maya: Welcome!";
  const stripped = stripSpeakerLabelsForSpeech(input);
  assert.equal(stripped, "Are you a teacher, Linh? No, I am not... Welcome!");
  assert.doesNotMatch(stripped, /\bBen\s*[:：]/);
  assert.doesNotMatch(stripped, /\bLinh\s*[:：]/);
  assert.doesNotMatch(stripped, /\bMaya\s*[:：]/);
});

test("QUEUE-77: stripSpeakerLabelsForSpeech removes Vietnamese and Chinese speaker names", () => {
  const vi = "Minh: Chào bạn. Lan: Rất vui được gặp bạn.";
  assert.equal(stripSpeakerLabelsForSpeech(vi), "Chào bạn. Rất vui được gặp bạn.");

  const zh = "王明：你好！ 李华：你好，很高兴认识你。";
  assert.equal(stripSpeakerLabelsForSpeech(zh), "你好！ 你好，很高兴认识你。");

  const letters = "A: Are you ready? B: Yes, I am.";
  assert.equal(stripSpeakerLabelsForSpeech(letters), "Are you ready? Yes, I am.");

  const speakerN = "Speaker 1: Audio check. Speaker 2: Loud and clear.";
  assert.equal(stripSpeakerLabelsForSpeech(speakerN), "Audio check. Loud and clear.");
});

test("QUEUE-77: parseDialogueTurns correctly extracts turns with pitch variation", () => {
  const input = "Ben: Are you a teacher, Linh? Linh: No, I am not... Maya: Welcome!";
  const turns = parseDialogueTurns(input);
  assert.equal(turns.length, 3);

  // Turn 0: Ben (male -> 0.95)
  assert.equal(turns[0]?.speaker, "Ben");
  assert.equal(turns[0]?.text, "Are you a teacher, Linh?");
  assert.equal(turns[0]?.pitch, 0.95);

  // Turn 1: Linh (female -> 1.08)
  assert.equal(turns[1]?.speaker, "Linh");
  assert.equal(turns[1]?.text, "No, I am not...");
  assert.equal(turns[1]?.pitch, 1.08);

  // Turn 2: Maya (female -> 1.08)
  assert.equal(turns[2]?.speaker, "Maya");
  assert.equal(turns[2]?.text, "Welcome!");
  assert.equal(turns[2]?.pitch, 1.08);
});

test("QUEUE-77: parseDialogueLine extracts speaker prefix from single line", () => {
  const single = parseDialogueLine("Ben: Are you a teacher, Linh?");
  assert.ok(single);
  assert.equal(single?.speaker, "Ben");
  assert.equal(single?.text, "Are you a teacher, Linh?");

  const nonDialogue = parseDialogueLine("This is a standard narrative sentence without dialogue.");
  assert.equal(nonDialogue, null);
});

test("QUEUE-77: DialogueLine renders SpeakerBadge with aria-hidden='true' and user-select: none", () => {
  const html = renderToStaticMarkup(
    React.createElement(DialogueLine, {
      text: "Ben: Are you a teacher, Linh?",
      lang: "en-US",
    }),
  );
  assert.match(html, /class="speaker-badge-chip/);
  assert.match(html, /aria-hidden="true"/);
  assert.match(html, /user-select:\s*none/);
  assert.match(html, /Ben/);
  assert.match(html, /Are you a teacher, Linh\?/);
});

// -----------------------------------------------------------------------------
// TASK 2 & 3: ThemePicker & Perfect Circular Buttons
// -----------------------------------------------------------------------------
test("QUEUE-77: ThemePicker renders inline crisp SVGs and preserves 100% data-testid/roles", () => {
  const html = renderToStaticMarkup(
    React.createElement(ThemePicker, {
      locale: "vi",
      mode: "dark",
      onChange: () => {},
    }),
  );

  // Preserves data-theme-picker and options
  assert.match(html, /data-theme-picker/);
  assert.match(html, /data-theme-option="light"/);
  assert.match(html, /data-theme-option="dark"/);
  assert.match(html, /data-theme-option="system"/);

  // Preserves role and aria labels
  assert.match(html, /role="group"/);
  assert.match(html, /aria-pressed="true"/);

  // Contains crisp inline SVGs with width="18" height="18"
  assert.match(html, /<svg[^>]+width="18"[^>]+height="18"/);
});

// -----------------------------------------------------------------------------
// PresentationPicker Parity
// -----------------------------------------------------------------------------
test("QUEUE-77: PresentationPicker preserves data-presentation-picker as 1-click toggle with Phosphor Cube icon", () => {
  const html = renderToStaticMarkup(
    React.createElement(PresentationPicker, {
      locale: "vi",
      mode: "cinematic",
      onChange: () => {},
    }),
  );
  assert.match(html, /<button[^>]+data-presentation-picker/);
  assert.match(html, /data-presentation-value="cinematic"/);
  assert.match(html, /aria-pressed="true"/);
  assert.match(html, /<svg[^>]+width="18"[^>]+height="18"/);
});
