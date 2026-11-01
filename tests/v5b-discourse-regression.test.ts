import assert from 'node:assert/strict';
import {test} from 'node:test';
import {parseTestbankMarkdown} from '../scripts/build-testbank-index.mjs';

test('a discourse prompt is a separate speaking task, not part of a model strategy',()=>{
 const source='## Test 1: Practice\n### SECTION 4: ORAL FLUENCY & SYNOPTIC DEFENSE\n#### Structured Synoptic Defense Protocol\n1. **Candidate Lead Exposition (3 Minutes):** Introduce your argument.\n2. **Examiner Interlocutor Cross-Examination Probe:** "Defend the method."\n3. **Model Band 5 Candidate Defense Strategy:** Address the known limits.\n**Candidate Discourse Prompt:**\nExplain the actual mechanism.\n### SECTION 5: ANALYTICAL ANSWER KEY\n';
 const form=parseTestbankMarkdown(source,{sourcePath:'testbank-fixture.md'}).forms[0]!;
 const tasks=form.subjectiveTasks.filter(task=>task.kind==='speaking');
 assert.equal(tasks.length,3);
 assert.match(tasks[2]!.prompt,/Explain the actual mechanism/);
 assert.doesNotMatch(tasks[2]!.prompt,/Model Band 5|Address the known limits/);
 assert.equal(tasks.filter(task=>/Model Band 5/u.test(task.prompt)).length,0);
});
