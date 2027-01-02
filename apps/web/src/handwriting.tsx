import React, { useEffect, useId, useRef, useState } from "react";
import HanziWriter, {
  type CharacterJson,
  type RenderTargetInitFunction,
} from "hanzi-writer";
import { hanziWriterColor, toSafeSixDigitHex } from "./handwriting-colors.js";
import { AppIcon } from "./app-icons.js";
export { toSafeSixDigitHex };
import type { Locale } from "../../../packages/contracts/index.js";
import {
  strokeDataUrl,
  medianToPad,
  practiceResult,
  parsePracticeDraft,
  type PracticeDraft,
} from "../../../packages/contracts/handwriting.js";

const SIZE = 320;
const PADDING = 24;
export function writingColors() {
  const isDark =
    typeof document !== "undefined" &&
    (document.documentElement.getAttribute("data-theme") === "dark" ||
      (!document.documentElement.getAttribute("data-theme") &&
        window.matchMedia?.("(prefers-color-scheme: dark)").matches));

  const fallbackStroke = isDark ? "#F8FAFC" : "#0F172A";
  const fallbackOutline = isDark ? "#475569" : "#CBD5E1";
  const fallbackDrawing = isDark ? "#F43F5E" : "#E11D48";
  const fallbackHighlight = isDark ? "#F43F5E" : "#E11D48";
  const fallbackRadical = isDark ? "#38BDF8" : "#0284C7";

  const style =
    typeof document !== "undefined"
      ? getComputedStyle(document.documentElement)
      : null;
  const color = (name: string, fallback: string) =>
    toSafeSixDigitHex(
      style ? style.getPropertyValue(name).trim() || fallback : fallback,
      fallback,
    );

  return {
    strokeColor: color("--glyph-stroke", fallbackStroke),
    outlineColor: color("--glyph-outline", fallbackOutline),
    drawingColor: color("--glyph-drawing", fallbackDrawing),
    highlightColor: color(
      "--glyph-highlight",
      color("--glyph-hint", fallbackHighlight),
    ),
    radicalColor: color("--glyph-radical", fallbackRadical),
  };
}
const suggestions = [
  "人",
  "口",
  "日",
  "一",
  "中",
  "你",
  "好",
  "我",
  "学",
  "语",
  "谢",
  "国",
  "想",
  "爱",
  "餐",
  "赢",
  "龙",
  "水",
];
const labels = {
  en: {
    character: "Chinese character",
    load: "Load character",
    pad: "Write with mouse / touch",
    replay: "Replay strokes",
    practice: "Practice stroke by stroke",
    retry: "Retry",
    hint: "Show next stroke",
    guided: "Show tracing outline",
    loading: "Loading stroke data…",
    unavailable:
      "Stroke data is unavailable for this character. Try another character or retry.",
    invalid: "Enter one Chinese character.",
    ready: "Watch the stroke order, then practice one stroke at a time.",
    drawing: "Follow the numbered start point and draw in the shown direction.",
    mistake:
      "Try this stroke again. Check its start point, shape, order and direction.",
    backwards:
      "This stroke is backwards. Start at the numbered point and follow the demonstrated direction.",
    correct: "Stroke accepted. Continue with the next numbered stroke.",
    complete: "Character complete",
    stroke: "Stroke",
    mistakes: "Retries",
    hints: "Hints",
    accuracy: "Accepted stroke attempts",
    saved: "Latest completed practice",
    source: "Stroke data and licenses",
    stop: "Stop demonstration",
    resume: "Resume practice",
    partial: "Saved practice in this browser",
    storageUnavailable:
      "Browser storage is unavailable. This practice cannot be restored after reload.",
  },
  vi: {
    character: "Chữ Hán",
    load: "Tải chữ",
    pad: "Viết bằng chuột / cảm ứng",
    replay: "Xem viết từng nét",
    practice: "Luyện từng nét",
    retry: "Làm lại",
    hint: "Xem nét tiếp theo",
    guided: "Hiện nét mờ để đồ",
    loading: "Đang tải dữ liệu nét…",
    unavailable:
      "Chưa tải được dữ liệu nét của chữ này. Hãy chọn chữ khác hoặc thử lại.",
    invalid: "Nhập một chữ Hán.",
    ready: "Xem thứ tự nét, rồi luyện từng nét theo mẫu.",
    drawing: "Bắt đầu tại điểm đánh số và viết theo chiều đã hướng dẫn.",
    mistake:
      "Viết lại nét này. Kiểm tra điểm đầu, hình dạng, thứ tự và chiều viết.",
    backwards:
      "Nét đang viết ngược chiều. Bắt đầu tại điểm đánh số và theo chiều mẫu.",
    correct: "Nét đúng. Tiếp tục với nét được đánh số kế tiếp.",
    complete: "Đã viết đủ chữ",
    stroke: "Nét",
    mistakes: "Lượt viết sai",
    hints: "Gợi ý",
    accuracy: "Lượt nét đúng",
    saved: "Lượt luyện hoàn thành gần nhất",
    source: "Nguồn nét chữ và giấy phép",
    stop: "Dừng viết mẫu",
    resume: "Tiếp tục luyện",
    partial: "Lượt luyện đã lưu trong trình duyệt này",
    storageUnavailable:
      "Trình duyệt không lưu được tiến độ. Lượt luyện này sẽ không khôi phục sau khi tải lại.",
  },
  zh: {
    character: "汉字",
    load: "加载汉字",
    pad: "用鼠标／触屏书写",
    replay: "逐笔演示",
    practice: "逐笔练习",
    retry: "重新练习",
    hint: "提示下一笔",
    guided: "显示描摹轮廓",
    loading: "正在加载笔画…",
    unavailable: "暂时无法加载此字的笔画，请换一个字或重试。",
    invalid: "请输入一个汉字。",
    ready: "先观看笔顺，再逐笔练习。",
    drawing: "从标号起点开始，按照演示方向书写。",
    mistake: "请重写这一笔，检查起点、形状、顺序和方向。",
    backwards: "这一笔方向相反，请从标号起点按示范方向书写。",
    correct: "这一笔正确，请继续下一笔。",
    complete: "汉字已完成",
    stroke: "笔画",
    mistakes: "错误次数",
    hints: "提示次数",
    accuracy: "笔画尝试通过率",
    saved: "最近完成的练习",
    source: "笔画来源与许可",
    stop: "停止演示",
    resume: "继续练习",
    partial: "本浏览器保存的练习",
    storageUnavailable: "浏览器无法保存进度，刷新后不能恢复这次练习。",
  },
};
type Feedback =
  "ready" | "drawing" | "mistake" | "backwards" | "correct" | "complete";
