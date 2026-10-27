import assert from "node:assert/strict";
import { test } from "node:test";
import { readFile, mkdtemp, mkdir, writeFile, rm } from "node:fs/promises";
import { resolve, join, sep } from "node:path";

const compiler = await import("../scripts/build-testbank-index.mjs");
const parse = (text: string, sourcePath = "testbank-fixture-20-tests.md") => {
  assert.equal(
    typeof compiler.parseTestbankMarkdown,
    "function",
    "Source-backed testbank compiler is missing",
  );
  return compiler.parseTestbankMarkdown!(text, { sourcePath });
};

test('the real English Test01 retains its standalone authored writing prompt as unassessed, separate from model solutions',async()=>{
 const source=await readFile(resolve('tests/fixtures/english-test01-writing.md'),'utf8');
 const form=parse(source,'testbank-english-proficiency-20-tests.md').forms[0]!;
 assert.equal(form.questions.length,8);
 assert.ok(form.subjectiveTasks.some(task=>task.kind==='writing'&&task.assessed===false&&task.prompt.includes('Write a short message (30–45 words) to Sarah')),'Authored standalone writing task must not disappear');
 assert.doesNotMatch(JSON.stringify(form.subjectiveTasks),/Model Writing|Western Bus Station at 6:30 AM/);
});

test('standalone multi-paragraph speaking instructions survive while model and solution text stays private',()=>{
 const form=parse('## Test 01: Oral practice\n### Part 1: Speaking\nDescribe your neighborhood.\nInclude two places and explain why you enjoy visiting them.\n### Model response\nPRIVATE ORAL MODEL\n### Answer Key\nPRIVATE RUBRIC\n').forms[0]!;
 assert.equal(form.subjectiveTasks.length,1);assert.equal(form.subjectiveTasks[0]!.kind,'speaking');assert.match(form.subjectiveTasks[0]!.prompt,/Describe your neighborhood[\s\S]*Include two places/);assert.doesNotMatch(JSON.stringify(form.subjectiveTasks),/PRIVATE/);
});

test('only a fully authored numbered100-item source enables30/40/30adaptive stages; source order is normalized without inventing items',()=>{
 const items=Array.from({length:100},(_,index)=>100-index).map(number=>`${number}. Authored item ${number}.\nA. first\nB. second\nC. third\nD. fourth\nKey: B | Source explanation ${number}.`).join('\n');
 const form=parse('# Adaptive source\n*(Các câu từ Q16 đến Q30 là outline cũ).*\n'+items,'testbank-adaptive-placement-suite-100q.md').forms[0]!;
 assert.equal(form.questions.length,100);assert.deepEqual(form.adaptive?.stages.map(stage=>stage.questionCount),[30,40,30]);
 assert.deepEqual(form.questions.map(question=>Number(question.sourceNumber)),Array.from({length:100},(_,index)=>index+1));
 assert.equal(form.status,'ready');assert.ok(form.questions.every(question=>question.rationale?.includes('Source explanation')));
});

test("Chinese decimal questions and bulleted English Items remain playable unassessed source tasks", () => {
  const chinese = parse(
    "## 第8套试卷：HSK 7–9\n### 第一部分：高级阅读\nA source passage containing sufficient context.\n**第 1.1 题（深层机理解析）：**\n解释这一机制。\n**第1.2题（对比分析）：**\n比较两种方法。\n### 第二部分：学术写作\n**写作任务（学术争鸣论文）：**\n撰写一篇学术论文。\n### 第五部分：标准答案与解析\n第1.1题：PRIVATE ANSWER\n",
  ).forms[0]!;
  assert.equal(chinese.subjectiveTasks.length, 3);
  assert.doesNotMatch(
    JSON.stringify(chinese.subjectiveTasks),
    /PRIVATE ANSWER/,
  );
  assert.equal(chinese.status, "ready");
  const english = parse(
    "## TEST 1: Surface Plasmons\n- **Stimulus Passage:**\nA source passage containing sufficient context.\n- **Item 1 (Derivation):** Explain the physical mechanism.\n- **Item 2 (Translation):**\nTranslate the following source sentence.\n- **Answer Key & Assessment Rubric:**\n- Item 1: PRIVATE ANSWER\n",
  ).forms[0]!;
  assert.equal(english.subjectiveTasks.length, 2);
  assert.match(english.subjectiveTasks[1]!.prompt, /Translate the following/);
  assert.doesNotMatch(
    JSON.stringify(english.subjectiveTasks),
    /PRIVATE ANSWER/,
  );
});

