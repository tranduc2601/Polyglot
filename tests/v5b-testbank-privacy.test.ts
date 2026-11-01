import assert from "node:assert/strict";
import { test } from "node:test";
import { parseTestbankMarkdown } from "../scripts/build-testbank-index.mjs";
import { withoutInlineAnswer } from "../packages/contracts/testbank-privacy.mjs";

test('additional explicit viva model headings do not expose answer text', () => {
  for (const heading of ['Candidate Exemplary Response', 'Model Candidate Viva Defense (Exemplary Academic Performance)', '考生模范答辩陈述 (Exemplary Defense Response)']) {
    const source = `## Test 1: Practice\n### Section 4: Oral Viva Voce\n#### Examiner Question 1\n"Explain the first concept."\n#### ${heading}\nPRIVATE SOURCE MODEL ANSWER\n### Section 5: Answer Key\n`;
    const form = parseTestbankMarkdown(source,{sourcePath:'testbank-fixture.md'}).forms[0]!;
    assert.match(JSON.stringify(form.subjectiveTasks),/first concept/);
    assert.doesNotMatch(JSON.stringify(form.subjectiveTasks),/PRIVATE SOURCE MODEL ANSWER/);
    assert.doesNotMatch(JSON.stringify(form.passages),/PRIVATE SOURCE MODEL ANSWER/);
  }
});

test("C2 academic model defense is excluded from fresh and pinned prompts", () => {
  const source = '## Test 1: Practice\n### Section 4: Oral Defense & Viva Voce Interview\n**Lead Examiner Inquiry:**\n*"Defend the thesis."*\n\n**Candidate C2 Academic Model Defense:**\nPRIVATE ACADEMIC MODEL ANSWER.\nMore private text.\n### Section 5: Answer Key\n';
  const form = parseTestbankMarkdown(source, {sourcePath:'testbank-fixture.md'}).forms[0]!;
  assert.match(JSON.stringify(form.subjectiveTasks), /Defend the thesis/);
  assert.doesNotMatch(JSON.stringify(form.subjectiveTasks), /PRIVATE ACADEMIC MODEL|More private text/);
  assert.match(form.solutionMarkdown, /PRIVATE ACADEMIC MODEL/);
  assert.equal(withoutInlineAnswer('Lead Examiner Inquiry:\nDefend the thesis.\nCandidate C2 Academic Model Defense:\nPRIVATE ACADEMIC MODEL ANSWER.'), 'Lead Examiner Inquiry:\nDefend the thesis.');
});

test("exemplary candidate defense headings never become public prompts", () => {
  const source = '## Test 1: Practice\n### SECTION 4: C2 ORAL VIVA VOCE DEFENSE\n#### Viva Voce Question 1\n"Candidate, explain the first concept."\n#### Exemplary Candidate Defense Response\n"PRIVATE FIRST MODEL."\n#### Viva Voce Question 2\n"Candidate, explain the second concept."\n#### Exemplary Candidate Defense Response\n"PRIVATE SECOND MODEL."\n### Section 5: Answer Key\n';
  const form = parseTestbankMarkdown(source, {sourcePath:"testbank-fixture.md"}).forms[0]!;
  assert.match(JSON.stringify(form.subjectiveTasks), /first concept/);
  assert.match(JSON.stringify(form.subjectiveTasks), /second concept/);
  assert.doesNotMatch(JSON.stringify(form.subjectiveTasks), /PRIVATE FIRST MODEL|PRIVATE SECOND MODEL/);
  assert.match(form.solutionMarkdown, /PRIVATE FIRST MODEL/);
});

test("inline authored answer stays in private source and out of the task prompt", () => {
  const form = parseTestbankMarkdown(
    "## Test 10: Reading\n### Exercises\n1. **Reading**: Read the passage.\n   *Question*: What happened?\n   *Answer*: The lantern fell.\nThe lamp broke.\n2. **Writing**: Describe the event.\n",
    { sourcePath: "testbank-fixture.md" },
  ).forms[0]!;
  assert.match(form.subjectiveTasks[0]!.prompt, /What happened/);
  assert.doesNotMatch(JSON.stringify(form.subjectiveTasks), /The lantern fell|The lamp broke/);
  assert.match(form.subjectiveTasks[1]!.prompt, /Describe the event/);
  assert.match(form.solutionMarkdown, /The lantern fell/);
});

