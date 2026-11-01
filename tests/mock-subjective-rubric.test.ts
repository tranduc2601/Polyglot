import test from "node:test";
import assert from "node:assert/strict";
import type { CompiledTestbankForm } from "../apps/learning/testbank-store.js";

test("subjective rubric observes source length and keypoints without pretending to grade proficiency", async () => {
  let module: Record<string, any> = {};
  try { module = await import("../apps/learning/mock-subjective-rubric.js"); } catch {}
  assert.equal(typeof module.evaluateMockSubjective, "function", "The server needs a real rubric evaluator");
  const form = { language: "en", subjectiveTasks: [{ id: "essay", kind: "writing", prompt: "Explain quantum error correction in at least 8 words.", assessed: false }], solutionMarkdown: "## Writing model\nKey points: **quantum error correction**, **logical qubit**. Explain how redundancy protects information.", questions: [] } as unknown as CompiledTestbankForm;
  const result = module.evaluateMockSubjective(form, { essay: "Quantum error correction protects a logical qubit through redundant information." })[0];
  assert.equal(result.basis, "rubric-keypoint-match");
  assert.equal(result.rankingEligible, false);
  assert.equal(result.score, null);
  assert.equal(result.length.minimum, 8);
  assert.equal(result.length.meetsMinimum, true);
  assert.equal(result.criteria.length, 4);
  assert.deepEqual(result.criteria.map((criterion: { id: string }) => criterion.id), ["task-fulfillment", "lexical-precision", "grammatical-structure", "l1-interference"]);
  assert.ok(result.keypoints.some((point: { text: string; matched: boolean }) => point.text === "logical qubit" && point.matched));
  assert.equal(result.keypoints.length, 2, "Do not convert explanatory prose after a marked keypoint into a third required term");
  assert.equal(result.criteria[1].status, "observed");
  assert.equal(result.criteria[2].status, "self-check", "No detected error cannot prove grammatical correctness");
  assert.equal(result.criteria[3].status, "self-check", "No detected trap cannot prove absence of L1 interference");
  const weak = module.evaluateMockSubjective(form, { essay: "I are confused." })[0];
  assert.equal(weak.length.meetsMinimum, false);
  assert.equal(weak.criteria[2].status, "needs-review");
  assert.equal(weak.criteria[3].status, "needs-review");
  assert.ok(weak.criteria[2].evidence.some((value: string) => value.includes("I are")));
});

test("rubric scopes repeated question numbers to the task skill and leaves shared sections ambiguous", async () => {
  const {evaluateMockSubjective}=await import("../apps/learning/mock-subjective-rubric.js");
  const form={language:"en",questions:[],subjectiveTasks:[{id:"essay",kind:"writing",sourceNumber:"1",prompt:"Explain quantum correction.",assessed:false}],solutionMarkdown:"## Reading model answer\n1. **photosynthesis**\n## Writing model answer\n1. **quantum correction**\n## Speaking model answer\n1. **oral presentation**"} as unknown as CompiledTestbankForm;
  const [result]=evaluateMockSubjective(form,{essay:"quantum correction"});
  assert.deepEqual(result!.keypoints.map(x=>x.text),["quantum correction"]);
  assert.equal(result!.referenceScope,"task-solution");
  const unlabelled = {...form, solutionMarkdown: form.solutionMarkdown.replaceAll(" model answer", "")};
  assert.equal(evaluateMockSubjective(unlabelled,{})[0]!.referenceScope,"missing", "A numbered prompt is not proof of a model answer");
  const generic={...form,subjectiveTasks:[{...form.subjectiveTasks[0]!,kind:"written-response" as const,prompt:"What does the reading passage imply?"}]};
  assert.deepEqual(evaluateMockSubjective(generic,{essay:"photosynthesis"})[0]!.keypoints,[],"Generic responses cannot borrow a Writing section when numbering is ambiguous");
  const ambiguous={...form,subjectiveTasks:[{...form.subjectiveTasks[0]!,sourceNumber:undefined},{...form.subjectiveTasks[0]!,id:"essay2",sourceNumber:undefined}],solutionMarkdown:"## Writing\n**quantum correction** and **photosynthesis**"};
  for(const feedback of evaluateMockSubjective(ambiguous,{})){
    assert.deepEqual(feedback.keypoints,[],"Shared section terms cannot become task-specific requirements");
    assert.equal(feedback.referenceScope,"missing");
  }
});

