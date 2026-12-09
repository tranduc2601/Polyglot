import type { Skill } from "./index.js";

const TRADITIONAL_TO_SIMPLIFIED: Record<string, string> = {
  語: "语", 學: "学", 習: "习", 問: "问", 說: "说", 話: "话", 讀: "读", 寫: "写",
  聽: "听", 漢: "汉", 詞: "词", 彙: "汇", 認: "认", 識: "识", 歡: "欢", 謝: "谢",
  請: "请", 對: "对", 沒: "没", 關: "关", 係: "系", 開: "开", 門: "门", 時: "时",
  間: "间", 點: "点", 電: "电", 腦: "脑", 網: "网", 機: "机", 車: "车", 飛: "飞",
  飯: "饭", 館: "馆", 醫: "医", 買: "买", 賣: "卖", 錢: "钱", 銀: "银", 書: "书",
  畫: "画", 體: "体", 樂: "乐", 國: "国", 際: "际", 業: "业", 務: "务", 經: "经",
  濟: "济", 歷: "历", 氣: "气", 熱: "热", 親: "亲", 師: "师", 課: "课", 試: "试",
  題: "题", 練: "练", 級: "级", 階: "阶", 聲: "声", 調: "调", 筆: "笔", 順: "顺",
  單: "单", 複: "复", 數: "数", 歲: "岁", 週: "周", 號: "号", 碼: "码", 郵: "邮",
  專: "专", 術: "术", 資: "资", 訊: "讯", 軟: "软", 覺: "觉", 視: "视", 頻: "频",
  動: "动", 寵: "宠", 貓: "猫", 龍: "龙", 鳥: "鸟", 魚: "鱼", 飲: "饮", 廳: "厅",
  遊: "游", 場: "场", 護: "护", 樓: "楼", 進: "进", 總: "总", 結: "结", 記: "记",
  錄: "录", 錯: "错", 誤: "误", 確: "确", 難: "难", 簡: "简", 雙: "双", 實: "实",
  驗: "验", 論: "论", 證: "证", 條: "条", 規: "规", 則: "则", 標: "标", 準: "准",
  評: "评", 測: "测", 處: "处", 區: "区", 選: "选", 擇: "择", 報: "报", 紙: "纸",
  環: "环", 境: "境", 藥: "药", 運: "运", 愛: "爱", 興: "兴", 這: "这", 個: "个",
  們: "们", 裡: "里", 為: "为", 麼: "么", 誰: "谁", 幾: "几", 兩: "两", 萬: "万",
  億: "亿", 東: "东", 邊: "边", 遠: "远", 長: "长", 舊: "旧", 壞: "坏", 貴: "贵",
  給: "给", 幫: "帮", 讓: "让", 從: "从", 離: "离", 過: "过", 還: "还", 剛: "刚",
  現: "现", 後: "后", 內: "内", 種: "种", 類: "类", 樣: "样", 張: "张", 隻: "只",
  輛: "辆", 嗎: "吗", 會: "会", 見: "见", 來: "来",
};

const HAN_RANGE_RE = /[\u3400-\u9FFF]/;
const HAN_SCRIPT_RE = /\p{Script=Han}/u;
const TRADITIONAL_CHAR_RE = new RegExp(
  `[${Object.keys(TRADITIONAL_TO_SIMPLIFIED).join("")}]`,
  "g",
);
const NON_ASCII_RE = /[^\x00-\x7F]/;
const ASCII_NON_ALNUM_RE = /[^a-z0-9\s]+/g;
const MULTI_SPACE_RE = /\s+/g;

export function foldTraditionalChinese(input: string): string {
  if (!HAN_RANGE_RE.test(input)) return input;
  return input.replace(
    TRADITIONAL_CHAR_RE,
    (ch) => TRADITIONAL_TO_SIMPLIFIED[ch] ?? ch,
  );
}

export function normalizeSearchText(text: string): string {
  if (!text) return "";
  if (!NON_ASCII_RE.test(text)) {
    return text
      .toLowerCase()
      .replace(ASCII_NON_ALNUM_RE, " ")
      .replace(MULTI_SPACE_RE, " ")
      .trim();
  }
  return foldTraditionalChinese(text)
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .replace(/[đĐ]/g, "d")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]+/gu, " ")
    .replace(MULTI_SPACE_RE, " ")
    .trim();
}

const LEVEL_TOKEN_RE = /^(?:[abc][12]|hsk[1-9]|vstep[1-6]|n[1-5])$/i;
const PINYIN_TONE_TOKEN_RE = /^([a-züv]{2,6})[1-5]$/i;

export function stripPinyinToken(token: string): string {
  if (LEVEL_TOKEN_RE.test(token)) return token;
  const match = PINYIN_TONE_TOKEN_RE.exec(token);
  return match ? match[1]! : token;
}

