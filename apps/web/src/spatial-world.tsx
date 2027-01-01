import React, { useContext, useEffect, useRef, useState } from "react";
import type { PerspectiveCamera } from "three";
import {
  readMotion3dPreference,
  setMotion3dPreference,
  type Motion3dPreference,
} from "./scene-loop.js";
import type {
  Locale,
  Course,
  User,
  ThemeMode,
  PresentationMode,
} from "../../../packages/contracts/index.js";
import { CompassIcon as Compass } from "@phosphor-icons/react/dist/icons/Compass";
import { GraduationCapIcon as GraduationCap } from "@phosphor-icons/react/dist/icons/GraduationCap";
import { CaretRightIcon as CaretRight } from "@phosphor-icons/react/dist/icons/CaretRight";
import { ArrowsInSimpleIcon as ArrowsInSimple } from "@phosphor-icons/react/dist/icons/ArrowsInSimple";
import { PlayIcon as Play } from "@phosphor-icons/react/dist/icons/Play";
import { PauseIcon as Pause } from "@phosphor-icons/react/dist/icons/Pause";
import { api } from "./api.js";
import { StudyAssistant } from "./lesson-assistant.js";
import { spatialAudio } from "./spatial-audio.js";
import { translator } from "./i18n.js";
import { SpatialDock } from "./spatial-dock.js";
import { SpatialLearningDeck } from "./spatial-learning-deck.js";
import { UnifiedTopbar } from "./shell/UnifiedTopbar.js";
import { AppContext } from "./context.js";
import { fitGlobeDistance } from "./geo-coords.js";
import type {
  CinematicEarthController,
  HoveredBeaconOverlay,
} from "./cinematic-scene.js";
export { fitGlobeDistance };

export const applyDesktopCameraFrame = (
  camera: PerspectiveCamera,
  w: number,
  h: number,
) => {
  camera.clearViewOffset();
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
};

export interface SpatialWorldProps {
  locale: Locale;
  changeLocale: (l: Locale) => void;
  themeMode: ThemeMode;
  changeTheme: (m: ThemeMode) => void;
  presentationMode: PresentationMode;
  changePresentationMode: (p: PresentationMode) => void;
  pendingPreferences: number;
  streakDays?: number;
  onUser?: (u: User) => void;
  user?: User | null;
  onNavigate?: (route: string) => void;
  onLogout?: () => void;
  onOpenAuth?: () => void;
  earthControllerRef?: React.MutableRefObject<CinematicEarthController | null>;
  hoveredBeacon?: HoveredBeaconOverlay | null;
}

export type LearningCountry = "vi" | "en" | "zh";

function MiniCountryFlag({ country }: { country: LearningCountry }) {
  if (country === "vi") {
    return (
      <svg className="country-svg-flag" width="22" height="15" viewBox="0 0 30 20" aria-hidden="true">
        <rect width="30" height="20" rx="3" fill="#DA251D" />
        <polygon
          points="15,4.2 16.5,8.6 21.1,8.6 17.4,11.3 18.8,15.7 15,13 11.2,15.7 12.6,11.3 8.9,8.6 13.5,8.6"
          fill="#FDE047"
        />
      </svg>
    );
  }
  if (country === "zh") {
    return (
      <svg className="country-svg-flag" width="22" height="15" viewBox="0 0 30 20" aria-hidden="true">
        <rect width="30" height="20" rx="3" fill="#DE2910" />
        <polygon points="6,2.8 6.8,5.1 9.2,5.1 7.3,6.5 8,8.8 6,7.4 4,8.8 4.7,6.5 2.8,5.1 5.2,5.1" fill="#FDE047" />
        <circle cx="11.2" cy="3.2" r="0.85" fill="#FDE047" />
        <circle cx="12.8" cy="5.1" r="0.85" fill="#FDE047" />
        <circle cx="12.8" cy="7.5" r="0.85" fill="#FDE047" />
        <circle cx="11.2" cy="9.2" r="0.85" fill="#FDE047" />
      </svg>
    );
  }
  return (
    <svg className="country-svg-flag" width="22" height="15" viewBox="0 0 30 20" aria-hidden="true">
      <clipPath id="polyglot-uk-clip">
        <rect width="30" height="20" rx="3" />
      </clipPath>
      <g clipPath="url(#polyglot-uk-clip)">
        <rect width="30" height="20" fill="#012169" />
        <path d="M0 0 L30 20 M30 0 L0 20" stroke="#FFFFFF" strokeWidth="3.6" />
        <path d="M0 0 L30 20 M30 0 L0 20" stroke="#C8102E" strokeWidth="1.6" />
        <path d="M15 0 V20 M0 10 H30" stroke="#FFFFFF" strokeWidth="5.4" />
        <path d="M15 0 V20 M0 10 H30" stroke="#C8102E" strokeWidth="3" />
      </g>
    </svg>
  );
}

