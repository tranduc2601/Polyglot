import assert from 'node:assert/strict';
import {test} from 'node:test';
import {parseTestbankMarkdown} from '../scripts/build-testbank-index.mjs';
import {evaluateMockSubjective} from '../apps/learning/mock-subjective-rubric.js';

test('Vietnamese analytical section retains its question and binds only its unique source model',()=>{
 const source='## TEST 01: Practice\n### Phần 3: Phân Tích Cơ Chế & Bài Toán Khoa Học Chuyên Ngành\nContrast the two mechanisms.\n*Model Solution & Key Analytical Principles:*\n- PRIVATE SOURCE EXPLANATION.\n### Phần 4: C2 Writing Benchmark\n*Task:* Write an essay.\n';
 const form=parseTestbankMarkdown(source,{sourcePath:'testbank-fixture.md'}).forms[0]!;
 const task=form.subjectiveTasks.find(item=>item.prompt==='Contrast the two mechanisms.')!;
 assert.ok(task);
 const get=(x:typeof form)=>evaluateMockSubjective(x,{}).find(item=>item.taskId===task.id)!;
 assert.equal(get(form).referenceScope,'task-solution');
 assert.equal(get(form).referenceText,'- PRIVATE SOURCE EXPLANATION.');
 assert.deepEqual(get(form).keypoints,[]);
 assert.doesNotMatch(JSON.stringify([...form.subjectiveTasks,...form.passages]),/PRIVATE SOURCE EXPLANATION/);
 const duplicate={...form,subjectiveTasks:[task],solutionMarkdown:form.solutionMarkdown.replace('### Phần 4','*Model Solution & Key Analytical Principles:*\n- OTHER ANSWER.\n### Phần 4')};
 assert.equal(get(duplicate).referenceScope,'missing');
 const competing={...form,subjectiveTasks:[task],solutionMarkdown:form.solutionMarkdown.replace('### Phần 4','*Model Response:*\n- OTHER ANSWER.\n### Phần 4')};
 assert.equal(get(competing).referenceScope,'missing');
 const changed={...form,subjectiveTasks:form.subjectiveTasks.map(item=>item.id===task.id?{...item,prompt:'Different question.'}:item)};
 assert.equal(get(changed).referenceScope,'missing');
});