export function latinSingularVariants(token: string): string[] {
  if (!/^[a-z]{5,}$/.test(token)) return [];
  if (token.endsWith("ies")) {
    return [`${token.slice(0, -3)}y`];
  }
  if (/(?:ch|sh|x|z|s|o)es$/.test(token)) {
    return [token.slice(0, -2)];
  }
  if (token.endsWith("s") && !token.endsWith("ss")) {
    return [token.slice(0, -1)];
  }
  return [];
}

export const CONCEPT_SYNONYM_GROUPS: readonly (readonly string[])[] = [
  // 1-10: Greetings, Intro, Courtesy, Core Conversation
  ["chao", "xin chao", "chao hoi", "hello", "hi", "greeting", "greetings", "你好", "问候", "打招呼", "问好", "ni hao", "nihao", "wenhou"],
  ["gioi thieu", "tu gioi thieu", "lam quen", "introduce", "introducing", "introduction", "introductions", "self introduction", "自我介绍", "介绍", "认识", "ziwo jieshao", "jieshao", "renshi"],
  ["ten", "ho ten", "ten la", "name", "called", "名字", "姓名", "叫什么", "wo jiao", "mingzi"],
  ["cam on", "thank", "thanks", "thank you", "gratitude", "谢谢", "感谢", "多谢", "xie xie", "xiexie", "ganxie"],
  ["xin loi", "sorry", "apology", "excuse me", "对不起", "抱歉", "不好意思", "duibuqi", "dui bu qi", "baoqian"],
  ["tam biet", "goodbye", "bye", "farewell", "see you", "再见", "拜拜", "回头见", "zaijian", "zai jian"],
  ["hoi tham", "khoe khong", "how are you", "fine", "好吗", "怎么样", "还好", "ni hao ma"],
  ["vui long", "lam on", "please", "kindly", "请", "请问", "qingwen", "qing"],
  ["co the", "giup do", "help", "assist", "support", "帮助", "帮忙", "bangzhu", "bangmang"],
  ["dong y", "ok", "agree", "confirm", "同意", "好的", "可以", "tongyi", "haode"],

  // 11-25: Languages, Scripts & Exam Frameworks
  ["tieng anh", "anh ngu", "english", "英语", "英文", "yingyu", "yingwen"],
  ["tieng trung", "hoa ngu", "trung ngu", "chinese", "mandarin", "中文", "汉语", "普通话", "zhongwen", "hanyu", "putonghua"],
  ["tieng viet", "viet ngu", "vietnamese", "越南语", "越语", "yuenanyu"],
  ["tam ngu", "da ngu", "song ngu", "trilingual", "bilingual", "multilingual", "三语", "双语", "多语", "sanyu", "duoyu"],
  ["so cap", "co ban", "khoi dau", "beginner", "foundation", "starter", "elementary", "a1", "a2", "基础", "初级", "入门", "jichu", "chuji", "rumen"],
  ["trung cap", "intermediate", "b1", "b2", "中级", "进阶", "zhongji", "jinjie"],
  ["cao cap", "thanh thao", "advanced", "proficiency", "fluent", "c1", "c2", "高级", "精通", "高阶", "gaoji", "jingtong"],
  ["hsk", "hsk1", "hsk2", "hsk3", "hsk4", "hsk5", "hsk6", "hsk7", "hsk8", "hsk9", "汉语水平考试"],
  ["vstep", "vstep1", "vstep2", "vstep3", "vstep4", "vstep5", "vstep6", "nang luc tieng viet"],
  ["ielts", "cefr", "cambridge", "toefl", "toeic", "chung chi", "certificate", "雅思", "托福", "剑桥", "证书"],
  ["ky thi", "thi thu", "kiem tra", "bai thi", "exam", "test", "mock exam", "quiz", "assessment", "考试", "测验", "模拟考", "kaoshi", "ceyan"],
  ["on tap", "on luyen", "nhac lai", "review", "revision", "spaced repetition", "srs", "flashcard", "复习", "回顾", "fuxi", "huigu"],
  ["loi sai", "sua loi", "khac phuc", "mistake", "error", "correction", "clinic", "错题", "纠错", "错误", "cuoti", "cuowu"],
  ["dau vao", "xep lop", "placement", "diagnostic", "level check", "分级测试", "入学测试", "分班"],
  ["diem so", "ket qua", "cham diem", "score", "grade", "result", "feedback", "分数", "成绩", "结果", "fenshu", "chengji"],

  // 26-40: Language Skills & Pedagogy
  ["nghe", "nghe hieu", "luyen nghe", "listening", "listen", "audio", "comprehension", "听力", "听写", "听懂", "tingli"],
  ["doc", "doc hieu", "bai doc", "reading", "read", "passage", "article", "阅读", "朗读", "文章", "yuedu"],
  ["noi", "giao tiep", "hoi thoai", "dam thoai", "speaking", "speak", "conversation", "dialogue", "oral", "talk", "口语", "会话", "对话", "交流", "说话", "kouyu", "duihua", "jiaoliu"],
  ["viet", "tap viet", "luyen viet", "bai luan", "writing", "write", "composition", "essay", "paragraph", "写作", "作文", "书写", "xiezuo", "shuxie"],
  ["ngu phap", "cau truc", "mau cau", "grammar", "syntax", "structure", "pattern", "tense", "语法", "句型", "结构", "yufa", "juxing"],
  ["tu vung", "tu ngu", "tu moi", "vocabulary", "vocab", "word", "words", "lexicon", "glossary", "phrase", "词汇", "生词", "单词", "词语", "cihui", "shengci", "danci"],
  ["phat am", "ngu am", "am dieu", "thanh dieu", "pronunciation", "phonetics", "ipa", "pinyin", "tone", "tones", "accent", "发音", "语音", "声调", "拼音", "音标", "fayin", "yuyin", "shengdiao", "pinyin"],
  ["viet tay", "chu han", "net chu", "thu tu net", "bo thu", "handwriting", "hanzi", "character", "characters", "stroke", "strokes", "radical", "calligraphy", "手写", "汉字", "笔画", "笔顺", "部首", "书法", "shouxie", "hanzi", "bihua", "bishun"],
  ["go phim", "ban phim", "typing", "keyboard", "input", "ime", "打字", "键盘", "输入法", "dazi"],
  ["dich", "dich thuat", "thong dich", "translate", "translation", "interpret", "翻译", "口译", "笔译", "fanyi"],
  ["thanh ngu", "tuc ngu", "dien co", "idiom", "idioms", "proverb", "slang", "expression", "成语", "熟语", "谚语", "俗语", "chengyu"],
  ["han viet", "tu nguyen", "chiet tu", "sino vietnamese", "etymology", "morpheme", "root", "汉越", "词源", "字源", "词素"],
  ["thuyet trinh", "tranh luan", "hung bien", "presentation", "speech", "debate", "argue", "演讲", "辩论", "表达", "yanjiang"],
  ["nghe nhin", "phu de", "transcript", "caption", "subtitle", "video", "字幕", "视频", "音频", "zimu"],
  ["luyen tap", "thuc hanh", "bai tap", "practice", "exercise", "drill", "training", "练习", "训练", "习题", "lianxi"],

  // 41-60: Food, Drink, Dining & Cooking
  ["do an", "thuc an", "mon an", "am thuc", "an uong", "food", "meal", "dish", "cuisine", "eat", "食物", "美食", "菜", "吃", "饭", "shiwu", "meishi", "chi"],
  ["bua sang", "an sang", "breakfast", "morning meal", "早饭", "早餐", "zaofan", "zaocan"],
  ["bua trua", "an trua", "lunch", "midday meal", "午饭", "午餐", "wufan", "wucan"],
  ["bua toi", "an toi", "dinner", "supper", "晚饭", "晚餐", "wanfan", "wancan"],
  ["do uong", "nuoc uong", "thuc uong", "drink", "beverage", "water", "juice", "饮料", "喝", "水", "果汁", "yinliao", "he", "shui"],
  ["ca phe", "quan ca phe", "coffee", "cafe", "espresso", "latte", "咖啡", "咖啡馆", "kafei"],
  ["tra", "tra dao", "tra xanh", "tea", "green tea", "milk tea", "茶", "绿茶", "奶茶", "cha"],
  ["nha hang", "quan an", "dat ban", "restaurant", "dining", "bistro", "cafe", "餐厅", "饭店", "饭馆", "canting", "fandian"],
  ["thuc don", "goi mon", "hoa don", "menu", "order", "bill", "check", "receipt", "菜单", "点菜", "买单", "账单", "caidan", "diancai"],
  ["trai cay", "hoa qua", "tao", "cam", "chuoi", "fruit", "fruits", "apple", "orange", "banana", "水果", "苹果", "香蕉", "shuiguo"],
  ["rau cu", "rau xanh", "vegetables", "salad", "veggies", "蔬菜", "青菜", "shucai"],
  ["thit", "ca", "hai san", "com", "mi", "banh mi", "meat", "fish", "seafood", "rice", "noodles", "bread", "肉", "鱼", "米饭", "面条", "面包", "mifan", "miantiao"],
  ["nau an", "bep", "cong thuc", "ngon", "cook", "cooking", "kitchen", "recipe", "delicious", "tasty", "做饭", "厨房", "好吃", "美味", "zuofan", "haochi"],
  ["ngot", "chua", "cay", "man", "dang", "sweet", "sour", "spicy", "salty", "bitter", "flavor", "taste", "甜", "酸", "辣", "咸", "苦", "味道"],

  // 61-75: Family, Friends, Home & Daily Routines
  ["gia dinh", "nguoi than", "nha", "family", "parents", "relatives", "household", "家庭", "家人", "亲戚", "jiating", "jiaren"],
  ["bo", "me", "cha me", "ba ma", "father", "mother", "mom", "dad", "parent", "爸爸", "妈妈", "父母", "baba", "mama", "fumu"],
  ["anh", "chi", "em", "con cai", "brother", "sister", "sibling", "son", "daughter", "child", "children", "哥哥", "姐姐", "弟弟", "妹妹", "孩子"],
  ["ban be", "ban", "tinh ban", "dong nghiep", "friend", "friends", "friendship", "buddy", "companion", "朋友", "友谊", "伙伴", "pengyou"],
  ["ket hon", "gia dinh nho", "tinh yeu", "marriage", "wedding", "love", "couple", "husband", "wife", "结婚", "爱情", "丈夫", "妻子"],
  ["moi", "tiec", "gap mat", "invite", "invitation", "party", "gathering", "celebrate", "邀请", "聚会", "派对", "yaoqing"],
  ["nha o", "can ho", "phong tro", "thue nha", "house", "home", "apartment", "flat", "rent", "housing", "room", "房子", "公寓", "租房", "房间", "fangzi", "gongyu"],
  ["noi that", "ban ghe", "giuong", "cua so", "furniture", "table", "chair", "bed", "desk", "window", "家具", "桌子", "椅子", "床"],
  ["thoi quen", "hang ngay", "sinh hoat", "routine", "daily", "habit", "everyday", "wake up", "sleep", "日常", "习惯", "每天", "起床", "睡觉", "richang", "meitian"],
  ["buoi sang", "buoi chieu", "buoi toi", "ban dem", "morning", "afternoon", "evening", "night", "早上", "上午", "下午", "晚上", "夜晚", "zaoshang", "xiawu", "wanshang"],

  // 76-92: Travel, Transport, Directions, Weather
  ["du lich", "chuyen di", "tham quan", "travel", "trip", "tour", "tourism", "vacation", "holiday", "journey", "旅游", "旅行", "观光", "度假", "lvyou", "luyou", "luxing"],
  ["san bay", "chuyen bay", "may bay", "ho chieu", "ve may bay", "airport", "flight", "airline", "airplane", "passport", "boarding", "ticket", "机场", "航班", "飞机", "护照", "机票", "jichang", "feiji", "huzhao"],
  ["khach san", "dat phong", "nhan phong", "hotel", "hostel", "booking", "reservation", "check in", "accommodation", "酒店", "宾馆", "预订", "入住", "jiudian"],
  ["phuong tien", "giao thong", "xe buyt", "tau hoa", "tau dien", "taxi", "xe dap", "transport", "transportation", "traffic", "bus", "train", "subway", "metro", "car", "bicycle", "交通", "公交车", "火车", "地铁", "出租车", "ditie", "huoche"],
  ["chi duong", "ban do", "duong di", "trai", "phai", "thang", "direction", "directions", "map", "route", "left", "right", "straight", "street", "road", "address", "方向", "地图", "左边", "右边", "直走", "地址", "ditu", "fangxiang"],
  ["thanh pho", "thi tran", "nong thon", "dia diem", "city", "town", "countryside", "place", "location", "landmark", "城市", "乡村", "地方", "地点", "chengshi"],
  ["thoi tiet", "khi hau", "nang", "mua", "gio", "tuyet", "nong", "lanh", "weather", "climate", "sunny", "rain", "wind", "snow", "hot", "cold", "warm", "cool", "temperature", "天气", "气候", "晴天", "下雨", "下雪", "热", "冷", "tianqi"],
  ["mua xuan", "mua ha", "mua thu", "mua dong", "season", "seasons", "spring", "summer", "autumn", "fall", "winter", "季节", "春天", "夏天", "秋天", "冬天"],
  ["hanh ly", "vali", "hai quan", "luggage", "baggage", "suitcase", "customs", "visa", "行李", "行李箱", "海关", "签证"],

  // 93-105: Shopping, Money, Numbers, Time, Calendar
  ["mua sam", "cua hang", "sieu thi", "cho", "gia ca", "giam gia", "shopping", "shop", "store", "supermarket", "market", "buy", "sell", "price", "discount", "cheap", "expensive", "购物", "商店", "超市", "买", "卖", "价格", "打折", "gouwu", "chaoshi"],
  ["quan ao", "giay dep", "mau sac", "kich co", "clothes", "clothing", "shirt", "shoes", "color", "size", "fashion", "衣服", "鞋子", "颜色", "尺码", "yifu"],
  ["tien", "tien te", "ngan hang", "thanh toan", "the tin dung", "money", "currency", "cash", "bank", "payment", "pay", "credit card", "wallet", "钱", "货币", "银行", "付款", "支付", "信用卡", "qian", "yinhang"],
  ["tai chinh", "ngan sach", "dau tu", "thue", "ke toan", "finance", "financial", "budget", "invest", "investment", "tax", "accounting", "audit", "金融", "财务", "预算", "投资", "税务", "会计", "jinrong", "touzi"],
  ["so dem", "con so", "toan hoc", "phan tram", "number", "numbers", "count", "counting", "math", "mathematics", "percent", "数字", "计算", "数学", "百分比", "shuzi"],
  ["thoi gian", "dong ho", "gio", "phut", "giay", "bao lau", "time", "clock", "hour", "minute", "second", "duration", "schedule", "appointment", "时间", "几点", "小时", "分钟", "日程", "shijian"],
  ["lich", "ngay", "tuan", "thang", "nam", "hom nay", "ngay mai", "hom qua", "calendar", "date", "day", "week", "month", "year", "today", "tomorrow", "yesterday", "birthday", "日期", "今天", "明天", "昨天", "星期", "生日", "jintian", "mingtian", "riqi"],

  // 106-120: School, University, Work, Office, Business & Email
  ["truong hoc", "lop hoc", "hoc sinh", "sinh vien", "giao vien", "thay co", "bai tap", "school", "classroom", "student", "teacher", "professor", "homework", "study", "learn", "学校", "教室", "学生", "老师", "作业", "学习", "xuexiao", "xuesheng", "laoshi", "xuexi"],
  ["dai hoc", "chuyen nganh", "bang cap", "luan van", "hoc bong", "thu vien", "university", "college", "major", "degree", "diploma", "thesis", "research", "scholarship", "library", "academic", "大学", "专业", "学位", "论文", "奖学金", "图书馆", "学术", "daxue"],
  ["cong viec", "nghe nghiep", "viec lam", "su nghiep", "luong", "work", "job", "career", "profession", "occupation", "salary", "wage", "employment", "工作", "职业", "事业", "工资", "薪水", "gongzuo"],
  ["van phong", "cuoc hop", "dong nghiep", "han chot", "du an", "bao cao", "office", "meeting", "colleague", "coworker", "deadline", "project", "report", "workplace", "办公室", "会议", "同事", "项目", "报告", "bangongshi", "huiyi"],
  ["phong van", "ho so", "tuyen dung", "ung tuyen", "interview", "resume", "cv", "hire", "hiring", "recruitment", "applicant", "面试", "简历", "招聘", "应聘", "mianshi", "jianli"],
  ["kinh doanh", "doanh nghiep", "cong ty", "thuong mai", "dam phan", "hop dong", "business", "company", "enterprise", "commerce", "trade", "negotiation", "contract", "marketing", "sales", "customer", "logistics", "商业", "企业", "公司", "贸易", "谈判", "合同", "市场", "客户", "物流", "shangye", "gongsi", "hetong"],
  ["thu dien tu", "email", "tin nhan", "dien thoai", "thu tu", "email", "mail", "letter", "message", "phone", "call", "correspondence", "电子邮件", "邮件", "短信", "电话", "信", "youjian", "dianhua"],

  // 121-135: Health, Sports, Music, Movies, Hobbies
  ["suc khoe", "co the", "the duc", "tap luyen", "dinh duong", "health", "healthy", "body", "fitness", "exercise", "workout", "nutrition", "wellness", "健康", "身体", "锻炼", "营养", "jiankang"],
  ["bac si", "benh vien", "thuoc", "hieu thuoc", "kham benh", "om", "dau", "doctor", "hospital", "clinic", "medicine", "pharmacy", "sick", "ill", "pain", "symptom", "fever", "医生", "医院", "药", "生病", "感冒", "发烧", "yisheng", "yiyuan"],
  ["the thao", "bong da", "boi loi", "chay bo", "thi dau", "sport", "sports", "football", "soccer", "basketball", "swimming", "running", "tennis", "match", "体育", "运动", "足球", "游泳", "跑步", "比赛", "yundong"],
  ["am nhac", "bai hat", "nhac cu", "nghe thuat", "hoi hoa", "music", "song", "sing", "concert", "instrument", "piano", "guitar", "art", "painting", "音乐", "歌曲", "乐器", "艺术", "画画", "yinyue"],
  ["phim", "dien anh", "rap chieu phim", "tieu thuyet", "so thich", "nhiep anh", "movie", "movies", "film", "cinema", "novel", "hobby", "hobbies", "photography", "game", "电影", "电影院", "小说", "爱好", "摄影", "游戏", "dianying", "aihao"],

  // 136-155: Tech, Computer, AI, Science, Economics, Law, History, Culture, Emotions, Pet
  ["cong nghe", "ky thuat", "ky thuat so", "mang", "dien thoai thong minh", "ung dung", "technology", "tech", "digital", "internet", "web", "smartphone", "app", "mobile", "科技", "技术", "网络", "手机", "应用", "keji", "jishu"],
  ["may tinh", "phan mem", "phan cung", "lap trinh", "du lieu", "thuat toan", "ban dan", "vi mach", "computer", "software", "hardware", "programming", "code", "coding", "data", "algorithm", "semiconductor", "chip", "电脑", "计算机", "软件", "硬件", "编程", "代码", "数据", "算法", "半导体", "芯片", "diannao", "shuju"],
  ["tri tue nhan tao", "ai", "hoc may", "mo hinh ngon ngu", "artificial intelligence", "machine learning", "deep learning", "llm", "neural network", "人工智能", "机器学习", "深度学习", "大模型"],
  ["khoa hoc", "vat ly", "luong tu", "hoa hoc", "sinh hoc", "moi truong", "nang luong", "science", "scientific", "physics", "quantum", "chemistry", "biology", "biomed", "environment", "climate", "energy", "科学", "物理", "量子", "化学", "生物", "环境", "能源", "kexue", "liangzi"],
  ["kinh te", "thi truong", "lam phat", "thuong mai quoc te", "economics", "economy", "market", "inflation", "gdp", "supply", "demand", "经济", "市场", "通胀", "宏观", "微观", "jingji"],
  ["luat", "phap luat", "quyen", "toa an", "quy dinh", "so huu tri tue", "law", "legal", "rights", "court", "regulation", "policy", "compliance", "intellectual property", "patent", "法律", "法规", "权利", "法院", "知识产权", "专利", "falv"],
  ["lich su", "co dai", "trieu dai", "di san", "bao tang", "khao co", "history", "historical", "ancient", "dynasty", "heritage", "museum", "archaeology", "历史", "古代", "朝代", "遗产", "博物馆", "lishi"],
  ["van hoa", "truyen thong", "le hoi", "phong tuc", "nghi thuc", "culture", "cultural", "tradition", "traditional", "festival", "custom", "etiquette", "folklore", "文化", "传统", "节日", "习俗", "礼仪", "wenhua"],
  ["cam xuc", "vui ve", "hanh phuc", "buon", "lo lang", "met moi", "tu hao", "emotion", "emotions", "feeling", "happy", "glad", "joy", "sad", "excited", "nervous", "tired", "proud", "情绪", "感觉", "高兴", "开心", "快乐", "难过", "紧张", "累", "gaoxing", "kaixin"],
  ["thu cung", "dong vat", "ban dong hanh", "cao", "rong", "cu meo", "cho an", "pet", "animal", "animals", "companion", "fox", "dragon", "owl", "feed", "care", "宠物", "动物", "伙伴", "狐狸", "龙", "猫头鹰", "喂养", "chongwu"],
];

