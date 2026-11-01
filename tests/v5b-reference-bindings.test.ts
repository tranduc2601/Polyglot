import assert from "node:assert/strict";
import { test } from "node:test";
import { parseTestbankMarkdown } from "../scripts/build-testbank-index.mjs";
import { evaluateMockSubjective } from "../apps/learning/mock-subjective-rubric.js";

test('an explicit adjacent essay exemplar binds only to its unique matching prompt', () => {
  const source = '## Test 1: Practice\n### SECTION 2: C2 ADVANCED ACADEMIC DISCURSIVE ESSAY\n#### Essay Prompt & Evaluation Rubric (Band 5 Exemplar)\n*Writing Prompt:* Discuss kinetic stabilization.\n#### Exemplary Band 5 Benchmark Model Essay\nThe model explains kinetic stabilization with evidence.\n### SECTION 3: LISTENING\n1. What happened?\n';
  const form = parseTestbankMarkdown(source, {sourcePath:'testbank-fixture.md'}).forms[0]!;
  const task = form.subjectiveTasks.find(item=>item.kind === 'writing')!;
  assert.ok(task);
  const result = (candidate: typeof form) => evaluateMockSubjective(candidate,{}).find(item=>item.taskId === task.id)!;
  assert.equal(result(form).referenceScope,'task-solution');
  assert.equal(result(form).referenceText,'The model explains kinetic stabilization with evidence.');
  const fullModel='A source model sentence with evidence. '.repeat(75).trim();
  const longModel={...form,solutionMarkdown:form.solutionMarkdown.replace('The model explains kinetic stabilization with evidence.',fullModel)};
  assert.equal(result(longModel).referenceText,fullModel);
  assert.deepEqual(result(form).keypoints, []);
  assert.doesNotMatch(JSON.stringify(form.subjectiveTasks),/model explains/);
  const duplicated={...form,solutionMarkdown:form.solutionMarkdown.replace('### SECTION 3','#### Exemplary Band 5 Benchmark Model Essay\nAnother model.\n### SECTION 3')};
  assert.equal(result(duplicated).referenceScope,'missing');
  const changed={...form,subjectiveTasks:form.subjectiveTasks.map(item=>item.id === task.id ? {...item,prompt:'A different question.'} : item)};
  assert.equal(result(changed).referenceScope,'missing');
  const extra={...form,subjectiveTasks:[...form.subjectiveTasks,{...task,id:'second',prompt:'Another essay.'}]};
  assert.equal(result(extra).referenceScope,'missing');
});

test('numbered examiner questions bind only adjacent exemplary responses',()=>{
 const source='## Test 1: Practice\n### Section 4: Oral Viva Voce\n#### Examiner Question 1\n"Explain the first idea."\n#### Candidate Exemplary Response\n"FIRST ANSWER."\n#### Examiner Question 2\n"Explain the second idea."\n#### Candidate Exemplary Response\n"SECOND ANSWER."\n### Section 5: Answer Key\n';
 const form=parseTestbankMarkdown(source,{sourcePath:'testbank-fixture.md'}).forms[0]!;
 const feedback=evaluateMockSubjective(form,{});
 assert.equal(form.subjectiveTasks.length,2);
 assert.match(feedback[0]!.referenceText!,/FIRST ANSWER/);
 assert.match(feedback[1]!.referenceText!,/SECOND ANSWER/);
 assert.doesNotMatch(JSON.stringify(form.subjectiveTasks),/FIRST ANSWER|SECOND ANSWER/);
 const duplicated={...form,solutionMarkdown:form.solutionMarkdown.replace('#### Examiner Question 2','#### Candidate Exemplary Response\n"AMBIGUOUS ANSWER."\n#### Examiner Question 2')};
 assert.equal(evaluateMockSubjective(duplicated,{})[0]!.referenceScope,'missing');
 const wrong={...form,subjectiveTasks:form.subjectiveTasks.map((task,index)=>index?task:{...task,prompt:'A different question.'})};
 assert.equal(evaluateMockSubjective(wrong,{})[0]!.referenceScope,'missing');
 const repeated={...form,solutionMarkdown:form.solutionMarkdown.replace('#### Examiner Question 2','#### Examiner Question 1')};
 assert.equal(evaluateMockSubjective(repeated,{})[0]!.referenceScope,'missing');
 const intervening={...form,solutionMarkdown:form.solutionMarkdown.replace('#### Examiner Question 1\n','#### Examiner Question 1\nAnother question appears.\n')};
 assert.equal(evaluateMockSubjective(intervening,{})[0]!.referenceScope,'missing');
 const oversized={...form,solutionMarkdown:form.solutionMarkdown.replace('FIRST ANSWER.','X'.repeat(2001))};
 assert.equal(evaluateMockSubjective(oversized,{})[0]!.referenceScope,'missing');
});

test('an adjacent academic defense binds only the unique source prompt', () => {
  const source='## Test 1: Practice\n### Section 4: Oral Defense & Viva Voce Interview\n**Lead Examiner Inquiry:**\n*"Defend the thesis."*\n\n**Candidate C2 Academic Model Defense:**\nThe thesis has supporting evidence.\n\n### Section 5: Answer Key\n';
  const form=parseTestbankMarkdown(source,{sourcePath:'testbank-fixture.md'}).forms[0]!;
  const feedback=evaluateMockSubjective(form,{});
  assert.equal(feedback[0]!.referenceScope,'task-solution');
  assert.equal(feedback[0]!.referenceText,'The thesis has supporting evidence.');
  assert.doesNotMatch(JSON.stringify(form.subjectiveTasks),/supporting evidence/);
  const dup={...form,solutionMarkdown:form.solutionMarkdown.replace('### Section 5','**Candidate C2 Academic Model Defense:**\nAnother answer.\n### Section 5')};
  assert.equal(evaluateMockSubjective(dup,{})[0]!.referenceScope,'missing');
  const changed={...form,subjectiveTasks:form.subjectiveTasks.map(task=>({...task,prompt:'A different question.'}))};
  assert.equal(evaluateMockSubjective(changed,{})[0]!.referenceScope,'missing');
  const extra={...form,subjectiveTasks:[...form.subjectiveTasks,{...form.subjectiveTasks[0]!,id:'second',prompt:'Another question.'}]};
  assert.equal(evaluateMockSubjective(extra,{})[0]!.referenceScope,'missing');
});

