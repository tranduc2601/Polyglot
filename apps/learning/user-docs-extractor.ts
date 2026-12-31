import { inflateRawSync } from "node:zlib";
import { AppError } from "../../packages/runtime/security.js";
import {
  USER_DOC_MAX_BYTES,
  USER_DOC_MAX_CHARS,
  USER_DOC_MAX_CONCURRENT_EXTRACTIONS,
  USER_DOC_MAX_DOCX_XML_BYTES,
  USER_DOC_MAX_PDF_PAGES,
  USER_DOC_MAX_ZIP_ENTRIES,
  USER_DOC_MAX_ZIP_RATIO,
  USER_DOC_MIN_PDF_CHARS,
  type UserDocUploadFormat,
} from "../../packages/contracts/user-docs.js";

const PDF_MAGIC = Buffer.from("%PDF-", "ascii");
const ZIP_LFH_SIG = 0x04034b50;
const ZIP_CDH_SIG = 0x02014b50;
const ZIP_EOCD_SIG = 0x06054b50;
const EOCD_MAX_SEARCH = 65557;
const CONTROL_CHARS_RE = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g;
const DANGEROUS_BLOCK_RE = /<(?:script|style|iframe|object|embed|svg)\b[^>]*>[\s\S]*?<\/(?:script|style|iframe|object|embed|svg)\s*>/gi;
const DANGEROUS_TAG_RE = /<\/?(?:script|style|iframe|object|embed|svg|link|meta)\b[^>]*\/?>/gi;
const DTD_OR_ENTITY_RE = /<!(?:DOCTYPE|ENTITY)\b/i;
const USER_DOC_PDF_TIMEOUT_MS = 10_000;

interface PdfPageLike {
  getTextContent: () => Promise<{ items: Array<unknown> }>;
  cleanup: () => void;
}

interface PdfProxyLike {
  numPages: number;
  getPage: (pageNumber: number) => Promise<PdfPageLike>;
  loadingTask: { destroy: () => Promise<void> };
}

export interface ExtractUserDocumentOptions {
  pdfTimeoutMs?: number;
  loadPdf?: (data: Uint8Array) => Promise<PdfProxyLike>;
}

let activeExtractions = 0;

function invalidFormat(): AppError {
  return new AppError(400, "INVALID_DOCUMENT_FORMAT", "Unsupported or invalid document format.");
}

export function resolveUploadFormat(filename: string): UserDocUploadFormat {
  const clean = filename.trim().toLowerCase();
  const dot = clean.lastIndexOf(".");
  if (dot < 0) throw invalidFormat();
  const ext = clean.slice(dot);
  if (ext === ".txt") return "txt";
  if (ext === ".md") return "md";
  if (ext === ".pdf") return "pdf";
  if (ext === ".docx") return "docx";
  throw invalidFormat();
}

export function sanitizeStudyText(raw: string): string {
  const stripped = raw
    .replace(/\r\n?/g, "\n")
    .replace(CONTROL_CHARS_RE, "")
    .replace(DANGEROUS_BLOCK_RE, " ")
    .replace(DANGEROUS_TAG_RE, " ")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
  return stripped.length > USER_DOC_MAX_CHARS ? stripped.slice(0, USER_DOC_MAX_CHARS).trim() : stripped;
}

function decodeUtf8Strict(bytes: Buffer): string {
  if (bytes.includes(0)) throw invalidFormat();
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    throw invalidFormat();
  }
}

function decodeXmlEntities(input: string): string {
  return input
    .replace(/&#x([0-9a-fA-F]{1,6});/g, (_m, hex: string) => {
      const code = Number.parseInt(hex, 16);
      if (code < 0x20 && code !== 0x09 && code !== 0x0a && code !== 0x0d) return "";
      if (code > 0x10ffff || (code >= 0xd800 && code <= 0xdfff)) return "";
      return String.fromCodePoint(code);
    })
    .replace(/&#([0-9]{1,7});/g, (_m, dec: string) => {
      const code = Number.parseInt(dec, 10);
      if (code < 0x20 && code !== 0x09 && code !== 0x0a && code !== 0x0d) return "";
      if (code > 0x10ffff || (code >= 0xd800 && code <= 0xdfff)) return "";
      return String.fromCodePoint(code);
    })
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, "&");
}

function findEocdOffset(buf: Buffer): number {
  const minOffset = Math.max(0, buf.length - EOCD_MAX_SEARCH);
  for (let i = buf.length - 22; i >= minOffset; i--) {
    if (buf.readUInt32LE(i) === ZIP_EOCD_SIG) {
      const commentLen = buf.readUInt16LE(i + 20);
      if (i + 22 + commentLen === buf.length) return i;
    }
  }
  return -1;
}