export interface NormalizedGroup {
  terms: string[];
  singleLatinSet: Set<string>;
  multiWordLatin: string[];
  cjkTerms: string[];
  paddedShortLatin: string[];
  longPrefixLatin: string[];
  paddedMultiWordLatin: string[];
}

const NORMALIZED_GROUPS: NormalizedGroup[] = CONCEPT_SYNONYM_GROUPS.map((rawGroup) => {
  const seen = new Set<string>();
  const singleLatinSet = new Set<string>();
  const multiWordLatin: string[] = [];
  const cjkTerms: string[] = [];
  for (const raw of rawGroup) {
    const norm = normalizeSearchText(raw);
    if (!norm || seen.has(norm)) continue;
    seen.add(norm);
    if (HAN_SCRIPT_RE.test(norm)) {
      cjkTerms.push(norm);
    } else if (norm.includes(" ")) {
      multiWordLatin.push(norm);
    } else {
      singleLatinSet.add(norm);
    }
  }
  const paddedShortLatin: string[] = [];
  const longPrefixLatin: string[] = [];
  for (const t of singleLatinSet) {
    if (t.length >= 5) {
      longPrefixLatin.push(` ${t}`);
    } else {
      paddedShortLatin.push(` ${t} `);
    }
  }
  const paddedMultiWordLatin = multiWordLatin.map((p) => ` ${p} `);
  return {
    terms: [...seen],
    singleLatinSet,
    multiWordLatin,
    cjkTerms,
    paddedShortLatin,
    longPrefixLatin,
    paddedMultiWordLatin,
  };
});

