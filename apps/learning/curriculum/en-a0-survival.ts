import type { Course } from "../../../packages/contracts/index.js";
import { phoneticSpans } from "../../../packages/contracts/learning-unit.js";
import type { ContentLesson, ContentQuestion } from "../content-types.js";
import { phoneticSourceRevision } from "../phonetics.js";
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
  examples: examples.map(([text, vi, zh]) => ({
    text,
    translation: { vi, en: text, zh },
  })),
});

const pron = (
  text: string,
  ipaTokens: string[],
  guide: Tri,
): Unit["pronunciation"][number] => {
  const spans = phoneticSpans(text, "ipa");
  if (spans.length !== ipaTokens.length) {
    throw new Error(
      `IPA token mismatch for "${text}": expected ${spans.length}, got ${ipaTokens.length}`,
    );
  }
  const sourceRevision = phoneticSourceRevision(text);
  return {
    text,
    guide: L(guide),
    annotations: spans.map((span, index) => ({
      startOffset: span.startOffset,
      endOffset: span.endOffset,
      notation: "ipa" as const,
      value: ipaTokens[index]!,
      sourceRevision,
    })),
  };
};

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
  minLength: 3,
  maxLength: 40,
  lengthUnit: "words",
  rubric: rubric.map(L),
});

interface ZeroStartDraft {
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
  id: "en-a0-survival",
  language: "en",
  level: "A0",
  lessonCount: 10,
  script: "Latin",
  title: L([
    "Tiếng Anh A0: Sinh tồn từ con số 0",
    "English A0: Zero-Start Survival",
    "英语 A0：零基础生存入门",
  ]),
  description: L([
    "10 bài siêu ngắn giúp người mới hoàn toàn đọc chữ cái, chào hỏi, gọi món, hỏi đường, mua sắm và xử lý tình huống khẩn cấp.",
    "Ten focused micro-lessons for complete beginners covering sounds, greetings, numbers, food, directions, prices and emergencies.",
    "十节短平快零基础课程，覆盖字母发音、问候、数字、点餐、问路、购物与紧急求助。",
  ]),
};

const SOURCE = {
  title: "CEFR Pre-A1 Descriptors — Zero-Start Survival Foundation",
  url: "https://www.coe.int/en/web/common-european-framework-reference-languages",
};

