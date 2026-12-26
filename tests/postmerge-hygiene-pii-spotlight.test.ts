import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { Locale } from "../packages/contracts/index.js";
import { scrubPiiForExternalAi } from "../apps/tutor/ai-security.js";

const WEB_SRC = join(process.cwd(), "apps", "web", "src");
(globalThis as { React?: typeof React }).React = React;
const FORBIDDEN_WARM_HEX_RE = new RegExp(
  ["\\bamb", "er\\b|#f59e", "0b|#d977", "06|#fbbf", "24|#fcd3", "4d"].join(""),
  "i",
);

const assistantMod = (await import(
  new URL("../apps/web/src/lesson-assistant.tsx", import.meta.url).href
)) as {
  StudyAssistant: React.ComponentType<{
    scope: { kind: "product" } | null;
    explanation: Locale;
    locale: Locale;
    lessonMode?: boolean;
    publicMode?: boolean;
    locked?: boolean;
    initialOpen?: boolean;
  }>;
};

test("HYGIENE-01: scrubPiiForExternalAi redacts JWTs, Bearer/API keys, IPv6, and bank/IBAN numbers while preserving EN/ZH/VI lesson text", () => {
  const jwt = [
    "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9",
    "eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkFsaWNlIn0",
    "SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c",
  ].join(".");
  const bearerBase64 = "Bearer " + ["YWJjZGVm", "MTIzNDU2", "+/=="].join("");
  const openaiProjKey = ["sk", "-proj-", "AbCdEfGh1234567890XyZwVu99"].join("");
  const stripeLiveKey = ["sk", "_live_", "1234567890abcdef12345678"].join("");
  const githubPat = ["ghp", "_", "1234567890abcdef1234567890abcdef1234"].join("");
  const awsKey = ["AK", "IA", "IOSFODNN7EXAMPLE"].join("");
  const genericApiKey = "api_key=tok_9876543210abcdef12";
  const ipv6Full = "2001:0db8:85a3:0000:0000:8a2e:0370:7334";
  const ipv6Compressed = "2001:db8::8a2e:370:7334";
  const ipv6LinkLocal = "fe80::1ff:fe23:4567:890a";
  const ipv6Mapped = "::ffff:192.0.2.128";
  const ibanDe = "DE89 3704 0044 0532 0130 00";
  const ibanGb = "GB29 NWBK 6016 1331 9268 19";
  const vnStk = "STK: 19036543210012";
  const enBank = "bank account: 0123456789";
  const zhBank = "银行账号：6222021234567890";

  const payload = [
    `JWT ${jwt}`,
    `Auth ${bearerBase64}`,
    `Keys ${openaiProjKey} ${stripeLiveKey} ${githubPat} ${awsKey} ${genericApiKey}`,
    `IPv6 ${ipv6Full} ${ipv6Compressed} ${ipv6LinkLocal} ${ipv6Mapped}`,
    `Bank ${ibanDe}, ${ibanGb}, ${vnStk}, ${enBank}, ${zhBank}.`,
  ].join(" | ");

  const scrubbed = scrubPiiForExternalAi(payload);

  for (const sensitive of [
    jwt,
    "YWJjZGVm",
    openaiProjKey,
    stripeLiveKey,
    githubPat,
    awsKey,
    "tok_9876543210abcdef12",
    ipv6Full,
    ipv6Compressed,
    ipv6LinkLocal,
    ipv6Mapped,
    "3704 0044 0532 0130",
    "NWBK 6016 1331",
    "19036543210012",
    "0123456789",
    "6222021234567890",
  ]) {
    assert.equal(
      scrubbed.includes(sensitive),
      false,
      `Expected sensitive token to be redacted: ${sensitive}`,
    );
  }

  assert.ok(scrubbed.includes("[redacted-secret]"));
  assert.ok(scrubbed.includes("[redacted-ip]"));
  assert.ok(scrubbed.includes("[redacted-bank]"));

  const lessonSamples = [
    "Explain HSK 4 grammar: 你好吗？为什么早上 10:30 上课？",
    "Tại sao thanh 3 + 3 đổi âm trong 你好? Lớp học bắt đầu lúc 12:30:45 cho trình độ CEFR B2.",
    "In 2024, 3/4 of students achieved IELTS 7.5 across units A1, A2, B1, and C1. Note C++ std::vector syntax.",
  ];
  for (const sample of lessonSamples) {
    assert.equal(scrubPiiForExternalAi(sample), sample);
  }
});

