import type {
  Course,
  Lesson,
  Question,
} from "../../packages/contracts/index.js";
import {
  curriculumCourses,
  curriculumLessons,
  zeroStartCourses,
  zeroStartLessons,
  vietnameseCourses,
  vietnameseLessons,
} from "./curriculum/index.js";
import { withWritingProgression } from "./curriculum/writing-progression.js";
import { withFoundationWriting } from "./curriculum/foundation-writing.js";
import { withPhoneticAnnotations } from "./curriculum/phonetic-annotations.js";
import { withCurriculumProvenance } from "./curriculum/provenance.js";
import { curriculumExpansionLessons } from "./curriculum/expansion/index.js";
import { withEditorialClarification } from "./curriculum/editorial-clarifications.js";
import { courseDescription } from "./course-description.js";
import { publicQuestion } from "../../packages/contracts/index.js";
import type { DiagnosticSnapshot } from "./diagnostic.js";
import type { CourseEntryPolicy } from "./course-access.js";
import type { PlacementTiming } from "./placement-timing.js";
import type { FourSkillSnapshot } from "./placement-four-skills.js";
import { lessonWritingDrills } from './writing-drills.js';

export interface ContentQuestion extends Question {
  answer: string;
  feedback: string;
}
export interface ContentLesson extends Omit<Lesson, "questions"> {
  fourSkills?: FourSkillSnapshot;
  questions: ContentQuestion[];
  provenance?: {
    kind: "original" | "AI-SYNTHESIZED" | "licensed";
    revision: string;
    reviewedLocales: string[];
    license?: string;
    attribution?: string;
  };
  diagnostic?: DiagnosticSnapshot;
  assessmentTiming?: PlacementTiming;
  placementAccess?: {
    policy: CourseEntryPolicy;
    coveredDiagnosticLevels: number[];
  };
  assessmentReading?: Pick<DiagnosticSnapshot, "questionPassages" | "passages">;
  vaultSource?: {
    sourcePath: string;
    sourceHash: string;
    resourceId: string;
    originalUnit: string;
  };
}
const localized = (vi: string, en: string, zh: string) => ({ vi, en, zh });
export const courses: Course[] = [
  {
    id: "en-everyday",
    language: "en",
    title: localized("Tiếng Anh mỗi ngày", "Everyday English", "日常英语"),
    description: localized(
      "Tự giới thiệu, hỏi chuyện và diễn đạt những điều quen thuộc.",
      "Introduce yourself and talk about everyday life.",
      "介绍自己，交流日常生活。",
    ),
    level: "Foundation",
    lessonCount: 4,
    script: "Latin",
  },
  {
    id: "zh-foundations",
    language: "zh",
    title: localized(
      "Bắt đầu với tiếng Trung",
      "Chinese foundations",
      "中文基础",
    ),
    description: localized(
      "Làm quen âm, chữ và những cuộc trò chuyện đầu tiên.",
      "Build your first sounds, characters and conversations.",
      "学习发音、汉字和简单对话。",
    ),
    level: "Foundation",
    lessonCount: 3,
    script: "Simplified",
  },
];
const makeQuestions = (
  id: string,
  prompts: [string, string[], string, string][],
  final: [string, string],
) => [
  ...prompts.map(
    ([prompt, options, answer, feedback], index): ContentQuestion => ({
      id: `${id}-q${index + 1}`,
      prompt,
      options,
      answer,
      feedback,
      type: "choice",
      skill: "reading",
    }),
  ),
  {
    id: `${id}-q${prompts.length + 1}`,
    prompt: final[0],
    answer: final[1],
    feedback: final[1],
    type: "typing" as const,
    skill: "typing" as const,
  },
];
export const foundationLessons: ContentLesson[] = [
  {
    id: "en-introductions",
    courseId: "en-everyday",
    title: localized("Một lời giới thiệu", "A first introduction", "自我介绍"),
    skill: "reading",
    level: 1,
    minutes: 6,
    position: 1,
    version: 1,
    text: "Hello. I am a student. My name is Lan.",
    audioLocale: "en-US",
    explanation: localized(
      "“I am” dùng để nói mình là ai. Trong “I am a student”, “a student” là một học sinh hoặc sinh viên. Hãy nghe mẫu rồi đọc từng câu.",
      "Use “I am” to introduce who you are. “A student” describes a person who studies. Listen, then read one sentence at a time.",
      "用“I am”介绍自己。“A student”表示一名学生。先听，再逐句朗读。",
    ),
    vocabulary: [
      {
        term: "student",
        meaning: localized(
          "học sinh / sinh viên",
          "a person who studies",
          "学生",
        ),
      },
      {
        term: "name",
        meaning: localized("tên", "what a person is called", "名字"),
      },
    ],
    questions: makeQuestions(
      "en-introductions",
      [
        [
          "I ___ a student.",
          ["am", "is", "are"],
          "am",
          "Dùng “am” với chủ ngữ “I”.",
        ],
        [
          "A person who studies is a ___.",
          ["teacher", "student", "driver"],
          "student",
          "“Student” là học sinh hoặc sinh viên.",
        ],
      ],
      ["Write: I / am / a / student", "I am a student"],
    ),
  },
  {
    id: "en-greetings",
    courseId: "en-everyday",
    title: localized("Gặp một người mới", "Meeting someone new", "认识新朋友"),
    skill: "listening",
    level: 1,
    minutes: 7,
    position: 2,
    version: 1,
    text: "Hello. What is your name? My name is Lan. Nice to meet you.",
    audioLocale: "en-US",
    explanation: localized(
      "Dùng “What is your name?” để hỏi tên. “Nice to meet you” thường dùng khi gặp nhau lần đầu.",
      "Ask “What is your name?” and respond with “My name is…”. Use “Nice to meet you” for a first meeting.",
      "用“What is your name?”询问姓名，回答“My name is…”。初次见面可以说“Nice to meet you”。",
    ),
    vocabulary: [
      { term: "meet", meaning: localized("gặp", "to come together", "见面") },
      { term: "hello", meaning: localized("xin chào", "a greeting", "你好") },
    ],
    questions: makeQuestions(
      "en-greetings",
      [
        [
          "What is your ___?",
          ["name", "student", "meet"],
          "name",
          "“Name” nghĩa là tên.",
        ],
        [
          "Nice to ___ you.",
          ["am", "meet", "name"],
          "meet",
          "Cụm chào hỏi là “Nice to meet you”.",
        ],
      ],
      ["Write your introduction using the name Lan.", "My name is Lan"],
    ),
  },
  {
    id: "en-routine",
    courseId: "en-everyday",
    title: localized("Một ngày của bạn", "Your daily routine", "你的一天"),
    skill: "typing",
    level: 2,
    minutes: 8,
    position: 3,
    version: 1,
    text: "I wake up at seven. I study English in the morning. I read a book at night.",
    audioLocale: "en-US",
    explanation: localized(
      "Dùng hiện tại đơn để nói về thói quen. “At seven” chỉ giờ, “in the morning” chỉ buổi sáng.",
      "Use the present simple for habits. “At seven” names a time, and “in the morning” names a part of the day.",
      "用一般现在时描述习惯。“At seven”表示具体时间，“in the morning”表示早上。",
    ),
    vocabulary: [
      {
        term: "morning",
        meaning: localized("buổi sáng", "the early part of the day", "早上"),
      },
      {
        term: "read",
        meaning: localized("đọc", "to understand written words", "阅读"),
      },
    ],
    questions: makeQuestions(
      "en-routine",
      [
        [
          "I wake up ___ seven.",
          ["at", "in", "on"],
          "at",
          "Dùng “at” trước giờ.",
        ],
        [
          "I study English in the ___.",
          ["morning", "seven", "book"],
          "morning",
          "“In the morning” nghĩa là vào buổi sáng.",
        ],
      ],
      ["Write: I / read / a / book", "I read a book"],
    ),
  },
  {
    id: "en-questions",
    courseId: "en-everyday",
    title: localized("Hỏi để hiểu nhau", "Asking simple questions", "简单提问"),
    skill: "reading",
    level: 2,
    minutes: 8,
    position: 4,
    version: 1,
    text: "Where do you live? I live in Hanoi. What do you study? I study English.",
    audioLocale: "en-US",
    explanation: localized(
      "“Where” hỏi địa điểm; “what” hỏi điều gì. Với động từ thường, câu hỏi ở đây dùng “do”.",
      "Use “where” for a place and “what” for information. These questions use “do” with the main verb.",
      "“Where”询问地点，“what”询问信息。这些疑问句使用助动词“do”。",
    ),
    vocabulary: [
      {
        term: "where",
        meaning: localized("ở đâu", "asking about a place", "哪里"),
      },
      {
        term: "live",
        meaning: localized("sống", "to have your home somewhere", "居住"),
      },
    ],
    questions: makeQuestions(
      "en-questions",
      [
        [
          "___ do you live?",
          ["Where", "Who", "Am"],
          "Where",
          "“Where” hỏi nơi chốn.",
        ],
        [
          "I live ___ Hanoi.",
          ["in", "at", "on"],
          "in",
          "Dùng “in” với tên thành phố.",
        ],
      ],
      ["Write: I / study / English", "I study English"],
    ),
  },
  {
    id: "zh-greetings",
    courseId: "zh-foundations",
    title: localized(
      "Chào bằng tiếng Trung",
      "Say hello in Chinese",
      "用中文问好",
    ),
    skill: "listening",
    level: 1,
    minutes: 7,
    position: 1,
    version: 1,
    text: "你好。我叫小明。很高兴认识你。",
    audioLocale: "zh-CN",
    explanation: localized(
      "“你好” là lời chào. “我叫…” dùng để giới thiệu tên. Nghe từng câu và chú ý sự thay đổi cao độ.",
      "“你好” is a greeting. Use “我叫…” to say your name. Listen to the pitch movement in each phrase.",
      "“你好”是问候语。“我叫……”用来介绍名字。先听每句话，再练习。",
    ),
    vocabulary: [
      {
        term: "你好",
        pinyin: "nǐ hǎo",
        meaning: localized("xin chào", "hello", "问候语"),
      },
      {
        term: "我",
        pinyin: "wǒ",
        meaning: localized("tôi", "I / me", "第一人称"),
      },
    ],
    questions: makeQuestions(
      "zh-greetings",
      [
        [
          "选择问候语。",
          ["你好", "学生", "书"],
          "你好",
          "“你好” dùng để chào.",
        ],
        ["“我”的意思是？", ["I / me", "you", "book"], "I / me", "“我” là tôi."],
      ],
      ["输入：你好", "你好"],
    ),
  },
  {
    id: "zh-identity",
    courseId: "zh-foundations",
    title: localized("Bạn là ai?", "Introduce who you are", "介绍自己"),
    skill: "typing",
    level: 1,
    minutes: 8,
    position: 2,
    version: 1,
    text: "我是学生。你是老师吗？我不是老师。",
    audioLocale: "zh-CN",
    explanation: localized(
      "“是” nối người với danh tính: “我是学生”. “不是” là phủ định. Thêm “吗” để hỏi có/không.",
      "“是” connects a person with an identity. “不是” makes it negative. Add “吗” for a yes/no question.",
      "“是”表示身份。“不是”表示否定。句末加“吗”可以构成是非问句。",
    ),
    vocabulary: [
      {
        term: "学生",
        pinyin: "xué shēng",
        meaning: localized("học sinh / sinh viên", "student", "学习的人"),
      },
      {
        term: "老师",
        pinyin: "lǎo shī",
        meaning: localized("giáo viên", "teacher", "教书的人"),
      },
    ],
    questions: makeQuestions(
      "zh-identity",
      [
        [
          "我___学生。",
          ["是", "吗", "你"],
          "是",
          "“是” dùng để nói danh tính.",
        ],
        [
          "你是老师___？",
          ["吗", "我", "书"],
          "吗",
          "“吗” tạo câu hỏi có/không.",
        ],
      ],
      ["输入：我是学生", "我是学生"],
    ),
  },
  {
    id: "zh-characters",
    courseId: "zh-foundations",
    title: localized(
      "Những nét chữ đầu tiên",
      "Your first characters",
      "认识基础汉字",
    ),
    skill: "handwriting",
    level: 1,
    minutes: 9,
    position: 3,
    version: 1,
    text: "人。口。日。一个人。一张口。一天。",
    audioLocale: "zh-CN",
    explanation: localized(
      "“人” là người, “口” là miệng, “日” có nghĩa ngày hoặc mặt trời. Học từng chữ và xem thứ tự nét trước khi tự viết.",
      "“人” means person, “口” means mouth, and “日” can mean day or sun. Study each character and its stroke order before writing from memory.",
      "“人”“口”“日”都是基础汉字。先观察字形和笔顺，再自己练习。",
    ),
    vocabulary: [
      {
        term: "人",
        pinyin: "rén",
        meaning: localized("người", "person", "人类"),
      },
      { term: "口", pinyin: "kǒu", meaning: localized("miệng", "mouth", "嘴") },
      {
        term: "日",
        pinyin: "rì",
        meaning: localized("ngày / mặt trời", "day / sun", "日子或太阳"),
      },
    ],
    questions: makeQuestions(
      "zh-characters",
      [
        [
          "哪个字表示“person”？",
          ["人", "口", "日"],
          "人",
          "“人” nghĩa là người.",
        ],
        [
          "哪个字表示“mouth”？",
          ["日", "口", "人"],
          "口",
          "“口” nghĩa là miệng.",
        ],
      ],
      ["输入：人", "人"],
    ),
  },
];
courses.push(...curriculumCourses.map((course) => ({ ...course })));
export const writingLessons: ContentLesson[] = [
  ...foundationLessons.map(withFoundationWriting),
  ...curriculumLessons.map(withWritingProgression),
];
export const annotatedLessons: ContentLesson[] = writingLessons.map(
  withPhoneticAnnotations,
);
export const preEditorialLessons: ContentLesson[] = [
  ...annotatedLessons.map(withCurriculumProvenance),
  ...curriculumExpansionLessons,
];
export const lessons: ContentLesson[] = preEditorialLessons.map(
  withEditorialClarification,
);
for (const course of courses) {
  course.lessonCount = lessons.filter(
    (lesson) => lesson.courseId === course.id,
  ).length;
  course.description = courseDescription(course);
}

export { zeroStartCourses, zeroStartLessons, vietnameseCourses, vietnameseLessons };
export const annotatedZeroStartLessons: ContentLesson[] =
  zeroStartLessons.map(withPhoneticAnnotations);
export const annotatedVietnameseLessons: ContentLesson[] = vietnameseLessons;
export const allCourses: Course[] = [
  ...zeroStartCourses.map((course) => ({ ...course })),
  ...courses,
];
export const allLessons: ContentLesson[] = [
  ...annotatedZeroStartLessons,
  ...lessons,
];
export function publicLesson(lesson: ContentLesson): Lesson {
  const {
    fourSkills: _fourSkills,
    diagnostic: _diagnostic,
    assessmentReading: _assessmentReading,
    assessmentTiming: _assessmentTiming,
    placementAccess: _placementAccess,
    ...content
  } = lesson;
  return {
    ...content,
    ...lessonWritingDrills(lesson),
    questions: lesson.questions.map(publicQuestion),
  };
}
export const normalizeAnswer = (value: string) =>
  value
    .normalize("NFKC")
    .trim()
    .replace(/\s+/g, " ")
    .replace(/[.!?。！？]+$/u, "")
    .toLowerCase();
