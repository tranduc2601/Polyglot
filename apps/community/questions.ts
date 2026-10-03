import type { ContentQuestion } from "../learning/content.js";

export const chineseRankedQuestions: ContentQuestion[] = [
  {
    id: "ranked-zh-greeting",
    type: "choice",
    skill: "reading",
    prompt: "选择问候语。",
    options: ["你好", "学生", "书"],
    answer: "你好",
    feedback: "“你好”是问候语。",
  },
  {
    id: "ranked-zh-pronoun",
    type: "choice",
    skill: "reading",
    prompt: "“我”指的是谁？",
    options: ["说话的人", "听话的人", "书"],
    answer: "说话的人",
    feedback: "“我”指的是说话的人。",
  },
  {
    id: "ranked-zh-typing",
    type: "typing",
    skill: "typing",
    prompt: "输入：你好",
    answer: "你好",
    feedback: "你好",
  },
];
