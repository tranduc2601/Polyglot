import React, { useMemo } from "react";
import type { Locale } from "../../../packages/contracts/index.js";
import type { SrsCard } from "../../../packages/contracts/srs.js";
import {
  forecastRetentionCurve,
  fsrsCopy,
} from "../../../packages/contracts/fsrs-engine.js";
import { AppIcon } from "./app-icons.js";

export interface FsrsRetentionPanelProps {
  cards: readonly SrsCard[];
  locale?: Locale;
  now?: Date;
  onStartMicroSession?: () => void;
}

export function FsrsRetentionPanel({
  cards,
  locale = "vi",
  now,
  onStartMicroSession,
}: FsrsRetentionPanelProps) {
  const copy = fsrsCopy(locale);
  const referenceNow = useMemo(() => now ?? new Date(), [now]);
  const forecast = useMemo(
    () => forecastRetentionCurve(cards, referenceNow, 7),
    [cards, referenceNow],
  );

  const width = 340;
  const height = 112;
  const padX = 24;
  const padY = 16;
  const innerW = width - padX * 2;
  const innerH = height - padY * 2;

  const points = forecast.days.map((d, idx) => {
    const x = padX + (idx / Math.max(1, forecast.days.length - 1)) * innerW;
    const y = padY + ((100 - d.predictedAvgRetention) / 100) * innerH;
    return { ...d, x: Number(x.toFixed(1)), y: Number(y.toFixed(1)) };
  });

  const linePath = points.map((p, idx) => `${idx === 0 ? "M" : "L"} ${p.x} ${p.y}`).join(" ");
  const areaPath =
    points.length > 0
      ? `${linePath} L ${points[points.length - 1]!.x} ${padY + innerH} L ${points[0]!.x} ${padY + innerH} Z`
      : "";

  return (
    <section
      className="card"
      data-testid="fsrs-retention-panel"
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
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px", flexWrap: "wrap" }}>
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
            <AppIcon name="trending-up" tone="sapphire" size={18} />
          </span>
          <div>
            <h3 style={{ margin: 0, fontSize: "1rem", fontWeight: 700 }}>{copy.title}</h3>
            <div style={{ fontSize: "0.82rem", color: "var(--muted)", fontVariantNumeric: "tabular-nums" }}>
              {copy.avgRetention}: <strong style={{ color: "var(--ink)" }}>{forecast.currentAvgRetention}%</strong> · {forecast.totalCards} cards
            </div>
          </div>
        </div>
        {onStartMicroSession && (
          <button
            type="button"
            className="primary srs-inline-action"
            onClick={onStartMicroSession}
            style={{
              width: "auto",
              minHeight: 40,
              padding: "8px 14px",
              borderRadius: "10px",
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            <AppIcon name="zap" size={15} />
            <span>{copy.startMicro}</span>
          </button>
        )}
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={copy.title}
        style={{ width: "100%", height: "auto", maxHeight: 132, overflow: "visible" }}
      >
        <defs>
          <linearGradient id="fsrsCurveFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#60A5FA" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#60A5FA" stopOpacity="0.02" />
          </linearGradient>
        </defs>
        <line x1={padX} y1={padY + innerH * 0.2} x2={padX + innerW} y2={padY + innerH * 0.2} stroke="var(--border)" strokeDasharray="3 3" />
        <line x1={padX} y1={padY + innerH} x2={padX + innerW} y2={padY + innerH} stroke="var(--border)" />
        {areaPath && <path d={areaPath} fill="url(#fsrsCurveFill)" />}
        {linePath && <path d={linePath} fill="none" stroke="#60A5FA" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />}
        {points.map((p) => (
          <g key={p.dateKey}>
            <circle cx={p.x} cy={p.y} r="3.6" fill="#E11D48" stroke="var(--surface)" strokeWidth="1.5" />
            <text
              x={p.x}
              y={height - 2}
              textAnchor="middle"
              fontSize="9.5"
              fill="var(--muted)"
              style={{ fontVariantNumeric: "tabular-nums" }}
            >
              +{p.dayOffset}d ({p.dueCount})
            </text>
          </g>
        ))}
      </svg>

      <div>
        <div style={{ fontSize: "0.82rem", fontWeight: 600, color: "var(--muted)", marginBottom: "6px" }}>
          {copy.atRisk}
        </div>
        {forecast.atRiskCards.length === 0 ? (
          <div style={{ fontSize: "0.84rem", color: "var(--muted)" }}>{copy.noAtRisk}</div>
        ) : (
          <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
            {forecast.atRiskCards.map((card) => (
              <span
                key={card.itemId}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                  padding: "5px 10px",
                  borderRadius: "10px",
                  fontSize: "0.82rem",
                  background: "rgba(225, 29, 72, 0.12)",
                  border: "1px solid rgba(225, 29, 72, 0.3)",
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                <strong>{card.term}</strong>
                {card.pinyin && <span style={{ color: "var(--muted)" }}>{card.pinyin}</span>}
                <span style={{ color: "#F43F5E" }}>{card.retention48h}%</span>
              </span>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
