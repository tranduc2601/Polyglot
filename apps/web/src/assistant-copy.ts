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
  },
  vi: {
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
  },
  zh: {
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
  },
};
export const assistantCopy = (locale: Locale) => copy[locale];
