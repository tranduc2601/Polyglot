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
const baseLessonSchema = objectSchema({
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
const arrayOf = (items: unknown, minItems: number, maxItems: number) => ({
  type: "array",
  items,
  minItems,
  maxItems,
});
const example = objectSchema(
  {
    text: stringSchema(3000),
    translation: localized,
    pinyin: stringSchema(3000),
  },
  ["text", "translation"],
);
const unitSchema = objectSchema({
  band: stringSchema(40),
  objectives: arrayOf(localized, 2, 8),
  readingTranslation: localized,
  teachingPoints: arrayOf(
    objectSchema({
      title: localized,
      explanation: localized,
      examples: arrayOf(example, 1, 12),
    }),
    1,
    10,
  ),
  pronunciation: arrayOf(
    objectSchema(
      {
        text: stringSchema(1000),
        pinyin: stringSchema(1000),
        annotations: arrayOf(
          objectSchema({
            startOffset: { type: "integer", minimum: 0, maximum: 1000 },
            endOffset: { type: "integer", minimum: 1, maximum: 1000 },
            notation: { type: "string", enum: ["ipa", "pinyin"] },
            value: stringSchema(160),
            sourceRevision: {
              type: "string",
              pattern: "^sha256:[a-f0-9]{64}$",
            },
          }),
          1,
          1000,
        ),
        guide: localized,
      },
      ["text", "guide"],
    ),
    1,
    12,
  ),
  tasks: arrayOf(
    {
      ...objectSchema(
        {
          id: stringSchema(100),
          kind: { type: "string", enum: ["writing", "speaking"] },
          practiceTier: {
            type: "string",
            enum: ["glyph", "word", "sentence", "paragraph"],
          },
          optional: { type: "boolean" },
          prompt: localized,
          model: stringSchema(10000),
          minLength: positive,
          maxLength: positive,
          lengthUnit: { type: "string", enum: ["words", "characters"] },
          rubric: arrayOf(localized, 3, 8),
        },
        [
          "id",
          "kind",
          "prompt",
          "model",
          "minLength",
          "maxLength",
          "lengthUnit",
          "rubric",
        ],
      ),
      dependencies: { practiceTier: ["optional"], optional: ["practiceTier"] },
      allOf: [
        {
          if: { required: ["practiceTier"] },
          then: { properties: { kind: { const: "writing" } } },
        },
        {
          if: {
            required: ["practiceTier"],
            properties: { practiceTier: { const: "paragraph" } },
          },
          then: { properties: { optional: { const: true } } },
        },
      ],
    },
    2,
    6,
  ),
  review: arrayOf(localized, 2, 10),
  sources: arrayOf(
    objectSchema({
      title: stringSchema(300),
      url: { ...stringSchema(2000), pattern: "^https://[^\\s]+$" },
    }),
    1,
    12,
  ),
});
export const lessonSchema = {
  ...baseLessonSchema,
  properties: {
    ...baseLessonSchema.properties,
    unit: unitSchema,
    provenance: objectSchema(
      {
        kind: {
          type: "string",
          enum: ["original", "AI-SYNTHESIZED", "licensed"],
        },
        revision: stringSchema(200),
        reviewedLocales: {
          type: "array",
          uniqueItems: true,
          maxItems: 3,
          items: { type: "string", enum: ["vi", "en", "zh"] },
        },
        license: stringSchema(300),
        attribution: stringSchema(2000),
      },
      ["kind", "revision", "reviewedLocales"],
    ),
  },
};

const releaseRequestId = {
  type: "string",
  pattern: "^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$",
};
const headRevision = { type: "integer", minimum: 0, maximum: 2147483646 };
const releaseLessonIds = {
  type: "array",
  maxItems: 300,
  items: { type: "string", pattern: "^[a-z0-9-]{2,80}$" },
};
export const publishCurriculumSchema = objectSchema({
  requestId: releaseRequestId,
  expectedHeadRevision: headRevision,
  requiredLessonIds: releaseLessonIds,
  optionalLessonIds: releaseLessonIds,
  lessonVersions: {
    type: "object",
    maxProperties: 300,
    propertyNames: { pattern: "^[a-z0-9-]{2,80}$" },
    additionalProperties: { type: "integer", minimum: 1, maximum: 2147483646 },
  },
  frameworkRef: objectSchema({
    examFamily: {
      type: "string",
      enum: [
        "CEFR",
        "HSK",
        "TOEIC_LR",
        "TOEIC_SW",
        "IELTS_ACADEMIC",
        "IELTS_GENERAL",
        "custom",
      ],
    },
    version: stringSchema(300),
    sourceUrl: { ...stringSchema(2000), pattern: "^https://[^\\s]+$" },
    targetBand: stringSchema(300),
  }),
  blueprintRef: stringSchema(300),
});
export const rollbackCurriculumSchema = objectSchema({
  requestId: releaseRequestId,
  expectedHeadRevision: headRevision,
  releaseId: releaseRequestId,
});
export const enrollmentIdSchema = objectSchema({ id: releaseRequestId });
export const upgradeCurriculumSchema = objectSchema({
  requestId: releaseRequestId,
  fromReleaseId: releaseRequestId,
  targetReleaseId: releaseRequestId,
  expectedEnrollmentRevision: {
    type: "integer",
    minimum: 1,
    maximum: 2147483646,
  },
});
export const upgradeHistoryQuerySchema = objectSchema(
  { beforeRevision: { type: "integer", minimum: 1, maximum: 2147483646 } },
  [],
);

export const writingPracticeSchema = {
  anyOf: [
    { type: "null" },
    objectSchema(
      {
        mode: { type: "string", enum: ["typing", "drawing", "both"] },
        drawing: {
          oneOf: [
            objectSchema({
              kind: { const: "guided-hanzi", type: "string" },
              glyphs: arrayOf(
                objectSchema({
                  index: { type: "integer", minimum: 0, maximum: 63 },
                  character: stringSchema(2),
                  expectedStrokes: {
                    type: "integer",
                    minimum: 1,
                    maximum: 100,
                  },
                  correctStrokes: { type: "integer", minimum: 0, maximum: 100 },
                  mistakes: { type: "integer", minimum: 0, maximum: 1000000 },
                  hints: { type: "integer", minimum: 0, maximum: 1000000 },
                }),
                0,
                64,
              ),
            }),
            objectSchema({
              kind: { const: "freehand", type: "string" },
              strokes: arrayOf(
                arrayOf(
                  {
                    type: "array",
                    minItems: 2,
                    maxItems: 2,
                    items: { type: "number", minimum: 0, maximum: 1 },
                  },
                  1,
                  128,
                ),
                0,
                256,
              ),
            }),
          ],
        },
      },
      ["mode"],
    ),
  ],
};
