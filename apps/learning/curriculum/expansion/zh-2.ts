import { choice as c, typing as t } from "../en-a1.js";
import {
  buildChineseCandidate,
  chinesePoint as p,
  type ChineseCandidate,
} from "./chinese-candidate.js";

const drafts: ChineseCandidate[] = [
  {
    title: [
      "Đến muộn và giải thích lý do",
      "Explaining a late arrival",
      "迟到后说明原因",
    ],
    text: "今天安上课迟到了十分钟。她平时八点出门，坐二十分钟的公交车到学校。今天车在路上停了，司机说前面修路，要多等一会儿。安马上给老师发消息，说明自己已经出门，不是起床晚。到教室后，她先说对不起，再简单说明原因。老师让她坐下，课后把开始的练习补上。安向小林借了笔记，问刚才学了什么。她决定明天早点出门，也先看看路上的消息。安对小林说：谢谢你帮我，下次我也会帮你。",
    vi: "Hôm nay An đến lớp muộn mười phút. Bình thường bạn ra lúc tám giờ, đi xe buýt hai mươi phút. Xe hôm nay dừng vì sửa đường phía trước, phải chờ thêm. An nhắn ngay cô rằng mình đã đi chứ không dậy trễ. Vào lớp bạn xin lỗi rồi giải thích ngắn. Cô cho ngồi, nhắc bù bài đầu sau giờ. An mượn vở Lâm, hỏi vừa học gì, quyết mai đi sớm và xem tin đường trước. Bạn cảm ơn, hẹn lần tới giúp lại Lâm.",
    en: "An is ten minutes late for class today. Usually An leaves at eight and takes a twenty-minute bus ride. Today the bus stops because of roadworks ahead and has to wait. An immediately messages the teacher to explain that the journey had already begun and that getting up late was not the reason. In class, An apologizes and briefly gives the reason. The teacher invites An to sit and make up the opening exercise afterwards. An borrows Lin's notes, asks what was covered and decides to leave earlier and check travel updates tomorrow. An thanks Lin and offers help in return next time.",
    objectives: [
      [
        "Xin lỗi, nêu lý do và nói cách bù phần học bị lỡ.",
        "Apologize, give a reason and explain how to catch up on missed work.",
        "道歉、说明原因并说怎样补上漏学内容。",
      ],
      [
        "Dùng 因为、所以 nối nguyên nhân với kết quả trong câu.",
        "Use 因为 and 所以 to link cause and result in a sentence.",
        "用因为、所以连接原因与结果。",
      ],
    ],
    points: [
      p(
        ["Vì và nên", "Because and so", "因为与所以"],
        [
          "因为修路 nêu lý do xe dừng; 所以我迟到了 nêu kết quả. Trong câu tiếng Trung có thể dùng cặp này, nhưng đừng đổi nguyên nhân thành 起床晚 khi nguồn đã phủ định.",
          "因为修路 gives the reason; 所以我迟到了 the result. Chinese can pair them, but do not replace the stated reason with oversleeping when the passage rejects it.",
          "因为修路说原因，所以我迟到了说结果。中文可成对使用，别把已否定的起床晚当原因。",
        ],
        [
          [
            "因为修路，所以车停了。",
            "yīn wèi xiū lù suǒ yǐ chē tíng le",
            "vì sửa đường nên xe dừng",
            "The bus stopped because of roadworks",
          ],
          [
            "我不是起床晚。",
            "wǒ bù shì qǐ chuáng wǎn",
            "tôi không phải dậy trễ",
            "It was not that I got up late",
          ],
        ],
      ),
      p(
        ["Nói lý do và bù việc", "Explain and catch up", "说明后补上"],
        [
          "Xin lỗi rồi giải thích ngắn, sau đó nói sẽ học bù. 课后 khác giờ đang học; 补上 là làm cho phần đã thiếu được đủ.",
          "Apologize and explain briefly, then say how you will catch up. 课后 is after class; 补上 means making up what was missed.",
          "先道歉再简要说明，并说补学办法。课后是下课以后，补上使漏掉的部分补齐。",
        ],
        [
          [
            "对不起，我迟到了。",
            "duì bù qǐ wǒ chí dào le",
            "xin lỗi, tôi đến muộn",
            "Sorry, I am late",
          ],
          [
            "我课后把练习补上。",
            "wǒ kè hòu bǎ liàn xí bǔ shàng",
            "tôi sẽ bù bài sau giờ",
            "I will make up the exercise after class",
          ],
        ],
      ),
    ],
    vocabulary: [
      ["迟到", "chí dào", "đến muộn", "arrive late", "到达晚于规定时间"],
      ["平时", "píng shí", "thường ngày", "usually", "一般的时候"],
      ["分钟", "fēn zhōng", "phút", "minute", "时间单位"],
      ["公交车", "gōng jiāo chē", "xe buýt", "bus", "公共汽车"],
      ["司机", "sī jī", "tài xế", "driver", "驾驶车辆的人"],
      ["修路", "xiū lù", "sửa đường", "roadworks", "修理道路"],
      ["马上", "mǎ shàng", "ngay lập tức", "immediately", "立刻"],
      ["说明", "shuō míng", "giải thích", "explain", "说清情况"],
      ["原因", "yuán yīn", "nguyên nhân", "reason", "事情发生的理由"],
      ["课后", "kè hòu", "sau giờ học", "after class", "下课以后"],
      ["补上", "bǔ shàng", "bù phần thiếu", "make up", "把缺少的补齐"],
      ["笔记", "bǐ jì", "ghi chép bài", "notes", "记录学习内容的文字"],
      ["因为", "yīn wèi", "bởi vì", "because", "引出原因"],
      ["所以", "suǒ yǐ", "cho nên", "so", "引出结果"],
    ],
    questions: [
      c(
        "安今天迟到了多久？",
        ["十分钟", "二十分钟", "一个小时", "没有迟到"],
        0,
        "十分钟是迟到时间，二十分钟是平时车程。",
      ),
      c(
        "她平时坐车到学校要多久？",
        ["二十分钟", "十分钟", "四十分钟", "五分钟"],
        0,
        "开头明确平时二十分钟。",
      ),
      {
        ...c(
          "听课文，今天车为什么停？",
          ["前面修路", "安起床晚", "老师没有来", "司机去上课"],
          0,
          "司机说明前面修路，要多等。",
        ),
        skill: "listening",
      },
      c(
        "安在路上先做什么？",
        ["给老师发消息", "借小林的笔记", "回去睡觉", "补完课堂练习"],
        0,
        "到教室前她就发消息说明。",
      ),
      c(
        "老师让安什么时候补练习？",
        ["课后", "明年", "上课以前已经补完", "放弃不补"],
        0,
        "老师说课后把开始的练习补上。",
      ),
      c(
        "安向谁借笔记？",
        ["小林", "司机", "王明", "食堂阿姨"],
        0,
        "她向小林借笔记并问刚才学什么。",
      ),
      t(
        "补全表示事情为什么发生的词：原___。只写一个汉字。",
        "因",
        "原因表示事情发生的理由。",
      ),
    ],
    sound: [
      "因为修路，所以我迟到了十分钟。",
      "yīn wèi xiū lù suǒ yǐ wǒ chí dào le shí fēn zhōng",
      [
        "Ngắt giữa nguyên nhân và kết quả. Phân biệt 迟 chí với 此 cǐ; chú giải thanh gốc giúp nhận chữ, khi nói theo cụm hãy nghe mẫu.",
        "Pause between cause and result. Distinguish 迟 chí from 此 cǐ; citation annotations identify the words while the model supplies connected phrasing.",
        "原因和结果之间停顿，分清迟chí与此cǐ；注音保留本调，连读按意群跟范例。",
      ],
    ],
    write: ["sentence", ["因为修路，所以我迟到了。", "我课后再补练习。"]],
    speak: [
      [
        "Xin lỗi vì trễ, nêu giờ thường lệ, lý do hôm nay và cách bù bài.",
        "Apologize, give the usual journey, today's reason and a catch-up plan.",
        "道歉，说平时路程、今天原因和补学办法。",
      ],
      "对不起，我今天迟到了十分钟。我平时八点出门，坐二十分钟的公交车。今天因为修路，车在路上停了。我课后会借笔记，把开始的练习补上。",
    ],
    review: [
      "Nhớ số chỉ trễ và số chỉ đường đi, rồi nói lại lý do bằng 因为、所以.",
      "Recall delay versus travel time, then restate the reason with 因为 and 所以.",
      "分清迟到与车程时间，再用因为、所以说明原因。",
    ],
  },
  {
    title: [
      "Nêu vấn đề phòng và xin đổi",
      "Describing a room problem and requesting a change",
      "说明房间问题并请求换房",
    ],
    primarySkill: "listening",
    text: "安住进旅馆后，发现窗户有问题，不能关好，外面的车声很大。她先拍下窗户的问题，再给前台打电话，说自己晚上需要休息，想换一个安静的房间。前台请她等五分钟，先查一下有没有空房。工作人员到房间看了窗户，后来找到同一层的一间空房。安先去看看，确认窗户能关、声音小一些，再拿新钥匙搬行李。她最后把旧钥匙还给前台，并问早餐在哪里。",
    vi: "Sau khi vào khách sạn, An thấy cửa sổ có vấn đề, không đóng kín được, xe ngoài ồn. Bạn chụp vấn đề rồi gọi lễ tân, nói tối cần nghỉ và muốn phòng yên. Lễ tân nhờ đợi năm phút để xem phòng trống. Nhân viên tới kiểm cửa rồi tìm phòng trống cùng tầng. An xem trước, xác nhận đóng cửa được, tiếng nhỏ hơn, rồi nhận chìa mới chuyển hành lý. Cuối cùng trả chìa cũ cho lễ tân, hỏi nơi ăn sáng.",
    en: "After checking into a hotel, An finds a window problem: it cannot close properly, and traffic outside is loud. An photographs the problem and calls reception, explaining the need to rest at night and requesting a quiet room. Reception asks for five minutes to check availability. A staff member examines the window and finds a vacant room on the same floor. An looks first, checks that the window closes and the noise is lower, then takes the new key and moves the luggage. Finally, An returns the old key and asks where breakfast is served.",
    objectives: [
      [
        "Nêu hiện tượng cụ thể và xin phương án bằng 能…吗.",
        "Describe an observed problem and request an option with 能…吗.",
        "说明具体现象，用能……吗请求方案。",
      ],
      [
        "Kiểm phòng thay thế trước khi chuyển và kể đúng các bước.",
        "Check the alternative room before moving and retell the sequence.",
        "搬之前查看新房，并按顺序复述。",
      ],
    ],
    points: [
      p(
        ["Vấn đề và yêu cầu", "Problem and request", "问题与请求"],
        [
          "窗户不能关好 mô tả điều quan sát; 想换房间 là yêu cầu. Nói lý do nghỉ và hỏi khả năng thay vì tự khẳng định phòng mới đã sẵn.",
          "窗户不能关好 describes the observed problem; 想换房间 requests a change. State the need and ask availability rather than assume a new room is ready.",
          "窗户不能关好说现象，想换房间说请求。说明休息需要并询问，别把新房当已确认。",
        ],
        [
          [
            "窗户不能关好，外面很吵。",
            "chuāng hu bù néng guān hǎo wài miàn hěn chǎo",
            "cửa sổ không đóng kín, ngoài rất ồn",
            "The window will not close properly, and it is noisy outside",
          ],
          [
            "能换一个安静的房间吗？",
            "néng huàn yī gè ān jìng de fáng jiān ma",
            "có thể đổi một phòng yên hơn không?",
            "Could I change to a quiet room?",
          ],
        ],
      ),
      p(
        [
          "先…再… giữ trình tự",
          "先…再… preserves sequence",
          "先……再……保持顺序",
        ],
        [
          "先去看 rồi mới nhận chìa chuyển đồ. 还给 ở đây là trả lại, 还 đọc huán; khác 还差 hái đã học khi đếm đồ.",
          "Look first, then take the key and move. 还给 means return, with 还 pronounced huán, unlike hái in 还差.",
          "先去看，再拿钥匙搬行李。还给是归还，还读huán，不是还差的hái。",
        ],
        [
          [
            "我先看看，再搬行李。",
            "wǒ xiān kàn kan zài bān xíng li",
            "tôi xem trước rồi chuyển hành lý",
            "I will look first, then move my luggage",
          ],
          [
            "我把旧钥匙还给前台。",
            "wǒ bǎ jiù yào shi huán gěi qián tái",
            "tôi trả chìa cũ cho lễ tân",
            "I return the old key to reception",
          ],
        ],
      ),
    ],
    vocabulary: [
      ["旅馆", "lǚ guǎn", "khách sạn nhỏ", "hotel", "供旅客住宿的地方"],
      ["窗户", "chuāng hu", "cửa sổ", "window", "房间通光通气的开口"],
      ["关", "guān", "đóng", "close", "使门窗合上"],
      ["前台", "qián tái", "lễ tân", "reception", "接待旅客的地方"],
      ["换", "huàn", "đổi", "change", "用另一个替换"],
      ["安静", "ān jìng", "yên tĩnh", "quiet", "声音不大"],
      ["空房", "kōng fáng", "phòng trống", "vacant room", "还没有人入住的房间"],
      ["同一层", "tóng yī céng", "cùng một tầng", "same floor", "相同楼层"],
      ["钥匙", "yào shi", "chìa khóa", "key", "开锁的工具"],
      ["行李", "xíng li", "hành lý", "luggage", "出行携带的物品"],
      ["确认", "què rèn", "xác nhận", "confirm", "核实后认可"],
      ["还给", "huán gěi", "trả lại cho", "return to", "把东西归还对方"],
    ],
    questions: [
      c(
        "安的房间有什么问题？",
        [
          "窗户不能关好，车声很大",
          "没有床和灯",
          "早餐在房间里",
          "行李已经丢了",
        ],
        0,
        "她具体描述窗户和外面的声音。",
      ),
      c(
        "她为什么想换安静的房间？",
        ["晚上需要休息", "想离开学校", "要给前台上课", "要买新钥匙"],
        0,
        "她说明夜间休息的需要。",
      ),
      {
        ...c(
          "听课文，前台请她等多久查空房？",
          ["五分钟", "十分钟", "半天", "第二年"],
          0,
          "五分钟是查询等待，不是已经完成换房的承诺。",
        ),
        skill: "listening",
      },
      c(
        "后来找到的房间在哪里？",
        ["同一层", "另一座楼", "图书馆楼上", "公园旁边"],
        0,
        "工作人员找到同层空房。",
      ),
      c(
        "安搬行李以前先做什么？",
        [
          "看房并检查窗户和声音",
          "马上把旧钥匙扔掉",
          "先睡一晚",
          "再订另一家旅馆",
        ],
        0,
        "她确认条件后再拿新钥匙搬。",
      ),
      c(
        "最后旧钥匙怎么办？",
        ["还给前台", "交给小林保管", "放进公园", "留在新房不说"],
        0,
        "结尾明确归还旧钥匙。",
      ),
      t(
        "补全请求中表示没有大声音的词：安___。只写汉字。",
        "静",
        "安静表示环境声音小，适合休息。",
      ),
    ],
    sound: [
      "窗户不能关好，外面很吵。",
      "chuāng hu bù néng guān hǎo wài miàn hěn chǎo",
      [
        "Ngắt giữa hiện tượng và tiếng ồn. 很吵 là cặp thanh ba, âm đầu đổi khi nối; trong 窗户, 户 đọc nhẹ ở mẫu này.",
        "Pause between the window problem and the noise. 很吵 is a third-tone pair; 户 in 窗户 is neutral in this model.",
        "窗户问题与噪声之间停顿；很吵前一个三声连读变调，本范例窗户的户读轻声。",
      ],
    ],
    write: ["sentence", ["能换一个安静的房间吗？", "我先看看，再搬行李。"]],
    speak: [
      [
        "Gọi lễ tân nêu vấn đề, xin đổi và nói sẽ kiểm phòng trước.",
        "Call reception, describe the problem, request a change and say you will check first.",
        "给前台打电话说明问题，请换房并说先查看。",
      ],
      "你好，我房间的窗户不能关好，外面的车声很大。我晚上需要休息，能换一个安静的房间吗？如果有空房，我想先去看看，再拿钥匙搬行李。",
    ],
    review: [
      "Nhớ vấn đề, yêu cầu và bước kiểm trước khi chuyển, phân biệt 还 hai cách đọc.",
      "Recall the problem, request and pre-move check, distinguishing the two readings of 还.",
      "回想问题、请求和搬前检查，并分清还的两种读音。",
    ],
  },
  {
    title: [
      "So hai đường đi cả thời gian đi bộ",
      "Comparing routes including the walk",
      "比较路线时算上步行",
    ],
    text: "周六，安要去文化馆听讲座。地图上有两条路线：坐公交车三十分钟，下车再走五分钟；坐地铁二十分钟，但要走十五分钟。算上走路，两条路线都是三十五分钟。小林说地铁快，安提醒他还要算走路的时间。今天安带着一个大包，不想走太久，所以选公交车。她提前查好车站，约小林在车站见。小林同意先等公交，还把车站名字写在手机里。安说：到站以后，我们再给老师发消息。",
    vi: "Thứ bảy, An đến nhà văn hóa nghe nói chuyện. Bản đồ có hai đường: xe buýt ba mươi phút rồi đi bộ năm; tàu điện hai mươi nhưng đi bộ mười lăm. Cộng đi bộ đều ba mươi lăm. Lâm nói tàu nhanh, An nhắc phải tính cả đi bộ. Mang túi lớn, không muốn đi bộ lâu nên An chọn buýt, tra bến trước và hẹn Lâm tại đó. Lâm đồng ý, lưu tên bến vào điện thoại. An nói đến nơi sẽ báo cô.",
    en: "On Saturday, An is going to a talk at the cultural centre. The map offers two routes: a thirty-minute bus ride and five-minute walk, or twenty minutes by metro with a fifteen-minute walk. Including walking, both take thirty-five minutes. Lin calls the metro faster, but An points out the walking time. Carrying a large bag, An chooses the bus to avoid the longer walk, checks the stop and arranges to meet Lin there. Lin agrees and saves the stop name. An says they will message the teacher after arriving.",
    objectives: [
      [
        "So tổng thời gian, không chỉ quãng đi xe.",
        "Compare total journey time rather than the vehicle portion alone.",
        "比较总时间，不只看车程。",
      ],
      [
        "Nêu lựa chọn theo thời gian đi bộ và đồ đang mang.",
        "Explain a route choice using walking time and the bag being carried.",
        "按步行时间和随身物品说明路线选择。",
      ],
    ],
    points: [
      p(
        [
          "算上 đưa phần còn lại vào",
          "算上 includes the remaining part",
          "算上纳入其余部分",
        ],
        [
          "Xe nhanh hơn mười phút nhưng đi bộ lâu hơn mười, nên tổng bằng nhau. 算上走路 nghĩa tính cả đi bộ, không trừ nó.",
          "The metro ride saves ten minutes but adds ten walking minutes, leaving equal totals. 算上走路 means including the walk, not subtracting it.",
          "地铁车程少十分钟，步行却多十分钟，总数相同。算上走路是加上，不是减去。",
        ],
        [
          [
            "算上走路，一共三十五分钟。",
            "suàn shàng zǒu lù yī gòng sān shí wǔ fēn zhōng",
            "tính cả đi bộ, tổng ba mươi lăm phút",
            "Including the walk, the total is thirty-five minutes",
          ],
          [
            "地铁车程短，但走路时间长。",
            "dì tiě chē chéng duǎn dàn zǒu lù shí jiān cháng",
            "tàu đi ngắn nhưng phải đi bộ lâu",
            "The metro ride is shorter, but the walk is longer",
          ],
        ],
      ),
      p(
        [
          "Đúng nhu cầu, không chỉ nhanh",
          "Fit the need, not just speed",
          "按需要而不只按快慢",
        ],
        [
          "An mang túi lớn nên coi trọng đi bộ ít. 两条路线一样久 không có nghĩa mọi đặc điểm đều giống.",
          "An values less walking because of the large bag. Equal total times do not make all route features identical.",
          "安带大包，重视少走路。两条路线一样久不代表所有特点相同。",
        ],
        [
          [
            "我带着大包，不想走太久。",
            "wǒ dài zhe dà bāo bù xiǎng zǒu tài jiǔ",
            "tôi mang túi lớn, không muốn đi bộ lâu",
            "I am carrying a large bag and do not want a long walk",
          ],
          [
            "所以我选公交车。",
            "suǒ yǐ wǒ xuǎn gōng jiāo chē",
            "nên tôi chọn xe buýt",
            "So I choose the bus",
          ],
        ],
      ),
    ],
    vocabulary: [
      [
        "文化馆",
        "wén huà guǎn",
        "nhà văn hóa",
        "cultural centre",
        "开展文化活动的地方",
      ],
      ["讲座", "jiǎng zuò", "buổi nói chuyện", "talk", "介绍知识的活动"],
      ["地图", "dì tú", "bản đồ", "map", "表示地点和路线的图"],
      ["路线", "lù xiàn", "tuyến đường", "route", "到目的地的走法"],
      ["地铁", "dì tiě", "tàu điện ngầm", "metro", "城市轨道交通"],
      ["下车", "xià chē", "xuống xe", "get off", "离开车辆"],
      ["车程", "chē chéng", "thời gian đi xe", "ride duration", "乘车所需时间"],
      [
        "算上",
        "suàn shàng",
        "tính cả",
        "include in the calculation",
        "计算时包括",
      ],
      ["提前", "tí qián", "làm trước", "in advance", "在原来时间前"],
      ["车站", "chē zhàn", "bến, ga", "stop; station", "乘车上下的地点"],
      ["同意", "tóng yì", "đồng ý", "agree", "接受对方意见"],
      ["选择", "xuǎn zé", "lựa chọn", "choose", "从不同选项中选定"],
    ],
    questions: [
      c(
        "安要去文化馆做什么？",
        ["听讲座", "搬行李", "换房间", "买电影票"],
        0,
        "目的地和活动都在开头。",
      ),
      c(
        "坐公交后还要走多久？",
        ["五分钟", "十五分钟", "三十分钟", "不需要走"],
        0,
        "公交三十分钟加步行五分钟。",
      ),
      {
        ...c(
          "听课文，地铁后的步行时间是多少？",
          ["十五分钟", "五分钟", "二十分钟", "五十分钟"],
          0,
          "地铁车程二十，步行十五。",
        ),
        skill: "listening",
      },
      c(
        "算上走路，哪条路线用时更短？",
        [
          "两条一样，都是三十五分钟",
          "地铁只要二十分钟",
          "公交只要三十分钟",
          "地铁要五十分钟",
        ],
        0,
        "要比较相同范围的总时间。",
      ),
      c(
        "安为什么选公交？",
        ["带着大包，想少走路", "地铁已经停运", "没有地图", "文化馆不让坐地铁"],
        0,
        "她根据需要选择步行少的方案。",
      ),
      c(
        "安和小林约在哪里见？",
        ["车站", "电影院里面", "新房间", "讲座结束后才见"],
        0,
        "她提前查好车站并约在那里见。",
      ),
      t(
        "补全两条路线总用时的最后一个数字：三十___分钟。只写汉字。",
        "五",
        "三十加五为三十五。",
      ),
    ],
    sound: [
      "地铁二十分钟，还要走十五分钟。",
      "dì tiě èr shí fēn zhōng hái yào zǒu shí wǔ fēn zhōng",
      [
        "Ngắt trước 还要 để nghe phần cần cộng; giữ số liền với 分钟, không đảo 十五 và 五十.",
        "Pause before 还要 to expose the extra part; keep numbers with 分钟 and distinguish 十五 from 五十.",
        "还要前停顿，听清额外部分；数词与分钟连读，分清十五和五十。",
      ],
    ],
    write: [
      "sentence",
      ["算上走路，一共三十五分钟。", "我带着大包，想少走路。"],
    ],
    speak: [
      [
        "So hai đường theo tổng thời gian và giải thích vì sao chọn buýt.",
        "Compare both total times and explain the bus choice.",
        "比较两条路总时间，并说明为什么选公交。",
      ],
      "坐公交车三十分钟，再走五分钟；坐地铁二十分钟，还要走十五分钟。一共都是三十五分钟。我带着大包，想少走路，所以选公交车。",
    ],
    review: [
      "Nhớ phần thời gian phải cộng và tiêu chí khiến hai đường bằng giờ vẫn khác giá trị.",
      "Recall the part to add and the criterion making equal-time routes different choices.",
      "回想要加的时间，以及总时相同仍会选择不同路线的原因。",
    ],
  },
  {
    title: [
      "Mời bạn và cùng đổi giờ",
      "Inviting a friend and revising the time",
      "邀请朋友并商量改时间",
    ],
    text: "安想星期五晚上七点请小林看电影。小林说那天七点还在上班，八点才下班。安问：那改成八点半，可以吗？小林说，从公司到电影院要四十分钟，八点半太早。两人看了电影时间，选九点的一场，约八点五十分在门口见。安问他能不能先吃饭。小林说下班后在路上买点面包就好。安把新时间写进手机，给小林发了确认消息。原来七点的邀请改了，地点不变，两人都记住九点开场。",
    vi: "An muốn mời Lâm xem phim tối thứ sáu bảy giờ. Lâm còn làm khi đó, tám giờ mới tan. An hỏi đổi tám rưỡi được không; từ công ty đến rạp mất bốn mươi phút, nên quá sớm. Hai bạn chọn suất chín giờ và gặp cửa rạp lúc 8:50. An hỏi ăn trước được không; Lâm sẽ mua bánh mì trên đường sau tan làm. An lưu giờ mới và nhắn xác nhận. Lời mời bảy giờ đã đổi, nơi giữ nguyên, cả hai nhớ phim mở chín giờ.",
    en: "An wants to invite Lin to a film at seven on Friday evening. Lin is still at work then and finishes at eight. An suggests eight thirty, but the trip from the office to the cinema takes forty minutes, so that is too early. They choose the nine o'clock showing and meet at the entrance at eight fifty. An asks about eating beforehand; Lin will buy bread on the way after work. An saves the new time and sends confirmation. The original seven o'clock invitation changes, the place stays the same and both remember the nine o'clock start.",
    objectives: [
      [
        "Đề xuất giờ mới sau khi nghe lịch và thời gian di chuyển.",
        "Propose a revised time after considering work and travel.",
        "结合工作和路程时间提新约定。",
      ],
      [
        "Phân biệt giờ gặp với giờ bắt đầu hoạt động.",
        "Distinguish meeting time from the activity's start.",
        "分清见面时间与活动开始时间。",
      ],
    ],
    points: [
      p(
        [
          "才 nêu mốc muộn hơn mong",
          "才 locates the later boundary",
          "才说明较晚的界限",
        ],
        [
          "八点才下班 nghĩa phải đến tám giờ mới xong việc; không thể coi bảy giờ đã rảnh. Cộng đường đi trước khi chọn phim.",
          "八点才下班 means work does not finish until eight. Do not treat seven as free time; include travel before choosing a showing.",
          "八点才下班是到八点才结束，不能当七点已空闲。选场次前算路程。",
        ],
        [
          [
            "我八点才下班。",
            "wǒ bā diǎn cái xià bān",
            "tôi tám giờ mới tan làm",
            "I do not finish until eight",
          ],
          [
            "到电影院还要四十分钟。",
            "dào diàn yǐng yuàn hái yào sì shí fēn zhōng",
            "đến rạp còn mất bốn mươi phút",
            "It takes another forty minutes to reach the cinema",
          ],
        ],
      ),
      p(
        [
          "改成 và xác nhận hai mốc",
          "改成 and confirmation of two times",
          "改成与两个时刻的确认",
        ],
        [
          "Đề xuất tám rưỡi bị loại, không phải mọi giờ nói trong đoạn đều đã chốt. Chốt gặp 8:50 và chiếu 9:00, ghi cả hai để không nhầm.",
          "Eight thirty is rejected, so not every mentioned time is agreed. The final arrangement is an eight-fifty meeting and nine-o'clock film; preserve both.",
          "八点半是被否方案，不是出现的时刻都已定。最终八点五十分见、九点开场，两者都记。",
        ],
        [
          [
            "那改成九点的一场。",
            "nà gǎi chéng jiǔ diǎn de yī chǎng",
            "vậy đổi suất chín giờ",
            "Then change to the nine-o'clock showing",
          ],
          [
            "八点五十分在门口见。",
            "bā diǎn wǔ shí fēn zài mén kǒu jiàn",
            "8:50 gặp cửa rạp",
            "Meet at the entrance at eight fifty",
          ],
        ],
      ),
    ],
    vocabulary: [
      ["邀请", "yāo qǐng", "mời", "invite", "请别人参加"],
      ["星期五", "xīng qī wǔ", "thứ sáu", "Friday", "星期五这一天"],
      ["晚上", "wǎn shàng", "buổi tối", "evening", "太阳落后的一段时间"],
      ["电影", "diàn yǐng", "phim", "film", "在银幕上观看的作品"],
      ["下班", "xià bān", "tan làm", "finish work", "工作结束"],
      ["公司", "gōng sī", "công ty", "company", "工作的机构"],
      ["电影院", "diàn yǐng yuàn", "rạp phim", "cinema", "看电影的地方"],
      ["改成", "gǎi chéng", "đổi thành", "change to", "变为另一个安排"],
      ["场", "chǎng", "suất, buổi", "showing", "演出电影等的量词"],
      ["面包", "miàn bāo", "bánh mì", "bread", "一种面食"],
      ["确认", "què rèn", "xác nhận", "confirm", "核对安排"],
      ["开场", "kāi chǎng", "bắt đầu buổi diễn", "start a showing", "活动开始"],
    ],
    questions: [
      c(
        "安最初邀请几点看电影？",
        ["晚上七点", "晚上八点", "晚上九点", "上午七点"],
        0,
        "七点是最初邀请，不是最后选定。",
      ),
      c(
        "小林几点下班？",
        ["八点", "七点", "八点半", "九点"],
        0,
        "他八点才下班。",
      ),
      {
        ...c(
          "听课文，从公司到电影院要多久？",
          ["四十分钟", "二十分钟", "十分钟", "五分钟"],
          0,
          "路程四十分钟使八点半太早。",
        ),
        skill: "listening",
      },
      c(
        "为什么八点半不合适？",
        [
          "下班后四十分钟路程还没走完",
          "小林七点就下班",
          "电影只在早上放",
          "地点已经改成公园",
        ],
        0,
        "八点下班加四十分钟，八点半来不及。",
      ),
      c(
        "最后选的电影几点开场？",
        ["九点", "八点五十分", "八点半", "七点"],
        0,
        "八点五十分是见面，九点是开场。",
      ),
      c(
        "他们约几点在门口见？",
        ["八点五十分", "九点十分", "七点半", "八点半"],
        0,
        "最终确认分清见面与开场。",
      ),
      t(
        "补全表示换为另一个安排的词：改___。只写汉字。",
        "成",
        "改成说明把原安排换为新安排。",
      ),
    ],
    sound: [
      "八点五十分见，九点开场。",
      "bā diǎn wǔ shí fēn jiàn jiǔ diǎn kāi chǎng",
      [
        "Ngắt hai mốc, nhấn 五十分 và 九点. 九点 khi nối có biến điệu thanh ba; chú giải giữ thanh gốc.",
        "Separate the two times, emphasizing 五十分 and 九点. 九点 has third-tone sandhi; annotations retain citation tones.",
        "两个时刻之间停顿，突出五十分、九点；九点连读前一个三声变调，注音保留本调。",
      ],
    ],
    write: ["sentence", ["我们改成九点的一场。", "八点五十分在门口见。"]],
    speak: [
      [
        "Mời Lâm, giải thích loại tám rưỡi và đọc lại hai mốc chốt.",
        "Invite Lin, explain why eight thirty fails and restate both final times.",
        "邀请小林，说明八点半不行，并复述最后两个时刻。",
      ],
      "小林八点才下班，到电影院还要四十分钟，所以八点半太早。我们选九点的一场，八点五十分在门口见。我会把新时间发给他确认。",
    ],
    review: [
      "Nhớ giờ mời ban đầu, đề xuất bị loại và hai giờ cuối khác nhau.",
      "Recall the initial invitation, rejected suggestion and two distinct final times.",
      "回想原邀请、被否方案及最后两个不同时间。",
    ],
  },
  {
    title: [
      "Nói rõ chỗ chưa hiểu",
      "Explaining a learning difficulty",
      "说清哪里不明白",
    ],
    primarySkill: "listening",
    text: "安今天练习用中文说时间。她认识课本里的数字，可是听录音时，常常分不清十五和五十。她没有只说我不会，而是告诉老师，自己听到这两个数就容易写错。老师先放慢速度，分别读一次，再用上课时间举例。安先听，再写下听到的时间，最后读给老师听。她发现看着答案听很容易，遮住答案后还需要练。老师建议她每天练五分钟，先听短句，不急着听长对话。安把两个例子记在本子上，准备明天先复习。",
    vi: "Hôm nay An luyện nói giờ bằng tiếng Trung. Bạn nhận ra số trong sách nhưng khi nghe thường lẫn mười lăm và năm mươi. Thay vì chỉ nói không biết, bạn kể cụ thể nghe hai số đó là dễ viết sai. Cô giảm tốc độ, đọc riêng từng số rồi lấy giờ học làm ví dụ. An nghe, viết giờ nghe được rồi đọc lại cho cô. Bạn thấy nhìn đáp án thì dễ, che đi vẫn cần luyện. Cô khuyên mỗi ngày năm phút, bắt đầu câu ngắn, chưa vội hội thoại dài. An ghi hai ví dụ vào vở để ôn trước ngày mai.",
    en: "Today An practises telling the time in Chinese. An recognizes the numbers in the textbook but often confuses fifteen and fifty in recordings. Instead of only saying 'I cannot do it', An explains that hearing these two numbers often leads to writing the wrong one. The teacher slows down, reads each separately and uses class times as examples. An listens, writes the time heard and reads it back. Listening with the answers visible feels easy; hiding them reveals a need for more practice. The teacher recommends five minutes daily, starting with short sentences rather than long conversations. An records the two examples in a notebook to review first tomorrow.",
    objectives: [
      [
        "Nêu lỗi cụ thể, xin ví dụ và nhắc lại cách luyện.",
        "Name a specific error, ask for an example and restate the practice method.",
        "说明具体错误，请求例子并复述练习办法。",
      ],
      [
        "Phân biệt 十五 và 五十 bằng thứ tự nghe được.",
        "Distinguish 十五 and 五十 by the order heard.",
        "根据听到的顺序区分十五和五十。",
      ],
    ],
    points: [
      p(
        ["Khó ở đâu?", "Where is the difficulty?", "难在哪里"],
        [
          "可是 nối việc nhận ra chữ số với khó khăn khi nghe. Nói rõ hai số hay lẫn để người hỗ trợ biết cần giải thích gì; không kết luận mọi kỹ năng đều yếu.",
          "可是 links recognizing written numbers to difficulty listening. Identify the confusing pair so help addresses the problem; this does not establish weakness in every skill.",
          "可是连接认得数字与听辨困难。说出易混的两个数，帮助才有重点，不代表所有技能都差。",
        ],
        [
          [
            "我认识数字，可是听不清。",
            "wǒ rèn shi shù zì kě shì tīng bù qīng",
            "tôi biết số nhưng nghe chưa rõ",
            "I recognize the numbers but cannot hear them clearly",
          ],
          [
            "请用上课时间举个例子。",
            "qǐng yòng shàng kè shí jiān jǔ gè lì zi",
            "hãy lấy giờ học làm ví dụ",
            "Please use a class time as an example",
          ],
        ],
      ),
      p(
        ["Nghe rồi kiểm lại", "Listen, then check", "先听再核对"],
        [
          "先听、再写、最后读 diễn tả ba bước. Đáp án chỉ mở khi kiểm lại; việc nhìn đáp án rồi nhận ra âm không chứng minh đã tự nghe đúng.",
          "先听, 再写 and 最后读 sequence three steps. Reveal the answer when checking; recognizing audio while reading an answer does not demonstrate independent listening.",
          "先听、再写、最后读说明三步。核对时才看答案；看答案能听懂，不等于独立听对。",
        ],
        [
          [
            "我先听，再写时间。",
            "wǒ xiān tīng zài xiě shí jiān",
            "tôi nghe trước rồi viết giờ",
            "I listen first, then write the time",
          ],
          [
            "每天先练五分钟。",
            "měi tiān xiān liàn wǔ fēn zhōng",
            "mỗi ngày luyện trước năm phút",
            "Start with five minutes of practice daily",
          ],
        ],
      ),
    ],
    vocabulary: [
      ["数字", "shù zì", "chữ số", "number", "表示数目的符号"],
      ["录音", "lù yīn", "bản ghi âm", "recording", "记录下来的声音"],
      ["分清", "fēn qīng", "phân biệt rõ", "distinguish", "辨别清楚"],
      ["容易", "róng yì", "dễ", "easily", "不难或很可能发生"],
      ["写错", "xiě cuò", "viết sai", "write incorrectly", "写得不对"],
      ["速度", "sù dù", "tốc độ", "speed", "快慢的程度"],
      ["分别", "fēn bié", "riêng từng phần", "separately", "一个一个地"],
      ["举例", "jǔ lì", "lấy ví dụ", "give an example", "提出具体例子"],
      ["遮住", "zhē zhù", "che lại", "cover", "挡住不让看见"],
      ["建议", "jiàn yì", "đề nghị", "recommend", "提出办法供考虑"],
      ["短句", "duǎn jù", "câu ngắn", "short sentence", "长度短的句子"],
      ["复习", "fù xí", "ôn lại", "review", "再学习已学内容"],
    ],
    questions: [
      c(
        "安听录音时常混淆哪两个数？",
        ["十五和五十", "一和二", "八和九", "十和百"],
        0,
        "难点是十五与五十的语音顺序。",
      ),
      c(
        "她已经会做什么？",
        [
          "认课本里的数字",
          "听懂所有长对话",
          "不用练就全听对",
          "教老师所有汉字",
        ],
        0,
        "课文说认识数字，不等于都能听辨。",
      ),
      {
        ...c(
          "听课文，老师用什么举例？",
          ["上课时间", "房间价格", "公交颜色", "天气温度"],
          0,
          "老师用上课时间举例。",
        ),
        skill: "listening",
      },
      c(
        "老师建议每天练多久？",
        ["五分钟", "五十分钟", "十五小时", "不再练习"],
        0,
        "建议是每天五分钟。",
      ),
      c(
        "练习的顺序是什么？",
        [
          "先听再写最后读",
          "先抄答案再关录音",
          "只看答案不听",
          "先听长对话再认数字",
        ],
        0,
        "安先听、写下时间，再读给老师听。",
      ),
      c(
        "明天她准备先做什么？",
        ["复习记下的两个例子", "马上放弃听力", "去电影院", "换旅馆房间"],
        0,
        "最后一句是明天先复习。",
      ),
      t(
        "补全每天回顾旧课所做的事：复___。只写汉字。",
        "习",
        "复习指再学习已经学过的内容。",
      ),
    ],
    sound: [
      "请再读一次，十五和五十有什么不同？",
      "qǐng zài dú yī cì shí wǔ hé wǔ shí yǒu shén me bù tóng",
      [
        "Nghe thứ tự shí–wǔ và wǔ–shí, không đoán theo chữ hiện sẵn. 一次 khi nối thường đọc yí cì; chú giải giữ yī để nhận chữ.",
        "Hear the order shí–wǔ versus wǔ–shí rather than guess from visible text. In connected 一次, 一 normally becomes yí; annotations retain citation yī.",
        "听清shí–wǔ与wǔ–shí的顺序，不靠显示的字猜；一次连读一常读yí，注音保留yī。",
      ],
    ],
    write: ["sentence", ["请再举一个例子。", "我先听，再写时间。"]],
    speak: [
      [
        "Nêu hai số dễ lẫn, xin ví dụ và kể cách luyện ngày mai.",
        "Explain the confusing numbers, request an example and describe tomorrow's practice.",
        "说明易混数字，请求例子，并说出明天的练习办法。",
      ],
      "我认识课本里的数字，可是听到十五和五十常常写错。请老师再举一个上课时间的例子。我会先听，再写，最后读出来。明天先复习，每天练五分钟。",
    ],
    review: [
      "Che đáp án, nghe hai số rồi kiểm thứ tự và giải thích chỗ khó.",
      "Hide the answer, identify the number order by listening and explain the difficulty.",
      "遮住答案听数字顺序，再说明困难在哪里。",
    ],
  },
  {
    title: ["Trước đây và hiện nay", "Then and now", "以前和现在"],
    text: "小林以前住得离学校远，每天坐公交车要四十分钟。他常在车上看手机，到学校以后觉得很累。这个月他搬到学校附近，走路十五分钟就能到。他现在早上有时间在家吃饭，也不用担心赶不上车。不过，新房间比以前小，放不下原来的大桌子。他把一些书放在学校的柜子里，只在家里留常用的书。朋友问他喜不喜欢新地方。小林说，房间虽然小一点，但是路上省下的时间可以用来休息和学习，所以目前觉得很合适。",
    vi: "Trước đây Lâm sống xa trường, mỗi ngày đi buýt bốn mươi phút. Bạn thường xem điện thoại trên xe, tới trường thấy mệt. Tháng này bạn chuyển gần trường, đi bộ mười lăm phút là tới. Hiện buổi sáng bạn có thời gian ăn ở nhà, không phải lo lỡ xe. Tuy vậy phòng mới nhỏ hơn, không kê được bàn lớn cũ. Bạn để bớt sách trong tủ ở trường, chỉ giữ sách hay dùng tại nhà. Khi bạn hỏi có thích chỗ mới không, Lâm nói tuy phòng hơi nhỏ nhưng thời gian tiết kiệm trên đường dùng nghỉ và học được, nên hiện thấy phù hợp.",
    en: "Lin used to live far from school and spend forty minutes on the bus each day. Lin often looked at a phone on the bus and felt tired on arrival. This month Lin moved nearby and can walk to school in fifteen minutes. There is now time for breakfast at home without worrying about missing the bus. However, the new room is smaller and cannot fit the old large desk. Lin puts some books in a school locker and keeps only frequently used ones at home. Asked about the new place, Lin says that although the room is a little small, the travel time saved can be used for rest and study, so for now it feels suitable.",
    objectives: [
      [
        "So sánh thói quen và điều kiện trước/sau bằng chi tiết.",
        "Compare past and present routines using specific details.",
        "用具体信息比较以前和现在的生活。",
      ],
      [
        "Nêu cả bất lợi và lợi ích với 虽然…但是….",
        "Use 虽然…但是… to state a drawback and a benefit.",
        "用虽然……但是……同时说明不足和好处。",
      ],
    ],
    points: [
      p(
        ["Trục thời gian rõ", "Clear time contrasts", "时间对比要清楚"],
        [
          "以前 là trước khi chuyển, 现在 là sau khi chuyển. So sánh thời gian đi và cách đi cùng nhau: bốn mươi phút đi buýt trước đây, mười lăm phút đi bộ hiện nay.",
          "以前 refers to before the move and 现在 to after it. Compare both mode and time: previously forty minutes by bus, now fifteen on foot.",
          "以前是搬家前，现在是搬家后。交通方式和时间一起比较：原来公交四十分钟，现在步行十五分钟。",
        ],
        [
          [
            "以前坐车，现在走路。",
            "yǐ qián zuò chē xiàn zài zǒu lù",
            "trước đi xe, nay đi bộ",
            "Previously by bus, now on foot",
          ],
          [
            "走路十五分钟就能到。",
            "zǒu lù shí wǔ fēn zhōng jiù néng dào",
            "đi bộ mười lăm phút là tới",
            "It takes only fifteen minutes to walk there",
          ],
        ],
      ),
      p(
        ["Có đánh đổi", "Acknowledging a trade-off", "承认取舍"],
        [
          "虽然 phòng nhỏ, 但是 bớt thời gian đi đường. 目前 giới hạn nhận xét ở hiện tại; không khẳng định nơi mới tốt mọi mặt hay mãi mãi.",
          "虽然 introduces the smaller room; 但是 introduces time saved. 目前 limits the judgment to now; it does not say the place is better in every way forever.",
          "虽然承认房间小，但是说明省时间。目前表示当前判断，不是所有方面永远更好。",
        ],
        [
          [
            "虽然房间小，但是离学校近。",
            "suī rán fáng jiān xiǎo dàn shì lí xué xiào jìn",
            "tuy phòng nhỏ nhưng gần trường",
            "Although the room is small, it is near school",
          ],
          [
            "我目前觉得很合适。",
            "wǒ mù qián jué de hěn hé shì",
            "hiện tôi thấy rất phù hợp",
            "For now, I think it is suitable",
          ],
        ],
      ),
    ],
    vocabulary: [
      ["以前", "yǐ qián", "trước đây", "previously", "过去的时候"],
      ["现在", "xiàn zài", "hiện tại", "now", "目前这个时候"],
      ["附近", "fù jìn", "gần đây, lân cận", "nearby", "离得不远的地方"],
      ["搬", "bān", "chuyển", "move", "从一处移到另一处"],
      ["担心", "dān xīn", "lo lắng", "worry", "心里不放心"],
      [
        "赶不上",
        "gǎn bù shàng",
        "không kịp",
        "miss through lateness",
        "来不及到达",
      ],
      ["原来", "yuán lái", "ban đầu, trước đó", "original", "以前的"],
      ["柜子", "guì zi", "tủ", "cabinet or locker", "存放东西的家具"],
      ["常用", "cháng yòng", "hay dùng", "frequently used", "经常使用"],
      ["虽然", "suī rán", "tuy rằng", "although", "先承认一种情况"],
      ["省下", "shěng xià", "tiết kiệm được", "save", "减少耗费后留下"],
      ["目前", "mù qián", "hiện nay", "at present", "当前这段时间"],
    ],
    questions: [
      c(
        "以前坐车要多久？",
        ["四十分钟", "十五分钟", "五分钟", "两个小时"],
        0,
        "四十分钟是以前的公交时间。",
      ),
      c(
        "现在怎么去学校？",
        ["走路十五分钟", "坐车四十分钟", "坐飞机", "朋友每天开车送"],
        0,
        "新住处附近，走路十五分钟。",
      ),
      {
        ...c(
          "听课文，新房间有什么不足？",
          ["比以前小", "离学校更远", "没有窗户", "不能在家吃饭"],
          0,
          "新房间较小，放不下原来的大桌子。",
        ),
        skill: "listening",
      },
      c(
        "一些书现在放在哪里？",
        ["学校的柜子里", "公交车上", "电影院门口", "旅馆前台"],
        0,
        "家里只留常用书，部分放学校柜子。",
      ),
      c(
        "省下的路上时间用来做什么？",
        [
          "休息和学习",
          "等公交四十分钟",
          "搬运大桌子",
          "看更长时间手机是唯一用途",
        ],
        0,
        "文末明确休息和学习。",
      ),
      c(
        "哪句最符合小林的评价？",
        [
          "有不足但目前合适",
          "新房间每方面都更大",
          "他觉得完全不能住",
          "他已决定明天搬回去",
        ],
        0,
        "他承认空间小，但看重省时间。",
      ),
      t(
        "补全与以前相对的时间词：现___。只写汉字。",
        "在",
        "现在指当前，而不是以前。",
      ),
    ],
    sound: [
      "以前坐车四十分钟，现在走路十五分钟。",
      "yǐ qián zuò chē sì shí fēn zhōng xiàn zài zǒu lù shí wǔ fēn zhōng",
      [
        "Ngắt tại 现在, giữ rõ 四十 sì shí và 十五 shí wǔ. Đừng đổi hai số khi kể lại.",
        "Pause before 现在 and keep 四十 sì shí distinct from 十五 shí wǔ. Preserve their roles when retelling.",
        "在现在前停顿，区分四十sì shí和十五shí wǔ，复述时别调换。",
      ],
    ],
    write: ["sentence", ["以前坐车，现在走路。", "虽然房间小，但是离学校近。"]],
    speak: [
      [
        "Kể hai thời gian đi, bất lợi của phòng và lý do Lâm chọn ở.",
        "Compare the journeys, name the room drawback and explain Lin's choice.",
        "比较两种路程，说明房间不足和小林选择的理由。",
      ],
      "小林以前坐公交车要四十分钟，现在走路十五分钟就到学校。虽然新房间小，放不下大桌子，但是省下了时间。他可以在家吃早饭，也有时间休息，所以目前觉得合适。",
    ],
    review: [
      "Lập hai cột trước/nay, rồi nói cả một lợi ích lẫn một bất lợi.",
      "Recall before and after, including one benefit and one drawback.",
      "回想以前和现在，既说好处，也说一个不足。",
    ],
  },
  {
    title: [
      "Đọc thông báo giao hàng và hỏi lại",
      "Clarifying a delivery update",
      "看送货消息再问清楚",
    ],
    text: "安在网上买了一本书，原来说今天下午送到家。中午她收到消息，因为车出了问题，书要明天上午才能送到。可是安明天上午有课，家里没有人。她先查了订单，再联系送货员，问能不能改到下午四点以后。送货员说可以，但需要在订单上改时间。安按要求修改，收到确认消息后，又核对了地址和电话。她没有把明天上午当成最后时间，也没有请人把书放在门外。她给小林发消息，说新时间已经确认，明天下课后回家等书。",
    vi: "An mua sách trên mạng, dự kiến chiều nay giao nhà. Trưa nhận tin xe có vấn đề nên mai sáng mới giao được. Nhưng sáng mai An học, nhà không ai. Bạn xem đơn rồi hỏi người giao có đổi sau bốn giờ chiều được không. Người giao đồng ý, yêu cầu sửa giờ trên đơn. An sửa, nhận xác nhận rồi kiểm lại địa chỉ và số điện thoại. Bạn không coi sáng mai là giờ cuối, cũng không nhờ để sách ngoài cửa. An báo Lâm đã chốt giờ mới, mai tan học sẽ về đợi sách.",
    en: "An orders a book online, originally due at home this afternoon. At noon a message says that a vehicle problem means delivery cannot happen until tomorrow morning. An has class then, and nobody will be home. After checking the order, An asks the courier whether delivery can move to after four in the afternoon. The courier agrees but requires the time to be edited on the order. An makes the change, receives confirmation and checks the address and phone number. Tomorrow morning is not treated as the final time, and An does not ask for the book to be left outside. An tells Lin the new time is confirmed and plans to wait at home after class tomorrow.",
    objectives: [
      [
        "Tách giờ dự kiến cũ, giờ thay đổi và giờ đã xác nhận.",
        "Separate the original estimate, revised proposal and confirmed time.",
        "分清原预计时间、变更建议和确认时间。",
      ],
      [
        "Hỏi đổi lịch rồi nêu thao tác cần làm để xác nhận.",
        "Request a schedule change and explain the action needed to confirm it.",
        "请求改时间，并说明确认前要做的操作。",
      ],
    ],
    points: [
      p(
        [
          "才 và thời điểm sớm nhất",
          "才 and the earliest possible time",
          "才与最早时间",
        ],
        [
          "明天上午才能送到 nói chưa thể trước đó trong thông báo. Đó chưa phải giờ phù hợp cho người nhận; cần đọc tiếp phần đổi sang sau bốn giờ chiều.",
          "明天上午才能送到 means it cannot arrive before then in that update. It is not yet a mutually suitable appointment; read on to the change to after four.",
          "明天上午才能送到说明消息中不能更早送达，但不代表收件人合适；后面又改为下午四点以后。",
        ],
        [
          [
            "书明天上午才能送到。",
            "shū míng tiān shàng wǔ cái néng sòng dào",
            "sách mai sáng mới giao tới được",
            "The book cannot arrive until tomorrow morning",
          ],
          [
            "能改到下午四点以后吗？",
            "néng gǎi dào xià wǔ sì diǎn yǐ hòu ma",
            "có thể đổi sau bốn giờ chiều không?",
            "Can it be moved to after four in the afternoon?",
          ],
        ],
      ),
      p(
        [
          "Đồng ý rồi xác nhận",
          "Agreement followed by confirmation",
          "同意后还要确认",
        ],
        [
          "送货员 nói có thể đổi nhưng vẫn yêu cầu sửa đơn. Sau khi nhận tin xác nhận mới coi lịch đã chốt; 以后 là sau, không có nghĩa đúng bốn giờ.",
          "The courier agrees but still requires an order edit. The confirmation message establishes the final arrangement; 以后 means after, not exactly at four.",
          "送货员同意后仍要求修改订单，收到确认消息才算安排确定。以后表示之后，不是正好四点。",
        ],
        [
          [
            "我先修改订单，再等确认。",
            "wǒ xiān xiū gǎi dìng dān zài děng què rèn",
            "tôi sửa đơn trước rồi đợi xác nhận",
            "I edit the order first, then wait for confirmation",
          ],
          [
            "请再核对地址。",
            "qǐng zài hé duì dì zhǐ",
            "hãy kiểm lại địa chỉ",
            "Please check the address again",
          ],
        ],
      ),
    ],
    vocabulary: [
      ["网上", "wǎng shàng", "trên mạng", "online", "在互联网中"],
      ["送到", "sòng dào", "giao tới", "deliver to", "把东西送至目的地"],
      ["收到", "shōu dào", "nhận được", "receive", "得到送来的东西或消息"],
      ["订单", "dìng dān", "đơn hàng", "order", "记录购买物品的单据"],
      ["联系", "lián xì", "liên hệ", "contact", "与人沟通"],
      [
        "送货员",
        "sòng huò yuán",
        "người giao hàng",
        "courier",
        "负责送物品的人",
      ],
      ["改到", "gǎi dào", "đổi sang", "move to", "改为另一个时间或地点"],
      ["以后", "yǐ hòu", "sau", "after", "某时刻之后"],
      ["修改", "xiū gǎi", "chỉnh sửa", "edit", "更改已有内容"],
      ["核对", "hé duì", "đối chiếu", "check against", "比较并检查是否正确"],
      ["地址", "dì zhǐ", "địa chỉ", "address", "说明地点的文字"],
      ["门外", "mén wài", "ngoài cửa", "outside the door", "门的外面"],
    ],
    questions: [
      c(
        "原来计划什么时候送书？",
        ["今天下午", "明年上午", "昨天晚上", "明天下午五点整"],
        0,
        "原计划是今天下午，后来发生两次调整。",
      ),
      c(
        "第一次改变时间的原因是什么？",
        ["车出了问题", "安不想买书", "地址已经丢失", "小林不识字"],
        0,
        "中午消息说明车辆问题。",
      ),
      {
        ...c(
          "听课文，安要求改到什么时候？",
          [
            "明天下午四点以后",
            "明天上午四点",
            "今天中午以前",
            "明天下午四点以前",
          ],
          0,
          "她问明天下午四点以后，不是四点整。",
        ),
        skill: "listening",
      },
      c(
        "安为什么不能接受明天上午？",
        [
          "有课而且家里没人",
          "她要在家整天读书",
          "书店明天关门",
          "她已经拿到书",
        ],
        0,
        "她上午有课，不能在家收书。",
      ),
      c(
        "送货员同意后还要求什么？",
        ["在订单上改时间", "买第二本书", "把书放门外", "删除地址和电话"],
        0,
        "同意不替代修改订单的操作。",
      ),
      c(
        "什么证明新安排已经确定？",
        [
          "修改后收到确认消息",
          "只看到最初的预计时间",
          "没有阅读消息",
          "朋友猜测能送到",
        ],
        0,
        "安修改后收到确认并核对资料。",
      ),
      t(
        "补全表示检查是否正确的词：核___。只写汉字。",
        "对",
        "核对指检查已有信息是否准确。",
      ),
    ],
    sound: [
      "请改到明天下午四点以后送。",
      "qǐng gǎi dào míng tiān xià wǔ sì diǎn yǐ hòu sòng",
      [
        "Nối 明天下午 thành cụm ngày/giờ, nhấn 以后. 四 sì có âm xát đầu, khác 十 shí.",
        "Group 明天下午 as the date and period, emphasizing 以后. Keep the initial of 四 sì distinct from 十 shí.",
        "明天下午连成日期时段，突出以后；分清四sì和十shí的声母。",
      ],
    ],
    write: ["sentence", ["请改到明天下午四点以后。", "我已经收到确认消息。"]],
    speak: [
      [
        "Giải thích đổi lịch, thao tác trên đơn và giờ cuối cùng.",
        "Explain the rescheduling reason, order edit and final time.",
        "说明改时间的原因、订单操作和最后安排。",
      ],
      "原来今天下午送书，因为车有问题，先改到明天上午。可是我上午有课，所以又请送货员改到下午四点以后。我已经修改订单并收到确认，下课后回家等。",
    ],
    review: [
      "Nhớ ba mốc và nói bằng chứng xác nhận, không chỉ mốc đầu tiên.",
      "Recall all three times and the confirmation evidence, not just the first estimate.",
      "回想三个时间和确认依据，别只记最早的预计。",
    ],
  },
  {
    title: [
      "Nghe và nhắc lại cách dùng máy giặt",
      "Following and relaying washing-machine instructions",
      "听懂并转述洗衣机步骤",
    ],
    primarySkill: "listening",
    text: "安第一次用公寓里的洗衣机，请小林教她。小林先让她看机器旁边的说明，再把衣服口袋里的东西拿出来。他说，这台机器要先放衣服，再放适量洗衣液，关好门后选择普通程序，最后按开始。安看见屏幕上写着三十五分钟，以为已经开始了。小林提醒她，那只是预计时间，开始按钮还没有按。安按下按钮，看到机器开始转动，才知道程序已经运行。她把步骤记下来，晚上告诉刚搬来的同学，还提醒同学不要只看时间，要确认机器真的启动。",
    vi: "Lần đầu dùng máy giặt chung cư, An nhờ Lâm chỉ. Lâm bảo đọc hướng dẫn bên máy trước, rồi lấy đồ trong túi áo quần ra. Với máy này, cho quần áo, lượng nước giặt vừa đủ, đóng cửa, chọn chương trình thường, cuối cùng bấm bắt đầu. An thấy màn hình ba mươi lăm phút tưởng đã chạy. Lâm nhắc đó chỉ là thời gian dự kiến, chưa bấm nút. An bấm, thấy máy quay mới biết chương trình đã hoạt động. Bạn ghi bước lại, tối kể cho bạn học vừa chuyển đến, nhắc đừng chỉ nhìn thời gian mà phải xác nhận máy thật sự khởi động.",
    en: "Using the apartment washing machine for the first time, An asks Lin for help. Lin first points to the instructions beside the machine and asks An to empty clothing pockets. For this machine, load the clothes, add a suitable amount of detergent, close the door, select the normal programme and finally press Start. An sees thirty-five minutes on the screen and assumes it has started. Lin explains that this is only the estimated time: Start has not been pressed. An presses it and sees the machine turning, confirming that the programme is running. An writes down the steps and explains them that evening to a classmate who has just moved in, emphasizing that the displayed time alone does not prove the machine has started.",
    objectives: [
      [
        "Nghe và chuyển lại chuỗi thao tác theo đúng thứ tự.",
        "Hear and relay a procedure in the correct order.",
        "听懂并按顺序转述操作步骤。",
      ],
      [
        "Phân biệt thời gian dự kiến với trạng thái đã bắt đầu.",
        "Distinguish an estimated duration from a started state.",
        "区分预计时长与已经启动的状态。",
      ],
    ],
    points: [
      p(
        ["Liên từ chỉ bước", "Sequence markers", "步骤词"],
        [
          "先…再…最后… làm rõ thứ tự cho đúng mẫu máy trong bài. Đóng cửa và chọn chương trình nằm trước nút bắt đầu; máy khác cần đọc hướng dẫn riêng.",
          "先…再…最后… orders the steps for the machine in this passage. Closing the door and selecting the programme precede Start; other machines require their own instructions.",
          "先……再……最后……排列本课机器的步骤。关门、选程序在开始之前，别的机器要看各自说明。",
        ],
        [
          [
            "先放衣服，再放洗衣液。",
            "xiān fàng yī fu zài fàng xǐ yī yè",
            "cho quần áo trước rồi cho nước giặt",
            "Load the clothes first, then the detergent",
          ],
          [
            "最后按开始。",
            "zuì hòu àn kāi shǐ",
            "cuối cùng bấm bắt đầu",
            "Finally, press Start",
          ],
        ],
      ),
      p(
        ["Tưởng vậy và thực tế", "Assumption and observation", "以为与实际"],
        [
          "以为 nêu suy đoán của An, không phải trạng thái thật. 只是预计时间 sửa hiểu lầm; thấy máy chuyển động sau khi bấm là chi tiết xác nhận trong tình huống này.",
          "以为 marks An's assumption rather than the actual state. 只是预计时间 corrects it; movement after the button press confirms operation in this scenario.",
          "以为说安的判断，不等于事实。只是预计时间纠正误解；按后看到转动，是本情境中的确认信息。",
        ],
        [
          [
            "我以为机器已经开始了。",
            "wǒ yǐ wéi jī qì yǐ jīng kāi shǐ le",
            "tôi tưởng máy đã bắt đầu",
            "I thought the machine had started",
          ],
          [
            "这只是预计时间。",
            "zhè zhǐ shì yù jì shí jiān",
            "đây chỉ là thời gian dự kiến",
            "This is only the estimated time",
          ],
        ],
      ),
    ],
    vocabulary: [
      ["公寓", "gōng yù", "chung cư", "apartment building", "供人居住的楼房"],
      ["洗衣机", "xǐ yī jī", "máy giặt", "washing machine", "洗衣服的机器"],
      ["说明", "shuō míng", "hướng dẫn", "instructions", "解释用法的文字"],
      ["口袋", "kǒu dài", "túi áo quần", "pocket", "衣服上装小物品的部分"],
      ["适量", "shì liàng", "lượng vừa đủ", "suitable amount", "合适的数量"],
      ["洗衣液", "xǐ yī yè", "nước giặt", "liquid detergent", "清洗衣服的液体"],
      ["普通", "pǔ tōng", "thông thường", "normal", "一般的"],
      ["程序", "chéng xù", "chương trình", "programme", "按顺序运行的操作"],
      ["按钮", "àn niǔ", "nút bấm", "button", "按下控制机器的部件"],
      ["屏幕", "píng mù", "màn hình", "screen", "显示文字图像的部分"],
      ["预计", "yù jì", "dự kiến", "estimate", "事先估计"],
      ["启动", "qǐ dòng", "khởi động", "start up", "使机器开始运行"],
    ],
    questions: [
      c(
        "小林最先让安看什么？",
        ["机器旁边的说明", "电影时间表", "订单地址", "新房间钥匙"],
        0,
        "使用前先读这台机器的说明。",
      ),
      c(
        "衣服口袋里的东西怎么办？",
        ["拿出来", "全部留着", "放进洗衣液里", "送给前台"],
        0,
        "课文明确先取出口袋物品。",
      ),
      {
        ...c(
          "听课文，屏幕上预计多久？",
          ["三十五分钟", "十五分钟", "五十三分钟", "三十五小时"],
          0,
          "三十五分钟是预计时长。",
        ),
        skill: "listening",
      },
      c(
        "按开始前要先做什么？",
        [
          "关好门并选择普通程序",
          "把门一直打开",
          "等衣服洗完",
          "只看屏幕就离开",
        ],
        0,
        "先关门、选程序，最后按开始。",
      ),
      c(
        "安最初误解了什么？",
        [
          "以为显示时间就已经启动",
          "以为小林不会说中文",
          "以为屏幕没有文字",
          "以为要洗三十五天",
        ],
        0,
        "她把显示预计时间误当成已经开始。",
      ),
      c(
        "她怎样确认开始运行？",
        [
          "按后看到机器转动",
          "只看见预计时间",
          "同学猜测已经洗好",
          "没有按按钮就走了",
        ],
        0,
        "按下开始后观察机器转动。",
      ),
      t(
        "补全表示使机器开始运行的词：启___。只写汉字。",
        "动",
        "启动表示开始运行，不等于已经完成。",
      ),
    ],
    sound: [
      "关好门，选择普通程序，最后按开始。",
      "guān hǎo mén xuǎn zé pǔ tōng chéng xù zuì hòu àn kāi shǐ",
      [
        "Ngắt thành ba bước; chéng xù có âm đầu ch bật hơi, khác zh. Giữ rõ 最后 để người nghe không bấm sớm.",
        "Pause between three steps. The initial ch in chéng is aspirated, unlike zh. Make 最后 clear so the listener keeps the sequence.",
        "按三步停顿；程序的chéng声母ch送气，区别于zh；读清最后，别让人提前按。",
      ],
    ],
    write: ["sentence", ["先关好门，再选择程序。", "这只是预计时间。"]],
    speak: [
      [
        "Nhắc lại các bước và sửa hiểu lầm về màn hình thời gian.",
        "Relay the steps and correct the assumption about the time display.",
        "转述步骤，并纠正只看时间的误解。",
      ],
      "这台洗衣机先放衣服和适量洗衣液，再关好门，选择普通程序，最后按开始。屏幕显示三十五分钟只是预计时间。要按下按钮，并确认机器开始运行，不能只看时间。",
    ],
    review: [
      "Kể thứ tự không nhìn mẫu, rồi nói tín hiệu nào chưa đủ chứng minh đã chạy.",
      "Retell the order without the model and name the signal that does not alone prove operation.",
      "不看范例复述顺序，再说什么显示还不能证明已启动。",
    ],
  },
  {
    title: [
      "Kể trải nghiệm sở thích bằng chi tiết",
      "Supporting a hobby story with details",
      "用细节说爱好经历",
    ],
    text: "小林最近开始学打羽毛球。第一次去运动馆时，他觉得只要把球打过去就行，可是很快发现自己常常跑错地方。教练没有让他一直用力打，而是先教他怎样站、怎样移动脚步。小林每周三晚上练一次，周末有时跟朋友再练。一个月后，他已经能连续接到几个球，虽然还打不过朋友，但不再像开始时那么着急。朋友问他为什么喜欢这项运动。他说，练完身体很舒服，而且能和别人一起进步。下个月他想继续练脚步，不急着参加比赛。",
    vi: "Gần đây Lâm bắt đầu học cầu lông. Lần đầu tới nhà tập, bạn tưởng chỉ cần đánh bóng qua là được, nhưng sớm thấy mình hay chạy sai chỗ. Huấn luyện viên không bảo cứ đánh mạnh mà dạy tư thế và bước chân trước. Lâm luyện mỗi tối thứ tư, cuối tuần thỉnh thoảng tập thêm cùng bạn. Sau một tháng đã đỡ liên tục vài quả; dù chưa thắng bạn, không còn vội như đầu. Khi được hỏi vì sao thích, bạn nói tập xong thấy cơ thể thoải mái, còn được tiến bộ cùng người khác. Tháng tới vẫn muốn luyện chân, chưa vội thi đấu.",
    en: "Lin recently started learning badminton. On the first visit to the sports hall, Lin thought getting the shuttle across was enough, but soon found that movement often led to the wrong place. Rather than asking for constant hard hitting, the coach taught stance and footwork first. Lin practises on Wednesday evenings and sometimes again with friends at weekends. After a month, Lin can return several shots in a row. Although still unable to beat friends, Lin is less rushed than at the beginning. Asked why the sport is enjoyable, Lin mentions feeling physically comfortable afterwards and improving with others. Next month the goal is further footwork practice, without rushing into competition.",
    objectives: [
      [
        "Kể tiến bộ kèm thời gian, tần suất và ví dụ quan sát được.",
        "Describe progress with a timeline, frequency and an observable example.",
        "用时间、频率和可观察的例子说明进步。",
      ],
      [
        "Phân biệt 已经 và 还 để nói điều làm được và chưa làm được.",
        "Use 已经 and 还 to separate an achievement from a remaining limitation.",
        "用已经和还区分已做到的事和仍有的不足。",
      ],
    ],
    points: [
      p(
        ["Tiến bộ có bằng chứng", "Progress with evidence", "有依据的进步"],
        [
          "一个月后 định thời gian; 连续接到几个球 cho ví dụ cụ thể. Đừng thay bằng khẳng định đã đánh giỏi mọi mặt khi vẫn chưa thắng bạn.",
          "一个月后 gives the timeline; 连续接到几个球 supplies a concrete example. This does not imply mastery when Lin still cannot beat friends.",
          "一个月后交代时间，连续接到几个球给出具体例子。还打不过朋友，不能说已全面精通。",
        ],
        [
          [
            "一个月后，我能连续接球了。",
            "yī gè yuè hòu wǒ néng lián xù jiē qiú le",
            "sau một tháng tôi đã đỡ được liên tục",
            "After a month, I can return shots in succession",
          ],
          [
            "我每周三晚上练一次。",
            "wǒ měi zhōu sān wǎn shàng liàn yī cì",
            "tôi luyện mỗi tối thứ tư một lần",
            "I practise once on Wednesday evenings",
          ],
        ],
      ),
      p(
        ["Đã được nhưng vẫn còn", "Already, but still", "已经与还"],
        [
          "已经 nhấn điều đạt được, 还 nêu hạn chế còn lại. 不急着比赛 nói ưu tiên luyện tiếp, không có nghĩa sẽ không bao giờ thi.",
          "已经 marks an achievement while 还 marks a continuing limitation. 不急着比赛 prioritizes further practice without ruling out future competition.",
          "已经强调做到的事，还说明仍存在的不足。不急着比赛表示先练习，不是永不参赛。",
        ],
        [
          [
            "我已经能接球，还打不过朋友。",
            "wǒ yǐ jīng néng jiē qiú hái dǎ bù guò péng you",
            "tôi đã đỡ được nhưng vẫn chưa thắng bạn",
            "I can return shots now but still cannot beat my friend",
          ],
          [
            "我想先练脚步。",
            "wǒ xiǎng xiān liàn jiǎo bù",
            "tôi muốn tập bước chân trước",
            "I want to practise footwork first",
          ],
        ],
      ),
    ],
    vocabulary: [
      ["最近", "zuì jìn", "gần đây", "recently", "离现在不久的一段时间"],
      ["羽毛球", "yǔ máo qiú", "cầu lông", "badminton", "用球拍打羽毛球的运动"],
      [
        "运动馆",
        "yùn dòng guǎn",
        "nhà tập thể thao",
        "sports hall",
        "室内运动的场所",
      ],
      ["教练", "jiào liàn", "huấn luyện viên", "coach", "指导运动训练的人"],
      ["用力", "yòng lì", "dùng sức", "use force", "使出力量"],
      ["移动", "yí dòng", "di chuyển", "move", "改变位置"],
      ["脚步", "jiǎo bù", "bước chân", "footwork", "脚的移动方式"],
      ["每周", "měi zhōu", "mỗi tuần", "weekly", "每一个星期"],
      ["连续", "lián xù", "liên tiếp", "consecutively", "接连不断"],
      [
        "接到",
        "jiē dào",
        "đỡ được, nhận được",
        "successfully receive",
        "成功接住传来的东西",
      ],
      ["着急", "zháo jí", "sốt ruột", "feel rushed", "急切不安"],
      ["进步", "jìn bù", "tiến bộ", "improve", "比以前做得更好"],
    ],
    questions: [
      c(
        "教练先教小林什么？",
        ["站的位置和脚步", "只要一直用力", "怎么卖球拍", "怎么参加所有比赛"],
        0,
        "先教站和移动，修正跑错地方。",
      ),
      c(
        "他固定在哪天晚上练？",
        ["周三", "周一", "周五", "周日"],
        0,
        "每周三晚上练一次，周末只是有时。",
      ),
      {
        ...c(
          "听课文，一个月后有什么具体进步？",
          [
            "能连续接到几个球",
            "赢了所有朋友",
            "每天拿到冠军",
            "已经不用练脚步",
          ],
          0,
          "可观察的进步是连续接球，不是全面获胜。",
        ),
        skill: "listening",
      },
      c(
        "哪件事他还没做到？",
        ["打赢朋友", "开始学习羽毛球", "去运动馆", "跟朋友练习"],
        0,
        "还打不过朋友说明仍未胜过朋友。",
      ),
      c(
        "他喜欢运动的理由是什么？",
        ["身体舒服也能共同进步", "不用走动", "永远不会累", "能不用学习就比赛"],
        0,
        "原文给出身体感受和共同进步两点。",
      ),
      c(
        "下个月的重点是什么？",
        ["继续练脚步", "马上参加比赛", "不再去运动馆", "只看手机"],
        0,
        "他不急比赛，要继续练脚步。",
      ),
      t(
        "补全表示比以前做得更好的词：进___。只写汉字。",
        "步",
        "进步可以用连续接球等细节说明。",
      ),
    ],
    sound: [
      "我已经能接球，还想继续练脚步。",
      "wǒ yǐ jīng néng jiē qiú hái xiǎng jì xù liàn jiǎo bù",
      [
        "Phân biệt âm q bật hơi trong 球 qiú với j trong 接 jiē; 还 ở đây đọc hái. Ngắt giữa thành quả và mục tiêu tiếp.",
        "Distinguish aspirated q in 球 qiú from j in 接 jiē. 还 is hái here. Pause between the achievement and the next goal.",
        "分清球qiú的送气声母q与接jiē的j；还在这里读hái。已做到与下一步目标之间停顿。",
      ],
    ],
    write: ["sentence", ["我每周三练一次羽毛球。", "我想继续练脚步。"]],
    speak: [
      [
        "Kể lịch tập, bằng chứng tiến bộ, hạn chế và mục tiêu kế.",
        "Describe the routine, evidence of progress, remaining limit and next goal.",
        "说明练习安排、进步依据、现有不足和下一步目标。",
      ],
      "小林每周三晚上练羽毛球，周末有时跟朋友练。一个月后，他已经能连续接到几个球，不过还打不过朋友。他喜欢运动后舒服的感觉，也想和朋友一起进步。下个月先继续练脚步。",
    ],
    review: [
      "Nhớ một con số, một hành vi đã làm được và một việc vẫn cần luyện.",
      "Recall one time detail, one observed achievement and one remaining practice need.",
      "回想一个时间细节、一项已做到的事和一个仍需练习的点。",
    ],
  },
  {
    title: [
      "Lên lịch đi chơi và chia việc",
      "Planning a group outing and sharing roles",
      "安排小组出游并分工",
    ],
    text: "安、小林和王明周六想一起去公园。大家先在群里说好，每人带自己的午饭，不在公园买。安负责查天气，小林查路线，王明带一张大垫子。原来他们想九点在学校门口集合，后来王明说要先去取垫子，九点来不及。大家就改成九点半，并请每个人回复确认。安查到下午可能下雨，建议一点以前离开。小林把最终安排写在一条消息里，包括集合时间、地点和各自要带的东西。三个人都回复收到，还约好如果早上已经下雨，就在群里重新商量，不自己改地点。",
    vi: "An, Lâm và Vương Minh định đi công viên thứ bảy. Cả nhóm chốt trên chat mỗi người tự mang trưa, không mua ở công viên. An xem thời tiết, Lâm xem đường, Minh mang tấm lót lớn. Ban đầu hẹn chín giờ cổng trường, nhưng Minh cần lấy tấm lót nên không kịp. Nhóm đổi chín rưỡi, yêu cầu từng người xác nhận. An thấy chiều có thể mưa, đề nghị rời trước một giờ. Lâm viết tin chốt gồm giờ, nơi tập trung và đồ mỗi người. Cả ba báo nhận, thống nhất nếu sáng đã mưa thì bàn lại trong nhóm, không tự đổi nơi.",
    en: "An, Lin and Wang Ming plan a park outing on Saturday. They agree in the group chat that each will bring lunch rather than buy it there. An checks the weather, Lin checks the route and Wang Ming brings a large picnic mat. The original meeting is nine at the school gate, but Wang Ming needs to collect the mat and cannot make that time. They change to nine thirty and ask everyone to confirm. An finds that rain is possible in the afternoon and suggests leaving before one. Lin writes a final message containing the meeting time, place and each person's items. All three acknowledge it and agree to discuss changes in the chat if it is already raining in the morning, rather than independently change the location.",
    objectives: [
      [
        "Tóm tắt giờ đã chốt, nơi gặp và trách nhiệm từng người.",
        "Summarize the confirmed time, meeting place and each person's role.",
        "概括确认时间、集合地点和每个人的分工。",
      ],
      [
        "Nêu phương án nếu điều kiện thay đổi bằng 如果…就….",
        "Use 如果…就… for a plan triggered by a changed condition.",
        "用如果……就……说明条件变化后的办法。",
      ],
    ],
    points: [
      p(
        ["负责 làm rõ chủ việc", "负责 assigns ownership", "负责说明分工"],
        [
          "安负责查天气 phân việc xem thời tiết cho An. Mỗi người mang trưa là việc chung, còn tấm lót riêng Minh; không gộp mọi nhiệm vụ cho một người.",
          "安负责查天气 assigns weather checking to An. Everyone brings lunch, while the mat is Wang Ming's task; do not merge all responsibilities into one person's role.",
          "安负责查天气把任务交代给安。各人自带午饭是共同要求，垫子由王明带，别把分工混在一起。",
        ],
        [
          [
            "我负责查天气，你查路线。",
            "wǒ fù zé chá tiān qì nǐ chá lù xiàn",
            "tôi xem thời tiết, bạn xem tuyến đường",
            "I check the weather, and you check the route",
          ],
          [
            "每个人带自己的午饭。",
            "měi gè rén dài zì jǐ de wǔ fàn",
            "mỗi người mang bữa trưa của mình",
            "Each person brings their own lunch",
          ],
        ],
      ),
      p(
        [
          "Điều kiện không phải sự thật đã xảy ra",
          "A condition is not an observed event",
          "条件不等于已发生",
        ],
        [
          "下午可能下雨 là dự báo khả năng. 如果早上下雨，就再商量 là kế hoạch điều kiện, không nói chắc sáng đã mưa hay tự đổi điểm hẹn.",
          "下午可能下雨 predicts a possibility. 如果早上下雨，就再商量 states a conditional plan; it neither asserts morning rain nor authorizes an independent location change.",
          "下午可能下雨说可能性。如果早上下雨，就再商量是条件计划，不是说已经下雨，也不是各自改地点。",
        ],
        [
          [
            "如果早上下雨，就再商量。",
            "rú guǒ zǎo shàng xià yǔ jiù zài shāng liang",
            "nếu sáng mưa thì bàn lại",
            "If it rains in the morning, discuss it again",
          ],
          [
            "请回复，确认集合时间。",
            "qǐng huí fù què rèn jí hé shí jiān",
            "hãy trả lời xác nhận giờ tập trung",
            "Please reply to confirm the meeting time",
          ],
        ],
      ),
    ],
    vocabulary: [
      ["公园", "gōng yuán", "công viên", "park", "供人休息游玩的公共场所"],
      ["群", "qún", "nhóm chat", "chat group", "多人交流的群组"],
      ["每人", "měi rén", "mỗi người", "each person", "每一个人"],
      ["负责", "fù zé", "phụ trách", "be responsible for", "承担某项工作"],
      ["路线", "lù xiàn", "tuyến đường", "route", "从一地到另一地的走法"],
      ["垫子", "diàn zi", "tấm lót", "mat", "铺在下面的物品"],
      ["集合", "jí hé", "tập trung", "meet as a group", "大家到同一地点会合"],
      ["来不及", "lái bù jí", "không kịp", "not have enough time", "时间不够"],
      ["回复", "huí fù", "trả lời", "reply", "回应收到的消息"],
      ["可能", "kě néng", "có thể", "possibly", "有发生的机会但未确定"],
      ["包括", "bāo kuò", "bao gồm", "include", "把各项算在里面"],
      ["商量", "shāng liang", "bàn bạc", "discuss", "共同讨论决定办法"],
    ],
    questions: [
      c(
        "最后几点在哪里集合？",
        ["九点半在学校门口", "九点在公园门口", "一点在车站", "十点在旅馆前台"],
        0,
        "最终时间改九点半，地点仍学校门口。",
      ),
      c(
        "谁负责查路线？",
        ["小林", "安", "王明", "三个人都不查"],
        0,
        "安查天气，小林查路线，王明带垫子。",
      ),
      {
        ...c(
          "听课文，为什么改集合时间？",
          [
            "王明要先取垫子",
            "安已经到公园",
            "学校门口不存在",
            "每个人都要买午饭",
          ],
          0,
          "王明先取垫子，九点来不及。",
        ),
        skill: "listening",
      },
      c(
        "午饭怎样安排？",
        [
          "每个人自己带",
          "全部由安购买",
          "到公园再统一买",
          "王明只带午饭不带垫子",
        ],
        0,
        "群里先约好每人自带午饭。",
      ),
      c(
        "安建议什么时候离开？",
        ["一点以前", "九点半以前", "晚上十点以后", "不管天气都留到深夜"],
        0,
        "下午可能下雨，所以建议一点以前离开。",
      ),
      c(
        "如果早上已经下雨，他们怎样做？",
        [
          "在群里重新商量",
          "每人自己改地点",
          "不回复就消失",
          "直接当作一定晴天",
        ],
        0,
        "条件成立时再共同商量，不擅自改地点。",
      ),
      t(
        "补全表示回应消息的词：回___。只写汉字。",
        "复",
        "回复可用来确认已收到最终安排。",
      ),
    ],
    sound: [
      "九点半在学校门口集合，请回复确认。",
      "jiǔ diǎn bàn zài xué xiào mén kǒu jí hé qǐng huí fù què rèn",
      [
        "Nói trọn giờ, nơi, hành động rồi ngắt trước yêu cầu trả lời. 九点 có biến điệu thanh ba; chú giải giữ thanh gốc.",
        "Group time, place and action, then pause before the reply request. 九点 has third-tone sandhi; annotations retain citation tones.",
        "时间、地点、行动连成意群，回复请求前停顿；九点连读有三声变调，注音保留本调。",
      ],
    ],
    write: ["sentence", ["小林负责查路线。", "如果早上下雨，就再商量。"]],
    speak: [
      [
        "Tóm tắt giờ, nơi, ba vai trò và cách xử lý mưa sáng.",
        "Summarize the meeting, three roles and the morning-rain plan.",
        "概括集合安排、三人分工及早上下雨的办法。",
      ],
      "我们周六九点半在学校门口集合，每个人带午饭。安查天气，小林查路线，王明带垫子。下午可能下雨，计划一点以前离开。如果早上已经下雨，就在群里重新商量，不自己改地点。",
    ],
    review: [
      "Không nhìn tin nhắn, nhớ giờ cuối cùng và gán đúng ba nhiệm vụ.",
      "Without the message, recall the final time and correctly assign all three tasks.",
      "不看消息，回想最后时间并说对三项分工。",
    ],
  },
];

export const chineseLevel2ExpansionLessons = drafts.map((draft, index) =>
  buildChineseCandidate(2, index + 11, draft),
);