test("source annotations identifying a wrong Chinese option never enter the public answer choices", () => {
  const form = parse(
    "## Test 13: HSK6\n1. 指出病句。\n- [A] 第一句。\n- [B] 第二句。*(Lỗi sai logic phủ định kép)*\n- [C] 第三句。\n- [D] 第四句。\n*Phân tích sư phạm:*\nCâu [B] chứa lỗi phủ định kép.\n",
  ).forms[0]!;
  assert.doesNotMatch(
    JSON.stringify([...form.questions, ...form.subjectiveTasks]),
    /Lỗi sai|Phân tích|chứa lỗi/,
  );
  assert.match(form.solutionMarkdown, /Lỗi sai/);
});

test("testbank compiler keeps source passage/options but removes inline solution annotations from the question snapshot", () => {
  const result = parse(
    `# Fixture\n[PROVENANCE: AI-SYNTHESIZED]\n## Exam 01: Cambridge C2 practice\n**Time Allocated:** 35 Minutes\n### Section 1: Reading\nThe library opens at noon on Sunday.\n1. When does the library open?\n- A. At dawn\n- B. At noon (ĐÚNG)\n- C. At midnight\n- D. On Monday\n### Section 2: Writing\n**Writing Task Prompt:** Describe a library.\n#### Benchmark Model Essay\nPRIVATE MODEL RESPONSE\n### Section 5: Answer Key & Rationales\n1. **B** (The passage explicitly says noon.)\n`,
  );
  assert.equal(result.forms.length, 1);
  const form = result.forms[0]!;
  assert.equal(form.questions.length, 1);
  assert.equal(form.questions[0]!.prompt, "When does the library open?");
  assert.deepEqual(form.questions[0]!.options, [
    { id: "A", text: "At dawn" },
    { id: "B", text: "At noon" },
    { id: "C", text: "At midnight" },
    { id: "D", text: "On Monday" },
  ]);
  assert.equal(form.questions[0]!.correctOption, "B");
  assert.match(form.questions[0]!.rationale!, /explicitly says noon/);
  assert.match(form.passages[0]!.text, /library opens at noon/);
  assert.doesNotMatch(
    JSON.stringify(form.passages),
    /PRIVATE MODEL|ĐÚNG|Answer Key/,
  );
  assert.equal(form.durationSeconds, 2100);
  assert.equal(form.provenance.kind, "AI-SYNTHESIZED");
});

test("testbank compiler splits primary exam headings without treating translated subheadings as extra exams", () => {
  const result = parse(
    `## Standardized Exam 01: First\n### 标化考试 01: 第一\n### Bài Thi Chuẩn Hóa 01: Thứ nhất\n1. Pick one.\nA) first\nB) second\nC) third\nD) fourth\n*(Correct Answer: A)*\n## Standardized Exam 02: Second\n1. Pick two.\nA) first\nB) second\nC) third\nD) fourth\n*(Correct Answer: B)*\n`,
  );
  assert.equal(result.forms.length, 2);
  assert.equal(result.forms[0]!.questions[0]!.correctOption, "A");
  assert.equal(result.forms[1]!.questions[0]!.correctOption, "B");
});

test("testbank compiler supports decimal question labels and explicit per-item rationales", () => {
  const result = parse(
    `## EXAMINATION 1: C2\n### SECTION 1: READING\nA fixed source passage.\n**Question 1.1:** Pick the second term.\nA) alpha\nB) beta\nC) gamma\nD) delta\n### SECTION 5: ANALYTICAL ANSWER KEY\n- **1.1: B** — The second term is beta, as requested.\n`,
  );
  assert.equal(result.forms[0]!.questions.length, 1);
  assert.equal(result.forms[0]!.questions[0]!.correctOption, "B");
  assert.match(
    result.forms[0]!.questions[0]!.rationale!,
    /second term is beta/,
  );
});

