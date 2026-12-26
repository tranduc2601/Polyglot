import type { Course } from "../../../packages/contracts/index.js";
import type { ContentLesson, ContentQuestion } from "../content-types.js";
import { withFullFoundationRendition } from "./zh-1-renditions.js";

type Tri = [string, string, string];
type Unit = NonNullable<ContentLesson["unit"]>;
const l = ([vi, en, zh]: Tri) => ({ vi, en, zh });
const vocab = (rows: string): ContentLesson["vocabulary"] =>
  rows.split(";").map((row) => {
    const [term, pinyin, vi, en, zh] = row.split("|");
    return {
      term: term!,
      pinyin: pinyin!,
      meaning: { vi: vi!, en: en!, zh: zh! },
    };
  });
const point = (
  title: Tri,
  explanation: Tri,
  examples: [string, string, string, string, string][],
): Unit["teachingPoints"][number] => ({
  title: l(title),
  explanation: l(explanation),
  examples: examples.map(([text, pinyin, vi, en, zh]) => ({
    text,
    pinyin,
    translation: { vi, en, zh },
  })),
});
const pron = (
  text: string,
  pinyin: string,
  guide: Tri,
): Unit["pronunciation"][number] => ({ text, pinyin, guide: l(guide) });
const choice = (
  prompt: string,
  options: string[],
  answer: string,
  feedback: string,
): Omit<ContentQuestion, "id"> => ({
  prompt,
  options,
  answer,
  feedback,
  type: "choice",
  skill: "reading",
});
const typing = (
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
const task = (
  kind: "writing" | "speaking",
  prompt: Tri,
  model: string,
  content: Tri,
  form: Tri,
): Unit["tasks"][number] => ({
  id: kind,
  kind,
  prompt: l(prompt),
  model,
  minLength: 20,
  maxLength: 140,
  lengthUnit: "characters",
  rubric: [
    l(content),
    l(form),
    l(
      kind === "writing"
        ? [
            "Viết câu rõ nghĩa và dùng dấu câu; đọc lại bằng cách che mẫu.",
            "Write understandable sentences with punctuation; reread with the model hidden.",
            "句意清楚，使用标点；遮住范文后检查。",
          ]
        : [
            "Đọc rõ âm tiết và thanh điệu; dừng ở ranh giới câu, không cần bắt chước tốc độ mẫu.",
            "Keep syllables and tones clear; pause at sentence boundaries without copying the model's speed.",
            "音节与声调清楚，在句末停顿，不必模仿范例速度。",
          ],
    ),
  ],
});
type Draft = {
  title: Tri;
  text: string;
  translation: Tri;
  objectives: Tri[];
  points: Unit["teachingPoints"];
  vocabulary: ContentLesson["vocabulary"];
  questions: Omit<ContentQuestion, "id">[];
  pronunciation: Unit["pronunciation"];
  tasks: Unit["tasks"];
  review: Tri[];
};
const make = (draft: Draft, index: number): ContentLesson => {
  const id = "zh-1-" + String(index + 1).padStart(2, "0");
  return {
    id,
    courseId: "zh-1",
    title: l(draft.title),
    skill: "reading",
    level: 1,
    minutes: 25,
    position: index + 1,
    version: 1,
    text: draft.text,
    audioLocale: "zh-CN",
    explanation: draft.points[0]!.explanation,
    vocabulary: draft.vocabulary,
    questions: draft.questions.map((question, number) => ({
      ...question,
      ...(question.options
        ? {
            options: question.options
              .slice((index + number) % question.options.length)
              .concat(
                question.options.slice(
                  0,
                  (index + number) % question.options.length,
                ),
              ),
          }
        : {}),
      id: id + "-q" + (number + 1),
    })),
    unit: {
      band: "Chinese 1",
      objectives: draft.objectives.map(l),
      readingTranslation: l(draft.translation),
      teachingPoints: draft.points,
      pronunciation: draft.pronunciation,
      tasks: draft.tasks.map((value) => ({
        ...value,
        id: id + "-" + value.kind,
      })),
      review: draft.review.map(l),
      sources: [
        {
          title:
            "GF0025-2021: Ministry of Education authoring reference; no certification or exam equivalence",
          url: "https://www.moe.gov.cn/jyb_xwfb/gzdt_gzdt/s5987/202103/t20210329_523304.html",
        },
      ],
    },
  };
};

export const course: Course = {
  id: "zh-1",
  language: "zh",
  title: l([
    "Tiếng Trung 1: âm, chữ và đời sống",
    "Chinese 1: sounds, characters and daily life",
    "中文一级：语音、汉字与生活",
  ]),
  description: l([
    "Bắt đầu từ âm tiết và thanh điệu, rồi đọc, viết và nói trong mười tình huống đời sống.",
    "Begin with syllables and tones, then read, write and speak through ten everyday situations.",
    "从音节和声调开始，在十个生活场景中练习读写与交流。",
  ]),
  level: "Chinese 1",
  lessonCount: 10,
  script: "Simplified",
};

export const initialLessons: ContentLesson[] = (
  [
    {
      title: [
        "Âm đầu tiên và lời chào",
        "First sounds and greetings",
        "声音与问候",
      ],
      text: "老师：你好，我姓李。你叫什么名字？安：我叫安。老师：请听，妈、麻、马、骂，声音一样吗？安：不一样。老师：对，声调很重要。请再说一次：你好。安：你好，李老师。老师：很好。现在听‘妈妈’，第二个音轻一点。安：妈妈。老师：谢谢，下次见。安：再见！",
      translation: [
        "Cô giáo: Chào em, cô họ Lý. Em tên gì? An: Em tên An. Cô: Nghe mā, má, mǎ, mà. Âm thanh có giống nhau không? An: Không giống. Cô: Đúng, thanh điệu rất quan trọng. Nói lại ‘xin chào’. An: Chào cô Lý. Cô: Tốt. Giờ nghe ‘māma’; âm thứ hai nhẹ hơn. An: Māma. Cô: Cảm ơn, hẹn lần sau. An: Tạm biệt!",
        "Teacher: Hello, my surname is Li. What is your name? An: My name is An. Teacher: Listen to mā, má, mǎ and mà. Do they sound the same? An: No. Teacher: Correct; tones matter. Say hello again. An: Hello, Teacher Li. Teacher: Good. Now listen to māma; the second syllable is lighter. An: Māma. Teacher: Thank you. See you next time. An: Goodbye!",
        "李老师和安第一次见面。老师用妈、麻、马、骂说明声调能区别意义，又用妈妈示范轻声。安练习问候、自报名字和告别。",
      ],
      objectives: [
        [
          "Nhận ra cấu trúc âm tiết và bốn thanh cùng thanh nhẹ.",
          "Recognize syllable structure, four tones and the neutral tone.",
          "认识音节结构、四声和轻声。",
        ],
        [
          "Chào, nói tên và hỏi tên người khác.",
          "Greet someone, state your name and ask theirs.",
          "问候、自报姓名并询问对方姓名。",
        ],
      ],
      points: [
        point(
          [
            "Thanh mẫu, vận mẫu và thanh điệu",
            "Initials, finals and tones",
            "声母、韵母与声调",
          ],
          [
            "Pinyin ghi âm, không phải bản dịch. Trong mā, m là thanh mẫu (声母), a là vận mẫu (韵母), dấu trên a chỉ thanh 1. Ā không có phụ âm đầu. So sánh mā bằng, má lên, mǎ thấp rồi lên khi đọc riêng, mà xuống; nghe mẫu trước khi thử.",
            "Pinyin records sound rather than meaning. In mā, m is the initial (声母), a the final (韵母), and the mark indicates tone 1. Ā has no consonant initial. Compare level mā, rising má, isolated low-rising mǎ and falling mà; listen before imitating.",
            "拼音记录声音，不是翻译。mā中的m是声母，a是韵母，符号表示第一声；ā没有辅音声母。比较高平、上升、单读时低后升和下降的四种声调，先听再模仿。",
          ],
          [
            [
              "妈、麻、马、骂",
              "mā, má, mǎ, mà",
              "mẹ, cây gai, ngựa, mắng",
              "mother, hemp, horse, scold",
              "相同声母韵母，声调不同，意义不同。",
            ],
            [
              "妈妈",
              "māma",
              "mẹ; âm ma thứ hai nhẹ",
              "mother; the second ma is neutral-toned",
              "第二个ma读轻声。",
            ],
          ],
        ),
        point(
          [
            "Đọc âm, không đọc tên chữ cái",
            "Read sounds rather than letter names",
            "读音而非字母名称",
          ],
          [
            "Các cặp b/p, d/t, g/k chủ yếu khác về bật hơi trong tiếng phổ thông: p/t/k có luồng hơi mạnh hơn. Không đọc bằng tên chữ cái Latin. Trong nǐ và nǚ, n giống nhau nhưng i không tròn môi, ü có môi tròn với vị trí lưỡi phía trước; u của lù là nguyên âm khác. Sau n/l giữ hai chấm ü; sau j/q/x thường bỏ chấm nhưng vẫn có âm ü. Nghe từng cặp rồi nối vào từ, không cố dùng một âm tiếng Việt thay cho cả nhóm.",
            "Mandarin b/p, d/t and g/k chiefly contrast aspiration: p/t/k release stronger airflow. Do not recite Latin letter names. In nǐ and nǚ the initial is the same, but i is unrounded and ü combines rounded lips with a front-vowel position; the u in lù differs. Keep ü dots after n/l; after j/q/x the dots are normally omitted while the vowel remains ü. Listen to pairs before using them in words, without replacing a whole group by one English vowel.",
            "普通话b/p、d/t、g/k主要区别在送气，p/t/k气流较强，不读成字母名称。nǐ与nǚ声母相同，i不圆唇，ü圆唇而舌位靠前；lù的u不同。n/l后保留ü两点，j/q/x后通常省去两点但仍读ü。先听成对音再放进词，不用其他语言一个音代替整组。",
          ],
          [
            [
              "爸；怕",
              "bà; pà",
              "bố; sợ — cùng a và thanh bốn, khác âm đầu bật hơi",
              "dad; fear — same final and tone, different aspiration",
              "相同韵母声调，对比不送气与送气声母。",
            ],
            [
              "你；女",
              "nǐ; nǚ",
              "bạn; nữ — đối chiếu i và ü",
              "you; woman/female — contrast i and ü",
              "相同声母与声调，对比i和ü。",
            ],
          ],
        ),
        point(
          ["Gọi tên và hỏi lại", "Names and clarification", "自报姓名与确认"],
          [
            "我叫… là tôi tên…; 你叫什么名字？ hỏi tên. 吗 cuối câu tạo câu hỏi có/không, không đảo chủ ngữ. 你好 ghi bản điệu nǐ hǎo; nối hai thanh 3 thường nghe ní hǎo. Giữ cách viết từ điển và luyện âm nói nối riêng.",
            "我叫… introduces a name; 你叫什么名字？ asks for one. Final 吗 creates a yes/no question without changing subject order. 你好 has citation spelling nǐ hǎo; connected third-tone sandhi usually sounds ní hǎo. Separate dictionary spelling from connected pronunciation.",
            "我叫……用于介绍名字，你叫什么名字？用于询问。句末吗构成是非问句，不改变主语顺序。你好标注本调nǐ hǎo，连读通常听成ní hǎo；区分本调拼写与连读练习。",
          ],
          [
            [
              "我叫安。",
              "Wǒ jiào Ān.",
              "Tôi tên An.",
              "My name is An.",
              "安在介绍自己的名字。",
            ],
            [
              "声音一样吗？",
              "Shēngyīn yīyàng ma?",
              "Âm thanh có giống nhau không?",
              "Do the sounds match?",
              "用吗确认是否一样。",
            ],
          ],
        ),
      ],
      vocabulary: vocab(
        "你|nǐ|bạn|you|称呼对方;我|wǒ|tôi|I|说话的人;好|hǎo|tốt|good|表示良好;老师|lǎoshī|giáo viên|teacher|教课的人;叫|jiào|tên là|be called|介绍姓名;名字|míngzi|tên|name|人的称呼;请|qǐng|xin mời|please|礼貌请求;听|tīng|nghe|listen|用耳朵接收声音;说|shuō|nói|say|表达话语;一样|yīyàng|giống nhau|the same|没有区别;谢谢|xièxie|cảm ơn|thank you|表达感谢;再见|zàijiàn|tạm biệt|goodbye|告别用语",
      ),
      questions: [
        choice("老师姓什么？", ["李", "安", "马"], "李", "老师说‘我姓李’。"),
        choice(
          "安听到四个音后说什么？",
          ["不一样", "一样", "再见"],
          "不一样",
          "安听出四种声调的区别。",
        ),
        choice(
          "‘妈妈’的第二个音怎样读？",
          ["轻一点", "都读第四声", "完全不读"],
          "轻一点",
          "第二个ma是轻声，不是省略音节。",
        ),
        choice(
          "填空：我___安。",
          ["叫", "吗", "你"],
          "叫",
          "我叫安用于介绍名字。",
        ),
        choice(
          "选择确认声音是否一样的问句。",
          ["声音一样吗？", "吗声音一样。", "声音吗一样。"],
          "声音一样吗？",
          "吗放在完整陈述句的末尾。",
        ),
        choice(
          "哪个拼音表示第三声？",
          ["mǎ", "mā", "mà"],
          "mǎ",
          "ǎ是第三声的标记；连读时声调可能变化。",
        ),
        typing(
          "补全：你叫___名字？只输入缺少的词。",
          "什么",
          "你叫什么名字？用什么询问信息。",
        ),
      ],
      pronunciation: [
        pron("妈、麻、马、骂", "mā, má, mǎ, mà", [
          "Khép hai môi cho âm m, để hơi đi qua mũi rồi mở miệng thành a. Giữ cùng âm đầu và âm cuối cho cả bốn âm; thay đổi đường cao độ, không thay thanh điệu bằng nói to hơn.",
          "Close the lips for nasal m, then open into a. Keep the initial and final constant while changing pitch contour; loudness does not replace tone.",
          "m先双唇闭合、气流经鼻腔，再打开读a。保持声母韵母相同，只改变音高走势，不能用更大音量代替声调。",
        ]),
        pron("你好；妈妈", "nǐ hǎo; māma", [
          "Bản điệu của 你好 là nǐ hǎo; khi nối âm thường nghe ní hǎo. Âm thứ hai trong māma ngắn và nhẹ, không có đường cao độ cố định thứ năm. Luyện chậm rồi nối tự nhiên.",
          "The citation tones of 你好 are nǐ hǎo; connected speech usually has ní hǎo. The second syllable of māma is short and light, without a fixed fifth pitch contour. Practise slowly, then connect.",
          "你好本调为nǐ hǎo，连读通常为ní hǎo。妈妈第二音轻短，轻声不是固定的第五条调型。先慢读，再连读。",
        ]),
      ],
      tasks: [
        task(
          "writing",
          [
            "Viết lời chào, tên bạn và câu hỏi tên người mới gặp; thêm 吗 để hỏi họ có phải giáo viên không.",
            "Write a greeting, your name and a name question; use 吗 to ask whether the acquaintance is a teacher.",
            "写问候、自报姓名并问新朋友的名字，再用吗询问对方是不是老师。",
          ],
          "你好，我叫安。你叫什么名字？你是老师吗？谢谢，下次见！",
          [
            "Có lời chào, tên và hai câu hỏi có mục đích.",
            "Include a greeting, a name and two purposeful questions.",
            "有问候、姓名和两个有目的的问题。",
          ],
          [
            "Dùng 我叫… và đặt 吗 đúng cuối câu.",
            "Use 我叫… and place 吗 at the end of its question.",
            "正确使用我叫……，把吗放在问句末尾。",
          ],
        ),
        task(
          "speaking",
          [
            "Đóng vai học viên mới: chào cô Lý, nói tên, hỏi tên rồi cảm ơn và tạm biệt.",
            "Role-play a new student: greet Teacher Li, give your name, ask a name, thank them and say goodbye.",
            "扮演新学生：向李老师问好、自报姓名、询问姓名、道谢并告别。",
          ],
          "李老师，你好。我叫安。你叫什么名字？谢谢老师，下次见，再见！",
          [
            "Thực hiện đủ chào, giới thiệu, hỏi và kết thúc.",
            "Complete the greeting, introduction, question and closing.",
            "完成问候、介绍、询问和结束。",
          ],
          [
            "Phân biệt bản điệu nǐ hǎo với nối âm ní hǎo; đọc nhẹ xie trong 谢谢.",
            "Distinguish citation nǐ hǎo from connected ní hǎo; keep the second xie in 谢谢 light.",
            "区分nǐ hǎo本调和ní hǎo连读；谢谢的第二个xie读轻声。",
          ],
        ),
      ],
      review: [
        [
          "Che Pinyin và đọc lại 我叫…; nghe bốn thanh rồi nhận ra đường âm cao khác nhau.",
          "Hide Pinyin and reread 我叫…; listen to the four different pitch contours.",
          "遮住拼音再读我叫……，听四声并辨认调型差别。",
        ],
        [
          "Ngày mai chào một nhân vật khác, đổi tên và giữ đúng vị trí 吗.",
          "Tomorrow greet a different character, change the name and retain final 吗.",
          "明天向另一个人物问好，换姓名并保持吗的位置正确。",
        ],
      ],
    },
    {
      title: [
        "Nét viết, bộ phận và đồ vật",
        "Strokes, components and objects",
        "笔画、部件与物品",
      ],
      text: "安：老师，这是什么字？老师：这是‘人’，有两笔。安：‘口’呢？老师：有三笔，先写左边，再写上面和右边，最后写下面。安：‘日’和‘目’一样吗？老师：不一样，里面的横画不同。安：这个字有口，那个字有木。老师：对，部首能帮你查字，不一定能告诉你整个字的意思。安：我先看，再写。",
      translation: [
        "An hỏi đây là chữ gì. Cô giải thích 人 có hai nét; 口 có ba nét: nét bên trái, nét ngang liền dọc phải, rồi nét đáy. 日 và 目 khác số nét ngang bên trong. An nhận ra các bộ phận 口 và 木. Cô nói bộ thủ giúp tra chữ nhưng không nhất thiết cho biết toàn bộ nghĩa. An sẽ xem rồi viết.",
        "An asks about characters. 人 has two strokes and 口 has three: the left stroke, the joined top-and-right stroke, then the bottom. 日 and 目 differ in their internal horizontal strokes. An notices 口 and 木 components. Radicals help dictionary lookup but do not necessarily reveal a whole character's meaning. An watches before writing.",
        "安学习人、口、日、目的笔画和结构。老师说明口的上边与右边连成一笔，也提醒部首可用于查字，但不能机械地推断整个字的意思。安决定先观察，再练习书写。",
      ],
      objectives: [
        [
          "Tách một nét liên tục khỏi bộ phận gồm nhiều nét.",
          "Distinguish a continuous stroke from a multi-stroke component.",
          "区分一笔连续笔画与多笔部件。",
        ],
        [
          "Dùng 这/那/什么 để hỏi tên chữ và đồ vật.",
          "Ask about characters and objects with 这, 那 and 什么.",
          "用这、那、什么询问汉字和物品。",
        ],
      ],
      points: [
        point(
          ["Nét và bộ thủ", "Strokes and radicals", "笔画与部首"],
          [
            "Một 笔画 được viết trong một lần hạ bút và có thể đổi hướng như nét ngang-gập của 口. 人 có 2 nét, 口 3, 日 4, 目 5. 部首 dùng phân loại tra từ điển; không phải mọi bộ phận đều dự báo nghĩa. Xem mẫu động để học thứ tự riêng từng chữ.",
            "A 笔画 is a continuous pen movement that may turn, as in 口's joined top-and-right stroke. 人 has 2 strokes, 口 3, 日 4 and 目 5. A 部首 is a dictionary indexing component; it does not reliably predict a whole meaning. Use each character's animation.",
            "一笔是不抬笔的连续运动，可以转折，如口的横折。人两笔、口三笔、日四笔、目五笔。部首用于字典分类，不能只看部件就断定整字意义；要观察各字的笔顺。",
          ],
          [
            [
              "人有两笔。",
              "Rén yǒu liǎng bǐ.",
              "Chữ 人 có hai nét.",
              "人 has two strokes.",
              "说明人的笔画数量。",
            ],
            [
              "口有三笔。",
              "Kǒu yǒu sān bǐ.",
              "Chữ 口 có ba nét.",
              "口 has three strokes.",
              "口的横折算一笔。",
            ],
          ],
        ),
        point(
          ["Hỏi vật ở gần và xa", "Near and far references", "指示与询问"],
          [
            "这 chỉ vật gần, 那 chỉ vật xa hoặc đã nhắc. 这是什么字？ giữ thứ tự ‘đây + là + chữ gì’, không thêm 吗 vì 什么 đã là từ hỏi. Trả lời bằng 这是…; dùng 这个字 khi cần danh từ ‘chữ này’. Thông thường hỏi vật không dùng đảo động từ.",
            "这 points nearby; 那 points farther away or to something already mentioned. 这是什么字？ keeps statement order and does not add 吗 because 什么 already requests information. Answer with 这是…; 这个字 means this character. Do not invert the verb to form these questions.",
            "这指近处，那指远处或已提到的对象。这是什么字？保持陈述语序，什么已经表示询问，不再加吗。回答可说这是……；这个字表示特定的一个字。",
          ],
          [
            [
              "这是什么字？",
              "Zhè shì shénme zì?",
              "Đây là chữ gì?",
              "What character is this?",
              "询问眼前汉字。",
            ],
            [
              "那是一本书。",
              "Nà shì yī běn shū.",
              "Kia là một quyển sách.",
              "That is a book.",
              "介绍远处的物品。",
            ],
          ],
        ),
      ],
      vocabulary: vocab(
        "字|zì|chữ|character|书写单位;人|rén|người|person|人类个体;口|kǒu|miệng|mouth|嘴的书面称呼;日|rì|ngày hoặc mặt trời|day or sun|日期或太阳;目|mù|mắt|eye|眼睛的书面称呼;木|mù|gỗ|wood|树木或木材;笔|bǐ|bút hoặc nét|pen or stroke|书写工具或笔画单位;这|zhè|đây|this|指近处;那|nà|kia|that|指远处;什么|shénme|cái gì|what|询问事物;里面|lǐmiàn|bên trong|inside|内部位置;最后|zuìhòu|cuối cùng|finally|顺序的末尾",
      ),
      questions: [
        choice(
          "‘人’有几笔？",
          ["两笔", "三笔", "五笔"],
          "两笔",
          "老师说明人有两笔。",
        ),
        choice(
          "写‘口’时，最后写哪里？",
          ["下面", "左边", "上面和右边"],
          "下面",
          "先左，再横折，最后封底。",
        ),
        choice(
          "老师怎样解释部首的作用？",
          ["能帮查字", "一定说明全部意思", "不用学习笔顺"],
          "能帮查字",
          "部首帮助查字，但不一定表示全字意义。",
        ),
        choice(
          "填空：这___什么字？",
          ["是", "吗", "你"],
          "是",
          "这是…是判断句的基本结构。",
        ),
        choice(
          "选择正确的问题。",
          ["这是什么字？", "这什么字是吗？", "这是什么字吗？"],
          "这是什么字？",
          "什么问句一般不再加吗。",
        ),
        choice(
          "哪一句说眼前的字？",
          ["这个字", "那个字", "最后一个人"],
          "这个字",
          "这表示近处的对象。",
        ),
        typing("补全：我先看，___写。", "再", "先…再…表示动作顺序。"),
      ],
      pronunciation: [
        pron("字；日", "zì; rì", [
          "z và r không đọc theo tên chữ cái tiếng Anh. z có chỗ cản khí về phía trước hơn; r có hình lưỡi và ma sát khác. Nghe, quan sát và so sánh mẫu, không ép đầu lưỡi bất động.",
          "z and r are not English letter names. Compare z's more forward constriction with r's different tongue shaping and friction. Follow the demonstration without forcing a fixed tongue position.",
          "z和r不是英文字母名称。比较z较靠前的阻碍与r不同的舌形和摩擦，跟随示范，不要强迫舌尖固定不动。",
        ]),
        pron("木；目", "mù; mù", [
          "木 và 目 cùng âm và thanh; chỉ nghe không đủ chọn chữ. Học mù cùng nghĩa trong câu và hình chữ. Cả hai thanh 4 khi đọc riêng đều đi xuống từ độ cao tương đối.",
          "木 and 目 share a syllable and tone, so sound alone cannot select the character. Learn mù with context and shape; both citation tones fall from a relatively high pitch.",
          "木与目同音同调，不能只凭声音认字。把mù与语境、字形一起学，单读第四声从较高处下降。",
        ]),
      ],
      tasks: [
        task(
          "writing",
          [
            "Viết ba câu nêu số nét của 人、口、日 rồi hỏi về một chữ mới; luyện bằng đúng nét gập của 口.",
            "Give the stroke counts of 人, 口 and 日 in three sentences, then ask about a new character; practise 口's joined turning stroke.",
            "写三句介绍人、口、日的笔画数，再询问新字；练写口的横折。",
          ],
          "人有两笔，口有三笔，日有四笔。这是什么字？我先看笔顺，再写这个字。",
          [
            "Nêu đúng ba số nét và một câu hỏi.",
            "Give three correct stroke counts and a question.",
            "三个笔画数正确，并有一个问句。",
          ],
          [
            "Dùng 有 và 这是什么字；không thêm 吗 sau 什么.",
            "Use 有 and 这是什么字 without adding 吗.",
            "使用有和这是什么字，不在什么问句后加吗。",
          ],
        ),
        task(
          "speaking",
          [
            "Giải thích cho bạn vì sao 口 có ba nét và 日 khác 目.",
            "Explain why 口 has three strokes and how 日 differs from 目.",
            "向同伴解释口为什么是三笔，日与目有什么不同。",
          ],
          "口有三笔。先写左边，再写上面和右边，最后写下面。日和目里面的横画不一样。",
          [
            "Giải thích nét gập liền và khác biệt nét bên trong.",
            "Explain the joined turning stroke and internal difference.",
            "说明横折相连和内部横画的差别。",
          ],
          [
            "Dùng 先…再…最后 để sắp xếp hướng dẫn.",
            "Organize instructions with 先…再…最后.",
            "用先……再……最后组织说明。",
          ],
        ),
      ],
      review: [
        [
          "Viết 人、口、日、目 từ trí nhớ, rồi đối chiếu từng nét với mẫu động.",
          "Write 人, 口, 日 and 目 from memory, then compare each stroke with the animation.",
          "默写人、口、日、目，再逐笔对照动画。",
        ],
        [
          "Hỏi 这是什么？ với ba vật mới; không đoán toàn bộ nghĩa chữ chỉ từ bộ thủ.",
          "Ask 这是什么？ about three new objects; avoid inferring whole meanings from radicals alone.",
          "对三个新物品问这是什么，不只凭部首猜整字意义。",
        ],
      ],
    },
    {
      title: ["Mình là ai?", "Who are we?", "我们是谁"],
      text: "安：你好，我是越南人，也是新学生。你是老师吗？林：我不是老师，我是学生。我叫林月，是中国人。安：你是我的同学吗？林：是，我们都是李老师的学生。安：你学习英语吗？林：我学习英语，也学习中文。安：很好，我学习中文。林：这是我的朋友，她叫小雨。她也是学生。安：小雨，你好，很高兴认识你。",
      translation: [
        "An là người Việt Nam và học viên mới. Lâm Nguyệt nói mình không phải giáo viên mà là học viên Trung Quốc. Họ đều học với cô Lý. Lâm học tiếng Anh và tiếng Trung, An học tiếng Trung. Lâm giới thiệu bạn Tiểu Vũ, cũng là học viên; An nói rất vui được làm quen.",
        "An is Vietnamese and a new student. Lin Yue is a Chinese student, not a teacher. They are both Teacher Li's students. Lin studies English and Chinese, while An studies Chinese. Lin introduces her friend Xiaoyu, also a student, and An says it is nice to meet her.",
        "安和林月介绍国籍与身份，确认两人都是李老师的学生。林月学习英语和中文，安学习中文。林月还介绍朋友小雨，安礼貌地向她问好。",
      ],
      objectives: [
        [
          "Giới thiệu quốc tịch, vai trò và người khác.",
          "Introduce nationality, role and another person.",
          "介绍国籍、身份与他人。",
        ],
        [
          "Tạo 是/不是/吗, đặt 也 và 都 đúng vị trí.",
          "Build 是/不是/吗 sentences and position 也 and 都.",
          "掌握是、不是、吗以及也、都的位置。",
        ],
      ],
      points: [
        point(
          ["Đại từ và 是", "Pronouns and 是", "代词与是字句"],
          [
            "我/你/他/她 là tôi/bạn/anh ấy/cô ấy. 我们 gồm người nói và một nhóm, có thể có hoặc không có người nghe. 是 nối chủ ngữ với danh từ chỉ thân phận và không chia theo người. Phủ định là 不是, hỏi có/không thêm 吗. Không chèn 是 trước động từ 学习.",
            "我/你/他/她 mean I/you/he/she. 我们 may include or exclude the listener. 是 links a subject to a noun identity without conjugation. Negate it with 不是 and ask with final 吗. Do not insert 是 before the ordinary verb 学习.",
            "我、你、他、她是人称代词；我们是否包括听话者取决于语境。是连接主语与身份名词，不随人称变化。用不是否定、句末吗提问，学习前不随意加是。",
          ],
          [
            [
              "她是学生。",
              "Tā shì xuésheng.",
              "Cô ấy là học viên.",
              "She is a student.",
              "说明她的身份。",
            ],
            [
              "我不是老师。",
              "Wǒ bù shì lǎoshī.",
              "Tôi không phải giáo viên.",
              "I am not a teacher.",
              "否定老师这一身份。",
            ],
          ],
        ),
        point(
          ["Cũng và đều", "Also and all", "也与都"],
          [
            "也 sau chủ ngữ, trước động từ, thêm thông tin cùng loại. 都 cũng trước động từ, chỉ mọi thành viên của nhóm được nhắc. 我们都是学生 chỉ ‘mọi người trong nhóm chúng tôi’. Khi dùng cả hai, đặt 也 trước 都: 我们也都是学生.",
            "也 follows the subject and precedes the verb to add similar information. 都 also precedes the verb and covers all members of the stated group. 我们都是学生 means each person in our group is a student. Combined, 也 comes before 都: 我们也都是学生.",
            "也在主语后、动词前增加同类信息；都在动词前表示已提到群体的全体。我们都是学生只指我们中的每个人。两者连用时可说我们也都是学生。",
          ],
          [
            [
              "我也学习中文。",
              "Wǒ yě xuéxí Zhōngwén.",
              "Tôi cũng học tiếng Trung.",
              "I also study Chinese.",
              "在学习前加也。",
            ],
            [
              "我们都是学生。",
              "Wǒmen dōu shì xuésheng.",
              "Chúng tôi đều là học viên.",
              "We are all students.",
              "都指我们中的每个人。",
            ],
          ],
        ),
      ],
      vocabulary: vocab(
        "是|shì|là|be|连接身份或类别;不是|bù shì|không phải|is not|否定身份;学生|xuésheng|học viên|student|学习的人;中国|Zhōngguó|Trung Quốc|China|国家名称;越南|Yuènán|Việt Nam|Vietnam|国家名称;中文|Zhōngwén|tiếng Trung|Chinese|汉语及其文字;英语|Yīngyǔ|tiếng Anh|English|一种语言;同学|tóngxué|bạn học|classmate|一起学习的人;朋友|péngyou|bạn|friend|有友好关系的人;我们|wǒmen|chúng tôi hoặc chúng ta|we|说话者所在群体;也|yě|cũng|also|增加同类信息;都|dōu|đều|all|所指群体的全体",
      ),
      questions: [
        choice(
          "林月是老师吗？",
          ["不是，她是学生", "是，她是老师", "她没有名字"],
          "不是，她是学生",
          "林月说我不是老师，我是学生。",
        ),
        choice(
          "安学习什么？",
          ["中文", "只有英语", "中文和日语"],
          "中文",
          "安说我学习中文。",
        ),
        choice(
          "小雨是谁？",
          ["林月的朋友", "安的老师", "李老师的妈妈"],
          "林月的朋友",
          "林月说这是我的朋友，她叫小雨。",
        ),
        choice(
          "填空：我___老师，我是学生。",
          ["不是", "不有", "吗"],
          "不是",
          "身份判断用不是否定。",
        ),
        choice(
          "哪一句正确？",
          ["我也学习中文。", "我学习也中文。", "我是学习中文。"],
          "我也学习中文。",
          "也在学习前，学习前不加是。",
        ),
        choice(
          "‘我们都是学生’说明什么？",
          ["我们每个人都是学生", "只有我们可以学习", "我们都没有老师"],
          "我们每个人都是学生",
          "都限定已提到的我们这个群体。",
        ),
        typing("补全：你是老师___？", "吗", "是非问句在句末加吗。"),
      ],
      pronunciation: [
        pron("不是", "bù shì", [
          "Từ điển ghi bù shì; 不 trước thanh 4 shì thường chuyển thành bú. So sánh bản điệu và nối âm mà vẫn giữ Pinyin bản điệu trong từ vựng.",
          "Dictionary spelling is bù shì; 不 normally becomes bú before fourth-tone shì. Compare citation and connected forms while retaining citation-tone vocabulary spelling.",
          "词典标bù shì，不在第四声shì前通常变为bú。比较本调与连读，词汇仍保留本调拼写。",
        ]),
        pron("学生；朋友", "xuésheng; péngyou", [
          "sheng và you thường đọc thanh nhẹ. u trong xué là ü sau x dù không viết hai chấm. Nghe mẫu, tròn môi nhẹ để phân biệt ü với u, tránh đọc thành xua.",
          "sheng and you are commonly neutral-toned. The u in xué represents ü after x without the dots. Listen, gently round the lips and distinguish ü from u rather than reading xua.",
          "sheng和you常读轻声。xué里x后的u表示ü，省略两点；听示范并适度圆唇，区分ü与u，不读成xua。",
        ]),
      ],
      tasks: [
        task(
          "writing",
          [
            "Giới thiệu bạn và một người bạn: tên, quốc tịch, vai trò, ngôn ngữ học; bác bỏ một vai trò sai.",
            "Introduce yourself and a friend with names, nationalities, roles and languages; reject one incorrect role.",
            "介绍自己与朋友的姓名、国籍、身份和学习语言，并否定一个错误身份。",
          ],
          "我叫安，是越南人。我不是老师，我是学生。我的朋友是中国人。我们都学习中文。",
          [
            "Giới thiệu hai người và sửa một nhận định sai.",
            "Introduce two people and correct one false identity.",
            "介绍两个人并纠正一个错误身份。",
          ],
          [
            "Dùng 是/不是, đặt 也 hoặc 都 trước động từ.",
            "Use 是/不是 and place 也 or 都 before the verb.",
            "使用是、不是，把也或都放在动词前。",
          ],
        ),
        task(
          "speaking",
          [
            "Giới thiệu bạn học với cô giáo rồi hỏi cô có học tiếng Anh không.",
            "Introduce a classmate to a teacher and ask whether the teacher studies English.",
            "向老师介绍同学，再问老师是否学习英语。",
          ],
          "老师，这是我的同学林月。她是中国人，也是学生。我们都学习中文。老师，你学习英语吗？",
          [
            "Giới thiệu rõ vai trò người bạn và đặt một câu hỏi.",
            "Make the classmate's role clear and ask a question.",
            "清楚介绍同学身份并提出问题。",
          ],
          [
            "Không chèn 是 trước 学习; dùng 也 để thêm thông tin.",
            "Avoid 是 before 学习 and use 也 to add information.",
            "不在学习前误加是，用也增加信息。",
          ],
        ),
      ],
      review: [
        [
          "Thay 我 bằng 她/我们 trong ba câu, không chia động từ.",
          "Replace 我 with 她/我们 in three sentences without conjugating verbs.",
          "把三句中的我换成她或我们，保持动词形式。",
        ],
        [
          "Hỏi bằng 吗 rồi sửa câu trả lời sai với 不是.",
          "Ask a 吗 question and correct a false response with 不是.",
          "用吗提问，再用不是纠正错误回答。",
        ],
      ],
    },
    {
      title: [
        "Gia đình và đồ thuộc về ai",
        "Family and possession",
        "家人和物品归属",
      ],
      text: "林：安，这是你的照片吗？安：是，这是我的家。左边是我妈妈，右边是我爸爸。林：这个小孩是谁？安：他是我弟弟。他的书在桌子上。林：你姐姐呢？安：我没有姐姐，只有一个弟弟。林：这是谁的手机？安：是妈妈的，不是我的。她的手机是白色的。林：你们的猫很可爱。安：谢谢，它叫小白。",
      translation: [
        "Lâm hỏi ảnh của An. An giới thiệu mẹ bên trái, bố bên phải và em trai. Sách của em ở trên bàn. An không có chị gái, chỉ có một em trai. Điện thoại là của mẹ, không phải của An; điện thoại màu trắng. Lâm khen mèo dễ thương; mèo tên Tiểu Bạch.",
        "Lin asks about An's photograph. An identifies his mother on the left, father on the right and younger brother, whose book is on the table. An has no older sister, only a younger brother. The white phone belongs to his mother, not to him. Lin compliments their cat, Xiaobai.",
        "林月看安的家庭照片，认识他的父母和弟弟。安说明自己没有姐姐，也说明桌上的书和白色手机分别属于谁。两人最后谈到家里的猫小白。",
      ],
      objectives: [
        [
          "Giới thiệu người thân và hỏi ai sở hữu vật.",
          "Introduce relatives and ask who owns an object.",
          "介绍家人并询问物品归属。",
        ],
        [
          "Dùng 的, 没有 và hiểu khi lược bỏ danh từ đã biết.",
          "Use 的 and 没有 and understand an omitted known noun.",
          "使用的、没有并理解省略的已知名词。",
        ],
      ],
      points: [
        point(
          ["Từ sở hữu 的", "Possessive 的", "领属关系的的"],
          [
            "Người sở hữu đứng trước 的, đồ vật đứng sau: 妈妈的手机. Quan hệ thân thuộc có thể bỏ 的 trong 我妈妈; 我的妈妈 cũng dùng được. 是妈妈的 bỏ 手机 khi vật đã rõ. 的 không phải dấu số nhiều, và không được đảo thành 手机的妈妈 khi muốn nói điện thoại của mẹ.",
            "Put the owner before 的 and the object after it: 妈妈的手机. Close family relationships permit omission in 我妈妈, although 我的妈妈 is possible. 是妈妈的 omits 手机 when the object is clear. 的 does not mark plurality; reversing owner and object changes meaning.",
            "领有者在的前，物品在的后，如妈妈的手机。亲属关系中我妈妈可省略的，我的妈妈也可以。物品明确时是妈妈的可省略手机；的不表示复数，前后颠倒会改变意义。",
          ],
          [
            [
              "这是我弟弟的书。",
              "Zhè shì wǒ dìdi de shū.",
              "Đây là sách của em trai tôi.",
              "This is my younger brother's book.",
              "说明书的所有者。",
            ],
            [
              "这是谁的手机？",
              "Zhè shì shéi de shǒujī?",
              "Đây là điện thoại của ai?",
              "Whose phone is this?",
              "用谁的询问归属。",
            ],
          ],
        ),
        point(
          ["Không có và hỏi tiếp", "Absence and follow-up", "没有与追问呢"],
          [
            "没有 phủ định sở hữu hoặc tồn tại: 我没有姐姐; không nói 我不有姐姐. 呢 sau một chủ đề để hỏi tiếp dựa vào ngữ cảnh. 你姐姐呢？ có thể hỏi chị bạn đâu hoặc còn chị bạn thì sao. Đọc cả lượt lời trước khi chọn nghĩa.",
            "没有 negates existence or possession: 我没有姐姐, not 我不有姐姐. 呢 follows a topic in a context-dependent follow-up. 你姐姐呢？ can mean where is your sister or what about her. Read the preceding exchange to choose the meaning.",
            "没有否定存在或领有，说我没有姐姐，不说我不有姐姐。呢接话题表示承接追问，可问位置或情况，需要根据前文判断具体意思。",
          ],
          [
            [
              "我没有姐姐。",
              "Wǒ méiyǒu jiějie.",
              "Tôi không có chị gái.",
              "I do not have an older sister.",
              "否定有姐姐。",
            ],
            [
              "你的书呢？",
              "Nǐ de shū ne?",
              "Còn sách của bạn thì sao?",
              "What about your book?",
              "根据语境追问书的情况。",
            ],
          ],
        ),
      ],
      vocabulary: vocab(
        "照片|zhàopiàn|ảnh|photograph|拍摄的图像;家|jiā|gia đình hoặc nhà|family or home|家庭或住处;妈妈|māma|mẹ|mother|母亲的称呼;爸爸|bàba|bố|father|父亲的称呼;弟弟|dìdi|em trai|younger brother|年纪较小的男性兄弟;姐姐|jiějie|chị gái|older sister|年纪较大的女性姐妹;谁|shéi|ai|who|询问人;的|de|của|possessive particle|连接所属关系;手机|shǒujī|điện thoại di động|mobile phone|随身通信设备;书|shū|sách|book|供阅读的文字材料;没有|méiyǒu|không có|not have|否定有;猫|māo|mèo|cat|一种家养动物",
      ),
      questions: [
        choice(
          "照片左边是谁？",
          ["妈妈", "爸爸", "姐姐"],
          "妈妈",
          "安说左边是我妈妈。",
        ),
        choice(
          "安有姐姐吗？",
          ["没有", "有两个", "有一个"],
          "没有",
          "他只有一个弟弟，没有姐姐。",
        ),
        choice(
          "白色手机是谁的？",
          ["妈妈的", "安的", "弟弟的"],
          "妈妈的",
          "安说是妈妈的，不是我的。",
        ),
        choice(
          "填空：这是弟弟___书。",
          ["的", "吗", "谁"],
          "的",
          "弟弟的书表示书的所有者。",
        ),
        choice(
          "选择正确的否定句。",
          ["我没有姐姐。", "我不有姐姐。", "我有不姐姐。"],
          "我没有姐姐。",
          "有的否定用没有。",
        ),
        choice(
          "‘是妈妈的’为什么没有‘手机’？",
          ["手机在前文已经明确", "的等于手机", "妈妈不能有手机"],
          "手机在前文已经明确",
          "已知物品可省略，的仍表示所属。",
        ),
        typing("补全：这是谁___手机？", "的", "谁的手机询问所有者。"),
      ],
      pronunciation: [
        pron("弟弟；姐姐", "dìdi; jiějie", [
          "di và jie thứ hai thường là thanh nhẹ. j trong jiě không giống âm j tiếng Anh; nối hai âm tiết và rút ngắn âm thứ hai mà không nuốt âm.",
          "The second di and jie are commonly neutral-toned. The j in jiě differs from English j; connect the syllables, shortening rather than deleting the second.",
          "后一个di和jie常读轻声。jiě的j不是英语j；连读时缩短第二音，不能吞掉。",
        ]),
        pron("谁的；我的", "shéi de; wǒ de", [
          "de là từ chức năng đọc thanh nhẹ. 谁 thường đọc shéi, cũng có cách đọc shuí. Dùng shéi của bài và nhận ra cách đọc kia vẫn là cùng một từ.",
          "de is a neutral-tone function word. 谁 commonly has shéi and also shuí; use this lesson's shéi while recognizing the alternative as the same word.",
          "de读轻声。谁常读shéi，也有shuí读法；本课采用shéi，同时理解另一读法仍是同一个词。",
        ]),
      ],
      tasks: [
        task(
          "writing",
          [
            "Mô tả một gia đình thật hoặc tưởng tượng và hai đồ vật thuộc hai người khác nhau; nêu một quan hệ không có.",
            "Describe a real or imaginary family and objects belonging to two different people; name one absent relationship.",
            "介绍真实或虚构家庭、两个不同主人的物品，并说明没有哪位亲属。",
          ],
          "这是我的家。左边是妈妈，右边是爸爸。我有一个弟弟，没有姐姐。这是妈妈的手机，那是弟弟的书。",
          [
            "Nêu người thân, hai người sở hữu và một quan hệ không có.",
            "Identify relatives, two owners and one absent relationship.",
            "介绍亲属、两个领有者及一个没有的亲属关系。",
          ],
          [
            "Dùng 的 theo thứ tự sở hữu và 没有 phủ định 有.",
            "Order owner and object around 的 and negate 有 with 没有.",
            "的前后顺序正确，用没有否定有。",
          ],
        ),
        task(
          "speaking",
          [
            "Hỏi bạn về ảnh gia đình, một người trong ảnh và chủ điện thoại rồi nhận xét một chi tiết.",
            "Ask about a photograph, a person in it and the phone's owner, then comment on a detail.",
            "询问照片、照片里的人及手机主人，再评价一个细节。",
          ],
          "这是你的照片吗？这个小孩是谁？这是谁的手机？你的猫很可爱。谢谢你介绍自己的家。",
          [
            "Có ba câu hỏi và một nhận xét phù hợp.",
            "Ask three questions and make an appropriate comment.",
            "有三个问题和一个合适的评价。",
          ],
          [
            "Không thêm 吗 sau 谁/谁的; dùng 吗 cho câu xác nhận.",
            "Use 谁/谁的 without 吗 and reserve 吗 for confirmation.",
            "谁或谁的问句不加吗，确认问句才用吗。",
          ],
        ),
      ],
      review: [
        [
          "Đổi người sở hữu của ba vật, giữ thứ tự A的B.",
          "Change three owners while keeping A的B order.",
          "替换三件物品的主人，保持A的B顺序。",
        ],
        [
          "Che mẫu rồi hỏi 谁/谁的; trả lời với 有/没有.",
          "Hide the model, ask 谁/谁的 and answer using 有/没有.",
          "遮住范例，用谁或谁的提问，再用有或没有回答。",
        ],
      ],
    },
    {
      title: [
        "Số, ngày và giờ hẹn",
        "Numbers, dates and meeting times",
        "数字、日期与时间",
      ],
      text: "林：今天几月几号？安：十月三号，星期六。林：明天你有课吗？安：有，上午九点有中文课。林：下午呢？安：两点和朋友见面。林：你有几个朋友来？安：两个。我们三点去图书馆，五点回家。林：你的电话号码是多少？安：是一三八零二六五七九四零。林：我记一下，明天见！",
      translation: [
        "Hôm nay là ngày 3 tháng 10, thứ bảy. An có lớp tiếng Trung lúc 9 giờ sáng hôm sau, gặp hai người bạn lúc 2 giờ chiều, đến thư viện lúc 3 giờ và về nhà lúc 5 giờ. Lâm hỏi số điện thoại; An đọc từng chữ số 13802657940. Lâm ghi lại và hẹn ngày mai.",
        "It is Saturday, October 3. Tomorrow An has Chinese at nine in the morning, meets two friends at two in the afternoon, goes to the library at three and returns home at five. Lin asks for the phone number; An reads the digits 13802657940 individually. Lin notes it and says see you tomorrow.",
        "今天是十月三号星期六。安说明明天上午和下午的安排，包括上课、见两个朋友、去图书馆和回家。林月询问电话号码，安逐位读出，林月记下后约明天见。",
      ],
      objectives: [
        [
          "Đọc số điện thoại, ngày và giờ một cuộc hẹn.",
          "Read phone digits, dates and a meeting time.",
          "读电话号码、日期并说明约会时间。",
        ],
        [
          "Phân biệt 二/两 và 几/多少.",
          "Distinguish 二/两 and 几/多少.",
          "区分二、两以及几、多少。",
        ],
      ],
      points: [
        point(
          ["Số và lượng từ", "Numbers and classifiers", "数字与量词"],
          [
            "Đếm dãy số dùng 一、二、三; đọc số điện thoại từng chữ số, không ghép thành hàng triệu. Trước lượng từ thường dùng 两 cho hai: 两个朋友. 个 là lượng từ phổ biến nhưng không thay mọi lượng từ. 二 dùng trong số thứ tự và số ghép như 十二.",
            "Use 一、二、三 for counting and read a phone number digit by digit. Before classifiers, two usually becomes 两: 两个朋友. 个 is common but cannot replace every classifier. 二 remains in sequences and compounds such as 十二.",
            "按一、二、三数数，电话号码逐位读，不读成大数。量词前的二常用两，如两个朋友。个很常见，但不能代替所有量词；序数和十二等复合数保留二。",
          ],
          [
            [
              "两个朋友",
              "liǎng ge péngyou",
              "hai người bạn",
              "two friends",
              "数词两在量词个前。",
            ],
            [
              "十二点",
              "shí'èr diǎn",
              "mười hai giờ",
              "twelve o'clock",
              "复合数十二保留二。",
            ],
          ],
        ),
        point(
          [
            "Mốc ngày giờ và từ hỏi",
            "Dates, times and quantity questions",
            "日期、时间与数量问句",
          ],
          [
            "Nói ngày theo tháng rồi ngày: 十月三号; thời gian theo buổi rồi giờ: 下午两点. 几 hay dùng hỏi số nhỏ dự kiến: 几个朋友；多少 hỏi số lượng hoặc số điện thoại, không phải bảo đảm câu trả lời lớn. Đặt thời gian trước động từ hoặc ở đầu câu.",
            "State the month before the date and the time of day before the hour: 下午两点. 几 often asks for a small expected count; 多少 asks quantity or a number such as a phone number, without guaranteeing a large answer. Time normally precedes the verb or starts the sentence.",
            "日期先月后日，时间先时段后钟点，如下午两点。几常问预期较小的数量，多少可问数量或电话号码，不一定表示大数。时间一般在动词前或句首。",
          ],
          [
            [
              "明天上午九点有课。",
              "Míngtiān shàngwǔ jiǔ diǎn yǒu kè.",
              "Sáng mai chín giờ có lớp.",
              "There is class at nine tomorrow morning.",
              "时间在有课前。",
            ],
            [
              "你的电话号码是多少？",
              "Nǐ de diànhuà hàomǎ shì duōshao?",
              "Số điện thoại bạn là bao nhiêu?",
              "What is your phone number?",
              "用多少询问号码。",
            ],
          ],
        ),
      ],
      vocabulary: vocab(
        "今天|jīntiān|hôm nay|today|说话当天;明天|míngtiān|ngày mai|tomorrow|今天的下一天;月|yuè|tháng|month|日期单位;号|hào|ngày trong tháng|day of month|口语日期单位;星期六|xīngqīliù|thứ bảy|Saturday|一周中的一天;上午|shàngwǔ|buổi sáng|morning|中午以前;下午|xiàwǔ|buổi chiều|afternoon|中午以后;点|diǎn|giờ đúng|o'clock|钟点单位;两|liǎng|hai trước lượng từ|two before a classifier|常用于量词前;几个|jǐ ge|mấy|how many|询问较小数量;多少|duōshao|bao nhiêu|how many or much|询问数量;电话号码|diànhuà hàomǎ|số điện thoại|phone number|联系号码",
      ),
      questions: [
        choice(
          "今天是几月几号？",
          ["十月三号", "三月十号", "十月五号"],
          "十月三号",
          "对话开头给出十月三号。",
        ),
        choice(
          "安明天几点有中文课？",
          ["下午两点", "上午九点", "下午五点"],
          "上午九点",
          "上午九点上中文课，下午两点见朋友。",
        ),
        choice(
          "有几个朋友来见安？",
          ["一个", "三个", "两个"],
          "两个",
          "安说有两个朋友来。",
        ),
        choice(
          "填空：___个朋友。",
          ["两", "吗", "多少是"],
          "两",
          "两用在量词个前。",
        ),
        choice(
          "哪种日期顺序正确？",
          ["十月三号", "三号月十", "号三十月"],
          "十月三号",
          "月份在日期前。",
        ),
        choice(
          "电话号码应怎样读？",
          ["每位数字分别读", "只读最后三位", "必须读成一百多亿"],
          "每位数字分别读",
          "电话号码按位读，零也要读。",
        ),
        typing("补全：你的电话号码是___？", "多少", "多少在这里询问号码。"),
      ],
      pronunciation: [
        pron("二；两", "èr; liǎng", [
          "èr không có phụ âm đầu; liǎng kết thúc bằng âm mũi ng. Giữ đủ âm cuối và phân biệt với lián. Sự khác nhau 二/两 là lựa chọn từ theo ngữ cảnh, không chỉ phát âm.",
          "èr has no consonant initial; liǎng ends in ng. Retain that nasal ending and contrast it with lián. Choosing 二 or 两 is contextual vocabulary, not merely pronunciation.",
          "èr没有辅音声母，liǎng以ng收尾，要保留鼻音结尾并与lián区别。二和两的选择是语境用词，不只是读音差别。",
        ]),
        pron("一点；两点", "yī diǎn; liǎng diǎn", [
          "Pinyin từ điển ghi yī; trước thanh 3 diǎn, 一 trong một giờ thường nghe yì. 两点 gồm hai thanh 3 nên âm đầu thường lên khi nối. Đừng đổi cách viết mọi số 一 chỉ từ một ví dụ.",
          "Citation Pinyin uses yī; before third-tone diǎn, 一 usually sounds yì in one o'clock. 两点 has third-tone sandhi in connected speech. Do not respell every 一 from this single example.",
          "词典标yī，在一点的第三声diǎn前，一通常读yì。两点连读有三声变调；不要从一个例子推断所有一都同样变调。",
        ]),
      ],
      tasks: [
        task(
          "writing",
          [
            "Viết lịch ngày mai có ngày, ba mốc giờ và số người gặp.",
            "Write tomorrow's schedule with a date, three times and the number of people you will meet.",
            "写明天的日期、三个时间安排以及见面的人数。",
          ],
          "明天十月四号。上午九点我有中文课，下午两点见两个朋友，三点去图书馆，五点回家。",
          [
            "Nêu ngày và ít nhất ba mốc giờ nhất quán.",
            "State the date and at least three consistent times.",
            "说明日期及至少三个一致的时间。",
          ],
          [
            "Dùng 两个 và đặt buổi trước giờ, thời gian trước động từ.",
            "Use 两个 and put the time period before the hour and before the verb.",
            "使用两个，时段在钟点前，时间在动词前。",
          ],
        ),
        task(
          "speaking",
          [
            "Hỏi bạn ngày, giờ lớp và số điện thoại; đọc lại thông tin để xác nhận.",
            "Ask a friend for the date, class time and phone number; repeat the information to confirm.",
            "询问日期、上课时间和电话号码，再复述确认。",
          ],
          "今天几月几号？明天几点有课？你的电话号码是多少？好的，上午九点见，我记一下你的号码。",
          [
            "Hỏi ba loại thông tin và có lời xác nhận.",
            "Ask for three kinds of information and confirm them.",
            "询问三类信息并作确认。",
          ],
          [
            "Đọc số điện thoại từng chữ số, dùng 几 và 多少 phù hợp.",
            "Read phone digits individually and use 几 and 多少 appropriately.",
            "逐位读号码，恰当使用几和多少。",
          ],
        ),
      ],
      review: [
        [
          "Đọc ba số điện thoại mới và kiểm tra không bỏ số 0.",
          "Read three new phone numbers without omitting zeroes.",
          "读三个新电话号码，检查没有漏读零。",
        ],
        [
          "Đổi lịch sang một ngày khác, dùng 二 cho số ghép và 两 trước 个.",
          "Move the schedule to another date, using 二 in compound numbers and 两 before 个.",
          "把安排换到另一天，复合数用二，个前用两。",
        ],
      ],
    },
    {
      title: ["Có gì và ở đâu?", "What is there, and where?", "有什么，在哪里"],
      text: "安：图书馆在哪里？林：在学校里面，食堂旁边。安：学校有书店吗？林：有，书店在图书馆对面。安：我的书在哪里？林：在桌子上，手机下面。安：桌子下面有书吗？林：没有，只有一个包。安：谢谢。林：不客气。你住在哪里？安：我住在学校附近，家里有一张桌子和两把椅子。",
      translation: [
        "Thư viện nằm trong trường, bên cạnh nhà ăn. Trường có hiệu sách đối diện thư viện. Sách của An ở trên bàn, dưới điện thoại; dưới bàn chỉ có một chiếc túi. An sống gần trường. Ở nhà An có một bàn và hai ghế.",
        "The library is inside the school beside the dining hall, and the school has a bookshop opposite the library. An's book is on the table underneath the phone; only a bag is under the table. An lives near the school and has a table and two chairs at home.",
        "林月告诉安图书馆、食堂和书店的位置，又帮他找桌上的书。桌下没有书，只有一个包。安也介绍了住处在学校附近以及家里的桌椅。",
      ],
      objectives: [
        [
          "Phân biệt nói một nơi có vật với nói vật ở nơi nào.",
          "Distinguish existence at a place from locating a known object.",
          "区分某处有物与某物在某处。",
        ],
        [
          "Dùng 上/下/旁边/对面 và lượng từ 张/把.",
          "Use 上/下/旁边/对面 and classifiers 张/把.",
          "使用方位词和量词张、把。",
        ],
      ],
      points: [
        point(
          ["有 và 在", "Existence versus location", "有与在的区别"],
          [
            "Nơi + 有 + vật giới thiệu sự tồn tại: 学校有书店. Vật đã biết + 在 + nơi định vị: 书店在学校里面. Phủ định 有 là 没有; phủ định vị trí hiện tại dùng 不在. Không hoán đổi hai kiểu câu chỉ vì bản dịch đều có ‘ở’.",
            "Place + 有 + object introduces existence: 学校有书店. Known object + 在 + place locates it: 书店在学校里面. Negate 有 with 没有 and a current location with 不在. These patterns are not interchangeable.",
            "地点加有加物品介绍存在，如学校有书店；已知物品加在加地点表示位置，如书店在学校里面。有用没有否定，当前位置用不在否定，两种句式不能随意交换。",
          ],
          [
            [
              "桌子下面有一个包。",
              "Zhuōzi xiàmiàn yǒu yī ge bāo.",
              "Dưới bàn có một túi.",
              "There is a bag under the table.",
              "先说地点，再介绍包。",
            ],
            [
              "我的书在桌子上。",
              "Wǒ de shū zài zhuōzi shàng.",
              "Sách của tôi trên bàn.",
              "My book is on the table.",
              "先说已知的书，再说位置。",
            ],
          ],
        ),
        point(
          [
            "Từ vị trí và lượng từ",
            "Location words and classifiers",
            "方位词与量词",
          ],
          [
            "Đồ vật đứng trước từ vị trí: 桌子上, 手机下面. 旁边 là cạnh, 对面 là đối diện. Dùng 一张桌子, 两把椅子; 个 không phải lượng từ phù hợp cho mọi vật. 把 ở đây đếm ghế, chưa phải cấu trúc 把 của bài sau.",
            "The reference object precedes its location word: 桌子上, 手机下面. 旁边 means beside and 对面 opposite. Say 一张桌子 and 两把椅子; 个 is not universal. 把 here counts chairs and is distinct from the later 把 sentence construction.",
            "参照物在方位词前，如桌子上、手机下面。旁边表示邻近，对面表示相对的位置。说一张桌子、两把椅子，个不是通用替代词；这里把是量词，不是后续的把字句。",
          ],
          [
            [
              "食堂在图书馆旁边。",
              "Shítáng zài túshūguǎn pángbiān.",
              "Nhà ăn cạnh thư viện.",
              "The dining hall is beside the library.",
              "用旁边描述相邻位置。",
            ],
            [
              "家里有两把椅子。",
              "Jiā lǐ yǒu liǎng bǎ yǐzi.",
              "Nhà có hai chiếc ghế.",
              "There are two chairs at home.",
              "两与量词把搭配。",
            ],
          ],
        ),
      ],
      vocabulary: vocab(
        "学校|xuéxiào|trường|school|学习的地方;图书馆|túshūguǎn|thư viện|library|借阅图书的地方;食堂|shítáng|nhà ăn|dining hall|集中用餐的地方;书店|shūdiàn|hiệu sách|bookshop|卖书的商店;在|zài|ở|be located at|表示位置;哪里|nǎlǐ|ở đâu|where|询问地点;旁边|pángbiān|bên cạnh|beside|邻近的位置;对面|duìmiàn|đối diện|opposite|相对的位置;桌子|zhuōzi|bàn|table|放物品的家具;下面|xiàmiàn|bên dưới|underneath|较低的位置;椅子|yǐzi|ghế|chair|供人坐的家具;附近|fùjìn|gần đó|nearby|距离不远的地方",
      ),
      questions: [
        choice(
          "图书馆在哪里？",
          ["食堂旁边", "学校外面", "书店里面"],
          "食堂旁边",
          "图书馆在学校里面、食堂旁边。",
        ),
        choice(
          "安的书在哪里？",
          ["桌子下面", "桌子上手机下面", "包里面"],
          "桌子上手机下面",
          "两个位置词共同限定书的位置。",
        ),
        choice(
          "安家里有几把椅子？",
          ["一把", "三把", "两把"],
          "两把",
          "安说家里有两把椅子。",
        ),
        choice(
          "首次介绍桌下的包，哪句合适？",
          ["桌子下面有一个包。", "桌子在包下面有。", "一个包是桌子下面。"],
          "桌子下面有一个包。",
          "地点加有介绍新出现的物品。",
        ),
        choice(
          "填空：我的书___桌子上。",
          ["在", "有", "吗"],
          "在",
          "已知的书用在说明位置。",
        ),
        choice(
          "选择合适的量词。",
          ["两把椅子", "两本椅子", "两杯椅子"],
          "两把椅子",
          "椅子常与量词把搭配。",
        ),
        typing("补全：图书馆在___？", "哪里", "哪里询问地点。"),
      ],
      pronunciation: [
        pron("哪里；椅子", "nǎlǐ; yǐzi", [
          "哪里 có hai thanh 3, âm đầu thường lên khi nói nối. 子 trong 椅子 đọc nhẹ. So sánh bản điệu nǎlǐ với nối âm, nhưng không tự biến mọi thanh 3 trong câu thành thanh 2.",
          "哪里 contains third-tone sandhi, while 子 in 椅子 is neutral-toned. Compare citation nǎlǐ with connected pronunciation without turning every third tone in a sentence into tone 2.",
          "哪里连读有三声变调，椅子的子读轻声。比较nǎlǐ本调与连读，不要把句中所有第三声都改成第二声。",
        ]),
        pron("上；旁边", "shàng; pángbiān", [
          "shàng và páng kết thúc bằng ng; biān kết thúc bằng n. Giữ phần cuối nghe khác nhau, không thêm một âm g tách rời sau ng.",
          "shàng and páng end in ng, whereas biān ends in n. Keep the nasal endings distinct without adding a separate g syllable after ng.",
          "shàng、páng以ng收尾，biān以n收尾。区分鼻音结尾，不在ng后再加一个独立的g音。",
        ]),
      ],
      tasks: [
        task(
          "writing",
          [
            "Mô tả phòng bằng ba vật và vị trí; dùng cả câu tồn tại và câu định vị.",
            "Describe three room objects and their positions using both existence and location patterns.",
            "描述房间里的三件物品及位置，同时使用存在句和位置句。",
          ],
          "我的房间里有一张桌子和两把椅子。书在桌子上，包在桌子下面，手机在书旁边。",
          [
            "Có ba vật và vị trí phân biệt được.",
            "Give three objects with distinguishable positions.",
            "有三件物品及可辨认的位置。",
          ],
          [
            "Dùng 地点有物 và 物在地点, lượng từ đúng.",
            "Use 地点有物 and 物在地点 with suitable classifiers.",
            "正确使用地点有物、物在地点及合适的量词。",
          ],
        ),
        task(
          "speaking",
          [
            "Hỏi đường đến thư viện rồi hỏi vị trí một quyển sách bị thất lạc.",
            "Ask where the library is, then locate a misplaced book.",
            "询问图书馆的位置，再找一本暂时找不到的书。",
          ],
          "请问，图书馆在哪里？在食堂旁边吗？我的书在哪里？桌子下面有书吗？谢谢你的帮助。",
          [
            "Hỏi vị trí nơi chốn và đồ vật, kết thúc lịch sự.",
            "Ask about a place and an object and close politely.",
            "询问场所与物品的位置，礼貌结束。",
          ],
          [
            "Dùng 哪里 hỏi thông tin và 吗 xác nhận vị trí.",
            "Use 哪里 for information and 吗 to confirm a location.",
            "用哪里询问信息，用吗确认位置。",
          ],
        ),
      ],
      review: [
        [
          "Đổi vị trí ba vật rồi mô tả lại mà không nhìn mẫu.",
          "Move three objects and describe their positions without the model.",
          "移动三件物品，不看范例重新说明位置。",
        ],
        [
          "So sánh 桌上有书 với 书在桌上: đánh dấu thông tin mới và vật đã biết.",
          "Compare 桌上有书 and 书在桌上, marking new information and the known object.",
          "比较桌上有书和书在桌上，标出新信息与已知物品。",
        ],
      ],
    },
    {
      title: [
        "Hỏi rõ và nói không",
        "Clear questions and negation",
        "问清楚，说明否定",
      ],
      text: "林：你今天去学校吗？安：不去，今天没有课。林：你昨天去了吗？安：没有，昨天也没去。林：你想喝茶还是咖啡？安：喝茶，不喝咖啡。林：为什么？安：晚上喝咖啡，我睡不好。林：你什么时候学习？安：晚上七点。林：谁和你一起学？安：我的朋友。他住在附近，我们一起读书。",
      translation: [
        "Hôm nay An không đi trường vì không có lớp; hôm qua cũng chưa đi. An chọn trà thay vì cà phê vì uống cà phê tối thì ngủ không ngon. An học lúc 7 giờ tối cùng một người bạn sống gần đó. Lâm hỏi có/không, lựa chọn, lý do, thời gian và người cùng học.",
        "An is not going to school today because there is no class, and did not go yesterday either. He chooses tea rather than coffee because evening coffee disrupts his sleep. He studies at seven in the evening with a friend who lives nearby. Lin asks confirmation, choice, reason, time and companion questions.",
        "林月询问安今天和昨天是否去学校，又问饮料选择及原因。安说明自己不喝咖啡，晚上七点和住在附近的朋友一起学习。对话用了不同种类的问句。",
      ],
      objectives: [
        [
          "Dùng 不 cho thói quen, ý định và 没 cho việc chưa xảy ra.",
          "Use 不 for habits or intentions and 没 for non-occurrence.",
          "用不说明习惯或意愿，用没说明未发生的事情。",
        ],
        [
          "Hỏi lựa chọn, lý do, thời gian và người tham gia.",
          "Ask about choice, reasons, time and participants.",
          "询问选择、原因、时间及参与者。",
        ],
      ],
      points: [
        point(
          ["不 không phải 没", "不 versus 没", "不与没的区别"],
          [
            "不 thường phủ định thói quen, ý định hoặc trạng thái: 我不喝咖啡, 今天不去. 没(有) nói hành động không/chưa xảy ra: 昨天没去. Đây không chỉ là luật ‘hiện tại/quá khứ’; 明天不去 và 今天还没去 cũng đúng. 有 luôn phủ định bằng 没有.",
            "不 commonly negates habits, intentions or states: 我不喝咖啡, 今天不去. 没(有) says an action has not occurred: 昨天没去. This is not simply a present/past rule: 明天不去 and 今天还没去 are possible. Negate 有 with 没有.",
            "不常否定习惯、意愿或状态，如我不喝咖啡、今天不去；没或没有表示动作未发生，如昨天没去。这不是简单的现在和过去区别，明天不去、今天还没去也成立。有用没有否定。",
          ],
          [
            [
              "我不喝咖啡。",
              "Wǒ bù hē kāfēi.",
              "Tôi không uống cà phê.",
              "I do not drink coffee.",
              "说明习惯或选择。",
            ],
            [
              "我昨天没去学校。",
              "Wǒ zuótiān méi qù xuéxiào.",
              "Hôm qua tôi không đi trường.",
              "I did not go to school yesterday.",
              "说明昨天没有发生的动作。",
            ],
          ],
        ),
        point(
          [
            "Hỏi thông tin và lựa chọn",
            "Information and alternative questions",
            "疑问词与选择问句",
          ],
          [
            "什么/谁/什么时候/为什么 giữ vị trí của thông tin cần hỏi trong câu. Không thêm 吗 vào các câu ấy. Câu hỏi A还是B cho hai phương án để chọn; 或者 nối lựa chọn trong câu kể sẽ học tiếp. Có thể trả lời trực tiếp một phương án, không cần 是.",
            "什么/谁/什么时候/为什么 remain where the requested information belongs; do not add 吗. A还是B asks the listener to choose an alternative. 或者 will be used for alternatives in statements. Answer with the chosen option rather than automatically saying 是.",
            "什么、谁、什么时候、为什么放在所询问信息的位置，不再加吗。A还是B请对方选择，陈述句的选择常用或者。可直接回答选择的项目，不必说是。",
          ],
          [
            [
              "你什么时候学习？",
              "Nǐ shénme shíhou xuéxí?",
              "Bạn học khi nào?",
              "When do you study?",
              "时间疑问词在动词前。",
            ],
            [
              "你喝茶还是咖啡？",
              "Nǐ hē chá háishi kāfēi?",
              "Bạn uống trà hay cà phê?",
              "Would you like tea or coffee?",
              "用还是询问两种选择。",
            ],
          ],
        ),
      ],
      vocabulary: vocab(
        "昨天|zuótiān|hôm qua|yesterday|今天的前一天;不|bù|không|not|否定习惯意愿或状态;没|méi|đã không hoặc chưa|not have occurred|否定动作发生;课|kè|buổi học|class|教学活动;想|xiǎng|muốn|want|表达愿望;喝|hē|uống|drink|饮用液体;茶|chá|trà|tea|一种饮品;咖啡|kāfēi|cà phê|coffee|一种饮品;还是|háishi|hay trong câu hỏi|or in a question|询问选择;为什么|wèishénme|vì sao|why|询问原因;什么时候|shénme shíhou|khi nào|when|询问时间;一起|yīqǐ|cùng nhau|together|共同进行",
      ),
      questions: [
        choice(
          "安今天为什么不去学校？",
          ["没有课", "没有朋友", "没有学校"],
          "没有课",
          "他说今天没有课。",
        ),
        choice(
          "安选择哪种饮料？",
          ["咖啡", "茶", "牛奶"],
          "茶",
          "他喝茶，不喝咖啡。",
        ),
        choice(
          "安几点学习？",
          ["上午九点", "下午两点", "晚上七点"],
          "晚上七点",
          "对话中学习时间是晚上七点。",
        ),
        choice(
          "说明昨天没有去，填什么？我昨天___去。",
          ["没", "不有", "吗"],
          "没",
          "没表示动作没有发生，不是机械的过去时标记。",
        ),
        choice(
          "询问两种饮料选哪种，用什么？",
          ["还是", "都是", "有"],
          "还是",
          "还是连接问句中的选择项。",
        ),
        choice(
          "哪句询问时间？",
          ["你什么时候学习？", "你什么时候学习吗？", "你谁学习？"],
          "你什么时候学习？",
          "什么时候询问时间，通常不再加吗。",
        ),
        typing("补全：你喝茶___咖啡？", "还是", "问句中两种选择用还是。"),
      ],
      pronunciation: [
        pron("不去；不喝", "bù qù; bù hē", [
          "不 trước thanh 4 qù thường đọc bú, trước thanh 1 hē giữ bù. So sánh hai cụm thay vì đổi tất cả 不 thành thanh 2. Trong Pinyin từ vựng vẫn ghi bản điệu.",
          "不 normally becomes bú before fourth-tone qù but remains bù before first-tone hē. Compare the phrases rather than changing every 不 to tone 2; vocabulary retains citation tones.",
          "不在第四声qù前常读bú，在第一声hē前仍读bù。比较两种搭配，不把所有不都读第二声；词汇标本调。",
        ]),
        pron("茶；咖啡", "chá; kāfēi", [
          "ch của chá có bật khí rõ hơn zh; k của kā cũng bật khí. Dùng mẩu giấy nhẹ trước miệng để quan sát hơi như một gợi ý, không dùng sức bật quá mạnh hoặc xem đó là phép chấm phát âm.",
          "ch in chá has more aspiration than zh, and k in kā is also aspirated. A light paper near the mouth can help observe airflow, but do not overforce it or treat this as a pronunciation score.",
          "chá的ch比zh送气明显，kā的k也送气。可用轻纸片观察气流，但不要过度用力，也不能把纸片当作发音评分。",
        ]),
      ],
      tasks: [
        task(
          "writing",
          [
            "Nêu một thói quen, một việc chưa làm hôm qua và một lựa chọn ngày mai; kèm lý do.",
            "Describe a habit, something not done yesterday and a choice for tomorrow with a reason.",
            "写一个习惯、昨天未做的事和明天的选择，并说明理由。",
          ],
          "我不喝咖啡，晚上想喝茶。昨天我没去学校，今天没有课。明天我和朋友一起学习中文。",
          [
            "Phân biệt thói quen, việc chưa xảy ra và kế hoạch.",
            "Distinguish habit, non-occurrence and a plan.",
            "区分习惯、未发生动作和计划。",
          ],
          [
            "Chọn 不/没 đúng nghĩa, giữ 有 phủ định là 没有.",
            "Choose 不/没 by meaning and negate 有 with 没有.",
            "按意义选择不或没，用没有否定有。",
          ],
        ),
        task(
          "speaking",
          [
            "Hỏi bạn đồ uống, thời gian học, người cùng học và lý do một lựa chọn.",
            "Ask about a drink, study time, companion and reason for a choice.",
            "询问饮料、学习时间、同伴及选择原因。",
          ],
          "你喝茶还是咖啡？为什么？你什么时候学习中文？谁和你一起学习？好的，我们明天晚上见。",
          [
            "Có câu hỏi lựa chọn, thời gian, người và lý do.",
            "Ask about alternatives, time, a person and a reason.",
            "有选择、时间、人物和原因问句。",
          ],
          [
            "Không thêm 吗 sau từ hỏi; dùng 还是 cho lựa chọn hỏi.",
            "Avoid 吗 after information questions and use 还是 for alternatives.",
            "疑问词问句不加吗，选择问句用还是。",
          ],
        ),
      ],
      review: [
        [
          "Viết cặp 今天不去/今天还没去 và diễn giải khác biệt bằng ngôn ngữ của bạn.",
          "Compare 今天不去 and 今天还没去 and explain the difference in your own language.",
          "比较今天不去与今天还没去，用自己的话说明区别。",
        ],
        [
          "Đổi cả đồ uống lẫn giờ học trong hội thoại; không chỉ thay tên người.",
          "Change both the drink and study time, rather than merely replacing a name.",
          "同时改变饮料与学习时间，不只替换姓名。",
        ],
      ],
    },
    {
      title: [
        "Gọi món và kiểm tra giá",
        "Ordering and checking the price",
        "点餐与确认价格",
      ],
      text: "服务员：你好，你想吃什么？安：我要一碗面和一杯水。林：我要两份米饭，还有一盘青菜。服务员：面要辣的吗？安：不要辣的。林：我也不吃辣。服务员：好的，一共三十八元。安：这杯水多少钱？服务员：水免费。林：谢谢。安：请问，可以用手机付款吗？服务员：可以，请在这里扫。",
      translation: [
        "An gọi một bát mì và một cốc nước. Lâm gọi hai phần cơm, thêm một đĩa rau. Cả hai không ăn cay. Tổng giá là 38 tệ, nước miễn phí. An hỏi có thể thanh toán bằng điện thoại không; nhân viên đồng ý và chỉ chỗ quét.",
        "An orders a bowl of noodles and a cup of water. Lin orders two portions of rice and a plate of vegetables. Neither wants spicy food. The total is 38 yuan, with free water. An asks whether mobile payment is possible; the server agrees and indicates where to scan.",
        "安点面和水，林月点两份米饭及一盘青菜。服务员确认口味，两人都不吃辣。账单共三十八元，水免费，安再询问手机付款的方法。",
      ],
      objectives: [
        [
          "Gọi lượng món, yêu cầu khẩu vị và hỏi giá.",
          "Order quantities, specify a preference and ask the price.",
          "点餐、说明口味并询问价格。",
        ],
        [
          "Chọn 碗/杯/份/盘 và dùng 要/不要 lịch sự.",
          "Select 碗/杯/份/盘 and use 要/不要 politely.",
          "选择碗、杯、份、盘，并礼貌使用要与不要。",
        ],
      ],
      points: [
        point(
          ["Lượng từ gắn với món", "Food classifiers", "餐饮量词"],
          [
            "Dùng 碗 cho bát, 杯 cho cốc, 份 cho phần, 盘 cho đĩa: 一碗面、两份米饭. Món ăn có thể đi với các lượng từ khác theo cách phục vụ; không coi một danh từ chỉ có một lượng từ. Số + lượng từ đứng trước tên món.",
            "Use 碗 for bowls, 杯 for cups, 份 for portions and 盘 for plates: 一碗面、两份米饭. Serving style can change a food's classifier; a noun does not always have one exclusive classifier. Number and classifier precede the dish.",
            "碗表示碗装，杯表示杯装，份表示份数，盘表示盘装，如一碗面、两份米饭。量词随盛装方式变化，一个食物名词不只对应一个量词。数词与量词在菜名前。",
          ],
          [
            [
              "我要一碗面。",
              "Wǒ yào yī wǎn miàn.",
              "Tôi muốn một bát mì.",
              "I would like a bowl of noodles.",
              "用碗数面。",
            ],
            [
              "还有一盘青菜。",
              "Hái yǒu yī pán qīngcài.",
              "Thêm một đĩa rau.",
              "And a plate of vegetables.",
              "增加一个盘装菜。",
            ],
          ],
        ),
        point(
          ["Yêu cầu và xác nhận", "Requests and confirmation", "要求与确认"],
          [
            "我要… dùng trực tiếp khi gọi món; thêm 请 hoặc lời chào để giữ lịch sự. 不要辣的 nói không lấy món cay, 的 có thể thay danh từ đã rõ. 多少钱 hỏi giá, 一共 hỏi/tóm tổng tiền. 可以…吗？ hỏi khả năng hay sự cho phép, không chứng minh mọi cửa hàng đều nhận một cách thanh toán.",
            "我要… is a direct order; a greeting or 请 makes the exchange polite. 不要辣的 rejects the spicy option, with 的 replacing the understood noun. 多少钱 asks a price and 一共 states a total. 可以…吗？ asks possibility or permission, not a universal payment policy.",
            "点餐可说我要……，结合问候或请保持礼貌。不要辣的省略已知菜名。多少钱询问价格，一共总结总额。可以……吗询问可能性或许可，并非所有商店都接受同一种付款方式。",
          ],
          [
            [
              "这杯水多少钱？",
              "Zhè bēi shuǐ duōshao qián?",
              "Cốc nước này bao nhiêu tiền?",
              "How much is this water?",
              "询问具体饮品的价格。",
            ],
            [
              "可以用手机付款吗？",
              "Kěyǐ yòng shǒujī fùkuǎn ma?",
              "Có thể trả bằng điện thoại không?",
              "Can I pay by phone?",
              "询问付款方式是否可用。",
            ],
          ],
        ),
      ],
      vocabulary: vocab(
        "服务员|fúwùyuán|nhân viên phục vụ|server|提供餐饮服务的人;吃|chī|ăn|eat|食用食物;要|yào|muốn lấy|would like|表达要求;面|miàn|mì|noodles|一种面食;水|shuǐ|nước|water|饮用液体;米饭|mǐfàn|cơm|cooked rice|煮熟的大米;青菜|qīngcài|rau xanh|green vegetables|可食用的绿色蔬菜;辣|là|cay|spicy|刺激性口味;一共|yīgòng|tổng cộng|in total|合计数量;元|yuán|đơn vị tệ|yuan|货币单位;免费|miǎnfèi|miễn phí|free of charge|不收费用;付款|fùkuǎn|thanh toán|pay|支付费用",
      ),
      questions: [
        choice(
          "安点什么？",
          ["一碗面和一杯水", "两份米饭", "一杯咖啡"],
          "一碗面和一杯水",
          "安的点单与林月的不同。",
        ),
        choice(
          "两个人喜欢辣吗？",
          ["都喜欢", "都不吃辣", "只有安喜欢"],
          "都不吃辣",
          "安不要辣的，林月也不吃辣。",
        ),
        choice(
          "水多少钱？",
          ["八元", "三十八元", "免费"],
          "免费",
          "三十八元是总额，水不收费。",
        ),
        choice(
          "填空：两___米饭。",
          ["份", "杯", "本"],
          "份",
          "按份数点米饭用份。",
        ),
        choice(
          "询问付款是否可行，哪句合适？",
          ["可以用手机付款吗？", "手机多少付款？", "我是不付款手机。"],
          "可以用手机付款吗？",
          "可以…吗礼貌询问付款方法。",
        ),
        choice(
          "‘一共三十八元’是什么？",
          ["所有点餐的总价", "一杯水的价格", "每份米饭的价格"],
          "所有点餐的总价",
          "一共汇总总金额。",
        ),
        typing("补全：这杯水___钱？", "多少", "多少钱用于询问价格。"),
      ],
      pronunciation: [
        pron("一碗；一杯", "yī wǎn; yī bēi", [
          "Bản điệu 一 là yī. Trước thanh 3 wǎn và thanh 1 bēi thường nói yì. Nghe cả cụm với lượng từ, không đổi dấu trong mọi mục từ vựng.",
          "一 has citation yī but usually sounds yì before third-tone wǎn and first-tone bēi. Listen to the classifier phrase without respelling every vocabulary entry.",
          "一的本调是yī，在第三声wǎn和第一声bēi前通常读yì。听完整量词短语，不必改写每个词条。",
        ]),
        pron("可以；水", "kěyǐ; shuǐ", [
          "可以 nối hai thanh 3 thường có biến điệu đầu; 水 đọc riêng có thanh thấp rồi lên. Khi trong câu, thanh 3 thường không cần lên đầy đủ. Giữ độ rõ thay vì kéo dài quá mức.",
          "可以 has connected third-tone sandhi, whereas isolated 水 has a low-rising citation tone. In a sentence, third tone often lacks the full rise. Keep it clear rather than exaggeratedly long.",
          "可以连读有三声变调，水单读为低后升。句中第三声常不完整上升，应保持清楚而不是过度拉长。",
        ]),
      ],
      tasks: [
        task(
          "writing",
          [
            "Viết đơn gọi ba món với lượng từ, một yêu cầu khẩu vị và câu hỏi thanh toán.",
            "Write an order for three items with classifiers, a taste request and a payment question.",
            "写三项点单、相应量词、口味要求及付款问题。",
          ],
          "你好，我要一碗面、两份米饭和一盘青菜。不要辣的。请问，一共多少钱？可以用手机付款吗？",
          [
            "Có ba món, khẩu vị và yêu cầu xác nhận giá.",
            "Include three items, a taste preference and a price check.",
            "有三项餐品、口味要求和价格确认。",
          ],
          [
            "Lượng từ hợp kiểu phục vụ; 不要 không thay bằng 没要.",
            "Match classifiers to serving style and use 不要 rather than 没要 for a request.",
            "量词符合盛装方式，要求用不要而非没要。",
          ],
        ),
        task(
          "speaking",
          [
            "Đóng vai khách gọi món, sửa món cay thành không cay và hỏi giá nước.",
            "Role-play ordering, changing spicy to non-spicy and asking the water price.",
            "扮演顾客点餐，把辣的改成不辣的，并问水价。",
          ],
          "你好，我要一碗面和一杯水。面不要辣的，谢谢。这杯水多少钱？好的，请问在哪里付款？",
          [
            "Sửa yêu cầu rõ, không chỉ lặp danh sách món.",
            "Clearly revise the request rather than only listing dishes.",
            "明确修改口味要求，不只重复菜名。",
          ],
          [
            "Đọc lượng từ đủ âm và dùng 多少钱 đúng câu hỏi giá.",
            "Keep classifier syllables clear and use 多少钱 for price.",
            "量词音节完整，正确使用多少钱问价。",
          ],
        ),
      ],
      review: [
        [
          "Đổi lượng từ của một món theo bát, phần hoặc đĩa rồi giải thích khác biệt.",
          "Change a dish's classifier by bowl, portion or plate and explain why.",
          "根据碗、份、盘更换餐品量词并解释原因。",
        ],
        [
          "Lập đơn mới không dùng món trong mẫu, rồi kiểm tra câu hỏi giá.",
          "Make a new order with different dishes and check the price question.",
          "用不同菜名重新点单，再检查问价句。",
        ],
      ],
    },
    {
      title: [
        "Chỉ đường và hỏi cách làm",
        "Directions and asking how",
        "问路与说明方法",
      ],
      text: "安：请问，去车站怎么走？路人：从这里一直往前走，到红色的门左转。安：车站在左边吗？路人：不在。左转以后，再走五分钟，车站在右边，银行对面。安：我可以坐公共汽车去吗？路人：可以，可是走路也很近。安：谢谢，请再说一次，先往前走，再左转，对吗？路人：对。",
      translation: [
        "An hỏi đường đến trạm. Người qua đường bảo đi thẳng đến cổng đỏ, rẽ trái rồi đi thêm năm phút; trạm ở bên phải, đối diện ngân hàng. Có thể đi xe buýt nhưng đi bộ cũng gần. An nhắc lại hai bước đầu để kiểm tra và người kia xác nhận.",
        "An asks how to reach the station. A passerby says to go straight to the red gate, turn left and walk another five minutes. The station is on the right opposite the bank. A bus is possible, but walking is also convenient. An repeats the first steps and receives confirmation.",
        "路人用红门、方向和银行作参照，告诉安怎样去车站。安询问能否坐公交，也复述先往前、再左转的顺序，确认没有听错。",
      ],
      objectives: [
        [
          "Hiểu và nhắc lại chỉ đường nhiều bước.",
          "Understand and repeat multi-step directions.",
          "理解并复述多步骤路线。",
        ],
        [
          "Dùng 怎么, 从 và 往, phân biệt nơi đến với vị trí.",
          "Use 怎么, 从 and 往 and distinguish destination from location.",
          "使用怎么、从、往，区分目的地与位置。",
        ],
      ],
      points: [
        point(
          ["Hướng di chuyển", "Movement directions", "移动方向"],
          [
            "从 chỉ điểm bắt đầu, 往 chỉ hướng; 去 chỉ đi đến đích: 从这里往前走，去车站. 在 nói vị trí chứ không thay động từ đi. 左转/右转 là rẽ trái/phải. Dùng mốc nhận biết cụ thể và hỏi lại nếu không rõ, không suy ‘bên trái’ luôn là vị trí trạm cuối.",
            "从 marks the starting point, 往 the direction and 去 the destination: 从这里往前走，去车站. 在 states location, not movement. 左转/右转 mean turn left/right. Use identifiable landmarks and confirm unclear steps rather than treating a turn direction as the station's final location.",
            "从表示起点，往表示方向，去表示目的地，如从这里往前走，去车站。在说明位置，不表示移动。左转、右转表示转向，应结合清楚地标，不把转弯方向当成终点位置。",
          ],
          [
            [
              "从这里往前走。",
              "Cóng zhèlǐ wǎng qián zǒu.",
              "Đi về trước từ đây.",
              "Walk forward from here.",
              "从给起点，往给方向。",
            ],
            [
              "到红门左转。",
              "Dào hóng mén zuǒ zhuǎn.",
              "Đến cổng đỏ rẽ trái.",
              "Turn left at the red gate.",
              "用地标标记转弯位置。",
            ],
          ],
        ),
        point(
          ["Cách làm và thứ tự", "How and in what order", "方法与顺序"],
          [
            "怎么 trước động từ hỏi cách: 怎么走？怎么付款？ 先…再… nêu bước đầu rồi bước tiếp; 以后 chỉ sau một bước hoặc thời điểm. 对吗？ xác nhận lời nhắc lại. Ghi đủ hướng, mốc và số phút, vì chỉ nhớ tên đích chưa đủ dùng chỉ đường.",
            "怎么 precedes a verb to ask how: 怎么走？怎么付款？ 先…再… orders first and next steps, while 以后 means after a step or time. 对吗？ checks a repeated instruction. Retain direction, landmark and duration rather than just the destination name.",
            "怎么在动词前询问方法，如怎么走、怎么付款。先……再……表示步骤，之后可用以后。对吗确认复述的内容；应记住方向、地标和时间，不能只记目的地。",
          ],
          [
            [
              "先往前走，再左转。",
              "Xiān wǎng qián zǒu, zài zuǒ zhuǎn.",
              "Đi thẳng trước, rồi rẽ trái.",
              "First go straight, then turn left.",
              "先与再组织两步动作。",
            ],
            [
              "去车站怎么走？",
              "Qù chēzhàn zěnme zǒu?",
              "Đến trạm đi thế nào?",
              "How do I get to the station?",
              "询问到达车站的方法。",
            ],
          ],
        ),
      ],
      vocabulary: vocab(
        "请问|qǐngwèn|xin hỏi|excuse me may I ask|礼貌开始提问;车站|chēzhàn|trạm xe|station|乘车地点;怎么|zěnme|thế nào|how|询问方法;从|cóng|từ|from|表示起点;往|wǎng|về hướng|towards|表示方向;前|qián|trước|front|前方位置;走|zǒu|đi bộ|walk|步行移动;左转|zuǒ zhuǎn|rẽ trái|turn left|向左改变方向;右边|yòubiān|bên phải|right side|右侧位置;分钟|fēnzhōng|phút|minute|时间单位;银行|yínháng|ngân hàng|bank|办理金融业务的地方;公共汽车|gōnggòng qìchē|xe buýt|bus|公共交通车辆",
      ),
      questions: [
        choice(
          "在哪个地标左转？",
          ["红色的门", "银行门口", "车站里面"],
          "红色的门",
          "到红色的门左转，银行是终点附近的参照。",
        ),
        choice(
          "左转以后走多久？",
          ["五分钟", "五小时", "五天"],
          "五分钟",
          "路人说再走五分钟。",
        ),
        choice(
          "车站最终在路的哪边？",
          ["左边", "右边", "没有说明"],
          "右边",
          "左转是动作，车站在右边是终点位置。",
        ),
        choice(
          "填空：___这里往前走。",
          ["从", "有", "的"],
          "从",
          "从标记起点。",
        ),
        choice(
          "询问路线，用哪一句？",
          ["去车站怎么走？", "车站几走？", "车站怎么有？"],
          "去车站怎么走？",
          "怎么走询问行走方法与路线。",
        ),
        choice(
          "复述两步的顺序，哪句正确？",
          ["先往前走，再左转。", "先左转，再到红门。", "先回家，再往右走。"],
          "先往前走，再左转。",
          "顺序必须与原指路一致。",
        ),
        typing("补全：先往前走，___左转。", "再", "再连接下一步动作。"),
      ],
      pronunciation: [
        pron("左转；怎么", "zuǒ zhuǎn; zěnme", [
          "左转 gồm hai thanh 3 và thường nối âm đầu lên. z trong 左 và zh trong 转 có vị trí tạo âm khác, không chỉ khác độ mạnh. So sánh mẫu chậm, đừng cố uốn lưỡi quá mức.",
          "左转 has third-tone sandhi. The z in 左 and zh in 转 differ in articulation, not simply force. Compare slow models without overcurling the tongue.",
          "左转连读有三声变调。左的z与转的zh发音部位不同，不只是用力大小不同；慢听比较，不要过度卷舌。",
        ]),
        pron("银行", "yínháng", [
          "行 trong 银行 đọc háng, không phải xíng của ‘đi/được’. Nghe và học từ hai chữ như một đơn vị; ng cuối háng không thêm âm tiết.",
          "行 is háng in 银行, not xíng as in other meanings. Learn the two-character word as a unit and avoid adding a syllable after final ng.",
          "银行的行读háng，不是其他语境中的xíng。把双字词作为单位学习，háng的ng后不加音节。",
        ]),
      ],
      tasks: [
        task(
          "writing",
          [
            "Viết chỉ đường từ cổng đến thư viện có điểm xuất phát, mốc, rẽ và vị trí cuối.",
            "Write directions from a gate to a library with a starting point, landmark, turn and final position.",
            "写从门口到图书馆的路线，包括起点、地标、转弯和终点位置。",
          ],
          "从学校的门往前走，到食堂右转，再走三分钟。图书馆在左边，书店对面。请先看红色的门。",
          [
            "Người đọc phân biệt mốc rẽ và vị trí cuối.",
            "Make the turn landmark distinct from the final location.",
            "清楚区分转弯地标与终点位置。",
          ],
          [
            "Dùng 从/往 và 先/再, không thay 去 bằng 在.",
            "Use 从/往 and 先/再 without replacing 去 with 在.",
            "使用从、往、先、再，不把去误换成在。",
          ],
        ),
        task(
          "speaking",
          [
            "Hỏi đường đến trạm rồi nhắc lại các bước để xác nhận.",
            "Ask for directions to a station and repeat the steps to confirm.",
            "询问去车站的路线，再复述步骤确认。",
          ],
          "请问，去车站怎么走？先往前走，到红门左转，再走五分钟，车站在右边，对吗？谢谢！",
          [
            "Nhắc lại hướng, mốc và thời gian chính xác.",
            "Repeat the direction, landmark and duration accurately.",
            "准确复述方向、地标和时间。",
          ],
          [
            "Dùng 对吗 để kiểm tra, phân biệt 左转 và 右边.",
            "Confirm with 对吗 and distinguish 左转 from 右边.",
            "用对吗确认，区分左转与右边。",
          ],
        ),
      ],
      review: [
        [
          "Vẽ sơ đồ đơn giản từ lời chỉ đường rồi kiểm tra thứ tự các mốc.",
          "Sketch a simple map from the directions and check landmark order.",
          "根据指路画简图并核对地标顺序。",
        ],
        [
          "Đổi điểm đích và rẽ ngược lại; giải thích vì sao chỉ thay tên trạm là chưa đủ.",
          "Change the destination and turn direction, explaining why only changing the station name is insufficient.",
          "改变目的地与转向，说明为何不能只替换车站名。",
        ],
      ],
    },
    {
      title: ["Một ngày có kế hoạch", "A planned day", "安排好一天"],
      text: "安：我每天七点起床，先喝水，再吃早饭。八点去学校，上午学习中文。林：你中午在哪里吃饭？安：在食堂，常常和两个同学一起吃。林：下午做什么？安：三点去图书馆看书，五点回家。晚上我有时候写汉字，有时候听录音。林：周末也这样吗？安：不，周末我不去学校。我和朋友去公园，或者在家休息。",
      translation: [
        "An dậy lúc 7 giờ mỗi ngày, uống nước rồi ăn sáng, đến trường lúc 8 giờ và học tiếng Trung buổi sáng. An thường ăn trưa ở nhà ăn cùng hai bạn. Buổi chiều An đọc sách lúc 3 giờ, về lúc 5 giờ. Tối An có lúc viết chữ, có lúc nghe ghi âm. Cuối tuần không đi trường mà đến công viên với bạn hoặc nghỉ ở nhà.",
        "An gets up at seven, drinks water, eats breakfast and leaves for school at eight. He studies Chinese in the morning, often eats in the dining hall with two classmates, reads at three and goes home at five. Evenings vary between writing characters and listening to recordings. On weekends he skips school and either visits the park or rests at home.",
        "安介绍平日从起床、吃早饭、上课到读书和回家的安排。晚上有不同练习，周末则不去学校，改为与朋友去公园或在家休息。林月通过追问了解具体时间、地点和频率。",
      ],
      objectives: [
        [
          "Mô tả thói quen theo thời gian, địa điểm và tần suất.",
          "Describe routines with times, places and frequency.",
          "按时间、地点和频率介绍日常习惯。",
        ],
        [
          "Tổng hợp câu hỏi, phủ định, lượng từ và lựa chọn câu kể.",
          "Integrate questions, negation, classifiers and statement alternatives.",
          "综合运用问句、否定、量词与陈述句选择。",
        ],
      ],
      points: [
        point(
          [
            "Trật tự thời gian và tần suất",
            "Time and frequency order",
            "时间与频率语序",
          ],
          [
            "Thời gian đặt trước hành động: 我每天七点起床. 常常 và 有时候 đứng trước động từ; có thể đặt 有时候 ở đầu câu để nhấn hoàn cảnh. ‘每天’ không tự biến động từ thành thì hiện tại. Nêu mốc rõ để người nghe phân biệt lịch và thói quen.",
            "Time precedes the action: 我每天七点起床. 常常 and 有时候 precede the verb; 有时候 may also start the sentence. 每天 does not conjugate a verb into a present tense. Explicit times distinguish a schedule from a general habit.",
            "时间在动作前，如我每天七点起床。常常、有时候一般在动词前，有时候也可在句首。每天不是动词时态变化，应明确时间以区分日程与一般习惯。",
          ],
          [
            [
              "我常常在食堂吃饭。",
              "Wǒ chángcháng zài shítáng chīfàn.",
              "Tôi thường ăn ở nhà ăn.",
              "I often eat in the dining hall.",
              "频率和地点在吃饭前。",
            ],
            [
              "晚上有时候听录音。",
              "Wǎnshang yǒu shíhou tīng lùyīn.",
              "Tối có lúc nghe ghi âm.",
              "Sometimes I listen to recordings in the evening.",
              "表示非每天都有的活动。",
            ],
          ],
        ),
        point(
          [
            "Ở nơi nào làm gì và 或者",
            "Doing something somewhere and 或者",
            "地点状语与或者",
          ],
          [
            "在 + nơi + động từ nêu nơi làm việc: 在食堂吃饭. Nó khác 书在桌上 chỉ vị trí vật. 还是 hỏi chọn A hay B; 或者 nối phương án trong câu kể: 去公园或者在家休息. Tổng hợp thông tin thành một đoạn, không viết mười câu ‘我是…’ rời rạc.",
            "在 + place + verb locates an activity: 在食堂吃饭. This differs from 书在桌上, which locates an object. 还是 asks for an alternative; 或者 joins alternatives in a statement: 去公园或者在家休息. Link information into a paragraph instead of repeating isolated identity sentences.",
            "在加地点加动词说明活动地点，如在食堂吃饭，区别于书在桌上的物品位置。还是用于选择问句，或者连接陈述句中的选择，如去公园或者在家休息。应把信息连成段落而不是重复孤立身份句。",
          ],
          [
            [
              "我在家写汉字。",
              "Wǒ zài jiā xiě Hànzì.",
              "Tôi viết chữ Hán ở nhà.",
              "I write characters at home.",
              "在家修饰写的地点。",
            ],
            [
              "我去公园或者在家休息。",
              "Wǒ qù gōngyuán huòzhě zài jiā xiūxi.",
              "Tôi đi công viên hoặc nghỉ ở nhà.",
              "I go to the park or rest at home.",
              "陈述两种可能安排。",
            ],
          ],
        ),
      ],
      vocabulary: vocab(
        "每天|měitiān|mỗi ngày|every day|每一日;起床|qǐchuáng|thức dậy|get up|起身离开床;早饭|zǎofàn|bữa sáng|breakfast|早晨的一餐;中午|zhōngwǔ|buổi trưa|noon|一天中间时段;常常|chángcháng|thường|often|发生频率较高;看书|kàn shū|đọc sách|read a book|阅读图书;回家|huí jiā|về nhà|go home|返回住处;汉字|Hànzì|chữ Hán|Chinese characters|记录汉语的文字;录音|lùyīn|bản ghi âm|recording|保存的声音;周末|zhōumò|cuối tuần|weekend|一周结束时段;公园|gōngyuán|công viên|park|公共休闲场所;或者|huòzhě|hoặc trong câu kể|or in a statement|连接陈述中的选择",
      ),
      questions: [
        choice(
          "安每天几点起床？",
          ["七点", "八点", "九点"],
          "七点",
          "七点起床，八点去学校。",
        ),
        choice(
          "安常常和谁吃午饭？",
          ["李老师", "两个同学", "妈妈"],
          "两个同学",
          "安常和两个同学一起在食堂吃。",
        ),
        choice(
          "周末安一定去公园吗？",
          ["不一定，也可能在家休息", "一定去学校", "一定去公园"],
          "不一定，也可能在家休息",
          "或者列出两种可能，不说明每次固定选公园。",
        ),
        choice(
          "哪句的时间位置自然？",
          ["我每天七点起床。", "我起床七点每天。", "每天我起床吗七点。"],
          "我每天七点起床。",
          "时间通常在动作前。",
        ),
        choice(
          "陈述两种周末安排，选什么？",
          ["或者", "吗", "谁"],
          "或者",
          "或者连接陈述句选择，还是用于选择问句。",
        ),
        choice(
          "填空：我___家写汉字。",
          ["在", "有", "是"],
          "在",
          "在家说明写字地点。",
        ),
        typing("补全：我先喝水，___吃早饭。", "再", "先…再…表示行动的先后。"),
      ],
      pronunciation: [
        pron("起床；常常", "qǐchuáng; chángcháng", [
          "q và ch đều bật khí nhưng vị trí tạo âm khác. q đi với i/ü, ch với âm như chuáng. Nghe cả âm tiết để so sánh, không đọc q như tên chữ cái tiếng Anh.",
          "q and ch are both aspirated but differ in articulation. q combines with i/ü, whereas ch occurs in syllables such as chuáng. Compare whole syllables rather than English letter names.",
          "q与ch都送气但发音部位不同。q和i、ü相拼，ch可出现在chuáng里。比较完整音节，不读成英文字母名称。",
        ]),
        pron("或者；休息", "huòzhě; xiūxi", [
          "息 trong 休息 thường là thanh nhẹ; 者 trong 或者 ở đây giữ thanh 3 từ điển. Trong lời nói nối, thanh 3 có thể thấp mà không lên đủ. Dừng theo ý câu, không tách mọi chữ.",
          "息 in 休息 is commonly neutral-toned, while 者 in 或者 retains its citation third tone here. In connected speech third tone may stay low without a full rise. Pause by meaning, not after every character.",
          "休息的息常读轻声，或者的者在本课标第三声。连读中的第三声可能低而不完整上升，按意义停顿，不逐字断开。",
        ]),
      ],
      tasks: [
        task(
          "writing",
          [
            "Viết đoạn tổng hợp một ngày thường và cuối tuần: ba giờ, hai nơi, một người cùng làm, một phủ định và hai phương án.",
            "Write about a weekday and weekend with three times, two places, a companion, a negation and two alternatives.",
            "写平日与周末安排，包含三个时间、两个地点、一个同伴、一个否定和两种选择。",
          ],
          "我每天七点起床，八点去学校。中午在食堂和同学吃饭，三点在图书馆看书。周末我不去学校，和朋友去公园或者在家休息。",
          [
            "Đủ chi tiết thời gian, nơi, người và lựa chọn liên kết.",
            "Link the required times, places, companion and choices.",
            "把所需时间、地点、同伴与选择连贯表达。",
          ],
          [
            "Thời gian/在地点 trước động từ; 不 phủ định thói quen và 或者 cho câu kể.",
            "Place time and 在地点 before verbs, negate habits with 不 and use 或者 in statements.",
            "时间和在地点在动词前，习惯用不否定，陈述选择用或者。",
          ],
        ),
        task(
          "speaking",
          [
            "Nói một phút về lịch của bạn, rồi tự hỏi và trả lời hai câu thông tin.",
            "Speak for a minute about your routine, then ask and answer two information questions.",
            "用约一分钟介绍日常安排，再自问自答两个信息问题。",
          ],
          "我七点起床，八点去学校。我常常在食堂吃饭。周末去哪里？我去公园。谁和我一起去？我的朋友。",
          [
            "Người nghe theo được chuỗi hoạt động và hai câu trả lời.",
            "Make the activity sequence and two answers easy to follow.",
            "活动顺序与两个回答容易理解。",
          ],
          [
            "Dùng từ hỏi phù hợp, không thêm 吗 sau 哪里 hoặc 谁.",
            "Use appropriate question words without adding 吗 after 哪里 or 谁.",
            "疑问词选择合适，哪里或谁问句后不加吗。",
          ],
        ),
      ],
      review: [
        [
          "Che bài và tự tạo lịch khác; kiểm tra 我是 không đứng trước mọi động từ.",
          "Hide the reading and create a different schedule, checking that 我是 does not precede every verb.",
          "遮住课文写另一份安排，检查没有在每个动词前加我是。",
        ],
        [
          "Ôn một chữ bộ phận, hai số có lượng từ và ba câu hỏi; đánh dấu phần cần luyện lại.",
          "Review one character structure, two classifier numbers and three questions, marking weak areas.",
          "复习一个汉字结构、两个数量短语和三个问句，标出需再练的部分。",
        ],
      ],
    },
  ] satisfies Draft[]
).map(make);

export const lessons = initialLessons.map(withFullFoundationRendition);
