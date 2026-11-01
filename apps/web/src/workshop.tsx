import { useState } from "react";
import type { KeyboardEvent } from "react";
import { useData } from "./api.js";
import { useApp } from "./context.js";
import { PageHeader, Alert, Badge } from "./ui.js";
import type { Lesson } from "../../../packages/contracts/index.js";
import type { StudyPlan } from "../../../packages/contracts/study-plan.js";
import { text } from "./i18n.js";
import { ChineseInput } from "./chinese-input.js";
import { Handwriting } from "./handwriting.js";
import { AudioSample } from "./audio-sample.js";
import { strokeDataUrl } from "../../../packages/contracts/handwriting.js";
import { isWritingPractice } from "../../../packages/contracts/productive-work.js";
import { FreehandPad } from "./freehand-pad.js";
import { writingCopy } from "./writing-copy.js";
import { TrilingualStudio } from "./trilingual-studio.js";

type Preferences = {
  mode: "typing" | "drawing" | "both";
  language: "en" | "zh";
  latin: string;
};
const workshopKey = (user: string, kind: string, target = "") =>
  `polyglot.workshop.${JSON.stringify([user, kind, target])}`;
function workshopPreferences(user: string): Preferences {
  try {
    const stored = JSON.parse(
      localStorage.getItem(workshopKey(user, "preferences")) ?? "null",
    );
    if (
      stored &&
      ["typing", "drawing", "both"].includes(stored.mode) &&
      ["en", "zh"].includes(stored.language) &&
      /^[A-Za-z]$/.test(stored.latin)
    )
      return {
        mode: stored.mode,
        language: stored.language,
        latin: stored.latin,
      };
  } catch {}
  return { mode: "both", language: "zh", latin: "I" };
}
function workshopText(user: string, language: string, target: string) {
  try {
    const value = localStorage.getItem(
      workshopKey(user, `text-${language}`, target),
    );
    return value && value.length <= 2048 ? value : "";
  } catch {
    return "";
  }
}
function workshopDrawing(user: string, letter: string): [number, number][][] {
  try {
    const value: unknown = {
      mode: "drawing",
      drawing: {
        kind: "freehand",
        strokes: JSON.parse(
          localStorage.getItem(workshopKey(user, "latin-drawing", letter)) ??
            "[]",
        ),
      },
    };
    if (isWritingPractice(value) && value.drawing?.kind === "freehand")
      return value.drawing.strokes;
  } catch {}
  return [];
}

function lastCharacter(key: string) {
  try {
    const saved = localStorage.getItem(key);
    if (saved) {
      strokeDataUrl(saved);
      return saved;
    }
  } catch {}
  return "人";
}

export function Workshop() {
  const { user } = useApp();
  return <WorkshopSpace key={user.id} />;
}