export const COUNTRIES_DATA = {
  vi: {
    name: "Việt Nam",
    flagCode: "VN",
    beaconLabel: "VI · VN",
    langName: "Tiếng Việt",
    lat: 16.0,
    lng: 108.0,
    pinColor: 0xe11d48,
    hologramColor: 0xf43f5e,
    headline: "6 Thanh điệu F0, Ngữ âm & Hệ chữ Quốc Ngữ",
  },
  en: {
    name: "United Kingdom & Global",
    flagCode: "GB",
    beaconLabel: "EN · UK",
    langName: "English (Global)",
    lat: 54.0,
    lng: -2.0,
    pinColor: 0x60a5fa,
    hologramColor: 0x38bdf8,
    headline: "CEFR A1 — C2 European Framework",
  },
  zh: {
    name: "China (中国)",
    flagCode: "CN",
    beaconLabel: "ZH · CN",
    langName: "Chinese (中文)",
    lat: 35.0,
    lng: 104.0,
    pinColor: 0xe11d48,
    hologramColor: 0xf43f5e,
    headline: "Hanzi, Pinyin Tones & 214 Radicals 3D",
  },
};

function localizedCountryInfo(code: LearningCountry, locale: Locale) {
  const base = COUNTRIES_DATA[code];
  if (locale === "vi") {
    if (code === "vi") return { ...base, name: "Việt Nam", langName: "Tiếng Việt", shortLangName: "Tiếng Việt", headline: "6 Thanh điệu F0, Ngữ âm & Hệ chữ Quốc Ngữ" };
    if (code === "en") return { ...base, name: "Anh Quốc & Toàn cầu", langName: "English (Toàn cầu)", shortLangName: "English", headline: "Khung tham chiếu Châu Âu CEFR A1 — C2" };
    return { ...base, name: "Trung Quốc (中国)", langName: "Tiếng Trung (中文)", shortLangName: "中文", headline: "Hán tự, Pinyin thanh điệu & 214 Bộ thủ 3D" };
  }
  if (locale === "zh") {
    if (code === "vi") return { ...base, name: "越南 (Việt Nam)", langName: "越南语 (Tiếng Việt)", shortLangName: "越南语", headline: "6 声调 F0、语音与国语字体系" };
    if (code === "en") return { ...base, name: "英国与全球", langName: "英语 (English)", shortLangName: "English", headline: "欧洲 CEFR A1 — C2 分级体系" };
    return { ...base, name: "中国", langName: "中文 (汉语)", shortLangName: "中文", headline: "汉字、拼音声调与 214 部首 3D" };
  }
  if (code === "vi") return { ...base, name: "Vietnam", langName: "Vietnamese", shortLangName: "Tiếng Việt", headline: "6 F0 Tones, Phonetics & Quốc Ngữ Script" };
  if (code === "en") return { ...base, name: "United Kingdom & Global", langName: "English (Global)", shortLangName: "English", headline: "CEFR A1 — C2 Proficiency Track" };
  return { ...base, name: "China", langName: "Chinese (中文)", shortLangName: "中文", headline: "Hanzi, Pinyin Tones & 214 3D Radicals" };
}

