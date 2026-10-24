import type { Course, Locale } from "../../packages/contracts/index.js";
import { curriculumCourses } from "./curriculum/index.js";

const advanced = {
  vi: "Luyện lập luận, tổng hợp nguồn, điều chỉnh văn phong và sửa diễn đạt chính xác.",
  en: "Develop sustained arguments, attributed synthesis, register and precise revision.",
  zh: "练习持续论证、注明来源的综合、语域与精确修改。",
};
const summaries: Record<string, Record<Locale, string>> = {
  "en-a1": {
    vi: "Từ giới thiệu bản thân đến xử lý một ngày đi chơi; có đọc, nghe, viết và nói.",
    en: "From introductions to planning a day out, with reading, listening, writing and speaking.",
    zh: "从自我介绍到安排外出，循序渐进练习读、听、写、说。",
  },
  "en-a2": {
    vi: "Kể sự kiện, lập kế hoạch, so sánh lựa chọn và giải quyết các tình huống dịch vụ qua nhiệm vụ thực hành.",
    en: "Recount events, plan, compare options and resolve everyday service situations through practical tasks.",
    zh: "通过实践任务学习讲述事件、制定计划、比较选择和处理日常服务情境。",
  },
  "en-c1": advanced,
  "en-c2": advanced,
  "zh-1": {
    vi: "Bắt đầu từ âm tiết và thanh điệu, rồi đọc, viết và nói trong các tình huống đời sống.",
    en: "Begin with syllables and tones, then read, write and speak through everyday situations.",
    zh: "从音节和声调开始，在生活场景中练习读写与交流。",
  },
};

export function courseDescription(course: Course): Course["description"] {
  const seed = curriculumCourses.find((c) => c.id === course.id);
  const summary = summaries[course.id];
  if (!seed || !summary || seed.lessonCount === course.lessonCount) return course.description;
  const description = { ...course.description };
  for (const locale of ["vi", "en", "zh"] as const)
    if (description[locale] === seed.description[locale]) description[locale] = summary[locale];
  return description;
}
