import type { Locale } from "../../../packages/contracts/index.js";
import type { LoadingPhase } from "./loading-progress.js";

export interface BootLoadingOverlayProps {
  variant?: "fullscreen" | "stage";
  progress: number;
  phase?: LoadingPhase;
  locale?: Locale;
  fastRepeat?: boolean;
  closing?: boolean;
}

const PHASE_LABELS: Record<Locale, Record<LoadingPhase, string>> = {
  vi: {
    session: "Đồng bộ phiên",
    hydrate: "Khởi tạo không gian",
    assets: "Tải tài nguyên 3D",
    shaders: "Biên dịch shader GPU",
    ready: "Sẵn sàng",
  },
  en: {
    session: "Syncing session",
    hydrate: "Preparing workspace",
    assets: "Loading 3D assets",
    shaders: "Warming GPU shaders",
    ready: "Ready",
  },
  zh: {
    session: "同步会话",
    hydrate: "初始化工作区",
    assets: "加载 3D 资源",
    shaders: "预编译 GPU 着色器",
    ready: "准备就绪",
  },
};

export function BootLoadingOverlay({
  variant = "fullscreen",
  progress,
  phase = "session",
  locale = "vi",
  fastRepeat = false,
  closing = false,
}: BootLoadingOverlayProps) {
  const pct = Math.max(0, Math.min(100, Math.round(progress)));
  const phaseLabel = PHASE_LABELS[locale]?.[phase] ?? PHASE_LABELS.en[phase];

  return (
    <div
      className={`polyglot-boot-overlay is-${variant}${fastRepeat ? " is-repeat" : ""}${closing ? " is-closing" : ""}`}
      role="status"
      aria-live="polite"
      aria-busy={pct < 100}
      data-testid={variant === "fullscreen" ? "boot-loading-overlay" : "stage-loading-overlay"}
      data-phase={phase}
      data-closing={closing ? "true" : undefined}
    >
      <div className="polyglot-boot-card">
        <div className="polyglot-boot-emblem" aria-hidden="true">
          <svg
            width="44"
            height="44"
            viewBox="0 0 44 44"
            fill="none"
            className="polyglot-boot-sigil"
            aria-hidden="true"
          >
            <circle
              cx="22"
              cy="22"
              r="18"
              stroke="currentColor"
              strokeOpacity="0.22"
              strokeWidth="1.5"
            />
            <circle
              cx="22"
              cy="22"
              r="18"
              stroke="var(--accent, #e11d48)"
              strokeWidth="2"
              strokeDasharray="34 79"
              strokeLinecap="round"
            />
            <path
              d="M22 11L25.2 18.8L33 22L25.2 25.2L22 33L18.8 25.2L11 22L18.8 18.8L22 11Z"
              fill="currentColor"
              fillOpacity="0.9"
            />
          </svg>
        </div>

        <div className="polyglot-boot-meta">
          <span className="polyglot-boot-brand">POLYGLOT</span>
          <span className="polyglot-boot-pct" data-testid="boot-loading-pct">
            {pct}%
          </span>
        </div>

        <progress
          className="polyglot-boot-progress"
          value={pct}
          max={100}
          aria-label={phaseLabel}
        />

        <span className="polyglot-boot-phase">{phaseLabel}</span>
      </div>
    </div>
  );
}
