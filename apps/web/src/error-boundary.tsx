import { Component, type ErrorInfo, type ReactNode } from "react";
import type { Locale } from "../../../packages/contracts/index.js";

export interface AppErrorBoundaryProps {
  children: ReactNode;
  locale?: Locale;
  resetKey?: string | number | null;
  fallback?: ReactNode;
  inline?: boolean;
  label?: string;
}

interface AppErrorBoundaryState {
  error: Error | null;
}

const CHUNK_ERROR_RE =
  /(?:Failed to fetch dynamically imported module|Unable to preload CSS|Loading (?:CSS )?chunk|ChunkLoadError|importing a module script failed)/i;

export function isChunkLoadError(error: unknown): boolean {
  if (!error) return false;
  const name =
    typeof error === "object" && "name" in error
      ? String((error as { name?: unknown }).name ?? "")
      : "";
  const message =
    typeof error === "object" && "message" in error
      ? String((error as { message?: unknown }).message ?? "")
      : String(error);
  return CHUNK_ERROR_RE.test(`${name} ${message}`);
}

function errorBoundaryCopy(locale: Locale = "en") {
  if (locale === "vi") {
    return {
      title: "Đã xảy ra sự cố hiển thị",
      hint: "Thành phần này gặp lỗi ngoài ý muốn. Bạn có thể thử tải lại phần này mà không mất tiến độ.",
      retry: "Thử lại",
      reload: "Tải lại trang",
    };
  }
  if (locale === "zh") {
    return {
      title: "界面渲染出现异常",
      hint: "该模块遇到意外错误。您可以重试加载此区域，当前学习进度不会丢失。",
      retry: "重试",
      reload: "刷新页面",
    };
  }
  return {
    title: "Something went wrong",
    hint: "This section hit an unexpected error. You can retry loading it without losing your session.",
    retry: "Try again",
    reload: "Reload page",
  };
}

/**
 * Isolates rendering or lazy-chunk failures so one broken widget or route
 * never crashes the whole Polyglot shell.
 */
export class AppErrorBoundary extends Component<
  AppErrorBoundaryProps,
  AppErrorBoundaryState
> {
  state: AppErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): AppErrorBoundaryState {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("[polyglot:error-boundary]", this.props.label ?? "boundary", error, info.componentStack);
    if (typeof window !== "undefined" && typeof CustomEvent !== "undefined") {
      try {
        window.dispatchEvent(
          new CustomEvent("polyglot:client-error-boundary", {
            detail: {
              message: error?.message || "Component boundary error",
              label: this.props.label ?? "boundary",
            },
          }),
        );
      } catch {}
    }
  }

  componentDidUpdate(prevProps: AppErrorBoundaryProps) {
    if (this.state.error && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ error: null });
    }
  }

  private handleReset = () => {
    this.setState({ error: null });
  };

  private handleReload = () => {
    if (typeof window !== "undefined") {
      window.location.reload();
    }
  };

  render() {
    if (!this.state.error) return this.props.children;
    if (this.props.fallback !== undefined) return this.props.fallback;
    const copy = errorBoundaryCopy(this.props.locale);
    const chunkFailure = isChunkLoadError(this.state.error);
    return (
      <section
        className={this.props.inline ? "card error-boundary-inline" : "card error-boundary-panel"}
        role="alert"
        data-error-boundary={this.props.label ?? "section"}
        style={{
          padding: this.props.inline ? "12px 14px" : "20px",
          display: "grid",
          gap: "10px",
          borderRadius: "var(--radius, 16px)",
          border: "1px solid var(--border)",
          background: "var(--surface)",
        }}
      >
        <strong style={{ fontSize: this.props.inline ? "0.95rem" : "1.05rem" }}>
          {copy.title}
        </strong>
        <p className="muted" style={{ margin: 0 }}>
          {copy.hint}
        </p>
        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
          <button type="button" className="btn btn-secondary" onClick={this.handleReset}>
            {copy.retry}
          </button>
          {chunkFailure && (
            <button type="button" className="btn btn-primary" onClick={this.handleReload}>
              {copy.reload}
            </button>
          )}
        </div>
      </section>
    );
  }
}
