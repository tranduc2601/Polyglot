import type { GrammarPoint } from "../../../packages/contracts/grammar.js";

export const ZH_INTERMEDIATE_GRAMMAR: readonly GrammarPoint[] = [
  {
    id: "zh-hsk4-ba-advanced",
    version: 1,
    language: "zh",
    level: "HSK4",
    lessonIds: ["zh-4-03", "zh-4-16"],
    pattern: "把字句进阶限制 (advanced 把 constraints)",
    formula: "S + (没/别/能) + 把 + Definite O + V + Complement / 着 / 了 / Reduplication",
    explanation: {
      vi: "Ở trình độ HSK 4, câu chữ 把 đòi hỏi 3 điều kiện chặt: (1) tân ngữ sau 把 phải xác định rõ; (2) động từ KHÔNG được đứng trần một mình mà phải kèm bổ ngữ kết quả/xu hướng, 了/着 hoặc lặp lại; (3) phó từ phủ định (没, 别) và động từ năng nguyện (能, 要, 应该) đặt TRƯỚC 把, không đặt trước động từ chính.",
      en: "At HSK 4, 把 sentences require three strict rules: (1) the object after 把 must be definite; (2) the verb cannot stand bare and must carry a complement, 了/着, or reduplication; (3) negation (没/别) and modals (能/要/应该) go BEFORE 把, not after it.",
      zh: "HSK4 阶段使用“把”字句需严格遵守三条规则：（1）“把”后的宾语必须有定；（2）谓语动词不能是光杆动词，必须带补语、了/着或重叠；（3）否定词（没、别）和能愿动词（能、要、应该）必须放在“把”字前面。",
    },
    contrastiveNote: {
      vi: "Người Việt hay dịch theo trật tự 'lấy sách không quên' thành '把书没忘', hoặc để động từ trần '把门开'. Đúng phải là '没把书忘' và '把门打开'.",
      en: "Place 没/别/要 before 把, and never leave a bare verb at the end (use 打开, 放好, etc.).",
      zh: "否定词和能愿动词放“把”前，且句尾动词不能光杆（如用“打开”“放好”）。",
    },
    examples: [
      {
        target: "请先把操作步骤仔细看一遍。",
        pinyin: "Qǐng xiān bǎ cāozuò bùzhòu zǐxì kàn yí biàn.",
        gloss: {
          vi: "Xin hãy đọc kỹ các bước thao tác một lượt trước đã.",
          en: "Please read through the operating steps carefully once first.",
          zh: "请先把操作步骤仔细看一遍。",
        },
        highlightSpan: [2, 7],
      },
      {
        target: "别把这份重要文件留在桌上。",
        pinyin: "Bié bǎ zhè fèn zhòngyào wénjiàn liú zài zhuō shàng.",
        gloss: {
          vi: "Đừng để lại tập tài liệu quan trọng này trên bàn.",
          en: "Do not leave this important document on the table.",
          zh: "别把这份重要文件留在桌上。",
        },
        highlightSpan: [0, 2],
      },
    ],
    commonMistakes: [
      {
        wrong: "他把钥匙没找到。",
        right: "他没把钥匙找到。",
        why: {
          vi: "Phó từ phủ định 没 phải đứng trước 把, không đứng giữa tân ngữ và động từ.",
          en: "Negation 没 must come before 把, never between the object and verb.",
          zh: "否定词“没”必须放在“把”字前面。",
        },
      },
    ],
    microDrills: [
      {
        id: "zh-hsk4-ba-d1",
        kind: "reflex_choice",
        prompt: {
          vi: "Chọn vị trí đúng của động từ năng nguyện 应该 trong câu chữ 把:",
          en: "Choose the right placement of 应该 in a 把 sentence:",
          zh: "选择“应该”在把字句中的正确位置：",
        },
        stem: "我们 ___ 这个问题解决好。",
        options: ["把应该", "应该把", "把问题应该"],
        answer: "应该把",
        rationale: {
          vi: "Động từ năng nguyện 应该 luôn đặt ngay trước 把.",
          en: "Modal 应该 must precede 把.",
          zh: "能愿动词“应该”必须放在“把”前面。",
        },
      },
      {
        id: "zh-hsk4-ba-d2",
        kind: "tile_order",
        prompt: {
          vi: "Sắp xếp câu chữ 把 có phủ định 别:",
          en: "Order the tiles into a negative 把 sentence:",
          zh: "排列成正确的否定把字句：",
        },
        stem: "弄丢了 / 护照 / 把 / 别",
        answer: "别把护照弄丢了",
        rationale: {
          vi: "Trật tự chuẩn: 别 + 把 + O + V + bổ ngữ kết quả.",
          en: "Standard order: 别 + 把 + object + verb + result complement.",
          zh: "正确语序：别 + 把 + 宾语 + 动词 + 补语。",
        },
      },
      {
        id: "zh-hsk4-ba-d3",
        kind: "spot_error",
        prompt: {
          vi: "Sửa câu chữ 把 có động từ trần thiếu bổ ngữ:",
          en: "Fix the bare verb at the end of this 把 sentence:",
          zh: "改正把字句末尾光杆动词的错误：",
        },
        stem: "请你把窗户关。",
        answer: "请你把窗户关上。",
        rationale: {
          vi: "Động từ 关 cần bổ ngữ kết quả 上 (hoặc 好) khi đi với 把.",
          en: "Add a result complement like 上 after 关 in a 把 sentence.",
          zh: "把字句谓语不能是光杆动词“关”，需加补语“上”。",
        },
      },
    ],
  },
  {
    id: "zh-hsk4-bei-passive",
    version: 1,
    language: "zh",
    level: "HSK4",
    lessonIds: ["zh-4-05", "zh-4-14"],
    pattern: "被字句语用与限制 (被 passive nuances)",
    formula: "Recipient + (没/已经) + 被 (+ Agent) + V + Complement / 了",
    explanation: {
      vi: "Câu chữ 被 diễn tả đối tượng chịu tác động, truyền thống hay mang sắc thái bất lợi nhưng tiếng Trung hiện đại cũng dùng trung tính trong báo chí/hành chính (被评为, 被选中). Lưu ý: chủ thể gây hành động sau 被 có thể lược bỏ, nhưng động từ vẫn cần bổ ngữ hoặc 了, và phủ định 没 đứng TRƯỚC 被.",
      en: "The 被 passive highlights the affected subject. While often used for unfortunate events, modern formal Chinese also uses it neutrally (被选中, 被采用). The agent after 被 is optional, negation 没 precedes 被, and the verb needs a complement or 了.",
      zh: "“被”字句表示主语承受动作，传统多带不如意色彩，但在现代正式书面语中也常表客观中性（如“被选中”“被采用”）。施事可省略，否定词“没”放“被”前，动词后一般需带补语或“了”。",
    },
    contrastiveNote: {
      vi: "Tiếng Việt dùng 'được' (tích cực) rất nhiều trong khi tiếng Trung ưu tiên câu chủ động hoặc '受到/得到' cho điều tốt, tránh lạm dụng 被 cho mọi câu dịch từ tiếng Anh.",
      en: "Do not overuse 被 for every English passive; use active voice or 受到 when more natural.",
      zh: "不要把所有英语被动句都直译成“被”字句，积极义常可用“受到”或主动句。",
    },
    examples: [
      {
        target: "航班因为大雾被推迟了两个小时。",
        pinyin: "Hángbān yīnwèi dàwù bèi tuīchí le liǎng gè xiǎoshí.",
        gloss: {
          vi: "Chuyến bay bị hoãn hai tiếng vì sương mù dày đặc.",
          en: "The flight was delayed by two hours due to heavy fog.",
          zh: "航班因为大雾被推迟了两个小时。",
        },
        highlightSpan: [6, 10],
      },
      {
        target: "他的建议最终被团队采纳了。",
        pinyin: "Tā de jiànyì zuìzhōng bèi tuánduì cǎinà le.",
        gloss: {
          vi: "Đề xuất của anh ấy cuối cùng đã được cả nhóm tiếp nhận.",
          en: "His suggestion was finally adopted by the team.",
          zh: "他的建议最终被团队采纳了。",
        },
        highlightSpan: [6, 12],
      },
    ],
    commonMistakes: [
      {
        wrong: "我的自行车被偷。",
        right: "我的自行车被偷走了。",
        why: {
          vi: "Động từ trong câu 被 không nên để trần; cần bổ ngữ/了 như 偷走了.",
          en: "Add a complement or 了 (偷走了) so the passive verb is not left bare.",
          zh: "“被”字句动词后不能光杆，应补上结果补语和“了”（偷走了）。",
        },
      },
    ],
    microDrills: [
      {
        id: "zh-hsk4-bei-d1",
        kind: "reflex_choice",
        prompt: {
          vi: "Chọn vị trí đúng của 没 trong câu bị động chữ 被:",
          en: "Choose the correct negation order with 被:",
          zh: "选择“没”在被字句中的正确位置：",
        },
        stem: "那条消息 ___ 证实。",
        options: ["被没有", "没有被", "没被没有"],
        answer: "没有被",
        rationale: {
          vi: "Phủ định 没/没有 luôn đứng trước 被.",
          en: "Place 没/没有 before 被.",
          zh: "否定词“没有”必须放在“被”前面。",
        },
      },
      {
        id: "zh-hsk4-bei-d2",
        kind: "tile_order",
        prompt: {
          vi: "Sắp xếp câu bị động chuẩn:",
          en: "Order the tiles into a valid 被 sentence:",
          zh: "排列成正确的被字句：",
        },
        stem: "取消了 / 会议 / 被 / 临时",
        answer: "会议被临时取消了",
        rationale: {
          vi: "Trật tự: Chủ ngữ + 被 + trạng ngữ + V + 了.",
          en: "Order: Subject + 被 + adverb + verb + 了.",
          zh: "正确语序：会议 + 被 + 临时 + 取消了。",
        },
      },
      {
        id: "zh-hsk4-bei-d3",
        kind: "spot_error",
        prompt: {
          vi: "Sửa vị trí phó từ 没 trong câu chữ 被:",
          en: "Fix the placement of 没 in this 被 sentence:",
          zh: "改正“没”在被字句中的位置：",
        },
        stem: "这份报告被领导没批准。",
        answer: "这份报告没被领导批准。",
        rationale: {
          vi: "Đưa 没 lên đứng ngay trước 被.",
          en: "Move 没 before 被.",
          zh: "把“没”移到“被”前面。",
        },
      },
    ],
  },
  {
    id: "zh-hsk4-suiran-jinguan",
    version: 1,
    language: "zh",
    level: "HSK4",
    lessonIds: ["zh-4-01", "zh-4-04"],
    pattern: "虽然…但是… / 尽管…还是… (concession pairs)",
    formula: "虽然 + Fact A，但是/可是 + Contrast B | 尽管 + Fact A，还是/仍然 + Result B",
    explanation: {
      vi: "Cả hai cặp đều diễn tả sự nhượng bộ thực tế ('mặc dù... nhưng...'). 尽管…还是/仍然… có sắc thái nhấn mạnh hơn và trang trọng hơn 虽然…但是…, thường dùng khi kết quả vế sau không bị lay chuyển bởi khó khăn ở vế đầu.",
      en: "Both pairs express factual concession ('although... yet...'). 尽管…还是/仍然… carries stronger emphasis and slightly higher register than 虽然…但是…, stressing that the outcome holds despite the obstacle.",
      zh: "两组关联词都表示事实性转折让步。“尽管……还是/仍然……”语气比“虽然……但是……”更重、书面色彩更强，强调尽管存在某种情况，结果依然不变。",
    },
    contrastiveNote: {
      vi: "Khác với tiếng Anh (cấm dùng đồng thời although và but), tiếng Trung rất ưa dùng ĐỦ cả cặp 虽然…但是… hoặc 尽管…还是… để câu cân đối.",
      en: "Unlike English (which forbids although + but), Chinese naturally pairs 虽然 with 但是 (and 尽管 with 还是).",
      zh: "中文习惯成对使用“虽然……但是……”或“尽管……还是……”，不像英语那样不能连用 although 和 but。",
    },
    examples: [
      {
        target: "虽然成本略高，但是这套方案更稳定。",
        pinyin: "Suīrán chéngběn lüègāo, dànshì zhè tào fāng'àn gèng wěndìng.",
        gloss: {
          vi: "Tuy chi phí hơi cao hơn một chút nhưng phương án này ổn định hơn.",
          en: "Although the cost is slightly higher, this plan is more stable.",
          zh: "虽然成本略高，但是这套方案更稳定。",
        },
        highlightSpan: [0, 2],
      },
      {
        target: "尽管时间很紧，大家还是按时完成了任务。",
        pinyin: "Jǐnguǎn shíjiān hěn jǐn, dàjiā háishì ànshí wánchéng le rènwu.",
        gloss: {
          vi: "Dù thời gian rất gấp, mọi người vẫn hoàn thành nhiệm vụ đúng hạn.",
          en: "Even though time was tight, everyone still finished the task on time.",
          zh: "尽管时间很紧，大家还是按时完成了任务。",
        },
        highlightSpan: [0, 2],
      },
    ],
    commonMistakes: [
      {
        wrong: "尽管他很累，但是而且继续工作。",
        right: "尽管他很累，但还是继续工作。",
        why: {
          vi: "Không ghép 而且 (tăng tiến) vào vế chuyển ý của 尽管; dùng 还是 hoặc 但还是.",
          en: "Do not pair 尽管 with additive 而且; pair it with 还是 or 但还是.",
          zh: "“尽管”后不能接递进词“而且”，应搭配“还是”或“但还是”。",
        },
      },
    ],
    microDrills: [
      {
        id: "zh-hsk4-srjg-d1",
        kind: "reflex_choice",
        prompt: {
          vi: "Chọn từ phối hợp tự nhiên nhất với 尽管:",
          en: "Pick the natural correlative for 尽管:",
          zh: "选择与“尽管”最自然搭配的关联词：",
        },
        stem: "尽管下着大雨，他 ___ 坚持骑车去上班。",
        options: ["还是", "所以", "而且"],
        answer: "还是",
        rationale: {
          vi: "尽管…还是… diễn tả dù mưa to vẫn giữ nguyên hành động.",
          en: "尽管 pairs with 还是 to show an unchanged outcome.",
          zh: "“尽管……还是……”表示结果不受前面条件影响。",
        },
      },
      {
        id: "zh-hsk4-srjg-d2",
        kind: "cloze",
        prompt: {
          vi: "Điền từ mở đầu cặp nhượng bộ (虽然):",
          en: "Fill in the opening concession word for 但是:",
          zh: "填入与“但是”搭配的让步连词：",
        },
        stem: "___ 资料还不完整，但是基本方向已经清楚了。",
        answer: "虽然",
        rationale: {
          vi: "Cặp chuẩn 虽然…但是….",
          en: "Standard correlative pair 虽然…但是….",
          zh: "固定搭配“虽然……但是……”。",
        },
      },
      {
        id: "zh-hsk4-srjg-d3",
        kind: "spot_error",
        prompt: {
          vi: "Sửa lỗi phối sai liên từ nhân quả trong câu nhượng bộ:",
          en: "Fix the mismatched conjunction in this concession sentence:",
          zh: "改正让步复句中误用的因果连词：",
        },
        stem: "虽然路程很远，所以我们决定走过去。",
        answer: "虽然路程很远，但是我们决定走过去。",
        rationale: {
          vi: "Sau 虽然 phải dùng 但是/可是 chứ không phải 所以.",
          en: "Replace 所以 with 但是 to match 虽然.",
          zh: "“虽然”不能搭配“所以”，应改为“但是”。",
        },
      },
    ],
  },
  {
    id: "zh-hsk4-budan-bujin",
    version: 1,
    language: "zh",
    level: "HSK4",
    lessonIds: ["zh-4-08", "zh-4-13"],
    pattern: "不但…而且… / 不仅…还… (progressive addition)",
    formula: "Same S: S + 不但/不仅 + A，而且/还 + B | Diff S: 不但/不仅 + S1 + A，而且 + S2 + 也 + B",
    explanation: {
      vi: "Cấu trúc tăng tiến 'không những... mà còn...'. Quy tắc vị trí chủ ngữ cực quan trọng ở HSK 4: hai vế CÙNG chủ ngữ thì chủ ngữ đứng TRƯỚC 不但/不仅; hai vế KHÁC chủ ngữ thì chủ ngữ thứ nhất đứng SAU 不但/不仅.",
      en: "Progressive addition ('not only... but also...'). Subject placement is key at HSK 4: with the same subject, put the subject BEFORE 不但/不仅; with two different subjects, put S1 AFTER 不但/不仅.",
      zh: "递进关联词“不但……而且…… / 不仅……还……”。HSK4 核心考点是主语位置：前后主语相同时，主语放在“不但/不仅”之前；前后主语不同时，第一主语放在“不但/不仅”之后。",
    },
    contrastiveNote: {
      vi: "Người Việt rất hay đặt 不但 đầu câu ngay cả khi hai vế chung một chủ ngữ ('不但他会中文，而且会英文'); chuẩn ngữ pháp HSK 4 phải là '他不但会中文，而且会英文'.",
      en: "Move the shared subject in front of 不但/不仅 (他不但会… instead of 不但他会…).",
      zh: "同主语时主语必须提前到“不但/不仅”之前（他不但会……）。",
    },
    examples: [
      {
        target: "这项改进不仅节省了时间，而且降低了出错率。",
        pinyin: "Zhè xiàng gǎijìn bùjǐn jiéshěng le shíjiān, érqiě jiàngdī le chūcuòlǜ.",
        gloss: {
          vi: "Cải tiến này không chỉ tiết kiệm thời gian mà còn giảm tỷ lệ sai sót.",
          en: "This improvement not only saved time but also lowered the error rate.",
          zh: "这项改进不仅节省了时间，而且降低了出错率。",
        },
        highlightSpan: [4, 6],
      },
      {
        target: "不但老师满意，连家长也很放心。",
        pinyin: "Búdàn lǎoshī mǎnyì, lián jiāzhǎng yě hěn fàngxīn.",
        gloss: {
          vi: "Không chỉ giáo viên hài lòng mà ngay cả phụ huynh cũng rất yên tâm.",
          en: "Not only is the teacher satisfied, even the parents feel reassured.",
          zh: "不但老师满意，连家长也很放心。",
        },
        highlightSpan: [0, 2],
      },
    ],
    commonMistakes: [
      {
        wrong: "不但她会说汉语，而且还会写书法。",
        right: "她不但会说汉语，而且还会写书法。",
        why: {
          vi: "Hai vế chung chủ ngữ 她 nên phải đưa 她 lên trước 不但.",
          en: "Both clauses share subject 她, so place 她 before 不但.",
          zh: "前后分句同主语“她”，应把“她”移到“不但”前面。",
        },
      },
    ],
    microDrills: [
      {
        id: "zh-hsk4-bdbj-d1",
        kind: "reflex_choice",
        prompt: {
          vi: "Chọn vị trí chủ ngữ đúng khi hai vế cùng chủ ngữ 这本书:",
          en: "Pick the right subject order when both clauses share 这本书:",
          zh: "前后同主语“这本书”时，选择正确语序：",
        },
        stem: "___ 内容实用，而且例子很清晰。",
        options: ["不仅这本书", "这本书不仅", "这本书而且"],
        answer: "这本书不仅",
        rationale: {
          vi: "Cùng chủ ngữ 这本书 -> đặt trước 不仅.",
          en: "Shared subject 这本书 goes before 不仅.",
          zh: "同主语放“不仅”之前：这本书不仅。",
        },
      },
      {
        id: "zh-hsk4-bdbj-d2",
        kind: "cloze",
        prompt: {
          vi: "Điền liên từ tăng tiến vế hai (而且):",
          en: "Fill in the progressive connector for the second clause:",
          zh: "填入第二分句的递进连词：",
        },
        stem: "这个方法不但简单，___ 不需要额外费用。",
        answer: "而且",
        rationale: {
          vi: "Cặp tăng tiến chuẩn 不但…而且….",
          en: "Standard progressive pair 不但…而且….",
          zh: "固定递进搭配“不但……而且……”。",
        },
      },
      {
        id: "zh-hsk4-bdbj-d3",
        kind: "spot_error",
        prompt: {
          vi: "Sửa vị trí chủ ngữ trong câu cùng chủ ngữ:",
          en: "Fix the shared-subject placement:",
          zh: "改正同主语递进句的主语位置：",
        },
        stem: "不仅他熟悉流程，还帮新人检查文档。",
        answer: "他不仅熟悉流程，还帮新人检查文档。",
        rationale: {
          vi: "Đưa chủ ngữ chung 他 ra trước 不仅.",
          en: "Move shared subject 他 before 不仅.",
          zh: "将共同主语“他”移至“不仅”之前。",
        },
      },
    ],
  },
  {
    id: "zh-hsk4-zhiyao-zhiyou",
    version: 1,
    language: "zh",
    level: "HSK4",
    lessonIds: ["zh-4-09", "zh-4-12"],
    pattern: "只要…就… vs 只有…才… (sufficient vs necessary condition)",
    formula: "只要 + Sufficient Condition，就 + Result | 只有 + Only Necessary Condition，才 + Result",
    explanation: {
      vi: "Phân biệt hai điều kiện hay nhầm nhất HSK 4: 只要…就… là điều kiện ĐỦ ('chỉ cần có A là chắc chắn đạt B', vẫn có thể có cách khác); 只有…才… là điều kiện CẦN DUY NHẤT ('chỉ khi có A thì mới đạt B', thiếu A thì không thể).",
      en: "Contrast the two core HSK 4 conditionals: 只要…就… marks a sufficient condition ('as long as A, then B'); 只有…才… marks the sole necessary condition ('only if A, can B happen').",
      zh: "区分 HSK4 最易混的条件复句：“只要……就……”表示充分条件（满足这一条就足够产生结果）；“只有……才……”表示唯一必要条件（缺少这一条就无法实现结果）。",
    },
    contrastiveNote: {
      vi: "Cố định cặp khóa: 只要 LUÔN đi với 就; 只有 LUÔN đi với 才. Tuyệt đối không chéo '只要…才…' hay '只有…就…'.",
      en: "Never cross-pair them: always lock 只要 with 就 and 只有 with 才.",
      zh: "关联词不可混搭：必须固定“只要……就……”和“只有……才……”。",
    },
    examples: [
      {
        target: "只要今天提交申请，三天内就会收到回复。",
        pinyin: "Zhǐyào jīntiān tíjiāo shēnqǐng, sān tiān nèi jiù huì shōudào huífù.",
        gloss: {
          vi: "Chỉ cần nộp đơn hôm nay là trong ba ngày sẽ nhận được phản hồi.",
          en: "As long as you submit the application today, you will get a reply within three days.",
          zh: "只要今天提交申请，三天内就会收到回复。",
        },
        highlightSpan: [0, 2],
      },
      {
        target: "只有通过安全审核，才能正式上线。",
        pinyin: "Zhǐyǒu tōngguò ānquán shěnhé, cái néng zhèngshì shàngxiàn.",
        gloss: {
          vi: "Chỉ khi vượt qua kiểm duyệt an toàn mới có thể chính thức phát hành.",
          en: "Only after passing the security review can it go live.",
          zh: "只有通过安全审核，才能正式上线。",
        },
        highlightSpan: [0, 2],
      },
    ],
    commonMistakes: [
      {
        wrong: "只有每天练习，就能提高听力。",
        right: "只有每天练习，才能提高听力。",
        why: {
          vi: "只有 bắt buộc phối với 才, không phối với 就.",
          en: "只有 must pair with 才, not 就.",
          zh: "“只有”必须搭配“才”，不能搭配“就”。",
        },
      },
    ],
    microDrills: [
      {
        id: "zh-hsk4-zyzy-d1",
        kind: "reflex_choice",
        prompt: {
          vi: "Chọn phó từ đi với 只有 để biểu thị điều kiện cần duy nhất:",
          en: "Choose the adverb that pairs with 只有:",
          zh: "选择与“只有”搭配的副词：",
        },
        stem: "只有核对完原始数据，我们 ___ 能下结论。",
        options: ["就", "才", "也"],
        answer: "才",
        rationale: {
          vi: "Cặp điều kiện cần duy nhất: 只有…才….",
          en: "Necessary condition pair: 只有…才….",
          zh: "必要条件固定搭配“只有……才……”。",
        },
      },
      {
        id: "zh-hsk4-zyzy-d2",
        kind: "cloze",
        prompt: {
          vi: "Điền liên từ điều kiện đủ tương ứng với 就:",
          en: "Fill in the sufficient-condition opener matching 就:",
          zh: "填入与“就”搭配的充分条件连词：",
        },
        stem: "___ 你提前说明情况，大家就会理解。",
        answer: "只要",
        rationale: {
          vi: "Vế sau dùng 就 nên vế đầu điền 只要.",
          en: "The second clause uses 就, so pair it with 只要.",
          zh: "后半句用“就”，前半句对应“只要”。",
        },
      },
      {
        id: "zh-hsk4-zyzy-d3",
        kind: "spot_error",
        prompt: {
          vi: "Sửa lỗi bắt cặp chéo giữa 只要 và 才:",
          en: "Fix the mismatched pair 只要…才:",
          zh: "改正“只要……才……”的误配：",
        },
        stem: "只要按步骤操作，才不会出错。",
        answer: "只要按步骤操作，就不会出错。",
        rationale: {
          vi: "Đổi 才 thành 就 để khớp cặp 只要…就….",
          en: "Change 才 to 就 to match 只要.",
          zh: "将“才”改为“就”，构成“只要……就……”。",
        },
      },
    ],
  },
  {
    id: "zh-hsk4-yue-lai-yue",
    version: 1,
    language: "zh",
    level: "HSK4",
    lessonIds: ["zh-4-07", "zh-4-17"],
    pattern: "越…越… / 越来越… (progressive degree)",
    formula: "S + 越来越 + Adj/Mental V | S1 + 越 + V1/Adj1，(S2) + 越 + V2/Adj2",
    explanation: {
      vi: "越来越 + tính từ/động từ tâm lý diễn tả mức độ tăng dần theo thời gian ('ngày càng...'). 越 A 越 B diễn tả mức độ B thay đổi tỷ lệ theo A ('càng A càng B'). KHÔNG dùng 很, 非常 trước tính từ sau 越来越 hoặc 越.",
      en: "越来越 + adjective/mental verb expresses gradual increase over time ('more and more'). 越 A 越 B expresses parallel change ('the more A, the more B'). Never add degree adverbs like 很 or 非常 after 越来越/越.",
      zh: "“越来越 + 形容词/心理动词”表示随时间推移程度加深；“越 A 越 B”表示 B 随 A 的变化而加深。注意后面绝不能再加“很”“非常”等程度副词。",
    },
    contrastiveNote: {
      vi: "Lỗi rất hay gặp là ghép thêm 很 ('越来越很好' hoặc '越学越很难'); bản thân 越 đã mang nghĩa mức độ cao nên cấm thêm 很.",
      en: "Never insert 很 or 非常 after 越来越 or 越.",
      zh: "“越来越”和“越”本身已表程度，后面禁止加“很”或“非常”。",
    },
    examples: [
      {
        target: "参加社区阅读活动的人越来越多。",
        pinyin: "Cānjiā shèqū yuèdú huódòng de rén yuèláiyuè duō.",
        gloss: {
          vi: "Người tham gia hoạt động đọc sách cộng đồng ngày càng nhiều.",
          en: "More and more people are joining the community reading event.",
          zh: "参加社区阅读活动的人越来越多。",
        },
        highlightSpan: [10, 14],
      },
      {
        target: "这个问题越讨论越清楚。",
        pinyin: "Zhège wèntí yuè tǎolùn yuè qīngchu.",
        gloss: {
          vi: "Vấn đề này càng thảo luận càng sáng tỏ.",
          en: "The more we discuss this issue, the clearer it becomes.",
          zh: "这个问题越讨论越清楚。",
        },
        highlightSpan: [4, 10],
      },
    ],
    commonMistakes: [
      {
        wrong: "天气越来越很热了。",
        right: "天气越来越热了。",
        why: {
          vi: "Bỏ 很 sau 越来越 vì 越来越 đã là trạng ngữ chỉ mức độ.",
          en: "Remove 很 after 越来越 because 越来越 already expresses degree.",
          zh: "去掉“很”，“越来越”后不能再加程度副词。",
        },
      },
    ],
    microDrills: [
      {
        id: "zh-hsk4-yue-d1",
        kind: "reflex_choice",
        prompt: {
          vi: "Chọn cụm đúng sau 越来越:",
          en: "Choose the valid predicate after 越来越:",
          zh: "选择“越来越”后的正确搭配：",
        },
        stem: "她讲中文 ___。",
        options: ["越来越很流利", "越来越流利", "越来流利越"],
        answer: "越来越流利",
        rationale: {
          vi: "越来越 + tính từ trực tiếp, không chèn 很.",
          en: "Use 越来越 directly before 流利 without 很.",
          zh: "“越来越”直接修饰形容词“流利”，不加“很”。",
        },
      },
      {
        id: "zh-hsk4-yue-d2",
        kind: "tile_order",
        prompt: {
          vi: "Sắp xếp câu cấu trúc 越…越…:",
          en: "Order the tiles into a 越…越… sentence:",
          zh: "用“越……越……”排列句子：",
        },
        stem: "越 / 熟练 / 练 / 越",
        answer: "越练越熟练",
        rationale: {
          vi: "越 + động từ (练) + 越 + tính từ (熟练).",
          en: "Pattern: 越 + verb (练) + 越 + adjective (熟练).",
          zh: "结构：越 + 练 + 越 + 熟练。",
        },
      },
      {
        id: "zh-hsk4-yue-d3",
        kind: "spot_error",
        prompt: {
          vi: "Sửa lỗi dư phó từ mức độ 非常:",
          en: "Remove the redundant degree adverb:",
          zh: "删去句中多余的程度副词：",
        },
        stem: "大家对这个项目的兴趣越来越非常浓厚。",
        answer: "大家对这个项目的兴趣越来越浓厚。",
        rationale: {
          vi: "Xóa 非常 đứng sau 越来越.",
          en: "Delete 非常 after 越来越.",
          zh: "去掉“越来越”后面的“非常”。",
        },
      },
    ],
  },
  {
    id: "zh-hsk5-yi-jiu",
    version: 1,
    language: "zh",
    level: "HSK5",
    lessonIds: ["zh-5-05", "zh-5-14"],
    pattern: "一…就… (immediate succession & trigger)",
    formula: "S + 一 + Action 1，就 + Action 2 | S1 + 一 + V1，S2 + 就 + V2",
    explanation: {
      vi: "一…就… diễn tả hai sự việc nối tiếp tức thì ('vừa mới... liền...') hoặc quy luật tự nhiên/thói quen ('hễ... là...'). Khi có hai chủ ngữ khác nhau, chủ ngữ 2 đứng TRƯỚC 就 (他一开口，大家就安静了).",
      en: "一…就… expresses either immediate sequence ('as soon as A, immediately B') or a habitual trigger ('whenever A happens, B follows'). With two different subjects, place S2 BEFORE 就.",
      zh: "“一……就……”表示两个动作紧接着发生（刚……就……），或表示条件与规律（每当……就……）。前后主语不同时，第二主语放在“就”前。",
    },
    contrastiveNote: {
      vi: "Đừng thêm 了 ngay sau động từ đi với 一 ('一到了就打'); động từ sau 一 không mang 了, thay vào đó chỉ dùng 一 + V trực tiếp.",
      en: "Do not put aspect 了 right after the verb following 一.",
      zh: "“一”后面的动词通常不带“了”（说“一到就”，不说“一到了就”）。",
    },
    examples: [
      {
        target: "演讲一开始，大家就认真记起了笔记。",
        pinyin: "Yǎnjiǎng yì kāishǐ, dàjiā jiù rènzhēn jìqǐ le bǐjì.",
        gloss: {
          vi: "Bài diễn thuyết vừa bắt đầu, mọi người liền chăm chú ghi chép.",
          en: "As soon as the lecture began, everyone started taking careful notes.",
          zh: "演讲一开始，大家就认真记起了笔记。",
        },
        highlightSpan: [2, 5],
      },
      {
        target: "我一喝浓茶，晚上就睡不着。",
        pinyin: "Wǒ yì hē nóngchá, wǎnshang jiù shuìbuzháo.",
        gloss: {
          vi: "Hễ tôi uống trà đặc là tối lại không ngủ được.",
          en: "Whenever I drink strong tea, I cannot fall asleep at night.",
          zh: "我一喝浓茶，晚上就睡不着。",
        },
        highlightSpan: [1, 3],
      },
    ],
    commonMistakes: [
      {
        wrong: "他一走进办公室，就大家鼓掌。",
        right: "他一走进办公室，大家就鼓掌。",
        why: {
          vi: "Chủ ngữ vế sau (大家) phải đứng trước phó từ 就.",
          en: "The second subject 大家 must come before the adverb 就.",
          zh: "第二分句主语“大家”必须放在副词“就”之前。",
        },
      },
    ],
    microDrills: [
      {
        id: "zh-hsk5-yijiu-d1",
        kind: "reflex_choice",
        prompt: {
          vi: "Chọn trật tự đúng cho vế sau khi đổi chủ ngữ sang 系统:",
          en: "Choose the right order when the second subject is 系统:",
          zh: "第二分句主语换成“系统”时，选择正确语序：",
        },
        stem: "你一点击提交，___ 自动保存记录。",
        options: ["就系统", "系统就", "系统才"],
        answer: "系统就",
        rationale: {
          vi: "Chủ ngữ 2 (系统) đứng trước 就.",
          en: "Put subject 2 (系统) before 就.",
          zh: "主语“系统”放“就”前，与“一”呼应。",
        },
      },
      {
        id: "zh-hsk5-yijiu-d2",
        kind: "cloze",
        prompt: {
          vi: "Điền cặp phó từ tức thì (就):",
          en: "Fill in the immediate-result adverb:",
          zh: "填入表示紧接结果的副词：",
        },
        stem: "我一收到确认邮件，___ 立刻通知你。",
        answer: "就",
        rationale: {
          vi: "Cấu trúc cố định 一…就….",
          en: "Fixed pair 一…就….",
          zh: "固定搭配“一……就……”。",
        },
      },
      {
        id: "zh-hsk5-yijiu-d3",
        kind: "spot_error",
        prompt: {
          vi: "Sửa vị trí chủ ngữ vế hai trong câu 一…就…:",
          en: "Fix the placement of the second subject:",
          zh: "改正第二分句主语与“就”的位置：",
        },
        stem: "雨一停，就孩子们跑出去了。",
        answer: "雨一停，孩子们就跑出去了。",
        rationale: {
          vi: "Đưa 孩子们 lên trước 就.",
          en: "Move 孩子们 before 就.",
          zh: "把“孩子们”放到“就”前面。",
        },
      },
    ],
  },
  {
    id: "zh-hsk5-lian-dou-ye",
    version: 1,
    language: "zh",
    level: "HSK5",
    lessonIds: ["zh-5-03", "zh-5-12"],
    pattern: "连…都/也… (extreme emphasis 'even')",
    formula: "连 + Extreme Element + 都 / 也 + V/Adj",
    explanation: {
      vi: "连…都/也… đưa một trường hợp cực đoan nhất ra làm ví dụ ('ngay cả... cũng...') để suy ra các trường hợp khác càng khỏi phải nói. Có thể nhấn mạnh chủ ngữ (连孩子都懂), tân ngữ (他连水都没喝), hoặc lượng nhỏ nhất (一点儿也没剩).",
      en: "连…都/也… highlights an extreme example ('even...') to imply everything else is even more certain. It can emphasize a subject, a fronted object, or a minimal unit (连一口水也没喝).",
      zh: "“连……都/也……”举出极端例子以强调“甚至……都/也……”，可强调主语、提前的宾语或极小量（如“连一点儿都没剩”）。",
    },
    contrastiveNote: {
      vi: "Khi nhấn mạnh tân ngữ bằng 连, tân ngữ phải đảo lên TRƯỚC động từ và kèm 都 hoặc 也 ('连标题也没看', không nói '没看连标题').",
      en: "Front the emphasized object between 连 and 都/也 before the verb.",
      zh: "强调宾语时必须把宾语提到动词前，夹在“连”和“都/也”之间。",
    },
    examples: [
      {
        target: "这篇文章太短，连基本来源都没写清楚。",
        pinyin: "Zhè piān wénzhāng tài duǎn, lián jīběn láiyuán dōu méi xiě qīngchu.",
        gloss: {
          vi: "Bài viết này quá ngắn, ngay cả nguồn cơ bản cũng không ghi rõ.",
          en: "This article is too brief; it does not even state basic sources clearly.",
          zh: "这篇文章太短，连基本来源都没写清楚。",
        },
        highlightSpan: [7, 13],
      },
      {
        target: "连经验丰富的编辑也看漏了这个细节。",
        pinyin: "Lián jīngyàn fēngfù de biānjí yě kànlòu le zhège xìjié.",
        gloss: {
          vi: "Ngay cả biên tập viên giàu kinh nghiệm cũng bỏ sót chi tiết này.",
          en: "Even an experienced editor overlooked this detail.",
          zh: "连经验丰富的编辑也看漏了这个细节。",
        },
        highlightSpan: [0, 9],
      },
    ],
    commonMistakes: [
      {
        wrong: "他太忙了，连午饭没吃。",
        right: "他太忙了，连午饭都没吃。",
        why: {
          vi: "Sau 连 + danh từ bắt buộc phải có 都 hoặc 也 trước động từ.",
          en: "连 requires 都 or 也 before the verb.",
          zh: "“连”后面必须搭配“都”或“也”。",
        },
      },
    ],
    microDrills: [
      {
        id: "zh-hsk5-lian-d1",
        kind: "reflex_choice",
        prompt: {
          vi: "Chọn từ bắt buộc đi cùng 连:",
          en: "Pick the required partner for 连:",
          zh: "选择必须与“连”呼应的副词：",
        },
        stem: "她紧张得连自己的名字 ___ 差点忘了。",
        options: ["才", "都", "就"],
        answer: "都",
        rationale: {
          vi: "Cấu trúc cố định 连…都/也….",
          en: "Fixed frame 连…都/也….",
          zh: "固定句式“连……都/也……”。",
        },
      },
      {
        id: "zh-hsk5-lian-d2",
        kind: "tile_order",
        prompt: {
          vi: "Sắp xếp câu nhấn mạnh cực đoan với 连…也…:",
          en: "Order the tiles into a 连…也… sentence:",
          zh: "排列成“连……也……”句：",
        },
        stem: "没说 / 一句话 / 也 / 他 / 连",
        answer: "他连一句话也没说",
        rationale: {
          vi: "Trật tự: Chủ ngữ + 连 + tân ngữ cực tiểu + 也 + phủ định.",
          en: "Order: Subject + 连 + minimal object + 也 + negation.",
          zh: "语序：他 + 连 + 一句话 + 也 + 没说。",
        },
      },
      {
        id: "zh-hsk5-lian-d3",
        kind: "spot_error",
        prompt: {
          vi: "Sửa lỗi thiếu 都/也 trong câu chữ 连:",
          en: "Add the missing 都/也 to this 连 sentence:",
          zh: "补全“连”字句缺少的副词：",
        },
        stem: "这么简单的题，连小学生会做。",
        answer: "这么简单的题，连小学生都会做。",
        rationale: {
          vi: "Thêm 都 (hoặc 也) ngay sau 小学生.",
          en: "Insert 都 after 小学生 to complete 连…都.",
          zh: "在“小学生”后加上“都”。",
        },
      },
    ],
  },
  {
    id: "zh-hsk5-directional-figurative",
    version: 1,
    language: "zh",
    level: "HSK5",
    lessonIds: ["zh-5-06", "zh-5-08"],
    pattern: "趋向补语引申义 (出来 / 下去 / 起来 figurative)",
    formula: "V + 出来 (emerge/identify) | V + 下去 (continue) | V + 起来 (start / evaluate / gather)",
    explanation: {
      vi: "Ngoài nghĩa phương hướng vật lý, ba bổ ngữ xu hướng ở HSK 5 mang nghĩa ẩn dụ cực phổ biến: V+出来 (nhận ra, tạo ra từ không thành có: 看出来, 想出来); V+下去 (tiếp tục duy trì: 坚持下去, 说下去); V+起来 (bắt đầu diễn ra hoặc đánh giá khi nhìn/nghe: 笑起来, 看起来, 听起来).",
      en: "Beyond physical motion, three HSK 5 directional complements carry core figurative senses: V+出来 (emerge, recognize, produce), V+下去 (continue an ongoing action), and V+起来 (begin/intensify, gather, or 'seem when perceived': 看起来, 听起来).",
      zh: "除空间位移外，三个趋向补语在 HSK5 中常表引申义：V+出来（辨认出或产生新事物，如看出来、想出来）；V+下去（动作继续进行，如坚持下去）；V+起来（动作开始、收拢或感官评价，如笑起来、看起来）。",
    },
    contrastiveNote: {
      vi: "Với '起来' mang nghĩa bắt đầu và có tân ngữ (chưa xảy ra hoặc đang xảy ra), tân ngữ chèn GIỮA 起 và 来 ('聊起天来', '唱起歌来') thay vì đặt cuối câu.",
      en: "When V+起来 takes an object for 'start doing', insert the object between 起 and 来 (聊起天来).",
      zh: "表示动作开始且带宾语时，宾语通常嵌在“起”和“来”中间（如“聊起天来”）。",
    },
    examples: [
      {
        target: "从她的语气里，我听出来她还有顾虑。",
        pinyin: "Cóng tā de yǔqì lǐ, wǒ tīngchūlái tā hái yǒu gùlǜ.",
        gloss: {
          vi: "Qua giọng điệu của cô ấy, tôi nghe ra được cô ấy vẫn còn băn khoăn.",
          en: "From her tone, I could tell she still had reservations.",
          zh: "从她的语气里，我听出来她还有顾虑。",
        },
        highlightSpan: [8, 11],
      },
      {
        target: "这个办法听起来很合理，但需要坚持做下去。",
        pinyin: "Zhège bànfǎ tīngqǐlái hěn hélǐ, dàn xūyào jiānchí zuòxiàqù.",
        gloss: {
          vi: "Cách này nghe có vẻ rất hợp lý, nhưng cần kiên trì làm tiếp.",
          en: "This method sounds very reasonable, but we need to keep doing it.",
          zh: "这个办法听起来很合理，但需要坚持做下去。",
        },
        highlightSpan: [4, 7],
      },
    ],
    commonMistakes: [
      {
        wrong: "天气突然冷下去了。",
        right: "天气突然冷起来了。",
        why: {
          vi: "Bắt đầu trở lạnh (trạng thái mới khởi phát) dùng 起来, không dùng 下去 (chỉ sự tiếp diễn đã có sẵn).",
          en: "Use 起来 when a state begins suddenly (冷起来了); 下去 means continuing an already ongoing state.",
          zh: "表示状态开始出现用“起来”（冷起来了），“下去”表示已有状态的延续。",
        },
      },
    ],
    microDrills: [
      {
        id: "zh-hsk5-dir-d1",
        kind: "reflex_choice",
        prompt: {
          vi: "Chọn bổ ngữ xu hướng nghĩa 'nhận ra / tìm ra':",
          en: "Pick the figurative complement meaning 'figure out / recognize':",
          zh: "选择表示“辨认出/想出”的趋向补语：",
        },
        stem: "他换了发型，我差点没认 ___。",
        options: ["出来", "下去", "起来"],
        answer: "出来",
        rationale: {
          vi: "认出来 = nhận ra (từ mơ hồ sang rõ ràng).",
          en: "认出来 means to recognize someone.",
          zh: "“认出来”表示辨认出某人。",
        },
      },
      {
        id: "zh-hsk5-dir-d2",
        kind: "cloze",
        prompt: {
          vi: "Điền bổ ngữ chỉ 'tiếp tục làm' sau 坚持:",
          en: "Fill in the complement meaning 'keep going':",
          zh: "填入表示“继续进行”的补语：",
        },
        stem: "虽然刚开始很难，但只要坚持 ___ 就会有收获。",
        answer: "下去",
        rationale: {
          vi: "坚持下去 = kiên trì tiếp tục.",
          en: "坚持下去 means to keep persisting.",
          zh: "“坚持下去”表示持续坚持。",
        },
      },
      {
        id: "zh-hsk5-dir-d3",
        kind: "spot_error",
        prompt: {
          vi: "Sửa bổ ngữ xu hướng đánh giá cảm quan 'nhìn có vẻ':",
          en: "Fix the sensory evaluation complement ('looks like'):",
          zh: "改正表示感官评价“看起来”的补语：",
        },
        stem: "这张设计图看下去非常简洁。",
        answer: "这张设计图看起来非常简洁。",
        rationale: {
          vi: "Đánh giá qua cảm quan dùng 看起来, không dùng 看下去.",
          en: "Sensory evaluation takes 看起来, not 看下去.",
          zh: "表示“从外观上看觉得……”用“看起来”。",
        },
      },
    ],
  },
  {
    id: "zh-hsk5-potential-complements",
    version: 1,
    language: "zh",
    level: "HSK5",
    lessonIds: ["zh-5-04", "zh-5-15"],
    pattern: "可能补语 (V + 得/不 + 了 / 动 / 起)",
    formula: "V + 得/不 + 了 (liǎo: able/unable to complete) | 动 (physically move) | 起 (afford/bear)",
    explanation: {
      vi: "Bổ ngữ khả năng chèn 得 (có thể) hoặc 不 (không thể) giữa động từ và bổ ngữ: V+得了/不了 (đọc liǎo: làm nổi/không làm nổi, hết/không hết); V+得动/不动 (đủ sức di chuyển/ăn/đi hay không); V+得起/不起 (đủ tiền/khả năng gánh vác hay không: 买不起, 对得起).",
      en: "Potential complements insert 得 (can) or 不 (cannot) between a verb and complement: 得/不了 (liǎo: able to complete or handle), 得/不动 (have physical strength to move/walk/chew), 得/不起 (able to afford financially or emotionally).",
      zh: "可能补语在动词和补语间加“得/不”：V+得/不了（liǎo，表示能否完成或承受）；V+得/不动（表示体力上能否移动或继续）；V+得/不起（表示经济或心理上能否负担得起，如买不起、对得起）。",
    },
    contrastiveNote: {
      vi: "CẤM dùng đồng thời 能 với bổ ngữ khả năng phủ định ('不能买不起' là sai lặp nghĩa); chỉ dùng '买不起' hoặc '走不动'.",
      en: "Do not stack 能/不能 in front of a potential complement like 买不起 or 走不动.",
      zh: "可能补语本身已含“能不能”的意思，前面不要再叠加“能/不能”。",
    },
    examples: [
      {
        target: "这么重的箱子，我一个人搬不动。",
        pinyin: "Zhème zhòng de xiāngzi, wǒ yígè rén bānbudòng.",
        gloss: {
          vi: "Cái thùng nặng thế này, một mình tôi không khiêng nổi.",
          en: "This box is so heavy that I cannot lift it by myself.",
          zh: "这么重的箱子，我一个人搬不动。",
        },
        highlightSpan: [11, 14],
      },
      {
        target: "今天任务太多，下班前肯定做不完也处理不了。",
        pinyin: "Jīntiān rènwu tài duō, xiàbān qián kěndìng zuòbuwán yě chǔlǐbuliǎo.",
        gloss: {
          vi: "Hôm nay việc nhiều quá, trước giờ tan làm chắc chắn làm không xong cũng xử lý không xuể.",
          en: "There are too many tasks today; I definitely cannot finish or handle them all before leaving.",
          zh: "今天任务太多，下班前肯定做不完也处理不了。",
        },
        highlightSpan: [16, 20],
      },
    ],
    commonMistakes: [
      {
        wrong: "这套设备太贵，我们不能买不起。",
        right: "这套设备太贵，我们买不起。",
        why: {
          vi: "买不起 đã mang nghĩa 'không mua nổi', bỏ 不能 bị lặp nghĩa.",
          en: "买不起 already means cannot afford; drop redundant 不能.",
          zh: "“买不起”已含否定可能义，去掉多余的“不能”。",
        },
      },
    ],
    microDrills: [
      {
        id: "zh-hsk5-pot-d1",
        kind: "reflex_choice",
        prompt: {
          vi: "Chọn bổ ngữ khả năng nghĩa 'không đủ tiền mua nổi':",
          en: "Choose the potential complement for 'cannot afford to buy':",
          zh: "选择表示“经济上负担不起”的可能补语：",
        },
        stem: "市中心的房租太高，刚毕业的学生租 ___。",
        options: ["不动", "不起", "不了"],
        answer: "不起",
        rationale: {
          vi: "Chi phí vượt khả năng chi trả -> 租不起.",
          en: "Financial affordability uses 租不起.",
          zh: "表示经济上承担不起用“不起”（租不起）。",
        },
      },
      {
        id: "zh-hsk5-pot-d2",
        kind: "cloze",
        prompt: {
          vi: "Điền phủ định của 受得了 (chịu không nổi):",
          en: "Fill in the negative form of 受得了 (cannot stand it):",
          zh: "填入“受得了”的否定形式：",
        },
        stem: "工地噪音太大，附近居民实在受 ___。",
        answer: "不了",
        rationale: {
          vi: "受不了 (shòubuliǎo) = không chịu nổi.",
          en: "受不了 means unbearable / cannot stand.",
          zh: "“受不了”表示无法忍受。",
        },
      },
      {
        id: "zh-hsk5-pot-d3",
        kind: "spot_error",
        prompt: {
          vi: "Sửa lỗi lặp 不能 trước bổ ngữ khả năng:",
          en: "Remove the redundant modal before the potential complement:",
          zh: "改正可能补语前多余的能愿动词：",
        },
        stem: "走了三个小时，我实在不能走不动了。",
        answer: "走了三个小时，我实在走不动了。",
        rationale: {
          vi: "Xóa 不能 trước 走不动.",
          en: "Delete 不能 before 走不动.",
          zh: "去掉“走不动”前面的“不能”。",
        },
      },
    ],
  },
  {
    id: "zh-hsk5-dui-duiyu-guanyu",
    version: 1,
    language: "zh",
    level: "HSK5",
    lessonIds: ["zh-5-01", "zh-5-11"],
    pattern: "对 / 对于 / 关于 (preposition contrast)",
    formula: "S + 对 + Target + V/Adj | 对于 + Issue，S + View | 关于 + Topic (+ 的 + N)",
    explanation: {
      vi: "Phân biệt 3 giới từ rất dễ nhầm: 对 phạm vi rộng nhất, chỉ hướng hành động/thái độ (我对你说, 对健康有益); 对于 chỉ thái độ/nhận xét đối với một đối tượng cụ thể, hay đặt đầu câu hoặc sau chủ ngữ (không dùng cho hành động trực tiếp giữa người với người như 对我说); 关于 chỉ phạm vi chủ đề ('về chủ đề...'), đặt ĐẦU câu hoặc làm định ngữ với 的 (关于合同的说明), KHÔNG đặt sau chủ ngữ.",
      en: "Contrast the three prepositions: 对 is broadest (direction, attitude, impact); 对于 introduces the target of an attitude or policy (not direct speech like 对我说); 关于 introduces a topic/scope ('regarding') and goes at the sentence start or before 的 + noun, NEVER after the subject.",
      zh: "区分三个介词：“对”范围最广，可表动作对象、态度和影响；“对于”引进态度或处理的对象，多用于句首或主语后（不能替代“对我说”）；“关于”引进涉及的范围或主题，只能放句首或作定语（关于……的），不能放在主语之后。",
    },
    contrastiveNote: {
      vi: "Lỗi sai phổ biến nhất: đặt 关于 sau chủ ngữ ('我关于这件事有意见' là SAI; phải sửa thành '关于这件事，我有意见' hoặc '我对于这件事有意见').",
      en: "Never place 关于 after the subject; put 关于 at the front or switch to 对/对于.",
      zh: "绝不能把“关于”放在主语后面，应移到句首或改用“对/对于”。",
    },
    examples: [
      {
        target: "关于这份协议的适用范围，我们还需要进一步核实。",
        pinyin: "Guānyú zhè fèn xiéyì de shìyòng fànwéi, wǒmen hái xūyào jìnyíbù héshí.",
        gloss: {
          vi: "Về phạm vi áp dụng của thỏa thuận này, chúng ta vẫn cần xác minh thêm.",
          en: "Regarding the scope of this agreement, we still need to verify further.",
          zh: "关于这份协议的适用范围，我们还需要进一步核实。",
        },
        highlightSpan: [0, 2],
      },
      {
        target: "对于这个提案，大家提出了不同的看法。",
        pinyin: "Duìyú zhège tí'àn, dàjiā tíchū le bùtóng de kànfǎ.",
        gloss: {
          vi: "Đối với đề xuất này, mọi người đã đưa ra những quan điểm khác nhau.",
          en: "With regard to this proposal, everyone raised different views.",
          zh: "对于这个提案，大家提出了不同的看法。",
        },
        highlightSpan: [0, 2],
      },
    ],
    commonMistakes: [
      {
        wrong: "我关于这个问题不太了解。",
        right: "关于这个问题，我不太了解。",
        why: {
          vi: "Cụm 关于 không đứng sau chủ ngữ 我; chuyển lên đầu câu hoặc đổi thành 对.",
          en: "A 关于 phrase cannot follow the subject; front it to the start of the sentence.",
          zh: "“关于”短语不能放在主语后，应提到句首。",
        },
      },
    ],
    microDrills: [
      {
        id: "zh-hsk5-ddg-d1",
        kind: "reflex_choice",
        prompt: {
          vi: "Chọn giới từ làm định ngữ trước 的 + danh từ (tài liệu về...):",
          en: "Pick the preposition that modifies a noun with 的:",
          zh: "选择可加“的”作定语的介词：",
        },
        stem: "我刚整理好一份 ___ 语言技术的资料。",
        options: ["对于", "关于", "把"],
        answer: "关于",
        rationale: {
          vi: "关于 + chủ đề + 的 + danh từ (không dùng 对于 làm định ngữ trực tiếp như vậy).",
          en: "关于 + topic + 的 + noun is the standard modifier pattern.",
          zh: "“关于……的资料”表示主题范围，用“关于”。",
        },
      },
      {
        id: "zh-hsk5-ddg-d2",
        kind: "cloze",
        prompt: {
          vi: "Điền giới từ chỉ đối tượng trực tiếp của động từ 笑 (mỉm cười với tôi):",
          en: "Fill in the preposition for direct interpersonal action:",
          zh: "填入表示直接动作对象的介词：",
        },
        stem: "她 ___ 我笑了笑，表示同意。",
        answer: "对",
        rationale: {
          vi: "Hành động trực tiếp hướng tới người khác chỉ dùng 对, không dùng 对于/关于.",
          en: "Direct action toward a person requires 对 (not 对于 or 关于).",
          zh: "面向具体人的直接动作只能用“对”。",
        },
      },
      {
        id: "zh-hsk5-ddg-d3",
        kind: "spot_error",
        prompt: {
          vi: "Sửa vị trí sai của 关于 sau chủ ngữ:",
          en: "Fix the placement of 关于 after the subject:",
          zh: "改正“关于”位于主语后的语病：",
        },
        stem: "我们关于这次调查的结果非常重视。",
        answer: "我们对这次调查的结果非常重视。",
        rationale: {
          vi: "Sau chủ ngữ 我们, đổi 关于 thành 对 (hoặc 对于).",
          en: "After the subject 我们, replace 关于 with 对.",
          zh: "主语后表态度对象应用“对”（或把“关于”提至句首）。",
        },
      },
    ],
  },
  {
    id: "zh-hsk5-chule-yiwai",
    version: 1,
    language: "zh",
    level: "HSK5",
    lessonIds: ["zh-5-10", "zh-5-18"],
    pattern: "除了…以外 (exclusion vs inclusion)",
    formula: "除了 X 以外，… 都 … (exclude X) | 除了 X 以外，… 还 / 也 … (include X + more)",
    explanation: {
      vi: "Cấu trúc 除了…以外 có hai nghĩa ngược nhau tùy phó từ vế sau: đi với 都 là LOẠI TRỪ ('ngoại trừ X ra, tất cả đều...'); đi với 还 / 也 là BỔ SUNG ('ngoài X ra, còn... nữa').",
      en: "除了…以外 changes meaning based on the adverb in the main clause: with 都 it excludes X ('except for X, all...'); with 还 or 也 it includes X and adds more ('in addition to X, also...').",
      zh: "“除了……以外”根据后半句副词区分两义：搭配“都”表排除（把 X 排除在外，其余都……）；搭配“还/也”表加合补充（包含 X 在内，此外还有……）。",
    },
    contrastiveNote: {
      vi: "Khi đọc hiểu HSK 5, luôn nhìn ngay phó từ vế sau (都 vs 还/也) để biết đối tượng X có nằm trong tập kết quả hay bị loại ra.",
      en: "Check 都 versus 还/也 in the second clause to tell exclusion from inclusion.",
      zh: "阅读时务必看后句的“都”与“还/也”，以判断 X 是否被排除。",
    },
    examples: [
      {
        target: "除了周日以外，图书馆每天都开放。",
        pinyin: "Chúle Zhōurì yǐwài, túshūguǎn měitiān dōu kāifàng.",
        gloss: {
          vi: "Ngoại trừ Chủ nhật ra, thư viện mở cửa tất cả các ngày.",
          en: "Except for Sunday, the library is open every day.",
          zh: "除了周日以外，图书馆每天都开放。",
        },
        highlightSpan: [0, 6],
      },
      {
        target: "除了中文以外，她还会说越南语和英语。",
        pinyin: "Chúle Zhōngwén yǐwài, tā hái huì shuō Yuènányǔ hé Yīngyǔ.",
        gloss: {
          vi: "Ngoài tiếng Trung ra, cô ấy còn biết nói tiếng Việt và tiếng Anh.",
          en: "Besides Chinese, she can also speak Vietnamese and English.",
          zh: "除了中文以外，她还会说越南语和英语。",
        },
        highlightSpan: [0, 6],
      },
    ],
    commonMistakes: [
      {
        wrong: "除了小王以外，其他人都还参加了会议。",
        right: "除了小王以外，其他人都参加了会议。",
        why: {
          vi: "Loại trừ Tiểu Vương thì chỉ dùng 都, không ghép chung 都还 gây mâu thuẫn loại trừ/bổ sung.",
          en: "Use 都 alone for exclusion; combining 都 and 还 creates conflicting meanings.",
          zh: "表排除只用“都”，不能把“都”和“还”混在一起。",
        },
      },
    ],
    microDrills: [
      {
        id: "zh-hsk5-cl-d1",
        kind: "reflex_choice",
        prompt: {
          vi: "Chọn phó từ mang nghĩa BỔ SUNG ('ngoài báo cáo ra, còn chuẩn bị thêm bản tóm tắt'):",
          en: "Choose the adverb for inclusion ('in addition to'):",
          zh: "选择表示加合补充的副词：",
        },
        stem: "除了正式报告以外，她 ___ 准备了一页摘要。",
        options: ["还", "才", "却"],
        answer: "还",
        rationale: {
          vi: "Bổ sung thêm một mục nữa dùng 除了…以外，还….",
          en: "Inclusion uses 除了…以外，还….",
          zh: "表“除此之外还有”用“还”。",
        },
      },
      {
        id: "zh-hsk5-cl-d2",
        kind: "cloze",
        prompt: {
          vi: "Điền phó từ mang nghĩa LOẠI TRỪ (tất cả đều đồng ý trừ một mục):",
          en: "Fill in the exclusion adverb:",
          zh: "填入表示排除的副词：",
        },
        stem: "除了第三条以外，其他条款大家 ___ 同意。",
        answer: "都",
        rationale: {
          vi: "Loại trừ điều khoản 3, các điều khoản khác đều đồng ý -> 都.",
          en: "Excluding clause 3, everyone agrees on all the rest -> 都.",
          zh: "排除第三条后其余全部同意，用“都”。",
        },
      },
      {
        id: "zh-hsk5-cl-d3",
        kind: "spot_error",
        prompt: {
          vi: "Sửa câu dùng sai phó từ loại trừ trong câu bổ sung:",
          en: "Fix the adverb for an inclusive sentence:",
          zh: "改正补充义句子中误用的副词：",
        },
        stem: "除了看书以外，我也都喜欢听播客。",
        answer: "除了看书以外，我也喜欢听播客。",
        rationale: {
          vi: "Bỏ 都 thừa, giữ 也 cho nghĩa bổ sung.",
          en: "Remove redundant 都 and keep 也 for inclusion.",
          zh: "删去多余的“都”，保留表加合的“也”。",
        },
      },
    ],
  },
  {
    id: "zh-hsk6-jiran-jiu",
    version: 1,
    language: "zh",
    level: "HSK6",
    lessonIds: ["zh-6-05", "zh-6-10"],
    pattern: "既然…就… (deductive premise 'since')",
    formula: "既然 + Accepted Fact/Premise，(那么) + S + 就 + Logical Conclusion / Suggestion",
    explanation: {
      vi: "既然…就… dùng khi cả hai bên đã công nhận một tiền đề có sẵn ('đã... thì...'), rồi từ đó rút ra kết luận, lời khuyên hoặc quyết định hợp lý. Khác với 因为…所以… (giải thích nguyên nhân khách quan cho người chưa biết).",
      en: "既然…就… starts from a known or accepted premise ('since/now that...') and draws a logical conclusion, suggestion, or decision. Unlike 因为…所以…, it reasons from shared facts rather than explaining an unknown cause.",
      zh: "“既然……就……”先提出双方已知或已成事实的前提，再顺理成章地推导出结论、建议或决定，重在推论；而“因为……所以……”重在说明客观原因。",
    },
    contrastiveNote: {
      vi: "Cố định cặp 既然…就… (hoặc 既然…那就…), không ghép 既然 với 所以.",
      en: "Pair 既然 with 就 (or 那就), never with 所以.",
      zh: "“既然”搭配“就/那就”，不能与“所以”混搭。",
    },
    examples: [
      {
        target: "既然双方已经确认了时间表，就按这个版本执行吧。",
        pinyin: "Jìrán shuāngfāng yǐjīng quèrèn le shíjiānbiǎo, jiù àn zhège bǎnběn zhíxíng ba.",
        gloss: {
          vi: "Hai bên đã xác nhận lịch trình rồi thì cứ thực hiện theo bản này đi.",
          en: "Since both sides have confirmed the schedule, let us execute this version.",
          zh: "既然双方已经确认了时间表，就按这个版本执行吧。",
        },
        highlightSpan: [0, 2],
      },
      {
        target: "既然承担了这项职责，就应该把边界说清楚。",
        pinyin: "Jìrán chéngdān le zhè xiàng zhízé, jiù yīnggāi bǎ biānjiè shuō qīngchu.",
        gloss: {
          vi: "Đã gánh vác trách nhiệm này thì nên nói rõ ranh giới công việc.",
          en: "Now that you have taken on this responsibility, you should state its boundaries clearly.",
          zh: "既然承担了这项职责，就应该把边界说清楚。",
        },
        highlightSpan: [0, 2],
      },
    ],
    commonMistakes: [
      {
        wrong: "既然你已经答应了，所以一定要守信。",
        right: "既然你已经答应了，就一定要守信。",
        why: {
          vi: "既然 đi với 就, không đi với 所以.",
          en: "Pair 既然 with 就 instead of 所以.",
          zh: "“既然”应与“就”呼应，不能配“所以”。",
        },
      },
    ],
    microDrills: [
      {
        id: "zh-hsk6-jr-d1",
        kind: "reflex_choice",
        prompt: {
          vi: "Chọn liên từ suy luận từ tiền đề đã biết:",
          en: "Pick the premise-based deductive connector:",
          zh: "选择从已知前提出发进行推论的连词：",
        },
        stem: "___ 试运行方案已经通过，我们就从下周开始记录数据。",
        options: ["既然", "虽然", "即使"],
        answer: "既然",
        rationale: {
          vi: "Tiền đề đã thông qua -> rút ra quyết định bắt đầu tuần sau dùng 既然…就….",
          en: "Known premise leading to a decision takes 既然…就….",
          zh: "依据已通过的前提推导出行动，用“既然……就……”。",
        },
      },
      {
        id: "zh-hsk6-jr-d2",
        kind: "cloze",
        prompt: {
          vi: "Điền phó từ vế kết luận cho 既然:",
          en: "Fill in the conclusion adverb matching 既然:",
          zh: "填入与“既然”搭配的推论副词：",
        },
        stem: "既然天气预报说有台风，活动 ___ 改期吧。",
        answer: "就",
        rationale: {
          vi: "Cặp suy luận chuẩn 既然…就….",
          en: "Standard deductive pair 既然…就….",
          zh: "固定推论搭配“既然……就……”。",
        },
      },
      {
        id: "zh-hsk6-jr-d3",
        kind: "spot_error",
        prompt: {
          vi: "Sửa lỗi ghép 既然 với 所以:",
          en: "Fix the mismatched pair 既然…所以:",
          zh: "改正“既然……所以……”的误配：",
        },
        stem: "既然大家都在场，所以趁机把细节定下来。",
        answer: "既然大家都在场，就趁机把细节定下来。",
        rationale: {
          vi: "Đổi 所以 thành 就 để khớp 既然.",
          en: "Replace 所以 with 就 to match 既然.",
          zh: "将“所以”改为“就”。",
        },
      },
    ],
  },
  {
    id: "zh-hsk6-yuqi-buru",
    version: 1,
    language: "zh",
    level: "HSK6",
    lessonIds: ["zh-6-08", "zh-6-19"],
    pattern: "与其…不如… (preference 'rather than... better to...')",
    formula: "与其 + Rejected Option A，不如 / 倒不如 + Preferred Option B",
    explanation: {
      vi: "与其 A，不如 B dùng để so sánh hai lựa chọn rồi bỏ A chọn B ('thay vì làm A, chi bằng làm B'). Vế sau có thể thêm 倒不如 hoặc 还不如 để nhấn mạnh lựa chọn B hợp lý, khả thi hơn.",
      en: "与其 A，不如 B weighs two options, rejecting A in favor of B ('rather than A, it is better to B'). Adding 倒不如 or 还不如 strengthens the preference for B.",
      zh: "“与其 A，不如 B”用于权衡两种选择，舍弃前者而选择后者（宁可不选 A，不如选 B）。后句可用“倒不如/还不如”加强倾向语气。",
    },
    contrastiveNote: {
      vi: "Chú ý thứ tự: phương án BỊ BỎ luôn nằm sau 与其; phương án ĐƯỢC CHỌN luôn nằm sau 不如. Tránh đảo ngược khiến câu trái hẳn ý muốn nói.",
      en: "Put the rejected choice after 与其 and the recommended choice after 不如.",
      zh: "“与其”后放舍弃的选项，“不如”后放选择的选项，切勿颠倒。",
    },
    examples: [
      {
        target: "与其勉强答应后再爽约，不如一开始就礼貌婉拒。",
        pinyin: "Yǔqí miǎnqiǎng dāying hòu zài shuǎngyuē, bùrú yì kāishǐ jiù lǐmào wǎnjù.",
        gloss: {
          vi: "Thay vì miễn cưỡng nhận lời rồi thất hẹn, chi bằng từ đầu cứ lịch sự từ chối khéo.",
          en: "Rather than reluctantly agreeing and cancelling later, it is better to decline politely from the start.",
          zh: "与其勉强答应后再爽约，不如一开始就礼貌婉拒。",
        },
        highlightSpan: [0, 2],
      },
      {
        target: "与其追求面面俱到，倒不如先确保核心流程公平可行。",
        pinyin: "Yǔqí zhuīqiú miànmiànjùdào, dàobùrú xiān quèbǎo héxīn liúchéng gōngpíng kěxíng.",
        gloss: {
          vi: "Thay vì tham ôm đồm mọi mặt, chi bằng trước hết bảo đảm quy trình cốt lõi công bằng và khả thi.",
          en: "Rather than trying to cover everything, it is better to first ensure the core process is fair and feasible.",
          zh: "与其追求面面俱到，倒不如先确保核心流程公平可行。",
        },
        highlightSpan: [0, 2],
      },
    ],
    commonMistakes: [
      {
        wrong: "与其早点出发，不如在路上堵车。",
        right: "与其在路上堵车，不如早点出发。",
        why: {
          vi: "Phương án bị bỏ (tắc đường) phải đặt sau 与其; phương án chọn (đi sớm) đặt sau 不如.",
          en: "Place the rejected option (getting stuck in traffic) after 与其 and the preferred option after 不如.",
          zh: "被舍弃的“堵车”应放“与其”后，推荐的“早点出发”放“不如”后。",
        },
      },
    ],
    microDrills: [
      {
        id: "zh-hsk6-yqbr-d1",
        kind: "reflex_choice",
        prompt: {
          vi: "Chọn vế liên kết chuẩn với 与其:",
          en: "Pick the correlative partner for 与其:",
          zh: "选择与“与其”搭配的关联词：",
        },
        stem: "与其被动等待消息，___ 主动发邮件确认。",
        options: ["不如", "也不", "还是"],
        answer: "不如",
        rationale: {
          vi: "Cặp so sánh lựa chọn chuẩn: 与其…不如….",
          en: "Standard preference pair: 与其…不如….",
          zh: "固定选择搭配“与其……不如……”。",
        },
      },
      {
        id: "zh-hsk6-yqbr-d2",
        kind: "cloze",
        prompt: {
          vi: "Điền liên từ mở đầu vế bị loại bỏ (与其):",
          en: "Fill in the opener for the rejected option:",
          zh: "填入引出舍弃选项的连词：",
        },
        stem: "___ 花钱买新设备，不如先把旧仪器维护好。",
        answer: "与其",
        rationale: {
          vi: "Vế sau có 不如 -> vế đầu điền 与其.",
          en: "不如 in the second clause pairs with 与其.",
          zh: "后句有“不如”，前句填“与其”。",
        },
      },
      {
        id: "zh-hsk6-yqbr-d3",
        kind: "spot_error",
        prompt: {
          vi: "Sửa câu ghép nhầm 也不 thay vì 不如 với 与其:",
          en: "Fix the mismatched correlative after 与其:",
          zh: "改正“与其”后误用“也不”的错误：",
        },
        stem: "与其临时修改，也不提前定好标准。",
        answer: "与其临时修改，不如提前定好标准。",
        rationale: {
          vi: "与其 phải đi với 不如 (hoặc 倒不如), không đi với 也不.",
          en: "Replace 也不 with 不如 to match 与其.",
          zh: "将“也不”改为“不如”。",
        },
      },
    ],
  },
  {
    id: "zh-hsk6-jishi-ye",
    version: 1,
    language: "zh",
    level: "HSK6",
    lessonIds: ["zh-6-07", "zh-6-13"],
    pattern: "即使…也… (hypothetical concession 'even if')",
    formula: "即使 / 哪怕 + Hypothetical Condition，(S) + 也 + Unchanged Outcome",
    explanation: {
      vi: "即使…也… diễn tả sự nhượng bộ GIẢ ĐỊNH ('cho dù có... thì cũng...'), nhấn mạnh kết quả vế sau không thay đổi ngay cả khi tình huống giả thiết xấu nhất xảy ra. Khác với 虽然…但是… (nói về sự thật đã/đang diễn ra).",
      en: "即使…也… expresses a hypothetical concession ('even if... still...'), stressing that the main outcome remains unchanged even under an extreme imagined scenario. Unlike 虽然…但是…, the first clause is hypothetical rather than factual.",
      zh: "“即使……也……”表示假设性让步（哪怕出现某种极端假设，结果依然不变）；而“虽然……但是……”用于已经存在的客观事实。",
    },
    contrastiveNote: {
      vi: "Nhớ phân biệt: việc ĐÃ xảy ra -> 虽然…但是…; việc GIẢ SỬ xảy ra -> 即使…也…. Và 即使 chỉ phối với 也 (hoặc 仍然), không phối với 但是.",
      en: "Pair 即使 with 也 (never 但是), and use it for hypothetical rather than already-true facts.",
      zh: "“即使”表假设且搭配“也”，不与“但是”搭配。",
    },
    examples: [
      {
        target: "即使遇到例外情况，审批流程也不能省略复核步骤。",
        pinyin: "Jíshǐ yùdào lìwài qíngkuàng, shěnpī liúchéng yě bù néng shěnglüè fùhé bùzhòu.",
        gloss: {
          vi: "Cho dù gặp trường hợp ngoại lệ, quy trình phê duyệt cũng không thể bỏ qua bước rà soát lại.",
          en: "Even if an exception arises, the approval process cannot skip the review step.",
          zh: "即使遇到例外情况，审批流程也不能省略复核步骤。",
        },
        highlightSpan: [0, 2],
      },
      {
        target: "即使前提看起来合理，我们也要先核查事实。",
        pinyin: "Jíshǐ qiántí kànqǐlái hélǐ, wǒmen yě yào xiān héchá shìshí.",
        gloss: {
          vi: "Cho dù tiền đề nghe có vẻ hợp lý, chúng ta cũng phải kiểm chứng sự thật trước.",
          en: "Even if the premise sounds reasonable, we still need to verify the facts first.",
          zh: "即使前提看起来合理，我们也要先核查事实。",
        },
        highlightSpan: [0, 2],
      },
    ],
    commonMistakes: [
      {
        wrong: "即使明天下雪，但是我们照常出发。",
        right: "即使明天下雪，我们也照常出发。",
        why: {
          vi: "即使 phối với 也, không phối với 但是.",
          en: "即使 pairs with 也, not 但是.",
          zh: "“即使”必须搭配“也”，不能搭配“但是”。",
        },
      },
    ],
    microDrills: [
      {
        id: "zh-hsk6-js-d1",
        kind: "reflex_choice",
        prompt: {
          vi: "Chọn phó từ đi cùng 即使:",
          en: "Pick the adverb that pairs with 即使:",
          zh: "选择与“即使”搭配的副词：",
        },
        stem: "即使预算减少一半，核心功能 ___ 必须保留。",
        options: ["也", "就", "才"],
        answer: "也",
        rationale: {
          vi: "Cặp nhượng bộ giả định chuẩn: 即使…也….",
          en: "Standard hypothetical concession pair: 即使…也….",
          zh: "固定假设让步搭配“即使……也……”。",
        },
      },
      {
        id: "zh-hsk6-js-d2",
        kind: "cloze",
        prompt: {
          vi: "Điền liên từ nhượng bộ giả định (即使):",
          en: "Fill in the hypothetical concession opener:",
          zh: "填入表假设让步的连词：",
        },
        stem: "___ 只有百分之一的误差，我们也应该写进说明里。",
        answer: "即使",
        rationale: {
          vi: "Giả thiết 'cho dù chỉ có 1% sai số' đi cùng 也 -> 即使.",
          en: "Hypothetical 'even if only 1% error' pairs with 也 via 即使.",
          zh: "假设情境配“也”，填“即使”。",
        },
      },
      {
        id: "zh-hsk6-js-d3",
        kind: "spot_error",
        prompt: {
          vi: "Sửa lỗi phối 但是 với 即使:",
          en: "Fix the conjunction paired with 即使:",
          zh: "改正与“即使”误配的连词：",
        },
        stem: "即使路不好走，但是他坚持准时到场。",
        answer: "即使路不好走，他也坚持准时到场。",
        rationale: {
          vi: "Thay 但是 bằng 也 sau 即使.",
          en: "Replace 但是 with 也 to pair with 即使.",
          zh: "把“但是”改为“也”。",
        },
      },
    ],
  },
  {
    id: "zh-hsk6-wulun-buguan",
    version: 1,
    language: "zh",
    level: "HSK6",
    lessonIds: ["zh-6-04", "zh-6-16"],
    pattern: "无论 / 不管…都… (unconditional 'no matter')",
    formula: "无论 / 不管 + Wh-word / A 还是 B / 多(么) + Adj，S + 都 / 也 + Result",
    explanation: {
      vi: "无论 (trang trọng hơn) và 不管 (khẩu ngữ/trung tính) diễn tả điều kiện không giới hạn ('bất kể... đều...'). PHÍA SAU 无论/不管 PHẢI là cụm mở rộng nhiều khả năng (đại từ nghi vấn 谁/什么/怎么/多么, hoặc chọn lựa A 还是 B, hoặc chính phản V 不 V), KHÔNG đặt một mệnh đề khẳng định đơn lẻ.",
      en: "无论 (more formal) and 不管 (neutral/spoken) express unconditional results ('no matter... still...'). What follows MUST represent multiple possibilities (a question word 谁/什么/怎么/多么, A 还是 B, or V 不 V), never a single fixed fact.",
      zh: "“无论”（偏书面）和“不管”（偏口语）表示无条件让步。其后必须接表示任指或选择的成分（疑问代词、A 还是 B、正反形式或“多么 + 形容词”），绝不能接单一确定的陈述事实。",
    },
    contrastiveNote: {
      vi: "Lỗi kinh điển HSK 6: viết '无论天气很冷，他都去跑步' (sai vì '天气很冷' là một khả năng đơn lẻ); phải sửa thành '无论天气多冷，他都去跑步' hoặc dùng '即使天气很冷'.",
      en: "Do not put a single fixed fact like 天气很冷 after 无论; use 多冷 or 冷不冷 instead.",
      zh: "“无论”后不能接单一事实（如“天气很冷”），应改为“多冷”或“冷不冷”。",
    },
    examples: [
      {
        target: "无论版本如何更新，验收顺序都必须保持一致。",
        pinyin: "Wúlùn bǎnběn rúhé gēngxīn, yànshōu shùnxù dōu bìxū bǎochí yízhì.",
        gloss: {
          vi: "Bất kể phiên bản cập nhật thế nào, thứ tự nghiệm thu đều phải giữ nhất quán.",
          en: "No matter how the version is updated, the acceptance order must stay consistent.",
          zh: "无论版本如何更新，验收顺序都必须保持一致。",
        },
        highlightSpan: [0, 2],
      },
      {
        target: "不管是口头解释还是书面回复，都要明确责任边界。",
        pinyin: "Bùguǎn shì kǒutóu jiěshì háishì shūmiàn huífù, dōu yào míngquè zérèn biānjiè.",
        gloss: {
          vi: "Bất kể là giải thích miệng hay phản hồi bằng văn bản, đều phải nêu rõ ranh giới trách nhiệm.",
          en: "Whether it is an oral explanation or a written reply, responsibility boundaries must be explicit.",
          zh: "不管是口头解释还是书面回复，都要明确责任边界。",
        },
        highlightSpan: [0, 2],
      },
    ],
    commonMistakes: [
      {
        wrong: "不管今天下雨，比赛都继续举行。",
        right: "不管今天下不下雨，比赛都继续举行。",
        why: {
          vi: "Sau 不管 cần hai khả năng trở lên (下不下雨 hoặc 下雨还是晴天), không dùng một mệnh đề đơn lẻ 下雨.",
          en: "After 不管, present alternatives (下不下雨) rather than one fixed condition.",
          zh: "“不管”后必须表示多种可能（下不下雨），不能只说单一情况“下雨”。",
        },
      },
    ],
    microDrills: [
      {
        id: "zh-hsk6-wlbg-d1",
        kind: "reflex_choice",
        prompt: {
          vi: "Chọn cụm hợp lệ sau 无论 (có tính chọn lựa / mở rộng):",
          en: "Choose the valid phrase after 无论:",
          zh: "选择“无论”后合法的任指成分：",
        },
        stem: "无论 ___，我们都按同一套标准评审。",
        options: ["他是新手", "谁提交申请", "时间很短"],
        answer: "谁提交申请",
        rationale: {
          vi: "谁提交申请 chứa đại từ nghi vấn phiếm chỉ 谁, hợp lệ với 无论.",
          en: "谁提交申请 uses the question word 谁 to cover all possibilities.",
          zh: "“谁提交申请”含任指疑问词“谁”，符合“无论”的语法要求。",
        },
      },
      {
        id: "zh-hsk6-wlbg-d2",
        kind: "cloze",
        prompt: {
          vi: "Điền liên từ trang trọng cho 'bất kể... đều...' (无论):",
          en: "Fill in the formal unconditional opener:",
          zh: "填入偏书面的无条件连词：",
        },
        stem: "___ 规模大小，每份报告都需要注明数据来源。",
        answer: "无论",
        rationale: {
          vi: "规模大小 là cặp đối lập hai chiều -> 无论…都….",
          en: "Opposing pair 规模大小 fits 无论…都….",
          zh: "“规模大小”表任指两极，前填“无论”。",
        },
      },
      {
        id: "zh-hsk6-wlbg-d3",
        kind: "spot_error",
        prompt: {
          vi: "Sửa lỗi dùng 很 thay vì 多 sau 无论:",
          en: "Fix the single-fact error after 无论:",
          zh: "改正“无论”后误用“很”的错误：",
        },
        stem: "无论任务很复杂，团队都能按期交付。",
        answer: "无论任务多复杂，团队都能按期交付。",
        rationale: {
          vi: "Thay 很 bằng 多 (hoặc 多么) để tạo nghĩa bất kể mức độ nào.",
          en: "Replace 很 with 多 so 无论 covers any degree of complexity.",
          zh: "将“很”改为“多”，构成“无论……多……都……”。",
        },
      },
    ],
  },
  {
    id: "zh-hsk6-zhisuoyi-shiyinwei",
    version: 1,
    language: "zh",
    level: "HSK6",
    lessonIds: ["zh-6-01", "zh-6-12"],
    pattern: "之所以…是因为… (effect-first causal analysis)",
    formula: "S + 之所以 + Result/Phenomenon，是因为 / 是由于 + Deep Cause",
    explanation: {
      vi: "之所以…是因为… là cấu trúc nhân quả đảo ngược rất chuẩn mực trong văn nghị luận HSK 6: nêu KẾT QUẢ trước (sau 之所以), rồi giải mã NGUYÊN NHÂN sâu xa ở vế sau (sau 是因为 hoặc 是由于). Dùng để phân tích số liệu, nghiên cứu và lập luận khách quan.",
      en: "之所以…是因为… is a formal effect-first causal structure common in HSK 6 analysis: state the observed result first (after 之所以), then explain the underlying cause (after 是因为 or 是由于).",
      zh: "“之所以……是因为……”是倒果为因的书面因果句式，常用于 HSK6 议论与分析文体：前句“之所以”引出已知结果或现象，后句“是因为/是由于”深入解释根本原因。",
    },
    contrastiveNote: {
      vi: "Lưu ý chủ ngữ đứng TRƯỚC 之所以 ('分数之所以提高，是因为...'), và KHÔNG lặp thêm 所以 ở vế sau.",
      en: "Put the subject before 之所以 and never add 所以 in the second clause.",
      zh: "主语放“之所以”之前，且后句已用“是因为”，切勿再加“所以”。",
    },
    examples: [
      {
        target: "平均分之所以上升，是因为样本筛选标准发生了变化。",
        pinyin: "Píngjūnfēn zhīsuǒyǐ shàngshēng, shì yīnwèi yàngběn shāixuǎn biāozhǔn fāshēng le biànhuà.",
        gloss: {
          vi: "Điểm trung bình tăng lên là bởi vì tiêu chí lọc mẫu đã thay đổi.",
          en: "The reason the average score rose is that the sample selection criteria changed.",
          zh: "平均分之所以上升，是因为样本筛选标准发生了变化。",
        },
        highlightSpan: [3, 6],
      },
      {
        target: "两项研究之所以结论不同，是由于测量周期不一致。",
        pinyin: "Liǎng xiàng yánjiū zhīsuǒyǐ jiélùn bùtóng, shì yóuyú cèliáng zhōuqī bùyízhì.",
        gloss: {
          vi: "Hai nghiên cứu có kết luận khác nhau là do chu kỳ đo đạc không đồng nhất.",
          en: "The two studies reached different conclusions because their measurement periods differed.",
          zh: "两项研究之所以结论不同，是由于测量周期不一致。",
        },
        highlightSpan: [4, 7],
      },
    ],
    commonMistakes: [
      {
        wrong: "之所以他迟到了，是因为路上堵车。",
        right: "他之所以迟到了，是因为路上堵车。",
        why: {
          vi: "Chủ ngữ 他 nên đặt trước 之所以 để câu chuẩn mực và tự nhiên trong văn viết HSK 6.",
          en: "Place the subject 他 before 之所以 in standard formal syntax.",
          zh: "主语“他”应放在“之所以”前面。",
        },
      },
    ],
    microDrills: [
      {
        id: "zh-hsk6-zsy-d1",
        kind: "reflex_choice",
        prompt: {
          vi: "Chọn vế giải thích nguyên nhân khớp với 之所以:",
          en: "Pick the cause clause opener that matches 之所以:",
          zh: "选择与“之所以”搭配引出原因的词语：",
        },
        stem: "这项政策之所以有效，___ 执行细则十分透明。",
        options: ["是因为", "所以", "结果"],
        answer: "是因为",
        rationale: {
          vi: "Cặp nhân quả nêu kết quả trước: 之所以…是因为….",
          en: "Effect-first causal pair: 之所以…是因为….",
          zh: "固定倒果为因搭配“之所以……是因为……”。",
        },
      },
      {
        id: "zh-hsk6-zsy-d2",
        kind: "cloze",
        prompt: {
          vi: "Điền cụm nối nêu kết quả trước (之所以):",
          en: "Fill in the effect-first marker before 是因为:",
          zh: "填入“是因为”前引出结果的关联词：",
        },
        stem: "项目 ___ 延期，是因为关键配件供应不足。",
        answer: "之所以",
        rationale: {
          vi: "Đứng giữa chủ ngữ 项目 và kết quả 延期 -> 之所以.",
          en: "Between subject 项目 and result 延期, use 之所以.",
          zh: "主语和结果之间用“之所以”与后文“是因为”呼应。",
        },
      },
      {
        id: "zh-hsk6-zsy-d3",
        kind: "spot_error",
        prompt: {
          vi: "Sửa lỗi đảo ngược nhân-quả trong câu 之所以…是因为…:",
          en: "Fix the swapped cause/effect order:",
          zh: "改正“之所以……是因为……”中因果倒置的错误：",
        },
        stem: "计划之所以被推迟，所以经费还没到位。",
        answer: "计划之所以被推迟，是因为经费还没到位。",
        rationale: {
          vi: "Vế hai nêu nguyên nhân nên thay 所以 bằng 是因为.",
          en: "Replace 所以 with 是因为 to introduce the cause.",
          zh: "后句解释原因，应将“所以”改为“是因为”。",
        },
      },
    ],
  },
  {
    id: "zh-hsk6-fei-buke-ningke",
    version: 1,
    language: "zh",
    level: "HSK6",
    lessonIds: ["zh-6-09", "zh-6-17"],
    pattern: "非…不可 / 宁可…也不… (firm resolve & principled choice)",
    formula: "S + 非 + V/Action + 不可 (must/insist) | S + 宁可 + Unpleasant A，也不 + Unacceptable B",
    explanation: {
      vi: "Hai cấu trúc nhấn mạnh ý chí kiên quyết ở HSK 6: 非…不可 dùng phủ định kép ('nhất định phải... không thể không...'); 宁可 A，也不 B chấp nhận chịu thiệt A chứ quyết không làm điều B trái nguyên tắc ('thà... chứ quyết không...').",
      en: "Two high-resolve HSK 6 patterns: 非…不可 uses double negation to express absolute necessity or determination ('must / insist on'); 宁可 A，也不 B accepts hardship A rather than compromising on B ('would rather A than B').",
      zh: "HSK6 表达坚定意志的两组句式：“非……不可”用双重否定表示“必须、一定要”；“宁可 A，也不 B”表示权衡后情愿承受 A 的代价，也绝不接受 B。",
    },
    contrastiveNote: {
      vi: "Phân biệt 宁可…也不… (cả hai vế đều có cái giá phải trả, chọn chịu thiệt để giữ nguyên tắc) với 与其…不如… (so sánh khách quan chọn phương án tốt hơn).",
      en: "Unlike 与其…不如… (objective preference), 宁可…也不… signals a principled willingness to endure a downside.",
      zh: "“宁可……也不……”强调坚持原则、甘愿吃亏，语气比“与其……不如……”更坚决。",
    },
    examples: [
      {
        target: "要得出可信结论，非核对原始证据不可。",
        pinyin: "Yào déchū kěxìn jiélùn, fēi héduì yuánshǐ zhèngjù bùkě.",
        gloss: {
          vi: "Muốn rút ra kết luận đáng tin cậy thì nhất định phải đối chiếu chứng cứ gốc.",
          en: "To draw a credible conclusion, we absolutely must check the primary evidence.",
          zh: "要得出可信结论，非核对原始证据不可。",
        },
        highlightSpan: [8, 17],
      },
      {
        target: "他宁可多花两天重新核验，也不愿发布未经证实的数据。",
        pinyin: "Tā nìngkě duō huā liǎng tiān chóngxīn héyàn, yě búyuàn fābù wèijīng zhèngshí de shùjù.",
        gloss: {
          vi: "Anh ấy thà bỏ thêm hai ngày kiểm chứng lại chứ quyết không công bố số liệu chưa xác thực.",
          en: "He would rather spend two extra days re-verifying than publish unverified data.",
          zh: "他宁可多花两天重新核验，也不愿发布未经证实的数据。",
        },
        highlightSpan: [1, 3],
      },
    ],
    commonMistakes: [
      {
        wrong: "她宁可加班完成，不如草率交稿。",
        right: "她宁可加班完成，也不草率交稿。",
        why: {
          vi: "宁可 phối với 也不 (hoặc 也不愿), không phối với 不如 (đi với 与其).",
          en: "Pair 宁可 with 也不, not 不如 (which belongs with 与其).",
          zh: "“宁可”必须搭配“也不”，不能与“不如”混用。",
        },
      },
    ],
    microDrills: [
      {
        id: "zh-hsk6-fbnk-d1",
        kind: "reflex_choice",
        prompt: {
          vi: "Chọn vế kết thúc cho cấu trúc phủ định kép 非…不可:",
          en: "Choose the closing piece of the double-negative pattern 非…不可:",
          zh: "选择双重否定句式“非……不可”的后半部分：",
        },
        stem: "这个核心漏洞非尽快修复 ___。",
        options: ["不可", "不如", "也不"],
        answer: "不可",
        rationale: {
          vi: "Cấu trúc cố định 非 + V + 不可 mang nghĩa nhất định phải làm.",
          en: "Fixed double negation 非 + V + 不可 means 'must'.",
          zh: "固定句式“非……不可”表示必须、一定要。",
        },
      },
      {
        id: "zh-hsk6-fbnk-d2",
        kind: "cloze",
        prompt: {
          vi: "Điền liên từ 'thà... chứ quyết không...' (宁可):",
          en: "Fill in 'would rather' to pair with 也不:",
          zh: "填入与“也不”搭配的取舍连词：",
        },
        stem: "我们 ___ 推迟上线，也不降低测试标准。",
        answer: "宁可",
        rationale: {
          vi: "Chấp nhận lùi lịch chứ không hạ chuẩn -> 宁可…也不….",
          en: "Accepting delay rather than lowering standards uses 宁可…也不….",
          zh: "情愿推迟也绝不降标，用“宁可……也不……”。",
        },
      },
      {
        id: "zh-hsk6-fbnk-d3",
        kind: "spot_error",
        prompt: {
          vi: "Sửa lỗi ghép 宁可 với 不如:",
          en: "Fix the mismatched correlative after 宁可:",
          zh: "改正“宁可”后误用“不如”的错误：",
        },
        stem: "我宁可自己承担费用，不如违背承诺。",
        answer: "我宁可自己承担费用，也不违背承诺。",
        rationale: {
          vi: "Thay 不如 bằng 也不 để khớp cặp 宁可…也不….",
          en: "Replace 不如 with 也不 to pair with 宁可.",
          zh: "将“不如”改为“也不”。",
        },
      },
    ],
  },
];
