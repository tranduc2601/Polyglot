import type { GrammarPoint } from "../../../packages/contracts/grammar.js";

export const EN_INTERMEDIATE_GRAMMAR: readonly GrammarPoint[] = [
  {
    id: "en-b1-present-perfect-vs-past-simple",
    version: 1,
    language: "en",
    level: "B1",
    lessonIds: ["en-b1-02", "en-b1-15"],
    pattern: "Present Perfect vs Past Simple",
    formula: "S + have/has + V3 (unfinished time/result now) | S + V2 (finished past time)",
    explanation: {
      vi: "Dùng Present Perfect khi hành động gắn với hiện tại (kinh nghiệm, kết quả còn thấy, hoặc kéo dài từ quá khứ đến nay với for/since). Dùng Past Simple khi mốc thời gian quá khứ đã khép lại hoàn toàn (yesterday, last year, in 2022).",
      en: "Use Present Perfect for experiences, present results, or states continuing up to now (with for/since). Use Past Simple when the time period is completely finished (yesterday, last year, in 2022).",
      zh: "现在完成时强调与现在的联系（经历、当前结果或从过去持续至今，常配 for/since）；一般过去时用于已彻底结束的过去时间（yesterday、last year、in 2022）。",
    },
    contrastiveNote: {
      vi: "Tiếng Việt đều dùng 'đã', nên người học hay ghép 'have + V3' với 'yesterday'. Trong tiếng Anh, có mốc thời gian đã kết thúc là bắt buộc lùi về Past Simple.",
      en: "Never pair Present Perfect with finished past markers like yesterday or two days ago.",
      zh: "不要把现在完成时与 yesterday、last week 等已结束的过去时间词连用。",
    },
    examples: [
      {
        target: "I have volunteered at the repair cafe for three months.",
        ipa: "/aɪ hæv ˌvɒlənˈtɪərd æt ðə rɪˈpeər ˈkæfeɪ fɔːr θriː mʌnθs/",
        gloss: {
          vi: "Tôi đã làm tình nguyện ở quán cà phê sửa đồ được ba tháng nay.",
          en: "I have volunteered at the repair cafe for three months.",
          zh: "我已经在维修咖啡馆做了三个月志愿者。",
        },
        highlightSpan: [2, 18],
      },
      {
        target: "I fixed two broken lamps there yesterday.",
        ipa: "/aɪ fɪkst tuː ˈbroʊkən læmps ðeər ˈjestərdeɪ/",
        gloss: {
          vi: "Hôm qua tôi đã sửa hai chiếc đèn hỏng ở đó.",
          en: "I fixed two broken lamps there yesterday.",
          zh: "我昨天在那里修好了两盏坏台灯。",
        },
        highlightSpan: [2, 7],
      },
    ],
    commonMistakes: [
      {
        wrong: "I have finished the report yesterday.",
        right: "I finished the report yesterday.",
        why: {
          vi: "Yesterday là mốc thời gian đã khép lại nên phải dùng Past Simple (finished).",
          en: "Yesterday marks a finished past time, requiring Past Simple.",
          zh: "yesterday 表示已结束的过去时间，必须用一般过去时 finished。",
        },
      },
    ],
    microDrills: [
      {
        id: "en-b1-ppps-d1",
        kind: "reflex_choice",
        prompt: {
          vi: "Chọn thì đúng cho mốc thời gian kéo dài đến hiện tại:",
          en: "Choose the tense for a period continuing to now:",
          zh: "选择表示持续至今的正确时态：",
        },
        stem: "She ___ in this team since 2023.",
        options: ["worked", "has worked", "was working"],
        answer: "has worked",
        rationale: {
          vi: "Có since 2023 nên dùng Present Perfect (has worked).",
          en: "Since 2023 links the past to the present, requiring has worked.",
          zh: "出现 since 2023 表示从过去持续到现在，用 has worked。",
        },
      },
      {
        id: "en-b1-ppps-d2",
        kind: "cloze",
        prompt: {
          vi: "Điền dạng đúng của động từ (join):",
          en: "Fill in the correct form of join:",
          zh: "填入 join 的正确形式：",
        },
        stem: "We ___ the workshop last Friday.",
        answer: "joined",
        rationale: {
          vi: "Last Friday là thời điểm đã kết thúc nên dùng V2 joined.",
          en: "Last Friday is a finished past time, so use joined.",
          zh: "last Friday 是已结束的过去时间，用过去式 joined。",
        },
      },
      {
        id: "en-b1-ppps-d3",
        kind: "spot_error",
        prompt: {
          vi: "Sửa lỗi chia thì trong câu sau:",
          en: "Fix the tense error in this sentence:",
          zh: "改正句中的时态错误：",
        },
        stem: "He has visited Da Nang in 2021.",
        answer: "He visited Da Nang in 2021.",
        rationale: {
          vi: "Bỏ has vì in 2021 là năm đã qua hoàn toàn.",
          en: "Remove has because in 2021 refers to a finished year.",
          zh: "in 2021 是明确的过去年份，去掉 has 改用 visited。",
        },
      },
    ],
  },
  {
    id: "en-b1-past-continuous-vs-past-simple",
    version: 1,
    language: "en",
    level: "B1",
    lessonIds: ["en-b1-01", "en-b1-17"],
    pattern: "Past Continuous vs Past Simple",
    formula: "was/were + V-ing (background action) + when + S + V2 (interrupting event)",
    explanation: {
      vi: "Dùng Past Continuous (was/were + V-ing) để miêu tả hành động nền đang diễn ra tại một thời điểm quá khứ, và Past Simple (V2) cho sự việc ngắn bất ngờ chen ngang.",
      en: "Use Past Continuous (was/were + V-ing) for an ongoing background action in the past, and Past Simple for the shorter event that interrupted it.",
      zh: "过去进行时（was/were + V-ing）描写过去某一时刻正在进行的背景动作，一般过去时（V2）表示突然打断它的短暂事件。",
    },
    contrastiveNote: {
      vi: "Tiếng Việt dùng 'đang ... thì ...' khá linh hoạt, nhưng tiếng Anh phân rõ hai vế: hành động đang kéo dài dùng was/were + V-ing, hành động cắt ngang dùng V2.",
      en: "Keep the interrupting action in Past Simple instead of putting both clauses in V-ing.",
      zh: "打断背景动作的突发事件用一般过去时，不要两个分句都用进行时。",
    },
    examples: [
      {
        target: "I was walking home when the sudden storm started.",
        ipa: "/aɪ wəz ˈwɔːkɪŋ hoʊm wen ðə ˈsʌdn stɔːrm ˈstɑːrtɪd/",
        gloss: {
          vi: "Tôi đang đi bộ về nhà thì cơn bão bất ngờ ập tới.",
          en: "I was walking home when the sudden storm started.",
          zh: "我正走回家时，暴雨突然下了起来。",
        },
        highlightSpan: [2, 13],
      },
      {
        target: "While they were discussing the route, the bus arrived.",
        ipa: "/waɪl ðeɪ wɜːr dɪˈskʌsɪŋ ðə ruːt ðə bʌs əˈraɪvd/",
        gloss: {
          vi: "Trong lúc họ đang bàn về tuyến đường thì xe buýt tới.",
          en: "While they were discussing the route, the bus arrived.",
          zh: "他们正在讨论路线时，公交车到了。",
        },
        highlightSpan: [11, 26],
      },
    ],
    commonMistakes: [
      {
        wrong: "When I cooked dinner, the phone was ringing.",
        right: "While I was cooking dinner, the phone rang.",
        why: {
          vi: "Nấu cơm là hành động nền kéo dài (was cooking), còn chuông điện thoại reo là hành động chen ngang (rang).",
          en: "Cooking is the ongoing background action (was cooking), and the phone ringing is the interrupting event (rang).",
          zh: "做饭是持续背景（was cooking），电话响是打断事件（rang）。",
        },
      },
    ],
    microDrills: [
      {
        id: "en-b1-pcps-d1",
        kind: "reflex_choice",
        prompt: {
          vi: "Chọn dạng đúng cho hành động nền đang diễn ra:",
          en: "Pick the form for the ongoing background action:",
          zh: "选择表示背景进行动作的形式：",
        },
        stem: "We ___ for the train when she called.",
        options: ["waited", "were waiting", "have waited"],
        answer: "were waiting",
        rationale: {
          vi: "Đang chờ tàu là hành động kéo dài bị cuộc gọi chen ngang -> were waiting.",
          en: "Waiting was in progress when she called, so use were waiting.",
          zh: "等车是正在进行的背景动作，用 were waiting。",
        },
      },
      {
        id: "en-b1-pcps-d2",
        kind: "cloze",
        prompt: {
          vi: "Điền dạng đúng của động từ chen ngang (drop):",
          en: "Fill in the interrupting verb (drop):",
          zh: "填入表示打断动作的动词（drop）：",
        },
        stem: "He was carrying the box when he ___ his keys.",
        answer: "dropped",
        rationale: {
          vi: "Làm rơi chìa khóa xảy ra tức thời -> Past Simple dropped.",
          en: "Dropping the keys is a sudden event, requiring Past Simple dropped.",
          zh: "钥匙掉落是瞬间事件，用一般过去时 dropped。",
        },
      },
      {
        id: "en-b1-pcps-d3",
        kind: "spot_error",
        prompt: {
          vi: "Sửa câu sau cho đúng cấu trúc chen ngang:",
          en: "Fix the interrupting action tense:",
          zh: "改正句中的时态搭配：",
        },
        stem: "I was reading when the lights were going out.",
        answer: "I was reading when the lights went out.",
        rationale: {
          vi: "Mất điện là sự việc ngắn chen ngang -> went out.",
          en: "The lights going out interrupted reading, so use went out.",
          zh: "停电是突然发生的事件，改为 went out。",
        },
      },
    ],
  },
  {
    id: "en-b1-conditionals-1-2",
    version: 1,
    language: "en",
    level: "B1",
    lessonIds: ["en-b1-04", "en-b1-18"],
    pattern: "Conditionals 1 & 2 (real future vs unreal present)",
    formula: "Type 1: If + Present Simple, will + V | Type 2: If + Past Simple, would + V",
    explanation: {
      vi: "Câu điều kiện loại 1 nói về tình huống có thể xảy ra ở tương lai (If it rains, we will move inside). Loại 2 giả định điều không có thật ở hiện tại (If I had more time, I would join). Lưu ý KHÔNG đặt will hoặc would trong mệnh đề If.",
      en: "First conditional describes real future possibilities (If + present, will + verb). Second conditional imagines unreal present situations (If + past, would + verb). Avoid will/would inside the if-clause.",
      zh: "第一条件句表未来可能发生的情况（If + 一般现在时，will + 动词原形）；第二条件句表与现在事实相反的假设（If + 一般过去时，would + 动词原形）。if 从句中不用 will/would。",
    },
    contrastiveNote: {
      vi: "Tiếng Việt dịch 'Nếu ngày mai trời sẽ mưa' nên người học hay viết 'If it will rain'. Trong tiếng Anh mệnh đề If luôn lùi về hiện tại đơn cho loại 1.",
      en: "Use Present Simple (not will) in the if-clause of a Type 1 conditional.",
      zh: "第一条件句的 if 从句要用一般现在时表将来，不能加 will。",
    },
    examples: [
      {
        target: "If it rains on fair day, we will move the stalls indoors.",
        ipa: "/ɪf ɪt reɪnz ɒn feər deɪ wiː wɪl muːv ðə stɔːlz ˌɪnˈdɔːrz/",
        gloss: {
          vi: "Nếu ngày hội trời mưa, chúng ta sẽ dời gian hàng vào trong nhà.",
          en: "If it rains on fair day, we will move the stalls indoors.",
          zh: "如果集市日下雨，我们就把摊位搬到室内。",
        },
        highlightSpan: [0, 11],
      },
      {
        target: "If I lived closer to the centre, I would cycle every day.",
        ipa: "/ɪf aɪ lɪvd ˈkloʊsər tuː ðə ˈsentər aɪ wʊd ˈsaɪkl ˈevri deɪ/",
        gloss: {
          vi: "Nếu tôi sống gần trung tâm hơn, tôi sẽ đạp xe mỗi ngày.",
          en: "If I lived closer to the centre, I would cycle every day.",
          zh: "如果我住得离市中心更近，我就会每天骑车。",
        },
        highlightSpan: [0, 10],
      },
    ],
    commonMistakes: [
      {
        wrong: "If it will rain tomorrow, we will cancel the walk.",
        right: "If it rains tomorrow, we will cancel the walk.",
        why: {
          vi: "Không dùng will trong mệnh đề If loại 1; dùng hiện tại đơn rains.",
          en: "Do not use will in the if-clause; use Present Simple rains.",
          zh: "条件从句中不能用 will，应用一般现在时 rains。",
        },
      },
    ],
    microDrills: [
      {
        id: "en-b1-cond12-d1",
        kind: "reflex_choice",
        prompt: {
          vi: "Chọn vế điều kiện loại 1 đúng:",
          en: "Pick the valid Type 1 if-clause verb:",
          zh: "选择正确的第一条件句从句动词：",
        },
        stem: "If the ticket ___ too expensive, we will take the bus.",
        options: ["is", "will be", "would be"],
        answer: "is",
        rationale: {
          vi: "Mệnh đề If loại 1 dùng hiện tại đơn -> is.",
          en: "Type 1 if-clauses use Present Simple -> is.",
          zh: "第一条件句的 if 从句用一般现在时 is。",
        },
      },
      {
        id: "en-b1-cond12-d2",
        kind: "cloze",
        prompt: {
          vi: "Hoàn thành câu điều kiện loại 2 (would + V):",
          en: "Complete the Type 2 conditional main clause:",
          zh: "补全第二条件句主句：",
        },
        stem: "If she knew the password, she ___ open the file.",
        answer: "would",
        rationale: {
          vi: "Mệnh đề If dùng quá khứ đơn knew -> vế chính dùng would.",
          en: "Past Simple knew in the if-clause pairs with would in the main clause.",
          zh: "if 从句为过去式 knew，主句配 would。",
        },
      },
      {
        id: "en-b1-cond12-d3",
        kind: "spot_error",
        prompt: {
          vi: "Sửa lỗi trong câu điều kiện loại 2:",
          en: "Fix the error in this Type 2 conditional:",
          zh: "改正这个第二条件句中的错误：",
        },
        stem: "If I would have a bike, I would ride to work.",
        answer: "If I had a bike, I would ride to work.",
        rationale: {
          vi: "Mệnh đề If loại 2 dùng quá khứ đơn had, không dùng would have.",
          en: "Use Past Simple had inside the if-clause, not would have.",
          zh: "if 从句用过去式 had，不用 would have。",
        },
      },
    ],
  },
  {
    id: "en-b1-passive-voice-tenses",
    version: 1,
    language: "en",
    level: "B1",
    lessonIds: ["en-b1-08", "en-b1-16"],
    pattern: "Passive Voice across tenses",
    formula: "S + be (conjugated to tense) + V3 (+ by Agent)",
    explanation: {
      vi: "Câu bị động dùng khi trọng tâm là đối tượng chịu tác động hoặc quy trình, không cần nhấn ai làm. Chia động từ be theo đúng thì (is made, was built, has been recycled, will be sent) rồi cộng phân từ hai (V3).",
      en: "Use the passive voice when the process or affected object matters more than the doer. Match be to the tense (is made, was built, has been recycled, will be sent) followed by the past participle (V3).",
      zh: "被动语态强调承受动作的对象或流程本身。将 be 动词变为对应时态（is made、was built、has been recycled、will be sent）再加过去分词 V3。",
    },
    contrastiveNote: {
      vi: "Tiếng Việt dùng 'được/bị' gắn trước động từ nguyên dạng nên dễ quên be hoặc quên chia V3 ('Paper is recycle' thay vì 'is recycled').",
      en: "Every passive verb needs both a form of be and a past participle (V3).",
      zh: "英语被动语态必须同时包含 be 动词和过去分词 V3，缺一不可。",
    },
    examples: [
      {
        target: "Old office paper is collected and turned into notebooks.",
        ipa: "/oʊld ˈɒfɪs ˈpeɪpər ɪz kəˈlektɪd ænd tɜːrnd ˈɪntuː ˈnoʊtbʊks/",
        gloss: {
          vi: "Giấy văn phòng cũ được thu gom và biến thành sổ tay.",
          en: "Old office paper is collected and turned into notebooks.",
          zh: "旧办公用纸会被收集起来并制成笔记本。",
        },
        highlightSpan: [17, 29],
      },
      {
        target: "The new schedule has been approved by the committee.",
        ipa: "/ðə njuː ˈskedʒuːl hæz biːn əˈpruːvd baɪ ðə kəˈmɪti/",
        gloss: {
          vi: "Lịch trình mới đã được ủy ban phê duyệt.",
          en: "The new schedule has been approved by the committee.",
          zh: "新日程已经获得委员会批准。",
        },
        highlightSpan: [17, 34],
      },
    ],
    commonMistakes: [
      {
        wrong: "The bridge built in 1998.",
        right: "The bridge was built in 1998.",
        why: {
          vi: "Cây cầu không tự xây mình; cần thêm was trước built để tạo bị động quá khứ đơn.",
          en: "A bridge cannot build itself; add was before built for Past Simple passive.",
          zh: "桥是被建造的，一般过去时被动必须加 was。",
        },
      },
    ],
    microDrills: [
      {
        id: "en-b1-pass-d1",
        kind: "reflex_choice",
        prompt: {
          vi: "Chọn dạng bị động hiện tại hoàn thành đúng:",
          en: "Pick the Present Perfect passive form:",
          zh: "选择现在完成时被动语态：",
        },
        stem: "All orders ___ since Monday.",
        options: ["have shipped", "have been shipped", "were shipping"],
        answer: "have been shipped",
        rationale: {
          vi: "Đơn hàng được gửi đi -> have been + V3 (shipped).",
          en: "Orders receive the action -> have been shipped.",
          zh: "订单是被寄出的，用 have been + V3。",
        },
      },
      {
        id: "en-b1-pass-d2",
        kind: "cloze",
        prompt: {
          vi: "Điền bị động tương lai đơn của send:",
          en: "Fill in the Future Simple passive of send:",
          zh: "填入 send 的一般将来时被动形式：",
        },
        stem: "The confirmation email ___ tomorrow morning.",
        answer: "will be sent",
        rationale: {
          vi: "Bị động tương lai đơn: will be + V3 (sent).",
          en: "Future passive uses will be + past participle (sent).",
          zh: "一般将来时被动为 will be + 过去分词 sent。",
        },
      },
      {
        id: "en-b1-pass-d3",
        kind: "spot_error",
        prompt: {
          vi: "Sửa lỗi thiếu trợ động từ bị động:",
          en: "Fix the passive voice error:",
          zh: "改正被动语态错误：",
        },
        stem: "These notebooks are make from recycled paper.",
        answer: "These notebooks are made from recycled paper.",
        rationale: {
          vi: "Sau are trong bị động phải dùng V3 made, không dùng make.",
          en: "Passive requires the past participle made after are.",
          zh: "被动语态中 are 后必须用过去分词 made。",
        },
      },
    ],
  },
  {
    id: "en-b1-reported-speech",
    version: 1,
    language: "en",
    level: "B1",
    lessonIds: ["en-b1-07", "en-b1-14"],
    pattern: "Reported Speech (statements & questions)",
    formula: "S + said (that) / told + O + backshifted clause | S + asked + if/wh- + S + V",
    explanation: {
      vi: "Khi tường thuật lại lời nói bằng động từ quá khứ (said, told, asked), cần lùi thì (am -> was, will -> would, can -> could), đổi đại từ và trạng từ chỉ thời gian. Với câu hỏi gián tiếp, KHÔNG đảo trợ động từ mà giữ trật tự S + V.",
      en: "When reporting past speech with said, told, or asked, backshift the tense (am -> was, will -> would, can -> could) and adjust pronouns/time words. Reported questions keep normal statement word order (S + V) with no do/did inversion.",
      zh: "用过去时转述他人话语（said、told、asked）时，从句动词通常需往过去退一时态，并调整人称与时间词；转述疑问句恢复正常陈述语序（主语 + 动词），不再倒装。",
    },
    contrastiveNote: {
      vi: "Hay nhầm say vs tell (tell phải có tân ngữ: told me, còn say đi với that hoặc to me) và quên bỏ đảo ngữ trong câu hỏi tường thuật ('asked where was I').",
      en: "Always follow told with an object (told me), and never invert subject/verb in reported questions.",
      zh: "tell 后必须接宾语（told me），转述疑问句切勿保留倒装语序。",
    },
    examples: [
      {
        target: "She told me that the briefing would start at nine.",
        ipa: "/ʃiː toʊld miː ðæt ðə ˈbriːfɪŋ wʊd stɑːrt æt naɪn/",
        gloss: {
          vi: "Cô ấy nói với tôi rằng buổi họp ngắn sẽ bắt đầu lúc chín giờ.",
          en: "She told me that the briefing would start at nine.",
          zh: "她告诉我简报会九点开始。",
        },
        highlightSpan: [4, 11],
      },
      {
        target: "He asked whether the delivery had arrived.",
        ipa: "/hiː æskt ˈweðər ðə dɪˈlɪvəri hæd əˈraɪvd/",
        gloss: {
          vi: "Anh ấy hỏi liệu kiện hàng đã tới chưa.",
          en: "He asked whether the delivery had arrived.",
          zh: "他问包裹是否已经送达。",
        },
        highlightSpan: [9, 41],
      },
    ],
    commonMistakes: [
      {
        wrong: "She asked me where did the meeting take place.",
        right: "She asked me where the meeting took place.",
        why: {
          vi: "Câu hỏi tường thuật giữ trật tự khẳng định S + V, bỏ trợ động từ did.",
          en: "Reported questions use statement word order without auxiliary did.",
          zh: "间接引语疑问句用陈述语序，去掉助动词 did。",
        },
      },
    ],
    microDrills: [
      {
        id: "en-b1-rep-d1",
        kind: "reflex_choice",
        prompt: {
          vi: "Chọn động từ tường thuật phù hợp với tân ngữ me:",
          en: "Pick the reporting verb that takes the object me:",
          zh: "选择可直接接宾语 me 的转述动词：",
        },
        stem: "Lan ___ me that she could send the notes later.",
        options: ["said", "told", "spoke"],
        answer: "told",
        rationale: {
          vi: "Tell + O + that-clause; say không đi trực tiếp với tân ngữ người.",
          en: "Told takes a direct personal object (told me); said requires to me.",
          zh: "told 可直接接宾语 me，said 需加 to。",
        },
      },
      {
        id: "en-b1-rep-d2",
        kind: "cloze",
        prompt: {
          vi: "Lùi thì từ 'will call' sang lời nói gián tiếp:",
          en: "Backshift 'will call' into reported speech:",
          zh: "将 will call 改为间接引语时态：",
        },
        stem: "He promised he ___ me after lunch.",
        answer: "would call",
        rationale: {
          vi: "Động từ tường thuật ở quá khứ (promised) nên will lùi thành would.",
          en: "Past reporting verb promised backshifts will to would.",
          zh: "主句动词为过去式 promised，will 退为 would。",
        },
      },
      {
        id: "en-b1-rep-d3",
        kind: "spot_error",
        prompt: {
          vi: "Sửa lỗi trật tự từ trong câu hỏi tường thuật:",
          en: "Fix the word order in this reported question:",
          zh: "改正间接疑问句的语序错误：",
        },
        stem: "They asked what time does the bus leave.",
        answer: "They asked what time the bus left.",
        rationale: {
          vi: "Bỏ does và lùi leave thành left theo trật tự S + V.",
          en: "Drop does and backshift leave to left in statement order.",
          zh: "去掉 does 并恢复陈述语序，将 leave 退为 left。",
        },
      },
    ],
  },
  {
    id: "en-b1-relative-clauses",
    version: 1,
    language: "en",
    level: "B1",
    lessonIds: ["en-b1-05", "en-b1-19"],
    pattern: "Relative Clauses (defining vs non-defining)",
    formula: "Defining: N + who/which/that + clause | Non-defining: N, who/which + clause, ...",
    explanation: {
      vi: "Mệnh đề quan hệ xác định (không có dấu phẩy) giúp nhận diện danh từ là ai/cái gì và dùng được that. Mệnh đề không xác định (kẹp giữa hai dấu phẩy) chỉ bổ sung thông tin phụ cho danh từ đã rõ, TUYỆT ĐỐI KHÔNG dùng that và không được bỏ đại từ quan hệ.",
      en: "Defining relative clauses (no commas) identify which noun you mean and allow that. Non-defining clauses (between commas) add extra information about an already clear noun; never use that and never omit the relative pronoun.",
      zh: "限定性定语从句（无逗号）用来界定先行词，可用 that；非限定性定语从句（用逗号隔开）补充附加信息，绝不能用 that，也不能省略关系代词。",
    },
    contrastiveNote: {
      vi: "Lỗi kinh điển của người Việt là giữ lại đại từ tân ngữ thừa ở cuối mệnh đề ('the woman who I met her') hoặc dùng 'that' ngay sau dấu phẩy.",
      en: "Do not repeat a pronoun (her/it) at the end of a relative clause, and never put that after a comma.",
      zh: "不要在定语从句末尾重复代词（如 met her），逗号后也不能用 that。",
    },
    examples: [
      {
        target: "The volunteers who organize the street market live nearby.",
        ipa: "/ðə ˌvɒlənˈtɪərz huː ˈɔːrɡənaɪz ðə striːt ˈmɑːrkɪt lɪv ˈnɪərbaɪ/",
        gloss: {
          vi: "Những tình nguyện viên tổ chức chợ phố sống ngay gần đây.",
          en: "The volunteers who organize the street market live nearby.",
          zh: "组织街头集市的志愿者都住在附近。",
        },
        highlightSpan: [15, 45],
      },
      {
        target: "My neighbour Minh, who runs a bakery, donated fresh bread.",
        ipa: "/maɪ ˈneɪbər mɪn huː rʌnz ə ˈbeɪkəri doʊˈneɪtɪd freʃ bred/",
        gloss: {
          vi: "Hàng xóm Minh của tôi, người mở tiệm bánh, đã tặng bánh mì mới.",
          en: "My neighbour Minh, who runs a bakery, donated fresh bread.",
          zh: "我的邻居明哥开着一家面包店，他捐赠了新鲜面包。",
        },
        highlightSpan: [19, 36],
      },
    ],
    commonMistakes: [
      {
        wrong: "The book, that I borrowed yesterday, has useful maps.",
        right: "The book, which I borrowed yesterday, has useful maps.",
        why: {
          vi: "Sau dấu phẩy (mệnh đề không xác định) không được dùng that; phải dùng which cho vật.",
          en: "Never use that in a non-defining clause after a comma; use which for things.",
          zh: "非限定性定语从句逗号后不能用 that，指物要用 which。",
        },
      },
    ],
    microDrills: [
      {
        id: "en-b1-rel-d1",
        kind: "reflex_choice",
        prompt: {
          vi: "Chọn đại từ quan hệ đúng sau dấu phẩy:",
          en: "Choose the correct relative pronoun after the comma:",
          zh: "选择逗号后正确的关系代词：",
        },
        stem: "Hoi An, ___ attracts thousands of visitors, preserves its old streets.",
        options: ["that", "which", "who"],
        answer: "which",
        rationale: {
          vi: "Mệnh đề không xác định chỉ địa danh dùng which, không dùng that.",
          en: "Non-defining clauses referring to a place require which, never that.",
          zh: "指代地点的非限定性定语从句用 which，不用 that。",
        },
      },
      {
        id: "en-b1-rel-d2",
        kind: "cloze",
        prompt: {
          vi: "Điền đại từ quan hệ chỉ sở hữu (whose):",
          en: "Fill in the possessive relative pronoun:",
          zh: "填入表示所属关系的关系代词：",
        },
        stem: "I spoke to the designer ___ poster won first prize.",
        answer: "whose",
        rationale: {
          vi: "Tấm áp phích của nhà thiết kế -> dùng whose + danh từ.",
          en: "Possession before a noun requires whose.",
          zh: "表示“……的”修饰名词 poster，用 whose。",
        },
      },
      {
        id: "en-b1-rel-d3",
        kind: "spot_error",
        prompt: {
          vi: "Bỏ đại từ thừa trong mệnh đề quan hệ:",
          en: "Remove the redundant pronoun in the relative clause:",
          zh: "删去定语从句中多余的代词：",
        },
        stem: "The speaker who we heard him yesterday was very clear.",
        answer: "The speaker who we heard yesterday was very clear.",
        rationale: {
          vi: "Who đã làm tân ngữ cho heard nên phải bỏ him.",
          en: "Who already serves as the object of heard, so drop him.",
          zh: "who 已经作 heard 的宾语，必须删掉 him。",
        },
      },
    ],
  },
  {
    id: "en-b1-gerund-vs-infinitive",
    version: 1,
    language: "en",
    level: "B1",
    lessonIds: ["en-b1-03", "en-b1-11"],
    pattern: "Gerund vs Infinitive (stop / remember / try)",
    formula: "V + V-ing (past/ongoing activity or experiment) | V + to V (purpose/duty or effort)",
    explanation: {
      vi: "Một số động từ đổi hẳn nghĩa khi đi với V-ing so với to V: stop V-ing (bỏ hẳn việc đang làm) vs stop to V (dừng lại để làm việc khác); remember V-ing (nhớ việc đã xảy ra) vs remember to V (nhớ phải làm); try V-ing (thử cách mới xem sao) vs try to V (cố gắng làm điều khó).",
      en: "Verbs like stop, remember, and try change meaning: stop V-ing (quit) vs stop to V (pause in order to); remember V-ing (recall a past memory) vs remember to V (not forget a task); try V-ing (experiment) vs try to V (make an effort).",
      zh: "stop、remember、try 后接 V-ing 与 to V 意思不同：stop V-ing（停止做）vs stop to V（停下来去做）；remember V-ing（记得做过）vs remember to V（记得要做）；try V-ing（试一试）vs try to V（努力去做）。",
    },
    contrastiveNote: {
      vi: "Tiếng Việt đều dịch 'nhớ khóa cửa' và 'nhớ đã khóa cửa' khá gần nhau, nên cần kiểm tra mốc thời gian: việc chưa làm dùng to V, việc đã xảy ra dùng V-ing.",
      en: "Check whether the second action is a duty still ahead (to V) or a past memory (V-ing).",
      zh: "判断动作是在未来要完成的任务（to V）还是已经发生的记忆（V-ing）。",
    },
    examples: [
      {
        target: "Please remember to lock the lab before you leave.",
        ipa: "/pliːz rɪˈmembər tuː lɒk ðə læb bɪˈfɔːr juː liːv/",
        gloss: {
          vi: "Nhớ khóa cửa phòng lab trước khi bạn về nhé.",
          en: "Please remember to lock the lab before you leave.",
          zh: "离开前请记得锁好实验室的门。",
        },
        highlightSpan: [7, 23],
      },
      {
        target: "We stopped to buy water halfway up the hill.",
        ipa: "/wiː stɒpt tuː baɪ ˈwɔːtər ˌhɑːfˈweɪ ʌp ðə hɪl/",
        gloss: {
          vi: "Chúng tôi dừng chân lại để mua nước giữa dốc đồi.",
          en: "We stopped to buy water halfway up the hill.",
          zh: "我们爬到半山腰时停下来买水。",
        },
        highlightSpan: [3, 17],
      },
    ],
    commonMistakes: [
      {
        wrong: "He stopped to smoke two years ago for his health.",
        right: "He stopped smoking two years ago for his health.",
        why: {
          vi: "Bỏ hẳn thói quen hút thuốc phải dùng stop + V-ing (stopped smoking); stopped to smoke lại có nghĩa là dừng lại để hút.",
          en: "Quitting a habit uses stop + V-ing (stopped smoking); stop to smoke means pausing in order to smoke.",
          zh: "戒掉习惯用 stop + V-ing（stopped smoking），stop to smoke 表示停下来去抽烟。",
        },
      },
    ],
    microDrills: [
      {
        id: "en-b1-gerinf-d1",
        kind: "reflex_choice",
        prompt: {
          vi: "Chọn nghĩa 'nhớ việc đã từng làm trong quá khứ':",
          en: "Choose the form for recalling a past memory:",
          zh: "选择表示“记得做过某事”的形式：",
        },
        stem: "I clearly remember ___ you at the conference last spring.",
        options: ["to meet", "meeting", "meet"],
        answer: "meeting",
        rationale: {
          vi: "Nhớ lại sự việc đã xảy ra dùng remember + V-ing -> meeting.",
          en: "Recalling a past event takes remember + V-ing -> meeting.",
          zh: "回忆过去发生的事用 remember + V-ing（meeting）。",
        },
      },
      {
        id: "en-b1-gerinf-d2",
        kind: "cloze",
        prompt: {
          vi: "Điền dạng 'thử một giải pháp khác' của restart:",
          en: "Fill in the experimental 'try + V-ing' form of restart:",
          zh: "填入表示“尝试一种方法”的 restart 形式：",
        },
        stem: "If the screen freezes, try ___ the router first.",
        answer: "restarting",
        rationale: {
          vi: "Thử xem cách đó có hiệu quả không dùng try + V-ing -> restarting.",
          en: "Testing a possible solution uses try + V-ing -> restarting.",
          zh: "尝试某个办法看是否有效，用 try + V-ing（restarting）。",
        },
      },
      {
        id: "en-b1-gerinf-d3",
        kind: "spot_error",
        prompt: {
          vi: "Sửa câu sau để diễn đạt 'nhớ gửi tệp trước 5 giờ':",
          en: "Fix the sentence to mean 'do not forget to send':",
          zh: "改正句子以表达“记得在五点前发送”：",
        },
        stem: "Remember sending the invoice before five.",
        answer: "Remember to send the invoice before five.",
        rationale: {
          vi: "Nhắc việc chưa làm phải dùng remember + to V (to send).",
          en: "A reminder for an upcoming task requires remember + to V.",
          zh: "提醒还未做的任务必须用 remember + to V（to send）。",
        },
      },
    ],
  },
  {
    id: "en-b1-used-to-family",
    version: 1,
    language: "en",
    level: "B1",
    lessonIds: ["en-b1-06", "en-b1-09"],
    pattern: "used to / be used to / get used to",
    formula: "used to + V (past habit) | be/get used to + N / V-ing (accustomed to)",
    explanation: {
      vi: "Phân biệt ba cấu trúc rất hay nhầm: used to + V nguyên mẫu diễn tả thói quen quá khứ nay không còn; be used to + N/V-ing là đã quen với việc gì; get used to + N/V-ing là đang dần làm quen với việc gì.",
      en: "Distinguish three forms: used to + base verb describes a past habit no longer true; be used to + noun/V-ing means already accustomed; get used to + noun/V-ing means gradually becoming accustomed.",
      zh: "区分三种易混结构：used to + 动词原形表过去常做而现在不再做；be used to + 名词/V-ing 表已经习惯；get used to + 名词/V-ing 表正在逐渐适应。",
    },
    contrastiveNote: {
      vi: "Trong be/get used to, từ 'to' là giới từ chứ không phải dấu hiệu động từ nguyên mẫu, nên phía sau PHẢI là danh từ hoặc V-ing.",
      en: "In be/get used to, to is a preposition, so any verb after it must be V-ing.",
      zh: "在 be/get used to 中，to 是介词，后面接动词时必须用 V-ing。",
    },
    examples: [
      {
        target: "This quiet lane used to have a small bookshop.",
        ipa: "/ðɪs ˈkwaɪət leɪn juːst tuː hæv ə smɔːl ˈbʊkʃɒp/",
        gloss: {
          vi: "Con hẻm yên tĩnh này trước đây từng có một hiệu sách nhỏ.",
          en: "This quiet lane used to have a small bookshop.",
          zh: "这条安静的小巷过去曾有一家小书店。",
        },
        highlightSpan: [16, 28],
      },
      {
        target: "She is used to commuting by train every morning.",
        ipa: "/ʃiː ɪz juːst tuː kəˈmjuːtɪŋ baɪ treɪn ˈevri ˈmɔːrnɪŋ/",
        gloss: {
          vi: "Cô ấy đã quen đi làm bằng tàu mỗi sáng.",
          en: "She is used to commuting by train every morning.",
          zh: "她已经习惯每天早上坐火车通勤。",
        },
        highlightSpan: [4, 24],
      },
    ],
    commonMistakes: [
      {
        wrong: "I am used to wake up early for class.",
        right: "I am used to waking up early for class.",
        why: {
          vi: "Sau be used to phải dùng V-ing (waking up), không dùng động từ nguyên mẫu.",
          en: "Be used to requires V-ing (waking up), not a base verb.",
          zh: "be used to 后必须接 V-ing（waking up），不能接动词原形。",
        },
      },
    ],
    microDrills: [
      {
        id: "en-b1-used-d1",
        kind: "reflex_choice",
        prompt: {
          vi: "Chọn dạng đúng cho quá trình đang dần quen:",
          en: "Choose the form for gradually adapting:",
          zh: "选择表示“逐渐习惯”的正确形式：",
        },
        stem: "It took a month to get used to ___ on the left.",
        options: ["drive", "driving", "drove"],
        answer: "driving",
        rationale: {
          vi: "Get used to + V-ing -> driving.",
          en: "Get used to is followed by V-ing -> driving.",
          zh: "get used to 后接动名词 driving。",
        },
      },
      {
        id: "en-b1-used-d2",
        kind: "cloze",
        prompt: {
          vi: "Điền phủ định của used to (chú ý bỏ -d sau didn't):",
          en: "Fill in the negative past habit with didn't:",
          zh: "填入 used to 的否定形式（didn't 后去掉 d）：",
        },
        stem: "We didn't ___ like spicy soup, but now we love it.",
        answer: "use to",
        rationale: {
          vi: "Sau didn't động từ về nguyên mẫu -> didn't use to.",
          en: "After didn't, use the base form -> didn't use to.",
          zh: "didn't 后用原形 use to。",
        },
      },
      {
        id: "en-b1-used-d3",
        kind: "spot_error",
        prompt: {
          vi: "Sửa lỗi sau be used to:",
          en: "Fix the verb form after be used to:",
          zh: "改正 be used to 后的动词形式：",
        },
        stem: "They are used to work in shared rooms.",
        answer: "They are used to working in shared rooms.",
        rationale: {
          vi: "Đổi work thành working sau giới từ to của be used to.",
          en: "Change work to working after be used to.",
          zh: "将 work 改为动名词 working。",
        },
      },
    ],
  },
  {
    id: "en-b1-future-perfect-continuous",
    version: 1,
    language: "en",
    level: "B1",
    lessonIds: ["en-b1-10", "en-b1-12"],
    pattern: "Future Continuous & Future Perfect",
    formula: "will be + V-ing (in progress at a future time) | will have + V3 (finished before a future deadline)",
    explanation: {
      vi: "Dùng Future Continuous (will be + V-ing) cho hành động đang diễn ra tại một thời điểm cụ thể trong tương lai (At 9 p.m. tomorrow, I will be flying). Dùng Future Perfect (will have + V3) cho hành động đã hoàn tất trước một hạn chót tương lai (By Friday, we will have finished).",
      en: "Use Future Continuous (will be + V-ing) for an action in progress at a specific future moment. Use Future Perfect (will have + V3) for an action completed before a future deadline (often with by + time).",
      zh: "将来进行时（will be + V-ing）表未来某时刻正在进行的动作；将来完成时（will have + V3）表在未来某截止时间之前已经完成的动作（常配 by + 时间）。",
    },
    contrastiveNote: {
      vi: "Gặp 'by + mốc tương lai' (by 5 p.m., by next month) là tín hiệu mạnh của Future Perfect (will have + V3), không chỉ dùng will + V đơn giản.",
      en: "The marker by + future deadline strongly signals Future Perfect (will have + V3).",
      zh: "看到 by + 将来时间节点，优先考虑将来完成时 will have + V3。",
    },
    examples: [
      {
        target: "By Friday afternoon, the team will have completed the prototype.",
        ipa: "/baɪ ˈfraɪdeɪ ˌɑːftərˈnuːn ðə tiːm wɪl hæv kəmˈpliːtɪd ðə ˈproʊtətaɪp/",
        gloss: {
          vi: "Tính đến chiều thứ Sáu, cả nhóm sẽ đã hoàn thành bản mẫu.",
          en: "By Friday afternoon, the team will have completed the prototype.",
          zh: "到周五下午前，团队将已经完成原型。",
        },
        highlightSpan: [30, 49],
      },
      {
        target: "This time tomorrow, we will be presenting our results.",
        ipa: "/ðɪs taɪm təˈmɒroʊ wiː wɪl biː prɪˈzentɪŋ aʊər rɪˈzʌlts/",
        gloss: {
          vi: "Vào giờ này ngày mai, chúng tôi sẽ đang trình bày kết quả.",
          en: "This time tomorrow, we will be presenting our results.",
          zh: "明天这个时候，我们正在展示结果。",
        },
        highlightSpan: [23, 41],
      },
    ],
    commonMistakes: [
      {
        wrong: "By next June, she will finish her degree already.",
        right: "By next June, she will have finished her degree.",
        why: {
          vi: "Diễn tả kết quả đã xong trước mốc tương lai By next June phải dùng will have + V3.",
          en: "Use will have finished for completion before a future deadline with by.",
          zh: "在未来截止时间前完成需用将来完成时 will have finished。",
        },
      },
    ],
    microDrills: [
      {
        id: "en-b1-futpc-d1",
        kind: "reflex_choice",
        prompt: {
          vi: "Chọn thì đúng cho mốc hạn chót 'By 6 p.m.':",
          en: "Pick the tense for the deadline 'By 6 p.m.':",
          zh: "选择搭配截止时间 By 6 p.m. 的时态：",
        },
        stem: "By 6 p.m., I ___ all the emails.",
        options: ["will be answering", "will have answered", "answered"],
        answer: "will have answered",
        rationale: {
          vi: "By 6 p.m. nhấn mạnh đã xử lý xong trước 6 giờ -> will have answered.",
          en: "By 6 p.m. points to completion before a future time -> will have answered.",
          zh: "By 6 p.m. 表示在六点前已完成，用 will have answered。",
        },
      },
      {
        id: "en-b1-futpc-d2",
        kind: "cloze",
        prompt: {
          vi: "Điền Future Continuous của travel:",
          en: "Fill in the Future Continuous of travel:",
          zh: "填入 travel 的将来进行时：",
        },
        stem: "At 8 a.m. tomorrow, they ___ to Hue by train.",
        answer: "will be travelling",
        rationale: {
          vi: "Hành động đang diễn ra đúng 8 giờ sáng mai -> will be travelling.",
          en: "An action in progress at a stated future time uses will be + V-ing.",
          zh: "明天上午八点正在进行的动作用 will be + V-ing。",
        },
      },
      {
        id: "en-b1-futpc-d3",
        kind: "spot_error",
        prompt: {
          vi: "Sửa lỗi thiếu V3 trong Future Perfect:",
          en: "Fix the Future Perfect verb form:",
          zh: "改正将来完成时的动词形式：",
        },
        stem: "By December, we will have build twenty classrooms.",
        answer: "By December, we will have built twenty classrooms.",
        rationale: {
          vi: "Sau will have cần phân từ hai built, không dùng build.",
          en: "Future Perfect requires past participle built after will have.",
          zh: "will have 后必须用过去分词 built。",
        },
      },
    ],
  },
  {
    id: "en-b2-conditionals-3-mixed",
    version: 1,
    language: "en",
    level: "B2",
    lessonIds: ["en-b2-02", "en-b2-12"],
    pattern: "Third & Mixed Conditionals",
    formula: "Type 3: If + had + V3, would have + V3 | Mixed: If + had + V3, would + V (now)",
    explanation: {
      vi: "Điều kiện loại 3 tiếc nuối một việc đã không xảy ra trong quá khứ và kết quả quá khứ (If we had checked, we would have caught the error). Điều kiện hỗn hợp nối nguyên nhân quá khứ với kết quả hiện tại (If she had accepted the offer, she would live in Tokyo now).",
      en: "Third conditional imagines a different past and past result (If + had + V3, would have + V3). Mixed conditional links a past unreal condition to a present result (If + had + V3, would + base verb now).",
      zh: "第三条件句假设与过去事实相反的条件和过去结果（If + had + V3, would have + V3）；混合条件句把过去未发生的条件与现在结果相连（If + had + V3, would + 动词原形）。",
    },
    contrastiveNote: {
      vi: "Đừng nhồi 'would have' vào cả hai vế; vế If luôn dùng quá khứ hoàn thành (had + V3), chỉ vế kết quả mới dùng would have + V3 hoặc would + V.",
      en: "Keep had + V3 in the if-clause; never write If I would have known.",
      zh: "if 从句只能用 had + V3，绝不能写成 If I would have。",
    },
    examples: [
      {
        target: "If the team had tested the battery earlier, they would have avoided the delay.",
        ipa: "/ɪf ðə tiːm hæd ˈtestɪd ðə ˈbætəri ˈɜːrliər ðeɪ wʊd hæv əˈvɔɪdɪd ðə dɪˈleɪ/",
        gloss: {
          vi: "Giá mà nhóm kiểm tra pin sớm hơn, họ đã tránh được sự chậm trễ rồi.",
          en: "If the team had tested the battery earlier, they would have avoided the delay.",
          zh: "如果团队早点测试电池，就能避免那次延误。",
        },
        highlightSpan: [12, 22],
      },
      {
        target: "If I had saved those notes, I would have the figures ready now.",
        ipa: "/ɪf aɪ hæd seɪvd ðoʊz noʊts aɪ wʊd hæv ðə ˈfɪɡjərz ˈredi naʊ/",
        gloss: {
          vi: "Giá mà tôi lưu các ghi chú đó, bây giờ tôi đã có sẵn số liệu rồi.",
          en: "If I had saved those notes, I would have the figures ready now.",
          zh: "如果我当初保存了那些笔记，现在手头就有数据了。",
        },
        highlightSpan: [30, 40],
      },
    ],
    commonMistakes: [
      {
        wrong: "If she would have left earlier, she would have caught the ferry.",
        right: "If she had left earlier, she would have caught the ferry.",
        why: {
          vi: "Mệnh đề If loại 3 dùng quá khứ hoàn thành had left, không dùng would have left.",
          en: "The Type 3 if-clause takes Past Perfect (had left), not would have.",
          zh: "第三条件句的 if 从句必须用过去完成时 had left。",
        },
      },
    ],
    microDrills: [
      {
        id: "en-b2-cond3m-d1",
        kind: "reflex_choice",
        prompt: {
          vi: "Chọn vế kết quả hiện tại cho câu điều kiện hỗn hợp:",
          en: "Choose the present-result clause for this mixed conditional:",
          zh: "为这个混合条件句选择表示现在结果的主句：",
        },
        stem: "If he had taken that course, he ___ more confident today.",
        options: ["would feel", "would have felt", "will feel"],
        answer: "would feel",
        rationale: {
          vi: "Có trạng từ today chỉ kết quả ở hiện tại -> dùng would + V (would feel).",
          en: "Today signals a present result from a past condition -> would feel.",
          zh: "today 表明结果在现在，混合条件句主句用 would feel。",
        },
      },
      {
        id: "en-b2-cond3m-d2",
        kind: "cloze",
        prompt: {
          vi: "Điền mệnh đề If loại 3 của check:",
          en: "Fill in the Type 3 if-clause with check:",
          zh: "用 check 补全第三条件句的 if 从句：",
        },
        stem: "If you ___ the schedule, you would have noticed the room change.",
        answer: "had checked",
        rationale: {
          vi: "Mệnh đề If loại 3 luôn là had + V3 -> had checked.",
          en: "Type 3 if-clause requires Past Perfect -> had checked.",
          zh: "第三条件句 if 从句用过去完成时 had checked。",
        },
      },
      {
        id: "en-b2-cond3m-d3",
        kind: "spot_error",
        prompt: {
          vi: "Sửa lỗi dùng would have trong mệnh đề If:",
          en: "Fix the if-clause error:",
          zh: "改正 if 从句中的错误：",
        },
        stem: "If we would have booked sooner, the seats would have cost less.",
        answer: "If we had booked sooner, the seats would have cost less.",
        rationale: {
          vi: "Thay would have booked bằng had booked trong mệnh đề điều kiện.",
          en: "Replace would have booked with had booked in the if-clause.",
          zh: "将 if 从句中的 would have booked 改为 had booked。",
        },
      },
    ],
  },
  {
    id: "en-b2-modals-of-deduction",
    version: 1,
    language: "en",
    level: "B2",
    lessonIds: ["en-b2-04", "en-b2-06"],
    pattern: "Modals of Deduction (must / might / can't have)",
    formula: "S + must / might / could / can't + have + V3 (past deduction)",
    explanation: {
      vi: "Dùng động từ khuyết thiếu + have + V3 để suy luận về chuyện đã xảy ra dựa trên bằng chứng: must have + V3 (chắc chắn đã), might/could have + V3 (có lẽ đã), can't/couldn't have + V3 (chắc chắn không thể nào đã).",
      en: "Use modal + have + V3 to deduce what happened in the past from evidence: must have (almost certain it happened), might/could have (possible), can't/couldn't have (impossible). Do not use mustn't have for deduction.",
      zh: "情态动词 + have + V3 表示对过去事情的推测：must have（一定做了）、might/could have（可能做了）、can't/couldn't have（绝不可能做了）。表否定推测用 can't have，不用 mustn't have。",
    },
    contrastiveNote: {
      vi: "Phủ định của 'must have' khi suy luận là 'can't have', KHÔNG phải 'mustn't have' (tiếng Việt hay dịch từng chữ 'chắc không' thành mustn't).",
      en: "The opposite of deductive must have is can't have, never mustn't have.",
      zh: "must have 表推测时的反义形式是 can't have，绝不是 mustn't have。",
    },
    examples: [
      {
        target: "She must have uploaded the slides before the power cut.",
        ipa: "/ʃiː mʌst hæv ˌʌpˈloʊdɪd ðə slaɪdz bɪˈfɔːr ðə ˈpaʊər kʌt/",
        gloss: {
          vi: "Chắc chắn cô ấy đã tải slide lên trước lúc mất điện.",
          en: "She must have uploaded the slides before the power cut.",
          zh: "她一定在停电前就把幻灯片上传好了。",
        },
        highlightSpan: [4, 22],
      },
      {
        target: "He can't have deleted the file because his laptop was locked.",
        ipa: "/hiː kɑːnt hæv dɪˈliːtɪd ðə faɪl bɪˈkɒz hɪz ˈlæptɒp wəz lɒkt/",
        gloss: {
          vi: "Anh ấy không thể nào đã xóa tệp vì máy tính của anh ấy bị khóa.",
          en: "He can't have deleted the file because his laptop was locked.",
          zh: "他绝不可能删了文件，因为他的笔记本一直锁着。",
        },
        highlightSpan: [3, 21],
      },
    ],
    commonMistakes: [
      {
        wrong: "They mustn't have heard the bell because the door is still locked.",
        right: "They can't have heard the bell because the door is still locked.",
        why: {
          vi: "Suy luận phủ định chắc chắn không thể xảy ra dùng can't have, không dùng mustn't have.",
          en: "Use can't have for negative certainty about the past, not mustn't have.",
          zh: "对过去的否定推测要用 can't have，不能用 mustn't have。",
        },
      },
    ],
    microDrills: [
      {
        id: "en-b2-deduct-d1",
        kind: "reflex_choice",
        prompt: {
          vi: "Chọn cấu trúc suy luận 'chắc chắn không thể nào đã':",
          en: "Pick the modal for negative certainty in the past:",
          zh: "选择对过去表“绝不可能”的推测结构：",
        },
        stem: "The streets are completely dry, so it ___ rained last night.",
        options: ["mustn't have", "can't have", "must have"],
        answer: "can't have",
        rationale: {
          vi: "Đường khô ráo chứng tỏ chắc chắn tối qua không mưa -> can't have.",
          en: "Dry streets prove rain was impossible -> can't have.",
          zh: "路面干燥证明昨晚绝不可能下过雨，用 can't have。",
        },
      },
      {
        id: "en-b2-deduct-d2",
        kind: "cloze",
        prompt: {
          vi: "Điền suy luận 'có lẽ đã quên' với might:",
          en: "Fill in 'possibly forgot' using might:",
          zh: "用 might 补全“可能忘了”：",
        },
        stem: "Minh isn't replying; he ___ his phone on silent.",
        answer: "might have left",
        rationale: {
          vi: "Suy đoán khả năng trong quá khứ: might have + V3 (left).",
          en: "Past possibility uses might have + past participle (left).",
          zh: "推测过去可能性用 might have + 过去分词 left。",
        },
      },
      {
        id: "en-b2-deduct-d3",
        kind: "spot_error",
        prompt: {
          vi: "Sửa lỗi chia động từ sau must have:",
          en: "Fix the past participle after must have:",
          zh: "改正 must have 后的动词形式：",
        },
        stem: "Someone must have take the spare adapter.",
        answer: "Someone must have taken the spare adapter.",
        rationale: {
          vi: "Sau must have bắt buộc dùng V3 taken.",
          en: "Must have requires past participle taken.",
          zh: "must have 后必须用过去分词 taken。",
        },
      },
    ],
  },
  {
    id: "en-b2-wish-if-only",
    version: 1,
    language: "en",
    level: "B2",
    lessonIds: ["en-b2-02", "en-b2-08"],
    pattern: "wish / if only (present, past, annoyance)",
    formula: "wish + Past Simple (present) | wish + had + V3 (past regret) | wish + would + V (change behavior)",
    explanation: {
      vi: "Sau wish / if only luôn lùi một thì: ước trái hiện tại dùng Past Simple (I wish I spoke Chinese fluently); tiếc nuối quá khứ dùng Past Perfect (I wish I had listened); phàn nàn mong ai/điều gì thay đổi dùng would + V (I wish it would stop raining).",
      en: "Backshift after wish / if only: Past Simple for present wishes, Past Perfect (had + V3) for past regrets, and would + verb to express annoyance or desire for someone/something else to change.",
      zh: "wish / if only 后的从句需退一时态：对现在的愿望用一般过去时；对过去的懊悔用过去完成时（had + V3）；抱怨并希望他人或外界改变用 would + 动词原形。",
    },
    contrastiveNote: {
      vi: "Không dùng 'I wish I would...' cho chính mình khi nói về điều không tự kiểm soát được; dùng Past Simple hoặc could ('I wish I could join').",
      en: "Avoid I wish I would; use could or Past Simple when the subject is the same.",
      zh: "主语相同时不用 I wish I would，改用 could 或一般过去时。",
    },
    examples: [
      {
        target: "I wish the tool library stayed open on Sunday evenings.",
        ipa: "/aɪ wɪʃ ðə tuːl ˈlaɪbreri steɪd ˈoʊpən ɒn ˈsʌndeɪ ˈiːvnɪŋz/",
        gloss: {
          vi: "Ước gì thư viện dụng cụ mở cửa vào tối Chủ nhật.",
          en: "I wish the tool library stayed open on Sunday evenings.",
          zh: "真希望工具图书馆周日晚上也开放。",
        },
        highlightSpan: [2, 30],
      },
      {
        target: "If only we had negotiated the timeline before signing.",
        ipa: "/ɪf ˈoʊnli wiː hæd nɪˈɡoʊʃieɪtɪd ðə ˈtaɪmlaɪn bɪˈfɔːr ˈsaɪnɪŋ/",
        gloss: {
          vi: "Giá như chúng ta thương lượng tiến độ trước khi ký.",
          en: "If only we had negotiated the timeline before signing.",
          zh: "要是我们在签字前就谈好时间表就好了。",
        },
        highlightSpan: [0, 25],
      },
    ],
    commonMistakes: [
      {
        wrong: "I wish I didn't miss the train yesterday.",
        right: "I wish I hadn't missed the train yesterday.",
        why: {
          vi: "Tiếc nuối chuyện đã xảy ra hôm qua (quá khứ) phải lùi về quá khứ hoàn thành hadn't missed.",
          en: "Regret about yesterday requires Past Perfect (hadn't missed), not Past Simple.",
          zh: "对昨天发生的事表示后悔，必须用过去完成时 hadn't missed。",
        },
      },
    ],
    microDrills: [
      {
        id: "en-b2-wish-d1",
        kind: "reflex_choice",
        prompt: {
          vi: "Chọn dạng đúng cho nỗi tiếc nuối trong quá khứ:",
          en: "Choose the form for a past regret:",
          zh: "选择表示对过去遗憾的形式：",
        },
        stem: "If only I ___ a backup copy before updating.",
        options: ["made", "had made", "would make"],
        answer: "had made",
        rationale: {
          vi: "Tiếc việc đã không làm trong quá khứ dùng had + V3 -> had made.",
          en: "Past regret after if only uses Past Perfect -> had made.",
          zh: "对过去的懊悔用过去完成时 had made。",
        },
      },
      {
        id: "en-b2-wish-d2",
        kind: "cloze",
        prompt: {
          vi: "Điền động từ lùi thì cho ước muốn hiện tại (have):",
          en: "Fill in the present-wish verb form of have:",
          zh: "填入表达现在愿望的 have 形式：",
        },
        stem: "She wishes she ___ more space for her workshop.",
        answer: "had",
        rationale: {
          vi: "Ước trái thực tế hiện tại dùng Past Simple -> had.",
          en: "Present unreal wishes take Past Simple -> had.",
          zh: "与现在相反的愿望用一般过去时 had。",
        },
      },
      {
        id: "en-b2-wish-d3",
        kind: "spot_error",
        prompt: {
          vi: "Sửa lỗi không lùi thì sau wish:",
          en: "Fix the tense after wish:",
          zh: "改正 wish 后的时态错误：",
        },
        stem: "I wish he will stop interrupting during meetings.",
        answer: "I wish he would stop interrupting during meetings.",
        rationale: {
          vi: "Mong người khác thay đổi hành vi gây khó chịu dùng would, không dùng will.",
          en: "Use would (not will) after wish for annoyance about another person's habit.",
          zh: "wish 后抱怨他人行为用 would，不用 will。",
        },
      },
    ],
  },
  {
    id: "en-b2-inversion-emphasis",
    version: 1,
    language: "en",
    level: "B2",
    lessonIds: ["en-b2-06", "en-b2-19"],
    pattern: "Negative & Restrictive Inversion",
    formula: "Never / Rarely / Not only / Little / Hardly + Auxiliary + S + V",
    explanation: {
      vi: "Khi đưa trạng từ phủ định hoặc giới hạn lên đầu câu để nhấn mạnh trong văn phong trang trọng/học thuật (Never, Rarely, Not only, Little, Seldom, Only after...), phải đảo trợ động từ lên trước chủ ngữ giống trật tự câu hỏi.",
      en: "When placing negative or restrictive adverbs at the start of a sentence for formal emphasis (Never, Rarely, Not only, Little, Seldom, Only after...), invert the auxiliary verb before the subject.",
      zh: "将否定或限制性副词（Never、Rarely、Not only、Little、Seldom 等）置于句首加强语气时，主句必须部分倒装，将助动词提到主语前。",
    },
    contrastiveNote: {
      vi: "Nhiều bạn nhớ đảo ở vế đầu 'Not only did he...' nhưng lại quên dùng trợ động từ do/does/did khi động từ thường không có trợ từ sẵn.",
      en: "Insert do/does/did when inverting a simple tense with no existing auxiliary.",
      zh: "一般现在或一般过去时倒装时，必须补出助动词 do/does/did。",
    },
    examples: [
      {
        target: "Not only did the headline exaggerate the trend, but it also omitted the sample size.",
        ipa: "/nɒt ˈoʊnli dɪd ðə ˈhedlaɪn ɪɡˈzædʒəreɪt ðə trend bʌt ɪt ˈɔːlsoʊ əˈmɪtɪd ðə ˈsæmpl saɪz/",
        gloss: {
          vi: "Tiêu đề không chỉ phóng đại xu hướng mà còn bỏ qua cỡ mẫu.",
          en: "Not only did the headline exaggerate the trend, but it also omitted the sample size.",
          zh: "标题不仅夸大了趋势，还省略了样本量。",
        },
        highlightSpan: [0, 25],
      },
      {
        target: "Rarely have I read a briefing so clear and concise.",
        ipa: "/ˈreərli hæv aɪ red ə ˈbriːfɪŋ soʊ klɪər ænd kənˈsaɪs/",
        gloss: {
          vi: "Hiếm khi nào tôi đọc được bản tóm tắt rõ ràng và súc tích đến vậy.",
          en: "Rarely have I read a briefing so clear and concise.",
          zh: "我很少读到如此清晰简练的简报。",
        },
        highlightSpan: [0, 13],
      },
    ],
    commonMistakes: [
      {
        wrong: "Never I have seen such a thorough report.",
        right: "Never have I seen such a thorough report.",
        why: {
          vi: "Sau Never ở đầu câu phải đảo trợ động từ have lên trước chủ ngữ I.",
          en: "Invert have before I after initial Never.",
          zh: "Never 位于句首时必须把助动词 have 提到主语 I 之前。",
        },
      },
    ],
    microDrills: [
      {
        id: "en-b2-inv-d1",
        kind: "reflex_choice",
        prompt: {
          vi: "Chọn cụm đảo ngữ chuẩn sau Little:",
          en: "Choose the inverted clause after Little:",
          zh: "选择 Little 后的正确倒装结构：",
        },
        stem: "Little ___ that the figures were outdated.",
        options: ["they knew", "did they know", "they did know"],
        answer: "did they know",
        rationale: {
          vi: "Đảo ngữ quá khứ đơn dùng did + S + V nguyên mẫu -> did they know.",
          en: "Past Simple inversion uses did + subject + base verb -> did they know.",
          zh: "一般过去时倒装为 did + 主语 + 动词原形（did they know）。",
        },
      },
      {
        id: "en-b2-inv-d2",
        kind: "cloze",
        prompt: {
          vi: "Điền trợ động từ đảo ngữ cho 'Not only ___ she lead the project':",
          en: "Fill in the past auxiliary for inversion:",
          zh: "填入一般过去时倒装助动词：",
        },
        stem: "Not only ___ she lead the review, she also trained the new staff.",
        answer: "did",
        rationale: {
          vi: "Vế sau ở quá khứ (trained) và động từ lead nguyên mẫu -> cần did.",
          en: "Past context with base verb lead requires auxiliary did.",
          zh: "根据后文过去式 trained 及原形 lead，填入 did。",
        },
      },
      {
        id: "en-b2-inv-d3",
        kind: "spot_error",
        prompt: {
          vi: "Sửa lỗi thiếu đảo ngữ sau Seldom:",
          en: "Fix the missing inversion after Seldom:",
          zh: "改正 Seldom 后漏掉倒装的错误：",
        },
        stem: "Seldom we receive feedback this detailed.",
        answer: "Seldom do we receive feedback this detailed.",
        rationale: {
          vi: "Thêm trợ động từ do trước chủ ngữ we.",
          en: "Insert auxiliary do before subject we.",
          zh: "在主语 we 前补上助动词 do。",
        },
      },
    ],
  },
  {
    id: "en-b2-cleft-sentences",
    version: 1,
    language: "en",
    level: "B2",
    lessonIds: ["en-b2-03", "en-b2-09"],
    pattern: "Cleft Sentences (It is ... that / What ... is)",
    formula: "It + is/was + Focused Element + that/who + clause | What + S + V + is/was + Focused Element",
    explanation: {
      vi: "Câu chẻ tách một câu đơn thành hai phần để chiếu đèn vào đúng thông tin muốn nhấn mạnh (người, nguyên nhân, thời điểm). Hai mẫu thông dụng nhất là It-cleft (It was the missing date that misled readers) và What-cleft (What matters most is transparent sourcing).",
      en: "Cleft sentences split a clause to spotlight one piece of information. The two core patterns are It-clefts (It was X that/who...) and What-clefts (What + S + V + is/was + X).",
      zh: "分裂句通过拆分句子来突出想要强调的成分。最常用两种句型为 It 强调句（It is/was + 强调部分 + that/who...）和 What 引导的主语从句强调句（What... is/was...）。",
    },
    contrastiveNote: {
      vi: "Người Việt hay viết 'It was yesterday when we met' thay vì 'that'. Trong It-cleft chuẩn, luôn dùng that (hoặc who cho người), không dùng when/where.",
      en: "Use that (not when or where) to link the second half of an It-cleft.",
      zh: "It 强调句中，即使强调时间或地点也用 that，不用 when 或 where。",
    },
    examples: [
      {
        target: "It was the incomplete label that confused museum visitors.",
        ipa: "/ɪt wəz ði ˌɪnkəmˈpliːt ˈleɪbl ðæt kənˈfjuːzd mjuːˈziːəm ˈvɪzɪtərz/",
        gloss: {
          vi: "Chính tấm nhãn thiếu thông tin đã khiến khách tham quan bảo tàng bối rối.",
          en: "It was the incomplete label that confused museum visitors.",
          zh: "正是那张不完整的说明标签让博物馆参观者感到困惑。",
        },
        highlightSpan: [0, 32],
      },
      {
        target: "What the two accounts share is a focus on local trade.",
        ipa: "/wɒt ðə tuː əˈkaʊnts ʃeər ɪz ə ˈfoʊkəs ɒn ˈloʊkl treɪd/",
        gloss: {
          vi: "Điều hai bản ghi chép có chung chính là trọng tâm vào thương mại địa phương.",
          en: "What the two accounts share is a focus on local trade.",
          zh: "这两份记述的共同之处在于都聚焦本地贸易。",
        },
        highlightSpan: [0, 30],
      },
    ],
    commonMistakes: [
      {
        wrong: "It was in 2019 when the archive opened to the public.",
        right: "It was in 2019 that the archive opened to the public.",
        why: {
          vi: "Trong câu chẻ It was + trạng ngữ thời gian, từ nối chuẩn là that chứ không phải when.",
          en: "It-clefts take that (not when) even when focusing on a time phrase.",
          zh: "强调时间状语时，It 强调句依然用 that 而不用 when。",
        },
      },
    ],
    microDrills: [
      {
        id: "en-b2-cleft-d1",
        kind: "reflex_choice",
        prompt: {
          vi: "Chọn từ nối chuẩn trong câu chẻ It-cleft:",
          en: "Choose the standard connector in this It-cleft:",
          zh: "选择 It 强调句中的标准连接词：",
        },
        stem: "It was at the south gate ___ the guide waited for us.",
        options: ["where", "that", "which"],
        answer: "that",
        rationale: {
          vi: "It-cleft nhấn mạnh trạng ngữ nơi chốn vẫn dùng that.",
          en: "Use that after a focused prepositional phrase in an It-cleft.",
          zh: "强调地点状语时，It 强调句用 that。",
        },
      },
      {
        id: "en-b2-cleft-d2",
        kind: "cloze",
        prompt: {
          vi: "Điền từ mở đầu cho What-cleft:",
          en: "Fill in the opener for this What-cleft:",
          zh: "填入 What 强调句的开头词：",
        },
        stem: "___ we need right now is verified data.",
        answer: "What",
        rationale: {
          vi: "What + S + V + is + danh từ nhấn mạnh điều cần thiết.",
          en: "What + subject + verb + is puts focus on verified data.",
          zh: "What 引导主语从句，突出后文的 verified data。",
        },
      },
      {
        id: "en-b2-cleft-d3",
        kind: "spot_error",
        prompt: {
          vi: "Sửa từ nối sai trong câu chẻ:",
          en: "Fix the cleft sentence connector:",
          zh: "改正强调句中的连接词错误：",
        },
        stem: "It was last Tuesday when they signed the charter.",
        answer: "It was last Tuesday that they signed the charter.",
        rationale: {
          vi: "Đổi when thành that trong cấu trúc It was ... that.",
          en: "Replace when with that in the It-cleft structure.",
          zh: "将 when 改为 that。",
        },
      },
    ],
  },
  {
    id: "en-b2-participle-clauses",
    version: 1,
    language: "en",
    level: "B2",
    lessonIds: ["en-b2-01", "en-b2-15"],
    pattern: "Participle Clauses (V-ing / V3 / Having + V3)",
    formula: "V-ing (active) / V3 (passive) / Having + V3 (earlier action), S + main clause",
    explanation: {
      vi: "Mệnh đề phân từ giúp rút gọn mệnh đề phụ khi hai vế có CÙNG chủ ngữ: dùng V-ing cho nghĩa chủ động, V3 cho nghĩa bị động, và Having + V3 khi hành động phân từ xảy ra xong trước hành động chính.",
      en: "Participle clauses condense adverbial or relative clauses when both clauses share the same subject: V-ing for active meaning, V3 for passive meaning, and Having + V3 for a completed earlier action.",
      zh: "当主从句主语一致时，可用分词短语简化从句：主动用 V-ing，被动用 V3，动作明显先于主句发生用 Having + V3。",
    },
    contrastiveNote: {
      vi: "Lỗi treo chủ ngữ (dangling participle) rất hay gặp: 'Walking to the station, the rain started' sai vì cơn mưa không đi bộ; chủ ngữ ngay sau dấu phẩy phải là người thực hiện V-ing.",
      en: "Make sure the subject right after the comma is the logical subject of the participle.",
      zh: "逗号后的主句主语必须与分词的逻辑主语一致，避免悬垂分词。",
    },
    examples: [
      {
        target: "Having reviewed the trial results, the council extended the program.",
        ipa: "/ˈhævɪŋ rɪˈvjuːd ðə ˈtraɪəl rɪˈzʌlts ðə ˈkaʊnsl ɪkˈstendɪd ðə ˈproʊɡræm/",
        gloss: {
          vi: "Sau khi xem xét kết quả thử nghiệm, hội đồng đã gia hạn chương trình.",
          en: "Having reviewed the trial results, the council extended the program.",
          zh: "审查完试点结果后，委员会延长了该项目。",
        },
        highlightSpan: [0, 33],
      },
      {
        target: "Measured over twelve months, the rate dropped by nine percent.",
        ipa: "/ˈmeʒərd ˈoʊvər twelv mʌnθs ðə reɪt drɒpt baɪ naɪn pərˈsent/",
        gloss: {
          vi: "Khi được đo trong mười hai tháng, tỷ lệ này đã giảm chín phần trăm.",
          en: "Measured over twelve months, the rate dropped by nine percent.",
          zh: "按十二个月测算，该比率下降了百分之九。",
        },
        highlightSpan: [0, 27],
      },
    ],
    commonMistakes: [
      {
        wrong: "Written in simple English, students understood the guide easily.",
        right: "Written in simple English, the guide was easy for students to understand.",
        why: {
          vi: "Chủ ngữ ngay sau dấu phẩy phải là the guide (thứ được viết), không phải students.",
          en: "The guide was written, not the students, so the guide must be the main subject.",
          zh: "被写成简易英语的是指南（the guide）而非学生，主句主语须改为 the guide。",
        },
      },
    ],
    microDrills: [
      {
        id: "en-b2-part-d1",
        kind: "reflex_choice",
        prompt: {
          vi: "Chọn phân từ mang nghĩa bị động phù hợp với chủ ngữ 'the bridge':",
          en: "Choose the passive participle matching 'the bridge':",
          zh: "选择与主语 the bridge 匹配的被动分词：",
        },
        stem: "___ in 2020, the footbridge connects both riverbanks.",
        options: ["Building", "Built", "Having built"],
        answer: "Built",
        rationale: {
          vi: "Cây cầu được xây (bị động) nên dùng phân từ hai Built.",
          en: "The footbridge was built (passive), so use past participle Built.",
          zh: "人行桥是被建造的，用过去分词 Built。",
        },
      },
      {
        id: "en-b2-part-d2",
        kind: "cloze",
        prompt: {
          vi: "Điền phân từ hoàn thành của finish để chỉ việc xảy ra trước:",
          en: "Fill in the perfect participle of finish:",
          zh: "填入表示动作先发生的 finish 完成分词形式：",
        },
        stem: "___ her analysis, Mai sent a summary to the editor.",
        answer: "Having finished",
        rationale: {
          vi: "Hoàn thành phân tích trước rồi mới gửi -> Having finished.",
          en: "An action completed before the main verb takes Having + V3.",
          zh: "先完成分析再发送摘要，用 Having finished。",
        },
      },
      {
        id: "en-b2-part-d3",
        kind: "spot_error",
        prompt: {
          vi: "Sửa lỗi chủ động/bị động của mệnh đề phân từ:",
          en: "Fix the active/passive participle choice:",
          zh: "改正分词的主被动错误：",
        },
        stem: "Comparing with last year's figures, this quarter looks stronger.",
        answer: "Compared with last year's figures, this quarter looks stronger.",
        rationale: {
          vi: "Quý này được đem so sánh với số liệu năm ngoái -> bị động Compared.",
          en: "This quarter is compared with last year, requiring past participle Compared.",
          zh: "本季度是被拿来与去年对比的，用过去分词 Compared。",
        },
      },
    ],
  },
  {
    id: "en-b2-subjunctive-formal-connectors",
    version: 1,
    language: "en",
    level: "B2",
    lessonIds: ["en-b2-11", "en-b2-17"],
    pattern: "Mandative Subjunctive & Formal Connectors",
    formula: "recommend / insist / essential + that + S + base V (no -s, be, not V)",
    explanation: {
      vi: "Trong văn bản đề xuất hoặc khiếu nại trang trọng, sau các động từ/tính từ mang ý yêu cầu (suggest, recommend, insist, demand, essential, vital) + that, mệnh đề sau dùng động từ nguyên mẫu không chia (kể cả ngôi he/she/it và dùng be thay vì is/are, phủ định bằng not + V).",
      en: "In formal proposals and responses, verbs and adjectives of recommendation or urgency (suggest, recommend, insist, essential, vital) take that + subject + base verb (no -s, be instead of is/are, not + base verb).",
      zh: "在正式建议或申诉文体中，suggest、recommend、insist、essential、vital 等词后的 that 从句使用虚拟语气，谓语用动词原形（第三人称不加 -s，be 不变形，否定直接用 not + 动词原形）。",
    },
    contrastiveNote: {
      vi: "Dễ bị cảm giác 'sai ngữ pháp' khi thấy 'that he be informed' hay 'that she submit', nhưng đây là chuẩn B2/C1 trong văn bản hành chính và IELTS.",
      en: "Base forms like that she submit or that it be reviewed are intentional formal subjunctive, not missing endings.",
      zh: "that she submit、that it be reviewed 是正式虚拟语气，并非漏掉词尾。",
    },
    examples: [
      {
        target: "The panel recommended that every proposal include measurable criteria.",
        ipa: "/ðə ˈpænl ˌrekəˈmendɪd ðæt ˈevri prəˈpoʊzl ɪnˈkluːd ˈmeʒərəbl kraɪˈtɪəriə/",
        gloss: {
          vi: "Hội đồng khuyến nghị rằng mọi đề xuất phải có tiêu chí đo lường được.",
          en: "The panel recommended that every proposal include measurable criteria.",
          zh: "评审组建议每份提案都应包含可衡量的标准。",
        },
        highlightSpan: [22, 49],
      },
      {
        target: "It is essential that the refund be processed within five working days.",
        ipa: "/ɪt ɪz ɪˈsenʃl ðæt ðə ˈriːfʌnd biː ˈprɒsest wɪˈðɪn faɪv ˈwɜːrkɪŋ deɪz/",
        gloss: {
          vi: "Điều thiết yếu là khoản hoàn tiền phải được xử lý trong năm ngày làm việc.",
          en: "It is essential that the refund be processed within five working days.",
          zh: "退款必须在五个工作日内处理完毕，这一点至关重要。",
        },
        highlightSpan: [16, 44],
      },
    ],
    commonMistakes: [
      {
        wrong: "We insist that the contractor doesn't delay the inspection.",
        right: "We insist that the contractor not delay the inspection.",
        why: {
          vi: "Phủ định trong mệnh đề giả định dùng not + V nguyên mẫu (not delay), không dùng doesn't.",
          en: "Negate the mandative subjunctive with not + base verb (not delay), without doesn't.",
          zh: "命令型虚拟语气的否定直接用 not + 动词原形（not delay），不加 doesn't。",
        },
      },
    ],
    microDrills: [
      {
        id: "en-b2-subj-d1",
        kind: "reflex_choice",
        prompt: {
          vi: "Chọn dạng giả định trang trọng đúng sau essential that:",
          en: "Choose the formal subjunctive verb after essential that:",
          zh: "选择 essential that 后的正式虚拟语气动词：",
        },
        stem: "It is essential that each applicant ___ a signed consent form.",
        options: ["submits", "submit", "submitted"],
        answer: "submit",
        rationale: {
          vi: "Mệnh đề giả định sau essential that dùng nguyên mẫu submit (không thêm -s).",
          en: "Mandative subjunctive uses the base verb submit without -s.",
          zh: "虚拟语气从句用动词原形 submit，不加 -s。",
        },
      },
      {
        id: "en-b2-subj-d2",
        kind: "cloze",
        prompt: {
          vi: "Điền dạng giả định bị động của be cho động từ notify:",
          en: "Fill in the passive subjunctive form of notify:",
          zh: "填入 notify 的被动虚拟语气形式：",
        },
        stem: "The policy requires that the tenant ___ thirty days in advance.",
        answer: "be notified",
        rationale: {
          vi: "Bị động giả định dùng be + V3 -> be notified.",
          en: "Passive subjunctive uses base be + past participle -> be notified.",
          zh: "被动虚拟语气为 be + 过去分词（be notified）。",
        },
      },
      {
        id: "en-b2-subj-d3",
        kind: "spot_error",
        prompt: {
          vi: "Sửa phủ định mệnh đề giả định cho chuẩn văn bản trang trọng:",
          en: "Fix the negative mandative subjunctive:",
          zh: "改正否定虚拟语气的写法：",
        },
        stem: "They suggested that she doesn't sign before checking the terms.",
        answer: "They suggested that she not sign before checking the terms.",
        rationale: {
          vi: "Thay doesn't sign bằng not sign.",
          en: "Replace doesn't sign with not sign in the subjunctive clause.",
          zh: "将 doesn't sign 改为 not sign。",
        },
      },
    ],
  },
  {
    id: "en-b2-causative-have-get",
    version: 1,
    language: "en",
    level: "B2",
    lessonIds: ["en-b2-07", "en-b2-13"],
    pattern: "Causative (have / get something done)",
    formula: "S + have / get + Object + V3 (arrange for someone else to do a service)",
    explanation: {
      vi: "Dùng have/get + tân ngữ vật + V3 khi bạn thuê hoặc sắp xếp người khác làm việc gì cho mình (I had my laptop repaired = tôi mang máy đi sửa, chứ không tự sửa). Get trang trọng ít hơn have và hay dùng trong hội thoại.",
      en: "Use have/get + object + past participle (V3) when you arrange for someone else to perform a service for you (I had my laptop repaired). Get is slightly more informal than have.",
      zh: "have/get + 宾语 + 过去分词 V3 表示安排或请别人为自己完成某项服务（I had my laptop repaired = 请人修了电脑）。get 比 have 更口语化。",
    },
    contrastiveNote: {
      vi: "Rất dễ nhầm vị trí với Present Perfect: 'I have repaired my bike' (tôi tự sửa) khác hoàn toàn với 'I had my bike repaired' (tôi nhờ thợ sửa); vật phải đứng GIỮA have/get và V3.",
      en: "Put the object between have/get and V3; moving V3 before the object changes the meaning to doing it yourself.",
      zh: "宾语必须放在 have/get 与 V3 中间，否则就变成自己亲手做了。",
    },
    examples: [
      {
        target: "The makerspace had its laser cutter calibrated last week.",
        ipa: "/ðə ˈmeɪkərspeɪs hæd ɪts ˈleɪzər ˈkʌtər ˈkælɪbreɪtɪd lɑːst wiːk/",
        gloss: {
          vi: "Không gian sáng chế đã thuê kỹ thuật viên hiệu chuẩn máy cắt laser tuần trước.",
          en: "The makerspace had its laser cutter calibrated last week.",
          zh: "创客空间上周请人校准了激光切割机。",
        },
        highlightSpan: [15, 46],
      },
      {
        target: "You should get the specification sheet checked before ordering.",
        ipa: "/juː ʃʊd ɡet ðə ˌspesɪfɪˈkeɪʃn ʃiːt tʃekt bɪˈfɔːr ˈɔːrdərɪŋ/",
        gloss: {
          vi: "Bạn nên nhờ kiểm tra bảng thông số kỹ thuật trước khi đặt hàng.",
          en: "You should get the specification sheet checked before ordering.",
          zh: "下单前你应该让人把规格表核查一遍。",
        },
        highlightSpan: [11, 46],
      },
    ],
    commonMistakes: [
      {
        wrong: "I am going to have repaired my glasses tomorrow.",
        right: "I am going to have my glasses repaired tomorrow.",
        why: {
          vi: "Tân ngữ my glasses phải nằm giữa have và phân từ hai repaired.",
          en: "Place the object my glasses between have and repaired.",
          zh: "宾语 my glasses 必须置于 have 和 repaired 之间。",
        },
      },
    ],
    microDrills: [
      {
        id: "en-b2-caus-d1",
        kind: "reflex_choice",
        prompt: {
          vi: "Chọn dạng động từ sau have + Object:",
          en: "Pick the verb form after have + object:",
          zh: "选择 have + 宾语 后的正确动词形式：",
        },
        stem: "We need to have the roof ___ before the rainy season.",
        options: ["inspect", "inspecting", "inspected"],
        answer: "inspected",
        rationale: {
          vi: "Cấu trúc nhờ làm: have + O + V3 -> inspected.",
          en: "Causative passive requires past participle -> inspected.",
          zh: "使役被动结构为 have + 宾语 + 过去分词 inspected。",
        },
      },
      {
        id: "en-b2-caus-d2",
        kind: "cloze",
        prompt: {
          vi: "Điền đúng trật tự causative với get + passport + renew:",
          en: "Complete with object + V3 (your passport / renew):",
          zh: "用 your passport 和 renew 的正确形式补全：",
        },
        stem: "Did you get ___ before booking the flight?",
        answer: "your passport renewed",
        rationale: {
          vi: "Get + Object (your passport) + V3 (renewed).",
          en: "Use get + object + V3 -> your passport renewed.",
          zh: "get + 宾语 + 过去分词：your passport renewed。",
        },
      },
      {
        id: "en-b2-caus-d3",
        kind: "spot_error",
        prompt: {
          vi: "Sửa trật tự từ trong cấu trúc causative:",
          en: "Fix the causative word order:",
          zh: "改正使役句的语序错误：",
        },
        stem: "She had translated the contract by a certified agency.",
        answer: "She had the contract translated by a certified agency.",
        rationale: {
          vi: "Chuyển the contract lên trước translated để đúng have + O + V3.",
          en: "Move the contract before translated for have + O + V3.",
          zh: "将 the contract 移到 translated 之前。",
        },
      },
    ],
  },
  {
    id: "en-b2-discourse-markers",
    version: 1,
    language: "en",
    level: "B2",
    lessonIds: ["en-b2-18", "en-b2-20"],
    pattern: "Discourse Markers (contrast, concession, priority)",
    formula: "Despite / In spite of + N/V-ing | Although / Whereas + S + V | However, / Nevertheless, + S + V",
    explanation: {
      vi: "Trong bài viết B2/IELTS, chọn từ nối phải khớp cấu trúc ngữ pháp phía sau: Despite / In spite of đi với cụm danh từ hoặc V-ing; Although / Even though / Whereas đi với mệnh đề S + V; However / Nevertheless / Furthermore là trạng từ liên kết tách câu bằng dấu chấm hoặc chấm phẩy rồi phẩy.",
      en: "In B2 and IELTS writing, match each discourse marker to its syntax: Despite / In spite of + noun or V-ing; Although / Whereas + clause; However / Nevertheless / Furthermore connect sentences after a period or semicolon followed by a comma.",
      zh: "B2 与雅思写作中需严格区分连接词语法：Despite / In spite of 接名词或 V-ing；Although / Whereas 接完整从句；However / Nevertheless / Furthermore 作副词衔接两个独立句，前面用句号或分号，后面加逗号。",
    },
    contrastiveNote: {
      vi: "Hai lỗi trừ điểm nặng nhất trong IELTS Writing là viết 'Despite + S + V' (thiếu 'the fact that') và dùng dấu phẩy nối hai câu bằng 'however' (comma splice).",
      en: "Never write Despite + clause without the fact that, and do not join two full clauses with only a comma + however.",
      zh: "切忌直接写 Despite + 句子（需加 the fact that），也不要只用逗号加 however 拼接两个完整句子。",
    },
    examples: [
      {
        target: "Despite the higher upfront cost, digital guides reduce printing waste.",
        ipa: "/dɪˈspaɪt ðə ˈhaɪər ˌʌpˈfrʌnt kɒst ˈdɪdʒɪtl ɡaɪdz rɪˈdjuːs ˈprɪntɪŋ weɪst/",
        gloss: {
          vi: "Mặc dù chi phí ban đầu cao hơn, tài liệu số giúp giảm rác thải in ấn.",
          en: "Despite the higher upfront cost, digital guides reduce printing waste.",
          zh: "尽管前期成本较高，电子指南能减少印刷浪费。",
        },
        highlightSpan: [0, 31],
      },
      {
        target: "The pilot saved time; however, rural users still needed offline copies.",
        ipa: "/ðə ˈpaɪlət seɪvd taɪm haʊˈevər ˈrʊərəl ˈjuːzərz stɪl ˈniːdɪd ˌɒfˈlaɪn ˈkɒpiz/",
        gloss: {
          vi: "Thử nghiệm giúp tiết kiệm thời gian; tuy nhiên, người dùng nông thôn vẫn cần bản ngoại tuyến.",
          en: "The pilot saved time; however, rural users still needed offline copies.",
          zh: "试点节省了时间；然而，农村用户仍然需要离线副本。",
        },
        highlightSpan: [20, 30],
      },
    ],
    commonMistakes: [
      {
        wrong: "Despite the budget was tight, the team met every criterion.",
        right: "Although the budget was tight, the team met every criterion.",
        why: {
          vi: "Phía sau là mệnh đề đầy đủ (the budget was tight) nên phải dùng Although (hoặc Despite the tight budget).",
          en: "A full clause requires Although, whereas Despite takes a noun phrase.",
          zh: "后面是完整从句，应改用 Although（或把从句改为名词短语）。",
        },
      },
    ],
    microDrills: [
      {
        id: "en-b2-disc-d1",
        kind: "reflex_choice",
        prompt: {
          vi: "Chọn từ nối đi được với cụm danh từ 'severe delays':",
          en: "Pick the marker that precedes the noun phrase 'severe delays':",
          zh: "选择可接名词短语 severe delays 的连接词：",
        },
        stem: "___ severe delays, all delegates arrived before the opening talk.",
        options: ["Although", "Despite", "However"],
        answer: "Despite",
        rationale: {
          vi: "Severe delays là cụm danh từ nên dùng giới từ Despite.",
          en: "Despite takes a noun phrase; Although needs a full clause.",
          zh: "severe delays 为名词短语，用介词 Despite。",
        },
      },
      {
        id: "en-b2-disc-d2",
        kind: "cloze",
        prompt: {
          vi: "Điền liên từ tương phản nối hai vế đối lập (Whereas):",
          en: "Fill in the contrast conjunction for two opposite facts:",
          zh: "填入对比两个相反事实的连词：",
        },
        stem: "Group A preferred short videos, ___ Group B chose written checklists.",
        answer: "whereas",
        rationale: {
          vi: "Whereas đối chiếu trực tiếp hai nhóm có lựa chọn trái ngược nhau.",
          en: "Whereas directly contrasts two opposing clauses in one sentence.",
          zh: "whereas 用于直接对比两个相反的分句。",
        },
      },
      {
        id: "en-b2-disc-d3",
        kind: "spot_error",
        prompt: {
          vi: "Sửa lỗi dùng In spite of với mệnh đề đầy đủ:",
          en: "Fix the connector before a full clause:",
          zh: "改正完整从句前的连接词错误：",
        },
        stem: "In spite of the rules seemed strict, they protected fairness.",
        answer: "Although the rules seemed strict, they protected fairness.",
        rationale: {
          vi: "In spite of không đứng trực tiếp trước mệnh đề S + V; đổi sang Although.",
          en: "Replace In spite of with Although before a subject + verb clause.",
          zh: "In spite of 不能直接接从句，改为 Although。",
        },
      },
    ],
  },
];
