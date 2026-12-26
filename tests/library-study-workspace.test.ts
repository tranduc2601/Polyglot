import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { AppContext, type AppContextValue } from "../apps/web/src/context.js";
import {
  formatVaultDisplayExcerpt,
  formatVaultDisplayTitle,
  stripLeadingDecorativeSymbols,
} from "../apps/web/src/vault-display.js";
import type { VaultResourceDetail } from "../packages/contracts/vault.js";

Object.assign(globalThis, { React });

const ROOT = process.cwd();

function makeContext(overrides: Partial<AppContextValue> = {}): AppContextValue {
  return {
    locale: "vi",
    t: (k) => k,
    user: {
      id: "00000000-0000-0000-0000-000000000001",
      email: "learner@polyglot.local",
      name: "Test Learner",
      role: "learner",
    } as never,
    updateUser: () => {},
    go: () => {},
    refresh: () => {},
    revision: 1,
    presentationMode: "basic",
    activeCourseLanguage: "en",
    streakDays: 3,
    ...overrides,
  };
}

test("LIB-WS-01: filterCleanStudyTerms excludes file paths, markdown filenames, and timestamps while preserving real study terms", async () => {
  const readerUrl = new URL("../apps/web/src/vault-active-reader.tsx", import.meta.url).href;
  const { filterCleanStudyTerms, isCleanStudyTerm } = await import(readerUrl);

  assert.equal(isCleanStudyTerm("00-index.md"), false);
  assert.equal(isCleanStudyTerm("01_raw_mirror/"), false);
  assert.equal(isCleanStudyTerm("a/b/c"), false);
  assert.equal(isCleanStudyTerm("2026-12-19T15:53"), false);
  assert.equal(isCleanStudyTerm("12345"), false);
  assert.equal(isCleanStudyTerm("boarding pass"), true);
  assert.equal(isCleanStudyTerm("因地制宜"), true);
  assert.equal(isCleanStudyTerm("tối ưu hóa"), true);

  const filtered = filterCleanStudyTerms([
    { term: "01_raw_mirror/", contextSentence: "Source 01_raw_mirror/." },
    { term: "00-index.md", contextSentence: "Index 00-index.md." },
    { term: "a/b/c", contextSentence: "Path a/b/c." },
    { term: "boarding pass", contextSentence: "Show your boarding pass at the gate." },
    { term: "boarding pass", contextSentence: "Duplicate case." },
    { term: "因地制宜", contextSentence: "我们需要因地制宜制定方案。" },
  ]);

  assert.deepEqual(
    filtered.map((item: { term: string }) => item.term),
    ["boarding pass", "因地制宜"],
  );
});

test("LIB-WS-02: formatVaultDisplayExcerpt strips raw markdown formatting syntax", () => {
  const cleaned = formatVaultDisplayExcerpt({
    excerpt: "## **Chủ đề chính** dùng `KV Cache` và [tài liệu](/docs/guide) để đọc nhanh.",
    sourcePath: "tech/llm.md",
    level: "C1-C2",
  });
  assert.equal(cleaned.includes("**"), false);
  assert.equal(cleaned.includes("`"), false);
  assert.equal(cleaned.includes("##"), false);
  assert.equal(cleaned.includes("]("), false);
  assert.ok(cleaned.includes("Chủ đề chính"));
  assert.ok(cleaned.includes("KV Cache"));
});

