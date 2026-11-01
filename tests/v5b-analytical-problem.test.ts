import assert from 'node:assert/strict';
import {test} from 'node:test';
import {parseTestbankMarkdown} from '../scripts/build-testbank-index.mjs';

test('an analytical problem is a task and its model response stays private',()=>{
 const source='## TEST 01: Practice\n### Part 3: Analytical Problem & Synthesis\nExplain the mathematical mechanism.\n*Model Response & Key Points:*\n- PRIVATE SAMPLE EXPLANATION.\n### Part 4: Evaluative Writing Task\n*Prompt:* Write a critique.\n';
 const form=parseTestbankMarkdown(source,{sourcePath:'testbank-fixture.md'}).forms[0]!;
 const tasks=form.subjectiveTasks;
 assert.ok(tasks.some(task=>task.kind==='writing'&&task.prompt==='Explain the mathematical mechanism.'));
 assert.ok(tasks.some(task=>task.prompt.includes('Write a critique.')));
 assert.doesNotMatch(JSON.stringify([...tasks,...form.passages]),/PRIVATE SAMPLE EXPLANATION/);
});
