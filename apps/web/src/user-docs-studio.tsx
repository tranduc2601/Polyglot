import React, { Suspense, lazy, useEffect, useId, useMemo, useState } from "react";
import {
  ApiError,
  createUserDocText,
  deleteUserDoc,
  getSrsDeck,
  getUserDoc,
  gradeUserDocQuiz,
  gradeUserDocWriting,
  listUserDocs,
  pushUserDocToSrs,
  reviewSrsCard,
  uploadUserDocFile,
  type DisplayError,
} from "./api.js";
import { useApp } from "./context.js";
import { Alert, Empty } from "./ui.js";
import { AppIcon } from "./app-icons.js";
import { playDialogueSpeech } from "./dialogue-speech.js";
import { SafeMarkdown } from "./safe-markdown.js";
import type { Locale } from "../../../packages/contracts/index.js";
import type { SrsCard, SrsRating } from "../../../packages/contracts/srs.js";
import {
  USER_DOC_MAX_BYTES,
  USER_DOC_MAX_DOCS_PER_USER,
  type UserDocDetail,
  type UserDocLanguageInput,
  type UserDocQuizSubmitResult,
  type UserDocSummary,
  type UserDocWritingSubmitResult,
} from "../../../packages/contracts/user-docs.js";

const LazyHandwriting = lazy(() =>
  import("./handwriting.js").then((m) => ({ default: m.Handwriting })),
);

const ALLOWED_EXT_RE = /\.(?:txt|md|pdf|docx)$/i;

type StudioTab = "reader" | "quiz" | "writing" | "cards";

const STUDIO_COPY: Record<
  Locale,
  {
    subtitle: string;
    quota: string;
    pasteTab: string;
    uploadTab: string;
    titleLabel: string;
    titlePlaceholder: string;
    languageLabel: string;
    langAuto: string;
    langEn: string;
    langZh: string;
    textLabel: string;
    textPlaceholder: string;
    fileLabel: string;
    chooseFileBtn: string;
    noFileChosen: string;
    createBtn: string;
    creating: string;
    empty: string;
    openBtn: string;
    backList: string;
    deleteConfirm: string;
    cancel: string;
    tabReader: string;
    tabQuiz: string;
    tabWriting: string;
    tabCards: string;
    pushAll: string;
    pushOne: string;
    pushed: string;
    submitQuiz: string;
    dictationTitle: string;
    summaryTitle: string;
    hanziTitle: string;
    submitWriting: string;
    rateAgain: string;
    rateHard: string;
    rateGood: string;
    rateEasy: string;
    guestTitle: string;
    guestBody: string;
    errTooLarge: string;
    errBadType: string;
    errScannedPdf: string;
    errLimit: string;
  }
