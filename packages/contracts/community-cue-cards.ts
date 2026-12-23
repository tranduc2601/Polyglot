import type { Locale } from "./index.js";

export type CueCardTier = "icebreaker" | "daily" | "debate";

export interface BilingualCueCard {
  id: string;
  language: "en" | "zh" | "vi";
  tier: CueCardTier;
  topic: Record<Locale, string>;
  targetPrompt: string;
  phoneticHint: string;
  translation: Record<Locale, string>;
  replyStarter: string;
}

export interface RoleSwapState {
  phaseIndex: number;
  activeSpeaker: "A" | "B";
  secondsRemaining: number;
  shouldPromptSwap: boolean;
}

export const CUE_CARD_DECKS: readonly BilingualCueCard[] = [
  // Mandarin — Icebreaker
  {
    id: "zh-ice-1",
    language: "zh",
    tier: "icebreaker",
    topic: { vi: "Làm quen nghề nghiệp", en: "Work & Study", zh: "工作与学习破冰" },
    targetPrompt: "你平时主要学习或者工作什么方向？每天练习多久？",
    phoneticHint: "Nǐ píngshí zhǔyào xuéxí huòzhě gōngzuò shénme fāngxiàng? Měitiān liànxí duōjiǔ?",
    translation: {
      vi: "Thường ngày bạn chủ yếu học hay làm lĩnh vực nào? Mỗi ngày luyện bao lâu?",
      en: "What field do you mostly study or work in? How long do you practice each day?",
      zh: "询问对方的日常专业方向及每日练习时长。",
    },
    replyStarter: "我平时主要学习/工作于…，每天大概练习二十分钟。",
  },
  {
    id: "zh-ice-2",
    language: "zh",
    tier: "icebreaker",
    topic: { vi: "Sở thích cuối tuần", en: "Weekend Habits", zh: "周末习惯" },
    targetPrompt: "这周末你打算怎么安排？有没有喜欢的放松方式？",
    phoneticHint: "Zhè zhōumò nǐ dǎsuàn zěnme ānpái? Yǒu méiyǒu xǐhuan de fàngsōng fāngshì?",
    translation: {
      vi: "Cuối tuần này bạn dự định sắp xếp thế nào? Bạn thích thư giãn bằng cách gì?",
      en: "How do you plan to spend this weekend? Do you have a favorite way to unwind?",
      zh: "聊聊周末计划和喜欢的放松方式。",
    },
    replyStarter: "这周末我打算先好好休息，然后找时间去图书馆或散步。",
  },
  {
    id: "zh-ice-3",
    language: "zh",
    tier: "icebreaker",
    topic: { vi: "Mục tiêu giao tiếp", en: "Speaking Goal", zh: "口语目标" },
    targetPrompt: "你学中文最想提升哪一部分：声调、听力还是流利度？",
    phoneticHint: "Nǐ xué Zhōngwén zuì xiǎng tíshēng nǎ yí bùfen: shēngdiào, tīnglì háishi liúlìdù?",
    translation: {
      vi: "Khi học tiếng Trung bạn muốn cải thiện phần nào nhất: thanh điệu, nghe hay độ trôi chảy?",
      en: "Which part of Mandarin do you want to improve most: tones, listening, or fluency?",
      zh: "了解伙伴目前最想突破的语言技能。",
    },
    replyStarter: "我目前最想先稳定第三声和第四声的声调，再提升听力反应速度。",
  },
  {
    id: "zh-ice-4",
    language: "zh",
    tier: "icebreaker",
    topic: { vi: "Ẩm thực quen thuộc", en: "Favorite Dish", zh: "日常美食" },
    targetPrompt: "如果推荐一道你们本地最有代表性的菜，你会选哪一道？",
    phoneticHint: "Rúguǒ tuījiàn yí dào nǐmen běndì zuì yǒu dàibiǎoxìng de cài, nǐ huì xuǎn nǎ yí dào?",
    translation: {
      vi: "Nếu giới thiệu một món đặc trưng nhất ở quê bạn, bạn sẽ chọn món nào?",
      en: "If you could recommend one signature dish from your hometown, which would you pick?",
      zh: "分享彼此家乡的代表性食物。",
    },
    replyStarter: "如果要推荐的话，我肯定选…，因为它的味道很有层次。",
  },

  // Mandarin — Daily
  {
    id: "zh-daily-1",
    language: "zh",
    tier: "daily",
    topic: { vi: "Đổi lịch hẹn", en: "Rescheduling", zh: "改期与约时间" },
    targetPrompt: "不好意思，明天上午我有临时会议，我们能改到下午三点吗？",
    phoneticHint: "Bù hǎoyìsi, míngtiān shàngwǔ wǒ yǒu línshí huìyì, wǒmen néng gǎidào xiàwǔ sān diǎn ma?",
    translation: {
      vi: "Xin lỗi nhé, sáng mai mình có cuộc họp đột xuất, chúng ta đổi sang 3 giờ chiều được không?",
      en: "Sorry, a meeting came up tomorrow morning — could we move to 3 PM instead?",
      zh: "礼貌提出临时改约时间并征询对方方便。",
    },
    replyStarter: "没问题！下午三点很合适，我在老地方等你。",
  },
  {
    id: "zh-daily-2",
    language: "zh",
    tier: "daily",
    topic: { vi: "Hỏi đường & Ga tàu", en: "Transit & Directions", zh: "问路与换乘" },
    targetPrompt: "请问坐地铁二号线到市中心需要换乘吗？大概几站？",
    phoneticHint: "Qǐngwèn zuò dìtiě èr hào xiàn dào shìzhōngxīn xūyào huànchéng ma? Dàgài jǐ zhàn?",
    translation: {
      vi: "Xin hỏi đi tuyến metro số 2 vào trung tâm thành phố có cần chuyển tuyến không? Khoảng mấy trạm?",
      en: "Excuse me, do I need to transfer on Metro Line 2 to reach downtown? About how many stops?",
      zh: "练习公共交通路线和换乘询问。",
    },
    replyStarter: "不用换乘，直走坐四站路，从B出口出来就到了。",
  },
  {
    id: "zh-daily-3",
    language: "zh",
    tier: "daily",
    topic: { vi: "Quán cà phê & Làm việc", en: "Cafe Order", zh: "咖啡馆点单" },
    targetPrompt: "我想点一杯少糖冰美式，再加一份全麦三明治，请问这里能充电吗？",
    phoneticHint: "Wǒ xiǎng diǎn yì bēi shǎotáng bīng měishì, zài jiā yí fèn quánmài sānmíngzhì, qǐngwèn zhèlǐ néng chōngdiàn ma?",
    translation: {
      vi: "Cho mình gọi một Americano đá ít đường kèm một phần bánh mì nguyên cám, ở đây cắm sạc được chứ?",
      en: "I'd like an iced Americano less sugar plus a whole-wheat sandwich — are there outlets here?",
      zh: "自然组合点单偏好和座位设施提问。",
    },
    replyStarter: "好的，少糖冰美式请稍等；靠窗那排座位下面都有插座。",
  },

  // Mandarin — Debate
  {
    id: "zh-deb-1",
    language: "zh",
    tier: "debate",
    topic: { vi: "Làm việc từ xa hay tại văn phòng", en: "Remote vs Office", zh: "远程办公与现场协作" },
    targetPrompt: "你觉得混合办公既能节省通勤时间，又会削弱团队默契吗？",
    phoneticHint: "Nǐ juéde hùnhé bàngōng jì néng jiéshěng tōngqín shíjiān, yòu huì xuēruò tuánduì mòqì ma?",
    translation: {
      vi: "Bạn thấy làm việc kết hợp vừa tiết kiệm thời gian đi lại vừa có làm giảm độ ăn ý nhóm không?",
      en: "Do you think hybrid work saves commute time at the cost of team chemistry?",
      zh: "就远程与线下团队协作效率进行观点讨论。",
    },
    replyStarter: "我觉得核心在于节奏安排：深度专注适合远程，复杂对齐还是面对面更高效。",
  },
  {
    id: "zh-deb-2",
    language: "zh",
    tier: "debate",
    topic: { vi: "Đọc sách giấy hay nghe sách nói", en: "Print vs Audio", zh: "纸质阅读与音频学习" },
    targetPrompt: "学习外语时，精读短篇和泛听播客哪一种更能建立语感？",
    phoneticHint: "Xuéxí wàiyǔ shí, jīngdú duǎnpiān hé fàntīng bōkè nǎ yì zhǒng gèng néng jiànlì yǔgǎn?",
    translation: {
      vi: "Khi học ngoại ngữ, đọc sâu đoạn ngắn hay nghe rộng podcast giúp tạo cảm giác ngôn ngữ tốt hơn?",
      en: "When learning a language, does close short reading or extensive podcast listening build better intuition?",
      zh: "比较精读与泛听对语感培养的不同作用。",
    },
    replyStarter: "如果一定要二选一，我会先靠精读搭稳骨架，再用日常泛听强化节奏。",
  },
  {
    id: "zh-deb-3",
    language: "zh",
    tier: "debate",
    topic: { vi: "AI hỗ trợ hay tự ghi chép", en: "AI Aids vs Recall", zh: "工具辅助与主动回忆" },
    targetPrompt: "翻译工具越来越准，为什么大家仍然花精力练主动回忆和听写？",
    phoneticHint: "Fānyì gōngjù yuèláiyuè zhǔn, wèishénme dàjiā réngrán huā jīnglì liàn zhǔdòng huíyì hé tīngxiě?",
    translation: {
      vi: "Công cụ dịch ngày càng chính xác, tại sao mọi người vẫn tốn công luyện chủ động nhớ lại và chính tả?",
      en: "As translation tools improve, why do learners still invest energy in active recall and dictation?",
      zh: "探讨实时口语自主表达与依赖工具之间的边界。",
    },
    replyStarter: "因为真正即时对话时，只有大脑里自己内化的句型才能撑住反应速度。",
  },

  // English — Icebreaker
  {
    id: "en-ice-1",
    language: "en",
    tier: "icebreaker",
    topic: { vi: "Làm quen thói quen học", en: "Study Routine", zh: "学习习惯破冰" },
    targetPrompt: "What time of day do you feel sharpest for speaking practice, and how do you warm up?",
    phoneticHint: "/wʌt taɪm əv deɪ də jə fiːl ˈʃɑːrpɪst fər ˈspiːkɪŋ ˈpræktɪs/",
    translation: {
      vi: "Thời điểm nào trong ngày bạn thấy đầu óc minh mẫn nhất để luyện nói, và bạn khởi động ra sao?",
      en: "Ask about their peak energy window and speaking warm-up habit.",
      zh: "一天中你什么时候练习口语效率最高？通常如何热身？",
    },
    replyStarter: "I usually feel sharpest in the morning, so I read one short dialogue aloud before work.",
  },
  {
    id: "en-ice-2",
    language: "en",
    tier: "icebreaker",
    topic: { vi: "Kỷ niệm du lịch", en: "Favorite Trip", zh: "旅行记忆" },
    targetPrompt: "Tell me about a trip where getting lost turned into your favorite part of the day.",
    phoneticHint: "/ˈɡetɪŋ lɒst tɜːrnd ˈɪntə jər ˈfeɪvrɪt pɑːrt əv ðə deɪ/",
    translation: {
      vi: "Kể cho mình nghe một chuyến đi mà việc đi lạc lại trở thành khoảnh khắc bạn thích nhất trong ngày.",
      en: "Storytelling prompt focused on unexpected travel discoveries.",
      zh: "聊一次迷路反而带来惊喜的旅行经历。",
    },
    replyStarter: "Last spring I took the wrong bus stop and stumbled onto a tiny night market.",
  },
  {
    id: "en-ice-3",
    language: "en",
    tier: "icebreaker",
    topic: { vi: "Kỹ năng muốn bứt phá", en: "Focus Skill", zh: "突破目标" },
    targetPrompt: "Right now, would you rather sound smoother in fast small talk or sharper in structured explanations?",
    phoneticHint: "/ˈsmuːðər ɪn fæst smɔːl tɔːk | ˈʃɑːrpər ɪn ˈstrʌktʃərd/",
    translation: {
      vi: "Hiện tại bạn muốn nói tự nhiên hơn khi trò chuyện nhanh hay rành mạch hơn khi giải thích vấn đề?",
      en: "Clarify whether to prioritize casual flow or structured precision today.",
      zh: "你目前更想提升自然闲聊还是结构化表达？",
    },
    replyStarter: "Today I want to tighten my structured explanations—feel free to flag any vague phrasing.",
  },

  // English — Daily
  {
    id: "en-daily-1",
    language: "en",
    tier: "daily",
    topic: { vi: "Xác nhận lịch hẹn", en: "Schedule Adjustment", zh: "日程微调" },
    targetPrompt: "Something urgent just popped up at four—could we push our catch-up back by thirty minutes?",
    phoneticHint: "/ˈpɒpt ʌp ət fɔːr | pʊʃ aʊər ˈkætʃʌp bæk/",
    translation: {
      vi: "Có việc gấp vừa phát sinh lúc 4 giờ — mình lùi buổi trao đổi lại 30 phút được không?",
      en: "Natural spoken phrasing for shifting an appointment by half an hour.",
      zh: "地道表达：临时有事需要把约会推迟半小时。",
    },
    replyStarter: "Totally fine by me—half past four actually gives me extra time to review my notes.",
  },
  {
    id: "en-daily-2",
    language: "en",
    tier: "daily",
    topic: { vi: "Phản hồi nhẹ nhàng", en: "Constructive Check-in", zh: "委婉反馈" },
    targetPrompt: "I see where you're coming from; my main concern is whether the timeline holds up next week.",
    phoneticHint: "/aɪ siː wer jʊr ˈkʌmɪŋ frʌm | meɪn kənˈsɜːrn/",
    translation: {
      vi: "Mình hiểu góc nhìn của bạn; điều mình băn khoăn nhất là tiến độ tuần sau có giữ kịp không.",
      en: "Diplomatic agreement + raising a specific practical concern.",
      zh: "先共情肯定，再委婉提出进度担忧。",
    },
    replyStarter: "Fair point—let's trim the optional tasks first so the core milestone stays safe.",
  },
  {
    id: "en-daily-3",
    language: "en",
    tier: "daily",
    topic: { vi: "Giải thích lỗi kỹ thuật ngắn", en: "Quick Troubleshooting", zh: "简洁排障说明" },
    targetPrompt: "Wait—before resetting anything, let's check whether the mic input is muted on your end.",
    phoneticHint: "/bɪˈfɔːr riːˈsetɪŋ ˈeniθɪŋ | ˈmaɪk ˈɪnpʊt ɪz ˈmjuːtɪd/",
    translation: {
      vi: "Khoan — trước khi đặt lại cài đặt, hãy kiểm tra xem đầu vào micro bên bạn có đang tắt tiếng không.",
      en: "Calm collaborative step-by-step check during calls.",
      zh: "线上通话前快速排查硬件输入是否静音。",
    },
    replyStarter: "Good catch! My browser blocked the mic prompt—let me allow it and retest.",
  },

  // English — Debate
  {
    id: "en-deb-1",
    language: "en",
    tier: "debate",
    topic: { vi: "Học qua ngữ cảnh hay ngữ pháp trước", en: "Immersion vs Rules", zh: "语境习得与语法梳理" },
    targetPrompt: "Do adult learners advance faster by memorizing grammar rules early or absorbing patterns from real scenes first?",
    phoneticHint: "/ˈmeməraɪzɪŋ ˈɡræmər ruːlz | əbˈzɔːrbɪŋ ˈpætərnz/",
    translation: {
      vi: "Người trưởng thành tiến bộ nhanh hơn nhờ học chắc quy tắc ngữ pháp sớm hay ngấm mẫu câu từ ngữ cảnh thực trước?",
      en: "Compare explicit rule study against high-frequency pattern immersion.",
      zh: "讨论成人外语学习中语法规则与语境浸泡的先后顺序。",
    },
    replyStarter: "Real scenes build instinct quickly, though a quick grammar check keeps bad habits from sticking.",
  },
  {
    id: "en-deb-2",
    language: "en",
    tier: "debate",
    topic: { vi: "Làm việc sâu vs Phản hồi tức thì", en: "Deep Work vs Async", zh: "深度专注与即时响应" },
    targetPrompt: "Should teams protect two-hour no-chat blocks daily even when urgent customer questions arrive continuously?",
    phoneticHint: "/prəˈtekt tuː ˈaʊər noʊ tʃæt blɒks ˈdeɪli/",
    translation: {
      vi: "Nhóm làm việc có nên giữ khung 2 tiếng không nhắn tin mỗi ngày dù yêu cầu gấp liên tục xuất hiện không?",
      en: "Weigh uninterrupted focus blocks against fast customer response expectations.",
      zh: "平衡每日无打扰深度工作时段与高频客服响应需求。",
    },
    replyStarter: "Rotating an on-call responder lets everyone else stay deep without leaving urgent issues stranded.",
  },
  {
    id: "en-deb-3",
    language: "en",
    tier: "debate",
    topic: { vi: "Độ chính xác so với Độ tự tin", en: "Accuracy vs Fluency", zh: "准确度与流利度权衡" },
    targetPrompt: "If a learner pauses three times per sentence to self-correct, does that help retention or break rhythm?",
    phoneticHint: "/ˈpɔːzɪz θriː taɪmz | self kəˈrekt | breɪk ˈrɪðəm/",
    translation: {
      vi: "Nếu người học ngừng lại ba lần mỗi câu để tự sửa, điều đó giúp nhớ lâu hơn hay làm gãy nhịp nói?",
      en: "Discuss when self-monitoring supports growth vs stalls conversational momentum.",
      zh: "讨论每句话反复自我纠错是巩固记忆还是打断表达节奏。",
    },
    replyStarter: "In live dialogue, finishing the thought smoothly matters more—you can log one mistake right afterward.",
  },

  // Vietnamese — Icebreaker
  {
    id: "vi-ice-1",
    language: "vi",
    tier: "icebreaker",
    topic: { vi: "Làm quen & xưng hô", en: "Greetings & Pronouns", zh: "问候与称呼" },
    targetPrompt: "Chào bạn, bạn tên là gì và bạn đang học tiếng Việt để làm gì?",
    phoneticHint: "/caːw˨˩ ɓaːn˧˨ʔ | ɓaːn˧˨ʔ ten˧˧ laː˨˩ zi˨˩/",
    translation: {
      vi: "Chào bạn, bạn tên là gì và học tiếng Việt cho mục đích gì?",
      en: "Hi, what is your name and what are you learning Vietnamese for?",
      zh: "你好，你叫什么名字？学习越南语是为了什么？",
    },
    replyStarter: "Xin chào, mình tên là … Mình đang học tiếng Việt để du lịch và làm việc.",
  },
  {
    id: "vi-ice-2",
    language: "vi",
    tier: "icebreaker",
    topic: { vi: "6 thanh điệu tiếng Việt", en: "Six Vietnamese Tones", zh: "越南语六个声调" },
    targetPrompt: "Theo bạn, thanh hỏi và thanh ngã khác nhau ở điểm nào khi phát âm nhanh?",
    phoneticHint: "/tʰajŋ˧˧ hɔj˧˩˧ | tʰajŋ˧˧ ŋaː˧ˀ˥/",
    translation: {
      vi: "Phân biệt thanh hỏi (hạ rồi lên nhẹ) và thanh ngã (ngắt nhẹ giữa âm rồi vút).",
      en: "In your view, how do the dipping hỏi and creaky ngã tones differ in fast speech?",
      zh: "在你看来，快速说话时问声和跌声有什么区别？",
    },
    replyStarter: "Mình thấy thanh ngã có nhịp ngắt cổ họng rõ hơn thanh hỏi.",
  },
  // Vietnamese — Daily
  {
    id: "vi-daily-1",
    language: "vi",
    tier: "daily",
    topic: { vi: "Gọi cà phê & món ăn", en: "Ordering Coffee & Phở", zh: "点咖啡与河粉" },
    targetPrompt: "Cho mình một ly cà phê sữa đá ít ngọt và một tô phở bò tái nhé!",
    phoneticHint: "/cɔ˧˧ mɪŋ˨˩ mot˧˨ʔ li˧˧ kaː˧˧ fe˧˧ sɨə˧ˀ˥ ɗaː˧˥/",
    translation: {
      vi: "Gọi đồ uống và món phở bò tái ít ngọt một cách tự nhiên.",
      en: "Order an iced milk coffee with less sugar and a bowl of rare beef phở.",
      zh: "地道地点一杯少糖冰奶咖啡和一碗生牛肉河粉。",
    },
    replyStarter: "Dạ vâng, quán có ngay ạ! Bạn dùng tại chỗ hay mang về?",
  },
  {
    id: "vi-daily-2",
    language: "vi",
    tier: "daily",
    topic: { vi: "Hỏi đường & di chuyển", en: "Asking Directions", zh: "问路与出行" },
    targetPrompt: "Cô ơi, cho con hỏi đi ra ga tàu điện thì rẽ trái hay rẽ phải ạ?",
    phoneticHint: "/ko˧˧ ɤj˧˧ | zɛ˧ˀ˥ tʂaːj˧˥ haj˧˧ zɛ˧ˀ˥ faːj˧˩˧/",
    translation: {
      vi: "Cách hỏi đường lịch sự với người lớn tuổi dùng xưng hô 'con — cô'.",
      en: "Ask an older woman politely whether to turn left or right toward the station.",
      zh: "用礼貌称呼向长辈询问前往车站该左转还是右转。",
    },
    replyStarter: "Con đi thẳng hai trăm mét rồi rẽ phải ở ngã tư đầu tiên nhé.",
  },
  // Vietnamese — Debate
  {
    id: "vi-deb-1",
    language: "vi",
    tier: "debate",
    topic: { vi: "Giọng Bắc — Trung — Nam", en: "Regional Accents", zh: "越南南北方言" },
    targetPrompt: "Người mới học nên nghe chuẩn một vùng trước hay làm quen nhiều giọng ngay từ đầu?",
    phoneticHint: "/zɔŋ˧˨ʔ ɓak˧˥ | tʂuŋ˧˧ | naːm˧˧/",
    translation: {
      vi: "Bàn về lộ trình nghe giọng Bắc và giọng Nam cho người học tiếng Việt.",
      en: "Should beginners master one regional accent first or hear multiple accents early?",
      zh: "讨论初学者应该先专攻一种地区口音还是尽早适应多地口音。",
    },
    replyStarter: "Theo mình, nắm chắc một giọng nền trước rồi mở rộng sang giọng vùng khác sẽ đỡ rối hơn.",
  },
  {
    id: "vi-deb-2",
    language: "vi",
    tier: "debate",
    topic: { vi: "Xưng hô theo ngữ cảnh", en: "Contextual Pronouns", zh: "语境礼貌称呼" },
    targetPrompt: "Khi nói chuyện ở quán ăn Việt Nam, việc dùng 'em/anh/chị/cô/chú' tạo cảm giác gần gũi ra sao?",
    phoneticHint: "/sɨŋ˧˧ ho˧˧ tʰɛw˧˧ ŋɨ˧ˀ˥ kajŋ˧˩˧/",
    translation: {
      vi: "Trao đổi về cách chọn đại từ xưng hô thân thiện đúng vai vế trong tiếng Việt.",
      en: "Discuss how choosing age-appropriate Vietnamese pronouns builds warmth in everyday shops.",
      zh: "探讨在越南餐厅与日常交流中恰当使用称呼带来的亲切感。",
    },
    replyStarter: "Chọn đúng cách xưng hô giúp cuộc trò chuyện tự nhiên và lịch sự hơn hẳn.",
  },
];