test("LIB-WS-03: VaultActiveReader renders 3-step self-study flow, outline rail, and filters path chips across vi/en/zh", async () => {
  const readerUrl = new URL("../apps/web/src/vault-active-reader.tsx", import.meta.url).href;
  const { VaultActiveReader } = await import(readerUrl);

  const sampleDetail: VaultResourceDetail = {
    id: "vault-study-ws-1",
    title: "Airport Check-In Dialogue",
    kind: "document",
    language: "en",
    level: "A1-A2",
    levels: ["A1-A2"],
    inferredLevel: false,
    category: "core-communication",
    skillTags: ["reading", "vocabulary"],
    sourceId: "src-airport-1",
    sourcePath: "graded/airport.md",
    sourceHash: "a".repeat(64),
    startLine: 1,
    endLine: 80,
    excerpt: "Short dialogue for checking luggage and boarding.",
    revision: "1",
    markdown: [
      "> **Hồ sơ học liệu:** A1-A2 · Reading",
      "",
      "## Tóm tắt & Điểm cần nhớ",
      "- Prepare your **boarding pass** and ignore `00-index.md` or `a/b/c`.",
      "",
      "| Term | Meaning | Note |",
      "| :--- | :--- | :--- |",
      "| boarding pass | Thẻ lên máy bay | Gate A2 |",
    ].join("\n"),
  };

  for (const locale of ["vi", "en", "zh"] as const) {
    const html = renderToStaticMarkup(
      React.createElement(VaultActiveReader, {
        detail: sampleDetail,
        cleanMarkdown: sampleDetail.markdown,
        locale,
        onProgressChange: () => {},
        onAskTutorSection: () => {},
      }),
    );

    assert.ok(html.includes('data-testid="vault-study-steps"'));
    assert.ok(html.includes('data-testid="vault-step-read"'));
    assert.ok(html.includes('data-testid="vault-micro-drill-toggle"'));
    assert.ok(html.includes('data-testid="vault-step-complete"'));
    assert.ok(html.includes('data-testid="vault-rail-toggle"'));
    assert.ok(html.includes('data-testid="vault-mine-term-boarding pass"'));
    assert.equal(html.includes("vault-mine-term-00-index.md"), false);
    assert.equal(html.includes("vault-mine-term-a/b/c"), false);
    assert.ok(html.includes("safe-table-container"));
    assert.ok(html.includes("safe-blockquote"));
  }
});

test("LIB-WS-04: Library renders study intent strip, format tags, and spacious full-canvas reader CSS rules", async () => {
  const libUrl = new URL("../apps/web/src/library.tsx", import.meta.url).href;
  const { Library } = await import(libUrl);

  for (const locale of ["vi", "en", "zh"] as const) {
    const html = renderToStaticMarkup(
      React.createElement(
        AppContext.Provider,
        { value: makeContext({ locale }) },
        React.createElement(Library),
      ),
    );
    assert.ok(html.includes('data-testid="vault-intent-strip"'));
    assert.ok(html.includes("vault-format-tag"));
    assert.ok(html.includes("vault-resource-card"));
  }

  const polishCss = fs.readFileSync(
    path.join(ROOT, "apps", "web", "src", "impeccable-polish.css"),
    "utf8",
  );
  assert.ok(polishCss.includes("width: min(1160px, 96vw) !important"));
  assert.ok(polishCss.includes("max-width: 66ch"));
  assert.ok(polishCss.includes("padding: 20px clamp(14px, 3vw, 32px) 112px !important"));
  assert.ok(polishCss.includes("overflow-x: auto !important"));
});

test("LIB-WS-05: Wave 1 fixes strip box/emoji glyphs, keep single progress truth, sticky footer, #exams alias, and vault note logout cleanup", async () => {
  assert.equal(
    stripLeadingDecorativeSymbols("■ MASTER ENGLISH CURRICULUM"),
    "MASTER ENGLISH CURRICULUM",
  );
  assert.equal(
    formatVaultDisplayTitle({
      title: "📘 ✨ ■ MASTER ENGLISH CURRICULUM",
      sourcePath: "en/master-english.md",
      level: "A1-A2",
    }),
    "MASTER ENGLISH CURRICULUM",
  );

  const readerUrl = new URL("../apps/web/src/vault-active-reader.tsx", import.meta.url).href;
  const { VaultActiveReader } = await import(readerUrl);
  const sampleDetail: VaultResourceDetail = {
    id: "vault-study-ws-5",
    title: "■ Test Reader",
    kind: "document",
    language: "en",
    level: "A1-A2",
    levels: ["A1-A2"],
    inferredLevel: false,
    category: "core-communication",
    skillTags: ["reading"],
    sourceId: "src-5",
    sourcePath: "graded/test.md",
    sourceHash: "b".repeat(64),
    startLine: 1,
    endLine: 40,
    excerpt: "Short excerpt for sticky footer check.",
    revision: "1",
    markdown: "## Section 1\nHello world.\n\n## Section 2\nSecond chunk.\n\n## Section 3\nThird chunk.",
  };
  const html = renderToStaticMarkup(
    React.createElement(VaultActiveReader, {
      detail: sampleDetail,
      cleanMarkdown: sampleDetail.markdown,
      locale: "vi",
      onProgressChange: () => {},
      onAskTutorSection: () => {},
    }),
  );
  assert.equal(html.includes("<progress"), false);
  assert.ok(html.includes('data-testid="vault-reader-sticky-nav"'));
  assert.ok(html.includes('data-testid="vault-chunk-prev"'));
  assert.ok(html.includes('data-testid="vault-chunk-counter"'));
  assert.ok(html.includes('data-testid="vault-chunk-next"'));

  const mainSrc = fs.readFileSync(path.join(ROOT, "apps", "web", "src", "main.tsx"), "utf8");
  assert.ok(mainSrc.includes('if (trimmed === "exams") return "mock-exams";'));
  assert.ok(mainSrc.includes("discardAccountVaultNotes(localStorage, activeUserId);"));
});

