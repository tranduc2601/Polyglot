import type { SrsCard } from "../../../packages/contracts/srs.js";

function sanitizeTsvCell(raw: unknown): string {
  return String(raw ?? "")
    .replace(/[\t\r\n]+/g, " ")
    .trim();
}

function escapeCsvCell(raw: unknown): string {
  const s = String(raw ?? "").replace(/\r?\n/g, " ");
  return `"${s.replace(/"/g, '""')}"`;
}

export function formatSrsAsAnkiTsv(
  cards: ReadonlyArray<{
    card?: SrsCard;
    term?: string;
    pinyin?: string;
    meaning?: Record<string, string>;
    language?: string;
    courseId?: string;
  }>,
): string {
  const lines: string[] = [];
  for (const row of cards) {
    const card = row.card ?? row;
    if (!card.term) continue;
    const meaning =
      card.meaning?.vi || card.meaning?.en || card.meaning?.zh || Object.values(card.meaning ?? {})[0] || "";
    const cells = [
      sanitizeTsvCell(card.term),
      sanitizeTsvCell(card.pinyin ? `${card.pinyin} — ${meaning}` : meaning),
      sanitizeTsvCell(card.language ?? ""),
      sanitizeTsvCell(card.courseId ?? ""),
    ];
    lines.push(cells.join("\t"));
  }
  return lines.join("\n") + (lines.length ? "\n" : "");
}

export function formatExportSummaryCsv(payload: {
  notes?: Array<{ targetKind: string; targetId: string; content: string; updatedAt: string }>;
  srsCards?: Array<{ item_id: string; card: SrsCard; due_at: string; state?: string }>;
}): string {
  const header = ["kind", "id", "language_or_target", "text", "timestamp"].map(escapeCsvCell).join(",");
  const rows: string[] = [header];
  for (const note of payload.notes ?? []) {
    rows.push(
      [
        "note",
        note.targetId,
        note.targetKind,
        note.content,
        note.updatedAt,
      ]
        .map(escapeCsvCell)
        .join(","),
    );
  }
  for (const s of payload.srsCards ?? []) {
    const meaning = s.card?.meaning?.vi || s.card?.meaning?.en || "";
    rows.push(
      [
        "srs",
        s.item_id,
        s.card?.language ?? "",
        `${s.card?.term ?? ""}: ${meaning}`,
        s.due_at,
      ]
        .map(escapeCsvCell)
        .join(","),
    );
  }
  return rows.join("\n") + "\n";
}

export function triggerTextDownload(filename: string, content: string, mimeType: string) {
  if (typeof document === "undefined" || typeof URL === "undefined") return;
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