export interface ExpandedMultilingualQuery {
  rawQuery: string;
  normalizedQuery: string;
  literalTokens: string[];
  matchedGroups: NormalizedGroup[];
  expandedTerms: string[];
}

export interface SearchableDocument {
  primary: string;
  secondary?: string;
  tags?: string[];
}

export interface MultilingualMatchScore {
  score: number;
  strictMatch: boolean;
  matchedGroups: number;
  totalGroups: number;
}

export interface LessonSearchHit {
  lessonId: string;
  courseId: string;
  courseTitle: Record<string, string>;
  courseLanguage: string;
  courseLevel: string;
  title: Record<string, string>;
  skill: Skill;
  level: number;
  minutes: number;
  position: number;
  snippet: string;
  score: number;
  strictMatch: boolean;
}

export interface LessonSearchResponse {
  items: LessonSearchHit[];
  fallbackSuggestions: LessonSearchHit[];
  expandedTerms: string[];
}

export function expandMultilingualQuery(rawQuery: string): ExpandedMultilingualQuery {
  const normalizedQuery = normalizeSearchText(rawQuery);
  if (!normalizedQuery) {
    return {
      rawQuery,
      normalizedQuery: "",
      literalTokens: [],
      matchedGroups: [],
      expandedTerms: [],
    };
  }

  const rawTokens = normalizedQuery.split(" ").filter(Boolean);
  const literalTokens: string[] = [];
  const tokenVariants = new Set<string>();

  for (const tok of rawTokens) {
    literalTokens.push(tok);
    tokenVariants.add(tok);
    for (const v of latinSingularVariants(tok)) {
      tokenVariants.add(v);
    }
    const stripped = stripPinyinToken(tok);
    if (stripped !== tok) {
      tokenVariants.add(stripped);
    }
    if (/^(?:[a-züv]{2,6}[1-5]){2,3}$/i.test(tok)) {
      const joined = tok.replace(/[1-5]/g, "");
      if (joined.length >= 3) tokenVariants.add(joined);
    }
  }

  // Generate spaceless Pinyin bigrams/trigrams (e.g. "ni hao" / "ni3 hao3" -> "nihao")
  const strippedTokens = rawTokens.map(stripPinyinToken);
  for (let i = 0; i < strippedTokens.length; i++) {
    if (i + 1 < strippedTokens.length) {
      const bi = `${strippedTokens[i]!}${strippedTokens[i + 1]!}`;
      if (/^[a-züv]{3,16}$/i.test(bi)) tokenVariants.add(bi);
    }
    if (i + 2 < strippedTokens.length) {
      const tri = `${strippedTokens[i]!}${strippedTokens[i + 1]!}${strippedTokens[i + 2]!}`;
      if (/^[a-züv]{4,24}$/i.test(tri)) tokenVariants.add(tri);
    }
  }

  const strippedPhrase = strippedTokens.join(" ");
  const paddedNorm = ` ${normalizedQuery} `;
  const paddedStripped = ` ${strippedPhrase} `;

  const matchedGroups: NormalizedGroup[] = [];
  const expandedTermSet = new Set<string>(tokenVariants);

  for (const group of NORMALIZED_GROUPS) {
    let hit = false;
    for (const tok of tokenVariants) {
      if (group.singleLatinSet.has(tok) || group.cjkTerms.includes(tok)) {
        hit = true;
        break;
      }
    }
    if (!hit) {
      for (const phrase of group.multiWordLatin) {
        if (paddedNorm.includes(` ${phrase} `) || paddedStripped.includes(` ${phrase} `)) {
          hit = true;
          break;
        }
      }
    }
    if (!hit) {
      for (const cjk of group.cjkTerms) {
        if (cjk.length >= 2 && normalizedQuery.includes(cjk)) {
          hit = true;
          break;
        }
      }
    }
    if (hit) {
      matchedGroups.push(group);
      for (const t of group.terms) expandedTermSet.add(t);
    }
  }

  return {
    rawQuery,
    normalizedQuery,
    literalTokens,
    matchedGroups,
    expandedTerms: [...expandedTermSet].slice(0, 48),
  };
}

