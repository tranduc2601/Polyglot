import { toSimplifiedText, toTraditionalText } from "./chinese-script-variants.js";

let fullData: typeof import("./full-curriculum-hanzi-data.js") | undefined;
let structures: typeof import("./hanzi-structure-data.js").HANZI_STRUCTURE | undefined;
let loading: Promise<void> | undefined;

export function loadHanziDictionary(): Promise<void> {
  return loading ??= Promise.all([import("./full-curriculum-hanzi-data.js"), import("./hanzi-structure-data.js")]).then(
    ([data, metadata]) => { fullData = data; structures = metadata.HANZI_STRUCTURE; },
    error => { loading = undefined; throw error; },
  );
}

function normalizedChar(char: HanziCharAnalysis): HanziCharAnalysis {
  const curated = CHAR_DATA[char.char] ?? CHAR_DATA[char.traditional];
  const result = { ...(curated ?? char), traditional: toTraditionalText(char.char) };
  const metadata = structures?.[char.char];
  if (!metadata) return result;
  const [radical, radicalName, radicalStrokes, totalStrokes] = metadata;
  const sense = char.morphemeNote.en.split("Sense: ")[1] ?? "—";
  return { ...result, radical, radicalName, radicalStrokes, totalStrokes,
    morphemeNote: curated ? curated.morphemeNote : {
      vi: `Bộ tra cứu Unicode: ${radical}. Nghĩa từ điển (EN): ${sense}. Chưa xác minh chiết tự và ngữ nguyên.`,
      en: `Unicode indexing radical: ${radical}. Dictionary sense: ${sense}. Etymology and decomposition are not verified.`,
      zh: `Unicode检字部首：${radical}。字典释义（英语）：${sense}。字源与构形分析尚未核实。`,
    } };
}

function unknownChar(char: string): HanziCharAnalysis {
  return { char, traditional: toTraditionalText(char), pinyin: "—", sinoVietnamese: "", radical: "—", radicalName: "—",
    radicalStrokes: 0, totalStrokes: 0, morphemeNote: {
      vi: "Chưa có dữ liệu chiết tự đã kiểm chứng cho chữ này.",
      en: "Verified character decomposition is unavailable for this character.",
      zh: "暂无此字的已核实字形拆解资料。",
    } };
}
export interface HanziCharAnalysis {
  char: string;
  traditional: string;
  pinyin: string;
  ipa?: string;
  sinoVietnamese: string;
  radical: string;
  radicalName: string;
  radicalStrokes: number;
  totalStrokes: number;
  morphemeNote: {
    vi: string;
    en: string;
    zh: string;
  };
}

export interface WordInspectionResult {
  term: string;
  traditional: string;
  pinyin: string;
  sinoVietnamese: string;
  meaning: {
    vi: string;
    en: string;
    zh: string;
  };
  explanation: {
    vi: string;
    en: string;
    zh: string;
  };
  chars: HanziCharAnalysis[];
  example?: {
    sentence: string;
    pinyin: string;
    vi: string;
    en: string;
    zh?: string;
  };
}

