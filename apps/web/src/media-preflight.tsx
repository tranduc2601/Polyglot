import React, {
  forwardRef,
  useEffect,
  useId,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { useApp } from "./context.js";
import { api, ApiError } from "./api.js";
import { Alert } from "./ui.js";
import {
  deleteRoomRecording,
  listRoomRecordings,
  saveRoomRecording,
  RecordingStorageError,
} from "./local-recordings.js";
import { recordingCopy } from "./recording-copy.js";
import {
  DEFAULT_MEDIA_PREFERENCES,
  validMediaPreferences,
  type MediaPreferences,
} from "../../../packages/contracts/media-consent.js";
import { createRoomCapture, type RoomCaptureState } from "./room-capture.js";
import {
  createRoomCall,
  type RoomMediaSession,
  type RoomRecordingCommand,
} from "./room-call.js";
import { createRoomRecorder, type PendingRoomClip } from "./room-recorder.js";
import { prepareRoomRecordingGraph } from "./room-recording-graph.js";
import { FloppyDiskIcon as FloppyDisk } from "@phosphor-icons/react/dist/icons/FloppyDisk";
import { HeadphonesIcon as Headphones } from "@phosphor-icons/react/dist/icons/Headphones";
import { MicrophoneIcon as Microphone } from "@phosphor-icons/react/dist/icons/Microphone";
import { MicrophoneSlashIcon as MicrophoneSlash } from "@phosphor-icons/react/dist/icons/MicrophoneSlash";
import { MonitorPlayIcon as MonitorPlay } from "@phosphor-icons/react/dist/icons/MonitorPlay";
import { PowerIcon as Power } from "@phosphor-icons/react/dist/icons/Power";
import { PhoneIcon as Phone } from "@phosphor-icons/react/dist/icons/Phone";
import { PhoneDisconnectIcon as PhoneDisconnect } from "@phosphor-icons/react/dist/icons/PhoneDisconnect";
import { RecordIcon as Record } from "@phosphor-icons/react/dist/icons/Record";
import { VideoCameraIcon as VideoCamera } from "@phosphor-icons/react/dist/icons/VideoCamera";
import { VideoCameraSlashIcon as VideoCameraSlash } from "@phosphor-icons/react/dist/icons/VideoCameraSlash";
import { startMicrophoneMeter } from "./microphone-meter.js";
import { mediaCallStatus } from "./media-status.js";
import { useRoomCaptions } from "./use-room-captions.js";

const words = {
  en: {
    title: "Voice and video",
    cameraOn: "Turn on camera",
    cameraOff: "Turn off camera",
    micOn: "Turn on microphone",
    micOff: "Turn off microphone",
    cameraInactive: "Camera off",
    micInactive: "Microphone off",
    cameraActive: "Camera on",
    micActive: "Microphone on",
    listen: "Listen to partner",
    receive: "Show partner's camera",
    saved: "Use saved device choices",
    stopDevices: "Turn off devices",
    connect: "Connect call",
    disconnect: "End call",
    idle: "Not connected",
    waiting: "Waiting for partner",
    connecting: "Connecting",
    connected: "In call",
    ended: "Call ended",
    local: "Your preview",
    remote: "Your partner",
    recordOff: "Recording off",
    permitted: "Recording permitted",
    recording: "Recording",
    starting: "Preparing recording",
    stopping: "Finishing recording",
    audio: "Audio",
    video: "Video",
    request: "Ask to record",
    pending: "Waiting for recording consent",
    incoming: "Your partner wants to record",
    allow: "Allow recording",
    deny: "Decline recording",
    start: "Start recording",
    stop: "Stop recording",
    withdraw: "Withdraw consent",
    download: "Download recording",
    discard: "Discard recording",
    play: "Play media",
    warning: "Your camera or microphone is on",
    turnOff: "Turn off and continue",
    keep: "Keep on and continue",
    remember: "Don't remind me again today",
    cancel: "Cancel",
    checking: "Checking voice and video availability",
    retry: "Try again",
    save: "Save in this browser",
    history: "Saved practice recordings",
    recordControls: "Recording controls",
    more: "Load more recordings",
    on: "On",
    off: "Off",
    signal: "Microphone input level",
    signalDetected: "Signal detected",
    signalQuiet: "No signal yet",
    signalUnavailable: "Signal meter unavailable",
  },
  vi: {
    title: "Thoại và video",
    cameraOn: "Bật camera",
    cameraOff: "Tắt camera",
    micOn: "Bật mic",
    micOff: "Tắt mic",
    cameraInactive: "Camera đang tắt",
    micInactive: "Mic đang tắt",
    cameraActive: "Camera đang bật",
    micActive: "Mic đang bật",
    listen: "Nghe bạn luyện tập",
    receive: "Xem camera của bạn luyện tập",
    saved: "Dùng lựa chọn thiết bị đã lưu",
    stopDevices: "Tắt thiết bị",
    connect: "Kết nối cuộc gọi",
    disconnect: "Kết thúc cuộc gọi",
    idle: "Chưa kết nối",
    waiting: "Đang chờ bạn luyện tập",
    connecting: "Đang kết nối",
    connected: "Đang gọi",
    ended: "Cuộc gọi đã kết thúc",
    local: "Xem trước của bạn",
    remote: "Bạn luyện tập",
    recordOff: "Chưa ghi",
    permitted: "Đã đồng ý ghi",
    recording: "Đang ghi",
    starting: "Đang chuẩn bị ghi",
    stopping: "Đang hoàn tất bản ghi",
    audio: "Âm thanh",
    video: "Video",
    request: "Xin phép ghi",
    pending: "Đang chờ đồng ý ghi",
    incoming: "Bạn luyện tập muốn ghi lại",
    allow: "Đồng ý ghi",
    deny: "Không đồng ý ghi",
    start: "Bắt đầu ghi",
    stop: "Dừng ghi",
    withdraw: "Rút đồng ý",
    download: "Tải bản ghi",
    discard: "Bỏ bản ghi",
    play: "Phát",
    warning: "Camera hoặc mic của bạn đang bật",
    turnOff: "Tắt và tiếp tục",
    keep: "Giữ bật và tiếp tục",
    remember: "Không nhắc lại hôm nay",
    cancel: "Huỷ",
    checking: "Đang kiểm tra thoại và video",
    retry: "Thử lại",
    save: "Lưu trong trình duyệt này",
    history: "Bản ghi luyện tập đã lưu",
    recordControls: "Điều khiển bản ghi",
    more: "Xem thêm bản ghi",
    on: "Bật",
    off: "Tắt",
    signal: "Mức tín hiệu mic",
    signalDetected: "Có tín hiệu",
    signalQuiet: "Chưa có tín hiệu",
    signalUnavailable: "Chưa đo được tín hiệu",
  },
  zh: {
    title: "语音与视频",
    cameraOn: "开启摄像头",
    cameraOff: "关闭摄像头",
    micOn: "开启麦克风",
    micOff: "关闭麦克风",
    cameraInactive: "摄像头已关闭",
    micInactive: "麦克风已关闭",
    cameraActive: "摄像头已开启",
    micActive: "麦克风已开启",
    listen: "收听练习伙伴",
    receive: "显示练习伙伴的摄像头",
    saved: "使用已保存的设备选项",
    stopDevices: "关闭设备",
    connect: "连接通话",
    disconnect: "结束通话",
    idle: "尚未连接",
    waiting: "等待练习伙伴",
    connecting: "正在连接",
    connected: "通话中",
    ended: "通话已结束",
    local: "您的预览",
    remote: "练习伙伴",
    recordOff: "未在录制",
    permitted: "已允许录制",
    recording: "正在录制",
    starting: "正在准备录制",
    stopping: "正在完成录制",
    audio: "音频",
    video: "视频",
    request: "请求录制",
    pending: "等待录制授权",
    incoming: "练习伙伴希望录制",
    allow: "同意录制",
    deny: "拒绝录制",
    start: "开始录制",
    stop: "停止录制",
    withdraw: "撤回同意",
    download: "下载录制",
    discard: "丢弃录制",
    play: "播放",
    warning: "您的摄像头或麦克风已开启",
    turnOff: "关闭并继续",
    keep: "保持开启并继续",
    remember: "今天不再提醒",
    cancel: "取消",
    checking: "正在检查语音和视频是否可用",
    retry: "重试",
    save: "保存在当前浏览器",
    history: "已保存的练习录制",
    recordControls: "录制控制",
    more: "加载更多录制",
    on: "开",
    off: "关",
    signal: "麦克风输入电平",
    signalDetected: "检测到信号",
    signalQuiet: "尚无信号",
    signalUnavailable: "无法测量信号",
  },
} as const;
type Room = { id: string; state: string };
type Warning = {
  day: string;
  timezone: string;
  serverTime: string;
  expiresAt: string;
  suppressed: boolean;
};
type Preferences = {
  preferences: MediaPreferences;
  revision: number;
  warning: Warning;
};
export interface PracticeMediaHandle {
  beforeMatch: () => Promise<boolean>;
  stop: () => void;
}
const initial: RoomCaptureState = {
  stream: null,
  camera: false,
  microphone: false,
  pending: false,
};
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
function deviceFor(owner: string) {
  const key = `polyglot.media.device:${owner}`;
  try {
    const prior = localStorage.getItem(key);
    if (prior && uuid.test(prior)) return prior;
    const next = crypto.randomUUID();
    localStorage.setItem(key, next);
    return next;
  } catch {
    return crypto.randomUUID();
  }
}
function Preview({
  stream,
  title,
  muted,
  play,
  className,
  caption,
}: {
  stream: MediaStream | null;
  title: string;
  muted: boolean;
  play: string;
  className?: string;
  caption?: React.ReactNode;
}) {
  const ref = useRef<HTMLVideoElement>(null),
    [blocked, setBlocked] = useState(false);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    element.srcObject = stream;
    let alive = true;
    setBlocked(false);
    if (stream)
      void element.play().catch(() => {
        if (alive) setBlocked(true);
      });
    return () => {
      alive = false;
      element.pause();
      element.srcObject = null;
    };
  }, [stream]);
  return (
    <figure className={`practice-media-preview ${className ?? ""}`}>
      <figcaption>{title}</figcaption>
      {stream ? (
        <video
          ref={ref}
          autoPlay
          playsInline
          muted={muted}
          aria-label={title}
        />
      ) : (
        <div className="practice-media-placeholder">{title}</div>
      )}
      {blocked && (
        <button
          type="button"
          onClick={() => {
            void ref.current
              ?.play()
              .then(() => setBlocked(false))
              .catch(() => {});
          }}
        >
          {play}
        </button>
      )}
      {caption}
    </figure>
  );
}
function MicrophoneSignal({ stream, active, copy }: {
  stream: MediaStream | null;
  active: boolean;
  copy: (typeof words)[keyof typeof words];
}) {
  const [level, setLevel] = useState<number | null>(null);
  useEffect(() => {
    setLevel(null);
    if (active && stream) return startMicrophoneMeter(stream, setLevel);
  }, [stream, active]);
  if (!active) return null;
  const status = level === null ? copy.signalUnavailable : level > 0.005 ? copy.signalDetected : copy.signalQuiet;
  return <div className="practice-microphone-signal">
    <meter min={0} max={1} value={Math.sqrt(level ?? 0)} aria-label={copy.signal} aria-valuetext={status} />
    <span>{status}</span>
  </div>;
}
export const MediaPreflight = forwardRef<
  PracticeMediaHandle,
  { room: Room | null | undefined; waiting?: boolean; localCaption?: React.ReactNode; remoteCaption?: React.ReactNode; captionControls?: React.ReactNode; actions?: React.ReactNode }
