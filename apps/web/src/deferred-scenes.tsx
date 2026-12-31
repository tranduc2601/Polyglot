import React, { Component, Suspense, lazy, useState, type ReactNode } from "react";
import type { Locale } from "../../../packages/contracts/index.js";
import type { SpatialWorldProps } from "./spatial-world.js";
import type { SpatialLanguageHubProps } from "./spatial-language-hub.js";
import { useApp } from "./context.js";
import { coreTranslator } from "./core-i18n.js";
import { detectWebGLSupport } from "./presentation.js";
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
  const label = coreTranslator(props.locale)("loading");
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
  if (typeof window !== "undefined" && !detectWebGLSupport()) {
    return failure;
  }
  return (
    <SceneBoundary fallback={failure}>
      <Suspense fallback={fallback}>
        <World {...props} />
      </Suspense>
    </SceneBoundary>
  );
}

export function CinematicScene(props: React.ComponentProps<typeof Scene>) {
  const [ready] = useState(() => detectWebGLSupport());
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
  const t = coreTranslator(locale);
  return (
    <SceneBoundary fallback={<p role="status">{unavailable[locale]}</p>}>
      <Suspense fallback={<AppLoader variant="route" label={t("loading")} />}>
        <Hub {...props} />
      </Suspense>
    </SceneBoundary>
  );
}