test("rubric keeps source gaps unknown, excludes other tasks' answers and supports Chinese/Vietnamese length units", async () => {
  let module: Record<string, any> = {};
  try { module = await import("../apps/learning/mock-subjective-rubric.js"); } catch {}
  assert.equal(typeof module.evaluateMockSubjective, "function");
  const zh = { language: "zh", subjectiveTasks: [{ id: "zh", kind: "writing", prompt: "至少写8字，解释量子计算。", assessed: false }], solutionMarkdown: "核心概念：**量子计算**。", questions: [] } as unknown as CompiledTestbankForm;
  const result = module.evaluateMockSubjective(zh, { zh: "量子计算可以处理信息。" })[0];
  assert.equal(result.length.unit, "characters");
  assert.equal(result.length.minimum, 8);
  assert.equal(result.length.meetsMinimum, true);
  assert.ok(result.keypoints.some((point: { text: string; matched: boolean }) => point.text === "量子计算" && point.matched));
  const tasks = { language: "vi", subjectiveTasks: [{ id: "a", kind: "written-response", sourceNumber: "1", prompt: "Viết ít nhất 6 từ.", assessed: false }, { id: "b", kind: "speaking", sourceNumber: "2", prompt: "Trình bày ý kiến.", assessed: false }], solutionMarkdown: "1. **photon**\n2. **topological protection**", questions: [] } as unknown as CompiledTestbankForm;
  const [a, b] = module.evaluateMockSubjective(tasks, { a: "photon", b: "" });
  assert.equal(a.length.minimum, 6);
  assert.ok(!a.keypoints.some((point: { text: string }) => point.text.includes("topological")));
  assert.equal(b.length.minimum, null);
  assert.equal(b.acousticAssessment, false);
  assert.equal(b.criteria[2].status, "self-check");
  const missing = module.evaluateMockSubjective({ ...tasks, solutionMarkdown: "", subjectiveTasks: [tasks.subjectiveTasks[0]] }, { a: "Đây là cách diễn đạt khác hợp lệ." })[0];
  assert.deepEqual(missing.keypoints, []);
  assert.equal(missing.criteria[1].status, "self-check");
});

test("rubric recovers pinned model notes for positional writing and oral-viva tasks without borrowing other sections", async () => {
  const {evaluateMockSubjective}=await import("../apps/learning/mock-subjective-rubric.js");
  const solutionMarkdown="## Reading\n1. **photosynthesis**\n## Academic Writing\nExplain quantum error correction and logical qubits.\n### Model answer\nQuantum error correction protects logical qubits through redundancy.\n## Oral Viva Voce\nExplain quantum error correction.\n### Candidate Benchmark Defense\nQuantum error correction preserves encoded states.";
  const form={language:"en",questions:[],sourceStartLine:1,solutionMarkdown,subjectiveTasks:[
    {id:"writing",kind:"writing",sourceNumber:"task-3",prompt:"Explain quantum error correction and logical qubits.",assessed:false},
    {id:"model-fragment",kind:"writing",sourceNumber:"task-5",prompt:"Quantum error correction protects logical qubits through redundancy.",assessed:false},
    {id:"oral",kind:"speaking",sourceNumber:"task-7",prompt:"Explain quantum error correction.",assessed:false},
  ]} as unknown as CompiledTestbankForm;
  const [writing,,oral]=evaluateMockSubjective(form,{writing:"Quantum error correction protects logical qubits.",oral:"Quantum error correction preserves encoded states."});
  for(const item of [writing!,oral!]){
    assert.equal(item.referenceScope,"form-notes","A shared section model is clearly labelled as reference notes");
    assert.ok(item.keypoints.some(x=>x.text.toLowerCase()==="quantum error correction"&&x.matched),"Plain model terms must not require bold/backtick formatting");
    assert.ok(!item.keypoints.some(x=>x.text.includes("photosynthesis")),"The Reading solution cannot enter a Writing/Oral self-check");
    assert.equal(item.score,null);assert.equal(item.rankingEligible,false);
  }
  const invalid={...form,subjectiveTasks:form.subjectiveTasks.map(task=>({...task,sourceNumber:"task-9999"}))};
  assert.equal(evaluateMockSubjective(invalid,{})[0]!.referenceScope,"missing","Do not invent positional provenance");
  const astral={language:"zh",questions:[],subjectiveTasks:[{id:"han",kind:"written-response",sourceNumber:"1",prompt:"𠀀𠀁𠀂𠀃",assessed:false}],solutionMarkdown:"1. 𠀀𠀁𠀂𠀃"} as unknown as CompiledTestbankForm;
  for(const point of evaluateMockSubjective(astral,{han:"𠀀𠀁𠀂𠀃"})[0]!.keypoints)
    assert.ok(![...point.text].some(char=>{const code=char.codePointAt(0)!;return code>=0xD800&&code<=0xDFFF;}),"Reference-term windows cannot split surrogate pairs");
});
