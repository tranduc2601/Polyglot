import type { Course } from "../../../packages/contracts/index.js";
import { phoneticSpans } from "../../../packages/contracts/learning-unit.js";
import type { ContentLesson, ContentQuestion } from "../content-types.js";
import { phoneticSourceRevision } from "../phonetics.js";
import { writingTask } from "./writing-progression.js";

type Tri = [string, string, string];
type Unit = NonNullable<ContentLesson["unit"]>;

const L = ([vi, en, zh]: Tri) => ({ vi, en, zh });

const vocab = (
  rows: [term: string, pinyin: string, vi: string, en: string, zh: string][],
): ContentLesson["vocabulary"] =>
  rows.map(([term, pinyin, vi, en, zh]) => ({
    term,
    pinyin,
    meaning: L([vi, en, zh]),
  }));

const point = (
  title: Tri,
  explanation: Tri,
  examples: [text: string, pinyin: string, vi: string, en: string, zh: string][],
): Unit["teachingPoints"][number] => ({
  title: L(title),
  explanation: L(explanation),
  examples: examples.map(([text, pinyin, vi, en, zh]) => ({
    text,
    pinyin,
    translation: L([vi, en, zh]),
  })),
});

const pron = (
  text: string,
  syllables: string[],
  guide: Tri,
): Unit["pronunciation"][number] => {
  const spans = phoneticSpans(text, "pinyin");
  if (spans.length !== syllables.length) {
    throw new Error(
      `Pinyin syllable mismatch for "${text}": expected ${spans.length}, got ${syllables.length}`,
    );
  }
  const sourceRevision = phoneticSourceRevision(text);
  return {
    text,
    pinyin: syllables.join(" "),
    guide: L(guide),
    annotations: spans.map((span, index) => ({
      startOffset: span.startOffset,
      endOffset: span.endOffset,
      notation: "pinyin" as const,
      value: syllables[index]!,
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
  minLength: 2,
  maxLength: 60,
  lengthUnit: "characters",
  rubric: rubric.map(L),
});

interface ZhZeroDraft {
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
  id: "zh-hsk0-survival",
  language: "zh",
  level: "HSK 0",
  lessonCount: 10,
  script: "Simplified",
  title: L([
    "Tiếng Trung HSK 0: Sinh tồn từ con số 0",
    "Chinese HSK 0: Zero-Start Survival",
    "中文 HSK 0：零基础生存入门",
  ]),
  description: L([
    "10 bài nhập môn hoàn toàn từ 4 thanh điệu, Pinyin, số đếm, chào hỏi, 30 bộ thủ cốt lõi đến hội thoại gọi món hỏi giá.",
    "Ten beginner micro-lessons covering Mandarin tones, Pinyin, survival greetings, numbers, 30 foundational radicals, ordering and prices.",
    "十节零基础生存微课，覆盖声调、拼音、数字、问候、三十个核心偏旁部首及点餐问价对话。",
  ]),
};

const SOURCE = {
  title: "GF0025-2021 Simplified Chinese Reference — Zero-Start Survival Track",
  url: "https://www.moe.gov.cn/jyb_xwfb/gzdt_gzdt/s5987/202103/t20210329_523304.html",
};

const drafts: ZhZeroDraft[] = [
  {
    id: "zh-hsk0-01",
    position: 1,
    minutes: 5,
    skill: "listening",
    title: [
      "4 thanh điệu & thanh nhẹ trong tiếng Trung",
      "The Four Tones & Neutral Tone",
      "汉语四声与轻声",
    ],
    text: "妈，麻，马，骂。声调不同，意思完全不同。妈妈，你好！",
    translation: [
      "Mẹ (mā), cây gai (má), ngựa (mǎ), mắng (mà). Khác thanh điệu là khác hoàn toàn nghĩa. Mẹ ơi, xin chào!",
      "mā (mom), má (hemp), mǎ (horse), mà (scold). Changing the tone changes the whole meaning. Mom, hello!",
      "妈、麻、马、骂。声调不同，意思完全不同。妈妈，你好！",
    ],
    explanation: [
      "Tiếng phổ thông dùng 4 thanh điệu chính (thanh 1 cao ngang, thanh 2 đi lên, thanh 3 trầm rồi lên, thanh 4 dứt khoát đi xuống) cộng thanh nhẹ.",
      "Mandarin has four main tones (high level, rising, dipping, falling) plus a light neutral tone.",
      "普通话有四个基本声调（阴平、阳平、上声、去声）以及轻声。",
    ],
    objectives: [
      [
        "Nghe phân biệt đường cao độ của thanh 1, 2, 3, 4.",
        "Hear the pitch contours of tones 1, 2, 3, and 4.",
        "听辨第一、二、三、四声的调值变化。",
      ],
      [
        "Đọc thanh nhẹ ngắn và thả lỏng ở từ lặp lại như 妈妈.",
        "Pronounce the neutral tone lightly in reduplicated words like 妈妈.",
        "在“妈妈”等叠词中自然轻读第二音节。",
      ],
    ],
    teachingPoints: [
      point(
        ["Đường cao độ 4 thanh", "Pitch contours of 4 tones", "四声调值"],
        [
          "Giữ thanh 1 cao phẳng; thanh 2 lên dứt như hỏi; thanh 3 hạ thấp cổ họng; thanh 4 rơi nhanh từ cao xuống thấp.",
          "Hold tone 1 high and steady; rise on tone 2; dip low on tone 3; drop sharply on tone 4.",
          "一声高平，二声上扬，三声低沉微扬，四声干脆下降。",
        ],
        [
          ["妈、麻、马、骂", "mā / má / mǎ / mà", "mẹ / cây gai / ngựa / mắng", "mom / hemp / horse / scold", "一声到四声声调决定词义。"],
        ],
      ),
      point(
        ["Thanh nhẹ tự nhiên", "Light neutral tone", "轻声读法"],
        [
          "Âm tiết mang thanh nhẹ không dấu, đọc ngắn khoảng nửa nhịp và không nhấn.",
          "A neutral-tone syllable has no tone mark and is short and unstressed.",
          "轻声音节不标调号，读得又轻又短。",
        ],
        [
          ["妈妈", "māma", "mẹ (âm sau nhẹ)", "mom (second syllable light)", "第二个 ma 读轻声。"],
        ],
      ),
    ],
    vocabulary: vocab([
      ["妈", "mā", "mẹ (đơn âm)", "mom (tone 1)", "妈妈的“妈”"],
      ["麻", "má", "cây gai / tê", "hemp / numb (tone 2)", "第二声例子"],
      ["马", "mǎ", "con ngựa", "horse (tone 3)", "马匹"],
      ["骂", "mà", "mắng", "to scold (tone 4)", "责骂"],
      ["妈妈", "māma", "mẹ", "mother", "母亲"],
    ]),
    pronunciation: [
      pron(
        "妈麻马骂",
        ["mā", "má", "mǎ", "mà"],
        [
          "Đọc liền 4 thanh trên cùng vần ma, chú ý độ cao rõ ràng giữa thanh 1 và thanh 3.",
          "Read all four tones on syllable ma, separating high tone 1 from low tone 3.",
          "连读四个声调，突出一声高平与三声低沉的区别。",
        ],
      ),
      pron(
        "妈妈",
        ["mā", "ma"],
        [
          "Âm đầu cao phẳng, âm sau thả nhẹ tự nhiên không kéo dài.",
          "Keep the first syllable high and drop the second lightly.",
          "前字高平，后字轻短。",
        ],
      ),
    ],
    writing: { tier: "word", model: "妈妈" },
    speaking: {
      prompt: [
        "Đọc rõ bộ 4 âm mā, má, mǎ, mà rồi nói từ 妈妈.",
        "Read mā, má, mǎ, mà clearly, then say 妈妈.",
        "依次读出妈、麻、马、骂，再读“妈妈”。",
      ],
      model: "妈，麻，马，骂，妈妈。",
      rubric: [
        ["Thanh 1 cao đều và thanh 4 rơi dứt.", "Tone 1 steady high; tone 4 crisp drop.", "一声平高，四声干脆。"],
        ["Âm sau của 妈妈 đọc nhẹ.", "Neutral tone in 妈妈 stays light.", "“妈妈”第二字读轻声。"],
      ],
    },
    review: [
      ["Dùng tay vẽ hình 4 thanh trong không khí khi đọc mā, má, mǎ, mà.", "Trace tone contours in the air while reading mā, má, mǎ, mà.", "边用手势比划声调边朗读四个声调。"],
    ],
    questions: [
      choice(
        "Which tone goes straight high and level (like mā)?",
        ["1st tone", "2nd tone", "3rd tone", "4th tone"],
        0,
        "First tone (mā) stays high and flat.",
      ),
      choice(
        "In 妈妈 (māma), how is the second 'ma' pronounced?",
        ["4th tone falling", "Light neutral tone", "Long 3rd tone", "Rising 2nd tone"],
        1,
        "The second syllable carries the light neutral tone.",
      ),
      typing(
        "Type the Chinese word for 'mom' (2 identical characters):",
        "妈妈",
        "妈妈 spells māma (mom).",
      ),
    ],
  },
  {
    id: "zh-hsk0-02",
    position: 2,
    minutes: 6,
    skill: "listening",
    title: [
      "Thanh mẫu b p m f d t n l",
      "Core Initials b p m f d t n l",
      "基础声母 b p m f d t n l",
    ],
    text: "爸爸喝水，妈妈吃饭。大米，地图，你好，快乐！分清送气和不送气。",
    translation: [
      "Bố uống nước, mẹ ăn cơm. Gạo trắng, bản đồ, xin chào, vui vẻ! Phân biệt bật hơi và không bật hơi.",
      "Dad drinks water and Mom eats rice. Rice, map, hello, happy! Contrast aspirated and unaspirated stops.",
      "爸爸喝水，妈妈吃饭。大米，地图，你好，快乐！分清送气和不送气。",
    ],
    explanation: [
      "Khác với tiếng Anh/Việt ở chỗ b/p và d/t trong tiếng Trung đều không rung dây thanh; khác nhau chính là p và t bật luồng hơi mạnh.",
      "Chinese b/p and d/t differ mainly in aspiration: p and t release a strong puff of air while b and d do not.",
      "汉语 b/p 和 d/t 的主要区别在送气：p、t 强烈送气，b、d 不送气。",
    ],
    objectives: [
      [
        "Phân biệt cặp b–p và d–t bằng luồng hơi trước miệng.",
        "Contrast b–p and d–t using airflow control.",
        "用气流控制区分 b–p 与 d–t。",
      ],
      [
        "Đọc chính xác âm mũi m, n và âm biên l.",
        "Articulate m, n, and l clearly in common words.",
        "准确发出鼻音 m、n 与边音 l。",
      ],
    ],
    teachingPoints: [
      point(
        ["Cặp bật hơi p / t vs không bật hơi b / d", "Aspirated vs unaspirated stops", "送气与不送气"],
        [
          "Đặt tờ giấy mỏng trước miệng: đọc p và t giấy rung mạnh; đọc b và d giấy đứng yên.",
          "Hold tissue paper near your lips: p and t blow it sharply; b and d barely move it.",
          "纸巾测试法：读 p/t 时气流吹动纸巾，读 b/d 时纸巾几乎不动。",
        ],
        [
          ["爸爸、朋友", "bàba / péngyou", "bố / bạn bè", "dad / friend", "b 不送气，p 送气。"],
          ["大、他", "dà / tā", "to lớn / anh ấy", "big / he", "d 不送气，t 送气。"],
        ],
      ),
      point(
        ["Âm đầu n và l rõ ràng", "Clean n vs l", "分清 n 与 l"],
        [
          "Âm n đi qua mũi, âm l thoát hai bên lưỡi; đọc đúng để không nhầm 你好 (nǐhǎo) với lǐ.",
          "Send n through the nose and l along the sides of the tongue cleanly.",
          "n 气流走鼻腔，l 气流从舌两侧流出，避免混读。",
        ],
        [
          ["你好", "nǐ hǎo", "xin chào", "hello", "注意声母 n 的鼻音。"],
        ],
      ),
    ],
    vocabulary: vocab([
      ["爸爸", "bàba", "bố / ba", "father / dad", "父亲"],
      ["朋友", "péngyou", "bạn bè", "friend", "友人"],
      ["米", "mǐ", "gạo", "rice", "大米"],
      ["地图", "dìtú", "bản đồ", "map", "地图"],
      ["你好", "nǐ hǎo", "xin chào", "hello", "问候语"],
      ["来", "lái", "đến", "to come", "过来"],
    ]),
    pronunciation: [
      pron(
        "爸爸地图",
        ["bà", "ba", "dì", "tú"],
        [
          "Bật hơi rõ chữ t trong tú (/tʰ/), giữ b trong bàba nhẹ hơi.",
          "Release strong air on t in tú while keeping b gentle in bàba.",
          "tú 的声母 t 送气清楚，bàba 的 b 不送气。",
        ],
      ),
      pron(
        "你好朋友",
        ["nǐ", "hǎo", "péng", "you"],
        [
          "Khi hai thanh 3 đi liền (nǐ + hǎo), chữ đầu đổi thành gần thanh 2: ní hǎo.",
          "Two tone-3 syllables in a row shift the first to rising tone 2: ní hǎo.",
          "两个三声相连（nǐ hǎo），前字实际读作二声 ní hǎo。",
        ],
      ),
    ],
    writing: { tier: "word", model: "你好" },
    speaking: {
      prompt: [
        "Đọc lần lượt: bàba, dìtú, nǐ hǎo, péngyou.",
        "Speak clearly: bàba, dìtú, nǐ hǎo, péngyou.",
        "清楚朗读：爸爸、地图、你好、朋友。",
      ],
      model: "爸爸，地图，你好，朋友。",
      rubric: [
        ["Phân biệt b/d nhẹ hơi và t/p bật hơi.", "Contrast gentle b/d with aspirated p/t.", "区分不送气 b/d 与送气 p/t。"],
      ],
    },
    review: [
      ["Thử đọc nǐ hǎo (biến điệu thành ní hǎo) năm lần liên tiếp.", "Say nǐ hǎo using tone sandhi (ní hǎo) five times smoothly.", "用连读变调朗读“你好”五遍。"],
    ],
    questions: [
      choice(
        "Which initial releases strong aspiration (puff of air)?",
        ["b in bàba", "p in péngyou", "m in mǐ", "l in lái"],
        1,
        "p in péngyou is strongly aspirated.",
      ),
      choice(
        "When nǐ (3rd) + hǎo (3rd) are spoken together, nǐ shifts toward:",
        ["1st tone", "2nd tone (rising)", "4th tone", "neutral tone"],
        1,
        "Third-tone sandhi raises the first syllable to tone 2: ní hǎo.",
      ),
      typing(
        "Type 'hello' in Simplified Chinese characters:",
        "你好",
        "你好 means hello.",
      ),
    ],
  },
  {
    id: "zh-hsk0-03",
    position: 3,
    minutes: 6,
    skill: "listening",
    title: [
      "Vận mẫu gốc a o e i u ü & j q x",
      "Core Finals & ü Rules with j q x",
      "单韵母与 j q x 拼写 ü 规则",
    ],
    text: "我学习汉语，去学校，看绿色的树。女同学会写汉字。",
    translation: [
      "Tôi học tiếng Hán, đi đến trường, nhìn cây xanh. Bạn nữ biết viết chữ Hán.",
      "I study Chinese, go to school, and look at green trees. The female classmate can write Chinese characters.",
      "我学习汉语，去学校，看绿色的树。女同学会写汉字。",
    ],
    explanation: [
      "Sau j, q, x và y, âm ü luôn viết bỏ hai dấu chấm (ju, qu, xu, yu) nhưng đọc vẫn là tròn môi ü; sau n và l giữ nguyên hai chấm (nǚ, lǜ).",
      "After j, q, x, and y, ü omits its two dots in spelling while keeping the rounded vowel; after n and l the dots remain (nǚ, lǜ).",
      "j、q、x、y 后 ü 省去两点但读音不变；n、l 后保留两点（nǚ、lǜ）。",
    ],
    objectives: [
      [
        "Đọc chuẩn 6 vận mẫu đơn a, o, e, i, u, ü.",
        "Articulate the six simple finals a, o, e, i, u, ü.",
        "准确读出六个单韵母 a、o、e、i、u、ü。",
      ],
      [
        "Nhận biết khi nào giữ hoặc bỏ dấu hai chấm trên ü.",
        "Recognize when ü keeps or drops its umlaut dots in Pinyin.",
        "掌握 Pinyin 中 ü 两点省略与保留的规则。",
      ],
    ],
    teachingPoints: [
      point(
        ["Tròn môi đọc ü /y/", "Rounding lips for ü", "撮口呼 ü"],
        [
          "Khẩu hình giữ vị trí lưỡi chữ i nhưng chu tròn môi như thổi sáo để phát âm ü.",
          "Keep your tongue forward as in i, then round your lips tightly to sound ü.",
          "舌位像发 i，同时撮圆双唇发出 ü。",
        ],
        [
          ["女、绿", "nǚ / lǜ", "nữ / màu xanh lá", "female / green", "n/l 后保留 ü 的两点。"],
          ["去、学", "qù / xué", "đi / học", "go / study", "q/x 后省去两点仍读 ü。"],
        ],
      ),
      point(
        ["Nguyên âm e /ɤ/ không phải ê tiếng Việt", "Pronouncing Pinyin e", "单元音 e 的口型"],
        [
          "Kéo nhẹ khóe miệng sang hai bên giống cười mỉm và phát âm ở gốc lưỡi cho e trong 我/和.",
          "Relax the lips slightly wide and pull the tongue back for Pinyin e (as in hé).",
          "读 e 时嘴角微展、舌后缩，不要读成扁平前音。",
        ],
        [
          ["我", "wǒ", "tôi", "I / me", "o 读圆唇过渡音 uo。"],
        ],
      ),
    ],
    vocabulary: vocab([
      ["我", "wǒ", "tôi", "I / me", "第一人称"],
      ["学", "xué", "học", "to study", "学习"],
      ["去", "qù", "đi", "to go", "前往"],
      ["女", "nǚ", "nữ / phụ nữ", "female", "女性"],
      ["绿", "lǜ", "màu xanh lá", "green", "绿色"],
      ["汉", "hàn", "Hán", "Han / Chinese", "汉语"],
    ]),
    pronunciation: [
      pron(
        "女去学绿",
        ["nǚ", "qù", "xué", "lǜ"],
        [
          "Giữ môi chu tròn trong cả 4 chữ dù qù và xué viết là u.",
          "Keep lips rounded on all four syllables even though qù and xué drop the dots.",
          "这四个字全带 ü 音，注意保持圆唇。",
        ],
      ),
      pron(
        "我学习",
        ["wǒ", "xué", "xí"],
        [
          "x đọc nhẹ mặt lưỡi áp gần ngạc cứng, không cong lưỡi như sh.",
          "Touch the tongue blade lightly behind lower teeth for x rather than curling back.",
          "声母 x 为舌面音，不要卷舌。",
        ],
      ),
    ],
    writing: { tier: "glyph", model: "女" },
    speaking: {
      prompt: [
        "Đọc cặp giữ/bỏ chấm ü: nǚ, lǜ, qù, xué.",
        "Read the ü contrast set: nǚ, lǜ, qù, xué.",
        "读出含 ü 音的四字：女、绿、去、学。",
      ],
      model: "女，绿，去，学。",
      rubric: [
        ["Cả bốn từ giữ khẩu hình tròn môi.", "Keep rounded ü lips on all four words.", "四字均保持撮口圆唇。"],
      ],
    },
    review: [
      ["Viết nháp Pinyin của 女 (nǚ) và 去 (qù) để nhớ quy tắc dấu chấm.", "Write the Pinyin of 女 and 去 side-by-side to lock in the dot rule.", "默写女 (nǚ) 和去 (qù) 的拼音对比两点规则。"],
    ],
    questions: [
      choice(
        "In Pinyin 'qù' (去), what vowel sound does 'u' actually represent?",
        ["u as in lù", "ü (rounded front vowel)", "o as in wǒ", "a as in mā"],
        1,
        "After j, q, x, and y, u always spells ü.",
      ),
      choice(
        "Which Pinyin syllable must KEEP the two dots above ü?",
        ["ju", "qu", "lǜ", "xu"],
        2,
        "After n and l, the dots stay visible to distinguish lǜ from lù.",
      ),
      typing(
        "Type the Chinese character for 'go' (qù):",
        "去",
        "去 (qù) means to go.",
      ),
    ],
  },
  {
    id: "zh-hsk0-04",
    position: 4,
    minutes: 6,
    skill: "speaking",
    title: [
      "Chào hỏi & 6 cụm lịch sự sinh tồn",
      "Greetings & Polite Survival Phrases",
      "问候与礼貌高频语",
    ],
    text: "你好！请问，洗手间在哪儿？谢谢！不客气。对不起！没关系。再见！",
    translation: [
      "Xin chào! Xin hỏi nhà vệ sinh ở đâu ạ? Cảm ơn! Không có gì. Xin lỗi! Không sao đâu. Tạm biệt!",
      "Hello! Excuse me, where is the restroom? Thank you! You're welcome. Sorry! It's okay. Goodbye!",
      "你好！请问，洗手间在哪儿？谢谢！不客气。对不起！没关系。再见！",
    ],
    explanation: [
      "6 cụm giao tiếp cốt lõi cho mọi tình huống: 你好, 请问, 谢谢 / 不客气, 对不起 / 没关系, 再见.",
      "Master six universal pairs: 你好, 请问 (may I ask), 谢谢 / 不客气, 对不起 / 没关系, and 再见.",
      "掌握最常用的礼貌搭配：你好、请问、谢谢/不客气、对不起/没关系、再见。",
    ],
    objectives: [
      [
        "Mở lời lịch sự bằng 请问 trước khi hỏi người lạ.",
        "Open questions politely with 请问 before asking a stranger.",
        "向陌生人提问前先说“请问”。",
      ],
      [
        "Đáp lại lời cảm ơn (不客气) và lời xin lỗi (没关系).",
        "Respond naturally to thanks (不客气) and apologies (没关系).",
        "用“不客气”和“没关系”得体回应。",
      ],
    ],
    teachingPoints: [
      point(
        ["Hỏi lịch sự bằng 请问", "Asking politely with 请问", "礼貌发问：请问"],
        [
          "Ghép 请 (xin/mời) + 问 (hỏi) trước bất kỳ câu hỏi nào.",
          "Put 请问 ('may I ask') before any question to sound polite.",
          "在任何问题前加上“请问”，语气立刻更有礼貌。",
        ],
        [
          ["请问，厕所在哪儿？", "Qǐngwèn, cèsuǒ zài nǎr?", "Xin hỏi nhà vệ sinh ở đâu?", "Excuse me, where is the restroom?", "礼貌询问地点。"],
        ],
      ),
      point(
        ["Cặp đáp lại cố định", "Natural response pairs", "固定礼貌回应"],
        [
          "Người khác nói 谢谢 -> đáp 不客气. Người khác nói 对不起 -> đáp 没关系.",
          "Reply 不客气 to 谢谢, and 没关系 to 对不起.",
          "听到“谢谢”回“不客气”，听到“对不起”回“没关系”。",
        ],
        [
          ["谢谢你！不客气。", "Xièxie nǐ! Bú kèqi.", "Cảm ơn bạn! Không có gì.", "Thank you! You're welcome.", "常见致谢搭配。"],
          ["对不起！没关系。", "Duìbuqǐ! Méi guānxi.", "Xin lỗi! Không sao đâu.", "Sorry! No problem.", "常见致歉搭配。"],
        ],
      ),
    ],
    vocabulary: vocab([
      ["请问", "qǐngwèn", "xin hỏi", "excuse me / may I ask", "礼貌询问"],
      ["谢谢", "xièxie", "cảm ơn", "thank you", "致谢"],
      ["不客气", "bú kèqi", "không có gì / đừng khách sáo", "you're welcome", "不用谢"],
      ["对不起", "duìbuqǐ", "xin lỗi", "sorry", "道歉"],
      ["没关系", "méi guānxi", "không sao đâu", "it doesn't matter", "不要紧"],
      ["再见", "zàijiàn", "tạm biệt", "goodbye", "告别"],
    ]),
    pronunciation: [
      pron(
        "请问谢谢",
        ["qǐng", "wèn", "xiè", "xie"],
        [
          "Chữ 谢谢 thứ hai đọc thanh nhẹ; x trong xiè không cong lưỡi.",
          "The second xie is neutral tone; keep x light and uncurled.",
          "“谢谢”第二个字轻声，x 不卷舌。",
        ],
      ),
      pron(
        "对不起再见",
        ["duì", "bu", "qǐ", "zài", "jiàn"],
        [
          "Âm bu ở giữa 对不起 đọc rất nhẹ; giữ thanh 4 rõ ở 对, 再, 见.",
          "Keep bu unstressed in 对不起 while falling crisply on duì, zài, and jiàn.",
          "“不”在中间读轻声，对、再、见三个四声读清楚。",
        ],
      ),
    ],
    writing: { tier: "word", model: "谢谢" },
    speaking: {
      prompt: [
        "Nói cặp câu chào, xin hỏi, cảm ơn và tạm biệt.",
        "Speak a short polite loop: greet, ask excuse me, thank, say goodbye.",
        "说一段完整礼貌用语：问候、请问、谢谢、再见。",
      ],
      model: "你好！请问，谢谢，再见！",
      rubric: [
        ["Âm 谢谢 có thanh nhẹ thứ hai.", "Keep light neutral tone in 谢谢.", "“谢谢”第二字轻读。"],
      ],
    },
    review: [
      ["Ghép cặp flashcard trí nhớ: 谢谢 <-> 不客气, 对不起 <-> 没关系.", "Recall the two response pairs aloud from memory.", "背诵两组固定搭配：谢谢—不客气、对不起—没关系。"],
    ],
    questions: [
      choice(
        "Someone says '对不起' (Sorry) to you. What is the natural reply?",
        ["不客气", "请问", "没关系", "再见"],
        2,
        "没关系 (méi guānxi) means 'It is okay / No problem'.",
      ),
      choice(
        "Which phrase means 'Excuse me / May I ask'?",
        ["你好", "请问", "谢谢", "再见"],
        1,
        "请问 (qǐngwèn) opens a polite question.",
      ),
      typing(
        "Type 'goodbye' in Chinese characters:",
        "再见",
        "再见 (zàijiàn) means goodbye.",
      ),
    ],
  },
  {
    id: "zh-hsk0-05",
    position: 5,
    minutes: 7,
    skill: "reading",
    title: [
      "Số đếm 0–100 & ngày tháng giờ",
      "Numbers 0–100 & Dates/Time",
      "数字 0–100 与日期时间",
    ],
    text: "一二三四五，六七八九十。今天十月二十号，现在九点十五分。",
    translation: [
      "Một hai ba bốn năm, sáu bảy tám chín mười. Hôm nay ngày 20 tháng 10, bây giờ là 9 giờ 15 phút.",
      "One two three four five, six seven eight nine ten. Today is October 20th, and it is 9:15 now.",
      "一二三四五，六七八九十。今天十月二十号，现在九点十五分。",
    ],
    explanation: [
      "Số đếm tiếng Trung cực kỳ logic: 11 là 十 + 一 (十一), 20 là 二 + 十 (二十), 25 là 二十五. Ngày nói từ lớn đến nhỏ: tháng trước ngày sau (十月二十号).",
      "Chinese numbers stack cleanly: 11 is 十一 (10+1), 25 is 二十五 (2*10+5). Dates always move big-to-small: month before day.",
      "中文数字很有规律：十一、二十、二十五。日期从大到小排列：先月后日（十月二十号）。",
    ],
    objectives: [
      [
        "Đếm và ghép số từ 0 (零) đến 99, cộng 100 (一百).",
        "Count and combine numbers from 0 (零) to 100 (一百).",
        "掌握 0（零）到 100（一百）的组合规律。",
      ],
      [
        "Nói ngày tháng (月/号) và giờ (点/分) cơ bản.",
        "State dates (月/号) and simple clock time (点/分).",
        "说出基本日期（月/号）和时间（点/分）。",
      ],
    ],
    teachingPoints: [
      point(
        ["Ghép số hàng chục đơn giản", "Building tens & teens", "十位与百位组合"],
        [
          "10+x (11–19): 十一..十九. x+10 (20–90): 二十..九十. Không thêm chữ ở giữa.",
          "Combine ten + digit for 11–19, and digit + ten for 20–90.",
          "十几用“十+几”，几十用“几+十”，几十几组合顺读即可。",
        ],
        [
          ["二十五", "èrshíwǔ", "hai mươi lăm (25)", "twenty-five (25)", "二+十+五 = 25。"],
          ["一百", "yìbǎi", "một trăm (100)", "one hundred (100)", "百表示100级。"],
        ],
      ),
      point(
        ["Trật tự Tháng -> Ngày, Giờ -> Phút", "Big-to-small dates and times", "日期时间由大到小"],
        [
          "Số + 月 là tháng; số + 号 là ngày (nói); số + 点 là giờ.",
          "Number + 月 names the month; number + 号 names the day; number + 点 tells the hour.",
          "数字加“月”表月份，加“号”表日期，加“点”表整点。",
        ],
        [
          ["十月三号", "shíyuè sānhào", "ngày 3 tháng 10", "October 3rd", "先十月，后三号。"],
          ["九点", "jiǔdiǎn", "9 giờ", "nine o'clock", "整点用“点”。"],
        ],
      ),
    ],
    vocabulary: vocab([
      ["零", "líng", "số không", "zero", "数字 0"],
      ["十", "shí", "mười", "ten", "数字 10"],
      ["百", "bǎi", "trăm", "hundred", "百位"],
      ["月", "yuè", "tháng / mặt trăng", "month / moon", "月份"],
      ["号", "hào", "ngày / số hiệu", "day of month / number", "日期号数"],
      ["点", "diǎn", "giờ", "o'clock / hour", "小时点钟"],
    ]),
    pronunciation: [
      pron(
        "四十月日",
        ["sì", "shí", "yuè", "rì"],
        [
          "Phân biệt s đầu lưỡi thẳng (sì = 4) với sh cong lưỡi (shí = 10).",
          "Keep sì flat-tongued (4) and curl the tongue back for shí (10).",
          "注意平舌音 sì（四）与翘舌音 shí（十）的区别。",
        ],
      ),
      pron(
        "九点十五",
        ["jiǔ", "diǎn", "shí", "wǔ"],
        [
          "Thanh 3 + thanh 3 ở 九点 biến điệu thành jiú diǎn.",
          "Tone 3 sandhi turns 九点 into jiú diǎn smoothly.",
          "“九点”两三声连读，九变读接近二声 jiú。",
        ],
      ),
    ],
    writing: { tier: "word", model: "十月" },
    speaking: {
      prompt: [
        "Đếm 1–10 rồi nói ngày 10 tháng 5 lúc 8 giờ.",
        "Count 1 to 10, then say May 10th at 8 o'clock.",
        "数 1 到 10，然后说出“五月十号八点”。",
      ],
      model: "一二三四五六七八九十。五月十号八点。",
      rubric: [
        ["Phân biệt 四 (sì) và 十 (shí).", "Distinguish sì (4) and shí (10).", "区分平翘舌 sì 与 shí。"],
      ],
    },
    review: [
      ["Đọc ngày sinh nhật của bạn bằng tiếng Trung theo mẫu ...月...号.", "Say your birthday aloud using ...月...号.", "用“几月几号”说出自己的生日。"],
    ],
    questions: [
      choice(
        "How do you write number 35 in Chinese?",
        ["五十三", "三十五", "三五", "十三五"],
        1,
        "35 is 三 (3) + 十 (10) + 五 (5) = 三十五.",
      ),
      choice(
        "Which expression means 'August 12'?",
        ["十二月八号", "八月十二号", "八号十二点", "十二点八分"],
        1,
        "Month comes first: 八月 (August) + 十二号 (12th).",
      ),
      typing(
        "Type the Chinese character for 100 (one character meaning hundred):",
        "百",
        "百 (bǎi) means hundred.",
      ),
    ],
  },
  {
    id: "zh-hsk0-06",
    position: 6,
    minutes: 7,
    skill: "typing",
    title: [
      "Tự giới thiệu với 是 & 叫",
      "Self-Introduction with 是 & 叫",
      "用“是”与“叫”自我介绍",
    ],
    text: "你好！我叫安。我是越南人，不是老师，我是学生。你叫什么名字？",
    translation: [
      "Xin chào! Tôi tên là An. Tôi là người Việt Nam, không phải giáo viên, tôi là học sinh. Bạn tên là gì?",
      "Hello! My name is An. I am Vietnamese; I am not a teacher, I am a student. What is your name?",
      "你好！我叫安。我是越南人，不是老师，我是学生。你叫什么名字？",
    ],
    explanation: [
      "Dùng '我叫 + tên' để nói tên; dùng '我是 + danh từ' để nói quốc tịch, nghề nghiệp; thêm 不 thành 不是 để phủ định.",
      "Say '我叫 + name' for names, '我是 + noun' for nationality/role, and '不是' for negative.",
      "报姓名用“我叫…”，说明国籍身份用“我是…”，否定用“不是”。",
    ],
    objectives: [
      [
        "Giới thiệu tên bằng 我叫... và nghề nghiệp bằng 我是...",
        "State your name with 我叫 and role/country with 我是.",
        "用“我叫……”介绍名字，用“我是……”介绍身份或国籍。",
      ],
      [
        "Hỏi tên người khác bằng '你叫什么名字？'",
        "Ask someone's name with '你叫什么名字？'",
        "用“你叫什么名字？”询问他人姓名。",
      ],
    ],
    teachingPoints: [
      point(
        ["不 trước thanh 4 đọc bú", "Tone sandhi on 不", "“不”的变调"],
        [
          "Bình thường 不 là thanh 4 (bù), nhưng đứng trước chữ thanh 4 như 是 (shì) sẽ đọc thành thanh 2: bú shì.",
          "Normally bù (tone 4), before another tone-4 syllable like shì it shifts to rising bú shì.",
          "“不”本调是四声 bù，在去声（如 shì）前变读二声 bú。",
        ],
        [
          ["我不是老师。", "Wǒ bú shì lǎoshī.", "Tôi không phải giáo viên.", "I am not a teacher.", "不是读作 bú shì。"],
        ],
      ),
      point(
        ["Trật tự câu hỏi giữ nguyên với 什么", "Wh-questions keep statement order", "疑问词“什么”位置"],
        [
          "Tiếng Trung không đảo '什么' ra đầu câu: đặt 什么 ngay vị trí từ cần hỏi.",
          "Place 什么 right where the answer belongs without inverting the sentence.",
          "汉语特殊疑问句不把“什么”提前到句首，留在原宾语位置。",
        ],
        [
          ["你叫什么名字？", "Nǐ jiào shénme míngzi?", "Bạn tên gì?", "What is your name?", "什么留在动词叫后面。"],
        ],
      ),
    ],
    vocabulary: vocab([
      ["叫", "jiào", "tên là / gọi là", "to be called", "称呼"],
      ["是", "shì", "là", "to be (noun link)", "表示身份"],
      ["名字", "míngzi", "tên", "name", "姓名"],
      ["什么", "shénme", "cái gì", "what", "疑问代词"],
      ["老师", "lǎoshī", "giáo viên", "teacher", "教师"],
      ["学生", "xuéshēng", "học sinh / sinh viên", "student", "就读者"],
    ]),
    pronunciation: [
      pron(
        "不是学生",
        ["bú", "shì", "xué", "shēng"],
        [
          "Đọc 不 là thanh 2 (bú) trước 是 (shì), âm 学生 giữ thanh 2 + thanh 1.",
          "Say bú shì with rising tone 2 on bú before tone-4 shì.",
          "“不是”前字读二声 bú，后字四声 shì。",
        ],
      ),
      pron(
        "什么名字",
        ["shén", "me", "míng", "zi"],
        [
          "Chữ cuối 么 và 子 đều đọc thanh nhẹ ngắn gọn.",
          "Keep both suffix syllables me and zi light neutral-toned.",
          "“什么”的么和“名字”的子都读轻声。",
        ],
      ),
    ],
    writing: { tier: "sentence", model: "我是学生。" },
    speaking: {
      prompt: [
        "Giới thiệu tên, vai trò (học sinh/không phải giáo viên) và hỏi tên bạn.",
        "Introduce your name, role (plus one 不是), and ask the listener's name.",
        "用“我叫、我是、不是、你叫什么名字”自我介绍并反问。",
      ],
      model: "你好，我叫安。我不是老师，我是学生。你叫什么名字？",
      rubric: [
        ["Dùng biến điệu bú shì.", "Use tone-sandhi bú shì accurately.", "正确变读 bú shì。"],
        ["Đặt 什么 đúng vị trí sau 叫.", "Keep 什么 after 叫 in the question.", "“什么”放在“叫”后。"],
      ],
    },
    review: [
      ["Tự nói 3 câu giới thiệu bằng tên và nghề thật của bạn.", "Say three real sentences with your own name and role.", "用自己的真实姓名和身份练三句话。"],
    ],
    questions: [
      choice(
        "How do you ask someone's name politely in Chinese?",
        ["什么你叫名字？", "你叫什么名字？", "你是什么名？", "名字你什么叫？"],
        1,
        "Place 什么 right after 叫: 你叫什么名字？",
      ),
      choice(
        "Before 是 (shì), how is 不 pronounced in 不是?",
        ["bū", "bú (2nd tone)", "bǔ", "bù (4th tone)"],
        1,
        "Before tone 4, bù rises to tone 2: bú shì.",
      ),
      typing(
        "Complete the sentence: 我___学生。 (I am a student)",
        "是",
        "是 links subject + noun identity.",
      ),
    ],
  },
  {
    id: "zh-hsk0-07",
    position: 7,
    minutes: 7,
    skill: "handwriting",
    title: [
      "15 bộ thủ gốc (Phần 1): Thiên nhiên & Con người",
      "15 Core Radicals Part 1: Nature & Human",
      "核心部首上篇（15字）：自然与人体",
    ],
    text: "人，口，日，月，水，火，木，土，女，子，心，手，目，山，大。认识象形汉字。",
    translation: [
      "Người (人), miệng (口), mặt trời/ngày (日), trăng/tháng (月), nước (水), lửa (火), gỗ/cây (木), đất (土), nữ (女), con (子), tim (心), tay (手), mắt (目), núi (山), lớn (大). Làm quen chữ tượng hình.",
      "Person (人), mouth (口), sun (日), moon (月), water (水), fire (火), wood (木), earth (土), woman (女), child (子), heart (心), hand (手), eye (目), mountain (山), big (大). Meet pictographic roots.",
      "人、口、日、月、水、火、木、土、女、子、心、手、目、山、大。认识基本象形偏旁。",
    ],
    explanation: [
      "15 chữ đơn thể này vừa đứng độc lập có nghĩa, vừa làm bộ thủ gợi ý nghĩa trong hàng nghìn chữ ghép.",
      "These 15 standalone characters also act as semantic radicals inside thousands of compound Hanzi.",
      "这十五个独体字既能独立成词，也是组成合体字表义的核心偏旁。",
    ],
    objectives: [
      [
        "Nhận mặt và đọc đúng 15 bộ thủ thiên nhiên & cơ thể.",
        "Read and identify all 15 nature and human radicals.",
        "认读自然与人体类的 15 个核心部首。",
      ],
      [
        "Viết đúng thứ tự nét mẫu cho chữ 人 và nhóm nét ngang trước sổ sau.",
        "Trace stroke order cleanly for single characters such as 人.",
        "按先横后竖、先撇后捺规则书写“人”等独体字。",
      ],
    ],
    teachingPoints: [
      point(
        ["Nhóm thiên nhiên: 日 月 水 火 木 土 山", "Nature pictographs", "自然象形偏旁"],
        [
          "Mặt trời là 日, mặt trăng là 月, ghép lại 明 (sáng). 木 thêm ngang đáy là 本 (gốc).",
          "日 (sun) + 月 (moon) combine into 明 (bright); 水 and 木 give water and wood meanings to compounds.",
          "日、月、水、火、木、土、山描绘自然事物，也是汉字组字高频偏旁。",
        ],
        [
          ["日、月、水、火、木、土、山", "rì, yuè, shuǐ, huǒ, mù, tǔ, shān", "ngày/trời, trăng/tháng, nước, lửa, cây, đất, núi", "sun, moon, water, fire, wood, earth, mountain", "七个基础自然独体字。"],
        ],
      ),
      point(
        ["Nhóm con người & cơ thể: 人 口 女 子 心 手 目 大", "Human & body roots", "人体与人物部首"],
        [
          "人 (người), 口 (miệng), 手 (tay), 目 (mắt), 心 (tim) giúp đoán ngay chủ đề từ vựng mới.",
          "Knowing 人, 口, 女, 子, 心, 手, 目, and 大 lets you guess the semantic field of unfamiliar words.",
          "记住人、口、女、子、心、手、目、大，有助于猜出合体字的意义范围。",
        ],
        [
          ["人、口、手、目、心", "rén, kǒu, shǒu, mù, xīn", "người, miệng, tay, mắt, tim", "person, mouth, hand, eye, heart", "人体与情感类高频字根。"],
        ],
      ),
    ],
    vocabulary: vocab([
      ["人", "rén", "người", "person", "人"],
      ["口", "kǒu", "miệng / nhân khẩu", "mouth", "嘴巴"],
      ["日", "rì", "ngày / mặt trời", "sun / day", "太阳"],
      ["月", "yuè", "mặt trăng / tháng", "moon / month", "月亮"],
      ["水", "shuǐ", "nước", "water", "水"],
      ["火", "huǒ", "lửa", "fire", "火"],
      ["木", "mù", "gỗ / cây", "wood / tree", "树木"],
      ["土", "tǔ", "đất", "earth / soil", "泥土"],
      ["女", "nǚ", "nữ / phụ nữ", "woman / female", "女性"],
      ["子", "zǐ", "con cái / hạt", "child / seed", "子女"],
      ["心", "xīn", "tim / tâm", "heart / mind", "心脏 / 内心"],
      ["手", "shǒu", "tay", "hand", "手部"],
      ["目", "mù", "mắt", "eye", "眼睛"],
      ["山", "shān", "núi", "mountain", "山峰"],
      ["大", "dà", "to / lớn", "big / large", "大小的大"],
    ]),
    pronunciation: [
      pron(
        "人手山水",
        ["rén", "shǒu", "shān", "shuǐ"],
        [
          "Cả bốn âm r và sh đều cong đầu lưỡi nhẹ; phát âm 3 chữ sh rõ hơi xát.",
          "Curl the tongue slightly back for r and sh across 人手山水.",
          "人、手、山、水均为翘舌音。",
        ],
      ),
      pron(
        "火木土大",
        ["huǒ", "mù", "tǔ", "dà"],
        [
          "Phân biệt thanh 3 trầm ở huǒ, tǔ với thanh 4 rơi mạnh ở mù, dà.",
          "Contrast dipping tone 3 on huǒ/tǔ against crisp tone 4 on mù/dà.",
          "区分火、土的三声与木、大的四声。",
        ],
      ),
    ],
    writing: { tier: "glyph", model: "人" },
    speaking: {
      prompt: [
        "Đọc to 5 nguyên tố/thiên nhiên: 日, 月, 水, 火, 山 và 3 bộ cơ thể: 人, 口, 手.",
        "Say five nature radicals (日 月 水 火 山) and three human ones (人 口 手).",
        "朗读自然五字（日月水火山）与人体三字（人口手）。",
      ],
      model: "日，月，水，火，山，人，口，手。",
      rubric: [
        ["Thanh điệu chữ 日 (thanh 4) và 水 (thanh 3) rõ ràng.", "Keep tone 4 on 日 and tone 3 on 水 clear.", "日读四声，水读三声。"],
      ],
    },
    review: [
      ["Chỉ vào tay, mắt, miệng của bạn và nói 手, 目, 口.", "Point to your hand, eye, and mouth while saying 手, 目, 口.", "指着自己的手、眼睛和嘴说出“手、目、口”。"],
    ],
    questions: [
      choice(
        "Which character means 'water' (shuǐ)?",
        ["火", "山", "水", "木"],
        2,
        "水 (shuǐ) means water.",
      ),
      choice(
        "Which character represents 'heart / mind' (xīn)?",
        ["目", "手", "心", "土"],
        2,
        "心 (xīn) means heart or mind.",
      ),
      typing(
        "Type the Chinese character meaning 'mountain' (shān):",
        "山",
        "山 (shān) means mountain.",
      ),
    ],
  },
  {
    id: "zh-hsk0-08",
    position: 8,
    minutes: 8,
    skill: "handwriting",
    title: [
      "15 bộ thủ gốc (Phần 2): Đời sống & Hành động",
      "15 Core Radicals Part 2: Daily Life & Action",
      "核心部首下篇（15字）：生活与动作",
    ],
    text: "言，食，金，门，车，马，贝，页，足，走，病，雨，刀，力，王。",
    translation: [
      "Lời nói (言), đồ ăn (食), kim loại/tiền (金), cửa (门), xe (车), ngựa (马), vỏ sò/tiền (贝), trang/đầu (页), chân (足), đi (走), ốm bệnh (病), mưa (雨), dao (刀), sức lực (力), vua (王).",
      "Speech (言), food (食), metal/gold (金), door (门), vehicle (车), horse (马), shell/money (贝), page/head (页), foot (足), walk (走), illness (病), rain (雨), knife (刀), strength (力), king (王).",
      "言、食、金、门、车、马、贝、页、足、走、病、雨、刀、力、王。",
    ],
    explanation: [
      "Nhóm 15 chữ này là gốc nhận biết biển báo, đồ ăn, phương tiện, tiền bạc, sách và sức khỏe ngoài đường phố.",
      "These 15 characters and radicals unlock street signs for food, doors, transit, prices, pages, and medical notices.",
      "这十五个偏旁部首覆盖日常言语、饮食、门车、货币、书页与健康标识。",
    ],
    objectives: [
      [
        "Nhận mặt trọn vẹn 15 chữ: 言, 食, 金, 门, 车, 马, 贝, 页, 足, 走, 病, 雨, 刀, 力, 王.",
        "Recognize all 15 characters: 言, 食, 金, 门, 车, 马, 贝, 页, 足, 走, 病, 雨, 刀, 力, 王.",
        "认读言、食、金、门、车、马、贝、页、足、走、病、雨、刀、力、王十五字。",
      ],
      [
        "Luyện viết chữ giản thể nền tảng như 门 và nhận diện bộ đi lại 车, 走.",
        "Practice writing foundational simplified forms such as 门 and identify 车 and 走.",
        "练习书写“门”等简体字，识别“车”“走”等交通动作字。",
      ],
    ],
    teachingPoints: [
      point(
        ["Giao thông & Công cụ: 门 车 马 走 足 刀 力", "Movement & tools", "出行与工具字根"],
        [
          "门 (cửa) thấy trên mọi cửa ra vào; 车 (xe) trong 火车/公交车; 走 (đi) và 足 (bàn chân) chỉ di chuyển.",
          "Look for 门 on doors and exits, 车 on bus/train signs, and 走/足 in walking verbs.",
          "门常见于出入口，车见于各类车辆，走与足多与步行有关。",
        ],
        [
          ["门口、车站、走路", "ménkǒu / chēzhàn / zǒulù", "cửa ra vào / trạm xe / đi bộ", "doorway / station / walk", "生词由基础字根组成。"],
        ],
      ),
      point(
        ["Đời sống & Giá trị: 言 食 金 贝 页 病 雨 王", "Life & value roots", "生活与价值字根"],
        [
          "贝 xưa là vỏ sò trao đổi tiền nên chữ 买 (mua), 贵 (đắt) đều có bộ 贝; 食 xuất hiện trong chữ ăn uống (饭, 馆).",
          "Shells (贝) symbolize money (found in buy/expensive), and 食 marks food words like cooked rice and restaurant.",
          "贝常用于钱财买卖字（买、贵），食（饣）常用于饮食餐馆字（饭、馆）。",
        ],
        [
          ["语言、食品、下雨", "yǔyán / shípǐn / xiàyǔ", "ngôn ngữ / thực phẩm / trời mưa", "language / food items / raining", "常见组合词。"],
        ],
      ),
    ],
    vocabulary: vocab([
      ["言", "yán", "lời nói / ngôn", "speech / word", "言语"],
      ["食", "shí", "đồ ăn / thực", "food / eat", "食物"],
      ["金", "jīn", "vàng / kim loại", "gold / metal", "金属"],
      ["门", "mén", "cửa / cổng", "door / gate", "门口"],
      ["车", "chē", "xe cộ", "vehicle / car", "车辆"],
      ["马", "mǎ", "ngựa", "horse", "马匹"],
      ["贝", "bèi", "vỏ sò / tiền tệ gốc", "shell / currency radical", "贝壳"],
      ["页", "yè", "trang sách", "page / leaf", "书页"],
      ["足", "zú", "bàn chân / đủ", "foot / sufficient", "足部"],
      ["走", "zǒu", "đi / đi bộ", "walk / go", "走路"],
      ["病", "bìng", "bệnh / ốm", "illness / sick", "生病"],
      ["雨", "yǔ", "mưa", "rain", "雨水"],
      ["刀", "dāo", "con dao", "knife", "刀具"],
      ["力", "lì", "sức lực", "power / strength", "力量"],
      ["王", "wáng", "vua / họ Vương", "king / Wang", "国王 / 姓王"],
    ]),
    pronunciation: [
      pron(
        "门车马走",
        ["mén", "chē", "mǎ", "zǒu"],
        [
          "chē cong lưỡi bật hơi; zǒu đầu lưỡi thẳng đặt sau răng cửa, không cong lưỡi.",
          "Aspirate curled ch in chē; keep z flat behind upper teeth in zǒu.",
          "chē 翘舌送气，zǒu 平舌不卷舌。",
        ],
      ),
      pron(
        "雨病力王",
        ["yǔ", "bìng", "lì", "wáng"],
        [
          "yǔ giữ tròn môi ü dù không có dấu hai chấm; bìng vang mũi ở cuối -ng.",
          "Round lips for yǔ (ü sound) and resonate final -ng in bìng and wáng.",
          "雨仍保持 ü 圆唇音，病与王收尾鼻音 ng。",
        ],
      ),
    ],
    writing: { tier: "glyph", model: "门" },
    speaking: {
      prompt: [
        "Đọc to 6 chữ sinh tồn đường phố: 门, 车, 走, 食, 病, 雨.",
        "Speak six street-survival characters: 门, 车, 走, 食, 病, 雨.",
        "朗读六个生活汉字：门、车、走、食、病、雨。",
      ],
      model: "门，车，走，食，病，雨。",
      rubric: [
        ["chē cong lưỡi bật hơi, yǔ tròn môi.", "Keep ch curled in 车 and ü rounded in 雨.", "“车”翘舌送气，“雨”圆唇撮口。"],
      ],
    },
    review: [
      ["Ôn lại tổng cộng 30 chữ hai bài 7 và 8, tự chọn 5 chữ bạn dễ gặp trên biển hiệu.", "Pick 5 signs/radicals from lessons 7–8 that appear on real street signs.", "从第 7、8 课 30 个字中挑出 5 个常见路牌字。"],
    ],
    questions: [
      choice(
        "Which character means 'door / gate' (mén)?",
        ["马", "门", "贝", "刀"],
        1,
        "门 (mén) means door or gate.",
      ),
      choice(
        "You see the radical 车 (chē) on a street sign. What does it point to?",
        ["Rainwater", "A vehicle / bus / train", "A hospital bed", "A book page"],
        1,
        "车 refers to wheeled vehicles (bus, car, train).",
      ),
      typing(
        "Type the Chinese character meaning 'rain' (yǔ):",
        "雨",
        "雨 (yǔ) means rain.",
      ),
    ],
  },
  {
    id: "zh-hsk0-09",
    position: 9,
    minutes: 8,
    skill: "speaking",
    title: [
      "Gọi món, hỏi giá & đi đường cơ bản",
      "Ordering, Prices & Simple Directions",
      "点餐、问价与基础问路",
    ],
    text: "我要一碗面条和一杯水。请问，多少钱？三十块。火车站在左边，往前走。",
    translation: [
      "Tôi muốn một bát mì và một ly nước. Xin hỏi bao nhiêu tiền? Ba mươi tệ. Ga tàu hỏa ở bên trái, đi thẳng về trước.",
      "I would like a bowl of noodles and a glass of water. How much is it? Thirty yuan. The train station is on the left; walk straight ahead.",
      "我要一碗面条和一杯水。请问，多少钱？三十块。火车站在左边，往前走。",
    ],
    explanation: [
      "Học 4 mẫu thực chiến: '我要...' (tôi lấy/muốn...), '多少钱?' (bao nhiêu tiền?), '...在哪里?' (ở đâu?) và hướng 左/右/前.",
      "Learn four field-tested patterns: 我要... (I want...), 多少钱? (how much?), 在哪儿? (where is?), and left/right/forward.",
      "掌握四大实用句型：“我要……”、“多少钱？”、“……在哪儿？”和“左、右、前”。",
    ],
    objectives: [
      [
        "Gọi nước, cơm hoặc mì bằng '我要...'",
        "Order water, rice, or noodles with '我要...'",
        "用“我要……”点水、米饭或面条。",
      ],
      [
        "Hỏi giá bằng '多少钱？' và phân biệt trái (左) / phải (右).",
        "Ask price with '多少钱？' and distinguish left (左) and right (右).",
        "用“多少钱？”问价并分清左边（左）与右边（右）。",
      ],
    ],
    teachingPoints: [
      point(
        ["Hỏi giá với 多少钱", "Asking prices", "询问价格：多少钱"],
        [
          "Đọc ngắn gọn '多少钱？' (duōshao qián), tiền tệ nói là ...块 (kuài).",
          "Ask '多少钱?' for any price; spoken RMB prices use 块 (kuài).",
          "问价直接说“多少钱？”，口语货币单位常用“块”。",
        ],
        [
          ["水多少钱？五块。", "Shuǐ duōshao qián? Wǔ kuài.", "Nước bao nhiêu tiền? Năm tệ.", "How much is water? Five yuan.", "口语常见问价与回答。"],
        ],
      ),
      point(
        ["Chỉ hướng 左 / 右 / 往前走", "Left, right, and straight ahead", "左、右与直走"],
        [
          "在左边 (ở bên trái), 在右边 (ở bên phải), 往前走 (đi thẳng về phía trước).",
          "Use 在左边 (on the left), 在右边 (on the right), and 往前走 (walk straight).",
          "表达方位用“在左边”“在右边”，直走用“往前走”。",
        ],
        [
          ["车站往右走。", "Chēzhàn wǎng yòu zǒu.", "Ga tàu rẽ phải.", "Go right to the station.", "表示转向右方。"],
        ],
      ),
    ],
    vocabulary: vocab([
      ["要", "yào", "muốn / lấy", "want / order", "想要"],
      ["水", "shuǐ", "nước", "water", "饮用水"],
      ["面条", "miàntiáo", "mì / sợi mì", "noodles", "面食"],
      ["多少钱", "duōshao qián", "bao nhiêu tiền", "how much money", "问价短语"],
      ["块", "kuài", "tệ / đồng (khẩu ngữ)", "yuan (spoken unit)", "口语货币单位"],
      ["左", "zuǒ", "bên trái", "left", "左侧"],
      ["右", "yòu", "bên phải", "right", "右侧"],
    ]),
    pronunciation: [
      pron(
        "多少钱",
        ["duō", "shao", "qián"],
        [
          "Chữ 少 ở giữa đọc thanh nhẹ: duōshao qián.",
          "Pronounce 少 lightly as a neutral tone inside 多少钱.",
          "“多少钱”中的“少”读轻声。",
        ],
      ),
      pron(
        "左边右边",
        ["zuǒ", "biān", "yòu", "biān"],
        [
          "zuǒ thanh 3 có đầu lưỡi thẳng z; yòu thanh 4 rơi xuống rồi nối qua biān.",
          "Contrast dipping flat-tongue zuǒ (left) with falling yòu (right).",
          "左为三声平舌 zuǒ，右为四声 yòu。",
        ],
      ),
    ],
    writing: { tier: "sentence", model: "水多少钱？" },
    speaking: {
      prompt: [
        "Gọi một chai nước và hỏi bao nhiêu tiền.",
        "Order water and ask how much it costs.",
        "用中文点水并询问价格。",
      ],
      model: "我要水。请问，多少钱？",
      rubric: [
        ["Hỏi đủ câu 多少钱.", "Say 多少钱 clearly.", "清楚问出“多少钱”。"],
      ],
    },
    review: [
      ["Tập đổi '水' thành '面条' và '米饭' trong mẫu câu 我要... 多少钱？", "Swap water for noodles or rice in '我要... 多少钱？'.", "替换练习“我要面条/米饭，多少钱？”。"],
    ],
    questions: [
      choice(
        "What do you say at a shop when asking the price?",
        ["你叫什么？", "多少钱？", "再见！", "没关系！"],
        1,
        "多少钱？ asks 'How much money?'.",
      ),
      choice(
        "Which word means 'left'?",
        ["右", "前", "左", "点"],
        2,
        "左 (zuǒ) means left; 右 (yòu) means right.",
      ),
      typing(
        "Type the question phrase meaning 'how much money' (3 characters):",
        "多少钱",
        "多少钱 (duōshao qián) means how much.",
      ),
    ],
  },
  {
    id: "zh-hsk0-10",
    position: 10,
    minutes: 8,
    skill: "speaking",
    title: [
      "Hội thoại sinh tồn tổng hợp HSK 0",
      "HSK 0 Mini Survival Conversation",
      "HSK 0 综合生存迷你对话",
    ],
    text: "你好！请问，车站在哪儿？往左走。在店里：我要一杯热茶。多少钱？十块。谢谢！不客气，再见！",
    translation: [
      "Xin chào! Xin hỏi trạm xe ở đâu? Đi về bên trái. Trong quán: Cho tôi một cốc trà nóng. Bao nhiêu tiền? Mười tệ. Cảm ơn! Không có gì, tạm biệt!",
      "Hello! Excuse me, where is the station? Walk left. At a shop: I want one cup of hot tea. How much? Ten yuan. Thank you! You're welcome, goodbye!",
      "你好！请问，车站在哪儿？往左走。在店里：我要一杯热茶。多少钱？十块。谢谢！不客气，再见！",
    ],
    explanation: [
      "Tổng hợp toàn bộ khóa HSK 0: chào lịch sự -> hỏi đường đến trạm -> gọi đồ uống -> hỏi giá -> cảm ơn tạm biệt.",
      "Combine every HSK 0 skill into one smooth real-world exchange: greet -> ask direction -> order tea -> ask price -> thank and say goodbye.",
      "整合本阶段所有生存技能：问候 -> 问路 -> 点饮品 -> 问价 -> 致谢告别。",
    ],
    objectives: [
      [
        "Thực hiện liên hoàn 4 lượt đối đáp bằng tiếng Trung.",
        "Carry out a 4-turn survival dialogue in Mandarin.",
        "连贯完成四轮中文生存对话。",
      ],
      [
        "Sẵn sàng bước tiếp lên khóa tiếng Trung 1 / HSK 1.",
        "Build readiness to enter Chinese Foundations and Chinese 1.",
        "自信过渡到中文基础及一级课程。",
      ],
    ],
    teachingPoints: [
      point(
        ["Lộ trình 4 lượt giao tiếp", "Four-turn survival rhythm", "四步对话节奏"],
        [
          "Bắt đầu bằng 你好/请问, nêu yêu cầu ngắn gọn (车站/我要热茶/多少钱), rồi kết bằng 谢谢/再见.",
          "Start with 你好/请问, state one short request, then close with 谢谢/再见.",
          "用“你好/请问”开场，简洁提出需求，再用“谢谢/再见”礼貌收尾。",
        ],
        [
          ["我要一杯热茶。", "Wǒ yào yì bēi rè chá.", "Tôi muốn một cốc trà nóng.", "I would like a cup of hot tea.", "常用点饮品整句。"],
        ],
      ),
      point(
        ["Hỏi địa điểm bằng ...在哪儿？", "Asking locations with 在哪儿", "询问位置：……在哪儿？"],
        [
          "Ghép tên địa điểm + 在哪儿？ để hỏi nhanh đường đi.",
          "Place any destination + 在哪儿？ to ask where it is.",
          "任何地点加上“在哪儿？”就能快速问路。",
        ],
        [
          ["车站在哪儿？", "Chēzhàn zài nǎr?", "Trạm xe ở đâu?", "Where is the station?", "直接问车站位置。"],
        ],
      ),
    ],
    vocabulary: vocab([
      ["车站", "chēzhàn", "trạm xe / nhà ga", "bus or train station", "交通站"],
      ["在哪儿", "zài nǎr", "ở đâu", "where is", "询问地点"],
      ["茶", "chá", "trà", "tea", "茶水"],
      ["热", "rè", "nóng", "hot", "温度高"],
      ["谢谢", "xièxie", "cảm ơn", "thank you", "致谢"],
      ["再见", "zàijiàn", "tạm biệt", "goodbye", "道别"],
    ]),
    pronunciation: [
      pron(
        "车站在哪儿",
        ["chē", "zhàn", "zài", "nǎ", "er"],
        [
          "Cuốn nhẹ đầu lưỡi cuối chữ 哪儿 để tạo âm uốn lưỡi -r tự nhiên.",
          "Curl the tongue gently at the end of 哪儿 for natural er-hua.",
          "“哪儿”尾音自然儿化。",
        ],
      ),
      pron(
        "一杯热茶",
        ["yì", "bēi", "rè", "chá"],
        [
          "Chữ 一 trước thanh 1 đọc biến điệu thành thanh 4: yì bēi.",
          "Tone sandhi on 一 shifts yī to falling yì before level-tone bēi.",
          "“一”在阴平“杯”前变读四声 yì。",
        ],
      ),
    ],
    writing: { tier: "sentence", model: "谢谢，再见！" },
    speaking: {
      prompt: [
        "Thực hiện trọn vẹn hội thoại: chào, hỏi trạm xe, gọi trà nóng, hỏi giá và cảm ơn.",
        "Speak the full mini-dialogue: greet, ask station location, order hot tea, ask price, say thank you.",
        "完整朗读四步对话：问候、问车站、点热茶、问价、致谢。",
      ],
      model: "你好！请问车站在哪儿？我要热茶。多少钱？谢谢再见！",
      rubric: [
        ["Đầy đủ 4 ý và dùng được biến điệu cơ bản.", "Cover all 4 survival steps clearly.", "完整覆盖四个生存对话环节。"],
      ],
    },
    review: [
      ["Chúc mừng hoàn thành HSK 0! Bước sang Tiếng Trung Nền Tảng hoặc Tiếng Trung 1 khi bạn sẵn sàng.", "HSK 0 complete! Step up to Chinese Foundations or Chinese 1 next.", "恭喜完成 HSK 0！欢迎继续学习中文基础或一级课程。"],
    ],
    questions: [
      choice(
        "How do you ask where the station is?",
        ["车站多少钱？", "车站在哪儿？", "车站叫什么？", "车站再见？"],
        1,
        "在哪儿？ asks 'where is...?'.",
      ),
      choice(
        "What does '一杯热茶' mean?",
        ["A cold water", "A bowl of rice", "A cup of hot tea", "A bus ticket"],
        2,
        "一杯热茶 means 'one cup of hot tea'.",
      ),
      typing(
        "Type the Chinese phrase for 'thank you' (2 characters):",
        "谢谢",
        "谢谢 (xièxie) means thank you.",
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
  audioLocale: "zh-CN",
  explanation: L(draft.explanation),
  vocabulary: draft.vocabulary,
  questions: draft.questions.map((question, index) => ({
    ...question,
    id: `${draft.id}-q${index + 1}`,
  })),
  unit: {
    band: "HSK 0",
    objectives: draft.objectives.map(L),
    readingTranslation: L(draft.translation),
    teachingPoints: draft.teachingPoints,
    pronunciation: draft.pronunciation,
    tasks: [
      writingTask(
        `${draft.id}-writing`,
        draft.writing.tier,
        draft.writing.model,
        "zh",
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
