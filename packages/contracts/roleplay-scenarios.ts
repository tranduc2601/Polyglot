import type { Locale } from "./index.js";

export interface RoleplayObjective {
  id: string;
  label: Record<Locale, string>;
  keywords: readonly string[];
  followUpPrompt: Record<Locale, string>;
}

export interface RoleplayRescueChip {
  level: "starter" | "fluent";
  text: string;
  hint: Record<Locale, string>;
}

export interface NaturalnessUpgrade {
  patternSource: string; // serialized regex source (case-insensitive)
  learnerExample: string;
  nativeAlternative: string;
  explanation: Record<Locale, string>;
}

export interface RoleplayScenario {
  id: string;
  language: "en" | "zh" | "vi";
  level: string;
  title: Record<Locale, string>;
  partnerRole: Record<Locale, string>;
  openingLine: string;
  objectives: readonly [RoleplayObjective, RoleplayObjective, RoleplayObjective];
  rescueChips: readonly RoleplayRescueChip[];
  naturalnessUpgrades: readonly NaturalnessUpgrade[];
}

export interface RoleplayTurnEvaluation {
  mode: "guided-local";
  completedObjectiveIds: string[];
  newlyCompletedObjectiveIds: string[];
  allCompleted: boolean;
  naturalnessSuggestions: {
    learnerExample: string;
    nativeAlternative: string;
    explanation: Record<Locale, string>;
  }[];
  suggestedChips: readonly RoleplayRescueChip[];
  partnerReply: Record<Locale, string>;
}

