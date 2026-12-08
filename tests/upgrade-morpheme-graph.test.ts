import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  CURATED_HAN_VIET_FAMILIES,
  buildMorphemeGraph,
  type MorphemeSeedEntry,
} from "../packages/contracts/morpheme-graph.js";
import { MorphemeKnowledgeGraph } from "../apps/web/src/morpheme-knowledge-graph.js";

test("buildMorphemeGraph produces bounded, connected nodes/edges with SRS mastery tags", () => {
  const sampleEntries: Record<string, MorphemeSeedEntry> = {
    ...CURATED_HAN_VIET_FAMILIES,
  };

  const graph = buildMorphemeGraph(
    "明",
    sampleEntries,
    {
      明天: { retrievability: 0.94, reviewCount: 5 },
      说明: { retrievability: 0.42, reviewCount: 3 },
      明白: { retrievability: 0.72, reviewCount: 1 },
    },
    { maxNodes: 18 },
  );

  assert.equal(graph.centerTerm, "明");
  assert.ok(graph.nodes.length >= 4 && graph.nodes.length <= 18);
  const nodeIds = new Set(graph.nodes.map((n) => n.id));
  assert.equal(nodeIds.size, graph.nodes.length, "Node IDs must be unique");

  for (const edge of graph.edges) {
    assert.ok(nodeIds.has(edge.source), `Missing edge source ${edge.source}`);
    assert.ok(nodeIds.has(edge.target), `Missing edge target ${edge.target}`);
  }

  for (const node of graph.nodes) {
    assert.ok(node.x >= 0 && node.x <= 640, `Node x out of viewBox: ${node.x}`);
    assert.ok(node.y >= 0 && node.y <= 420, `Node y out of viewBox: ${node.y}`);
  }

  const mingTian = graph.nodes.find((n) => n.label === "明天");
  const shuoMing = graph.nodes.find((n) => n.label === "说明");
  const mingBai = graph.nodes.find((n) => n.label === "明白");
  assert.equal(mingTian?.masteryStatus, "mastered");
  assert.equal(shuoMing?.masteryStatus, "weak");
  assert.equal(mingBai?.masteryStatus, "learning");
});

test("buildMorphemeGraph decomposes multi-char words into constituent radical/char rings", () => {
  const graph = buildMorphemeGraph("学习", CURATED_HAN_VIET_FAMILIES, {});
  const labels = graph.nodes.map((n) => n.label);
  assert.ok(labels.includes("学"));
  assert.ok(labels.includes("习"));
  assert.ok(graph.stats.compoundCount >= 2);
});

test("MorphemeKnowledgeGraph SSR renders accessible interactive SVG across vi/en/zh", () => {
  for (const locale of ["vi", "en", "zh"] as const) {
    const html = renderToStaticMarkup(
      React.createElement(MorphemeKnowledgeGraph, {
        term: "明",
        locale,
        masteryMap: { 明天: { retrievability: 0.92, reviewCount: 4 } },
      }),
    );
    assert.match(html, /data-testid="morpheme-knowledge-graph"/);
    assert.match(html, /<svg/);
    assert.match(html, /MINH/);
  }
});
