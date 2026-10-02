import type { ReactNode } from "react";
import { useApp } from "./context.js";
export function Alert({ children }: { children: ReactNode }) {
  return children ? (
    <div role="alert" className="alert">
      {children}
    </div>
  ) : null;
}
export function PageHeader({
  eyebrow,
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
        <span className="eyebrow">{eyebrow ?? "POLYGLOT / STUDY SPACE"}</span>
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
}: {
  loading: boolean;
  error: string;
}) {
  const { t } = useApp();
  return loading ? (
    <p role="status">{t("loading")}</p>
  ) : error ? (
    <Alert>{error}</Alert>
  ) : null;
}
export function Empty({ children }: { children: ReactNode }) {
  return <div className="empty">{children}</div>;
}
export function Badge({ children }: { children: ReactNode }) {
  return <span className="badge">{children}</span>;
}