test("candidate model defense remains private and does not collide with numbered exam keys", () => {
  const source = "## Test 1: Practice\n### Section 1: Reading\n1. What is correct?\n- [A] source truth\n- [B] distractor\n### Section 4: Oral Viva Voce\n**Writing Task Prompt:** Explain the topic.\n#### Candidate Model Defense Response\nPRIVATE MODEL PARAGRAPH\n1. PRIVATE NUMBERED MODEL\n### Section 5: Analytical Answer Key\n**Question 01 Analysis:**\n- **Correct Answer:** [A]\n";
  const form = parseTestbankMarkdown(source, { sourcePath: "testbank-fixture.md" }).forms[0]!;
  assert.equal(form.questions.length, 1);
  assert.equal(form.questions[0]!.correctOption, "A");
  assert.doesNotMatch(JSON.stringify(form.subjectiveTasks), /PRIVATE MODEL/);
  assert.match(form.solutionMarkdown, /PRIVATE MODEL PARAGRAPH/);
});

test("identical reading and listening questions can share an explicitly shared answer key", () => {
  const source = "## Test 1: Practice\n### Section 1: Reading\n**Question 01:** Which option matches the passage?\n- [A] alpha\n- [B] beta\n### Section 3: Listening\n**Listening Question 01:** Which option matches the passage?\n- [A] alpha\n- [B] beta\n### Section 5: Analytical Answer Key\n#### Full Analytical Explanations for Section 1 & Section 3 MCQs\n**Question 01 Analysis:**\n- **Correct Answer:** [A]\n";
  const form = parseTestbankMarkdown(source, { sourcePath: "testbank-fixture.md" }).forms[0]!;
  assert.equal(form.questions.length, 2);
  assert.ok(form.questions.every(question => question.correctOption === "A"));
  assert.equal(form.questions.filter(question => question.skill === "text-script").length, 1);
  assert.equal(new Set(form.questions.map(question => question.id)).size, 2);
  const mismatch = parseTestbankMarkdown(source.replace("**Listening Question 01:** Which option matches the passage?", "**Listening Question 01:** Which option matches the recording?"), { sourcePath: "testbank-fixture.md" }).forms[0]!;
  assert.equal(mismatch.questions.length, 0, "Different questions cannot borrow a shared numbered answer");
  const unlabeled = parseTestbankMarkdown(source.replace("Full Analytical Explanations for Section 1 & Section 3 MCQs", "Full Analytical Explanations"), { sourcePath: "testbank-fixture.md" }).forms[0]!;
  assert.equal(unlabeled.questions.length, 0, "Repeated numbers need an explicit shared-key section");
});

test("reading and listening keys stay scoped when question numbers repeat", () => {
  const source = "## Test 1: Practice\n### Section 1: Reading\n**Question 1:** Select the reading answer.\n- A) alpha\n- B) beta\n### Section 3: Listening\n1. Select the listening answer.\n- A) gamma\n- B) delta\n### Section 5: Analytical Answer Key\n#### Comprehensive Reading Comprehension Key & Distractor Rationale\n**Question 1: Correct Answer: A**\n#### Comprehensive Listening Comprehension Key & Distractor Analysis\n- **Question 1: Correct Answer: Option B**\n";
  const form = parseTestbankMarkdown(source, { sourcePath: "testbank-fixture.md" }).forms[0]!;
  assert.equal(form.questions.length, 2);
  assert.equal(form.questions.find(question => question.skill === "reading")!.correctOption, "A");
  assert.equal(form.questions.find(question => question.skill === "text-script")!.correctOption, "B");
  const noListening = parseTestbankMarkdown(source.replace("#### Comprehensive Listening Comprehension Key & Distractor Analysis\n- **Question 1: Correct Answer: Option B**", ""), { sourcePath: "testbank-fixture.md" }).forms[0]!;
  assert.equal(noListening.questions.length, 1);
  assert.equal(noListening.questions[0]!.skill, "reading");
  assert.ok(noListening.subjectiveTasks.some(task => task.kind === "ungraded-choice"));
});

