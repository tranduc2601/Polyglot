import React, { useEffect, useState } from "react";
import { AppIcon } from "../app-icons.js";
import type {
  Locale,
  PresentationMode,
  ThemeMode,
  User,
} from "../../../../packages/contracts/index.js";
import { LivingFlameEffect } from "../living-flame-effect.js";
import { PresentationPicker } from "../presentation-picker.js";
import { spatialAudio } from "../spatial-audio.js";
import { ThemePicker } from "../theme-picker.js";
import { LightPullCord } from "./LightPullCord.js";

export const SHELL_HEADER_ICON_SIZE = 18;

const SHELL_LANGUAGE_NAMES: Record<string, string> = {
  en: "English",
  zh: "中文",
  vi: "Tiếng Việt",
};

export interface ShellIconSelectProps {
  className: string;
  title: string;
  icon: React.ReactNode;
  dataLang?: string;
  children: React.ReactNode;
}

export function ShellIconSelect({
  className,
  title,
  icon,
  dataLang,
  children,
}: ShellIconSelectProps) {
  return (
    <label
      className={`${className} picker-control icon-select-control`}
      data-lang={dataLang}
      title={title}
    >
      <span className="picker-label" aria-hidden="true">
        {icon}
      </span>
      {children}
    </label>
  );
}

export function ShellAudioToggle({ locale }: { locale: Locale }) {
  const [muted, setMuted] = useState(() => spatialAudio.isMuted());

  useEffect(() => {
    const refresh = () => setMuted(spatialAudio.isMuted());
    window.addEventListener("polyglot:spatial-audio", refresh);
    return () => window.removeEventListener("polyglot:spatial-audio", refresh);
  }, []);

  const toggle = () => {
    const next = spatialAudio.toggleMuted();
    setMuted(next);
    if (!next) {
      spatialAudio.playClickSound();
    }
  };

  const label =
    locale === "vi"
      ? muted
        ? "Âm tắt"
        : "Âm thanh"
      : locale === "zh"
        ? muted
          ? "静音"
          : "音效"
        : muted
          ? "Muted"
          : "Sound";

  const title =
    locale === "vi"
      ? `Bật/Tắt âm thanh giao diện (${muted ? "Âm tắt" : "Đang bật"})`
      : locale === "zh"
        ? `开启/关闭界面音效（${muted ? "静音" : "已开启"}）`
        : `Toggle interface sound (${muted ? "Muted" : "On"})`;

  return (
    <button
      type="button"
      className={`spatial-audio-btn picker-control header-icon-btn ${muted ? "muted" : "active"}`}
      data-testid="shell-audio-toggle"
      onClick={toggle}
      aria-label={label}
      aria-pressed={!muted}
      title={title}
    >
      {muted ? (
        <AppIcon
          name="volume-x"
          size={SHELL_HEADER_ICON_SIZE}
          strokeWidth={2}
          className="picker-icon"
          aria-hidden="true"
        />
      ) : (
        <AppIcon
          name="volume"
          size={SHELL_HEADER_ICON_SIZE}
          strokeWidth={2}
          className="picker-icon"
          aria-hidden="true"
        />
      )}
    </button>
  );
}

export interface UnifiedTopbarProps {
  className: string;
  headerRef?: React.Ref<HTMLElement>;
  dataLiquidGlass?: string;
  onClick?: React.MouseEventHandler<HTMLElement>;
  locale: Locale;
  activeCourseLanguage: string;
  streakDays: number;
  themeMode: ThemeMode;
  onChangeTheme: (value: ThemeMode) => void | Promise<void>;
  presentationMode: PresentationMode;
  onChangePresentationMode: (value: PresentationMode) => void | Promise<void>;
  preferencesBusy?: boolean;
  user?: User | null;
  signedInLabel?: string;
  onNavigateHome?: () => void;
  onOpenAuth?: () => void;
  onOpenProfile?: () => void;
  leadingSlot?: React.ReactNode;
  learningSelectSlot: React.ReactNode;
  localeSelectSlot: React.ReactNode;
}

