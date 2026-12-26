import type { VaultResource } from "../../../packages/contracts/vault.js";

export interface VaultPillarText {
  name: Record<string, string>;
  desc: Record<string, string>;
}

function titleFromSourcePath(sourcePath: string): string {
  const base = sourcePath
    .replaceAll("\\", "/")
    .split("/")
    .pop()
    ?.replace(/\.md$/i, "")
    .replace(/^(?:master|testbank)-/i, "")
    .trim();
  if (!base) return "";
  return base
    .split(/[-_]+/)
    .filter(Boolean)
    .map((word) => {
      if (
        /^(?:ai|llm|c2|c1|b2|b1|a2|a1|hsk\d*|vstep|ielts|cdw|sot|qahe|qed|adbs|qaoa|aqc|amoc|dna|adna|3d|2d|1t|mzm|fqah|eot|gabi|petm)$/i.test(
          word,
        )
      ) {
        return word.toUpperCase();
      }
      if (/^tas2$/i.test(word)) return "TaS2";
      if (/^ruo2$/i.test(word)) return "RuO2";
      if (/^cd3as2$/i.test(word)) return "Cd3As2";
      if (/^na3bi$/i.test(word)) return "Na3Bi";
      return word.charAt(0).toUpperCase() + word.slice(1);
    })
    .join(" ");
}

const LEADING_DECORATIVE_RE =
  /^(?:[\s\u25A0-\u25FF\u2600-\u27BF\uFE0E\uFE0F\u200D•·▪▫■□◆◇●○▸▹►★☆]+|\p{Extended_Pictographic})+/u;
const INLINE_BOX_GLYPH_RE = /[\u25A0-\u25FF\uFE0E\uFE0F]+/g;

export function stripLeadingDecorativeSymbols(text: string): string {
  return text
    .replace(LEADING_DECORATIVE_RE, "")
    .replace(INLINE_BOX_GLYPH_RE, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function formatVaultDisplayTitle(
  resource: Pick<VaultResource, "title" | "sourcePath" | "level">,
  pillar?: VaultPillarText,
  locale = "en",
): string {
  const cleaned = stripLeadingDecorativeSymbols(
    resource.title
      .replace(/\[PROVENANCE:[^\]]*\]/gi, "")
      .replace(/\((?:MONOGRAPH\s+|CORPUS\s+|VOLUME\s*)?METADATA\)|\(Provenance\s*&\s*Metadata\)/gi, "")
      .replace(/\((?:CYCLE\s*\d+\s*[-–—]\s*DOSSIER\s*\d+|DOSSIER\s*\d+\s*[-–—]\s*CYCLE\s*\d+)\)/gi, "")
      .replace(/THÔNG\s+TIN\s+(?:ĐỊNH\s+DANH\s+VĂN\s+BẢN|CHUYÊN\s+KHẢO|TẬP\s+NGỮ\s+LIỆU)\s*(?:\(\s*(?:VOLUME|CORPUS)\s*\d*\s*\))?/gi, "")
      .replace(/(?:\d+\.\s*)?Bản\s+Quyền\s*&\s*Định\s+Danh\s+Tài\s+Liệu/gi, "")
      .replace(
        /(?:Document\s+ID|Monograph\s+ID|Dossier\s+(?:ID|Number|Sequence(?:\s+Number)?)|Chu\s+kỳ\s+(?:nghiên\s+cứu|sản\s+xuất|thực\s+thi)|Tập\s+(?:phân\s+loại|hồ\s+sơ)|Mã\s+(?:tài\s+liệu|chuyên\s+khảo|hồ\s+sơ(?:\s+lưu\s+trữ)?))(?:\s*\([^)]*\))?\s*:\s*[^|\n]+/gi,
        "",
      )
      .replace(/\bMETADATA\b/gi, "")
      .replace(/^[\s\-–—:/|.]+|[\s\-–—:/|.]+$/g, ""),
  );

  if (cleaned.length >= 4) return cleaned;
  const derived = titleFromSourcePath(resource.sourcePath);
  if (derived.length >= 4) return derived;
  return stripLeadingDecorativeSymbols(
    pillar?.name[locale] || pillar?.name.en || resource.title,
  );
}

