import { useState } from "react";
import type { Grade, Locale } from "../../../packages/contracts/index.js";
import type { ProductiveWork } from "../../../packages/contracts/productive-work.js";
import { useData } from "./api.js";
import { useApp } from "./context.js";
import { text } from "./i18n.js";
import { PageHeader, LoadState, Empty, Badge, Alert } from "./ui.js";
import { unitCopy } from "./unit-copy.js";
import { FeedbackDetails } from "./work-feedback.js";
import type { SpeakingFeedback } from "../../../packages/contracts/speaking-feedback.js";
import { checkpointCopy } from "./checkpoint-copy.js";

const labels = {
  en: {
    attempts: "Graded attempts",
    assessment: "Assessment",
    practiceAttempt: "Practice",
    portfolio: "My writing and speaking notes",
    language: "Learning language",
    all: "All languages",
    state: "Practice status",
    lesson: "Lesson",
    kind: "Practice type",
    open: "Open lesson",
    retry: "Retry",
    empty: "No matching items in these recent records.",
    recent:
      "Each list shows up to 50 recently saved items. Open the lesson to see your text and work on older lesson versions.",
  },
  vi: {
    attempts: "Bài kiểm tra đã chấm",
    assessment: "Bài kiểm tra",
    practiceAttempt: "Bài luyện",
    portfolio: "Bài viết và ghi chú nói của tôi",
    language: "Ngôn ngữ học",
    all: "Tất cả ngôn ngữ",
    state: "Trạng thái luyện tập",
    lesson: "Bài học",
    kind: "Loại luyện tập",
    open: "Mở bài học",
    retry: "Thử lại",
    empty: "Không có mục phù hợp trong các bản ghi gần đây này.",
    recent:
      "Mỗi danh sách hiển thị tối đa 50 mục lưu gần đây. Mở bài học để xem nội dung của mình và bài luyện ở phiên bản bài học cũ.",
  },
  zh: {
    attempts: "已评分测验",
    assessment: "测验",
    practiceAttempt: "练习",
    portfolio: "我的写作与口语笔记",
    language: "学习语言",
    all: "所有语言",
    state: "练习状态",
    lesson: "课时",
    kind: "练习类型",
    open: "打开课时",
    retry: "重试",
    empty: "这些近期记录中暂无匹配项。",
    recent:
      "每个列表显示最多50条最近保存记录。打开课时可查看自己的文字及旧课时版本练习。",
  },
} satisfies Record<Locale, Record<string, string>>;

type AttemptHistory = {
  id: string;
  courseId: string;
  language: string;
  title: Record<string, string>;
  lessonVersion: number;
  mode: string;
  result: Grade;
  createdAt: string;
  scope?: "course-checkpoint";
};
type WorkSummary = Omit<ProductiveWork, "text" | "checks">;

export function PrivateHistoryPage() {
  const { user } = useApp();
  return <AccountHistory key={user.id} />;
}