test("LIB-WS-06: Reader uses non-overlapping docked footer outside scroll flow and defaults outline rail to collapsed across vi/en/zh", async () => {
  const readerUrl = new URL("../apps/web/src/vault-active-reader.tsx", import.meta.url).href;
  const { VaultActiveReader } = await import(readerUrl);
  const sampleDetail: VaultResourceDetail = {
    id: "vault-study-ws-6",
    title: "Long Form Dossier",
    kind: "document",
    language: "en",
    level: "B1-B2",
    levels: ["B1-B2"],
    inferredLevel: false,
    category: "core-communication",
    skillTags: ["reading"],
    sourceId: "src-6",
    sourcePath: "graded/dossier.md",
    sourceHash: "c".repeat(64),
    startLine: 1,
    endLine: 60,
    excerpt: "Long form dossier excerpt.",
    revision: "1",
    markdown: "## Part 1\nParagraph one.\n\n## Part 2\nParagraph two.\n\n## Part 3\nParagraph three.",
  };

  const expectedToggleLabels = {
    vi: "Ẩn/hiện thanh mục lục & công cụ",
    en: "Toggle outline & study rail",
    zh: "切换目录与工具侧栏",
  } as const;

  for (const locale of ["vi", "en", "zh"] as const) {
    const html = renderToStaticMarkup(
      React.createElement(VaultActiveReader, {
        detail: sampleDetail,
        cleanMarkdown: sampleDetail.markdown,
        locale,
        onProgressChange: () => {},
        onAskTutorSection: () => {},
      }),
    );

    assert.ok(html.includes("vault-reader-panel rail-collapsed"));
    assert.ok(html.includes('data-testid="vault-reader-viewport"'));
    assert.ok(html.includes('data-testid="vault-study-bridges"'));
    assert.ok(html.includes('data-rail-state="collapsed"'));
    assert.ok(html.includes('aria-hidden="true"'));
    assert.ok(html.includes('aria-expanded="false"'));
    const escapedLabel = expectedToggleLabels[locale].replace(/&/g, "&amp;");
    assert.ok(html.includes(`aria-label="${escapedLabel}"`));
    assert.ok(html.includes(`title="${escapedLabel}"`));

    const viewportIdx = html.indexOf('data-testid="vault-reader-viewport"');
    const asideIdx = html.indexOf('data-testid="vault-study-bridges"');
    const footerIdx = html.indexOf('data-testid="vault-reader-sticky-nav"');
    assert.ok(viewportIdx > 0 && asideIdx > viewportIdx && footerIdx > asideIdx);
    assert.ok(html.slice(asideIdx, footerIdx).includes("</aside></div></div>"));
  }

  const polishCss = fs.readFileSync(
    path.join(ROOT, "apps", "web", "src", "impeccable-polish.css"),
    "utf8",
  );
  const footerBlockMatch = polishCss.match(/\.vault-reader-sticky-nav,\s*\.vault-reader-docked-footer\s*\{[^}]+\}/);
  assert.ok(footerBlockMatch);
  assert.ok(footerBlockMatch[0].includes("position: static"));
  assert.ok(footerBlockMatch[0].includes("flex-shrink: 0"));
  assert.equal(footerBlockMatch[0].includes("position: sticky"), false);
  assert.ok(polishCss.includes(".vault-reader-rail.is-collapsed,"));
  assert.ok(polishCss.includes("max-width: 66ch"));
});
