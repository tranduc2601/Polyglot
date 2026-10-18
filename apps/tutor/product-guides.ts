import type { Locale } from "../../packages/contracts/index.js";

const guides = {
  language: {
    vi: "Đổi ngôn ngữ giao diện ở bộ chọn Tiếng Việt / English / 中文 trên đầu trang. Ngôn ngữ giải thích được chọn riêng trong khóa học; đổi giao diện không đổi ngôn ngữ bạn đang học.",
    en: "Use the Tiếng Việt / English / 中文 selector at the top to change the interface language. Choose the explanation language separately in your course. Changing the interface does not change the language you are learning.",
    zh: "使用页面顶部的 Tiếng Việt / English / 中文 选择器切换界面语言。讲解语言在课程中单独选择。切换界面语言不会改变所学语言。",
  },
  theme: {
    vi: "Chọn Giao diện ở đầu trang hoặc trong Thiết lập: Sáng, Tối hoặc Theo hệ thống. Lựa chọn được lưu theo tài khoản; Theo hệ thống tự đổi theo thiết bị.",
    en: "Use Appearance in the header or Settings to choose Light, Dark or System. Your account remembers the choice. System follows your device appearance.",
    zh: "在顶部或设置中的外观选项选择浅色、深色或跟随系统。账户会保存选择；跟随系统会随设备外观变化。",
  },
  start: {
    vi: "Mở Khóa học, chọn Tiếng Anh hoặc Tiếng Trung rồi chọn khóa phù hợp mục tiêu. Hoàn thành kiểm tra đầu vào trước khi học. Ở Tổng quan, xem bài cần ôn và việc học tiếp theo; trong bài dùng mục lục để chuyển phần.",
    en: "Open Courses, choose English or Chinese, and select a course for your goal. Complete its placement check before studying. Your dashboard shows review work and next study steps. Use lesson contents to move between sections.",
    zh: "打开课程，选择英语或中文，再按学习目标选择课程。先完成入学测评再开始学习。首页会显示复习任务和下一步学习内容；在课时中可用目录切换部分。",
  },
  assessment: {
    vi: "Trợ giúp và phiên âm bị khóa khi đang kiểm tra đầu vào, thi hoặc đấu xếp hạng. Hãy hoàn tất hoặc dừng lượt kiểm tra rồi quay lại luyện tập để nhận hướng dẫn. Đồng hồ và việc nộp bài dùng thời gian máy chủ.",
    en: "Help and phonetics are locked during placement checks, exams and ranked matches. Finish or end the assessment, then return to practice for guidance. Assessment deadlines and submissions use server time.",
    zh: "入学测评、考试和排位赛期间会锁定帮助与拼音提示。完成或结束测评后回到练习即可获得指导。截止时间和提交以服务器时间为准。",
  },
} as const;
export type ProductHelpTopic = keyof typeof guides;
export const productHelpTopics = Object.keys(guides) as ProductHelpTopic[];
export function productGuide(topic: ProductHelpTopic, locale: Locale) {
  return guides[topic][locale];
}
export function productAnswer(question: string, locale: Locale) {
  const q = question.normalize("NFC").toLowerCase();
  if (/(?:password|secret|api.?key|mật khẩu|bí mật|密[码钥])/.test(q)) return;
  const topic =
    /(?:interface language|ui language|ngôn ngữ giao diện|界面语言)/.test(q)
      ? "language"
      : /(?:appearance|theme|dark mode|light mode|giao diện|sáng|tối|外观|深色|浅色)/.test(
            q,
          )
        ? "theme"
        : /(?:placement|exam|ranked|kiểm tra|thi|测评|考试|排位)/.test(q)
          ? "assessment"
          : /(?:start|practice next|study next|bắt đầu|học tiếp|luyện gì|开始|接下来学)/.test(
                q,
              )
            ? "start"
            : null;
  return topic ? productGuide(topic, locale) : undefined;
}