test('adjacent exemplary defense responses bind uniquely to their matching viva questions', () => {
  const source = '## Test 1: Practice\n### SECTION 4: C2 ORAL VIVA VOCE DEFENSE\n#### Viva Voce Question 1\n"Candidate, explain the first concept."\n#### Exemplary Candidate Defense Response\n"FIRST MODEL ANSWER."\n#### Viva Voce Question 2\n"Candidate, explain the second concept."\n#### Exemplary Candidate Defense Response\n"SECOND MODEL ANSWER."\n### Section 5: Answer Key\n';
  const form = parseTestbankMarkdown(source, {sourcePath:'testbank-fixture.md'}).forms[0]!;
  const tasks = form.subjectiveTasks.filter(task => task.kind === 'speaking');
  assert.equal(tasks.length, 2);
  const feedback = evaluateMockSubjective(form, {});
  assert.match(feedback[0]!.referenceText!, /FIRST MODEL ANSWER/);
  assert.match(feedback[1]!.referenceText!, /SECOND MODEL ANSWER/);
  assert.doesNotMatch(JSON.stringify(tasks), /FIRST MODEL ANSWER|SECOND MODEL ANSWER/);
  const duplicate = {...form, solutionMarkdown:form.solutionMarkdown.replace('#### Viva Voce Question 2','#### Exemplary Candidate Defense Response\n"AMBIGUOUS ANSWER."\n#### Viva Voce Question 2')};
  assert.equal(evaluateMockSubjective(duplicate,{})[0]!.referenceScope,'missing');
  const wrong = {...form, subjectiveTasks:form.subjectiveTasks.map((task,index)=>index ? task : {...task,prompt:'Different question.'})};
  assert.equal(evaluateMockSubjective(wrong,{})[0]!.referenceScope,'missing');
  const duplicateQuestion = {...form, solutionMarkdown:form.solutionMarkdown.replace('#### Viva Voce Question 2','#### Viva Voce Question 1')};
  assert.equal(evaluateMockSubjective(duplicateQuestion,{})[0]!.referenceScope,'missing');
  const intervening = {...form, solutionMarkdown:form.solutionMarkdown.replace('#### Viva Voce Question 1\n', '#### Viva Voce Question 1\nAnother question appears here.\n')};
  assert.equal(evaluateMockSubjective(intervening,{})[0]!.referenceScope,'missing');
  const oversized = {...form, solutionMarkdown:form.solutionMarkdown.replace('FIRST MODEL ANSWER.', 'X'.repeat(2001))};
  assert.equal(evaluateMockSubjective(oversized,{})[0]!.referenceScope,'missing');
});

test("a uniquely numbered Vietnamese translation model binds only to its own task", () => {
  const source = `## TEST 08: Chinese practice
**题目:**
1. **单项选择题:** Choose a colour.
   - A. Red
   - B. Blue
   - C. Green
   - D. White
3. **学术翻译（中译越）:**
   *请将下列句子精准翻译为越南语:*
   *“这是一座桥。”*

**参考答案与解析:**
- **Q1:** **B**。
- **Q3:** *Bản dịch chuẩn:* "Đây là một cây cầu."
`;
  const form = parseTestbankMarkdown(source, {sourcePath:"testbank-fixture.md"}).forms[0]!;
  const task = form.subjectiveTasks.find(item => item.sourceNumber === "3")!;
  assert.ok(task);
  const feedback = () => evaluateMockSubjective(form, {}).find(item => item.taskId === task.id)!;
  assert.equal(feedback().referenceScope, "task-solution");
  assert.equal(feedback().referenceText, "Đây là một cây cầu.");
  assert.doesNotMatch(JSON.stringify(form.subjectiveTasks), /Đây là một cây cầu/);
  const duplicate = {...form, solutionMarkdown: form.solutionMarkdown + '\n- **Q3:** *Bản dịch chuẩn:* "Một cây cầu khác."\n'};
  assert.equal(evaluateMockSubjective(duplicate, {}).find(item => item.taskId === task.id)!.referenceScope, "missing");
  const altered = {...form, subjectiveTasks: form.subjectiveTasks.map(item => item.id === task.id ? {...item, prompt:"Translate a different sentence."} : item)};
  assert.equal(evaluateMockSubjective(altered, {}).find(item => item.taskId === task.id)!.referenceScope, "missing");
  const wrongNumber = {...form, solutionMarkdown: form.solutionMarkdown.replace('**Q3:**', '**Q4:**')};
  assert.equal(evaluateMockSubjective(wrongNumber, {}).find(item => item.taskId === task.id)!.referenceScope, "missing");
});

