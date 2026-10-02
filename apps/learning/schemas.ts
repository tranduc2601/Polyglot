import { objectSchema, stringSchema } from "../../packages/runtime/http.js";
const localized = objectSchema({
  vi: stringSchema(5000),
  en: stringSchema(5000),
  zh: stringSchema(5000),
});
const skill = {
  type: "string",
  enum: ["reading", "listening", "speaking", "typing", "handwriting"],
};
const positive = { type: "integer", minimum: 1, maximum: 10000 };
export const courseSchema = objectSchema({
  id: { type: "string", pattern: "^[a-z0-9-]{2,80}$" },
  language: stringSchema(20),
  title: localized,
  description: localized,
  level: stringSchema(80),
  lessonCount: positive,
  script: stringSchema(40),
});
export const lessonSchema = objectSchema({
  id: { type: "string", pattern: "^[a-z0-9-]{2,80}$" },
  courseId: stringSchema(80),
  title: localized,
  skill,
  level: positive,
  minutes: positive,
  position: positive,
  version: positive,
  text: stringSchema(10000),
  audioLocale: stringSchema(40),
  explanation: localized,
  vocabulary: {
    type: "array",
    maxItems: 100,
    items: objectSchema(
      {
        term: stringSchema(100),
        meaning: localized,
        pinyin: stringSchema(100),
      },
      ["term", "meaning"],
    ),
  },
  questions: {
    type: "array",
    minItems: 1,
    maxItems: 30,
    items: objectSchema(
      {
        id: stringSchema(100),
        prompt: stringSchema(2000),
        type: { type: "string", enum: ["choice", "typing"] },
        skill,
        options: {
          type: "array",
          minItems: 2,
          maxItems: 8,
          items: stringSchema(500),
        },
        answer: stringSchema(2000),
        feedback: stringSchema(2000),
      },
      ["id", "prompt", "type", "skill", "answer", "feedback"],
    ),
  },
});
