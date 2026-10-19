import { choice as c, typing as t } from "../en-a1.js";
import {
  buildChineseCandidate,
  chinesePoint as p,
  type ChineseCandidate,
} from "./chinese-candidate.js";

const drafts: ChineseCandidate[] = [
  {
    title: [
      "Trời mưa, chọn hoạt động trong nhà",
      "Rain and an indoor plan",
      "下雨天选室内活动",
    ],
    text: "今天上午，安想和小林去公园。小林看着窗外说：下雨了，我们可以去图书馆吗？安说：可以，我也想看书。两人先给老师发消息，再带上书包出门。到了图书馆，安发现老师也在那里。老师说：先看书，雨停以后再去公园吧。",
    vi: "Sáng nay, An muốn cùng Lâm đi công viên. Lâm nhìn ngoài cửa sổ, nói trời mưa rồi, mình đi thư viện được không. An đồng ý, cũng muốn đọc sách. Hai bạn nhắn cô trước, mang cặp rồi ra ngoài. Đến thư viện, An thấy cô cũng ở đó. Cô bảo đọc sách trước, sau khi mưa tạnh hãy đi công viên.",
    en: "This morning, An wants to go to the park with Lin. Looking outside, Lin says it is raining and asks whether they can go to the library. An agrees and also wants to read. They message the teacher first, take their schoolbags and go out. At the library, An finds the teacher there too. The teacher suggests reading first and going to the park after the rain stops.",
    objectives: [
      [
        "Nói thời tiết đơn giản và chọn hoạt động phù hợp tình huống.",
        "Describe simple weather and choose an activity for the situation.",
        "说简单天气，并按情境选择活动。",
      ],
      [
        "Dùng 想 nêu mong muốn và 可以 hỏi phương án.",
        "Use 想 for a wish and 可以 to ask about an option.",
        "用想说愿望，用可以询问选择。",
      ],
    ],
    points: [
      p(
        ["Muốn và có thể", "Want and can", "想与可以"],
        [
          "想 nêu điều muốn làm; 可以 trong câu hỏi xin xác nhận phương án. Đi thư viện ở đây là đề nghị khi trời mưa, không là lịch đã có trước.",
          "想 states a wish; 可以 in the question asks whether an option works. The library is a proposal in response to rain, not a previously fixed plan.",
          "想表示愿望，可以问选择是否可行。图书馆是因下雨提出的方案，不是原先已定安排。",
        ],
        [
          [
            "我想去公园。",
            "wǒ xiǎng qù gōng yuán",
            "tôi muốn đi công viên",
            "I want to go to the park",
          ],
          [
            "我们可以去图书馆吗？",
            "wǒ men kě yǐ qù tú shū guǎn ma",
            "mình đi thư viện được không?",
            "Can we go to the library?",
          ],
        ],
      ),
      p(
        ["Trước và sau khi", "First and after", "先与以后"],
        [
          "先看书 nêu việc trước; 雨停以后 đặt điều kiện thời gian cho đi công viên. Không hiểu 再去 là phải ra ngay dù vẫn mưa.",
          "先看书 gives the first activity; 雨停以后 sets when the park visit can follow. 再去 does not mean leave immediately while it is still raining.",
          "先看书说先做的事，雨停以后限定再去公园的时间，不是还下雨就马上去。",
        ],
        [
          ["先看书。", "xiān kàn shū", "đọc sách trước", "Read first"],
          [
            "雨停以后再去。",
            "yǔ tíng yǐ hòu zài qù",
            "sau khi mưa tạnh rồi đi",
            "Go after the rain stops",
          ],
        ],
      ),
    ],
    vocabulary: [
      ["今天", "jīn tiān", "hôm nay", "today", "现在这一天"],
      ["上午", "shàng wǔ", "buổi sáng", "morning", "中午以前"],
      ["天气", "tiān qì", "thời tiết", "weather", "晴雨冷暖等情况"],
      ["下雨", "xià yǔ", "mưa", "rain", "天上落雨"],
      ["公园", "gōng yuán", "công viên", "park", "供人游玩的地方"],
      ["图书馆", "tú shū guǎn", "thư viện", "library", "借书看书的地方"],
      ["想", "xiǎng", "muốn", "want to", "表示愿望"],
      ["可以", "kě yǐ", "có thể, được", "can; may", "表示可行"],
      ["看书", "kàn shū", "đọc sách", "read", "阅读书本"],
      ["书包", "shū bāo", "cặp sách", "schoolbag", "装书的包"],
      ["停", "tíng", "dừng, tạnh", "stop", "不再继续"],
      ["以后", "yǐ hòu", "sau khi, về sau", "after; later", "在某时之后"],
    ],
    questions: [
      c(
        "安原来想去哪里？",
        ["公园", "图书馆", "商店", "学校"],
        0,
        "开头说安想去公园。",
      ),
      c(
        "小林为什么提出去图书馆？",
        ["下雨了", "公园在开会", "没有书包", "老师不能看书"],
        0,
        "小林先看到下雨，再提议去图书馆。",
      ),
      {
        ...c(
          "听课文，两人出门前先做什么？",
          ["给老师发消息", "买水果", "去公园", "在门口等车"],
          0,
          "他们先发消息，再带书包出门。",
        ),
        skill: "listening",
      },
      c(
        "安在图书馆看见谁？",
        ["老师", "妈妈", "司机", "店员"],
        0,
        "老师也在图书馆。",
      ),
      c(
        "老师建议什么时候再去公园？",
        ["雨停以后", "还下雨时马上去", "昨天晚上", "看书以前"],
        0,
        "先看书，雨停以后再去。",
      ),
      c(
        "哪句话是在问一个选择？",
        ["我们可以去图书馆吗？", "我也想看书。", "老师在那里。", "下雨了。"],
        0,
        "可以……吗用来询问方案是否可行。",
      ),
      t(
        "补全老师的建议：先看___，雨停以后再去公园。只写汉字。",
        "书",
        "看书是他们先做的活动。",
      ),
    ],
    sound: [
      "我想看书。可以去图书馆吗？",
      "wǒ xiǎng kàn shū kě yǐ qù tú shū guǎn ma",
      [
        "Pinyin giữ thanh gốc. 我想 và 可以 có cặp thanh ba; khi nói liền, âm đầu đổi sang thanh hai. 吗 đọc nhẹ.",
        "Pinyin retains citation tones. 我想 and 可以 are third-tone pairs whose first tone changes in connected speech; 吗 is neutral.",
        "注音保留本调；我想、可以是两个三声，连读前一个变二声，吗读轻声。",
      ],
    ],
    write: ["sentence", ["我想去图书馆。", "雨停以后再去公园。"]],
    speak: [
      [
        "Nói dự định, giải thích trời mưa rồi chọn thư viện.",
        "State the plan, explain the rain and choose the library.",
        "说原计划、下雨原因和图书馆的新选择。",
      ],
      "我今天想去公园，可是下雨了。我们先去图书馆看书，雨停以后再去公园。",
    ],
    review: [
      "Nhớ hoạt động ban đầu, hoạt động thay và điều kiện đi tiếp.",
      "Recall the original activity, the alternative and the condition for going later.",
      "回想原活动、新选择和之后再去的条件。",
    ],
  },
  {
    title: [
      "Đọc số và sửa một chữ số nghe nhầm",
      "Giving a number and correcting one digit",
      "说号码并纠正一个数字",
    ],
    primarySkill: "listening",
    text: "老师给安和小林一张电话练习卡。安读：一三八，二五六七，九零一二。小林只听清了开头和最后，中间记成二五八七。安说：不是八，是六，请再听一次。小林把中间四个数重说一遍。安说：对，现在和卡上的一样了。两人交换卡片继续练习。",
    vi: "Cô đưa An và Lâm một thẻ luyện số điện thoại. An đọc một-ba-tám, hai-năm-sáu-bảy, chín-không-một-hai. Lâm nghe rõ đầu và cuối nhưng ghi giữa thành hai-năm-tám-bảy. An sửa không phải tám mà sáu, nhờ nghe lại. Lâm đọc lại bốn số giữa. An xác nhận giờ giống thẻ, rồi hai bạn đổi thẻ luyện tiếp.",
    en: "The teacher gives An and Lin a telephone-number practice card. An reads one-three-eight, two-five-six-seven, nine-zero-one-two. Lin hears the beginning and end clearly but records the middle as two-five-eight-seven. An corrects eight to six and asks Lin to listen again. Lin repeats the four middle digits. An confirms that they now match the card, and they exchange cards to continue practicing.",
    objectives: [
      [
        "Đọc số theo từng chữ số và nhóm ngắn.",
        "Read a number digit by digit in short groups.",
        "按数字逐位、分短组读号码。",
      ],
      [
        "Sửa một chữ số bằng 不是…是… và đọc lại xác nhận.",
        "Correct a digit with 不是…是… and repeat to confirm.",
        "用不是……是……纠正数字，再复述确认。",
      ],
    ],
    points: [
      p(
        ["Nhóm để kiểm lại", "Group for checking", "分组核对"],
        [
          "Đọc từng chữ số, ngắt giữa nhóm; không đọc thành số lượng hàng trăm. Nhóm giữa trong thẻ là 二五六七.",
          "Read digits separately with pauses between groups, not as a quantity in hundreds. The card's middle group is 二五六七.",
          "逐位读，组间停顿，不读成几百的数量。本卡中间是二五六七。",
        ],
        [
          ["一三八。", "yī sān bā", "một-ba-tám", "one-three-eight"],
          [
            "二五六七。",
            "èr wǔ liù qī",
            "hai-năm-sáu-bảy",
            "two-five-six-seven",
          ],
        ],
      ),
      p(
        ["Sửa đúng chỗ", "Correct the relevant place", "针对误听纠正"],
        [
          "不是八，是六 chỉ chữ số nhầm. Sau đó nghe người kia đọc lại cả nhóm để chắc đúng thứ tự. Trong 不是, 不 đổi thanh hai trước 是, dù chú giải gốc bù.",
          "不是八，是六 isolates the mistaken digit. Confirm the whole group afterwards. In 不是, 不 changes to second tone before 是 although citation pinyin is bù.",
          "不是八，是六指出错位，再复述整组核对顺序。不是中的不在是前读二声，注音仍可写本调bù。",
        ],
        [
          [
            "不是八，是六。",
            "bù shì bā shì liù",
            "không phải tám, là sáu",
            "Not eight, six",
          ],
          [
            "请再说一遍。",
            "qǐng zài shuō yī biàn",
            "xin nói lại một lần",
            "Please say it again",
          ],
        ],
      ),
    ],
    vocabulary: [
      ["电话", "diàn huà", "điện thoại", "telephone", "通话工具"],
      ["号码", "hào mǎ", "số liên lạc, mã số", "number", "用数字组成的标记"],
      ["卡片", "kǎ piàn", "thẻ", "card", "写有信息的小卡"],
      ["数字", "shù zì", "chữ số", "digit", "表示数的字"],
      ["中间", "zhōng jiān", "ở giữa", "middle", "两端之间"],
      ["开头", "kāi tóu", "phần đầu", "beginning", "开始的部分"],
      ["最后", "zuì hòu", "cuối cùng", "last", "末尾的部分"],
      ["听清", "tīng qīng", "nghe rõ", "hear clearly", "听得清楚"],
      ["记", "jì", "ghi lại", "record", "写下来"],
      ["再", "zài", "lại", "again", "又一次"],
      ["一样", "yī yàng", "giống nhau", "the same", "没有不同"],
      ["交换", "jiāo huàn", "đổi cho nhau", "exchange", "互相换"],
    ],
    questions: [
      c(
        "这张卡用来练习什么？",
        ["电话号码", "天气", "颜色", "衣服大小"],
        0,
        "老师发的是电话练习卡。",
      ),
      c(
        "卡上的中间一组是什么？",
        ["二五六七", "二五八七", "二六五七", "二五七六"],
        0,
        "安最初读的是二五六七。",
      ),
      {
        ...c(
          "听课文，小林开始把六听成什么？",
          ["八", "五", "七", "零"],
          0,
          "小林记成二五八七。",
        ),
        skill: "listening",
      },
      c(
        "安怎样纠正？",
        [
          "不是八，是六。",
          "不是六，是八。",
          "不是五，是七。",
          "不是零，是一。",
        ],
        0,
        "安针对错误说不是八，是六。",
      ),
      c(
        "纠正以后，小林做什么？",
        ["重说中间四个数", "马上换成另一个号码", "不再听卡片", "先去公园"],
        0,
        "他复述整组来确认。",
      ),
      c(
        "最后两人怎样继续练习？",
        ["交换卡片", "把卡片扔掉", "给号码打电话", "离开教室"],
        0,
        "结尾说两人交换卡片。",
      ),
      t(
        "练习卡中间四个数字，第三个是什么？请只写汉字。",
        "六",
        "二五六七的第三个是六。",
      ),
    ],
    sound: [
      "二五六七。不是八，是六。",
      "èr wǔ liù qī bù shì bā shì liù",
      [
        "Đọc nhóm số từng chữ, rồi nhấn 八 và 六 khi sửa. 不 trong 不是 nói thành giọng đi lên; chú giải giữ bù.",
        "Read each digit, then emphasize 八 and 六 in the correction. 不 rises before 是; annotations retain bù.",
        "数字逐位读，纠正时突出八、六；‘不是’里的‘不’要变成二声，注音保留本调bù。",
      ],
    ],
    write: ["sentence", ["不是八，是六。", "请再说一遍。"]],
    speak: [
      [
        "Đọc số thẻ theo nhóm và sửa chữ số giữa bị nhầm.",
        "Read the practice card in groups and correct the mistaken middle digit.",
        "分组读练习卡，并纠正中间误听的数字。",
      ],
      "一三八，二五六七，九零一二。中间不是八，是六。请再说一遍。对，现在一样了。",
    ],
    review: [
      "Che thẻ, nhớ nhóm giữa và câu sửa một chữ số.",
      "Hide the card and recall the middle group and the single-digit correction.",
      "遮住卡片，回想中间一组和纠正一个数字的说法。",
    ],
  },
  {
    title: [
      "Hỏi bạn nhắc chậm lại",
      "Asking a classmate for a slower repeat",
      "请同学慢一点重说",
    ],
    text: "课上，小林说：下午在门口见。安只听清了门口，没有听清时间。安说：不好意思，请再说一遍，慢一点。小林说：下午三点，在门口见。安重复时间和地点，小林说：对。老师提醒大家，没听清可以问，不要只点头。下课后，安把这句话写在本子上。",
    vi: "Trong lớp, Lâm nói chiều gặp ở cửa. An chỉ nghe rõ chỗ cửa, chưa rõ giờ, nên xin lỗi rồi nhờ nói lại chậm hơn. Lâm làm rõ ba giờ chiều, ở cửa. An lặp thời gian và nơi, Lâm xác nhận. Cô nhắc nghe chưa rõ được hỏi, đừng chỉ gật đầu. Sau giờ An ghi câu này vào vở.",
    en: "In class, Lin says to meet at the doorway in the afternoon. An hears the place but not the time clearly, apologizes and asks for a slower repeat. Lin clarifies three in the afternoon at the doorway. An repeats the time and place, and Lin confirms. The teacher reminds everyone to ask when speech is unclear rather than just nod. After class, An writes the phrase in a notebook.",
    objectives: [
      [
        "Nhờ bạn nhắc lại chậm và lịch sự khi nghe thiếu thông tin.",
        "Politely ask a classmate to repeat more slowly when information is unclear.",
        "信息没听清时礼貌地请同学慢一点重说。",
      ],
      [
        "Đọc lại thời gian và nơi để kiểm hiểu đúng.",
        "Repeat time and place to check understanding.",
        "复述时间、地点来确认理解。",
      ],
    ],
    points: [
      p(
        ["Nói rõ nghe chưa rõ", "State that speech was unclear", "说明没听清"],
        [
          "没听清 nói âm thanh chưa rõ; không khẳng định người kia sai. Thêm 不好意思 và 请 để yêu cầu nhắc nhẹ nhàng.",
          "没听清 identifies unclear hearing without claiming the speaker is wrong. 不好意思 and 请 frame a polite request for repetition.",
          "没听清说自己没听清楚，不指责对方。加不好意思、请，礼貌请求重说。",
        ],
        [
          [
            "不好意思，我没听清。",
            "bù hǎo yì si wǒ méi tīng qīng",
            "xin lỗi, tôi nghe chưa rõ",
            "Sorry, I did not hear clearly",
          ],
          [
            "请慢一点。",
            "qǐng màn yī diǎn",
            "xin chậm một chút",
            "Please slow down a little",
          ],
        ],
      ),
      p(
        ["Hỏi rồi xác nhận", "Ask, then confirm", "询问后再确认"],
        [
          "Sau khi nhắc, nói lại chi tiết và dùng 对吗. Chỉ gật đầu không cho bạn biết đã nghe đúng phần thiếu.",
          "After the repeat, restate the detail and ask 对吗. Nodding alone does not let a classmate check the missing information.",
          "重说后复述细节并问对吗；只点头不能让同学确认漏听信息是否补对。",
        ],
        [
          [
            "下午三点，对吗？",
            "xià wǔ sān diǎn duì ma",
            "ba giờ chiều, đúng không?",
            "Three in the afternoon, right?",
          ],
          [
            "在门口见，对吗？",
            "zài mén kǒu jiàn duì ma",
            "gặp ở cửa, đúng không?",
            "At the doorway, right?",
          ],
        ],
      ),
    ],
    vocabulary: [
      ["课上", "kè shàng", "trong giờ học", "in class", "上课的时候"],
      ["时间", "shí jiān", "thời gian", "time", "事情发生的时刻"],
      ["门口", "mén kǒu", "cửa ra vào", "doorway", "门的出入口"],
      [
        "不好意思",
        "bù hǎo yì si",
        "xin lỗi làm phiền",
        "excuse me",
        "礼貌地表示打扰",
      ],
      ["请", "qǐng", "xin, mời", "please", "礼貌请求用语"],
      ["慢", "màn", "chậm", "slow", "速度不快"],
      ["一点", "yī diǎn", "một chút", "a little", "少量或轻微程度"],
      ["重复", "chóng fù", "lặp lại", "repeat", "再说一次"],
      ["地点", "dì diǎn", "địa điểm", "place", "事情发生的地方"],
      ["点头", "diǎn tóu", "gật đầu", "nod", "头向下轻动表示回应"],
      ["本子", "běn zi", "quyển vở", "notebook", "写字的本"],
      ["下课", "xià kè", "tan giờ học", "finish class", "一节课结束"],
    ],
    questions: [
      c(
        "安开始没有听清什么？",
        ["时间", "门口", "老师的名字", "本子的颜色"],
        0,
        "安听清了门口，没听清时间。",
      ),
      c(
        "安请小林怎样说？",
        ["再说一遍，慢一点", "不用再说", "越快越好", "只写一个数字"],
        0,
        "她礼貌地请同学重复并放慢。",
      ),
      {
        ...c(
          "听课文，后来确定的时间是几点？",
          ["下午三点", "上午三点", "下午五点", "上午九点"],
          0,
          "小林补充下午三点。",
        ),
        skill: "listening",
      },
      c(
        "他们在哪里见？",
        ["门口", "图书馆里面", "公园门口", "商店里面"],
        0,
        "本段只说在门口见，没有说公园。",
      ),
      c(
        "老师提醒没听清时可以做什么？",
        ["问清楚", "只点头", "马上离开", "假装听懂"],
        0,
        "没听清可以问，不要只点头。",
      ),
      c(
        "下课后安把这句话写在哪里？",
        ["本子上", "杯子上", "门上", "电话卡背面"],
        0,
        "结尾明确写在本子上。",
      ),
      t(
        "他们见面的时段是什么？请写表示时段的两个汉字。",
        "下午",
        "后来确认的是下午三点，不是上午。",
      ),
    ],
    sound: [
      "请再说一遍，慢一点。",
      "qǐng zài shuō yī biàn màn yī diǎn",
      [
        "Trong 一遍, 一 đổi thành thanh hai; trong 一点, 一 đổi thành thanh bốn. Chú giải dưới chữ giữ thanh gốc yī.",
        "一 changes to second tone in 一遍 and fourth tone in 一点; per-character annotations keep citation yī.",
        "一遍的一在四声前读二声，一点的一在三声前读四声；逐字注音保留本调yī。",
      ],
    ],
    write: ["sentence", ["请再说一遍，慢一点。", "下午三点在门口见。"]],
    speak: [
      [
        "Nhờ nói lại chậm rồi xác nhận giờ và nơi trong đoạn.",
        "Ask for a slower repeat, then confirm the passage's time and place.",
        "请同学慢一点重说，再确认时间和地点。",
      ],
      "不好意思，我没听清时间。请再说一遍，慢一点。下午三点在门口见，对吗？",
    ],
    review: [
      "Nhớ câu xin nhắc và hai chi tiết cần đọc lại.",
      "Recall the repeat request and the two details to restate.",
      "回想请求重说的句子和要复述的两个细节。",
    ],
  },
  {
    title: [
      "Muốn ăn gì và chọn suất",
      "Food preferences and choosing an order",
      "想吃什么与选择份量",
    ],
    text: "中午，安和小林去食堂。安说：我想吃米饭和鸡蛋，你呢？小林想吃面条，但是今天没有面条。他看了菜单，说：那我要一碗米饭、一份青菜和一碗汤。安也点了一碗汤。两人先确认饭菜，再找地方坐。小林说：明天如果有面条，我再来。",
    vi: "Trưa, An và Lâm đến căng tin. An muốn cơm và trứng, hỏi bạn; Lâm muốn mì nhưng hôm nay không có. Bạn xem thực đơn, chọn một bát cơm, một phần rau và một bát canh. An cũng gọi canh. Hai người xác nhận món trước rồi tìm chỗ ngồi. Lâm nói nếu mai có mì sẽ lại đến.",
    en: "At noon, An and Lin go to the canteen. An wants rice and an egg and asks Lin's preference. Lin wants noodles, but none are available today. After checking the menu, Lin orders a bowl of rice, a portion of vegetables and a bowl of soup. An orders soup too. They confirm the food before finding seats. Lin says that if noodles are available tomorrow, Lin will come again.",
    objectives: [
      [
        "Dùng 想说 mong muốn và 要 chọn món trong tình huống.",
        "Use 想 to express a preference and 要 to select an order in context.",
        "用想说愿望，用要在情境中点餐。",
      ],
      [
        "Đọc số lượng món với 碗 và 份.",
        "Read food quantities with 碗 and 份.",
        "用碗、份表达食物数量。",
      ],
    ],
    points: [
      p(
        ["Mong muốn và gọi món", "Preference and ordering", "愿望与点餐"],
        [
          "我想吃面条 nói điều muốn ăn; 那我要… chuyển sang lựa chọn sau khi biết không có. Không coi 想 và 要 lúc nào cũng khác bằng một mức độ cố định.",
          "我想吃面条 states a preference; 那我要… makes an order after learning it is unavailable. The two words do not have a fixed difference in strength in every context.",
          "我想吃面条说愿望，那我要……在得知没有后改点；想、要不在所有语境中只按固定强弱区分。",
        ],
        [
          [
            "我想吃面条。",
            "wǒ xiǎng chī miàn tiáo",
            "tôi muốn ăn mì",
            "I would like noodles",
          ],
          [
            "那我要一碗米饭。",
            "nà wǒ yào yī wǎn mǐ fàn",
            "vậy tôi lấy một bát cơm",
            "Then I will have a bowl of rice",
          ],
        ],
      ),
      p(
        ["Lượng từ theo món", "Classifiers by food form", "按食物用量词"],
        [
          "碗 dùng cho bát cơm hoặc canh trong đoạn; 份 dùng cho suất rau. Nói rõ món và số lượng trước khi xác nhận.",
          "碗 counts bowls of rice or soup here; 份 counts the vegetable portion. State the item and quantity before confirming.",
          "本段碗用于米饭、汤，份用于青菜的份量。确认前说清食物和数量。",
        ],
        [
          [
            "一份青菜。",
            "yī fèn qīng cài",
            "một phần rau",
            "a portion of vegetables",
          ],
          ["一碗汤。", "yī wǎn tāng", "một bát canh", "a bowl of soup"],
        ],
      ),
    ],
    vocabulary: [
      ["中午", "zhōng wǔ", "buổi trưa", "noon", "白天十二点前后"],
      ["食堂", "shí táng", "căng tin", "canteen", "集中用餐的地方"],
      ["吃", "chī", "ăn", "eat", "进食"],
      ["米饭", "mǐ fàn", "cơm", "cooked rice", "煮好的米"],
      ["鸡蛋", "jī dàn", "trứng gà", "egg", "鸡下的蛋"],
      ["面条", "miàn tiáo", "mì sợi", "noodles", "条状面食"],
      ["菜单", "cài dān", "thực đơn", "menu", "列有菜品的单子"],
      ["碗", "wǎn", "bát", "bowl", "盛食物的器具或量词"],
      ["份", "fèn", "suất, phần", "portion", "表示一份食物的量词"],
      ["青菜", "qīng cài", "rau xanh", "vegetables", "绿色蔬菜"],
      ["汤", "tāng", "canh, súp", "soup", "液体食物"],
      ["坐", "zuò", "ngồi", "sit", "坐下"],
    ],
    questions: [
      c(
        "安想吃什么？",
        ["米饭和鸡蛋", "面条和水果", "青菜和面包", "鱼和面条"],
        0,
        "安首先说想吃米饭和鸡蛋。",
      ),
      c(
        "小林为什么不点面条？",
        ["今天没有面条", "他不想吃", "安不让他点", "菜单上没有汤"],
        0,
        "小林想吃，但今天没有。",
      ),
      {
        ...c(
          "听课文，小林点了几碗汤？",
          ["一碗", "两碗", "三碗", "没有点汤"],
          0,
          "他说一碗汤；安另外也点一碗。",
        ),
        skill: "listening",
      },
      c(
        "青菜在这段用哪个量词？",
        ["份", "本", "支", "张"],
        0,
        "课文是一份青菜。",
      ),
      c(
        "两人先做什么，再找地方坐？",
        ["确认饭菜", "去公园", "打电话", "交换本子"],
        0,
        "他们先确认饭菜。",
      ),
      c(
        "小林什么时候可能再来？",
        ["明天有面条时", "明天一定不来", "昨天有面条时", "现在马上离开时"],
        0,
        "他的再来带有如果有面条的条件。",
      ),
      t(
        "补全小林选择的主食：一碗米___。只写汉字。",
        "饭",
        "米饭是他在没有面条后选择的主食。",
      ),
    ],
    sound: [
      "我想吃面条。那我要一碗米饭。",
      "wǒ xiǎng chī miàn tiáo nà wǒ yào yī wǎn mǐ fàn",
      [
        "我想 là cặp thanh ba, âm đầu đổi khi nói liền. Trong 一碗, 一 đọc thanh bốn; chú giải giữ yī để nhận thanh gốc.",
        "我想 is a third-tone pair with a changed first tone. 一 in 一碗 is pronounced fourth tone; annotations keep citation yī.",
        "我想连读前一个三声变调；一碗的一读四声，注音保留本调yī。",
      ],
    ],
    write: ["sentence", ["我想吃米饭和鸡蛋。", "我要一份青菜。"]],
    speak: [
      [
        "Nói món muốn nhưng không có, rồi đổi sang ba món của Lâm.",
        "State the unavailable preference, then choose Lin's three ordered items.",
        "先说想吃但没有的食物，再改点小林的三样。",
      ],
      "我想吃面条，但是今天没有。那我要一碗米饭、一份青菜和一碗汤。明天有面条，我再来。",
    ],
    review: [
      "Nhớ món muốn, món thực chọn và lượng từ đi cùng.",
      "Recall the desired food, the actual order and its classifiers.",
      "回想想吃什么、实际点什么、用了哪些量词。",
    ],
  },
  {
    title: ["Màu và cỡ áo khoác", "Coat colours and sizes", "外套的颜色与大小"],
    primarySkill: "listening",
    text: "桌上有三件外套，两件蓝色，一件红色。安的是蓝色小号。她先拿起一件蓝色的，可是太大了。小林说：看一下大小，不要只看颜色。安找到另一件蓝色小号，又看了里面的名字，才拿走。小林拿起自己的红色外套，说：现在我们都找对了，可以回家了。",
    vi: "Trên bàn có ba áo khoác, hai xanh một đỏ. Của An xanh cỡ nhỏ. Bạn cầm một áo xanh nhưng quá lớn. Lâm nhắc xem cỡ, đừng chỉ màu. An tìm áo xanh nhỏ khác, kiểm tên bên trong rồi mới lấy. Lâm lấy áo đỏ của mình, nói cả hai tìm đúng rồi, có thể về nhà.",
    en: "Three coats are on the table: two blue and one red. An's is the small blue one. An first picks up a blue coat, but it is too large. Lin suggests checking the size rather than only the colour. An finds the other small blue coat, checks the name inside and then takes it. Lin picks up the red coat and says they have both found the right ones and can go home.",
    objectives: [
      [
        "Mô tả áo bằng màu và cỡ, không chỉ một thuộc tính.",
        "Describe a coat by colour and size rather than one property alone.",
        "用颜色和大小描述外套，不只看一个特点。",
      ],
      [
        "Dùng 的 chỉ đồ thuộc người nào khi đã biết danh từ.",
        "Use 的 to indicate ownership when the noun is understood.",
        "名词明确时用的说明归属。",
      ],
    ],
    points: [
      p(
        [
          "Phân biệt bằng hai chi tiết",
          "Distinguish by two details",
          "用两个细节区分",
        ],
        [
          "Có hai áo xanh nên 蓝色 chưa đủ. 蓝色小号 nối màu và cỡ; tên bên trong giúp An xác nhận trong câu chuyện.",
          "With two blue coats, 蓝色 is insufficient. 蓝色小号 combines colour and size; the inside name confirms ownership in the story.",
          "两件都蓝，蓝色不够；蓝色小号合颜色、大小，里面名字帮助安确认。",
        ],
        [
          [
            "这是蓝色小号。",
            "zhè shì lán sè xiǎo hào",
            "đây là cỡ nhỏ màu xanh",
            "This is the small blue one",
          ],
          [
            "那件太大了。",
            "nà jiàn tài dà le",
            "cái kia quá lớn",
            "That one is too large",
          ],
        ],
      ),
      p(
        ["Của tôi, của Lâm", "Mine and Lin's", "我的与小林的"],
        [
          "Trong ngữ cảnh áo, 我的是蓝色小号省略外套 nhưng vẫn chỉ áo của tôi. Đừng nhầm 大号 với 大家 vì cùng có 大.",
          "In the coat context, 我的是蓝色小号 omits 外套 but still identifies my coat. 大号 means large size, not 大家 meaning everyone.",
          "谈外套时，我的是蓝色小号省外套仍指自己的衣服；大号是尺寸，不是大家。",
        ],
        [
          [
            "我的是蓝色小号。",
            "wǒ de shì lán sè xiǎo hào",
            "của tôi xanh cỡ nhỏ",
            "Mine is the small blue one",
          ],
          [
            "小林的是红色。",
            "xiǎo lín de shì hóng sè",
            "của Lâm màu đỏ",
            "Lin's is red",
          ],
        ],
      ),
    ],
    vocabulary: [
      ["外套", "wài tào", "áo khoác", "coat", "穿在外面的衣服"],
      ["颜色", "yán sè", "màu sắc", "colour", "红蓝等色彩"],
      ["蓝色", "lán sè", "màu xanh dương", "blue", "一种颜色"],
      ["红色", "hóng sè", "màu đỏ", "red", "一种颜色"],
      ["大小", "dà xiǎo", "kích cỡ", "size", "大或小的程度"],
      ["小号", "xiǎo hào", "cỡ nhỏ", "small size", "较小的尺寸"],
      ["大号", "dà hào", "cỡ lớn", "large size", "较大的尺寸"],
      [
        "件",
        "jiàn",
        "lượng từ cho áo",
        "classifier for clothing",
        "衣服的量词",
      ],
      ["拿起", "ná qǐ", "cầm lên", "pick up", "用手拿起来"],
      ["里面", "lǐ miàn", "bên trong", "inside", "内部"],
      ["名字", "míng zi", "tên", "name", "人的称呼"],
      ["自己", "zì jǐ", "bản thân mình", "oneself", "本人"],
    ],
    questions: [
      c(
        "桌上有几件外套？",
        ["三件", "两件", "四件", "一件"],
        0,
        "开头说三件，其中两蓝一红。",
      ),
      c(
        "安的外套是什么样的？",
        ["蓝色小号", "蓝色大号", "红色小号", "红色大号"],
        0,
        "安的是蓝色小号。",
      ),
      {
        ...c(
          "听课文，安先拿起的蓝色外套有什么问题？",
          ["太大了", "太小了", "没有袖子", "是红色"],
          0,
          "第一件颜色对，但太大。",
        ),
        skill: "listening",
      },
      c(
        "小林提醒安不要只看什么？",
        ["颜色", "里面的名字", "大小", "桌子的位置"],
        0,
        "小林说看大小，不要只看颜色。",
      ),
      c(
        "安拿走以前又看了什么？",
        ["里面的名字", "明天的天气", "电话练习卡", "菜单"],
        0,
        "她核对名字后才拿走。",
      ),
      c(
        "小林拿哪件外套？",
        ["红色的", "第一件蓝色大号", "安的蓝色小号", "没有拿外套"],
        0,
        "结尾说小林拿自己的红色外套。",
      ),
      t(
        "安的外套是蓝色___号。请补写表示尺寸的汉字。",
        "小",
        "安要的是小号，不是大号。",
      ),
    ],
    sound: [
      "我的是蓝色小号。小林的是红色。",
      "wǒ de shì lán sè xiǎo hào xiǎo lín de shì hóng sè",
      [
        "Ngắt giữa hai người; 的 đọc nhẹ. Đọc rõ 小号 để phân biệt áo xanh cùng màu.",
        "Pause between the two owners; 的 is neutral. Make 小号 clear to distinguish the blue coats.",
        "两个人之间停顿，的读轻声；读清小号，区别同色外套。",
      ],
    ],
    write: ["sentence", ["我的外套是蓝色小号。", "请先看大小。"]],
    speak: [
      [
        "Nêu màu, cỡ áo của An và màu áo của Lâm, rồi nói cách kiểm.",
        "Give An's coat colour and size, Lin's colour and a checking step.",
        "说安的颜色尺寸、小林的颜色及核对方法。",
      ],
      "我的外套是蓝色小号，不是蓝色大号。小林的是红色。我们先看颜色，再看大小和名字。",
    ],
    review: [
      "Nhớ vì sao đúng màu chưa đủ và hai chi tiết còn cần xem.",
      "Recall why colour alone is insufficient and the other details to check.",
      "回想只看颜色为什么不够，还要核对什么。",
    ],
  },
  {
    title: ["Kể thứ tự buổi sáng", "A morning sequence", "说早上的先后顺序"],
    text: "安每天七点起床，先洗脸，再吃早饭，然后看一下今天的课程。今天她先把书和本子放进书包，再出门。走到楼下，她想起水杯还在桌上，就回去拿。小林在门口等她。安说：明天我先检查书包，再下楼。小林说：好，我们一起走。",
    vi: "An dậy bảy giờ mỗi ngày, rửa mặt, ăn sáng rồi xem lịch học. Hôm nay bạn xếp sách vở vào cặp trước khi ra. Đến dưới nhà nhớ cốc còn trên bàn nên quay lấy. Lâm đợi ở cửa. An nói mai sẽ kiểm cặp rồi mới xuống; Lâm đồng ý, hai bạn cùng đi.",
    en: "An gets up at seven every day, washes, eats breakfast and then checks the day's courses. Today An packs books and a notebook before leaving. Downstairs, An remembers the cup is still on the table and goes back for it. Lin waits at the doorway. An says tomorrow the bag will be checked before going downstairs. Lin agrees, and they leave together.",
    objectives: [
      [
        "Kể hành động theo thứ tự bằng 先、再、然后.",
        "Sequence actions with 先, 再 and 然后.",
        "用先、再、然后叙述行动顺序。",
      ],
      [
        "Nêu việc cần làm trước để tránh quên đồ trong tình huống.",
        "Identify a first step that prevents the forgotten item in the situation.",
        "按情境说先做什么以免忘东西。",
      ],
    ],
    points: [
      p(
        ["Giữ thứ tự thật", "Keep the actual order", "保持实际顺序"],
        [
          "先洗脸，再吃早饭 không đảo thành ăn rồi rửa. 然后 thêm bước kế; khi kể lại chọn thứ tự nguồn đã nêu.",
          "先洗脸，再吃早饭 is washing before breakfast, not the reverse. 然后 adds a following step; retain the source's order in retelling.",
          "先洗脸再吃早饭不能倒过来，然后加下一步，复述保原顺序。",
        ],
        [
          [
            "先洗脸，再吃早饭。",
            "xiān xǐ liǎn zài chī zǎo fàn",
            "rửa mặt trước rồi ăn sáng",
            "Wash first, then eat breakfast",
          ],
          [
            "然后看课程。",
            "rán hòu kàn kè chéng",
            "sau đó xem lịch học",
            "Then check the courses",
          ],
        ],
      ),
      p(
        [
          "Nhớ và đổi kế hoạch",
          "Remember and revise the plan",
          "想起后调整计划",
        ],
        [
          "想起 là nhớ ra điều đang quên; 明天先检查 là kế hoạch cho ngày mai, không nói hôm nay đã kiểm đủ. Phân biệt hai ngày khi trả lời.",
          "想起 means remember something overlooked. 明天先检查 is tomorrow's plan, not a claim that today's check was complete. Keep the days distinct.",
          "想起是记起漏掉的事，明天先检查是明日计划，不是今天已查全；回答分清日期。",
        ],
        [
          [
            "我想起水杯还在桌上。",
            "wǒ xiǎng qǐ shuǐ bēi hái zài zhuō shàng",
            "tôi nhớ ra cốc còn trên bàn",
            "I remember the cup is still on the table",
          ],
          [
            "明天先检查书包。",
            "míng tiān xiān jiǎn chá shū bāo",
            "mai kiểm cặp trước",
            "Check the bag first tomorrow",
          ],
        ],
      ),
    ],
    vocabulary: [
      ["每天", "měi tiān", "mỗi ngày", "every day", "天天"],
      ["起床", "qǐ chuáng", "thức dậy", "get up", "睡醒后起来"],
      ["洗脸", "xǐ liǎn", "rửa mặt", "wash one's face", "清洗脸"],
      ["早饭", "zǎo fàn", "bữa sáng", "breakfast", "早上吃的饭"],
      ["然后", "rán hòu", "sau đó", "then", "接下来"],
      ["课程", "kè chéng", "khóa, môn học", "course", "学习的安排"],
      ["放", "fàng", "đặt, để", "put", "把东西放好"],
      ["楼下", "lóu xià", "dưới nhà, tầng dưới", "downstairs", "楼的下面"],
      ["想起", "xiǎng qǐ", "nhớ ra", "remember", "记起来"],
      ["水杯", "shuǐ bēi", "cốc nước", "drinking cup", "喝水的杯子"],
      ["检查", "jiǎn chá", "kiểm tra", "check", "查看有没有问题"],
      ["一起", "yī qǐ", "cùng nhau", "together", "一同"],
    ],
    questions: [
      c(
        "安每天几点起床？",
        ["七点", "六点", "八点", "九点"],
        0,
        "开头说每天七点。",
      ),
      c(
        "安先洗脸，再做什么？",
        ["吃早饭", "下楼", "给老师打电话", "去公园"],
        0,
        "先洗脸，再吃早饭，然后看课程。",
      ),
      {
        ...c(
          "听课文，安忘了什么？",
          ["水杯", "所有的书", "本子", "外套"],
          0,
          "她在楼下想起水杯还在桌上。",
        ),
        skill: "listening",
      },
      c(
        "小林在哪里等安？",
        ["门口", "食堂", "公园里面", "教室里"],
        0,
        "课文明确说小林在门口。",
      ),
      c(
        "安明天计划先做什么？",
        ["检查书包", "到楼下再想东西", "先出门再收书", "先去买饭"],
        0,
        "这是从今天忘杯子得到的新计划。",
      ),
      c(
        "哪句顺序和课文一样？",
        [
          "先放好书，再出门。",
          "先出门，再把书放进书包。",
          "先下楼，再洗脸。",
          "先到学校，再起床。",
        ],
        0,
        "今天是先装好书本再出门。",
      ),
      t(
        "补全明天的计划：先检___书包，再下楼。只写汉字。",
        "查",
        "检查表示先查看是否带好东西。",
      ),
    ],
    sound: [
      "先洗脸，再吃早饭，然后出门。",
      "xiān xǐ liǎn zài chī zǎo fàn rán hòu chū mén",
      [
        "Ngắt sau từng bước. 洗脸 là hai thanh ba, âm đầu biến điệu khi nói liền; chú giải giữ thanh gốc.",
        "Pause after each step. 洗脸 is a third-tone pair with a changed first tone in connected speech; annotations retain citation tones.",
        "每步后停顿，洗脸连读前一个三声变二声，注音保留本调。",
      ],
    ],
    write: ["sentence", ["先洗脸，再吃早饭。", "明天先检查书包。"]],
    speak: [
      [
        "Kể việc buổi sáng và kế hoạch kiểm cặp ngày mai.",
        "Retell the morning routine and tomorrow's bag-check plan.",
        "说早上的顺序和明天检查书包的计划。",
      ],
      "我每天七点起床，先洗脸，再吃早饭，然后看课程。明天我先检查书包，再下楼和小林一起走。",
    ],
    review: [
      "Nhớ ba bước buổi sáng và vì sao kế hoạch ngày mai đổi.",
      "Recall the three morning steps and why tomorrow's plan changes.",
      "回想早上三步及明日计划改变的原因。",
    ],
  },
  {
    title: [
      "Đọc thông báo và chuẩn bị đúng",
      "Reading a notice and preparing correctly",
      "读通知并按要求准备",
    ],
    text: "公告板上有一张新通知：明天上午九点，在二楼上课。请带一本书和一支笔。安读完后，先把时间和地点记在本子上。小林还想去一楼，安说：看新通知，是二楼。两人检查书包，发现小林没有笔。安说：我有两支，可以给你一支。",
    vi: "Bảng có thông báo mới: mai chín giờ sáng học ở tầng hai, mang một sách và một bút. An đọc rồi ghi giờ, nơi vào vở. Lâm còn định lên tầng một, An nhắc thông báo mới nói tầng hai. Kiểm cặp thấy Lâm không có bút. An có hai nên cho bạn một.",
    en: "A new notice on the board says that class is at nine tomorrow morning on the second floor, with a book and a pen required. An records the time and place. Lin still intends to go to the first floor, so An points out the new notice's second floor. Checking their bags, they find Lin has no pen. An has two and offers one.",
    objectives: [
      [
        "Tìm thời gian, nơi và đồ phải mang trong thông báo ngắn.",
        "Find time, place and required items in a short notice.",
        "从短通知找时间、地点和要带物品。",
      ],
      [
        "Dùng thông tin mới để sửa lựa chọn tầng và kiểm đồ.",
        "Use the new information to correct a floor choice and check supplies.",
        "用新信息纠正楼层选择并检查物品。",
      ],
    ],
    points: [
      p(
        ["Đọc đủ ba phần", "Read all three parts", "读全三个部分"],
        [
          "明天上午九点 là giờ, 二楼 là nơi, 带一本书和一支笔 là yêu cầu. Không chỉ nhớ giờ rồi bỏ đồ cần mang.",
          "明天上午九点 gives time, 二楼 place, and 带一本书和一支笔 the required action. Remembering time alone misses supplies.",
          "明天上午九点是时间，二楼是地点，带书和笔是要求，不能只记时间而漏物品。",
        ],
        [
          [
            "明天上午九点上课。",
            "míng tiān shàng wǔ jiǔ diǎn shàng kè",
            "mai chín giờ sáng học",
            "Class is at nine tomorrow morning",
          ],
          [
            "请带一本书和一支笔。",
            "qǐng dài yī běn shū hé yī zhī bǐ",
            "hãy mang một sách và một bút",
            "Please bring a book and a pen",
          ],
        ],
      ),
      p(
        ["有 và 没有", "Have and do not have", "有与没有"],
        [
          "没有笔 là chưa có bút, không dùng 不是笔 để nói không có. 给你一支 nêu số được chia, không phải cho cả hai.",
          "没有笔 means having no pen; 不是笔 means it is not a pen. 给你一支 specifies one being given, not both.",
          "没有笔说没拥有，不能用不是笔代替；给你一支只给一支，不是两支全给。",
        ],
        [
          [
            "小林没有笔。",
            "xiǎo lín méi yǒu bǐ",
            "Lâm không có bút",
            "Lin has no pen",
          ],
          [
            "我给你一支。",
            "wǒ gěi nǐ yī zhī",
            "tôi cho bạn một cây",
            "I will give you one",
          ],
        ],
      ),
    ],
    vocabulary: [
      [
        "公告板",
        "gōng gào bǎn",
        "bảng thông báo",
        "noticeboard",
        "张贴信息的板",
      ],
      ["通知", "tōng zhī", "thông báo", "notice", "告知大家的信息"],
      ["明天", "míng tiān", "ngày mai", "tomorrow", "今天后一天"],
      ["九点", "jiǔ diǎn", "chín giờ", "nine o'clock", "九时"],
      ["二楼", "èr lóu", "tầng hai", "second floor", "第二层楼"],
      ["上课", "shàng kè", "vào học", "attend class", "进行课堂学习"],
      ["带", "dài", "mang theo", "bring", "随身拿着"],
      ["支", "zhī", "cây, lượng từ bút", "classifier for pens", "笔的量词"],
      ["读完", "dú wán", "đọc xong", "finish reading", "读到结束"],
      ["记下", "jì xià", "ghi xuống", "write down", "写下来保存"],
      ["发现", "fā xiàn", "phát hiện", "find; notice", "看出以前没注意的事"],
      ["给", "gěi", "cho, đưa", "give", "交给别人"],
    ],
    questions: [
      c(
        "新通知说什么时候上课？",
        ["明天上午九点", "今天上午九点", "明天下午九点", "明天上午七点"],
        0,
        "注意明天、上午、九点三个信息。",
      ),
      c(
        "在哪里上课？",
        ["二楼", "一楼", "食堂", "公园"],
        0,
        "新通知明确二楼。",
      ),
      {
        ...c(
          "听课文，要带什么？",
          ["一本书和一支笔", "两件外套", "三个杯子", "一张电话卡"],
          0,
          "通知列出了书和笔。",
        ),
        skill: "listening",
      },
      c(
        "谁没有笔？",
        ["小林", "安", "老师", "两个人都没有"],
        0,
        "两人检查后发现小林没有笔。",
      ),
      c(
        "安原来有几支笔？",
        ["两支", "一支", "三支", "没有"],
        0,
        "安说我有两支。",
      ),
      c(
        "安可以给小林几支？",
        ["一支", "两支", "三支", "四支"],
        0,
        "安提出给你一支。",
      ),
      t(
        "新通知里的上课地点是几楼？请只写一个汉字。",
        "二",
        "地点是二楼，不是一楼。",
      ),
    ],
    sound: [
      "我有两支笔，可以给你一支。",
      "wǒ yǒu liǎng zhī bǐ kě yǐ gěi nǐ yī zhī",
      [
        "Ngắt theo cụm. 给你 là hai thanh ba nên âm đầu đổi khi nối. Trong 一支, 一 đọc thanh bốn; chú giải giữ thanh gốc.",
        "Pause by meaning groups. 给你 is a third-tone pair; 一 before 支 is pronounced fourth tone. Annotations retain citation tones.",
        "按意群停顿；给你连读前一个三声变调，一支的一读四声；注音保留本调。",
      ],
    ],
    write: ["sentence", ["明天上午九点上课。", "请带一本书和一支笔。"]],
    speak: [
      [
        "Đọc lại thông báo và giúp bạn thiếu bút.",
        "Restate the notice and help the classmate with no pen.",
        "复述通知，并帮助没有笔的同学。",
      ],
      "明天上午九点在二楼上课。我们要带一本书和一支笔。你没有笔吗？我有两支，可以给你一支。",
    ],
    review: [
      "Nhớ ba phần thông báo và khác biệt 没有笔 với 不是笔.",
      "Recall the notice's three parts and the difference between 没有笔 and 不是笔.",
      "回想通知三部分及没有笔和不是笔的区别。",
    ],
  },
  {
    title: [
      "Cần bao nhiêu, còn thiếu bao nhiêu",
      "How many are needed and how many are missing",
      "需要多少，还差多少",
    ],
    primarySkill: "listening",
    text: "今天的小组练习有六个人、三张桌子。每张桌子要放两个杯子，一共需要六个。安先数桌上的杯子，已经有四个，还差两个。她请小林再拿两个来。小林问：拿三个可以吗？安说：两个就够了，先看已经有多少，不要重复拿。小林点头，拿来两个杯子。",
    vi: "Buổi luyện nhóm có sáu người và ba bàn. Mỗi bàn hai cốc, tổng cần sáu. An đếm đã có bốn, còn thiếu hai, nhờ Lâm lấy thêm hai. Lâm hỏi ba được không; An nói hai đủ, xem có bao nhiêu trước, đừng lấy trùng. Lâm gật đầu rồi lấy hai cốc.",
    en: "The group practice has six people and three tables. Each table needs two cups, making six in total. An counts four already on the tables, so two are missing, and asks Lin to bring two more. Lin asks whether to bring three. An says two are enough and reminds Lin to check what is already there rather than bring duplicates. Lin agrees and brings two.",
    objectives: [
      [
        "Hỏi số cần, số đã có và số còn thiếu.",
        "Ask about required, existing and missing quantities.",
        "询问需要、已有和还差的数量。",
      ],
      [
        "Dùng 每、一共、还差 để giải thích số lượng đơn giản.",
        "Use 每, 一共 and 还差 for simple quantity explanations.",
        "用每、一共、还差说明简单数量。",
      ],
    ],
    points: [
      p(
        ["Mỗi và tổng", "Each and total", "每与一共"],
        [
          "每张桌子两个, ba bàn thành sáu. 一共 chỉ tổng của các bàn, không phải số còn cần lấy thêm.",
          "每张桌子两个 means two per table, giving six for three tables. 一共 refers to the total, not the remaining amount to fetch.",
          "每桌两个，三桌共六个。一共说总数，不是还要拿的数。",
        ],
        [
          [
            "每张桌子放两个。",
            "měi zhāng zhuō zi fàng liǎng gè",
            "mỗi bàn đặt hai",
            "Put two on each table",
          ],
          [
            "一共需要六个杯子。",
            "yī gòng xū yào liù gè bēi zi",
            "tổng cần sáu cốc",
            "Six cups are needed in total",
          ],
        ],
      ),
      p(
        [
          "Đã có và còn thiếu",
          "Already present and still missing",
          "已有与还差",
        ],
        [
          "已经有四个, 还差两个 tách phần hiện có với lấy thêm. 差 trong nghĩa thiếu đọc chà; 还 ở đây là hái, không phải huán trả lại.",
          "已经有四个, 还差两个 separates current supplies from the amount to add. 差 meaning short is chà; 还 here is hái, not huán meaning return.",
          "已经有四个、还差两个分清现有和新增。差在缺少义读chà，还在此读hái，不是归还的huán。",
        ],
        [
          [
            "已经有四个。",
            "yǐ jīng yǒu sì gè",
            "đã có bốn",
            "There are already four",
          ],
          [
            "还差两个。",
            "hái chà liǎng gè",
            "còn thiếu hai",
            "Two are still missing",
          ],
        ],
      ),
    ],
    vocabulary: [
      ["小组", "xiǎo zǔ", "nhóm nhỏ", "small group", "人数较少的组"],
      ["需要", "xū yào", "cần", "need", "必须有或要用"],
      ["杯子", "bēi zi", "cốc", "cup", "喝水的器具"],
      [
        "张",
        "zhāng",
        "lượng từ cho bàn",
        "classifier for tables",
        "桌子的量词",
      ],
      ["每", "měi", "mỗi", "each", "一个一个地指"],
      ["桌子", "zhuō zi", "bàn", "table", "放物品的家具"],
      ["人", "rén", "người", "person", "人类个体"],
      ["一共", "yī gòng", "tổng cộng", "in total", "合起来"],
      ["已经", "yǐ jīng", "đã", "already", "表示事情已有"],
      ["还差", "hái chà", "còn thiếu", "still short of", "仍少一些"],
      ["拿来", "ná lái", "mang đến", "bring here", "拿到这里"],
      ["够", "gòu", "đủ", "enough", "达到所需数量"],
    ],
    questions: [
      c(
        "今天练习有几张桌子？",
        ["三张", "六张", "两张", "四张"],
        0,
        "六个人使用三张桌子。",
      ),
      c(
        "每张桌子放几个杯子？",
        ["两个", "三个", "四个", "六个"],
        0,
        "每张桌子两个，三张一共六个。",
      ),
      {
        ...c(
          "听课文，开始已经有几个杯子？",
          ["四个", "两个", "六个", "三个"],
          0,
          "安先数，桌上已经有四个。",
        ),
        skill: "listening",
      },
      c(
        "还差几个杯子？",
        ["两个", "三个", "四个", "六个"],
        0,
        "需要六个，已有四个，还差两个。",
      ),
      c(
        "小林问拿几个可以吗？",
        ["三个", "两个", "一个", "四个"],
        0,
        "小林提问拿三个可以吗；安说两个够。",
      ),
      c(
        "最后小林拿来几个？",
        ["两个", "三个", "六个", "没有拿"],
        0,
        "他按确认后的数量拿来两个。",
      ),
      t(
        "三张桌子，每张两个杯子，一共要几个？请只写汉字。",
        "六",
        "三张各两个，一共六个；不是还差的数量。",
      ),
    ],
    sound: [
      "已经有四个，还差两个杯子。",
      "yǐ jīng yǒu sì gè hái chà liǎng gè bēi zi",
      [
        "Nhấn 已经 và 还差 để tách hai số. 差 ở đây đọc chà; 子 trong 杯子 đọc nhẹ, 个 có thể nhẹ trong cụm nói tự nhiên.",
        "Emphasize 已经 and 还差 to separate the quantities. 差 is chà; 子 is neutral and 个 may be lighter in natural phrasing.",
        "突出已经、还差，分清两种数量。差读chà，杯子的子读轻声，个在自然短语中可轻读。",
      ],
    ],
    write: ["sentence", ["一共需要六个杯子。", "已经有四个，还差两个。"]],
    speak: [
      [
        "Nêu tổng cần, đã có và nhờ bạn mang đúng số thiếu.",
        "State the total needed and current supplies, then request the missing amount.",
        "说总需求、已有数量，再请同学拿缺少的数量。",
      ],
      "每张桌子要两个杯子，一共需要六个。现在已经有四个，还差两个。请再拿两个来，两个就够了。",
    ],
    review: [
      "Nhớ ba số khác nhau: tổng cần, đã có, còn thiếu.",
      "Recall the three distinct quantities: total needed, already present and still missing.",
      "回想总需求、已有、还差这三个不同数量。",
    ],
  },
  {
    title: [
      "Giới thiệu bạn và hẹn gặp",
      "Introducing a visitor and making a plan",
      "介绍朋友并约定见面",
    ],
    text: "上午，安带一位新朋友来教室。她向大家介绍：这是王明，我的朋友，他今天来看看我们的课。王明说：大家好，很高兴认识你们。小林问下午在哪里见。安说：两点在教室门口，先一起去图书馆，再回来上课。王明把时间记好，说：我带一本书，可以吗？大家说：可以。",
    vi: "Buổi sáng, An dẫn bạn mới đến lớp, giới thiệu Vương Minh đến xem giờ học. Minh chào mọi người, nói vui được làm quen. Lâm hỏi chiều gặp ở đâu; An hẹn hai giờ ở cửa lớp, cùng đi thư viện rồi trở lại học. Minh ghi giờ, hỏi mang một sách được không, mọi người đồng ý.",
    en: "In the morning, An brings a new friend to class and introduces Wang Ming, who is visiting the lesson. Ming greets everyone and is pleased to meet them. Lin asks where they will meet in the afternoon. An says two at the classroom doorway, then the library together before returning to class. Ming records the time and asks whether to bring a book. Everyone agrees.",
    objectives: [
      [
        "Giới thiệu người bằng 这是 và quan hệ với mình.",
        "Introduce someone using 这是 and their relationship to you.",
        "用这是介绍别人及与自己的关系。",
      ],
      [
        "Nêu giờ, nơi gặp và thứ tự kế hoạch đơn giản.",
        "Give a meeting time, place and a simple sequence.",
        "说见面时间地点及简单计划顺序。",
      ],
    ],
    points: [
      p(
        ["Giới thiệu và lời đáp", "Introduction and response", "介绍与回应"],
        [
          "这是王明，我的朋友 nêu tên và quan hệ. 很高兴认识你们 đáp lại cả nhóm; 你们 là số nhiều, không chỉ một bạn.",
          "这是王明，我的朋友 gives name and relationship. 很高兴认识你们 addresses the group; 你们 is plural, not just one classmate.",
          "这是王明，我的朋友说姓名关系。很高兴认识你们面向多人，你们是复数。",
        ],
        [
          [
            "这是王明，我的朋友。",
            "zhè shì wáng míng wǒ de péng you",
            "đây là Vương Minh, bạn tôi",
            "This is Wang Ming, my friend",
          ],
          [
            "很高兴认识你们。",
            "hěn gāo xìng rèn shi nǐ men",
            "rất vui được làm quen mọi người",
            "Pleased to meet you all",
          ],
        ],
      ),
      p(
        ["Giờ hẹn và thứ tự", "Meeting time and order", "约定时间与先后"],
        [
          "Hai giờ thuộc chiều do câu hỏi trước nêu 下午. 先去图书馆，再回来上课 không nói học trước rồi đi. Đọc cả đoạn để giữ bối cảnh.",
          "Two o'clock is in the afternoon because the earlier question supplies 下午. The library precedes returning to class. Read the context rather than one isolated time.",
          "前句问下午，故两点是下午。先去图书馆再回来上课，不是先上课后去；要连语境读。",
        ],
        [
          [
            "下午两点在教室门口见。",
            "xià wǔ liǎng diǎn zài jiào shì mén kǒu jiàn",
            "chiều hai giờ gặp ở cửa lớp",
            "Meet at two in the afternoon at the classroom doorway",
          ],
          [
            "先去图书馆，再回来。",
            "xiān qù tú shū guǎn zài huí lái",
            "đi thư viện trước rồi trở lại",
            "Go to the library first, then return",
          ],
        ],
      ),
    ],
    vocabulary: [
      ["介绍", "jiè shào", "giới thiệu", "introduce", "说明一个人是谁"],
      [
        "一位",
        "yī wèi",
        "một vị, một người",
        "one person, politely counted",
        "礼貌数一个人",
      ],
      ["朋友", "péng you", "bạn bè", "friend", "相识友好的人"],
      ["大家", "dà jiā", "mọi người", "everyone", "在场的各位"],
      ["高兴", "gāo xìng", "vui", "pleased", "心情愉快"],
      ["认识", "rèn shi", "làm quen, biết", "meet; know", "知道或初次相识"],
      ["你们", "nǐ men", "các bạn", "you, plural", "多个对方"],
      ["下午", "xià wǔ", "buổi chiều", "afternoon", "中午以后"],
      ["教室", "jiào shì", "phòng học", "classroom", "上课的房间"],
      ["回来", "huí lái", "trở lại", "come back", "返回这里"],
      ["见面", "jiàn miàn", "gặp mặt", "meet", "彼此相见"],
      ["我们", "wǒ men", "chúng tôi, chúng ta", "we", "包括说话人在内的多人"],
    ],
    questions: [
      c(
        "安带谁来教室？",
        ["王明", "老师的妈妈", "一位店员", "司机"],
        0,
        "安介绍新朋友王明。",
      ),
      c(
        "王明今天来做什么？",
        ["看看他们的课", "卖书", "找红色外套", "给食堂送饭"],
        0,
        "安明确说他今天来看看我们的课。",
      ),
      {
        ...c(
          "听课文，下午几点见？",
          ["两点", "三点", "九点", "七点"],
          0,
          "小林问下午，安答两点。",
        ),
        skill: "listening",
      },
      c(
        "在哪里见面？",
        ["教室门口", "图书馆里面", "公园门口", "食堂里面"],
        0,
        "见面地点是教室门口。",
      ),
      c(
        "见面以后先去哪里？",
        ["图书馆", "食堂", "商店", "王明家"],
        0,
        "先一起去图书馆，再回来上课。",
      ),
      c(
        "王明问可以带什么？",
        ["一本书", "两顶帽子", "三个杯子", "一件外套"],
        0,
        "他问带一本书可以吗。",
      ),
      t(
        "补全王明的礼貌回答：很高兴认___你们。只写汉字。",
        "识",
        "认识表示初次见面或知道对方。",
      ),
    ],
    sound: [
      "这位是王明，他是我的朋友。",
      "zhè wèi shì wáng míng tā shì wǒ de péng you",
      [
        "Ngắt giữa giới thiệu tên và quan hệ. 的 và âm 友 ở cuối từ 朋友 đều đọc nhẹ trong mẫu này.",
        "Pause between name and relationship. 的 and the final 友 in 朋友 are neutral in this model.",
        "姓名与关系之间停顿，本范例的的、朋友的友读轻声。",
      ],
    ],
    write: ["sentence", ["这位是我的朋友。", "下午两点在门口见。"]],
    speak: [
      [
        "Giới thiệu Minh rồi đọc lại kế hoạch chiều theo thứ tự.",
        "Introduce Ming and repeat the afternoon plan in order.",
        "介绍王明，并按顺序复述下午计划。",
      ],
      "这位是王明，我的朋友。今天下午两点我们在教室门口见，先去图书馆，再回来上课。",
    ],
    review: [
      "Nhớ tên người mới, lời chào nhóm và nơi đầu tiên sau gặp.",
      "Recall the visitor's name, group greeting and first destination after meeting.",
      "回想新朋友名字、向大家问好及见面后先去哪儿。",
    ],
  },
  {
    title: [
      "Tin nhắn có giờ, nơi và đồ cần mang",
      "A message with time, place and supplies",
      "消息里的时间地点与物品",
    ],
    text: "小林发来一条消息：星期六下午两点，在公园门口见。请带一瓶水和一顶帽子。安先把日期、时间和地点记下来，再检查要带的东西。她有水，没有帽子，就问小林：你有两顶吗？小林说：有，可以给你一顶。安回复：收到，星期六见，谢谢。",
    vi: "Lâm gửi tin hẹn thứ bảy chiều hai giờ ở cửa công viên, mang một chai nước và một mũ. An ghi ngày, giờ, nơi rồi kiểm đồ. Có nước nhưng thiếu mũ nên hỏi Lâm có hai chiếc không. Bạn đáp có, cho An một. An nhắn đã nhận, thứ bảy gặp, cảm ơn.",
    en: "Lin sends a message: meet at the park entrance at two on Saturday afternoon, bringing a bottle of water and a hat. An records the day, time and place, then checks the supplies. An has water but no hat and asks whether Lin has two. Lin says yes and offers one. An replies that the message was received, confirms Saturday and gives thanks.",
    objectives: [
      [
        "Tìm ngày, buổi, giờ, nơi và đồ trong tin nhắn ngắn.",
        "Find day, part of day, hour, place and items in a short message.",
        "从短消息找日期、时段、时刻、地点和物品。",
      ],
      [
        "Hỏi mượn đồ thiếu và xác nhận đã nhận tin.",
        "Ask about a missing item and acknowledge a message.",
        "询问缺少物品并回复收到。",
      ],
    ],
    points: [
      p(
        ["Tách nhóm thông tin", "Separate information groups", "分信息组"],
        [
          "星期六 là ngày, 下午两点 là giờ kèm buổi, 公园门口 là chỗ gặp. Không bỏ 下午 vì hai giờ một mình chưa đủ rõ.",
          "星期六 gives the day, 下午两点 the time with part of day, and 公园门口 the place. Keep 下午 rather than leaving two o'clock ambiguous.",
          "星期六是日期，下午两点是带时段的时刻，公园门口是地点。两点单独不够清楚，别漏下午。",
        ],
        [
          [
            "星期六下午两点见。",
            "xīng qī liù xià wǔ liǎng diǎn jiàn",
            "gặp hai giờ chiều thứ bảy",
            "See you at two on Saturday afternoon",
          ],
          [
            "在公园门口见。",
            "zài gōng yuán mén kǒu jiàn",
            "gặp ở cửa công viên",
            "Meet at the park entrance",
          ],
        ],
      ),
      p(
        ["Đồ cần và đồ thiếu", "Required and missing items", "要带与缺少物品"],
        [
          "一瓶水 và 一顶帽子 có lượng từ khác. 没有帽子 là thiếu mũ của An, không nói Lâm cũng không có. Đọc lời đáp để biết bạn cho một chiếc.",
          "一瓶水 and 一顶帽子 use different classifiers. An's 没有帽子 does not mean Lin has none; the reply confirms one can be supplied.",
          "一瓶水、一顶帽子量词不同。安没有不等于小林也没有，要看回复确认能给一顶。",
        ],
        [
          [
            "请带一瓶水和一顶帽子。",
            "qǐng dài yī píng shuǐ hé yī dǐng mào zi",
            "hãy mang một chai nước và một mũ",
            "Please bring a bottle of water and a hat",
          ],
          [
            "收到，谢谢。",
            "shōu dào xiè xie",
            "đã nhận, cảm ơn",
            "Received, thank you",
          ],
        ],
      ),
    ],
    vocabulary: [
      ["星期六", "xīng qī liù", "thứ bảy", "Saturday", "一周里的星期六"],
      ["消息", "xiāo xi", "tin nhắn", "message", "传来的信息"],
      [
        "条",
        "tiáo",
        "lượng từ tin nhắn",
        "classifier for messages",
        "消息的量词",
      ],
      ["瓶", "píng", "chai", "bottle", "瓶装物品的量词"],
      ["水", "shuǐ", "nước", "water", "可以喝的水"],
      ["顶", "dǐng", "lượng từ mũ", "classifier for hats", "帽子的量词"],
      ["帽子", "mào zi", "mũ", "hat", "戴在头上的物品"],
      ["日期", "rì qī", "ngày, ngày tháng", "date", "哪一天"],
      ["时间", "shí jiān", "thời gian", "time", "什么时候"],
      ["地点", "dì diǎn", "địa điểm", "place", "在哪里"],
      ["回复", "huí fù", "trả lời tin", "reply", "对消息作回答"],
      ["收到", "shōu dào", "đã nhận", "received", "已经接收到"],
    ],
    questions: [
      c(
        "他们星期几见？",
        ["星期六", "星期五", "星期日", "星期一"],
        0,
        "消息和安的回复都确认星期六。",
      ),
      c(
        "几点见？",
        ["下午两点", "上午两点", "下午三点", "上午九点"],
        0,
        "下午两点要整体保留。",
      ),
      {
        ...c(
          "听课文，他们在哪里见？",
          ["公园门口", "教室门口", "图书馆里面", "食堂里面"],
          0,
          "地点是公园门口。",
        ),
        skill: "listening",
      },
      c(
        "消息让安带什么？",
        [
          "一瓶水和一顶帽子",
          "两本书和一支笔",
          "三个杯子和一张纸",
          "一件外套和一个书包",
        ],
        0,
        "水和帽子是本条要求。",
      ),
      c("安缺什么？", ["帽子", "水", "电话", "书"], 0, "她有水，没有帽子。"),
      c(
        "小林怎样帮助安？",
        ["给她一顶帽子", "让她再买两瓶水", "把时间改为上午", "说自己没有帽子"],
        0,
        "小林确认有两顶，可以给一顶。",
      ),
      t(
        "补全安缺少的物品：___子。请写表示这件物品的第一个字。",
        "帽",
        "缺少的是帽子，水已经有了。",
      ),
    ],
    sound: [
      "星期六下午两点，公园门口见。",
      "xīng qī liù xià wǔ liǎng diǎn gōng yuán mén kǒu jiàn",
      [
        "Chia ngày, buổi-giờ và nơi thành nhóm. 两点 khi nối đổi 两 sang thanh hai; chú giải giữ thanh gốc, không đọc mọi thanh ba kéo đầy đủ liên tiếp.",
        "Group day, time and place. 两 in connected 两点 changes to second tone; citation annotations stay unchanged, and third tones need not all have a full isolated dip.",
        "按日期、时刻、地点分组；两点连读两变二声，注音保留本调，不把连续三声都拉成完整单字调。",
      ],
    ],
    write: ["sentence", ["星期六下午两点见。", "请带一瓶水和一顶帽子。"]],
    speak: [
      [
        "Đọc lại lịch, đồ cần mang và cách có mũ cho An.",
        "Restate the arrangement, required items and how An gets a hat.",
        "复述约定、要带物品和安怎样得到帽子。",
      ],
      "星期六下午两点在公园门口见。我带一瓶水，没有帽子。小林有两顶，可以给我一顶。收到，谢谢。",
    ],
    review: [
      "Che tin nhắn, nêu đủ ngày giờ nơi đồ và lời xác nhận cuối.",
      "Hide the message and recall day, time, place, items and the acknowledgement.",
      "遮住消息，说全日期时间地点物品和最后的确认。",
    ],
  },
];

export const chineseLevel1ExpansionLessons = drafts.map((draft, index) =>
  buildChineseCandidate(1, index + 11, draft),
);
