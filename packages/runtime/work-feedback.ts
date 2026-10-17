import { createHash } from "node:crypto";
import type { LearningUnit } from "../contracts/learning-unit.js";
import {
  productiveLength,
  writingTargetMatch,
  type WorkFeedback,
} from "../contracts/productive-work.js";

const localized = (vi: string, en: string, zh: string) => ({ vi, en, zh });
export function workFeedback(input: {
  text: string;
  language: string;
  revision: number;
  task: LearningUnit["tasks"][number];
  pronunciation: LearningUnit["pronunciation"];
  createdAt: string;
}): WorkFeedback {
  const { text, task, language } = input;
  const base = {
    engine: "checks-v1" as const,
    inputRevision: input.revision,
    textHash: createHash("sha256").update(text).digest("hex"),
    createdAt: input.createdAt,
    model: task.model,
    rubric: task.rubric,
  };
  if (
    task.kind === "writing" &&
    task.practiceTier &&
    task.practiceTier !== "paragraph"
  ) {
    const targetMatch = writingTargetMatch(text, task.model);
    return {
      ...base,
      targetMatch,
      focus: [],
      observed: targetMatch.exact
        ? [
            {
              code: "target-exact",
              message: localized(
                "Đã viết khớp mẫu. Hãy che mẫu rồi thử viết lại từ trí nhớ.",
                "Your writing matches the model. Hide it and try again from memory.",
                "书写与范例一致。遮住范例，尝试凭记忆再写一次。",
              ),
            },
          ]
        : [],
      issues: targetMatch.exact
        ? []
        : [
            {
              code: "target-copy",
              evidence: text,
              replacement: task.model,
              message: localized(
                "Chưa khớp mẫu. Kiểm tra từng chữ, chữ hoa, dấu và khoảng trắng.",
                "The copy differs from the model. Check each character, capitalization, diacritics and spaces.",
                "与范例尚有差异，请逐字检查大小写、附加符号和空格。",
              ),
              practice: localized(
                "Đối chiếu hai bản bên dưới, sửa chỗ khác nhau rồi nộp lại.",
                "Compare the two versions below, correct the differences and submit again.",
                "对照下面两种写法，修改差异后再次提交。",
              ),
            },
          ],
    };
  }
  const issues: WorkFeedback["issues"] = [];
  const observed: WorkFeedback["observed"] = [];
  const count = productiveLength(text, task.lengthUnit);
  if (count >= task.minLength && count <= task.maxLength)
    observed.push({
      code: "length",
      message: localized(
        `Bài có ${count} ${task.lengthUnit === "words" ? "từ" : "ký tự"}, trong khoảng ${task.minLength}–${task.maxLength} của bài tập.`,
        `Your response has ${count} ${task.lengthUnit}, within the task's ${task.minLength}–${task.maxLength} range.`,
        `作答长度为${count}${task.lengthUnit === "words" ? "词" : "字"}，符合本题${task.minLength}–${task.maxLength}的要求。`,
      ),
    });
  else
    issues.push({
      code: "length",
      evidence: String(count),
      message: localized(
        `Bài có ${count} ${task.lengthUnit === "words" ? "từ" : "ký tự"}; bài tập yêu cầu ${task.minLength}–${task.maxLength}.`,
        `The response has ${count} ${task.lengthUnit}; this task asks for ${task.minLength}–${task.maxLength}.`,
        `作答长度为${count}，本题要求${task.minLength}–${task.maxLength}。`,
      ),
      practice: localized(
        "Bổ sung ý hoặc rút gọn theo yêu cầu; giữ các chi tiết cụ thể của bạn.",
        "Add ideas or shorten your response to fit the prompt, keeping your own specific details.",
        "按题目要求补充或精简内容，保留自己的具体细节。",
      ),
    });
  if (language === "en") {
    const unquoted = text.replace(
      /"[^"\n]*"|“[^”\n]*”|‘[^’\n]*’|'[^'\n]*'/gu,
      " ",
    );
    for (const match of unquoted.matchAll(
      /(?:^|[.!?]\s*)(I|[Hh]e|[Ss]he|[Ii]t|[Ww]e|[Tt]hey|[Yy]ou)\s+(am|is|are)\b/gu,
    )) {
      const subject = match[1]!,
        verb = match[2]!;
      const expected =
        subject === "I" ? "am" : /^(he|she|it)$/i.test(subject) ? "is" : "are";
      if (verb === expected) continue;
      const evidence = `${subject} ${verb}`,
        replacement = `${subject} ${expected}`;
      issues.push({
        code: "subject-be",
        evidence,
        replacement,
        message: localized(
          `Ở đầu câu này, đổi “${evidence}” thành “${replacement}”. Động từ be phải phù hợp với chủ ngữ.`,
          `At the start of this sentence, change “${evidence}” to “${replacement}”. Match present-tense be to its subject.`,
          `在这个句子的开头，把“${evidence}”改为“${replacement}”。现在时be须与主语一致。`,
        ),
        practice: localized(
          "Viết lại câu rồi đọc thành tiếng: I am; he/she/it is; you/we/they are.",
          "Rewrite the sentence and read it aloud: I am; he/she/it is; you/we/they are.",
          "改写此句并朗读：I am；he/she/it is；you/we/they are。",
        ),
      });
      if (issues.length >= 8) break;
    }
  }
  if (language === "zh") {
    const unquoted = text.replace(
      /“[^”\n]*”|「[^」\n]*」|『[^』\n]*』|"[^"\n]*"/gu,
      " ",
    );
    for (const match of unquoted.matchAll(
      /(?:^|[。！？.!?]\s*)(?:我|你|他|她|我们|你们|他们)(没是|不有)/gu,
    )) {
      const evidence = match[1]!,
        replacement = evidence === "没是" ? "不是" : "没有";
      issues.push({
        code: "zh-negation",
        evidence,
        replacement,
        message: localized(
          `Trong câu này, đổi “${evidence}” thành “${replacement}”: phủ định 是 bằng 不, phủ định 有 bằng 没.`,
          `In this sentence, change “${evidence}” to “${replacement}”: negate 是 with 不 and 有 with 没 in standard modern Mandarin.`,
          `在这个句子中，把“${evidence}”改为“${replacement}”：现代普通话用“不”否定“是”，用“没”否定“有”。`,
        ),
        practice: localized(
          "Viết lại ý của bạn theo cặp mẫu: 我不是老师 / 我没有时间. Đọc rõ bù và méi khi luyện nói.",
          "Rewrite your own idea using these patterns: 我不是老师 / 我没有时间. Read bù and méi clearly when speaking.",
          "参照我不是老师／我没有时间改写自己的句子。口语练习时读清bù和méi。",
        ),
      });
      if (issues.length >= 8) break;
    }
  }
  const target = language === "zh" ? /\p{Script=Han}/u : /[A-Za-z]/u;
  if (!target.test(text))
    issues.push({
      code: "target-language",
      evidence: text.slice(0, 120),
      message: localized(
        "Chưa thấy chữ của ngôn ngữ đang học trong bài nộp.",
        "Your response does not contain letters or characters from the learning language.",
        "作答尚未包含所学语言的文字。",
      ),
      practice: localized(
        "Dùng câu mẫu làm gợi ý, viết lại bằng ngôn ngữ đang học với thông tin của bạn.",
        "Use the model as a guide and rewrite it in the learning language with your own details.",
        "参考范文，用所学语言结合自己的情况重写。",
      ),
    });
  const tokens =
    text
      .normalize("NFKC")
      .toLowerCase()
      .match(language === "zh" ? /\p{Script=Han}/gu : /[\p{L}\p{N}]+/gu) ?? [];
  if (tokens.length >= 10 && new Set(tokens).size <= 2)
    issues.push({
      code: "repetition",
      evidence: text.slice(0, 120),
      message: localized(
        "Bài đang lặp lại rất ít từ hoặc chữ. Số lượng đủ nhưng ý chưa phát triển.",
        "Your response repeats very few words or characters. Length alone does not develop the answer.",
        "作答反复使用极少的词或字，达到长度不代表内容完整。",
      ),
      practice: localized(
        "Đối chiếu yêu cầu và viết ít nhất hai ý khác nhau, có chi tiết cụ thể.",
        "Check the prompt and write at least two distinct ideas with specific details.",
        "对照题目要求，写出至少两个不同的意思并加入具体细节。",
      ),
    });
  const normalized = text.normalize("NFKC").toLowerCase();
  const includes = (term: string) => {
    const value = term.normalize("NFKC").toLowerCase();
    return language === "zh"
      ? normalized.includes(value)
      : new RegExp(
          `(^|[^\\p{L}\\p{N}])${value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}($|[^\\p{L}\\p{N}])`,
          "u",
        ).test(normalized);
  };
  for (const item of input.pronunciation
    .filter((p) => includes(p.text))
    .slice(0, 3))
    observed.push({
      code: `used:${item.text}`,
      message: localized(
        `Bạn đã dùng “${item.text}” trong bài. Hãy đối chiếu cách dùng với ví dụ của bài học.`,
        `Your response includes “${item.text}”. Compare its use with the lesson's examples.`,
        `作答中出现了“${item.text}”。请对照本课例句检查其用法。`,
      ),
    });
  const focus = input.pronunciation
    .filter((p) => !includes(p.text))
    .slice(0, 3);
  return {
    ...base,
    issues,
    observed,
    focus,
  };
}
