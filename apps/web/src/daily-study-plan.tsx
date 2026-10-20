import { useState } from "react";
import type { StudyPlan } from "../../../packages/contracts/study-plan.js";
import { useApp } from "./context.js";
import { useData } from "./api.js";
import { text } from "./i18n.js";
import { unitCopy } from "./unit-copy.js";
import { Badge, LoadState, Empty } from "./ui.js";
import { checkpointCopy } from "./checkpoint-copy.js";

const copy = {
  en: {
    title: "Today's study suggestions",
    intro:
      "Review earlier mistakes, then continue at your reading placement. You choose what to practise.",
    recent: "Latest 20 enrolled courses",
    retry: "Try again",
    empty: "Choose a course to start your placement.",
    placement: "Complete placement before choosing a starting lesson.",
    start: "Open placement",
    review: "Optional review",
    next: "Next lesson",
    course: "Suggested course",
    unavailable:
      "No published course currently matches your placement. You can choose optional revision.",
    complete:
      "All lessons in this course are complete. You can revisit any lesson.",
    weak: "Diagnostic skills to practise",
    note: "These are aggregate placement scores, not current proficiency or speaking scores.",
    reading: "Reading",
    typing: "Typing",
    mistakes: "recorded mistakes",
    questions: "review questions",
    preferences: "Choose lessons",
  },
  vi: {
    title: "Gợi ý học hôm nay",
    intro:
      "Ôn lỗi trước đây rồi học tiếp theo trình độ đọc đầu vào. Bạn tự chọn nội dung luyện.",
    recent: "20 khóa đăng ký gần nhất",
    retry: "Thử lại",
    empty: "Chọn một khóa để kiểm tra đầu vào.",
    placement: "Hoàn thành đầu vào trước khi chọn bài bắt đầu.",
    start: "Mở kiểm tra đầu vào",
    review: "Ôn tùy chọn",
    next: "Bài tiếp theo",
    course: "Khóa gợi ý",
    unavailable:
      "Chưa có khóa đã xuất bản phù hợp đầu vào. Bạn có thể chọn ôn bài cũ.",
    complete:
      "Đã hoàn thành các bài trong khóa này. Bạn có thể mở lại bất kỳ bài nào.",
    weak: "Kỹ năng cần luyện theo đầu vào",
    note: "Đây là điểm tổng hợp từ kiểm tra đầu vào, không là trình độ hiện tại hay điểm nói.",
    reading: "Đọc",
    typing: "Gõ",
    mistakes: "lỗi đã ghi",
    questions: "câu cần ôn",
    preferences: "Chọn bài",
  },
  zh: {
    title: "今日学习建议",
    intro: "先复习以前的错误，再按阅读分级继续学习。练习内容由你选择。",
    recent: "最近报名的20门课程",
    retry: "重试",
    empty: "请选择课程并完成分级测试。",
    placement: "请先完成分级测试，再选择起点课程。",
    start: "打开分级测试",
    review: "自选复习",
    next: "下一课",
    course: "建议课程",
    unavailable: "目前没有符合分级结果的已发布课程。你可以自选复习。",
    complete: "本课程各课已完成。你可以重新学习任何一课。",
    weak: "分级测试中需要练习的技能",
    note: "这些是分级测试综合分数，不代表当前熟练度或口语成绩。",
    reading: "阅读",
    typing: "打字",
    mistakes: "已记录的错误",
    questions: "复习题目",
    preferences: "选择课程内容",
  },
};
export function DailyStudyPlan() {
  const { user } = useApp();
  return <AccountStudyPlan key={user.id} />;
}
function AccountStudyPlan() {
  const { locale, go, revision } = useApp();
  const [retry, setRetry] = useState(0);
  const state = useData<StudyPlan>("/study-plan", revision + retry);
  const c = copy[locale];
  return (
    <section className="card daily-plan" aria-label={c.title}>
      <h2>{c.title}</h2>
      <p>{c.intro}</p>
      <LoadState {...state} />
      {state.error && (
        <button onClick={() => setRetry((n) => n + 1)}>{c.retry}</button>
      )}
      {state.data && !state.loading && !state.error && (
        <>
          <p>
            <time dateTime={state.data.day}>{state.data.day}</time> ·{" "}
            {state.data.timezone}
          </p>
          {!state.data.enrollments.length && <Empty>{c.empty}</Empty>}
          <div className="course-grid">
            {state.data.enrollments.map((e) => (
              <article key={e.enrollmentId}>
                <Badge>{e.language.toUpperCase()}</Badge>
                <h3>{text(e.title, locale)}</h3>
                {!!e.practice?.length && (
                  <div className="practice-next">
                    <h4>{c.review}</h4>
                    {e.practice.map((item) => (
                      <button
                        className="review-row"
                        key={`${item.lessonId}:${item.kind}`}
                        onClick={() => go(`lesson/${item.lessonId}`)}
                      >
                        <strong>
                          {text(item.title, locale)} ·{" "}
                          {item.kind === "writing"
                            ? unitCopy(locale).writing
                            : unitCopy(locale).speaking}
                        </strong>
                        <span>{text(item.issues[0]!.practice, locale)}</span>
                      </button>
                    ))}
                  </div>
                )}
                {e.weakSkills.length > 0 && (
                  <>
                    <h4>{c.weak}</h4>
                    <p>
                      {e.weakSkills
                        .map((s) => `${c[s.skill]} · ${s.score}%`)
                        .join(" / ")}
                    </p>
                  </>
                )}
                {e.status === "placement-required" ||
                e.status === "course-access-required" ? (
                  <>
                    <p>
                      {e.status === "course-access-required"
                        ? checkpointCopy(locale).entryRequired
                        : c.placement}
                    </p>
                    <button onClick={() => go(`courses/${e.courseId}`)}>
                      {c.start}
                    </button>
                  </>
                ) : (
                  <>
                    {e.review.length > 0 && (
                      <>
                        <h4>{c.review}</h4>
                        {e.review.map((r) => (
                          <button
                            className="review-row"
                            key={r.id}
                            onClick={() => go(`lesson/${r.id}`)}
                          >
                            <strong>{text(r.title, locale)}</strong>
                            <span>
                              {r.mistakes} {c.mistakes} · {r.questionCount}{" "}
                              {c.questions}
                            </span>
                          </button>
                        ))}
                      </>
                    )}
                    {e.next && (
                      <button
                        className="course-row"
                        onClick={() => go(`lesson/${e.next!.id}`)}
                      >
                        {c.next} · {text(e.next.title, locale)}
                      </button>
                    )}
                    {e.suggestedCourse && (
                      <button
                        className="course-row"
                        onClick={() => go(`courses/${e.suggestedCourse!.id}`)}
                      >
                        {c.course} · {text(e.suggestedCourse.title, locale)} ·{" "}
                        {e.suggestedCourse.level}
                      </button>
                    )}
                    {e.status === "complete" && <p>{c.complete}</p>}
                    {e.status === "course-unavailable" && (
                      <p>{c.unavailable}</p>
                    )}
                  </>
                )}
                <button onClick={() => go(`courses/${e.courseId}`)}>
                  {c.preferences}
                </button>
              </article>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
