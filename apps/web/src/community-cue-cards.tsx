import React, { useEffect, useMemo, useState } from "react";
import type { Locale } from "../../../packages/contracts/index.js";
import {
  computeRoleSwapState,
  selectCueCardDeck,
  type CueCardTier,
} from "../../../packages/contracts/community-cue-cards.js";
import { playDialogueSpeech } from "./dialogue-speech.js";
import { AppIcon } from "./app-icons.js";

function cueCopy(locale: Locale) {
  if (locale === "zh") {
    return {
      summary: "双语话题提示卡 & 3 分钟角色互换计时器",
      tiers: { icebreaker: "破冰话题", daily: "日常情景", debate: "观点思辨" } as Record<CueCardTier, string>,
      listen: "示范发音",
      insert: "填入回复框",
      timerStart: "启动 3 分钟换位",
      timerPause: "暂停计时",
      timerReset: "重置",
      speakerA: "A 主导发言",
      speakerB: "B 主导发言",
      swapNow: "到时间了，请互换提问与回答角色！",
    };
  }
  if (locale === "en") {
    return {
      summary: "Bilingual Cue Cards & 3-Min Role Swap Timer",
      tiers: { icebreaker: "Icebreaker", daily: "Daily Life", debate: "Debate" } as Record<CueCardTier, string>,
      listen: "Listen",
      insert: "Insert into chat",
      timerStart: "Start 3-Min Role Swap",
      timerPause: "Pause Timer",
      timerReset: "Reset",
      speakerA: "Speaker A Leads",
      speakerB: "Speaker B Leads",
      swapNow: "Interval reached — swap interviewer and responder roles!",
    };
  }
  return {
    summary: "Thẻ Gợi Ý Song Ngữ & Hẹn Giờ Đổi Vai 3 Phút",
    tiers: { icebreaker: "Làm quen", daily: "Đời sống", debate: "Tranh luận" } as Record<CueCardTier, string>,
    listen: "Nghe mẫu",
    insert: "Chèn câu mẫu vào chat",
    timerStart: "Bật hẹn giờ đổi vai 3p",
    timerPause: "Tạm dừng",
    timerReset: "Đặt lại",
    speakerA: "Người A dẫn dắt",
    speakerB: "Người B dẫn dắt",
    swapNow: "Đã đến lượt đổi vai hỏi / đáp!",
  };
}

export interface CommunityCueCardsProps {
  language: "en" | "zh" | "vi";
  roomId: string;
  locale: Locale;
  onInsertReply: (text: string) => void;
}

export function CommunityCueCards({
  language,
  roomId,
  locale,
  onInsertReply,
}: CommunityCueCardsProps) {
  const c = cueCopy(locale);
  const [tier, setTier] = useState<CueCardTier>("icebreaker");
  const [cardIdx, setCardIdx] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  const deck = useMemo(
    () => selectCueCardDeck({ language, tier, roomId }),
    [language, tier, roomId],
  );
  const activeCard = deck[cardIdx % Math.max(1, deck.length)] ?? deck[0];
  const roleState = useMemo(
    () => computeRoleSwapState(elapsedSeconds, 180),
    [elapsedSeconds],
  );

  useEffect(() => {
    setCardIdx(0);
  }, [tier, roomId, language]);

  useEffect(() => {
    if (!timerRunning) return;
    const id = setInterval(() => {
      setElapsedSeconds((s) => s + 1);
    }, 1000);
    return () => clearInterval(id);
  }, [timerRunning]);

  if (!activeCard) return null;

  const mins = Math.floor(roleState.secondsRemaining / 60);
  const secs = roleState.secondsRemaining % 60;

  return (
    <details
      data-testid="community-cue-cards"
      style={{
        margin: "8px 0 12px",
        padding: "12px",
        borderRadius: "12px",
        border: "1px solid var(--border)",
        background: "var(--surface)",
      }}
    >
      <summary style={{ cursor: "pointer", fontWeight: 700, display: "flex", alignItems: "center", gap: "8px" }}>
        <AppIcon name="cards" tone="sapphire" size={16} />
        <span>{c.summary}</span>
      </summary>

      <div style={{ display: "grid", gap: "10px", marginTop: "10px" }}>
        <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", alignItems: "center" }}>
          {(["icebreaker", "daily", "debate"] as const).map((tierKey) => (
            <button
              key={tierKey}
              type="button"
              aria-pressed={tier === tierKey}
              onClick={() => setTier(tierKey)}
              style={{
                minHeight: 34,
                padding: "4px 10px",
                borderRadius: "999px",
                border: "1px solid var(--border)",
                background: tier === tierKey ? "rgba(96, 165, 250, 0.2)" : "transparent",
                color: "var(--ink)",
                fontWeight: 600,
              }}
            >
              {c.tiers[tierKey]}
            </button>
          ))}

          <div style={{ display: "inline-flex", gap: "4px", marginLeft: "auto" }}>
            {deck.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={idx === cardIdx % deck.length}
                onClick={() => setCardIdx(idx)}
                style={{
                  minHeight: 34,
                  padding: "4px 10px",
                  borderRadius: "8px",
                  border: "1px solid var(--border)",
                  background: idx === cardIdx % deck.length ? "rgba(16, 185, 129, 0.18)" : "transparent",
                  color: "var(--ink)",
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                #{idx + 1}
              </button>
            ))}
          </div>
        </div>

        <div style={{ padding: "12px", borderRadius: "10px", border: "1px solid var(--border)", display: "grid", gap: "6px" }}>
          <div style={{ fontSize: "0.78rem", color: "var(--muted)", fontWeight: 600 }}>
            {activeCard.topic[locale]}
          </div>
          <div style={{ fontSize: "1.02rem", fontWeight: 700 }}>{activeCard.targetPrompt}</div>
          <div style={{ fontSize: "0.84rem", color: "var(--info, #2F45BC)" }}>{activeCard.phoneticHint}</div>
          <div style={{ fontSize: "0.86rem", color: "var(--muted)" }}>{activeCard.translation[locale]}</div>
          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginTop: "4px" }}>
            <button
              type="button"
              onClick={() =>
                playDialogueSpeech(
                  activeCard.targetPrompt,
                  language === "zh" ? "zh-CN" : language === "vi" ? "vi-VN" : "en-US",
                )
              }
              style={{ minHeight: 36, display: "inline-flex", alignItems: "center", gap: "6px" }}
            >
              <AppIcon name="volume" tone="sapphire" size={15} />
              <span>{c.listen}</span>
            </button>
            <button
              type="button"
              onClick={() => onInsertReply(activeCard.replyStarter)}
              style={{ minHeight: 36 }}
            >
              {c.insert}
            </button>
          </div>
        </div>

        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center", fontSize: "0.84rem" }}>
          <button
            type="button"
            onClick={() => setTimerRunning((r) => !r)}
            aria-pressed={timerRunning}
            style={{ minHeight: 34 }}
          >
            {timerRunning ? c.timerPause : c.timerStart}
          </button>
          <button
            type="button"
            onClick={() => {
              setTimerRunning(false);
              setElapsedSeconds(0);
            }}
            style={{ minHeight: 34 }}
          >
            {c.timerReset}
          </button>
          <span style={{ fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>
            {roleState.activeSpeaker === "A" ? c.speakerA : c.speakerB} · {mins}:{secs.toString().padStart(2, "0")}
          </span>
          {roleState.shouldPromptSwap && (
            <span role="status" style={{ color: "#10B981", fontWeight: 700 }}>
              {c.swapNow}
            </span>
          )}
        </div>
      </div>
    </details>
  );
}
