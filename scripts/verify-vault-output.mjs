import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
const base = new URL("../data/vault/", import.meta.url);
const catalog = JSON.parse(
  await readFile(new URL("catalog.json", base), "utf8"),
);
const data = JSON.parse(await readFile(new URL("lessons.json", base), "utf8"));
const resourceIds = new Set(catalog.items.map((item) => item.id));
const bridges = await Promise.all([
  readFile(new URL('../../../AGENT_BRIDGE.md', import.meta.url), 'utf8'),
  readFile(new URL('../docs/agent-bridge.md', import.meta.url), 'utf8'),
]);
const codexSections = bridges.map(bridge => {
  const start = bridge.indexOf('## [SECTION B: CODEX_LOG]');
  assert.ok(start >= 0);
  return bridge.slice(start).replaceAll('\r\n', '\n');
});
assert.equal(codexSections[0], codexSections[1]);
assert.equal(catalog.revision, data.revision);
assert.ok(data.lessons.length);
const problems = [];
for (const lesson of data.lessons) {
  if (!resourceIds.has(lesson.vaultSource.resourceId))
    problems.push(`${lesson.id}: missing source resource`);
  if (!lesson.text || lesson.text.includes("###"))
    problems.push(`${lesson.id}: invalid passage`);
  if (
    lesson.questions.some(
      (question) =>
        !question.answer ||
        (question.type === "choice" &&
          !question.options?.includes(question.answer)),
    )
  )
    problems.push(`${lesson.id}: invalid question`);
}
console.log(
  JSON.stringify(
    {
      sources: catalog.sources.length,
      resources: catalog.items.length,
      catalogBytes: (await stat(new URL("catalog.json", base))).size,
      compiledLessons: data.lessons.length,
      lessons: data.lessons.map((lesson) => ({
        id: lesson.id,
        courseId: lesson.courseId,
        textLength: lesson.text.length,
        vocabulary: lesson.vocabulary.length,
        questions: lesson.questions.length,
        tasks: lesson.unit.tasks.length,
      })),
      warnings: catalog.warnings,
      problems,
    },
    null,
    2,
  ),
);
assert.deepEqual(problems, []);