// Comprehensive database for key educational Hanzi characters
const CHAR_DATA: Record<string, HanziCharAnalysis> = {
  学: {
    char: "学",
    traditional: "學",
    pinyin: "xué",
    ipa: "/ɕɥœ̌/",
    sinoVietnamese: "HỌC",
    radical: "子",
    radicalName: "Tử (đứa trẻ)",
    radicalStrokes: 3,
    totalStrokes: 8,
    morphemeNote: {
      vi: "Chiết tự: Phía trên là mái nhà và bàn tay dẫn dắt, phía dưới là chữ 'Tử' (子 - đứa trẻ), tượng trưng đứa trẻ đang học tập dưới mái trường.",
      en: "Etymology: The top represents building rafters and guidance hands; bottom is 'child' (子), depicting a child studying in school.",
      zh: "字源：上方像两手执算筹在房屋中，下方为'子'（孩子），本义为幼童在房屋中学算数受教。",
    },
  },
  習: {
    char: "习",
    traditional: "習",
    pinyin: "xí",
    ipa: "/ɕǐ/",
    sinoVietnamese: "TẬP",
    radical: "羽",
    radicalName: "Vũ (lông vũ / cánh chim)",
    radicalStrokes: 6,
    totalStrokes: 3,
    morphemeNote: {
      vi: "Chiết tự: Chữ phồn thể '習' gồm chữ 'Vũ' (羽 - lông chim) trên chữ 'Bạch' (白). Hình tượng chim non ngày ngày tập vỗ cánh bay, nghĩa là luyện tập thường xuyên.",
      en: "Etymology: Traditional '習' has 'feathers' (羽) over 'white/sun' (白), depicting a young bird repeatedly practicing flapping its wings to fly.",
      zh: "字源：繁体'習'由'羽'与'白'组成，描绘幼鸟在白日里频频振翅学飞，引申为反复练习、温习。",
    },
  },
  语: {
    char: "语",
    traditional: "語",
    pinyin: "yǔ",
    ipa: "/ỳ/",
    sinoVietnamese: "NGÔN / NGỮ",
    radical: "讠",
    radicalName: "Ngôn (lời nói)",
    radicalStrokes: 2,
    totalStrokes: 9,
    morphemeNote: {
      vi: "Chiết tự: Bộ 'Ngôn' (讠- lời nói) kết hợp với chữ 'Ngô' (吾 - tôi/bản thân). Biểu thị ngôn từ xuất phát từ chính lòng mình nói ra.",
      en: "Etymology: Radical 'speech' (讠/言) combined with phonetic 'I/self' (吾). Expresses speech and thoughts uttered by oneself.",
      zh: "字源：从'言'，'吾'声。由语言符号与自我表白相结合，表示交谈、说出心中的话。",
    },
  },
  言: {
    char: "言",
    traditional: "言",
    pinyin: "yán",
    ipa: "/jɛ̌n/",
    sinoVietnamese: "NGÔN",
    radical: "言",
    radicalName: "Ngôn (lời nói)",
    radicalStrokes: 7,
    totalStrokes: 7,
    morphemeNote: {
      vi: "Chiết tự: Hình tượng chiếc lưỡi thò ra từ miệng (khẩu) đang phát ra âm thanh, biểu thị lời ăn tiếng nói.",
      en: "Etymology: Pictograph depicting speech sounds issuing from a mouth with an active tongue.",
      zh: "字源：象形字，上像舌头由口中伸出发声之形，下为'口'，本义为言语、说话。",
    },
  },
  汉: {
    char: "汉",
    traditional: "漢",
    pinyin: "hàn",
    ipa: "/xân/",
    sinoVietnamese: "HÁN",
    radical: "氵",
    radicalName: "Ba chấm thủy (nước)",
    radicalStrokes: 3,
    totalStrokes: 5,
    morphemeNote: {
      vi: "Chiết tự: Chữ phồn thể '漢' gồm bộ Thủy (氵- dòng nước Hán Thủy) và chữ Nạn (堇). Về sau trở thành tên triều đại nhà Hán và tên gọi tộc người Hán.",
      en: "Etymology: Derived from the Han River (氵); later became the name of the Han dynasty and Han ethnicity.",
      zh: "字源：本义指汉水；刘邦封汉王建汉朝后，遂成汉民族及汉语文字的总称。",
    },
  },
  文: {
    char: "文",
    traditional: "文",
    pinyin: "wén",
    ipa: "/wə̌n/",
    sinoVietnamese: "VĂN",
    radical: "文",
    radicalName: "Văn (hoa văn / văn tự)",
    radicalStrokes: 4,
    totalStrokes: 4,
    morphemeNote: {
      vi: "Chiết tự: Tượng hình hình vẽ hoa văn chạm khắc trên cơ thể hoặc thẻ tre, mở rộng thành văn chương, văn hóa.",
      en: "Etymology: Originally a pictograph of engraved patterns or tattoos on a person; extended to literature and culture.",
      zh: "字源：象形字，甲骨文像人胸前刻有纹身花纹之状，引申为花纹、文字、文化、典籍。",
    },
  },
  国: {
    char: "国",
    traditional: "國",
    pinyin: "guó",
    ipa: "/kwɔ̌/",
    sinoVietnamese: "QUỐC",
    radical: "囗",
    radicalName: "Vi (vây quanh / bờ cõi)",
    radicalStrokes: 3,
    totalStrokes: 8,
    morphemeNote: {
      vi: "Chiết tự: Chữ phồn thể '國' gồm bờ cõi (囗), dân cư (khẩu) và vũ khí canh giữ (qua). Chữ giản thể '国' thay bằng chữ 'Ngọc' (玉) - giữ gìn báu vật quốc gia.",
      en: "Etymology: Traditional '國' depicts territory boundary (囗), people, and weapons defending it. Simplified '国' embeds 'jade' (玉) as treasure within borders.",
      zh: "字源：繁体'國'从'囗'从'或'（戈守邑），意为持武器保卫疆土与民众。简体以'玉'入国境，示国家如美玉珍贵。",
    },
  },
  人: {
    char: "人",
    traditional: "人",
    pinyin: "rén",
    ipa: "/ʐə̌n/",
    sinoVietnamese: "NHÂN",
    radical: "人",
    radicalName: "Nhân (người)",
    radicalStrokes: 2,
    totalStrokes: 2,
    morphemeNote: {
      vi: "Chiết tự: Tượng hình người đứng nghiêng đang vươn tay bước đi, hai nét tựa vào nhau thể hiện sự tương trợ cộng đồng.",
      en: "Etymology: Pictograph of a human in profile walking forward with two supporting legs.",
      zh: "字源：象形字，甲骨文像侧身垂臂直立的人形，二人相依互相扶持。",
    },
  },
  中: {
    char: "中",
    traditional: "中",
    pinyin: "zhōng",
    ipa: "/ʈʂʊ́ŋ/",
    sinoVietnamese: "TRUNG",
    radical: "丨",
    radicalName: "Cổn (sổ thẳng)",
    radicalStrokes: 1,
    totalStrokes: 4,
    morphemeNote: {
      vi: "Chiết tự: Hình ngọn cờ cắm ngay chính giữa một khu đất trống để tụ họp dân chúng; mang nghĩa chính giữa, công bằng không thiên vị.",
      en: "Etymology: Depicts a standard or banner staked in the middle of a field to gather people; means center, middle, balanced.",
      zh: "字源：甲骨文像旗杆树立在中央，上面有旗斿，四周为聚落中心，本义为中心、正中、不偏不倚。",
    },
  },
  美: {
    char: "美",
    traditional: "美",
    pinyin: "měi",
    ipa: "/mèi/",
    sinoVietnamese: "MỸ",
    radical: "羊",
    radicalName: "Dương (dê)",
    radicalStrokes: 6,
    totalStrokes: 9,
    morphemeNote: {
      vi: "Chiết tự: Gồm chữ 'Dương' (羊 - con dê) ở trên và chữ 'Đại' (大 - to lớn) ở dưới. Dê to béo thì thơm ngon tốt đẹp, từ đó mở rộng thành vẻ đẹp mỹ miều.",
      en: "Etymology: 'Sheep' (羊) over 'big' (大). A big, plump sheep was considered good, prosperous and visually pleasing.",
      zh: "字源：从'羊'从'大'。羊大为美，古代六畜以羊为首，羊体丰肥不仅味道甘美，而且象征富足美好。",
    },
  },
  电: {
    char: "电",
    traditional: "電",
    pinyin: "diàn",
    ipa: "/tjɛ̂n/",
    sinoVietnamese: "ĐIỆN",
    radical: "日 / 雨",
    radicalName: "Điện (chớp giật) / Vũ (mưa)",
    radicalStrokes: 4,
    totalStrokes: 5,
    morphemeNote: {
      vi: "Chiết tự: Chữ phồn thể '電' có bộ Vũ (雨 - mưa) trên chữ Thân (申 - tia sét ngoằn ngoèo). Biểu thị tia chớp xuất hiện trong mưa dông.",
      en: "Etymology: Traditional '電' features 'rain' (雨) over jagged lightning bolt (申); simplified retains the lightning curve.",
      zh: "字源：繁体'電'从'雨'从'申'，描绘雷雨交加时光芒闪烁的劈雷闪电。",
    },
  },
  脑: {
    char: "脑",
    traditional: "腦",
    pinyin: "nǎo",
    ipa: "/nàu/",
    sinoVietnamese: "NÃO",
    radical: "月",
    radicalName: "Nguyệt / Nhục (thịt / cơ quan nội tạng)",
    radicalStrokes: 4,
    totalStrokes: 10,
    morphemeNote: {
      vi: "Chiết tự: Bộ Nhục (月 - cơ thể thịt) kết hợp với chữ chỉ tủy não trong hộp sọ. Biểu thị bộ não chỉ huy suy nghĩ của con người.",
      en: "Etymology: Body flesh radical (月) combined with skull and cranial nerve folds; designates the human brain and cerebrum.",
      zh: "字源：从'肉'（月），其右侧描绘头颅发髻下骨髓脑浆充盈之象，指人的中枢脑器官。",
    },
  },
  心: {
    char: "心",
    traditional: "心",
    pinyin: "xīn",
    ipa: "/ɕín/",
    sinoVietnamese: "TÂM",
    radical: "心",
    radicalName: "Tâm (trái tim / tấm lòng)",
    radicalStrokes: 4,
    totalStrokes: 4,
    morphemeNote: {
      vi: "Chiết tự: Tượng hình quả tim với các tâm thất, tâm nhĩ và động mạch; đại diện cho cảm xúc, suy nghĩ và tâm hồn.",
      en: "Etymology: Pictograph of the anatomical human heart with ventricles and chambers; denotes mind, feelings, and core.",
      zh: "字源：象形字，甲骨文生动描摹心脏外廓及四腔血管，引申为主管思辨与情感的精神中枢。",
    },
  },
  知: {
    char: "知",
    traditional: "知",
    pinyin: "zhī",
    ipa: "/ʈʂʐ̩́/",
    sinoVietnamese: "TRI",
    radical: "矢",
    radicalName: "Thỉ (mũi tên)",
    radicalStrokes: 5,
    totalStrokes: 8,
    morphemeNote: {
      vi: "Chiết tự: Gồm 'Thỉ' (矢 - mũi tên) và 'Khẩu' (口 - miệng). Lời nói trúng mục tiêu dứt khoát như mũi tên bắn ra, nghĩa là hiểu biết thấu đáo.",
      en: "Etymology: 'Arrow' (矢) and 'mouth' (口). Speaking words that hit the target swiftly like an arrow indicates true knowledge.",
      zh: "字源：从'矢'从'口'。说话如箭中靶心、迅疾准确，指知晓事理、明达通透。",
    },
  },
  道: {
    char: "道",
    traditional: "道",
    pinyin: "dào",
    ipa: "/tâu/",
    sinoVietnamese: "ĐẠO",
    radical: "辶",
    radicalName: "Quai xước (bước đi)",
    radicalStrokes: 3,
    totalStrokes: 12,
    morphemeNote: {
      vi: "Chiết tự: Gồm bộ Quai xước (辶 - con đường bước đi) và chữ Thủ (首 - cái đầu). Dùng trí tuệ dẫn đường đi, biểu thị chân lý và đường lối hành xử.",
      en: "Etymology: Movement radical (辶) combined with 'head' (首). A path navigated with wisdom and insight; philosophical way/Tao.",
      zh: "字源：从'辵'（辶）从'首'。领头而行、走上正途，引申为道路、准则、至高哲理'道'。",
    },
  },
};