test('reversed rationale label binds only the matching question and rejects mixed duplicate labels', () => {
  const source='## Test 1: Practice\n### Section 1: Reading\n**Question 1.1 (Inference):**\nExplain the mechanism.\n### Section 5: Analytical Answer Key\n**1.1 Rationale:** The cavity preserves information.\n';
  const form=parseTestbankMarkdown(source,{sourcePath:'testbank-fixture.md'}).forms[0]!;
  assert.equal(evaluateMockSubjective(form,{})[0]!.referenceText,'The cavity preserves information.');
  const duplicate={...form,solutionMarkdown:form.solutionMarkdown+'\n**Rationale 1.1:** A competing answer.\n'};
  assert.equal(evaluateMockSubjective(duplicate,{})[0]!.referenceScope,'missing');
  const mismatch={...form,solutionMarkdown:form.solutionMarkdown.replace('**1.1 Rationale:**','**1.2 Rationale:**')};
  assert.equal(evaluateMockSubjective(mismatch,{})[0]!.referenceScope,'missing');
});

test("numbered rationales bind uniquely to their source question and key section", () => {
  const source = '## Test 1: Practice\n### Section 1: Reading\n**Question 1.1 (Inference):**\nExplain why the cavity helps.\n**Question 1.2 (Inference):**\nExplain the second result.\n### Section 5: Analytical Answer Key\n**Rationale 1.1:** The cavity preserves information.\n**Rationale 1.2:** The experiment verifies the result.\n';
  const form = parseTestbankMarkdown(source, {sourcePath:'testbank-fixture.md'}).forms[0]!;
  const feedback = evaluateMockSubjective(form, {});
  assert.deepEqual(feedback.map(item => item.referenceScope), ['task-solution', 'task-solution']);
  assert.equal(feedback[0]!.referenceText, 'The cavity preserves information.');
  assert.deepEqual(feedback[0]!.keypoints.map(point => point.text), ['The cavity preserves information']);
  const duplicate = {...form, solutionMarkdown: form.solutionMarkdown + '\n**Rationale 1.1:** An unrelated model.\n'};
  assert.equal(evaluateMockSubjective(duplicate, {})[0]!.referenceScope, 'missing');
  const altered = {...form, subjectiveTasks: form.subjectiveTasks.map((task, index) => index ? task : {...task, prompt:'A different question.'})};
  assert.equal(evaluateMockSubjective(altered, {})[0]!.referenceScope, 'missing');
  const wrongSection = {...form, solutionMarkdown: form.solutionMarkdown.replace('Analytical Answer Key', 'Reading commentary')};
  assert.equal(evaluateMockSubjective(wrongSection, {})[0]!.referenceScope, 'missing');
  const oversized = {...form, solutionMarkdown: form.solutionMarkdown.replace('The cavity preserves information.', 'X'.repeat(2001))};
  assert.equal(evaluateMockSubjective(oversized, {})[0]!.referenceText, undefined);
  assert.doesNotMatch(JSON.stringify(form.subjectiveTasks), /cavity preserves information/);
});

test("numbered examiner responses bind uniquely to the corresponding prompt", () => {
  const source = "## Test 1: Practice\n### Section 4: Oral Viva Voce\n**Examiner Prompt 1: Explain the first idea.**\n*Candidate Response 1: FIRST MODEL ANSWER*\n**Examiner Prompt 2: Explain the second idea.**\n*Candidate Response 2: SECOND MODEL ANSWER*\n### Section 5: Answer Key\n";
  const form = parseTestbankMarkdown(source, { sourcePath: "testbank-fixture.md" }).forms[0]!;
  assert.deepEqual(evaluateMockSubjective(form, {}).map(item => item.referenceScope), ["task-solution", "task-solution"]);
  const duplicate = { ...form, solutionMarkdown: form.solutionMarkdown.replace("**Examiner Prompt 2", "*Candidate Response 3: EXTRA MODEL*\n**Examiner Prompt 2") };
  assert.equal(evaluateMockSubjective(duplicate, {})[0]!.referenceScope, "missing");
});

test("numbered transformation answers are bound to their own source task", () => {
  const source = `## Test 10: Practice
### Exercises
1. Word formation:
- The architect praised its _____ (SUSTAIN). $\\rightarrow$ **sustainability**.
- There was a _____ (CONSIDER) decrease. $\\rightarrow$ **considerable**.
2. Cleft sentence: The insulation reduced the bill.
   $\\rightarrow$ *It was the insulation that reduced the bill.*
3. Rewrite this sentence with no supplied solution.
`;
  const form = parseTestbankMarkdown(source, { sourcePath: "testbank-example.md" }).forms[0]!;
  const [first, second, third] = evaluateMockSubjective(form, {});
  assert.deepEqual(first!.keypoints.map(point => point.text), ["sustainability", "considerable"]);
  assert.deepEqual(second!.keypoints.map(point => point.text), ["It was the insulation that reduced the bill"]);
  assert.equal(third!.keypoints.length, 0);
  assert.equal(third!.referenceScope, "missing");
  assert.doesNotMatch(JSON.stringify(form.subjectiveTasks), /sustainability|considerable|It was the insulation/);
});

test("question wording alone is not a source answer and explicit inline answers bind to the matching task", () => {
  const source = `## Test 10: Practice
### Exercises
1. Explain the geological mechanism.
*Answer*: The plates move apart.
2. Explain quantum information.
- **quantum information**
`;
  const form = parseTestbankMarkdown(source, { sourcePath: "testbank-example.md" }).forms[0]!;
  const [first, second] = evaluateMockSubjective(form, {});
  assert.deepEqual(first!.keypoints.map(point => point.text), ["The plates move apart"]);
  assert.equal(first!.referenceScope, "task-solution");
  assert.equal(second!.referenceScope, "missing");
  assert.deepEqual(second!.keypoints, []);
  assert.doesNotMatch(JSON.stringify(form.subjectiveTasks), /The plates move apart/);
});

