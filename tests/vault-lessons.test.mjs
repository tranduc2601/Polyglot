import { test } from "node:test";
import assert from "node:assert/strict";
import { parsePackagedUnits } from "../scripts/compile-vault-lessons.mjs";

test("packaged unit normalization preserves reading and vocabulary and exposes runnable questions", () => {
  const markdown =
    "# English\n## UNIT EN-A1-01: Daily life\n- **Course ID:** `en-a1`\n### 3. Reading Passage\n**English Original:**\n> I live in Hanoi.\n**Vietnamese Aligned Translation:**\n> Tôi sống ở Hà Nội.\n### 4. Core Vocabulary\n| STT | Term | POS & IPA | Tiếng Việt | English Definition | 中文 |\n| --- | --- | --- | --- | --- | --- |\n| 1 | **live** | /lɪv/ | sống | reside | 居住 |\n| 2 | **city** | /ˈsɪti/ | thành phố | large town | 城市 |\n### 7. Assessment Questions\n1. **Choice (Reading):**\n - *Prompt:* Where do I live?\n - *Options:*\n   - A. Hanoi\n   - B. Hue\n   - C. Da Nang\n   - D. London\n - *Answer:* A. Hanoi\n - *Feedback:* The passage says Hanoi.\n";
  const first = parsePackagedUnits(markdown, "packaged.md", "a".repeat(64));
  assert.equal(first.length, 1);
  assert.equal(first[0].courseId, "en-a1");
  assert.equal(first[0].text, "I live in Hanoi.");
  assert.equal(first[0].vocabulary[0].term, "live");
  assert.equal(first[0].questions[0].answer, "Hanoi");
  assert.equal(first[0].questions[0].options.length, 4);
  assert.equal(first[0].unit.objectives[0].en, undefined, 'Vietnamese scaffolding must not masquerade as an English translation');
  assert.equal(first[0].explanation.zh, undefined, 'Vietnamese scaffolding must not masquerade as a Chinese translation');
  assert.deepEqual(
    first,
    parsePackagedUnits(markdown, "packaged.md", "a".repeat(64)),
  );
  assert.notEqual(
    first[0].id,
    parsePackagedUnits(
      markdown.replace("Hanoi.", "Hue."),
      "packaged.md",
      "b".repeat(64),
    )[0].id,
  );
});

test("incomplete unit outlines cannot masquerade as compiled lessons", () => {
  assert.deepEqual(
    parsePackagedUnits(
      "## UNIT EN-B1-02: Outline\n### 7. Questions\n7 questions to write later.",
      "outline.md",
      "a".repeat(64),
    ),
    [],
  );
});
