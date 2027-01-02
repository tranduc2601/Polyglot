import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ApiError,
  api,
  grantAdminSandboxPetFood,
  useData,
  type DisplayError,
} from "./api.js";
import { useApp } from "./context.js";
import {
  Alert,
  Badge,
  Empty,
  LoadState,
  PageHeader,
  ValidatedForm,
} from "./ui.js";
import { text } from "./i18n.js";
import { AdminProductFeedback, feedbackCopy } from "./product-feedback.js";
import { AdminCurriculum } from "./admin-curriculum.js";
import { AdminObservationReviews } from "./admin-exam-reviews.js";
import { observationReviewCopy } from "../../../packages/contracts/exam-observation-review.js";
import { curriculumCopy } from "./curriculum-copy.js";
import { AppIcon } from "./app-icons.js";
import type {
  Course,
  Lesson,
  Locale,
  User,
} from "../../../packages/contracts/index.js";

type Language = {
  code: string;
  name: string;
  state: string;
  readiness: Record<string, unknown>;
};

type Report = {
  id: string;
  reporter: string;
  target_id: string;
  reason: string;
  state: string;
  match_id: string;
  created_at: string;
};

type PetInventory = {
  star_kibble: number;
  ink_biscuit: number;
  prism_nectar: number;
};

type PetSnapshotLite = {
  inventory: PetInventory;
};

type OnlineActivityPayload = {
  activeOnlineCount: number;
  windowMinutes: number;
};

type LessonSkill = Lesson["skill"];

type VocabDraft = {
  term: string;
  pinyin: string;
  meaning: Record<Locale, string>;
};

type QuestionDraft = {
  id: string;
  prompt: string;
  type: "choice" | "typing";
  skill: LessonSkill;
  options: string[];
  answer: string;
  feedback: string;
};

type LessonFormState = {
  id: string;
  courseId: string;
  title: Record<Locale, string>;
  skill: LessonSkill;
  level: number;
  minutes: number;
  position: number;
  version: number;
  text: string;
  audioLocale: string;
  explanation: Record<Locale, string>;
  vocabulary: VocabDraft[];
  questions: QuestionDraft[];
  extra: Record<string, unknown>;
};

type AdminSectionId =
  | "overview"
  | "sandbox"
  | "accounts"
  | "moderation"
  | "content"
  | "curriculum"
  | "exam-reviews"
  | "feedback";

const LESSON_SKILLS: readonly LessonSkill[] = [
  "reading",
  "listening",
  "speaking",
  "typing",
  "handwriting",
];

const COURSE_LEVELS = ["Foundation", "A1", "A2", "B1", "B2", "C1", "C2"] as const;
const COURSE_SCRIPTS = ["Latin", "Hanzi", "Mixed"] as const;

const ADMIN_COPY: Record<
  Locale,
  {
    overview: string;
    sandbox: string;
    sandboxNav: string;
    subtitle: string;
    roleLabels: Record<string, string>;
    kpiOnline: string;
    kpiOnlineHint: string;
    kpiLanguages: string;
    kpiCourses: string;
    kpiReports: string;
    kpiAccounts: string;
    alertTitle: string;
    alertClear: string;
    alertPending: (n: number) => string;
    alertJump: string;
    chartCoursesByLang: string;
    chartStatusTitle: string;
    chartPublished: string;
    chartDraft: string;
    chartReportsOpen: string;
    chartReportsHandled: string;
    chartEmpty: string;
    restrictedTitle: string;
    restrictedBody: string;
    restrictedHint: string;
    backHome: string;
    sandboxTitle: string;
    sandboxSubtitle: string;
    sandboxScopeBadge: string;
    sandboxGrantBtn: string;
    sandboxGranting: string;
    sandboxSuccess: string;
    sandboxOpenPet: string;
    foodStarKibble: string;
    foodInkBiscuit: string;
    foodPrismNectar: string;
    navTitle: string;
    lazyPlaceholder: string;
    loadNow: string;
    refreshSection: string;
    reportReporter: string;
    reportTarget: string;
    reportRoom: string;
    statusPublished: string;
    statusDraft: string;
    courseIdLabel: string;
    courseLangLabel: string;
    courseLevelLabel: string;
    courseScriptLabel: string;
    courseLessonsLabel: string;
    titleViLabel: string;
    titleEnLabel: string;
    titleZhLabel: string;
    descViLabel: string;
    descEnLabel: string;
    descZhLabel: string;
    lessonLoadBtn: string;
    lessonCourseIdLabel: string;
    lessonSkillLabel: string;
    lessonLevelLabel: string;
    lessonMinutesLabel: string;
    lessonPositionLabel: string;
    lessonAudioLocaleLabel: string;
    lessonTextLabel: string;
    lessonExplainVi: string;
    lessonExplainEn: string;
    lessonExplainZh: string;
    vocabHeading: string;
    addVocab: string;
    removeItem: string;
    vocabTerm: string;
    vocabPinyin: string;
    questionsHeading: string;
    addQuestion: string;
    questionId: string;
    questionPrompt: string;
    questionType: string;
    questionTypeChoice: string;
    questionTypeTyping: string;
    questionOptions: string;
    questionAnswer: string;
    questionFeedback: string;
    jsonPreviewSummary: string;
    skillLabels: Record<LessonSkill, string>;
  }
