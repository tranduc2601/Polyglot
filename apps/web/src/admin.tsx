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

type AdminSectionId =
  | "overview"
  | "sandbox"
  | "accounts"
  | "moderation"
  | "content"
  | "languages"
  | "curriculum"
  | "exam-reviews"
  | "feedback";

const ADMIN_COPY: Record<
  Locale,
  {
    overview: string;
    sandbox: string;
    sandboxNav: string;
    privateNetBadge: string;
    subtitle: string;
    kpiLanguages: string;
    kpiCourses: string;
    kpiReports: string;
    kpiAccounts: string;
    quickActionsTitle: string;
    quickActionsHint: string;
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
  }
> = {
  vi: {
    overview: "Tổng quan",
    sandbox: "Sandbox cá nhân",
    sandboxNav: "Sandbox cá nhân ×9999",
    privateNetBadge: "Mạng riêng LAN / Tailnet",
    subtitle: "Không gian quản trị phẳng một trang: điều phối tài khoản, kiểm duyệt, giáo trình và sandbox riêng.",
    kpiLanguages: "Ngôn ngữ",
    kpiCourses: "Khóa học",
    kpiReports: "Báo cáo mở",
    kpiAccounts: "Tài khoản",
    quickActionsTitle: "Đi tới nhanh theo khu vực",
    quickActionsHint: "Cuộn trực tiếp hoặc chọn từ thanh điều hướng bên trái; dữ liệu nặng chỉ tải một lần khi tới mục.",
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
  },
  en: {
    overview: "Overview",
    sandbox: "Personal Sandbox",
    sandboxNav: "Personal Sandbox ×9999",
    privateNetBadge: "Private LAN / Tailnet",
    subtitle: "Flat one-page admin workspace for accounts, moderation, curriculum, and isolated sandbox tools.",
    kpiLanguages: "Languages",
    kpiCourses: "Courses",
    kpiReports: "Open reports",
    kpiAccounts: "Accounts",
    quickActionsTitle: "Jump to workspace section",
    quickActionsHint: "Scroll smoothly or use the sidebar; heavy sections fetch once when approached.",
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
  },
  zh: {
    overview: "总览",
    sandbox: "个人沙盒",
    sandboxNav: "个人沙盒 ×9999",
    privateNetBadge: "私有局域网 / Tailnet",
    subtitle: "扁平单页管理工作区：账户、审核、课程发布与管理员隔离沙盒集中浏览。",
    kpiLanguages: "语言",
    kpiCourses: "课程",
    kpiReports: "待处理举报",
    kpiAccounts: "账户",
    quickActionsTitle: "快速跳转分组",
    quickActionsHint: "向下滚动或点击左侧导航，重型分区仅在接近时加载一次。",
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
  },
};

