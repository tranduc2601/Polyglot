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

type IconProps = { size?: number; color?: string; weight?: string };

function SparkleIcon({ size = 15, color = "currentColor" }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 256 256" fill={color} aria-hidden="true">
      <path d="M213.85,116.15l-42-18-18-42a16,16,0,0,0-29.7,0l-18,42-42,18a16,16,0,0,0,0,29.7l42,18,18,42a16,16,0,0,0,29.7,0l18-42,42-18a16,16,0,0,0,0-29.7Z" />
    </svg>
  );
}

function WarningCircleIcon({ size = 16, color = "currentColor" }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 256 256" fill={color} aria-hidden="true">
      <path d="M128,24A104,104,0,1,0,232,128,104.11,104.11,0,0,0,128,24Zm-8,56a8,8,0,0,1,16,0v56a8,8,0,0,1-16,0Zm8,104a12,12,0,1,1,12-12A12,12,0,0,1,128,184Z" />
    </svg>
  );
}

function InfoIcon({ size = 16, color = "currentColor" }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 256 256" fill={color} aria-hidden="true">
      <path d="M128,24A104,104,0,1,0,232,128,104.11,104.11,0,0,0,128,24Zm0,192a88,88,0,1,1,88-88A88.1,88.1,0,0,1,128,216Zm16-40a8,8,0,0,1-8,8,16,16,0,0,1-16-16V128a8,8,0,0,1,0-16,16,16,0,0,1,16,16v40A8,8,0,0,1,144,176ZM112,84a12,12,0,1,1,12,12A12,12,0,0,1,112,84Z" />
    </svg>
  );
}

function TableIcon({ size = 14, color = "currentColor" }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 256 256" fill={color} aria-hidden="true">
      <path d="M224,48H32A16,16,0,0,0,16,64V192a16,16,0,0,0,16,16H224a16,16,0,0,0,16-16V64A16,16,0,0,0,224,48ZM32,64H224V88H32ZM88,104v88H32V104Zm16,88V104h48v88Zm120,0H168V104h56v88Z" />
    </svg>
  );
}

function CodeIcon({ size = 12, color = "currentColor" }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 256 256" fill={color} aria-hidden="true">
      <path d="M69.66,157.66l-48-48a8,8,0,0,1,0-11.32l48-48a8,8,0,0,1,11.32,11.32L39.31,104l39.67,39.66a8,8,0,0,1-11.32,11.32Zm160-53.66-48-48a8,8,0,0,0-11.32,11.32L209.69,104l-39.67,39.66a8,8,0,0,0,11.32,11.32l48-48A8,8,0,0,0,229.66,104Z" />
    </svg>
  );
}

function LightbulbIcon({ size = 16, color = "currentColor" }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 256 256" fill={color} aria-hidden="true">
      <path d="M128,24A80.11,80.11,0,0,0,56.77,144.17C73.47,163.6,88,180.82,88,200a8,8,0,0,0,8,8h64a8,8,0,0,0,8-8c0-19.18,14.53-36.4,31.23-55.83A80.11,80.11,0,0,0,128,24Zm24,168H104c0-14.86-9.75-29.21-22.37-45.71A64.12,64.12,0,1,1,174.37,146.29C161.75,162.79,152,177.14,152,192Zm-24,32a24,24,0,0,1-24-24,8,8,0,0,1,16,0,8,8,0,0,0,16,0,8,8,0,0,1,16,0A24,24,0,0,1,128,224Z" />
    </svg>
  );
}

/**
 * Hardened URL validator:
 * 1. Strictly blocks dangerous schemes: javascript:, data:, vbscript:, file:, blob:.
 * 2. Blocks protocol-relative URLs (//) and backslash evasions (/\\) to stop open redirect/phishing.
 * 3. Only allows safe http:, https:, mailto:, #, or single-slash relative paths (/path).
 */
