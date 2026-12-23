import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import type { Locale } from "../../../packages/contracts/index.js";
import type { ClinicMistake } from "../../../packages/contracts/mistake-clinic.js";
import {
  buildRescueDrillBundle,
  computeRescueSummary,
  evaluateDrillStep,
} from "../../../packages/contracts/micro-drill.js";
import { attachNativeDialogLightDismiss } from "./dialog-light-dismiss.js";
import { playDialogueSpeech } from "./dialogue-speech.js";
import { Handwriting } from "./handwriting.js";
import { AppIcon } from "./app-icons.js";

function rescueCopy(locale: Locale) {
  if (locale === "zh") {
    return {
      title: "3 分钟错题急救包",
      close: "关闭",
      listen: "听示范音频",
      inputPlaceholder: "输入正确回答…",
      check: "验证并继续",
      next: "下一题",
      finish: "完成本轮",
      passedMsg: "回答准确！",
      missedMsg: "参考答案：",
      summaryTitle: "急救包练习小结",
      resolvePassed: "一键将已通过错题标为已解决",
      resolving: "正在保存解决状态…",
      disclaimer: "私人快速巩固训练，不计入正式能力等级或排位积分。",
      orType: "或键盘输入对应词汇：",
    };
  }
  if (locale === "en") {
    return {
      title: "3-Minute Error Rescue Pack",
      close: "Close",
      listen: "Play Prompt Audio",
      inputPlaceholder: "Type your answer…",
      check: "Check Answer",
      next: "Next Step",
      finish: "Finish Pack",
      passedMsg: "Spot on!",
      missedMsg: "Reference answer:",
      summaryTitle: "Rescue Session Summary",
      resolvePassed: "Mark passed mistakes resolved",
      resolving: "Updating resolution status…",
      disclaimer: "Private rapid consolidation drill — no certified proficiency or Ranked score awarded.",
      orType: "Or type the word instead:",
    };
  }
  return {
    title: "Gói Giải Cứu 3 Phút",
    close: "Đóng",
    listen: "Nghe câu gợi ý",
    inputPlaceholder: "Nhập câu trả lời chính xác…",
    check: "Kiểm tra nhanh",
    next: "Câu tiếp theo",
    finish: "Xem tổng kết",
    passedMsg: "Chính xác!",
    missedMsg: "Đáp án tham chiếu:",
    summaryTitle: "Tổng kết Gói Giải Cứu",
    resolvePassed: "Đánh dấu đã khắc phục cho các câu đúng",
    resolving: "Đang cập nhật trạng thái…",
    disclaimer: "Bài ôn cấp tốc riêng tư — không tính điểm thi hoặc Ranked.",
    orType: "Hoặc gõ đáp án thay thế:",
  };
}

export interface MicroDrillModalProps {
  open: boolean;
  items: ClinicMistake[];
  locale: Locale;
  userId: string;
  onClose: () => void;
  onResolveMistake: (id: string) => Promise<void>;
}

