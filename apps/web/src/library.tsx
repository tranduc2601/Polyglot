import React, { useEffect, useRef, useState, useId } from "react";
import {
  api,
  useData,
  searchVault,
  getVaultResource,
  type DisplayError,
} from "./api.js";
import { useApp } from "./context.js";
import { assistantCopy } from "./assistant-copy.js";
import { unlockAllFeaturesLabel } from "./onboarding-state.js";
import { Alert, Empty, LoadState, ValidatedForm } from "./ui.js";
import type {
  VaultCategory,
  VaultLanguage,
  VaultLevel,
  VaultResource,
  VaultResourceDetail,
  VaultSkill,
} from "../../../packages/contracts/vault.js";
import { vaultSkills } from "../../../packages/contracts/vault.js";
import { SafeMarkdown } from "./safe-markdown.js";
import {
  formatVaultDisplayTitle,
  formatVaultDisplayExcerpt,
  stripVaultReaderMetadata,
} from "./vault-display.js";
import {
  expandMultilingualQuery,
  scoreMultilingualMatch,
} from "../../../packages/contracts/multilingual-search.js";
import { playDialogueSpeech } from "./dialogue-speech.js";
import { AccessibleModal } from "./accessible-modal.js";
import {
  ClickToMineText,
  MinedCardTray,
  readMinedCards,
  removeMinedCard,
  saveMinedCards,
} from "./click-to-mine.js";
import type { MinedCard } from "../../../packages/contracts/sentence-mining.js";
import {
  MagnifyingGlass,
  BookOpenText,
  BookmarkSimple,
  ChatTeardropText,
  ChartLineUp,
  Cpu,
  Atom,
  Books,
  Certificate,
  CaretLeft,
  CaretRight,
  X,
  SpeakerHigh,
  DownloadSimple,
  ChatCenteredDots,
  Compass,
  PencilSimple,
  CircleNotch,
  Check,
} from "@phosphor-icons/react";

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

