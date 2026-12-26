import { createHash } from "node:crypto";
import {
  readdir,
  readFile,
  lstat,
  mkdir,
  writeFile,
  rename,
} from "node:fs/promises";
import { resolve, join, relative, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { withoutInlineAnswer } from "../packages/contracts/testbank-privacy.mjs";

const sha = (value) => createHash("sha256").update(value).digest("hex");
const clean = (value) =>
  value
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "")
    .replace(/\*\*|`/g, "")
    .trim();
const number = (value) => value.split(".").map(Number).join(".");
const heading = (line) => /^(#{1,6})\s+(.+)$/.exec(line.trim());
const solutionHeading = (value) =>
  /answer\s*key|analytical.*key|đáp án|答案|参考答案|solutions?|phân tích sư phạm/iu.test(
    value,
  );
const modelHeading = (value) =>
  /benchmark.*(?:essay|response)|candidate\s+model\s+defen[cs]e\s+response|exemplary\s+candidate\s+defen[cs]e\s+response|candidate\s+exemplary\s+response|model\s+candidate\s+viva\s+defen[cs]e|考生模范答辩陈述\s*\(exemplary\s+defen[cs]e\s+response\)|model\s*(?:essay|writing|answer|response)|bài luận mẫu|bài nói mẫu|范文|参考范文/iu.test(
    value,
  );
function formHeading(value) {
  return (
    /^(?:(?:standardized|standardised|assessment|academic|practice|comprehensive|trilingual)\s+)*(?:exam(?:ination)?(?:\s+(?:paper|module))?|test)\s*(?:no\.?\s*)?[-:#]?\s*\d{1,3}\b/iu.test(
      value,
    ) ||
    /^(?:bộ )?(?:bài thi(?: chuẩn hóa)?|đề(?: thi)?(?: chuẩn hóa)?)(?: số)?\s*\d{1,3}\b/iu.test(
      value,
    ) ||
    /\bSTANDARDIZED EXAMINATION\s+\d{1,3}\b/iu.test(value) ||
    /(?:模拟考试卷|模拟试卷|^试卷(?:编号)?)\s*\d{1,3}\b/u.test(value) ||
    /^第\s*\d{1,3}\s*套试卷/u.test(value) ||
    /HSK.*第\s*\d{1,3}\s*套\s*$/iu.test(value) ||
    /^(?:KỲ THI|BỘ ĐỀ THI).*CHUẨN HÓA\s+\d{1,3}\b/iu.test(value) ||
    /VSTEP.*(?:CHUẨN HÓA|ĐỀ(?: THI)? SỐ)\s+\d{1,3}\s*$/iu.test(value) ||
    /^\[(?:[A-Z0-9]+-)*(?:TEST|EXAM)(?:-[A-Z0-9]+)+\]/i.test(value)
  );
}
const marker = /\s*[\[(](?:ĐÚNG|correct|đáp án đúng|正确|答案)[^\])]*[\])]/giu;
function option(text, id) {
  const correct = /[\[(](?:ĐÚNG|correct|đáp án đúng|正确|答案)/iu.test(text);
  return {
    id,
    text: clean(
      text
        .replace(marker, "")
        .replace(/\*?\((?:Lỗi sai|错误原因)[^)]*\)\*?/giu, ""),
    ).replace(/\s+\*$/, ""),
    correct,
  };
}
function parseForm(
  lines,
  start,
  end,
  sourcePath,
  sourceHash,
  identity,
  declaredQuestionCount,
) {
  const title = clean(heading(lines[start])?.[2] ?? lines[start]).slice(0, 500);
  const raw = lines.slice(start, end).join("\n");
  const id = "testbank-" + sha(sourcePath + "\n" + identity).slice(0, 24),
    issues = [],
    candidates = [],
    passages = [];
  const keys = new Map(),
    scopedKeys = { reading: new Map(), script: new Map() },
    notes = [],
    subjectiveTasks = [];
  let current,
    context = [],
    passageId,
    section = 0,
    sectionNumber,
    sharedKeySections,
    sectionKind = "reading",
    inSolutions = false,
    inCandidateDefense = false,
    inWritingRubric = false,
    modelDepth = 0,
    solutionLabel,
    keyKind,
    keyDepth = 0;
  const promptKeys = new Map();
  const activeKeys = () => keyKind ? scopedKeys[keyKind] : keys;
  const addKey = (label, key, rationale = "") => {
    const n = number(label),
      entry = activeKeys().get(n) ?? { values: new Set(), notes: [] };
    entry.values.add(key);
    if (rationale.trim()) entry.notes.push(clean(rationale));
    activeKeys().set(n, entry);
  };
  function flush() {
    if (current) candidates.push(current);
    current = undefined;
  }
  function captureArrowAnswer(item, value) {
    const answer = clean(value)
      .replace(/\*/g, "")
      .replace(/^(?:Đáp án|Answer)\s*[:：]\s*/iu, "");
    const key = /^([A-H])(?![\p{L}\p{N}_])/u.exec(answer);
    if (key) item.keys.add(key[1]);
    if (answer) item.notes.push(answer);
  }
  function capturePassage() {
    const text = context
      .map((line) => line.replace(/^>\s?/, ""))
      .filter(
        (line) =>
          !/^[-*]?\s*(?:\[PROVENANCE|PROVENANCE|Nhãn|Xác thực|Suite|Theme:|Đề tài|Chuẩn đánh giá|Cấu trúc|Mã |Time |Candidate Level|Target |Component|Evaluation Rubric)/iu.test(
            line,
          ),
      )
      .join("\n")
      .trim();
    if (text.length >= 20) {
      passageId = `${id}-p${passages.length + 1}`;
      passages.push({
        id: passageId,
        kind: sectionKind === "script" ? "text-script" : "reading",
        text,
      });
    }
    context = [];
  }
  for (let index = start + 1; index < end; index++) {
    const original = lines[index];
    let line = clean(original);
    const head =
      heading(line) ??
      (/^(?:section|part|phần)\s*\d+\s*[:：]/iu.test(line)
        ? ["", "###", line]
        : null);
    if (head) {
      flush();
      inCandidateDefense = false;
      inWritingRubric = false;
      const depth = head[1].length,
        label = head[2];
      if (
        sectionKind === "writing" &&
        !/prompt|task|đề\s*bài|写作/iu.test(label) &&
        /(?:academic writing assessment matrix|scoring rubric|assessment rubric|evaluation rubric|quality criteria|tiêu chí (?:chấm điểm|đánh giá)|khung tiêu chí|băng điểm|bậc \d+|评分基准|评分标准)/iu.test(
          label,
        )
      ) {
        inWritingRubric = true;
        continue;
      }
      if (inSolutions) {
        if (keyDepth && depth <= keyDepth) { keyKind = undefined; keyDepth = 0; solutionLabel = undefined; }
        const headingKey =
          /^(?:Câu\s*hỏi|Question|Q)\s*0*(\d+(?:\.\d+)?)\s*[:：].*(?:đáp\s*án\s*đúng(?:\s+là)?|correct\s*answer(?:\s+is)?)\s*(?:Option\s+)?\[?\**([A-H])\**/iu.exec(
            label,
          );
        if (headingKey) {
          solutionLabel = number(headingKey[1]);
          addKey(solutionLabel, headingKey[2].toUpperCase());
          continue;
        }
        const headQ =
          /^(?:Question|Câu(?: hỏi)?|Q)\s*0*(\d+(?:\.\d+)?)(?:\s+Analysis)?(?:\s*\((Reading|Listening|Đọc|Nghe|听|阅)\))?/iu.exec(
            label,
          );
        if (headQ) {
          solutionLabel = number(headQ[1]);
          if (headQ[2]) {
            keyKind = /listen|nghe|听/iu.test(headQ[2]) ? "script" : "reading";
            keyDepth = depth;
          }
          continue;
        }
        if (
          /\b(?:reading|listening)\b.*\b(?:key|answers?|explanations?|rationale|breakdown)\b/iu.test(label) ||
          /(?:đọc\s*hiểu|nghe\s*hiểu|reading|listening)/iu.test(label) ||
          /(?:阅读(?:理解)?|听力(?:理解)?)/u.test(label)
        ) {
          keyKind = /listen|nghe|听/iu.test(label) ? "script" : "reading";
          keyDepth = depth;
          solutionLabel = undefined;
        }
        const shared = /(?:analytical explanations|answer key).*section\s*(\d+)\s*(?:&|and)\s*section\s*(\d+)/iu.exec(label);
        if (shared) sharedKeySections = [number(shared[1]), number(shared[2])];
      }
      if (modelDepth && depth <= modelDepth) modelDepth = 0;
      if (solutionHeading(label)) {
        inSolutions = true;
        context = [];
        continue;
      }
      if (modelHeading(label) && !/^phần\s*2\s*[:：].*viết.*benchmark.*essay/iu.test(label)) {
        modelDepth = depth;
        context = [];
        continue;
      }
      if (
        /^(?:(?:section|part|phần)\s*\d+|第[一二三四五六七八九十\d]+部分)/iu.test(
          label,
        )
      ) {
        context = [];
        passageId = undefined;
        section++;
        sectionNumber = /^(?:section|part|phần)\s*(\d+)/iu.exec(label)?.[1];
        sectionKind = /listen|nghe|thính giác|听/iu.test(label)
          ? "script"
          : /writ|viết|essay|写|analytical problem & synthesis|phân tích (?:cơ chế & bài toán khoa học chuyên ngành|& giải mã cơ chế chuyên sâu)/iu.test(label)
            ? "writing"
            : /oral|speak|viva|nói|口语/iu.test(label)
              ? "speaking"
              : "reading";
      }
      continue;
    }
    const keyLine = line.replace(/\*/g, "");
    const inlineKey =
      /^[\s*([{>\-]*(?:Correct\s*Answer|Answer|Key|Đáp án(?: đúng)?|正确答案)\s*[:：]\s*\[?([A-H])(?![\p{L}\p{N}_])/iu.exec(
        keyLine,
      );
    if (!inSolutions && inlineKey && current) {
      current.keys.add(inlineKey[1].toUpperCase());
      const reason = keyLine
        .slice(inlineKey.index + inlineKey[0].length)
        .replace(/^[\s*\])}.|:—–-]+/, "");
      if (reason) current.notes.push(reason);
      continue;
    }
    if (
      /^(?:Answer\s*Key|Đáp án|答案|参考答案|Phân tích sư phạm)/iu.test(
        line.replace(/^[-*]\s*/, ""),
      ) &&
      !inSolutions
    ) {
      flush();
      inSolutions = true;
      context = [];
      continue;
    }
    if (inSolutions) {
      const value = clean(line).replace(/^[-*•]\s*/, "");
      if (
        /^\**\s*(?:(?:đáp\s*án|phân\s*tích).*?(?:phần\s*\d+|section\s*\d+)|section\s*\d+.*?(?:reading|listening)|(?:reading|listening)\s+comprehension\s+key)\b/iu.test(
          value,
        ) &&
        /(?:reading|listening|đọc|nghe|听|阅)/iu.test(value)
      ) {
        keyKind = /listen|nghe|听/iu.test(value) ? "script" : "reading";
        solutionLabel = undefined;
        continue;
      }
      const prefixScoped =
        /^\**\s*(Reading|Listening|Đọc|Nghe)\s+(?:Question|Câu(?: hỏi)?|Q)\s*0*(\d+(?:\.\d+)?)\s*[:：]\s*(?:(?:Correct\s*(?:Answer|Option)|Đáp án(?: đúng)?|答案)\s*[:：]?\s*)?(?:Option\s+)?\[?([A-H])(?![\p{L}\p{N}_])\]?\s*(.*)$/iu.exec(
          value,
        );
      if (prefixScoped) {
        const targetKind = /listen|nghe/iu.test(prefixScoped[1]) ? "script" : "reading";
        const qNum = number(prefixScoped[2]);
        solutionLabel = qNum;
        keyKind = targetKind;
        const entry = scopedKeys[targetKind].get(qNum) ?? { values: new Set(), notes: [] };
        entry.values.add(prefixScoped[3].toUpperCase());
        if (prefixScoped[4]?.trim()) entry.notes.push(clean(prefixScoped[4]));
        scopedKeys[targetKind].set(qNum, entry);
        continue;
      }
      const numberedCorrect =
        /^0*(\d+(?:\.\d+)?)\s*[.)、]\s*(?:Correct\s*(?:Option|Answer)?|正确(?:选项|答案)|Đáp\s*án\s*(?:đúng)?)\s*[:：]?\s*(?:Option\s+)?\[?([A-H])(?![\p{L}\p{N}_])\]?[.)。]?\s*(.*)$/iu.exec(
          value,
        );
      if (numberedCorrect) {
        solutionLabel = number(numberedCorrect[1]);
        addKey(solutionLabel, numberedCorrect[2].toUpperCase(), numberedCorrect[3]);
        continue;
      }
      const rowKeys = [
        ...value.matchAll(
          /(?:^|[|;]\s*)(?:Q\s*)?(\d+(?:\.\d+)?)\s*[:.)]\s*([A-H])(?![\p{L}\p{N}_])([^|]*)/giu,
        ),
      ];
      if (rowKeys.length > 1) {
        for (const match of rowKeys)
          addKey(match[1], match[2].toUpperCase(), match[3]);
        solutionLabel = undefined;
        continue;
      }
      const labelled =
        /^(?:Question|Câu(?: hỏi)?|Q)\s*(\d+(?:\.\d+)?)(?:\s*[^:：]*?)?[:：]\s*(.*)/iu.exec(
          value,
        );
      if (
        labelled &&
        !/^(?:Question|Câu(?: hỏi)?|Q)\s*\d+\s*[-–]\s*\d+/iu.test(value)
      ) {
        solutionLabel = number(labelled[1]);
        if (!activeKeys().has(solutionLabel))
          activeKeys().set(solutionLabel, { values: new Set(), notes: [] });
        const correct =
          /^(?:(?:Correct\s*(?:Answer|Option)|Đáp án(?: đúng)?|答案)\s*[:：]?\s*)?(?:Option\s+)?\[?([A-H])(?![\p{L}\p{N}_])\]?\s*(.*)/iu.exec(
            labelled[2],
          );
        if (correct)
          addKey(solutionLabel, correct[1].toUpperCase(), correct[2]);
        else if (labelled[2]) activeKeys().get(solutionLabel).notes.push(labelled[2]);
        continue;
      }
      const followingKey =
        /^(?:Correct\s*(?:Answer|Option)|Đáp án(?: đúng)?|正确答案)\s*[:：]?\s*(?:Option\s+)?\[?([A-H])(?![\p{L}\p{N}_])\]?\s*[:：]?\s*(.*)/iu.exec(
          value,
        );
      if (followingKey && solutionLabel) {
        addKey(solutionLabel, followingKey[1].toUpperCase(), followingKey[2]);
        continue;
      }
      const explicit =
        /^(?:Question|Câu(?: hỏi)?|Q)\s*(\d+(?:\.\d+)?)\s*(?:\([^)]*\))?\s*[:：.)-]\s*(?:(?:Correct Answer|Đáp án(?: đúng)?|答案)\s*[:：]\s*)?([A-H])(?![\p{L}\p{N}_])(.*)$/iu.exec(
          value,
        );
      if (explicit) {
        solutionLabel = number(explicit[1]);
        addKey(solutionLabel, explicit[2].toUpperCase(), explicit[3]);
        continue;
      }
      const promptContent =
        /^(?:[-*•]\s*)?(?:\*\*|\*)?(?:Nội dung|Prompt|Question|Đề bài)(?:\*\*|\*)?\s*[:：]\s*(.*)$/iu.exec(
          value,
        );
      if (promptContent && solutionLabel && activeKeys().has(solutionLabel)) {
        const promptText = clean(promptContent[1]).replace(/^[*_~`"']+|[*_~`"']+$/g, "").trim();
        if (promptText.length >= 10) {
          promptKeys.set(promptText, activeKeys().get(solutionLabel));
        }
      }
      for (const match of value.matchAll(
        /(?:^|[|;]\s*)(?:Q\s*)?(\d+(?:\.\d+)?)\s*[:.)]\s*([A-H])(?![\p{L}\p{N}_])([^|]*)/giu,
      ))
        addKey(
          match[1],
          match[2].toUpperCase(),
          match[3].replace(/^\s*[—–-]\s*/, ""),
        );
      const ranged =
        /^(?:Câu(?: hỏi)?|Question|Q)\s*0*(\d+)(?:\s*[-–]\s*0*(\d+))?(?:\s*\([^)]*\))?\s*[:：]\s*(.+)/iu.exec(
          value,
        );
      if (ranged)
        notes.push({
          first: +ranged[1],
          last: +(ranged[2] ?? ranged[1]),
          text: ranged[3],
        });
      else if (solutionLabel && value)
        activeKeys().get(solutionLabel)?.notes.push(value);
      continue;
    }
    if (modelDepth) continue;
    if (/^provenance\s*:\s*`?\[provenance:/iu.test(line)) continue;
    if (
      sectionKind === "writing" &&
      /^(?:[-*]\s*)?\*{0,2}(?:tiêu chí (?:chấm điểm|đánh giá)(?:\s*\([^)]*\))?|assessment rubric|scoring rubric|evaluation rubric|quality criteria|khung tiêu chí|băng điểm|评分基准|评分标准)\s*[:：]\*{0,2}/iu.test(
        line,
      )
    ) {
      flush();
      inWritingRubric = true;
      continue;
    }
    if (inWritingRubric) {
      if (/^(?:[-*]\s*)?(?:(?:writing\s+)?(?:task\s+)?prompt|task description|đề bài viết(?:\s+luận)?|写作任务)\s*[:：]/iu.test(line)) inWritingRubric = false;
      else continue;
    }
    if (sectionKind === "speaking" && /^\d+[.)]\s*model band 5 candidate defen[cs]e strategy\s*[:：]/iu.test(line)) {
      flush();
      inCandidateDefense = true;
      continue;
    }
    if (sectionKind === "speaking" && /^candidate discourse prompt\s*[:：]/iu.test(line)) {
      flush();
      inCandidateDefense = false;
      current = { sourceNumber: `task-${index}`, prompt: line, options: [], keys: new Set(), notes: [], section, sectionKind, line: index + 1 };
      continue;
    }
    if (sectionKind === "speaking" && /^(?:(?:lead\s+)?examiner\s+inquiry|examiner\s+(?:prompt\s+)?\d+|defen[cs]e\s+question\s+\d+)\s*[:：]/iu.test(line)) {
      flush();
      inCandidateDefense = false;
      current = { sourceNumber: `task-${index}`, prompt: line, options: [], keys: new Set(), notes: [], section, sectionKind, line: index + 1 };
      continue;
    }
    if (sectionKind === "speaking" && /^\*?(?:candidate\s+defen[cs]e|candidate\s+c2\s+academic\s+model\s+defen[cs]e|candidate\s+model\s+answer\s+\d+|candidate\s+response\s+\d+)\s*[:：]/iu.test(line)) {
      flush();
      inCandidateDefense = true;
      continue;
    }
    if (inCandidateDefense) continue;
    if (sectionKind === "writing" && /^\*(?:model solution & key analytical principles|model response & key points|lời giải mẫu & các luận điểm cốt lõi)\s*[:：]\*\s*$/iu.test(line)) {
      flush();
      modelDepth = 6;
      context = [];
      continue;
    }
    const arrowIndex = line.indexOf("$\\rightarrow$"),
      arrowAnswer =
        arrowIndex >= 0 ? line.slice(arrowIndex + "$\\rightarrow$".length) : "";
    if (arrowIndex >= 0) line = line.slice(0, arrowIndex).trim();
    if (
      /model\s*(?:writing|essay|response)|benchmark candidate oral response|bài luận mẫu|范文/iu.test(
        line,
      )
    ) {
      flush();
      modelDepth = 6;
      context = [];
      continue;
    }
    if (
      /^(?:[-*]\s*)?(?:(?:lead\s+)?examiner\s+inquiry|writing task prompt|task prompt|task description|examiner.*prompt|đề bài viết(?:\s+luận)?|写作任务)(?:\s*[（(][^）)]*[）)])?\s*[:：]/iu.test(
        line,
      )
    ) {
      if (current && sectionKind === "writing" && /^hướng dẫn thực hiện\s*[:：]/iu.test(current.prompt) && /^đề bài viết\s+luận\s*[:：]/iu.test(line)) {
        current.prompt += `\n${line}`;
        continue;
      }
      flush();
      current = {
        sourceNumber: `task-${index}`,
        prompt: line.replace(/^[-*]\s*/, ""),
        options: [],
        keys: new Set(),
        notes: [],
        section,
        sectionKind: sectionKind === "speaking" ? "speaking" : "writing",
        line: index + 1,
      };
      continue;
    }
    const qLine = line
      .replace(/^[-*]\s+(?=Item\s+\d)/iu, "")
      .replace(sectionKind === "script" ? /^Listening\s+(?=Question\s+\d)/iu : /$^/u, "")
      .replace(/^第\s*(\d+(?:\.\d+)?)\s*题/u, "$1");
    const q =
      /^(?:(?:Question|Item|Câu hỏi|Câu|题目|问题|Q)\s*)?(\d+(?:\.\d+)?)(?:\s*[（(][^）)]*[）)])?\s*(?:[.):：](?!\d)|[–—-])\s*(.*)$/iu.exec(
        qLine,
      );
    if (q) {
      flush();
      capturePassage();
      let prompt = q[2].replace(/^Q\d+\s*\([^)]*\)\s*[:：]\s*/i, "");
      current = {
        sourceNumber: number(q[1]),
        prompt,
        options: [],
        keys: new Set(),
        notes: [],
        passageId,
        section,
        sectionNumber,
        sectionKind,
        line: index + 1,
      };
      const inline = /\(\s*A[.)]\s*([\s\S]*?)\)/.exec(prompt);
      if (inline) {
        const values = inline[0].slice(1, -1);
        for (const match of values.matchAll(
          /([A-H])[.)]\s*([\s\S]*?)(?=\s*\/\s*[A-H][.)]|$)/g,
        ))
          current.options.push(option(match[2], match[1]));
        current.prompt = prompt
          .replace(inline[0], "")
          .replace(/\s{2,}/g, " ")
          .trim();
      }
      const wordOptions =
        /\(Options:\s*([^)]*?)\s*[-–]\s*Correct:\s*([^)]*?)\)/iu.exec(prompt);
      if (wordOptions) {
        const words = wordOptions[1]
          .split(",")
          .map((value) => clean(value).replace(/\*/g, "").trim());
        current.options = words.map((text, index) => ({
          id: String.fromCharCode(65 + index),
          text,
        }));
        const key = current.options.find(
          (value) => value.text === wordOptions[2].replace(/\*/g, "").trim(),
        );
        if (key) current.keys.add(key.id);
        current.prompt = prompt.replace(wordOptions[0], "").trim();
      }
      if (arrowAnswer) captureArrowAnswer(current, arrowAnswer);
      continue;
    }
    if (arrowAnswer && current) captureArrowAnswer(current, arrowAnswer);
    const opt =
      /^(?:[-+•]\s*)?(?:\[([A-H])\]|([A-H])[.)．、:：])\s+(.+)$/u.exec(line);
    if (opt && current) {
      const value = option(opt[3], opt[1] ?? opt[2]);
      current.options.push(value);
      if (value.correct) current.keys.add(value.id);
      continue;
    }
    if (/^[-*]?\s*(?:\(Các câu từ Q|Các câu từ Q)/iu.test(line)) {
      issues.push({ code: "SOURCE_OUTLINE_INCOMPLETE", line: index + 1 });
      continue;
    }
    if (!current && line && !/^---+$/.test(line) && ["writing", "speaking"].includes(sectionKind)) {
      current = { sourceNumber: `task-${index}`, prompt: line, options: [], keys: new Set(), notes: [], section, sectionKind, line: index + 1 };
      continue;
    }
    if (current && line && !/^---+$/.test(line)) {
      if (current.options.length) current.options.at(-1).text += "\n" + line;
      else current.prompt += "\n" + line;
    } else if (
      line &&
      !/^---+$/.test(line) &&
      !["writing", "speaking"].includes(sectionKind)
    )
      context.push(line);
  }
  flush();
  const frequency = new Map();
  for (const item of candidates)
    frequency.set(
      item.sourceNumber,
      (frequency.get(item.sourceNumber) ?? 0) + 1,
    );
  const questions = [];
  for (const item of candidates) {
    const cleanItemPrompt = clean(item.prompt).replace(/^[*_~`"']+|[*_~`"']+$/g, "").trim();
    const promptAnswer = promptKeys.get(cleanItemPrompt);
    const scopedAnswer = scopedKeys[item.sectionKind]?.get(item.sourceNumber);
    const scopedUnique = scopedAnswer && candidates.filter(other => other.sourceNumber === item.sourceNumber && other.sectionKind === item.sectionKind).length === 1;
    const answer = promptAnswer ?? (scopedUnique ? scopedAnswer : keys.get(item.sourceNumber));
    const sameNumber = candidates.filter(other => other.sourceNumber === item.sourceNumber);
    const shared = sharedKeySections && sameNumber.length === 2 && sameNumber.every(other =>
      other.sectionNumber && sharedKeySections.includes(number(other.sectionNumber)) && other.prompt === item.prompt &&
      JSON.stringify(other.options.map(({ id, text }) => ({ id, text }))) === JSON.stringify(item.options.map(({ id, text }) => ({ id, text })))
    ) && new Set(sameNumber.map(other => other.sectionNumber)).size === 2;
    if ((promptAnswer || scopedUnique || frequency.get(item.sourceNumber) === 1 || shared) && answer)
      for (const key of answer.values) item.keys.add(key);
    const choices = item.options.map(({ id, text }) => ({
      id,
      text: text.trim(),
    }));
    const label = `${item.section}:${item.sourceNumber}`;
    if (!choices.length && item.prompt.trim()) {
      subjectiveTasks.push({
        kind:
          item.sectionKind === "speaking"
            ? "speaking"
            : item.sectionKind === "writing"
              ? "writing"
              : "written-response",
        sourceNumber: item.sourceNumber,
        prompt: withoutInlineAnswer(item.prompt),
        ...(item.passageId ? { passageId: item.passageId } : {}),
        assessed: false,
      });
      continue;
    }
    if (item.keys.size > 1) {
      issues.push({
        code: "CONFLICTING_KEY",
        question: label,
        line: item.line,
      });
      continue;
    }
    const correctOption = [...item.keys][0];
    if (
      choices.length >= 2 &&
      choices.length <= 8 &&
      new Set(choices.map((choice) => choice.id)).size === choices.length &&
      choices.every((choice) => choice.text) &&
      !correctOption
    ) {
      subjectiveTasks.push({
        kind: "ungraded-choice",
        sourceNumber: item.sourceNumber,
        prompt: item.prompt.trim(),
        options: choices,
        ...(item.passageId ? { passageId: item.passageId } : {}),
        assessed: false,
      });
      issues.push({ code: "MISSING_KEY", question: label, line: item.line });
      continue;
    }
    if (
      choices.length < 2 ||
      choices.length > 8 ||
      new Set(choices.map((choice) => choice.id)).size !== choices.length ||
      choices.some((choice) => !choice.text) ||
      !choices.some((choice) => choice.id === correctOption)
    ) {
      issues.push({
        code: "INCOMPLETE_ITEM",
        question: label,
        line: item.line,
      });
      continue;
    }
    const matchingNotes = notes
      .filter(
        (note) =>
          +item.sourceNumber >= note.first && +item.sourceNumber <= note.last,
      )
      .map((note) => note.text);
    const rationale =
      [...item.notes, ...(answer?.notes ?? []), ...matchingNotes]
        .filter(Boolean)
        .join("\n")
        .trim() || null;
    if (!rationale)
      issues.push({ code: "RATIONALE_NOT_AUTHORED", question: label });
    questions.push({
      id: `${id}-q${questions.length + 1}`,
      sourceNumber: item.sourceNumber,
      prompt: item.prompt.trim(),
      options: choices,
      correctOption,
      rationale,
      ...(item.passageId ? { passageId: item.passageId } : {}),
      skill: item.sectionKind === "script" ? "text-script" : "reading",
    });
  }
  const adaptiveComplete=declaredQuestionCount===100&&questions.length===100&&new Set(questions.map(question=>question.sourceNumber)).size===100&&questions.every(question=>Number.isInteger(+question.sourceNumber)&&+question.sourceNumber>=1&&+question.sourceNumber<=100);
  if(adaptiveComplete){questions.sort((a,b)=>+a.sourceNumber-+b.sourceNumber);for(let index=issues.length-1;index>=0;index--)if(issues[index].code==='SOURCE_OUTLINE_INCOMPLETE')issues.splice(index,1);}
  else if(declaredQuestionCount===100&&questions.length>=100)issues.push({code:'ADAPTIVE_ITEM_NUMBERS_INCOMPLETE'});
  if (
    declaredQuestionCount &&
    questions.length < declaredQuestionCount &&
    !issues.some((issue) => issue.code === "SOURCE_OUTLINE_INCOMPLETE")
  )
    issues.push({ code: "SOURCE_OUTLINE_INCOMPLETE" });
  if (!questions.length) issues.push({ code: "NO_COMPLETE_OBJECTIVE_ITEMS" });
  const prompts = [...questions, ...subjectiveTasks]
      .map((question) => question.prompt)
      .join(" "),
    han = (prompts.match(/\p{Script=Han}/gu) ?? []).length;
  const vietnamese = (
    prompts.match(/[ăâđêôơưàáảãạằắẳẵặầấẩẫậềếểễệồốổỗộờớởỡợừứửữựỳýỷỹỵ]/giu) ?? []
  ).length;
  const language =
    han > prompts.length * 0.15
      ? "zh"
      : vietnamese > prompts.length * 0.015
        ? "vi"
        : "en";
  const band =
    /HSK\s*([1-9](?:\s*[-–]\s*[1-9])?)/i.exec(title)?.[0] ??
    /\b[ABC][12]\b/.exec(title)?.[0] ??
    (language === "zh" ? "HSK7-9" : language === "vi" ? "VSTEP6" : "C2");
  const minutes =
    /(?:time(?: allocated)?|thời gian(?: làm bài)?)\s*[:：]\s*(\d{1,3})\s*(?:minutes?|phút)/iu.exec(
      clean(raw.slice(0, 2000)),
    )?.[1];
  const incomplete = issues.some((issue) =>
    [
      "SOURCE_OUTLINE_INCOMPLETE",
      "INCOMPLETE_ITEM",
      "CONFLICTING_KEY",
      "MISSING_KEY",
      "ADAPTIVE_ITEM_NUMBERS_INCOMPLETE",
    ].includes(issue.code),
  );
  const form = {
    id,
    sourcePath,
    sourceHash,
    sourceStartLine: start + 1,
    sourceEndLine: end,
    title,
    language,
    level: band,
    status:
      questions.length || subjectiveTasks.length
        ? incomplete
          ? "partial"
          : "ready"
        : "unavailable",
    durationSeconds: minutes
      ? Math.min(10800, Math.max(60, +minutes * 60))
      : Math.min(10800, Math.max(600, questions.length * 90)),
    timingBasis: minutes ? "source" : "practice-policy-v1",
    ...(declaredQuestionCount ? { declaredQuestionCount } : {}),
    ...(adaptiveComplete?{adaptive:{version:'three-stage-practice-v1',stages:[{questionCount:30,advanceCorrect:18},{questionCount:40,advanceCorrect:32},{questionCount:30,advanceCorrect:null}]},language:'trilingual',level:'A1-C2 / HSK1-9'}:{}),
    questions,
    passages: passages.filter((passage) =>
      [...questions, ...subjectiveTasks].some(
        (question) => question.passageId === passage.id,
      ),
    ),
    subjectiveTasks: subjectiveTasks.map((task, index) => ({
      id: `${id}-task${index + 1}`,
      ...task,
    })),
    solutionMarkdown: raw,
    issues,
    provenance: {
      kind: "AI-SYNTHESIZED",
      independentlyCalibrated: false,
      compilerVersion: "testbank-v1",
    },
  };
  return { ...form, revision: sha(JSON.stringify(form)) };
}

