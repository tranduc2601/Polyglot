import type { Course } from "../../../packages/contracts/index.js";
import type { ContentLesson, ContentQuestion } from "../content-types.js";
import { writingTask } from "./writing-progression.js";

type Tri = [string, string, string];
type Unit = NonNullable<ContentLesson["unit"]>;

const L = ([vi, en, zh]: Tri) => ({ vi, en, zh });

const vocab = (
  rows: [term: string, vi: string, en: string, zh: string][],
): ContentLesson["vocabulary"] =>
  rows.map(([term, vi, en, zh]) => ({
    term,
    meaning: L([vi, en, zh]),
  }));

const point = (
  title: Tri,
  explanation: Tri,
  examples: Tri[],
): Unit["teachingPoints"][number] => ({
  title: L(title),
  explanation: L(explanation),
  examples: examples.map(([text, en, zh]) => ({
    text,
    translation: { vi: text, en, zh },
  })),
});

const pron = (text: string, guide: Tri): Unit["pronunciation"][number] => ({
  text,
  guide: L(guide),
});

const choice = (
  prompt: string,
  options: [string, string, string, string],
  correctIndex: 0 | 1 | 2 | 3,
  feedback: string,
): Omit<ContentQuestion, "id"> => ({
  type: "choice",
  skill: "reading",
  prompt,
  options,
  answer: options[correctIndex]!,
  feedback,
});

const typing = (
  prompt: string,
  answer: string,
  feedback: string,
): Omit<ContentQuestion, "id"> => ({
  type: "typing",
  skill: "typing",
  prompt,
  answer,
  feedback,
});

const speakingTask = (
  id: string,
  prompt: Tri,
  model: string,
  rubric: Tri[],
): Unit["tasks"][number] => ({
  id: `${id}-speaking`,
  kind: "speaking",
  prompt: L(prompt),
  model,
  minLength: 2,
  maxLength: 40,
  lengthUnit: "words",
  rubric: rubric.map(L),
});

interface ViZeroStartDraft {
  id: string;
  position: number;
  minutes: number;
  skill: ContentLesson["skill"];
  title: Tri;
  text: string;
  translation: Tri;
  explanation: Tri;
  objectives: Tri[];
  teachingPoints: Unit["teachingPoints"];
  vocabulary: ContentLesson["vocabulary"];
  pronunciation: Unit["pronunciation"];
  writing: { tier: "glyph" | "word" | "sentence"; model: string };
  speaking: { prompt: Tri; model: string; rubric: Tri[] };
  review: Tri[];
  questions: Omit<ContentQuestion, "id">[];
}

export const course: Course = {
  id: "vi-a0-survival",
  language: "vi",
  level: "A0",
  lessonCount: 10,
  script: "Latin",
  title: L([
    "Tiếng Việt A0: Thanh điệu & Giao tiếp từ con số 0",
    "Vietnamese A0: Tones & Daily Survival",
    "越南语 A0：声调与日常生存入门",
  ]),
  description: L([
    "10 bài ngắn gọn giúp làm chủ 6 thanh điệu tiếng Việt, cách xưng hô, chào hỏi, gọi món, hỏi đường, mua sắm và tình huống khẩn cấp.",
    "Ten focused micro-lessons covering all six Vietnamese tones, greetings, pronouns, food ordering, directions, shopping, and emergencies.",
    "十节精炼零基础课程，覆盖越南语六声调、称呼问候、点餐、问路、购物与紧急求助。",
  ]),
};

const SOURCE = {
  title: "Vietnamese A0 Survival Foundation — 6 Tones & Quốc Ngữ Orthography",
  url: "https://en.wikipedia.org/wiki/Vietnamese_phonology",
};

