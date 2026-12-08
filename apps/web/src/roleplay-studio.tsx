import React, { useMemo, useState } from "react";
import type { Locale } from "../../../packages/contracts/index.js";
import {
  ROLEPLAY_SCENARIOS,
  evaluateRoleplayTurn,
  type RoleplayTurnEvaluation,
} from "../../../packages/contracts/roleplay-scenarios.js";
import { AppIcon } from "./app-icons.js";

interface ChatTurn {
  role: "partner" | "learner";
  text: string;
}

function roleplayCopy(locale: Locale) {
  if (locale === "zh") {
    return {
      title: "任务式情景对话实战 (Roleplay Studio)",
      subtitle: "本地任务引导模式 (guided-local) — 逐一完成 3 个沟通目标，获取地道表达改写建议",
      missions: "对话任务清单",
      rescue: "急救句型 (Rescue Chips)",
      rewriteTitle: "您的表达 vs 地道母语表达对比",
      placeholder: "输入您的英文或中文回复…",
      send: "发送",
      reset: "重新开始",
      allDone: "全部 3 项任务已完成！",
    };
  }
  if (locale === "en") {
    return {
      title: "Mission-Based Roleplay Studio",
      subtitle: "Guided local simulator (guided-local) — hit 3 practical objectives and unlock naturalness rewrites",
      missions: "Scenario Objectives",
      rescue: "Rescue Chips (1-Click Frames)",
      rewriteTitle: "Your Phrasing vs Natural Native Alternative",
      placeholder: "Type your response in the target language…",
      send: "Send",
      reset: "Reset",
      allDone: "All 3 scenario objectives completed!",
    };
  }
  return {
    title: "Nhập Vai Tình Huống Có Nhiệm Vụ (Roleplay Studio)",
    subtitle: "Chế độ mô phỏng hướng dẫn nội bộ (guided-local) — hoàn thành 3 mục tiêu giao tiếp & nhận gợi ý sửa câu tự nhiên",
    missions: "3 Nhiệm vụ hội thoại",
    rescue: "Cứu nguy (Rescue Chips)",
    rewriteTitle: "Bạn nói vs Người bản xứ nói tự nhiên hơn",
    placeholder: "Nhập câu trả lời bằng ngôn ngữ mục tiêu…",
    send: "Gửi",
    reset: "Làm lại",
    allDone: "Hoàn tất cả 3 nhiệm vụ tình huống!",
  };
}

export interface RoleplayStudioProps {
  locale?: Locale;
  initialLanguage?: "en" | "zh";
  onSavePhrase?: (phrase: string, language: "en" | "zh") => void;
}

