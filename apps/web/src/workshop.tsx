import { useRef, useState, useEffect } from "react";
import type { KeyboardEvent, PointerEvent } from "react";
import {
  templates,
  gradeStrokes,
  type Strokes,
  type Point,
} from "../../../packages/contracts/handwriting.js";
import { api, useData, type DisplayError } from "./api.js";
import { useApp } from "./context.js";
import { PageHeader, Alert, Badge } from "./ui.js";
import type { Lesson } from "../../../packages/contracts/index.js";
import { text } from "./i18n.js";
export function Workshop() {
  const { t, user, locale } = useApp();
  const [mode, setMode] = useState("both"),
    [character, setCharacter] = useState("人"),
    [strokes, setStrokes] = useState<Strokes>([]),
    [loadedKey, setLoadedKey] = useState(""),
    [sample, setSample] = useState(true),
    [score, setScore] = useState<number | null>(null),
    [typed, setTyped] = useState(""),
    [key, setKey] = useState(""),
    [composing, setComposing] = useState(false),
    [error, setError] = useState<DisplayError>(""),
    [language, setLanguage] = useState("zh");
  const drawing = useRef(false);
  const lesson = useData<Lesson>(
    `/lessons/${language === "zh" ? "zh-greetings" : "en-introductions"}`,
  );
  useEffect(() => {
    try {
      setStrokes(
        JSON.parse(
          localStorage.getItem(`polyglot.strokes.${user.id}.${character}`) ??
            "[]",
        ),
      );
    } catch {
      setStrokes([]);
    }
    setScore(null);
    setLoadedKey(`${user.id}.${character}`);
  }, [character, user.id]);
  useEffect(() => {
    if (loadedKey === `${user.id}.${character}`)
      localStorage.setItem(
        `polyglot.strokes.${user.id}.${character}`,
        JSON.stringify(strokes),
      );
  }, [strokes, character, user.id, loadedKey]);
  const point = (e: PointerEvent<SVGSVGElement>): Point => {
    const r = e.currentTarget.getBoundingClientRect();
    return [
      Math.max(0, Math.min(100, ((e.clientX - r.left) / r.width) * 100)),
      Math.max(0, Math.min(100, ((e.clientY - r.top) / r.height) * 100)),
    ];
  };
  function move(e: PointerEvent<SVGSVGElement>) {
    if (!drawing.current) return;
    const p = point(e);
    setStrokes((s) => {
      const last = s.at(-1)!;
      if (last.length >= 300) return s;
      return [...s.slice(0, -1), [...last, p]];
    });
  }
  return (
    <>
      <PageHeader title={t("games")} description={t("memory")} />
      <div className="action-row">
        <select
          aria-label={t("typing")}
          value={mode}
          onChange={(e) => setMode(e.target.value)}
        >
          <option value="typing">{t("typing")}</option>
          <option value="drawing">{t("handwriting")}</option>
          <option value="both">{t("both")}</option>
        </select>
        <select
          aria-label={t("language")}
          value={language}
          onChange={(e) => setLanguage(e.target.value)}
        >
          <option value="zh">中文</option>
          <option value="en">English</option>
        </select>
      </div>
      <div className="workshop-grid">
        {mode !== "drawing" && (
          <section className="card">
            <Badge>TYPING / IME</Badge>
            <h2>{t("typing")}</h2>
            <p className="target-text">
              {language === "zh" ? character : "I am a student"}
            </p>
            <input
              aria-label={t("typing")}
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              onCompositionStart={() => setComposing(true)}
              onCompositionEnd={() => setComposing(false)}
              onKeyDown={(e: KeyboardEvent<HTMLInputElement>) => setKey(e.code)}
              onKeyUp={() => setKey("")}
            />
            <div className="keyboard-overlay">
              {["QWERTYUIOP", "ASDFGHJKL", "ZXCVBNM"].map((row) => (
                <div key={row}>
                  {row.split("").map((k) => (
                    <kbd className={key === `Key${k}` ? "pressed" : ""} key={k}>
                      {k}
                    </kbd>
                  ))}
                </div>
              ))}
            </div>
            <p className="muted">{t("keyboardNotice")}</p>
            <Badge>
              {composing
                ? "IME…"
                : typed === (language === "zh" ? character : "I am a student")
                  ? t("correct")
                  : t("incorrect")}
            </Badge>
          </section>
        )}
        {mode !== "typing" && (
          <section className="card">
            <Badge>HANDWRITING / POINTER</Badge>
            <div className="action-row">
              {Object.keys(templates).map((c) => (
                <button
                  className={c === character ? "selected" : ""}
                  key={c}
                  onClick={() => setCharacter(c)}
                >
                  {c}
                </button>
              ))}
            </div>
            <svg
              className="writing-pad"
              viewBox="0 0 100 100"
              role="img"
              aria-label={t("handwriting")}
              onPointerDown={(e) => {
                if (strokes.length >= 12) return;
                e.preventDefault();
                e.currentTarget.setPointerCapture(e.pointerId);
                drawing.current = true;
                const p = point(e);
                setStrokes((s) => [...s, [p]]);
              }}
              onPointerMove={move}
              onPointerUp={() => {
                drawing.current = false;
              }}
              onPointerCancel={() => {
                drawing.current = false;
              }}
            >
              <path
                className="guideline"
                d="M50 0V100M0 50H100M0 0L100 100M100 0L0 100"
              />
              {sample &&
                templates[character]!.map((s, i) => (
                  <g key={i}>
                    <polyline
                      className="sample-stroke"
                      points={s.map((p) => p.join(",")).join(" ")}
                    />
                    <text x={s[0]![0]} y={s[0]![1] - 3}>
                      {i + 1}
                    </text>
                  </g>
                ))}
              {strokes.map((s, i) => (
                <polyline
                  className="user-stroke"
                  key={i}
                  points={s.map((p) => p.join(",")).join(" ")}
                />
              ))}
            </svg>
            <div className="action-row">
              <button
                onClick={() => {
                  setStrokes([]);
                  setScore(null);
                  localStorage.removeItem(
                    `polyglot.strokes.${user.id}.${character}`,
                  );
                }}
              >
                {t("clear")}
              </button>
              <button onClick={() => setStrokes((s) => s.slice(0, -1))}>
                {t("undo")}
              </button>
              <button onClick={() => setSample((s) => !s)}>
                {t("replay")}
              </button>
              <button
                className="primary"
                onClick={() => setScore(gradeStrokes(character, strokes).score)}
              >
                {t("checkWriting")}
              </button>
            </div>
            {score !== null && <h2>{score}%</h2>}
            <p className="muted">{t("writingNotice")}</p>
          </section>
        )}
      </div>
      {lesson.data && (
        <WordGame
          key={language}
          words={lesson.data.vocabulary.map((v) => ({
            term: v.term,
            meaning: text(v.meaning, locale),
          }))}
        />
      )}
      <Alert>{error}</Alert>
    </>
  );
}
function shuffle<T>(items: T[]) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j]!, result[i]!];
  }
  return result;
}
function WordGame({ words }: { words: { term: string; meaning: string }[] }) {
  const { t } = useApp();
  const [left, setLeft] = useState<string | null>(null),
    [matched, setMatched] = useState<string[]>([]),
    [choices, setChoices] = useState(() => shuffle(words)),
    [feedback, setFeedback] = useState("");
  return (
    <section className="card game-card">
      <h2>{t("game")}</h2>
      <div className="game-columns">
        <div>
          {words.map((w) => (
            <button
              key={w.term}
              className={
                matched.includes(w.term)
                  ? "matched"
                  : left === w.term
                    ? "selected"
                    : ""
              }
              disabled={matched.includes(w.term)}
              onClick={() => setLeft(w.term)}
            >
              {w.term}
            </button>
          ))}
        </div>
        <div>
          {choices.map((w) => (
            <button
              key={w.term}
              disabled={matched.includes(w.term)}
              onClick={() => {
                if (!left) return;
                if (left === w.term) {
                  setMatched((m) => [...m, w.term]);
                  setFeedback(t("correct"));
                } else setFeedback(t("incorrect"));
                setLeft(null);
              }}
            >
              {words.find((word) => word.term === w.term)?.meaning ?? w.meaning}
            </button>
          ))}
        </div>
      </div>
      <p role="status">
        {feedback} · {matched.length}/{words.length}
      </p>
      <button
        onClick={() => {
          setMatched([]);
          setChoices(shuffle(words));
          setLeft(null);
          setFeedback("");
        }}
      >
        {t("newRound")}
      </button>
    </section>
  );
}
