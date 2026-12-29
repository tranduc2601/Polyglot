import React, { Component, Suspense, lazy, useEffect, useState, type ReactNode } from "react";
import type { Locale } from "../../../packages/contracts/index.js";
import type { SpatialWorldProps } from "./spatial-world.js";
import type { SpatialLanguageHubProps } from "./spatial-language-hub.js";
import { useApp } from "./context.js";
import { translator } from "./i18n.js";
import { AppLoader } from "./ui.js";

const Scene = lazy(() =>
  import("./cinematic-scene.js").then((module) => ({
    default: module.CinematicScene,
  })),
);
const World = lazy(() =>
  import("./spatial-world.js").then((module) => ({
    default: module.SpatialWorld,
  })),
);
const Hub = lazy(() =>
  import("./spatial-language-hub.js").then((module) => ({
    default: module.SpatialLanguageHub,
  })),
);

class SceneBoundary extends Component<
  { children: ReactNode; fallback?: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed
      ? (this.props.fallback ?? null)
      : this.props.children;
  }
}

const unavailable = {
  vi: "Không thể tải cảnh 3D. Hãy đóng và thử tải lại trang.",
  en: "Unable to load 3D. Close this view and reload the page.",
  zh: "无法加载3D。请关闭此视图并刷新页面。",
} satisfies Record<Locale, string>;

const recovery = {
  vi: "Chuyển sang giao diện cơ bản",
  en: "Switch to Basic",
  zh: "切换到基础界面",
} satisfies Record<Locale, string>;

export function SpatialWorld(props: SpatialWorldProps) {
  const label = translator(props.locale)("loading");
  const fallback = (
    <AppLoader variant="fullscreen" label={label}>
      <button
        type="button"
        onClick={() => void props.changePresentationMode("basic")}
      >
        {recovery[props.locale]}
      </button>
    </AppLoader>
  );
  const failure = (
    <div className="boot">
      <button
        type="button"
        onClick={() => void props.changePresentationMode("basic")}
      >
        {recovery[props.locale]}
      </button>
    </div>
  );
  return (
    <SceneBoundary fallback={failure}>
      <Suspense fallback={fallback}>
        <World {...props} />
      </Suspense>
    </SceneBoundary>
  );
}

export function CinematicScene(props: React.ComponentProps<typeof Scene>) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let cancelled = false;
    let raf1: number | null = null;
    let raf2: number | null = null;
    let timerId: number | null = null;
    raf1 = window.requestAnimationFrame(() => {
      raf1 = null;
      raf2 = window.requestAnimationFrame(() => {
        raf2 = null;
        const isNarrow = Math.min(window.innerWidth, window.innerHeight) <= 820;
        const isHero = props.variant === "auth" || props.variant === "spatial-home";
        const delayMs = isNarrow ? (isHero ? 1250 : 1550) : 160;
        timerId = window.setTimeout(() => {
          timerId = null;
          if (!cancelled) setReady(true);
        }, delayMs);
      });
    });
    return () => {
      cancelled = true;
      if (raf1 !== null) window.cancelAnimationFrame(raf1);
      if (raf2 !== null) window.cancelAnimationFrame(raf2);
      if (timerId !== null) window.clearTimeout(timerId);
    };
  }, []);
  if (!ready) return null;
  return (
    <SceneBoundary>
      <Suspense fallback={null}>
        <Scene {...props} />
      </Suspense>
    </SceneBoundary>
  );
}

export function SpatialLanguageHub(props: SpatialLanguageHubProps) {
  const { locale } = useApp();
  const t = translator(locale);
  return (
    <SceneBoundary fallback={<p role="status">{unavailable[locale]}</p>}>
      <Suspense fallback={<AppLoader variant="route" label={t("loading")} />}>
        <Hub {...props} />
      </Suspense>
    </SceneBoundary>
  );
}
