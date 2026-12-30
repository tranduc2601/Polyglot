import { emit, getArg, readStdinJson, resolveRepoRoot, scanJs, toRepoRelative } from "./hook-utils.mjs";

const FORBIDDEN_ENV_RE = /(?:^|\/)\.env(?:\.local)?$/i;
const FORBIDDEN_PATH_RES = [
  { label: ".data/", re: /(?:^|\/)\.data(?:\/|$)/i },
  { label: "apps/web/public/audio/", re: /(?:^|\/)apps\/web\/public\/audio(?:\/|$)/i },
  { label: "apps/web/public/audio-compressed/", re: /(?:^|\/)apps\/web\/public\/audio-compressed(?:\/|$)/i },
  { label: "data/vault/", re: /(?:^|\/)data\/vault(?:\/|$)/i },
  { label: "data/testbank/", re: /(?:^|\/)data\/testbank(?:\/|$)/i },
  { label: "TaiLieu/", re: /(?:^|\/)tailieu(?:\/|$)/i },
  { label: "agent-bridge/locked-manifest.txt", re: /(?:^|\/)agent-bridge\/locked-manifest\.txt$/i },
];

const TEST_FILE_RE = /(?:^|\/)tests\/|\.(?:test|spec)\.[mc]?[jt]sx?$/i;
const WEAKENING_RE = /\b(?:(?:test|it|describe)\.(?:skip|only)|xit|xdescribe)\s*\(/;

function collectNewText(args) {
  const chunks = [];
  const content = getArg(args, "Content");
  if (typeof content === "string") chunks.push(content);
  const replacement = getArg(args, "Replacement");
  if (typeof replacement === "string") chunks.push(replacement);
  const edits = getArg(args, "Edits");
  if (Array.isArray(edits)) {
    for (const item of edits) {
      const r = getArg(item, "Replacement");
      if (typeof r === "string") chunks.push(r);
    }
  }
  return chunks;
}

function main() {
  const event = readStdinJson();
  if (!event) {
    emit({});
    return;
  }
  const args = event.toolCall?.args;
  const rawPath = getArg(args, "Path", "TargetFile", "filePath");
  if (typeof rawPath !== "string" || !rawPath.trim()) {
    emit({});
    return;
  }
  const { norm, rel } = toRepoRelative(rawPath, resolveRepoRoot(event));
  const targets = [rel, norm].filter(Boolean);

  for (const t of targets) {
    if (FORBIDDEN_ENV_RE.test(t)) {
      emit({ decision: "deny", reason: `Blocked write/edit to protected env file: ${t}` });
      return;
    }
    for (const rule of FORBIDDEN_PATH_RES) {
      if (rule.re.test(t)) {
        emit({ decision: "deny", reason: `Blocked write/edit to forbidden path (${rule.label}): ${t}` });
        return;
      }
    }
  }

  if (TEST_FILE_RE.test(rel)) {
    for (const chunk of collectNewText(args)) {
      const { code } = scanJs(chunk);
      const match = code.match(WEAKENING_RE);
      if (match) {
        emit({
          decision: "deny",
          reason: `Blocked test-weakening call "${match[0].trim()}" in ${rel}`,
        });
        return;
      }
    }
  }

  emit({});
}

try {
  main();
} catch {
  emit({});
}
