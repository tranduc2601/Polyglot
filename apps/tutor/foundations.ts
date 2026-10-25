import type { Lesson, Locale } from "../../packages/contracts/index.js";

export function foundationEvidence(
  lesson: Lesson,
  question: string,
  locale: Locale,
): string | undefined {
  const language = lesson.audioLocale.split("-")[0],
    q = question.normalize("NFKC").toLowerCase();
  const pick = (vi: string, en: string, zh: string) => ({ vi, en, zh })[locale];
  if (
    language === "en" &&
    /\bi am a student\b/u.test(q) &&
    !/\bi is\b/u.test(q)
  )
    return pick(
      "“I am a student” nghĩa là “Tôi là học sinh/sinh viên”. I = tôi; am = dạng hiện tại của be dùng với I; a student = một học sinh/sinh viên. Ví dụ mới: I am a teacher. = Tôi là giáo viên.",
      "“I am a student” identifies the speaker as a learner. I refers to the speaker; am is the present form of be used with I; a student means someone who studies. New example: I am a teacher.",
      "“I am a student”意思是“我是一名学生”。I 指说话者“我”；am 是 be 与 I 搭配的现在时形式；a student 是“一名学生”。新例句：I am a teacher.（我是一名老师。）",
    );
  if (language === "en" && /\bi (am|is)\b|\bverb (be|to be)\b/u.test(q))
    return pick(
      "Ở thì hiện tại, be đổi theo chủ ngữ: I am; he/she/it is; you/we/they are. Vì vậy phải dùng “I am”, không dùng “I is”. Ví dụ: I am a student. → Tôi là học sinh/sinh viên; She is a teacher. → Cô ấy là giáo viên.",
      "In the present tense, be agrees with its subject: I am; he/she/it is; you/we/they are. Say “I am”, not “I is”. Examples: I am a student. She is a teacher.",
      "现在时 be 的形式与主语搭配：I am；he/she/it is；you/we/they are。因此应说“I am”，不能说“I is”。例如：I am a student.（我是学生。）She is a teacher.（她是老师。）",
    );
  if (language === "en" && q.includes("student") && q.includes("teacher"))
    return pick(
      "student là học sinh/sinh viên, người học; teacher là giáo viên, người dạy. Ví dụ mới: I am a student. My teacher is Ms Li. → Tôi là học sinh/sinh viên. Giáo viên của tôi là cô Li.",
      "A student is a learner; a teacher teaches. New example: I am a student. My teacher is Ms Li. The first sentence describes the learner, the second the person teaching them.",
      "student 是学生，即学习的人；teacher 是老师，即教书的人。新例句：I am a student. My teacher is Ms Li.（我是一名学生。我的老师是李老师。）",
    );
  if (language === "zh" && q.includes("您"))
    return pick(
      "你 (nǐ) và 您 (nín) đều chỉ người đang được nói chuyện cùng. 您 mang sắc thái kính trọng; khi chào giáo viên trong tình huống trang trọng, có thể dùng “老师，您好！” = “Em chào thầy/cô ạ!”. 你 thường dùng với bạn bè hoặc trong cách nói ít trang trọng. Cách xưng hô còn tùy quan hệ và hoàn cảnh, không phải gặp giáo viên là 你 luôn sai.",
      "你 (nǐ) and 您 (nín) both mean “you”. 您 adds respect. In a formal greeting to a teacher, you can say “老师，您好！” (“Hello, teacher.”). 你 is usual among peers or in less formal speech. Register depends on the relationship and setting; using 你 with a teacher is not automatically wrong.",
      "你（nǐ）与您（nín）都指听话者。“您”是敬称。正式向老师问好时，可以说“老师，您好！”。朋友或较随意的场合常用“你”。具体用法也取决于关系和场合，并非对老师用“你”就一定错误。",
    );
  if (
    language === "zh" &&
    (/姓/u.test(q) ||
      q.includes("我叫林月") ||
      (q.includes("叫") && /name|tên|姓名|名字|全名/u.test(q)))
  )
    return pick(
      "姓 (xìng) dùng để nói họ; 叫 (jiào) trong lời giới thiệu nghĩa là “được gọi là”, dùng để nói tên gọi, có thể là cả họ tên. 我姓李。= Tôi họ Lý. 我叫林月。= Tôi tên Lâm Nguyệt. 林 là họ, 月 là tên trong ví dụ này. Không cần tách hoặc bỏ họ sau 叫.",
      "姓 (xìng) introduces a surname; 叫 (jiào) means “be called” in an introduction and can take a full name. 我姓李。= My surname is Li. 我叫林月。= My name is Lin Yue. Here 林 is the surname and 月 the given name. 叫 is not restricted to a given name.",
      "“姓”（xìng）介绍姓氏；“叫”（jiào）在自我介绍中说明叫什么名字，可以接完整姓名。我姓李。说明姓李；我叫林月。说明名字叫林月，此例中林是姓，月是名。“叫”后不必去掉姓氏。",
    );
}
