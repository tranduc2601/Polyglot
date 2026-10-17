import { useEffect, useRef, useState } from "react";
import type { WorkFeedback } from "../../../packages/contracts/productive-work.js";
import { text } from "./i18n.js";
import { useApp } from "./context.js";
import { api, type DisplayError } from "./api.js";
import { Alert } from "./ui.js";
import { writingCopy } from "./writing-copy.js";

const copy = {
  en: {
    title: "Feedback on this response",
    change: "What to revise",
    next: "Try next",
    observed: "What your response shows",
    compare:
      "Compare your ideas with the model and check each requirement below.",
    focus: "Optional words to practise",
    history: "Earlier feedback",
    retry: "Retry",
    revision: "Response",
  },
  vi: {
    title: "Nhận xét bài nộp",
    change: "Phần cần sửa",
    next: "Luyện tiếp",
    observed: "Điều ghi nhận trong bài",
    compare:
      "Đối chiếu ý của bạn với câu mẫu và kiểm tra từng yêu cầu bên dưới.",
    focus: "Từ có thể luyện thêm",
    history: "Nhận xét trước đây",
    retry: "Thử lại",
    revision: "Bản bài nộp",
  },
  zh: {
    title: "本次作答反馈",
    change: "需要修改",
    next: "接下来练习",
    observed: "已观察到的内容",
    compare: "对照范文中的意思，并逐项检查下面的要求。",
    focus: "可进一步练习的词语",
    history: "以往反馈",
    retry: "重试",
    revision: "作答版本",
  },
};
export function FeedbackDetails({
  feedback,
  explanation,
}: {
  feedback: WorkFeedback;
  explanation: string;
}) {
  const { locale } = useApp(),
    c = copy[locale];
  return (
    <div className="feedback-details">
      {feedback.targetMatch && (
        <p data-testid="writing-target-match">
          <strong>
            {writingCopy(locale).match}: {feedback.targetMatch.percent}%
          </strong>
        </p>
      )}
      {!!feedback.observed.length && <h4>{c.observed}</h4>}
      {feedback.observed.map((item) => (
        <p key={item.code}>{text(item.message, explanation)}</p>
      ))}
      {feedback.issues.length > 0 && (
        <>
          <h4>{c.change}</h4>
          <ul>
            {feedback.issues.map((item, index) => (
              <li key={index}>
                <p>{text(item.message, explanation)}</p>
                <blockquote>
                  {item.evidence}
                  {item.replacement && (
                    <>
                      {" "}
                      → <strong>{item.replacement}</strong>
                    </>
                  )}
                </blockquote>
                <p>
                  <strong>{c.next}: </strong>
                  {text(item.practice, explanation)}
                </p>
              </li>
            ))}
          </ul>
        </>
      )}
      {!feedback.targetMatch && (
        <>
          <p>{c.compare}</p>
          <details>
            <summary>{c.next}</summary>
            <p className="target-text">{feedback.model}</p>
            <ul>
              {feedback.rubric.map((criterion, index) => (
                <li key={index}>{text(criterion, explanation)}</li>
              ))}
            </ul>
          </details>
        </>
      )}
      {!!feedback.focus.length && (
        <details>
          <summary>{c.focus}</summary>
          {feedback.focus.map((item) => (
            <p key={item.text}>
              <strong className="target-text">{item.text}</strong>
              {item.pinyin && <> · {item.pinyin}</>} —{" "}
              {text(item.guide, explanation)}
            </p>
          ))}
        </details>
      )}
    </div>
  );
}
export function ResponseFeedback({
  workId,
  feedback,
  explanation,
}: {
  workId: string;
  feedback: WorkFeedback;
  explanation: string;
}) {
  const { locale } = useApp(),
    c = copy[locale];
  const [history, setHistory] = useState<WorkFeedback[]>([]),
    [busy, setBusy] = useState(false),
    [error, setError] = useState<DisplayError>("");
  const controller = useRef<AbortController | null>(null),
    alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      controller.current?.abort();
    };
  }, []);
  async function load() {
    if (busy) return;
    setBusy(true);
    setError("");
    const current = new AbortController();
    controller.current = current;
    try {
      const records = await api<WorkFeedback[]>(
        `/work/${encodeURIComponent(workId)}/feedback`,
        "GET",
        undefined,
        current.signal,
      );
      if (alive.current) setHistory(records);
    } catch (e) {
      if (alive.current && !current.signal.aborted) setError(e as Error);
    } finally {
      if (alive.current) setBusy(false);
    }
  }
  return (
    <section className="work-feedback" aria-label={c.title} aria-live="polite">
      <h3>{c.title}</h3>
      <FeedbackDetails feedback={feedback} explanation={explanation} />
      <button type="button" disabled={busy} onClick={() => void load()}>
        {error ? c.retry : c.history}
      </button>
      <Alert>{error}</Alert>
      {history
        .filter((item) => item.inputRevision !== feedback.inputRevision)
        .map((item) => (
          <details key={item.inputRevision}>
            <summary>
              {c.revision} {item.inputRevision} ·{" "}
              {new Date(item.createdAt).toLocaleString(locale)}
            </summary>
            <FeedbackDetails feedback={item} explanation={explanation} />
          </details>
        ))}
    </section>
  );
}
