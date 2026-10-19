import test from "node:test";
import assert from "node:assert/strict";
import { lessonSourceTitle } from "../apps/web/src/lesson-sources.js";
import { unitCopy } from "../apps/web/src/unit-copy.js";
import { lessons } from "../apps/learning/content.js";
import { chineseLevel1ExpansionLessons } from "../apps/learning/curriculum/expansion/zh-1.js";

test("lesson source labels use the interface language without exposing legacy authoring notes or mutating published metadata", () => {
  const sources = [...lessons, ...chineseLevel1ExpansionLessons].flatMap(
    (l) => l.unit!.sources,
  );
  const before = structuredClone(sources);
  for (const locale of ["vi", "en", "zh"] as const) {
    assert.equal(
      unitCopy(locale).sources,
      { vi: "Nguồn tham khảo", en: "References", zh: "参考资料" }[locale],
    );
    for (const source of sources) {
      const label = lessonSourceTitle(source, locale);
      assert.ok(label.trim());
      assert.doesNotMatch(
        label,
        /authoring reference|teaching reference|not certification|no certification|not accredited equivalence|no score equivalence/iu,
        source.title,
      );
    }
    const cefr = sources.find((s) =>
      s.url.includes("cefr-companion-volume-and-its-language-versions"),
    )!;
    assert.equal(
      lessonSourceTitle(cefr, locale),
      {
        vi: "CEFR — Bản bổ sung (2020)",
        en: "CEFR Companion Volume (2020)",
        zh: "欧洲语言共同参考框架补充卷（2020）",
      }[locale],
    );
  }
  assert.deepEqual(sources, before);
});

test("unknown resource titles retain their original attribution", () => {
  const source = {
    title: "Community oral history — edited by Lin, used with permission",
    url: "https://example.org/collection",
  };
  for (const locale of ["vi", "en", "zh"] as const)
    assert.equal(lessonSourceTitle(source, locale), source.title);
});