test("testbank compiler never manufactures missing adaptive questions or keys for an outline", async () => {
  const source = await readFile(
    "tests/fixtures/adaptive-original-35.md",
    "utf8",
  );
  const result = parse(source, "testbank-adaptive-placement-suite-100q.md");
  assert.equal(result.forms.length, 1);
  assert.equal(result.forms[0]!.questions.length, 35);
  assert.equal(result.forms[0]!.declaredQuestionCount, 100);
  assert.equal(result.forms[0]!.status, "partial");
  assert.ok(
    result.forms[0]!.issues.some(
      (issue: { code: string }) => issue.code === "SOURCE_OUTLINE_INCOMPLETE",
    ),
  );
  const outline = parse(
    "## Exam 01: Draft\n- **Tasks:** 4 Multiple choice questions\n- **Answer Key:** Full legal reasoning provided.",
  );
  assert.equal(outline.forms[0]!.questions.length, 0);
  assert.equal(outline.forms[0]!.status, "unavailable");
});

test("testbank compiler preserves three original options and quarantines conflicting keys", () => {
  const result = parse(
    `## Test 01: Grammar\n1. She _____ (A. has / B. have / C. having) two dogs.\n- *Key:* **A** | Third-person singular requires has.\n2. Pick another.\nA. one\nB. two\nC. three\nD. four\n*(Correct Answer: B)*\n### Answer Key\n2. **C** (Conflicting source key.)\n`,
  );
  assert.equal(result.forms[0]!.questions[0]!.options.length, 3);
  assert.equal(result.forms[0]!.questions[0]!.correctOption, "A");
  assert.ok(
    result.forms[0]!.issues.some(
      (issue: { code: string }) => issue.code === "CONFLICTING_KEY",
    ),
  );
  assert.equal(
    result.forms[0]!.questions.length,
    1,
    "Ambiguous item must not be auto-graded",
  );
});

test("testbank form ID stays stable while immutable revision changes with source content", () => {
  const source =
    "## Exam 01: Stable\n1. Pick.\nA. one\nB. two\nC. three\nD. four\n*(Correct Answer: B)*\n";
  const first = parse(source).forms[0]!,
    repeat = parse(source).forms[0]!,
    changed = parse(source.replace("Pick.", "Pick the second.")).forms[0]!;
  assert.equal(first.id, repeat.id);
  assert.equal(first.revision, repeat.revision);
  assert.equal(first.id, changed.id);
  assert.notEqual(first.revision, changed.revision);
});

test("testbank compiler recognizes numbered source paper/module and Vietnamese suite boundaries", () => {
  for (const header of [
    "BỘ ĐỀ THI SỐ 01: Andreev",
    "Standardized Trilingual Examination 01 / 20",
    "Examination Module 01: Physics",
    "CAMBRIDGE ENGLISH C2 PROFICIENCY (CPE) STANDARDIZED EXAMINATION 01",
    "汉语水平考试（HSK 7–9 等级）学术全真模拟考试卷 08",
    "KỲ THI ĐÁNH GIÁ NĂNG LỰC NGOẠI NGỮ QUỐC GIA (VSTEP BẬC 6) CHUẨN HÓA 15",
  ]) {
    const result = parse(
      `## ${header}\n1. Pick.\nA. one\nB. two\nC. three\nD. four\n*(Correct Answer: B)*\n`,
    );
    assert.equal(result.forms.length, 1, header);
    assert.equal(result.forms[0]!.questions.length, 1, header);
  }
});

