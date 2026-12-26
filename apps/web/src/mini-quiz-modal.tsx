import { useEffect, useState } from "react";
import { CheckCircleIcon as CheckCircle } from "@phosphor-icons/react/dist/icons/CheckCircle";
import { SparkleIcon as Sparkle } from "@phosphor-icons/react/dist/icons/Sparkle";
import { XIcon as X } from "@phosphor-icons/react/dist/icons/X";
import type { LessonSummary, Locale } from "../../../packages/contracts/index.js";
import { buildMiniQuizForLessons } from "../../../packages/contracts/learner-progression.js";
import { AccessibleModal } from "./accessible-modal.js";

export function MiniQuizModal({
  open,
  checkpointIndex,
  lessons,
  locale,
  onPass,
  onClose,
}: {
  open: boolean;
  checkpointIndex: number;
  lessons: readonly LessonSummary[];
  locale: Locale;
  onPass: (checkpointIndex: number) => void;
  onClose: () => void;
}) {
  const questions = buildMiniQuizForLessons(lessons, locale, checkpointIndex);
  const [step, setStep] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [finished, setFinished] = useState(false);

  if (!open || questions.length === 0) return null;

  const current = questions[step];
  const passThreshold = Math.max(1, Math.ceil(questions.length * 0.6));
  const passed = correctCount >= passThreshold;

  const title =
    locale === "vi"
      ? `Kiểm tra nhanh · Chặng #${checkpointIndex}`
      : locale === "zh"
        ? `阶段小测 · 第 ${checkpointIndex} 站`
        : `Quick Mini-Quiz · Checkpoint #${checkpointIndex}`;

  const submitAnswer = (index: number) => {
    if (selected !== null || !current) return;
    setSelected(index);
    if (index === current.correctIndex) {
      setCorrectCount((c) => c + 1);
    }
  };

  const nextQuestion = () => {
    if (step + 1 < questions.length) {
      setStep((s) => s + 1);
      setSelected(null);
    } else {
      const finalScore = correctCount;
      if (finalScore >= passThreshold) {
        onPass(checkpointIndex);
      }
      setFinished(true);
    }
  };

  useEffect(() => {
    if (!open || questions.length === 0) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (finished) {
        if (e.key === "Enter") {
          e.preventDefault();
          onClose();
        }
        return;
      }
      if (selected === null && current) {
        const idx = ["1", "2", "3", "4"].indexOf(e.key);
        if (idx >= 0 && idx < current.options.length) {
          e.preventDefault();
          submitAnswer(idx);
        }
      } else if (e.key === "Enter") {
        e.preventDefault();
        nextQuestion();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, finished, selected, step, current?.options.length]);

  return (
    <AccessibleModal
      open={open}
      label={title}
      onClose={onClose}
      dialogClassName="mini-quiz-dialog"
    >
      <div
        className="card"
        data-testid="mini-quiz-modal"
        style={{
          padding: "20px",
          maxWidth: "520px",
          width: "min(520px, calc(100vw - 32px))",
          display: "grid",
          gap: "14px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px" }}>
          <h2 style={{ margin: 0, display: "inline-flex", alignItems: "center", gap: "8px", fontSize: "18px" }}>
            <Sparkle size={20} weight="duotone" aria-hidden="true" />
            <span>{title}</span>
          </h2>
          <button type="button" onClick={onClose} aria-label="Close">
            <X size={16} weight="bold" />
          </button>
        </div>

        {!finished && current ? (
          <>
            <p style={{ margin: 0, fontSize: "13px", color: "var(--muted)" }}>
              {step + 1} / {questions.length}
            </p>
            <p style={{ margin: 0, fontWeight: 600 }}>{current.prompt}</p>
            <div style={{ display: "grid", gap: "8px" }}>
              {current.options.map((opt, idx) => {
                const isChosen = selected === idx;
                const isRight = idx === current.correctIndex;
                const toneStyle =
                  selected === null
                    ? undefined
                    : isRight
                      ? { borderColor: "var(--accent)", fontWeight: 700 }
                      : isChosen
                        ? { opacity: 0.75 }
                        : undefined;
                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={selected !== null}
                    onClick={() => submitAnswer(idx)}
                    style={{ textAlign: "left", padding: "10px 12px", ...toneStyle }}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
            {selected !== null && (
              <div style={{ display: "grid", gap: "8px" }}>
                <p role="status" style={{ margin: 0, fontSize: "13px" }}>
                  {current.explanation}
                </p>
                <button type="button" className="primary" onClick={nextQuestion}>
                  {step + 1 < questions.length
                    ? locale === "vi"
                      ? "Câu tiếp theo"
                      : locale === "zh"
                        ? "下一题"
                        : "Next question"
                    : locale === "vi"
                      ? "Xem kết quả"
                      : locale === "zh"
                        ? "查看结果"
                        : "Finish mini-quiz"}
                </button>
              </div>
            )}
          </>
        ) : (
          <div style={{ display: "grid", gap: "10px" }}>
            <p style={{ margin: 0, display: "inline-flex", alignItems: "center", gap: "6px", fontWeight: 700 }}>
              <CheckCircle size={18} weight="duotone" aria-hidden="true" />
              <span>
                {passed
                  ? locale === "vi"
                    ? `Đạt ${correctCount}/${questions.length}! (+30 XP ôn tập)`
                    : locale === "zh"
                      ? `通过 ${correctCount}/${questions.length}！（+30 XP）`
                      : `Passed ${correctCount}/${questions.length}! (+30 XP)`
                  : locale === "vi"
                    ? `Đúng ${correctCount}/${questions.length} — Hãy ôn lại và thử lại nhé.`
                    : locale === "zh"
                      ? `答对 ${correctCount}/${questions.length} — 建议复习后再试一次。`
                      : `Scored ${correctCount}/${questions.length} — review and try again.`}
              </span>
            </p>
            <button type="button" className="primary" onClick={onClose}>
              {locale === "vi" ? "Tiếp tục học" : locale === "zh" ? "继续学习" : "Continue"}
            </button>
          </div>
        )}
      </div>
    </AccessibleModal>
  );
}
