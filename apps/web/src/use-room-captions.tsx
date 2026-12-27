import React, { useEffect, useId, useRef, useState } from "react";
import { SubtitlesIcon as Subtitles } from "@phosphor-icons/react/dist/icons/Subtitles";
import { api, ApiError } from "./api.js";
import { startCaptionAudio } from "./caption-audio.js";

type Language = "en" | "zh" | "vi";
type Caption = { id: string; speakerId: string; epoch: string; text: string; sourceLanguage: Language; createdAt: string };
type Snapshot = { serverTime: string; state: { enabled: boolean; epoch: string | null; sourceLanguage: Language }; captions: Caption[]; available: { recognition: boolean; translation: boolean } };
const words = {
  vi: { cc: "Phụ đề trực tiếp", consent: "Cho phép tạo phụ đề từ giọng nói của tôi trong phiên này", spoken: "Tôi đang nói", translate: "Dịch sang", off: "Không dịch", waiting: "Đang chờ lời nói được đồng ý chia sẻ", unavailable: "Dịch vụ phụ đề/dịch chưa sẵn sàng", busy: "Đang xử lý phụ đề", overload: "Phụ đề đang bận; một đoạn âm thanh đã được bỏ qua", unsupported: "Trình duyệt chưa xử lý được âm thanh phụ đề", working: "Đang dịch…" },
  en: { cc: "Live captions", consent: "Allow captions from my voice for this session", spoken: "I am speaking", translate: "Translate into", off: "No translation", waiting: "Waiting for consented speech", unavailable: "Caption/translation service unavailable", busy: "Processing captions", overload: "Captions are busy; an audio segment was dropped", unsupported: "Browser cannot process caption audio", working: "Translating…" },
  zh: { cc: "实时字幕", consent: "允许在本次会话中从我的语音生成字幕", spoken: "我正在说", translate: "翻译成", off: "不翻译", waiting: "等待获得同意的语音", unavailable: "字幕或翻译服务暂不可用", busy: "正在处理字幕", overload: "字幕繁忙，已跳过一段音频", unsupported: "浏览器无法处理字幕音频", working: "正在翻译…" },
};
export function useRoomCaptions({ roomId, active, stream, microphone, ownerId, locale }: {
  roomId?: string; active: boolean; stream: MediaStream | null; microphone: boolean; ownerId: string; locale: Language;
}) {
  const copy = words[locale],
    consentId = useId(),
    spokenId = useId(),
    translateId = useId(),
    [scope, setScope] = useState(roomId), [enabled, setEnabled] = useState(false), [consent, setConsent] = useState(false),
    [sourceLanguage, setSource] = useState<Language>("en"), [target, setTarget] = useState<Language | "">(""),
    [captions, setCaptions] = useState<Caption[]>([]), [translations, setTranslations] = useState<Record<string, { caption: Caption; text: string }>>({}),
    [status, setStatus] = useState("");
  const latest = useRef<Caption[]>([]);
  latest.current = scope === roomId && enabled && active ? captions : [];
  useEffect(() => { setScope(roomId); setEnabled(false); setConsent(false); setCaptions([]); setTranslations({}); setStatus(""); }, [roomId]);
  useEffect(() => {
    if (!active) { setEnabled(false); setConsent(false); setCaptions([]); setTranslations({}); }
  }, [active]);
  useEffect(() => {
    if (!enabled || !active || !roomId || scope !== roomId) return;
    const controller = new AbortController(), path = `/tutor/rooms/${roomId}/captions`;
    let timer: ReturnType<typeof setTimeout>;
    async function poll() {
      try {
        const snapshot = await api<Snapshot>(path, "GET", undefined, controller.signal);
        if (controller.signal.aborted) return;
        setCaptions(snapshot.captions);
        setTranslations((previous) => Object.fromEntries(Object.entries(previous).filter(([speaker, pair]) => snapshot.captions.some((c) => c.speakerId === speaker && c.epoch === pair.caption.epoch) && Date.parse(pair.caption.createdAt) + 120000 > Date.parse(snapshot.serverTime))));
        if (!snapshot.available.recognition) setStatus(copy.unavailable);
      } catch (error) {
        if (controller.signal.aborted) return;
        setCaptions([]);
        setTranslations({});
        setStatus(copy.unavailable);
        if (error instanceof ApiError && [403, 404, 409].includes(error.status)) { setEnabled(false); setConsent(false); return; }
      }
      if (!controller.signal.aborted) timer = setTimeout(() => void poll(), 1000);
    }
    void poll();
    return () => { controller.abort(); clearTimeout(timer); };
  }, [enabled, active, roomId, scope, copy]);
  useEffect(() => {
    if (!enabled || !consent || !active || !roomId || scope !== roomId || !microphone || !stream) return;
    const controller = new AbortController(), path = `/tutor/rooms/${roomId}/captions`;
    const epoch = crypto.randomUUID();
    let stop: (() => void) | undefined, sequence = 0, busy = false;
    void (async () => {
      try {
        const snapshot = await api<Snapshot>(path, "PATCH", { enabled: true, sourceLanguage, epoch }, controller.signal);
        if (controller.signal.aborted) return;
        if (!snapshot.available.recognition) { setStatus(copy.unavailable); return; }
        const end = await startCaptionAudio(stream!, (wav) => {
          if (controller.signal.aborted) return;
          if (busy) { setStatus(copy.overload); return; }
          busy = true; setStatus(copy.busy);
          void api<Caption>(`${path}/audio`, "POST", { epoch, sequence: ++sequence, wav }, controller.signal)
            .then(() => { if (!controller.signal.aborted) setStatus(""); })
            .catch((error) => {
              if (!controller.signal.aborted) setStatus(error instanceof ApiError && error.code === "SPEECH_UNCERTAIN" ? copy.waiting : copy.unavailable);
            }).finally(() => { busy = false; });
        }, controller.signal);
        if (controller.signal.aborted) end(); else stop = end;
      } catch { if (!controller.signal.aborted) setStatus(copy.unsupported); }
    })();
    return () => {
      controller.abort(); stop?.();
      // Keep consent revocation independent of the aborted audio request.
      void api(path, "PATCH", { enabled: false, sourceLanguage, epoch }).catch(() => {});
    };
  }, [enabled, consent, active, roomId, scope, microphone, stream, sourceLanguage, copy]);
  useEffect(() => {
    setTranslations({});
    if (!enabled || !active || !roomId || scope !== roomId || !target) return;
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>, lastSpeaker = "";
    const attempted = new Set<string>();
    async function translate() {
      const currentIds = new Set(latest.current.map((c) => c.id));
      for (const id of attempted) if (!currentIds.has(id)) attempted.delete(id);
      const pending = latest.current.filter((c) => c.sourceLanguage !== target && !attempted.has(c.id));
      const caption = pending.find((c) => c.speakerId !== lastSpeaker) ?? pending[0];
      if (caption) {
        lastSpeaker = caption.speakerId; attempted.add(caption.id);
        try {
          const { text } = await api<{ text: string }>(`/tutor/rooms/${roomId}/captions/translate`, "POST", { captionId: caption.id, targetLanguage: target }, controller.signal);
          if (!controller.signal.aborted && latest.current.some((c) => c.speakerId === caption.speakerId && c.epoch === caption.epoch))
            setTranslations((previous) => ({ ...previous, [caption.speakerId]: { caption, text } }));
        } catch { if (!controller.signal.aborted) setStatus(copy.unavailable); }
      }
      if (!controller.signal.aborted) timer = setTimeout(() => void translate(), 250);
    }
    void translate();
    return () => { controller.abort(); clearTimeout(timer); };
  }, [enabled, active, roomId, scope, target, copy]);
  const render = (local: boolean) => {
    if (!enabled || !active || scope !== roomId) return null;
    const caption = captions.find((c) => (c.speakerId === ownerId) === local);
    const translated = caption && translations[caption.speakerId];
    const pair = translated?.caption.epoch === caption?.epoch ? translated : undefined;
    const shown = target && pair ? pair.caption : caption;
    return <div className="practice-caption" aria-live="polite" aria-atomic="true">
      <p lang={shown?.sourceLanguage}>{shown?.text ?? copy.waiting}</p>
      {shown && target && shown.sourceLanguage !== target && <p className="practice-caption-translation" lang={target}>{pair?.text ?? copy.working}</p>}
    </div>;
  };
  return {
    localCaption: render(true), remoteCaption: render(false),
    button: <button type="button" className="practice-media-toggle" aria-pressed={enabled && scope === roomId} aria-label={copy.cc} title={copy.cc} disabled={!active} onClick={() => { setEnabled(!enabled); setConsent(false); setCaptions([]); setTranslations({}); setStatus(""); }}><Subtitles aria-hidden size={20} /><span className="media-btn-caption" aria-hidden="true">CC</span></button>,
    settings: enabled && active && scope === roomId && <div className="practice-caption-settings">
      <label className="practice-caption-consent" htmlFor={consentId}><input id={consentId} name="captionConsent" type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />{copy.consent}</label>
      <label htmlFor={spokenId}>{copy.spoken}<select id={spokenId} name="captionSourceLanguage" aria-label={copy.spoken} value={sourceLanguage} onChange={(e) => setSource(e.target.value as Language)}><option value="en">English</option><option value="zh">中文</option><option value="vi">Tiếng Việt</option></select></label>
      <label htmlFor={translateId}>{copy.translate}<select id={translateId} name="captionTargetLanguage" aria-label={copy.translate} value={target} onChange={(e) => setTarget(e.target.value as Language | "")}><option value="">{copy.off}</option><option value="en">English</option><option value="zh">中文</option><option value="vi">Tiếng Việt</option></select></label>
      <p role="status">{status}</p>
    </div>,
  };
}
