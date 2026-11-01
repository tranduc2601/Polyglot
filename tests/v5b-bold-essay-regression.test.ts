import assert from 'node:assert/strict';
import {test} from 'node:test';
import {parseTestbankMarkdown} from '../scripts/build-testbank-index.mjs';
import {evaluateMockSubjective} from '../apps/learning/mock-subjective-rubric.js';

test('a unique inline benchmark essay is bound to its source writing prompt',()=>{
 const source='## Test 1: Practice\n### Section 2: Research Writing Task\n**Writing Prompt:**\nExplain the mechanism.\n**Benchmark Model Essay:**\nA source model describes the mechanism.\n### Section 3: Listening\n';
 const form=parseTestbankMarkdown(source,{sourcePath:'testbank-fixture.md'}).forms[0]!;
 const task=form.subjectiveTasks.find(item=>item.kind==='writing')!;
 assert.ok(task);
 const get=(x:typeof form)=>evaluateMockSubjective(x,{}).find(item=>item.taskId===task.id)!;
 assert.equal(get(form).referenceScope,'task-solution');
 assert.equal(get(form).referenceText,'A source model describes the mechanism.');
 assert.deepEqual(get(form).keypoints,[]);
 assert.doesNotMatch(JSON.stringify(form.subjectiveTasks),/A source model describes/);
 const duplicate={...form,solutionMarkdown:form.solutionMarkdown.replace('### Section 3','**Benchmark Model Essay:**\nAnother model.\n### Section 3')};
 assert.equal(get(duplicate).referenceScope,'missing');
 const competing={...form,solutionMarkdown:form.solutionMarkdown.replace('### Section 3','**Model Writing:**\nAnother model.\n### Section 3')};
 assert.equal(get(competing).referenceScope,'missing');
 const extraQuestion={...form,solutionMarkdown:form.solutionMarkdown.replace('### Section 3','**Question 2:**\nA different question.\n### Section 3')};
 assert.equal(get(extraQuestion).referenceScope,'missing');
 const altered={...form,subjectiveTasks:form.subjectiveTasks.map(item=>item.id===task.id?{...item,prompt:'A different question.'}:item)};
 assert.equal(get(altered).referenceScope,'missing');
 const extra={...form,subjectiveTasks:[...form.subjectiveTasks,{...task,id:'second',prompt:'Another essay.'}]};
 assert.equal(get(extra).referenceScope,'missing');
 const oversized={...form,solutionMarkdown:form.solutionMarkdown.replace('A source model describes the mechanism.','X'.repeat(6001))};
 assert.equal(get(oversized).referenceScope,'missing');
});