export function parseTestbankMarkdown(text, { sourcePath }) {
  if (
    !/^testbank-[^\\/\u0000]+\.md$/i.test(sourcePath.split("/").at(-1)) ||
    sourcePath.includes("..")
  )
    throw Error("Invalid source path");
  const sourceHash = sha(text),
    lines = text.replace(/^\uFEFF/, "").split(/\r?\n/),
    candidates = [];
  for (let index = 0; index < lines.length; index++) {
    const head = heading(lines[index]);
    if (head && formHeading(clean(head[2])))
      candidates.push({ index, depth: head[1].length, title: clean(head[2]) });
  }
  const depth = Math.min(...candidates.map((item) => item.depth));
  const boundaries = candidates.filter((item) => item.depth === depth),
    issues = [];
  if (
    !boundaries.length &&
    /adaptive-placement-suite-100q\.md$/i.test(sourcePath)
  )
    boundaries.push({ index: 0, title: "Adaptive source practice", depth: 1 });
  if (!boundaries.length)
    issues.push({ code: "NO_FORM_BOUNDARIES", sourcePath });
  const occurrences = new Map();
  const forms = boundaries.map((item, index) => {
    const count = (occurrences.get(item.title) ?? 0) + 1;
    occurrences.set(item.title, count);
    return parseForm(
      lines,
      item.index,
      boundaries[index + 1]?.index ?? lines.length,
      sourcePath,
      sourceHash,
      item.title + ":" + count,
      /adaptive-placement-suite-100q\.md$/i.test(sourcePath) ? 100 : undefined,
    );
  });
  return { forms, issues };
}