> = {
  vi: {
    subtitle: "Dán văn bản hoặc tải tệp cá nhân để tự tạo bài đọc, trắc nghiệm, luyện viết và thẻ FSRS-5.",
    quota: "Tài liệu cá nhân",
    pasteTab: "Dán văn bản",
    uploadTab: "Tải tệp lên",
    titleLabel: "Tiêu đề tài liệu",
    titlePlaceholder: "Ví dụ: Bài đọc IELTS hoặc Ghi chú HSK...",
    languageLabel: "Ngôn ngữ tài liệu",
    langAuto: "Tự nhận diện (EN/ZH)",
    langEn: "Tiếng Anh (EN)",
    langZh: "Tiếng Trung (ZH)",
    textLabel: "Nội dung học liệu",
    textPlaceholder: "Dán đoạn văn tiếng Anh hoặc tiếng Trung để tạo bộ học tập...",
    fileLabel: "Chọn tệp (.txt, .md, .pdf, .docx · tối đa 15 MiB)",
    chooseFileBtn: "Chọn tệp từ thiết bị",
    noFileChosen: "Chưa chọn tệp nào",
    createBtn: "Tạo bộ học tập",
    creating: "Đang xử lý tài liệu...",
    empty: "Bạn chưa có tài liệu cá nhân nào. Dán văn bản hoặc tải tệp lên để bắt đầu.",
    openBtn: "Mở studio",
    backList: "Danh sách tài liệu",
    deleteConfirm: "Xác nhận xóa?",
    cancel: "Hủy",
    tabReader: "Đọc chủ động",
    tabQuiz: "Trắc nghiệm & Điền từ",
    tabWriting: "Luyện viết & Chữ Hán",
    tabCards: "Thẻ FSRS-5",
    pushAll: "Đẩy tất cả vào FSRS-5",
    pushOne: "Lưu thẻ FSRS-5",
    pushed: "Đã lưu SRS",
    submitQuiz: "Chấm điểm bài làm",
    dictationTitle: "Luyện chép chính tả",
    summaryTitle: "Tóm tắt theo từ khóa",
    hanziTitle: "Luyện nét chữ Hán",
    submitWriting: "Chấm bài viết",
    rateAgain: "Quên (1)",
    rateHard: "Khó (2)",
    rateGood: "Tốt (3)",
    rateEasy: "Dễ (4)",
    guestTitle: "Đăng nhập để dùng Tài liệu của tôi",
    guestBody: "Tài liệu cá nhân, bài chấm điểm và thẻ ôn tập FSRS-5 được lưu riêng tư trong tài khoản của bạn.",
    errTooLarge: "Tệp vượt quá giới hạn 15 MiB.",
    errBadType: "Chỉ hỗ trợ tệp .txt, .md, .pdf hoặc .docx.",
    errScannedPdf: "Không trích xuất được văn bản (có thể là PDF dạng ảnh quét). Hãy dùng tệp có lớp chữ hoặc dán văn bản trực tiếp.",
    errLimit: "Bạn đã đạt giới hạn tối đa 20 tài liệu cá nhân. Hãy xóa bớt tài liệu cũ trước khi thêm mới.",
  },
  en: {
    subtitle: "Paste text or upload your own study file to build active reading, quizzes, writing practice, and FSRS-5 cards.",
    quota: "Personal documents",
    pasteTab: "Paste text",
    uploadTab: "Upload file",
    titleLabel: "Document title",
    titlePlaceholder: "e.g. Urban Ecology Notes...",
    languageLabel: "Document language",
    langAuto: "Auto-detect (EN/ZH)",
    langEn: "English (EN)",
    langZh: "Chinese (ZH)",
    textLabel: "Study text",
    textPlaceholder: "Paste an English or Chinese passage to generate a study pack...",
    fileLabel: "Choose file (.txt, .md, .pdf, .docx · max 15 MiB)",
    chooseFileBtn: "Select file from device",
    noFileChosen: "No file selected",
    createBtn: "Build study pack",
    creating: "Building study pack...",
    empty: "You have no personal documents yet. Paste text or upload a file to get started.",
    openBtn: "Open studio",
    backList: "All my docs",
    deleteConfirm: "Confirm delete?",
    cancel: "Cancel",
    tabReader: "Active Reader",
    tabQuiz: "Quiz & Cloze",
    tabWriting: "Writing & Hanzi",
    tabCards: "FSRS-5 Cards",
    pushAll: "Push all to FSRS-5",
    pushOne: "Push to FSRS-5",
    pushed: "In FSRS-5",
    submitQuiz: "Grade quiz",
    dictationTitle: "Dictation practice",
    summaryTitle: "Keyword-guided summary",
    hanziTitle: "Hanzi stroke practice",
    submitWriting: "Grade writing",
    rateAgain: "Again (1)",
    rateHard: "Hard (2)",
    rateGood: "Good (3)",
    rateEasy: "Easy (4)",
    guestTitle: "Sign in to use My Docs Studio",
    guestBody: "Personal documents, graded exercises, and FSRS-5 cards are stored privately in your account.",
    errTooLarge: "File exceeds the 15 MiB limit.",
    errBadType: "Only .txt, .md, .pdf, or .docx files are supported.",
    errScannedPdf: "No extractable text found (possibly a scanned image PDF). Use a text-based file or paste text directly.",
    errLimit: "You reached the 20-document limit. Delete an older document before adding a new one.",
  },
  zh: {
    subtitle: "粘贴文本或上传个人文档，自动生成精读、测验、书写练习与 FSRS-5 记忆卡。",
    quota: "个人文档",
    pasteTab: "粘贴文本",
    uploadTab: "上传文件",
    titleLabel: "文档标题",
    titlePlaceholder: "例如：阅读笔记或课文...",
    languageLabel: "文档语言",
    langAuto: "自动识别 (英/中)",
    langEn: "英语 (EN)",
    langZh: "中文 (ZH)",
    textLabel: "学习文本",
    textPlaceholder: "粘贴英文或中文段落以生成学习包...",
    fileLabel: "选择文件 (.txt, .md, .pdf, .docx · 最大 15 MiB)",
    chooseFileBtn: "从设备选择文件",
    noFileChosen: "尚未选择文件",
    createBtn: "生成学习包",
    creating: "正在生成学习包...",
    empty: "您还没有个人文档。粘贴文本或上传文件即可开始。",
    openBtn: "打开工作室",
    backList: "返回文档列表",
    deleteConfirm: "确认删除？",
    cancel: "取消",
    tabReader: "主动精读",
    tabQuiz: "测验与填空",
    tabWriting: "书写与汉字",
    tabCards: "FSRS-5 记忆卡",
    pushAll: "全部加入 FSRS-5",
    pushOne: "加入 FSRS-5",
    pushed: "已入 SRS",
    submitQuiz: "提交评分",
    dictationTitle: "听写练习",
    summaryTitle: "关键词摘要写作",
    hanziTitle: "汉字笔顺练习",
    submitWriting: "评分",
    rateAgain: "重来 (1)",
    rateHard: "困难 (2)",
    rateGood: "良好 (3)",
    rateEasy: "简单 (4)",
    guestTitle: "登录以使用我的资料工作室",
    guestBody: "个人文档、评分练习与 FSRS-5 记忆卡均私密保存在您的账户中。",
    errTooLarge: "文件超过 15 MiB 限制。",
    errBadType: "仅支持 .txt、.md、.pdf 或 .docx 文件。",
    errScannedPdf: "未提取到可用文本（可能为扫描图片版 PDF）。请改用含文字层的文件或直接粘贴文本。",
    errLimit: "已达到 20 份个人文档上限，请先删除旧文档后再添加。",
  },
};

