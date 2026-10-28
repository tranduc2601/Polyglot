import { useEffect, useState } from "react";
import type { Locale } from "../../../packages/contracts/index.js";
import { getSrsDeck, getClinicMistakes } from "./api.js";

export function SpatialReviewActions({ userId, locale, go, onNavigate }: {
  userId?: string; locale: Locale; go: (route: string) => void; onNavigate?: () => void;
}) {
  const [revision, setRevision] = useState(0);
  const [state, setState] = useState<{ owner?: string; due: number | null; mistakes: number | null }>({ due: null, mistakes: null });
  useEffect(() => {
    const refresh = () => setRevision(value => value + 1);
    window.addEventListener("polyglot:review-change", refresh);
    window.addEventListener("focus", refresh);
    return () => { window.removeEventListener("polyglot:review-change", refresh); window.removeEventListener("focus", refresh); };
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    setState({ owner: userId, due: null, mistakes: null });
    if (userId) {
      const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(8000)]);
      void Promise.allSettled([getSrsDeck(undefined, 1, signal), getClinicMistakes(undefined, 1, signal)]).then(([srs, clinic]) => {
        if (!controller.signal.aborted) setState({ owner: userId,
          due: srs.status === "fulfilled" ? srs.value.dueCount : null,
          mistakes: clinic.status === "fulfilled" ? clinic.value.totalCount : null });
      });
    }
    return () => controller.abort();
  }, [userId, revision]);
  if (!userId) return null;
  const current = state.owner === userId ? state : { due: null, mistakes: null };
  const c = locale === "vi" ? { due: "Thẻ đến hạn ôn", clinic: "Trạm sửa lỗi", retry: "Cập nhật số lượng" }
    : locale === "zh" ? { due: "到期复习卡", clinic: "错题诊所", retry: "刷新数量" }
    : { due: "Due SRS", clinic: "Mistake Clinic", retry: "Refresh counts" };
  return <div className="spatial-review-actions" data-testid="spatial-review-actions" style={{ display: "flex", gap: 10, flexWrap: "wrap", minWidth: 0 }}>
    <button type="button" className="hub-btn" data-testid="spatial-srs-count" onClick={() => { onNavigate?.(); go("srs"); }}>{c.due} <strong>{current.due ?? "—"}</strong></button>
    <button type="button" className="hub-btn" data-testid="spatial-clinic-count" onClick={() => { onNavigate?.(); go("clinic"); }}>{c.clinic} <strong>{current.mistakes ?? "—"}</strong></button>
    {(current.due === null || current.mistakes === null) && <button type="button" onClick={() => setRevision(value => value + 1)}>{c.retry}</button>}
  </div>;
}