function deterministicHash(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Selects a deterministic 3-card bilingual deck for a Community 1:1 room & difficulty tier.
 */
export function selectCueCardDeck(input: {
  language: "en" | "zh" | "vi";
  tier: CueCardTier;
  roomId: string;
}): BilingualCueCard[] {
  const pool = CUE_CARD_DECKS.filter(
    (c) => c.language === input.language && c.tier === input.tier,
  );
  if (pool.length <= 3) return pool;
  const start = deterministicHash(`${input.roomId}:${input.language}:${input.tier}`) % pool.length;
  const picked: BilingualCueCard[] = [];
  for (let i = 0; i < 3; i += 1) {
    picked.push(pool[(start + i) % pool.length]!);
  }
  return picked;
}

/**
 * Tracks 1:1 Speaker A / Speaker B role swaps on an optional 180-second timer.
 */
export function computeRoleSwapState(
  elapsedSeconds: number,
  intervalSeconds = 180,
): RoleSwapState {
  const safeInterval = Math.max(10, Math.floor(intervalSeconds));
  const safeElapsed = Math.max(0, Math.floor(elapsedSeconds));
  const phaseIndex = Math.floor(safeElapsed / safeInterval);
  const intoPhase = safeElapsed % safeInterval;
  return {
    phaseIndex,
    activeSpeaker: phaseIndex % 2 === 0 ? "A" : "B",
    secondsRemaining: safeInterval - intoPhase,
    shouldPromptSwap: phaseIndex > 0 && intoPhase < 15,
  };
}
