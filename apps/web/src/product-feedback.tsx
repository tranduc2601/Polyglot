import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import type { Locale } from "../../../packages/contracts/index.js";
import {
  feedbackCategories,
  feedbackStatuses,
  type ProductFeedbackInput,
  type ProductFeedback,
  type FeedbackPage,
} from "../../../packages/contracts/product-feedback.js";
import { api, ApiError, useData, type DisplayError } from "./api.js";
import { useApp } from "./context.js";
import { Alert, Badge, Empty, LoadState, ValidatedForm } from "./ui.js";
import { AppIcon } from "./app-icons.js";

export const feedbackCopy = (locale: Locale) =>
  ({
    vi: {
      title: "Góp ý hệ thống",
      category: "Loại góp ý",
      message: "Nội dung góp ý",
      send: "Gửi góp ý",
      retry: "Thử gửi lại",
      received: "Đã nhận góp ý của bạn.",
      history: "Góp ý đã gửi",
      empty: "Chưa có góp ý.",
      next: "Góp ý cũ hơn",
      first: "Trang đầu",
      prevPage: "Trang trước",
      nextPage: "Trang sau",
      pageSize: "Mỗi trang",
      pageOf: (p: number, total: number) => `Trang ${p} / ${total}`,
      filter: "Trạng thái góp ý",
      all: "Tất cả",
      triage: "Tiếp nhận",
      close: "Hoàn tất",
      categories: {
        bug: "Báo lỗi",
        suggestion: "Đề xuất",
        content: "Nội dung học",
        other: "Khác",
      },
      statuses: {
        new: "Mới gửi",
        triaged: "Đã tiếp nhận",
        closed: "Đã hoàn tất",
      },
    },
    en: {
      title: "Product feedback",
      category: "Feedback category",
      message: "Your feedback",
      send: "Send feedback",
      retry: "Retry feedback",
      received: "Your feedback has been received.",
      history: "Your feedback history",
      empty: "No feedback yet.",
      next: "Older feedback",
      first: "First page",
      prevPage: "Previous",
      nextPage: "Next",
      pageSize: "Per page",
      pageOf: (p: number, total: number) => `Page ${p} / ${total}`,
      filter: "Feedback status",
      all: "All",
      triage: "Triage",
      close: "Close feedback",
      categories: {
        bug: "Bug",
        suggestion: "Suggestion",
        content: "Learning content",
        other: "Other",
      },
      statuses: { new: "New", triaged: "Triaged", closed: "Closed" },
    },
    zh: {
      title: "产品反馈",
      category: "反馈类型",
      message: "反馈内容",
      send: "发送反馈",
      retry: "重试发送",
      received: "已收到你的反馈。",
      history: "我的反馈记录",
      empty: "暂无反馈。",
      next: "更早的反馈",
      first: "首页",
      prevPage: "上一页",
      nextPage: "下一页",
      pageSize: "每页显示",
      pageOf: (p: number, total: number) => `第 ${p} / ${total} 页`,
      filter: "反馈状态",
      all: "全部",
      triage: "受理",
      close: "完成处理",
      categories: {
        bug: "错误",
        suggestion: "建议",
        content: "学习内容",
        other: "其他",
      },
      statuses: { new: "新反馈", triaged: "已受理", closed: "已完成" },
    },
  })[locale];

const storageKey = (id: string) => `polyglot.feedback.${id}`;
function readPending(id: string): ProductFeedbackInput | null {
  try {
    const stored = JSON.parse(localStorage.getItem(storageKey(id)) ?? "null");
    const input = stored?.input;
    if (
      stored &&
      Date.now() - stored.createdAt >= 0 &&
      Date.now() - stored.createdAt < 7 * 86400000 &&
      typeof input?.requestId === "string" &&
      /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/u.test(input.requestId) &&
      feedbackCategories.includes(input.category) &&
      typeof input.message === "string" &&
      input.message.length >= 10 &&
      input.message.length <= 4000 &&
      input.pageRef === "/settings"
    )
      return input;
    localStorage.removeItem(storageKey(id));
  } catch {}
  return null;
}
function remember(id: string, input: ProductFeedbackInput | null) {
  try {
    if (input)
      localStorage.setItem(
        storageKey(id),
        JSON.stringify({ input, createdAt: Date.now() }),
      );
    else localStorage.removeItem(storageKey(id));
  } catch {}
}

const renderCategoryIcon = (category: ProductFeedbackInput["category"]) => {
  switch (category) {
    case "bug":
      return <AppIcon name="warning" tone="rose" size={14} />;
    case "suggestion":
      return <AppIcon name="lightbulb" tone="amber" size={14} />;
    case "content":
      return <AppIcon name="book-open" tone="cyan" size={14} />;
    case "other":
      return <AppIcon name="sparkles" tone="indigo" size={14} />;
    default:
      return <AppIcon name="message" tone="cyan" size={14} />;
  }
};

