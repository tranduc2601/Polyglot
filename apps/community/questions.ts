import type { StarterQuestion as ContentQuestion } from "../../packages/contracts/starter-snippets.js";
import { HIGHER_TIER_QUESTION_THRESHOLD } from "../../packages/contracts/ranking-engine.js";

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

export const chineseHigherTierRankedQuestions: ContentQuestion[] = [
  {
    id: "ranked-zh-tier2-measure",
    type: "choice",
    skill: "reading",
    prompt: "哪一句的量词搭配最准确？",
    options: ["我买了一本书。", "我买了一个书。", "我买了一张书。"],
    answer: "我买了一本书。",
    feedback: "书本常用量词“本”。",
  },
  {
    id: "ranked-zh-tier2-aspect",
    type: "choice",
    skill: "reading",
    prompt: "“他已经学了三年汉语”表示什么？",
    options: [
      "学习持续了三年并已有积累",
      "他明天才开始学汉语",
      "他从来没学过汉语",
    ],
    answer: "学习持续了三年并已有积累",
    feedback: "“已经……了”常用于表示动作或状态持续到当前。",
  },
  {
    id: "ranked-zh-tier2-connective",
    type: "choice",
    skill: "reading",
    prompt: "选择最合适的关联词：虽然下雨了，___ 他还是去上课。",
    options: ["但是", "因为", "所以"],
    answer: "但是",
    feedback: "“虽然……但是……”构成转折关系。",
  },
  {
    id: "ranked-zh-tier2-typing",
    type: "typing",
    skill: "typing",
    prompt: "输入：坚持每天练习",
    answer: "坚持每天练习",
    feedback: "坚持每天练习",
  },
];

export const englishHigherTierRankedQuestions: ContentQuestion[] = [
  {
    id: "ranked-en-tier2-tense",
    type: "choice",
    skill: "reading",
    prompt: "Choose the sentence that expresses an ongoing action since last year.",
    options: [
      "She has studied Mandarin since last autumn.",
      "She studies Mandarin last autumn.",
      "She will studying Mandarin since last autumn.",
    ],
    answer: "She has studied Mandarin since last autumn.",
    feedback: "Use present perfect with 'since' for duration up to the present.",
  },
  {
    id: "ranked-en-tier2-collocation",
    type: "choice",
    skill: "reading",
    prompt: "Which verb completes the academic collocation: '___ a clear distinction between theory and practice'?",
    options: ["draw", "do", "say"],
    answer: "draw",
    feedback: "'Draw a distinction' is the standard academic collocation.",
  },
  {
    id: "ranked-en-tier2-clause",
    type: "choice",
    skill: "reading",
    prompt: "Select the most concise revision: 'Despite the fact that the schedule was tight, we finished on time.'",
    options: [
      "Although the schedule was tight, we finished on time.",
      "Because the schedule was tight, we finished on time.",
      "However the schedule was tight, we finished on time.",
    ],
    answer: "Although the schedule was tight, we finished on time.",
    feedback: "'Although' cleanly expresses concession without wordiness.",
  },
  {
    id: "ranked-en-tier2-typing",
    type: "typing",
    skill: "typing",
    prompt: "Type the sentence: Consistent practice builds fluency.",
    answer: "Consistent practice builds fluency",
    feedback: "Consistent practice builds fluency.",
  },
];

export function selectRankedQuestions(
  language: string,
  avgRating: number,
  baseEnQuestions: ContentQuestion[],
): ContentQuestion[] {
  const highTier = avgRating >= HIGHER_TIER_QUESTION_THRESHOLD;
  if (language === "zh") {
    return structuredClone(
      highTier ? chineseHigherTierRankedQuestions : chineseRankedQuestions,
    );
  }
  return structuredClone(
    highTier ? englishHigherTierRankedQuestions : baseEnQuestions,
  );
}
