import type { Course } from "../../../packages/contracts/index.js";
import type { ContentLesson, ContentQuestion } from "../content-types.js";
export const course: Course = {
  id: "en-b1",
  language: "en",
  title: { vi: "Tiếng Anh B1", en: "English B1", zh: "英语B1" },
  description: {
    vi: "Kể trải nghiệm, xử lý vấn đề thường ngày và giải thích ý kiến bằng lý do.",
    en: "Build connected narratives, solve everyday problems and explain opinions with reasons.",
    zh: "连贯叙述经历，解决日常问题，并以理由解释观点。",
  },
  level: "B1",
  lessonCount: 12,
  script: "Latin",
};
const l = (vi: string, en: string, zh: string) => ({ vi, en, zh });
const v = (term: string, vi: string, en: string, zh: string) => ({
  term,
  meaning: l(vi, en, zh),
});
const ex = (text: string, vi: string, zh: string) => ({
  text,
  translation: l(vi, text, zh),
});
const c = (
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
const t = (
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
type Unit = NonNullable<ContentLesson["unit"]>;
type Draft = Omit<
  ContentLesson,
  | "id"
  | "courseId"
  | "level"
  | "position"
  | "version"
  | "audioLocale"
  | "unit"
  | "questions"
> & {
  translation: [string, string];
  questions: Omit<ContentQuestion, "id">[];
  unit: Omit<Unit, "band" | "readingTranslation" | "sources">;
};
const task = (
  kind: "writing" | "speaking",
  prompt: ReturnType<typeof l>,
  model: string,
  rubric: ReturnType<typeof l>[],
): Unit["tasks"][number] => ({
  id: "",
  kind,
  prompt,
  model,
  minLength: kind === "writing" ? 90 : 70,
  maxLength: kind === "writing" ? 170 : 130,
  lengthUnit: "words",
  rubric,
});
const rotateChoices = (question: Omit<ContentQuestion, "id">) => {
  if (!question.options) return question;
  const offset =
    [...question.prompt].reduce((sum, char) => sum + char.charCodeAt(0), 0) %
    question.options.length;
  return {
    ...question,
    options: [
      ...question.options.slice(offset),
      ...question.options.slice(0, offset),
    ],
  };
};
function lesson(position: number, draft: Draft): ContentLesson {
  const id = `en-b1-${String(position).padStart(2, "0")}`;
  const { translation, questions, unit, ...body } = draft;
  return {
    ...body,
    id,
    courseId: "en-b1",
    position,
    level: 3,
    version: 1,
    audioLocale: "en-US",
    questions: questions.map((question, index) => ({
      ...rotateChoices(question),
      id: `${id}-q${index + 1}`,
    })),
    unit: {
      ...unit,
      band: "B1",
      readingTranslation: l(translation[0], body.text, translation[1]),
      tasks: unit.tasks.map((item) => ({ ...item, id: `${id}-${item.kind}` })),
      sources: [
        {
          title:
            "Council of Europe: CEFR Companion volume (2020), independent-user communication; authoring reference",
          url: "https://rm.coe.int/common-european-framework-of-reference-for-languages-learning-teaching/16809ea0d4",
        },
      ],
    },
  };
}
export const lessons: ContentLesson[] = [
  lesson(1, {
    title: l("Một lối về khác", "A different route home", "另一条回家的路"),
    skill: "reading",
    minutes: 30,
    text: `Last Friday, Maya was cycling home when she noticed a crowd beside the footbridge. A delivery van had hit the bridge that morning, and the council had closed it. She usually crossed there because the main road was busy. Now her normal twenty-minute journey seemed impossible.

While she was checking a map on her phone, an older man asked whether she needed help. He suggested the small ferry a kilometre down the river. Maya had never used it, but she decided to try. At the landing, several neighbours were waiting. One woman was carrying a cake; another was pushing a bicycle with a flat tyre. They began sharing stories about the unexpected change to their evening.

The ferry arrived just as a light rain started. During the crossing, Maya realised that she had left her shopping bag at the landing. The driver could not turn back immediately, so he called his colleague on the other side. The colleague found the bag and brought it across on the next boat. Maya waited under a shelter and helped the woman protect her cake from the rain.

She reached home an hour later than usual. Her dinner was cold, but the story made her brother laugh. The next morning, she wrote a message thanking the ferry staff. She also saved their timetable. A difficult journey had introduced her to a service, and to people, that she had passed for years without noticing.`,
    translation: [
      "Thứ Sáu vừa rồi, Maya đang đạp xe về nhà thì thấy một đám đông cạnh cầu đi bộ. Một xe giao hàng đã đâm vào cầu sáng hôm đó và chính quyền đã đóng cầu. Cô thường đi qua đó vì đường lớn đông xe. Giờ chuyến đi hai mươi phút quen thuộc có vẻ không thực hiện được. Trong lúc xem bản đồ điện thoại, một ông lớn tuổi hỏi cô có cần giúp không. Ông gợi ý đi chuyến phà nhỏ cách đó một kilômét xuôi theo sông. Maya chưa từng dùng phà nhưng quyết định thử. Ở bến, vài người hàng xóm đang đợi. Một phụ nữ mang bánh; người khác dắt xe đạp bị xẹp lốp. Họ kể cho nhau về thay đổi bất ngờ trong buổi tối. Phà đến đúng lúc mưa nhẹ bắt đầu. Khi đang qua sông, Maya nhận ra mình đã để túi mua hàng ở bến. Người lái không thể quay lại ngay nên gọi đồng nghiệp bên kia. Người đồng nghiệp tìm thấy túi và mang sang bằng chuyến tiếp theo. Maya đợi dưới mái che và giúp người phụ nữ bảo vệ bánh khỏi mưa. Cô về nhà muộn hơn thường lệ một tiếng. Bữa tối đã nguội nhưng câu chuyện khiến em trai cô bật cười. Sáng hôm sau cô viết lời cảm ơn nhân viên phà và lưu lịch chạy. Chuyến đi khó khăn đã giúp cô biết một dịch vụ và những con người mà suốt nhiều năm cô vẫn đi ngang qua mà không chú ý.",
      "上周五，玛雅正骑车回家，忽然看见人行桥旁围着一群人。当天早晨，一辆送货车撞了桥，市政部门已经把桥关闭了。她通常走这里，因为主路车辆很多。现在，平常二十分钟的路程似乎无法完成。她正在手机上查看地图时，一位老人问她是否需要帮助。他建议她去河流下游一公里处坐小渡船。玛雅从未坐过那条渡船，但决定试一试。码头上，几位邻居正在等候。一位女士拿着蛋糕，另一位推着轮胎没气的自行车。大家开始聊起这个晚上意外的变化。渡船到达时，刚好下起小雨。过河时，玛雅发现自己把购物袋留在了码头。船夫不能马上回头，于是打电话给对岸的同事。同事找到了袋子，乘下一班船送过来。玛雅在雨棚下等待，并帮助那位女士保护蛋糕。她比平时晚一个小时到家。晚饭已经凉了，但这个故事让弟弟笑了。第二天早上，她写了留言感谢渡船工作人员，还保存了时刻表。一次困难的旅程让她认识了一个服务和一些人；多年来，她一直从他们身边经过，却没有注意到。",
    ],
    explanation: l(
      "Phân biệt hành động đang diễn ra, sự kiện xen vào và nguyên nhân xảy ra trước. Kể chuyện theo thứ tự nhưng chỉ dùng quá khứ hoàn thành khi cần làm rõ việc trước đó.",
      "Separate background actions, interrupting events and earlier causes. Organise the story clearly; use past perfect when the earlier timing matters.",
      "区分正在发生的背景动作、插入事件和更早的原因。按清楚的顺序叙述，只在需要说明先后关系时使用过去完成时。",
    ),
    vocabulary: [
      v("crowd", "đám đông", "a large group of people", "人群"),
      v("footbridge", "cầu đi bộ", "a bridge for pedestrians", "人行桥"),
      v(
        "delivery van",
        "xe giao hàng",
        "a vehicle carrying deliveries",
        "送货车",
      ),
      v(
        "council",
        "chính quyền địa phương",
        "the local public authority",
        "地方政府",
      ),
      v("journey", "chuyến đi", "travel from one place to another", "旅程"),
      v("ferry", "phà", "a boat carrying people across water", "渡船"),
      v("landing", "bến lên xuống", "a place where boats stop", "码头"),
      v("flat tyre", "lốp xẹp", "a tyre without enough air", "没气的轮胎"),
      v("crossing", "lượt qua sông", "a trip across water or a road", "横渡"),
      v("colleague", "đồng nghiệp", "someone you work with", "同事"),
      v("shelter", "chỗ trú", "a place giving protection", "遮蔽处"),
      v("timetable", "lịch chạy", "a schedule of departures", "时刻表"),
    ],
    questions: [
      c(
        "Why did Maya normally use the footbridge?",
        [
          "The main road was busy.",
          "The ferry was expensive.",
          "Her brother worked there.",
        ],
        "The main road was busy.",
        "The opening paragraph connects the bridge choice to traffic.",
      ),
      c(
        "What happened before Maya saw the crowd?",
        [
          "A van hit the bridge.",
          "She lost her shopping bag.",
          "The ferry driver called her.",
        ],
        "A van hit the bridge.",
        "The accident happened that morning, before her journey.",
      ),
      c(
        "What was Maya doing when the man spoke to her?",
        ["Checking a map", "Crossing the river", "Writing a thank-you message"],
        "Checking a map",
        "The continuous action provides the background to his question.",
      ),
      c(
        "Why did the bag return on a later boat?",
        [
          "The driver could not turn back immediately.",
          "The driver had to wait for the bridge to reopen.",
          "The bridge had reopened.",
        ],
        "The driver could not turn back immediately.",
        "A colleague used the next crossing because the current boat could not turn around.",
      ),
      c(
        "Which sentence best shows an earlier completed event?",
        [
          "She had left her bag at the landing.",
          "She was leaving the ferry now.",
          "She leaves her bag every day.",
        ],
        "She had left her bag at the landing.",
        "Had + past participle places the forgotten bag before her realisation.",
      ),
      c(
        "What did Maya gain despite arriving late?",
        [
          "Knowledge of a local service and neighbours",
          "A faster daily commute immediately",
          "A new way home that was already faster that evening",
        ],
        "Knowledge of a local service and neighbours",
        "The final reflection highlights discovery, not speed or a reward.",
      ),
      t(
        "Complete with the past continuous: While Maya ___ a map, the man spoke to her. (check)",
        "was checking",
        "Use was + -ing for the background action.",
      ),
    ],
    unit: {
      objectives: [
        l(
          "Kể một sự cố theo trình tự rõ ràng.",
          "Tell a clear account of an unexpected incident.",
          "清楚地叙述一次意外事件。",
        ),
        l(
          "Dùng ba dạng quá khứ để phân biệt thời điểm.",
          "Distinguish background, main events and earlier causes with past forms.",
          "用过去时态区分背景、主要事件和更早的原因。",
        ),
      ],
      teachingPoints: [
        {
          title: l(
            "Ba lớp thời gian",
            "Three layers of past time",
            "过去的三个时间层次",
          ),
          explanation: l(
            "Quá khứ đơn kể sự kiện; quá khứ tiếp diễn tạo nền; had + phân từ nói việc trước một mốc quá khứ.",
            "Past simple advances events; past continuous gives background; had + participle places an event before another past point.",
            "一般过去时推进事件，过去进行时提供背景，had加过去分词说明更早的动作。",
          ),
          examples: [
            ex(
              "She was cycling when she saw the crowd.",
              "Cô đang đạp xe thì thấy đám đông.",
              "她骑车时看见了人群。",
            ),
            ex(
              "The council had closed the bridge before she arrived.",
              "Chính quyền đã đóng cầu trước khi cô đến.",
              "她到达前，市政部门已经关闭了桥。",
            ),
          ],
        },
        {
          title: l("Kết nối và kết quả", "Sequence and result", "顺序与结果"),
          explanation: l(
            "While nối hai sự việc cùng lúc; just as chỉ thời điểm trùng nhau; so nêu kết quả.",
            "While links simultaneous actions; just as marks a close timing match; so introduces a result.",
            "while连接同时发生的动作，just as强调时刻相合，so引出结果。",
          ),
          examples: [
            ex(
              "Just as the boat arrived, it began to rain.",
              "Đúng lúc thuyền đến, trời bắt đầu mưa.",
              "船刚到就开始下雨了。",
            ),
            ex(
              "The driver could not return, so he called a colleague.",
              "Người lái không thể quay lại nên gọi đồng nghiệp.",
              "船夫不能返回，所以打电话给同事。",
            ),
          ],
        },
      ],
      pronunciation: [
        {
          text: "She was cycling when she saw the crowd.",
          guide: l(
            "Nhấn CYcling và CROWD; đọc was nhẹ /wəz/ và nối when she.",
            "Stress CYcling and CROWD; reduce was to /wəz/ and link when she smoothly.",
            "重读CYcling和CROWD；was弱读为/wəz/，when she自然连读。",
          ),
        },
      ],
      tasks: [
        task(
          "writing",
          l(
            "Viết 90–170 từ kể một chuyến đi gặp trục trặc: nêu bối cảnh, sự cố trước đó, cách xử lý và kết quả.",
            "Write 90–170 words about a journey that went wrong: include background, an earlier cause, your response and the outcome.",
            "写90–170词，讲述一次受阻的旅程，包括背景、更早的原因、应对办法和结果。",
          ),
          "Yesterday I was travelling to a friend's exhibition when the bus stopped outside town. A tree had fallen across the road during the night. At first I thought I would miss everything. While the driver was explaining the delay, another passenger showed me a walking route to a nearby station. We walked there together and caught a local train. I had forgotten to charge my phone, so I borrowed hers to tell my friend. I arrived forty minutes late, but the exhibition was still open. Afterwards I thanked the passenger and wrote down the alternative route. The delay was frustrating, although I felt more confident about finding a solution next time.",
          [
            l(
              "Mốc thời gian và thứ tự dễ theo dõi.",
              "The timeline and event order are easy to follow.",
              "时间线和事件顺序清晰。",
            ),
            l(
              "Có nền tiếp diễn và một nguyên nhân trước đó đúng.",
              "A continuous background and an earlier cause use suitable past forms.",
              "背景动作和更早原因使用合适的过去时态。",
            ),
            l(
              "Nêu hành động giải quyết và kết quả cụ thể.",
              "The response and outcome include concrete details.",
              "解决行动与结果有具体细节。",
            ),
          ],
        ),
        task(
          "speaking",
          l(
            "Kể 70–130 từ cho bạn nghe về một sự cố, rồi giải thích điều bạn học được; không đọc nguyên văn bài mẫu.",
            "Tell a friend about an incident in 70–130 words, then explain what you learned; use your own details.",
            "用70–130词向朋友讲述一次意外，再说明你学到了什么；使用自己的细节。",
          ),
          "I was waiting for my train last Saturday when the station announced a cancellation. I had bought a ticket for an earlier service, but that train had already left. I asked a member of staff about another route. While she was checking the timetable, I called my sister to explain the delay. Luckily, a bus was leaving from outside the station. The journey took longer, but I arrived safely. I learned to check transport updates before setting off and to ask for help rather than panic.",
          [
            l(
              "Người nghe hiểu được vấn đề và cách xử lý.",
              "The listener can identify the problem and response.",
              "听者能理解问题及应对方法。",
            ),
            l(
              "Nhấn các sự kiện chính và dừng giữa phần chuyện.",
              "Main events receive stress and clear pauses separate stages.",
              "重读主要事件，用停顿区分阶段。",
            ),
            l(
              "Kết thúc bằng một điều rút ra có liên quan.",
              "The ending explains a relevant lesson learned.",
              "结尾说明与事件相关的收获。",
            ),
          ],
        ),
      ],
      review: [
        l(
          "Tôi có phân biệt hành động nền với sự kiện xen vào không?",
          "Did I distinguish background actions from interrupting events?",
          "我是否区分了背景动作和插入事件？",
        ),
        l(
          "Tôi chỉ dùng had khi cần làm rõ việc xảy ra trước?",
          "Did I use had only where earlier timing needed clarification?",
          "我是否只在需要说明先后时使用had？",
        ),
      ],
    },
  }),
  lesson(2, {
    title: l(
      "Ba tháng ở quán sửa đồ",
      "Three months at the repair café",
      "在维修咖啡馆的三个月",
    ),
    skill: "reading",
    minutes: 30,
    text: `For three months, Daniel has volunteered at a repair café in his neighbourhood. Visitors bring broken household objects, and volunteers help them decide whether a repair is possible. Daniel is not an engineer. Before he joined, he had only repaired his own bicycle. However, he has already learned how to replace a lamp cable and clean a noisy fan.

Last Saturday, a visitor brought a radio that belonged to her father. She had tried new batteries, but it still did not work. Daniel checked the connections while an experienced volunteer explained each step. They found a loose wire and repaired it together. When the radio finally played music, the visitor smiled and told them a story about her father. Daniel realised that an object can be valuable for reasons beyond its price.

The café has repaired over fifty objects since January, although some items have been impossible to save. Its organisers have not bought expensive equipment yet. Instead, they have borrowed tools from a local college. They keep a record of every repair so that new volunteers can learn from earlier problems.

Daniel has never earned money from this work, but he has become more patient and confident. He used to throw things away as soon as they stopped working. Now he asks whether someone can help. Next month, he hopes to teach a short session about bicycle brakes. He will not claim to be an expert; he will share the useful things he has learned so far.`,
    translation: [
      "Daniel đã tình nguyện tại một quán sửa đồ trong khu phố được ba tháng. Khách mang đồ gia dụng hỏng đến; tình nguyện viên giúp xác định xem có sửa được không. Daniel không phải kỹ sư. Trước khi tham gia, anh chỉ từng sửa xe đạp của mình. Tuy vậy, anh đã học cách thay dây điện đèn và vệ sinh quạt kêu. Thứ Bảy vừa rồi, một vị khách mang chiếc radio của cha mình tới. Bà đã thử pin mới nhưng máy vẫn không chạy. Daniel kiểm tra các đầu nối trong khi một tình nguyện viên có kinh nghiệm giải thích từng bước. Họ tìm thấy một dây bị lỏng và cùng sửa. Khi radio phát nhạc, vị khách mỉm cười và kể chuyện về cha. Daniel nhận ra đồ vật có thể quý vì những lý do ngoài giá tiền. Từ tháng Một, quán đã sửa hơn năm mươi món, dù một số không thể cứu được. Những người tổ chức chưa mua thiết bị đắt tiền; thay vào đó họ mượn dụng cụ của một trường cao đẳng gần đó. Họ ghi lại mỗi lần sửa để người mới học từ vấn đề trước. Daniel chưa từng kiếm tiền từ công việc này nhưng đã kiên nhẫn và tự tin hơn. Trước đây, đồ vừa ngừng chạy là anh vứt đi. Giờ anh hỏi có ai giúp được không. Tháng tới anh muốn hướng dẫn một buổi ngắn về phanh xe đạp. Anh sẽ không nhận mình là chuyên gia mà chia sẻ những điều hữu ích đã học đến nay.",
      "丹尼尔已经在社区维修咖啡馆做了三个月志愿者。访客带来坏掉的家用物品，志愿者帮助他们判断能否修理。丹尼尔不是工程师。加入之前，他只修过自己的自行车。不过，他已经学会更换台灯电线和清洁发出噪声的风扇。上周六，一位访客带来父亲的收音机。她试过新电池，但机器仍然不工作。丹尼尔检查连接处，一位有经验的志愿者同时解释每个步骤。他们发现了一根松动的电线，一起修好了。收音机终于播放音乐时，访客微笑着讲起父亲的故事。丹尼尔明白，物品除了价格以外，还可能有其他珍贵的意义。自一月以来，咖啡馆已经修好五十多件物品，但也有些物品无法挽救。组织者还没有购买昂贵设备，而是向附近的学院借工具。他们记录每次维修，好让新志愿者从过去的问题中学习。丹尼尔从未靠这项工作挣钱，却变得更耐心、更自信。以前物品一坏，他就扔掉。现在他会问是否有人能帮忙。下个月，他希望带领一次简短的自行车刹车维修活动。他不会自称专家，而会分享到目前为止学到的有用知识。",
    ],
    explanation: l(
      "Dùng hiện tại hoàn thành cho kinh nghiệm và thay đổi liên quan đến hiện tại; dùng quá khứ đơn với thời điểm đã kết thúc. For chỉ khoảng thời gian, since chỉ mốc bắt đầu.",
      "Use present perfect for experience and change relevant now; use past simple with finished time. For introduces a duration and since a starting point.",
      "现在完成时表示与现在相关的经历和变化；有明确结束时间时用一般过去时。for表示时长，since表示起点。",
    ),
    vocabulary: [
      v("volunteer", "tình nguyện", "work without payment", "做志愿工作"),
      v(
        "household",
        "thuộc gia đình",
        "connected with things used at home",
        "家用的",
      ),
      v("repair", "sửa chữa", "make something work again", "修理"),
      v(
        "replace",
        "thay thế",
        "put something new in place of something old",
        "更换",
      ),
      v("cable", "dây điện", "a covered wire carrying electricity", "电线"),
      v("batteries", "pin", "devices storing electrical energy", "电池"),
      v("connections", "đầu nối", "points where parts are joined", "连接处"),
      v("loose", "lỏng", "not firmly attached", "松动的"),
      v("valuable", "quý giá", "important or worth a lot", "有价值的"),
      v("equipment", "thiết bị", "tools needed for an activity", "设备"),
      v("record", "bản ghi", "stored information about an event", "记录"),
      v("brakes", "phanh", "parts that slow a vehicle", "刹车"),
    ],
    questions: [
      c(
        "What experience did Daniel have before joining?",
        [
          "Repairing his own bicycle",
          "Working as a radio engineer",
          "Teaching at the college",
        ],
        "Repairing his own bicycle",
        "His earlier experience was limited to his bicycle.",
      ),
      c(
        "What made the radio especially valuable to its owner?",
        [
          "Its connection to her father",
          "Its expensive new batteries",
          "Its modern design",
        ],
        "Its connection to her father",
        "The story and smile indicate emotional value.",
      ),
      c(
        "Why does the café keep repair records?",
        [
          "To help new volunteers learn",
          "To charge visitors later",
          "To advertise only successful repairs",
        ],
        "To help new volunteers learn",
        "The records preserve lessons from earlier problems.",
      ),
      c(
        "Which sentence uses a finished past time correctly?",
        [
          "Daniel repaired a radio last Saturday.",
          "Daniel has repaired a radio last Saturday.",
          "Daniel repairs a radio yesterday.",
        ],
        "Daniel repaired a radio last Saturday.",
        "Last Saturday is a completed time, so past simple is appropriate.",
      ),
      c(
        "Choose the correct phrase: The café has operated ___ January.",
        ["since", "for", "during"],
        "since",
        "January is a starting point, not a duration.",
      ),
      c(
        "What has changed in Daniel's behaviour?",
        [
          "He considers repair before throwing things away.",
          "He replaces difficult objects without recording the problem.",
          "He values repairs mainly according to the price of the object.",
        ],
        "He considers repair before throwing things away.",
        "His new habit is to ask whether someone can help.",
      ),
      t(
        "Complete: Daniel ___ how to clean a fan. (already / learn; present perfect)",
        "has already learned",
        "Use has + already + past participle for progress relevant now.",
      ),
    ],
    unit: {
      objectives: [
        l(
          "Mô tả kinh nghiệm và những việc chưa làm.",
          "Describe experience and things not done yet.",
          "描述经历和还没有做过的事情。",
        ),
        l(
          "Chuyển từ kinh nghiệm chung sang câu chuyện có thời điểm.",
          "Move from general experience to a dated example.",
          "从总体经历转向有具体时间的例子。",
        ),
      ],
      teachingPoints: [
        {
          title: l(
            "Kinh nghiệm và thời điểm",
            "Experience versus finished time",
            "经历与已结束的时间",
          ),
          explanation: l(
            "Have/has + phân từ liên hệ với hiện tại. Khi kể chi tiết có last hoặc yesterday, chuyển sang quá khứ đơn.",
            "Have/has + participle connects to now. Switch to past simple when a detail includes last or yesterday.",
            "have/has加过去分词联系现在。用last或yesterday讲具体事件时，改用一般过去时。",
          ),
          examples: [
            ex(
              "I have repaired several lamps.",
              "Tôi đã sửa vài chiếc đèn.",
              "我修过几盏灯。",
            ),
            ex(
              "I repaired this radio last Saturday.",
              "Tôi sửa chiếc radio này thứ Bảy vừa rồi.",
              "我上周六修好了这台收音机。",
            ),
          ],
        },
        {
          title: l(
            "Tiến độ đến hiện tại",
            "Progress up to now",
            "到现在为止的进展",
          ),
          explanation: l(
            "Already nói việc đã xong; yet dùng trong câu hỏi hoặc phủ định; for và since nối khoảng thời gian với hiện tại.",
            "Already marks completion; yet appears in questions or negatives; for and since connect a period to now.",
            "already表示已完成，yet常用于疑问句或否定句，for和since连接一段时间与现在。",
          ),
          examples: [
            ex(
              "We have already checked the batteries.",
              "Chúng tôi đã kiểm tra pin rồi.",
              "我们已经检查了电池。",
            ),
            ex(
              "They have not bought new tools yet.",
              "Họ chưa mua dụng cụ mới.",
              "他们还没有买新工具。",
            ),
          ],
        },
      ],
      pronunciation: [
        {
          text: "I've already learned a lot.",
          guide: l(
            "Nối I've already; nhấn LEARNED và LOT. Giữ âm /d/ cuối learned trước nguyên âm a.",
            "Link I've already; stress LEARNED and LOT. Keep the final /d/ of learned before the vowel in a.",
            "连读I've already，重读LEARNED和LOT；learned末尾/d/与a的元音相接。",
          ),
        },
      ],
      tasks: [
        task(
          "writing",
          l(
            "Viết 90–170 từ giới thiệu một kỹ năng bạn đã học: ít nhất hai thay đổi đến nay, một ví dụ có thời điểm và một điều chưa làm.",
            "Write 90–170 words about a skill you have learned: describe two changes so far, one dated example and something you have not done yet.",
            "写90–170词介绍你学到的一项技能：说明两项至今的变化、一个有时间的例子和一件还没做的事。",
          ),
          "I have taken a community cooking class for four months. I have learned to prepare simple meals without following every line of a recipe, and I have become more careful about wasting food. Last Sunday, I cooked a vegetable soup for my family. I used leftovers from the fridge and asked my younger sister to taste it. The soup was a little salty, but everyone finished a bowl. I have not made bread yet because I need more practice with measurements. Next week, I plan to try it with a classmate. Learning this skill has made everyday meals less stressful and has given us something useful to do together.",
          [
            l(
              "Phân biệt tiến độ hiện tại và ví dụ đã kết thúc.",
              "Current progress and the finished example use different time forms.",
              "现在的进展和已结束的例子使用不同时间形式。",
            ),
            l(
              "Có hai thay đổi cụ thể và một việc chưa làm.",
              "Two concrete changes and one unfinished goal are included.",
              "包含两项具体变化和一个尚未完成的目标。",
            ),
            l(
              "Các câu nối thành một đoạn có trọng tâm.",
              "Sentences form a focused, connected account.",
              "句子组成连贯、有重点的叙述。",
            ),
          ],
        ),
        task(
          "speaking",
          l(
            "Nói 70–130 từ về trải nghiệm tình nguyện hoặc học tập; mở đầu bằng kinh nghiệm chung rồi kể một sự kiện cụ thể.",
            "Speak for 70–130 words about volunteering or learning; begin with general experience and then describe a specific event.",
            "用70–130词谈志愿服务或学习经历，先介绍总体经验，再叙述一个具体事件。",
          ),
          "I have helped at our community garden since March. I have learned how to plant herbs and organise a watering schedule. Last weekend, a new volunteer asked why some leaves were turning yellow. I did not know, so we checked a guide together and asked the organiser. We discovered that the plants had received too much water. I have never managed a whole garden, but I feel more confident asking useful questions now. For me, the best part has been learning with people of different ages.",
          [
            l(
              "Mở đầu bằng kinh nghiệm rồi nêu một ví dụ cụ thể.",
              "General experience leads into one specific example.",
              "先概述，再给一个具体例子。",
            ),
            l(
              "Dùng for/since và dạng phân từ phù hợp.",
              "For/since and participles fit the intended meaning.",
              "for/since及过去分词符合所表达的意义。",
            ),
            l(
              "Nhịp nói và âm cuối giúp người nghe nhận ra thì.",
              "Pacing and final sounds help the listener recognise the time forms.",
              "语速和词尾发音让听者能识别时态。",
            ),
          ],
        ),
      ],
      review: [
        l(
          "Tôi có dùng quá khứ đơn sau mốc thời gian đã kết thúc?",
          "Did I use past simple after a finished time expression?",
          "在已结束的时间表达后，我是否用了过去时？",
        ),
        l(
          "Một điều chưa làm có được diễn đạt bằng yet?",
          "Did I express an unfinished goal with yet where appropriate?",
          "我是否在合适时用yet表达未完成的目标？",
        ),
      ],
    },
  }),
  lesson(3, {
    title: l(
      "Cuối tuần đã có kế hoạch",
      "A weekend with a plan",
      "有安排的周末",
    ),
    skill: "reading",
    minutes: 30,
    text: `On Tuesday evening, Amina and Ben met to plan a visit to their friend Leo in another town. Amina has booked two train tickets, so they are leaving at nine on Saturday morning. Their train arrives at ten fifteen, and Leo is meeting them outside the station. He has also reserved a table at a small restaurant near his flat.

Ben wants to visit an outdoor market after lunch. Amina is going to buy a present for her sister, but she does not want to carry heavy bags all afternoon. They agree to leave any shopping at Leo's flat before walking to the river. The museum closes at five, so they will need to choose between the museum and a long riverside walk.

During their conversation, Leo sends a message. He is working until midday because a colleague is away. He suggests that they spend the first hour at the market instead. Amina checks the restaurant booking and replies that the new plan is fine. Ben offers to send Leo their arrival details. "I'll text him now," he says, picking up his phone.

The weather forecast shows possible rain, although the morning should be dry. They decide to take light jackets and keep the museum as a backup. They are not planning every minute: they want time to sit, talk and discover something unexpected. Before they finish, Amina puts the ticket details and Leo's address in a shared note. A clear plan, they think, will make the day easier without making it feel like work.`,
    translation: [
      "Tối thứ Ba, Amina và Ben gặp nhau để lên kế hoạch thăm Leo ở thị trấn khác. Amina đã đặt hai vé tàu nên họ sẽ khởi hành lúc chín giờ sáng thứ Bảy. Tàu đến lúc mười giờ mười lăm và Leo sẽ gặp họ ngoài ga. Anh cũng đã đặt bàn tại một nhà hàng nhỏ gần căn hộ. Ben muốn đến chợ ngoài trời sau bữa trưa. Amina định mua quà cho chị nhưng không muốn mang túi nặng cả chiều. Họ đồng ý để đồ mua được ở nhà Leo trước khi đi bộ ra sông. Bảo tàng đóng cửa lúc năm giờ, nên họ phải chọn giữa bảo tàng và một chuyến đi bộ dài bên sông. Trong lúc nói chuyện, Leo nhắn tin rằng anh làm việc đến trưa do một đồng nghiệp vắng mặt. Anh gợi ý họ dành giờ đầu ở chợ. Amina kiểm tra việc đặt bàn và trả lời rằng kế hoạch mới ổn. Ben đề nghị gửi thông tin chuyến đến cho Leo. Anh nói sẽ nhắn ngay rồi cầm điện thoại. Dự báo có thể mưa, dù buổi sáng có lẽ khô ráo. Họ mang áo khoác nhẹ và giữ bảo tàng làm phương án dự phòng. Họ không tính từng phút: họ muốn có thời gian ngồi, trò chuyện và khám phá điều bất ngờ. Trước khi kết thúc, Amina ghi thông tin vé và địa chỉ Leo vào ghi chú chung. Họ nghĩ kế hoạch rõ ràng sẽ giúp ngày đi chơi thuận lợi mà không biến nó thành công việc.",
      "周二晚上，阿米娜和本见面，计划去另一个城镇看望朋友利奥。阿米娜已经订了两张火车票，所以他们周六上午九点出发。火车十点十五分到站，利奥将在车站外接他们。他还在公寓附近的一家小餐馆订了桌位。本想午饭后逛露天市场。阿米娜打算给姐姐买礼物，但不想整个下午都提着重袋子。他们同意先把购物袋放在利奥家，再步行去河边。博物馆五点关门，因此他们需要在参观博物馆和长时间沿河散步之间作出选择。谈话中，利奥发来消息：因为一位同事不在，他要工作到中午。他建议他们先花一个小时逛市场。阿米娜检查了餐馆预订，回复说新计划可以。本提议把到站信息发给利奥。他拿起手机说：‘我现在就发。’天气预报说可能下雨，但上午应该没有雨。他们决定带轻便外套，并把博物馆作为备用安排。他们不会计划每一分钟，因为想留时间坐下来聊天，发现意想不到的东西。结束讨论前，阿米娜把车票信息和利奥的地址放进共享笔记。他们认为，清晰的计划会让这一天更轻松，又不至于像工作一样。",
    ],
    explanation: l(
      "Hiện tại tiếp diễn nói cuộc hẹn đã sắp xếp; going to diễn đạt ý định; will có thể là quyết định hoặc lời đề nghị ngay lúc nói. Lịch công khai dùng hiện tại đơn.",
      "Present continuous describes arranged plans; going to expresses intentions; will can signal an immediate decision or offer. Public timetables use present simple.",
      "现在进行时表示已安排的计划，going to表示意图，will可表示即时决定或提议。公开时刻表使用一般现在时。",
    ),
    vocabulary: [
      v("booked", "đã đặt", "reserved in advance", "已预订"),
      v("arrives", "đến", "reaches a destination", "到达"),
      v(
        "reserved",
        "đã giữ chỗ",
        "arranged to keep a place available",
        "已预留",
      ),
      v(
        "outdoor market",
        "chợ ngoài trời",
        "a market not inside a building",
        "露天市场",
      ),
      v("present", "quà", "something given to another person", "礼物"),
      v("riverside", "ven sông", "the area beside a river", "河边"),
      v("colleague", "đồng nghiệp", "a person at the same workplace", "同事"),
      v(
        "arrival details",
        "thông tin đến nơi",
        "information about when and where you arrive",
        "到达信息",
      ),
      v("forecast", "dự báo", "a prediction of future weather", "天气预报"),
      v(
        "backup",
        "phương án dự phòng",
        "an alternative if the first plan fails",
        "备用方案",
      ),
      v(
        "shared note",
        "ghi chú chung",
        "a note several people can access",
        "共享笔记",
      ),
      v("unexpected", "bất ngờ", "not predicted or planned", "意想不到的"),
    ],
    questions: [
      c(
        "Which arrangement already has a reservation?",
        ["The train journey", "The riverside walk", "The museum tour"],
        "The train journey",
        "Two train tickets have already been booked.",
      ),
      c(
        "Why does Leo suggest the market first?",
        [
          "He is working until midday.",
          "The restaurant is closed.",
          "The train arrives late in the afternoon.",
        ],
        "He is working until midday.",
        "His colleague's absence changes his availability.",
      ),
      c(
        "What is the museum's role in the final plan?",
        [
          "A backup if the weather is poor",
          "The only activity they have booked",
          "A place to store shopping bags",
        ],
        "A backup if the weather is poor",
        "They keep it as an indoor alternative to walking.",
      ),
      c(
        "Which future form matches a spontaneous offer?",
        [
          "I'll text him now.",
          "I was going to text him later.",
          "I am texting him tomorrow as arranged.",
        ],
        "I'll text him now.",
        "Will suits a decision made during the conversation.",
      ),
      c(
        "Choose the present-simple form for a future timetable.",
        [
          "The train arrives at ten fifteen.",
          "The train is arriving at ten fifteen.",
          "The train will arrive at ten fifteen.",
        ],
        "The train arrives at ten fifteen.",
        "Scheduled services commonly use present simple.",
      ),
      c(
        "What does the shared note mainly help them do?",
        [
          "Keep practical information together",
          "Confirm that every suggested activity has been booked",
          "Plan every minute of the visit",
        ],
        "Keep practical information together",
        "The ticket details and address are stored together for convenience.",
      ),
      t(
        "Complete an arranged plan: Leo ___ us outside the station. (meet; present continuous)",
        "is meeting",
        "A confirmed personal arrangement can use present continuous.",
      ),
    ],
    unit: {
      objectives: [
        l(
          "Thỏa thuận cuộc hẹn và cập nhật thay đổi.",
          "Agree on arrangements and respond to a change.",
          "商定安排并回应变化。",
        ),
        l(
          "Chọn dạng tương lai theo ý định, lịch hoặc lời đề nghị.",
          "Choose future forms for intentions, schedules and offers.",
          "按意图、时刻表或提议选择将来表达。",
        ),
      ],
      teachingPoints: [
        {
          title: l(
            "Kế hoạch đã hẹn và ý định",
            "Arrangements and intentions",
            "安排与意图",
          ),
          explanation: l(
            "Một cuộc hẹn cụ thể thường dùng am/is/are + -ing. Going to cho biết ý định dù chưa có đặt chỗ.",
            "A specific arrangement often uses am/is/are + -ing. Going to expresses an intention even without a reservation.",
            "具体约定常用am/is/are加-ing；即使尚未预订，going to也能表达意图。",
          ),
          examples: [
            ex(
              "We are leaving at nine on Saturday.",
              "Chúng tôi khởi hành lúc chín giờ thứ Bảy.",
              "我们周六九点出发。",
            ),
            ex(
              "I am going to buy my sister a present.",
              "Tôi định mua quà cho chị.",
              "我打算给姐姐买礼物。",
            ),
          ],
        },
        {
          title: l("Thỏa thuận linh hoạt", "Flexible coordination", "灵活协调"),
          explanation: l(
            "Dùng lời đề nghị với will và đưa phương án thay thế khi điều kiện đổi. Nhắc lại giờ để xác nhận hiểu nhau.",
            "Use will for offers and suggest an alternative when circumstances change. Repeat key times to check agreement.",
            "用will提出帮助，在情况变化时提供替代方案，并重复关键时间以确认一致。",
          ),
          examples: [
            ex(
              "I'll send you our arrival details.",
              "Tôi sẽ gửi bạn thông tin giờ đến.",
              "我会把到达信息发给你。",
            ),
            ex(
              "Let's keep the museum as a backup.",
              "Hãy giữ bảo tàng làm phương án dự phòng.",
              "我们把博物馆保留为备用方案吧。",
            ),
          ],
        },
      ],
      pronunciation: [
        {
          text: "We're leaving at nine, and he'll meet us at the station.",
          guide: l(
            "Đọc we're và he'll như một nhịp; nhấn NINE và STATION để làm nổi thông tin hẹn.",
            "Keep we're and he'll compact; stress NINE and STATION to highlight arrangement details.",
            "we're和he'll读成紧凑的一拍，重读NINE和STATION突出约定信息。",
          ),
        },
      ],
      tasks: [
        task(
          "writing",
          l(
            "Viết 90–170 từ cho bạn để xác nhận một chuyến đi: hai việc đã hẹn, một ý định, một thay đổi và phương án dự phòng.",
            "Write 90–170 words to confirm an outing: include two arrangements, an intention, a change and a backup option.",
            "用90–170词给朋友确认一次出行，包含两个已定安排、一项意图、一处变化和备用方案。",
          ),
          "Hi Sara, we are meeting outside the library at ten on Sunday. I have booked the cycle tour, and our guide is taking us around the old town at half past ten. I am going to buy a few postcards afterwards, but we can decide where to have lunch when we arrive. One thing has changed: the café we discussed is closed for repairs. I have found another place near the river. If the weather looks bad, let's take the indoor history tour instead. I'll send you the meeting point tonight. Please bring a light jacket and let me know if you need to leave before four. See you soon!",
          [
            l(
              "Lịch hẹn, ý định và lời đề nghị có dạng phù hợp.",
              "Arrangements, intentions and offers use suitable forms.",
              "约定、意图和提议使用合适形式。",
            ),
            l(
              "Giờ, địa điểm và thay đổi rõ ràng.",
              "Times, places and the change are clear.",
              "时间、地点和变化清楚。",
            ),
            l(
              "Người nhận biết cần phản hồi điều gì.",
              "The recipient knows what to confirm or respond to.",
              "收件人知道需要确认或回应什么。",
            ),
          ],
        ),
        task(
          "speaking",
          l(
            "Nói 70–130 từ để cùng bạn điều chỉnh kế hoạch khi trời có thể mưa; đưa hai lựa chọn và một lời giúp đỡ.",
            "In 70–130 words, adjust a plan with a friend when rain is possible; offer two options and one practical help.",
            "用70–130词与朋友调整可能遇雨的计划，提出两种选择并提供一项实际帮助。",
          ),
          "We are meeting at the station at eleven, so that part of the plan can stay the same. I was going to suggest a picnic, but the forecast now shows rain after lunch. We could visit the market first and then go to the museum, or we could spend the afternoon at the indoor sports centre. I'd prefer the museum because your brother enjoys history. I'll check the opening times and send you a message. Are you still planning to catch the six o'clock train home?",
          [
            l(
              "Đề xuất hai phương án có lý do.",
              "Two alternatives are offered with a reason for the preference.",
              "提供两种方案并说明偏好理由。",
            ),
            l(
              "Xác nhận ít nhất một chi tiết với người nghe.",
              "At least one detail is checked with the listener.",
              "向听者确认至少一项细节。",
            ),
            l(
              "Thông tin giờ và lựa chọn được nhấn rõ.",
              "Times and alternatives receive clear stress.",
              "时间和选项重音清楚。",
            ),
          ],
        ),
      ],
      review: [
        l(
          "Tôi có phân biệt lịch công khai với cuộc hẹn cá nhân?",
          "Did I distinguish a public timetable from a personal arrangement?",
          "我是否区分了公开时刻表和个人约定？",
        ),
        l(
          "Kế hoạch có đủ linh hoạt để xử lý thay đổi?",
          "Is the plan flexible enough to handle a change?",
          "计划是否足够灵活，能应对变化？",
        ),
      ],
    },
  }),
  lesson(4, {
    title: l(
      "Nếu trời mưa vào ngày hội",
      "If it rains on fair day",
      "如果集市那天下雨",
    ),
    skill: "reading",
    minutes: 30,
    text: `The residents of Willow Street are organising a Saturday book fair. They want to raise money for a reading corner in the community centre. People will sell books they no longer need, and children will exchange picture books without paying. The organisers expect about sixty visitors, but they cannot be sure about the weather.

At their planning meeting, Nina explains the main rule. If the morning is dry, they will set up tables in the courtyard. If it rains, they will move the sale into the hall. The hall is smaller, so each seller will have half a table instead of a whole one. Nina asks everyone to label their boxes clearly. If the labels include prices, customers will not need to ask about every book.

One volunteer worries that moving indoors will reduce the number of visitors. Nina agrees that this is possible, but she suggests putting a sign at the gate and sharing an update in the neighbourhood group. They will post the final location by eight o'clock. If someone does not use the online group, a neighbour will phone them.

The group also discusses unsold books. They will offer suitable books to a local shelter if the shelter wants them. Otherwise, sellers will take their boxes home. No one should leave bags beside the gate. Before the meeting ends, each volunteer chooses a task and names a backup person. The plan cannot guarantee sunshine, but it can help everyone know what to do when conditions change.`,
    translation: [
      "Cư dân phố Willow đang tổ chức hội sách vào thứ Bảy để gây quỹ làm một góc đọc tại trung tâm cộng đồng. Mọi người sẽ bán những cuốn không còn cần; trẻ em đổi sách tranh miễn phí. Ban tổ chức dự kiến khoảng sáu mươi khách nhưng không chắc thời tiết. Trong buổi họp, Nina giải thích nguyên tắc chính: nếu sáng khô ráo, họ kê bàn ngoài sân; nếu mưa, họ chuyển vào hội trường. Hội trường nhỏ hơn nên mỗi người bán chỉ có nửa bàn. Nina yêu cầu ghi nhãn rõ cho thùng sách. Nếu nhãn có giá, khách sẽ không phải hỏi từng cuốn. Một tình nguyện viên lo chuyển vào trong sẽ làm ít khách hơn. Nina đồng ý điều đó có thể xảy ra nhưng đề nghị đặt biển ở cổng và cập nhật trong nhóm khu phố. Họ sẽ đăng địa điểm cuối cùng trước tám giờ. Nếu ai không dùng nhóm trực tuyến, một người hàng xóm sẽ gọi điện cho họ. Nhóm cũng bàn về sách chưa bán: họ sẽ đề nghị tặng sách phù hợp cho một nơi tạm trú nếu nơi đó muốn nhận; nếu không, người bán mang sách về. Không ai nên để túi bên cổng. Trước khi kết thúc, mỗi người chọn nhiệm vụ và người dự phòng. Kế hoạch không đảm bảo trời nắng nhưng giúp mọi người biết cần làm gì khi điều kiện thay đổi.",
      "柳树街的居民正在组织周六书籍集市，想为社区中心的阅读角筹款。大家出售不再需要的书，孩子们则免费交换图画书。组织者预计有大约六十位访客，但不能确定天气。筹备会上，妮娜解释主要规则：如果上午没有雨，就在院子里摆桌子；如果下雨，就把售书活动搬进大厅。大厅更小，因此每位卖书的人只能用半张桌子。妮娜请大家给箱子贴上清楚的标签。如果标签写了价格，顾客就不必每本书都询价。一位志愿者担心搬到室内会减少访客。妮娜承认有这种可能，但建议在门口放指示牌，并在邻里群里发布更新。他们会在八点前公布最终地点。如果有人不使用网上群，一位邻居会打电话通知。大家还讨论了没卖掉的书。如果当地临时安置机构愿意接收，他们会捐赠合适的书；否则卖书的人把箱子带回家。谁也不应该把袋子留在门旁。会议结束前，每位志愿者都选了任务和一位替补。计划不能保证晴天，却能让大家在条件变化时知道该怎么做。",
    ],
    explanation: l(
      "Dùng if + hiện tại đơn cho điều kiện có thể xảy ra và will + động từ cho kết quả tương lai. Nêu cả phương án thay thế để người nghe có thể hành động.",
      "Use if + present simple for a possible condition and will + verb for its future result. Include alternatives so a listener can act on the plan.",
      "可能发生的条件用if加一般现在时，将来结果用will加动词。提供替代方案，让听者能采取行动。",
    ),
    vocabulary: [
      v("residents", "cư dân", "people living in an area", "居民"),
      v("raise money", "gây quỹ", "collect funds for a purpose", "筹款"),
      v(
        "reading corner",
        "góc đọc",
        "a small place set aside for reading",
        "阅读角",
      ),
      v("exchange", "trao đổi", "give one thing and receive another", "交换"),
      v(
        "courtyard",
        "sân trong",
        "an open space surrounded by buildings",
        "院子",
      ),
      v("label", "ghi nhãn", "attach identifying information", "贴标签"),
      v("customers", "khách mua", "people buying goods", "顾客"),
      v("reduce", "làm giảm", "make something smaller in amount", "减少"),
      v(
        "update",
        "tin cập nhật",
        "new information about a situation",
        "更新消息",
      ),
      v("unsold", "chưa bán được", "not bought by anyone", "未售出的"),
      v("suitable", "phù hợp", "right for a particular purpose", "合适的"),
      v("guarantee", "bảo đảm", "promise that something will happen", "保证"),
    ],
    questions: [
      c(
        "What will the fair support?",
        [
          "A community reading corner",
          "A new private bookshop",
          "A bigger car park",
        ],
        "A community reading corner",
        "The residents want to fund a reading corner at the centre.",
      ),
      c(
        "What changes if the sale moves indoors?",
        [
          "Each seller gets half a table.",
          "Each seller gets a whole table near the entrance.",
          "Sellers use the same number of tables as outside.",
        ],
        "Each seller gets half a table.",
        "The smaller hall limits space per seller.",
      ),
      c(
        "Why are prices useful on labels?",
        [
          "They reduce repeated questions.",
          "They help sellers choose which books to take home.",
          "They let organisers promise how much money will be raised.",
        ],
        "They reduce repeated questions.",
        "Clear labels let customers see prices without asking about each book.",
      ),
      c(
        "How will people outside the online group hear the update?",
        [
          "A neighbour will phone them.",
          "They will hear it only when they arrive at the hall.",
          "They will read a printed notice sent after the fair.",
        ],
        "A neighbour will phone them.",
        "The plan includes a telephone alternative.",
      ),
      c(
        "Choose the first conditional for a likely future possibility.",
        [
          "If it rains, we will move inside.",
          "If it rained, we would move inside.",
          "If it had rained, we would have moved inside.",
        ],
        "If it rains, we will move inside.",
        "The if-clause uses present simple and the result uses will + base verb.",
      ),
      c(
        "Which statement correctly describes unsold books?",
        [
          "Donation depends on the shelter wanting suitable books.",
          "Any book left over is suitable for immediate donation.",
          "The organisers can decide the shelter's needs without checking.",
        ],
        "Donation depends on the shelter wanting suitable books.",
        "The offer is conditional; acceptance is not guaranteed.",
      ),
      t(
        "Complete the result: If customers can see the prices, they ___ about every book. (not / need / ask)",
        "will not need to ask",
        "Use will not + base verb for the predicted result.",
      ),
    ],
    unit: {
      objectives: [
        l(
          "Lập một kế hoạch có điều kiện và phương án dự phòng.",
          "Explain a conditional plan and its backup options.",
          "说明有条件的计划及备用方案。",
        ),
        l(
          "Kiểm tra ai cần được thông báo bằng cách nào.",
          "Check who needs an update and how to reach them.",
          "确认谁需要通知以及如何联系。",
        ),
      ],
      teachingPoints: [
        {
          title: l(
            "Điều kiện tương lai có thể xảy ra",
            "Possible future conditions",
            "可能的将来条件",
          ),
          explanation: l(
            "Không thêm will trong mệnh đề if của mẫu này. Có thể đảo thứ tự hai vế mà không đổi ý.",
            "Do not add will to the if-clause in this pattern. Reversing the clauses does not change the meaning.",
            "此结构中的if从句不加will，两部分交换顺序不改变含义。",
          ),
          examples: [
            ex(
              "If it rains, we will use the hall.",
              "Nếu mưa, chúng tôi sẽ dùng hội trường.",
              "如果下雨，我们会使用大厅。",
            ),
            ex(
              "We will phone you if the location changes.",
              "Chúng tôi sẽ gọi bạn nếu địa điểm đổi.",
              "如果地点改变，我们会给你打电话。",
            ),
          ],
        },
        {
          title: l(
            "Nêu phương án còn lại",
            "Making the alternative explicit",
            "明确替代方案",
          ),
          explanation: l(
            "Otherwise chỉ kết quả khi điều kiện vừa nêu không đúng; by + giờ chỉ hạn chót.",
            "Otherwise gives the alternative when the previous condition is not met; by + time marks a deadline.",
            "otherwise说明前一个条件不成立时的替代办法；by加时间表示截止点。",
          ),
          examples: [
            ex(
              "If the shelter wants the books, we will donate them. Otherwise, we will take them home.",
              "Nếu nơi tạm trú muốn nhận, chúng tôi tặng sách. Nếu không, chúng tôi mang về.",
              "如果安置机构需要，我们就捐书；否则带回家。",
            ),
            ex(
              "We will post the final location by eight.",
              "Chúng tôi sẽ đăng địa điểm cuối cùng trước tám giờ.",
              "我们会在八点前公布最终地点。",
            ),
          ],
        },
      ],
      pronunciation: [
        {
          text: "If it rains, we'll move inside.",
          guide: l(
            "Ngắt nhẹ sau rains; nối we'll move và nhấn INSIDE để người nghe nhận ra kết quả.",
            "Pause briefly after rains; link we'll move and stress INSIDE so the result is clear.",
            "rains后轻微停顿，连读we'll move，重读INSIDE突出结果。",
          ),
        },
      ],
      tasks: [
        task(
          "writing",
          l(
            "Viết 90–170 từ hướng dẫn tình nguyện viên một hoạt động ngoài trời: ba điều kiện, kết quả, hạn cập nhật và phương án cho người không dùng mạng.",
            "Write 90–170 words for volunteers at an outdoor event: give three conditions and results, an update deadline and an option for people not online.",
            "用90–170词给户外活动志愿者写说明，列出三个条件及结果、更新时间和离线人员的通知办法。",
          ),
          "Thank you for helping with Sunday's plant exchange. If the weather is dry, we will put the tables beside the garden entrance. If it rains, we will move into the school hall, where each person will have one small table. Please label your plants with their names and care instructions. If you arrive after nine, call me before unloading so I can tell you where to go. We will share the final location by eight in the morning. For volunteers who do not use our group chat, Sam will make phone calls. At the end, take any plants that nobody wants back home. These arrangements should help us keep the entrance clear and welcome everyone safely.",
          [
            l(
              "Ba điều kiện dẫn đến hành động cụ thể.",
              "Three conditions lead to concrete actions.",
              "三个条件对应具体行动。",
            ),
            l(
              "Không dùng will sai trong vế if.",
              "Will is not misplaced inside the if-clauses.",
              "if从句中没有误用will。",
            ),
            l(
              "Có hạn thông báo và phương án liên hệ bao gồm mọi người.",
              "A deadline and an inclusive contact alternative are provided.",
              "提供通知截止时间和照顾所有人的联系方式。",
            ),
          ],
        ),
        task(
          "speaking",
          l(
            "Nói 70–130 từ giải thích phương án A/B cho ngày hội và hỏi một người xem họ có nhận được tin cập nhật không.",
            "In 70–130 words, explain the fair's two location options and check whether a volunteer can receive the update.",
            "用70–130词解释集市的两种地点安排，并确认志愿者能否收到更新。",
          ),
          "The book fair will be outside if the morning stays dry. If it rains, we will move into the hall, so please bring boxes that are easy to carry. We will decide by eight and put a sign at the gate. Do you use the neighbourhood group on your phone? If you don't, I can call you with the final location. Also, if you need to leave early, tell Nina before the fair starts. Then she will arrange another volunteer to cover your table.",
          [
            l(
              "Hai phương án và thời điểm quyết định rõ ràng.",
              "Both options and the decision time are clear.",
              "两种方案和决定时间清楚。",
            ),
            l(
              "Có câu hỏi xác nhận và lời đề nghị hỗ trợ.",
              "A checking question and a practical offer are included.",
              "有确认问题和实际帮助提议。",
            ),
            l(
              "Dừng ở ranh giới điều kiện/kết quả.",
              "Pauses separate conditions from their results.",
              "用停顿区分条件和结果。",
            ),
          ],
        ),
      ],
      review: [
        l(
          "Người đọc có thể hành động theo từng điều kiện?",
          "Can the reader act on each condition?",
          "读者能否按每项条件采取行动？",
        ),
        l(
          "Tôi đã nói rõ phương án khi điều kiện không đúng?",
          "Did I make the alternative clear when a condition is not met?",
          "我是否说明了条件不成立时的替代办法？",
        ),
      ],
    },
  }),
  lesson(5, {
    title: l(
      "Những người làm nên khu phố",
      "The people behind the neighbourhood",
      "社区背后的人",
    ),
    skill: "reading",
    minutes: 30,
    text: `When Oliver moved to Brook Lane, he knew almost nobody. The street had a bakery, a community garden and a small workshop, but he did not understand how they were connected. His neighbour Grace gave him a map that she had made for new residents. It showed places where people could ask for help as well as places to shop.

The first person Oliver met was Mr Chen, who runs the bakery on the corner. He starts work before sunrise and often saves unsold bread for the community kitchen. Beside the bakery is a noticeboard that lists local activities. Oliver found an invitation to a garden session there and decided to attend.

At the garden, he met Leila, a student who organises weekend planting sessions. She introduced him to a volunteer whose family had lived on the street for thirty years. The volunteer explained why a quiet corner of the garden had been left wild: it provided a space where insects could live. Oliver had assumed that the area was simply forgotten.

Later, he visited the workshop, which opens on Wednesday evenings. It is a place where residents can borrow tools and learn basic repairs. A man who was fixing a chair helped him choose a drill for putting up shelves. By the end of the week, Oliver's map contained names, opening times and personal stories. He still did not know everyone, but the neighbourhood no longer felt like a collection of separate buildings.`,
    translation: [
      "Khi Oliver chuyển đến phố Brook, anh gần như không quen ai. Phố có tiệm bánh, vườn cộng đồng và xưởng nhỏ, nhưng anh không hiểu chúng liên hệ với nhau thế nào. Grace, người hàng xóm, đưa anh bản đồ cô làm cho cư dân mới. Bản đồ chỉ cả nơi có thể nhờ giúp lẫn chỗ mua sắm. Người đầu tiên Oliver gặp là ông Chen, chủ tiệm bánh ở góc phố. Ông bắt đầu làm trước bình minh và thường giữ bánh chưa bán cho bếp cộng đồng. Cạnh tiệm bánh là bảng thông báo hoạt động địa phương. Oliver thấy lời mời tham gia buổi làm vườn trên đó và quyết định đến. Trong vườn, anh gặp Leila, sinh viên tổ chức các buổi trồng cây cuối tuần. Cô giới thiệu một tình nguyện viên có gia đình sống ở phố ba mươi năm. Người này giải thích góc yên tĩnh được để tự nhiên vì đó là nơi côn trùng sinh sống. Oliver đã tưởng khu vực ấy bị bỏ quên. Sau đó anh đến xưởng mở vào tối thứ Tư. Ở đây cư dân có thể mượn dụng cụ và học sửa đồ cơ bản. Một người đang sửa ghế giúp anh chọn máy khoan để lắp kệ. Đến cuối tuần, trên bản đồ của Oliver đã có tên người, giờ mở cửa và câu chuyện riêng. Anh vẫn chưa biết tất cả mọi người, nhưng khu phố không còn giống một tập hợp các tòa nhà tách rời nữa.",
      "奥利弗搬到布鲁克巷时几乎不认识任何人。街上有面包店、社区花园和小工坊，但他不懂这些地方之间的联系。邻居格蕾丝给了他一张为新居民制作的地图，上面既标出购物地点，也标出可以寻求帮助的地方。他最先认识的是街角面包店的老板陈先生。陈先生在日出前开始工作，经常把没卖完的面包留给社区厨房。面包店旁边有一块公布本地活动的告示板。奥利弗在那里看到园艺活动的邀请，决定参加。在花园，他认识了组织周末种植活动的学生莱拉。她介绍了一位志愿者，那位志愿者的家人已在这条街住了三十年。志愿者解释，花园里一个安静角落保持野生状态，是为了让昆虫有地方生活。奥利弗原先以为那里只是被遗忘了。后来，他参观了每周三晚上开放的工坊。居民可以在那里借工具，学习基本维修。一位正在修椅子的人帮他挑选了装架子用的电钻。到周末，他的地图已经写满了人名、开放时间和个人故事。他还不认识所有人，但社区不再像一堆彼此分开的建筑了。",
    ],
    explanation: l(
      "Mệnh đề quan hệ xác định giúp người nghe biết chính xác người hoặc nơi nào. Who cho người, that/which cho vật, whose cho sở hữu và where cho nơi chốn. Thông tin bổ sung có thể được ngăn bằng dấu phẩy.",
      "Defining relative clauses identify the person or place. Use who for people, that/which for things, whose for possession and where for places. Extra information can be separated with commas.",
      "限定性关系从句帮助听者识别具体的人或地点。人用who，物用that/which，所属关系用whose，地点用where。补充信息可用逗号隔开。",
    ),
    vocabulary: [
      v("residents", "cư dân", "people who live in a place", "居民"),
      v("connected", "có liên hệ", "linked in some way", "相互联系的"),
      v("bakery", "tiệm bánh", "a place that makes or sells bread", "面包店"),
      v("sunrise", "bình minh", "the time the sun appears", "日出"),
      v(
        "community kitchen",
        "bếp cộng đồng",
        "a shared place for preparing meals",
        "社区厨房",
      ),
      v(
        "noticeboard",
        "bảng thông báo",
        "a board displaying public messages",
        "告示板",
      ),
      v("invitation", "lời mời", "a request to join an activity", "邀请"),
      v("planting", "trồng cây", "putting seeds or plants in soil", "种植"),
      v("wild", "tự nhiên", "growing without regular control", "野生的"),
      v(
        "insects",
        "côn trùng",
        "small animals such as bees and beetles",
        "昆虫",
      ),
      v("drill", "máy khoan", "a tool for making holes", "电钻"),
      v("shelves", "kệ", "flat surfaces for storing things", "架子"),
    ],
    questions: [
      c(
        "What made Grace's map different from a shopping map?",
        [
          "It included places to ask for help.",
          "It showed only private houses.",
          "It excluded opening times.",
        ],
        "It included places to ask for help.",
        "Grace's map connects local services with support.",
      ),
      c(
        "Why was one garden corner left wild?",
        [
          "To give insects a place to live",
          "Because nobody had noticed it",
          "To store borrowed tools",
        ],
        "To give insects a place to live",
        "The volunteer explains the deliberate purpose.",
      ),
      c(
        "Who helped Oliver choose a drill?",
        ["A man fixing a chair", "The bakery owner", "Grace's teacher"],
        "A man fixing a chair",
        "The final paragraph identifies the person at the workshop.",
      ),
      c(
        "Choose the relative word: Leila is the student ___ organises sessions.",
        ["who", "whose", "where"],
        "who",
        "The clause describes a person doing an action.",
      ),
      c(
        "Choose the relative word: He met a volunteer ___ family lived there.",
        ["whose", "which", "where"],
        "whose",
        "Whose connects the volunteer to that person's family.",
      ),
      c(
        "What does Oliver's changing map suggest?",
        [
          "He is building relationships as well as learning locations.",
          "He is learning addresses without needing to know the people there.",
          "He has decided that the map is complete and needs no changes.",
        ],
        "He is building relationships as well as learning locations.",
        "Names and stories make the neighbourhood feel connected.",
      ),
      t(
        "Join the information: The workshop is a place. Residents can borrow tools there. Complete: a place ___ borrow tools.",
        "where residents can",
        "Where links the place to what happens there.",
      ),
    ],
    unit: {
      objectives: [
        l(
          "Xác định người và dịch vụ bằng mệnh đề quan hệ.",
          "Identify people and services with relative clauses.",
          "用关系从句说明人物和服务。",
        ),
        l(
          "Giải thích sự hiểu lầm dựa trên thông tin mới.",
          "Explain a mistaken assumption using new information.",
          "根据新信息解释原先的误解。",
        ),
      ],
      teachingPoints: [
        {
          title: l(
            "Mô tả để xác định",
            "Description that identifies",
            "用于识别的描述",
          ),
          explanation: l(
            "Mệnh đề xác định cần thiết để biết ai hoặc vật nào; không dùng dấu phẩy để tách nó.",
            "A defining clause is necessary to identify who or what you mean; do not separate it with commas.",
            "限定性从句是识别所指人物或事物所必需的，不用逗号隔开。",
          ),
          examples: [
            ex(
              "The woman who made the map lives next door.",
              "Người phụ nữ làm bản đồ sống cạnh nhà.",
              "制作地图的女士住在隔壁。",
            ),
            ex(
              "This is the noticeboard that lists local activities.",
              "Đây là bảng đăng các hoạt động địa phương.",
              "这就是公布本地活动的告示板。",
            ),
          ],
        },
        {
          title: l(
            "Nơi chốn và thông tin bổ sung",
            "Places and additional information",
            "地点与补充信息",
          ),
          explanation: l(
            "Where nối nơi với hoạt động. Một mệnh đề bổ sung với which có thể cho thêm thông tin về địa điểm đã rõ.",
            "Where links a place with an activity. An additional which-clause can add information about a place already identified.",
            "where连接地点和活动；补充性的which从句可为已明确的地点添加信息。",
          ),
          examples: [
            ex(
              "The workshop is a place where people share tools.",
              "Xưởng là nơi mọi người chia sẻ dụng cụ.",
              "工坊是人们分享工具的地方。",
            ),
            ex(
              "The workshop, which opens on Wednesdays, is beside the garden.",
              "Xưởng, mở vào thứ Tư, nằm cạnh vườn.",
              "工坊在花园旁，每周三开放。",
            ),
          ],
        },
      ],
      pronunciation: [
        {
          text: "The volunteer who helped me lives nearby.",
          guide: l(
            "Giữ mệnh đề who helped me trong cùng nhóm nhịp với volunteer; nhấn HELPED và NEARBY.",
            "Keep who helped me in the same rhythm group as volunteer; stress HELPED and NEARBY.",
            "who helped me与volunteer保持同一节奏组，重读HELPED和NEARBY。",
          ),
        },
      ],
      tasks: [
        task(
          "writing",
          l(
            "Viết 90–170 từ làm hướng dẫn khu bạn sống: giới thiệu hai người, hai nơi hữu ích và một điều người mới dễ hiểu sai.",
            "Write a 90–170-word neighbourhood guide: introduce two people, two useful places and one detail newcomers may misunderstand.",
            "写90–170词社区指南，介绍两个人、两个有用地点及一个新来者可能误解的细节。",
          ),
          "Welcome to Oak Road. The woman who runs the small grocery shop is called Mina, and she can tell you when the weekly market is open. Across the road is a hall where residents meet on Friday evenings. Ravi, whose family has lived here for years, organises those meetings and welcomes new neighbours. Behind the hall is a garden that anyone can visit during the day. You may notice that one section looks untidy, but it is an area where wild flowers are allowed to grow for insects. Please do not remove them. These places are useful, although the best way to understand the street is to stop and talk to the people who use them.",
          [
            l(
              "Quan hệ người/nơi rõ và đại từ phù hợp.",
              "People and places are clearly identified with suitable relative words.",
              "使用合适的关系词明确人物和地点。",
            ),
            l(
              "Có thông tin thiết thực cho người mới.",
              "The guide gives practical information for newcomers.",
              "指南为新来者提供实用信息。",
            ),
            l(
              "Sửa một hiểu lầm bằng lý do chứ không chỉ phủ định.",
              "An assumption is corrected with an explanation, not only a denial.",
              "用解释纠正误解，而不只是予以否定。",
            ),
          ],
        ),
        task(
          "speaking",
          l(
            "Nói 70–130 từ giới thiệu một người có thể giúp và một nơi cần biết; dùng who, whose hoặc where.",
            "In 70–130 words, introduce someone who can help and a useful place; use who, whose or where meaningfully.",
            "用70–130词介绍一位可以提供帮助的人和一个实用地点，有意义地使用who、whose或where。",
          ),
          "The person who can help you with your bicycle is Jo. She works at the repair workshop beside the station. It is a place where you can borrow simple tools or ask a volunteer for advice. Jo, whose brother teaches a weekend repair class, usually works there on Tuesday evenings. You should bring your bike before seven because the workshop closes at eight. The door that faces the station is for deliveries, so use the entrance beside the café. I can show you the way after lunch.",
          [
            l(
              "Người nghe xác định đúng người và nơi.",
              "The listener can identify the right person and place.",
              "听者能识别正确的人和地点。",
            ),
            l(
              "Các mệnh đề quan hệ giúp truyền thông tin thật.",
              "Relative clauses communicate useful information.",
              "关系从句传递有用信息。",
            ),
            l(
              "Chỉ dẫn giờ và lối vào dễ nghe.",
              "Opening times and entrance instructions are easy to hear.",
              "开放时间和入口指示清楚易懂。",
            ),
          ],
        ),
      ],
      review: [
        l(
          "Có mệnh đề quan hệ nào thiếu thông tin cần thiết không?",
          "Does any relative clause fail to identify its person or place?",
          "关系从句是否真正说明了所指人物或地点？",
        ),
        l(
          "Tôi có tránh lặp chủ ngữ như who he không?",
          "Did I avoid repeating a subject, such as who he?",
          "我是否避免了who he这样的主语重复？",
        ),
      ],
    },
  }),
  lesson(6, {
    title: l(
      "Cùng sống, cùng thỏa thuận",
      "Sharing a home, sharing decisions",
      "合住与共同决定",
    ),
    skill: "reading",
    minutes: 30,
    text: `Four friends share a flat near their college. At first, they expected daily life to be simple because they already knew one another. After a month, however, small problems began to cause arguments. Cups stayed in the sink, music continued late at night, and nobody knew who should buy cleaning products.

On Sunday, they held a house meeting. Eva suggested that they should discuss habits before blaming anyone. She explained that she needed a quiet hour after ten because she started work early. Tom replied that he did not have to study every evening, but he understood why others needed quiet. They agreed that music could continue through headphones after ten.

For the kitchen, they chose a flexible system. Everyone has to wash their own dishes before going to bed. A different person should clean the shared surfaces each week, and the name will appear on a simple list. People do not have to cook together, but they must tell the others before using food that belongs to someone else. They must not leave the front door unlocked when nobody is home.

The friends also agreed to review the system after two weeks. Eva said they should allow changes if someone had an exam or a difficult work schedule. Tom offered to buy the first set of cleaning products, and the group decided to share the cost. Their new rules did not solve every problem immediately. Still, everyone felt better because the responsibilities were clear and asking for a change no longer seemed like starting an argument.`,
    translation: [
      "Bốn người bạn thuê chung căn hộ gần trường cao đẳng. Ban đầu họ nghĩ cuộc sống sẽ dễ vì đã quen nhau. Nhưng sau một tháng, những vấn đề nhỏ gây cãi nhau: cốc còn trong bồn, nhạc mở muộn và không ai biết ai mua đồ vệ sinh. Chủ nhật họ họp gia đình. Eva đề nghị bàn thói quen trước khi trách ai. Cô cần một giờ yên tĩnh sau mười giờ vì bắt đầu làm sớm. Tom nói mình không cần học mỗi tối nhưng hiểu người khác cần yên lặng. Họ đồng ý sau mười giờ có thể nghe nhạc bằng tai nghe. Với bếp, họ chọn hệ thống linh hoạt. Mọi người phải rửa bát của mình trước khi ngủ. Mỗi tuần một người khác nên lau bề mặt chung; tên được ghi trên danh sách đơn giản. Không bắt buộc nấu chung nhưng phải nói với người khác trước khi dùng thức ăn thuộc về họ. Không được để cửa trước không khóa khi không ai ở nhà. Nhóm sẽ xem lại hệ thống sau hai tuần. Eva nói nên cho phép thay đổi nếu ai có kỳ thi hoặc lịch làm khó khăn. Tom đề nghị mua bộ đồ vệ sinh đầu tiên và cả nhóm chia chi phí. Quy tắc mới không giải quyết ngay mọi vấn đề, nhưng mọi người thấy dễ chịu hơn vì trách nhiệm rõ và việc xin điều chỉnh không còn giống bắt đầu tranh cãi.",
      "四个朋友合住在学院附近的一套公寓。起初，他们觉得彼此认识，日常生活应该很简单。但一个月后，小问题开始引起争论：杯子留在水槽里，音乐播放到深夜，没人知道谁该买清洁用品。周日，他们举行了合住会议。伊娃建议先讨论习惯，不要先责怪别人。她说明自己上班早，所以十点后需要安静。汤姆说他不必每天晚上学习，但理解其他人需要安静。他们同意十点后可以用耳机继续听音乐。厨房方面，他们选择了灵活办法：每个人睡觉前必须洗自己的餐具；每周由不同的人清洁共用台面，名字写在简单的名单上。大家不必一起做饭，但使用别人的食物前必须告诉对方。家里没人时，绝不能让前门不锁。他们还同意两周后重新检查这个制度。伊娃认为，如果有人考试或工作安排困难，就应该允许调整。汤姆主动提出购买第一批清洁用品，大家决定分摊费用。新规则没有立刻解决所有问题，但大家感觉更好了，因为责任明确，提出调整也不再像是在发起争吵。",
    ],
    explanation: l(
      "Should đưa lời khuyên; have to/must nêu trách nhiệm. Must not là cấm; do not have to là không bắt buộc. Khi thương lượng, giải thích nhu cầu thay vì chỉ ra lệnh.",
      "Should gives advice; have to/must express responsibility. Must not prohibits; do not have to removes an obligation. In negotiation, explain the need behind a rule.",
      "should提出建议，have to/must表达责任。must not表示禁止，do not have to表示没有义务。协商时要解释规则背后的需要。",
    ),
    vocabulary: [
      v("share", "dùng chung", "use something with other people", "共用"),
      v("sink", "bồn rửa", "a bowl-shaped fixture for washing", "水槽"),
      v(
        "cleaning products",
        "đồ vệ sinh",
        "materials used to clean things",
        "清洁用品",
      ),
      v("blaming", "trách móc", "saying a person caused a problem", "责怪"),
      v("headphones", "tai nghe", "devices for private listening", "耳机"),
      v("flexible", "linh hoạt", "able to change when needed", "灵活的"),
      v("surfaces", "bề mặt", "outer or top parts of objects", "表面"),
      v("belongs to", "thuộc về", "is owned by", "属于"),
      v("unlocked", "không khóa", "not secured with a lock", "未锁的"),
      v("review", "xem lại", "check and consider again", "重新检查"),
      v(
        "responsibilities",
        "trách nhiệm",
        "things people are expected to do",
        "责任",
      ),
      v(
        "argument",
        "cuộc tranh cãi",
        "a disagreement expressed strongly",
        "争论",
      ),
    ],
    questions: [
      c(
        "Why did the friends hold a meeting?",
        [
          "Small daily problems were causing arguments.",
          "They needed to agree a new timetable for their college classes.",
          "They wanted to replace shared costs with separate bills.",
        ],
        "Small daily problems were causing arguments.",
        "The opening lists practical problems that needed discussion.",
      ),
      c(
        "What is allowed after ten?",
        [
          "Listening to music through headphones",
          "Playing loud music in the kitchen",
          "Leaving all dishes until morning",
        ],
        "Listening to music through headphones",
        "Headphones meet both quiet and listening needs.",
      ),
      c(
        "Which action is not compulsory?",
        [
          "Cooking together",
          "Washing your own dishes",
          "Locking the empty flat",
        ],
        "Cooking together",
        "Do not have to marks the optional action.",
      ),
      c(
        "Which sentence means an action is forbidden?",
        [
          "You must not leave the door unlocked.",
          "You do not have to cook together.",
          "You should review the list.",
        ],
        "You must not leave the door unlocked.",
        "Must not prohibits leaving the door unsecured.",
      ),
      c(
        "Why will they review the system?",
        [
          "Schedules and needs may require adjustments.",
          "The agreement already fixes every future schedule change.",
          "The meeting was mainly about finding a different flat.",
        ],
        "Schedules and needs may require adjustments.",
        "The system allows changes for exams or difficult schedules.",
      ),
      c(
        "Which advice is most cooperative?",
        [
          "We should explain our needs before blaming anyone.",
          "We should ask the busiest person to follow the others' schedule.",
          "We should wait until everyone is angry before changing the rules.",
        ],
        "We should explain our needs before blaming anyone.",
        "It encourages discussion of needs rather than personal attacks.",
      ),
      t(
        "Complete: Cooking together is optional, so we ___ cook together. (use have to)",
        "do not have to",
        "Do not have to means there is no obligation, unlike must not.",
      ),
    ],
    unit: {
      objectives: [
        l(
          "Phân biệt lời khuyên, nghĩa vụ và điều bị cấm.",
          "Distinguish advice, obligation and prohibition.",
          "区分建议、义务和禁止。",
        ),
        l(
          "Thỏa thuận quy tắc chung bằng cách giải thích nhu cầu.",
          "Negotiate shared rules by explaining needs.",
          "通过解释需要协商共同规则。",
        ),
      ],
      teachingPoints: [
        {
          title: l(
            "Các mức trách nhiệm",
            "Degrees of responsibility",
            "责任的程度",
          ),
          explanation: l(
            "Should nhẹ hơn must/have to. Sau động từ tình thái dùng động từ nguyên mẫu không to.",
            "Should is softer than must/have to. A modal is followed by a base verb without to.",
            "should比must/have to更温和；情态动词后接不带to的动词原形。",
          ),
          examples: [
            ex(
              "We should discuss the rota.",
              "Chúng ta nên bàn lịch phân công.",
              "我们应该讨论轮值表。",
            ),
            ex(
              "Everyone has to wash their own dishes.",
              "Ai cũng phải rửa bát của mình.",
              "每个人都必须洗自己的餐具。",
            ),
          ],
        },
        {
          title: l(
            "Không bắt buộc và không được phép",
            "Optional versus forbidden",
            "可选与禁止",
          ),
          explanation: l(
            "Do not have to cho phép bỏ qua; must not ngăn một hành động. Giải thích sự khác nhau trước khi thống nhất quy tắc.",
            "Do not have to allows a choice; must not blocks an action. Make that difference clear when agreeing rules.",
            "do not have to允许选择，must not禁止动作；商定规则时要明确这个区别。",
          ),
          examples: [
            ex(
              "You do not have to eat with us.",
              "Bạn không bắt buộc ăn cùng chúng tôi.",
              "你不必和我们一起吃饭。",
            ),
            ex(
              "You must not use someone else's food without asking.",
              "Bạn không được dùng thức ăn của người khác khi chưa hỏi.",
              "没有询问就不能用别人的食物。",
            ),
          ],
        },
      ],
      pronunciation: [
        {
          text: "You don't have to cook, but you must not leave dirty dishes.",
          guide: l(
            "Nhấn COOK và DIRTY DISHES; đọc rõ not trong vế cấm để không đổi ý.",
            "Stress COOK and DIRTY DISHES; make not in the prohibition audible so the meaning stays clear.",
            "重读COOK和DIRTY DISHES，禁止部分的not要清楚，避免改变意思。",
          ),
        },
      ],
      tasks: [
        task(
          "writing",
          l(
            "Viết 90–170 từ đề xuất thỏa thuận cho nhà chung: hai nghĩa vụ, một việc tự chọn, một lời khuyên và thời điểm xem lại.",
            "Write a 90–170-word shared-home agreement: include two obligations, one optional action, advice and a review date.",
            "写90–170词合住约定，包含两项义务、一项自选行为、一条建议和检查日期。",
          ),
          "Here is a proposal for our shared flat. Everyone has to clean the dishes they use before going to bed, and we must lock the front door when the last person leaves. We do not have to eat together, but we should tell each other if we are planning to use the kitchen for a long time. You must not take another person's food without asking. I suggest a weekly list for cleaning shared surfaces, with a different person responsible each week. If someone has an exam or a late work shift, we should agree on a swap. Let's review the arrangement after two weeks and discuss what is working before adding more rules.",
          [
            l(
              "Phân biệt việc bắt buộc, tự chọn và bị cấm.",
              "Compulsory, optional and prohibited actions are distinguished.",
              "区分必须、自选和禁止的行为。",
            ),
            l(
              "Quy tắc có lý do hoặc hoàn cảnh hợp lý.",
              "Rules respond to understandable needs or circumstances.",
              "规则回应合理需要或情境。",
            ),
            l(
              "Có cơ chế đổi việc và xem lại.",
              "The agreement includes a way to swap and review responsibilities.",
              "约定包含调整和检查责任的办法。",
            ),
          ],
        ),
        task(
          "speaking",
          l(
            "Nói 70–130 từ đề nghị bạn cùng nhà giảm tiếng ồn; nêu nhu cầu, đề xuất và mời họ phản hồi.",
            "In 70–130 words, ask a flatmate to reduce noise: explain your need, suggest a solution and invite a response.",
            "用70–130词请室友减少噪声，说明需要、提出办法并邀请回应。",
          ),
          "Could we talk about the music in the evening? I start work at six, so I need to sleep earlier on weekdays. You don't have to stop listening completely, but perhaps you could use headphones after ten. We should also agree on a different arrangement for Friday nights when nobody has to get up early. I know you enjoy practising with your friends, and I don't want to make that impossible. What do you think would work? We could try an arrangement for a week and then check how we both feel.",
          [
            l(
              "Nêu nhu cầu mà không công kích cá nhân.",
              "The need is explained without attacking the person.",
              "说明需要而不攻击个人。",
            ),
            l(
              "Đề xuất có chỗ cho người khác lựa chọn.",
              "The solution leaves room for the other person's needs.",
              "解决办法照顾对方的需要。",
            ),
            l(
              "Ngữ điệu lịch sự và có lời mời phản hồi.",
              "Polite intonation supports an invitation to respond.",
              "礼貌语调配合邀请对方回应。",
            ),
          ],
        ),
      ],
      review: [
        l(
          "Tôi có nhầm must not với don't have to?",
          "Did I confuse must not with don't have to?",
          "我是否混淆了must not和don't have to？",
        ),
        l(
          "Lời khuyên của tôi có giải thích nhu cầu đằng sau?",
          "Does my advice explain the need behind it?",
          "我的建议是否解释了背后的需要？",
        ),
      ],
    },
  }),
  lesson(7, {
    title: l(
      "Chuyển tin cho đúng",
      "Passing on the right message",
      "准确转达消息",
    ),
    skill: "reading",
    minutes: 30,
    text: `On Monday, the community choir received several different messages about its next concert. One singer said the performance had been cancelled. Another believed it had moved to Friday. The group chat became confusing, and people began changing their plans before anyone checked the details.

Jules decided to call Emma, the organiser. Emma explained that the school hall was unavailable on Saturday evening because a pipe needed repairing. "We are looking for another venue," she said. "The concert is still planned for Saturday, but I will confirm the location tomorrow." Jules asked whether singers should continue rehearsing. Emma said they should and promised to send a clear notice to everyone.

Jules then wrote a short update. He said that Emma was looking for another venue and that she would confirm the location the following day. He also explained that she had not cancelled the concert. Instead of copying the earlier rumours, he named the person he had contacted and separated confirmed information from things that were still uncertain.

On Tuesday, Emma announced that the concert would take place in the library meeting room. It had fewer seats, so each singer could invite only two guests. Jules checked that everyone had read the message, including a member who did not use the group chat. At rehearsal, they discussed what had caused the confusion. The problem was not that people wanted to help. It was that guesses had started to sound like facts as the messages passed from one person to another.`,
    translation: [
      "Thứ Hai, dàn hợp xướng cộng đồng nhận nhiều tin khác nhau về buổi diễn sắp tới. Một người nói đã hủy; người khác nghĩ chuyển sang thứ Sáu. Nhóm trò chuyện rối lên và mọi người đổi kế hoạch trước khi kiểm tra. Jules gọi Emma, người tổ chức. Emma giải thích hội trường trường học không dùng được tối thứ Bảy vì một ống nước cần sửa. Cô nói họ đang tìm địa điểm khác, buổi diễn vẫn dự kiến thứ Bảy và sẽ xác nhận nơi vào ngày mai. Jules hỏi có nên tiếp tục tập không. Emma nói nên và hứa gửi thông báo rõ cho mọi người. Jules viết cập nhật ngắn: Emma đang tìm chỗ khác và sẽ xác nhận vào ngày hôm sau; cô chưa hủy diễn. Thay vì chép lại tin đồn, anh nêu người đã liên hệ và tách thông tin chắc chắn với điều còn chưa rõ. Thứ Ba Emma thông báo diễn ở phòng họp thư viện. Số ghế ít hơn nên mỗi ca viên chỉ mời được hai khách. Jules kiểm tra mọi người đã đọc tin, kể cả một người không dùng nhóm. Lúc tập, họ bàn nguyên nhân gây rối. Vấn đề không phải mọi người muốn giúp mà là phỏng đoán dần nghe như sự thật khi tin truyền từ người này sang người khác.",
      "周一，社区合唱团收到关于下一场音乐会的几种不同消息。一位成员说演出取消了，另一位以为改到了周五。群聊变得混乱，大家还没核实细节就开始改变计划。朱尔斯决定给组织者艾玛打电话。艾玛解释，学校礼堂周六晚上不能使用，因为有水管需要修理。她说他们正在找另一个场地，音乐会仍计划周六举行，明天会确认地点。朱尔斯问是否应该继续排练。艾玛回答应该，并答应给所有人发一份清楚的通知。朱尔斯随后写了简短更新，说艾玛正在找新场地，将在第二天确认地点，也说明她没有取消演出。他没有照抄先前的传言，而是注明联系了谁，并区分已确认的信息和仍不确定的事。周二，艾玛宣布演出将在图书馆会议室举行。座位较少，所以每位成员只能邀请两位客人。朱尔斯确认所有人都读到了消息，包括一位不用群聊的成员。排练时，他们讨论了混乱的原因。问题并不是大家不愿帮忙，而是消息从一个人传到另一个人时，猜测开始听起来像事实。",
    ],
    explanation: l(
      "Khi thuật lại ở quá khứ, am/is thường chuyển thành was và will thành would; tomorrow thành the following day nếu mốc đã đổi. Câu hỏi gián tiếp dùng thứ tự chủ ngữ–động từ.",
      "When reporting from a later past point, am/is commonly becomes was and will becomes would; tomorrow may become the following day. Indirect questions use statement word order.",
      "从之后的过去时间转述时，am/is常变成was，will变成would；tomorrow可改为the following day。间接疑问句使用陈述语序。",
    ),
    vocabulary: [
      v("choir", "dàn hợp xướng", "a group singing together", "合唱团"),
      v(
        "performance",
        "buổi diễn",
        "an event presenting music or drama",
        "演出",
      ),
      v("cancelled", "đã hủy", "stopped a planned event", "取消了"),
      v("organiser", "người tổ chức", "a person arranging an event", "组织者"),
      v(
        "unavailable",
        "không dùng được",
        "not ready or free for use",
        "无法使用的",
      ),
      v("venue", "địa điểm sự kiện", "a place where an event happens", "场地"),
      v("confirm", "xác nhận", "make information certain", "确认"),
      v("rehearsing", "tập diễn", "practising for a performance", "排练"),
      v(
        "rumours",
        "tin đồn",
        "information passed around without confirmation",
        "传言",
      ),
      v("uncertain", "chưa chắc", "not known clearly", "不确定的"),
      v("guests", "khách mời", "people invited to an event", "客人"),
      v(
        "guesses",
        "phỏng đoán",
        "ideas offered without enough information",
        "猜测",
      ),
    ],
    questions: [
      c(
        "What was definitely unavailable?",
        [
          "The school hall on Saturday evening",
          "The replacement room at the town centre",
          "The choir's rehearsal time",
        ],
        "The school hall on Saturday evening",
        "Emma confirmed a problem with the hall, not the whole event.",
      ),
      c(
        "What did Emma say about the concert date?",
        [
          "It was still planned for Saturday.",
          "It had moved to Friday.",
          "It would never be rescheduled.",
        ],
        "It was still planned for Saturday.",
        "The venue was uncertain while the date remained planned.",
      ),
      c(
        "What made Jules's update more reliable?",
        [
          "He named a checked source and separated uncertainty.",
          "He treated an unconfirmed possibility as the new arrangement.",
          "He shortened the message by leaving out what was still uncertain.",
        ],
        "He named a checked source and separated uncertainty.",
        "His message identified Emma and did not turn guesses into facts.",
      ),
      c(
        "Report Emma's words: 'I will confirm tomorrow.'",
        [
          "She said she would confirm the following day.",
          "She said she would confirm the previous day.",
          "She asked whether she would confirm the following day.",
        ],
        "She said she would confirm the following day.",
        "Will shifts to would and the time phrase follows the changed reporting point.",
      ),
      c(
        "Choose the correct indirect question.",
        [
          "Jules asked whether they should rehearse.",
          "Jules asked whether should they rehearse.",
          "Jules asked them to rehearse.",
        ],
        "Jules asked whether they should rehearse.",
        "Indirect questions keep subject before the verb.",
      ),
      c(
        "Why was each singer limited to two guests?",
        [
          "The new room had fewer seats.",
          "The singers had requested more time to practise.",
          "The organiser wanted to move the concert to a weekday.",
        ],
        "The new room had fewer seats.",
        "The capacity of the replacement venue explains the limit.",
      ),
      t(
        "Report: Emma said, 'We are looking for another venue.' Complete: Emma said they ___ for another venue.",
        "were looking",
        "Are commonly shifts to were when reporting from a later past point.",
      ),
    ],
    unit: {
      objectives: [
        l(
          "Thuật lại lời nhắn và câu hỏi đơn giản chính xác.",
          "Report simple messages and questions accurately.",
          "准确转述简单消息和问题。",
        ),
        l(
          "Tách thông tin đã kiểm tra khỏi phỏng đoán.",
          "Separate checked information from guesses.",
          "区分已核实信息和猜测。",
        ),
      ],
      teachingPoints: [
        {
          title: l(
            "Thay đổi điểm nhìn khi thuật lại",
            "Shifting the reporting viewpoint",
            "改变转述视角",
          ),
          explanation: l(
            "Đổi người, thì và từ chỉ thời gian theo mốc thuật lại; không thay máy móc nếu thông tin vẫn hiện thời.",
            "Change people, time forms and time words to fit the reporting point; do not shift mechanically if the information is still current.",
            "按转述时间调整人称、时态和时间词；信息仍然有效时不必机械改变。",
          ),
          examples: [
            ex(
              "Emma said that she was looking for another venue.",
              "Emma nói cô đang tìm địa điểm khác.",
              "艾玛说她正在寻找另一个场地。",
            ),
            ex(
              "She said she would confirm the location the following day.",
              "Cô nói sẽ xác nhận địa điểm ngày hôm sau.",
              "她说第二天会确认地点。",
            ),
          ],
        },
        {
          title: l(
            "Câu hỏi gián tiếp và nguồn tin",
            "Indirect questions and sources",
            "间接问题与信息来源",
          ),
          explanation: l(
            "Dùng asked whether/if cho câu hỏi có–không, rồi giữ thứ tự câu kể. Nêu người nguồn tin để tránh biến đồn đoán thành sự thật.",
            "Use asked whether/if for yes/no questions, followed by statement order. Name the source so a rumour is not presented as a fact.",
            "是非问题用asked whether/if，后接陈述语序。注明来源，避免把传言写成事实。",
          ),
          examples: [
            ex(
              "He asked whether rehearsals should continue.",
              "Anh hỏi các buổi tập có nên tiếp tục không.",
              "他问是否应继续排练。",
            ),
            ex(
              "According to Emma, the date has not changed.",
              "Theo Emma, ngày chưa thay đổi.",
              "据艾玛所说，日期没有改变。",
            ),
          ],
        },
      ],
      pronunciation: [
        {
          text: "She said that the concert was still on Saturday.",
          guide: l(
            "Nhấn STILL và SATURDAY; that đọc nhẹ nhưng giữ nhịp câu tường thuật liền mạch.",
            "Stress STILL and SATURDAY; keep that light and the reported message in one clear rhythm group.",
            "重读STILL和SATURDAY，that弱读，转述内容保持清楚连贯的节奏。",
          ),
        },
      ],
      tasks: [
        task(
          "writing",
          l(
            "Viết 90–170 từ cập nhật sự kiện dựa trên tin đã kiểm tra: thuật lại hai lời nhắn, một câu hỏi, và nói rõ điều chưa xác nhận.",
            "Write a 90–170-word event update based on checked information: report two messages, one question and one detail that remains unconfirmed.",
            "依据已核实信息写90–170词活动更新，转述两条消息、一个问题，并说明一项尚未确认的细节。",
          ),
          "I spoke to our trip organiser this afternoon because several people had heard different departure times. She said that the coach would still leave at eight on Sunday. She explained that the usual car park was closed and that she was checking a replacement meeting point. I asked whether we needed to bring printed tickets, and she said that a phone copy would be enough. The meeting point has not been confirmed yet, so please do not share the suggestion about the supermarket as a fact. The organiser promised to send the final address tomorrow. I will phone the two members who do not use our group chat once that message arrives.",
          [
            l(
              "Tin nguồn và điều chưa chắc được phân biệt.",
              "The checked source and uncertain detail are distinguished.",
              "区分已核实来源和不确定细节。",
            ),
            l(
              "Nhân xưng, thì và mốc thời gian nhất quán.",
              "Pronouns, time forms and reporting times are consistent.",
              "人称、时态和转述时间一致。",
            ),
            l(
              "Câu hỏi gián tiếp giữ thứ tự câu kể.",
              "The indirect question uses statement word order.",
              "间接疑问句使用陈述语序。",
            ),
          ],
        ),
        task(
          "speaking",
          l(
            "Nói 70–130 từ chuyển một tin thay đổi cuộc hẹn; nêu ai đã xác nhận và hỏi lại một điểm chưa rõ.",
            "In 70–130 words, pass on a changed arrangement; name who confirmed it and ask about one unclear point.",
            "用70–130词转达约定的变化，说明确认者，并就一个不清楚的细节提问。",
          ),
          "I called Rosa about tomorrow's workshop. She said that the main classroom was unavailable, but the workshop had not been cancelled. She explained that we would meet in the library instead. I asked whether the starting time had changed, and she said it was still two o'clock. She has not confirmed which library entrance we should use, so I am waiting for her final message. Have you heard anything directly from her about that? I will share the address once I receive it, rather than repeat the guesses in the chat.",
          [
            l(
              "Nguồn tin được nêu rõ.",
              "The source is identified clearly.",
              "清楚说明信息来源。",
            ),
            l(
              "Thuật lại đúng tin thay đổi và tin giữ nguyên.",
              "Changed and unchanged details are reported accurately.",
              "准确转述已改变和未改变的细节。",
            ),
            l(
              "Câu hỏi làm rõ điều thực sự còn chưa chắc.",
              "The checking question targets a genuinely uncertain detail.",
              "确认问题针对仍不确定的细节。",
            ),
          ],
        ),
      ],
      review: [
        l(
          "Tôi đã kiểm tra trước khi chuyển tin chưa?",
          "Did I check the source before passing on the message?",
          "转达消息前，我是否核实了来源？",
        ),
        l(
          "Có đổi tomorrow theo đúng mốc thuật lại không?",
          "Does tomorrow change appropriately for my reporting point?",
          "tomorrow是否按转述时间作了合适调整？",
        ),
      ],
    },
  }),
  lesson(8, {
    title: l(
      "Từ giấy cũ đến sổ mới",
      "From old paper to new notebooks",
      "旧纸变新笔记本",
    ),
    skill: "reading",
    minutes: 30,
    text: `A small workshop in Greenfield makes notebooks from paper collected by local offices. Its owner, Priya, invited a group of students to see the process. She explained that the notebooks were not made from every kind of waste paper. Paper covered with plastic or heavy paint was separated before work began.

First, suitable paper is sorted by colour and cut into small pieces. The pieces are placed in water until they become soft. Then the mixture is blended and spread across a flat screen. Water passes through the screen, while the paper material stays on top. Each new sheet is pressed carefully and left to dry. The sheets are checked for holes before they are used in notebooks.

Last year, the workshop used a heated drying room. After the cost of electricity increased, a covered outdoor area was built instead. It saves energy in dry weather, although production takes longer on wet days. Priya does not promise the same drying time every day; she checks the conditions and changes the schedule when necessary.

At the end of the process, the sheets are cut, folded and attached to simple covers. The covers are made by a nearby printing shop. Students asked why the workshop did not claim that all its materials were recycled. Priya showed them the binding thread, which was bought new. She said that a clear description was more useful than a perfect-sounding label. The students left with notebooks and a better idea of the choices behind a familiar object.`,
    translation: [
      "Một xưởng nhỏ ở Greenfield làm sổ từ giấy thu gom ở văn phòng địa phương. Chủ xưởng Priya mời nhóm học sinh xem quy trình. Cô giải thích không phải giấy bỏ đi nào cũng dùng được: giấy phủ nhựa hoặc sơn dày được tách ra trước. Đầu tiên, giấy phù hợp được phân loại theo màu và cắt nhỏ. Những mảnh giấy được ngâm nước đến mềm, sau đó hỗn hợp được xay và trải lên khung lưới phẳng. Nước đi qua lưới còn vật liệu giấy ở trên. Tờ mới được ép cẩn thận rồi để khô; trước khi làm sổ, chúng được kiểm tra lỗ. Năm ngoái xưởng dùng phòng sấy có gia nhiệt. Khi giá điện tăng, họ xây khu vực ngoài trời có mái che thay thế. Nó tiết kiệm điện khi khô ráo nhưng sản xuất lâu hơn vào ngày ẩm. Priya không hứa ngày nào cũng có thời gian sấy như nhau; cô kiểm tra điều kiện rồi điều chỉnh lịch nếu cần. Cuối quy trình, giấy được cắt, gấp và gắn vào bìa đơn giản do một tiệm in gần đó làm. Học sinh hỏi tại sao xưởng không tuyên bố tất cả vật liệu đều tái chế. Priya chỉ sợi chỉ đóng sổ được mua mới. Cô nói mô tả rõ ràng có ích hơn một nhãn nghe hoàn hảo. Học sinh rời đi với sổ và hiểu rõ hơn những lựa chọn đằng sau vật dụng quen thuộc.",
      "格林菲尔德的一家小工坊用当地办公室收集的旧纸制作笔记本。老板普里娅邀请一群学生参观。她说明，不是所有废纸都能使用：覆有塑料或厚涂料的纸在制作前会被分离。首先，合适的纸按颜色分类，再切成小片。纸片放入水中，直到变软。随后，混合物被搅拌并铺在平筛网上。水穿过筛网，纸料留在上面。每张新纸都被小心压平，再晾干。使用前还会检查是否有破洞。去年，工坊使用加热烘干室。电费上涨后，他们改建了一个有遮盖的室外区域。天气干燥时能省能源，但湿天生产需要更长时间。普里娅不会承诺每天相同的干燥时间，而是检查条件，必要时调整进度。最后，纸张被裁切、折叠并固定到简单封面上；封面由附近印刷店制作。学生问为什么工坊不声称所有材料都来自回收。普里娅给他们看新买的装订线。她说，清楚的说明比听起来完美的标签更有用。学生们带着笔记本离开，也更理解熟悉物品背后的选择。",
    ],
    explanation: l(
      "Dùng bị động khi sản phẩm hoặc bước quy trình quan trọng hơn người thực hiện: be + phân từ. Thì nằm ở be: is sorted cho thường lệ, was built cho thay đổi đã xảy ra.",
      "Use passive when the product or process matters more than the actor: be + participle. The form of be carries tense: is sorted for routine, was built for a past change.",
      "当产品或步骤比执行者更重要时，用be加过去分词。be体现时态：is sorted表示常规，was built表示过去的变化。",
    ),
    vocabulary: [
      v(
        "collected",
        "được thu gom",
        "gathered from different places",
        "收集的",
      ),
      v("waste paper", "giấy bỏ đi", "paper no longer needed", "废纸"),
      v("sorted", "được phân loại", "put into groups", "分类的"),
      v("mixture", "hỗn hợp", "different materials combined", "混合物"),
      v("blended", "được xay trộn", "mixed into a smooth material", "搅拌的"),
      v("screen", "khung lưới", "a mesh that lets water pass through", "筛网"),
      v("pressed", "được ép", "pushed flat with pressure", "压平的"),
      v("sheets", "tờ giấy", "individual flat pieces of paper", "纸张"),
      v("production", "sản xuất", "making goods", "生产"),
      v("folded", "được gấp", "bent so one part lies over another", "折叠的"),
      v(
        "binding thread",
        "chỉ đóng sổ",
        "thread that holds pages together",
        "装订线",
      ),
      v(
        "recycled",
        "được tái chế",
        "processed from previously used material",
        "回收再制的",
      ),
    ],
    questions: [
      c(
        "Which paper is excluded before production?",
        [
          "Paper covered with plastic or heavy paint",
          "All paper from local offices",
          "Paper without writing",
        ],
        "Paper covered with plastic or heavy paint",
        "Priya distinguishes unsuitable coatings from usable paper.",
      ),
      c(
        "What is the next step after the soft paper is blended?",
        [
          "The mixture is spread on a screen.",
          "The dry sheets are checked for holes.",
          "The covers are removed.",
        ],
        "The mixture is spread on a screen.",
        "The screen lets water pass through while retaining the paper material.",
      ),
      c(
        "Why was a covered outdoor area built?",
        [
          "Electricity had become more expensive.",
          "The workshop needed a place for students to wait.",
          "The team wanted to avoid checking each dry sheet.",
        ],
        "Electricity had become more expensive.",
        "The drying change responds to energy cost.",
      ),
      c(
        "What limitation comes with outdoor drying?",
        [
          "Wet weather can slow production.",
          "The workshop can guarantee the same completion time every day.",
          "The process no longer needs any time for drying.",
        ],
        "Wet weather can slow production.",
        "The new process depends on conditions and may take longer on wet days.",
      ),
      c(
        "Choose the present passive for a routine.",
        [
          "The paper is sorted by colour.",
          "The paper sorted by colour.",
          "The paper is sorting by colour.",
        ],
        "The paper is sorted by colour.",
        "Be + past participle describes what happens to the paper.",
      ),
      c(
        "Why does Priya avoid an all-recycled claim?",
        [
          "The binding thread is bought new.",
          "The old paper comes from offices.",
          "The covers contain more new paper than old paper.",
        ],
        "The binding thread is bought new.",
        "One new material makes a total recycled claim inaccurate.",
      ),
      t(
        "Complete the past passive: An outdoor drying area ___ . (build / by the team)",
        "was built by the team",
        "Was + built makes the completed past action passive.",
      ),
    ],
    unit: {
      objectives: [
        l(
          "Giải thích một quy trình nhiều bước bằng bị động.",
          "Explain a multi-step process using passive forms.",
          "用被动结构解释多步骤流程。",
        ),
        l(
          "Nêu một thay đổi và giới hạn của quy trình.",
          "Describe a process change and its limitation.",
          "描述流程的变化及其限制。",
        ),
      ],
      teachingPoints: [
        {
          title: l(
            "Sản phẩm làm chủ ngữ",
            "The product as the subject",
            "产品作主语",
          ),
          explanation: l(
            "Đưa vật được xử lý lên đầu câu; thêm by + người làm chỉ khi thông tin đó hữu ích.",
            "Put the item being processed first; add by + actor only when that information is useful.",
            "把被处理的物品放在句首，只在有用时加入by和执行者。",
          ),
          examples: [
            ex(
              "The sheets are checked before use.",
              "Các tờ giấy được kiểm tra trước khi dùng.",
              "纸张使用前会被检查。",
            ),
            ex(
              "The covers are made by a nearby printing shop.",
              "Bìa do một tiệm in gần đó làm.",
              "封面由附近印刷店制作。",
            ),
          ],
        },
        {
          title: l(
            "Thứ tự và thay đổi trong quá khứ",
            "Sequence and past changes",
            "顺序与过去变化",
          ),
          explanation: l(
            "First, then và finally giúp theo quy trình. Quá khứ bị động dùng was/were cho sự thay đổi đã hoàn tất.",
            "First, then and finally guide a process description. Was/were gives a passive account of a completed change.",
            "first、then和finally帮助说明流程，was/were用于已完成变化的被动叙述。",
          ),
          examples: [
            ex(
              "First, the paper is cut. Then it is placed in water.",
              "Đầu tiên giấy được cắt, rồi được cho vào nước.",
              "先切纸，然后放入水中。",
            ),
            ex(
              "A covered area was built last year.",
              "Một khu có mái che đã được xây năm ngoái.",
              "去年建了一个有遮盖的区域。",
            ),
          ],
        },
      ],
      pronunciation: [
        {
          text: "The sheets are checked, pressed and dried.",
          guide: l(
            "Giữ âm cuối checked /t/, pressed /t/ và dried /d/; dừng nhẹ giữa ba bước.",
            "Keep the endings in checked /t/, pressed /t/ and dried /d/; use small pauses between the three steps.",
            "保留checked与pressed的/t/、dried的/d/词尾，在三个步骤间稍作停顿。",
          ),
        },
      ],
      tasks: [
        task(
          "writing",
          l(
            "Viết 90–170 từ hướng dẫn quy trình làm hoặc xử lý một vật quen thuộc, gồm năm bước, một thay đổi và một hạn chế; không đưa lời khuyên kỹ thuật nguy hiểm.",
            "Write 90–170 words explaining how a familiar item is made or handled: include five steps, one change and one limitation; choose a safe everyday process.",
            "用90–170词解释一种熟悉物品的制作或处理方法，包括五个步骤、一个变化及一个限制；选择安全的日常流程。",
          ),
          "At our school library, donated books are prepared before they reach the shelves. First, each book is checked for missing pages. Books in good condition are sorted by topic, and their titles are entered into a shared list. Then a label is attached to each cover. Finally, the books are placed on shelves where readers can find them easily. Last term, a separate shelf was added for large-print books after several readers requested it. The system helps volunteers work together, but it does not guarantee that every donation will be kept. Books that are damaged or unsuitable for the collection are returned to the donor or offered elsewhere with permission.",
          [
            l(
              "Năm bước theo trình tự và chủ ngữ rõ.",
              "Five steps appear in a clear order with identifiable subjects.",
              "五个步骤顺序清楚，主语明确。",
            ),
            l(
              "Bị động hiện tại và quá khứ dùng đúng.",
              "Present and past passive forms match the timeline.",
              "现在与过去被动形式符合时间线。",
            ),
            l(
              "Nêu giới hạn thay vì hứa tuyệt đối.",
              "A limitation is explained without an absolute guarantee.",
              "说明限制，而不是作绝对保证。",
            ),
          ],
        ),
        task(
          "speaking",
          l(
            "Nói 70–130 từ giải thích cách một món đồ được chuẩn bị, dùng trình tự và nêu ai thực hiện khi cần.",
            "In 70–130 words, explain how an item is prepared, using sequence markers and naming actors where helpful.",
            "用70–130词解释一件物品如何被准备，使用顺序词，并在有用时说明执行者。",
          ),
          "Before our community newsletter is sent out, several steps are followed. First, short articles are collected from residents. Then the dates and contact details are checked by two volunteers. The articles are arranged on the pages, and a draft is shared with the writers. Any mistakes are corrected before the final copy is printed. A digital version is also posted for readers who prefer it. Last month, larger type was introduced after feedback from older residents. The newsletter is useful, but urgent updates are still shared separately because printing takes time.",
          [
            l(
              "Người nghe nhận ra trình tự quy trình.",
              "The listener can follow the process sequence.",
              "听者能跟上流程顺序。",
            ),
            l(
              "Người thực hiện chỉ được thêm khi có ích.",
              "Actors are named when they help explain a step.",
              "执行者只在有助于解释步骤时出现。",
            ),
            l(
              "Phân từ cuối câu và từ nối được phát âm rõ.",
              "Participles and sequence markers are audible.",
              "过去分词和顺序词发音清楚。",
            ),
          ],
        ),
      ],
      review: [
        l(
          "Tôi có quên be trước phân từ bị động không?",
          "Did I forget be before a passive participle?",
          "我是否漏掉了被动分词前的be？",
        ),
        l(
          "Mô tả có chỉ rõ nơi quy trình còn giới hạn?",
          "Does the description identify a limitation of the process?",
          "描述是否指出了流程的限制？",
        ),
      ],
    },
  }),
  lesson(9, {
    title: l(
      "Một con phố, hai nhu cầu",
      "One street, two needs",
      "一条街，两种需要",
    ),
    skill: "reading",
    minutes: 30,
    text: `The town is testing a car-free section of Market Street on Saturday mornings. During the trial, vehicles cannot enter between nine and one. Supporters say the change gives families more space to walk and makes it easier to hear conversations outside the cafés. Some shop owners have already placed tables near their entrances.

However, not everyone is pleased. A florist says that older customers sometimes collect heavy plants by car. She supports a quieter street, but she worries that those customers will stop visiting if the nearest parking spaces are too far away. A delivery driver also explains that his route becomes longer when he cannot pass through the street.

At a public meeting, a student named Rosa argues that the trial should continue. In her view, the town needs a chance to learn what works. She points out that the restriction lasts only four hours and that a side road remains open. Nevertheless, she agrees that access for people carrying heavy goods needs more attention.

Rosa proposes a loading point near the florist and clearer signs for delivery drivers. She also suggests collecting comments from people who avoid the street, not only from those enjoying the new tables. The organiser thanks her for offering a practical compromise rather than treating one group as the problem. The council has not made a final decision. It will review the trial after a month, comparing visitors' experiences with shop owners' and drivers' concerns. A quieter street may be possible, but the details matter as much as the idea.`,
    translation: [
      "Thị trấn đang thử nghiệm một đoạn phố Market không có ô tô vào sáng thứ Bảy. Trong đợt thử, xe không vào từ chín giờ đến một giờ. Người ủng hộ nói gia đình có thêm chỗ đi bộ và dễ nghe trò chuyện ngoài quán cà phê. Một số chủ cửa hàng đã kê bàn gần lối vào. Tuy nhiên, không phải ai cũng hài lòng. Chủ tiệm hoa nói khách lớn tuổi đôi khi lái xe tới lấy cây nặng. Cô ủng hộ đường yên tĩnh nhưng lo họ ngừng đến nếu chỗ đỗ gần nhất quá xa. Người giao hàng cũng nói tuyến đi dài hơn khi không được qua phố. Tại cuộc họp công khai, sinh viên Rosa cho rằng nên tiếp tục thử. Theo cô, thị trấn cần cơ hội tìm hiểu điều hiệu quả. Cô nhắc hạn chế chỉ kéo dài bốn tiếng và đường bên vẫn mở. Dù vậy, cô đồng ý cần quan tâm hơn đến người mang hàng nặng. Rosa đề xuất điểm bốc hàng gần tiệm hoa và biển rõ cho người giao hàng. Cô cũng đề nghị lấy ý kiến người tránh phố, không chỉ người thích bàn mới. Người tổ chức cảm ơn vì cô đưa giải pháp dung hòa thay vì xem một nhóm là vấn đề. Chính quyền chưa quyết định cuối cùng. Sau một tháng họ xem lại thử nghiệm, so trải nghiệm khách với lo ngại cửa hàng và tài xế. Phố yên tĩnh hơn có thể thực hiện nhưng chi tiết quan trọng không kém ý tưởng.",
      "镇上正在试行周六上午市场街部分路段无车通行。试行期间，车辆不能在九点至一点之间进入。支持者说，这给家庭更多步行空间，也让人在咖啡馆外更容易听清谈话。有些店主已把桌子放在入口附近。不过，并非所有人都满意。一位花店老板说，年长顾客有时开车来取很重的盆栽。她支持更安静的街道，却担心最近停车位太远会让顾客不再来。送货司机也解释，不能穿过这条街会使路线更长。公开会议上，学生罗莎认为试行应该继续。她觉得小镇需要机会了解什么有效，并指出限制只有四个小时，旁边道路仍可通行。尽管如此，她承认运送重物的人需要更多考虑。罗莎建议在花店旁设置装货点，为送货司机提供更清楚的标识，还建议收集避开这条街的人意见，而不只是询问喜欢新桌子的人。组织者感谢她提出实际折中方案，而不是把某一个群体当成问题。市政部门尚未作最终决定，会在一个月后结合访客、店主和司机的体验检查试行结果。更安静的街道或许能实现，但细节和想法一样重要。",
    ],
    explanation: l(
      "Nêu quan điểm cùng lý do và ví dụ. However/although trình bày điểm trái chiều; therefore/so nêu hệ quả. Thừa nhận một khó khăn không có nghĩa là bỏ quan điểm.",
      "Support an opinion with reasons and examples. However/although introduce contrast; therefore/so express results. Acknowledging a difficulty does not require abandoning your position.",
      "用理由和例子支持观点。however/although表示对比，therefore/so表示结果。承认困难不等于放弃立场。",
    ),
    vocabulary: [
      v("trial", "thử nghiệm", "a temporary test of an idea", "试行"),
      v(
        "vehicles",
        "phương tiện xe",
        "machines carrying people or goods",
        "车辆",
      ),
      v("supporters", "người ủng hộ", "people in favour of an idea", "支持者"),
      v(
        "florist",
        "người bán hoa",
        "a person who sells flowers and plants",
        "花店老板",
      ),
      v("restriction", "hạn chế", "a rule limiting an activity", "限制"),
      v("side road", "đường bên", "a smaller road joining a main road", "支路"),
      v(
        "nevertheless",
        "dù vậy",
        "despite the point just mentioned",
        "尽管如此",
      ),
      v(
        "access",
        "khả năng tiếp cận",
        "the ability to reach a place",
        "通行或到达的便利",
      ),
      v(
        "loading point",
        "điểm bốc hàng",
        "a place for putting goods into vehicles",
        "装货点",
      ),
      v(
        "compromise",
        "giải pháp dung hòa",
        "an agreement meeting different needs partly",
        "折中方案",
      ),
      v("concerns", "mối lo", "issues that cause worry", "担忧"),
      v(
        "comparing",
        "so sánh",
        "looking at differences and similarities",
        "比较",
      ),
    ],
    questions: [
      c(
        "How long is the street closed to vehicles each Saturday?",
        ["Four hours", "The whole day", "One hour"],
        "Four hours",
        "Nine to one is a four-hour period.",
      ),
      c(
        "What is the florist's main concern?",
        [
          "Customers collecting heavy plants may find access difficult.",
          "Café tables make it impossible to walk along the street.",
          "The restriction prevents customers visiting on weekdays.",
        ],
        "Customers collecting heavy plants may find access difficult.",
        "Her concern is access, not a rejection of all quiet-street benefits.",
      ),
      c(
        "Why does Rosa want the trial to continue?",
        [
          "It gives the town time to learn what works.",
          "It makes further feedback unnecessary.",
          "It gives shop owners a permanent arrangement immediately.",
        ],
        "It gives the town time to learn what works.",
        "She treats the temporary trial as a chance to learn.",
      ),
      c(
        "Which proposal addresses a concern directly?",
        [
          "A loading point near the florist",
          "A rule requiring customers to carry plants from distant parking",
          "A longer vehicle restriction on Saturdays",
        ],
        "A loading point near the florist",
        "It responds to the practical problem of carrying heavy goods.",
      ),
      c(
        "Choose a linker for contrast: The street is quieter. ___, some customers need easier access.",
        ["However", "Therefore", "For example"],
        "However",
        "The second statement introduces a concern that contrasts with the benefit.",
      ),
      c(
        "Why include comments from people who avoid the street?",
        [
          "Their missing experience may reveal problems.",
          "Their absence shows that the street is already too quiet.",
          "Their comments will confirm the views of current visitors.",
        ],
        "Their missing experience may reveal problems.",
        "Listening only to current users may miss people discouraged by the change.",
      ),
      t(
        "Complete a balanced sentence using although: ___ I support the trial, access needs improvement.",
        "Although",
        "Although introduces a concession before the main point.",
      ),
    ],
    unit: {
      objectives: [
        l(
          "Nêu và hỗ trợ ý kiến về vấn đề quen thuộc.",
          "Give and support an opinion on a familiar local issue.",
          "对熟悉的本地问题提出并支持观点。",
        ),
        l(
          "Thừa nhận quan điểm khác rồi đề xuất dung hòa.",
          "Acknowledge another view and suggest a compromise.",
          "承认不同观点并提出折中办法。",
        ),
      ],
      teachingPoints: [
        {
          title: l(
            "Quan điểm có lý do",
            "An opinion with reasons",
            "有理由的观点",
          ),
          explanation: l(
            "In my view nêu lập trường; because giải thích; for example làm lý do cụ thể. Không chỉ lặp I think.",
            "In my view signals a position; because explains it; for example makes a reason concrete. Avoid only repeating I think.",
            "in my view表明立场，because解释原因，for example给出细节；不要只重复I think。",
          ),
          examples: [
            ex(
              "In my view, the trial should continue because it gives us useful experience.",
              "Theo tôi nên tiếp tục thử vì nó cho kinh nghiệm hữu ích.",
              "我认为应该继续试行，因为它能提供有用经验。",
            ),
            ex(
              "For example, families can walk together more easily.",
              "Chẳng hạn gia đình có thể đi cùng nhau dễ hơn.",
              "例如，家庭一起步行更方便。",
            ),
          ],
        },
        {
          title: l(
            "Nhượng bộ không mất lập trường",
            "Concession without losing the position",
            "承认问题但保留立场",
          ),
          explanation: l(
            "Although nối mệnh đề; however là từ nối câu và thường đi với dấu chấm hoặc chấm phẩy. Sau nhượng bộ hãy đưa giải pháp.",
            "Although links clauses; however connects sentences and normally follows a full stop or semicolon. Move from the concession to a practical response.",
            "although连接从句，however连接句子，通常跟在句号或分号后；承认问题后提出实际应对。",
          ),
          examples: [
            ex(
              "Although the trial has benefits, deliveries need attention.",
              "Dù thử nghiệm có lợi, việc giao hàng vẫn cần chú ý.",
              "尽管试行有好处，送货问题仍需关注。",
            ),
            ex(
              "The street is quieter. However, some customers need a nearby loading point.",
              "Phố yên tĩnh hơn. Tuy nhiên, một số khách cần điểm bốc hàng gần.",
              "街道更安静了。不过，一些顾客需要附近的装货点。",
            ),
          ],
        },
      ],
      pronunciation: [
        {
          text: "I support the trial. However, access needs improvement.",
          guide: l(
            "Dừng sau trial; đổi nhóm nhịp tại however và nhấn ACCESS để làm rõ điểm trái chiều.",
            "Pause after trial; start a new rhythm group at however and stress ACCESS to mark the contrasting concern.",
            "trial后停顿，however开启新节奏组，重读ACCESS突出不同方面。",
          ),
        },
      ],
      tasks: [
        task(
          "writing",
          l(
            "Viết 90–170 từ gửi diễn đàn khu phố về một thay đổi: nêu quan điểm, hai lý do, một lo ngại và giải pháp khả thi.",
            "Write a 90–170-word neighbourhood forum post about a change: give your position, two reasons, a concern and a practical response.",
            "写90–170词社区论坛帖子，讨论一项变化，给出立场、两个理由、一个担忧及可行应对。",
          ),
          "In my view, the park should keep its new evening opening hours for another month. People who work during the day now have time to walk there, and families can enjoy the cooler part of the evening together. For example, my neighbour has started taking her children after dinner. However, residents near the gate are worried about noise when groups leave late. I understand that concern. The park could put clear quiet-exit signs near the gate and ask visitors to leave through the main path. Although the new hours are useful, we should check whether the noise improves before making them permanent. A short review would help us keep the benefits and respond to the problems.",
          [
            l(
              "Lập trường cùng hai lý do cụ thể.",
              "A clear position is supported by two concrete reasons.",
              "明确立场有两个具体理由支持。",
            ),
            l(
              "Lo ngại khác được trình bày công bằng.",
              "The other concern is represented fairly.",
              "公平呈现另一方担忧。",
            ),
            l(
              "Từ nối và giải pháp dẫn tới kết luận hợp lý.",
              "Linkers and the proposed response lead to a sensible conclusion.",
              "连接词和应对方案导向合理结论。",
            ),
          ],
        ),
        task(
          "speaking",
          l(
            "Nói 70–130 từ trong cuộc họp: ủng hộ hoặc phản đối thay đổi, rồi đáp lại một lo ngại mà không công kích.",
            "Speak for 70–130 words at a meeting: support or oppose a change, then respond to one concern without attacking anyone.",
            "在会议上用70–130词支持或反对一项变化，并不带攻击地回应一个担忧。",
          ),
          "I would like the book fair to stay in the courtyard when the weather is good. It gives people more space, and visitors can see the tables from the street. However, I understand why some sellers worry about carrying boxes outside. Perhaps we could organise a small team to help them before the fair begins. I don't think we should ignore that difficulty, but it does not mean the outdoor plan cannot work. Let's try the support team once and ask sellers afterwards whether it made a difference.",
          [
            l(
              "Quan điểm được hỗ trợ bằng lợi ích hoặc ví dụ.",
              "A benefit or example supports the position.",
              "用好处或例子支持立场。",
            ),
            l(
              "Phản hồi lo ngại đúng trọng tâm.",
              "The response addresses the stated concern.",
              "回应切合所提出的担忧。",
            ),
            l(
              "Ngữ điệu tôn trọng và kết thúc bằng hành động.",
              "Respectful intonation leads to an actionable ending.",
              "语调尊重，结尾提出可执行行动。",
            ),
          ],
        ),
      ],
      review: [
        l(
          "Tôi có dùng because và however đúng quan hệ ý nghĩa?",
          "Do because and however express the right relationships?",
          "because和however是否表达了正确的意义关系？",
        ),
        l(
          "Tôi đã đưa giải pháp cho lo ngại đã thừa nhận?",
          "Did I propose a response to the concern I acknowledged?",
          "我是否对承认的问题提出了应对？",
        ),
      ],
    },
  }),
  lesson(10, {
    title: l(
      "Email làm rõ công việc",
      "An email that makes work clear",
      "让工作清楚的邮件",
    ),
    skill: "reading",
    minutes: 30,
    text: `Subject: Friday display session — materials and timing

Dear Ms Patel,

Thank you for agreeing to lead a short display session for our library volunteers this Friday. We are looking forward to learning how to arrange information so that visitors can find it easily. As discussed, the session is booked for two o'clock in the meeting room and should last about forty minutes.

I am writing to confirm the materials and ask about one change. We can provide paper, pens, a projector and examples of our current posters. Could you please let us know whether you need anything else? If you plan to show slides, please send the file by Thursday afternoon so we can check it on the library computer.

Our caretaker has told us that the front entrance will be closed during the session because a step is being repaired. Visitors will use the side entrance next to the bicycle stand. I have attached a simple map, and a volunteer will wait outside to guide people. The meeting room itself is still available, so the date and time have not changed.

One volunteer has asked whether the session will include time to discuss a poster she is designing. Would it be possible to leave ten minutes for questions at the end? If that would make the session too long, we can arrange a separate conversation afterwards.

Please reply when convenient to confirm the materials and question time. Thank you again for sharing your experience with us.

Best wishes,

Sam Rivera
Volunteer coordinator`,
    translation: [
      "Tiêu đề: Buổi hướng dẫn trưng bày thứ Sáu — vật liệu và thời gian. Kính gửi bà Patel, cảm ơn bà đã đồng ý hướng dẫn ngắn cho tình nguyện viên thư viện vào thứ Sáu. Chúng tôi mong học cách sắp xếp thông tin để khách dễ tìm. Như đã trao đổi, buổi diễn ra lúc hai giờ ở phòng họp, khoảng bốn mươi phút. Tôi viết để xác nhận vật liệu và hỏi về một thay đổi. Chúng tôi có giấy, bút, máy chiếu và ví dụ áp phích hiện tại. Xin bà cho biết có cần gì khác không. Nếu dùng slide, vui lòng gửi tệp trước chiều thứ Năm để chúng tôi kiểm tra trên máy thư viện. Nhân viên phụ trách cơ sở cho biết lối trước đóng trong buổi học vì đang sửa một bậc thềm. Khách dùng lối bên cạnh giá xe đạp. Tôi đính kèm bản đồ đơn giản và sẽ có tình nguyện viên đứng ngoài chỉ đường. Phòng họp vẫn dùng được nên ngày, giờ không đổi. Một tình nguyện viên hỏi có thời gian bàn về áp phích cô đang thiết kế không. Liệu có thể dành mười phút hỏi đáp cuối buổi? Nếu như vậy làm buổi quá dài, chúng tôi có thể sắp xếp nói riêng sau đó. Xin bà phản hồi lúc thuận tiện để xác nhận vật liệu và thời gian hỏi đáp. Cảm ơn bà đã chia sẻ kinh nghiệm. Trân trọng, Sam Rivera, điều phối viên tình nguyện.",
      "主题：周五展示设计活动——材料与时间。帕特尔女士：感谢您同意本周五为图书馆志愿者带领一次简短活动。我们期待学习怎样安排信息，让访客更容易找到内容。按照先前讨论，活动已订在会议室，下午两点开始，约四十分钟。我写信确认材料，并说明一项变化。我们可以提供纸、笔、投影仪以及现有海报样本。请告知是否还需要其他物品。如果您使用幻灯片，请在周四下午前发送文件，方便我们在图书馆电脑上检查。管理员告诉我们，活动期间前门将关闭，因为一个台阶正在维修。访客需使用自行车架旁的侧门。我附上了简单地图，一位志愿者将在外面引导。会议室仍可使用，所以日期和时间没有改变。一位志愿者询问能否讨论她正在设计的海报。最后是否可以留下十分钟提问？如果这样会使活动太长，我们可另外安排结束后的谈话。请在方便时回复，确认材料及提问时间。再次感谢您分享经验。祝好，萨姆·里韦拉，志愿者协调员。",
    ],
    explanation: l(
      "Email công việc nên nêu mục đích sớm, nhóm chi tiết liên quan và yêu cầu phản hồi rõ. Could you/Would it be possible lịch sự hơn mệnh lệnh; ngày giờ và tệp đính kèm phải cụ thể.",
      "A work email states its purpose early, groups related details and makes the requested response clear. Could you/Would it be possible soften requests; dates, times and attachments need precision.",
      "工作邮件应早说明目的、归类相关细节并明确期待回复。Could you/Would it be possible使请求更礼貌，日期、时间和附件要具体。",
    ),
    vocabulary: [
      v("subject", "tiêu đề email", "the heading of an email", "主题"),
      v(
        "display",
        "trưng bày",
        "an arrangement of information or objects",
        "展示",
      ),
      v("materials", "vật liệu", "items needed for an activity", "材料"),
      v("provide", "cung cấp", "make something available", "提供"),
      v(
        "projector",
        "máy chiếu",
        "a device showing an image on a large surface",
        "投影仪",
      ),
      v(
        "slides",
        "slide trình chiếu",
        "individual pages of a presentation",
        "幻灯片",
      ),
      v(
        "caretaker",
        "người phụ trách cơ sở",
        "a person looking after a building",
        "管理员",
      ),
      v("entrance", "lối vào", "a way into a place", "入口"),
      v("attached", "đã đính kèm", "included as an extra file", "已附上"),
      v("guide", "chỉ đường", "help someone find the way", "引导"),
      v(
        "convenient",
        "thuận tiện",
        "suitable for someone's time or needs",
        "方便的",
      ),
      v(
        "coordinator",
        "điều phối viên",
        "someone organising people and tasks",
        "协调员",
      ),
    ],
    questions: [
      c(
        "What is the email's main purpose?",
        [
          "Confirm arrangements and request information",
          "Confirm that the session has moved to a new date",
          "Request a different speaker for the display session",
        ],
        "Confirm arrangements and request information",
        "The email confirms practical details and asks for materials and question time.",
      ),
      c(
        "When should slides be sent?",
        [
          "By Thursday afternoon",
          "After the Friday session",
          "Before Friday afternoon without a stated deadline",
        ],
        "By Thursday afternoon",
        "The deadline allows a technical check before the session.",
      ),
      c(
        "What has changed?",
        [
          "The entrance visitors will use",
          "The meeting room and date",
          "The speaker's topic",
        ],
        "The entrance visitors will use",
        "The front entrance is closed but the room and timing stay the same.",
      ),
      c(
        "Why is a map attached?",
        [
          "To show the side entrance",
          "To replace all volunteer guidance",
          "To explain the slide design",
        ],
        "To show the side entrance",
        "The map supports the changed access instructions.",
      ),
      c(
        "Which request fits the polite work email?",
        [
          "Could you please let us know what you need?",
          "Send whatever you think is right; we do not need details.",
          "We need your list immediately, so send it now.",
        ],
        "Could you please let us know what you need?",
        "Could you please makes a respectful, clear request.",
      ),
      c(
        "What alternative is offered if question time is too long?",
        [
          "A separate conversation afterwards",
          "Asking the speaker to stay longer without checking",
          "Moving the whole session to a later date",
        ],
        "A separate conversation afterwards",
        "The writer offers an option rather than assuming agreement.",
      ),
      t(
        "Complete the polite request: ___ leave ten minutes for questions? (Would / possible)",
        "Would it be possible to",
        "The fixed request pattern is Would it be possible to + base verb.",
      ),
    ],
    unit: {
      objectives: [
        l(
          "Viết email công việc có mục đích và yêu cầu rõ.",
          "Write a work email with a clear purpose and request.",
          "写目的和请求明确的工作邮件。",
        ),
        l(
          "Thông báo thay đổi mà vẫn xác nhận điều giữ nguyên.",
          "Explain a change while confirming what stays the same.",
          "说明变化，同时确认哪些内容不变。",
        ),
      ],
      teachingPoints: [
        {
          title: l(
            "Yêu cầu lịch sự, cụ thể",
            "Polite, specific requests",
            "礼貌而具体的请求",
          ),
          explanation: l(
            "Dùng could + chủ ngữ + động từ hoặc would it be possible to. Nói rõ thông tin cần và hạn cần nhận.",
            "Use could + subject + verb or would it be possible to. Specify what is needed and by when.",
            "使用could加主语和动词，或would it be possible to，并说明所需信息与期限。",
          ),
          examples: [
            ex(
              "Could you send the slides by Thursday?",
              "Bà có thể gửi slide trước thứ Năm không?",
              "您能在周四前发送幻灯片吗？",
            ),
            ex(
              "Would it be possible to add ten minutes for questions?",
              "Có thể thêm mười phút hỏi đáp không?",
              "是否可以增加十分钟提问时间？",
            ),
          ],
        },
        {
          title: l(
            "Tổ chức email theo người nhận",
            "Organising around the reader",
            "按读者需要组织邮件",
          ),
          explanation: l(
            "Mỗi đoạn có một việc: xác nhận, thay đổi, yêu cầu. Nhắc tệp đính kèm và chỉ rõ hành động phản hồi.",
            "Give each paragraph one job: confirmation, change or request. Mention attachments and make the reply action explicit.",
            "每段承担一项任务：确认、变化或请求。说明附件，并明确对方应如何回复。",
          ),
          examples: [
            ex(
              "I am writing to confirm the arrangements.",
              "Tôi viết để xác nhận việc sắp xếp.",
              "我写信确认安排。",
            ),
            ex(
              "Please reply to confirm the materials you need.",
              "Vui lòng phản hồi để xác nhận vật liệu bà cần.",
              "请回复确认您需要的材料。",
            ),
          ],
        },
      ],
      pronunciation: [
        {
          text: "Could you please send the file by Thursday afternoon?",
          guide: l(
            "Nối could you nhẹ, nhấn FILE và THURSDAY AFTERNOON; ngữ điệu lịch sự không làm mất hạn chót.",
            "Link could you lightly; stress FILE and THURSDAY AFTERNOON. A polite tone should still make the deadline clear.",
            "could you轻连读，重读FILE和THURSDAY AFTERNOON；礼貌语气仍要明确截止时间。",
          ),
        },
      ],
      tasks: [
        task(
          "writing",
          l(
            "Viết email 90–170 từ cho người dẫn workshop: xác nhận giờ/nơi, thông báo một thay đổi, yêu cầu vật liệu với hạn chót và mời phản hồi.",
            "Write a 90–170-word email to a workshop leader: confirm time and place, explain a change, request materials by a deadline and invite a reply.",
            "写90–170词邮件给活动负责人，确认时间地点、说明一项变化、按期限请求材料并请对方回复。",
          ),
          "Subject: Saturday photography workshop — final details\n\nDear Mr Lewis,\n\nThank you for agreeing to lead our photography workshop. We are meeting in the community room at ten on Saturday, as planned. I am writing to confirm the equipment and explain a small change. The main door is being painted, so participants will use the entrance beside the garden. A volunteer will wait there to welcome you. Could you please send the list of materials you need by Thursday evening? We can provide a projector and printed handouts, but we need time to prepare them. Would it be possible to include five minutes for questions at the end? Please let me know if this affects your plan.\n\nBest wishes,\nLina",
          [
            l(
              "Mục đích và hành động người nhận cần làm rõ.",
              "The purpose and requested reader action are clear.",
              "目的和希望收件人采取的行动清楚。",
            ),
            l(
              "Giờ, nơi, thay đổi và hạn chót đầy đủ.",
              "Time, place, change and deadline are complete.",
              "时间、地点、变化和截止日期完整。",
            ),
            l(
              "Giọng văn lịch sự, đoạn và lời chào phù hợp.",
              "Polite tone, paragraphing and greetings suit the audience.",
              "礼貌语气、分段和称呼适合读者。",
            ),
          ],
        ),
        task(
          "speaking",
          l(
            "Nói 70–130 từ để xác nhận cuộc hẹn công việc qua điện thoại, nhắc một thay đổi và hỏi một điều chưa rõ.",
            "In 70–130 words, confirm a work appointment by phone, explain one change and ask about an unclear detail.",
            "用70–130词在电话里确认工作约定，说明一项变化，并询问一个不清楚的细节。",
          ),
          "Hello, this is Sam from the library. I'm calling to confirm your session on Friday at two. The meeting room is still available, but the front entrance will be closed for a repair. Please use the side door next to the bicycle stand; a volunteer will be waiting there. Could you let me know whether you need speakers as well as the projector? We can check the equipment on Thursday if you send your slides in advance. Thank you, and please tell me if any of these arrangements cause a problem.",
          [
            l(
              "Người nghe biết ai gọi và gọi vì việc gì.",
              "The caller and purpose are identified early.",
              "先说明来电者和目的。",
            ),
            l(
              "Chi tiết thay đổi được phân biệt với lịch giữ nguyên.",
              "The change is distinguished from the unchanged schedule.",
              "区分变化与不变的安排。",
            ),
            l(
              "Lời hỏi lịch sự và thông tin cuối rõ.",
              "The request is polite and key final details are audible.",
              "请求礼貌，最后的关键信息清楚可听。",
            ),
          ],
        ),
      ],
      review: [
        l(
          "Người nhận có biết cần phản hồi gì và khi nào?",
          "Does the recipient know what to reply to and by when?",
          "收件人是否知道回复什么及何时回复？",
        ),
        l(
          "Tôi đã nhắc đủ thông tin tệp đính kèm?",
          "Have I explained the purpose of any attachment?",
          "我是否说明了附件用途？",
        ),
      ],
    },
  }),
  lesson(11, {
    title: l(
      "Giải quyết sự cố ở nơi xa",
      "Solving a problem away from home",
      "在外地解决问题",
    ),
    skill: "reading",
    minutes: 30,
    text: `When Hannah reached the guesthouse, the receptionist could not find her reservation. She showed him the confirmation email on her phone. The email named the correct guesthouse, but the booking date was the following week. Hannah had selected the wrong date while planning her journey. It was now late, and she felt embarrassed as well as tired.

"I think I've made a mistake," she said. "Is there any room available for tonight?" The receptionist explained that every room was occupied because a cycling event was taking place nearby. He offered to contact another guesthouse, but Hannah first wanted to understand what would happen to her original booking.

The receptionist checked the reservation details and said that she could request a date change by email. He could not promise that the request would be accepted, because the booking had been made through a separate service. Hannah repeated the information to make sure she understood, then wrote down the contact address. She decided not to argue about a decision the receptionist could not make.

After two calls, he found a room fifteen minutes away. It cost slightly more, and it did not include breakfast. Hannah asked about the total price and whether she could walk there with her luggage. The receptionist marked a safe, well-lit route on a local map and arranged for the other guesthouse to expect her. The mistake had changed her evening, but clear questions helped her find a practical solution. Before leaving, she checked the next day's train date twice.`,
    translation: [
      "Khi Hannah tới nhà nghỉ, lễ tân không tìm thấy đặt phòng của cô. Cô đưa email xác nhận trên điện thoại. Email ghi đúng nhà nghỉ nhưng ngày đặt là tuần sau. Cô đã chọn nhầm ngày khi lên lịch chuyến đi. Giờ đã muộn, cô vừa ngượng vừa mệt. Cô nói mình có lẽ nhầm và hỏi tối nay còn phòng không. Lễ tân giải thích phòng đã kín do có sự kiện đạp xe gần đó. Anh đề nghị liên hệ nhà nghỉ khác, nhưng Hannah muốn hiểu trước điều sẽ xảy ra với đặt phòng ban đầu. Anh kiểm tra chi tiết và nói cô có thể gửi email xin đổi ngày. Anh không hứa yêu cầu được nhận vì đặt qua dịch vụ khác. Hannah nhắc lại để chắc hiểu và ghi địa chỉ liên hệ. Cô quyết định không tranh cãi về quyết định lễ tân không có quyền làm. Sau hai cuộc gọi, anh tìm được phòng cách mười lăm phút. Giá hơi cao hơn và không gồm bữa sáng. Hannah hỏi tổng giá và liệu có thể đi bộ với hành lý không. Anh đánh dấu lối sáng đèn trên bản đồ và báo nhà nghỉ kia đón cô. Sai sót làm tối đó thay đổi, nhưng câu hỏi rõ giúp tìm cách xử lý thực tế. Trước khi đi, cô kiểm tra ngày tàu hôm sau hai lần.",
      "汉娜到达民宿时，接待员找不到她的预订。她出示手机上的确认邮件。邮件写的是正确民宿，但日期是下周。她计划旅程时选错了日期。现在已经很晚，她既疲倦又尴尬。她说：‘我想我弄错了。今晚还有房间吗？’接待员解释，因为附近有自行车活动，所有房间都住满了。他提出联系另一家民宿，但汉娜先想弄清原来的预订会怎样。接待员查看信息，说她可以通过邮件申请改日期，但不能保证获准，因为预订通过另一个服务办理。汉娜复述信息确认理解，再记下联系地址。她决定不为接待员无权作的决定争吵。打了两通电话后，他在十五分钟路程外找到一间房。价格稍高，而且不含早餐。汉娜询问总价，以及能否带着行李步行过去。接待员在地图上标出一条照明良好的路线，并通知另一家民宿准备接待她。错误改变了她的晚上，但清楚提问帮助她找到实际办法。离开前，她把第二天的火车日期检查了两遍。",
    ],
    explanation: l(
      "Khi có trục trặc, mô tả bằng chứng và nhu cầu trước; dùng câu hỏi làm rõ, nhắc lại thông tin và chọn phương án trong khả năng. Could/would giúp đề nghị lịch sự mà không đảm bảo kết quả.",
      "When a problem arises, state the evidence and need first; ask clarifying questions, repeat information and choose an available option. Could/would make polite requests without guaranteeing a result.",
      "遇到问题时先说明证据和需要，再提问澄清、复述信息、选择可行办法。could/would使请求更礼貌，但不保证结果。",
    ),
    vocabulary: [
      v(
        "guesthouse",
        "nhà nghỉ",
        "a small place offering rooms to travellers",
        "民宿",
      ),
      v(
        "receptionist",
        "lễ tân",
        "a person welcoming visitors and checking bookings",
        "接待员",
      ),
      v(
        "reservation",
        "đặt phòng",
        "an arrangement to keep a room or seat",
        "预订",
      ),
      v(
        "confirmation",
        "xác nhận",
        "information showing an arrangement is recorded",
        "确认信息",
      ),
      v(
        "embarrassed",
        "ngượng",
        "uncomfortable about a mistake or attention",
        "尴尬的",
      ),
      v("occupied", "đã có người ở", "already being used", "已住满的"),
      v("request", "yêu cầu", "ask for something formally or politely", "请求"),
      v("accepted", "được chấp nhận", "agreed to", "获接受的"),
      v("luggage", "hành lý", "bags carried when travelling", "行李"),
      v("well-lit", "sáng đèn", "having enough light", "照明良好的"),
      v("total price", "tổng giá", "the full amount to be paid", "总价"),
      v(
        "solution",
        "cách giải quyết",
        "an answer to a practical problem",
        "解决办法",
      ),
    ],
    questions: [
      c(
        "Why was Hannah's reservation not valid for that evening?",
        [
          "She had chosen the following week's date.",
          "She had booked a different guesthouse.",
          "The receptionist had cancelled it personally.",
        ],
        "She had chosen the following week's date.",
        "The guesthouse was correct, but the date was wrong.",
      ),
      c(
        "Why could the receptionist not guarantee a date change?",
        [
          "A separate service handled the booking.",
          "Hannah refused to show her email.",
          "The new guesthouse had no breakfast.",
        ],
        "A separate service handled the booking.",
        "He did not control the service that made the original reservation.",
      ),
      c(
        "What did Hannah do to check her understanding?",
        [
          "Repeated the information",
          "Assumed that the receptionist had already changed the booking",
          "Repeated her request without checking the instructions",
        ],
        "Repeated the information",
        "She restated the details before writing the contact address.",
      ),
      c(
        "What was different about the alternative room?",
        [
          "It cost more and excluded breakfast.",
          "It cost the same and included breakfast.",
          "It cost less but required a longer journey by bus.",
        ],
        "It cost more and excluded breakfast.",
        "The alternative met the immediate need but involved a price and service difference.",
      ),
      c(
        "Which question asks politely for clarification?",
        [
          "Could you explain what I should do next?",
          "Please change my date before you explain the process.",
          "The booking should be valid because the guesthouse name is correct.",
        ],
        "Could you explain what I should do next?",
        "It asks for the next action in a clear, respectful way.",
      ),
      c(
        "What does the final train check show?",
        [
          "Hannah is trying to prevent a similar mistake.",
          "She expects the receptionist to check the rest of her journey.",
          "She wants to change every reservation before leaving.",
        ],
        "Hannah is trying to prevent a similar mistake.",
        "Her repeated date check follows the lesson from the booking error.",
      ),
      t(
        "Complete a checking question: So, ___ to that address to request a change? (should / I / write)",
        "should I write",
        "A direct question uses should before the subject I.",
      ),
    ],
    unit: {
      objectives: [
        l(
          "Giải thích sự cố du lịch và tìm phương án khác.",
          "Explain a travel problem and seek an alternative.",
          "说明旅行问题并寻找替代办法。",
        ),
        l(
          "Xác nhận giá, giới hạn và bước tiếp theo.",
          "Confirm costs, limitations and the next step.",
          "确认费用、限制及下一步。",
        ),
      ],
      teachingPoints: [
        {
          title: l(
            "Nêu vấn đề và yêu cầu",
            "Stating the problem and request",
            "说明问题和请求",
          ),
          explanation: l(
            "Dùng I think để nhận khả năng sai, rồi đưa bằng chứng cụ thể. Hỏi một việc cần giải quyết tại một thời điểm.",
            "Use I think to acknowledge a possible mistake, then give concrete evidence. Ask about one practical need at a time.",
            "用I think承认可能出错，再给出具体证据；一次询问一个实际需要。",
          ),
          examples: [
            ex(
              "I think I selected the wrong date. Is there a room tonight?",
              "Tôi nghĩ mình chọn sai ngày. Tối nay còn phòng không?",
              "我想我选错了日期。今晚有房间吗？",
            ),
            ex(
              "Could you check the confirmation email with me?",
              "Anh có thể cùng tôi kiểm tra email xác nhận không?",
              "您能和我一起检查确认邮件吗？",
            ),
          ],
        },
        {
          title: l(
            "Kiểm tra lại và chọn phương án",
            "Checking back and choosing an option",
            "复核与选择方案",
          ),
          explanation: l(
            "So + câu hỏi nhắc lại giúp kiểm tra hiểu. Trước khi đồng ý phương án, hỏi đầy đủ giá và điều đã bao gồm.",
            "So + a checking question confirms understanding. Before accepting an alternative, ask about the full price and what it includes.",
            "用So引出确认问题可检查理解；接受替代方案前，询问总价及包含内容。",
          ),
          examples: [
            ex(
              "So, should I contact the booking service directly?",
              "Vậy tôi nên liên hệ thẳng dịch vụ đặt phòng à?",
              "那么，我应该直接联系预订服务吗？",
            ),
            ex(
              "Does the total price include breakfast?",
              "Tổng giá có gồm bữa sáng không?",
              "总价包括早餐吗？",
            ),
          ],
        },
      ],
      pronunciation: [
        {
          text: "Does the total price include breakfast?",
          guide: l(
            "Nhấn TOTAL PRICE và BREAKFAST; lên giọng nhẹ cuối câu hỏi có–không, giữ include rõ.",
            "Stress TOTAL PRICE and BREAKFAST; use a light rise for the yes/no question and keep include clear.",
            "重读TOTAL PRICE和BREAKFAST，是非问题句尾轻微上扬，include读清楚。",
          ),
        },
      ],
      tasks: [
        task(
          "writing",
          l(
            "Viết email 90–170 từ cho nhà nghỉ hoặc dịch vụ đặt chỗ: nêu sai sót, thông tin xác nhận, giải pháp đã chọn và yêu cầu cụ thể; không tự nhận quyền hoàn tiền.",
            "Write a 90–170-word email to a guesthouse or booking service: state the error, confirmation details, the solution taken and a specific request; do not assume a refund entitlement.",
            "写90–170词邮件给民宿或预订服务，说明错误、确认信息、已采取办法和具体请求，不自行假定退款权利。",
          ),
          "Dear booking team, I am writing about reservation GH214 for the Willow Guesthouse. I arrived yesterday and discovered that I had selected next week's date by mistake. The receptionist checked my confirmation email but could not change a booking made through your service. As the guesthouse was full, I stayed at another property for the night. Could you please tell me whether a date change or cancellation is possible under the conditions of my reservation? I have attached the confirmation message so you can identify the booking. I understand that you need to check those conditions before giving an answer. Please explain any charge and the next step before making a change. Thank you for your help.",
          [
            l(
              "Lỗi, bằng chứng và mã đặt chỗ rõ ràng.",
              "The error, evidence and booking details are clear.",
              "错误、证据和预订信息清楚。",
            ),
            l(
              "Yêu cầu nằm trong điều cần kiểm tra, không hứa quyền lợi.",
              "The request asks for a check rather than assuming an entitlement.",
              "请求要求核查，而不假定享有某种权利。",
            ),
            l(
              "Giọng văn lịch sự và bước tiếp theo cụ thể.",
              "The tone is respectful and the next action is specific.",
              "语气尊重，下一步行动具体。",
            ),
          ],
        ),
        task(
          "speaking",
          l(
            "Nói 70–130 từ với nhân viên khi một dịch vụ không đúng đặt chỗ: đưa thông tin, hỏi hai câu làm rõ và chọn giải pháp.",
            "In 70–130 words, speak to staff when a service does not match your booking: give details, ask two clarifying questions and seek a solution.",
            "用70–130词与工作人员处理预订不符，提供细节、提出两个澄清问题并寻求解决。",
          ),
          "Hello, I have a confirmation for a twin room, but the room I was shown has only one bed. Could you check the booking with me, please? My friend is arriving later, so we need separate beds. Is another twin room available tonight? If not, could you explain the other options and their total cost? I am happy to wait while you check. Before we agree to a change, I would like to know whether breakfast is still included and whether we will need to move again tomorrow.",
          [
            l(
              "Vấn đề và nhu cầu thực tế rõ.",
              "The problem and practical need are clear.",
              "问题和实际需要明确。",
            ),
            l(
              "Hai câu hỏi kiểm tra thông tin quan trọng.",
              "Two questions clarify important details.",
              "两个问题澄清重要细节。",
            ),
            l(
              "Ngữ điệu hợp tác, không áp đặt kết quả.",
              "Cooperative intonation avoids demanding an unverified outcome.",
              "语调合作，不强求未经确认的结果。",
            ),
          ],
        ),
      ],
      review: [
        l(
          "Tôi có phân biệt điều nhân viên biết với điều họ quyết định được?",
          "Did I distinguish what staff know from what they can decide?",
          "我是否区分工作人员知道的事和有权决定的事？",
        ),
        l(
          "Tôi đã kiểm tra tổng giá và điều bao gồm trước khi đồng ý?",
          "Did I check the total price and inclusions before agreeing?",
          "同意前是否确认了总价和包含内容？",
        ),
      ],
    },
  }),
  lesson(12, {
    title: l(
      "Dự án nhỏ, kết quả thật",
      "A small project with a real outcome",
      "小项目，实际成果",
    ),
    skill: "reading",
    minutes: 40,
    text: `For their final community project, five classmates decided to create a welcome afternoon for people who had recently moved to the area. They wanted newcomers to meet neighbours and learn about useful local places. Rather than organising a large festival, they chose a two-hour event in the community hall.

Their first meeting did not go smoothly. Everyone had ideas, but nobody had assigned tasks. After half an hour, they still had not agreed on a date. Suki suggested a shared plan with one person responsible for each job. By the next meeting, Amir had booked the hall, Jo had contacted three local groups, and Suki had written a short invitation.

They prepared a map showing places where residents could borrow tools, join activities or ask for help. The map included opening times and contact details that the team checked directly. They also planned a quiet table for people who preferred one-to-one conversation. If the room became crowded, two volunteers would guide visitors to a second seating area.

On the day, twenty-eight people attended. A printer problem meant the maps arrived late, so Amir explained the main information while Jo collected the copies. Afterwards, the team asked visitors what had been useful and what was missing. Several wanted clearer information about evening activities. The classmates added that detail before sharing the map online. Their project was not perfect, but they had completed something useful, responded to a problem and changed their work after feedback. Next time, they would test the printer earlier and leave more time for questions.`,
    translation: [
      "Trong dự án cộng đồng cuối khóa, năm bạn cùng lớp quyết định làm buổi chào đón người mới chuyển đến. Họ muốn người mới gặp hàng xóm và biết nơi hữu ích trong khu. Thay vì lễ hội lớn, họ chọn hoạt động hai tiếng ở hội trường cộng đồng. Cuộc họp đầu không thuận lợi: ai cũng có ý tưởng nhưng chưa phân công. Sau nửa tiếng họ chưa chốt ngày. Suki đề nghị kế hoạch chung, một người phụ trách mỗi việc. Đến cuộc họp sau, Amir đã đặt hội trường, Jo liên hệ ba nhóm địa phương và Suki viết lời mời ngắn. Họ làm bản đồ chỉ nơi cư dân mượn dụng cụ, tham gia hoạt động hoặc nhờ giúp. Bản đồ có giờ mở và liên hệ được nhóm kiểm tra trực tiếp. Họ bố trí bàn yên tĩnh cho người thích nói chuyện riêng. Nếu phòng đông, hai tình nguyện viên dẫn khách sang khu ghế khác. Hôm đó có hai mươi tám người tới. Lỗi máy in khiến bản đồ đến muộn, nên Amir giải thích thông tin chính trong khi Jo lấy bản sao. Sau đó nhóm hỏi khách điều gì hữu ích và còn thiếu. Một số muốn thông tin rõ hơn về hoạt động buổi tối. Các bạn thêm nội dung trước khi đăng bản đồ. Dự án không hoàn hảo nhưng họ hoàn thành việc hữu ích, xử lý sự cố và sửa sản phẩm theo phản hồi. Lần sau họ sẽ thử máy in sớm hơn và dành thêm thời gian hỏi đáp.",
      "在期末社区项目中，五位同学决定为刚搬到附近的人举办一个欢迎下午。他们希望新居民认识邻居，了解有用的本地地点。他们没有办大型节庆，而是在社区大厅安排两小时活动。第一次会议不顺利：大家都有想法，却没有分配任务。半小时后仍未确定日期。苏琪建议制作共享计划，每项工作指定一位负责人。到下次会议，阿米尔已订好大厅，乔联系了三个本地团体，苏琪写好简短邀请。他们准备地图，标出居民借工具、参加活动或求助的地点。地图包括团队直接核实过的开放时间和联系方式，也为喜欢一对一交流的人安排了安静桌位。如果房间拥挤，两位志愿者会把访客带到另一个座位区。当天来了二十八人。打印机出了问题，地图送得较晚，于是阿米尔先讲主要信息，乔去取纸本。之后，团队询问哪些内容有用、缺少什么。几位访客希望更清楚地了解晚上活动。同学们在网上分享地图前补充了这项信息。项目并不完美，但他们完成了有用工作，应对了问题，也根据反馈改进了成果。下次，他们会更早测试打印机，并留更多时间提问。",
    ],
    explanation: l(
      "Tổng hợp kể chuyện, kinh nghiệm, kế hoạch, điều kiện và mô tả nơi chốn để giải thích dự án. Phân biệt kết quả đã đạt với mục tiêu chưa làm; phản hồi phải dẫn đến thay đổi cụ thể.",
      "Combine narrative, experience, plans, conditions and descriptions to explain a project. Separate achieved results from unfinished aims; feedback should lead to a concrete change.",
      "结合叙事、经历、计划、条件和地点描述说明项目。区分已达到的结果与尚未完成的目标，让反馈导向具体改进。",
    ),
    vocabulary: [
      v(
        "newcomers",
        "người mới đến",
        "people new to a place or group",
        "新来者",
      ),
      v(
        "assigned",
        "đã phân công",
        "given a task or responsibility",
        "已分配的",
      ),
      v("responsible", "chịu trách nhiệm", "in charge of a task", "负责的"),
      v("contacted", "đã liên hệ", "communicated with", "联系了"),
      v("one-to-one", "một đối một", "between two people directly", "一对一的"),
      v(
        "seating area",
        "khu ghế ngồi",
        "a place with seats for people",
        "座位区",
      ),
      v("attended", "đã tham gia", "was present at an event", "参加了"),
      v("copies", "bản sao", "printed versions of a document", "纸本或副本"),
      v("feedback", "phản hồi", "comments used to improve work", "反馈"),
      v("missing", "còn thiếu", "not present when needed", "缺少的"),
      v("completed", "đã hoàn thành", "finished successfully", "已完成的"),
      v(
        "responded",
        "đã ứng phó",
        "acted after something happened",
        "作出应对",
      ),
    ],
    questions: [
      c(
        "Why did the team choose a small event?",
        [
          "They wanted a manageable welcome afternoon.",
          "They wanted to introduce every local service in one event.",
          "They wanted to avoid assigning preparation tasks.",
        ],
        "They wanted a manageable welcome afternoon.",
        "Their chosen two-hour event served a clear, limited purpose.",
      ),
      c(
        "What improved after the first meeting?",
        [
          "Each task had a responsible person.",
          "Everyone agreed to take responsibility for every task.",
          "They kept the date open until visitors arrived.",
        ],
        "Each task had a responsible person.",
        "Suki's shared plan made responsibilities explicit.",
      ),
      c(
        "How were the map details made more reliable?",
        [
          "The team checked them directly.",
          "They asked visitors to check the details after receiving the map.",
          "They used information without asking whether it was current.",
        ],
        "The team checked them directly.",
        "Opening times and contact details were verified with the sources.",
      ),
      c(
        "How did the team handle the printer problem?",
        [
          "Amir explained information while Jo collected maps.",
          "They waited for the maps before giving visitors any information.",
          "They asked visitors to find every detail online during the event.",
        ],
        "Amir explained information while Jo collected maps.",
        "They used an immediate spoken alternative while retrieving the copies.",
      ),
      c(
        "Which change came from visitor feedback?",
        [
          "Adding clearer evening-activity information",
          "Replacing the map with only a list of daytime services",
          "Booking an extra seating area after the event",
        ],
        "Adding clearer evening-activity information",
        "Visitors' comments led to a specific revision before publication.",
      ),
      c(
        "Which reflection is best supported?",
        [
          "A useful project can still need improvement.",
          "Completing the event matters more than responding to feedback.",
          "The online map needs no revision once the event has finished.",
        ],
        "A useful project can still need improvement.",
        "The project achieved its aim while exposing practical improvements.",
      ),
      t(
        "Complete the future plan: Next time, we ___ the printer earlier. (test; will)",
        "will test",
        "Will + base verb expresses their proposed future action.",
      ),
    ],
    unit: {
      objectives: [
        l(
          "Trình bày dự án với mục tiêu, vai trò, kết quả và bước tiếp.",
          "Present a project with aims, roles, results and next steps.",
          "介绍项目目标、分工、结果和后续步骤。",
        ),
        l(
          "Đưa bằng chứng đơn giản và giải thích thay đổi sau phản hồi.",
          "Use simple evidence and explain a revision after feedback.",
          "用简单证据解释根据反馈作出的修改。",
        ),
      ],
      teachingPoints: [
        {
          title: l(
            "Chọn thì theo chức năng",
            "Choosing time forms by purpose",
            "按目的选择时态",
          ),
          explanation: l(
            "Quá khứ đơn kể sự kiện, hiện tại hoàn thành nêu kết quả còn liên quan, và tương lai cho bước tiếp. Không ép mọi câu vào một thì.",
            "Past simple reports events, present perfect highlights relevant results, and future forms describe next steps. Do not force every sentence into one tense.",
            "过去时报告事件，现在完成时突出相关结果，将来形式说明后续步骤；不要把所有句子硬套一种时态。",
          ),
          examples: [
            ex(
              "We held the event on Saturday.",
              "Chúng tôi tổ chức hoạt động vào thứ Bảy.",
              "我们周六举办了活动。",
            ),
            ex(
              "We have added the missing information, and we will test the printer next time.",
              "Chúng tôi đã thêm thông tin thiếu và lần sau sẽ thử máy in.",
              "我们已补充缺失信息，下次会测试打印机。",
            ),
          ],
        },
        {
          title: l(
            "Phản hồi dẫn đến thay đổi",
            "Feedback that leads to action",
            "让反馈导向行动",
          ),
          explanation: l(
            "Nêu nhận xét cụ thể, hành động sửa và điều chưa giải quyết. Dùng số liệu chỉ để mô tả việc đã quan sát.",
            "State the specific comment, the revision and anything still unresolved. Use numbers to describe what was actually observed.",
            "说明具体意见、修改以及仍未解决的问题；数字只描述实际观察到的内容。",
          ),
          examples: [
            ex(
              "Several visitors asked for evening times, so we added them.",
              "Vài khách hỏi giờ buổi tối nên chúng tôi thêm vào.",
              "几位访客询问晚间时间，所以我们补充了。",
            ),
            ex(
              "Twenty-eight people attended, but we have not heard from everyone yet.",
              "Hai mươi tám người dự nhưng chúng tôi chưa nhận ý kiến của tất cả.",
              "二十八人参加，但我们还没有收到所有人的意见。",
            ),
          ],
        },
      ],
      pronunciation: [
        {
          text: "We finished the map, but we still need clearer evening times.",
          guide: l(
            "Nhấn FINISHED đối lập STILL NEED; dừng sau map để người nghe tách kết quả và việc tiếp.",
            "Contrast FINISHED with STILL NEED; pause after map to separate the result from the remaining work.",
            "对比重读FINISHED和STILL NEED，map后停顿，区分结果与剩余工作。",
          ),
        },
      ],
      tasks: [
        task(
          "writing",
          l(
            "Viết báo cáo 90–170 từ về dự án nhỏ bạn có thể làm: mục tiêu, hai vai trò, kết quả hoặc tiến độ, sự cố và một sửa đổi từ phản hồi. Đánh dấu kết quả giả định nếu chưa làm.",
            "Write a 90–170-word report on a small project: include the aim, two roles, results or progress, a problem and a feedback-based revision. Label imagined results if the project has not happened.",
            "写90–170词小项目报告，包含目标、两个分工、结果或进展、一个问题和基于反馈的修改；尚未实施时标明假设结果。",
          ),
          "Our class organised a short welcome walk for new students last Saturday. The aim was to show them useful places near the college. I checked the route, while Mei contacted the library and prepared a map. Sixteen students attended. At first, the group moved too quickly for two participants, so we added a stop and divided into smaller groups. Afterwards, several students said the library visit was useful but the map needed clearer opening times. We have now added those details and shared the revised version. We have not checked how many people have used it yet. Next time, we will leave more time for questions and ask about walking needs before the event.",
          [
            l(
              "Mục tiêu, vai trò và kết quả được phân biệt rõ.",
              "Aims, roles and results are distinguished clearly.",
              "清楚区分目标、分工和结果。",
            ),
            l(
              "Có sự cố, phản hồi và sửa đổi tương ứng.",
              "A problem, feedback and a matching revision are included.",
              "包含问题、反馈和相应修改。",
            ),
            l(
              "Dạng thời gian đúng; kết quả giả định không giả là thật.",
              "Time forms are appropriate and imagined outcomes are labelled.",
              "时态恰当，假设结果有标识。",
            ),
          ],
        ),
        task(
          "speaking",
          l(
            "Nói 70–130 từ giới thiệu dự án với bạn và mời góp ý: giải thích mục tiêu, kế hoạch, điều kiện dự phòng và câu hỏi cụ thể.",
            "Present a project idea in 70–130 words and invite feedback: explain the aim, plan, backup condition and a specific question.",
            "用70–130词介绍项目构想并请人反馈，说明目标、计划、备用条件及一个具体问题。",
          ),
          "We are planning a welcome afternoon for new neighbours. The aim is to help them meet people and find useful local services. Amir is booking the hall, and I am checking the information for a simple map. If more than thirty people come, we will use a second seating area. We also want a quiet table for visitors who prefer a small conversation. I have never organised this kind of event, so I would like your advice. Do you think a two-hour session will give people enough time to ask questions?",
          [
            l(
              "Trình bày rõ mục tiêu và hai việc đã phân công.",
              "The aim and two assigned actions are clear.",
              "目标和两项已分配行动明确。",
            ),
            l(
              "Phương án dự phòng liên quan đến nguy cơ cụ thể.",
              "The backup responds to a concrete possibility.",
              "备用办法回应具体可能情况。",
            ),
            l(
              "Mời góp ý bằng câu hỏi mà người nghe trả lời được.",
              "The feedback question is specific enough to answer.",
              "反馈问题具体，便于听者回答。",
            ),
          ],
        ),
      ],
      review: [
        l(
          "Tôi có thể giải thích điều đã đạt và điều cần làm tiếp?",
          "Can I explain what was achieved and what remains?",
          "我能否说明已完成的成果和剩余工作？",
        ),
        l(
          "Phản hồi nào đã làm dự án thay đổi thực sự?",
          "Which feedback produced an actual change?",
          "哪条反馈带来了实际变化？",
        ),
      ],
    },
  }),
];
