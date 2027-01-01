import React, { useEffect, useState } from "react";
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

type AdminTab =
  | "overview"
  | "languages"
  | "content"
  | "curriculum"
  | "moderation"
  | "exam-reviews"
  | "feedback"
  | "accounts"
  | "sandbox";

const ADMIN_COPY: Record<
  Locale,
  {
    overview: string;
    sandbox: string;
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
    openSection: string;
    activeStatus: string;
  }
> = {
  vi: {
    overview: "Tổng quan",
    sandbox: "Sandbox cá nhân",
    privateNetBadge: "Mạng riêng LAN / Tailnet",
    subtitle: "Điều phối nội dung, kiểm duyệt và công cụ thử nghiệm riêng cho quản trị viên.",
    kpiLanguages: "Ngôn ngữ",
    kpiCourses: "Khóa học",
    kpiReports: "Báo cáo mở",
    kpiAccounts: "Tài khoản",
    quickActionsTitle: "Truy cập nhanh theo nhóm công việc",
    quickActionsHint: "Chọn mục cần xử lý thay vì tải cùng lúc toàn bộ biểu mẫu.",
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
    openSection: "Mở mục",
    activeStatus: "Đang hoạt động",
  },
  en: {
    overview: "Overview",
    sandbox: "Personal Sandbox",
    privateNetBadge: "Private LAN / Tailnet",
    subtitle: "Manage curriculum, moderation queues, and isolated admin testing tools.",
    kpiLanguages: "Languages",
    kpiCourses: "Courses",
    kpiReports: "Open reports",
    kpiAccounts: "Accounts",
    quickActionsTitle: "Quick workspace navigation",
    quickActionsHint: "Jump straight to the operational area you need without form clutter.",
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
    openSection: "Open",
    activeStatus: "Active",
  },
  zh: {
    overview: "总览",
    sandbox: "个人沙盒",
    privateNetBadge: "私有局域网 / Tailnet",
    subtitle: "管理课程内容、审核队列以及仅限管理员本人的隔离测试工具。",
    kpiLanguages: "语言",
    kpiCourses: "课程",
    kpiReports: "待处理举报",
    kpiAccounts: "账户",
    quickActionsTitle: "按任务分组快速进入",
    quickActionsHint: "直接进入所需工作区，避免首页堆叠复杂表单。",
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
    openSection: "打开",
    activeStatus: "正常",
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

  const [tab, setTab] = useState<AdminTab>("overview");
  const [revision, setRevision] = useState(0);
  const [error, setError] = useState<DisplayError>("");
  const [notice, setNotice] = useState("");
  const [sandboxBusy, setSandboxBusy] = useState(false);
  const [sandboxNotice, setSandboxNotice] = useState("");
  const [sandboxInventory, setSandboxInventory] = useState<PetInventory | null>(null);

  const languages = useData<Language[]>(
    preBlocked ? "" : "/admin/languages",
    revision,
  );
  const courses = useData<{ id: string; content: Course; published: boolean }[]>(
    preBlocked ? "" : "/admin/courses",
    revision,
  );
  const reports = useData<Report[]>(
    !preBlocked && isAdmin ? "/admin/reports" : "",
    revision,
  );
  const accounts = useData<(User & { status: string })[]>(
    !preBlocked && isAdmin ? "/admin/accounts" : "",
    revision,
  );
  const petSnapshot = useData<PetSnapshotLite>(
    !preBlocked && isAdmin && tab === "sandbox" ? "/pet" : "",
    revision,
  );

  useEffect(() => {
    if (petSnapshot.data?.inventory) {
      setSandboxInventory(petSnapshot.data.inventory);
    }
  }, [petSnapshot.data]);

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

  async function mutate(path: string, method: string, body: unknown) {
    setError("");
    setNotice("");
    try {
      await api(path, method, body);
      setRevision((n) => n + 1);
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
      setRevision((n) => n + 1);
    } catch (e) {
      setError(e as Error);
    } finally {
      setSandboxBusy(false);
    }
  }

  const openReportsCount = (reports.data ?? []).filter(
    (item) => item.state === "open",
  ).length;
  const currentFood: PetInventory = sandboxInventory ??
    petSnapshot.data?.inventory ?? {
      star_kibble: 0,
      ink_biscuit: 0,
      prism_nectar: 0,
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

      <nav className="admin-tabs-bar" aria-label={t("admin")}>
        <div className="admin-tabs-track" role="group" aria-label={t("admin")}>
          <button
            type="button"
            data-testid="admin-tab-overview"
            aria-pressed={tab === "overview"}
            className={tab === "overview" ? "selected" : ""}
            onClick={() => setTab("overview")}
          >
            <AppIcon name="sparkles" size={15} />
            <span>{copy.overview}</span>
          </button>
          <button
            type="button"
            aria-pressed={tab === "content"}
            className={tab === "content" ? "selected" : ""}
            onClick={() => setTab("content")}
          >
            <AppIcon name="book-open" size={15} />
            <span>{t("content")}</span>
          </button>
          <button
            type="button"
            aria-pressed={tab === "languages"}
            className={tab === "languages" ? "selected" : ""}
            onClick={() => setTab("languages")}
          >
            <AppIcon name="globe" size={15} />
            <span>{t("languages")}</span>
          </button>
          <button
            type="button"
            aria-pressed={tab === "curriculum"}
            className={tab === "curriculum" ? "selected" : ""}
            onClick={() => setTab("curriculum")}
          >
            <AppIcon name="layers" size={15} />
            <span>{curriculumCopy(locale).tabs}</span>
          </button>
          {isAdmin && (
            <>
              <button
                type="button"
                aria-pressed={tab === "moderation"}
                className={tab === "moderation" ? "selected" : ""}
                onClick={() => setTab("moderation")}
              >
                <AppIcon name="shield" size={15} />
                <span>{t("moderation")}</span>
              </button>
              <button
                type="button"
                aria-pressed={tab === "exam-reviews"}
                className={tab === "exam-reviews" ? "selected" : ""}
                onClick={() => setTab("exam-reviews")}
              >
                <AppIcon name="eye" size={15} />
                <span>{observationReviewCopy(locale).queue}</span>
              </button>
              <button
                type="button"
                aria-pressed={tab === "feedback"}
                className={tab === "feedback" ? "selected" : ""}
                onClick={() => setTab("feedback")}
              >
                <AppIcon name="message" size={15} />
                <span>{feedbackCopy(locale).title}</span>
              </button>
              <button
                type="button"
                aria-pressed={tab === "accounts"}
                className={tab === "accounts" ? "selected" : ""}
                onClick={() => setTab("accounts")}
              >
                <AppIcon name="user" size={15} />
                <span>{t("accounts")}</span>
              </button>
              <span className="admin-tab-divider" aria-hidden="true" />
              <button
                type="button"
                data-testid="admin-tab-sandbox"
                aria-pressed={tab === "sandbox"}
                className={`admin-sandbox-tab ${tab === "sandbox" ? "selected" : ""}`}
                onClick={() => setTab("sandbox")}
              >
                <AppIcon name="rocket" size={15} />
                <span>{copy.sandbox}</span>
              </button>
            </>
          )}
        </div>
      </nav>

      <Alert>{error}</Alert>
      {notice && (
        <div className="notice" role="status">
          {notice}
        </div>
      )}

      {tab === "overview" && (
        <div className="admin-overview-layout" data-testid="admin-overview-panel">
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
                  <strong className="admin-kpi-value">{openReportsCount}</strong>
                </article>
                <article className="admin-surface-panel admin-kpi-card">
                  <span className="admin-kpi-label">{copy.kpiAccounts}</span>
                  <strong className="admin-kpi-value">{accounts.data?.length ?? "—"}</strong>
                </article>
              </>
            )}
          </div>

          <section className="admin-surface-panel admin-quick-panel">
            <div className="admin-section-head">
              <h2>{copy.quickActionsTitle}</h2>
              <p>{copy.quickActionsHint}</p>
            </div>
            <div className="admin-quick-grid">
              <button
                type="button"
                className="admin-quick-card"
                onClick={() => setTab("content")}
              >
                <AppIcon name="book-open" size={18} />
                <div className="admin-quick-card-text">
                  <strong>{t("content")}</strong>
                  <span>{courses.data?.length ?? 0} {copy.kpiCourses.toLowerCase()}</span>
                </div>
              </button>
              <button
                type="button"
                className="admin-quick-card"
                onClick={() => setTab("languages")}
              >
                <AppIcon name="globe" size={18} />
                <div className="admin-quick-card-text">
                  <strong>{t("languages")}</strong>
                  <span>{languages.data?.length ?? 0} {copy.kpiLanguages.toLowerCase()}</span>
                </div>
              </button>
              {isAdmin && (
                <>
                  <button
                    type="button"
                    className="admin-quick-card"
                    onClick={() => setTab("moderation")}
                  >
                    <AppIcon name="shield" size={18} />
                    <div className="admin-quick-card-text">
                      <strong>{t("moderation")}</strong>
                      <span>{openReportsCount} {copy.kpiReports.toLowerCase()}</span>
                    </div>
                  </button>
                  <button
                    type="button"
                    className="admin-quick-card"
                    onClick={() => setTab("accounts")}
                  >
                    <AppIcon name="user" size={18} />
                    <div className="admin-quick-card-text">
                      <strong>{t("accounts")}</strong>
                      <span>{accounts.data?.length ?? 0} {copy.kpiAccounts.toLowerCase()}</span>
                    </div>
                  </button>
                  <button
                    type="button"
                    className="admin-quick-card admin-quick-card-sandbox"
                    onClick={() => setTab("sandbox")}
                  >
                    <AppIcon name="rocket" size={18} />
                    <div className="admin-quick-card-text">
                      <strong>{copy.sandbox}</strong>
                      <span>{copy.sandboxScopeBadge}</span>
                    </div>
                  </button>
                </>
              )}
            </div>
          </section>
        </div>
      )}

      {isAdmin && tab === "sandbox" && (
        <section
          className="admin-surface-panel admin-sandbox-panel"
          data-testid="admin-sandbox-panel"
        >
          <div className="admin-sandbox-head">
            <div>
              <h2>{copy.sandboxTitle}</h2>
              <p className="admin-sandbox-subtitle">{copy.sandboxSubtitle}</p>
            </div>
            <span className="admin-sandbox-scope-pill">
              <AppIcon name="user" size={14} />
              <span>{copy.sandboxScopeBadge} · {user.email}</span>
            </span>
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

      {isAdmin && tab === "exam-reviews" && (
        <AdminObservationReviews key={user.id} />
      )}

      {tab === "curriculum" && (
        <>
          <LoadState {...courses} />
          {courses.data && (
            <AdminCurriculum key={user.id} courses={courses.data} />
          )}
        </>
      )}

      {isAdmin && tab === "feedback" && (
        <AdminProductFeedback key={user.id} />
      )}

      {tab === "accounts" && isAdmin && (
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

      {tab === "languages" && (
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
              <h2>
                {t("readiness")} · {selected}
              </h2>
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
      )}

      {tab === "content" && (
        <div className="admin-grid">
          <section className="card admin-surface-panel">
            <h2>{t("courses")}</h2>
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
            <h2>{t("editLesson")}</h2>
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
      )}

      {tab === "moderation" && isAdmin && (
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
                      void mutate(`/admin/reports/${r.id}`, "PATCH", {
                        state: "resolved",
                      })
                    }
                  >
                    {t("resolve")}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void mutate(`/admin/reports/${r.id}`, "PATCH", {
                        state: "dismissed",
                      })
                    }
                  >
                    {t("dismiss")}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void mutate("/admin/restrictions", "POST", {
                        userId: r.target_id,
                        reason: `Report ${r.id}: ${r.reason}`,
                        hours: 24,
                      })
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
    </div>
  );
}
