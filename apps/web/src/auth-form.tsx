import React, { useEffect, useId, useRef, useState } from "react";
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
import { AuthAmbientBackdrop } from "./shell/AuthAmbientBackdrop.js";
import {
  CURVED_SPINE_STRIP_COUNT,
  PAGE_CURL_ANIMATION_MS,
  PAGE_CURL_SETTLE_MS,
  PAGE_FLIP_DRAG_DEADZONE_PX,
  clampFlipProgress,
  computeDragFlipProgress,
  computeSpinePageTurn,
  resolveBookSpreadLayout,
  resolveFoldShadowOpacity,
  resolveLeafAngleDeg,
  shouldCommitPageFlip,
  shouldEnableBookPageCurl,
  shouldInitiateBookDrag,
  type PageFlipDirection,
  type SpinePageTurnGeometry,
} from "./book-page-turner.js";

export const GUEST_LANDING_ROUTE = "courses" as const;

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
      <div className="auth-book-preview-inner">
        <div className="auth-header auth-preview-header">
          <div className="auth-preview-heading" data-testid="book-preview-heading">
            {t(targetRegister ? "createAccount" : "login")}
          </div>
        </div>
        <div className="auth-preview-tabs" data-testid="book-preview-tabs">
          <div className={`auth-preview-tab${!targetRegister ? " selected" : ""}`}>
            <AppIcon name="user" size={15} />
            <span>{t("login")}</span>
          </div>
          <div className={`auth-preview-tab${targetRegister ? " selected" : ""}`}>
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
        </div>
      </div>
    </div>
  );
}