test("oral examiner questions remain separate from inline candidate defenses", () => {
  const source = "## Test 1: Practice\n### Section 4: Oral Examination & Viva Voce Candidate Defense\n**Examiner 1:** Explain the first idea.\n\n**Candidate Defense:** PRIVATE FIRST MODEL\nMore private explanation.\n\n**Examiner 2:** Explain the second idea.\n\n**Candidate Defense:** PRIVATE SECOND MODEL\n### Section 5: Answer Key\n";
  const form = parseTestbankMarkdown(source, { sourcePath: "testbank-fixture.md" }).forms[0]!;
  assert.equal(form.subjectiveTasks.length, 2);
  assert.ok(form.subjectiveTasks.every(task => task.kind === "speaking"));
  assert.match(form.subjectiveTasks[1]!.prompt, /second idea/);
  assert.doesNotMatch(JSON.stringify(form.subjectiveTasks), /PRIVATE FIRST|PRIVATE SECOND|More private/);
});

test("an oral section that labels a model answer never exposes the model as a task", () => {
  const source = "## Test 1: Practice\n#### PHẦN 4: VẤN ĐÁP HỌC THUẬT (ORAL VIVA VOCE DEFENSE & MODEL ANSWER)\n- **Câu hỏi Vấn đáp (Oral Defense Prompt):** Explain the topic.\n- **Câu trả lời Mẫu Chuẩn mực:** PRIVATE MODEL ANSWER\nMore private model text.\n";
  const form = parseTestbankMarkdown(source, {sourcePath:"testbank-fixture.md"}).forms[0]!;
  assert.doesNotMatch(JSON.stringify(form.subjectiveTasks), /PRIVATE MODEL ANSWER|More private model text/);
});

test("numbered defense questions stay distinct and their candidate model answers stay private", () => {
  const source = "## Test 1: Practice\n### Section 4: Oral Defense & Viva Voce Protocol\n**Defense Question 1**: Explain the first concept.\n**Candidate Model Answer 1**:\nPRIVATE FIRST ANSWER\n**Defense Question 2**: Explain the second concept.\n**Candidate Model Answer 2**:\nPRIVATE SECOND ANSWER\n### Section 5: Answer Key\n";
  const form = parseTestbankMarkdown(source, {sourcePath:"testbank-fixture.md"}).forms[0]!;
  assert.equal(form.subjectiveTasks.length, 2);
  assert.ok(form.subjectiveTasks.every(task => task.kind === "speaking"));
  assert.match(form.subjectiveTasks[0]!.prompt, /first concept/);
  assert.match(form.subjectiveTasks[1]!.prompt, /second concept/);
  assert.doesNotMatch(JSON.stringify(form.subjectiveTasks), /PRIVATE FIRST ANSWER|PRIVATE SECOND ANSWER/);
});

test("numbered examiner prompts exclude candidate responses in fresh and pinned tasks", () => {
  const source = "## Test 1: Practice\n### Section 4: Oral Viva Voce\n**Examiner Prompt 1: Explain the first idea.**\n*Candidate Response 1: PRIVATE FIRST ANSWER*\n**Examiner Prompt 2: Explain the second idea.**\n*Candidate Response 2: PRIVATE SECOND ANSWER*\n### Section 5: Answer Key\n";
  const form = parseTestbankMarkdown(source, {sourcePath:"testbank-fixture.md"}).forms[0]!;
  assert.equal(form.subjectiveTasks.length, 2);
  assert.match(form.subjectiveTasks[0]!.prompt, /first idea/);
  assert.match(form.subjectiveTasks[1]!.prompt, /second idea/);
  assert.doesNotMatch(JSON.stringify(form.subjectiveTasks), /PRIVATE FIRST|PRIVATE SECOND/);
  assert.equal(withoutInlineAnswer("Examiner Prompt 1: Explain.\n*Candidate Response 1: PRIVATE ANSWER*"), "Examiner Prompt 1: Explain.");
});