// Aliases for traditional variants
CHAR_DATA["學"] = CHAR_DATA["学"]!;
CHAR_DATA["習"] = {
  ...CHAR_DATA["習"]!,
  char: "习",
  traditional: "習",
};
CHAR_DATA["語"] = CHAR_DATA["语"]!;
CHAR_DATA["漢"] = CHAR_DATA["汉"]!;
CHAR_DATA["國"] = CHAR_DATA["国"]!;
CHAR_DATA["電"] = CHAR_DATA["电"]!;
CHAR_DATA["腦"] = CHAR_DATA["脑"]!;

// Word compound dictionary for multi-character terms
const WORD_DATA: Record<string, WordInspectionResult> = {
  学习: {
    term: "学习",
    traditional: "學習",
    pinyin: "xuéxí",
    sinoVietnamese: "HỌC TẬP",
    meaning: {
      vi: "Học tập, tiếp thu và rèn luyện kiến thức, kỹ năng",
      en: "To study, learn, and practice knowledge or skills",
      zh: "通过阅读、听讲、研究、实践获得知识技能",
    },
    explanation: {
      vi: "'Học' là tiếp nhận lý thuyết từ thầy cô sách vở; 'Tập' là tự mình luyện tập lặp đi lặp lại cho thuần thục. Cả hai gắn liền không tách rời.",
      en: "'Xue' implies acquiring knowledge from teachers and books; 'Xi' signifies repeated practice until mastery. Together they represent lifelong study.",
      zh: "'学'侧重于接受新知启发；'习'侧重于如雏鹰振翅般反复操练巩固。二者并举方成学业。",
    },
    chars: [CHAR_DATA["学"]!, CHAR_DATA["習"]!],
    example: {
      sentence: "我们要认真学习汉语和科技知识。",
      pinyin: "Wǒmen yào rènzhēn xuéxí Hànyǔ hé kējì zhīshi.",
      vi: "Chúng ta cần chăm chỉ học tập tiếng Hán và kiến thức khoa học công nghệ.",
      en: "We need to study Chinese and scientific knowledge diligently.",
    },
  },
  汉语: {
    term: "汉语",
    traditional: "漢語",
    pinyin: "Hànyǔ",
    sinoVietnamese: "HÁN NGỮ",
    meaning: {
      vi: "Tiếng Hán, ngôn ngữ của người Hán (tiếng Trung hiện đại)",
      en: "Chinese language (Mandarin / Han language)",
      zh: "汉民族的语言，中国主要通用语言",
    },
    explanation: {
      vi: "'Hán' chỉ dân tộc Hán và triều Hán; 'Ngữ' là ngôn ngữ lời nói. Hán ngữ là một trong những ngôn ngữ có lịch sử văn hiến cổ xưa nhất thế giới.",
      en: "'Han' represents the Han civilization; 'Yu' stands for spoken language. Chinese is one of the world's most enduring written languages.",
      zh: "'汉'指汉朝及华夏族群；'语'指口头言辞表达。汉语拥有数千年不间断的文献记录与丰富声调。",
    },
    chars: [CHAR_DATA["汉"]!, CHAR_DATA["语"]!],
    example: {
      sentence: "汉语声调优美，汉字结构独特。",
      pinyin: "Hànyǔ shēngdiào yōuměi, hànzì jiégòu dútè.",
      vi: "Tiếng Hán có thanh điệu du dương, chữ Hán có cấu trúc độc đáo.",
      en: "Chinese tones are melodious, and Chinese characters have a unique structure.",
    },
  },
  语言: {
    term: "语言",
    traditional: "語言",
    pinyin: "yǔyán",
    sinoVietnamese: "NGÔN NGỮ",
    meaning: {
      vi: "Ngôn ngữ, hệ thống ký hiệu âm thanh và chữ viết để giao tiếp",
      en: "Language, human spoken and written communication system",
      zh: "人类最重要的交际工具与思维表现形式",
    },
    explanation: {
      vi: "'Ngữ' là lời nói có đối thoại giữa người với người; 'Ngôn' là lời nói tự thân bày tỏ. 'Ngôn ngữ' bao hàm toàn bộ năng lực diễn đạt của con người.",
      en: "'Yu' emphasizes conversational dialogue; 'Yan' denotes expressive spoken words. Together they form the overarching concept of human language.",
      zh: "'语'是对话应答之言；'言'是直抒胸臆之语。二者结合指代人类约定俗成的符号系统。",
    },
    chars: [CHAR_DATA["语"]!, CHAR_DATA["言"]!],
    example: {
      sentence: "掌握多种语言能够开阔国际视野。",
      pinyin: "Zhǎngwò duōzhǒng yǔyán nénggòu kāikuò guójì shìyě.",
      vi: "Nắm vững nhiều ngôn ngữ giúp mở rộng tầm nhìn quốc tế.",
      en: "Mastering multiple languages broadens one's international horizons.",
    },
  },
  电脑: {
    term: "电脑",
    traditional: "電腦",
    pinyin: "diànnǎo",
    sinoVietnamese: "ĐIỆN NÃO (MÁY VI TÍNH)",
    meaning: {
      vi: "Máy vi tính, thiết bị điện tử xử lý thông tin tự động",
      en: "Computer (literally: electric brain)",
      zh: "电子计算机，能够进行高速数值计算与逻辑控制的设备",
    },
    explanation: {
      vi: "'Điện' là dòng điện tia chớp; 'Não' là bộ não tư duy. Người Trung Quốc ghép thành 'Điện não' để gọi máy tính một cách hình tượng và sáng tạo.",
      en: "Literally 'electric brain' (Electric + Brain), vivid translation coined in Chinese for electronic computers.",
      zh: "以'电'驱动，效仿人'脑'之复杂运算与逻辑联想，属于极具汉语构词生动性的科学术语。",
    },
    chars: [CHAR_DATA["电"]!, CHAR_DATA["脑"]!],
    example: {
      sentence: "这台电脑的处理速度非常快。",
      pinyin: "Zhè tái diànnǎo de chǔlǐ sùdù fēicháng kuài.",
      vi: "Tốc độ xử lý của chiếc máy tính này cực kỳ nhanh.",
      en: "The processing speed of this computer is remarkably fast.",
    },
  },
  中国: {
    term: "中国",
    traditional: "中國",
    pinyin: "Zhōngguó",
    sinoVietnamese: "TRUNG QUỐC",
    meaning: {
      vi: "Nước Trung Quốc (Đất nước ở vị trí trung tâm)",
      en: "China (Central Country)",
      zh: "位于欧亚大陆东部，拥有悠久文明历史的国家",
    },
    explanation: {
      vi: "'Trung' là chính giữa; 'Quốc' là quốc gia bờ cõi. Thời cổ đại người xưa coi vùng đồng bằng Trung Nguyên là trung tâm thiên hạ.",
      en: "'Zhong' means central; 'Guo' means country. Historically referred to the states established in the Central Plain.",
      zh: "古指中原之国，后泛指整个中华文明版图与现代主权国家。",
    },
    chars: [CHAR_DATA["中"]!, CHAR_DATA["国"]!],
    example: {
      sentence: "中国有五千年的悠久历史与灿烂文化。",
      pinyin: "Zhōngguó yǒu wǔqiān nián de yōujiǔ lìshǐ yǔ cànlàn wénhuà.",
      vi: "Trung Quốc có năm nghìn năm lịch sử lâu đời và văn hóa rực rỡ.",
      en: "China has a long history of five thousand years and splendid culture.",
    },
  },
};