test("testbank compiler attaches the actual multi-paragraph correct/distractor analysis to its source question", () => {
  const result = parse(
    "## Examination Paper 01: C2\n### Section 1: Reading\n**Question 1:** Pick beta.\nA) alpha\nB) beta\nC) gamma\nD) delta\n### Section 5: Analytical Answer Key\n**Question 1: Correct Answer: B**\n- **Option B (Correct):** Beta is the requested word.\n  *Deep Justification:* The instruction explicitly requests beta.\n- **Option A (Incorrect Distractor):** Alpha names a different letter.\n",
  );
  assert.equal(result.forms[0]!.questions.length, 1);
  assert.equal(result.forms[0]!.questions[0]!.correctOption, "B");
  assert.match(
    result.forms[0]!.questions[0]!.rationale!,
    /Alpha names a different letter/,
  );
  assert.match(
    result.forms[0]!.questions[0]!.rationale!,
    /instruction explicitly requests beta/,
  );
});

test("testbank compiler normalizes explicitly listed word options without leaking the inline correct word", () => {
  const result = parse(
    "## Test 01: Lexis\n6. Lexis: Their persistence yielded _____ breakthroughs. (Options: momentous, ephemeral, peripheral, spurious - Correct: momentous).\n",
  );
  const question = result.forms[0]!.questions[0]!;
  assert.equal(question.options.length, 4);
  assert.equal(question.correctOption, "A");
  assert.doesNotMatch(question.prompt, /momentous|Correct:/);
});

test("testbank build leaves source bytes intact and keeps all question keys out of its discovery index", async (t) => {
  const parent = resolve(".data"),
    scratch = await mkdtemp(join(parent, "testbank-compiler-"));
  assert.ok(scratch.startsWith(parent + sep));
  t.after(() => rm(scratch, { recursive: true, force: true }));
  const sourceRoot = join(scratch, "source"),
    outputRoot = join(scratch, "compiled");
  await mkdir(sourceRoot);
  const source =
    "## Exam 01: Original\n1. Pick beta.\nA. alpha\nB. beta\nC. gamma\nD. delta\n*(Correct Answer: B)*\n";
  const path = join(sourceRoot, "testbank-fixture.md");
  await writeFile(path, source);
  await writeFile(join(sourceRoot, "unrelated.md"), "# Ignore");
  const result = await compiler.buildTestbankIndex({ sourceRoot, outputRoot });
  assert.equal(result.sources, 1);
  assert.equal(result.playable, 1);
  assert.equal(await readFile(path, "utf8"), source);
  const index = JSON.parse(
    await readFile(join(outputRoot, "index.json"), "utf8"),
  );
  assert.equal(index.forms[0]!.questionCount, 1);
  assert.equal("questions" in index.forms[0]!, false);
  assert.equal("solutionMarkdown" in index.forms[0]!, false);
  const privateForm = JSON.parse(
    await readFile(
      join(
        outputRoot,
        "forms",
        `${index.forms[0]!.id}.${index.forms[0]!.revision}.json`,
      ),
      "utf8",
    ),
  );
  assert.equal(privateForm.questions[0]!.correctOption, "B");
  await assert.rejects(
    compiler.buildTestbankIndex({
      sourceRoot,
      outputRoot: join(sourceRoot, "forbidden"),
    }),
    /outside read-only sources/,
  );
});

test("testbank compiler recognizes bold solution labels and keeps bracketed choices clean", () => {
  const result = parse(
    "## Exam 01: Source\n1. Select beta.\n- [A] alpha\n- [B] beta\n- [C] gamma\n- [D] delta\n**Answer Key & Explanation:**\n- **Q1:** **B**. Beta is explicitly requested.\n",
  );
  assert.equal(result.forms[0]!.questions.length, 1);
  assert.equal(result.forms[0]!.questions[0]!.correctOption, "B");
  assert.match(
    result.forms[0]!.questions[0]!.rationale!,
    /explicitly requested/,
  );
  assert.doesNotMatch(
    result.forms[0]!.questions[0]!.options[3]!.text,
    /Key|requested/,
  );
});

test("testbank compiler strips Answer/Rationale annotations without treating them as an option continuation", () => {
  const result = parse(
    "## Exam 01: Source\n1. Select beta.\nA) alpha\nB) beta\nC) gamma\nD) delta\n*Answer:* B. *Rationale:* The instruction asks for beta.\n",
  );
  assert.equal(result.forms[0]!.questions[0]!.correctOption, "B");
  assert.equal(result.forms[0]!.questions[0]!.options[3]!.text, "delta");
  assert.match(
    result.forms[0]!.questions[0]!.rationale!,
    /instruction asks for beta/,
  );
});

