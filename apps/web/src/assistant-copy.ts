import type { Locale } from "../../../packages/contracts/index.js";
export function questionLocale(question: string, fallback: Locale): Locale {
  const surrounding = question.replace(/["“‘«][^"”’»]*["”’»]/gu, " ");
  if (/[ăâđêôơưáàảãạấầẩẫậắằẳẵặéèẻẽẹíìỉĩịóòỏõọúùủũụýỳỷỹỵ]/iu.test(surrounding))
    return "vi";
  if (
    /\b(why|what|how|explain|please|does|mean|difference|used|instead)\b/iu.test(
      surrounding,
    )
  )
    return "en";
  if (/[\u4e00-\u9fff]/u.test(surrounding)) return "zh";
  return fallback;
}
const copy = {
  en: {
    globalTitle: "Study assistant",
    askResource: "Ask about this resource",
    checking: "Checking study status…",
    product: "Product guide",
    course: "Course guidance",
    resource: "Saved resource",
    resourceAI: "AI explanation with source excerpts",
    citations: "Source excerpts",
    globalEmpty: "Ask about this page or your study steps.",
    locked:
      "Help is locked during an assessment. Finish or end it before returning to practice.",
    reload: "Reopen content",
    topics: {
      language: "Interface language",
      theme: "Appearance",
      start: "Getting started",
      assessment: "During assessments",
    },
    title: "Lesson assistant",
    close: "Close assistant",
    question: "Your question",
    language: "Reply language",
    auto: "Automatic",
    send: "Ask",
    retry: "Try again",
    cancel: "Cancel request",
    empty: "Ask about a word, sentence or exercise in this lesson.",
    waiting: "Preparing your answer…",
    ai: "Lesson guidance selected by AI",
    curriculum: "From this lesson",
    history: "Previous questions",
    clear: "Clear history",
    privacyNotice:
      "AI privacy: Do not enter passwords, IDs, payment cards, or bank numbers; sensitive details are automatically redacted before AI processing.",
  },
  vi: {
    globalTitle: "Trợ lý học tập",
    askResource: "Hỏi về tài liệu này",
    checking: "Đang kiểm tra trạng thái học…",
    product: "Hướng dẫn hệ thống",
    course: "Hướng dẫn khóa học",
    resource: "Tài liệu đã lưu",
    resourceAI: "Giải thích bằng AI kèm trích nguồn",
    citations: "Trích nguồn",
    globalEmpty: "Hỏi về trang này hoặc việc học tiếp theo của bạn.",
    locked:
      "Trợ giúp đang khóa khi kiểm tra. Hãy hoàn tất hoặc dừng lượt kiểm tra rồi quay lại luyện tập.",
    reload: "Mở lại nội dung",
    topics: {
      language: "Ngôn ngữ giao diện",
      theme: "Giao diện",
      start: "Bắt đầu học",
      assessment: "Khi kiểm tra",
    },
    title: "Trợ lý bài học",
    close: "Đóng trợ lý",
    question: "Câu hỏi của bạn",
    language: "Ngôn ngữ trả lời",
    auto: "Tự động",
    send: "Hỏi",
    retry: "Thử lại",
    cancel: "Huỷ yêu cầu",
    empty: "Hỏi về từ, câu hoặc bài tập trong bài học này.",
    waiting: "Đang chuẩn bị câu trả lời…",
    ai: "Giải thích từ bài học do AI chọn",
    curriculum: "Từ bài học này",
    history: "Các câu hỏi trước",
    clear: "Xoá lịch sử",
    privacyNotice:
      "Bảo mật AI: Không nhập mật khẩu, giấy tờ tùy thân, số thẻ hoặc tài khoản ngân hàng; thông tin nhạy cảm được tự động ẩn trước khi xử lý bằng AI.",
  },
  zh: {
    globalTitle: "学习助手",
    askResource: "询问此资料",
    checking: "正在检查学习状态…",
    product: "使用指南",
    course: "课程指导",
    resource: "已保存的资料",
    resourceAI: "AI讲解及原文引用",
    citations: "原文引用",
    globalEmpty: "可以询问当前页面或下一步学习安排。",
    locked: "测评期间已锁定帮助。请完成或结束测评后回到练习。",
    reload: "重新打开内容",
    topics: {
      language: "界面语言",
      theme: "外观",
      start: "开始学习",
      assessment: "测评期间",
    },
    title: "课程助手",
    close: "关闭助手",
    question: "你的问题",
    language: "回复语言",
    auto: "自动",
    send: "提问",
    retry: "重试",
    cancel: "取消请求",
    empty: "可以询问本课的词语、句子或练习。",
    waiting: "正在准备回答…",
    ai: "AI选取的课程讲解",
    curriculum: "来自本课",
    history: "之前的问题",
    clear: "清除历史",
    privacyNotice:
      "AI 隐私提示：请勿输入密码、证件号、银行卡或账号信息；敏感信息在发送至 AI 处理前会自动脱敏。",
  },
};
export const assistantCopy = (locale: Locale) => copy[locale];