function FeedbackRows({
  items,
  locale,
  children,
}: {
  items: ProductFeedback[];
  locale: Locale;
  children?: (item: ProductFeedback) => ReactNode;
}) {
  const copy = feedbackCopy(locale);
  const safeItems = Array.isArray(items) ? items : [];
  return (
    <div className="feedback-list">
      {safeItems.length === 0 ? (
        <Empty>{copy.empty}</Empty>
      ) : (
        safeItems.map((item) => (
          <article className="feedback-item" key={item.id}>
            <div className="feedback-meta">
              <span className="feedback-category-badge">
                <span className="category-emoji">{renderCategoryIcon(item.category)}</span>
                <strong>{copy.categories[item.category]}</strong>
              </span>
              <Badge className={`feedback-status-pill status-${item.status}`}>
                {copy.statuses[item.status]}
              </Badge>
              <time dateTime={item.createdAt}>
                {new Intl.DateTimeFormat(locale, {
                  dateStyle: "medium",
                }).format(new Date(item.createdAt))}
              </time>
            </div>
            <p className="feedback-message-text">{item.message}</p>
            {children?.(item)}
          </article>
        ))
      )}
    </div>
  );
}
export function ProductFeedbackForm() {
  const categoryId = useId();
  const messageId = useId();
  const { user, locale, t } = useApp(),
    copy = feedbackCopy(locale);
  const [initial] = useState(() => readPending(user.id));
  const [category, setCategory] = useState<ProductFeedbackInput["category"]>(
      initial?.category ?? "suggestion",
    ),
    [message, setMessage] = useState(initial?.message ?? ""),
    [busy, setBusy] = useState(false),
    [retry, setRetry] = useState(!!initial),
    [notice, setNotice] = useState(""),
    [error, setError] = useState<DisplayError>(""),
    [revision, setRevision] = useState(0),
    [before, setBefore] = useState<string | null>(null);
  const history = useData<FeedbackPage>(
    `/feedback?limit=20${before ? `&before=${before}` : ""}`,
    revision,
  );
  const pending = useRef(initial),
    request = useRef<AbortController | null>(null),
    active = useRef(true);
  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
      request.current?.abort();
    };
  }, []);
  async function submit() {
    if (busy) return;
    const body = {
      category,
      message: message.normalize("NFC").trim(),
      pageRef: "/settings",
    };
    if ([...body.message].length < 10 || [...body.message].length > 4000) {
      setError(
        new ApiError(
          400,
          "FEEDBACK_MESSAGE_INVALID",
          "Invalid feedback length",
        ),
      );
      return;
    }
    if (
      !pending.current ||
      JSON.stringify([
        pending.current.category,
        pending.current.message,
        pending.current.pageRef,
      ]) !== JSON.stringify([body.category, body.message, body.pageRef])
    )
      pending.current = { ...body, requestId: crypto.randomUUID() };
    const input = pending.current,
      controller = new AbortController();
    request.current = controller;
    remember(user.id, input);
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await api<ProductFeedback>("/feedback", "POST", input, controller.signal);
      if (!active.current || controller.signal.aborted) return;
      pending.current = null;
      remember(user.id, null);
      setMessage("");
      setRetry(false);
      setNotice(copy.received);
      setBefore(null);
      setRevision((n) => n + 1);
    } catch (e) {
      if (active.current && !controller.signal.aborted) {
        setError(e as Error);
        setRetry(true);
      }
    } finally {
      if (active.current && request.current === controller) {
        request.current = null;
        setBusy(false);
      }
    }
  }
  return (
    <section
      className="card settings-card product-feedback"
      aria-labelledby="product-feedback-title"
    >
      <h2 id="product-feedback-title">{copy.title}</h2>
      <ValidatedForm onSubmit={() => void submit()}>
        <label htmlFor={categoryId}>
          {copy.category}
          <select
            id={categoryId}
            name="feedbackCategory"
            value={category}
            onChange={(e) => setCategory(e.target.value as typeof category)}
            disabled={busy}
          >
            {feedbackCategories.map((c) => (
              <option key={c} value={c}>
                {copy.categories[c]}
              </option>
            ))}
          </select>
        </label>
        <label htmlFor={messageId}>
          <span className="field-label-text">{copy.message}</span>
          <textarea
            id={messageId}
            name="feedbackMessage"
            aria-label={copy.message}
            placeholder={
              locale === "vi"
                ? "Chia sẻ điều bạn muốn cải thiện (tối thiểu 10 ký tự)..."
                : locale === "zh"
                  ? "写下您的建议或遇到的问题（至少 10 个字）..."
                  : "Share your suggestion or issue (min 10 characters)..."
            }
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            required
            minLength={10}
            maxLength={4000}
            disabled={busy}
          />
          <div className="feedback-char-counter">
            <span className={message.length > 3900 ? "near-limit" : ""}>
              {message.length} / 4000
            </span>
          </div>
        </label>
        <button disabled={busy}>
          {busy ? t("loading") : retry ? copy.retry : copy.send}
        </button>
      </ValidatedForm>
      <Alert>{error}</Alert>
      {notice && <p role="status">{notice}</p>}
      <h3>{copy.history}</h3>
      <LoadState {...history} />
      {!history.loading && history.data && (
        <>
          <FeedbackRows items={history.data.items} locale={locale} />
          <div className="button-row">
            {before && (
              <button onClick={() => setBefore(null)}>{copy.first}</button>
            )}
            {history.data.nextCursor && (
              <button onClick={() => setBefore(history.data!.nextCursor)}>
                {copy.next}
              </button>
            )}
          </div>
        </>
      )}
    </section>
  );
}
export function AdminProductFeedback({
  embedded = false,
}: {
  embedded?: boolean;
} = {}) {
  const statusFilterId = useId();
  const pageSizeId = useId();
  const { locale, t } = useApp(),
    copy = feedbackCopy(locale);
  const [status, setStatus] = useState("new"),
    [page, setPage] = useState(1),
    [pageSize, setPageSize] = useState(10),
    [revision, setRevision] = useState(0),
    [busy, setBusy] = useState(false),
    [error, setError] = useState<DisplayError>("");
  const data = useData<FeedbackPage>(
    `/admin/feedback?page=${page}&pageSize=${pageSize}${status ? `&status=${status}` : ""}`,
    revision,
  );
  const active = useRef(true),
    request = useRef<AbortController | null>(null);
  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
      request.current?.abort();
    };
  }, []);
  async function update(item: ProductFeedback) {
    if (busy || item.status === "closed") return;
    const controller = new AbortController();
    request.current = controller;
    setBusy(true);
    setError("");
    try {
      await api(
        `/admin/feedback/${item.id}`,
        "PATCH",
        {
          status: item.status === "new" ? "triaged" : "closed",
          expectedRevision: item.revision,
        },
        controller.signal,
      );
      if (active.current && !controller.signal.aborted)
        setRevision((n) => n + 1);
    } catch (e) {
      if (active.current && !controller.signal.aborted) {
        setError(e as Error);
        if (e instanceof ApiError && e.status === 409)
          setRevision((n) => n + 1);
      }
    } finally {
      if (active.current && request.current === controller) {
        request.current = null;
        setBusy(false);
      }
    }
  }
  const currentPage = data.data?.page ?? page;
  const totalPages = Math.max(1, data.data?.totalPages ?? 1);
  return (
    <section
      className="card product-feedback admin-surface-panel"
      aria-label={embedded ? copy.title : undefined}
    >
      {!embedded && <h2>{copy.title}</h2>}
      <div className="admin-feedback-toolbar">
        <label htmlFor={statusFilterId}>
          {copy.filter}
          <select
            id={statusFilterId}
            name="feedbackStatusFilter"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
          >
            <option value="">{copy.all}</option>
            {feedbackStatuses.map((s) => (
              <option key={s} value={s}>
                {copy.statuses[s]}
              </option>
            ))}
          </select>
        </label>
        <label htmlFor={pageSizeId}>
          {copy.pageSize}
          <select
            id={pageSizeId}
            name="feedbackPageSize"
            value={pageSize}
            onChange={(e) => {
              setPageSize(Number(e.target.value));
              setPage(1);
            }}
          >
            {[10, 20, 50].map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
        </label>
      </div>
      <Alert>{error}</Alert>
      <LoadState {...data} />
      {!data.loading && data.data && (
        <>
          <FeedbackRows items={data.data.items} locale={locale}>
            {(item) =>
              item.status !== "closed" && (
                <button type="button" disabled={busy} onClick={() => void update(item)}>
                  {busy
                    ? t("loading")
                    : item.status === "new"
                      ? copy.triage
                      : copy.close}
                </button>
              )
            }
          </FeedbackRows>
          <nav
            className="admin-feedback-pagination"
            data-testid="admin-feedback-pagination"
            aria-label={copy.title}
          >
            <button
              type="button"
              className="admin-secondary-btn"
              disabled={currentPage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              {copy.prevPage}
            </button>
            <span className="admin-pagination-status" data-testid="admin-feedback-page-status">
              {copy.pageOf(currentPage, totalPages)}
            </span>
            <button
              type="button"
              className="admin-secondary-btn"
              disabled={currentPage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              {copy.nextPage}
            </button>
          </nav>
        </>
      )}
    </section>
  );
}