test("a sole unnumbered writing prompt does not become its own reference", () => {
  const form = {
    language: "en", questions: [],
    subjectiveTasks: [{ id: "essay", kind: "writing", prompt: "Describe quantum computing.", assessed: false }],
    solutionMarkdown: "## Writing\nDescribe quantum computing.",
  } as unknown as Parameters<typeof evaluateMockSubjective>[0];
  const result = evaluateMockSubjective(form, {})[0]!;
  assert.equal(result.referenceScope, "missing");
  assert.deepEqual(result.keypoints, []);
  const noHeading = {...form, solutionMarkdown: "Describe quantum computing."};
  assert.equal(evaluateMockSubjective(noHeading, {})[0]!.referenceScope, "missing");
});

test("an arrow answer is not borrowed when its source stem differs from the task", () => {
  const source = "## Test 1: Practice\n### Exercises\n1. Translate the new sentence. $\\rightarrow$ **wrong reference**.\n";
  const form = parseTestbankMarkdown(source, { sourcePath: "testbank-example.md" }).forms[0]!;
  form.subjectiveTasks[0]!.prompt = "Translate a different sentence.";
  const [result] = evaluateMockSubjective(form, {});
  assert.equal(result!.referenceScope, "missing");
  assert.deepEqual(result!.keypoints, []);
});

test("an unmatched numbered block is not treated as a task solution", () => {
  const source = "## Test 1: Practice\n### Exercises\n1. Explain the process.\n- **a different process**\n";
  const form = parseTestbankMarkdown(source, { sourcePath: "testbank-example.md" }).forms[0]!;
  form.subjectiveTasks[0]!.prompt = "Explain another process.";
  const [result] = evaluateMockSubjective(form, {});
  assert.equal(result!.referenceScope, "missing");
  assert.deepEqual(result!.keypoints, []);
});

test("a candidate model defense is bound only to its source oral task as form notes", () => {
  const source = "## Test 1: Practice\n### Section 1: Writing\n**Writing Task Prompt:** Explain the structure.\n### Section 2: Oral Viva Voce\n**Viva Voce Defense Examination Question:**\nDefend the importance of source evidence.\n#### Candidate Model Defense Response (CEFR C2):\nSource evidence supports a sound defense.\n";
  const form = parseTestbankMarkdown(source, { sourcePath: "testbank-example.md" }).forms[0]!;
  const oral = form.subjectiveTasks.find(task => task.kind === "speaking")!;
  const feedback = evaluateMockSubjective(form, { [oral.id]: "Source evidence supports a sound defense." }).find(item => item.taskId === oral.id)!;
  assert.equal(feedback.referenceScope, "form-notes");
  assert.ok(feedback.keypoints.some(point => point.text.toLowerCase().includes("source evidence")));
  assert.doesNotMatch(JSON.stringify(form.subjectiveTasks), /supports a sound defense/);
});

test("each examiner question binds only its own inline candidate defense", () => {
  const source = "## Test 1: Practice\n### Section 4: Oral Viva\n**Examiner 1:** Explain quantum correction.\n**Candidate Defense:** Quantum correction protects a logical qubit.\n**Examiner 2:** Explain phase transitions.\n**Candidate Defense:** Phase transitions alter symmetry.\n### Section 5: Answer Key\n";
  const form = parseTestbankMarkdown(source, { sourcePath: "testbank-example.md" }).forms[0]!;
  const feedback = evaluateMockSubjective(form, {});
  assert.equal(feedback.length, 2);
  assert.equal(feedback[0]!.referenceScope, "task-solution");
  assert.equal(feedback[1]!.referenceScope, "task-solution");
  assert.ok(feedback[0]!.keypoints.some(point => point.text.toLowerCase().includes("quantum correction")));
  assert.ok(feedback[1]!.keypoints.some(point => point.text.toLowerCase().includes("phase transitions")));
  assert.ok(!feedback[0]!.keypoints.some(point => point.text.toLowerCase().includes("phase transitions")));
  assert.doesNotMatch(JSON.stringify(form.subjectiveTasks), /protects a logical qubit|alter symmetry/);
});

test("numbered defense answers bind only their matching source question", () => {
  const source = "## Test 1: Practice\n### Section 4: Oral Defense & Viva Voce\n**Defense Question 1**: Explain quantum correction.\n**Candidate Model Answer 1**:\nQuantum correction protects a logical qubit.\n**Defense Question 2**: Explain phase transitions.\n**Candidate Model Answer 2**:\nPhase transitions alter symmetry.\n### Section 5: Answer Key\n";
  const form = parseTestbankMarkdown(source, {sourcePath:"testbank-example.md"}).forms[0]!;
  assert.equal(form.subjectiveTasks.length,2);
  const feedback=evaluateMockSubjective(form,{});
  assert.equal(feedback[0]!.referenceScope,"task-solution");
  assert.equal(feedback[1]!.referenceScope,"task-solution");
  assert.ok(feedback[0]!.keypoints.some(point=>point.text.toLowerCase().includes("quantum correction")));
  assert.ok(feedback[1]!.keypoints.some(point=>point.text.toLowerCase().includes("phase transitions")));
  assert.ok(!feedback[0]!.keypoints.some(point=>point.text.toLowerCase().includes("phase transitions")));
  const wrong={...form,solutionMarkdown:form.solutionMarkdown.replace("Candidate Model Answer 1","Candidate Model Answer 3")};
  assert.equal(evaluateMockSubjective(wrong,{})[0]!.referenceScope,"missing");
  const repeated={...form,solutionMarkdown:form.solutionMarkdown.replace("**Defense Question 2**", "**Candidate Model Answer 1**:\nCompeting model.\n**Defense Question 2**")};
  assert.equal(evaluateMockSubjective(repeated,{})[0]!.referenceScope,"missing");
  const wrongExtra={...form,solutionMarkdown:form.solutionMarkdown.replace("**Defense Question 2**", "**Candidate Model Answer 3**:\nUnrelated model.\n**Defense Question 2**")};
  assert.equal(evaluateMockSubjective(wrongExtra,{})[0]!.referenceScope,"missing");
  const duplicateQuestion={...form,subjectiveTasks:[...form.subjectiveTasks,{...form.subjectiveTasks[0]!,id:"duplicate"}]};
  assert.equal(evaluateMockSubjective(duplicateQuestion,{})[0]!.referenceScope,"missing");
  assert.doesNotMatch(JSON.stringify(form.subjectiveTasks),/protects a logical qubit|alter symmetry/);
});

