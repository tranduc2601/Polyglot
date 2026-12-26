import type { Course } from "../../../packages/contracts/index.js";
import type { ContentLesson, ContentQuestion } from "../content-types.js";
import { withFullSecondBandRendition } from "./zh-2-renditions.js";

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
  minLength: 35,
  maxLength: 200,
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
  const id = "zh-2-" + String(index + 1).padStart(2, "0");
  return {
    id,
    courseId: "zh-2",
    title: l(draft.title),
    skill: "reading",
    level: 2,
    minutes: 30,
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
      band: "Chinese 2",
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
  id: "zh-2",
  language: "zh",
  title: l([
    "Tiếng Trung 2: trải nghiệm và lựa chọn",
    "Chinese 2: experiences and choices",
    "中文二级：经历与选择",
  ]),
  description: l([
    "Dùng thể, so sánh và động từ tình thái để xử lý du lịch, mua sắm, sức khỏe và kế hoạch.",
    "Use aspect, comparison and modal verbs in travel, shopping, health communication and planning.",
    "运用体、比较和情态动词交流旅行、购物、身体情况及计划。",
  ]),
  level: "Chinese 2",
  lessonCount: 10,
  script: "Simplified",
};
export const initialLessons: ContentLesson[] = (
  [
    {
      title: [
        "Hôm qua làm gì, giờ có gì đổi?",
        "Completed events and changed situations",
        "完成的事情与新的情况",
      ],
      text: "林：你昨天做了什么？安：上午我买了一本新书，下午去了图书馆。林：你看完了吗？安：还没有，只看了二十页。林：晚上呢？安：我给妈妈打了电话，可是没给弟弟打。他睡觉了。林：今天还去图书馆吗？安：不去了。现在下雨了，我想在家看书。林：你以前总在学校学习。安：对，现在家里也有桌子了，安静多了。我已经准备好水和笔，等雨停了再出门。林：那我们明天一起去。安：好，明天下午见。",
      translation: [
        "Hôm qua An mua sách sáng, đến thư viện chiều và chỉ đọc 20 trang, chưa đọc xong. Tối An gọi mẹ, không gọi em vì em đã ngủ. Hôm nay An không đi thư viện nữa: trời bắt đầu mưa, An muốn đọc tại nhà. Trước kia An thường học ở trường; giờ nhà có bàn và yên tĩnh hơn. An chuẩn bị nước, bút, chờ mưa tạnh rồi mới ra. Họ hẹn chiều mai.",
        "Yesterday An bought a book, visited the library and read twenty pages, without finishing it. He phoned his mother but not his sleeping brother. Today he will stay home because it has started raining. He previously studied at school, but now has a table at home and more quiet. He has prepared water and a pen and will wait for the rain to stop. They arrange to meet tomorrow afternoon.",
        "安回顾昨天买书、去图书馆、读二十页和打电话的经历，说明没有读完，也没给弟弟打电话。今天因下雨改变了安排。家里现在有桌子，安决定先在家读书，等雨停后再出门，并与林月约明天下午见。",
      ],
      objectives: [
        [
          "Phân biệt 了 sau động từ và 了 cuối câu báo tình huống mới.",
          "Distinguish verb-following 了 from final 了 marking a changed situation.",
          "区分动词后的了与表示新情况的句末了。",
        ],
        [
          "Nêu hành động đã hoàn thành, chưa hoàn thành và kế hoạch thay đổi.",
          "Describe completed, unfinished and changed plans.",
          "说明完成、未完成及改变后的安排。",
        ],
      ],
      points: [
        point(
          ["Hành động đã xảy ra", "Completed occurrence", "动作发生的了"],
          [
            "V + 了 trình bày một hành động như đã xảy ra hoặc trọn vẹn trong ngữ cảnh: 买了一本书. Đây không phải hậu tố thì quá khứ gắn vào mọi động từ. 没(有) phủ định xảy ra nên nói 没买, thường không giữ 了 sau động từ. 只看了二十页 không có nghĩa đã đọc hết sách.",
            "Verb + 了 presents an event as having occurred or as bounded in context: 买了一本书. It is not a past-tense suffix for every verb. 没(有) negates occurrence, normally removing this 了: 没买. 只看了二十页 does not mean the entire book was finished.",
            "动词加了把动作作为已发生或有界的事件来说明，如买了一本书，不是每个过去动词都要加的时态后缀。没或没有否定发生时一般去掉动词后了；只看了二十页不等于看完整本书。",
          ],
          [
            [
              "我买了一本书。",
              "Wǒ mǎi le yī běn shū.",
              "Tôi đã mua một quyển sách.",
              "I bought a book.",
              "说明买书已经发生。",
            ],
            [
              "我没给弟弟打电话。",
              "Wǒ méi gěi dìdi dǎ diànhuà.",
              "Tôi không gọi em trai.",
              "I did not phone my brother.",
              "没否定打电话这一事件。",
            ],
          ],
        ),
        point(
          ["Tình huống mới và chưa", "Change and not yet", "新情况与还没"],
          [
            "了 ở cuối câu có thể báo thay đổi: 下雨了, 家里有桌子了. 不去了 nói đổi quyết định từ đi sang không đi; khác 没去 nói chưa/không xảy ra. 还没有 trả lời ‘chưa’ cho việc chưa hoàn thành. 已经 và 还 giúp làm rõ giai đoạn chứ không thay toàn bộ vai trò của 了.",
            "Final 了 can signal a change: 下雨了, 家里有桌子了. 不去了 changes an intention from going to not going; 没去 instead describes non-occurrence. 还没有 means not yet. 已经 and 还 clarify stages without replacing all functions of 了.",
            "句末了可表示变化，如下雨了、家里有桌子了。不去了表示取消去的打算，没去说明动作未发生。还没有回答尚未完成；已经和还说明阶段，但不能代替了的所有作用。",
          ],
          [
            [
              "现在下雨了。",
              "Xiànzài xià yǔ le.",
              "Giờ trời mưa rồi.",
              "It has started raining now.",
              "报告新的天气情况。",
            ],
            [
              "我还没看完。",
              "Wǒ hái méi kàn wán.",
              "Tôi vẫn chưa đọc xong.",
              "I have not finished reading yet.",
              "还没说明仍未完成。",
            ],
          ],
        ),
      ],
      vocabulary: vocab(
        "买|mǎi|mua|buy|付钱取得物品;页|yè|trang|page|书的纸面单位;只|zhǐ|chỉ|only|限定范围;已经|yǐjīng|đã|already|表示事情已达到某阶段;还|hái|vẫn hoặc còn|still or yet|表示持续或未到阶段;打电话|dǎ diànhuà|gọi điện|phone|用电话联系;睡觉|shuìjiào|ngủ|sleep|进入睡眠;下雨|xià yǔ|mưa|rain|雨从空中落下;以前|yǐqián|trước kia|previously|过去的时间;安静|ānjìng|yên tĩnh|quiet|声音少且平静;准备|zhǔnbèi|chuẩn bị|prepare|事先安排;出门|chū mén|ra ngoài|go out|离开住处",
      ),
      questions: [
        choice(
          "安昨天读了多少页？",
          ["二十页", "一本书", "两百页"],
          "二十页",
          "他说只看了二十页，尚未看完。",
        ),
        choice(
          "为什么没给弟弟打电话？",
          ["弟弟睡觉了", "弟弟没有手机", "妈妈不让打"],
          "弟弟睡觉了",
          "正文说明弟弟已经睡了。",
        ),
        choice(
          "今天为什么改在家看书？",
          ["现在下雨了", "图书馆永远关门", "明天没有朋友"],
          "现在下雨了",
          "新的天气情况改变了今天的安排。",
        ),
        choice(
          "否定‘买了一本书’，哪句合适？",
          ["我没买书。", "我没买了书。", "我不是买书了。"],
          "我没买书。",
          "没否定动作发生，通常去掉动词后了。",
        ),
        choice(
          "‘不去了’在文中表示什么？",
          ["改了原来的打算", "去年从没去过", "昨天去了两次"],
          "改了原来的打算",
          "句末了表示决定改变。",
        ),
        choice(
          "‘只看了二十页’是否必然看完整本书？",
          ["不必然", "一定看完", "完全没看"],
          "不必然",
          "了表事件发生或界限，不自动表示完成全部内容。",
        ),
        typing(
          "补全：我___没看完。表示仍然没有完成。",
          "还",
          "还没说明事情尚未达到完成阶段。",
        ),
      ],
      pronunciation: [
        pron("了；看了", "le; kàn le", [
          "了 ở đây đọc nhẹ le, không phải liǎo của 了解. Giữ ranh giới 看了 và số trang; không nhấn le như từ mới quan trọng hơn thông tin chính.",
          "了 here is neutral-tone le, not liǎo as in 了解. Keep the following page count clear rather than stressing le more than the main information.",
          "这里了读轻声le，不是了解的liǎo。注意看了后面的页数，不把le重读得超过主要信息。",
        ]),
        pron("买；没买", "mǎi; méi mǎi", [
          "买 đọc riêng là thanh 3, nhưng sau méi trong câu có thể giữ phần thấp, không cần luôn kéo đủ đường xuống-lên. Không đổi méi thành bản điệu thanh 3 vì thấy chữ 没 gần 买.",
          "买 has citation tone 3 but can remain low in connected speech after méi without a full dip and rise. Do not change méi's citation tone merely because it precedes 买.",
          "买本调第三声，接在méi后连读时可保持低段，不必总做完整降升。不要因邻近买就改变没的本调。",
        ]),
      ],
      tasks: [
        task(
          "writing",
          [
            "Kể ba việc hôm qua, một việc chưa làm và một thay đổi hôm nay; dùng hai loại 了.",
            "Describe three events yesterday, one uncompleted action and a change today using both kinds of 了.",
            "写昨天三件事、一件未做的事和今天的新变化，使用两种了。",
          ],
          "昨天我买了一本书，去了图书馆，还给妈妈打了电话。我没看完这本书。今天下雨了，所以我不出门了，想在家继续读。",
          [
            "Tách hành động xảy ra khỏi thay đổi tình huống.",
            "Separate occurred events from a changed situation.",
            "区分已发生事件和情况变化。",
          ],
          [
            "Sau 没 không giữ 了 hành động; 还没 diễn tả chưa.",
            "Remove occurrence 了 after 没 and use 还没 for not yet.",
            "没后不用动作了，尚未完成用还没。",
          ],
        ),
        task(
          "speaking",
          [
            "Báo bạn biết bạn đọc đến đâu và vì sao đổi kế hoạch đến thư viện.",
            "Tell a friend how much you read and why your library plan changed.",
            "告诉朋友读到哪里，并解释为什么改变去图书馆的计划。",
          ],
          "我昨天看了二十页，还没看完。现在下雨了，今天不去图书馆了。我已经准备好水和笔，想在家学习，我们明天见。",
          [
            "Nêu tiến độ, tình huống mới và hẹn khác.",
            "State progress, the new situation and an alternative meeting.",
            "说明进度、新情况和另一个约定。",
          ],
          [
            "Giữ le nhẹ và phân biệt 没去 với 不去了.",
            "Keep le light and distinguish 没去 from 不去了.",
            "了读轻声，区分没去与不去了。",
          ],
        ),
      ],
      review: [
        [
          "Đối chiếu 昨天没去 và 今天不去了 bằng hai tình huống mới.",
          "Contrast 昨天没去 and 今天不去了 in two new situations.",
          "用两个新场景比较昨天没去和今天不去了。",
        ],
        [
          "Ghi lại một việc đã xảy ra nhưng chưa xong toàn bộ, tránh suy 了 luôn là ‘xong’.",
          "Describe an event that occurred without completing the whole task, avoiding the assumption that 了 always means finished.",
          "描述发生但未全部完成的任务，避免把了总理解成做完。",
        ],
      ],
    },
    {
      title: ["Đã từng thử chưa?", "Have you ever tried it?", "你试过吗"],
      text: "林：你去过北京吗？安：没去过，不过我去过上海。林：你在那里吃过什么？安：吃过小笼包，也喝过一种很香的茶。林：好吃吗？安：很好吃，但是第一次我不知道怎么吃，朋友教了我。林：你去过几次上海？安：两次。上次坐了火车，这次坐了飞机。林：我从来没坐过飞机，所以有一点紧张。安：我们可以先查机场的路线，提前到。林：好。我想试试，也想拍一些照片，回来以后给家人看。",
      translation: [
        "An chưa từng đến Bắc Kinh nhưng đã đến Thượng Hải hai lần, ăn tiểu long bao và uống trà thơm. Lần đầu An chưa biết ăn thế nào nên được bạn hướng dẫn. Lần trước An đi tàu hỏa, lần này đi máy bay. Lâm chưa từng đi máy bay nên hơi lo; họ có thể xem đường sân bay và đến sớm. Lâm muốn thử, chụp ảnh và cho gia đình xem sau chuyến đi.",
        "An has never visited Beijing but has visited Shanghai twice, trying soup dumplings and fragrant tea. A friend helped him learn how to eat them the first time. His previous trip was by train and this one by plane. Lin has never flown and feels nervous; An suggests checking the airport route and arriving early. Lin hopes to try flying and show photographs to her family afterward.",
        "安区分尚未去过的北京与两次上海经历，介绍吃小笼包和喝茶的体验。林月因从未坐飞机而紧张，两人商量先查机场路线、提前到达，并计划拍照后与家人分享。",
      ],
      objectives: [
        [
          "Hỏi và trả lời trải nghiệm bằng 过/没…过.",
          "Ask and answer about experience with 过/没…过.",
          "用过与没……过交流经历。",
        ],
        [
          "Phân biệt từng có trải nghiệm và kể một lần cụ thể.",
          "Distinguish experience from a specific completed occasion.",
          "区分曾有经历与叙述具体一次事件。",
        ],
      ],
      points: [
        point(
          ["Trải nghiệm 过", "Experiential 过", "表示经历的过"],
          [
            "V + 过 cho biết trước nay đã có trải nghiệm, không buộc xác định thời điểm: 去过上海. 没V过 nói chưa từng. Để nhấn chưa bao giờ, dùng 从来没V过. 过 không đảm bảo trải nghiệm tốt hay mới vừa xảy ra; nội dung khác phải đọc từ ngữ cảnh.",
            "Verb + 过 indicates prior experience without requiring a date: 去过上海. 没V过 means no such experience; 从来没V过 emphasizes never. 过 does not guarantee a positive experience or a recent event; obtain those details from context.",
            "动词加过表示有过经历，不必明确日期，如去过上海。没V过表示没有该经历，从来没V过强调从未。过不保证体验好，也不表示刚刚发生，其他细节应由语境判断。",
          ],
          [
            [
              "我去过上海。",
              "Wǒ qù guo Shànghǎi.",
              "Tôi từng đến Thượng Hải.",
              "I have been to Shanghai.",
              "说明曾有这一经历。",
            ],
            [
              "我没坐过飞机。",
              "Wǒ méi zuò guo fēijī.",
              "Tôi chưa từng đi máy bay.",
              "I have never travelled by plane.",
              "否定坐飞机的经历。",
            ],
          ],
        ),
        point(
          [
            "Một lần và bao nhiêu lần",
            "Specific occasions and counts",
            "具体事件与次数",
          ],
          [
            "上次坐了火车 kể hành động ở một chuyến xác định; 坐过火车 nêu trải nghiệm từng có. 次 đếm lần: 去过两次. 第一次 là lần thứ nhất, không dùng 两代替二 trong thứ tự. Khi hỏi trải nghiệm kèm số lần, giữ thông tin ấy riêng thay vì chỉ trả lời 是.",
            "上次坐了火车 describes a particular trip; 坐过火车 describes prior experience. 次 counts occasions: 去过两次. 第一次 means the first time; ordinal numbers retain 二 rather than 两. If a question asks about both experience and count, answer both rather than just 是.",
            "上次坐了火车讲一个确定旅程，坐过火车说明曾有体验。次计算次数，如去过两次；第一次表示顺序，序数中的二不用两替代。询问经历及次数时要分别提供信息，不只回答是。",
          ],
          [
            [
              "我去过两次。",
              "Wǒ qù guo liǎng cì.",
              "Tôi từng đi hai lần.",
              "I have been twice.",
              "给出经历次数。",
            ],
            [
              "上次我坐了火车。",
              "Shàng cì wǒ zuò le huǒchē.",
              "Lần trước tôi đi tàu hỏa.",
              "I took the train last time.",
              "叙述特定一次的交通方式。",
            ],
          ],
        ),
      ],
      vocabulary: vocab(
        "北京|Běijīng|Bắc Kinh|Beijing|城市名称;上海|Shànghǎi|Thượng Hải|Shanghai|城市名称;过|guo|từng sau động từ|experiential particle|表示过去的经历;小笼包|xiǎolóngbāo|bánh bao nhỏ hấp|soup dumplings|一种蒸制点心;第一次|dì yī cì|lần đầu|the first time|首次发生;次|cì|lần|occasion|计算次数;上次|shàng cì|lần trước|last time|前一次;火车|huǒchē|tàu hỏa|train|轨道交通工具;飞机|fēijī|máy bay|plane|航空交通工具;从来|cónglái|từ trước đến nay|ever or always|强调从过去到现在;紧张|jǐnzhāng|lo lắng|nervous|情绪不放松;机场|jīchǎng|sân bay|airport|飞机起降场所",
      ),
      questions: [
        choice(
          "安去过北京吗？",
          ["没去过", "去过两次", "昨天刚去"],
          "没去过",
          "他没去过北京，去过上海。",
        ),
        choice(
          "安去过几次上海？",
          ["一次", "两次", "三次"],
          "两次",
          "正文直接回答两次。",
        ),
        choice(
          "林月为什么紧张？",
          ["从来没坐过飞机", "没有照片", "不喜欢茶"],
          "从来没坐过飞机",
          "她对没有经历过的飞行感到紧张。",
        ),
        choice(
          "表达从未坐飞机，选择正确句子。",
          ["我从来没坐过飞机。", "我从来不坐了飞机。", "我没有是坐飞机。"],
          "我从来没坐过飞机。",
          "从来没V过强调没有经历。",
        ),
        choice(
          "‘上次坐了火车’与‘坐过火车’差别是什么？",
          ["前者说具体一次，后者说经历", "完全没有区别", "前者表示未来"],
          "前者说具体一次，后者说经历",
          "上次限定特定事件，过突出体验。",
        ),
        choice(
          "计算去上海的次数，用哪个量词？",
          ["次", "本", "杯"],
          "次",
          "次计算事件发生的次数。",
        ),
        typing(
          "补全：我没去___北京。表达没有经历。",
          "过",
          "没去过说明从未有这一经历。",
        ),
      ],
      pronunciation: [
        pron("去过；经过", "qù guo; jīngguò", [
          "过 làm trợ từ trải nghiệm thường đọc nhẹ guo; trong từ 经过 có thể đọc guò. Chọn theo từ và chức năng, không thấy cùng chữ là đọc cùng một thanh trong mọi câu.",
          "Experiential 过 is commonly light guo, while the lexical word 经过 has guò. Follow the word and function rather than assigning one tone to every occurrence of the character.",
          "经历助词过常读轻声guo，词语经过里的过读guò。根据词和功能选择，不把同一个字在所有句中读成同一声调。",
        ]),
        pron("火车；飞机", "huǒchē; fēijī", [
          "huǒ giữ âm tròn môi trong vận mẫu uo; fēi có âm đầu f là ma sát môi-răng. Chậm lại theo từng từ rồi nối câu, không chèn nguyên âm giữa h và uo.",
          "Keep the rounded uo final in huǒ; fēi begins with labiodental friction. Practise by word before connecting sentences without inserting an extra vowel between h and uo.",
          "huǒ保留uo的圆唇成分，fēi以唇齿摩擦音f开始。先按词慢读再连句，不在h与uo之间插入额外元音。",
        ]),
      ],
      tasks: [
        task(
          "writing",
          [
            "So sánh trải nghiệm của bạn và một người bạn: hai việc từng làm, một việc chưa từng, và một lần cụ thể.",
            "Compare your and a friend's experiences: two experienced activities, one never done and one specific occasion.",
            "比较自己与朋友的经历，写两项做过的事、一项没做过的事及一个具体事件。",
          ],
          "我去过上海，也坐过火车。我的朋友从来没坐过飞机，所以有一点紧张。上次我们坐了火车去旅行，这次想试试飞机。",
          [
            "Có trải nghiệm và sự kiện cụ thể khác nhau.",
            "Include both general experience and a distinct specific event.",
            "有一般经历，也有不同的具体事件。",
          ],
          [
            "Dùng 没V过 và 次; không coi 过 tự có nghĩa thành công.",
            "Use 没V过 and 次 without assuming 过 means success.",
            "使用没V过和次，不把过理解为成功。",
          ],
        ),
        task(
          "speaking",
          [
            "Phỏng vấn bạn về thành phố từng đến, món từng thử và số lần đi.",
            "Interview a friend about cities visited, foods tried and visit counts.",
            "采访朋友去过的城市、吃过的食物及旅行次数。",
          ],
          "你去过上海吗？去过几次？在那里吃过什么？我没去过北京，但去过上海。第一次朋友教我吃小笼包，真有意思。",
          [
            "Ba câu hỏi trải nghiệm, kèm một chia sẻ bản thân.",
            "Ask three experience questions and share one of your own.",
            "有三个经历问题和一项个人分享。",
          ],
          [
            "Đọc 过 trợ từ nhẹ; nêu rõ 次 khi nói số lần.",
            "Keep particle 过 light and state 次 for counts.",
            "助词过读轻声，表达次数时说清次。",
          ],
        ),
      ],
      review: [
        [
          "Viết hai câu về cùng một chuyến: câu trải nghiệm 过 và câu sự kiện 了.",
          "Write both a 过 experience sentence and a 了 event sentence about one trip.",
          "对同一次旅行分别写过的经历句和了的事件句。",
        ],
        [
          "Hỏi trải nghiệm chưa có của nhân vật mới, thêm gợi ý chuẩn bị thực tế.",
          "Ask a new character about an unfamiliar experience and suggest practical preparation.",
          "询问新人物没有的经历，再提出实际准备建议。",
        ],
      ],
    },
    {
      title: [
        "Đang làm gì, trạng thái ra sao?",
        "Ongoing actions and continuing states",
        "动作进行与状态持续",
      ],
      text: "安走进教室的时候，林月正在写作业。门开着，桌上放着一本词典。安：老师在哪里？林：她在办公室打电话。安：我想找她问一个问题。林：你先坐一会儿吧。我正在查这个词的意思。安：你听着音乐写作业吗？林：平时不听，今天外面太吵了，所以小声听一点。安：我可以关门吗？林：可以，但是窗户开着，屋里不会太热。过了一会儿，老师进来了，手里拿着两本书。她说：你们在讨论什么？安：我们在练习说话，也在等您。",
      translation: [
        "An vào lớp khi Lâm Nguyệt đang viết bài. Cửa mở, từ điển đặt trên bàn; cô giáo đang gọi điện ở văn phòng. An muốn hỏi cô nên ngồi chờ. Lâm tra nghĩa từ và bật nhạc nhỏ vì bên ngoài ồn, dù thường không nghe nhạc khi làm bài. An có thể đóng cửa; cửa sổ vẫn mở cho phòng không quá nóng. Cô bước vào cầm hai sách; họ đang luyện nói và đợi cô.",
        "An enters while Lin is doing homework. The door is open and a dictionary rests on the table; the teacher is on the phone in her office. An waits to ask a question. Lin is looking up a word and playing quiet music because outside is noisy, although she normally works without it. An may close the door while the window stays open. The teacher enters carrying two books and finds them practising speech and waiting.",
        "安进教室时，林月正在写作业、查词。门开着、桌上放着词典，老师则在办公室打电话。两人商量关门但保留开窗的状态。随后老师拿着两本书进来，发现他们正在讨论、练习并等待。",
      ],
      objectives: [
        [
          "Nói hành động đang diễn ra bằng 在/正在.",
          "Describe ongoing actions with 在/正在.",
          "用在或正在说明进行中的动作。",
        ],
        [
          "Dùng 着 cho trạng thái duy trì và hành động đi kèm.",
          "Use 着 for continuing states and accompanying actions.",
          "用着说明持续状态及伴随动作。",
        ],
      ],
      points: [
        point(
          ["Đang diễn ra", "Ongoing activity", "进行中的在"],
          [
            "在/正在 trước động từ chỉ hoạt động đang diễn ra: 正在写作业. Phân biệt với 在办公室 là vị trí; có thể kết hợp 她正在办公室打电话. Động từ trạng thái như 是/有 thường không dùng 正在 theo cách này. ‘Đang’ trong bản dịch không có nghĩa mọi câu phải thêm 着.",
            "在/正在 before a verb marks an ongoing activity: 正在写作业. Distinguish this from locative 在办公室; both can combine in 她正在办公室打电话. State verbs such as 是/有 normally do not take this progressive pattern. A translation containing 'ongoing' does not make 着 compulsory.",
            "在或正在置于动词前表示动作正在进行，如正在写作业。它不同于地点在办公室，两者可结合。是、有等状态动词通常不这样使用正在；不能因为译文有正在就给所有句子加着。",
          ],
          [
            [
              "她正在写作业。",
              "Tā zhèngzài xiě zuòyè.",
              "Cô ấy đang làm bài.",
              "She is doing homework.",
              "表示书写正在进行。",
            ],
            [
              "老师在办公室打电话。",
              "Lǎoshī zài bàngōngshì dǎ diànhuà.",
              "Cô đang gọi điện ở văn phòng.",
              "The teacher is on the phone in her office.",
              "地点在办公室修饰活动。",
            ],
          ],
        ),
        point(
          ["Trạng thái còn giữ", "Continuing state", "持续状态的着"],
          [
            "V + 着 thường giữ một trạng thái: 门开着, 手里拿着书. 听着音乐写作业 cho nghe nhạc là hoạt động đi kèm viết bài; động từ chính là 写. 着 không thay thế mọi 在 và không tự chỉ thì quá khứ. Với đồ vật đặt sẵn, nơi + 放着 + vật giới thiệu trạng thái ở đó.",
            "Verb + 着 often maintains a state: 门开着, 手里拿着书. 听着音乐写作业 makes listening the accompaniment to the main activity of writing. 着 neither replaces every 在 nor marks past tense. Place + 放着 + object introduces an object resting there.",
            "动词加着常表示保持的状态，如门开着、手里拿着书。听着音乐写作业把听音乐作为写作业的伴随活动。着不能替代所有在，也不表示过去时。地点加放着加物介绍物品放置的状态。",
          ],
          [
            [
              "门开着。",
              "Mén kāi zhe.",
              "Cửa đang mở.",
              "The door is open.",
              "说明门保持打开状态。",
            ],
            [
              "她拿着两本书。",
              "Tā ná zhe liǎng běn shū.",
              "Cô ấy đang cầm hai sách.",
              "She is holding two books.",
              "说明拿书的持续姿态。",
            ],
          ],
        ),
      ],
      vocabulary: vocab(
        "正在|zhèngzài|đang|currently|强调动作进行;作业|zuòyè|bài tập|homework|课后任务;开着|kāi zhe|để mở|remain open|保持打开状态;词典|cídiǎn|từ điển|dictionary|解释词语的书;办公室|bàngōngshì|văn phòng|office|处理工作事务的地方;问题|wèntí|câu hỏi hoặc vấn đề|question or problem|需解释或解决的事项;意思|yìsi|ý nghĩa|meaning|词句表达的内容;音乐|yīnyuè|âm nhạc|music|有节奏旋律的声音;吵|chǎo|ồn|noisy|声音扰人;窗户|chuānghu|cửa sổ|window|房间采光通风的开口;拿|ná|cầm|hold|用手持物;讨论|tǎolùn|thảo luận|discuss|交换意见",
      ),
      questions: [
        choice(
          "安进教室时林月在做什么？",
          ["写作业", "打电话", "睡觉"],
          "写作业",
          "她正在写作业，也在查词。",
        ),
        choice(
          "为什么今天小声听音乐？",
          ["外面太吵", "老师要求所有人听", "词典里有音乐"],
          "外面太吵",
          "正文给出噪音这一原因，不是日常习惯。",
        ),
        choice(
          "老师进来时手里有什么？",
          ["两本书", "一杯茶", "手机和包"],
          "两本书",
          "手里拿着两本书。",
        ),
        choice(
          "表示门保持打开，选择哪句？",
          ["门开着。", "门正在是。", "门开过吗了。"],
          "门开着。",
          "着说明持续状态。",
        ),
        choice(
          "填空：她___写作业。突出动作正在进行。",
          ["正在", "的", "已经是"],
          "正在",
          "正在置于动词前。",
        ),
        choice(
          "‘听着音乐写作业’的主要活动是什么？",
          ["写作业", "买音乐", "开门"],
          "写作业",
          "听音乐是伴随写作业的活动。",
        ),
        typing(
          "补全：桌上放___一本词典。",
          "着",
          "放着表示词典处于放置在桌上的状态。",
        ),
      ],
      pronunciation: [
        pron("着；正在", "zhe; zhèngzài", [
          "着 ở các câu này là trợ từ nhẹ zhe, không phải zháo trong 睡着. 正 và 在 là hai âm tiết có thanh 4; đừng nhầm zhèngzài là một âm kéo dài.",
          "着 is light zhe in these sentences, not zháo as in 睡着. 正 and 在 are two fourth-tone syllables; do not merge zhèngzài into one prolonged syllable.",
          "这里着是轻声zhe，不是睡着的zháo。正在是两个第四声音节，不要合成一个长音。",
        ]),
        pron("音乐；讨论", "yīnyuè; tǎolùn", [
          "乐 trong 音乐 là yuè, không phải lè trong 快乐. 音 kết thúc n; giữ âm cuối trước yuè. Với tǎo thanh 3 trong câu, phần lên có thể yếu hơn đọc riêng.",
          "乐 is yuè in 音乐, not lè as in 快乐. 音 ends in n, which should remain audible before yuè. Third-tone tǎo can have a reduced rise in connected speech.",
          "音乐的乐读yuè，不是快乐的lè。音的n尾要在yuè前保留；tǎo在连读时上升段可能弱于单读。",
        ]),
      ],
      tasks: [
        task(
          "writing",
          [
            "Mô tả phòng hiện tại bằng hai hành động đang diễn ra và hai trạng thái duy trì.",
            "Describe a room with two ongoing activities and two continuing states.",
            "用两个进行动作和两个持续状态描述房间。",
          ],
          "教室的门开着，桌上放着一本词典。林月正在写作业，老师在办公室打电话。我拿着一本书，正在等老师回答问题。",
          [
            "Phân biệt hành động đang làm và trạng thái còn giữ.",
            "Distinguish active ongoing work from maintained states.",
            "区分正在做的动作与保持的状态。",
          ],
          [
            "在/正在 trước động từ, 着 sau động từ phù hợp.",
            "Put 在/正在 before activity verbs and 着 after suitable verbs.",
            "在或正在放在动作前，着接合适动词后。",
          ],
        ),
        task(
          "speaking",
          [
            "Tường thuật cho bạn qua điện thoại bạn thấy gì và mọi người đang làm gì.",
            "Tell a friend by phone what you see and what everyone is doing.",
            "通过电话告诉朋友你看到什么以及大家正在做什么。",
          ],
          "我在教室里。门开着，窗户也开着。林月正在查词，老师拿着两本书进来。我们正在讨论一个问题，请你等一会儿。",
          [
            "Có vị trí, hai trạng thái và hành động hiện tại.",
            "Include a location, two states and current activities.",
            "有地点、两个状态和当前活动。",
          ],
          [
            "Không thêm 着 sau mọi động từ; đọc đúng trợ từ zhe.",
            "Avoid attaching 着 to every verb and pronounce particle zhe correctly.",
            "不在每个动词后都加着，正确读助词zhe。",
          ],
        ),
      ],
      review: [
        [
          "Chụp ảnh tưởng tượng một phòng rồi ghi vật 放着 và người 正在做.",
          "Imagine a room photograph and label objects with 放着 and people with 正在做.",
          "想象房间照片，用放着描述物，用正在做描述人。",
        ],
        [
          "Tạo cặp 门开了/门开着 và giải thích thay đổi so với trạng thái giữ.",
          "Contrast 门开了 and 门开着 as change versus maintained state.",
          "比较门开了与门开着，说明变化和状态持续的差别。",
        ],
      ],
    },
    {
      title: ["So sánh hai lựa chọn", "Comparing two options", "比较两种选择"],
      text: "安：我们去哪个地方学习？林：图书馆比咖啡馆安静，也比咖啡馆便宜。安：可是图书馆离家更远，走路要二十分钟。林：咖啡馆只有五分钟，可是我觉得那里太吵。安：今天图书馆人多吗？林：比昨天多一点，不过二楼比较安静。安：那我们去二楼吧。林：好。你今天带的书比昨天的重。安：对，这是一本词典，比那本故事书厚两厘米。林：我的包没有你的包重，我可以帮你拿一本书。安：谢谢，我们先看路，再决定坐车还是走路。",
      translation: [
        "Họ so sánh thư viện và quán cà phê: thư viện yên tĩnh, rẻ hơn nhưng xa hơn, đi bộ 20 phút; quán chỉ cách 5 phút nhưng ồn. Thư viện hôm nay đông hơn hôm qua một chút, tầng hai yên hơn. An mang từ điển nặng hơn sách hôm trước, dày hơn sách truyện 2cm. Túi Lâm không nặng bằng túi An nên Lâm có thể cầm giúp một sách. Họ sẽ xem đường trước khi chọn đi xe hay đi bộ.",
        "The library is quieter and cheaper than the café but twenty minutes away on foot; the café is five minutes away but noisy. The library is slightly busier today, although the second floor is fairly quiet. An carries a dictionary heavier than yesterday's book and two centimetres thicker than a storybook. Lin's bag is less heavy, so she offers to carry a book. They will check the route before choosing transport.",
        "两人比较图书馆和咖啡馆的安静程度、价格与距离，选择较安静的二楼。安的词典比故事书厚两厘米，也让包更重；林月的包没有那么重，愿意帮忙拿书。最后他们准备查看路线后选择交通方式。",
      ],
      objectives: [
        [
          "So sánh A/B và nêu độ chênh cụ thể.",
          "Compare A and B and state a measured difference.",
          "比较A与B并说明具体差值。",
        ],
        [
          "Phân biệt 比, 更, 比较 và 没有…那么.",
          "Distinguish 比, 更, 比较 and 没有…那么.",
          "区分比、更、比较和没有……那么。",
        ],
      ],
      points: [
        point(
          ["A比B + tính từ", "A比B + adjective", "比字比较句"],
          [
            "A比B + tính từ nêu A hơn B về một tính chất: 图书馆比咖啡馆安静. Thường không thêm 很 trước tính từ trong câu 比 này. Độ chênh đặt sau: 厚两厘米，多一点. Tránh dùng 有 so sánh nếu không hiểu kết cấu; học từng mẫu cùng nghĩa so sánh.",
            "A比B + adjective says A exceeds B in a quality: 图书馆比咖啡馆安静. Normally omit 很 before the adjective in this basic 比 pattern. Place a measured difference after it: 厚两厘米，多一点. Learn the comparison structure as a whole rather than substituting 有.",
            "A比B加形容词说明A在某方面超过B，如图书馆比咖啡馆安静。这种基本比字句的形容词前通常不用很，差量放在后面，如厚两厘米、多一点。应整体学习结构，不随意用有替代。",
          ],
          [
            [
              "这本书比那本厚两厘米。",
              "Zhè běn shū bǐ nà běn hòu liǎng límǐ.",
              "Sách này dày hơn sách kia 2cm.",
              "This book is two centimetres thicker.",
              "差量两厘米在厚后。",
            ],
            [
              "今天的人比昨天多一点。",
              "Jīntiān de rén bǐ zuótiān duō yīdiǎn.",
              "Hôm nay đông hơn hôm qua chút.",
              "There are slightly more people today.",
              "一点说明小幅差别。",
            ],
          ],
        ),
        point(
          [
            "Không bằng và tương đối",
            "Less than and relatively",
            "没有比较与相对程度",
          ],
          [
            "A没有B + tính từ nói A không bằng B về tính chất đó, như 我的包没有你的重. 更 là ‘hơn nữa/hơn’ theo một mốc đã hiểu; 比较 thường là ‘khá/tương đối’, không bắt buộc so trực tiếp với B. Đừng dịch mọi ‘hơn’ bằng 比 rồi quên nêu B.",
            "A没有B + adjective says A is less than B in that quality: 我的包没有你的重. 更 means more relative to an understood comparison; 比较 often means fairly or relatively without an explicit B. Do not insert 比 for every comparative translation while omitting its reference.",
            "A没有B加形容词表示A不及B，如我的包没有你的重。更依靠已知比较基准，比较常表示相对或较为，不一定明说B。不要一见译文有更就只加比却不提供比较对象。",
          ],
          [
            [
              "我的包没有你的重。",
              "Wǒ de bāo méiyǒu nǐ de zhòng.",
              "Túi tôi không nặng bằng túi bạn.",
              "My bag is not as heavy as yours.",
              "否定达到对方程度。",
            ],
            [
              "二楼比较安静。",
              "Èr lóu bǐjiào ānjìng.",
              "Tầng hai tương đối yên.",
              "The second floor is fairly quiet.",
              "表达相对程度，不明说比较对象。",
            ],
          ],
        ),
      ],
      vocabulary: vocab(
        "比|bǐ|so với|than|引出比较对象;咖啡馆|kāfēiguǎn|quán cà phê|café|提供咖啡的场所;便宜|piányi|rẻ|inexpensive|价格较低;远|yuǎn|xa|far|距离大;更|gèng|hơn nữa|more|超过已知程度;觉得|juéde|cảm thấy|feel or think|表达个人判断;二楼|èr lóu|tầng hai|second floor|楼层位置;重|zhòng|nặng|heavy|重量大;厚|hòu|dày|thick|厚度大;厘米|límǐ|centimét|centimetre|长度单位;故事|gùshi|truyện|story|叙述的事件;决定|juédìng|quyết định|decide|作出选择",
      ),
      questions: [
        choice(
          "图书馆相对咖啡馆怎样？",
          ["更安静且更便宜", "更近且更吵", "没有座位"],
          "更安静且更便宜",
          "林月明确比较安静程度与价格。",
        ),
        choice(
          "走到咖啡馆要多久？",
          ["五分钟", "二十分钟", "两小时"],
          "五分钟",
          "二十分钟是去图书馆的时间。",
        ),
        choice(
          "词典比故事书厚多少？",
          ["两厘米", "两米", "一点没有差"],
          "两厘米",
          "厚后接差量两厘米。",
        ),
        choice(
          "哪句比字句合适？",
          ["这本书比那本厚。", "这本书比那本很厚。", "这本书比厚那本。"],
          "这本书比那本厚。",
          "基本比字句通常不用很修饰形容词。",
        ),
        choice(
          "‘我的包没有你的重’说明什么？",
          ["我的包更轻", "我的包更重", "两个包都不存在"],
          "我的包更轻",
          "没有比较句否定达到对方程度，不否定包存在。",
        ),
        choice(
          "‘比较安静’一定要出现B吗？",
          ["不一定", "必须有比B", "不能描述地方"],
          "不一定",
          "比较可表示相对程度。",
        ),
        typing("补全：图书馆___咖啡馆安静。", "比", "比引出比较对象咖啡馆。"),
      ],
      pronunciation: [
        pron("比较；便宜", "bǐjiào; piányi", [
          "b không bật khí rõ như p; 比 và 便宜 bắt đầu khác nhau về bật khí. 便 trong 便宜 đọc pián, khác biàn trong 方便. Học theo cả từ.",
          "b has less aspiration than p; 比 and 便宜 differ in aspiration. 便 is pián in 便宜, unlike biàn in 方便. Learn the complete word.",
          "b比p送气少，比较与便宜的声母送气不同。便宜的便读pián，不是方便的biàn，应按词学习。",
        ]),
        pron("更重；很重", "gèng zhòng; hěn zhòng", [
          "Phân biệt ng cuối 更 với n cuối 很. 重 ở nghĩa nặng đọc zhòng, không đọc chóng. Hai thanh 4 trong 更重 có thể gọn hơn khi nói tự nhiên, vẫn giữ hai âm tiết.",
          "Distinguish final ng in 更 from n in 很. 重 means heavy here and is zhòng, not chóng. The two fourth tones in 更重 may be compact in natural speech while retaining two syllables.",
          "区分更的ng尾与很的n尾。重表示重量时读zhòng，不读chóng。更重的两个第四声自然连读可较紧凑，仍要保持两音节。",
        ]),
      ],
      tasks: [
        task(
          "writing",
          [
            "So sánh hai nơi học bằng giá, khoảng cách và độ yên; chọn một nơi và nêu một bất lợi.",
            "Compare two study places by price, distance and quietness; choose one and state a drawback.",
            "按价格、距离与安静程度比较两个学习地点，选择一个并说明缺点。",
          ],
          "图书馆比咖啡馆安静，也更便宜，可是离家远一点。咖啡馆没有图书馆安静。我决定去图书馆，虽然要多走十五分钟。",
          [
            "Có ba tiêu chí so sánh và lựa chọn có cân nhắc.",
            "Compare three criteria and make a reasoned choice.",
            "比较三个方面并作有依据的选择。",
          ],
          [
            "Dùng 比 và 没有… tính từ; chênh lệch đứng sau tính từ.",
            "Use 比 and 没有…adjective and place the difference after the adjective.",
            "使用比与没有比较句，差量放在形容词后。",
          ],
        ),
        task(
          "speaking",
          [
            "Thảo luận hai tuyến đi học và chọn theo thời gian, không chỉ khoảng cách.",
            "Discuss two study routes and choose by time as well as distance.",
            "讨论两条上学路线，按时间与距离作选择。",
          ],
          "走路比坐车便宜，可是要二十分钟。坐车没有走路慢，但要等车。我今天不赶时间，决定走路，你觉得怎么样？",
          [
            "Cân nhắc phí, thời gian và mục tiêu người đi.",
            "Consider cost, duration and the traveller's priorities.",
            "考虑费用、时间和出行者的需要。",
          ],
          [
            "So sánh đúng chủ thể, phân biệt 慢 với 远.",
            "Compare the correct subjects and distinguish slowness from distance.",
            "比较对象正确，区分慢与远。",
          ],
        ),
      ],
      review: [
        [
          "Đổi thứ tự A/B và đảo ý so sánh đúng, thay vì giữ nguyên tính từ.",
          "Reverse A/B and adjust the comparison meaning rather than retaining an inconsistent adjective.",
          "交换A和B后正确调整比较意义，而非照搬形容词。",
        ],
        [
          "Đặt một câu 比较 không có B và một câu 比 có B.",
          "Create a 比较 sentence without B and a 比 sentence with B.",
          "分别造没有B的比较句和有B的比字句。",
        ],
      ],
    },
    {
      title: [
        "Biết làm, làm được, được phép",
        "Ability, possibility and permission",
        "技能、条件与许可",
      ],
      text: "林：周末我们去游泳吧。安：我会游泳，可是今天不能去，我要做作业。林：那明天可以吗？安：明天可以，下午我有时间。林：你妹妹会游泳吗？安：她不会，想先学一学。林：游泳池可以拍照吗？安：我不知道，我们要先问工作人员。林：好。我会带毛巾，也想带一点水。安：门口说不能带玻璃杯，我们可以带塑料瓶。林：你能帮我看看开放时间吗？安：能，明天下午两点开门。林：那一点半在学校门口见，不要来得太早。",
      translation: [
        "An biết bơi nhưng hôm nay không thể đi vì phải làm bài. Chiều mai An rảnh; em gái chưa biết bơi và muốn học. Họ chưa biết hồ bơi cho chụp ảnh không nên phải hỏi nhân viên. Lâm sẽ mang khăn, nước; bảng cấm cốc thủy tinh nhưng cho chai nhựa. An có thể xem giờ mở cửa: 2 giờ chiều. Họ hẹn 1 giờ 30 tại cổng trường, đừng đến quá sớm.",
        "An knows how to swim but cannot go today because of homework. He is free tomorrow afternoon; his younger sister cannot swim and wants to learn. They must ask staff about photography permission. Lin will bring a towel and water. A sign disallows glass cups but allows plastic bottles. An checks that the pool opens at two; they arrange to meet at the school gate at one-thirty.",
        "两人区分会不会游泳、有没有条件去以及泳池允许什么。安今天因作业不能去，明天下午有空。妹妹需要学游泳，拍照要先询问工作人员，容器也需符合规定。两人确认开门时间并约好集合。",
      ],
      objectives: [
        [
          "Phân biệt kỹ năng, điều kiện thực hiện và sự cho phép.",
          "Distinguish learned ability, practical possibility and permission.",
          "区分学会的技能、实际条件和许可。",
        ],
        [
          "Dùng 会/能/可以/要 để lập kế hoạch.",
          "Plan using 会/能/可以/要.",
          "用会、能、可以、要安排计划。",
        ],
      ],
      points: [
        point(
          ["会/能/可以", "会, 能 and 可以", "不同的情态动词"],
          [
            "会 thường nói kỹ năng đã học: 会游泳. 能 nói điều kiện/khả năng ở một tình huống: 今天不能去. 可以 thường hỏi sự cho phép hoặc việc có thể thực hiện. Chúng có phạm vi giao nhau; không áp luật tuyệt đối ‘会 chỉ kỹ năng’, vì 会 còn có thể dự đoán tương lai.",
            "会 often expresses a learned skill: 会游泳. 能 highlights ability or circumstances in a situation: 今天不能去. 可以 often asks permission or practical possibility. Their uses overlap; 会 can also predict a future event, so it is not exclusively a skill marker.",
            "会常表示学会的技能，如会游泳；能强调具体条件，如今天不能去；可以常询问许可或可行性。三者有重叠，会也可表示未来预测，不能套用绝对的一词一义规则。",
          ],
          [
            [
              "我会游泳。",
              "Wǒ huì yóuyǒng.",
              "Tôi biết bơi.",
              "I know how to swim.",
              "说明学会的技能。",
            ],
            [
              "今天我不能去。",
              "Jīntiān wǒ bù néng qù.",
              "Hôm nay tôi không thể đi.",
              "I cannot go today.",
              "说明今天条件不允许。",
            ],
          ],
        ),
        point(
          ["Kế hoạch và quy định", "Plans and rules", "计划与规定"],
          [
            "要 + động từ có thể nêu dự định hoặc nhu cầu: 我要做作业. 会带毛巾 ở đây là lời dự đoán/cam kết mang khăn, không phải kỹ năng mang. 不能带玻璃杯 diễn tả quy định. Thời gian 明天 làm rõ tương lai; Mandarin không bắt buộc biến đổi động từ như thì tương lai tiếng Anh.",
            "要 + verb may state intention or need: 我要做作业. 会带毛巾 predicts or promises bringing a towel rather than expressing a carrying skill. 不能带玻璃杯 states a rule. 明天 establishes future time without obligatory future-tense conjugation.",
            "要加动词可表打算或需要，如我要做作业。会带毛巾表示预计或承诺，不是携带技能；不能带玻璃杯表示规定。明天明确未来时间，汉语不强制变化动词形式来表示将来。",
          ],
          [
            [
              "我会带毛巾。",
              "Wǒ huì dài máojīn.",
              "Tôi sẽ mang khăn.",
              "I will bring a towel.",
              "说明预计或承诺。",
            ],
            [
              "可以在这里拍照吗？",
              "Kěyǐ zài zhèlǐ pāizhào ma?",
              "Có được chụp ảnh đây không?",
              "May I take photos here?",
              "询问许可而非拍照技能。",
            ],
          ],
        ),
      ],
      vocabulary: vocab(
        "会|huì|biết làm hoặc sẽ|know how or will|表示技能或预测;能|néng|có thể theo điều kiện|can|表示能力条件;可以|kěyǐ|có thể hoặc được phép|may or can|表示许可或可行;游泳|yóuyǒng|bơi|swim|在水中活动;妹妹|mèimei|em gái|younger sister|年纪较小的女性姐妹;游泳池|yóuyǒngchí|hồ bơi|swimming pool|供游泳的设施;拍照|pāizhào|chụp ảnh|take photos|拍摄照片;工作人员|gōngzuò rényuán|nhân viên|staff|负责工作的人;毛巾|máojīn|khăn|towel|擦水的用品;玻璃杯|bōli bēi|cốc thủy tinh|glass cup|玻璃制容器;塑料瓶|sùliào píng|chai nhựa|plastic bottle|塑料制容器;开放|kāifàng|mở cho dùng|open to users|允许进入或使用",
      ),
      questions: [
        choice(
          "安会游泳吗？",
          ["会", "不会", "正文没有说"],
          "会",
          "他会游泳，只是今天不能去。",
        ),
        choice(
          "为什么今天不能去？",
          ["要做作业", "永远不会游泳", "没有毛巾"],
          "要做作业",
          "当天安排限制出行，不是缺少技能。",
        ),
        choice(
          "泳池允许带哪一种容器？",
          ["塑料瓶", "玻璃杯", "什么都不许"],
          "塑料瓶",
          "文中区分塑料瓶和玻璃杯。",
        ),
        choice(
          "询问拍照许可，哪句最合适？",
          ["可以在这里拍照吗？", "我会相机吗？", "拍照是几点吗？"],
          "可以在这里拍照吗？",
          "可以…吗用于询问许可。",
        ),
        choice(
          "‘我会带毛巾’在文中主要表示什么？",
          ["未来的安排或承诺", "学过拿毛巾技术", "已经带回家了"],
          "未来的安排或承诺",
          "会不仅能表示学会的技能。",
        ),
        choice(
          "几点在学校门口集合？",
          ["一点半", "两点", "三点半"],
          "一点半",
          "泳池两点开门，集合是一点半。",
        ),
        typing("补全：她不___游泳，想先学。", "会", "不会说明尚未掌握该技能。"),
      ],
      pronunciation: [
        pron("游泳", "yóuyǒng", [
          "yóu là thanh 2, yǒng là thanh 3; âm ng cuối 泳 không giống n. Giữ luồng nói tự nhiên, không gộp hai âm tiết thành một âm tiếng Anh.",
          "yóu is tone 2 and yǒng tone 3, with final ng rather than n. Keep both syllables in natural speech instead of merging them into an English-like sound.",
          "yóu第二声，yǒng第三声并以ng而非n结尾。自然连读仍保留两个音节，不合成一个英语式声音。",
        ]),
        pron("可以；不会", "kěyǐ; bù huì", [
          "可以 thường nối kě thành thanh lên trước yǐ. 不会 theo bản điệu bù huì nhưng trước huì thanh 4 thường nghe bú huì. Đọc từ vựng và câu mẫu để thấy hai loại biến điệu.",
          "可以 normally has third-tone sandhi; 不会 has citation bù huì but usually sounds bú huì before fourth-tone huì. Compare vocabulary and full-sentence models to distinguish the two processes.",
          "可以有三声连读变调；不会本调bù huì，在第四声huì前常听到bú huì。比较词汇与整句示范，区分两种变调。",
        ]),
      ],
      tasks: [
        task(
          "writing",
          [
            "Viết kế hoạch hoạt động: một kỹ năng, một giới hạn thời gian, một quy định và hai đồ cần mang.",
            "Plan an activity with a skill, a time constraint, a rule and two items to bring.",
            "写活动计划，包括技能、时间限制、一项规定及两件携带物品。",
          ],
          "我会游泳，可是今天不能去，因为要做作业。明天下午我可以去。我会带毛巾和水，不能带玻璃杯，拍照前要问工作人员。",
          [
            "Nêu đủ khả năng, giới hạn, quy định và chuẩn bị.",
            "State ability, a constraint, a rule and preparation.",
            "说明能力、限制、规定和准备。",
          ],
          [
            "Chọn 会/能/可以 theo nghĩa cụ thể, không biến động từ theo thì.",
            "Choose 会/能/可以 by the intended meaning without conjugating verbs.",
            "按具体意义选择会、能、可以，不改变动词时态形式。",
          ],
        ),
        task(
          "speaking",
          [
            "Thương lượng hoạt động với bạn: từ chối hôm nay nhưng đề xuất giờ khác và hỏi phép.",
            "Negotiate an activity: decline today, suggest another time and ask permission.",
            "与朋友协商活动，拒绝今天、提出另一个时间并询问许可。",
          ],
          "我会游泳，今天不能去。明天下午可以吗？我们一点半见。我会带水，可以拍照吗？不知道的话，我们先问工作人员。",
          [
            "Có từ chối có lý do và phương án thay thế.",
            "Give a reasoned refusal and an alternative.",
            "有说明原因的拒绝和替代安排。",
          ],
          [
            "Tách không có kỹ năng 不会 khỏi không có điều kiện 不能.",
            "Distinguish lacking a skill 不会 from situational inability 不能.",
            "区分技能不会与条件不能。",
          ],
        ),
      ],
      review: [
        [
          "Viết ba ngữ cảnh tương ứng 会/能/可以 và giải thích chọn từ.",
          "Create contexts for 会, 能 and 可以 and explain the selection.",
          "为会、能、可以写三个场景并解释选择。",
        ],
        [
          "Thay thời gian và quy định trong kế hoạch mà giữ tính nhất quán.",
          "Change the plan's time and rule while keeping it consistent.",
          "改变计划的时间与规定，保持信息一致。",
        ],
      ],
    },
    {
      title: [
        "Từ sân bay đến nơi ở",
        "From the airport to accommodation",
        "从机场到住处",
      ],
      text: "安和林月到机场以后，先去买地铁票。林：我们坐地铁去旅馆，还是坐出租车？安：地铁比较便宜，先坐到中心站，再换一条线。林：我带了两个大包，换车方便吗？安：站里有电梯，可是我们要多走一段路。林：出租车要多少钱？安：大约一百元，地铁每个人八元。林：如果不下雨，我们就坐地铁吧。安：好，我们去服务台问路线，也问末班车几点。工作人员：末班车晚上十点，中心站换二号线。林：我们先买票，再找电梯。安：别忘了拿包。",
      translation: [
        "Đến sân bay, họ tính đi tàu điện đến khách sạn hay taxi. Tàu điện rẻ hơn: mỗi người 8 tệ so với taxi khoảng 100, nhưng phải đổi tuyến tại ga trung tâm và đi thêm một đoạn. Lâm mang hai túi lớn; ga có thang máy. Nếu không mưa họ chọn tàu điện, hỏi quầy về tuyến và chuyến cuối. Nhân viên nói chuyến cuối 10 giờ tối, đổi tuyến số 2. Họ mua vé rồi tìm thang máy, nhớ lấy túi.",
        "At the airport they compare the metro and taxi. The metro costs eight yuan per person versus roughly one hundred for a taxi, but requires a transfer at Central Station and extra walking. Lin has two large bags, though a lift is available. If it does not rain they will take the metro. The service desk confirms a ten-p.m. last train and transfer to Line 2. They will buy tickets, find the lift and keep their bags.",
        "安和林月比较地铁与出租车的费用、换乘和行李条件，决定在不下雨的情况下坐地铁。他们向服务台核实末班车时间与换乘线路，按买票、找电梯的顺序行动，并提醒拿好包。",
      ],
      objectives: [
        [
          "Mô tả di chuyển nối bước và mục đích bằng chuỗi động từ.",
          "Describe a journey and purpose with serial verbs.",
          "用连动说明出行步骤和目的。",
        ],
        [
          "So sánh tuyến, xác nhận chuyển tuyến và chuyến cuối.",
          "Compare routes and confirm transfers and last services.",
          "比较路线并确认换乘及末班车。",
        ],
      ],
      points: [
        point(
          ["Chuỗi động từ", "Serial verbs", "连动与目的"],
          [
            "坐地铁去旅馆 nối cách di chuyển rồi đích; 去服务台问路线 nối di chuyển rồi mục đích. Không thêm 是 giữa các động từ hay dịch ‘để’ thành 的. Dùng 先…再… cho thứ tự cần rõ. Chủ ngữ có thể chung cho chuỗi hành động nhưng phải giữ người làm nhất quán.",
            "坐地铁去旅馆 links transport and destination; 去服务台问路线 links movement and purpose. Do not insert 是 between verbs or translate 'to' mechanically as 的. Use 先…再… for explicit order and keep the actor consistent across the sequence.",
            "坐地铁去旅馆连接交通方式与目的地，去服务台问路线连接移动与目的。动词间不加是，也不把目的机械译成的。需要明确顺序时用先……再……，连动中的行为者要一致。",
          ],
          [
            [
              "我们坐地铁去旅馆。",
              "Wǒmen zuò dìtiě qù lǚguǎn.",
              "Chúng tôi đi tàu điện đến khách sạn.",
              "We take the metro to the hotel.",
              "交通方式在去和目的地前。",
            ],
            [
              "去服务台问路线。",
              "Qù fúwùtái wèn lùxiàn.",
              "Đến quầy hỏi tuyến.",
              "Go to the desk to ask the route.",
              "后一个动作说明去的目的。",
            ],
          ],
        ),
        point(
          ["Tuyến và điều kiện", "Routes and conditions", "线路与条件"],
          [
            "换二号线 dùng 号 cho số hiệu tuyến, khác 两条线 đếm hai tuyến. 大约 báo giá ước tính; không đồng nhất với tổng tiền đã xác nhận. 如果A，就B đặt điều kiện rồi quyết định; ở đây học mẫu kế hoạch đơn giản, không coi B chắc xảy ra khi A chưa được kiểm tra.",
            "换二号线 uses 号 for a route label, unlike 两条线 counting two routes. 大约 marks an estimate rather than a confirmed total. 如果A，就B states a condition and resulting plan; B is not guaranteed before A is checked.",
            "换二号线用号标线路名称，区别于两条线的数量。大约表示估计，不是已确认总价。如果A就B先说条件后说安排，条件尚未确认时不能认为结果必然发生。",
          ],
          [
            [
              "如果不下雨，我们就坐地铁。",
              "Rúguǒ bù xià yǔ, wǒmen jiù zuò dìtiě.",
              "Nếu không mưa thì đi tàu điện.",
              "If it does not rain, we will take the metro.",
              "先条件，后计划。",
            ],
            [
              "在中心站换二号线。",
              "Zài Zhōngxīn zhàn huàn èr hào xiàn.",
              "Đổi sang tuyến 2 tại ga trung tâm.",
              "Transfer to Line 2 at Central Station.",
              "地点在换乘动作前。",
            ],
          ],
        ),
      ],
      vocabulary: vocab(
        "地铁|dìtiě|tàu điện ngầm|metro|城市轨道交通;旅馆|lǚguǎn|khách sạn|hotel|旅客住宿场所;出租车|chūzūchē|taxi|taxi|按需付费汽车;中心|zhōngxīn|trung tâm|centre|中间或集中地区;换|huàn|đổi|change or transfer|从一种转为另一种;线|xiàn|tuyến|line|交通路线;电梯|diàntī|thang máy|lift|垂直运输设备;方便|fāngbiàn|thuận tiện|convenient|容易使用或进行;大约|dàyuē|khoảng|approximately|表示估计;服务台|fúwùtái|quầy hỗ trợ|service desk|提供咨询的柜台;末班车|mòbānchē|chuyến cuối|last service|当天最后一班;忘|wàng|quên|forget|未记住某事",
      ),
      questions: [
        choice(
          "地铁每个人多少钱？",
          ["八元", "一百元", "十元"],
          "八元",
          "一百元是出租车的估价。",
        ),
        choice(
          "林月担心什么？",
          ["带大包换车不方便", "没有学过中文", "旅馆不存在"],
          "带大包换车不方便",
          "她带两个大包，问换车是否方便。",
        ),
        choice(
          "末班车几点？",
          ["晚上十点", "下午两点", "早上八点"],
          "晚上十点",
          "服务台说明末班车晚上十点。",
        ),
        choice(
          "哪句表示去某处的目的？",
          ["去服务台问路线。", "服务台是去路线。", "去的问服务台。"],
          "去服务台问路线。",
          "连动中问路线是去服务台的目的。",
        ),
        choice(
          "‘二号线’的二能直接换成两吗？",
          ["不能，这是线路编号", "能，所有二都用两", "不能，因为不允许换乘"],
          "不能，这是线路编号",
          "编号用二，数量两条线用两。",
        ),
        choice(
          "他们决定坐地铁的条件是什么？",
          ["不下雨", "没有包", "地铁免费"],
          "不下雨",
          "如果不下雨就坐地铁。",
        ),
        typing("补全：先买票，___找电梯。", "再", "先再给出顺序。"),
      ],
      pronunciation: [
        pron("旅馆", "lǚguǎn", [
          "lǚ có ü thật sự, giữ dấu hai chấm sau l trong Pinyin; không đọc lù. Dùng môi tròn nhẹ với vị trí nguyên âm trước để tìm ü, sau đó nối guǎn mà không thêm âm.",
          "lǚ contains ü, retaining its dots after l; it is not lù. Combine gentle lip rounding with a front-vowel position, then connect guǎn without an extra syllable.",
          "lǚ保留l后的ü两点，不读成lù。适度圆唇并保持前元音位置，再连接guǎn，不插入音节。",
        ]),
        pron("出租车；地铁", "chūzūchē; dìtiě", [
          "出租车 gồm ch、z、ch khác nhau về tạo âm. t trong 铁 bật khí hơn d trong 地. So sánh âm đầu và âm cuối theo từ, không đọc theo tên chữ cái.",
          "出租车 alternates ch, z and ch articulations. The t in 铁 is more aspirated than d in 地. Compare sounds within words rather than reciting letter names.",
          "出租车的ch、z、ch发音不同，铁的t比地的d送气明显。按词比较声母和韵母，不按字母名称读。",
        ]),
      ],
      tasks: [
        task(
          "writing",
          [
            "Viết kế hoạch từ sân bay đến nơi ở: hai cách đi, giá ước tính, chuyển tuyến và điều kiện chọn.",
            "Write an airport-to-hotel plan with two transport options, estimated prices, a transfer and a choice condition.",
            "写机场到住处的计划，包括两种交通方式、估价、换乘和选择条件。",
          ],
          "从机场坐地铁去旅馆，每人八元，要在中心站换二号线。出租车大约一百元。如果不下雨，我就坐地铁，先买票，再找电梯。",
          [
            "Có tuyến, hai giá phân biệt ước tính và điều kiện.",
            "Include a route, two clearly qualified prices and a condition.",
            "有路线、明确区分的两种费用和选择条件。",
          ],
          [
            "Chuỗi động từ giữ cùng chủ ngữ; 二号线 là số hiệu.",
            "Keep a consistent actor in serial verbs and use 二号线 as a label.",
            "连动行为者一致，二号线是编号。",
          ],
        ),
        task(
          "speaking",
          [
            "Hỏi quầy hỗ trợ chuyển tuyến, giờ chuyến cuối và cách đi khi có túi lớn.",
            "Ask the desk about transfers, the last train and travelling with large bags.",
            "向服务台询问换乘、末班车和携带大包的走法。",
          ],
          "请问，去旅馆坐哪条线？在哪里换车？末班车几点？我带两个大包，可以坐电梯吗？好的，我先买票，再去中心站换二号线。",
          [
            "Hỏi ba chi tiết quan trọng và nhắc lại tuyến.",
            "Ask three useful details and repeat the route.",
            "询问三个重要细节并复述路线。",
          ],
          [
            "Phân biệt 几点 hỏi giờ và 哪条线 hỏi tuyến.",
            "Distinguish 几点 for time from 哪条线 for routes.",
            "区分几点问时间与哪条线问线路。",
          ],
        ),
      ],
      review: [
        [
          "Viết đi mua vé và đi tìm bạn theo hai chuỗi động từ khác nhau.",
          "Create two serial-verb sentences for buying a ticket and finding a friend.",
          "分别用连动表达去买票与去找朋友。",
        ],
        [
          "Đổi tuyến và giá trong kế hoạch rồi tính có bao nhiêu người, không nhầm giá/người với tổng giá.",
          "Change route and fare, then account for travellers without confusing per-person and total prices.",
          "改变路线和票价，考虑人数，避免把每人价格当总价。",
        ],
      ],
    },
    {
      title: ["Mua đồ vừa ý", "Shopping for a suitable item", "买到合适的物品"],
      text: "店员：你想买什么？林：我想买一件外套。这件蓝色的多少钱？店员：一百八十元，红色的便宜二十元。林：可以试一下吗？店员：可以。林穿上以后说：这件有点大，有小一点的吗？店员：有，不过小号只剩黑色。林：黑色也可以，可是袖子太长了。安：你要不要再看看别的店？林：好，我不着急。店员：旁边还有短一点的，你可以比较一下。林试了两件，最后选了黑色的。她检查了价格和收据，问：如果不合适，三天内可以换吗？店员：可以，请保留收据。",
      translation: [
        "Lâm muốn mua áo khoác. Áo xanh giá 180 tệ, áo đỏ rẻ hơn 20. Lâm thử thấy hơi rộng; cỡ nhỏ chỉ còn đen nhưng tay dài. An đề nghị xem cửa hàng khác, Lâm không vội. Nhân viên chỉ loại tay ngắn hơn để so sánh. Sau khi thử hai áo Lâm chọn đen, kiểm tra giá và hóa đơn, hỏi có thể đổi trong ba ngày nếu không vừa không. Nhân viên đồng ý và yêu cầu giữ hóa đơn.",
        "Lin shops for a coat. The blue one costs 180 yuan; the red is twenty less. The first is somewhat large, and small size comes only in black with long sleeves. An suggests another shop, but the assistant offers a shorter alternative. Lin compares two coats, chooses black and checks the price and receipt. The assistant confirms exchange within three days if unsuitable, with the receipt retained.",
        "林月比较颜色、价格、尺码与袖长，试穿后发现第一件不合适。店员提供另一件较短的，林月再比较并选择黑色外套。付款前她确认三天内换货的条件，并按要求保留收据。",
      ],
      objectives: [
        [
          "Hỏi kích cỡ, thử, so sánh và điều kiện đổi hàng.",
          "Ask about size, try items and confirm exchange conditions.",
          "询问尺码、试穿、比较并确认换货条件。",
        ],
        [
          "Phân biệt 有点 và 一点, dùng động từ lặp để làm nhẹ yêu cầu.",
          "Distinguish 有点 and 一点 and soften requests by repeating verbs.",
          "区分有点与一点，运用动词重叠缓和要求。",
        ],
      ],
      points: [
        point(
          [
            "Hơi quá và một chút hơn",
            "Somewhat excessive and a little more",
            "有点与一点",
          ],
          [
            "有点 + tính từ thường nói độ không mong muốn: 有点大. Tính từ + 一点 đề nghị thay đổi nhỏ hoặc so sánh: 小一点的. Hai vị trí không đổi tự do. 太长了 nhấn vượt mức phù hợp; không có nghĩa mọi tính từ với 了 đều là quá khứ.",
            "有点 + adjective often expresses an unwelcome degree: 有点大. Adjective + 一点 requests a small change or comparison: 小一点的. The positions are not interchangeable. 太长了 says the length exceeds a suitable limit rather than marking past tense.",
            "有点加形容词常表示不理想的程度，如有点大；形容词加一点表示小幅变化或比较，如小一点的。两种位置不能随意交换，太长了说明超过合适程度，不是过去时。",
          ],
          [
            [
              "这件有点大。",
              "Zhè jiàn yǒudiǎn dà.",
              "Chiếc này hơi rộng.",
              "This one is a little too large.",
              "表达不太合适的程度。",
            ],
            [
              "有小一点的吗？",
              "Yǒu xiǎo yīdiǎn de ma?",
              "Có loại nhỏ hơn chút không?",
              "Do you have a slightly smaller one?",
              "一点在小后表示差量。",
            ],
          ],
        ),
        point(
          [
            "Thử một chút và món đã biết",
            "Trying briefly and known items",
            "动词重叠与省略",
          ],
          [
            "试一下, 看看, 比较一下 làm đề nghị nhẹ hoặc hành động ngắn, không tự giảm giá. 一件外套 dùng 件; 蓝色的 bỏ 外套 khi đã rõ vật. 不过 nối thông tin hạn chế. Hỏi điều kiện đổi cụ thể vì mẫu hội thoại không đại diện chính sách mọi cửa hàng.",
            "试一下, 看看 and 比较一下 present brief or softened actions, not automatic discounts. 件 counts a coat. 蓝色的 can omit 外套 when understood. 不过 introduces a limitation. Ask specific exchange conditions because this dialogue does not establish all shops' policies.",
            "试一下、看看、比较一下使动作较短或请求较缓和，不自动表示优惠。外套用件，蓝色的可省略已知外套。不过引出限制，换货条件应具体询问，不能把示例当所有商店的政策。",
          ],
          [
            [
              "我可以试一下吗？",
              "Wǒ kěyǐ shì yīxià ma?",
              "Tôi thử một chút được không?",
              "May I try it on?",
              "把请求说得较缓和。",
            ],
            [
              "我选黑色的。",
              "Wǒ xuǎn hēisè de.",
              "Tôi chọn chiếc đen.",
              "I choose the black one.",
              "省略已知物品外套。",
            ],
          ],
        ),
      ],
      vocabulary: vocab(
        "店员|diànyuán|nhân viên cửa hàng|shop assistant|商店工作人员;外套|wàitào|áo khoác|coat|穿在外面的衣服;蓝色|lánsè|màu xanh lam|blue|一种颜色;红色|hóngsè|màu đỏ|red|一种颜色;试|shì|thử|try|尝试使用;号|hào|cỡ hoặc số|size or number|表示尺码或编号;剩|shèng|còn lại|remain|余下部分;黑色|hēisè|màu đen|black|一种颜色;袖子|xiùzi|tay áo|sleeve|衣服包住手臂的部分;着急|zháojí|vội hoặc lo|be in a hurry|急迫的心情;收据|shōujù|biên nhận|receipt|收款凭证;保留|bǎoliú|giữ lại|retain|继续保存",
      ),
      questions: [
        choice(
          "红色外套多少钱？",
          ["一百六十元", "一百八十元", "二十元"],
          "一百六十元",
          "蓝色一百八十，红色便宜二十，所以一百六十。",
        ),
        choice(
          "第一件黑色小号有什么问题？",
          ["袖子太长", "没有袖子", "颜色是红色"],
          "袖子太长",
          "林说黑色可以，可是袖子太长。",
        ),
        choice(
          "换货需要保留什么？",
          ["收据", "咖啡", "机场票"],
          "收据",
          "店员要求保留收据作为换货条件。",
        ),
        choice(
          "表达有些过大，哪句自然？",
          ["这件有点大。", "这件一点有大。", "这件是大有点。"],
          "这件有点大。",
          "有点在形容词前，常表达不理想程度。",
        ),
        choice(
          "请求小一些，用哪句？",
          ["有小一点的吗？", "有一点小有的吗？", "有小吗点一的？"],
          "有小一点的吗？",
          "小一点中的一点在形容词后。",
        ),
        choice(
          "‘看看’主要起什么作用？",
          ["缓和或表示简短行动", "一定表示看过两次", "保证马上付款"],
          "缓和或表示简短行动",
          "动词重叠不等于精确的两次，也不表示一定购买。",
        ),
        typing("补全：一___外套。", "件", "衣服通常用量词件。"),
      ],
      pronunciation: [
        pron("着急；开着", "zháojí; kāi zhe", [
          "着 trong 着急 đọc zháo, khác trợ từ nhẹ zhe của 开着. Dựa vào cả từ và ngữ nghĩa; các chữ đa âm không nên có một cách đọc cố định.",
          "着 is zháo in 着急, unlike light particle zhe in 开着. Use the complete word and meaning rather than one fixed pronunciation for a polyphonic character.",
          "着急的着读zháo，开着的助词着读轻声zhe。根据完整词和意义判断，多音字没有单一固定读法。",
        ]),
        pron("看看；试一下", "kànkan; shì yīxià", [
          "Âm kan thứ hai trong 看看 thường nhẹ; 一 trước xià thanh 4 thường nói yí trong 一下, còn Pinyin bản điệu ghi yī. Dùng độ ngắn tự nhiên, không bỏ hẳn âm thứ hai.",
          "The second kan in 看看 is commonly light. 一 usually sounds yí before fourth-tone xià in 一下, while citation spelling keeps yī. Shorten naturally without deleting the syllable.",
          "看看的第二音常读轻声；一下中一在第四声xià前常读yí，本调标yī。自然缩短，不省略第二音。",
        ]),
      ],
      tasks: [
        task(
          "writing",
          [
            "Viết trao đổi mua áo: hỏi giá, mô tả hai vấn đề vừa vặn, đề nghị đổi kích cỡ và hỏi điều kiện đổi.",
            "Write a coat-shopping exchange with price, two fit issues, another size and exchange conditions.",
            "写买外套的对话，包含价格、两个合身问题、换尺码及换货条件。",
          ],
          "这件外套多少钱？我想试一下。这件有点大，袖子太长，有小一点的吗？黑色也可以。三天内可以换吗？我会保留收据。",
          [
            "Có tiêu chí vừa vặn và điều kiện đổi rõ.",
            "Make fit criteria and exchange conditions explicit.",
            "合身标准与换货条件清楚。",
          ],
          [
            "Dùng 有点 + tính từ và tính từ + 一点 đúng vị trí.",
            "Use 有点 + adjective and adjective + 一点 in the correct positions.",
            "有点与一点的位置正确。",
          ],
        ),
        task(
          "speaking",
          [
            "Đóng vai người mua chưa hài lòng; đề nghị thử phương án khác mà không mua vội.",
            "Role-play an unsatisfied buyer requesting an alternative without rushing to purchase.",
            "扮演尚不满意的顾客，要求试另一种，不急着购买。",
          ],
          "我不着急，想再看看。这件有点大，袖子也太长了。可以试一下旁边短一点的吗？如果不合适，可以换吗？请告诉我条件。",
          [
            "Nêu bất lợi và yêu cầu cụ thể, không chỉ nói 不好.",
            "Specify drawbacks and requests rather than only saying 不好.",
            "具体说明问题和要求，而不只说不好。",
          ],
          [
            "Dùng 试一下/看看 để nhẹ lời, không suy có đổi ở mọi cửa hàng.",
            "Soften with 试一下/看看 without assuming a universal exchange policy.",
            "用试一下或看看缓和，不假设所有商店都能换。",
          ],
        ),
      ],
      review: [
        [
          "Đổi 有点大 thành 小一点 bằng một yêu cầu có nghĩa, không đảo hai cấu trúc máy móc.",
          "Turn 有点大 into a meaningful 小一点 request, rather than mechanically swapping structures.",
          "把有点大转成有意义的小一点请求，不机械互换。",
        ],
        [
          "Tạo phép so giá khác và tính tổng trước khi trả lời.",
          "Create a different price comparison and calculate before answering.",
          "更换价格比较，计算后再回答。",
        ],
      ],
    },
    {
      title: [
        "Nói rõ tình trạng sức khỏe",
        "Communicating a health concern",
        "清楚说明身体情况",
      ],
      text: "安：我今天不太舒服，头有点疼，也觉得很累。林：你什么时候开始不舒服的？安：今天早上，昨天晚上睡得很晚。林：你应该告诉老师，先不要去游泳。安：我想去校医室，可是不知道怎么说明。林：你可以先说哪里疼、从什么时候开始，再回答医生的问题。安到校医室后说：医生，我从今天早上开始头疼，没有自己吃药。医生：请先坐下。我会问你几个问题，再做检查。安：我还要告诉您什么？医生：先说症状，再说最近的情况。林在门外等着，准备帮安向老师请假。",
      translation: [
        "An không khỏe: đau đầu, mệt từ sáng nay sau khi ngủ muộn. Lâm đề nghị báo cô và không đi bơi trước; An muốn đến phòng y tế nhưng chưa biết diễn đạt. Lâm giúp nêu chỗ đau, thời gian khởi phát rồi trả lời bác sĩ. An nói chưa tự uống thuốc. Bác sĩ mời ngồi, sẽ hỏi rồi khám, yêu cầu kể triệu chứng và tình hình gần đây. Lâm đợi ngoài để giúp xin nghỉ học.",
        "An feels unwell, with a headache and fatigue since morning after sleeping late. Lin suggests informing the teacher and postponing swimming. She helps An describe the location and onset of symptoms. At the school clinic An says he has not taken medication independently. The clinician will ask questions and examine him, beginning with symptoms and recent circumstances. Lin waits outside to help request class leave.",
        "安说明头疼、疲倦及开始时间，林月帮助他组织求医时需要说的信息。安到校医室后说明没有自行吃药，医生按症状和最近情况询问，再准备检查。林月在门外等候，并准备联系老师请假。",
      ],
      objectives: [
        [
          "Nêu triệu chứng, thời gian và thông tin liên quan cho người chuyên môn.",
          "State symptoms, onset and relevant context to a professional.",
          "向专业人员说明症状、开始时间及有关情况。",
        ],
        [
          "Dùng 应该/先不要, phân biệt suy đoán và mô tả sự kiện.",
          "Use 应该/先不要 and distinguish suggestion from a factual report.",
          "使用应该、先不要并区分建议与事实描述。",
        ],
      ],
      points: [
        point(
          [
            "Mô tả triệu chứng và mốc bắt đầu",
            "Symptoms and onset",
            "症状与开始时间",
          ],
          [
            "哪里疼 hỏi vị trí đau; 从今天早上开始 nêu mốc đầu. 有点疼 giảm mức độ câu nói, không tự đánh giá mức nguy hiểm. 没有自己吃药 báo một hành động chưa xảy ra. Bài luyện giao tiếp này không đưa chẩn đoán; người học cần diễn đạt điều thật sự biết, không bịa nguyên nhân.",
            "哪里疼 asks where pain is located; 从今天早上开始 gives onset. 有点疼 softens the stated degree without medically assessing severity. 没有自己吃药 reports non-occurrence. This exchange teaches communication, not diagnosis: report known facts rather than inventing causes.",
            "哪里疼询问疼痛部位，从今天早上开始给出起点。有点疼减轻表达程度，不等于医学风险判断。没有自己吃药说明未发生的动作；本课练表达而非诊断，应说已知事实，不编造病因。",
          ],
          [
            [
              "我从今天早上开始头疼。",
              "Wǒ cóng jīntiān zǎoshang kāishǐ tóu téng.",
              "Tôi đau đầu từ sáng nay.",
              "My headache began this morning.",
              "同时说明症状和开始时间。",
            ],
            [
              "我没有自己吃药。",
              "Wǒ méiyǒu zìjǐ chī yào.",
              "Tôi chưa tự uống thuốc.",
              "I have not taken medicine on my own.",
              "如实说明相关行动。",
            ],
          ],
        ),
        point(
          [
            "Lời khuyên không phải mệnh lệnh",
            "Suggestions rather than orders",
            "建议与暂缓行动",
          ],
          [
            "应该 + động từ đề nghị điều nên làm; 不应该 phủ định lời khuyên. 先不要 nêu tạm không làm để xử lý việc khác trước. Vì bạn không phải bác sĩ, giữ lời khuyên ở việc thông báo/tìm hỗ trợ trong hội thoại, không tự kê điều trị. 可以先说… giúp người kia tổ chức thông tin.",
            "应该 + verb suggests what should be done, with 不应该 as its negation. 先不要 temporarily postpones an action. In this dialogue a friend suggests informing or seeking help rather than prescribing treatment. 可以先说… helps organize the account.",
            "应该加动词表示建议，不应该是否定。先不要表示先暂缓某动作。在对话中朋友建议告知情况或寻求帮助，不代替医生给治疗方案。可以先说……帮助对方组织信息。",
          ],
          [
            [
              "你应该告诉老师。",
              "Nǐ yīnggāi gàosu lǎoshī.",
              "Bạn nên báo cô giáo.",
              "You should inform the teacher.",
              "建议联系相关人员。",
            ],
            [
              "先不要去游泳。",
              "Xiān bù yào qù yóuyǒng.",
              "Trước mắt đừng đi bơi.",
              "Do not go swimming for now.",
              "暂缓原计划，先处理眼前情况。",
            ],
          ],
        ),
      ],
      vocabulary: vocab(
        "舒服|shūfu|dễ chịu|comfortable|身体或心情舒适;头|tóu|đầu|head|身体部位;疼|téng|đau|hurt|疼痛的感觉;累|lèi|mệt|tired|疲倦;开始|kāishǐ|bắt đầu|begin|进入一个过程;应该|yīnggāi|nên|should|提出建议或应当;告诉|gàosu|nói cho biết|tell|向他人说明;校医室|xiàoyīshì|phòng y tế trường|school clinic|学校提供医疗服务的地方;医生|yīshēng|bác sĩ|clinician|诊疗专业人员;药|yào|thuốc|medicine|用于诊疗的药品;检查|jiǎnchá|kiểm tra|examine|查看情况;请假|qǐng jià|xin nghỉ|request leave|向负责人申请暂时不参加",
      ),
      questions: [
        choice(
          "安从什么时候开始不舒服？",
          ["今天早上", "上星期", "明天下午"],
          "今天早上",
          "安明确说明今天早上开始。",
        ),
        choice(
          "安是否已经自己吃药？",
          ["没有", "吃了两次", "正文说每天吃"],
          "没有",
          "安说没有自己吃药。",
        ),
        choice(
          "医生先准备做什么？",
          ["问问题再检查", "让林月开药", "直接安排游泳"],
          "问问题再检查",
          "医生会先问几个问题，再检查。",
        ),
        choice(
          "询问疼痛位置，哪句合适？",
          ["哪里疼？", "疼几点钱？", "谁药几本？"],
          "哪里疼？",
          "哪里针对位置而不是原因或价格。",
        ),
        choice(
          "‘先不要去游泳’主要表示什么？",
          ["暂缓原活动", "永远不会游泳", "昨天没游过泳"],
          "暂缓原活动",
          "先不要把当前动作暂时放后，不表示永久缺乏技能。",
        ),
        choice(
          "朋友的建议是什么？",
          ["告诉老师并去寻求帮助", "自行确定病因", "不用回答医生"],
          "告诉老师并去寻求帮助",
          "正文不让朋友代替医生诊断或治疗。",
        ),
        typing(
          "补全：你___告诉老师。表示建议。",
          "应该",
          "应该提出应当做的建议。",
        ),
      ],
      pronunciation: [
        pron("舒服；告诉", "shūfu; gàosu", [
          "fu và su trong hai từ thường nhẹ. s của su khác sh của shū; nghe đủ hai âm tiết, đừng gộp thành một nguyên âm dài.",
          "fu and su are commonly neutral-toned in these words. The s in su differs from sh in shū; retain two syllables rather than one long vowel.",
          "这两个词的fu、su常读轻声。su的s不同于shū的sh，要保留两音节，不合并成长元音。",
        ]),
        pron("头疼；检查", "tóu téng; jiǎnchá", [
          "头疼 có hai thanh 2 nhưng hai âm tiết riêng. 检 kết thúc n, 疼 kết thúc ng. Luyện chậm rồi nói rõ thời gian bắt đầu, vì mốc thời gian quan trọng hơn đọc thật nhanh.",
          "头疼 has two separate rising-tone syllables. 检 ends in n and 疼 in ng. Practise slowly and make onset time intelligible; speed is less important than usable information.",
          "头疼是两个独立的第二声音节，检以n、疼以ng结尾。先慢练，再把开始时间说清楚，信息可懂比速度重要。",
        ]),
      ],
      tasks: [
        task(
          "writing",
          [
            "Viết lời nhắn xin nghỉ: triệu chứng, mốc thời gian, nơi định tìm hỗ trợ và phần bài học sẽ hỏi lại.",
            "Write a leave message with symptoms, onset, where you will seek help and what classwork you will ask about.",
            "写请假信息，说明症状、开始时间、求助地点和稍后要问的课程内容。",
          ],
          "老师，我从今天早上开始头疼，也觉得很累，想先去校医室。今天可能不能上课。我会请同学告诉我作业，明天再向您问清楚。",
          [
            "Thông báo cụ thể, không tự khẳng định chẩn đoán.",
            "Give specific information without claiming a diagnosis.",
            "信息具体，不自行断定诊断。",
          ],
          [
            "Dùng 从…开始 và 可能/想 để phân biệt sự kiện với dự định.",
            "Use 从…开始 and 可能/想 to separate facts and plans.",
            "用从……开始、可能、想区分事实与计划。",
          ],
        ),
        task(
          "speaking",
          [
            "Đóng vai trao đổi ở phòng y tế: nêu vấn đề, thời gian và hỏi cần thêm thông tin gì.",
            "Role-play a clinic exchange: report a concern, onset and ask what further information is needed.",
            "扮演校医室交流，说明问题、开始时间并询问还需哪些信息。",
          ],
          "医生，我从今天早上开始头疼，昨天睡得很晚。我还没自己吃药。请问，您需要知道什么？我可以先说症状，再回答您的问题。",
          [
            "Nêu triệu chứng và thời gian, biết hỏi để bổ sung.",
            "State symptoms and timing and request clarification.",
            "说明症状和时间，并询问如何补充信息。",
          ],
          [
            "Không bịa nguyên nhân; dùng 还没 chính xác cho hành động chưa làm.",
            "Do not invent causes and use 还没 accurately for non-occurrence.",
            "不编造原因，未做的动作用还没表达。",
          ],
        ),
      ],
      review: [
        [
          "Tách lời nhắn thành ‘đã biết’, ‘dự định’, ‘cần hỏi’ trước khi đọc lại.",
          "Separate a message into known facts, intentions and questions before rereading.",
          "把信息分成已知事实、打算与需询问事项再复读。",
        ],
        [
          "Đổi sang tình huống đau chân và giữ cách hỏi vị trí/thời gian, không suy cùng nguyên nhân.",
          "Change to a leg-pain scenario while preserving location/onset questions without assuming the same cause.",
          "换成腿疼情境，保留部位与时间问法，不假设同一原因。",
        ],
      ],
    },
    {
      title: [
        "Học thế nào cho rõ?",
        "Explaining how well an action is done",
        "说明动作做得怎样",
      ],
      text: "李老师：最近你们练习得怎么样？林：我每天读十分钟，读得比以前清楚，可是说得还不够自然。安：我写汉字写得很慢，不过比以前认真。老师：慢一点没关系，先看清笔顺，再写。林：我听得懂简单的话，但是一紧张就忘记词。老师：你可以先说短句，觉得太快的时候请对方再说一遍。安：我的朋友每天陪我练习，我们先听录音，再互相提问。老师：很好，练习不只是重复。你们今天先介绍自己的周末，再问对方一个新的问题。林：我会把不清楚的地方记下来，下次再试。",
      translation: [
        "Lâm đọc 10 phút mỗi ngày, rõ hơn trước nhưng nói chưa đủ tự nhiên. An viết chậm nhưng cẩn thận hơn. Cô nói chậm không sao, cần xem rõ thứ tự nét. Lâm hiểu lời đơn giản nhưng căng thẳng thì quên từ; có thể bắt đầu bằng câu ngắn và xin nhắc lại. An luyện với bạn: nghe rồi hỏi nhau. Cô nhấn mạnh không chỉ lặp lại mà giới thiệu cuối tuần và hỏi câu mới. Lâm sẽ ghi phần chưa rõ để thử lần sau.",
        "Lin reads ten minutes daily and is clearer than before but not yet natural in speaking. An writes slowly but more carefully. The teacher prioritizes clear stroke order. Lin understands simple speech but forgets words when nervous; short sentences and repetition requests can help. An listens and exchanges questions with a friend. The teacher asks for a weekend introduction plus a new question rather than mere repetition. Lin will note unclear parts for another attempt.",
        "林月与安说明朗读、说话和写字的进步与困难。老师允许放慢速度，强调看清笔顺、短句表达和主动请求复述。两人要把听录音、介绍周末和互相提问结合，记录不清楚处，再练习。",
      ],
      objectives: [
        [
          "Mô tả độ rõ, nhanh và cẩn thận với 得.",
          "Describe clarity, speed and care using 得.",
          "用得说明动作的清楚、速度和认真程度。",
        ],
        [
          "Lập kế hoạch luyện lại dựa trên khó khăn cụ thể.",
          "Plan another practice attempt from specific difficulties.",
          "根据具体困难安排再次练习。",
        ],
      ],
      points: [
        point(
          ["Bổ ngữ mức độ 得", "Degree complements with 得", "得字程度补语"],
          [
            "V + 得 + cụm tính từ nói hành động làm thế nào: 读得很清楚. Với tân ngữ, có thể lặp động từ: 写汉字写得很慢. 不够自然 là mức chưa đủ, không phải chưa từng nói. Phân biệt 的 sở hữu, 得 sau hành động mô tả mức độ; cả hai có thể đọc de nhẹ nhưng viết khác.",
            "Verb + 得 + adjective phrase describes how an action is performed: 读得很清楚. With an object, repeat the verb when needed: 写汉字写得很慢. 不够自然 describes an insufficient degree, not a lack of experience. Possessive 的 and degree 得 may both be light de but have different functions.",
            "动词加得加形容词说明动作做得怎样，如读得很清楚。有宾语时可复现动词，如写汉字写得很慢。不够自然表示程度不足，不是没说过。领属的与程度得都可读轻声de，但功能和写法不同。",
          ],
          [
            [
              "她读得很清楚。",
              "Tā dú de hěn qīngchu.",
              "Cô ấy đọc rất rõ.",
              "She reads very clearly.",
              "得后说明读的表现。",
            ],
            [
              "我写汉字写得很慢。",
              "Wǒ xiě Hànzì xiě de hěn màn.",
              "Tôi viết chữ Hán chậm.",
              "I write Chinese characters slowly.",
              "宾语汉字后复现写连接程度。",
            ],
          ],
        ),
        point(
          [
            "Xin nhắc lại và luyện chủ động",
            "Asking for repetition and active practice",
            "请求复述与主动练习",
          ],
          [
            "再说一遍 yêu cầu lặp toàn bộ một lượt, 慢一点 yêu cầu tốc độ. 一…就… ở đây nói khi căng thẳng là quên từ ngay, không chỉ là một sự kiện đã xảy ra. Khi đánh giá kỹ năng, mô tả vấn đề quan sát được; đọc nhanh không tự bằng nói đúng hay giao tiếp tốt.",
            "再说一遍 requests one full repetition; 慢一点 requests slower speed. 一…就… here describes what happens as soon as nervousness arises, not only one past event. Describe observable difficulties when evaluating skill; speed does not automatically equal correctness or communication.",
            "再说一遍请求完整复述，慢一点调整速度。一……就……在这里说明一紧张就发生的反应，不只叙述一次过去事件。评价技能应说可观察的问题，读得快不自动等于正确或沟通好。",
          ],
          [
            [
              "请再说一遍。",
              "Qǐng zài shuō yī biàn.",
              "Xin nói lại một lần.",
              "Please say it again.",
              "用遍计算完整重复。",
            ],
            [
              "我一紧张就忘词。",
              "Wǒ yī jǐnzhāng jiù wàng cí.",
              "Hễ căng thẳng tôi quên từ.",
              "I forget words as soon as I get nervous.",
              "说明条件与紧接反应。",
            ],
          ],
        ),
      ],
      vocabulary: vocab(
        "最近|zuìjìn|gần đây|recently|近期;练习|liànxí|luyện tập|practise|反复尝试提升技能;清楚|qīngchu|rõ|clear|容易听见或理解;自然|zìrán|tự nhiên|natural|不生硬;认真|rènzhēn|cẩn thận nghiêm túc|careful or serious|专心而仔细;不够|bù gòu|chưa đủ|not enough|未达到所需程度;笔顺|bǐshùn|thứ tự nét|stroke order|书写笔画的次序;简单|jiǎndān|đơn giản|simple|不复杂;短句|duǎnjù|câu ngắn|short sentence|长度较短的句子;遍|biàn|lượt từ đầu đến cuối|complete repetition|完整进行一次的单位;互相|hùxiāng|lẫn nhau|each other|相互进行;重复|chóngfù|lặp lại|repeat|再次出现或进行",
      ),
      questions: [
        choice(
          "林月每天读多久？",
          ["十分钟", "一小时", "五秒"],
          "十分钟",
          "她每天读十分钟。",
        ),
        choice(
          "安的写字有哪些特点？",
          ["慢但更认真", "快且不用笔顺", "从来没有写过"],
          "慢但更认真",
          "他说写得慢，但比以前认真。",
        ),
        choice(
          "今天老师要求什么？",
          ["介绍周末并问一个新问题", "只重复同一个字", "立即读最快"],
          "介绍周末并问一个新问题",
          "活动需要主动交换信息，而非只有重复。",
        ),
        choice(
          "填空：她读___很清楚。",
          ["得", "的", "地"],
          "得",
          "得连接动作与表现程度。",
        ),
        choice(
          "有宾语汉字时，哪句合适？",
          ["我写汉字写得很慢。", "我写得汉字很慢。", "我得写汉字很慢。"],
          "我写汉字写得很慢。",
          "复现写使宾语和程度表达清楚。",
        ),
        choice(
          "请对方完整重说一遍，用哪句？",
          ["请再说一遍。", "请不够说。", "请互相十。"],
          "请再说一遍。",
          "遍计算完整的重复。",
        ),
        typing(
          "补全：我一紧张___忘词。",
          "就",
          "一…就…连接条件与紧接发生的反应。",
        ),
      ],
      pronunciation: [
        pron("的；得", "de; de", [
          "的 và 得 ở những câu này đều nhẹ de nhưng không thay chữ cho nhau. Nghe cả kết cấu, không kỳ vọng nhận ra chức năng chỉ từ một âm tiết de.",
          "的 and 得 are both light de here but are not interchangeable in writing. Listen to the whole construction rather than expecting de alone to reveal its function.",
          "这里的、得都读轻声de，但写法不能互换。听完整结构，不能只靠一个de音判断功能。",
        ]),
        pron("认真；重复", "rènzhēn; chóngfù", [
          "Nhận ra n cuối 认/真 và ng cuối 重. 重 trong 重复 đọc chóng, khác zhòng nghĩa nặng; đây là từ ghép có cách đọc riêng.",
          "Contrast n in 认/真 with ng in 重. 重 is chóng in 重复, unlike zhòng meaning heavy; learn the pronunciation of the compound.",
          "辨别认、真的n尾与重的ng尾。重复的重读chóng，不是表示重量的zhòng，应学习复合词读音。",
        ]),
      ],
      tasks: [
        task(
          "writing",
          [
            "Viết nhật ký luyện: điều làm rõ hơn, điều còn yếu, ví dụ và hoạt động lần sau.",
            "Write a practice log with progress, a remaining difficulty, an example and a next activity.",
            "写练习记录，说明进步、困难、例子及下一次活动。",
          ],
          "我现在读得比以前清楚，可是说得还不够自然。我一紧张就忘词。下次我先说短句，再请朋友提问，不清楚时请他再说一遍。",
          [
            "Có quan sát cụ thể và bước luyện phù hợp.",
            "Include a specific observation and a matching practice step.",
            "有具体观察和相应练习步骤。",
          ],
          [
            "Dùng 得 đúng sau động từ và không đánh đồng tốc độ với trình độ.",
            "Place 得 after the verb without equating speed with proficiency.",
            "得的位置正确，不把速度等同水平。",
          ],
        ),
        task(
          "speaking",
          [
            "Nói với bạn một khó khăn và xin hai điều chỉnh giúp hiểu lời nói.",
            "Explain a difficulty to a partner and request two adjustments for comprehension.",
            "向同伴说明困难，并请求两种有助理解的调整。",
          ],
          "我能听懂简单的话，可是你说得太快时我不太清楚。请慢一点，再说一遍。我会先回答短句，再问你一个新的问题。",
          [
            "Nêu rõ khó khăn và hai yêu cầu cụ thể.",
            "State the difficulty and two specific requests.",
            "明确说明困难与两个请求。",
          ],
          [
            "Dùng 慢一点/再说一遍 lịch sự và 得 mô tả biểu hiện.",
            "Use polite 慢一点/再说一遍 and 得 for performance.",
            "礼貌使用慢一点、再说一遍及程度得。",
          ],
        ),
      ],
      review: [
        [
          "Chọn đúng 的/得 trong ba câu tự viết và giải thích chức năng.",
          "Choose 的/得 in three self-written sentences and explain their roles.",
          "在三个自写句中选择的或得并解释功能。",
        ],
        [
          "Luyện lại cùng chủ đề nhưng câu hỏi mới, ghi thay đổi dễ quan sát.",
          "Practise the same topic with new questions and note an observable change.",
          "同主题换新问题再练，记录可观察变化。",
        ],
      ],
    },
    {
      title: [
        "Chuyến đi do mình chọn",
        "An independently planned trip",
        "自己选择的旅行",
      ],
      text: "林月和安准备周末去河边的小城。林：天气预报说星期六可能下雨，星期日会晴。安：那我们星期日去吧。坐火车比坐汽车快，但是票贵一点。林：我没去过那里，想看看旧街，也想尝尝当地的面。安：我去过一次，记得车站离旧街不远。我们先坐火车去，再走路到河边。林：如果店里人太多，就先去公园，晚一点吃饭。安：可以。我已经查了回程时间，末班火车七点半开。林：我们应该六点到站，不要只顾拍照。安：我会带水，你能带地图吗？林：能。我正在把地址写在本子上，手机没电也可以看。",
      translation: [
        "Họ định đến thị trấn ven sông cuối tuần. Dự báo thứ bảy có thể mưa, chủ nhật nắng nên chọn chủ nhật. Tàu nhanh hơn xe nhưng vé hơi đắt. Lâm chưa từng đến, muốn xem phố cũ và thử mì địa phương; An từng đi một lần, ga không xa phố. Họ đi tàu rồi đi bộ. Nếu quán đông sẽ ra công viên, ăn muộn. Chuyến về cuối lúc 7 giờ 30 nên nên đến ga lúc 6. An mang nước, Lâm ghi địa chỉ trên sổ làm dự phòng khi điện thoại hết pin.",
        "They choose Sunday for a riverside town because Saturday may be rainy and Sunday clear. The train is faster but dearer than the bus. Lin wants to see the old streets and try local noodles; An has visited once and knows the station is nearby. If the restaurant is crowded they will visit the park first. The last train leaves at seven-thirty, so they plan to reach the station at six. An brings water; Lin writes addresses in a notebook in case her phone runs out.",
        "两人依据天气、费用、速度和已有经历安排河边小城一日游，讨论人多时的替代方案，并确认末班火车和到站时间。安带水，林月准备纸质地址，避免只依赖手机。计划包含条件、职责和回程限制。",
      ],
      objectives: [
        [
          "Tổng hợp thể, so sánh, dự đoán và điều kiện thành kế hoạch nhất quán.",
          "Integrate aspect, comparison, prediction and conditions into a coherent plan.",
          "把体、比较、预测与条件综合成一致计划。",
        ],
        [
          "Phân biệt thông tin đã kiểm tra, dự báo và phương án dự phòng.",
          "Distinguish checked facts, forecasts and backup options.",
          "区分已核实信息、预测与备用方案。",
        ],
      ],
      points: [
        point(
          [
            "Độ chắc chắn của kế hoạch",
            "How certain a plan is",
            "计划的确定程度",
          ],
          [
            "已经查了 nói việc kiểm tra đã xảy ra, 可能下雨 báo khả năng, 会晴 nêu dự đoán theo dự báo. Các câu không có cùng độ chắc chắn. Nếu A thì B dùng 如果…就… để ghi phương án tùy điều kiện. Khi thay một mốc giờ, kiểm tra các bước sau còn hợp lý.",
            "已经查了 reports a completed check; 可能下雨 marks possibility and 会晴 a forecast prediction. They have different certainty. 如果…就… records a conditional alternative. When changing one time, recheck the coherence of later steps.",
            "已经查了说明核查发生，可能下雨表示可能性，会晴是基于预报的预测，确定程度不同。如果……就……给出条件安排。改变一个时间后要核对后续步骤是否仍合理。",
          ],
          [
            [
              "如果人太多，就晚一点吃饭。",
              "Rúguǒ rén tài duō, jiù wǎn yīdiǎn chīfàn.",
              "Nếu quá đông thì ăn muộn chút.",
              "If it is too crowded, eat a little later.",
              "给出有条件的替代安排。",
            ],
            [
              "我已经查了回程时间。",
              "Wǒ yǐjīng chá le huíchéng shíjiān.",
              "Tôi đã tra giờ chuyến về.",
              "I have checked the return times.",
              "把已做的核查与预测区分。",
            ],
          ],
        ),
        point(
          [
            "Kinh nghiệm và phân công",
            "Experience and responsibilities",
            "经历与分工",
          ],
          [
            "去过一次 hỗ trợ quyết định nhưng không chứng minh mọi điều vẫn như cũ. 会带水 là kế hoạch/cam kết, 能带地图吗 hỏi điều kiện hỗ trợ. 在把地址写… có 在 cho hành động đang thực hiện; cấu trúc 把 sẽ học riêng ở cấp sau. Dùng 先…再… và địa điểm rõ để kế hoạch có thể thực hiện.",
            "去过一次 informs a decision but does not prove all conditions remain unchanged. 会带水 commits to a task and 能带地图吗 asks whether help is feasible. 在 in 在把地址写… marks ongoing work; 把 will be taught separately. Explicit 先…再… steps and locations make plans usable.",
            "去过一次能提供参考，但不保证情况仍相同。会带水表示计划承诺，能带地图吗询问是否有条件帮忙。在把地址写……中的在表示进行，把字句下一阶段细学。明确先再顺序和地点使计划可执行。",
          ],
          [
            [
              "我会带水，你能带地图吗？",
              "Wǒ huì dài shuǐ, nǐ néng dài dìtú ma?",
              "Tôi mang nước, bạn mang bản đồ được không?",
              "I will bring water; can you bring the map?",
              "用不同情态表达分工。",
            ],
            [
              "先坐火车，再走到河边。",
              "Xiān zuò huǒchē, zài zǒu dào hébiān.",
              "Đi tàu trước rồi đi bộ đến bờ sông.",
              "Take the train first, then walk to the river.",
              "交通与步行按顺序连接。",
            ],
          ],
        ),
      ],
      vocabulary: vocab(
        "河边|hébiān|ven sông|riverside|河的旁边;天气预报|tiānqì yùbào|dự báo thời tiết|weather forecast|预计天气的信息;可能|kěnéng|có thể|possibly|表示不确定可能性;晴|qíng|trời quang|clear weather|无雨且云少;汽车|qìchē|xe ô tô|motor vehicle|道路交通车辆;贵|guì|đắt|expensive|价格高;旧街|jiùjiē|phố cũ|old street|较早形成的街道;当地|dāngdì|địa phương|local|所在地区;回程|huíchéng|chuyến về|return journey|返回的旅程;只顾|zhǐgù|chỉ lo làm|focus only on|忽略其他事;地图|dìtú|bản đồ|map|表示地点路线的图;没电|méi diàn|hết pin hoặc điện|out of power|缺少可用电能",
      ),
      questions: [
        choice(
          "为什么选星期日？",
          ["预报星期日会晴", "星期六票免费", "旧街只在周一开"],
          "预报星期日会晴",
          "选择依据是天气预报，不是确认一定无雨。",
        ),
        choice(
          "火车与汽车相比怎样？",
          ["快但票贵一点", "慢且免费", "一样快且一样贵"],
          "快但票贵一点",
          "两项比较分别是速度和票价。",
        ),
        choice(
          "如果店里人多怎么办？",
          ["先去公园再吃饭", "错过末班车", "不带水"],
          "先去公园再吃饭",
          "条件方案调整吃饭顺序。",
        ),
        choice(
          "哪一项是已经完成的检查？",
          ["回程时间", "保证周日一定晴", "所有店都不排队"],
          "回程时间",
          "安说已经查了回程时间。",
        ),
        choice(
          "末班火车几点开？",
          ["七点半", "六点", "一点半"],
          "七点半",
          "六点是计划到站时间。",
        ),
        choice(
          "‘我去过一次’能保证情况都没变吗？",
          ["不能，需要核实", "能，过就表示永久事实", "表示还没去"],
          "不能，需要核实",
          "过去经历不保证当前条件。",
        ),
        typing("补全：___店里人太多，就先去公园。", "如果", "如果引出条件。"),
      ],
      pronunciation: [
        pron("天气；星期日", "tiānqì; xīngqīrì", [
          "Tiếng n ở cuối 天 khác ng cuối 星. 日 có thanh 4; không đọc rì như tên chữ r tiếng Anh. Đọc mốc ngày rõ để người nghe không nhầm thứ bảy/chủ nhật.",
          "Final n in 天 differs from ng in 星. 日 has tone 4 and is not the English letter name r. State the weekday clearly to avoid Saturday/Sunday confusion.",
          "天的n尾不同于星的ng尾，日读第四声rì，不是英语字母r的名称。把星期说清，避免周六与周日混淆。",
        ]),
        pron("地图；可能", "dìtú; kěnéng", [
          "地图 có d ít bật khí và t bật khí hơn. 可能 có thanh 3 rồi 2, không áp luật hai thanh 3 để biến kě thành ké. Quy tắc nối âm cần đúng chuỗi thanh.",
          "地图 contrasts less-aspirated d and more-aspirated t. 可能 has tones 3 then 2, so the two-third-tone rule does not change kě into ké. Sandhi rules depend on the actual sequence.",
          "地图对比d少送气和t送气。可能为第三声加第二声，不应用双第三声规则把kě变ké；变调取决于真实声调序列。",
        ]),
      ],
      tasks: [
        task(
          "writing",
          [
            "Lập chuyến một ngày có so sánh phương tiện, giờ về, hai phân công và phương án nếu trời đổi.",
            "Plan a day trip with transport comparison, return time, two responsibilities and a weather backup.",
            "写一日游计划，包括交通比较、回程时间、两项分工及天气备用方案。",
          ],
          "星期日我们坐火车去河边，火车比汽车快一点。我已经查了回程，七点半有末班车。我带水，林月带地图。如果下雨，就先去图书馆。",
          [
            "Kế hoạch có trách nhiệm, giới hạn giờ và phương án điều kiện.",
            "Give responsibilities, a time limit and a conditional alternative.",
            "有职责、时间限制和条件替代方案。",
          ],
          [
            "Phân biệt đã tra 了 với dự đoán 会/可能 và điều kiện 如果.",
            "Distinguish a checked 了 event from 会/可能 predictions and 如果 conditions.",
            "区分已核查事件、会或可能的预测及如果条件。",
          ],
        ),
        task(
          "speaking",
          [
            "Thuyết phục bạn chọn phương án nhưng nêu một bất lợi và hỏi xác nhận vai trò.",
            "Recommend an option while acknowledging a drawback and confirming responsibilities.",
            "推荐一个方案，同时说明缺点并确认分工。",
          ],
          "我建议星期日去，预报说会晴。火车比汽车快，可是贵一点。我已经查了末班车，我们六点到站。我带水，你可以带地图吗？如果下雨，我们换计划。",
          [
            "Có lựa chọn, lý do, bất lợi và câu hỏi phân công.",
            "Include a choice, reason, drawback and responsibility question.",
            "有选择、理由、缺点及分工问题。",
          ],
          [
            "Không nói dự báo như bảo đảm; dùng so sánh và điều kiện rõ.",
            "Do not present forecasts as guarantees; make comparisons and conditions clear.",
            "不把预测说成保证，比较和条件表达清楚。",
          ],
        ),
      ],
      review: [
        [
          "Gạch dưới thông tin đã xác minh, khoanh dự đoán và đóng khung phương án điều kiện.",
          "Underline checked facts, circle predictions and box conditional options.",
          "给已核实信息画线、预测画圈、条件安排加框。",
        ],
        [
          "Đổi ngày, giá và chuyến cuối rồi kiểm tra toàn bộ lịch còn khả thi.",
          "Change the date, prices and last train and recheck the entire itinerary.",
          "更换日期、价格与末班车，再检查全程是否可行。",
        ],
      ],
    },
  ] satisfies Draft[]
).map(make);

export const lessons = initialLessons.map(withFullSecondBandRendition);
