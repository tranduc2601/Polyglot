import React, { useMemo, useState } from "react";
import type { Locale } from "../../../packages/contracts/index.js";
import {
  CURATED_HAN_VIET_FAMILIES,
  buildMorphemeGraph,
  type MorphemeMasterySnapshot,
  type MorphemeMasteryStatus,
  type MorphemeNode,
} from "../../../packages/contracts/morpheme-graph.js";
import { AppIcon } from "./app-icons.js";

const STATUS_STYLE: Record<MorphemeMasteryStatus, { fill: string; stroke: string }> = {
  mastered: { fill: "rgba(16, 185, 129, 0.22)", stroke: "#10B981" },
  learning: { fill: "rgba(96, 165, 250, 0.22)", stroke: "#60A5FA" },
  weak: { fill: "rgba(244, 63, 94, 0.25)", stroke: "#F43F5E" },
  new: { fill: "rgba(148, 163, 184, 0.14)", stroke: "#94A3B8" },
};

function graphCopy(locale: Locale) {
  if (locale === "zh") {
    return {
      title: "汉字部首与汉越同源图谱",
      subtitle: "点击节点下钻拆解；颜色反映当前 SRS 掌握度",
      back: "返回",
      legend: { mastered: "已掌握", learning: "学习中", weak: "易错", new: "未学" },
      presets: "常用词根",
    };
  }
  if (locale === "en") {
    return {
      title: "Radical & Sino-Vietnamese Knowledge Graph",
      subtitle: "Click any node to drill down; ring colors show your SRS mastery status",
      back: "Back",
      legend: { mastered: "Mastered", learning: "Learning", weak: "Needs Review", new: "New" },
      presets: "Core Roots",
    };
  }
  return {
    title: "Bản Đồ Chiết Tự & Mạng Lưới Hán-Việt",
    subtitle: "Chạm vào bất kỳ nút chữ nào để mở rộng họ từ; màu sắc phản ánh độ thuộc SRS",
    back: "Quay lại",
    legend: { mastered: "Đã thuộc", learning: "Đang học", weak: "Hay quên", new: "Chưa học" },
    presets: "Gốc chữ phổ biến",
  };
}

export interface MorphemeKnowledgeGraphProps {
  term?: string;
  locale?: Locale;
  masteryMap?: Record<string, MorphemeMasterySnapshot>;
  onSelectTerm?: (term: string) => void;
  onPlayAudio?: (term: string) => void;
}

