import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseTestbankMarkdown } from '../scripts/build-testbank-index.mjs';
import { evaluateMockSubjective } from '../apps/learning/mock-subjective-rubric.js';

test('a uniquely numbered source guidance entry is available only to its own essay', () => {
  const guidance = 'Thí sinh phân tích rõ: (1) nguồn năng lượng; (2) hạn chế vận hành.';
  const source = `## Test 1: Practice\n1. Giải thích lựa chọn năng lượng.\n2. Giải thích một vấn đề khác.\n**Đáp án & Tiêu chí chấm:**\n- **Q1:** ${guidance}\n`;
  const [form] = parseTestbankMarkdown(source, { sourcePath: 'testbank-fixture.md' }).forms;
  assert.ok(form);
  const task = form.subjectiveTasks[0];
  assert.ok(task);
  const [first, second] = evaluateMockSubjective(form, { [task.id]: guidance });
  assert.ok(first);
  assert.ok(second);
  assert.equal(first.referenceScope, 'task-solution');
  assert.deepEqual(first.keypoints, [{ text: 'nguồn năng lượng', matched: true }, { text: 'hạn chế vận hành', matched: true }]);
  assert.equal(second.referenceScope, 'missing');
  assert.doesNotMatch(JSON.stringify(form.subjectiveTasks), /nguồn năng lượng/iu);
  const duplicate = { ...form, solutionMarkdown: form.solutionMarkdown + `\n- **Q1:** ${guidance}\n` };
  assert.equal(evaluateMockSubjective(duplicate, {})[0]?.referenceScope, 'missing');
  const changed = { ...form, subjectiveTasks: form.subjectiveTasks.map((task, index) => index ? task : { ...task, prompt: 'Một đề bài không liên quan.' }) };
  assert.equal(evaluateMockSubjective(changed, {})[0]?.referenceScope, 'missing');
});
