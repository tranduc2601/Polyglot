import { useEffect, useState } from "react";
import type { Locale } from "../../../packages/contracts/index.js";
import { AppIcon } from "./app-icons.js";

export type ToastTone = "info" | "success" | "warning" | "error";

interface ToastEntry {
  id: number;
  message: string;
  tone: ToastTone;
}

let nextToastId = 1;

export function emitToast(message: string, tone: ToastTone = "info"): void {
  if (typeof window === "undefined" || !message) return;
  window.dispatchEvent(
    new CustomEvent("polyglot:toast", { detail: { message, tone } }),
  );
}

export function ToastViewport({ locale }: { locale: Locale }) {
  const [toasts, setToasts] = useState<ToastEntry[]>([]);
  const [offline, setOffline] = useState<boolean>(() =>
    typeof navigator !== "undefined" ? navigator.onLine === false : false,
  );
  const [swUpdateReady, setSwUpdateReady] = useState(false);

  useEffect(() => {
    const timers = new Map<number, ReturnType<typeof setTimeout>>();
    const onToast = (ev: Event) => {
      const detail = (ev as CustomEvent<{ message?: string; tone?: ToastTone }>).detail;
      if (!detail?.message) return;
      const id = nextToastId++;
      setToasts((prev) => [...prev.slice(-3), { id, message: detail.message!, tone: detail.tone ?? "info" }]);
      timers.set(
        id,
        setTimeout(() => {
          timers.delete(id);
          setToasts((prev) => prev.filter((item) => item.id !== id));
        }, 4500),
      );
    };
    const onOnline = () => {
      setOffline(false);
      emitToast(
        locale === "vi" ? "Đã kết nối lại mạng." : locale === "zh" ? "网络已恢复连接。" : "Back online.",
        "success",
      );
    };
    const onOffline = () => setOffline(true);
    const onSwUpdate = () => setSwUpdateReady(true);

    window.addEventListener("polyglot:toast", onToast);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    window.addEventListener("polyglot.sw-update-available", onSwUpdate);
    window.addEventListener("polyglot:sw-update", onSwUpdate);
    return () => {
      for (const timer of timers.values()) clearTimeout(timer);
      timers.clear();
      window.removeEventListener("polyglot:toast", onToast);
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      window.removeEventListener("polyglot.sw-update-available", onSwUpdate);
      window.removeEventListener("polyglot:sw-update", onSwUpdate);
    };
  }, [locale]);

  if (!offline && !swUpdateReady && toasts.length === 0) return null;

  return (
    <div
      className="toast-viewport"
      data-testid="toast-viewport"
      style={{
        position: "fixed",
        right: "16px",
        bottom: "84px",
        zIndex: "var(--z-toast, 500)",
        display: "grid",
        gap: "8px",
        maxWidth: "min(360px, calc(100vw - 32px))",
      }}
    >
      {offline && (
        <div role="status" className="alert" data-testid="offline-status-banner">
          <span>
            {locale === "vi"
              ? "Đang ngoại tuyến — Một số dữ liệu có thể dùng bản lưu cục bộ."
              : locale === "zh"
                ? "当前处于离线状态 — 将尽量使用本地缓存数据。"
                : "Offline mode — Some actions require reconnection."}
          </span>
        </div>
      )}
      {swUpdateReady && (
        <div role="status" className="card" data-testid="sw-update-banner" style={{ padding: "10px 14px", display: "flex", alignItems: "center", gap: "10px", justifyContent: "space-between" }}>
          <span style={{ fontSize: "0.86rem" }}>
            {locale === "vi" ? "Có phiên bản mới sẵn sàng." : locale === "zh" ? "发现新版本，建议刷新应用。" : "A new app version is ready."}
          </span>
          <button type="button" className="primary" onClick={() => window.location.reload()}>
            {locale === "vi" ? "Tải lại" : locale === "zh" ? "刷新" : "Reload"}
          </button>
        </div>
      )}
      <div aria-live="polite" style={{ display: "grid", gap: "8px" }}>
        {toasts.map((item) => (
          <div
            key={item.id}
            className="toast-item card"
            data-tone={item.tone}
            style={{
              padding: "10px 12px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "10px",
              boxShadow: "var(--shadow-md)",
            }}
          >
            <span style={{ fontSize: "0.88rem" }}>{item.message}</span>
            <button
              type="button"
              onClick={() => setToasts((prev) => prev.filter((t) => t.id !== item.id))}
              aria-label={locale === "vi" ? "Đóng thông báo" : locale === "zh" ? "关闭通知" : "Dismiss"}
              style={{ minWidth: 32, minHeight: 32, padding: "4px" }}
            >
              <AppIcon name="close" size={14} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
