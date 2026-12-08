import { useEffect, useRef, useState } from "react";
import type { Lesson } from "../../../packages/contracts/index.js";
import {
  speakingSamples,
  type SpeakingCommand,
  type SpeakingFeedback,
} from "../../../packages/contracts/speaking-feedback.js";
import type { LocalRecording } from "./local-recordings.js";
import { useApp } from "./context.js";
import { api, ApiError, type DisplayError } from "./api.js";
import { pcmWav } from "./speech.js";
import { Alert } from "./ui.js";
import { FeedbackDetails } from "./work-feedback.js";
import { text } from "./i18n.js";
import { AudioSample } from "./audio-sample.js";
import { AppIcon } from "./app-icons.js";
import { errorMessage } from "../../../packages/contracts/errors.js";
import { isExamContext } from "./speaking-history-policy.js";
import {
  SagittalVocalTractVisualizer,
  TonePitchContourVisualizer,
} from "./phonetic-visualizers.js";

function detectPhonemeId(text: string, language: string): string | undefined {
  const lower = text.toLowerCase();
  if (language.startsWith("zh")) {
    if (/zh|ch|sh|\br\b|r[aeiou]/.test(lower)) return "zh_ch_sh_r";
    if (/[jqx]/.test(lower)) return "j_q_x";
    if (/[zcs]/.test(lower)) return "z_c_s";
    if (/[gkh]/.test(lower)) return "g_k_h";
    if (/[bpmf]/.test(lower)) return "b_p_m_f";
  } else {
    if (/th/.test(lower)) return "th_dental";
    if (/sh|ch|ge\b|tion/.test(lower)) return "sh_postalveolar";
    if (/\br|r\b|wr|rr/.test(lower)) return "r_rhotic";
    if (/\bl|ll|le\b/.test(lower)) return "l_lateral";
    if (/[fv]/.test(lower)) return "f_v_labiodental";
  }
  return undefined;
}