test("an incomplete set of arrow solutions cannot masquerade as a full reference", () => {
  const source = "## Test 1: Practice\n### Exercises\n1. Complete both.\n- First _____ $\\rightarrow$ **alpha**.\n- Second _____ $\\rightarrow$ Complete using **BETA**.\n";
  const form = parseTestbankMarkdown(source, { sourcePath: "testbank-example.md" }).forms[0]!;
  const [result] = evaluateMockSubjective(form, {});
  assert.equal(result!.referenceScope, "missing");
  assert.deepEqual(result!.keypoints, []);
});

test("keyword transformation binds its explicit completed sentence without treating the keyword instruction as an answer", () => {
  const source = "## Test 1: Practice\n### Exercises\n1. Grammar Inversion: *Shoppers rarely scrutinize the checkbox.*\n   $\\rightarrow$ Complete using **RARELY**: *Rarely do shoppers scrutinize the checkbox.*\n";
  const form = parseTestbankMarkdown(source, { sourcePath: "testbank-example.md" }).forms[0]!;
  const [result] = evaluateMockSubjective(form, {});
  assert.equal(result!.referenceScope, "task-solution");
  assert.deepEqual(result!.keypoints.map(point => point.text), ["Rarely do shoppers scrutinize the checkbox"]);
  assert.doesNotMatch(JSON.stringify(form.subjectiveTasks), /Rarely do shoppers/);
});

test("a unique numbered key binds a transformation without borrowing other answer entries", () => {
  const source = "## Test 1: Practice\n### Exercises\n1. Choose the answer.\nA. first\nB. second\n2. Rewrite with COVARIANTLY.\n### Answer Key & Explanation\n- **Q1:** **B**. The second option.\n- **Q2:** `rotate covariantly with / transform covariantly with respect to` (explanation).\n";
  const form = parseTestbankMarkdown(source, { sourcePath: "testbank-example.md" }).forms[0]!;
  const [result] = evaluateMockSubjective(form, {});
  assert.equal(result!.referenceScope, "task-solution");
  assert.deepEqual(result!.keypoints.map(point => point.text), ["rotate covariantly with / transform covariantly with respect to"]);
  assert.equal(evaluateMockSubjective(form, { [form.subjectiveTasks[0]!.id]: "rotate covariantly with" })[0]!.keypoints[0]!.matched, true);
  assert.equal(evaluateMockSubjective(form, { [form.subjectiveTasks[0]!.id]: "transform covariantly with respect to" })[0]!.keypoints[0]!.matched, true);
  assert.doesNotMatch(JSON.stringify(form.subjectiveTasks), /rotate covariantly/);
  const collision = { ...form, questions: [...form.questions, { ...form.questions[0]!, sourceNumber: "2" }] };
  assert.equal(evaluateMockSubjective(collision, {})[0]!.referenceScope, "missing");
});

test("bold inline answer-key headings bind source-backed transformation and prose", () => {
  const transform = "## Test 1: Practice\n### Exercises\n1. Choose.\nA. alpha\nB. beta\n2. Rewrite with OUTSTRIP.\n\n**Answer Key & Explanation:**\n- **Q1:** **B**.\n- **Q2:** `outstrip the rise in / outstrip any increase in` (explanation).\n";
  const form = parseTestbankMarkdown(transform, { sourcePath: "testbank-example.md" }).forms[0]!;
  const result = evaluateMockSubjective(form, {})[0]!;
  assert.equal(result.referenceScope, "task-solution");
  assert.deepEqual(result.keypoints.map(point => point.text), ["outstrip the rise in / outstrip any increase in"]);
  assert.doesNotMatch(JSON.stringify(form.subjectiveTasks), /outstrip the rise in/);

  const prose = "## Test 2: Practice\n### Exercises\n1. Explain why waves erode the coast.\n\n**Đáp án:** Reflection of waves accelerates erosion.\n";
  const form2 = parseTestbankMarkdown(prose, { sourcePath: "testbank-example.md" }).forms[0]!;
  const result2 = evaluateMockSubjective(form2, {})[0]!;
  assert.equal(result2.referenceScope, "task-solution");
  assert.ok(result2.keypoints.some(point => point.text.includes("Reflection of waves")));
  assert.doesNotMatch(JSON.stringify(form2.subjectiveTasks), /Reflection of waves/);
  const mismatched = {...form2, subjectiveTasks: [{...form2.subjectiveTasks[0]!, prompt: "Explain a different question."}]};
  assert.equal(evaluateMockSubjective(mismatched, {})[0]!.referenceScope, "missing");
});