// Aliases for traditional word lookups
WORD_DATA["學習"] = WORD_DATA["学习"]!;
WORD_DATA["漢語"] = WORD_DATA["汉语"]!;
WORD_DATA["語言"] = WORD_DATA["语言"]!;
WORD_DATA["電腦"] = WORD_DATA["电脑"]!;
WORD_DATA["中國"] = WORD_DATA["中国"]!;

export function lookupHanziOrWord(query: string): WordInspectionResult | null {
  if (!query) return null;
  const clean = toSimplifiedText(query.trim());
  const FULL_CURRICULUM_HANZI_DATA = fullData?.FULL_CURRICULUM_HANZI_DATA ?? {};
  const CURRICULUM_WORD_DATA = fullData?.CURRICULUM_WORD_DATA ?? {};

  // 1. Direct word lookup
  if (WORD_DATA[clean]) {
    const word = WORD_DATA[clean]!;
    return { ...word, chars: word.chars.map(normalizedChar) };
  }
  if (CURRICULUM_WORD_DATA[clean]) {
    const word = CURRICULUM_WORD_DATA[clean]!;
    return { ...word, traditional: toTraditionalText(word.term), chars: word.chars.map((char, index) => normalizedChar(char ?? unknownChar([...word.term][index]!))) };
  }

  // 2. Single character lookup
  if ([...clean].length === 1 && (FULL_CURRICULUM_HANZI_DATA[clean] || CHAR_DATA[clean])) {
    const c = normalizedChar((CHAR_DATA[clean] || FULL_CURRICULUM_HANZI_DATA[clean])!);
    return {
      term: c.char,
      traditional: c.traditional,
      pinyin: c.pinyin,
      sinoVietnamese: c.sinoVietnamese,
      meaning: {
        vi: `Âm Hán-Việt: ${c.sinoVietnamese}`,
        en: `Sino-Vietnamese: ${c.sinoVietnamese}`,
        zh: `汉越读音：${c.sinoVietnamese}`,
      },
      explanation: c.morphemeNote,
      chars: [c],
    };
  }

  // 3. Multi-character extraction
  const charsFound: HanziCharAnalysis[] = [];
  const hanChars = clean.match(/\p{Script=Han}/gu) ?? [];
  if (hanChars.length > 0) {
    for (const ch of hanChars) {
      if (FULL_CURRICULUM_HANZI_DATA[ch] || CHAR_DATA[ch]) {
        charsFound.push(normalizedChar((CHAR_DATA[ch] || FULL_CURRICULUM_HANZI_DATA[ch])!));
      } else {
        charsFound.push(unknownChar(ch));
      }
    }

    const svJoined = charsFound
      .map((c) => c.sinoVietnamese)
      .filter((s) => s && s !== "HÁN TỰ")
      .join(" ");

    return {
      term: clean,
      traditional: toTraditionalText(clean),
      pinyin: charsFound.map((c) => c.pinyin).join(" "),
      sinoVietnamese: svJoined || "HÁN TỰ ĐỐI CHIẾU",
      meaning: {
        vi: `Từ vựng Hán tự chuyên ngành: ${clean}`,
        en: `Chinese lexical unit: ${clean}`,
        zh: `标准汉语词汇：${clean}`,
      },
      explanation: {
        vi: `Từ vựng gồm ${charsFound.length} Hán tự kết hợp mang ngữ nghĩa chuyên biệt trong bài học.`,
        en: `Compound composed of ${charsFound.length} characters forming a specific contextual meaning.`,
        zh: `由${charsFound.length}个汉字构成的复合词汇，承载特定语义。`,
      },
      chars: charsFound,
    };
  }

  return null;
}