function CurvedSpineStripChain({
  index,
  count,
  direction,
  locale,
  frontRegister,
  backRegister,
  geom,
  stripRefs,
}: {
  index: number;
  count: number;
  direction: PageFlipDirection;
  locale: Locale;
  frontRegister: boolean;
  backRegister: boolean;
  geom: SpinePageTurnGeometry | null;
  stripRefs: React.MutableRefObject<Array<HTMLDivElement | null>>;
}) {
  const stripGeom = geom?.strips[index];
  const localAngle = stripGeom?.localRotateYDeg ?? 0;
  const cumAngle = stripGeom?.cumulativeRotateYDeg ?? 0;
  const frontSlice = direction === "forward" ? index : count - 1 - index;
  const backSlice = direction === "forward" ? count - 1 - index : index;
  const stripStyle = {
    transform: `rotateY(${localAngle}deg)`,
    "--strip-sheen": String(stripGeom?.sheenOpacity ?? 0),
    "--strip-shade": String(stripGeom?.shadeOpacity ?? 0),
  } as React.CSSProperties;

  return (
    <div
      ref={(el) => {
        stripRefs.current[index] = el;
      }}
      className={`auth-book-spine-strip is-${direction}${index === 0 ? " is-root" : ""}${index === count - 1 ? " is-outer" : ""}`}
      data-testid="book-spine-strip"
      data-strip-index={String(index)}
      data-strip-angle={String(localAngle)}
      data-strip-cumulative-angle={String(cumAngle)}
      style={stripStyle}
    >
      <div
        className={`auth-book-spine-strip-face is-front is-${direction}`}
        data-testid={index === 0 ? "book-spine-front" : undefined}
      >
        <div
          className="auth-book-spine-strip-sheet"
          style={{
            width: `${count * 100}%`,
            left: `${-frontSlice * 100}%`,
          }}
        >
          <AuthBookPreviewFace locale={locale} targetRegister={frontRegister} />
        </div>
        <div className="auth-book-spine-strip-lighting" aria-hidden="true" />
        {index === 0 && <div className="auth-book-spine-gutter" aria-hidden="true" />}
      </div>
      <div
        className={`auth-book-spine-strip-face is-back is-${direction}`}
        data-testid={index === 0 ? "book-spine-back" : undefined}
      >
        <div
          className="auth-book-spine-strip-sheet"
          style={{
            width: `${count * 100}%`,
            left: `${-backSlice * 100}%`,
          }}
        >
          <AuthBookPreviewFace locale={locale} targetRegister={backRegister} />
        </div>
        <div className="auth-book-spine-strip-lighting" aria-hidden="true" />
        {index === 0 && <div className="auth-book-spine-gutter" aria-hidden="true" />}
      </div>
      {index + 1 < count && (
        <CurvedSpineStripChain
          index={index + 1}
          count={count}
          direction={direction}
          locale={locale}
          frontRegister={frontRegister}
          backRegister={backRegister}
          geom={geom}
          stripRefs={stripRefs}
        />
      )}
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
}: {
  locale: Locale;
  onUser: (u: User) => void;
  initialRegister?: boolean;
  initialMfaRequired?: boolean;
  turnstileSiteKey?: string;
  presentationMode?: PresentationMode;
  onModeChange?: (isRegister: boolean) => void;
  onTryGuest?: () => void;
}) {
  const t = translator(locale);
  const errorId = useId();
  const nameErrorId = useId();
  const emailErrorId = useId();
  const passwordId = useId();
  const passwordErrorId = useId();
  const confirmPasswordId = useId();
  const confirmErrorId = useId();
  const dobErrorId = useId();
  const mfaInputId = useId();
  const mfaErrorId = useId();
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
    phase: "drag" | "animating" | "settling";
    isSpread: boolean;
  } | null>(null);
  const confirmTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const flipTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const curlRafRef = useRef<number>(0);
  const formCardRef = useRef<HTMLDivElement | null>(null);
  const leafStageRef = useRef<HTMLDivElement | null>(null);
  const curlOverlayRef = useRef<HTMLDivElement | null>(null);
  const spineLeafRef = useRef<HTMLDivElement | null>(null);
  const stripRefs = useRef<Array<HTMLDivElement | null>>([]);
  const spineCastShadowRef = useRef<HTMLDivElement | null>(null);
  const lastGeomRef = useRef<SpinePageTurnGeometry | null>(null);
  const stageWinCleanupRef = useRef<(() => void) | null>(null);
  const suppressCurlClickRef = useRef(false);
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
      stageWinCleanupRef.current?.();
      setBookDraggingAttr(false);
    },
    [],
  );
  useEffect(() => {
    if (typeof initialRegister === "boolean" && initialRegister !== register) {
      authDraft.register = initialRegister;
      setRegister(initialRegister);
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
      overlay.style.setProperty("--spine-gutter-opacity", String(geom.spineShadowOpacity));
      overlay.style.setProperty("--spine-cast-opacity", String(geom.castShadowOpacity));
      overlay.style.setProperty("--spine-cast-width", `${geom.castShadowWidthPct}%`);
    }
    if (spineLeafRef.current) {
      spineLeafRef.current.dataset.spineAngle = String(geom.rotateYDeg);
      spineLeafRef.current.dataset.spineMaxBend = String(geom.maxBendDeg);
    }
    for (const strip of geom.strips) {
      const stripEl = stripRefs.current[strip.index];
      if (!stripEl) continue;
      stripEl.style.transform = `rotateY(${strip.localRotateYDeg}deg)`;
      stripEl.style.setProperty("--strip-sheen", String(strip.sheenOpacity));
      stripEl.style.setProperty("--strip-shade", String(strip.shadeOpacity));
      stripEl.dataset.stripAngle = String(strip.localRotateYDeg);
      stripEl.dataset.stripCumulativeAngle = String(strip.cumulativeRotateYDeg);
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
      lastGeomRef.current = null;
      if (leafStageRef.current) {
        delete leafStageRef.current.dataset.flipProgress;
      }
      setCurlSession(null);
      setBookDraggingAttr(false);
      suppressCurlClickRef.current = false;
      if (commitOnEnd) {
        resetModeState(targetRegister, targetRegister !== register);
      }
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
    if (
      !shouldEnableBookPageCurl({ presentationMode, reducedMotion: false }) ||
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
    if (!shouldEnableBookPageCurl({ presentationMode, reducedMotion: false })) return;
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

  const authCopy = AUTH_EXPERIENCE_COPY[locale];
  const isBasicBook = presentationMode !== "cinematic";

  return (
    <div
      ref={formCardRef}
      className="auth-form auth-card-liquid"
      data-auth-presentation={presentationMode}
      data-auth-register={register ? "true" : "false"}
      data-book-dragging={curlSession?.phase === "drag" || curlSession?.phase === "settling" ? "true" : undefined}
      data-book-curling={curlSession ? "true" : undefined}
      draggable={false}
      onDragStart={(e) => {
        if (isBasicBook) e.preventDefault();
      }}
      onPointerDown={handleStagePointerDown}
    >
      {isBasicBook && <AuthAmbientBackdrop />}
      <div className="auth-header">
        <h2>{t(register ? "createAccount" : "login")}</h2>
      </div>
      <div className="tabs auth-tabs-glass" role="tablist">
        <button
          type="button"
          aria-pressed={!register}
          className={!register ? "selected" : ""}
          onClick={() => switchMode(false)}
        >
          <AppIcon name="user" size={15} />
          <span>{t("login")}</span>
        </button>
        <button
          type="button"
          aria-pressed={register}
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
        }}
      >
        <div className={register ? "auth-signup-row" : "auth-field-stack"}>
          {register && (
            <div className="auth-field-group">
              <label className="auth-field-label">
                {t("name")}
                <input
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
            <label className="auth-field-label">
              {t("email")}
              <input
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
            <label className="auth-field-label auth-dob-label">
              {t("dateOfBirth")}
              <input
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
            <label className="auth-field-label">
              {t("turnstileLabel")}
              <input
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
        </div>
      </div>
      {isBasicBook && curlSession && (
        <div
          ref={curlOverlayRef}
          className={`auth-book-curl-overlay auth-book-turning-leaf is-paper-curl is-spine-turn is-${curlSession.direction}`}
          data-testid="book-curl-overlay"
          data-curl-direction={curlSession.direction}
          data-curl-phase={curlSession.phase}
          data-curl-spread={curlSession.isSpread ? "true" : "false"}
          aria-hidden="true"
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
            />
          </div>
          <div className="auth-book-spine-stage" aria-hidden="true">
            <div
              ref={spineLeafRef}
              className={`auth-book-spine-leaf is-${curlSession.direction}`}
              data-testid="book-spine-leaf"
              data-spine-angle={String(lastGeomRef.current?.rotateYDeg ?? 0)}
              data-spine-max-bend={String(lastGeomRef.current?.maxBendDeg ?? 0)}
            >
              <CurvedSpineStripChain
                index={0}
                count={CURVED_SPINE_STRIP_COUNT}
                direction={curlSession.direction}
                locale={locale}
                frontRegister={!curlSession.targetRegister}
                backRegister={curlSession.targetRegister}
                geom={lastGeomRef.current}
                stripRefs={stripRefs}
              />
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
    </div>
  );
}