export function MorphemeKnowledgeGraph({
  term = "明",
  locale = "vi",
  masteryMap = {},
  onSelectTerm,
  onPlayAudio,
}: MorphemeKnowledgeGraphProps) {
  const copy = graphCopy(locale);
  const [activeTerm, setActiveTerm] = useState(term);
  const [history, setHistory] = useState<string[]>([]);

  const graph = useMemo(
    () => buildMorphemeGraph(activeTerm, CURATED_HAN_VIET_FAMILIES, masteryMap, { maxNodes: 16 }),
    [activeTerm, masteryMap],
  );

  const centerNode = graph.nodes[0]!;
  const nodeById = useMemo(
    () => new Map(graph.nodes.map((n) => [n.id, n])),
    [graph.nodes],
  );

  function drillTo(node: MorphemeNode) {
    if (node.label === activeTerm) return;
    setHistory((prev) => [...prev, activeTerm]);
    setActiveTerm(node.label);
    onSelectTerm?.(node.label);
  }

  function goBack() {
    setHistory((prev) => {
      if (!prev.length) return prev;
      const copyStack = [...prev];
      const previous = copyStack.pop();
      if (previous) setActiveTerm(previous);
      return copyStack;
    });
  }

  return (
    <section
      className="card"
      data-testid="morpheme-knowledge-graph"
      data-liquid-glass="card"
      style={{
        display: "grid",
        gap: "12px",
        padding: "18px",
        borderRadius: "var(--radius, 16px)",
        background: "var(--surface)",
        border: "1px solid var(--border)",
        color: "var(--ink)",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "10px", flexWrap: "wrap" }}>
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
            <AppIcon name="compass" tone="sapphire" size={18} />
          </span>
          <div>
            <h3 style={{ margin: 0, fontSize: "1rem", fontWeight: 700 }}>{copy.title}</h3>
            <p style={{ margin: "2px 0 0", fontSize: "0.8rem", color: "var(--muted)" }}>{copy.subtitle}</p>
          </div>
        </div>

        <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
          {["明", "学", "语", "电", "国"].map((root) => (
            <button
              key={root}
              type="button"
              onClick={() => {
                setHistory([]);
                setActiveTerm(root);
              }}
              aria-pressed={activeTerm === root}
              className={`studio-chip ${activeTerm === root ? "is-active" : ""}`}
              style={{
                minWidth: 36,
                fontWeight: 700,
              }}
            >
              {root}
            </button>
          ))}
        </div>
      </div>

      {history.length > 0 && (
        <div>
          <button
            type="button"
            onClick={goBack}
            style={{
              minHeight: 34,
              padding: "4px 10px",
              borderRadius: "8px",
              border: "1px solid var(--border)",
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              cursor: "pointer",
            }}
          >
            <AppIcon name="arrow-left" size={14} />
            <span>{copy.back}: {history[history.length - 1]}</span>
          </button>
        </div>
      )}

      <svg
        viewBox="0 0 640 420"
        role="img"
        aria-label={`${copy.title}: ${centerNode.label}`}
        style={{ width: "100%", height: "auto", maxHeight: 360 }}
      >
        {graph.edges.map((edge) => {
          const src = nodeById.get(edge.source);
          const dst = nodeById.get(edge.target);
          if (!src || !dst) return null;
          return (
            <line
              key={edge.id}
              x1={src.x}
              y1={src.y}
              x2={dst.x}
              y2={dst.y}
              stroke={edge.relation === "contains_radical" ? "#60A5FA" : "var(--border)"}
              strokeOpacity={edge.relation === "contains_radical" ? 0.65 : 0.85}
              strokeWidth={edge.relation === "contains_radical" ? 2 : 1.4}
              strokeDasharray={edge.relation === "contains_radical" ? "4 3" : undefined}
            />
          );
        })}

        {graph.nodes.map((node) => {
          const st = STATUS_STYLE[node.masteryStatus];
          const r = node.ring === 0 ? 34 : node.ring === 1 ? 25 : 23;
          return (
            <g
              key={node.id}
              role="button"
              tabIndex={0}
              aria-label={`${node.label} (${node.sinoVietnamese})`}
              onClick={() => drillTo(node)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  drillTo(node);
                }
              }}
              style={{ cursor: node.ring === 0 ? "default" : "pointer" }}
            >
              {node.ring === 0 && (
                <circle
                  cx={node.x}
                  cy={node.y}
                  r={r + 6}
                  fill="none"
                  stroke="var(--accent)"
                  strokeOpacity="0.45"
                  strokeWidth={2}
                />
              )}
              <circle
                cx={node.x}
                cy={node.y}
                r={r}
                fill={node.ring === 0 ? "var(--accent-soft)" : st.fill}
                stroke={node.ring === 0 ? "var(--accent)" : st.stroke}
                strokeWidth={node.ring === 0 ? 3 : 2}
              />
              <text
                x={node.x}
                y={node.y + 4}
                textAnchor="middle"
                fontSize={node.ring === 0 ? 18 : 13.5}
                fontWeight="700"
                fill="currentColor"
              >
                {node.label}
              </text>
              <text
                x={node.x}
                y={node.y + r + 13}
                textAnchor="middle"
                fontSize="9.5"
                fill="var(--muted)"
              >
                {node.sinoVietnamese}
              </text>
            </g>
          );
        })}
      </svg>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", flexWrap: "wrap", paddingTop: "4px", borderTop: "1px solid var(--border)" }}>
        <div style={{ display: "grid", gap: "2px" }}>
          <div style={{ fontWeight: 700, fontSize: "0.95rem" }}>
            {centerNode.label} · {centerNode.pinyin} · <span style={{ color: "#60A5FA" }}>{centerNode.sinoVietnamese}</span>
          </div>
          <div style={{ fontSize: "0.84rem", color: "var(--muted)" }}>
            {centerNode.meaning[locale] ?? centerNode.meaning.vi ?? centerNode.meaning.en ?? ""}
          </div>
        </div>
        <div style={{ display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap", fontSize: "0.78rem" }}>
          {(["mastered", "learning", "weak", "new"] as const).map((k) => (
            <span key={k} style={{ display: "inline-flex", alignItems: "center", gap: "4px", color: "var(--muted)" }}>
              <span style={{ width: 9, height: 9, borderRadius: "50%", background: STATUS_STYLE[k].stroke }} />
              {copy.legend[k]}
            </span>
          ))}
          {onPlayAudio && (
            <button
              type="button"
              onClick={() => onPlayAudio(centerNode.label)}
              style={{ minHeight: 36, padding: "4px 10px", borderRadius: "8px", border: "1px solid var(--border)", cursor: "pointer" }}
            >
              <AppIcon name="volume" size={14} />
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
