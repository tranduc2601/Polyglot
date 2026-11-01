import assert from 'node:assert/strict';
import {test} from 'node:test';
import {parseTestbankMarkdown} from '../scripts/build-testbank-index.mjs';
import {evaluateMockSubjective} from '../apps/learning/mock-subjective-rubric.js';

test('an analytical problem binds only its adjacent model response',()=>{
 const source='## TEST 01: Practice\n### Part 3: Analytical Problem & Synthesis\nExplain the mathematical mechanism.\n*Model Response & Key Points:*\n- SOURCE EXPLANATION.\n### Part 4: Evaluative Writing Task\n*Prompt:* Write a critique.\n';
 const form=parseTestbankMarkdown(source,{sourcePath:'testbank-fixture.md'}).forms[0]!;
 const task=form.subjectiveTasks.find(item=>item.prompt==='Explain the mathematical mechanism.')!;
 assert.ok(task);
 const get=(x:typeof form)=>evaluateMockSubjective(x,{}).find(item=>item.taskId===task.id)!;
 assert.equal(get(form).referenceScope,'task-solution');
 assert.equal(get(form).referenceText,'- SOURCE EXPLANATION.');
 assert.deepEqual(get(form).keypoints,[]);
 assert.doesNotMatch(JSON.stringify([...form.subjectiveTasks,...form.passages]),/SOURCE EXPLANATION/);
 const duplicate={...form,solutionMarkdown:form.solutionMarkdown.replace('### Part 4','*Model Response & Key Points:*\n- ANOTHER EXPLANATION.\n### Part 4')};
 assert.equal(get(duplicate).referenceScope,'missing');
 const competing={...form,subjectiveTasks:[task],solutionMarkdown:form.solutionMarkdown.replace('### Part 4','*Model Solution:*\n- ANOTHER EXPLANATION.\n### Part 4')};
 assert.equal(get(competing).referenceScope,'missing');
 const extraQuestion={...form,subjectiveTasks:[task],solutionMarkdown:form.solutionMarkdown.replace('### Part 4','**Question 2:**\nA different question.\n### Part 4')};
 assert.equal(get(extraQuestion).referenceScope,'missing');
 const altered={...form,subjectiveTasks:form.subjectiveTasks.map(item=>item.id===task.id?{...item,prompt:'Another question.'}:item)};
 assert.equal(get(altered).referenceScope,'missing');
 const oversized={...form,solutionMarkdown:form.solutionMarkdown.replace('- SOURCE EXPLANATION.','X'.repeat(6001))};
 assert.equal(get(oversized).referenceScope,'missing');
});
