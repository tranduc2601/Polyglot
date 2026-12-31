import React, { Suspense, lazy, startTransition, useEffect, useMemo, useRef, useState, useId } from "react";
import {
  api,
  useData,
  searchVault,
  getVaultResource,
  getVaultProgress,
  saveVaultProgress,
  getVaultRecommendations,
  type VaultRecommendationsPayload,
  type DisplayError,
} from "./api.js";
import { useApp } from "./context.js";
import { assistantCopy } from "./assistant-copy.js";
import { unlockAllFeaturesLabel } from "./onboarding-state.js";
import { Alert, Empty, LoadState, ValidatedForm } from "./ui.js";
import type {
  VaultCategory,
  VaultFormat,
  VaultLanguage,
  VaultLevel,
  VaultResource,
  VaultResourceDetail,
  VaultSkill,
} from "../../../packages/contracts/vault.js";
import { vaultFormats, vaultSkills } from "../../../packages/contracts/vault.js";
import {
  classifyVaultFormat,
  estimateVaultReadMinutes,
} from "../../../packages/contracts/vault-reader.js";
const VaultActiveReader = lazy(() =>
  import("./vault-active-reader.js").then((m) => ({ default: m.VaultActiveReader })),
);
const UserDocsStudio = lazy(() =>
  import("./user-docs-studio.js").then((m) => ({ default: m.UserDocsStudio })),
);
import {
  formatVaultDisplayTitle,
  formatVaultCardTitleCase,
  formatVaultDisplayExcerpt,
  stripLeadingDecorativeSymbols,
  stripVaultReaderMetadata,
} from "./vault-display.js";
import {
  expandMultilingualQuery,
  scoreMultilingualMatch,
} from "../../../packages/contracts/multilingual-search.js";
import { playDialogueSpeech } from "./dialogue-speech.js";
import { AccessibleModal } from "./accessible-modal.js";
import { readMinedCards } from "./click-to-mine.js";
import type { MinedCard } from "../../../packages/contracts/sentence-mining.js";
import { ArrowLeftIcon as ArrowLeft } from "@phosphor-icons/react/dist/icons/ArrowLeft";
import { MagnifyingGlassIcon as MagnifyingGlass } from "@phosphor-icons/react/dist/icons/MagnifyingGlass";
import { BookOpenTextIcon as BookOpenText } from "@phosphor-icons/react/dist/icons/BookOpenText";
import { BookmarkSimpleIcon as BookmarkSimple } from "@phosphor-icons/react/dist/icons/BookmarkSimple";
import { ChatTeardropTextIcon as ChatTeardropText } from "@phosphor-icons/react/dist/icons/ChatTeardropText";
import { ChartLineUpIcon as ChartLineUp } from "@phosphor-icons/react/dist/icons/ChartLineUp";
import { CpuIcon as Cpu } from "@phosphor-icons/react/dist/icons/Cpu";
import { AtomIcon as Atom } from "@phosphor-icons/react/dist/icons/Atom";
import { BooksIcon as Books } from "@phosphor-icons/react/dist/icons/Books";
import { CertificateIcon as Certificate } from "@phosphor-icons/react/dist/icons/Certificate";
import { CaretLeftIcon as CaretLeft } from "@phosphor-icons/react/dist/icons/CaretLeft";
import { CaretRightIcon as CaretRight } from "@phosphor-icons/react/dist/icons/CaretRight";
import { FolderOpenIcon as FolderOpen } from "@phosphor-icons/react/dist/icons/FolderOpen";
import { XIcon as X } from "@phosphor-icons/react/dist/icons/X";
import { SpeakerHighIcon as SpeakerHigh } from "@phosphor-icons/react/dist/icons/SpeakerHigh";
import { DownloadSimpleIcon as DownloadSimple } from "@phosphor-icons/react/dist/icons/DownloadSimple";
import { ChatCenteredDotsIcon as ChatCenteredDots } from "@phosphor-icons/react/dist/icons/ChatCenteredDots";
import { CompassIcon as Compass } from "@phosphor-icons/react/dist/icons/Compass";
import { CircleNotchIcon as CircleNotch } from "@phosphor-icons/react/dist/icons/CircleNotch";
import { CheckIcon as Check } from "@phosphor-icons/react/dist/icons/Check";

// --- 6 Trụ cột Chủ đề lớn (6 Topic Pillars) ---
export interface PillarConfig {
  id: VaultCategory;
  name: Record<string, string>;
  desc: Record<string, string>;
  icon: typeof ChatTeardropText;
  color: string;
  lightColor: string;
  badgeBg: string;
}

export const TOPIC_PILLARS: PillarConfig[] = [
  {
    id: "core-communication",
    name: {
      vi: "Giao tiếp & Nền tảng",
      en: "Core Communication",
      zh: "核心交流与基础",
    },
    desc: {
      vi: "CEFR A1-C2 · HSK 1-6 · VSTEP",
      en: "CEFR A1-C2 · HSK 1-6 · VSTEP",
      zh: "CEFR A1-C2 · HSK 1-6 · VSTEP",
    },
    icon: ChatTeardropText,
    color: "#10B981",
    lightColor: "#047857",
    badgeBg: "rgba(16, 185, 129, 0.16)",
  },
  {
    id: "business-finance-law",
    name: {
      vi: "Kinh tế, Tài chính, Luật & Logistics",
      en: "Business, Finance, Law & Logistics",
      zh: "经贸金融法律与物流",
    },
    desc: {
      vi: "Thương mại, hợp đồng, đàm phán & đầu tư",
      en: "Commerce, legal contracts & negotiation",
      zh: "商务贸易、法律合同与投资谈判",
    },
    icon: ChartLineUp,
    color: "#F43F5E",
    lightColor: "#BE123C",
    badgeBg: "rgba(244, 63, 94, 0.16)",
  },
  {
    id: "tech-ai-semiconductor",
    name: {
      vi: "Công nghệ, AI, Dữ liệu & Bán dẫn",
      en: "Tech, AI, Data & Semiconductor",
      zh: "前沿科技、AI与半导体",
    },
    desc: {
      vi: "Kiến trúc LLM, vi mạch, phần mềm & dữ liệu",
      en: "LLM architectures, microchips & software",
      zh: "人工智能架构、芯片半导体与数据",
    },
    icon: Cpu,
    color: "#38BDF8",
    lightColor: "#0369A1",
    badgeBg: "rgba(56, 189, 248, 0.16)",
  },
  {
    id: "quantum-deep-science",
    name: {
      vi: "Khoa học Đỉnh cao, Lượng tử & Y sinh",
      en: "Deep Science, Quantum & Biomed",
      zh: "顶尖科学、量子与生物医药",
    },
    desc: {
      vi: "Vật lý lượng tử, y sinh & bài báo quốc tế",
      en: "Quantum physics, biomed & research papers",
      zh: "量子前沿物理、生物制药与学术文献",
    },
    icon: Atom,
    color: "#60A5FA",
    lightColor: "#1D4ED8",
    badgeBg: "rgba(96, 165, 250, 0.16)",
  },
  {
    id: "idioms-hanviet-culture",
    name: {
      vi: "Thành ngữ, Ma trận Hán-Việt & Truyện đọc",
      en: "Idioms, Sino-Vietnamese & Culture",
      zh: "熟语成语、汉越同源与精读",
    },
    desc: {
      vi: "Điển tích, đối sánh Hán-Việt & văn hóa Á-Âu",
      en: "Allusions, Sino-Viet roots & narratives",
      zh: "历史成语典故、汉越同源词与文学精读",
    },
    icon: Books,
    color: "#F43F5E",
    lightColor: "#BE123C",
    badgeBg: "rgba(244, 63, 94, 0.16)",
  },
  {
    id: "exam-testbank",
    name: {
      vi: "Ngân hàng Đề thi Chuẩn hóa",
      en: "Standardized Exam Testbank",
      zh: "标准化全真模考题库",
    },
    desc: {
      vi: "IELTS 7-9 · HSK 7-9 · VSTEP 6 · CPE",
      en: "IELTS 7-9 · HSK 7-9 · VSTEP 6 · CPE",
      zh: "IELTS 7-9 · HSK 7-9 · VSTEP 6 · CPE",
    },
    icon: Certificate,
    color: "#60A5FA",
    lightColor: "#1D4ED8",
    badgeBg: "rgba(96, 165, 250, 0.16)",
  },
];

const TOPIC_PILLAR_BY_ID = new Map(TOPIC_PILLARS.map((p) => [p.id, p]));