function toSummary(doc: UserDocDetail): UserDocSummary {
  return {
    id: doc.id,
    title: doc.title,
    sourceFormat: doc.sourceFormat,
    sourceFilename: doc.sourceFilename,
    language: doc.language,
    charCount: doc.charCount,
    sectionCount: doc.sections.length,
    vocabCount: doc.vocabulary.length,
    quizCount: doc.quizQuestions.length,
    attemptCount: doc.attempts.length,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

function makeRequestUuid(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "00000000-0000-4000-8000-000000000001";
}

const CLIENT_TECH_STOPWORDS = new Set([
  "pass", "passed", "fail", "failed", "verified", "unverified", "inferred", "exit", "code",
  "tests", "test", "true", "false", "null", "undefined", "const", "return", "import", "export",
  "async", "await", "function", "http", "https", "json", "stdout", "stderr", "error", "errors",
  "status", "line", "lines", "file", "files", "path", "paths", "bash", "node", "pnpm", "vitest",
  "playwright", "localhost", "port", "info", "warn", "warning", "debug", "todo", "none", "item",
  "items", "data", "value", "type", "name", "string", "number", "boolean", "object", "array",
  "void", "default", "class", "interface", "script", "scripts", "build", "dist", "server",
  "client", "route", "routes", "check", "checks", "logs", "exitcode", "guardrail", "guardrails",
  "typecheck", "eslint", "tsconfig", "tsx", "npm", "npx", "cmd", "git", "diff", "commit",
]);

function normalizeClientHeadingKey(raw: string): string {
  return raw.replace(/^#+\s*/, "").replace(/[*_`~]+/g, "").replace(/\s+/g, " ").trim().toLowerCase();
}

function sanitizeClientSections(sections: UserDocDetail["sections"]): UserDocDetail["sections"] {
  const seen = new Set<string>();
  const out: UserDocDetail["sections"] = [];
  for (const sec of sections) {
    const key = normalizeClientHeadingKey(sec.heading);
    if (seen.has(key)) continue;
    seen.add(key);
    const lines = sec.body.split("\n");
    let idx = 0;
    while (idx < lines.length && lines[idx]!.trim() === "") idx += 1;
    const body =
      idx < lines.length && normalizeClientHeadingKey(lines[idx]!) === key
        ? lines.slice(idx + 1).join("\n").trim()
        : sec.body.trim();
    out.push({ ...sec, body });
  }
  return out.length > 0 ? out : sections.slice(0, 1);
}

function sanitizeClientVocab(vocab: UserDocDetail["vocabulary"]): UserDocDetail["vocabulary"] {
  const seen = new Set<string>();
  const out: UserDocDetail["vocabulary"] = [];
  for (const item of vocab) {
    const key = item.term.trim().toLowerCase();
    if (!key || CLIENT_TECH_STOPWORDS.has(key) || /^[0-9a-f]{7,}$/i.test(key) || seen.has(key)) continue;
    seen.add(key);
    out.push(item);
  }
  return out;
}

export function UserDocsStudio({
  initialDoc = null,
  initialStudioTab = "reader",
}: {
  initialDoc?: UserDocDetail | null;
  initialStudioTab?: StudioTab;
} = {}) {
  const { t, locale, user, go } = useApp();
  const c = STUDIO_COPY[locale] ?? STUDIO_COPY.vi;
  const isGuest = !user || user.id === "guest";
  const titleId = useId();
  const langId = useId();
  const textId = useId();
  const fileId = useId();
  const dictationSelectId = useId();
  const dictationInputId = useId();
  const summaryInputId = useId();
  const clozePrefix = useId();

  const [docs, setDocs] = useState<UserDocSummary[]>(() => (initialDoc ? [toSummary(initialDoc)] : []));
  const [loadingList, setLoadingList] = useState(false);
  const [activeDoc, setActiveDoc] = useState<UserDocDetail | null>(initialDoc);
  const [loadingDocId, setLoadingDocId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [error, setError] = useState<DisplayError>("");
  const [statusNote, setStatusNote] = useState("");

  const [ingestMode, setIngestMode] = useState<"paste" | "upload">("paste");
  const [showIngestDrawer, setShowIngestDrawer] = useState(false);
  const [titleInput, setTitleInput] = useState("");
  const [langInput, setLangInput] = useState<UserDocLanguageInput>("auto");
  const [textInput, setTextInput] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [studioTab, setStudioTab] = useState<StudioTab>(initialStudioTab);
  const [sectionIndex, setSectionIndex] = useState(0);

  const [quizAnswers, setQuizAnswers] = useState<Record<string, string | number>>({});
  const [quizResult, setQuizResult] = useState<UserDocQuizSubmitResult | null>(null);
  const [gradingQuiz, setGradingQuiz] = useState(false);

  const [dictationIdx, setDictationIdx] = useState(0);
  const [dictationText, setDictationText] = useState("");
  const [dictationResult, setDictationResult] = useState<UserDocWritingSubmitResult | null>(null);
  const [summaryText, setSummaryText] = useState("");
  const [summaryResult, setSummaryResult] = useState<UserDocWritingSubmitResult | null>(null);
  const [gradingWriting, setGradingWriting] = useState(false);
  const [selectedHanzi, setSelectedHanzi] = useState(
    () => initialDoc?.writingPack.hanziTargets[0]?.character ?? "",
  );

  const [pushedItemIds, setPushedItemIds] = useState<Record<string, string>>({});
  const [reviewedCards, setReviewedCards] = useState<Record<string, SrsCard>>({});
  const [pushingSrs, setPushingSrs] = useState(false);
  const [reviewingTerm, setReviewingTerm] = useState<string | null>(null);

  const mapUserDocError = (err: unknown): string => {
    if (err instanceof ApiError) {
      if (err.code === "DOCUMENT_NO_EXTRACTABLE_TEXT") return c.errScannedPdf;
      if (err.code === "USER_DOC_LIMIT_REACHED") return c.errLimit;
      if (err.code === "PAYLOAD_TOO_LARGE") return c.errTooLarge;
      if (err.code === "INVALID_DOCUMENT_FORMAT") return c.errBadType;
      return err.message;
    }
    return err instanceof Error ? err.message : String(err);
  };

  useEffect(() => {
    if (isGuest) return;
    const ctrl = new AbortController();
    setLoadingList(true);
    void listUserDocs(ctrl.signal)
      .then((items) => {
        if (!ctrl.signal.aborted) setDocs(items);
      })
      .catch((err) => {
        if (!ctrl.signal.aborted) setError(mapUserDocError(err));
      })
      .finally(() => {
        if (!ctrl.signal.aborted) setLoadingList(false);
      });
    return () => ctrl.abort();
  }, [isGuest]);

  const hydrateDocSrs = (doc: UserDocDetail) => {
    void getSrsDeck("user-doc", 100, undefined, { cram: true })
      .then((deck) => {
        const ids: Record<string, string> = {};
        const rev: Record<string, SrsCard> = {};
        for (const card of deck.items) {
          if (card.lessonId !== doc.id) continue;
          const key = card.term.toLowerCase();
          ids[key] = card.itemId;
          if (card.reviewCount > 0) rev[key] = card;
        }
        setPushedItemIds(ids);
        setReviewedCards(rev);
      })
      .catch(() => {});
  };

  const openDocument = (doc: UserDocDetail) => {
    setActiveDoc(doc);
    setShowIngestDrawer(false);
    setStudioTab("reader");
    setSectionIndex(0);
    setQuizAnswers({});
    setQuizResult(null);
    setDictationIdx(0);
    setDictationText("");
    setDictationResult(null);
    setSummaryText("");
    setSummaryResult(null);
    setSelectedHanzi(doc.writingPack.hanziTargets[0]?.character ?? "");
    setPushedItemIds({});
    setReviewedCards({});
    setError("");
    setStatusNote("");
    hydrateDocSrs(doc);
  };

  const handleOpenById = async (id: string) => {
    setLoadingDocId(id);
    setError("");
    try {
      const detail = await getUserDoc(id);
      openDocument(detail);
    } catch (err) {
      setError(mapUserDocError(err));
    } finally {
      setLoadingDocId(null);
    }
  };

  const handleCreatePaste = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!textInput.trim()) return;
    setSubmitting(true);
    setError("");
    try {
      const created = await createUserDocText({
        title: titleInput.trim() || undefined,
        text: textInput,
        language: langInput,
      });
      setDocs((prev) => [toSummary(created), ...prev.filter((d) => d.id !== created.id)]);
      setTitleInput("");
      setTextInput("");
      openDocument(created);
    } catch (err) {
      setError(mapUserDocError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    setError("");
    if (!file) {
      setSelectedFile(null);
      return;
    }
    if (!ALLOWED_EXT_RE.test(file.name)) {
      setSelectedFile(null);
      setError(c.errBadType);
      return;
    }
    if (file.size > USER_DOC_MAX_BYTES) {
      setSelectedFile(null);
      setError(c.errTooLarge);
      return;
    }
    setSelectedFile(file);
  };

  const handleUploadFile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) return;
    if (!ALLOWED_EXT_RE.test(selectedFile.name)) {
      setError(c.errBadType);
      return;
    }
    if (selectedFile.size > USER_DOC_MAX_BYTES) {
      setError(c.errTooLarge);
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      const created = await uploadUserDocFile(selectedFile, {
        filename: selectedFile.name,
        title: titleInput.trim() || undefined,
        language: langInput,
      });
      setDocs((prev) => [toSummary(created), ...prev.filter((d) => d.id !== created.id)]);
      setTitleInput("");
      setSelectedFile(null);
      openDocument(created);
    } catch (err) {
      setError(mapUserDocError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    setError("");
    try {
      await deleteUserDoc(id);
      setDocs((prev) => prev.filter((d) => d.id !== id));
      if (activeDoc?.id === id) setActiveDoc(null);
      setConfirmDeleteId(null);
    } catch (err) {
      setError(mapUserDocError(err));
    }
  };

  const handlePushTerms = async (terms?: string[]) => {
    if (!activeDoc) return;
    setPushingSrs(true);
    setError("");
    try {
      const res = await pushUserDocToSrs(activeDoc.id, terms);
      const selectedVocab =
        terms && terms.length > 0
          ? activeDoc.vocabulary.filter((v) =>
              terms.some((item) => item.toLowerCase() === v.term.toLowerCase()),
            )
          : activeDoc.vocabulary;
      setPushedItemIds((prev) => {
        const next = { ...prev };
        selectedVocab.forEach((v, idx) => {
          const itemId = res.itemIds[idx];
          if (itemId) next[v.term.toLowerCase()] = itemId;
        });
        return next;
      });
      const singleTerm = terms && terms.length === 1 ? terms[0] : selectedVocab.length === 1 ? selectedVocab[0]!.term : null;
      if (singleTerm) {
        setStatusNote(
          locale === "vi"
            ? `Đã lưu "${singleTerm}" vào thẻ ôn tập FSRS-5`
            : locale === "zh"
              ? `已将“${singleTerm}”保存到 FSRS-5 复习卡`
              : `Saved "${singleTerm}" to FSRS-5 review cards`,
        );
      } else {
        const count = res.totalSelected || selectedVocab.length;
        setStatusNote(
          locale === "vi"
            ? `Đã lưu ${count} từ vào thẻ ôn tập FSRS-5`
            : locale === "zh"
              ? `已将 ${count} 个词汇保存到 FSRS-5 复习卡`
              : `Saved ${count} terms to FSRS-5 review cards`,
        );
      }
    } catch (err) {
      setError(mapUserDocError(err));
    } finally {
      setPushingSrs(false);
    }
  };

  const handleQuickReview = async (term: string, rating: SrsRating) => {
    if (!activeDoc) return;
    const key = term.toLowerCase();
    const itemId = pushedItemIds[key];
    if (!itemId) return;
    setReviewingTerm(key);
    setError("");
    try {
      const card = await reviewSrsCard({
        itemId,
        courseId: "user-doc",
        lessonId: activeDoc.id,
        rating,
        requestId: makeRequestUuid(),
      });
      setReviewedCards((prev) => ({ ...prev, [key]: card }));
    } catch (err) {
      setError(mapUserDocError(err));
    } finally {
      setReviewingTerm(null);
    }
  };

  const handleGradeQuiz = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeDoc) return;
    setGradingQuiz(true);
    setError("");
    try {
      const res = await gradeUserDocQuiz(activeDoc.id, quizAnswers);
      setQuizResult(res);
    } catch (err) {
      setError(mapUserDocError(err));
    } finally {
      setGradingQuiz(false);
    }
  };

  const handleGradeWriting = async (kind: "dictation" | "summary", e: React.FormEvent) => {
    e.preventDefault();
    if (!activeDoc) return;
    const text = kind === "dictation" ? dictationText : summaryText;
    if (!text.trim()) return;
    const promptId =
      kind === "dictation"
        ? activeDoc.writingPack.dictationPrompts[dictationIdx]?.id
        : undefined;
    setGradingWriting(true);
    setError("");
    try {
      const res = await gradeUserDocWriting(activeDoc.id, { kind, promptId, text });
      if (kind === "dictation") setDictationResult(res);
      else setSummaryResult(res);
    } catch (err) {
      setError(mapUserDocError(err));
    } finally {
      setGradingWriting(false);
    }
  };

  const quizFeedbackById = useMemo(
    () => new Map((quizResult?.items ?? []).map((item) => [item.id, item])),
    [quizResult],
  );

  if (isGuest) {
    return (
      <section className="uds-root">
        <div className="uds-card uds-guest-gate" data-testid="user-docs-guest-gate">
          <div className="uds-action-row">
            <AppIcon name="shield" size={20} tone="cyan" aria-hidden="true" />
            <h2>{c.guestTitle}</h2>
          </div>
          <p className="uds-subtitle">{c.guestBody}</p>
          <button
            type="button"
            className="uds-btn primary"
            data-testid="user-docs-guest-signin"
            onClick={() => go("login")}
          >
            {t("login")}
          </button>
        </div>
      </section>
    );
  }

  const cleanSections = useMemo(
    () => (activeDoc ? sanitizeClientSections(activeDoc.sections) : []),
    [activeDoc],
  );
  const cleanVocabulary = useMemo(
    () => (activeDoc ? sanitizeClientVocab(activeDoc.vocabulary) : []),
    [activeDoc],
  );
  const activeSection = cleanSections[sectionIndex] ?? cleanSections[0];
  const activeDictation = activeDoc?.writingPack.dictationPrompts[dictationIdx];
  const usageHint =
    locale === "vi"
      ? "Dán hoặc tải tài liệu lên để tạo thẻ FSRS-5, bài tập và bản đọc sạch."
      : locale === "zh"
        ? "粘贴或上传文档，即可生成 FSRS-5 记忆卡、测验和纯净阅读视图。"
        : "Paste or upload a document to generate FSRS-5 cards, quizzes, and a clean reader.";

  return (
    <section className="uds-root" data-testid="user-docs-studio">
      <div className="uds-card uds-header-bar">
        <p className="uds-usage-hint" data-testid="user-docs-usage-hint">{usageHint}</p>
        <span className="uds-quota-pill" data-testid="user-docs-quota">
          <AppIcon name="book" size={15} aria-hidden="true" />
          <span>
            {c.quota}: {docs.length} / {USER_DOC_MAX_DOCS_PER_USER}
          </span>
        </span>
      </div>

      <Alert>{error}</Alert>
      {statusNote && (
        <div role="status" className="uds-card" data-testid="user-docs-status">
          {statusNote}
        </div>
      )}

      {!activeDoc ? (
        <>
          <div className="uds-card" data-testid="user-docs-ingest">
            <div className="uds-mode-row" role="tablist" aria-label={t("myDocs")}>
              <button
                type="button"
                role="tab"
                aria-selected={ingestMode === "paste"}
                className={`uds-mode-btn ${ingestMode === "paste" ? "is-active" : ""}`}
                data-testid="user-docs-mode-paste"
                onClick={() => setIngestMode("paste")}
              >
                <AppIcon name="pencil" size={15} aria-hidden="true" />
                <span>{c.pasteTab}</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={ingestMode === "upload"}
                className={`uds-mode-btn ${ingestMode === "upload" ? "is-active" : ""}`}
                data-testid="user-docs-mode-upload"
                onClick={() => setIngestMode("upload")}
              >
                <AppIcon name="folder-open" size={15} aria-hidden="true" />
                <span>{c.uploadTab}</span>
              </button>
            </div>

            <form
              className="uds-form"
              onSubmit={ingestMode === "paste" ? handleCreatePaste : handleUploadFile}
            >
              <div className="uds-form-grid">
                <div className="uds-field">
                  <label htmlFor={titleId}>{c.titleLabel}</label>
                  <input
                    id={titleId}
                    name="userDocTitle"
                    type="text"
                    maxLength={120}
                    placeholder={c.titlePlaceholder}
                    value={titleInput}
                    onChange={(e) => setTitleInput(e.target.value)}
                  />
                </div>
                <div className="uds-field">
                  <label htmlFor={langId}>{c.languageLabel}</label>
                  <select
                    id={langId}
                    name="userDocLanguage"
                    value={langInput}
                    onChange={(e) => setLangInput(e.target.value as UserDocLanguageInput)}
                  >
                    <option value="auto">{c.langAuto}</option>
                    <option value="en">{c.langEn}</option>
                    <option value="zh">{c.langZh}</option>
                  </select>
                </div>
              </div>

              {ingestMode === "paste" ? (
                <div className="uds-field">
                  <label htmlFor={textId}>{c.textLabel}</label>
                  <textarea
                    id={textId}
                    name="userDocText"
                    required
                    placeholder={c.textPlaceholder}
                    value={textInput}
                    onChange={(e) => setTextInput(e.target.value)}
                  />
                </div>
              ) : (
                <div className="uds-field">
                  <label htmlFor={fileId} className="uds-file-picker">
                    <span className="uds-file-picker-btn">
                      <AppIcon name="folder-open" size={15} aria-hidden="true" />
                      <span>{c.chooseFileBtn}</span>
                    </span>
                    <span className="uds-file-picker-name">
                      {selectedFile ? selectedFile.name : c.noFileChosen}
                    </span>
                    <span className="visually-hidden">{c.fileLabel}</span>
                  </label>
                  <input
                    id={fileId}
                    name="userDocFile"
                    type="file"
                    accept=".txt,.md,.pdf,.docx"
                    className="visually-hidden"
                    onChange={handleFileChange}
                  />
                </div>
              )}

              <div className="uds-action-row">
                <button
                  type="submit"
                  className="uds-btn primary"
                  data-testid={ingestMode === "paste" ? "user-docs-submit-paste" : "user-docs-submit-upload"}
                  disabled={
                    submitting ||
                    docs.length >= USER_DOC_MAX_DOCS_PER_USER ||
                    (ingestMode === "paste" ? !textInput.trim() : !selectedFile)
                  }
                >
                  <AppIcon name="sparkles" size={15} aria-hidden="true" />
                  <span>{submitting ? c.creating : c.createBtn}</span>
                </button>
              </div>
            </form>
          </div>

          <div data-testid="user-docs-list">
            {loadingList ? (
              <div className="uds-card">{t("loading")}</div>
            ) : docs.length === 0 ? (
              <Empty>{c.empty}</Empty>
            ) : (
              <div className="uds-doc-grid">
                {docs.map((doc) => (
                  <article className="uds-card uds-doc-card" key={doc.id} data-testid={`user-doc-card-${doc.id}`}>
                    <div>
                      <div className="uds-doc-meta">
                        <span className="uds-badge">{doc.language.toUpperCase()}</span>
                        <span className="uds-badge">{doc.sourceFormat.toUpperCase()}</span>
                        <span>
                          {doc.sectionCount} sec · {doc.vocabCount} vocab · {doc.charCount} ch
                        </span>
                      </div>
                      <h2 className="uds-doc-title">{doc.title}</h2>
                    </div>
                    <div className="uds-action-row">
                      <button
                        type="button"
                        className="uds-btn primary"
                        data-testid={`user-doc-open-${doc.id}`}
                        disabled={loadingDocId === doc.id}
                        onClick={() => void handleOpenById(doc.id)}
                      >
                        <AppIcon name="book-open" size={15} aria-hidden="true" />
                        <span>{c.openBtn}</span>
                      </button>
                      {confirmDeleteId === doc.id ? (
                        <>
                          <button
                            type="button"
                            className="uds-btn danger"
                            data-testid={`user-doc-confirm-delete-${doc.id}`}
                            onClick={() => void handleDelete(doc.id)}
                          >
                            {c.deleteConfirm}
                          </button>
                          <button
                            type="button"
                            className="uds-btn"
                            onClick={() => setConfirmDeleteId(null)}
                          >
                            {c.cancel}
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          className="uds-btn danger"
                          data-testid={`user-doc-delete-${doc.id}`}
                          aria-label={`${t("remove")} ${doc.title}`}
                          onClick={() => setConfirmDeleteId(doc.id)}
                        >
                          <AppIcon name="trash" size={15} aria-hidden="true" />
                          <span>{t("remove")}</span>
                        </button>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </>
      ) : (
        <div className="uds-card" data-testid="user-docs-workspace">
          <div className="uds-header-bar uds-reader-upload-bar">
            <div className="uds-action-row">
              <button
                type="button"
                className="uds-btn"
                data-testid="user-docs-back-btn"
                onClick={() => {
                  setShowIngestDrawer(false);
                  setActiveDoc(null);
                }}
              >
                <AppIcon name="arrow-left" size={15} aria-hidden="true" />
                <span>{c.backList}</span>
              </button>
              <h2 className="uds-doc-title">{activeDoc.title}</h2>
              <span className="uds-badge">{activeDoc.language.toUpperCase()}</span>
              <span className="uds-badge">{activeDoc.sourceFormat.toUpperCase()}</span>
              <button
                type="button"
                className="uds-btn"
                data-testid="user-docs-toggle-ingest"
                aria-expanded={showIngestDrawer}
                onClick={() => {
                  setShowIngestDrawer((v) => !v);
                  setActiveDoc(null);
                }}
              >
                <AppIcon name="book" size={15} aria-hidden="true" />
                <span>{c.uploadTab}</span>
              </button>
            </div>

            <div className="uds-tab-row" role="tablist" aria-label={activeDoc.title}>
              {(
                [
                  ["reader", c.tabReader, "book-open"],
                  ["quiz", c.tabQuiz, "puzzle"],
                  ["writing", c.tabWriting, "pencil"],
                  ["cards", c.tabCards, "cards"],
                ] as const
              ).map(([tabKey, label, iconName]) => (
                <button
                  key={tabKey}
                  type="button"
                  role="tab"
                  aria-selected={studioTab === tabKey}
                  className={`uds-tab-btn ${studioTab === tabKey ? "is-active" : ""}`}
                  data-testid={`studio-tab-${tabKey}`}
                  onClick={() => setStudioTab(tabKey)}
                >
                  <AppIcon name={iconName} size={15} aria-hidden="true" />
                  <span>{label}</span>
                </button>
              ))}
            </div>
          </div>

          {studioTab === "reader" && (
            <div className="uds-reader-layout" data-testid="studio-panel-reader">
              <div className="uds-reader-main">
                <div className="uds-toc-rail" role="navigation" aria-label={activeDoc.title}>
                  {cleanSections.map((sec, idx) => (
                    <button
                      key={sec.id}
                      type="button"
                      className={`uds-btn uds-toc-btn ${idx === sectionIndex ? "primary" : ""}`}
                      data-testid={`studio-section-btn-${idx}`}
                      onClick={() => setSectionIndex(idx)}
                    >
                      {idx + 1}. {sec.heading}
                    </button>
                  ))}
                </div>
                {activeSection && (
                  <article className="uds-reader-column" data-testid="studio-reader-surface">
                    <h3>{activeSection.heading}</h3>
                    <div className="uds-reader-markdown">
                      <SafeMarkdown content={activeSection.body} />
                    </div>
                  </article>
                )}
              </div>

              <aside className="uds-vocab-rail">
                <div className="uds-action-row" style={{ justifyContent: "space-between", marginBottom: "10px" }}>
                  <strong>{c.tabCards} ({cleanVocabulary.length})</strong>
                  <button
                    type="button"
                    className="uds-btn primary"
                    disabled={pushingSrs}
                    onClick={() => void handlePushTerms()}
                  >
                    {c.pushAll}
                  </button>
                </div>
                <div className="uds-chip-row">
                  {cleanVocabulary.map((item) => {
                    const pushed = Boolean(pushedItemIds[item.term.toLowerCase()]);
                    return (
                      <button
                        key={item.term}
                        type="button"
                        className={`uds-vocab-chip ${pushed ? "is-pushed" : ""}`}
                        data-testid={`reader-vocab-chip-${item.term}`}
                        disabled={pushingSrs}
                        onClick={() => void handlePushTerms([item.term])}
                      >
                        <span>{item.term}</span>
                        {item.pinyin && <small>({item.pinyin})</small>}
                        <span className="uds-badge">{pushed ? c.pushed : `×${item.frequency}`}</span>
                      </button>
                    );
                  })}
                </div>
              </aside>
            </div>
          )}

          {studioTab === "quiz" && (
            <form className="uds-quiz-list" data-testid="studio-panel-quiz" style={{ marginTop: "16px" }} onSubmit={handleGradeQuiz}>
              {quizResult && (
                <div className="uds-action-row" data-testid="studio-quiz-score">
                  <span className="uds-badge is-good">
                    {t("score")}: {quizResult.score}% ({quizResult.correct}/{quizResult.total})
                  </span>
                </div>
              )}
              {activeDoc.quizQuestions.map((q, idx) => {
                const fb = quizFeedbackById.get(q.id);
                const clozeId = `${clozePrefix}-${q.id}`;
                return (
                  <div className="uds-quiz-item" key={q.id}>
                    <strong>
                      {idx + 1}. {q.prompt}
                    </strong>
                    {q.type === "cloze" ? (
                      <div className="uds-field">
                        <label htmlFor={clozeId}>{q.type.toUpperCase()}</label>
                        <input
                          id={clozeId}
                          name={`quiz_${q.id}`}
                          type="text"
                          value={typeof quizAnswers[q.id] === "string" ? String(quizAnswers[q.id]) : ""}
                          onChange={(e) =>
                            setQuizAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))
                          }
                        />
                        <div className="uds-chip-row">
                          {q.options.map((opt) => (
                            <button
                              key={opt}
                              type="button"
                              aria-pressed={quizAnswers[q.id] === opt}
                              className={`uds-option-btn ${quizAnswers[q.id] === opt ? "is-selected" : ""}`}
                              onClick={() => setQuizAnswers((prev) => ({ ...prev, [q.id]: opt }))}
                            >
                              {opt}
                            </button>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <div className="uds-quiz-options">
                        {q.options.map((opt, optIdx) => (
                          <button
                            key={opt}
                            type="button"
                            aria-pressed={quizAnswers[q.id] === optIdx}
                            className={`uds-option-btn ${quizAnswers[q.id] === optIdx ? "is-selected" : ""}`}
                            data-testid={`quiz-opt-${q.id}-${optIdx}`}
                            onClick={() => setQuizAnswers((prev) => ({ ...prev, [q.id]: optIdx }))}
                          >
                            {opt}
                          </button>
                        ))}
                      </div>
                    )}
                    {fb && (
                      <div className="uds-action-row">
                        <span className={`uds-badge ${fb.correct ? "is-good" : "is-miss"}`}>
                          {fb.correct ? t("correct") : `${t("incorrect")} · ${fb.correctAnswer}`}
                        </span>
                        <span className="uds-subtitle">{fb.explanation[locale] ?? fb.explanation.en}</span>
                        {!fb.correct && (
                          <button
                            type="button"
                            className="uds-btn"
                            disabled={pushingSrs}
                            onClick={() => void handlePushTerms([q.targetTerm])}
                          >
                            {c.pushOne}
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
              <div className="uds-action-row">
                <button
                  type="submit"
                  className="uds-btn primary"
                  data-testid="studio-quiz-submit"
                  disabled={gradingQuiz || activeDoc.quizQuestions.length === 0}
                >
                  {c.submitQuiz}
                </button>
              </div>
            </form>
          )}

          {studioTab === "writing" && (
            <div className="uds-writing-stack" data-testid="studio-panel-writing" style={{ marginTop: "16px" }}>
              {activeDictation && (
                <form className="uds-quiz-item" onSubmit={(e) => void handleGradeWriting("dictation", e)}>
                  <div className="uds-header-bar">
                    <strong>{c.dictationTitle}</strong>
                    <button
                      type="button"
                      className="uds-btn"
                      onClick={() => playDialogueSpeech(activeDictation.text)}
                    >
                      <AppIcon name="volume" size={15} aria-hidden="true" />
                      <span>{t("listen")}</span>
                    </button>
                  </div>
                  {activeDoc.writingPack.dictationPrompts.length > 1 && (
                    <div className="uds-field">
                      <label htmlFor={dictationSelectId}>{c.dictationTitle}</label>
                      <select
                        id={dictationSelectId}
                        name="dictationPrompt"
                        value={dictationIdx}
                        onChange={(e) => {
                          setDictationIdx(Number(e.target.value));
                          setDictationResult(null);
                        }}
                      >
                        {activeDoc.writingPack.dictationPrompts.map((p, idx) => (
                          <option key={p.id} value={idx}>
                            #{idx + 1} · {p.hint}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                  <div className="uds-field">
                    <label htmlFor={dictationInputId}>{activeDictation.hint}</label>
                    <textarea
                      id={dictationInputId}
                      name="dictationAnswer"
                      value={dictationText}
                      onChange={(e) => setDictationText(e.target.value)}
                    />
                  </div>
                  <div className="uds-action-row">
                    <button
                      type="submit"
                      className="uds-btn primary"
                      data-testid="studio-dictation-submit"
                      disabled={gradingWriting || !dictationText.trim()}
                    >
                      {c.submitWriting}
                    </button>
                    {dictationResult && (
                      <span className="uds-badge is-good" data-testid="studio-dictation-score">
                        {t("score")}: {dictationResult.score}% · {dictationResult.feedback[locale] ?? dictationResult.feedback.en}
                      </span>
                    )}
                  </div>
                </form>
              )}

              <form className="uds-quiz-item" onSubmit={(e) => void handleGradeWriting("summary", e)}>
                <strong>{c.summaryTitle}</strong>
                <p className="uds-subtitle">
                  {activeDoc.writingPack.summaryPrompt.prompt[locale] ??
                    activeDoc.writingPack.summaryPrompt.prompt.en}
                </p>
                <div className="uds-chip-row">
                  {activeDoc.writingPack.summaryPrompt.targetKeywords.map((kw) => {
                    const matched = summaryResult?.matchedKeywords.includes(kw);
                    const missed = summaryResult?.missingKeywords.includes(kw);
                    return (
                      <span
                        key={kw}
                        className={`uds-badge ${matched ? "is-good" : missed ? "is-miss" : ""}`}
                      >
                        {kw}
                      </span>
                    );
                  })}
                </div>
                <div className="uds-field">
                  <label htmlFor={summaryInputId}>{c.summaryTitle}</label>
                  <textarea
                    id={summaryInputId}
                    name="summaryAnswer"
                    value={summaryText}
                    onChange={(e) => setSummaryText(e.target.value)}
                  />
                </div>
                <div className="uds-action-row">
                  <button
                    type="submit"
                    className="uds-btn primary"
                    data-testid="studio-summary-submit"
                    disabled={gradingWriting || !summaryText.trim()}
                  >
                    {c.submitWriting}
                  </button>
                  {summaryResult && (
                    <span className="uds-badge is-good" data-testid="studio-summary-score">
                      {t("score")}: {summaryResult.score}% · {summaryResult.feedback[locale] ?? summaryResult.feedback.en}
                    </span>
                  )}
                </div>
              </form>

              {activeDoc.writingPack.hanziTargets.length > 0 && (
                <div className="uds-quiz-item uds-hanzi-panel" data-testid="studio-hanzi-panel">
                  <strong>{c.hanziTitle}</strong>
                  <div className="uds-chip-row">
                    {activeDoc.writingPack.hanziTargets.slice(0, 12).map((target) => (
                      <button
                        key={target.character}
                        type="button"
                        className={`uds-btn ${selectedHanzi === target.character ? "primary" : ""}`}
                        onClick={() => setSelectedHanzi(target.character)}
                      >
                        {target.character}
                        {target.pinyin ? ` (${target.pinyin})` : ""}
                      </button>
                    ))}
                  </div>
                  {selectedHanzi && (
                    <Suspense fallback={<div className="uds-subtitle">{t("loading")}</div>}>
                      <LazyHandwriting
                        key={`${activeDoc.id}:${selectedHanzi}`}
                        character={selectedHanzi}
                        userId={user.id}
                        locale={locale}
                        practiceScope={`user-doc:${activeDoc.id}`}
                      />
                    </Suspense>
                  )}
                </div>
              )}
            </div>
          )}

          {studioTab === "cards" && (
            <div className="uds-srs-list" data-testid="studio-panel-cards" style={{ marginTop: "16px" }}>
              <div className="uds-action-row">
                <button
                  type="button"
                  className="uds-btn primary"
                  data-testid="studio-push-all-srs"
                  disabled={pushingSrs || cleanVocabulary.length === 0}
                  onClick={() => void handlePushTerms()}
                >
                  <AppIcon name="cards" size={15} aria-hidden="true" />
                  <span>{c.pushAll}</span>
                </button>
              </div>
              {cleanVocabulary.map((item) => {
                const key = item.term.toLowerCase();
                const itemId = pushedItemIds[key];
                const reviewed = reviewedCards[key];
                return (
                  <div className="uds-srs-row" key={item.term} data-testid={`studio-srs-row-${item.term}`}>
                    <div className="uds-header-bar">
                      <div>
                        <strong>{item.term}</strong>
                        {item.pinyin && <span className="uds-subtitle"> · {item.pinyin}</span>}
                        <p className="uds-subtitle">{item.contextSentence}</p>
                      </div>
                      {itemId ? (
                        <span className="uds-badge is-good">{c.pushed}</span>
                      ) : (
                        <button
                          type="button"
                          className="uds-btn"
                          data-testid={`studio-push-term-${item.term}`}
                          disabled={pushingSrs}
                          onClick={() => void handlePushTerms([item.term])}
                        >
                          {c.pushOne}
                        </button>
                      )}
                    </div>
                    {itemId && (
                      <div className="uds-rating-row" data-testid={`studio-srs-review-${item.term}`}>
                        {(
                          [
                            ["again", c.rateAgain],
                            ["hard", c.rateHard],
                            ["good", c.rateGood],
                            ["easy", c.rateEasy],
                          ] as const
                        ).map(([rating, label]) => (
                          <button
                            key={rating}
                            type="button"
                            className="uds-btn"
                            data-testid={`studio-rate-${rating}-${item.term}`}
                            disabled={reviewingTerm === key}
                            onClick={() => void handleQuickReview(item.term, rating)}
                          >
                            {label}
                          </button>
                        ))}
                        {reviewed && (
                          <span className="uds-badge is-good" data-testid={`studio-reviewed-${item.term}`}>
                            #{reviewed.reviewCount} · {reviewed.intervalDays}d
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