function WorkshopSpace() {
  const { t, user, locale } = useApp();
  const characterKey = `polyglot.hanzi-active.${encodeURIComponent(user.id)}`;
  const [preferences, setPreferences] = useState(() =>
    workshopPreferences(user.id),
  );
  const { mode, language, latin } = preferences;
  const [cacheFailed, setCacheFailed] = useState(false);
  const [strokes, setStrokes] = useState(() => workshopDrawing(user.id, latin));
  const [character, setCharacter] = useState(() => lastCharacter(characterKey)),
    [typed, setTyped] = useState(() =>
      workshopText(
        user.id,
        language,
        language === "zh" ? lastCharacter(characterKey) : latin,
      ),
    ),
    [key, setKey] = useState(""),
    [composing, setComposing] = useState(false);
  function cache(key: string, value: string) {
    try {
      localStorage.setItem(key, value);
      setCacheFailed(false);
    } catch {
      setCacheFailed(true);
    }
  }
  function changePreferences(patch: Partial<Preferences>) {
    const next = { ...preferences, ...patch };
    setPreferences(next);
    cache(workshopKey(user.id, "preferences"), JSON.stringify(next));
    if (next.language !== language || next.latin !== latin)
      setTyped(
        workshopText(
          user.id,
          next.language,
          next.language === "zh" ? character : next.latin,
        ),
      );
    if (next.latin !== latin) setStrokes(workshopDrawing(user.id, next.latin));
  }
  function chooseCharacter(next: string) {
    setCharacter(next);
    setTyped(workshopText(user.id, "zh", next));
    try {
      localStorage.setItem(characterKey, next);
    } catch {}
  }
  const plan = useData<StudyPlan>(user ? "/study-plan" : "");
  const eligible = plan.data?.enrollments.find(enrollment =>
    enrollment.language === language &&
    !["placement-required", "course-access-required", "course-unavailable"].includes(enrollment.status) &&
    (enrollment.next?.id || enrollment.review[0]?.id),
  );
  const lessonId = eligible?.next?.id ?? eligible?.review[0]?.id;
  const lesson = useData<Lesson>(lessonId ? `/lessons/${encodeURIComponent(lessonId)}` : "");
  return (
    <>
      <PageHeader title={t("games")} description={t("memory")} />
      <TrilingualStudio locale={locale} />
      <div className="action-row">
        <select
          aria-label={t("typing")}
          value={mode}
          onChange={(e) =>
            changePreferences({ mode: e.target.value as Preferences["mode"] })
          }
        >
          <option value="typing">{t("typing")}</option>
          <option value="drawing">{t("handwriting")}</option>
          <option value="both">{t("both")}</option>
        </select>
        <select
          aria-label={t("language")}
          value={language}
          onChange={(e) =>
            changePreferences({
              language: e.target.value as Preferences["language"],
            })
          }
        >
          <option value="zh">中文</option>
          <option value="en">English</option>
        </select>
      </div>
      {language === "en" && (
        <label>
          {writingCopy(locale).target}
          <select
            value={latin}
            onChange={(event) =>
              changePreferences({ latin: event.target.value })
            }
          >
            {"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz"
              .split("")
              .map((letter) => (
                <option key={letter}>{letter}</option>
              ))}
          </select>
        </label>
      )}
      <div className="workshop-grid" data-mode={mode}>
        <section className="card" hidden={mode === "drawing"}>
          <Badge>{t("typing")}</Badge>
          <h2>{t("typing")}</h2>
          <p className="target-text">{language === "zh" ? character : latin}</p>
          <ChineseInput
            enabled={language === "zh"}
            locale={locale}
            aria-label={t("typing")}
            value={typed}
            maxLength={2048}
            onChange={(e) => {
              setTyped(e.target.value);
              cache(
                workshopKey(
                  user.id,
                  `text-${language}`,
                  language === "zh" ? character : latin,
                ),
                e.target.value,
              );
            }}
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
          <Badge>
            {composing
              ? "IME…"
              : typed.normalize("NFC") ===
                  (language === "zh" ? character : latin)
                ? t("correct")
                : t("incorrect")}
          </Badge>
        </section>
        <section className="card" hidden={mode === "typing"}>
          <Badge>{t("handwriting")}</Badge>
          {language === "zh" ? (
            <Handwriting
              character={character}
              userId={user.id}
              locale={locale}
              onCharacterChange={chooseCharacter}
            />
          ) : (
            <>
              <p className="target-text">{latin}</p>
              <FreehandPad
                strokes={strokes}
                onChange={(value) => {
                  setStrokes(value);
                  cache(
                    workshopKey(user.id, "latin-drawing", latin),
                    JSON.stringify(value),
                  );
                }}
                disabled={false}
                locale={locale}
              />
            </>
          )}
        </section>
      </div>
      {cacheFailed && (
        <p role="alert">{writingCopy(locale).storageUnavailable}</p>
      )}
      {lesson.data && lesson.data.id === lessonId && (
        <>
          <AudioSample lesson={lesson.data} />
          <WordGame
            key={language}
            words={lesson.data.vocabulary.map((v) => ({
              term: v.term,
              meaning: text(v.meaning, locale),
            }))}
          />
        </>
      )}
      <Alert>{lesson.error}</Alert>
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
