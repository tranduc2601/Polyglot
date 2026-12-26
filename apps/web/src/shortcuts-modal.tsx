import { useEffect, useState } from "react";
import { KeyboardIcon as Keyboard } from "@phosphor-icons/react/dist/icons/Keyboard";
import { XIcon as X } from "@phosphor-icons/react/dist/icons/X";
import type { Locale } from "../../../packages/contracts/index.js";
import { AccessibleModal } from "./accessible-modal.js";

const SHORTCUTS_COPY: Record<
  Locale,
  {
    title: string;
    close: string;
    groups: Array<{ heading: string; items: Array<[string, string]> }>;
  }
> = {
  vi: {
    title: "Phím tắt bàn phím",
    close: "Đóng",
    groups: [
      {
        heading: "Điều hướng & Hệ thống",
        items: [
          ["Ctrl / Cmd + K", "Mở bảng tra cứu & nhảy trang nhanh"],
          ["Alt + F", "Bật / tắt Chế độ Tập trung"],
          ["?", "Mở bảng phím tắt này"],
          ["Esc", "Đóng hộp thoại hoặc ngăn kéo đang mở"],
        ],
      },
      {
        heading: "Thẻ nhớ SRS",
        items: [
          ["Space / Enter", "Lật mặt trước / sau thẻ nhớ"],
          ["1 / 2 / 3 / 4", "Đánh giá: Lại / Khó / Nhớ tốt / Rất dễ"],
          ["A", "Phát âm thanh từ vựng"],
          ["Z", "Hoàn tác lượt đánh giá gần nhất"],
        ],
      },
      {
        heading: "Mini-Quiz & Đấu trường",
        items: [
          ["1 – 4", "Chọn nhanh đáp án trắc nghiệm"],
          ["Enter", "Bắt đầu / Chơi lại / Sang câu tiếp theo"],
          ["R", "Nghe lại phát âm trong Đấu trường"],
        ],
      },
    ],
  },
  en: {
    title: "Keyboard Shortcuts",
    close: "Close",
    groups: [
      {
        heading: "Navigation & Workspace",
        items: [
          ["Ctrl / Cmd + K", "Open quick lookup & command palette"],
          ["Alt + F", "Toggle Focus Mode"],
          ["?", "Open this shortcuts cheat sheet"],
          ["Esc", "Close active modal or drawer"],
        ],
      },
      {
        heading: "SRS Flashcards",
        items: [
          ["Space / Enter", "Flip flashcard"],
          ["1 / 2 / 3 / 4", "Rate card: Again / Hard / Good / Easy"],
          ["A", "Play vocabulary audio"],
          ["Z", "Undo last review"],
        ],
      },
      {
        heading: "Mini-Quiz & Arena",
        items: [
          ["1 – 4", "Select multiple-choice option"],
          ["Enter", "Start / Rematch / Next question"],
          ["R", "Replay word audio in Arena"],
        ],
      },
    ],
  },
  zh: {
    title: "快捷键指南",
    close: "关闭",
    groups: [
      {
        heading: "导航与全局控制",
        items: [
          ["Ctrl / Cmd + K", "打开快速查词与命令面板"],
          ["Alt + F", "切换专注模式"],
          ["?", "打开本快捷键速查表"],
          ["Esc", "关闭当前弹窗或抽屉"],
        ],
      },
      {
        heading: "SRS 记忆闪卡",
        items: [
          ["Space / Enter", "翻转记忆卡片"],
          ["1 / 2 / 3 / 4", "评分：重来 / 困难 / 记得 / 轻松"],
          ["A", "朗读当前词汇音频"],
          ["Z", "撤销上一次评分"],
        ],
      },
      {
        heading: "小测与词汇竞技场",
        items: [
          ["1 – 4", "快速选择对应选项"],
          ["Enter", "开始 / 重赛 / 下一题"],
          ["R", "在竞技场中重听发音"],
        ],
      },
    ],
  },
};

export function KeyboardShortcutsModal({
  locale,
  examMode = false,
}: {
  locale: Locale;
  examMode?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const c = SHORTCUTS_COPY[locale] ?? SHORTCUTS_COPY.en;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (examMode || e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (target && (["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName) || target.isContentEditable)) return;
      if (e.key === "?") {
        e.preventDefault();
        setOpen((prev) => !prev);
      }
    };
    const onOpenEvent = () => {
      if (!examMode) setOpen(true);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("polyglot:open-shortcuts", onOpenEvent);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("polyglot:open-shortcuts", onOpenEvent);
    };
  }, [examMode]);

  return (
    <AccessibleModal open={open} label={c.title} onClose={() => setOpen(false)}>
      <div
        className="card"
        data-testid="shortcuts-modal"
        style={{ padding: "20px", maxWidth: "560px", width: "min(560px, calc(100vw - 32px))", display: "grid", gap: "14px" }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px" }}>
          <h2 style={{ margin: 0, display: "inline-flex", alignItems: "center", gap: "8px", fontSize: "1.1rem" }}>
            <Keyboard size={20} weight="duotone" aria-hidden="true" />
            <span>{c.title}</span>
          </h2>
          <button type="button" onClick={() => setOpen(false)} aria-label={c.close} title={c.close}>
            <X size={16} weight="bold" aria-hidden="true" />
          </button>
        </div>
        <div style={{ display: "grid", gap: "12px" }}>
          {c.groups.map((g) => (
            <section key={g.heading} style={{ display: "grid", gap: "6px" }}>
              <h3 style={{ margin: 0, fontSize: "0.86rem", color: "var(--muted)", textTransform: "uppercase" }}>
                {g.heading}
              </h3>
              {g.items.map(([keys, desc]) => (
                <div
                  key={keys}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: "12px",
                    padding: "6px 10px",
                    borderRadius: "8px",
                    background: "var(--surface)",
                    border: "1px solid var(--border)",
                  }}
                >
                  <span style={{ fontSize: "0.9rem" }}>{desc}</span>
                  <kbd style={{ fontSize: "0.8rem", fontWeight: 700, padding: "2px 8px", borderRadius: "6px", border: "1px solid var(--border)" }}>
                    {keys}
                  </kbd>
                </div>
              ))}
            </section>
          ))}
        </div>
      </div>
    </AccessibleModal>
  );
}
