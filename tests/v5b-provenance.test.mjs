import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseTestbankMarkdown } from '../scripts/build-testbank-index.mjs';

test('provenance metadata is not a question and does not consume writing or oral prompts', () => {
  const source = [
    '## Test 01: Authored source',
    '### Section 1: Writing',
    '**Provenance**: `[PROVENANCE: AI-SYNTHESIZED]`',
    '**Prompt**: Explain a difficult choice.',
    '### Section 2: Oral Defense',
    '**Provenance**: `[PROVENANCE: AI-SYNTHESIZED]`',
    '**Defense Question 1**: Why did you choose this?',
    '**Candidate Model Answer 1**:',
    'A private sample response.',
  ].join('\n');
  const [form] = parseTestbankMarkdown(source, { sourcePath: 'testbank-provenance.md' }).forms;
  assert.deepEqual(form.subjectiveTasks.map(task => task.prompt), [
    'Prompt: Explain a difficult choice.',
    'Defense Question 1: Why did you choose this?',
  ]);
  assert.doesNotMatch(JSON.stringify(form.subjectiveTasks), /AI-SYNTHESIZED|private sample response/iu);
});

test('a question about provenance remains available to the learner', () => {
  const source = '## Test 01: Authored source\n### Section 1: Writing\nProvenance: explain why the source matters.\n';
  const [form] = parseTestbankMarkdown(source, { sourcePath: 'testbank-provenance.md' }).forms;
  assert.equal(form.subjectiveTasks[0]?.prompt, 'Provenance: explain why the source matters.');
});
