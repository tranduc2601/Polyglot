import type { Locale } from "../../../packages/contracts/index.js";
const copy = {
  en: {
    feedbackFailure:
      "Could not load speaking feedback. Your recordings are still available.",
    feedbackRetry: "Retry feedback history",
    title: "Local speaking recordings",
    consent: "I agree to record and keep this audio in this browser only.",
    start: "Start local recording",
    stop: "Stop and keep locally",
    discard: "Discard recording",
    timer: "Recording time",
    download: "Download recording",
    remove: "Delete recording",
    retry: "Retry local save",
    unavailable:
      "Microphone access was unavailable. Check permission and try again.",
    micDenied:
      "Microphone permission was denied. Enable mic access in your browser site settings and reload.",
    micNotFound:
      "No microphone was detected on this device. Connect a headset or mic and retry.",
    micInUse:
      "Your microphone is busy in another app or tab. Close it and try again.",
    consentHint:
      "Check the agreement box above before starting your local recording.",
    unsupported:
      "This browser cannot record audio. You can still rehearse with the model.",
    storage:
      "The recording could not be saved in this browser. Download it before leaving.",
    quota:
      "Local recording storage is full. Download or delete old recordings, then retry.",
    failed: "Could not load or delete local recordings. Try again.",
    empty: "No local recordings for this task yet.",
    notice:
      "Local playback is not a pronunciation score. Recordings stay in this browser; they are not synced or sent for AI assessment.",
    limit:
      "Up to 3 minutes and 3 MB per recording; 50 MB per account in this browser.",
    retained: "Not saved yet — download or retry before leaving.",
    recording: "Recording",
    preparing: "Preparing microphone…",
    saving: "Saving recording…",
    saved: "Saved locally",
    tooLarge:
      "This recording exceeded the local size or duration limit. Download it before leaving.",
  },
  vi: {
    feedbackFailure: "Không tải được nhận xét nói. Các bản thu vẫn còn.",
    feedbackRetry: "Tải lại lịch sử nhận xét",
    title: "Bản thu luyện nói tại thiết bị",
    consent: "Tôi đồng ý thu âm và giữ bản thu chỉ trong trình duyệt này.",
    start: "Bắt đầu thu tại thiết bị",
    stop: "Dừng và lưu tại thiết bị",
    discard: "Bỏ bản thu này",
    timer: "Thời gian thu âm",
    download: "Tải bản thu",
    remove: "Xóa bản thu",
    retry: "Thử lưu bản thu lại",
    unavailable: "Chưa truy cập được micro. Kiểm tra quyền và thử lại.",
    micDenied:
      "Trình duyệt đã chặn quyền micro. Hãy mở biểu tượng ổ khóa trên thanh địa chỉ, cho phép Micro và thử lại.",
    micNotFound:
      "Không tìm thấy micro trên thiết bị. Hãy cắm tai nghe/micro rồi thử lại.",
    micInUse:
      "Micro đang được ứng dụng khác sử dụng. Hãy tắt ứng dụng đó và thử lại.",
    consentHint:
      "Hãy tích ô đồng ý ở trên trước khi bấm Bắt đầu thu âm.",
    unsupported:
      "Trình duyệt này chưa hỗ trợ thu âm. Bạn vẫn có thể tập nói theo mẫu.",
    storage:
      "Chưa lưu được bản thu trong trình duyệt. Hãy tải xuống trước khi rời trang.",
    quota:
      "Kho bản thu tại thiết bị đã đầy. Tải xuống hoặc xóa bản cũ rồi thử lại.",
    failed: "Chưa tải hoặc xóa được bản thu. Hãy thử lại.",
    empty: "Chưa có bản thu tại thiết bị cho nhiệm vụ này.",
    notice:
      "Nghe lại không phải điểm chấm phát âm. Bản thu chỉ nằm trong trình duyệt này, chưa đồng bộ hoặc gửi tới AI.",
    limit:
      "Tối đa 3 phút và 3 MB mỗi bản thu; 50 MB mỗi tài khoản trong trình duyệt này.",
    retained: "Chưa lưu được — hãy tải xuống hoặc thử lại trước khi rời trang.",
    recording: "Đang thu",
    preparing: "Đang mở micro…",
    saving: "Đang lưu bản thu…",
    saved: "Đã lưu tại thiết bị",
    tooLarge:
      "Bản thu vượt giới hạn dung lượng hoặc thời gian tại thiết bị. Hãy tải xuống trước khi rời trang.",
  },
  zh: {
    feedbackFailure: "无法加载口语反馈，录音仍可使用。",
    feedbackRetry: "重试反馈历史",
    title: "本地口语录音",
    consent: "我同意录音并仅保存在当前浏览器中。",
    start: "开始本地录音",
    stop: "停止并保存到本地",
    discard: "放弃本次录音",
    timer: "录音时间",
    download: "下载录音",
    remove: "删除录音",
    retry: "重试本地保存",
    unavailable: "无法使用麦克风，请检查权限后重试。",
    micDenied:
      "浏览器已拒绝麦克风权限。请在地址栏权限设置中允许使用麦克风并重试。",
    micNotFound:
      "未检测到麦克风设备，请连接麦克风或耳机后重试。",
    micInUse:
      "麦克风正被其他应用占用，请关闭后再试。",
    consentHint:
      "请先勾选上方的录音同意选项再开始录音。",
    unsupported: "此浏览器无法录音，你仍可跟随示范练习。",
    storage: "录音无法保存在浏览器中，请在离开前下载。",
    quota: "本地录音空间已满，请下载或删除旧录音后重试。",
    failed: "无法加载或删除本地录音，请重试。",
    empty: "此任务尚无本地录音。",
    notice:
      "回放不提供发音分数。录音仅保存在当前浏览器中，不同步，也不发送给AI评估。",
    limit: "每段最长3分钟、3MB；每个账号在当前浏览器最多50MB。",
    retained: "尚未保存，请在离开前下载或重试。",
    recording: "正在录音",
    preparing: "正在准备麦克风…",
    saving: "正在保存录音…",
    saved: "已保存在本地",
    tooLarge: "录音超过本地大小或时长限制，请在离开前下载。",
  },
};
export const recordingCopy = (locale: Locale) => copy[locale];