test("testbank compiler preserves authored open questions as explicitly unassessed tasks instead of inventing MCQ keys", () => {
  const result = parse(
    "## Examination 1: C2\n### SECTION 1: READING\nA precise source passage.\n**Question 1.1 (Analytical Inference):**\nExplain the causal mechanism in your own words.\n### SECTION 5: ANALYTICAL ANSWER KEY\n**Rationale 1.1:** An expert-authored source explanation.\n",
  );
  const form = result.forms[0]!;
  assert.equal(form.questions.length, 0);
  assert.equal(form.subjectiveTasks.length, 1);
  assert.match(form.subjectiveTasks[0]!.prompt, /Explain the causal mechanism/);
  assert.equal(form.subjectiveTasks[0]!.assessed, false);
  assert.equal(form.status, "ready");
});

test("testbank compiler recognizes Standardized Assessment Test boundaries and Chinese authored tasks", () => {
  const result = parse(
    "# Standardized Assessment Test 01: Example\n### SECTION 1: 阅读\n**Question 1:** 请解释作者提出的核心观点及其理由。\n# Standardized Assessment Test 02: Next\n1. Select.\nA. one\nB. two\nC. three\nD. four\n*(Correct Answer: B)*\n",
  );
  assert.equal(result.forms.length, 2);
  assert.equal(result.forms[0]!.language, "zh");
  assert.equal(result.forms[0]!.subjectiveTasks.length, 1);
});

test("testbank compiler includes Chinese and Vietnamese paper headings alongside English papers", () => {
  const result = parse(
    "## EXAMINATION 7: English\n1. Explain this.\n## 试卷 8：新汉语水平考试（HSK 3.0）\n1. 解释这个观点。\n## 汉语水平考试 (HSK 7–9 级) 高等学术全真模拟试卷 09\n1. 解释这个观点。\n## BỘ ĐỀ THI ĐÁNH GIÁ NĂNG LỰC NGOẠI NGỮ TIẾNG VIỆT (VSTEP BẬC 6) CHUẨN HÓA 15\n1. Giải thích quan điểm.\n",
  );
  assert.equal(result.forms.length, 4);
});

test("testbank compiler accepts explicit bracketed Correct Answer and following Correct Option keys with their distractor notes", () => {
  for (const key of [
    "**Question 1**: Correct Answer **[B]**\n- Analysis: The requested word is beta.",
    "**Question 1 Analytical Breakdown:**\n- **Correct Option [B]:** beta\n- **Distractor A Analysis:** alpha is not beta.",
  ]) {
    const result = parse(
      "## Exam 01: C2\n1. Select beta.\nA. alpha\nB. beta\nC. gamma\nD. delta\n### Section 5: Answer Key\n" +
        key,
    );
    assert.equal(result.forms[0]!.questions.length, 1);
    assert.equal(result.forms[0]!.questions[0]!.correctOption, "B");
    assert.match(result.forms[0]!.questions[0]!.rationale!, /beta/);
  }
});

test("testbank compiler treats a single inline Vietnamese answer as a question key rather than an empty solution heading", () => {
  const result = parse(
    "## Test 01: VSTEP6\n1. Chọn từ thứ hai.\nA. một\nB. hai\nC. ba\nD. bốn\n**Đáp án:** **B**. Câu hỏi yêu cầu chọn từ thứ hai.\n",
  );
  assert.equal(result.forms[0]!.questions.length, 1);
  assert.equal(result.forms[0]!.questions[0]!.correctOption, "B");
});

test("testbank compiler retains a genuine authored MCQ without a source key as explicitly unassessed practice", () => {
  const result = parse(
    "## Test 01: HSK6\n1. 哪一个词是第二个？\nA. 第一个\nB. 第二个\nC. 第三个\nD. 第四个\n",
  );
  assert.equal(result.forms[0]!.questions.length, 0);
  assert.equal(result.forms[0]!.subjectiveTasks.length, 1);
  assert.equal(result.forms[0]!.subjectiveTasks[0]!.kind, "ungraded-choice");
  assert.equal(result.forms[0]!.subjectiveTasks[0]!.assessed, false);
  assert.equal(result.forms[0]!.status, "partial");
});

