import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import type { Locale } from "../../../packages/contracts/index.js";
import {
  extractLookupSelection,
  searchGlobalLookup,
  type EnglishMorphNote,
  type GlobalCommandItem,
  type HanziQuickHit,
} from "../../../packages/contracts/global-lookup.js";
import {
  createMinedCard,
  upsertMinedCard,
} from "../../../packages/contracts/sentence-mining.js";
import { useHanziDictionary } from "./use-hanzi-dictionary.js";
import { lookupHanziOrWord } from "./sino-vietnamese-dictionary.js";
import { readMinedCards, saveMinedCards } from "./click-to-mine.js";
import { playDialogueSpeech } from "./dialogue-speech.js";
import { attachNativeDialogLightDismiss } from "./dialog-light-dismiss.js";
import { AppIcon } from "./app-icons.js";

function paletteCopy(locale: Locale) {
  if (locale === "zh") {
    return {
      title: "快捷导航与词源速查 (Ctrl+K)",
      placeholder: "输入页面名、英语词缀 (unbelievable) 或汉字 / 汉越音…",
      close: "关闭",
      listen: "朗读",
      save: "+ 收藏到生词卡",
      saved: "已加入本地 SRS 队列",
      lookupPill: "速查",
      noResults: "未找到匹配结果，请尝试页面关键词、汉字或英文单词。",
      commandsHeading: "页面跳转",
      lexiconHeading: "汉字与词形解析",
    };
  }
  if (locale === "en") {
    return {
      title: "Command Palette & Quick Lexicon (Ctrl+K)",
      placeholder: "Type route name, English morphology (unbelievable), Hanzi or Sino-Viet…",
      close: "Close",
      listen: "Listen",
      save: "+ Save to SRS Queue",
      saved: "Saved to local SRS queue.",
      lookupPill: "Lookup",
      noResults: "No matches yet — try a route, Hanzi character, or English word.",
      commandsHeading: "Navigation",
      lexiconHeading: "Hanzi & Morphology",
    };
  }
  return {
    title: "Tra cứu nhanh & Điều hướng (Ctrl+K)",
    placeholder: "Nhập tên trang, từ tiếng Anh (unbelievable), chữ Hán hoặc âm Hán-Việt…",
    close: "Đóng",
    listen: "Nghe phát âm",
    save: "+ Lưu vào thẻ SRS",
    saved: "Đã lưu vào hàng đợi ôn tập SRS.",
    lookupPill: "Tra nhanh",
    noResults: "Không tìm thấy kết quả — thử nhập tên trang, chữ Hán hoặc từ tiếng Anh.",
    commandsHeading: "Điều hướng nhanh",
    lexiconHeading: "Chiết tự Hán-Việt & Hình vị Anh",
  };
}

export interface GlobalLookupPaletteProps {
  locale: Locale;
  examMode: boolean;
  userId: string;
  onNavigate: (route: string) => void;
}

export function GlobalLookupPalette({
  locale,
  examMode,
  userId,
  onNavigate,
}: GlobalLookupPaletteProps) {
  const c = paletteCopy(locale);
  const titleId = useId();
  const lookupInputId = useId();
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIdx, setActiveIdx] = useState(0);
  const [savedNotice, setSavedNotice] = useState("");
  const [selectionPill, setSelectionPill] = useState<{
    text: string;
    left: number;
    top: number;
  } | null>(null);

  const dictState = useHanziDictionary(open);

  const openWithQuery = (initial = "") => {
    if (examMode) return;
    setQuery(initial);
    setSavedNotice("");
    setSelectionPill(null);
    setOpen(true);
    const dlg = dialogRef.current;
    if (dlg && !dlg.open) {
      dlg.setAttribute("closedby", "any");
      dlg.showModal();
    }
    requestAnimationFrame(() => inputRef.current?.focus());
  };

  const closePalette = () => {
    const dlg = dialogRef.current;
    if (dlg?.open) dlg.close();
    setOpen(false);
  };

  const openWithQueryRef = useRef(openWithQuery);
  openWithQueryRef.current = openWithQuery;
  const closePaletteRef = useRef(closePalette);
  closePaletteRef.current = closePalette;

  // Strict examMode suppression
  useEffect(() => {
    if (!examMode) return;
    setSelectionPill(null);
    if (dialogRef.current?.open) {
      dialogRef.current.close();
    }
    setOpen(false);
  }, [examMode]);

  // Global Ctrl+K / Cmd+K and custom header button trigger
  useEffect(() => {
    if (typeof window === "undefined") return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (examMode) return;
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        if (dialogRef.current?.open) {
          closePaletteRef.current();
        } else {
          openWithQueryRef.current("");
        }
      }
    };
    const onCustomOpen = (event: Event) => {
      if (examMode) return;
      const custom = event as CustomEvent<{ query?: string }>;
      openWithQueryRef.current(custom.detail?.query ?? "");
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("polyglot:open-lookup-palette", onCustomOpen);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("polyglot:open-lookup-palette", onCustomOpen);
    };
  }, [examMode]);

