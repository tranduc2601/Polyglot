import {
  vaultQualityTiers,
  type VaultCategory,
  type VaultLevel,
  type VaultQualityTier,
  type VaultResource,
} from "../../../packages/contracts/vault.js";

const ANSWER_KEY_HEADING =
  /^(?:(?:section|part|phần)\s*5\b|(?:fifth\s+part|第五部分)\b|(?:\d+[.):]\s*)?(?:(?:section|part|phần)\s*\d*\s*[:\-–.]?\s*)?(?:(?:comprehensive|analytical|detailed)\s+)?(?:(?:reading|listening)\s+comprehension\s+)?(?:answer\s*key|answers?\s*(?:&|and)?\s*(?:explanations?|rationales?)|bảng\s*(?:tra\s*cứu\s*)?đáp\s*án|đáp\s*án(?:\s*(?:phân\s*tích|và|giải\s*thích|\())?|giải\s*thích\s*đáp\s*án|câu\s*hỏi\s*\d+\s*:\s*đáp\s*án\s*đúng|bài\s*(?:luận|viết)\s*mẫu|bài\s*mẫu(?:\s*(?:tham\s*khảo|chuẩn))?|(?:benchmark|exemplary|candidate)\s+(?:band\s*\d+\s+)?model\s+(?:essay|defense|answer|solution)|model\s*(?:defense|answer|solution)(?:\s*response)?|sample\s*(?:high-scoring\s*)?(?:answer|response)|band\s*\d+(?:\.\d+)?\s*exemplar\s+response|phân\s*tích\s*chuyên\s*gia\s*\(model\s*answer\)|(?:band\s*\d+\s+)?(?:scoring|assessment)\s*(?:rubric|key)|tiêu\s*chí\s*chấm\s*điểm|rubric|transcript\s*&\s*key)\b|(?:.*?(?:参考答案|标准答案|答案与解析|参考范文|详尽解析答案|\((?:analytical\s+answer\s+key|mcq\s+answer\s+key|model\s+answer|benchmark\s+model\s+essay)[^)]*\))))/i;

const WINDOWS_PATH_RE = /[A-Za-z]:\\(?:[^\s`"'<>|)\]]+)/g;
const HEADING_LINE_RE = /^ {0,3}(#{1,6})\s+(.+?)\s*$/;
const HEADING_STRIP_RE = /[*_`]/g;
const INLINE_CORRECT_TAG_RE = /\s*[([]\s*(?:ĐÚNG|CORRECT(?:\s+ANSWER)?)\s*[)\]]/gi;
const EXAM_ANSWER_KEY_SINGLE_LINE_RE =
  /^[ \t>*+-]*(?:\d+[.)][ \t>*+-]+)?[*_]{0,3}(?:correct[ \t]*answer|answer[ \t]*key|answer|ans|solution|key|đáp[ \t]*án(?:[ \t]*đúng)?|lời[ \t]*giải|正确答案|标准答案|答案)[*_]{0,3}[ \t]*[:：].*$/iu;
const EXAM_ANSWER_KEY_LINE_RE =
  /^[ \t>*+-]*(?:\d+[.)][ \t>*+-]+)?[*_]{0,3}(?:correct[ \t]*answer|answer[ \t]*key|answer|ans|solution|key|đáp[ \t]*án(?:[ \t]*đúng)?|lời[ \t]*giải|正确答案|标准答案|答案)[*_]{0,3}[ \t]*[:：].*$/gimu;

const EXCLUDED_VAULT_FILE_RE =
  /(?:^|\/)(?:content-research-progress\.md|[^/]*progress[^/]*\.md|readme[^/]*\.md|_meta[^/]*\.md|bookshelf_map\.md|00[-_]index\.md|human_spotcheck\.md|progress_all\.txt)$/iu;
const EXCLUDED_VAULT_PATH_RE = new RegExp(
  "(?:^|/)(?:01_raw_mirror|02_bookshelf|_control|_logs)/",
  "iu",
);
const INTERNAL_TRACKER_RE =
  /(?:PERPETUAL\s+GOAL\s+ACTIVE|Chế\s*độ\s*vận\s*hành:\s*\/goal)/iu;