function AccountHistory() {
  const { t, locale, revision, go } = useApp();
  const [language, setLanguage] = useState("");
  const [retry, setRetry] = useState(0);
  const attempts = useData<AttemptHistory[]>("/history", revision + retry);
  const work = useData<WorkSummary[]>("/work/history", revision + retry);
  const speaking = useData<SpeakingFeedback[]>(
    "/tutor/speaking/history",
    revision + retry,
  );
  const copy = labels[locale],
    practice = unitCopy(locale);
  const visibleAttempts = attempts.data?.filter(
    (item) => !language || item.language === language,
  );
  const visibleWork = work.data?.filter(
    (item) => !language || item.language === language,
  );
  const visibleSpeaking = speaking.data?.filter(
    (item) => !language || item.language === language,
  );
  return (
    <>
      <PageHeader title={t("history")} />
      <label>
        {copy.language}
        <select
          value={language}
          onChange={(event) => setLanguage(event.target.value)}
        >
          <option value="">{copy.all}</option>
          <option value="en">English</option>
          <option value="zh">中文</option>
        </select>
      </label>
      {(attempts.data?.length === 50 || work.data?.length === 50 || speaking.data?.length === 50) && (
        <Alert>{copy.recent}</Alert>
      )}
      <section aria-labelledby="attempt-history-title">
        <h2 id="attempt-history-title">{copy.attempts}</h2>
        <LoadState {...attempts} />
        {attempts.error && (
          <button onClick={() => setRetry((value) => value + 1)}>
            {copy.retry}
          </button>
        )}
        {visibleAttempts?.length ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>{copy.assessment}</th>
                  <th>{t("score")}</th>
                  <th>{t("serverTime")}</th>
                </tr>
              </thead>
              <tbody>
                {visibleAttempts.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <Badge>{item.language.toUpperCase()}</Badge>
                      <strong>{text(item.title, locale)}</strong>
                      <small>
                        {item.scope === "course-checkpoint"
                          ? checkpointCopy(locale).title
                          : item.mode === "placement"
                            ? t("placement")
                            : item.mode === "exam"
                              ? t("exam")
                              : copy.practiceAttempt}
                      </small>
                      {item.scope === "course-checkpoint" && (
                        <button
                          onClick={() => go(`checkpoint/${item.courseId}`)}
                        >
                          {checkpointCopy(locale).result}
                        </button>
                      )}
                    </td>
                    <td>
                      {item.result.score}%
                      {item.result.integrity && <small className="history-integrity">
                        {locale === "vi" ? "Chuyển tab" : locale === "zh" ? "切换标签页" : "Tab switches"}: {item.result.integrity.tabSwitchCount} / 3
                      </small>}
                      {item.result.outcome === "tab-switch-limit" && <small>{locale === "vi" ? "Dừng do chuyển tab" : locale === "zh" ? "切换标签页超限" : "Tab limit reached"}</small>}
                      {item.result.outcome === "abandoned" && <small>{locale === "vi" ? "Rời bài giữa chừng" : locale === "zh" ? "中途离开" : "Left before finishing"}</small>}
                    </td>
                    <td>{new Date(item.createdAt).toLocaleString(locale)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          !attempts.loading && !attempts.error && <Empty>{copy.empty}</Empty>
        )}
      </section>
      <section aria-labelledby="work-history-title">
        <h2 id="work-history-title">{copy.portfolio}</h2>
        <LoadState {...work} />
        {work.error && (
          <button onClick={() => setRetry((value) => value + 1)}>
            {copy.retry}
          </button>
        )}
        {visibleWork?.length ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>{copy.lesson}</th>
                  <th>{copy.kind}</th>
                  <th>{copy.state}</th>
                  <th>{practice.revision}</th>
                  <th>{t("serverTime")}</th>
                  <th>{copy.open}</th>
                </tr>
              </thead>
              <tbody>
                {visibleWork.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <Badge>{item.language.toUpperCase()}</Badge>
                      <strong>{text(item.title, locale)}</strong>
                    </td>
                    <td>
                      {item.kind === "writing"
                        ? practice.writing
                        : practice.speakingDraft}
                    </td>
                    <td>
                      {item.status === "self-reviewed"
                        ? practice.reviewed
                        : item.status === "submitted"
                          ? practice.submitted
                          : practice.saved}
                      {item.feedback && (
                        <details>
                          <summary>
                            {labels[locale].open} · {practice.revision}{" "}
                            {item.feedback.inputRevision}
                          </summary>
                          <FeedbackDetails
                            feedback={item.feedback}
                            explanation={locale}
                          />
                        </details>
                      )}
                    </td>
                    <td>{item.revision}</td>
                    <td>{new Date(item.updatedAt).toLocaleString(locale)}</td>
                    <td>
                      <button
                        onClick={() =>
                          go(`lesson/${encodeURIComponent(item.lessonId)}`)
                        }
                      >
                        {copy.open}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          !work.loading && !work.error && <Empty>{copy.empty}</Empty>
        )}
      </section>
      <section aria-label={practice.speaking}>
        <h2>{practice.speaking}</h2>
        <LoadState {...speaking} />
        {speaking.error && (
          <button onClick={() => setRetry((value) => value + 1)}>
            {copy.retry}
          </button>
        )}
        {visibleSpeaking?.map((item) => (
            <article className="card" key={item.requestId}>
              <Badge>{item.language.toUpperCase()}</Badge>
              <time dateTime={item.createdAt}>
                {new Date(item.createdAt).toLocaleString(locale)}
              </time>
              <p className="target-text">{item.transcript}</p>
              <details>
                <summary>{practice.criteria}</summary>
                <FeedbackDetails
                  feedback={item.feedback}
                  explanation={locale}
                />
              </details>
              <button onClick={() => go(`lesson/${item.lessonId}`)}>
                {copy.open} · {t("version")} {item.lessonVersion}
              </button>
            </article>
          ))}
        {!speaking.loading && !speaking.error && visibleSpeaking?.length === 0 && (
          <Empty>{copy.empty}</Empty>
        )}
      </section>
    </>
  );
}
