import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { AppIcon } from "../apps/web/src/app-icons.js";
import { StudyAssistant } from "../apps/web/src/lesson-assistant.js";

// Make React globally available for server-rendered JSX
Object.assign(globalThis, { React });

// -----------------------------------------------------------------------------
// TASK 1: New Icons in AppIcon (panel-left-open, panel-left-close, send, bot)
// -----------------------------------------------------------------------------
test("QUEUE-79: AppIcon renders panel-left-open, panel-left-close, send, bot icons with 24x24 viewBox", () => {
  const newIcons = ["panel-left-open", "panel-left-close", "send", "bot"] as const;

  for (const name of newIcons) {
    const markup = renderToStaticMarkup(
      React.createElement(AppIcon, {
        name,
        size: 20,
        tone: "amber",
        className: "test-new-icon",
      }),
    );
    assert.ok(markup.includes("<svg"), `Icon ${name} must render an SVG element`);
    assert.ok(markup.includes('viewBox="0 0 24 24"'), `Icon ${name} must have 24x24 viewBox`);
    assert.ok(markup.includes(`app-icon-${name}`), `Icon ${name} must have app-icon-${name} class`);
    assert.ok(markup.includes('aria-hidden="true"'), `Icon ${name} must have aria-hidden="true"`);
  }
});

// -----------------------------------------------------------------------------
// TASK 2: StudyAssistant Chatbox Multi-Turn Conversation & Messenger-Grade UI
// -----------------------------------------------------------------------------
test("QUEUE-79: StudyAssistant renders Messenger/Linear grade chat UI with online status, quick chips, and send button", () => {
  const markup = renderToStaticMarkup(
    React.createElement(StudyAssistant, {
      scope: { kind: "product" },
      explanation: "vi",
      locale: "vi",
      initialOpen: true,
      lessonMode: false,
    }),
  );

  // Dialog container and bubble
  assert.ok(markup.includes('class="assistant-bubble"'), "Must render assistant bubble trigger");
  assert.ok(markup.includes('role="dialog"'), "Must render dialog role");
  assert.ok(markup.includes('id="lesson-assistant"'), "Must have id lesson-assistant");

  // Header: Avatar + Title + Online indicator + Close button
  assert.ok(markup.includes('class="chat-header"'), "Must render chat-header");
  assert.ok(markup.includes('class="chat-header-avatar"'), "Must render round avatar in chat header");
  assert.ok(markup.includes('class="chat-online-dot"'), "Must render online status indicator");
  assert.ok(markup.includes("Online"), "Must render Online text in status badge");
  assert.ok(markup.includes('class="chat-close-btn"'), "Must render close button");

  // Viewport: Messages viewport with aria attributes
  assert.ok(markup.includes('class="assistant-messages chat-messages-viewport"'), "Must render chat-messages-viewport");
  assert.ok(markup.includes('role="log"'), "Must have role=log for messages viewport");

  // Quick Prompt Chips
  assert.ok(markup.includes('class="chat-prompt-chips"'), "Must render quick prompt chips");
  assert.ok(markup.includes('class="chat-prompt-chip"'), "Must render individual prompt chip buttons");

  // Input bar with textarea and send button
  assert.ok(markup.includes('class="chat-field-label"'), "Must render chat-field-label");
  assert.ok(markup.includes("<textarea"), "Must render question textarea");
  assert.ok(markup.includes('class="primary chat-send-btn"'), "Must render primary chat send button");
  assert.ok(markup.includes("app-icon-send"), "Must include send icon in submit button");
});

// -----------------------------------------------------------------------------
// TASK 3: CSS Rules for Sidebar Show/Hide & Chat Viewport in layout-repairs.css
// -----------------------------------------------------------------------------
test("QUEUE-79: layout-repairs.css contains smooth slide toggle, fluid workspace, and typing wave animation", () => {
  const cssPath = path.resolve(process.cwd(), "apps/web/src/layout-repairs.css");
  assert.ok(fs.existsSync(cssPath), "layout-repairs.css must exist");

  const css = fs.readFileSync(cssPath, "utf-8");

  // Sidebar show/hide rules
  assert.ok(css.includes('.app-shell[data-sidebar="open"] .sidebar'), "Must contain sidebar open rule");
  assert.ok(css.includes('.app-shell[data-sidebar="closed"] .sidebar'), "Must contain sidebar closed rule");
  assert.ok(css.includes("transform: translateX(-100%)"), "Sidebar closed must slide left -100%");
  assert.ok(css.includes('.app-shell[data-sidebar="closed"] .workspace'), "Must expand workspace when sidebar is closed");
  assert.ok(css.includes(".sidebar-toggle-btn"), "Must contain sidebar-toggle-btn styles");
  assert.ok(css.includes(".sidebar-close-btn"), "Must contain sidebar-close-btn styles");

  // Chatbox rules
  assert.ok(css.includes(".chat-messages-viewport"), "Must style chat-messages-viewport");
  assert.ok(css.includes(".chat-bubble-user-wrap"), "Must style user chat bubble wrapper");
  assert.ok(css.includes(".chat-bubble-assistant-wrap"), "Must style assistant chat bubble wrapper");
  assert.ok(css.includes("@keyframes typingWave"), "Must include typingWave keyframe animation");
  assert.ok(css.includes(".typing-indicator"), "Must style typing-indicator");
  assert.ok(css.includes(".typing-dot"), "Must style typing-dot");
  assert.ok(css.includes(".chat-prompt-chips"), "Must style quick prompt chips");
});