>(function MediaPreflight({ room, waiting = false, localCaption, remoteCaption, captionControls, actions }, ref) {
  const { user, locale } = useApp(),
    copy = words[locale],
    heading = useId(),
    warningHeading = useId(),
    listenInputId = useId(),
    receiveInputId = useId(),
    recordKindId = useId(),
    rememberInputId = useId();
  const [capture, setCapture] = useState(initial),
    [available, setAvailable] = useState<boolean | null>(null),
    [savedRevision, setSavedRevision] = useState(0),
    [busy, setBusy] = useState(false),
    [error, setError] = useState<Error | string>("");
  const [receive, setReceive] = useState({ audio: false, video: false }),
    [phase, setPhase] = useState("idle"),
    [session, setSession] = useState<RoomMediaSession | null>(null),
    [remote, setRemote] = useState<MediaStream | null>(null);
  const captions = useRoomCaptions({ roomId: room?.id, active: room?.state === "active" && phase === "connected", stream: capture.stream, microphone: capture.microphone, ownerId: user.id, locale });
  const [recordPhase, setRecordPhase] = useState("idle"),
    [kind, setKind] = useState<"audio" | "video">("audio"),
    [clip, setClip] = useState<PendingRoomClip | null>(null),
    [clipUrl, setClipUrl] = useState("");
  const [history, setHistory] = useState<PendingRoomClip[]>([]),
    [historyUrls, setHistoryUrls] = useState<
      { clip: PendingRoomClip; url: string }[]
    >([]),
    [moreHistory, setMoreHistory] = useState(false),
    [storageBusy, setStorageBusy] = useState(false),
    [storageError, setStorageError] = useState("");
  const storageAbort = useRef(new AbortController()),
    historyGeneration = useRef(0),
    recordingDetails = useRef<HTMLDetailsElement>(null);
  const [warning, setWarning] = useState<Warning | null>(null),
    [remember, setRemember] = useState(false),
    [warningBusy, setWarningBusy] = useState(false);
  const alive = useRef(false),
    pageAbort = useRef(new AbortController()),
    device = useRef(""),
    settingsLock = useRef(false),
    roomRef = useRef(room),
    previousRoom = useRef<Room | null | undefined>(room),
    receiveRef = useRef(receive),
    remoteTracks = useRef<MediaStreamTrack[]>([]);
  const everConnected = useRef(false);
  roomRef.current = room;
  receiveRef.current = receive;
  const captureOwner = useRef<ReturnType<typeof createRoomCapture> | null>(
      null,
    ),
    call = useRef<ReturnType<typeof createRoomCall> | null>(null),
    recorder = useRef<ReturnType<typeof createRoomRecorder> | null>(null),
    recordState = useRef("idle"),
    recordRequest = useRef<string | null>(null),
    suppressLocalRevoke = useRef(false);
  const preferences = useRef<Preferences | null>(null),
    prompt = useRef<{
      promise: Promise<boolean>;
      resolve: (value: boolean) => void;
    } | null>(null),
    dialog = useRef<HTMLDialogElement>(null);
  function failure(value: unknown, fallback = "MEDIA_CONNECTION_FAILED") {
    if (!alive.current) return;
    const code =
      value instanceof ApiError
        ? value.code
        : value instanceof Error && /^MEDIA_[A-Z_]+$/.test(value.message)
          ? value.message
          : fallback;
    setError(value instanceof ApiError ? value : new ApiError(409, code, code));
  }
  function releaseLocal() {
    storageAbort.current.abort();
    recorder.current?.dispose();
    recorder.current = null;
    recordRequest.current = null;
    recordState.current = "idle";
    captureOwner.current?.stop();
    remoteTracks.current = [];
    if (alive.current) {
      setStorageBusy(false);
      setClip(null);
      setRecordPhase("idle");
      setRemote(null);
      setSession(null);
    }
  }
  function stopAll() {
    const owned = call.current;
    call.current = null;
    owned?.close();
    releaseLocal();
    if (alive.current) setPhase(everConnected.current ? "closed" : "idle");
  }
  async function readPreferences() {
    const capabilities = await api<{ enabled: boolean }>(
      '/media/capabilities', 'GET', undefined,
      AbortSignal.any([pageAbort.current.signal, AbortSignal.timeout(5000)]),
    );
    if (capabilities.enabled !== true) {
      if (alive.current) {
        setAvailable(false);
        setError("");
      }
      return null;
    }
    const data = await api<Preferences>(
      `/media/preferences?deviceId=${device.current}`,
      "GET",
      undefined,
      AbortSignal.any([pageAbort.current.signal, AbortSignal.timeout(5000)]),
    );
    if (
      !validMediaPreferences(data?.preferences) ||
      !Number.isSafeInteger(data.revision) ||
      data.revision < 0 ||
      typeof data.warning?.suppressed !== "boolean" ||
      typeof data.warning.day !== "string" ||
      typeof data.warning.timezone !== "string"
    )
      throw new ApiError(503, "MEDIA_UNAVAILABLE", "Unavailable");
    if (!alive.current) throw new DOMException("Aborted", "AbortError");
    preferences.current = data;
    setSavedRevision(data.revision);
    setAvailable(true);
    return data;
  }
  async function saveChoices(next: MediaPreferences) {
    const prior = preferences.current;
    if (!prior) return;
    try {
      const saved = await api<{
        preferences: MediaPreferences;
        revision: number;
      }>(
        "/media/preferences",
        "PATCH",
        {
          requestId: crypto.randomUUID(),
          expectedRevision: prior.revision,
          preferences: next,
        },
        AbortSignal.any([pageAbort.current.signal, AbortSignal.timeout(5000)]),
      );
      if (alive.current) {
        preferences.current = { ...prior, ...saved };
        setSavedRevision(saved.revision);
      }
    } catch (e) {
      if (e instanceof ApiError && e.code === "MEDIA_PREFERENCES_CHANGED")
        await readPreferences().catch(() => {});
      throw e;
    }
  }
  function publish() {
    const owner = call.current;
    if (owner)
      void owner
        .publish(
          captureOwner.current?.snapshot().stream ?? null,
          receiveRef.current,
        )
        .catch(failure);
  }
  useEffect(() => {
    alive.current = true;
    pageAbort.current = new AbortController();
    device.current = deviceFor(user.id);
    captureOwner.current = createRoomCapture((state) => {
      if (alive.current) {
        setCapture(state);
        publish();
      }
    });
    void readPreferences().catch((e) => {
      if (alive.current && !pageAbort.current.signal.aborted) {
        setAvailable(false);
        failure(e, "MEDIA_UNAVAILABLE");
      }
    });
    return () => {
      alive.current = false;
      pageAbort.current.abort();
      prompt.current?.resolve(false);
      prompt.current = null;
      call.current?.close();
      call.current = null;
      recorder.current?.dispose();
      recorder.current = null;
      captureOwner.current?.dispose();
      captureOwner.current = null;
    };
  }, [user.id]);
  useEffect(() => {
    const previous = previousRoom.current;
    if (
      previous?.id &&
      (previous.id !== room?.id ||
        (previous.state === "active" && room?.state !== "active"))
    )
      stopAll();
    if (previous?.id !== room?.id) {
      everConnected.current = false;
      setPhase("idle");
    }
    previousRoom.current = room;
  }, [room?.id, room?.state]);
  useEffect(() => {
    if (!warning) return;
    const element = dialog.current;
    if (element && !element.open) element.showModal();
    return () => {
      element?.close();
    };
  }, [warning]);
  useEffect(() => {
    if (!clip || clip.owner !== user.id || clip.roomId !== room?.id) {
      setClipUrl("");
      return;
    }
    const url = URL.createObjectURL(clip.blob);
    setClipUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [clip, user.id, room?.id]);
  async function refreshHistory(append = false) {
    const id = roomRef.current?.id;
    if (!id) return;
    const generation = ++historyGeneration.current;
    const before = append ? history.at(-1) : undefined;
    setStorageBusy(true);
    try {
      const items = await listRoomRecordings(user.id, id, before);
      if (
        alive.current &&
        historyGeneration.current === generation &&
        roomRef.current?.id === id
      ) {
        setHistory((previous) => (append ? [...previous, ...items] : items));
        setMoreHistory(items.length === 20);
        setStorageError("");
      }
    } catch {
      if (alive.current && historyGeneration.current === generation)
        setStorageError(recordingCopy(locale).failed);
    } finally {
      if (alive.current && historyGeneration.current === generation)
        setStorageBusy(false);
    }
  }
  useEffect(() => {
    setHistory([]);
    setMoreHistory(false);
    setStorageError("");
    setStorageBusy(false);
    if (room?.id) void refreshHistory();
    return () => {
      historyGeneration.current++;
      storageAbort.current.abort();
    };
  }, [room?.id]);
  useEffect(() => {
    const entries = history
      .filter((item) => item.owner === user.id && item.roomId === room?.id)
      .map((item) => ({ clip: item, url: URL.createObjectURL(item.blob) }));
    setHistoryUrls(entries);
    return () => {
      for (const item of entries) URL.revokeObjectURL(item.url);
    };
  }, [history, user.id, room?.id]);
  async function persistClip() {
    if (
      !clip ||
      storageBusy ||
      clip.owner !== user.id ||
      clip.roomId !== roomRef.current?.id
    )
      return;
    storageAbort.current.abort();
    const controller = new AbortController();
    storageAbort.current = controller;
    setStorageBusy(true);
    setStorageError("");
    try {
      await saveRoomRecording(
        clip,
        AbortSignal.any([controller.signal, pageAbort.current.signal]),
      );
      if (
        !alive.current ||
        controller.signal.aborted ||
        roomRef.current?.id !== clip.roomId
      )
        return;
      recorder.current?.discard();
      setClip(null);
      await refreshHistory();
    } catch (e) {
      if (alive.current && !controller.signal.aborted) {
        const text = recordingCopy(locale);
        setStorageError(
          e instanceof RecordingStorageError && e.code === "QUOTA"
            ? text.quota
            : text.storage,
        );
      }
    } finally {
      if (alive.current && !controller.signal.aborted) setStorageBusy(false);
    }
  }
  async function removeSavedClip(item: PendingRoomClip) {
    if (
      storageBusy ||
      item.owner !== user.id ||
      item.roomId !== roomRef.current?.id
    )
      return;
    const generation = historyGeneration.current;
    setStorageBusy(true);
    try {
      await deleteRoomRecording(user.id, item.roomId, item.id);
      if (
        alive.current &&
        historyGeneration.current === generation &&
        roomRef.current?.id === item.roomId
      )
        await refreshHistory();
    } catch {
      if (alive.current && historyGeneration.current === generation)
        setStorageError(recordingCopy(locale).failed);
    } finally {
      if (alive.current && roomRef.current?.id === item.roomId)
        setStorageBusy(false);
    }
  }
  async function choose(
    camera: boolean,
    microphone: boolean,
    choices?: MediaPreferences,
  ) {
    if (settingsLock.current || available !== true) return;
    settingsLock.current = true;
    setBusy(true);
    setError("");
    try {
      const acquired = await captureOwner.current?.choose({
        camera,
        microphone,
      });
      if (!alive.current || ((camera || microphone) && !acquired)) return;
      if (choices) {
        receiveRef.current = { audio: false, video: choices.receiveCamera };
        setReceive(receiveRef.current);
        publish();
      }
      const actual = captureOwner.current?.snapshot() ?? initial;
      await saveChoices({
        ...(preferences.current?.preferences ?? DEFAULT_MEDIA_PREFERENCES),
        sendCamera: actual.camera,
        microphone: actual.microphone,
        ...(choices ? { receiveCamera: choices.receiveCamera } : {}),
      });
    } catch (e) {
      failure(e, "MEDIA_CAPTURE_UNAVAILABLE");
    } finally {
      settingsLock.current = false;
      if (alive.current) setBusy(false);
    }
  }
  async function changeReceive(next: typeof receive) {
    if (settingsLock.current || available !== true) return;
    settingsLock.current = true;
    setBusy(true);
    receiveRef.current = next;
    setReceive(next);
    publish();
    try {
      await saveChoices({
        ...(preferences.current?.preferences ?? DEFAULT_MEDIA_PREFERENCES),
        receiveCamera: next.video,
      });
    } catch (e) {
      failure(e);
    } finally {
      settingsLock.current = false;
      if (alive.current) setBusy(false);
    }
  }
  function resolveWarning(value: boolean) {
    prompt.current?.resolve(value);
    prompt.current = null;
    setWarning(null);
    setRemember(false);
  }
  async function beforeMatch() {
    const state = captureOwner.current?.snapshot();
    if (state?.pending) captureOwner.current?.stop();
    if (!state?.camera && !state?.microphone) return true;
    if (prompt.current) return prompt.current.promise;
    try {
      const data = await readPreferences();
      if (!data || data.warning.suppressed) return true;
      let resolve!: (value: boolean) => void;
      const promise = new Promise<boolean>((done) => {
        resolve = done;
      });
      prompt.current = { promise, resolve };
      setRemember(false);
      setWarning(data.warning);
      return promise;
    } catch (e) {
      if (!alive.current) return false;
      stopAll();
      setAvailable(false);
      failure(e, "MEDIA_UNAVAILABLE");
      return true;
    }
  }
  useImperativeHandle(ref, () => ({ beforeMatch, stop: stopAll }));
  async function confirmWarning(keep: boolean) {
    if (!warning || warningBusy) return;
    setWarningBusy(true);
    if (!keep) captureOwner.current?.stop();
    try {
      if (remember)
        await api(
          "/media/warning-ack",
          "POST",
          {
            deviceId: device.current,
            expectedDay: warning.day,
            expectedTimezone: warning.timezone,
          },
          AbortSignal.any([
            pageAbort.current.signal,
            AbortSignal.timeout(5000),
          ]),
        );
      resolveWarning(true);
    } catch (e) {
      if (e instanceof ApiError && e.code === "MEDIA_DAY_CHANGED") {
        try {
          const fresh = await readPreferences();
          if (fresh) {
            setWarning(fresh.warning);
            setRemember(false);
          }
        } catch (next) {
          failure(next);
        }
      } else failure(e);
    } finally {
      if (alive.current) setWarningBusy(false);
    }
  }
  function revoke(requestId: string) {
    if (
      suppressLocalRevoke.current ||
      recordRequest.current !== requestId ||
      recordState.current === "idle"
    )
      return;
    recorder.current?.revoke();
    storageAbort.current.abort();
    if (alive.current) setStorageBusy(false);
    if (alive.current) setClip(null);
  }
  async function connect() {
    if (
      call.current ||
      roomRef.current?.state !== "active" ||
      available !== true
    )
      return;
    setError("");
    const id = roomRef.current.id;
    const owner = createRoomCall({
      ownerId: user.id,
      roomId: id,
      request: api,
      onSession: (next) => {
        if (!alive.current || roomRef.current?.id !== id) return;
        setSession(next);
        if (recordState.current === "recording") {
          const active = owner.recordingAuthority();
          if (active) recorder.current?.refresh(active);
          else recorder.current?.revoke();
        }
      },
      onRemoteTracks: (tracks) => {
        if (!alive.current || roomRef.current?.id !== id) return;
        remoteTracks.current = tracks;
        setRemote(tracks.length ? new MediaStream(tracks) : null);
      },
      onState: (value) => {
        if (value === "connected") everConnected.current = true;
        if (alive.current) setPhase(value);
      },
      onError: failure,
      onStop: () => {
        if (call.current === owner) call.current = null;
        releaseLocal();
      },
      onRecordingRevoke: revoke,
    });
    call.current = owner;
    await owner.start();
    if (call.current === owner) publish();
  }
  async function command(input: RoomRecordingCommand) {
    if (!call.current || busy) return;
    setBusy(true);
    setError("");
    try {
      await call.current.recordingCommand(input, pageAbort.current.signal);
    } catch (e) {
      failure(e);
    } finally {
      if (alive.current) setBusy(false);
    }
  }
  async function requestRecording() {
    if (!session || !call.current || clip) return;
    await command({
      action: "request",
      requestId: crypto.randomUUID(),
      expectedRevision: session.consentRevision,
      kind,
    });
  }
  async function startRecording() {
    const owner = call.current,
      grant = session?.recording,
      id = roomRef.current?.id;
    if (
      !owner ||
      !grant ||
      !id ||
      grant.requesterId !== user.id ||
      grant.state !== "approved" ||
      recordState.current !== "idle" ||
      clip
    )
      return;
    recorder.current?.dispose();
    recordRequest.current = grant.requestId;
    setError("");
    const current = createRoomRecorder({
      ownerId: user.id,
      roomId: id,
      authorize: (signal) =>
        owner.authorizeRecording(grant.requestId, grant.revision, signal),
      prepare: (recordKind, signal) =>
        prepareRoomRecordingGraph(
          recordKind,
          [
            captureOwner.current?.snapshot().stream ?? null,
            remoteTracks.current.length
              ? new MediaStream(remoteTracks.current)
              : null,
          ],
          signal,
        ),
      onState: (value) => {
        recordState.current = value;
        if (alive.current) {
          setRecordPhase(value);
          if (value === "ready") setClip(current.pending());
        }
      },
      onError: (error) => {
        failure(error);
        if (error.message !== "MEDIA_CONSENT_ENDED" && call.current === owner) {
          owner.notifyRecordingRevoke(grant.requestId);
          void owner
            .recordingCommand(
              { action: "stop", requestId: grant.requestId },
              pageAbort.current.signal,
            )
            .catch(() => {});
        }
      },
    });
    recorder.current = current;
    await current.start();
  }
  function stopRecording(keep: boolean) {
    const owner = call.current,
      requestId = session?.recording?.requestId;
    if (!owner || !requestId) return;
    if (keep) {
      recorder.current?.stop();
      suppressLocalRevoke.current = true;
      try {
        owner.notifyRecordingRevoke(requestId);
      } finally {
        suppressLocalRevoke.current = false;
      }
    } else {
      recorder.current?.revoke();
      owner.notifyRecordingRevoke(requestId);
    }
    void owner
      .recordingCommand({ action: "stop", requestId }, pageAbort.current.signal)
      .catch(failure);
  }
  const grant = session?.recording,
    ownRequest = grant?.requesterId === user.id,
    activeRequest =
      grant && ["requested", "approved", "recording"].includes(grant.state),
    inCall = [
      "connecting",
      "connected",
      "waiting",
      "disconnected",
      "new",
    ].includes(phase);
  const status = copy[mediaCallStatus(phase, everConnected.current, room?.state, waiting)];
  useEffect(() => {
    if ((activeRequest || clip) && recordingDetails.current) recordingDetails.current.open = true;
  }, [grant?.requestId, grant?.state, !!clip]);
  return (
    <section className={`practice-media${room?.state === "active" ? " practice-media-room" : ""}`} aria-labelledby={heading}>
      <div className="practice-media-heading">
        <h3 id={heading}>{copy.title}</h3>
        <span role="status">{status}</span>
      </div>
      <Alert>{error}</Alert>
      <Alert>{storageError}</Alert>
      {available === false && !error && (
        <p className="media-optional-disabled-note" role="status" style={{ fontSize: '13px', color: 'var(--muted)', margin: '4px 0' }}>
          {locale === 'vi' ? 'Thiết bị media tùy chọn đang tắt' : locale === 'zh' ? '可选媒体设备已关闭' : 'Optional media devices are disabled'}
        </p>
      )}
      {available === false && Boolean(error) && (
        <button
          type="button"
          disabled={busy}
          onClick={() => {
            setBusy(true);
            void readPreferences()
              .then((res) => {
                if (alive.current && res) setError("");
              })
              .catch((e) => failure(e, "MEDIA_UNAVAILABLE"))
              .finally(() => {
                if (alive.current) setBusy(false);
              });
          }}
        >
          {copy.retry}
        </button>
      )}
      {available === null && <p role="status">{copy.checking}</p>}
      {(room?.state === "active" || capture.stream || remote) && (
        <div className="practice-media-previews">
          <Preview className="practice-media-remote" stream={remote} title={copy.remote} muted={!receive.audio} play={copy.play} caption={remoteCaption ?? captions.remoteCaption} />
          <Preview className="practice-media-local" stream={capture.stream} title={copy.local} muted play={copy.play} caption={localCaption ?? captions.localCaption} />
        </div>
      )}
      <div className="practice-media-control-row">
        <button
          type="button"
          className="practice-media-toggle"
          aria-label={capture.camera ? copy.cameraOff : copy.cameraOn}
          title={capture.camera ? copy.cameraOff : copy.cameraOn}
          aria-pressed={capture.camera}
          disabled={available !== true || busy || capture.pending}
          onClick={() => void choose(!capture.camera, capture.microphone)}
        >
          {capture.camera ? <VideoCamera aria-hidden size={20} /> : <VideoCameraSlash aria-hidden size={20} />}
          <span className="media-btn-caption" aria-hidden="true">{locale === "vi" ? "Cam" : locale === "zh" ? "镜头" : "Cam"}</span>
        </button>
        <button
          type="button"
          className="practice-media-toggle"
          aria-label={capture.microphone ? copy.micOff : copy.micOn}
          title={capture.microphone ? copy.micOff : copy.micOn}
          aria-pressed={capture.microphone}
          disabled={available !== true || busy || capture.pending}
          onClick={() => void choose(capture.camera, !capture.microphone)}
        >
          {capture.microphone ? <Microphone aria-hidden size={20} /> : <MicrophoneSlash aria-hidden size={20} />}
          <span className="media-btn-caption" aria-hidden="true">{locale === "vi" ? "Mic" : locale === "zh" ? "麦克" : "Mic"}</span>
        </button>
        <label className="practice-media-toggle" htmlFor={listenInputId} title={copy.listen}>
          <input id={listenInputId} name="mediaListenAudio" type="checkbox" aria-label={copy.listen} checked={receive.audio}
            disabled={available !== true || busy}
            onChange={(e) => void changeReceive({ ...receive, audio: e.target.checked })} />
          <Headphones aria-hidden size={20} />
          <span className="media-btn-caption" aria-hidden="true">{locale === "vi" ? "Nghe" : locale === "zh" ? "听声" : "Audio"}</span>
        </label>
        <label className="practice-media-toggle" htmlFor={receiveInputId} title={copy.receive}>
          <input id={receiveInputId} name="mediaReceiveVideo" type="checkbox" aria-label={copy.receive} checked={receive.video}
            disabled={available !== true || busy}
            onChange={(e) => void changeReceive({ ...receive, video: e.target.checked })} />
          <MonitorPlay aria-hidden size={20} />
          <span className="media-btn-caption" aria-hidden="true">{locale === "vi" ? "Xem" : locale === "zh" ? "看画面" : "Watch"}</span>
        </label>
        {savedRevision > 0 && (
          <button
            type="button"
            className="practice-media-utility"
            aria-label={copy.saved}
            title={copy.saved}
            disabled={busy || capture.pending}
            onClick={() => {
              const stored = preferences.current?.preferences;
              if (stored)
                void choose(stored.sendCamera, stored.microphone, stored);
            }}
          >
            <FloppyDisk aria-hidden size={20} />
            <span className="media-btn-caption" aria-hidden="true">{locale === "vi" ? "Đã lưu" : locale === "zh" ? "已存" : "Saved"}</span>
          </button>
        )}
        {(capture.camera || capture.microphone || capture.pending) && (
          <button type="button" className="practice-media-utility" aria-label={copy.stopDevices} title={copy.stopDevices} onClick={stopAll}>
            <Power aria-hidden size={20} />
            <span className="media-btn-caption" aria-hidden="true">{locale === "vi" ? "Dừng" : locale === "zh" ? "停止" : "Stop"}</span>
          </button>
        )}
        {inCall ? (!actions &&
          <button type="button" className="practice-media-utility" aria-label={copy.disconnect} title={copy.disconnect} onClick={stopAll}>
            <PhoneDisconnect aria-hidden size={20} />
            <span className="media-btn-caption" aria-hidden="true">{locale === "vi" ? "Ngắt" : locale === "zh" ? "挂断" : "Leave"}</span>
          </button>
        ) : (
          <button type="button" className="practice-media-utility practice-media-join" aria-label={copy.connect} title={copy.connect}
            disabled={available !== true || room?.state !== "active"} onClick={() => void connect()}>
            <Phone aria-hidden size={20} />
            <span className="media-btn-caption" aria-hidden="true">{locale === "vi" ? "Kết nối" : locale === "zh" ? "连线" : "Join"}</span>
          </button>
        )}
        {captionControls ?? captions.button}
        {actions}
      </div>
      {captions.settings}
      <MicrophoneSignal stream={capture.stream} active={capture.microphone} copy={copy} />
      <div className="practice-media-indicators" role="status">
        <span>
          {recordPhase === "recording"
            ? copy.recording
            : recordPhase === "starting"
              ? copy.starting
              : recordPhase === "stopping"
                ? copy.stopping
                : copy.recordOff}
        </span>
      </div>
      <details className="practice-media-recording" ref={recordingDetails}>
        <summary title={copy.recordControls} aria-label={copy.recordControls}>
          <Record aria-hidden size={20} />
          <span className="record-summary-label">{copy.recordControls}</span>
        </summary>
        {activeRequest ? (
          <>
            <p>
              {grant.state === "requested"
                ? ownRequest
                  ? copy.pending
                  : copy.incoming
                : grant.state === "recording"
                  ? ownRequest && recordPhase === "recording"
                    ? copy.recording
                    : copy.permitted
                  : ownRequest
                    ? copy.start
                    : copy.allow}{" "}
              · {grant.kind === "audio" ? copy.audio : copy.video}
            </p>
            <div className="action-row">
              {grant.state === "requested" && !ownRequest && (
                <>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      void command({
                        action: "decision",
                        requestId: grant.requestId,
                        expectedRevision: grant.revision,
                        allow: true,
                      })
                    }
                  >
                    {copy.allow}
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      void command({
                        action: "decision",
                        requestId: grant.requestId,
                        expectedRevision: grant.revision,
                        allow: false,
                      })
                    }
                  >
                    {copy.deny}
                  </button>
                </>
              )}
              {grant.state === "approved" && ownRequest && (
                <button
                  type="button"
                  className="primary"
                  disabled={busy || recordPhase !== "idle" || !!clip}
                  onClick={() => void startRecording()}
                >
                  {copy.start}
                </button>
              )}
              {ownRequest && recordPhase === "recording" ? (
                <button type="button" onClick={() => stopRecording(true)}>
                  {copy.stop}
                </button>
              ) : (
                <button type="button" onClick={() => stopRecording(false)}>
                  {copy.withdraw}
                </button>
              )}
            </div>
          </>
        ) : (
          <div className="action-row">
            <label htmlFor={recordKindId}>
              {copy.request}
              <select
                id={recordKindId}
                name="recordingKind"
                aria-label={copy.request}
                value={kind}
                onChange={(e) => setKind(e.target.value as "audio" | "video")}
              >
                <option value="audio">{copy.audio}</option>
                <option value="video">{copy.video}</option>
              </select>
            </label>
            <button
              type="button"
              disabled={
                !session?.peer || busy || !!clip || recordPhase !== "idle"
              }
              onClick={() => void requestRecording()}
            >
              {copy.request}
            </button>
          </div>
        )}
        {clip &&
          clipUrl &&
          clip.owner === user.id &&
          clip.roomId === room?.id && (
            <div className="practice-media-clip">
              {clip.kind === "video" ? (
                <video controls src={clipUrl} />
              ) : (
                <audio controls src={clipUrl} />
              )}
              <div className="action-row">
                <button
                  type="button"
                  disabled={storageBusy}
                  onClick={() => void persistClip()}
                >
                  {copy.save}
                </button>
                <a
                  className="button"
                  href={clipUrl}
                  download={`practice-${clip.id}.${clip.blob.type.includes("mp4") ? "mp4" : clip.blob.type.includes("ogg") ? "ogg" : "webm"}`}
                >
                  {copy.download}
                </a>
                <button
                  type="button"
                  onClick={() => {
                    storageAbort.current.abort();
                    setStorageBusy(false);
                    recorder.current?.discard();
                    setClip(null);
                  }}
                >
                  {copy.discard}
                </button>
              </div>
            </div>
          )}
        {room?.id && (
          <section aria-label={copy.history}>
            <h4>{copy.history}</h4>
            {historyUrls
              .filter(
                (item) =>
                  item.clip.owner === user.id && item.clip.roomId === room.id,
              )
              .map(({ clip: item, url }) => (
                <div className="practice-media-clip" key={item.id}>
                  <time dateTime={item.createdAt}>
                    {new Date(item.createdAt).toLocaleString(locale)}
                  </time>
                  {item.kind === "video" ? (
                    <video controls preload="metadata" src={url} />
                  ) : (
                    <audio controls preload="metadata" src={url} />
                  )}
                  <div className="action-row">
                    <a
                      className="button"
                      href={url}
                      download={`practice-${item.id}.${item.blob.type.includes("mp4") ? "mp4" : item.blob.type.includes("ogg") ? "ogg" : "webm"}`}
                    >
                      {copy.download}
                    </a>
                    <button
                      type="button"
                      disabled={storageBusy}
                      onClick={() => void removeSavedClip(item)}
                    >
                      {recordingCopy(locale).remove}
                    </button>
                  </div>
                </div>
              ))}
            {moreHistory && (
              <button
                type="button"
                disabled={storageBusy}
                onClick={() => void refreshHistory(true)}
              >
                {copy.more}
              </button>
            )}
            {storageError && (
              <button
                type="button"
                disabled={storageBusy}
                onClick={() => void refreshHistory()}
              >
                {copy.retry}
              </button>
            )}
          </section>
        )}
      </details>
      {warning && (
        <dialog
          ref={dialog}
          className="practice-media-warning"
          aria-labelledby={warningHeading}
          onCancel={(event) => {
            event.preventDefault();
            resolveWarning(false);
          }}
        >
          <h3 id={warningHeading}>{copy.warning}</h3>
          <div className="action-row">
            <button
              type="button"
              disabled={warningBusy}
              onClick={() => void confirmWarning(false)}
            >
              {copy.turnOff}
            </button>
            <button
              type="button"
              disabled={warningBusy}
              onClick={() => void confirmWarning(true)}
            >
              {copy.keep}
            </button>
            <button
              type="button"
              disabled={warningBusy}
              onClick={() => resolveWarning(false)}
            >
              {copy.cancel}
            </button>
          </div>
          <label className="practice-media-remember" htmlFor={rememberInputId}>
            <input
              id={rememberInputId}
              name="mediaRememberWarning"
              type="checkbox"
              checked={remember}
              disabled={warningBusy}
              onChange={(e) => setRemember(e.target.checked)}
            />
            {copy.remember}
          </label>
        </dialog>
      )}
    </section>
  );
});
