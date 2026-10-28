import type { CompiledTestbankForm } from "./testbank-store.js";
import type { MockRubricFeedback } from "../../packages/contracts/mock-rubric.js";
import { productiveLength } from "../../packages/contracts/productive-work.js";
import { workFeedback } from "../../packages/runtime/work-feedback.js";

const escaped = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const fold = (value: string) => value.normalize("NFKC").toLowerCase().replace(/\s+/gu, " ").trim();

function sourceForTask(form: CompiledTestbankForm, task: CompiledTestbankForm["subjectiveTasks"][number]) {
  const source = form.solutionMarkdown.slice(0, 100000);
  if (!source.trim()) return { text: "", scope: "missing" as const };
  const speaking = task.kind === "speaking";
  const skill = speaking ? /speaking|nói|口语|\boral\b|\bviva\b|vấn\s*đáp|thuyết\s*trình|答辩|演讲/iu : task.kind === "writing" ? /writing|written|viết|写作|书面/iu : null;
  const headings = [...source.matchAll(/^(#{1,6})\s+([^\n]*)$/gmu)];
  const ranges = headings.filter(heading => skill?.test(heading[2]!)).map(heading => {
    const start = heading.index + heading[0].length;
    const end = headings.find(next => next.index >= start && next[1]!.length <= heading[1]!.length)?.index ?? source.length;
    return { start, end, text: source.slice(start, end) };
  });
  const sections = ranges.filter(section => !ranges.some(parent => parent.start < section.start && parent.end >= section.end));
  const hasSkillSections = headings.some(heading => /reading|listening|writing|written|speaking|đọc|nghe|viết|nói|阅读|听力|写作|口语|\boral\b|\bviva\b|vấn\s*đáp|答辩/iu.test(heading[2]!));
  const candidates = sections.length ? sections.map(section => section.text) : skill && hasSkillSections ? [] : [source];
  const numbered: string[] = [];
  if (task.sourceNumber) for (const candidate of candidates) {
    const marker = new RegExp(`^(?:#{1,6}\\s*)?(?:Q(?:uestion)?|Câu|题)?\\s*${escaped(task.sourceNumber)}[.)：:]\\s*`, "gimu");
    for (const match of candidate.matchAll(marker)) {
      const tail = candidate.slice(match.index + match[0].length);
      const boundary = /\n(?:#{1,6}\s+|(?:(?:Q(?:uestion)?|Câu|题)\s*)?\d+[.)：:]\s)/imu.exec(tail);
      numbered.push(tail.slice(0, boundary?.index ?? tail.length));
    }
  }
  if (numbered.length === 1 && (sections.length || form.subjectiveTasks.filter(other => other.sourceNumber === task.sourceNumber).length === 1))
    return { text: numbered[0]!, scope: "task-solution" as const };
  if (numbered.length) return { text: "", scope: "missing" as const };
  const positional = /^task-(\d+)$/u.exec(task.sourceNumber ?? "");
  if (positional && Number.isInteger(form.sourceStartLine)) {
    const lines = source.split("\n"), index = Number(positional[1]) - (form.sourceStartLine - 1);
    const clean = (value: string) => fold(value.replace(/[*`]/gu, "").replace(/^\s*[-+]\s+/u, ""));
    if (index >= 0 && index < lines.length && clean(lines[index]!) === clean(task.prompt.split("\n")[0]!)) {
      const offset = lines.slice(0, index).join("\n").length + Number(index > 0);
      const section = sections.find(value => value.start <= offset && offset < value.end);
      const models = section ? headings.filter(heading => heading.index >= section.start && heading.index < section.end && /\bmodel\s+(?:answer|essay|response)\b|mẫu|范文|参考答案|示范|\bbenchmark\b/iu.test(heading[2]!)) : [];
      if (models.length === 1) {
        const model = models[0]!, start = model.index + model[0].length;
        const end = headings.find(next => next.index >= start && next[1]!.length <= model[1]!.length)?.index ?? section!.end;
        return { text: source.slice(start, Math.min(end, section!.end)), scope: "form-notes" as const };
      }
    }
    return { text: "", scope: "missing" as const };
  }
  const sameSkillTasks = form.subjectiveTasks.filter(other => other.kind === task.kind);
  if (sections.length === 1 && sameSkillTasks.length === 1)
    return { text: sections[0]!.text, scope: "task-solution" as const };
  return !hasSkillSections && form.subjectiveTasks.length === 1 ? { text: source, scope: "form-notes" as const } : { text: "", scope: "missing" as const };
}

function keypoints(source: string, prompt: string) {
  const marked = [...source.matchAll(/\*\*([^*\n]{2,100})\*\*|`([^`\n]{2,100})`/gu)].map(match => (match[1] ?? match[2])!.trim());
  const lists = source.split("\n").filter(line => !/\*\*|`/u.test(line) && /(?:key[ -]?points?|keywords?|核心|关键词|ý chính|từ khóa)\s*[:：]/iu.test(line));
  const listed = lists.flatMap(line => line.replace(/^.*?[:：]/u, "").split(/[.!。]/u)[0]!.split(/[,;、，；]/u)).map(value => value.trim());
  const points = [...new Set([...marked, ...listed])].filter(value => [...value].length >= 2 && value.length <= 100 && !/^(?:[A-D]|answer key|model answer|key points|đáp án|答案)[.:：]?$/iu.test(value)).slice(0, 12);
  const reference = ` ${fold(source).replace(/[^\p{L}\p{N}-]+/gu, " ")} `;
  const stop = new Set("the a an and or to of in on at for from with by as is are was were be been being this that these those it its their they we you your our have has had how what which when where why explain describe discuss write critically evaluate analyze analysing using use through than least minimum words characters hãy viết trình bày giải thích phân tích những các một của và là trong cho với từ về theo này đó".split(" "));
  const words = (prompt.slice(0, 1600).match(/[\p{Script=Latin}\d][\p{Script=Latin}\p{M}\d-]*/gu) ?? []).slice(0, 100);
  const add = (value: string) => { if (points.length < 12 && !points.some(point => fold(point).includes(fold(value)))) points.push(value); };
  for (const size of [3, 2, 1]) for (let index = 0; index <= words.length - size; index++) {
    const tokens = words.slice(index, index + size), value = tokens.join(" ");
    if (tokens.some(token => stop.has(fold(token)) || token.length < 3) || value.length < 4) continue;
    if (reference.includes(` ${fold(value)} `)) add(value);
  }
  const han = prompt.slice(0, 200).match(/\p{Script=Han}{2,}/gu) ?? [];
  for (const size of [6, 5, 4, 3, 2]) for (const chars of han.map(run => [...run])) for (let index = 0; index <= chars.length - size; index++) {
    const value = chars.slice(index, index + size).join("");
    if (!/[的是在和请至少解释说明回答写]/u.test(value) && reference.includes(value)) add(value);
  }
  return points;
}

export function evaluateMockSubjective(form: CompiledTestbankForm, answers: Record<string, string>): MockRubricFeedback[] {
  return form.subjectiveTasks.map(task => {
    const answer = (answers[task.id] ?? "").slice(0, 8000), prompt = task.prompt.normalize("NFKC");
    const explicit = /(?:at least|minimum(?: of)?|no fewer than|ít nhất|tối thiểu)\s*(\d{1,4})\s*(words?|characters?|từ|chữ)?/iu.exec(prompt)
      ?? /(?:至少|不少于|不低于)(?:写)?\s*(\d{1,4})\s*(字)/u.exec(prompt)
      ?? /\b(\d{1,4})\s*(?:[-–—]\s*\d{1,4}\s*)?(words?|characters?|từ|chữ|字)\b/iu.exec(prompt);
    const minimum = explicit ? Number(explicit[1]) : null;
    const unit = /^(?:characters?|chữ|字)$/iu.test(explicit?.[2] ?? "") || (!/\bwords?\b/iu.test(prompt) && form.language === "zh") ? "characters" as const : "words" as const;
    const count = productiveLength(answer, unit);
    const reference = sourceForTask(form, task);
    const points = keypoints(reference.text, prompt).map(text => ({ text, matched: /\p{Script=Han}/u.test(text)
      ? fold(answer).includes(fold(text)) : new RegExp(`(^|[^\\p{L}\\p{N}])${escaped(fold(text))}(?=$|[^\\p{L}\\p{N}])`, "u").test(fold(answer)) }));
    const dummy = { vi: task.prompt, en: task.prompt, zh: task.prompt };
    const analysis = workFeedback({ text: answer, language: form.language, revision: 0,
      task: { id: task.id, kind: "writing", prompt: dummy, model: "", minLength: 0, maxLength: 8000, lengthUnit: unit, rubric: [] },
      pronunciation: [], createdAt: "1970-01-01T00:00:00.000Z" });
    const issues = analysis.issues.filter(issue => ["subject-be", "zh-negation"].includes(issue.code));
    const evidence = issues.map(issue => `${issue.evidence} → ${issue.replacement ?? ""}`);
    const needsLengthReview = !answer.trim() || (minimum !== null && count < minimum);
    return {
      taskId: task.id, prompt: task.prompt, learnerAnswer: answer, basis: "rubric-keypoint-match", version: "transparent-rubric-v1",
      rankingEligible: false, score: null, acousticAssessment: false, referenceScope: reference.scope,
      length: { count, unit, minimum, meetsMinimum: minimum === null ? null : count >= minimum },
      keypoints: points,
      criteria: [
        { id: "task-fulfillment", status: needsLengthReview ? "needs-review" : "self-check", evidence: [minimum === null ? `length:${count}; source-minimum:unspecified` : `length:${count}; source-minimum:${minimum}`] },
        { id: "lexical-precision", status: !points.length ? "self-check" : points.some(point => !point.matched) ? "needs-review" : "observed", evidence: points.map(point => `${point.matched ? "matched" : "not-matched"}:${point.text}`) },
        { id: "grammatical-structure", status: issues.length ? "needs-review" : "self-check", evidence },
        { id: "l1-interference", status: issues.length ? "needs-review" : "self-check", evidence },
      ],
    };
  });
}