> = {
  vi: {
    overview: "Tổng quan",
    sandbox: "Sandbox cá nhân",
    sandboxNav: "Sandbox cá nhân ×9999",
    subtitle: "Không gian quản trị phẳng một trang: tổng quan hệ thống, tài khoản, kiểm duyệt, giáo trình và sandbox riêng.",
    roleLabels: { admin: "Quản trị viên", editor: "Biên tập viên", learner: "Người học" },
    kpiOnline: "Đang hoạt động (5 phút)",
    kpiOnlineHint: "Bộ đếm ẩn danh không PII",
    kpiLanguages: "Ngôn ngữ",
    kpiCourses: "Khóa học",
    kpiReports: "Báo cáo mở",
    kpiAccounts: "Tài khoản",
    alertTitle: "Báo cáo & điều tra cần xử lý",
    alertClear: "Hiện không có báo cáo cộng đồng nào đang chờ xử lý.",
    alertPending: (n: number) => `Có ${n} báo cáo đang mở cần rà soát ngay.`,
    alertJump: "Đi tới Báo cáo & điều tra",
    chartCoursesByLang: "Phân bố khóa học theo ngôn ngữ",
    chartStatusTitle: "Tỷ lệ xuất bản & kiểm duyệt",
    chartPublished: "Đã xuất bản",
    chartDraft: "Bản nháp",
    chartReportsOpen: "Báo cáo mở",
    chartReportsHandled: "Đã xử lý",
    chartEmpty: "Chưa có dữ liệu biểu đồ.",
    restrictedTitle: "Khu vực quản trị đang bị giới hạn",
    restrictedBody: "Bảng điều khiển quản trị chỉ khả dụng khi truy cập qua mạng nội bộ (LAN hoặc Tailnet riêng) bằng tài khoản được phân quyền.",
    restrictedHint: "Truy cập từ Internet công khai tự động bị chặn ở tầng mạng để bảo vệ hệ thống.",
    backHome: "Quay lại trang chính",
    sandboxTitle: "Sandbox cá nhân của quản trị viên",
    sandboxSubtitle: "Mọi thao tác ở đây chỉ áp dụng cho chính tài khoản quản trị đang đăng nhập và không ảnh hưởng tới người học khác hoặc bảng xếp hạng công khai.",
    sandboxScopeBadge: "Chỉ tài khoản của bạn",
    sandboxGrantBtn: "Nạp thức ăn thú cưng ×9999",
    sandboxGranting: "Đang nạp...",
    sandboxSuccess: "Đã cập nhật toàn bộ kho thức ăn thú cưng của bạn lên 9999.",
    sandboxOpenPet: "Mở thú cưng (#pet)",
    foodStarKibble: "Hạt Sao",
    foodInkBiscuit: "Bánh Mực",
    foodPrismNectar: "Mật Lăng Kính",
    navTitle: "Mục quản trị",
    lazyPlaceholder: "Mục này tự động tải một lần khi bạn cuộn tới gần hoặc bấm nút bên dưới.",
    loadNow: "Tải mục này",
    refreshSection: "Làm mới",
    reportReporter: "Người báo cáo",
    reportTarget: "Đối tượng",
    reportRoom: "Phòng",
    statusPublished: "Đã xuất bản",
    statusDraft: "Bản nháp",
    courseIdLabel: "Mã khóa học (slug)",
    courseLangLabel: "Ngôn ngữ mục tiêu",
    courseLevelLabel: "Trình độ",
    courseScriptLabel: "Hệ chữ viết",
    courseLessonsLabel: "Số bài dự kiến",
    titleViLabel: "Tiêu đề (Tiếng Việt)",
    titleEnLabel: "Tiêu đề (Tiếng Anh)",
    titleZhLabel: "Tiêu đề (Tiếng Trung)",
    descViLabel: "Mô tả (Tiếng Việt)",
    descEnLabel: "Mô tả (Tiếng Anh)",
    descZhLabel: "Mô tả (Tiếng Trung)",
    lessonLoadBtn: "Tải bài học",
    lessonCourseIdLabel: "Thuộc khóa học",
    lessonSkillLabel: "Kỹ năng chính",
    lessonLevelLabel: "Cấp độ số",
    lessonMinutesLabel: "Thời lượng (phút)",
    lessonPositionLabel: "Thứ tự bài",
    lessonAudioLocaleLabel: "Mã giọng đọc (Audio Locale)",
    lessonTextLabel: "Nội dung bài học",
    lessonExplainVi: "Giải thích (Tiếng Việt)",
    lessonExplainEn: "Giải thích (Tiếng Anh)",
    lessonExplainZh: "Giải thích (Tiếng Trung)",
    vocabHeading: "Từ vựng bài học",
    addVocab: "Thêm từ vựng",
    removeItem: "Xóa",
    vocabTerm: "Từ / cụm từ",
    vocabPinyin: "Phiên âm (Pinyin / IPA)",
    questionsHeading: "Câu hỏi luyện tập",
    addQuestion: "Thêm câu hỏi",
    questionId: "Mã câu hỏi",
    questionPrompt: "Nội dung câu hỏi",
    questionType: "Loại câu hỏi",
    questionTypeChoice: "Trắc nghiệm",
    questionTypeTyping: "Tự luận / gõ chữ",
    questionOptions: "Các lựa chọn (mỗi dòng 1 đáp án)",
    questionAnswer: "Đáp án đúng",
    questionFeedback: "Giải thích đáp án",
    jsonPreviewSummary: "Xem trước payload JSON (chỉ đọc)",
    skillLabels: {
      reading: "Đọc hiểu",
      listening: "Nghe hiểu",
      speaking: "Luyện nói",
      typing: "Gõ chữ",
      handwriting: "Viết tay",
    },
  },
  en: {
    overview: "Overview",
    sandbox: "Personal Sandbox",
    sandboxNav: "Personal Sandbox ×9999",
    subtitle: "Flat one-page admin workspace for telemetry, accounts, moderation, curriculum, and isolated sandbox tools.",
    roleLabels: { admin: "Administrator", editor: "Editor", learner: "Learner" },
    kpiOnline: "Active online (5m)",
    kpiOnlineHint: "Anonymous zero-PII counter",
    kpiLanguages: "Languages",
    kpiCourses: "Courses",
    kpiReports: "Open reports",
    kpiAccounts: "Accounts",
    alertTitle: "Open reports & investigations",
    alertClear: "No open community reports waiting for review.",
    alertPending: (n: number) => `${n} open report(s) awaiting moderation review.`,
    alertJump: "Jump to Moderation",
    chartCoursesByLang: "Courses by language",
    chartStatusTitle: "Publication & moderation health",
    chartPublished: "Published",
    chartDraft: "Draft",
    chartReportsOpen: "Open reports",
    chartReportsHandled: "Handled",
    chartEmpty: "No chart data available yet.",
    restrictedTitle: "Admin workspace unavailable",
    restrictedBody: "The administration console is restricted to private network access (local LAN or Tailnet) with an authorized account.",
    restrictedHint: "Public Internet requests to admin endpoints are blocked at the network layer.",
    backHome: "Return home",
    sandboxTitle: "Personal Admin Sandbox",
    sandboxSubtitle: "Changes here apply strictly to your signed-in admin account and never affect other learners or public rankings.",
    sandboxScopeBadge: "Scoped to your account",
    sandboxGrantBtn: "Grant Pet Food ×9999",
    sandboxGranting: "Granting...",
    sandboxSuccess: "Updated all pet food supplies for your account to 9999.",
    sandboxOpenPet: "Open Companion (#pet)",
    foodStarKibble: "Star Kibble",
    foodInkBiscuit: "Ink Biscuit",
    foodPrismNectar: "Prism Nectar",
    navTitle: "Sections",
    lazyPlaceholder: "This section loads automatically once when scrolled near or triggered below.",
    loadNow: "Load section",
    refreshSection: "Refresh",
    reportReporter: "Reporter",
    reportTarget: "Target",
    reportRoom: "Room",
    statusPublished: "Published",
    statusDraft: "Draft",
    courseIdLabel: "Course ID (slug)",
    courseLangLabel: "Target language",
    courseLevelLabel: "Level",
    courseScriptLabel: "Script",
    courseLessonsLabel: "Planned lessons",
    titleViLabel: "Title (Vietnamese)",
    titleEnLabel: "Title (English)",
    titleZhLabel: "Title (Chinese)",
    descViLabel: "Description (Vietnamese)",
    descEnLabel: "Description (English)",
    descZhLabel: "Description (Chinese)",
    lessonLoadBtn: "Load lesson",
    lessonCourseIdLabel: "Course ID",
    lessonSkillLabel: "Primary skill",
    lessonLevelLabel: "Numeric level",
    lessonMinutesLabel: "Duration (minutes)",
    lessonPositionLabel: "Order position",
    lessonAudioLocaleLabel: "Audio locale",
    lessonTextLabel: "Lesson passage",
    lessonExplainVi: "Explanation (Vietnamese)",
    lessonExplainEn: "Explanation (English)",
    lessonExplainZh: "Explanation (Chinese)",
    vocabHeading: "Lesson vocabulary",
    addVocab: "Add vocabulary item",
    removeItem: "Remove",
    vocabTerm: "Term",
    vocabPinyin: "Phonetics (Pinyin / IPA)",
    questionsHeading: "Practice questions",
    addQuestion: "Add question",
    questionId: "Question ID",
    questionPrompt: "Question prompt",
    questionType: "Question type",
    questionTypeChoice: "Multiple choice",
    questionTypeTyping: "Typing response",
    questionOptions: "Options (one per line)",
    questionAnswer: "Correct answer",
    questionFeedback: "Answer feedback",
    jsonPreviewSummary: "Read-only JSON payload preview",
    skillLabels: {
      reading: "Reading",
      listening: "Listening",
      speaking: "Speaking",
      typing: "Typing",
      handwriting: "Handwriting",
    },
  },
  zh: {
    overview: "总览",
    sandbox: "个人沙盒",
    sandboxNav: "个人沙盒 ×9999",
    subtitle: "扁平单页管理工作区：实时概览、账户、审核、课程管理与管理员隔离沙盒集中浏览。",
    roleLabels: { admin: "管理员", editor: "编辑", learner: "学习者" },
    kpiOnline: "当前在线（5分钟）",
    kpiOnlineHint: "匿名聚合计数 · 零个人隐私",
    kpiLanguages: "语言",
    kpiCourses: "课程",
    kpiReports: "待处理举报",
    kpiAccounts: "账户",
    alertTitle: "待处理举报与调查提醒",
    alertClear: "当前没有等待审核的社区举报。",
    alertPending: (n: number) => `共有 ${n} 条待处理举报需要立即审核。`,
    alertJump: "前往举报审核",
    chartCoursesByLang: "各语言课程分布",
    chartStatusTitle: "发布与审核状态",
    chartPublished: "已发布",
    chartDraft: "草稿",
    chartReportsOpen: "待处理举报",
    chartReportsHandled: "已处理",
    chartEmpty: "暂无图表数据。",
    restrictedTitle: "管理后台当前不可用",
    restrictedBody: "管理控制台仅限通过私有网络（本地局域网或 Tailnet）并使用授权账户访问。",
    restrictedHint: "来自公网的管理接口请求已在网络层自动拦截。",
    backHome: "返回首页",
    sandboxTitle: "管理员个人沙盒",
    sandboxSubtitle: "此处操作仅作用于当前登录的管理员本人账户，不会影响其他学习者或公开排行榜。",
    sandboxScopeBadge: "仅限本人账户",
    sandboxGrantBtn: "补充宠物食物 ×9999",
    sandboxGranting: "处理中...",
    sandboxSuccess: "已将您账户的全部宠物食物库存更新为 9999。",
    sandboxOpenPet: "打开宠物伙伴 (#pet)",
    foodStarKibble: "星辰干粮",
    foodInkBiscuit: "墨韵饼干",
    foodPrismNectar: "棱镜花蜜",
    navTitle: "导航分组",
    lazyPlaceholder: "此分区在滚动接近时自动加载一次，也可点击下方按钮立即加载。",
    loadNow: "立即加载",
    refreshSection: "刷新",
    reportReporter: "举报人",
    reportTarget: "被举报对象",
    reportRoom: "房间",
    statusPublished: "已发布",
    statusDraft: "草稿",
    courseIdLabel: "课程标识 (slug)",
    courseLangLabel: "目标语言",
    courseLevelLabel: "等级",
    courseScriptLabel: "文字体系",
    courseLessonsLabel: "预计课时数",
    titleViLabel: "标题（越南语）",
    titleEnLabel: "标题（英语）",
    titleZhLabel: "标题（中文）",
    descViLabel: "简介（越南语）",
    descEnLabel: "简介（英语）",
    descZhLabel: "简介（中文）",
    lessonLoadBtn: "加载课文",
    lessonCourseIdLabel: "所属课程",
    lessonSkillLabel: "核心技能",
    lessonLevelLabel: "数字等级",
    lessonMinutesLabel: "时长（分钟）",
    lessonPositionLabel: "排序位置",
    lessonAudioLocaleLabel: "朗读语言代码",
    lessonTextLabel: "课文内容",
    lessonExplainVi: "解析（越南语）",
    lessonExplainEn: "解析（英语）",
    lessonExplainZh: "解析（中文）",
    vocabHeading: "本课词汇",
    addVocab: "添加词汇",
    removeItem: "删除",
    vocabTerm: "词条",
    vocabPinyin: "注音 (Pinyin / IPA)",
    questionsHeading: "练习题",
    addQuestion: "添加题目",
    questionId: "题目编号",
    questionPrompt: "题干内容",
    questionType: "题型",
    questionTypeChoice: "选择题",
    questionTypeTyping: "输入题",
    questionOptions: "选项（每行一个）",
    questionAnswer: "正确答案",
    questionFeedback: "答案解析",
    jsonPreviewSummary: "查看只读 JSON 数据预览",
    skillLabels: {
      reading: "阅读",
      listening: "听力",
      speaking: "口语",
      typing: "打字",
      handwriting: "手写",
    },
  },
};

