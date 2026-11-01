import assert from 'node:assert/strict';
import {test} from 'node:test';
import {parseTestbankMarkdown} from '../scripts/build-testbank-index.mjs';
import {evaluateMockSubjective} from '../apps/learning/mock-subjective-rubric.js';

test('numbered Chinese reference answer binds only its matching source question',()=>{
 const source='## TEST 10: Practice\n**题目:**\n2. **论述题（HSK 7–9 高阶表达）:**\n   *请解释曝光时间与晶圆处理量的关系。*\n**参考答案与解析:**\n- **Q2:** *参考答案:*\n  "曝光时间延长会降低晶圆处理量。"\n';
 const form=parseTestbankMarkdown(source,{sourcePath:'testbank-fixture.md'}).forms[0]!;
 const task=form.subjectiveTasks.find(item=>item.sourceNumber==='2')!;
 assert.ok(task);
 const get=(x:typeof form)=>evaluateMockSubjective(x,{}).find(item=>item.taskId===task.id)!;
 assert.equal(get(form).referenceScope,'task-solution');
 assert.equal(get(form).referenceText,'曝光时间延长会降低晶圆处理量。');
 assert.deepEqual(get(form).keypoints,[]);
 assert.doesNotMatch(JSON.stringify(form.subjectiveTasks),/曝光时间延长会降低/);
 const wrong={...form,solutionMarkdown:form.solutionMarkdown.replace('**Q2:**','**Q3:**')};
 assert.equal(get(wrong).referenceScope,'missing');
 const duplicate={...form,solutionMarkdown:form.solutionMarkdown+'\n- **Q2:** *参考答案:*\n  "另一条答案。"\n'};
 assert.equal(get(duplicate).referenceScope,'missing');
 const changed={...form,subjectiveTasks:form.subjectiveTasks.map(item=>item.id===task.id?{...item,prompt:'另一个问题。'}:item)};
 assert.equal(get(changed).referenceScope,'missing');
 const multiple={...form,solutionMarkdown:form.solutionMarkdown.replace('"曝光时间延长会降低晶圆处理量。"','"曝光时间延长会降低晶圆处理量。"\n  "另一种回答。"')};
 assert.equal(get(multiple).referenceScope,'missing');
 const unquoted={...form,solutionMarkdown:form.solutionMarkdown.replace('"曝光时间延长会降低晶圆处理量。"','曝光时间延长会降低晶圆处理量。')};
 assert.equal(get(unquoted).referenceScope,'missing');
 const second={...form,subjectiveTasks:[...form.subjectiveTasks,{...task,id:'second',prompt:'其他问题。'}]};
 assert.equal(get(second).referenceScope,'missing');
});