export function RoleplayStudio({
  locale = "vi",
  initialLanguage,
  onSavePhrase,
}: RoleplayStudioProps) {
  const copy = roleplayCopy(locale);
  const available = useMemo(
    () =>
      initialLanguage
        ? ROLEPLAY_SCENARIOS.filter((s) => s.language === initialLanguage)
        : ROLEPLAY_SCENARIOS,
    [initialLanguage],
  );
  const [scenarioId, setScenarioId] = useState(
    () => available[0]?.id ?? ROLEPLAY_SCENARIOS[0]!.id,
  );
  const scenario = useMemo(
    () => available.find((s) => s.id === scenarioId) ?? available[0] ?? ROLEPLAY_SCENARIOS[0]!,
    [available, scenarioId],
  );

  const [completedIds, setCompletedIds] = useState<string[]>([]);
  const [turns, setTurns] = useState<ChatTurn[]>(() => [
    { role: "partner", text: scenario.openingLine },
  ]);
  const [input, setInput] = useState("");
  const [rewrites, setRewrites] = useState<RoleplayTurnEvaluation["naturalnessSuggestions"]>([]);

  function switchScenario(nextId: string) {
    const next = ROLEPLAY_SCENARIOS.find((s) => s.id === nextId) ?? ROLEPLAY_SCENARIOS[0]!;
    setScenarioId(next.id);
    setCompletedIds([]);
    setTurns([{ role: "partner", text: next.openingLine }]);
    setRewrites([]);
    setInput("");
  }

  function submitTurn(messageText: string) {
    const trimmed = messageText.trim();
    if (!trimmed) return;
    const evalResult = evaluateRoleplayTurn(scenario, completedIds, trimmed);
    setCompletedIds(evalResult.completedObjectiveIds);
    setTurns((prev) => [
      ...prev,
      { role: "learner", text: trimmed },
      { role: "partner", text: evalResult.partnerReply[locale] },
    ]);
    if (evalResult.naturalnessSuggestions.length > 0) {
      setRewrites((prev) => [...evalResult.naturalnessSuggestions, ...prev].slice(0, 6));
    }
    setInput("");
  }

  return (
    <section
      className="card"
      data-testid="roleplay-studio"
      data-liquid-glass="card"
      style={{
        display: "grid",
        gap: "14px",
        padding: "18px",
        borderRadius: "var(--radius, 16px)",
        background: "var(--surface)",
        border: "1px solid var(--border)",
        color: "var(--ink)",
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <span
            style={{
              width: 36,
              height: 36,
              borderRadius: "10px",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              background: "rgba(96, 165, 250, 0.14)",
              color: "#60A5FA",
            }}
          >
            <AppIcon name="message" tone="sapphire" size={18} />
          </span>
          <div>
            <h3 style={{ margin: 0, fontSize: "1rem", fontWeight: 700 }}>{copy.title}</h3>
            <p style={{ margin: "2px 0 0", fontSize: "0.8rem", color: "var(--muted)" }}>{copy.subtitle}</p>
          </div>
        </div>

        <select
          aria-label={copy.title}
          value={scenario.id}
          onChange={(e) => switchScenario(e.target.value)}
          style={{
            padding: "7px 10px",
            borderRadius: "10px",
            background: "var(--surface)",
            color: "var(--ink)",
            border: "1px solid var(--border)",
          }}
        >
          {available.map((s) => (
            <option key={s.id} value={s.id}>
              [{s.language.toUpperCase()} {s.level}] {s.title[locale]}
            </option>
          ))}
        </select>
      </div>

      {/* 3-Objective Tracker */}
      <div style={{ display: "grid", gap: "6px" }}>
        <div style={{ fontSize: "0.82rem", fontWeight: 600, color: "var(--muted)" }}>
          {copy.missions} ({completedIds.length}/3)
        </div>
        <div style={{ display: "grid", gap: "6px", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))" }}>
          {scenario.objectives.map((obj) => {
            const done = completedIds.includes(obj.id);
            return (
              <div
                key={obj.id}
                style={{
                  padding: "8px 10px",
                  borderRadius: "10px",
                  border: `1px solid ${done ? "#10B981" : "var(--border)"}`,
                  background: done ? "rgba(16, 185, 129, 0.12)" : "transparent",
                  fontSize: "0.83rem",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                }}
              >
                <AppIcon name={done ? "check-circle" : "circle-dot"} tone={done ? "emerald" : "inherit"} size={15} />
                <span>{obj.label[locale]}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Dialogue Stream */}
      <div
        style={{
          display: "grid",
          gap: "8px",
          padding: "12px",
          borderRadius: "12px",
          border: "1px solid var(--border)",
          maxHeight: 240,
          overflowY: "auto",
        }}
      >
        {turns.map((turn, idx) => (
          <div
            key={idx}
            style={{
              justifySelf: turn.role === "learner" ? "end" : "start",
              maxWidth: "85%",
              padding: "8px 12px",
              borderRadius: "12px",
              fontSize: "0.9rem",
              background: turn.role === "learner" ? "rgba(225, 29, 72, 0.16)" : "rgba(96, 165, 250, 0.12)",
              border: "1px solid var(--border)",
            }}
          >
            <div style={{ fontSize: "0.72rem", color: "var(--muted)", marginBottom: 2 }}>
              {turn.role === "partner" ? scenario.partnerRole[locale] : "You"}
            </div>
            <div>{turn.text}</div>
          </div>
        ))}
      </div>

      {/* Rescue Chips */}
      <div style={{ display: "grid", gap: "6px" }}>
        <div style={{ fontSize: "0.8rem", fontWeight: 600, color: "var(--muted)" }}>{copy.rescue}</div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
          {scenario.rescueChips.map((chip, idx) => (
            <button
              key={idx}
              type="button"
              title={chip.hint[locale]}
              onClick={() => setInput(chip.text)}
              style={{
                padding: "6px 10px",
                borderRadius: "999px",
                border: "1px solid var(--border)",
                background: "transparent",
                color: "var(--ink)",
                fontSize: "0.82rem",
                cursor: "pointer",
                textAlign: "left",
              }}
            >
              {chip.text}
            </button>
          ))}
        </div>
      </div>

      {/* Composer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          submitTurn(input);
        }}
        style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={copy.placeholder}
          style={{
            flex: "1 1 220px",
            minHeight: 44,
            padding: "8px 12px",
            borderRadius: "10px",
            border: "1px solid var(--border)",
            background: "var(--surface)",
            color: "var(--ink)",
          }}
        />
        <button
          type="submit"
          className="primary"
          style={{ minHeight: 44, padding: "8px 16px", borderRadius: "10px", cursor: "pointer" }}
        >
          {copy.send}
        </button>
        <button
          type="button"
          onClick={() => switchScenario(scenario.id)}
          style={{
            minHeight: 44,
            padding: "8px 12px",
            borderRadius: "10px",
            border: "1px solid var(--border)",
            cursor: "pointer",
          }}
        >
          {copy.reset}
        </button>
      </form>

      {completedIds.length === 3 && (
        <div role="status" style={{ fontSize: "0.86rem", color: "#10B981", fontWeight: 600 }}>
          {copy.allDone}
        </div>
      )}

      {rewrites.length > 0 && (
        <div style={{ display: "grid", gap: "8px", borderTop: "1px solid var(--border)", paddingTop: "10px" }}>
          <div style={{ fontSize: "0.84rem", fontWeight: 700 }}>{copy.rewriteTitle}</div>
          {rewrites.map((rw, idx) => (
            <div
              key={idx}
              style={{
                padding: "10px 12px",
                borderRadius: "10px",
                border: "1px solid var(--border)",
                display: "grid",
                gap: "4px",
                fontSize: "0.84rem",
              }}
            >
              <div>
                <span style={{ color: "#F43F5E" }}>{rw.learnerExample}</span> →{" "}
                <strong style={{ color: "#10B981" }}>{rw.nativeAlternative}</strong>
              </div>
              <div style={{ color: "var(--muted)" }}>{rw.explanation[locale]}</div>
              {onSavePhrase && (
                <div>
                  <button
                    type="button"
                    onClick={() => onSavePhrase(rw.nativeAlternative, scenario.language)}
                    style={{ padding: "4px 10px", borderRadius: "8px", border: "1px solid var(--border)", cursor: "pointer" }}
                  >
                    + Save to SRS Mine
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
