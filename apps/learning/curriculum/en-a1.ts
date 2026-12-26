import type { Course } from "../../../packages/contracts/index.js";
import type { ContentLesson, ContentQuestion } from "../content-types.js";

type Triple = [string, string, string];
type Unit = NonNullable<ContentLesson["unit"]>;
export const L = (vi: string, en: string, zh: string) => ({ vi, en, zh });
export const choice = (
  prompt: string,
  options: string[],
  correct: number,
  feedback: string,
): Omit<ContentQuestion, "id"> => ({
  prompt,
  options,
  answer: options[correct]!,
  feedback,
  type: "choice",
  skill: "reading",
});
export const typing = (
  prompt: string,
  answer: string,
  feedback: string,
): Omit<ContentQuestion, "id"> => ({
  prompt,
  answer,
  feedback,
  type: "typing",
  skill: "typing",
});
export const point = (
  title: Triple,
  explanation: Triple,
  examples: Triple[],
): Unit["teachingPoints"][number] => ({
  title: L(...title),
  explanation: L(...explanation),
  examples: examples.map(([text, vi, zh]) => ({
    text,
    translation: L(vi, text, zh),
  })),
});
export const task = (
  kind: "writing" | "speaking",
  prompt: Triple,
  model: string,
  limits: [number, number],
  rubric: Triple[],
): Unit["tasks"][number] => ({
  id: kind,
  kind,
  prompt: L(...prompt),
  model,
  minLength: limits[0],
  maxLength: limits[1],
  lengthUnit: "words",
  rubric: rubric.map((item) => L(...item)),
});
export interface Definition {
  title: Triple;
  text: string;
  translation: [string, string];
  explanation: Triple;
  objectives: Triple[];
  points: Unit["teachingPoints"];
  vocabulary: [string, string, string, string][];
  questions: Omit<ContentQuestion, "id">[];
  pronunciation: [string, string, string, string][];
  tasks: Unit["tasks"];
  review: Triple[];
  minutes?: number;
}
export function buildLesson(
  band: "A1" | "A2",
  position: number,
  definition: Definition,
): ContentLesson {
  const courseId = `en-${band.toLowerCase()}`,
    id = `${courseId}-${String(position).padStart(2, "0")}`;
  return {
    id,
    courseId,
    title: L(...definition.title),
    skill: position % 3 === 0 ? "listening" : "reading",
    level: band === "A1" ? 1 : 2,
    position,
    minutes: definition.minutes ?? (band === "A1" ? 25 : 30),
    version: 1,
    text: definition.text,
    audioLocale: "en-US",
    explanation: L(...definition.explanation),
    vocabulary: definition.vocabulary.map(([term, vi, en, zh]) => ({
      term,
      meaning: L(vi, en, zh),
    })),
    questions: definition.questions.map((question, index) => ({
      id: `${id}-q${index + 1}`,
      ...question,
    })),
    unit: {
      band,
      objectives: definition.objectives.map((item) => L(...item)),
      readingTranslation: L(
        definition.translation[0],
        definition.text,
        definition.translation[1],
      ),
      teachingPoints: definition.points,
      pronunciation: definition.pronunciation.map(([text, vi, en, zh]) => ({
        text,
        guide: L(vi, en, zh),
      })),
      tasks: definition.tasks.map((item) => ({
        ...item,
        id: `${id}-${item.kind}`,
      })),
      review: definition.review.map((item) => L(...item)),
      sources: [
        {
          title:
            "Council of Europe: CEFR Companion Volume 2020 — authoring reference, not certification",
          url: "https://www.coe.int/en/web/common-european-framework-reference-languages/cefr-companion-volume-and-its-language-versions",
        },
      ],
    },
  };
}

export const course: Course = {
  id: "en-a1",
  language: "en",
  level: "A1",
  lessonCount: 12,
  script: "Latin",
  title: L(
    "Tiếng Anh A1: bắt đầu giao tiếp",
    "English A1: first conversations",
    "英语A1：初步交流",
  ),
  description: L(
    "Mười hai bài từ giới thiệu bản thân đến xử lý một ngày đi chơi; có đọc, nghe, viết và nói.",
    "Twelve connected units from introductions to planning a day out, with reading, listening, writing and speaking.",
    "十二个循序渐进单元，从自我介绍到安排外出，练习读、听、写、说。",
  ),
};

