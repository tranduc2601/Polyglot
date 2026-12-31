import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { AppIcon, type AppIconName } from "../apps/web/src/app-icons.js";
import { LivingFlameEffect } from "../apps/web/src/living-flame-effect.js";

// -----------------------------------------------------------------------------
// TASK 1: AppIcon Vector SVG Component Verification
// -----------------------------------------------------------------------------
test("QUEUE-78: AppIcon renders vector SVGs with 24x24 viewBox and specified stroke tone", () => {
  const iconsToTest: AppIconName[] = [
    "flame",
    "zap",
    "book",
    "mic",
    "headphones",
    "target",
    "briefcase",
    "pencil",
    "trophy",
    "lightbulb",
    "settings",
    "timer",
  ];

  for (const name of iconsToTest) {
    const markup = renderToStaticMarkup(
      React.createElement(AppIcon, {
        name,
        size: 20,
        tone: "amber",
        className: "test-icon",
      }),
    );
    assert.ok(markup.includes("<svg"), `Icon ${name} must render an SVG element`);
    assert.ok(markup.includes('viewBox="0 0 24 24"'), `Icon ${name} must have 24x24 viewBox`);
    assert.ok(markup.includes('stroke="#E05A47"'), `Icon ${name} must use archival coral tone color`);
    assert.ok(markup.includes(`app-icon-${name}`), `Icon ${name} must have app-icon-${name} class`);
    assert.ok(markup.includes('aria-hidden="true"'), `Icon ${name} must have aria-hidden="true"`);
  }
});

// -----------------------------------------------------------------------------
// TASK 2: LivingFlameEffect Multi-layer Animated SVG & Streak Monospace
// -----------------------------------------------------------------------------
test("QUEUE-78: LivingFlameEffect renders multi-layer SVG flame, aura, sparks, and streak number", () => {
  const markup = renderToStaticMarkup(
    React.createElement(LivingFlameEffect, {
      streakDays: 14,
      size: "sm",
      label: "ngày liên tiếp",
    }),
  );

  // Aura
  assert.ok(markup.includes('class="flame-aura"'), "Must render ambient heat aura");
  // Multi-layer SVG
  assert.ok(markup.includes('class="living-flame-svg"'), "Must render SVG container");
  assert.ok(markup.includes("feTurbulence"), "Must contain feTurbulence filter");
  assert.ok(markup.includes("feDisplacementMap"), "Must contain feDisplacementMap filter");
  assert.ok(markup.includes('class="flame-body-path"'), "Must render outer flame body path");
  assert.ok(markup.includes('class="flame-core-path"'), "Must render inner core flame path");
  // Sparks
  assert.ok(markup.includes('class="flame-spark flame-spark-1"'), "Must render spark particle 1");
  assert.ok(markup.includes('class="flame-spark flame-spark-2"'), "Must render spark particle 2");
  assert.ok(markup.includes('class="flame-spark flame-spark-3"'), "Must render spark particle 3");
  assert.ok(markup.includes('class="flame-spark flame-spark-4"'), "Must render spark particle 4");
  // Monospace streak typography
  assert.ok(markup.includes('class="flame-streak-number"'), "Must render flame-streak-number");
  assert.ok(markup.includes("14"), "Must display the streak count (14)");
  assert.ok(markup.includes("ngày liên tiếp"), "Must display the streak label");
});

// -----------------------------------------------------------------------------
// TASK 3: Zero AI Emojis in Core Target Files
// -----------------------------------------------------------------------------
test("QUEUE-78: Core target files have 0 AI emojis remaining", () => {
  const targetFiles = [
    "study.tsx",
    "daily-study-plan.tsx",
    "private-history.tsx",
    "community.tsx",
    "library.tsx",
    "lesson.tsx",
    "work-feedback.tsx",
    "assessment-workspace.tsx",
    "admin.tsx",
  ];

  // Specific AI emojis explicitly forbidden in prompt
  const aiEmojis = ["📝", "✍️", "🔥", "⚡", "🗣️", "📚", "🎯", "💼", "✨", "🚀", "💡", "🎧", "📖", "🏆", "🎴", "🧩", "👆", "🎉", "🔄", "⏱️", "⭐", "⚙️", "🩺", "⚠️", "❌", "🔴", "🟡", "🟢"];

  const baseDir = path.resolve(process.cwd(), "apps/web/src");

  for (const file of targetFiles) {
    const fullPath = path.join(baseDir, file);
    if (!fs.existsSync(fullPath)) continue;
    const content = fs.readFileSync(fullPath, "utf8");

    for (const emoji of aiEmojis) {
      assert.ok(
        !content.includes(emoji),
        `File ${file} must not contain forbidden AI emoji "${emoji}"`,
      );
    }
  }
});

// -----------------------------------------------------------------------------
// TASK 4: CSS Verification for .history-score-pill Border Removal
// -----------------------------------------------------------------------------
test("QUEUE-78: .history-score-pill has border: none !important in learning-tools.css and style.css", () => {
  const learningToolsCss = fs.readFileSync(
    path.resolve(process.cwd(), "apps/web/src/learning-tools.css"),
    "utf8",
  );
  assert.ok(
    learningToolsCss.includes(".history-score-pill"),
    "learning-tools.css must style .history-score-pill",
  );
  assert.ok(
    learningToolsCss.includes("border: none !important"),
    "learning-tools.css must specify border: none !important for score pills",
  );
  assert.ok(
    learningToolsCss.includes(".score-status-dot"),
    "learning-tools.css must define .score-status-dot",
  );

  const styleCss = fs.readFileSync(
    path.resolve(process.cwd(), "apps/web/src/style.css"),
    "utf8",
  );
  assert.ok(
    styleCss.includes(".history-score-pill"),
    "style.css must define .history-score-pill fallback",
  );
  assert.ok(
    styleCss.includes("border: none !important"),
    "style.css must specify border: none !important for .history-score-pill",
  );
});