const PRESERVED_ACRONYMS = new Set([
  "AI", "LLM", "CEFR", "IELTS", "TOEIC", "TOEFL", "HSK", "VSTEP", "CPE", "CAE",
  "A0", "A1", "A2", "B1", "B2", "C1", "C2", "EN", "ZH", "VI", "IPA", "SRS",
  "API", "SQL", "HTTP", "HTTPS", "JSON", "STEM", "MBA", "ESG", "GDP", "NLP",
  "GPU", "CPU", "DNA", "RNA", "3D", "2D", "F0", "KV", "QED", "QAOA", "AWL",
]);

export function formatVaultCardTitleCase(title: string): string {
  const letters = title.match(/\p{L}/gu);
  if (!letters || letters.length < 12) return title;
  const upperCount = letters.filter((ch) => ch === ch.toUpperCase() && ch !== ch.toLowerCase()).length;
  if (upperCount / letters.length < 0.72) return title;
  let seenWord = false;
  return title.replace(/[\p{L}\p{N}]+/gu, (token) => {
    const upper = token.toUpperCase();
    if (PRESERVED_ACRONYMS.has(upper) || /^[A-Z]\d(?:-[A-Z]?\d)?$/.test(upper) || /^HSK\d+$/i.test(upper)) {
      seenWord = true;
      return upper;
    }
    const lower = token.toLocaleLowerCase();
    if (!seenWord) {
      seenWord = true;
      return lower.charAt(0).toLocaleUpperCase() + lower.slice(1);
    }
    return lower;
  });
}

