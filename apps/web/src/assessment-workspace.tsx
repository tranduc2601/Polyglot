import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import type { Attempt, Question, Grade, Lesson } from "../../../packages/contracts/index.js";
import {
  api,
  ApiError,
  savePlacementEvidence,
  getPlacementEvidence,
  type DisplayError,
} from "./api.js";
import type { PlacementEvidence } from "../../../packages/contracts/placement.js";
import { FreehandPad } from "./freehand-pad.js";
import { useApp } from "./context.js";
import { text } from "./i18n.js";
import { Alert, ValidatedForm } from "./ui.js";
import { unitCopy } from "./unit-copy.js";
import { assessmentCopy } from "./assessment-copy.js";
import { ChineseInput } from "./chinese-input.js";
import { usePlacementState } from "./placement-state.js";
import { AssessmentPassageView } from "./assessment-passage.js";
import { ExamFullscreenNotice, useExamFullscreen } from "./exam-fullscreen-notice.js";
import { useExamObservation } from "./use-exam-observation.js";
import { examFeedbackCopy } from "./exam-feedback-copy.js";
import { HeadphonesIcon as Headphones } from "@phosphor-icons/react/dist/icons/Headphones";
import { BookOpenIcon as BookOpen } from "@phosphor-icons/react/dist/icons/BookOpen";
import { PencilLineIcon as PencilLine } from "@phosphor-icons/react/dist/icons/PencilLine";
import { MicrophoneIcon as Microphone } from "@phosphor-icons/react/dist/icons/Microphone";
import { CheckCircleIcon as CheckCircle } from "@phosphor-icons/react/dist/icons/CheckCircle";

function encodeWavPcm16(samples: Float32Array, sampleRate = 16000): string {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);
  view.setUint32(0, 0x52494646, false); // "RIFF"
  view.setUint32(4, 36 + samples.length * 2, true);
  view.setUint32(8, 0x57415645, false); // "WAVE"
  view.setUint32(12, 0x666d7420, false); // "fmt "
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // Mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  view.setUint32(36, 0x64617461, false); // "data"
  view.setUint32(40, samples.length * 2, true);
  let offset = 44;
  for (let i = 0; i < samples.length; i++, offset += 2) {
    const s = Math.max(-1, Math.min(1, samples[i]!));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]!);
  }
  return btoa(binary);
}

export type AttemptFormProps = {
  attempt: Attempt;
  targetLanguage?: string;
  draftKey: string;
  onSubmit: (answers: Record<string, string>) => Promise<void>;
  onCancel: () => Promise<void>;
  onFinish?: (unacceptedChanges?: boolean) => Promise<void>;
  renderAssistance?: (question: Question) => ReactNode;
  observationPrefix?: "attempts" | "matches";
  onResult?: (grade: Grade) => void;
  showPhonetics?: boolean;
  onTogglePhonetics?: (show: boolean) => void;
  lesson?: Lesson;
};