test("numbered answer keys bind an explicitly labelled model and corrected Chinese sentence", () => {
  const source = `## Test 1: Practice
### Exercises
1. Choose.
A. First
B. Second
2. Analytical Writing Prompt: Explain renewable power.
**Answer Key & Explanation:**
- **Q1:** **B**. Second.
- **Q2:** *Model Response:* "Renewable power reduces emissions when it replaces fossil generation."
`;
  const form = parseTestbankMarkdown(source, { sourcePath: "testbank-example.md" }).forms[0]!;
  const result = evaluateMockSubjective(form, {})[0]!;
  assert.equal(result.referenceScope, "task-solution");
  assert.ok(result.keypoints.some(point => point.text.toLowerCase().includes("renewable power")));
  assert.doesNotMatch(JSON.stringify(form.subjectiveTasks), /reduces emissions/);
  const changed = {...form, subjectiveTasks: [{...form.subjectiveTasks[0]!, prompt: "A different prompt."}]};
  assert.equal(evaluateMockSubjective(changed, {})[0]!.referenceScope, "missing");
  const duplicate = {...form, solutionMarkdown: form.solutionMarkdown + '\n- **Q2:** *Model Response:* "A competing response."\n'};
  assert.equal(evaluateMockSubjective(duplicate, {})[0]!.referenceScope, "missing");
  const unlabelled = {...form, solutionMarkdown: form.solutionMarkdown.replace("*Model Response:*", "Comment:")};
  assert.equal(evaluateMockSubjective(unlabelled, {})[0]!.referenceScope, "missing");

  const chinese = `## Test 2: Practice
### Exercises
1. Choose.
A. First
B. Second
2. 语法病句修改：修改下列句子。
**参考答案与解析:**
- **Q1:** **B**。
- **Q2:** 病因是主语残缺。修改为：“由于采用了新架构，模拟精度明显提高。”（或去掉“由于”）。
`;
  const form2 = parseTestbankMarkdown(chinese, { sourcePath: "testbank-example.md" }).forms[0]!;
  const corrected = evaluateMockSubjective(form2, {})[0]!;
  assert.equal(corrected.referenceScope, "task-solution");
  assert.deepEqual(corrected.keypoints.map(point => point.text), ["由于采用了新架构，模拟精度明显提高。"]);
  assert.doesNotMatch(JSON.stringify(form2.subjectiveTasks), /模拟精度明显提高/);
});

test("numbered translation key binds each explicitly quoted alternative group", () => {
  const source = `## Test 1: Practice
### Exercises
1. Choose.
A. First
B. Second
2. Translate the two technical terms into Vietnamese.
**参考答案与解析:**
- **Q1:** **B**.
- **Q2:** *Đáp án:* "Nhiệt tôi / Tôi nhiệt" (Thermal Quench) và "Dập tắt dòng điện / Tôi dòng" (Current Quench).
`;
  const form = parseTestbankMarkdown(source, {sourcePath:"testbank-example.md"}).forms[0]!;
  const task = form.subjectiveTasks[0]!;
  const feedback = evaluateMockSubjective(form, {[task.id]:"Tôi nhiệt và Dập tắt dòng điện"})[0]!;
  assert.equal(feedback.referenceScope,"task-solution");
  assert.deepEqual(feedback.keypoints.map(point=>point.text),["Nhiệt tôi / Tôi nhiệt","Dập tắt dòng điện / Tôi dòng"]);
  assert.ok(feedback.keypoints.every(point=>point.matched));
  assert.doesNotMatch(JSON.stringify(form.subjectiveTasks), /Nhiệt tôi|Tôi dòng/);
  const unlabelled={...form,solutionMarkdown:form.solutionMarkdown.replace("*Đáp án:*","Comment:")};
  assert.equal(evaluateMockSubjective(unlabelled,{})[0]!.referenceScope,"missing");
  const extraQuote={...form,solutionMarkdown:form.solutionMarkdown.replace("(Current Quench).", "(Current Quench) and \"other\".")};
  assert.equal(evaluateMockSubjective(extraQuote,{})[0]!.referenceScope,"missing");
  const mismatch={...form,subjectiveTasks:[{...task,prompt:"Translate a different term."}]};
  assert.equal(evaluateMockSubjective(mismatch,{})[0]!.referenceScope,"missing");
});

test("numbered multiline sample response binds only its own essay", () => {
  const source = `## Test 1: Practice
### Exercises
1. Choose.
A. First
B. Second
2. Explain the ethical risks of editing.
**Answer Key & Explanation:**
- **Q1:** **B**.
- **Q2:** *Sample High-Scoring Response:*
  "Ethical risks of editing include inherited changes and unequal access."
`;
  const form=parseTestbankMarkdown(source,{sourcePath:"testbank-example.md"}).forms[0]!;
  const task=form.subjectiveTasks[0]!;
  const feedback=evaluateMockSubjective(form,{})[0]!;
  assert.equal(feedback.referenceScope,"task-solution");
  assert.ok(feedback.keypoints.some(point=>point.text.toLowerCase().includes("ethical risks")));
  assert.doesNotMatch(JSON.stringify(form.subjectiveTasks),/inherited changes/);
  const duplicate={...form,solutionMarkdown:form.solutionMarkdown+"\n- **Q2:** *Sample High-Scoring Response:*\nAnother response.\n"};
  assert.equal(evaluateMockSubjective(duplicate,{})[0]!.referenceScope,"missing");
  const mismatch={...form,subjectiveTasks:[{...task,prompt:"Explain a different subject."}]};
  assert.equal(evaluateMockSubjective(mismatch,{})[0]!.referenceScope,"missing");
});

