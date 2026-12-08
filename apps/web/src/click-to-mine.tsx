import React, { useMemo, useState } from "react";
import type { Locale } from "../../../packages/contracts/index.js";
import {
  createMinedCard,
  extractContextSentence,
  removeMinedCard,
  tokenizeForMining,
  upsertMinedCard,
  type MinedCard,
} from "../../../packages/contracts/sentence-mining.js";
import { lookupHanziOrWord } from "./sino-vietnamese-dictionary.js";
import { AppIcon } from "./app-icons.js";

function miningStorageKey(userId: string) {
  return `polyglot.mined-cards.${encodeURIComponent(userId || "guest")}`;
}

export function readMinedCards(userId: string): MinedCard[] {
  if (typeof localStorage === "undefined") return [];
  try {
    const raw = localStorage.getItem(miningStorageKey(userId));
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveMinedCards(userId: string, cards: readonly MinedCard[]) {
  if (typeof localStorage === "undefined") return;
  try {
    localStorage.setItem(miningStorageKey(userId), JSON.stringify(cards));
  } catch {
    // Ignore quota errors
  }
}

function mineCopy(locale: Locale) {
  if (locale === "zh") {
    return {
      hint: "点击任意词条可一键采句收入生词本",
      saveBtn: "+ 收入复习卡",
      savedBtn: "已收藏",
      trayTitle: "已采集例句卡片",
      emptyTray: "点击文中任意单词或汉字即可收藏例句。",
    };
  }
  if (locale === "en") {
    return {
      hint: "Click any highlighted token to inspect & mine its full sentence",
      saveBtn: "+ Save to SRS Mine",
      savedBtn: "Saved",
      trayTitle: "Mined Context Cards",
      emptyTray: "Click any word or Hanzi inside the passage to mine a context card.",
    };
  }
  return {
    hint: "Chạm trực tiếp vào từ/Hán tự để tra nhanh và lưu câu ngữ cảnh",
    saveBtn: "+ Lưu thẻ ngữ cảnh",
    savedBtn: "Đã lưu",
    trayTitle: "Thẻ ngữ cảnh đã khai thác",
    emptyTray: "Chạm vào bất kỳ từ nào trong văn bản để lưu câu ngữ cảnh vào hàng đợi ôn tập.",
  };
}

export interface ClickToMineTextProps {
  text: string;
  language: "en" | "zh";
  locale?: Locale;
  sourceTitle?: string;
  userId?: string;
  onCardMined?: (card: MinedCard, nextQueue: MinedCard[]) => void;
}

export function ClickToMineText({
  text,
  language,
  locale = "vi",
  sourceTitle = "Vault Passage",
  userId = "guest",
  onCardMined,
}: ClickToMineTextProps) {
  const copy = mineCopy(locale);
  const tokens = useMemo(() => tokenizeForMining(text, language), [text, language]);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [savedIds, setSavedIds] = useState<Set<string>>(() => new Set());

  const selectedToken = selectedIdx !== null ? tokens[selectedIdx] ?? null : null;
  const selectedSentence = useMemo(
    () => (selectedToken ? extractContextSentence(text, selectedToken.startOffset) : ""),
    [text, selectedToken],
  );
  const zhInfo = useMemo(
    () => (selectedToken && language === "zh" ? lookupHanziOrWord(selectedToken.surface) : null),
    [selectedToken, language],
  );

  function handleMine() {
    if (!selectedToken) return;
    const card = createMinedCard({
      term: selectedToken.surface,
      sentence: selectedSentence,
      language,
      sourceTitle,
      meaningVi: zhInfo?.meaning.vi,
      meaningEn: zhInfo?.meaning.en,
    });
    const current = readMinedCards(userId);
    const next = upsertMinedCard(current, card);
    saveMinedCards(userId, next);
    setSavedIds((prev) => new Set([...prev, card.id]));
    onCardMined?.(card, next);
  }

  const candidateId = selectedToken
    ? createMinedCard({
        term: selectedToken.surface,
        sentence: selectedSentence,
        language,
        sourceTitle,
      }).id
    : "";
  const alreadySaved = Boolean(candidateId && savedIds.has(candidateId));

  return (
    <div data-testid="click-to-mine-text" style={{ display: "grid", gap: "10px" }}>
      <div style={{ fontSize: "0.78rem", color: "var(--muted)", display: "flex", alignItems: "center", gap: "6px" }}>
        <AppIcon name="sparkles" tone="sapphire" size={14} />
        <span>{copy.hint}</span>
      </div>

      <div style={{ lineHeight: 1.8, fontSize: "1rem", color: "var(--ink)" }}>
        {tokens.map((tok, idx) =>
          tok.mineable ? (
            <button
              key={`${idx}-${tok.startOffset}`}
              type="button"
              data-mine-token={tok.surface}
              onClick={() => setSelectedIdx(idx)}
              style={{
                display: "inline",
                padding: "1px 3px",
                margin: "0 1px",
                border: "none",
                borderBottom: selectedIdx === idx ? "2px solid #E11D48" : "1px dotted var(--border)",
                borderRadius: "4px",
                background: selectedIdx === idx ? "rgba(225, 29, 72, 0.16)" : "transparent",
                color: "inherit",
                font: "inherit",
                cursor: "pointer",
              }}
            >
              {tok.surface}
            </button>
          ) : (
            <span key={`${idx}-${tok.startOffset}`}>{tok.surface}</span>
          ),
        )}
      </div>

      {selectedToken && (
        <div
          role="region"
          aria-label={selectedToken.surface}
          style={{
            padding: "12px",
            borderRadius: "12px",
            border: "1px solid var(--border)",
            background: "var(--surface)",
            display: "grid",
            gap: "6px",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
            <div>
              <strong style={{ fontSize: "1.05rem" }}>{selectedToken.surface}</strong>
              {zhInfo && (
                <span style={{ marginLeft: "8px", fontSize: "0.84rem", color: "#60A5FA" }}>
                  {zhInfo.pinyin} · {zhInfo.sinoVietnamese}
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={handleMine}
              style={{
                minHeight: 36,
                padding: "5px 12px",
                borderRadius: "9px",
                border: "1px solid #E11D48",
                background: alreadySaved ? "rgba(16, 185, 129, 0.16)" : "rgba(225, 29, 72, 0.16)",
                color: "var(--ink)",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              {alreadySaved ? copy.savedBtn : copy.saveBtn}
            </button>
          </div>
          {zhInfo && (
            <div style={{ fontSize: "0.84rem", color: "var(--muted)" }}>
              {zhInfo.meaning[locale] ?? zhInfo.meaning.vi}
            </div>
          )}
          <div style={{ fontSize: "0.85rem", fontStyle: "italic", color: "var(--muted)" }}>
            “{selectedSentence}”
          </div>
        </div>
      )}
    </div>
  );
}

export function MinedCardTray({
  cards,
  locale = "vi",
  onRemove,
}: {
  cards: readonly MinedCard[];
  locale?: Locale;
  onRemove?: (id: string) => void;
}) {
  const copy = mineCopy(locale);
  return (
    <div data-testid="mined-card-tray" style={{ display: "grid", gap: "8px" }}>
      <div style={{ fontSize: "0.85rem", fontWeight: 700 }}>
        {copy.trayTitle} ({cards.length})
      </div>
      {cards.length === 0 ? (
        <div style={{ fontSize: "0.82rem", color: "var(--muted)" }}>{copy.emptyTray}</div>
      ) : (
        <div style={{ display: "grid", gap: "6px" }}>
          {cards.slice(0, 8).map((card) => (
            <div
              key={card.id}
              style={{
                padding: "8px 10px",
                borderRadius: "10px",
                border: "1px solid var(--border)",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: "8px",
                fontSize: "0.83rem",
              }}
            >
              <div style={{ display: "grid", gap: "2px" }}>
                <strong>{card.term}</strong>
                <span style={{ color: "var(--muted)" }}>{card.sentence}</span>
              </div>
              {onRemove && (
                <button
                  type="button"
                  aria-label={`Remove ${card.term}`}
                  onClick={() => onRemove(card.id)}
                  style={{ minWidth: 32, minHeight: 32, borderRadius: "8px", border: "1px solid var(--border)", cursor: "pointer" }}
                >
                  <AppIcon name="trash" size={14} />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export { removeMinedCard };