const STUDY_LOOKUP_CONTAINER_SELECTOR =
  '[data-lookup-scope="study"], .lesson-surface, .lesson-reader, .lesson-bento-grid, .grammar-spotlight-card, .grammar-detail-view, .vault-reader-body, .vault-detail-drawer, .safe-markdown-viewport, .user-docs-reader, [data-testid="click-to-mine-text"]';

const EXCLUDED_LOOKUP_CHROME_SELECTOR =
  "input, textarea, select, button, a, nav, header, footer, [contenteditable='true'], dialog, .settings-page-shell, .private-history-container, .practice-layout, .admin-workspace, .rankings-page-shell";

  useEffect(() => {
    if (typeof document === "undefined" || examMode) return;
    const updatePill = () => {
      if (examMode || open) {
        setSelectionPill(null);
        return;
      }
      const sel = document.getSelection();
      if (!sel || sel.rangeCount === 0 || sel.isCollapsed) {
        setSelectionPill(null);
        return;
      }
      const anchorNode = sel.anchorNode;
      const anchorEl =
        anchorNode instanceof HTMLElement ? anchorNode : anchorNode?.parentElement;
      if (
        !anchorEl ||
        anchorEl.closest(EXCLUDED_LOOKUP_CHROME_SELECTOR) ||
        !anchorEl.closest(STUDY_LOOKUP_CONTAINER_SELECTOR)
      ) {
        setSelectionPill(null);
        return;
      }
      const cleaned = extractLookupSelection(sel.toString());
      if (!cleaned) {
        setSelectionPill(null);
        return;
      }
      const rect = sel.getRangeAt(0).getBoundingClientRect();
      if (!rect.width && !rect.height) {
        setSelectionPill(null);
        return;
      }
      const left = Math.max(12, Math.min(window.innerWidth - 170, rect.left));
      const top = Math.max(12, Math.min(window.innerHeight - 48, rect.top - 42));
      setSelectionPill({ text: cleaned, left, top });
    };

    const onMouseUp = () => setTimeout(updatePill, 20);
    document.addEventListener("mouseup", onMouseUp);
    document.addEventListener("keyup", onMouseUp);
    return () => {
      document.removeEventListener("mouseup", onMouseUp);
      document.removeEventListener("keyup", onMouseUp);
    };
  }, [examMode, open]);

  // Safari fallback for `<dialog closedby="any">` light-dismiss (pointerdown + pointerup outside rect)
  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    return attachNativeDialogLightDismiss(dlg);
  }, []);

  const inspectedWord = useMemo(() => {
    const q = query.trim();
    if (!q || !/\p{Script=Han}/u.test(q)) return null;
    return lookupHanziOrWord(q);
  }, [query, dictState.status]);

  const extraHanzi = useMemo<HanziQuickHit[]>(() => {
    if (!inspectedWord) return [];
    return [
      {
        kind: "hanzi",
        char: inspectedWord.term,
        traditional: inspectedWord.traditional,
        pinyin: inspectedWord.pinyin,
        sinoVietnamese: inspectedWord.sinoVietnamese,
        meaning: inspectedWord.meaning[locale] || inspectedWord.meaning.vi || inspectedWord.meaning.en,
        radical: inspectedWord.chars[0]?.radical,
        compounds: [],
      },
    ];
  }, [inspectedWord, locale]);

  const hits = useMemo(
    () => searchGlobalLookup({ query, locale, extraHanzi }),
    [query, locale, extraHanzi],
  );

  const commandHits = hits.filter((h): h is GlobalCommandItem => h.kind === "command");
  const lexiconHits = hits.filter((h): h is HanziQuickHit | EnglishMorphNote => h.kind !== "command");
  const clampedActiveIdx = commandHits.length > 0 ? Math.min(activeIdx, commandHits.length - 1) : 0;

  const handleSaveTerm = (term: string, sentence: string, language: "en" | "zh" | "vi", meaning?: string) => {
    const queue = readMinedCards(userId);
    const card = createMinedCard({
      term,
      sentence: sentence || term,
      language,
      sourceTitle: "Ctrl+K Quick Lookup",
      meaningVi: locale === "vi" ? meaning : undefined,
      meaningEn: locale === "en" ? meaning : undefined,
    });
    saveMinedCards(userId, upsertMinedCard(queue, card));
    setSavedNotice(`${c.saved} (${term})`);
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("polyglot:mined-cards-changed"));
    }
  };

  return (
    <>
      {selectionPill && !examMode && (
        <button
          type="button"
          data-testid="selection-lookup-pill"
          onClick={() => openWithQuery(selectionPill.text)}
          style={{
            position: "fixed",
            left: `${selectionPill.left}px`,
            top: `${selectionPill.top}px`,
            zIndex: 8500,
            minHeight: 34,
            padding: "6px 12px",
            borderRadius: "999px",
            border: "1px solid var(--border)",
            background: "var(--surface)",
            color: "var(--ink)",
            boxShadow: "0 8px 24px rgba(15, 23, 42, 0.28)",
            display: "inline-flex",
            alignItems: "center",
            gap: "6px",
            fontWeight: 600,
            fontSize: "0.82rem",
            cursor: "pointer",
          }}
        >
          <AppIcon name="search" tone="sapphire" size={14} />
          <span>{c.lookupPill}: {selectionPill.text.slice(0, 18)}</span>
        </button>
      )}

      <dialog
        ref={dialogRef}
        className="global-lookup-dialog"
        {...({ closedby: "any" } as Record<string, unknown>)}
        aria-labelledby={titleId}
        data-testid="global-lookup-dialog"
        onClose={(e) => {
          e.currentTarget.returnValue = "";
          setOpen(false);
        }}
        style={{
          width: "min(680px, calc(100vw - 24px))",
          maxHeight: "82vh",
          margin: "auto",
          padding: "18px",
          borderRadius: "18px",
          border: "1px solid var(--border)",
          background: "var(--surface)",
          color: "var(--ink)",
          boxShadow: "0 24px 64px rgba(0, 0, 0, 0.42)",
          overscrollBehavior: "contain",
        }}
      >
        <div style={{ display: "grid", gap: "14px" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "10px" }}>
            <h2 id={titleId} style={{ margin: 0, fontSize: "1.02rem", fontWeight: 700, display: "flex", alignItems: "center", gap: "8px" }}>
              <AppIcon name="search" tone="sapphire" size={17} />
              <span>{c.title}</span>
            </h2>
            <button
              type="button"
              onClick={closePalette}
              aria-label={c.close}
              title={c.close}
              style={{ minWidth: 36, minHeight: 36, padding: "6px", borderRadius: "9999px", display: "inline-flex", alignItems: "center", justifyContent: "center" }}
            >
              <AppIcon name="close" size={16} />
            </button>
          </div>

          <label htmlFor={lookupInputId} className="visually-hidden">
            {c.title}
          </label>
          <input
            id={lookupInputId}
            name="globalLookupQuery"
            ref={inputRef}
            autoFocus
            type="search"
            value={query}
            placeholder={c.placeholder}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                e.preventDefault();
                closePalette();
              } else if (e.key === "ArrowDown" && commandHits.length > 0) {
                e.preventDefault();
                setActiveIdx((prev) => (prev + 1) % commandHits.length);
              } else if (e.key === "ArrowUp" && commandHits.length > 0) {
                e.preventDefault();
                setActiveIdx((prev) => (prev - 1 + commandHits.length) % commandHits.length);
              } else if (e.key === "Enter" && commandHits[clampedActiveIdx]) {
                e.preventDefault();
                const target = commandHits[clampedActiveIdx]!;
                closePalette();
                onNavigate(target.route);
              }
            }}
            onChange={(e) => {
              setQuery(e.currentTarget.value);
              setActiveIdx(0);
              setSavedNotice("");
            }}
            style={{
              width: "100%",
              padding: "10px 12px",
              borderRadius: "12px",
              border: "1px solid var(--border)",
              background: "var(--surface)",
              color: "var(--ink)",
              fontSize: "0.96rem",
            }}
          />

          {savedNotice && (
            <div role="status" style={{ fontSize: "0.84rem", color: "var(--success, #1C7E55)", fontWeight: 600 }}>
              {savedNotice}
            </div>
          )}

          <div
            style={{
              display: "grid",
              gap: "10px",
              maxHeight: "54vh",
              overflowY: "auto",
              overscrollBehavior: "contain",
              paddingRight: "2px",
            }}
          >
            {commandHits.length > 0 && (
              <div style={{ display: "grid", gap: "6px" }}>
                <div style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--muted)", textTransform: "uppercase" }}>
                  {c.commandsHeading}
                </div>
                {commandHits.map((cmd, cmdIdx) => (
                  <button
                    key={cmd.id}
                    type="button"
                    data-active={cmdIdx === clampedActiveIdx ? "true" : undefined}
                    onClick={() => {
                      closePalette();
                      onNavigate(cmd.route);
                    }}
                    className={`lookup-hit-btn${cmdIdx === clampedActiveIdx ? " selected" : ""}`}
                    style={{
                      textAlign: "left",
                      padding: "10px 12px",
                      borderRadius: "12px",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: "12px",
                      cursor: "pointer",
                      borderColor: cmdIdx === clampedActiveIdx ? "var(--accent-border)" : undefined,
                    }}
                  >
                    <span>
                      <strong style={{ display: "block", fontSize: "0.94rem" }}>{cmd.label}</strong>
                      <span style={{ fontSize: "0.8rem", color: "var(--muted)" }}>{cmd.subtitle}</span>
                    </span>
                    <span style={{ fontSize: "0.76rem", color: "var(--muted)" }}>#{cmd.route}</span>
                  </button>
                ))}
              </div>
            )}

            {lexiconHits.length > 0 && (
              <div style={{ display: "grid", gap: "8px" }}>
                <div style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--muted)", textTransform: "uppercase" }}>
                  {c.lexiconHeading}
                </div>
                {lexiconHits.map((item, idx) =>
                  item.kind === "hanzi" ? (
                    <div
                      key={`hanzi-${item.char}-${idx}`}
                      style={{
                        padding: "12px",
                        borderRadius: "12px",
                        border: "1px solid var(--border)",
                        display: "grid",
                        gap: "6px",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px", flexWrap: "wrap" }}>
                        <div style={{ display: "flex", alignItems: "baseline", gap: "8px", flexWrap: "wrap" }}>
                          <span style={{ fontSize: "1.25rem", fontWeight: 700 }}>{item.char}</span>
                          {item.traditional && item.traditional !== item.char && (
                            <span style={{ fontSize: "0.92rem", color: "var(--muted)" }}>({item.traditional})</span>
                          )}
                          <span style={{ fontSize: "0.88rem", color: "var(--info, #2F45BC)" }}>{item.pinyin}</span>
                          {item.sinoVietnamese && (
                            <span style={{ fontSize: "0.82rem", fontWeight: 700, color: "var(--success, #1C7E55)" }}>
                              [{item.sinoVietnamese}]
                            </span>
                          )}
                        </div>
                        <div style={{ display: "flex", gap: "6px" }}>
                          <button
                            type="button"
                            onClick={() => playDialogueSpeech(item.char, "zh-CN")}
                            style={{ minHeight: 34, padding: "4px 10px", borderRadius: "8px" }}
                          >
                            {c.listen}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSaveTerm(item.char, item.meaning, "zh", item.meaning)}
                            style={{ minHeight: 34, padding: "4px 10px", borderRadius: "8px" }}
                          >
                            {c.save}
                          </button>
                        </div>
                      </div>
                      <div style={{ fontSize: "0.86rem" }}>{item.meaning}</div>
                      {item.compounds.length > 0 && (
                        <div style={{ fontSize: "0.78rem", color: "var(--muted)" }}>
                          {item.compounds.join(" · ")}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div
                      key={`morph-${item.term}-${idx}`}
                      style={{
                        padding: "12px",
                        borderRadius: "12px",
                        border: "1px solid var(--border)",
                        display: "grid",
                        gap: "6px",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px", flexWrap: "wrap" }}>
                        <strong>{item.term}</strong>
                        <div style={{ display: "flex", gap: "6px" }}>
                          <button
                            type="button"
                            onClick={() => playDialogueSpeech(item.term, "en-US")}
                            style={{ minHeight: 34, padding: "4px 10px", borderRadius: "8px" }}
                          >
                            {c.listen}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSaveTerm(item.term, item.summary[locale], "en", item.summary[locale])}
                            style={{ minHeight: 34, padding: "4px 10px", borderRadius: "8px" }}
                          >
                            {c.save}
                          </button>
                        </div>
                      </div>
                      <div style={{ fontSize: "0.86rem" }}>{item.summary[locale]}</div>
                    </div>
                  ),
                )}
              </div>
            )}

            {!hits.length && (
              <div style={{ fontSize: "0.86rem", color: "var(--muted)", padding: "8px 0" }}>
                {c.noResults}
              </div>
            )}
          </div>

          <div className="lookup-dialog-footer" aria-hidden="true">
            <span><kbd>Enter</kbd> Select</span>
            <span><kbd>Esc</kbd> {c.close}</span>
          </div>
        </div>
      </dialog>
    </>
  );
}
