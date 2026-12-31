import type { Locale } from "./index.js";

const messages: Record<string, readonly [string, string, string]> = {
  PET_NOT_FOUND: [
    "Bạn chưa nhận nuôi thú cưng học tập.",
    "Adopt a companion pet first.",
    "请先领养您的学习伙伴。",
  ],
  PET_ALREADY_ADOPTED: [
    "Bạn đã nhận nuôi thú cưng học tập rồi.",
    "You have already adopted a companion pet.",
    "您已经领养了学习伙伴。",
  ],
  INSUFFICIENT_FOOD: [
    "Thức ăn loại này đã hết. Hoàn thành nhiệm vụ để nhận thêm.",
    "You have no food of this kind left. Complete missions to earn more.",
    "该食物已用完，请完成学习任务获取更多。",
  ],
  MISSION_NOT_FOUND: [
    "Không tìm thấy nhiệm vụ này.",
    "This mission was not found.",
    "未找到此任务。",
  ],
  MISSION_NOT_COMPLETE: [
    "Nhiệm vụ chưa hoàn thành đủ mục tiêu.",
    "Complete the mission target before claiming rewards.",
    "尚未达到任务目标，无法领取奖励。",
  ],
  MISSION_ALREADY_CLAIMED: [
    "Phần thưởng nhiệm vụ này đã được nhận.",
    "This mission reward has already been claimed.",
    "此任务奖励已领取。",
  ],
  TIMEZONE_CHANGE_COOLDOWN: ["Múi giờ chỉ được đổi một lần trong 30 ngày. Hãy chờ đến thời điểm cho phép.", "Timezone can change only once every30days. Wait until the allowed time.", "每30天只能更改一次时区，请等到允许的时间。"],
  MATCHMAKING_COOLDOWN: ["Bạn đã huỷ hoặc rời sớm nhiều lần. Hãy chờ trước khi ghép lại.", "Repeated cancellations or early departures. Wait before joining again.", "多次取消或提前离开，请稍后再匹配。"],
  RATE_LIMITED: ["Bạn gửi quá nhiều yêu cầu. Hãy chờ rồi thử lại.", "Too many requests. Wait before trying again.", "请求过于频繁，请稍后重试。"],
  GATEWAY_BUSY: ["Hệ thống đang xử lý nhiều yêu cầu. Hãy chờ một chút.", "Many requests are being processed. Please wait briefly.", "系统正在处理较多请求，请稍候。"],
  PAYLOAD_TOO_LARGE: ["Dữ liệu gửi lên vượt giới hạn. Hãy gửi đoạn ngắn hơn.", "The upload exceeds the size limit. Send a shorter recording or smaller request.", "上传数据超过大小限制，请缩短录音或减少请求内容。"],
  SRS_NOT_DUE: ['Thẻ này đã được lên lịch ôn. Hãy tải lại bộ thẻ.', 'This card is scheduled for later. Reload your deck.', '此卡片已安排稍后复习，请重新加载卡组。'],
  SRS_ITEM_NOT_FOUND: ['Thẻ không còn trong bài đã mở của bạn. Hãy tải lại bộ thẻ.', 'This card is no longer in your unlocked lessons. Reload the deck.', '此卡片已不在已解锁课程中，请重新加载卡组。'],
  IDEMPOTENCY_CONFLICT: ['Yêu cầu này đã được dùng với nội dung khác. Hãy tải lại dữ liệu đã lưu.', 'This request was already used with different content. Reload the saved data.', '此请求已用于其他内容，请重新加载已保存的数据。'],
  CLINIC_MISTAKE_NOT_FOUND: ['Không tìm thấy lỗi này trong bài đã nộp của bạn.', 'This mistake was not found in your submitted work.', '在你已提交的作业中未找到此错误。'],
  MOCK_ATTEMPT_ACTIVE: ['Hãy nộp bài trước khi đối chiếu ý chính từ đáp án.', 'Submit this attempt before comparing reference keypoints.', '请先提交练习再对照参考要点。'],
  MOCK_STAGE_CONFLICT: ['Chặng thi hoặc bản lưu đã thay đổi. Hãy tải lại lượt thi.', 'The stage or saved answers changed. Reload this attempt.', '阶段或已保存答案已更新，请重新加载练习。'],
  MOCK_EXAM_NOT_FOUND: ['Không tìm thấy đề hoặc lượt thi của bạn.', 'This test or attempt was not found.', '未找到此试卷或你的练习。'],
  MOCK_EXAM_UNAVAILABLE: ['Nguồn đề chưa sẵn sàng hoặc chưa có câu hỏi hoàn chỉnh.', 'The source is unavailable or has no complete questions yet.', '来源尚不可用或尚无完整题目。'],
  MOCK_EXAM_STALE: ['Đề đã thay đổi. Hãy tải lại danh sách hoặc hoàn tất lượt đang làm.', 'The test changed. Reload the list or finish your active attempt.', '试卷已更新，请刷新列表或完成当前练习。'],
  MOCK_ANSWER_CONFLICT: ['Có bản trả lời mới trên server. Hãy chọn bản muốn tiếp tục.', 'New answers exist on the server. Choose which version to continue.', '服务器上有更新的答案，请选择要继续使用的版本。'],
  MOCK_SUBMIT_CONFLICT: ['Lượt thi đã được nộp với nội dung khác. Hãy mở kết quả đã lưu.', 'This attempt was submitted with different answers. Open the saved result.', '此练习已提交不同的答案，请打开已保存的结果。'],
  MOCK_ATTEMPT_EXPIRED: ['Lượt thi đã kết thúc. Đáp án đến sau hạn không được tính.', 'This attempt ended. Answers arriving after the deadline are not counted.', '练习已结束，截止后收到的答案不计分。'],
  MOCK_ATTEMPTS_BUSY: ['Bạn đang mở tám lượt thi. Hãy hoàn tất một lượt trước.', 'Eight attempts are active. Finish one before starting another.', '你有八个进行中的练习，请先完成其中一个。'],
  MEDIA_CONNECTION_FAILED: [
    "Không thể kết nối cuộc gọi. Hãy thử lại.",
    "Unable to connect the call. Try again.",
    "无法连接通话，请重试。",
  ],
  MEDIA_SIGNAL_INVALID: [
    "Kết nối đã thay đổi. Hãy kết nối lại.",
    "The connection changed. Connect again.",
    "连接已改变，请重新连接。",
  ],
  MEDIA_CAPTURE_UNAVAILABLE: [
    "Không thể mở thiết bị. Hãy kiểm tra quyền camera và mic rồi thử lại.",
    "Unable to open devices. Check camera and microphone permissions and try again.",
    "无法打开设备。请检查摄像头和麦克风权限后重试。",
  ],
  MEDIA_CAPTURE_INCOMPLETE: [
    "Thiết bị đã ngừng hoạt động. Hãy kiểm tra rồi bật lại.",
    "A device stopped working. Check it and turn it on again.",
    "设备已停止工作，请检查后重新开启。",
  ],
  MEDIA_RECORDING_FAILED: [
    "Không thể hoàn tất bản ghi. Hãy xin phép và thử lại.",
    "Unable to finish the recording. Ask for consent and try again.",
    "无法完成录制，请重新征求同意后重试。",
  ],
  MEDIA_RECORDING_UNAVAILABLE: [
    "Chưa thể ghi theo lựa chọn này trên trình duyệt của bạn.",
    "This recording option is unavailable in your browser.",
    "您的浏览器暂时无法使用此录制选项。",
  ],
  MEDIA_RECORDING_EMPTY: [
    "Bản ghi chưa có dữ liệu. Hãy kiểm tra thiết bị rồi thử lại.",
    "The recording has no data. Check your devices and try again.",
    "录制中没有数据，请检查设备后重试。",
  ],
  MEDIA_RECORDING_TOO_LARGE: [
    "Bản ghi vượt giới hạn 32 MiB. Hãy ghi một đoạn ngắn hơn.",
    "The recording exceeds 32 MiB. Record a shorter clip.",
    "录制超过32 MiB，请录制更短的片段。",
  ],
  MEDIA_CONSENT_CHANGED: [
    "Quyền ghi đã thay đổi. Hãy xem lại yêu cầu hiện tại.",
    "Recording consent changed. Review the current request.",
    "录制授权已改变，请查看当前请求。",
  ],
  MEDIA_CONSENT_ENDED: [
    "Sự đồng ý ghi đã hết hiệu lực. Cần xin phép lại trước khi ghi.",
    "Recording consent is no longer valid. Ask again before recording.",
    "录制授权已失效，录制前需要重新征求同意。",
  ],
  MEDIA_CONSENT_PENDING: [
    "Hãy đợi bạn luyện tập đồng ý trước khi bắt đầu ghi.",
    "Wait for your partner's consent before starting the recording.",
    "请等待练习伙伴同意后再开始录制。",
  ],
  MEDIA_RECORDING_BUSY: [
    "Phòng đang có một yêu cầu ghi. Hãy xử lý yêu cầu đó trước.",
    "This room already has a recording request. Resolve it first.",
    "此房间已有录制请求，请先处理该请求。",
  ],
  MEDIA_RECORDING_LIMIT: [
    "Bạn đã dùng hết lượt xin phép ghi trong phòng này.",
    "You have used all recording requests for this room.",
    "您已用完此房间的录制请求次数。",
  ],
  MEDIA_RECORDING_NOT_FOUND: [
    "Không tìm thấy yêu cầu ghi này.",
    "This recording request was not found.",
    "找不到此录制请求。",
  ],
  MEDIA_RECORDING_NOT_PEER: [
    "Chỉ bạn luyện tập mới có thể trả lời yêu cầu ghi của bạn.",
    "Only your partner can answer your recording request.",
    "只有练习伙伴可以回复您的录制请求。",
  ],
  MEDIA_RECORDING_NOT_REQUESTER: [
    "Chỉ người xin phép ghi mới có thể bắt đầu bản ghi này.",
    "Only the person who requested consent can start this recording.",
    "只有发起授权请求的人可以开始此次录制。",
  ],
  MEDIA_ROOM_NOT_ACTIVE: [
    "Cả hai cần sẵn sàng trước khi kết nối cuộc gọi.",
    "Both participants must be ready before connecting a call.",
    "双方准备好后才能连接通话。",
  ],
  MEDIA_ROOM_CLOSED: [
    "Phòng luyện tập đã kết thúc. Hãy ghép một lượt mới.",
    "This practice room has ended. Find a new partner.",
    "此练习房间已结束，请重新匹配。",
  ],
  MEDIA_SESSION_ENDED: [
    "Phiên kết nối đã kết thúc. Hãy kết nối lại.",
    "Your media session has ended. Connect again.",
    "您的通话会话已结束，请重新连接。",
  ],
  MEDIA_WRITER_BUSY: [
    "Tài khoản đang kết nối phòng này ở cửa sổ khác. Hãy ngắt kết nối ở đó trước.",
    "Your account is connected to this room in another window. Disconnect there first.",
    "您的账户已在另一个窗口连接此房间，请先在那里断开连接。",
  ],
  MEDIA_SESSION_LIMIT: [
    "Đã đạt giới hạn kết nối lại của phòng này. Hãy ghép một lượt mới.",
    "This room has reached its reconnect limit. Find a new partner.",
    "此房间已达到重新连接次数上限，请重新匹配。",
  ],
  MEDIA_PEER_CHANGED: [
    "Kết nối của bạn luyện tập đã thay đổi. Hãy kết nối lại.",
    "Your partner's connection changed. Connect again.",
    "练习伙伴的连接已改变，请重新连接。",
  ],
  MEDIA_SIGNAL_LIMIT: [
    "Đã đạt giới hạn kết nối của phiên này. Hãy ngắt rồi kết nối lại.",
    "This session reached its signaling limit. Disconnect and connect again.",
    "此会话已达到连接信令上限，请断开后重新连接。",
  ],
  MEDIA_BUSY: [
    "Kết nối luyện tập đang bận. Hãy thử lại sau ít giây.",
    "Practice media is busy. Try again shortly.",
    "练习通话暂时繁忙。请稍后重试。",
  ],
  MEDIA_UNAVAILABLE: [
    "Gọi thoại/video chưa sẵn sàng. Bạn vẫn có thể nhắn tin.",
    "Voice and video are unavailable. You can still use text chat.",
    "暂时无法语音或视频通话，您仍可使用文字聊天。",
  ],
  MEDIA_TIMEZONE_UNAVAILABLE: [
    "Chưa xác định được ngày hiện tại cho tài khoản. Hãy thử lại sau.",
    "The current day for your account is unavailable. Try again later.",
    "暂时无法确定您账户的当前日期。请稍后重试。",
  ],
  MEDIA_PREFERENCES_CHANGED: [
    "Lựa chọn thiết bị đã thay đổi ở cửa sổ khác. Hãy tải lại rồi chọn lại.",
    "Device choices changed in another window. Refresh and choose again.",
    "设备选项已在其他窗口更改。请刷新后重新选择。",
  ],
  MEDIA_PREFERENCE_LIMIT: [
    "Chưa thể lưu thêm thay đổi thiết bị. Hãy thử lại sau.",
    "More device changes cannot be saved yet. Try again later.",
    "暂时无法保存更多设备更改。请稍后重试。",
  ],
  MEDIA_DAY_CHANGED: [
    "Ngày hoặc múi giờ đã thay đổi. Hãy xem lại cảnh báo trước khi ghi nhớ lựa chọn.",
    "The day or timezone changed. Review the warning before remembering your choice.",
    "日期或时区已改变。请重新查看提醒后再记住您的选择。",
  ],
  MEDIA_DEVICE_LIMIT: [
    "Đã đủ thiết bị được ghi nhớ. Bạn vẫn có thể tiếp tục sau khi xem cảnh báo.",
    "The remembered device limit has been reached. You can still continue after reviewing the warning.",
    "已达到可记住的设备数量上限。查看提醒后仍可继续。",
  ],
  OBSERVATIONS_BUSY: [
    "Thống kê đang bận. Hãy thử lại sau ít giây; bài làm của bạn vẫn được giữ.",
    "Session statistics are busy. Try again shortly; your assessment is preserved.",
    "计时统计暂时繁忙。请稍后重试，您的答题记录仍会保留。",
  ],
  OBSERVATIONS_UNAVAILABLE: [
    "Thống kê phiên học chưa sẵn sàng. Hãy thử lại sau.",
    "Session statistics are unavailable. Try again later.",
    "暂时无法查看学习计时统计。请稍后重试。",
  ],
  OBSERVATION_CONTEXT_CHANGED: [
    "Thông tin không còn khớp lượt bài đã lưu. Hãy tải lại hồ sơ.",
    "The record no longer matches the saved examination. Refresh the record.",
    "此记录与已保存的测评不匹配。请刷新记录。",
  ],
  OBSERVATION_RETAINED: [
    "Chi tiết phiên đã hết thời hạn lưu; thống kê tổng hợp vẫn được giữ.",
    "Detailed session records have expired; the timing summary is retained.",
    "会话详细记录已过保存期限，计时汇总仍会保留。",
  ],
  REVIEW_REQUIRES_CLOSED: [
    "Chỉ có thể rà soát sau khi lượt bài đã kết thúc.",
    "The examination must end before a review can be opened.",
    "答题结束后才能发起复核。",
  ],
  REVIEW_UNAVAILABLE: [
    "Chưa có dữ liệu để mở hồ sơ rà soát này.",
    "No session record is available for this review.",
    "暂无可用于此复核的会话记录。",
  ],
  REVIEW_ALREADY_EXISTS: [
    "Hồ sơ rà soát đã tồn tại. Hãy tải lại để xem nội dung mới nhất.",
    "A review already exists. Refresh to see the latest record.",
    "复核记录已存在。请刷新以查看最新内容。",
  ],
  REVIEW_CHANGED: [
    "Hồ sơ vừa được cập nhật. Hãy đọc nội dung mới trước khi gửi lại.",
    "The review was updated. Read the latest entries before sending again.",
    "复核记录已更新。请先阅读最新内容，再重新提交。",
  ],
  REVIEW_NOT_FOUND: [
    "Không tìm thấy hồ sơ rà soát này.",
    "This review is unavailable.",
    "找不到此复核记录。",
  ],
  REVIEW_LIMIT: [
    "Hồ sơ đã đạt giới hạn lượt trao đổi. Nội dung trước đó vẫn được giữ để quản trị viên xem lại.",
    "This record has reached its exchange limit. Previous entries remain available for staff review.",
    "此记录已达到交流次数上限。管理员仍可查看之前的内容。",
  ],
  EXAM_FULLSCREEN_UNSUPPORTED: [
    "Trình duyệt này chưa hỗ trợ toàn màn hình cho bài thi. Hãy dùng trình duyệt hoặc thiết bị có hỗ trợ; bạn vẫn có thể luyện tập.",
    "This browser cannot display the exam fullscreen. Use a supported browser or device; practice remains available.",
    "此浏览器不支持测评全屏。请使用支持的浏览器或设备；你仍可进行练习。",
  ],
  EXAM_FULLSCREEN_REFUSED: [
    "Chưa được phép mở toàn màn hình. Hãy cho phép rồi thử lại.",
    "Fullscreen was not allowed. Allow it and try again.",
    "未获准进入全屏。请允许后重试。",
  ],
  EXAM_FULLSCREEN_INTERRUPTED: [
    "Hãy quay lại toàn màn hình trước khi bắt đầu bài thi.",
    "Return to fullscreen before starting the exam.",
    "请恢复全屏后再开始测评。",
  ],
  PLACEMENT_PREVIEW_CHANGED: [
    "Đề hoặc thời lượng đã thay đổi. Hãy tải lại và xem thông tin trước khi bắt đầu.",
    "The placement or its duration changed. Refresh and review the details before starting.",
    "入学测评内容或时长已更改。请刷新并查看信息后再开始。",
  ],
  PLACEMENT_RETAKE_COOLDOWN: [
    "Bạn vừa làm lại bài kiểm tra đầu vào nhiều lần. Hãy chờ một chút trước khi thử lại.",
    "You have retaken the placement test several times recently. Wait a little before retrying.",
    "您近期多次重做入学测评，请稍后再试。",
  ],
  QUESTION_NOT_FOUND: [
    "Không tìm thấy câu hỏi luyện tập này. Hãy mở lại lượt luyện của bạn.",
    "This practice question is unavailable. Reopen your own practice attempt.",
    "找不到此练习题。请重新打开自己的练习。",
  ],
  PLACEMENT_REUSE_UNAVAILABLE: [
    "Kết quả đầu vào chưa thể dùng lại. Hãy hoàn tất lượt đang mở rồi tải lại hoặc kiểm tra đầu vào.",
    "This placement cannot be reused. Finish any open placement, then refresh or take a placement.",
    "暂时无法使用此入学测评结果。请先完成未结束的测评，再刷新或重新测评。",
  ],
  COURSE_ACCESS_REQUIRED: [
    "Hãy kiểm tra đầu vào ở trình độ phù hợp hoặc hoàn thành kiểm tra của khóa trước để mở bài học.",
    "Complete the appropriate placement or pass the preceding course checkpoint to open these lessons.",
    "请完成相应水平的入学测评，或通过前一课程测评后再学习这些课时。",
  ],
  CHECKPOINTS_UNAVAILABLE: [
    "Tạm dừng mở đề mới. Bạn vẫn có thể tiếp tục bài đang làm và xem kết quả đã lưu.",
    "New checkpoints are paused. You can still continue existing work and view saved results.",
    "暂时无法开始新测评。你仍可继续已有答题并查看已保存的结果。",
  ],
  CHECKPOINT_UNAVAILABLE: [
    "Chưa thể mở kiểm tra của giáo trình này. Hãy quay về khóa học và tải lại.",
    "This curriculum's checkpoint is unavailable. Return to the course and refresh.",
    "此课程版本的测评暂不可用。请返回课程并刷新。",
  ],
  CHECKPOINT_BANK_UNAVAILABLE: [
    "Chưa có đề phù hợp với giáo trình của bạn. Tiến độ đã lưu vẫn được giữ nguyên.",
    "No checkpoint matches your enrolled curriculum yet. Your saved progress is preserved.",
    "暂无适合你所登记课程版本的试题。已有学习进度仍然保留。",
  ],
  CHECKPOINT_MEDIA_UNAVAILABLE: [
    "Chưa tải được đầy đủ âm thanh. Hãy thử lại trước khi bắt đầu kiểm tra.",
    "The complete listening audio is unavailable. Retry before starting the checkpoint.",
    "暂时无法加载完整听力音频。请重试后再开始测评。",
  ],
  CHECKPOINT_TARGET_UNAVAILABLE: [
    "Chưa thể cấp quyền vào khóa tiếp theo. Hãy thử lại cùng lượt nộp bài.",
    "Next-course access could not be saved. Retry the same submission.",
    "暂时无法保存下一课程的学习权限。请重试同一次提交。",
  ],
  CHECKPOINT_INELIGIBLE: [
    "Hãy hoàn thành đủ bài bắt buộc trước khi mở kiểm tra cuối khóa.",
    "Complete the required number of lessons before opening the course checkpoint.",
    "请先完成所需数量的必修课时，再参加课程测评。",
  ],
  CHECKPOINT_ACTIVE: [
    "Hãy tiếp tục hoặc kết thúc lượt kiểm tra đang có trước khi mở lượt mới.",
    "Continue or end your unfinished checkpoint before opening another.",
    "请先继续或结束尚未完成的测评，再开始新的测评。",
  ],
  CHECKPOINT_RETAKE_REQUIRED: [
    "Đã có lượt kiểm tra mới hơn. Hãy tải lại kết quả gần nhất trước khi làm lại.",
    "A newer checkpoint exists. Refresh your latest result before retaking it.",
    "已有更新的测评记录。请先刷新最近结果再重新测评。",
  ],
  CHECKPOINT_PREVIEW_CHANGED: [
    "Đề hoặc thời lượng đã thay đổi. Hãy tải lại và xem thông tin trước khi bắt đầu.",
    "The form or duration changed. Refresh and review the details before starting.",
    "试题或答题时长已变化。请刷新并确认信息后再开始。",
  ],
  CHECKPOINT_TOO_MANY_REQUESTS: [
    "Bạn vừa mở nhiều yêu cầu kiểm tra. Hãy chờ một phút rồi thử lại.",
    "You opened several checkpoint requests. Wait a minute and retry.",
    "你刚刚发送了多次测评请求。请等待一分钟后重试。",
  ],
  CURRICULUM_CHANGED: [
    "Giáo trình đã thay đổi. Hãy quay về khóa học và tải lại thông tin kiểm tra.",
    "Your curriculum changed. Return to the course and refresh the checkpoint details.",
    "你的课程版本已变化。请返回课程并刷新测评信息。",
  ],
  INVALID_CHECKPOINT_ANSWER: [
    "Hãy chọn một đáp án có sẵn trong lượt kiểm tra này rồi thử lại.",
    "Choose one of this checkpoint's offered answers and retry.",
    "请选择本次测评提供的选项后重试。",
  ],
  CHECKPOINT_SNAPSHOT_INVALID: [
    "Chưa thể chấm lượt kiểm tra này. Bài đã lưu vẫn được giữ; hãy thử lại sau.",
    "This checkpoint cannot be graded right now. Your saved work is retained; retry shortly.",
    "暂时无法评分。已保存的答题仍然保留，请稍后重试。",
  ],
  CHECKPOINT_RESULT_MISSING: [
    "Chưa tải được kết quả. Hãy thử lại cùng lượt kiểm tra.",
    "The result could not be loaded. Retry the same checkpoint.",
    "暂时无法加载结果。请重试同一次测评。",
  ],
  CURRICULUM_RESPONSE_INTERRUPTED: [
    "Chưa nhận được phản hồi. Bạn có thể thử lại hoặc đóng để kiểm tra trạng thái mới nhất.",
    "The response was interrupted. Retry safely or close to check the latest status.",
    "未收到完整响应。您可以安全重试，或关闭后检查最新状态。",
  ],
  ENROLLMENT_RELEASE_CONFLICT: [
    "Giáo trình của tài khoản đã thay đổi. Hãy tải lại trước khi tiếp tục.",
    "Your enrolled curriculum changed. Reload before continuing.",
    "您已登记的课程版本已变更，请刷新后继续。",
  ],
  UPGRADE_REPLAY_MISMATCH: [
    "Yêu cầu nâng cấp này đã được dùng với nội dung khác. Hãy tải lại và gửi yêu cầu mới.",
    "This upgrade request was already used with different content. Reload and submit a new request.",
    "此升级请求已用于其他内容，请刷新后重新提交。",
  ],
  UPGRADE_ACTIVE_ATTEMPT: [
    "Hãy hoàn thành hoặc hủy lượt làm bài đang mở trước khi đổi giáo trình.",
    "Finish or end your open attempt before changing curriculum.",
    "请先完成或结束当前作答，再切换课程版本。",
  ],
  CURRICULUM_INCOMPLETE: [
    "Giáo trình cần ít nhất 20 bài bắt buộc, đủ mục tiêu, bài tập, bản dịch và nguồn tham chiếu.",
    "A curriculum needs at least 20 required lessons with objectives, tasks, translations and references.",
    "课程至少需要20节必修课，并具备学习目标、练习、译文和参考来源。",
  ],
  CURRICULUM_AUDIO_NOT_READY: [
    "Chưa thể phát hành: âm thanh hoặc phần theo dõi chữ còn thiếu hoặc không toàn vẹn.",
    "Publication is unavailable: audio or word timing is missing or failed verification.",
    "暂时无法发布：音频或逐字时间数据缺失，或未通过完整性检查。",
  ],
  CURRICULUM_RELEASE_REQUIRED: [
    "Mỗi khóa cần một giáo trình đã kiểm chứng với ít nhất 20 bài bắt buộc trước khi mở ngôn ngữ.",
    "Each course needs a validated release with at least 20 required lessons before this language can open.",
    "开放该语言前，每门课程都须发布经过验证且至少包含20节必修课的版本。",
  ],
  CURRICULUM_BUSY: [
    "Đang kiểm tra một giáo trình khác. Hãy thử lại sau.",
    "Another curriculum is being verified. Try again shortly.",
    "正在检查另一份课程，请稍后重试。",
  ],
  RELEASE_CONFLICT: [
    "Bản giáo trình hiện tại đã thay đổi. Hãy tải lại trước khi tiếp tục.",
    "The current curriculum release changed. Reload before continuing.",
    "当前课程版本已变更，请刷新后继续。",
  ],
  RELEASE_REPLAY_MISMATCH: [
    "Yêu cầu này đã được dùng với nội dung khác. Hãy tải lại và gửi yêu cầu mới.",
    "This request was already used with different content. Reload and submit a new request.",
    "此请求已用于其他内容，请刷新后重新提交。",
  ],
  RELEASE_NOT_FOUND: [
    "Không tìm thấy phiên bản giáo trình trong khóa này.",
    "This curriculum release was not found in this course.",
    "未找到属于本课程的指定版本。",
  ],
  RANKING_PREFERENCE_CHANGED: [
    "Lựa chọn bảng xếp hạng vừa đổi. Hãy kiểm tra trạng thái mới rồi lưu lại.",
    "Your ranking preferences changed. Check the latest choice before saving again.",
    "排行榜设置已更新，请核对最新状态后重新保存。",
  ],
  RANKING_NAME_INVALID: [
    "Tên hiển thị cần từ 1 đến 60 ký tự hợp lệ.",
    "Enter a display name from 1 to 60 valid characters.",
    "显示名称须为1至60个有效字符。",
  ],
  RANKING_ALIAS_BUSY: [
    "Chưa thể lưu bí danh. Hãy thử lại.",
    "A public label could not be saved. Try again.",
    "暂时无法保存匿名名称，请重试。",
  ],
  FEEDBACK_PAGE_INVALID: [
    "Trang được chọn chưa hợp lệ.",
    "Choose a page in this application.",
    "请选择本应用中的页面。",
  ],
  FEEDBACK_MESSAGE_INVALID: [
    "Hãy nhập nội dung từ 10 đến 4000 ký tự.",
    "Enter 10–4000 characters.",
    "请输入10至4000个字符。",
  ],
  FEEDBACK_NOT_FOUND: [
    "Không tìm thấy góp ý.",
    "Feedback not found.",
    "找不到反馈。",
  ],
  FEEDBACK_REPLAY_MISMATCH: [
    "Lần gửi này đã có nội dung khác. Hãy kiểm tra lại.",
    "This submission already has different content. Check it before retrying.",
    "此提交已有其他内容，请核对后再试。",
  ],
  FEEDBACK_RATE_LIMIT: [
    "Hãy đợi một phút trước khi gửi thêm góp ý.",
    "Wait a minute before sending another suggestion.",
    "请稍等一分钟再发送反馈。",
  ],
  FEEDBACK_DAILY_LIMIT: [
    "Bạn đã đạt giới hạn góp ý hôm nay.",
    "The daily feedback limit has been reached.",
    "今日反馈次数已达上限。",
  ],
  FEEDBACK_REVISION_CONFLICT: [
    "Góp ý vừa được cập nhật. Hãy xem trạng thái mới rồi thử lại.",
    "This feedback was updated. Check its current status and try again.",
    "反馈已更新，请查看最新状态后再试。",
  ],
  FEEDBACK_STATE: [
    "Không thể chuyển sang trạng thái này.",
    "This status transition is not available.",
    "无法切换到此状态。",
  ],
  HELP_HISTORY_CHANGED: [
    "Lịch sử đã được xóa. Hãy gửi câu hỏi mới.",
    "Help history was cleared. Send a new question.",
    "帮助记录已删除，请重新提问。",
  ],
  HELP_DOCUMENT_UNAVAILABLE: [
    "Chưa thể giải thích tài liệu lúc này. Bạn vẫn có thể đọc hoặc tải tài liệu và thử hỏi lại sau.",
    "Document explanations are unavailable right now. You can still read or download the resource and try again later.",
    "暂时无法讲解资料。你仍可阅读或下载资料，稍后再试。",
  ],
  HELP_DOCUMENT_CONTEXT_MISS: [
    "Hãy nêu rõ từ hoặc câu trong tài liệu bạn muốn được giải thích.",
    "Specify the word or sentence in this resource that you want explained.",
    "请指出你希望讲解的资料中的词语或句子。",
  ],
  HELP_SCOPE_CHANGED: [
    "Nội dung đã đổi. Hãy mở lại trang rồi hỏi tiếp.",
    "The content changed. Reopen the page before continuing.",
    "内容已更新，请重新打开页面后继续提问。",
  ],
  HELP_THREAD_NOT_FOUND: [
    "Không tìm thấy cuộc trò chuyện này.",
    "This conversation could not be found.",
    "找不到此对话。",
  ],
  HELP_THREAD_SCOPE: [
    "Cuộc trò chuyện thuộc nội dung khác. Hãy mở cuộc trò chuyện của trang hiện tại.",
    "This conversation belongs to different content. Open the conversation for this page.",
    "此对话属于其他内容，请打开当前页面的对话。",
  ],
  HELP_SCOPE_CONTEXT_MISS: [
    "Hãy hỏi cụ thể về nội dung đang mở. Với câu hỏi ngôn ngữ, hãy mở bài học có từ hoặc câu đó.",
    "Ask about the content currently open. For a language question, open the lesson containing that word or sentence.",
    "请具体询问当前打开的内容。语言问题请先打开包含相关词句的课时。",
  ],
  HELP_HISTORY_EXPIRED: [
    "Câu trả lời đã ra ngoài lịch sử đang lưu. Hãy gửi câu hỏi mới.",
    "This answer is outside the retained history. Send a new question.",
    "此回答已超出保留的历史范围，请重新提问。",
  ],
  HELP_THREAD_LIMIT: [
    "Hãy xóa một cuộc trò chuyện cũ trước khi mở cuộc trò chuyện mới.",
    "Clear an old conversation before starting a new one.",
    "请先清除旧对话，再开始新对话。",
  ],
  HELP_RESPONSE_INVALID: [
    "Chưa có câu trả lời đáng tin cậy. Hãy thử hỏi cụ thể hơn.",
    "A reliable answer is unavailable. Try a more specific question.",
    "暂时无法提供可靠的回答，请尝试更具体的问题。",
  ],
  INVALID_PHONETIC_ANNOTATION: [
    "Phiên âm không khớp văn bản hoặc vị trí từ. Hãy kiểm tra lại nguồn và lưu lại.",
    "The phonetics do not match the text or word positions. Check the source and save again.",
    "音标或拼音与原文或词语位置不匹配，请检查原文后重新保存。",
  ],
  WORK_PRACTICE_INVALID: [
    "Phần viết tay không khớp kiểu luyện hoặc mẫu của bài tập.",
    "The drawing does not match this task's practice type or model.",
    "手写内容与本题的练习类型或范例不匹配。",
  ],
  WORK_DRAWING_LIMIT: [
    "Bản vẽ quá lớn. Hãy bớt nét hoặc tách thành lượt luyện ngắn hơn.",
    "This drawing is too large. Use fewer strokes or a shorter practice session.",
    "手写内容过大，请减少笔画或分成较短的练习。",
  ],
  WORK_DRAWING_INCOMPLETE: [
    "Hãy hoàn thành phần viết tay trước khi nộp.",
    "Complete the handwriting practice before submitting.",
    "请先完成手写练习再提交。",
  ],
  INVALID_WRITING_TASK: [
    "Kiểm tra bậc luyện viết, mẫu chữ, tính tùy chọn và mã nhiệm vụ.",
    "Check writing tiers, character models, optional status and unique task IDs.",
    "请检查书写层级、范字、可选状态以及任务编号是否唯一。",
  ],
  SPEECH_VERSION: [
    "Bài học đã đổi. Giữ bản thu và mở lại bài học.",
    "The lesson changed. Keep your recording and reopen the lesson.",
    "课时已更新。请保留录音并重新打开课时。",
  ],
  SPEECH_REPLAY: [
    "Yêu cầu đã dùng cho bản thu khác. Hãy gửi yêu cầu mới.",
    "This request was used for another recording. Send a new request.",
    "此请求已用于其他录音，请重新提交。",
  ],
  SPEECH_RATE: [
    "Hãy chờ một phút rồi thử lại bản thu.",
    "Wait a minute, then try your recording again.",
    "请等待一分钟后重试录音。",
  ],
  HELP_CONTEXT_MISS: [
    "Hãy hỏi cụ thể về từ, câu hoặc bài tập trong bài học này.",
    "Ask about a specific word, sentence or exercise in this lesson.",
    "请具体询问本课的词语、句子或练习。",
  ],
  HELP_REPLAY_MISMATCH: [
    "Yêu cầu này đã được dùng cho câu hỏi khác. Hãy gửi câu hỏi mới.",
    "This request was used for a different question. Send a new question.",
    "此请求已用于其他问题，请重新提问。",
  ],
  ANSWER_CONFLICT: [
    "Đáp án đã thay đổi trên thiết bị khác. Giữ bản nháp và tải lại lượt kiểm tra.",
    "Answers changed on another device. Keep your draft and reload this assessment.",
    "答案已在其他设备上修改。请保留草稿并重新加载本次测试。",
  ],
  ATTEMPT_CLOSED: [
    "Lượt kiểm tra đã kết thúc.",
    "This assessment has ended.",
    "本次测试已结束。",
  ],
  ATTEMPT_NOT_EXPIRED: [
    "Lượt kiểm tra vẫn còn thời gian.",
    "There is still time remaining in this assessment.",
    "本次测试尚未到时限。",
  ],
  NOT_PLACEMENT: [
    "Thao tác chỉ áp dụng cho kiểm tra đầu vào.",
    "This action applies only to placement assessments.",
    "此操作仅适用于分级测试。",
  ],
  WORK_REPLAY_MISMATCH: [
    "Yêu cầu đã được lưu với nội dung khác.",
    "This request was already saved with different content.",
    "此请求已保存其他内容。",
  ],
  WORK_CONFLICT: [
    "Bài đã được lưu ở nơi khác. Giữ bản nháp và tải bản trên server trước khi sửa tiếp.",
    "This work changed elsewhere. Keep your draft and load the server copy before editing again.",
    "此作业已在其他位置更新。请保留草稿并加载服务器版本后再修改。",
  ],
  WORK_TASK_NOT_FOUND: [
    "Không tìm thấy nhiệm vụ luyện tập.",
    "This practice task was not found.",
    "未找到此练习任务。",
  ],
  WORK_LENGTH: [
    "Bài luyện chưa đáp ứng độ dài yêu cầu.",
    "Your work does not meet the required length.",
    "作业长度不符合要求。",
  ],
  WORK_SUBMIT_REQUIRED: [
    "Hãy lưu bản nộp trước khi tự đánh giá.",
    "Save your submission before self-reviewing it.",
    "请先提交作业，再进行自评。",
  ],
  WORK_REVIEW_INVALID: [
    "Hãy đánh giá đủ các tiêu chí của bài luyện.",
    "Review every criterion for this task.",
    "请完成此任务的所有评价标准。",
  ],
  WORK_SAVE_LIMIT: [
    "Đã đạt giới hạn lưu trong ngày. Hãy thử lại ngày mai.",
    "You have reached today's save limit. Try again tomorrow.",
    "今日保存次数已达上限，请明天再试。",
  ],
  REQUIRED_FIELD: [
    "Hãy nhập trường này.",
    "Complete this field.",
    "请输入此字段。",
  ],
  INPUT_TOO_SHORT: [
    "Nội dung nhập quá ngắn.",
    "This entry is too short.",
    "输入的内容过短。",
  ],
  INPUT_TOO_LONG: [
    "Nội dung nhập quá dài.",
    "This entry is too long.",
    "输入的内容过长。",
  ],
  INVALID_INPUT: [
    "Dữ liệu chưa hợp lệ. Hãy kiểm tra các trường đã nhập.",
    "Some details are invalid. Check the fields you entered.",
    "部分信息无效，请检查填写的内容。",
  ],
  INVALID_EMAIL: [
    "Hãy nhập email hợp lệ.",
    "Enter a valid email address.",
    "请输入有效的邮箱地址。",
  ],
  INVALID_NAME: [
    "Tên hiển thị phải có từ 1 đến 80 ký tự.",
    "Display name must contain 1 to 80 characters.",
    "显示名称须为1至80个字符。",
  ],
  INVALID_PASSWORD: [
    "Mật khẩu phải có từ 10 đến 256 ký tự.",
    "Password must contain 10 to 256 characters.",
    "密码须为10至256个字符。",
  ],
  INVALID_BIRTH_DATE: [
    "Hãy chọn ngày sinh hợp lệ, từ năm 1900 đến hôm nay.",
    "Choose a valid date of birth, from 1900 through today.",
    "请选择1900年至今天之间的有效出生日期。",
  ],
  BIRTH_DATE_LOCKED: [
    "Ngày sinh đã được ghi nhận và khóa thay đổi để bảo vệ an toàn độ tuổi.",
    "Date of birth is locked after registration for age-safety assurance.",
    "出生日期在注册后已锁定，以保障年龄安全规则。",
  ],
  INVALID_CREDENTIALS: [
    "Email hoặc mật khẩu chưa đúng.",
    "Email or password is incorrect.",
    "邮箱或密码不正确。",
  ],
  EMAIL_EXISTS: [
    "Email này đã được đăng ký.",
    "This email address is already registered.",
    "此邮箱已被注册。",
  ],
  INVALID_ORIGIN: [
    "Nguồn yêu cầu chưa được cho phép.",
    "This request origin is not allowed.",
    "此请求来源未获允许。",
  ],
  LOGIN_COOLDOWN: [
    "Hãy đợi một chút rồi đăng nhập lại.",
    "Too many sign-in attempts. Wait a little and try again.",
    "登录尝试过多，请稍后重试。",
  ],
  UNAUTHENTICATED: [
    "Vui lòng đăng nhập.",
    "Please sign in to continue.",
    "请先登录。",
  ],
  SESSION_EXPIRED: [
    "Phiên đăng nhập đã hết hạn.",
    "Your session has expired. Please sign in again.",
    "登录已过期，请重新登录。",
  ],
  FORBIDDEN: [
    "Bạn không có quyền thực hiện thao tác này.",
    "You do not have permission to perform this action.",
    "您没有执行此操作的权限。",
  ],
  CONNECTION_FAILED: [
    "Không thể kết nối. Hãy kiểm tra mạng và thử lại.",
    "Unable to connect. Check your connection and try again.",
    "无法连接，请检查网络后重试。",
  ],
  INTERNAL_ERROR: [
    "Không thể xử lý lúc này. Hãy thử lại.",
    "Unable to complete this action right now. Please try again.",
    "暂时无法完成此操作，请重试。",
  ],
  SERVICE_UNAVAILABLE: [
    "Kết nối dịch vụ đang gián đoạn. Hãy thử lại.",
    "This service is temporarily unavailable. Please try again.",
    "服务暂时不可用，请重试。",
  ],
  AUTHORITY_UNAVAILABLE: [
    "Chưa kiểm tra được phiên đăng nhập. Hãy thử lại.",
    "Unable to check your session right now. Please try again.",
    "暂时无法检查登录状态，请重试。",
  ],
  ACCOUNT_NOT_FOUND: [
    "Không tìm thấy tài khoản.",
    "Account not found.",
    "未找到账户。",
  ],
  SELF_MODIFICATION: [
    "Không thể tự khóa tài khoản quản trị đang dùng.",
    "You cannot disable your current administrator account.",
    "不能停用您当前的管理员账户。",
  ],
  INVALID_TIMEZONE: [
    "Múi giờ chưa hợp lệ.",
    "Choose a valid time zone.",
    "请选择有效的时区。",
  ],
  COURSE_NOT_FOUND: [
    "Không tìm thấy khóa học.",
    "Course not found.",
    "未找到课程。",
  ],
  LESSON_NOT_FOUND: [
    "Không tìm thấy bài học.",
    "Lesson not found.",
    "未找到课文。",
  ],
  ENROLLMENT_REQUIRED: [
    "Hãy đăng ký khóa học trước.",
    "Enroll in the course first.",
    "请先加入课程。",
  ],
  ENROLLMENT_NOT_FOUND: [
    "Không tìm thấy khóa đã đăng ký.",
    "Course enrollment not found.",
    "未找到课程报名记录。",
  ],
  PLACEMENT_REQUIRED: [
    "Hãy kiểm tra đầu vào trước khi bắt đầu bài học.",
    "Complete the placement test before starting lessons.",
    "请先完成分级测试，再开始学习。",
  ],
  ASSESSMENT_UNAVAILABLE: [
    "Khóa học chưa có bài kiểm tra đầu vào.",
    "A placement test is not available for this course yet.",
    "此课程暂未提供分级测试。",
  ],
  ATTEMPT_NOT_FOUND: [
    "Không tìm thấy lượt bài đang làm.",
    "Study attempt not found.",
    "未找到本次练习。",
  ],
  ATTEMPT_EXPIRED: [
    "Lượt bài đã hết hạn.",
    "This attempt has expired.",
    "本次练习已超时。",
  ],
  ATTEMPT_CANCELLED: [
    "Lượt bài đã được dừng.",
    "This attempt has been stopped.",
    "本次练习已停止。",
  ],
  ALREADY_SUBMITTED: [
    "Lượt bài đã được nộp với đáp án khác.",
    "Different answers have already been submitted for this attempt.",
    "本次练习已提交其他答案。",
  ],
  INVALID_ANSWER: [
    "Đáp án phải thuộc lựa chọn.",
    "Select one of the available answers.",
    "请选择提供的答案之一。",
  ],
  UNKNOWN_ANSWER: [
    "Đáp án không thuộc lượt bài này.",
    "An answer does not belong to this attempt.",
    "答案不属于本次练习。",
  ],
  EXAM_NO_HINTS: [
    "Không có trợ giúp khi thi. Hãy nộp hoặc dừng lượt thi trước.",
    "Help is unavailable during a test. Submit or stop the test first.",
    "考试期间不可使用提示，请先提交或停止考试。",
  ],
  CONTEXT_UNAVAILABLE: [
    "Chưa kiểm tra được quyền trợ giúp. Hãy thử lại.",
    "Unable to check access to help. Please try again.",
    "无法检查辅导权限，请重试。",
  ],
  HELP_BUSY: [
    "Trợ giúp đang bận. Hãy thử lại sau.",
    "Learning support is busy. Please try again shortly.",
    "学习辅导繁忙，请稍后重试。",
  ],
  HELP_DEADLINE: [
    "Trợ giúp hết thời gian xử lý; hãy thử lại.",
    "Learning support timed out. Please try again.",
    "学习辅导超时，请重试。",
  ],
  HELP_PENDING: [
    "Bạn có yêu cầu trợ giúp đang xử lý.",
    "A learning support request is already in progress.",
    "已有一项学习辅导请求正在处理。",
  ],
  HELP_RATE_LIMIT: [
    "Hãy chờ trước khi gửi thêm yêu cầu trợ giúp.",
    "Wait a little before requesting more help.",
    "请稍后再请求辅导。",
  ],
  HELP_AI_UNAVAILABLE: [
    "Chưa nhận được câu trả lời đáng tin cậy. Hãy thử lại sau hoặc xem hướng dẫn trong bài.",
    "A reliable answer was not returned. Try again later or check the lesson guidance.",
    "暂未收到可靠答复。请稍后重试，或查看课程讲解。",
  ],
  HELP_AI_LIMIT: [
    "Trợ giúp AI tạm thời chưa sẵn sàng. Bạn vẫn có thể học và dùng hướng dẫn trong bài.",
    "AI help is temporarily unavailable. You can continue studying with the lesson guidance.",
    "AI辅导暂不可用。你仍可继续学习并查看课程讲解。",
  ],
  SPEECH_PROCESSOR_CHANGED: [
    "Dịch vụ nhận dạng đã thay đổi. Hãy mở lại bài và xác nhận lại trước khi gửi.",
    "Speech processing has changed. Reopen the lesson and confirm before sending.",
    "语音处理服务已更改。请重新打开课程并确认后再发送。",
  ],
  SPEECH_LIMIT: [
    "Phản hồi luyện nói tạm thời chưa sẵn sàng. Bạn vẫn có thể nghe mẫu và luyện nói.",
    "Speaking feedback is temporarily unavailable. You can still listen and practice speaking.",
    "口语反馈暂不可用。你仍可听示范并练习口语。",
  ],
  SPEECH_AUDIO_INVALID: [
    "Bản thu chưa hợp lệ. Hãy thu đoạn ngắn từ nửa giây đến 30 giây rồi thử lại.",
    "The recording is invalid. Record between half a second and 30 seconds, then try again.",
    "录音无效。请录制半秒至30秒的片段后重试。",
  ],
  SPEECH_UNAVAILABLE: [
    "Phản hồi luyện nói chưa sẵn sàng. Bạn vẫn có thể nghe mẫu và tiếp tục luyện nói.",
    "Speaking feedback is unavailable. You can still listen to the sample and practise.",
    "口语反馈暂不可用。你仍可听示范并继续练习。",
  ],
  SPEECH_UNCERTAIN: [
    "Chưa nhận được phản hồi tin cậy. Hãy thu đoạn ngắn, rõ tiếng, nghe mẫu và thử lại.",
    "No reliable feedback was returned. Record a short clear passage, listen to the sample and try again.",
    "尚未获得可靠反馈，请录制清楚的短片段，听示范后重试。",
  ],
  ROOM_NOT_FOUND: [
    "Không tìm thấy phòng.",
    "Practice room not found.",
    "未找到练习室。",
  ],
  ROOM_CLOSED: [
    "Phòng không còn hoạt động.",
    "This practice room is closed.",
    "此练习室已关闭。",
  ],
  MATCH_ENDED: [
    "Trận chưa mở hoặc đã kết thúc.",
    "This match has not started or has ended.",
    "比赛尚未开始或已结束。",
  ],
  MATCH_STARTED: [
    "Trận đã bắt đầu. Dùng rời phòng để kết thúc.",
    "The match has started. Use Leave room to exit.",
    "比赛已开始，请使用离开房间退出。",
  ],
  OFFER_ENDED: [
    "Lời mời đã kết thúc.",
    "This matching offer has ended.",
    "此匹配邀请已结束。",
  ],
  PARTNER_BLOCKED: [
    "Không thể kết nối với người dùng này.",
    "You cannot connect with this person.",
    "无法与此用户连接。",
  ],
  NOT_RANKED: [
    "Phòng này không có đề thi.",
    "This room does not have a ranked test.",
    "此房间没有排位测试。",
  ],
  QUEUE_COOLDOWN: [
    "Hãy chờ trước khi ghép lại.",
    "Wait a little before joining the queue again.",
    "请稍后再加入匹配队列。",
  ],
  RANKED_LANGUAGE_REQUIRED: [
    "Thi cần chọn ngôn ngữ Anh hoặc Trung.",
    "Select English or Chinese for a ranked test.",
    "排位测试请选择英语或中文。",
  ],
  LANGUAGE_UNAVAILABLE: [
    "Ngôn ngữ chưa có ngân hàng câu hỏi.",
    "A question bank is not available for this language yet.",
    "此语言暂未提供题库。",
  ],
  COMMUNITY_RESTRICTED: [
    "Quyền cộng đồng đang bị hạn chế. Học cá nhân vẫn sử dụng được.",
    "Community access is restricted. Individual study remains available.",
    "社交功能受限，仍可进行个人学习。",
  ],
  CHAT_RATE_LIMIT: [
    "Gửi quá nhanh. Hãy chờ một chút.",
    "You are sending messages too quickly. Wait a little.",
    "消息发送过快，请稍等。",
  ],
  MESSAGE_CONFLICT: [
    "Mã tin nhắn đã được dùng.",
    "This message identifier has already been used.",
    "此消息编号已被使用。",
  ],
  SELF_BLOCK: [
    "Không thể chặn chính mình.",
    "You cannot block yourself.",
    "不能屏蔽自己。",
  ],
  INVALID_TARGET: [
    "Chỉ báo cáo người đã tham gia phòng này.",
    "Only report someone who participated in this room.",
    "只能举报参加过此房间的用户。",
  ],
  REPORT_NOT_FOUND: [
    "Không tìm thấy báo cáo.",
    "Report not found.",
    "未找到举报记录。",
  ],
  REPORT_RATE_LIMIT: [
    "Đã gửi nhiều báo cáo; hãy chờ xử lý.",
    "You have submitted several reports. Please wait for review.",
    "已提交多项举报，请等待审核。",
  ],
  RESOURCE_NOT_ALLOWED: [
    "Chỉ lưu tài liệu từ nguồn được hỗ trợ.",
    "Only save resources from supported sources.",
    "只能保存来自支持来源的资料。",
  ],
  RESOURCE_NOT_FOUND: [
    "Không tìm thấy tài liệu.",
    "Resource not found.",
    "未找到资料。",
  ],
  NO_DOWNLOADABLE_TEXT: [
    "Nguồn chưa có bản văn bản có thể lưu.",
    "This source has no downloadable text yet.",
    "此来源暂未提供可下载的文本。",
  ],
  SEARCH_UNAVAILABLE: [
    "Nguồn tài liệu đang gián đoạn.",
    "The resource search service is unavailable.",
    "资料搜索服务暂不可用。",
  ],
  LIBRARY_LIMIT_REACHED: [
    "Đã đạt giới hạn 100 tài liệu đã lưu. Hãy xóa bớt trước khi lưu mới.",
    "You have reached the limit of 100 saved resources. Remove one before saving more.",
    "已达到100份已保存资料的上限，请先删除部分后再保存。",
  ],
  LIBRARY_RATE_LIMITED: [
    "Bạn tìm kiếm hoặc lưu tài liệu ngoài quá nhanh. Hãy chờ một phút rồi thử lại.",
    "Too many remote library requests. Wait a minute before trying again.",
    "外部资料请求过于频繁，请等待一分钟后再试。",
  ],
  COURSE_EXISTS: [
    "Mã khóa học đã tồn tại.",
    "This course code already exists.",
    "此课程代码已存在。",
  ],
  COURSE_IMMUTABLE: [
    "Không chuyển bài sang khóa khác.",
    "A lesson cannot be moved to another course.",
    "不能将课文移至其他课程。",
  ],
  ID_MISMATCH: [
    "Mã bài không khớp.",
    "The lesson identifier does not match.",
    "课文编号不匹配。",
  ],
  DUPLICATE_QUESTION: [
    "Mã câu hỏi phải duy nhất trong khóa học.",
    "Question identifiers must be unique within a course.",
    "同一课程中的题目编号须唯一。",
  ],
  VERSION_CONFLICT: [
    "Bài đã được sửa. Hãy tải phiên bản mới.",
    "This lesson has changed. Load the latest version.",
    "课文已更新，请加载最新版本。",
  ],
  LANGUAGE_EXISTS: [
    "Ngôn ngữ này đã tồn tại.",
    "This language already exists.",
    "此语言已存在。",
  ],
  LANGUAGE_NOT_FOUND: [
    "Không tìm thấy ngôn ngữ.",
    "Language not found.",
    "未找到语言。",
  ],
  LANGUAGE_INCOMPLETE: [
    "Cần đủ giáo trình, bản dịch, audio và hồ sơ duyệt trước khi xuất bản.",
    "Complete the curriculum, translations, audio and review evidence before publication.",
    "发布前请完成教材、翻译、音频和审核资料。",
  ],
  MFA_REQUIRED: [
    "Tài khoản quản trị yêu cầu mã xác thực 6 chữ số (TOTP).",
    "Admin account requires a 6-digit authenticator code (TOTP).",
    "管理员账户需要输入 6 位动态验证码（TOTP）。",
  ],
  MFA_ALREADY_ENABLED: [
    "Hãy tắt xác thực 2FA hiện tại trước khi thiết lập mã bí mật mới.",
    "Disable existing TOTP MFA before setting up a new secret.",
    "请先关闭当前的 2FA 验证，再设置新的密钥。",
  ],
  INVALID_MFA_CODE: [
    "Mã xác thực 6 chữ số không đúng hoặc đã sử dụng. Hãy thử mã mới.",
    "Invalid or already used 6-digit code. Enter the latest code.",
    "6 位验证码无效或已使用，请输入最新验证码。",
  ],
  BOT_CHALLENGE_FAILED: [
    "Xác minh chống bot chưa thành công. Hãy thử lại.",
    "Bot verification failed. Please retry.",
    "人机验证未通过，请重试。",
  ],
  INVALID_DOCUMENT_FORMAT: [
    "Định dạng tài liệu không hợp lệ hoặc không được hỗ trợ.",
    "Unsupported or invalid document format.",
    "文档格式无效或不支持。",
  ],
  DOCUMENT_NO_EXTRACTABLE_TEXT: [
    "Không trích xuất được văn bản từ tài liệu (có thể là PDF dạng ảnh quét chưa có OCR).",
    "No extractable text found in document (it may be a scanned image-only PDF without OCR).",
    "未能从文档中提取文本（可能是无 OCR 的扫描图片 PDF）。",
  ],
  USER_DOC_LIMIT_REACHED: [
    "Bạn đã đạt giới hạn tối đa 20 tài liệu học cá nhân.",
    "Maximum 20 personal study documents reached.",
    "已达到最多 20 份个人学习文档的上限。",
  ],
  USER_DOC_NOT_FOUND: [
    "Không tìm thấy tài liệu học này.",
    "Study document not found.",
    "未找到该学习文档。",
  ],
  USER_DOC_BUSY: [
    "Hệ thống đang xử lý tài liệu khác. Hãy thử lại sau ít giây.",
    "Document extraction is busy. Please retry shortly.",
    "文档解析繁忙，请稍后重试。",
  ],
};

export function errorMessage(code: string, locale: Locale): string {
  return (messages[code] ?? messages.INTERNAL_ERROR!)[
    { vi: 0, en: 1, zh: 2 }[locale]
  ]!;
}

export function requestLocale(header?: string): Locale {
  const choices = (header ?? "")
    .split(",")
    .map((entry) => {
      const [language, ...params] = entry.trim().toLowerCase().split(";");
      const quality = params.find((p) => p.trim().startsWith("q="));
      return {
        language: language?.split("-")[0],
        q: quality ? Number(quality.trim().slice(2)) : 1,
      };
    })
    .filter((entry) => Number.isFinite(entry.q) && entry.q > 0 && entry.q <= 1)
    .sort((a, b) => b.q - a.q);
  return (
    (choices.find((entry) => ["vi", "en", "zh"].includes(entry.language ?? ""))
      ?.language as Locale) ?? "vi"
  );
}