export async function buildTestbankIndex({ sourceRoot, outputRoot }) {
  sourceRoot = resolve(sourceRoot);
  outputRoot = resolve(outputRoot);
  if (outputRoot === sourceRoot || outputRoot.startsWith(sourceRoot + sep))
    throw Error("Output must be outside read-only sources");
  const sources = [],
    forms = [],
    issues = [];
  async function walk(directory) {
    for (const name of (await readdir(directory)).sort()) {
      const path = join(directory, name),
        info = await lstat(path);
      if (info.isSymbolicLink()) throw Error("Refuse symbolic source entry");
      if (info.isDirectory()) {
        await walk(path);
        continue;
      }
      if (!info.isFile() || !/^testbank-.*\.md$/i.test(name)) continue;
      if (info.size > 8 * 1024 * 1024)
        throw Error("Testbank source exceeds size limit");
      const sourcePath = relative(sourceRoot, path).replaceAll("\\", "/"),
        text = await readFile(path, "utf8");
      const parsed = parseTestbankMarkdown(text, { sourcePath });
      forms.push(...parsed.forms);
      issues.push(...parsed.issues);
      sources.push({
        sourcePath,
        sha256: sha(text),
        bytes: info.size,
        forms: parsed.forms.length,
      });
    }
  }
  await walk(sourceRoot);
  if (!sources.length || !forms.length)
    throw Error("No source-backed testbank forms found");
  const revision = sha(
    JSON.stringify({
      sources: sources.map((source) => [source.sourcePath, source.sha256]),
      forms: forms.map((form) => [form.id, form.revision]),
      issues,
    }),
  );
  await mkdir(join(outputRoot, "forms"), { recursive: true });
  const summaries = [];
  for (const form of forms) {
    const bytes = JSON.stringify(form) + "\n",
      path = join(outputRoot, "forms", `${form.id}.${form.revision}.json`);
    try {
      await writeFile(path, bytes, { flag: "wx" });
    } catch (error) {
      if (error.code !== "EEXIST") throw error;
      if ((await readFile(path, "utf8")) !== bytes)
        throw Error("Immutable testbank form conflict");
    }
    const {
      questions,
      passages,
      subjectiveTasks,
      solutionMarkdown,
      ...summary
    } = form;
    summaries.push({
      ...summary,
      questionCount: questions.length,
      passageKinds: [...new Set(passages.map((passage) => passage.kind))],
      subjectiveTaskCount: subjectiveTasks.length,
      contentSha256: sha(bytes),
    });
  }
  const catalog = {
    schemaVersion: 1,
    compilerVersion: "testbank-v1",
    revision,
    sources,
    forms: summaries,
    issues,
  };
  const path = join(outputRoot, "index.json"),
    temporary = path + "." + process.pid + ".tmp";
  for(const source of sources)if(sha(await readFile(join(sourceRoot,source.sourcePath)))!==source.sha256)throw Error('Source changed during compilation: '+source.sourcePath);
  await writeFile(temporary, JSON.stringify(catalog) + "\n", { flag: "wx" });
  await rename(temporary, path);
  return {
    revision,
    sources: sources.length,
    forms: forms.length,
    playable: forms.filter((form) => form.status !== "unavailable").length,
    questions: forms.reduce((total, form) => total + form.questions.length, 0),
    unrecognizedSources: issues
      .filter((issue) => issue.code === "NO_FORM_BOUNDARIES")
      .map((issue) => issue.sourcePath),
  };
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(resolve(process.argv[1])).href
) {
  const root = resolve(fileURLToPath(new URL("..", import.meta.url)));
  console.log(
    JSON.stringify(
      await buildTestbankIndex({
        sourceRoot: process.argv[2] ?? resolve(root, "../../TaiLieu"),
        outputRoot: resolve(root, "data/testbank"),
      }),
    ),
  );
}
