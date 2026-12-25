import React, { useState } from "react";
import type { Locale, User } from "../../../packages/contracts/index.js";
import { AppIcon } from "./app-icons.js";

export type GuestRouteAccess = "public" | "auth-screen" | "auth-required";

export const GUEST_PUBLIC_ROUTES = new Set<string>([
  "courses",
  "workshop",
  "privacy",
  "terms",
  "cookies",
  "credits",
]);

export const GUEST_AUTH_SCREEN_ROUTES = new Set<string>(["login", "signup"]);

export function getGuestRouteAccess(page: string): GuestRouteAccess {
  if (GUEST_AUTH_SCREEN_ROUTES.has(page)) return "auth-screen";
  if (GUEST_PUBLIC_ROUTES.has(page)) return "public";
  return "auth-required";
}

export function isGuestRouteAllowed(page: string): boolean {
  return getGuestRouteAccess(page) === "public";
}

export function createGuestContextUser(locale: Locale): User {
  return {
    id: "guest",
    name:
      locale === "vi" ? "Khách trải nghiệm" : locale === "zh" ? "访客体验" : "Guest Explorer",
    email: "",
    role: "learner",
    uiLocale: locale,
    timezone: "UTC",
    ageAssurance: "unverified",
    dateOfBirth: null,
    themeMode: "system",
    presentationMode: "basic",
  };
}

const GUEST_BANNER_COPY: Record<
  Locale,
  {
    badge: string;
    message: string;
    ctaSignup: string;
    ctaLogin: string;
    minimize: string;
    expand: string;
    minimizedLabel: string;
  }
> = {
  vi: {
    badge: "Chế độ khách",
    message:
      "Chế độ trải nghiệm không lưu tiến độ học, chuỗi ngày, thẻ SRS hay thú cưng vào tài khoản.",
    ctaSignup: "Tạo tài khoản để lưu",
    ctaLogin: "Đăng nhập",
    minimize: "Thu gọn thông báo chế độ khách",
    expand: "Mở rộng thông báo chế độ khách",
    minimizedLabel: "Chế độ khách · Chưa lưu tiến độ",
  },
  en: {
    badge: "Guest mode",
    message:
      "Guest exploration does not save learning progress, streaks, SRS cards, or companions to an account.",
    ctaSignup: "Create account to save",
    ctaLogin: "Sign in",
    minimize: "Minimize guest notice",
    expand: "Expand guest notice",
    minimizedLabel: "Guest mode · Progress not saved",
  },
  zh: {
    badge: "访客模式",
    message:
      "访客体验不会将学习进度、连续打卡、SRS 卡片或学习伙伴保存到账户中。",
    ctaSignup: "注册以保存进度",
    ctaLogin: "登录",
    minimize: "收起访客提示",
    expand: "展开访客提示",
    minimizedLabel: "访客模式 · 进度不会保存",
  },
};

export function GuestUnsavedBanner({
  locale,
  onSignIn,
  onSignUp,
  initialMinimized = false,
}: {
  locale: Locale;
  onSignIn: () => void;
  onSignUp: () => void;
  initialMinimized?: boolean;
}) {
  const [minimized, setMinimized] = useState(initialMinimized);
  const copy = GUEST_BANNER_COPY[locale];

  if (minimized) {
    return (
      <div
        className="guest-unsaved-banner is-minimized"
        role="status"
        data-testid="guest-unsaved-banner"
      >
        <button
          type="button"
          className="guest-banner-pill-expand"
          data-testid="guest-banner-toggle"
          aria-expanded="false"
          aria-label={copy.expand}
          onClick={() => setMinimized(false)}
        >
          <AppIcon name="info" size={15} tone="cyan" />
          <span>{copy.minimizedLabel}</span>
        </button>
        <button
          type="button"
          className="guest-banner-cta primary"
          data-testid="guest-banner-signup-btn"
          onClick={onSignUp}
        >
          {copy.ctaSignup}
        </button>
      </div>
    );
  }

  return (
    <div
      className="guest-unsaved-banner"
      role="status"
      data-testid="guest-unsaved-banner"
    >
      <div className="guest-banner-main">
        <span className="guest-banner-badge">
          <AppIcon name="info" size={14} tone="cyan" />
          <span>{copy.badge}</span>
        </span>
        <p className="guest-banner-text">{copy.message}</p>
      </div>
      <div className="guest-banner-actions">
        <button
          type="button"
          className="guest-banner-cta primary"
          data-testid="guest-banner-signup-btn"
          onClick={onSignUp}
        >
          {copy.ctaSignup}
        </button>
        <button
          type="button"
          className="guest-banner-login-btn"
          data-testid="guest-banner-login-btn"
          onClick={onSignIn}
        >
          {copy.ctaLogin}
        </button>
        <button
          type="button"
          className="guest-banner-min-btn"
          data-testid="guest-banner-toggle"
          aria-expanded="true"
          aria-label={copy.minimize}
          title={copy.minimize}
          onClick={() => setMinimized(true)}
        >
          <AppIcon name="chevron-up" size={15} />
        </button>
      </div>
    </div>
  );
}

