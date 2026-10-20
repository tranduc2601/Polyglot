import type { Locale } from "./index.js";
import type { summarizeObservations } from "./exam-observation.js";

export type ObservationReviewState =
  "open" | "appealed" | "dismissed" | "clarified";
export type ObservationReviewAction =
  "open" | "explain" | "dismiss" | "clarify";
export interface ObservationReviewCase {
  resourceId: string;
  ownerId: string;
  state: ObservationReviewState;
  revision: number;
  summary: ReturnType<typeof summarizeObservations>;
  createdAt: string;
  updatedAt: string;
}
export interface ObservationReview {
  case: ObservationReviewCase;
  actions: {
    action: ObservationReviewAction;
    note: string;
    revision: number;
    actorRole: "learner" | "editor" | "admin";
    createdAt: string;
  }[];
}
export interface ReviewCommand {
  requestId: string;
  note: string;
  expectedRevision?: number;
  action?: Exclude<ObservationReviewAction, "open">;
  ownerId?: string;
}
export const observationReviewCopy = (locale: Locale) =>
  ({
    en: {
      title: "Examination review",
      open: "Under review",
      appealed: "Awaiting reconsideration",
      dismissed: "Closed",
      clarified: "Clarified",
      admin: "Administrator",
      learner: "Learner",
      note: "Your explanation",
      explain: "Send explanation",
      appeal: "Request reconsideration",
      openCase: "Open a review",
      dismiss: "Close review",
      clarify: "Mark clarified",
      reason: "Review note",
      queue: "Examination reviews",
      course: "Course assessments",
      ranked: "Ranked matches",
      resource: "Attempt ID",
      owner: "Learner ID",
      load: "Open record",
      refresh: "Refresh",
      retry: "Send again",
      pending:
        "The previous request has not been confirmed. Send it again to confirm its status.",
      storage:
        "Could not keep this request in this browser. Keep this page open until sending is confirmed.",
      empty: "No review cases yet.",
      maintenance: "Manage older timing records",
      retire: "Process next batch",
      retired: "Records processed",
      loading: "Loading…",
    },
    vi: {
      title: "Rà soát bài thi",
      open: "Đang rà soát",
      appealed: "Chờ xem lại",
      dismissed: "Đã đóng",
      clarified: "Đã làm rõ",
      admin: "Quản trị viên",
      learner: "Học viên",
      note: "Giải thích của bạn",
      explain: "Gửi giải thích",
      appeal: "Yêu cầu xem lại",
      openCase: "Mở hồ sơ rà soát",
      dismiss: "Đóng hồ sơ",
      clarify: "Đánh dấu đã làm rõ",
      reason: "Nội dung rà soát",
      queue: "Hồ sơ rà soát bài thi",
      course: "Bài thi khóa học",
      ranked: "Trận xếp hạng",
      resource: "Mã lượt bài",
      owner: "Mã học viên",
      load: "Mở hồ sơ",
      refresh: "Tải lại",
      retry: "Gửi lại",
      pending:
        "Yêu cầu trước chưa được xác nhận. Hãy gửi lại để xác nhận trạng thái.",
      storage:
        "Chưa thể lưu yêu cầu trên trình duyệt này. Hãy giữ trang mở đến khi xác nhận gửi xong.",
      empty: "Chưa có hồ sơ rà soát.",
      maintenance: "Quản lý thống kê cũ",
      retire: "Xử lý lô tiếp theo",
      retired: "Đã xử lý",
      loading: "Đang tải…",
    },
    zh: {
      title: "测评复核",
      open: "复核中",
      appealed: "等待重新核查",
      dismissed: "已关闭",
      clarified: "已澄清",
      admin: "管理员",
      learner: "学员",
      note: "你的说明",
      explain: "提交说明",
      appeal: "申请重新核查",
      openCase: "发起复核",
      dismiss: "关闭复核",
      clarify: "标记已澄清",
      reason: "复核说明",
      queue: "测评复核记录",
      course: "课程测评",
      ranked: "排位比赛",
      resource: "答题记录编号",
      owner: "学员编号",
      load: "查看记录",
      refresh: "刷新",
      retry: "重新发送",
      pending: "上次请求尚未确认。请重新发送以确认其状态。",
      storage: "无法在此浏览器保存请求。请保持页面打开，直到确认发送成功。",
      empty: "暂无复核记录。",
      maintenance: "管理较早的计时记录",
      retire: "处理下一批",
      retired: "已处理",
      loading: "加载中…",
    },
  })[locale];
