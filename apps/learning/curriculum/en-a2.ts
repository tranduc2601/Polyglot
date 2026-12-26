import type { Course } from "../../../packages/contracts/index.js";
import type { ContentLesson } from "../content-types.js";
import type { Definition } from "./en-a1.js";
import { L, buildLesson, choice, point, task, typing } from "./en-a1.js";

export const course: Course = {
  id: "en-a2",
  language: "en",
  level: "A2",
  lessonCount: 12,
  script: "Latin",
  title: L(
    "Tiếng Anh A2: xử lý việc hàng ngày",
    "English A2: handling everyday situations",
    "英语A2：处理日常事务",
  ),
  description: L(
    "Kể sự kiện, lập kế hoạch, so sánh lựa chọn và giải quyết các tình huống dịch vụ qua mười hai bài có nhiệm vụ thực hành.",
    "Twelve practical units for recounting events, planning, comparing options and resolving everyday service situations.",
    "十二个实践单元，学习讲述事件、制定计划、比较选择和处理日常服务情境。",
  ),
};

const definitions: Definition[] = [
  {
    title: [
      "Buổi dọn vườn hôm qua",
      "Yesterday's garden clean-up",
      "昨天的花园清理",
    ],
    text: "Yesterday our club cleaned a small garden behind the library. We arrived at nine and worked in three groups. Rosa collected empty bottles, and Sam washed the benches. Linh and I planted flowers near the entrance. At eleven, Ben went to the shop and bought sandwiches for everyone. He took an extra bag because he knew we were hungry. We stopped for lunch at twelve. The weather was warm, but the ground was still wet. One group did not finish its work before lunch, so we helped them in the afternoon. Maya checked the paths and thanked us. We left at four. On the bus home, Sam asked, 'Did you enjoy the day?' I said yes. I was tired, but the garden looked much better. We took a photo before we left.",
    translation: [
      "Hôm qua câu lạc bộ chúng tôi dọn một khu vườn nhỏ sau thư viện. Chúng tôi đến lúc chín giờ và làm việc theo ba nhóm. Rosa nhặt chai rỗng và Sam rửa ghế dài. Linh và tôi trồng hoa gần lối vào. Lúc mười một giờ, Ben đến cửa hàng và mua bánh kẹp cho mọi người. Anh lấy thêm một túi vì biết chúng tôi đói. Chúng tôi nghỉ ăn trưa lúc mười hai giờ. Trời ấm nhưng mặt đất vẫn ướt. Một nhóm chưa xong việc trước bữa trưa nên buổi chiều chúng tôi giúp họ. Maya kiểm tra các lối đi và cảm ơn chúng tôi. Chúng tôi rời đi lúc bốn giờ. Trên xe buýt về nhà, Sam hỏi: Bạn có thích ngày hôm nay không? Tôi trả lời có. Tôi mệt nhưng khu vườn trông đẹp hơn nhiều. Chúng tôi chụp ảnh trước khi rời đi.",
      "昨天我们俱乐部清理了图书馆后面的小花园。我们九点到，分成三组工作。Rosa收集空瓶，Sam洗长椅。Linh和我在入口附近种花。十一点，Ben去商店给大家买三明治。他多拿了一袋，因为他知道我们很饿。十二点我们停下来吃午饭。天气温暖，但地面仍然湿。一组午饭前没完成工作，所以我们下午帮他们。Maya检查了小路并感谢我们。我们四点离开。回家的公交车上，Sam问：你今天过得开心吗？我说开心。我很累，但花园看起来好多了。离开前我们拍了一张照片。",
    ],
    explanation: [
      "Kể việc đã hoàn tất bằng quá khứ đơn; phân biệt động từ ed, dạng bất quy tắc và nguyên mẫu sau did.",
      "Recount completed events in the past simple. Distinguish ed forms, irregular forms and base verbs after did.",
      "用一般过去时讲述完成的事件，区分ed形式、不规则形式和did后的原形。",
    ],
    objectives: [
      [
        "Kể một sự kiện quá khứ theo thứ tự thời gian.",
        "Recount a past event in chronological order.",
        "按时间顺序讲述过去事件。",
      ],
      [
        "Đặt câu hỏi và phủ định bằng did.",
        "Ask questions and make negatives with did.",
        "用did提出问题和构成否定。",
      ],
    ],
    points: [
      point(
        ["Dạng quá khứ", "Past forms", "过去式"],
        [
          "Động từ có quy tắc thường thêm ed; go/went, buy/bought, take/took cần học cùng ngữ cảnh. Was/were là dạng quá khứ của be.",
          "Regular verbs usually add ed. Learn go/went, buy/bought and take/took in context. Was/were are past forms of be.",
          "规则动词通常加ed，结合语境学习go/went、buy/bought和take/took。be过去式是was/were。",
        ],
        [
          [
            "We cleaned the garden. Ben bought lunch.",
            "Chúng tôi dọn vườn. Ben mua bữa trưa.",
            "我们清理花园，Ben买午饭。",
          ],
          [
            "I was tired, but we were happy.",
            "Tôi mệt nhưng chúng tôi vui.",
            "我很累，但我们很开心。",
          ],
        ],
      ),
      point(
        ["Did giữ động từ nguyên mẫu", "Did takes a base verb", "did后用原形"],
        [
          "Did đã mang thời quá khứ, nên không dùng went/finished sau did. Dùng did not hoặc didn't cho phủ định động từ thường.",
          "Did already carries past time, so do not use went/finished after it. Use did not or didn't for negatives with ordinary verbs.",
          "did已经表示过去，后面不能再用went/finished，普通动词否定用did not或didn't。",
        ],
        [
          [
            "Did you enjoy the day? Yes, I did.",
            "Bạn có thích ngày đó không? Có.",
            "你那天过得开心吗？是的。",
          ],
          [
            "They did not finish before lunch.",
            "Họ chưa làm xong trước bữa trưa.",
            "他们午饭前没完成。",
          ],
        ],
      ),
    ],
    vocabulary: [
      [
        "clean-up",
        "buổi dọn dẹp",
        "an organized cleaning activity",
        "清理活动",
      ],
      ["garden", "vườn", "land with plants and flowers", "花园"],
      ["arrive", "đến nơi", "to reach a place", "到达"],
      ["collect", "thu gom", "to gather things", "收集"],
      ["bench", "ghế dài", "a long seat", "长椅"],
      ["plant", "trồng", "to put plants in the ground", "种植"],
      ["entrance", "lối vào", "a way into a place", "入口"],
      ["extra", "thêm", "more than the usual amount", "额外的"],
      ["ground", "mặt đất", "the earth under your feet", "地面"],
      ["wet", "ướt", "covered with water", "湿的"],
      ["path", "lối đi", "a narrow route for walking", "小路"],
      ["tired", "mệt", "needing rest", "累的"],
    ],
    questions: [
      choice(
        "Why did Ben take an extra bag?",
        [
          "He expected hungry people",
          "He wanted to plant flowers",
          "The bus required two bags",
        ],
        0,
        "He knew the group was hungry.",
      ),
      choice(
        "Why did the group work together in the afternoon?",
        [
          "Everyone arrived late",
          "One group had unfinished work",
          "The garden was closed",
        ],
        1,
        "They helped the group that did not finish before lunch.",
      ),
      choice(
        "Which sequence fits the passage?",
        [
          "Lunch, arrival, photo",
          "Photo, shopping, arrival",
          "Arrival, shopping, lunch, departure",
        ],
        2,
        "The recorded times are nine, eleven, twelve and four.",
      ),
      choice(
        "Ben ___ to the shop and ___ sandwiches.",
        ["goed / buyed", "went / bought", "went / buy"],
        1,
        "Both actions are completed; use the irregular past forms.",
      ),
      choice(
        "Which question is correct?",
        [
          "Did you enjoyed the day?",
          "Did you enjoy the day?",
          "Do you enjoyed the day?",
        ],
        1,
        "Did is followed by enjoy, not enjoyed.",
      ),
      choice(
        "Choose the past form of be for two people.",
        ["They was tired", "They are tired yesterday", "They were tired"],
        2,
        "Use were with they in the past.",
      ),
      typing(
        "Make a full negative in the past: We / finish / before lunch.",
        "We did not finish before lunch",
        "Did not carries the past; finish stays base form.",
      ),
    ],
    pronunciation: [
      [
        "worked; cleaned; planted",
        "Đuôi ed lần lượt /t/, /d/, /ɪd/. Chỉ planted thêm âm tiết vì động từ gốc kết thúc bằng /t/.",
        "The ed endings are /t/, /d/ and /ɪd/. Only planted adds a syllable because plant ends in /t/.",
        "ed结尾分别是/t/、/d/、/ɪd/。planted因原形以/t/结尾而增加音节。",
      ],
      [
        "Did you enjoy the day?",
        "Đọc did you như một cụm, nhấn enjoy/day; không bỏ did khi nói nhanh.",
        "Group did you and stress enjoy/day. Retain the auxiliary even at a faster pace.",
        "把did you连成短语，重读enjoy/day，快读也不省略did。",
      ],
    ],
    tasks: [
      task(
        "writing",
        [
          "Kể 55–100 từ về một việc nhóm đã làm, có giờ, ba hành động và một khó khăn.",
          "Write 55–100 words about a past group activity with times, three actions and a difficulty.",
          "写55–100词的小组往事，含时间、三个动作和一个困难。",
        ],
        "Last Saturday our class cleaned the club room. We arrived at nine and moved the tables. Mai washed the windows, and I collected old paper. Ben went to a shop and bought lunch. We did not finish before twelve because the floor was wet. After lunch we worked together and finished at three. We were tired, but the room looked bright and clean.",
        [55, 100],
        [
          [
            "Sự kiện theo thứ tự, có khó khăn và kết quả.",
            "Sequence events with a difficulty and outcome.",
            "事件有顺序、困难和结果。",
          ],
          [
            "Dạng ed/bất quy tắc và did đúng.",
            "Use regular/irregular forms and did accurately.",
            "规则、不规则过去式和did正确。",
          ],
          [
            "Thông tin đủ cho người không tham gia hiểu.",
            "Provide enough context for someone who was absent.",
            "未参与者也能理解背景。",
          ],
        ],
      ),
      task(
        "speaking",
        [
          "Kể một hoạt động hôm qua rồi tự hỏi và trả lời hai câu quá khứ.",
          "Recount yesterday's activity, then ask and answer two past questions.",
          "讲述昨天的活动，再问答两个过去时问题。",
        ],
        "Yesterday I helped at the garden. I planted flowers and washed a bench. Did you work alone? No, I did not. My friends helped me. What time did you finish? We finished at four. I was tired, but I enjoyed the day and took a photo.",
        [40, 85],
        [
          [
            "Nêu hoạt động, người cùng làm và kết quả.",
            "Give the activity, companions and result.",
            "说明活动、同行者和结果。",
          ],
          [
            "Câu hỏi dùng did + nguyên mẫu.",
            "Questions use did plus a base verb.",
            "问句用did加原形。",
          ],
          [
            "Ngắt ở mốc chuyển sự kiện.",
            "Pause at event transitions.",
            "事件转换处停顿。",
          ],
        ],
      ),
    ],
    review: [
      [
        "Lập ba cặp nguyên mẫu/quá khứ từ câu chuyện.",
        "Make three base/past pairs from the story.",
        "从故事列出三组原形和过去式。",
      ],
      [
        "Đổi một câu khẳng định thành câu hỏi rồi phủ định.",
        "Turn one positive into a question and then a negative.",
        "把一个肯定句改成问句，再改成否定句。",
      ],
    ],
  },
  {
    title: ["Khi đèn tắt", "When the lights went out", "灯灭的时候"],
    text: "At seven yesterday evening, the club was preparing a small show. Mai was painting a sign while Ben was cooking in the kitchen. Linh and Sam were moving chairs into rows. I was testing the music when the lights suddenly went out. Everyone stopped for a moment. Maya opened the door because there was still light outside. Ben was not using the oven, so the food was safe. Sam found a flashlight in his bag. While we were waiting, Mai told a funny story and everyone laughed. After ten minutes, the lights came back on. We checked the room and continued our work. At eight, our guests arrived. They did not know about the problem until Sam showed them the flashlight. The show started only five minutes late, and the guests enjoyed it.",
    translation: [
      "Lúc bảy giờ tối hôm qua, câu lạc bộ đang chuẩn bị một chương trình nhỏ. Mai đang sơn biển hiệu còn Ben đang nấu ăn trong bếp. Linh và Sam đang xếp ghế thành hàng. Tôi đang thử nhạc thì đèn đột nhiên tắt. Mọi người dừng lại một lúc. Maya mở cửa vì bên ngoài vẫn còn ánh sáng. Ben không dùng lò nướng nên đồ ăn vẫn an toàn. Sam tìm được đèn pin trong túi. Trong lúc chúng tôi chờ, Mai kể chuyện vui và mọi người cười. Mười phút sau, đèn sáng lại. Chúng tôi kiểm tra phòng và tiếp tục công việc. Lúc tám giờ, khách đến. Họ không biết sự cố cho đến khi Sam cho xem đèn pin. Chương trình chỉ bắt đầu muộn năm phút và khách rất thích.",
      "昨天晚上七点，俱乐部正在准备一个小演出。Mai在画招牌，Ben在厨房做饭。Linh和Sam在把椅子摆成行。我正在测试音乐，灯突然灭了。大家停了一会儿。Maya打开门，因为外面还有光。Ben没在使用烤箱，所以食物没受影响。Sam在包里找到了手电筒。我们等的时候，Mai讲了一个有趣的故事，大家都笑了。十分钟后灯又亮了。我们检查房间，继续工作。八点客人到了。他们原本不知道出了问题，直到Sam给他们看手电筒。演出只晚了五分钟开始，客人很喜欢。",
    ],
    explanation: [
      "Quá khứ tiếp diễn dựng cảnh đang xảy ra; quá khứ đơn nêu sự kiện xen vào. While thường nối hoạt động nền đồng thời.",
      "The past continuous sets an ongoing background; the past simple introduces an interrupting event. While often links simultaneous background actions.",
      "过去进行时描绘正在发生的背景，一般过去时描述插入事件，while常连接同时进行的背景活动。",
    ],
    objectives: [
      [
        "Mô tả hai hoạt động cùng diễn ra trong quá khứ.",
        "Describe two simultaneous past activities.",
        "描述过去同时进行的两个活动。",
      ],
      [
        "Kể việc đang làm khi có sự cố và cách xử lý.",
        "Describe an interrupted activity and its resolution.",
        "说明被打断的活动和处理办法。",
      ],
    ],
    points: [
      point(
        ["Was/were + ing", "Was/were + ing", "was/were加ing"],
        [
          "I/he/she/it dùng was; you/we/they dùng were. Hoạt động đang diễn ra ở mốc quá khứ cần thêm ing.",
          "Use was with I/he/she/it and were with you/we/they. Add ing for an activity in progress at a past reference time.",
          "I/he/she/it用was，you/we/they用were。过去某时正在进行的活动加ing。",
        ],
        [
          [
            "I was testing the music at seven.",
            "Tôi đang thử nhạc lúc bảy giờ.",
            "七点我正在试音乐。",
          ],
          [
            "They were moving chairs.",
            "Họ đang chuyển ghế.",
            "他们正在搬椅子。",
          ],
        ],
      ),
      point(
        ["When và while", "When and while", "when和while"],
        [
          "Trong mẫu này, when đưa sự kiện ngắn xen vào; while đưa hoạt động đang diễn ra. Không phải mọi động từ sau when đều bắt buộc quá khứ đơn.",
          "In this pattern, when introduces a brief interruption and while introduces an ongoing activity. When does not always require the past simple in every context.",
          "本模式中when引入短暂插入事件，while引入进行中的活动；并非所有when后的动词都必须用一般过去时。",
        ],
        [
          [
            "I was reading when the lights went out.",
            "Tôi đang đọc thì đèn tắt.",
            "我正在读书时灯灭了。",
          ],
          [
            "While we were waiting, Mai told a story.",
            "Trong lúc chờ, Mai kể chuyện.",
            "我们等待时Mai讲故事。",
          ],
        ],
      ),
    ],
    vocabulary: [
      ["prepare", "chuẩn bị", "to get ready", "准备"],
      ["show", "buổi diễn", "an event with performances", "演出"],
      ["sign", "biển thông báo", "a display carrying information", "标牌"],
      ["row", "hàng", "things arranged in a line", "一排"],
      ["test", "thử", "to check whether something works", "测试"],
      ["suddenly", "đột nhiên", "quickly and unexpectedly", "突然"],
      ["go out", "tắt", "to stop giving light", "熄灭"],
      ["oven", "lò", "an enclosed appliance for cooking", "烤箱"],
      ["flashlight", "đèn pin", "a portable electric light", "手电筒"],
      ["continue", "tiếp tục", "to carry on", "继续"],
      ["guest", "khách", "someone invited to an event", "客人"],
      ["problem", "vấn đề", "a difficulty to resolve", "问题"],
    ],
    questions: [
      choice(
        "What was the narrator doing when the lights went out?",
        ["Cooking", "Testing music", "Opening the door"],
        1,
        "Testing music was the ongoing activity interrupted by the outage.",
      ),
      choice(
        "Why did Maya open the door?",
        ["To use outdoor light", "To cancel the show", "To find the oven"],
        0,
        "There was still light outside.",
      ),
      choice(
        "Which detail suggests the group recovered well?",
        [
          "Guests never arrived",
          "The show started the next day",
          "The show was only five minutes late",
        ],
        2,
        "A short delay suggests they managed the disruption.",
      ),
      choice(
        "They ___ chairs when the lights went out.",
        ["was moving", "were moving", "were move"],
        1,
        "They takes were plus moving.",
      ),
      choice(
        "Choose the sentence with an ongoing background and a brief event.",
        [
          "I was reading when Sam arrived",
          "I read when Sam was arrive",
          "I was read when Sam arriving",
        ],
        0,
        "Was reading is the background; arrived is the event.",
      ),
      choice(
        "While we ___, Mai told a story.",
        ["waits", "was waiting", "were waiting"],
        2,
        "We takes were waiting.",
      ),
      typing(
        "Use past continuous: Sam / look / for / a flashlight.",
        "Sam was looking for a flashlight",
        "Use was with Sam and add ing.",
      ),
    ],
    pronunciation: [
      [
        "was moving; were waiting",
        "Be có thể nhẹ nhưng đừng bỏ; nhấn động từ chính moving/waiting.",
        "Was/were can be unstressed but should remain audible; stress moving/waiting.",
        "was/were可轻读，但要能辨认，重读moving/waiting。",
      ],
      [
        "when the lights went out",
        "Nhóm lights went out thành một cụm sự kiện; giữ âm cuối để lights không thành light.",
        "Group lights went out as one event and retain the plural ending in lights.",
        "把lights went out作为事件短语分组，保留lights复数结尾。",
      ],
    ],
    tasks: [
      task(
        "writing",
        [
          "Kể một sự cố nhỏ: dựng cảnh hai người đang làm, sự kiện xen vào và kết quả.",
          "Recount a small disruption with two ongoing activities, an interruption and an outcome.",
          "讲述小意外，含两个人的背景活动、插入事件和结果。",
        ],
        "At six yesterday, I was preparing dinner while my sister was doing her homework. I was washing vegetables when the lights went out. We stopped and opened the window. While we were waiting, my sister found a flashlight. After fifteen minutes, the lights came back on. We finished dinner together, and her homework was ready before nine.",
        [50, 100],
        [
          [
            "Phân biệt cảnh nền và sự kiện.",
            "Distinguish background from event.",
            "区分背景与事件。",
          ],
          [
            "Was/were + ing khớp chủ ngữ.",
            "Match was/were + ing to subjects.",
            "was/were加ing与主语一致。",
          ],
          [
            "Có giải pháp và kết quả hợp lý.",
            "Include a plausible response and outcome.",
            "有合理应对和结果。",
          ],
        ],
      ),
      task(
        "speaking",
        [
          "Mô tả điều bạn và bạn khác đang làm lúc một việc bất ngờ xảy ra.",
          "Describe what you and another person were doing when something unexpected happened.",
          "描述意外发生时你和另一个人正在做什么。",
        ],
        "Yesterday at seven I was reading while my brother was cooking. We were listening to music when our neighbor knocked on the door. She needed a flashlight. My brother found one, and I gave it to her. Then we continued our evening.",
        [35, 85],
        [
          [
            "Hai hoạt động nền và một sự kiện rõ.",
            "Give two clear background actions and an event.",
            "两个背景动作和一个事件清楚。",
          ],
          [
            "Giữ nhất quán mốc quá khứ.",
            "Keep the past reference consistent.",
            "过去时间一致。",
          ],
          [
            "Ngắt trước sự kiện để người nghe theo kịp.",
            "Pause before the interruption for clarity.",
            "插入事件前停顿，便于理解。",
          ],
        ],
      ),
    ],
    review: [
      [
        "Gạch riêng động từ nền và động từ sự kiện trong đoạn.",
        "Mark background verbs separately from event verbs.",
        "分别标记背景动词与事件动词。",
      ],
      [
        "Thay sự cố mất điện bằng một cuộc gọi và kể lại.",
        "Replace the outage with a phone call and retell the event.",
        "把停电换成电话并复述。",
      ],
    ],
  },
  {
    title: ["Kế hoạch cho cuối tuần", "Plans for the weekend", "周末计划"],
    text: "Our club is going to visit the science museum on Saturday. We chose the date and bought the tickets yesterday. Maya is meeting the group outside the station at nine. Ben is going to bring snacks, and Linh is going to bring a map. Sam: What are we going to see first? Maya: The room about space. Our guided visit starts at ten. Mai: The weather report says rain. I am going to take an umbrella. Ben: I do not have one. Mai: I will bring an extra umbrella for you. Sam: We need someone to call Rosa. Linh: I will call her now. On Sunday, most of us are going to rest at home. We have plans for Saturday, but Sunday afternoon is still open. We can decide later if we want another activity.",
    translation: [
      "Câu lạc bộ chúng tôi định thăm bảo tàng khoa học vào thứ Bảy. Hôm qua chúng tôi chọn ngày và mua vé. Maya sẽ gặp nhóm bên ngoài nhà ga lúc chín giờ. Ben định mang đồ ăn nhẹ và Linh định mang bản đồ. Sam: Đầu tiên chúng ta sẽ xem gì? Maya: Phòng về không gian. Chuyến tham quan có hướng dẫn bắt đầu lúc mười giờ. Mai: Dự báo nói trời mưa. Tôi định mang ô. Ben: Tôi không có ô. Mai: Tôi sẽ mang thêm một chiếc cho bạn. Sam: Chúng ta cần ai đó gọi Rosa. Linh: Tôi sẽ gọi cô ấy ngay. Chủ nhật, phần lớn chúng tôi định nghỉ ở nhà. Chúng tôi có kế hoạch cho thứ Bảy nhưng chiều Chủ nhật vẫn chưa có hoạt động cố định. Chúng tôi có thể quyết định sau nếu muốn thêm hoạt động.",
      "我们俱乐部打算星期六参观科学博物馆。昨天我们选好日期、买了票。Maya将九点在车站外与大家见面。Ben打算带点心，Linh打算带地图。Sam：我们先看什么？Maya：关于太空的展厅。导览十点开始。Mai：天气预报说会下雨，我打算带伞。Ben：我没有伞。Mai：我会给你多带一把。Sam：我们需要有人打电话给Rosa。Linh：我现在就给她打。星期日我们大多数人打算在家休息。我们有星期六的计划，但星期日下午还没定活动。如果想再安排活动，可以以后决定。",
    ],
    explanation: [
      "Going to diễn tả ý định đã có; present continuous có thể diễn tả hẹn đã sắp xếp. Will thường dùng cho lời hứa/đề nghị quyết ngay trong tình huống này.",
      "Going to expresses an existing intention; present continuous can express an arrangement. Here, will marks offers or decisions made at the moment.",
      "going to表示已有意图，现在进行时可表示安排好的约定，此处will表达当场决定或主动承诺。",
    ],
    objectives: [
      [
        "Trình bày kế hoạch và cuộc hẹn đã sắp xếp.",
        "Explain intentions and arranged appointments.",
        "说明意图和已安排的约定。",
      ],
      [
        "Đề nghị giúp khi phát sinh nhu cầu.",
        "Offer help when a new need arises.",
        "出现新需要时主动提供帮助。",
      ],
    ],
    points: [
      point(
        [
          "Ý định và hẹn đã sắp xếp",
          "Intentions and arrangements",
          "意图和安排",
        ],
        [
          "Dùng be going to + nguyên mẫu cho ý định. Be + ing với giờ/ngày tương lai có thể nói cuộc hẹn cụ thể đã thu xếp.",
          "Use be going to plus a base verb for intentions. Be + ing with a future time can describe a specific arrangement.",
          "意图用be going to加原形，be加ing配未来时间可描述已安排的具体约定。",
        ],
        [
          [
            "We are going to visit the museum.",
            "Chúng tôi định thăm bảo tàng.",
            "我们打算参观博物馆。",
          ],
          [
            "Maya is meeting us at nine on Saturday.",
            "Maya hẹn gặp chúng tôi thứ Bảy lúc chín.",
            "Maya星期六九点与我们见面。",
          ],
        ],
      ),
      point(
        ["Quyết định lúc nói", "Decisions made now", "当场决定"],
        [
          "Will + nguyên mẫu có thể đáp lại nhu cầu bằng lời đề nghị hoặc hứa. Đừng coi will và going to luôn loại trừ nhau; ở đây chọn theo ý nghĩa giao tiếp.",
          "Will plus a base verb can respond to a need with an offer or promise. Will and going to can overlap; choose by communicative meaning here.",
          "will加原形可回应需求，提出帮助或承诺。will与going to并非绝不重叠，这里按交际意图选择。",
        ],
        [
          [
            "You need an umbrella? I will bring one.",
            "Bạn cần ô à? Tôi sẽ mang một cái.",
            "你需要伞吗？我会带一把。",
          ],
          [
            "I will call Rosa now.",
            "Tôi sẽ gọi Rosa ngay.",
            "我现在给Rosa打电话。",
          ],
        ],
      ),
    ],
    vocabulary: [
      ["museum", "bảo tàng", "a place displaying objects and ideas", "博物馆"],
      ["science", "khoa học", "the study of the natural world", "科学"],
      ["choose", "chọn", "to select from options", "选择"],
      ["date", "ngày hẹn", "a particular calendar day", "日期"],
      ["snack", "đồ ăn nhẹ", "a small amount of food", "点心"],
      ["guided visit", "tour có hướng dẫn", "a visit led by a guide", "导览"],
      ["space", "không gian vũ trụ", "the area beyond Earth", "太空"],
      [
        "weather report",
        "dự báo thời tiết",
        "information about expected weather",
        "天气预报",
      ],
      ["umbrella", "ô", "a cover carried against rain", "雨伞"],
      ["call", "gọi điện", "to contact by phone", "打电话"],
      ["rest", "nghỉ ngơi", "to stop activity and recover energy", "休息"],
      ["decide", "quyết định", "to make a choice", "决定"],
    ],
    questions: [
      choice(
        "Which part of Saturday is already arranged?",
        [
          "A meeting at nine outside the station",
          "A picnic without tickets",
          "A Sunday phone call",
        ],
        0,
        "The date, tickets and meeting are already fixed.",
      ),
      choice(
        "Why does Mai offer a second umbrella?",
        ["The museum sells umbrellas", "Ben has none", "Rosa is calling"],
        1,
        "She responds to Ben's newly stated need.",
      ),
      choice(
        "What remains undecided?",
        [
          "Saturday's destination",
          "The guided visit time",
          "Sunday afternoon's activity",
        ],
        2,
        "Sunday afternoon is still open.",
      ),
      choice(
        "We ___ visit the museum; we have the tickets.",
        ["are going to", "going to", "are go to"],
        0,
        "An existing plan uses are going to plus visit.",
      ),
      choice(
        "Someone needs to call Rosa. Choose an immediate offer.",
        ["I will call her now", "I called her yesterday", "I calls her now"],
        0,
        "Will can make an offer at the moment of speaking.",
      ),
      choice(
        "Which future arrangement is correctly formed?",
        [
          "Maya meeting us tomorrow",
          "Maya is meeting us tomorrow",
          "Maya is meet us tomorrow",
        ],
        1,
        "Use is plus meeting and a future time.",
      ),
      typing(
        "State a plan in full form: I / be going to / take / an umbrella.",
        "I am going to take an umbrella",
        "Use am going to followed by take.",
      ),
    ],
    pronunciation: [
      [
        "going to visit",
        "Luyện dạng rõ going to trước; dạng nói giảm có thể xuất hiện nhưng không cần viết theo âm nói.",
        "Practice clear going to first. Reduced speech forms exist, but do not spell the phrase by its casual sound.",
        "先练清楚的going to，口语可缩减，但书写不必按随意读音改拼。",
      ],
      [
        "I will bring an extra umbrella.",
        "Nhấn bring và umbrella là thông tin giúp đỡ; nối an extra nhẹ để không ngắt ý.",
        "Stress bring and umbrella as the offer's key information and link an extra lightly.",
        "重读帮助信息bring和umbrella，轻连an extra。",
      ],
    ],
    tasks: [
      task(
        "writing",
        [
          "Viết kế hoạch cuối tuần, một cuộc hẹn cụ thể và lời giúp khi bạn thiếu đồ.",
          "Write weekend intentions, one definite arrangement and an offer when a friend lacks something.",
          "写周末意图、一个具体约定和朋友缺物品时的帮助承诺。",
        ],
        "We are going to visit the city museum on Saturday. I am meeting Ana outside the station at nine thirty. We are going to take lunch because the cafe is small. Ana needs a map, so I will bring an extra copy. On Sunday I am going to rest at home. We can decide on another visit next week.",
        [50, 100],
        [
          [
            "Phân biệt kế hoạch có trước với lời đề nghị mới.",
            "Distinguish an existing plan from a new offer.",
            "区分已有计划与新提出的帮助。",
          ],
          [
            "Giữ be trong going to/ing.",
            "Retain be in going to/ing forms.",
            "going to和ing结构保留be。",
          ],
          [
            "Có ngày, giờ và nơi gặp đủ rõ.",
            "Give a clear meeting day, time and place.",
            "见面日期、时间和地点明确。",
          ],
        ],
      ),
      task(
        "speaking",
        [
          "Trao đổi kế hoạch với bạn và ứng đáp một nhu cầu bất ngờ.",
          "Discuss plans with a friend and respond to an unexpected need.",
          "和朋友讨论计划并回应意外需求。",
        ],
        "What are you going to do on Saturday? I am going to visit the museum. I am meeting Sam at nine. Do you have a map? No, I do not. I will bring one for you. Great. I will bring some snacks for both of us.",
        [35, 85],
        [
          [
            "Hỏi được ý định của người khác.",
            "Ask about the other person's intention.",
            "询问对方意图。",
          ],
          [
            "Lời giúp phù hợp với nhu cầu.",
            "The offer responds to the stated need.",
            "帮助回应具体需要。",
          ],
          [
            "Mốc thời gian nghe rõ.",
            "Time references are clear.",
            "时间信息清楚。",
          ],
        ],
      ),
    ],
    review: [
      [
        "Gắn nhãn ý định, cuộc hẹn và quyết định ngay trong đoạn.",
        "Label intentions, arrangements and immediate decisions in the passage.",
        "在文章中标注意图、安排和当场决定。",
      ],
      [
        "Viết cùng một nhu cầu rồi hai lời giúp khác nhau.",
        "Write one need and two different offers of help.",
        "写一个需要和两种不同帮助。",
      ],
    ],
  },
  {
    title: ["Chọn nơi ở cho chuyến đi", "Choosing a place to stay", "选择住宿"],
    text: "Rosa and Linh are comparing two places for a weekend trip. In their practice travel leaflet, River House costs forty dollars a night, and Hill Lodge costs fifty-five. River House is cheaper and closer to the station, but its rooms are smaller. Hill Lodge has larger rooms and a quieter garden. Rosa: I think a quiet room is more important than a large breakfast. Linh: I agree, but we have a small budget. River House is the least expensive choice. Rosa: Is the station area noisy at night? Linh: The leaflet says the rooms at the back are quieter than the rooms facing the street. Rosa: Then a back room at River House is our best option. Linh: Let's ask whether one is available. Their choice matches both their budget and their need for quiet.",
    translation: [
      "Rosa và Linh đang so sánh hai chỗ ở cho chuyến đi cuối tuần. Trong tờ giới thiệu du lịch dùng để luyện tập, River House giá bốn mươi đô la một đêm và Hill Lodge giá năm mươi lăm. River House rẻ hơn, gần nhà ga hơn nhưng phòng nhỏ hơn. Hill Lodge có phòng lớn hơn và vườn yên tĩnh hơn. Rosa: Tôi nghĩ phòng yên tĩnh quan trọng hơn bữa sáng thịnh soạn. Linh: Tôi đồng ý, nhưng ngân sách chúng ta ít. River House là lựa chọn ít tốn kém nhất. Rosa: Khu nhà ga có ồn ban đêm không? Linh: Tờ giới thiệu nói phòng phía sau yên tĩnh hơn phòng hướng ra đường. Rosa: Vậy phòng phía sau ở River House là lựa chọn tốt nhất. Linh: Hãy hỏi xem còn phòng không. Lựa chọn của họ đáp ứng cả ngân sách và nhu cầu yên tĩnh.",
      "Rosa和Linh正在比较周末旅行的两个住宿地点。在练习用旅游宣传页中，River House每晚四十美元，Hill Lodge五十五美元。River House更便宜，离车站更近，但房间更小。Hill Lodge房间更大，花园更安静。Rosa：我认为安静的房间比丰盛早餐更重要。Linh：同意，但我们的预算少。River House是最便宜的选择。Rosa：车站一带晚上吵吗？Linh：宣传页说后面的房间比临街房间安静。Rosa：那River House后面的房间就是我们的最佳选择。Linh：问问有没有空房吧。他们的选择既符合预算，又满足安静的需要。",
    ],
    explanation: [
      "Dùng so sánh hơn để so hai lựa chọn, so sánh nhất để chọn trong nhóm; luôn nói tiêu chí và bằng chứng.",
      "Use comparatives to compare options and superlatives to select within a group. State your criterion and evidence.",
      "比较选择用比较级，在一组中选择用最高级，并说明标准与依据。",
    ],
    objectives: [
      [
        "So sánh hai lựa chọn theo giá, kích thước và vị trí.",
        "Compare two options by cost, size and location.",
        "按价格、大小和位置比较两个选择。",
      ],
      [
        "Chọn phương án và giải thích tiêu chí quan trọng nhất.",
        "Choose an option and explain the most important criterion.",
        "选择方案并解释最重要标准。",
      ],
    ],
    points: [
      point(
        ["So sánh hơn", "Comparatives", "比较级"],
        [
          "Tính từ ngắn thường dùng er + than; nhiều tính từ dài dùng more + tính từ. Good chuyển thành better; không dùng more better.",
          "Short adjectives often take er + than; many longer adjectives use more. Good becomes better, not more better.",
          "短形容词常用er加than，多数长形容词用more。good变better，不用more better。",
        ],
        [
          [
            "River House is cheaper than Hill Lodge.",
            "River House rẻ hơn Hill Lodge.",
            "River House比Hill Lodge便宜。",
          ],
          [
            "Quiet is more important than a large breakfast.",
            "Yên tĩnh quan trọng hơn bữa sáng lớn.",
            "安静比丰盛早餐更重要。",
          ],
        ],
      ),
      point(
        [
          "So sánh nhất và tiêu chí",
          "Superlatives and criteria",
          "最高级与标准",
        ],
        [
          "Dùng the + est hoặc the most để nói mức cao nhất trong nhóm; the least nói mức thấp nhất. Best là dạng bất quy tắc của good.",
          "Use the + est or the most for the highest degree in a group; the least expresses the lowest degree. Best is the irregular superlative of good.",
          "组内最高程度用the加est或the most，最低程度用the least，good最高级是不规则best。",
        ],
        [
          [
            "This is the cheapest room in the leaflet.",
            "Đây là phòng rẻ nhất trong tờ quảng cáo.",
            "这是宣传单里最便宜的房间。",
          ],
          [
            "A back room is our best option.",
            "Phòng phía sau là lựa chọn tốt nhất của chúng tôi.",
            "后部房间是我们的最佳选择。",
          ],
        ],
      ),
    ],
    vocabulary: [
      ["compare", "so sánh", "to examine similarities and differences", "比较"],
      [
        "leaflet",
        "tờ quảng cáo",
        "a small printed information sheet",
        "宣传单",
      ],
      ["cost", "có giá", "to have a price", "价格为"],
      ["cheap", "rẻ", "low in price", "便宜的"],
      ["close", "gần", "at a short distance", "近的"],
      ["large", "lớn", "big in size", "大的"],
      ["important", "quan trọng", "mattering a lot", "重要的"],
      ["budget", "ngân sách", "the money available to spend", "预算"],
      ["expensive", "đắt", "high in price", "贵的"],
      ["face", "hướng về", "to look toward", "朝向"],
      ["option", "lựa chọn", "one possible choice", "选项"],
      ["available", "còn/sẵn có", "ready or free to use", "可用的"],
    ],
    questions: [
      choice(
        "Which choice best meets both stated needs?",
        [
          "A street-facing room at Hill Lodge",
          "A back room at River House",
          "Any room with the largest breakfast",
        ],
        1,
        "A back room combines a lower price with more quiet.",
      ),
      choice(
        "How much more does Hill Lodge cost per night in the practice leaflet?",
        ["Fifteen dollars", "Forty dollars", "Ninety-five dollars"],
        0,
        "Fifty-five minus forty is fifteen.",
      ),
      choice(
        "What must they confirm before treating the room as booked?",
        [
          "Whether the garden has flowers",
          "Whether the train is new",
          "Whether the back room is available",
        ],
        2,
        "A preference is not proof of room availability.",
      ),
      choice(
        "Choose a correct comparison.",
        ["more cheaper", "cheaper than", "cheapest than"],
        1,
        "Use cheaper than, without extra more.",
      ),
      choice(
        "Quiet is ___ than a large breakfast for Rosa.",
        ["importantest", "more important", "most important"],
        1,
        "The comparative is more important.",
      ),
      choice(
        "Which is a correct superlative?",
        ["our goodest option", "our most better option", "our best option"],
        2,
        "Good has the irregular forms better and best.",
      ),
      typing(
        "Combine: Room A is quiet. Room B is less quiet. Use quieter than.",
        "Room A is quieter than Room B",
        "Use the comparative plus than.",
      ),
    ],
    pronunciation: [
      [
        "cheaper than",
        "Than có thể đọc nhẹ /ðən/; nhấn cheaper để làm nổi tiêu chí, không bỏ than.",
        "Than can be weak /ðən/; stress cheaper to highlight the comparison without losing than.",
        "than可轻读/ðən/，重读cheaper突出比较，但不省略than。",
      ],
      [
        "more important; the cheapest",
        "Nhấn âm giữa của important; đọc rõ phần so sánh more hoặc đuôi est.",
        "Stress the middle syllable of important and make more or the est ending clear.",
        "important重读中间音节，more或est结尾清楚。",
      ],
    ],
    tasks: [
      task(
        "writing",
        [
          "So sánh hai lựa chọn tưởng tượng và chọn một; nêu ba tiêu chí cùng một thông tin cần hỏi lại.",
          "Compare two invented options and choose one using three criteria and one fact still to check.",
          "比较两个虚构选择，用三个标准选一个，并说明仍需确认的信息。",
        ],
        "Cafe A is cheaper than Cafe B and closer to our school. Cafe B is larger, but it is noisier in the afternoon. A quiet place is more important than a big menu for our study group. Cafe A is our best option. However, we need to ask whether a table for six people is available on Saturday.",
        [50, 100],
        [
          [
            "So sánh cùng tiêu chí, không chỉ nêu tính từ.",
            "Compare on shared criteria rather than listing adjectives.",
            "按共同标准比较，而非只列形容词。",
          ],
          [
            "Có comparative và superlative đúng.",
            "Use an accurate comparative and superlative.",
            "正确使用比较级和最高级。",
          ],
          [
            "Kết luận dựa trên nhu cầu được nói rõ.",
            "Base the conclusion on stated needs.",
            "结论依据明确需求。",
          ],
        ],
      ),
      task(
        "speaking",
        [
          "Trao đổi hai lựa chọn; đồng ý hoặc khác ý có lý do rồi chọn.",
          "Discuss two options, agree or disagree with a reason, then choose.",
          "讨论两个选项，有理由地同意或不同意，然后选择。",
        ],
        "River House is cheaper than Hill Lodge. Yes, but Hill Lodge is quieter. I think quiet is more important than a large room. What about a back room at River House? That is our best option if a room is available. Let's ask before we decide.",
        [40, 90],
        [
          [
            "Có phản hồi ý của bạn.",
            "Respond to your partner's point.",
            "回应同伴观点。",
          ],
          [
            "Nêu lý do và điều kiện chưa xác nhận.",
            "Give a reason and one unconfirmed condition.",
            "说明理由和未确认条件。",
          ],
          [
            "Nhấn tiêu chí so sánh, không chỉ tên nơi.",
            "Stress comparison criteria, not only place names.",
            "重读比较标准，不只读地名。",
          ],
        ],
      ),
    ],
    review: [
      [
        "Sửa more cheaper và most better, rồi đặt vào câu có nghĩa.",
        "Correct more cheaper and most better, then use them meaningfully.",
        "改正more cheaper和most better，再用于有意义句子。",
      ],
      [
        "Đổi ưu tiên từ yên tĩnh sang vị trí và xem lựa chọn thay đổi không.",
        "Change the priority from quiet to location and reconsider the choice.",
        "把优先项从安静换成位置，重新考虑选择。",
      ],
    ],
  },
  {
    title: [
      "Kinh nghiệm và ngày cụ thể",
      "Experiences and specific dates",
      "经历与具体日期",
    ],
    text: "The club is making a display about members' experiences. Linh has visited three museums, but she has never visited a science museum. Ben has cooked for a large group several times. He cooked for forty people last Saturday at the garden event. Mai: Have you ever made a short film, Sam? Sam: Yes, I have. I made one with my sister last summer. We filmed our neighborhood and showed it at school. Mai: Have you finished this year's film yet? Sam: No, I have not. I have already written the story, but I have not filmed it yet. Linh has just added her photo to the display. Maya asks everyone to include one experience and one clear past date. The display can show what people have done, while the dates explain when particular events happened.",
    translation: [
      "Câu lạc bộ đang làm bảng trưng bày về trải nghiệm của thành viên. Linh từng thăm ba bảo tàng nhưng chưa từng thăm bảo tàng khoa học. Ben đã nấu ăn cho nhóm đông nhiều lần. Thứ Bảy trước anh nấu cho bốn mươi người ở sự kiện khu vườn. Mai: Sam, bạn từng làm phim ngắn chưa? Sam: Rồi. Tôi làm một phim cùng chị tôi hè trước. Chúng tôi quay khu phố và chiếu ở trường. Mai: Bạn làm xong phim năm nay chưa? Sam: Chưa. Tôi đã viết xong câu chuyện nhưng chưa quay. Linh vừa thêm ảnh của mình vào bảng. Maya yêu cầu mỗi người thêm một trải nghiệm và một mốc ngày quá khứ rõ ràng. Bảng cho biết mọi người đã làm gì, còn ngày tháng giải thích sự việc cụ thể diễn ra khi nào.",
      "俱乐部正在制作展示板，介绍成员的经历。Linh参观过三家博物馆，但从未去过科学博物馆。Ben多次为大群人做饭。上星期六花园活动中，他为四十个人做了饭。Mai：Sam，你拍过短片吗？Sam：拍过。去年夏天我和姐姐拍了一部。我们拍了自己的社区，在学校放映。Mai：今年的片子完成了吗？Sam：还没有。我已经写好故事，但还没拍。Linh刚把自己的照片加到展示板上。Maya请每个人提供一项经历和一个明确的过去日期。展示板可以说明人们做过什么，日期则说明具体事件发生在什么时候。",
    ],
    explanation: [
      "Present perfect nối trải nghiệm/kết quả với hiện tại, không gắn mốc quá khứ đã kết thúc; past simple nêu việc ở ngày/giờ đã xác định.",
      "Present perfect connects experience or current results to now without a finished past date. Past simple locates an event in a specific finished time.",
      "现在完成时把经历或当前结果连接到现在，不搭配已结束的具体过去时间；一般过去时说明特定过去时段的事件。",
    ],
    objectives: [
      [
        "Hỏi và nêu trải nghiệm bằng have/has + phân từ.",
        "Ask about and describe experiences with have/has + participle.",
        "用have/has加过去分词询问并描述经历。",
      ],
      [
        "Chuyển sang quá khứ đơn để kể thời điểm cụ thể.",
        "Switch to past simple for a specific past occasion.",
        "具体过去时间改用一般过去时。",
      ],
    ],
    points: [
      point(
        [
          "Trải nghiệm và lần cụ thể",
          "Experience and specific occasion",
          "经历和具体场合",
        ],
        [
          "Have/has + visited/made/cooked nói trải nghiệm đến nay. Last Saturday/last summer chỉ thời gian đã kết thúc nên dùng quá khứ đơn trong mẫu này.",
          "Have/has + visited/made/cooked describes experience up to now. Last Saturday/last summer are finished times, so use past simple here.",
          "have/has加visited/made/cooked表示至今经历。last Saturday/last summer是已结束时间，此处用一般过去时。",
        ],
        [
          [
            "I have made a film. I made it last summer.",
            "Tôi từng làm phim. Tôi làm nó hè trước.",
            "我拍过电影，去年夏天拍的。",
          ],
          [
            "She has visited three museums.",
            "Cô ấy đã thăm ba bảo tàng.",
            "她参观过三家博物馆。",
          ],
        ],
      ),
      point(
        [
          "Ever, never, already, yet",
          "Ever, never, already, yet",
          "ever、never、already、yet",
        ],
        [
          "Ever hỏi trải nghiệm; never nói chưa từng. Already thường trước phân từ; yet thường cuối câu hỏi/phủ định về việc chờ hoàn thành.",
          "Ever asks about experience; never means at no time. Already often precedes the participle; yet usually ends questions/negatives about expected completion.",
          "ever询问经历，never表示从未。already常在分词前，yet通常在询问或否定预期完成事项的句末。",
        ],
        [
          [
            "Have you ever made a film?",
            "Bạn từng làm phim chưa?",
            "你曾经拍过电影吗？",
          ],
          [
            "I have already written it, but I have not filmed it yet.",
            "Tôi đã viết xong nhưng chưa quay.",
            "我已写好，但还没拍。",
          ],
        ],
      ),
    ],
    vocabulary: [
      [
        "experience",
        "trải nghiệm",
        "something you have done or encountered",
        "经历",
      ],
      ["display", "bảng trưng bày", "an arrangement for people to see", "展示"],
      ["several", "vài", "more than two but not many", "几个"],
      ["ever", "đã từng", "at any time up to now", "曾经"],
      ["never", "chưa từng", "at no time", "从未"],
      ["film", "quay phim/phim", "to record moving pictures", "拍摄或电影"],
      ["neighborhood", "khu phố", "the area around your home", "社区"],
      ["already", "đã rồi", "before now or the expected time", "已经"],
      [
        "yet",
        "chưa/đã chưa",
        "up to now in completion questions or negatives",
        "还或尚未",
      ],
      ["just", "vừa", "a very short time ago", "刚刚"],
      ["particular", "cụ thể", "one specific thing", "特定的"],
      ["happen", "xảy ra", "to take place", "发生"],
    ],
    questions: [
      choice(
        "What has Linh NOT experienced?",
        ["Any museum visit", "A science museum visit", "Adding a photo"],
        1,
        "She has visited museums but never a science museum.",
      ),
      choice(
        "What stage is Sam's new film at?",
        [
          "Story written, filming unfinished",
          "Already shown at school this year",
          "No story and no plan",
        ],
        0,
        "Already written contrasts with not filmed yet.",
      ),
      choice(
        "Why does Maya request dates as well as experiences?",
        [
          "Dates replace all descriptions",
          "No one remembers any experience",
          "Dates identify specific past occasions",
        ],
        2,
        "Experience says what; a specific date adds when.",
      ),
      choice(
        "Which fits last summer?",
        [
          "I have made a film last summer",
          "I made a film last summer",
          "I has made a film last summer",
        ],
        1,
        "Use past simple with a finished past time.",
      ),
      choice(
        "She ___ visited three museums.",
        ["have", "has", "did"],
        1,
        "She takes has before the participle.",
      ),
      choice(
        "Choose the neutral completion question.",
        [
          "Have you finished yet?",
          "Did you finished already?",
          "Has you finish never?",
        ],
        0,
        "Have + subject + finished, with yet at the end.",
      ),
      typing(
        "Use present perfect and full negative: I / not / finish / the film / yet.",
        "I have not finished the film yet",
        "Use have not plus the participle finished.",
      ),
    ],
    pronunciation: [
      [
        "have visited; has cooked",
        "Trợ động từ có thể nhẹ nhưng phải nghe được; không thêm ed thành âm tiết riêng sau cooked.",
        "Auxiliaries may be weak but should remain perceptible. Cooked does not add an extra syllable for ed.",
        "助动词可轻读但能辨认，cooked的ed不单独增加音节。",
      ],
      [
        "already; yet",
        "Nhấn already hoặc yet khi đối chiếu việc xong và chưa xong; giữ t cuối yet.",
        "Stress already or yet when contrasting completion and incompletion; retain the final t in yet.",
        "对比完成与未完成时重读already或yet，保留yet末尾t。",
      ],
    ],
    tasks: [
      task(
        "writing",
        [
          "Viết hồ sơ trải nghiệm: hai việc từng làm, một ngày cụ thể và việc chưa xong.",
          "Write an experience profile with two completed experiences, one specific date and an unfinished task.",
          "写经历简介，含两项经历、一个具体日期和一件未完成事项。",
        ],
        "I have helped at several club events, and I have made a short film with my brother. We made the film last summer and showed it at school in September. I have already written a story for a new film, but I have not filmed it yet. I have never made a film alone, so I want a partner this time.",
        [50, 100],
        [
          [
            "Mốc đã kết thúc dùng past simple.",
            "Use past simple for finished dates.",
            "结束的时间用一般过去时。",
          ],
          [
            "Present perfect giữ have/has và phân từ.",
            "Present perfect retains have/has and the participle.",
            "现在完成时保留have/has和分词。",
          ],
          [
            "Tách rõ trải nghiệm và tiến độ hiện tại.",
            "Separate experience from current progress.",
            "区分经历与当前进度。",
          ],
        ],
      ),
      task(
        "speaking",
        [
          "Hỏi Have you ever…?, rồi hỏi When và trả lời việc còn đang chờ.",
          "Ask Have you ever…?, follow with When, and discuss something still unfinished.",
          "先问Have you ever，再问When，并谈尚未完成的事项。",
        ],
        "Have you ever made a film? Yes, I have. When did you make it? Last summer, with my sister. Have you finished the new one yet? No, I have not. I have already written the story, but I have not filmed it yet.",
        [35, 85],
        [
          [
            "Đổi thì đúng khi hỏi thời điểm.",
            "Switch tense correctly when asking when.",
            "问具体时间时正确换时态。",
          ],
          [
            "Trả lời ngắn có have/did phù hợp.",
            "Use suitable have/did in short answers.",
            "简短回答恰当用have/did。",
          ],
          [
            "Nêu được việc đã xong và chưa xong.",
            "Identify finished and unfinished work.",
            "说明已完成和未完成的工作。",
          ],
        ],
      ),
    ],
    review: [
      [
        "Thêm last year vào một câu trải nghiệm và đổi thì cần thiết.",
        "Add last year to an experience sentence and change its tense appropriately.",
        "给经历句加last year并正确变时态。",
      ],
      [
        "Viết một cặp already/yet về việc thật bạn đang làm.",
        "Write an already/yet pair about your real current work.",
        "针对实际正在做的事写already/yet句子。",
      ],
    ],
  },
  {
    title: [
      "Quy tắc và lời khuyên ở xưởng",
      "Rules and advice at the workshop",
      "工作坊规则与建议",
    ],
    text: "The club has opened a workshop for making posters and small models. Before the first session, Maya explains the rules. Everyone must sign in, and visitors must not use the cutting machine without the instructor. Members have to return tools to the shelf before leaving. They do not have to bring their own paper because the club provides it. Linh asks, 'Should I finish my whole poster today?' Maya says, 'You do not have to. You should plan the layout first and ask for help if a step is unclear.' Ben has a large cardboard model. He should work at the bigger table so other people have enough space. The rules are written beside the entrance. Sam reads them aloud and checks the difference between an optional action and something that is forbidden.",
    translation: [
      "Câu lạc bộ đã mở xưởng làm áp phích và mô hình nhỏ. Trước buổi đầu, Maya giải thích quy tắc. Mọi người phải ghi tên, khách không được dùng máy cắt nếu không có người hướng dẫn. Thành viên phải trả dụng cụ lên kệ trước khi rời đi. Họ không phải mang giấy riêng vì câu lạc bộ cung cấp. Linh hỏi: Em nên làm xong cả áp phích hôm nay không? Maya nói: Em không bắt buộc. Em nên lên bố cục trước và hỏi nếu có bước chưa rõ. Ben có mô hình bìa cứng lớn. Anh nên làm ở bàn lớn hơn để những người khác đủ chỗ. Quy tắc được viết cạnh lối vào. Sam đọc to và kiểm tra sự khác nhau giữa hành động tùy chọn và việc bị cấm.",
      "俱乐部开了一个制作海报和小模型的工作坊。第一次活动前，Maya解释规则。每个人必须签到，没有指导员陪同时访客不得使用切割机。成员离开前必须把工具归还到架子上。他们不必自带纸，因为俱乐部提供。Linh问：我应该今天做完整张海报吗？Maya说：不必。你应该先规划版面，哪一步不清楚就求助。Ben有一个大纸板模型。他应该在较大的桌子上工作，让别人有足够空间。规则写在入口旁。Sam大声朗读，并核对可选行为与禁止行为的区别。",
    ],
    explanation: [
      "Must/have to nêu yêu cầu; must not là cấm, do not have to là không bắt buộc. Should đưa lời khuyên, không thay quy tắc.",
      "Must/have to state requirements. Must not prohibits; do not have to removes a requirement. Should offers advice rather than replacing a rule.",
      "must/have to表示要求，must not表示禁止，do not have to表示不必，should是建议而非替代规则。",
    ],
    objectives: [
      [
        "Phân biệt bắt buộc, không bắt buộc và cấm.",
        "Distinguish required, optional and prohibited actions.",
        "区分必须、可选和禁止行为。",
      ],
      [
        "Đưa lời khuyên phù hợp tình huống.",
        "Offer situation-appropriate advice.",
        "提供符合情境的建议。",
      ],
    ],
    points: [
      point(
        ["Yêu cầu và cấm", "Requirements and prohibition", "要求与禁止"],
        [
          "Must + nguyên mẫu nêu quy tắc; have to có thay đổi theo chủ ngữ. Must not nói không được làm, khác hẳn không cần làm.",
          "Must + base verb expresses a rule; have to varies with the subject. Must not means prohibited, not merely unnecessary.",
          "must加原形表示规则，have to随主语变化。must not是禁止，不是没必要。",
        ],
        [
          [
            "You must sign in. She has to return the tools.",
            "Bạn phải ghi tên. Cô ấy phải trả dụng cụ.",
            "你必须签到，她必须归还工具。",
          ],
          [
            "Visitors must not use the machine alone.",
            "Khách không được tự dùng máy.",
            "访客不得独自使用机器。",
          ],
        ],
      ),
      point(
        [
          "Tùy chọn và lời khuyên",
          "Optional actions and advice",
          "可选行为与建议",
        ],
        [
          "Do not have to cho phép không làm nhưng không cấm làm. Should/should not nêu điều nên/không nên làm; theo sau là nguyên mẫu.",
          "Do not have to means an action is optional, not forbidden. Should/should not gives advice and takes a base verb.",
          "do not have to表示可选而非禁止，should/should not表示建议，后接原形。",
        ],
        [
          [
            "You do not have to bring paper.",
            "Bạn không cần mang giấy.",
            "你不必带纸。",
          ],
          [
            "You should plan the layout first.",
            "Bạn nên lên bố cục trước.",
            "你应该先规划版面。",
          ],
        ],
      ),
    ],
    vocabulary: [
      [
        "workshop",
        "xưởng/buổi thực hành",
        "a place or session for practical work",
        "工作坊",
      ],
      ["model", "mô hình", "a small representation of something", "模型"],
      ["session", "buổi", "a period of organized activity", "一次活动"],
      ["rule", "quy tắc", "an instruction governing behavior", "规则"],
      ["sign in", "ghi tên vào", "to record your arrival", "签到"],
      [
        "instructor",
        "người hướng dẫn",
        "a person teaching practical skills",
        "指导员",
      ],
      ["tool", "dụng cụ", "equipment for doing a job", "工具"],
      ["provide", "cung cấp", "to make something available", "提供"],
      ["layout", "bố cục", "the arrangement of parts", "版面"],
      ["unclear", "chưa rõ", "not easy to understand", "不清楚的"],
      ["optional", "tùy chọn", "not required", "可选的"],
      ["forbidden", "bị cấm", "not allowed", "禁止的"],
    ],
    questions: [
      choice(
        "What is forbidden without an instructor?",
        ["Bringing paper", "Planning a layout", "Using the cutting machine"],
        2,
        "The rule prohibits unsupervised use.",
      ),
      choice(
        "Can Linh finish the poster on another day?",
        [
          "Yes, completion today is not required",
          "No, she must finish today",
          "Only if she brings paper",
        ],
        0,
        "You do not have to means no requirement today.",
      ),
      choice(
        "Why should Ben use the larger table?",
        [
          "To avoid signing in",
          "To leave enough space for others",
          "To hide his model",
        ],
        1,
        "The advice considers shared space.",
      ),
      choice(
        "You must not use the machine alone means:",
        ["It is optional", "It is prohibited", "It is recommended"],
        1,
        "Must not expresses prohibition.",
      ),
      choice(
        "She ___ return the tools.",
        ["have to", "has to", "musts"],
        1,
        "With she, use has to; must never takes s.",
      ),
      choice(
        "Which is advice rather than a rule?",
        [
          "You should plan first",
          "You must sign in",
          "You must not use it alone",
        ],
        0,
        "Should expresses a recommendation.",
      ),
      typing(
        "Say bringing paper is optional. Use the full form: You / not / have to / bring / paper.",
        "You do not have to bring paper",
        "Do not have to means optional, not forbidden.",
      ),
    ],
    pronunciation: [
      [
        "must; must not",
        "Nhấn not khi phân biệt được phép và bị cấm. Giữ cụm rõ, không làm not biến mất do đọc nhanh.",
        "Stress not when distinguishing permission from prohibition. Do not lose not through fast speech.",
        "区分允许和禁止时重读not，不要快读漏掉它。",
      ],
      [
        "should; tools",
        "Should không phát âm chữ l; tools có /l/ cuối trước z. Chú ý khác biệt để người nghe hiểu.",
        "The l in should is silent; tools has a final /l/ before z. Keep this contrast understandable.",
        "should的l不发音，tools的l在z前发音，注意区别。",
      ],
    ],
    tasks: [
      task(
        "writing",
        [
          "Viết hướng dẫn cho thành viên mới: hai yêu cầu, một cấm, một tùy chọn và một lời khuyên.",
          "Write a new-member guide with two requirements, one prohibition, one optional action and advice.",
          "给新成员写指南，含两个要求、一个禁止、一个可选行为和一个建议。",
        ],
        "Welcome to our workshop. You must sign in at the entrance, and you have to return tools before leaving. You must not use the cutting machine without the instructor. You do not have to bring paper because we provide it. You should plan your project before starting. If a step is unclear, please ask the instructor for help.",
        [50, 100],
        [
          [
            "Cấm và không bắt buộc không bị lẫn.",
            "Do not confuse prohibition with optional action.",
            "不混淆禁止与可选行为。",
          ],
          [
            "Mỗi quy tắc gắn hành động cụ thể.",
            "Each rule identifies a specific action.",
            "每条规则说明具体行动。",
          ],
          [
            "Lời khuyên hỗ trợ việc thực hiện.",
            "Advice helps the member carry out the work.",
            "建议帮助成员完成工作。",
          ],
        ],
      ),
      task(
        "speaking",
        [
          "Giải thích ba loại chỉ dẫn cho bạn mới và trả lời câu hỏi phải mang gì.",
          "Explain three kinds of instruction to a newcomer and answer what they need to bring.",
          "向新成员说明三种指示并回答需带什么。",
        ],
        "Do I have to bring paper? No, you do not. The club provides it. You must sign in, and you must not use the cutting machine alone. You should plan your poster first. Do I have to finish today? No, you can continue next week.",
        [35, 85],
        [
          [
            "Phản hồi đúng nghĩa câu hỏi have to.",
            "Answer have to questions with the intended meaning.",
            "正确理解并回答have to问题。",
          ],
          [
            "Nêu rõ ít nhất một việc bị cấm.",
            "State at least one prohibition clearly.",
            "明确说明至少一个禁止事项。",
          ],
          [
            "Nhấn phủ định khi nó đổi nghĩa.",
            "Stress negatives when they change the meaning.",
            "否定改变意义时重读。",
          ],
        ],
      ),
    ],
    review: [
      [
        "Đổi must not thành do not have to và giải thích vì sao nghĩa đổi.",
        "Replace must not with do not have to and explain the changed meaning.",
        "把must not换为do not have to并解释意义变化。",
      ],
      [
        "Phân loại ba quy tắc ở nơi bạn học hoặc làm.",
        "Classify three instructions from your study or work setting.",
        "分类你学习或工作场所的三条指示。",
      ],
    ],
  },
  {
    title: [
      "Đủ đồ cho buổi chiếu phim",
      "Enough for film night",
      "电影之夜用品够吗",
    ],
    text: "The club is preparing a film night for eighteen guests. Ben checks the supplies with Linh. They have twelve chairs, so there are not enough seats yet. Sam can bring six more from the next room. There is plenty of water, but only a little juice remains. Ben thinks they need a few bottles of juice, not a large box. Linh: We also have too many paper cups. We can save the extra ones for another event. Ben: Is there enough food? Linh: Yes. Mai made twenty sandwiches, and Rosa brought some fruit. There is not much space beside the screen, so we should move the snack table toward the door. Before the guests arrive, they count the chairs again and check that people can walk between the rows. Enough supplies matter, but a clear room matters too.",
    translation: [
      "Câu lạc bộ đang chuẩn bị buổi chiếu phim cho mười tám khách. Ben kiểm tra vật dụng cùng Linh. Họ có mười hai ghế nên vẫn chưa đủ chỗ ngồi. Sam có thể mang thêm sáu ghế từ phòng bên. Nước uống nhiều nhưng chỉ còn ít nước trái cây. Ben nghĩ họ cần vài chai nước trái cây chứ không cả thùng lớn. Linh: Chúng ta cũng có quá nhiều cốc giấy. Có thể giữ số dư cho sự kiện khác. Ben: Đồ ăn đủ không? Linh: Đủ. Mai làm hai mươi bánh kẹp và Rosa mang trái cây. Cạnh màn hình không có nhiều chỗ nên chúng ta nên dời bàn đồ ăn về phía cửa. Trước khi khách đến, họ đếm ghế lần nữa và kiểm tra mọi người có thể đi giữa các hàng. Đủ vật dụng là quan trọng nhưng phòng thông thoáng cũng quan trọng.",
      "俱乐部在为十八位客人准备电影之夜。Ben和Linh一起检查用品。他们有十二把椅子，所以座位还不够。Sam可以从隔壁搬来六把。水很多，但果汁只剩一点。Ben觉得需要几瓶果汁，不用买一大箱。Linh：我们的纸杯也太多了，可以把多余的留给下次活动。Ben：食物够吗？Linh：够。Mai做了二十个三明治，Rosa带了些水果。屏幕旁空间不多，应该把点心桌移向门口。客人到来前，他们又数了一遍椅子，并检查人能不能在各排之间走动。用品足够很重要，房间通畅也很重要。",
    ],
    explanation: [
      "A few dùng với số nhiều đếm được, a little với không đếm được. Enough nghĩa đủ cho mục đích; too many/much nghĩa vượt mức phù hợp.",
      "Use a few with plural count nouns and a little with uncount nouns. Enough means sufficient for a purpose; too many/much means excessive.",
      "a few用于可数复数，a little用于不可数。enough表示满足用途，too many/much表示过多。",
    ],
    objectives: [
      [
        "Mô tả lượng ít, đủ và quá nhiều.",
        "Describe small, sufficient and excessive quantities.",
        "描述少量、足够和过多。",
      ],
      [
        "Đề xuất chỉnh đồ dùng theo số người và không gian.",
        "Adjust supplies to group size and available space.",
        "根据人数与空间调整用品。",
      ],
    ],
    points: [
      point(
        [
          "Few/little và a few/a little",
          "Few/little and a few/a little",
          "few/little与a few/a little",
        ],
        [
          "A few/a little nhấn vẫn có một ít; few/little không có a thường nhấn ít đến mức thiếu. Dùng few với chai/ghế, little với nước/chỗ.",
          "A few/a little emphasizes some remaining quantity. Few/little without a often emphasizes a shortage. Use few for bottles/chairs and little for water/space.",
          "a few/a little强调仍有一些，不带a的few/little常强调不足。瓶和椅子用few，水和空间用little。",
        ],
        [
          [
            "We have a few bottles of juice.",
            "Chúng ta có vài chai nước trái cây.",
            "我们有几瓶果汁。",
          ],
          [
            "There is only a little space by the screen.",
            "Chỉ có ít chỗ cạnh màn hình.",
            "屏幕旁只有一点空间。",
          ],
        ],
      ),
      point(
        ["Enough và too", "Enough and too", "enough和too"],
        [
          "Enough đứng trước danh từ, sau tính từ. Too many dùng với số nhiều đếm được; too much với không đếm được. Too không đơn thuần nghĩa rất.",
          "Enough goes before nouns and after adjectives. Too many takes plural count nouns; too much takes uncount nouns. Too means excessive, not simply very.",
          "enough在名词前、形容词后。too many接可数复数，too much接不可数。too表示过度，而非仅仅很。",
        ],
        [
          [
            "We do not have enough chairs.",
            "Chúng ta chưa đủ ghế.",
            "我们椅子不够。",
          ],
          [
            "This table is big enough, but there are too many cups.",
            "Bàn đủ lớn nhưng có quá nhiều cốc.",
            "桌子够大，但杯子太多。",
          ],
        ],
      ),
    ],
    vocabulary: [
      ["supply", "đồ dự trữ", "something available for use", "用品"],
      ["guest", "khách", "an invited person", "客人"],
      ["seat", "chỗ ngồi", "a place to sit", "座位"],
      ["remain", "còn lại", "to still be present", "剩余"],
      ["juice", "nước trái cây", "a drink from fruit", "果汁"],
      ["plenty of", "nhiều/đủ dồi dào", "more than enough", "充足的"],
      ["a few", "một vài", "a small positive number", "几个"],
      ["a little", "một ít", "a small positive amount", "一点"],
      ["enough", "đủ", "sufficient for a purpose", "足够"],
      ["save", "để dành", "to keep for later", "留存"],
      ["screen", "màn hình", "a surface showing images", "屏幕"],
      ["toward", "về phía", "in the direction of", "朝向"],
    ],
    questions: [
      choice(
        "How many additional chairs are required?",
        ["Four", "Six", "Eighteen"],
        1,
        "Eighteen guests minus twelve chairs requires six more.",
      ),
      choice(
        "Which item is already excessive?",
        ["Paper cups", "Juice", "Chairs"],
        0,
        "They have too many cups, but need chairs and some juice.",
      ),
      choice(
        "Why should the snack table move?",
        [
          "There is no fruit",
          "The door is locked",
          "Space by the screen is limited",
        ],
        2,
        "The move creates a clearer room and walking space.",
      ),
      choice(
        "We need ___ bottles of juice.",
        ["a little", "a few", "much"],
        1,
        "Bottles is plural and countable.",
      ),
      choice(
        "Which expression correctly describes insufficient seating?",
        ["not enough chairs", "not chairs enough", "not enough chair"],
        0,
        "Enough comes before plural chairs.",
      ),
      choice(
        "Choose the correct adjective pattern.",
        ["enough big", "too many big", "big enough"],
        2,
        "Enough follows the adjective big.",
      ),
      typing(
        "Say the number of cups is excessive: There / be / too many / cup.",
        "There are too many cups",
        "Use are, too many and plural cups.",
      ),
    ],
    pronunciation: [
      [
        "a few; a little",
        "A có thể đọc nhẹ /ə/, nhưng giữ nó vì few và a few khác sắc thái.",
        "A may be weak /ə/, but retain it because few and a few differ in meaning.",
        "a可轻读/ə/，但要保留，因为few和a few意义不同。",
      ],
      [
        "enough chairs; big enough",
        "Enough nhấn âm thứ hai; giữ f cuối trước chairs để cụm rõ.",
        "Enough stresses its second syllable. Keep the final f perceptible before chairs.",
        "enough重读第二音节，chairs前保留末尾f。",
      ],
    ],
    tasks: [
      task(
        "writing",
        [
          "Viết ghi chú chuẩn bị cho 12 người, nêu một món thiếu, một món dư và hai chỉnh sửa.",
          "Write a preparation note for twelve people with a shortage, an excess and two adjustments.",
          "为十二人写准备便条，含一项不足、一项过多和两项调整。",
        ],
        "We are expecting twelve people for film night. We have only eight chairs, so we need four more. There is plenty of water, but only a little juice. Please bring a few bottles. We have too many paper cups, so we can save half for next week. The room is big enough if we move the snack table away from the screen.",
        [50, 100],
        [
          [
            "Số lượng khớp số người.",
            "Quantities match the group size.",
            "数量与人数一致。",
          ],
          [
            "Few/little và many/much khớp loại danh từ.",
            "Match few/little and many/much to noun types.",
            "few/little和many/much与名词类型一致。",
          ],
          [
            "Chỉnh sửa giải quyết đúng vấn đề.",
            "Adjustments address the actual problems.",
            "调整解决实际问题。",
          ],
        ],
      ),
      task(
        "speaking",
        [
          "Kiểm đồ cùng bạn: hỏi có đủ không, nêu thiếu/dư và thống nhất cách xử lý.",
          "Check supplies with a partner: ask whether there is enough, identify shortage/excess and agree on action.",
          "与伙伴检查用品，问是否足够、说明不足或过多并商定处理。",
        ],
        "Do we have enough chairs? No, we need six more. Is there much juice? Only a little remains, so we need a few bottles. We have too many cups. Let's keep the extra ones for next week and move the table so everyone has enough space.",
        [35, 85],
        [
          [
            "Có câu hỏi và câu trả lời lượng.",
            "Include quantity questions and answers.",
            "包括数量问答。",
          ],
          [
            "Phân biệt ít nhưng có với không đủ.",
            "Distinguish a small amount from a shortage.",
            "区分少量与不足。",
          ],
          [
            "Nêu ít nhất một hành động giải quyết.",
            "Agree on at least one corrective action.",
            "商定至少一项解决行动。",
          ],
        ],
      ),
    ],
    review: [
      [
        "So sánh a little time và little time bằng hai ngữ cảnh.",
        "Contrast a little time and little time in two contexts.",
        "用两个情境对比a little time和little time。",
      ],
      [
        "Thay số khách thành 20 và cập nhật lượng ghế cần.",
        "Change the guest count to twenty and update the chair requirement.",
        "把客人数改为二十并更新所需椅子。",
      ],
    ],
  },
  {
    title: [
      "Đổi lịch hẹn khi đi tàu",
      "Changing an appointment while traveling",
      "旅行中更改预约",
    ],
    text: "Rosa has an appointment at a bicycle workshop in another town on Tuesday. Her appointment is at ten thirty, but the practice train timetable has changed. The first train now leaves at nine fifteen and arrives at ten five. From the station, the workshop is fifteen minutes away by bus. Rosa does not want to hurry or arrive late, so she calls the workshop. Rosa: Can I change my appointment to eleven thirty? Clerk: Yes, that time is available. Please arrive ten minutes early. Rosa: Do I need to bring my booking email? Clerk: Yes, please show it at the desk. Rosa writes down the new time and checks the return train. She plans to leave the workshop after lunch. Before ending the call, she repeats the day, time and location. The clerk confirms them, and Rosa thanks her.",
    translation: [
      "Rosa có cuộc hẹn ở một xưởng xe đạp tại thị trấn khác vào thứ Ba. Hẹn lúc mười giờ ba mươi nhưng lịch tàu dùng để luyện tập đã đổi. Chuyến đầu giờ khởi hành lúc chín giờ mười lăm và đến lúc mười giờ năm. Từ nhà ga đến xưởng mất mười lăm phút đi xe buýt. Rosa không muốn vội hay đến muộn nên gọi xưởng. Rosa: Tôi đổi hẹn sang mười một giờ ba mươi được không? Nhân viên: Được, giờ đó còn trống. Vui lòng đến sớm mười phút. Rosa: Tôi cần mang email đặt hẹn không? Nhân viên: Có, vui lòng xuất trình ở quầy. Rosa ghi giờ mới và kiểm tra tàu về. Cô dự định rời xưởng sau bữa trưa. Trước khi kết thúc cuộc gọi, cô nhắc lại ngày, giờ và địa điểm. Nhân viên xác nhận, Rosa cảm ơn.",
      "Rosa星期二约好去另一个镇的自行车维修店。预约时间是十点半，但练习用火车时刻表变了。首班车现在九点十五分出发，十点零五分到。从车站坐公交到维修店要十五分钟。Rosa不想赶路或迟到，于是打电话给店里。Rosa：我可以改约十一点半吗？工作人员：可以，那个时间有空。请早到十分钟。Rosa：需要带预约邮件吗？工作人员：需要，请在柜台出示。Rosa记下新时间，查看返程火车。她计划午饭后离开维修店。挂电话前，她重复日期、时间和地点。工作人员确认，Rosa道谢。",
    ],
    explanation: [
      "Giao tiếp dịch vụ cần nêu lịch hiện tại, yêu cầu đổi và xác nhận lại; thời gian di chuyển khác với giờ hẹn.",
      "Service communication needs the existing arrangement, requested change and confirmation. Travel duration differs from appointment time.",
      "服务沟通需说明原安排、变更请求并确认。旅行时长与预约时间不同。",
    ],
    objectives: [
      [
        "Đọc lịch di chuyển và tính giờ đến thực tế.",
        "Read a travel schedule and work out practical arrival time.",
        "读取交通时刻并计算实际到达时间。",
      ],
      [
        "Đổi lịch hẹn và xác nhận yêu cầu mang theo.",
        "Reschedule an appointment and confirm required documents.",
        "更改预约并确认所需文件。",
      ],
    ],
    points: [
      point(
        ["Giờ hẹn và độ dài", "Clock times and duration", "时刻与时长"],
        [
          "At nêu giờ cụ thể; from…to… nêu khoảng; fifteen minutes nói độ dài. Tính cả đoạn đường từ ga tới nơi hẹn.",
          "At gives a clock time; from…to… gives an interval; fifteen minutes gives duration. Include onward travel from the station.",
          "at表达时刻，from…to…表达区间，fifteen minutes表达时长。要计入车站后的路程。",
        ],
        [
          [
            "The train arrives at ten five. The bus takes fifteen minutes.",
            "Tàu đến 10:05. Xe buýt mất 15 phút.",
            "火车十点零五到，公交需十五分钟。",
          ],
          [
            "Please arrive ten minutes before the appointment.",
            "Hãy đến trước lịch hẹn mười phút.",
            "请比预约提前十分钟到。",
          ],
        ],
      ),
      point(
        [
          "Đổi và kiểm tra thông tin",
          "Change and check information",
          "变更和核对信息",
        ],
        [
          "Can I change…to…? nêu yêu cầu cụ thể. Lặp lại ngày, giờ, nơi; câu hỏi Do I need to…? xác nhận việc cần làm.",
          "Can I change…to…? makes a specific request. Repeat day, time and place; Do I need to…? checks a required action.",
          "Can I change…to…?提出具体请求。复述日期、时间、地点，用Do I need to…?确认要求。",
        ],
        [
          [
            "Can I change the appointment to eleven thirty?",
            "Tôi đổi lịch sang 11:30 được không?",
            "我可以改约十一点半吗？",
          ],
          [
            "Do I need to bring the booking email?",
            "Tôi cần mang email đặt lịch không?",
            "我需要带预约邮件吗？",
          ],
        ],
      ),
    ],
    vocabulary: [
      [
        "appointment",
        "lịch hẹn",
        "an agreed time to meet or receive a service",
        "预约",
      ],
      ["bicycle", "xe đạp", "a two-wheeled vehicle moved by pedals", "自行车"],
      ["timetable", "lịch giờ", "a list of scheduled times", "时刻表"],
      ["leave", "khởi hành", "to go away from a place", "离开"],
      ["arrive", "đến", "to reach a destination", "到达"],
      ["hurry", "vội", "to act quickly because time is short", "赶忙"],
      ["change", "đổi", "to replace an arrangement", "更改"],
      [
        "clerk",
        "nhân viên quầy",
        "a person handling customer information",
        "工作人员",
      ],
      ["booking", "đặt lịch", "a reserved service or place", "预约"],
      ["return", "quay về", "to go back", "返回"],
      ["repeat", "nhắc lại", "to say again", "重复"],
      [
        "confirm",
        "xác nhận",
        "to check and state something is correct",
        "确认",
      ],
    ],
    questions: [
      choice(
        "Ignoring waiting time, when could Rosa reach the workshop from the first train?",
        ["Ten five", "Ten twenty", "Eleven thirty"],
        1,
        "Add fifteen minutes to the 10:05 train arrival.",
      ),
      choice(
        "What is the confirmed new appointment?",
        [
          "Tuesday at eleven thirty",
          "Tuesday at ten thirty",
          "Wednesday at eleven twenty",
        ],
        0,
        "The clerk agrees to eleven thirty on the original day.",
      ),
      choice(
        "What should Rosa show at the desk?",
        ["Only a train ticket", "Her club poster", "Her booking email"],
        2,
        "The clerk specifically requests the booking email.",
      ),
      choice(
        "For an eleven-thirty appointment, ten minutes early is:",
        ["eleven twenty", "eleven forty", "ten thirty"],
        0,
        "Subtract ten minutes from eleven thirty.",
      ),
      choice(
        "Choose a precise rescheduling question.",
        [
          "I time change?",
          "Can I change my appointment to eleven thirty?",
          "Do appointment later",
        ],
        1,
        "It names both the arrangement and desired new time.",
      ),
      choice(
        "Which checks a requirement?",
        [
          "When did you travel?",
          "Where is your bicycle?",
          "Do I need to bring the email?",
        ],
        2,
        "Need to asks whether an action is required.",
      ),
      typing(
        "Write the confirmation: My / appointment / be / on Tuesday / at eleven thirty.",
        "My appointment is on Tuesday at eleven thirty",
        "Use on for the day and at for the time.",
      ),
    ],
    pronunciation: [
      [
        "ten fifteen; ten fifty",
        "Luyện teen/ty khi đọc giờ; nếu nghe chưa chắc, nhắc lại toàn bộ giờ thay vì đoán.",
        "Practice teen/ty contrasts in times. If unsure, repeat the full time rather than guessing.",
        "练习时间中的teen/ty区别，不确定时复述完整时间而非猜测。",
      ],
      [
        "Tuesday at eleven thirty",
        "Chia thành ngày rồi giờ; dừng một nhịp để nhân viên có thể xác nhận.",
        "Separate the day from the time and allow a short pause for confirmation.",
        "把星期与时间分开，稍停让工作人员确认。",
      ],
    ],
    tasks: [
      task(
        "writing",
        [
          "Viết yêu cầu đổi lịch do phương tiện thay giờ; nêu giờ cũ/mới và hỏi giấy tờ.",
          "Write a rescheduling request caused by a transport change, with old/new times and a document question.",
          "因交通变动写改约请求，说明原时间、新时间并询问文件。",
        ],
        "Hello. I have an appointment on Tuesday at ten thirty. My train timetable has changed, and I need more time to travel from the station. Can I change my appointment to eleven thirty? Please confirm the new time. Do I need to bring my booking email or any other document? Thank you for your help.",
        [50, 100],
        [
          [
            "Có thời gian cũ và mới, không mơ hồ.",
            "State unambiguous old and new times.",
            "原时间和新时间明确。",
          ],
          [
            "Nêu lý do và yêu cầu cụ thể.",
            "Give a reason and a specific request.",
            "有理由和具体请求。",
          ],
          [
            "Hỏi việc cần mang và xin xác nhận.",
            "Ask what to bring and request confirmation.",
            "询问携带物品并请求确认。",
          ],
        ],
      ),
      task(
        "speaking",
        [
          "Đóng vai đổi lịch qua điện thoại; nhắc lại thông tin đã xác nhận.",
          "Role-play rescheduling by phone and repeat the confirmed details.",
          "模拟电话改约，复述确认信息。",
        ],
        "Can I change my Tuesday appointment to eleven thirty? Yes, that is available. Please arrive ten minutes early. Do I need to bring my booking email? Yes, please. So my appointment is on Tuesday at eleven thirty, and I should arrive at eleven twenty. Thank you.",
        [35, 85],
        [
          [
            "Lời xác nhận khớp lời nhân viên.",
            "Confirmation matches the clerk's information.",
            "确认内容与工作人员说明一致。",
          ],
          [
            "Phân biệt giờ hẹn và giờ đến sớm.",
            "Distinguish appointment time from early arrival time.",
            "区分预约时刻与提前到达时刻。",
          ],
          [
            "Mốc giờ rõ, có nhịp kiểm tra.",
            "Make times clear and pause for checking.",
            "时间清楚，留出核对停顿。",
          ],
        ],
      ),
    ],
    review: [
      [
        "Thay giờ tàu đến 10:25 và tính lại giờ tới xưởng.",
        "Change train arrival to 10:25 and recalculate workshop arrival.",
        "把火车到达改为10:25，重算到工作坊时间。",
      ],
      [
        "Tạo câu xác nhận ngày, giờ, nơi cho một lịch thật hoặc tưởng tượng.",
        "Confirm day, time and place for a real or invented appointment.",
        "为真实或虚构预约确认日期、时间和地点。",
      ],
    ],
  },
  {
    title: ["Tìm chiếc túi đúng", "Finding the right bag", "找到正确的包"],
    text: "After the film night, three bags remained in the club. Maya asked members to describe their missing bags. Linh said, 'Mine is the bag that has a yellow flower on the front. It contains the notebook that I use in English class.' Ben described a black bag with a small pocket. Sam knew the person who left that one: a guest named Alex. Mai found Alex's number on the sign-in sheet and called him. The third bag was blue and had no name. Maya moved it to the office because she did not want someone to take the wrong bag. She posted a message asking for a description, not a public list of everything inside. Alex returned for his bag, and Linh collected hers. The blue bag stayed in the office, so its owner could identify it later.",
    translation: [
      "Sau buổi chiếu phim, ba túi còn ở câu lạc bộ. Maya yêu cầu thành viên mô tả những túi bị thất lạc. Linh nói: Túi tôi là túi có bông hoa vàng ở mặt trước. Trong đó có quyển vở tôi dùng ở lớp tiếng Anh. Ben mô tả túi đen có ngăn nhỏ. Sam biết người để lại túi đó: một khách tên Alex. Mai tìm số của Alex trên bảng ghi tên và gọi anh. Túi thứ ba màu xanh dương, không có tên. Maya đem nó vào văn phòng vì không muốn ai lấy nhầm. Cô đăng tin yêu cầu mô tả, thay vì công khai toàn bộ đồ bên trong. Alex quay lại lấy túi và Linh nhận túi của cô. Túi xanh vẫn ở văn phòng để chủ có thể nhận diện sau.",
      "电影之夜结束后，俱乐部剩下三个包。Maya请成员描述自己丢失的包。Linh说：我的是正面有一朵黄花的包，里面有我英语课用的笔记本。Ben描述了一个有小口袋的黑包。Sam知道是谁留下的：一位叫Alex的客人。Mai在签到表上找到Alex的电话并给他打电话。第三个包是蓝色的，没有名字。Maya把它放进办公室，因为她不想有人拿错。她发消息要求失主描述包，没有公开列出里面的所有物品。Alex回来取包，Linh也拿回了自己的。蓝包留在办公室，让主人之后辨认。",
    ],
    explanation: [
      "Mệnh đề who/that/which giúp xác định người/vật; because nêu lý do, so nêu kết quả. Chọn đủ chi tiết để phân biệt.",
      "Who/that/which clauses identify people or things. Because gives a reason; so gives a result. Provide enough distinguishing detail.",
      "who/that/which从句识别人或物，because说明原因，so说明结果，提供足够区分细节。",
    ],
    objectives: [
      [
        "Mô tả người/vật bằng một mệnh đề xác định.",
        "Identify a person or object with a defining clause.",
        "用限定从句识别人或物。",
      ],
      [
        "Giải thích hành động bằng lý do và kết quả.",
        "Explain an action through its reason and result.",
        "通过原因和结果解释行动。",
      ],
    ],
    points: [
      point(
        [
          "Who cho người, that/which cho vật",
          "Who for people, that/which for things",
          "who指人，that/which指物",
        ],
        [
          "Who nối mô tả người; that/which nối mô tả vật trong mệnh đề xác định. Thông tin này cần để biết đang nói đối tượng nào.",
          "Who introduces a person description; that/which introduces a thing description in a defining clause. The detail identifies which one you mean.",
          "who引入人物描述，that/which引入物品描述的限定从句，这些信息说明具体哪个对象。",
        ],
        [
          [
            "Sam knows the person who left the bag.",
            "Sam biết người để quên túi.",
            "Sam认识留下包的人。",
          ],
          [
            "This is the bag that has a yellow flower.",
            "Đây là túi có hoa vàng.",
            "这是有黄花的包。",
          ],
        ],
      ),
      point(
        ["Because và so", "Because and so", "because和so"],
        [
          "Because đưa nguyên nhân; so đưa kết quả. Trong mẫu câu chuẩn ở đây, không ghép because và so cho cùng một quan hệ trong một câu.",
          "Because introduces a cause; so introduces a result. In the standard patterns here, do not combine because and so for the same relation in one sentence.",
          "because引入原因，so引入结果。这里的标准句型不在同一关系中同时用because和so。",
        ],
        [
          [
            "She moved the bag because it had no name.",
            "Cô cất túi vì không có tên.",
            "她移动了包，因为没有名字。",
          ],
          [
            "The owner was unknown, so the bag stayed in the office.",
            "Chưa rõ chủ nên túi ở văn phòng.",
            "物主不明，所以包留在办公室。",
          ],
        ],
      ),
    ],
    vocabulary: [
      ["remain", "còn lại", "to stay after others leave", "留下"],
      ["lose", "làm mất", "to be unable to find something", "丢失"],
      ["contain", "chứa", "to have something inside", "装有"],
      ["front", "mặt trước", "the forward-facing part", "前面"],
      ["pocket", "ngăn/túi nhỏ", "a small storage part", "口袋"],
      ["sign-in sheet", "phiếu ghi tên", "a record of arrivals", "签到表"],
      ["office", "văn phòng", "a room for administrative work", "办公室"],
      ["wrong", "sai/nhầm", "not the correct one", "错误的"],
      ["description", "mô tả", "details identifying something", "描述"],
      ["public", "công khai", "open for everyone to see", "公开的"],
      ["owner", "chủ sở hữu", "a person something belongs to", "物主"],
      ["identify", "xác định", "to recognize which person or thing", "识别"],
    ],
    questions: [
      choice(
        "Which detail identifies Linh's bag?",
        ["A yellow flower on the front", "Only its size", "A black pocket"],
        0,
        "The flower and notebook distinguish her bag.",
      ),
      choice(
        "Why did Maya keep the blue bag in the office?",
        [
          "She wanted to sell it",
          "Its owner was unknown and confusion was possible",
          "Linh asked for a new bag",
        ],
        1,
        "The reason was preventing someone from taking the wrong bag.",
      ),
      choice(
        "Why ask an owner for a description rather than publish every item?",
        [
          "To avoid ever returning it",
          "To make all bags look alike",
          "To let the owner demonstrate knowledge of the bag",
        ],
        2,
        "A nonpublic identifying detail helps distinguish the true owner in this story.",
      ),
      choice(
        "The person ___ left the black bag is Alex.",
        ["which", "who", "where"],
        1,
        "Who identifies a person.",
      ),
      choice(
        "Choose a correct identifying clause for a thing.",
        [
          "the bag who has a flower",
          "the bag that has a flower",
          "the bag where has a flower",
        ],
        1,
        "That can introduce a defining clause about a thing.",
      ),
      choice(
        "It had no name, ___ Maya kept it in the office.",
        ["so", "because", "who"],
        0,
        "The second part gives the result.",
      ),
      typing(
        "Join with because: Maya kept the bag. It had no name.",
        "Maya kept the bag because it had no name",
        "Put the reason after because.",
      ),
    ],
    pronunciation: [
      [
        "the person who left the bag",
        "Đọc mệnh đề xác định liền với danh từ, không tách who thành câu riêng.",
        "Read the defining clause with its noun rather than separating who as a new sentence.",
        "限定从句与名词连读，不把who另起一句。",
      ],
      [
        "because; so",
        "Because thường nhấn âm sau; khi đổi từ lý do sang kết quả có thể dừng nhẹ trước so.",
        "Because usually stresses the second syllable. A small pause before so can mark the move to a result.",
        "because通常重读第二音节，so前稍停可表示转到结果。",
      ],
    ],
    tasks: [
      task(
        "writing",
        [
          "Viết tin mất đồ với hai chi tiết xác định và giải thích nơi bạn có thể để quên.",
          "Write a lost-item message with two identifying details and explain where you may have left it.",
          "写失物信息，含两个识别细节并解释可能遗留地点。",
        ],
        "Hello. I lost the blue bag that has a small yellow flower on the front. It contains the notebook that I use in English class. I was sitting near the screen at film night, so I think I left it under my chair. Please contact me if you find it. I can describe another item inside to identify the bag.",
        [50, 100],
        [
          [
            "Chi tiết đủ phân biệt đồ tương tự.",
            "Details distinguish the item from similar ones.",
            "细节能区分相似物品。",
          ],
          [
            "Who/that/which gắn đúng đối tượng.",
            "Attach who/that/which to suitable referents.",
            "who/that/which对应正确对象。",
          ],
          [
            "Lý do/kết quả liên hệ rõ.",
            "Make the cause/result relationship clear.",
            "原因和结果关系清楚。",
          ],
        ],
      ),
      task(
        "speaking",
        [
          "Hỏi người phụ trách đồ thất lạc và mô tả túi bằng mệnh đề xác định.",
          "Ask the lost-property helper and identify your bag with a defining clause.",
          "询问失物负责人，用限定从句描述你的包。",
        ],
        "I am looking for the bag that has a yellow flower on the front. Is it here? Yes. Are you the person who left it near the screen? I think so. It contains my English notebook. I can describe the other items because I packed the bag myself.",
        [35, 85],
        [
          [
            "Hỏi mục đích rồi đưa mô tả cần thiết.",
            "State your purpose, then provide useful identifying detail.",
            "先说明目的，再提供有效识别细节。",
          ],
          [
            "Có mệnh đề về người hoặc vật.",
            "Use a defining clause for a person or thing.",
            "使用人或物的限定从句。",
          ],
          [
            "Không ngắt làm mất liên hệ danh từ–mệnh đề.",
            "Keep the noun and its clause connected in speech.",
            "讲话保持名词与从句关联。",
          ],
        ],
      ),
    ],
    review: [
      [
        "Mô tả hai người và hai vật bằng who/that.",
        "Describe two people and two things with who/that.",
        "用who/that描述两个人和两件物品。",
      ],
      [
        "Viết cùng một quan hệ bằng because rồi bằng so.",
        "Express the same relationship once with because and once with so.",
        "同一关系分别用because和so表达。",
      ],
    ],
  },
  {
    title: [
      "Nhờ giúp tại quầy thông tin",
      "Asking for help at the desk",
      "在服务台请求帮助",
    ],
    text: "Linh is at the library desk because she wants to organize a reading group. Linh: Could you tell me how to book a room, please? Clerk: Certainly. You can complete this form or use the library website. Linh: Would you mind showing me the paper form? Clerk: Not at all. Here it is. Linh: Could I borrow a pen? Clerk: Of course. Linh: Thank you. Our group has six people. Could we use a quiet room on Saturday morning? Clerk: I am sorry, the small room is not available then. Would you like the larger room at two in the afternoon? Linh: That could work. I will check with the group first. Could you write the time here? The clerk writes the option on the form. Linh thanks her and leaves without treating the offer as a completed booking.",
    translation: [
      "Linh ở quầy thư viện vì muốn tổ chức nhóm đọc. Linh: Cô chỉ giúp em cách đặt phòng được không ạ? Nhân viên: Được chứ. Em có thể điền mẫu này hoặc dùng trang web thư viện. Linh: Cô cho em xem mẫu giấy được không? Nhân viên: Tất nhiên. Đây nhé. Linh: Em mượn bút được không? Nhân viên: Được chứ. Linh: Em cảm ơn. Nhóm em có sáu người. Chúng em dùng phòng yên tĩnh sáng thứ Bảy được không? Nhân viên: Tiếc quá, lúc đó phòng nhỏ không còn trống. Em có muốn phòng lớn hơn lúc hai giờ chiều không? Linh: Có thể phù hợp. Em sẽ hỏi nhóm trước. Cô viết giờ vào đây giúp em được không? Nhân viên viết lựa chọn lên mẫu. Linh cảm ơn và rời đi, chưa coi lời đề nghị là việc đặt phòng đã hoàn tất.",
      "Linh在图书馆柜台，想组织阅读小组。Linh：请告诉我怎么预订房间，可以吗？工作人员：当然。可以填这张表，也可以用图书馆网站。Linh：您介意给我看纸质表格吗？工作人员：不介意，给你。Linh：我可以借支笔吗？工作人员：当然。Linh：谢谢，我们有六个人。星期六上午可以用一个安静的房间吗？工作人员：抱歉，小房间那时没空。你们想用下午两点的大房间吗？Linh：可能可以。我先问问小组。请把时间写在这里，好吗？工作人员在表上写下这个选择。Linh道谢后离开，没有把这个提议当作已经完成的预订。",
    ],
    explanation: [
      "Could you/Could I làm lời nhờ mềm hơn; would you mind + ing là cụm lịch sự. Đáp lại phù hợp, nhận biết đề nghị thay thế chưa phải xác nhận.",
      "Could you/Could I softens requests. Would you mind + ing is a polite pattern. Respond appropriately and distinguish an alternative offer from confirmation.",
      "Could you/Could I使请求更委婉，Would you mind加ing是礼貌表达。恰当回应，并区分替代提议与确认。",
    ],
    objectives: [
      [
        "Nhờ giúp và mượn đồ bằng câu lịch sự.",
        "Request assistance and borrow an item politely.",
        "礼貌请求帮助和借物。",
      ],
      [
        "Xử lý từ chối và đề nghị thay thế.",
        "Handle a refusal and an alternative offer.",
        "应对拒绝与替代建议。",
      ],
    ],
    points: [
      point(
        ["Could you và could I", "Could you and could I", "Could you与could I"],
        [
          "Could you nhờ người nghe làm; could I xin phép người nói làm. Trong lời nhờ này, could không nói sự kiện ở quá khứ.",
          "Could you asks the listener to act; could I asks permission for the speaker. In these requests, could does not refer to past time.",
          "Could you请对方行动，could I请求自己行动的许可。这里的could不表示过去事件。",
        ],
        [
          [
            "Could you write the time here, please?",
            "Bạn ghi giờ ở đây giúp được không?",
            "请你把时间写在这里好吗？",
          ],
          [
            "Could I borrow a pen?",
            "Tôi mượn bút được không?",
            "我可以借支笔吗？",
          ],
        ],
      ),
      point(
        [
          "Mind + ing và phản hồi",
          "Mind + ing and responses",
          "mind加ing与回应",
        ],
        [
          "Would you mind + ing hỏi người nghe có phiền làm việc đó không. Not at all/Of course not chấp nhận giúp trong cấu trúc này; một lời từ chối lịch sự nên nêu giới hạn và lựa chọn khác.",
          "Would you mind + ing asks whether an action causes inconvenience. Not at all/Of course not accepts in this pattern. A polite refusal can state a limit and offer an alternative.",
          "Would you mind加ing问做某事是否介意。Not at all/Of course not在此表示愿意。礼貌拒绝可说明限制并提出替代。",
        ],
        [
          [
            "Would you mind showing me the form? Not at all.",
            "Bạn đưa tôi xem mẫu được không? Không phiền đâu.",
            "请你给我看表格好吗？当然不介意。",
          ],
          [
            "I am sorry, that room is unavailable. Would you like a later time?",
            "Xin lỗi phòng đó không còn. Bạn muốn giờ muộn hơn không?",
            "抱歉该房没空，您想换较晚时间吗？",
          ],
        ],
      ),
    ],
    vocabulary: [
      ["organize", "tổ chức", "to arrange an activity", "组织"],
      [
        "reading group",
        "nhóm đọc",
        "people reading and discussing together",
        "阅读小组",
      ],
      ["book", "đặt trước", "to reserve", "预订"],
      ["complete", "điền/hoàn tất", "to fill in or finish", "填写或完成"],
      ["form", "mẫu giấy", "a document with spaces for information", "表格"],
      ["website", "trang web", "a set of online pages", "网站"],
      ["borrow", "mượn", "to use temporarily and return", "借"],
      ["certainly", "chắc chắn/được", "a polite strong yes", "当然"],
      ["mind", "phiền", "to feel bothered by", "介意"],
      [
        "not at all",
        "không phiền đâu",
        "a response meaning no inconvenience",
        "一点也不介意",
      ],
      ["alternative", "lựa chọn khác", "another possible option", "替代选项"],
      ["offer", "đề nghị", "a proposal to provide something", "提议"],
    ],
    questions: [
      choice(
        "Why does Linh need the form?",
        [
          "To buy a train ticket",
          "To request a library room",
          "To return Alex's bag",
        ],
        1,
        "She is organizing a reading group and wants to book a room.",
      ),
      choice(
        "What prevents her first choice?",
        [
          "The small room is unavailable that morning",
          "She has no pen at all",
          "The group has no books",
        ],
        0,
        "The clerk states a room availability limit.",
      ),
      choice(
        "Has Linh completed the booking by the end?",
        [
          "Yes, both rooms are confirmed",
          "Yes, she paid immediately",
          "No, she still needs to check with her group",
        ],
        2,
        "She treats the afternoon room as an option, not a completed booking.",
      ),
      choice(
        "Choose a correct mind request.",
        [
          "Would you mind show me?",
          "Would you mind showing me?",
          "Would you mind to showing me?",
        ],
        1,
        "Mind takes an ing form in this pattern.",
      ),
      choice(
        "Which response agrees to 'Would you mind helping?'",
        ["Not at all", "Yes, I mind very much", "No room yesterday"],
        0,
        "Not at all means the helper does not mind.",
      ),
      choice(
        "Which asks permission to borrow a pen?",
        [
          "Could you borrow my pen?",
          "You must give pen",
          "Could I borrow a pen?",
        ],
        2,
        "Could I asks permission for the speaker's action.",
      ),
      typing(
        "Make a polite request: Could / you / show / me / the form / please.",
        "Could you show me the form please",
        "Use could you plus a base verb.",
      ),
    ],
    pronunciation: [
      [
        "Could you help me, please?",
        "Would/could không phát âm l; giữ nhịp lịch sự và nhấn điều cần giúp.",
        "The l in would/could is silent. Use a measured pace and stress the requested help.",
        "would/could的l不发音，语速平稳，重读所需帮助。",
      ],
      [
        "Not at all.",
        "Đọc như một cụm đáp lại rõ ràng; dùng giọng thân thiện để tránh khiến no nghe như từ chối giúp.",
        "Read it as a clear response with a friendly tone so the negative wording does not sound like refusal to help.",
        "作为完整回应清楚读出，语气友好，避免否定词听起来像拒绝帮助。",
      ],
    ],
    tasks: [
      task(
        "writing",
        [
          "Viết yêu cầu phòng học lịch sự có số người, thời gian, nhu cầu và lựa chọn nếu phòng không còn.",
          "Write a polite room request with group size, time, needs and an alternative if unavailable.",
          "写礼貌订房请求，包括人数、时间、需要和没空房时的替代。",
        ],
        "Hello. Could we book a quiet room for six people on Saturday morning? We are organizing a reading group and need a table for our books. Would you mind sending us the booking form? If the small room is not available, could you tell us about a later time? Thank you. We will confirm the final choice after checking with the group.",
        [50, 105],
        [
          [
            "Yêu cầu cụ thể và giọng lịch sự.",
            "The request is specific and polite.",
            "请求具体且礼貌。",
          ],
          [
            "Mind đi với ing, could với nguyên mẫu.",
            "Use ing after mind and base verbs after could.",
            "mind后用ing，could后用原形。",
          ],
          [
            "Lựa chọn thay thế chưa bị gọi là đặt xong.",
            "Do not present an alternative as a confirmed booking.",
            "不把替代选项说成已确认预约。",
          ],
        ],
      ),
      task(
        "speaking",
        [
          "Nhờ giúp, nhận một từ chối rồi hỏi lựa chọn thay thế.",
          "Make a request, receive a refusal and ask about an alternative.",
          "提出请求，收到拒绝后询问替代。",
        ],
        "Could we use the small room on Saturday morning? I am sorry, it is not available. Could we use it in the afternoon? The larger room is free at two. Would you mind writing that time here? Not at all. Thank you. I will check with the group first.",
        [40, 90],
        [
          [
            "Phản hồi từ chối không gây nhầm.",
            "Respond clearly to the refusal.",
            "清楚回应拒绝。",
          ],
          [
            "Có một lời nhờ và một lựa chọn khác.",
            "Include a request and an alternative.",
            "有请求和替代选项。",
          ],
          [
            "Giữ câu hỏi và câu xác nhận khác nhau.",
            "Distinguish questions from confirmation.",
            "区分提问与确认。",
          ],
        ],
      ),
    ],
    review: [
      [
        "Đổi can you thành could you rồi giữ nguyên động từ.",
        "Change can you to could you while keeping the base verb.",
        "把can you换为could you并保留原形。",
      ],
      [
        "Tạo ba phản hồi: đồng ý, từ chối có lý do, đề nghị khác.",
        "Create three responses: acceptance, reasoned refusal and alternative offer.",
        "写三种回应：同意、有理由拒绝和替代建议。",
      ],
    ],
  },
  {
    title: [
      "Email thay đổi nhóm đọc",
      "An email about a changed reading group",
      "阅读小组变更邮件",
    ],
    text: "Linh needs to tell the librarian that her reading group has changed. She writes an email with a clear subject and checks it before sending. Subject: Saturday reading group — room request. Dear Ms Park, Thank you for offering the larger room at two on Saturday. Our group now has eight people instead of six. We would like to use the room for one hour, from two to three. Could you confirm that there are enough chairs? We do not need a computer, but we would like a board for writing new words. Two members have never visited the library, so could you tell us which entrance to use? Please let me know whether we need to complete another form. Thank you for your help. Best wishes, Linh. She checks the date, time and numbers, then saves a copy of the message.",
    translation: [
      "Linh cần báo cho thủ thư rằng nhóm đọc đã thay đổi. Cô viết email có chủ đề rõ và kiểm tra trước khi gửi. Chủ đề: Nhóm đọc thứ Bảy — xin phòng. Kính gửi cô Park, Cảm ơn cô đã đề nghị phòng lớn hơn lúc hai giờ thứ Bảy. Nhóm chúng em nay có tám người thay vì sáu. Chúng em muốn dùng phòng một giờ, từ hai đến ba giờ. Cô xác nhận giúp có đủ ghế không được không ạ? Chúng em không cần máy tính nhưng muốn có bảng để viết từ mới. Hai thành viên chưa từng đến thư viện, nên cô cho biết nên dùng lối vào nào được không? Xin cô cho biết chúng em có cần điền mẫu khác không. Cảm ơn sự giúp đỡ của cô. Trân trọng, Linh. Cô kiểm tra ngày, giờ và số người, rồi lưu bản sao tin nhắn.",
      "Linh需要告诉图书管理员，阅读小组有了变化。她写了一封主题明确的邮件，发送前进行检查。主题：星期六阅读小组——房间申请。Park女士，您好：感谢您提供星期六下午两点的大房间。我们现在有八个人，不是六个。我们想使用一小时，从两点到三点。请确认椅子够不够，可以吗？我们不需要电脑，但想要一块写新单词的板。两位成员从没来过图书馆，请告诉我们用哪个入口。请告知我们是否需要再填一张表。感谢您的帮助。祝好，Linh。她检查日期、时间和人数，然后保存了一份邮件副本。",
    ],
    explanation: [
      "Email dịch vụ ngắn nên có chủ đề, mục đích, chi tiết cần hành động và kết thư. Dùng would like/Could you để yêu cầu rõ mà lịch sự.",
      "A short service email needs a subject, purpose, actionable details and closing. Would like/Could you keeps requests clear and polite.",
      "简短服务邮件需主题、目的、可执行细节和结尾，would like/Could you让请求明确而礼貌。",
    ],
    objectives: [
      [
        "Viết email báo thay đổi với số, giờ và yêu cầu rõ.",
        "Write an update email with precise numbers, times and requests.",
        "写含准确人数、时间和请求的变更邮件。",
      ],
      [
        "Kiểm tra thông tin trước khi gửi và chọn cách xưng hô phù hợp.",
        "Check facts before sending and choose an appropriate greeting.",
        "发送前核对事实并选择合适称呼。",
      ],
    ],
    points: [
      point(
        [
          "Cấu trúc email thực dụng",
          "Practical email structure",
          "实用邮件结构",
        ],
        [
          "Chủ đề giúp người nhận nhận biết việc; mở thư nhắc bối cảnh, thân thư nêu thay đổi/yêu cầu, kết thư cảm ơn và ký tên. Không dùng một giọng cho mọi người nhận.",
          "The subject identifies the issue. Open with context, state the change/request, then thank and sign. Adjust formality to the recipient.",
          "主题说明事项，开头给背景，正文说明变更和请求，结尾感谢并署名，根据收件人调整正式程度。",
        ],
        [
          [
            "Subject: Saturday reading group — eight people.",
            "Chủ đề: Nhóm đọc thứ Bảy — tám người.",
            "主题：星期六阅读小组——八人。",
          ],
          [
            "Dear Ms Park, Thank you for your help. Best wishes, Linh.",
            "Kính gửi bà Park, cảm ơn bà hỗ trợ. Trân trọng, Linh.",
            "Park女士您好，感谢帮助。祝好，Linh。",
          ],
        ],
      ),
      point(
        [
          "Yêu cầu và chi tiết kiểm tra được",
          "Requests with checkable details",
          "可核对的请求细节",
        ],
        [
          "Would like + danh từ hoặc to + nguyên mẫu nêu mong muốn. Could you confirm…? yêu cầu kiểm tra; dùng from…to… nêu khung giờ thay vì chỉ nói later.",
          "Would like takes a noun or to + base verb. Could you confirm…? requests verification. Use from…to… for an interval rather than vague later.",
          "would like接名词或to加原形，Could you confirm请求核实。时间区间用from…to…，避免模糊的later。",
        ],
        [
          [
            "We would like to use the room from two to three.",
            "Chúng tôi muốn dùng phòng từ hai đến ba.",
            "我们想用房间从两点到三点。",
          ],
          [
            "Could you confirm that there are eight chairs?",
            "Bà xác nhận có tám ghế giúp được không?",
            "请确认是否有八把椅子好吗？",
          ],
        ],
      ),
    ],
    vocabulary: [
      ["librarian", "thủ thư", "a person managing a library", "图书管理员"],
      ["subject", "chủ đề email", "a brief email topic line", "邮件主题"],
      ["instead of", "thay vì", "replacing something else", "代替"],
      ["hour", "giờ đồng hồ", "sixty minutes", "小时"],
      ["board", "bảng", "a surface for writing visible notes", "板"],
      ["member", "thành viên", "a person belonging to a group", "成员"],
      ["entrance", "lối vào", "a way into a building", "入口"],
      ["let me know", "cho tôi biết", "tell me the information", "告知我"],
      ["best wishes", "lời chúc tốt đẹp", "a friendly polite closing", "祝好"],
      ["copy", "bản sao", "a duplicate record", "副本"],
      ["recipient", "người nhận", "the person receiving a message", "收件人"],
      ["detail", "chi tiết", "a specific piece of information", "细节"],
    ],
    questions: [
      choice(
        "What changed from the earlier request?",
        [
          "The group size increased",
          "The day became Sunday",
          "The room is needed all night",
        ],
        0,
        "Eight people replaces the earlier six.",
      ),
      choice(
        "Why does Linh ask about the entrance?",
        [
          "She wants a different library",
          "Two members have not visited before",
          "The librarian lost the keys",
        ],
        1,
        "The two new visitors need arrival guidance.",
      ),
      choice(
        "Which response would answer all resource questions?",
        [
          "The weather is nice",
          "The train leaves at nine",
          "Eight chairs and a writing board are available",
        ],
        2,
        "This checks both seating and the requested board.",
      ),
      choice(
        "Choose the correctly formed wish.",
        [
          "We would like use the room",
          "We would like to use the room",
          "We would likes the room",
        ],
        1,
        "Use would like to followed by the base verb.",
      ),
      choice(
        "Which time phrase is most precise?",
        ["Later", "For a while", "From two to three"],
        2,
        "The interval gives a start and end.",
      ),
      choice(
        "Which subject best matches the message?",
        ["Hello", "Saturday reading group — room request", "Important stuff"],
        1,
        "It identifies the event and the requested action.",
      ),
      typing(
        "Make a polite wish: We / would like / use / the board.",
        "We would like to use the board",
        "Add to before use.",
      ),
    ],
    pronunciation: [
      [
        "would like to use",
        "Would có l câm; nhóm would like và to use, không làm to biến thành động từ riêng.",
        "Would has a silent l. Group would like and to use rather than treating to as a separate action.",
        "would的l不发音，把would like和to use自然分组。",
      ],
      [
        "eight people instead of six",
        "Nhấn eight và six vì đây là thay đổi người nhận cần nhận biết.",
        "Stress eight and six because this change is the recipient's key information.",
        "重读eight与six，因为人数变更是关键信息。",
      ],
    ],
    tasks: [
      task(
        "writing",
        [
          "Viết email 65–115 từ báo một thay đổi lịch/nhóm, xin hai thông tin và kết thư phù hợp.",
          "Write a 65–115 word email updating a schedule/group, asking two information questions and closing appropriately.",
          "写65–115词邮件，说明日程或人数变更、问两项信息并恰当结尾。",
        ],
        "Subject: Saturday workshop — group update. Dear Ms Park, Thank you for arranging our visit. Our group now has ten people instead of eight. We would like to arrive at one thirty and use the room until three. Could you confirm that there are enough chairs? Two members are bringing large posters, so could you tell us where to put them? Please let me know if we need a new form. Thank you for your help. Best wishes, Sam.",
        [65, 115],
        [
          [
            "Chủ đề và thân thư nói cùng việc.",
            "The subject and body address the same issue.",
            "主题和正文事项一致。",
          ],
          [
            "Thông tin đổi và hai yêu cầu rõ.",
            "State the update and two clear requests.",
            "变更和两个请求明确。",
          ],
          [
            "Giọng, mở và kết phù hợp người nhận.",
            "Match tone, greeting and closing to the recipient.",
            "语气、开头和结尾适合收件人。",
          ],
        ],
      ),
      task(
        "speaking",
        [
          "Tóm tắt email cho thành viên chưa đọc, tập trung thay đổi và việc đang chờ xác nhận.",
          "Summarize the email for a member who has not read it, focusing on changes and pending confirmation.",
          "为没读邮件的成员概述，重点说明变更与待确认事项。",
        ],
        "Our group now has eight people, not six. We want the library room from two to three on Saturday. Linh has asked whether there are enough chairs and a writing board. She has also asked which entrance to use. We should wait for the reply before calling everything confirmed.",
        [40, 90],
        [
          [
            "Tóm tắt không bỏ thay đổi chính.",
            "Retain the main change in the summary.",
            "概述保留主要变更。",
          ],
          [
            "Tách yêu cầu khỏi điều đã xác nhận.",
            "Separate requests from confirmed facts.",
            "区分请求与已确认事实。",
          ],
          [
            "Giờ, số người và bước tiếp rõ.",
            "Make times, group size and next action clear.",
            "时间、人数和下一步清楚。",
          ],
        ],
      ),
    ],
    review: [
      [
        "Thay người nhận bằng bạn thân và điều chỉnh mở/kết thư, giữ thông tin.",
        "Change the recipient to a close friend and adjust greeting/closing while retaining facts.",
        "把收件人换为好友，调整称呼结尾但保留事实。",
      ],
      [
        "Đọc email như người nhận: có biết cần trả lời gì không?",
        "Read as the recipient: is the required reply clear?",
        "以收件人视角阅读：需要回答什么明确吗？",
      ],
    ],
  },
  {
    title: ["Ngày trao đổi sách", "The book-exchange day", "图书交换日"],
    minutes: 35,
    text: "Our club is going to hold a book exchange next Saturday. Last month we tested a small event, and twenty people came. While Ben was arranging books, more visitors arrived than we expected. We did not have enough chairs, so this time we are using the larger library room. Maya has already confirmed the booking, but we have not finished the poster yet. Visitors must bring books that are clean and complete. They do not have to bring a new book. Linh is meeting two volunteers at nine to arrange the tables. Sam will help anyone who needs directions. We think the larger room is better because it has more space and a clearer entrance. Could each volunteer bring a pen, please? After the event, we are going to write a short report comparing our plan with what actually happened. That report will help us organize the next exchange.",
    translation: [
      "Câu lạc bộ chúng tôi định tổ chức trao đổi sách thứ Bảy tới. Tháng trước chúng tôi thử một sự kiện nhỏ và hai mươi người đến. Trong lúc Ben xếp sách, nhiều khách hơn dự kiến đến. Chúng tôi không đủ ghế nên lần này dùng phòng thư viện lớn hơn. Maya đã xác nhận đặt phòng nhưng chúng tôi chưa làm xong áp phích. Khách phải mang sách sạch và đầy đủ. Họ không bắt buộc mang sách mới. Linh sẽ gặp hai tình nguyện viên lúc chín giờ để xếp bàn. Sam sẽ giúp bất kỳ ai cần chỉ đường. Chúng tôi nghĩ phòng lớn hơn tốt hơn vì rộng hơn và lối vào dễ nhận biết hơn. Mỗi tình nguyện viên mang một bút giúp nhé? Sau sự kiện, chúng tôi định viết báo cáo ngắn so sánh kế hoạch với việc thực sự diễn ra. Báo cáo sẽ giúp tổ chức lần trao đổi sau.",
      "我们俱乐部打算下星期六举办图书交换活动。上个月我们试办了一次小活动，有二十个人来。Ben整理书时，来了比预期更多的客人。我们椅子不够，所以这次用图书馆的大房间。Maya已经确认预订，但海报还没完成。访客必须带干净、完整的书，不必带新书。Linh将九点和两位志愿者见面布置桌子。Sam会帮助任何需要指路的人。我们认为大房间更好，因为空间更多、入口更容易辨认。请每位志愿者带一支笔，可以吗？活动后，我们打算写一份短报告，把计划与实际情况比较。报告将帮助我们组织下一次交换活动。",
    ],
    explanation: [
      "Bài tổng hợp dùng quá khứ để giải thích cải tiến, perfect cho tiến độ, tương lai cho kế hoạch và modal cho quy tắc/lời nhờ. Đừng đổi mọi câu sang cùng một thì.",
      "Integrate past events to explain improvements, perfect for progress, future forms for plans and modals for rules/requests. Do not force every sentence into one tense.",
      "综合过去事件说明改进、完成时说明进度、未来形式说明计划、情态动词表达规则和请求，不把所有句子改为同一时态。",
    ],
    objectives: [
      [
        "Lập một hoạt động dựa trên bài học từ lần trước.",
        "Plan an activity using lessons from an earlier event.",
        "依据上次经验策划活动。",
      ],
      [
        "Viết và trình bày kế hoạch có tiến độ, quy tắc và bước đánh giá.",
        "Write and present a plan with progress, rules and a review step.",
        "撰写并说明含进度、规则和复盘步骤的计划。",
      ],
    ],
    points: [
      point(
        ["Thời gian và trạng thái", "Time and status", "时间与状态"],
        [
          "Last month cần past simple; cảnh đang làm dùng was/were + ing. Already/yet nói trạng thái hiện tại; going to và hẹn ing nói việc sắp tới.",
          "Last month takes past simple; an ongoing past scene uses was/were + ing. Already/yet describes current status; going to and arranged ing forms describe upcoming actions.",
          "last month用一般过去时，过去背景用was/were加ing。already/yet说明当前状态，going to和安排的ing形式说明未来。",
        ],
        [
          [
            "Last month twenty people came. We have already confirmed this booking.",
            "Tháng trước có hai mươi người đến. Chúng tôi đã xác nhận lịch này.",
            "上月来了二十人，这次预约已确认。",
          ],
          [
            "We are meeting volunteers at nine, but we have not finished the poster yet.",
            "Chúng tôi hẹn tình nguyện viên lúc chín nhưng chưa xong áp phích.",
            "我们九点见志愿者，但海报尚未完成。",
          ],
        ],
      ),
      point(
        [
          "Lý do, tiêu chí và yêu cầu",
          "Reasons, criteria and requirements",
          "原因、标准与要求",
        ],
        [
          "Because/so liên kết bằng chứng với thay đổi. Dùng relative clause xác định sách phù hợp; must và do not have to tách bắt buộc/tùy chọn.",
          "Because/so connects evidence to changes. A relative clause identifies suitable books; must and do not have to distinguish required from optional actions.",
          "because/so把依据与变更联系，限定从句说明适合的书，must和do not have to区分必须和可选。",
        ],
        [
          [
            "The room is better because it has more space.",
            "Phòng tốt hơn vì nhiều chỗ.",
            "这个房间更好，因为空间更大。",
          ],
          [
            "You must bring books that are complete. They do not have to be new.",
            "Phải mang sách đầy đủ; không cần mới.",
            "必须带完整的书，不必是新书。",
          ],
        ],
      ),
    ],
    vocabulary: [
      ["exchange", "trao đổi", "giving and receiving things", "交换"],
      [
        "hold an event",
        "tổ chức sự kiện",
        "to organize an occasion",
        "举办活动",
      ],
      ["expect", "dự tính", "to think something will happen", "预期"],
      ["visitor", "người tham dự", "someone who comes to a place", "访客"],
      ["complete", "đầy đủ", "with no missing parts", "完整的"],
      ["volunteer", "tình nguyện viên", "a person helping by choice", "志愿者"],
      ["arrange", "sắp xếp", "to put things in order", "安排"],
      ["direction", "hướng đi", "information on how to reach a place", "方向"],
      ["report", "báo cáo", "an organized account of events", "报告"],
      ["actually", "thực tế", "in reality", "实际"],
      ["improve", "cải thiện", "to make something better", "改进"],
      ["review", "xem lại", "to consider results after an activity", "复盘"],
    ],
    questions: [
      choice(
        "Why is the next exchange in a larger room?",
        [
          "The last event had too many books to read",
          "Unexpected attendance caused a chair shortage",
          "New books need larger shelves only",
        ],
        1,
        "More guests than expected exposed insufficient seating.",
      ),
      choice(
        "What is unfinished at present?",
        ["The booking", "The previous event", "The poster"],
        2,
        "The booking is confirmed; the poster is not finished yet.",
      ),
      choice(
        "Which book fits the stated rule?",
        [
          "An older clean book with all pages",
          "A new book with missing pages",
          "Any dirty book with a nice cover",
        ],
        0,
        "Clean and complete is required; new is optional.",
      ),
      choice(
        "Choose a sentence matching a finished past event.",
        [
          "Twenty people came last month",
          "Twenty people have come last month",
          "Twenty people comes last month",
        ],
        0,
        "Last month is a finished time.",
      ),
      choice(
        "Choose the correct progress statement.",
        [
          "We have not finish yet",
          "We have not finished the poster yet",
          "We did not finished yet",
        ],
        1,
        "Use have not plus the past participle.",
      ),
      choice(
        "Which sentence politely requests an action from each volunteer?",
        [
          "Every volunteer pen!",
          "Could each volunteer bring a pen, please?",
          "Did each volunteer brought a pen tomorrow?",
        ],
        1,
        "Could plus a base verb makes a polite current request.",
      ),
      typing(
        "Explain a change with so: We did not have enough chairs / we chose a larger room.",
        "We did not have enough chairs so we chose a larger room",
        "So introduces the resulting decision.",
      ),
    ],
    pronunciation: [
      [
        "already confirmed; not finished yet",
        "Nhấn trạng thái đã/chưa xong, giữ not rõ để người nghe không tưởng mọi việc hoàn tất.",
        "Stress completion status and retain not clearly so listeners do not assume all work is done.",
        "重读完成状态，清楚保留not，避免误以为一切已完成。",
      ],
      [
        "We did not have enough chairs, so this time we are using the larger room.",
        "Chia câu ở so, nhấn shortage và thay đổi larger room; đọc chậm hơn khi thông tin nhiều.",
        "Pause at so and stress the shortage and larger room change; slow down for information-dense sentences.",
        "so处停顿，突出不足和larger room变更，信息多时放慢语速。",
      ],
    ],
    tasks: [
      task(
        "writing",
        [
          "Viết kế hoạch 80–130 từ cho hoạt động: kinh nghiệm cũ, lựa chọn mới, tiến độ, quy tắc và cách xem lại.",
          "Write an 80–130 word activity plan with a past lesson, new choice, current progress, rules and a review method.",
          "写80–130词活动计划，含过去经验、新选择、当前进度、规则和复盘办法。",
        ],
        "We are going to organize a reading afternoon next Saturday. Last month too many people came for the small room, so we have chosen the larger room this time. Maya has already confirmed the booking, but we have not finished the invitations yet. Volunteers are meeting at nine to arrange tables. Visitors must bring a book that is clean and complete, but it does not have to be new. Could each volunteer bring a pen, please? After the event, we will count visitors and write a report to improve our next plan.",
        [80, 130],
        [
          [
            "Bằng chứng cũ dẫn tới thay đổi cụ thể.",
            "Past evidence leads to a specific improvement.",
            "过去依据导致具体改进。",
          ],
          [
            "Dùng các thì theo mục đích và mốc thời gian.",
            "Choose tenses by purpose and time reference.",
            "根据目的和时间选择时态。",
          ],
          [
            "Có quy tắc, yêu cầu và cách đánh giá kết quả.",
            "Include rules, a request and a way to review results.",
            "包括规则、请求和评估结果办法。",
          ],
        ],
      ),
      task(
        "speaking",
        [
          "Trình bày kế hoạch rồi trả lời câu hỏi về việc xong/chưa xong và một quy tắc.",
          "Present the plan, then answer questions about progress and one rule.",
          "说明计划，再回答进度和一条规则的问题。",
        ],
        "We are going to hold a book exchange on Saturday. Last time we needed more chairs, so we are using a larger room. Have you finished the preparations? We have confirmed the room, but we have not finished the poster yet. Must visitors bring new books? No, they do not have to, but the books must be complete. We will review the event afterward.",
        [55, 110],
        [
          [
            "Kế hoạch và lý do nhất quán.",
            "The plan and its reason are consistent.",
            "计划与理由一致。",
          ],
          [
            "Phân biệt việc chuẩn bị đã xong và việc còn chờ.",
            "Distinguish completed preparations from pending work.",
            "区分已完成的准备和待完成工作。",
          ],
          [
            "Phân biệt must và do not have to rõ.",
            "Clearly distinguish must from do not have to.",
            "清楚区分must与do not have to。",
          ],
        ],
      ),
    ],
    review: [
      [
        "So bài cuối với bài đầu A2: ghi hai điểm tiến bộ bằng ví dụ.",
        "Compare your final work with your first A2 task and document two improvements with examples.",
        "比较最后作品与首个A2任务，用例子记录两项改进。",
      ],
      [
        "Đổi một điều kiện của hoạt động rồi cập nhật kế hoạch, không chỉ đổi tên.",
        "Change one event constraint and update the plan, rather than merely changing names.",
        "改变一项活动限制并更新计划，而非只改名字。",
      ],
    ],
  },
];

export const lessons: ContentLesson[] = definitions.map((definition, index) =>
  buildLesson("A2", index + 1, definition),
);
