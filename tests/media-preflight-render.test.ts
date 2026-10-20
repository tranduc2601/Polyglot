import test from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { AppContext } from "../apps/web/src/context.js";
import { translator } from "../apps/web/src/i18n.js";
import type { Locale, User } from "../packages/contracts/index.js";

for (const [locale, camera, microphone] of [
  ["en", "Turn on camera", "Turn on microphone"],
  ["vi", "Bật camera", "Bật mic"],
  ["zh", "开启摄像头", "开启麦克风"],
] as const) {
  test(`media preflight initial ${locale} markup is off explicit and learner-facing`, async () => {
    const module = await import("../apps/web/src/media-preflight.js").catch(
      () => null,
    );
    assert.ok(
      module?.MediaPreflight,
      "Practice needs actual camera/mic/consent controls rather than hard-coded OFF labels",
    );
    const user: User = {
      id: "11111111-1111-4111-8111-111111111111",
      name: "Learner",
      email: "learner@example.invalid",
      role: "learner",
      uiLocale: locale as Locale,
      timezone: "Asia/Saigon",
      ageAssurance: "unverified",
      dateOfBirth: "2000-01-01",
    };
    const html = renderToStaticMarkup(
      createElement(
        AppContext.Provider,
        {
          value: {
            user,
            locale,
            t: translator(locale),
            updateUser: () => {},
            go: () => {},
            refresh: () => {},
            revision: 0,
          },
        },
        createElement(module.MediaPreflight, { room: null }),
      ),
    );
    assert.ok(html.includes(camera));
    assert.ok(html.includes(microphone));
    assert.ok((html.match(/aria-pressed="false"/g) ?? []).length >= 2);
    assert.doesNotMatch(
      html,
      /WebRTC|Gateway|TURN|IndexedDB|TODO|CAM OFF · MIC OFF · NO RECORDING/,
    );
    assert.doesNotMatch(html, /aria-pressed="true"/);
    const roomHtml = renderToStaticMarkup(
      createElement(
        AppContext.Provider,
        {
          value: {
            user,
            locale,
            t: translator(locale),
            updateUser: () => {},
            go: () => {},
            refresh: () => {},
            revision: 0,
          },
        },
        createElement(module.MediaPreflight, {
          room: { id: "22222222-2222-4222-8222-222222222222", state: "active" },
        }),
      ),
    );
    const historyTitle = {
      en: "Saved practice recordings",
      vi: "Bản ghi luyện tập đã lưu",
      zh: "已保存的练习录制",
    }[locale];
    assert.ok(roomHtml.includes(historyTitle));
    assert.doesNotMatch(
      roomHtml,
      /download=|Save in this browser|Lưu trong trình duyệt này|保存在当前浏览器/,
    );
  });
}
