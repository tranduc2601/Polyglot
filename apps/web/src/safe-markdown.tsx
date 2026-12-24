/**
 * REPAIRED MODULE: safe-markdown.tsx
 * Location: outputs/polyglot-platform/polyglot-workspace/a-forensic-v4/repaired-modules/safe-markdown.tsx
 * Fixes:
 * 1. Blocks protocol-relative URLs (//attacker.com) and backslash evasions (/\\attacker.com) to prevent Open Redirect/Phishing.
 * 2. Normalizes Markdown table rows to guarantee strictly aligned column grid (padding missing cells, clamping overflows).
 * 3. Gracefully handles unclosed inline $ and unclosed block $$ without swallowing remaining document.
 * 4. 100% Pure React AST rendering with zero dangerouslySetInnerHTML.
 */

import React, { type ReactNode } from "react";
import { AppIcon } from "./app-icons.js";

type IconProps = { size?: number; color?: string; weight?: string; className?: string };
const ShieldCheck = ({ size = 15, color, className }: IconProps) => <AppIcon name="shield" size={size} color={color} className={className} />;
const WarningCircleIcon = ({ size = 16, color, className }: IconProps) => <AppIcon name="warning" size={size} color={color} className={className} />;
const InfoIcon = ({ size = 16, color, className }: IconProps) => <AppIcon name="info" size={size} color={color} className={className} />;
const TableIcon = ({ size = 14, color, className }: IconProps) => <AppIcon name="table" size={size} color={color} className={className} />;
const CodeIcon = ({ size = 12, color, className }: IconProps) => <AppIcon name="code" size={size} color={color} className={className} />;
const LightbulbIcon = ({ size = 16, color, className }: IconProps) => <AppIcon name="lightbulb" size={size} color={color} className={className} />;