const drafts: ViZeroStartDraft[] = [
  {
    id: "vi-a0-01",
    position: 1,
    minutes: 5,
    skill: "listening",
    title: [
      "6 thanh điệu & nguyên âm đặc trưng",
      "Six Tones & Core Vietnamese Vowels",
      "六声调与核心元音",
    ],
    text: "ma, mà, má, mả, mã, mạ. Sáu thanh điệu làm thay đổi hoàn toàn nghĩa của từ.",
    translation: [
      "ma, mà, má, mả, mã, mạ. Sáu thanh điệu làm thay đổi hoàn toàn nghĩa của từ.",
      "ma (ghost), mà (but), má (cheek/mom), mả (tomb), mã (horse/code), mạ (rice seedling). Six tones completely change meaning.",
      "ma、mà、má、mả、mã、mạ。六个声调会彻底改变词义。",
    ],
    explanation: [
      "Tiếng Việt có 6 thanh điệu: ngang (không dấu), huyền (`), sắc (´), hỏi (ˀ), ngã (~), nặng (.). Thanh ngã có nhịp ngắt nhẹ giữa âm; thanh nặng hạ thấp và dứt gọn.",
      "Vietnamese uses six contrastive tones: level (unmarked), falling (huyền), rising (sắc), dipping (hỏi), creaky-rising (ngã), and low-glottal (nặng).",
      "越南语共有六个声调：平声（无符号）、玄声（`）、锐声（´）、问声（ˀ）、跌声（~）、重声（.）。",
    ],
    objectives: [
      [
        "Nghe và phân biệt 6 thanh điệu trên cùng một âm tiết mở.",
        "Hear and distinguish all six tones on an open syllable.",
        "听辨同一音节上的六个声调。",
      ],
      [
        "Nhận diện nguyên âm có dấu phụ: ă, â, ê, ô, ơ, ư.",
        "Recognize modified vowel letters: ă, â, ê, ô, ơ, ư.",
        "认识带附加符号的元音字母：ă、â、ê、ô、ơ、ư。",
      ],
    ],
    teachingPoints: [
      point(
        ["6 thanh điệu quyết định nghĩa", "Six tones define word meaning", "六声调决定词义"],
        [
          "Cùng chữ 'ma', chỉ cần đổi dấu thanh sẽ thành một từ hoàn toàn khác.",
          "Changing only the tone mark on 'ma' turns it into six unrelated words.",
          "同样的拼写 'ma'，更换声调就会变成六个不同意思的词。",
        ],
        [
          ["ma và mà", "ghost and but", "鬼与但是"],
          ["má và mạ", "cheek and rice seedling", "脸颊与秧苗"],
        ],
      ),
      point(
        ["Các nguyên âm đặc trưng", "Distinctive Vietnamese vowels", "越南语特色元音"],
        [
          "Chú ý phân biệt a - ă - â, o - ô - ơ và u - ư khi đọc và gõ chữ Quốc Ngữ.",
          "Keep a/ă/â, o/ô/ơ, and u/ư distinct in both pronunciation and spelling.",
          "朗读和输入国语字时注意区分 a/ă/â、o/ô/ơ、u/ư。",
        ],
        [
          ["cá và phở", "fish and pho", "鱼和河粉"],
          ["sữa và nước", "milk and water", "牛奶和水"],
        ],
      ),
    ],
    vocabulary: vocab([
      ["ma", "bóng ma", "ghost", "鬼"],
      ["mà", "nhưng mà", "but / yet", "但是"],
      ["má", "má (mẹ hoặc gò má)", "cheek or mom", "妈妈 / 脸颊"],
      ["mả", "ngôi mộ", "grave / tomb", "坟墓"],
      ["mã", "ngựa hoặc mã số", "horse or code", "马 / 代码"],
      ["mạ", "cây lúa non", "young rice seedling", "秧苗"],
    ]),
    pronunciation: [
      pron("ma mà má", [
        "Giữ cao độ đều cho 'ma', hạ nhẹ xuống ở 'mà', và đi lên rõ ở 'má'.",
        "Keep 'ma' level, glide down gently on 'mà', and rise cleanly on 'má'.",
        "ma 保持平高，mà 轻降，má 清晰上扬。",
      ]),
      pron("mả mã mạ", [
        "Hạ thấp rồi hơi cong lên ở 'mả', ngắt thanh quản nhẹ ở 'mã', và dứt ngắn ở 'mạ'.",
        "Dip smoothly on 'mả', add a slight glottal break on 'mã', and stop short on 'mạ'.",
        "mả 先降后微扬，mã 中途微顿再升，mạ 低短收尾。",
      ]),
    ],
    writing: { tier: "word", model: "ma mà má" },
    speaking: {
      prompt: [
        "Đọc rõ 6 tiếng: ma, mà, má, mả, mã, mạ.",
        "Read all six tones aloud clearly: ma, mà, má, mả, mã, mạ.",
        "清晰朗读六个声调词：ma、mà、má、mả、mã、mạ。",
      ],
      model: "ma mà má mả mã mạ",
      rubric: [
        ["Phân biệt rõ thanh hỏi, thanh ngã và thanh nặng.", "Distinguish hỏi, ngã, and nặng tones.", "区分问声、跌声和重声。"],
        ["Phát âm nguyên âm gọn, rõ.", "Keep vowel quality steady.", "元音清晰稳定。"],
      ],
    },
    review: [
      ["Đọc chậm cặp từ 'má - mạ' và 'mả - mã' để nghe sự khác biệt thanh điệu.", "Contrast 'má vs mạ' and 'mả vs mã' aloud.", "对比朗读 má-mạ 与 mả-mã。"],
    ],
    questions: [
      choice(
        "Which word carries the rising tone (dấu sắc)?",
        ["mà", "má", "mả", "mạ"],
        1,
        "Dấu sắc (´) trên 'má' tạo thanh đi lên rõ rệt.",
      ),
      choice(
        "How many tones does standard Vietnamese have?",
        ["4 tones", "5 tones", "6 tones", "8 tones"],
        2,
        "Tiếng Việt chuẩn có 6 thanh điệu.",
      ),
      typing(
        "Gõ chữ mang dấu nặng trong bộ sáu thanh điệu với âm 'ma':",
        "mạ",
        "'mạ' mang dấu nặng (dấu chấm dưới nguyên âm).",
      ),
    ],
  },
  {
    id: "vi-a0-02",
    position: 2,
    minutes: 5,
    skill: "speaking",
    title: [
      "Chào hỏi, cảm ơn & xưng hô lịch sự",
      "Greetings, Gratitude & Polite Pronouns",
      "问候、致谢与礼貌称呼",
    ],
    text: "Xin chào! Chào anh, chào chị. Cảm ơn rất nhiều. Xin lỗi, không có gì.",
    translation: [
      "Xin chào! Chào anh, chào chị. Cảm ơn rất nhiều. Xin lỗi, không có gì.",
      "Hello! Hello (older brother/sister). Thank you very much. Excuse me / sorry, you are welcome.",
      "你好！哥哥好，姐姐好。非常感谢。不好意思，不客气。",
    ],
    explanation: [
      "Trong giao tiếp tiếng Việt, người nói thường gọi theo vai vế lịch sự như 'anh', 'chị', 'em', 'cô', 'chú' thay vì chỉ dùng 'bạn'.",
      "Vietnamese greetings pair 'chào' with age-appropriate kinship pronouns such as 'anh', 'chị', or 'em'.",
      "越南语问候常在 chào 后加上礼貌称呼（anh、chị、em 等），体现亲切与尊重。",
    ],
    objectives: [
      [
        "Biết cách chào hỏi lịch sự với 'Xin chào' và 'Chào anh/chị'.",
        "Greet politely using 'Xin chào' and 'Chào anh/chị'.",
        "学会使用 Xin chào 和 Chào anh/chị 礼貌问候。",
      ],
      [
        "Nói được câu cảm ơn, xin lỗi và đáp lại tự nhiên.",
        "Say thank you, excuse me, and respond naturally.",
        "会表达感谢、道歉与礼貌回应。",
      ],
    ],
    teachingPoints: [
      point(
        ["Chào theo vai vế", "Kinship-based greetings", "基于辈分的问候"],
        [
          "Dùng 'Chào anh' với nam lớn tuổi hơn một chút và 'Chào chị' với nữ lớn tuổi hơn.",
          "Use 'Chào anh' for slightly older men and 'Chào chị' for slightly older women.",
          "对稍年长男性说 Chào anh，对稍年长女性说 Chào chị。",
        ],
        [
          ["Chào anh!", "Hello (to older brother)!", "你好（称呼哥哥）！"],
          ["Chào chị!", "Hello (to older sister)!", "你好（称呼姐姐）！"],
        ],
      ),
      point(
        ["Cảm ơn & đáp lại", "Thanking and replying", "致谢与回应"],
        [
          "Khi ai đó nói 'Cảm ơn', bạn có thể đáp nhẹ nhàng 'Không có gì'.",
          "When someone says 'Cảm ơn', reply warmly with 'Không có gì'.",
          "当别人说 Cảm ơn 时，可以回答 Không có gì（不客气）。",
        ],
        [
          ["Cảm ơn rất nhiều.", "Thank you very much.", "非常感谢。"],
          ["Không có gì.", "You are welcome.", "不客气。"],
        ],
      ),
    ],
    vocabulary: vocab([
      ["xin chào", "lời chào lịch sự", "hello", "你好"],
      ["cảm ơn", "bày tỏ lòng biết ơn", "thank you", "谢谢"],
      ["xin lỗi", "lời xin lỗi hoặc mở đầu nhờ vả", "sorry / excuse me", "对不起 / 打扰一下"],
      ["không có gì", "không sao, không có chi", "you are welcome", "不客气"],
      ["anh", "người nam lớn hơn một chút", "older brother / polite 'you' (male)", "哥哥 / 先生"],
      ["chị", "người nữ lớn hơn một chút", "older sister / polite 'you' (female)", "姐姐 / 女士"],
    ]),
    pronunciation: [
      pron("Xin chào, cảm ơn.", [
        "Đọc rõ thanh huyền ở 'chào' và thanh hỏi nhẹ ở 'cảm'.",
        "Lower the pitch smoothly on 'chào' and dip gently on 'cảm'.",
        "chào 降调自然，cảm 读出轻柔的问声。",
      ]),
      pron("Xin lỗi, không có gì.", [
        "Giữ thanh ngã ở 'lỗi' và thanh huyền ở 'gì'.",
        "Mark the creaky rise on 'lỗi' and fall gently on 'gì'.",
        "lỗi 发好跌声，gì 用平缓玄声收尾。",
      ]),
    ],
    writing: { tier: "sentence", model: "Xin chào, cảm ơn!" },
    speaking: {
      prompt: [
        "Nói lời chào và cảm ơn lịch sự: Xin chào, cảm ơn rất nhiều.",
        "Say a polite greeting and thank-you: Xin chào, cảm ơn rất nhiều.",
        "用越南语说礼貌问候与致谢：Xin chào, cảm ơn rất nhiều.",
      ],
      model: "Xin chào, cảm ơn rất nhiều.",
      rubric: [
        ["Thanh điệu chữ 'chào' và 'cảm' chính xác.", "Accurate tones on 'chào' and 'cảm'.", "chào 和 cảm 声调准确。"],
        ["Ngắt nhịp tự nhiên.", "Natural phrasing.", "停顿自然。"],
      ],
    },
    review: [
      ["Thực hành chào ba người giả định: Chào anh, Chào chị, Xin chào.", "Practice greeting with Chào anh, Chào chị, and Xin chào.", "练习用 Chào anh、Chào chị、Xin chào 打招呼。"],
    ],
    questions: [
      choice(
        "Which phrase means 'Thank you'?",
        ["Xin lỗi", "Cảm ơn", "Không có gì", "Xin chào"],
        1,
        "'Cảm ơn' nghĩa là thank you.",
      ),
      choice(
        "How do you reply politely to 'Cảm ơn'?",
        ["Xin chào", "Không có gì", "Chào anh", "Mả"],
        1,
        "'Không có gì' dùng để đáp lại lời cảm ơn.",
      ),
      typing(
        "Gõ cụm từ chào hỏi lịch sự nghĩa là 'Hello':",
        "Xin chào",
        "'Xin chào' là lời chào tiêu chuẩn.",
      ),
    ],
  },
  {
    id: "vi-a0-03",
    position: 3,
    minutes: 5,
    skill: "reading",
    title: [
      "Giới thiệu bản thân & quê quán",
      "Introducing Yourself & Origin",
      "自我介绍与籍贯",
    ],
    text: "Tôi tên là Minh. Tôi là sinh viên. Tôi đến từ Hà Nội. Rất vui được gặp bạn.",
    translation: [
      "Tôi tên là Minh. Tôi là sinh viên. Tôi đến từ Hà Nội. Rất vui được gặp bạn.",
      "My name is Minh. I am a student. I come from Hanoi. Nice to meet you.",
      "我叫明。我是一名学生。我来自河内。很高兴认识你。",
    ],
    explanation: [
      "Mẫu câu 'Tôi tên là ...' dùng để giới thiệu tên; 'Tôi là ...' giới thiệu nghề nghiệp; 'Tôi đến từ ...' nói nơi xuất thân.",
      "Use 'Tôi tên là ...' for your name, 'Tôi là ...' for your role, and 'Tôi đến từ ...' for where you come from.",
      "用 Tôi tên là ... 介绍姓名，Tôi là ... 说明身份，Tôi đến từ ... 说明来自哪里。",
    ],
    objectives: [
      [
        "Nói được tên và nghề nghiệp bằng cấu trúc 'Tôi tên là...' và 'Tôi là...'.",
        "State your name and occupation using 'Tôi tên là...' and 'Tôi là...'.",
        "用 Tôi tên là... 和 Tôi là... 介绍姓名和职业。",
      ],
      [
        "Hỏi và trả lời quê quán với 'đến từ'.",
        "Ask and answer where someone is from with 'đến từ'.",
        "使用 đến từ 表达籍贯或来源地。",
      ],
    ],
    teachingPoints: [
      point(
        ["Cấu trúc giới thiệu tên", "Name introduction pattern", "姓名介绍句型"],
        [
          "'Tên' là danh từ, 'là' nối chủ ngữ với tên riêng.",
          "'Tên' means name and 'là' links the subject to your name.",
          "tên 表示名字，là 连接主语和姓名。",
        ],
        [
          ["Tôi tên là Lan.", "My name is Lan.", "我叫兰。"],
          ["Bạn tên là gì?", "What is your name?", "你叫什么名字？"],
        ],
      ),
      point(
        ["Nói nơi đến", "Stating origin", "表达来自某地"],
        [
          "Đặt tên thành phố hoặc quốc gia ngay sau cụm 'đến từ'.",
          "Place the city or country right after 'đến từ'.",
          "在 đến từ 后面直接加上城市或国家名。",
        ],
        [
          ["Tôi đến từ Việt Nam.", "I am from Vietnam.", "我来自越南。"],
          ["Rất vui được gặp bạn.", "Nice to meet you.", "很高兴认识你。"],
        ],
      ),
    ],
    vocabulary: vocab([
      ["tôi", "đại từ ngôi thứ nhất trung tính", "I / me", "我"],
      ["tên", "tên gọi", "name", "名字"],
      ["sinh viên", "người học đại học", "university student", "大学生"],
      ["đến từ", "xuất phát từ nơi nào", "come from", "来自"],
      ["rất vui", "vui mừng", "very happy / glad", "很高兴"],
      ["gặp", "gặp gỡ", "to meet", "见面"],
    ]),
    pronunciation: [
      pron("Tôi tên là Minh.", [
        "Giữ thanh ngang đều ở 'Tôi tên' và hạ nhẹ ở 'là'.",
        "Keep 'Tôi tên' steady and drop gently on 'là'.",
        "Tôi tên 平稳连读，là 轻声下降。",
      ]),
      pron("Rất vui được gặp bạn.", [
        "Nhấn rõ thanh sắc ở 'Rất' và đọc gọn âm cuối nặng ở 'được, gặp, bạn'.",
        "Rise on 'Rất' and close 'được', 'gặp', and 'bạn' cleanly.",
        "Rất 上扬明显，được、gặp、bạn 收尾干净。",
      ]),
    ],
    writing: { tier: "sentence", model: "Tôi tên là Minh." },
    speaking: {
      prompt: [
        "Tự giới thiệu tên và nơi đến bằng tiếng Việt.",
        "Introduce your name and origin in Vietnamese.",
        "用越南语介绍你的名字和来自哪里。",
      ],
      model: "Tôi tên là Minh. Tôi đến từ Hà Nội.",
      rubric: [
        ["Dùng đúng mẫu 'Tôi tên là' và 'đến từ'.", "Use 'Tôi tên là' and 'đến từ' accurately.", "正确使用 Tôi tên là 和 đến từ。"],
        ["Thanh điệu rõ ràng ở 'đến từ'.", "Clear tones on 'đến từ'.", "đến từ 声调清晰。"],
      ],
    },
    review: [
      ["Thay tên của bạn vào câu: Tôi tên là ... Tôi đến từ ...", "Substitute your own name and city into the intro pattern.", "把你自己的名字和城市代入句型练习。"],
    ],
    questions: [
      choice(
        "Which sentence means 'I am a student'?",
        ["Tôi tên là Minh.", "Tôi là sinh viên.", "Tôi đến từ Hà Nội.", "Rất vui được gặp bạn."],
        1,
        "'Tôi là sinh viên.' nghĩa là I am a student.",
      ),
      choice(
        "Complete: Tôi ___ Việt Nam. (I come from Vietnam)",
        ["tên là", "cảm ơn", "đến từ", "xin chào"],
        2,
        "'đến từ' mang nghĩa come from.",
      ),
      typing(
        "Hoàn thành câu: Tôi ___ là Minh.",
        "tên",
        "'Tôi tên là Minh' là cách giới thiệu tên.",
      ),
    ],
  },
  {
    id: "vi-a0-04",
    position: 4,
    minutes: 6,
    skill: "listening",
    title: [
      "Số đếm, giờ giấc & hôm nay",
      "Numbers, Time & Today",
      "数字、时间与今天",
    ],
    text: "Một, hai, ba, bốn, năm, sáu, bảy, tám, chín, mười. Bây giờ là tám giờ sáng.",
    translation: [
      "Một, hai, ba, bốn, năm, sáu, bảy, tám, chín, mười. Bây giờ là tám giờ sáng.",
      "One, two, three, four, five, six, seven, eight, nine, ten. It is eight o'clock in the morning now.",
      "一、二、三、四、五、六、七、八、九、十。现在是早上八点。",
    ],
    explanation: [
      "Học thuộc 10 số đếm cơ bản từ 1 đến 10 và dùng cấu trúc '[số] giờ' để nói giờ chẵn; thêm 'sáng', 'chiều', 'tối' để chỉ buổi.",
      "Learn numbers 1 to 10 and attach 'giờ' for hours, optionally adding 'sáng' (morning), 'chiều' (afternoon), or 'tối' (evening).",
      "掌握 1 到 10 的数字后，在数字后加 giờ 表示几点，可再加 sáng/chiều/tối 区分时段。",
    ],
    objectives: [
      [
        "Đếm trôi chảy từ 1 (một) đến 10 (mười).",
        "Count smoothly from 1 (một) to 10 (mười).",
        "流利地从 1（một）数到 10（mười）。",
      ],
      [
        "Hỏi và nói giờ hiện tại với 'Mấy giờ rồi?'.",
        "Ask and tell the current time using 'Mấy giờ rồi?'.",
        "用 Mấy giờ rồi? 询问并回答现在几点。",
      ],
    ],
    teachingPoints: [
      point(
        ["Hỏi mấy giờ rồi", "Asking the time", "询问时间"],
        [
          "Dùng 'Bây giờ là mấy giờ?' hoặc ngắn gọn 'Mấy giờ rồi?'.",
          "Ask 'Bây giờ là mấy giờ?' or concisely 'Mấy giờ rồi?'.",
          "可以说 Bây giờ là mấy giờ? 或简短问 Mấy giờ rồi?。",
        ],
        [
          ["Bây giờ là chín giờ.", "It is nine o'clock now.", "现在是九点。"],
          ["Hôm nay là thứ Hai.", "Today is Monday.", "今天是星期一。"],
        ],
      ),
      point(
        ["Các buổi trong ngày", "Parts of the day", "一天中的时段"],
        [
          "Ghép 'sáng', 'trưa', 'chiều', 'tối' ngay sau chữ 'giờ'.",
          "Append 'sáng', 'trưa', 'chiều', or 'tối' right after 'giờ'.",
          "把 sáng（早）、trưa（中）、chiều（下）、tối（晚）放在 giờ 之后。",
        ],
        [
          ["bảy giờ sáng", "seven in the morning", "早上七点"],
          ["tám giờ tối", "eight in the evening", "晚上八点"],
        ],
      ),
    ],
    vocabulary: vocab([
      ["một", "số 1", "one", "一"],
      ["năm", "số 5", "five", "五"],
      ["mười", "số 10", "ten", "十"],
      ["bây giờ", "hiện tại, lúc này", "now", "现在"],
      ["giờ", "đơn vị giờ đồng hồ", "o'clock / hour", "点 / 小时"],
      ["hôm nay", "ngày hiện tại", "today", "今天"],
    ]),
    pronunciation: [
      pron("Một, hai, ba, bốn, năm.", [
        "Giữ thanh nặng ở 'một', thanh sắc ở 'bốn' và thanh ngang ở 'hai, ba, năm'.",
        "Keep 'một' low-short, 'bốn' rising, and 'hai, ba, năm' level.",
        "một 低短，bốn 上扬，hai、ba、năm 保持平调。",
      ]),
      pron("Bây giờ là tám giờ sáng.", [
        "Phân biệt cặp thanh huyền 'giờ' và thanh sắc 'tám, sáng'.",
        "Contrast falling 'giờ' with rising 'tám' and 'sáng'.",
        "对比降调 giờ 与升调 tám、sáng。",
      ]),
    ],
    writing: { tier: "word", model: "tám giờ sáng" },
    speaking: {
      prompt: [
        "Đếm từ một đến năm và nói: Bây giờ là tám giờ sáng.",
        "Count one to five and say: Bây giờ là tám giờ sáng.",
        "从一数到五并说出：Bây giờ là tám giờ sáng。",
      ],
      model: "Một, hai, ba, bốn, năm. Bây giờ là tám giờ sáng.",
      rubric: [
        ["Đếm đúng thứ tự 1–5.", "Count 1–5 accurately.", "准确数出 1 到 5。"],
        ["Đọc rõ 'tám giờ sáng'.", "Articulate 'tám giờ sáng' clearly.", "清晰说出 tám giờ sáng。"],
      ],
    },
    review: [
      ["Nhìn đồng hồ hiện tại và nói giờ bằng tiếng Việt.", "Check the current clock and say the hour in Vietnamese.", "看一眼现在的时间并用越南语说出几点。"],
    ],
    questions: [
      choice(
        "Which word means 'ten'?",
        ["một", "năm", "tám", "mười"],
        3,
        "'mười' nghĩa là số 10.",
      ),
      choice(
        "What does 'Bây giờ là tám giờ sáng' mean?",
        ["It is 8 PM", "It is 8 AM now", "Today is Monday", "Thank you"],
        1,
        "'Bây giờ' = now, 'tám giờ sáng' = 8 AM.",
      ),
      typing(
        "Gõ từ tiếng Việt nghĩa là 'today':",
        "hôm nay",
        "'hôm nay' nghĩa là today.",
      ),
    ],
  },
  {
    id: "vi-a0-05",
    position: 5,
    minutes: 6,
    skill: "speaking",
    title: [
      "Gọi món phở, cà phê & tính tiền",
      "Ordering Food, Coffee & Paying",
      "点河粉、咖啡与买单",
    ],
    text: "Cho tôi một tô phở bò và một ly cà phê sữa đá. Làm ơn tính tiền giúp tôi.",
    translation: [
      "Cho tôi một tô phở bò và một ly cà phê sữa đá. Làm ơn tính tiền giúp tôi.",
      "Please give me a bowl of beef pho and an iced milk coffee. Please bring the bill.",
      "请给我一碗牛肉河粉和一杯冰奶咖啡。请帮我结账。",
    ],
    explanation: [
      "Cấu trúc 'Cho tôi ...' rất phổ biến khi gọi món ăn hoặc đồ uống. Thêm 'làm ơn' hoặc 'giúp tôi' để câu lịch sự hơn.",
      "'Cho tôi ...' is the standard polite way to order food or drinks; add 'làm ơn' or 'giúp tôi' for extra politeness.",
      "点餐时最常用 Cho tôi ...（给我……）；加上 làm ơn 或 giúp tôi 会更礼貌。",
    ],
    objectives: [
      [
        "Gọi món ăn và thức uống quen thuộc bằng 'Cho tôi một...'.",
        "Order food and drinks using 'Cho tôi một...'.",
        "会用 Cho tôi một... 点餐和点饮品。",
      ],
      [
        "Yêu cầu thanh toán lịch sự bằng 'Tính tiền giúp tôi'.",
        "Ask for the bill politely using 'Tính tiền giúp tôi'.",
        "学会礼貌请求买单：Tính tiền giúp tôi。",
      ],
    ],
    teachingPoints: [
      point(
        ["Gọi món bằng lượng từ", "Ordering with classifiers", "带量词的点餐表达"],
        [
          "Dùng 'tô' (bát to) cho phở/bún và 'ly' (cốc) cho cà phê/nước.",
          "Use 'tô' (bowl) for noodle soups and 'ly' (glass/cup) for drinks.",
          "汤粉用量词 tô（碗），饮料用 ly（杯）。",
        ],
        [
          ["một tô phở gà", "a bowl of chicken pho", "一碗鸡肉河粉"],
          ["một ly trà đá", "a glass of iced tea", "一杯冰茶"],
        ],
      ),
      point(
        ["Nhờ tính tiền", "Asking for the check", "请求结账"],
        [
          "Nói 'Em ơi, tính tiền' hoặc 'Làm ơn tính tiền giúp tôi'.",
          "Say 'Làm ơn tính tiền giúp tôi' when you are ready to pay.",
          "准备付款时说 Làm ơn tính tiền giúp tôi。",
        ],
        [
          ["Tính tiền giúp tôi.", "Check, please.", "请帮我结账。"],
          ["Ngon quá!", "So delicious!", "太好吃了！"],
        ],
      ),
    ],
    vocabulary: vocab([
      ["cho tôi", "vui lòng đưa cho tôi", "give me / I would like", "请给我"],
      ["phở bò", "món phở thịt bò", "beef pho", "牛肉河粉"],
      ["cà phê sữa đá", "cà phê pha sữa đặc và đá", "Vietnamese iced milk coffee", "越式冰奶咖啡"],
      ["nước suối", "nước uống đóng chai", "bottled water", "矿泉水"],
      ["tính tiền", "thanh toán hóa đơn", "pay the bill / check please", "结账 / 买单"],
      ["ngon", "có hương vị tuyệt", "delicious", "好吃"],
    ]),
    pronunciation: [
      pron("Cho tôi một tô phở bò.", [
        "Giữ rõ thanh hỏi ở 'phở' và thanh huyền ở 'bò'.",
        "Make the dipping tone on 'phở' and low falling tone on 'bò' distinct.",
        "phở 读清问声，bò 用玄声下降。",
      ]),
      pron("Cà phê sữa đá, tính tiền.", [
        "Phân biệt thanh ngã ở 'sữa' và thanh sắc ở 'đá, tính'.",
        "Contrast creaky 'sữa' with rising 'đá' and 'tính'.",
        "注意 sữa 的跌声与 đá、tính 的锐声区别。",
      ]),
    ],
    writing: { tier: "sentence", model: "Cho tôi một ly cà phê." },
    speaking: {
      prompt: [
        "Gọi một món ăn và nhờ tính tiền bằng tiếng Việt.",
        "Order a meal and ask for the check in Vietnamese.",
        "用越南语点一道菜并礼貌请求买单。",
      ],
      model: "Cho tôi một tô phở bò. Làm ơn tính tiền giúp tôi.",
      rubric: [
        ["Dùng đúng 'Cho tôi' và lượng từ 'tô' hoặc 'ly'.", "Use 'Cho tôi' and 'tô'/'ly' properly.", "正确使用 Cho tôi 与量词 tô/ly。"],
        ["Phát âm đúng 'phở' và 'tính tiền'.", "Pronounce 'phở' and 'tính tiền' accurately.", "准确读出 phở 和 tính tiền。"],
      ],
    },
    review: [
      ["Thử thay 'phở bò' bằng 'nước suối' trong mẫu câu gọi món.", "Swap 'phở bò' with 'nước suối' in the ordering sentence.", "把 phở bò 换成 nước suối 造句。"],
    ],
    questions: [
      choice(
        "Which phrase means 'Check / bill, please'?",
        ["Ngon quá", "Tính tiền giúp tôi", "Tôi tên là Minh", "Rất vui được gặp bạn"],
        1,
        "'Tính tiền' dùng khi muốn thanh toán hóa đơn.",
      ),
      choice(
        "Which classifier is used for a bowl of phở?",
        ["ly", "tô", "giờ", "tên"],
        1,
        "'tô' dùng cho bát phở lớn.",
      ),
      typing(
        "Gõ cụm từ lịch sự mở đầu khi gọi món nghĩa là 'I would like / give me':",
        "Cho tôi",
        "'Cho tôi ...' dùng để gọi món.",
      ),
    ],
  },
  {
    id: "vi-a0-06",
    position: 6,
    minutes: 5,
    skill: "reading",
    title: [
      "Hỏi đường & chỉ hướng đi",
      "Asking Directions & Navigation",
      "问路与指方向",
    ],
    text: "Xin hỏi, ga tàu ở đâu? Bạn đi thẳng, sau đó rẽ trái ở ngã tư. Nó ở bên phải.",
    translation: [
      "Xin hỏi, ga tàu ở đâu? Bạn đi thẳng, sau đó rẽ trái ở ngã tư. Nó ở bên phải.",
      "Excuse me, where is the train station? Go straight, then turn left at the intersection. It is on the right.",
      "请问，火车站在哪里？你直走，然后在十字路口左转。它在右边。",
    ],
    explanation: [
      "Mở đầu câu hỏi lịch sự với người lạ bằng 'Xin hỏi, ... ở đâu?'. Ba hướng cơ bản là 'đi thẳng', 'rẽ trái', 'rẽ phải'.",
      "Start polite direction questions with 'Xin hỏi, [place] ở đâu?'. Three core directions are 'đi thẳng', 'rẽ trái', and 'rẽ phải'.",
      "向陌生人问路以 Xin hỏi, ... ở đâu? 开头。三个基础方向：đi thẳng（直走）、rẽ trái（左转）、rẽ phải（右转）。",
    ],
    objectives: [
      [
        "Hỏi vị trí địa điểm bằng mẫu '[Địa điểm] ở đâu?'.",
        "Ask where a place is using '[Place] ở đâu?'.",
        "会用 [地点] ở đâu? 询问位置。",
      ],
      [
        "Hiểu và dùng ba hướng đi: đi thẳng, rẽ trái, rẽ phải.",
        "Understand and give basic directions: straight, left, right.",
        "理解并说出直走、左转、右转。",
      ],
    ],
    teachingPoints: [
      point(
        ["Mẫu câu hỏi vị trí", "Asking where something is", "询问位置句型"],
        [
          "Đặt tên địa điểm lên trước cụm 'ở đâu?'.",
          "Place the destination before 'ở đâu?'.",
          "把地点名称放在 ở đâu? 前面。",
        ],
        [
          ["Nhà vệ sinh ở đâu?", "Where is the restroom?", "洗手间在哪里？"],
          ["Sân bay cách đây bao xa?", "How far is the airport?", "机场离这里多远？"],
        ],
      ),
      point(
        ["Hướng trái và phải", "Left and right directions", "左右方向"],
        [
          "'Trái' là bên trái, 'phải' là bên phải; kết hợp với 'rẽ' (quay hướng) hoặc 'bên' (phía).",
          "'Trái' is left and 'phải' is right; combine them with 'rẽ' (turn) or 'bên' (side).",
          "trái 为左，phải 为右；常与 rẽ（转）或 bên（边）搭配。",
        ],
        [
          ["rẽ trái", "turn left", "左转"],
          ["ở bên phải", "on the right side", "在右边"],
        ],
      ),
    ],
    vocabulary: vocab([
      ["xin hỏi", "mở đầu hỏi lịch sự", "excuse me, may I ask", "请问"],
      ["ở đâu", "tại nơi nào", "where", "在哪里"],
      ["đi thẳng", "tiếp tục đi về phía trước", "go straight", "直走"],
      ["rẽ trái", "quẹo sang bên trái", "turn left", "左转"],
      ["rẽ phải", "quẹo sang bên phải", "turn right", "右转"],
      ["gần", "khoảng cách ngắn", "near / close", "近"],
    ]),
    pronunciation: [
      pron("Xin hỏi, ga tàu ở đâu?", [
        "Nhấn thanh hỏi ở 'hỏi, ở' và hạ nhẹ ở 'tàu'.",
        "Mark the dipping tones in 'hỏi' and 'ở' clearly.",
        "注意 hỏi 和 ở 的问声起伏，tàu 读玄声。",
      ]),
      pron("Đi thẳng, rẽ trái, bên phải.", [
        "Phân biệt thanh hỏi 'thẳng, phải' với thanh ngã 'rẽ' và thanh sắc 'trái'.",
        "Keep 'thẳng'/'phải' (hỏi), 'rẽ' (ngã), and 'trái' (sắc) distinct.",
        "区分 thẳng/phải（问声）、rẽ（跌声）与 trái（锐声）。",
      ]),
    ],
    writing: { tier: "sentence", model: "Ga tàu ở đâu?" },
    speaking: {
      prompt: [
        "Hỏi đường đến ga tàu và đọc câu chỉ dẫn đi thẳng, rẽ trái.",
        "Ask where the station is and say go straight, turn left.",
        "用越南语问火车站在哪里并说出直走、左转。",
      ],
      model: "Xin hỏi, ga tàu ở đâu? Đi thẳng rồi rẽ trái.",
      rubric: [
        ["Dùng đúng mẫu 'Xin hỏi ... ở đâu?'.", "Use 'Xin hỏi ... ở đâu?' accurately.", "正确使用 Xin hỏi ... ở đâu?。"],
        ["Phân biệt đúng 'trái' và 'phải'.", "Distinguish 'trái' and 'phải'.", "准确区分 trái 和 phải。"],
      ],
    },
    review: [
      ["Luyện đọc nhanh cặp từ đối lập: rẽ trái - rẽ phải, gần - xa.", "Drill opposite pairs: rẽ trái vs rẽ phải, gần vs xa.", "练习反义词对：rẽ trái / rẽ phải、gần / xa。"],
    ],
    questions: [
      choice(
        "What does 'Đi thẳng' mean?",
        ["Turn left", "Turn right", "Go straight", "Stop here"],
        2,
        "'Đi thẳng' nghĩa là go straight.",
      ),
      choice(
        "Which phrase asks 'Where is it?'",
        ["Ở đâu?", "Bao nhiêu?", "Khi nào?", "Của ai?"],
        0,
        "'ở đâu?' dùng để hỏi vị trí.",
      ),
      typing(
        "Gõ cụm từ nghĩa là 'turn right':",
        "rẽ phải",
        "'rẽ phải' nghĩa là turn right.",
      ),
    ],
  },
  {
    id: "vi-a0-07",
    position: 7,
    minutes: 5,
    skill: "speaking",
    title: [
      "Mua sắm, hỏi giá & trả tiền",
      "Shopping, Prices & Checkout",
      "购物、询价与付款",
    ],
    text: "Cái này bao nhiêu tiền? Giá năm mươi nghìn đồng. Đắt quá, bớt một chút được không?",
    translation: [
      "Cái này bao nhiêu tiền? Giá năm mươi nghìn đồng. Đắt quá, bớt một chút được không?",
      "How much is this? It costs fifty thousand dong. Too expensive, could you lower the price a little?",
      "这个多少钱？价格五万越南盾。太贵了，能便宜一点吗？",
    ],
    explanation: [
      "Khi mua hàng ở chợ hoặc cửa hàng, dùng 'Cái này bao nhiêu tiền?' để hỏi giá. Tiền Việt thường tính theo 'nghìn đồng'.",
      "Ask 'Cái này bao nhiêu tiền?' for the price of an item. Vietnamese prices are commonly quoted in 'nghìn đồng' (thousands of dong).",
      "购物时问价格用 Cái này bao nhiêu tiền?，越南盾常以 nghìn đồng（千盾）计价。",
    ],
    objectives: [
      [
        "Hỏi giá bằng 'Cái này bao nhiêu tiền?'.",
        "Ask prices with 'Cái này bao nhiêu tiền?'.",
        "学会用 Cái này bao nhiêu tiền? 询价。",
      ],
      [
        "Hiểu số tiền tính bằng nghìn đồng và nhận xét đắt/rẻ.",
        "Understand prices in thousands of đồng and say expensive/cheap.",
        "听懂以千盾为单位的价格并表达贵/便宜。",
      ],
    ],
    teachingPoints: [
      point(
        ["Hỏi giá một món đồ", "Asking an item's price", "询问物品价格"],
        [
          "Dùng 'Cái này' (vật ở gần) hoặc 'Cái kia' (vật ở xa) trước 'bao nhiêu tiền?'.",
          "Use 'Cái này' (this one) or 'Cái kia' (that one) before 'bao nhiêu tiền?'.",
          "在 bao nhiêu tiền? 前用 Cái này（这个）或 Cái kia（那个）。",
        ],
        [
          ["Cái này bao nhiêu tiền?", "How much is this?", "这个多少钱？"],
          ["Rẻ quá!", "So cheap!", "真便宜！"],
        ],
      ),
      point(
        ["Thương lượng nhẹ nhàng", "Polite bargaining", "礼貌讲价"],
        [
          "Đuôi câu '... được không?' dùng để hỏi xin phép hoặc đề nghị lịch sự.",
          "Ending a request with '... được không?' softens it into a polite question.",
          "句尾加 ... được không? 可以礼貌地提出请求。",
        ],
        [
          ["Bớt một chút được không?", "Can you discount a little?", "能少一点吗？"],
          ["Tôi lấy cái này.", "I will take this one.", "我要这个。"],
        ],
      ),
    ],
    vocabulary: vocab([
      ["cái này", "đồ vật ở gần", "this one", "这个"],
      ["bao nhiêu", "hỏi số lượng hoặc giá cả", "how much / how many", "多少"],
      ["tiền", "tiền bạc", "money", "钱"],
      ["nghìn đồng", "đơn vị tiền tệ 1.000 VND", "thousand VND", "千越南盾"],
      ["đắt", "giá cao", "expensive", "贵"],
      ["rẻ", "giá thấp", "cheap", "便宜"],
    ]),
    pronunciation: [
      pron("Cái này bao nhiêu tiền?", [
        "Giữ sắc ở 'Cái' và huyền ở 'này, tiền'.",
        "Rise on 'Cái' and fall smoothly on 'này' and 'tiền'.",
        "Cái 读锐声，này 和 tiền 用玄声收尾。",
      ]),
      pron("Đắt quá, bớt một chút.", [
        "Đọc gọn các âm có dấu sắc kết thúc bằng t: 'Đắt, bớt, chút'.",
        "Keep the checked rising syllables 'Đắt', 'bớt', and 'chút' crisp.",
        "注意 Đắt、bớt、chút 等促音锐声要短促有力。",
      ]),
    ],
    writing: { tier: "sentence", model: "Cái này bao nhiêu tiền?" },
    speaking: {
      prompt: [
        "Hỏi giá một món đồ và nói bạn muốn lấy món đó.",
        "Ask the price of an item and say you will take it.",
        "用越南语询问一件商品的价格并表示买下它。",
      ],
      model: "Cái này bao nhiêu tiền? Tôi lấy cái này.",
      rubric: [
        ["Hỏi đúng câu 'bao nhiêu tiền'.", "Ask 'bao nhiêu tiền' accurately.", "正确说出 bao nhiêu tiền。"],
        ["Thanh điệu ở 'tiền' và 'lấy' tự nhiên.", "Natural tones on 'tiền' and 'lấy'.", "tiền 和 lấy 声调自然。"],
      ],
    },
    review: [
      ["Tập đọc các mức giá: mười nghìn, hai mươi nghìn, năm mươi nghìn.", "Practice reading prices: 10k, 20k, 50k VND.", "练习价格表达：1万、2万、5万越南盾。"],
    ],
    questions: [
      choice(
        "Which question asks 'How much is this?'",
        ["Cái này ở đâu?", "Cái này bao nhiêu tiền?", "Bạn tên là gì?", "Mấy giờ rồi?"],
        1,
        "'Cái này bao nhiêu tiền?' dùng để hỏi giá.",
      ),
      choice(
        "What is the opposite of 'đắt' (expensive)?",
        ["ngon", "rẻ", "gần", "mới"],
        1,
        "'rẻ' nghĩa là cheap.",
      ),
      typing(
        "Gõ từ tiếng Việt nghĩa là 'money':",
        "tiền",
        "'tiền' nghĩa là money.",
      ),
    ],
  },
  {
    id: "vi-a0-08",
    position: 8,
    minutes: 5,
    skill: "reading",
    title: [
      "Gia đình & bạn bè thân thiết",
      "Family & Close Friends",
      "家人与好朋友",
    ],
    text: "Gia đình tôi có bốn người: bố, mẹ, chị gái và tôi. Đây là bạn thân của tôi.",
    translation: [
      "Gia đình tôi có bốn người: bố, mẹ, chị gái và tôi. Đây là bạn thân của tôi.",
      "My family has four people: dad, mom, my older sister, and me. This is my close friend.",
      "我家有四口人：爸爸、妈妈、姐姐和我。这是我的好朋友。",
    ],
    explanation: [
      "Dùng 'có + [số] + người' để nói số thành viên trong gia đình. Từ 'của' biểu thị sở hữu: 'bạn của tôi' (người bạn của tôi).",
      "Use 'có [number] người' to count family members. Use 'của' to express possession (noun + của + owner).",
      "用 có [人数] người 说明家里有几口人；của 表示所属（名词 + của + 拥有者）。",
    ],
    objectives: [
      [
        "Kể tên các thành viên cơ bản trong gia đình: bố, mẹ, anh, chị, em.",
        "Name core family members: dad, mom, older/younger siblings.",
        "会说出家庭成员：爸爸、妈妈、哥哥、姐姐、弟弟妹妹。",
      ],
      [
        "Dùng 'của' để giới thiệu người thân hoặc bạn bè.",
        "Use 'của' to introduce relatives and friends.",
        "用 của 介绍家人和朋友。",
      ],
    ],
    teachingPoints: [
      point(
        ["Giới thiệu số người trong nhà", "Counting family members", "介绍家庭人数"],
        [
          "Mẫu câu chuẩn: 'Gia đình tôi có ... người'.",
          "Standard pattern: 'Gia đình tôi có [number] người'.",
          "常用句型：Gia đình tôi có [数字] người。",
        ],
        [
          ["Nhà tôi có ba người.", "My household has three people.", "我家有三口人。"],
          ["Em trai tôi mười tuổi.", "My younger brother is ten.", "我弟弟十岁。"],
        ],
      ),
      point(
        ["Sở hữu với chữ 'của'", "Possession with 'của'", "用 của 表示所有关系"],
        [
          "Ngược với tiếng Anh và tiếng Trung, danh từ đứng trước 'của': 'bạn của tôi'.",
          "Unlike English or Chinese, the possessed noun comes before 'của': 'bạn của tôi'.",
          "与汉语相反，被修饰名词放在 của 前面，如 bạn của tôi（我的朋友）。",
        ],
        [
          ["bạn thân của tôi", "my close friend", "我的好朋友"],
          ["tên của chị ấy", "her name", "她的名字"],
        ],
      ),
    ],
    vocabulary: vocab([
      ["gia đình", "tập hợp người thân trong nhà", "family", "家庭"],
      ["bố", "cha (cách gọi phổ biến ở miền Bắc)", "dad / father", "爸爸"],
      ["mẹ", "má, người sinh thành", "mom / mother", "妈妈"],
      ["em", "người nhỏ tuổi hơn (em trai hoặc em gái)", "younger sibling", "弟弟 / 妹妹"],
      ["bạn thân", "người bạn rất gắn bó", "close friend", "好朋友"],
      ["của", "từ chỉ sở hữu", "of / belonging to", "的"],
    ]),
    pronunciation: [
      pron("Gia đình tôi có bốn người.", [
        "Đọc nhẹ phụ âm 'Gi' như 'z' (miền Bắc) hoặc 'y' (miền Nam), giữ rõ thanh huyền ở 'đình, người'.",
        "Pronounce 'Gi' smoothly and keep the falling tone on 'đình' and 'người'.",
        "读清 Gia，保持 đình 和 người 的低降玄声。",
      ]),
      pron("Đây là bạn thân của tôi.", [
        "Nhấn rõ thanh nặng ở 'bạn' và thanh hỏi ở 'của'.",
        "Lower firmly on 'bạn' and dip on 'của'.",
        "bạn 读重声低顿，của 发好问声。",
      ]),
    ],
    writing: { tier: "sentence", model: "Gia đình tôi có bốn người." },
    speaking: {
      prompt: [
        "Nói số thành viên trong gia đình bạn bằng tiếng Việt.",
        "Say how many people are in your family in Vietnamese.",
        "用越南语说出你家有几口人。",
      ],
      model: "Gia đình tôi có bốn người.",
      rubric: [
        ["Dùng đúng cấu trúc 'Gia đình tôi có ... người'.", "Use 'Gia đình tôi có ... người' accurately.", "正确使用 Gia đình tôi có ... người。"],
        ["Số đếm phát âm rõ ràng.", "Number is clearly pronounced.", "数字发音清晰。"],
      ],
    },
    review: [
      ["Đặt 2 câu dùng 'của': bạn của tôi, nhà của tôi.", "Make two phrases with 'của': bạn của tôi, nhà của tôi.", "用 của 造两个短语：bạn của tôi、nhà của tôi。"],
    ],
    questions: [
      choice(
        "What does 'Gia đình tôi có bốn người' mean?",
        ["My friend is four", "My family has four people", "I live on floor four", "It is four o'clock"],
        1,
        "'Gia đình' = family, 'bốn người' = four people.",
      ),
      choice(
        "How do you say 'my close friend'?",
        ["tôi của bạn thân", "bạn thân của tôi", "bố mẹ của bạn", "của tôi bạn"],
        1,
        "Danh từ 'bạn thân' đứng trước 'của tôi'.",
      ),
      typing(
        "Gõ từ tiếng Việt nghĩa là 'family':",
        "gia đình",
        "'gia đình' nghĩa là family.",
      ),
    ],
  },
  {
    id: "vi-a0-09",
    position: 9,
    minutes: 5,
    skill: "listening",
    title: [
      "Sinh hoạt hằng ngày & thời tiết",
      "Daily Routine & Weather",
      "日常生活与天气",
    ],
    text: "Mỗi sáng tôi thức dậy lúc sáu giờ, đi làm bằng xe máy. Hôm nay trời nắng đẹp, không mưa.",
    translation: [
      "Mỗi sáng tôi thức dậy lúc sáu giờ, đi làm bằng xe máy. Hôm nay trời nắng đẹp, không mưa.",
      "Every morning I wake up at six and go to work by motorbike. Today the weather is sunny and nice, not rainy.",
      "每天早上我六点起床，骑摩托车去上班。今天天气晴朗，不下雨。",
    ],
    explanation: [
      "Dùng 'lúc + [giờ]' để nói thời điểm xảy ra hành động, và 'bằng + [phương tiện]' để nói cách di chuyển. Thời tiết thường bắt đầu với 'Trời ...'.",
      "Use 'lúc [time]' for when something happens, 'bằng [transport]' for how you travel, and 'Trời ...' to describe the weather.",
      "用 lúc [时间] 表示时间点，bằng [交通工具] 表示出行方式，用 Trời ... 描述天气。",
    ],
    objectives: [
      [
        "Kể thói quen hằng ngày với 'thức dậy', 'đi làm', 'đi học'.",
        "Describe daily routines with 'thức dậy', 'đi làm', and 'đi học'.",
        "用 thức dậy、đi làm、đi học 描述日常作息。",
      ],
      [
        "Nói về thời tiết cơ bản: trời nắng, trời mưa, trời mát.",
        "Talk about basic weather: sunny, rainy, cool.",
        "学会说基本天气：晴天、下雨、凉爽。",
      ],
    ],
    teachingPoints: [
      point(
        ["Thời gian và phương tiện", "Time and transport markers", "时间与交通方式助词"],
        [
          "'Lúc sáu giờ' nghĩa là at 6 o'clock; 'bằng xe buýt' nghĩa là by bus.",
          "'Lúc sáu giờ' means at 6 o'clock; 'bằng xe buýt' means by bus.",
          "lúc sáu giờ 表示在六点；bằng xe buýt 表示乘公交车。",
        ],
        [
          ["Tôi đi học lúc bảy giờ.", "I go to school at seven.", "我七点去上学。"],
          ["Đi làm bằng xe buýt.", "Go to work by bus.", "坐公交车去上班。"],
        ],
      ),
      point(
        ["Miêu tả thời tiết với 'Trời'", "Weather expressions with 'Trời'", "用 Trời 表达天气"],
        [
          "Đặt tính từ ngay sau 'Trời': trời nắng, trời mưa, trời lạnh.",
          "Place the weather word directly after 'Trời': trời nắng, trời mưa, trời lạnh.",
          "在 Trời 后面直接加天气词：trời nắng、trời mưa、trời lạnh。",
        ],
        [
          ["Hôm nay trời nắng.", "Today it is sunny.", "今天是晴天。"],
          ["Ngoài trời đang mưa.", "It is raining outside.", "外面在下雨。"],
        ],
      ),
    ],
    vocabulary: vocab([
      ["thức dậy", "ngủ dậy vào buổi sáng", "wake up", "起床"],
      ["đi làm", "đến nơi làm việc", "go to work", "上班"],
      ["đi học", "đến trường học", "go to school", "上学"],
      ["xe máy", "phương tiện hai bánh có động cơ", "motorbike", "摩托车"],
      ["trời nắng", "có ánh nắng mặt trời", "sunny", "晴天"],
      ["trời mưa", "có mưa rơi", "rainy", "下雨"],
    ]),
    pronunciation: [
      pron("Mỗi sáng tôi thức dậy.", [
        "Phân biệt thanh ngã ở 'Mỗi' và thanh nặng ở 'dậy'.",
        "Contrast creaky 'Mỗi' with low-glottal 'dậy'.",
        "区分 Mỗi 的跌声与 dậy 的重声。",
      ]),
      pron("Hôm nay trời nắng, không mưa.", [
        "Giữ thanh sắc rõ ở 'nắng' và thanh ngang êm ở 'mưa'.",
        "Keep 'nắng' crisp and rising, and 'mưa' level.",
        "nắng 保持清脆锐声，mưa 平声自然。",
      ]),
    ],
    writing: { tier: "sentence", model: "Hôm nay trời nắng đẹp." },
    speaking: {
      prompt: [
        "Nói giờ bạn thức dậy và thời tiết hôm nay.",
        "Say what time you wake up and today's weather.",
        "说出你几点起床以及今天的天气。",
      ],
      model: "Tôi thức dậy lúc sáu giờ. Hôm nay trời nắng đẹp.",
      rubric: [
        ["Dùng đúng 'lúc' trước giờ.", "Place 'lúc' before the clock time.", "在时间前正确使用 lúc。"],
        ["Phân biệt đúng 'trời nắng' và 'trời mưa'.", "Use 'trời nắng' or 'trời mưa' correctly.", "正确区分 trời nắng 与 trời mưa。"],
      ],
    },
    review: [
      ["Nhìn ra cửa sổ và mô tả thời tiết hiện tại bằng mẫu 'Hôm nay trời ...'.", "Look outside and describe today's weather with 'Hôm nay trời ...'.", "看看窗外，用 Hôm nay trời ... 描述现在天气。"],
    ],
    questions: [
      choice(
        "Which phrase means 'go to work'?",
        ["thức dậy", "đi làm", "trời nắng", "xe máy"],
        1,
        "'đi làm' nghĩa là go to work.",
      ),
      choice(
        "What does 'Hôm nay trời mưa' mean?",
        ["Today is sunny", "Today is rainy", "I wake up early", "By bus"],
        1,
        "'trời mưa' nghĩa là it is raining / rainy.",
      ),
      typing(
        "Gõ cụm từ nghĩa là 'wake up':",
        "thức dậy",
        "'thức dậy' nghĩa là wake up.",
      ),
    ],
  },
  {
    id: "vi-a0-10",
    position: 10,
    minutes: 6,
    skill: "speaking",
    title: [
      "Sức khỏe & tình huống khẩn cấp",
      "Health & Emergency Phrases",
      "健康与紧急求助",
    ],
    text: "Giúp tôi với! Tôi bị mệt và đau đầu. Bệnh viện gần nhất ở đâu? Hãy gọi bác sĩ giúp tôi.",
    translation: [
      "Giúp tôi với! Tôi bị mệt và đau đầu. Bệnh viện gần nhất ở đâu? Hãy gọi bác sĩ giúp tôi.",
      "Help me! I feel unwell and have a headache. Where is the nearest hospital? Please call a doctor for me.",
      "救命 / 帮帮我！我觉得不舒服而且头疼。最近的医院在哪里？请帮我叫医生。",
    ],
    explanation: [
      "Trong tình huống khẩn cấp, hãy nói rõ 'Giúp tôi với!' hoặc 'Tôi cần bác sĩ'. Dùng 'Tôi bị + [triệu chứng]' để mô tả cảm giác đau hay mệt.",
      "In urgent situations, call out 'Giúp tôi với!' or ask for 'bệnh viện' / 'bác sĩ'. Use 'Tôi bị ...' to describe pain or illness.",
      "遇到紧急情况时大声说 Giúp tôi với!，并询问 bệnh viện（医院）或请求叫 bác sĩ（医生）。用 Tôi bị ... 描述症状。",
    ],
    objectives: [
      [
        "Biết cách kêu gọi giúp đỡ khẩn cấp bằng 'Giúp tôi với!'.",
        "Ask for urgent help with 'Giúp tôi với!'.",
        "掌握紧急求助语：Giúp tôi với!。",
      ],
      [
        "Mô tả tình trạng cơ thể đơn giản và hỏi đường đến bệnh viện, nhà thuốc.",
        "Describe basic symptoms and locate a hospital or pharmacy.",
        "会简单描述身体不适并询问医院或药店位置。",
      ],
    ],
    teachingPoints: [
      point(
        ["Cấu trúc 'Tôi bị ...'", "Expressing symptoms with 'Tôi bị ...'", "用 Tôi bị ... 描述不适"],
        [
          "Ghép triệu chứng sau 'Tôi bị': mệt, sốt, đau đầu, đau bụng.",
          "Follow 'Tôi bị' with the symptom: mệt (tired), sốt (fever), đau đầu (headache).",
          "在 Tôi bị 后加症状：mệt（累）、sốt（发烧）、đau đầu（头疼）。",
        ],
        [
          ["Tôi bị đau đầu.", "I have a headache.", "我头疼。"],
          ["Tôi cần nước ấm.", "I need warm water.", "我需要温水。"],
        ],
      ),
      point(
        ["Gọi trợ giúp y tế", "Seeking medical help", "寻求医疗帮助"],
        [
          "Ghi nhớ ba từ khóa sống còn: 'bệnh viện' (hospital), 'bác sĩ' (doctor), 'nhà thuốc' (pharmacy).",
          "Remember three essential words: 'bệnh viện' (hospital), 'bác sĩ' (doctor), and 'nhà thuốc' (pharmacy).",
          "记住三个关键医疗词：bệnh viện（医院）、bác sĩ（医生）、nhà thuốc（药店）。",
        ],
        [
          ["Bệnh viện ở đâu?", "Where is the hospital?", "医院在哪里？"],
          ["Gọi bác sĩ giúp tôi!", "Call a doctor for me!", "请帮我叫医生！"],
        ],
      ),
    ],
    vocabulary: vocab([
      ["giúp tôi với", "câu cầu cứu khẩn cấp", "help me", "帮帮我"],
      ["mệt", "cảm thấy đuối sức, khó chịu", "tired / unwell", "累 / 不舒服"],
      ["đau đầu", "nhức ở vùng đầu", "headache", "头疼"],
      ["bệnh viện", "nơi khám chữa bệnh", "hospital", "医院"],
      ["bác sĩ", "thầy thuốc điều trị", "doctor", "医生"],
      ["nhà thuốc", "nơi bán thuốc", "pharmacy", "药店"],
    ]),
    pronunciation: [
      pron("Giúp tôi với!", [
        "Giữ thanh sắc rõ ở cả 'Giúp' và 'với' để truyền đạt sự khẩn cấp.",
        "Keep crisp rising tones on both 'Giúp' and 'với'.",
        "Giúp 和 với 的锐声要清晰果断。",
      ]),
      pron("Bệnh viện ở đâu? Gọi bác sĩ.", [
        "Phân biệt thanh nặng ở 'Bệnh, viện, Gọi' với thanh ngã ở 'sĩ'.",
        "Contrast heavy glottal tones on 'Bệnh viện' and 'Gọi' with creaky 'sĩ'.",
        "区分 Bệnh viện、Gọi 的重声与 sĩ 的跌声。",
      ]),
    ],
    writing: { tier: "sentence", model: "Giúp tôi với!" },
    speaking: {
      prompt: [
        "Nói câu nhờ giúp đỡ và hỏi đường đến bệnh viện gần nhất.",
        "Ask for help and ask where the nearest hospital is.",
        "用越南语求助并询问最近的医院在哪里。",
      ],
      model: "Giúp tôi với! Bệnh viện ở đâu?",
      rubric: [
        ["Phát âm dứt khoát cụm 'Giúp tôi với!'.", "Articulate 'Giúp tôi với!' clearly.", "清晰有力说出 Giúp tôi với!。"],
        ["Dùng đúng từ 'bệnh viện' hoặc 'bác sĩ'.", "Use 'bệnh viện' or 'bác sĩ' correctly.", "准确使用 bệnh viện 或 bác sĩ。"],
      ],
    },
    review: [
      ["Chúc mừng bạn hoàn thành khóa Tiếng Việt A0! Hãy ôn lại 6 thanh điệu và mẫu câu sinh tồn hằng ngày.", "Congratulations on completing Vietnamese A0! Review the six tones and daily survival phrases.", "恭喜完成越南语 A0 入门课程！请复习六个声调与日常生存句型。"],
    ],
    questions: [
      choice(
        "Which phrase means 'Help me!'?",
        ["Không có gì", "Giúp tôi với!", "Rẻ quá", "Đi thẳng"],
        1,
        "'Giúp tôi với!' dùng để kêu gọi trợ giúp khẩn cấp.",
      ),
      choice(
        "Which word means 'hospital'?",
        ["nhà thuốc", "bệnh viện", "bác sĩ", "phở bò"],
        1,
        "'bệnh viện' nghĩa là hospital.",
      ),
      typing(
        "Gõ từ tiếng Việt nghĩa là 'doctor':",
        "bác sĩ",
        "'bác sĩ' nghĩa là doctor.",
      ),
    ],
  },
];

export const lessons: ContentLesson[] = drafts.map((draft) => ({
  id: draft.id,
  courseId: course.id,
  title: L(draft.title),
  skill: draft.skill,
  level: 1,
  minutes: draft.minutes,
  position: draft.position,
  version: 1,
  text: draft.text,
  audioLocale: "vi-VN",
  explanation: L(draft.explanation),
  vocabulary: draft.vocabulary,
  questions: draft.questions.map((question, index) => ({
    ...question,
    id: `${draft.id}-q${index + 1}`,
  })),
  unit: {
    band: "A0",
    objectives: draft.objectives.map(L),
    readingTranslation: L(draft.translation),
    teachingPoints: draft.teachingPoints,
    pronunciation: draft.pronunciation,
    tasks: [
      writingTask(
        `${draft.id}-writing`,
        draft.writing.tier,
        draft.writing.model,
        "vi",
      ),
      speakingTask(
        draft.id,
        draft.speaking.prompt,
        draft.speaking.model,
        draft.speaking.rubric,
      ),
    ],
    review: draft.review.map(L),
    sources: [SOURCE],
  },
  provenance: {
    kind: "original",
    revision: "vi-zero-start-1",
    reviewedLocales: ["vi", "en", "zh"],
  },
}));
