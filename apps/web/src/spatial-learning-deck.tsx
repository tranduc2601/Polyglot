import { useEffect, useState } from "react";
import { ArrowRightIcon as ArrowRight } from "@phosphor-icons/react/dist/icons/ArrowRight";
import { BookOpenIcon as BookOpen } from "@phosphor-icons/react/dist/icons/BookOpen";
import type {
  Course,
  Lesson,
  Locale,
} from "../../../packages/contracts/index.js";
import type { StudyPlan } from "../../../packages/contracts/study-plan.js";
import { api } from "./api.js";
import { AudioSample } from "./audio-sample.js";
import { SpatialReviewActions } from "./spatial-review-actions.js";

export function SpatialLearningDeck({
  userId,
  language,
  locale,
  course,
  go,
  onAuth,
  revision = 0,
}: {
  userId?: string;
  language: string;
  locale: Locale;
  course?: Course;
  go: (route: string) => void;
  onAuth: () => void;
  revision?: number;
}) {
  const [plan, setPlan] = useState<StudyPlan | null>(null);
  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  const c =
    locale === "vi"
      ? {
          title: "Bài học hiện tại",
          resume: "Học tiếp ngay",
          open: "Mở khóa học",
          placement: "Làm kiểm tra đầu vào",
          choose: "Chọn khóa học",
          login: "Đăng nhập để học",
          word: "Từ vựng hôm nay",
          error: "Chưa tải được lộ trình.",
          retry: "Thử lại",
        }
      : locale === "zh"
        ? {
            title: "当前学习",
            resume: "立即继续学习",
            open: "打开课程",
            placement: "开始分级测试",
            choose: "选择课程",
            login: "登录学习",
            word: "今日词汇",
            error: "暂时无法加载学习计划。",
            retry: "重试",
          }
        : {
            title: "Current study",
            resume: "Continue learning",
            open: "Open course",
            placement: "Take placement",
            choose: "Choose a course",
            login: "Sign in to learn",
            word: "Today's vocabulary",
            error: "Study plan could not be loaded.",
            retry: "Try again",
          };
  useEffect(() => {
    const controller = new AbortController();
    setPlan(null);
    setLesson(null);
    setFailed(false);
    if (userId)
      void api<StudyPlan>("/study-plan", "GET", undefined, controller.signal)
        .then((value) => {
          if (!controller.signal.aborted) setPlan(value);
        })
        .catch(() => {
          if (!controller.signal.aborted) setFailed(true);
        });
    return () => controller.abort();
  }, [userId, language, revision, retry]);
  const enrolled = Array.isArray(plan?.enrollments)
    ? plan.enrollments.filter((item) => item.language === language)
    : [];
  const current =
    enrolled?.find((item) => item.status === "ready" && item.next) ??
    enrolled?.[0];
  const next = current?.status === "ready" ? current.next : null;
  useEffect(() => {
    const controller = new AbortController();
    setLesson(null);
    if (next)
      void api<Lesson>(
        `/lessons/${encodeURIComponent(next.id)}`,
        "GET",
        undefined,
        controller.signal,
      )
        .then((value) => {
          if (!controller.signal.aborted) setLesson(value);
        })
        .catch(() => {});
    return () => controller.abort();
  }, [next?.id, userId]);
  const word = Array.isArray(lesson?.vocabulary) && lesson.vocabulary.length
    ? lesson.vocabulary[
        (Number(String(plan?.day ?? "").replaceAll("-", "")) || 0) % lesson.vocabulary.length
      ]
    : null;
  const title = current?.title ?? course?.title;
  const label = !userId
    ? c.login
    : next
      ? c.resume
      : current?.status === "placement-required" ||
          current?.status === "course-access-required"
        ? c.placement
        : title
          ? c.open
          : c.choose;
  return (
    <section className="spatial-direct-deck" aria-label={c.title}>
      <div className="direct-deck-head">
        <span className="direct-deck-eyebrow">{c.title}</span>
        <h3 title={title?.[locale] ?? title?.en ?? c.choose}>{title?.[locale] ?? title?.en ?? c.choose}</h3>
        {next && <p className="direct-deck-next">{next.title[locale] ?? next.title.en}</p>}
      </div>

      {word && lesson && (
        <div className="direct-deck-vocabulary">
          <div className="direct-deck-vocab-text">
            <span className="vocab-kicker">{c.word}</span>
            <div className="vocab-term-line">
              <strong>{word.term}</strong>
              {word.pinyin && <small>{word.pinyin}</small>}
              <span className="vocab-meaning">· {word.meaning[locale] ?? word.meaning.en}</span>
            </div>
          </div>
          <div className="direct-deck-vocab-audio">
            <AudioSample
              key={`${lesson.id}:${word.term}`}
              lesson={{ text: word.term, audioLocale: lesson.audioLocale }}
            />
          </div>
        </div>
      )}

      <button
        type="button"
        className="capsule-start-btn"
        onClick={() => {
          if (!userId) onAuth();
          else
            go(
              next
                ? `lesson/${next.id}`
                : current
                  ? `courses/${current.courseId}`
                  : course
                    ? `courses/${course.id}`
                    : "courses",
            );
        }}
      >
        <BookOpen size={18} weight="bold" />
        <span>{label}</span>
        <ArrowRight size={17} weight="bold" />
      </button>

      <SpatialReviewActions userId={userId} locale={locale} go={go} />

      {failed && (
        <p role="status">
          {c.error}{" "}
          <button type="button" onClick={() => setRetry((n) => n + 1)}>
            {c.retry}
          </button>
        </p>
      )}
    </section>
  );
}