export function AssessmentWorkspace({
  attempt,
  targetLanguage,
  draftKey,
  onSubmit,
  onCancel,
  onFinish,
  renderAssistance,
  observationPrefix,
  onResult,
}: AttemptFormProps) {
  const { t, locale } = useApp(),
    c = assessmentCopy(locale),
    unit = unitCopy(locale);
  const [index, setIndex] = useState(0),
    [busy, setBusy] = useState(false),
    [composing, setComposing] = useState(false);
  const [speakingActive, setSpeakingActive] = useState(false);
  const [error, setError] = useState<DisplayError>("");
  const [speakingSkipped, setSpeakingSkipped] = useState(false);
  const [speakingNotice, setSpeakingNotice] = useState("");
  const [speakingEvidence, setSpeakingEvidence] = useState<PlacementEvidence | null>(null);
  const [handwritingEvidence, setHandwritingEvidence] = useState<PlacementEvidence | null>(null);
  const [skipReason, setSkipReason] = useState<"no-microphone" | "declined" | "device-error">("no-microphone");
  const [writingInputMode, setWritingInputMode] = useState<"typing" | "handwriting">("typing");
  const [handwritingStrokes, setHandwritingStrokes] = useState<[number, number][][]>([]);
  const [handwritingNotice, setHandwritingNotice] = useState("");
  const [isRecording, setIsRecording] = useState(false);
  const [recordDuration, setRecordDuration] = useState(0);
  const [recordingConsent, setRecordingConsent] = useState(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordingTimerRef = useRef<number | null>(null);
  const recordingStreamRef = useRef<MediaStream | null>(null);
  const recordingContextRef = useRef<AudioContext | null>(null);
  const recordingDiscardRef = useRef(false);
  const recordingUploadRef = useRef<AbortController | null>(null);
  useEffect(() => () => {
    recordingDiscardRef.current = true;
    recordingUploadRef.current?.abort();
    if (recordingTimerRef.current !== null) clearInterval(recordingTimerRef.current);
    const recorder = mediaRecorderRef.current;
    if (recorder) { recorder.onstop = null; if (recorder.state !== 'inactive') recorder.stop(); }
    recordingStreamRef.current?.getTracks().forEach(track => track.stop());
    void recordingContextRef.current?.close().catch(() => {});
  }, [attempt.id]);

  useEffect(() => {
    if (!attempt.id) return;
    const controller = new AbortController();
    getPlacementEvidence(attempt.id, controller.signal)
      .then((ev) => {
        if (controller.signal.aborted) return;
        if (ev.speaking) {
          setSpeakingEvidence(ev.speaking);
          if (ev.speaking.status === "skipped") {
            setSpeakingSkipped(true);
            setSpeakingNotice(
              locale === "vi"
                ? `Đã ghi nhận bỏ qua phần Nói (${ev.speaking.reason ?? "không có micro"}).`
                : "Speaking section skipped.",
            );
          } else if (ev.speaking.recording) {
            setSpeakingNotice(
              locale === "vi"
                ? `Đã lưu bản thu âm (${ev.speaking.recording.durationSeconds}s).`
                : `Recording saved (${ev.speaking.recording.durationSeconds}s).`,
            );
          }
        }
        if (ev.handwriting) {
          setHandwritingEvidence(ev.handwriting);
          setHandwritingNotice(
            locale === "vi"
              ? `Đã lưu ${ev.handwriting.handwriting?.strokeCount ?? "các"} nét viết tay.`
              : "Handwriting strokes recorded.",
          );
        }
      })
      .catch(() => {});
    return () => controller.abort();
  }, [attempt.id, locale]);

  const fullscreen = useExamFullscreen();
  const state = usePlacementState(attempt, draftKey, busy);
  const observation = useExamObservation({
    resourceId: attempt.id,
    questionIds: attempt.questions.map((q) => q.id),
    questionId: speakingActive ? undefined : attempt.questions[index]?.id,
    enabled: attempt.mode !== "practice",
    prefix: observationPrefix,
    initialIntegrity: attempt.integrity,
    onResult,
  });

  const alive = useRef(true),
    finished = useRef(false);
  const finishRef = useRef(onFinish);
  finishRef.current = onFinish;

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  async function finish() {
    if (finished.current || !finishRef.current) return;
    finished.current = true;
    setBusy(true);
    setError("");
    try {
      await state.settle();
      await observation.finish(attempt.mode === "placement" && state.left !== 0);
      await finishRef.current(state.hasUnaccepted());
      state.clearDraft();
    } catch (error) {
      observation.resume();
      if (alive.current) {
        setError(error as Error);
        finished.current = false;
      }
    } finally {
      if (alive.current) setBusy(false);
    }
  }

  useEffect(() => {
    if (state.left === 0 && !busy && !error) void finish();
  }, [state.left, busy, error]);

  const q = attempt.questions[index]!;
  const passage = attempt.passages?.find((p) => p.id === q.passageId);
  const disabled =
    busy ||
    state.left === null ||
    state.left === 0 ||
    state.conflict ||
    (attempt.mode !== "practice" && !fullscreen) ||
    (attempt.mode === "placement" && !observation.ready);

  const answered = Object.values(state.answers).filter((value) =>
    value.trim(),
  ).length;

  // --- 4-Skill Placement Section Logic ---
  const placementSections = attempt.placement?.sections;
  const isPlacement = attempt.mode === "placement" || !!attempt.placement;

  let currentSkillIdx = 1; // default to reading
  if (placementSections && placementSections.length === 4) {
    const sIdx = placementSections.findIndex((s) => s.questionIds.includes(q.id));
    if (sIdx >= 0) currentSkillIdx = sIdx;
  } else if (q.skill === "listening") {
    currentSkillIdx = 0;
  } else if (q.skill === "reading") {
    currentSkillIdx = 1;
  } else if (q.skill === "typing" || q.skill === "handwriting") {
    currentSkillIdx = 2;
  } else if (q.skill === "speaking") {
    currentSkillIdx = 3;
  }
  if (speakingActive) currentSkillIdx = 3;

  const isWritingQuestion = (item: Question) => {
    const sectionSkill = placementSections?.find((s) => s.questionIds.includes(item.id))?.skill;
    return sectionSkill === "writing" || item.skill === "typing" || item.skill === "handwriting";
  };

  const skillsConfig = [
    {
      id: "listening",
      label: { vi: "1. Nghe hiểu", en: "1. Listening", zh: "1. 听力理解" },
      icon: <Headphones size={15} weight="bold" color="#38BDF8" />,
      firstIndex: attempt.questions.findIndex((item) =>
        placementSections
          ? placementSections[0].questionIds.includes(item.id)
          : item.skill === "listening",
      ),
      totalQuestions: attempt.questions.filter((item) =>
        placementSections
          ? placementSections[0].questionIds.includes(item.id)
          : item.skill === "listening",
      ).length,
      answeredCount: attempt.questions.filter(
        (item) =>
          (placementSections
            ? placementSections[0].questionIds.includes(item.id)
            : item.skill === "listening") && state.answers[item.id]?.trim(),
      ).length,
    },
    {
      id: "reading",
      label: { vi: "2. Đọc hiểu", en: "2. Reading", zh: "2. 阅读理解" },
      icon: <BookOpen size={15} weight="bold" color="#10B981" />,
      firstIndex: attempt.questions.findIndex((item) =>
        placementSections
          ? placementSections[1].questionIds.includes(item.id)
          : item.skill === "reading" || !item.skill,
      ),
      totalQuestions: attempt.questions.filter((item) =>
        placementSections
          ? placementSections[1].questionIds.includes(item.id)
          : item.skill === "reading" || !item.skill,
      ).length,
      answeredCount: attempt.questions.filter(
        (item) =>
          (placementSections
            ? placementSections[1].questionIds.includes(item.id)
            : item.skill === "reading" || !item.skill) &&
          state.answers[item.id]?.trim(),
      ).length,
    },
    {
      id: "writing",
      label: { vi: "3. Viết & Cấu trúc", en: "3. Writing", zh: "3. 书写与结构" },
      icon: <PencilLine size={15} weight="bold" color="#F43F5E" />,
      firstIndex: attempt.questions.findIndex((item) =>
        placementSections
          ? placementSections[2].questionIds.includes(item.id) || isWritingQuestion(item)
          : isWritingQuestion(item),
      ),
      totalQuestions: attempt.questions.filter((item) =>
        placementSections
          ? placementSections[2].questionIds.includes(item.id) || isWritingQuestion(item)
          : isWritingQuestion(item),
      ).length,
      answeredCount: attempt.questions.filter(
        (item) =>
          (placementSections
            ? placementSections[2].questionIds.includes(item.id) || isWritingQuestion(item)
            : isWritingQuestion(item)) && state.answers[item.id]?.trim(),
      ).length,
    },
    {
      id: "speaking",
      label: { vi: "4. Phản xạ Nói", en: "4. Speaking", zh: "4. 口语反应" },
      icon: <Microphone size={15} weight="bold" color="#60A5FA" />,
      firstIndex: attempt.questions.findIndex((item) =>
        placementSections
          ? placementSections[3].questionIds.includes(item.id)
          : item.skill === "speaking",
      ),
      totalQuestions: attempt.questions.filter((item) =>
        placementSections
          ? placementSections[3].questionIds.includes(item.id)
          : item.skill === "speaking",
      ).length,
      answeredCount: attempt.questions.filter(
        (item) =>
          (placementSections
            ? placementSections[3].questionIds.includes(item.id)
            : item.skill === "speaking") && state.answers[item.id]?.trim(),
      ).length,
    },
  ];

  const currentSectionSkill =
    placementSections?.[currentSkillIdx]?.skill ??
    (skillsConfig[currentSkillIdx]?.id as "listening" | "reading" | "writing" | "speaking" | undefined);
  const isCurrentWriting = currentSectionSkill === "writing" || q.skill === "typing" || q.skill === "handwriting";

  const speakingSection = placementSections?.[3];

  async function handleSkipSpeaking(selectedReason = skipReason) {
    recordingDiscardRef.current = true;
    recordingUploadRef.current?.abort();
    stopRecording();
    setBusy(true);
    setError("");
    try {
      const res = await savePlacementEvidence(attempt.id, "speaking", {
        requestId: crypto.randomUUID(),
        action: "skip",
        reason: selectedReason,
      });
      setSpeakingEvidence(res);
      setSpeakingSkipped(true);
      setSpeakingNotice(
        locale === "vi"
          ? `Đã ghi nhận bỏ qua phần Nói (${
              selectedReason === "no-microphone"
                ? "Chưa có Micro"
                : selectedReason === "declined"
                  ? "Từ chối thu âm"
                  : "Lỗi thiết bị"
            }). Điểm số các kỹ năng khác vẫn được đánh giá đầy đủ, không ảnh hưởng đến xếp lớp.`
          : locale === "zh"
            ? `已记录跳过口语部分（${selectedReason}）。其余技能仍将获得完整评测。`
            : `Speaking section skipped (${selectedReason}). Other skills will be fully evaluated.`,
      );
    } catch (e) {
      setError(e as Error);
    } finally {
      setBusy(false);
    }
  }

  async function submitRecordedAudio(wavBase64: string) {
    if (!alive.current || recordingDiscardRef.current) return;
    const controller = new AbortController();
    recordingUploadRef.current?.abort();
    recordingUploadRef.current = controller;
    setBusy(true);
    setError("");
    try {
      const res = await savePlacementEvidence(attempt.id, "speaking", {
        requestId: crypto.randomUUID(),
        action: "record",
        consent: true,
        wav: wavBase64,
      }, controller.signal);
      if (!alive.current || controller.signal.aborted) return;
      setSpeakingEvidence(res);
      setSpeakingSkipped(false);
      setSpeakingNotice(
        !res.recording
          ? (locale === "zh"
              ? "该录音尚未评估，请检查口语部分。"
              : locale === "vi"
                ? "Bản thu này chưa được chấm. Hãy xem lại phần Nói."
                : "This recording was not assessed. Review the Speaking section.")
          : (locale === "vi"
              ? `Đã nhận bản thu (${res.recording.durationSeconds}s) để đối chiếu; không lưu tệp âm thanh.`
              : locale === "zh"
                ? `口语录音已成功保存 (${res.recording?.durationSeconds ?? 1}秒)。`
                : `Speaking recording saved successfully (${res.recording?.durationSeconds ?? 1}s).`),
      );
    } catch (e) {
      if (alive.current && !controller.signal.aborted) setError(e as Error);
    } finally {
      if (alive.current) setBusy(false);
    }
  }

  async function startRecording() {
    setError("");
    if (!recordingConsent) {
      setError(
        locale === "vi"
          ? "Vui lòng tích đồng ý cho phép xử lý âm thanh trước khi thu âm."
          : "Please consent to audio processing before recording.",
      );
      return;
    }
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      recordingUnavailable();
      return;
    }
    recordingDiscardRef.current = false;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!alive.current || recordingDiscardRef.current) { stream.getTracks().forEach(track => track.stop()); return; }
      recordingStreamRef.current = stream;
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      const audioCtx = new AudioCtx({ sampleRate: 16000 });
      recordingContextRef.current = audioCtx;
      const recorder = new MediaRecorder(stream);
      audioChunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };
      recorder.onstop = async () => {
        stream.getTracks().forEach((track) => track.stop());
        if (recordingTimerRef.current !== null) clearInterval(recordingTimerRef.current);
        setIsRecording(false);
        if (recordingDiscardRef.current || !alive.current) { await audioCtx.close().catch(() => {}); return; }
        const blob = new Blob(audioChunksRef.current, {
          type: recorder.mimeType || "audio/webm",
        });
        const arrayBuffer = await blob.arrayBuffer();
        try {
          let decoded = await audioCtx.decodeAudioData(arrayBuffer);
          if (decoded.sampleRate !== 16000) {
            const offline = new OfflineAudioContext(1, Math.ceil(decoded.duration * 16000), 16000);
            const source = offline.createBufferSource(); source.buffer = decoded; source.connect(offline.destination); source.start();
            decoded = await offline.startRendering();
          }
          const pcm16Base64 = encodeWavPcm16(decoded.getChannelData(0).subarray(0, 30 * 16000), 16000);
          await submitRecordedAudio(pcm16Base64);
        } catch {
          if (alive.current) recordingUnavailable();
        } finally { await audioCtx.close().catch(() => {}); recordingContextRef.current = null; }
      };
      recorder.start(100);
      mediaRecorderRef.current = recorder;
      recorder.onerror = () => { recordingDiscardRef.current = true; stopRecording(); recordingUnavailable(); };
      setIsRecording(true);
      setRecordDuration(0);
      const began = performance.now();
      recordingTimerRef.current = window.setInterval(() => {
        const seconds = Math.min(30, Math.floor((performance.now() - began) / 1000));
        setRecordDuration(seconds);
        if (seconds >= 30) stopRecording();
      }, 1000);
    } catch {
      recordingStreamRef.current?.getTracks().forEach(track => track.stop());
      void recordingContextRef.current?.close().catch(() => {});
      if (alive.current) recordingUnavailable();
    }
  }

  function recordingUnavailable() {
    setIsRecording(false);
    setSkipReason('device-error');
    setSpeakingNotice(locale === 'vi' ? 'Chưa thu được âm thanh. Bạn có thể thử lại hoặc tạm bỏ qua phần Nói; chưa có điểm Nói.' : locale === 'zh' ? '未能录音。请重试或跳过口语；目前没有口语分数。' : 'No audio was recorded. Retry or skip Speaking; no speaking score is available.');
  }

  function stopRecording() {
    if (recordingTimerRef.current) {
      clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }
    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state !== "inactive"
    ) {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
  }

  async function handleSaveHandwriting() {
    if (handwritingStrokes.length === 0) return;
    setBusy(true);
    setError("");
    try {
      const res = await savePlacementEvidence(attempt.id, "handwriting", {
        requestId: crypto.randomUUID(),
        action: "strokes",
        strokes: handwritingStrokes,
      });
      setHandwritingEvidence(res);
      setHandwritingNotice(
        locale === "vi"
          ? `Đã lưu ${res.handwriting?.strokeCount ?? handwritingStrokes.length} nét viết tay thành công!`
          : locale === "zh"
            ? `已成功保存 ${res.handwriting?.strokeCount ?? handwritingStrokes.length} 个汉字笔画！`
            : `Saved ${res.handwriting?.strokeCount ?? handwritingStrokes.length} handwriting strokes successfully!`,
      );
    } catch (e) {
      setError(e as Error);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="assessment-workspace" style={{width:'100%',minWidth:0,boxSizing:'border-box'}}>
      <ExamFullscreenNotice
        required={attempt.mode !== "practice"}
        locale={locale}
      />
      {attempt.mode === "practice" && renderAssistance?.(q)}

      <div className="assessment-header">
        {attempt.mode === "placement" && (
          <div className="exam-integrity-status" role="status">
            <span>
              {examFeedbackCopy(locale).switches}:{" "}
              <strong>
                {observation.integrity?.tabSwitchCount ??
                  attempt.integrity?.tabSwitchCount ??
                  0}{" "}
                / 3
              </strong>
            </span>
            <small>{examFeedbackCopy(locale).policy}</small>
            {!observation.ready && <span>{examFeedbackCopy(locale).monitor}</span>}
          </div>
        )}

        {/* 1. 4-Skill Assessment Stepper Bar */}
        {isPlacement && (
          <nav
            className="four-skills-stepper-bar"
            aria-label="4-Skill Placement Stepper"
            role="tablist"
          >
            {skillsConfig.map((s, sIdx) => {
              const isActive = currentSkillIdx === sIdx;
              const isCompleted =
                s.totalQuestions > 0 && s.answeredCount >= s.totalQuestions;
              return (
                <button
                  type="button"
                  key={s.id}
                  role="tab"
                  aria-selected={isActive}
                  aria-current={isActive ? "step" : undefined}
                  tabIndex={isActive ? 0 : -1}
                  className={`skill-step-pill ${isActive ? "active" : ""} ${
                    isCompleted ? "completed" : ""
                  }`}
                  onClick={() => {
                    setSpeakingActive(s.id === "speaking");
                    if (s.firstIndex >= 0) setIndex(s.firstIndex);
                  }}
                >
                  <span className="skill-step-icon">{s.icon}</span>
                  <span className="skill-step-label">
                    {s.label[locale] || s.label.vi}
                  </span>
                  {s.totalQuestions > 0 && (
                    <span className="skill-step-progress">
                      {s.answeredCount}/{s.totalQuestions}
                    </span>
                  )}
                  {isCompleted && (
                    <CheckCircle
                      size={13}
                      weight="fill"
                      color="#10B981"
                      className="skill-check"
                    />
                  )}
                </button>
              );
            })}
          </nav>
        )}

        <div className="assessment-toolbar" style={{flexWrap:'wrap'}}>
          <span>
            {c.answered}{" "}
            <strong>
              {answered} / {attempt.questions.length}
            </strong>
          </span>
          <div
            className={
              state.left !== null && state.left < 120
                ? "assessment-timer urgent"
                : "assessment-timer"
            }
            role="timer"
            style={{flexWrap:'wrap',minWidth:0}}
            aria-label={c.time}
          >
            <span>{c.time}</span>
            <strong>
              {state.left === null
                ? "—"
                : `${Math.floor(state.left / 60)}:${String(state.left % 60).padStart(2, "0")}`}
            </strong>
          </div>
        </div>

        <nav className="question-navigation" aria-label={c.navigation} style={{width:'100%',minWidth:0,boxSizing:'border-box'}}>
          {attempt.questions.map((q, i) => (
            <button
              type="button"
              key={q.id}
              aria-label={`${c.question} ${i + 1}`}
              aria-current={i === index ? "step" : undefined}
              disabled={composing}
              className={state.answers[q.id]?.trim() ? "answered" : ""}
              onClick={() => { setSpeakingActive(false); setIndex(i); }}
            >
              {i + 1}
            </button>
          ))}
        </nav>
      </div>

      <Alert>{state.clockError}</Alert>
      <Alert>{observation.error}</Alert>
      {observation.error && (
        <button
          type="button"
          onClick={() => void observation.retry()?.catch(() => {})}
        >
          {t("retry")}
        </button>
      )}
      {state.clockError && (
        <button type="button" onClick={state.retry}>
          {t("retry")}
        </button>
      )}

      <div className="assessment-columns">
        <AssessmentPassageView
          passage={currentSkillIdx === 3 ? undefined : passage}
          readingLabel={unit.assessmentReading}
          listeningLabel={unit.assessmentListening}
        />
        <ValidatedForm
          className="card attempt-card"
          onSubmit={async (event) => {
            event.preventDefault();
            if (disabled || composing) return;
            setBusy(true);
            setError("");
            try {
              await observation.finish(attempt.mode === "placement");
              await onSubmit(state.answers);
              state.clearDraft(true);
            } catch (error) {
              observation.resume();
              if (!alive.current) return;
              if (
                error instanceof ApiError &&
                error.code === "ATTEMPT_EXPIRED"
              ) {
                setBusy(false);
                void finish();
                return;
              }
              setError(error as Error);
            } finally {
              if (alive.current) setBusy(false);
            }
          }}
        >
          <span className="question-position">
            {currentSkillIdx === 3 ? skillsConfig[3]!.label[locale] : `${c.question} ${index + 1} / ${attempt.questions.length}`}
          </span>
          <fieldset disabled={disabled} style={{minWidth:0}}>
            <legend style={{maxWidth:'100%',overflowWrap:'anywhere'}}>{currentSkillIdx === 3 && speakingSection ? text(speakingSection.prompt, locale) : q.prompt}</legend>
            {currentSkillIdx === 3 ? null : q.type === "choice" ? (
              <div className="answer-options">
                {q.options?.map((option, i) => (
                  <button
                    type="button"
                    className={
                      state.answers[q.id] === option
                        ? "answer selected"
                        : "answer"
                    }
                    aria-label={option}
                    aria-pressed={state.answers[q.id] === option}
                    key={option}
                    onClick={() =>
                      state.setAnswers((answers) => ({
                        ...answers,
                        [q.id]: option,
                      }))
                    }
                  >
                    <span className="choice-letter" aria-hidden="true">
                      {String.fromCharCode(65 + i)}
                    </span>
                    <span>{option}</span>
                  </button>
                ))}
              </div>
            ) : (
              <ChineseInput
                key={q.id}
                enabled={(targetLanguage ?? attempt.language) === "zh"}
                showHelp={false}
                locale={locale}
                aria-label={q.prompt}
                value={state.answers[q.id] ?? ""}
                autoComplete="off"
                onCompositionStart={() => setComposing(true)}
                onCompositionEnd={(event) => {
                  setComposing(false);
                  const value = event.currentTarget.value;
                  state.setAnswers((answers) => ({
                    ...answers,
                    [q.id]: value,
                  }));
                }}
                onChange={(event) => {
                  const value = event.target.value;
                  state.setAnswers((answers) => ({
                    ...answers,
                    [q.id]: value,
                  }));
                }}
              />
            )}

            {/* Writing Section: Input mode switch (Typing vs Handwriting) */}
            {currentSkillIdx !== 3 && isCurrentWriting && (
              <div className="writing-mode-switcher-container">
                <div className="segmented-input-mode-tabs">
                  <button
                    type="button"
                    className={`mode-tab-btn ${writingInputMode === "typing" ? "active" : ""}`}
                    onClick={() => setWritingInputMode("typing")}
                  >
                    <span>
                      {locale === "vi"
                        ? "Gõ phím (Typing)"
                        : locale === "zh"
                          ? "键盘输入"
                          : "Typing"}
                    </span>
                  </button>
                  <button
                    type="button"
                    className={`mode-tab-btn ${writingInputMode === "handwriting" ? "active" : ""}`}
                    onClick={() => setWritingInputMode("handwriting")}
                  >
                    <span>
                      {locale === "vi"
                        ? "Viết tay (Handwriting Pad)"
                        : locale === "zh"
                          ? "手写板"
                          : "Handwriting Pad"}
                    </span>
                  </button>
                </div>

                {writingInputMode === "handwriting" && (
                  <div className="handwriting-placement-deck">
                    <p className="handwriting-guidance-text">
                      {locale === "vi"
                        ? `Luyện viết tay mẫu chữ / từ: ${
                            placementSections?.[2]?.handwriting?.target || "你"
                          }`
                        : `Draw strokes for target: ${
                            placementSections?.[2]?.handwriting?.target || "你"
                          }`}
                    </p>
                    <FreehandPad
                      strokes={handwritingStrokes}
                      onChange={(newStrokes) => setHandwritingStrokes(newStrokes)}
                      disabled={disabled}
                      locale={locale}
                    />
                    <div className="handwriting-action-row">
                      <button
                        type="button"
                        className="save-strokes-btn"
                        disabled={disabled || handwritingStrokes.length === 0}
                        onClick={() => void handleSaveHandwriting()}
                      >
                        <PencilLine size={15} weight="bold" />
                        <span>
                          {locale === "vi"
                            ? `Lưu ${handwritingStrokes.length} nét viết tay`
                            : `Save ${handwritingStrokes.length} strokes`}
                        </span>
                      </button>
                      {handwritingNotice && (
                        <span className="handwriting-status-pill">
                          <CheckCircle size={14} weight="fill" color="#10B981" />
                          <span>{handwritingNotice}</span>
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Speaking Section: Recording + Skip Controls */}
            {(currentSkillIdx === 3 || q.skill === "speaking") && (
              <div className="speaking-placement-block">
                {speakingSection?.referenceText && (
                  <div className="speaking-reference-card">
                    <span className="speaking-sub-label">
                      {locale === "zh" ? "发音朗读参考句：" : (locale === "vi" ? "Câu mẫu cần đọc phát âm:" : "Reference text to speak:")}
                    </span>
                    <p className="speaking-reference-text" lang={attempt.language}>
                      {speakingSection.referenceText}
                    </p>
                    {speakingSection.modelAudio && (
                      <audio
                        controls
                        src={speakingSection.modelAudio.src}
                        aria-label="Model speaking audio"
                        style={{ width: "100%", marginTop: "8px" }}
                      />
                    )}
                  </div>
                )}

                {/* Recorder Control Deck */}
                <div className="speaking-recorder-deck">
                  <div className="consent-checkbox-row">
                    <label>
                      <input
                        type="checkbox"
                        checked={recordingConsent}
                        onChange={(e) => setRecordingConsent(e.target.checked)}
                        disabled={disabled || isRecording}
                      />
                      <span>
                        {locale === "vi"
                          ? "Tôi đồng ý thu âm giọng đọc và gửi để hệ thống chấm điểm phát âm (Consent: true)"
                          : "I consent to record and submit voice audio for pronunciation evaluation."}
                      </span>
                    </label>
                  </div>

                  <div className="record-actions-row">
                    {!isRecording ? (
                      <button
                        type="button"
                        className="start-record-btn"
                        disabled={disabled || !recordingConsent}
                        onClick={() => void startRecording()}
                      >
                        <Microphone size={16} weight="fill" />
                        <span>{locale === "zh" ? "开始口语录音" : (locale === "vi" ? "Bắt đầu thu âm giọng nói" : "Start Voice Recording")}</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="stop-record-btn is-recording"
                        onClick={stopRecording}
                      >
                        <span className="recording-dot" />
                        <span>
                          {locale === "vi"
                            ? `Dừng & Gửi bài nói (${recordDuration}s / 30s)`
                            : `Stop & Submit (${recordDuration}s / 30s)`}
                        </span>
                      </button>
                    )}
                  </div>
                </div>

                {speakingNotice && (
                  <p className="speaking-skipped-notice" role="status">
                    <CheckCircle size={15} weight="fill" color="#10B981" />
                    <span>{speakingNotice}</span>
                  </p>
                )}

                {/* Skip Speaking Controls with reason choices */}
                <div className="speaking-skip-controls">
                  <div className="skip-reason-selector">
                    <span className="sub-label">
                      {locale === "zh" ? "跳过原因（选填）：" : (locale === "vi" ? "Lý do bỏ qua (nếu có):" : "Reason for skip:")}
                    </span>
                    <select
                      value={skipReason}
                      onChange={(e) =>
                        setSkipReason(
                          e.target.value as "no-microphone" | "declined" | "device-error",
                        )
                      }
                      disabled={disabled || speakingSkipped}
                    >
                      <option value="no-microphone">
                        {locale === "zh" ? "无麦克风设备" : (locale === "vi" ? "Chưa có Microphone" : "No microphone")}
                      </option>
                      <option value="declined">
                        {locale === "zh" ? "主动放弃录音" : (locale === "vi" ? "Từ chối thu âm" : "Declined")}
                      </option>
                      <option value="device-error">
                        {locale === "zh" ? "音频设备故障" : (locale === "vi" ? "Lỗi thiết bị âm thanh" : "Device error")}
                      </option>
                    </select>
                  </div>

                  <button
                    type="button"
                    className="skip-speaking-btn"
                    disabled={disabled || speakingSkipped}
                    onClick={() => void handleSkipSpeaking(skipReason)}
                  >
                    <span>
                      {speakingSection?.skipLabel?.[locale] ||
                        speakingSection?.skipLabel?.vi ||
                        "Tạm bỏ qua phần Nói (Chưa có Micro)"}
                    </span>
                  </button>
                </div>
              </div>
            )}
          </fieldset>
          <div className="assessment-step-controls">
            <button
              type="button"
              disabled={(!speakingActive && index === 0) || composing}
              onClick={() => { if (speakingActive) { setSpeakingActive(false); setIndex(attempt.questions.length - 1); } else setIndex((i) => i - 1); }}
            >
              {c.previous}
            </button>
            <button
              type="button"
              disabled={speakingActive || (index === attempt.questions.length - 1 && !speakingSection) || composing}
              onClick={() => { if (index === attempt.questions.length - 1 && speakingSection) setSpeakingActive(true); else setIndex((i) => i + 1); }}
            >
              {c.next}
            </button>
          </div>
          <p role="status">
            {state.saving ? c.saving : state.dirty ? c.unsaved : c.saved}
          </p>
          {state.storageFailed && <Alert>{c.storage}</Alert>}
          <Alert>{state.error || error}</Alert>
          {state.error && !state.conflict && (
            <button type="button" onClick={state.retry}>
              {t("retry")}
            </button>
          )}
          {state.conflict && (
            <div className="notice">
              <p>{c.conflict}</p>
              <button type="button" onClick={() => void state.compare()}>
                {c.loadSaved}
              </button>
              {state.comparison && (
                <>
                  <dl>
                    {attempt.questions
                      .filter(
                        (q) =>
                          (state.answers[q.id] ?? "") !==
                          (state.comparison!.answers[q.id] ?? ""),
                      )
                      .map((q) => (
                        <div key={q.id}>
                          <dt>{q.prompt}</dt>
                          <dd>
                            {c.savedCopy}:{" "}
                            {state.comparison!.answers[q.id] ?? "—"}
                          </dd>
                          <dd>
                            {c.localCopy}: {state.answers[q.id] ?? "—"}
                          </dd>
                        </div>
                      ))}
                  </dl>
                  <button type="button" onClick={() => state.resolve(true)}>
                    {c.useSaved}
                  </button>
                  <button type="button" onClick={() => state.resolve(false)}>
                    {c.keepDraft}
                  </button>
                </>
              )}
            </div>
          )}
          {state.left === 0 && (
            <div className="notice">
              <strong>{c.expired}</strong>
              <p>{busy ? c.finishing : ""}</p>
              {error && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void finish()}
                >
                  {c.result}
                </button>
              )}
            </div>
          )}
          <div className="action-row">
            <button className="primary" disabled={disabled || composing}>
              {busy ? t("loading") : t("submit")}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                try {
                  await onCancel();
                } catch (error) {
                  if (alive.current) setError(error as Error);
                } finally {
                  if (alive.current) setBusy(false);
                }
              }}
            >
              {attempt.mode === "placement"
                ? examFeedbackCopy(locale).leave
                : t("cancel")}
            </button>
          </div>
        </ValidatedForm>
      </div>
    </div>
  );
}
