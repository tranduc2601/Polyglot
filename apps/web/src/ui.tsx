import {
  useContext,
  useEffect,
  useId,
  useState,
  type ComponentProps,
  type ReactNode,
} from "react";
import { AppContext, useApp } from "./context.js";
import type { Locale } from "../../../packages/contracts/index.js";
import { ApiError, type DisplayError } from "./api.js";
import { CoreIcon } from "./core-icons.js";

type ErrorMessageFn = (code: string, locale: Locale) => string;
let cachedErrorMessage: ErrorMessageFn | null = null;
let errorMessagePromise: Promise<ErrorMessageFn> | null = null;
function loadErrorMessage(): Promise<ErrorMessageFn> {
  if (cachedErrorMessage) return Promise.resolve(cachedErrorMessage);
  if (!errorMessagePromise) {
    errorMessagePromise = import("../../../packages/contracts/errors.js").then((m) => {
      cachedErrorMessage = m.errorMessage;
      return m.errorMessage;
    });
  }
  return errorMessagePromise;
}
export function ValidatedForm({
  onSubmit,
  children,
  ...props
}: ComponentProps<"form">) {
  const [error, setError] = useState<DisplayError>("");
  const errorId = useId();
  return (
    <form
      {...props}
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        for (const field of Array.from(event.currentTarget.elements)) {
          if (
            !(
              field instanceof HTMLInputElement ||
              field instanceof HTMLTextAreaElement ||
              field instanceof HTMLSelectElement
            ) ||
            field.disabled
          )
            continue;
          field.removeAttribute("aria-invalid");
          const minimum = "minLength" in field ? field.minLength : -1;
          const maximum = "maxLength" in field ? field.maxLength : -1;
          const code =
            field.required && !field.value.trim()
              ? "REQUIRED_FIELD"
              : minimum > 0 && field.value.length < minimum
                ? "INPUT_TOO_SHORT"
                : maximum > 0 && field.value.length > maximum
                  ? "INPUT_TOO_LONG"
                  : !field.validity.valid
                    ? "INVALID_INPUT"
                    : null;
          if (code) {
            field.setAttribute("aria-invalid", "true");
            field.setAttribute("aria-describedby", errorId);
            setError(new ApiError(400, code, code));
            field.focus();
            return;
          }
        }
        setError("");
        onSubmit?.(event);
      }}
    >
      {children}
      <div id={errorId} aria-live="polite">
        <Alert onDismiss={error ? () => setError("") : undefined}>{error}</Alert>
      </div>
    </form>
  );
}
export function Alert({
  children,
  locale,
  onDismiss,
}: {
  children: ReactNode | Error;
  locale?: Locale;
  onDismiss?: () => void;
}) {
  const context = useContext(AppContext);
  const [, setErrorDictReady] = useState(Boolean(cachedErrorMessage));
  const isErrorObj = children instanceof Error;
  useEffect(() => {
    if (!isErrorObj || cachedErrorMessage) return;
    let active = true;
    void loadErrorMessage().then(() => {
      if (active) setErrorDictReady(true);
    });
    return () => {
      active = false;
    };
  }, [isErrorObj]);
  const resolvedLocale = locale ?? context?.locale ?? "en";
  const content = isErrorObj
    ? cachedErrorMessage
      ? cachedErrorMessage(
          (children as ApiError).code ?? "INTERNAL_ERROR",
          resolvedLocale,
        )
      : children.message
    : children;
  return children ? (
    <div role="alert" className="alert" style={onDismiss ? { display: "flex", alignItems: "center", justifyContent: "space-between", gap: "10px" } : undefined}>
      <span style={{ display: "inline-flex", alignItems: "center", gap: "8px" }}>
        <CoreIcon name="warning" tone="rose" size={16} />
        <span>{content}</span>
      </span>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss alert"
          style={{ minWidth: 32, minHeight: 32, padding: "4px", borderRadius: "9999px" }}
        >
          <CoreIcon name="close" size={14} />
        </button>
      )}
    </div>
  ) : null;
}
export function PageHeader({
  eyebrow: _eyebrow,
  title,
  description,
  children,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  children?: ReactNode;
}) {
  return (
    <header className="page-heading">
      <div>
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {children}
    </header>
  );
}
export function LoadState({
  loading,
  error,
  onRetry,
}: {
  loading: boolean;
  error: DisplayError;
  onRetry?: () => void;
}) {
  const { t } = useApp();
  return loading ? (
    <div role="status" className="load-state-skeleton">
      <span className="visually-hidden">{t("loading")}</span>
      <span className="skeleton-line is-wide" aria-hidden="true" />
      <span className="skeleton-line is-short" aria-hidden="true" />
    </div>
  ) : error ? (
    <div style={{ display: "grid", gap: "8px" }}>
      <Alert>{error}</Alert>
      {onRetry && (
        <div>
          <button type="button" onClick={onRetry} data-testid="load-state-retry-btn">
            {t("retry")}
          </button>
        </div>
      )}
    </div>
  ) : null;
}
export function Empty({ children }: { children: ReactNode }) {
  return (
    <div className="empty" style={{ display: "inline-flex", alignItems: "center", gap: "8px" }}>
      <span aria-hidden="true" style={{ display: "inline-flex" }}>
        <CoreIcon name="sparkles" size={18} />
      </span>
      <span>{children}</span>
    </div>
  );
}
export function AppLoader({
  variant = "route",
  label,
  children,
}: {
  variant?: "fullscreen" | "route" | "inline";
  label: string;
  children?: ReactNode;
}) {
  return (
    <div
      className={`boot app-loader is-${variant}`}
      role="status"
      aria-busy="true"
      data-testid="app-loader"
    >
      <div className="app-loader-orb">
        <progress className="loading-spinner" aria-label={label} />
        <span className="app-loader-label">{label}</span>
      </div>
      {variant === "route" && (
        <div className="app-loader-skeleton-grid" aria-hidden="true">
          <span className="app-loader-skeleton-card is-tall" />
          <span className="app-loader-skeleton-card" />
        </div>
      )}
      {children}
    </div>
  );
}
export function Badge({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={className ? `badge ${className}` : 'badge'}>{children}</span>;
}