export function formatVaultDisplayExcerpt(
  resource: Pick<VaultResource, "excerpt" | "sourcePath" | "level">,
  pillar?: VaultPillarText,
  locale = "en",
): string {
  const hadDanglingHyphen = /-\s*$/.test(resource.excerpt);
  let cleaned = resource.excerpt
    .replace(/[A-Za-z]:\\(?:[^\s`"'<>|)\]]+)/g, "")
    .replace(/TaiLieu\/[^\s|]+/gi, "")
    .replace(/\[PROVENANCE:[^\]]*\]/gi, "")
    .replace(/>\s*\[!IMPORTANT\]\s*(?:>\s*)?/gi, " ")
    .replace(/PROVENANCE\s+NOTICE\s*:\s*AI-SYNTHESIZED(?:\s*\/\s*DO\s+AI\s+TẠO)?/gi, " ")
    .replace(/Hồ\s+sơ\s+học\s+liệu\s*:/gi, " ")
    .replace(
      /(?:^|[\s|>•-])(?:Ngôn\s+ngữ|Thể\s+loại|Trình\s+độ|Thời\s+lượng\s+đọc|Nguồn\s+gốc|Định\s+dạng\s+dữ\s+liệu|Target\s+Reading\s+Time|Language|Level|ID)\s*:\s*[^|>•\n]+?(?=\s*(?:\||>|•|\s-\s*(?:ID|Language|Level|Target\s+Reading\s+Time)|Ngôn\s+ngữ\s*:|Thể\s+loại\s*:|Trình\s+độ\s*:|Thời\s+lượng\s+đọc\s*:|Nguồn\s+gốc\s*:|Mã\s+(?:tài\s+liệu|hồ\s+sơ|chuyên\s+khảo)|Định\s+dạng\s+dữ\s+liệu\s*:|Phạm\s+vi\s*:|Nguyên\s+tắc\s+biên\s+soạn\s*:|$))/gi,
      " ",
    )
    .replace(/(?:^|\s)Phạm\s+vi\s*:\s*/gi, " ")
    .replace(/(?:^|\s)Nguyên\s+tắc\s+biên\s+soạn\s*:\s*/gi, " · ")
    .replace(
      /THÔNG\s+TIN\s+(?:ĐỊNH\s+DANH\s+VĂN\s+BẢN|CHUYÊN\s+KHẢO|TẬP\s+NGỮ\s+LIỆU)\s*(?:\([^)]*\))?/gi,
      "",
    )
    .replace(
      /(?:^|\s)[-•*]?\s*(?:Dải\s+chỉ\s+mục\s+bài\s+học|Unit\s+Index\s+Range|Total\s+Academic\s+(?:Units|Learning\s+Units)\s+in\s+Volume)\s*(?:\([^)]*\))?\s*:\s*(?:UNIT\s*\d+(?:\s+(?:đến|to|-|–)\s+UNIT\s*\d+)?|\d+)?/gi,
      " ",
    )
    .replace(
      /(?:^|\s)[-•*]?\s*(?:Document\s+ID|Monograph\s+ID|Dossier\s+ID|Dossier\s+Number|Dossier\s+Sequence(?:\s+Number)?|Corpus\s+Suite\s+ID|Corpus\s+Identifier|Chu\s+kỳ\s+(?:nghiên\s+cứu|sản\s+xuất|thực\s+thi)|Cycle\s+Milestone|Tập\s+(?:phân\s+loại|hồ\s+sơ(?:\s+lưu\s+trữ)?)|Lưu\s+trữ|Mã\s+tài\s+liệu|Mã\s+chuyên\s+khảo|Mã\s+tập\s+ngữ\s+liệu|Mã\s+hồ\s+sơ(?:\s+lưu\s+trữ)?|Số\s+thứ\s+tự\s+(?:dossier|hồ\s+sơ)|Nhãn\s+xuất\s+xứ(?:\s+bắt\s+buộc)?|Ghi\s+chú\s+nguồn\s+gốc\s+xuất\s+xứ|Provenance)\s*(?:\([^)]*\))?\s*:[ \t]*(?:(?:Dossier\s*\d+|Cycle\s*\d+|\d+\s*\/\s*\d+|(?!(?:Dải|Unit|Lĩnh|Subject|Chủ|Phân|Chuyên|Tiêu|Cấp|Hậu|Trilingual|Nhãn|Ghi|Số|Chu|Mã|Tập|Dossier\s+(?:ID|Number|Sequence)|Document\s+ID|Corpus\s+(?:Suite|Identifier)|PROVENANCE|Total\s+Academic)\b)[A-Za-z0-9._/-]+)(?:\s+of\s+\d+\s*(?:\([^)]*\))?)?)?/gi,
      " ",
    )
    .replace(
      /(?:^|\s)[-•*]?\s*(?:Tiêu\s+chuẩn\s+khảo\s+thí\s+tích\s+hợp|Target\s+Competency\s+Level|Cấp\s+độ\s+(?:áp\s+dụng|khảo\s+cứu|học\s+thuật)|Định\s+dạng|Ngôn\s+ngữ\s+đối\s+chiếu|Hệ\s+ngôn\s+ngữ\s+đối\s+chiếu|Bộ\s+sưu\s+tập)\s*:\s*/gi,
      " ",
    )
    .replace(/\bMETADATA\b/gi, "")
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/!\[[^\]]*\]\([^)]+\)/g, " ")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/(?:^|\s)#{1,6}\s+/g, " ")
    .replace(/(?:\*\*([^*]+)\*\*)/g, "$1")
    .replace(/__([^_]+)__/g, "$1")
    .replace(/(?:\*([^*\n]+)\*)/g, "$1")
    .replace(/\|+/g, " ")
    .replace(/(?:^|\s)>+(?:\s|$)/g, " ")
    .replace(/---+/g, " ")
    .replace(/\s+-\s+(?=(?:Lĩnh vực|Subject|Chủ đề|Phân loại|$))/gi, " · ")
    .replace(/^[\s\-–—:/|.·>]+|[\s\-–—:/|.·>]+$/g, "")
    .replace(LEADING_DECORATIVE_RE, "")
    .replace(INLINE_BOX_GLYPH_RE, "")
    .replace(/\s+/g, " ")
    .trim();

  const domainMatch = cleaned.match(
    /(?:Lĩnh\s+vực\s+(?:chuyên\s+sâu|khoa\s+học|chuyên\s+môn)|Phân\s+loại\s+chuyên\s+ngành|Subject\s+Category|Chủ\s+đề\s+tích\s+hợp|Chuyên\s+ngành)\s*:\s*(.+)$/i,
  );
  if (domainMatch && domainMatch[1]) {
    const topic = domainMatch[1]
      .replace(/^[\s\-–—:/|.·]+|[\s\-–—:/|.·]+$/g, "")
      .trim();
    if (topic.length >= 10) cleaned = topic;
  }

  if (hadDanglingHyphen && cleaned.length >= 16 && !/[.…]$/.test(cleaned)) {
    cleaned = `${cleaned}…`;
  }
  if (cleaned.length >= 16) return cleaned;
  const fallbackDesc =
    pillar?.desc[locale] ||
    pillar?.desc.en ||
    pillar?.name[locale] ||
    pillar?.name.en ||
    "";
  return fallbackDesc ? `${fallbackDesc} (${resource.level})` : resource.level;
}

export function stripVaultReaderMetadata(
  markdown: string,
  displayTitle?: string,
): string {
  const norm = (s: string) =>
    s
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, " ")
      .trim();
  const titleNorm = displayTitle ? norm(displayTitle) : "";
  const lines = markdown.replace(/\r\n?/g, "\n").split("\n");
  const kept: string[] = [];
  let inHeaderZone = true;
  let inProvenanceQuote = false;
  let keptProseCount = 0;

  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i]!;
    const t = raw.trim();

    if (inHeaderZone && i <= 45) {
      if (!t || /^---+$/.test(t) || /^\*\*\*+$/.test(t)) {
        inProvenanceQuote = false;
        continue;
      }
      if (
        /^\[PROVENANCE:/i.test(t) ||
        /^PROVENANCE\s+NOTICE:/i.test(t) ||
        /^>\s*\[!(?:IMPORTANT|NOTE|WARNING)\]/i.test(t) ||
        /^>\s*PROVENANCE\s+NOTICE/i.test(t)
      ) {
        inProvenanceQuote = t.startsWith(">");
        continue;
      }
      if (inProvenanceQuote && /^>\s*/u.test(t)) {
        continue;
      }
      inProvenanceQuote = false;

      if (/^>\s*$/u.test(t)) continue;

      if (
        /^#{1,4}\s*(?:THÔNG TIN ĐỊNH DANH VĂN BẢN|PROVENANCE|METADATA|BẢN QUYỀN|IDENTIFICATION)/i.test(
          t,
        )
      ) {
        continue;
      }
      if (
        /^#{1,4}\s*(?:ACADEMIC MONOGRAPH|MONOGRAPH|学术专著|CHUYÊN KHẢO|DOSSIER)\s*[:：]/i.test(
          t,
        ) ||
        /^(?:\*{1,2})?(?:ACADEMIC MONOGRAPH|学术专著)\s*[:：]/i.test(t)
      ) {
        continue;
      }
      if (/^#+\s+/.test(t) && titleNorm && norm(t.replace(/^#+\s+/, "")) === titleNorm) {
        continue;
      }
      if (
        /^[-*•]?\s*\*?\*?(?:Document ID|Monograph ID|Dossier ID|Dossier Number|Dossier Sequence|Corpus Suite ID|Corpus Identifier|Cycle(?:\s+Milestone)?|Chu kỳ|Mã tài liệu|Mã chuyên khảo|Mã hồ sơ|Tập hồ sơ|Tập phân loại|Phân loại|Nhãn kiểm định|Định danh|Nguồn tài liệu|Source Path|File Path|Master File|Authoring Pipeline|Trạng thái kiểm định)\*?\*?\s*:/i.test(
          t,
        ) ||
        /\bMONO-[A-Z0-9_-]+\b/.test(t) ||
        /\bTaiLieu\/master-[^\s)]+/i.test(t) ||
        /\bmaster-[a-z0-9_-]+\.md\b/i.test(t)
      ) {
        continue;
      }
      if (
        /^#{1,3}\s+(?:1\.|I\.|PART\s+1\b|PHẦN\s+1\b|CHƯƠNG\s+1\b|ABSTRACT\b|TÓM TẮT\b|GIỚI THIỆU\b|INTRODUCTION\b|EXECUTIVE SUMMARY\b)/i.test(
          t,
        )
      ) {
        inHeaderZone = false;
      } else {
        keptProseCount += 1;
        if (keptProseCount >= 3) {
          inHeaderZone = false;
        }
      }
    }
    kept.push(raw);
  }

  return kept.join("\n").trim() || markdown.trim();
}
