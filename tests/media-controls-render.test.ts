import test from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { AppContext } from "../apps/web/src/context.js";
import { MediaPreflight } from "../apps/web/src/media-preflight.js";
import { translator } from "../apps/web/src/i18n.js";

function render(waiting = false, active = false) {
  return renderToStaticMarkup(createElement(AppContext.Provider, {
    value: {
      user: {
        id: "11111111-1111-4111-8111-111111111111",
        name: "Learner", email: "learner@example.invalid", role: "learner",
        uiLocale: "en", timezone: "Asia/Saigon", ageAssurance: "unverified",
        dateOfBirth: "2000-01-01",
      },
      locale: "en", t: translator("en"), updateUser: () => {}, go: () => {},
      refresh: () => {}, revision: 0,
    },
  }, createElement(MediaPreflight, {
    room: active ? { id: "22222222-2222-4222-8222-222222222222", state: "active" } : null,
    waiting,
    localCaption: active ? createElement("div", { "data-local-caption": true }, "My captions") : undefined,
    remoteCaption: active ? createElement("div", { "data-remote-caption": true }, "Partner captions") : undefined,
    actions: active ? createElement("button", { "aria-label": "Skip partner" }, "Skip") : undefined,
  })));
}

test("device controls keep accessible action names and pressed states without visible on/off text", () => {
  const html = render();
  for (const label of ["Turn on camera", "Turn on microphone", "Listen to partner", "Show partner&#x27;s camera"]) {
    assert.ok(html.includes(`aria-label="${label}"`));
    assert.ok(html.includes(`title="${label}"`));
  }
  assert.ok((html.match(/<svg /g) ?? []).length >= 4);
  assert.doesNotMatch(html, />Off<\/span>|>On<\/span>/);
  assert.doesNotMatch(html, /aria-pressed="true"|checked=""/);
});

test("active room always shows equal remote-left/self-right panels before controls and accepts captions/actions", () => {
  const html = render(false, true);
  assert.match(html, /practice-media-room/);
  const partner = html.indexOf('<figcaption>Your partner</figcaption>');
  const self = html.indexOf('<figcaption>Your preview</figcaption>');
  assert.ok(partner >= 0 && self > partner, "remote must precede local in every participant view, even with camera off");
  assert.ok(self < html.indexOf('class="practice-media-control-row"'));
  assert.ok(html.indexOf('data-remote-caption="true"') < self);
  assert.ok(html.indexOf('data-local-caption="true"') > self);
  assert.ok(html.includes('aria-label="Skip partner"'));
});

test("queued matchmaking with no room displays waiting rather than call ended or not connected", () => {
  const html = render(true);
  assert.match(html, /role="status">Waiting for partner</);
  assert.doesNotMatch(html, /Call ended/);
});

test("recording actions and saved clips remain in a native icon disclosure", () => {
  const html = render(false, true);
  assert.match(html, /<details class="practice-media-recording">/);
  assert.match(html, /<summary[^>]*aria-label="Recording controls"[^>]*><svg /);
  assert.match(html, /title="Recording controls"/);
  assert.match(html, /Ask to record/);
  assert.match(html, /Saved practice recordings/);
});