function readDocxDocumentXml(buf: Buffer): string {
  if (buf.length < 22 || buf.readUInt32LE(0) !== ZIP_LFH_SIG) throw invalidFormat();
  const eocdOffset = findEocdOffset(buf);
  if (eocdOffset < 0) throw invalidFormat();

  const diskNo = buf.readUInt16LE(eocdOffset + 4);
  const cdDisk = buf.readUInt16LE(eocdOffset + 6);
  const totalEntries = buf.readUInt16LE(eocdOffset + 10);
  const cdSize = buf.readUInt32LE(eocdOffset + 12);
  const cdOffset = buf.readUInt32LE(eocdOffset + 16);
  if (
    diskNo !== 0 ||
    cdDisk !== 0 ||
    totalEntries === 0 ||
    totalEntries > USER_DOC_MAX_ZIP_ENTRIES ||
    cdOffset + cdSize > eocdOffset
  ) {
    throw invalidFormat();
  }

  let cursor = cdOffset;
  let target: {
    flags: number;
    method: number;
    compressedSize: number;
    uncompressedSize: number;
    localHeaderOffset: number;
  } | null = null;

  for (let i = 0; i < totalEntries; i++) {
    if (cursor + 46 > cdOffset + cdSize) throw invalidFormat();
    if (buf.readUInt32LE(cursor) !== ZIP_CDH_SIG) throw invalidFormat();
    const flags = buf.readUInt16LE(cursor + 8);
    const method = buf.readUInt16LE(cursor + 10);
    const compressedSize = buf.readUInt32LE(cursor + 20);
    const uncompressedSize = buf.readUInt32LE(cursor + 24);
    const nameLen = buf.readUInt16LE(cursor + 28);
    const extraLen = buf.readUInt16LE(cursor + 30);
    const commentLen = buf.readUInt16LE(cursor + 32);
    const localHeaderOffset = buf.readUInt32LE(cursor + 42);
    const nameEnd = cursor + 46 + nameLen;
    const entryEnd = nameEnd + extraLen + commentLen;
    if (entryEnd > cdOffset + cdSize) throw invalidFormat();
    const name = buf.subarray(cursor + 46, nameEnd).toString("utf8");
    if (name === "word/document.xml") {
      if (target) throw invalidFormat();
      target = { flags, method, compressedSize, uncompressedSize, localHeaderOffset };
    }
    cursor = entryEnd;
  }

  if (!target) throw invalidFormat();
  if ((target.flags & 0x01) !== 0) throw invalidFormat();
  if (target.compressedSize === 0 || target.uncompressedSize > USER_DOC_MAX_DOCX_XML_BYTES) {
    throw invalidFormat();
  }
  if (target.uncompressedSize > target.compressedSize * USER_DOC_MAX_ZIP_RATIO) {
    throw invalidFormat();
  }

  const lh = target.localHeaderOffset;
  if (lh + 30 > buf.length || buf.readUInt32LE(lh) !== ZIP_LFH_SIG) throw invalidFormat();
  const lhFlags = buf.readUInt16LE(lh + 6);
  const lhMethod = buf.readUInt16LE(lh + 8);
  if ((lhFlags & 0x01) !== 0 || lhMethod !== target.method) throw invalidFormat();
  const lhNameLen = buf.readUInt16LE(lh + 26);
  const lhExtraLen = buf.readUInt16LE(lh + 28);
  const dataStart = lh + 30 + lhNameLen + lhExtraLen;
  const dataEnd = dataStart + target.compressedSize;
  if (dataEnd > buf.length) throw invalidFormat();

  const compressedSlice = buf.subarray(dataStart, dataEnd);
  let xmlBuf: Buffer;
  if (target.method === 0) {
    if (compressedSlice.byteLength > USER_DOC_MAX_DOCX_XML_BYTES) throw invalidFormat();
    xmlBuf = compressedSlice;
  } else if (target.method === 8) {
    try {
      xmlBuf = inflateRawSync(compressedSlice, { maxOutputLength: USER_DOC_MAX_DOCX_XML_BYTES });
    } catch {
      throw invalidFormat();
    }
  } else {
    throw invalidFormat();
  }

  if (xmlBuf.byteLength === 0 || xmlBuf.byteLength > USER_DOC_MAX_DOCX_XML_BYTES) {
    throw invalidFormat();
  }
  if (xmlBuf.byteLength > target.compressedSize * USER_DOC_MAX_ZIP_RATIO) {
    throw invalidFormat();
  }
  return decodeUtf8Strict(xmlBuf);
}

function extractDocxText(buf: Buffer): string {
  const xml = readDocxDocumentXml(buf);
  if (DTD_OR_ENTITY_RE.test(xml)) throw invalidFormat();
  const withBreaks = xml
    .replace(/<w:tab\b[^>]*\/?>/gi, " ")
    .replace(/<w:(?:br|cr)\b[^>]*\/?>/gi, "\n")
    .replace(/<\/w:p\s*>/gi, "\n");
  const withoutTags = withBreaks.replace(/<[^>]*>/g, "");
  return sanitizeStudyText(decodeXmlEntities(withoutTags));
}