test("HYGIENE-02: StudyAssistant SSR renders localized AI privacy notice across vi/en/zh with clean palette and 320px wrap safety", () => {
  const notices = new Map<Locale, string>();
  for (const locale of ["vi", "en", "zh"] as Locale[]) {
    const html = renderToStaticMarkup(
      React.createElement(assistantMod.StudyAssistant, {
        scope: { kind: "product" },
        explanation: locale,
        locale,
        initialOpen: true,
      }),
    );
    assert.equal(FORBIDDEN_WARM_HEX_RE.test(html), false);
    const match = html.match(
      /<p[^>]*data-testid="assistant-privacy-notice"[^>]*>([\s\S]*?)<\/p>/,
    );
    assert.ok(match, `Missing assistant-privacy-notice for locale ${locale}`);
    const tag = match[0];
    const text = match[1]!.trim();
    assert.ok(tag.includes('role="note"'), `Privacy notice (${locale}) must have role="note"`);
    assert.ok(
      tag.includes("overflow-wrap:anywhere") || tag.includes("overflow-wrap: anywhere"),
      `Privacy notice (${locale}) must wrap safely at 320px`,
    );
    assert.ok(text.length >= 24, `Privacy notice (${locale}) must be descriptive`);
    notices.set(locale, text);
  }

  assert.notEqual(notices.get("vi"), notices.get("en"));
  assert.notEqual(notices.get("en"), notices.get("zh"));
  assert.notEqual(notices.get("vi"), notices.get("zh"));
});

test("HYGIENE-03: auth-lamp-spotlight fades to zero alpha well before container bounds without rectangular vignette clipping", () => {
  const css = readFileSync(join(WEB_SRC, "auth-experience.css"), "utf8");
  const blockMatch = css.match(/\.auth-lamp-spotlight\s*\{([^}]+)\}/);
  assert.ok(blockMatch, "Missing .auth-lamp-spotlight rule in auth-experience.css");
  const block = blockMatch[1]!;

  assert.equal(FORBIDDEN_WARM_HEX_RE.test(block), false);
  assert.match(block, /top\s*:\s*0\s*;/, "Spotlight must sit flush at top: 0 to avoid a top horizontal seam");

  const ellipseMatch = block.match(/ellipse\s+(\d+(?:\.\d+)?)%\s+(\d+(?:\.\d+)?)%\s+at\s+(\d+(?:\.\d+)?)%\s+(\d+(?:\.\d+)?)%/);
  assert.ok(ellipseMatch, "Spotlight must define explicit ellipse radii and center");
  const rx = Number(ellipseMatch[1]);
  const ry = Number(ellipseMatch[2]);
  const cx = Number(ellipseMatch[3]);
  const cy = Number(ellipseMatch[4]);
  assert.ok(rx <= 50 && cx - rx >= 0 && cx + rx <= 100, `Horizontal ellipse (${rx}% at ${cx}%) must stay inside box bounds`);
  assert.ok(cy + ry <= 100, `Vertical ellipse (${ry}% at ${cy}%) must stay inside bottom box bound`);

  const zeroAlphaStops = [
    ...block.matchAll(/rgba\([^)]*,\s*0(?:\.0+)?\s*\)\s+(\d+(?:\.\d+)?)%/g),
  ].map((m) => Number(m[1]));
  assert.ok(zeroAlphaStops.length > 0, "Spotlight must explicitly fade to 0 alpha");
  const earliestZeroStop = Math.min(...zeroAlphaStops);
  assert.ok(
    earliestZeroStop <= 80,
    `Spotlight alpha must reach 0 well before container edge (<= 80%, got ${earliestZeroStop}%)`,
  );
});