test("heading-level answer keys are bound to objective questions", () => {
  const source = `## Test 1: Practice
### Section 1: Reading
1. First question text?
- A. Option 1
- B. Option 2
### Section 5: Analytical Answer Key
### Câu Hỏi 01: Đáp Án Đúng Là **B**
- **Phân tích:** Giải thích chi tiết.
`;
  const form = parseTestbankMarkdown(source, { sourcePath: "testbank-fixture.md" }).forms[0]!;
  assert.equal(form.questions.length, 1);
  assert.equal(form.questions[0]!.correctOption, "B");
  assert.equal(form.subjectiveTasks.filter(t => t.kind === "ungraded-choice").length, 0);
});

test("inline prefix scoped keys bind unique reading and listening items with repeating numbers", () => {
  const source = `## Test 1: Practice
### Section 1: Reading
1. Reading question?
- A. opt 1
- B. opt 2
### Section 3: Listening
1. Listening question?
- A. opt 1
- B. opt 2
### Section 5: Analytical Answer Key
- **Reading Q01: Correct Answer [A]**
- **Listening Q01: Correct Answer [B]**
`;
  const form = parseTestbankMarkdown(source, { sourcePath: "testbank-fixture.md" }).forms[0]!;
  assert.equal(form.questions.length, 2);
  assert.equal(form.questions.find(q => q.skill === "reading")!.correctOption, "A");
  assert.equal(form.questions.find(q => q.skill === "text-script")!.correctOption, "B");
  assert.equal(form.subjectiveTasks.filter(t => t.kind === "ungraded-choice").length, 0);
});

test("multilingual scoped subheadings with numbered options bind reading and listening", () => {
  const source = `## Test 1: Practice
### Section 1: Reading
1. Reading question?
- A. opt 1
- B. opt 2
### Section 3: Listening
1. Listening question?
- A. opt 1
- B. opt 2
### Section 5: Answer Key
#### Reading Comprehension Detailed Explanations
1. **Correct Option: A** (Explanation text).
#### Listening Comprehension Detailed Explanations
1. **Correct Option: B** (Explanation text).
`;
  const form = parseTestbankMarkdown(source, { sourcePath: "testbank-fixture.md" }).forms[0]!;
  assert.equal(form.questions.length, 2);
  assert.equal(form.questions.find(q => q.skill === "reading")!.correctOption, "A");
  assert.equal(form.questions.find(q => q.skill === "text-script")!.correctOption, "B");
  assert.equal(form.subjectiveTasks.filter(t => t.kind === "ungraded-choice").length, 0);
});

test("bold pseudo-headings scope answer keys when numbers repeat across sections", () => {
  const source = `## Test 1: Practice
### Section 1: Reading
1. Reading question?
- A. opt 1
- B. opt 2
### Section 3: Listening
1. Listening question?
- A. opt 1
- B. opt 2
### Section 5: Answer Key
**Đáp án Chi tiết Phần 1 (Reading Comprehension Key):**
- **Câu 1: A (ĐÚNG)**. Detailed reading explanation.
**Đáp án & Phân tích Phương án Nhiễu Phần 3 (Listening Questions Key):**
- **Câu 1: B (ĐÚNG)**. Detailed listening explanation.
`;
  const form = parseTestbankMarkdown(source, { sourcePath: "testbank-fixture.md" }).forms[0]!;
  assert.equal(form.questions.length, 2);
  assert.equal(form.questions.find(q => q.skill === "reading")!.correctOption, "A");
  assert.equal(form.questions.find(q => q.skill === "text-script")!.correctOption, "B");
  assert.equal(form.subjectiveTasks.filter(t => t.kind === "ungraded-choice").length, 0);
});

test("analytical breakdown blocks bind multi-line question options to objective items", () => {
  const source = `## Test 1: Practice
### Section 1: Reading
1. Reading question?
- A. opt 1
- B. opt 2
### Section 5: Answer Key
**Question 1 Analytical Breakdown:**
- **Correct Option [A]:** Detailed analytical justification.
`;
  const form = parseTestbankMarkdown(source, { sourcePath: "testbank-fixture.md" }).forms[0]!;
  assert.equal(form.questions.length, 1);
  assert.equal(form.questions[0]!.correctOption, "A");
  assert.equal(form.subjectiveTasks.filter(t => t.kind === "ungraded-choice").length, 0);
});

