import type { CompiledTestbankForm } from "./testbank-store.js";
import type { MockRubricFeedback } from "../../packages/contracts/mock-rubric.js";
import { productiveLength } from "../../packages/contracts/productive-work.js";
import { workFeedback } from "../../packages/runtime/work-feedback.js";
import { withoutInlineAnswer } from "../../packages/contracts/testbank-privacy.mjs";

const escaped = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const fold = (value: string) => value.normalize("NFKC").toLowerCase().replace(/\s+/gu, " ").trim();

function sourceForTask(form: CompiledTestbankForm, task: CompiledTestbankForm["subjectiveTasks"][number]) {
  const source = form.solutionMarkdown.slice(0, 100000);
  if (!source.trim()) return { text: "", scope: "missing" as const };
  if (task.kind === "written-response" && /^\d+(?:\.\d+)?$/u.test(task.sourceNumber ?? "") && [...form.questions, ...form.subjectiveTasks].filter(item => item.sourceNumber === task.sourceNumber).length === 1) {
    const number = escaped(task.sourceNumber!);
    const questions = [...source.matchAll(new RegExp("^\\*\\*Question\\s+" + number + "\\s*(?:\\([^\\n)]*\\))?\\s*[:：]\\*\\*\\s*([^\\n]*)", "gimu"))];
    const rationale = [...source.matchAll(new RegExp("^\\*\\*(?:Rationale\\s+" + number + "|" + number + "\\s+Rationale)\\s*(?:\\([^\\n)]*\\))?\\s*[:：]\\*\\*\\s*([^\\n]+)", "gimu"))];
    const headings = [...source.matchAll(/^(#{1,6})\s+([^\n]+)$/gmu)];
    const keys = headings.filter(heading => /\banswer\s+key\b/iu.test(heading[2]!));
    const key = keys.length === 1 ? keys[0] : undefined;
    const keyEnd = key ? headings.find(heading => heading.index > key.index && heading[1]!.length <= key[1]!.length)?.index ?? source.length : 0;
    if (questions.length === 1 && rationale.length === 1 && key && rationale[0]!.index > key.index && rationale[0]!.index < keyEnd && key.index > questions[0]!.index) {
      const q = questions[0]!, end = source.slice(q.index + q[0].length).search(/\n\s*(?:\*\*Question\s+\d|#{1,6}\s+|---\s*$)/imu);
      const tail = source.slice(q.index + q[0].length, end < 0 ? undefined : q.index + q[0].length + end);
      const clean = (value: string) => fold(value.replace(/[*]/gu, ""));
      const prompt = [q[1], tail].filter(Boolean).join("\n").trim();
      const answer = rationale[0]![1]!.trim();
      if (clean(prompt) === clean(task.prompt) && answer.length >= 2 && answer.length <= 2000) {
        const terms = answer.split(/;\s*/u).map(part => part.trim().replace(/[.!?]\s*$/u, "")).filter(part => part.length >= 10 && part.length <= 100 && !/^(?:its|this|that|these|those|because|however)\b/iu.test(part) && !/[\$\n]/u.test(part)).slice(0, 12);
        return { text: answer, scope: "task-solution" as const, terms };
      }
    }
  }
  const speaking = task.kind === "speaking";
  const skill = speaking ? /speaking|nói|口语|\boral\b|\bviva\b|vấn\s*đáp|thuyết\s*trình|答辩|演讲/iu : task.kind === "writing" ? /writing|written|viết|写作|书面/iu : null;
  const headings = [...source.matchAll(/^(#{1,6})\s+([^\n]*)$/gmu)];
  const ranges = headings.filter(heading => skill?.test(heading[2]!)).map(heading => {
    const start = heading.index + heading[0].length;
    const end = headings.find(next => next.index >= start && next[1]!.length <= heading[1]!.length)?.index ?? source.length;
    return { start, end, text: source.slice(start, end), model: /\b(?:model|benchmark)\b|\bsample\s+answer\b|参考答案|范文/iu.test(heading[2]!) };
  });
  const sections = ranges.filter(section => !ranges.some(parent => parent.start < section.start && parent.end >= section.end));
  const hasSkillSections = headings.some(heading => /reading|listening|writing|written|speaking|đọc|nghe|viết|nói|阅读|听力|写作|口语|\boral\b|\bviva\b|vấn\s*đáp|答辩/iu.test(heading[2]!));
  const candidates = sections.length ? sections.map(section => section.text) : skill && hasSkillSections ? [] : [source];
  const numbered: string[] = [];
  if (task.sourceNumber) for (const candidate of candidates) {
    const marker = new RegExp(`^(?:#{1,6}\\s*)?(?:Q(?:uestion)?|Câu|题)?\\s*${escaped(task.sourceNumber)}[.)：:]\\s*`, "gimu");
    for (const match of candidate.matchAll(marker)) {
      const tail = candidate.slice(match.index + match[0].length);
      const boundary = /\n(?:#{1,6}\s+|\s*\*\*(?:answer(?:\s*key)?|đáp án|参考答案|答案)[^\n]*\*\*|(?:(?:Q(?:uestion)?|Câu|题)\s*)?\d+[.)：:]\s)/imu.exec(tail);
      numbered.push(tail.slice(0, boundary?.index ?? tail.length));
    }
  }
  if (numbered.length === 1 && (sections.length || form.subjectiveTasks.filter(other => other.sourceNumber === task.sourceNumber).length === 1)) {
    const clean = (value: string) => fold(value.replace(/[*`]/gu, ""));
    const block = numbered[0]!;
    const prompt = withoutInlineAnswer(task.prompt);
    if (clean(block) === clean(prompt)) {
      const number = task.sourceNumber;
      if (number && [...form.questions, ...form.subjectiveTasks].filter(item => item.sourceNumber === number).length === 1) {
        const headings = [...source.matchAll(/^(?:#{1,6}\s+|\*\*)\s*(?:answer(?:\s*key)?|đáp án|参考答案|答案)[^\n]*$/gimu)];
        if (headings.length === 1) {
          const direct = /^\*\*(?:đáp án|answer|参考答案|答案)\s*[:：]\*\*\s*(.+)$/iu.exec(headings[0]![0]);
          if (direct && form.subjectiveTasks.length === 1 && form.questions.length === 0) {
            const answer = direct[1]!.trim();
            if (answer.length >= 2 && answer.length <= 500) return { text: answer, scope: "task-solution" as const, terms: [answer] };
          }
          const start = headings[0]!.index + headings[0]![0].length;
          const tail = source.slice(start).split(/^#{1,6}\s+/mu)[0]!;
          const marker = new RegExp(`^\\s*[-*]\\s*\\*\\*Q${escaped(number)}[:：]\\*\\*\\s*([^\\n]+)`, "gimu");
          const answers = [...tail.matchAll(marker)];
          if (answers.length === 1) {
            const entry = answers[0]![1]!.trim();
            if (/^Thí sinh (?:phân tích rõ|chỉ ra rằng)\s*[:：]?\s+/iu.test(entry) && entry.length <= 500 && clean(entry) !== clean(prompt)) {
              const numbered = [...entry.matchAll(/\(\d+\)\s*([^;]+)/gu)].map(match => match[1]!);
              const list = numbered.length >= 2 ? numbered : entry.includes(":") ? [entry.slice(entry.indexOf(":") + 1)] : [];
              const terms = list.flatMap(part => part.split(/,\s*(?![^()]*\))/u)).map(part => part.replace(/^\s*(?:và\s+)?/iu, "").replace(/[.;]\s*$/u, "").trim()).filter(part => part.length >= 8 && part.length <= 100 && !/^nếu(?:\s|$)/iu.test(part)).slice(0, 12);
              if (terms.length >= 2) return { text: entry, scope: "task-solution" as const, terms };
            }
            const translation = /^\*{0,2}Bản dịch chuẩn\s*[:：]\*{0,2}\s*(?:"([^"\n]{2,2000})"|“([^”\n]{2,2000})”)\s*$/iu.exec(entry);
            const translatedText = translation?.[1] ?? translation?.[2];
            if (translatedText && /(?:translat|dịch|翻译|翻譯)/iu.test(prompt) && clean(translatedText) !== clean(prompt))
              return { text: translatedText, scope: "task-solution" as const };
            const literal = /^\u0060([^\u0060\n]{2,500})\u0060/u.exec(entry);
            if (literal) return { text: literal[1]!, scope: "task-solution" as const, terms: [literal[1]!.trim()], alternatives: true };
            if (/(?:translat|dịch|翻译|翻譯)/iu.test(prompt) && /^\*{0,2}đáp án\s*[:：]\*{0,2}\s*/iu.test(entry)) {
              const quotes = [...entry.matchAll(/"([^"\n]{2,150})"/gu)];
              if (quotes.length === 2) return { text: entry, scope: "task-solution" as const, terms: quotes.map(match => match[1]!.trim()), alternatives: true };
            }
            const corrected = /(?:修改为|改为)\s*[:：]\s*[“"]([^”"\n]{2,500})[”"]/u.exec(entry);
            if (corrected) return { text: corrected[1]!, scope: "task-solution" as const, terms: [corrected[1]!.trim()] };
            if (/^\*{0,2}参考答案\s*[:：]\*{0,2}\s*$/u.test(entry)) {
              const following = tail.slice(answers[0]!.index + answers[0]![0].length);
              const end = /\n\s*(?:[-*]\s*\*\*Q\d+[:：]\*\*|#{1,6}\s+|---\s*$)/imu.exec(following)?.index ?? following.length;
              const block = following.slice(0, end).trim();
              const quote = /^(?:"([^"\n]{2,2000})"|“([^”\n]{2,2000})”)$/u.exec(block);
              const text = quote?.[1] ?? quote?.[2];
              if (text && clean(text) !== clean(prompt)) return {text,scope:"task-solution" as const,terms:[] as string[]};
              return {text:"",scope:"missing" as const};
            }
            if (/^\*{0,2}sample\s+high-scoring\s+response\s*[:：]\*{0,2}\s*$/iu.test(entry)) {
              const following = tail.slice(answers[0]!.index + answers[0]![0].length);
              const end = /\n\s*(?:[-*]\s*\*\*Q\d+[:：]\*\*|#{1,6}\s+|---\s*$)/imu.exec(following)?.index ?? following.length;
              const text = following.slice(0, end).trim().replace(/^[“"]|[”"]$/gu, "").trim();
              if (text.length >= 2 && text.length <= 2000 && clean(text) !== clean(prompt)) return { text, scope: "task-solution" as const };
            }
            const model = /^\*{0,2}(?:model\s+(?:response|answer)|sample\s+answer)\s*[:：]\*{0,2}\s*[“"]?(.+?)[”"]?\s*$/iu.exec(entry);
            const text = model?.[1]?.trim();
            if (text && text.length >= 2 && text.length <= 2000 && clean(text) !== clean(prompt)) return { text, scope: "task-solution" as const };
          }
        }
      }
      return { text: "", scope: "missing" as const };
    }
    const inline = /\n\s*\*?(?:Answer|Đáp án|参考答案|答案)\*?\s*[:：]\s*([^\n]+)/iu.exec(block);
    if (inline && clean(block.slice(0, inline.index)) === clean(prompt)) {
      const answer = inline[1]!.trim().replace(/^\*+|\*+$/gu, "").replace(/[.!。]\s*$/u, "").replace(/\*+$/u, "").trim();
      if (answer.length >= 2 && answer.length <= 100) return { text: inline[1]!, scope: "task-solution" as const, terms: [answer] };
    }
    const arrows = [...block.matchAll(/(?:\$\\rightarrow\$|→)\s*([^\n]+)/gu)];
    const arrowTerms = arrows.map(match => {
      const raw = match[1]!.trim();
      const transformed = /^complete\s+using\s+\*\*[^*\n]+\*\*\s*[:：]\s*\*([^*\n]+)\*\s*$/iu.exec(raw);
      return (transformed?.[1] ?? raw).replace(/^\*+|\*+$/gu, "").replace(/[.!。]\s*$/u, "").replace(/\*+$/u, "").trim();
    }).filter(value => value.length >= 2 && value.length <= 500 && !/[()\[\]_$]/u.test(value) && !/^(?:complete|using|choose|select)\b/iu.test(value));
    const stem = block.replace(/(?:\$\\rightarrow\$|→)[^\n]*/gu, "");
    if (arrowTerms.length && arrowTerms.length === arrows.length && clean(stem) === clean(prompt))
      return { text: block, scope: "task-solution" as const, terms: [...new Set(arrowTerms)].slice(0, 12) };
    if (!inline && !arrows.length && sections.length === 1 && sections[0]!.model && form.subjectiveTasks.filter(other => other.kind === task.kind && other.sourceNumber === task.sourceNumber).length === 1)
      return { text: block, scope: "task-solution" as const };
    return { text: "", scope: "missing" as const };
  }
  if (numbered.length) return { text: "", scope: "missing" as const };
  const positional = /^task-(\d+)$/u.exec(task.sourceNumber ?? "");
  if (positional && Number.isInteger(form.sourceStartLine)) {
    const lines = source.split("\n"), index = Number(positional[1]) - (form.sourceStartLine - 1);
    const clean = (value: string) => fold(value.replace(/[*`]/gu, "").replace(/^\s*[-+]\s+/u, ""));
    if (index >= 0 && index < lines.length && clean(lines[index]!) === clean(task.prompt.split("\n")[0]!)) {
      const offset = lines.slice(0, index).join("\n").length + Number(index > 0);
      const analytical = task.kind === "writing" ? headings.filter(heading => heading.index < offset && /^(?:part\s+\d+\s*[:：]\s*analytical problem & synthesis|phần\s+\d+\s*[:：]\s*phân tích (?:cơ chế & bài toán khoa học chuyên ngành|& giải mã cơ chế chuyên sâu))\s*$/iu.test(heading[2]!)).at(-1) : undefined;
      if (analytical) {
        const end = headings.find(heading => heading.index > analytical.index && heading[1]!.length <= analytical[1]!.length)?.index ?? source.length;
        if (offset < end) {
          const allMarkers = [...source.matchAll(/^[ \t]*\*(?:model response & key points|model solution & key analytical principles|lời giải mẫu & các luận điểm cốt lõi)\s*[:：]\*[ \t]*$/gimu)];
          if (allMarkers.length !== 1) return { text: "", scope: "missing" as const };
          const sectionText = source.slice(offset, end);
          const markers = [...sectionText.matchAll(/^[ \t]*\*(?:model response & key points|model solution & key analytical principles|lời giải mẫu & các luận điểm cốt lõi)\s*[:：]\*[ \t]*$/gimu)];
          const marker = markers.length === 1 ? markers[0] : undefined;
          const tasks = form.subjectiveTasks.filter(other => {
            const position = /^task-(\d+)$/u.exec(other.sourceNumber ?? "");
            if (!position) return false;
            const line = Number(position[1]) - (form.sourceStartLine - 1);
            const absolute = lines.slice(0, line).join("\n").length + Number(line > 0);
            return line >= 0 && line < lines.length && absolute >= analytical.index + analytical[0].length && absolute < end;
          });
          if (marker && tasks.length === 1 && tasks[0]!.id === task.id && clean(sectionText.slice(0,marker.index)) === clean(task.prompt)) {
            const text = sectionText.slice(marker.index + marker[0].length).trim();
            if (text.length >= 2 && text.length <= 6000 && !/^[ \t]*(?:\*{1,2}(?:model\s*(?:answer|essay|response|solution|writing)|question|task|prompt|题目|问题|câu hỏi)[^\n*]*\*{1,2}|(?:question|task|câu|题)\s*\d+\s*[:：.)])/imu.test(text) && clean(text) !== clean(task.prompt)) return {text,scope:"task-solution" as const,terms:[] as string[],displayLimit:6000};
          }
          return {text:"",scope:"missing" as const};
        }
      }
      const essay = task.kind === "writing" && /^(?:writing\s+prompt|task\s+prompt|đề bài viết(?:\s+luận)?|写作任务)\s*[:：]/iu.test(clean(lines[index]!))
        ? headings.filter(heading => heading.index < offset && /^(?:section|part|phần)\s+\d+\s*[:：].*\b(?:essay|writing|viết|写作)\b/iu.test(heading[2]!)).at(-1)
        : undefined;
      if (essay) {
        const end = headings.find(heading => heading.index > essay.index && heading[1]!.length <= essay[1]!.length)?.index ?? source.length;
        if (offset < end) {
          const models = headings.filter(heading => heading.index > offset && heading.index < end && /\b(?:model|benchmark)\b|范文|mẫu/iu.test(heading[2]!));
          const exemplars = models.filter(heading => /^(?:exemplary\s+(?:band\s+5\s+)?benchmark\s+model\s+essay|benchmark\s+(?:postdoctoral\s+)?model\s+essay|exemplary\s+candidate\s+model\s+essay|bài\s+luận\s+mẫu|高级学术范文标杆|范文典范|参考范文|范文)\b/iu.test(heading[2]!.trim()));
          if (exemplars.length) {
            const allExemplars = headings.filter(heading => /^(?:exemplary\s+(?:band\s+5\s+)?benchmark\s+model\s+essay|benchmark\s+(?:postdoctoral\s+)?model\s+essay|exemplary\s+candidate\s+model\s+essay|bài\s+luận\s+mẫu|高级学术范文标杆|范文典范|参考范文|范文)\b/iu.test(heading[2]!.trim()));
            if (allExemplars.length !== 1) return { text: "", scope: "missing" as const };
            const model = models.length === 1 ? models[0] : undefined;
            const promptEnd = headings.find(h => h.index > offset && h.index < (model?.index ?? end))?.index ?? model?.index ?? end;
            if (model && exemplars.length === 1 && form.subjectiveTasks.filter(other => other.kind === "writing").length === 1 && clean(source.slice(offset, promptEnd)) === clean(task.prompt)) {
              const next = headings.find(heading => heading.index > model.index && heading.index < end);
              const text = source.slice(model.index + model[0].length, next?.index ?? end).trim();
              if (text.length >= 2 && text.length <= 6000 && clean(text) !== clean(task.prompt)) return {text,scope:"task-solution" as const,terms:[] as string[],displayLimit:6000};
            }
            return {text:"",scope:"missing" as const};
          }
        }
      }
      const section = sections.find(value => value.start <= offset && offset < value.end);
      if (task.kind === "writing" && section && /^(?:writing\s+prompt|task\s+prompt|đề bài viết(?:\s+luận)?|写作任务)\s*[:：]/iu.test(clean(lines[index]!))) {
        const markers = [...section.text.matchAll(/^[ \t]*\*\*benchmark model essay\s*[:：]\*\*[ \t]*$/gimu)];
        if (markers.length) {
          const marker = markers.length === 1 ? markers[0] : undefined;
          const inlineModels = [...section.text.matchAll(/^[ \t]*(?:[-*][ \t]+)?\*\*[^\n*]*(?:model\s*(?:answer|essay|writing|response)|benchmark\s+model|范文|参考答案)[^\n*]*\*\*[ \t]*$/gimu)];
          const otherModels = headings.filter(heading => heading.index >= section.start && heading.index < section.end && /\b(?:model|benchmark)\b|范文|mẫu/iu.test(heading[2]!));
          if (marker && inlineModels.length === 1 && !otherModels.length && form.subjectiveTasks.filter(other => other.kind === "writing").length === 1 && section.start + marker.index > offset && clean(source.slice(offset, section.start + marker.index)) === clean(task.prompt)) {
            const text = source.slice(section.start + marker.index + marker[0].length, section.end).trim();
            if (text.length >= 2 && text.length <= 6000 && !/^[ \t]*(?:\*\*(?:question|task|prompt|题目|问题|câu hỏi)[^\n*]*\*\*|(?:question|task|câu|题)\s*\d+\s*[:：.)])/imu.test(text) && clean(text) !== clean(task.prompt)) return {text,scope:"task-solution" as const,terms:[] as string[],displayLimit:6000};
          }
          return {text:"",scope:"missing" as const};
        }
      }
      if (speaking && section && /^(?:lead\s+)?examiner\s+inquiry\s*[:：]/iu.test(clean(lines[index]!))) {
        const allMarkers = [...source.matchAll(/^\s*\*{0,2}candidate\s+(?:c2\s+academic\s+model\s+)?defen[cs]e\s*[:：]\*{0,2}\s*(.*)$/gimu)];
        if (allMarkers.length !== 1) return { text: "", scope: "missing" as const };
        const markers = [...section.text.matchAll(/^\s*\*{0,2}candidate\s+(?:c2\s+academic\s+model\s+)?defen[cs]e\s*[:：]\*{0,2}\s*(.*)$/gimu)];
        if (markers.length === 1 && form.subjectiveTasks.filter(other => other.kind === 'speaking').length === 1) {
          const marker = section.start + markers[0]!.index;
          const prompt = source.slice(offset,marker).trim();
          const answerStart = marker + markers[0]![0].length - (markers[0]![1]?.length ?? 0);
          const end = headings.find(heading => heading.index >= answerStart)?.index ?? section.end;
          const text = source.slice(answerStart,Math.min(end,section.end)).trim().replace(/^[“"]|[”"]$/gu, "").trim();
          if (clean(prompt) === clean(task.prompt) && text.length >= 2 && text.length <= 4000 && clean(text) !== clean(task.prompt)) return {text,scope:'task-solution' as const,terms:[] as string[]};
        }
        return {text:'',scope:'missing' as const};
      }
      if (speaking && section) {
        const previous = headings.filter(heading => heading.index >= section.start && heading.index < offset).at(-1);
        const match = previous && /^(?:viva\s+voce|examiner)\s+question\s+(\d+)\s*$/iu.exec(previous[2]!.trim());
        if (previous && match) {
          const sameQuestion = headings.filter(heading => heading.index >= section.start && heading.index < section.end && clean(heading[2]!) === clean(previous[2]!));
          const exemplarHeading = /^examiner\s+question/iu.test(previous[2]!) ? /^candidate\s+exemplary\s+response\s*$/iu : /^exemplary\s+candidate\s+defen[cs]e\s+response\s*$/iu;
          const following = headings.filter(heading => heading.index > offset && heading.index < section.end);
          const model = following[0];
          const next = following[1];
          const beforeModel = model ? source.slice(offset + lines[index]!.length, model.index).trim() : '';
          const beforePrompt = source.slice(previous.index + previous[0].length, offset).trim();
          if (sameQuestion.length === 1 && !beforePrompt && model && exemplarHeading.test(model[2]!.trim()) && !beforeModel && (!next || !exemplarHeading.test(next[2]!.trim()))) {
            const text = source.slice(model.index + model[0].length, next?.index ?? section.end).trim();
            if (text.length >= 2 && text.length <= 2000 && clean(text) !== clean(task.prompt)) return { text, scope: 'task-solution' as const };
          }
          return { text: '', scope: 'missing' as const };
        }
      }
      const examinerPrompt = /^examiner\s+prompt\s+(\d+)\s*[:：]/iu.exec(clean(lines[index]!));
      if (speaking && section && examinerPrompt && form.subjectiveTasks.filter(other => other.kind === "speaking" && new RegExp(`^examiner\\s+prompt\\s+${escaped(examinerPrompt[1]!)}\\s*[:：]`, "iu").test(clean(other.prompt))).length === 1) {
        const tail = source.slice(offset + lines[index]!.length, section.end).split(/^\s*\*{0,2}examiner\s+prompt\s+\d+\s*[:：]/imu)[0]!;
        const matches = [...tail.matchAll(/^\s*\*{0,2}candidate\s+response\s+(\d+)\s*[:：]\s*/gimu)];
        if (matches.length === 1 && matches[0]![1] === examinerPrompt[1]) {
          const text = tail.slice(matches[0]!.index + matches[0]![0].length).trim().replace(/\*+\s*$/u, "").trim();
          if (text && text.length <= 4000) return { text, scope: "task-solution" as const };
        }
        return { text: "", scope: "missing" as const };
      }
      const defense = /^defen[cs]e\s+question\s+(\d+)\s*[:：]/iu.exec(clean(lines[index]!));
      if (speaking && section && defense && form.subjectiveTasks.filter(other => other.kind === "speaking" && new RegExp(`^defen[cs]e\\s+question\\s+${escaped(defense[1]!)}\\s*[:：]`, "iu").test(clean(other.prompt))).length === 1) {
        const tail = source.slice(offset + lines[index]!.length, section.end).split(/^\s*\*{0,2}defen[cs]e\s+question\s+\d+\s*\*{0,2}\s*[:：]/imu)[0]!;
        const marker = /^\s*\*{0,2}candidate\s+model\s+answer\s+(\d+)\s*\*{0,2}\s*[:：]\s*/gimu;
        const matches = [...tail.matchAll(marker)];
        if (matches.length === 1 && matches[0]![1] === defense[1]) {
          const text = tail.slice(matches[0]!.index + matches[0]![0].length).trim();
          if (text) return { text, scope: "task-solution" as const };
        }
        return { text: "", scope: "missing" as const };
      }
      if (speaking && section && /^examiner\s+\d+\s*[:：]/iu.test(clean(lines[index]!))) {
        const tail = lines.slice(index + 1).join("\n").split(/^\s*(?:#{1,6}\s+|\*{0,2}examiner\s+\d+\s*[:：])/imu)[0]!;
        const responses = [...tail.matchAll(/^\s*\*{0,2}candidate\s+defen[cs]e\s*[:：]\*{0,2}\s*/gimu)];
        if (responses.length === 1) {
          const response = tail.slice(responses[0]!.index + responses[0]![0].length).trim();
          if (response) return { text: response, scope: "task-solution" as const };
        }
      }
      const models = section ? headings.filter(heading => heading.index >= section.start && heading.index < section.end && /\bmodel\s+(?:answer|essay|response|defen[cs]e\s+response)\b|mẫu|范文|参考答案|示范|\bbenchmark\b/iu.test(heading[2]!)) : [];
      if (task.kind === "writing" && section && models.length === 0 && form.subjectiveTasks.filter(other => other.kind === "writing").length === 1) {
        const keys = headings.filter(heading => /answer\s*key|đáp án|参考答案/iu.test(heading[2]!));
        const bullets = [...source.matchAll(/^\s*[-*]\s*\*\*model\s+writing(?:\s*\([^\n)]*\))?\s*[:：]\*\*\s*/gimu)];
        if (keys.length === 1 && bullets.length === 1) {
          const key = keys[0]!, bullet = bullets[0]!, start = key.index + key[0].length;
          const end = headings.find(next => next.index >= start && next[1]!.length <= key[1]!.length)?.index ?? source.length;
          if (bullet.index >= start && bullet.index < end) {
            const text = source.slice(bullet.index + bullet[0].length, end).split(/\n\s*(?:[-*]\s*\*\*|---\s*$)/mu)[0]!.trim();
            if (text.length >= 2 && text.length <= 2000 && clean(text) !== clean(task.prompt)) return { text, scope: "task-solution" as const };
          }
        }
      }
      if (section && form.subjectiveTasks.filter(other => other.kind === task.kind).length === 1) {
        const bullets = [...section.text.matchAll(/^\s*[-*]\s*\*\*[^\n*]*(?:bài luận mẫu|benchmark\s+model\s+essay)[^\n*]*\*\*\s*/gimu)];
        if (bullets.length && (bullets.length !== 1 || models.length)) return { text: "", scope: "missing" as const };
        if (bullets.length === 1 && section.start + bullets[0]!.index > offset) {
          const model = section.text.slice(bullets[0]!.index + bullets[0]![0].length);
          const end = /\n(?:#{1,6}\s+|\s*[-*]\s*\*\*)/u.exec(model)?.index ?? model.length;
          const text = model.slice(0, end).trim();
          if (text) return { text, scope: "task-solution" as const };
        }
      }
      if (models.length === 1) {
        const model = models[0]!, start = model.index + model[0].length;
        const end = headings.find(next => next.index >= start && next[1]!.length <= model[1]!.length)?.index ?? section!.end;
        return { text: source.slice(start, Math.min(end, section!.end)), scope: "form-notes" as const };
      }
    }
    return { text: "", scope: "missing" as const };
  }
  const sameSkillTasks = form.subjectiveTasks.filter(other => other.kind === task.kind);
  const explicitReference = (text: string) => /(?:^|\n)\s*(?:#{1,6}\s*|\*{0,2})?(?:model\s*(?:answer|essay|response)|sample\s+answer|key[ -]?points?|keywords?|đáp án|ý chính|từ khóa|参考答案|范文|核心概念|关键词)\s*[:：\n*]/iu.test(text);
  if (sections.length === 1 && sameSkillTasks.length === 1 && (sections[0]!.model || explicitReference(sections[0]!.text)))
    return { text: sections[0]!.text, scope: "task-solution" as const };
  return !hasSkillSections && form.subjectiveTasks.length === 1 && explicitReference(source) ? { text: source, scope: "form-notes" as const } : { text: "", scope: "missing" as const };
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
    const points = ("terms" in reference ? reference.terms! : keypoints(reference.text, prompt)).map(text => ({ text, matched: ("alternatives" in reference ? text.split(/\s+\/\s+/u) : [text]).filter(term => term.trim()).some(term => /\p{Script=Han}/u.test(term)
      ? fold(answer).includes(fold(term)) : new RegExp(`(^|[^\\p{L}\\p{N}])${escaped(fold(term))}(?=$|[^\\p{L}\\p{N}])`, "u").test(fold(answer))) }));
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
      ...(reference.scope === "task-solution" && reference.text.trim().length <= ("displayLimit" in reference ? reference.displayLimit ?? 2000 : 2000) && reference.text.trim() ? { referenceText: reference.text.trim() } : {}),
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
