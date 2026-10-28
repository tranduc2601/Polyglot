import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { resolve, join } from "node:path";
const repo = resolve(fileURLToPath(new URL("..", import.meta.url))),
  root = join(repo, "data/testbank");
const catalog = JSON.parse(await readFile(join(root, "index.json"), "utf8")),
  problems = [],
  counts = {
    forms: catalog.forms.length,
    automaticQuestions: 0,
    unassessedTasks: 0,
    ready: 0,
    partial: 0,
    unavailable: 0,
  };
const sha = (value) => createHash("sha256").update(value).digest("hex");
for (const source of catalog.sources) {
  const text = await readFile(
    resolve(repo, "../../TaiLieu", source.sourcePath),
  );
  if (sha(text) !== source.sha256)
    problems.push({ code: "SOURCE_DRIFT", sourcePath: source.sourcePath });
}
for (const summary of catalog.forms) {
  const bytes = await readFile(
    join(root, "forms", `${summary.id}.${summary.revision}.json`),
  );
  assert.equal(sha(bytes), summary.contentSha256);
  const form = JSON.parse(bytes);
  counts[form.status]++;
  counts.automaticQuestions += form.questions.length;
  counts.unassessedTasks += form.subjectiveTasks.length;
  const ids = [...form.questions, ...form.subjectiveTasks].map(
    (item) => item.id,
  );
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(summary.questionCount, form.questions.length);
  assert.equal(summary.subjectiveTaskCount, form.subjectiveTasks.length);
  assert.ok(!("questions" in summary) && !("solutionMarkdown" in summary));
  for (const item of [...form.questions, ...form.subjectiveTasks]) {
    const text = [
      item.prompt,
      ...(item.options ?? []).map((option) => option.text),
    ].join("\n");
    if (
      /Correct\s+(?:Answer|Option)|Answer\s+Key|\(ĐÚNG\)|(?:Đáp án|Key)\s*[:：]|\$\\rightarrow\$/iu.test(
        text,
      )
    )
      problems.push({
        code: "PUBLIC_QUESTION_SOLUTION_LEAK",
        sourcePath: form.sourcePath,
        line: form.sourceStartLine,
        item: item.id,
        sample: text.slice(-180),
      });
  }
  for (const passage of form.passages)
    if (
      /Correct\s+Answer|Answer\s+Key|(?:Đáp án|Key)\s*[:：]/iu.test(
        passage.text,
      )
    )
      problems.push({
        code: "PUBLIC_PASSAGE_SOLUTION_LEAK",
        sourcePath: form.sourcePath,
        line: form.sourceStartLine,
      });
}
const report = {
  at: new Date().toISOString(),
  revision: catalog.revision,
  sources: catalog.sources.length,
  counts,
  unrecognizedSources: catalog.issues,
  nonTwentyFormSources: catalog.sources
    .filter((source) => source.forms !== 20)
    .map((source) => ({ sourcePath: source.sourcePath, forms: source.forms })),
  problems,
};
await writeFile(
  resolve(repo, process.env.V4_CERTIFICATION === "1" ? "docs/v4-evidence/testbank-corpus-check.json" : "docs/v3-evidence/testbank-corpus-check.json"),
  JSON.stringify(report, null, 2) + "\n",
);
console.log(
  JSON.stringify({
    ...report,
    problems: problems.slice(0, 12),
    problemCount: problems.length,
  }),
);
assert.equal(
  problems.length,
  0,
  "Source provenance or solution separation failed",
);
assert.equal(catalog.issues.length, 0, "Unrecognized source boundaries remain");