test("Vietnamese essay prompt binds only its adjacent bullet model", () => {
  const source = `## Test 1: Practice
### PHẦN 2: VIẾT LUẬN HỌC THUẬT (ACADEMIC WRITING - BAND 5 BENCHMARK ESSAY)
- **Đề bài Viết luận:** Explain how rainfall affects the river.
- **Bài luận Mẫu Chuẩn mực (Benchmark Model Essay):**
Heavy rainfall raises the river level and can cause flooding.
### PHẦN 3: LISTENING
`;
  const form = parseTestbankMarkdown(source, { sourcePath: "testbank-example.md" }).forms[0]!;
  assert.equal(form.subjectiveTasks.length, 1);
  const task = form.subjectiveTasks[0]!;
  assert.equal(task.kind, "writing");
  assert.match(task.prompt, /Explain how rainfall affects the river/);
  assert.doesNotMatch(JSON.stringify(form.subjectiveTasks), /Heavy rainfall raises/);
  const result = evaluateMockSubjective(form, {})[0]!;
  assert.notEqual(result.referenceScope, "missing");
  assert.ok(result.keypoints.length > 0);
  const altered = {...form, subjectiveTasks: [{...task, prompt:"Explain a different topic."}]};
  assert.equal(evaluateMockSubjective(altered, {})[0]!.referenceScope, "missing");
  const duplicate = {...form, solutionMarkdown: form.solutionMarkdown.replace("### PHẦN 3", "- **Bài luận Mẫu Chuẩn mực (Benchmark Model Essay):**\nAnother model.\n### PHẦN 3")};
  assert.equal(evaluateMockSubjective(duplicate, {})[0]!.referenceScope, "missing");
  const mixedModels = {...form, solutionMarkdown: form.solutionMarkdown.replace("### PHẦN 3", "#### Model Essay\nAnother model.\n### PHẦN 3")};
  assert.equal(evaluateMockSubjective(mixedModels, {})[0]!.referenceScope, "missing");
  const earlierModel = {...form, subjectiveTasks:[{...task, sourceNumber:`task-${Number(task.sourceNumber!.slice(5)) + 2}`}], solutionMarkdown: form.solutionMarkdown.replace("- **Đề bài Viết luận:**", "- **Bài luận Mẫu Chuẩn mực (Benchmark Model Essay):**\nEarlier model.\n- **Đề bài Viết luận:**")};
  assert.equal(evaluateMockSubjective(earlierModel, {})[0]!.referenceScope, "missing");
});

test("a writing instruction and the following essay prompt stay one task", () => {
  const source = `## Test 1: Practice
### PHẦN 2: VIẾT LUẬN (WRITING)
Hướng Dẫn Thực Hiện: Write a complete essay with supporting evidence.
Đề Bài Viết Luận:
> Explain how two processes differ.
### PHẦN 3: LISTENING
`;
  const form = parseTestbankMarkdown(source, {sourcePath:"testbank-example.md"}).forms[0]!;
  assert.equal(form.subjectiveTasks.length, 1);
  assert.match(form.subjectiveTasks[0]!.prompt, /Hướng Dẫn Thực Hiện/);
  assert.match(form.subjectiveTasks[0]!.prompt, /Explain how two processes differ/);
});

test("a sole writing task binds its labelled answer-key model without borrowing another model", () => {
  const source = `## Test 1: Practice
### Part 1: Reading
1. Choose.
A. First
B. Second
### Part 3: Writing Task
*Write a short message to Sarah saying when you will arrive.*
### Answer Key & Explanations
- 1. **B**.
- **Model Writing (38 words):**
  *"Hi Sarah, I will arrive at the station at six."*
`;
  const form=parseTestbankMarkdown(source,{sourcePath:"testbank-example.md"}).forms[0]!;
  const task=form.subjectiveTasks.find(item=>item.kind==='writing')!;
  assert.ok(task);
  const result=evaluateMockSubjective(form,{}) .find(item=>item.taskId===task.id)!;
  assert.equal(result.referenceScope,"task-solution");
  assert.ok(result.keypoints.length>0);
  assert.doesNotMatch(JSON.stringify(form.subjectiveTasks), /at the station at six/);
  const duplicate={...form,solutionMarkdown:form.solutionMarkdown+"\n- **Model Writing (25 words):**\nAnother model.\n"};
  assert.equal(evaluateMockSubjective(duplicate,{}) .find(item=>item.taskId===task.id)!.referenceScope,"missing");
  const more={...form,subjectiveTasks:[...form.subjectiveTasks,{...task,id:"other",prompt:"Write a different message."}]};
  assert.equal(evaluateMockSubjective(more,{}) .find(item=>item.taskId===task.id)!.referenceScope,"missing");
  const oversized={...form,solutionMarkdown:form.solutionMarkdown.replace("Hi Sarah, I will arrive at the station at six.","x".repeat(2001))};
  assert.equal(evaluateMockSubjective(oversized,{}) .find(item=>item.taskId===task.id)!.referenceScope,"missing");
});

