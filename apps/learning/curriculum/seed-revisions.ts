import { initialLessons, lessons } from "./zh-1.js";
import { initialLessons as secondInitial, lessons as second } from "./zh-2.js";
import { initialLessons as thirdInitial, lessons as third } from "./zh-3.js";

export const seededLessonRevisions = [
  [initialLessons, lessons],
  [secondInitial, second],
  [thirdInitial, third],
].flatMap(([previous, current]) =>
  previous!.map((before, index) => ({ before, after: current![index]! })),
);