const drafts: ZeroStartDraft[] = [
  {
    id: "en-a0-01",
    position: 1,
    minutes: 5,
    skill: "listening",
    title: [
      "Bảng chữ cái & 5 nguyên âm gốc",
      "Alphabet & Core Vowel Sounds",
      "字母表与五大基础元音",
    ],
    text: "A E I O U. Look at each letter and hear its clear vowel sound: cat, bed, sit, hot, cup.",
    translation: [
      "A E I O U. Hãy nhìn từng chữ cái và nghe âm nguyên âm rõ ràng: cat (mèo), bed (giường), sit (ngồi), hot (nóng), cup (cốc).",
      "A E I O U. Look at each letter and hear its clear vowel sound: cat, bed, sit, hot, cup.",
      "A E I O U。看每个字母并听清它的核心元音：cat（猫）、bed（床）、sit（坐）、hot（热）、cup（杯子）。",
    ],
    explanation: [
      "Trong tiếng Anh, mỗi chữ cái vừa có tên gọi (A /eɪ/) vừa có âm ngắn trong từ đơn giản (cat /kæt/).",
      "English vowel letters each carry a letter name (A /eɪ/) and a short sound inside simple words (cat /kæt/).",
      "英语元音字母既有字母名（如 A /eɪ/），也有单词里的短元音发音（如 cat /kæt/）。",
    ],
    objectives: [
      [
        "Nhận diện tên 5 chữ cái nguyên âm A, E, I, O, U.",
        "Recognize the five vowel letters A, E, I, O, U.",
        "认识五个元音字母 A、E、I、O、U。",
      ],
      [
        "Phân biệt 5 âm nguyên âm ngắn qua từ một âm tiết.",
        "Distinguish five short vowel sounds in one-syllable words.",
        "通过单音节词区分五个短元音。",
      ],
    ],
    teachingPoints: [
      point(
        [
          "Tên chữ cái và âm trong từ",
          "Letter names vs word sounds",
          "字母名与词中发音",
        ],
        [
          "Đánh vần tên dùng tên chữ cái; đọc từ ngắn thường dùng âm ngắn.",
          "Use letter names when spelling out loud, and short vowel sounds inside simple CVC words.",
          "拼写姓名时读字母名；读简单三字母词时常用短元音。",
        ],
        [
          ["A sounds short in cat.", "A đọc là /æ/ trong cat.", "A 在 cat 中读 /æ/。"],
          ["E sounds short in bed.", "E đọc là /ɛ/ trong bed.", "E 在 bed 中读 /ɛ/。"],
        ],
      ),
      point(
        [
          "Mở khẩu hình đều và rõ",
          "Keep mouth shape clear",
          "保持口型清楚",
        ],
        [
          "Không nuốt âm cuối /t/, /d/, /p/ ở cuối từ ngắn.",
          "Release the final consonant /t/, /d/, or /p/ gently instead of dropping it.",
          "词尾的 /t/、/d/、/p/ 要轻清发出，不要吞音。",
        ],
        [
          ["sit and hot", "sit và hot", "sit 和 hot"],
          ["cup on a bed", "cốc trên giường", "床上的杯子"],
        ],
      ),
    ],
    vocabulary: vocab([
      ["cat", "con mèo", "a small pet cat", "猫"],
      ["bed", "cái giường", "a bed to sleep on", "床"],
      ["sit", "ngồi", "to sit down", "坐"],
      ["hot", "nóng", "high temperature", "热"],
      ["cup", "cái cốc", "a drinking cup", "杯子"],
      ["letter", "chữ cái", "an alphabet symbol", "字母"],
    ]),
    pronunciation: [
      pron(
        "cat bed sit",
        ["/kæt/", "/bɛd/", "/sɪt/"],
        [
          "Hạ cằm nhẹ cho /æ/ (cat), thả lỏng miệng cho /ɛ/ (bed) và đọc gọn /ɪ/ (sit).",
          "Lower the jaw slightly for /æ/ (cat), relax for /ɛ/ (bed), and keep /ɪ/ short (sit).",
          "读 /æ/ 时微降下巴，/ɛ/ 嘴型放松，/ɪ/ 短促干净。",
        ],
      ),
      pron(
        "hot cup",
        ["/hɑt/", "/kʌp/"],
        [
          "Mở rộng cho /ɑ/ (hot) và khép vừa cho /ʌ/ (cup), giữ rõ âm cuối p/t.",
          "Open for /ɑ/ in hot and keep /ʌ/ relaxed in cup while releasing t and p cleanly.",
          "hot 发开口 /ɑ/，cup 放松读 /ʌ/，收尾清楚发出 t 和 p。",
        ],
      ),
    ],
    writing: { tier: "glyph", model: "a" },
    speaking: {
      prompt: [
        "Đọc to 5 từ mẫu: cat, bed, sit, hot, cup với âm cuối rõ.",
        "Say the five sample words clearly: cat, bed, sit, hot, cup.",
        "清晰朗读五个例词：cat、bed、sit、hot、cup。",
      ],
      model: "cat bed sit hot cup",
      rubric: [
        ["Phân biệt đúng 5 nguyên âm.", "Distinguish all 5 vowel sounds.", "区分五个短元音。"],
        ["Nghe được âm cuối /t/, /d/, /p/.", "Release final consonants clearly.", "读出词尾辅音。"],
      ],
    },
    review: [
      ["Nhìn 5 chữ cái A E I O U và tự đọc lại một từ cho mỗi chữ.", "Name one word for each vowel letter A, E, I, O, U.", "为 A E I O U 各说出一个例词。"],
      ["Đọc chậm cặp cat - cut để nghe khác biệt.", "Contrast cat and cut aloud.", "对比朗读 cat 和 cut。"],
    ],
    questions: [
      choice(
        "Which word has the short /æ/ sound like in A?",
        ["bed", "cat", "sit", "cup"],
        1,
        "cat carries the short /æ/ vowel.",
      ),
      choice(
        "What vowel sound is in the word 'bed'?",
        ["/iː/", "/uː/", "/ɛ/", "/oʊ/"],
        2,
        "bed is pronounced /bɛd/ with short /ɛ/.",
      ),
      typing(
        "Type the word meaning 'cái cốc / 杯子' from this lesson:",
        "cup",
        "c-u-p spells cup.",
      ),
    ],
  },
  {
    id: "en-a0-02",
    position: 2,
    minutes: 6,
    skill: "reading",
    title: [
      "Đại từ nhân xưng & động từ to be",
      "Pronouns & Verb to be",
      "人称代词与 be 动词",
    ],
    text: "I am Mai. You are my friend. He is Tom. She is Lan. We are fine.",
    translation: [
      "Tôi là Mai. Bạn là bạn của tôi. Anh ấy là Tom. Cô ấy là Lan. Chúng tôi ổn.",
      "I am Mai. You are my friend. He is Tom. She is Lan. We are fine.",
      "我是 Mai。你是我的朋友。他是 Tom。她是 Lan。我们很好。",
    ],
    explanation: [
      "Ba dạng hiện tại của be là am (với I), is (với he/she/it), và are (với you/we/they).",
      "Present-tense be uses am with I, is with he/she/it, and are with you/we/they.",
      "现在时 be 动词有三种形式：I 用 am，he/she/it 用 is，you/we/they 用 are。",
    ],
    objectives: [
      [
        "Ghép đúng 7 đại từ nhân xưng với am, is hoặc are.",
        "Pair pronouns accurately with am, is, or are.",
        "正确搭配人称代词与 am、is、are。",
      ],
      [
        "Nói tên mình và giới thiệu một người bạn bằng câu đơn.",
        "State your name and introduce one friend in simple sentences.",
        "用简单句介绍自己和一位朋友。",
      ],
    ],
    teachingPoints: [
      point(
        ["I am / He is / You are", "Matching subject and be", "主语与 be 动词匹配"],
        [
          "Không bỏ động từ be trước danh từ hoặc tính từ trong tiếng Anh.",
          "Always keep be between the subject and a noun or adjective in English.",
          "英语中主语和名词/形容词之间不能省略 be 动词。",
        ],
        [
          ["I am fine.", "Tôi ổn.", "我很好。"],
          ["She is my friend.", "Cô ấy là bạn tôi.", "她是我的朋友。"],
        ],
      ),
      point(
        ["Phủ định đơn giản với not", "Simple negatives with not", "用 not 构成否定"],
        [
          "Đặt not ngay sau am, is hoặc are.",
          "Place not directly after am, is, or are.",
          "直接在 am、is 或 are 后面加 not。",
        ],
        [
          ["He is not tired.", "Anh ấy không mệt.", "他不累。"],
          ["We are not late.", "Chúng tôi không trễ.", "我们没迟到。"],
        ],
      ),
    ],
    vocabulary: vocab([
      ["I", "tôi", "first-person singular pronoun", "我"],
      ["you", "bạn", "second-person pronoun", "你"],
      ["he", "anh ấy", "third-person male pronoun", "他"],
      ["she", "cô ấy", "third-person female pronoun", "她"],
      ["we", "chúng tôi", "first-person plural pronoun", "我们"],
      ["friend", "người bạn", "someone you know well", "朋友"],
      ["fine", "ổn / khỏe", "doing well", "好 / 没事"],
    ]),
    pronunciation: [
      pron(
        "I am fine",
        ["/aɪ/", "/æm/", "/faɪn/"],
        [
          "Nhấn mạnh chữ fine, nói am nhẹ và liền mạch sau I.",
          "Keep I am smooth and give main stress to fine.",
          "I am 自然连读，重音落在 fine 上。",
        ],
      ),
      pron(
        "She is my friend",
        ["/ʃi/", "/ɪz/", "/maɪ/", "/frɛnd/"],
        [
          "Âm /ʃ/ trong she tròn môi; phát âm rõ cụm /nd/ ở cuối friend.",
          "Round slightly for /ʃ/ in she and keep /nd/ clear at the end of friend.",
          "she 开头卷舌圆唇，friend 结尾读出清晰的 /nd/。",
        ],
      ),
    ],
    writing: { tier: "word", model: "I am" },
    speaking: {
      prompt: [
        "Nói tên bạn và một người bạn bằng 2 câu dùng am và is.",
        "Say your name and a friend's name using am and is.",
        "用两句话分别使用 am 和 is 介绍自己和朋友。",
      ],
      model: "I am Mai. She is Lan.",
      rubric: [
        ["Dùng đúng am sau I.", "Use am with I.", "I 后正确使用 am。"],
        ["Dùng đúng is sau he/she.", "Use is with he/she.", "he/she 后正确使用 is。"],
      ],
    },
    review: [
      ["Tự thay đổi chủ ngữ trong câu 'We are fine' sang I, he, they.", "Switch the subject of 'We are fine' across I, he, and they.", "把 We are fine 改写成 I、he、they 开头。"],
    ],
    questions: [
      choice(
        "Complete the sentence: She ___ my friend.",
        ["am", "are", "is", "be"],
        2,
        "She takes 'is'.",
      ),
      choice(
        "Which sentence is correct?",
        ["I is fine.", "You is my friend.", "He am Tom.", "We are fine."],
        3,
        "We takes 'are'.",
      ),
      typing(
        "Type the missing word: I ___ Mai.",
        "am",
        "I pairs with am.",
      ),
    ],
  },
  {
    id: "en-a0-03",
    position: 3,
    minutes: 6,
    skill: "listening",
    title: [
      "Số đếm 0–20 & giờ cơ bản",
      "Numbers 0–20 & Basic Time",
      "数字 0–20 与基本时间",
    ],
    text: "Room three. Platform nine. Bus twelve. The train leaves at eight fifteen.",
    translation: [
      "Phòng số ba. Sân ga số chín. Xe buýt số mười hai. Tàu khởi hành lúc tám giờ mười lăm.",
      "Room three. Platform nine. Bus twelve. The train leaves at eight fifteen.",
      "3号房间。9号站台。12路公交车。火车八点十五分开。",
    ],
    explanation: [
      "Đọc số phòng, số xe và giờ bằng cách ghép các số 0–20 theo cặp trực tiếp.",
      "Read room numbers, bus routes, and simple clock times using numbers from zero to twenty.",
      "房间号、公交线和整点零几分可以直接用 0 到 20 的数字表达。",
    ],
    objectives: [
      [
        "Nghe và đọc đúng số từ zero đến twenty.",
        "Read and recognize numbers zero through twenty.",
        "听懂并说出 0 到 20 的数字。",
      ],
      [
        "Nói số phòng, cổng lên tàu và giờ đơn giản.",
        "State a room number, bus number, or basic clock time.",
        "说出房间号、车次和简单时间。",
      ],
    ],
    teachingPoints: [
      point(
        ["Nhóm số 11–19", "Teens 11–19", "11 到 19 的规律"],
        [
          "Eleven (11) và twelve (12) có dạng riêng; từ 13 đến 19 kết thúc bằng -teen và nhấn vào âm cuối.",
          "Eleven and twelve are irregular; 13 to 19 end in -teen with strong stress on -teen.",
          "11 (eleven) 和 12 (twelve) 为特殊词形；13 到 19 以 -teen 结尾且重读末尾。",
        ],
        [
          ["Bus twelve arrives now.", "Xe buýt 12 đang tới.", "12路公交车现在到了。"],
          ["eight fifteen", "tám giờ mười lăm", "八点十五分"],
        ],
      ),
      point(
        ["Nói giờ gọn", "Simple clock time", "简单时间表达"],
        [
          "Nói giờ trước, phút sau: eight fifteen (8:15), ten o'clock (10:00).",
          "Say hour followed by minutes: eight fifteen (8:15), or o'clock on the hour.",
          "先说小时再说分钟：eight fifteen（8:15），整点用 o'clock。",
        ],
        [
          ["It is nine o'clock.", "Bây giờ là chín giờ.", "现在九点整。"],
        ],
      ),
    ],
    vocabulary: vocab([
      ["zero", "số không", "number 0", "零"],
      ["three", "số ba", "number 3", "三"],
      ["nine", "số chín", "number 9", "九"],
      ["twelve", "mười hai", "number 12", "十二"],
      ["fifteen", "mười lăm", "number 15", "十五"],
      ["twenty", "hai mươi", "number 20", "二十"],
      ["time", "thời gian / giờ", "clock time", "时间"],
    ]),
    pronunciation: [
      pron(
        "Room three at nine",
        ["/rum/", "/θri/", "/æt/", "/naɪn/"],
        [
          "Đặt đầu lưỡi chạm nhẹ giữa hai hàm răng cho âm /θ/ trong three.",
          "Place the tongue tip gently between teeth for /θ/ in three.",
          "three 开头的 /θ/ 需舌尖轻触上下齿间。",
        ],
      ),
      pron(
        "eight fifteen",
        ["/eɪt/", "/fɪfˈtin/"],
        [
          "Nhấn rõ vào âm tiết thứ hai -teen trong fifteen (/fɪfˈtin/).",
          "Put stronger stress on the second syllable of fifteen (/fɪfˈtin/).",
          "fifteen 重音放在第二个音节 -teen 上。",
        ],
      ),
    ],
    writing: { tier: "word", model: "twelve" },
    speaking: {
      prompt: [
        "Đọc to số phòng, số xe buýt và giờ khởi hành.",
        "Read out a room number, bus number, and departure time.",
        "大声说出房间号、公交号和发车时间。",
      ],
      model: "Room nine, Bus twelve, eight fifteen.",
      rubric: [
        ["Phát âm đúng số 12 và 15.", "Pronounce twelve and fifteen accurately.", "准确读出 12 和 15。"],
      ],
    },
    review: [
      ["Đếm ngược từ 10 về 0 rồi đọc nhanh 12, 15, 20.", "Count down from ten to zero, then say twelve, fifteen, twenty.", "从 10 倒数到 0，再读出 12、15、20。"],
    ],
    questions: [
      choice(
        "What number comes right after eleven?",
        ["ten", "twelve", "thirteen", "twenty"],
        1,
        "Twelve follows eleven (11 -> 12).",
      ),
      choice(
        "How do you say 8:15 simply?",
        ["fifteen eight", "eight fifteen", "eight fifty", "eight zero five"],
        1,
        "Say the hour first, then minutes: eight fifteen.",
      ),
      typing(
        "Type the English word for number 20:",
        "twenty",
        "20 is spelled t-w-e-n-t-y.",
      ),
    ],
  },
  {
    id: "en-a0-04",
    position: 4,
    minutes: 6,
    skill: "speaking",
    title: [
      "Chào hỏi, giới thiệu tên & lịch sự",
      "Greetings, Names & Courtesy",
      "问候、姓名与礼貌用语",
    ],
    text: "Hello, I am Minh. Nice to meet you. Excuse me, please. Thank you very much. Sorry!",
    translation: [
      "Xin chào, tôi là Minh. Rất vui được gặp bạn. Xin lỗi (làm phiền), làm ơn. Cảm ơn bạn rất nhiều. Xin lỗi!",
      "Hello, I am Minh. Nice to meet you. Excuse me, please. Thank you very much. Sorry!",
      "你好，我是 Minh。很高兴认识你。打扰一下，请。非常感谢。抱歉！",
    ],
    explanation: [
      "Dùng Excuse me khi muốn hỏi hoặc đi qua; dùng Sorry khi lỡ làm phiền hoặc xin lỗi.",
      "Use Excuse me to get attention politely, and Sorry when apologizing.",
      "需要打扰别人或借过时用 Excuse me；做错事或道歉时用 Sorry。",
    ],
    objectives: [
      [
        "Chào hỏi và đáp lại 'Nice to meet you'.",
        "Greet someone and reply to 'Nice to meet you'.",
        "问候他人并回应 Nice to meet you。",
      ],
      [
        "Phân biệt lúc dùng Excuse me, Please, Thank you và Sorry.",
        "Choose correctly between Excuse me, Please, Thank you, and Sorry.",
        "正确区分并使用 Excuse me、Please、Thank you 和 Sorry。",
      ],
    ],
    teachingPoints: [
      point(
        ["Excuse me vs Sorry", "Asking vs apologizing", "借光/提问与道歉"],
        [
          "Mở đầu câu hỏi người lạ bằng Excuse me; xin lỗi sau khi va chạm dùng Sorry.",
          "Start a request to a stranger with Excuse me; apologize after a mistake with Sorry.",
          "向陌生人开口提问用 Excuse me；犯错后道歉用 Sorry。",
        ],
        [
          ["Excuse me, is this seat free?", "Xin lỗi, ghế này còn trống không?", "请问这个座位有人吗？"],
          ["Sorry, I am late.", "Xin lỗi, tôi đến muộn.", "抱歉，我迟到了。"],
        ],
      ),
      point(
        ["Please và Thank you", "Polite requests and thanks", "礼貌请求与致谢"],
        [
          "Thêm please ở cuối câu yêu cầu sẽ lịch sự hơn nhiều.",
          "Adding please at the end makes any short request polite.",
          "在请求句末尾加上 please 会更有礼貌。",
        ],
        [
          ["Water, please.", "Làm ơn cho nước.", "请给我水。"],
          ["Thank you!", "Cảm ơn!", "谢谢！"],
        ],
      ),
    ],
    vocabulary: vocab([
      ["hello", "xin chào", "friendly greeting", "你好"],
      ["please", "làm ơn", "polite request word", "请"],
      ["thank you", "cảm ơn", "expression of gratitude", "谢谢"],
      ["sorry", "xin lỗi", "apology expression", "对不起"],
      ["excuse me", "xin phép / làm phiền", "polite attention getter", "打扰一下"],
      ["name", "tên", "what you are called", "名字"],
    ]),
    pronunciation: [
      pron(
        "Nice to meet you",
        ["/naɪs/", "/tu/", "/mit/", "/ju/"],
        [
          "Nối âm nhẹ giữa meet và you, giữ nguyên âm /iː/ rõ trong meet.",
          "Link meet you smoothly while keeping /iː/ clear in meet.",
          "meet 和 you 自然过渡，meet 的长元音饱满。",
        ],
      ),
      pron(
        "Thank you please",
        ["/θæŋk/", "/ju/", "/pliz/"],
        [
          "Âm đầu thank là /θ/ (lưỡi giữa hai răng), không đọc thành /t/.",
          "Use dental /θ/ for thank rather than /t/, and release /z/ in please.",
          "thank 开头发咬舌音 /θ/，please 结尾轻浊音 /z/。",
        ],
      ),
    ],
    writing: { tier: "sentence", model: "Nice to meet you." },
    speaking: {
      prompt: [
        "Đóng vai chào bạn mới, nói tên và cảm ơn.",
        "Greet a new person, say your name, and say thank you.",
        "模拟向新朋友打招呼、自报姓名并致谢。",
      ],
      model: "Hello, I am An. Nice to meet you. Thank you.",
      rubric: [
        ["Dùng đủ lời chào và cảm ơn.", "Include a greeting and thank you.", "包含问候和致谢。"],
      ],
    },
    review: [
      ["Thực hành tình huống lỡ va phải ai đó rồi muốn hỏi đường.", "Practice apologizing first and then asking politely.", "练习先说抱歉，再用礼貌用语开口。"],
    ],
    questions: [
      choice(
        "What do you say before asking a stranger a question?",
        ["Sorry, bye", "Excuse me", "Good night", "Thank you"],
        1,
        "Use 'Excuse me' to get someone's attention politely.",
      ),
      choice(
        "Someone gives you a map. What should you say?",
        ["Thank you", "Excuse me", "No name", "Nice"],
        0,
        "'Thank you' expresses thanks.",
      ),
      typing(
        "Type the polite word that completes: Coffee, ___.",
        "please",
        "Add please at the end of a polite order.",
      ),
    ],
  },
  {
    id: "en-a0-05",
    position: 5,
    minutes: 7,
    skill: "speaking",
    title: [
      "Gọi món ăn & đồ uống đơn giản",
      "Ordering Food & Drinks",
      "简单点餐与点饮品",
    ],
    text: "I would like rice, noodles, and a bottle of water, please. No ice and no sugar, thank you.",
    translation: [
      "Cho tôi cơm, mì và một chai nước nhé. Không đá và không đường, cảm ơn.",
      "I would like rice, noodles, and a bottle of water, please. No ice and no sugar, thank you.",
      "我想要米饭、面条和一瓶水，谢谢。不要冰块也不要糖。",
    ],
    explanation: [
      "Mẫu lịch sự nhất để gọi món là 'I would like ... please'. Dùng 'No ...' để bỏ đá hoặc đường.",
      "Use 'I would like ... please' for polite ordering, and 'No ice' or 'No sugar' for exclusions.",
      "点餐最礼貌且万用的句型是 I would like ... please；去掉某样东西可以说 No ice / No sugar。",
    ],
    objectives: [
      [
        "Gọi được cơm, mì, bánh mì, cà phê và nước lọc.",
        "Order staple foods and drinks politely.",
        "礼貌点米饭、面条、咖啡和矿泉水。",
      ],
      [
        "Yêu cầu bỏ đá, đường hoặc đồ cay ngắn gọn.",
        "Ask to omit ice, sugar, or spice concisely.",
        "简明提出不要冰、糖或辣的要求。",
      ],
    ],
    teachingPoints: [
      point(
        ["I would like + món", "Ordering politely", "礼貌点单"],
        [
          "'I want' có thể hơi gắt; 'I would like' vừa tự nhiên vừa lịch sự ở mọi quán ăn.",
          "'I would like' is softer and more polite than 'I want' at cafes and restaurants.",
          "在餐厅点单时，I would like 比 I want 更礼貌自然。",
        ],
        [
          ["I would like a hot coffee, please.", "Làm ơn cho tôi một ly cà phê nóng.", "请给我一杯热咖啡。"],
          ["Water with no ice, please.", "Nước không đá, làm ơn.", "请给我常温水（不要冰）。"],
        ],
      ),
      point(
        ["Không dùng thành phần nào: No + danh từ", "Omitting items", "表达不要某物"],
        [
          "Ghép 'No' trước danh từ như ice, sugar, milk.",
          "Put 'No' directly before an uncountable ingredient like ice, sugar, or milk.",
          "直接在冰、糖、奶等名词前加 No。",
        ],
        [
          ["No sugar, please.", "Không đường nhé.", "不要糖，谢谢。"],
        ],
      ),
    ],
    vocabulary: vocab([
      ["water", "nước lọc", "drinking water", "水"],
      ["rice", "cơm", "cooked rice", "米饭"],
      ["noodles", "mì / phở", "noodle dish", "面条"],
      ["coffee", "cà phê", "brewed coffee", "咖啡"],
      ["ice", "đá lạnh", "frozen water cubes", "冰块"],
      ["sugar", "đường", "sweetener", "糖"],
    ]),
    pronunciation: [
      pron(
        "Water with no ice",
        ["/ˈwɔtɚ/", "/wɪθ/", "/noʊ/", "/aɪs/"],
        [
          "Nhấn rõ vào water và ice để người phục vụ nghe chính xác yêu cầu.",
          "Stress water and ice so the server catches the key order words.",
          "重读 water 和 ice，让店员听清重点。",
        ],
      ),
      pron(
        "Hot coffee please",
        ["/hɑt/", "/ˈkɔfi/", "/pliz/"],
        [
          "Nhấn âm tiết đầu của coffee (/ˈkɔfi/).",
          "Stress the first syllable of coffee (/ˈkɔfi/).",
          "coffee 的重音在第一音节上。",
        ],
      ),
    ],
    writing: { tier: "sentence", model: "Water, please." },
    speaking: {
      prompt: [
        "Gọi một món ăn và một đồ uống không đường.",
        "Order one food item and one drink with no sugar.",
        "点一份主食和一杯无糖饮品。",
      ],
      model: "I would like noodles and coffee, no sugar please.",
      rubric: [
        ["Dùng được I would like hoặc please.", "Use I would like or please.", "使用 I would like 或 please。"],
        ["Nêu rõ yêu cầu no sugar hoặc no ice.", "State no sugar or no ice clearly.", "清楚表达不要糖或冰。"],
      ],
    },
    review: [
      ["Tập gọi 3 món ăn quen thuộc của bạn bằng mẫu I would like...", "Order three favorite dishes aloud using I would like.", "用 I would like 练习点三道你常吃的菜。"],
    ],
    questions: [
      choice(
        "Which phrase is the most polite way to order?",
        ["Give me water", "I would like water, please", "Want water now", "Water mine"],
        1,
        "'I would like ... please' is polite and clear.",
      ),
      choice(
        "You want tea without sugar. What do you say?",
        ["Yes sugar", "More sugar", "No sugar, please", "One sugar"],
        2,
        "Say 'No sugar, please.'",
      ),
      typing(
        "Complete the polite request: I would ___ rice, please.",
        "like",
        "Use 'would like' for ordering.",
      ),
    ],
  },
  {
    id: "en-a0-06",
    position: 6,
    minutes: 7,
    skill: "reading",
    title: [
      "Hỏi đường & phương tiện đi lại",
      "Asking Directions & Transport",
      "问路与公共交通",
    ],
    text: "Excuse me, where is the bus station? Go straight, then turn left. It is near the bank.",
    translation: [
      "Xin lỗi, trạm xe buýt ở đâu ạ? Đi thẳng rồi rẽ trái. Nó ở gần ngân hàng.",
      "Excuse me, where is the bus station? Go straight, then turn left. It is near the bank.",
      "打扰一下，公交车站在哪里？直走，然后左转。它在银行附近。",
    ],
    explanation: [
      "Dùng 'Where is the ...?' để hỏi đường, và nắm 3 hướng cơ bản: go straight, turn left, turn right.",
      "Ask 'Where is the ...?' and follow the three core directions: go straight, turn left, turn right.",
      "用 Where is the ...? 问路，并掌握直走、左转、右转三个核心指令。",
    ],
    objectives: [
      [
        "Hỏi được vị trí trạm xe buýt, nhà vệ sinh hoặc nhà ga.",
        "Ask where a bus station, restroom, or train station is.",
        "询问公交站、洗手间或火车站在哪里。",
      ],
      [
        "Hiểu chỉ dẫn đi thẳng, rẽ trái, rẽ phải và ở gần nơi nào.",
        "Understand straight, left, right, and near landmarks.",
        "听懂直走、左转、右转以及附近地标。",
      ],
    ],
    teachingPoints: [
      point(
        ["Where is the + địa điểm?", "Asking location", "询问地点"],
        [
          "Luôn có từ 'the' trước địa điểm cụ thể như station, exit, toilet.",
          "Place 'the' before specific public places: the station, the exit, the bank.",
          "具体公共场所前加上 the：the station、the exit、the bank。",
        ],
        [
          ["Where is the train station?", "Ga tàu ở đâu?", "火车站在哪里？"],
          ["Where is the exit?", "Lối ra ở đâu?", "出口在哪里？"],
        ],
      ),
      point(
        ["Chỉ hướng hành động", "Direction commands", "方向指令"],
        [
          "Dùng động từ nguyên mẫu không cần chủ ngữ: Go straight / Turn left / Turn right.",
          "Direction instructions start directly with the verb: Go straight, Turn left, Turn right.",
          "指路通常直接以动词原形开头：Go straight / Turn left / Turn right。",
        ],
        [
          ["Go straight two minutes.", "Đi thẳng hai phút.", "直走两分钟。"],
          ["Turn right at the corner.", "Rẽ phải ở góc đường.", "在拐角右转。"],
        ],
      ),
    ],
    vocabulary: vocab([
      ["where", "ở đâu", "question word for place", "哪里"],
      ["bus", "xe buýt", "public road bus", "公交车"],
      ["station", "trạm / nhà ga", "transport stop or hub", "站 / 车站"],
      ["straight", "thẳng", "continuing forward", "直走"],
      ["left", "bên trái", "left direction", "左"],
      ["right", "bên phải", "right direction", "右"],
      ["near", "gần", "close to", "附近"],
    ]),
    pronunciation: [
      pron(
        "Where is the station",
        ["/wɛr/", "/ɪz/", "/ðə/", "/ˈsteɪʃən/"],
        [
          "Nhấn rõ into Where và âm tiết đầu sta- của station.",
          "Stress Where and the first syllable of station.",
          "重读 Where 和 station 的第一音节。",
        ],
      ),
      pron(
        "Go straight turn left",
        ["/ɡoʊ/", "/streɪt/", "/tɝn/", "/lɛft/"],
        [
          "Đọc liền cụm str trong straight (/streɪt/) và giữ âm /t/ cuối left.",
          "Blend str smoothly in straight and keep the final /t/ in left.",
          "注意 straight 的连缀 str 与 left 结尾的 t 音。",
        ],
      ),
    ],
    writing: { tier: "sentence", model: "Where is the bus?" },
    speaking: {
      prompt: [
        "Hỏi đường đến nhà ga và nhắc lại hướng đi thẳng rồi rẽ trái.",
        "Ask where the station is, then repeat 'go straight, turn left'.",
        "问去车站的路，并复述直走然后左转。",
      ],
      model: "Excuse me, where is the station? Go straight, turn left.",
      rubric: [
        ["Dùng đúng Where is the...", "Use 'Where is the...'.", "正确使用 Where is the..."],
        ["Nêu đủ hai hướng đi.", "State both directions clearly.", "清楚说出两个方向动作。"],
      ],
    },
    review: [
      ["Nhìn tay trái và tay phải của bạn rồi nói nhanh 'turn left', 'turn right'.", "Gesture left and right while saying turn left and turn right.", "边指左右方向边说出 turn left 和 turn right。"],
    ],
    questions: [
      choice(
        "How do you ask where the toilet is?",
        ["Who is the toilet?", "Where is the toilet?", "When is the toilet?", "Why is the toilet?"],
        1,
        "'Where' asks about location.",
      ),
      choice(
        "If someone says 'Turn right', what do you do?",
        ["Go back", "Stop here", "Turn to the right side", "Walk left"],
        2,
        "'Turn right' means go toward your right.",
      ),
      typing(
        "Type the opposite of 'left':",
        "right",
        "r-i-g-h-t is the opposite of left.",
      ),
    ],
  },
  {
    id: "en-a0-07",
    position: 7,
    minutes: 7,
    skill: "speaking",
    title: [
      "Mua sắm & hỏi giá tiền",
      "Shopping & Asking Prices",
      "购物与询问价格",
    ],
    text: "How much is this shirt? It is twenty dollars. Can I pay by card? Yes, here is your receipt.",
    translation: [
      "Cái áo này bao nhiêu tiền? Hai mươi đô. Tôi trả bằng thẻ được không? Được, đây là hóa đơn của bạn.",
      "How much is this shirt? It is twenty dollars. Can I pay by card? Yes, here is your receipt.",
      "这件衬衫多少钱？二十美元。可以刷卡吗？可以，这是您的收据。",
    ],
    explanation: [
      "Dùng 'How much is this?' cho một món đồ và 'Can I pay by card / cash?' ở quầy thanh toán.",
      "Ask 'How much is this?' for one item, and 'Can I pay by card?' or 'cash' when paying.",
      "询问单件商品价格用 How much is this?，结账用 Can I pay by card / cash?。",
    ],
    objectives: [
      [
        "Hỏi giá một món đồ bằng How much is this?",
        "Ask the price of a single item with How much is this?",
        "用 How much is this? 询问单件物品价格。",
      ],
      [
        "Hỏi cách trả bằng tiền mặt, thẻ và xin hóa đơn.",
        "Ask about paying by cash or card and ask for a receipt.",
        "询问能否现金/刷卡付款并索取收据。",
      ],
    ],
    teachingPoints: [
      point(
        ["Hỏi giá: How much is this?", "Asking the price", "询问价格"],
        [
          "Một món đang cầm trên tay dùng this; nhiều món dùng these are: How much are these?",
          "Use 'is this' for one nearby item and 'are these' for two or more items.",
          "手边单件用 is this，多件用 are these。",
        ],
        [
          ["How much is this bag?", "Cái túi này bao nhiêu tiền?", "这个包多少钱？"],
          ["It is fifteen dollars.", "Mười lăm đô la.", "十五美元。"],
        ],
      ),
      point(
        ["Thanh toán bằng thẻ hoặc tiền mặt", "Paying by card or in cash", "刷卡与现金"],
        [
          "Nói 'pay by card' hoặc 'pay in cash'. Chữ 'p' trong receipt bị câm (/rɪˈsit/).",
          "Say 'pay by card' or 'pay in cash'. Note that the p in receipt is silent (/rɪˈsit/).",
          "说 pay by card 或 pay in cash；注意 receipt 中的 p 不发音。",
        ],
        [
          ["Can I pay by card?", "Tôi trả thẻ được không?", "可以刷卡吗？"],
        ],
      ),
    ],
    vocabulary: vocab([
      ["how much", "bao nhiêu tiền", "price question phrase", "多少钱"],
      ["shirt", "áo sơ mi / áo", "upper-body clothing", "衬衫"],
      ["pay", "thanh toán", "to give money for goods", "付款"],
      ["card", "thẻ ngân hàng", "bank or credit card", "银行卡"],
      ["cash", "tiền mặt", "paper bills and coins", "现金"],
      ["receipt", "hóa đơn", "proof of payment", "收据"],
    ]),
    pronunciation: [
      pron(
        "How much is this",
        ["/haʊ/", "/mʌtʃ/", "/ɪz/", "/ðɪs/"],
        [
          "Nối âm /tʃ/ ở cuối much qua is, giữ âm /ð/ ở this nhẹ và ngắn.",
          "Connect much smoothly to is and keep the vowel in this short.",
          "much 和 is 自然连读，this 的元音短促。",
        ],
      ),
      pron(
        "Pay by card please",
        ["/peɪ/", "/baɪ/", "/kɑrd/", "/pliz/"],
        [
          "Âm p của pay bật hơi nhẹ; nói card mở rộng cổ họng cho /ɑr/.",
          "Give a clear puff of air on p in pay and hold /ɑr/ cleanly in card.",
          "pay 的 p 轻度送气，card 里的 /ɑr/ 清晰饱满。",
        ],
      ),
    ],
    writing: { tier: "sentence", model: "How much is this?" },
    speaking: {
      prompt: [
        "Hỏi giá một chiếc túi và xin trả bằng thẻ.",
        "Ask the price of a bag and ask to pay by card.",
        "询问一个包的价格并请求刷卡付款。",
      ],
      model: "How much is this bag? Can I pay by card?",
      rubric: [
        ["Hỏi đúng mẫu How much is...", "Use 'How much is...'.", "正确说出 How much is..."],
        ["Dùng đúng từ card hoặc cash.", "Use card or cash clearly.", "准确使用 card 或 cash。"],
      ],
    },
    review: [
      ["Nhắc lại từ 'receipt' 3 lần, nhớ không đọc chữ p.", "Repeat 'receipt' three times without pronouncing the silent p.", "朗读 receipt 三遍，记住字母 p 不发音。"],
    ],
    questions: [
      choice(
        "What do you ask when you want to know the price of one hat?",
        ["How many is this hat?", "How much is this hat?", "Where much is this hat?", "What time is this hat?"],
        1,
        "Use 'How much is...' for price.",
      ),
      choice(
        "You have bank notes only, no bank card. How do you pay?",
        ["By cash please", "By receipt", "By station", "By shirt"],
        0,
        "Paper money is cash.",
      ),
      typing(
        "Complete the payment question: Can I pay by ___?",
        "card",
        "Ask 'Can I pay by card?' at checkout.",
      ),
    ],
  },
  {
    id: "en-a0-08",
    position: 8,
    minutes: 8,
    skill: "listening",
    title: [
      "Sức khỏe & tình huống khẩn cấp",
      "Health & Emergencies",
      "健康与紧急求助",
    ],
    text: "Help! Call an ambulance! I feel sick and I have a headache. Where is the pharmacy?",
    translation: [
      "Cứu với! Gọi xe cấp cứu! Tôi thấy mệt (buồn nôn) và bị đau đầu. Hiệu thuốc ở đâu?",
      "Help! Call an ambulance! I feel sick and I have a headache. Where is the pharmacy?",
      "救命！叫救护车！我觉得不舒服而且头痛。药店在哪里？",
    ],
    explanation: [
      "Trong tình huống khẩn cấp, câu ngắn một động từ là hiệu quả nhất: Help!, Call the police!, Call an ambulance!",
      "In an emergency, short direct commands work best: Help!, Call the police!, Call an ambulance!",
      "紧急情况下越简短越有效：Help!、Call the police!、Call an ambulance!。",
    ],
    objectives: [
      [
        "Hô cầu cứu và nhờ gọi xe cấp cứu hoặc cảnh sát.",
        "Call for help and ask someone to summon medical aid or police.",
        "发出求救并请求呼叫救护车或警察。",
      ],
      [
        "Nói triệu chứng cơ bản và hỏi đường đến hiệu thuốc, bác sĩ.",
        "Describe simple symptoms and find a pharmacy or doctor.",
        "描述基本不适并找到药店或医生。",
      ],
    ],
    teachingPoints: [
      point(
        ["Câu kêu gọi khẩn cấp", "Emergency commands", "紧急求助句"],
        [
          "Nói to, ngắt từng từ khóa chính để người nghe phản ứng ngay.",
          "Speak loudly and clearly with the key noun: doctor, police, ambulance.",
          "大声清晰地说出关键词：doctor、police、ambulance。",
        ],
        [
          ["Call a doctor, please!", "Làm ơn gọi bác sĩ!", "请叫医生！"],
          ["I need medicine.", "Tôi cần thuốc.", "我需要药。"],
        ],
      ),
      point(
        ["Nói triệu chứng với 'I have a ...'", "Describing pain", "说明不适"],
        [
          "Ghép 'I have a' + headache (đau đầu) hoặc fever (sốt).",
          "Use 'I have a headache' or 'I have a fever' for common symptoms.",
          "用 I have a headache 或 I have a fever 说明常见症状。",
        ],
        [
          ["I have a fever.", "Tôi bị sốt.", "我发烧了。"],
        ],
      ),
    ],
    vocabulary: vocab([
      ["help", "giúp đỡ / cứu", "urgent call for aid", "帮助 / 救命"],
      ["doctor", "bác sĩ", "medical professional", "医生"],
      ["hospital", "bệnh viện", "medical center", "医院"],
      ["pharmacy", "hiệu thuốc", "place to buy medicine", "药店"],
      ["headache", "đau đầu", "pain in the head", "头痛"],
      ["medicine", "thuốc", "medical treatment", "药"],
    ]),
    pronunciation: [
      pron(
        "Help call a doctor",
        ["/hɛlp/", "/kɔl/", "/ə/", "/ˈdɑktɚ/"],
        [
          "Bật nhẹ chữ p ở cuối help và nhấn âm đầu của doctor.",
          "Release the final p of help and stress the first syllable of doctor.",
          "清楚读出 help 尾音 p，重读 doctor 第一音节。",
        ],
      ),
      pron(
        "I need medicine",
        ["/aɪ/", "/nid/", "/ˈmɛdəsən/"],
        [
          "Medicine có ba âm tiết nhấn âm đầu: MED-i-cine.",
          "Medicine has three syllables with main stress on MED.",
          "medicine 读作三音节，重音在首音节 MED 上。",
        ],
      ),
    ],
    writing: { tier: "sentence", model: "Call a doctor!" },
    speaking: {
      prompt: [
        "Nói bạn bị đau đầu và hỏi hiệu thuốc ở đâu.",
        "Say you have a headache and ask where the pharmacy is.",
        "说出你头痛并询问药店在哪里。",
      ],
      model: "I have a headache. Where is the pharmacy?",
      rubric: [
        ["Nói rõ tên triệu chứng.", "State the symptom clearly.", "清楚说出症状。"],
        ["Hỏi đúng vị trí hiệu thuốc.", "Ask clearly for the pharmacy.", "清楚询问药店位置。"],
      ],
    },
    review: [
      ["Đọc nhanh 3 từ sống còn: doctor, hospital, pharmacy.", "Say the three medical keywords clearly: doctor, hospital, pharmacy.", "熟练读出三个核心医疗词：doctor、hospital、pharmacy。"],
    ],
    questions: [
      choice(
        "Where do you go to buy medicine?",
        ["station", "pharmacy", "cafe", "school"],
        1,
        "A pharmacy sells medicine.",
      ),
      choice(
        "What does 'I have a headache' mean?",
        ["I lost my bag", "My head hurts", "I am hungry", "I want coffee"],
        1,
        "head + ache means pain in the head.",
      ),
      typing(
        "Type the emergency word for 'bác sĩ / 医生':",
        "doctor",
        "d-o-c-t-o-r spells doctor.",
      ),
    ],
  },
  {
    id: "en-a0-09",
    position: 9,
    minutes: 8,
    skill: "typing",
    title: [
      "Thói quen hằng ngày & động từ cơ bản",
      "Daily Schedule & Core Verbs",
      "每日作息与常用动词",
    ],
    text: "Every day I wake up at seven. I eat breakfast, work until five, study English, and sleep at ten.",
    translation: [
      "Mỗi ngày tôi thức dậy lúc bảy giờ. Tôi ăn sáng, làm việc đến năm giờ, học tiếng Anh và ngủ lúc mười giờ.",
      "Every day I wake up at seven. I eat breakfast, work until five, study English, and sleep at ten.",
      "每天我七点起床。我吃早饭，工作到五点，学英语，十点睡觉。",
    ],
    explanation: [
      "Dùng thì hiện tại đơn cho thói quen hằng ngày với I/you/we/they: chủ ngữ + động từ nguyên mẫu.",
      "For daily habits with I, you, we, or they, use the base verb after the subject.",
      "描述日常习惯时，I/you/we/they 后面直接使用动词原形。",
    ],
    objectives: [
      [
        "Nói 4 hoạt động trong ngày theo trình tự sáng–tối.",
        "Describe four daily actions in order from morning to night.",
        "按从早到晚的顺序说出四项日常活动。",
      ],
      [
        "Ghép mốc giờ đơn giản với 'at + giờ'.",
        "Pair daily actions with 'at + clock time'.",
        "用 at + 时间 搭配日常活动。",
      ],
    ],
    teachingPoints: [
      point(
        ["Động từ thói quen với at + giờ", "Routines with at + time", "作息动词与 at + 时间"],
        [
          "Giới từ đứng trước giờ cụ thể luôn là at: at seven, at ten.",
          "Always use the preposition at before an exact clock time.",
          "在具体几点前固定使用介词 at：at seven、at ten。",
        ],
        [
          ["I wake up at seven.", "Tôi dậy lúc 7 giờ.", "我七点起床。"],
          ["I sleep at ten.", "Tôi ngủ lúc 10 giờ.", "我十点睡觉。"],
        ],
      ),
      point(
        ["Sắp xếp theo thứ tự thời gian", "Ordering your day", "按时间排序"],
        [
          "Nối 2–3 việc bằng and hoặc then để câu tự nhiên hơn.",
          "Link two or three routine actions with and or then.",
          "用 and 或 then 连接两三个日常动作会更自然。",
        ],
        [
          ["I eat and go to work.", "Tôi ăn rồi đi làm.", "我吃饭然后去上班。"],
        ],
      ),
    ],
    vocabulary: vocab([
      ["wake up", "thức dậy", "stop sleeping", "起床 / 醒来"],
      ["eat", "ăn", "have food", "吃"],
      ["work", "làm việc", "do a job", "工作"],
      ["study", "học", "learn a subject", "学习"],
      ["sleep", "ngủ", "rest in bed", "睡觉"],
      ["every day", "mỗi ngày", "daily", "每天"],
    ]),
    pronunciation: [
      pron(
        "Wake up at seven",
        ["/weɪk/", "/ʌp/", "/æt/", "/ˈsɛvən/"],
        [
          "Nối âm k của wake sang up thành /weɪkʌp/ nghe tự nhiên hơn.",
          "Link the k of wake smoothly into up.",
          "将 wake 的尾音 k 连读到 up 上更自然。",
        ],
      ),
      pron(
        "Study every day",
        ["/ˈstʌdi/", "/ˈɛvri/", "/deɪ/"],
        [
          "Every thường đọc gọn thành hai âm tiết /ˈɛvri/ trong giao tiếp tự nhiên.",
          "Say every smoothly in two syllables (/ˈɛvri/) in natural speech.",
          "自然语流中 every 常读作两音节 /ˈɛvri/。",
        ],
      ),
    ],
    writing: { tier: "sentence", model: "I wake up at seven." },
    speaking: {
      prompt: [
        "Kể 3 việc bạn làm hằng ngày kèm giờ.",
        "State three things you do every day with clock times.",
        "说出你每天按时间做的三件事。",
      ],
      model: "I wake up at seven. I work at nine. I sleep at ten.",
      rubric: [
        ["Dùng đúng giới từ at trước giờ.", "Use at before clock times.", "时间前正确用 at。"],
      ],
    },
    review: [
      ["Tự nói thời gian biểu thật của chính bạn hôm nay.", "Speak your own real schedule for today.", "用英语说出你自己今天的真实作息。"],
    ],
    questions: [
      choice(
        "Choose the correct preposition: I sleep ___ ten.",
        ["on", "in", "at", "by"],
        2,
        "Use 'at' for exact clock times.",
      ),
      choice(
        "Which action happens first in the morning?",
        ["sleep", "wake up", "buy dinner", "close the door"],
        1,
        "You wake up at the start of the morning.",
      ),
      typing(
        "Type the verb for 'học / 学习' from this lesson:",
        "study",
        "s-t-u-d-y spells study.",
      ),
    ],
  },
  {
    id: "en-a0-10",
    position: 10,
    minutes: 8,
    skill: "speaking",
    title: [
      "Hội thoại sinh tồn tổng hợp",
      "Mini Survival Conversation",
      "综合生存迷你对话",
    ],
    text: "Hello! My name is Hoa. Excuse me, where is the cafe? Turn right. In the cafe: Water, no ice, please. How much is it? Three dollars. Thank you!",
    translation: [
      "Xin chào! Tôi tên là Hoa. Xin lỗi, quán cà phê ở đâu ạ? Rẽ phải nhé. Ở quán: Cho nước không đá ạ. Bao nhiêu tiền? Ba đô. Cảm ơn bạn!",
      "Hello! My name is Hoa. Excuse me, where is the cafe? Turn right. In the cafe: Water, no ice, please. How much is it? Three dollars. Thank you!",
      "你好！我叫 Hoa。请问咖啡馆在哪里？向右转。在店里：请给我常温水（不要冰）。多少钱？三美元。谢谢！",
    ],
    explanation: [
      "Kết hợp 4 bước sinh tồn liên hoàn: chào -> hỏi đường -> gọi đồ -> hỏi giá & cảm ơn.",
      "Combine all four survival moves in one exchange: greet -> ask direction -> order -> ask price and thank.",
      "把四大生存步骤连起来：问候 -> 问路 -> 点单 -> 问价并致谢。",
    ],
    objectives: [
      [
        "Thực hiện trôi chảy đoạn hội thoại 4 lượt ngoài đời.",
        "Complete a 4-turn real-world survival exchange smoothly.",
        "流畅完成四轮真实生存对话。",
      ],
      [
        "Tự tin mở đầu bước sang trình độ A1.",
        "Transition smoothly into full A1 lessons.",
        "自信过渡到完整 A1 课程。",
      ],
    ],
    teachingPoints: [
      point(
        ["Ghép 4 bước giao tiếp", "Putting all moves together", "四步衔接对话"],
        [
          "Mỗi lượt chỉ cần 1 câu ngắn 3–6 từ là đủ rõ nghĩa và dễ nghe.",
          "Keep every turn short (three to six words) so both sides understand fast.",
          "每轮只需 3 到 6 个词的短句，清晰又容易听懂。",
        ],
        [
          ["Excuse me, where is the cafe?", "Xin lỗi, quán cà phê ở đâu ạ?", "打扰一下，咖啡馆在哪里？"],
          ["How much is it?", "Hết bao nhiêu tiền?", "多少钱？"],
        ],
      ),
      point(
        ["Chủ động cảm ơn và tạm biệt", "Polite closing", "礼貌收尾"],
        [
          "Kết thúc cuộc nói chuyện bằng Thank you và Goodbye.",
          "Close any conversation smoothly with Thank you and Goodbye.",
          "对话结束时用 Thank you 和 Goodbye 收尾。",
        ],
        [
          ["Thank you. Goodbye!", "Cảm ơn. Tạm biệt!", "谢谢，再见！"],
        ],
      ),
    ],
    vocabulary: vocab([
      ["cafe", "quán cà phê", "a coffee shop", "咖啡馆"],
      ["turn right", "rẽ phải", "move toward the right", "向右转"],
      ["no ice", "không đá", "without ice", "不要冰"],
      ["dollars", "đô la", "currency unit", "美元"],
      ["goodbye", "tạm biệt", "parting phrase", "再见"],
    ]),
    pronunciation: [
      pron(
        "How much is it",
        ["/haʊ/", "/mʌtʃ/", "/ɪz/", "/ɪt/"],
        [
          "Đọc liền 'is it' như một nhịp ngắn nhẹ trước khi dừng.",
          "Blend 'is it' lightly as one quick unit.",
          "将 is it 轻快地连读成一个小节奏。",
        ],
      ),
      pron(
        "Thank you goodbye",
        ["/θæŋk/", "/ju/", "/ɡʊdˈbaɪ/"],
        [
          "Nhấn rõ vào thank và -bye trong goodbye.",
          "Keep clear stress on thank and the second syllable of goodbye.",
          "重读 thank 和 goodbye 的第二音节 -bye。",
        ],
      ),
    ],
    writing: { tier: "sentence", model: "Thank you, goodbye!" },
    speaking: {
      prompt: [
        "Đọc trọn vẹn 4 lượt: chào, hỏi quán, gọi nước và hỏi giá.",
        "Perform all 4 survival turns: greet, ask direction, order water, ask price.",
        "完整说出四轮对话：问候、问路、点水、问价。",
      ],
      model: "Hello! Where is the cafe? Water please. How much is it? Thank you!",
      rubric: [
        ["Đủ 4 ý sinh tồn không thiếu bước.", "Cover all 4 survival turns.", "覆盖全部四个生存步骤。"],
        ["Có dùng lời lịch sự please/thank you.", "Use polite markers please and thank you.", "使用礼貌用语 please 和 thank you。"],
      ],
    },
    review: [
      ["Chúc mừng bạn hoàn thành A0 Survival! Hãy thử bài đầu tiên của tiếng Anh A1 bất cứ lúc nào.", "You completed A0 Survival! Step into English A1 whenever ready.", "恭喜完成 A0 生存入门！随时可以进入英语 A1 课程。"],
    ],
    questions: [
      choice(
        "Which order completes the cafe conversation naturally?",
        ["Goodbye -> Hello -> Price", "Hello -> Order -> Price -> Thank you", "Price -> Help -> Wake up", "Ice -> Straight -> Goodbye"],
        1,
        "Greet first, place your order, ask the price, then thank the server.",
      ),
      choice(
        "How do you ask the total cost politely?",
        ["What price you?", "How much is it?", "Where money?", "When dollar?"],
        1,
        "'How much is it?' is the standard price question.",
      ),
      typing(
        "Type the farewell phrase meaning 'tạm biệt / 再见':",
        "goodbye",
        "g-o-o-d-b-y-e spells goodbye.",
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
  audioLocale: "en-US",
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
        "en",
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
    revision: "wave2-zero-start-1",
    reviewedLocales: ["vi", "en", "zh"],
  },
}));