export const ROLEPLAY_SCENARIOS: readonly RoleplayScenario[] = [
  {
    id: "en-airport-customs",
    language: "en",
    level: "B1",
    title: {
      vi: "Nhập cảnh & Hải quan Sân bay",
      en: "Airport Immigration & Customs",
      zh: "机场入境与海关问询",
    },
    partnerRole: {
      vi: "Cán bộ hải quan sân bay",
      en: "Immigration Officer",
      zh: "入境检查官",
    },
    openingLine: "Good evening. May I see your passport and boarding pass? What is the purpose of your visit?",
    objectives: [
      {
        id: "state-purpose",
        label: { vi: "Nêu rõ mục đích chuyến đi", en: "State visit purpose", zh: "说明来访目的" },
        keywords: ["business", "conference", "work", "holiday", "tourism", "study", "visit"],
        followUpPrompt: {
          vi: "Rất tốt. Tiếp theo hãy báo số ngày bạn dự kiến lưu trú.",
          en: "Got it. Next, let the officer know how long you plan to stay.",
          zh: "很好，请继续说明您计划停留的天数。",
        },
      },
      {
        id: "state-duration",
        label: { vi: "Nêu thời gian lưu trú", en: "Mention length of stay", zh: "说明停留时间" },
        keywords: ["day", "days", "week", "weeks", "month", "until", "five", "seven"],
        followUpPrompt: {
          vi: "Hãy cung cấp địa chỉ khách sạn hoặc nơi ở của bạn.",
          en: "Please share where you will be staying during your trip.",
          zh: "请告知您的住宿酒店或地址。",
        },
      },
      {
        id: "state-lodging",
        label: { vi: "Khai báo nơi lưu trú", en: "Confirm accommodation", zh: "确认住宿地点" },
        keywords: ["hotel", "stay", "staying", "address", "hostel", "campus", "apartment"],
        followUpPrompt: {
          vi: "Bạn đã hoàn thành toàn bộ thông tin nhập cảnh!",
          en: "All required arrival details confirmed!",
          zh: "全部入境信息已确认完成！",
        },
      },
    ],
    rescueChips: [
      {
        level: "starter",
        text: "I'm here for a five-day business conference.",
        hint: { vi: "Nêu mục đích + số ngày ngắn gọn", en: "State purpose & duration", zh: "简洁说明商务行程" },
      },
      {
        level: "fluent",
        text: "I'm attending an industry summit for five days and staying at Horizon Hotel.",
        hint: { vi: "Câu ghép tự nhiên, đủ cả 3 ý", en: "Natural combined response", zh: "自然表达三项核心信息" },
      },
      {
        level: "starter",
        text: "Nothing to declare — I have my return ticket ready.",
        hint: { vi: "Xác nhận hải quan & vé khứ hồi", en: "Customs declaration", zh: "声明无申报物品" },
      },
    ],
    naturalnessUpgrades: [
      {
        patternSource: "\\bwork conference\\b|\\bcome here for\\b",
        learnerExample: "I come here for work conference",
        nativeAlternative: "I'm visiting for a business conference",
        explanation: {
          vi: "Dùng thì hiện tại tiếp diễn 'I'm visiting for...' và cụm 'business conference' nghe tự nhiên hơn.",
          en: "Use 'I'm visiting for a business conference' instead of literal 'come here for work conference'.",
          zh: "用 'I'm visiting for a business conference' 比直译 'come here for work conference' 更地道。",
        },
      },
      {
        patternSource: "\\bi stay at\\b",
        learnerExample: "I stay at Horizon Hotel",
        nativeAlternative: "I'll be staying at Horizon Hotel",
        explanation: {
          vi: "'I'll be staying at...' diễn tả kế hoạch lưu trú tạm thời trong suốt chuyến đi.",
          en: "'I'll be staying at...' sounds natural for temporary travel accommodation.",
          zh: "'I'll be staying at...' 更符合临时住宿计划的表达习惯。",
        },
      },
    ],
  },
  {
    id: "zh-airport-customs",
    language: "zh",
    level: "HSK 3",
    title: {
      vi: "Nhập cảnh Sân bay bằng Tiếng Trung",
      en: "Chinese Airport Arrival & Customs",
      zh: "中国机场边检与申报对话",
    },
    partnerRole: {
      vi: "Nhân viên biên phòng",
      en: "Border Officer",
      zh: "边检工作人员",
    },
    openingLine: "您好，请出示您的护照和登机牌。请问您这次来中国的目的是什么？",
    objectives: [
      {
        id: "zh-purpose",
        label: { vi: "Nói rõ mục đích nhập cảnh", en: "State travel purpose", zh: "说明入境目的" },
        keywords: ["出差", "旅游", "学习", "开会", "商务", "参观"],
        followUpPrompt: {
          vi: "Hãy nói bạn sẽ ở lại bao lâu.",
          en: "Please mention how many days you plan to stay.",
          zh: "请说明您打算停留多久。",
        },
      },
      {
        id: "zh-days",
        label: { vi: "Nêu số ngày/tuần lưu trú", en: "State stay duration", zh: "说明停留天数" },
        keywords: ["天", "周", "星期", "个月", "号"],
        followUpPrompt: {
          vi: "Hãy cho biết tên khách sạn hoặc địa chỉ.",
          en: "Share your hotel or local address.",
          zh: "请提供您在本地的住宿地址或酒店。",
        },
      },
      {
        id: "zh-hotel",
        label: { vi: "Cung cấp nơi ở tại chỗ", en: "State accommodation", zh: "说明住宿酒店" },
        keywords: ["酒店", "宾馆", "住在", "公寓", "学校", "宿舍"],
        followUpPrompt: {
          vi: "Thủ tục hoàn tất, chúc bạn chuyến đi thuận lợi!",
          en: "Cleared — have a pleasant stay!",
          zh: "信息核对完毕，祝您旅途愉快！",
        },
      },
    ],
    rescueChips: [
      {
        level: "starter",
        text: "我这次来出差，大概停留五天。",
        hint: { vi: "Công tác 5 ngày", en: "Business trip for ~5 days", zh: "商务出差五天" },
      },
      {
        level: "fluent",
        text: "我是来参加技术交流会的，行程一共一周，住在和平酒店。",
        hint: { vi: "Đủ hội nghị + 1 tuần + tên khách sạn", en: "Conference + 1 week + hotel", zh: "完整说明行程与酒店" },
      },
      {
        level: "starter",
        text: "我没有需要申报的物品。",
        hint: { vi: "Không có hàng hóa khai báo", en: "Nothing to declare", zh: "无申报物品" },
      },
    ],
    naturalnessUpgrades: [
      {
        patternSource: "我住酒店|我去工作",
        learnerExample: "我去工作五天",
        nativeAlternative: "我来出差五天，住在……酒店",
        explanation: {
          vi: "Nên dùng 出差 (chūchāi - đi công tác) thay cho 去工作 khi qua hải quan.",
          en: "Use 出差 (business trip) rather than literal 去工作 at border control.",
          zh: "入境说明商务行程时用“出差”比“工作”更自然专业。",
        },
      },
      {
        patternSource: "没有东西",
        learnerExample: "我没有东西",
        nativeAlternative: "我没有需要申报的物品",
        explanation: {
          vi: "Câu chuẩn mực ở hải quan dùng '需要申报的物品' (vật phẩm cần khai báo).",
          en: "Standard customs phrasing specifies 'items to declare' (需要申报的物品).",
          zh: "过海关时使用“需要申报的物品”更为规范得体。",
        },
      },
    ],
  },
  {
    id: "en-medical-clinic",
    language: "en",
    level: "B1",
    title: {
      vi: "Khám Bệnh & Mô Tả Triệu Chứng",
      en: "Medical Clinic & Symptom Triage",
      zh: "门诊就医与症状描述",
    },
    partnerRole: {
      vi: "Bác sĩ đa khoa",
      en: "Attending Physician",
      zh: "接诊医生",
    },
    openingLine: "Hello, come on in. What brings you to the clinic today, and when did your symptoms start?",
    objectives: [
      {
        id: "describe-symptom",
        label: { vi: "Mô tả triệu chứng chính", en: "Describe primary symptom", zh: "描述主要症状" },
        keywords: ["fever", "cough", "headache", "pain", "sore", "dizzy", "allergy", "ache"],
        followUpPrompt: {
          vi: "Hãy nói rõ triệu chứng xuất hiện từ bao giờ.",
          en: "How many days have you been experiencing this?",
          zh: "请补充说明症状持续了几天。",
        },
      },
      {
        id: "symptom-onset",
        label: { vi: "Nêu thời gian khởi phát", en: "Give symptom onset", zh: "说明发病时间" },
        keywords: ["since", "yesterday", "days", "morning", "night", "ago", "started"],
        followUpPrompt: {
          vi: "Bạn có dị ứng thuốc hay tiền sử bệnh nền nào không?",
          en: "Do you have any drug allergies or current medications?",
          zh: "您对药物有过敏史或正在服用什么药吗？",
        },
      },
      {
        id: "allergy-check",
        label: { vi: "Xác nhận dị ứng / thuốc đang dùng", en: "Confirm allergies / meds", zh: "确认过敏史" },
        keywords: ["allergic", "allergy", "penicillin", "no", "none", "medication", "taking"],
        followUpPrompt: {
          vi: "Bác sĩ đã ghi nhận đủ hồ sơ khám!",
          en: "Assessment intake complete!",
          zh: "问诊信息已记录完整！",
        },
      },
    ],
    rescueChips: [
      {
        level: "starter",
        text: "I've had a sore throat and mild fever since yesterday morning.",
        hint: { vi: "Dùng Present Perfect cho triệu chứng kéo dài", en: "Present perfect for ongoing symptom", zh: "用现在完成时表达持续症状" },
      },
      {
        level: "fluent",
        text: "I'm not taking any regular medication, though I am allergic to penicillin.",
        hint: { vi: "Báo tiền sử dị ứng rõ ràng", en: "Clear allergy disclosure", zh: "清晰告知青霉素过敏" },
      },
      {
        level: "starter",
        text: "Could you explain how often I should take this prescription?",
        hint: { vi: "Hỏi liều dùng thuốc", en: "Ask dosage schedule", zh: "询问服药频次" },
      },
    ],
    naturalnessUpgrades: [
      {
        patternSource: "\\bi have fever from yesterday\\b|\\bsick since yesterday\\b",
        learnerExample: "I have fever from yesterday",
        nativeAlternative: "I've had a fever since yesterday",
        explanation: {
          vi: "Dùng 'I've had a fever since...' (mạo từ 'a' + Present Perfect + since).",
          en: "Pair indefinite article 'a fever' with present perfect 'I've had ... since'.",
          zh: "持续症状应使用 'I've had a fever since...'，不要漏掉冠词 a。",
        },
      },
      {
        patternSource: "\\bmy head very hurt\\b|\\bhead pain\\b",
        learnerExample: "My head is very pain",
        nativeAlternative: "I have a persistent headache",
        explanation: {
          vi: "'have a headache' / 'persistent headache' là cụm y khoa tự nhiên.",
          en: "Use 'have a persistent headache' rather than 'head is pain'.",
          zh: "用 'I have a persistent headache' 替代直译 'head pain'。",
        },
      },
    ],
  },
  {
    id: "en-system-design",
    language: "en",
    level: "B2",
    title: {
      vi: "Phỏng Vấn System Design (B2-C1)",
      en: "System Design Technical Interview",
      zh: "系统架构技术面试模拟",
    },
    partnerRole: {
      vi: "Trưởng nhóm Kiến trúc (Staff Engineer)",
      en: "Staff Systems Engineer",
      zh: "资深架构面试官",
    },
    openingLine: "Let's design a low-latency SRS review API handling 10,000 requests per second. Where do you start?",
    objectives: [
      {
        id: "clarify-scale",
        label: { vi: "Làm rõ lưu lượng / ràng buộc SLA", en: "Clarify traffic & SLA", zh: "明确吞吐与延迟指标" },
        keywords: ["latency", "throughput", "read", "write", "qps", "rps", "availability"],
        followUpPrompt: {
          vi: "Tốt. Bạn sẽ xử lý bộ nhớ đệm và cơ sở dữ liệu thế nào để tránh quá tải?",
          en: "Good framing. How would you handle caching and database contention?",
          zh: "很好的起点，接下来您如何设计缓存与数据库防雪崩机制？",
        },
      },
      {
        id: "cache-db",
        label: { vi: "Đề xuất Cache & Partition/Index DB", en: "Propose cache & DB strategy", zh: "提出缓存与索引方案" },
        keywords: ["redis", "cache", "index", "shard", "partition", "replica", "postgres", "lock"],
        followUpPrompt: {
          vi: "Hãy nêu điểm đánh đổi (trade-off) hoặc cách chống trùng lặp request.",
          en: "What failure mode or idempotency trade-off should we address?",
          zh: "请补充说明幂等性设计或容错权衡（trade-off）。",
        },
      },
      {
        id: "tradeoff-idempotency",
        label: { vi: "Phân tích Trade-off & Idempotency", en: "Discuss trade-offs / idempotency", zh: "阐述权衡与幂等保障" },
        keywords: ["idempotency", "idempotent", "tradeoff", "trade-off", "outbox", "fallback", "stale"],
        followUpPrompt: {
          vi: "Xuất sắc — bạn đã bao phủ đủ 3 trụ cột kiến trúc!",
          en: "Solid architecture walkthrough — all three design checkpoints covered!",
          zh: "架构思路非常扎实，三项考察点全部通过！",
        },
      },
    ],
    rescueChips: [
      {
        level: "starter",
        text: "First, let's clarify read/write ratio and our p95 latency target.",
        hint: { vi: "Hỏi làm rõ yêu cầu trước khi vẽ", en: "Clarify constraints first", zh: "先澄清读写比和延迟目标" },
      },
      {
        level: "fluent",
        text: "We can place Redis in front of indexed PostgreSQL shards and enforce an idempotency key per review write.",
        hint: { vi: "Kết hợp Redis + PG index + idempotency", en: "Redis + PG + idempotency", zh: "结合缓存、索引和幂等键" },
      },
      {
        level: "starter",
        text: "The main trade-off is eventual consistency versus write amplification.",
        hint: { vi: "Nêu thẳng trade-off kỹ thuật", en: "State explicit trade-off", zh: "点明技术取舍" },
      },
    ],
    naturalnessUpgrades: [
      {
        patternSource: "\\bwe use redis to make fast\\b|\\bmake database faster\\b",
        learnerExample: "We use Redis to make database faster",
        nativeAlternative: "We introduce a Redis read-through cache to absorb hot-key spikes and cut DB read latency",
        explanation: {
          vi: "Dùng thuật ngữ chuẩn: 'read-through cache', 'hot-key spikes', 'cut DB read latency'.",
          en: "Use precise engineering phrasing: 'read-through cache' and 'cut DB read latency'.",
          zh: "面试中用 'read-through cache' 和 'cut DB read latency' 比 'make faster' 更专业。",
        },
      },
      {
        patternSource: "\\bcheck no duplicate\\b",
        learnerExample: "Check no duplicate request",
        nativeAlternative: "Enforce idempotency via a composite (user_id, request_id) unique constraint",
        explanation: {
          vi: "Nêu rõ cơ chế kỹ thuật ('idempotency', 'unique constraint') tạo độ tin cậy cao.",
          en: "Specify the mechanism ('idempotency' + 'unique constraint').",
          zh: "直接说出“幂等性（idempotency）”与唯一约束更具说服力。",
        },
      },
    ],
  },
  {
    id: "zh-b2b-negotiation",
    language: "zh",
    level: "HSK 4",
    title: {
      vi: "Đàm Phán Giá & Lịch Giao Hàng B2B",
      en: "B2B Pricing & Delivery Negotiation",
      zh: "商务B2B报价与交期谈判",
    },
    partnerRole: {
      vi: "Giám đốc Thu mua đối tác",
      en: "Procurement Director",
      zh: "采购总监",
    },
    openingLine: "感谢贵公司的报价单。不过如果首批订购五千套，单价和交货周期还能再优化吗？",
    objectives: [
      {
        id: "zh-discount",
        label: { vi: "Đề xuất bậc chiết khấu theo sản lượng", en: "Offer volume tier pricing", zh: "提出阶梯折扣方案" },
        keywords: ["折扣", "单价", "优惠", "批量", "百分之", "阶梯"],
        followUpPrompt: {
          vi: "Mức chiết khấu ổn rồi, hãy thương lượng điều kiện giao hàng hoặc cọc.",
          en: "Pricing sounds reasonable; propose delivery schedule or deposit terms.",
          zh: "价格有诚意，请继续确认交货周期或付款方式。",
        },
      },
      {
        id: "zh-delivery",
        label: { vi: "Chốt tiến độ giao hàng / từng đợt", en: "Confirm delivery schedule", zh: "明确分批交货周期" },
        keywords: ["分批", "周", "天内", "交货", "物流", "发货"],
        followUpPrompt: {
          vi: "Cuối cùng hãy chốt ký hợp đồng hoặc gửi báo giá cập nhật.",
          en: "Confirm next steps to finalize the contract or revised quote.",
          zh: "最后请确认合同签署或更新报价单的步骤。",
        },
      },
      {
        id: "zh-close",
        label: { vi: "Chốt bước ký kết hợp đồng", en: "Close with next action", zh: "达成下一步签署共识" },
        keywords: ["合同", "签约", "报价单", "确认", "定金", "协议"],
        followUpPrompt: {
          vi: "Hai bên đã đạt thỏa thuận B2B đôi bên cùng có lợi!",
          en: "Win-win B2B terms aligned!",
          zh: "双方已达成双赢商务共识！",
        },
      },
    ],
    rescueChips: [
      {
        level: "starter",
        text: "如果订购五千套，我们可以提供百分之五的阶梯折扣。",
        hint: { vi: "Chiết khấu 5% cho lô 5,000", en: "5% volume discount", zh: "五千套给予阶梯折扣" },
      },
      {
        level: "fluent",
        text: "为了配合贵司的上线节奏，我们可以分批交货，首批两千套两周内发出。",
        hint: { vi: "Giao chia đợt để kịp tiến độ", en: "Staggered delivery offer", zh: "提出分批交付方案" },
      },
      {
        level: "starter",
        text: "确认无误后，我今天下午把正式合同和更新报价发给您。",
        hint: { vi: "Chốt gửi hợp đồng chiều nay", en: "Send formal contract today", zh: "确认发正式合同" },
      },
    ],
    naturalnessUpgrades: [
      {
        patternSource: "便宜一点|太贵了",
        learnerExample: "我们给你便宜一点",
        nativeAlternative: "我们可以给您提供阶梯优惠价格",
        explanation: {
          vi: "Trong B2B dùng '提供阶梯优惠价格' (chiết khấu theo bậc) lịch sự hơn '便宜一点'.",
          en: "In B2B deals, '阶梯优惠价格' (tiered discount) is far more professional than 'cheaper'.",
          zh: "B2B商务谈判中使用“阶梯优惠”比口语“便宜一点”更显专业。",
        },
      },
      {
        patternSource: "尽快发",
        learnerExample: "我们尽快发",
        nativeAlternative: "首批货品将在两周内安排发出，其余分批交付",
        explanation: {
          vi: "Thay lời hứa chung chung '尽快' bằng mốc ngày cụ thể và lịch chia đợt.",
          en: "Replace vague 'ASAP' with a concrete two-week first-batch schedule.",
          zh: "用明确的时间节点和分批方案代替模糊的“尽快”。",
        },
      },
    ],
  },
  {
    id: "en-star-interview",
    language: "en",
    level: "B2",
    title: {
      vi: "Phỏng Vấn Hành Vi (STAR Method)",
      en: "Behavioral Interview (STAR Method)",
      zh: "行为面试 STAR 实战演练",
    },
    partnerRole: {
      vi: "Quản lý Tuyển dụng",
      en: "Hiring Manager",
      zh: "招聘主管",
    },
    openingLine: "Tell me about a time you faced a tight deadline conflict and how you resolved it.",
    objectives: [
      {
        id: "star-situation",
        label: { vi: "Bối cảnh & nhiệm vụ (S/T)", en: "Situation & Task (S/T)", zh: "背景与任务 (S/T)" },
        keywords: ["release", "deadline", "team", "project", "conflict", "disagreed", "before", "sprint"],
        followUpPrompt: {
          vi: "Bối cảnh rất rõ. Hành động cụ thể của cá nhân bạn (Action) là gì?",
          en: "Clear context. What specific action did you personally take?",
          zh: "背景很清晰，您个人采取了什么具体行动（Action）？",
        },
      },
      {
        id: "star-action",
        label: { vi: "Hành động chủ động (Action)", en: "Personal Action (A)", zh: "个人主动行动 (A)" },
        keywords: ["proposed", "organized", "standardized", "separated", "prioritized", "workshop", "aligned"],
        followUpPrompt: {
          vi: "Hãy chốt bằng kết quả định lượng cụ thể (Result).",
          en: "Wrap up with a measurable outcome (Result).",
          zh: "请补充可量化的项目结果（Result）。",
        },
      },
      {
        id: "star-result",
        label: { vi: "Kết quả đo lường được (Result)", en: "Measurable Result (R)", zh: "可量化成果 (R)" },
        keywords: ["zero", "percent", "%", "on schedule", "on time", "reduced", "cut", "improved"],
        followUpPrompt: {
          vi: "Câu trả lời STAR trọn vẹn và thuyết phục!",
          en: "Complete, metrics-backed STAR response!",
          zh: "完整的STAR高分回答！",
        },
      },
    ],
    rescueChips: [
      {
        level: "starter",
        text: "Two days before our Q3 release, our frontend and backend teams disagreed on schema scope.",
        hint: { vi: "Mở đầu Situation súc tích", en: "Concise Situation opener", zh: "简明交代冲突背景" },
      },
      {
        level: "fluent",
        text: "I proposed a 30-minute alignment workshop to split critical hotfixes from nice-to-have polish.",
        hint: { vi: "Nêu rõ hành động chủ động của 'I'", en: "Highlight 'I proposed...' action", zh: "突出个人主导行动" },
      },
      {
        level: "starter",
        text: "As a result, we shipped on schedule with zero production outages and cut bug triage by 35%.",
        hint: { vi: "Chốt bằng con số thực tế", en: "Close with concrete metrics", zh: "用具体指标收尾" },
      },
    ],
    naturalnessUpgrades: [
      {
        patternSource: "\\bwe talked and fixed\\b|\\bwe discussed\\b",
        learnerExample: "We discussed and fixed it",
        nativeAlternative: "I facilitated a focused alignment workshop to separate must-have scope",
        explanation: {
          vi: "Nhà tuyển dụng muốn nghe hành động riêng của bạn ('I facilitated...'), không chỉ 'We talked'.",
          en: "Replace passive 'we discussed' with active ownership ('I facilitated...').",
          zh: "行为面试中要用“I facilitated...”突出个人主导作用，避免笼统的“we discussed”。",
        },
      },
      {
        patternSource: "\\bvery good result\\b|\\bno problem\\b",
        learnerExample: "Finally it had very good result",
        nativeAlternative: "As a result, we shipped on schedule with zero production incidents",
        explanation: {
          vi: "Định lượng kết quả cụ thể ('zero incidents', 'on schedule') thay cho 'very good'.",
          en: "Quantify results ('zero incidents', 'on schedule') instead of generic 'good result'.",
          zh: "用具体成果（按时上线、零故障）替代泛泛的“结果很好”。",
        },
      },
    ],
  },
  {
    id: "en-coffee-order",
    language: "en",
    level: "A1",
    title: {
      vi: "Gọi đồ uống tại quán cà phê",
      en: "Ordering Coffee at a Cafe",
      zh: "在咖啡店点单",
    },
    partnerRole: {
      vi: "Nhân viên pha chế",
      en: "Friendly Barista",
      zh: "咖啡店店员",
    },
    openingLine: "Hi there! Welcome to Morning Roast. What can I get started for you today?",
    objectives: [
      {
        id: "choose-drink",
        label: { vi: "Chọn món uống và kích cỡ", en: "Pick drink and size", zh: "说出饮品和杯型" },
        keywords: ["coffee", "latte", "tea", "americano", "small", "medium", "large", "iced", "hot"],
        followUpPrompt: {
          vi: "Tuyệt. Hãy nói thêm bạn muốn uống tại quán hay mang đi.",
          en: "Great choice! Would you like that for here or to go?",
          zh: "好的！请问您需要堂食还是打包带走？",
        },
      },
      {
        id: "dine-option",
        label: { vi: "Nêu dùng tại chỗ hoặc mang đi", en: "Say for here or to go", zh: "说明堂食或外带" },
        keywords: ["here", "go", "takeaway", "take away", "dine", "stay"],
        followUpPrompt: {
          vi: "Rất rõ ràng. Bây giờ hãy hỏi giá hoặc thanh toán.",
          en: "Got it. Now ask for the total or say how you would like to pay.",
          zh: "明白。现在可以询问价格或选择付款方式。",
        },
      },
      {
        id: "ask-price-pay",
        label: { vi: "Hỏi giá và cách thanh toán", en: "Ask price and pay", zh: "询问总价并付款" },
        keywords: ["how much", "total", "pay", "card", "cash", "thank", "please"],
        followUpPrompt: {
          vi: "Xuất sắc! Ly cà phê của bạn sẽ xong ngay sau vài phút.",
          en: "That will be four fifty by card. Your drink will be ready at the pickup counter!",
          zh: "刷卡共 4.5 美元，您的饮品马上做好，请在取餐口领取！",
        },
      },
    ],
    rescueChips: [
      { level: "starter", text: "Can I get a medium iced latte, please?", hint: { vi: "Gọi món lịch sự", en: "Polite drink order", zh: "礼貌点单" } },
      { level: "starter", text: "To go, please.", hint: { vi: "Mang đi", en: "Takeaway option", zh: "打包外带" } },
      { level: "starter", text: "How much is the total? Can I pay by card?", hint: { vi: "Hỏi giá và trả thẻ", en: "Ask total & card payment", zh: "问价并用银行卡付款" } },
      { level: "fluent", text: "Could I have a medium iced latte with less ice, to go please?", hint: { vi: "Yêu cầu ít đá tự nhiên", en: "Natural custom order", zh: "地道定制要求" } },
    ],
    naturalnessUpgrades: [
      {
        patternSource: "\\bi want buy coffee\\b|\\bgive me coffee\\b",
        learnerExample: "Give me a coffee",
        nativeAlternative: "Could I get a medium iced coffee, please?",
        explanation: {
          vi: "Trong quán cà phê dùng 'Could I get...' hoặc 'I'd like...' sẽ tự nhiên và lịch sự hơn 'Give me'.",
          en: "'Could I get...' or 'I'd like...' sounds natural and polite at a counter instead of 'Give me'.",
          zh: "点单时用“Could I get...”比“Give me”更礼貌地道。",
        },
      },
      {
        patternSource: "\\bbring go\\b|\\btake out go\\b",
        learnerExample: "I want bring go",
        nativeAlternative: "To go, please.",
        explanation: {
          vi: "Dùng cụm ngắn 'For here' (tại quán) hoặc 'To go' (mang đi).",
          en: "Use the standard pair 'for here' or 'to go'.",
          zh: "标准表达为“for here”（堂食）或“to go”（带走）。",
        },
      },
    ],
  },
  {
    id: "en-first-meetup",
    language: "en",
    level: "A2",
    title: {
      vi: "Làm quen & Giới thiệu cuối tuần",
      en: "Friendly Meetup & Weekend Plans",
      zh: "初次见面与周末计划",
    },
    partnerRole: {
      vi: "Bạn học ngôn ngữ mới quen",
      en: "New Study Partner",
      zh: "新认识的语伴",
    },
    openingLine: "Hi! Nice to finally meet you in person. Have you lived in this city for long?",
    objectives: [
      {
        id: "share-background",
        label: { vi: "Giới thiệu quê quán hoặc công việc", en: "Share city stay or work", zh: "介绍近况或工作" },
        keywords: ["live", "year", "years", "month", "months", "work", "study", "student", "engineer", "city"],
        followUpPrompt: {
          vi: "Thú vị đấy! Còn sở thích hoặc hoạt động cuối tuần của bạn thì sao?",
          en: "Nice! What do you usually like doing on weekends?",
          zh: "真不错！你周末通常喜欢做什么？",
        },
      },
      {
        id: "share-hobby",
        label: { vi: "Nêu một sở thích cá nhân", en: "Mention a weekend hobby", zh: "分享周末兴趣" },
        keywords: ["like", "enjoy", "reading", "music", "cook", "cooking", "walk", "sport", "movie", "movies", "coffee"],
        followUpPrompt: {
          vi: "Tuyệt quá. Bạn hãy đề xuất một lịch hẹn luyện nói cùng nhau nhé.",
          en: "We share similar tastes! Want to pick a day to practice together again?",
          zh: "我们爱好挺像的！要不约个时间再一起练习？",
        },
      },
      {
        id: "suggest-plan",
        label: { vi: "Hẹn thời gian gặp lại", en: "Suggest a meetup time", zh: "约定下次见面时间" },
        keywords: ["saturday", "sunday", "weekend", "next week", "free", "afternoon", "morning", "meet", "see you"],
        followUpPrompt: {
          vi: "Chốt lịch nhé! Hẹn gặp lại bạn để luyện thêm tiếng Anh.",
          en: "Sounds like a plan! See you then and take care!",
          zh: "说定了！到时见，保重！",
        },
      },
    ],
    rescueChips: [
      { level: "starter", text: "I have lived here for two years and I study English after work.", hint: { vi: "Nói thời gian ở thành phố", en: "Share stay and goal", zh: "介绍居住时间与学习习惯" } },
      { level: "starter", text: "On weekends, I enjoy listening to music and reading.", hint: { vi: "Nêu sở thích", en: "Share hobbies", zh: "分享周末爱好" } },
      { level: "starter", text: "Are you free next Saturday morning to meet again?", hint: { vi: "Đề xuất hẹn gặp", en: "Suggest a time", zh: "邀约下周六上午" } },
      { level: "fluent", text: "I moved here about a year ago, and lately I love exploring quiet parks on Sundays.", hint: { vi: "Diễn đạt mượt mà A2", en: "Natural A2 flow", zh: "自然流利的表达" } },
    ],
    naturalnessUpgrades: [
      {
        patternSource: "\\bmy hobby is listen music\\b|\\bi very like\\b",
        learnerExample: "I very like reading books",
        nativeAlternative: "I really enjoy reading books in my free time",
        explanation: {
          vi: "Tránh 'I very like'; hãy dùng 'I really like' hoặc 'I really enjoy + V-ing'.",
          en: "Replace 'I very like' with 'I really enjoy + verb-ing'.",
          zh: "避免使用“I very like”，应改为“I really enjoy + 动词-ing”。",
        },
      },
      {
        patternSource: "\\bwhat day you free\\b|\\bwhen you free\\b",
        learnerExample: "When you free?",
        nativeAlternative: "Are you free sometime next Saturday?",
        explanation: {
          vi: "Nhớ động từ 'are' trong câu hỏi lịch hẹn: 'Are you free...?'",
          en: "Include 'are' in availability questions: 'Are you free...?'",
          zh: "询问空闲时间需加系动词 are：“Are you free...?”",
        },
      },
    ],
  },
  {
    id: "zh-first-greeting",
    language: "zh",
    level: "HSK 1",
    title: {
      vi: "Chào hỏi & Giới thiệu tên lần đầu",
      en: "First Greeting & Name Exchange",
      zh: "初次见面与自我介绍",
    },
    partnerRole: {
      vi: "Bạn học cùng lớp HSK 1",
      en: "Classmate (HSK 1)",
      zh: "中文班新同学",
    },
    openingLine: "你好！我是林安，很高兴认识你。你叫什么名字？",
    objectives: [
      {
        id: "say-name",
        label: { vi: "Chào và giới thiệu tên của bạn", en: "Greet and say your name", zh: "打招呼并说出名字" },
        keywords: ["你好", "我叫", "我是", "认识"],
        followUpPrompt: {
          vi: "Rất vui được gặp bạn! Hãy nói bạn là người nước nào nhé.",
          en: "Nice to meet you! Where are you from?",
          zh: "很高兴认识你！你是哪国人？",
        },
      },
      {
        id: "say-origin",
        label: { vi: "Nói quốc tịch hoặc nơi ở", en: "Say where you are from", zh: "说明国籍或来自哪里" },
        keywords: ["我是", "越南", "中国", "人", "在", "来自"],
        followUpPrompt: {
          vi: "Tuyệt lắm. Tiếp theo hãy nói bạn đang học tiếng Trung hoặc cảm ơn nhé.",
          en: "Awesome! Share that you are learning Chinese or say thank you.",
          zh: "太棒了！请说说你在学中文，或者礼貌回应。",
        },
      },
      {
        id: "say-study",
        label: { vi: "Nói mục tiêu học tiếng Trung & chào lịch sự", en: "Mention Chinese study", zh: "说明学习中文" },
        keywords: ["学习", "汉语", "中文", "谢谢", "再见", "高兴"],
        followUpPrompt: {
          vi: "Hoàn thành rất tốt! Chúc bạn học tiếng Trung mỗi ngày vui vẻ.",
          en: "Well done! Let's practice Chinese together again soon.",
          zh: "说得真好！以后我们一起加油学习中文吧！",
        },
      },
    ],
    rescueChips: [
      { level: "starter", text: "你好！我叫明，很高兴认识你。", hint: { vi: "Chào & giới thiệu tên", en: "Greet & state name", zh: "问好并介绍姓名" } },
      { level: "starter", text: "我是越南人，我现在学习汉语。", hint: { vi: "Nói quốc tịch & học tiếng Trung", en: "Nationality & studying", zh: "说明国籍和在学汉语" } },
      { level: "starter", text: "谢谢你，明天见！", hint: { vi: "Cảm ơn và hẹn gặp lại", en: "Thank and say bye", zh: "道谢再见" } },
      { level: "fluent", text: "你好，林安！我叫兰，我是越南人，很喜欢学习中文。", hint: { vi: "Câu giới thiệu trọn vẹn", en: "Full warm introduction", zh: "自然完整的介绍" } },
    ],
    naturalnessUpgrades: [
      {
        patternSource: "我名字是",
        learnerExample: "我名字是兰",
        nativeAlternative: "我叫兰 / 我的名字叫兰",
        explanation: {
          vi: "Người bản xứ thường nói ngắn gọn '我叫…' thay vì dịch từng chữ '我名字是…'.",
          en: "In daily Mandarin, say '我叫…' instead of word-for-word '我名字是…'.",
          zh: "日常交流通常说“我叫……”，比“我名字是……”更地道。",
        },
      },
      {
        patternSource: "认识你很高兴",
        learnerExample: "认识你很高兴",
        nativeAlternative: "很高兴认识你！",
        explanation: {
          vi: "Trật tự tự nhiên khi làm quen là '很高兴认识你！'.",
          en: "The idiomatic word order is '很高兴认识你！'.",
          zh: "初次见面最自然的语序是“很高兴认识你！”。",
        },
      },
    ],
  },
  {
    id: "zh-ordering-noodles",
    language: "zh",
    level: "HSK 2",
    title: {
      vi: "Gọi món ăn & Yêu cầu độ cay",
      en: "Ordering Noodles & Spice Level",
      zh: "在中餐馆点面与选口味",
    },
    partnerRole: {
      vi: "Chủ quán mì",
      en: "Noodle Shop Server",
      zh: "面馆服务员",
    },
    openingLine: "欢迎光临！请问两位，今天想点什么面？",
    objectives: [
      {
        id: "order-dish",
        label: { vi: "Gọi một tô mì hoặc món ăn", en: "Order noodles or a dish", zh: "点一碗面或菜品" },
        keywords: ["要", "点", "一碗", "面", "牛肉面", "菜", "米饭"],
        followUpPrompt: {
          vi: "Đã ghi món! Bạn muốn cay vừa hay không bỏ cay?",
          en: "Got it! Would you like it spicy or non-spicy?",
          zh: "好的，请问要加辣还是不要辣？",
        },
      },
      {
        id: "choose-taste",
        label: { vi: "Nêu độ cay hoặc chọn đồ uống", en: "Specify spice or drink", zh: "说明辣度或加饮品" },
        keywords: ["辣", "一点儿", "不要辣", "微辣", "水", "茶", "可乐"],
        followUpPrompt: {
          vi: "Rất tốt. Cuối bữa bạn hãy hỏi tính tiền bằng mã QR nhé.",
          en: "Sure thing! Now ask for the bill or total.",
          zh: "没问题！吃完后请试试买单或问总价。",
        },
      },
      {
        id: "ask-bill",
        label: { vi: "Hỏi tính tiền (买单)", en: "Ask for the check", zh: "询问结账买单" },
        keywords: ["买单", "多少钱", "一共", "扫", "谢谢"],
        followUpPrompt: {
          vi: "Tổng cộng 38 tệ, cảm ơn bạn đã ghé quán!",
          en: "Thirty-eight yuan total. Thank you and come again!",
          zh: "一共三十八块钱，欢迎下次光临！",
        },
      },
    ],
    rescueChips: [
      { level: "starter", text: "我要一碗牛肉面。", hint: { vi: "Gọi 1 tô mì bò", en: "Order beef noodles", zh: "点牛肉面" } },
      { level: "starter", text: "请给我微辣，再加一杯热茶。", hint: { vi: "Ít cay + trà nóng", en: "Mild spice + hot tea", zh: "微辣加茶" } },
      { level: "starter", text: "服务员，请问一共多少钱？我要买单。", hint: { vi: "Gọi tính tiền", en: "Ask total & bill", zh: "买单" } },
      { level: "fluent", text: "麻烦来一碗大份牛肉面，少放一点儿辣，谢谢！", hint: { vi: "Gọi món tự nhiên", en: "Natural shop request", zh: "地道加餐表达" } },
    ],
    naturalnessUpgrades: [
      {
        patternSource: "我买一碗面|给我卖",
        learnerExample: "我买一碗牛肉面",
        nativeAlternative: "我要一碗牛肉面 / 请来一碗牛肉面",
        explanation: {
          vi: "Tại quán ăn dùng '我要…' hoặc '麻烦来一碗…' thay cho '我买…'.",
          en: "In restaurants use '我要…' or '麻烦来一碗…' instead of '我买…'.",
          zh: "点餐时说“我要……”或“来一碗……”，不要用“我买……”。",
        },
      },
      {
        patternSource: "我要付钱|给你钱",
        learnerExample: "服务员，我要付钱",
        nativeAlternative: "服务员，买单！请问一共多少钱？",
        explanation: {
          vi: "Dùng '买单' (tính tiền) hoặc '结账' khi gọi thanh toán tại nhà hàng.",
          en: "Use '买单' or '结账' to ask for the check in a restaurant.",
          zh: "结账时常用“买单”或“结账”。",
        },
      },
    ],
  },
  {
    id: "vi-cafe-order",
    language: "vi",
    level: "A1–A2",
    title: {
      vi: "Gọi cà phê sữa đá & phở tại quán",
      en: "Ordering Iced Milk Coffee & Phở",
      zh: "点冰奶咖啡与越南河粉",
    },
    partnerRole: {
      vi: "Nhân viên quán cà phê Hà Nội",
      en: "Hanoi Café & Eatery Staff",
      zh: "河内咖啡馆店员",
    },
    openingLine: "Em chào anh chị ạ! Hôm nay anh chị muốn gọi đồ uống hay món gì ạ?",
    objectives: [
      {
        id: "vi-obj-1",
        label: {
          vi: "Gọi một ly cà phê (hoặc phở)",
          en: "Order a coffee (or phở)",
          zh: "点一杯咖啡或一碗河粉",
        },
        keywords: ["cà phê", "ca phe", "phở", "pho", "sữa đá", "cho tôi", "cho mình"],
        followUpPrompt: {
          vi: "Dạ có ngay một ly cà phê sữa đá! Anh chị muốn ít đường hay ít đá không ạ?",
          en: "One iced milk coffee coming right up! Would you like less sugar or less ice?",
          zh: "好的，马上准备冰奶咖啡！您需要少糖还是少冰呢？",
        },
      },
      {
        id: "vi-obj-2",
        label: {
          vi: "Chỉnh độ ngọt / đá hoặc thêm món nhẹ",
          en: "Customize sweetness/ice or add an item",
          zh: "说明少糖/少冰或加点餐品",
        },
        keywords: ["ít đường", "it duong", "ít đá", "it da", "bớt ngọt", "thêm", "không đường"],
        followUpPrompt: {
          vi: "Dạ em ghi chú ít đường rồi ạ. Tổng của anh chị hết 45.000 đồng, mình trả tiền mặt hay chuyển khoản ạ?",
          en: "Noted less sugar! Your total is 45,000 VND. Cash or QR bank transfer?",
          zh: "已为您备注少糖！一共四万五千越南盾，您付现金还是扫码转账？",
        },
      },
      {
        id: "vi-obj-3",
        label: {
          vi: "Hỏi tính tiền & cảm ơn lịch sự",
          en: "Confirm payment method & thank staff",
          zh: "确认付款方式并礼貌致谢",
        },
        keywords: ["tính tiền", "tinh tien", "chuyển khoản", "tiền mặt", "cảm ơn", "cam on"],
        followUpPrompt: {
          vi: "Dạ em cảm ơn anh chị nhiều ạ! Chúc anh chị một ngày tốt lành!",
          en: "Thank you so much! Have a wonderful day!",
          zh: "非常感谢！祝您今天愉快！",
        },
      },
    ],
    rescueChips: [
      {
        level: "starter",
        text: "Cho mình một ly cà phê sữa đá nhé.",
        hint: {
          vi: "Gọi 1 ly cà phê sữa đá",
          en: "Ask for one iced milk coffee",
          zh: "点一杯冰奶咖啡",
        },
      },
      {
        level: "fluent",
        text: "Làm giúp mình ít đường, ít đá nha. Mình chuyển khoản được không?",
        hint: {
          vi: "Giảm đường/đá & hỏi chuyển khoản",
          en: "Less sugar/ice & ask for transfer",
          zh: "要求少糖少冰并询问转账",
        },
      },
      {
        level: "fluent",
        text: "Tính tiền giúp mình nhé, cảm ơn bạn nhiều!",
        hint: {
          vi: "Yêu cầu tính tiền & cảm ơn",
          en: "Ask for the bill & thank staff",
          zh: "请求结账并礼貌致谢",
        },
      },
    ],
    naturalnessUpgrades: [
      {
        patternSource: "tôi muốn mua cà phê|đưa tôi cà phê",
        learnerExample: "Tôi muốn mua cà phê",
        nativeAlternative: "Cho mình gọi một ly cà phê sữa đá nhé ạ!",
        explanation: {
          vi: "Tại quán ăn Việt Nam, dùng 'Cho mình/em một...' kèm 'nhé/ạ' nghe tự nhiên và thân thiện hơn 'muốn mua'.",
          en: "At Vietnamese cafés, 'Cho mình một... nhé' sounds much warmer and more natural than literally saying 'I want to buy'.",
          zh: "在越南咖啡馆点单用“Cho mình một... nhé”比直译“我想买”更自然亲切。",
        },
      },
      {
        patternSource: "bao nhiêu tiền cái này",
        learnerExample: "Bao nhiêu tiền cái này?",
        nativeAlternative: "Tính tiền giúp mình với ạ, tổng hết bao nhiêu thế bạn?",
        explanation: {
          vi: "Dùng 'Tính tiền giúp mình' khi chuẩn bị thanh toán thay vì hỏi trống không.",
          en: "Use 'Tính tiền giúp mình với ạ' politely when asking for the bill.",
          zh: "结账时用“Tính tiền giúp mình với ạ”更加礼貌地道。",
        },
      },
    ],
  },
];