function isNetworkRestrictedError(err: DisplayError | undefined): boolean {
  if (!err || typeof err === "string") return false;
  if (err instanceof ApiError) {
    return err.status === 403 && err.code === "ADMIN_NETWORK_RESTRICTED";
  }
  return false;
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
      icon: "sparkles" | "rocket" | "user" | "shield" | "book-open" | "globe" | "layers" | "eye" | "message";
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
      { id: "languages", label: t("languages"), icon: "globe" },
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
    moderation: false,
    content: true,
    languages: true,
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
      "moderation",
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

  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [selected, setSelected] = useState("vi");
  const [evidence, setEvidence] = useState("");
  const [checks, setChecks] = useState<Record<string, boolean>>({});
  const [courseJson, setCourseJson] = useState(
    JSON.stringify(
      {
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
      },
      null,
      2,
    ),
  );
  const [lessonId, setLessonId] = useState("en-introductions");
  const [lessonJson, setLessonJson] = useState("");
  const [expectedVersion, setExpectedVersion] = useState(0);

  const restrictedByResponse =
    isNetworkRestrictedError(languages.error) ||
    isNetworkRestrictedError(courses.error) ||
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
    const node = sectionRefs.current[id] ?? (typeof document !== "undefined" ? document.getElementById(`admin-sec-${id}`) : null);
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

  const openReportsCount = reports.data
    ? reports.data.filter((item) => item.state === "open").length
    : null;
  const currentFood: PetInventory = sandboxInventory ??
    petSnapshot.data?.inventory ?? {
      star_kibble: 0,
      ink_biscuit: 0,
      prism_nectar: 0,
    };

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
          <span className="admin-status-pill" data-testid="admin-network-pill">
            <AppIcon name="shield" size={14} />
            <span>{copy.privateNetBadge}</span>
          </span>
          <span className="admin-role-pill">{user.role}</span>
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
                onClick={() => setOverviewRev((n) => n + 1)}
              >
                {copy.refreshSection}
              </button>
            </div>
            <div className="admin-kpi-grid">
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
                    <strong className="admin-kpi-value">{openReportsCount ?? "—"}</strong>
                  </article>
                  <article className="admin-surface-panel admin-kpi-card">
                    <span className="admin-kpi-label">{copy.kpiAccounts}</span>
                    <strong className="admin-kpi-value">{accounts.data?.length ?? "—"}</strong>
                  </article>
                </>
              )}
            </div>

            <div className="admin-surface-panel admin-quick-panel">
              <div className="admin-section-head">
                <h3>{copy.quickActionsTitle}</h3>
                <p>{copy.quickActionsHint}</p>
              </div>
              <div className="admin-quick-grid">
                {navItems
                  .filter((item) => item.id !== "overview")
                  .map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      className={`admin-quick-card${item.id === "sandbox" ? " admin-quick-card-sandbox" : ""}`}
                      onClick={() => jumpToSection(item.id)}
                    >
                      <AppIcon name={item.icon} size={18} />
                      <div className="admin-quick-card-text">
                        <strong>{item.label}</strong>
                      </div>
                    </button>
                  ))}
              </div>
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
                                  {account.role} ·{" "}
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
              {!activated.moderation ? (
                <div className="admin-surface-panel admin-lazy-card">
                  <p>{copy.lazyPlaceholder}</p>
                  <button
                    type="button"
                    className="admin-secondary-btn"
                    onClick={() => activateSection("moderation")}
                  >
                    {copy.loadNow}
                  </button>
                </div>
              ) : (
                <>
                  <LoadState {...reports} />
                  {reports.data?.length ? (
                    reports.data.map((r) => (
                      <article className="card report-card admin-surface-panel" key={r.id}>
                        <Badge>{r.state}</Badge>
                        <h3>{r.reason}</h3>
                        <p className="mono">
                          Reporter: {r.reporter}
                          <br />
                          Target: {r.target_id}
                          <br />
                          Room: {r.match_id}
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
                </>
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
            <div className="admin-grid">
              <section className="card admin-surface-panel">
                <h3>{t("courses")}</h3>
                {courses.data?.map((c) => (
                  <div className="saved-row" key={c.id}>
                    <strong>{text(c.content.title, locale)}</strong>
                    <Badge>
                      {c.id} / {c.published ? "published" : "draft"}
                    </Badge>
                  </div>
                ))}
                <h3>{t("newCourse")}</h3>
                <ValidatedForm
                  onSubmit={(e) => {
                    e.preventDefault();
                    try {
                      void mutate("/admin/courses", "POST", JSON.parse(courseJson));
                    } catch (e) {
                      setError(e as Error);
                    }
                  }}
                >
                  <label>
                    {t("content")} (JSON import)
                    <textarea
                      className="code-editor"
                      value={courseJson}
                      onChange={(e) => setCourseJson(e.target.value)}
                    />
                  </label>
                  <button type="submit">{t("newCourse")}</button>
                </ValidatedForm>
              </section>
              <section className="card admin-surface-panel">
                <h3>{t("editLesson")}</h3>
                <label>
                  {t("code")}
                  <input
                    value={lessonId}
                    onChange={(e) => setLessonId(e.target.value)}
                  />
                </label>
                <button
                  type="button"
                  onClick={() =>
                    void api<Lesson>(
                      `/admin/lessons/${encodeURIComponent(lessonId)}`,
                    )
                      .then((l) => {
                        setLessonJson(JSON.stringify(l, null, 2));
                        setExpectedVersion(l.version);
                      })
                      .catch((e) => setError(e))
                  }
                >
                  {t("refresh")}
                </button>
                <ValidatedForm
                  onSubmit={(e) => {
                    e.preventDefault();
                    try {
                      void mutate(
                        `/admin/lessons/${encodeURIComponent(lessonId)}`,
                        "PUT",
                        { expectedVersion, lesson: JSON.parse(lessonJson) },
                      ).then((saved) => {
                        if (saved) setExpectedVersion((v) => v + 1);
                      });
                    } catch (e) {
                      setError(e as Error);
                    }
                  }}
                >
                  <label>
                    {t("content")} (JSON import)
                    <textarea
                      className="code-editor"
                      value={lessonJson}
                      onChange={(e) => setLessonJson(e.target.value)}
                    />
                  </label>
                  <label>
                    {t("version")}
                    <input
                      type="number"
                      min={0}
                      value={expectedVersion}
                      onChange={(e) => setExpectedVersion(Number(e.target.value))}
                    />
                  </label>
                  <button type="submit" className="primary">
                    {t("save")}
                  </button>
                </ValidatedForm>
              </section>
            </div>
          </section>

          <section
            id="admin-sec-languages"
            ref={setRef("languages")}
            data-admin-section="languages"
            className="admin-section-block"
          >
            <div className="admin-section-bar">
              <h2>{t("languages")}</h2>
              <button
                type="button"
                className="admin-refresh-btn"
                onClick={() => setOverviewRev((n) => n + 1)}
              >
                {copy.refreshSection}
              </button>
            </div>
            <div className="admin-grid">
              <section className="card admin-surface-panel">
                <LoadState {...languages} />
                {languages.data?.map((l) => (
                  <button
                    type="button"
                    className="language-row"
                    key={l.code}
                    onClick={() => {
                      setSelected(l.code);
                      setChecks(
                        Object.fromEntries(
                          ["curriculum", "translations", "audio", "assessment"].map(
                            (k) => [k, l.readiness[k] === true],
                          ),
                        ),
                      );
                      setEvidence(
                        typeof l.readiness.evidence === "string"
                          ? l.readiness.evidence
                          : "",
                      );
                    }}
                  >
                    <strong>{l.name}</strong>
                    <Badge>
                      {l.code} / {l.state}
                    </Badge>
                  </button>
                ))}
                <ValidatedForm
                  onSubmit={(e) => {
                    e.preventDefault();
                    void mutate("/admin/languages", "POST", { code, name });
                  }}
                >
                  <h3>{t("addLanguage")}</h3>
                  <label>
                    {t("code")}
                    <input
                      value={code}
                      onChange={(e) => setCode(e.target.value)}
                      required
                      pattern="[a-z]{2,3}(-[A-Za-z]{2,8})?"
                    />
                  </label>
                  <label>
                    {t("name")}
                    <input
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                    />
                  </label>
                  <button type="submit">{t("addLanguage")}</button>
                </ValidatedForm>
              </section>
              {isAdmin && (
                <section className="card admin-surface-panel">
                  <h3>
                    {t("readiness")} · {selected}
                  </h3>
                  <ValidatedForm
                    onSubmit={(e) => {
                      e.preventDefault();
                      void mutate(`/admin/languages/${selected}/readiness`, "PUT", {
                        curriculum: !!checks.curriculum,
                        translations: !!checks.translations,
                        audio: !!checks.audio,
                        assessment: !!checks.assessment,
                        evidence,
                      });
                    }}
                  >
                    {(
                      ["curriculum", "translations", "audio", "assessment"] as const
                    ).map((k) => (
                      <label className="check-label" key={k}>
                        <input
                          type="checkbox"
                          checked={!!checks[k]}
                          onChange={(e) =>
                            setChecks((c) => ({ ...c, [k]: e.target.checked }))
                          }
                        />
                        {t(k)}
                      </label>
                    ))}
                    <label>
                      {t("evidence")}
                      <textarea
                        required
                        minLength={20}
                        value={evidence}
                        onChange={(e) => setEvidence(e.target.value)}
                      />
                    </label>
                    <button type="submit">{t("save")}</button>
                  </ValidatedForm>
                  <button
                    type="button"
                    className="primary"
                    onClick={() =>
                      void mutate(
                        `/admin/languages/${selected}/publish`,
                        "POST",
                        {},
                      )
                    }
                  >
                    {t("publish")}
                  </button>
                </section>
              )}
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
                <AdminProductFeedback key={`${user.id}:${feedbackRev}`} />
              )}
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