test("testbank compiler applies source range rationales to each keyed item without overriding an explicit exception", () => {
  const result = parse(
    "## Exam 01: C2\n1. Pick first.\nA. one\nB. two\nC. three\nD. four\n*(Correct Answer: A)*\n2. Pick second.\nA. one\nB. two\nC. three\nD. four\n*(Correct Answer: B)*\n### Answer Key\n- Q01: A | Q02: B\n- **Câu 01-02:** The source explains the two distinct answers and their distractors.\n",
  );
  assert.equal(result.forms[0]!.questions[0]!.correctOption, "A");
  assert.match(
    result.forms[0]!.questions[0]!.rationale!,
    /two distinct answers/,
  );
  assert.match(result.forms[0]!.questions[1]!.rationale!, /distractors/);
});

test("testbank compiler recognizes numbered Chinese sets and standardized Vietnamese suite titles", () => {
  const source =
    "## EXAMINATION 7: English\n1. Explain.\n## 第8套试卷：HSK 7–9级\n1. 解释核心观点。\n## 汉语水平考试高等学术考试 (HSK 7–9 级学术规范) 第 08 套\n1. 解释核心观点。\n## ĐÁNH GIÁ NĂNG LỰC NGOẠI NGỮ QUỐC GIA (VSTEP BẬC 6) CHUẨN HÓA 15\n1. Giải thích quan điểm.\n## KỲ THI ĐÁNH GIÁ NĂNG LỰC NGOẠI NGỮ VSTEP BẬC 6 (C2 CHUẨN QUỐC GIA) ĐỀ SỐ 16\n1. Giải thích quan điểm.\n";
  assert.equal(parse(source).forms.length, 5);
});

test("testbank compiler never mistakes the first Latin letter of Vietnamese prose for an answer key", () => {
  const form = parse(
    "## Exam 01: VSTEP\n1. Chọn một cơ chế.\nA. alpha\nB. beta\nC. gamma\nD. delta\n### Answer Key\n1. Cơ chế cần được phân tích bằng chuyên môn, nguồn không chỉ định chữ cái đáp án.\n",
  ).forms[0]!;
  assert.equal(form.questions.length, 0);
  assert.equal(form.subjectiveTasks[0]!.assessed, false);
});

test("testbank compiler withholds arrow-marked letter and free-text model answers from all issued questions", () => {
  const form = parse(
    "## Test 01: Language\n1. Chọn từ thứ hai.\nA. một\nB. hai\nC. ba\nD. bốn\n$\\rightarrow$ **Đáp án:** B (Từ thứ hai).\n2. 王明住在哪里？ $\\rightarrow$ 河内。\n3. Xếp từ thành câu:\n*我 / 是 / 老师*\n$\\rightarrow$ **Đáp án:** 我是老师。\n",
  ).forms[0]!;
  assert.equal(form.questions.length, 1);
  assert.equal(form.questions[0]!.correctOption, "B");
  assert.equal(form.subjectiveTasks.length, 2);
  assert.doesNotMatch(
    JSON.stringify([
      ...form.questions.map(
        ({ correctOption, rationale, ...question }) => question,
      ),
      ...form.subjectiveTasks,
    ]),
    /Đáp án|我是老师|河内|\\rightarrow/,
  );
});

test("testbank compiler recognizes source paper-number prefixes and full Vietnamese test-number suffixes", () => {
  const source =
    "## EXAMINATION 7: C2\n1. Explain.\n## 试卷编号 08 (汉语水平考试 HSK 7-9 级)\n1. 解释核心观点。\n## KỲ THI CHUẨN HÓA TIẾNG VIỆT HỌC THUẬT VSTEP BẬC 6 - ĐỀ THI SỐ 15\n1. Giải thích quan điểm.\n";
  assert.equal(parse(source).forms.length, 3);
});