const copy = {
  en: {
    mode: "Speaking mode",
    remoteConsent:
      "Send this recording to OpenAI for speech recognition. My account will keep the transcript and feedback.",
    consent:
      "Send this recording to the study server for speech recognition. The audio is processed without being saved there; the transcript and feedback are saved to my account.",
    free: "My own response",
    sample: "Read a sample",
    segment: "Sample passage",
    check: "Get speaking feedback",
    retry: "Retry feedback",
    cancel: "Cancel",
    busy: "Listening to your recording…",
    transcript: "Recognized speech",
    verify:
      "Check the transcript against your recording. If words were recognized incorrectly, record a clearer short passage before using the feedback.",
    comparison: "Words recognized in the sample",
    missing: "Not recognized as in the sample",
    extra: "Other recognized words",
    coach: "Listen and practise these sounds",
    notes: "Use transcript as my speaking notes",
    saved: "Saved speaking feedback",
    history: "Earlier recordings",
  },
  vi: {
    mode: "Cách luyện nói",
    remoteConsent:
      "Gửi bản thu này đến OpenAI để nhận dạng giọng nói. Tài khoản của tôi sẽ lưu bản chữ và nhận xét.",
    consent:
      "Gửi bản thu này tới máy chủ học tập để nhận dạng. Âm thanh được xử lý, không lưu tại máy chủ; bản chữ và nhận xét được lưu vào tài khoản của tôi.",
    free: "Nói theo ý của tôi",
    sample: "Đọc theo mẫu",
    segment: "Đoạn mẫu",
    check: "Nhận phản hồi luyện nói",
    retry: "Thử lại phản hồi",
    cancel: "Hủy",
    busy: "Đang nghe bản thu…",
    transcript: "Nội dung nhận dạng",
    verify:
      "Kiểm tra bản chữ với bản thu. Nếu máy nhận sai từ, hãy thu lại một đoạn ngắn, rõ hơn trước khi dùng nhận xét.",
    comparison: "Từ nhận dạng trùng đoạn mẫu",
    missing: "Chưa nhận dạng như đoạn mẫu",
    extra: "Từ khác đã nhận dạng",
    coach: "Nghe và luyện các âm này",
    notes: "Dùng bản chữ làm ghi chú nói",
    saved: "Nhận xét nói đã lưu",
    history: "Bản thu trước",
  },
  zh: {
    mode: "口语练习方式",
    remoteConsent:
      "将此录音发送给OpenAI进行语音识别。我的账户将保存文字和反馈。",
    consent:
      "将本录音发送到学习服务器进行语音识别。服务器只处理音频，不保存音频；文字和反馈会保存到我的账户。",
    free: "自主作答",
    sample: "按范文朗读",
    segment: "范文片段",
    check: "获取口语反馈",
    retry: "重试反馈",
    cancel: "取消",
    busy: "正在听取录音…",
    transcript: "识别文字",
    verify:
      "对照录音检查识别文字。如果词语识别有误，请录制更清楚的短片段后再使用反馈。",
    comparison: "与范文匹配的识别词语",
    missing: "尚未按范文识别出的词语",
    extra: "其他识别词语",
    coach: "听并练习这些发音",
    notes: "将文字用作口语笔记",
    saved: "已保存的口语反馈",
    history: "以前的录音",
  },
};
export function SpeakingPreparation({
  lesson,
  taskId,
  mode,
  sampleIndex,
  disabled,
  onMode,
  onSample,
}: {
  lesson: Lesson;
  taskId: string;
  mode: "free" | "sample";
  sampleIndex: number;
  disabled: boolean;
  onMode: (value: "free" | "sample") => void;
  onSample: (value: number) => void;
}) {
  const { locale } = useApp(),
    c = copy[locale];
  const model =
    lesson.unit?.tasks.find((item) => item.id === taskId)?.model ?? "";
  const samples = speakingSamples(model, lesson.audioLocale.split("-")[0]!);
  return (
    <div className="speaking-preparation">
      {/* 1. Reference Audio player - always positioned at the very top of speaking practice */}
      {model && (
        <div className="reference-audio-card">
          <div className="ref-audio-header">
            <span className="ref-audio-pill">
              <span className="ref-icon">
                <AppIcon name="headphones" tone="cyan" size={16} />
              </span>
              <span>{locale === "vi" ? "Nghe âm thanh mẫu" : locale === "zh" ? "标准示范发音" : "Reference Audio"}</span>
            </span>
          </div>
          <AudioSample
            lesson={{ text: model, audioLocale: lesson.audioLocale }}
          />
        </div>
      )}

      {/* Mode selection */}
      <div className="speaking-mode-controls">
        <label>
          {c.mode}
          <select
            aria-label={c.mode}
            value={mode}
            disabled={disabled}
            onChange={(e) => onMode(e.target.value as "free" | "sample")}
          >
            <option value="free">{c.free}</option>
            <option value="sample">{c.sample}</option>
          </select>
        </label>
        {mode === "sample" && (
          <label>
            {c.segment}
            <select
              value={sampleIndex}
              disabled={disabled}
              onChange={(e) => onSample(Number(e.target.value))}
            >
              {samples.map((sample, index) => (
                <option key={index} value={index}>
                  {index + 1} · {sample.slice(0, 50)}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      {mode === "sample" && (
        <p className="target-text speaking-sample-passage" lang={lesson.audioLocale}>
          {samples[sampleIndex]}
        </p>
      )}

      {/* Interactive Sagittal Vocal Tract Visualizer & Tone Contour Visualizer */}
      <details className="phonetic-visualizer-accordion" open>
        <summary className="phonetic-visualizer-summary">
          <span className="summary-icon">
            <AppIcon name="mic" tone="amber" size={16} />
          </span>
          <span>
            {locale === "vi"
              ? "Sơ đồ khẩu hình động & Biểu đồ thanh điệu chuẩn"
              : locale === "zh"
                ? "动态口型剖面与标准声调语调图"
                : "Interactive Vocal Tract & Tone Pitch Visualizers"}
          </span>
        </summary>
        <div className="phonetic-visualizer-drawer-content">
          <div className="visualizers-bento-grid">
            <SagittalVocalTractVisualizer
            language={lesson.audioLocale}
            locale={locale}
            initialPhonemeId={detectPhonemeId(
              samples[sampleIndex] || model || "",
              lesson.audioLocale,
            )}
          />
          <TonePitchContourVisualizer
            language={lesson.audioLocale}
            locale={locale}
          />
          </div>
        </div>
      </details>
    </div>
  );
}
export function SpeakingResult({
  result,
  lesson,
  taskId,
  onTranscript,
  explanation,
}: {
  result: SpeakingFeedback;
  lesson: Lesson;
  taskId: string;
  explanation?: string;
  onTranscript?: (value: string) => void;
}) {
  const { locale } = useApp(),
    c = copy[locale];
  return (
    <section className="speaking-result" aria-label={c.saved}>
      <h4>{c.transcript}</h4>
      <p className="speaking-segment-time" style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}>
        <AppIcon name="timer" size={13} tone="cyan" />
        {result.segmentStartSeconds ?? 0}–
        {Math.round((result.segmentStartSeconds ?? 0) + result.durationSeconds)}
        s
      </p>
      <p className="target-text speaking-transcript-text" lang={lesson.audioLocale}>
        {result.transcript}
      </p>
      <p className="speaking-verify-note">{c.verify}</p>
      {result.comparison && (
        <div className="speaking-comparison-card">
          <blockquote className="target-text" lang={lesson.audioLocale}>
            {result.sample}
          </blockquote>
          <div className="speaking-comparison-metrics">
            <p>
              <strong>{c.comparison}: </strong>
              <span className="matched-score-badge">
                {result.comparison.matched} / {result.comparison.total}
              </span>
            </p>
            <span className="honest-evaluation-badge" style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
              <AppIcon name="check-circle" tone="emerald" size={14} />
              <span>{locale === "vi" ? "Đánh giá âm học thực tế (không tạo điểm số ảo)" : locale === "zh" ? "真实声学识别（无虚假分数）" : "Authentic Acoustic Evaluation"}</span>
            </span>
          </div>
          {!!result.comparison.missing.length && (
            <p className="comparison-detail missing-words">
              {c.missing}:{" "}
              <strong className="missing-words-list">
                {result.comparison.missing.join(
                  result.language === "zh" ? "" : " ",
                )}
              </strong>
            </p>
          )}
          {!!result.comparison.extra.length && (
            <p className="comparison-detail extra-words">
              {c.extra}:{" "}
              <span className="extra-words-list">
                {result.comparison.extra.join(
                  result.language === "zh" ? "" : " ",
                )}
              </span>
            </p>
          )}
        </div>
      )}
      <FeedbackDetails
        feedback={result.feedback}
        explanation={explanation ?? locale}
      />
      <details className="articulation-coach-card" open>
        <summary className="articulation-coach-summary">
          <span className="coach-icon">
            <AppIcon name="mic" tone="amber" size={16} />
          </span>
          <span>{c.coach}</span>
        </summary>
        {!!lesson.unit?.pronunciation?.length && (
          <div className="coach-items-list">
            {lesson.unit.pronunciation.slice(0, 5).map((item) => (
              <p className="coach-tip-item" key={item.text}>
                <strong className="target-text coach-phoneme">{item.text}</strong>
                {item.pinyin && <span className="coach-pinyin"> · {item.pinyin}</span>}
                {" — "}
                <span className="coach-guide-text">{text(item.guide, explanation ?? locale)}</span>
              </p>
            ))}
          </div>
        )}
        <div className="coach-visualizers-block">
          <div className="visualizers-bento-grid">
            <SagittalVocalTractVisualizer
            language={lesson.audioLocale}
            locale={locale}
            initialPhonemeId={detectPhonemeId(
              (result.comparison?.missing || []).join(" ") || result.transcript || "",
              lesson.audioLocale,
            )}
          />
          <TonePitchContourVisualizer
            language={lesson.audioLocale}
            locale={locale}
          />
          </div>
        </div>
      </details>
      {onTranscript && (
        <button
          type="button"
          className="speaking-notes-btn"
          onClick={() => onTranscript(result.transcript)}
          style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}
        >
          <AppIcon name="pencil" size={14} tone="cyan" />
          <span>{c.notes}</span>
        </button>
      )}
    </section>
  );
}
export function RecordingFeedback({
  clip,
  processor,
  lesson,
  taskId,
  results = [],
  explanation,
  onResult,
  onTranscript,
}: {
  clip: LocalRecording;
  processor?: SpeakingCommand["processor"];
  lesson: Lesson;
  taskId: string;
  results?: SpeakingFeedback[];
  explanation?: string;
  onResult: (result: SpeakingFeedback) => void;
  onTranscript?: (value: string) => void;
}) {
  const { locale } = useApp(),
    c = copy[locale];
  const [consent, setConsent] = useState(false),
    [mode, setMode] = useState<"free" | "sample">(
      clip.practiceMode === "sample" ? "sample" : "free",
    ),
    [sampleIndex, setSampleIndex] = useState(clip.sampleIndex ?? 0),
    [startSeconds, setStartSeconds] = useState(0),
    [busy, setBusy] = useState(false),
    [error, setError] = useState<DisplayError>("");
  const alive = useRef(true),
    controller = useRef<AbortController | null>(null),
    pending = useRef<SpeakingCommand | null>(null),
    working = useRef(false);
  const task = lesson.unit?.tasks.find((item) => item.id === taskId),
    language = lesson.audioLocale.split("-")[0]!;
  const samples = speakingSamples(task?.model ?? "", language);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      controller.current?.abort();
    };
  }, []);
  useEffect(() => {
    setConsent(false);
    pending.current = null;
    controller.current?.abort();
  }, [processor]);
  async function analyze() {
    if (!consent || working.current || !task) return;
    if (isExamContext()) {
      setError(errorMessage("EXAM_NO_HINTS", locale));
      return;
    }
    working.current = true;
    setBusy(true);
    setError("");
    const current = new AbortController();
    controller.current = current;
    try {
      if (!pending.current) {
        const wav = await pcmWav(clip.blob, startSeconds);
        if (!alive.current || current.signal.aborted) return;
        pending.current = {
          requestId: crypto.randomUUID(),
          clipId: clip.id,
          lessonId: lesson.id,
          lessonVersion: lesson.version,
          taskId,
          wav,
          consent: true,
          ...(processor ? { processor } : {}),
          mode,
          sampleIndex,
          segmentStartSeconds: startSeconds,
        };
      }
      const data = await api<SpeakingFeedback>(
        "/tutor/speaking",
        "POST",
        pending.current,
        AbortSignal.any([current.signal, AbortSignal.timeout(25000)]),
      );
      if (!alive.current || current.signal.aborted) return;
      pending.current = null;
      onResult(data);
    } catch (e) {
      if (alive.current && !current.signal.aborted) {
        if (
          e instanceof ApiError &&
          (e.status === 403 || e.code === "EXAM_NO_HINTS")
        ) {
          setError(errorMessage("EXAM_NO_HINTS", locale));
        } else {
          setError(e as Error);
        }
        if (e instanceof ApiError && e.status >= 400 && e.status < 500)
          pending.current = null;
      }
    } finally {
      working.current = false;
      if (alive.current) setBusy(false);
    }
  }
  return (
    <div className="recording-feedback">
      {(!results.length || clip.durationSeconds > 30) && (
        <>
          <label>
            <input
              type="checkbox"
              checked={consent}
              disabled={busy}
              onChange={(e) => setConsent(e.target.checked)}
            />{" "}
            {processor === "openai" ? c.remoteConsent : c.consent}
          </label>
          {clip.durationSeconds > 30 && (
            <label>
              {c.segment}
              <select
                value={startSeconds}
                disabled={busy || !!pending.current}
                onChange={(e) => setStartSeconds(Number(e.target.value))}
              >
                {Array.from(
                  { length: Math.ceil(clip.durationSeconds / 30) },
                  (_, index) => (
                    <option key={index} value={index * 30}>
                      {index * 30}–
                      {Math.min(
                        Math.round(clip.durationSeconds),
                        (index + 1) * 30,
                      )}
                      s
                    </option>
                  ),
                )}
              </select>
            </label>
          )}
          <label>
            <select
              aria-label={c.sample}
              value={mode}
              disabled={busy || !!pending.current}
              onChange={(e) => setMode(e.target.value as "free" | "sample")}
            >
              <option value="free">{c.free}</option>
              <option value="sample">{c.sample}</option>
            </select>
          </label>
          {mode === "sample" && (
            <>
              <label>
                {c.segment}
                <select
                  value={sampleIndex}
                  disabled={busy || !!pending.current}
                  onChange={(e) => setSampleIndex(Number(e.target.value))}
                >
                  {samples.map((sample, index) => (
                    <option key={index} value={index}>
                      {index + 1} · {sample.slice(0, 50)}
                    </option>
                  ))}
                </select>
              </label>
              <p className="target-text" lang={lesson.audioLocale}>
                {samples[sampleIndex]}
              </p>
            </>
          )}
          {isExamContext() && (
            <p role="status" className="exam-no-hints-status">
              {errorMessage("EXAM_NO_HINTS", locale)}
            </p>
          )}
          <div className="action-row">
            <button
              type="button"
              disabled={
                !consent ||
                busy ||
                isExamContext() ||
                results.some(
                  (item) =>
                    (item.segmentStartSeconds ?? 0) === startSeconds &&
                    item.mode === mode &&
                    (mode === "free" ||
                      (item.sampleIndex ?? 0) === sampleIndex),
                )
              }
              onClick={() => void analyze()}
            >
              {error ? c.retry : c.check}
            </button>
            {busy && (
              <button type="button" onClick={() => controller.current?.abort()}>
                {c.cancel}
              </button>
            )}
          </div>
        </>
      )}
      {busy && <p role="status">{c.busy}</p>}
      <Alert>{error}</Alert>
      {results.map((previous) => (
        <SpeakingResult
          key={previous.requestId}
          result={previous}
          lesson={lesson}
          taskId={taskId}
          explanation={explanation}
          onTranscript={onTranscript}
        />
      ))}
    </div>
  );
}
