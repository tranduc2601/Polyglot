import { choice as c, typing as t } from "../en-a1.js";
import {
  buildChineseCandidate,
  chinesePoint as p,
  type ChineseCandidate,
} from "./chinese-candidate.js";

const drafts: ChineseCandidate[] = [
  {
    title: [
      "Người kể chưa đáng tin và khoảng mơ hồ cần giữ",
      "An unreliable narrator and ambiguity left open",
      "分析不可靠叙述者并保留未解含混",
    ],
    text: "以下均为虚构短篇及课堂讨论。来源甲，叙述者自述：我当然把钥匙按时交回了。这事没什么可说的，除非你非要问，为什么登记本上没有我的名字。那天管理员忙着接电话，我把钥匙放在他看得见的地方，他应该记住了。至于桌边那只杯子，我没有碰，至少不是故意碰的。灯灭了一下，我低头捡起纸袋，杯子已经在地上。后来有人说听到我道歉，那也只能说明我客气，不能说明我做了什么。我离开时还听见电话声，所以他一定始终没抬头。我记得很清楚，除了钥匙放在哪边现在有点模糊，大概就在那堆白纸旁边。来源乙，同一虚构故事中插入的工作记录：当日傍晚电话持续数分钟，登记本该页没有归还姓名；清洁员发现桌下有碎杯，托盘上有一把未标姓名的钥匙。记录没有注明清洁员何时进入，也没有证明钥匙属于谁，更没有见到杯子怎样落地。\n\n安读后认为，叙述者每句都在说谎，钥匙肯定从未归还，杯子也必定由他故意打碎。小林指出，不可靠不是全句反读的许可证。来源甲的当然、没什么可说与后续解释很多形成自我辩护，没碰又改至少不是故意碰，使事件叙述出现修正；他从仍有电话声推到管理员始终没抬头，也超出声音能证明的视野。这些足以让读者谨慎对待确定口气，却未给杯子行为的完整现场。来源乙能证记录与碎杯、未标钥匙的存在，不能自动证钥匙从未放回，也不确定行为故意。无姓名可能是未登记、错放或其他情况，文本没有选出最终一种。若把甲所有句子倒过来读成反面事实，就把怀疑又变成另一套同样过强的断言。\n\n老师请两人区分可信度线索、可核事件与未解问题。自我纠正可能出于推卸，也可能是记忆重构或表达笨拙；作品让读者看到防卫姿态，不等于替人物作心理诊断。登记页未署名与叙述者说按时交回之间有张力，但并不是逻辑上绝对不能同时发生。安把批评改成，叙述者多次把有限线索说成确定结论，并试图控制别人怎样解释道歉与沉默，因此其解释值得质疑；钥匙身份、交回方式和杯子因果仍需保留未知。她在读书笔记里引用转折和限定，说明每项推断的强弱，而不补写管理员后来承认或监控已经拍到等故事外证据。最后小林认为，阅读不可靠叙述的意义，在于看话语怎样组织责任、缩小自身过错或放大他人无知；它不要求读者成为掌握所有真相的法官。保留含混并非放弃判断，而是把有依据的怀疑与无依据的定案分开，让作品的紧张留在可指认的语言关系中，而不是用一个全错标签消除所有值得继续读的部分。",
    vi: "Các nguồn là truyện ngắn và thảo luận hư cấu. A, người kể tự nói: tất nhiên trả chìa đúng giờ. Chẳng gì đáng kể trừ phi cứ hỏi sao sổ không tên. Hôm đó quản lý bận điện thoại, tôi đặt chìa nơi ông thấy, lẽ ra nhớ. Cốc bên bàn tôi không đụng, ít nhất không cố ý. Đèn tắt chốc, tôi cúi nhặt túi giấy, cốc đã đất. Ai bảo nghe tôi xin lỗi thì chỉ cho thấy lịch sự, không cho thấy làm gì. Rời vẫn nghe điện thoại nên chắc ông chưa bao giờ ngẩng. Tôi nhớ rõ, ngoài đặt chìa bên nào hơi mờ, có lẽ cạnh giấy trắng. B là bản công việc xen cùng truyện: tối điện thoại dài vài phút, trang không người ký trả; lao công thấy cốc vỡ dưới bàn, khay có chìa chưa ghi tên. Không giờ lao công vào, không chứng chìa ai, chưa thấy rơi thế nào.\n\nAn nói mỗi câu đều dối, chắc chưa trả, cố tình đập cốc. Lâm nhắc không đáng tin không giấy phép đọc ngược mọi câu. Tất nhiên/chẳng gì đáng kể rồi giải rất nhiều tạo tự bào chữa; không đụng sửa ít nhất không cố ý là đổi lời sự kiện. Từ vẫn có tiếng điện thoại sang quản lý suốt không ngẩng vượt cái tiếng chứng được. Đủ thận trọng với giọng chắc, chưa đầy hiện trường cốc. B hỗ trợ sổ, cốc vỡ, chìa chưa tên, không tự chứng chưa trả, càng không cố ý. Không tên có thể chưa ghi, sai chỗ, việc khác; văn chưa chọn. Đảo mọi A thành sự thật ngược lại là biến nghi ngờ thành bộ khẳng định quá mạnh mới.\n\nCô nhờ tách dấu độ tin, sự kiện kiểm được, câu chưa giải. Tự sửa có thể do đổ trách, cũng có thể dựng lại nhớ hoặc nói vụng; truyện cho thế phòng vệ không là chẩn đoán tâm lý. Sổ thiếu tên căng với trả đúng nhưng không tuyệt đối bất khả cùng xảy ra. An sửa: người kể nhiều lần nói manh mối hạn thành chắc, muốn điều khiển giải xin lỗi/im, nên lời giải đáng hỏi; danh tính chìa, cách trả, nguyên nhân cốc vẫn chưa biết. Ghi chú dẫn chuyển ý/hạn định, nêu suy mạnh/yếu, không bịa quản lý nhận sau hay camera quay rõ ngoài truyện. Lâm kết đọc người kể không đáng tin để thấy lời tổ chức trách nhiệm, giảm lỗi mình, tăng không biết người khác, không bắt độc giả làm quan tòa biết hết. Giữ mơ hồ không bỏ phán đoán, mà tách nghi có căn cứ với kết án không, để sức căng ở quan hệ lời chỉ được thay vì nhãn sai hết xóa chỗ cần đọc tiếp. Khẳng định chưa biết một kết quả không có nghĩa mọi giả thuyết có khả năng ngang nhau hay rằng người kể hoàn toàn vô tội; cả hai cũng vượt văn. Người học nên giữ B là ghi chép hạn chế, không nâng thành mắt nhìn toàn tri chỉ vì nó dùng giọng hồ sơ. Khi giải thích cho bạn đọc khác, cần chỉ đúng chữ nào bộc lộ tự vệ, nguồn nào giúp kiểm điều gì và câu nào chưa có cách kết luận, để cuộc tranh luận dựa lời văn thay phỏng đoán động cơ cá nhân.",
    en: "Both sources are fictional short-story and classroom material. In A, the narrator insists the key was returned on time and says there is nothing to explain unless someone insists on asking why the register lacks a name. The administrator was on the phone; the key was placed somewhere visible and should have been remembered. The narrator denies touching a cup, revising this to not deliberately touching it. The light briefly goes out, a paper bag is retrieved and the cup is already on the floor. An apology supposedly proves only politeness. Continued phone noise on departure becomes certainty that the administrator never looked up. Everything is remembered clearly except the key's side of the desk, probably near white papers. B is an inserted work record: an evening call lasts minutes, the return page has no name, and a cleaner finds a broken cup under the table and an unlabelled key on a tray. Arrival time, key ownership and the cup's fall are unrecorded.\n\nAn concludes that every sentence is a lie, the key never returned and the cup deliberately broken. Lin rejects automatic reversal. The confident opening and lengthy defence conflict; no touching becomes no intentional touching, and phone sound cannot establish an unbroken gaze. These justify caution without supplying the full event. B supports the records and objects, not non-return or intent. An absent name could reflect no entry, misplacement or another cause. The story selects none. Reversing every claim simply creates a new set of excessive certainties.\n\nThe teacher separates reliability cues, checkable events and open questions. Self-correction may reflect evasion, reconstructive memory or awkward expression; defensive language is not a diagnosis. Missing registration and timely return are in tension but not logically incompatible. An's revision questions repeated promotion of limited clues into certainty and efforts to control the meaning of apology and silence, while leaving ownership, return mechanism and cup causation unresolved. Notes quote qualifications and shifts, grading inference rather than inventing later admissions or video. Lin reads unreliability as the organization of responsibility, not a demand that readers become omniscient judges. Preserved ambiguity distinguishes supported suspicion from unsupported verdicts. B's documentary tone is itself no guarantee of complete knowledge. Unknown outcomes establish neither equal probability for every hypothesis nor innocence. A useful discussion points to defensive wording, each source's limited checks and precisely what remains undecidable instead of substituting a personality guess or an all-false label for close reading.",
    objectives: [
      [
        "Nhận ra giọng tự vệ, sửa lời và suy quá phạm vi mà không đảo mọi câu.",
        "Identify defence, revision and overreach without reversing every statement.",
        "识别自辩、改口与越界推断，不把每句反读。",
      ],
      [
        "Tách nghi đáng tin, sự kiện nguồn hỗ trợ và kết quả còn mơ hồ.",
        "Separate warranted doubt, supported events and unresolved outcomes.",
        "区分有据怀疑、来源支持事件与未解结果。",
      ],
    ],
    points: [
      p(
        [
          "Không đáng tin là điều cần phân tích",
          "Unreliability needs analysis",
          "不可靠需要逐项分析",
        ],
        [
          "当然与多解释、没碰→非故意 đều là dấu lời, không chứng trọn ý định. Tiếng điện thoại không mắt quản lý; cần chỉ cầu suy vượt, không chỉ gắn nhãn nói dối.",
          "Certainty with extensive defence and no touch to no intent are verbal cues, not complete proof of intention. Phone sound is not the administrator's gaze; locate overreach rather than merely label lies.",
          "当然与多辩解、没碰改非故意是话语线索，不证明全部意图。电话声不是管理员目光，指出越界而不只贴谎言。",
        ],
        [
          [
            "不可靠不等于每句反面都是真的。",
            "bù kě kào bù děng yú měi jù fǎn miàn dōu shì zhēn de",
            "chưa đáng tin không nghĩa ngược từng câu là thật",
            "Unreliable does not make the opposite of every sentence true",
          ],
          [
            "声音不能证明对方始终没有抬头。",
            "shēng yīn bù néng zhèng míng duì fāng shǐ zhōng méi yǒu tái tóu",
            "âm không chứng người kia suốt chưa ngẩng",
            "Sound cannot establish that the other person never looked up",
          ],
        ],
      ),
      p(
        [
          "Hồ sơ cũng có tầm nhìn",
          "A record also has limits",
          "档案也有视野边界",
        ],
        [
          "B ghi đồ/sổ, không thấy làm rơi hay người nhận. Sổ vắng có thể căng chứ không mâu thuẫn logic tuyệt đối. Giữ nghi có căn cứ không miễn trắng hay định tội.",
          "B records objects and register, not the fall or recipient. An omission may create tension without absolute contradiction. Supported suspicion is neither acquittal nor verdict.",
          "乙记物件与登记，不见落杯或接收。缺名有张力非绝对矛盾，有据怀疑不等于免罪或定罪。",
        ],
        [
          [
            "档案口气不自动变成全知视角。",
            "dàng àn kǒu qì bù zì dòng biàn chéng quán zhī shì jiǎo",
            "giọng hồ sơ không tự thành toàn tri",
            "A record's tone does not make it omniscient",
          ],
          [
            "保留含混不是放弃有依据的判断。",
            "bǎo liú hán hùn bù shì fàng qì yǒu yī jù de pàn duàn",
            "giữ mơ hồ không bỏ phán đoán có căn cứ",
            "Retaining ambiguity does not abandon supported judgment",
          ],
        ],
      ),
    ],
    vocabulary: [
      ["自述", "zì shù", "tự kể", "self-account", "由当事人讲述自己的经历"],
      [
        "自我辩护",
        "zì wǒ biàn hù",
        "tự bào chữa",
        "self-defence",
        "组织语言减轻自身责任",
      ],
      ["推卸", "tuī xiè", "đùn đẩy", "evade", "把可能属于自己的责任移开"],
      ["重构", "chóng gòu", "dựng lại", "reconstruct", "后来重新组织记忆内容"],
      ["防卫", "fáng wèi", "phòng vệ", "defensive", "对外来质疑作保护性回应"],
      [
        "定案",
        "dìng àn",
        "kết luận dứt",
        "settle a verdict",
        "把未决情况确定为一种结果",
      ],
      ["全知", "quán zhī", "toàn tri", "omniscient", "掌握所有事件信息的视角"],
      ["含混", "hán hùn", "mơ hồ", "ambiguity", "无法完全明确的部分"],
      ["故意", "gù yì", "cố ý", "deliberately", "有意识地想造成某事"],
      [
        "始终",
        "shǐ zhōng",
        "suốt từ đầu tới cuối",
        "throughout",
        "整个过程一直如此",
      ],
      ["署名", "shǔ míng", "ghi tên", "sign a name", "在记录中写明姓名"],
      [
        "兼容",
        "jiān róng",
        "có thể đồng tồn tại",
        "compatible",
        "两项说法并非逻辑上不能同真",
      ],
      [
        "张力",
        "zhāng lì",
        "sức căng",
        "tension",
        "不同说法之间引起继续思考的关系",
      ],
      ["限度", "xiàn dù", "mức giới hạn", "limit", "证据允许判断到的程度"],
      ["亲见", "qīn jiàn", "tận thấy", "direct witness", "本人直接看到某事"],
      ["线索", "xiàn suǒ", "manh mối", "cue", "支持某种理解的具体信息"],
    ],
    questions: [
      c(
        "甲怎样修正碰杯的说法？",
        [
          "没碰改成至少非故意",
          "直接承认全部故意",
          "从头完整一致没有修正",
          "乙已证明每个动作",
        ],
        0,
        "改口是可靠度线索，不自动证故意全部过程。",
      ),
      c(
        "电话声被甲用来推出什么过强结论？",
        [
          "管理员始终没抬头",
          "当时有电话声音",
          "某段电话持续",
          "离开时听见声音",
        ],
        0,
        "声音不能观测目光全部过程。",
      ),
      {
        ...c(
          "听课文，乙发现钥匙有什么限制？",
          [
            "未标姓名",
            "确定属于甲且已签名",
            "从来没有任何钥匙",
            "录像证实故意打杯",
          ],
          0,
          "物件存在与归属分开。",
        ),
        skill: "listening",
      },
      c(
        "无归还姓名能直接证明什么？",
        [
          "记录页缺名而非必然未归还",
          "所有钥匙从未回来",
          "杯子一定被甲故意打",
          "所有人记忆都假",
        ],
        0,
        "资料缺项不自动选最终机制。",
      ),
      c(
        "什么做法添加故事外证据？",
        [
          "写监控已拍到完整经过",
          "引用至少非故意的改口",
          "指出记录没有清洁员时间",
          "区分推断与现场未见",
        ],
        0,
        "文本没有监控或后来承认。",
      ),
      c(
        "最合适的阅读判断是什么？",
        [
          "质疑解释过强并保未解事件",
          "每句话反面必真",
          "只要含混就全无罪",
          "乙像档案所以全知",
        ],
        0,
        "保留疑而不滥定案。",
      ),
      t(
        "补全掌握全部事件信息的叙述视角名称：全___。只写汉字。",
        "知",
        "乙的记录口气并不自动拥有这种能力。",
      ),
    ],
    sound: [
      "不可靠不等于每句话的反面都是真的。",
      "bù kě kào bù děng yú měi jù huà de fǎn miàn dōu shì zhēn de",
      [
        "Nhấn 不等于, tách 不可靠 và 每句反面. 可靠 kěkào có k bật hơi cả hai, giữ mức nghi thay định án.",
        "Stress 不等于, separating unreliability from every opposite claim. 可靠 kěkào has aspirated k in both syllables; preserve doubt rather than a verdict.",
        "突出不等于，不可靠与每句反面分组；可靠kěkào两音节k送气，保持怀疑而非定案的程度。",
      ],
    ],
    extraSound: [
      "保留含混不是放弃判断，而是区分证据限度。",
      "bǎo liú hán hùn bù shì fàng qì pàn duàn ér shì qū fēn zhèng jù xiàn dù",
      [
        "Ngắt trước 而是, nhấn 限度. 含混 hánhùn giữ n hai âm, không nhập thành hánghùng.",
        "Pause before 而是 and stress 限度. Retain n endings in 含混 hánhùn rather than ng; keep the evidential limit clear.",
        "而是前停顿，突出限度；含混hánhùn保留n韵尾，不改ng，读清不是放弃而是区分。",
      ],
    ],
    write: [
      "sentence",
      ["声音不能证明他始终没抬头。", "不可靠不等于反面每句都真。"],
    ],
    extraWriting: [
      [
        "Phân tích dấu tự vệ, giới hạn hồ sơ và điều không thể kết án, dẫn lời cụ thể.",
        "Analyze defensive cues, record limits and unresolved outcomes with specific wording.",
        "引用具体措辞分析自辩、档案边界和未决结果。",
      ],
      "甲以当然、没什么可说开头却长篇辩解，又由没碰改至少非故意，并用电话声推出管理员始终没抬头，显示反复把有限线索扩大为确定解释，也在控制道歉含义。这些使叙述值得质疑，不证明所有句子反面都真，更不直接证明故意打杯。乙只记无姓名、碎杯和未标钥匙，没有清洁员时点、钥匙归属与落地过程，档案口气也非全知。无名与按时放回有张力却非绝对不能同真。应区分可靠度线索、可核事件、未知机制，考虑自辩、记忆重构或表达等解释而不作心理诊断，不补监控或后来承认。保留含混不是放弃判断，未知也不等于各假说等可能或人物全无责任。分析应让怀疑强度对应措辞，而不以全错标签消除作品的复杂关系。尤其钥匙放处模糊与记得清楚的并置，也可用来分析他怎样控制确信程度，而非补出钥匙身份。",
    ],
    speak: [
      [
        "Giải thích vì sao đáng nghi nhưng không được đảo hết hay tự định tội.",
        "Explain warranted suspicion without reversing every statement or inventing a verdict.",
        "说明为何值得怀疑，却不能全句反读或自行定案。",
      ],
      "我会引用三处线索：当然配没什么可说却持续自辩；没碰改成至少不是故意；电话声被说成始终没抬头。这支持怀疑甲解释的确定口气，却不告诉我们杯子完整因果。乙有登记缺名、碎杯、未标钥匙，没记录清洁员何时进，也不知归属，不能变成全知结论。无名不必然未放回，没排出真相不表示全无责任或所有解释一样可能。作品允许分析防卫和责任组织，但非诊断人格，不能补监控或管理员承认来解决。保留含混是区分有据怀疑与无据定案，文字张力可继续读，不是每句倒过来就拿到答案，也不因资料少就放弃所有判断。甲一面说全记清，一面不知放哪边，称道歉只为客气，也是可引用的自我组织；但这不确定他当时碰过多少、管理员实际看到什么。读者应把每项观察与它能支持的强度对应，而不是把自信或档案语气当最终裁判。",
    ],
    review: [
      "Nhớ ba dấu độ tin, hai giới hạn nguồn B và một kết án chưa đủ chứng.",
      "Recall reliability cues, B's limits and a verdict not supported by the text.",
      "回想可靠度线索、乙的限制和一个未获支持定案。",
    ],
  },
  {
    title: [
      "So hai bản dịch của đoạn văn gốc",
      "Comparing translations of an original passage",
      "比较原创短段的两种译法",
    ],
    primarySkill: "listening",
    text: "以下短段及两种译法均为本课原创虚构材料。原段：门终于开了。他把等了半天这句话压在舌头下面，笑着问，你还记得今天吗。她没接话，只把湿伞靠到墙边，包里那只纸盒露出一个被雨打软的角。他本来要再说一句，目光落到盒上，又收住了。来源甲是给初学读者的解释式译法，意思是，他等很久所以生气，质问她是否记得约会；她带生日蛋糕来道歉，他看见后马上原谅。来源乙是偏重保留叙述范围的译法，意思是，门终于打开，他把等很久的话忍住，微笑着问她是否还记得今天；她没有回答，放下湿伞，包里纸盒一角被雨浸软，他看见盒子后没把下一句话说完。安初看甲觉得省去猜测、读起来完整，因此一定更忠实；小林认为完整的情节不必来自完整的原文，而可能来自译者补进的联系。\n\n两人先逐项核对。原文明确有等待、笑问、沉默、湿伞、软角纸盒和收住话语，却没有写生日、蛋糕、道歉或已经原谅。笑着问可能压住不满，也可能有其他复杂语气，不能只凭笑就解释为完全愉快，更不能把压在舌下删成已经直接说出等半天。今天可能是特别日子，但文本没有确定是哪一种；盒子可以引出多种想象，不能用最熟悉的故事类型自动填满。甲把几项可能解释固定成事件，既改变了情绪确定程度，也替沉默角色补了意图。乙较少增加这些内容，但仍需讨论目标语里忍住或收回是否恰当表达压与收的区别，不能因为少加事实就自动宣布所有词语都达到最佳效果。\n\n老师请大家为不同目的说明取舍。若是帮助初学者理解情节，解释可放在与译文分开的注释里，写一种可能读法，不应在正文装成确定发生。若是文学展示，停顿和没有接话的节奏需要考虑，逐字保留未必自然，但顺滑也不该以补生日故事换取。安试着将甲中新增内容用不同颜色标出，发现自己以前把熟悉感当作原文已经给的证据。她又把乙的句子朗读，比较把又收住放末尾与提前解释的效果，说明位置变化怎样影响读者先看到什么、何时才知道未说完。这里的朗读比较只是表达分析，不证明纸盒真实装的是什么。最后两人提出，译法评议应分别讨论事实范围、语气程度、动作关系、节奏和解释目的，不只在直译意译二选一。可以肯定甲帮助形成一个假说，却要标明假说身份；也可以肯定乙保留未知，同时继续修辞句。忠实不是补出最像故事的答案，而是让目标读者接近原文提供的线索与空白，不被译者未声明的确信替换，也保留核对的机会。",
    vi: "Đoạn và hai cách dịch là sáng tác hư cấu của bài. Gốc: cửa cuối cùng mở. Anh nén câu đợi nửa ngày dưới lưỡi, cười hỏi em còn nhớ hôm nay không. Cô không tiếp lời, tựa ô ướt tường, trong túi lộ góc hộp giấy mềm mưa. Anh định thêm câu, nhìn hộp lại thôi. A giải cho người mới thành anh chờ lâu giận, chất vấn có nhớ hẹn; cô mang bánh sinh nhật xin lỗi, anh thấy liền tha. B giữ phạm vi hơn: cửa mở, anh nhịn lời đợi, cười hỏi nhớ hôm nay, cô im đặt ô, góc hộp bị mưa, anh nhìn không nói tiếp. An thấy A khỏi đoán, trọn nên chắc trung thành hơn. Lâm nhắc tình tiết trọn có thể do người dịch thêm, không phải văn gốc đủ.\n\nHọ kiểm: có đợi, cười hỏi, im, ô ướt, góc mềm, dừng câu, không có sinh nhật, bánh, xin lỗi, tha. Cười có thể nén không hài lòng hoặc giọng phức khác, không cứ cười là hoàn toàn vui; nén dưới lưỡi cũng không đổi thành đã trực nói chờ nửa ngày. Hôm nay có thể đặc biệt nhưng chưa biết loại, hộp gợi nhiều tưởng không lấp bằng mô típ quen. A đóng cách hiểu có thể thành sự kiện, đổi mức chắc cảm xúc và thêm ý định vai im. B ít thêm hơn nhưng vẫn phải bàn từ đích nhịn/thu lại có đúng phân biệt nén với dừng không; ít bịa không tự mọi chữ tối ưu.\n\nCô yêu cầu nêu đánh đổi theo mục đích. Giúp người mới thì diễn giải trong chú riêng, ghi một cách đọc có thể, không lén làm sự thật trong thân. Trưng văn học thì tính ngắt và nhịp không đáp, giữ từng từ chưa chắc tự nhiên, trôi cũng không đổi bằng truyện sinh nhật. An tô màu phần A thêm, thấy trước lấy quen làm bằng chứng gốc. Bạn đọc B, so đặt lại thôi cuối với giải sớm, xem đổi vị trí làm người đọc thấy gì trước, lúc nào biết chưa nói hết; so đọc chỉ phân biểu đạt, không chứng hộp thật gì. Cuối đánh giá tách sự kiện, mức giọng, quan hệ động tác, nhịp, mục đích, không chỉ chọn dịch sát hay thoát. Công nhận A tạo giả thuyết nhưng đánh dấu nó; khen B giữ chưa biết vẫn sửa câu. Trung thành không tìm đáp giống truyện nhất mà cho người đích tới manh mối và chỗ trống nguồn, không bị độ chắc người dịch chưa khai thay thế. Người học cần chỉ nguyên văn ở mỗi nhận xét: từ nào khiến nghĩ có không hài lòng, hành động nào được nhìn thấy, nhân vật nào chưa nói, và điều nào vẫn là tưởng tượng của người đọc. Nhờ tách tầng, một bản dịch có thể rõ mà không kết thúc thay tác giả, cũng có thể mở mà không biến toàn đoạn thành vô nghĩa. Bài tập không yêu cầu đoán đúng vật trong hộp; yêu cầu giữ giới hạn và giải thích lựa chọn lời bằng chi tiết có thật trên trang.",
    en: "The passage and translations are original fictional material for this lesson. A door finally opens. He keeps the words 'waiting half a day' under his tongue and smiles while asking whether she remembers today. She does not reply, leans a wet umbrella against the wall and reveals a rain-softened corner of a paper box in her bag. His next words stop when he sees it. Source A, an explanatory translation for beginners, makes him angry about waiting and accusing her of forgetting a date; she brings a birthday cake to apologize and is immediately forgiven. Source B retains waiting, restrained speech, the question, silence, umbrella, softened box and unfinished sentence without naming its contents. An finds A complete and thus necessarily more faithful. Lin notes that completeness may come from added connections rather than a complete source.\n\nThey check the inventory. The original specifies neither birthday, cake, apology nor forgiveness. Smiling could restrain irritation or convey another mixed tone, not guaranteed happiness. Words held under the tongue have not been spoken aloud. Today may be significant but is not identified, and a box invites possibilities without authorizing the most familiar plot. A fixes interpretations as events, changes emotional certainty and supplies intent for a silent character. B adds less, but choices for restraining and stopping speech still need evaluation; fewer added facts do not make every word optimal.\n\nThe teacher asks for purpose-sensitive trade-offs. Beginner explanation can be a separate note marked as one possible reading, not a certainty inserted into the main text. Literary display also needs pauses and the rhythm of no reply: word-for-word may be awkward, but smoothness cannot buy a birthday plot. An highlights A's additions and recognizes familiarity mistaken for source evidence. Reading B with the stop at the end rather than an early explanation explores information order, not the box's actual contents. Evaluation separates factual scope, tone strength, action relations, rhythm and explanatory purpose instead of a literal/free binary. A may usefully generate a hypothesis if labelled; B may retain unknowns while still needing stylistic work. Faithfulness brings target readers near the source's clues and gaps rather than replacing them with unannounced certainty. The task asks which wording supports possible irritation, which actions are visible and which character has not spoken, not a correct guess about the box. A translation can be clear without supplying an ending and open without dissolving the entire passage into meaninglessness.",
    objectives: [
      [
        "So phần gốc, suy luận thêm và tác động của nhịp trong hai bản dịch.",
        "Compare source facts, added inferences and rhythm across translations.",
        "比较原文事实、新增推断及两种译文节奏。",
      ],
      [
        "Đánh giá theo mục đích, giữ lời giải thích tách khỏi sự kiện chưa có.",
        "Evaluate by purpose while keeping explanations separate from unprovided events.",
        "按目的评议，把解释与未给事件分开。",
      ],
    ],
    points: [
      p(
        [
          "Quen mô típ chưa phải có trong nguồn",
          "A familiar plot is not source evidence",
          "熟悉情节不等于原文依据",
        ],
        [
          "Ngày đặc biệt và hộp chưa thành bánh sinh nhật, dừng lời chưa tha. Chỉ sự kiện quan sát có trong gốc, suy cảm xúc có thể nhưng phải đánh dấu, không để bản trọn lừa về nguồn.",
          "A day and box do not establish a birthday cake; stopped speech is not forgiveness. Mark emotional readings as possible rather than let a complete story imitate source evidence.",
          "日子盒子不证明生日蛋糕，收话不证明原谅。观察依原文，情绪推断可有但标身份，不以完整故事冒充来源。",
        ],
        [
          [
            "熟悉感不能代替原文给出的证据。",
            "shú xī gǎn bù néng dài tì yuán wén gěi chū de zhèng jù",
            "cảm giác quen không thay chứng cứ nguồn",
            "Familiarity cannot replace evidence provided by the source",
          ],
          [
            "假说可以帮助阅读，但不能装成事件。",
            "jiǎ shuō kě yǐ bāng zhù yuè dú dàn bù néng zhuāng chéng shì jiàn",
            "giả thuyết giúp đọc nhưng không giả sự kiện",
            "A hypothesis may help reading without becoming an event",
          ],
        ],
      ),
      p(
        [
          "Ít thêm vẫn cần sửa lời",
          "Fewer additions still need stylistic review",
          "少加事实仍须修辞",
        ],
        [
          "B giữ điều chưa biết không có nghĩa tốt nhất từng chữ. Có thể thử nhịp, từ nén/dừng, vị trí; chú giải phục vụ mới học tách riêng, không ép sát/thoát thành hai giá trị duy nhất.",
          "B preserves unknowns without making each word best. Test rhythm, restraint and stopping, and information order; separate beginner glosses rather than force a literal/free value binary.",
          "乙保留未知不等于字字最佳，可试节奏、压收动作和位置。初学注释另列，不只按直译意译二分价值。",
        ],
        [
          [
            "少加事实不自动保证措辞最佳。",
            "shǎo jiā shì shí bù zì dòng bǎo zhèng cuò cí zuì jiā",
            "ít thêm sự kiện không tự bảo lời tốt nhất",
            "Fewer invented facts do not ensure optimal wording",
          ],
          [
            "解释目的要与译文身份分清。",
            "jiě shì mù dì yào yǔ yì wén shēn fèn fēn qīng",
            "mục đích giải cần tách vai bản dịch",
            "Separate explanatory purpose from translation status",
          ],
        ],
      ),
    ],
    vocabulary: [
      ["压住", "yā zhù", "nén lại", "hold back", "使要说的话暂不出口"],
      ["舌头", "shé tou", "lưỡi", "tongue", "本段用来表现未说出口的位置"],
      [
        "质问",
        "zhì wèn",
        "chất vấn",
        "accuse in questioning",
        "带追究语气发问",
      ],
      ["接话", "jiē huà", "tiếp lời", "respond verbally", "顺着别人话作回答"],
      ["浸软", "jìn ruǎn", "ngấm mềm", "softened by soaking", "因吸收水而变软"],
      ["收住", "shōu zhù", "dừng lại", "stop oneself", "把正要说出的内容停下"],
      ["原谅", "yuán liàng", "tha thứ", "forgive", "不再责怪对方"],
      ["情节", "qíng jié", "tình tiết", "plot event", "故事里实际叙述的事情"],
      [
        "假说",
        "jiǎ shuō",
        "giả thuyết đọc",
        "reading hypothesis",
        "仍需文本支持的一种解释",
      ],
      ["措辞", "cuò cí", "lời chọn", "wording", "具体选用的词句"],
      [
        "取舍",
        "qǔ shě",
        "được mất chọn",
        "trade-off",
        "为目的选择保留或调整之处",
      ],
      [
        "直译",
        "zhí yì",
        "dịch sát",
        "literal translation",
        "较贴近表层词句的翻译",
      ],
      [
        "意译",
        "yì yì",
        "dịch theo ý",
        "sense translation",
        "按意义关系自然表达",
      ],
      [
        "等价",
        "děng jià",
        "tương đương",
        "equivalent",
        "在特定方面具有相同作用",
      ],
      ["节奏", "jié zòu", "nhịp", "rhythm", "停顿先后与长短形成的效果"],
      [
        "未声明",
        "wèi shēng míng",
        "chưa nói rõ",
        "unannounced",
        "没有明确向读者说明",
      ],
    ],
    questions: [
      c(
        "原文没有明确什么？",
        ["纸盒里是生日蛋糕", "门开与湿伞", "纸盒软角", "看盒后话收住"],
        0,
        "最熟情节也不能替代未给证据。",
      ),
      c(
        "压在舌头下与甲处理有什么差别？",
        [
          "未说的话被甲变成直接质问",
          "原话已明确所有责怪",
          "所有表达都完全相同",
          "原句没有任何等待",
        ],
        0,
        "动作关系被解释确定化，须单独检查。",
      ),
      {
        ...c(
          "听课文，她怎样回应问题？",
          [
            "没接话而放湿伞",
            "明确说抱歉生日快乐",
            "亲口要求原谅",
            "宣布盒子是空的",
          ],
          0,
          "沉默角色意图不应被擅补。",
        ),
        skill: "listening",
      },
      c(
        "乙少加事实是否就字字最佳？",
        [
          "不是，仍需评词序动作和节奏",
          "是，不需再看语言",
          "少加就可删所有语气",
          "必须改成甲所有情节",
        ],
        0,
        "事实范围与修辞质量分开评价。",
      ),
      c(
        "初学解释可以怎样放？",
        [
          "另注一可能读法",
          "正文直接当已发生",
          "所有假说都写确定",
          "删原文使学生不能核对",
        ],
        0,
        "目的可不同，身份不能隐藏。",
      ),
      c(
        "朗读比较能直接证明什么？",
        [
          "帮助分析位置节奏而非盒内容",
          "盒子必装蛋糕",
          "他一定立即原谅",
          "任何译法都无边界",
        ],
        0,
        "表达实验不提供故事外事实。",
      ),
      t(
        "补全按意义关系自然传达原文的处理名称：意___。答案限一个汉字。",
        "译",
        "这个标签不能单独保证忠实或容许补未给事实。",
      ),
    ],
    sound: [
      "熟悉的情节不能代替原文没有给出的事实。",
      "shú xī de qíng jié bù néng dài tì yuán wén méi yǒu gěi chū de shì shí",
      [
        "Ngắt sau 情节, nhấn 不能. 事实 shìshí giữ thanh bốn rồi hai; phân biệt câu quen với nguồn thực.",
        "Pause after 情节 and stress 不能. 事实 shìshí has fourth then second tones; keep familiar plot distinct from provided fact.",
        "情节后停顿，突出不能；事实shìshí四声接二声，分清熟悉故事与原文实际给出的内容。",
      ],
    ],
    extraSound: [
      "少加事实不等于每处措辞都已经最佳。",
      "shǎo jiā shì shí bù děng yú měi chù cuò cí dōu yǐ jīng zuì jiā",
      [
        "Nhấn 不等于, nhóm 每处措辞. 措辞 cuòcí có c bật hơi, 不 và 处 đều rõ để giữ mức đánh giá.",
        "Stress 不等于 and group 每处措辞. 措辞 cuòcí has aspirated c; keep the qualifying scope audible.",
        "突出不等于，每处措辞分组；措辞cuòcí的c送气，保留每处范围，事实准确与词语最优分开。",
      ],
    ],
    write: [
      "sentence",
      ["熟悉情节不能代替原文证据。", "解释应标成可能而不是事件。"],
    ],
    extraWriting: [
      [
        "So hai bản dịch bằng sự kiện, giọng, động tác, nhịp và mục đích.",
        "Compare both translations through facts, tone, actions, rhythm and purpose.",
        "从事实语气动作节奏目的比较两译。",
      ],
      "甲为初学解释补生日蛋糕、道歉和立即原谅，原文只有今天、纸盒、沉默与收话，这些是熟悉故事填入的假说，不是事实。压在舌下未说与已经质问也不同，笑问不单独确定愉快或生气。乙保未知较好，但忍住与收住怎样表达、句末延迟怎样影响节奏仍需修，不是少加就每处最佳。可把甲的有助假说另列注释并标可能，正文保线索空白；朗读比较词序只分析表达，不能证盒内物。评议应分事实范围、语气程度、动作、节奏与用途，不靠直译意译标签二选一。忠实让目标读者接近原文可知与未定，不用译者未声明确信补完结局，也不把开放都改成无意义。尤其乙保留她没接话，不替她解释为何沉默，和他目光落盒又收住形成动作次序，读者先问再看见再停。若把原谅提前，关系便改变，须具体说明而非笼统说更流畅。初译可以修改其事实范围，保留有助新手的解释在旁边而不冒充正文。",
    ],
    speak: [
      [
        "Giải thích khác biệt và đề nghị sửa mỗi bản mà không ép lời giải hộp.",
        "Explain the differences and propose repairs without resolving the box.",
        "解释差别并建议修订，不替原文确定盒内物。",
      ],
      "我先核事实清单。原文有门开、压话笑问、沉默湿伞、纸盒软角和看盒收话，没有生日蛋糕、道歉或原谅，甲增加了人物意图与确定情节。熟悉完整不等于忠实，笑也不只一种情绪，没出口不能变已质问。乙保留范围却仍要看忍住、收住的目标词和句末信息次序，少加不是最佳措辞保证。初学解释可另注一可能读法，文学正文要保停顿与未回答的关系，不用顺滑买生日故事。朗读只比较表达，不确认盒子。评议可分别说范围、语气、动作、节奏、目的，既肯定假说帮助又标身份，不把直译意译标签当最终分数，让目标读者仍能回到原文线索与空白。她没接话与他又收住都是未说的动作，不能因读者喜欢和解就补成互相道歉。也可以把阅读顺序列出来，说明哪种词序使读者过早知道译者假定的结局，怎样修回原文的等待感。",
    ],
    review: [
      "Nhớ bốn điều bản A thêm, một ưu B và một tiêu chí B còn cần sửa.",
      "Recall A's additions, B's strength and a criterion for further revision.",
      "回想甲新增内容、乙优点和乙仍须修订标准。",
    ],
  },
  {
    title: [
      "Sửa luận văn ngắn: tiền đề ngầm và mạch nối",
      "Editing assumptions and cohesion in an argument",
      "修改论述中的隐含前提与衔接",
    ],
    text: "以下为虚构议论文及编辑笔记。来源甲，初稿：学校应把所有晚间学习活动改到网上。上周线上讲座有一百次进入记录，线下读书会只有二十名到场者，显然线上参与是五倍。既然更多人愿意进入，线上也必定有更好学习效果，因此不再需要保留任何实体讨论空间。此外，教室维护要花钱，这进一步证明每个人都会喜欢在家学习。当然，有的同学设备不好，不过他们可以自己想办法解决，所以全部转线上仍是最公平方案。来源乙，资料核对：一百次是平台进入次数，可重复且有测试账户，未给独立参与人数；二十名来自另一主题、另一日期读书会，活动时长不同，没有共同学习检查。维护支出有预算表，但未比较线上支持与网络设备成本，也没有家庭环境偏好调查。设备不便的学生曾提出需要场所，初稿只保留一句设备不好，却删掉了他们具体求助内容。\n\n安作为编辑，先想把显然、因此、此外、当然换得自然一些，让段落读起来不那么生硬。小林提醒，连接词本身不是缺口的根源。五倍比较先混了次数和人数，还假设不同主题日期可直接相除；从进入更多到学习更好，需要效果资料；从维护费到人人喜欢在家，则换了成本与偏好两个问题。即使把因此改成也许，如果最后仍说所有与必定，论证范围没有修好。让步段也不因出现当然不过就真正回应反例：把设备困难推给学生自己，并未说明替代支持是否存在、可用或可承受，反而把需要考虑的人排到结论之外。形式上的衔接可能掩盖实质推论的不连续，句子顺了不等于理由成立。\n\n两人把编辑分成三步。先列主张与隐含前提，不让进入次数替独立人数，删掉无基础的五倍；再按当前资料重写为，有线上接入需求，但无法比较两种活动的实际参与规模和学习效果；最后把改动建议限定为先保留不同入口，在同一目标和较可比条件下补记录参与、学习表现、设备与家庭需求，并算清两类支持成本。这里不是因为原稿有问题，就已经证明实体活动全面更优。需要保留的维护预算也不应因不支持偏好结论而全删，预算可以用于成本段，只是要补线上费用才谈节省。安在修订说明里对每个删改标出是事实核对、前提补充、范围收缩还是结构调整，并把待收数据单列，避免把未来计划写成现有证据。她认为，好的论证编辑既要照顾可读性，也要让读者能看出主张如何一步步被理由支持；修连接词的工作应发生在关系澄清之后，不能用流利文风替不成立的桥梁涂一层看似牢固的油漆。",
    vi: "Đây là bài luận và ghi chú biên tập hư cấu. A bản đầu đòi mọi hoạt động học tối lên mạng. Tuần trước bài nói mạng có một trăm lượt vào, câu lạc bộ đọc trực tiếp hai mươi người, bảo rõ là năm lần. Nhiều người muốn vào thì chắc học tốt hơn nên bỏ mọi phòng bàn trực tiếp. Ngoài ra bảo dưỡng lớp tốn tiền chứng ai cũng thích học nhà. Có người thiết bị kém nhưng tự lo nên tất cả lên vẫn công bằng nhất. B kiểm: một trăm là lượt có lặp và tài khoản thử, chưa người riêng; hai mươi ở chủ đề/ngày khác, độ dài khác, không kiểm học chung. Có bảng phí duy tu, chưa so hỗ trợ mạng/thiết bị hay khảo sở thích môi trường nhà. Người gặp khó đã xin chỗ, bản đầu chỉ giữ thiết bị yếu và xóa lời nhờ cụ thể.\n\nAn muốn thay rõ ràng, vì vậy, ngoài ra, đương nhiên cho câu tự nhiên đỡ cứng. Lâm nhắc gốc không là từ nối. So năm lần trộn lượt/người còn giả hai ngày/chủ đề chia được; từ vào nhiều sang học tốt cần dữ liệu hiệu quả; phí sang ai thích nhà đổi câu hỏi chi phí và sở thích. Đổi vì vậy thành có lẽ mà cuối vẫn mọi/nhất định thì phạm vi chưa sửa. Nhượng bộ có đương nhiên/tuy nhiên không tự đáp phản ví dụ: đẩy khó cho sinh viên chưa nói hỗ trợ thay có thật, dùng được, chịu phí không, lại loại người cần xét khỏi kết luận. Nối hình thức che đứt suy thực, trơn không thành lý.\n\nHọ sửa ba bước: liệt khẳng định/tiền đề, không lượt thay người riêng, bỏ năm lần không căn cứ; theo dữ liệu hiện viết có nhu cầu vào mạng nhưng chưa so quy mô tham dự thực/hiệu quả hai hoạt động. Sau giới hạn đề xuất giữ các lối, cùng mục tiêu/điều kiện so được hơn ghi người, biểu hiện học, thiết bị/nhà, tính chi phí hai kiểu. Bài sai không chứng trực tiếp toàn hơn. Bảng duy tu vẫn giữ cho phần chi phí, không xóa vì không chứng sở thích, nhưng muốn tiết kiệm phải bổ phí mạng. An ghi mỗi sửa thuộc kiểm sự kiện, bổ tiền đề, hẹp phạm vi hay đổi cấu trúc, tách dữ liệu cần thu, không viết kế hoạch tương lai thành chứng hiện. Biên tập luận chăm dễ đọc và cho thấy lý do nâng khẳng định từng bước. Sửa nối sau hiểu quan hệ, không lấy văn trôi sơn cầu hỏng thành chắc. Người đọc còn cần biết mỗi con số đo gì, ai bị so, chuẩn nào đang dùng và rủi ro của việc bỏ nhóm có nhu cầu khác. Nếu chỉ thay giọng chắc bằng vài chữ mềm mà không đổi kết luận, người viết vẫn có thể đưa ra quyết định cũ với lớp dè dặt trang trí. Bài sửa phải nói rõ phần chưa biết và nghĩa vụ thu thêm của đề xuất mới, không tự xem phương án cân bằng là đã được kiểm thành công.",
    en: "These are fictional essay and editorial notes. Source A demands moving every evening learning activity online. Last week's online talk recorded a hundred entries against twenty attendees at a reading group, supposedly five times the participation. More entries become necessarily better learning, eliminating the need for physical discussion space. Classroom maintenance costs then supposedly prove everyone prefers home study. Device difficulties are acknowledged but assigned to students to solve, making total online provision 'fairest'. Source B finds repeated entries and test accounts, no unique-user count, and different themes, dates and durations with no shared learning measure. A classroom-maintenance budget is available as a source document, but it contains no comparison with online learning support, network or device costs, and no survey of preferred home study conditions. Requests for a place from students facing equipment problems have been stripped down to a token acknowledgment.\n\nEditor An initially wants smoother words for obviously, therefore, moreover and of course. Lin locates deeper gaps. The fivefold comparison mixes entries and people and assumes different events can be divided directly. Entries to learning needs outcome evidence; cost to universal preference changes the question. Substituting perhaps for therefore does not repair a conclusion still saying every and necessarily. Concession words do not answer a counterexample when the alternative support's existence, usability and affordability remain unspecified. Formal cohesion can mask a broken inference.\n\nThey first list claims and hidden premises, separate units and remove the unsupported ratio. Next they report online demand without claiming comparative attendance or learning success. Finally they propose retaining different entries while collecting more comparable records of participation, performance, devices, home needs and both support costs under a shared goal. The original failure does not prove universal superiority for in-person activity. Nor should the maintenance budget disappear because it cannot establish preference: it belongs in a cost argument supplemented by online expenditure. Each change is labelled factual check, premise, scope or structure, with future data kept distinct from existing evidence. Good editing supports readability while exposing how reasons support claims. Connectors are revised after relationships are clarified, rather than fluent language painting over a broken bridge. Readers should see what numbers measure, who is compared, which standard applies and what excluding differently situated learners risks. Softer wording cannot decorate an unchanged absolute decision. The revised recommendation still carries its own evidence responsibilities; sounding balanced does not mean it has already been tested successfully.",
    objectives: [
      [
        "Tìm tiền đề ngầm, đổi thước đo và bước suy không được hỗ trợ.",
        "Identify hidden premises, shifted measures and unsupported inferences.",
        "识别隐含前提、计量转换与无据推论。",
      ],
      [
        "Sửa quan hệ và phạm vi trước từ nối, giữ loại sửa và dữ liệu chờ.",
        "Repair relations and scope before connectors, labelling changes and pending evidence.",
        "先修关系范围再改衔接，标修改类型和待收资料。",
      ],
    ],
    points: [
      p(
        [
          "Từ nối không dựng được cầu chứng cứ",
          "Connectors cannot build an evidential bridge",
          "连接词不能替证据搭桥",
        ],
        [
          "因此 có vẻ kết quả nhưng không tạo dữ liệu học; 此外 thêm phí không tạo sở thích. Tách câu hỏi và đơn vị, không để làm mềm một chữ giữ khẳng định tất cả.",
          "Therefore does not create learning data, and moreover about cost does not create preference. Separate questions and units rather than soften a word around an absolute conclusion.",
          "因此不产生学习数据，此外加成本不产生偏好。分问题单位，不用一个软词装饰全部结论。",
        ],
        [
          [
            "衔接顺畅不等于推论成立。",
            "xián jiē shùn chàng bù děng yú tuī lùn chéng lì",
            "mạch nối trơn không nghĩa suy luận đúng",
            "Smooth cohesion does not validate an inference",
          ],
          [
            "次数与人数不能直接相除比较。",
            "cì shù yǔ rén shù bù néng zhí jiē xiāng chú bǐ jiào",
            "lượt và người không chia thẳng để so",
            "Entry counts and people cannot be divided directly for comparison",
          ],
        ],
      ),
      p(
        [
          "Phản ví dụ cần được đáp thực",
          "A counterexample needs a substantive response",
          "反例需要实质回应",
        ],
        [
          "承认困难 rồi tự lo không cung hỗ trợ. Giữ ngân sách đúng phần chi phí, không xóa hết dữ liệu hay đảo kết thành trực tiếp luôn tốt; đề xuất mới cũng cần đo.",
          "Acknowledging difficulty then saying cope supplies no support. Keep the budget in its cost role; neither delete it nor reverse into universal in-person superiority. The new proposal also needs testing.",
          "承认困难再说自理不提供支持。预算保在成本部分，不全删也不反转为线下全优，新建议同样待测。",
        ],
        [
          [
            "让步词出现不等于问题已获回应。",
            "ràng bù cí chū xiàn bù děng yú wèn tí yǐ huò huí yìng",
            "có từ nhượng không nghĩa vấn đề đã đáp",
            "Concession words do not establish that a concern is addressed",
          ],
          [
            "保留数据价值，但限制它能支持的结论。",
            "bǎo liú shù jù jià zhí dàn xiàn zhì tā néng zhī chí de jié lùn",
            "giữ giá trị dữ liệu, giới hạn điều nó đỡ",
            "Retain data's value while limiting the conclusion it supports",
          ],
        ],
      ),
    ],
    vocabulary: [
      ["衔接", "xián jiē", "mạch nối", "cohesion", "语句之间表面的连接方式"],
      [
        "隐含前提",
        "yǐn hán qián tí",
        "tiền đề ngầm",
        "implicit premise",
        "推论需要但未明说的条件",
      ],
      [
        "量表",
        "liàng biǎo",
        "thang đo",
        "measurement scale",
        "按一致项目衡量表现的工具",
      ],
      ["相除", "xiāng chú", "chia hai số", "divide", "把两数量作除法"],
      [
        "口径",
        "kǒu jìng",
        "cách xác định thống kê",
        "counting definition",
        "记录所采用的范围单位",
      ],
      ["维护", "wéi hù", "duy tu", "maintenance", "使设施继续可用的工作"],
      ["预算", "yù suàn", "ngân sách", "budget", "计划费用的记录"],
      [
        "反例",
        "fǎn lì",
        "phản ví dụ",
        "counterexample",
        "使普遍主张需再考虑的情况",
      ],
      [
        "实质",
        "shí zhì",
        "thực chất",
        "substantive",
        "涉及真正问题而非表面形式",
      ],
      [
        "可承受",
        "kě chéng shòu",
        "chịu được",
        "affordable or manageable",
        "在资源范围内能承担",
      ],
      ["收缩", "shōu suō", "thu hẹp", "narrow scope", "把过大的判断范围减少"],
      ["替代", "tì dài", "thay thế", "substitute", "代替另一种证据或安排"],
      ["推论", "tuī lùn", "suy luận", "inference", "由理由走到结论的过程"],
      ["生硬", "shēng yìng", "cứng gượng", "awkward", "语言不够自然流畅"],
      ["粉饰", "fěn shì", "tô che", "gloss over", "用表面好看掩盖缺点"],
      [
        "可读性",
        "kě dú xìng",
        "tính dễ đọc",
        "readability",
        "读者能否顺利理解文字",
      ],
    ],
    questions: [
      c(
        "五倍比较先有什么问题？",
        [
          "进入次数与到场人数单位混合",
          "两个都已独立人数",
          "全部主题日期相同",
          "两边学习效果已校准",
        ],
        0,
        "单位与活动条件都不可直接替换。",
      ),
      c(
        "维护费能够直接证明什么？",
        [
          "不能单独证明人人偏好在家",
          "所有人都喜欢家庭环境",
          "线上没有任何费用",
          "全部支持成本已算清",
        ],
        0,
        "成本与偏好是不同问题。",
      ),
      {
        ...c(
          "听课文，线上进入记录有什么成分？",
          [
            "重复进入和测试账户",
            "只有独立真实学生",
            "所有人完整长期成绩",
            "全校家庭偏好",
          ],
          0,
          "记录范围是比较的前置问题。",
        ),
        skill: "listening",
      },
      c(
        "把因此改也许为什么可能仍不够？",
        [
          "结论仍用所有必定等强范围",
          "也许永远表示肯定",
          "所有逻辑可由一词修好",
          "无需查隐含前提",
        ],
        0,
        "关系及范围必须实质修正。",
      ),
      c(
        "对设备困难让学生自己解决怎样评价？",
        [
          "未证替代支持存在可用可承受",
          "已充分回应所有困难",
          "已测每个家庭环境",
          "不再有群体被忽视",
        ],
        0,
        "形式让步不等于处理反例。",
      ),
      c(
        "正确编辑次序是什么？",
        [
          "列主张前提，修关系范围，再顾词句",
          "先顺文风就全证明",
          "原稿错所以线下必全优",
          "删所有预算反应过度",
        ],
        0,
        "保持证据适用价值和新提案验证责任。",
      ),
      t(
        "补全让语句先后连贯的表达方式名称：衔___。只写汉字。",
        "接",
        "它流畅不能代替推论有相应依据。",
      ),
    ],
    sound: [
      "连接词更自然，不代表隐含前提已经成立。",
      "lián jiē cí gèng zì rán bù dài biǎo yǐn hán qián tí yǐ jīng chéng lì",
      [
        "Ngắt tại 不代表, nhấn 隐含前提. 成立 chénglì dùng ch bật hơi, giữ ng cuối; lời trôi khác lập luận đủ.",
        "Pause at 不代表 and emphasize 隐含前提. 成立 chénglì has aspirated ch and final ng; fluency differs from a supported premise.",
        "不代表处分组，突出隐含前提；成立chénglì的ch送气并保留ng韵尾，文风与论证分清。",
      ],
    ],
    extraSound: [
      "让步要回应反例，而不只是加一个不过。",
      "ràng bù yào huí yìng fǎn lì ér bù zhǐ shì jiā yī gè bù guò",
      [
        "Nhấn 回应 và 不只是. 不过 khi nối thường bú guò, chú giải giữ bù; 不 chỉ là từ trang trí.",
        "Stress 回应 and 不只是. In connected 不过, 不 normally becomes bú; annotations retain bù. The connector is not substantive treatment.",
        "突出回应、不只是；不过连读不常变bú，注音保留bù，不能只用连接词替代实质回应。",
      ],
    ],
    write: [
      "sentence",
      ["衔接顺畅不等于推论成立。", "次数与人数要先区分口径。"],
    ],
    extraWriting: [
      [
        "Sửa luận điểm, thước đo và phản ví dụ, đánh dấu dữ liệu còn thiếu.",
        "Revise claims, measures and the counterexample while identifying missing evidence.",
        "修主张计量与反例，并标待补资料。",
      ],
      "原稿以一百进入次数比二十到场人，混单位且跨主题日期，五倍无基础；进入更多也不证明学习更好。维护预算可说明成本一部分，不说明每人喜欢在家，线上支持费用仍未比较。设备让步只说自理，未核替代能否取得使用承受，不能就称最公平。应先列主张和隐含前提，删夸比，写成有线上接入线索而实际规模效果未可比；再提保留不同入口、在共同目标下补参与、表现、家庭设备与两类成本。新方案也待验证，原稿不足不证明线下全优。可读性可改，但显然因此换也许而仍留所有必定不足，需修范围和推论。预算留在适当段，未来计划另标，不用流畅粉饰无据桥梁。还须恢复被删学生求助，而非把困难写成可忽略附注；他们需要场所的声音是结论应处理的反例，不能仅由一个不过带过，还应核实。",
    ],
    speak: [
      [
        "Giải thích ba lỗi suy và cách sửa trước khi chỉnh từ nối.",
        "Explain three inference errors and repairs before polishing connectors.",
        "说明三处推论错误及改衔接前的修法。",
      ],
      "我先不只换因此。此外和当然的问题在背后。第一，次数含重复测试，不能除另一活动人数说五倍；第二，进入不等学习效果，需同目标可比表现；第三，维护成本不能证明人人家庭偏好，还缺线上费用与设备需要。让步说设备者自理也没提供可用可承受支持。改稿要列前提、核单位、缩结论，再安排补数和有限建议，预算可保在成本用途，不因不证偏好全删。也不因原稿错反证线下必优。最后再调词序衔接，软一个词不能留所有必定，平衡的新方案同样承担验证。每项说明事实核对、补前提、缩范围或结构，让读者追理由而不只感觉流畅。被删学生希望有场所，要恢复其具体内容；仅说他们有困难却自己解决，并未回答支持在哪里、代价谁负。实际效果与偏好还未测，建议也不能假装已经获得所有人的同意。",
    ],
    review: [
      "Nhớ ba cầu nối thiếu, một dữ liệu vẫn có giá trị và trình tự sửa.",
      "Recall missing bridges, a still-useful datum and the revision order.",
      "回想三处缺桥、一项仍有价值资料和修订顺序。",
    ],
  },
  {
    title: [
      "Giải thích khái niệm cho hai nhóm, giữ cùng giới hạn",
      "Explaining a concept to two audiences without distorting limits",
      "向两类听众解释概念而不歪曲边界",
    ],
    text: "以下是虚构校园取号系统的两份说明。来源甲面向第一次使用者：保存申请后，页面会给一个收件编号。若网络中断后不确定是否保存成功，请使用同一个编号查询或重试，不要另开多份相同申请。系统会识别相同编号的重复操作，尽量避免同一件事被重复登记；页面没收到回复，不一定代表系统没保存。若用新编号再交，可能被当成另一份。来源乙面向协助测试的学生：系统把编号与申请者、操作内容绑定，相同编号和相同内容可返回原处理结果；相同编号内容不同应拒绝。编号判重不保证申请一定获批，也不保证所有外部环节只执行一次，尤其没有列入此机制的人工联系仍需另行核对。两份说明都是课堂设计，不宣称已运行产品具备这些能力。安负责把它们介绍给新生和技术社团，起初想对新生说按重试永远不会出错，对社团说系统实现了全局一次且仅一次。小林指出，两句都把有限的重复识别扩成无条件保证。\n\n他们先找共同核心：同一件操作保留同一身份，重复请求不应被误当成全新事情；但成功登记、回应到达、业务批准和外部动作是不同状态。对新生，安用领号后回柜台查询作比，说明没听到回答时先查原号，不要马上抽一堆新号，并补充这个例子只是帮助理解身份，不表示所有柜台或所有软件都如此。新生不需要先学事务边界这些词，仍需要知道何时保持原号、改了内容怎么办和遇到不明确结果向谁询问。对技术社团，她再解释编号不能脱离所有者与载荷随便复用，应检验相同重试与冲突提交，也应观察回应丢失后能否读回原结果，而不是只测顺利单次操作。机制范围以外的邮件、人工处理或其他系统不能因这个名字就被算成已经去重。\n\n老师让两组互相复述。新生把按同号重试理解成任何错误都不用管，安指出拒绝、权限变化与内容冲突仍可能需要处理；技术组有人把绑定载荷理解成应把私人内容放进公开编号，安澄清这里讲服务端核对关系，不要求把敏感信息编码到可见标记。两种听众需要不同深度，却不应获得互相矛盾的确定程度。安最后为两版列共同不能删的三点：回应不明不等于未保存，同号不是随便换内容的通行证，判重不是批准或外部全流程一次保证。技术细节可以分层，不确定性与安全边界不能因对方初学就消失。她认为，简化应减少词语负担、增加可执行的判断，而不是以更强的承诺换取好懂；更专业的版本也不应堆术语显得可靠，要让读者知道机制覆盖什么、怎样验证以及仍须另查哪里。",
    vi: "Đây là hai chỉ dẫn hệ thống lấy mã trong trường hư cấu. A cho người mới: lưu đơn xong trang cấp mã nhận, mạng ngắt không rõ đã lưu thì dùng cùng mã tra hoặc thử lại, đừng mở nhiều đơn giống. Hệ thống nhận thao tác lặp mã, tránh đăng ký trùng; trang chưa nhận trả lời không chắc hệ thống chưa lưu, nộp mã mới có thể thành đơn khác. B cho sinh viên hỗ trợ thử: mã gắn người gửi và nội dung, cùng mã/cùng nội dung trả kết quả cũ, cùng mã khác nội dung phải từ chối. Chống lặp không bảo đơn được duyệt, không bảo mọi khâu ngoài chỉ làm một lần, liên hệ người không trong cơ chế cần kiểm riêng. Đây là thiết kế lớp, không tuyên sản phẩm thật đã có khả năng. An giới thiệu cho mới và câu lạc bộ kỹ thuật, đầu muốn nói bấm lại mãi không lỗi, bên kỹ thuật thành toàn cục đúng một lần. Lâm chỉ cả hai đều phóng nhận lặp giới hạn thành bảo đảm vô điều kiện.\n\nHọ tìm lõi chung: cùng thao tác giữ cùng danh tính, lặp không thành việc mới, nhưng đăng ký thành, trả lời tới, duyệt nghiệp vụ, hành động ngoài là trạng thái khác. Với mới, An ví giữ số về quầy hỏi, chưa nghe trả thì tra số cũ đừng rút chùm số; nhắc ví chỉ giải danh tính, không nói mọi quầy/phần mềm đều vậy. Người mới không cần học từ ranh giao dịch trước, vẫn cần biết lúc giữ mã, đổi nội dung sao, kết quả mờ hỏi ai. Với kỹ thuật giải mã không rời chủ và dữ liệu tùy dùng lại, cần thử lặp cùng và gửi xung, xem mất trả lời còn đọc lại kết cũ không, đừng chỉ một lần trơn. Email, người xử lý, hệ khác ngoài cơ chế không vì tên cơ chế mà tính đã chống trùng.\n\nCô nhờ hai nhóm nói lại. Mới hiểu cùng mã là khỏi lo mọi lỗi; An nhắc từ chối, quyền đổi, nội dung xung vẫn phải xử. Kỹ thuật có bạn hiểu gắn nội dung là bỏ dữ liệu riêng vào mã công khai, An làm rõ quan hệ được máy chủ đối chiếu, không yêu cầu mã hóa nhạy cảm thành dấu thấy được. Khác sâu không cho chắc mâu thuẫn. Hai bản cùng giữ ba điều: phản hồi mờ không nghĩa chưa lưu, mã không giấy phép đổi nội dung, chống trùng không duyệt hay bảo một lần toàn bộ ngoài. Có thể chia tầng kỹ thuật, không xóa an toàn/bất định vì mới. Đơn giản là bớt gánh từ, thêm quyết định làm được, không đổi lời hứa mạnh lấy dễ. Chuyên cũng không chất thuật ngữ giả tin, phải biết bao gì, kiểm sao, còn tra đâu. Cả hai nhóm đều cần phân ví von và khả năng được nêu, biết giới hạn thuộc thiết kế này chứ không tự áp vào mọi hệ thống, và không xem một tên kỹ thuật là bằng chứng đã kiểm các trường hợp lỗi thật.",
    en: "These are fictional campus queue-system explanations. Source A addresses first-time users: a saved request receives a reference. After a network interruption, query or retry with the same reference rather than open several identical requests. Repeated operations with the same reference are recognized to avoid duplicate registration. No reply does not necessarily mean no save; a new reference may create another request. Source B addresses student testers: the reference is bound to the applicant and payload, identical retries return the original result and changed content under one reference is rejected. Deduplication guarantees neither approval nor single execution throughout external stages; manual contact outside the mechanism needs separate checks. Both are classroom designs, not claims of verified product capability. An initially promises novices that Retry can never fail and technicians global exactly-once execution. Lin identifies expanded, unconditional assurances.\n\nThe common core preserves one operation's identity without treating repetition as new work. Registration, response delivery, business approval and external effects remain distinct. For novices, An compares retaining a queue ticket when asking the desk again after an unheard reply, explicitly limiting the analogy rather than generalizing to all desks or software. Transaction terminology may be unnecessary, but users need to know when to retain the reference, what content changes mean and whom to ask about ambiguity. For technical listeners, references remain tied to owner and payload. Tests should include matching retries, conflicting submissions and lost replies followed by reading the original result, not just a smooth single operation. Email, manual work and other systems outside the mechanism are not deduplicated by its name.\n\nWhen the teacher asks both groups to explain the process back in their own words, two errors emerge: novices assume every failure can be ignored, while a tester thinks payload binding means putting private content into a public reference. An restores handling for rejection, changed permissions and conflicts, and clarifies server-side comparison without publicly encoding sensitive information. Different depth must not mean contradictory certainty. Both explanations retain three limits: no reply need not mean no save; one reference does not permit arbitrary content changes; deduplication is not approval or a guarantee across external workflows. Simplification reduces vocabulary burden and adds usable decisions without stronger promises. Technical language also needs scope and verification rather than jargon as credibility. Each audience should distinguish analogy from the described mechanism, a classroom design from a verified deployment and a test plan from evidence that failure cases have already passed.",
    objectives: [
      [
        "Giải thích một lõi cho hai nhóm bằng độ sâu khác, không mâu thuẫn giới hạn.",
        "Explain one core at different depths without contradictory limits.",
        "用不同深度讲同一核心而不矛盾边界。",
      ],
      [
        "Giữ danh tính thao tác, trạng thái khác và ranh giới cơ chế.",
        "Preserve operation identity, distinct states and the mechanism's boundary.",
        "保留操作身份、状态区别和机制范围。",
      ],
    ],
    points: [
      p(
        [
          "Chia tầng từ, không chia sự thật",
          "Layer vocabulary, not truth",
          "分层词语而不分裂事实",
        ],
        [
          "Người mới cần hành động, kỹ thuật cần owner/payload/khung kiểm, cả hai không được bảo không lỗi. Ví quầy chỉ giải cùng mã, không áp mọi dịch vụ.",
          "Novices need actions; testers need owner, payload and checks. Neither gets a no-failure promise. The desk analogy explains identity rather than every service.",
          "初学需行动，技术需所有者载荷与检查，两边都不能保证无错。柜台比喻只解释身份，不推广所有服务。",
        ],
        [
          [
            "不同深度不应带来矛盾的确定程度。",
            "bù tóng shēn dù bù yīng dài lái máo dùn de què dìng chéng dù",
            "khác sâu không nên đem chắc mâu thuẫn",
            "Different depth should not create contradictory certainty",
          ],
          [
            "回应未到不等于记录未存。",
            "huí yìng wèi dào bù děng yú jì lù wèi cún",
            "trả chưa tới không nghĩa ghi chưa lưu",
            "A missing response does not establish an unsaved record",
          ],
        ],
      ),
      p(
        [
          "Tách khâu và giữ riêng tư",
          "Separate stages and retain privacy",
          "分环节并保隐私",
        ],
        [
          "Nhận lặp chỉ trong phạm vi, không duyệt hay toàn bộ ngoài. Bind trên máy chủ không mã công khai dữ liệu riêng; kiểm lỗi thật không chỉ nhãn cơ chế.",
          "Deduplication has scope, not approval or every external effect. Server-side binding is not public encoding of private data; verify failures rather than the mechanism's label.",
          "判重有限范围，不是批准或全部外部效果。服务端绑定不等于公开私密载荷，需验故障而非只看机制名。",
        ],
        [
          [
            "判重不等于批准，也不涵盖全部外部步骤。",
            "pàn chóng bù děng yú pī zhǔn yě bù hán gài quán bù wài bù bù zhòu",
            "chống trùng không duyệt, không bao mọi bước ngoài",
            "Deduplication is neither approval nor coverage of every external step",
          ],
          [
            "绑定内容不要求公开编码私人信息。",
            "bǎng dìng nèi róng bù yāo qiú gōng kāi biān mǎ sī rén xìn xī",
            "gắn nội dung không yêu cầu công khai mã thông tin riêng",
            "Binding content does not require publicly encoding private information",
          ],
        ],
      ),
    ],
    vocabulary: [
      [
        "判重",
        "pàn chóng",
        "nhận trùng",
        "deduplicate",
        "识别同一操作的重复请求",
      ],
      ["载荷", "zài hè", "nội dung gửi", "payload", "请求携带的操作内容"],
      ["绑定", "bǎng dìng", "gắn kết", "bind", "把身份和相应内容关联"],
      ["冲突", "chōng tū", "xung đột", "conflict", "同一身份却使用不同内容"],
      [
        "事务边界",
        "shì wù biān jiè",
        "ranh giao dịch",
        "transaction boundary",
        "一项原子处理所覆盖的范围",
      ],
      ["重试", "chóng shì", "thử lại", "retry", "在结果不明等情况下再次请求"],
      [
        "去重",
        "qù chóng",
        "loại trùng",
        "remove duplicates",
        "避免同件事重复登记",
      ],
      ["全局", "quán jú", "toàn cục", "global", "超出局部机制的整个范围"],
      [
        "恰好一次",
        "qià hǎo yī cì",
        "đúng một lần",
        "exactly once",
        "在明确范围内仅发生一次的主张",
      ],
      ["敏感", "mǐn gǎn", "nhạy cảm", "sensitive", "不宜向无关者公开的"],
      ["层次", "céng cì", "tầng sâu", "level", "解释细节的不同深度"],
      ["术语", "shù yǔ", "thuật ngữ", "term", "专业领域使用的词"],
      ["拒绝", "jù jué", "từ chối", "reject", "不接受当前请求"],
      ["权限", "quán xiàn", "quyền hạn", "permission", "可执行某动作的范围"],
      ["范围", "fàn wéi", "phạm vi", "scope", "机制实际覆盖的边界"],
      ["验证", "yàn zhèng", "xác thực kiểm", "verify", "通过实际条件检查主张"],
    ],
    questions: [
      c(
        "来源甲为何建议保留原编号？",
        [
          "不把重复操作误作新申请",
          "保证任何请求必批",
          "所有外部人也只执行一次",
          "随便改内容都可接受",
        ],
        0,
        "身份稳定的用途不应扩大。",
      ),
      c(
        "相同编号但内容不同怎样？",
        [
          "按乙应拒绝",
          "自动覆盖原结果",
          "当完全一致处理",
          "向全体公开私人内容",
        ],
        0,
        "机制绑定内容，不能随意重用。",
      ),
      {
        ...c(
          "听课文，回应丢失可以推出什么？",
          [
            "不能确定记录未保存",
            "必定完全未处理",
            "一定全部批准",
            "无需再问任何状态",
          ],
          0,
          "结果与回应到达是两事。",
        ),
        skill: "listening",
      },
      c(
        "技术测试应该包含什么？",
        [
          "匹配重试冲突及丢回应后读回",
          "只看一次顺利完成",
          "所有外部步骤都不用测",
          "只说全局一次标签",
        ],
        0,
        "检验与机制范围相匹配。",
      ),
      c(
        "绑定载荷意味着什么？",
        [
          "服务端对照关系不必公开私密信息",
          "私人内容必须编码公开号",
          "任何权限变化可忽视",
          "可替人工所有承诺",
        ],
        0,
        "技术细节不能误导为隐私泄露要求。",
      ),
      c(
        "对两群体解释的共同原则是什么？",
        [
          "词深可不同，限度不可矛盾",
          "新手可获无条件保证",
          "术语越多越不需验证",
          "比喻适用一切柜台",
        ],
        0,
        "简化不能增强承诺。",
      ),
      t(
        "补全结果不明时再次提交同一操作的动作：重___。只写汉字。",
        "试",
        "需要保留身份并核对状态，而非任意多开新申请。",
      ),
    ],
    sound: [
      "回应未到不等于记录未存，先查原编号。",
      "huí yìng wèi dào bù děng yú jì lù wèi cún xiān chá yuán biān hào",
      [
        "Tách hai trạng thái, nhấn 不等于. 未存 wèicún có c bật hơi và n cuối; 原编号 là cùng mã, không bấm mở mới.",
        "Separate the states and stress 不等于. 未存 wèicún has aspirated c and final n; 原编号 means the original reference.",
        "两状态分组，突出不等于；未存wèicún的c送气并有n韵尾，原编号完整，别读成新开申请。",
      ],
    ],
    extraSound: [
      "判重不等于批准，机制范围也需要说明。",
      "pàn chóng bù děng yú pī zhǔn jī zhì fàn wéi yě xū yào shuō míng",
      [
        "判重 pànchóng có 重 đọc chóng, khác zhòng trọng lượng. Nhấn 不等于, ranh giới chức năng phải rõ.",
        "重 in 判重 pànchóng is chóng rather than zhòng for weight. Stress 不等于 and preserve the functional limit.",
        "判重pànchóng的重读chóng，不是重量zhòng；突出不等于，机制边界按意群读清。",
      ],
    ],
    write: [
      "sentence",
      ["回应未到不等于记录未存。", "判重不是批准或全局保证。"],
    ],
    extraWriting: [
      [
        "Viết hai tầng giải thích với cùng lõi và ba giới hạn giữ.",
        "Write two explanatory levels sharing the core and three retained limits.",
        "写两层解释，保留同一核心及三边界。",
      ],
      "给新生可用留号回柜台查询作比：不明保存结果先查原号，别抽新号开多份，但例子不保证所有柜台如此。仍需知道改内容可能冲突、拒绝权限等须处理。给技术组再说明编号绑定所有者与载荷，匹配返回原结果、不同内容拒绝，测重试冲突和丢回应读回。两版共同保回应不明非未存、同号不可任意换内容、判重非批准或所有外部环节一次保证。绑定在服务端核对，不要求把隐私编码公开号。技术可分层，边界不可分裂；请两组复述纠正忽略错误与公开敏感内容的误解。术语或比喻都不替测试，课堂设计不宣称现有产品已运行。简化减少词负担并增加可执行判断，不能用更强承诺换好懂，也不以专业词堆出可靠感。若仍不清结果，应指向相应查询与负责者，而不是让使用者反复新开编号。学习者知道何时停下来问，比记住一个恰好一次名称更有实际帮助。",
    ],
    speak: [
      [
        "Giải thích cho hai nhóm và sửa hai hiểu nhầm mà không mở rộng khả năng.",
        "Explain to both groups and correct their misunderstandings without expanding capability.",
        "向两组解释并纠正误解，不扩大能力。",
      ],
      "核心是同操作保身份，回应没到不代表没保存。新生可听保原号查询的柜台比喻，知道别新开多份、内容变要问、拒绝也须处理，不必先学事务词。技术组补编号与所有者载荷绑定，测相同重试、不同内容冲突、丢回应读回。判重只在说明范围，不等于业务批准或人工邮件等全部外部一次；绑定也不把私密内容放公开编号。两边细节深浅不同，不能给新生永不出错、给技术全局保证。请复述检查，区分设计与已验、例子与能力。简化是更容易正确行动而非删安全或不确定条件，专业说明同样要说范围怎样验证，不凭名称代替证据。批准、保存与回应到达分别列出，新生也要知道遇到内容变化应停止原重试并问，不是一有错误都忽略。机制之外的人工作业仍需另查，不能把局部重复识别说成整个流程都绝无重复。",
    ],
    review: [
      "Nhớ lõi chung, ba giới hạn và một hiểu nhầm mỗi nhóm.",
      "Recall the common core, retained limits and each audience's misunderstanding.",
      "回想共同核心、边界及两组各一误解。",
    ],
  },
  {
    title: [
      "Đánh giá đề xuất khi điều kiện đổi và dữ liệu chưa đủ",
      "A recommendation under changing conditions and incomplete evidence",
      "在条件变化和证据不全时评估建议",
    ],
    primarySkill: "listening",
    text: "以下为虚构校园阅读周的方案记录。来源甲，周一的场地比较：周六预计三十人参加朗读，室外花园可坐四十人，不用租金，下午有树荫；室内乙室最多二十五人，需要两名志愿者提前布置。天气信息当时只提示可能有短时小雨，组织者据此建议优先花园，若雨明显再考虑搬入。来源乙，周四的更新：报名已达三十八人，天气更新提示周六下午有较强降雨可能，花园入口旁还临时封了一段通道；乙室容量仍二十五，另一间可容四十人的丙室尚未得到使用确认，而且需要费用，预算里没有这项。小陈认为周一已经同意优先花园，改变建议就是反复无常；另一位同学则要把丙室写成已订好，因为先说肯定更能让参与者安心。安指出，前者把有条件的早期建议冻成永远正确，后者把可能替代当成已落实，都没有把新增信息带进决定。\n\n她先将不变要求和变化条件分开。不变的是希望已报名者能获得清楚安排、实际容量不能虚报、未知场地不能称已确认；变化的是人数、降雨风险、通道与可用替代。周一方案在当时三十人和弱降雨信息下可以理解，但这不保证周四仍合适，也不意味着当时每项风险都被充分查过。新的降雨可能不是已经发生的事实，却足以让仅靠临时搬入二十五人室的后备暴露不足。若要保留三十八人的共同活动，需要核实丙室权限费用与布置人手，或与参与者说明拆场、改时等可选办法，而不是把十几人悄悄排除后仍说原计划不变。安请负责者周五中午前确认丙室能否用及费用来源，另由一人核对通道开放条件，周五两点统一发布已核实安排；若未确认，公告须诚实标明备选与后续时间，不能把通知截止本身当作场地批准。\n\n小林问，这样会不会过于谨慎，永远只能说不知道。安回答，证据不全仍可以有行动建议，但要说明依赖何种条件、失败时由谁改动，以及还有什么问题来不及核实。她建议立即停止宣传雨天全部可进乙室，因为这与已知容量矛盾；同时不替学校或天气信息作绝对安全保证，不把一般降雨提示变成专业风险结论。小范围观察不能解决报名与房间人数的算术，也不能用自愿二字掩盖参与者未获清楚选择。最后他们把建议写成可更新的决定记录，列周一依据、周四变化、当前优先核查和下一次发布节点。修订不再被当作丢脸，坚定也不再等于坚持旧结论。评价一项建议应看它是否响应材料变化、保留已知限制、承担沟通责任和提供真实可行的替代，而不是只看前后句子是否保持同样肯定的口气。",
    vi: "Đây là ghi chép phương án tuần đọc trường hư cấu. A, so chỗ thứ hai: dự thứ bảy ba mươi người đọc, vườn ngoài bốn mươi chỗ không phí có bóng cây; phòng Ất tối đa hai mươi lăm, cần hai bạn chuẩn bị. Tin lúc đó chỉ có thể mưa ngắn, nhóm đề nghị ưu tiên vườn, mưa rõ mới tính vào. B, cập nhật thứ năm: đăng ký ba mươi tám, thứ bảy chiều có thể mưa mạnh hơn, lối vườn còn đóng một đoạn; Ất vẫn hai mươi lăm, phòng Bính bốn mươi chưa duyệt, cần phí chưa ngân sách. Trần bảo đã đồng ý vườn, đổi là thất thường; bạn khác muốn viết Bính đặt rồi vì chắc cho yên. An nói một bên đóng băng đề nghị có điều kiện thành luôn đúng, kia lấy thay có thể thành đã lo, đều chưa cho tin mới vào quyết định.\n\nBạn tách yêu cầu giữ và điều đổi. Giữ là người đăng ký cần sắp rõ, không bịa sức chứa, chưa chốt không gọi đã. Đổi là số, mưa, lối và thay khả dụng. Đề nghị thứ hai hiểu được ở ba mươi và tin mưa yếu, chưa bảo thứ năm phù hợp hay mọi rủi ro cũ đã tra đủ. Mưa mới có thể chưa là sự kiện xảy nhưng làm hậu bị hai mươi lăm lộ thiếu. Muốn ba mươi tám cùng hoạt động phải kiểm quyền/phí/nhân lực Bính hoặc giải phương án tách buổi/đổi giờ, không lặng loại hơn chục vẫn nói cũ. An xin người phụ trách trước trưa thứ sáu chốt Bính/tiền, người khác tra lối, hai chiều phát tin đã kiểm. Chưa chốt thì trung thực ghi dự phòng/giờ sau, không xem hạn thông báo như đã cấp phòng.\n\nLâm hỏi thận trọng vậy mãi chỉ không biết? An đáp thiếu chứng vẫn khuyên hành động, nói lệ thuộc điều gì, ai đổi nếu thất bại, câu gì chưa kịp tra. Ngừng ngay quảng bá mưa tất cả vào Ất vì trái số đã biết. Đồng thời không thay trường/tin trời bảo an toàn tuyệt đối, không biến gợi mưa thành kết luận rủi ro chuyên môn. Thử quan sát nhỏ không giải được toán số người/phòng, chữ tự nguyện không che chưa cho lựa chọn rõ. Ghi quyết định cập nhật gồm căn cứ thứ hai, đổi thứ năm, việc ưu tiên kiểm, mốc phát tin. Sửa không mất mặt, kiên định không giữ kết cũ. Đánh giá xem phản ứng đổi tài liệu, giữ hạn biết, chịu giao tiếp, thay thật khả thi, không xem giọng chắc trước sau có giống. Lựa chọn phù hợp lúc trước có thể cần sửa mà không cần kết án người ra quyết định cũ luôn sai; giữ điều này cũng không cho phép họ né giải thích điều đã bỏ sót. Mọi cam kết với người tham dự phải khớp trạng thái xác nhận, không chỉ khớp điều nhóm mong đợi sẽ có sau. Nhóm vẫn cần liên hệ người đã nhận lời để họ biết cái gì đổi và khi nào sẽ nghe quyết định tiếp, thay vì để họ tự đoán từ hai thông báo khác nhau.",
    en: "These are fictional campus reading-week records. Source A compares venues on Monday: thirty expected readers, a free forty-seat garden with afternoon shade, or Room B capped at twenty-five and requiring two volunteers to prepare. The weather information then suggests possible brief showers. The group recommends the garden first, considering a move if rain becomes substantial. Source B updates Thursday: registration reaches thirty-eight, stronger Saturday-afternoon rain becomes possible and part of the garden access path closes. B remains twenty-five; a forty-person Room C is unconfirmed and incurs unbudgeted cost. Chen calls revision inconsistent with Monday's agreement, while another student wants to announce C as booked to reassure people. An sees conditional advice frozen into permanent truth on one side and a possible alternative falsely reported as secured on the other.\n\nUnchanged requirements are clear arrangements for registrants, accurate capacity and no claim of confirmation for unknown space. Changed conditions concern numbers, rain, access and alternatives. Monday's choice is understandable under earlier information without guaranteeing Thursday suitability or proving all old risks checked. Forecast rain is not observed rain, but it exposes the inadequate twenty-five-person fallback. Keeping thirty-eight together needs C's permission, cost and staffing checked, or clearly explained options such as split sessions or a new time. Quietly excluding people is not an unchanged plan. An asks the responsible organizer to confirm Room C permission and funding before noon Friday, assigns access conditions to another person and sets a unified announcement of verified arrangements for two that afternoon. Unconfirmed options must be labelled with a next update rather than a communication deadline becoming venue approval.\n\nLin worries that caution means never acting. An permits conditional action with named dependencies, responsibility if they fail and remaining unknowns. Advertising that everyone fits B in rain must stop because known capacity contradicts it. The group offers no absolute safety assurance or professional weather-risk conclusion. Small observational trials do not resolve the arithmetic, and 'voluntary' cannot hide a lack of informed options. The decision record preserves Monday's basis, Thursday's changes, priority checks and the next communication point. Updating is not failure of character, nor is firmness unchanged certainty. Evaluate responsiveness, retained limits, communication and genuine alternatives. Earlier reasonable advice can require revision without making the adviser always wrong, while omissions still need explanation. Commitments to participants must match confirmed state rather than hoped-for later resources, with existing registrants contacted instead of left to reconcile conflicting notices themselves.",
    objectives: [
      [
        "So căn cứ cũ với điều kiện mới, tách yêu cầu giữ và điều cần đổi.",
        "Compare earlier evidence with changed conditions, separating constants and revisions.",
        "比较旧依据与新条件，区分不变要求和须改安排。",
      ],
      [
        "Khuyến nghị hành động có phụ thuộc, xác nhận, người làm và mốc thông tin.",
        "Recommend action with dependencies, confirmation, ownership and update timing.",
        "行动建议写清依赖、确认、负责人和沟通时点。",
      ],
    ],
    points: [
      p(
        [
          "Sửa khi dữ liệu đổi",
          "Revise when evidence changes",
          "资料变则可修建议",
        ],
        [
          "合理旧建议 không là bảo đảm mới. Tin mưa khả dĩ có thể đủ lộ phương án không chứa được38, dù chưa mưa; điều đã biết phải giữ số thật.",
          "A reasonable old recommendation is not a new guarantee. Possible rain can expose a fallback unable to hold thirty-eight even before rain occurs; keep known capacities accurate.",
          "旧建议合理不等于新情况保证。可能雨即可暴露三十八人无足够备场，不必等真下雨；已知容量须准确。",
        ],
        [
          [
            "修订建议不必然表示原先毫无依据。",
            "xiū dìng jiàn yì bù bì rán biǎo shì yuán xiān háo wú yī jù",
            "sửa không tất yếu nghĩa trước vô căn cứ",
            "Revision does not necessarily mean the earlier advice had no basis",
          ],
          [
            "可能的变化也会使后备条件不足。",
            "kě néng de biàn huà yě huì shǐ hòu bèi tiáo jiàn bù zú",
            "biến đổi có thể cũng làm dự bị thiếu",
            "A possible change can still expose insufficient fallback conditions",
          ],
        ],
      ),
      p(
        [
          "Thông báo không tạo quyền sử dụng",
          "An announcement does not create permission",
          "通知不能产生使用批准",
        ],
        [
          "Hạn hai giờ để báo không làm phòng C đã duyệt. Có thể hành động kiểm ngay, dừng hứa trái số, vẫn ghi chưa và hẹn tiếp; không dùng thử nhỏ/xem ý chí che thiếu tài nguyên.",
          "The two o'clock update does not approve C. Check now, stop capacity-inconsistent promises and retain uncertainty with the next update; a small trial or willpower does not create resources.",
          "两点通知不批准丙室。立即核查、停矛盾承诺、保未知和下节点，不能用小试或意愿变出资源。",
        ],
        [
          [
            "公告截止不等于场地已经确认。",
            "gōng gào jié zhǐ bù děng yú chǎng dì yǐ jīng què rèn",
            "hạn báo không nghĩa chỗ đã chốt",
            "An announcement deadline does not establish a confirmed venue",
          ],
          [
            "替代应真实可行，不能悄悄排除已报名者。",
            "tì dài yīng zhēn shí kě xíng bù néng qiāo qiāo pái chú yǐ bào míng zhě",
            "thay phải khả thi thật, không lặng loại đăng ký",
            "Alternatives must be feasible rather than silently exclude registrants",
          ],
        ],
      ),
    ],
    vocabulary: [
      ["场地", "chǎng dì", "địa điểm", "venue", "用于活动的空间"],
      ["容量", "róng liàng", "sức chứa", "capacity", "允许容纳的人数"],
      ["树荫", "shù yīn", "bóng cây", "shade", "树木遮挡阳光的区域"],
      ["封闭", "fēng bì", "đóng chặn", "closure", "暂不允许通行"],
      ["人手", "rén shǒu", "nhân lực", "staffing", "可承担活动任务的人"],
      ["后备", "hòu bèi", "dự phòng", "fallback", "主要安排不能用时的替代"],
      ["依赖", "yī lài", "phụ thuộc", "dependency", "建议成立需要满足的条件"],
      ["兑现", "duì xiàn", "thực hiện hứa", "fulfil", "让承诺成为实际安排"],
      ["复核", "fù hé", "kiểm lại", "review", "根据新资料重新检查"],
      [
        "节点",
        "jié diǎn",
        "mốc hành động",
        "decision point",
        "需要确认或发布的时刻",
      ],
      ["排除", "pái chú", "loại ra", "exclude", "使某群体不能进入安排"],
      ["预算", "yù suàn", "ngân sách", "budget", "事先安排的费用"],
      ["更新", "gēng xīn", "cập nhật", "update", "加入新资料并修改判断"],
      [
        "反复无常",
        "fǎn fù wú cháng",
        "thất thường",
        "inconsistent",
        "本例指被误解为无理由变动",
      ],
      [
        "沟通",
        "gōu tōng",
        "thông tin qua lại",
        "communicate",
        "向相关人清楚说明变化",
      ],
      ["承诺", "chéng nuò", "cam kết", "commitment", "答应可实现的安排"],
    ],
    questions: [
      c(
        "周一花园容量与预计人数是什么？",
        [
          "四十容量三十预计",
          "二十五容量三十八预计",
          "三十容量四十预计",
          "所有场地都三十八",
        ],
        0,
        "旧选择要依当时条件理解。",
      ),
      c(
        "周四什么变化暴露后备不足？",
        [
          "三十八人和较强降雨可能",
          "乙室已扩大到四十",
          "丙室已批准免钱",
          "报名突然归零",
        ],
        0,
        "乙仍二十五，不能宣传全进。",
      ),
      {
        ...c(
          "听课文，核实丙室希望何时前完成？",
          ["周五中午前", "周六活动后", "没有任何时点", "周一已经完成"],
          0,
          "两点发布与中午核实节点不同。",
        ),
        skill: "listening",
      },
      c(
        "更新降雨信息应怎样理解？",
        [
          "尚未发生但影响方案条件",
          "所有风险已专业确定",
          "不曾发生就无需考虑",
          "必然保证绝对安全",
        ],
        0,
        "不用把可能改已发生也能修条件计划。",
      ),
      c(
        "当前应立即停止什么说法？",
        [
          "雨天全部三十八人可进乙室",
          "仍需核丙室权限费用",
          "已有容量限制",
          "需要联系报名者",
        ],
        0,
        "它与已知二十五容量直接矛盾。",
      ),
      c(
        "最负责的修订是什么？",
        [
          "记变化依赖责任与真实后续沟通",
          "只维持一样肯定口气",
          "未批写已批以安心",
          "静默排除多人保原计划名义",
        ],
        0,
        "行动可有条件，诚实状态和可行替代须保留。",
      ),
      t(
        "补全主要计划失效时可改用的安排名称：后___。只写汉字。",
        "备",
        "需按人数与资源检查，而非只在文中出现名称。",
      ),
    ],
    sound: [
      "条件变化就要复核建议，不必冻结旧结论。",
      "tiáo jiàn biàn huà jiù yào fù hé jiàn yì bù bì dòng jié jiù jié lùn",
      [
        "Đối chiếu 变化 và 冻结, nhấn 复核. 旧 jiù khác 就 jiù về chữ nhưng cùng âm ở đây; giữ cụm nghĩa rõ.",
        "Contrast 变化 with 冻结 and stress 复核. 旧 and 就 both sound jiù here; use phrasing to preserve their different roles.",
        "变化与冻结对比，突出复核；旧、就都读jiù，靠意群分清角色，别把坚定读成必须守旧结论。",
      ],
    ],
    extraSound: [
      "场地未确认，不能为让人安心就写成已落实。",
      "chǎng dì wèi què rèn bù néng wèi ràng rén ān xīn jiù xiě chéng yǐ luò shí",
      [
        "Nhấn 未 và 已, 为让人… có 为 đọc wèi. Ngắt sau 未确认 để tách trạng thái với ý muốn trấn an.",
        "Contrast 未 and 已. 为 in 为让人 is wèi; pause after 未确认 to separate status from reassurance.",
        "突出未、已；为让人的为读wèi，未确认后停顿，分清事实状态与安抚目的，不增确认程度。",
      ],
    ],
    write: [
      "sentence",
      ["条件变化需要重新复核建议。", "未确认场地不能写成已落实。"],
    ],
    extraWriting: [
      [
        "Viết đánh giá điều kiện thay, thứ cần chốt, điều dừng hứa và mốc tiếp.",
        "Review changed conditions, confirmations, promises to stop and the next update.",
        "评估变化、待确认、须停承诺与后续节点。",
      ],
      "周一三十人和短雨信息下可理解优先四十位花园，但周四三十八报名、强雨可能与通道封闭使原后备不足，乙仍二十五。修建议不必然否定全部旧依据，也不能等真下雨才看容量。丙四十未批且收费缺预算，应中午前核权限资金人手，另核通道，两点发真实安排。未落实就诚实标备选与下一次通知，不把通知期限当批准。立即停全部可进乙的矛盾承诺，不能悄悄排人。可协商拆场改时而保持清楚选择，说明负责人和未查问题，不作绝对安全保证。决定记录旧依据、新变化、依赖、行动节点，使建议可随资料调整而不靠同样肯定口气，参与者应收到变化而不自己猜冲突公告。周一把雨明显再搬作为条件，却没有给三十八人的足额后备，条件更新也使这种算术需要公开说明。两点发布前仍缺确认时，决定者要说谁继续核实、何时再通知，不让未定一直藏在已承诺语气里。",
    ],
    speak: [
      [
        "Giải thích vì sao nên sửa và khuyến nghị có trách nhiệm dù chưa đủ thông tin.",
        "Explain why revision is warranted and recommend accountable action under uncertainty.",
        "说明修订理由并在未知下提出负责行动。",
      ],
      "我先分不变和变化。要真实容量、清楚通知和未批不称已批不变；人数从三十到三十八，雨风险和通道变了。花园原建议可能合理，不证明现在仍好，乙二十五装不下全部已是已知矛盾，应停宣传。丙需核权限费用和人手，中午前负责者答、另人查通道，两点只发已核安排，未确要标备选及后续时间。可谈拆场改时，不能默排报名者或以安心名义虚报已订。缺数据仍能行动，写依赖和失败谁改，不把一般雨提示当专业结论。更新是响应证据，不是反复无常；坚持同口气也非可靠。已有报名者需要主动得到变化，不要留给他们从互冲公告自己猜。两点若还缺答复，应说明谁接着查、几点再联系及哪些选项真实存在。自愿也需要知情，不能把无声退出的人算已得到妥善安排；检查计划不等于现已验证活动成功。",
    ],
    review: [
      "Nhớ điều giữ/đổi, mâu thuẫn sức chứa và hai thời điểm xác nhận–thông báo.",
      "Recall constants, changes, the capacity conflict and confirmation/update times.",
      "回想不变变化、容量冲突和确认发布两时点。",
    ],
  },
  {
    title: [
      "Phân biệt lời dẫn, lời nửa trực tiếp và thái độ người viết",
      "Reported and free indirect speech versus writer stance",
      "区分转述、自由间接话语与写作者立场",
    ],
    text: "以下为虚构叙事及读者说明。来源甲，短篇片段：林静把退回的申请放在桌上。她对同伴说，审查者根本没看我的材料。同伴问依据，她指着表上的统一用语，没有回答。又是这种客套结论。难道她花三个晚上写的说明，就只值得这几行字？窗外铃响了，她把纸折好，想着先回宿舍，再决定要不要去问。故事后来写，同伴在系统里找到一页具体意见，原来她只打印了首页；意见是否充分，文中没有继续判断。来源乙，读书笔记：作者亲自宣布审查者根本没看材料，还批评所有审查都是空话；最后发现具体意见，就说明林静的所有感受都不合理。笔记者把引号里的角色发言、贴近角色意识的问句和后来的叙述信息都压成了作者一个声音。安起初只想通过有没有引号区分，认为凡没有引号的就一定是作者的事实立场。\n\n小林请她找声音与视角线索。对同伴说明确标出角色直接发言，未给依据不能替角色事实背书。又是这种客套结论和难道问句没有她想这样的引导，却延续林静刚受挫的评价与用三个晚上计算付出的方式，可读作叙述中贴近人物意识的自由间接话语。这里的贴近不是说每个无引号句都属于角色，也不是靠难道一个词就能机械定类；要看前后主体、情绪、时间与知识范围。窗外铃响、折纸等动作由叙述给出，后面只打印首页的信息又改变读者对角色判断依据的理解，但并未让读者知道审查者心里究竟如何。写作者选择这些声音的位置，可以产生距离或反讽，却不等于把角色说过的话全部直接说成自己的主张。\n\n老师让两人把片段改成纯转述版本：林静认为审查不认真，并对投入没有得到相应回应感到失望。这个版本将评价主体说得明确，却削弱原问句让读者暂时处于角色思路内部的效果。再改成直接内心引语，可以增加明确的她想，却又改变与外部叙述融合的节奏。安发现，比较三种表达既要说明谁负责评价、谁知道什么，也要讨论距离如何变化，而不是只数引号。她修正乙，保留角色未经证明的指控和真实挫败感是不同层次；具体意见存在能反驳根本没有任何意见，不自动证明意见质量充分、所有程序合理，或人物一切情绪都错误。读者可以质疑林静把首页面套话当全部，也可关心反馈是否容易找到，文本并未强迫只选完全同情或完全嘲笑。最终笔记分别标直接话、贴近意识的可能读法、叙述动作及后续信息，再说明写作者怎样并置它们让判断受到调整。文学分析的精确，不是替作者宣判一个唯一道德答案，而是让声音归属、证据与表达效果在具体句子中可被讨论。",
    vi: "Nguồn là truyện và ghi chú hư cấu. A: Lâm Tĩnh đặt đơn bị trả bàn, nói bạn người xét hoàn toàn chẳng xem tài liệu. Bạn hỏi căn cứ, cô chỉ lời mẫu trên giấy, không đáp. Lại kết luận khách sáo kiểu ấy. Chẳng lẽ ba tối viết chỉ đáng mấy dòng? Chuông ngoài vang, cô gấp giấy, nghĩ về ký túc rồi quyết hỏi không. Sau truyện bạn tìm trong hệ thống trang ý cụ thể, hóa ra cô chỉ in trang đầu; ý đủ không văn không phán tiếp. B ghi tác giả tự tuyên người xét chẳng xem, phê mọi xét là rỗng, sau có ý cụ thể nghĩa mọi cảm của Tĩnh vô lý. Người ghi nén lời nhân vật có dẫn, câu hỏi gần ý thức và thông tin kể sau thành một giọng tác giả. An đầu muốn dùng có ngoặc không, không ngoặc chắc là lập trường sự thật tác giả.\n\nLâm nhờ tìm giọng và góc. Nói với bạn đánh dấu phát biểu trực của vai, chưa căn cứ không tác giả bảo sự kiện. Lại khách sáo và chẳng lẽ không có cô nghĩ nhưng tiếp đánh giá vừa hụt, cách đếm công ba tối, có thể đọc là lời nửa trực tiếp gần ý thức vai trong kể. Không nói mọi câu thiếu ngoặc thuộc nhân vật, không một chữ chẳng lẽ máy móc phân loại; xem chủ thể, cảm xúc, giờ, phạm vi biết trước sau. Chuông, gấp là hành động do kể, thông tin chỉ in đầu đổi hiểu về căn cứ phán của vai nhưng chưa cho tâm người xét. Người viết chọn vị trí giọng tạo khoảng cách/mỉa có thể, không nghĩa nhận tất cả lời vai làm khẳng định của mình.\n\nCô cho đổi thuần gián tiếp: Tĩnh cho xét thiếu nghiêm, thất vọng công không đáp tương xứng. Rõ ai đánh giá nhưng giảm tác dụng câu hỏi khiến người đọc tạm trong dòng nghĩ. Đổi dẫn ý trực, thêm cô nghĩ rõ cũng đổi nhịp hòa kể ngoài. So ba loại cần ai chịu đánh giá, ai biết gì, khoảng cách đổi sao, không đếm ngoặc. An sửa B: chỉ trích chưa chứng khác nỗi hụt có thật; tồn tại ý cụ thể bác chẳng có ý nào, chưa chứng chất lượng đủ, mọi thủ tục đúng hay cảm xúc hết sai. Có thể hỏi Tĩnh lấy sáo trang đầu làm tất cả, cũng quan tâm phản hồi dễ tìm không, văn không ép hoàn toàn thương hay hoàn toàn cười. Vở đánh dấu lời trực, cách đọc gần ý thức có thể, hành động và tin sau, giải người viết đặt cạnh cho phán đoán đổi. Phân tích chính xác không tuyên một đạo đức duy nhất thay tác giả mà cho giọng, căn cứ, hiệu ứng bàn trên câu cụ thể. Người học nên xem lời nửa trực tiếp như một cách phân tích ở đoạn này, không quy mọi ngôn ngữ đều có dấu ngữ pháp giống hệt. Sự hòa giọng cần chứng từ quan hệ câu, không chỉ tiêu đề thuật ngữ. Khi chuyển sang bản dịch, có thể cần thay chỉ dẫn người nghĩ cho rõ hơn nhưng phải giải thay đổi về khoảng cách, không xem bản rõ chủ thể là tương đương hoàn toàn mọi hiệu quả.",
    en: "The sources are fictional narrative and reading notes. In A, Lin Jing places a rejected application on the desk and tells a companion that reviewers never read the materials. Asked for evidence, Lin points to stock wording and does not answer. Then comes: that sort of polite conclusion again. Are three evenings of work worth only these lines? A bell rings; the paper is folded and Lin considers returning to the dormitory before deciding whether to ask. Later the companion finds specific feedback in the system: Lin printed only the first page. The story does not assess the feedback's sufficiency. B claims the author personally declares unread materials, condemns all review and then proves every feeling of Lin's unreasonable. Character speech, character-adjacent questions and later information collapse into one authorial voice. An initially sorts by quotation marks, treating everything outside them as the author's factual position.\n\nLin seeks voice and viewpoint clues. 'Tells a companion' marks direct character speech, not verified authorial fact. The unintroduced stock-conclusion remark and rhetorical question continue Lin's frustrated evaluation and three-evening accounting, allowing a free-indirect reading close to the character's consciousness. This does not assign every unquoted sentence to a character or classify mechanically by one question word. Subject, affect, time and knowledge scope matter. Bells and folding are narrated actions; the later first-page detail revises the basis of Lin's judgment without revealing the reviewers' minds. Arrangement can create distance or irony without making each character claim the writer's own.\n\nA purely reported version says Lin considers the review careless and feels disappointed at the response to the effort. It makes attribution explicit while weakening temporary immersion in the thought. Direct internal quotation adds a clear 'thought' frame but changes the blending rhythm. Compare who evaluates, who knows and how distance changes, not punctuation counts. The corrected notes separate an unproved accusation from felt frustration. Specific comments refute no comments at all, not automatically establish adequate quality, perfect process or invalidity of every emotion. Readers can question Lin's generalization and ask whether feedback was findable without choosing total sympathy or ridicule. Notes distinguish speech, a possible consciousness-adjacent reading, actions and later evidence, discussing their arrangement. This is a contextual analysis rather than a rule that all languages mark such discourse identically. A translation may clarify the thinker but should explain the change in distance rather than assume all effects equivalent. Precision keeps voice, evidence and effect open to discussion in actual sentences instead of declaring the author's single moral verdict.",
    objectives: [
      [
        "Dùng quan hệ câu để tách giọng nhân vật, kể và cách đọc gần ý thức.",
        "Use sentence relations to distinguish character, narrator and consciousness-adjacent readings.",
        "据句间关系区分人物、叙述及贴近意识读法。",
      ],
      [
        "So ba cách dẫn lời theo nguồn đánh giá, kiến thức và khoảng cách biểu đạt.",
        "Compare discourse forms through attribution, knowledge and expressive distance.",
        "按评价归属、知识范围和表达距离比较三种话语。",
      ],
    ],
    points: [
      p(
        [
          "Không ngoặc chưa là tác giả tuyên",
          "No quotation marks does not mean authorial declaration",
          "无引号不等于作者宣言",
        ],
        [
          "Chủ thể/cảm xúc/tri thức kéo câu hỏi gần Tĩnh; hành động ngoài lại khác loại. Không dùng một dấu hỏi phân loại, giữ 'có thể đọc' và dẫn quan hệ cụ thể.",
          "Subject, affect and knowledge place the question near Lin; external actions differ. Do not classify by one mark; retain a possible reading supported by specific relations.",
          "主体情绪知识把问句拉近林静，外部动作另类。不要用一个问号定类，保留可能读法与关系依据。",
        ],
        [
          [
            "无引号句不能一律当成作者立场。",
            "wú yǐn hào jù bù néng yī lǜ dàng chéng zuò zhě lì chǎng",
            "câu không ngoặc không đồng loạt lập trường tác giả",
            "Unquoted sentences are not automatically the author's stance",
          ],
          [
            "声音归属要看前后知识与评价。",
            "shēng yīn guī shǔ yào kàn qián hòu zhī shi yǔ píng jià",
            "giọng thuộc ai phải nhìn hiểu biết và đánh giá xung quanh",
            "Voice attribution depends on surrounding knowledge and evaluation",
          ],
        ],
      ),
      p(
        [
          "Bác một sự kiện không bác mọi cảm",
          "Refuting a fact does not invalidate all feeling",
          "反驳一事不否定全部感受",
        ],
        [
          "Có ý cụ thể chống 'không ý nào', chưa chứng đủ chất lượng. Dẫn rõ người nghĩ có thể đổi khoảng cách, phải nêu chứ không xem ba loại cùng hiệu quả.",
          "Specific feedback challenges none, not insufficient quality. Explicit thought attribution changes distance and should be discussed rather than treating forms as identical.",
          "具体意见反驳毫无意见，不证明质量充分。明确谁想会改距离，须说明而非把三形式当同效果。",
        ],
        [
          [
            "事实指控与挫败感不是同一层次。",
            "shì shí zhǐ kòng yǔ cuò bài gǎn bù shì tóng yī céng cì",
            "cáo buộc sự kiện và hụt hẫng khác tầng",
            "A factual accusation and frustration occupy different levels",
          ],
          [
            "表达更明确不等于效果完全等价。",
            "biǎo dá gèng míng què bù děng yú xiào guǒ wán quán děng jià",
            "rõ hơn không nghĩa hiệu ứng bằng trọn",
            "More explicit expression does not ensure full effect equivalence",
          ],
        ],
      ),
    ],
    vocabulary: [
      [
        "转述",
        "zhuǎn shù",
        "dẫn gián tiếp",
        "reported discourse",
        "由叙述说明某人想说什么",
      ],
      [
        "自由间接话语",
        "zì yóu jiàn jiē huà yǔ",
        "lời nửa trực tiếp",
        "free indirect discourse",
        "叙述中未明引而贴近人物意识的表达",
      ],
      ["意识", "yì shí", "ý thức", "consciousness", "人物当时思考感受的范围"],
      [
        "统一用语",
        "tǒng yī yòng yǔ",
        "câu mẫu chung",
        "stock wording",
        "多处使用相同形式的说法",
      ],
      [
        "套话",
        "tào huà",
        "lời sáo mẫu",
        "formulaic language",
        "缺少个别针对性的固定表达",
      ],
      ["归属", "guī shǔ", "quy về ai", "attribution", "判断评价由谁负责"],
      [
        "距离",
        "jù lí",
        "khoảng cách trần thuật",
        "narrative distance",
        "读者与人物意识的贴近程度",
      ],
      [
        "反讽",
        "fǎn fěng",
        "mỉa ngầm do đối lập",
        "irony",
        "不同信息并置形成的距离",
      ],
      [
        "挫败感",
        "cuò bài gǎn",
        "hụt hẫng",
        "frustration",
        "付出未获预期回应的感受",
      ],
      ["沉浸", "chén jìn", "hòa vào", "immersion", "暂时进入人物感受思路"],
      [
        "内心引语",
        "nèi xīn yǐn yǔ",
        "dẫn lời trong đầu",
        "quoted thought",
        "明确标作人物思想的原话",
      ],
      ["融合", "róng hé", "hòa vào nhau", "blend", "不同声音衔接而不完全分开"],
      ["并置", "bìng zhì", "đặt kề", "juxtapose", "安排不同信息相邻以形成关系"],
      ["嘲笑", "cháo xiào", "chế cười", "ridicule", "以否定轻蔑方式看待"],
      ["判断", "pàn duàn", "phán đoán", "judgment", "依据文本形成的认识"],
      ["立场", "lì chǎng", "lập trường", "stance", "对问题承担的评价态度"],
    ],
    questions: [
      c(
        "她对同伴说主要标明什么？",
        [
          "角色直接发言",
          "作者已经核实全部",
          "所有审查都是空话",
          "后续所有句子无一角色思路",
        ],
        0,
        "发言内容并非自动事实背书。",
      ),
      c(
        "难道问句贴近谁的评价？",
        [
          "可读作林静受挫意识",
          "确定是审查者内心",
          "全知作者亲证未看",
          "只凭问号与语境无关",
        ],
        0,
        "依据前后评价、投入计数与知识，而非单一标点。",
      ),
      {
        ...c(
          "听课文，后来找到具体意见怎样解释？",
          [
            "原来只打印首页",
            "所有材料确实从未看",
            "所有情绪都已证明错误",
            "作品已判意见必充分",
          ],
          0,
          "后续调整信息范围，不解决所有质量问题。",
        ),
        skill: "listening",
      },
      c(
        "改成林静认为有什么取舍？",
        [
          "主体更明而意识贴近效果可能减弱",
          "一切效果完全不变",
          "可任意加事实",
          "无法再分谁知道什么",
        ],
        0,
        "表达身份和距离需共同分析。",
      ),
      c(
        "具体意见存在不能单独证明什么？",
        [
          "意见质量充分且程序全合理",
          "系统里有一页具体反馈",
          "她起先只看首页",
          "根本无任何意见需修正",
        ],
        0,
        "一层反证不自动解决其他评价。",
      ),
      c(
        "准确笔记应怎样？",
        [
          "分直接话可能意识读法动作和后续",
          "只数引号就判断作者",
          "把角色指控全给作者",
          "只选全同情或全嘲笑",
        ],
        0,
        "源与知识范围和效果在具体句讨论。",
      ),
      t(
        "补全评价应由谁负责这一信息身份名称：归___。只写汉字。",
        "属",
        "确定它需看上下文，不只是有没有引号。",
      ),
    ],
    sound: [
      "无引号不等于作者亲自肯定了那项判断。",
      "wú yǐn hào bù děng yú zuò zhě qīn zì kěn dìng le nà xiàng pàn duàn",
      [
        "Nhấn 不等于 và 作者. 引号 yǐnhào có n rồi h, giữ ranh giọng không biến mọi câu không ngoặc thành tuyên bố.",
        "Stress 不等于 and 作者. 引号 yǐnhào has n followed by h; keep voice attribution distinct from punctuation.",
        "突出不等于、作者；引号yǐnhào保留n接h，按意群分清归属，不把无引号一律读成作者宣言。",
      ],
    ],
    extraSound: [
      "事实指控和挫败感应分层讨论。",
      "shì shí zhǐ kòng hé cuò bài gǎn yīng fēn céng tǎo lùn",
      [
        "Tách 指控 và 感, nhấn 分层. 挫败 cuòbài có c bật hơi, không z; giữ khác biệt sự kiện/cảm.",
        "Separate accusation and feeling, emphasizing 分层. 挫 in 挫败 cuòbài uses aspirated c rather than z.",
        "指控与感受分开，突出分层；挫败cuòbài的c送气，不读z，事实与感受不混为同一判断。",
      ],
    ],
    write: ["sentence", ["无引号不等于作者立场。", "事实指控与挫败感应分层。"]],
    extraWriting: [
      [
        "So ba kiểu dẫn, sửa ghi chú B, giữ giới hạn kết luận từ phản hồi có thật.",
        "Compare discourse forms, repair B and limit conclusions from existing feedback.",
        "比较三种话语、修正乙并限制具体反馈可推结论。",
      ],
      "甲的对同伴说明确角色发言，没看材料是她未证指控。又是和难道问句无她想，却接受挫评价及三晚投入，可读作自由间接话语，不能只凭无引号给作者。铃响折纸属外叙，后来具体意见与只印首页修正读者对指控依据，不证明反馈充分或全部程序合理，更不否定所有感受。纯转述明确她认为却减沉浸，直接内心引语加她想又改融合节奏；要比谁评价、谁知、距离而非数符号。乙把所有声音合成作者一声、把后证变情绪全错，应拆开。可关心反馈入口也可质疑角色概括，不强选完全同情或嘲笑。译文若为清楚加主体，也须说明效果取舍，术语是本段读法非所有语言机械规则。安的无引号全属作者方法同时误归问句和动作，需要分别查主体、情绪、时间、知道范围，不因归属讨论就删去作品并置这些声音的作用。",
    ],
    speak: [
      [
        "Giải thích giọng thuộc ai bằng quan hệ câu và sửa hai quy kết của B.",
        "Explain voice attribution through sentence relations and correct B's conclusions.",
        "据句间关系解释声音归属并纠正乙的判断。",
      ],
      "我先分对同伴说的直接话，它不自动有作者事实背书。后面又是与难道没有她想，却延续林静受挫及三晚付出，可作自由间接读法；不能只见无引号就判作者，也不能单凭难道定类。铃响折纸是动作，后来系统意见与只印首页是新信息，只能修正根本无意见，没证明质量足够或全部感受无理。纯转述把她认为说清但改距离，直接内心引语又改融合节奏，所以三式非等效果。乙应拆原话、可能角色意识、外叙、后证，不全压成作者宣言。读者可同时问角色推论与反馈易找性，具体措辞知识关系才是依据，不替作者判唯一道德答案，也不只数引号。讲述后来找到意见时仍没进入审查者心里，不能补其动机。角色的失望有表现，指控却缺依据，二者可并存；把三晚努力当作每项指控必须成立也不准确。说明要让每种评价有可辨主体及证据边界。",
    ],
    review: [
      "Nhớ bốn lớp giọng/thông tin và một kết luận phản hồi chưa chứng được.",
      "Recall voice/information layers and a conclusion feedback alone does not establish.",
      "回想声音信息层次及具体意见不能独立证明的结论。",
    ],
  },
  {
    title: [
      "Thương lượng lời giải thích công khai sau quyết định gây tranh luận",
      "Negotiating a public explanation after a disputed decision",
      "争议决定后协商公开说明",
    ],
    text: "以下来源为虚构校园展示争议。来源甲，活动组公告草稿：由于大家都同意调整，原定的四个小组展位已全部换到室外，安排没有给任何人造成损失。来源乙，会议与邮件记录：八位小组代表参加线上讨论，五人同意尝试室外，三人提出电源与搬运问题；会后只向五位同意者发过确认，另外三人的问题还没有答复。有一个小组已经依原通知租了室内使用的显示屏，费用能否退尚未问清。场地管理员只表示室外空间在周六可用，未确认电源、遮雨与设备保护安排。活动组担心公开这些未定事项会让人觉得办事不力，就想用没有损失先稳住局面。安受托帮助写说明，指出草稿把部分意见写成全体共识，把空间可用写成所有配套已落实，还对未经调查的损失作了绝对否定。\n\n小陈主张反过来公开每个人的私人邮件，让大家自行判断谁不配合。小林认为，这会把解释责任变成暴露个人并制造责备，也不能自动解决搬运、电源与已付成本。安提出先在内部逐项核实，记录代表同意的是尝试而非无条件最终方案，三份未答事项应向相关组追问；但公开说明不必等所有问题都解决才承认草稿过强。可以立即说明，先前全体同意与没有损失的措辞不准确，当前有部分支持、具体顾虑和费用事项未确认，暂停把原位置视为自动取消，后续安排需与受影响组核对。这个暂停提议还要由负责者确认执行，安不能仅因自己正在起草就替其承诺。管理员的可用时段可报告，配套则明确标待核，不能用场地已开一句覆盖所有条件。\n\n两人和活动组协商了一版分层公告。正文简要讲发生了什么、哪些原表述更正、现阶段保障与下一次更新时间；旁附不含私人身份的事项清单，区分已核实、处理中和待决定。负责者确认周五中午前安排人与各组联系，下午三点发布电源与设备方案；若到时仍缺答案，也要报告缺什么、谁继续负责与下一步选择，不再把按时公告当成问题已全解。对已付显示屏费用，先收取与该事项有关的凭证核实，不公开个人整封邮件，也不预先许诺所有成本都退或一概不退。小林提醒，说明诚实不等于把每份内部意见原样扔给公众，保护个人也不等于隐去对决定不利的事实。最终安保留了三人顾虑、五人支持的范围与不同确认阶段，并把致歉放在具体更正之后，不用我们很重视代替处理。她认为，争议后的可信解释需要准确交代责任、限制与行动，不应把共识当安抚词，也不把不同意的人塑成造成问题的唯一原因；公开沟通是让受影响者获得可核的选择与进度，而不是抢先给一个谁都不能质疑的完美版本。",
    vi: "Các nguồn là tranh luận trưng bày trường hư cấu. A nháp thông báo nhóm: vì ai cũng đồng ý, bốn nhóm đều chuyển ngoài, chẳng ai thiệt. B họp/mail: tám đại diện online, năm đồng ý thử ngoài, ba hỏi điện/chuyển đồ; sau chỉ xác nhận với năm, ba chưa đáp. Một nhóm đã thuê màn hình dùng trong nhà theo tin cũ, phí hoàn chưa hỏi. Quản lý chỉ nói không gian ngoài dùng thứ bảy, chưa chốt điện/mưa/bảo vệ máy. Nhóm sợ nói chưa rõ làm trông yếu nên muốn không thiệt trấn an. An nhờ viết chỉ nháp biến vài ý thành đồng thuận, chỗ trống thành đủ phụ trợ, phủ tuyệt đối mất mát chưa điều tra.\n\nTrần muốn công khai mọi thư riêng để mọi người thấy ai không hợp tác. Lâm nói đó đổi giải trình thành lộ cá nhân, đổ lỗi, không giải điện/chuyển/chi phí. An xin nội bộ kiểm từng, năm đồng ý thử không vô điều kiện cuối, ba việc chưa đáp cần hỏi tiếp; công khai không phải đợi hết mới nhận chữ quá. Báo ngay toàn thể đồng ý/không thiệt không chuẩn, hiện hỗ trợ một phần, lo cụ thể, phí chưa chốt; đề nghị tạm chưa coi vị trí cũ tự hủy, phải đối chiếu nhóm ảnh hưởng. Người phụ trách cần nhận thực thi tạm dừng, An soạn không tự thay hứa. Quản lý cho giờ thì báo đúng giờ, phụ trợ chờ, không chỗ mở nghĩa mọi điều sẵn.\n\nHọ bàn bản phân tầng: thân ngắn việc, câu cũ sửa, bảo đảm giai đoạn hiện tại, giờ tiếp. Cạnh danh mục không tên riêng chia đã kiểm/đang xử/chờ quyết. Phụ trách xác nhận trước trưa thứ sáu cho người liên hệ từng nhóm, ba chiều báo phương án điện/máy; còn thiếu thì nói thiếu, ai theo, chọn tiếp, không hạn tin bằng đã giải hết. Phí màn xin chứng từ liên quan kiểm, không phơi cả email hay hứa mọi hoàn/không hoàn. Trung thực không ném mọi nội bộ nguyên bản, giữ riêng tư không giấu dữ liệu bất lợi. An giữ ba lo/năm ủng hộ với phạm vi và giai đoạn, xin lỗi sau sửa cụ thể thay câu rất coi trọng. Giải thích đáng tin rõ trách nhiệm, giới hạn, hành động, không dùng đồng thuận làm lời xoa, không nặn người khác ý là gốc mọi lỗi. Công khai để người ảnh hưởng có lựa chọn/tiến độ kiểm được, không giành bản hoàn hảo miễn chất vấn. Số bốn nhóm trong nháp và tám đại diện ở họp cũng cần làm rõ vai đại diện, không tự giả mỗi đại diện là một nhóm khác; dữ liệu chưa cho danh sách phân bố, nên phần sửa không thêm kết luận ấy. Nếu danh mục phụ thuộc nhiều người, mỗi việc nên có chủ thể để theo, nhưng điều đó không cho phép đẩy hết trách nhiệm quyết định cho người đã nêu câu hỏi. Sửa câu sai và giải việc chưa xong là hai nhiệm vụ nối nhau, không vì đã xin lỗi mà xem việc thực tế hoàn thành.",
    en: "The sources describe a fictional campus exhibition dispute. A draft announcement claims everyone agreed to move four group displays outdoors and nobody suffered loss. Meeting and email records show eight representatives: five support a trial and three raise power and moving concerns. After the meeting, only the five supporters receive a follow-up confirmation; three sets of questions remain unanswered. One group has rented an indoor screen under the original notice, with refundability unknown. The venue manager confirms Saturday outdoor space only, not power, rain cover or equipment protection. Organizers want a no-loss assurance to avoid appearing ineffective. An identifies partial views promoted into unanimity, space availability into complete arrangements and uninvestigated losses into an absolute denial.\n\nChen wants every private email published so readers can identify uncooperative people. Lin rejects exposure and blame as substitutes for solving practical issues. An proposes internal item-by-item verification: support for trying is not unconditional acceptance, and unanswered concerns need contact. Yet public correction need not wait for every solution. The group can promptly acknowledge inaccurate unanimity and no-loss wording, state partial support and open issues and propose that original places not be treated as automatically cancelled pending affected groups' review. The responsible organizer must approve implementation; a writer cannot promise it alone. Confirmed availability can be stated while supporting facilities remain pending.\n\nThe negotiated notice separates events, corrected claims, current protections and the next update, with an anonymous checklist of verified, active and undecided items. The responsible organizer confirms that someone will contact each affected group before noon Friday and that a verified power and equipment plan will be announced at three that afternoon. Continued unknowns still require named ownership and next options, not a timely announcement equated with resolution. Relevant rental evidence can be checked without whole private emails or promises of every refund or none. Honesty does not mean dumping internal correspondence, and privacy does not justify hiding inconvenient facts. Apology follows specific correction instead of replacing action with concern language. Public explanation provides checkable progress and choices, not an unquestionable perfect story or dissenters blamed for everything. The draft's four groups and meeting's eight representatives also do not establish eight separate groups: representation remains to be clarified rather than invented. Item ownership cannot shift all decision responsibility to those raising concerns. Correcting false wording and resolving outstanding issues are related but distinct tasks; apology alone completes neither the power arrangements nor cost verification.",
    objectives: [
      [
        "Sửa đồng thuận/không thiệt quá mức bằng phạm vi ghi chép và giai đoạn xác nhận.",
        "Repair inflated consensus/no-loss claims using records and confirmation stages.",
        "据记录范围和确认阶段修正共识与无损失夸断。",
      ],
      [
        "Viết giải thích công khai có trách nhiệm, giữ riêng tư mà không giấu vấn đề.",
        "Write an accountable public explanation preserving privacy without hiding issues.",
        "写负责公开说明，保护隐私而不隐瞒问题。",
      ],
    ],
    points: [
      p(
        [
          "Ủng hộ thử chưa là đồng ý hết",
          "Trial support is not total agreement",
          "支持尝试不等于全部同意",
        ],
        [
          "Năm trong tám đại diện nói về thử, ba người còn chưa được đáp, không thành mọi người đồng ý. Không gian dùng được khác điện và bảo vệ máy. Cần giữ giai đoạn riêng, không lời xoa thay xác nhận.",
          "Five support a trial and three await answers, not unanimity. Outdoor access differs from power and equipment provision. Keep stages distinct rather than reassurance as confirmation.",
          "五人支持尝试、三人问题未答不是全体同意。场地可用不同配电和保护，保阶段而不以安抚替确认。",
        ],
        [
          [
            "部分支持不能改写成全体共识。",
            "bù fen zhī chí bù néng gǎi xiě chéng quán tǐ gòng shí",
            "ủng hộ một phần không đổi thành đồng thuận hết",
            "Partial support cannot become universal consensus",
          ],
          [
            "更正措辞不等于实际问题已经解决。",
            "gēng zhèng cuò cí bù děng yú shí jì wèn tí yǐ jīng jiě jué",
            "sửa lời không nghĩa việc thực đã giải",
            "Correcting wording does not resolve the practical issue",
          ],
        ],
      ),
      p(
        [
          "Riêng tư và trách nhiệm cùng giữ",
          "Retain privacy and accountability together",
          "隐私与责任共同保留",
        ],
        [
          "Công khai danh mục không nhân diện nhưng giữ lo bất lợi, chỉ xin chứng từ phí liên quan. Người soạn không hứa thay; hẹn3giờ mà thiếu vẫn nói chủ thể và bước sau.",
          "Publish non-identifying issues while retaining inconvenient concerns; collect relevant cost evidence. The drafter cannot promise for others, and missing answers at three still need owners and next steps.",
          "公开无身份事项仍保不利顾虑，只收相关费用证据。起草不代承诺，三点未答仍说明负责人及后续。",
        ],
        [
          [
            "保护个人不意味着隐藏不利事实。",
            "bǎo hù gè rén bù yì wèi zhe yǐn cáng bù lì shì shí",
            "giữ cá nhân không nghĩa giấu việc bất lợi",
            "Privacy does not mean concealing inconvenient facts",
          ],
          [
            "通知按时发出不证明事项已全部完成。",
            "tōng zhī àn shí fā chū bù zhèng míng shì xiàng yǐ quán bù wán chéng",
            "tin đúng hạn không chứng hết việc xong",
            "An on-time notice does not prove all actions complete",
          ],
        ],
      ),
    ],
    vocabulary: [
      ["共识", "gòng shí", "đồng thuận", "consensus", "相关各方明确一致的判断"],
      ["安抚", "ān fǔ", "trấn an", "reassure", "使情绪暂时稳定"],
      [
        "配套",
        "pèi tào",
        "điều kiện phụ trợ",
        "supporting provisions",
        "场地之外需一起落实的安排",
      ],
      [
        "凭证",
        "píng zhèng",
        "chứng từ",
        "documentary proof",
        "与具体事项相关的证明",
      ],
      [
        "处理中",
        "chǔ lǐ zhōng",
        "đang xử lý",
        "in progress",
        "已开始但未完成的状态",
      ],
      ["争议", "zhēng yì", "tranh luận", "dispute", "对决定或依据存在不同意见"],
      [
        "致歉",
        "zhì qiàn",
        "xin lỗi",
        "apologize",
        "对不准确或不妥行为表达歉意",
      ],
      [
        "表述",
        "biǎo shù",
        "cách trình bày",
        "formulation",
        "把内容写成具体句子",
      ],
      ["披露", "pī lù", "công bố", "disclose", "向相应范围提供信息"],
      ["私人", "sī rén", "riêng tư", "private", "不应向无关者完整公开的"],
      [
        "权益",
        "quán yì",
        "lợi ích/quyền đã nhận",
        "entitlements",
        "相关者应被考虑的既有安排",
      ],
      ["核实", "hé shí", "xác minh", "verify", "对照记录确认内容"],
      [
        "责任",
        "zé rèn",
        "trách nhiệm",
        "accountability",
        "对决定与处理承担的义务",
      ],
      ["进度", "jìn dù", "tiến độ", "progress", "事项推进到的程度"],
      [
        "完美版本",
        "wán měi bǎn běn",
        "phiên bản hoàn hảo",
        "perfect account",
        "掩去未知或争议的过度肯定叙述",
      ],
      ["分层", "fēn céng", "chia tầng", "layer", "按性质与状态分别说明"],
    ],
    questions: [
      c(
        "五位代表同意的是什么？",
        [
          "尝试室外而非无条件最终",
          "所有配套已完成",
          "任何费用都无损",
          "三位意见已撤回",
        ],
        0,
        "支持内容与阶段须保留。",
      ),
      c(
        "管理员实际确认什么？",
        [
          "周六室外空间可用",
          "电源遮雨保护全落实",
          "屏幕租费已退",
          "每位组员都同意",
        ],
        0,
        "一项确认不能覆盖所有安排。",
      ),
      {
        ...c(
          "听课文，三位代表的问题怎样？",
          ["还没有答复", "全部解决且同意", "从未提问", "由私信公开自动解决"],
          0,
          "草稿不能把未答改共识。",
        ),
        skill: "listening",
      },
      c(
        "应怎样处理屏幕费用？",
        [
          "收相关凭证核实，不先许全退或全不退",
          "公开每封邮件羞辱",
          "未查就否定一切损失",
          "起草者自动承担任意承诺",
        ],
        0,
        "信息范围和确认责任一致。",
      ),
      c(
        "若三点仍有未答事项怎样？",
        [
          "说明缺项负责人和后续选择",
          "只要公告准时就全算完成",
          "删除所有不利问题",
          "把不同意者当唯一原因",
        ],
        0,
        "沟通节点不是解决状态替身。",
      ),
      c(
        "公开说明最合适原则是什么？",
        [
          "更正具体事实且保隐私与行动",
          "完美口气优于记录",
          "公开全部私信就是负责",
          "保护个人就不许提顾虑",
        ],
        0,
        "准确与隐私可共同实现，非二选一。",
      ),
      t(
        "补全相关各方明确一致判断的名称：共___。只写汉字。",
        "识",
        "部分人支持尝试而另有未答，不能直接写成这个状态。",
      ),
    ],
    sound: [
      "部分支持不能改写成全体共识。",
      "bù fen zhī chí bù néng gǎi xiě chéng quán tǐ gòng shí",
      [
        "部分 bùfen có 分 nhẹ, nhấn 不能 và 全体. 共识 gòngshí có ng rồi sh rõ, không đổi ủng hộ thử thành tất cả.",
        "部分 is bùfen with neutral 分. Stress 不能 and 全体; 共识 gòngshí keeps ng followed by sh.",
        "部分bùfen的分轻声，突出不能、全体；共识gòngshí保留ng再接sh，不把试行支持读成全体同意。",
      ],
    ],
    extraSound: [
      "保护个人不意味着隐藏对决定不利的事实。",
      "bǎo hù gè rén bù yì wèi zhe yǐn cáng duì jué dìng bù lì de shì shí",
      [
        "Ngắt sau 个人, nhấn 不意味着. 隐藏 yǐncáng có 藏 đọc cáng, không zàng; giữ rõ đối tượng sự kiện.",
        "Pause after 个人 and stress 不意味着. 藏 in 隐藏 yǐncáng is cáng rather than zàng.",
        "个人后停顿，突出不意味着；隐藏yǐncáng的藏读cáng，不读zàng，事实与个人信息分清。",
      ],
    ],
    write: [
      "sentence",
      ["部分支持不能写成全体共识。", "保护个人不等于隐藏不利事实。"],
    ],
    extraWriting: [
      [
        "Viết công khai phân tầng, sửa lời sai và giữ người chịu việc, phí chờ kiểm.",
        "Write a layered public notice correcting claims with owners and pending cost checks.",
        "写分层公开说明，更正主张并保责任人与待核费用。",
      ],
      "先前全体同意及没有损失不准确：八代表中五支持尝试、三提电源搬运仍未答，一组租屏费用未知；空间可用不等于配套完成。应立即更正而不必等全部解决，同时暂不自动取消原位的安排须负责人确认，起草者不能代许。正文说明事件、更正、当前措施与更新点，旁列无身份的已核处理中待决事项。周五中午联系各组、三点发方案，缺答也说明谁继续查与下选择。费用只收相关凭证，不公开整封私信也不先保证全退或无损。保隐私不删不利事实，致歉在具体更正后，不能用重视替行动。不同意不是全部问题原因，按时通知非问题已解，公开要给受影响者可核进度和真实选择。代表人数也不自动变成小组数量，若分布未明应先核，不添所有人意见。更正、暂停提议与执行批准分别写清，避免用新公告制造另一层未落实保证。",
    ],
    speak: [
      [
        "Thương lượng lời thông báo đúng ghi chép mà không gây lộ thông tin riêng.",
        "Negotiate a record-based notice without exposing private information.",
        "协商符合记录而不暴露隐私的公告。",
      ],
      "我会先删全体同意和没有损失，说明五人支持试、三人顾虑未答，租屏成本和电源保护未确认。场地管理员只确认空间，不代表配套。可以现在更正过强措辞，暂缓取消原位仍请负责者确认，不由写稿人自动许。公告分事件、更正、措施和更新时点，旁附无私人身份清单。中午联系三点报，缺答案就给负责人和后续选择，不把按时发当全完成。费用查相关凭证，不贴整封邮件或预许全退；保护个人不隐藏对决定不利事实。道歉不能代替处理，也不把异议者变唯一罪人。目标是选择和进度可核，而非写一个看似完美的版本堵住质疑。支持试与确认迁移是不同阶段，未答事项要向相应组核实，不以谁配合谁不配合替代问题处理。起草人的更正建议和负责人的执行承诺也要分别标明，读者才能知道措施何时生效。",
    ],
    review: [
      "Nhớ hai câu sai, ba trạng thái mục việc và giới hạn công bố nguồn riêng.",
      "Recall inaccurate claims, action states and privacy limits for source disclosure.",
      "回想错误表述、事项状态及私人来源披露边界。",
    ],
  },
  {
    title: [
      "Viết đánh giá phê bình gắn nhận xét với lời cụ thể",
      "A critical review anchored in specific language",
      "把评论判断连到具体语言",
    ],
    text: "以下为虚构短片文字脚本及两份评论。脚本写，一名学生离校前整理房间，先把墙上的奖状取下，留下颜色较浅的方块；他把准备丢的空盒又放回桌上，给家人发消息说，快了，就差一点。镜头没有展示门外的人，只在最后传来一次轻敲，他的手停在抽屉把手上，画面结束。来源甲的评论说，这部片极其深刻，真实反映了所有年轻人面对人生转折时的完整心理，所有观众必然感动。来源乙说，它没交代来敲门的人和空盒是什么，所以完全失败，导演根本没有想清楚。两位评论者都没引用具体句子，也没说明自己的评价标准。安原来以为，写评论只需要选喜欢或不喜欢，再用几个更强烈的形容词显得有观点。小林请她把深刻、失败、真实和完整分别改写成可以回到脚本讨论的问题，发现强烈口气并不自动形成可回应的判断。\n\n安先提出一个有限阅读标准：片段是否通过可指认的物件、动作与信息延迟，让读者感到离开前的犹豫，而不是是否给出人物一生的全知说明。奖状拿走后留下浅块，让曾经存在的经历通过缺位显现；丢盒又放回、快了却就差一点，使离开动作与拖延话语形成张力。最后一次轻敲和停手没有揭示门外身份，可能把未完成的选择留给读者，但不能据此断定作者证明所有年轻人都如此。安也保留批评空间：如果作品目的是让观众判断敲门人的具体身份，现有脚本确实信息不足；如果目的是形成尚未决断的时刻，未交代不一定就是缺陷。目的不能由评论者任意选来让作品永远免于批评，要结合镜头安排和反复出现的动作判断，并说明这一理解只是有依据的读法。\n\n她写评议时，先给总判断，再用两处细节说明其如何产生效果，随后讨论一个可能代价。取奖状和放盒对照有效呈现迟疑，但如果观众对物件没有足够关联，留白也可能让人难以进入；这应作为阅读体验的限制，而不是改写为导演一定没有想过。安没有把自己感动推成所有观众必然感动，也不把自己想要清楚结尾当作全体评价标准。她试着为不同意见留下可核回应：读者可以指出浅块更像整理痕迹而非感情负担，或认为快了只是时间陈述，那就需要比较它与放回盒子、停手之间的关系，不只互相争谁懂艺术。老师最后让大家检查每个形容词后是否有语言依据、效果解释与适用范围。评论不是把引文堆满就有说服力，引用后仍要说明为何与判断相关；同样，不必把所有句子解释成同一象征，也不能用留白一词为任何信息缺失辩护。准确而有立场的评论能够同时肯定一种效果、指出不确定与代价，并让读者看见自己的判断是怎样从文本走出来，而不是由赞美或否定的声量决定。",
    vi: "Đây là kịch bản chữ phim ngắn hư cấu và hai bình. Sinh viên trước rời trường dọn phòng, gỡ giấy khen tường để ô màu nhạt, hộp rỗng định vứt lại đặt bàn, nhắn nhà sắp rồi còn chút. Không thấy người ngoài cửa, cuối một tiếng gõ nhẹ, tay dừng trên nắm ngăn, hết. A khen cực sâu, thật mọi tâm lý hoàn chỉnh của toàn người trẻ chuyển đời, ai xem cũng xúc động. B chê không kể ai gõ/hộp gì nên thất bại hết, đạo diễn chưa nghĩ kỹ. Không ai dẫn lời hay chuẩn. An tưởng bình chỉ thích/không thêm tính từ mạnh cho lập trường. Lâm nhờ đổi sâu, thất bại, thật, hoàn chỉnh thành câu hỏi quay kịch bản bàn, thấy giọng mạnh không tự thành phán xét có thể đáp.\n\nAn đặt chuẩn giới hạn: vật, hành động và chậm thông tin có làm cảm do dự trước đi, không phải toàn tri cả đời. Giấy khen lấy để vết nhạt cho quá khứ hiện qua vắng; vứt lại đặt, sắp rồi nhưng còn chút căng đi với trì lời. Gõ cuối/dừng tay không lộ ai, có thể giữ lựa chọn chưa xong, không vì vậy mọi trẻ đều thế. Còn khoảng chê: nếu mục tiêu biết ai gõ thì thật thiếu; nếu tạo khoảnh chưa quyết thì chưa rõ không hẳn lỗi. Người bình không tự chọn mục tiêu để tác phẩm miễn phê mọi lúc, phải theo sắp cảnh/hành động lặp, ghi là cách đọc có đỡ.\n\nBài bình tổng rồi hai chi tiết giải hiệu ứng, sau một cái giá. Gỡ khen/đặt hộp đối hiệu quả chần chừ nhưng ai không liên tưởng được vật có thể khó vào; đó là giới hạn trải nghiệm, không đạo diễn chắc chưa nghĩ. An không xúc động mình thành ai cũng, không sở thích kết rõ thành chuẩn chung. Để đối kiến kiểm được: có thể nói vết nhạt chỉ dấu dọn, sắp chỉ giờ, cần so với hộp lại/đứng tay chứ không cãi ai hiểu nghệ thuật. Cô kiểm mỗi tính từ sau có căn ngôn ngữ, giải tác dụng, phạm vi. Không chất trích là thuyết phục, phải vì sao liên quan; không mọi câu một biểu tượng, không dùng từ chừa trống bênh mọi thiếu. Bình có lập trường vẫn khen tác dụng, nêu chưa chắc và giá, cho thấy từ văn tới phán, không âm lượng khen/chê. Người học có thể chọn một đánh giá khác nhưng cần cùng trách nhiệm dẫn chứng, tách mục đích được cảnh hỗ trợ với mong muốn riêng. Khi viết lại, nên nêu phần mình biết từ kịch bản khác phần tưởng tượng ở ngoài, chẳng hạn ai đứng cửa hoặc hộp chứa gì trước. Bản bình không yêu cầu giải bí mật cuối mà chứng cách hiệu ứng được tạo và chỗ hiệu ứng có thể không tới độc giả. Nhờ vậy kết luận giới hạn hơn lại có thể tranh luận sâu hơn nhãn tất cả hoàn hảo hay toàn bộ thất bại.",
    en: "These are a fictional short-film script and two reviews. Before leaving school, a student clears a room: certificates come off the wall, leaving pale rectangles; an empty box meant for disposal returns to the desk; a family message says nearly ready, just a little left. Nobody outside the door is shown. One soft knock is heard, the hand stops on a drawer handle and the image ends. A calls the film exceptionally profound, a complete truthful account of every young person's transition, guaranteeing emotion for all viewers. B calls it a total failure because the caller and box remain unexplained, asserting the director never thought it through. Neither gives language or a standard. An initially thinks reviewing means choosing like or dislike and adding forceful adjectives. Lin converts each evaluative word into a question answerable from the script.\n\nAn proposes a bounded criterion: whether objects, actions and delayed information create hesitation before departure, not omniscient psychology for an entire life. Removed certificates leave the past present through absence; returning a discarded box and saying nearly but not quite contrast departure with delay. A knock and stopped hand may retain an unfinished choice without establishing everyone's psychology. Criticism remains possible: identifying the visitor would require more information, while an unresolved moment may usefully withhold it. A reviewer cannot invent purposes to immunize every omission; the arrangement and repeated actions must support the reading, labelled as a reading.\n\nThe review gives an overall judgment, explains two details and names a cost. Certificates and the box effectively suggest hesitation, yet limited associations may keep some viewers outside the scene. That is an experience limit, not proof the director had no thought. Personal emotion is not universal emotion, nor is a preferred clear ending everyone's standard. Alternative readings can treat pale marks as simple clearing or nearly as time, then compare these with the returned box and stopped hand rather than argue over artistic authority. Each adjective needs textual support, an account of effect and scope. Quotes alone are insufficient without relevance; every object need not become one symbol, and negative space cannot excuse every gap. A different position is welcome under the same evidential responsibility. Separate script information from invented history of the caller or box. The task is explaining how effects arise and where they may fail, not solving an ending's secret. A bounded judgment can support deeper debate than perfection or total-failure labels.",
    objectives: [
      [
        "Gắn tính từ đánh giá với chi tiết, cơ chế hiệu ứng và phạm vi.",
        "Connect evaluative terms to details, effect and scope.",
        "把评价词连接到细节、效果与范围。",
      ],
      [
        "Nêu mục đích có căn cứ, đối kiến và cái giá mà không đoán tâm tác giả.",
        "State a supported purpose, counterreading and cost without inventing author psychology.",
        "提出有据目的、异读和代价，不猜作者心理。",
      ],
    ],
    points: [
      p(
        [
          "Trích rồi giải liên quan",
          "Quote and explain relevance",
          "引用后解释关联",
        ],
        [
          "Lấy/vắng, bỏ/đặt, sắp/chưa tạo quan hệ, không chỉ kể lại đồ. Sâu là kết luận cần giải vì sao, không tự đúng khi đặt sau nhiều trích.",
          "Removal/absence, discard/return and nearly/not yet form relations beyond an object list. Profound requires an explanation, not validity from many quotations.",
          "取走缺位、丢弃放回、快了未完构成关系，不只物件清单。深刻要解释，不因引文多自动成立。",
        ],
        [
          [
            "形容词后应有依据和效果解释。",
            "xíng róng cí hòu yīng yǒu yī jù hé xiào guǒ jiě shì",
            "sau tính từ nên có căn cứ và giải tác dụng",
            "Evaluative adjectives need evidence and an effect account",
          ],
          [
            "引文堆积不能代替相关性说明。",
            "yǐn wén duī jī bù néng dài tì xiāng guān xìng shuō míng",
            "chất trích không thay giải liên quan",
            "Accumulated quotations do not establish relevance",
          ],
        ],
      ),
      p(
        [
          "Mục đích không là lá chắn vô hạn",
          "Purpose is not unlimited immunity",
          "目的不是无限免批护盾",
        ],
        [
          "留白 có thể hiệu ứng nhưng phải gắn cảnh, không mọi thiếu là nghệ thuật. Cá nhân khó hiểu là dữ kiện đọc, chưa chứng đạo diễn không nghĩ; muốn kết rõ không chuẩn toàn bộ.",
          "Omission may be an effect if the scene supports it, not every gap as art. Difficulty is a reading experience, not proof of an unthinking director or a universal ending standard.",
          "留白可有效果但须据镜头，不是每缺皆艺术。难进入是阅读经历，不证导演没想，也非全体标准。",
        ],
        [
          [
            "保留未知可以有效，也可能有阅读代价。",
            "bǎo liú wèi zhī kě yǐ yǒu xiào yě kě néng yǒu yuè dú dài jià",
            "giữ chưa biết có tác dụng cũng có giá đọc",
            "Withholding can work and still have a reading cost",
          ],
          [
            "个人感动不能改成所有观众必然感动。",
            "gè rén gǎn dòng bù néng gǎi chéng suǒ yǒu guān zhòng bì rán gǎn dòng",
            "mình cảm không đổi tất cả chắc cảm",
            "Personal emotion cannot become guaranteed emotion for every viewer",
          ],
        ],
      ),
    ],
    vocabulary: [
      ["脚本", "jiǎo běn", "kịch bản", "script", "用于说明镜头动作话语的文本"],
      [
        "奖状",
        "jiǎng zhuàng",
        "giấy khen",
        "certificate",
        "记录表彰的纸面物件",
      ],
      ["缺位", "quē wèi", "vắng vị trí", "absence", "原有物不在后留下位置"],
      [
        "信息延迟",
        "xìn xī yán chí",
        "trì thông tin",
        "delayed information",
        "不立即告诉读者某项内容",
      ],
      ["全知", "quán zhī", "toàn tri", "omniscient", "掌握人物全部心理和事实"],
      [
        "留白",
        "liú bái",
        "chừa khoảng",
        "negative space",
        "未完全交代而留下解释空间",
      ],
      ["免于", "miǎn yú", "miễn khỏi", "immune from", "不接受某种要求或批评"],
      ["代价", "dài jià", "cái giá", "cost", "表达选择带来的不足"],
      ["堆积", "duī jī", "chất chồng", "accumulate", "只增加数量而未说明联系"],
      ["象征", "xiàng zhēng", "tượng trưng", "symbol", "物件与更广意义的联系"],
      [
        "说服力",
        "shuō fú lì",
        "sức thuyết phục",
        "persuasiveness",
        "让读者接受推理的能力",
      ],
      [
        "相关性",
        "xiāng guān xìng",
        "tính liên quan",
        "relevance",
        "引文是否支持当前判断",
      ],
      [
        "异读",
        "yì dú",
        "cách đọc khác",
        "alternative reading",
        "根据同一文本提出不同解释",
      ],
      ["铺垫", "pū diàn", "dẫn nền", "setup", "为后续效果安排线索"],
      [
        "声量",
        "shēng liàng",
        "độ lớn lời",
        "rhetorical volume",
        "评价语气强烈的程度",
      ],
      [
        "标准",
        "biāo zhǔn",
        "tiêu chuẩn",
        "criterion",
        "据以判断表达效果的尺度",
      ],
    ],
    questions: [
      c(
        "两份评论共同缺少什么？",
        ["具体依据与评价标准", "强烈肯定或否定", "主观立场", "给导演下判断"],
        0,
        "有声量不等于可回应评论。",
      ),
      c(
        "奖状浅块可支持什么读法？",
        [
          "过往经缺位显现",
          "所有年轻人心理已完全记录",
          "导演真实一生已知",
          "来敲门者身份已证",
        ],
        0,
        "读法有据仍有限制。",
      ),
      {
        ...c(
          "听课文，最后发生什么？",
          [
            "轻敲后手停抽屉把手",
            "门外人清楚露面",
            "空盒内物完整展示",
            "学生全部情绪被旁白解释",
          ],
          0,
          "未交代与动作关系需具体分析。",
        ),
        skill: "listening",
      },
      c(
        "留白何时可成有据解释？",
        [
          "与镜头动作目的有对应",
          "任何信息缺失都自动艺术",
          "只要评论者喜欢就免批",
          "不准其他读法出现",
        ],
        0,
        "目的非任意护盾。",
      ),
      c(
        "观众难进入可以怎样写？",
        [
          "作为效果可能代价而非证明作者没想",
          "所有人都必定厌恶",
          "导演一定无任何思考",
          "因此所有细节应删",
        ],
        0,
        "经历、动机和全体结论分开。",
      ),
      c(
        "最合适评论结构是什么？",
        [
          "判断细节效果限制与可能异读",
          "只选喜欢加最强词",
          "用引文数量替全部推理",
          "只猜盒子真相",
        ],
        0,
        "清楚立场也需证据与范围。",
      ),
      t(
        "补全未完全交代而留下解释空间的表达方式：留___。只写汉字。",
        "白",
        "是否有效仍须结合具体镜头，不是任何缺项都可这样辩护。",
      ),
    ],
    sound: [
      "引文之后还要说明它怎样支持评价。",
      "yǐn wén zhī hòu hái yào shuō míng tā zěn yàng zhī chí píng jià",
      [
        "Nhấn 还要 và 怎样, 引文 yǐnwén giữ n. Đọc quan hệ hỗ trợ rõ thay liệt trích không giải.",
        "Stress 还要 and 怎样. Keep final n in 引文 yǐnwén and make the evidential relation clear rather than reciting quotes.",
        "突出还要、怎样；引文yǐnwén保留n韵尾，读清支持关系，不是只列引文而没有解释。",
      ],
    ],
    extraSound: [
      "个人感动不能证明所有观众必然感动。",
      "gè rén gǎn dòng bù néng zhèng míng suǒ yǒu guān zhòng bì rán gǎn dòng",
      [
        "Đối chiếu 个人/所有, nhấn 不能. 观众 guānzhòng có n rồi zh và ng cuối, giữ đủ để rõ nhóm.",
        "Contrast 个人 with 所有 and stress 不能. Keep n, zh and final ng in 观众 guānzhòng.",
        "个人与所有对比，突出不能；观众guānzhòng保留n接zh及ng韵尾，范围不能在快读时丢失。",
      ],
    ],
    write: [
      "sentence",
      ["引文之后仍要解释相关性。", "个人感动不能代表全部观众。"],
    ],
    extraWriting: [
      [
        "Viết bình có lập trường với hai chi tiết, hiệu ứng, phản biện và giá đọc.",
        "Write a positioned review with details, effect, counterreading and cost.",
        "写有立场评论，含细节效果异读及代价。",
      ],
      "我认为片段用物与停顿有效形成离校前犹豫，但不是所有年轻人完整心理。取奖状留浅块使经历经缺位显现，丢盒又放和快了却差一点让行动与拖延紧张，最后敲门停手保未决时刻。应说明这些关系，不只用深刻或堆引文。观众未能联想物件可能难进入，是代价而非导演必没想；若目的判门外身份则确实资料不足，若呈现未决可有作用，但目的须由安排支持，不任意免批。异读可把浅块当整理痕迹，应再对放盒停手比较。个人感动不证明人人必感，留白不替所有缺失辩护，直译意象也不需个个同一象征。评论让判断从语言走出，列范围、依据、作用与限制，保持可争论而非靠声量定成败。甲的完整真实与乙的全失败都超出脚本，前者以个人效果推广所有，后者从未交代推作者未思；两者需要各自修正，不能只选一边强词。",
    ],
    speak: [
      [
        "Giải thích nhận xét bằng lời cụ thể thay khen/chê tuyệt đối.",
        "Explain a review through specific language rather than absolute praise or dismissal.",
        "用具体语言说明评价，不绝对赞否。",
      ],
      "我会先给有限标准，是否用动作物件与信息延迟呈现离开前犹豫，而非一生全知。浅块让奖状不在仍留痕，空盒丢又放、快了还差一点构成拖延关系，敲门停手又留未决。它们可支持有效，不证所有观众必感。若物件关联不够也可能使人难进入，要写代价，不猜导演没想。目的须据镜头，不能用留白包办任何缺失；门外身份或盒内历史也未给。异读可以讨论浅块只是整理，那就回动作关系比较，而非争谁懂艺术。每个形容词连依据、效果与范围，引用后解释相关，允许肯定和批评并存，不拿赞否声量替推理。甲把可能效果放大成所有人完整心理，乙把结尾未说明放大成导演没想，都是不同层次越界。评论可明确我的阅读而不代替全体，也可以指出哪种目标尚无信息支持。引文数量再多，不解释为何与评价相关仍不足说服，不必强迫每物同一象征。",
    ],
    review: [
      "Nhớ chuẩn giới hạn, hai quan hệ chi tiết và một cách đọc khác có thể kiểm.",
      "Recall the criterion, detailed relations and a checkable counterreading.",
      "回想有限标准、细节关系和可核异读。",
    ],
  },
  {
    title: [
      "Giải thích câu đùa có dấu văn hóa trong bối cảnh",
      "Mediating culturally marked humor in context",
      "结合语境解释带文化标记的幽默",
    ],
    text: "以下为本课原创的虚构聚餐片段及两份解读。主人把最后一盘菜端上桌，笑着说，随便做了两个菜，大家将就一下。桌上其实已经摆了八盘，客人看着满桌又看主人，回答，这个随便看来还挺忙。众人笑了，主人把空碗往里推，说，先吃，故事等吃饱再讲。来源甲，一位新学习者的说明：主人故意虚报菜数，客人指出他不诚实，所以大家嘲笑主人。来源乙，另一位参与者的解释：在这次熟人聚餐里，两个菜和将就的轻描淡写与丰盛桌面形成反差，客人顺着随便造出忙的回话，像是接住主人自谦再轻轻打趣。该解释说明笑声与友好可能相容，但没有调查每位在场者的感受，也不能证明这种说法在所有中文聚餐都相同。安起初想给外国同伴一句固定规则，中文主人都不说真话，这样最容易记；小林提醒，容易记的定型可能比原误解更难修正。\n\n两人先把字面、交往动作与本例线索分开。字面是菜少且普通，交往上可能降低客人受招待的压力，八盘、笑容、熟人关系和后续继续吃饭支持这种解读；这不把菜数虚报解释成任何场合都可忽视事实。若一位过敏者询问成分，或实际要计算份量，字面数目与材料就应明确，不能用自谦场景替代需要准确回答的问题。客人的随便还挺忙把主人淡化与准备劳动连起来，幽默不只来自数字错误，也来自双方共同看见反差并愿意沿它回应。没有共同背景时，直译将就可能让人以为食物不好或自己不受欢迎；解释式译法能说明客气和玩笑，却也可能把轻巧的互相回应变成一段说教。\n\n老师让安为不同听者准备两层帮助。正在吃饭的同伴只需一个短提示，这里像是在客气，客人也在友好打趣，然后可以看对方反应或礼貌确认；学习笔记则保留原句与盘数，分析随便、将就、忙之间的关系，并注明这是本场景的可能功能而非所有人的固定性格。她没有直接替每个笑的人说他们完全没有被冒犯，也不把客人一句打趣写成认真指控。若要翻译成另一种语言，既可保留主人淡化与客人回应的结构，也可在旁注解释数目并非此时精确计量；不应偷偷改成另一文化的成语后宣称所有效果不变。最终两人把甲修正为，一种过于字面的读法忽略了场景反差，但乙的友好解释也要保留范围。幽默调解不是保证每个人都会笑，更不是以文化为由要求不舒服的人接受；它帮助听者理解可能在做什么，并留下追问和不同体验的位置。文化线索能指导解释，却不能替代当下关系、语气和需要被认真对待的具体问题。",
    vi: "Đây là cảnh bữa cơm hư cấu bài tự viết cùng hai giải. Chủ bưng đĩa cuối cười nói làm tùy hai món mọi người tạm dùng. Thực bàn tám đĩa, khách nhìn bàn nhìn chủ đáp cái tùy này xem ra cũng khá bận. Cười, chủ đẩy bát vào bảo ăn trước chuyện no kể. A, người mới, giải chủ cố khai sai số, khách chỉ không thật nên mọi người cười nhạo. B, người tham gia khác: trong bữa quen này, hai món/tạm dùng giảm nhẹ đối bàn phong phú, khách nối tùy với bận, như nhận tự khiêm rồi trêu nhẹ. Giải ủng hộ cười thân thiện có thể nhưng chưa khảo mọi cảm, không chứng mọi bữa Trung như thế. An muốn quy tắc dễ nhớ chủ Trung đều không thật. Lâm nhắc khuôn dễ nhớ có khi khó sửa hơn hiểu lầm đầu.\n\nTách sát chữ, hành động giao tiếp, dấu tại cảnh. Chữ ít/bình thường, chức năng có thể bớt áp lực được tiếp, tám đĩa/cười/quen/ăn tiếp đỡ; không thành mọi hoàn cảnh bỏ chính xác. Nếu người dị ứng hỏi thành phần hay cần tính phần, phải nói rõ số/vật liệu, không mượn tự khiêm thay câu cần chuẩn. Khách tùy khá bận nối sự giảm công với lao động chuẩn, đùa không chỉ do sai số mà cùng thấy phản và thuận đáp. Thiếu nền, dịch tạm dùng sát làm tưởng thức ăn tệ hay không được đón. Giải ý nói khách sáo/vui nhưng dễ biến đáp nhẹ thành giảng dài.\n\nCô nhờ hai tầng: bạn đang ăn chỉ gợi ngắn ở đây như khách sáo, khách trêu thân, có thể nhìn phản ứng/hỏi lịch sự. Vở giữ câu gốc/số đĩa, phân quan hệ tùy–tạm–bận, ghi có thể chức năng cảnh này, không tính cách mọi người. An không nói hộ ai cười đều chẳng khó chịu, không biến trêu thành cáo buộc nghiêm. Dịch ngôn ngữ khác có thể giữ giảm nhẹ/chơi lại, chú cạnh về số không đếm chuẩn lúc ấy; không lén thay thành thành ngữ văn hóa khác rồi bảo mọi hiệu quả như nhau. Sửa A đọc quá sát thiếu phản bối cảnh, B thân thiện vẫn giữ phạm vi. Hòa giải hài không bảo ai cũng cười, không lấy văn hóa ép người khó chịu phải chịu, mà giúp hiểu điều có thể đang làm, chừa hỏi và trải nghiệm khác. Dấu văn hóa hướng giải không thay quan hệ, giọng, câu cụ thể đáng nghiêm. Người học cần nhớ tính chính xác trong câu hỏi thành phần không bị xóa chỉ vì người nói đang tiếp khách; mục tiêu giao tiếp và nhu cầu an toàn khác cần được phân biệt. Phần giải ngắn cũng không được coi cười là bằng chứng đủ rằng tất cả hiểu giống. Nếu người mới hỏi lại, có thể kể đầy dấu cảnh thay quy ngay lỗi cho họ không hiểu văn hóa, vì thiếu nền và khác trải nghiệm là phần cuộc giao tiếp hiện tại cần giải thích. Chọn giữ nguyên hay chú thích cần nêu tác dụng đạt/mất thay chỉ dùng một nhãn bản dịch đúng.",
    en: "This original fictional meal scene has two interpretations. The host brings the last dish, smiles and says only a couple of things were casually made, asking everyone to make do. Eight dishes actually fill the table. A guest looks from table to host and says this 'casual' seems rather busy. People laugh; the host moves bowls inward and invites eating before stories. Source A, a new learner's account, sees deliberate false counting, an accusation of dishonesty and ridicule. Source B, another participant, sees understated couple/make-do language against abundance and a reply linking casualness to preparation work: accepting self-deprecation and gently teasing. Friendly laughter is compatible with these clues but not verified for every person or every Chinese meal. An proposes a memorable rule that Chinese hosts never tell the truth. Lin warns against an even harder stereotype.\n\nThey separate literal meaning, interaction and evidence. The words minimize food, while eight dishes, smiles, familiarity and continued eating support pressure-reducing hospitality. This does not excuse inaccuracy in every setting. Questions about ingredients from someone with an allergy or actual portion calculations need explicit answers rather than a borrowed hospitality rule. The joke depends on shared recognition of contrast and willingness to respond, not merely an incorrect number. Literal make-do wording may suggest poor food or exclusion to someone missing context; explanation can clarify politeness but turn a light exchange into a lecture.\n\nTwo layers help different listeners. A companion eating now needs a short possibility—polite understatement and friendly teasing—with room to observe or ask. Study notes retain words, dish count and the relationship among casual, make do and busy, bounded to this situation rather than national character. Nobody can speak for every laugher's comfort or turn teasing into a serious accusation. Translation may retain understatement/reply structure and gloss the non-measuring use of the number; silently substituting another culture's idiom does not establish identical effect. A's literal reading misses the scene, while B's interpretation retains limits. Humor mediation guarantees neither laughter nor an obligation for uncomfortable people to accept it. It offers plausible functions and room for questions and differing experience. Cultural clues guide interpretation without replacing present relationships, tone or legitimate concrete questions. A short explanation also should not treat laughter as sufficient evidence of shared understanding. A learner's follow-up deserves contextual detail, not blame for supposedly failing an entire culture. Translation choices need explicit gains and losses rather than a single correct label.",
    objectives: [
      [
        "Giải hài theo đối lập lời–cảnh, hành động qua lại và nhu cầu lúc đó.",
        "Explain humor through word-scene contrast, reciprocal action and present needs.",
        "据话语情境反差、互动和当前需要解释幽默。",
      ],
      [
        "Chọn giải ngắn/chú giải, giữ phạm vi và chỗ cho trải nghiệm khác.",
        "Choose a brief explanation or gloss while preserving scope and different experiences.",
        "选简短提示或注释，保留范围及不同体验。",
      ],
    ],
    points: [
      p(
        [
          "Sai số không là toàn bộ câu đùa",
          "A wrong number is not the whole joke",
          "数字不准不是幽默全部",
        ],
        [
          "Tám đĩa và lời hai món, cùng 随便 và 忙 tạo tương tác, không chỉ phát hiện không thật. Gần gũi/cười đỡ cách đọc, không quy cả dân; số nguyên liệu chính xác khi được hỏi vẫn khác chức năng.",
          "Eight dishes, two things and casual/busy create interaction beyond dishonesty. Familiarity and smiles support a reading, not a nation-wide rule; ingredient questions have a different accuracy need.",
          "八盘两菜、随便忙构成互动，不只是抓不诚实。熟人笑支持一种读法非全民规则，成分准确问题属另一需要。",
        ],
        [
          [
            "文化线索不能替代当前关系与具体问题。",
            "wén huà xiàn suǒ bù néng tì dài dāng qián guān xì yǔ jù tǐ wèn tí",
            "dấu văn hóa không thay quan hệ và câu cụ thể",
            "Cultural clues cannot replace the present relationship or question",
          ],
          [
            "客气用法不取消成分询问的准确要求。",
            "kè qi yòng fǎ bù qǔ xiāo chéng fèn xún wèn de zhǔn què yāo qiú",
            "khách sáo không hủy nhu cầu chính xác hỏi thành phần",
            "Politeness does not cancel accuracy in ingredient questions",
          ],
        ],
      ),
      p(
        [
          "Giải ý không ép cảm xúc",
          "Explain function without imposing feelings",
          "解释作用不强定感受",
        ],
        [
          "Lời gợi hiện tại ngắn, vở giữ nguồn; không nói ai cười đều thấy thân, không ép khó chịu vì văn hóa. Thay idiom cần nêu thay, không công bố tương đương tất cả.",
          "Use a short immediate hint and fuller sourced notes. Do not assign friendliness to every laugher or demand acceptance as culture. Disclose idiom substitution rather than claim total equivalence.",
          "当下短提示，笔记留来源。不替每个笑者认友好，不以文化要求接受不适；换成语须说明，非全部等价。",
        ],
        [
          [
            "解释幽默不保证每个人都会笑。",
            "jiě shì yōu mò bù bǎo zhèng měi gè rén dōu huì xiào",
            "giải hài không bảo ai cũng cười",
            "Explaining humor does not guarantee everyone laughs",
          ],
          [
            "友好读法仍应保留不同体验的位置。",
            "yǒu hǎo dú fǎ réng yīng bǎo liú bù tóng tǐ yàn de wèi zhì",
            "cách đọc thân vẫn chừa trải nghiệm khác",
            "A friendly reading should leave room for different experience",
          ],
        ],
      ),
    ],
    vocabulary: [
      ["聚餐", "jù cān", "ăn tụ họp", "shared meal", "多人一起吃饭的活动"],
      [
        "自谦",
        "zì qiān",
        "tự khiêm",
        "self-deprecation",
        "把自己的准备或付出说得较轻",
      ],
      [
        "轻描淡写",
        "qīng miáo dàn xiě",
        "nói giảm nhẹ",
        "understate",
        "把实际较充分事说得平淡",
      ],
      ["将就", "jiāng jiu", "tạm dùng", "make do", "本场景可作客气而需看语境"],
      ["打趣", "dǎ qù", "trêu vui", "tease", "以轻松方式回应对方"],
      ["嘲笑", "cháo xiào", "cười nhạo", "ridicule", "带否定轻蔑的笑"],
      [
        "定型",
        "dìng xíng",
        "khuôn cố định",
        "stereotype",
        "把多样人群归成单一特征",
      ],
      ["反差", "fǎn chā", "đối lập", "contrast", "文字与场景形成明显差别"],
      [
        "份量",
        "fèn liàng",
        "khẩu phần lượng",
        "quantity",
        "实际可供食用的多少",
      ],
      ["成分", "chéng fèn", "thành phần", "ingredient", "食物由什么构成"],
      ["冒犯", "mào fàn", "làm khó chịu", "offend", "使对方感到不被尊重"],
      [
        "调解",
        "tiáo jiě",
        "giúp hiểu giữa bên",
        "mediate",
        "帮助不同理解者沟通",
      ],
      ["旁注", "páng zhù", "chú cạnh", "side gloss", "正文旁补充解释"],
      ["成语", "chéng yǔ", "thành ngữ", "idiom", "固定形式的习用表达"],
      ["知情", "zhī qíng", "biết bối cảnh", "informed", "了解当前相关信息"],
      [
        "得失",
        "dé shī",
        "được mất",
        "gains and losses",
        "选择带来的作用与代价",
      ],
    ],
    questions: [
      c(
        "本例字面与场景有什么反差？",
        [
          "说两个菜而桌有八盘",
          "桌上没有任何菜",
          "客人未到主人已离",
          "每人都准确逐盘计量",
        ],
        0,
        "反差与关系、笑和回应共同支持解释。",
      ),
      c(
        "客人随便还挺忙主要怎样构成回应？",
        [
          "把淡化与准备劳动连成打趣",
          "正式宣布主人违法",
          "证明全体被冒犯",
          "否认桌上实际菜数",
        ],
        0,
        "不只数字不诚实，应看互动功能。",
      ),
      {
        ...c(
          "听课文，主人接着说什么？",
          [
            "先吃，故事吃饱再讲",
            "所有人必须承认不累",
            "马上取消所有菜",
            "不允许任何问题",
          ],
          0,
          "后续行为是解释场景的一部分。",
        ),
        skill: "listening",
      },
      c(
        "哪项需要与自谦用法分开？",
        [
          "询问成分或实际份量需准确",
          "只要聚餐所有数字皆无意义",
          "对过敏提问可以客气省略",
          "文化永远替代具体需要",
        ],
        0,
        "本例不是取消所有事实精度。",
      ),
      c(
        "对正在吃的同伴怎样帮助合适？",
        [
          "短提示可能功能并留确认空间",
          "长篇强迫接受某国性格",
          "说所有中文者都不真",
          "不许表达不同感受",
        ],
        0,
        "不同受众可分深浅而不强定经验。",
      ),
      c(
        "哪项结论超出材料？",
        [
          "每个人都完全没被冒犯且所有场合一样",
          "本例八盘与措辞有反差",
          "甲过于字面漏场景",
          "乙友好读法仍有限",
        ],
        0,
        "不替全体与全部文化发言。",
      ),
      t(
        "补全把自己付出说得轻的表达方式名称：自___。只写汉字。",
        "谦",
        "本例支持这种可能功能，不等于全体固定规则。",
      ),
    ],
    sound: [
      "解释幽默不等于替每个人保证友好感受。",
      "jiě shì yōu mò bù děng yú tì měi gè rén bǎo zhèng yǒu hǎo gǎn shòu",
      [
        "Nhấn 不等于 và 每个人. 幽默 yōumò có m không bật hơi, tách nghĩa với bảo đảm cảm xúc.",
        "Stress 不等于 and 每个人. 幽默 yōumò uses m in the second syllable; keep explanation distinct from guaranteed feeling.",
        "突出不等于、每个人；幽默yōumò第二音节m清楚，解释功能与保证感受分组，保留不同体验。",
      ],
    ],
    extraSound: [
      "客气用法不能取消具体成分问题的准确要求。",
      "kè qi yòng fǎ bù néng qǔ xiāo jù tǐ chéng fèn wèn tí de zhǔn què yāo qiú",
      [
        "客气 kèqi có 气 nhẹ, nhấn 不能 và 准确. 成分 chéngfèn có 分 đọc fèn, khác 分开 fēn.",
        "客气 is kèqi with neutral 气. Stress 不能 and 准确; 分 in 成分 chéngfèn is fèn, unlike fēn in 分开.",
        "客气kèqi的气轻声，突出不能、准确；成分chéngfèn的分读fèn，区别分开fēn，具体需要清楚。",
      ],
    ],
    write: [
      "sentence",
      ["自谦用法要结合当前场合。", "解释幽默不保证每个人都笑。"],
    ],
    extraWriting: [
      [
        "Giải câu đùa theo cảnh, cân dịch và giữ khác trải nghiệm.",
        "Explain the humor contextually, weighing translation and different experiences.",
        "结合情境解释幽默，评译法并保不同体验。",
      ],
      "八盘与随便两个菜将就有反差，主人笑、熟人关系、后续吃饭和客人把随便接成忙，支持自谦与轻趣读法。甲只按虚报和揭穿读，漏交往功能；乙较合场景，仍不调查全体感受或推广所有中文饭局。可给当下同伴短提示并留问，笔记保原词与关系。直译可能像食物不好，解释式又可能变说教；换其他文化成语需说得失，不宣称等效。自谦不能取消过敏者成分或份量问题的准确要求，文化也不要求被冒犯者必须接受。解释帮助理解可能在做什么，不保证人人笑，不以定型取代语气关系和具体需要；笑声不是全体同体验的证明。主人推碗说先吃，也是后续关系线索，不要只剪一句词典直译就断指控。若另换目标语熟语，应说明改动与损失，并让学习者仍能看见原句，而不把译者选的笑点说成所有人本来同一意图。",
    ],
    speak: [
      [
        "Giải một câu đùa mà không phổ quát hoặc nói hộ cảm xúc mọi người.",
        "Explain the joke without generalizing or assigning everyone's feelings.",
        "解释笑话而不泛化文化或代定感受。",
      ],
      "我先说本场景的反差，主人称随便两个菜而有八盘，笑着请将就，客人用随便还忙连回准备劳动，后面继续吃。熟人互动支持自谦打趣，而非一定揭谎，但未证明每人都没不舒服，不能成所有中文主人不真规则。当下给短提示，学习笔记保原句、盘数和关系；直译可能显不欢迎，解释可能丢轻巧，替成语也非全效果一样。若问成分或份量应准确，不能拿文化敷衍真实需要。解释幽默留追问和不同体验，不让人必须笑或接受冒犯，也不怪新手不懂整种文化。材料只支持这一用例的可能作用，文化线索不能替当下关系和认真问题。主人推碗请先吃的动作要与原话一起看，不能截随便一词就翻成不诚实。若目标语换另一惯用说法，要标改哪里及失去什么；解释既不必像上课长讲，也不把笑声当每个人已被照顾的确认。",
    ],
    review: [
      "Nhớ ba dấu cảnh, một nhu cầu phải chính xác và một điều không nói hộ.",
      "Recall contextual clues, a need for accuracy and a feeling not to assign to others.",
      "回想情境线索、准确需要和不能代定的感受。",
    ],
  },
  {
    title: [
      "Tổng hợp tranh luận thành lựa chọn, giữ bất đồng quan trọng",
      "Synthesizing a debate without erasing disagreements",
      "把辩论综合成选项并保留实质分歧",
    ],
    text: "以下为虚构校园资料室开放讨论。来源甲，学生代表：我们希望晚上也能取阅材料，白天有课的人不能被当作没需要。建议每周三晚延长开放两小时，先让现有工作人员轮班，记录实际需求，再决定是否增加。代表没有给出每晚独立使用人数，也未说明工作人员是否同意换班。来源乙，工作人员代表：我们支持更多学生获得资料，但三晚轮班会占用目前白天整理与咨询时间，现有人手不能同时承担两套任务。若必须延时，应讨论补充资源或减少别的工作，而不是把轮班说成没有成本。她提出可先每周一晚预约取阅，但不接受这就等同满足所有晚间需求；没有预约的人及临时查资料仍可能被排除。旁听者另提醒，预约系统在手机上的操作尚未测试，不能把数字入口称成所有人都容易用。两方共享服务目标，却在开放量、人手与需要怎样算被满足上仍有明确分歧。\n\n安整理纪要时，初稿写大家一致同意三晚延时，现员工可无成本轮班，预约已解决剩余问题。小林指出，她把甲的建议、乙的条件和旁听者的未测问题拼成了没人真正同意的方案。另一种写法，学生只要多资源、员工只想少工作，也把两边对公平与服务的理由抹成动机标签。综合不该先假设必须有一个现成共识，再从各句里剪出零件。安于是列了三个可讨论选项：甲方案三晚试行须先确认轮班同意和白天服务代价；乙方案一晚预约须核预约可用性、保留临时需求的处理与未覆盖说明；第三种暂不延时而补送材料渠道，同样要验证人力、等候和谁仍取不到，不能因没有夜班就叫零成本。三个选项都不是会议已经批准的决定。\n\n纪要的共同部分只写两方同意更好取得资料、有限资源须可说明；分歧部分明确保留三晚与一晚、即时与预约、白天维护与夜间使用之间的优先关系。安再列决定前需补的资料，包括分时独立需求、工作人员任务量、班次意愿、预约手机测试与替代渠道响应，指明谁可以提供、何时回来讨论。她没有把数据补齐当成所有价值分歧必然消失的保证：即使知道人数和成本，是否优先晚间即时访问仍可能需要公开取舍。小陈问，不选一个就算没有总结。安回答，总结可以让决定条件更清楚，而非替会议作未授权的决定；如果有权负责者之后选择，也应说明舍掉什么和影响哪些人，保留异议来源与复核条件。最后版本把原话、可核资料、分析选项与待批准安排分别标示。它既不是把所有说法平均成中间时长，也不是把谁说得更坚定当作投票结果。可用的综合应让读者看到共同目标在哪里、真正争点还在哪里、有哪些真实选择及各自需要承担什么，使后续决定能回应分歧，而不是在漂亮的一致同意四个字下把它们悄悄消除。",
    vi: "Sau đây là cuộc thảo luận hư cấu về giờ mở cửa phòng tài liệu của trường. Nguồn A, đại diện sinh viên, mong muốn có thể lấy tài liệu vào buổi tối: những người phải học ban ngày không thể bị coi là không có nhu cầu. Người này đề nghị mở thêm hai giờ vào ba tối mỗi tuần, để nhân viên hiện có luân phiên trực, ghi nhận nhu cầu thực tế rồi mới quyết định có mở rộng tiếp hay không. Tuy nhiên, đại diện chưa cung cấp số người sử dụng riêng biệt từng tối và chưa cho biết nhân viên có đồng ý đổi ca không. Nguồn B, đại diện nhân viên, cũng ủng hộ việc giúp nhiều sinh viên tiếp cận tài liệu hơn. Nhưng trực ba tối sẽ lấy mất thời gian vốn dành cho sắp xếp và tư vấn ban ngày; nhân lực hiện tại không thể làm cả hai phần việc. Nếu cần kéo dài giờ phục vụ, phải bàn việc bổ sung nguồn lực hoặc giảm công việc khác, thay vì gọi luân ca là không tốn chi phí. Người này đề xuất thử cho đặt hẹn lấy tài liệu vào một tối mỗi tuần, nhưng không chấp nhận coi đó là đáp ứng mọi nhu cầu buổi tối: người chưa đặt hẹn và người cần tra cứu đột xuất vẫn có thể không được phục vụ. Một người dự thính nhắc rằng thao tác đặt hẹn trên điện thoại còn chưa được thử nghiệm, nên chưa thể nói ai cũng dễ sử dụng cổng trực tuyến. Hai bên chung mục tiêu phục vụ nhưng vẫn bất đồng về thời lượng mở cửa, nhân lực và cách xác định nhu cầu đã được đáp ứng.\n\nKhi viết biên bản, An ban đầu ghi rằng mọi người nhất trí mở thêm ba tối, nhân viên hiện tại có thể đổi ca mà không phát sinh chi phí, còn đặt hẹn đã giải quyết hết vấn đề còn lại. Lâm chỉ ra rằng cô ghép đề nghị của A, điều kiện của B và vấn đề chưa thử nghiệm do người dự thính nêu thành phương án chưa ai thực sự đồng ý. Cách viết sinh viên chỉ muốn thêm nguồn lực, nhân viên chỉ muốn làm ít cũng biến lý do về công bằng và phục vụ thành nhãn quy kết động cơ. Tổng hợp không nên bắt đầu bằng giả định phải có sẵn đồng thuận rồi cắt câu để tạo ra nó. An liệt kê ba lựa chọn để thảo luận: thử mở ba tối nhưng phải xác nhận sự đồng ý đổi ca và ảnh hưởng đến phục vụ ban ngày; mở một tối có hẹn nhưng phải kiểm tra khả năng sử dụng, cách xử lý nhu cầu đột xuất và nêu phần chưa đáp ứng; hoặc chưa kéo dài giờ nhưng bổ sung kênh chuyển tài liệu, vẫn phải kiểm tra nhân lực, thời gian chờ và ai còn chưa lấy được. Không có ca đêm không có nghĩa là không tốn chi phí. Cả ba đều chưa được cuộc họp phê duyệt.\n\nPhần thống nhất trong biên bản chỉ ghi hai bên mong muốn tiếp cận tài liệu tốt hơn và cần giải thích cách sử dụng nguồn lực hữu hạn. Phần bất đồng giữ rõ ba tối hay một tối, dùng ngay hay đặt hẹn, ưu tiên sắp xếp ban ngày hay phục vụ ban đêm. An liệt kê dữ liệu cần bổ sung trước khi quyết định: số người sử dụng riêng biệt theo từng khung giờ, khối lượng công việc, nguyện vọng nhận ca, thử nghiệm đặt hẹn bằng điện thoại và tốc độ phản hồi của kênh thay thế; đồng thời nêu ai có thể cung cấp và khi nào thảo luận lại. Cô không hứa rằng đủ dữ liệu thì mọi bất đồng giá trị sẽ biến mất: dù biết số người và chi phí, việc ưu tiên tiếp cận ngay vào buổi tối vẫn có thể cần lựa chọn công khai giữa các lợi ích. Trần hỏi liệu không chọn phương án nào thì có được coi là tổng kết không. An trả lời rằng tổng kết có thể làm rõ điều kiện ra quyết định, thay vì thay cuộc họp quyết định khi chưa được trao quyền. Nếu người có thẩm quyền chọn sau đó, họ cần nói rõ phải từ bỏ điều gì, ai chịu ảnh hưởng, giữ nguồn ý kiến phản đối và điều kiện xem xét lại. Bản cuối phân biệt phát biểu gốc, thông tin kiểm chứng được, phương án phân tích và sắp xếp đang chờ duyệt. Nó không lấy trung bình mọi ý kiến thành thời lượng ở giữa, cũng không coi giọng nói quả quyết là kết quả bỏ phiếu. Một bản tổng hợp hữu ích giúp người đọc thấy mục tiêu chung, tranh điểm thực, lựa chọn và hệ quả phải chịu, để quyết định tiếp theo đáp lại bất đồng thay vì xóa chúng dưới bốn chữ nhất trí đồng ý.",
    en: "These are fictional campus resource-room discussions. Source A, students, seeks evening access for those in daytime classes: three nights a week, two extra hours, with existing staff rotating and demand recorded before expansion. Unique users by evening and staff agreement are unspecified. Source B, staff, supports access but notes that three nights displace daytime organization and advice, with no capacity for both workloads. Extension needs resources or reduced duties, not cost-free rotation rhetoric. A one-night booked collection is offered without claiming all needs met; unbooked and spontaneous use remain excluded. A listener adds that phone booking is untested. Shared service aims coexist with disputes over hours, resources and what counts as meeting need.\n\nAn's first minutes announce unanimous three-night approval, free rotation and booking solving all remaining issues. Lin finds student proposals, staff conditions and an untested system fused into a plan nobody accepted. Reducing students to resource demands and staff to laziness similarly erases their fairness and service reasons. Synthesis should not presume consensus then cut clauses to manufacture it. Three discussion options emerge: three nights subject to staffing consent and daytime consequences; one booked night subject to usability, spontaneous-demand handling and acknowledged exclusions; or no extended opening with added delivery channels, still requiring staffing, waiting and unmet-user checks rather than zero cost. None is an approved decision.\n\nCommon ground is limited to better access and explainable resource limits. Differences retain three versus one night, immediate versus booked access and daytime upkeep versus evening use. Needed evidence includes time-specific unique demand, workload, shift willingness, phone tests and alternative response, with providers and a return date. Complete data need not remove value conflict: prioritizing immediate evening access may still require public trade-offs. Chen asks whether a summary that selects no plan counts as a summary at all. An replies that it can clarify decision conditions without making an unauthorized choice. A later authorized choice should state what is sacrificed, who is affected, dissent and review conditions. Final notes distinguish original speech, checkable information, analytical options and pending approval. They neither average hours into an artificial middle nor confuse confidence with a vote. Each option separates measured cost from inferred process burdens and expected consent from actual consent. Readers absent from the meeting should trace who attached each condition, not receive the summarizer's voice in place of everyone else's. Preserved disagreement supports accountability, with common aims, actual dispute, feasible choices and their costs visible rather than erased beneath attractive unanimity language.",
    objectives: [
      [
        "Tổng hợp mục tiêu chung và khác biệt thực mà không tạo đồng thuận giả.",
        "Synthesize common aims and material differences without manufacturing consensus.",
        "综合共同目标和实质分歧，不制造假共识。",
      ],
      [
        "Đưa lựa chọn phân tích kèm điều kiện, dữ liệu chờ và quyền quyết định.",
        "Offer analytical options with conditions, pending evidence and decision authority.",
        "提出分析选项，附条件、待补资料和决定权限。",
      ],
    ],
    points: [
      p(
        [
          "Ghép không phải cộng mảnh câu",
          "Synthesis is not assembling sentence fragments",
          "综合不是剪句拼装",
        ],
        [
          "Đề nghị mở ba tối, điều kiện về nhân lực và hệ thống chưa thử nghiệm không thể ghép thành một quyết định đã được đồng ý. Cần ghi rõ ai nêu điều kiện nào, phân biệt phát biểu gốc với phương án do người tổng hợp đề xuất.",
          "Three nights proposed, staffing conditions and missing tests do not sum to agreement. Preserve who set each condition and distinguish original statements from analytical options.",
          "三晚建议、人手条件、未测系统加起来不是已同意。保谁提何条件，分原话与整理者分析选项。",
        ],
        [
          [
            "共同目标不等于具体方案已有共识。",
            "gòng tóng mù biāo bù děng yú jù tǐ fāng àn yǐ yǒu gòng shí",
            "chung mục tiêu không nghĩa phương án đã đồng thuận",
            "A shared aim does not establish consensus on a plan",
          ],
          [
            "分析选项不是会议已批准的安排。",
            "fēn xī xuǎn xiàng bù shì huì yì yǐ pī zhǔn de ān pái",
            "lựa chọn phân tích không là sắp đã duyệt",
            "Analytical options are not approved arrangements",
          ],
        ],
      ),
      p(
        [
          "Dữ liệu không giải mọi lựa chọn giá trị",
          "Data does not settle every value choice",
          "数据不消除所有价值取舍",
        ],
        [
          "Biết phí/người còn chọn ưu tiên; không trung bình ra số giữa tự gọi thỏa. Có quyền quyết sau phải ghi cái mất, người chịu, ý khác và điều kiện kiểm lại.",
          "Costs and users inform rather than eliminate priority choices. An averaged middle is not consent. A later authorized decision retains losses, affected people, dissent and review.",
          "知道成本人数仍有优先选择，不平均出中点就叫同意。有权者后决应写损失、受影响者、异议与复核。",
        ],
        [
          [
            "补齐资料未必消除价值分歧。",
            "bǔ qí zī liào wèi bì xiāo chú jià zhí fēn qí",
            "đủ tư liệu chưa chắc hết bất đồng giá trị",
            "Complete evidence may not eliminate value disagreement",
          ],
          [
            "总结可以澄清条件，而不代作决定。",
            "zǒng jié kě yǐ chéng qīng tiáo jiàn ér bù dài zuò jué dìng",
            "tổng kết làm rõ điều kiện, không quyết hộ",
            "A summary clarifies conditions without making the decision",
          ],
        ],
      ),
    ],
    vocabulary: [
      [
        "延时",
        "yán shí",
        "kéo giờ mở",
        "extended hours",
        "让开放时间比原来更长",
      ],
      ["轮班", "lún bān", "đổi ca", "rotate shifts", "工作人员交替承担时段"],
      ["人手", "rén shǒu", "nhân lực", "staff capacity", "可完成工作的人力"],
      [
        "实质分歧",
        "shí zhì fēn qí",
        "bất đồng thực chất",
        "material disagreement",
        "对具体价值安排仍不同意",
      ],
      ["预约", "yù yuē", "hẹn trước", "book", "事先申请指定服务时段"],
      [
        "覆盖",
        "fù gài",
        "bao phủ nhu cầu",
        "cover needs",
        "安排实际满足哪些群体",
      ],
      ["即时", "jí shí", "ngay khi cần", "immediate", "无需提前预约当时可得"],
      ["纪要", "jì yào", "biên bản tóm", "minutes", "记录讨论与决定性质的短文"],
      ["拼接", "pīn jiē", "cắt ghép", "splice", "从不同话语取部分连在一起"],
      [
        "动机标签",
        "dòng jī biāo qiān",
        "nhãn động cơ",
        "motive label",
        "未据理由就概括别人目的",
      ],
      ["优先", "yōu xiān", "ưu tiên", "prioritize", "在资源冲突时先考虑某项"],
      ["取舍", "qǔ shě", "đánh đổi", "trade-off", "选择时保一部分放另一部分"],
      ["授权", "shòu quán", "ủy quyền", "authorize", "允许相应者作某类决定"],
      ["异议", "yì yì", "ý phản đối", "dissent", "对安排保留不同意见"],
      [
        "节点",
        "jié diǎn",
        "mốc xét lại",
        "decision point",
        "资料返回或决定需更新的时刻",
      ],
      [
        "中间值",
        "zhōng jiān zhí",
        "giá trị giữa",
        "middle value",
        "两个数之间的数量",
      ],
    ],
    questions: [
      c(
        "两方共同明确支持什么？",
        [
          "更多取得资料且资源需可说明",
          "已同意三晚无成本",
          "预约全部手机可用",
          "所有需求都已满足",
        ],
        0,
        "共同目标范围有限，不代具体同意。",
      ),
      c(
        "乙提一晚预约时保留什么限制？",
        [
          "不涵盖全部晚间和临时需求",
          "保证所有问题已解决",
          "不用人手可永远扩",
          "直接取消所有白天服务",
        ],
        0,
        "不能删乙自己的条件来造共识。",
      ),
      {
        ...c(
          "听课文，甲建议每周几晚各加两小时？",
          ["三晚", "一晚是甲唯一要求", "七晚全部", "没有任何延时"],
          0,
          "区分甲建议与乙替代，非已决定。",
        ),
        skill: "listening",
      },
      c(
        "暂不延时而补送材料可以直接叫零成本吗？",
        [
          "不行仍需查人手等待与未覆盖",
          "可以没有夜班就无代价",
          "所有学生已同意",
          "不用任何验证",
        ],
        0,
        "每选项都有资源与需求条件。",
      ),
      c(
        "资料补齐后仍可能有什么？",
        [
          "优先价值的公开取舍",
          "所有分歧必自动消失",
          "每个人所有要求同时满",
          "整理者自动有决定权",
        ],
        0,
        "数据与价值决定相关但非同一。",
      ),
      c(
        "最完整综合是什么？",
        [
          "目标争点选项条件待补与权限",
          "各剪一句成没人同意方案",
          "平均时长叫全体共识",
          "选最坚定声音作投票",
        ],
        0,
        "保留原话和分析身份，给真实后续决定。",
      ),
      t(
        "补全对具体安排仍持不同意见的名称：异___。只写汉字。",
        "议",
        "即使之后有人作决定，也应保留其来源与复核条件。",
      ),
    ],
    sound: [
      "共同目标不等于具体方案已经取得共识。",
      "gòng tóng mù biāo bù děng yú jù tǐ fāng àn yǐ jīng qǔ dé gòng shí",
      [
        "Nhấn 不等于, phân biệt 目标 và 方案. 共识 gòngshí có ng rồi sh, 取得 qǔdé giữ q bật hơi.",
        "Stress 不等于 and contrast goal with plan. Keep ng then sh in 共识 gòngshí and aspirated q in 取得 qǔdé.",
        "突出不等于，目标与方案对比；共识gòngshí保留ng接sh，取得qǔdé的q送气，状态清楚。",
      ],
    ],
    extraSound: [
      "总结澄清选项和条件，不代替有权者决定。",
      "zǒng jié chéng qīng xuǎn xiàng hé tiáo jiàn bù dài tì yǒu quán zhě jué dìng",
      [
        "Ngắt trước 不代替, nhấn 条件 và 有权者. 澄清 chéngqīng giữ hai ng, ch và q đều bật hơi nhưng vị trí khác.",
        "Pause before 不代替, stressing 条件 and 有权者. 澄清 chéngqīng has two ng endings with distinct aspirated ch and q.",
        "不代替前停顿，突出条件、有权者；澄清chéngqīng两音节ng，ch、q都送气而部位不同，角色边界完整。",
      ],
    ],
    write: [
      "sentence",
      ["共同目标不等于方案已有共识。", "资料更全也可能仍有价值分歧。"],
    ],
    extraWriting: [
      [
        "Tổng hợp thành lựa chọn, giữ điều kiện từng bên và việc chưa được quyết.",
        "Synthesize options while retaining each side's conditions and undecided status.",
        "综合为选项，保各方条件和未决状态。",
      ],
      "甲要三晚两小时轮班试需确认人手同意与白天代价；乙一晚预约保留非即时未覆盖，另有手机未测，不能拼为三晚无成本且预约全解。共同仅是更好取资料与资源可说明，争点仍在三一晚、即时预约、日间整理夜间使用。可列甲条件版、乙条件版、暂不延而补送三项，每项查人力等待需求，不说第三零成本。补分时独立用户、任务量、换班意愿、手机与替代响应，写谁供何时回会，但数据更全未必消价值取舍。纪要区分原话、可核记录、分析、待批，不替有权者决定，也不平均成中值假共识。后来若选需说舍什么谁受影响、保异议复核。总结澄清真实选择，让下一步能回应分歧而非把它写没。对没有出席的人，还应保留条件对应的发言来源，使他们能核对预约只是一个有限替代，而不是所有临时需要已经解决。记录需求也须区分独立使用者与重复取阅次数，否则新增数字仍可能夸大某个方案的覆盖范围。",
    ],
    speak: [
      [
        "Giới thiệu mục tiêu chung, bất đồng và ba lựa chọn chưa được duyệt.",
        "Present the common aim, disagreements and three unapproved options.",
        "说明共同目标、分歧和三个未批选项。",
      ],
      "我先保共同目标更好取得资料，不能改成全体三晚同意。甲三晚需查轮班意愿和日间代价，乙一晚预约也未覆盖临时需求，手机还没测。第三不延时补送也有成本与等待，三者都是分析而非批准。资料要查独立时段需求、任务量、班意愿、预约与替代响应，谁提供、何时回会。即使全有数据，还可能争即时晚间与白天维护优先，不能平均出两晚就称共识。纪要保原话条件和异议，后来有权者选也说明取舍影响及复核，不替大家决定，不用学生贪资源员工懒的动机标签。可用总结把真实选项和代价显出来，而非剪句拼成没人接受的漂亮版本。向未出席的同学说明时，我会指出预约只在一晚提供有限服务，临时查资料的需要还没有被满足。轮班是否可行也应由实际工作安排和相关人员的意愿来核实，不能拿整理者觉得应该同意代替他们已经同意。",
    ],
    review: [
      "Nhớ chung mục tiêu, ba tranh điểm, ba lựa chọn và ai có quyền quyết sau.",
      "Recall common ground, disputes, options and later decision authority.",
      "回想共同点、争点、选项及之后决定权限。",
    ],
  },
];

export const chineseLevel8ExpansionLessons = drafts.map((draft, index) =>
  buildChineseCandidate(8, index + 11, draft),
);
