import { useEffect, useState } from "react";
import type { KeyboardEvent } from "react";
import { useData } from "./api.js";
import { useApp } from "./context.js";
import { PageHeader, Alert, Badge } from "./ui.js";
import type { Lesson } from "../../../packages/contracts/index.js";
import { text } from "./i18n.js";
import { ChineseInput } from "./chinese-input.js";
import { Handwriting } from "./handwriting.js";
import { AudioSample } from "./audio-sample.js";
import { strokeDataUrl } from "../../../packages/contracts/handwriting.js";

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
  const { t, user, locale } = useApp();
  const characterKey = `polyglot.hanzi-active.${encodeURIComponent(user.id)}`;
  const [mode, setMode] = useState("both"),
    [character, setCharacter] = useState(() => lastCharacter(characterKey)),
    [typed, setTyped] = useState(""),
    [key, setKey] = useState(""),
    [composing, setComposing] = useState(false),
    [language, setLanguage] = useState("zh");
  useEffect(() => {
    setCharacter(lastCharacter(characterKey));
    setTyped("");
  }, [characterKey]);
  function chooseCharacter(next: string) {
    setCharacter(next);
    try {
      localStorage.setItem(characterKey, next);
    } catch {}
  }
  const lesson = useData<Lesson>(
    `/lessons/${language === "zh" ? "zh-greetings" : "en-introductions"}`,
  );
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
            <Badge>TYPING</Badge>
            <h2>{t("typing")}</h2>
            <p className="target-text">
              {language === "zh" ? character : "I am a student"}
            </p>
            <ChineseInput
              enabled={language === "zh"}
              locale={locale}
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
            <Badge>{t("handwriting")}</Badge>
            <Handwriting
              character={character}
              userId={user.id}
              locale={locale}
              onCharacterChange={chooseCharacter}
            />
          </section>
        )}
      </div>
      {lesson.data && (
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