const QUANTUM_SCIENCE_RE =
  /quantum|luong tu|cosmo|astro|space|universe|vu tru|biomed|y sinh|energy|nang luong|paleo|paleoclimat|climate|holocene|pleistocene|quaternary|glaci|8\.2-?ka|agassiz|oceanograph|atmospher|teleconnection|meltwater|neolithic|anatolia|ecolog|geoarchaeolog|homo|archae|isotope|tectonic|sediment|qubit|topolog|superconduc|photonic|plasmon|graphene|perovskite|spintronic|neuromorphic|spin|dna|crispr|oncology|cardio|virolog|immunolog|geolog|physics|vat ly|dirac|semimetal|chiral|cdw|tas2|charge density|mott|hydrodynamic|fermion|kinetics|dong hoc|aerodynamic|aviation|aerospace|condensed matter|battery|lithium|photovoltaic|propulsion|orbital|satellite/;
const TECH_SEMI_RE =
  /semiconductor|ban dan|llm|neural|artificial|robot|cyber|transistor|lithography|materials corpus|software|cryptograph|compiler|distributed|kubernetes|silicon|wafer|asic|fpga|gpu|tensor/;
const BUS_LAW_RE =
  /\b(?:business|finance|law|logistics|trade)\b|kinh te|tai chinh|luat|supply.chain|doanh nghiep|thuong mai|macroeconom|monetary|central bank|fiscal|antitrust|arbitration|treaty|jurisdiction|bankruptcy|derivatives|valuation|tariff|maritime/;
const EXAM_BANK_RE = /\b(?:exam|testbank|ielts|cpe|vstep)\b|de thi|viva voce/;
const ADVANCED_LEVEL_RE =
  /viva voce|chuyen gia|expert|theoretical|monograph|luan an|nguyen ly|dong hoc|kinetics|dirac|semimetal|quantum|chiral|holocene|paleoclimat|oceanograph|neolithic|advanced|chuyen sau|hoc thuat/;
const BEGINNER_LEVEL_RE =
  /\b(?:a1|a2|beginner|basics|greetings|foundation)\b|so cap|nhap mon|co ban|chao hoi|hang ngay|nen tang/;

const SUBSCRIPT_DIGITS: Record<string, string> = {
  "0": "₀",
  "1": "₁",
  "2": "₂",
  "3": "₃",
  "4": "₄",
  "5": "₅",
  "6": "₆",
  "7": "₇",
  "8": "₈",
  "9": "₉",
};

const SUPERSCRIPT_DIGITS: Record<string, string> = {
  "0": "⁰",
  "1": "¹",
  "2": "²",
  "3": "³",
  "4": "⁴",
  "5": "⁵",
  "6": "⁶",
  "7": "⁷",
  "8": "⁸",
  "9": "⁹",
};

type FenceLine = {
  pos: number;
  ch: number;
  len: number;
  canClose: boolean;
};

function parseFenceLine(
  text: string,
  start: number,
  end: number,
): FenceLine | null {
  let i = start;
  let spaces = 0;
  while (i < end && spaces < 3 && text.charCodeAt(i) === 32) {
    i++;
    spaces++;
  }
  if (i + 2 >= end) return null;
  const ch = text.charCodeAt(i);
  if (ch !== 96 && ch !== 126) return null;
  let count = 0;
  while (i + count < end && text.charCodeAt(i + count) === ch) count++;
  if (count < 3) return null;
  let j = i + count;
  let hasNonSpace = false;
  while (j < end) {
    const c = text.charCodeAt(j);
    if (ch === 96 && c === 96) return null;
    if (c !== 32 && c !== 9) hasNonSpace = true;
    j++;
  }
  return { pos: start, ch, len: count, canClose: !hasNonSpace };
}

function collectPairedFenceRanges(text: string): Map<number, number> | null {
  if (!text.includes("```") && !text.includes("~~~")) return null;
  const fences: FenceLine[] = [];
  let pos = 0;
  const len = text.length;
  while (pos <= len) {
    let nl = text.indexOf("\n", pos);
    if (nl === -1) nl = len;
    const f = parseFenceLine(text, pos, nl);
    if (f) fences.push(f);
    if (nl === len) break;
    pos = nl + 1;
  }
  if (fences.length < 2) return null;
  const n = fences.length;
  const maxCloseTick = new Int32Array(n + 1);
  const maxCloseTilde = new Int32Array(n + 1);
  for (let i = n - 1; i >= 0; i--) {
    const f = fences[i]!;
    maxCloseTick[i] =
      f.ch === 96 && f.canClose
        ? Math.max(f.len, maxCloseTick[i + 1]!)
        : maxCloseTick[i + 1]!;
    maxCloseTilde[i] =
      f.ch === 126 && f.canClose
        ? Math.max(f.len, maxCloseTilde[i + 1]!)
        : maxCloseTilde[i + 1]!;
  }
  const paired = new Map<number, number>();
  for (let i = 0; i < n; i++) {
    const open = fences[i]!;
    const maxAfter =
      open.ch === 96 ? maxCloseTick[i + 1]! : maxCloseTilde[i + 1]!;
    if (maxAfter < open.len) continue;
    for (let j = i + 1; j < n; j++) {
      const cand = fences[j]!;
      if (cand.ch === open.ch && cand.canClose && cand.len >= open.len) {
        paired.set(open.pos, cand.pos);
        i = j;
        break;
      }
    }
  }
  return paired.size > 0 ? paired : null;
}

