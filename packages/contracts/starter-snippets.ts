import type { Question } from "./index.js";

export interface StarterQuestion extends Question {
  answer: string;
  feedback: string;
}

export const normalizeAnswer = (value: string): string =>
  value
    .normalize("NFKC")
    .trim()
    .replace(/\s+/g, " ")
    .replace(/[.!?。！？]+$/u, "")
    .toLowerCase();

export const EN_INTRODUCTIONS_QUESTIONS: readonly StarterQuestion[] = [
  {
    id: "en-introductions-q1",
    prompt: "I ___ a student.",
    options: ["am", "is", "are"],
    answer: "am",
    feedback: "Dùng “am” với chủ ngữ “I”.",
    type: "choice",
    skill: "reading",
  },
  {
    id: "en-introductions-q2",
    prompt: "A person who studies is a ___.",
    options: ["teacher", "student", "driver"],
    answer: "student",
    feedback: "“Student” là học sinh hoặc sinh viên.",
    type: "choice",
    skill: "reading",
  },
  {
    id: "en-introductions-q3",
    prompt: "Write: I / am / a / student",
    answer: "I am a student",
    feedback: "I am a student",
    type: "typing",
    skill: "typing",
  },
];

export const FOUNDATION_STUDY_NOTES: Record<"en" | "zh", string> = {
  en: [
    "Hello. I am a student. My name is Lan.\n“I am” dùng để nói mình là ai. Trong “I am a student”, “a student” là một học sinh hoặc sinh viên. Hãy nghe mẫu rồi đọc từng câu.\nUse “I am” to introduce who you are. “A student” describes a person who studies. Listen, then read one sentence at a time.\n用“I am”介绍自己。“A student”表示一名学生。先听，再逐句朗读。",
    "Hello. What is your name? My name is Lan. Nice to meet you.\nDùng “What is your name?” để hỏi tên. “Nice to meet you” thường dùng khi gặp nhau lần đầu.\nAsk “What is your name?” and respond with “My name is…”. Use “Nice to meet you” for a first meeting.\n用“What is your name?”询问姓名，回答“My name is…”。初次见面可以说“Nice to meet you”。",
    "I wake up at seven. I study English in the morning. I read a book at night.\nDùng hiện tại đơn để nói về thói quen. “At seven” chỉ giờ, “in the morning” chỉ buổi sáng.\nUse the present simple for habits. “At seven” names a time, and “in the morning” names a part of the day.\n用一般现在时描述习惯。“At seven”表示具体时间，“in the morning”表示早上。",
    "Where do you live? I live in Hanoi. What do you study? I study English.\n“Where” hỏi địa điểm; “what” hỏi điều gì. Với động từ thường, câu hỏi ở đây dùng “do”.\nUse “where” for a place and “what” for information. These questions use “do” with the main verb.\n“Where”询问地点，“what”询问信息。这些疑问句使用助动词“do”。",
  ].join("\n\n"),
  zh: [
    "你好。我叫小明。很高兴认识你。\n“你好” là lời chào. “我叫…” dùng để giới thiệu tên. Nghe từng câu và chú ý sự thay đổi cao độ.\n“你好” is a greeting. Use “我叫…” to say your name. Listen to the pitch movement in each phrase.\n“你好”是问候语。“我叫……”用来介绍名字。先听每句话，再练习。",
    "我是学生。你是老师吗？我不是老师。\n“是” nối người với danh tính: “我是学生”. “不是” là phủ định. Thêm “吗” để hỏi có/không.\n“是” connects a person with an identity. “不是” makes it negative. Add “吗” for a yes/no question.\n“是”表示身份。“不是”表示否定。句末加“吗”可以构成是非问句。",
    "人。口。日。一个人。一张口。一天。\n“人” là người, “口” là miệng, “日” có nghĩa ngày hoặc mặt trời. Học từng chữ và xem thứ tự nét trước khi tự viết.\n“人” means person, “口” means mouth, and “日” can mean day or sun. Study each character and its stroke order before writing from memory.\n“人”“口”“日”都是基础汉字。先观察字形和笔顺，再自己练习。",
  ].join("\n\n"),
};
