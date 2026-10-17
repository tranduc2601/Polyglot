import { useRef, useState, type PointerEvent } from "react";
import type { Locale } from "../../../packages/contracts/index.js";
import { writingCopy } from "./writing-copy.js";

type Point = [number, number];
export function FreehandPad({
  strokes,
  onChange,
  disabled,
  locale,
}: {
  strokes: Point[][];
  onChange: (strokes: Point[][]) => void;
  disabled: boolean;
  locale: Locale;
}) {
  const c = writingCopy(locale),
    active = useRef<{ id: number; points: Point[] } | null>(null);
  const [preview, setPreview] = useState<Point[]>([]),
    [limit, setLimit] = useState(false);
  const point = (event: PointerEvent<SVGSVGElement>): Point => {
    const rect = event.currentTarget.getBoundingClientRect();
    const coordinate = (value: number) =>
      Math.round(Math.max(0, Math.min(1, value)) * 1000) / 1000;
    return [
      coordinate((event.clientX - rect.x) / rect.width),
      coordinate((event.clientY - rect.y) / rect.height),
    ];
  };
  const path = (points: Point[]) =>
    points
      .map(([x, y], index) => `${index ? "L" : "M"}${x * 320},${y * 160}`)
      .join(" ") + (points.length === 1 ? "l0.01,0" : "");
  function move(event: PointerEvent<SVGSVGElement>) {
    const pending = active.current;
    if (!pending || pending.id !== event.pointerId) return;
    const next = point(event),
      previous = pending.points.at(-1)!;
    if (Math.hypot(next[0] - previous[0], next[1] - previous[1]) < 0.004)
      return;
    if (pending.points.length >= 128)
      pending.points = pending.points.filter((_, index) => index % 2 === 0);
    pending.points.push(next);
    setPreview([...pending.points]);
  }
  return (
    <div className="freehand-practice">
      <svg
        data-testid="freehand-pad"
        role="img"
        aria-label={c.pad}
        viewBox="0 0 320 160"
        className="freehand-pad"
        onPointerDown={(event) => {
          if (disabled || event.button !== 0 || active.current) return;
          if (
            strokes.length >= 256 ||
            strokes.reduce((sum, stroke) => sum + stroke.length, 0) >= 1920
          ) {
            setLimit(true);
            return;
          }
          event.currentTarget.setPointerCapture(event.pointerId);
          active.current = { id: event.pointerId, points: [point(event)] };
          setPreview(active.current.points);
        }}
        onPointerMove={move}
        onPointerUp={(event) => {
          if (active.current?.id !== event.pointerId) return;
          move(event);
          const pending = active.current.points;
          active.current = null;
          setPreview([]);
          event.currentTarget.releasePointerCapture(event.pointerId);
          onChange([...strokes, pending]);
        }}
        onPointerCancel={() => {
          active.current = null;
          setPreview([]);
        }}
        onLostPointerCapture={() => {
          active.current = null;
          setPreview([]);
        }}
      >
        {[...strokes, ...(preview.length ? [preview] : [])].map(
          (stroke, index) => (
            <path key={index} d={path(stroke)} />
          ),
        )}
      </svg>
      <div className="action-row">
        <button
          type="button"
          disabled={disabled || !strokes.length}
          onClick={() => {
            onChange(strokes.slice(0, -1));
            setLimit(false);
          }}
        >
          {c.undo}
        </button>
        <button
          type="button"
          disabled={disabled || !strokes.length}
          onClick={() => {
            onChange([]);
            setLimit(false);
          }}
        >
          {c.clear}
        </button>
      </div>
      {limit && <p role="alert">{c.limit}</p>}
    </div>
  );
}