const GUEST_GATE_COPY: Record<
  Locale,
  {
    eyebrow: string;
    title: string;
    body: string;
    signIn: string;
    signUp: string;
    browseCatalog: string;
    tryWorkshop: string;
  }
> = {
  vi: {
    eyebrow: "Tính năng cần tài khoản",
    title: "Đăng nhập để mở khóa & lưu tiến độ",
    body: "Phòng luyện tập 1:1, xếp hạng, đồng bộ SRS, thú cưng, thi thử và cài đặt cá nhân cần tài khoản để bảo vệ dữ liệu của bạn.",
    signIn: "Đăng nhập",
    signUp: "Tạo tài khoản miễn phí",
    browseCatalog: "Xem danh mục khóa học",
    tryWorkshop: "Mở xưởng luyện viết & ngữ âm",
  },
  en: {
    eyebrow: "Account required",
    title: "Sign in to unlock & save progress",
    body: "Live 1:1 rooms, rankings, cloud SRS sync, companions, mock exams, and account settings require signing in so your progress stays protected.",
    signIn: "Sign in",
    signUp: "Create free account",
    browseCatalog: "Browse course catalog",
    tryWorkshop: "Open handwriting & phonetics workshop",
  },
  zh: {
    eyebrow: "需要账户",
    title: "登录以解锁并保存学习进度",
    body: "实时 1对1 练习室、排行榜、SRS 云同步、学习伙伴、模拟考与账户设置需要登录以安全保存您的数据。",
    signIn: "登录",
    signUp: "免费创建账户",
    browseCatalog: "浏览公开课程目录",
    tryWorkshop: "打开书写与语音工坊",
  },
};

export function GuestAccountGate({
  locale,
  route,
  onSignIn,
  onSignUp,
  onBrowseCatalog,
  onOpenWorkshop,
}: {
  locale: Locale;
  route: string;
  onSignIn: () => void;
  onSignUp: () => void;
  onBrowseCatalog: () => void;
  onOpenWorkshop: () => void;
}) {
  const copy = GUEST_GATE_COPY[locale];
  return (
    <section
      className="card guest-account-gate"
      data-testid="guest-account-gate"
      data-gated-route={route}
    >
      <span className="guest-gate-eyebrow">
        <AppIcon name="shield" size={15} tone="cyan" />
        <span>{copy.eyebrow}</span>
      </span>
      <h2>{copy.title}</h2>
      <p>{copy.body}</p>
      <div className="guest-gate-actions">
        <button
          type="button"
          className="primary"
          data-testid="guest-gate-signup-btn"
          onClick={onSignUp}
        >
          <AppIcon name="user" size={15} />
          <span>{copy.signUp}</span>
        </button>
        <button
          type="button"
          data-testid="guest-gate-login-btn"
          onClick={onSignIn}
        >
          <span>{copy.signIn}</span>
        </button>
      </div>
      <div className="guest-gate-public-links">
        <button type="button" onClick={onBrowseCatalog}>
          <AppIcon name="book" size={15} />
          <span>{copy.browseCatalog}</span>
        </button>
        <button type="button" onClick={onOpenWorkshop}>
          <AppIcon name="sparkles" size={15} />
          <span>{copy.tryWorkshop}</span>
        </button>
      </div>
    </section>
  );
}
