import { emit, getArg, readStdinJson } from "./hook-utils.mjs";

function splitCommandSegments(cmd) {
  const segments = [];
  let current = "";
  let quote = "";
  for (let i = 0; i < cmd.length; i += 1) {
    const ch = cmd[i];
    if (quote) {
      current += ch;
      if (ch === quote && cmd[i - 1] !== "`" && cmd[i - 1] !== "\\") quote = "";
      continue;
    }
    if (ch === "'" || ch === "\"") {
      quote = ch;
      current += ch;
      continue;
    }
    if (ch === ";" || ch === "\n" || ch === "\r" || ch === "|") {
      if (current.trim()) segments.push(current.trim());
      current = "";
      if (ch === "|" && cmd[i + 1] === "|") i += 1;
      continue;
    }
    if (ch === "&" && cmd[i + 1] === "&") {
      if (current.trim()) segments.push(current.trim());
      current = "";
      i += 1;
      continue;
    }
    current += ch;
  }
  if (current.trim()) segments.push(current.trim());
  return segments;
}

function unwrapSegment(seg) {
  let s = seg.trim();
  s = s.replace(/^&\s+/, "").trim();
  s = s.replace(/^call\s+/i, "").trim();
  const cmdMatch = s.match(/^cmd(?:\.exe)?\s+\/[ck]\s+(.+)$/i);
  if (cmdMatch) {
    let inner = cmdMatch[1].trim();
    if ((inner.startsWith("\"") && inner.endsWith("\"")) || (inner.startsWith("'") && inner.endsWith("'"))) {
      inner = inner.slice(1, -1).trim();
    }
    return inner;
  }
  return s;
}

function checkSegment(rawSeg) {
  const seg = unwrapSegment(rawSeg);
  if (!seg) return null;

  if (/^git(?:\.exe)?\s+/i.test(seg)) {
    if (/\bpush\b/i.test(seg) && /(?:^|\s)(?:--force(?!-with-lease)(?=\s|$)|-f(?=\s|$))/i.test(seg)) {
      return `Blocked destructive git push force command: ${seg}`;
    }
    if (/\breset\b/i.test(seg) && /(?:^|\s)--hard(?=\s|$)/i.test(seg)) {
      return `Blocked destructive git reset --hard command: ${seg}`;
    }
    if (/\bclean\b/i.test(seg)) {
      const hasCombined = /(?:^|\s)-[a-zA-Z]*f[a-zA-Z]*d[a-zA-Z]*(?=\s|$)|(?:^|\s)-[a-zA-Z]*d[a-zA-Z]*f[a-zA-Z]*(?=\s|$)/i.test(seg);
      const hasSeparate = /(?:^|\s)-[a-zA-Z]*f[a-zA-Z]*(?=\s|$)/i.test(seg) && /(?:^|\s)-[a-zA-Z]*d[a-zA-Z]*(?=\s|$)/i.test(seg);
      if (hasCombined || hasSeparate) {
        return `Blocked destructive git clean command: ${seg}`;
      }
    }
    return null;
  }

  if (/^npm(?:\s|$)/i.test(seg)) {
    return `Use npm.cmd instead of bare npm on Windows: ${seg}`;
  }
  if (/^npx(?:\s|$)/i.test(seg)) {
    return `Use npx.cmd instead of bare npx on Windows: ${seg}`;
  }

  if (/^npm\.cmd\s+run\s+dev(?::[a-z0-9_-]+)?(?=\s|$)/i.test(seg)) {
    return `Blocked long-running dev server command: ${seg}`;
  }

  if (/^npx\.cmd\s+/i.test(seg)) {
    const rest = seg.replace(/^npx\.cmd\s+/i, "");
    const hasYes = /(?:^|\s)(?:--yes|-y)(?=\s|$)/i.test(rest);
    const hasNoInstall = /(?:^|\s)(?:--no-install|--no|-v|--version|-h|--help)(?=\s|$)/i.test(rest);
    if (!hasYes && !hasNoInstall) {
      return `npx.cmd requires --yes or -y (or --no-install) to avoid interactive hang: ${seg}`;
    }
    const stripped = rest.replace(/(?:^|\s)(?:--yes|-y|--no-install|--no)(?=\s|$)/gi, " ").trim();
    if (/^vite(?:\.cmd)?(?:\s|$)/i.test(stripped) && !/^vite(?:\.cmd)?\s+(?:build|--version|-v|--help|-h)(?:\s|$)/i.test(stripped)) {
      return `Blocked standalone vite server command: ${seg}`;
    }
  }

  if (/^vite(?:\.cmd)?(?:\s|$)/i.test(seg) && !/^vite(?:\.cmd)?\s+(?:build|--version|-v|--help|-h)(?:\s|$)/i.test(seg)) {
    return `Blocked standalone vite server command: ${seg}`;
  }

  if (/^(?:npm\.cmd|npx\.cmd|node|tsx|tsc|vitest|playwright|vite)(?:\.exe|\.cmd)?\s+/i.test(seg)) {
    if (/(?:^|\s)(?:--watch|-w)(?=\s|$)/i.test(seg) || /^tsx(?:\.cmd)?\s+watch(?:\s|$)/i.test(seg)) {
      return `Blocked watch-mode command that can hang: ${seg}`;
    }
  }

  return null;
}

function main() {
  const event = readStdinJson();
  if (!event) {
    emit({});
    return;
  }
  const cmd = getArg(event.toolCall?.args, "CommandLine", "command", "cmd");
  if (typeof cmd !== "string" || !cmd.trim()) {
    emit({});
    return;
  }
  for (const seg of splitCommandSegments(cmd)) {
    const reason = checkSegment(seg);
    if (reason) {
      emit({ decision: "deny", reason });
      return;
    }
  }
  emit({});
}

try {
  main();
} catch {
  emit({});
}
