import test from "node:test";
import assert from "node:assert/strict";
import { lessons, publicLesson } from "../apps/learning/content.js";
import { tutorEvidence } from "../apps/tutor/evidence.js";

test("a practical English question retrieves the opening hours and route rather than an unrelated word definition", () => {
  const lesson = publicLesson(
    lessons.find((entry) => entry.id === "en-a1-20")!,
  );
  const evidence = tutorEvidence(
    lesson,
    "When is the reception desk open and how can I get to room four?",
    "en",
  );
  assert.ok(
    evidence.some(
      (item) =>
        item.includes("from nine to twelve") &&
        item.includes("lift beside the stairs"),
    ),
  );
  assert.ok(evidence.every((item) => !item.startsWith("reception —")));
});

test("a Chinese question about an argument retrieves both positions and the reason for revision", () => {
  const lesson = publicLesson(lessons.find((entry) => entry.id === "zh-9-20")!);
  const evidence = tutorEvidence(
    lesson,
    "来源甲和来源乙的主要分歧是什么？为什么修订方案不再强制公开录音？",
    "zh",
  );
  const context = evidence.join("\n");
  assert.match(context, /目标与手段之间未证明的联系/u);
  assert.match(context, /撤回强制向全班公开的要求/u);
  assert.ok(evidence.every((item) => !item.startsWith("修订 (")));
});

test("explicit word-meaning requests keep the authored bilingual definitions", () => {
  const english = publicLesson(
    lessons.find((entry) => entry.id === "en-a1-20")!,
  );
  assert.match(
    tutorEvidence(english, "What does reception mean?", "en").join("\n"),
    /reception — a desk where visitors receive help/u,
  );
  const chinese = publicLesson(
    lessons.find((entry) => entry.id === "zh-9-20")!,
  );
  const definition = tutorEvidence(
    chinese,
    "“修订”和“强制”各是什么意思？",
    "zh",
  ).join("\n");
  assert.match(definition, /根据问题重新修改/u);
  assert.match(definition, /不以本人选择为条件/u);
});