function isNetworkRestrictedError(err: DisplayError | undefined): boolean {
  if (!err || typeof err === "string") return false;
  if (err instanceof ApiError) {
    return err.status === 403 && err.code === "ADMIN_NETWORK_RESTRICTED";
  }
  return false;
}

function emptyLessonForm(id: string): LessonFormState {
  return {
    id,
    courseId: "en-foundation",
    title: { vi: "", en: "", zh: "" },
    skill: "reading",
    level: 1,
    minutes: 10,
    position: 1,
    version: 1,
    text: "",
    audioLocale: "en-US",
    explanation: { vi: "", en: "", zh: "" },
    vocabulary: [],
    questions: [
      {
        id: "q1",
        prompt: "",
        type: "choice",
        skill: "reading",
        options: ["", ""],
        answer: "",
        feedback: "",
      },
    ],
    extra: {},
  };
}

function lessonToFormState(lesson: Lesson): LessonFormState {
  const raw = lesson as unknown as Record<string, unknown>;
  const extra: Record<string, unknown> = {};
  if (raw.unit !== undefined) extra.unit = raw.unit;
  if (raw.provenance !== undefined) extra.provenance = raw.provenance;
  return {
    id: lesson.id,
    courseId: lesson.courseId,
    title: {
      vi: lesson.title?.vi ?? "",
      en: lesson.title?.en ?? "",
      zh: lesson.title?.zh ?? "",
    },
    skill: lesson.skill ?? "reading",
    level: Number(lesson.level) || 1,
    minutes: Number(lesson.minutes) || 10,
    position: Number(lesson.position) || 1,
    version: Number(lesson.version) || 1,
    text: lesson.text ?? "",
    audioLocale: lesson.audioLocale ?? "en-US",
    explanation: {
      vi: lesson.explanation?.vi ?? "",
      en: lesson.explanation?.en ?? "",
      zh: lesson.explanation?.zh ?? "",
    },
    vocabulary: (lesson.vocabulary ?? []).map((item) => ({
      term: item.term ?? "",
      pinyin: item.pinyin ?? "",
      meaning: {
        vi: item.meaning?.vi ?? "",
        en: item.meaning?.en ?? "",
        zh: item.meaning?.zh ?? "",
      },
    })),
    questions: (lesson.questions ?? []).map((q) => {
      const raw = q as typeof q & { answer?: string; feedback?: string };
      return {
        id: q.id ?? "",
        prompt: q.prompt ?? "",
        type: q.type === "typing" ? "typing" : "choice",
        skill: q.skill ?? "reading",
        options: Array.isArray(q.options) ? q.options : [],
        answer: raw.answer ?? "",
        feedback: raw.feedback ?? "",
      };
    }),
    extra,
  };
}

function buildLessonPayload(form: LessonFormState): Record<string, unknown> {
  return {
    ...form.extra,
    id: form.id.trim(),
    courseId: form.courseId.trim(),
    title: {
      vi: form.title.vi.trim(),
      en: form.title.en.trim(),
      zh: form.title.zh.trim(),
    },
    skill: form.skill,
    level: Math.max(1, Number(form.level) || 1),
    minutes: Math.max(1, Number(form.minutes) || 1),
    position: Math.max(1, Number(form.position) || 1),
    version: Math.max(1, Number(form.version) || 1),
    text: form.text,
    audioLocale: form.audioLocale.trim(),
    explanation: {
      vi: form.explanation.vi.trim(),
      en: form.explanation.en.trim(),
      zh: form.explanation.zh.trim(),
    },
    vocabulary: form.vocabulary
      .filter((v) => v.term.trim().length > 0)
      .map((v) => ({
        term: v.term.trim(),
        meaning: {
          vi: v.meaning.vi.trim(),
          en: v.meaning.en.trim(),
          zh: v.meaning.zh.trim(),
        },
        ...(v.pinyin.trim() ? { pinyin: v.pinyin.trim() } : {}),
      })),
    questions: form.questions.map((q) => {
      const cleanedOptions = q.options.map((o) => o.trim()).filter(Boolean);
      return {
        id: q.id.trim(),
        prompt: q.prompt.trim(),
        type: q.type,
        skill: q.skill,
        ...(q.type === "choice" && cleanedOptions.length >= 2
          ? { options: cleanedOptions }
          : {}),
        answer: q.answer.trim(),
        feedback: q.feedback.trim(),
      };
    }),
  };
}

