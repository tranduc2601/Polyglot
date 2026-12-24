import type { ContentLesson } from "../content-types.js";
import type { WritingTier } from "../../../packages/contracts/learning-unit.js";
import { writingTask } from "./writing-progression.js";

const l = (vi: string, en: string, zh: string) => ({ vi, en, zh });
const authored: Record<
  string,
  {
    tier: Exclude<WritingTier, "paragraph">;
    targets: string[];
    translation: Record<string, string>;
  }
> = {
  "en-introductions": {
    tier: "glyph",
    targets: ["I", "a", "L"],
    translation: l(
      "Xin chào. Tôi là học sinh/sinh viên. Tên tôi là Lan.",
      "Hello. I am a student. My name is Lan.",
      "你好。我是一名学生。我叫兰。",
    ),
  },
  "en-greetings": {
    tier: "word",
    targets: ["hello", "name"],
    translation: l(
      "Xin chào. Bạn tên là gì? Tên tôi là Lan. Rất vui được gặp bạn.",
      "Hello. What is your name? My name is Lan. Nice to meet you.",
      "你好。你叫什么名字？我叫兰。很高兴见到你。",
    ),
  },
  "en-routine": {
    tier: "sentence",
    targets: ["I read a book at night."],
    translation: l(
      "Tôi thức dậy lúc bảy giờ. Tôi học tiếng Anh vào buổi sáng. Tôi đọc sách vào buổi tối.",
      "I wake up at seven. I study English in the morning. I read a book at night.",
      "我七点起床。我早上学英语。我晚上看书。",
    ),
  },
  "en-questions": {
    tier: "sentence",
    targets: ["Where do you live?"],
    translation: l(
      "Bạn sống ở đâu? Tôi sống ở Hà Nội. Bạn học gì? Tôi học tiếng Anh.",
      "Where do you live? I live in Hanoi. What do you study? I study English.",
      "你住在哪里？我住在河内。你学什么？我学英语。",
    ),
  },
  "zh-greetings": {
    tier: "glyph",
    targets: ["你", "我", "好"],
    translation: l(
      "Xin chào. Tôi tên là Tiểu Minh. Rất vui được làm quen với bạn.",
      "Hello. My name is Xiaoming. I am very pleased to meet you.",
      "你好。我叫小明。很高兴认识你。",
    ),
  },
  "zh-identity": {
    tier: "word",
    targets: ["学生", "老师"],
    translation: l(
      "Tôi là học sinh/sinh viên. Bạn là giáo viên phải không? Tôi không phải là giáo viên.",
      "I am a student. Are you a teacher? I am not a teacher.",
      "我是学生。你是老师吗？我不是老师。",
    ),
  },
  "zh-characters": {
    tier: "glyph",
    targets: ["人", "口", "日"],
    translation: l(
      "Người. Miệng. Ngày/mặt trời. Một người. Một cái miệng. Một ngày.",
      "Person. Mouth. Day/sun. One person. One mouth. One day.",
      "人。口。日。一个人。一张口。一天。",
    ),
  },
};

export function withFoundationWriting(lesson: ContentLesson): ContentLesson {
  const plan = authored[lesson.id];
  if (!plan || lesson.unit) return lesson;
  const language = lesson.audioLocale.startsWith("zh") ? "zh" : "en";
  return {
    ...lesson,
    version: lesson.version + 1,
    unit: {
      band: "Foundation",
      objectives: [
        l(
          "Hiểu và đọc lại mẫu ngắn của bài.",
          "Understand and read the lesson's short model.",
          "理解并朗读本课的简短范例。",
        ),
        l(
          "Viết rõ các chữ, từ hoặc câu được chọn.",
          "Write the selected characters, words or sentence clearly.",
          "清楚地书写所选字母、汉字、词语或句子。",
        ),
      ],
      readingTranslation: plan.translation,
      teachingPoints: [
        {
          title: l("Hiểu cách dùng", "How to use it", "理解用法"),
          explanation: lesson.explanation,
          examples: [{ text: lesson.text, translation: plan.translation }],
        },
      ],
      pronunciation: lesson.vocabulary.map((word) => ({
        text: word.term,
        ...(word.pinyin ? { pinyin: word.pinyin } : {}),
        guide: l(
          `Nghe “${word.term}”, sau đó đọc chậm và đối chiếu lại với mẫu.`,
          `Listen to “${word.term}”, say it slowly, then compare with the model.`,
          `先听“${word.term}”，再慢读并与示范比较。`,
        ),
      })),
      tasks: [
        ...plan.targets.map((model, index) =>
          writingTask(
            index === 0
              ? `${lesson.id}-writing`
              : `${lesson.id}-writing-choice-${index + 1}`,
            plan.tier,
            model,
            language,
          ),
        ),
        {
          id: `${lesson.id}-speaking`,
          kind: "speaking",
          prompt: l(
            "Nghe rồi đọc lại mẫu ngắn. Ghi âm để nghe và luyện lại những chỗ còn vấp.",
            "Listen and read the short model aloud. Record yourself, listen back and retry difficult parts.",
            "先听再朗读简短范例，录音回听并重练不顺的部分。",
          ),
          model: lesson.text,
          minLength: 1,
          maxLength: 100,
          lengthUnit: language === "zh" ? "characters" : "words",
          rubric: [
            l(
              "Đọc đủ các từ trong mẫu.",
              "Read all the words in the model.",
              "读出范例中的全部词语。",
            ),
            l(
              "Nghe lại và tìm một chỗ cần luyện thêm.",
              "Listen back and identify one part to practice.",
              "回听并找出一处需要重练的部分。",
            ),
            l(
              "Đọc lại chỗ đó rồi thu âm một lần nữa.",
              "Practice that part and record again.",
              "重练该部分后再次录音。",
            ),
          ],
        },
      ],
      review: [
        l(
          "Che mẫu và thử nhắc lại ý chính.",
          "Hide the model and recall its meaning.",
          "遮住范例，回忆其意思。",
        ),
        l(
          "Hôm sau viết lại một mục đã luyện trước khi học tiếp.",
          "Next day, rewrite one practiced item before continuing.",
          "第二天先重写一个练过的项目，再继续学习。",
        ),
      ],
      sources: [
        {
          title: "CEFR Companion Volume — teaching reference",
          url: "https://www.coe.int/en/web/common-european-framework-reference-languages/cefr-companion-volume-and-its-language-versions",
        },
      ],
    },
  };
}