const copy = {
  vi: {
    heroTitle: "Thư viện",
    heroDesc:
      "Tài liệu đọc và đối chiếu tam ngữ phân bổ theo 6 nhóm chủ đề, hỗ trợ lưu vào lộ trình học cá nhân.",
    allTopics: "Tất cả chủ đề",
    allLanguages: "Tất cả ngôn ngữ",
    allLevels: "Tất cả trình độ",
    langEn: "Tiếng Anh",
    langZh: "Tiếng Trung",
    langVi: "Tiếng Việt",
    langTrilingual: "Tam ngữ đối chiếu",
    skillsLabel: "Kỹ năng:",
    drawerTag: "CHUYÊN ĐỀ",
    levelFoundation: "Sơ cấp (A1-A2 / HSK 1-3)",
    levelIntermediate: "Trung cấp (B1-B2 / HSK 4-6)",
    levelAdvanced: "Cao cấp & Học thuật (C1-C2 / HSK 7-9 / VSTEP 6)",
    searchPlaceholder: "Tìm theo từ khóa, chuyên ngành, tên học liệu...",
    searching: "Đang tra cứu kho học liệu...",
    foundStats: (count: number) => `Tìm thấy ${count.toLocaleString()} tài liệu chuyên sâu`,
    studyTopic: "Đọc & Học chuyên đề",
    pinToPath: "Ghim vào lộ trình",
    pinned: "Đã ghim",
    prevPage: "Trang trước",
    nextPage: "Trang sau",
    pageDisplay: (page: number, totalPages: number) => `Trang ${page} / ${totalPages}`,
    drawerClose: "Đóng cửa sổ",
    listenAudio: "Nghe đọc mẫu AI",
    downloadMd: "Tải bản thảo (.md)",
    askAI: "Hỏi Trợ lý AI",
    loadingDetail: "Đang mở chuyên đề...",
    noResults: "Không tìm thấy học liệu phù hợp với bộ lọc hiện tại. Thử chọn chủ đề khác hoặc tìm từ khóa ngắn hơn.",
  },
  en: {
    heroTitle: "Library",
    heroDesc:
      "Curated topic readings organized across 6 subject pillars, supporting trilingual study and saving to your learning path.",
    allTopics: "All Topics",
    allLanguages: "All Languages",
    allLevels: "All Levels",
    langEn: "English",
    langZh: "Chinese",
    langVi: "Vietnamese",
    langTrilingual: "Trilingual",
    skillsLabel: "Skills:",
    drawerTag: "TOPIC READING",
    levelFoundation: "Foundation (A1-A2 / HSK 1-3)",
    levelIntermediate: "Intermediate (B1-B2 / HSK 4-6)",
    levelAdvanced: "Advanced & Academic (C1-C2 / HSK 7-9 / VSTEP 6)",
    searchPlaceholder: "Search by keyword, domain, or title...",
    searching: "Searching vault...",
    foundStats: (count: number) => `Found ${count.toLocaleString()} specialized resources`,
    studyTopic: "Study Topic",
    pinToPath: "Pin to Path",
    pinned: "Pinned",
    prevPage: "Previous",
    nextPage: "Next",
    pageDisplay: (page: number, totalPages: number) => `Page ${page} of ${totalPages}`,
    drawerClose: "Close drawer",
    listenAudio: "Listen with AI TTS",
    downloadMd: "Download Markdown",
    askAI: "Ask AI Assistant",
    loadingDetail: "Loading topic detail...",
    noResults: "No resources found matching the current filters. Try broader keywords or clearing filters.",
  },
  zh: {
    heroTitle: "资料库",
    heroDesc:
      "按六大主题分类整理的学习资料，支持三语对照精读并收藏至个人学习路径。",
    allTopics: "全部分类",
    allLanguages: "全部语言",
    allLevels: "全部等级",
    langEn: "英语",
    langZh: "中文",
    langVi: "越南语",
    langTrilingual: "三语对照",
    skillsLabel: "技能:",
    drawerTag: "专题文献档案",
    sourceLabel: "资料来源:",
    levelFoundation: "初级基础 (A1-A2 / HSK 1-3)",
    levelIntermediate: "中级进阶 (B1-B2 / HSK 4-6)",
    levelAdvanced: "高级学术 (C1-C2 / HSK 7-9 / VSTEP 6)",
    searchPlaceholder: "按关键词、专业领域或篇目名称检索...",
    searching: "正在检索知识库...",
    foundStats: (count: number) => `检索到 ${count.toLocaleString()} 篇深度文献`,
    studyTopic: "精读与学习",
    pinToPath: "置顶到学习路径",
    pinned: "已置顶",
    prevPage: "上一页",
    nextPage: "下一页",
    pageDisplay: (page: number, totalPages: number) => `第 ${page} / ${totalPages} 页`,
    drawerClose: "关闭详情",
    listenAudio: "AI 朗读范例",
    downloadMd: "下载 Markdown",
    askAI: "向 AI 助教提问",
    loadingDetail: "正在载入专题全文...",
    savedHeading: "已置顶资料与个人笔记",
    noResults: "未找到符合当前筛选条件的文献，请尝试缩短关键词或切换分类。",
  },
};

type LegacyResource = {
  id: string;
  title: string;
  source: string;
  license: string;
  url: string;
};

// Rich Curated Fallback Items in case backend endpoint is uninitialized
const CURATED_FALLBACKS: VaultResource[] = [
  {
    id: "fb-tech-01",
    title: "Suy Luận Mô Hình Ngôn Ngữ Lớn (LLM) & Tính Toán Song Song Đa GPU",
    kind: "document",
    language: "trilingual",
    level: "C1-C2",
    levels: ["C1-C2"],
    inferredLevel: false,
    category: "tech-ai-semiconductor",
    skillTags: ["reading", "vocabulary"],
    sourceId: "src-ai-01",
    sourcePath: "library/tech/llm-inference.md",
    sourceHash: "a1b2c3d4",
    startLine: 1,
    endLine: 450,
    excerpt:
      "Khảo cứu chuyên sâu về kiến trúc suy luận mô hình ngôn ngữ lớn (LLM), kỹ thuật phân tán Tensor Parallelism và tối ưu hóa bộ nhớ đệm KV Cache trong các cụm máy chủ GPU hiệu năng cao.",
  },
  {
    id: "fb-biz-01",
    title: "Phân Tích Báo Cáo Tài Chính Doanh Nghiệp & Hợp Đồng Thương Mại Quốc Tế",
    kind: "document",
    language: "trilingual",
    level: "B1-B2",
    levels: ["B1-B2"],
    inferredLevel: false,
    category: "business-finance-law",
    skillTags: ["reading", "vocabulary", "writing"],
    sourceId: "src-biz-01",
    sourcePath: "library/business/corporate-finance.md",
    sourceHash: "b2c3d4e5",
    startLine: 1,
    endLine: 380,
    excerpt:
      "Tập hợp các điều khoản trọng yếu trong thư tín tín dụng (L/C), hợp đồng ngoại thương Incoterms 2020 và phương pháp đọc hiểu bảng lưu chuyển tiền tệ bằng tam ngữ Anh - Trung - Việt.",
  },
  {
    id: "fb-beg-01",
    title: "Giao Tiếp Nền Tảng Hằng Ngày: Chào Hỏi, Mua Sắm & Hỏi Đường",
    kind: "document",
    language: "trilingual",
    level: "A1-A2",
    levels: ["A1-A2"],
    inferredLevel: false,
    category: "core-communication",
    skillTags: ["speaking", "listening", "vocabulary"],
    sourceId: "src-beg-01",
    sourcePath: "library/core/everyday-greetings.md",
    sourceHash: "c3d4e5a1",
    startLine: 1,
    endLine: 180,
    excerpt:
      "Các mẫu câu hỏi thăm, đặt món ăn, thanh toán và hỏi đường thiết yếu dành cho người mới tự học đối chiếu Anh - Trung - Việt.",
  },
  {
    id: "fb-comm-01",
    title: "Đàm Thoại Giao Tiếp Học Thuật & Thuyết Trình Hội Thảo Quốc Tế",
    kind: "document",
    language: "trilingual",
    level: "C1-C2",
    levels: ["C1-C2"],
    inferredLevel: false,
    category: "core-communication",
    skillTags: ["speaking", "listening", "vocabulary"],
    sourceId: "src-comm-01",
    sourcePath: "library/core/academic-discourse.md",
    sourceHash: "c3d4e5f6",
    startLine: 1,
    endLine: 290,
    excerpt:
      "Hệ thống cấu trúc câu diễn ngôn, kỹ thuật ngắt nhịp và dẫn dắt luận điểm khi bảo vệ luận án hoặc trao đổi chuyên môn tại các diễn đàn khoa học đa phương.",
  },
  {
    id: "fb-quant-01",
    title: "Vật Lý Lượng Tử Ứng Dụng: Siêu Dẫn Nhiệt Độ Cao & Điện Toán Lượng Tử",
    kind: "document",
    language: "trilingual",
    level: "C1-C2",
    levels: ["C1-C2"],
    inferredLevel: false,
    category: "quantum-deep-science",
    skillTags: ["reading", "vocabulary"],
    sourceId: "src-quant-01",
    sourcePath: "library/science/quantum-superconductivity.md",
    sourceHash: "d4e5f6a7",
    startLine: 1,
    endLine: 510,
    excerpt:
      "Khảo sát các hiện tượng liên đới lượng tử (Quantum Entanglement), qubit siêu dẫn transmon và thuật ngữ chuyên sâu đối chiếu trong vật lý chất rắn hiện đại.",
  },
  {
    id: "fb-idiom-01",
    title: "Tuyển Tập 600 Thành Ngữ Điển Cố Hán-Việt & Ngữ Cảnh Ứng Dụng",
    kind: "document",
    language: "zh",
    level: "HSK7-9",
    levels: ["HSK7-9"],
    inferredLevel: false,
    category: "idioms-hanviet-culture",
    skillTags: ["vocabulary", "reading"],
    sourceId: "src-idiom-01",
    sourcePath: "library/culture/idioms-matrix.md",
    sourceHash: "e5f6a7b8",
    startLine: 1,
    endLine: 620,
    excerpt:
      "Bảng tra cứu ma trận từ nguyên Hán-Việt, phân tích gốc nghĩa của các thành ngữ 4 chữ kinh điển và sự chuyển nghĩa tinh tế trong văn học cổ điển phương Đông.",
  },
  {
    id: "fb-exam-01",
    title: "Ngân Hàng Đề Thi HSK 7-9 & IELTS Academic Band 8.5+ Kèm Phân Tích",
    kind: "document",
    language: "trilingual",
    level: "C1-C2",
    levels: ["C1-C2", "HSK7-9", "VSTEP1-6"],
    inferredLevel: false,
    category: "exam-testbank",
    skillTags: ["reading", "writing", "grammar"],
    sourceId: "src-exam-01",
    sourcePath: "library/exams/master-testbank.md",
    sourceHash: "f6a7b8c9",
    startLine: 1,
    endLine: 780,
    excerpt:
      "Bộ đề thi thử chuẩn hóa có giải thích chi tiết, bảng ma trận tiêu chí chấm điểm và bài luận mẫu đạt chuẩn cho kỳ thi IELTS Academic và HSK 7-9 Cao cấp.",
  },
];

