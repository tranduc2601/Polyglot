import * as a1 from "./en-a1.js";
import * as a2 from "./en-a2.js";
import * as b1 from "./en-b1.js";
import * as b2 from "./en-b2.js";
import * as c1 from "./en-c1.js";
import * as c2 from "./en-c2.js";
import * as zh1 from "./zh-1.js";
import * as zh2 from "./zh-2.js";
import * as zh3 from "./zh-3.js";
import * as zh4 from "./zh-4.js";
import * as zh5 from "./zh-5.js";
import * as zh6 from "./zh-6.js";
import * as zh7 from "./zh-7.js";
import * as zh8 from "./zh-8.js";
import * as zh9 from "./zh-9.js";
import * as enA0Survival from "./en-a0-survival.js";
import * as zhHsk0Survival from "./zh-hsk0-survival.js";
import * as viA0Survival from "./vi-a0-survival.js";
const complete = [
  a1,
  a2,
  b1,
  b2,
  c1,
  c2,
  zh1,
  zh2,
  zh3,
  zh4,
  zh5,
  zh6,
  zh7,
  zh8,
  zh9,
];
export const curriculumCourses = complete.map((module) => module.course);
export const curriculumLessons = complete.flatMap((module) => module.lessons);

const zeroStartModules = [enA0Survival, zhHsk0Survival];

export const zeroStartCourses = zeroStartModules.map((module) => module.course);
export const zeroStartLessons = zeroStartModules.flatMap(
  (module) => module.lessons,
);
export const vietnameseCourses = [viA0Survival.course];
export const vietnameseLessons = viA0Survival.lessons;