export function fieldHasGroup(
  normField: string,
  paddedField: string,
  group: NormalizedGroup,
): boolean {
  if (!normField) return false;
  for (let i = 0; i < group.paddedShortLatin.length; i++) {
    if (paddedField.includes(group.paddedShortLatin[i]!)) return true;
  }
  for (let i = 0; i < group.longPrefixLatin.length; i++) {
    if (paddedField.includes(group.longPrefixLatin[i]!)) return true;
  }
  for (let i = 0; i < group.paddedMultiWordLatin.length; i++) {
    if (paddedField.includes(group.paddedMultiWordLatin[i]!)) return true;
  }
  for (let i = 0; i < group.cjkTerms.length; i++) {
    if (normField.includes(group.cjkTerms[i]!)) return true;
  }
  return false;
}

function fieldHasToken(
  normField: string,
  paddedField: string,
  token: string,
): "exact" | "prefix" | false {
  if (!normField) return false;
  if (HAN_SCRIPT_RE.test(token)) {
    return normField.includes(token) ? "exact" : false;
  }
  if (paddedField.includes(` ${token} `)) return "exact";
  const stripped = stripPinyinToken(token);
  if (stripped !== token && paddedField.includes(` ${stripped} `)) return "exact";
  const singulars = latinSingularVariants(token);
  for (let i = 0; i < singulars.length; i++) {
    if (paddedField.includes(` ${singulars[i]!} `)) return "exact";
  }
  if (token.length >= 3) {
    if (paddedField.includes(token)) return "prefix";
    for (let i = 0; i < singulars.length; i++) {
      const v = singulars[i]!;
      if (v.length >= 3 && paddedField.includes(` ${v}`)) return "prefix";
    }
  }
  return false;
}