test("unscoped colliding question numbers stay ungraded-choice without clear section attribution", () => {
  const source = `## Test 1: Practice
### Section 1: Reading
1. Reading question?
- A. opt 1
- B. opt 2
### Section 3: Listening
1. Listening question?
- A. opt 1
- B. opt 2
### Section 5: Answer Key
#### Ambiguous Combined Key
- **Question 1: A**
`;
  const form = parseTestbankMarkdown(source, { sourcePath: "testbank-fixture.md" }).forms[0]!;
  assert.equal(form.questions.length, 0);
  assert.equal(form.subjectiveTasks.filter(t => t.kind === "ungraded-choice").length, 2);
});

test("numbered keys with Correct Answer and Chinese punctuation bind correctly", () => {
  const source = `## Test 1: Practice
### Section 1: Reading
1. English reading item?
- A. opt 1
- B. opt 2
### Section 3: Listening
1. Chinese listening item?
- A. opt 1
- B. opt 2
### Section 5: Answer Key
#### Reading Key with In-Depth Rationale
1. **Correct Answer: A.** Full explanation text here.
#### 听力理解参考答案与详尽解析
1. **正确答案：B。** 深入解析说明。
`;
  const form = parseTestbankMarkdown(source, { sourcePath: "testbank-fixture.md" }).forms[0]!;
  assert.equal(form.questions.length, 2);
  assert.equal(form.questions.find(q => q.skill === "reading")!.correctOption, "A");
  assert.equal(form.questions.find(q => q.skill === "text-script")!.correctOption, "B");
  assert.equal(form.subjectiveTasks.filter(t => t.kind === "ungraded-choice").length, 0);
});

test("question analysis subheadings with section tag bind following answer lines", () => {
  const source = `## Test 1: Practice
### Section 1: Reading
**Question 01:** What is the reading question?
- [A] Option A
- [B] Option B
### Section 3: Listening
**Question 06:** What is the listening question?
- [A] Option A
- [B] Option B
### Section 5: Answer Key
#### Question 01 Analysis (Reading):
- **Correct Answer:** Option [A]
- **Distractor Analysis:** Explanation for A.
#### Question 06 Analysis (Listening):
- **Correct Answer:** Option [B]
- **Distractor Analysis:** Explanation for B.
`;
  const form = parseTestbankMarkdown(source, { sourcePath: "testbank-fixture.md" }).forms[0]!;
  assert.equal(form.questions.length, 2);
  assert.equal(form.questions.find(q => q.skill === "reading")!.correctOption, "A");
  assert.equal(form.questions.find(q => q.skill === "text-script")!.correctOption, "B");
  assert.equal(form.subjectiveTasks.filter(t => t.kind === "ungraded-choice").length, 0);
});

test("monograph exams with sequential answer headings bind via prompt content", () => {
  const source = `## Test 1: Standardized Exam
### Section 1: Reading Monograph
**Câu hỏi 01:** What historical breakthrough was made in rhombohedral pentalayer graphene?
- A. Option A
- B. Option B
### Section 3: Listening Script
**Câu hỏi 01:** What was the experimental frequency range observed in microwave cavity?
- A. Option A
- B. Option B
### Section 5: Đáp Án Phân Tích & Giải Mã Bẫy Đề Thi
### Câu Hỏi 01: Đáp Án Đúng Là **B**
- **Nội dung:** *What historical breakthrough was made in rhombohedral pentalayer graphene?*
- **Phân tích:** Giải thích chi tiết câu 1 reading.
### Câu Hỏi 02: Đáp Án Đúng Là **A**
- **Nội dung:** *What was the experimental frequency range observed in microwave cavity?*
- **Phân tích:** Giải thích chi tiết câu 1 listening.
`;
  const form = parseTestbankMarkdown(source, { sourcePath: "testbank-fixture.md" }).forms[0]!;
  assert.equal(form.questions.length, 2);
  assert.equal(form.questions.find(q => q.prompt.includes("rhombohedral"))!.correctOption, "B");
  assert.equal(form.questions.find(q => q.prompt.includes("microwave"))!.correctOption, "A");
  assert.equal(form.subjectiveTasks.filter(t => t.kind === "ungraded-choice").length, 0);
});