export function SpatialWorld({
  locale,
  changeLocale,
  themeMode: _themeMode,
  changeTheme: _changeTheme,
  presentationMode,
  changePresentationMode,
  pendingPreferences,
  streakDays: propStreakDays,
  onUser: _onUser,
  user,
  onNavigate,
  onLogout,
  onOpenAuth,
  earthControllerRef,
  hoveredBeacon,
}: SpatialWorldProps) {
  const app = useContext(AppContext);
  const effectiveStreakDays = propStreakDays ?? app?.streakDays ?? 0;
  const containerRef = useRef<HTMLDivElement>(null);
  const globeInputRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLElement>(null);
  const openCanonicalAuth = () => {
    if (onOpenAuth) onOpenAuth();
    else onNavigate?.("login");
  };
  const [activeCountry, setActiveCountry] = useState<LearningCountry>(
    app?.activeCourseLanguage === "zh" || app?.activeCourseLanguage === "vi"
      ? app.activeCourseLanguage
      : "en",
  );
  useEffect(() => {
    const syncLang = app?.activeCourseLanguage;
    if (syncLang === "en" || syncLang === "zh" || syncLang === "vi") {
      setActiveCountry(syncLang);
      earthControllerRef?.current?.focusCountry(syncLang);
    }
  }, [app?.activeCourseLanguage, earthControllerRef]);

  const [courseCapsuleOpen, setCourseCapsuleOpen] = useState(false);
  const [publishedCourses, setPublishedCourses] = useState<Course[] | null>(null);
  const [catalogError, setCatalogError] = useState(false);
  const [catalogRevision, setCatalogRevision] = useState(0);
  const [motionPref, setMotionPref] = useState<Motion3dPreference>(() => readMotion3dPreference());
  const [osReducedMotion, setOsReducedMotion] = useState(() =>
    typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches,
  );
  const [autoSpinEnabled, setAutoSpinEnabled] = useState(true);

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = () => setOsReducedMotion(mq.matches);
    const onPref = () => setMotionPref(readMotion3dPreference());
    mq.addEventListener("change", onChange);
    window.addEventListener("polyglot:motion3d-changed", onPref);
    return () => {
      mq.removeEventListener("change", onChange);
      window.removeEventListener("polyglot:motion3d-changed", onPref);
    };
  }, []);

  const motionActive = autoSpinEnabled && motionPref !== "off";
  const toggle3dMotion = () => {
    const nextSpin = !autoSpinEnabled;
    setAutoSpinEnabled(nextSpin);
    if (nextSpin && motionPref === "off") {
      setMotion3dPreference("on");
      setMotionPref("on");
    }
    earthControllerRef?.current?.setAutoRotate(nextSpin);
  };

  useEffect(() => {
    const header = headerRef.current;
    const container = containerRef.current;
    if (!header || !container) return;
    const update = () => container.style.setProperty("--spatial-header-height", `${header.getBoundingClientRect().height}px`);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(header);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    setPublishedCourses(null);
    setCatalogError(false);
    if (!user) return;
    const controller = new AbortController();
    api<Course[]>("/courses", "GET", undefined, controller.signal)
      .then((courses) => {
        if (!controller.signal.aborted) setPublishedCourses(courses);
      })
      .catch(() => {
        if (!controller.signal.aborted) setCatalogError(true);
      });
    return () => controller.abort();
  }, [user?.id, catalogRevision]);

  const t = translator(locale);

  const selectCountry = (c: LearningCountry) => {
    setActiveCountry(c);
    app?.setActiveCourseLanguage?.(c);
    earthControllerRef?.current?.focusCountry(c);
    spatialAudio.playShockwaveSound();
  };

  const dragStateRef = useRef({
    pointers: new Map<number, { x: number; y: number }>(),
    prevPinchDist: null as number | null,
    isDragging: false,
    prevX: 0,
    prevY: 0,
    dragDistance: 0,
  });

  useEffect(() => {
    const input = globeInputRef.current;
    if (!input) return;

    const getPinchDist = () => {
      const pts = Array.from(dragStateRef.current.pointers.values());
      if (pts.length !== 2) return null;
      return Math.hypot(pts[1]!.x - pts[0]!.x, pts[1]!.y - pts[0]!.y);
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      e.preventDefault();
      try {
        input.setPointerCapture(e.pointerId);
      } catch {}
      const ds = dragStateRef.current;
      ds.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      ds.isDragging = true;
      if (ds.pointers.size === 1) {
        ds.dragDistance = 0;
        ds.prevX = e.clientX;
        ds.prevY = e.clientY;
        ds.prevPinchDist = null;
      } else if (ds.pointers.size === 2) {
        ds.prevPinchDist = getPinchDist();
      }
      input.style.cursor = "grabbing";
    };

    const onPointerMove = (e: PointerEvent) => {
      const ds = dragStateRef.current;
      if (!ds.pointers.has(e.pointerId)) {
        const hit = earthControllerRef?.current?.pickBeaconAt(e.clientX, e.clientY) ?? null;
        earthControllerRef?.current?.setHoveredBeacon(hit);
        input.style.cursor = hit ? "pointer" : "grab";
        return;
      }
      ds.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (ds.pointers.size === 2) {
        const nextDist = getPinchDist();
        if (nextDist !== null && ds.prevPinchDist !== null) {
          const zoomDelta = (ds.prevPinchDist - nextDist) * 0.025;
          earthControllerRef?.current?.adjustZoom(zoomDelta);
          ds.dragDistance += Math.abs(nextDist - ds.prevPinchDist);
        }
        ds.prevPinchDist = nextDist;
        return;
      }
      if (!ds.isDragging) return;
      const dx = e.clientX - ds.prevX;
      const dy = e.clientY - ds.prevY;
      ds.dragDistance += Math.abs(dx) + Math.abs(dy);
      ds.prevX = e.clientX;
      ds.prevY = e.clientY;
      earthControllerRef?.current?.addDeltaRotation(dx, dy);
    };

    const onPointerLeave = () => {
      earthControllerRef?.current?.setHoveredBeacon(null);
    };

    const releasePointer = (e: PointerEvent) => {
      const ds = dragStateRef.current;
      ds.pointers.delete(e.pointerId);
      try {
        if (input.hasPointerCapture?.(e.pointerId)) {
          input.releasePointerCapture(e.pointerId);
        }
      } catch {}
      if (ds.pointers.size < 2) ds.prevPinchDist = null;
      if (ds.pointers.size === 1) {
        const rem = Array.from(ds.pointers.values())[0]!;
        ds.prevX = rem.x;
        ds.prevY = rem.y;
      }
      if (ds.pointers.size === 0) {
        ds.isDragging = false;
        input.style.cursor = "grab";
      }
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      earthControllerRef?.current?.adjustZoom(e.deltaY * 0.008);
    };

    const onClick = (e: MouseEvent) => {
      if (dragStateRef.current.dragDistance > 6) return;
      const hit = earthControllerRef?.current?.pickBeaconAt(e.clientX, e.clientY);
      if (hit) {
        selectCountry(hit);
      }
    };

    input.addEventListener("pointerdown", onPointerDown);
    input.addEventListener("pointermove", onPointerMove);
    input.addEventListener("pointerleave", onPointerLeave);
    input.addEventListener("pointerup", releasePointer);
    input.addEventListener("pointercancel", releasePointer);
    input.addEventListener("wheel", onWheel, { passive: false });
    input.addEventListener("click", onClick);

    return () => {
      input.removeEventListener("pointerdown", onPointerDown);
      input.removeEventListener("pointermove", onPointerMove);
      input.removeEventListener("pointerleave", onPointerLeave);
      input.removeEventListener("pointerup", releasePointer);
      input.removeEventListener("pointercancel", releasePointer);
      input.removeEventListener("wheel", onWheel);
      input.removeEventListener("click", onClick);
    };
  }, [earthControllerRef]);

  const activeCountryData = localizedCountryInfo(activeCountry, locale);
  const hoveredCountryData = hoveredBeacon ? localizedCountryInfo(hoveredBeacon.code, locale) : null;
  const languageCourses = publishedCourses?.filter((course) => course.language === activeCountry) ?? [];
  const primaryCourse = languageCourses[0];
  const copy = locale === "vi" ? {
    login: "Đăng nhập để xem các khóa học đã xuất bản.",
    empty: "Chưa có khóa học được xuất bản cho ngôn ngữ này.",
    error: "Chưa tải được danh sách khóa học.",
    count: "bài học",
  } : locale === "zh" ? {
    login: "登录以查看已发布的课程。",
    empty: "该语言暂无已发布的课程。",
    error: "暂时无法加载课程。",
    count: "课",
  } : {
    login: "Sign in to see published courses.",
    empty: "No published courses are available for this language yet.",
    error: "Courses could not be loaded.",
    count: "lessons",
  };

  return (
    <div
      ref={containerRef}
      className="spatial-world-universe"
      aria-label={locale === "vi" ? "Thế giới ngôn ngữ 3D" : locale === "zh" ? "3D 语言世界" : "3D Language World"}
    >
      <a href="#main-content" className="visually-hidden skip-link">
        {locale === "vi" ? "Bỏ qua đến nội dung chính" : locale === "zh" ? "跳至主要内容" : "Skip to main content"}
      </a>
      <div
        ref={globeInputRef}
        className="spatial-globe-input"
        tabIndex={0}
        role="region"
        aria-label={locale === "vi" ? "Quả địa cầu tương tác 3D" : locale === "zh" ? "3D 交互地球" : "Interactive 3D globe"}
        onKeyDown={(e) => {
          const step = 28;
          if (e.key === "ArrowLeft") {
            e.preventDefault();
            earthControllerRef?.current?.addDeltaRotation(-step, 0);
          } else if (e.key === "ArrowRight") {
            e.preventDefault();
            earthControllerRef?.current?.addDeltaRotation(step, 0);
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            earthControllerRef?.current?.addDeltaRotation(0, -step);
          } else if (e.key === "ArrowDown") {
            e.preventDefault();
            earthControllerRef?.current?.addDeltaRotation(0, step);
          }
        }}
      />
      {hoveredBeacon && hoveredCountryData && (
        <div
          className="earth-beacon-tooltip"
          data-testid="earth-beacon-tooltip"
          role="status"
          style={{
            left: `${hoveredBeacon.x}px`,
            top: `${hoveredBeacon.y}px`,
          }}
        >
          <span className="earth-beacon-tooltip-code">{hoveredCountryData.beaconLabel}</span>
          <span className="earth-beacon-tooltip-name">{hoveredCountryData.name}</span>
        </div>
      )}
      {(() => {
        const langNames: Record<string, string> = {
          en: "English",
          zh: "中文",
          vi: "Tiếng Việt",
        };
        const learningTooltip =
          locale === "vi"
            ? `Ngôn ngữ đang học: ${langNames[activeCountry] ?? activeCountry}`
            : locale === "zh"
              ? `正在学习的课程语言：${langNames[activeCountry] ?? activeCountry}`
              : `Learning language: ${langNames[activeCountry] ?? activeCountry}`;
        const localeTooltip =
          locale === "vi"
            ? `Ngôn ngữ giao diện: ${langNames[locale] ?? locale}`
            : locale === "zh"
              ? `系统界面语言：${langNames[locale] ?? locale}`
              : `Interface language: ${langNames[locale] ?? locale}`;
        const motionLabel =
          locale === "vi"
            ? motionActive
              ? "Tạm dừng chuyển động 3D"
              : "Bật chuyển động 3D"
            : locale === "zh"
              ? motionActive
                ? "暂停 3D 旋转"
                : "开启 3D 旋转"
              : motionActive
                ? "Pause 3D motion"
                : "Play 3D motion";
        const motionTooltip =
          locale === "vi"
            ? motionActive
              ? "Tạm dừng xoay Trái Đất & hạt 3D"
              : "Bật xoay Trái Đất & hạt 3D"
            : locale === "zh"
              ? motionActive
                ? "暂停地球与星辰旋转"
                : "开启地球与星辰旋转"
              : motionActive
                ? "Pause 3D Earth & particle motion"
                : "Play 3D Earth & particle motion";
        const signedInLabel = user
          ? locale === "vi"
            ? `Đã đăng nhập: ${user.name}`
            : locale === "zh"
              ? `已登录：${user.name}`
              : `Signed in: ${user.name}`
          : locale === "vi"
            ? "Cổng thành viên Polyglot"
            : locale === "zh"
              ? "Polyglot 会员入口"
              : "POLYGLOT MEMBER PORTAL";

        return (
          <>
            <UnifiedTopbar
              className="spatial-hud-topbar"
              headerRef={headerRef}
              dataLiquidGlass="pill"
              onClick={(e) => e.stopPropagation()}
              locale={locale}
              activeCourseLanguage={activeCountry}
              streakDays={effectiveStreakDays}
              themeMode={_themeMode}
              onChangeTheme={_changeTheme}
              presentationMode={presentationMode}
              onChangePresentationMode={changePresentationMode}
              preferencesBusy={pendingPreferences > 0}
              user={user}
              signedInLabel={signedInLabel}
              onOpenAuth={openCanonicalAuth}
              onOpenProfile={
                user && onNavigate ? () => onNavigate("settings") : undefined
              }
              learningSelectSlot={
                <select
                  id="spatial-learning-language-select"
                  name="learningLanguage"
                  data-testid="learning-language-select"
                  aria-label={
                    locale === "vi"
                      ? "Chọn ngôn ngữ học"
                      : locale === "zh"
                        ? "选择学习语言"
                        : "Choose learning language"
                  }
                  title={learningTooltip}
                  value={activeCountry}
                  onChange={(e) => selectCountry(e.target.value as LearningCountry)}
                >
                  <option value="en">English</option>
                  <option value="zh">中文</option>
                  <option value="vi">Tiếng Việt</option>
                </select>
              }
              localeSelectSlot={
                <select
                  id="spatial-ui-locale-select"
                  name="uiLocale"
                  aria-label="Ngôn ngữ giao diện"
                  title={localeTooltip}
                  value={locale}
                  disabled={pendingPreferences > 0}
                  onChange={(e) => void changeLocale(e.target.value as Locale)}
                >
                  <option value="vi">Tiếng Việt</option>
                  <option value="en">English</option>
                  <option value="zh">中文</option>
                </select>
              }
            />
            <button
              type="button"
              className={`spatial-motion-btn spatial-stage-motion-btn picker-control header-icon-btn ${motionActive ? "active" : "muted"}`}
              data-testid="spatial-motion-toggle"
              aria-pressed={motionActive}
              onClick={(e) => {
                e.stopPropagation();
                toggle3dMotion();
              }}
              title={motionTooltip}
              aria-label={motionLabel}
            >
              {motionActive ? (
                <Pause size={18} weight="bold" aria-hidden="true" />
              ) : (
                <Play size={18} weight="fill" aria-hidden="true" />
              )}
            </button>
          </>
        );
      })()}

      {(motionPref === "off" || motionPref === "reduced") && (
        <button
          type="button"
          className="spatial-motion-resume-pill"
          data-testid="motion3d-resume-pill"
          title={
            locale === "vi"
              ? "Hệ thống đang giảm hiệu ứng · Bật xoay Trái Đất & hạt"
              : locale === "zh"
                ? "系统开启了减弱动态效果 · 点击开启 3D 旋转"
                : "Reduced motion is on · Play 3D rotation"
          }
          onClick={(e) => {
            e.stopPropagation();
            toggle3dMotion();
          }}
        >
          <Play size={13} weight="fill" aria-hidden="true" />
          <span>
            {locale === "vi"
              ? "Bật xoay 3D"
              : locale === "zh"
                ? "开启 3D"
                : "Play 3D motion"}
          </span>
        </button>
      )}

      {courseCapsuleOpen ? (
        <aside
          className="spatial-course-capsule"
          data-liquid-glass="slab"
          role="region"
          aria-label={
            locale === "vi"
              ? `Khóa học và lộ trình ${activeCountryData.name}`
              : locale === "zh"
                ? `${activeCountryData.name} 课程与学习路径`
                : `${activeCountryData.name} courses and learning path`
          }
          onClick={(e) => e.stopPropagation()}
        >
          <div className="course-capsule-header">
            <div className="capsule-title-group">
              <span className="capsule-flag-pill">
                <MiniCountryFlag country={activeCountry} />
                <span className="capsule-flag-code">{activeCountryData.flagCode}</span>
              </span>
              <div className="capsule-heading-meta">
                <h1 className="capsule-country-title spatial-home-title">{activeCountryData.langName}</h1>
                <span className="capsule-country-sub">{activeCountryData.headline}</span>
              </div>
            </div>
            <button
              type="button"
              className="capsule-collapse-btn"
              onClick={() => setCourseCapsuleOpen(false)}
              title={locale === "vi" ? "Thu gọn bảng bài học" : locale === "zh" ? "收起课程面板" : "Collapse lesson panel"}
              aria-label={locale === "vi" ? "Thu gọn bảng bài học" : locale === "zh" ? "收起课程面板" : "Collapse lesson panel"}
            >
              <ArrowsInSimple size={17} weight="bold" />
            </button>
          </div>

          <main id="main-content" tabIndex={-1} style={{ display: "contents" }}>
            <SpatialLearningDeck
              key={`${user?.id ?? "guest"}:${activeCountry}`}
              userId={user?.id}
              language={activeCountry}
              locale={locale}
              course={primaryCourse}
              go={onNavigate ?? (() => {})}
              onAuth={openCanonicalAuth}
              revision={app?.revision}
            />
          </main>
          <details className="spatial-course-options">
            <summary>
              <GraduationCap size={15} weight="bold" />
              <span>{locale === "vi" ? "Đổi lộ trình & danh sách khóa học" : locale === "zh" ? "切换学习路径与课程列表" : t("courses")}</span>
              <CaretRight size={14} weight="bold" className="course-options-caret" />
            </summary>
            <div className="capsule-levels-list" aria-busy={Boolean(user && !publishedCourses && !catalogError)}>
              <div className="capsule-section-heading">{t("courses")}</div>
              {!user ? (
                <p>{copy.login}</p>
              ) : catalogError ? (
                <div role="alert">
                  <p>{copy.error}</p>
                  <button type="button" onClick={() => setCatalogRevision((revision) => revision + 1)}>
                    {t("retry")}
                  </button>
                </div>
              ) : !publishedCourses ? (
                <p role="status">{t("loading")}</p>
              ) : !languageCourses.length ? (
                <p>{copy.empty}</p>
              ) : null}
              {languageCourses.map((lvl) => (
                <button
                  key={lvl.id}
                  type="button"
                  className="capsule-level-card"
                  onClick={() => {
                    if (!user) {
                      openCanonicalAuth();
                    } else {
                      onNavigate?.(`courses/${lvl.id}`);
                    }
                  }}
                >
                  <div className="level-card-info">
                    <strong>{lvl.title[locale] ?? lvl.title.en}</strong>
                    <p>{lvl.description[locale] ?? lvl.description.en}</p>
                  </div>
                  <div className="level-card-meta">
                    <span className="level-count-pill">
                      {lvl.lessonCount} {copy.count}
                    </span>
                    <CaretRight size={15} weight="bold" />
                  </div>
                </button>
              ))}
            </div>

            <div className="capsule-quick-actions">
              <button
                type="button"
                className="capsule-quick-btn"
                onClick={() => (user ? onNavigate?.("courses") : openCanonicalAuth())}
                title={locale === "vi" ? "Xem tất cả khóa học" : locale === "zh" ? "查看全部课程" : "View all courses"}
              >
                <GraduationCap size={16} weight="bold" />
                <span>{locale === "vi" ? "Tất Cả Khóa Học" : locale === "zh" ? "全部课程" : "All Courses"}</span>
              </button>
            </div>
          </details>
        </aside>
      ) : (
        <main id="main-content" tabIndex={-1} style={{ display: "contents" }}>
          <h1 className="spatial-home-title sr-only">{activeCountryData.langName}</h1>
        </main>
      )}

      <div
        className={`spatial-bottom-inline-row${courseCapsuleOpen ? " is-capsule-open" : ""}`}
        data-testid="spatial-bottom-inline-row"
      >
        <SpatialDock
          page="home"
          go={onNavigate ?? ((route) => { if (route !== "home") openCanonicalAuth(); })}
          user={user}
          onLogout={onLogout}
          onOpenAuth={openCanonicalAuth}
          locale={locale}
          presentationMode={presentationMode}
        />
        <div
          className={`spatial-course-pill-slot${courseCapsuleOpen ? " is-collapsed" : ""}`}
          data-testid="spatial-course-pill-slot"
          aria-hidden={courseCapsuleOpen}
          inert={courseCapsuleOpen}
        >
          <div className="spatial-course-pill-slot-inner">
            <section
              className="spatial-home-entry-card"
              data-testid="spatial-home-entry-card"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                className="spatial-course-toggle-pill"
                data-testid="spatial-course-toggle-pill"
                data-liquid-glass="pill"
                tabIndex={courseCapsuleOpen ? -1 : 0}
                onClick={() => setCourseCapsuleOpen(true)}
                title={locale === "vi" ? `Mở lộ trình học ${activeCountryData.name}` : locale === "zh" ? `打开${activeCountryData.name}课程` : `Open ${activeCountryData.name} course`}
                aria-label={locale === "vi" ? `Mở lộ trình học ${activeCountryData.name}` : locale === "zh" ? `打开${activeCountryData.name}课程` : `Open ${activeCountryData.name} course`}
              >
                <span className="pill-flag">{activeCountryData.beaconLabel}</span>
                <span className="pill-title">{activeCountryData.shortLangName}</span>
                <span className="pill-action">
                  {locale === "vi" ? "Bài học" : locale === "zh" ? "课程" : "Lessons"}
                </span>
                <span className="pill-indicator">
                  <Compass size={14} weight="fill" aria-hidden="true" />
                </span>
              </button>
            </section>
          </div>
        </div>
      </div>

      {user && (
        <StudyAssistant
          scope={{ kind: "product" }}
          explanation={locale}
          locale={locale}
        />
      )}
    </div>
  );
}
