import { initialLessons, lessons } from "./zh-1.js";
import { initialLessons as secondInitial, lessons as second } from "./zh-2.js";
import { initialLessons as thirdInitial, lessons as third } from "./zh-3.js";
import { foundationLessons } from "../content.js";
import { curriculumLessons } from "./index.js";
import { withWritingProgression } from "./writing-progression.js";
import { withFoundationWriting } from "./foundation-writing.js";

export const seededLessonRevisions = [
  ...[
    [initialLessons, lessons],
    [secondInitial, second],
    [thirdInitial, third],
  ].flatMap(([previous, current]) =>
    previous!.map((before, index) => ({ before, after: current![index]! })),
  ),
  ...foundationLessons.map((before) => ({
    before,
    after: withFoundationWriting(before),
  })),
  ...curriculumLessons.map((before) => ({
    before,
    after: withWritingProgression(before),
  })),
];
