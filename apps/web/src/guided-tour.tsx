import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { Locale } from "../../../packages/contracts/index.js";
import { AppIcon } from "./app-icons.js";
import {
  completeTour,
  evaluateTourTrigger,
  readTourState,
  touchTourActivity,
  writeTourState,
  type TourTrigger,
} from "./tour-state.js";

const dismissedSessionTours = new Set<string>();

interface TourStep {
  selector?: string;
  title: Record<Locale, string>;
  body: Record<Locale, string>;
}

const TOUR_STEPS: Record<string, readonly TourStep[]> = {
  welcome: [
    {
      selector: '[data-testid="learner-level-bar"]',
      title: {
        vi: "Chào mừng đến Polyglot!",
        en: "Welcome to Polyglot!",
        zh: "欢迎来到 Polyglot！",
      },
      body: {
        vi: "Đây là thanh cấp độ & XP của bạn. Hoàn thành bài học và bài kiểm tra nhỏ để thăng cấp mỗi ngày.",
        en: "This is your Level & XP bar. Complete lessons and quick mini-quizzes to level up steadily.",
        zh: "这是你的等级与经验值进度条。完成课程和随堂小测即可每日升级。",
      },
    },
    {
      selector: '[data-testid="basic-floating-dock"], .spatial-dock, .celestial-moon-widget',
      title: {
        vi: "Điều hướng gọn nhẹ bên dưới",
        en: "Clean Navigation Dock",
        zh: "底部轻量导航栏",
      },
      body: {
        vi: "Chuyển nhanh giữa Trang chủ, Khóa học, Bạn đồng hành, Xưởng luyện và Thư viện chỉ bằng một chạm.",
        en: "Jump effortlessly between Home, Courses, Companion, Workshop, and Library in one tap.",
        zh: "一键切换主页、课程、伙伴、练习坊与资料库。",
      },
    },
    {
      selector: ".global-assistant-dock button",
      title: {
        vi: "Trợ lý & Tra cứu tức thì",
        en: "Instant Tutor & Lookup",
        zh: "随时随地的助手与词典",
      },
      body: {
        vi: "Bấm trợ lý ở góc hoặc nhấn Ctrl+K bất cứ lúc nào (tự động tắt khi thi cử để đảm bảo công bằng).",
        en: "Tap the assistant or press Ctrl+K anytime (automatically disabled during exams).",
        zh: "可随时打开助教或按 Ctrl+K 查词（考试期间会自动关闭以保障公平）。",
      },
    },
  ],
  courses: [
    {
      selector: ".courses-grid, .course-list, main#main-content",
      title: {
        vi: "Lộ trình từ con số 0",
        en: "Guided Path from Zero",
        zh: "从零开始的清晰路线",
      },
      body: {
        vi: "Nếu mới bắt đầu, hãy chọn khóa A0 / HSK 0 với audio chậm 0.85× và bài kiểm tra nhỏ sau mỗi 2 bài học.",
        en: "If you are starting from scratch, pick the A0 / HSK 0 track with slow 0.85× audio and mini-quizzes every 2 lessons.",
        zh: "零基础学习者推荐先选 A0 / HSK 0 课程，内置 0.85× 慢速听力与每两课一次小测。",
      },
    },
  ],
  pet: [
    {
      selector: ".pet-stage-card, main#main-content",
      title: {
        vi: "Bạn đồng hành học tập",
        en: "Your Study Companion",
        zh: "你的学习伙伴",
      },
      body: {
        vi: "Hoàn thành bài học, SRS và mini-quiz để nhận thức ăn chăm sóc bạn đồng hành và mở khóa tiến hóa.",
        en: "Complete lessons, SRS reviews, and mini-quizzes to earn treats and evolve your companion.",
        zh: "完成课程、记忆复习和随堂小测即可获得口粮并解锁伙伴进化。",
      },
    },
  ],
  workshop: [
    {
      selector: "main#main-content",
      title: {
        vi: "Xưởng viết, nói & Trò chơi",
        en: "Writing, Speaking & Arena",
        zh: "书写、口语与竞技坊",
      },
      body: {
        vi: "Tập gõ Pinyin/IPA, thu âm giọng nói tại thiết bị và thử các trò chơi rèn phản xạ ngôn ngữ.",
        en: "Practice typing Pinyin/IPA, record speech locally, and sharpen reflexes with quick language games.",
        zh: "在这里练习拼音/音标输入、本地录音对比以及语言反应小游戏。",
      },
    },
  ],
  library: [
    {
      selector: "main#main-content",
      title: {
        vi: "Thư viện tài liệu đa ngữ",
        en: "Multilingual Vault Library",
        zh: "多语种阅读资料库",
      },
      body: {
        vi: "Tìm bài đọc phân cấp và điểm ngữ pháp theo tiếng Việt, English, 中文 hoặc Pinyin.",
        en: "Search graded readers and grammar notes using Vietnamese, English, Chinese, or Pinyin.",
        zh: "支持用越南语、英语、中文或拼音搜索分级阅读和语法指南。",
      },
    },
  ],
  practice: [
    {
      selector: "main#main-content",
      title: {
        vi: "Phòng luyện tập cùng nhau",
        en: "Live Practice Room",
        zh: "结伴口语与对话室",
      },
      body: {
        vi: "Ghép cặp luyện hội thoại theo trình độ với phụ đề trực tiếp và chấm điểm Elo công bằng.",
        en: "Match with peers at your skill level with live captions and fair Elo matchmaking.",
        zh: "按当前水平匹配练习伙伴，提供实时字幕与公平天梯评级。",
      },
    },
  ],
  settings: [
    {
      selector: "main#main-content",
      title: {
        vi: "Tùy biến giao diện Đơn giản / 3D",
        en: "Customize Simple / 3D View",
        zh: "切换简约或 3D 视图",
      },
      body: {
        vi: "Chế độ Đơn giản mặc định nhẹ mượt cho mọi máy; bạn có thể bật 3D Cinematic và đổi bảng màu bất kỳ lúc nào.",
        en: "Simple view stays ultra-fast by default; you can switch to Cinematic 3D and custom color presets anytime.",
        zh: "默认简约模式轻快流畅，你可随时在设置中切换 3D 沉浸视图或主题配色。",
      },
    },
  ],
};

