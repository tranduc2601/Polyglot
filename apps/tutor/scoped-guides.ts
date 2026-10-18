import type {
  Course,
  Enrollment,
  Lesson,
  LessonSummary,
  Locale,
} from "../../packages/contracts/index.js";
import { productAnswer } from "./product-guides.js";

export interface AssistantCourseContext {
  course: Course & {
    releaseId?: string;
    lessons: (LessonSummary & { version: number })[];
  };
  enrollment: Pick<Enrollment, "placementLevel" | "completedLessons"> | null;
  plan: {
    status: string;
    next: Pick<LessonSummary, "id" | "title"> | null;
    review: Pick<LessonSummary, "id" | "title">[];
  } | null;
}
export interface AssistantResourceContext {
  revision: string;
  title: string;
  content: string;
  truncated: boolean;
}
const local = (text: Record<string, string>, locale: Locale) =>
  text[locale] ?? text.en ?? "";
const choose = (locale: Locale, vi: string, en: string, zh: string) =>
  ({ vi, en, zh })[locale];
export const studyIntent = (question: string) =>
  /(?:study next|practice next|what should i (?:study|practi[cs]e)|học tiếp|luyện gì|học gì|接下来学|先学什么)/iu.test(
    question,
  );
export function courseGuidance(
  context: AssistantCourseContext,
  question: string,
  locale: Locale,
) {
  const title = local(context.course.title, locale);
  if (!studyIntent(question)) {
    const general = productAnswer(question, locale);
    return general ? `${title}\n${general}` : undefined;
  }
  if (!context.enrollment)
    return choose(
      locale,
      `${title}: Hãy đăng ký khóa học và làm kiểm tra đầu vào để chọn điểm bắt đầu phù hợp.`,
      `${title}: Enroll and complete placement to choose a suitable starting point.`,
      `${title}：请先加入课程并完成入学测评，以选择合适的起点。`,
    );
  if (context.enrollment.placementLevel === null)
    return choose(
      locale,
      `${title}: Hãy hoàn thành kiểm tra đầu vào trước khi học bài mới.`,
      `${title}: Complete placement before starting a new lesson.`,
      `${title}：开始新课前请先完成入学测评。`,
    );
  const review = context.plan?.review[0];
  if (review) {
    const name = local(review.title, locale);
    return choose(
      locale,
      `${title}: Bạn có phần cần ôn trong “${name}”. Có thể ôn trước rồi tiếp tục; phần ôn là tùy chọn.`,
      `${title}: You have review work in “${name}”. You can review it before continuing; review is optional.`,
      `${title}：你在“${name}”中有待复习内容。可以先复习再继续；复习是可选的。`,
    );
  }
  const next = context.plan?.next;
  if (next) {
    const name = local(next.title, locale);
    return choose(
      locale,
      `${title}: Bài tiếp theo theo kết quả đầu vào và tiến độ đã lưu là “${name}”. Mở bài từ khóa học để tiếp tục.`,
      `${title}: Your saved placement and progress suggest “${name}” next. Open it from the course to continue.`,
      `${title}：根据已保存的入学测评和进度，下一课建议为“${name}”。请从课程中打开该课继续。`,
    );
  }
  return choose(
    locale,
    `${title}: Mở gợi ý học hôm nay để xem tiến độ đã lưu và chọn phần ôn hoặc bài phù hợp.`,
    `${title}: Open today's study suggestions to check your saved progress and choose revision or a suitable lesson.`,
    `${title}：请打开今日学习建议，查看已保存的进度并选择复习内容或适合的课时。`,
  );
}
export function lessonGuidance(
  lesson: Lesson,
  question: string,
  locale: Locale,
) {
  if (!studyIntent(question)) return;
  const goals = lesson.unit?.objectives
    .slice(0, 3)
    .map((goal) => local(goal, locale))
    .join("\n");
  if (!goals) return;
  return `${local(lesson.title, locale)}\n${goals}`;
}
export function resourceGuidance(
  resource: AssistantResourceContext,
  question: string,
  locale: Locale,
) {
  if (/(?:download|tải|下载)/iu.test(question))
    return choose(
      locale,
      `${resource.title}: Mở Thư viện và chọn Tải xuống ở tài liệu đã lưu này. Bản tải giữ thông tin nguồn và giấy phép của tài liệu.`,
      `${resource.title}: Open Library and choose Download for this saved resource. The download retains its source and license information.`,
      `${resource.title}：打开资料库，在这份已保存的资料上选择下载。下载内容会保留来源和许可信息。`,
    );
  return;
}