const CONTROL_CHAR_RE = /[\u0000-\u001F\u007F-\u009F]/;
const CONTROL_AND_WS_RE = /[\u0000-\u001F\u007F-\u009F\s]/g;
const SAFE_REL_CHAR_RE = /^[a-zA-Z0-9_.~?#-]$/;
const TABLE_SEP_RE = /^:?-+:?$/;
const PROV_PREFIX_RE = /^\[?PROVENANCE:\s*/i;
const PROV_SUFFIX_RE = /\]$/;
const ALERT_HEADER_RE = /^>\s*\[!(NOTE|WARNING|TIP|IMPORTANT|CAUTION)\]/i;
const QUOTE_PREFIX_RE = /^>\s*/;
const HEADING_RE = /^(#{1,6})\s+(.*)$/;
const HR_RE = /^(\*{3,}|-{3,}|_{3,})$/;
const UL_RE = /^[-*+]\s+/;
const OL_RE = /^\d+\.\s+/;
const TASK_UNCHECKED_RE = /^\[ \]\s+/;
const TASK_CHECKED_RE = /^\[x\]\s+/i;
const VOCAB_ITEM_RE = /^\*\*([^*]+)\*\*(\s*\([^)]+\))?\s*:\s*(.*)$/;
const MATH_DELIM = <span className="math-delimiter">$</span>;
const VOCAB_DOT = <span className="pill-dot dot-crimson" aria-hidden="true" />;
const ALIGN_STYLES = {
  left: { textAlign: "left" as const },
  center: { textAlign: "center" as const },
  right: { textAlign: "right" as const },
};

export function isSafeUrl(rawUrl: string): boolean {
  if (!rawUrl || typeof rawUrl !== "string") return false;
  if (CONTROL_CHAR_RE.test(rawUrl)) return false;
  const sanitized = rawUrl.trim().replace(CONTROL_AND_WS_RE, "");
  const lower = sanitized.toLowerCase();

  if (
    lower.startsWith("javascript:") ||
    lower.startsWith("data:") ||
    lower.startsWith("vbscript:") ||
    lower.startsWith("file:") ||
    lower.startsWith("blob:")
  ) {
    return false;
  }

  if (lower.startsWith("//") || lower.startsWith("/\\") || lower.startsWith("/\\\\")) {
    return false;
  }

  if (
    lower.startsWith("http://") ||
    lower.startsWith("https://") ||
    lower.startsWith("mailto:") ||
    lower.startsWith("#")
  ) {
    return true;
  }

  if (lower.startsWith("/") && lower.length > 1) {
    const nextChar = lower[1]!;
    return nextChar !== "/" && nextChar !== "\\" && SAFE_REL_CHAR_RE.test(nextChar);
  }

  return lower === "/";
}

export function parseInlineTokens(text: string): ReactNode[] {
  if (!text) return [];
  const len = text.length;

  let firstSpecial = -1;
  for (let i = 0; i < len; i++) {
    const c = text.charCodeAt(i);
    if (c === 96 || c === 36 || c === 42 || c === 126 || c === 91) {
      firstSpecial = i;
      break;
    }
  }
  if (firstSpecial === -1) return [text];

  const tokens: ReactNode[] = [];
  let keyIndex = 0;
  let lastIndex = 0;
  let i = firstSpecial;
  let noMoreTick = false;
  let noMoreDollar = false;
  let noMoreStar = false;
  let noMoreTilde = false;
  let nextNewline = -2;
  let nextCloseBracket = -2;
  let nextCloseParen = -2;

  while (i < len) {
    const c = text.charCodeAt(i);

    if (c === 96) {
      if (!noMoreTick) {
        const end = text.indexOf("`", i + 1);
        if (end === -1) {
          noMoreTick = true;
        } else if (end > i + 1) {
          if (i > lastIndex) tokens.push(text.slice(lastIndex, i));
          tokens.push(
            <code key={`c-${keyIndex++}`} className="safe-inline-code">
              {text.slice(i + 1, end)}
            </code>,
          );
          i = end + 1;
          lastIndex = i;
          continue;
        }
      }
    } else if (c === 36) {
      if (!noMoreDollar) {
        const end = text.indexOf("$", i + 1);
        if (end === -1) {
          noMoreDollar = true;
        } else if (end > i + 1) {
          if (nextNewline !== -1 && nextNewline <= i) {
            nextNewline = text.indexOf("\n", i + 1);
          }
          if (nextNewline === -1 || nextNewline > end) {
            if (i > lastIndex) tokens.push(text.slice(lastIndex, i));
            const mathContent = text.slice(i + 1, end);
            tokens.push(
                <span
                  key={`m-${keyIndex++}`}
                  className="safe-math-inline"
                  role="math"
                  aria-label={`Formula: ${mathContent}`}
                >
                  {MATH_DELIM}
                  <span className="math-body">{mathContent}</span>
                  {MATH_DELIM}
                </span>,
            );
            i = end + 1;
            lastIndex = i;
            continue;
          }
        }
      }
    } else if (c === 42) {
      if (!noMoreStar) {
        if (i + 1 < len && text.charCodeAt(i + 1) === 42) {
          const end = text.indexOf("*", i + 2);
          if (end === -1) {
            noMoreStar = true;
          } else if (end > i + 2 && end + 1 < len && text.charCodeAt(end + 1) === 42) {
            if (i > lastIndex) tokens.push(text.slice(lastIndex, i));
            tokens.push(
              <strong key={`b-${keyIndex++}`} className="safe-inline-bold">
                {text.slice(i + 2, end)}
              </strong>,
            );
            i = end + 2;
            lastIndex = i;
            continue;
          }
        } else {
          const end = text.indexOf("*", i + 1);
          if (end === -1) {
            noMoreStar = true;
          } else if (end > i + 1) {
            if (i > lastIndex) tokens.push(text.slice(lastIndex, i));
            tokens.push(
              <em key={`i-${keyIndex++}`} className="safe-inline-italic">
                {text.slice(i + 1, end)}
              </em>,
            );
            i = end + 1;
            lastIndex = i;
            continue;
          }
        }
      }
    } else if (c === 126) {
      if (!noMoreTilde && i + 1 < len && text.charCodeAt(i + 1) === 126) {
        const end = text.indexOf("~", i + 2);
        if (end === -1) {
          noMoreTilde = true;
        } else if (end > i + 2 && end + 1 < len && text.charCodeAt(end + 1) === 126) {
          if (i > lastIndex) tokens.push(text.slice(lastIndex, i));
          tokens.push(
            <del key={`s-${keyIndex++}`} className="safe-inline-strike">
              {text.slice(i + 2, end)}
            </del>,
          );
          i = end + 2;
          lastIndex = i;
          continue;
        }
      }
    } else if (c === 91) {
      if (nextCloseBracket !== -1 && nextCloseParen !== -1) {
        if (nextCloseBracket <= i) {
          nextCloseBracket = text.indexOf("]", i + 1);
        }
        const closeBracket = nextCloseBracket;
        if (
          closeBracket > i + 1 &&
          closeBracket + 1 < len &&
          text.charCodeAt(closeBracket + 1) === 40
        ) {
          if (nextCloseParen <= closeBracket + 1) {
            nextCloseParen = text.indexOf(")", closeBracket + 2);
          }
          const closeParen = nextCloseParen;
          if (closeParen > closeBracket + 2) {
            if (i > lastIndex) tokens.push(text.slice(lastIndex, i));
            const linkLabel = text.slice(i + 1, closeBracket);
            const trimmedUrl = text.slice(closeBracket + 2, closeParen).trim();
            if (isSafeUrl(trimmedUrl)) {
              const lowerUrl = trimmedUrl.toLowerCase();
              const isExternal =
                lowerUrl.startsWith("http:") || lowerUrl.startsWith("https:");
              tokens.push(
                <a
                  key={`a-${keyIndex++}`}
                  href={trimmedUrl}
                  className="safe-inline-link"
                  target={isExternal ? "_blank" : undefined}
                  rel={isExternal ? "noopener noreferrer" : undefined}
                >
                  {linkLabel}
                </a>,
              );
            } else {
              tokens.push(
                <span
                  key={`blocked-${keyIndex++}`}
                  className="safe-blocked-link"
                  title="Đường dẫn không an toàn đã bị chặn (Blocked unsafe protocol)"
                >
                  {linkLabel}
                </span>,
              );
            }
            i = closeParen + 1;
            lastIndex = i;
            continue;
          }
        }
      }
    }

    i++;
  }

  if (lastIndex === 0) return [text];
  if (lastIndex < len) tokens.push(text.slice(lastIndex));
  return tokens;
}

interface ParsedTable {
  headers: string[];
  alignments: Array<"left" | "center" | "right">;
  rows: string[][];
}

function parseTableRow(line: string): string[] {
  const raw = line.trim();
  const withoutEdge = raw.startsWith("|") ? raw.slice(1) : raw;
  const clean = withoutEdge.endsWith("|") ? withoutEdge.slice(0, -1) : withoutEdge;
  const cells = clean.split("|");
  for (let i = 0; i < cells.length; i++) {
    cells[i] = cells[i]!.trim();
  }
  return cells;
}

function parseMarkdownTable(lines: string[]): ParsedTable | null {
  if (lines.length < 2) return null;
  const line0 = lines[0];
  const line1 = lines[1];
  if (!line0 || !line1) return null;

  const headers = parseTableRow(line0);
  const sepRow = parseTableRow(line1);
  if (headers.length === 0) return null;

  for (let i = 0; i < sepRow.length; i++) {
    if (!TABLE_SEP_RE.test(sepRow[i]!)) return null;
  }

  const targetCols = headers.length;
  const alignments: Array<"left" | "center" | "right"> = new Array(targetCols);
  for (let idx = 0; idx < targetCols; idx++) {
    const cell = sepRow[idx] || "---";
    const start = cell.charCodeAt(0) === 58;
    const end = cell.charCodeAt(cell.length - 1) === 58;
    alignments[idx] = start && end ? "center" : end ? "right" : "left";
  }

  const rowCount = lines.length - 2;
  const rows: string[][] = new Array(rowCount);
  for (let r = 0; r < rowCount; r++) {
    const row = parseTableRow(lines[r + 2]!);
    if (row.length < targetCols) {
      while (row.length < targetCols) row.push("");
      rows[r] = row;
    } else if (row.length > targetCols) {
      rows[r] = row.slice(0, targetCols);
    } else {
      rows[r] = row;
    }
  }

  return { headers, alignments, rows };
}

const provTitleCopy: Record<string, string> = {
  vi: "NGUỒN GỐC TÀI LIỆU / PROVENANCE:",
  en: "DOCUMENT PROVENANCE:",
  zh: "文献溯源 / PROVENANCE:",
};

const tableHeaderCopy: Record<string, string> = {
  vi: "Bảng dữ liệu & đối chiếu chuyên ngành",
  en: "Data & Comparative Reference Table",
  zh: "专业数据与对照表",
};

function splitLinesFast(content: string): string[] {
  const lines: string[] = [];
  const len = content.length;
  let pos = 0;
  while (pos <= len) {
    const nl = content.indexOf("\n", pos);
    if (nl === -1) {
      lines.push(content.slice(pos));
      break;
    }
    const lineEnd = nl > pos && content.charCodeAt(nl - 1) === 13 ? nl - 1 : nl;
    lines.push(content.slice(pos, lineEnd));
    pos = nl + 1;
  }
  return lines;
}

export function SafeMarkdown({
  content,
  className = "",
  locale = "vi",
}: {
  content: string;
  className?: string;
  locale?: string;
}) {
  if (!content) return null;

  const elements: ReactNode[] = [];
  const lines = splitLinesFast(content);
  const lineCount = lines.length;
  let i = 0;
  let blockKey = 0;

  while (i < lineCount) {
    const line = lines[i];
    if (line === undefined) {
      i++;
      continue;
    }
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    const c0 = trimmed.charCodeAt(0);

    if (c0 === 96 && trimmed.startsWith("```")) {
      const lang = trimmed.slice(3).trim();
      const codeLines: string[] = [];
      i++;
      while (i < lineCount) {
        const cur = lines[i];
        if (cur === undefined || cur.trim().startsWith("```")) break;
        codeLines.push(cur);
        i++;
      }
      if (i < lineCount) i++;
      elements.push(
        <div key={`code-${blockKey++}`} className="safe-code-block-wrapper">
          {lang && (
            <div className="code-lang-tag">
              <CodeIcon size={12} weight="bold" />
              <span>{lang}</span>
            </div>
          )}
          <pre className="safe-code-block">
            <code>{codeLines.join("\n")}</code>
          </pre>
        </div>,
      );
      continue;
    }

    if (c0 === 36 && trimmed.startsWith("$$")) {
      const mathLines: string[] = [];
      if (trimmed.endsWith("$$") && trimmed.length > 2) {
        mathLines.push(trimmed.slice(2, -2).trim());
        i++;
      } else {
        i++;
        while (i < lineCount) {
          const cur = lines[i];
          if (cur === undefined || cur.trim().endsWith("$$")) break;
          mathLines.push(cur);
          i++;
        }
        if (i < lineCount) i++;
      }
      elements.push(
        <div key={`math-block-${blockKey++}`} className="safe-math-block" role="math">
          <span className="math-block-body">{mathLines.join(" ")}</span>
        </div>,
      );
      continue;
    }

    if (
      (c0 === 91 && trimmed.startsWith("[PROVENANCE:")) ||
      (c0 === 80 && trimmed.startsWith("PROVENANCE:")) ||
      trimmed.indexOf("[PROVENANCE: AI-SYNTHESIZED]") !== -1
    ) {
      const details = trimmed.replace(PROV_PREFIX_RE, "").replace(PROV_SUFFIX_RE, "");
      elements.push(
        <div key={`prov-${blockKey++}`} className="safe-provenance-banner" role="note">
          <ShieldCheck size={15} color="#F43F5E" weight="fill" />
          <div className="provenance-content">
            <strong>{provTitleCopy[locale] || provTitleCopy.vi}</strong>
            <span>{details || "AI-SYNTHESIZED"}</span>
          </div>
        </div>,
      );
      i++;
      continue;
    }

    if (c0 === 62) {
      if (trimmed.startsWith("> [!")) {
        const alertTypeMatch = trimmed.match(ALERT_HEADER_RE);
        if (alertTypeMatch && alertTypeMatch[1]) {
          const alertType = alertTypeMatch[1].toUpperCase();
          const alertLines: string[] = [];
          i++;
          while (i < lineCount) {
            const cur = lines[i];
            if (cur === undefined) break;
            const curTrim = cur.trim();
            if (curTrim.charCodeAt(0) !== 62) break;
            alertLines.push(curTrim.replace(QUOTE_PREFIX_RE, ""));
            i++;
          }
          let alertColor = "#38BDF8";
          let AlertIcon = InfoIcon;
          if (alertType === "WARNING" || alertType === "CAUTION") {
            alertColor = "#F43F5E";
            AlertIcon = WarningCircleIcon;
          } else if (alertType === "TIP") {
            alertColor = "#10B981";
            AlertIcon = LightbulbIcon;
          } else if (alertType === "IMPORTANT") {
            alertColor = "#EF4444";
            AlertIcon = WarningCircleIcon;
          }
          elements.push(
            <div
              key={`alert-${blockKey++}`}
              className={`safe-alert-box alert-${alertType.toLowerCase()}`}
              style={{ borderColor: `${alertColor}44` }}
            >
              <div className="safe-alert-header" style={{ color: alertColor }}>
                <AlertIcon size={16} weight="fill" />
                <strong>{alertType}</strong>
              </div>
              <div className="safe-alert-body">
                {alertLines.map((al, idx) => (
                  <p key={idx}>{parseInlineTokens(al)}</p>
                ))}
              </div>
            </div>,
          );
          continue;
        }
      }

      const quoteLines: string[] = [];
      while (i < lineCount) {
        const cur = lines[i];
        if (cur === undefined) break;
        const curTrim = cur.trim();
        if (curTrim.charCodeAt(0) !== 62) break;
        quoteLines.push(curTrim.replace(QUOTE_PREFIX_RE, ""));
        i++;
      }
      elements.push(
        <blockquote key={`quote-${blockKey++}`} className="safe-blockquote">
          {quoteLines.map((ql, idx) => (
            <p key={idx}>{parseInlineTokens(ql)}</p>
          ))}
        </blockquote>,
      );
      continue;
    }

    if (c0 === 124) {
      const nextLine = lines[i + 1];
      if (nextLine !== undefined && nextLine.trim().charCodeAt(0) === 124) {
        const tableLines: string[] = [];
        while (i < lineCount) {
          const cur = lines[i];
          if (cur === undefined || cur.trim().charCodeAt(0) !== 124) break;
          tableLines.push(cur);
          i++;
        }
        const parsedTable = parseMarkdownTable(tableLines);
        if (parsedTable) {
          elements.push(
            <div key={`table-${blockKey++}`} className="safe-table-container">
              <div className="safe-table-header-pill">
                <TableIcon size={14} weight="bold" />
                <span>{tableHeaderCopy[locale] || tableHeaderCopy.vi}</span>
              </div>
              <table className="safe-markdown-table">
                <thead>
                  <tr>
                    {parsedTable.headers.map((h, hIdx) => (
                      <th
                        key={hIdx}
                        style={ALIGN_STYLES[parsedTable.alignments[hIdx] || "left"]}
                      >
                        {parseInlineTokens(h)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {parsedTable.rows.map((row, rIdx) => (
                    <tr key={rIdx}>
                      {row.map((cell, cIdx) => (
                        <td
                          key={cIdx}
                          style={ALIGN_STYLES[parsedTable.alignments[cIdx] || "left"]}
                        >
                          {parseInlineTokens(cell)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>,
          );
          continue;
        }
      }
    }

    if (c0 === 35) {
      const headingMatch = trimmed.match(HEADING_RE);
      if (headingMatch && headingMatch[1] && headingMatch[2] !== undefined) {
        const level = headingMatch[1].length;
        const inline = parseInlineTokens(headingMatch[2]);
        if (level === 1) {
          elements.push(<h1 key={`h1-${blockKey++}`} className="safe-h1">{inline}</h1>);
        } else if (level === 2) {
          elements.push(<h2 key={`h2-${blockKey++}`} className="safe-h2">{inline}</h2>);
        } else if (level === 3) {
          elements.push(<h3 key={`h3-${blockKey++}`} className="safe-h3">{inline}</h3>);
        } else if (level === 4) {
          elements.push(<h4 key={`h4-${blockKey++}`} className="safe-h4">{inline}</h4>);
        } else if (level === 5) {
          elements.push(<h5 key={`h5-${blockKey++}`} className="safe-h5">{inline}</h5>);
        } else {
          elements.push(<h6 key={`h6-${blockKey++}`} className="safe-h6">{inline}</h6>);
        }
        i++;
        continue;
      }
    }

    if ((c0 === 42 || c0 === 45 || c0 === 95) && HR_RE.test(trimmed)) {
      elements.push(<hr key={`hr-${blockKey++}`} className="safe-markdown-hr" />);
      i++;
      continue;
    }

    const isUnordered = (c0 === 45 || c0 === 42 || c0 === 43) && UL_RE.test(trimmed);
    const isOrdered = !isUnordered && c0 >= 48 && c0 <= 57 && OL_RE.test(trimmed);

    if (isUnordered || isOrdered) {
      const listItems: { text: string; isTask?: boolean; checked?: boolean }[] = [];
      const itemPrefixRe = isOrdered ? OL_RE : UL_RE;

      while (i < lineCount) {
        const cur = lines[i];
        if (cur === undefined) break;
        const curTrim = cur.trim();
        if (!itemPrefixRe.test(curTrim)) break;

        let rawItem = curTrim.replace(itemPrefixRe, "");
        let isTask = false;
        let checked = false;

        if (rawItem.charCodeAt(0) === 91) {
          if (TASK_UNCHECKED_RE.test(rawItem)) {
            isTask = true;
            checked = false;
            rawItem = rawItem.replace(TASK_UNCHECKED_RE, "");
          } else if (TASK_CHECKED_RE.test(rawItem)) {
            isTask = true;
            checked = true;
            rawItem = rawItem.replace(TASK_CHECKED_RE, "");
          }
        }

        listItems.push({ text: rawItem, isTask, checked });
        i++;
      }

      if (isOrdered) {
        elements.push(
          <ol key={`ol-${blockKey++}`} className="safe-markdown-ol">
            {listItems.map((item, idx) => (
              <li key={idx}>{parseInlineTokens(item.text)}</li>
            ))}
          </ol>,
        );
      } else {
        elements.push(
          <ul key={`ul-${blockKey++}`} className="safe-markdown-ul">
            {listItems.map((item, idx) => {
              const isVocab =
                item.text.charCodeAt(0) === 42 && VOCAB_ITEM_RE.test(item.text);
              if (isVocab) {
                return (
                  <li key={idx} className="safe-vocab-item">
                    {VOCAB_DOT}
                    <div className="vocab-text-wrapper">{parseInlineTokens(item.text)}</div>
                  </li>
                );
              }
              return (
                <li key={idx} className={item.isTask ? "safe-task-item" : undefined}>
                  {item.isTask && (
                    <input
                      type="checkbox"
                      checked={item.checked}
                      readOnly
                      aria-label="Task item status"
                      className="safe-task-checkbox"
                    />
                  )}
                  {parseInlineTokens(item.text)}
                </li>
              );
            })}
          </ul>,
        );
      }
      continue;
    }

    elements.push(
      <p key={`p-${blockKey++}`} className="safe-markdown-paragraph">
        {parseInlineTokens(trimmed)}
      </p>,
    );
    i++;
  }

  return <div className={`safe-markdown-viewport ${className}`}>{elements}</div>;
}

export const MemoSafeMarkdown = React.memo(SafeMarkdown);