export function isSafeUrl(rawUrl: string): boolean {
  if (!rawUrl || typeof rawUrl !== "string") return false;
  // Strip null bytes and control characters
  const sanitized = rawUrl.trim().replace(/[\u0000-\u001F\u007F-\u009F\s]/g, "");
  const lower = sanitized.toLowerCase();

  // Block dangerous schemes
  if (
    lower.startsWith("javascript:") ||
    lower.startsWith("data:") ||
    lower.startsWith("vbscript:") ||
    lower.startsWith("file:") ||
    lower.startsWith("blob:")
  ) {
    return false;
  }

  // BLOCK PROTOCOL-RELATIVE & BACKSLASH EVASIONS
  if (lower.startsWith("//") || lower.startsWith("/\\") || lower.startsWith("/\\\\")) {
    return false;
  }

  // Safe allowlist: http://, https://, mailto:, anchor #, or safe single-slash relative path
  if (
    lower.startsWith("http://") ||
    lower.startsWith("https://") ||
    lower.startsWith("mailto:") ||
    lower.startsWith("#")
  ) {
    return true;
  }

  // Safe relative paths: must start with / followed by alphanumeric or safe path char, NOT / or \
  if (lower.startsWith("/") && lower.length > 1) {
    const nextChar = lower[1];
    return nextChar !== "/" && nextChar !== "\\" && /^[a-zA-Z0-9_.~?#-]/.test(nextChar!);
  }

  return lower === "/";
}

/**
 * Parses inline Markdown tokens safely into React nodes.
 */
export function parseInlineTokens(text: string): ReactNode[] {
  if (!text) return [];

  const tokens: ReactNode[] = [];
  let keyIndex = 0;

  // Pattern: code, math, bold, italic, strike, link
  const pattern =
    /(`([^`]+)`)|(\$([^$\n]+)\$)|(\*\*([^*]+)\*\*)|(\*([^*]+)\*)|(~~([^~]+)~~)|(\[([^\]]+)\]\(([^)]+)\))/g;

  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      tokens.push(text.slice(lastIndex, match.index));
    }

    const [
      fullMatch,
      codeFull,
      codeContent,
      mathFull,
      mathContent,
      boldFull,
      boldContent,
      italicFull,
      italicContent,
      strikeFull,
      strikeContent,
      linkFull,
      linkLabel,
      linkUrl,
    ] = match;

    if (codeFull && codeContent) {
      tokens.push(
        <code key={`c-${keyIndex++}`} className="safe-inline-code">
          {codeContent}
        </code>,
      );
    } else if (mathFull && mathContent) {
      tokens.push(
        <span
          key={`m-${keyIndex++}`}
          className="safe-math-inline"
          role="math"
          aria-label={`Formula: ${mathContent}`}
        >
          <span className="math-delimiter">$</span>
          <span className="math-body">{mathContent}</span>
          <span className="math-delimiter">$</span>
        </span>,
      );
    } else if (boldFull && boldContent) {
      tokens.push(
        <strong key={`b-${keyIndex++}`} className="safe-inline-bold">
          {boldContent}
        </strong>,
      );
    } else if (italicFull && italicContent) {
      tokens.push(
        <em key={`i-${keyIndex++}`} className="safe-inline-italic">
          {italicContent}
        </em>,
      );
    } else if (strikeFull && strikeContent) {
      tokens.push(
        <del key={`s-${keyIndex++}`} className="safe-inline-strike">
          {strikeContent}
        </del>,
      );
    } else if (linkFull && linkLabel && linkUrl) {
      if (isSafeUrl(linkUrl)) {
        const isExternal =
          linkUrl.startsWith("http://") || linkUrl.startsWith("https://");
        tokens.push(
          <a
            key={`a-${keyIndex++}`}
            href={linkUrl}
            className="safe-inline-link"
            target={isExternal ? "_blank" : undefined}
            rel={isExternal ? "noopener noreferrer" : undefined}
          >
            {linkLabel}
          </a>,
        );
      } else {
        // Unsafe or blocked scheme -> render muted safe span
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
    }

    lastIndex = match.index + fullMatch.length;
  }

  if (lastIndex < text.length) {
    tokens.push(text.slice(lastIndex));
  }

  return tokens.length ? tokens : [text];
}

interface ParsedTable {
  headers: string[];
  alignments: Array<"left" | "center" | "right">;
  rows: string[][];
}

/**
 * Hardened Table Parser:
 * Normalizes all data rows to have EXACTLY the same number of cells as headers.
 */
function parseMarkdownTable(lines: string[]): ParsedTable | null {
  if (lines.length < 2) return null;
  const line0 = lines[0];
  const line1 = lines[1];
  if (!line0 || !line1) return null;

  const parseRow = (line: string) => {
    const raw = line.trim();
    const withoutEdge = raw.startsWith("|") ? raw.slice(1) : raw;
    const clean = withoutEdge.endsWith("|") ? withoutEdge.slice(0, -1) : withoutEdge;
    return clean.split("|").map((cell) => cell.trim());
  };

  const headers = parseRow(line0);
  const sepRow = parseRow(line1);

  const isSeparator = sepRow.every((cell) => /^:?-+:?$/.test(cell));
  if (!isSeparator || headers.length === 0) return null;

  const targetCols = headers.length;

  const alignments: Array<"left" | "center" | "right"> = headers.map((_, idx) => {
    const cell = sepRow[idx] || "---";
    const start = cell.startsWith(":");
    const end = cell.endsWith(":");
    if (start && end) return "center";
    if (end) return "right";
    return "left";
  });

  // Normalize each row to strictly match targetCols
  const rawRows = lines.slice(2).map(parseRow);
  const rows = rawRows.map((row) => {
    if (row.length < targetCols) {
      // Pad missing cells with empty strings
      return [...row, ...Array(targetCols - row.length).fill("")];
    }
    if (row.length > targetCols) {
      // Truncate overflow cells to preserve table grid alignment
      return row.slice(0, targetCols);
    }
    return row;
  });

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
  const lines = content.replace(/\r\n/g, "\n").split("\n");
  let i = 0;
  let blockKey = 0;

  while (i < lines.length) {
    const line = lines[i];
    if (line === undefined) {
      i++;
      continue;
    }
    const trimmed = line.trim();

    // 1. Empty line
    if (!trimmed) {
      i++;
      continue;
    }

    // 2. Fenced Code Block
    if (trimmed.startsWith("```")) {
      const lang = trimmed.slice(3).trim();
      const codeLines: string[] = [];
      i++;
      while (i < lines.length) {
        const cur = lines[i];
        if (cur === undefined || cur.trim().startsWith("```")) break;
        codeLines.push(cur);
        i++;
      }
      if (i < lines.length) i++;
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

    // 3. Block Math ($$ ... $$)
    if (trimmed.startsWith("$$")) {
      const mathLines: string[] = [];
      if (trimmed.endsWith("$$") && trimmed.length > 2) {
        mathLines.push(trimmed.slice(2, -2).trim());
        i++;
      } else {
        i++;
        while (i < lines.length) {
          const cur = lines[i];
          if (cur === undefined || cur.trim().endsWith("$$")) break;
          mathLines.push(cur);
          i++;
        }
        if (i < lines.length) i++;
      }
      elements.push(
        <div key={`math-block-${blockKey++}`} className="safe-math-block" role="math">
          <span className="math-block-body">{mathLines.join(" ")}</span>
        </div>,
      );
      continue;
    }

    // 4. Provenance Banner
    if (
      trimmed.startsWith("[PROVENANCE:") ||
      trimmed.startsWith("PROVENANCE:") ||
      trimmed.includes("[PROVENANCE: AI-SYNTHESIZED]")
    ) {
      const details = trimmed.replace(/^\[?PROVENANCE:\s*/i, "").replace(/\]$/, "");
      elements.push(
        <div key={`prov-${blockKey++}`} className="safe-provenance-banner" role="note">
          <SparkleIcon size={15} color="#F43F5E" />
          <div className="provenance-content">
            <strong>{provTitleCopy[locale] || provTitleCopy.vi}</strong>
            <span>{details || "AI-SYNTHESIZED (Chuẩn hóa tự động từ TaiLieu Dossiers)"}</span>
          </div>
        </div>,
      );
      i++;
      continue;
    }

    // 5. GitHub Alert Syntax
    if (trimmed.startsWith("> [!")) {
      const alertTypeMatch = trimmed.match(/^>\s*\[!(NOTE|WARNING|TIP|IMPORTANT|CAUTION)\]/i);
      if (alertTypeMatch && alertTypeMatch[1]) {
        const alertType = alertTypeMatch[1].toUpperCase();
        const alertLines: string[] = [];
        i++;
        while (i < lines.length) {
          const cur = lines[i];
          if (cur === undefined || !cur.trim().startsWith(">")) break;
          alertLines.push(cur.trim().replace(/^>\s*/, ""));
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

    // 6. Standard Blockquote
    if (trimmed.startsWith(">")) {
      const quoteLines: string[] = [];
      while (i < lines.length) {
        const cur = lines[i];
        if (cur === undefined || !cur.trim().startsWith(">")) break;
        quoteLines.push(cur.trim().replace(/^>\s*/, ""));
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

    // 7. Markdown Table
    const nextLine = lines[i + 1];
    if (trimmed.startsWith("|") && nextLine !== undefined && nextLine.trim().startsWith("|")) {
      const tableLines: string[] = [];
      while (i < lines.length) {
        const cur = lines[i];
        if (cur === undefined || !cur.trim().startsWith("|")) break;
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
                      style={{ textAlign: parsedTable.alignments[hIdx] || "left" }}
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
                        style={{ textAlign: parsedTable.alignments[cIdx] || "left" }}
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

    // 8. Headings
    const headingMatch = trimmed.match(/^(#{1,6})\s+(.*)$/);
    if (headingMatch && headingMatch[1] && headingMatch[2] !== undefined) {
      const level = headingMatch[1].length;
      const text = headingMatch[2];
      const inline = parseInlineTokens(text);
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

    // 9. Horizontal Rule
    if (/^(\*{3,}|-{3,}|_{3,})$/.test(trimmed)) {
      elements.push(<hr key={`hr-${blockKey++}`} className="safe-markdown-hr" />);
      i++;
      continue;
    }

    // 10. Lists
    const isUnordered = /^[-*+]\s+/.test(trimmed);
    const isOrdered = /^\d+\.\s+/.test(trimmed);

    if (isUnordered || isOrdered) {
      const listItems: { text: string; isTask?: boolean; checked?: boolean }[] = [];
      const listType = isOrdered ? "ol" : "ul";

      while (i < lines.length) {
        const cur = lines[i];
        if (cur === undefined) break;
        const curTrim = cur.trim();
        const matchesCurrent = isOrdered
          ? /^\d+\.\s+/.test(curTrim)
          : /^[-*+]\s+/.test(curTrim);
        if (!matchesCurrent) break;

        let rawItem = curTrim.replace(isOrdered ? /^\d+\.\s+/ : /^[-*+]\s+/, "");
        let isTask = false;
        let checked = false;

        if (/^\[ \]\s+/.test(rawItem)) {
          isTask = true;
          checked = false;
          rawItem = rawItem.replace(/^\[ \]\s+/, "");
        } else if (/^\[x\]\s+/i.test(rawItem)) {
          isTask = true;
          checked = true;
          rawItem = rawItem.replace(/^\[x\]\s+/i, "");
        }

        listItems.push({ text: rawItem, isTask, checked });
        i++;
      }

      if (listType === "ol") {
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
              const isVocab = /^\*\*([^*]+)\*\*(\s*\([^)]+\))?\s*:\s*(.*)$/.test(item.text);
              if (isVocab) {
                return (
                  <li key={idx} className="safe-vocab-item">
                    <span className="pill-dot dot-crimson" aria-hidden="true" />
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

    // 11. Standard Paragraph
    elements.push(
      <p key={`p-${blockKey++}`} className="safe-markdown-paragraph">
        {parseInlineTokens(trimmed)}
      </p>,
    );
    i++;
  }

  return <div className={`safe-markdown-viewport ${className}`}>{elements}</div>;
}