function findHighlightRect(selector?: string): DOMRect | null {
  if (!selector || typeof document === "undefined") return null;
  const el = document.querySelector<HTMLElement>(selector);
  if (!el) return null;
  const rect = el.getBoundingClientRect();
  if (rect.width < 8 || rect.height < 8) return null;
  return rect;
}

export function GuidedTour({
  userId,
  page,
  locale,
  examMode,
  studyFocus = false,
}: {
  userId?: string | null;
  page: string;
  locale: Locale;
  examMode: boolean;
  studyFocus?: boolean;
}) {
  const [active, setActive] = useState<TourTrigger | null>(null);
  const [stepIndex, setStepIndex] = useState(0);
  const [spotlightRect, setSpotlightRect] = useState<DOMRect | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (examMode || studyFocus || !userId) {
      setActive(null);
      return;
    }
    const existing = readTourState(userId);
    const trigger = evaluateTourTrigger(existing, page, Date.now());
    if (!trigger || dismissedSessionTours.has(`${userId}:${trigger.tourId}`)) {
      setActive(null);
      if (existing) {
        writeTourState(userId, touchTourActivity(existing, Date.now()));
      }
      return;
    }
    const isRouteReady = () => {
      if (typeof document === "undefined") return true;
      const main = document.getElementById("main-content");
      if (!main) return true;
      if (main.querySelector('[data-testid="app-loader"]')) return false;
      return Boolean(main.querySelector("h1, h2, section, article, .vault-hero-header, .user-docs-studio"));
    };
    const activateNow = () => {
      setStepIndex(0);
      setActive(trigger);
    };
    if (isRouteReady()) {
      activateNow();
      return;
    }
    setActive(null);
    let cancelled = false;
    let rafId = 0;
    const check = () => {
      if (cancelled) return;
      if (isRouteReady()) {
        observer?.disconnect();
        activateNow();
      }
    };
    const mainEl = typeof document !== "undefined" ? document.getElementById("main-content") : null;
    const observer =
      mainEl && typeof MutationObserver !== "undefined"
        ? new MutationObserver(() => {
            if (rafId) cancelAnimationFrame(rafId);
            rafId = requestAnimationFrame(check);
          })
        : null;
    observer?.observe(mainEl!, { childList: true, subtree: true });
    rafId = requestAnimationFrame(check);
    return () => {
      cancelled = true;
      if (rafId) cancelAnimationFrame(rafId);
      observer?.disconnect();
    };
  }, [userId, page, examMode, studyFocus]);

  const steps = active ? (TOUR_STEPS[active.tourId] ?? TOUR_STEPS.welcome ?? []) : [];
  const currentStep = steps[stepIndex];

  useEffect(() => {
    if (!active || !currentStep || examMode || studyFocus) {
      setSpotlightRect(null);
      return;
    }
    const update = () => {
      setSpotlightRect(findHighlightRect(currentStep.selector));
    };
    update();
    window.addEventListener("resize", update, { passive: true });
    window.addEventListener("scroll", update, { passive: true, capture: true });
    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update, { capture: true });
    };
  }, [active, currentStep, examMode, studyFocus]);

  useEffect(() => {
    if (!active || examMode || studyFocus) return;
    popoverRef.current?.focus();
  }, [active, stepIndex, examMode, studyFocus]);

  const finish = () => {
    if (userId && active) {
      dismissedSessionTours.add(`${userId}:${active.tourId}`);
      const next = completeTour(readTourState(userId), active.tourId, page, Date.now());
      writeTourState(userId, next);
    }
    setActive(null);
  };

  useEffect(() => {
    if (!active || examMode || studyFocus) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        finish();
        return;
      }
      if (event.key === "Tab" && popoverRef.current) {
        const focusables = Array.from(
          popoverRef.current.querySelectorAll<HTMLElement>(
            'button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])',
          ),
        );
        if (!focusables.length) return;
        const first = focusables[0]!;
        const last = focusables[focusables.length - 1]!;
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active, examMode, studyFocus, userId, page]);

  if (examMode || studyFocus || !userId || !active || !currentStep) {
    return null;
  }

  const returnBanner =
    active.trigger === "returning_30d"
      ? locale === "vi"
        ? "Rất vui được gặp lại bạn!"
        : locale === "zh"
          ? "欢迎回来！"
          : "Welcome back!"
      : locale === "vi"
        ? "Hướng dẫn nhanh"
        : locale === "zh"
          ? "快速引导"
          : "Quick Tour";

  const overlay = (
    <div
      className="guided-tour-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={currentStep.title[locale]}
      data-testid="guided-tour-popover"
      data-tour-id={active.tourId}
      data-tour-trigger={active.trigger}
    >
      {spotlightRect && (
        <div
          className="guided-tour-highlight"
          aria-hidden="true"
          style={{
            top: `${Math.max(4, spotlightRect.top - 6)}px`,
            left: `${Math.max(4, spotlightRect.left - 6)}px`,
            width: `${spotlightRect.width + 12}px`,
            height: `${spotlightRect.height + 12}px`,
          }}
        />
      )}
      <div className="guided-tour-popover" ref={popoverRef} tabIndex={-1}>
        <div className="guided-tour-head">
          <span className="guided-tour-pill">
            <AppIcon name="compass" size={15} />
            <span>{returnBanner}</span>
          </span>
          <button
            type="button"
            className="guided-tour-close"
            data-testid="guided-tour-close"
            onClick={(event) => {
              event.stopPropagation();
              finish();
            }}
            aria-label={locale === "vi" ? "Bỏ qua hướng dẫn" : locale === "zh" ? "跳过引导" : "Skip tour"}
          >
            <AppIcon name="close" size={15} />
          </button>
        </div>
        <h3 className="guided-tour-title">{currentStep.title[locale]}</h3>
        <p className="guided-tour-body">{currentStep.body[locale]}</p>
        <div className="guided-tour-footer">
          <span className="guided-tour-step-count">
            {stepIndex + 1} / {steps.length}
          </span>
          <div className="guided-tour-actions">
            {stepIndex > 0 && (
              <button
                type="button"
                className="guided-tour-btn"
                onClick={(event) => {
                  event.stopPropagation();
                  setStepIndex((i) => Math.max(0, i - 1));
                }}
              >
                <AppIcon name="chevron-left" size={14} />
                <span>{locale === "vi" ? "Trước" : locale === "zh" ? "上一步" : "Back"}</span>
              </button>
            )}
            <button
              type="button"
              className="guided-tour-btn primary"
              data-testid="guided-tour-dismiss"
              onClick={(event) => {
                event.stopPropagation();
                if (stepIndex + 1 < steps.length) {
                  setStepIndex((i) => i + 1);
                } else {
                  finish();
                }
              }}
            >
              <span>
                {stepIndex + 1 < steps.length
                  ? locale === "vi"
                    ? "Tiếp"
                    : locale === "zh"
                      ? "下一步"
                      : "Next"
                  : locale === "vi"
                    ? "Đã hiểu"
                    : locale === "zh"
                      ? "完成"
                      : "Got it"}
              </span>
              {stepIndex + 1 < steps.length && (
                <AppIcon name="chevron-right" size={14} />
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  if (typeof document !== "undefined" && document.body) {
    return createPortal(overlay, document.body);
  }
  return overlay;
}
