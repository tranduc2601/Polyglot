import React, { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { Locale, PresentationMode, ThemeMode, User } from "../../../packages/contracts/index.js";
import { getBirthDateBounds, isValidBirthDate } from "../../../packages/contracts/age.js";
import { errorMessage } from "../../../packages/contracts/errors.js";
import {
  ApiError,
  login as loginAccount,
  register as registerAccount,
  type DisplayError,
} from "./api.js";
import { translator } from "./i18n.js";
import { Alert } from "./ui.js";
import { AppIcon } from "./app-icons.js";
import { Moon, Sun } from "./shell/phosphor-types.js";
import { resolveLampDarkActive } from "./book-hanging-lamp.js";
import type { LegalPageDoc } from "./legal-pages.js";
import {
  MOBILE_PAGE_TURN_ANIMATION_MS,
  MOBILE_PAGE_TURN_SETTLE_MS,
  NOTEBOOK_VISIT_STORAGE_KEY,
  PAGE_CURL_ANIMATION_MS,
  PAGE_CURL_SETTLE_MS,
  PAGE_FLIP_DRAG_DEADZONE_PX,
  clampFlipProgress,
  classifyMobileDragIntent,
  classifyNotebookVisit,
  computeDragFlipProgress,
  computeMobileDragProgress,
  computeMobileSpineTurn,
  computeSpinePageTurn,
  isWithinMobileOsEdgeGuard,
  resolveBookSpreadLayout,
  resolveFoldShadowOpacity,
  resolveLeafAngleDeg,
  resolveMobileCoverTargetRegister,
  resolveMobileDragTurnKind,
  serializeNotebookVisitMarker,
  shouldCommitMobileTurn,
  shouldCommitPageFlip,
  shouldEnableBookPageCurl,
  shouldEnableMobileBookTurn,
  shouldInitiateBookDrag,
  type MobileDragIntent,
  type MobileNotebookVisitState,
  type MobilePageTurnGeometry,
  type MobilePageTurnKind,
  type PageFlipDirection,
  type SpinePageTurnGeometry,
} from "./book-page-turner.js";

export const GUEST_LANDING_ROUTE = "courses" as const;

const AUTH_TAB_ROLE = "tab" as const;

export type AuthLegalTab = "terms" | "privacy";

export interface AuthLegalModalProps {
  open: boolean;
  locale: Locale;
  activeTab: AuthLegalTab;
  scrolledToBottom: boolean;
  doc?: LegalPageDoc | null;
  onTabChange: (tab: AuthLegalTab) => void;
  onReachBottom: () => void;
  onAccept: () => void;
  onClose: () => void;
}

export function AuthLegalModal({
  open,
  locale,
  activeTab,
  scrolledToBottom,
  doc: providedDoc,
  onTabChange,
  onReachBottom,
  onAccept,
  onClose,
}: AuthLegalModalProps) {
  const t = translator(locale);
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const bodyRef = useRef<HTMLDivElement | null>(null);
  const [loadedDoc, setLoadedDoc] = useState<LegalPageDoc | null>(null);
  const onCloseRef = useRef(onClose);
  const onReachBottomRef = useRef(onReachBottom);
  onCloseRef.current = onClose;
  onReachBottomRef.current = onReachBottom;

  useEffect(() => {
    if (!open || providedDoc) return;
    let cancelled = false;
    void import("./legal-pages.js").then((m) => {
      if (!cancelled) {
        setLoadedDoc(m.getLegalDocument(activeTab, locale));
      }
    });
    return () => {
      cancelled = true;
    };
  }, [open, activeTab, locale, providedDoc]);

  const doc = providedDoc ?? loadedDoc;

  useEffect(() => {
    if (!open || typeof document === "undefined") return;
    const dialog = dialogRef.current;
    if (!dialog) return;
    const previousFocus =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    dialog.focus();
    const getFocusable = () =>
      Array.from(
        dialog.querySelectorAll<HTMLElement>(
          'button:not(:disabled), a[href], [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((el) => el.getClientRects().length > 0);
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onCloseRef.current();
        return;
      }
      if (e.key !== "Tab") return;
      const items = getFocusable();
      if (!items.length) {
        e.preventDefault();
        dialog.focus();
        return;
      }
      const first = items[0]!;
      const last = items[items.length - 1]!;
      if (e.shiftKey) {
        if (document.activeElement === first || !dialog.contains(document.activeElement)) {
          e.preventDefault();
          last.focus();
        }
      } else if (document.activeElement === last || !dialog.contains(document.activeElement)) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      if (previousFocus?.isConnected) previousFocus.focus();
    };
  }, [open]);

  useEffect(() => {
    if (!open || !doc || typeof window === "undefined") return;
    const body = bodyRef.current;
    if (!body) return;
    body.scrollTop = 0;
    const rafId = window.requestAnimationFrame(() => {
      if (
        body.clientHeight > 0 &&
        body.scrollHeight > 0 &&
        body.scrollHeight <= body.clientHeight + 16
      ) {
        onReachBottomRef.current();
      }
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [open, activeTab, doc]);

  if (!open) return null;
  const content = (
    <div
      className="auth-legal-modal-backdrop"
      data-testid="auth-legal-modal-backdrop"
      data-backdrop-dismiss="false"
    >
      <div
        ref={dialogRef}
        className="auth-legal-modal"
        data-testid="auth-legal-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
      >
        <div className="auth-legal-modal-header">
          <h2 id={titleId} className="auth-legal-modal-title">
            {t("legalModalTitle")}
          </h2>
          <button
            type="button"
            className="auth-legal-modal-close"
            data-testid="auth-legal-modal-close"
            aria-label={t("legalModalClose")}
            title={t("legalModalClose")}
            onClick={onClose}
          >
            <AppIcon name="close" size={18} aria-hidden="true" />
          </button>
        </div>
        <div
          className="auth-legal-modal-tabs"
          role="group"
          aria-label={t("legalModalTabsLabel")}
        >
          <button
            type="button"
            className={`auth-legal-modal-tab${activeTab === "terms" ? " is-active" : ""}`}
            data-testid="auth-legal-modal-tab-terms"
            aria-pressed={activeTab === "terms"}
            onClick={() => onTabChange("terms")}
          >
            {t("signupLegalTerms")}
          </button>
          <button
            type="button"
            className={`auth-legal-modal-tab${activeTab === "privacy" ? " is-active" : ""}`}
            data-testid="auth-legal-modal-tab-privacy"
            aria-pressed={activeTab === "privacy"}
            onClick={() => onTabChange("privacy")}
          >
            {t("signupLegalPrivacy")}
          </button>
        </div>
        <div
          ref={bodyRef}
          className="auth-legal-modal-body"
          data-testid="auth-legal-modal-body"
          tabIndex={0}
          onScroll={(e) => {
            if (!doc) return;
            const el = e.currentTarget;
            if (el.scrollTop + el.clientHeight >= el.scrollHeight - 16) {
              onReachBottom();
            }
          }}
        >
          {doc ? (
            <>
              <div className="auth-legal-modal-doc-head">
                <h3>{doc.title}</h3>
                <p>{doc.subtitle}</p>
              </div>
              {doc.sections.map((section) => (
                <section key={section.heading} className="auth-legal-modal-section">
                  <h4>{section.heading}</h4>
                  {section.paragraphs?.map((para, idx) => (
                    <p key={idx}>{para}</p>
                  ))}
                  {section.bullets && (
                    <ul>
                      {section.bullets.map((item, idx) => (
                        <li key={idx}>{item}</li>
                      ))}
                    </ul>
                  )}
                </section>
              ))}
            </>
          ) : (
            <p className="auth-legal-modal-loading">{t("loading")}</p>
          )}
        </div>
        <div className="auth-legal-modal-footer">
          {!scrolledToBottom && (
            <p
              className="auth-legal-modal-scroll-hint"
              data-testid="auth-legal-modal-scroll-hint"
            >
              {t("legalModalScrollHint")}
            </p>
          )}
          <button
            type="button"
            className="primary auth-legal-modal-accept"
            data-testid="auth-legal-modal-accept"
            disabled={!scrolledToBottom}
            onClick={onAccept}
          >
            {t("legalModalAccept")}
          </button>
        </div>
      </div>
    </div>
  );

  if (typeof document !== "undefined" && document.body) {
    return createPortal(content, document.body);
  }
  return content;
}

export type AuthFieldErrorCode =
  | "INVALID_EMAIL"
  | "INVALID_PASSWORD"
  | "INVALID_NAME"
  | "INVALID_BIRTH_DATE";

const AUTH_FIELD_ERROR_CODES = new Set<string>([
  "INVALID_EMAIL",
  "INVALID_PASSWORD",
  "INVALID_NAME",
  "INVALID_BIRTH_DATE",
]);

export const CONFIRM_MISMATCH_DEBOUNCE_MS = 350;

export function isAuthFieldErrorCode(code: string): code is AuthFieldErrorCode {
  return AUTH_FIELD_ERROR_CODES.has(code);
}

export function getAuthFieldInvalidState(
  fieldErrorCode: string | null | undefined,
  showPasswordMismatch: boolean,
): {
  name: boolean;
  email: boolean;
  password: boolean;
  confirmPassword: boolean;
  dateOfBirth: boolean;
} {
  return {
    name: fieldErrorCode === "INVALID_NAME",
    email: fieldErrorCode === "INVALID_EMAIL",
    password: fieldErrorCode === "INVALID_PASSWORD",
    confirmPassword: showPasswordMismatch,
    dateOfBirth: fieldErrorCode === "INVALID_BIRTH_DATE",
  };
}

let authDraft = {
  register: false,
  name: "",
  email: "",
  dateOfBirth: "",
};

export function shouldShowPasswordMismatch({
  register,
  password,
  confirmPassword,
  confirmTouched,
  submitted,
}: {
  register: boolean;
  password: string;
  confirmPassword: string;
  confirmTouched: boolean;
  submitted: boolean;
}): boolean {
  return (
    register &&
    (confirmTouched || submitted) &&
    confirmPassword !== password
  );
}

export function getAuthSubmitValidationError({
  register,
  name,
  email,
  password,
  confirmPassword,
  dateOfBirth,
}: {
  register: boolean;
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
  dateOfBirth: string;
}): "INVALID_EMAIL" | "INVALID_PASSWORD" | "PASSWORD_MISMATCH" | "INVALID_NAME" | "INVALID_BIRTH_DATE" | null {
  if (
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
    email.trim().length > 254
  ) {
    return "INVALID_EMAIL";
  }
  if (password.length < 10 || password.length > 256) {
    return "INVALID_PASSWORD";
  }
  if (register && (!name.trim() || name.trim().length > 80)) {
    return "INVALID_NAME";
  }
  if (register && confirmPassword !== password) {
    return "PASSWORD_MISMATCH";
  }
  if (register && !isValidBirthDate(dateOfBirth)) {
    return "INVALID_BIRTH_DATE";
  }
  return null;
}

export const TURNSTILE_SCRIPT_URL =
  "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

export interface TurnstileApi {
  render: (
    el: HTMLElement,
    opts: {
      sitekey: string;
      callback: (token: string) => void;
      "expired-callback"?: () => void;
      "error-callback"?: () => void;
    },
  ) => string;
  remove?: (id: string) => void;
}

type TurnstileWindow = {
  turnstile?: TurnstileApi;
};

type TurnstileScriptLike = {
  src: string;
  async: boolean;
  defer: boolean;
  addEventListener: (
    event: "load" | "error",
    handler: () => void,
    options?: { once?: boolean },
  ) => void;
};

type TurnstileDocumentLike = {
  head?: { appendChild: (node: unknown) => unknown } | null;
  documentElement?: { appendChild: (node: unknown) => unknown } | null;
  querySelector?: (selector: string) => TurnstileScriptLike | null;
  createElement: (tag: string) => TurnstileScriptLike;
};

const turnstileLoadPromises = new WeakMap<object, Promise<TurnstileApi | null>>();

export function ensureTurnstileScript(
  doc: TurnstileDocumentLike,
  win: TurnstileWindow,
): Promise<TurnstileApi | null> {
  if (win.turnstile) return Promise.resolve(win.turnstile);
  const existingPromise = turnstileLoadPromises.get(doc);
  if (existingPromise) return existingPromise;
  const loader = new Promise<TurnstileApi | null>((resolve) => {
    const onLoad = () => {
      if (win.turnstile) {
        resolve(win.turnstile);
      } else {
        turnstileLoadPromises.delete(doc);
        resolve(null);
      }
    };
    const onError = () => {
      turnstileLoadPromises.delete(doc);
      resolve(null);
    };
    const existingTag = doc.querySelector?.(
      `script[src="${TURNSTILE_SCRIPT_URL}"]`,
    );
    if (existingTag) {
      existingTag.addEventListener("load", onLoad, { once: true });
      existingTag.addEventListener("error", onError, { once: true });
      return;
    }
    const parent = doc.head ?? doc.documentElement;
    if (!parent) {
      turnstileLoadPromises.delete(doc);
      resolve(null);
      return;
    }
    const scriptEl = doc.createElement("script");
    scriptEl.src = TURNSTILE_SCRIPT_URL;
    scriptEl.async = true;
    scriptEl.defer = true;
    scriptEl.addEventListener("load", onLoad, { once: true });
    scriptEl.addEventListener("error", onError, { once: true });
    parent.appendChild(scriptEl);
  });
  turnstileLoadPromises.set(doc, loader);
  return loader;
}

export function mountTurnstileWidget(params: {
  siteKey: string;
  container: HTMLElement | null;
  onToken: (token: string) => void;
  win?: TurnstileWindow;
  doc?: TurnstileDocumentLike;
}): () => void {
  const key = params.siteKey.trim();
  if (!key || !params.container) return () => {};
  const targetWin =
    params.win ??
    (typeof window !== "undefined" ? (window as unknown as TurnstileWindow) : undefined);
  const targetDoc =
    params.doc ??
    (typeof document !== "undefined"
      ? (document as unknown as TurnstileDocumentLike)
      : undefined);
  if (!targetWin || !targetDoc) return () => {};
  let disposed = false;
  let widgetId: string | null = null;
  let activeApi: TurnstileApi | null = null;
  const renderWith = (api: TurnstileApi | null) => {
    if (disposed || !api || !params.container) return;
    activeApi = api;
    widgetId = api.render(params.container, {
      sitekey: key,
      callback: (token) => {
        if (!disposed) params.onToken(token);
      },
      "expired-callback": () => {
        if (!disposed) params.onToken("");
      },
      "error-callback": () => {
        if (!disposed) params.onToken("");
      },
    });
  };
  if (targetWin.turnstile) {
    renderWith(targetWin.turnstile);
  } else {
    void ensureTurnstileScript(targetDoc, targetWin).then(renderWith);
  }
  return () => {
    disposed = true;
    if (activeApi && widgetId !== null) {
      activeApi.remove?.(widgetId);
      widgetId = null;
    }
  };
}

export function resolveTurnstileSiteKey(override?: string): string {
  if (typeof override === "string") return override.trim();
  const env = (import.meta as { env?: Record<string, string | undefined> }).env;
  return typeof env?.VITE_TURNSTILE_SITE_KEY === "string"
    ? env.VITE_TURNSTILE_SITE_KEY.trim()
    : "";
}

const AUTH_EXPERIENCE_COPY: Record<
  Locale,
  {
    chip: string;
    curriculumTitle: string;
    curriculumBody: string;
    memoryTitle: string;
    memoryBody: string;
    guestTitle: string;
    guestBody: string;
    guestCta: string;
    curlToSignup: string;
    curlToLogin: string;
    tocHeading: string;
    tocChapters: ReadonlyArray<{ numeral: string; title: string; tag: string }>;
    notesHeading: string;
    notesSubtitle: string;
    notesItems: ReadonlyArray<{ index: string; title: string; detail: string }>;
  }
> = {
  vi: {
    chip: "Học thuật ba ngôn ngữ · Không gian 3D & Sổ tay 2D",
    curriculumTitle: "Giáo trình EN · ZH · VI",
    curriculumBody: "Lộ trình từ A0 đến C2 và HSK 1–9 với âm thanh bản ngữ cùng luyện viết nét.",
    memoryTitle: "Trí nhớ thích ứng FSRS-5",
    memoryBody: "Tự động lên lịch ôn tập đúng thời điểm sắp quên cho từng mục từ và ngữ pháp.",
    guestTitle: "Trải nghiệm trước khi tạo tài khoản",
    guestBody: "Khám phá không gian học tập và giáo trình mẫu ngay lập tức.",
    guestCta: "Trải nghiệm không cần đăng nhập",
    curlToSignup: "Kéo hoặc nhấn để lật sang trang Tạo tài khoản",
    curlToLogin: "Kéo hoặc nhấn để lật lại trang Đăng nhập",
    tocHeading: "Mục lục",
    tocChapters: [
      { numeral: "I.", title: "Tiếng Anh · A0–C2", tag: "CEFR" },
      { numeral: "II.", title: "Tiếng Trung · HSK 0–9", tag: "Nét & âm" },
      { numeral: "III.", title: "Kho bài học & Đề thi thử", tag: "Luyện tập" },
    ],
    notesHeading: "Nhật ký học tập",
    notesSubtitle: "Thiết lập nhịp độ vững chắc ngay từ trang đầu tiên.",
    notesItems: [
      {
        index: "01",
        title: "Ôn tập thích ứng FSRS-5",
        detail: "Nhắc lại từ vựng và mẫu câu đúng sát điểm quên để giữ trí nhớ bền vững.",
      },
      {
        index: "02",
        title: "Tách riêng gõ phím & viết tay",
        detail: "Rèn tốc độ phản xạ trên bàn phím song song với luyện nét chữ Hán chuẩn thứ tự.",
      },
      {
        index: "03",
        title: "Ba lớp ngôn ngữ độc lập",
        detail: "Tùy chọn riêng ngôn ngữ giao diện, lời giải thích và khóa học bất cứ lúc nào.",
      },
    ],
  },
  en: {
    chip: "Trilingual Mastery · 3D Orbit & 2D Folio",
    curriculumTitle: "EN · ZH · VI Curriculum",
    curriculumBody: "Structured CEFR A0–C2 and HSK 1–9 paths with native audio and stroke practice.",
    memoryTitle: "FSRS-5 Adaptive Memory",
    memoryBody: "Schedules spaced reviews right before forgetting across vocabulary and grammar.",
    guestTitle: "Try before creating an account",
    guestBody: "Explore the learning space and preview core lessons right away.",
    guestCta: "Continue without signing in",
    curlToSignup: "Drag or click to flip to Create account",
    curlToLogin: "Drag or click to flip back to Sign in",
    tocHeading: "Contents",
    tocChapters: [
      { numeral: "I.", title: "English · A0–C2", tag: "CEFR" },
      { numeral: "II.", title: "Chinese · HSK 0–9", tag: "Strokes" },
      { numeral: "III.", title: "Study Vault & Mock Exams", tag: "Practice" },
    ],
    notesHeading: "Study Rhythm",
    notesSubtitle: "Build a durable daily cadence from your very first page.",
    notesItems: [
      {
        index: "01",
        title: "FSRS-5 Spaced Recall",
        detail: "Reviews resurface right before memory fades across vocabulary and grammar.",
      },
      {
        index: "02",
        title: "Typing & Handwriting Split",
        detail: "Train fast keyboard fluency alongside guided Hanzi stroke-order mastery.",
      },
      {
        index: "03",
        title: "Independent Language Layers",
        detail: "Keep UI locale, explanation language, and active course completely separate.",
      },
    ],
  },
  zh: {
    chip: "三语精进 · 3D星轨与2D手账",
    curriculumTitle: "英 · 中 · 越三语课程",
    curriculumBody: "覆盖 CEFR A0–C2 与 HSK 1–9 阶梯路线，配备母语音频与笔顺书写训练。",
    memoryTitle: "FSRS-5 自适应记忆",
    memoryBody: "在遗忘临界点精准安排复习，巩固词汇、句型与听读表达。",
    guestTitle: "注册前先免费体验",
    guestBody: "立即浏览学习空间与核心课程示例。",
    guestCta: "暂不登录体验",
    curlToSignup: "拖动或点击翻页至创建账户",
    curlToLogin: "拖动或点击翻回登录页面",
    tocHeading: "目录",
    tocChapters: [
      { numeral: "I.", title: "英语 · A0–C2", tag: "CEFR" },
      { numeral: "II.", title: "中文 · HSK 0–9", tag: "笔顺语音" },
      { numeral: "III.", title: "学习资料库与模拟考", tag: "实战" },
    ],
    notesHeading: "学习手记",
    notesSubtitle: "从第一页开始建立稳定的每日学习节奏。",
    notesItems: [
      {
        index: "01",
        title: "FSRS-5 自适应复习",
        detail: "在遗忘临界点自动安排词汇与句型回顾，稳固长期记忆。",
      },
      {
        index: "02",
        title: "打字与手写分轨训练",
        detail: "兼顾键盘输入反应速度与规范笔顺书写练习。",
      },
      {
        index: "03",
        title: "三层语言彼此独立",
        detail: "界面语言、讲解语言与目标课程可随时自由组合切换。",
      },
    ],
  },
};

export function AuthThemeToggle({
  locale,
  mode,
  onChange,
  disabled,
}: {
  locale: Locale;
  mode: ThemeMode;
  onChange: (value: "light" | "dark") => void | Promise<void>;
  disabled?: boolean;
}) {
  const t = translator(locale);
  const isDark = resolveLampDarkActive(mode);
  const label = isDark ? t("switchToLightMode") : t("switchToDarkMode");

  return (
    <button
      type="button"
      className="header-icon-btn auth-theme-toggle-btn"
      data-testid="auth-theme-toggle"
      data-theme-icon={isDark ? "moon" : "sun"}
      aria-label={label}
      title={label}
      aria-pressed={isDark}
      disabled={disabled}
      onClick={() => void onChange(isDark ? "light" : "dark")}
    >
      {isDark ? (
        <Moon size={18} weight="bold" aria-hidden="true" />
      ) : (
        <Sun size={18} weight="bold" aria-hidden="true" />
      )}
    </button>
  );
}

export function AuthShowcase({
  locale,
  presentationMode = "basic",
  isRegister = false,
  onTryGuest,
}: {
  locale: Locale;
  presentationMode?: PresentationMode;
  isRegister?: boolean;
  onTryGuest?: () => void;
}) {
  const t = translator(locale);
  const copy = AUTH_EXPERIENCE_COPY[locale];
  const isBasic = presentationMode !== "cinematic";
  return (
    <div className="auth-story" data-showcase-mode={presentationMode}>
      <div className="auth-glass-chip" aria-hidden={isBasic || undefined}>
        <AppIcon name="globe" size={14} tone="cyan" />
        <span>{copy.chip}</span>
      </div>
      <div className="auth-story-editorial" data-spread-folio={isRegister ? "notes" : "contents"}>
        <div className="auth-bookplate-main">
          <a className="wordmark" href="#login">
            polyglot<span className="pill-dot dot-crimson" aria-hidden="true" />
          </a>
          {!isRegister ? (
            <>
              <h1>{t("welcome")}</h1>
              <p className="auth-bookplate-subtitle">{t("intro")}</p>
              <div className="auth-toc-section">
                <div className="auth-toc-kicker">{copy.tocHeading}</div>
                <nav
                  className="auth-toc-list"
                  data-testid="auth-toc-list"
                  aria-label={copy.tocHeading}
                >
                  {copy.tocChapters.map((chapter) => (
                    <button
                      key={chapter.numeral}
                      type="button"
                      className="auth-toc-row"
                      onClick={() => onTryGuest?.()}
                    >
                      <span className="auth-toc-numeral">{chapter.numeral}</span>
                      <span className="auth-toc-title">{chapter.title}</span>
                      <span className="auth-toc-leader" aria-hidden="true" />
                      <span className="auth-toc-tag">{chapter.tag}</span>
                    </button>
                  ))}
                </nav>
              </div>
            </>
          ) : (
            <>
              <h1>{copy.notesHeading}</h1>
              <p className="auth-bookplate-subtitle">{copy.notesSubtitle}</p>
              <ul className="auth-study-notes" data-testid="auth-study-notes">
                {copy.notesItems.map((item) => (
                  <li key={item.index} className="auth-study-note-item">
                    <span className="auth-study-note-index">{item.index}</span>
                    <div className="auth-study-note-body">
                      <div className="auth-study-note-title">{item.title}</div>
                      <p className="auth-study-note-detail">{item.detail}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
        <div className="auth-bookplate-footer">
          <hr className="auth-bookplate-rule" aria-hidden="true" />
          {onTryGuest && (
            <button
              type="button"
              className="auth-bookplate-guest-link"
              data-testid={isBasic ? "auth-guest-cta" : undefined}
              onClick={onTryGuest}
            >
              <span>{copy.guestCta}</span>
              <span className="auth-bookplate-arrow" aria-hidden="true">→</span>
            </button>
          )}
        </div>
      </div>
      <div className="auth-showcase-grid" aria-hidden={isBasic || undefined}>
        <article className="auth-showcase-card">
          <div className="auth-showcase-card-head">
            <AppIcon name="book" size={15} tone="cyan" />
            <span>{copy.curriculumTitle}</span>
          </div>
          <p>{copy.curriculumBody}</p>
        </article>
        <article className="auth-showcase-card">
          <div className="auth-showcase-card-head">
            <AppIcon name="sparkles" size={15} tone="rose" />
            <span>{copy.memoryTitle}</span>
          </div>
          <p>{copy.memoryBody}</p>
        </article>
        <article className="auth-showcase-card auth-showcase-card-wide">
          <div>
            <div className="auth-showcase-card-head">
              <AppIcon name="compass" size={15} tone="emerald" />
              <span>{copy.guestTitle}</span>
            </div>
            <p>{copy.guestBody}</p>
          </div>
          {onTryGuest && (
            <button
              type="button"
              className="auth-guest-cta-btn"
              data-testid={isBasic ? undefined : "auth-guest-cta"}
              onClick={onTryGuest}
            >
              <span>{copy.guestCta}</span>
              <AppIcon name="arrow-right" size={15} />
            </button>
          )}
        </article>
      </div>
    </div>
  );
}

function AuthBookplatePreview({
  locale,
  isRegister,
}: {
  locale: Locale;
  isRegister: boolean;
}) {
  const t = translator(locale);
  const copy = AUTH_EXPERIENCE_COPY[locale];
  return (
    <div className="auth-story-editorial auth-bookplate-preview" aria-hidden="true">
      <div className="auth-bookplate-main">
        <div className="wordmark">
          polyglot<span className="pill-dot dot-crimson" aria-hidden="true" />
        </div>
        {!isRegister ? (
          <>
            <div className="auth-bookplate-preview-title">{t("welcome")}</div>
            <p className="auth-bookplate-subtitle">{t("intro")}</p>
            <div className="auth-toc-section">
              <div className="auth-toc-kicker">{copy.tocHeading}</div>
              <div className="auth-toc-list">
                {copy.tocChapters.map((chapter) => (
                  <div key={chapter.numeral} className="auth-toc-row">
                    <span className="auth-toc-numeral">{chapter.numeral}</span>
                    <span className="auth-toc-title">{chapter.title}</span>
                    <span className="auth-toc-leader" />
                    <span className="auth-toc-tag">{chapter.tag}</span>
                  </div>
                ))}
              </div>
            </div>
          </>
        ) : (
          <>
            <div className="auth-bookplate-preview-title">{copy.notesHeading}</div>
            <p className="auth-bookplate-subtitle">{copy.notesSubtitle}</p>
            <div className="auth-study-notes">
              {copy.notesItems.map((item) => (
                <div key={item.index} className="auth-study-note-item">
                  <span className="auth-study-note-index">{item.index}</span>
                  <div className="auth-study-note-body">
                    <div className="auth-study-note-title">{item.title}</div>
                    <p className="auth-study-note-detail">{item.detail}</p>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
      <div className="auth-bookplate-footer">
        <hr className="auth-bookplate-rule" aria-hidden="true" />
        <div className="auth-bookplate-guest-link">
          <span>{copy.guestCta}</span>
          <span className="auth-bookplate-arrow" aria-hidden="true">→</span>
        </div>
      </div>
    </div>
  );
}

function AuthFolioOrbitalMotif({ layer }: { layer: "static" | "turning" }) {
  return (
    <div
      className="auth-folio-orbital-motif"
      data-testid="auth-folio-orbital-motif"
      data-motif-layer={layer}
      aria-hidden="true"
    >
      <svg
        className="auth-folio-orbital-motif-svg"
        viewBox="0 0 320 320"
        fill="none"
        focusable="false"
        aria-hidden="true"
      >
        <g transform="translate(160 160)">
          <g transform="rotate(-11)">
            <circle cx="0" cy="0" r="88" stroke="currentColor" strokeOpacity="0.28" strokeWidth="1.2" />
            <ellipse cx="0" cy="0" rx="64" ry="88" stroke="currentColor" strokeOpacity="0.18" strokeWidth="0.95" />
            <ellipse cx="0" cy="0" rx="34" ry="88" stroke="currentColor" strokeOpacity="0.16" strokeWidth="0.95" />
            <ellipse cx="0" cy="0" rx="88" ry="30" stroke="currentColor" strokeOpacity="0.16" strokeWidth="0.9" />
          </g>
          <g transform="rotate(-21)">
            <ellipse cx="0" cy="0" rx="116" ry="42" stroke="currentColor" strokeOpacity="0.38" strokeWidth="1.35" />
            <circle cx="96" cy="23" r="3.2" fill="currentColor" fillOpacity="0.72" />
          </g>
          <g transform="rotate(31)">
            <ellipse cx="0" cy="0" rx="96" ry="34" stroke="currentColor" strokeOpacity="0.32" strokeWidth="1.2" />
            <circle cx="-78" cy="-20" r="2.8" fill="currentColor" fillOpacity="0.64" />
          </g>
          <g transform="rotate(7)">
            <ellipse cx="0" cy="0" rx="138" ry="50" stroke="currentColor" strokeOpacity="0.24" strokeWidth="1.05" />
            <circle cx="-116" cy="26" r="2.6" fill="currentColor" fillOpacity="0.56" />
          </g>
        </g>
      </svg>
    </div>
  );
}

function AuthBookPreviewFace({
  locale,
  targetRegister,
}: {
  locale: Locale;
  targetRegister: boolean;
}) {
  const t = translator(locale);
  const namePlaceholder =
    locale === "vi"
      ? "Ví dụ: Nguyễn Văn An"
      : locale === "zh"
        ? "例如：张伟"
        : "e.g. Alex Morgan";
  const emailPlaceholder = locale === "vi" ? "ten@vi-du.com" : "name@example.com";
  const passwordPlaceholder =
    locale === "vi"
      ? "Tối thiểu 10 ký tự"
      : locale === "zh"
        ? "至少10个字符"
        : "At least 10 characters";

  return (
    <div className="auth-book-curl-preview" aria-hidden="true">
      <AuthFolioOrbitalMotif layer="turning" />
      <div className="auth-book-preview-inner">
        <div className="auth-header auth-preview-header">
          <div className="auth-preview-heading" data-testid="book-preview-heading">
            {t(targetRegister ? "createAccount" : "login")}
          </div>
        </div>
        <div className="auth-preview-tabs" data-testid="book-preview-tabs">
          <div
            className={`auth-preview-tab${!targetRegister ? " selected" : ""}`}
            data-testid={!targetRegister ? "book-preview-tab-selected" : undefined}
          >
            <AppIcon name="user" size={15} />
            <span>{t("login")}</span>
          </div>
          <div
            className={`auth-preview-tab${targetRegister ? " selected" : ""}`}
            data-testid={targetRegister ? "book-preview-tab-selected" : undefined}
          >
            <AppIcon name="shield" size={15} />
            <span>{t("createAccount")}</span>
          </div>
        </div>
        <div className={`auth-liquid-form auth-preview-form${targetRegister ? " is-signup" : ""}`}>
          <div className={targetRegister ? "auth-signup-row" : "auth-field-stack"}>
            {targetRegister && (
              <div className="auth-field-group">
                <span className="auth-preview-label">{t("name")}</span>
                <div className="auth-preview-input" data-testid="book-preview-first-input">
                  {namePlaceholder}
                </div>
              </div>
            )}
            <div className="auth-field-group">
              <span className="auth-preview-label">{t("email")}</span>
              <div
                className="auth-preview-input"
                data-testid={!targetRegister ? "book-preview-first-input" : undefined}
              >
                {emailPlaceholder}
              </div>
            </div>
          </div>
          <div className={targetRegister ? "auth-signup-row" : "auth-field-stack"}>
            <div className="auth-field-group">
              <span className="auth-preview-label">{t("password")}</span>
              <div className="auth-preview-input auth-preview-input-pw">
                <span className="auth-preview-pw-text">{passwordPlaceholder}</span>
                <span className="auth-preview-pw-eye" aria-hidden="true">
                  <AppIcon name="eye" size={18} />
                </span>
              </div>
            </div>
            {targetRegister && (
              <div className="auth-field-group">
                <span className="auth-preview-label">{t("confirmPassword")}</span>
                <div className="auth-preview-input auth-preview-input-pw">
                  <span className="auth-preview-pw-text">{t("confirmPasswordPlaceholder")}</span>
                  <span className="auth-preview-pw-eye" aria-hidden="true">
                    <AppIcon name="eye" size={18} />
                  </span>
                </div>
              </div>
            )}
          </div>
          {targetRegister && (
            <div className="auth-field-group">
              <span className="auth-preview-label">{t("dateOfBirth")}</span>
              <div className="auth-preview-input">mm/dd/yyyy</div>
              <small className="muted auth-dob-hint">{t("dobAgeRangeHint")}</small>
            </div>
          )}
          <div className="auth-error-slot" aria-hidden="true" />
          <div className="auth-preview-submit" data-testid="book-preview-submit">
            <AppIcon name={targetRegister ? "user" : "arrow-right"} size={16} />
            <span>{t(targetRegister ? "register" : "login")}</span>
          </div>
          {targetRegister && (
            <p
              className="auth-signup-legal-notice is-preview"
              data-testid="auth-preview-legal-notice"
            >
              {t("signupLegalPrefix")}
              <span className="auth-signup-legal-link">{t("signupLegalTerms")}</span>
              {t("signupLegalAnd")}
              <span className="auth-signup-legal-link">{t("signupLegalPrivacy")}</span>
              {t("signupLegalSuffix")}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

function readNotebookVisitState(): MobileNotebookVisitState {
  if (typeof window === "undefined") return "new";
  try {
    return classifyNotebookVisit(window.localStorage.getItem(NOTEBOOK_VISIT_STORAGE_KEY));
  } catch {
    return "new";
  }
}

function writeNotebookVisitMarker(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      NOTEBOOK_VISIT_STORAGE_KEY,
      serializeNotebookVisitMarker(Date.now()),
    );
  } catch {}
}

function AuthMobileHardcoverFace({
  locale,
  visitState,
  isTurnFace = false,
}: {
  locale: Locale;
  visitState: MobileNotebookVisitState;
  isTurnFace?: boolean;
}) {
  const t = translator(locale);
  return (
    <>
      <div className="auth-mobile-cover-spine" aria-hidden="true" />
      <div className="auth-mobile-cover-edges" aria-hidden="true" />
      <div className="auth-mobile-cover-face">
        <div
          className="auth-mobile-cover-wordmark"
          data-testid={isTurnFace ? undefined : "auth-mobile-cover-wordmark"}
        >
          polyglot<span className="auth-mobile-cover-dot">.</span>
        </div>
        {visitState === "returning-stale" && (
          <p
            className="auth-mobile-cover-whisper"
            data-testid={isTurnFace ? undefined : "auth-mobile-cover-whisper"}
          >
            {t("mobileWelcomeBackWhisper")}
          </p>
        )}
      </div>
    </>
  );
}

function AuthMobileInteriorPreview({
  locale,
  targetRegister,
}: {
  locale: Locale;
  targetRegister: boolean;
}) {
  const t = translator(locale);
  const copy = AUTH_EXPERIENCE_COPY[locale];
  const namePlaceholder =
    locale === "vi"
      ? "Ví dụ: Nguyễn Văn An"
      : locale === "zh"
        ? "例如：张伟"
        : "e.g. Alex Morgan";
  const emailPlaceholder = locale === "vi" ? "ten@vi-du.com" : "name@example.com";
  const passwordPlaceholder =
    locale === "vi"
      ? "Tối thiểu 10 ký tự"
      : locale === "zh"
        ? "至少10个字符"
        : "At least 10 characters";

  return (
    <div className="auth-mobile-interior-preview" aria-hidden="true">
      <AuthFolioOrbitalMotif layer="turning" />
      <div
        className="auth-mobile-interior-header is-preview"
        data-testid="auth-mobile-preview-header"
      >
        <span className="auth-mobile-interior-mark" aria-hidden="true">
          polyglot<span className="auth-mobile-cover-dot">.</span>
        </span>
      </div>
      <div className="auth-header auth-preview-header">
        <div className="auth-preview-heading" data-testid="auth-mobile-preview-heading">
          {t(targetRegister ? "createAccount" : "login")}
        </div>
      </div>
      <div className={`auth-liquid-form auth-preview-form${targetRegister ? " is-signup" : ""}`}>
        <div className={targetRegister ? "auth-signup-row" : "auth-field-stack"}>
          {targetRegister && (
            <div className="auth-field-group">
              <span className="auth-preview-label">{t("name")}</span>
              <div
                className="auth-preview-input"
                data-testid="auth-mobile-preview-first-input"
              >
                {namePlaceholder}
              </div>
            </div>
          )}
          <div className="auth-field-group">
            <span className="auth-preview-label">{t("email")}</span>
            <div
              className="auth-preview-input"
              data-testid={!targetRegister ? "auth-mobile-preview-first-input" : undefined}
            >
              {emailPlaceholder}
            </div>
          </div>
        </div>
        <div className={targetRegister ? "auth-signup-row" : "auth-field-stack"}>
          <div className="auth-field-group">
            <span className="auth-preview-label">{t("password")}</span>
            <div className="auth-preview-input auth-preview-input-pw">
              <span className="auth-preview-pw-text">{passwordPlaceholder}</span>
              <span className="auth-preview-pw-eye" aria-hidden="true">
                <AppIcon name="eye" size={18} />
              </span>
            </div>
          </div>
          {targetRegister && (
            <div className="auth-field-group">
              <span className="auth-preview-label">{t("confirmPassword")}</span>
              <div className="auth-preview-input auth-preview-input-pw">
                <span className="auth-preview-pw-text">{t("confirmPasswordPlaceholder")}</span>
                <span className="auth-preview-pw-eye" aria-hidden="true">
                  <AppIcon name="eye" size={18} />
                </span>
              </div>
            </div>
          )}
        </div>
        {targetRegister && (
          <div className="auth-field-group">
            <span className="auth-preview-label">{t("dateOfBirth")}</span>
            <div className="auth-preview-input">mm/dd/yyyy</div>
            <small className="muted auth-dob-hint">{t("dobAgeRangeHint")}</small>
          </div>
        )}
        <div className="auth-error-slot" aria-hidden="true" />
        <div className="auth-preview-submit" data-testid="auth-mobile-preview-submit">
          <AppIcon name={targetRegister ? "user" : "arrow-right"} size={16} />
          <span>{t(targetRegister ? "register" : "login")}</span>
        </div>
        {targetRegister && (
          <p
            className="auth-signup-legal-notice is-preview"
            data-testid="auth-preview-legal-notice"
          >
            {t("signupLegalPrefix")}
            <span className="auth-signup-legal-link">{t("signupLegalTerms")}</span>
            {t("signupLegalAnd")}
            <span className="auth-signup-legal-link">{t("signupLegalPrivacy")}</span>
            {t("signupLegalSuffix")}
          </p>
        )}
      </div>
      <div className="auth-mobile-interior-footer is-preview">
        <span
          className="auth-mobile-guest-link is-interior-footer"
          data-testid="auth-mobile-preview-guest-link"
        >
          <span>{copy.guestCta}</span>
          <span className="auth-bookplate-arrow" aria-hidden="true">→</span>
        </span>
      </div>
    </div>
  );
}

export function Auth({
  locale,
  onUser,
  initialRegister,
  initialMfaRequired,
  turnstileSiteKey,
  presentationMode = "basic",
  onModeChange,
  onTryGuest,
  initialLegalModalTab = null,
}: {
  locale: Locale;
  onUser: (u: User) => void;
  initialRegister?: boolean;
  initialMfaRequired?: boolean;
  turnstileSiteKey?: string;
  presentationMode?: PresentationMode;
  onModeChange?: (isRegister: boolean) => void;
  onTryGuest?: () => void;
  initialLegalModalTab?: AuthLegalTab | null;
}) {
  const t = translator(locale);
  const errorId = useId();
  const nameId = useId();
  const nameErrorId = useId();
  const emailId = useId();
  const emailErrorId = useId();
  const passwordId = useId();
  const passwordErrorId = useId();
  const confirmPasswordId = useId();
  const confirmErrorId = useId();
  const dobId = useId();
  const dobErrorId = useId();
  const mfaInputId = useId();
  const mfaErrorId = useId();
  const turnstileInputId = useId();
  const [notebookVisitState, setNotebookVisitState] = useState<MobileNotebookVisitState>(
    () => readNotebookVisitState(),
  );
  const [mobileBookOpen, setMobileBookOpen] = useState<boolean>(
    () => typeof initialRegister === "boolean" || Boolean(initialMfaRequired),
  );
  const [mobileTurnSession, setMobileTurnSession] = useState<{
    kind: MobilePageTurnKind;
    fromRegister: boolean;
    toRegister: boolean;
    phase: "drag" | "animating" | "settling" | "handoff";
    committed?: boolean;
  } | null>(null);
  const [register, setRegister] = useState(initialRegister ?? authDraft.register);
  const [name, setName] = useState(authDraft.name);
  const [email, setEmail] = useState(authDraft.email);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [confirmBlurred, setConfirmBlurred] = useState(false);
  const [confirmMismatchReady, setConfirmMismatchReady] = useState(false);
  const [flipDirection, setFlipDirection] = useState<PageFlipDirection | null>(null);
  const [curlSession, setCurlSession] = useState<{
    direction: PageFlipDirection;
    targetRegister: boolean;
    phase: "drag" | "animating" | "settling" | "handoff";
    isSpread: boolean;
    committed?: boolean;
  } | null>(null);
  const confirmTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const flipTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const curlRafRef = useRef<number>(0);
  const mobileTurnRafRef = useRef<number>(0);
  const formCardRef = useRef<HTMLDivElement | null>(null);
  const leafStageRef = useRef<HTMLDivElement | null>(null);
  const curlOverlayRef = useRef<HTMLDivElement | null>(null);
  const spineLeafRef = useRef<HTMLDivElement | null>(null);
  const spineCastShadowRef = useRef<HTMLDivElement | null>(null);
  const mobileTurnOverlayRef = useRef<HTMLDivElement | null>(null);
  const mobileTurnLeafRef = useRef<HTMLDivElement | null>(null);
  const mobileTurnCastShadowRef = useRef<HTMLDivElement | null>(null);
  const lastGeomRef = useRef<SpinePageTurnGeometry | null>(null);
  const lastMobileGeomRef = useRef<MobilePageTurnGeometry | null>(null);
  const stageWinCleanupRef = useRef<(() => void) | null>(null);
  const mobileWinCleanupRef = useRef<(() => void) | null>(null);
  const suppressCurlClickRef = useRef(false);
  const suppressMobileCoverClickRef = useRef(false);
  const mobileDragRef = useRef<{
    active: boolean;
    dragging: boolean;
    intent: MobileDragIntent;
    pointerId: number;
    startX: number;
    startY: number;
    lastX: number;
    lastTime: number;
    velocity: number;
    progress: number;
    kind: MobilePageTurnKind | null;
    fromRegister: boolean;
    toRegister: boolean;
  }>({
    active: false,
    dragging: false,
    intent: "pending",
    pointerId: -1,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastTime: 0,
    velocity: 0,
    progress: 0,
    kind: null,
    fromRegister: false,
    toRegister: false,
  });
  const dragRef = useRef<{
    active: boolean;
    dragging: boolean;
    pointerId: number;
    startX: number;
    startY: number;
    lastX: number;
    lastTime: number;
    velocity: number;
    progress: number;
    direction: PageFlipDirection;
    isCurl: boolean;
    isSpread: boolean;
  }>({
    active: false,
    dragging: false,
    pointerId: -1,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastTime: 0,
    velocity: 0,
    progress: 0,
    direction: "forward",
    isCurl: false,
    isSpread: true,
  });
  const mfaInputRef = useRef<HTMLInputElement | null>(null);
  const turnstileRef = useRef<HTMLDivElement | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [dateOfBirth, setDateOfBirth] = useState(authDraft.dateOfBirth);
  const [mfaRequired, setMfaRequired] = useState(Boolean(initialMfaRequired));
  const [totpCode, setTotpCode] = useState("");
  const [mfaError, setMfaError] = useState<"MFA_REQUIRED" | "INVALID_MFA_CODE" | null>(null);
  const [turnstileToken, setTurnstileToken] = useState("");
  const [fieldError, setFieldError] = useState<AuthFieldErrorCode | null>(null);
  const [error, setError] = useState<DisplayError>("");
  const [busy, setBusy] = useState(false);
  const [legalModalTab, setLegalModalTab] = useState<AuthLegalTab | null>(
    initialLegalModalTab,
  );
  const [legalAccepted, setLegalAccepted] = useState(false);
  const [legalScrolledToBottom, setLegalScrolledToBottom] = useState(false);
  const [pendingSignupAfterAccept, setPendingSignupAfterAccept] = useState(false);
  const activeTurnstileSiteKey = resolveTurnstileSiteKey(turnstileSiteKey);

  const clearConfirmTimer = () => {
    if (confirmTimerRef.current !== null) {
      clearTimeout(confirmTimerRef.current);
      confirmTimerRef.current = null;
    }
  };
  const clearFlipTimer = () => {
    if (flipTimerRef.current !== null) {
      clearTimeout(flipTimerRef.current);
      flipTimerRef.current = null;
    }
  };
  const cancelCurlRaf = () => {
    if (curlRafRef.current) {
      cancelAnimationFrame(curlRafRef.current);
      curlRafRef.current = 0;
    }
  };
  const cancelMobileTurnRaf = () => {
    if (mobileTurnRafRef.current) {
      cancelAnimationFrame(mobileTurnRafRef.current);
      mobileTurnRafRef.current = 0;
    }
  };

  const setBookDraggingAttr = (active: boolean) => {
    if (typeof document === "undefined") return;
    if (active) {
      document.documentElement.dataset.bookDragging = "true";
    } else {
      delete document.documentElement.dataset.bookDragging;
    }
  };

  useEffect(
    () => () => {
      clearConfirmTimer();
      clearFlipTimer();
      cancelCurlRaf();
      cancelMobileTurnRaf();
      stageWinCleanupRef.current?.();
      mobileWinCleanupRef.current?.();
      setBookDraggingAttr(false);
    },
    [],
  );
  useEffect(() => {
    setNotebookVisitState(readNotebookVisitState());
  }, []);
  useEffect(() => {
    if (typeof initialRegister === "boolean") {
      if (initialRegister !== register) {
        authDraft.register = initialRegister;
        setRegister(initialRegister);
      }
      setMobileBookOpen(true);
    }
  }, [initialRegister]);
  useEffect(() => {
    if (!register && mfaRequired) {
      mfaInputRef.current?.focus();
    }
  }, [register, mfaRequired]);
  useEffect(() => {
    if (!register || !activeTurnstileSiteKey) return;
    return mountTurnstileWidget({
      siteKey: activeTurnstileSiteKey,
      container: turnstileRef.current,
      onToken: setTurnstileToken,
    });
  }, [register, activeTurnstileSiteKey]);

  const scheduleMismatchCheck = (
    nextPassword: string,
    nextConfirm: string,
    blurredOrSubmitted: boolean,
  ) => {
    clearConfirmTimer();
    if (nextConfirm === nextPassword) {
      setConfirmMismatchReady(false);
      return;
    }
    if (!blurredOrSubmitted) {
      setConfirmMismatchReady(false);
      return;
    }
    setConfirmMismatchReady(false);
    confirmTimerRef.current = setTimeout(() => {
      confirmTimerRef.current = null;
      setConfirmMismatchReady(true);
    }, CONFIRM_MISMATCH_DEBOUNCE_MS);
  };

  const showPasswordMismatch = shouldShowPasswordMismatch({
    register,
    password,
    confirmPassword,
    confirmTouched: confirmMismatchReady,
    submitted,
  });

  const fieldInvalid = getAuthFieldInvalidState(fieldError, showPasswordMismatch);
  const birthDateBounds = getBirthDateBounds();

  const updateField = <K extends keyof typeof authDraft>(
    key: K,
    val: (typeof authDraft)[K],
  ) => {
    authDraft[key] = val;
    if (key === "register") setRegister(val as boolean);
    if (key === "name") {
      setName(val as string);
      if (fieldError === "INVALID_NAME") setFieldError(null);
    }
    if (key === "email") {
      setEmail(val as string);
      if (fieldError === "INVALID_EMAIL") setFieldError(null);
    }
    if (key === "dateOfBirth") {
      setDateOfBirth(val as string);
      if (fieldError === "INVALID_BIRTH_DATE") setFieldError(null);
    }
  };

  const measureBookPage = () => {
    const panel =
      leafStageRef.current?.closest("main.auth-panel") ?? leafStageRef.current;
    const spread = panel?.closest(".auth-book-spread");
    const panelRect = panel?.getBoundingClientRect();
    const spreadRect = spread?.getBoundingClientRect();
    const width = Math.max(240, panelRect?.width ?? 460);
    const height = Math.max(320, panelRect?.height ?? 560);
    const isSpread = Boolean(spreadRect && spreadRect.width > width * 1.4);
    return { width, height, isSpread };
  };

  const paintSpineTurnGeometry = (
    direction: PageFlipDirection,
    geom: SpinePageTurnGeometry,
  ) => {
    lastGeomRef.current = geom;
    const stageEl = leafStageRef.current;
    if (stageEl) {
      stageEl.style.setProperty("--flip-progress", geom.progress.toFixed(4));
      stageEl.style.setProperty(
        "--leaf-angle",
        `${resolveLeafAngleDeg(direction, geom.progress).toFixed(2)}deg`,
      );
      stageEl.style.setProperty(
        "--fold-shadow",
        String(resolveFoldShadowOpacity(geom.progress)),
      );
      stageEl.dataset.flipProgress = geom.progress.toFixed(4);
    }
    const overlay = curlOverlayRef.current;
    if (overlay) {
      overlay.style.setProperty("--spine-sheen-opacity", String(geom.sheenOpacity));
      overlay.style.setProperty("--spine-sheen-pos", `${geom.sheenPosPct}%`);
      overlay.style.setProperty("--spine-gutter-opacity", String(geom.spineShadowOpacity));
      overlay.style.setProperty("--spine-cast-opacity", String(geom.castShadowOpacity));
      overlay.style.setProperty("--spine-cast-width", `${geom.castShadowWidthPct}%`);
      overlay.style.setProperty("--spine-edge-opacity", String(geom.edgeHighlightOpacity));
    }
    if (spineLeafRef.current) {
      spineLeafRef.current.style.transform = `rotateY(${geom.rotateYDeg}deg)`;
      spineLeafRef.current.dataset.spineAngle = String(geom.rotateYDeg);
      spineLeafRef.current.dataset.spineScale = String(geom.elevationScale);
    }
    if (spineCastShadowRef.current) {
      spineCastShadowRef.current.style.opacity = geom.active
        ? String(geom.castShadowOpacity)
        : "0";
      spineCastShadowRef.current.style.width = `${geom.castShadowWidthPct}%`;
    }
  };

  useEffect(() => {
    if (curlSession && lastGeomRef.current) {
      paintSpineTurnGeometry(curlSession.direction, lastGeomRef.current);
    }
  }, [curlSession]);

  const paintMobileTurnGeometry = (geom: MobilePageTurnGeometry) => {
    lastMobileGeomRef.current = geom;
    const overlay = mobileTurnOverlayRef.current;
    if (overlay) {
      overlay.style.setProperty("--mobile-sheen-opacity", String(geom.sheenOpacity));
      overlay.style.setProperty("--mobile-sheen-pos", `${geom.sheenPosPct}%`);
      overlay.style.setProperty("--mobile-gutter-opacity", String(geom.spineShadowOpacity));
      overlay.style.setProperty("--mobile-cast-opacity", String(geom.castShadowOpacity));
      overlay.style.setProperty("--mobile-cast-width", `${geom.castShadowWidthPct}%`);
      overlay.style.setProperty("--mobile-edge-opacity", String(geom.edgeHighlightOpacity));
    }
    if (mobileTurnLeafRef.current) {
      mobileTurnLeafRef.current.style.transform = `rotateY(${geom.rotateYDeg}deg)`;
      mobileTurnLeafRef.current.dataset.mobileAngle = String(geom.rotateYDeg);
    }
    if (mobileTurnCastShadowRef.current) {
      mobileTurnCastShadowRef.current.style.opacity = geom.active
        ? String(geom.castShadowOpacity)
        : "0";
      mobileTurnCastShadowRef.current.style.width = `${geom.castShadowWidthPct}%`;
    }
  };

  useEffect(() => {
    if (mobileTurnSession && lastMobileGeomRef.current) {
      paintMobileTurnGeometry(lastMobileGeomRef.current);
    }
  }, [mobileTurnSession]);

  const useIsoLayoutEffect =
    typeof window !== "undefined" ? useLayoutEffect : useEffect;

  useIsoLayoutEffect(() => {
    const shell = formCardRef.current;
    if (!shell) return;
    if (!mobileTurnSession || mobileTurnSession.phase === "handoff") {
      shell.style.removeProperty("--mobile-turn-min-h");
      return;
    }
    const overlay = mobileTurnOverlayRef.current;
    if (!overlay) return;
    const previews = overlay.querySelectorAll<HTMLElement>(".auth-mobile-interior-preview");
    let maxHeight = 0;
    previews.forEach((el) => {
      maxHeight = Math.max(maxHeight, el.scrollHeight);
    });
    if (maxHeight > 0) {
      shell.style.setProperty("--mobile-turn-min-h", `${Math.ceil(maxHeight) + 2}px`);
    }
  }, [mobileTurnSession]);

  const animateMobileTurn = ({
    kind,
    fromRegister,
    toRegister,
    fromProgress,
    toProgress,
    durationMs,
    commitOnEnd,
    phase,
  }: {
    kind: MobilePageTurnKind;
    fromRegister: boolean;
    toRegister: boolean;
    fromProgress: number;
    toProgress: number;
    durationMs: number;
    commitOnEnd: boolean;
    phase: "animating" | "settling";
  }) => {
    cancelMobileTurnRaf();
    const startP = clampFlipProgress(fromProgress);
    const endP = clampFlipProgress(toProgress);
    const initialGeom = computeMobileSpineTurn({ kind, progress: startP });
    lastMobileGeomRef.current = initialGeom;
    setMobileTurnSession({ kind, fromRegister, toRegister, phase });
    const startTs = performance.now();
    const step = (now: number) => {
      const rawT = Math.max(0, Math.min(1, (now - startTs) / durationMs));
      const eased =
        phase === "animating"
          ? rawT < 0.5
            ? 4 * rawT * rawT * rawT
            : 1 - Math.pow(-2 * rawT + 2, 3) / 2
          : 1 - Math.pow(1 - rawT, 3);
      const p = startP + (endP - startP) * eased;
      const geom = computeMobileSpineTurn({ kind, progress: p });
      paintMobileTurnGeometry(geom);
      if (rawT < 1) {
        mobileTurnRafRef.current = requestAnimationFrame(step);
        return;
      }
      mobileTurnRafRef.current = 0;
      const finalGeom = computeMobileSpineTurn({ kind, progress: endP });
      lastMobileGeomRef.current = finalGeom;
      paintMobileTurnGeometry(finalGeom);
      setMobileTurnSession({
        kind,
        fromRegister,
        toRegister,
        phase: "handoff",
        committed: commitOnEnd,
      });
      if (commitOnEnd) {
        if (kind === "open-cover") {
          setMobileBookOpen(true);
          resetModeState(toRegister, toRegister !== register);
        } else if (kind === "close-cover") {
          setMobileBookOpen(false);
        } else {
          resetModeState(toRegister, toRegister !== register);
        }
      }
      mobileTurnRafRef.current = requestAnimationFrame(() => {
        mobileTurnRafRef.current = requestAnimationFrame(() => {
          mobileTurnRafRef.current = 0;
          lastMobileGeomRef.current = null;
          setMobileTurnSession(null);
          setBookDraggingAttr(false);
          suppressMobileCoverClickRef.current = false;
        });
      });
    };
    mobileTurnRafRef.current = requestAnimationFrame(step);
  };

  const handleMobileCoverOpen = (targetRegister: boolean) => {
    if (mobileBookOpen || mobileTurnSession) return;
    animateMobileTurn({
      kind: "open-cover",
      fromRegister: register,
      toRegister: targetRegister,
      fromProgress: 0,
      toProgress: 1,
      durationMs: MOBILE_PAGE_TURN_ANIMATION_MS,
      commitOnEnd: true,
      phase: "animating",
    });
  };

  const handleMobileCloseCover = () => {
    if (!mobileBookOpen || mobileTurnSession) return;
    animateMobileTurn({
      kind: "close-cover",
      fromRegister: register,
      toRegister: register,
      fromProgress: 0,
      toProgress: 1,
      durationMs: MOBILE_PAGE_TURN_ANIMATION_MS,
      commitOnEnd: true,
      phase: "animating",
    });
  };

  const handleMobileRibbonTap = (targetRegister: boolean) => {
    if (mobileTurnSession) return;
    if (!mobileBookOpen) {
      handleMobileCoverOpen(targetRegister);
      return;
    }
    if (targetRegister === register) return;
    const kind: MobilePageTurnKind = targetRegister
      ? "interior-forward"
      : "interior-backward";
    animateMobileTurn({
      kind,
      fromRegister: register,
      toRegister: targetRegister,
      fromProgress: 0,
      toProgress: 1,
      durationMs: MOBILE_PAGE_TURN_ANIMATION_MS,
      commitOnEnd: true,
      phase: "animating",
    });
  };

  const triggerMobileGuest = () => {
    if (onTryGuest) {
      onTryGuest();
      return;
    }
    if (typeof document !== "undefined") {
      const existingGuestBtn = document.querySelector<HTMLButtonElement>(
        '[data-testid="auth-guest-cta"]',
      );
      if (existingGuestBtn) {
        existingGuestBtn.click();
        return;
      }
    }
    try {
      sessionStorage.setItem("polyglot.guest-exploring", "1");
    } catch {}
    if (typeof location !== "undefined") {
      location.hash = GUEST_LANDING_ROUTE;
    }
  };

  const handleMobileMoveCore = (clientX: number, clientY: number) => {
    const d = mobileDragRef.current;
    if (!d.active) return;
    const dx = clientX - d.startX;
    const dy = clientY - d.startY;
    if (!d.dragging) {
      const intent = classifyMobileDragIntent({ deltaX: dx, deltaY: dy });
      if (intent === "pending") return;
      if (intent === "vertical") {
        d.active = false;
        d.intent = "vertical";
        suppressMobileCoverClickRef.current = true;
        mobileWinCleanupRef.current?.();
        mobileWinCleanupRef.current = null;
        return;
      }
      const kind = resolveMobileDragTurnKind({
        isBookOpen: mobileBookOpen,
        isRegister: register,
        deltaX: dx,
      });
      if (!kind) {
        d.active = false;
        suppressMobileCoverClickRef.current = true;
        mobileWinCleanupRef.current?.();
        mobileWinCleanupRef.current = null;
        return;
      }
      const targetReg =
        kind === "open-cover"
          ? resolveMobileCoverTargetRegister(notebookVisitState)
          : kind === "interior-forward"
            ? true
            : kind === "interior-backward"
              ? false
              : register;
      d.intent = "horizontal";
      d.dragging = true;
      d.kind = kind;
      d.fromRegister = register;
      d.toRegister = targetReg;
      suppressMobileCoverClickRef.current = true;
      setBookDraggingAttr(true);
      if (typeof window !== "undefined") {
        window.getSelection?.()?.removeAllRanges();
      }
      const pageWidth = Math.max(
        220,
        formCardRef.current?.getBoundingClientRect().width ?? 340,
      );
      const progress = computeMobileDragProgress({ kind, deltaX: dx, pageWidth });
      const firstGeom = computeMobileSpineTurn({ kind, progress });
      d.progress = firstGeom.progress;
      lastMobileGeomRef.current = firstGeom;
      setMobileTurnSession({
        kind,
        fromRegister: d.fromRegister,
        toRegister: d.toRegister,
        phase: "drag",
      });
      paintMobileTurnGeometry(firstGeom);
      return;
    }
    if (!d.kind) return;
    const now = performance.now();
    const dt = Math.max(1, now - d.lastTime);
    d.velocity = (clientX - d.lastX) / dt;
    d.lastX = clientX;
    d.lastTime = now;
    const pageWidth = Math.max(
      220,
      formCardRef.current?.getBoundingClientRect().width ?? 340,
    );
    const progress = computeMobileDragProgress({
      kind: d.kind,
      deltaX: dx,
      pageWidth,
    });
    const geom = computeMobileSpineTurn({ kind: d.kind, progress });
    d.progress = geom.progress;
    paintMobileTurnGeometry(geom);
  };

  const finishMobilePointerCore = (pointerId: number, cancelled: boolean) => {
    const d = mobileDragRef.current;
    if (!d.active || d.pointerId !== pointerId) return;
    d.active = false;
    mobileWinCleanupRef.current?.();
    mobileWinCleanupRef.current = null;
    if (!d.dragging || !d.kind) {
      d.dragging = false;
      setBookDraggingAttr(false);
      return;
    }
    const kind = d.kind;
    const fromRegister = d.fromRegister;
    const toRegister = d.toRegister;
    const progress = d.progress;
    const velocity = d.velocity;
    d.dragging = false;
    d.kind = null;
    const commit =
      !cancelled &&
      shouldCommitMobileTurn({
        kind,
        progress,
        velocityPxPerMs: velocity,
      });
    animateMobileTurn({
      kind,
      fromRegister,
      toRegister,
      fromProgress: progress,
      toProgress: commit ? 1 : 0,
      durationMs: MOBILE_PAGE_TURN_SETTLE_MS,
      commitOnEnd: commit,
      phase: "settling",
    });
  };

  const resetModeState = (nextRegister: boolean, changed: boolean) => {
    clearConfirmTimer();
    updateField("register", nextRegister);
    setConfirmPassword("");
    setShowPassword(false);
    setShowConfirmPassword(false);
    setConfirmBlurred(false);
    setConfirmMismatchReady(false);
    setSubmitted(false);
    setMfaRequired(false);
    setTotpCode("");
    setMfaError(null);
    setTurnstileToken("");
    setFieldError(null);
    setError("");
    setLegalModalTab(null);
    setLegalAccepted(false);
    setLegalScrolledToBottom(false);
    setPendingSignupAfterAccept(false);
    if (changed) onModeChange?.(nextRegister);
  };

  const animateSpineTurn = ({
    direction,
    targetRegister,
    fromProgress,
    toProgress,
    durationMs,
    commitOnEnd,
    phase,
    isSpread: spreadOverride,
  }: {
    direction: PageFlipDirection;
    targetRegister: boolean;
    fromProgress: number;
    toProgress: number;
    durationMs: number;
    commitOnEnd: boolean;
    phase: "animating" | "settling";
    isSpread?: boolean;
  }) => {
    cancelCurlRaf();
    const measured = measureBookPage();
    const isSpread = spreadOverride ?? measured.isSpread;
    const startP = clampFlipProgress(fromProgress);
    const endP = clampFlipProgress(toProgress);
    const initialGeom = computeSpinePageTurn({ direction, progress: startP });
    lastGeomRef.current = initialGeom;
    setCurlSession({ direction, targetRegister, phase, isSpread });
    const startTs = performance.now();
    const step = (now: number) => {
      const rawT = Math.max(0, Math.min(1, (now - startTs) / durationMs));
      const eased =
        phase === "animating"
          ? rawT < 0.5
            ? 4 * rawT * rawT * rawT
            : 1 - Math.pow(-2 * rawT + 2, 3) / 2
          : 1 - Math.pow(1 - rawT, 3);
      const p = startP + (endP - startP) * eased;
      const geom = computeSpinePageTurn({ direction, progress: p });
      paintSpineTurnGeometry(direction, geom);
      if (rawT < 1) {
        curlRafRef.current = requestAnimationFrame(step);
        return;
      }
      curlRafRef.current = 0;
      const finalGeom = computeSpinePageTurn({ direction, progress: endP });
      lastGeomRef.current = finalGeom;
      paintSpineTurnGeometry(direction, finalGeom);
      setCurlSession({
        direction,
        targetRegister,
        phase: "handoff",
        isSpread,
        committed: commitOnEnd,
      });
      if (commitOnEnd) {
        resetModeState(targetRegister, targetRegister !== register);
      }
      curlRafRef.current = requestAnimationFrame(() => {
        curlRafRef.current = requestAnimationFrame(() => {
          curlRafRef.current = 0;
          lastGeomRef.current = null;
          if (leafStageRef.current) {
            delete leafStageRef.current.dataset.flipProgress;
          }
          setCurlSession(null);
          setBookDraggingAttr(false);
          suppressCurlClickRef.current = false;
        });
      });
    };
    curlRafRef.current = requestAnimationFrame(step);
  };

  const switchMode = (nextRegister: boolean, animateClick = true) => {
    const changed = nextRegister !== register;
    cancelCurlRaf();
    setCurlSession(null);
    setBookDraggingAttr(false);
    if (!changed) {
      resetModeState(nextRegister, false);
      return;
    }
    const viewportWidth = typeof window !== "undefined" ? window.innerWidth : undefined;
    if (
      !shouldEnableBookPageCurl({ presentationMode, reducedMotion: false, viewportWidth }) ||
      !animateClick
    ) {
      resetModeState(nextRegister, true);
      return;
    }
    const direction: PageFlipDirection = nextRegister ? "forward" : "backward";
    animateSpineTurn({
      direction,
      targetRegister: nextRegister,
      fromProgress: 0,
      toProgress: 1,
      durationMs: PAGE_CURL_ANIMATION_MS,
      commitOnEnd: true,
      phase: "animating",
    });
  };

  const handleStageMoveCore = (clientX: number, clientY: number) => {
    const d = dragRef.current;
    if (!d.active) return;
    const dx = clientX - d.startX;
    const dy = clientY - d.startY;
    if (!d.dragging) {
      if (Math.hypot(dx, dy) < PAGE_FLIP_DRAG_DEADZONE_PX) {
        return;
      }
      if (!d.isCurl && Math.abs(dy) > 48 && Math.abs(dy) > Math.abs(dx) * 2.2) {
        d.active = false;
        stageWinCleanupRef.current?.();
        stageWinCleanupRef.current = null;
        setBookDraggingAttr(false);
        return;
      }
      const directionalDelta = d.direction === "forward" ? -dx : dx;
      if (!d.isCurl && directionalDelta < PAGE_FLIP_DRAG_DEADZONE_PX) {
        if (directionalDelta < -42) {
          d.active = false;
          stageWinCleanupRef.current?.();
          stageWinCleanupRef.current = null;
          setBookDraggingAttr(false);
        }
        return;
      }
      d.dragging = true;
      suppressCurlClickRef.current = true;
      setBookDraggingAttr(true);
      if (typeof window !== "undefined") {
        window.getSelection?.()?.removeAllRanges();
      }
      const { width, isSpread } = measureBookPage();
      d.isSpread = isSpread;
      const progress = computeDragFlipProgress({
        direction: d.direction,
        deltaX: dx,
        pageWidth: width,
      });
      const firstGeom = computeSpinePageTurn({
        direction: d.direction,
        progress,
      });
      d.progress = firstGeom.progress;
      lastGeomRef.current = firstGeom;
      setCurlSession({
        direction: d.direction,
        targetRegister: d.direction === "forward",
        phase: "drag",
        isSpread,
      });
      paintSpineTurnGeometry(d.direction, firstGeom);
      return;
    }
    const now = performance.now();
    const dt = Math.max(1, now - d.lastTime);
    d.velocity = (clientX - d.lastX) / dt;
    d.lastX = clientX;
    d.lastTime = now;
    const { width, isSpread } = measureBookPage();
    d.isSpread = isSpread;
    const progress = computeDragFlipProgress({
      direction: d.direction,
      deltaX: dx,
      pageWidth: width,
    });
    const geom = computeSpinePageTurn({
      direction: d.direction,
      progress,
    });
    d.progress = geom.progress;
    paintSpineTurnGeometry(d.direction, geom);
  };

  const finishStagePointerCore = (pointerId: number, cancelled: boolean) => {
    const d = dragRef.current;
    if (!d.active || d.pointerId !== pointerId) return;
    d.active = false;
    stageWinCleanupRef.current?.();
    stageWinCleanupRef.current = null;
    try {
      if (formCardRef.current?.hasPointerCapture(pointerId)) {
        formCardRef.current.releasePointerCapture(pointerId);
      }
    } catch {}
    if (!d.dragging) {
      suppressCurlClickRef.current = false;
      setBookDraggingAttr(false);
      return;
    }
    d.dragging = false;
    const commit =
      !cancelled &&
      shouldCommitPageFlip({
        progress: d.progress,
        velocityPxPerMs: d.velocity,
        direction: d.direction,
      });
    animateSpineTurn({
      direction: d.direction,
      targetRegister: d.direction === "forward",
      fromProgress: d.progress,
      toProgress: commit ? 1 : 0,
      durationMs: PAGE_CURL_SETTLE_MS,
      commitOnEnd: commit,
      phase: "settling",
      isSpread: d.isSpread,
    });
  };

  const handleStagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const viewportWidth = typeof window !== "undefined" ? window.innerWidth : undefined;
    if (
      shouldEnableMobileBookTurn({
        presentationMode,
        reducedMotion: false,
        viewportWidth,
      })
    ) {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      if (
        typeof viewportWidth === "number" &&
        isWithinMobileOsEdgeGuard({ clientX: e.clientX, viewportWidth })
      ) {
        return;
      }
      const target = e.target as Element | null;
      if (target?.closest("input, textarea, select, label, a, button")) {
        return;
      }
      if (mobileTurnSession) return;
      suppressMobileCoverClickRef.current = false;
      mobileDragRef.current = {
        active: true,
        dragging: false,
        intent: "pending",
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        lastX: e.clientX,
        lastTime: performance.now(),
        velocity: 0,
        progress: 0,
        kind: null,
        fromRegister: register,
        toRegister: register,
      };
      mobileWinCleanupRef.current?.();
      if (typeof window !== "undefined") {
        const onWinMove = (ev: PointerEvent) => {
          if (ev.pointerId !== mobileDragRef.current.pointerId) return;
          handleMobileMoveCore(ev.clientX, ev.clientY);
        };
        const onWinUp = (ev: PointerEvent) => finishMobilePointerCore(ev.pointerId, false);
        const onWinCancel = (ev: PointerEvent) => finishMobilePointerCore(ev.pointerId, true);
        window.addEventListener("pointermove", onWinMove);
        window.addEventListener("pointerup", onWinUp);
        window.addEventListener("pointercancel", onWinCancel);
        mobileWinCleanupRef.current = () => {
          window.removeEventListener("pointermove", onWinMove);
          window.removeEventListener("pointerup", onWinUp);
          window.removeEventListener("pointercancel", onWinCancel);
        };
      }
      return;
    }
    if (
      !shouldEnableBookPageCurl({
        presentationMode,
        reducedMotion: false,
        viewportWidth,
      })
    ) {
      return;
    }
    const target = e.target as Element | null;
    const isCurl = Boolean(target?.closest('[data-testid="book-page-curl"]'));
    const hasInteractiveAncestor = Boolean(
      target?.closest(
        'input, textarea, select, label, a, button:not([data-testid="book-page-curl"])',
      ),
    );
    if (
      !shouldInitiateBookDrag({
        targetTagName: target?.tagName ?? "",
        isCurlTrigger: isCurl,
        hasInteractiveAncestor,
        pointerType: e.pointerType,
        button: e.button,
      })
    ) {
      return;
    }
    if (!isCurl && e.pointerType === "mouse") {
      e.preventDefault();
    }
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {}
    clearFlipTimer();
    cancelCurlRaf();
    setFlipDirection(null);
    const { dragDirection } = resolveBookSpreadLayout(register);
    const { isSpread } = measureBookPage();
    if (isCurl) setBookDraggingAttr(true);
    dragRef.current = {
      active: true,
      dragging: false,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastTime: performance.now(),
      velocity: 0,
      progress: 0,
      direction: dragDirection,
      isCurl,
      isSpread,
    };
    stageWinCleanupRef.current?.();
    if (typeof window !== "undefined") {
      const onWinMove = (ev: PointerEvent) => {
        if (ev.pointerId !== dragRef.current.pointerId) return;
        handleStageMoveCore(ev.clientX, ev.clientY);
      };
      const onWinUp = (ev: PointerEvent) => finishStagePointerCore(ev.pointerId, false);
      const onWinCancel = (ev: PointerEvent) => finishStagePointerCore(ev.pointerId, true);
      window.addEventListener("pointermove", onWinMove);
      window.addEventListener("pointerup", onWinUp);
      window.addEventListener("pointercancel", onWinCancel);
      stageWinCleanupRef.current = () => {
        window.removeEventListener("pointermove", onWinMove);
        window.removeEventListener("pointerup", onWinUp);
        window.removeEventListener("pointercancel", onWinCancel);
      };
    }
  };

  const submitAuthRequest = () => {
    if (busy) return;
    setBusy(true);
    setFieldError(null);
    setMfaError(null);
    setError("");
    const trimmedTurnstile = turnstileToken.trim() || undefined;
    const trimmedTotp = mfaRequired ? totpCode.trim() || undefined : undefined;
    const payload = register
      ? {
          name,
          email: email.trim(),
          password,
          uiLocale: locale,
          dateOfBirth,
          turnstileToken: trimmedTurnstile,
        }
      : {
          email: email.trim(),
          password,
          totpCode: trimmedTotp,
        };
    const request =
      typeof payload.dateOfBirth === "string"
        ? registerAccount(payload)
        : loginAccount(payload);
    request
      .then((r) => {
        clearConfirmTimer();
        writeNotebookVisitMarker();
        setNotebookVisitState("returning-recent");
        authDraft = {
          register: false,
          name: "",
          email: "",
          dateOfBirth: "",
        };
        setPassword("");
        setConfirmPassword("");
        setShowPassword(false);
        setShowConfirmPassword(false);
        setConfirmBlurred(false);
        setConfirmMismatchReady(false);
        setSubmitted(false);
        setMfaRequired(false);
        setTotpCode("");
        setMfaError(null);
        setTurnstileToken("");
        setFieldError(null);
        setLegalAccepted(false);
        setLegalScrolledToBottom(false);
        setLegalModalTab(null);
        setPendingSignupAfterAccept(false);
        onUser(r.user);
      })
      .catch((err) => {
        if (
          !register &&
          err instanceof ApiError &&
          (err.code === "MFA_REQUIRED" || err.code === "INVALID_MFA_CODE")
        ) {
          setMfaRequired(true);
          setMfaError(err.code);
          if (err.code === "INVALID_MFA_CODE") setTotpCode("");
          setFieldError(null);
          setError("");
        } else if (err instanceof ApiError && isAuthFieldErrorCode(err.code)) {
          setFieldError(err.code);
          setError("");
        } else {
          setFieldError(null);
          setError(err);
        }
      })
      .finally(() => setBusy(false));
  };

  const openLegalModal = (tab: AuthLegalTab, submitAfter: boolean) => {
    setLegalScrolledToBottom(legalAccepted);
    setPendingSignupAfterAccept(submitAfter);
    setLegalModalTab(tab);
  };

  const handleLegalTabChange = (tab: AuthLegalTab) => {
    setLegalModalTab(tab);
    if (!legalAccepted) {
      setLegalScrolledToBottom(false);
    }
  };

  const handleLegalAccept = () => {
    const shouldSubmit = pendingSignupAfterAccept;
    setLegalAccepted(true);
    setLegalModalTab(null);
    setPendingSignupAfterAccept(false);
    if (shouldSubmit && register) {
      submitAuthRequest();
    }
  };

  const handleLegalClose = () => {
    setLegalModalTab(null);
    setPendingSignupAfterAccept(false);
  };

  const authCopy = AUTH_EXPERIENCE_COPY[locale];
  const isBasicBook = presentationMode !== "cinematic";
  const activeTurnGeom = lastGeomRef.current;
  const activeMobileGeom = lastMobileGeomRef.current;
  const recommendedCoverRegister = resolveMobileCoverTargetRegister(notebookVisitState);
  const loginRibbonLower = mobileBookOpen ? !register : !recommendedCoverRegister;
  const signupRibbonLower = mobileBookOpen ? register : recommendedCoverRegister;
  const loginRibbonInviting =
    !mobileBookOpen && !recommendedCoverRegister && notebookVisitState !== "returning-stale";
  const signupRibbonInviting = !mobileBookOpen && recommendedCoverRegister;
  const mobileTurnIsCover =
    mobileTurnSession?.kind === "open-cover" ||
    mobileTurnSession?.kind === "close-cover";
  const mobileTurnUnderneathRegister =
    mobileTurnSession?.kind === "open-cover" ||
    mobileTurnSession?.kind === "interior-forward"
      ? mobileTurnSession.toRegister
      : (mobileTurnSession?.fromRegister ?? register);
  const mobileTurnLeafRegister =
    mobileTurnSession?.kind === "interior-backward"
      ? mobileTurnSession.toRegister
      : (mobileTurnSession?.fromRegister ?? register);

  return (
    <>
    <div
      ref={formCardRef}
      className="auth-form auth-card-liquid auth-mobile-book-shell"
      data-testid="auth-mobile-book-shell"
      data-auth-presentation={presentationMode}
      data-auth-register={register ? "true" : "false"}
      data-mobile-book-open={mobileBookOpen ? "true" : "false"}
      data-mobile-visit={notebookVisitState}
      data-mobile-turning={
        mobileTurnSession && mobileTurnSession.phase !== "handoff" ? "true" : undefined
      }
      data-mobile-handoff={mobileTurnSession?.phase === "handoff" ? "true" : undefined}
      data-book-dragging={curlSession?.phase === "drag" || curlSession?.phase === "settling" ? "true" : undefined}
      data-book-curling={curlSession && curlSession.phase !== "handoff" ? "true" : undefined}
      data-book-handoff={curlSession?.phase === "handoff" ? "true" : undefined}
      draggable={false}
      onDragStart={(e) => {
        if (isBasicBook) e.preventDefault();
      }}
      onPointerDown={handleStagePointerDown}
    >
      {isBasicBook && <AuthFolioOrbitalMotif layer="static" />}
      {isBasicBook && mobileBookOpen && (
        <button
          type="button"
          className="auth-mobile-spine-close-strip"
          data-testid="auth-mobile-spine-close"
          aria-label={t("mobileReturnToCover")}
          title={t("mobileReturnToCover")}
          onClick={handleMobileCloseCover}
        />
      )}
      {isBasicBook && (
        <div className="auth-mobile-interior-header" data-testid="auth-mobile-interior-header">
          <span className="auth-mobile-interior-mark" aria-hidden="true">
            polyglot<span className="auth-mobile-cover-dot">.</span>
          </span>
        </div>
      )}
      <div className="auth-header">
        <h2>{t(register ? "createAccount" : "login")}</h2>
      </div>
      <div className="tabs auth-tabs-glass" role="tablist">
        <button
          type="button"
          role={AUTH_TAB_ROLE}
          aria-selected={!register}
          className={!register ? "selected" : ""}
          onClick={() => switchMode(false)}
        >
          <AppIcon name="user" size={15} />
          <span>{t("login")}</span>
        </button>
        <button
          type="button"
          role={AUTH_TAB_ROLE}
          aria-selected={register}
          className={register ? "selected" : ""}
          onClick={() => switchMode(true)}
        >
          <AppIcon name="shield" size={15} />
          <span>{t("createAccount")}</span>
        </button>
      </div>
      <div
        ref={leafStageRef}
        className="auth-book-leaf-stage"
        data-book-flip={flipDirection ?? undefined}
        data-flip-dragging={
          curlSession
            ? curlSession.phase === "drag"
              ? "true"
              : "settling"
            : undefined
        }
      >
        <div className="auth-book-page-content">
      <form
        noValidate
        className={`auth-liquid-form${register ? " is-signup" : ""}`}
        onSubmit={(e) => {
          e.preventDefault();
          if (busy) return;
          setSubmitted(true);
          const invalid = getAuthSubmitValidationError({
            register,
            name,
            email,
            password,
            confirmPassword,
            dateOfBirth,
          });
          if (invalid === "PASSWORD_MISMATCH") {
            clearConfirmTimer();
            setConfirmMismatchReady(true);
            setFieldError(null);
            setError("");
            return;
          }
          if (invalid) {
            setFieldError(invalid);
            setError("");
            return;
          }
          if (register && !legalAccepted) {
            setFieldError(null);
            setError("");
            openLegalModal("terms", true);
            return;
          }
          submitAuthRequest();
        }}
      >
        <div className={register ? "auth-signup-row" : "auth-field-stack"}>
          {register && (
            <div className="auth-field-group">
              <label htmlFor={nameId} className="auth-field-label">
                {t("name")}
                <input
                  id={nameId}
                  name="name"
                  autoComplete="name"
                  required
                  maxLength={80}
                  aria-invalid={fieldInvalid.name || undefined}
                  aria-describedby={fieldInvalid.name ? nameErrorId : undefined}
                  value={name}
                  placeholder={
                    locale === "vi"
                      ? "Ví dụ: Nguyễn Văn An"
                      : locale === "zh"
                        ? "例如：张伟"
                        : "e.g. Alex Morgan"
                  }
                  onChange={(e) => updateField("name", e.target.value)}
                />
              </label>
              {fieldInvalid.name && (
                <div id={nameErrorId} role="alert" className="auth-inline-error">
                  <AppIcon name="warning" tone="rose" size={14} />
                  <span>{errorMessage("INVALID_NAME", locale)}</span>
                </div>
              )}
            </div>
          )}
          <div className="auth-field-group">
            <label htmlFor={emailId} className="auth-field-label">
              {t("email")}
              <input
                id={emailId}
                name="email"
                type="email"
                autoComplete="email"
                required
                aria-invalid={fieldInvalid.email || undefined}
                aria-describedby={fieldInvalid.email ? emailErrorId : undefined}
                value={email}
                placeholder={locale === "vi" ? "ten@vi-du.com" : "name@example.com"}
                onChange={(e) => updateField("email", e.target.value)}
              />
            </label>
            {fieldInvalid.email && (
              <div id={emailErrorId} role="alert" className="auth-inline-error">
                <AppIcon name="warning" tone="rose" size={14} />
                <span>{errorMessage("INVALID_EMAIL", locale)}</span>
              </div>
            )}
          </div>
        </div>
        <div className={register ? "auth-signup-row" : "auth-field-stack"}>
          <div className="auth-field-group">
            <label htmlFor={passwordId} className="auth-field-label">
              {t("password")}
            </label>
            <div className="auth-password-field">
              <input
                id={passwordId}
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete={register ? "new-password" : "current-password"}
                required
                minLength={10}
                maxLength={256}
                aria-invalid={fieldInvalid.password || undefined}
                aria-describedby={fieldInvalid.password ? passwordErrorId : undefined}
                value={password}
                placeholder={
                  locale === "vi"
                    ? "Tối thiểu 10 ký tự"
                    : locale === "zh"
                      ? "至少10个字符"
                      : "At least 10 characters"
                }
                onChange={(e) => {
                  const nextPassword = e.target.value;
                  setPassword(nextPassword);
                  if (fieldError === "INVALID_PASSWORD") setFieldError(null);
                  if (register) {
                    scheduleMismatchCheck(
                      nextPassword,
                      confirmPassword,
                      confirmBlurred || submitted,
                    );
                  }
                }}
              />
              <button
                type="button"
                className="auth-password-toggle"
                aria-label={t(showPassword ? "hidePassword" : "showPassword")}
                title={t(showPassword ? "hidePassword" : "showPassword")}
                aria-pressed={showPassword}
                onClick={() => setShowPassword((prev) => !prev)}
              >
                <AppIcon name={showPassword ? "eye-off" : "eye"} size={18} />
              </button>
            </div>
            {fieldInvalid.password && (
              <div id={passwordErrorId} role="alert" className="auth-inline-error">
                <AppIcon name="warning" tone="rose" size={14} />
                <span>{errorMessage("INVALID_PASSWORD", locale)}</span>
              </div>
            )}
          </div>
          {register && (
            <div className="auth-field-group">
              <label htmlFor={confirmPasswordId} className="auth-field-label">
                {t("confirmPassword")}
              </label>
              <div className="auth-password-field">
                <input
                  id={confirmPasswordId}
                  name="confirmPassword"
                  type={showConfirmPassword ? "text" : "password"}
                  autoComplete="new-password"
                  required
                  minLength={10}
                  maxLength={256}
                  aria-invalid={fieldInvalid.confirmPassword || undefined}
                  aria-describedby={fieldInvalid.confirmPassword ? confirmErrorId : undefined}
                  value={confirmPassword}
                  placeholder={t("confirmPasswordPlaceholder")}
                  onChange={(e) => {
                    const nextConfirm = e.target.value;
                    setConfirmPassword(nextConfirm);
                    scheduleMismatchCheck(
                      password,
                      nextConfirm,
                      confirmBlurred || submitted,
                    );
                  }}
                  onBlur={() => {
                    setConfirmBlurred(true);
                    clearConfirmTimer();
                    setConfirmMismatchReady(
                      Boolean(confirmPassword.length > 0 && confirmPassword !== password),
                    );
                  }}
                />
                <button
                  type="button"
                  className="auth-password-toggle"
                  aria-label={t(
                    showConfirmPassword ? "hidePassword" : "showPassword",
                  )}
                  title={t(
                    showConfirmPassword ? "hidePassword" : "showPassword",
                  )}
                  aria-pressed={showConfirmPassword}
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                >
                  <AppIcon
                    name={showConfirmPassword ? "eye-off" : "eye"}
                    size={18}
                  />
                </button>
              </div>
              {fieldInvalid.confirmPassword && (
                <div
                  id={confirmErrorId}
                  role={error || fieldError ? undefined : "alert"}
                  className="auth-inline-error"
                >
                  <AppIcon name="warning" tone="rose" size={14} />
                  <span>{t("passwordMismatch")}</span>
                </div>
              )}
            </div>
          )}
        </div>
        {register && (
          <div className="auth-field-group">
            <label htmlFor={dobId} className="auth-field-label auth-dob-label">
              {t("dateOfBirth")}
              <input
                id={dobId}
                name="dateOfBirth"
                type="date"
                required
                min={birthDateBounds.min}
                max={birthDateBounds.max}
                aria-invalid={fieldInvalid.dateOfBirth || undefined}
                aria-describedby={fieldInvalid.dateOfBirth ? dobErrorId : undefined}
                value={dateOfBirth}
                onChange={(e) => updateField("dateOfBirth", e.target.value)}
              />
            </label>
            <small className="muted auth-dob-hint">{t("dobAgeRangeHint")}</small>
            {fieldInvalid.dateOfBirth && (
              <div id={dobErrorId} role="alert" className="auth-inline-error">
                <AppIcon name="warning" tone="rose" size={14} />
                <span>{errorMessage("INVALID_BIRTH_DATE", locale)}</span>
              </div>
            )}
          </div>
        )}
        {!register && mfaRequired && (
          <div className="auth-field-group" data-testid="auth-mfa-group">
            <label htmlFor={mfaInputId} className="auth-field-label">
              {t("mfaCodeLabel")}
            </label>
            <input
              id={mfaInputId}
              name="totpCode"
              ref={mfaInputRef}
              type="text"
              inputMode="numeric"
              pattern="[0-9]{6}"
              autoComplete="one-time-code"
              maxLength={6}
              required
              aria-invalid={mfaError !== null || undefined}
              aria-describedby={mfaError ? mfaErrorId : undefined}
              data-testid="auth-mfa-code"
              value={totpCode}
              placeholder={t("mfaCodePlaceholder")}
              onChange={(e) => {
                setTotpCode(e.target.value.replace(/\D/g, "").slice(0, 6));
                if (mfaError) setMfaError(null);
              }}
            />
            <small className="muted">{t("mfaCodeHint")}</small>
            {mfaError && (
              <div id={mfaErrorId} role="alert" className="auth-inline-error">
                <AppIcon name="warning" tone="rose" size={14} />
                <span>
                  {t(mfaError === "INVALID_MFA_CODE" ? "mfaCodeInvalid" : "mfaCodeRequired")}
                </span>
              </div>
            )}
          </div>
        )}
        {register && activeTurnstileSiteKey && (
          <div className="auth-field-group" data-testid="auth-turnstile-group">
            <div
              className="cf-turnstile"
              data-sitekey={activeTurnstileSiteKey}
              ref={turnstileRef}
            />
            <label htmlFor={turnstileInputId} className="auth-field-label">
              {t("turnstileLabel")}
              <input
                id={turnstileInputId}
                name="turnstileToken"
                type="text"
                autoComplete="off"
                data-testid="auth-turnstile-token"
                value={turnstileToken}
                placeholder={t("turnstilePlaceholder")}
                onChange={(e) => setTurnstileToken(e.target.value)}
              />
            </label>
          </div>
        )}
        <div id={errorId} className="auth-error-slot" aria-live="polite">
          <Alert locale={locale}>{error}</Alert>
        </div>
        <button
          type="submit"
          className="primary auth-submit-btn"
          disabled={busy}
        >
          <AppIcon name={register ? "user" : "arrow-right"} size={16} />
          <span>{busy ? t("loading") : t(register ? "register" : "login")}</span>
        </button>
        {register && (
          <p className="auth-signup-legal-notice" data-testid="auth-signup-legal-notice">
            {t("signupLegalPrefix")}
            <a
              href="#terms"
              className="auth-signup-legal-link"
              data-testid="auth-signup-terms-link"
              onClick={(e) => {
                e.preventDefault();
                openLegalModal("terms", false);
              }}
            >
              {t("signupLegalTerms")}
            </a>
            {t("signupLegalAnd")}
            <a
              href="#privacy"
              className="auth-signup-legal-link"
              data-testid="auth-signup-privacy-link"
              onClick={(e) => {
                e.preventDefault();
                openLegalModal("privacy", false);
              }}
            >
              {t("signupLegalPrivacy")}
            </a>
            {t("signupLegalSuffix")}
            {legalAccepted && (
              <span
                className="auth-signup-legal-accepted"
                data-testid="auth-signup-legal-accepted"
              >
                <AppIcon name="check-circle" size={12} aria-hidden="true" />
                <span>{t("legalModalAcceptedBadge")}</span>
              </span>
            )}
          </p>
        )}
        {onTryGuest && !isBasicBook && (
          <button
            type="button"
            className="auth-guest-inline-btn"
            data-testid="auth-continue-guest-btn"
            onClick={onTryGuest}
          >
            <AppIcon name="compass" size={15} />
            <span>{authCopy.guestCta}</span>
          </button>
        )}
      </form>
      {isBasicBook && mobileBookOpen && (
        <div className="auth-mobile-interior-footer" data-testid="auth-mobile-interior-footer">
          <button
            type="button"
            className="auth-mobile-guest-link is-interior-footer"
            data-testid="auth-mobile-guest-link"
            onClick={triggerMobileGuest}
          >
            <span>{authCopy.guestCta}</span>
            <span className="auth-bookplate-arrow" aria-hidden="true">→</span>
          </button>
        </div>
      )}
        </div>
      </div>
      {isBasicBook && curlSession && (
        <div
          ref={curlOverlayRef}
          className={`auth-book-curl-overlay auth-book-turning-leaf is-paper-curl is-spine-turn is-${curlSession.direction}`}
          data-testid="book-curl-overlay"
          data-curl-direction={curlSession.direction}
          data-curl-phase={curlSession.phase}
          data-curl-committed={curlSession.committed ? "true" : "false"}
          data-curl-spread={curlSession.isSpread ? "true" : "false"}
          aria-hidden="true"
          style={
            {
              "--spine-sheen-opacity": String(activeTurnGeom?.sheenOpacity ?? 0),
              "--spine-sheen-pos": `${activeTurnGeom?.sheenPosPct ?? 50}%`,
              "--spine-gutter-opacity": String(activeTurnGeom?.spineShadowOpacity ?? 0),
              "--spine-cast-opacity": String(activeTurnGeom?.castShadowOpacity ?? 0),
              "--spine-cast-width": `${activeTurnGeom?.castShadowWidthPct ?? 18}%`,
              "--spine-edge-opacity": String(activeTurnGeom?.edgeHighlightOpacity ?? 0),
            } as React.CSSProperties
          }
        >
          <div
            className="auth-book-curl-reveal"
            data-testid="book-curl-reveal"
            aria-hidden="true"
          >
            {curlSession.isSpread ? (
              <div
                className={`auth-book-curl-reveal-folio is-${curlSession.direction === "forward" ? "right" : "left"}`}
              >
                <AuthBookplatePreview
                  locale={locale}
                  isRegister={curlSession.targetRegister}
                />
              </div>
            ) : (
              <AuthBookPreviewFace
                locale={locale}
                targetRegister={curlSession.targetRegister}
              />
            )}
            <div
              ref={spineCastShadowRef}
              className={`auth-book-spine-cast-shadow is-${curlSession.direction}`}
              aria-hidden="true"
              style={{
                opacity: activeTurnGeom?.active
                  ? String(activeTurnGeom.castShadowOpacity)
                  : "0",
                width: `${activeTurnGeom?.castShadowWidthPct ?? 18}%`,
              }}
            />
          </div>
          <div className="auth-book-spine-stage" aria-hidden="true">
            <div
              ref={spineLeafRef}
              className={`auth-book-spine-leaf is-${curlSession.direction}`}
              data-testid="book-spine-leaf"
              data-spine-angle={String(activeTurnGeom?.rotateYDeg ?? 0)}
              data-spine-scale={String(activeTurnGeom?.elevationScale ?? 1)}
              style={{
                transform: `rotateY(${activeTurnGeom?.rotateYDeg ?? 0}deg)`,
              }}
            >
              <div
                className={`auth-book-spine-face is-front is-${curlSession.direction}`}
                data-testid="book-spine-front"
              >
                <AuthBookPreviewFace
                  locale={locale}
                  targetRegister={!curlSession.targetRegister}
                />
                <div className="auth-book-spine-sheen" aria-hidden="true" />
                <div className="auth-book-spine-gutter" aria-hidden="true" />
                <div className="auth-book-spine-edge" aria-hidden="true" />
              </div>
              <div
                className={`auth-book-spine-face is-back is-${curlSession.direction}`}
                data-testid="book-spine-back"
              >
                <AuthBookPreviewFace
                  locale={locale}
                  targetRegister={curlSession.targetRegister}
                />
                <div className="auth-book-spine-sheen" aria-hidden="true" />
                <div className="auth-book-spine-gutter" aria-hidden="true" />
                <div className="auth-book-spine-edge" aria-hidden="true" />
              </div>
            </div>
          </div>
        </div>
      )}
      {isBasicBook && (
        <button
          type="button"
          className={`auth-book-page-curl ${register ? "is-backward" : "is-forward"}`}
          data-testid="book-page-curl"
          aria-label={register ? authCopy.curlToLogin : authCopy.curlToSignup}
          title={register ? authCopy.curlToLogin : authCopy.curlToSignup}
          onClick={() => {
            if (suppressCurlClickRef.current) {
              suppressCurlClickRef.current = false;
              return;
            }
            switchMode(!register);
          }}
        >
          <span className="auth-book-curl-fold" aria-hidden="true" />
        </button>
      )}
      {isBasicBook && !mobileBookOpen && (
        <div
          className="auth-mobile-hardcover"
          data-testid="auth-mobile-hardcover"
          role="button"
          tabIndex={0}
          aria-label={t("mobileOpenNotebook")}
          onClick={() => {
            if (suppressMobileCoverClickRef.current) {
              suppressMobileCoverClickRef.current = false;
              return;
            }
            handleMobileCoverOpen(recommendedCoverRegister);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              handleMobileCoverOpen(recommendedCoverRegister);
            }
          }}
        >
          <AuthMobileHardcoverFace locale={locale} visitState={notebookVisitState} />
        </div>
      )}
      {isBasicBook && mobileTurnSession && (
        <div
          ref={mobileTurnOverlayRef}
          className={`auth-mobile-turn-overlay is-${mobileTurnSession.kind}`}
          data-testid="auth-mobile-turn-overlay"
          data-mobile-turn-kind={mobileTurnSession.kind}
          data-mobile-turn-phase={mobileTurnSession.phase}
          aria-hidden="true"
          style={
            {
              "--mobile-sheen-opacity": String(activeMobileGeom?.sheenOpacity ?? 0),
              "--mobile-sheen-pos": `${activeMobileGeom?.sheenPosPct ?? 50}%`,
              "--mobile-gutter-opacity": String(activeMobileGeom?.spineShadowOpacity ?? 0),
              "--mobile-cast-opacity": String(activeMobileGeom?.castShadowOpacity ?? 0),
              "--mobile-cast-width": `${activeMobileGeom?.castShadowWidthPct ?? 18}%`,
              "--mobile-edge-opacity": String(activeMobileGeom?.edgeHighlightOpacity ?? 0),
            } as React.CSSProperties
          }
        >
          <div className="auth-mobile-turn-underneath" aria-hidden="true">
            <AuthMobileInteriorPreview
              locale={locale}
              targetRegister={mobileTurnUnderneathRegister}
            />
            <div
              ref={mobileTurnCastShadowRef}
              className="auth-mobile-turn-cast-shadow"
              aria-hidden="true"
              style={{
                opacity: activeMobileGeom?.active
                  ? String(activeMobileGeom.castShadowOpacity)
                  : "0",
                width: `${activeMobileGeom?.castShadowWidthPct ?? 18}%`,
              }}
            />
          </div>
          <div className="auth-mobile-turn-stage" aria-hidden="true">
            <div
              ref={mobileTurnLeafRef}
              className="auth-mobile-turn-leaf"
              data-testid="auth-mobile-turn-leaf"
              data-mobile-angle={String(activeMobileGeom?.rotateYDeg ?? 0)}
              style={{
                transform: `rotateY(${activeMobileGeom?.rotateYDeg ?? 0}deg)`,
              }}
            >
              <div
                className={`auth-mobile-turn-face is-front${mobileTurnIsCover ? " is-cover" : " is-paper"}`}
              >
                {mobileTurnIsCover ? (
                  <AuthMobileHardcoverFace
                    locale={locale}
                    visitState={notebookVisitState}
                    isTurnFace
                  />
                ) : (
                  <AuthMobileInteriorPreview
                    locale={locale}
                    targetRegister={mobileTurnLeafRegister}
                  />
                )}
                <div className="auth-mobile-turn-sheen" aria-hidden="true" />
                <div className="auth-mobile-turn-gutter" aria-hidden="true" />
                <div className="auth-mobile-turn-edge" aria-hidden="true" />
              </div>
              <div
                className={`auth-mobile-turn-face is-back${mobileTurnIsCover ? " is-cover-back" : " is-paper-back"}`}
              >
                <div className="auth-mobile-turn-sheen" aria-hidden="true" />
                <div className="auth-mobile-turn-gutter" aria-hidden="true" />
              </div>
            </div>
          </div>
        </div>
      )}
      {isBasicBook && (
        <nav
          className="auth-mobile-ribbons"
          data-testid="auth-mobile-ribbons"
          aria-label={t("mobileRibbonsNavLabel")}
        >
          <button
            type="button"
            className={`auth-mobile-ribbon is-login${loginRibbonLower ? " is-lower" : ""}${mobileBookOpen && !register ? " is-active" : ""}${loginRibbonInviting ? " is-inviting" : ""}`}
            data-testid="auth-mobile-ribbon-login"
            aria-label={t("mobileRibbonLogin")}
            title={t("mobileRibbonLogin")}
            aria-current={mobileBookOpen && !register ? "page" : undefined}
            aria-pressed={mobileBookOpen && !register}
            onClick={() => handleMobileRibbonTap(false)}
          >
            <span className="auth-mobile-ribbon-sheen" aria-hidden="true" />
            <AppIcon name="sign-in" size={15} className="auth-mobile-ribbon-icon" aria-hidden="true" />
          </button>
          <button
            type="button"
            className={`auth-mobile-ribbon is-signup${signupRibbonLower ? " is-lower" : ""}${mobileBookOpen && register ? " is-active" : ""}${signupRibbonInviting ? " is-inviting" : ""}`}
            data-testid="auth-mobile-ribbon-signup"
            aria-label={t("mobileRibbonSignup")}
            title={t("mobileRibbonSignup")}
            aria-current={mobileBookOpen && register ? "page" : undefined}
            aria-pressed={mobileBookOpen && register}
            onClick={() => handleMobileRibbonTap(true)}
          >
            <span className="auth-mobile-ribbon-sheen" aria-hidden="true" />
            <AppIcon name="user" size={15} className="auth-mobile-ribbon-icon" aria-hidden="true" />
          </button>
        </nav>
      )}
    </div>
    {isBasicBook && (!mobileBookOpen || mobileTurnSession?.kind === "close-cover") && (
      <div
        className="auth-mobile-cover-guest-wrap"
        data-testid="auth-mobile-cover-guest-wrap"
        data-mobile-turning={mobileTurnSession ? "true" : undefined}
      >
        <button
          type="button"
          className="auth-mobile-guest-link is-cover-margin"
          data-testid="auth-mobile-guest-link"
          onClick={triggerMobileGuest}
        >
          <span>{authCopy.guestCta}</span>
          <span className="auth-bookplate-arrow" aria-hidden="true">→</span>
        </button>
      </div>
    )}
    <AuthLegalModal
      open={legalModalTab !== null}
      locale={locale}
      activeTab={legalModalTab ?? "terms"}
      scrolledToBottom={legalScrolledToBottom}
      onTabChange={handleLegalTabChange}
      onReachBottom={() => setLegalScrolledToBottom(true)}
      onAccept={handleLegalAccept}
      onClose={handleLegalClose}
    />
    </>
  );
}
