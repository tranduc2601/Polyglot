import { useEffect, useId, useRef, useState } from "react";
import type { ObservationReviewCase } from "../../../packages/contracts/exam-observation-review.js";
import { observationReviewCopy } from "../../../packages/contracts/exam-observation-review.js";
import { api, useData, type DisplayError } from "./api.js";
import { useApp } from "./context.js";
import { Alert, Empty, LoadState, ValidatedForm } from "./ui.js";
import { ExamReviewPanel } from "./exam-review.js";
import { ExamObservationSummary } from "./exam-observation-summary.js";

export function AdminObservationReviews() {
  const { user, locale } = useApp(),
    c = observationReviewCopy(locale);
  const [prefix, setPrefix] = useState<"attempts" | "matches">("attempts");
  const serviceId = useId();
  if (user.role !== "admin") return null;
  return (
    <section className="card admin-exam-reviews">
      <h2>{c.queue}</h2>
      <label htmlFor={serviceId}>{c.queue}</label>
      <select
        id={serviceId}
        value={prefix}
        onChange={(event) =>
          setPrefix(event.target.value as "attempts" | "matches")
        }
      >
        <option value="attempts">{c.course}</option>
        <option value="matches">{c.ranked}</option>
      </select>
      <AdminReviewService key={`${user.id}:${prefix}`} prefix={prefix} />
    </section>
  );
}
function AdminReviewService({ prefix }: { prefix: "attempts" | "matches" }) {
  const { user, locale } = useApp(),
    c = observationReviewCopy(locale);
  const [revision, setRevision] = useState(0);
  const maintenanceRequest = useRef<AbortController | null>(null);
  useEffect(() => () => maintenanceRequest.current?.abort(), []);
  const [resourceId, setResourceId] = useState(""),
    [ownerId, setOwnerId] = useState(""),
    [selected, setSelected] = useState<{
      resourceId: string;
      ownerId: string;
    } | null>(null);
  const [after, setAfter] = useState<{
      resourceId: string;
      ownerId: string;
    } | null>(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState<DisplayError>(""),
    [notice, setNotice] = useState("");
  const path =
    prefix === "attempts"
      ? "/admin/exam-observation-reviews"
      : "/admin/ranked-observation-reviews";
  const queue = useData<Omit<ObservationReviewCase, "summary">[]>(
    path,
    revision,
  );
  if (user.role !== "admin") return null;
  return (
    <>
      <button type="button" onClick={() => setRevision((n) => n + 1)}>
        {c.refresh}
      </button>
      <LoadState {...queue} />
      {!queue.loading &&
        Array.isArray(queue.data) &&
        (queue.data.length ? (
          <ul className="review-queue review-queue-glass">
            {queue.data.map((item) => (
              <li key={`${item.resourceId}:${item.ownerId}`}>
                <button
                  type="button"
                  className="review-queue-card"
                  onClick={() => {
                    setSelected(item);
                    setResourceId(item.resourceId);
                    setOwnerId(item.ownerId);
                  }}
                >
                  <span className={`review-state-pill state-${item.state}`}>{c[item.state]}</span>
                  {" · "}
                  <time dateTime={item.updatedAt} className="review-timestamp">
                    {new Date(item.updatedAt).toLocaleString(locale)}
                  </time>
                  {" · "}
                  <span className="review-resource-id">{item.resourceId}</span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <Empty>{c.empty}</Empty>
        ))}
      <ValidatedForm
        onSubmit={(event) => {
          event.preventDefault();
          setSelected({
            resourceId: resourceId.trim().toLowerCase(),
            ownerId: ownerId.trim().toLowerCase(),
          });
        }}
      >
        <label>
          {c.resource}
          <input
            required
            pattern="[a-fA-F0-9]{8}-[a-fA-F0-9]{4}-[a-fA-F0-9]{4}-[a-fA-F0-9]{4}-[a-fA-F0-9]{12}"
            value={resourceId}
            onChange={(event) => setResourceId(event.target.value)}
          />
        </label>
        <label>
          {c.owner}
          <input
            required
            pattern="[a-fA-F0-9]{8}-[a-fA-F0-9]{4}-[a-fA-F0-9]{4}-[a-fA-F0-9]{4}-[a-fA-F0-9]{12}"
            value={ownerId}
            onChange={(event) => setOwnerId(event.target.value)}
          />
        </label>
        <button>{c.load}</button>
      </ValidatedForm>
      {selected && (
        <div key={`${prefix}:${selected.resourceId}:${selected.ownerId}`}>
          <ExamObservationSummary prefix={prefix} {...selected} />
          <ExamReviewPanel
            prefix={prefix}
            {...selected}
            onChanged={() => setRevision((n) => n + 1)}
          />
        </div>
      )}
      <details>
        <summary>{c.maintenance}</summary>
        <Alert>{error}</Alert>
        {notice && <p role="status">{notice}</p>}
        <button
          type="button"
          disabled={busy}
          onClick={async () => {
            if (maintenanceRequest.current) return;
            const controller = new AbortController();
            maintenanceRequest.current = controller;
            setBusy(true);
            setError("");
            try {
              const page = await api<{
                retired: number;
                examined: number;
                nextCursor: { resourceId: string; ownerId: string } | null;
              }>(
                `${path}/retention`,
                "POST",
                {
                  limit: 20,
                  ...(after ? { after } : {}),
                },
                controller.signal,
              );
              if (controller.signal.aborted) return;
              setAfter(page.nextCursor);
              setNotice(`${c.retired}: ${page.retired} / ${page.examined}`);
            } catch (e) {
              if (!controller.signal.aborted) setError(e as Error);
            } finally {
              if (maintenanceRequest.current === controller)
                maintenanceRequest.current = null;
              if (!controller.signal.aborted) setBusy(false);
            }
          }}
        >
          {c.retire}
        </button>
      </details>
    </>
  );
}