type State =
  "loading" | "ready" | "animating" | "practice" | "complete" | "error";
export type PracticeResult = ReturnType<typeof practiceResult>;

const shardCache = new Map<string, Record<string, CharacterJson>>();
async function loadStrokeData(character: string, signal: AbortSignal) {
  const url = strokeDataUrl(character);
  let shard = shardCache.get(url);
  if (!shard) {
    const response = await fetch(url, { signal });
    if (!response.ok) throw new Error("Stroke data unavailable");
    shard = (await response.json()) as Record<string, CharacterJson>;
    if (shardCache.size >= 6)
      shardCache.delete(shardCache.keys().next().value!);
    shardCache.set(url, shard);
  }
  const data = shard[character];
  if (!data?.strokes?.length || data.strokes.length !== data.medians?.length)
    throw new Error("No stroke data for character");
  return data;
}

type PointerTarget = ReturnType<
  RenderTargetInitFunction<SVGSVGElement | SVGGElement>
> & {
  svg: SVGSVGElement | SVGGElement;
  defs: SVGDefsElement;
  createSubRenderTarget(): PointerTarget;
};
function svgTarget(
  node: SVGSVGElement | SVGGElement,
  svg: SVGSVGElement,
  defs: SVGDefsElement,
  signal: AbortSignal,
): PointerTarget {
  let activePointer: number | null = null;
  const getPoint = (event: MouseEvent | PointerEvent) => {
    const point = svg.createSVGPoint();
    point.x = event.clientX;
    point.y = event.clientY;
    const local = point.matrixTransform(svg.getScreenCTM()!.inverse());
    return { x: local.x, y: local.y };
  };
  return {
    node,
    svg: node,
    defs,
    createSubRenderTarget() {
      const group = document.createElementNS("http://www.w3.org/2000/svg", "g");
      node.appendChild(group);
      return svgTarget(group, svg, defs, signal);
    },
    getBoundingClientRect: () => node.getBoundingClientRect(),
    updateDimensions(width, height) {
      node.setAttribute("width", String(width));
      node.setAttribute("height", String(height));
    },
    _getMousePoint: getPoint,
    _getTouchPoint(event) {
      const touch = event.touches[0]!;
      return getPoint({
        clientX: touch.clientX,
        clientY: touch.clientY,
      } as MouseEvent);
    },
    _eventify(event, pointFunction) {
      return {
        getPoint: () => pointFunction(event),
        preventDefault: () => event.preventDefault(),
      };
    },
    addPointerStartListener(callback) {
      node.addEventListener(
        "pointerdown",
        (raw) => {
          const event = raw as PointerEvent;
          if (
            !event.isPrimary ||
            activePointer !== null ||
            (event.pointerType === "mouse" && event.button !== 0)
          )
            return;
          activePointer = event.pointerId;
          if (svg.hasPointerCapture(event.pointerId) || event.isTrusted)
            svg.setPointerCapture(event.pointerId);
          callback({
            getPoint: () => getPoint(event),
            preventDefault: () => event.preventDefault(),
          });
        },
        { signal },
      );
    },
    addPointerMoveListener(callback) {
      node.addEventListener(
        "pointermove",
        (raw) => {
          const event = raw as PointerEvent;
          if (event.pointerId !== activePointer) return;
          callback({
            getPoint: () => getPoint(event),
            preventDefault: () => event.preventDefault(),
          });
        },
        { signal },
      );
    },
    addPointerEndListener(callback) {
      const end = (raw: Event) => {
        const event = raw as PointerEvent;
        if (event.pointerId !== activePointer) return;
        activePointer = null;
        if (svg.hasPointerCapture(event.pointerId))
          svg.releasePointerCapture(event.pointerId);
        callback();
      };
      node.addEventListener("pointerup", end, { signal });
      node.addEventListener("pointercancel", end, { signal });
      node.addEventListener("lostpointercapture", end, { signal });
    },
  };
}