export function UnifiedTopbar({
  className,
  headerRef,
  dataLiquidGlass,
  onClick,
  locale,
  activeCourseLanguage,
  streakDays,
  themeMode,
  onChangeTheme,
  presentationMode,
  onChangePresentationMode,
  preferencesBusy,
  user,
  signedInLabel,
  onNavigateHome,
  onOpenAuth,
  onOpenProfile,
  leadingSlot,
  learningSelectSlot,
  localeSelectSlot,
}: UnifiedTopbarProps) {
  const navLabel =
    locale === "vi"
      ? "Thanh điều hướng chính"
      : locale === "zh"
        ? "主导航栏"
        : "Primary navigation";
  const brandLabel =
    locale === "vi"
      ? "Trang chủ Polyglot"
      : locale === "zh"
        ? "Polyglot 首页"
        : "Polyglot Home";
  const learningTooltip =
    locale === "vi"
      ? `Ngôn ngữ đang học: ${SHELL_LANGUAGE_NAMES[activeCourseLanguage] ?? activeCourseLanguage}`
      : locale === "zh"
        ? `正在学习的课程语言：${SHELL_LANGUAGE_NAMES[activeCourseLanguage] ?? activeCourseLanguage}`
        : `Learning language: ${SHELL_LANGUAGE_NAMES[activeCourseLanguage] ?? activeCourseLanguage}`;
  const localeTooltip =
    locale === "vi"
      ? `Ngôn ngữ giao diện: ${SHELL_LANGUAGE_NAMES[locale] ?? locale}`
      : locale === "zh"
        ? `系统界面语言：${SHELL_LANGUAGE_NAMES[locale] ?? locale}`
        : `Interface language: ${SHELL_LANGUAGE_NAMES[locale] ?? locale}`;
  const streakTooltip =
    locale === "zh"
      ? "连续学习天数"
      : locale === "vi"
        ? "Chuỗi ngày học liên tiếp"
        : "Daily streak";
  const resolvedSignedInLabel =
    signedInLabel ||
    (user
      ? locale === "vi"
        ? `Đã đăng nhập: ${user.name}`
        : locale === "zh"
          ? `已登录：${user.name}`
          : `Signed in: ${user.name}`
      : "");
  const signInLabel =
    locale === "vi"
      ? "Đăng nhập / Bắt đầu"
      : locale === "zh"
        ? "登录 / 开始"
        : "Sign in / Get started";
  const nextMobileTheme: ThemeMode =
    themeMode === "dark" ? "light" : themeMode === "light" ? "system" : "dark";
  const mobileThemeLabel =
    locale === "vi"
      ? themeMode === "light"
        ? "Giao diện: Sáng (chạm để chuyển)"
        : themeMode === "dark"
          ? "Giao diện: Tối (chạm để chuyển)"
          : "Giao diện: Hệ thống (chạm để chuyển)"
      : locale === "zh"
        ? themeMode === "light"
          ? "外观：浅色（点击切换）"
          : themeMode === "dark"
            ? "外观：深色（点击切换）"
            : "外观：跟随系统（点击切换）"
        : themeMode === "light"
          ? "Appearance: Light (tap to switch)"
          : themeMode === "dark"
            ? "Appearance: Dark (tap to switch)"
            : "Appearance: System (tap to switch)";

  return (
    <header
      ref={headerRef}
      className={`${className} unified-topbar`.trim()}
      data-testid="unified-topbar"
      data-liquid-glass={dataLiquidGlass}
      aria-label={navLabel}
      onClick={onClick}
    >
      <div className="unified-topbar-left glass-bar-left spatial-hud-brand">
        {leadingSlot}
        <a
          className="wordmark topbar-wordmark"
          href="#home"
          onClick={
            onNavigateHome
              ? (e) => {
                  e.preventDefault();
                  onNavigateHome();
                }
              : undefined
          }
          aria-label={brandLabel}
          title={brandLabel}
        >
          polyglot<span className="pill-dot dot-crimson" aria-hidden="true" />
        </a>
        <ShellIconSelect
          className="learning-lang-picker"
          dataLang={activeCourseLanguage}
          title={learningTooltip}
          icon={
            <AppIcon
              name="graduation-cap"
              size={SHELL_HEADER_ICON_SIZE}
              strokeWidth={2}
              className="picker-icon"
              aria-hidden="true"
            />
          }
        >
          {learningSelectSlot}
        </ShellIconSelect>
        <div
          className="header-streak-indicator"
          data-testid="header-streak-indicator"
          title={streakTooltip}
        >
          <LivingFlameEffect
            streakDays={streakDays}
            locale={locale}
            size="xs"
            showNumber={true}
          />
        </div>
      </div>

      <div className="unified-topbar-controls glass-bar-controls header-controls spatial-hud-controls">
        <ShellIconSelect
          className="locale-picker"
          title={localeTooltip}
          icon={
            <AppIcon
              name="globe"
              size={SHELL_HEADER_ICON_SIZE}
              strokeWidth={2}
              className="picker-icon text-cyan"
              aria-hidden="true"
            />
          }
        >
          {localeSelectSlot}
        </ShellIconSelect>

        <div className="theme-picker-cord-wrap">
          <ThemePicker
            locale={locale}
            mode={themeMode}
            onChange={onChangeTheme}
            disabled={preferencesBusy}
          />
          <button
            type="button"
            className="mobile-theme-cycle-btn header-icon-btn"
            data-testid="mobile-theme-cycle-btn"
            disabled={preferencesBusy}
            onClick={() => void onChangeTheme(nextMobileTheme)}
            aria-label={mobileThemeLabel}
            title={mobileThemeLabel}
          >
            {themeMode === "light" ? (
              <AppIcon
                name="sun"
                size={SHELL_HEADER_ICON_SIZE}
                strokeWidth={2}
                className="picker-icon"
                aria-hidden="true"
              />
            ) : themeMode === "dark" ? (
              <AppIcon
                name="moon"
                size={SHELL_HEADER_ICON_SIZE}
                strokeWidth={2}
                className="picker-icon"
                aria-hidden="true"
              />
            ) : (
              <AppIcon
                name="monitor"
                size={SHELL_HEADER_ICON_SIZE}
                strokeWidth={2}
                className="picker-icon"
                aria-hidden="true"
              />
            )}
          </button>
          <LightPullCord
            locale={locale}
            themeMode={themeMode}
            onChangeTheme={onChangeTheme}
            disabled={preferencesBusy}
          />
        </div>

        <PresentationPicker
          locale={locale}
          mode={presentationMode}
          onChange={onChangePresentationMode}
          disabled={preferencesBusy}
          iconOnly
        />

        <ShellAudioToggle locale={locale} />

        {user ? (
          onOpenProfile ? (
            <button
              type="button"
              className="spatial-user-pill header-icon-btn"
              data-testid="topbar-account-btn"
              onClick={onOpenProfile}
              aria-label={resolvedSignedInLabel}
              title={resolvedSignedInLabel}
            >
              <span className="user-avatar-tag" aria-hidden="true">
                {user.name.slice(0, 2).toUpperCase()}
              </span>
            </button>
          ) : (
            <div
              className="spatial-user-pill header-icon-btn"
              data-testid="topbar-account-btn"
              role="img"
              aria-label={resolvedSignedInLabel}
              title={resolvedSignedInLabel}
            >
              <span className="user-avatar-tag" aria-hidden="true">
                {user.name.slice(0, 2).toUpperCase()}
              </span>
            </div>
          )
        ) : (
          <button
            type="button"
            className="spatial-auth-toggle-btn header-icon-btn"
            data-testid="topbar-account-btn"
            onClick={onOpenAuth}
            title={signInLabel}
            aria-label={signInLabel}
          >
            <AppIcon
              name="sign-in"
              size={SHELL_HEADER_ICON_SIZE}
              strokeWidth={2}
              aria-hidden="true"
            />
          </button>
        )}
      </div>
    </header>
  );
}