const definitions: Definition[] = [
  {
    title: [
      "Ngày đầu ở lớp tiếng Anh",
      "The first day at English class",
      "英语课的第一天",
    ],
    text: "Hello. My name is Linh. I am from Vietnam. I am a student in a new English class. This is Ben. He is from Canada. He is a cook. Our teacher is Maya. She is from India. We are in Room Four. Ben: Are you a teacher, Linh? Linh: No, I am not. I am a student. Are you new here? Ben: Yes, I am. Maya: Welcome! This is your classroom. Linh: Thank you. It is small, but it is bright. Ben and I are happy here.",
    translation: [
      "Xin chào. Tôi tên là Linh. Tôi đến từ Việt Nam. Tôi là học viên trong một lớp tiếng Anh mới. Đây là Ben. Anh ấy đến từ Canada. Anh ấy là đầu bếp. Giáo viên của chúng tôi là Maya. Cô ấy đến từ Ấn Độ. Chúng tôi ở phòng số bốn. Ben: Linh, bạn là giáo viên à? Linh: Không, tôi không phải. Tôi là học viên. Bạn mới đến đây à? Ben: Vâng, đúng vậy. Maya: Chào mừng! Đây là lớp học của các bạn. Linh: Cảm ơn cô. Phòng nhỏ nhưng sáng. Ben và tôi vui khi ở đây.",
      "你好，我叫Linh。我来自越南。我是一个新英语班的学生。这是Ben。他来自加拿大。他是厨师。我们的老师叫Maya。她来自印度。我们在四号教室。Ben：Linh，你是老师吗？Linh：不，我不是。我是学生。你是新来的吗？Ben：是的。Maya：欢迎！这是你们的教室。Linh：谢谢。教室虽小，但很明亮。Ben和我在这里很开心。",
    ],
    explanation: [
      "Dùng am/is/are để nói tên, nghề nghiệp và nơi đến; đảo be trước chủ ngữ khi hỏi.",
      "Use am/is/are for identity and origin. Put be before the subject in a question.",
      "用am/is/are介绍身份和来自哪里，提问时把be放在主语前。",
    ],
    objectives: [
      [
        "Giới thiệu tên, quê và vai trò bằng ba câu.",
        "Introduce your name, origin and role in three sentences.",
        "用三句话介绍姓名、来自哪里和身份。",
      ],
      [
        "Hỏi và trả lời câu hỏi be ngắn.",
        "Ask and answer a short question with be.",
        "用be提出并回答简单问题。",
      ],
    ],
    points: [
      point(
        ["Chọn dạng be", "Choose a form of be", "选择be的形式"],
        [
          "I đi với am; he/she/it với is; you/we/they với are. Nghề số ít thường có a.",
          "Use am with I, is with he/she/it, and are with you/we/they. A singular job usually needs a.",
          "I用am，he/she/it用is，you/we/they用are。单数职业通常加a。",
        ],
        [
          ["I am a student.", "Tôi là học viên.", "我是一名学生。"],
          [
            "She is a cook. We are students.",
            "Cô ấy là đầu bếp. Chúng tôi là học viên.",
            "她是厨师。我们是学生。",
          ],
        ],
      ),
      point(
        ["Hỏi và phủ định", "Questions and negatives", "疑问和否定"],
        [
          "Đổi vị trí be và chủ ngữ để hỏi. Thêm not sau be để phủ định; trả lời ngắn vẫn cần be.",
          "Move be before the subject to ask a question. Add not after be for a negative; retain be in short answers.",
          "把be放在主语前构成问句，be后加not构成否定，简短回答也要保留be。",
        ],
        [
          [
            "Are you new? Yes, I am.",
            "Bạn mới đến à? Vâng.",
            "你是新来的吗？是的。",
          ],
          [
            "He is not a teacher.",
            "Anh ấy không phải giáo viên.",
            "他不是老师。",
          ],
        ],
      ),
    ],
    vocabulary: [
      ["hello", "xin chào", "a greeting", "你好"],
      ["name", "tên", "what a person is called", "名字"],
      ["from", "đến từ", "showing origin", "来自"],
      ["student", "học viên", "someone who studies", "学生"],
      ["class", "lớp", "a group learning together", "班级"],
      ["cook", "đầu bếp", "a person who prepares food", "厨师"],
      ["teacher", "giáo viên", "someone who teaches", "老师"],
      ["room", "phòng", "part of a building", "房间"],
      ["new", "mới", "not here before", "新的"],
      ["welcome", "chào mừng", "a greeting to a new person", "欢迎"],
      ["small", "nhỏ", "not large", "小的"],
      ["bright", "sáng", "full of light", "明亮的"],
    ],
    questions: [
      choice(
        "Who is from Canada?",
        ["Maya", "Ben", "Linh"],
        1,
        "Ben is from Canada; Maya is from India.",
      ),
      choice(
        "What is Linh's role?",
        ["A teacher", "A cook", "A student"],
        2,
        "Linh corrects Ben: she is a student.",
      ),
      choice(
        "Why can a small room still feel pleasant here?",
        ["It is bright", "It is empty", "It is in Canada"],
        0,
        "The passage contrasts small with bright.",
      ),
      choice(
        "Maya ___ our teacher.",
        ["am", "are", "is"],
        2,
        "Maya is one person: use is.",
      ),
      choice(
        "Which question matches 'Yes, I am'?",
        ["Is she new?", "Are you new?", "Are they new?"],
        1,
        "You in the question becomes I in the answer.",
      ),
      choice(
        "Which sentence introduces a job correctly?",
        ["He a cook", "He are a cook", "He is a cook"],
        2,
        "Include is and a before the singular job.",
      ),
      typing(
        "Make a negative sentence: I / be / not / a teacher. Use the full form.",
        "I am not a teacher",
        "Put not directly after am.",
      ),
    ],
    pronunciation: [
      [
        "I am a student.",
        "Nhấn student; nói am nhẹ hơn nhưng giữ âm cuối m.",
        "Stress student. Say am more lightly, keeping the final m audible.",
        "重读student，am轻读，但保留末尾的m音。",
      ],
      [
        "Are you new?",
        "Đọc liền are you, rồi nâng giọng nhẹ nếu hỏi thông tin có/không; giọng điệu có thể thay đổi theo ngữ cảnh.",
        "Link are and you smoothly. A gentle rise can mark a yes/no question; intonation varies with context.",
        "自然连接are和you，是非问句可稍升调，语调也随语境变化。",
      ],
    ],
    tasks: [
      task(
        "writing",
        [
          "Viết giới thiệu 25–55 từ: tên, quê, vai trò và lớp; thêm một phủ định.",
          "Write a 25–55 word introduction with name, origin, role, class and one negative.",
          "写25–55词的介绍，包括姓名、来源、身份、班级和一个否定句。",
        ],
        "Hello. My name is Nia. I am from Kenya. I am a student in an English class. I am not a teacher. My classroom is small and bright. I am happy here.",
        [25, 55],
        [
          [
            "Có đủ tên, quê và vai trò.",
            "Include name, origin and role.",
            "包括姓名、来源和身份。",
          ],
          [
            "Dùng đúng am/is/are và not.",
            "Use am/is/are and not accurately.",
            "正确使用am/is/are和not。",
          ],
          [
            "Viết hoa tên và kết thúc câu.",
            "Capitalize names and finish sentences.",
            "姓名大写，句子有结束标点。",
          ],
        ],
      ),
      task(
        "speaking",
        [
          "Đóng vai gặp bạn mới; chào, giới thiệu và hỏi một câu be.",
          "Role-play meeting a new classmate: greet, introduce yourself and ask a be question.",
          "模拟认识新同学：问候、自我介绍并用be提问。",
        ],
        "Hello. I am Nia. I am from Kenya, and I am a student. Are you new here? Yes, I am. Nice to meet you. Our teacher is Maya.",
        [20, 55],
        [
          [
            "Chào và hỏi người nghe.",
            "Greet and address your listener.",
            "问候并向对方提问。",
          ],
          [
            "Giữ be trong câu trả lời ngắn.",
            "Keep be in short answers.",
            "简短回答保留be。",
          ],
          [
            "Đọc rõ tên và vai trò, không cần giống giọng bản ngữ.",
            "Make names and roles clear; a native accent is unnecessary.",
            "姓名和身份清楚，不要求母语口音。",
          ],
        ],
      ),
    ],
    review: [
      [
        "Không nhìn mẫu, nói ba câu về bạn.",
        "Without the model, say three facts about yourself.",
        "不看范例，说出三条个人信息。",
      ],
      [
        "Đổi I thành she trong một câu; be thay đổi thế nào?",
        "Change I to she in one sentence. How does be change?",
        "把一句话中的I换成she，be如何变化？",
      ],
    ],
  },
  {
    title: [
      "Ảnh gia đình và đồ dùng",
      "A family photo and our things",
      "家庭照片和物品",
    ],
    text: "This is my family photo. I am on the left. My sister is beside me. Her name is Mai. Our parents are behind us. Their names are Hoa and Minh. My father is a driver. My mother is a nurse. This is our little brother, An. He is six. His bag is blue. Mai's bag is red. My bag is green. Ben: Is that your phone? Linh: No. It is Mai's phone. My phone is on the table. Ben: Your family is friendly. Linh: Thank you. We are together on Sunday.",
    translation: [
      "Đây là ảnh gia đình tôi. Tôi ở bên trái. Chị tôi ở cạnh tôi. Chị tên là Mai. Bố mẹ chúng tôi ở phía sau chúng tôi. Họ tên là Hoa và Minh. Bố tôi là tài xế. Mẹ tôi là y tá. Đây là em trai nhỏ của chúng tôi, An. Em sáu tuổi. Cặp của em màu xanh dương. Cặp của Mai màu đỏ. Cặp của tôi màu xanh lá. Ben: Đó có phải điện thoại của bạn không? Linh: Không. Đó là điện thoại của Mai. Điện thoại của tôi ở trên bàn. Ben: Gia đình bạn thật thân thiện. Linh: Cảm ơn bạn. Chúng tôi ở bên nhau vào Chủ nhật.",
      "这是我的家庭照片。我在左边。我姐姐在我旁边。她叫Mai。我们的父母在我们后面。他们叫Hoa和Minh。我父亲是司机。我母亲是护士。这是我们的小弟弟An。他六岁。他的书包是蓝色的。Mai的书包是红色的。我的书包是绿色的。Ben：那是你的手机吗？Linh：不是，那是Mai的手机。我的手机在桌上。Ben：你家人很友好。Linh：谢谢。我们星期日在一起。",
    ],
    explanation: [
      "Phân biệt người làm chủ ngữ và từ chỉ sở hữu; dùng tên + 's cho người sở hữu.",
      "Distinguish subject pronouns from possessive determiners. Use a name plus 's to show ownership.",
      "区分主语代词与物主限定词，用姓名加's表示所属。",
    ],
    objectives: [
      [
        "Mô tả các thành viên gia đình bằng he/she/they.",
        "Describe family members with he/she/they.",
        "用he/she/they描述家庭成员。",
      ],
      [
        "Xác định đồ của ai bằng my/her/their và 's.",
        "Identify ownership with my/her/their and 's.",
        "用my/her/their和's说明物品属于谁。",
      ],
    ],
    points: [
      point(
        ["Người và sở hữu", "People and possession", "人物和所属"],
        [
          "He/she/they đứng làm chủ ngữ; his/her/their đứng trước danh từ, không đứng một mình trong cấu trúc này.",
          "He/she/they are subjects. His/her/their go before a noun in these patterns.",
          "he/she/they作主语，his/her/their在这些结构中放在名词前。",
        ],
        [
          [
            "She is my sister. Her bag is red.",
            "Cô ấy là chị tôi. Cặp cô ấy màu đỏ.",
            "她是我的姐姐，她的包是红色的。",
          ],
          [
            "They are our parents. Their names are Hoa and Minh.",
            "Họ là bố mẹ chúng tôi. Tên họ là Hoa và Minh.",
            "他们是我们的父母，名字是Hoa和Minh。",
          ],
        ],
      ),
      point(
        ["Sở hữu bằng tên", "Possession with names", "用姓名表示所属"],
        [
          "Thêm 's sau tên một người để nói đồ thuộc người đó. Your có thể nói với một hoặc nhiều người.",
          "Add 's after one person's name for ownership. Your can address one person or several people.",
          "一个人的名字后加's表示所属。your可指一个或多个人的。",
        ],
        [
          [
            "Mai's phone is on the table.",
            "Điện thoại của Mai ở trên bàn.",
            "Mai的手机在桌上。",
          ],
          [
            "Is this your bag?",
            "Đây có phải cặp của bạn không?",
            "这是你的包吗？",
          ],
        ],
      ),
    ],
    vocabulary: [
      ["family", "gia đình", "people related to you", "家庭"],
      ["photo", "ảnh", "a picture made with a camera", "照片"],
      ["sister", "chị/em gái", "a female sibling", "姐妹"],
      ["brother", "anh/em trai", "a male sibling", "兄弟"],
      ["parents", "bố mẹ", "mother and father", "父母"],
      ["father", "bố", "a male parent", "父亲"],
      ["mother", "mẹ", "a female parent", "母亲"],
      ["driver", "tài xế", "a person who drives", "司机"],
      ["nurse", "y tá", "a person who cares for patients", "护士"],
      ["bag", "túi/cặp", "something for carrying things", "包"],
      ["phone", "điện thoại", "a device for calling", "手机"],
      ["friendly", "thân thiện", "kind and pleasant to people", "友好的"],
    ],
    questions: [
      choice(
        "Who is six?",
        ["Mai", "An", "Ben"],
        1,
        "An is the little brother and is six.",
      ),
      choice(
        "Whose phone does Ben first point to?",
        ["Linh's", "Minh's", "Mai's"],
        2,
        "Linh says it is Mai's phone.",
      ),
      choice(
        "Which bag belongs to Linh?",
        ["The green bag", "The blue bag", "The red bag"],
        0,
        "Linh calls the green bag my bag.",
      ),
      choice(
        "Mai is my sister. ___ bag is red.",
        ["She", "Her", "He"],
        1,
        "Her goes before the noun bag.",
      ),
      choice(
        "Hoa and Minh are parents. ___ are behind us.",
        ["Their", "Our", "They"],
        2,
        "They is a subject; their needs a following noun.",
      ),
      choice(
        "Choose the correct ownership phrase.",
        ["Mai phone", "Mai's phone", "Mai is phone"],
        1,
        "A name plus 's marks possession.",
      ),
      typing(
        "Replace 'Linh and Mai' with a pronoun: Linh and Mai are sisters.",
        "They are sisters",
        "Use they for two people.",
      ),
    ],
    pronunciation: [
      [
        "his bag; her bag",
        "Giữ h nhẹ ở đầu his/her; nối phụ âm cuối với bag mà không thêm nguyên âm.",
        "Use a light initial h in his/her; avoid adding a vowel between the words.",
        "his/her开头轻发h，词间不要额外加元音。",
      ],
      [
        "Mai's phone",
        "'s trong cụm này có thể đọc /z/; giữ phone là một âm tiết.",
        "The possessive ending here is voiced /z/. Keep phone as one syllable.",
        "这里的所有格结尾可读浊音/z/，phone保持一个音节。",
      ],
    ],
    tasks: [
      task(
        "writing",
        [
          "Mô tả ảnh gia đình thật hoặc tưởng tượng và ba món đồ của họ.",
          "Describe a real or invented family photo and three people's belongings.",
          "描述真实或虚构的家庭照片，以及三个人的物品。",
        ],
        "This is my family. My mother is a nurse. Her bag is red. My father is a driver. His phone is black. My sister is a student. My sister's book is blue. We are together.",
        [30, 65],
        [
          [
            "Giới thiệu ít nhất ba người.",
            "Introduce at least three people.",
            "至少介绍三个人。",
          ],
          [
            "Ghép đúng he/his và she/her.",
            "Match he/his and she/her correctly.",
            "正确搭配he/his和she/her。",
          ],
          [
            "Có một cụm tên + 's.",
            "Use one name plus 's phrase.",
            "使用一个姓名加's的短语。",
          ],
        ],
      ),
      task(
        "speaking",
        [
          "Nói về hai người và hỏi đồ vật thuộc ai.",
          "Talk about two people and ask who owns an object.",
          "谈论两个人并询问一个物品属于谁。",
        ],
        "This is my brother. His name is An. He is six. This is my sister, Mai. Her bag is red. Is this Mai's phone? Yes, it is. My phone is green.",
        [25, 65],
        [
          [
            "Đại từ giúp người nghe hiểu đúng người.",
            "Pronouns clearly identify each person.",
            "代词明确指向人物。",
          ],
          [
            "Hỏi và trả lời về sở hữu.",
            "Ask and answer about ownership.",
            "提出并回答所属问题。",
          ],
          [
            "Đọc rõ tên và đuôi sở hữu.",
            "Make names and possessive endings clear.",
            "姓名和所有格结尾清晰。",
          ],
        ],
      ),
    ],
    review: [
      [
        "Đổi câu về anh trai thành câu về chị gái.",
        "Change a sentence about a brother to one about a sister.",
        "把关于兄弟的句子改成关于姐妹的。",
      ],
      [
        "Chỉ ba đồ vật và nói ai sở hữu, không nhìn mẫu.",
        "Point to three objects and name their owners without the model.",
        "不看范例，指出三件物品并说明主人。",
      ],
    ],
  },
  {
    title: ["Đồ dùng cho buổi học", "Things for a class", "上课需要的物品"],
    text: "Our English class has a new table. On the table are a book, an orange notebook and three pencils. The book is for Maya. The notebook is for Linh. Two pencils are blue, and one pencil is black. Ben has a small box. In his box are four erasers and two rulers. Maya: Please take a pencil and an eraser. Linh: Is this the English book? Maya: Yes. The book is green. Ben: Are these rulers for us? Maya: Yes, they are. Please put the rulers beside the notebook. Our table is ready.",
    translation: [
      "Lớp tiếng Anh của chúng tôi có một chiếc bàn mới. Trên bàn có một quyển sách, một quyển vở màu cam và ba bút chì. Sách dành cho Maya. Vở dành cho Linh. Hai bút chì màu xanh dương và một bút chì màu đen. Ben có một hộp nhỏ. Trong hộp của anh ấy có bốn cục tẩy và hai thước kẻ. Maya: Các em hãy lấy một bút chì và một cục tẩy. Linh: Đây có phải sách tiếng Anh không cô? Maya: Đúng vậy. Quyển sách màu xanh lá. Ben: Những thước này dành cho chúng em à? Maya: Đúng vậy. Hãy đặt thước cạnh quyển vở. Bàn của chúng tôi đã sẵn sàng.",
      "我们英语班有一张新桌子。桌上有一本书、一本橙色笔记本和三支铅笔。书是给Maya的。笔记本是给Linh的。两支铅笔是蓝色的，一支是黑色的。Ben有一个小盒子。他的盒子里有四块橡皮和两把尺子。Maya：请拿一支铅笔和一块橡皮。Linh：这是英语书吗？Maya：是的。这本书是绿色的。Ben：这些尺子是给我们的吗？Maya：是的。请把尺子放在笔记本旁边。我们的桌子准备好了。",
    ],
    explanation: [
      "A/an giới thiệu một vật chưa xác định; the chỉ vật đã biết. Phần lớn danh từ đếm được thêm s ở số nhiều.",
      "A/an introduces one unspecified thing; the identifies a known thing. Most count nouns add s in the plural.",
      "a/an引入一个未明确的物品，the指已知物品，多数可数名词复数加s。",
    ],
    objectives: [
      [
        "Chọn a/an/the theo âm đầu và ngữ cảnh.",
        "Choose a/an/the using the first sound and context.",
        "根据首音和语境选择a/an/the。",
      ],
      [
        "Mô tả vật số ít và số nhiều.",
        "Describe singular and plural objects.",
        "描述单数和复数物品。",
      ],
    ],
    points: [
      point(
        [
          "Một vật mới và vật đã biết",
          "New and known objects",
          "新提到和已知物品",
        ],
        [
          "Dùng an trước âm nguyên âm, không chỉ nhìn chữ đầu. Khi người nghe biết vật nào, dùng the.",
          "Use an before a vowel sound, not simply a vowel letter. Use the when the listener knows which object.",
          "an用于元音音素前，而不仅看首字母。对方知道具体哪个物品时用the。",
        ],
        [
          [
            "I have an eraser. The eraser is blue.",
            "Tôi có một tẩy. Tẩy đó xanh dương.",
            "我有一块橡皮，那块橡皮是蓝色的。",
          ],
          [
            "This is a book and an orange notebook.",
            "Đây là một sách và một vở màu cam.",
            "这是一本书和一本橙色笔记本。",
          ],
        ],
      ),
      point(
        [
          "Số nhiều và this/these",
          "Plurals and this/these",
          "复数与this/these",
        ],
        [
          "Thêm s cho book/books; thêm es sau box thành boxes. This đi với is, these đi với are.",
          "Add s: book/books. Add es to box: boxes. This takes is; these takes are.",
          "book复数加s，box复数加es。this搭配is，these搭配are。",
        ],
        [
          ["This pencil is black.", "Bút chì này đen.", "这支铅笔是黑色的。"],
          ["These boxes are small.", "Những hộp này nhỏ.", "这些盒子很小。"],
        ],
      ),
    ],
    vocabulary: [
      ["table", "bàn", "a surface for work or meals", "桌子"],
      ["book", "sách", "pages for reading", "书"],
      ["notebook", "vở", "a book for writing notes", "笔记本"],
      ["pencil", "bút chì", "a tool for writing in graphite", "铅笔"],
      ["box", "hộp", "a container with sides", "盒子"],
      ["eraser", "tẩy", "a tool for removing pencil marks", "橡皮"],
      ["ruler", "thước", "a tool for measuring", "尺子"],
      ["orange", "màu cam", "the color of an orange fruit", "橙色"],
      ["black", "đen", "a very dark color", "黑色"],
      ["take", "lấy", "to pick up or receive", "拿"],
      ["put", "đặt", "to place something", "放"],
      ["ready", "sẵn sàng", "prepared for use", "准备好的"],
    ],
    questions: [
      choice(
        "How many pencils are on the table?",
        ["Two", "Three", "Four"],
        1,
        "There are two blue pencils and one black pencil.",
      ),
      choice(
        "Who receives the notebook?",
        ["Maya", "Ben", "Linh"],
        2,
        "The notebook is for Linh.",
      ),
      choice(
        "Which object can remove a pencil mark?",
        ["An eraser", "A ruler", "A box"],
        0,
        "The class takes pencils and erasers for writing and correcting.",
      ),
      choice(
        "Choose the correct phrase.",
        ["a eraser", "an eraser", "an pencil"],
        1,
        "Eraser begins with a vowel sound.",
      ),
      choice(
        "We first see a book. Later we say: ___ book is green.",
        ["A", "An", "The"],
        2,
        "The refers to the book already identified.",
      ),
      choice(
        "Which plural sentence is correct?",
        ["These boxes are small", "These box is small", "This boxes are small"],
        0,
        "These + plural noun + are.",
      ),
      typing(
        "Write the plural sentence: This ruler is blue.",
        "These rulers are blue",
        "Change this to these, ruler to rulers and is to are.",
      ),
    ],
    pronunciation: [
      [
        "an eraser",
        "Nối n sang âm đầu eraser; không ngắt thành hai nhịp cứng.",
        "Link the n into the vowel beginning eraser rather than making a hard break.",
        "把n自然连接到eraser开头的元音，不要生硬停顿。",
      ],
      [
        "books; rulers; boxes",
        "Đuôi số nhiều lần lượt /s/, /z/, /ɪz/; boxes có thêm âm tiết, books không có.",
        "Plural endings are /s/, /z/ and /ɪz/ respectively. Boxes adds a syllable; books does not.",
        "复数词尾分别为/s/、/z/、/ɪz/。boxes增加一个音节，books不增加。",
      ],
    ],
    tasks: [
      task(
        "writing",
        [
          "Viết danh sách đồ cho bạn mới, dùng a/an rồi nhắc lại bằng the.",
          "Write a short equipment note for a new student, introducing objects with a/an and referring back with the.",
          "给新同学写用品说明，先用a/an引入，再用the回指。",
        ],
        "For our class, please take a book, an eraser and two pencils. The book is green. The eraser is small. The pencils are blue. Put the book and pencils on your table. You are ready.",
        [30, 65],
        [
          [
            "Nêu ít nhất bốn đồ đếm được.",
            "Mention at least four countable objects.",
            "至少提到四件可数物品。",
          ],
          [
            "Dùng a/an và the hợp ngữ cảnh.",
            "Use a/an and the appropriately.",
            "恰当使用a/an和the。",
          ],
          [
            "Số nhiều đi với are.",
            "Match plural subjects with are.",
            "复数主语搭配are。",
          ],
        ],
      ),
      task(
        "speaking",
        [
          "Giới thiệu ba đồ vật và hỏi một câu this/these.",
          "Present three objects and ask one this/these question.",
          "介绍三件物品并用this/these提一个问题。",
        ],
        "This is a book. The book is for our teacher. These are two pencils. They are blue. This is an eraser. Is this your eraser? Yes, it is. These rulers are for our class.",
        [25, 65],
        [
          [
            "Người nghe biết vật được chỉ.",
            "The listener can identify each object.",
            "听者能辨认每个物品。",
          ],
          [
            "Phân biệt this/is và these/are.",
            "Distinguish this/is from these/are.",
            "区分this/is和these/are。",
          ],
          [
            "Đọc được đuôi số nhiều.",
            "Make plural endings audible.",
            "复数结尾能听清。",
          ],
        ],
      ),
    ],
    review: [
      [
        "Lấy năm đồ vật, kể số lượng rồi chuyển một đồ sang số nhiều.",
        "Count five objects, then pluralize one noun.",
        "数五件物品，再把一个名词变为复数。",
      ],
      [
        "Giải thích vì sao an eraser nhưng a ruler.",
        "Explain why we say an eraser but a ruler.",
        "解释为什么是an eraser而是a ruler。",
      ],
    ],
  },
  {
    title: ["Lịch hẹn ở thư viện", "A library schedule", "图书馆时间安排"],
    text: "Today is Saturday. Our class visit is at the city library. The library opens at nine in the morning. Ben and Linh meet at eight thirty at the bus stop. Their bus is number twelve. A ticket is two dollars. Linh has two tickets. Ben: What time is our class? Linh: It is at ten fifteen. Ben: And lunch? Linh: At twelve thirty. Our reading group is at one. The library closes at five in the afternoon. Ben: Is the class on Sunday too? Linh: No. It is only on Saturday. We are early today.",
    translation: [
      "Hôm nay là thứ Bảy. Lớp chúng tôi đến thăm thư viện thành phố. Thư viện mở cửa lúc chín giờ sáng. Ben và Linh gặp nhau lúc tám giờ ba mươi ở trạm xe buýt. Xe buýt của họ mang số mười hai. Một vé giá hai đô la. Linh có hai vé. Ben: Lớp chúng ta bắt đầu lúc mấy giờ? Linh: Lúc mười giờ mười lăm. Ben: Còn bữa trưa? Linh: Lúc mười hai giờ ba mươi. Nhóm đọc của chúng ta bắt đầu lúc một giờ. Thư viện đóng cửa lúc năm giờ chiều. Ben: Chủ nhật cũng có lớp à? Linh: Không. Lớp chỉ có vào thứ Bảy. Hôm nay chúng ta đến sớm.",
      "今天是星期六。我们班到市图书馆参观。图书馆上午九点开门。Ben和Linh八点半在公交站见面。他们坐十二路公交车。一张票两美元。Linh有两张票。Ben：我们几点上课？Linh：十点十五分。Ben：午饭呢？Linh：十二点半。我们的阅读小组一点开始。图书馆下午五点关门。Ben：星期日也上课吗？Linh：不上，只在星期六上。我们今天来早了。",
    ],
    explanation: [
      "Dùng at cho giờ, on cho ngày và in cho buổi. Đọc số giờ rõ để tránh nhầm lịch.",
      "Use at for times, on for days and in for parts of the day. Clear number contrasts prevent scheduling mistakes.",
      "时间用at，日期或星期用on，早午晚时段用in。清楚读数字能避免安排错误。",
    ],
    objectives: [
      [
        "Đọc giờ, giá và số tuyến xe trong lịch.",
        "Read times, prices and bus numbers in a schedule.",
        "读取时间表中的时间、价格和线路号码。",
      ],
      [
        "Xác nhận giờ và ngày của một cuộc hẹn.",
        "Confirm the time and day of an appointment.",
        "确认约定的时间和星期。",
      ],
    ],
    points: [
      point(
        ["Hỏi và đọc giờ", "Ask and tell the time", "询问和表达时间"],
        [
          "What time is…? hỏi giờ. Có thể đọc giờ rồi phút; eight thirty là 8:30, không phải 8:13.",
          "Ask What time is…? You can read hours followed by minutes; eight thirty is 8:30, not 8:13.",
          "What time is…?询问时间。可先读小时再读分钟，eight thirty是8:30，不是8:13。",
        ],
        [
          [
            "What time is lunch? It is at twelve thirty.",
            "Bữa trưa mấy giờ? Lúc 12:30.",
            "午饭几点？十二点半。",
          ],
          [
            "The class is at ten fifteen.",
            "Lớp lúc 10:15.",
            "课程十点十五开始。",
          ],
        ],
      ),
      point(
        ["At/on/in cho thời gian", "At/on/in for time", "时间介词at/on/in"],
        [
          "Dùng at nine, on Saturday và in the morning. At night là cụm riêng; không nói in the night cho thói quen chung ở đây.",
          "Say at nine, on Saturday and in the morning. At night is a separate common expression.",
          "说at nine、on Saturday和in the morning。at night是常见固定表达。",
        ],
        [
          [
            "We meet on Saturday at eight thirty.",
            "Chúng tôi gặp thứ Bảy lúc 8:30.",
            "我们星期六八点半见面。",
          ],
          [
            "The library opens in the morning.",
            "Thư viện mở buổi sáng.",
            "图书馆早上开放。",
          ],
        ],
      ),
    ],
    vocabulary: [
      ["Saturday", "thứ Bảy", "the day before Sunday", "星期六"],
      ["Sunday", "Chủ nhật", "the day after Saturday", "星期日"],
      ["library", "thư viện", "a place with books to borrow", "图书馆"],
      ["open", "mở cửa", "ready to receive people", "开放"],
      ["close", "đóng cửa", "to stop receiving people", "关闭"],
      ["bus stop", "trạm xe buýt", "a place where a bus stops", "公交站"],
      ["ticket", "vé", "permission to travel or enter", "票"],
      ["dollar", "đô la", "a unit of money", "美元"],
      ["time", "giờ/thời gian", "when something happens", "时间"],
      ["lunch", "bữa trưa", "a midday meal", "午饭"],
      ["afternoon", "buổi chiều", "the time after midday", "下午"],
      ["early", "sớm", "before the expected time", "早的"],
    ],
    questions: [
      choice(
        "What happens first?",
        ["Lunch", "The class", "Meeting at the bus stop"],
        2,
        "They meet at 8:30, before the 10:15 class.",
      ),
      choice(
        "What is the total price of two tickets?",
        ["Two dollars", "Four dollars", "Twelve dollars"],
        1,
        "Each ticket is two dollars; two cost four.",
      ),
      choice(
        "Can Ben attend the same class on Sunday?",
        ["Yes, at nine", "Yes, at one", "No, it is Saturday only"],
        2,
        "Linh says the class is only on Saturday.",
      ),
      choice(
        "Our class is ___ Saturday ___ ten fifteen.",
        ["at / on", "on / at", "in / on"],
        1,
        "Use on for the day and at for the exact time.",
      ),
      choice(
        "Which time is eight thirty?",
        ["8:13", "8:30", "3:08"],
        1,
        "Thirty is 30; thirteen is 13.",
      ),
      choice(
        "The library closes at five ___ the afternoon.",
        ["on", "at", "in"],
        2,
        "Use in with the afternoon.",
      ),
      typing(
        "Write in words: We meet at 8:30. Use eight and thirty.",
        "We meet at eight thirty",
        "Keep at before the time.",
      ),
    ],
    pronunciation: [
      [
        "thirteen; thirty",
        "Thirteen thường nhấn phần teen khi đứng riêng; thirty nhấn âm đầu. Luyện cả âm cuối n để phân biệt.",
        "In isolation, thirteen often stresses teen; thirty stresses the first syllable. Keep the final n in thirteen.",
        "单独读时thirteen常重读teen，thirty重读第一音节。thirteen保留末尾n。",
      ],
      [
        "ten fifteen",
        "Ngắt nhẹ sau ten nếu cần; giữ n rồi âm f, không đổi fifteen thành fifty.",
        "A small boundary after ten can help. Keep n then f, and distinguish fifteen from fifty.",
        "必要时ten后稍停，保留n再发f，并区分fifteen与fifty。",
      ],
    ],
    tasks: [
      task(
        "writing",
        [
          "Viết lịch một buổi học với ngày, ba giờ và giá vé.",
          "Write a class-day schedule with a day, three times and a ticket price.",
          "写课程日程，包含星期、三个时间和票价。",
        ],
        "Our library visit is on Saturday. We meet at nine thirty at the bus stop. A ticket is three dollars. The class is at ten fifteen. Lunch is at twelve. The library closes at five in the afternoon.",
        [30, 70],
        [
          [
            "Các giờ theo thứ tự hợp lý.",
            "Times follow a sensible order.",
            "时间顺序合理。",
          ],
          [
            "Dùng đúng at/on/in.",
            "Use at/on/in accurately.",
            "正确使用at/on/in。",
          ],
          [
            "Nêu ngày và giá rõ.",
            "Give a clear day and price.",
            "清楚说明星期和价格。",
          ],
        ],
      ),
      task(
        "speaking",
        [
          "Xác nhận ngày và giờ với bạn, rồi nhắc giờ ăn trưa.",
          "Confirm the day and time with a friend, then mention lunch.",
          "与朋友确认星期和时间，再说明午饭时间。",
        ],
        "Our class is on Saturday. What time is it? It is at ten fifteen. We meet at eight thirty at the bus stop. Is lunch at twelve? No, it is at twelve thirty.",
        [25, 65],
        [
          [
            "Có một câu hỏi xác nhận.",
            "Include a confirmation question.",
            "包括一个确认问题。",
          ],
          [
            "Giờ nói đúng với lịch.",
            "Spoken times match the schedule.",
            "口述时间与日程一致。",
          ],
          [
            "Phân biệt teen và ty đủ rõ.",
            "Make teen and ty contrasts understandable.",
            "teen和ty的区别能听清。",
          ],
        ],
      ),
    ],
    review: [
      [
        "Đọc 13, 30, 15, 50 và tự kiểm tra thứ tự.",
        "Read 13, 30, 15 and 50, checking their order.",
        "读13、30、15、50并核对。",
      ],
      [
        "Tạo một cuộc hẹn bằng on + ngày và at + giờ.",
        "Create an appointment with on + day and at + time.",
        "用on加星期、at加时间安排一个约定。",
      ],
    ],
  },
  {
    title: ["Một ngày của người hàng xóm", "A neighbor's day", "邻居的一天"],
    text: "My neighbor Rosa works at a bakery. She gets up at five thirty every morning. She walks to work at six. At the bakery, she makes bread and sells cakes. She usually drinks tea at nine. Her brother Leo works at home. He starts work at eight and uses a computer. At twelve, Rosa and Leo eat lunch together. Rosa finishes work at two. She reads a book in the afternoon. Leo finishes at five. In the evening, they cook dinner and watch a film. On Sundays, Rosa sleeps late. She likes her work, but she likes quiet Sundays too.",
    translation: [
      "Hàng xóm của tôi, Rosa, làm việc ở tiệm bánh. Cô ấy thức dậy lúc năm giờ ba mươi mỗi sáng. Cô đi bộ đến chỗ làm lúc sáu giờ. Ở tiệm bánh, cô làm bánh mì và bán bánh ngọt. Cô thường uống trà lúc chín giờ. Anh trai cô, Leo, làm việc ở nhà. Anh bắt đầu làm việc lúc tám giờ và dùng máy tính. Lúc mười hai giờ, Rosa và Leo cùng ăn trưa. Rosa làm xong lúc hai giờ. Cô đọc sách vào buổi chiều. Leo làm xong lúc năm giờ. Buổi tối, họ nấu bữa tối và xem phim. Vào Chủ nhật, Rosa ngủ dậy muộn. Cô thích công việc của mình nhưng cũng thích những Chủ nhật yên tĩnh.",
      "我的邻居Rosa在面包店工作。她每天早上五点半起床。六点，她走路去上班。在面包店，她做面包、卖蛋糕。她通常九点喝茶。她哥哥Leo在家工作。他八点开始工作，使用电脑。十二点，Rosa和Leo一起吃午饭。Rosa两点下班。她下午读书。Leo五点下班。晚上，他们做晚饭、看电影。星期日Rosa晚起。她喜欢自己的工作，也喜欢安静的星期日。",
    ],
    explanation: [
      "Hiện tại đơn diễn tả việc thường làm. Với he/she/it, động từ khẳng định thường thêm s hoặc es.",
      "The present simple describes routines. With he/she/it, positive verbs normally take s or es.",
      "一般现在时描述习惯。he/she/it的肯定句动词通常加s或es。",
    ],
    objectives: [
      [
        "Kể một lịch sinh hoạt theo thứ tự.",
        "Describe a daily routine in order.",
        "按顺序描述日常生活。",
      ],
      [
        "Chuyển thói quen từ I sang she/he.",
        "Change a routine from I to she/he.",
        "把I的习惯改写为she/he的。",
      ],
    ],
    points: [
      point(
        ["Động từ với he/she", "Verbs with he/she", "he/she的动词形式"],
        [
          "Thêm s trong works; thêm es trong watches. Không thêm s khi chủ ngữ là I/you/we/they.",
          "Use works but watches; the spelling changes after ch. Do not add s with I/you/we/they.",
          "用works和watches，ch后加es。I/you/we/they不加s。",
        ],
        [
          [
            "She works at a bakery.",
            "Cô ấy làm ở tiệm bánh.",
            "她在面包店工作。",
          ],
          [
            "They cook dinner. He watches a film.",
            "Họ nấu tối. Anh ấy xem phim.",
            "他们做晚饭。他看电影。",
          ],
        ],
      ),
      point(
        ["Tần suất và thời điểm", "Frequency and timing", "频率与时间"],
        [
          "Usually thường đứng trước động từ thường; every morning nói một thói quen lặp lại. Dùng at cho giờ cụ thể.",
          "Usually normally comes before an ordinary verb. Every morning signals repetition; at introduces a clock time.",
          "usually通常放在普通动词前，every morning表示重复，具体时间用at。",
        ],
        [
          [
            "She usually drinks tea at nine.",
            "Cô ấy thường uống trà lúc chín giờ.",
            "她通常九点喝茶。",
          ],
          [
            "I get up at seven every morning.",
            "Tôi dậy bảy giờ mỗi sáng.",
            "我每天早上七点起床。",
          ],
        ],
      ),
    ],
    vocabulary: [
      ["neighbor", "hàng xóm", "a person living near you", "邻居"],
      ["bakery", "tiệm bánh", "a shop making and selling bread", "面包店"],
      ["get up", "thức dậy", "to leave your bed", "起床"],
      ["walk", "đi bộ", "to move on foot", "步行"],
      ["bread", "bánh mì", "a common baked food", "面包"],
      ["sell", "bán", "to give something for money", "卖"],
      ["usually", "thường", "on most occasions", "通常"],
      ["computer", "máy tính", "a device for digital work", "电脑"],
      ["finish", "kết thúc", "to reach the end", "结束"],
      ["evening", "buổi tối", "the time before night", "晚上"],
      ["late", "muộn", "after the usual time", "迟的"],
      ["quiet", "yên tĩnh", "with little noise", "安静的"],
    ],
    questions: [
      choice(
        "Who walks to work at six?",
        ["Rosa", "Leo", "Both Rosa and Leo"],
        0,
        "Rosa walks to work at six; Leo works at home.",
      ),
      choice(
        "When are both people free from work?",
        ["At one", "After five", "At nine"],
        1,
        "Leo finishes last, at five.",
      ),
      choice(
        "What is different on Sundays?",
        ["Rosa sells computers", "Leo makes bread", "Rosa sleeps late"],
        2,
        "The Sunday routine changes her early start.",
      ),
      choice(
        "Rosa ___ bread; her brother ___ a computer.",
        ["make / use", "makes / uses", "makes / use"],
        1,
        "Both singular subjects require s.",
      ),
      choice(
        "Choose the correct routine sentence.",
        ["They watches films", "She watch films", "She watches films"],
        2,
        "She takes watches; they takes watch.",
      ),
      choice(
        "Where is usually best placed here?",
        [
          "She usually drinks tea",
          "She drinks usually tea",
          "Usually she tea drinks",
        ],
        0,
        "Usually commonly precedes drinks.",
      ),
      typing(
        "Change I to he: I get up at six.",
        "He gets up at six",
        "Add s to get with he.",
      ),
    ],
    pronunciation: [
      [
        "works; makes",
        "Đuôi s sau âm vô thanh đọc /s/; tránh thêm âm ơ sau works.",
        "The ending after a voiceless sound is /s/. Do not add an extra vowel after works.",
        "清辅音后词尾读/s/，works后不加额外元音。",
      ],
      [
        "watches",
        "Chia thành hai âm tiết; đuôi /ɪz/ khác với watch một âm tiết.",
        "Use two syllables; the /ɪz/ ending distinguishes watches from one-syllable watch.",
        "读两个音节，/ɪz/词尾使watches区别于单音节watch。",
      ],
    ],
    tasks: [
      task(
        "writing",
        [
          "Viết lịch thường ngày của một người khác, từ sáng đến tối.",
          "Write another person's routine from morning to evening.",
          "写另一个人从早到晚的日常安排。",
        ],
        "My sister works at a school. She gets up at six. She walks to work at seven. She usually eats lunch at twelve. She finishes at four. In the evening, she reads a book and cooks dinner. On Sundays, she sleeps late.",
        [35, 75],
        [
          [
            "Có bốn hành động theo thứ tự.",
            "Include four actions in time order.",
            "按顺序包括四个行动。",
          ],
          [
            "Giữ s/es với she/he.",
            "Keep s/es with she/he.",
            "she/he动词保留s/es。",
          ],
          [
            "Có giờ và một từ chỉ tần suất.",
            "Include a time and a frequency expression.",
            "包括时间和频率表达。",
          ],
        ],
      ),
      task(
        "speaking",
        [
          "So sánh ngắn lịch của bạn và Rosa; dùng I rồi she.",
          "Briefly compare your routine with Rosa's, using I and then she.",
          "用I和she简短比较你和Rosa的作息。",
        ],
        "I get up at seven, but Rosa gets up at five thirty. I study in the morning. She makes bread at a bakery. We both eat lunch at twelve. In the evening, I read and she watches a film.",
        [30, 75],
        [
          [
            "Có một điểm giống và một điểm khác.",
            "Include one similarity and one difference.",
            "说明一个相同点和一个不同点。",
          ],
          [
            "Đổi đúng động từ khi đổi chủ ngữ.",
            "Change the verb when the subject changes.",
            "主语变化时正确改变动词。",
          ],
          [
            "Ngắt theo cụm thời gian.",
            "Pause at time phrases meaningfully.",
            "按时间短语合理停顿。",
          ],
        ],
      ),
    ],
    review: [
      [
        "Chuyển ba hành động của bạn sang Rosa.",
        "Change three of your actions into Rosa's actions.",
        "把你的三个行动改成Rosa的行动。",
      ],
      [
        "Kể lại ngày của Leo chỉ từ các mốc giờ.",
        "Retell Leo's day using only the time cues.",
        "仅根据时间提示复述Leo的一天。",
      ],
    ],
  },
  {
    title: ["Tìm bạn cùng nhóm", "Finding a study partner", "寻找学习伙伴"],
    text: "Linh needs a study partner. She talks to Sam after class. Linh: Do you study English every day? Sam: Yes, I do. I read for twenty minutes in the evening. Linh: Do you work on Saturday? Sam: No, I do not. I work from Monday to Friday. Linh: Does your sister study with you? Sam: No, she does not. She studies French. Linh: Where do you study? Sam: At the library. It is quiet there. Linh: I do not study well in a noisy cafe. Sam: I do not either. We both like the library. Our next study time is Saturday morning.",
    translation: [
      "Linh cần một bạn cùng học. Cô nói chuyện với Sam sau giờ học. Linh: Bạn học tiếng Anh mỗi ngày à? Sam: Vâng. Tôi đọc hai mươi phút vào buổi tối. Linh: Bạn làm việc vào thứ Bảy à? Sam: Không. Tôi làm từ thứ Hai đến thứ Sáu. Linh: Chị bạn học với bạn không? Sam: Không. Chị ấy học tiếng Pháp. Linh: Bạn học ở đâu? Sam: Ở thư viện. Ở đó yên tĩnh. Linh: Tôi học không tốt ở quán cà phê ồn ào. Sam: Tôi cũng vậy. Cả hai chúng ta đều thích thư viện. Buổi học cùng nhau tiếp theo của chúng tôi là sáng thứ Bảy.",
      "Linh需要一个学习伙伴。下课后她和Sam说话。Linh：你每天学英语吗？Sam：是的。我晚上读二十分钟。Linh：你星期六工作吗？Sam：不。我从星期一到星期五工作。Linh：你姐姐和你一起学习吗？Sam：不。她学法语。Linh：你在哪里学习？Sam：在图书馆。那里安静。Linh：我在吵闹的咖啡馆学不好。Sam：我也学不好。我们都喜欢图书馆。我们下次一起学习的时间是星期六早上。",
    ],
    explanation: [
      "Hỏi thói quen bằng do/does + động từ nguyên mẫu; phủ định dùng do not/does not, không thêm s lần nữa.",
      "Ask about routines with do/does plus a base verb. Use do not/does not for negatives; do not add a second s.",
      "用do/does加动词原形询问习惯，否定用do not/does not，动词不再加s。",
    ],
    objectives: [
      [
        "Hỏi thói quen để chọn bạn học phù hợp.",
        "Ask about routines to choose a suitable study partner.",
        "询问习惯以选择合适的学习伙伴。",
      ],
      [
        "Phủ định và trả lời ngắn bằng do/does.",
        "Form negatives and short answers with do/does.",
        "用do/does构成否定句和简短回答。",
      ],
    ],
    points: [
      point(
        ["Do hay does?", "Do or does?", "do还是does？"],
        [
          "I/you/we/they dùng do; he/she/it dùng does. Động từ sau do/does giữ nguyên mẫu.",
          "Use do with I/you/we/they and does with he/she/it. Keep the following verb in its base form.",
          "I/you/we/they用do，he/she/it用does，后面的动词保持原形。",
        ],
        [
          [
            "Do you work on Saturday?",
            "Bạn làm thứ Bảy không?",
            "你星期六上班吗？",
          ],
          [
            "Does she study French?",
            "Cô ấy học tiếng Pháp không?",
            "她学法语吗？",
          ],
        ],
      ),
      point(
        [
          "Phủ định và hỏi thông tin",
          "Negatives and information questions",
          "否定和信息问句",
        ],
        [
          "Dùng do not/does not trước động từ. Đặt Where/When/What trước do/does để hỏi thông tin cụ thể.",
          "Put do not/does not before the verb. Put Where/When/What before do/does to ask for specific information.",
          "动词前加do not/does not，把Where/When/What放在do/does前询问信息。",
        ],
        [
          [
            "She does not study English.",
            "Cô ấy không học tiếng Anh.",
            "她不学英语。",
          ],
          [
            "Where do you study? At the library.",
            "Bạn học ở đâu? Ở thư viện.",
            "你在哪里学习？在图书馆。",
          ],
        ],
      ),
    ],
    vocabulary: [
      [
        "partner",
        "bạn đồng hành",
        "someone doing an activity with you",
        "伙伴",
      ],
      ["every day", "hàng ngày", "on each day", "每天"],
      ["minute", "phút", "sixty seconds", "分钟"],
      ["Monday", "thứ Hai", "the day after Sunday", "星期一"],
      ["Friday", "thứ Sáu", "the day before Saturday", "星期五"],
      ["French", "tiếng Pháp", "the language used in France", "法语"],
      ["where", "ở đâu", "asking about a place", "哪里"],
      ["well", "tốt", "in a good way", "好地"],
      ["noisy", "ồn", "with much noise", "吵闹的"],
      ["cafe", "quán cà phê", "a place for drinks and light food", "咖啡馆"],
      ["both", "cả hai", "two people or things together", "两者都"],
      ["next", "tiếp theo", "following the present one", "下一个"],
    ],
    questions: [
      choice(
        "Why is Sam available on Saturday?",
        [
          "He works only at night",
          "He does not work that day",
          "He studies French",
        ],
        1,
        "He works Monday to Friday, not Saturday.",
      ),
      choice(
        "Which place suits both learners?",
        ["A noisy cafe", "Sam's office", "The library"],
        2,
        "Both say they prefer quiet library study.",
      ),
      choice(
        "What does Sam's sister study?",
        ["French", "English", "Both languages"],
        0,
        "Sam explicitly says she studies French.",
      ),
      choice(
        "___ she ___ with you?",
        ["Do / studies", "Does / study", "Does / studies"],
        1,
        "Does already marks third person, so use study.",
      ),
      choice(
        "Choose a correct negative.",
        ["He does not works", "He not work", "He does not work"],
        2,
        "Does not is followed by the base verb.",
      ),
      choice(
        "Which asks for a place?",
        ["Where do you study?", "Do you study?", "When do you study?"],
        0,
        "Where requests a location.",
      ),
      typing(
        "Make this negative in full form: She studies English.",
        "She does not study English",
        "Use does not and remove the s from studies.",
      ),
    ],
    pronunciation: [
      [
        "Do you study?",
        "Trong câu tự nhiên, do có thể đọc nhẹ; giữ study rõ để người nghe hiểu hành động.",
        "Do can be unstressed in natural speech; make study clear to communicate the action.",
        "自然讲话中do可轻读，study要清楚以表达行动。",
      ],
      [
        "does not; does",
        "Does dùng âm nguyên âm /ʌ/ trong dạng nhấn, không đọc như do cộng s.",
        "Stressed does uses /ʌ/; it is not pronounced like do plus s.",
        "重读does的元音为/ʌ/，不是把do后面加s的读法。",
      ],
    ],
    tasks: [
      task(
        "writing",
        [
          "Viết tin tìm bạn học, nêu hai thói quen, một phủ định và hai câu hỏi.",
          "Write a partner-search message with two habits, one negative and two questions.",
          "写寻找学习伙伴的信息，含两个习惯、一个否定句和两个问题。",
        ],
        "Hello. I study English every evening. I read at the library on Saturday. I do not study well in a noisy cafe. Do you study every day? Where do you study? I need a partner for Saturday morning.",
        [30, 75],
        [
          [
            "Câu hỏi giúp chọn bạn học.",
            "Questions help select a partner.",
            "问题有助于选择伙伴。",
          ],
          [
            "Sau do/does là nguyên mẫu.",
            "Use base verbs after do/does.",
            "do/does后用动词原形。",
          ],
          [
            "Có thói quen và giới hạn của bạn.",
            "Include your habits and one limitation.",
            "说明个人习惯和一个限制。",
          ],
        ],
      ),
      task(
        "speaking",
        [
          "Phỏng vấn bạn về ngày học và nơi học; trả lời thay bạn nếu tự luyện.",
          "Interview a partner about study days and places; answer both roles if practicing alone.",
          "询问伙伴的学习日期和地点，独练时演两个角色。",
        ],
        "Do you study English every day? Yes, I do. Where do you study? I study at home. Do you work on Saturday? No, I do not. Does your sister study with you? No, she studies French.",
        [30, 75],
        [
          [
            "Có câu hỏi có/không và câu hỏi nơi chốn.",
            "Include a yes/no and a place question.",
            "包括是非问句和地点问句。",
          ],
          [
            "Trả lời khớp chủ ngữ.",
            "Match answers to their subjects.",
            "回答与主语一致。",
          ],
          [
            "Dừng đủ để phân biệt hai vai.",
            "Pause enough to distinguish the two roles.",
            "适当停顿以区分角色。",
          ],
        ],
      ),
    ],
    review: [
      [
        "Đổi Do you thành Does she và kiểm tra động từ.",
        "Change Do you to Does she and check the verb.",
        "把Do you改成Does she并检查动词。",
      ],
      [
        "Hỏi ba câu thật về một người bạn.",
        "Ask three real questions about a friend.",
        "就朋友提出三个真实问题。",
      ],
    ],
  },
  {
    title: [
      "Giúp nhau ở câu lạc bộ",
      "Helping at the club",
      "在俱乐部互相帮助",
    ],
    text: "Our class helps at a small community club. Ben can cook, and Mai can draw. Linh can use a computer, but she cannot carry the heavy tables alone. Sam can carry them with Ben. Maya: Can you put this table near the window, please? Sam: Yes, we can. Linh: Can I use this chair? Maya: Yes. Please take it. Mai: I can make a poster, but I cannot print it. Linh: I can print it for you. Ben: Can you open the door, please? My hands are full. Mai: Of course. We all have different skills, and we help each other.",
    translation: [
      "Lớp chúng tôi giúp việc ở một câu lạc bộ cộng đồng nhỏ. Ben biết nấu ăn và Mai biết vẽ. Linh biết dùng máy tính nhưng không thể tự mang những chiếc bàn nặng. Sam có thể mang chúng cùng Ben. Maya: Các em đặt chiếc bàn này gần cửa sổ giúp cô được không? Sam: Vâng, chúng em làm được. Linh: Em dùng chiếc ghế này được không? Maya: Được. Em hãy lấy nó. Mai: Tôi có thể làm áp phích nhưng không thể in. Linh: Tôi có thể in cho bạn. Ben: Bạn mở cửa giúp tôi được không? Hai tay tôi đang bận. Mai: Tất nhiên. Tất cả chúng tôi có những kỹ năng khác nhau và giúp đỡ lẫn nhau.",
      "我们班在一个小社区俱乐部帮忙。Ben会做饭，Mai会画画。Linh会用电脑，但不能独自搬那些沉重的桌子。Sam能和Ben一起搬。Maya：请你们把这张桌子放到窗边，好吗？Sam：好的，我们能。Linh：我可以用这把椅子吗？Maya：可以，请拿去。Mai：我会做海报，但不会打印。Linh：我可以帮你打印。Ben：请帮我开门，好吗？我两只手都拿着东西。Mai：当然。我们各有不同技能，互相帮助。",
    ],
    explanation: [
      "Can + nguyên mẫu diễn tả khả năng, lời nhờ và xin phép. Phân biệt Can you…? với Can I…? qua người làm hành động.",
      "Can plus a base verb expresses ability, requests and permission. Can you…? and Can I…? assign the action to different people.",
      "can加动词原形表达能力、请求或许可。Can you…?与Can I…?的行动者不同。",
    ],
    objectives: [
      [
        "Nêu việc làm được và không làm được.",
        "Describe what you can and cannot do.",
        "说明能做和不能做的事情。",
      ],
      [
        "Nhờ giúp và xin phép lịch sự.",
        "Make a polite request and ask permission.",
        "礼貌请求帮助或许可。",
      ],
    ],
    points: [
      point(
        ["Khả năng với can", "Ability with can", "can表达能力"],
        [
          "Can không đổi theo chủ ngữ và đi với nguyên mẫu. Phủ định đầy đủ viết cannot thành một từ.",
          "Can stays the same for every subject and takes a base verb. The full negative cannot is one word.",
          "can不随主语变化，后接原形，完整否定cannot写成一个词。",
        ],
        [
          [
            "She can draw. They can cook.",
            "Cô ấy biết vẽ. Họ biết nấu.",
            "她会画画，他们会做饭。",
          ],
          [
            "I cannot carry this table alone.",
            "Tôi không thể mang bàn này một mình.",
            "我不能独自搬这张桌子。",
          ],
        ],
      ),
      point(
        ["Nhờ giúp và xin phép", "Requests and permission", "请求和许可"],
        [
          "Can you nhờ người nghe làm; Can I xin phép mình làm. Thêm please và đáp lại rõ ràng, không chỉ nói yes khi cần giải thích.",
          "Can you asks the listener to act; Can I asks permission for the speaker. Add please and give a clear response.",
          "Can you请对方行动，Can I请求自己行动的许可。加please并明确回答。",
        ],
        [
          [
            "Can you open the door, please? Of course.",
            "Bạn mở cửa giúp được không? Được chứ.",
            "请你开门好吗？当然。",
          ],
          [
            "Can I use this chair? Yes, you can.",
            "Tôi dùng ghế này được không? Được.",
            "我可以用这把椅子吗？可以。",
          ],
        ],
      ),
    ],
    vocabulary: [
      ["community", "cộng đồng", "people in a local group", "社区"],
      ["club", "câu lạc bộ", "a group meeting for activities", "俱乐部"],
      ["draw", "vẽ", "to make pictures with lines", "画画"],
      ["carry", "mang", "to move something in your hands", "搬"],
      ["heavy", "nặng", "weighing a lot", "重的"],
      ["alone", "một mình", "without another person", "独自"],
      ["window", "cửa sổ", "an opening with glass", "窗户"],
      ["chair", "ghế", "a seat for one person", "椅子"],
      ["poster", "áp phích", "a large information picture", "海报"],
      ["print", "in", "to put digital text onto paper", "打印"],
      ["door", "cửa", "an entrance that opens and closes", "门"],
      ["skill", "kỹ năng", "an ability you can use", "技能"],
    ],
    questions: [
      choice(
        "Why does Linh need help with the tables?",
        ["They are heavy", "She cannot use a computer", "They are blue"],
        0,
        "She cannot carry heavy tables alone.",
      ),
      choice(
        "Who completes Mai's poster work?",
        ["Ben cooks it", "Linh prints it", "Sam draws it"],
        1,
        "Mai makes the poster; Linh can print it.",
      ),
      choice(
        "Why does Ben ask Mai to open the door?",
        ["He cannot see", "The club is closed", "His hands are full"],
        2,
        "He cannot easily use his hands at that moment.",
      ),
      choice(
        "Which sentence is correct?",
        ["She can draws", "She cans draw", "She can draw"],
        2,
        "Can never takes s; the following verb is base form.",
      ),
      choice(
        "Which asks permission for the speaker?",
        [
          "Can I use this chair?",
          "Can you use this chair?",
          "I can use this chair",
        ],
        0,
        "Can I asks whether I may do it.",
      ),
      choice(
        "Choose the full negative.",
        ["I can nots print", "I cannot print", "I not can print"],
        1,
        "Cannot goes directly before print.",
      ),
      typing(
        "Ask Ben politely to open the door. Begin Can you and end please.",
        "Can you open the door please",
        "Use can before you and the base verb open.",
      ),
    ],
    pronunciation: [
      [
        "can; cannot",
        "Can thường nhẹ trong câu khẳng định; nhấn cannot khi việc không làm được là thông tin chính.",
        "Can is often weak in positive sentences; stress cannot when inability is the key information.",
        "肯定句can常轻读，不能做是关键信息时重读cannot。",
      ],
      [
        "Can you open the door, please?",
        "Chia cụm nhờ giúp và please; giọng mềm, tốc độ vừa giúp câu rõ hơn, không cần bắt chước một giọng cụ thể.",
        "Group the request and please naturally. A calm pace and gentle tone improve clarity without copying a particular accent.",
        "自然分组请求和please，平稳语速和温和语气让表达清楚，无需模仿特定口音。",
      ],
    ],
    tasks: [
      task(
        "writing",
        [
          "Viết lời đề nghị giúp cho câu lạc bộ: hai khả năng, một giới hạn và một lời nhờ.",
          "Write a club-help message with two abilities, one limitation and a request.",
          "写俱乐部帮忙信息，含两项能力、一个限制和一个请求。",
        ],
        "Hello. I can draw a poster and use a computer. I cannot carry heavy tables alone. I can help at the club on Saturday morning. Can you help me with the tables, please? We can work together.",
        [30, 70],
        [
          [
            "Nêu việc giúp được cụ thể.",
            "Offer specific useful abilities.",
            "提供具体有用的能力。",
          ],
          [
            "Can/cannot đi với nguyên mẫu.",
            "Use base verbs with can/cannot.",
            "can/cannot后接原形。",
          ],
          [
            "Lời nhờ phù hợp với giới hạn.",
            "The request matches the limitation.",
            "请求与限制相关。",
          ],
        ],
      ),
      task(
        "speaking",
        [
          "Đóng hai vai nhờ giúp và phản hồi; thêm một câu xin phép.",
          "Role-play a request and response, then add a permission question.",
          "扮演请求和回应两个角色，再加一个许可问题。",
        ],
        "Can you help me with this table, please? Yes, I can. Where can we put it? Near the window, please. Can I use this chair? Of course. I can move the table with you.",
        [25, 65],
        [
          [
            "Phân biệt người nhờ và người giúp.",
            "Distinguish requester and helper.",
            "区分请求者和帮助者。",
          ],
          [
            "Có phản hồi và câu xin phép.",
            "Include a response and permission question.",
            "包括回应和许可问题。",
          ],
          [
            "Nói rõ động từ hành động.",
            "Make the action verbs clear.",
            "行动动词清楚。",
          ],
        ],
      ),
    ],
    review: [
      [
        "Tạo cặp can/cannot về hai việc thật của bạn.",
        "Create a can/cannot pair about your real abilities.",
        "针对自己的真实能力造can/cannot句子。",
      ],
      [
        "Đổi Can you…? sang Can I…? và giải thích ai làm.",
        "Change Can you…? to Can I…? and explain who acts.",
        "把Can you改成Can I并解释谁行动。",
      ],
    ],
  },
  {
    title: [
      "Phòng mới của câu lạc bộ",
      "The club's new room",
      "俱乐部的新房间",
    ],
    text: "The club has a new room. There is a large table in the middle. There are six chairs around it. A clock is above the door, and a poster is beside the window. There is a small shelf between the window and the table. On the shelf, there are books and a radio. Ben: Is there a computer? Linh: Yes, there is. It is on the desk behind the table. Ben: Are there any cups? Linh: Yes. They are in the box under the desk. Ben: Where is the key? Linh: It is next to the radio. Everything has a place.",
    translation: [
      "Câu lạc bộ có một phòng mới. Có một bàn lớn ở giữa phòng. Có sáu ghế quanh bàn. Một đồng hồ ở phía trên cửa và một áp phích ở cạnh cửa sổ. Có một kệ nhỏ giữa cửa sổ và bàn. Trên kệ có sách và một đài radio. Ben: Có máy tính không? Linh: Có. Nó ở trên bàn làm việc phía sau bàn lớn. Ben: Có cốc nào không? Linh: Có. Chúng ở trong hộp dưới bàn làm việc. Ben: Chìa khóa ở đâu? Linh: Nó ở bên cạnh radio. Mọi thứ đều có chỗ riêng.",
      "俱乐部有一个新房间。中间有一张大桌子。桌子周围有六把椅子。门上方有一个钟，窗户旁有一张海报。窗户和桌子之间有一个小架子。架子上有书和一台收音机。Ben：有电脑吗？Linh：有。电脑在大桌子后面的书桌上。Ben：有杯子吗？Linh：有，在书桌下面的盒子里。Ben：钥匙在哪里？Linh：在收音机旁边。每样东西都有自己的位置。",
    ],
    explanation: [
      "There is/are giới thiệu đồ tồn tại; sau đó it/they + be mô tả vị trí cụ thể.",
      "There is/are introduces existence. Then it/they plus be gives an object's location.",
      "there is/are介绍存在，再用it/they加be说明物品位置。",
    ],
    objectives: [
      [
        "Mô tả phòng bằng there is/are.",
        "Describe a room using there is/are.",
        "用there is/are描述房间。",
      ],
      [
        "Hỏi và chỉ vị trí với giới từ.",
        "Ask for and explain locations using prepositions.",
        "用介词询问并说明位置。",
      ],
    ],
    points: [
      point(
        ["Có một hay nhiều đồ", "One or several things", "一个或多个物品"],
        [
          "There is đi với danh từ số ít; there are đi với số nhiều. Hỏi bằng Is there/Are there.",
          "Use there is with a singular noun and there are with a plural. Ask Is there/Are there.",
          "单数用there is，复数用there are，疑问用Is there/Are there。",
        ],
        [
          [
            "There is a radio on the shelf.",
            "Có radio trên kệ.",
            "架上有一台收音机。",
          ],
          [
            "Are there six chairs? Yes, there are.",
            "Có sáu ghế không? Có.",
            "有六把椅子吗？有。",
          ],
        ],
      ),
      point(
        ["Vị trí tương đối", "Relative positions", "相对位置"],
        [
          "In là bên trong; on là trên bề mặt; under là dưới. Between cần hai mốc, next to chỉ ở cạnh.",
          "In means inside, on means on a surface, and under means below. Between needs two reference points; next to means beside.",
          "in表示内部，on表示表面，under表示下方。between需要两个参照物，next to表示旁边。",
        ],
        [
          [
            "The cups are in the box under the desk.",
            "Cốc ở trong hộp dưới bàn.",
            "杯子在书桌下的盒子里。",
          ],
          [
            "The shelf is between the window and the table.",
            "Kệ ở giữa cửa sổ và bàn.",
            "架子在窗和桌子之间。",
          ],
        ],
      ),
    ],
    vocabulary: [
      ["middle", "giữa", "the central part", "中间"],
      ["around", "xung quanh", "on different sides of", "周围"],
      ["clock", "đồng hồ", "a device showing time", "钟"],
      ["above", "phía trên", "higher than something", "上方"],
      ["beside", "bên cạnh", "next to", "旁边"],
      ["shelf", "kệ", "a flat surface for storing things", "架子"],
      ["between", "ở giữa", "in the space separating two things", "在两者之间"],
      ["radio", "radio", "a device for audio broadcasts", "收音机"],
      ["desk", "bàn làm việc", "a table for study or work", "书桌"],
      ["behind", "phía sau", "at the back of", "后面"],
      ["under", "bên dưới", "below something", "下面"],
      ["key", "chìa khóa", "a tool for opening a lock", "钥匙"],
    ],
    questions: [
      choice(
        "Where can Ben find a cup?",
        ["On the table", "In the box under the desk", "Beside the window"],
        1,
        "The cups are inside the box under the desk.",
      ),
      choice(
        "Which two things are next to each other?",
        ["The key and radio", "The clock and computer", "The cups and poster"],
        0,
        "The key is next to the radio.",
      ),
      choice(
        "Which description is NOT supported?",
        ["There are six chairs", "There is a shelf", "There are six computers"],
        2,
        "The passage identifies one computer, not six.",
      ),
      choice(
        "___ a clock above the door.",
        ["There are", "There is", "They are"],
        1,
        "A clock is singular.",
      ),
      choice(
        "Ask whether cups exist.",
        ["Are there any cups?", "Is there any cups?", "There are cups?"],
        0,
        "Use are there with plural cups.",
      ),
      choice(
        "The shelf is ___ the window and the table.",
        ["under", "above", "between"],
        2,
        "Between names the space separating two reference points.",
      ),
      typing(
        "Make a plural existence sentence: There / be / six / chair.",
        "There are six chairs",
        "Use are and plural chairs.",
      ),
    ],
    pronunciation: [
      [
        "there are",
        "Nối hai từ thành một cụm nhưng giữ are đủ nghe; nhiều giọng tiếng Anh xử lý r khác nhau.",
        "Link the phrase while keeping are perceptible; different English accents treat r differently.",
        "连接这两个词，但are仍能辨认，不同英语口音的r处理不同。",
      ],
      [
        "under the desk",
        "Nhấn desk là mốc chính. Với the, đầu lưỡi chạm nhẹ gần răng, không cần cắn lưỡi.",
        "Stress desk as the reference point. For the, touch the tongue lightly near the teeth without biting it.",
        "重读参照物desk，the的舌尖轻接近牙齿，不要咬舌头。",
      ],
    ],
    tasks: [
      task(
        "writing",
        [
          "Mô tả một phòng có ít nhất năm vật và ba giới từ vị trí.",
          "Describe a room with at least five objects and three location prepositions.",
          "描述一个房间，至少包括五件物品和三个位置介词。",
        ],
        "There is a table in my room. There are two chairs beside it. A clock is above the door. There is a shelf between the window and the desk. My books are on the shelf, and my bag is under the desk.",
        [35, 75],
        [
          [
            "Người đọc có thể hình dung bố trí.",
            "The reader can picture the layout.",
            "读者能想象布局。",
          ],
          [
            "There is/are khớp số lượng.",
            "Match there is/are to number.",
            "there is/are与数量一致。",
          ],
          [
            "Ba giới từ dùng đúng mốc.",
            "Use three prepositions with clear reference points.",
            "三个介词的参照物明确。",
          ],
        ],
      ),
      task(
        "speaking",
        [
          "Hướng dẫn bạn tìm hai đồ vật bằng hỏi Where và trả lời vị trí.",
          "Help a friend find two objects using Where questions and location answers.",
          "用Where问句和位置回答帮助朋友找到两件物品。",
        ],
        "Where is the key? It is next to the radio on the shelf. Where are the cups? They are in the box under the desk. Is there a computer? Yes, there is. It is behind the table.",
        [30, 70],
        [
          [
            "Phân biệt where is và where are.",
            "Distinguish where is from where are.",
            "区分where is和where are。",
          ],
          [
            "Vị trí đủ cụ thể để tìm đồ.",
            "Locations are specific enough to find things.",
            "位置具体，能找到物品。",
          ],
          [
            "Nhấn đồ vật và mốc vị trí.",
            "Stress objects and reference points.",
            "重读物品和位置参照物。",
          ],
        ],
      ),
    ],
    review: [
      [
        "Vẽ sơ đồ đơn giản từ đoạn đọc rồi kiểm tra vị trí.",
        "Sketch a simple layout from the passage and check locations.",
        "按文章画简单布局并核对位置。",
      ],
      [
        "Dời đồ trong sơ đồ và viết lại hai câu.",
        "Move objects in your sketch and rewrite two sentences.",
        "移动图中物品并改写两句话。",
      ],
    ],
  },
  {
    title: ["Bữa trưa ở chợ", "Lunch from the market", "在市场买午饭"],
    text: "Ben and Linh are at the market. They need food for four people. Ben has a list: four apples, six eggs, some rice and some water. Linh: Do we need any bread? Ben: No, we have some bread at the club. Linh: We do not have any milk. Ben: There is a shop beside the market. We can buy a bottle of milk there. Seller: How many apples do you want? Linh: Four, please. Seller: And how much rice? Ben: One bag, please. Linh likes fruit, but Ben likes rice. They both like a simple lunch with fresh food.",
    translation: [
      "Ben và Linh đang ở chợ. Họ cần đồ ăn cho bốn người. Ben có một danh sách: bốn táo, sáu trứng, một ít gạo và một ít nước. Linh: Chúng ta có cần bánh mì không? Ben: Không, ở câu lạc bộ có một ít bánh mì rồi. Linh: Chúng ta không có sữa. Ben: Có một cửa hàng bên cạnh chợ. Chúng ta có thể mua một chai sữa ở đó. Người bán: Các bạn muốn bao nhiêu táo? Linh: Bốn quả ạ. Người bán: Còn bao nhiêu gạo? Ben: Một túi ạ. Linh thích trái cây nhưng Ben thích cơm. Cả hai đều thích bữa trưa đơn giản với đồ ăn tươi.",
      "Ben和Linh在市场。他们需要四个人的食物。Ben有一张清单：四个苹果、六个鸡蛋、一些米和一些水。Linh：我们需要面包吗？Ben：不，俱乐部已经有一些面包。Linh：我们没有牛奶。Ben：市场旁边有一家店，我们可以在那里买一瓶牛奶。卖家：你们要多少苹果？Linh：请给四个。卖家：要多少米？Ben：请给一袋。Linh喜欢水果，Ben喜欢米饭。他们都喜欢用新鲜食物做简单的午饭。",
    ],
    explanation: [
      "Đếm apples/eggs bằng số; rice/water thường nói lượng hoặc đơn vị chứa. Dùng many và much theo loại danh từ.",
      "Count apples/eggs with numbers; describe rice/water by amount or container. Match many/much to the noun type.",
      "apples/eggs可以直接数，rice/water通常按量或容器表达。many/much取决于名词类型。",
    ],
    objectives: [
      [
        "Viết danh sách mua đồ đếm được và không đếm được.",
        "Make a shopping list with countable and uncountable food.",
        "列出可数和不可数食物购物清单。",
      ],
      [
        "Hỏi số lượng và nêu đồ còn thiếu.",
        "Ask about quantity and describe missing items.",
        "询问数量并说明缺少的物品。",
      ],
    ],
    points: [
      point(
        ["Many và much", "Many and much", "many和much"],
        [
          "How many dùng với danh từ đếm được số nhiều; how much với danh từ không đếm được trong nghĩa đang dùng. Một bottle of milk là một đơn vị đếm.",
          "Use how many with plural count nouns and how much with uncount nouns in their current meaning. A bottle of milk is a countable unit.",
          "how many用于可数名词复数，how much用于当前意义下的不可数名词。一瓶牛奶是可数单位。",
        ],
        [
          [
            "How many eggs do we need? Six.",
            "Cần bao nhiêu trứng? Sáu.",
            "需要几个鸡蛋？六个。",
          ],
          [
            "How much milk do we need? One bottle.",
            "Cần bao nhiêu sữa? Một chai.",
            "需要多少牛奶？一瓶。",
          ],
        ],
      ),
      point(
        ["Some và any", "Some and any", "some和any"],
        [
          "Trong các câu này, some nói lượng có sẵn trong khẳng định; any hay dùng trong phủ định và câu hỏi thông tin. Không thêm s vào rice hay water ở nghĩa thức ăn/đồ uống chung.",
          "Here, some describes an available amount in positives; any commonly appears in negatives and neutral questions. Do not pluralize rice/water in their general food meanings.",
          "这些句子中some常用于肯定，any常用于否定和中性问句。rice/water表示一般食品时不加复数s。",
        ],
        [
          [
            "We have some bread.",
            "Chúng tôi có một ít bánh mì.",
            "我们有一些面包。",
          ],
          [
            "We do not have any milk. Do we need any water?",
            "Chúng tôi không có sữa. Có cần nước không?",
            "我们没有牛奶，需要水吗？",
          ],
        ],
      ),
    ],
    vocabulary: [
      ["market", "chợ", "a place with sellers and stalls", "市场"],
      ["food", "đồ ăn", "things people eat", "食物"],
      ["apple", "táo", "a common round fruit", "苹果"],
      ["egg", "trứng", "food produced by a hen", "鸡蛋"],
      ["rice", "gạo/cơm", "a grain used as food", "米或米饭"],
      ["water", "nước", "a clear liquid to drink", "水"],
      ["milk", "sữa", "a common dairy drink", "牛奶"],
      ["bottle", "chai", "a container for liquids", "瓶子"],
      ["buy", "mua", "to pay for something", "买"],
      ["seller", "người bán", "a person offering goods", "卖家"],
      ["fruit", "trái cây", "edible produce such as apples", "水果"],
      ["fresh", "tươi", "recently made or picked", "新鲜的"],
    ],
    questions: [
      choice(
        "Why do they not buy bread?",
        [
          "There is bread at the club",
          "Ben never eats bread",
          "The market has no bread",
        ],
        0,
        "They already have some bread.",
      ),
      choice(
        "Which item requires another shop?",
        ["Apples", "Milk", "Rice"],
        1,
        "They plan to buy milk at the neighboring shop.",
      ),
      choice(
        "Which purchase matches the conversation?",
        [
          "Six apples and four eggs",
          "Four apples and one bag of rice",
          "Four bottles and six bags",
        ],
        1,
        "The order specifies four apples and one bag of rice.",
      ),
      choice(
        "___ eggs do we need?",
        ["How much", "How many", "How long"],
        1,
        "Eggs are countable and plural.",
      ),
      choice(
        "Choose the common food expression.",
        ["some rices", "a milk", "some rice"],
        2,
        "Rice is uncountable in this general food meaning.",
      ),
      choice(
        "We do not have ___ water.",
        ["any", "an", "many"],
        0,
        "Use any in this neutral negative.",
      ),
      typing(
        "Ask about the amount of rice: How / much / rice / do / we / need.",
        "How much rice do we need",
        "Rice takes how much rather than how many.",
      ),
    ],
    pronunciation: [
      [
        "rice; fresh",
        "Giữ /s/ cuối rice và /ʃ/ cuối fresh khác nhau; /ʃ/ có luồng hơi rộng hơn.",
        "Distinguish final /s/ in rice from /ʃ/ in fresh; /ʃ/ has a broader, softer airflow.",
        "区分rice末尾/s/和fresh末尾/ʃ/，/ʃ/的气流更宽、更柔。",
      ],
      [
        "four apples; six eggs",
        "Nối cụm số và món; đọc rõ four/six để đơn mua không bị nhầm.",
        "Link numbers to items while keeping four and six distinct so the order stays accurate.",
        "连接数字和物品，但four与six要清楚，避免买错。",
      ],
    ],
    tasks: [
      task(
        "writing",
        [
          "Viết tin đi chợ cho ba người: món cần mua, món đã có và hai câu hỏi lượng.",
          "Write a shopping message for three people: what to buy, what you have and two quantity questions.",
          "为三人写购物信息：要买的、已有的和两个数量问题。",
        ],
        "We need lunch for three people. We have some rice, but we do not have any eggs or milk. Please buy six eggs and one bottle of milk. How many apples do we need? How much bread do we have?",
        [35, 75],
        [
          [
            "Danh sách có đồ đếm được và không đếm được.",
            "Include countable and uncountable items.",
            "包括可数和不可数物品。",
          ],
          [
            "Many/much khớp danh từ.",
            "Match many/much to the nouns.",
            "many/much与名词匹配。",
          ],
          [
            "Phân biệt đồ đã có và cần mua.",
            "Distinguish available and needed food.",
            "区分已有和需买食物。",
          ],
        ],
      ),
      task(
        "speaking",
        [
          "Đóng vai người bán và người mua táo, gạo; xác nhận lượng.",
          "Role-play buying apples and rice, confirming quantities.",
          "模拟购买苹果和米，确认数量。",
        ],
        "How many apples do you want? Four, please. And how much rice? One bag, please. Do you need any bread? No, thank you. We have some bread at the club. We need a bottle of water too.",
        [30, 75],
        [
          [
            "Mỗi lượng đều có món tương ứng.",
            "Each quantity identifies its item.",
            "每个数量对应明确物品。",
          ],
          [
            "Dùng câu hỏi many/much phù hợp.",
            "Use appropriate many/much questions.",
            "恰当使用many/much问句。",
          ],
          [
            "Đọc rõ số, cảm ơn lịch sự.",
            "Say numbers clearly and respond politely.",
            "数字清楚，礼貌回应。",
          ],
        ],
      ),
    ],
    review: [
      [
        "Chia sáu món ở bếp thành hai nhóm đếm được/không đếm được.",
        "Sort six kitchen items into countable/uncountable groups.",
        "把六种厨房物品分为可数和不可数。",
      ],
      [
        "Đổi some trong một khẳng định sang any trong phủ định.",
        "Change a positive with some into a negative with any.",
        "把含some的肯定句改成含any的否定句。",
      ],
    ],
  },
  {
    title: ["Bây giờ ở công viên", "At the park right now", "此刻在公园"],
    text: "It is Sunday afternoon, and our friends are in the park. They usually study together, but today they are relaxing. Linh is reading under a tree. Ben is making sandwiches. Mai is drawing a picture of the lake. Sam is not sitting with them. He is running near the water. Linh: Are you taking a photo, Mai? Mai: No, I am drawing. Look! A child is feeding the birds. Ben: What is Sam doing now? Linh: He is coming back. Ben: Good. The sandwiches are ready. Two people are playing music nearby. Our friends are enjoying a quiet afternoon together.",
    translation: [
      "Đó là chiều Chủ nhật và các bạn của chúng tôi đang ở công viên. Họ thường học cùng nhau nhưng hôm nay đang thư giãn. Linh đang đọc sách dưới gốc cây. Ben đang làm bánh kẹp. Mai đang vẽ bức tranh hồ nước. Sam không ngồi cùng họ. Anh ấy đang chạy gần mặt nước. Linh: Mai, bạn đang chụp ảnh à? Mai: Không, tôi đang vẽ. Nhìn kìa! Một đứa trẻ đang cho chim ăn. Ben: Bây giờ Sam đang làm gì? Linh: Anh ấy đang quay lại. Ben: Tốt. Bánh kẹp đã sẵn sàng. Hai người đang chơi nhạc gần đó. Các bạn của chúng tôi đang cùng tận hưởng một buổi chiều yên tĩnh.",
      "现在是星期日下午，我们的朋友在公园。他们通常一起学习，今天却在放松。Linh在树下读书。Ben在做三明治。Mai在画湖景。Sam没有和他们一起坐着，他在水边跑步。Linh：Mai，你在拍照吗？Mai：没有，我在画画。看！一个孩子在喂鸟。Ben：Sam现在在做什么？Linh：他正在回来。Ben：好，三明治做好了。附近有两个人在演奏音乐。我们的朋友正在一起享受安静的下午。",
    ],
    explanation: [
      "Be + V-ing nói việc đang xảy ra; hiện tại đơn nói thói quen. Luôn giữ be khi viết câu đang làm.",
      "Be plus V-ing describes actions in progress; the present simple describes routines. Keep be in continuous sentences.",
      "be加V-ing表示正在进行，一般现在时表示习惯。进行时句子不能省略be。",
    ],
    objectives: [
      [
        "Mô tả cảnh đang xảy ra.",
        "Describe a scene happening now.",
        "描述正在发生的场景。",
      ],
      [
        "Phân biệt thói quen và hoạt động hôm nay.",
        "Distinguish usual routines from today's activities.",
        "区分平常习惯与今天的活动。",
      ],
    ],
    points: [
      point(
        ["Be + ing", "Be + ing", "be加ing"],
        [
          "Ghép am/is/are với động từ ing. Make bỏ e thành making; run gấp n thành running.",
          "Combine am/is/are with an ing verb. Make loses e in making; run doubles n in running.",
          "am/is/are搭配ing形式，make去e变making，run双写n变running。",
        ],
        [
          ["She is drawing a picture.", "Cô ấy đang vẽ.", "她正在画画。"],
          [
            "They are running. I am making lunch.",
            "Họ đang chạy. Tôi đang làm bữa trưa.",
            "他们在跑步，我在做午饭。",
          ],
        ],
      ),
      point(
        [
          "Hỏi, phủ định và đối chiếu",
          "Questions, negatives and contrast",
          "疑问、否定与对比",
        ],
        [
          "Đảo be trước chủ ngữ để hỏi; thêm not sau be. Usually thường báo thói quen, now báo việc đang diễn ra.",
          "Move be before the subject in questions and add not after be in negatives. Usually signals a routine; now signals an action in progress.",
          "疑问把be放到主语前，否定在be后加not。usually提示习惯，now提示进行中的行为。",
        ],
        [
          [
            "Are you taking a photo? No, I am not.",
            "Bạn đang chụp ảnh à? Không.",
            "你正在拍照吗？没有。",
          ],
          [
            "We usually study. Today we are relaxing.",
            "Chúng tôi thường học. Hôm nay đang nghỉ.",
            "我们平时学习，今天正在休息。",
          ],
        ],
      ),
    ],
    vocabulary: [
      ["park", "công viên", "a public green space", "公园"],
      ["relax", "thư giãn", "to rest and feel calm", "休息"],
      ["tree", "cây", "a tall plant with a trunk", "树"],
      ["sandwich", "bánh kẹp", "food between bread slices", "三明治"],
      ["picture", "bức tranh", "an image or drawing", "画"],
      ["lake", "hồ", "a large inland area of water", "湖"],
      ["sit", "ngồi", "to rest on a seat", "坐"],
      ["run", "chạy", "to move quickly on foot", "跑"],
      ["feed", "cho ăn", "to give food", "喂"],
      ["bird", "chim", "an animal with feathers", "鸟"],
      ["nearby", "gần đó", "not far away", "附近"],
      ["enjoy", "tận hưởng", "to take pleasure in", "享受"],
    ],
    questions: [
      choice(
        "What is Mai doing instead of taking a photo?",
        ["Making food", "Drawing the lake", "Running"],
        1,
        "Mai corrects the question: she is drawing.",
      ),
      choice(
        "What does coming back tell us about Sam?",
        [
          "He is returning to the group",
          "He is opening the library",
          "He is leaving town",
        ],
        0,
        "Coming back means returning. The passage does not give his reason.",
      ),
      choice(
        "How is today different from their routine?",
        [
          "They are working at a bakery",
          "They are taking a test",
          "They are relaxing instead of studying",
        ],
        2,
        "Usually study contrasts with today relaxing.",
      ),
      choice(
        "Ben ___ sandwiches now.",
        ["making", "is making", "makes usually"],
        1,
        "An action in progress needs is + making.",
      ),
      choice(
        "Choose the correct spelling.",
        ["runing", "runnning", "running"],
        2,
        "Double the final n before ing.",
      ),
      choice(
        "Which question asks about the current activity?",
        [
          "What is Sam doing?",
          "What does Sam do every Sunday?",
          "Where does Sam work?",
        ],
        0,
        "Is doing focuses on now.",
      ),
      typing(
        "Make a present continuous sentence: They / play / music / now.",
        "They are playing music now",
        "Add are and ing to describe the current action.",
      ),
    ],
    pronunciation: [
      [
        "reading; running",
        "Đuôi ing thường có /ŋ/; không thêm g bật rõ hoặc âm ơ ở cuối.",
        "The ing ending normally has /ŋ/; avoid adding a strong final g or extra vowel.",
        "ing通常以/ŋ/结束，不要额外爆破g或加元音。",
      ],
      [
        "She is drawing.",
        "Nối she is nhưng giữ thông tin is; nhấn drawing là hành động chính.",
        "Link she and is while retaining the auxiliary; stress drawing as the main action.",
        "连接she和is但保留助动词，重读主要动作drawing。",
      ],
    ],
    tasks: [
      task(
        "writing",
        [
          "Mô tả ảnh hoặc cảnh tưởng tượng có bốn hành động đang diễn ra và một phủ định.",
          "Describe a real or imagined scene with four current actions and one negative.",
          "描述真实或想象场景，含四个正在发生的动作和一个否定句。",
        ],
        "We are in the park today. My sister is drawing a tree. My brother is running near the lake. I am reading a book, and my father is making sandwiches. We are not studying now. We usually study on Saturday.",
        [35, 75],
        [
          [
            "Bốn hành động đều có be + ing.",
            "All four actions use be + ing.",
            "四个动作都用be加ing。",
          ],
          [
            "Có một đối chiếu với thói quen.",
            "Include one contrast with a routine.",
            "包括与习惯的一个对比。",
          ],
          [
            "Đánh vần making/running đúng.",
            "Spell making/running correctly.",
            "making/running拼写正确。",
          ],
        ],
      ),
      task(
        "speaking",
        [
          "Hỏi bạn đang làm gì và mô tả ba người xung quanh.",
          "Ask what a friend is doing and describe three people nearby.",
          "询问朋友正在做什么并描述附近三个人。",
        ],
        "What are you doing? I am drawing the lake. Ben is making sandwiches beside me. Linh is reading under a tree. Sam is running near the water. Are you taking photos too? No, I am not.",
        [30, 70],
        [
          [
            "Câu hỏi và trả lời cùng thì.",
            "Questions and answers use the same tense.",
            "问题和回答时态一致。",
          ],
          [
            "Người nghe hiểu ai làm gì.",
            "The listener understands who does what.",
            "听者明白谁在做什么。",
          ],
          [
            "Giữ be và đuôi ing nghe được.",
            "Make be and ing endings audible.",
            "be和ing结尾能听清。",
          ],
        ],
      ),
    ],
    review: [
      [
        "Viết một cặp usually/now về cùng người.",
        "Write a usually/now pair about the same person.",
        "针对同一个人写usually/now句子。",
      ],
      [
        "Tìm và sửa lỗi thiếu be trong She drawing.",
        "Find and fix the missing be in She drawing.",
        "找出并改正She drawing缺少be的错误。",
      ],
    ],
  },
  {
    title: ["Đường đến thư viện", "The way to the library", "去图书馆的路"],
    text: "Sam is at the bus stop, but he cannot find the library. He asks a woman for help. Sam: Excuse me. Where is the library? Woman: Go straight along Market Street. Pass the bakery on your right. At the bank, turn left. The library is next to the small park, opposite the school. Sam: Do I turn right at the bank? Woman: No, turn left. The street on the right goes to the station. Sam: Is the library far? Woman: No. It is about five minutes on foot. Sam: Thank you. Woman: You are welcome. Sam checks the route before he walks.",
    translation: [
      "Sam ở trạm xe buýt nhưng không tìm được thư viện. Anh hỏi một phụ nữ để được giúp đỡ. Sam: Xin lỗi cô. Thư viện ở đâu ạ? Người phụ nữ: Đi thẳng theo phố Market. Đi qua tiệm bánh ở bên phải cháu. Đến ngân hàng thì rẽ trái. Thư viện cạnh công viên nhỏ, đối diện trường học. Sam: Cháu rẽ phải ở ngân hàng ạ? Người phụ nữ: Không, rẽ trái. Đường bên phải dẫn đến nhà ga. Sam: Thư viện có xa không ạ? Người phụ nữ: Không. Đi bộ khoảng năm phút. Sam: Cháu cảm ơn. Người phụ nữ: Không có gì. Sam kiểm tra lại đường đi trước khi bước đi.",
      "Sam在公交站，但找不到图书馆。他向一位女士求助。Sam：打扰一下，图书馆在哪里？女士：沿Market街直走。经过你右边的面包店。到银行左转。图书馆在小公园旁，学校对面。Sam：在银行右转吗？女士：不，左转。右边的路通往车站。Sam：图书馆远吗？女士：不远，走路大约五分钟。Sam：谢谢。女士：不客气。Sam走之前核对了路线。",
    ],
    explanation: [
      "Chỉ đường bằng mệnh lệnh nguyên mẫu: go, turn, pass. Người nghe nên nhắc lại điểm rẽ để kiểm tra.",
      "Give directions with base-form imperatives: go, turn, pass. Repeat a turning point to check understanding.",
      "用动词原形祈使句go、turn、pass指路，复述转弯点以核对理解。",
    ],
    objectives: [
      [
        "Hỏi đường và hiểu hai bước đi.",
        "Ask for directions and follow a two-step route.",
        "问路并理解两步路线。",
      ],
      [
        "Xác nhận trái/phải và vị trí điểm đến.",
        "Confirm left/right and the destination's location.",
        "确认左右方向和目的地位置。",
      ],
    ],
    points: [
      point(
        ["Mệnh lệnh chỉ đường", "Imperatives for directions", "指路祈使句"],
        [
          "Bắt đầu bằng nguyên mẫu, thường bỏ you. Dùng don't + nguyên mẫu để nhắc không làm gì; nói please khi phù hợp.",
          "Start with a base verb, usually omitting you. Use don't plus a base verb for a negative instruction; add please when appropriate.",
          "通常省略you，以动词原形开头。否定指示用don't加原形，适当加please。",
        ],
        [
          [
            "Go straight. Turn left at the bank.",
            "Đi thẳng. Rẽ trái ở ngân hàng.",
            "直走，在银行左转。",
          ],
          ["Do not turn right.", "Đừng rẽ phải.", "不要右转。"],
        ],
      ),
      point(
        ["Mốc và xác nhận", "Landmarks and confirmation", "地标和确认"],
        [
          "At dùng cho mốc rẽ; opposite chỉ đối diện; next to chỉ cạnh. Nhắc lại bằng Do I…? để kiểm tra thông tin.",
          "At identifies a turning point; opposite means across from, and next to means beside. Use Do I…? to check an instruction.",
          "at表示转弯地标，opposite表示对面，next to表示旁边，用Do I…?核对指示。",
        ],
        [
          [
            "The library is opposite the school.",
            "Thư viện đối diện trường.",
            "图书馆在学校对面。",
          ],
          [
            "Do I turn left at the bank? Yes.",
            "Tôi rẽ trái ở ngân hàng phải không? Đúng.",
            "我在银行左转吗？对。",
          ],
        ],
      ),
    ],
    vocabulary: [
      ["excuse me", "xin lỗi/cho hỏi", "a polite way to get attention", "请问"],
      ["straight", "thẳng", "without turning", "直走"],
      ["along", "dọc theo", "following the length of", "沿着"],
      ["pass", "đi qua", "to move beyond something", "经过"],
      ["right", "bên phải", "the side opposite left", "右边"],
      ["left", "bên trái", "the side opposite right", "左边"],
      ["bank", "ngân hàng", "a place handling money", "银行"],
      ["turn", "rẽ", "to change direction", "转弯"],
      ["opposite", "đối diện", "across from something", "对面"],
      ["station", "ga", "a place where trains stop", "车站"],
      ["far", "xa", "at a long distance", "远"],
      ["on foot", "đi bộ", "by walking", "步行"],
    ],
    questions: [
      choice(
        "What should Sam do at the bank?",
        ["Turn right", "Turn left", "Stop for lunch"],
        1,
        "The woman corrects him: turn left.",
      ),
      choice(
        "Where would the right-hand street take him?",
        ["The station", "The school entrance", "The library desk"],
        0,
        "The street to the right leads to the station.",
      ),
      choice(
        "Why does Sam repeat a direction?",
        ["To ask the woman's name", "To refuse help", "To check he understood"],
        2,
        "His repeated question reveals a misunderstanding that is corrected.",
      ),
      choice(
        "Choose a normal imperative.",
        ["You goes straight", "Go straight", "Going you straight"],
        1,
        "Use the base verb with no stated subject.",
      ),
      choice(
        "The library is across from the school. It is ___ the school.",
        ["inside", "under", "opposite"],
        2,
        "Opposite means across from.",
      ),
      choice(
        "Which politely starts a directions question?",
        [
          "Excuse me. Where is the library?",
          "Move. Library!",
          "You library where is",
        ],
        0,
        "Excuse me gets attention politely before a clear question.",
      ),
      typing(
        "Give this instruction: turn / left / at / the bank.",
        "Turn left at the bank",
        "Use a base verb and at for the turning point.",
      ),
    ],
    pronunciation: [
      [
        "left; right",
        "Giữ âm cuối /t/ nếu dễ nghe; không thêm âm tiết te sau left hoặc right.",
        "Keep the final /t/ perceptible where practical; do not add a te syllable after left or right.",
        "尽量保留词尾/t/，left或right后不要加te音节。",
      ],
      [
        "Go straight. Turn left at the bank.",
        "Ngắt sau từng bước, nhấn left và bank để người nghe nhớ hướng và mốc.",
        "Pause after each step and stress left and bank to highlight direction and landmark.",
        "每步后停顿，重读left和bank以突出方向和地标。",
      ],
    ],
    tasks: [
      task(
        "writing",
        [
          "Viết chỉ đường từ trạm xe đến quán, có hai bước và một cảnh báo rẽ nhầm.",
          "Write directions from a bus stop to a cafe with two steps and one wrong-turn warning.",
          "写从公交站到咖啡馆的路线，含两个步骤和一个避免错转的提醒。",
        ],
        "From the bus stop, go straight along Green Street. Pass the school on your left. Turn right at the bank. Do not turn left there. The cafe is next to the park, opposite the library. It is five minutes on foot.",
        [35, 75],
        [
          [
            "Các bước theo thứ tự, có mốc rõ.",
            "Steps are ordered with clear landmarks.",
            "步骤有序，地标清楚。",
          ],
          [
            "Dùng mệnh lệnh nguyên mẫu.",
            "Use base-form imperatives.",
            "使用动词原形祈使句。",
          ],
          [
            "Cảnh báo không mâu thuẫn hướng đúng.",
            "The warning does not contradict the route.",
            "提醒不与正确路线矛盾。",
          ],
        ],
      ),
      task(
        "speaking",
        [
          "Hỏi đường, nghe hai bước rồi xác nhận điểm rẽ.",
          "Ask directions, give two steps and confirm the turning point.",
          "问路，给出两步指示并确认转弯点。",
        ],
        "Excuse me. Where is the library? Go straight and turn left at the bank. The library is opposite the school. Do I turn left at the bank? Yes, you do. Thank you. You are welcome.",
        [25, 65],
        [
          [
            "Có lời mở và lời cảm ơn.",
            "Include a polite opening and thanks.",
            "包含礼貌开场和感谢。",
          ],
          [
            "Xác nhận đúng bước rẽ.",
            "Confirm the correct turning point.",
            "确认正确转弯点。",
          ],
          [
            "Dừng giữa các bước, trái/phải rõ.",
            "Pause between steps and make left/right clear.",
            "步骤间停顿，左右清楚。",
          ],
        ],
      ),
    ],
    review: [
      [
        "Vẽ hai đường rẽ khác nhau từ ngân hàng và gắn nhãn đích.",
        "Draw the two turns from the bank and label their destinations.",
        "画出银行处的两条转弯路线并标注目的地。",
      ],
      [
        "Chỉ đường trong nhà bằng go/turn và một mốc.",
        "Give an indoor route with go/turn and a landmark.",
        "用go/turn和一个地标描述室内路线。",
      ],
    ],
  },
  {
    title: ["Một ngày đi chơi cùng lớp", "A class day out", "班级外出日"],
    minutes: 30,
    text: "Our class picnic is on Sunday at Riverside Park. We meet at the bus stop at nine thirty. Maya has the tickets. Ben brings bread and six apples. Mai brings a bottle of water and some cups. Linh: Do we need any milk? Ben: No, we do not. There is a cafe beside the park. At the park, Sam is drawing a map. The picnic table is under a tree, opposite the lake. Maya: Can you carry this bag, please? Linh: Yes, I can. Sam: Can I sit here? Maya: Of course. Our class usually studies in a small room, but today we are eating, talking and enjoying the fresh air together.",
    translation: [
      "Buổi dã ngoại của lớp chúng tôi diễn ra vào Chủ nhật ở công viên Riverside. Chúng tôi gặp nhau ở trạm xe buýt lúc chín giờ ba mươi. Maya giữ vé. Ben mang bánh mì và sáu táo. Mai mang một chai nước và vài cốc. Linh: Chúng ta cần sữa không? Ben: Không. Có một quán cà phê cạnh công viên. Ở công viên, Sam đang vẽ bản đồ. Bàn dã ngoại ở dưới gốc cây, đối diện hồ. Maya: Em mang túi này giúp cô được không? Linh: Vâng, em mang được. Sam: Em ngồi đây được không? Maya: Tất nhiên. Lớp chúng tôi thường học trong một phòng nhỏ, nhưng hôm nay chúng tôi đang ăn, nói chuyện và cùng tận hưởng không khí trong lành.",
      "我们班星期日在Riverside公园野餐。我们九点半在公交站见面。Maya拿着车票。Ben带面包和六个苹果。Mai带一瓶水和一些杯子。Linh：我们需要牛奶吗？Ben：不需要。公园旁边有一家咖啡馆。在公园里，Sam正在画地图。野餐桌在树下、湖的对面。Maya：请你帮忙拿这个包，好吗？Linh：好的，我能拿。Sam：我可以坐这里吗？Maya：当然。我们班通常在一个小教室学习，但今天我们正在吃东西、聊天，一起享受新鲜空气。",
    ],
    explanation: [
      "Tổng hợp giới thiệu, lịch, thói quen, vị trí, đồ ăn và lời nhờ; chọn thì dựa trên việc thường làm hay đang làm.",
      "Combine identity, schedules, routines, locations, food and requests. Choose forms according to routine or current action.",
      "综合身份、时间、习惯、位置、食物和请求，根据惯常或正在发生的动作选形式。",
    ],
    objectives: [
      [
        "Soạn kế hoạch đi chơi người khác làm theo được.",
        "Prepare an outing plan another person can follow.",
        "制定别人能照做的外出安排。",
      ],
      [
        "Ứng đáp câu hỏi, lời nhờ và mô tả tình huống hiện tại.",
        "Respond to questions and requests while describing the current situation.",
        "回应问题和请求，同时描述当前情况。",
      ],
    ],
    points: [
      point(
        [
          "Kết nối thời gian và vị trí",
          "Connect time and place",
          "结合时间与地点",
        ],
        [
          "Tách ngày on, giờ at và vị trí bằng giới từ rõ. Dùng there is giới thiệu dịch vụ gần đó.",
          "Separate on + day, at + time, and precise location phrases. Use there is to introduce a nearby service.",
          "区分on加星期、at加时间和明确位置短语，用there is介绍附近设施。",
        ],
        [
          [
            "We meet on Sunday at nine thirty.",
            "Chúng tôi gặp Chủ nhật lúc 9:30.",
            "我们星期日九点半见面。",
          ],
          [
            "There is a cafe beside the park.",
            "Có quán cạnh công viên.",
            "公园旁有咖啡馆。",
          ],
        ],
      ),
      point(
        [
          "Chọn dạng theo ý định",
          "Choose forms by purpose",
          "按表达目的选形式",
        ],
        [
          "Present simple nói thói quen; be + ing nói cảnh hiện tại. Can you nhờ giúp, Can I xin phép, do hỏi thông tin về nhu cầu/thói quen.",
          "Present simple describes routines; be + ing describes the current scene. Can you requests help, Can I asks permission, and do introduces routine or need questions.",
          "一般现在时描述习惯，be加ing描述当前场景。Can you请求帮助，Can I请求许可，do用于习惯或需求问句。",
        ],
        [
          [
            "We usually study indoors. Today we are talking outside.",
            "Chúng tôi thường học trong nhà. Hôm nay đang trò chuyện ngoài trời.",
            "我们平时在室内学习，今天在外面聊天。",
          ],
          [
            "Can you carry the bag? Do we need any cups?",
            "Bạn mang túi được không? Có cần cốc không?",
            "请你搬包好吗？我们需要杯子吗？",
          ],
        ],
      ),
    ],
    vocabulary: [
      ["picnic", "dã ngoại ăn ngoài trời", "an outdoor meal", "野餐"],
      ["bring", "mang đến", "to carry to a place", "带来"],
      ["map", "bản đồ", "a drawing of places", "地图"],
      ["air", "không khí", "what we breathe", "空气"],
      ["outside", "ngoài trời", "not inside a building", "外面"],
      ["indoors", "trong nhà", "inside a building", "室内"],
      ["plan", "kế hoạch", "an arrangement for an activity", "计划"],
      ["together", "cùng nhau", "with one another", "一起"],
      ["need", "cần", "to require something", "需要"],
      ["cup", "cốc", "a small drinking container", "杯子"],
      ["talk", "nói chuyện", "to exchange words", "交谈"],
      ["place", "địa điểm", "a location", "地方"],
    ],
    questions: [
      choice(
        "Who is responsible for travel tickets?",
        ["Maya", "Sam", "Ben"],
        0,
        "Maya has the tickets.",
      ),
      choice(
        "Which food item is unnecessary in their plan?",
        ["Apples", "Bread", "Milk"],
        2,
        "Ben says they do not need milk; a cafe is nearby.",
      ),
      choice(
        "Where should a late classmate find the picnic table?",
        [
          "Inside the cafe",
          "Under a tree opposite the lake",
          "Behind the bus stop",
        ],
        1,
        "The passage gives both a tree and lake as landmarks.",
      ),
      choice(
        "Which describes what is happening now?",
        ["Our class studies every day", "Sam is drawing a map", "Ben can cook"],
        1,
        "Is drawing marks an action in progress.",
      ),
      choice(
        "Ask Maya for permission to sit.",
        ["Can you sit here?", "Do she sit here?", "Can I sit here?"],
        2,
        "Can I asks permission for your own action.",
      ),
      choice(
        "We meet ___ Sunday ___ nine thirty.",
        ["on / at", "at / in", "in / on"],
        0,
        "Use on for the day and at for the clock time.",
      ),
      typing(
        "Write a request using these words: Can / you / carry / this / bag / please.",
        "Can you carry this bag please",
        "Use a clear action request with can you.",
      ),
    ],
    pronunciation: [
      [
        "Sunday at nine thirty",
        "Chia lịch thành ngày và giờ; nhấn nine và thirty, không bỏ phần phút.",
        "Group the day and time; stress nine and thirty without omitting the minutes.",
        "把星期和时间分组，重读nine和thirty，不省略分钟。",
      ],
      [
        "We are eating, talking and enjoying the fresh air.",
        "Ngắt theo danh sách hành động; giữ các đuôi ing nhưng ưu tiên người nghe hiểu trọn ý.",
        "Pause through the action list and keep ing endings while prioritizing overall intelligibility.",
        "动作列表中适当停顿，保留ing结尾，优先保证整体清楚。",
      ],
    ],
    tasks: [
      task(
        "writing",
        [
          "Lập kế hoạch 45–90 từ cho ngày đi chơi: nơi, lịch, hai phần việc, đồ cần và lời nhờ.",
          "Write a 45–90 word outing plan: place, schedule, two responsibilities, supplies and a request.",
          "写45–90词外出计划，包括地点、时间、两项分工、用品和一个请求。",
        ],
        "Our class picnic is on Saturday at Green Park. We meet at the library at ten. Rosa brings bread and four apples. I bring a bottle of water and six cups. We do not need any milk. There is a cafe beside the park. Can you bring a map, please? Our table is under the large tree, opposite the lake.",
        [45, 90],
        [
          [
            "Kế hoạch đủ nơi, giờ và phân công.",
            "Include place, time and responsibilities.",
            "地点、时间和分工完整。",
          ],
          [
            "Đồ ăn dùng số lượng phù hợp.",
            "Use suitable quantities for food.",
            "食物数量表达恰当。",
          ],
          [
            "Lời nhờ và vị trí đủ rõ để làm theo.",
            "The request and location are actionable.",
            "请求和位置明确，可以照做。",
          ],
        ],
      ),
      task(
        "speaking",
        [
          "Giải thích kế hoạch rồi ứng đáp hai câu hỏi; kết bằng cảnh đang diễn ra.",
          "Explain the plan, answer two questions and finish with a current-scene description.",
          "说明计划，回答两个问题，最后描述当前场景。",
        ],
        "Our picnic is on Saturday. What time do we meet? At ten, beside the library. Do we need any milk? No, we have water. Can I sit near the lake? Yes, you can. Ben is making lunch now, and Mai is drawing a map.",
        [35, 85],
        [
          [
            "Trả lời đúng câu hỏi về giờ và đồ dùng.",
            "Answer time and supply questions directly.",
            "直接回答时间和用品问题。",
          ],
          [
            "Phân biệt thói quen/lịch với việc đang xảy ra.",
            "Distinguish schedule forms from current actions.",
            "区分日程形式与正在发生的动作。",
          ],
          [
            "Người nghe có thể đi đúng nơi và giờ.",
            "The listener can find the right place at the right time.",
            "听者能按时到正确地点。",
          ],
        ],
      ),
    ],
    review: [
      [
        "Dùng kế hoạch của bạn làm câu hỏi cho một người khác, không xem mẫu.",
        "Turn your plan into questions for another person without viewing the model.",
        "不看范例，把你的计划改成对别人的问题。",
      ],
      [
        "Chọn hai lỗi cũ của bạn và sửa trong bài cuối.",
        "Choose two earlier errors and correct them in your final work.",
        "选择以前的两个错误并在最终作品中改正。",
      ],
    ],
  },
];

export const lessons: ContentLesson[] = definitions.map((definition, index) =>
  buildLesson("A1", index + 1, definition),
);
