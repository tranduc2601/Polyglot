import test from "node:test";
import assert from "node:assert/strict";
import {
  lessons,
  writingLessons,
  annotatedLessons,
} from "../apps/learning/content.js";
import { c2ExpansionLessons } from "../apps/learning/curriculum/expansion/en-c2.js";
import { chineseLevel9ExpansionLessons } from "../apps/learning/curriculum/expansion/zh-9.js";
import { withPhoneticAnnotations } from "../apps/learning/curriculum/phonetic-annotations.js";

test("complete authored IPA and pinyin survive enrichment without a new revision or a legacy dictionary lookup", () => {
  for (const source of [
    c2ExpansionLessons[0]!,
    chineseLevel9ExpansionLessons[0]!,
  ]) {
    const before = structuredClone(source);
    const result = withPhoneticAnnotations(source);
    assert.deepEqual(result, before);
    assert.deepEqual(
      source,
      before,
      "enrichment must not mutate authored content",
    );
  }
});

test("stale or incomplete supplied annotations cannot be replaced by guessed legacy dictionary values", () => {
  const source = lessons.find((l) => l.courseId === "en-a1")!;
  for (const change of ["source", "coverage"] as const) {
    const draft = structuredClone(source);
    const item = draft.unit!.pronunciation[0]!;
    if (change === "source") item.text += " changed";
    else item.annotations = [];
    assert.throws(() => withPhoneticAnnotations(draft), /invalid.*phonetic/i);
  }
});

test("legacy enrichment remains byte-equivalent while a mixed lesson keeps its valid authored item", () => {
  for (const before of writingLessons)
    assert.deepEqual(
      withPhoneticAnnotations(before),
      annotatedLessons.find((l) => l.id === before.id),
    );
  const before = writingLessons.find((l) => l.unit!.pronunciation.length > 1)!;
  const current = annotatedLessons.find((l) => l.id === before.id)!;
  const draft = structuredClone(before);
  const authored = structuredClone(current.unit!.pronunciation[0]!);
  assert.equal(authored.text, "student");
  authored.annotations![0]!.value = "ˈstjuːdənt";
  draft.unit!.pronunciation[0] = authored;
  const result = withPhoneticAnnotations(draft);
  assert.equal(result.version, before.version + 1);
  assert.deepEqual(result.unit!.pronunciation, [
    authored,
    ...current.unit!.pronunciation.slice(1),
  ]);
});
