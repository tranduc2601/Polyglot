import test from "node:test";
import assert from "node:assert/strict";
import React, { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { GlobalAssistant } from "../apps/web/src/global-assistant.js";

Object.assign(globalThis, { React });

test("checkpoint owns its assistant so the global product bubble cannot overlap or use the wrong scope", () => {
  assert.equal(
    renderToStaticMarkup(
      createElement(GlobalAssistant, {
        path: "checkpoint/en-c1",
        locale: "en",
      }),
    ),
    "",
  );
});