test("writing section with scoring rubric isolates rubric and binds benchmark model essay", () => {
  const source = `## Test 1: Practice
### Section 2: C2 Academic Writing Task (Extended Analytical Essay with Band 5 Rubric)
**Task Prompt:** Critically evaluate axion electrodynamics and topological insulators.
#### Band 5 Scoring Rubric & Quality Criteria
- **Epistemic Content & Argumentation (25%):** Demonstrates sophisticated mastery.
- **Lexical Precision (25%):** Deploys specialized discipline-specific terminology.
#### Benchmark Model Essay (Band 5 / Distinction Level)
The synthesis of topological band theory with axion electrodynamics represents an elegant paradigm.
### Section 3: Listening Comprehension
1. Question?
- A. First
- B. Second
`;
  const form = parseTestbankMarkdown(source, { sourcePath: "testbank-example.md" }).forms[0]!;
  const writingTasks = form.subjectiveTasks.filter(item => item.kind === "writing");
  assert.equal(writingTasks.length, 1);
  assert.match(writingTasks[0]!.prompt, /Critically evaluate axion electrodynamics/);
  assert.doesNotMatch(writingTasks[0]!.prompt, /Epistemic Content|Demonstrates sophisticated mastery/);
  assert.doesNotMatch(JSON.stringify(form.subjectiveTasks), /represents an elegant paradigm/);
  const result = evaluateMockSubjective(form, {}).find(item => item.taskId === writingTasks[0]!.id)!;
  assert.equal(result.referenceScope, "task-solution");
  assert.match(result.referenceText!, /represents an elegant paradigm/);
  assert.deepEqual(result.keypoints, []);
  const duplicate = { ...form, solutionMarkdown: form.solutionMarkdown + "\n#### Benchmark Model Essay (Band 5 / Distinction Level)\nDuplicate essay.\n" };
  assert.equal(evaluateMockSubjective(duplicate, {}).find(item => item.taskId === writingTasks[0]!.id)!.referenceScope, "missing");
});

test("examiner inquiry binds inline candidate defense with fail-closed privacy", () => {
  const source = `## Test 1: Practice
### Section 4: Oral Defense & Viva Voce Interview (Examiner & Candidate Dialog)
**Examiner Inquiry:** "Candidate, how do you explain the emergence of a zero-Hall plateau?"
**Candidate Defense:** "Distinguished examiner, the zero-Hall plateau arises because top and bottom surfaces cancel."
### Section 5: Answer Key
`;
  const form = parseTestbankMarkdown(source, { sourcePath: "testbank-example.md" }).forms[0]!;
  const speakingTasks = form.subjectiveTasks.filter(item => item.kind === "speaking");
  assert.equal(speakingTasks.length, 1);
  assert.match(speakingTasks[0]!.prompt, /how do you explain/);
  assert.doesNotMatch(JSON.stringify(form.subjectiveTasks), /Distinguished examiner/);
  const result = evaluateMockSubjective(form, {}).find(item => item.taskId === speakingTasks[0]!.id)!;
  assert.equal(result.referenceScope, "task-solution");
  assert.match(result.referenceText!, /Distinguished examiner/);
  assert.deepEqual(result.keypoints, []);
  const duplicate = { ...form, solutionMarkdown: form.solutionMarkdown + "\n**Candidate Defense:** \"Duplicate answer.\"\n" };
  assert.equal(evaluateMockSubjective(duplicate, {}).find(item => item.taskId === speakingTasks[0]!.id)!.referenceScope, "missing");
});

test("Vietnamese analytical problem in Part 3 binds Lời giải mẫu without keyword guessing", () => {
  const source = `## Test 1: Practice
### Phần 3: Phân Tích & Giải Mã Cơ Chế Chuyên Sâu
Thiết lập mô hình Hamiltonian cho chuỗi 1D Kitaev và phân tích sự đối lập giữa pha tầm thường và pha tô pô.
*Lời giải mẫu & Các luận điểm cốt lõi:*
- Mô hình chuỗi Kitaev 1D miêu tả các hạt fermion không spin nhảy nút và ghép cặp siêu dẫn sóng p.
- Hai toán tử ở hai đầu chuỗi tạo thành hai Mode Zero Majorana độc lập.
### Phần 4: Luận Đề Nghiên Cứu Chuyên Ngành
`;
  const form = parseTestbankMarkdown(source, { sourcePath: "testbank-example.md" }).forms[0]!;
  const analyticalTasks = form.subjectiveTasks.filter(item => item.kind === "writing");
  assert.equal(analyticalTasks.length, 1);
  assert.match(analyticalTasks[0]!.prompt, /chuỗi 1D Kitaev/);
  assert.doesNotMatch(JSON.stringify(form.subjectiveTasks), /Mode Zero Majorana/);
  const result = evaluateMockSubjective(form, {}).find(item => item.taskId === analyticalTasks[0]!.id)!;
  assert.equal(result.referenceScope, "task-solution");
  assert.match(result.referenceText!, /Mode Zero Majorana/);
  assert.deepEqual(result.keypoints, []);
  const duplicate = { ...form, solutionMarkdown: form.solutionMarkdown + "\n*Lời giải mẫu & Các luận điểm cốt lõi:*\n- Duplicate.\n" };
  assert.equal(evaluateMockSubjective(duplicate, {}).find(item => item.taskId === analyticalTasks[0]!.id)!.referenceScope, "missing");
});

test("multilingual benchmark model essay variants bind unique section essays", () => {
  const source = `## Test 1: Practice
### Section 2: C2 Academic Writing Task
**Writing Prompt:** Discuss topological superconductivity.
#### Benchmark Postdoctoral Model Essay (Grade 10/10 Standard)
This postdoctoral essay provides rigorous derivation of topological gap invariants.
### Section 3: Listening Comprehension
1. Item?
- A. opt 1
- B. opt 2
`;
  const form = parseTestbankMarkdown(source, { sourcePath: "testbank-example.md" }).forms[0]!;
  const task = form.subjectiveTasks.find(item => item.kind === "writing")!;
  assert.ok(task);
  assert.doesNotMatch(JSON.stringify(form.subjectiveTasks), /rigorous derivation/);
  const result = evaluateMockSubjective(form, {}).find(item => item.taskId === task.id)!;
  assert.equal(result.referenceScope, "task-solution");
  assert.match(result.referenceText!, /rigorous derivation/);
  assert.deepEqual(result.keypoints, []);
});