export function scoreMultilingualMatch(
  query: string | ExpandedMultilingualQuery,
  doc: SearchableDocument,
  preNormalized = false,
  precomputedGroupBits?: readonly number[],
): MultilingualMatchScore {
  const expanded =
    typeof query === "string" ? expandMultilingualQuery(query) : query;
  if (!expanded.normalizedQuery) {
    return { score: 0, strictMatch: false, matchedGroups: 0, totalGroups: 0 };
  }

  const primaryNorm = preNormalized
    ? doc.primary
    : normalizeSearchText(doc.primary);
  const secondaryNorm = doc.secondary
    ? preNormalized
      ? doc.secondary
      : normalizeSearchText(doc.secondary)
    : "";
  const tagsNorm = doc.tags?.length
    ? preNormalized
      ? doc.tags.filter(Boolean).join(" ").trim()
      : doc.tags.map(normalizeSearchText).filter(Boolean).join(" ")
    : "";

  const primaryPadded = primaryNorm ? ` ${primaryNorm} ` : "";
  const secondaryPadded = secondaryNorm ? ` ${secondaryNorm} ` : "";
  const tagsPadded = tagsNorm ? ` ${tagsNorm} ` : "";

  let score = 0;

  // 1. Exact phrase boost
  if (primaryPadded.includes(` ${expanded.normalizedQuery} `)) {
    score += 120;
  } else if (
    secondaryPadded.includes(` ${expanded.normalizedQuery} `) ||
    tagsPadded.includes(` ${expanded.normalizedQuery} `)
  ) {
    score += 60;
  }

  // 2. Literal token matches
  let literalMatchedCount = 0;
  for (const tok of expanded.literalTokens) {
    const pHit = fieldHasToken(primaryNorm, primaryPadded, tok);
    const tHit = fieldHasToken(tagsNorm, tagsPadded, tok);
    const sHit = fieldHasToken(secondaryNorm, secondaryPadded, tok);
    if (pHit === "exact") score += 26;
    else if (pHit === "prefix") score += 14;
    if (tHit === "exact") score += 16;
    else if (tHit === "prefix") score += 8;
    if (sHit === "exact") score += 12;
    else if (sHit === "prefix") score += 6;
    if (pHit || tHit || sHit) literalMatchedCount++;
  }

  // 3. Cross-lingual concept group matches
  let matchedGroups = 0;
  for (let g = 0; g < expanded.matchedGroups.length; g++) {
    const group = expanded.matchedGroups[g]!;
    let pConcept: boolean;
    let tConcept: boolean;
    let sConcept: boolean;
    if (precomputedGroupBits !== undefined) {
      const bits = precomputedGroupBits[g] ?? 0;
      pConcept = (bits & 1) !== 0;
      tConcept = (bits & 2) !== 0;
      sConcept = (bits & 4) !== 0;
    } else {
      pConcept = fieldHasGroup(primaryNorm, primaryPadded, group);
      tConcept = fieldHasGroup(tagsNorm, tagsPadded, group);
      sConcept = fieldHasGroup(secondaryNorm, secondaryPadded, group);
    }
    if (pConcept) score += 42;
    if (tConcept) score += 26;
    if (sConcept) score += 20;
    if (pConcept || tConcept || sConcept) matchedGroups++;
  }

  const totalGroups = expanded.matchedGroups.length;
  const allGroupsMatched = totalGroups > 0 && matchedGroups === totalGroups;
  const allLiteralsMatched =
    expanded.literalTokens.length > 0 &&
    literalMatchedCount === expanded.literalTokens.length;
  const strictMatch = allLiteralsMatched || allGroupsMatched;

  if (strictMatch && score > 0) {
    score += 50;
  }

  return { score, strictMatch, matchedGroups, totalGroups };
}
