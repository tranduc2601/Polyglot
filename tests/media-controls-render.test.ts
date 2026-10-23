import test from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { AppContext } from "../apps/web/src/context.js";
import { MediaPreflight } from "../apps/web/src/media-preflight.js";
import { translator } from "../apps/web/src/i18n.js";

function render(waiting = false) {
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
  }, createElement(MediaPreflight, { room: null, waiting })));
}

test("device controls retain accessible action names while using compact icons and visible off state", () => {
  const html = render();
  for (const label of ["Turn on camera", "Turn on microphone", "Listen to partner", "Show partner&#x27;s camera"]) {
    assert.ok(html.includes(`aria-label="${label}"`));
    assert.ok(html.includes(`title="${label}"`));
  }
  assert.ok((html.match(/<svg /g) ?? []).length >= 4);
  assert.ok((html.match(/>Off<\/span>/g) ?? []).length >= 4);
  assert.doesNotMatch(html, /aria-pressed="true"|checked=""/);
});

test("queued matchmaking with no room displays waiting rather than call ended or not connected", () => {
  const html = render(true);
  assert.match(html, /role="status">Waiting for partner</);
  assert.doesNotMatch(html, /Call ended/);
});