export function evaluateRoleplayTurn(
  scenario: RoleplayScenario,
  previousCompletedIds: readonly string[],
  userMessage: string,
): RoleplayTurnEvaluation {
  const lower = userMessage.toLowerCase();
  const completedSet = new Set(previousCompletedIds);
  const newlyCompletedObjectiveIds: string[] = [];

  for (const obj of scenario.objectives) {
    const matched = obj.keywords.some((kw) => lower.includes(kw.toLowerCase()));
    if (matched && !completedSet.has(obj.id)) {
      completedSet.add(obj.id);
      newlyCompletedObjectiveIds.push(obj.id);
    }
  }

  const completedObjectiveIds = scenario.objectives
    .map((o) => o.id)
    .filter((id) => completedSet.has(id));

  const naturalnessSuggestions = scenario.naturalnessUpgrades
    .filter((up) => new RegExp(up.patternSource, "i").test(userMessage))
    .map(({ learnerExample, nativeAlternative, explanation }) => ({
      learnerExample,
      nativeAlternative,
      explanation,
    }));

  const nextPending = scenario.objectives.find((o) => !completedSet.has(o.id));
  const lastCompleted = scenario.objectives
    .filter((o) => completedSet.has(o.id))
    .slice(-1)[0];

  const allCompleted = completedObjectiveIds.length === scenario.objectives.length;

  const partnerReply: Record<Locale, string> = nextPending
    ? nextPending.followUpPrompt
    : lastCompleted?.followUpPrompt ?? {
        vi: "Nhiệm vụ hội thoại hoàn tất!",
        en: "All scenario objectives completed!",
        zh: "情景对话全部任务完成！",
      };

  return {
    mode: "guided-local",
    completedObjectiveIds,
    newlyCompletedObjectiveIds,
    allCompleted,
    naturalnessSuggestions,
    suggestedChips: scenario.rescueChips,
    partnerReply,
  };
}