export function Handwriting({
  character,
  userId,
  locale = "vi",
  onCharacterChange,
  onComplete,
  practiceScope,
  autoPracticeToken = 0,
}: {
  character: string;
  userId: string;
  locale?: Locale;
  onCharacterChange?: (character: string) => void;
  onComplete?: (result: PracticeResult) => void;
  practiceScope?: string;
  autoPracticeToken?: number;
}) {
  const copy = labels[locale];
  const charInputId = useId();
  const guidedInputId = useId();
  const [data, setData] = useState<CharacterJson | null>(null);
  const [state, setState] = useState<State>("loading");
  const [feedback, setFeedback] = useState<Feedback>("ready");
  const [activeStroke, setActiveStroke] = useState(0);
  const [correctStrokes, setCorrectStrokes] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [hints, setHints] = useState(0);
  const [guided, setGuided] = useState(true);
  const [candidate, setCandidate] = useState(character);
  const [invalid, setInvalid] = useState(false);
  const [result, setResult] = useState<PracticeResult | null>(null);
  const [revision, setRevision] = useState(0);
  const [draft, setDraft] = useState<PracticeDraft | null>(null);
  const [storageUnavailable, setStorageUnavailable] = useState(false);
  const renderer = useRef<HTMLDivElement>(null);
  const writer = useRef<any>(null);
  const operation = useRef(0);
  const hintsRef = useRef(0);
  const draftRef = useRef<PracticeDraft | null>(null);
  const pendingAutoPracticeRef = useRef(false);
  const lastAutoTokenRef = useRef(autoPracticeToken);
  const storageOwner = practiceScope
    ? `${userId}.task.${encodeURIComponent(practiceScope)}`
    : userId;
  const draftKey = `polyglot.hanzi-draft.${encodeURIComponent(storageOwner)}.${character}`;
  const callbacks = useRef({ onComplete });
  callbacks.current = { onComplete };

  useEffect(() => {
    const token = ++operation.current;
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 10000);
    const target = renderer.current!;
    setData(null);
    setState("loading");
    setCandidate(character);
    setInvalid(false);
    setFeedback("ready");
    setCorrectStrokes(0);
    setActiveStroke(0);
    setMistakes(0);
    setHints(0);
    setGuided(true);
    hintsRef.current = 0;
    draftRef.current = null;
    setDraft(null);
    setStorageUnavailable(false);
    try {
      const saved = JSON.parse(
        localStorage.getItem(`polyglot.hanzi.${storageOwner}.${character}`) ??
          "null",
      ) as PracticeResult | null;
      setResult(
        saved?.rubric === "hanzi-writer-practice-v1" &&
          saved.character === character &&
          Number.isFinite(saved.score)
          ? saved
          : null,
      );
    } catch {
      setResult(null);
    }
    void loadStrokeData(character, controller.signal)
      .then(async (loaded) => {
        if (operation.current !== token || controller.signal.aborted) return;
        const colors = writingColors();
        const native = (HanziWriter as any).create(target, character, {
          width: SIZE,
          height: SIZE,
          padding: PADDING,
          showCharacter: true,
          showOutline: false,
          strokeColor: toSafeSixDigitHex(colors.strokeColor, "#0F172A"),
          outlineColor: toSafeSixDigitHex(colors.outlineColor, "#CBD5E1"),
          highlightColor: toSafeSixDigitHex(colors.highlightColor, "#E11D48"),
          drawingColor: toSafeSixDigitHex(colors.drawingColor, "#E11D48"),
          radicalColor: toSafeSixDigitHex(colors.radicalColor, "#0284C7"),
          strokeAnimationSpeed: 0.8,
          delayBetweenStrokes: 250,
          strokeFadeDuration: 100,
          acceptBackwardsStrokes: false,
          markStrokeCorrectAfterMisses: false,
          charDataLoader: () => loaded,
          rendererOverride: {
            createRenderTarget() {
              const svg = document.createElementNS(
                "http://www.w3.org/2000/svg",
                "svg",
              );
              svg.setAttribute("viewBox", `0 0 ${SIZE} ${SIZE}`);
              svg.setAttribute("data-testid", "hanzi-pad");
              svg.setAttribute("role", "img");
              svg.setAttribute("aria-label", labels[locale].pad);
              svg.style.width = "100%";
              svg.style.height = "100%";
              svg.style.display = "block";
              svg.style.touchAction = "none";
              const defs = document.createElementNS(
                "http://www.w3.org/2000/svg",
                "defs",
              );
              svg.appendChild(defs);
              target.appendChild(svg);
              return svgTarget(svg, svg, defs, controller.signal);
            },
          },
        });
        writer.current = native;
        await native.getCharacterData();
        if (operation.current !== token) return;
        window.clearTimeout(timeout);
        setData(loaded);
        try {
          const partial = parsePracticeDraft(
            localStorage.getItem(draftKey),
            userId,
            character,
            loaded.strokes.length,
          );
          draftRef.current = partial;
          setDraft(partial);
          if (partial) setGuided(partial.guided);
        } catch {
          setStorageUnavailable(true);
        }
        if (pendingAutoPracticeRef.current) {
          pendingAutoPracticeRef.current = false;
          runQuiz(native, loaded, false);
        } else {
          setState("ready");
        }
      })
      .catch(() => {
        if (operation.current === token) {
          window.clearTimeout(timeout);
          setState("error");
        }
      });
    return () => {
      ++operation.current;
      window.clearTimeout(timeout);
      controller.abort();
      writer.current?.cancelQuiz();
      void writer.current?.pauseAnimation();
      writer.current = null;
      target.replaceChildren();
    };
  }, [character, userId, revision, practiceScope]);

  useEffect(() => {
    renderer.current
      ?.querySelector("svg")
      ?.setAttribute("aria-label", copy.pad);
  }, [copy.pad, state]);
  useEffect(() => {
    const observer = new MutationObserver(() => {
      const native = writer.current;
      if (!native) return;
      const colors = writingColors();
      for (const name of Object.keys(colors) as (keyof typeof colors)[])
        void native
          .updateColor(name, colors[name], { duration: 0 })
          .catch(() => {});
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (autoPracticeToken === lastAutoTokenRef.current) return;
    lastAutoTokenRef.current = autoPracticeToken;
    if (writer.current && data && state !== "loading" && state !== "error") {
      pendingAutoPracticeRef.current = false;
      runQuiz(writer.current, data, false);
    } else {
      pendingAutoPracticeRef.current = true;
    }
  }, [autoPracticeToken, data, state]);

  function loadCharacter(next = candidate.trim(), startImmediately = true) {
    try {
      strokeDataUrl(next);
      setInvalid(false);
      if (next === character) {
        if (startImmediately && writer.current && data) {
          pendingAutoPracticeRef.current = false;
          runQuiz(writer.current, data, false);
        }
        return;
      }
      pendingAutoPracticeRef.current = startImmediately;
      onCharacterChange?.(next);
    } catch {
      setInvalid(true);
    }
  }

  async function replay(selected?: number) {
    renderer.current?.parentElement?.scrollIntoView({
      block: "center",
      behavior: "instant",
    });
    const native = writer.current;
    if (!native || !data) return;
    const token = ++operation.current;
    native.cancelQuiz();
    setState("animating");
    setFeedback("ready");
    await native.hideCharacter({ duration: 0 });
    await native.showOutline({ duration: 0 });
    const indexes =
      selected === undefined ? data.strokes.map((_, i) => i) : [selected];
    for (const index of indexes) {
      if (operation.current !== token) return;
      setActiveStroke(index);
      const animation = await native.animateStroke(index);
      if (animation?.canceled || operation.current !== token) return;
      if (selected === undefined && index !== indexes.at(-1))
        await new Promise((resolve) => window.setTimeout(resolve, 250));
    }
    if (operation.current === token) {
      await native.hideOutline({ duration: 0 });
      setState("ready");
    }
  }

  function stop() {
    ++operation.current;
    writer.current?.cancelQuiz();
    void writer.current?.showCharacter({ duration: 0 });
    void writer.current?.hideOutline({ duration: 0 });
    setState("ready");
    setFeedback("ready");
  }

  function storeDraft(value: PracticeDraft | null) {
    draftRef.current = value;
    setDraft(value);
    try {
      if (value) localStorage.setItem(draftKey, JSON.stringify(value));
      else localStorage.removeItem(draftKey);
      setStorageUnavailable(false);
    } catch {
      setStorageUnavailable(true);
    }
  }

  function practice(resume = false) {
    const native = writer.current;
    if (!native || !data) return;
    runQuiz(native, data, resume);
  }

  function runQuiz(native: any, charData: CharacterJson, resume = false) {
    renderer.current?.parentElement?.scrollIntoView({
      block: "center",
      behavior: "instant",
    });
    const token = ++operation.current;
    native.cancelQuiz();
    const saved = resume ? draftRef.current : null;
    const startStroke = saved?.correctStrokes ?? 0;
    const previousMistakes = saved?.mistakes ?? 0;
    const tracing = saved?.guided ?? guided;
    setCorrectStrokes(startStroke);
    setMistakes(previousMistakes);
    setHints(saved?.hints ?? 0);
    hintsRef.current = saved?.hints ?? 0;
    setActiveStroke(startStroke);
    setGuided(tracing);
    storeDraft({
      version: 1,
      dataVersion: "2.0.1",
      userId,
      character,
      expectedStrokes: charData.strokes.length,
      correctStrokes: startStroke,
      mistakes: previousMistakes,
      hints: hintsRef.current,
      guided: tracing,
    });
    setResult(null);
    setState("practice");
    setFeedback("drawing");
    if (tracing) void native.showOutline({ duration: 0 });
    else void native.hideOutline({ duration: 0 });
    void native.quiz({
      acceptBackwardsStrokes: false,
      markStrokeCorrectAfterMisses: false,
      showHintAfterMisses: false,
      leniency: 1,
      quizStartStrokeNum: startStroke,
      onMistake(stroke: any) {
        if (operation.current !== token) return;
        const totalMistakes = previousMistakes + stroke.totalMistakes;
        setMistakes(totalMistakes);
        if (draftRef.current)
          storeDraft({ ...draftRef.current, mistakes: totalMistakes });
        setActiveStroke(stroke.strokeNum);
        setFeedback(stroke.isBackwards ? "backwards" : "mistake");
      },
      onCorrectStroke(stroke: any) {
        if (operation.current !== token) return;
        setCorrectStrokes(stroke.strokeNum + 1);
        setActiveStroke(
          Math.min(stroke.strokeNum + 1, charData.strokes.length - 1),
        );
        const totalMistakes = previousMistakes + stroke.totalMistakes;
        setMistakes(totalMistakes);
        if (draftRef.current && stroke.strokeNum + 1 < charData.strokes.length)
          storeDraft({
            ...draftRef.current,
            correctStrokes: stroke.strokeNum + 1,
            mistakes: totalMistakes,
          });
        setFeedback("correct");
      },
      onComplete(summary: any) {
        if (operation.current !== token) return;
        const completed = practiceResult(
          character,
          charData.strokes.length,
          previousMistakes + summary.totalMistakes,
          hintsRef.current,
        );
        setResult(completed);
        setFeedback("complete");
        setState("complete");
        storeDraft(null);
        try {
          localStorage.setItem(
            `polyglot.hanzi.${storageOwner}.${character}`,
            JSON.stringify(completed),
          );
        } catch {
          setStorageUnavailable(true);
        }
        callbacks.current.onComplete?.(completed);
      },
    });
  }

  const start = data?.medians[activeStroke]?.[0];
  const marker = start ? medianToPad(start) : null;
  const busy = state === "loading" || state === "error";
  return (
    <div
      className="handwriting-engine"
      data-testid="handwriting"
      data-state={state}
      data-character={character}
      data-stroke-count={data?.strokes.length ?? 0}
      data-active-stroke={activeStroke + 1}
      data-correct-strokes={correctStrokes}
      data-mistakes={mistakes}
    >
      {onCharacterChange && (
        <>
          <form
            className="action-row hanzi-picker"
            onSubmit={(event) => {
              event.preventDefault();
              loadCharacter();
            }}
          >
            <label htmlFor={charInputId}>
              {copy.character}
              <input
                id={charInputId}
                name="hanziCharacter"
                aria-label={copy.character}
                placeholder="书"
                value={candidate}
                maxLength={2}
                onChange={(event) => setCandidate(event.target.value)}
              />
            </label>
            <button type="submit">{copy.load}</button>
          </form>
          <div className="hanzi-suggestions" aria-label={copy.character}>
            {suggestions.map((option) => (
              <button
                type="button"
                key={option}
                className={option === character ? "selected" : ""}
                onClick={() => loadCharacter(option)}
              >
                {option}
              </button>
            ))}
          </div>
        </>
      )}
      {invalid && <p role="alert">{copy.invalid}</p>}
      <div
        className="hanzi-canvas"
        style={{
          position: "relative",
          width: "100%",
          maxWidth: 320,
          aspectRatio: "1",
          margin: "16px auto",
          border: "1px solid var(--border)",
          borderRadius: "var(--radius-lg, 12px)",
          background: "var(--surface-soft)",
          boxShadow: "var(--shadow-xs)",
          overflow: "hidden",
        }}
      >
        <div ref={renderer} style={{ position: "absolute", inset: 0 }} />
        <svg
          className="hanzi-guides"
          viewBox={`0 0 ${SIZE} ${SIZE}`}
          aria-hidden="true"
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            pointerEvents: "none",
          }}
        >
          {/* Mễ tự cách (Mi-character grid: vertical, horizontal, diagonals) */}
          <path
            d="M160 0V320M0 160H320M0 0L320 320M320 0L0 320"
            fill="none"
            stroke="var(--glyph-grid, #e2e5da)"
            strokeWidth="0.8"
            strokeDasharray="4 5"
          />
          {/* Inner guide frame */}
          <rect
            x="16"
            y="16"
            width="288"
            height="288"
            fill="none"
            stroke="var(--glyph-guide, #d8dfce)"
            strokeWidth="0.5"
            strokeDasharray="3 3"
          />
          {marker && (state === "animating" || state === "practice") && (
            <g>
              <circle
                data-testid="stroke-start"
                cx={marker.x}
                cy={marker.y}
                r="10"
                fill="var(--surface, #fffdf7)"
                stroke="var(--glyph-hint, #a7502d)"
                strokeWidth="1.5"
              />
              <text
                x={marker.x}
                y={marker.y}
                textAnchor="middle"
                dominantBaseline="central"
                fill="var(--glyph-hint, #a7502d)"
                fontSize="11"
                fontWeight="700"
              >
                {activeStroke + 1}
              </text>
            </g>
          )}
        </svg>
      </div>
      <p className="hanzi-feedback" role="status">
        {state === "loading"
          ? copy.loading
          : state === "error"
            ? copy.unavailable
            : copy[feedback]}
        {data && (
          <>
            {" "}
            · {copy.stroke} {Math.min(activeStroke + 1, data.strokes.length)}/
            {data.strokes.length}
          </>
        )}
      </p>
      <div className="action-row hanzi-controls">
        {state === "error" ? (
          <button onClick={() => setRevision((value) => value + 1)}>
            {copy.retry}
          </button>
        ) : (
          <>
            <button disabled={busy} onClick={() => void replay()}>
              {copy.replay}
            </button>
            <button
              className="primary"
              disabled={busy}
              onClick={() => practice()}
            >
              {state === "practice" || state === "complete"
                ? copy.retry
                : copy.practice}
            </button>
            {draft && state !== "practice" && state !== "complete" && (
              <button disabled={busy} onClick={() => practice(true)}>
                {copy.resume}
              </button>
            )}
            {state === "animating" && (
              <button onClick={stop}>{copy.stop}</button>
            )}
            {state === "practice" && (
              <button
                onClick={() => {
                  hintsRef.current++;
                  setHints(hintsRef.current);
                  if (draftRef.current)
                    storeDraft({
                      ...draftRef.current,
                      hints: hintsRef.current,
                    });
                  void writer.current?.highlightStroke(activeStroke);
                }}
              >
                {copy.hint}
              </button>
            )}
          </>
        )}
      </div>
      <label className="hanzi-guided" htmlFor={guidedInputId}>
        <input
          id={guidedInputId}
          name="hanziGuidedOutline"
          type="checkbox"
          checked={guided}
          onChange={(event) => {
            setGuided(event.target.checked);
            if (draftRef.current)
              storeDraft({ ...draftRef.current, guided: event.target.checked });
            if (state === "practice") {
              if (event.target.checked)
                void writer.current?.showOutline({ duration: 0 });
              else void writer.current?.hideOutline({ duration: 0 });
            }
          }}
        />
        {copy.guided}
      </label>
      {data && (
        <div className="hanzi-stroke-order" aria-label={copy.stroke}>
          {data.strokes.map((_, index) => (
            <button
              disabled={busy || state === "practice"}
              className={index === activeStroke ? "selected" : ""}
              key={index}
              aria-label={`${copy.stroke} ${index + 1}`}
              onClick={() => void replay(index)}
            >
              {index + 1}
            </button>
          ))}
        </div>
      )}
      {(state === "practice" || state === "complete") && (
        <p>
          {correctStrokes}/{data?.strokes.length} · {copy.mistakes}: {mistakes}{" "}
          · {copy.hints}: {hints}
        </p>
      )}
      {draft && state !== "practice" && !storageUnavailable && (
        <p>
          {copy.partial}: {draft.correctStrokes}/{draft.expectedStrokes}
        </p>
      )}
      {storageUnavailable && <p role="status">{copy.storageUnavailable}</p>}
      {result && (
        <p className="hanzi-score" data-testid="practice-score">
          {copy.accuracy}: <strong>{result.score}%</strong> ·{" "}
          {state === "complete" ? copy.complete : copy.saved} · {copy.mistakes}:{" "}
          {result.mistakes}
        </p>
      )}
      <details className="hanzi-attribution">
        <summary className="clean-details-summary">
          <AppIcon name="chevron-right" size={14} className="details-chevron" />
          <span>{copy.source}</span>
        </summary>
        <p>
          Hanzi Writer · David Chanin ·{" "}
          <a
            href="/strokes/HANZI-WRITER-MIT.txt"
            target="_blank"
            rel="noreferrer"
          >
            MIT
          </a>
          . Stroke outlines and medians: hanzi-writer-data 2.0.1 / Make Me a
          Hanzi / Arphic Technology (1999) ·{" "}
          <a href="/strokes/ARPHICPL.TXT" target="_blank" rel="noreferrer">
            Arphic Public License
          </a>
          .{" "}
          <a href="/strokes/ATTRIBUTION.md" target="_blank" rel="noreferrer">
            Attribution
          </a>
          .
        </p>
      </details>
    </div>
  );
}
