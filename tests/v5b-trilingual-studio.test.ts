import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { TrilingualStudio } from "../apps/web/src/trilingual-studio.js";

test("translation studio presents three languages and an honest self-check in each interface locale", () => {
  for (const locale of ["vi", "en", "zh"] as const) {
    const html = renderToStaticMarkup(createElement(TrilingualStudio, { locale }));
    assert.match(html, /English/);
    assert.match(html, /中文/);
    assert.match(html, /Tiếng Việt/);
    assert.match(html, /data-testid="trilingual-studio"/);
    assert.match(html, /<textarea/);
    assert.match(html, /请出示您的护照/);
    assert.match(html, /hộ chiếu/);
    assert.doesNotMatch(html, /May I see your passport/);
    assert.doesNotMatch(html, /similarityScore|isAccepted|>100%<|accuracy score/i);
  }
});