export function Library({ initialTab = "vault" }: { initialTab?: "vault" | "my-docs" } = {}) {
  const {
    t,
    locale,
    go,
    user,
    activeCourseLanguage,
    beginnerDisclosureActive,
    changeOnboardingMode,
  } = useApp();
  const [activeLibraryTab, setActiveLibraryTab] = useState<"vault" | "my-docs">(initialTab);
  useEffect(() => {
    setActiveLibraryTab(initialTab);
  }, [initialTab]);
  const switchLibraryTab = (nextTab: "vault" | "my-docs") => {
    setActiveLibraryTab(nextTab);
    go(nextTab === "my-docs" ? "library/my-docs" : "library");
  };
  const mineUserId = user?.id ?? "guest";
  const c = copy[locale] || copy.vi;
  const searchInputId = useId();
  const filtersDrawerId = useId();
  const langSelectId = useId();
  const levelSelectId = useId();
  const formatSelectId = useId();
  const timeSelectId = useId();
  const folderTagSelectId = useId();
  const legacySearchInputId = useId();
  const legacyLangSelectId = useId();
  const courseLang: VaultLanguage =
    activeCourseLanguage === "zh"
      ? "zh"
      : activeCourseLanguage === "vi"
        ? "vi"
        : "en";

  // --- Search & Filter State ---
  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState("");
  const [degradedFallback, setDegradedFallback] = useState(false);
  useEffect(() => {
    const id = setTimeout(() => setDebouncedSearchTerm(searchTerm), 220);
    return () => clearTimeout(id);
  }, [searchTerm]);
  const [activeCategory, setActiveCategory] = useState<VaultCategory | "all">("all");
  const [activeLanguage, setActiveLanguage] = useState<VaultLanguage | "all">("all");
  const [activeLevelGroup, setActiveLevelGroup] = useState<
    "all" | "foundation" | "intermediate" | "advanced"
  >("all");
  const [activeFormat, setActiveFormat] = useState<VaultFormat | "all">("all");
  const [maxReadMinutes, setMaxReadMinutes] = useState<number | null>(null);
  const [selectedSkills, setSelectedSkills] = useState<VaultSkill[]>([]);
  const [showSkillsPanel, setShowSkillsPanel] = useState(false);
  const [showFiltersDrawer, setShowFiltersDrawer] = useState(false);
  const [page, setPage] = useState(1);
  const pageSize = 12;
  const [vaultRecs, setVaultRecs] = useState<VaultRecommendationsPayload | null>(null);
  const [serverSections, setServerSections] = useState<Record<string, number>>({});

  // --- Vault Query Results ---
  const [vaultResources, setVaultResources] = useState<VaultResource[]>(CURATED_FALLBACKS);
  const [totalCount, setTotalCount] = useState<number>(CURATED_FALLBACKS.length);
  const [pageCount, setPageCount] = useState<number>(1);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState<DisplayError>("");
  const [isUnauthorized, setIsUnauthorized] = useState(false);

  // --- Drawer Detail State ---
  const [activeDetailId, setActiveDetailId] = useState<string | null>(null);
  const [detailData, setDetailData] = useState<VaultResourceDetail | null>(null);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);
  const [minedCards, setMinedCards] = useState<MinedCard[]>(() => readMinedCards(mineUserId));
  const [folderTags, setFolderTags] = useState<Record<string, string>>(() => {
    try {
      const raw = localStorage.getItem(`polyglot.vault.tags.${mineUserId}`);
      return raw ? (JSON.parse(raw) as Record<string, string>) : {};
    } catch {
      return {};
    }
  });
  const [activeTagFilter, setActiveTagFilter] = useState<string>("all");
  const [readProgress, setReadProgress] = useState<Record<string, number>>(() => {
    try {
      const raw = localStorage.getItem(`polyglot.vault.progress.${mineUserId}`);
      return raw ? (JSON.parse(raw) as Record<string, number>) : {};
    } catch {
      return {};
    }
  });
  const drawerBodyRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setMinedCards(readMinedCards(mineUserId));
  }, [mineUserId]);

  function assignFolderTag(resourceId: string, tag: string) {
    setFolderTags((prev) => {
      const next = { ...prev };
      if (!tag) delete next[resourceId];
      else next[resourceId] = tag;
      try {
        localStorage.setItem(`polyglot.vault.tags.${mineUserId}`, JSON.stringify(next));
      } catch {}
      return next;
    });
  }

  const [revision, setRevision] = useState(0);
  const [savedReady, setSavedReady] = useState(false);
  const [pinnedIds, setPinnedIds] = useState<Set<string>>(new Set());
  useEffect(() => {
    const timer = window.setTimeout(() => setSavedReady(true), 160);
    return () => window.clearTimeout(timer);
  }, []);
  const saved = useData<{ id: string; metadata: LegacyResource }[]>(savedReady ? "/library" : "", revision);

  const searchController = useRef<AbortController | null>(null);
  const detailController = useRef<AbortController | null>(null);
  const progressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const downloads = useRef(new Set<AbortController>());
  const alive = useRef(true);

  useEffect(
    () => {
      alive.current = true;
      return () => {
        alive.current = false;
        searchController.current?.abort();
        detailController.current?.abort();
        if (progressTimer.current) clearTimeout(progressTimer.current);
        for (const ctrl of downloads.current) ctrl.abort();
        downloads.current.clear();
      };
    },
    [],
  );

  useEffect(() => {
    if (!user?.id || activeLibraryTab !== "vault") {
      setVaultRecs(null);
      return;
    }
    const controller = new AbortController();
    const recLang = courseLang === "zh" || courseLang === "vi" ? courseLang : "en";
    const runHydration = () => {
      if (controller.signal.aborted || !alive.current) return;
      void getVaultProgress(controller.signal)
        .then((res) => {
          if (controller.signal.aborted || !alive.current) return;
          const pctMap: Record<string, number> = {};
          const secMap: Record<string, number> = {};
          for (const item of res.items) {
            pctMap[item.resourceId] = item.percent;
            secMap[item.resourceId] = item.sectionIndex;
          }
          setReadProgress((prev) => ({ ...prev, ...pctMap }));
          setServerSections((prev) => ({ ...prev, ...secMap }));
        })
        .catch(() => {});
      void getVaultRecommendations(recLang, controller.signal)
        .then((res) => {
          if (controller.signal.aborted || !alive.current) return;
          setVaultRecs(res);
        })
        .catch(() => {});
    };
    const timer = window.setTimeout(runHydration, 120);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [user?.id, courseLang, activeLibraryTab]);

  // Execute Vault Query
  async function fetchVault() {
    searchController.current?.abort();
    const controller = new AbortController();
    searchController.current = controller;
    setIsSearching(true);
    setSearchError("");

    // Map level groups (OR filter within facet)
    let levels: VaultLevel[] | undefined = undefined;
    if (activeLevelGroup === "foundation") {
      levels = ["A1-A2", "HSK1-3"];
    } else if (activeLevelGroup === "intermediate") {
      levels = ["B1-B2", "HSK4-6"];
    } else if (activeLevelGroup === "advanced" && !beginnerDisclosureActive) {
      levels = ["C1-C2", "HSK7-9", "VSTEP1-6"];
    } else if (beginnerDisclosureActive) {
      levels = ["A1-A2", "B1-B2", "HSK1-3", "HSK4-6"];
    }

    const queryQ = debouncedSearchTerm.trim() ? debouncedSearchTerm.trim().slice(0, 160) : undefined;
    const safePageSize = Math.min(100, Math.max(1, pageSize));

    try {
      const result = await searchVault(
        {
          q: queryQ,
          category: activeCategory !== "all" ? [activeCategory] : undefined,
          language: activeLanguage !== "all" ? [activeLanguage] : undefined,
          level: levels,
          skillTags: selectedSkills.length ? selectedSkills : undefined,
          format: activeFormat !== "all" ? [activeFormat] : undefined,
          ...(maxReadMinutes !== null ? { maxReadMinutes } : {}),
          ...(beginnerDisclosureActive ? { includeAcademicDrafts: false } : {}),
          page,
          pageSize: safePageSize,
        },
        controller.signal,
      );

      if (controller.signal.aborted) return;
      if (result && Array.isArray(result.items)) {
        startTransition(() => {
          setVaultResources(result.items);
          setTotalCount(result.total);
          setPageCount(Math.max(1, result.pageCount));
          setIsUnauthorized(false);
          setDegradedFallback(false);
        });
      }
    } catch (err: unknown) {
      if (controller.signal.aborted) return;
      const apiErr = err as { status?: number; message?: string };
      if (
        apiErr?.status === 401 ||
        apiErr?.message?.includes("401") ||
        apiErr?.message?.includes("Unauthorized")
      ) {
        setIsUnauthorized(true);
        setDegradedFallback(false);
      } else {
        setIsUnauthorized(false);
        setDegradedFallback(true);
      }
      // Fallback adapter: Filter curated items locally
      let filtered = CURATED_FALLBACKS;
      if (beginnerDisclosureActive) {
        filtered = filtered.filter(
          (i) => i.level !== "C1-C2" && i.level !== "HSK7-9",
        );
      }
      if (activeCategory !== "all") {
        filtered = filtered.filter((i) => i.category === activeCategory);
      }
      if (activeLanguage !== "all") {
        filtered = filtered.filter((i) => i.language === activeLanguage);
      }
      if (selectedSkills.length > 0) {
        filtered = filtered.filter((i) =>
          selectedSkills.every((s) => i.skillTags && i.skillTags.includes(s)),
        );
      }
      if (activeFormat !== "all") {
        filtered = filtered.filter((i) => classifyVaultFormat(i) === activeFormat);
      }
      if (maxReadMinutes !== null) {
        filtered = filtered.filter((i) => estimateVaultReadMinutes(i) <= maxReadMinutes);
      }
      if (searchTerm.trim()) {
        const expanded = expandMultilingualQuery(searchTerm);
        const scored = filtered
          .map((item, idx) => ({
            item,
            idx,
            match: scoreMultilingualMatch(expanded, {
              primary: item.title,
              secondary: item.excerpt,
              tags: [
                item.sourcePath,
                item.category,
                item.language,
                item.level,
                ...(item.skillTags ?? []),
              ],
            }),
          }))
          .filter((entry) => entry.match.score > 0);
        const strictHits = scored.filter((entry) => entry.match.strictMatch);
        const pool = strictHits.length > 0 ? strictHits : scored;
        filtered = pool
          .sort((a, b) => {
            if (b.match.score !== a.match.score) return b.match.score - a.match.score;
            return a.idx - b.idx;
          })
          .map((entry) => entry.item);
      }
      setVaultResources(filtered);
      setTotalCount(filtered.length);
      setPageCount(Math.max(1, Math.ceil(filtered.length / safePageSize)));
    } finally {
      if (!controller.signal.aborted) setIsSearching(false);
    }
  }

  useEffect(() => {
    if (activeLibraryTab !== "vault") return;
    void fetchVault();
    return () => {
      searchController.current?.abort();
    };
  }, [activeLibraryTab, debouncedSearchTerm, activeCategory, activeLanguage, activeLevelGroup, activeFormat, maxReadMinutes, selectedSkills, page, beginnerDisclosureActive]);

  // Reset page to 1 when filters change
  function updateFilter<T>(setter: (val: T) => void, val: T) {
    setter(val);
    setPage(1);
  }

  function toggleSkill(sk: VaultSkill) {
    setSelectedSkills((prev) =>
      prev.includes(sk) ? prev.filter((s) => s !== sk) : [...prev, sk],
    );
    setPage(1);
  }

  // Open Resource Detail in Drawer
  async function openDetail(resource: VaultResource) {
    const pillar = TOPIC_PILLAR_BY_ID.get(resource.category);
    const displayTitle = formatVaultDisplayTitle(resource, pillar, locale);
    const displayExcerpt = formatVaultDisplayExcerpt(resource, pillar, locale);
    setActiveDetailId(resource.id);
    setLiveReaderProgressPct(null);
    setDetailData(null);
    setIsLoadingDetail(true);

    detailController.current?.abort();
    const controller = new AbortController();
    detailController.current = controller;

    try {
      const detail = await getVaultResource(resource.id, controller.signal);
      if (controller.signal.aborted || !alive.current) return;
      setDetailData({
        ...detail,
        title: formatVaultDisplayTitle(detail, pillar, locale),
      });
    } catch {
      if (controller.signal.aborted || !alive.current) return;
      // Fallback detail with rich Markdown
      setDetailData({
        ...resource,
        title: displayTitle,
        excerpt: displayExcerpt,
        revision: "fallback",
        markdown: `# ${displayTitle}\n\n**${c.skillsLabel}** ${resource.skillTags.join(", ")}\n\n---\n\n### ${c.studyTopic}\n\n${displayExcerpt}\n\n| English | 中文 | Tiếng Việt |\n| :--- | :--- | :--- |\n| **Core Terminology** | 核心术语 | Thuật ngữ then chốt |\n| **Grammar Pattern** | 核心句型 | Cấu trúc ngữ pháp |\n| **Practical Context** | 实战语境 | Ngữ cảnh thực tế |`,
      });
    } finally {
      if (!controller.signal.aborted && alive.current) setIsLoadingDetail(false);
    }
  }

  // Pin/Bookmark Resource
  async function pinResource(id: string) {
    try {
      await api("/library/save", "POST", { resourceId: id });
      if (alive.current) {
        setPinnedIds((prev) => new Set(prev).add(id));
        setRevision((n) => n + 1);
      }
    } catch (e) {
      if (alive.current) setSearchError(e as Error);
    }
  }

  // Download File (Required by tests/native/library-download-lifecycle.mts)
  async function download(id: string) {
    const controller = new AbortController();
    downloads.current.add(controller);
    try {
      const data = await api<{ filename: string; content: string }>(
        `/library/${id}/download`,
        "GET",
        undefined,
        controller.signal,
      );
      if (controller.signal.aborted) return;
      const url = URL.createObjectURL(
        new Blob([data.content], { type: "text/plain;charset=utf-8" }),
      );
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = data.filename;
      anchor.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      if (!controller.signal.aborted) setSearchError(error as Error);
    } finally {
      downloads.current.delete(controller);
    }
  }

  function downloadMarkdown(detail: VaultResourceDetail) {
    const blob = new Blob([detail.markdown], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${detail.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.md`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function resetAllFilters() {
    setSearchTerm("");
    setActiveCategory("all");
    setActiveLanguage("all");
    setActiveLevelGroup("all");
    setActiveFormat("all");
    setMaxReadMinutes(null);
    setSelectedSkills([]);
    setShowSkillsPanel(false);
    setPage(1);
  }

  const isSyncedToCourse = activeLanguage === courseLang;
  const advancedFilterCount =
    (activeCategory !== "all" ? 1 : 0) +
    (activeLevelGroup !== "all" ? 1 : 0) +
    (activeFormat !== "all" ? 1 : 0) +
    (maxReadMinutes !== null ? 1 : 0) +
    selectedSkills.length;
  const advancedFiltersLabel =
    locale === "vi" ? "Bộ lọc" : locale === "zh" ? "筛选" : "Filters";
  const hasActiveFilters =
    Boolean(searchTerm.trim()) ||
    activeCategory !== "all" ||
    activeLanguage !== "all" ||
    activeLevelGroup !== "all" ||
    activeFormat !== "all" ||
    maxReadMinutes !== null ||
    selectedSkills.length > 0;
  const skillLabel = (sk: VaultSkill) =>
    sk === "reading"
      ? (locale === "vi" ? "Đọc" : locale === "zh" ? "阅读" : "Reading")
      : sk === "listening"
        ? (locale === "vi" ? "Nghe" : locale === "zh" ? "听力" : "Listening")
        : sk === "writing"
          ? (locale === "vi" ? "Viết" : locale === "zh" ? "书写" : "Writing")
          : sk === "speaking"
            ? (locale === "vi" ? "Nói" : locale === "zh" ? "口语" : "Speaking")
            : sk === "vocabulary"
              ? (locale === "vi" ? "Từ vựng" : locale === "zh" ? "词汇" : "Vocab")
              : (locale === "vi" ? "Ngữ pháp" : locale === "zh" ? "语法" : "Grammar");
  const formatLabel = (fmt: VaultFormat) =>
    fmt === "graded-reader"
      ? (locale === "vi" ? "Bài đọc phân cấp" : locale === "zh" ? "分级阅读" : "Graded Readers")
      : fmt === "reference"
        ? (locale === "vi" ? "Ngữ pháp & Tra cứu" : locale === "zh" ? "语法与参考" : "Grammar & Reference")
        : fmt === "exam-prep"
          ? (locale === "vi" ? "Luyện đề thi" : locale === "zh" ? "考级真题" : "Exam Prep")
          : (locale === "vi" ? "Hướng dẫn học" : locale === "zh" ? "学习指南" : "Study Guides");
  const intentCounts = useMemo(
    () =>
      vaultResources.reduce<Record<VaultFormat, number>>(
        (acc, item) => {
          const fmt = classifyVaultFormat(item);
          acc[fmt] += 1;
          return acc;
        },
        { "graded-reader": 0, reference: 0, "exam-prep": 0, "study-guide": 0 },
      ),
    [vaultResources],
  );
  const backToLibraryLabel =
    locale === "vi" ? "Quay lại thư viện" : locale === "zh" ? "返回资料库" : "Back to library";
  const folderTagLabel =
    locale === "vi" ? "Gắn nhãn thư mục" : locale === "zh" ? "分类标签" : "Folder tag";
  const [liveReaderProgressPct, setLiveReaderProgressPct] = useState<number | null>(null);
  const currentProgressPct = detailData
    ? (liveReaderProgressPct ?? readProgress[detailData.id] ?? 0)
    : 0;
  const nextRecommendedResource: VaultResource | null = useMemo(() => {
    if (!detailData) return null;
    const recCandidate = vaultRecs?.recommendedForLevel.find((item) => item.id !== detailData.id);
    if (recCandidate) return recCandidate;
    const currentIdx = vaultResources.findIndex((item) => item.id === detailData.id);
    if (currentIdx >= 0 && currentIdx + 1 < vaultResources.length) {
      return vaultResources[currentIdx + 1] ?? null;
    }
    return vaultResources.find((item) => item.id !== detailData.id) ?? null;
  }, [detailData, vaultRecs, vaultResources]);
  const nextRecommendedTitle = useMemo(
    () =>
      nextRecommendedResource
        ? formatVaultDisplayTitle(
            nextRecommendedResource,
            TOPIC_PILLAR_BY_ID.get(nextRecommendedResource.category),
            locale,
          )
        : undefined,
    [locale, nextRecommendedResource],
  );
  const cleanDetailMarkdown = useMemo(
    () => (detailData ? stripVaultReaderMetadata(detailData.markdown, detailData.title) : ""),
    [detailData],
  );
  const visibleVaultCards = useMemo(
    () =>
      vaultResources
        .filter((r) => activeTagFilter === "all" || folderTags[r.id] === activeTagFilter)
        .map((r) => {
          const pillar = TOPIC_PILLAR_BY_ID.get(r.category);
          return {
            resource: r,
            displayTitle: formatVaultCardTitleCase(formatVaultDisplayTitle(r, pillar, locale)),
            displayExcerpt: formatVaultDisplayExcerpt(r, pillar, locale),
            estMinutes: estimateVaultReadMinutes(r),
            docFormat: classifyVaultFormat(r),
          };
        }),
    [activeTagFilter, folderTags, locale, vaultResources],
  );

  return (
    <div className="smart-vault-container">
      <header className="vault-hero-header vault-focus-header">
        <div className="vault-hero-top-row">
          <div className="vault-focus-heading-copy">
            <h1 className="vault-hero-title">{t("library")}</h1>
            {activeLibraryTab === "vault" && (
              <span className="vault-focus-count">{c.foundStats(totalCount)}</span>
            )}
          </div>
          <div className="vault-focus-header-actions">
            <div
              className="library-subtabs"
              role="tablist"
              aria-label={t("library")}
              data-testid="library-subtabs"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeLibraryTab === "vault"}
                className={`library-subtab-btn ${activeLibraryTab === "vault" ? "is-active" : ""}`}
                data-testid="library-tab-vault"
                onClick={() => switchLibraryTab("vault")}
              >
                {t("vaultLibraryTab")}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeLibraryTab === "my-docs"}
                className={`library-subtab-btn ${activeLibraryTab === "my-docs" ? "is-active" : ""}`}
                data-testid="library-tab-my-docs"
                onClick={() => switchLibraryTab("my-docs")}
              >
                {t("myDocs")}
              </button>
            </div>
            {activeLibraryTab === "vault" && beginnerDisclosureActive && changeOnboardingMode && (
              <button
                type="button"
                className="vault-ribbon-sync-btn"
                data-testid="library-unlock-all-btn"
                onClick={() => changeOnboardingMode("standard")}
              >
                <span>{unlockAllFeaturesLabel(locale)}</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {activeLibraryTab === "my-docs" ? (
        <Suspense
          fallback={
            <div className="drawer-loading-state" data-testid="user-docs-loading">
              <CircleNotch size={24} weight="bold" className="spinning-sparkle" aria-hidden="true" />
              <p>{t("loading")}</p>
            </div>
          }
        >
          <UserDocsStudio />
        </Suspense>
      ) : (
        <>

      <section className="vault-filter-panel vault-focus-toolbar" data-testid="vault-focus-toolbar" aria-label="Vault Filters">
        <div className="vault-command-bar">
          <div className="instant-search-box">
            <label htmlFor={searchInputId} className="visually-hidden">{t("search")}</label>
            <MagnifyingGlass size={18} weight="bold" className="search-icon" aria-hidden="true" />
            <input
              id={searchInputId}
              name="vaultSearch"
              type="search"
              aria-label={t("search")}
              placeholder={c.searchPlaceholder}
              value={searchTerm}
              onChange={(e) => updateFilter(setSearchTerm, e.target.value)}
            />
            {searchTerm && (
              <button
                type="button"
                className="clear-search-btn"
                aria-label={c.drawerClose}
                onClick={() => updateFilter(setSearchTerm, "")}
              >
                <X size={14} weight="bold" />
              </button>
            )}
          </div>

          <div className="vault-primary-switcher" data-testid="vault-primary-switcher" role="group" aria-label={c.allLanguages}>
            <label htmlFor={langSelectId} className="visually-hidden">{c.allLanguages}</label>
            <select
              id={langSelectId}
              name="vaultLanguage"
              className="vault-select-control vault-primary-lang-select"
              aria-label={c.allLanguages}
              value={activeLanguage}
              onChange={(e) => updateFilter(setActiveLanguage, e.target.value as VaultLanguage | "all")}
            >
              <option value="all">{c.allLanguages}</option>
              <option value="en">{c.langEn}</option>
              <option value="zh">{c.langZh}</option>
              <option value="vi">{c.langVi}</option>
              <option value="trilingual">{c.langTrilingual}</option>
            </select>
            <button
              type="button"
              className={`vault-ribbon-sync-btn ${isSyncedToCourse ? "is-active" : ""}`}
              aria-pressed={isSyncedToCourse}
              onClick={() => updateFilter(setActiveLanguage, isSyncedToCourse ? "all" : courseLang)}
            >
              {courseLang.toUpperCase()}
            </button>
          </div>

          <button
            type="button"
            className={`vault-filters-toggle-btn ${showFiltersDrawer || advancedFilterCount > 0 ? "is-active" : ""}`}
            data-testid="vault-filters-toggle"
            aria-expanded={showFiltersDrawer}
            aria-controls={filtersDrawerId}
            onClick={() => setShowFiltersDrawer((v) => !v)}
          >
            <span>{advancedFiltersLabel}</span>
            {advancedFilterCount > 0 && (
              <span className="vault-skill-count-badge">{advancedFilterCount}</span>
            )}
            <svg
              width="13"
              height="13"
              viewBox="0 0 12 12"
              fill="none"
              aria-hidden="true"
              className={`vault-toggle-chevron ${showFiltersDrawer ? "is-open" : ""}`}
            >
              <path
                d="M3 4.5L6 7.5L9 4.5"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>

        <div
          id={filtersDrawerId}
          className={`vault-more-filters-drawer ${showFiltersDrawer ? "is-open" : ""}`}
          data-testid="vault-advanced-filters"
          data-state={showFiltersDrawer ? "open" : "closed"}
          hidden={!showFiltersDrawer}
        >
          <div className="vault-more-filters-body">
            <div className="vault-more-filters-row">
              <label htmlFor={levelSelectId} className="visually-hidden">{c.allLevels}</label>
              <select
                id={levelSelectId}
                name="vaultLevel"
                className="vault-select-control"
                aria-label={c.allLevels}
                value={activeLevelGroup}
                onChange={(e) =>
                  updateFilter(
                    setActiveLevelGroup,
                    e.target.value as "all" | "foundation" | "intermediate" | "advanced",
                  )
                }
              >
                <option value="all">{c.allLevels}</option>
                <option value="foundation">{c.levelFoundation}</option>
                <option value="intermediate">{c.levelIntermediate}</option>
                {!beginnerDisclosureActive && (
                  <option value="advanced">{c.levelAdvanced}</option>
                )}
              </select>

              <label htmlFor={formatSelectId} className="visually-hidden">
                {locale === "vi" ? "Định dạng học liệu" : locale === "zh" ? "资料格式" : "Format"}
              </label>
              <select
                id={formatSelectId}
                name="vaultFormat"
                className="vault-select-control"
                data-testid="vault-format-filter"
                aria-label={locale === "vi" ? "Định dạng học liệu" : locale === "zh" ? "资料格式" : "Format"}
                value={activeFormat}
                onChange={(e) => updateFilter(setActiveFormat, e.target.value as VaultFormat | "all")}
              >
                <option value="all">{locale === "vi" ? "Mọi định dạng" : locale === "zh" ? "全部格式" : "All formats"}</option>
                {vaultFormats.map((fmt) => (
                  <option key={fmt} value={fmt}>
                    {fmt === "graded-reader"
                      ? (locale === "vi" ? "Bài đọc phân cấp" : locale === "zh" ? "分级阅读" : "Graded Reader")
                      : fmt === "reference"
                        ? (locale === "vi" ? "Tra cứu ngữ pháp" : locale === "zh" ? "语法参考" : "Reference")
                        : fmt === "exam-prep"
                          ? (locale === "vi" ? "Luyện đề" : locale === "zh" ? "考级练习" : "Exam Prep")
                          : (locale === "vi" ? "Hướng dẫn học" : locale === "zh" ? "学习指南" : "Study Guide")}
                  </option>
                ))}
              </select>

              <label htmlFor={timeSelectId} className="visually-hidden">
                {locale === "vi" ? "Thời lượng đọc" : locale === "zh" ? "阅读时长" : "Read time"}
              </label>
              <select
                id={timeSelectId}
                name="vaultMaxReadMinutes"
                className="vault-select-control"
                data-testid="vault-time-filter"
                aria-label={locale === "vi" ? "Thời lượng đọc" : locale === "zh" ? "阅读时长" : "Read time"}
                value={maxReadMinutes === null ? "all" : String(maxReadMinutes)}
                onChange={(e) => {
                  const v = e.target.value;
                  updateFilter(setMaxReadMinutes, v === "all" ? null : Number(v));
                }}
              >
                <option value="all">{locale === "vi" ? "Mọi thời lượng" : locale === "zh" ? "全部时长" : "Any length"}</option>
                <option value="5">{"<= 5m"}</option>
                <option value="10">{"<= 10m"}</option>
                <option value="20">{"<= 20m"}</option>
              </select>

              <button
                type="button"
                className={`vault-skills-toggle-btn ${showSkillsPanel || selectedSkills.length > 0 ? "is-open" : ""}`}
                aria-expanded={showSkillsPanel}
                onClick={() => setShowSkillsPanel((v) => !v)}
              >
                <span>{c.skillsLabel.replace(/[:：]\s*$/, "")}</span>
                <svg
                  width="13"
                  height="13"
                  viewBox="0 0 12 12"
                  fill="none"
                  aria-hidden="true"
                  className={`vault-toggle-chevron ${showSkillsPanel ? "is-open" : ""}`}
                >
                  <path
                    d="M3 4.5L6 7.5L9 4.5"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                {selectedSkills.length > 0 && (
                  <span className="vault-skill-count-badge">{selectedSkills.length}</span>
                )}
              </button>
            </div>

            <div
              className="vault-intent-strip"
              role="group"
              aria-label={locale === "vi" ? "Nhóm mục tiêu tự học" : locale === "zh" ? "学习目标分组" : "Study intent"}
              data-testid="vault-intent-strip"
            >
              <button
                type="button"
                className={`vault-intent-pill ${activeFormat === "all" ? "is-active" : ""}`}
                aria-pressed={activeFormat === "all"}
                onClick={() => updateFilter(setActiveFormat, "all")}
              >
                <span>{locale === "vi" ? "Tất cả mục tiêu" : locale === "zh" ? "全部类型" : "All study modes"}</span>
              </button>
              {vaultFormats.map((fmt) => (
                <button
                  key={fmt}
                  type="button"
                  className={`vault-intent-pill ${activeFormat === fmt ? "is-active" : ""}`}
                  aria-pressed={activeFormat === fmt}
                  onClick={() => updateFilter(setActiveFormat, activeFormat === fmt ? "all" : fmt)}
                >
                  <span>{formatLabel(fmt)}</span>
                  {intentCounts[fmt] > 0 && (
                    <span className="vault-intent-count">{intentCounts[fmt]}</span>
                  )}
                </button>
              ))}
            </div>

            <div className="pillar-tabs-track" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={activeCategory === "all"}
                className={`pillar-tab-btn ${activeCategory === "all" ? "active" : ""}`}
                onClick={() => updateFilter(setActiveCategory, "all")}
              >
                <BookOpenText size={16} weight="bold" />
                <span>{c.allTopics}</span>
              </button>

              {TOPIC_PILLARS.map((p) => {
                const Icon = p.icon;
                const isSelected = activeCategory === p.id;
                return (
                  <button
                    type="button"
                    key={p.id}
                    role="tab"
                    aria-selected={isSelected}
                    className={`pillar-tab-btn ${isSelected ? "active" : ""}`}
                    style={
                      {
                        "--pillar-accent": p.color,
                        "--pillar-light-accent": p.lightColor,
                        "--pillar-bg": p.badgeBg,
                      } as React.CSSProperties
                    }
                    onClick={() => updateFilter(setActiveCategory, p.id)}
                  >
                    <Icon size={16} weight="bold" />
                    <span>{p.name[locale] || p.name.vi}</span>
                  </button>
                );
              })}
            </div>

            {(showSkillsPanel || selectedSkills.length > 0) && (
              <div className="vault-skill-drawer">
                <div className="filter-pill-group skill-tags-group" role="group" aria-label={c.skillsLabel}>
                  <span className="filter-group-label">{c.skillsLabel}</span>
                  {vaultSkills.map((sk) => {
                    const isSelected = selectedSkills.includes(sk);
                    return (
                      <button
                        type="button"
                        key={sk}
                        aria-pressed={isSelected}
                        className={`filter-pill-btn skill-pill ${isSelected ? "active" : ""}`}
                        onClick={() => toggleSkill(sk)}
                      >
                        {skillLabel(sk)}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        {hasActiveFilters && (
          <div className="vault-active-filters" role="region" aria-label={locale === "vi" ? "Bộ lọc đang bật" : locale === "zh" ? "当前筛选条件" : "Active filters"}>
            <div className="vault-active-chips">
              {activeCategory !== "all" && (
                <button
                  type="button"
                  className="vault-filter-chip"
                  onClick={() => updateFilter(setActiveCategory, "all")}
                >
                  <span>{TOPIC_PILLAR_BY_ID.get(activeCategory)?.name[locale] ?? activeCategory}</span>
                  <X size={12} weight="bold" />
                </button>
              )}
              {activeLanguage !== "all" && (
                <button
                  type="button"
                  className="vault-filter-chip"
                  onClick={() => updateFilter(setActiveLanguage, "all")}
                >
                  <span>{activeLanguage.toUpperCase()}</span>
                  <X size={12} weight="bold" />
                </button>
              )}
              {activeLevelGroup !== "all" && (
                <button
                  type="button"
                  className="vault-filter-chip"
                  onClick={() => updateFilter(setActiveLevelGroup, "all")}
                >
                  <span>
                    {activeLevelGroup === "foundation"
                      ? c.levelFoundation
                      : activeLevelGroup === "intermediate"
                        ? c.levelIntermediate
                        : c.levelAdvanced}
                  </span>
                  <X size={12} weight="bold" />
                </button>
              )}
              {activeFormat !== "all" && (
                <button
                  type="button"
                  className="vault-filter-chip"
                  onClick={() => updateFilter(setActiveFormat, "all")}
                >
                  <span>{formatLabel(activeFormat)}</span>
                  <X size={12} weight="bold" />
                </button>
              )}
              {maxReadMinutes !== null && (
                <button
                  type="button"
                  className="vault-filter-chip"
                  onClick={() => updateFilter(setMaxReadMinutes, null)}
                >
                  <span>{`<= ${maxReadMinutes}m`}</span>
                  <X size={12} weight="bold" />
                </button>
              )}
              {selectedSkills.map((sk) => (
                <button
                  key={sk}
                  type="button"
                  className="vault-filter-chip"
                  onClick={() => toggleSkill(sk)}
                >
                  <span>{skillLabel(sk)}</span>
                  <X size={12} weight="bold" />
                </button>
              ))}
            </div>
            <button
              type="button"
              className="vault-reset-btn"
              onClick={resetAllFilters}
            >
              {locale === "vi" ? "Xóa bộ lọc" : locale === "zh" ? "重置筛选" : "Clear filters"}
            </button>
          </div>
        )}
      </section>

      {/* Guest Mode / Unauthorized Notice Banner (Liquid Glass) */}
      {isUnauthorized && (
        <div
          className="card glass-card vault-auth-notice-banner"
          data-testid="vault-guest-mode-banner"
          role="status"
        >
          <div className="auth-notice-icon-box">
            <Compass size={22} weight="fill" />
          </div>
          <div className="auth-notice-content">
            <h2 className="vault-auth-notice-title">
              {locale === "vi"
                ? "Đang duyệt ở chế độ Tài liệu mẫu (Khách / Guest Mode)"
                : locale === "zh"
                  ? "当前处于范例资源浏览模式（访客模式）"
                  : "Browsing in Curated Sample Mode (Guest Mode)"}
            </h2>
            <p>
              {locale === "vi"
                ? "Đăng nhập để mở khóa toàn bộ kho bài đọc đối chiếu tam ngữ Anh - Trung - Việt và lưu tài liệu vào lộ trình học hàng ngày."
                : locale === "zh"
                  ? "请登录您的账号，以解锁全部英中越三语对照阅读资料并同步至每日学习计划。"
                  : "Sign in to unlock the full English, Chinese, and Vietnamese reading library and pin topics to your study plan."}
            </p>
          </div>
          <div className="auth-notice-actions">
            <button
              type="button"
              className="vault-login-cta-btn"
              onClick={() => go("home")}
            >
              <span>{locale === "vi" ? "Đăng nhập ngay" : locale === "zh" ? "立即登录" : "Sign In Now"}</span>
            </button>
          </div>
        </div>
      )}

      <Alert>{searchError}</Alert>
      {degradedFallback && (
        <div role="status" className="alert" data-testid="vault-degraded-banner">
          {locale === "vi"
            ? "Đang hiển thị kho học liệu dự phòng cục bộ do kết nối máy chủ gián đoạn."
            : locale === "zh"
              ? "服务器连接暂时中断，正在展示本地精选备用资料。"
              : "Showing cached starter vault items because the live search service is temporarily unreachable."}
        </div>
      )}
      <div className="visually-hidden" aria-live="polite" data-testid="vault-live-count">
        {totalCount}
      </div>

      {/* 4. Smart Resource Grid (12 Cards per Page) */}
      {Object.keys(folderTags).length > 0 && (
        <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", alignItems: "center", marginBottom: "10px" }}>
          {(["all", "To Review", "Grammar", "Vocab"] as const).map((tag) => (
            <button
              key={tag}
              type="button"
              className={`mini-pill ${activeTagFilter === tag ? "active" : ""}`}
              onClick={() => setActiveTagFilter(tag)}
            >
              {tag === "all" ? (locale === "vi" ? "Tất cả thẻ" : locale === "zh" ? "全部标签" : "All tags") : tag}
            </button>
          ))}
        </div>
      )}
      {vaultRecs && vaultRecs.continueReading.length > 0 && !hasActiveFilters && page === 1 && (
        <section className="vault-resume-strip" data-testid="vault-shelf-continue" aria-label={locale === "vi" ? "Đọc tiếp" : locale === "zh" ? "继续阅读" : "Continue reading"}>
          {vaultRecs.continueReading.slice(0, 1).map(({ resource, progress }) => (
            <button
              key={resource.id}
              type="button"
              className="vault-resume-bar"
              onClick={() => void openDetail(resource)}
            >
              <span className="vault-resume-label">
                {locale === "vi" ? "Đọc tiếp" : locale === "zh" ? "继续阅读" : "Continue reading"}
              </span>
              <strong className="vault-resume-title">
                {formatVaultCardTitleCase(
                  formatVaultDisplayTitle(resource, TOPIC_PILLAR_BY_ID.get(resource.category), locale),
                )}
              </strong>
              <span className="badge vault-resume-pct">{progress.percent}%</span>
            </button>
          ))}
        </section>
      )}

      <div className="resource-grid smart-vault-grid" role="region" aria-label="Vault Resources">
        {visibleVaultCards.map(({ resource: r, displayTitle, displayExcerpt, estMinutes, docFormat }) => {
          const isPinned = pinnedIds.has(r.id);
          const docProgress = readProgress[r.id] ?? 0;

          return (
            <article className="card vault-resource-card" key={r.id}>
              <div className="vault-card-badges">
                <span className="vault-format-tag">{formatLabel(docFormat)}</span>
                <span
                  className="vault-card-meta-inline muted"
                  title={locale === "vi" ? "Trình độ và thời gian đọc ước tính" : locale === "zh" ? "难度与预计阅读时长" : "Level and estimated reading time"}
                >
                  {r.level} · {docProgress > 0 ? `${docProgress}% · ~${estMinutes}m` : `~${estMinutes}m`}
                </span>
              </div>

              <h2 className="vault-card-title">{displayTitle}</h2>
              <p className="vault-card-excerpt">{displayExcerpt}</p>

              <div className="vault-card-actions">
                <button
                  type="button"
                  className="study-topic-btn"
                  onClick={() => void openDetail(r)}
                >
                  <BookOpenText size={16} weight="bold" />
                  <span>{c.studyTopic}</span>
                </button>

                <button
                  type="button"
                  className={`save-resource-btn ${isPinned ? "pinned" : ""}`}
                  onClick={() => void pinResource(r.id)}
                  title={c.pinToPath}
                >
                  {isPinned ? (
                    <>
                      <Check size={16} weight="bold" color="#10B981" />
                      <span>{c.pinned}</span>
                    </>
                  ) : (
                    <>
                      <BookmarkSimple size={16} weight="bold" />
                      <span>{t("save")}</span>
                    </>
                  )}
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {vaultResources.length === 0 && !isSearching && (
        <Empty>{c.noResults}</Empty>
      )}

      {/* 5. Liquid Glass Pagination Bar */}
      {pageCount > 1 && (
        <nav className="vault-pagination-bar" aria-label="Pagination">
          <button
            type="button"
            className="vault-page-btn"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            <CaretLeft size={16} weight="bold" />
            <span>{c.prevPage}</span>
          </button>

          <span className="vault-page-info">{c.pageDisplay(page, pageCount)}</span>

          <button
            type="button"
            className="vault-page-btn"
            disabled={page >= pageCount}
            onClick={() => setPage((p) => Math.min(pageCount, p + 1))}
          >
            <span>{c.nextPage}</span>
            <CaretRight size={16} weight="bold" />
          </button>
        </nav>
      )}

      {/* 6. Slide-Over Study Detail Drawer / Modal */}
      {activeDetailId && (
        <AccessibleModal
          open
          modal3d
          labelledBy="vault-drawer-title"
          className="vault-drawer-overlay"
          dialogClassName="vault-drawer-panel vault-study-workspace"
          onClose={() => setActiveDetailId(null)}
        >
            <header className="drawer-header vault-reader-header">
              <div className="vault-reader-header-left">
                <button
                  type="button"
                  className="vault-reader-icon-btn"
                  title={backToLibraryLabel}
                  aria-label={backToLibraryLabel}
                  onClick={() => setActiveDetailId(null)}
                  data-testid="vault-reader-back-btn"
                >
                  <ArrowLeft size={18} weight="bold" aria-hidden="true" />
                </button>
                <div className="drawer-title-box">
                  <h2 className="drawer-title" id="vault-drawer-title">
                    {detailData?.title || c.loadingDetail}
                  </h2>
                  <div className="vault-reader-meta-row">
                    {detailData ? (
                      <>
                        <span className="drawer-source-path">
                          {formatLabel(classifyVaultFormat(detailData))} · {detailData.level} · {detailData.language.toUpperCase()} · ~{estimateVaultReadMinutes(detailData)}m
                        </span>
                        <span className="vault-reader-progress-row">
                          <progress
                            className="vault-reader-progress-bar"
                            value={currentProgressPct}
                            max={100}
                            aria-label={locale === "vi" ? "Tiến độ đọc" : locale === "zh" ? "阅读进度" : "Reading progress"}
                          />
                          <span className="vault-reader-progress-pct">{currentProgressPct}%</span>
                        </span>
                      </>
                    ) : (
                      <span className="drawer-source-path">{c.drawerTag}</span>
                    )}
                  </div>
                </div>
              </div>

              <div className="vault-reader-actions" role="toolbar" aria-label={c.drawerTag}>
                {detailData && detailData.sourcePath.split("/").at(-1)?.startsWith("testbank-") && (
                  <button
                    type="button"
                    className="drawer-toolbar-btn primary"
                    onClick={() => go(`mock-exams/${encodeURIComponent(detailData.sourcePath)}`)}
                  >
                    {locale === "vi" ? "Làm đề thi thử" : locale === "zh" ? "开始模拟练习" : "Practice Test"}
                  </button>
                )}
                {detailData && (
                  <>
                    <button
                      type="button"
                      className="vault-reader-icon-btn"
                      aria-label={c.listenAudio}
                      title={c.listenAudio}
                      onClick={() => playDialogueSpeech((detailData.excerpt || detailData.title).slice(0, 300))}
                      data-testid="vault-reader-audio-btn"
                    >
                      <SpeakerHigh size={18} weight="bold" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      className="vault-reader-icon-btn"
                      aria-label={c.askAI}
                      title={c.askAI}
                      onClick={() => {
                        const path = `library/${detailData.id}`;
                        if (location.hash.slice(1) !== path) go(path);
                        window.dispatchEvent(new Event("polyglot.open-assistant"));
                      }}
                      data-testid="vault-reader-ai-btn"
                    >
                      <ChatCenteredDots size={18} weight="bold" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      className="vault-reader-icon-btn"
                      aria-label={c.downloadMd}
                      title={c.downloadMd}
                      onClick={() => downloadMarkdown(detailData)}
                      data-testid="vault-reader-download-btn"
                    >
                      <DownloadSimple size={18} weight="bold" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      className={`vault-reader-icon-btn ${pinnedIds.has(detailData.id) ? "is-active" : ""}`}
                      aria-pressed={pinnedIds.has(detailData.id)}
                      aria-label={pinnedIds.has(detailData.id) ? c.pinned : c.pinToPath}
                      title={pinnedIds.has(detailData.id) ? c.pinned : c.pinToPath}
                      onClick={() => void pinResource(detailData.id)}
                      data-testid="vault-reader-pin-btn"
                    >
                      {pinnedIds.has(detailData.id) ? (
                        <Check size={18} weight="bold" aria-hidden="true" />
                      ) : (
                        <BookmarkSimple size={18} weight="bold" aria-hidden="true" />
                      )}
                    </button>
                    <span
                      className={`icon-select-control vault-reader-tag-select ${folderTags[detailData.id] ? "is-active" : ""}`}
                      title={folderTags[detailData.id] ? `${folderTagLabel}: ${folderTags[detailData.id]}` : folderTagLabel}
                    >
                      <label htmlFor={folderTagSelectId} className="visually-hidden">{folderTagLabel}</label>
                      <FolderOpen size={18} weight="bold" aria-hidden="true" />
                      <select
                        id={folderTagSelectId}
                        name="vaultFolderTag"
                        aria-label={folderTagLabel}
                        title={folderTags[detailData.id] ? `${folderTagLabel}: ${folderTags[detailData.id]}` : folderTagLabel}
                        value={folderTags[detailData.id] ?? ""}
                        onChange={(e) => assignFolderTag(detailData.id, e.target.value)}
                      >
                        <option value="">{folderTagLabel}</option>
                        <option value="To Review">To Review</option>
                        <option value="Grammar">Grammar</option>
                        <option value="Vocab">Vocab</option>
                      </select>
                    </span>
                  </>
                )}
                <button
                  type="button"
                  className="drawer-close-btn vault-reader-icon-btn"
                  title={c.drawerClose}
                  aria-label={c.drawerClose}
                  onClick={() => setActiveDetailId(null)}
                >
                  <X size={18} weight="bold" aria-hidden="true" />
                </button>
              </div>
            </header>

            <div
              className="drawer-body vault-reader-scroll-body"
              data-lenis-prevent
              ref={drawerBodyRef}
            >
              {isLoadingDetail ? (
                <div className="drawer-loading-state">
                  <CircleNotch size={24} weight="bold" className="spinning-sparkle" aria-hidden="true" />
                  <p>{c.loadingDetail}</p>
                </div>
              ) : detailData ? (
                <Suspense
                  fallback={
                    <div className="drawer-loading-state">
                      <CircleNotch size={24} weight="bold" className="spinning-sparkle" aria-hidden="true" />
                      <p>{c.loadingDetail}</p>
                    </div>
                  }
                >
                <VaultActiveReader
                  detail={detailData}
                  cleanMarkdown={cleanDetailMarkdown}
                  locale={locale}
                  userId={mineUserId}
                  initialSectionIndex={serverSections[detailData.id] ?? 0}
                  minedCards={minedCards}
                  nextResource={nextRecommendedResource}
                  nextResourceTitle={nextRecommendedTitle}
                  scrollContainerRef={drawerBodyRef}
                  onOpenResource={(res) => void openDetail(res)}
                  onMinedCardsChange={setMinedCards}
                  onProgressSnapshot={(pct) => setLiveReaderProgressPct(pct)}
                  onProgressChange={(sectionIdx, totalSecs, pct, completed) => {
                    setLiveReaderProgressPct(pct);
                    setServerSections((prev) => ({ ...prev, [detailData.id]: sectionIdx }));
                    setReadProgress((prev) => {
                      const next = { ...prev, [detailData.id]: pct };
                      try {
                        localStorage.setItem(`polyglot.vault.progress.${mineUserId}`, JSON.stringify(next));
                      } catch {}
                      return next;
                    });
                    if (user?.id) {
                      if (progressTimer.current) clearTimeout(progressTimer.current);
                      const lang: "en" | "zh" | "vi" =
                        detailData.language === "zh"
                          ? "zh"
                          : detailData.language === "vi"
                            ? "vi"
                            : "en";
                      progressTimer.current = setTimeout(() => {
                        void saveVaultProgress(detailData.id, {
                          sectionIndex: sectionIdx,
                          totalSections: totalSecs,
                          percent: pct,
                          completed,
                          language: lang,
                        }).catch(() => {});
                      }, 180);
                    }
                  }}
                  onAskTutorSection={(sectionHeading, sectionPreview) => {
                    const prompt =
                      locale === "vi"
                        ? `Giải thích đơn giản đoạn "${sectionHeading}" trong bài "${detailData.title}": ${sectionPreview}`
                        : locale === "zh"
                          ? `请用通俗的话讲解《${detailData.title}》中的“${sectionHeading}”部分：${sectionPreview}`
                          : `Explain simply the section "${sectionHeading}" from "${detailData.title}": ${sectionPreview}`;
                    const path = `library/${detailData.id}`;
                    const dispatchOpen = () =>
                      window.dispatchEvent(
                        new CustomEvent("polyglot.open-assistant", {
                          detail: { prompt },
                        }),
                      );
                    if (location.hash.slice(1) === path) {
                      dispatchOpen();
                    } else {
                      go(path);
                      setTimeout(dispatchOpen, 120);
                    }
                  }}
                />
                </Suspense>
              ) : null}
            </div>
        </AccessibleModal>
      )}

      {/* 7. Preserved Saved Resources Section (Preserves tests/native/library-download-lifecycle.mts) */}
      <section className="saved-resources-section" aria-label="Saved Resources">
        <h2>{t("saved")}</h2>
        <LoadState {...saved} />
        {saved.data?.length ? (
          <div className="saved-resources-list">
            {saved.data.map((r) => (
              <div className="saved-row" key={r.id}>
                <h3>{r.metadata.title}</h3>
                <div className="saved-actions">
                  <button onClick={() => void download(r.id)}>{t("download")}</button>
                  <button
                    onClick={() =>
                      void api(`/library/${r.id}`, "DELETE")
                        .then(() => setRevision((n) => n + 1))
                        .catch((e) => setSearchError(e))
                    }
                  >
                    {t("remove")}
                  </button>
                  <button
                    onClick={() => {
                      const path = `library/${r.id}`;
                      if (location.hash.slice(1) === path)
                        window.dispatchEvent(new Event("polyglot.open-assistant"));
                      else go(path);
                    }}
                  >
                    {assistantCopy(locale).askResource}
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <Empty>{t("noSaved")}</Empty>
        )}
      </section>

      {/* Legacy Search Fallback for Basic compatibility */}
      <ValidatedForm
        className="search-bar"
        style={{ display: "none" }}
        onSubmit={(e) => {
          e.preventDefault();
          void fetchVault();
        }}
      >
        <label htmlFor={legacySearchInputId} className="visually-hidden">{t("search")}</label>
        <input
          id={legacySearchInputId}
          name="vaultLegacySearch"
          aria-label={t("search")}
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
        <label htmlFor={legacyLangSelectId} className="visually-hidden">{t("language")}</label>
        <select
          id={legacyLangSelectId}
          name="vaultLegacyLanguage"
          aria-label={t("language")}
          value={activeLanguage}
          onChange={(e) =>
            setActiveLanguage(e.target.value as VaultLanguage | "all")
          }
        >
          <option value="en">English</option>
          <option value="zh">中文</option>
        </select>
        <button className="primary" disabled={isSearching}>
          {isSearching ? t("loading") : t("search")}
        </button>
      </ValidatedForm>
        </>
      )}
    </div>
  );
}