function normalizeLineNfc(line: string): string {
  for (let i = 0; i < line.length; i++) {
    if (line.charCodeAt(i) > 127) return line.normalize("NFC");
  }
  return line;
}

function couldBeAnswerKeyLine(text: string, start: number, end: number): boolean {
  let i = start;
  while (i < end) {
    const c = text.charCodeAt(i);
    if (c === 32 || c === 9 || c === 62 || c === 42 || c === 45 || c === 43 || c === 95) i++;
    else break;
  }
  if (i < end && text.charCodeAt(i) >= 48 && text.charCodeAt(i) <= 57) {
    let d = i;
    while (d < end && text.charCodeAt(d) >= 48 && text.charCodeAt(d) <= 57) d++;
    if (d < end && (text.charCodeAt(d) === 46 || text.charCodeAt(d) === 41)) {
      i = d + 1;
      while (i < end) {
        const c = text.charCodeAt(i);
        if (c === 32 || c === 9 || c === 62 || c === 42 || c === 45 || c === 43 || c === 95) i++;
        else break;
      }
    }
  }
  if (i >= end) return false;
  const c = text.charCodeAt(i);
  return (
    c === 99 ||
    c === 67 ||
    c === 97 ||
    c === 65 ||
    c === 115 ||
    c === 83 ||
    c === 107 ||
    c === 75 ||
    c === 273 ||
    c === 272 ||
    c === 108 ||
    c === 76 ||
    c === 27491 ||
    c === 26631 ||
    c === 31572
  );
}

function lineHasColon(text: string, start: number, end: number): boolean {
  for (let i = start; i < end; i++) {
    const c = text.charCodeAt(i);
    if (c === 58 || c === 65306) return true;
  }
  return false;
}

export function sanitizeVaultMarkdown(
  markdown: string,
  category: string,
): string {
  const scrubbedPaths = markdown.includes(":\\")
    ? markdown.replace(WINDOWS_PATH_RE, "[redacted-path]")
    : markdown;
  if (category !== "exam-testbank") return scrubbedPaths;

  const normalized = scrubbedPaths.includes("\r")
    ? scrubbedPaths.replace(/\r\n?/g, "\n")
    : scrubbedPaths;
  const pairedFences = collectPairedFenceRanges(normalized);
  const chunks: string[] = [];
  let chunkStart = 0;
  let skipHeadingLevel = 0;
  let activeFenceClosePos = -1;
  let pos = 0;
  const len = normalized.length;

  while (pos <= len) {
    let nl = normalized.indexOf("\n", pos);
    if (nl === -1) nl = len;
    const nextPos = nl < len ? nl + 1 : len + 1;

    if (activeFenceClosePos === -1 && pairedFences) {
      const closePos = pairedFences.get(pos);
      if (closePos !== undefined) activeFenceClosePos = closePos;
    } else if (activeFenceClosePos === pos) {
      activeFenceClosePos = -1;
    }
    const inCodeFence = activeFenceClosePos !== -1;

    let dropLine = skipHeadingLevel > 0;
    let replaceLine = false;

    if (!inCodeFence && pos < nl) {
      let hPos = pos;
      let spaces = 0;
      while (hPos < nl && spaces < 3 && normalized.charCodeAt(hPos) === 32) {
        hPos++;
        spaces++;
      }
      if (hPos < nl && normalized.charCodeAt(hPos) === 35) {
        const line = normalized.slice(pos, nl);
        const heading = HEADING_LINE_RE.exec(line);
        if (heading) {
          const level = heading[1]!.length;
          const headingText = normalizeLineNfc(
            heading[2]!.replace(HEADING_STRIP_RE, "").trim(),
          );
          if (skipHeadingLevel > 0 && level <= skipHeadingLevel) {
            skipHeadingLevel = 0;
            dropLine = false;
          }
          if (skipHeadingLevel === 0 && ANSWER_KEY_HEADING.test(headingText)) {
            skipHeadingLevel = level;
            dropLine = true;
          }
        }
      }
    }

    if (!dropLine && couldBeAnswerKeyLine(normalized, pos, nl) && lineHasColon(normalized, pos, nl)) {
      const line = normalizeLineNfc(normalized.slice(pos, nl));
      if (EXAM_ANSWER_KEY_SINGLE_LINE_RE.test(line)) {
        replaceLine = true;
      }
    }

    if (dropLine || replaceLine) {
      if (pos > chunkStart) {
        chunks.push(normalized.slice(chunkStart, pos));
      }
      if (replaceLine) {
        chunks.push(nl < len ? "[Redacted Answer Key]\n" : "[Redacted Answer Key]");
      }
      chunkStart = nextPos;
    }

    if (nl === len) break;
    pos = nl + 1;
  }

  if (chunkStart <= len) {
    chunks.push(normalized.slice(chunkStart));
  }

  let joined = chunks.length === 1 ? chunks[0]! : chunks.join("");
  if (joined.endsWith("\n") && !normalized.endsWith("\n")) {
    joined = joined.slice(0, -1);
  }
  const stripped =
    joined.includes("(") || joined.includes("[")
      ? joined.replace(INLINE_CORRECT_TAG_RE, "")
      : joined;
  return stripped.trim();
}