async function extractPdfText(buf: Buffer, options?: ExtractUserDocumentOptions): Promise<string> {
  if (buf.length < 5 || !buf.subarray(0, 5).equals(PDF_MAGIC)) throw invalidFormat();
  const timeoutMs = Math.max(1, options?.pdfTimeoutMs ?? USER_DOC_PDF_TIMEOUT_MS);
  let timer: ReturnType<typeof setTimeout> | undefined;
  let timedOut = false;
  const deadline = new Promise<never>((_resolve, reject) => {
    timer = setTimeout(() => {
      timedOut = true;
      reject(new AppError(422, "DOCUMENT_NO_EXTRACTABLE_TEXT", "PDF extraction timed out."));
    }, timeoutMs);
    timer.unref?.();
  });
  const loader =
    options?.loadPdf ??
    (async (data: Uint8Array): Promise<PdfProxyLike> => {
      const { getDocumentProxy } = await import("unpdf");
      return (await getDocumentProxy(data)) as unknown as PdfProxyLike;
    });
  let pdf: PdfProxyLike | undefined;
  try {
    const loadPromise = loader(new Uint8Array(buf));
    loadPromise.then(
      (loaded) => {
        if (timedOut) {
          void loaded.loadingTask.destroy().catch(() => {});
        }
      },
      () => {},
    );
    try {
      pdf = await Promise.race([loadPromise, deadline]);
    } catch (err) {
      if (err instanceof AppError) throw err;
      throw invalidFormat();
    }
    const pageLimit = Math.min(pdf.numPages, USER_DOC_MAX_PDF_PAGES);
    const parts: string[] = [];
    let accLen = 0;
    for (let pageNum = 1; pageNum <= pageLimit; pageNum++) {
      const page = await Promise.race([pdf.getPage(pageNum), deadline]);
      try {
        const content = await Promise.race([page.getTextContent(), deadline]);
        const lines: string[] = [];
        for (const item of content.items) {
          if (item && typeof item === "object" && "str" in item && typeof item.str === "string" && item.str.length > 0) {
            lines.push(item.str);
            if ("hasEOL" in item && item.hasEOL) lines.push("\n");
          }
        }
        const joined = lines.join(" ").replace(/ \n /g, "\n").trim();
        if (joined) {
          parts.push(joined);
          accLen += joined.length + 2;
        }
      } finally {
        page.cleanup();
      }
      if (accLen >= USER_DOC_MAX_CHARS) break;
    }
    const cleaned = sanitizeStudyText(parts.join("\n\n"));
    const meaningfulCount = cleaned.replace(/\s+/g, "").length;
    if (meaningfulCount < USER_DOC_MIN_PDF_CHARS) {
      throw new AppError(
        422,
        "DOCUMENT_NO_EXTRACTABLE_TEXT",
        "No extractable text found in PDF.",
      );
    }
    return cleaned;
  } finally {
    if (timer !== undefined) clearTimeout(timer);
    if (pdf) {
      await pdf.loadingTask.destroy().catch(() => {});
    }
  }
}

export async function extractUserDocumentText(
  bytes: Buffer,
  filename: string,
  options?: ExtractUserDocumentOptions,
): Promise<{ format: UserDocUploadFormat; text: string }> {
  if (bytes.byteLength === 0) throw invalidFormat();
  if (bytes.byteLength > USER_DOC_MAX_BYTES) {
    throw new AppError(413, "PAYLOAD_TOO_LARGE", "Request body exceeds the route limit.");
  }
  const format = resolveUploadFormat(filename);
  if (activeExtractions >= USER_DOC_MAX_CONCURRENT_EXTRACTIONS) {
    throw new AppError(429, "USER_DOC_BUSY", "Document extraction is busy. Please retry.");
  }
  activeExtractions++;
  try {
    let text: string;
    if (format === "pdf") {
      text = await extractPdfText(bytes, options);
    } else if (format === "docx") {
      text = extractDocxText(bytes);
      if (text.replace(/\s+/g, "").length === 0) {
        throw new AppError(
          422,
          "DOCUMENT_NO_EXTRACTABLE_TEXT",
          "No extractable text found in document.",
        );
      }
    } else {
      text = sanitizeStudyText(decodeUtf8Strict(bytes));
      if (text.replace(/\s+/g, "").length === 0) {
        throw new AppError(
          422,
          "DOCUMENT_NO_EXTRACTABLE_TEXT",
          "No extractable text found in document.",
        );
      }
    }
    return { format, text };
  } finally {
    activeExtractions--;
  }
}
