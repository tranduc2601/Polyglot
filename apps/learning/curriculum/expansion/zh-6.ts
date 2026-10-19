import { choice as c, typing as t } from "../en-a1.js";
import {
  buildChineseCandidate,
  chinesePoint as p,
  type ChineseCandidate,
} from "./chinese-candidate.js";

const drafts: ChineseCandidate[] = [
  {
    title: [
      "Nhận ra một từ đổi nghĩa trong lập luận",
      "A term changing meaning inside an argument",
      "分析论证中同一词语的含义转换",
    ],
    text: "下面是一篇虚构学习评论及读者分析。评论题为自主才是真正的学习，开头把自主解释为学习者在课程目标范围内选择练习顺序、调整速度，并根据自己的薄弱点决定多练什么。作者举例，已经熟悉的内容可以快速复习，遇到困难时可以查看解释，再决定是否重做；这种安排避免所有人被迫按同一节奏前进。然而后半篇却写，为了保证自主，课程应该取消一切答疑与提示，学生遇到问题必须独自解决，否则就不算自主学习。结尾进一步说，不提供帮助的平台必然比提供帮助的平台更能培养独立能力。安起初觉得同一个词在全文反复出现，所以结论应该顺理成章。小林请她分别抄出两处定义，而不是只数自主出现几次。\n\n两人发现，开头谈的是谁有权调节学习过程，后面却把自主改成完全不借助外部支持。拥有选择权与从不求助不是同一条件，前一项的价值不能直接证明后一项的必要性。这并不自动证明所有帮助都有益，也不能仅凭含义转换断定作者故意欺骗；它指出的是，结论缺少连接两种含义的论据。如果作者要主张取消某种支持，还需要说明它怎样替代学习者思考、在什么任务中造成什么问题，不能把澄清说明、发音示范和直接代答混成一类。小林也提醒，练习时的解释与检验独立表现时的答案限制可以不同，不能拿一种测试规则替代整门课程的支持原则。安把改进建议写成，先明确自主指选择权还是独自完成，再区分支持类型与任务目的；练习可保留按需解释，并通过学习者复述和新任务检查是否理解。这个建议仍需要观察效果，不因比原评论更细就自动成立。最后她在笔记里注明，批评应针对定义、前提和推论，不是猜测作者性格；相同词语能让文章显得连贯，却不能替代含义一致和证据充分。",
    vi: "Đây là bình luận học tập hư cấu và phân tích người đọc. Bài mang tên tự chủ mới là học thật; đầu định nghĩa tự chủ là trong mục tiêu khóa, người học chọn thứ tự luyện, chỉnh tốc độ, theo điểm yếu quyết luyện gì thêm. Ví dụ phần đã quen có thể ôn nhanh, gặp khó xem giải thích rồi chọn làm lại; nhờ đó không ép tất cả cùng nhịp. Nhưng nửa sau lại bảo để bảo đảm tự chủ, khóa cần xóa mọi giải đáp/gợi ý, người học kẹt phải tự xử lý, không thì không tự chủ. Cuối còn nói nền tảng không giúp chắc luyện độc lập tốt hơn nền tảng giúp. An ban đầu thấy cùng từ lặp cả bài nên tưởng kết luận tự nhiên. Lâm nhờ chép riêng hai định nghĩa, đừng chỉ đếm từ.\n\nHai bạn thấy đầu nói ai có quyền điều chỉnh quá trình, sau đổi tự chủ thành hoàn toàn không nhờ hỗ trợ ngoài. Có quyền chọn và không bao giờ hỏi không cùng điều kiện, giá trị vế đầu không chứng minh vế sau cần thiết. Phát hiện này không tự chứng minh mọi hỗ trợ có ích, cũng không cho phép bảo tác giả cố lừa; chỉ ra thiếu luận cứ nối hai nghĩa. Muốn bỏ một loại trợ giúp, cần nêu nó thay suy nghĩ thế nào, trong nhiệm vụ nào gây vấn đề gì, không gộp làm rõ hướng dẫn, mẫu phát âm và làm đáp án hộ. Lâm nhắc giải thích lúc luyện khác giới hạn đáp án khi đo độc lập, không lấy quy tắc một bài kiểm tra thay nguyên tắc hỗ trợ toàn khóa. An đề nghị định nghĩa tự chủ là quyền chọn hay tự làm, tách loại hỗ trợ và mục tiêu nhiệm vụ; giữ giải thích khi cần trong luyện rồi nhờ người học nói lại, làm nhiệm vụ mới để kiểm hiểu. Đề nghị vẫn cần quan sát hiệu quả, chi tiết hơn chưa tự đúng. Ghi chú cuối nhắm định nghĩa, tiền đề, suy luận thay đoán tính cách tác giả: từ lặp tạo cảm giác liền mạch nhưng không thay được nghĩa nhất quán và đủ chứng cứ.",
    en: "This is a fictional learning commentary and reader analysis. Entitled 'Only autonomous study is real learning', the article initially defines autonomy as choosing practice order, adjusting pace and prioritizing weaknesses within course aims. Familiar material can be reviewed quickly; difficulties may prompt an explanation and a decision to retry. This avoids forcing everyone through one pace. The second half, however, says autonomy requires removing all help and hints, with every difficulty solved alone. It concludes that platforms without support necessarily build more independence than those providing it. An initially finds the repetition of the same word coherent. Lin asks for the two definitions to be copied separately rather than counting occurrences.\n\nThey find that control of one's learning process has become complete absence of outside support. Choice and never seeking help are different conditions; valuing the first does not establish the second's necessity. This neither proves every kind of help beneficial nor establishes deliberate deception. It identifies missing evidence connecting the meanings. Removing a particular support would need an account of how it replaces thinking, in which tasks and with what harm, rather than conflating clarification, pronunciation models and supplied answers. Lin separates practice explanations from answer restrictions during independent assessment; one testing rule cannot stand in for a whole course's support policy. An proposes defining autonomy explicitly, separating support types and task purposes, retaining on-demand practice explanations and checking understanding through retelling and new tasks. That proposal also needs observation; greater detail is not automatic validity. The critique concerns definitions, premises and inferences, not the author's personality. Repeated vocabulary can create apparent coherence without consistent meaning or sufficient evidence.",
    objectives: [
      [
        "Đối chiếu hai định nghĩa để tìm điểm đổi nghĩa trong suy luận.",
        "Compare definitions to locate a meaning shift within an inference.",
        "对照两处定义，找出推论中的含义转换。",
      ],
      [
        "Phê bình tiền đề thiếu mà không tự kết luận ngược hay đoán động cơ.",
        "Critique a missing premise without asserting the opposite or inventing motive.",
        "批评缺失前提，不自动肯定反面或猜测动机。",
      ],
    ],
    points: [
      p(
        [
          "Một từ, hai điều kiện",
          "One word, two conditions",
          "一词对应两种条件",
        ],
        [
          "开头 là quyền chỉnh quá trình; 后半 là không dùng hỗ trợ. Tách ra bằng từ khác để thấy kết luận cần cầu nối, không chỉ dấu từ lặp.",
          "The opening concerns control of the process; the later passage forbids support. Restate them differently to expose the missing bridge rather than rely on repeated wording.",
          "开头是调节过程的权利，后半是不借支持。用不同说法拆开，才能看出需要连接前提，不能靠重复词代替。",
        ],
        [
          [
            "拥有选择权不等于从不求助。",
            "yōng yǒu xuǎn zé quán bù děng yú cóng bù qiú zhù",
            "có quyền chọn không đồng nghĩa không bao giờ hỏi",
            "Having choice does not mean never seeking help",
          ],
          [
            "同一词语在这里承载了不同条件。",
            "tóng yī cí yǔ zài zhè lǐ chéng zài le bù tóng tiáo jiàn",
            "cùng từ ở đây mang hai điều kiện khác",
            "The same term carries different conditions here",
          ],
        ],
      ),
      p(
        [
          "Chỉ ra khoảng thiếu, giữ giới hạn",
          "Identify the gap and retain limits",
          "指出缺口也保留限制",
        ],
        [
          "Thiếu cầu nối không chứng minh mọi hỗ trợ tốt hay tác giả cố tình. Đề nghị tách loại hỗ trợ cũng chỉ là cách cải thiện cần kiểm, không thành chân lý vì nhiều chi tiết.",
          "A missing bridge proves neither that all help is good nor intentional deception. Differentiating support is a proposal to check, not truth by extra detail.",
          "缺连接前提不证明所有帮助好，也不证明故意欺骗。区分支持是待检查建议，不因细节多就自动成真。",
        ],
        [
          [
            "批评的是推论，不是猜作者性格。",
            "pī píng de shì tuī lùn bù shì cāi zuò zhě xìng gé",
            "phê bình suy luận, không đoán tính cách tác giả",
            "The critique targets an inference, not the author's character",
          ],
          [
            "练习解释和测试限制应分别说明。",
            "liàn xí jiě shì hé cè shì xiàn zhì yīng fēn bié shuō míng",
            "giải thích khi luyện và hạn chế khi kiểm cần tách",
            "Explain practice help and assessment restrictions separately",
          ],
        ],
      ),
    ],
    vocabulary: [
      [
        "自主",
        "zì zhǔ",
        "tự chủ",
        "autonomy",
        "在文中须明确具体含义的自我决定",
      ],
      ["调节", "tiáo jié", "điều chỉnh", "regulate", "按情况改变过程或速度"],
      ["薄弱点", "bó ruò diǎn", "điểm yếu", "weak area", "相对不熟练的部分"],
      ["被迫", "bèi pò", "bị buộc", "be forced", "不是自己选择而须去做"],
      [
        "答疑",
        "dá yí",
        "giải đáp thắc mắc",
        "answer questions",
        "解释学习中的疑问",
      ],
      [
        "顺理成章",
        "shùn lǐ chéng zhāng",
        "tưởng hợp lẽ tự nhiên",
        "follow logically",
        "看起来按前文自然得出",
      ],
      ["定义", "dìng yì", "định nghĩa", "definition", "明确词语在论证中的意思"],
      ["借助", "jiè zhù", "nhờ vào", "make use of", "利用外部资源帮助行动"],
      [
        "必要性",
        "bì yào xìng",
        "tính cần thiết",
        "necessity",
        "不可缺少的程度",
      ],
      [
        "论据",
        "lùn jù",
        "luận cứ",
        "supporting evidence",
        "支持判断的理由或资料",
      ],
      ["澄清", "chéng qīng", "làm rõ", "clarify", "说明含糊或误解部分"],
      [
        "代答",
        "dài dá",
        "trả lời hộ",
        "answer on another's behalf",
        "替学习者直接给出答案",
      ],
      ["检验", "jiǎn yàn", "kiểm nghiệm", "test", "用相应任务检查是否成立"],
      ["前提", "qián tí", "tiền đề", "premise", "推论依赖的条件或判断"],
      ["连贯", "lián guàn", "liền mạch", "coherent", "内容表面或实质衔接顺畅"],
      ["含义", "hán yì", "ý nghĩa", "meaning", "词语在语境中表达的内容"],
    ],
    questions: [
      c(
        "开头的自主主要指什么？",
        [
          "学习者可调节顺序速度和重点",
          "禁止所有解释",
          "永远不求助",
          "取消一切课程目标",
        ],
        0,
        "开头在目标范围内谈选择权。",
      ),
      c(
        "后半篇把它改成什么？",
        [
          "完全不借外部支持独自解决",
          "依然允许按需解释",
          "选择复习顺序而已",
          "所有人共同讨论定义",
        ],
        0,
        "后面引入从不求助这一不同条件。",
      ),
      {
        ...c(
          "听课文，小林让安怎样核对？",
          [
            "分别抄两处定义",
            "只数同词出现次数",
            "猜作者性格",
            "把全部帮助都删掉",
          ],
          0,
          "对照含义比计数更能看出桥接缺失。",
        ),
        skill: "listening",
      },
      c(
        "指出转换可以直接证明什么？",
        [
          "结论缺少连接含义的论据",
          "作者一定故意欺骗",
          "每种帮助都必定有效",
          "没有帮助永远最好",
        ],
        0,
        "批评应限定推论缺口，不推出相反普遍结论。",
      ),
      c(
        "哪几类支持被要求区分？",
        [
          "澄清说明发音示范与直接代答",
          "所有支持都完全一样",
          "只有文字颜色",
          "只看作者个人经历",
        ],
        0,
        "功能不同，不宜混成一类。",
      ),
      c(
        "安的改进建议如何定位？",
        [
          "仍待观察效果的建议",
          "因更详细就已证明正确",
          "取消一切测试限制",
          "任何课程都必须照搬",
        ],
        0,
        "提出替代解释也要保留验证责任。",
      ),
      t(
        "补全把同一术语的意思改成另一种再作推论的说法：偷___概念。只写汉字。",
        "换",
        "分析可指出含义变化，但不自动断定说话人故意。",
      ),
    ],
    sound: [
      "拥有选择权，不等于必须从不求助。",
      "yōng yǒu xuǎn zé quán bù děng yú bì xū cóng bù qiú zhù",
      [
        "Đối chiếu 选择权 với 从不求助, nhấn 不等于. 求助 qiúzhù có q bật hơi rồi zh, tách đúng hai âm đầu.",
        "Contrast 选择权 with 从不求助 and stress 不等于. 求助 qiúzhù uses aspirated q followed by zh; keep the initials distinct.",
        "对比选择权与从不求助，突出不等于；求助qiúzhù的q送气，再接zh，分清声母并自然停顿。",
      ],
    ],
    extraSound: [
      "相同词语不能替代含义一致和证据充分。",
      "xiāng tóng cí yǔ bù néng tì dài hán yì yī zhì hé zhèng jù chōng fèn",
      [
        "Ngắt hai tiêu chí 一致 và 充分 theo nhóm. 充分 chōngfèn có 分 đọc fèn, khác fēn trong 分开; chú giải giữ thanh gốc của 一.",
        "Group consistency and sufficient evidence as separate criteria. 分 in 充分 chōngfèn is fèn, unlike fēn in 分开; 一 retains citation tone in annotations.",
        "含义一致与证据充分分组；充分chōngfèn的分读fèn，区别分开fēn，注音保留一的本调，判断条件要完整。",
      ],
    ],
    write: [
      "sentence",
      ["拥有选择权不等于从不求助。", "相同词语不能代替充分论据。"],
    ],
    extraWriting: [
      [
        "Phân tích hai nghĩa 自主, tiền đề thiếu và giới hạn cách phản biện.",
        "Analyze the two meanings of 自主, the missing premise and limits of the critique.",
        "分析自主的两义、缺失前提和批评限度。",
      ],
      "评论开头把自主定义为目标范围内调节顺序、速度和薄弱点，甚至允许看解释；后半却把它变成完全不借支持。选择权的价值不能直接证明从不求助的必要，结论还缺连接两义的论据。但这不证明所有帮助好，也不足断定作者故意欺骗。应区分澄清、示范与代答，以及练习和独立测试目的。可以建议按需解释并用复述、新任务检查理解，但替代建议同样需要观察效果。批评要针对定义和推论，不能凭同词反复就认定逻辑一致，也不能凭一个缺口断定作者整个人。",
    ],
    speak: [
      [
        "Giải thích điểm đổi nghĩa và đề xuất sửa lập luận có giới hạn.",
        "Explain the meaning shift and propose a bounded repair to the argument.",
        "解释含义转换，并提出有边界的论证修正。",
      ],
      "我会先把自主的两处意思分开。开头是学习者有权调节过程，后面是完全不借帮助，它们不是同一条件。结论要另证明为什么选择权必须导致取消答疑，不能靠重复词。发现这个缺口也不说明所有帮助有效或作者故意。我会区分澄清、发音示范、代答以及练习和测试目的，再提出按需解释、复述和新任务检查的办法。这个建议仍需观察，不能因为更细就算已验证。分析应保留定义、前提、依据和各自限制，不猜作者性格，也不把局部批评变成相反的绝对口号。",
    ],
    review: [
      "Nhớ hai cách diễn đạt thay 自主 rồi chỉ cầu nối còn thiếu.",
      "Restate both meanings without using 自主, then identify the missing bridge.",
      "不用自主一词重述两义，再指出缺少的连接前提。",
    ],
  },
  {
    title: [
      "Tóm tắt nghiên cứu hư cấu với nhiều cách giải thích",
      "Summarizing competing research explanations",
      "概括虚构研究讨论中的竞争解释",
    ],
    primarySkill: "listening",
    text: "下面是一份虚构教学研究讨论记录，不是现实效果报告。十二名自愿者参加三周口语练习，六人自选有同伴追问的复述组，六人选择原来的个人练习。复述组前后短测平均由六十分升至七十六分，个人组由六十二分升至六十八分。两组后测使用同一种任务格式，但没有长期保持测试。记录还显示，复述组五人完成三次任务，个人组三人完成全部练习；实际在家投入时间没有完整记录。发言甲认为，追问促使学习者补充表达，可能解释复述组增加较多。发言乙提醒，分组并非随机，愿意参加互动的人可能本来就更有时间或动力，不能把所有差值都归给任务方法。发言丙补充，复述组每周都熟悉后测那类任务，而个人组平时练习形式不同，格式熟悉也可能影响表现。\n\n安负责写会议摘要，起初只抄甲的解释，把它写成同伴追问已经被证明有效。小林请她把三层内容分开。第一层是观察：两组平均分都上升，复述组增加更多，完成比例也不同；第二层是待检验的解释：追问、参与者自选、额外时间和任务熟悉；第三层是后续需要的资料。与会者建议补齐练习时长，了解选择各组的原因，并在之后用难度可比但不只是重复熟悉形式的任务检查表现，还要观察能否保持。没有排除某种解释，不等于所有解释已经同样可能；但目前材料也不足以把其中一种宣布为唯一原因。个人组同样进步不自动证明追问无用，复述组进步较大也不自动证明全部变化来自追问。安在最终摘要中保留甲、乙、丙的来源，说明共同观察与分歧所在，不把提出假说的人写成掌握最终答案，也不把需要更多资料改写成研究什么都没发现。比较结果、机制解释和后续计划因此能够分别被核对。",
    vi: "Đây là ghi chép thảo luận nghiên cứu dạy học hư cấu, không phải báo cáo hiệu quả thật. Mười hai người tự nguyện luyện nói ba tuần; sáu tự chọn nhóm kể lại có bạn hỏi tiếp, sáu giữ luyện cá nhân. Điểm trung bình kiểm tra ngắn nhóm kể từ sáu mươi lên bảy mươi sáu, nhóm cá nhân từ sáu mươi hai lên sáu mươi tám. Hai nhóm làm cùng kiểu nhiệm vụ sau nhưng chưa kiểm giữ dài hạn. Nhóm kể năm người xong ba lần, cá nhân ba người xong toàn bộ; thiếu ghi thời gian tự luyện tại nhà. Người A nói hỏi tiếp thúc bổ sung biểu đạt có thể giải thích tăng hơn. B nhắc không chia ngẫu nhiên, người chọn tương tác có thể sẵn nhiều giờ hoặc động lực hơn, không quy hết chênh lệch cho phương pháp. C bổ sung nhóm kể quen kiểu bài sau mỗi tuần, còn cá nhân luyện dạng khác nên quen định dạng cũng có thể tác động.\n\nAn viết tóm tắt ban đầu chỉ lấy A, đổi thành hỏi tiếp đã chứng minh hiệu quả. Lâm nhờ tách ba tầng. Quan sát: cả hai trung bình tăng, nhóm kể tăng hơn, tỷ lệ xong khác. Giải thích cần kiểm: hỏi tiếp, tự chọn, giờ bổ sung, quen nhiệm vụ. Cuối là dữ liệu cần thêm: ghi đủ thời lượng, hiểu vì sao chọn nhóm, sau dùng đề khó tương đương nhưng không chỉ lặp dạng quen và kiểm có giữ được không. Chưa loại một giả thuyết không nghĩa mọi giả thuyết đã ngang khả năng; dữ liệu cũng chưa đủ tuyên một nguyên nhân duy nhất. Nhóm cá nhân tăng không tự bác ích hỏi tiếp, nhóm kể tăng hơn không chứng minh toàn bộ do hỏi. Tóm tắt cuối giữ nguồn A/B/C, điểm chung quan sát và nơi bất đồng, không biến người nêu giả thuyết thành biết đáp án cuối, cũng không đổi cần thêm dữ liệu thành nghiên cứu chẳng tìm ra gì. Nhờ tách kết quả, cơ chế và kế hoạch, người khác kiểm được từng tầng thay vì đánh đồng số điểm tăng với chứng minh quan hệ nguyên nhân.",
    en: "This is a fictional teaching-research discussion, not a real efficacy report. Twelve volunteers practise speaking for three weeks. Six choose peer-questioned retelling and six retain individual practice. Average short-test scores rise from sixty to seventy-six in retelling and sixty-two to sixty-eight individually. Both take the same post-test task format, with no long-term retention test. Five retelling participants complete three tasks, versus three completing all individual work; actual home-practice time is incompletely recorded. Speaker A proposes that follow-up questions encourage fuller expression and may explain the larger gain. B notes non-random self-selection: interactive participants may already have more time or motivation. C adds that weekly retelling resembles the post-test format, unlike individual practice, so familiarity could matter.\n\nAn initially reports only A's explanation as proved peer-questioning effectiveness. Lin separates three levels. Observations are gains in both groups, a larger retelling gain and different completion rates. Explanations to test include questioning, self-selection, extra time and familiarity. Needed evidence includes practice duration, reasons for group choice, later tasks of comparable difficulty without merely repeating the familiar format, and retention. A possible explanation not yet excluded is not thereby equally likely to every other explanation. Current evidence also does not establish a unique cause. Individual-group gains do not automatically refute questioning, while larger retelling gains do not attribute all change to it. The final summary preserves A, B and C as sources, distinguishing shared observations from disagreement. Proposing a hypothesis is not possessing the final answer, and needing more data does not mean finding nothing. Results, mechanisms and plans remain separately checkable.",
    objectives: [
      [
        "Tóm tắt quan sát, giả thuyết và dữ liệu cần thêm thành ba tầng.",
        "Summarize observations, hypotheses and needed evidence at separate levels.",
        "分层概括观察、假说与所需资料。",
      ],
      [
        "Giữ nguồn các cách giải thích và tránh chọn nguyên nhân trước chứng cứ.",
        "Attribute competing explanations and avoid premature causal selection.",
        "保留解释来源，避免先于证据选定原因。",
      ],
    ],
    points: [
      p(
        [
          "Điểm tăng và nguyên nhân khác câu hỏi",
          "Gains and causes are different questions",
          "分数变化与原因是不同问题",
        ],
        [
          "Hai nhóm đều tăng là quan sát. Phần tăng thêm không tự chia được cho phương pháp nếu tự chọn, giờ luyện và dạng bài còn khác; không xóa được dữ liệu nhưng giới hạn quy kết.",
          "Both groups improved is an observation. Extra gain cannot automatically be allocated to the method when selection, time and format differ. This bounds attribution without deleting the data.",
          "两组都上升是观察。自选、时长、形式不同时，额外增量不能自动分给方法。这限制归因，不删除数据。",
        ],
        [
          [
            "组间差值不能全部直接归给方法。",
            "zǔ jiān chā zhí bù néng quán bù zhí jiē guī gěi fāng fǎ",
            "không quy thẳng hết chênh giữa nhóm cho phương pháp",
            "The between-group difference cannot all be assigned directly to the method",
          ],
          [
            "两组都有进步，不自动排除额外作用。",
            "liǎng zǔ dōu yǒu jìn bù bù zì dòng pái chú é wài zuò yòng",
            "cả hai tiến không tự loại tác động thêm",
            "Gains in both groups do not automatically exclude an added effect",
          ],
        ],
      ),
      p(
        [
          "Chưa loại trừ không có nghĩa ngang nhau",
          "Not excluded does not mean equally likely",
          "未排除不等于一样可能",
        ],
        [
          "Nêu nhiều giả thuyết không bảo mọi giả thuyết có chứng cứ ngang nhau. Tóm tắt giữ ai nêu và còn cần gì; kế hoạch kiểm sau chưa phải kiểm đã làm.",
          "Multiple hypotheses do not establish equal support. Retain who proposes each and what is missing; a future check is not an already completed test.",
          "列多种假说不说明支持程度相等。摘要保留谁提出、还缺什么，后续检查计划不写成已做测试。",
        ],
        [
          [
            "未排除不等于每种解释同样可能。",
            "wèi pái chú bù děng yú měi zhǒng jiě shì tóng yàng kě néng",
            "chưa loại không đồng nghĩa mỗi cách ngang khả năng",
            "Not ruling something out does not make every explanation equally likely",
          ],
          [
            "摘要区分共同观察和解释分歧。",
            "zhāi yào qū fēn gòng tóng guān chá hé jiě shì fēn qí",
            "tóm tắt tách quan sát chung và bất đồng giải thích",
            "The summary separates shared observations from explanatory disagreement",
          ],
        ],
      ),
    ],
    vocabulary: [
      ["自选", "zì xuǎn", "tự chọn", "self-select", "由参与者自行决定进入哪组"],
      [
        "随机",
        "suí jī",
        "ngẫu nhiên",
        "random",
        "不是由参与者偏好直接决定的安排",
      ],
      ["复述", "fù shù", "kể lại", "retelling", "根据理解重新表达内容"],
      ["短测", "duǎn cè", "kiểm tra ngắn", "short test", "时长较短的表现检查"],
      ["保持", "bǎo chí", "duy trì về sau", "retain", "在之后仍能维持表现"],
      ["动力", "dòng lì", "động lực", "motivation", "推动持续行动的意愿"],
      ["差值", "chā zhí", "chênh lệch số", "difference", "两个数相减得到的量"],
      [
        "归因",
        "guī yīn",
        "quy nguyên nhân",
        "attribution",
        "判断变化由何种因素造成",
      ],
      ["机制", "jī zhì", "cơ chế", "mechanism", "某因素怎样产生作用的过程"],
      ["假说", "jiǎ shuō", "giả thuyết", "hypothesis", "有待资料检查的解释"],
      [
        "增量",
        "zēng liàng",
        "phần tăng",
        "increment",
        "相较原有数量增加的部分",
      ],
      ["同样", "tóng yàng", "như nhau", "equally", "在某一方面相同"],
      ["唯一", "wéi yī", "duy nhất", "sole", "只有一个而没有别的"],
      ["分歧", "fēn qí", "bất đồng", "disagreement", "对同一问题有不同判断"],
      [
        "参照",
        "cān zhào",
        "mốc đối chiếu",
        "reference",
        "用于比较的条件或标准",
      ],
      ["并非", "bìng fēi", "không phải", "is not", "对某种判断作否定"],
    ],
    questions: [
      c(
        "参与者怎样进入两组？",
        [
          "自愿且自行选择",
          "已明确随机分配",
          "每个学生都参加两组",
          "没有任何人实际练习",
        ],
        0,
        "自选不同于随机，需考虑选择因素。",
      ),
      c(
        "哪项是共同观察？",
        [
          "两组平均分都上升",
          "追问已证明唯一原因",
          "所有假说已等可能",
          "已经做长期保持测试",
        ],
        0,
        "变化可报告，原因仍有竞争解释。",
      ),
      {
        ...c(
          "听课文，复述组平均分怎样变化？",
          ["六十到七十六", "六十二到六十八", "七十六到六十", "两组都完全不变"],
          0,
          "个人组才是六十二至六十八。",
        ),
        skill: "listening",
      },
      c(
        "丙提出什么额外解释？",
        [
          "复述组更熟悉后测任务形式",
          "所有人投入时间已完全相等",
          "已经排除自选",
          "后测没有任何任务",
        ],
        0,
        "形式熟悉可能影响表现，需后续核查。",
      ),
      c(
        "哪项资料不完整？",
        [
          "实际在家练习时间",
          "两组人数各六",
          "前后短测平均",
          "各组完成全部任务人数",
        ],
        0,
        "不能把缺少的时长控制说成已完成。",
      ),
      c(
        "哪种总结最合适？",
        [
          "保留观察及来源，列竞争解释与所需检查",
          "只写甲已证明成功",
          "需更多数据所以什么都未观察",
          "所有原因都必然各占同等比例",
        ],
        0,
        "层次分开既保留结果又限制原因断言。",
      ),
      t(
        "补全说明观察变化由何引起的判断过程名称：归___。只写汉字。",
        "因",
        "该过程还需比较条件和相应资料，不只看差值。",
      ),
    ],
    sound: [
      "分组不是随机的，练习时间也没有完整记录。",
      "fēn zǔ bù shì suí jī de liàn xí shí jiān yě méi yǒu wán zhěng jì lù",
      [
        "Ngắt sau 随机的, nhấn 不是 và 没有. 随机 suíjī có s đầu khác sh; giữ đủ hạn chế ở cả hai vế.",
        "Pause after 随机的 and stress 不是 and 没有. 随机 suíjī begins with s rather than sh; preserve both limitations.",
        "随机的后停顿，突出不是、没有；随机suíjī的s区别于sh，两个限制都要完整读出。",
      ],
    ],
    extraSound: [
      "未排除其他解释，不等于所有解释同样可能。",
      "wèi pái chú qí tā jiě shì bù děng yú suǒ yǒu jiě shì tóng yàng kě néng",
      [
        "Giữ hai mức 未排除 và 同样可能 khác nhau, nhấn 不等于. 排除 páichú có p/ch bật hơi.",
        "Separate 未排除 from 同样可能 and stress 不等于. 排除 páichú has aspirated p and ch; retain the inference distinction.",
        "未排除与同样可能分组，突出不等于；排除páichú的p、ch送气，保留两种判断程度的差别。",
      ],
    ],
    write: [
      "sentence",
      ["分组并非随机，时长记录不完整。", "摘要应保留观察和解释分歧。"],
    ],
    extraWriting: [
      [
        "Tóm tắt ba tầng, gán nguồn A/B/C và nêu giới hạn quy nguyên nhân.",
        "Write a three-level summary with A/B/C attribution and causal limits.",
        "写三层摘要，保留甲乙丙来源及归因限制。",
      ],
      "三周内，复述组六十升七十六，个人组六十二升六十八，全部完成任务人数分别五与三。甲提出追问促进补充表达，乙提醒自选、动力和时间差异，丙指出后测形式熟悉；这些解释未被当前材料选定为唯一原因，也不因尚未排除就支持程度相等。后续需补时长与选组原因，用可比而不只重复熟悉形式的任务，并查长期保持。摘要既不能把甲的假说写成效果已证明，也不因个人组进步就断定追问无用。应分别列观察、解释与待收资料，不把计划当作已完成检验。",
    ],
    speak: [
      [
        "Trình bày kết quả, ba nguồn giải thích và dữ liệu còn cần.",
        "Present the results, three explanatory sources and remaining evidence needs.",
        "说明结果、三方解释及所需资料。",
      ],
      "记录显示两组都进步，复述组六十到七十六，个人组六十二到六十八，但完成比例不同。甲认为追问有作用，乙提自选、动力和时长，丙提任务形式熟悉。现有数据不能精确归因，也不能说未排除的每种解释都一样可能。应补实际练习时间和选组原因，再用难度可比的新形式和长期保持检查。总结要保留各来源与共同观察，不把甲的假说宣布为唯一原因，也不因需要资料就抹掉已有发现。观察、解释、计划分开后，读者才知道哪项已测、哪项待证，同时注明尚未验证之处。",
    ],
    review: [
      "Kể một quan sát, ba lời giải thích có nguồn và hai loại kiểm tra còn thiếu.",
      "Recall an observation, attributed explanations and two missing checks.",
      "回想观察、带来源的解释及两项尚缺检查。",
    ],
  },
  {
    title: [
      "Giải thích quy trình chuyên môn, giữ điều kiện ngoại lệ",
      "Explaining a process while preserving exceptions",
      "解释专业流程并保留例外条件",
    ],
    text: "以下是虚构校刊编辑部的稿件流程说明。常规稿件先由收稿人检查标题、作者联系资料和引用来源是否齐全，再交责任编辑核对内容；需修改的稿件退回作者，修改版要标明变动，由主编确认后才进入正式排期。流程另设急件条件：临近活动的短讯，经主编书面同意，可让事实核查与版面草稿并行，以免等待排版占用全部时间，但发布前仍须完成核查与作者确认。急件不意味着谁在邮件里写急就能自行跳过程序，也不意味着排出一张好看的版面就已经获得发布许可。每次修改应保留前版和说明，编辑不能把新文本覆盖后假装从未改过；若已发布内容需要更正，还要注明更正信息，不把原发布时间改成方便解释的新时间。\n\n新助理小陈接到一条活动短讯，看到急件可以并行处理，就先把版面排好，打算发出去以后再核对活动日期。安请他指出哪些条件真的满足。目前只有作者说很急，还没有主编书面同意，连急件入口都未确认；即使获准并行，放宽的也只是两个环节的先后，不是取消发布前检查。两人随后发现报名截止日期在正文和附件中不同，于是暂停待发，把冲突和来源位置交给责任编辑核实，同时保留已排版草稿但不把它标成正式稿。小陈原来把例外理解为所有要求都不适用，现在改成先说明常规路径，再说明触发条件、允许改变哪一步、哪些底线仍不变，以及发现问题后怎样退回处理。安认为，解释专业流程最难的往往不是记住几个岗位名称，而是准确传达条件和权限的范围。漏掉例外会让人无谓等待，扩大例外又会把有限的效率措施变成未经同意的发布。清楚的解释应使别人知道眼前处于什么状态，以及下一步还缺谁的确认。",
    vi: "Đây là quy trình bản thảo của ban biên tập báo trường hư cấu. Bài thường: người nhận kiểm đủ tiêu đề, liên hệ tác giả, nguồn trích rồi biên tập viên phụ trách so nội dung. Cần sửa thì gửi tác giả, bản mới đánh dấu thay đổi, chủ biên xác nhận rồi mới xếp lịch chính thức. Có ngoại lệ tin ngắn sát ngày hoạt động: nếu chủ biên đồng ý bằng văn bản, được kiểm sự kiện và dàn bản nháp song song để khỏi đợi dàn chiếm hết giờ; trước đăng vẫn phải kiểm xong và tác giả xác nhận. Tự ghi khẩn trong email không cho nhảy thủ tục, bản đẹp cũng chưa là quyền đăng. Mỗi lần sửa giữ bản trước và giải thích, không đè rồi coi chưa từng sửa; bài đã đăng cần đính chính thì ghi rõ, không đổi giờ gốc thành giờ mới cho dễ lý giải.\n\nTrợ lý mới Trần thấy được song song nên dàn tin hoạt động trước, định đăng rồi kiểm ngày sau. An hỏi điều kiện nào thật có: chỉ tác giả báo gấp, chưa chủ biên chấp thuận văn bản, nên ngay nhánh khẩn cũng chưa xác nhận. Dù được, chỉ nới thứ tự hai khâu, không hủy kiểm trước đăng. Thấy hạn đăng ký khác giữa thân và tệp, hai bạn dừng bài chờ, chuyển mâu thuẫn kèm vị trí nguồn cho biên tập xác minh, giữ bản dàn nháp mà không gắn chính thức. Trần sửa cách giải thích ngoại lệ từ mọi yêu cầu mất hiệu lực thành nêu đường thường, điều kiện bật nhánh, khâu được đổi, giới hạn giữ và cách trả về khi lỗi. An cho rằng khó không ở thuộc tên chức danh mà truyền đúng phạm vi điều kiện/quyền hạn. Quên ngoại lệ gây chờ thừa, mở rộng ngoại lệ biến cách tăng hiệu suất có giới hạn thành đăng chưa đồng ý. Giải thích rõ giúp người khác biết trạng thái hiện tại và còn thiếu ai xác nhận bước tới, thay vì chỉ thuộc tên các phòng ban trong sơ đồ.",
    en: "This is the workflow of a fictional school journal. For normal submissions, intake checks the title, author contact and cited sources before a responsible editor reviews content. Revisions return to the author, changes are marked and the chief editor confirms before formal scheduling. An urgent path covers short notices near an event: written chief-editor approval permits fact-checking and layout drafts in parallel, avoiding a long layout wait. Verification and author confirmation remain required before publication. Merely writing 'urgent' does not authorize bypass, and an attractive layout is not publishing permission. Revisions retain earlier versions and explanations rather than silently overwriting them. Corrections to published text are identified without changing the original publication time for convenience.\n\nNew assistant Chen lays out an event notice and plans to check its date after publishing, citing the parallel-work exception. An asks which prerequisites are met. Only the author says it is urgent; written approval is absent, so even entry to that path is unconfirmed. Approval would relax ordering, not remove final checks. Finding different registration deadlines in the body and attachment, they pause the pending item and send the conflict with source locations for verification. The layout remains a draft, not a formal release. Chen learns to explain the normal path, trigger, permitted change, unchanged limits and return route after a problem. The challenge is not memorizing roles but communicating conditions and authority. Omitting an exception causes unnecessary waiting; expanding it turns a bounded efficiency measure into unauthorized publication. Clear explanation states the current status and whose confirmation is still missing.",
    objectives: [
      [
        "Giải thích quy trình thường và ngoại lệ theo điều kiện, phạm vi, quyền hạn.",
        "Explain a normal process and exception through triggers, scope and authority.",
        "按触发、范围和权限解释常规与例外。",
      ],
      [
        "Tách bản nháp, đã duyệt và cách quay lại xử lý mâu thuẫn.",
        "Separate draft and approved states and explain recovery from conflicting information.",
        "区分草稿与已确认状态，并说明冲突后的回退。",
      ],
    ],
    points: [
      p(
        [
          "Nới trình tự, không bỏ điều kiện",
          "Relax sequence, not prerequisites",
          "放宽顺序而不取消条件",
        ],
        [
          "可并行 chỉ nói kiểm và nháp được cùng lúc nếu chủ biên đồng ý. 发布前仍须 giữ kiểm và tác giả duyệt; 即使…仍… thể hiện ngoại lệ có giới hạn.",
          "可并行 concerns checking and draft layout together after approval. 发布前仍须 preserves final checks and author agreement; 即使…仍… conveys a bounded exception.",
          "可并行只说获准后核查与版面草稿同时做。发布前仍须保留核查和作者确认，即使……仍……说明例外有限。",
        ],
        [
          [
            "即使获准并行，发布前仍须核查。",
            "jí shǐ huò zhǔn bìng xíng fā bù qián réng xū hé chá",
            "dù được song song, trước đăng vẫn phải xác minh",
            "Even with parallel-work approval, checks remain before publication",
          ],
          [
            "放宽先后不等于取消确认。",
            "fàng kuān xiān hòu bù děng yú qǔ xiāo què rèn",
            "nới thứ tự không đồng nghĩa bỏ xác nhận",
            "Relaxing order does not remove confirmation",
          ],
        ],
      ),
      p(
        [
          "Biết trạng thái để xử lý lại",
          "Know the state before recovery",
          "先明状态再回退",
        ],
        [
          "Bản dàn nháp chưa phải bản chính; phát hiện ngày xung đột thì dừng bài chờ và nêu nguồn. Giữ bản và giải thích giúp xác định đã đổi gì, không viết lại lịch sử cho tiện.",
          "A completed layout draft is not a formal version. Conflicting dates pause publication and require source details. Version retention identifies changes rather than rewriting history.",
          "排好草稿不是正式稿，日期冲突须停待发并指出来源。保留前版说明改动，不为方便重写历史。",
        ],
        [
          [
            "先暂停待发，再核实冲突日期。",
            "xiān zàn tíng dài fā zài hé shí chōng tū rì qī",
            "dừng bài chờ trước rồi xác minh ngày xung đột",
            "Pause the pending release before verifying conflicting dates",
          ],
          [
            "草稿可以保留，但不能标成正式稿。",
            "cǎo gǎo kě yǐ bǎo liú dàn bù néng biāo chéng zhèng shì gǎo",
            "giữ nháp được nhưng không gắn bản chính",
            "Keep the draft without labeling it final",
          ],
        ],
      ),
    ],
    vocabulary: [
      [
        "稿件",
        "gǎo jiàn",
        "bản thảo bài",
        "submission",
        "交给编辑处理的文章材料",
      ],
      ["收稿", "shōu gǎo", "tiếp nhận bài", "intake", "接收并初步检查稿件"],
      [
        "责任编辑",
        "zé rèn biān jí",
        "biên tập viên phụ trách",
        "responsible editor",
        "负责核对和处理具体稿件的编辑",
      ],
      ["主编", "zhǔ biān", "chủ biên", "chief editor", "负责最终编辑决定的人"],
      ["排期", "pái qī", "xếp lịch", "schedule", "安排正式处理或发布的时间"],
      [
        "急件",
        "jí jiàn",
        "bài cần xử lý gấp",
        "urgent item",
        "符合规定紧急条件的材料",
      ],
      ["并行", "bìng xíng", "song song", "in parallel", "不同环节同时进行"],
      ["核查", "hé chá", "xác minh", "verify", "对照资料检查是否准确"],
      ["许可", "xǔ kě", "cho phép", "permission", "有权限者同意采取行动"],
      ["覆盖", "fù gài", "ghi đè", "overwrite", "用新内容替换已有内容"],
      [
        "更正",
        "gēng zhèng",
        "đính chính",
        "correct",
        "修改并说明已经发现的错误",
      ],
      [
        "底线",
        "dǐ xiàn",
        "giới hạn phải giữ",
        "non-negotiable limit",
        "不能因例外而取消的基本要求",
      ],
      [
        "触发",
        "chù fā",
        "kích hoạt điều kiện",
        "trigger",
        "满足条件而进入某种处理方式",
      ],
      [
        "回退",
        "huí tuì",
        "trở lại xử lý",
        "return to an earlier stage",
        "回到尚需处理的环节",
      ],
      ["权限", "quán xiàn", "quyền hạn", "authority", "谁能作出何种决定的范围"],
      ["状态", "zhuàng tài", "trạng thái", "state", "当前处理到了哪种情况"],
    ],
    questions: [
      c(
        "急件并行处理先需要什么？",
        [
          "主编书面同意",
          "作者邮件只写急",
          "版面看起来漂亮",
          "助理单独认为方便",
        ],
        0,
        "触发条件是书面许可，不是标签。",
      ),
      c(
        "即使允许并行，发布前仍需什么？",
        ["核查完成和作者确认", "只排好版即可", "先发后核日期", "删除全部前版"],
        0,
        "例外改变顺序，不移除最终要求。",
      ),
      {
        ...c(
          "听课文，正文和附件出现什么冲突？",
          [
            "报名截止日期不同",
            "两个作者名字已确认相同",
            "没有任何引用来源",
            "所有版式都不能打开",
          ],
          0,
          "时间冲突触发暂停核实。",
        ),
        skill: "listening",
      },
      c(
        "已排好的版面应该怎样标记？",
        [
          "保留草稿而非正式稿",
          "自动取得发布许可",
          "假装没有任何版本",
          "直接作为已更正记录",
        ],
        0,
        "完成草稿与批准状态不同。",
      ),
      c(
        "已发布内容更正应怎样处理？",
        [
          "注明更正并保留原发布时间",
          "为方便把原时间换掉",
          "不留任何改动痕迹",
          "删除所有来源位置",
        ],
        0,
        "这是本文虚构流程规定，需按原说明转述。",
      ),
      c(
        "最完整的流程解释包括什么？",
        [
          "常规触发放宽范围保留底线及回退",
          "只背所有岗位名称",
          "所有例外一概不能用",
          "只要例外就全要求失效",
        ],
        0,
        "需说明状态、权限和缺少的确认。",
      ),
      t(
        "补全回到尚需处理环节的词：回___。只写汉字。",
        "退",
        "出现冲突时可保留草稿并返回核实，不能直接发布。",
      ),
    ],
    sound: [
      "即使获准并行，发布前仍须完成核查。",
      "jí shǐ huò zhǔn bìng xíng fā bù qián réng xū wán chéng hé chá",
      [
        "Nhấn 即使 và 仍须 để giữ giới hạn ngoại lệ. 并行 bìngxíng có 行 đọc xíng, không háng.",
        "Stress 即使 and 仍须 to retain the exception's limit. 行 in 并行 bìngxíng is xíng rather than háng.",
        "突出即使、仍须，保留例外边界；并行bìngxíng的行读xíng，不读háng，前后意群清楚。",
      ],
    ],
    extraSound: [
      "草稿可以保留，但不能当作正式发布。",
      "cǎo gǎo kě yǐ bǎo liú dàn bù néng dàng zuò zhèng shì fā bù",
      [
        "Phân biệt 草稿 và 正式, nhấn 不能. 当作 ở đây dùng dàngzuò; chú giải thanh ba giữ gốc dù khi nối thay đổi.",
        "Contrast 草稿 and 正式 and stress 不能. 当作 is dàngzuò here; third-tone annotations retain citation forms despite connected changes.",
        "草稿与正式对比，突出不能；当作读dàngzuò，三声注音保留本调，连读按意群自然处理。",
      ],
    ],
    write: [
      "sentence",
      ["放宽先后不等于取消确认。", "草稿保留，冲突日期仍待核查。"],
    ],
    extraWriting: [
      [
        "Giải thích nhánh khẩn bằng điều kiện, phần được nới và điều phải giữ.",
        "Explain the urgent path through its trigger, permitted relaxation and retained checks.",
        "按触发条件、放宽部分和保留检查解释急件路径。",
      ],
      "常规稿要检查资料、责任编辑核对、作者修改及主编确认后排期。急件须先获主编书面同意，才可核查与版面草稿并行，但发布前仍需核查完成和作者确认。小陈只有作者说急，尚无入口许可；即使有，也不能先发后核日期。正文与附件截止日不同，应暂停待发并附来源请责任编辑核实，保留排版草稿而不标正式稿。修改还应留前版，已发更正注明信息而不改原发布时间。解释要说明常规、条件、有限放宽、不变底线和回退，不把效率例外变成无限权限。",
    ],
    speak: [
      [
        "Hướng dẫn trợ lý mới xử lý tin gấp có ngày mâu thuẫn mà không mở rộng ngoại lệ.",
        "Guide the new assistant through an urgent notice with conflicting dates without widening the exception.",
        "指导新助理处理日期冲突的急稿，不扩大例外。",
      ],
      "我会先问是否有主编书面同意，作者只说很急不够。获准后放宽的是事实核查与版面草稿的先后，可以并行，不是取消发布前核查和作者确认。眼前日期冲突应暂停待发，保留草稿并把正文、附件位置交责任编辑核实，不能把排版完成当发布许可。修改留前版与说明，正式更正也不重写原发布时间。向别人解释时，要说常规路径、触发条件、谁有权确认、哪些要求不变以及怎样退回处理，而不是只说急件都可以先发。有限例外服务效率，不能替代缺少的同意。",
    ],
    review: [
      "Nêu điều kiện vào nhánh, một bước đổi, hai giới hạn giữ và đường xử lý lỗi.",
      "Name the trigger, a changed step, retained limits and recovery path.",
      "说出入口条件、改变一步、保留底线和问题回退路径。",
    ],
  },
  {
    title: [
      "So hai góc kể văn học về một sự kiện",
      "Comparing literary views of one event",
      "比较同一事件的两种文学视角",
    ],
    text: "下面两段虚构片段写同一次广场朗读，甲是组织者，乙是首次到场的听众。来源甲：四点前雨突然砸下来，我抱着名单跑向走廊，桌子十分钟后才挪好。名单上的空格被水洇成小团，原定的开场词在口袋里皱着。人似乎少了很多，我只看见椅子前端的水和同伴急促的手势。朗读终于开始，我却还在心里补那十分钟。直到第二篇结束，有人把椅子往里挪，给后面的人让出站的地方，我才发现他们没有全散。来源乙：我本来想站得远些，听不清也方便离开。雨把我们推到窄走廊，纸上那些话忽然近了。前排有人递来一张干纸巾，朗读者停下等雨声小一点，抬头时正好与我对视。我没记住原定说了什么，却第一次觉得，句子不是从台上下来，是从旁边一个人嘴里递过来。\n\n安先把甲概括为活动失败、乙概括为活动成功，以为必须选出一个正确说法。小林提醒，两段共同提到雨、转移和朗读继续，但选择的注意对象不同。甲围绕名单、进度、手势和失去的十分钟，语言带有责任压力；乙把窄、近、递这些细节放在一起，突出原来想保持距离的人怎样受到接纳。相同的雨在两段里承担不同叙述作用，不必据此判一方说谎。另一方面，视角不同也不能让任何事实都免于核对。甲觉得人少并非准确人数，乙感到贴近也不能证明所有听众都喜欢。甲结尾发现人没散尽，还使最初的焦虑有所松动。安修改比较时，先列共同事件，再引关键词说明各自感受，最后标明哪些人数和总体效果没有资料。她认为，文学比较应保留视角选择与变化，而不是用成功失败两个标签压平文本，更不能把两种情绪平均一下就当成客观结论。",
    vi: "Hai trích đoạn hư cấu kể cùng buổi đọc ở quảng trường, A là người tổ chức, B là khán giả lần đầu. A: trước bốn giờ mưa đập xuống, tôi ôm danh sách chạy hành lang, mười phút sau bàn mới chuyển xong. Ô trống loang nước, lời mở nhăn trong túi. Dường bớt nhiều người, tôi chỉ thấy nước đầu ghế và tay bạn vội. Đọc đã bắt đầu mà lòng còn bù mười phút mất. Hết bài hai, có người đẩy ghế vào cho người sau đứng, tôi mới biết chưa tan hết. B: tôi định đứng xa, nghe không rõ dễ bỏ. Mưa đẩy vào hành lang hẹp, chữ bỗng gần. Hàng trước đưa khăn giấy khô, người đọc đợi tiếng mưa nhỏ, ngẩng đúng lúc gặp mắt tôi. Tôi không nhớ lời dự định, nhưng lần đầu câu như được người bên cạnh đưa sang thay vì từ sân khấu xuống.\n\nAn đầu gắn A thất bại, B thành công, tưởng phải chọn một đúng. Lâm nhắc cả hai có mưa, chuyển chỗ, vẫn đọc, nhưng chú ý khác. A xoay danh sách, tiến độ, tay vội, mười phút mất, mang áp lực trách nhiệm. B gom hẹp, gần, đưa để tả người muốn xa dần được đón. Một cơn mưa có vai kể khác không đủ nói bên nào dối. Dù vậy khác góc không miễn kiểm mọi sự kiện: A thấy ít không phải đếm chuẩn, B gần gũi không chứng minh mọi khách thích. Cuối A thấy người chưa tản hết cũng dịu lo ban đầu. An sửa so: liệt kê sự kiện chung, dẫn từ để giải cảm nhận riêng, ghi thiếu số người và hiệu quả toàn thể. So văn học giữ lựa chọn góc và thay đổi, không san phẳng bằng hai nhãn thành/bại hay lấy trung bình hai cảm xúc làm kết luận khách quan. Cảm giác người kể vẫn cần được phân biệt với dữ liệu mà cả hai đoạn chưa hề cung cấp.",
    en: "Two fictional excerpts describe the same public reading: A organizes it and B attends for the first time. A: Rain crashes down before four. I clutch the list and run to the corridor; moving the tables takes ten minutes. Water blurs the blanks, and the opening speech creases in my pocket. The crowd seems smaller; all I see are wet chair fronts and urgent gestures. Reading begins, but I mentally recover the lost minutes. Only after the second piece, when chairs move inward to make standing room, do I realize not everyone has left. B: I planned to stand far away, free to leave if I could not hear. Rain pushes us into the narrow corridor and words suddenly feel close. Someone offers a dry tissue. The reader waits for quieter rain, then looks directly at me. I do not remember the planned opening words. The sentence seems passed by a person beside me, not sent down from a stage.\n\nAn labels A failure and B success and tries to choose the true version. Lin identifies shared rain, relocation and continued reading, but different attention. Lists, timing and urgent gestures convey A's responsibility; narrowness, closeness and passing convey B's acceptance. Different narrative roles do not establish lying. Nor does perspective excuse factual checking: A's smaller crowd is not a count, and B's closeness does not establish universal enjoyment. A's ending also softens the anxiety. The revised comparison separates shared events, quoted wording, individual responses and unknown attendance or overall effects. It preserves perspective and development instead of flattening the pieces into success/failure labels or averaging emotions into an objective conclusion.",
    objectives: [
      [
        "So sự kiện chung và chi tiết được chọn để lý giải hai giọng kể.",
        "Compare shared events and selected details to explain two narrative voices.",
        "比较共同事件与细节选择，解释两种叙述声音。",
      ],
      [
        "Giữ diễn tiến cảm xúc và tách cảm nhận với dữ liệu sự kiện.",
        "Preserve emotional development and distinguish impressions from factual data.",
        "保留情绪变化，区分感受与事实资料。",
      ],
    ],
    points: [
      p(
        [
          "Cùng sự kiện, khác tâm điểm",
          "One event, different focus",
          "同一事件而注意中心不同",
        ],
        [
          "Danh sách và mười phút gắn trách nhiệm A; hẹp/gần/đưa gắn B được đón. Cần trích từ cùng chức năng, không chỉ nêu hai nhãn đánh giá.",
          "The list and ten minutes connect to A's responsibility; narrow, close and passed connect to B's welcome. Explain words and their functions rather than attach two verdicts.",
          "名单、十分钟连着甲的责任，窄、近、递连着乙的接纳感。引用词并说明作用，不只是贴两个评价标签。",
        ],
        [
          [
            "同一场雨在两段里作用不同。",
            "tóng yī chǎng yǔ zài liǎng duàn lǐ zuò yòng bù tóng",
            "cùng trận mưa có tác dụng khác ở hai đoạn",
            "The same rain plays different roles in the excerpts",
          ],
          [
            "甲关注进度，乙感到距离缩短。",
            "jiǎ guān zhù jìn dù yǐ gǎn dào jù lí suō duǎn",
            "A chú tiến độ, B thấy khoảng cách ngắn",
            "A attends to progress while B feels distance shorten",
          ],
        ],
      ),
      p(
        [
          "Khác góc không xóa chứng cứ",
          "Perspective does not remove evidence needs",
          "视角不同不取消证据要求",
        ],
        [
          "似乎少了 hạn chế độ chắc, không số đếm. Cuối A đổi nhận ra, phải tính vào diễn tiến; B một người vui không đủ tổng kết mọi người.",
          "似乎少了 limits certainty rather than giving a count. A's later realization belongs in the development; one person's warmth does not summarize all attendees.",
          "似乎少了限定把握而非提供计数。甲后来的发现要纳入变化，乙一人的贴近感不能概括全体。",
        ],
        [
          [
            "人似乎少了，不是准确人数。",
            "rén sì hū shǎo le bù shì zhǔn què rén shù",
            "dường ít người không là số chính xác",
            "The impression of fewer people is not an exact count",
          ],
          [
            "情绪不能平均成客观结论。",
            "qíng xù bù néng píng jūn chéng kè guān jié lùn",
            "không lấy trung bình cảm xúc thành kết luận khách quan",
            "Emotions cannot be averaged into an objective finding",
          ],
        ],
      ),
    ],
    vocabulary: [
      [
        "朗读",
        "lǎng dú",
        "đọc thành tiếng",
        "reading aloud",
        "把文字有声地读出",
      ],
      ["洇", "yīn", "loang ngấm", "bleed through", "水浸使字迹向周围散开"],
      [
        "开场词",
        "kāi chǎng cí",
        "lời mở buổi",
        "opening speech",
        "活动开始时预备说的内容",
      ],
      ["急促", "jí cù", "gấp gáp", "urgent", "节奏很快而紧张"],
      ["挪", "nuó", "dịch chuyển", "shift", "把位置移动一点"],
      [
        "对视",
        "duì shì",
        "nhìn vào mắt nhau",
        "meet someone's gaze",
        "双方目光相对",
      ],
      [
        "注意对象",
        "zhù yì duì xiàng",
        "đối tượng chú ý",
        "focus of attention",
        "叙述选择着重看的事物",
      ],
      ["压力", "yā lì", "áp lực", "pressure", "责任或困难带来的紧张"],
      ["接纳", "jiē nà", "đón nhận", "welcome", "让别人感觉被允许参与"],
      ["视角", "shì jiǎo", "góc nhìn", "perspective", "从谁的位置看待事件"],
      ["似乎", "sì hū", "dường như", "seem", "表达尚非确定的感觉"],
      [
        "焦虑",
        "jiāo lǜ",
        "lo lắng",
        "anxiety in the scene",
        "对安排出问题的担忧感",
      ],
      ["松动", "sōng dòng", "bớt căng cứng", "soften", "原有紧张开始有所改变"],
      [
        "压平",
        "yā píng",
        "san phẳng khác biệt",
        "flatten",
        "忽略细节而简化成少数标签",
      ],
      ["客观", "kè guān", "khách quan", "objective", "不只依个人感受作判断"],
      ["共同", "gòng tóng", "chung", "shared", "双方都涉及或拥有"],
    ],
    questions: [
      c(
        "两段共同发生什么？",
        [
          "下雨转到走廊且朗读继续",
          "活动从未开始",
          "所有人同时离开",
          "天气晴朗地点未动",
        ],
        0,
        "共享事件与情绪描述先分开。",
      ),
      c(
        "甲的细节主要围绕什么？",
        [
          "组织责任与进度压力",
          "观众个人被接纳的温暖",
          "准确统计每人满意度",
          "证明乙从未到场",
        ],
        0,
        "名单、手势、十分钟连着组织者位置。",
      ),
      {
        ...c(
          "听课文，乙原本准备怎样参加？",
          [
            "站远些便于离开",
            "负责全部搬桌",
            "已计划上台当主持",
            "一开始就站台中央",
          ],
          0,
          "原来想保持距离，雨后亲近形成变化。",
        ),
        skill: "listening",
      },
      c(
        "甲结尾发现什么？",
        [
          "人没有全散并在让位置",
          "所有听众已经消失",
          "活动根本没有下雨",
          "名单上的人数全准确",
        ],
        0,
        "结尾修正先前焦虑，不能省略。",
      ),
      c(
        "哪项结论没有足够资料？",
        [
          "所有听众都喜欢改到走廊",
          "乙觉得话更贴近",
          "甲关心失去的十分钟",
          "两段写同一场雨",
        ],
        0,
        "乙的个人体验不是全体意见。",
      ),
      c(
        "哪种比较方法最合适？",
        [
          "列共同事件引措辞并限定未知",
          "只用成败二选一",
          "把情绪平均成客观效果",
          "视角不同就所有事实不用核对",
        ],
        0,
        "文学感受与事实要求并非互相取消。",
      ),
      t(
        "补全表示从谁的位置看待事件的术语：视___。只写汉字。",
        "角",
        "它影响细节选择，却不替代人数资料。",
      ),
    ],
    sound: [
      "同一场雨在两段里承担不同叙述作用。",
      "tóng yī chǎng yǔ zài liǎng duàn lǐ chéng dān bù tóng xù shù zuò yòng",
      [
        "Nhấn 同一 và 不同, 叙述 xùshù giữ x rồi sh. 场雨 có thanh ba liên tiếp, chú giải giữ gốc và khi nối theo cụm.",
        "Contrast 同一 with 不同 and distinguish x/sh in 叙述 xùshù. 场雨 has connected third tones; annotations retain citation forms while phrasing follows the group.",
        "突出同一、不同，叙述xùshù分清x与sh；场雨三声相连，注音保留本调，连读按意群处理。",
      ],
    ],
    extraSound: [
      "个人感受不能直接代表所有听众的判断。",
      "gè rén gǎn shòu bù néng zhí jiē dài biǎo suǒ yǒu tīng zhòng de pàn duàn",
      [
        "Ngắt sau 感受, nhấn 不能直接. 听众 tīngzhòng giữ ng cuối và zh, không lẫn với tīngzòng.",
        "Pause after 感受 and stress 不能直接. Keep ng and zh in 听众 tīngzhòng rather than tīngzòng.",
        "感受后停顿，突出不能直接；听众tīngzhòng保留ng韵尾和zh声母，不读tīngzòng，范围完整。",
      ],
    ],
    write: [
      "sentence",
      ["同一场雨在两段里作用不同。", "个人感受不能代表所有听众。"],
    ],
    extraWriting: [
      [
        "So hai góc nhìn bằng sự kiện chung, lời văn và diễn tiến, không gán hiệu quả toàn thể.",
        "Compare viewpoints through shared events, wording and development without inventing an overall outcome.",
        "按共同事件、措辞和变化比较视角，不补全体效果。",
      ],
      "两段都写雨后转到走廊并继续朗读。甲选名单、急促手势与十分钟，表现组织者的责任压力；乙原想远站，却在窄空间、纸巾和对视中感到被接纳。雨的叙述功能因此不同，不必判一方说谎。甲后来看见让位给后面人，焦虑也有松动，不能只概括为失败。乙的个人贴近不证明全体满意，甲的似乎少人也非计数。比较应列共享事件、引用词语、解释感受及变化，再注明未知人数与总体效果，不用成败标签或情绪平均替代文本。各自的经验有意义，但不足独立回答活动总体好坏。",
    ],
    speak: [
      [
        "Giải thích khác biệt và điểm đổi của hai người kể, nêu giới hạn dữ liệu.",
        "Explain differing and changing viewpoints and the limits of the evidence.",
        "解释两种视角及变化，并说明资料限制。",
      ],
      "我先列共同事件，四点前下雨，十分钟搬桌后朗读继续。甲的名单和手势连着进度责任，乙的窄、近、递连着陌生听众的接纳感。同雨作用不同不说明谁说谎。甲结尾发现人未全散，感受也变化；乙觉得贴近不能代表所有人。人数和总体成效没有明确资料，不能把似乎当统计，也不能把两种情绪平均成客观答案。比较要引用关键词、说明选择和发展，保留各自位置及未知，避免用成功失败两个标签把文本压平。若要评活动，还须另有适合这种问题的资料。",
    ],
    review: [
      "Nhớ mỗi người một cụm từ, một thay đổi và một điều không thể kết luận.",
      "Recall a phrase for each narrator, a change and an unsupported conclusion.",
      "回想各一处措辞、一项变化及一个不能得出的结论。",
    ],
  },
  {
    title: [
      "Thương lượng sửa bài mà không nhận khẳng định thiếu chứng cứ",
      "Negotiating edits without unsupported claims",
      "协商编辑修改而不接受无据主张",
    ],
    primarySkill: "listening",
    text: "下面是一段虚构校刊改稿讨论。安写了一篇新指示牌试用报道，材料只有五位受访者的短谈记录：三人说方向比以前清楚，两人说仍有绕行；没有全校调查，也没有满意度量表。编辑希望文章更短、更有吸引力，提出把开头缩到一百字，并用新牌让九成五学生满意作标题。安愿意调整结构，却问九成五来自哪里。编辑说只是让标题有力量，读者不会细看。安回答，版面要求可以协商，但五人的记录不能生成一个从未测过的比例，标题也不能比正文的证据范围更大。她提出先用一句具体观察引入，把采访办法移到末尾简述，同时在主段保留三人较清楚、两人仍绕行的信息。\n\n编辑又建议把新牌与找路更快同时出现改成新牌导致人人更快。安指出，现有访谈没有记录每个人走路时间，更没有排除路线熟悉等因素；即使把导致改回伴随，如果标题仍写人人更快，误导也没有消失。她给出替代标题，试用者谈新指示牌：方向较清楚，绕行仍待解决。这个标题保持具体张力，却不捏造满意率或总体效果。小林旁听后说，拒绝一个无依据数字，不代表拒绝所有编辑意见，也不必把编辑说成只想骗人。双方可以分别列可接受改动、需补资料的主张和当前不能刊出的句子。最后编辑接受缩短开头和重排段落，要求安把每项数字链接到原记录，并在刊出前核对引语是否准确。安还说明，补充采访若以后做了，可以另写更新，但不能把未来可能得到的资料提前当成现在的证据。两人把修改清单逐项确认，使语言更清楚和主张更可信成为可以同时完成的目标，而不是在吸引读者与准确之间随便选一边。",
    vi: "Đây là trao đổi sửa bài báo trường hư cấu. An viết về thử biển chỉ dẫn, chỉ có phỏng vấn ngắn năm người: ba nói hướng rõ hơn, hai còn đường vòng; không khảo sát toàn trường, không thang hài lòng. Biên tập muốn ngắn, hút hơn, đề nghị mở đầu trăm chữ, tiêu đề biển mới khiến chín mươi lăm phần trăm sinh viên hài lòng. An sẵn đổi cấu trúc nhưng hỏi số từ đâu. Biên tập nói chỉ để mạnh, độc giả không xem kỹ. An trả lời yêu cầu bố cục có thể bàn, ghi chép năm người không tạo được tỷ lệ chưa đo, tiêu đề cũng không rộng hơn bằng chứng thân bài. Bạn xin mở bằng quan sát cụ thể, chuyển cách phỏng vấn xuống cuối tóm ngắn, vẫn giữ cả ba rõ hơn lẫn hai còn vòng.\n\nBiên tập muốn đổi biển và tìm đường nhanh hơn cùng xuất hiện thành biển gây mọi người nhanh. An nhắc chưa đo thời gian từng người, chưa loại quen tuyến hay yếu tố khác. Dù đổi từ gây về đi cùng, còn tiêu đề ai cũng nhanh thì vẫn gây hiểu sai. Bạn đề nghị tiêu đề người thử nói về biển mới: hướng rõ hơn, vòng đường còn cần xử lý. Nó cụ thể có điểm đáng chú ý mà không bịa tỷ lệ/hiệu quả tổng thể. Lâm nghe nhắc từ chối số vô căn cứ không nghĩa bác mọi chỉnh sửa, cũng không cần nói biên tập chỉ muốn lừa. Có thể chia thay đổi chấp nhận, mệnh đề cần dữ liệu, câu hiện không đăng được. Cuối biên tập nhận rút mở, xếp đoạn, yêu cầu gắn số với ghi chép và kiểm trích lời trước đăng. Phỏng vấn bổ sung tương lai có thể thành cập nhật, không lấy kết quả chưa thu làm căn cứ hiện tại. Hai bên xác nhận từng mục để rõ lời và tin cậy cùng đạt, không tùy tiện chọn hút hay đúng một phía.",
    en: "In this fictional journal-editing discussion, An reports a trial of new signs using five short interviews: three find directions clearer, while two still face detours. There is no school-wide survey or satisfaction scale. The editor wants a hundred-word opening and a headline claiming ninety-five percent satisfaction. An accepts restructuring but asks for the figure's source. The editor calls it a powerful headline readers will not examine. An distinguishes negotiable layout from an unmeasured proportion and a headline broader than its evidence. A concrete observation can lead, methods move briefly to the end, and both the three positive and two critical accounts remain.\n\nThe editor next changes signs appearing alongside quicker navigation into signs causing everyone to move faster. No individual journey times or alternative factors such as familiarity were recorded. Replacing 'caused' with 'accompanied' still fails if the headline claims universal speed. An proposes a bounded alternative: trial users find directions clearer, with detours unresolved. Lin notes that rejecting one unsupported number does not reject all editing or establish malicious intent. They separate acceptable edits, claims needing evidence and sentences currently unpublishable. At the end of the discussion, the editor accepts shortening the opening and rearranging the paragraphs. An is asked to link every figure directly to the original interview record and separately verify the accuracy of each quotation before publication. Later interviews could support an update, but not today's evidence before they happen. An itemized agreement makes clarity and credibility joint goals rather than an arbitrary choice between accuracy and attraction.",
    objectives: [
      [
        "Tách chỉnh cấu trúc chấp nhận được với mệnh đề cần căn cứ.",
        "Separate acceptable structural edits from claims needing support.",
        "区分可接受结构修改与需要依据的主张。",
      ],
      [
        "Đưa câu thay khả thi, giữ phạm vi giữa tiêu đề và thân bài.",
        "Offer a workable alternative and align headline and body scope.",
        "提出可行替代表达，使标题与正文范围一致。",
      ],
    ],
    points: [
      p(
        [
          "Nhận sửa lời, không nhận bịa số",
          "Accept wording changes, not invented numbers",
          "接受改表达而不造数字",
        ],
        [
          "愿意调整…却问… cho thấy hợp tác có giới hạn. Năm ý kiến ba/hai không thành tỷ lệ95% toàn trường, dù câu ngắn hấp dẫn hơn.",
          "愿意调整…却问… shows bounded cooperation. Five comments split three/two do not establish ninety-five percent school-wide satisfaction, however strong the headline sounds.",
          "愿意调整却追问来源表示有限合作。五人三比二不能生成全校九成五满意率，标题有力不等于有据。",
        ],
        [
          [
            "结构可以调整，未经核实的数字不能补写。",
            "jié gòu kě yǐ tiáo zhěng wèi jīng hé shí de shù zì bù néng bǔ xiě",
            "có thể sửa cấu trúc, không thêm số chưa xác minh",
            "Structure can change; unverified numbers cannot be added",
          ],
          [
            "拒绝一个主张不等于拒绝全部修改。",
            "jù jué yī gè zhǔ zhāng bù děng yú jù jué quán bù xiū gǎi",
            "bác một khẳng định không nghĩa bác mọi sửa",
            "Rejecting one claim is not rejecting all edits",
          ],
        ],
      ),
      p(
        [
          "Sửa cả phạm vi, không chỉ động từ",
          "Repair scope as well as the verb",
          "不只改动词还改范围",
        ],
        [
          "导致→伴随 giảm khẳng định nguyên nhân nhưng 人人 ở tiêu đề vẫn vượt mẫu. Cần sửa toàn cấu trúc mệnh đề, gắn số về nguồn và không dùng dữ liệu tương lai.",
          "Caused to accompanied weakens causation, but everyone in the headline still exceeds the sample. Repair the full claim, trace figures to sources and exclude future data.",
          "导致改伴随削弱因果，但标题人人仍超样本。须改整个主张范围，数字回溯来源，未来资料不能先用。",
        ],
        [
          [
            "改回伴随也不能保留夸大标题。",
            "gǎi huí bàn suí yě bù néng bǎo liú kuā dà biāo tí",
            "đổi về đi cùng cũng không giữ tiêu đề phóng đại",
            "Changing to accompanied does not justify an inflated headline",
          ],
          [
            "未来采访不能提前成为现在的证据。",
            "wèi lái cǎi fǎng bù néng tí qián chéng wéi xiàn zài de zhèng jù",
            "phỏng vấn tương lai không thể sớm thành bằng chứng hiện tại",
            "Future interviews cannot become current evidence in advance",
          ],
        ],
      ),
    ],
    vocabulary: [
      ["改稿", "gǎi gǎo", "sửa bản thảo", "edit a draft", "按反馈调整稿件"],
      [
        "量表",
        "liàng biǎo",
        "thang đo",
        "rating scale",
        "按统一项目记录评价的工具",
      ],
      [
        "版面",
        "bǎn miàn",
        "bố cục trang",
        "page layout",
        "文字图片在页面中的安排",
      ],
      [
        "主张",
        "zhǔ zhāng",
        "khẳng định lập luận",
        "claim",
        "需要依据支持的判断",
      ],
      ["具体", "jù tǐ", "cụ thể", "specific", "有可指认细节而非笼统"],
      [
        "伴随",
        "bàn suí",
        "đi cùng",
        "accompany",
        "同时或相近发生但不直接说明原因",
      ],
      ["导致", "dǎo zhì", "dẫn đến", "cause", "把某因素说成结果的来源"],
      [
        "张力",
        "zhāng lì",
        "sức căng nội dung",
        "tension",
        "不同面向使内容值得关注",
      ],
      ["捏造", "niē zào", "bịa đặt", "fabricate", "没有依据而编出内容"],
      ["旁听", "páng tīng", "nghe dự", "listen in", "在旁参与听讨论"],
      ["刊出", "kān chū", "đăng bài", "publish", "把稿件正式发表"],
      ["引语", "yǐn yǔ", "trích lời", "quotation", "标为他人原话的句子"],
      ["更新", "gēng xīn", "bản cập nhật", "update", "补充后来获得的资料"],
      ["清单", "qīng dān", "danh mục kiểm", "checklist", "逐项列出的事项"],
      ["可信", "kě xìn", "đáng tin", "credible", "有相关依据可供核查"],
      ["协商", "xié shāng", "thương lượng", "negotiate", "共同讨论可接受办法"],
    ],
    questions: [
      c(
        "现有材料是什么范围？",
        [
          "五位受访者短谈，三清楚两绕行",
          "全校满意度量表",
          "九成五学生的随机调查",
          "所有人行走时间完整记录",
        ],
        0,
        "解释须从实际五人材料出发。",
      ),
      c(
        "安愿意接受什么？",
        [
          "缩短开头重排结构",
          "编九成五比例",
          "删掉两人不便",
          "先用未来采访数据",
        ],
        0,
        "可编辑表达，但不能捏造支持。",
      ),
      {
        ...c(
          "听课文，编辑希望开头缩到多少字？",
          ["一百字", "九百五十字", "五千字", "完全不能有开头"],
          0,
          "一百字是结构要求，不是数据证据。",
        ),
        skill: "listening",
      },
      c(
        "为什么仅把导致改成伴随还不够？",
        [
          "标题人人更快仍超证据范围",
          "伴随一定就是直接因果",
          "所有标题都不需要证据",
          "五人访谈已可证明全校",
        ],
        0,
        "词和范围须共同修正。",
      ),
      c(
        "刊出前还要做什么？",
        [
          "数字链接原记录并核对引语",
          "假装两位负面不存在",
          "把未来采访写成已做",
          "改作者性格替代证据",
        ],
        0,
        "双方最后明确核查责任。",
      ),
      c(
        "哪个协商结论最好？",
        [
          "清楚结构与可信主张可以同时争取",
          "只能在准确吸引间任意选",
          "拒一数字就是拒全部编辑",
          "编辑动机已被完全证明",
        ],
        0,
        "针对改动及证据，不猜人格或二选一。",
      ),
      t(
        "补全在已有文字基础上作调整的词：修___。只写汉字。",
        "订",
        "可协商表达方式，不能因此补入未经核实的事实。",
      ),
    ],
    sound: [
      "结构可以调整，未经核实的数字不能补写。",
      "jié gòu kě yǐ tiáo zhěng wèi jīng hé shí de shù zì bù néng bǔ xiě",
      [
        "Tách phần chấp nhận và giới hạn, nhấn 未经核实、不能. 数字 shùzì dùng z ở 字, khác zh trong 治.",
        "Separate the accepted change from the limit and stress 未经核实 and 不能. 字 in 数字 shùzì has z, unlike zh in 治.",
        "可接受与限制分组，突出未经核实、不能；数字shùzì的字用z，区别治的zh，条件要读清。",
      ],
    ],
    extraSound: [
      "把因果改成伴随，不代表可以保留夸大标题。",
      "bǎ yīn guǒ gǎi chéng bàn suí bù dài biǎo kě yǐ bǎo liú kuā dà biāo tí",
      [
        "Ngắt sau 伴随, nhấn 不代表. 夸大 kuādà có k bật hơi; không đọc âm đầu như guā.",
        "Pause after 伴随 and stress 不代表. 夸 in 夸大 kuādà has aspirated k rather than the unaspirated initial of guā.",
        "伴随后停顿，突出不代表；夸大kuādà的k送气，不读guā，范围判断要完整。",
      ],
    ],
    write: [
      "sentence",
      ["结构可以调整，数字不能捏造。", "标题不能超过正文证据范围。"],
    ],
    extraWriting: [
      [
        "Viết phản hồi biên tập nêu điều nhận sửa, điều từ chối và tiêu đề thay.",
        "Write an editorial response naming accepted edits, rejected claims and a replacement headline.",
        "写编辑回复说明接受修改、拒绝主张和替代标题。",
      ],
      "我同意缩短开头、把采访办法简移末尾，但材料只有五人短谈，三人较清楚、两人仍绕行，没有全校满意度量表，不能补九成五。也没有每人时间记录或排除熟悉路线，不能写导致人人更快；只换伴随而保留夸大标题仍不准确。建议用试用者谈新指示牌：方向较清楚，绕行仍待解决。刊出前数字连到原记录，引语另核对，未来采访以后可更新但不能提前使用。拒一个无据主张不是拒所有编辑，清楚结构与可信范围可以同时做到。标题与正文的每项主张都要一起核对，而不只改某一个动词。",
    ],
    speak: [
      [
        "Thương lượng với biên tập về số không có nguồn và cách sửa toàn bài.",
        "Negotiate with the editor over the unsupported figure and a whole-article repair.",
        "与编辑协商无据数字及全篇修正。",
      ],
      "我愿按版面要求把开头缩到一百字并重排，但九成五没有来源，五人访谈不能生成全校满意率。三人觉得清楚、两人还绕行应保留。导致改伴随也不够，标题若仍人人更快就超范围。我建议换成具体试用者反馈和待解问题，并把数字对应原记录、核查引语。后来若有补访可更新，不能提前当证据。这样接受表达改进又守住事实边界，不需要指责编辑性格，也不是准确与吸引只能任选一边。数字、范围、因果和引语各有不同的核查问题，要逐项确认。",
    ],
    review: [
      "Nhớ hai sửa đổi chấp nhận, hai khẳng định thiếu căn cứ và tiêu đề thay.",
      "Recall accepted edits, unsupported claims and the bounded headline alternative.",
      "回想可接受修改、无据主张及有边界的替代标题。",
    ],
  },
  {
    title: [
      "Dịch giải thích thực hành và giữ ranh giới trách nhiệm",
      "Translating an explanation with responsibility boundaries",
      "翻译实用说明并保留责任边界",
    ],
    text: "下面是一份虚构交流活动的器材借用说明与翻译讨论。说明写，借用人须在周三五点前提交申请表，服务台核对库存和可用时段后发送确认邮件；邮件列明设备编号、借用日期和允许使用的地点，收到后才可按约领取。提交表单本身不保留设备。若原型号不可用，服务台可提出同类替代，但应告知连接要求并得到借用人确认，不能默认任何电脑都能接入。现场调试由技术人员指导，译者不能替其保证兼容；器材带离指定地点还需另行批准。安要向外语参加者解释流程，初稿却写成，只要提交就会拿到设备，所有电脑都可使用。小林指出，这不仅简化了术语，还增加了原文没有的库存和技术承诺，并把确认角色混在一起。\n\n两人重新按行动与负责者整理。参加者负责按时提交、说明使用需要并确认替代是否可接受；服务台负责查库存、告知型号条件与发出借用确认；技术人员负责具体调试指导；安负责让译文准确保留这些安排，而不是替任何一方宣布尚未核实的事实。原说明里的接入没有给出按钮操作，安把参加者的接口问题记录下来，向服务台问清后再补充，不能凭自己用过另一台设备就编步骤。她也没有只在末尾加一句译文仅供参考来掩盖前面错误。修改后，她明确说，申请已提交但设备还未确认，需等列有编号与地点的邮件；替代型号和连接方式仍由服务台核实，不能把询问当批准。参加者复述时，把同类替代听成必须接受任何替换，安又解释原文还要求本人同意。小林认为，责任边界清楚不是推卸准确表达的责任，而是区分谁有资格确认哪些信息。译者既要诚实说不知道的部分，也要把已经写明的期限、限制和确认条件完整传达，并标清补充信息来自哪里。",
    vi: "Đây là hướng dẫn mượn thiết bị cho hoạt động giao lưu hư cấu và thảo luận dịch. Người mượn phải gửi mẫu trước năm chiều thứ tư; quầy kiểm kho, thời gian rồi email xác nhận ghi mã máy, ngày và nơi được dùng. Nhận thư mới lĩnh theo hẹn; nộp mẫu không giữ máy. Nếu mẫu máy gốc hết, quầy có thể đề nghị loại tương tự nhưng phải báo yêu cầu kết nối, được người mượn đồng ý, không mặc định máy tính nào cũng nối. Kỹ thuật viên hướng dẫn chỉnh tại chỗ; người dịch không thể bảo đảm tương thích thay. Mang khỏi nơi chỉ định cần duyệt riêng. An giải thích cho khách ngoại ngữ nhưng bản đầu thành cứ gửi là nhận được, mọi máy tính đều dùng. Lâm nói đây không chỉ đơn giản thuật ngữ mà thêm cam kết kho/kỹ thuật nguồn chưa có, còn trộn người có quyền xác nhận.\n\nHọ sắp lại theo hành động và người phụ trách: khách gửi đúng hạn, nói nhu cầu và nhận hay không mẫu thay; quầy xem kho, báo điều kiện, gửi xác nhận; kỹ thuật viên hướng dẫn chỉnh; An dịch đúng chứ không tuyên thay sự kiện chưa kiểm. Chữ kết nối không có thứ tự nút thao tác, An ghi câu hỏi cổng máy của khách, hỏi quầy rồi bổ sung, không bịa theo máy khác mình từng dùng. Bạn cũng không gắn câu bản dịch chỉ tham khảo cuối thư để che lỗi trước. Sau sửa An nêu nộp rồi nhưng thiết bị chưa chốt, chờ thư có mã/nơi; mẫu thay và cách nối vẫn quầy xác minh, hỏi không là duyệt. Khách nói lại hiểu loại tương tự nghĩa buộc nhận mọi thay; An nhắc nguồn cần chính người mượn đồng ý. Ranh giới rõ không là trốn trách nhiệm dịch đúng, mà phân ai có tư cách xác nhận thông tin gì. Người dịch thành thật phần chưa biết, vẫn truyền đủ hạn, giới hạn, điều kiện đã ghi, đánh dấu nguồn thông tin bổ sung để người nghe kiểm được.",
    en: "This is a fictional exchange-event equipment-loan notice and translation discussion. Applications are due before five Wednesday. The desk checks stock and slots before emailing confirmation with an equipment number, date and permitted location. Only then can collection proceed; submission itself does not reserve equipment. If the original model is unavailable, a similar substitute may be proposed with connection requirements and the borrower's agreement. Compatibility with every computer is not assumed. Technicians guide setup; translators cannot guarantee compatibility on their behalf. Taking equipment elsewhere requires separate approval. An's initial explanation promises equipment upon submission and use with all computers. Lin identifies invented stock and technical assurances, not mere simplification, plus confused confirmation roles.\n\nThey reorganize by action and responsible party. Participants submit on time, state needs and accept or reject alternatives. The desk checks availability and model conditions and confirms the loan. Technicians guide setup, while An accurately conveys these arrangements without declaring unverified facts for others. The word 'connect' supplies no button sequence; An records the participant's port question and checks with the desk rather than inventing steps from another device. A blanket 'translation for reference' note would not repair earlier errors. The revision states that submission is complete but equipment unconfirmed until the identifying email arrives. Substitution and connection details need desk verification; inquiry is not approval. Retelling reveals a belief that similar substitution must always be accepted, so An restores the borrower's consent requirement. Clear boundaries do not excuse inaccurate translation: they identify who can confirm what. Unknowns are stated honestly, explicit deadlines and conditions remain, and supplemental sources are identified.",
    objectives: [
      [
        "Dịch hành động đi cùng người có quyền xác nhận, không thêm bảo đảm.",
        "Translate actions with the proper confirming party without inventing guarantees.",
        "行动与确认者一起翻译，不增添保证。",
      ],
      [
        "Làm rõ chỗ chưa biết, kiểm nói lại và giữ điều kiện đồng ý thay thế.",
        "Clarify unknowns, check retelling and retain consent to substitution.",
        "澄清未知、检查复述，并保留替代同意条件。",
      ],
    ],
    points: [
      p(
        [
          "Giản lược lời không tăng cam kết",
          "Simplify wording without adding commitments",
          "简化措辞不增加承诺",
        ],
        [
          "提交 khác 保留/确认; 同类 khác bất kỳ tương thích. Cần giữ động từ, điều kiện và ai xác nhận, thay vì làm câu dễ nghe bằng bảo đảm không có.",
          "Submitting differs from reserving or confirming; similar does not mean universally compatible. Preserve verbs, conditions and authority instead of smoothing wording through invented guarantees.",
          "提交不等于保留或确认，同类不等于任何设备兼容。保留动作、条件和确认者，不用新增保证让句子显得顺畅。",
        ],
        [
          [
            "提交申请不等于已经借到设备。",
            "tí jiāo shēn qǐng bù děng yú yǐ jīng jiè dào shè bèi",
            "nộp yêu cầu không nghĩa đã mượn được máy",
            "Submitting an application does not mean equipment has been obtained",
          ],
          [
            "同类替代仍需要借用人确认。",
            "tóng lèi tì dài réng xū yào jiè yòng rén què rèn",
            "đổi cùng loại vẫn cần người mượn xác nhận",
            "A similar substitute still needs borrower agreement",
          ],
        ],
      ),
      p(
        [
          "Ranh giới cùng trách nhiệm chính xác",
          "Boundaries and the duty of accuracy",
          "边界与准确责任并存",
        ],
        [
          "Nói cần quầy xác minh không miễn lỗi dịch đã rõ. Thiếu cách kết nối thì ghi câu hỏi, gắn nguồn trả lời; nhãn tham khảo không sửa mệnh đề sai phía trước.",
          "Desk verification does not excuse mistranslating explicit text. Missing setup details become questions with attributed answers; a reference label does not repair false statements.",
          "需服务台核实不免除准确传达已明文本的责任。缺连接细节就记录问题并标回答来源，参考标签不能修正前文错误。",
        ],
        [
          [
            "不知道的步骤要问清，不凭经验编写。",
            "bù zhī dào de bù zhòu yào wèn qīng bù píng jīng yàn biān xiě",
            "bước chưa biết cần hỏi, không bịa theo kinh nghiệm",
            "Check unknown steps rather than invent them from experience",
          ],
          [
            "标明谁确认了哪一项信息。",
            "biāo míng shéi què rèn le nǎ yī xiàng xìn xī",
            "ghi ai xác nhận mục thông tin nào",
            "Identify who confirmed each item of information",
          ],
        ],
      ),
    ],
    vocabulary: [
      [
        "器材",
        "qì cái",
        "dụng cụ thiết bị",
        "equipment",
        "活动所需的机器或工具",
      ],
      ["库存", "kù cún", "hàng sẵn kho", "stock", "当前可提供的物品"],
      ["型号", "xíng hào", "mẫu máy", "model", "区分设备种类版本的名称"],
      ["接入", "jiē rù", "kết nối vào", "connect", "把设备连到指定系统或接口"],
      [
        "兼容",
        "jiān róng",
        "tương thích",
        "compatible",
        "设备能按要求共同工作",
      ],
      [
        "调试",
        "tiáo shì",
        "chỉnh và thử",
        "setup and testing",
        "调整并检查是否可正常使用",
      ],
      ["术语", "shù yǔ", "thuật ngữ", "technical term", "特定领域使用的词语"],
      [
        "资格",
        "zī gé",
        "tư cách quyền xác nhận",
        "qualification or authority",
        "能负责某类判断的条件",
      ],
      ["接口", "jiē kǒu", "cổng kết nối", "port", "设备之间相连接的位置"],
      ["掩盖", "yǎn gài", "che đậy", "conceal", "用别的说法遮住问题"],
      [
        "推卸",
        "tuī xiè",
        "thoái thác",
        "evade responsibility",
        "把本应承担的责任推出去",
      ],
      ["诚实", "chéng shí", "thành thật", "honest", "不隐瞒或编造所知情况"],
      ["边界", "biān jiè", "ranh giới", "boundary", "责任权限的具体范围"],
      ["补充", "bǔ chōng", "bổ sung", "supplement", "加入后来核实的信息"],
      ["原文", "yuán wén", "văn bản gốc", "source text", "翻译依据的文本"],
      ["传达", "chuán dá", "truyền đạt", "convey", "让对方准确理解内容"],
    ],
    questions: [
      c(
        "提交申请表后就确定什么？",
        [
          "不自动保留设备，仍需确认邮件",
          "任何型号都已到手",
          "所有电脑都兼容",
          "带离地点已无限批准",
        ],
        0,
        "申请和借用确认是不同状态。",
      ),
      c(
        "替代型号还需什么？",
        [
          "告知连接要求并得到借用人确认",
          "服务台单方面随意换",
          "译者保证所有设备都行",
          "不必问参加者",
        ],
        0,
        "原文保留本人接受条件。",
      ),
      {
        ...c(
          "听课文，申请截止是什么时候？",
          ["周三五点前", "周五午夜后", "没有截止", "所有参加者到场后才申请"],
          0,
          "翻译须保留明确期限。",
        ),
        skill: "listening",
      },
      c(
        "具体调试指导由谁负责？",
        [
          "技术人员",
          "译者自动替所有人保证",
          "任意旁观者",
          "从未确认的设备说明",
        ],
        0,
        "角色边界要准确传达。",
      ),
      c(
        "按钮步骤不清楚时安怎样做？",
        [
          "记录问题并向服务台核实",
          "照另一设备经验编步骤",
          "加仅供参考就不改错误",
          "宣布已经获得全部许可",
        ],
        0,
        "诚实未知与准确已知同时成立。",
      ),
      c(
        "清楚责任边界意味着什么？",
        [
          "明确确认者而仍负责译文一致",
          "译者无需保证任何准确",
          "服务台负责所有翻译错误",
          "听者无权拒绝替代",
        ],
        0,
        "不把分工变成推卸表达责任。",
      ),
      t(
        "补全查明信息是否正确的词：核___。只写汉字。",
        "实",
        "译者应把未知连接问题交给相应来源确认。",
      ),
    ],
    sound: [
      "提交申请不等于已经借到设备。",
      "tí jiāo shēn qǐng bù děng yú yǐ jīng jiè dào shè bèi",
      [
        "Tách 提交申请 và 借到设备, nhấn 不等于. 借 jiè có j không bật hơi, khác qiè.",
        "Separate 提交申请 from 借到设备 and stress 不等于. 借 jiè has unaspirated j, distinct from qiè.",
        "提交申请与借到设备分组，突出不等于；借jiè的j不送气，区别qiè，读清状态而不增加保证。",
      ],
    ],
    extraSound: [
      "译者负责准确传达，型号和兼容需服务台核实。",
      "yì zhě fù zé zhǔn què chuán dá xíng hào hé jiān róng xū fú wù tái hé shí",
      [
        "Ngắt sau 传达 để tách trách nhiệm. 型号 xínghào dùng x, không sh; 核实 héshí giữ hai thanh hai rõ.",
        "Pause after 传达 to separate responsibilities. 型号 xínghào begins with x rather than sh; keep both rising tones in 核实 héshí clear.",
        "传达后停顿分责任，型号xínghào的x区别于sh；核实héshí两音节二声，确认范围完整。",
      ],
    ],
    write: [
      "sentence",
      ["同类替代仍需借用人确认。", "未知步骤应问清并注明来源。"],
    ],
    extraWriting: [
      [
        "Dịch giải thích theo vai trò, giữ trạng thái chưa chốt và câu hỏi kỹ thuật.",
        "Translate the explanation by role, preserving pending status and technical questions.",
        "按角色转述说明，保留待确认状态与技术问题。",
      ],
      "请周三五点前提交申请，但表单不保留器材，须等服务台列明编号、日期和地点的确认邮件才领取。替代型号要告知连接要求并获本人同意，不能说所有电脑兼容。具体调试由技术人员指导，带离原地点另需批准。译者负责准确保留这些安排，未知接口与按钮先记录向服务台核实，再注明补充来源，不能按别台经验编步骤，也不能靠仅供参考掩盖错误。复述若误解成必须接受替代，还要解释同意条件。边界是明确谁确认什么，不是推卸译文准确责任。",
    ],
    speak: [
      [
        "Giải thích quy trình mượn bằng vai trò và cách xử lý bước chưa biết.",
        "Explain the loan process through roles and the handling of unknown steps.",
        "按角色说明借用流程及未知步骤的处理。",
      ],
      "参加者按时交表并说明需要，服务台核库存和时段，发有编号日期地点的邮件才确认借用。提交不自动留设备，替代型号仍需本人同意，不能保证所有电脑兼容。技术人员指导调试，译者负责准确传达而不替其宣布结果。接口或按钮未知就问服务台、记录回答来源，不凭其他设备经验编写，也不在错误后加参考标签了事。带离地点还须另批，询问不是许可。最后请听者复述，检查是否把可替代听成必须接受，以边界和准确共同完成说明，并保留尚未确认事项。",
    ],
    review: [
      "Ghép mỗi hành động với người xác nhận và nêu một việc chưa được phép tự hứa.",
      "Match actions to confirming parties and name a guarantee the translator cannot invent.",
      "把行动对应确认者，并说出译者不能自行增加的保证。",
    ],
  },
  {
    title: [
      "Phê bình có cấu trúc và tiêu chuẩn chứng cứ rõ",
      "A structured critique with explicit evidence standards",
      "提出有结构且证据标准明确的评议",
    ],
    text: "下面是一份虚构学伴平台方案及课堂评议。方案提出三项主张：报名容易、练习能提高不同水平学生的口语、只需一名协调者每周半小时就能长期支持全部参与者。附件只有一次八人试用，其中六人在电脑上完成报名，两人在手机上因输入框遮挡提交按钮而中断；随后六人做了一次互相介绍，四人说体验不错，没有前后能力检查，也没有协调者实际耗时记录。小陈准备写，这个方案全是空话。安认为这样的评语没有说明标准，也抹掉了真实观察。她先按三种主张分别写需要什么依据：操作便利应看具体任务、设备和失败情况；学习提升应有与目标技能相关、条件可比的表现资料；长期人力可承受则要有任务量、响应要求和实际耗时。一次报名试用可以提供第一类线索，却不能自动包办后两类证明。\n\n安的评议先说明方案目标值得尝试，再肯定已有试用记录能够定位手机操作障碍，接着列出证据不足的位置。六人完成不等于所有设备都方便，四人喜欢不等于能力已提升；设想半小时也不等于已经测得支持所有人只要半小时。她提出先修复并重测手机操作，保留失败而不把两人从统计里删除；小范围继续练习时记录协调工作，明确参加者数量和响应时限，再设计与口语目标相符的后续检查。小林问，是否所有改进都必须做同一种大规模实验。安回答，标准要与主张范围和用途相匹配，不能要求一个按钮测试回答所有长期学习问题，也不能用按钮测试成功替代学习证据。若只说六人在指定电脑任务上完成操作，就按这个有限范围报告；若要扩大到所有水平长期有效，就承担更强的验证责任。她最后把每段写成主张、标准、现有资料、限制和下一步，使对方能逐项回应，而不是只收到赞成或否定的情绪标签。",
    vi: "Đây là phương án nền tảng học cùng hư cấu và bài đánh giá lớp. Có ba khẳng định: đăng ký dễ, luyện giúp nói ở nhiều trình độ, chỉ cần một điều phối viên nửa giờ tuần để hỗ trợ mọi người lâu dài. Tệp chỉ có một lượt thử tám người: sáu xong đăng ký trên máy tính, hai dừng trên điện thoại vì ô nhập che nút gửi. Sáu người giới thiệu cho nhau một lần, bốn thấy trải nghiệm tốt; không kiểm năng lực trước/sau, chưa ghi thời gian điều phối thật. Trần muốn viết phương án toàn lời rỗng. An cho rằng nhãn ấy thiếu tiêu chuẩn và xóa quan sát thật. Bạn chia căn cứ theo ba loại: tiện thao tác phải xem nhiệm vụ, thiết bị, chỗ thất bại; nâng học cần biểu hiện đúng kỹ năng, điều kiện so được; nhân lực dài hạn cần lượng việc, yêu cầu phản hồi và giờ thực. Một thử đăng ký cho manh mối loại đầu, không chứng minh luôn hai loại sau.\n\nAn mở bằng mục tiêu đáng thử, ghi công dữ liệu hiện giúp tìm lỗi điện thoại rồi nêu thiếu. Sáu hoàn thành không phải mọi thiết bị dễ, bốn thích không nghĩa năng lực tăng; ước nửa giờ cũng không là đo thật hỗ trợ tất cả chỉ mất nửa giờ. Đề nghị sửa/thử lại điện thoại, giữ hai thất bại trong thống kê; thử nhóm nhỏ ghi giờ điều phối, số người và hạn đáp, thiết kế kiểm nói sau hợp mục tiêu. Lâm hỏi có phải mọi sửa đổi đều cần cùng một thí nghiệm lớn. An nói tiêu chuẩn đi với phạm vi/công dụng: thử nút không trả mọi câu về học dài hạn, cũng không lấy nút chạy thay chứng cứ học. Chỉ báo sáu người trên nhiệm vụ máy tính cụ thể thì theo giới hạn ấy; muốn nói mọi trình độ lâu dài hiệu quả phải xác thực mạnh hơn. Mỗi đoạn đánh giá gồm khẳng định, tiêu chuẩn, dữ liệu, giới hạn, bước sau để bên nhận đáp từng mục, không chỉ chịu nhãn cảm xúc đồng ý hay phản đối.",
    en: "This is a fictional peer-learning platform proposal and class critique. It claims easy registration, speaking improvement across levels and sustainable support for everyone with one coordinator working half an hour weekly. The attachment reports one eight-person trial: six register on computers, while two stop on phones because an input area obscures Submit. The six exchange introductions once; four enjoy it. There is no before-and-after ability check or actual coordination-time record. Chen wants to dismiss everything as empty talk. An notes that this gives no standard and erases observations. Each claim needs a relevant basis: usability concerns tasks, devices and failures; learning improvement requires target-skill evidence under comparable conditions; sustainable staffing needs workload, response requirements and measured time. Registration testing informs the first without proving the others.\n\nAn acknowledges the goal and the trial's value in locating a phone obstacle, then identifies gaps. Six completions do not cover all devices; four positive reactions do not demonstrate improvement; a half-hour estimate is not a measured staffing result. The proposal is to fix and retest phones while retaining failures in reporting, log small-group coordination, specify participation and response times and design suitable speaking checks. Lin asks whether every improvement requires the same large experiment. An matches standards to claim and purpose: a button test neither answers all long-term learning questions nor substitutes for learning evidence. A limited claim about six completions on specified computers needs reporting at that scope; universal long-term effectiveness demands stronger validation. Each critique paragraph states claim, standard, evidence, limit and next step so the response can be specific rather than an emotional approval or rejection.",
    objectives: [
      [
        "Ghép từng loại khẳng định với loại bằng chứng thích hợp.",
        "Match each claim type to an appropriate kind of evidence.",
        "为不同类型主张匹配相应证据。",
      ],
      [
        "Viết phê bình theo khẳng định–tiêu chuẩn–dữ liệu–giới hạn–bước sau.",
        "Structure a critique through claim, standard, evidence, limit and next step.",
        "按主张、标准、资料、限制、下一步组织评议。",
      ],
    ],
    points: [
      p(
        [
          "Không một thử nghiệm trả mọi câu hỏi",
          "One test does not answer every question",
          "一种测试不回答所有问题",
        ],
        [
          "便利、提升、人力 là ba loại kết luận. Đếm hoàn thành giúp thao tác, đánh giá vui là trải nghiệm, giờ dự kiến là kế hoạch; không đổi chúng thành cùng một chứng nhận.",
          "Usability, improvement and staffing are different conclusions. Completion informs operation, enjoyment reports experience and estimated hours express a plan; they are not one interchangeable certificate.",
          "便利、提升、人力属于不同结论。完成数关乎操作，喜欢是体验，预计时间是计划，不能当作同一种证明。",
        ],
        [
          [
            "操作完成不等于能力提升已被证明。",
            "cāo zuò wán chéng bù děng yú néng lì tí shēng yǐ bèi zhèng míng",
            "hoàn thành thao tác không nghĩa nâng năng lực đã chứng minh",
            "Completing an operation does not establish ability improvement",
          ],
          [
            "预计耗时应与实际记录区分。",
            "yù jì hào shí yīng yǔ shí jì jì lù qū fēn",
            "giờ dự kiến cần tách giờ ghi thực",
            "Estimated time should be separated from observed records",
          ],
        ],
      ),
      p(
        [
          "Tiêu chuẩn có tỷ lệ với phạm vi",
          "Standards scale with scope",
          "标准与范围相称",
        ],
        [
          "Không đòi thử nút chứng minh lâu dài cũng không dùng nó để nói lâu dài. Phê bình giữ giá trị manh mối rồi nêu lỗ hổng và bước kiểm tương xứng.",
          "Do not demand lifetime learning proof from a button test or use it to claim lifetime learning. Retain the clue's value and name proportionate gaps and checks.",
          "不要求按钮测试证明长期学习，也不拿它宣布长期有效。保留线索价值，指出相称缺口和核查。",
        ],
        [
          [
            "证据标准要与主张范围相匹配。",
            "zhèng jù biāo zhǔn yào yǔ zhǔ zhāng fàn wéi xiāng pǐ pèi",
            "chuẩn chứng cứ phải khớp phạm vi khẳng định",
            "Evidence standards must match the scope of the claim",
          ],
          [
            "保留失败记录，不把不便者删去。",
            "bǎo liú shī bài jì lù bù bǎ bù biàn zhě shān qù",
            "giữ lỗi, không xóa người gặp bất tiện",
            "Retain failures instead of removing affected participants",
          ],
        ],
      ),
    ],
    vocabulary: [
      ["主张", "zhǔ zhāng", "khẳng định", "claim", "需要资料支持的判断"],
      [
        "可持续",
        "kě chí xù",
        "duy trì được",
        "sustainable",
        "能在资源范围内继续实行",
      ],
      [
        "耗时",
        "hào shí",
        "thời gian tiêu tốn",
        "time spent",
        "完成工作实际花费的时间",
      ],
      ["量化", "liàng huà", "định lượng", "quantify", "把观察记录为可比较数量"],
      ["相关", "xiāng guān", "liên quan", "relevant", "与要判断的目标相连"],
      ["条件", "tiáo jiàn", "điều kiện", "conditions", "影响比较的具体安排"],
      [
        "定位",
        "dìng wèi",
        "xác định chỗ",
        "locate",
        "找出问题所在的位置或环节",
      ],
      ["统计", "tǒng jì", "thống kê", "report counts", "按统一范围汇总记录"],
      [
        "响应",
        "xiǎng yìng",
        "đáp ứng phản hồi",
        "respond",
        "对请求在约定时间内作处理",
      ],
      ["验证", "yàn zhèng", "xác thực", "validate", "检查主张是否有相应依据"],
      [
        "相称",
        "xiāng chèn",
        "tương xứng",
        "proportionate",
        "与用途范围大小合适",
      ],
      ["匹配", "pǐ pèi", "khớp nhau", "match", "与需要或条件对应"],
      [
        "承担",
        "chéng dān",
        "chịu trách nhiệm",
        "undertake",
        "接受应完成的工作",
      ],
      ["逐项", "zhú xiàng", "từng mục", "item by item", "一项接一项地"],
      ["线索", "xiàn suǒ", "manh mối", "clue", "可引导后续核查的信息"],
      [
        "情绪标签",
        "qíng xù biāo qiān",
        "nhãn cảm xúc",
        "emotional label",
        "只表达赞否而缺少分析的概括",
      ],
    ],
    questions: [
      c(
        "附件直接包含什么？",
        [
          "八人报名试用与六人一次练习",
          "长期能力已校准结果",
          "协调工作实测半年",
          "所有设备使用成功",
        ],
        0,
        "已有资料有限但不是完全空无。",
      ),
      c(
        "四人觉得体验不错能说明什么？",
        [
          "部分参与者的体验评价",
          "所有水平能力已经提升",
          "所有人长期都满意",
          "不需要再记录操作失败",
        ],
        0,
        "体验不能直接替代能力证据。",
      ),
      {
        ...c(
          "听课文，两位手机参加者为何中断？",
          [
            "输入框遮挡提交按钮",
            "都已顺利完成",
            "没有任何网络课程",
            "协调者已测得半小时",
          ],
          0,
          "失败本身有助定位具体设备问题。",
        ),
        skill: "listening",
      },
      c(
        "长期人力主张还缺什么？",
        [
          "任务量响应要求与实际耗时",
          "文章标题更多形容词",
          "删除中断者",
          "只要有人喜欢即可",
        ],
        0,
        "人力判断需相应工作与资源资料。",
      ),
      c(
        "为什么不能要求所有改进同一大实验？",
        [
          "标准应与主张用途范围匹配",
          "任何主张都不必验证",
          "操作测试足以证明全部学习",
          "所有数据都没有价值",
        ],
        0,
        "证据责任要适配，非一刀切取消或无限加码。",
      ),
      c(
        "最完整评议结构是什么？",
        [
          "主张标准资料限制下一步",
          "只贴赞成或否定",
          "先猜设计者性格",
          "先删所有失败再宣布成功",
        ],
        0,
        "结构使对方可以具体回应。",
      ),
      t(
        "补全评议时用来判定是否达到要求的尺度名称：标___。只写汉字。",
        "准",
        "应按当前主张和用途确定，不让不同证据相互冒充。",
      ),
    ],
    sound: [
      "证据标准应与主张的范围和用途相匹配。",
      "zhèng jù biāo zhǔn yīng yǔ zhǔ zhāng de fàn wéi hé yòng tú xiāng pǐ pèi",
      [
        "Nhóm 范围 và 用途, nhấn 相匹配. 匹配 pǐpèi có p bật hơi cả hai âm, giữ rõ thanh ba rồi bốn.",
        "Group 范围 and 用途, emphasizing 相匹配. 匹配 pǐpèi has aspirated p in both syllables and third then fourth tones.",
        "范围、用途分组，突出相匹配；匹配pǐpèi两音节p送气，三声接四声，判断标准要读完整。",
      ],
    ],
    extraSound: [
      "能完成操作不等于已经证明学习提升。",
      "néng wán chéng cāo zuò bù děng yú yǐ jīng zhèng míng xué xí tí shēng",
      [
        "Ngắt sau 操作, nhấn 不等于. 操 cāo bật hơi c, khác zāo; tách thao tác và tiến bộ học.",
        "Pause after 操作 and stress 不等于. 操 cāo has aspirated c, unlike zāo; keep operation and learning change distinct.",
        "操作后停顿，突出不等于；操cāo的c送气，区别zāo，分清操作完成与学习提升两类判断。",
      ],
    ],
    write: [
      "sentence",
      ["证据标准要与主张范围匹配。", "预计耗时不能当作实际记录。"],
    ],
    extraWriting: [
      [
        "Viết phê bình ba khẳng định với tiêu chuẩn và bước kiểm tương ứng.",
        "Critique the three claims with corresponding standards and next checks.",
        "按三项主张、相应标准和后续检查写评议。",
      ],
      "方案目标值得试，八人记录也能定位手机按钮障碍，不能说全是空话。但六人电脑完成不证明各设备都方便，四人喜欢不证明不同水平口语已提升，半小时估计也不等于实测长期人力。便利应用具体任务与设备检查，学习需相关且可比表现，人力需任务量响应和实际耗时。建议保留两人失败并重测手机，小组练习记录协调工作，再作合适口语检查。标准随主张范围用途匹配，不要求按钮回答全部长期问题，也不让按钮测试冒充学习证明。每项列标准、资料、限制、下一步，便于回应。",
    ],
    speak: [
      [
        "Đưa đánh giá cân bằng bằng ba chuẩn chứng cứ, không gắn nhãn rỗng.",
        "Present a balanced critique using three evidence standards rather than an empty label.",
        "用三类证据标准作平衡评议，不只贴空话标签。",
      ],
      "我会先肯定目标和试用能定位手机问题，再按主张分证据。报名便利看设备任务和失败，学习提升看相关可比表现，长期支持看任务量和实际协调时间。现有六人完成、四人喜欢、预计半小时分别不能证明所有设备、所有水平或长期人力。应保留中断者重测，补工作记录，再设计口语检查。有限结论可按有限范围报告，扩大结论要承担更强验证，不必每个按钮都做同一种大实验。评议写清主张、标准、资料、限制和行动，让对方能回答，而不是只收到赞否情绪。",
    ],
    review: [
      "Ghép ba loại khẳng định với bằng chứng và giới hạn đúng của chúng.",
      "Match each claim with the appropriate evidence and limitation.",
      "把三类主张对应到适合的证据与限制。",
    ],
  },
  {
    title: [
      "Đọc phạm vi quy tắc thay vì chỉ ví dụ gây chú ý",
      "A policy rule versus its motivating example",
      "区分规则适用范围与引发关注的例子",
    ],
    primarySkill: "listening",
    text: "下面是虚构交流社团的一条内部活动规则。多人练习对话如需录制，应事先告知并取得所有参与者同意；拟向公开范围发布可识别个人的声音或图像，还需另行明确同意。任何人可以拒绝录制，不因此失去普通文字练习资格。规则后举例说，不要未经同意把同伴练习视频发到公开群。这个例子来自一次课堂情境，用来帮助理解选择权，不是完整列举所有情形。小陈只记住公开视频，于是认为只录声音、存在自己手机就不用问。另一位同学则走向相反结论，说既然有这条规则，所有独处时的发音录音也都被禁止。安请他们先读主句里的多人对话、事先同意、公开发布和另行几个限定，再看例子说明哪一部分，而不要让最醒目的场景替代整条文字。\n\n两人重新讨论发现，录制同意与发布同意是两个不同决定，尚未公开也不能省略多人对话的录制同意；只发过通知而没有获得回应，不能写成对方已经同意。例子用了视频和公开群，也不把主句限成只有这两种情况才适用。与此同时，主句限定多人练习对话，不能据此宣布个人独处的所有练习都被同一条禁止，其他安排应看对应规则而不是自行补写。若有人中途改变意愿，现有条文没有给出已存文件怎样处理的细则，应向负责者问清，不因为没写就任意继续使用。安把解释分为规则文本、例子、可直接推出的结论和待澄清事项，并保留普通文字练习资格这一点，避免把拒绝录制误译成被排除出学习。小林认为，理解政策目的有助解释，但不能用保护这个宽词任意增加限制，也不能只找例子没提到的缝隙缩小要求。清楚阅读既防止漏掉必须尊重的选择，也防止把有限规则扩大成未经文本支持的全面禁令。",
    vi: "Đây là quy tắc nội bộ hoạt động của câu lạc bộ giao lưu hư cấu. Muốn ghi đối thoại luyện nhiều người phải báo trước, được mọi người tham gia đồng ý; muốn công bố âm/ảnh nhận diện cá nhân ra công khai còn cần đồng ý riêng rõ ràng. Ai cũng từ chối ghi được, không mất quyền luyện chữ thường. Sau quy tắc có ví dụ đừng tự đưa video bạn tập lên nhóm công khai chưa đồng ý; ví dụ tình huống lớp giúp hiểu quyền lựa chọn, không kể hết trường hợp. Trần chỉ nhớ video công khai, tưởng chỉ thu âm lưu máy mình khỏi hỏi. Bạn khác đảo thành mọi tự ghi phát âm khi một mình đều cấm. An nhờ đọc mệnh đề chính: đối thoại nhiều người, đồng ý trước, phát công khai và riêng; rồi xem ví dụ minh họa phần nào, đừng lấy cảnh nổi nhất thay cả quy tắc.\n\nHọ thấy đồng ý thu và đồng ý phát là hai quyết định, chưa công khai không bỏ được đồng ý thu nhiều người; mới thông báo mà không đáp cũng không được ghi đã đồng ý. Ví dụ dùng video/nhóm công khai không bó chủ câu chỉ vào hai dạng ấy. Ngược lại chủ câu giới hạn nhiều người, không đủ cấm mọi luyện một mình; việc khác xem quy tắc tương ứng, không tự thêm. Nếu ai đổi ý giữa chừng, đoạn chưa có chi tiết xử lý file đã lưu thì hỏi người phụ trách, không vì chưa ghi mà tùy dùng tiếp. An chia giải thích thành văn bản, ví dụ, kết luận suy trực tiếp và điều cần hỏi, giữ quyền luyện chữ, tránh dịch từ chối thành bị loại khỏi học. Lâm nhận xét mục đích bảo vệ giúp hiểu nhưng không dùng chữ bảo vệ rộng để thêm cấm tùy ý, cũng không tìm khe ví dụ chưa nêu nhằm hẹp yêu cầu. Đọc rõ vừa giữ lựa chọn cần tôn trọng vừa tránh biến quy tắc giới hạn thành lệnh cấm toàn bộ chưa được văn bản hỗ trợ. Quyền học còn giữ là một phần nội dung cần chuyển đủ, không phải phụ chú có thể bỏ.",
    en: "This is a fictional exchange club's internal rule. Recording a multi-person practice conversation requires advance notice and every participant's consent. Public release of identifiable voices or images requires separate explicit consent. Any participant may refuse to be recorded without consequently losing eligibility for ordinary text practice. A following example warns against posting a peer's practice video to a public group without agreement. The classroom example illustrates choice, not every possible case. Chen remembers only public video and assumes audio kept privately needs no question. Another student instead concludes that all solitary pronunciation recording is prohibited. An asks them to read the main clause's multi-person scope, advance agreement, public release and separate consent before interpreting the striking example.\n\nRecording and publication are distinct decisions. Keeping material private does not remove conversation-recording consent, and notification without response cannot become agreement. Video and a public group do not exhaust the main rule's scope. Conversely, a multi-person rule cannot establish a ban on every solitary practice; other arrangements need their relevant policy rather than invented additions. The text lacks a procedure for stored files if someone changes their mind midway, so the responsible person must clarify instead of silence authorizing continued use. An separates the rule, illustration, direct implications and open questions, retaining text-practice eligibility rather than translating refusal as exclusion from learning. Lin says the protective purpose helps interpretation but cannot authorize arbitrary extra restrictions, nor can an unmentioned example become a loophole. Accurate reading protects required choice without turning a bounded rule into an unsupported total ban.",
    objectives: [
      [
        "Phân biệt phạm vi chủ câu với ví dụ không liệt kê hết.",
        "Separate the main clause's scope from a non-exhaustive example.",
        "区分主句范围与非穷尽例子。",
      ],
      [
        "Suy đúng điều kiện đồng ý, quyền còn giữ và điều cần làm rõ.",
        "Derive consent conditions and retained eligibility while identifying open details.",
        "正确推出同意条件和保留资格，并标出待澄清细节。",
      ],
    ],
    points: [
      p(
        [
          "Ví dụ dẫn vào, không thay phạm vi",
          "An example introduces rather than replaces scope",
          "例子引入而不替代范围",
        ],
        [
          "Video và nhóm công khai chỉ là một tình huống. Chủ câu gồm âm thanh hoặc hình ảnh trong hoạt động nhiều người. Đọc điều kiện trước để tránh thu hẹp theo ví dụ hoặc cấm vượt nội dung.",
          "Video/public group is one case; the clause covers voice or image in multi-person activity. Read the conditions first rather than limiting everything to the example or banning beyond the text.",
          "视频、公开群只是一场景，主句含声音或图像及多人范围。先读条件，既不只剩例子，也不禁到文本之外。",
        ],
        [
          [
            "例子没有列尽规则的适用范围。",
            "lì zi méi yǒu liè jìn guī zé de shì yòng fàn wéi",
            "ví dụ chưa kể hết phạm vi quy tắc",
            "The example does not exhaust the rule's scope",
          ],
          [
            "主句限定多人对话，不是所有独处练习。",
            "zhǔ jù xiàn dìng duō rén duì huà bù shì suǒ yǒu dú chǔ liàn xí",
            "chủ câu giới hạn đối thoại nhiều người, không mọi luyện một mình",
            "The clause concerns multi-person conversation, not every solitary exercise",
          ],
        ],
      ),
      p(
        [
          "Hai đồng ý và khoảng trống",
          "Two consents and an open detail",
          "两种同意与待问细则",
        ],
        [
          "告知、录制同意、发布同意 là ba trạng thái khác. Thiếu quy trình đổi ý thì hỏi, không tự hứa xóa hay tiếp tục dùng. Quyền luyện chữ đã rõ phải giữ.",
          "Notice, recording consent and release consent are distinct states. An absent change-of-mind procedure calls for clarification, not invented deletion or continued-use promises. Explicit text eligibility remains.",
          "告知、录制同意、发布同意是不同状态。改变意愿细则未写须问，不能自行承诺删或继续用；文字练习资格已明须保留。",
        ],
        [
          [
            "事先告知不等于已经取得同意。",
            "shì xiān gào zhī bù děng yú yǐ jīng qǔ dé tóng yì",
            "báo trước không đồng nghĩa đã có đồng ý",
            "Advance notice does not establish consent",
          ],
          [
            "拒绝录制不取消普通文字练习资格。",
            "jù jué lù zhì bù qǔ xiāo pǔ tōng wén zì liàn xí zī gé",
            "từ chối thu không hủy quyền luyện chữ thường",
            "Refusing recording does not remove ordinary text-practice eligibility",
          ],
        ],
      ),
    ],
    vocabulary: [
      ["内部", "nèi bù", "nội bộ", "internal", "某团体范围以内"],
      ["事先", "shì xiān", "trước đó", "in advance", "行动发生之前"],
      ["录制", "lù zhì", "ghi âm/hình", "record", "把声音图像保存下来"],
      ["识别", "shí bié", "nhận diện", "identify", "从信息认出具体对象"],
      ["限定", "xiàn dìng", "giới hạn", "restrict scope", "明确适用的范围条件"],
      [
        "主句",
        "zhǔ jù",
        "mệnh đề chính",
        "main clause",
        "承载主要规则内容的句子",
      ],
      ["列举", "liè jǔ", "liệt kê", "list examples", "逐项提出具体情形"],
      [
        "穷尽",
        "qióng jìn",
        "liệt hết",
        "exhaust all cases",
        "把可能情况全部包括",
      ],
      [
        "条文",
        "tiáo wén",
        "điều khoản văn bản",
        "provision",
        "写明要求的文本部分",
      ],
      [
        "细则",
        "xì zé",
        "chi tiết thi hành",
        "detailed procedure",
        "进一步说明怎样处理的内容",
      ],
      [
        "资格",
        "zī gé",
        "quyền đủ điều kiện",
        "eligibility",
        "参加特定活动的条件或权利",
      ],
      ["澄清", "chéng qīng", "làm rõ", "clarify", "说明未明或误解之处"],
      ["缝隙", "fèng xì", "kẽ hở", "loophole", "可能被用来回避要求的未提部分"],
      ["禁令", "jìn lìng", "lệnh cấm", "prohibition", "不允许某类行为的要求"],
      ["推导", "tuī dǎo", "suy ra", "derive", "从条件得出结论"],
      ["目的", "mù dì", "mục đích", "purpose", "规则希望实现的目标"],
    ],
    questions: [
      c(
        "只录多人声音但不公开，需要怎样？",
        [
          "仍事先告知并取得全体同意",
          "只要手机私存就不用问",
          "只有视频才问",
          "发一条通知自动算同意",
        ],
        0,
        "主句不只限公开视频例子。",
      ),
      c(
        "公开可识别材料另需要什么？",
        [
          "明确发布同意",
          "录制同意自动覆盖全部",
          "只要例子没说的平台就免",
          "没有回应就当批准",
        ],
        0,
        "记录与公开是不同决定。",
      ),
      {
        ...c(
          "听课文，拒绝录制者还保留什么？",
          [
            "普通文字练习资格",
            "所有练习一概被取消",
            "必须接受公开视频",
            "不得提出任何问题",
          ],
          0,
          "资格保留是明文内容，不可省略。",
        ),
        skill: "listening",
      },
      c(
        "个人独处练习能从该条推出什么？",
        [
          "不能仅凭多人规则宣布全部禁止",
          "一切自录永久违法",
          "所有其他规则都失效",
          "任何内容都可随意公开",
        ],
        0,
        "限定范围以外需对应规则，不能作反向无限许可。",
      ),
      c(
        "中途改变意愿后已存文件怎么处理？",
        [
          "文中未细说，须向负责者澄清",
          "必然可继续所有用途",
          "文中已详细规定全部删除",
          "由任何人随便猜",
        ],
        0,
        "待问细则不能被伪装成已确认。",
      ),
      c(
        "正确解释应怎样组织？",
        [
          "规则例子直接推论待澄清事项",
          "只背最醒目视频场景",
          "目的保护所以任意加禁令",
          "例子没提即所有要求不适用",
        ],
        0,
        "同时防缩小与过度扩大。",
      ),
      t(
        "补全帮助说明规则但不列尽范围的具体情况名称：示___。只写汉字。",
        "例",
        "不要让它代替主句的范围和条件。",
      ),
    ],
    sound: [
      "例子说明一个场景，不列尽规则的适用范围。",
      "lì zi shuō míng yī gè chǎng jǐng bù liè jìn guī zé de shì yòng fàn wéi",
      [
        "Nhấn 一个 và 不列尽. 适用 shìyòng có sh, 范围 fànwéi giữ n cuối; đọc rõ phạm vi không chỉ hình ảnh ví dụ.",
        "Stress 一个 and 不列尽. Keep sh in 适用 shìyòng and final n in 范围 fànwéi, preserving the broader scope.",
        "突出一个、不列尽；适用shìyòng保留sh，范围fànwéi保留n韵尾，别只记例子场景。",
      ],
    ],
    extraSound: [
      "事先告知不等于已经取得同意。",
      "shì xiān gào zhī bù děng yú yǐ jīng qǔ dé tóng yì",
      [
        "Tách 告知 và 取得同意, nhấn 不等于. 取得 qǔdé có 得 đọc dé, khác de nhẹ trong từ khác.",
        "Separate 告知 from 取得同意 and stress 不等于. 得 in 取得 qǔdé is dé rather than neutral de.",
        "告知与取得同意分组，突出不等于；取得qǔdé的得读dé，不用轻声de，状态边界清楚。",
      ],
    ],
    write: [
      "sentence",
      ["事先告知不等于已经同意。", "例子没有列尽规则适用范围。"],
    ],
    extraWriting: [
      [
        "Sửa hai cách đọc sai, giữ hai đồng ý và phần chưa có chi tiết.",
        "Correct both scope errors, retaining the two consents and unresolved procedure.",
        "修正两种范围误读，保留两类同意与待问细则。",
      ],
      "主句要求多人对话录制先告知并获全体同意，公开可识别声音图像还需另同意。视频公开群只是说明例子，不能缩成私存音频免问；但主句限多人，也不能扩大为所有独处练习都禁止。告知未回应不等于已同意，拒录仍保留文字练习资格。中途改变意愿时存档怎样处理，条文未细说，应问负责者，不自行假设继续用或已承诺删除。解释宜分文本、例子、可推结论与待澄清，目的帮助理解而不允许任意加减限制。例子促进理解，但不能成为删掉明确要求的借口。",
    ],
    speak: [
      [
        "Giải thích phạm vi và sửa hiểu nhầm của hai học viên từ chủ câu.",
        "Explain the scope and correct both learners using the main clause.",
        "从主句解释范围并纠正两位学习者。",
      ],
      "小陈只看视频例子，忽略主句包括多人声音，所以私存也要事先同意。另一人把多人规则推成所有独处录音禁止，又超出了范围。录制与公开发布需要分开同意，发通知无回应不能当成已接受；拒绝录制仍有普通文字练习资格。改变意愿后的存档细则没写要澄清，不可随意继续使用或替负责者承诺。解释要保留主句限定、例子身份、可直接推的结论和未知，既不找例子缝隙缩要求，也不拿保护目的加全面禁令。有限规则也不能自行变成对一切活动的无限许可。",
    ],
    review: [
      "Nêu hai sai lệch phạm vi, một quyền giữ và một câu phải hỏi thêm.",
      "Name both scope errors, a retained right and one question needing clarification.",
      "说出两种范围错误、一项保留资格和一个需再问的问题。",
    ],
  },
  {
    title: [
      "Cân bằng khả thi và công bằng trong phản hồi dài",
      "Balancing feasibility and fairness in an extended response",
      "在长篇回应中权衡可行性与公平",
    ],
    text: "下面是一项虚构校园口语活动的名额讨论。二十四人想参加，每周只能安排两场，每场八人，现有人手不能再增加场次。原定周一和周四晚上六点，但有八位申请者固定在晚间工作。负责人提出，谁最先在群里点报名就给谁，操作一样所以完全公平。小陈反对，说只要有人不能来，活动就应该无限加场。安认为，两种说法都绕过了需要解释的约束。先点规则对每人形式相同，却可能让不便即时看群的人反复失去机会；无限加场则没有说明谁负责、在哪借到空间以及是否有足够时间。人手有限不能自动证明任何排法都公平，追求公平也不能用一句应该更多替代资源计划。已知周六上午可以由原有志愿者接替周四班，因此可调整时段，但仍只能每周两场。\n\n安写了一份两周试行回应。她先承认一周十六个位置不足覆盖二十四人，再建议第一场保留周一，第二场在周四晚与周六上午轮换，给不同作息的人可选择的入口。报名开放两天而不是拼瞬间点击，每人一轮最多一个名额，超过容量时按事先公布的办法抽签，并保留候补；取消后及时释放位置，若临时情况特殊，应有可说明的处理而不把一次缺席直接等同恶意。她没有承诺这样就保证人人都能在想要的时间参加，因为偏好和约束仍可能冲突。试行后要看哪些群体继续落空、取消位置是否真正给到候补、协调者是否超负荷，再决定轮换怎样改。小林问，不同人获得的时段不同，是否就不公平。安回答，需要说明的是机会与限制如何被认真对待，而不只是把所有人塞进一个相同时段；同时不能为照顾个别需要而暗中取消别人已确认的位置。回应应公开取舍依据、保留已获安排和可申诉的问题，让可行性、程序一致与实际机会都能被检查，而不是用其中一个词压掉其余。",
    vi: "Đây là thảo luận suất hoạt động nói trong trường hư cấu. Hai mươi bốn muốn tham gia, mỗi tuần chỉ hai buổi, tám người mỗi buổi, nhân lực hiện không thêm được. Ban đầu thứ hai/năm sáu tối nhưng tám người cố định làm tối. Người phụ trách đề nghị ai nhấn trước trong nhóm được vì thao tác giống là hoàn toàn công bằng. Trần phản đối còn ai vắng được thì phải thêm buổi vô hạn. An nói cả hai né ràng buộc cần giải thích: quy tắc nhấn giống hình thức nhưng người không xem ngay dễ hụt lặp, thêm vô hạn chưa nói ai làm, đâu có phòng, thời gian. Ít người không tự làm mọi lịch công bằng; muốn công bằng không thay kế hoạch nguồn lực bằng câu nên thêm. Đã biết tình nguyện viên cũ có thể đổi ca thứ năm sang sáng thứ bảy, nên đổi giờ được nhưng vẫn hai buổi.\n\nAn viết phản hồi thử hai tuần: nhận mười sáu chỗ tuần không đủ hai mươi bốn, giữ thứ hai, buổi kia luân thứ năm tối/thứ bảy sáng để hợp nhiều lịch. Mở đăng ký hai ngày, không đua nhấn tức thì; mỗi vòng mỗi người tối đa một suất, quá tải bốc theo cách công bố trước, có dự bị. Ai hủy nhả kịp, tình huống bất thường cần cách giải thích, không xem một vắng là phá. Không hứa mọi người chắc được đúng giờ thích vì nhu cầu vẫn xung đột. Sau thử xem nhóm nào còn hụt, chỗ hủy thật vào người dự bị không, điều phối quá tải không rồi chỉnh luân phiên. Lâm hỏi khác giờ có phải bất công. An nói phải giải thích cơ hội/ràng buộc được xét ra sao, không nhét tất cả một giờ; cũng không âm thầm hủy chỗ ai đã chốt để ưu tiên một người. Công khai lý do đánh đổi, giữ lịch được nhận và vấn đề khiếu nại giúp kiểm khả thi, thủ tục nhất quán, cơ hội thật, không lấy một từ đè hết giá trị còn lại.",
    en: "A fictional campus speaking activity has twenty-four applicants but only two weekly sessions of eight, with no staff for more. Monday and Thursday at six conflict with eight applicants' fixed evening work. The organizer proposes first clicks in the group, calling identical operation completely fair. Chen demands unlimited sessions until nobody is excluded. An notes that both avoid constraints: immediate clicks can repeatedly disadvantage those unavailable to monitor the group, while expansion lacks staff, space and time. Limited resources do not make every allocation fair, and a demand for fairness is not a resource plan. Existing volunteers can move Thursday's shift to Saturday morning, but total sessions remain two.\n\nAn proposes a two-week pilot, acknowledging sixteen weekly places cannot cover twenty-four people. Monday stays; the other slot alternates Thursday evening and Saturday morning. A two-day application window replaces instant clicks, with one place per person per round, a preannounced draw when oversubscribed and a waitlist. Cancellations release places promptly, with explained handling of unusual circumstances rather than treating one absence as malice. Preferred times for everyone are not guaranteed. Review should identify repeatedly excluded groups, whether released places reach the waitlist and coordinator overload before adjusting rotation. Lin asks whether different times are unfair. An focuses on how opportunities and constraints are considered, not forcing identical schedules, while rejecting silently cancelling another person's confirmed place for an individual need. A response exposes trade-offs, retains confirmed arrangements and identifies appealable issues. Feasibility, procedural consistency and actual opportunity can then all be checked rather than one value erasing the others.",
    objectives: [
      [
        "Phản hồi cả ràng buộc nguồn lực và khác biệt cơ hội thực tế.",
        "Address resource constraints and differences in actual opportunity.",
        "同时回应资源约束与实际机会差异。",
      ],
      [
        "Nêu phương án có đánh đổi, giữ chỗ đã chốt và hẹn kiểm lại.",
        "Propose a trade-off, preserve confirmed places and specify review.",
        "提出有取舍方案，保留已确认位置并安排复核。",
      ],
    ],
    points: [
      p(
        [
          "Giống thủ tục chưa đủ cơ hội giống",
          "Identical procedure is not identical opportunity",
          "程序一致不等于机会相同",
        ],
        [
          "同样点击 nói cách thao tác, không đảm bảo ai cũng rảnh nhìn nhóm. Mặt khác, thêm suất cần người/phòng/giờ; xem cả hai mà không giả vờ xóa ràng buộc.",
          "Identical clicks describe operation, not availability to watch the group. More places also need staff, room and time; consider both without pretending constraints vanish.",
          "同样点击只说操作，不保证都方便看群。增名额还要人手场地时间，同时考虑两面而不假装约束消失。",
        ],
        [
          [
            "程序相同不保证参与机会相同。",
            "chéng xù xiāng tóng bù bǎo zhèng cān yù jī huì xiāng tóng",
            "thủ tục giống không bảo đảm cơ hội giống",
            "The same procedure does not guarantee equal opportunity",
          ],
          [
            "公平目标也需要可行的资源安排。",
            "gōng píng mù biāo yě xū yào kě xíng de zī yuán ān pái",
            "mục tiêu công bằng cũng cần xếp nguồn lực khả thi",
            "A fairness goal still needs feasible resource arrangements",
          ],
        ],
      ),
      p(
        [
          "Giữ quyền đã nhận và kiểm hậu quả",
          "Preserve confirmed places and review effects",
          "保留已确认安排并查后果",
        ],
        [
          "Luân giờ và cửa sổ hai ngày là thử, không bảo đảm hết bất lợi. Không tự hủy chỗ người đã nhận; cần kiểm ai còn hụt, dự bị có vào thật và nhân lực quá tải không.",
          "Rotation and a two-day window are trials, not guarantees of no disadvantage. Retain confirmed places and check exclusion, waitlist delivery and workload.",
          "轮换与两天窗口是试行，不保证无不利。已确认位置不暗中取消，复核持续落空、候补落实及人手负荷。",
        ],
        [
          [
            "不能暗中取消别人已确认的位置。",
            "bù néng àn zhōng qǔ xiāo bié rén yǐ què rèn de wèi zhì",
            "không âm thầm hủy chỗ người khác đã chốt",
            "Do not silently cancel another person's confirmed place",
          ],
          [
            "试行后检查谁仍落空，再调整。",
            "shì xíng hòu jiǎn chá shéi réng luò kōng zài tiáo zhěng",
            "sau thử kiểm ai vẫn hụt rồi chỉnh",
            "After the trial, check who remains excluded before revising",
          ],
        ],
      ),
    ],
    vocabulary: [
      ["名额", "míng é", "số suất", "places", "允许参加的人数位置"],
      ["约束", "yuē shù", "ràng buộc", "constraint", "限制可用办法的条件"],
      ["形式", "xíng shì", "hình thức", "form", "表面程序或做法"],
      ["即时", "jí shí", "ngay lúc đó", "immediate", "几乎当时就发生"],
      [
        "可行性",
        "kě xíng xìng",
        "tính khả thi",
        "feasibility",
        "在现有条件下能否实现",
      ],
      ["轮换", "lún huàn", "luân phiên", "rotate", "不同安排按次序替换"],
      ["抽签", "chōu qiān", "bốc thăm", "draw lots", "按事先规则随机决定顺序"],
      [
        "候补",
        "hòu bǔ",
        "dự bị chờ suất",
        "waitlist",
        "原位置释放后可递补的人",
      ],
      [
        "释放",
        "shì fàng",
        "nhả chỗ",
        "release",
        "把不再使用的位置交回可安排状态",
      ],
      ["恶意", "è yì", "cố ý phá", "malice", "有意伤害或破坏的动机"],
      [
        "偏好",
        "piān hào",
        "sở thích ưu tiên",
        "preference",
        "个人更愿选择的安排",
      ],
      ["负荷", "fù hè", "tải công việc", "workload", "需承担的工作或压力"],
      [
        "权衡",
        "quán héng",
        "cân nhắc đánh đổi",
        "weigh trade-offs",
        "比较不同价值代价后决定",
      ],
      ["一致", "yī zhì", "nhất quán", "consistent", "规则没有互相冲突"],
      [
        "申诉",
        "shēn sù",
        "đề nghị xem xét lại",
        "appeal",
        "对不适当处理提出复核请求",
      ],
      [
        "取舍",
        "qǔ shě",
        "đánh đổi giữ bỏ",
        "trade-off",
        "说明保留与放弃哪些目标",
      ],
    ],
    questions: [
      c(
        "每周总共有多少位置？",
        ["十六个", "二十四个已足够", "无限多个", "只有两个学生位"],
        0,
        "两场各八，总十六，约束不能靠口号消失。",
      ),
      c(
        "最先点报名规则的局限是什么？",
        [
          "不便即时看群者可能反复落空",
          "操作不同所以无人可用",
          "已保证所有作息相同",
          "能自动增加志愿者",
        ],
        0,
        "形式相同不自动等于机会公平。",
      ),
      {
        ...c(
          "听课文，第二场可怎样调整？",
          [
            "周四晚和周六上午轮换",
            "每周无限加场",
            "取消所有原安排",
            "所有场永远同一晚",
          ],
          0,
          "原志愿者可换班，总量仍两场。",
        ),
        skill: "listening",
      },
      c(
        "安怎样改变报名入口？",
        [
          "开放两天，每轮每人最多一个",
          "只拼瞬间点击",
          "允许同人占全部位置",
          "直接隐去候补规则",
        ],
        0,
        "较长窗口和单人限制是拟试办法。",
      ),
      c(
        "哪项是方案未保证的？",
        [
          "人人都在最想要时段参加",
          "总场次仍两场",
          "要保留候补",
          "试行后查看负荷",
        ],
        0,
        "约束偏好可能冲突，不作完美保证。",
      ),
      c(
        "公平照顾个别需要时仍不能怎样？",
        [
          "暗中取消别人已确认位置",
          "公开说明取舍",
          "核查持续落空群体",
          "处理可说明的特殊情况",
        ],
        0,
        "不将一个人的需要变成无告知夺走他人安排。",
      ),
      t(
        "补全同时比较不同价值与代价的思考过程名称：权___。只写汉字。",
        "衡",
        "回应要让取舍可检查，而不只选一个口号。",
      ),
    ],
    sound: [
      "可行性和公平要分别说明，再一起权衡。",
      "kě xíng xìng hé gōng píng yào fēn bié shuō míng zài yī qǐ quán héng",
      [
        "Tách hai tiêu chí rồi nối tại 一起权衡. 可行性 kěxíngxìng có hai âm xíng/xìng khác thanh; đừng lược một âm.",
        "State the two criteria before joining them at 一起权衡. Keep both xíng and xìng, with distinct tones, in 可行性 kěxíngxìng.",
        "两种标准先分说，再到一起权衡；可行性kěxíngxìng的xíng、xìng声调不同，两个音节都读全。",
      ],
    ],
    extraSound: [
      "程序相同不保证每个人的参与机会相同。",
      "chéng xù xiāng tóng bù bǎo zhèng měi gè rén de cān yù jī huì xiāng tóng",
      [
        "Nhấn 程序 và 参与机会, ngắt trước 不保证. 参与 cānyù có c bật hơi, khác zānyù.",
        "Contrast 程序 with 参与机会 and pause before 不保证. 参 in 参与 cānyù has aspirated c, not z.",
        "程序与参与机会对比，不保证前停顿；参与cānyù的c送气，别读zānyù，保留程序与机会的区别。",
      ],
    ],
    write: [
      "sentence",
      ["程序相同不保证机会相同。", "不能暗中取消已确认的位置。"],
    ],
    extraWriting: [
      [
        "Viết phản hồi dài nêu ràng buộc, phương án công bằng và điều cần đánh giá lại.",
        "Write an extended response covering constraints, fairer options and review needs.",
        "写长篇回应说明约束、公平安排及复核需要。",
      ],
      "每周两场各八，仅十六位不能同时覆盖二十四人，现有人手也不能无限扩。先点规则形式相同，却不照顾八位晚间工作者和不便看群的人。可先试两周，保留周一，另一场轮换周四晚与周六上午；两天申请窗，每轮一人一位，超额按公布规则抽签并候补，取消及时释放，特殊情况可说明，不凭一次缺席定恶意。不能保证每人最想要时间，也不能暗中取消他人已确认位。之后查持续落空群体、候补落实与协调负荷，再调整。公平、可行、程序和真实机会都要给出取舍依据。",
    ],
    speak: [
      [
        "Trình bày phản hồi cân bằng, không hứa hoàn hảo hay bỏ quyền đã chốt.",
        "Present a balanced response without promising perfection or removing confirmed places.",
        "作平衡回应，不保证完美也不取消已确认安排。",
      ],
      "我先承认二十四人和十六位的差距，以及两场人手限制。先点虽然同程序，却可能让晚间工作和不能即时看群者持续落空；无限加场也没有资源依据。建议两周轮换周四晚与周六早，开放两天申请，一轮每人一位，超额按明确办法抽签候补，取消后释放。不同安排不自动不公平，但应说明机会和约束，不能为一人暗取消别人确认位。试后查落空群体、候补是否落实和协调负荷，不把有限试行说成人人都满意的保证，也不把一次缺席都判恶意，并保留复核出口。",
    ],
    review: [
      "Nhớ một ràng buộc, một bất lợi, một quyền giữ và một chỉ số xem lại.",
      "Recall a constraint, a disadvantage, a retained entitlement and a review check.",
      "回想一项约束、不利、保留安排和复核指标。",
    ],
  },
  {
    title: [
      "Tổng hợp ghi chú nguồn thành đề xuất quyết định ngắn",
      "A concise decision brief from source notes",
      "综合来源笔记写简明决策说明",
    ],
    text: "下面是虚构校园导览小册子的三份来源笔记。来源甲，活动要求：下周五九点迎新，周四五点前需要有可发放的中英双语路线说明，主体不超过两页。来源乙，自愿试走的十二名新生反馈：八人愿在手机看地图，两人手机网络不稳定，两人当天没带手机；这不是全体新生调查，也没有测试电子页面实际可用性。来源丙，印刷处回复：可印五十份，最早周四四点交付，但前提是周三中午前收到两种语言都校对完的最终文件；晚交则要到下周一。小组目前只有未校对草稿，没有确认印刷档期，也未实际测试电子页。安最初写简报说，所有新生都能用电子版，印刷已经安排妥当。小林请她逐句标来源，发现第一个全体结论超出十二人的记录，第二个把有前提的可交付写成已落实。\n\n安改成先说明决策问题：在迎新期限内，怎样提供不用依赖每人实时网络的路线资料，同时保留后续修正入口。她建议以五十份纸本作为现场补充，并提供电子版，但两者都需校对；若周三中午前不能定稿，就不能继续把周四印刷当作可兑现承诺，须及时向活动负责者提出替代办法。简报中把甲的硬期限、乙的有限需求线索和丙的条件窗口分别列出，不让一个来源替另一个确认。她还写明由两位语言校对者周三十点前回复，排版者随后检查两页完整，再向印刷处确认；电子页由另一人测试常见手机和离线保存，未测前不说人人能用。小林认为，简明不是删掉所有不确定性，而是让读者迅速知道建议、依据、条件、责任人和下一次决定的时间。最终安把正文控制为一段，详细来源放在旁边供查阅，并把草稿未校对、档期待确认、电子可用性未测三项保留为待办。这样说明可以推动下一步，却没有把希望发生的结果提前写成事实。",
    vi: "Đây là ba ghi chú nguồn làm tập hướng dẫn trường hư cấu. A, yêu cầu sự kiện: đón mới thứ sáu tuần tới chín giờ, trước năm chiều thứ năm phải có chỉ tuyến Trung–Anh phát được, thân không quá hai trang. B, mười hai tân sinh viên tự nguyện đi thử: tám muốn xem bản đồ điện thoại, hai mạng không ổn, hai hôm đó không cầm máy; chưa là khảo sát mọi người, chưa thử trang điện tử thật. C, bộ phận in: có thể in năm mươi, sớm nhất bốn chiều thứ năm nếu trước trưa thứ tư nhận tệp cuối đã so cả hai ngôn ngữ; muộn thì thứ hai tuần sau. Nhóm hiện chỉ nháp chưa so, chưa chốt lịch in hay kiểm trang. An ghi mọi tân sinh viên dùng điện tử được, in đã lo xong. Lâm nhờ gắn nguồn từng câu, thấy toàn thể vượt mẫu mười hai, khả năng có điều kiện bị đổi thành đã làm.\n\nAn sửa mở bằng câu hỏi quyết định: trước hạn đón mới cung cấp tuyến không phụ thuộc mạng tức thì từng người, vẫn có cách sửa sau. Đề nghị năm mươi bản giấy bổ sung tại chỗ kèm điện tử, cả hai cần so; chưa chốt trưa thứ tư không hứa in thứ năm, phải báo người phụ trách kịp tìm cách khác. Tóm tắt tách hạn cứng A, manh mối nhu cầu giới hạn B và cửa sổ điều kiện C, không dùng nguồn này xác nhận nguồn kia. Hai người so ngôn ngữ phản hồi trước mười giờ thứ tư, người dàn kiểm đủ hai trang rồi chốt với nơi in. Người khác thử trang trên máy phổ biến và lưu ngoại tuyến, chưa thử không bảo ai cũng dùng. Ngắn gọn không là xóa bất định, mà để biết ngay đề xuất, căn cứ, điều kiện, người phụ trách và lúc quyết tiếp. An giữ thân một đoạn, đặt nguồn chi tiết cạnh để tra, lưu ba việc cần làm: so nháp, chốt in, kiểm điện tử. Nhờ vậy đẩy việc tiếp mà không lấy kết quả mong muốn làm sự thật đã xảy ra.",
    en: "Three fictional source notes concern a campus guide. A sets the event requirement: orientation at nine next Friday, with a distributable bilingual Chinese-English route guide by five Thursday, at most two main pages. B records twelve volunteer new students: eight want phone maps, two have unstable connections and two brought no phone. This is not a survey of all new students and does not test an actual page. C offers fifty printed copies by four Thursday, conditional on receiving a fully proofread bilingual final file before noon Wednesday; later delivery means next Monday. The group has an unproofread draft, no confirmed print slot and no tested digital page. An initially claims universal digital access and settled printing. Source checks reveal that the first exceeds twelve observations and the second turns a conditional offer into completion.\n\nThe decision becomes how to meet orientation without relying on everyone's live connection while retaining an update route. An proposes fifty paper supplements and a digital version, both proofread. Missing Wednesday noon means Thursday printing cannot remain a promise; alternatives must go promptly to the organizer. The brief distinguishes A's deadline, B's bounded needs and C's production window. Two proofreaders respond by ten Wednesday, layout checks both pages, then printing is confirmed. Another person tests common phones and offline saving before universal-access claims. Concision preserves recommendation, evidence, conditions, responsibility and the next decision time rather than deleting uncertainty. An produces one paragraph with detailed notes alongside, retaining unproofread text, unconfirmed printing and untested digital access as actions. It advances work without reporting hoped-for outcomes as facts.",
    objectives: [
      [
        "Gán hạn, nhu cầu và điều kiện giao hàng về đúng nguồn.",
        "Attribute deadlines, needs and delivery conditions to the correct sources.",
        "把期限、需求与交付条件对应到正确来源。",
      ],
      [
        "Viết đề xuất ngắn giữ căn cứ, người phụ trách và việc chưa xác nhận.",
        "Write a concise recommendation preserving evidence, ownership and pending matters.",
        "简明建议保留依据、责任人与待确认事项。",
      ],
    ],
    points: [
      p(
        [
          "Nguồn nào trả câu hỏi nào",
          "Which source answers which question?",
          "哪份来源回答哪种问题",
        ],
        [
          "甲 cho hạn, 乙 mô tả mười hai người, 丙 cho khả năng có điều kiện. Không ghép thành đã đặt in hay tất cả vào điện tử, vì trạng thái chưa được nguồn nào xác nhận.",
          "A supplies a deadline, B describes twelve people and C makes a conditional offer. Combining them does not establish confirmed printing or universal digital access.",
          "甲给期限，乙说十二人，丙给条件报价。合起来不等于已落实印刷或全员电子可用，因为来源都没确认这些状态。",
        ],
        [
          [
            "交付时间有条件，不能写成已经落实。",
            "jiāo fù shí jiān yǒu tiáo jiàn bù néng xiě chéng yǐ jīng luò shí",
            "giờ giao có điều kiện, không viết thành đã chốt",
            "Conditional delivery cannot be written as already secured",
          ],
          [
            "十二人的偏好不代表全体可用性。",
            "shí èr rén de piān hào bù dài biǎo quán tǐ kě yòng xìng",
            "sở thích mười hai người không chứng mọi người dùng được",
            "Twelve people's preferences do not establish access for everyone",
          ],
        ],
      ),
      p(
        [
          "Ngắn nhưng không giấu điều kiện",
          "Concise without hiding conditions",
          "简明但不隐藏条件",
        ],
        [
          "Một đoạn vẫn nêu ai làm, đến lúc nào, thiếu gì thì đổi quyết định. Chi tiết để cạnh tra, không xóa ba việc còn phải làm chỉ để văn tự tin hơn.",
          "One paragraph can still name who acts, by when and what missing condition changes the decision. Keep detailed references alongside rather than erase pending work for confidence.",
          "一段也能说谁做、何时前做、缺什么就改决定。细节旁附可查，不能为语气肯定删三项待办。",
        ],
        [
          [
            "简报应保留责任人和待确认事项。",
            "jiǎn bào yīng bǎo liú zé rèn rén hé dài què rèn shì xiàng",
            "bản tóm tắt cần giữ người phụ trách và điều chờ",
            "A brief should retain responsible parties and pending items",
          ],
          [
            "没能按时定稿，就要及时提出替代。",
            "méi néng àn shí dìng gǎo jiù yào jí shí tí chū tì dài",
            "không chốt đúng hạn phải kịp đề nghị thay",
            "Missing finalization requires timely alternatives",
          ],
        ],
      ),
    ],
    vocabulary: [
      ["简报", "jiǎn bào", "bản báo ngắn", "brief", "集中说明决策要点的短文"],
      ["交付", "jiāo fù", "giao sản phẩm", "deliver", "把完成材料交给使用方"],
      ["校对", "jiào duì", "soát bản", "proofread", "对照检查语言和文字错误"],
      ["定稿", "dìng gǎo", "chốt bản cuối", "finalize", "确认可交付的最终文本"],
      [
        "窗口",
        "chuāng kǒu",
        "khung cơ hội thời gian",
        "time window",
        "可实现某安排的有限时段",
      ],
      ["兑现", "duì xiàn", "thực hiện lời hứa", "fulfil", "让承诺成为实际结果"],
      ["线索", "xiàn suǒ", "manh mối", "clue", "支持进一步判断的信息"],
      [
        "可用性",
        "kě yòng xìng",
        "khả năng dùng được",
        "usability or access",
        "在实际设备条件下能否使用",
      ],
      ["常见", "cháng jiàn", "thường gặp", "common", "经常出现的种类"],
      ["离线", "lí xiàn", "ngoại tuyến", "offline", "不依赖当前网络连接"],
      [
        "责任人",
        "zé rèn rén",
        "người phụ trách",
        "responsible person",
        "承担某项具体行动的人",
      ],
      [
        "待办",
        "dài bàn",
        "việc còn phải làm",
        "pending action",
        "尚未完成而需处理的事项",
      ],
      [
        "供查阅",
        "gōng chá yuè",
        "để tra cứu",
        "for reference checking",
        "让读者可以查看原资料",
      ],
      [
        "落实",
        "luò shí",
        "đã xác nhận thành việc",
        "secure or implement",
        "从可能安排变成明确可执行状态",
      ],
      [
        "硬期限",
        "yìng qī xiàn",
        "hạn cứng",
        "fixed deadline",
        "当前不能自行改变的时间要求",
      ],
      ["依据", "yī jù", "căn cứ", "basis", "支持建议或判断的资料"],
    ],
    questions: [
      c(
        "来源甲的交付要求是什么？",
        [
          "周四五点前有双语路线说明",
          "下周一以后才需要",
          "所有人必须只用手机",
          "印刷已经确认完毕",
        ],
        0,
        "活动需求不是印刷可行性证明。",
      ),
      c(
        "十二人试走记录能支持什么？",
        [
          "有限人群中的设备与偏好线索",
          "所有新生都能用电子版",
          "电子页已实测成功",
          "全校手机网络都稳定",
        ],
        0,
        "群体限制和未测可用性不能删去。",
      ),
      {
        ...c(
          "听课文，印刷周四交付的前提是什么？",
          [
            "周三中午前收到校对完最终文件",
            "周五才交草稿即可",
            "只要希望就自动保留",
            "无须两种语言完成",
          ],
          0,
          "条件窗口决定能否承诺时间。",
        ),
        skill: "listening",
      },
      c(
        "两位语言校对者计划何时前回复？",
        ["周三十点前", "周四五点后", "周日以后", "没有任何责任时间"],
        0,
        "十点给排版与中午交付留后续操作。",
      ),
      c(
        "周三中午不能定稿时应怎样？",
        [
          "及时向活动负责者提出替代",
          "仍保证周四印刷",
          "写成所有资料都完成",
          "把未来当作已发生",
        ],
        0,
        "需要改变承诺，不可隐去未满足条件。",
      ),
      c(
        "简明说明应保留什么？",
        [
          "建议依据条件责任人和再决定时间",
          "只留肯定口号",
          "删所有待办以显得顺畅",
          "让一份来源确认另一份未说的事",
        ],
        0,
        "精简结构而不删决定所需限制。",
      ),
      t(
        "补全编辑完成、可按要求交付的最终文本名称：定___。只写汉字。",
        "稿",
        "目前只有未校对草稿，尚未达到这个状态。",
      ),
    ],
    sound: [
      "交付时间有条件，不能写成印刷已经落实。",
      "jiāo fù shí jiān yǒu tiáo jiàn bù néng xiě chéng yìn shuā yǐ jīng luò shí",
      [
        "Ngắt trước 不能, nhấn 有条件 và 已经. 印刷 yìnshuā giữ n rồi sh, khác yīngshuā.",
        "Pause before 不能, contrasting 有条件 with 已经. 印刷 yìnshuā uses final n followed by sh rather than ng.",
        "不能前停顿，对比有条件、已经；印刷yìnshuā保留n再接sh，不读yīngshuā，状态区别完整。",
      ],
    ],
    extraSound: [
      "简报保留依据、责任人和待确认事项。",
      "jiǎn bào bǎo liú yī jù zé rèn rén hé dài què rèn shì xiàng",
      [
        "Chia ba mục 依据、责任人、待确认事项, giữ dài ngắn tự nhiên. 责任 zérèn phân biệt z và r, nhấn 待.",
        "Group the three items naturally. Distinguish z and r in 责任 zérèn and stress 待 to preserve pending status.",
        "依据、责任人、待确认事项分三组；责任zérèn分清z、r，突出待，别把待确认读成已确认。",
      ],
    ],
    write: [
      "sentence",
      ["交付有条件，档期仍待确认。", "简报应保留依据和责任人。"],
    ],
    extraWriting: [
      [
        "Viết một đoạn đề xuất quyết định từ ba nguồn, giữ việc chưa làm.",
        "Write a one-paragraph decision brief from all three sources, retaining pending work.",
        "综合三来源写一段决策说明，并保留未完成事项。",
      ],
      "迎新周五九点，路线说明周四五点前要可发。十二人反馈仅提示部分无稳定手机网络，建议纸本五十份补充电子版，但可用性仍待测。印刷周四四点交付须周三中午前有双语校对完文件，现在草稿与档期均未确认。两位校对者周三十点回复，排版检查两页后再确认印刷；另一人测手机与离线。中午不能定稿就及时向活动者提替代，不再保证周四。详细来源旁附，三项待办是校对、档期、电子测试，不把希望写成已实现，也不把十二人偏好扩大成全体能力。",
    ],
    speak: [
      [
        "Trình bày đề xuất ngắn, gán nguồn, người làm và điểm đổi quyết định.",
        "Present a brief recommendation with sources, ownership and the decision-change point.",
        "简明建议说明来源、责任人和改变决定的节点。",
      ],
      "甲规定周四五点前材料可发，乙十二人只给有限设备需求线索，丙周四交付须周三中午前拿到校对完文件。当前只有草稿，不能说全员电子可用或印刷已落实。建议五十纸本加电子，双语校对者十点回复、排版查两页，再确认档期，另一人测手机和离线。若中午未定稿，要向活动负责者提替代，不能保留不可能承诺。简报可一段，仍要有依据、条件、责任与下次决定时间，细资料旁附。这样能推动行动而不把计划或愿望写成事实，也让读者知道还缺哪些确认。",
    ],
    review: [
      "Gắn ba nguồn với ba loại thông tin rồi nêu một điều kiện đổi phương án.",
      "Match sources to information types and name a condition that changes the plan.",
      "对应三来源与信息类型，再说一项需改变方案的条件。",
    ],
  },
];

export const chineseLevel6ExpansionLessons = drafts.map((draft, index) =>
  buildChineseCandidate(6, index + 11, draft),
);
