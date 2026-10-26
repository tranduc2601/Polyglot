import { createHash } from "node:crypto";
const digest = (text) => createHash("sha256").update(text).digest("hex");
const text = (value) => value.replace(/[*`]/g, "").trim();
const quoted = (value) =>
  value
    .replace(/^[ \t]*>[ \t]?/gm, "")
    .replace(/^"|"$/g, "")
    .trim();
const localized = (value, locale = "vi") => ({ [locale]: value });
const vocabularySupplement = {
  "en-b1-02": [
    ["well-being", "sức khỏe thể chất và tinh thần"],
    ["nutrition", "dinh dưỡng"],
    ["symptom", "triệu chứng"],
    ["allergy", "dị ứng"],
    ["diagnosis", "chẩn đoán"],
    ["chronic", "mạn tính"],
  ],
  "en-b2-02": [
    ["architecture", "kiến trúc"],
    ["ventilation", "thông gió"],
    ["sustainable", "bền vững"],
    ["timber", "gỗ xây dựng"],
    ["carbon", "cacbon"],
    ["craftsmanship", "tay nghề thủ công"],
  ],
  "en-c1-02": [
    ["multilateral", "đa phương"],
    ["consensus", "đồng thuận"],
    ["sanction", "biện pháp trừng phạt"],
    ["sovereignty", "chủ quyền"],
    ["mercantilism", "chủ nghĩa trọng thương"],
    ["alignment", "sự liên kết phe phái"],
  ],
  "en-c2-01": [
    ["consciousness", "ý thức"],
    ["qualia", "đặc tính chủ quan của trải nghiệm"],
    ["substrate", "cơ chất hoặc nền tảng vật chất"],
    ["functionalism", "thuyết chức năng"],
    ["subjectivity", "tính chủ quan"],
    ["enigma", "điều bí ẩn"],
  ],
  "en-ielts-01": [
    ["runoff", "nước chảy tràn bề mặt"],
    ["greywater", "nước thải sinh hoạt không chứa chất thải nhà vệ sinh"],
    ["wetland", "vùng đất ngập nước"],
    ["sedimentation", "sự lắng đọng"],
    ["filtration", "sự lọc"],
    ["reservoir", "hồ hoặc bể chứa nước"],
  ],
  "zh-02-01": [
    ["毛衣", "máoyī", "áo len"],
    ["便宜", "piányi", "rẻ"],
    ["羊毛", "yángmáo", "lông cừu"],
    ["支付", "zhīfù", "thanh toán"],
    ["件", "jiàn", "lượng từ dùng cho áo và sự việc"],
    ["条", "tiáo", "lượng từ dùng cho vật dài"],
  ],
  "zh-04-01": [
    ["气候", "qìhòu", "khí hậu"],
    ["游客", "yóukè", "du khách"],
    ["视野", "shìyě", "tầm nhìn"],
    ["拥挤", "yōngjǐ", "đông đúc, chen chúc"],
    ["行程", "xíngchéng", "lịch trình"],
    ["宁静", "níngjìng", "yên tĩnh"],
  ],
  "zh-07-01": [
    ["制度型开放", "zhìdùxíng kāifàng", "mở cửa mang tính thể chế"],
    ["要素市场化", "yàosù shìchǎnghuà", "thị trường hóa các yếu tố sản xuất"],
    ["系统集成", "xìtǒng jíchéng", "tích hợp hệ thống"],
    ["知识产权", "zhīshi chǎnquán", "quyền sở hữu trí tuệ"],
  ],
  "zh-08-01": [
    ["独善其身", "dú shàn qí shēn", "giữ mình trong sạch"],
    ["兼济天下", "jiān jì tiān xià", "giúp đỡ muôn dân thiên hạ"],
    ["逍遥无待", "xiāo yáo wú dài", "tự do tự tại không phụ thuộc ngoại vật"],
    ["意境", "yìjìng", "ý cảnh, không gian nghệ thuật"],
  ],
};
function section(body, pattern) {
  return (
    body
      .split(/(?=^###\s)/m)
      .find((part) => pattern.test(part.split("\n")[0])) ?? ""
  );
}
function translation(reading, label) {
  const start = new RegExp(`^\\*\\*(?:${label})[^\\n]*\\n`, "mi").exec(reading);
  if (!start) return "";
  const content = reading
    .slice(start.index + start[0].length)
    .split(/^\*\*[^\n]+\*\*/m)[0];
  return quoted(
    content
      .split("\n")
      .filter((line) => /^>/.test(line))
      .join("\n"),
  );
}

export function parsePackagedUnits(markdown, sourcePath, sourceHash) {
  const result = [];
  const units = [...markdown.matchAll(/^## UNIT\s+([^:]+):\s*(.+)$/gm)];
  for (let i = 0; i < units.length; i++) {
    const match = units[i],
      body = markdown.slice(
        match.index,
        units[i + 1]?.index ?? markdown.length,
      );
    const code = match[1].toLowerCase(),
      chinese = code.startsWith("zh-");
    const courseId =
      /\*\*Course ID:\*\*\s*`([^`]+)`/.exec(body)?.[1] ??
      (chinese
        ? `zh-${Number(/zh-(\d+)/.exec(code)?.[1] ?? 7)}`
        : /en-([abc][12])/i.exec(code)?.[0]);
    if (!courseId || !/^(en-[abc][12]|zh-[1-9])$/.test(courseId)) continue;
    let reading = section(body, /reading|bài đọc/i);
    if (!reading && code === "en-ielts-01") {
      const model =
        body.split("**Band 8.5+ Model Report:**")[1]?.split(/^####/m)[0] ?? "";
      reading = `### Reading model report\n${model}`;
    }
    const translations = {
      en: translation(
        reading,
        "English Original|English Aligned Translation|English Translation",
      ),
      vi: translation(
        reading,
        "Vietnamese Aligned Translation|Vietnamese Translation",
      ),
      zh: translation(
        reading,
        "Chinese Original|Chinese Aligned Translation|Chinese Translation",
      ),
    };
    let passage = translations[chinese ? "zh" : "en"];
    if (!passage)
      passage = quoted(
        reading
          .split("\n")
          .filter((line) => /^\s*>/.test(line))
          .join("\n"),
      );
    if (chinese)
      passage = passage
        .split("\n")
        .filter(
          (line) => !/^\s*\([\p{Script=Latin}\s'’:,!?.-]+\)\s*$/u.test(line),
        )
        .join("\n")
        .trim();
    const vocabularySection = section(body, /vocabulary|từ vựng/i);
    const rows = vocabularySection
      .split("\n")
      .filter((line) => /^\|/.test(line))
      .map((line) => line.split("|").slice(1, -1).map(text));
    const vocabulary = [];
    for (const row of rows.slice(2)) {
      const cells = /^\d+$/.test(row[0]) ? row.slice(1) : row;
      if (cells.length < 4 || !cells[0]) continue;
      vocabulary.push(
        chinese
          ? {
              term: cells[0],
              pinyin: cells[1],
              meaning: {
                vi: cells[3],
                ...(cells[4] ? { en: cells[4] } : {}),
                zh: cells[0],
              },
            }
          : {
              term: cells[0],
              meaning: {
                vi: cells[2],
                en: cells[3],
                ...(cells[4] ? { zh: cells[4] } : {}),
              },
            },
      );
    }
    if (!vocabulary.length) {
      for (const entry of vocabularySupplement[code] ?? [])
        vocabulary.push(
          chinese
            ? {
                term: entry[0],
                pinyin: entry[1],
                meaning: { vi: entry[2], zh: entry[0] },
              }
            : { term: entry[0], meaning: { vi: entry[1] } },
        );
    }
    if (passage.length < 12 || !vocabulary.length) continue;
    const id = `vault-${courseId}-${code.replace(/^(en|zh)-/, "")}-${digest(body).slice(0, 10)}`;
    const questions = [];
    const assessment = section(body, /assessment|questions|kiểm tra/i);
    for (const block of assessment.split(
      /(?=^\d+\.\s+\*\*(?:Choice|Typing))/m,
    )) {
      const prompt = /\*Prompt:\*\s*(.+)/.exec(block)?.[1];
      const rawAnswer = /\*Answer:\*\s*(.+)/.exec(block)?.[1];
      if (!prompt || !rawAnswer) continue;
      const options = [...block.matchAll(/^\s*-\s+[ABCD]\.\s+(.+)$/gm)].map(
        (item) => text(item[1]),
      );
      const answer = text(rawAnswer.replace(/^[ABCD]\.\s+/, ""));
      if (options.length === 4 && options.includes(answer))
        questions.push({
          prompt: text(prompt),
          options,
          answer,
          type: "choice",
          skill: "reading",
          feedback: text(/\*Feedback:\*\s*(.+)/.exec(block)?.[1] ?? ""),
        });
      else if (!options.length && !answer.includes(","))
        questions.push({
          prompt: text(prompt),
          answer,
          type: "typing",
          skill: "typing",
          feedback: text(/\*Feedback:\*\s*(.+)/.exec(block)?.[1] ?? ""),
        });
    }
    // Source vocabulary supplies real practice even when a dossier only outlines its assessment.
    for (const word of vocabulary) {
      if (questions.length >= 10) break;
      questions.push({
        prompt: `Gõ từ trong bài tương ứng với nghĩa: ${word.meaning.vi}`,
        answer: word.term,
        type: "typing",
        skill: "typing",
        feedback: `${word.term}: ${word.meaning.vi}`,
      });
    }
    const titleBlock = section(body, /metadata/i);
    const headingTitle = text(match[2]);
    const title = {
      vi:
        /\*Tiếng Việt:\*\s*(.+)/.exec(titleBlock)?.[1]?.trim() ?? headingTitle,
      ...(/\*English:\*\s*(.+)/.exec(titleBlock)?.[1]?.trim()
        ? { en: /\*English:\*\s*(.+)/.exec(titleBlock)[1].trim() }
        : {}),
      ...(/\*中文:\*\s*(.+)/.exec(titleBlock)?.[1]?.trim()
        ? { zh: /\*中文:\*\s*(.+)/.exec(titleBlock)[1].trim() }
        : {}),
    };
    const band = chinese
      ? `HSK ${courseId.slice(3)}`
      : courseId.slice(3).toUpperCase();
    const level = chinese
      ? Math.min(6, Number(courseId.slice(3)))
      : ["a1", "a2", "b1", "b2", "c1", "c2"].indexOf(courseId.slice(3)) + 1;
    const sourceResourceId = `vault-${digest(`${sourcePath}\n${text(`UNIT ${match[1]}: ${match[2]}`)}\n1`).slice(0, 24)}`;
    const learning = {
      band,
      objectives: [localized(`Đọc và vận dụng từ vựng của bài: ${title.vi}`)],
      readingTranslation: { ...translations, [chinese ? "zh" : "en"]: passage },
      teachingPoints: [],
      pronunciation: [],
      tasks: [],
      review: vocabulary
        .slice(0, 3)
        .map((word) => localized(`${word.term}: ${word.meaning.vi}`)),
      sources: [
        {
          title: `TaiLieu/${sourcePath} — ${match[1]} (${sourceHash.slice(0, 12)})`,
          url: `/api/v1/vault/${sourceResourceId}`,
        },
      ],
    };
    const teaching = section(
      body,
      /teaching points|grammar|ngữ pháp|lượng từ|hán việt/i,
    );
    if (teaching.trim())
      learning.teachingPoints.push({
        title: localized("Ghi chú ngữ pháp từ học liệu"),
        explanation: localized(
          text(teaching.replace(/^###.+\n/, "")).slice(0, 5000),
          "und",
        ),
        examples: [],
      });
    const pronunciation = section(body, /pronunciation|ngữ âm/i);
    if (pronunciation.trim())
      learning.pronunciation.push({
        text: vocabulary[0].term,
        ...(vocabulary[0].pinyin ? { pinyin: vocabulary[0].pinyin } : {}),
        guide: localized(
          text(pronunciation.replace(/^###.+\n/, "")).slice(0, 4000),
          "und",
        ),
      });
    const tasks = section(body, /productive|assessment.*tasks/i);
    for (const kind of ["writing", "speaking"]) {
      const sourceTask = tasks
        .split(/(?=^####\s)/m)
        .find((part) => new RegExp(`^####.*${kind}`, "im").test(part));
      if (!sourceTask) continue;
      const prompt =
        /\*EN:\*\s*(.+)/.exec(sourceTask)?.[1] ??
        /\*VI:\*\s*(.+)/.exec(sourceTask)?.[1];
      const model = quoted(
        sourceTask
          .split("\n")
          .filter((line) => /^\s*>/.test(line))
          .join("\n")
          .trim(),
      );
      if (!prompt || !model) continue;
      learning.tasks.push({
        id: `${id}-${kind}`,
        kind,
        prompt: localized(
          text(prompt),
          /\*EN:\*\s*(.+)/.test(sourceTask) ? "en" : "vi",
        ),
        model,
        minLength: 0,
        maxLength: 2000,
        lengthUnit: chinese ? "characters" : "words",
        rubric: [
          localized("Hoàn thành yêu cầu bài"),
          localized("Dùng từ và cấu trúc phù hợp"),
          localized("Diễn đạt rõ ràng"),
        ],
      });
    }
    if (!learning.tasks.length)
      learning.tasks.push({
        id: `${id}-writing`,
        kind: "writing",
        practiceTier: "paragraph",
        optional: true,
        prompt: localized(
          `Viết 3 câu về chủ đề “${title.vi}”, sử dụng ít nhất 2 từ trong bài.`,
        ),
        model: passage,
        minLength: 0,
        maxLength: 2000,
        lengthUnit: chinese ? "characters" : "words",
        rubric: [
          localized("Đúng chủ đề"),
          localized("Dùng ít nhất 2 từ trong bài"),
          localized("Câu rõ nghĩa"),
        ],
      });
    const lesson = {
      id,
      courseId,
      title,
      skill: "reading",
      level,
      minutes: Number(
        /\*\*(?:Estimated Duration|Duration):\*\*\s*(\d+)/.exec(body)?.[1] ??
          25,
      ),
      position: result.length + 1,
      version: 1,
      text: passage,
      explanation: localized(`Bài học bổ sung từ TaiLieu: ${headingTitle}`),
      vocabulary,
      questions: questions.map((question, n) => ({
        ...question,
        id: `${id}-q${n + 1}`,
      })),
      audioLocale: chinese ? "zh-CN" : "en-US",
      unit: learning,
      provenance: {
        kind: "AI-SYNTHESIZED",
        revision: sourceHash,
        reviewedLocales: [],
        attribution: `TaiLieu/${sourcePath}; source-derived reading/vocabulary; compiler-normalized practice, not a certified exam.`,
      },
      vaultSource: {
        sourcePath,
        sourceHash,
        resourceId: sourceResourceId,
        originalUnit: match[1],
      },
    };
    const normalizedId = `vault-${courseId}-${code.replace(/^(en|zh)-/, "")}-${digest(JSON.stringify(lesson)).slice(0, 10)}`;
    lesson.id = normalizedId;
    lesson.questions = lesson.questions.map((question, n) => ({
      ...question,
      id: `${normalizedId}-q${n + 1}`,
    }));
    lesson.unit.tasks = lesson.unit.tasks.map((task, n) => ({
      ...task,
      id: `${normalizedId}-${task.kind}-${n}`,
    }));
    result.push(lesson);
  }
  return result;
}