export function isExcludedVaultItem(item: {
  sourcePath: string;
  title: string;
  excerpt: string;
}): boolean {
  const pathNorm = item.sourcePath.replaceAll("\\", "/").trim();
  if (EXCLUDED_VAULT_FILE_RE.test(pathNorm)) return true;
  if (EXCLUDED_VAULT_PATH_RE.test(pathNorm)) return true;
  if (
    INTERNAL_TRACKER_RE.test(item.title) ||
    INTERNAL_TRACKER_RE.test(item.excerpt)
  )
    return true;
  return false;
}

export function sanitizeVaultExcerpt(raw: string, category?: string): string {
  if (!raw) return "";
  let text =
    category === "exam-testbank"
      ? raw
          .normalize("NFC")
          .replace(EXAM_ANSWER_KEY_LINE_RE, "[Redacted Answer Key]")
          .replace(/\s*[([]\s*(?:ĐÚNG|CORRECT(?:\s+ANSWER)?)\s*[)\]]/gi, "")
      : raw;
  text = text
    .replace(/[A-Za-z]:\\(?:[^\s`"'<>|)\]]+)/g, "")
    .replace(/TaiLieu\/[^\s|]+/gi, "")
    .replace(/^---\s*/g, "")
    .replace(/\s+---\s+/g, " ")
    .replace(
      /(?:^|\s)[-•*]?\s*THÔNG\s+TIN\s+(?:ĐỊNH\s+DANH\s+VĂN\s+BẢN|CHUYÊN\s+KHẢO|TẬP\s+NGỮ\s+LIỆU)\s*(?:\([^)]*(?:METADATA|VOLUME|CORPUS)[^)]*\))?/gi,
      " ",
    )
    .replace(
      /(?:^|\s)[-•*]?\s*Bản\s+Quyền\s*&\s*Định\s+Danh\s+Tài\s+Liệu\s*(?:\([^)]*Metadata[^)]*\))?/gi,
      " ",
    )
    .replace(
      /(?:^|\s)[-•*]?\s*(?:Dải\s+chỉ\s+mục\s+bài\s+học|Unit\s+Index\s+Range|Total\s+Academic\s+(?:Units|Learning\s+Units)\s+in\s+Volume)\s*(?:\([^)]*\))?\s*:\s*(?:UNIT\s*\d+(?:\s+(?:đến|to|-|–)\s+UNIT\s*\d+)?|\d+)?/gi,
      " ",
    )
    .replace(
      /(?:^|\s)[-•*]?\s*(?:Document\s+ID|Monograph\s+ID|Dossier\s+ID|Corpus\s+Suite\s+ID|Corpus\s+Identifier|Tập\s+phân\s+loại|Tập\s+hồ\s+sơ(?:\s+lưu\s+trữ)?|Lưu\s+trữ|Mã\s+tài\s+liệu|Mã\s+chuyên\s+khảo|Mã\s+tập\s+ngữ\s+liệu|Mã\s+hồ\s+sơ(?:\s+lưu\s+trữ)?)\s*(?:\([^)]*\))?\s*:[ \t]*(?:(?:Dossier\s*\d+|Cycle\s*\d+|\d+\s*\/\s*\d+|(?!(?:Dải|Unit|Lĩnh|Subject|Chủ|Phân|Chuyên|Tiêu|Cấp|Hậu|Trilingual|Nhãn|Ghi|Số|Chu|Mã|Tập|Dossier\s+(?:ID|Number|Sequence)|Document\s+ID|Corpus\s+(?:Suite|Identifier)|PROVENANCE|Total\s+Academic)\b)[A-Za-z0-9._/-]+)(?:\s+of\s+\d+\s*(?:\([^)]*\))?)?)?/gi,
      " ",
    )
    .replace(
      /(?:^|\s)[-•*]?\s*(?:Dossier\s+Number|Dossier\s+Sequence(?:\s+Number)?|Số\s+thứ\s+tự\s+(?:dossier|hồ\s+sơ))\s*(?:\([^)]*\))?\s*:\s*\d+(?:\s*\/\s*\d+)?/gi,
      " ",
    )
    .replace(
      /(?:^|\s)[-•*]?\s*(?:Chu\s+kỳ\s+(?:nghiên\s+cứu|sản\s+xuất|thực\s+thi)|Cycle\s+Milestone)\s*(?:\([^)]*\))?\s*:\s*(?:Cycle\s*)?\d+\b/gi,
      " ",
    )
    .replace(
      /(?:^|\s)[-•*]?\s*(?:Nhãn\s+xuất\s+xứ(?:\s+bắt\s+buộc)?|Ghi\s+chú\s+nguồn\s+gốc\s+xuất\s+xứ|Provenance)\s*(?:\([^)]*\))?\s*:\s*/gi,
      " ",
    )
    .replace(/>\s*\[!IMPORTANT\]\s*(?:>\s*)?/gi, " ")
    .replace(/PROVENANCE\s+NOTICE\s*:\s*AI-SYNTHESIZED(?:\s*\/\s*DO\s+AI\s+TẠO)?/gi, " ")
    .replace(/\[(?:▶\s*)?PERPETUAL\s+GOAL[^\]]*\]/gi, "")
    .replace(/\[PROVENANCE:[^\]]*\]/gi, "");
  text = text
    .replace(/\|(?:\s*:?-{2,}:?\s*\|)+/g, " ")
    .replace(/\|+/g, " ")
    .replace(/(?:^|\s)[-*]\s+(?=[A-ZÀ-Ỹa-zà-ỹ0-9])/g, " ");
  text = text
    .replace(/\$\$([^$]+)\$\$/g, "$1")
    .replace(/\$([^$\n]+)\$/g, "$1")
    .replace(/\\(?:text|mathrm|mathbf|mathit|mathcal|operatorname)\{([^}]*)\}/g, "$1")
    .replace(/\bext\{([^}]*)\}/g, "$1")
    .replace(/\\frac\{([^}]*)\}\{([^}]*)\}/g, "$1/$2")
    .replace(
      /([A-Za-z])_\{?([0-9]+)\}?/g,
      (_, base: string, digits: string) =>
        `${base}${digits.replace(/[0-9]/g, (d) => SUBSCRIPT_DIGITS[d] ?? d)}`,
    )
    .replace(
      /([A-Za-z0-9])\^\{?([0-9]+)\}?/g,
      (_, base: string, digits: string) =>
        `${base}${digits.replace(/[0-9]/g, (d) => SUPERSCRIPT_DIGITS[d] ?? d)}`,
    )
    .replace(/[_^]\{([^}]*)\}/g, "$1")
    .replace(/\\approx\b/g, "≈")
    .replace(/\\([A-Za-z]+)/g, "$1")
    .replace(/\bapprox\b/g, "≈")
    .replace(/[{}]/g, "");
  const normalized = text.replace(/\s+/g, " ");
  const hadTrailingHyphen = /\p{L}-\s*$/u.test(normalized);
  const cleaned = normalized
    .replace(/^[\s\-–—/|]+|[\s\-–—/|]+$/g, "")
    .trim();
  if (hadTrailingHyphen && cleaned.length >= 16 && !/[.…]$/.test(cleaned)) {
    return `${cleaned}…`;
  }
  return cleaned;
}

export function resolveRegexCategory(
  item: VaultResource,
  normTopic: string,
): VaultCategory {
  if (
    item.category === "exam-testbank" ||
    /^testbank-/i.test(item.sourcePath.replaceAll("\\", "/").split("/").pop() ?? "")
  ) {
    return "exam-testbank";
  }
  if (/dirac|semimetal/i.test(normTopic)) {
    return "quantum-deep-science";
  }
  if (item.category !== "core-communication") return item.category;
  if (QUANTUM_SCIENCE_RE.test(normTopic)) return "quantum-deep-science";
  if (TECH_SEMI_RE.test(normTopic)) return "tech-ai-semiconductor";
  if (BUS_LAW_RE.test(normTopic)) return "business-finance-law";
  if (EXAM_BANK_RE.test(normTopic)) return "exam-testbank";
  return item.category;
}

export function categoryPriority(cat: VaultCategory): number {
  switch (cat) {
    case "quantum-deep-science":
    case "tech-ai-semiconductor":
    case "business-finance-law":
    case "exam-testbank":
      return 2;
    case "idioms-hanviet-culture":
      return 1;
    default:
      return 0;
  }
}

function inferQualityTier(
  item: VaultResource,
  category: VaultCategory,
): VaultQualityTier {
  if (item.qualityTier && vaultQualityTiers.includes(item.qualityTier)) {
    return item.qualityTier;
  }
  if (
    item.sourcePath.startsWith("graded-readers/") ||
    item.sourcePath.includes("/graded-readers/")
  ) {
    return "graded-core";
  }
  if (category === "exam-testbank" || /^testbank-/i.test(item.sourcePath)) {
    return "exam-source";
  }
  return "ai-academic-draft";
}

function estimateReadingMinutes(
  item: VaultResource,
  qualityTier: VaultQualityTier,
): number {
  if (
    typeof item.readingMinutes === "number" &&
    Number.isFinite(item.readingMinutes) &&
    item.readingMinutes >= 1
  ) {
    return Math.round(item.readingMinutes);
  }
  const lineSpan = Math.max(1, item.endLine - item.startLine + 1);
  if (qualityTier === "graded-core") {
    return Math.max(4, Math.min(12, Math.round(lineSpan / 10)));
  }
  return Math.max(3, Math.min(25, Math.round(lineSpan / 18)));
}

export function normalizeVaultCatalogItem(
  item: VaultResource,
  normTopic: string,
  resolvedCat: VaultCategory,
  siblingCategory?: VaultCategory,
  siblingAdvanced = false,
): VaultResource {
  let category: VaultCategory = resolvedCat;
  if (category === "core-communication" && siblingCategory) {
    category = siblingCategory;
  }

  let level: VaultLevel = item.level;
  let levels: VaultLevel[] = item.levels;
  if (item.inferredLevel) {
    const advancedDomains =
      category === "quantum-deep-science" ||
      category === "tech-ai-semiconductor" ||
      category === "business-finance-law" ||
      category === "exam-testbank";
    if (advancedDomains || siblingAdvanced || ADVANCED_LEVEL_RE.test(normTopic)) {
      const adv: VaultLevel =
        item.language === "zh"
          ? "HSK7-9"
          : item.language === "vi"
            ? "VSTEP1-6"
            : "C1-C2";
      level = adv;
      levels = [adv];
    } else if (!BEGINNER_LEVEL_RE.test(normTopic)) {
      const mid: VaultLevel =
        item.language === "zh"
          ? "HSK4-6"
          : item.language === "vi"
            ? "VSTEP1-6"
            : "B1-B2";
      level = mid;
      levels = [mid];
    }
  }

  const qualityTier = inferQualityTier(item, category);
  const readingMinutes = estimateReadingMinutes(item, qualityTier);
  const excerpt = sanitizeVaultExcerpt(item.excerpt, category);

  return { ...item, excerpt, category, level, levels, qualityTier, readingMinutes };
}

export function sliceLineRange(text: string, startLine: number, endLine: number): string {
  const targetStart = Math.max(1, startLine);
  const targetEnd = Math.max(targetStart, endLine);
  const len = text.length;
  let lineNo = 1;
  let pos = 0;
  let startOffset = -1;
  let endOffset = len;

  if (targetStart === 1) startOffset = 0;

  while (pos <= len) {
    const nl = text.indexOf("\n", pos);
    if (lineNo === targetEnd) {
      endOffset = nl === -1 ? len : nl;
      break;
    }
    if (nl === -1) break;
    pos = nl + 1;
    lineNo++;
    if (lineNo === targetStart) {
      startOffset = pos;
    }
  }

  if (startOffset === -1 || startOffset >= endOffset) return "";
  return text.slice(startOffset, endOffset).trim();
}
