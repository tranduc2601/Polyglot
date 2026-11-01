import test from 'node:test';
import assert from 'node:assert/strict';
import { parseTestbankMarkdown } from '../scripts/build-testbank-index.mjs';

test('writing rubric criteria are not tasks and an explicit task after the rubric remains available', () => {
  const source = `# Test 1
### SECTION 2: ACADEMIC WRITING & CRITICAL EVALUATION
#### Academic Writing Assessment Matrix (Cambridge C2 Standard)
- **Task Achievement & Intellectual Coherence (Band 5):** A coherent response.
- **Lexical Resource & Academic Precision (Band 5):** Precise vocabulary.
**Task Prompt:**
Write an academic critique about the topic.
### SECTION 3: READING
1. What is the topic?
A. One
B. Two
C. Three
D. Four
`;
  const form = parseTestbankMarkdown(source, {sourcePath:'testbank-rubric.md'}).forms[0]!;
  const writing = form.subjectiveTasks.filter(task => task.kind === 'writing');
  assert.equal(writing.length, 1);
  assert.match(writing[0]!.prompt, /Write an academic critique/);
  assert.doesNotMatch(writing[0]!.prompt, /Task Achievement|Lexical Resource/);
});

test('numbered rubric criteria after a trilingual writing prompt do not become separate tasks', () => {
  const source = `# Test 1
## PHẦN 2: BÀI VIẾT HỌC THUẬT NÂNG CAO
**Đề bài tiếng Anh (Prompt EN):** Analyze the topic.
**Đề bài tiếng Trung (Prompt ZH):** 分析主题。
**Tiêu chí chấm điểm (Assessment Rubric):** Meet these criteria:
1. *Task Achievement:* Address the topic.
2. *Coherence & Cohesion:* Organize the response.
3. *Lexical Resource:* Use suitable terms.
4. *Grammatical Range & Accuracy:* Use accurate grammar.
## PHẦN 3: LISTENING
1. What happened?
A. One
B. Two
C. Three
D. Four
`;
  const form = parseTestbankMarkdown(source, {sourcePath:'testbank-rubric-numbered.md'}).forms[0]!;
  const writing = form.subjectiveTasks.filter(task => task.kind === 'writing');
  assert.equal(writing.length, 1);
  assert.match(writing[0]!.prompt, /Analyze the topic/);
  assert.doesNotMatch(writing[0]!.prompt, /Task Achievement|Assessment Rubric/);
});
