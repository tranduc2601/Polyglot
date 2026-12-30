import type {
  GrammarLanguage,
  GrammarLevel,
  GrammarPoint,
} from "../../../packages/contracts/grammar.js";
import { EN_FOUNDATION_GRAMMAR } from "./en-foundation.js";
import { EN_INTERMEDIATE_GRAMMAR } from "./en-intermediate.js";
import { ZH_FOUNDATION_GRAMMAR } from "./zh-foundation.js";
import { ZH_INTERMEDIATE_GRAMMAR } from "./zh-intermediate.js";

export const GRAMMAR_POINTS: readonly GrammarPoint[] = Object.freeze([
  ...EN_FOUNDATION_GRAMMAR,
  ...EN_INTERMEDIATE_GRAMMAR,
  ...ZH_FOUNDATION_GRAMMAR,
  ...ZH_INTERMEDIATE_GRAMMAR,
]);

const GRAMMAR_BY_ID = new Map<string, GrammarPoint>(
  GRAMMAR_POINTS.map((point) => [point.id, point]),
);

const GRAMMAR_BY_LESSON_ID = new Map<string, GrammarPoint[]>();
for (const point of GRAMMAR_POINTS) {
  for (const lessonId of point.lessonIds) {
    const existing = GRAMMAR_BY_LESSON_ID.get(lessonId);
    if (existing) {
      existing.push(point);
    } else {
      GRAMMAR_BY_LESSON_ID.set(lessonId, [point]);
    }
  }
}

export function listGrammarPoints(filter?: {
  language?: GrammarLanguage;
  level?: GrammarLevel;
}): GrammarPoint[] {
  if (!filter?.language && !filter?.level) {
    return [...GRAMMAR_POINTS];
  }
  return GRAMMAR_POINTS.filter((point) => {
    if (filter.language && point.language !== filter.language) return false;
    if (filter.level && point.level !== filter.level) return false;
    return true;
  });
}

export function getGrammarPointById(id: string): GrammarPoint | undefined {
  return GRAMMAR_BY_ID.get(id);
}

export function getGrammarPointsForLesson(lessonId: string): GrammarPoint[] {
  const found = GRAMMAR_BY_LESSON_ID.get(lessonId);
  return found ? [...found] : [];
}