export function Library() {
  const {
    t,
    locale,
    go,
    activeCourseLanguage,
    beginnerDisclosureActive,
    changeOnboardingMode,
  } = useApp();
  const c = copy[locale] || copy.vi;
  const searchInputId = useId();
  const courseLang: VaultLanguage = activeCourseLanguage === "zh" ? "zh" : "en";

  // --- Search & Filter State ---
  const [searchTerm, setSearchTerm] = useState("");
  const [activeCategory, setActiveCategory] = useState<VaultCategory | "all">("all");
  const [activeLanguage, setActiveLanguage] = useState<VaultLanguage | "all">("all");
  const [activeLevelGroup, setActiveLevelGroup] = useState<
    "all" | "foundation" | "intermediate" | "advanced"
  >("all");
  const [selectedSkills, setSelectedSkills] = useState<VaultSkill[]>([]);
  const [showSkillsPanel, setShowSkillsPanel] = useState(false);
  const [page, setPage] = useState(1);
  const pageSize = 12;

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
  const [mineMode, setMineMode] = useState(false);
  const [minedCards, setMinedCards] = useState<MinedCard[]>(() => readMinedCards("guest"));

  // --- Legacy Saved Resources State (Preserves All Automated Tests) ---
  const [revision, setRevision] = useState(0);
  const [pinnedIds, setPinnedIds] = useState<Set<string>>(new Set());
  const saved = useData<{ id: string; metadata: LegacyResource }[]>("/library", revision);

  const searchController = useRef<AbortController | null>(null);
  const detailController = useRef<AbortController | null>(null);
  const downloads = useRef(new Set<AbortController>());
  const alive = useRef(true);

  useEffect(
    () => {
      alive.current = true;
      return () => {
        alive.current = false;
        searchController.current?.abort();
        detailController.current?.abort();
        for (const ctrl of downloads.current) ctrl.abort();
        downloads.current.clear();
      };
    },
    [],
  );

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

    const queryQ = searchTerm.trim() ? searchTerm.trim().slice(0, 160) : undefined;
    const safePageSize = Math.min(100, Math.max(1, pageSize));

    try {
      const result = await searchVault(
        {
          q: queryQ,
          category: activeCategory !== "all" ? [activeCategory] : undefined,
          language: activeLanguage !== "all" ? [activeLanguage] : undefined,
          level: levels,
          skillTags: selectedSkills.length ? selectedSkills : undefined,
          ...(beginnerDisclosureActive ? { includeAcademicDrafts: false } : {}),
          page,
          pageSize: safePageSize,
        },
        controller.signal,
      );

      if (controller.signal.aborted) return;
      if (result && Array.isArray(result.items)) {
        setVaultResources(result.items);
        setTotalCount(result.total);
        setPageCount(Math.max(1, result.pageCount));
        setIsUnauthorized(false);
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
      } else {
        setIsUnauthorized(false);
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

  // Trigger search on filter change
  useEffect(() => {
    void fetchVault();
    return () => {
      searchController.current?.abort();
    };
  }, [searchTerm, activeCategory, activeLanguage, activeLevelGroup, selectedSkills, page, beginnerDisclosureActive]);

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
    const pillar = TOPIC_PILLARS.find((p) => p.id === resource.category);
    const displayTitle = formatVaultDisplayTitle(resource, pillar, locale);
    const displayExcerpt = formatVaultDisplayExcerpt(resource, pillar, locale);
    setActiveDetailId(resource.id);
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
    setSelectedSkills([]);
    setShowSkillsPanel(false);
    setPage(1);
  }

  const isSyncedToCourse = activeLanguage === courseLang;
  const hasActiveFilters =
    Boolean(searchTerm.trim()) ||
    activeCategory !== "all" ||
    activeLanguage !== "all" ||
    activeLevelGroup !== "all" ||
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

  return (
    <div className="smart-vault-container">
      {/* 1. Vault Hero Header + Course Context Ribbon */}
      <header className="vault-hero-header">
        <div className="vault-hero-top-row">
          <div>
            <h1 className="vault-hero-title">{t("library")}</h1>
            <p className="vault-hero-desc">{c.heroDesc}</p>
          </div>
          <div className="vault-course-ribbon" role="region" aria-label={locale === "vi" ? "Liên kết khóa học" : locale === "zh" ? "关联课程" : "Active Course Link"}>
            <div className="vault-course-ribbon-info">
              <span className="vault-course-dot" aria-hidden="true" />
              <span>
                {locale === "vi"
                  ? `Khóa học hiện tại: ${courseLang === "zh" ? "Tiếng Trung (ZH)" : "Tiếng Anh (EN)"}`
                  : locale === "zh"
                    ? `当前学习课程：${courseLang === "zh" ? "中文 (ZH)" : "英语 (EN)"}`
                    : `Active Course: ${courseLang === "zh" ? "Chinese (ZH)" : "English (EN)"}`}
              </span>
            </div>
            <div className="vault-course-ribbon-actions">
              <button
                type="button"
                className={`vault-ribbon-sync-btn ${isSyncedToCourse ? "is-active" : ""}`}
                aria-pressed={isSyncedToCourse}
                onClick={() => updateFilter(setActiveLanguage, isSyncedToCourse ? "all" : courseLang)}
              >
                {isSyncedToCourse
                  ? locale === "vi"
                    ? "Đang lọc theo khóa học"
                    : locale === "zh"
                      ? "已按当前课程筛选"
                      : "Filtered to Course"
                  : locale === "vi"
                    ? "Lọc theo khóa học"
                    : locale === "zh"
                      ? "按当前课程筛选"
                      : "Filter to Course"}
              </button>
              <button
                type="button"
                className="vault-ribbon-courses-btn"
                onClick={() => go("courses")}
              >
                <BookOpenText size={14} weight="bold" />
                <span>{t("courses")}</span>
              </button>
              {beginnerDisclosureActive && changeOnboardingMode && (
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
        </div>
      </header>

      {/* 2. Streamlined Command & Pillar Filter Bar */}
      <section className="vault-filter-panel" aria-label="Vault Filters">
        <div className="vault-command-bar">
          <div className="instant-search-box">
            <MagnifyingGlass size={18} weight="bold" className="search-icon" />
            <input
              id={searchInputId}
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

          <select
            className="vault-select-control"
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

          <select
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
              style={{
                flexShrink: 0,
                opacity: 0.92,
                transform: showSkillsPanel ? "rotate(180deg)" : "none",
                transition: "transform 160ms ease",
              }}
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

          <div className="search-stats-pill">
            <span>{c.foundStats(totalCount)}</span>
          </div>
        </div>

        {/* 6 Topic Pillars Horizontal Rail (preserves .pillar-tab-btn hook) */}
        <div className="pillar-tabs-track" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={activeCategory === "all"}
            style={{ flexShrink: 0, width: "max-content", maxWidth: "none" }}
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
                    flexShrink: 0,
                    width: "max-content",
                    maxWidth: "none",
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

        {/* Collapsible Skill Tags Drawer */}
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

        {/* Active Filters Summary & 1-Click Reset */}
        {hasActiveFilters && (
          <div className="vault-active-filters" role="region" aria-label={locale === "vi" ? "Bộ lọc đang bật" : locale === "zh" ? "当前筛选条件" : "Active filters"}>
            <div className="vault-active-chips">
              {activeCategory !== "all" && (
                <button
                  type="button"
                  className="vault-filter-chip"
                  onClick={() => updateFilter(setActiveCategory, "all")}
                >
                  <span>{TOPIC_PILLARS.find((p) => p.id === activeCategory)?.name[locale] ?? activeCategory}</span>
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
            <h4>
              {locale === "vi"
                ? "Đang duyệt ở chế độ Tài liệu mẫu (Khách / Guest Mode)"
                : locale === "zh"
                  ? "当前处于范例资源浏览模式（访客模式）"
                  : "Browsing in Curated Sample Mode (Guest Mode)"}
            </h4>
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

      {/* 4. Smart Resource Grid (12 Cards per Page) */}
      <div className="resource-grid smart-vault-grid" role="region" aria-label="Vault Resources">
        {vaultResources.map((r) => {
          const pillar = TOPIC_PILLARS.find((p) => p.id === r.category);
          const isPinned = pinnedIds.has(r.id);
          const displayTitle = formatVaultDisplayTitle(r, pillar, locale);
          const displayExcerpt = formatVaultDisplayExcerpt(r, pillar, locale);

          return (
            <article className="card vault-resource-card" key={r.id}>
              {/* Card Badges */}
              <div className="vault-card-badges">
                {pillar && (
                  <span
                    className="vault-pillar-tag"
                    style={
                      {
                        "--pillar-accent": pillar.color,
                        "--pillar-light-accent": pillar.lightColor,
                        "--pillar-bg": pillar.badgeBg,
                      } as React.CSSProperties
                    }
                  >
                    {pillar.name[locale] || pillar.name.vi}
                  </span>
                )}
                <span className="vault-level-tag">{r.level}</span>
                <span className="vault-lang-tag">
                  {r.language === "en"
                    ? "EN"
                    : r.language === "zh"
                      ? "ZH"
                      : r.language === "vi"
                        ? "VI"
                        : "EN · ZH · VI"}
                </span>
              </div>

              {/* Title & Excerpt */}
              <h3 className="vault-card-title">{displayTitle}</h3>
              <p className="vault-card-excerpt">{displayExcerpt}</p>

              {/* Action Buttons */}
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
          labelledBy="vault-drawer-title"
          className="vault-drawer-overlay"
          dialogClassName="vault-drawer-panel"
          onClose={() => setActiveDetailId(null)}
        >
            {/* Drawer Header */}
            <div className="drawer-header">
              <div className="drawer-title-box">
                <span className="drawer-badge-tag">
                  <BookmarkSimple size={12} weight="fill" color="#60A5FA" />
                  <span>{c.drawerTag}</span>
                </span>
                <h2 className="drawer-title" id="vault-drawer-title">
                  {detailData?.title || c.loadingDetail}
                </h2>
                {detailData && (
                  <p className="drawer-source-path">
                    {detailData.level} · {detailData.language.toUpperCase()}
                  </p>
                )}
              </div>
              <button
                type="button"
                className="drawer-close-btn"
                title={c.drawerClose}
                aria-label={c.drawerClose}
                onClick={() => setActiveDetailId(null)}
              >
                <X size={20} weight="bold" />
              </button>
            </div>

            {/* Drawer Toolbar */}
            {detailData && (
              <div className="drawer-action-toolbar">
                {detailData.sourcePath.split('/').at(-1)?.startsWith('testbank-') && (
                  <button type="button" className="drawer-toolbar-btn primary" onClick={() => go(`mock-exams/${encodeURIComponent(detailData.sourcePath)}`)}>
                    {locale === 'vi' ? 'Làm đề thi thử' : locale === 'zh' ? '开始模拟练习' : 'Practice Test'}
                  </button>
                )}
                <button
                  type="button"
                  className="drawer-toolbar-btn"
                  onClick={() => playDialogueSpeech((detailData.excerpt || detailData.title).slice(0, 300))}
                >
                  <SpeakerHigh size={16} weight="bold" color="#38BDF8" />
                  <span>{c.listenAudio}</span>
                </button>
                <button
                  type="button"
                  className="drawer-toolbar-btn"
                  onClick={() => downloadMarkdown(detailData)}
                >
                  <DownloadSimple size={16} weight="bold" color="#F43F5E" />
                  <span>{c.downloadMd}</span>
                </button>
                <button
                  type="button"
                  className="drawer-toolbar-btn"
                  onClick={() => {
                    const path = `library/${detailData.id}`;
                    if (location.hash.slice(1) === path)
                      window.dispatchEvent(new Event("polyglot.open-assistant"));
                    else go(path);
                  }}
                >
                  <ChatCenteredDots size={16} weight="bold" color="#10B981" />
                  <span>{c.askAI}</span>
                </button>
                <button
                  type="button"
                  className="drawer-toolbar-btn primary"
                  onClick={() => void pinResource(detailData.id)}
                >
                  <BookmarkSimple size={16} weight="bold" />
                  <span>{c.pinToPath}</span>
                </button>
                <button
                  type="button"
                  className="drawer-toolbar-btn"
                  aria-pressed={mineMode}
                  onClick={() => setMineMode((v) => !v)}
                >
                  <PencilSimple size={16} weight="bold" color="#F43F5E" />
                  <span>{locale === "zh" ? "点击采句" : locale === "en" ? "Sentence Mining" : "Khai thác từ vựng"}</span>
                </button>
              </div>
            )}

            {/* Drawer Body with Clean Markdown Viewport */}
            <div className="drawer-body">
              {isLoadingDetail ? (
                <div className="drawer-loading-state">
                  <CircleNotch size={24} weight="bold" className="spinning-sparkle" />
                  <p>{c.loadingDetail}</p>
                </div>
              ) : detailData ? (
                mineMode ? (
                  <div className="markdown-reading-viewport" style={{ display: "grid", gap: "14px" }}>
                    <ClickToMineText
                      text={stripVaultReaderMetadata(detailData.markdown, detailData.title)}
                      language={detailData.language === "zh" ? "zh" : "en"}
                      locale={locale}
                      sourceTitle={detailData.title}
                      onCardMined={(_card, nextQueue) => setMinedCards(nextQueue)}
                    />
                    <MinedCardTray
                      cards={minedCards}
                      locale={locale}
                      onRemove={(id) => {
                        const next = removeMinedCard(minedCards, id);
                        saveMinedCards("guest", next);
                        setMinedCards(next);
                      }}
                    />
                  </div>
                ) : (
                  <div className="markdown-reading-viewport">
                    <SafeMarkdown
                      content={stripVaultReaderMetadata(detailData.markdown, detailData.title)}
                      locale={locale}
                    />
                  </div>
                )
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
        <input
          aria-label={t("search")}
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
        <select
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
    </div>
  );
}