export function MicroDrillModal({
  open,
  items,
  locale,
  userId,
  onClose,
  onResolveMistake,
}: MicroDrillModalProps) {
  const c = rescueCopy(locale);
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement | null>(null);

  const bundle = useMemo(
    () => buildRescueDrillBundle(items, { maxItems: 5, locale }),
    [items, locale],
  );

  const [stepIdx, setStepIdx] = useState(0);
  const [answer, setAnswer] = useState("");
  const [checkedPassed, setCheckedPassed] = useState<boolean | null>(null);
  const [passedMap, setPassedMap] = useState<Record<string, boolean>>({});
  const [showSummary, setShowSummary] = useState(false);
  const [remainingSeconds, setRemainingSeconds] = useState(180);
  const [resolveBusy, setResolveBusy] = useState(false);
  const [resolveError, setResolveError] = useState("");

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (open) {
      setStepIdx(0);
      setAnswer("");
      setCheckedPassed(null);
      setPassedMap({});
      setShowSummary(false);
      setRemainingSeconds(bundle.estimatedTotalSeconds || 180);
      setResolveError("");
      dlg.setAttribute("closedby", "any");
      if (!dlg.open) dlg.showModal();
    } else if (dlg.open) {
      dlg.close();
    }
  }, [open, bundle.estimatedTotalSeconds]);

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    return attachNativeDialogLightDismiss(dlg);
  }, []);

  useEffect(() => {
    if (!open || showSummary) return;
    const timer = setInterval(() => {
      setRemainingSeconds((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [open, showSummary]);

  const currentStep = bundle.steps[stepIdx];
  const summary = useMemo(
    () => computeRescueSummary(bundle.steps, passedMap),
    [bundle.steps, passedMap],
  );

  const mins = Math.floor(remainingSeconds / 60);
  const secs = remainingSeconds % 60;

  function handleCheckStep(textOverride?: string, strokePassed?: boolean) {
    if (!currentStep) return;
    const result = evaluateDrillStep(currentStep, {
      text: textOverride ?? answer,
      strokePassed,
    });
    setCheckedPassed(result.passed);
    setPassedMap((prev) => ({
      ...prev,
      [currentStep.id]: result.passed,
    }));
  }

  function handleAdvance() {
    setCheckedPassed(null);
    setAnswer("");
    if (stepIdx + 1 >= bundle.steps.length) {
      setShowSummary(true);
    } else {
      setStepIdx((i) => i + 1);
    }
  }

  async function handleResolvePassed() {
    if (!summary.passedMistakeIds.length || resolveBusy) return;
    setResolveBusy(true);
    setResolveError("");
    const failures: string[] = [];
    for (const id of summary.passedMistakeIds) {
      try {
        await onResolveMistake(id);
      } catch (err) {
        failures.push(err instanceof Error ? err.message : id);
      }
    }
    setResolveBusy(false);
    if (failures.length) {
      setResolveError(failures.join("; "));
      return;
    }
    dialogRef.current?.close();
    onClose();
  }

  return (
    <dialog
      ref={dialogRef}
      {...({ closedby: "any" } as Record<string, unknown>)}
      aria-labelledby={titleId}
      data-testid="micro-drill-dialog"
      onClose={(e) => {
        e.currentTarget.returnValue = "";
        onClose();
      }}
      style={{
        width: "min(620px, calc(100vw - 24px))",
        maxHeight: "86vh",
        margin: "auto",
        padding: "20px",
        borderRadius: "18px",
        border: "1px solid var(--border)",
        background: "var(--surface)",
        color: "var(--ink)",
        boxShadow: "0 24px 64px rgba(0, 0, 0, 0.42)",
        overscrollBehavior: "contain",
      }}
    >
      <div style={{ display: "grid", gap: "14px" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "10px" }}>
          <h2 id={titleId} style={{ margin: 0, fontSize: "1.05rem", fontWeight: 700, display: "flex", alignItems: "center", gap: "8px" }}>
            <AppIcon name="flame" tone="crimson" size={18} />
            <span>{c.title}</span>
          </h2>
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <span style={{ fontSize: "0.84rem", fontVariantNumeric: "tabular-nums", color: "var(--muted)" }}>
              {mins}:{secs.toString().padStart(2, "0")}
            </span>
            <button
              type="button"
              onClick={() => {
                dialogRef.current?.close();
                onClose();
              }}
              style={{ minHeight: 36, padding: "4px 12px", borderRadius: "10px" }}
            >
              {c.close}
            </button>
          </div>
        </div>

        {!showSummary && currentStep ? (
          <div style={{ display: "grid", gap: "12px" }}>
            <div style={{ fontSize: "0.8rem", color: "var(--muted)", fontVariantNumeric: "tabular-nums" }}>
              {stepIdx + 1} / {bundle.steps.length} · {currentStep.mode.replace("_", " ")} · {currentStep.language.toUpperCase()}
            </div>

            <div style={{ padding: "12px", borderRadius: "12px", border: "1px solid var(--border)", whiteSpace: "pre-wrap", fontWeight: 600 }}>
              {currentStep.prompt}
            </div>

            {(currentStep.audioSrc || currentStep.speakText) && (
              <div style={{ display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" }}>
                {currentStep.audioSrc ? (
                  <audio controls preload="none" src={currentStep.audioSrc} />
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      playDialogueSpeech(
                        currentStep.speakText || currentStep.expectedAnswer,
                        currentStep.language === "zh" ? "zh-CN" : currentStep.language === "vi" ? "vi-VN" : "en-US",
                      )
                    }
                    style={{ minHeight: 38, display: "inline-flex", alignItems: "center", gap: "6px" }}
                  >
                    <AppIcon name="volume" tone="sapphire" size={15} />
                    <span>{c.listen}</span>
                  </button>
                )}
              </div>
            )}

            {currentStep.mode === "reflex_choice" && currentStep.choices && (
              <div role="group" style={{ display: "grid", gap: "8px" }}>
                {currentStep.choices.map((choice) => (
                  <button
                    key={choice}
                    type="button"
                    aria-pressed={answer === choice}
                    onClick={() => {
                      setAnswer(choice);
                      handleCheckStep(choice);
                    }}
                    style={{
                      textAlign: "left",
                      padding: "10px 12px",
                      borderRadius: "10px",
                      border: "1px solid var(--border)",
                      background: answer === choice ? "rgba(96, 165, 250, 0.2)" : "transparent",
                      color: "var(--ink)",
                    }}
                  >
                    {choice}
                  </button>
                ))}
              </div>
            )}

            {currentStep.mode === "hanzi_stroke" && currentStep.hanziChar && (
              <div style={{ display: "grid", gap: "10px" }}>
                <Handwriting
                  character={currentStep.hanziChar}
                  userId={userId}
                  locale={locale}
                  practiceScope="clinic-micro-drill"
                  onComplete={() => handleCheckStep(undefined, true)}
                />
                <label style={{ fontSize: "0.84rem", display: "grid", gap: "6px" }}>
                  <span>{c.orType}</span>
                  <input
                    type="text"
                    value={answer}
                    placeholder={c.inputPlaceholder}
                    onChange={(e) => {
                      setAnswer(e.currentTarget.value);
                      setCheckedPassed(null);
                    }}
                    style={{ padding: "8px 10px", borderRadius: "10px", border: "1px solid var(--border)" }}
                  />
                </label>
              </div>
            )}

            {(currentStep.mode === "cloze" || currentStep.mode === "audio_recall") && (
              <input
                autoFocus
                type="text"
                value={answer}
                placeholder={c.inputPlaceholder}
                onChange={(e) => {
                  setAnswer(e.currentTarget.value);
                  setCheckedPassed(null);
                }}
                style={{ width: "100%", padding: "10px 12px", borderRadius: "10px", border: "1px solid var(--border)" }}
              />
            )}

            <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
              {checkedPassed === null ? (
                <button
                  type="button"
                  className="primary"
                  disabled={!answer.trim()}
                  onClick={() => handleCheckStep()}
                  style={{ minHeight: 40 }}
                >
                  {c.check}
                </button>
              ) : (
                <button
                  type="button"
                  className="primary"
                  onClick={handleAdvance}
                  style={{ minHeight: 40 }}
                >
                  {stepIdx + 1 >= bundle.steps.length ? c.finish : c.next}
                </button>
              )}
            </div>

            {checkedPassed !== null && (
              <div
                role="status"
                style={{
                  padding: "10px 12px",
                  borderRadius: "10px",
                  border: "1px solid var(--border)",
                  background: checkedPassed ? "rgba(16, 185, 129, 0.14)" : "rgba(244, 63, 94, 0.14)",
                }}
              >
                <div style={{ fontWeight: 700 }}>
                  {checkedPassed ? c.passedMsg : `${c.missedMsg} ${currentStep.expectedAnswer}`}
                </div>
                {currentStep.rationale && (
                  <div style={{ fontSize: "0.82rem", color: "var(--muted)", marginTop: "4px" }}>
                    {currentStep.rationale}
                  </div>
                )}
              </div>
            )}
          </div>
        ) : (
          <div data-testid="micro-drill-summary" style={{ display: "grid", gap: "12px" }}>
            <h3 style={{ margin: 0 }}>{c.summaryTitle}</h3>
            <div style={{ fontSize: "1.1rem", fontWeight: 700 }}>
              {summary.passed} / {summary.total} ({Math.round(summary.accuracy * 100)}%)
            </div>
            {resolveError && (
              <div role="alert" style={{ color: "#F43F5E", fontSize: "0.84rem" }}>
                {resolveError}
              </div>
            )}
            {summary.passedMistakeIds.length > 0 && (
              <button
                type="button"
                className="primary"
                disabled={resolveBusy}
                onClick={() => void handleResolvePassed()}
                style={{ minHeight: 42 }}
              >
                {resolveBusy
                  ? c.resolving
                  : `${c.resolvePassed} (${summary.passedMistakeIds.length})`}
              </button>
            )}
          </div>
        )}

        <div style={{ fontSize: "0.78rem", color: "var(--muted)" }}>{c.disclaimer}</div>
      </div>
    </dialog>
  );
}