export function Admin() {
  const { t, user, locale, go, adminNetworkAllowed } = useApp();
  const copy = ADMIN_COPY[locale] ?? ADMIN_COPY.en;
  const isStaff = user.role === "admin" || user.role === "editor";
  const isAdmin = user.role === "admin";
  const preBlocked = !isStaff || adminNetworkAllowed === false;

  useEffect(() => {
    if (typeof document === "undefined") return;
    document.documentElement.dataset.adminFlat = "true";
    return () => {
      delete document.documentElement.dataset.adminFlat;
    };
  }, []);

  const navItems = useMemo(() => {
    const items: Array<{
      id: AdminSectionId;
      label: string;
      icon: "sparkles" | "rocket" | "user" | "shield" | "book-open" | "layers" | "eye" | "message";
      testId?: string;
    }> = [
      { id: "overview", label: copy.overview, icon: "sparkles", testId: "admin-tab-overview" },
    ];
    if (isAdmin) {
      items.push(
        { id: "sandbox", label: copy.sandboxNav, icon: "rocket", testId: "admin-tab-sandbox" },
        { id: "accounts", label: t("accounts"), icon: "user" },
        { id: "moderation", label: t("moderation"), icon: "shield" },
      );
    }
    items.push(
      { id: "content", label: t("content"), icon: "book-open" },
      { id: "curriculum", label: curriculumCopy(locale).tabs, icon: "layers" },
    );
    if (isAdmin) {
      items.push(
        { id: "exam-reviews", label: observationReviewCopy(locale).queue, icon: "eye" },
        { id: "feedback", label: feedbackCopy(locale).title, icon: "message" },
      );
    }
    return items;
  }, [copy.overview, copy.sandboxNav, isAdmin, locale, t]);

  const [activeSection, setActiveSection] = useState<AdminSectionId>("overview");
  const [activated, setActivated] = useState<Record<AdminSectionId, boolean>>({
    overview: true,
    sandbox: true,
    accounts: false,
    moderation: true,
    content: true,
    curriculum: false,
    "exam-reviews": false,
    feedback: false,
  });

  const [overviewRev, setOverviewRev] = useState(0);
  const [sandboxRev, setSandboxRev] = useState(0);
  const [accountsRev, setAccountsRev] = useState(0);
  const [reportsRev, setReportsRev] = useState(0);
  const [examReviewsRev, setExamReviewsRev] = useState(0);
  const [feedbackRev, setFeedbackRev] = useState(0);

  const [error, setError] = useState<DisplayError>("");
  const [notice, setNotice] = useState("");
  const [sandboxBusy, setSandboxBusy] = useState(false);
  const [sandboxNotice, setSandboxNotice] = useState("");
  const [sandboxInventory, setSandboxInventory] = useState<PetInventory | null>(null);

  const sectionRefs = useRef<Partial<Record<AdminSectionId, HTMLElement | null>>>({});

  const languages = useData<Language[]>(
    preBlocked ? "" : "/admin/languages",
    overviewRev,
  );
  const courses = useData<{ id: string; content: Course; published: boolean }[]>(
    preBlocked ? "" : "/admin/courses",
    overviewRev,
  );
  const onlineActivity = useData<OnlineActivityPayload>(
    preBlocked ? "" : "/admin/online-activity",
    overviewRev,
  );
  const petSnapshot = useData<PetSnapshotLite>(
    !preBlocked && isAdmin ? "/pet" : "",
    sandboxRev,
  );
  const accounts = useData<(User & { status: string })[]>(
    !preBlocked && isAdmin && activated.accounts ? "/admin/accounts" : "",
    accountsRev,
  );
  const reports = useData<Report[]>(
    !preBlocked && isAdmin && activated.moderation ? "/admin/reports" : "",
    reportsRev,
  );

  useEffect(() => {
    if (petSnapshot.data?.inventory) {
      setSandboxInventory(petSnapshot.data.inventory);
    }
  }, [petSnapshot.data]);

  useEffect(() => {
    if (preBlocked || typeof IntersectionObserver === "undefined") return;
    const lazyIds: AdminSectionId[] = [
      "accounts",
      "curriculum",
      "exam-reviews",
      "feedback",
    ];
    const lazyObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const id = entry.target.getAttribute("data-admin-section") as AdminSectionId | null;
          if (id) {
            setActivated((prev) => (prev[id] ? prev : { ...prev, [id]: true }));
          }
          lazyObserver.unobserve(entry.target);
        }
      },
      { rootMargin: "300px 0px", threshold: 0.01 },
    );
    for (const id of lazyIds) {
      const node = sectionRefs.current[id];
      if (node) lazyObserver.observe(node);
    }

    const spyObserver = new IntersectionObserver(
      (entries) => {
        let bestId: AdminSectionId | null = null;
        let bestRatio = -1;
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const id = entry.target.getAttribute("data-admin-section") as AdminSectionId | null;
          if (id && entry.intersectionRatio >= bestRatio) {
            bestRatio = entry.intersectionRatio;
            bestId = id;
          }
        }
        if (bestId) setActiveSection(bestId);
      },
      { rootMargin: "-15% 0px -65% 0px", threshold: [0, 0.25, 0.5] },
    );
    for (const item of navItems) {
      const node = sectionRefs.current[item.id];
      if (node) spyObserver.observe(node);
    }

    return () => {
      lazyObserver.disconnect();
      spyObserver.disconnect();
    };
  }, [navItems, preBlocked]);

  const [courseForm, setCourseForm] = useState<Course>({
    id: "vi-foundations",
    language: "vi",
    title: {
      vi: "Tiếng Việt nhập môn",
      en: "Vietnamese foundations",
      zh: "越南语基础",
    },
    description: {
      vi: "Khóa nhập môn cần soạn và duyệt.",
      en: "Draft foundation course.",
      zh: "待编写和审核的入门课程。",
    },
    level: "Foundation",
    lessonCount: 1,
    script: "Latin",
  });

  const [lessonId, setLessonId] = useState("en-introductions");
  const [lessonForm, setLessonForm] = useState<LessonFormState>(() =>
    emptyLessonForm("en-introductions"),
  );
  const [expectedVersion, setExpectedVersion] = useState(0);

  const coursePayload = useMemo<Course>(
    () => ({
      id: courseForm.id.trim(),
      language: courseForm.language,
      title: {
        vi: (courseForm.title.vi ?? "").trim(),
        en: (courseForm.title.en ?? "").trim(),
        zh: (courseForm.title.zh ?? "").trim(),
      },
      description: {
        vi: (courseForm.description.vi ?? "").trim(),
        en: (courseForm.description.en ?? "").trim(),
        zh: (courseForm.description.zh ?? "").trim(),
      },
      level: courseForm.level,
      lessonCount: Math.max(1, Number(courseForm.lessonCount) || 1),
      script: courseForm.script,
    }),
    [courseForm],
  );

  const lessonPayload = useMemo(() => buildLessonPayload(lessonForm), [lessonForm]);

  const restrictedByResponse =
    isNetworkRestrictedError(languages.error) ||
    isNetworkRestrictedError(courses.error) ||
    isNetworkRestrictedError(onlineActivity.error) ||
    isNetworkRestrictedError(reports.error) ||
    isNetworkRestrictedError(accounts.error) ||
    isNetworkRestrictedError(error);

  if (preBlocked || restrictedByResponse) {
    return (
      <section
        className="admin-restricted-shell"
        data-testid="admin-network-restricted"
        aria-labelledby="admin-restricted-heading"
      >
        <div className="admin-restricted-card">
          <div className="admin-restricted-icon" aria-hidden="true">
            <AppIcon name="shield" size={28} />
          </div>
          <h1 id="admin-restricted-heading">{copy.restrictedTitle}</h1>
          <p className="admin-restricted-lead">{copy.restrictedBody}</p>
          <p className="admin-restricted-hint">{copy.restrictedHint}</p>
          <div className="admin-restricted-actions">
            <button
              type="button"
              className="primary"
              onClick={() => go("home")}
            >
              {copy.backHome}
            </button>
          </div>
        </div>
      </section>
    );
  }

  function activateSection(id: AdminSectionId) {
    setActivated((prev) => (prev[id] ? prev : { ...prev, [id]: true }));
  }

  function jumpToSection(id: AdminSectionId) {
    activateSection(id);
    setActiveSection(id);
    const node =
      sectionRefs.current[id] ??
      (typeof document !== "undefined" ? document.getElementById(`admin-sec-${id}`) : null);
    node?.scrollIntoView({ behavior: "auto", block: "start" });
  }

  async function mutate(
    path: string,
    method: string,
    body: unknown,
    target: "overview" | "accounts" | "moderation" = "overview",
  ) {
    setError("");
    setNotice("");
    try {
      await api(path, method, body);
      if (target === "accounts") setAccountsRev((n) => n + 1);
      else if (target === "moderation") setReportsRev((n) => n + 1);
      else setOverviewRev((n) => n + 1);
      setNotice(t("save"));
      return true;
    } catch (e) {
      setError(e as Error);
      return false;
    }
  }

  async function handleGrantPetFood() {
    setError("");
    setSandboxNotice("");
    setSandboxBusy(true);
    try {
      const result = await grantAdminSandboxPetFood();
      setSandboxInventory(result.inventory);
      setSandboxNotice(copy.sandboxSuccess);
      setSandboxRev((n) => n + 1);
    } catch (e) {
      setError(e as Error);
    } finally {
      setSandboxBusy(false);
    }
  }

  const allReports = reports.data ?? [];
  const openReportsCount = reports.data
    ? allReports.filter((item) => item.state === "open").length
    : 0;
  const handledReportsCount = Math.max(0, allReports.length - openReportsCount);

  const courseRows = courses.data ?? [];
  const publishedCoursesCount = courseRows.filter((c) => c.published).length;
  const draftCoursesCount = Math.max(0, courseRows.length - publishedCoursesCount);

  const languageBuckets = useMemo(() => {
    const counts = new Map<string, number>();
    for (const row of courseRows) {
      const key = (row.content.language || "other").toLowerCase();
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    const entries = [...counts.entries()].sort((a, b) => b[1] - a[1]);
    if (entries.length === 0) {
      return [
        { code: "en", count: 0 },
        { code: "vi", count: 0 },
        { code: "zh", count: 0 },
      ];
    }
    return entries.map(([code, count]) => ({ code, count }));
  }, [courseRows]);

  const maxLangCount = Math.max(1, ...languageBuckets.map((b) => b.count));
  const totalCourseCount = Math.max(1, courseRows.length);
  const publishedRatio = Math.round((publishedCoursesCount / totalCourseCount) * 100);
  const ringCircumference = 2 * Math.PI * 36;
  const ringPublishedStroke = (publishedCoursesCount / totalCourseCount) * ringCircumference;

  const currentFood: PetInventory = sandboxInventory ??
    petSnapshot.data?.inventory ?? {
      star_kibble: 0,
      ink_biscuit: 0,
      prism_nectar: 0,
    };

  const roleDisplay = copy.roleLabels[user.role] ?? user.role;
  const onlineCountDisplay =
    typeof onlineActivity.data?.activeOnlineCount === "number"
      ? onlineActivity.data.activeOnlineCount
      : 0;

  const setRef = (id: AdminSectionId) => (el: HTMLElement | null) => {
    sectionRefs.current[id] = el;
  };

  return (
    <div className="admin-workspace" data-testid="admin-workspace">
      <div className="admin-workspace-header">
        <div className="admin-header-copy">
          <PageHeader title={t("admin")} />
          <p className="admin-header-subtitle">{copy.subtitle}</p>
        </div>
        <div className="admin-header-badges">
          <span className="admin-role-pill">{roleDisplay}</span>
        </div>
      </div>

      <Alert>{error}</Alert>
      {notice && (
        <div className="notice" role="status">
          {notice}
        </div>
      )}

      <div className="admin-onepage-layout">
        <aside className="admin-sidebar" data-testid="admin-sidebar" aria-label={copy.navTitle}>
          <div className="admin-sidebar-inner">
            <span className="admin-sidebar-title">{copy.navTitle}</span>
            <nav className="admin-sidebar-list" aria-label={t("admin")}>
              {navItems.map((item) => {
                const isActive = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    data-testid={item.testId ?? `admin-nav-${item.id}`}
                    aria-current={isActive ? "location" : undefined}
                    aria-pressed={isActive}
                    className={`admin-nav-btn${isActive ? " selected" : ""}`}
                    onClick={() => jumpToSection(item.id)}
                  >
                    <AppIcon name={item.icon} size={15} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>
        </aside>

        <div className="admin-onepage-main">
          <section
            id="admin-sec-overview"
            ref={setRef("overview")}
            data-admin-section="overview"
            data-testid="admin-overview-panel"
            className="admin-section-block"
          >
            <div className="admin-section-bar">
              <h2>{copy.overview}</h2>
              <button
                type="button"
                className="admin-refresh-btn"
                onClick={() => {
                  setOverviewRev((n) => n + 1);
                  setReportsRev((n) => n + 1);
                }}
              >
                {copy.refreshSection}
              </button>
            </div>

            <div className="admin-kpi-grid">
              <article
                className="admin-surface-panel admin-kpi-card admin-kpi-online"
                data-testid="admin-online-counter"
              >
                <span className="admin-kpi-label">{copy.kpiOnline}</span>
                <strong className="admin-kpi-value">{onlineCountDisplay}</strong>
                <small className="admin-kpi-hint">{copy.kpiOnlineHint}</small>
              </article>
              <article className="admin-surface-panel admin-kpi-card">
                <span className="admin-kpi-label">{copy.kpiLanguages}</span>
                <strong className="admin-kpi-value">{languages.data?.length ?? "—"}</strong>
              </article>
              <article className="admin-surface-panel admin-kpi-card">
                <span className="admin-kpi-label">{copy.kpiCourses}</span>
                <strong className="admin-kpi-value">{courses.data?.length ?? "—"}</strong>
              </article>
              {isAdmin && (
                <>
                  <article className="admin-surface-panel admin-kpi-card">
                    <span className="admin-kpi-label">{copy.kpiReports}</span>
                    <strong className="admin-kpi-value">
                      {reports.data ? openReportsCount : "—"}
                    </strong>
                  </article>
                  <article className="admin-surface-panel admin-kpi-card">
                    <span className="admin-kpi-label">{copy.kpiAccounts}</span>
                    <strong className="admin-kpi-value">{accounts.data?.length ?? "—"}</strong>
                  </article>
                </>
              )}
            </div>

            {isAdmin && (
              <div
                className={`admin-surface-panel admin-alert-corner${openReportsCount > 0 ? " has-open" : ""}`}
                data-testid="admin-reports-alert-corner"
                role="region"
                aria-label={copy.alertTitle}
              >
                <div className="admin-alert-corner-body">
                  <div className="admin-alert-corner-icon" aria-hidden="true">
                    <AppIcon name="shield" size={20} />
                  </div>
                  <div className="admin-alert-corner-text">
                    <h3>{copy.alertTitle}</h3>
                    <p>
                      {openReportsCount > 0
                        ? copy.alertPending(openReportsCount)
                        : copy.alertClear}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  className={openReportsCount > 0 ? "primary" : "admin-secondary-btn"}
                  data-testid="admin-alert-jump-moderation"
                  onClick={() => jumpToSection("moderation")}
                >
                  {copy.alertJump}
                </button>
              </div>
            )}

            <div className="admin-charts-grid" data-testid="admin-overview-charts">
              <article className="admin-surface-panel admin-chart-card">
                <h3>{copy.chartCoursesByLang}</h3>
                <svg
                  className="admin-chart-svg"
                  viewBox={`0 0 360 ${Math.max(96, languageBuckets.length * 36 + 12)}`}
                  role="img"
                  aria-label={copy.chartCoursesByLang}
                >
                  {languageBuckets.map((bucket, idx) => {
                    const y = 10 + idx * 36;
                    const barWidth = Math.max(8, Math.round((bucket.count / maxLangCount) * 230));
                    return (
                      <g key={bucket.code} transform={`translate(0, ${y})`}>
                        <text x="0" y="18" className="admin-svg-label">
                          {bucket.code.toUpperCase()}
                        </text>
                        <rect
                          x="56"
                          y="4"
                          width="230"
                          height="18"
                          rx="5"
                          className="admin-svg-track"
                        />
                        <rect
                          x="56"
                          y="4"
                          width={barWidth}
                          height="18"
                          rx="5"
                          className="admin-svg-bar-primary"
                        />
                        <text x="298" y="18" className="admin-svg-value">
                          {bucket.count}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </article>

              <article className="admin-surface-panel admin-chart-card">
                <h3>{copy.chartStatusTitle}</h3>
                <div className="admin-donut-wrap">
                  <svg
                    className="admin-donut-svg"
                    viewBox="0 0 100 100"
                    role="img"
                    aria-label={copy.chartStatusTitle}
                  >
                    <circle
                      cx="50"
                      cy="50"
                      r="36"
                      fill="none"
                      strokeWidth="12"
                      className="admin-svg-donut-track"
                    />
                    <circle
                      cx="50"
                      cy="50"
                      r="36"
                      fill="none"
                      strokeWidth="12"
                      strokeDasharray={`${ringPublishedStroke} ${ringCircumference}`}
                      transform="rotate(-90 50 50)"
                      className="admin-svg-donut-fill"
                    />
                    <text x="50" y="54" textAnchor="middle" className="admin-svg-donut-text">
                      {courseRows.length > 0 ? `${publishedRatio}%` : "0%"}
                    </text>
                  </svg>
                  <ul className="admin-chart-legend">
                    <li>
                      <span className="admin-legend-dot is-primary" />
                      <span>{copy.chartPublished}</span>
                      <strong>{publishedCoursesCount}</strong>
                    </li>
                    <li>
                      <span className="admin-legend-dot is-muted" />
                      <span>{copy.chartDraft}</span>
                      <strong>{draftCoursesCount}</strong>
                    </li>
                    {isAdmin && (
                      <>
                        <li>
                          <span className="admin-legend-dot is-danger" />
                          <span>{copy.chartReportsOpen}</span>
                          <strong>{openReportsCount}</strong>
                        </li>
                        <li>
                          <span className="admin-legend-dot is-emerald" />
                          <span>{copy.chartReportsHandled}</span>
                          <strong>{handledReportsCount}</strong>
                        </li>
                      </>
                    )}
                  </ul>
                </div>
              </article>
            </div>
          </section>

          {isAdmin && (
            <section
              id="admin-sec-sandbox"
              ref={setRef("sandbox")}
              data-admin-section="sandbox"
              data-testid="admin-sandbox-panel"
              className="admin-section-block admin-surface-panel admin-sandbox-panel"
            >
              <div className="admin-sandbox-head">
                <div>
                  <h2>{copy.sandboxTitle}</h2>
                  <p className="admin-sandbox-subtitle">{copy.sandboxSubtitle}</p>
                </div>
                <div className="admin-section-bar-actions">
                  <span className="admin-sandbox-scope-pill">
                    <AppIcon name="user" size={14} />
                    <span>{copy.sandboxScopeBadge} · {user.email}</span>
                  </span>
                  <button
                    type="button"
                    className="admin-refresh-btn"
                    onClick={() => setSandboxRev((n) => n + 1)}
                  >
                    {copy.refreshSection}
                  </button>
                </div>
              </div>

              <div className="admin-sandbox-inventory-grid">
                <div className="admin-sandbox-stat">
                  <span className="admin-sandbox-stat-label">{copy.foodStarKibble}</span>
                  <strong
                    className="admin-sandbox-stat-value"
                    data-testid="sandbox-food-star_kibble"
                  >
                    {currentFood.star_kibble}
                  </strong>
                </div>
                <div className="admin-sandbox-stat">
                  <span className="admin-sandbox-stat-label">{copy.foodInkBiscuit}</span>
                  <strong
                    className="admin-sandbox-stat-value"
                    data-testid="sandbox-food-ink_biscuit"
                  >
                    {currentFood.ink_biscuit}
                  </strong>
                </div>
                <div className="admin-sandbox-stat">
                  <span className="admin-sandbox-stat-label">{copy.foodPrismNectar}</span>
                  <strong
                    className="admin-sandbox-stat-value"
                    data-testid="sandbox-food-prism_nectar"
                  >
                    {currentFood.prism_nectar}
                  </strong>
                </div>
              </div>

              <div className="admin-sandbox-actions">
                <button
                  type="button"
                  className="primary"
                  data-testid="sandbox-grant-pet-food-btn"
                  disabled={sandboxBusy}
                  onClick={() => void handleGrantPetFood()}
                >
                  <AppIcon name="sparkles" size={16} />
                  <span>{sandboxBusy ? copy.sandboxGranting : copy.sandboxGrantBtn}</span>
                </button>
                <button
                  type="button"
                  className="admin-secondary-btn"
                  data-testid="sandbox-open-pet-btn"
                  onClick={() => go("pet")}
                >
                  <span>{copy.sandboxOpenPet}</span>
                </button>
              </div>

              {sandboxNotice && (
                <div
                  className="notice admin-sandbox-notice"
                  role="status"
                  data-testid="sandbox-pet-food-status"
                >
                  {sandboxNotice}
                </div>
              )}
            </section>
          )}

          {isAdmin && (
            <section
              id="admin-sec-accounts"
              ref={setRef("accounts")}
              data-admin-section="accounts"
              className="admin-section-block"
            >
              <div className="admin-section-bar">
                <h2>{t("accounts")}</h2>
                <button
                  type="button"
                  className="admin-refresh-btn"
                  onClick={() => {
                    activateSection("accounts");
                    setAccountsRev((n) => n + 1);
                  }}
                >
                  {copy.refreshSection}
                </button>
              </div>
              {!activated.accounts ? (
                <div className="admin-surface-panel admin-lazy-card">
                  <p>{copy.lazyPlaceholder}</p>
                  <button
                    type="button"
                    className="admin-secondary-btn"
                    onClick={() => activateSection("accounts")}
                  >
                    {copy.loadNow}
                  </button>
                </div>
              ) : (
                <>
                  <LoadState {...accounts} />
                  <div className="table-wrap admin-table-wrap">
                    <table className="admin-glass-table">
                      <thead>
                        <tr>
                          <th>{t("name")}</th>
                          <th>{t("email")}</th>
                          <th>{t("settings")}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {accounts.data?.map((account) => (
                          <tr key={account.id} className="admin-table-row">
                            <td>
                              <div className="account-info-col">
                                <strong className="account-user-name">{account.name}</strong>
                                <small className="account-role-status">
                                  {copy.roleLabels[account.role] ?? account.role} ·{" "}
                                  {t(
                                    account.status === "active"
                                      ? "accountActive"
                                      : "accountDisabled",
                                  )}
                                </small>
                              </div>
                            </td>
                            <td className="account-email-cell">{account.email}</td>
                            <td>
                              {account.id !== user.id && (
                                <button
                                  type="button"
                                  className="admin-action-btn"
                                  onClick={() =>
                                    void mutate(
                                      `/admin/accounts/${account.id}`,
                                      "PATCH",
                                      {
                                        status:
                                          account.status === "active"
                                            ? "disabled"
                                            : "active",
                                      },
                                      "accounts",
                                    )
                                  }
                                >
                                  {t(
                                    account.status === "active"
                                      ? "disableAccount"
                                      : "enableAccount",
                                  )}
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </section>
          )}

          {isAdmin && (
            <section
              id="admin-sec-moderation"
              ref={setRef("moderation")}
              data-admin-section="moderation"
              className="admin-section-block"
            >
              <div className="admin-section-bar">
                <h2>{t("moderation")}</h2>
                <button
                  type="button"
                  className="admin-refresh-btn"
                  onClick={() => {
                    activateSection("moderation");
                    setReportsRev((n) => n + 1);
                  }}
                >
                  {copy.refreshSection}
                </button>
              </div>
              <LoadState {...reports} />
              {reports.data?.length ? (
                reports.data.map((r) => (
                  <article className="card report-card admin-surface-panel" key={r.id}>
                    <Badge>{r.state}</Badge>
                    <h3>{r.reason}</h3>
                    <p className="mono">
                      {copy.reportReporter}: {r.reporter}
                      <br />
                      {copy.reportTarget}: {r.target_id}
                      <br />
                      {copy.reportRoom}: {r.match_id}
                    </p>
                    <div className="action-row">
                      <button
                        type="button"
                        onClick={() =>
                          void mutate(
                            `/admin/reports/${r.id}`,
                            "PATCH",
                            { state: "resolved" },
                            "moderation",
                          )
                        }
                      >
                        {t("resolve")}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void mutate(
                            `/admin/reports/${r.id}`,
                            "PATCH",
                            { state: "dismissed" },
                            "moderation",
                          )
                        }
                      >
                        {t("dismiss")}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void mutate(
                            "/admin/restrictions",
                            "POST",
                            {
                              userId: r.target_id,
                              reason: `Report ${r.id}: ${r.reason}`,
                              hours: 24,
                            },
                            "moderation",
                          )
                        }
                      >
                        {t("restriction")} · 24h
                      </button>
                    </div>
                  </article>
                ))
              ) : (
                <Empty>{t("moderation")}</Empty>
              )}
            </section>
          )}

          <section
            id="admin-sec-content"
            ref={setRef("content")}
            data-admin-section="content"
            className="admin-section-block"
          >
            <div className="admin-section-bar">
              <h2>{t("content")}</h2>
              <button
                type="button"
                className="admin-refresh-btn"
                onClick={() => setOverviewRev((n) => n + 1)}
              >
                {copy.refreshSection}
              </button>
            </div>

            <div className="admin-content-grid">
              <section className="card admin-surface-panel">
                <h3>{t("courses")}</h3>
                <div className="admin-course-list">
                  {courseRows.map((c) => (
                    <div className="saved-row" key={c.id}>
                      <strong>{text(c.content.title, locale)}</strong>
                      <Badge>
                        {c.id} · {c.published ? copy.statusPublished : copy.statusDraft}
                      </Badge>
                    </div>
                  ))}
                </div>

                <h3>{t("newCourse")}</h3>
                <ValidatedForm
                  data-testid="admin-course-visual-form"
                  onSubmit={(e) => {
                    e.preventDefault();
                    void mutate("/admin/courses", "POST", coursePayload);
                  }}
                >
                  <div className="admin-visual-form-grid">
                    <label>
                      {copy.courseIdLabel}
                      <input
                        name="courseId"
                        required
                        pattern="^[a-z0-9-]{2,80}$"
                        value={courseForm.id}
                        onChange={(e) =>
                          setCourseForm((prev) => ({ ...prev, id: e.target.value }))
                        }
                      />
                    </label>
                    <label>
                      {copy.courseLangLabel}
                      <select
                        name="courseLanguage"
                        value={courseForm.language}
                        onChange={(e) =>
                          setCourseForm((prev) => ({ ...prev, language: e.target.value }))
                        }
                      >
                        {(languages.data?.length
                          ? languages.data.map((l) => l.code)
                          : ["vi", "en", "zh"]
                        ).map((langCode) => (
                          <option key={langCode} value={langCode}>
                            {langCode.toUpperCase()}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      {copy.courseLevelLabel}
                      <select
                        name="courseLevel"
                        value={courseForm.level}
                        onChange={(e) =>
                          setCourseForm((prev) => ({ ...prev, level: e.target.value }))
                        }
                      >
                        {COURSE_LEVELS.map((lvl) => (
                          <option key={lvl} value={lvl}>
                            {lvl}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      {copy.courseScriptLabel}
                      <select
                        name="courseScript"
                        value={courseForm.script}
                        onChange={(e) =>
                          setCourseForm((prev) => ({ ...prev, script: e.target.value }))
                        }
                      >
                        {COURSE_SCRIPTS.map((script) => (
                          <option key={script} value={script}>
                            {script}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      {copy.courseLessonsLabel}
                      <input
                        name="courseLessonCount"
                        type="number"
                        min={1}
                        max={10000}
                        required
                        value={courseForm.lessonCount}
                        onChange={(e) =>
                          setCourseForm((prev) => ({
                            ...prev,
                            lessonCount: Math.max(1, Number(e.target.value) || 1),
                          }))
                        }
                      />
                    </label>
                  </div>

                  <div className="admin-visual-form-grid">
                    <label>
                      {copy.titleViLabel}
                      <input
                        name="courseTitleVi"
                        required
                        value={courseForm.title.vi}
                        onChange={(e) =>
                          setCourseForm((prev) => ({
                            ...prev,
                            title: { ...prev.title, vi: e.target.value },
                          }))
                        }
                      />
                    </label>
                    <label>
                      {copy.titleEnLabel}
                      <input
                        name="courseTitleEn"
                        required
                        value={courseForm.title.en}
                        onChange={(e) =>
                          setCourseForm((prev) => ({
                            ...prev,
                            title: { ...prev.title, en: e.target.value },
                          }))
                        }
                      />
                    </label>
                    <label>
                      {copy.titleZhLabel}
                      <input
                        name="courseTitleZh"
                        required
                        value={courseForm.title.zh}
                        onChange={(e) =>
                          setCourseForm((prev) => ({
                            ...prev,
                            title: { ...prev.title, zh: e.target.value },
                          }))
                        }
                      />
                    </label>
                  </div>

                  <div className="admin-visual-form-grid">
                    <label>
                      {copy.descViLabel}
                      <input
                        name="courseDescVi"
                        required
                        value={courseForm.description.vi}
                        onChange={(e) =>
                          setCourseForm((prev) => ({
                            ...prev,
                            description: { ...prev.description, vi: e.target.value },
                          }))
                        }
                      />
                    </label>
                    <label>
                      {copy.descEnLabel}
                      <input
                        name="courseDescEn"
                        required
                        value={courseForm.description.en}
                        onChange={(e) =>
                          setCourseForm((prev) => ({
                            ...prev,
                            description: { ...prev.description, en: e.target.value },
                          }))
                        }
                      />
                    </label>
                    <label>
                      {copy.descZhLabel}
                      <input
                        name="courseDescZh"
                        required
                        value={courseForm.description.zh}
                        onChange={(e) =>
                          setCourseForm((prev) => ({
                            ...prev,
                            description: { ...prev.description, zh: e.target.value },
                          }))
                        }
                      />
                    </label>
                  </div>

                  <details className="admin-json-preview" data-testid="admin-course-json-preview">
                    <summary>{copy.jsonPreviewSummary}</summary>
                    <pre>{JSON.stringify(coursePayload, null, 2)}</pre>
                  </details>

                  <button type="submit" className="primary">
                    {t("newCourse")}
                  </button>
                </ValidatedForm>
              </section>

              <section className="card admin-surface-panel">
                <h3>{t("editLesson")}</h3>
                <div className="admin-lesson-loader-row">
                  <label>
                    {t("code")}
                    <input
                      name="lookupLessonId"
                      value={lessonId}
                      onChange={(e) => setLessonId(e.target.value)}
                    />
                  </label>
                  <button
                    type="button"
                    className="admin-secondary-btn"
                    onClick={() =>
                      void api<Lesson>(
                        `/admin/lessons/${encodeURIComponent(lessonId)}`,
                      )
                        .then((l) => {
                          setLessonForm(lessonToFormState(l));
                          setExpectedVersion(l.version);
                        })
                        .catch((e) => setError(e))
                    }
                  >
                    {copy.lessonLoadBtn}
                  </button>
                </div>

                <ValidatedForm
                  data-testid="admin-lesson-visual-form"
                  onSubmit={(e) => {
                    e.preventDefault();
                    void mutate(
                      `/admin/lessons/${encodeURIComponent(lessonId)}`,
                      "PUT",
                      { expectedVersion, lesson: lessonPayload },
                    ).then((saved) => {
                      if (saved) setExpectedVersion((v) => v + 1);
                    });
                  }}
                >
                  <div className="admin-visual-form-grid">
                    <label>
                      {copy.lessonCourseIdLabel}
                      <input
                        name="lessonCourseId"
                        required
                        value={lessonForm.courseId}
                        onChange={(e) =>
                          setLessonForm((prev) => ({ ...prev, courseId: e.target.value }))
                        }
                      />
                    </label>
                    <label>
                      {copy.lessonSkillLabel}
                      <select
                        name="lessonSkill"
                        value={lessonForm.skill}
                        onChange={(e) =>
                          setLessonForm((prev) => ({
                            ...prev,
                            skill: e.target.value as LessonSkill,
                          }))
                        }
                      >
                        {LESSON_SKILLS.map((sk) => (
                          <option key={sk} value={sk}>
                            {copy.skillLabels[sk]}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      {copy.lessonLevelLabel}
                      <input
                        name="lessonLevel"
                        type="number"
                        min={1}
                        required
                        value={lessonForm.level}
                        onChange={(e) =>
                          setLessonForm((prev) => ({
                            ...prev,
                            level: Math.max(1, Number(e.target.value) || 1),
                          }))
                        }
                      />
                    </label>
                    <label>
                      {copy.lessonMinutesLabel}
                      <input
                        name="lessonMinutes"
                        type="number"
                        min={1}
                        required
                        value={lessonForm.minutes}
                        onChange={(e) =>
                          setLessonForm((prev) => ({
                            ...prev,
                            minutes: Math.max(1, Number(e.target.value) || 1),
                          }))
                        }
                      />
                    </label>
                    <label>
                      {copy.lessonPositionLabel}
                      <input
                        name="lessonPosition"
                        type="number"
                        min={1}
                        required
                        value={lessonForm.position}
                        onChange={(e) =>
                          setLessonForm((prev) => ({
                            ...prev,
                            position: Math.max(1, Number(e.target.value) || 1),
                          }))
                        }
                      />
                    </label>
                    <label>
                      {copy.lessonAudioLocaleLabel}
                      <input
                        name="lessonAudioLocale"
                        required
                        value={lessonForm.audioLocale}
                        onChange={(e) =>
                          setLessonForm((prev) => ({ ...prev, audioLocale: e.target.value }))
                        }
                      />
                    </label>
                    <label>
                      {t("version")}
                      <input
                        name="lessonExpectedVersion"
                        type="number"
                        min={0}
                        value={expectedVersion}
                        onChange={(e) => setExpectedVersion(Number(e.target.value))}
                      />
                    </label>
                  </div>

                  <div className="admin-visual-form-grid">
                    <label>
                      {copy.titleViLabel}
                      <input
                        name="lessonTitleVi"
                        required
                        value={lessonForm.title.vi}
                        onChange={(e) =>
                          setLessonForm((prev) => ({
                            ...prev,
                            title: { ...prev.title, vi: e.target.value },
                          }))
                        }
                      />
                    </label>
                    <label>
                      {copy.titleEnLabel}
                      <input
                        name="lessonTitleEn"
                        required
                        value={lessonForm.title.en}
                        onChange={(e) =>
                          setLessonForm((prev) => ({
                            ...prev,
                            title: { ...prev.title, en: e.target.value },
                          }))
                        }
                      />
                    </label>
                    <label>
                      {copy.titleZhLabel}
                      <input
                        name="lessonTitleZh"
                        required
                        value={lessonForm.title.zh}
                        onChange={(e) =>
                          setLessonForm((prev) => ({
                            ...prev,
                            title: { ...prev.title, zh: e.target.value },
                          }))
                        }
                      />
                    </label>
                  </div>

                  <label>
                    {copy.lessonTextLabel}
                    <textarea
                      name="lessonText"
                      rows={3}
                      required
                      value={lessonForm.text}
                      onChange={(e) =>
                        setLessonForm((prev) => ({ ...prev, text: e.target.value }))
                      }
                    />
                  </label>

                  <div className="admin-visual-form-grid">
                    <label>
                      {copy.lessonExplainVi}
                      <input
                        name="lessonExplainVi"
                        required
                        value={lessonForm.explanation.vi}
                        onChange={(e) =>
                          setLessonForm((prev) => ({
                            ...prev,
                            explanation: { ...prev.explanation, vi: e.target.value },
                          }))
                        }
                      />
                    </label>
                    <label>
                      {copy.lessonExplainEn}
                      <input
                        name="lessonExplainEn"
                        required
                        value={lessonForm.explanation.en}
                        onChange={(e) =>
                          setLessonForm((prev) => ({
                            ...prev,
                            explanation: { ...prev.explanation, en: e.target.value },
                          }))
                        }
                      />
                    </label>
                    <label>
                      {copy.lessonExplainZh}
                      <input
                        name="lessonExplainZh"
                        required
                        value={lessonForm.explanation.zh}
                        onChange={(e) =>
                          setLessonForm((prev) => ({
                            ...prev,
                            explanation: { ...prev.explanation, zh: e.target.value },
                          }))
                        }
                      />
                    </label>
                  </div>

                  <div className="admin-repeater-block">
                    <div className="admin-repeater-head">
                      <strong>{copy.vocabHeading} ({lessonForm.vocabulary.length})</strong>
                      <button
                        type="button"
                        className="admin-secondary-btn"
                        data-testid="admin-add-vocab-btn"
                        onClick={() =>
                          setLessonForm((prev) => ({
                            ...prev,
                            vocabulary: [
                              ...prev.vocabulary,
                              { term: "", pinyin: "", meaning: { vi: "", en: "", zh: "" } },
                            ],
                          }))
                        }
                      >
                        {copy.addVocab}
                      </button>
                    </div>
                    {lessonForm.vocabulary.map((item, idx) => (
                      <div className="admin-repeater-card" key={`vocab-${idx}`}>
                        <div className="admin-visual-form-grid">
                          <label>
                            {copy.vocabTerm}
                            <input
                              value={item.term}
                              onChange={(e) =>
                                setLessonForm((prev) => ({
                                  ...prev,
                                  vocabulary: prev.vocabulary.map((v, i) =>
                                    i === idx ? { ...v, term: e.target.value } : v,
                                  ),
                                }))
                              }
                            />
                          </label>
                          <label>
                            {copy.vocabPinyin}
                            <input
                              value={item.pinyin}
                              onChange={(e) =>
                                setLessonForm((prev) => ({
                                  ...prev,
                                  vocabulary: prev.vocabulary.map((v, i) =>
                                    i === idx ? { ...v, pinyin: e.target.value } : v,
                                  ),
                                }))
                              }
                            />
                          </label>
                          <label>
                            {copy.descViLabel}
                            <input
                              value={item.meaning.vi}
                              onChange={(e) =>
                                setLessonForm((prev) => ({
                                  ...prev,
                                  vocabulary: prev.vocabulary.map((v, i) =>
                                    i === idx
                                      ? { ...v, meaning: { ...v.meaning, vi: e.target.value } }
                                      : v,
                                  ),
                                }))
                              }
                            />
                          </label>
                          <label>
                            {copy.descEnLabel}
                            <input
                              value={item.meaning.en}
                              onChange={(e) =>
                                setLessonForm((prev) => ({
                                  ...prev,
                                  vocabulary: prev.vocabulary.map((v, i) =>
                                    i === idx
                                      ? { ...v, meaning: { ...v.meaning, en: e.target.value } }
                                      : v,
                                  ),
                                }))
                              }
                            />
                          </label>
                          <label>
                            {copy.descZhLabel}
                            <input
                              value={item.meaning.zh}
                              onChange={(e) =>
                                setLessonForm((prev) => ({
                                  ...prev,
                                  vocabulary: prev.vocabulary.map((v, i) =>
                                    i === idx
                                      ? { ...v, meaning: { ...v.meaning, zh: e.target.value } }
                                      : v,
                                  ),
                                }))
                              }
                            />
                          </label>
                        </div>
                        <button
                          type="button"
                          className="admin-action-btn"
                          onClick={() =>
                            setLessonForm((prev) => ({
                              ...prev,
                              vocabulary: prev.vocabulary.filter((_, i) => i !== idx),
                            }))
                          }
                        >
                          {copy.removeItem}
                        </button>
                      </div>
                    ))}
                  </div>

                  <div className="admin-repeater-block">
                    <div className="admin-repeater-head">
                      <strong>{copy.questionsHeading} ({lessonForm.questions.length})</strong>
                      <button
                        type="button"
                        className="admin-secondary-btn"
                        data-testid="admin-add-question-btn"
                        onClick={() =>
                          setLessonForm((prev) => ({
                            ...prev,
                            questions: [
                              ...prev.questions,
                              {
                                id: `q${prev.questions.length + 1}`,
                                prompt: "",
                                type: "choice",
                                skill: prev.skill,
                                options: ["", ""],
                                answer: "",
                                feedback: "",
                              },
                            ],
                          }))
                        }
                      >
                        {copy.addQuestion}
                      </button>
                    </div>
                    {lessonForm.questions.map((q, idx) => (
                      <div className="admin-repeater-card" key={`question-${idx}`}>
                        <div className="admin-visual-form-grid">
                          <label>
                            {copy.questionId}
                            <input
                              value={q.id}
                              onChange={(e) =>
                                setLessonForm((prev) => ({
                                  ...prev,
                                  questions: prev.questions.map((item, i) =>
                                    i === idx ? { ...item, id: e.target.value } : item,
                                  ),
                                }))
                              }
                            />
                          </label>
                          <label>
                            {copy.questionType}
                            <select
                              value={q.type}
                              onChange={(e) =>
                                setLessonForm((prev) => ({
                                  ...prev,
                                  questions: prev.questions.map((item, i) =>
                                    i === idx
                                      ? {
                                          ...item,
                                          type: e.target.value as "choice" | "typing",
                                        }
                                      : item,
                                  ),
                                }))
                              }
                            >
                              <option value="choice">{copy.questionTypeChoice}</option>
                              <option value="typing">{copy.questionTypeTyping}</option>
                            </select>
                          </label>
                          <label>
                            {copy.lessonSkillLabel}
                            <select
                              value={q.skill}
                              onChange={(e) =>
                                setLessonForm((prev) => ({
                                  ...prev,
                                  questions: prev.questions.map((item, i) =>
                                    i === idx
                                      ? { ...item, skill: e.target.value as LessonSkill }
                                      : item,
                                  ),
                                }))
                              }
                            >
                              {LESSON_SKILLS.map((sk) => (
                                <option key={sk} value={sk}>
                                  {copy.skillLabels[sk]}
                                </option>
                              ))}
                            </select>
                          </label>
                        </div>
                        <label>
                          {copy.questionPrompt}
                          <input
                            value={q.prompt}
                            onChange={(e) =>
                              setLessonForm((prev) => ({
                                ...prev,
                                questions: prev.questions.map((item, i) =>
                                  i === idx ? { ...item, prompt: e.target.value } : item,
                                ),
                              }))
                            }
                          />
                        </label>
                        {q.type === "choice" && (
                          <label>
                            {copy.questionOptions}
                            <textarea
                              rows={2}
                              value={q.options.join("\n")}
                              onChange={(e) =>
                                setLessonForm((prev) => ({
                                  ...prev,
                                  questions: prev.questions.map((item, i) =>
                                    i === idx
                                      ? { ...item, options: e.target.value.split(/\r?\n/) }
                                      : item,
                                  ),
                                }))
                              }
                            />
                          </label>
                        )}
                        <div className="admin-visual-form-grid">
                          <label>
                            {copy.questionAnswer}
                            <input
                              value={q.answer}
                              onChange={(e) =>
                                setLessonForm((prev) => ({
                                  ...prev,
                                  questions: prev.questions.map((item, i) =>
                                    i === idx ? { ...item, answer: e.target.value } : item,
                                  ),
                                }))
                              }
                            />
                          </label>
                          <label>
                            {copy.questionFeedback}
                            <input
                              value={q.feedback}
                              onChange={(e) =>
                                setLessonForm((prev) => ({
                                  ...prev,
                                  questions: prev.questions.map((item, i) =>
                                    i === idx ? { ...item, feedback: e.target.value } : item,
                                  ),
                                }))
                              }
                            />
                          </label>
                        </div>
                        {lessonForm.questions.length > 1 && (
                          <button
                            type="button"
                            className="admin-action-btn"
                            onClick={() =>
                              setLessonForm((prev) => ({
                                ...prev,
                                questions: prev.questions.filter((_, i) => i !== idx),
                              }))
                            }
                          >
                            {copy.removeItem}
                          </button>
                        )}
                      </div>
                    ))}
                  </div>

                  <details className="admin-json-preview" data-testid="admin-lesson-json-preview">
                    <summary>{copy.jsonPreviewSummary}</summary>
                    <pre>{JSON.stringify({ expectedVersion, lesson: lessonPayload }, null, 2)}</pre>
                  </details>

                  <button type="submit" className="primary">
                    {t("save")}
                  </button>
                </ValidatedForm>
              </section>
            </div>
          </section>

          <section
            id="admin-sec-curriculum"
            ref={setRef("curriculum")}
            data-admin-section="curriculum"
            className="admin-section-block"
          >
            <div className="admin-section-bar">
              <h2>{curriculumCopy(locale).tabs}</h2>
              <button
                type="button"
                className="admin-refresh-btn"
                onClick={() => {
                  activateSection("curriculum");
                  setOverviewRev((n) => n + 1);
                }}
              >
                {copy.refreshSection}
              </button>
            </div>
            {!activated.curriculum ? (
              <div className="admin-surface-panel admin-lazy-card">
                <p>{copy.lazyPlaceholder}</p>
                <button
                  type="button"
                  className="admin-secondary-btn"
                  onClick={() => activateSection("curriculum")}
                >
                  {copy.loadNow}
                </button>
              </div>
            ) : (
              <>
                <LoadState {...courses} />
                {courses.data && (
                  <AdminCurriculum key={user.id} courses={courses.data} />
                )}
              </>
            )}
          </section>

          {isAdmin && (
            <section
              id="admin-sec-exam-reviews"
              ref={setRef("exam-reviews")}
              data-admin-section="exam-reviews"
              className="admin-section-block"
            >
              <div className="admin-section-bar">
                <h2>{observationReviewCopy(locale).queue}</h2>
                <button
                  type="button"
                  className="admin-refresh-btn"
                  onClick={() => {
                    activateSection("exam-reviews");
                    setExamReviewsRev((n) => n + 1);
                  }}
                >
                  {copy.refreshSection}
                </button>
              </div>
              {!activated["exam-reviews"] ? (
                <div className="admin-surface-panel admin-lazy-card">
                  <p>{copy.lazyPlaceholder}</p>
                  <button
                    type="button"
                    className="admin-secondary-btn"
                    onClick={() => activateSection("exam-reviews")}
                  >
                    {copy.loadNow}
                  </button>
                </div>
              ) : (
                <AdminObservationReviews key={`${user.id}:${examReviewsRev}`} />
              )}
            </section>
          )}

          {isAdmin && (
            <section
              id="admin-sec-feedback"
              ref={setRef("feedback")}
              data-admin-section="feedback"
              className="admin-section-block"
            >
              <div className="admin-section-bar">
                <h2>{feedbackCopy(locale).title}</h2>
                <button
                  type="button"
                  className="admin-refresh-btn"
                  onClick={() => {
                    activateSection("feedback");
                    setFeedbackRev((n) => n + 1);
                  }}
                >
                  {copy.refreshSection}
                </button>
              </div>
              {!activated.feedback ? (
                <div className="admin-surface-panel admin-lazy-card">
                  <p>{copy.lazyPlaceholder}</p>
                  <button
                    type="button"
                    className="admin-secondary-btn"
                    onClick={() => activateSection("feedback")}
                  >
                    {copy.loadNow}
                  </button>
                </div>
              ) : (
                <AdminProductFeedback key={`${user.id}:${feedbackRev}`} embedded />
              )}
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
