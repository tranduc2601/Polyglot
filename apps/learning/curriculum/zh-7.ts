import type { Course } from "../../../packages/contracts/index.js";
import type { ContentLesson } from "../content-types.js";

type Tri = [string, string, string];
type Example = [string, string, string, string];
type Word = [string, string, string, string, string];
type Productive = { prompt: Tri; model: string; rubric: Tri[] };
type Definition = {
  title: Tri;
  paragraphs: Tri[];
  explanation: Tri;
  objectives: Tri[];
  points: { title: Tri; explanation: Tri; examples: Example[] }[];
  vocabulary: Word[];
  questions: [string, string[], number, string][];
  typing: [string, string, string];
  pronunciation: Word[];
  writing: Productive;
  speaking: Productive;
  review: Tri[];
};
const l = ([vi, en, zh]: Tri) => ({ vi, en, zh });
const definitions: Definition[] = [
  {
    title: [
      "Quầy báo cũ và thước đo mới",
      "An old kiosk and a new measure",
      "旧报刊亭与新的衡量尺度",
    ],
    paragraphs: [
      [
        "城南旧报刊亭停业后，社区讨论把它改成数字导览点，还是保留面对面问询。材料为虚构，人物数字用于语言练习。争议不在新设备是否先进，而在两种服务各解决什么问题，以及现有记录能支持多广的判断。先明确评价对象，避免把新旧之争当成服务成败。",
        "Sau khi quầy báo cũ phía nam đóng, cộng đồng bàn điểm hướng dẫn số hay giữ hỏi trực tiếp. Tài liệu giả định, người/số để luyện ngôn ngữ. Tranh cãi không ở thiết bị tiên tiến không, mà từng dịch vụ giải gì và hồ sơ hỗ trợ nhận định rộng đến đâu. Cần rõ đối tượng đánh giá trước, tránh nhầm tranh mới/cũ với dịch vụ thành/bại.",
        "After the southern kiosk closed, the community debated a digital information point or face-to-face inquiries. The materials are fictional, with people and figures for language practice. The dispute concerns problems solved and the reach of the records, not whether new equipment is advanced. Clarifying the object of evaluation prevents an old-versus-new dispute from being mistaken for success versus failure.",
      ],
      [
        "来源甲是负责人林澄的试用报告：两个周末里，屏幕被启动四百次，多数用于查路线。她认为导览点有吸引力，并可能减少重复解释的时间。但每次启动均算一次使用，报告未区分重复操作，也未追踪查询后是否到达目的地。林澄建议延长试用，没有提出立即取消人工问询。",
        "Nguồn Giáp là báo cáo dùng thử của Lâm Trừng: hai cuối tuần bật màn hình bốn trăm lần, phần lớn tra đường. Cô thấy sức hút và khả năng giảm giải thích lặp. Mỗi lần bật tính một lượt, chưa tách thao tác lặp hay theo kết quả tới nơi. Cô đề nghị kéo thử, không bỏ hỏi người ngay.",
        "Source A is Lin Cheng’s trial report: four hundred screen activations over two weekends, mostly for routes. She sees interest and possible savings in repeated explanations. Yet each activation counts as a use, with neither repeated actions distinguished nor arrival at destinations tracked. She proposes extending the trial, not immediately removing human inquiries.",
      ],
      [
        "来源乙是志愿者周岳的值班记录：老人三次点击同一路线，仍来问路；游客会操作，却不懂街区简称。他认可屏幕处理简单查询，但提醒点击量未必等于理解程度。周岳也承认，自己的记录偏向求助者，不能据此断言多数人都遇到困难。这项限定是评估记录的重要线索。",
        "Nguồn Ất là nhật ký Chu Nhạc: người lớn tuổi bấm cùng tuyến ba lần vẫn hỏi; khách biết thao tác nhưng không hiểu viết tắt. Anh nhận màn hình xử lý hỏi đơn giản nhưng lượt bấm chưa hẳn hiểu. Nhật ký thiên người cầu giúp, không chứng minh đa số khó; tự giới hạn là dấu hiệu quan trọng xét độ tin hồ sơ.",
        "Source B is Zhou Yue’s log: an older person clicked a route three times and still asked; a visitor could operate it but misunderstood abbreviations. He accepts simple queries while distinguishing clicks from understanding. His log favors help-seekers and cannot establish that most people struggled. That self-limitation is an important clue to the record’s credibility.",
      ],
      [
        "两份材料看似乐观与谨慎，实际照见不同部分：甲记录操作量，乙记录操作后的求助。把前者当全面成功，或把后者当设备无效，都越过了证据边界。综合不应只说“各有道理”，而要保留各自回答的问题，再指出两种观察之间尚未建立的联系。",
        "Hai nguồn có vẻ lạc quan/thận trọng nhưng soi phần khác: thao tác và cầu giúp sau đó. Coi đầu thành công toàn diện hay sau thiết bị vô hiệu đều vượt bằng chứng. Tổng hợp không chỉ ai cũng có lý, mà giữ câu mỗi bên trả và chỉ liên hệ chưa lập giữa hai quan sát.",
        "The seemingly optimistic and cautious sources show different parts: activity and subsequent help. Treating one as complete success or the other as failure exceeds evidence. Synthesis should not merely say both have a point; it preserves their questions and identifies the relationship still unestablished between their observations.",
      ],
      [
        "下一轮可保留问询窗口，询问使用者是否找到信息，记录人工补充了什么解释。这不是要证明人永远不可替代，而是辨认适合自动完成的任务。调查还应覆盖未主动求助者；否则，只扩大周岳同类记录，并不会修正选择性观察的局限。不同对象的反馈应分开报告，而不混成一个好看的总数。",
        "Vòng sau có thể giữ cửa hỏi, hỏi người tìm được thông tin không và ghi giải thích người bổ sung. Không chứng minh người mãi không thay, mà nhận việc tự động phù hợp. Cần cả người không chủ động hỏi; phình nhật ký cùng loại không sửa quan sát chọn lọc. Phản hồi nhóm nên riêng, không trộn số đẹp.",
        "The next round could retain inquiries, ask users whether they found information and record human explanations. This distinguishes tasks suited to automation, not permanent human irreplaceability. Include people who did not seek help: enlarging the same selective log will not correct it. Report groups separately rather than merging them into an attractive total.",
      ],
      [
        "经费若只够一种固定安排，就应公开取舍。减少人手可能省时，也可能把理解困难转嫁给使用者；保留旧做法同样有成本。与其将分歧归为“创新”与“守旧”，不如说明优先保障的，是查询速度、理解效果，还是需要帮助者的可达性。选择标准本身就包含价值判断。",
        "Tiền chỉ đủ một bố trí thì công khai đánh đổi. Bớt người có thể tiết kiệm giờ hoặc chuyển khó hiểu sang người dùng; giữ cũ cũng có giá. Thay gán đổi mới/bảo thủ, nêu ưu tiên tốc độ, hiểu hay tiếp cận người cần giúp. Chọn chuẩn đã chứa phán đoán giá trị.",
        "If only one permanent arrangement can be funded, disclose the trade-off. Less staffing may save time or transfer understanding burdens; old practices also cost resources. Rather than innovation versus conservatism, identify the priority: speed, understanding or access for help-seekers. Choosing a criterion already involves values.",
      ],
      [
        "“先进”指设备更新，还是服务回应不同处境？没有标准时，它会把价值选择伪装成技术事实。公开说明可以肯定试用的可能性，却须区分观察与推断：启动量记录操作活动，理解效果尚待调查。限定并未否定创新，而是阻止醒目数字替代整个服务评价。",
        "Tiên tiến là máy mới hay dịch vụ đáp hoàn cảnh khác? Thiếu chuẩn, nó ngụy chọn giá trị thành sự thật kỹ thuật. Có thể nhận triển vọng nhưng tách quan sát/suy luận: số bật ghi lại thao tác, hiểu còn khảo sát. Giới hạn không phủ đổi mới mà chặn số nổi thay toàn đánh giá.",
        "Does advanced mean updated equipment or responsiveness to differing circumstances? Without criteria it disguises values as technical facts. Welcome the trial, but separate observation and inference: activations record activity; understanding remains to be investigated. Qualification does not reject innovation; it stops a striking number replacing evaluation.",
      ],
      [
        "因此，可延长试用，保留有限问询时段，在约定日期共同复查。是否扩大服务，应取决于实际问题是否解决，而非形式多么新颖。社区未必一致同意，但每个人能看清论据、代价和未满足的条件。可信结论使行动可行，也为日后修正留依据，而不是把暂时安排默认为永久承诺。",
        "Vì vậy có thể kéo thử, giữ giờ hỏi hạn chế và cùng xem ngày hẹn. Mở tùy vấn đề thật giải, không vẻ mới. Có thể chưa đồng thuận nhưng thấy luận cứ, giá, điều kiện chưa đạt. Kết tin cậy cho hành động và căn cứ sửa, không mặc bố trí tạm thành hứa vĩnh viễn.",
        "Extend the trial, retain limited inquiry hours and review on an agreed date. Expansion depends on problems solved, not novelty. Unanimity is not assured, but reasons, costs and unmet conditions become visible. A credible conclusion enables action and preserves grounds for revision rather than silently making a temporary arrangement a permanent promise.",
      ],
    ],
    explanation: [
      "Giới hạn suy luận theo phép đo và mẫu quan sát; cấu trúc 与其…不如… đổi khung đối lập sang lựa chọn có căn cứ.",
      "Bound an inference by its measure and sample; 与其…不如… reframes a false opposition as a reasoned choice.",
      "按指标与观察对象限定推论；用“与其……不如……”将虚假的对立改写为有据的选择。",
    ],
    objectives: [
      [
        "Tổng hợp hai hồ sơ khác loại mà không làm một bên thành toàn cảnh.",
        "Synthesize unlike records without treating either as the whole picture.",
        "综合不同记录，不把任何一种视为全貌。",
      ],
      [
        "Nêu tiêu chí và giá phải trả trong đề nghị.",
        "State a criterion and cost within a recommendation.",
        "在建议中写明标准与代价。",
      ],
    ],
    points: [
      {
        title: [
          "Chưa hẳn và giới hạn chứng minh",
          "未必 and evidential limits",
          "“未必”与证明边界",
        ],
        explanation: [
          "未必 bác tính tất yếu, không nói hoàn toàn sai; nêu chỉ số đo gì trước khi nói nó chứng minh kết quả rộng.",
          "未必 denies necessity, not all truth; specify what a measure captures before claiming a broader result.",
          "“未必”否定必然性，并不否定全部真实性；先说明指标衡量什么，再判断它能支持多广的结论。",
        ],
        examples: [
          [
            "点击次数未必反映理解程度。",
            "Diǎnjī cìshù wèibì fǎnyìng lǐjiě chéngdù.",
            "Lượt bấm chưa hẳn phản ánh mức hiểu.",
            "Click counts do not necessarily reflect understanding.",
          ],
          [
            "求助记录不能代表所有使用者。",
            "Qiúzhù jìlù bù néng dàibiǎo suǒyǒu shǐyòngzhě.",
            "Hồ sơ cầu giúp không đại diện mọi người dùng.",
            "Help requests cannot represent every user.",
          ],
        ],
      },
      {
        title: [
          "Đổi khung bằng 与其…不如…",
          "Reframing with 与其…不如…",
          "用“与其……不如……”重设讨论",
        ],
        explanation: [
          "Hai vế là lựa chọn cách nghĩ/làm; vế sau đề xuất tốt hơn theo lý do đã nêu, không chỉ khẩu hiệu đẹp.",
          "The clauses compare approaches; the second offers a better one on stated grounds rather than a prettier slogan.",
          "两部分比较思考或行动方式；后者应依据已说明的理由提出更恰当的做法，而非换一个漂亮口号。",
        ],
        examples: [
          [
            "与其争论新旧，不如说明取舍。",
            "Yǔqí zhēnglùn xīnjiù, bùrú shuōmíng qǔshě.",
            "Thay cãi mới/cũ, nên nêu đánh đổi.",
            "Rather than argue about old and new, explain the trade-off.",
          ],
          [
            "与其扩大同类记录，不如补充不同对象。",
            "Yǔqí kuòdà tónglèi jìlù, bùrú bǔchōng bùtóng duìxiàng.",
            "Thay phình ghi chép cùng loại, bổ sung đối tượng khác.",
            "Rather than enlarge the same records, include different groups.",
          ],
        ],
      },
    ],
    vocabulary: [
      [
        "衡量",
        "héngliáng",
        "đánh giá bằng thước đo",
        "measure or assess",
        "按尺度判断",
      ],
      ["论据", "lùnjù", "luận cứ", "grounds for an argument", "支持判断的根据"],
      [
        "追踪",
        "zhuīzōng",
        "theo dõi tiếp",
        "follow an outcome",
        "持续观察后续情况",
      ],
      ["局限", "júxiàn", "giới hạn", "a limitation", "适用范围的限制"],
      ["求助", "qiúzhù", "xin hỗ trợ", "seek help", "请求帮助"],
      ["覆盖", "fùgài", "bao phủ", "include relevant groups", "包含相关对象"],
      [
        "取舍",
        "qǔshě",
        "đánh đổi lựa chọn",
        "a reasoned trade-off",
        "有所选择与放弃",
      ],
      [
        "转嫁",
        "zhuǎnjià",
        "chuyển gánh nặng",
        "shift a burden to another",
        "把负担移给别人",
      ],
      [
        "可达性",
        "kědáxìng",
        "khả năng tiếp cận",
        "accessibility",
        "能够接触并使用的程度",
      ],
      [
        "伪装",
        "wěizhuāng",
        "ngụy trang",
        "disguise as something else",
        "掩盖本来性质",
      ],
      ["醒目", "xǐngmù", "nổi bật", "striking or noticeable", "容易引起注意"],
      [
        "新颖",
        "xīnyǐng",
        "mới lạ",
        "novel in appearance or idea",
        "形式或想法新鲜",
      ],
    ],
    questions: [
      [
        "林澄的报告直接记录了什么？",
        ["每次启动的操作量", "每个人最终是否顺利到达", "所有居民的理解程度"],
        0,
        "记录单位是启动，不是独立使用者或理解结果。",
      ],
      [
        "周岳主动承认哪种局限？",
        ["屏幕从未处理查询", "他的记录偏向主动求助者", "老人代表全部使用者"],
        1,
        "他不能用求助者的记录推出多数人的情况。",
      ],
      [
        "两份材料最合适的综合是什么？",
        [
          "操作多已证明全面成功",
          "求助者出现已证明设备无效",
          "两种记录回答不同问题，需要连接起来调查",
        ],
        2,
        "综合保留各自范围，并补足记录之间的缺口。",
      ],
      [
        "调查未求助者的目的是什么？",
        [
          "修正只观察求助者的选择性",
          "取消所有人工服务",
          "证明每次点击都是独立人数",
        ],
        0,
        "扩大同一种样本并不会自动修正选择偏差。",
      ],
      [
        "文中对“先进”的质疑针对什么？",
        [
          "任何设备更新都没有价值",
          "价值选择可能被包装成技术事实",
          "人工柜台总比屏幕更快",
        ],
        1,
        "问题是评价标准，而非否认新设备的可能性。",
      ],
      [
        "哪项建议与材料边界一致？",
        [
          "立即宣布人工服务永远不可替代",
          "仅凭四百次启动永久撤去问询",
          "延长试用并保留有限问询，按实际效果复查",
        ],
        2,
        "有条件行动与有限证据相称。",
      ],
    ],
    typing: [
      "重组乱序词语，以点击次数作主语，不加其他信息：理解程度／未必／反映／点击次数。",
      "点击次数未必反映理解程度",
      "“未必”限制从操作量到理解效果的推论。",
    ],
    pronunciation: [
      [
        "未必反映理解程度",
        "Wèibì fǎnyìng lǐjiě chéngdù.",
        "Nhấn 未必 vừa đủ; giữ thanh 4 ở 未/必, không biến giới hạn thành phủ định toàn bộ bằng giọng quá gắt.",
        "Give 未必 clear focus, retain its fourth tones and avoid making a qualification sound like total rejection.",
        "适度突出“未必”，保留两个去声；不要用过强语气把限定说成全面否定。",
      ],
      [
        "与其争论新旧，不如说明取舍",
        "Yǔqí zhēnglùn xīnjiù, bùrú shuōmíng qǔshě.",
        "Ngắt giữa hai vế và nhấn lựa chọn sau; 取舍 có hai thanh ba, thanh đầu biến gần thanh hai khi liền.",
        "Pause between the clauses and focus the alternative; in 取舍, the first of two linked third tones changes toward a rising tone.",
        "在两部分之间停顿，突出后者；“取舍”连读时前一上声变为接近阳平的调形。",
      ],
    ],
    writing: {
      prompt: [
        "Viết 220–500 chữ Hán cho cộng đồng, tổng hợp hai nguồn, nêu hai giới hạn và đề nghị có tiêu chí/đánh đổi.",
        "Write 220–500 Han characters for the community, synthesizing both sources, two limits and a recommendation with a criterion and trade-off.",
        "写220—500个汉字的社区说明，综合两来源，指出两项局限，并提出含标准与取舍的建议。",
      ],
      model:
        "建议延长数字导览点的试用，但暂时保留有限的人工问询时段。林澄记录的四百次启动记录设备被操作，却没有区分重复操作，也没有追踪理解效果。周岳的值班记录显示部分查询仍需要解释，不过这些记录集中于求助者，不能代表全部使用者。下一轮调查应同时访问求助与未求助的人，询问是否找到信息，并记录人工解决的具体问题。若经费有限，减少问询会节省人手，却可能把理解困难转嫁给使用者，这项代价应当公开。社区应先约定评价标准，再按查询效果与可达性决定是否扩大服务。与其把分歧归为支持或反对创新，不如在复查时说明每种安排解决了什么、留下了什么，以及什么证据会促使我们修正决定。",
      rubric: [
        [
          "Hai nguồn đúng phạm vi, không coi lượt bật là người hiểu.",
          "Keep both sources within scope; do not equate activations with understanding.",
          "保留两来源边界，不把启动量等同理解效果。",
        ],
        [
          "Đề nghị có thước đo và nhóm chưa được quan sát.",
          "Name a measure and a previously unobserved group.",
          "建议包含指标与此前未观察的对象。",
        ],
        [
          "Nêu giá phải trả và điều kiện sửa.",
          "State the cost and a condition for revision.",
          "写明代价及修正条件。",
        ],
      ],
    },
    speaking: {
      prompt: [
        "Nói 220–500 chữ Hán ở họp: giải thích vì sao hai nguồn không phủ nhau và đáp người đòi bỏ người ngay.",
        "Give a 220–500 Han-character meeting statement: explain why the sources do not cancel each other and answer a call to remove staff immediately.",
        "用220—500个汉字在会上发言，说明两来源并不相互否定，回应立即撤去人工服务的要求。",
      ],
      model:
        "我赞成继续试用，但不赞成现在就撤去问询。林澄看到的是启动量，周岳看到的是操作后仍然求助的人。前者不能直接证明理解成功，后者也不能证明多数人都失败了。因此，两份记录可以互相补充，而不是只能挑一份相信。我们应问清屏幕解决了哪些任务，人工又补充了哪些解释，并访问没有求助的人。减少人手并非没有好处，可是它可能让需要帮助者承担新的困难。请先说明我们优先保障的标准，再决定如何分配有限经费。到复查日期，如果不同对象都能顺利找到信息，就可以讨论扩大数字服务；如果仍有重要缺口，就应调整安排。承认这些条件不是害怕改变，而是让改变有据可循。",
      rubric: [
        [
          "Trả lời đề nghị bỏ người bằng lý do nguồn cụ thể.",
          "Answer removal with specific source-based reasons.",
          "用具体来源理由回应撤人要求。",
        ],
        [
          "Đối chiếu 操作/理解 nghe rõ mà không phủ sạch.",
          "Make activity/understanding audible without blanket rejection.",
          "清楚对比操作与理解，不作全面否定。",
        ],
        [
          "Có tiêu chí thay đổi quan điểm.",
          "Give a criterion for changing your view.",
          "提出改变意见的依据。",
        ],
      ],
    },
    review: [
      [
        "Nhớ hai phép đo rồi tạo một suy luận quá rộng để tự sửa.",
        "Recall the two measures, invent an overbroad inference and revise it.",
        "回忆两种指标，写一个过宽推论并自行限定。",
      ],
      [
        "Che mẫu, dùng 与其…不如… đề nghị cách hỏi tốt hơn.",
        "Hide the model and use 与其…不如… to propose a better question.",
        "遮住范文，用“与其……不如……”提出更好的问题。",
      ],
    ],
  },
  {
    title: [
      "Chuyển quy định biên tập thành hướng dẫn",
      "Mediating editorial rules into guidance",
      "把编辑规则转述为可执行说明",
    ],
    paragraphs: [
      [
        "虚构校刊征集校园观察文章。周禾把须知改成新投稿者说明，不能借简化术语放宽条件。来源甲是征稿须知，来源乙是处理备忘录；前者规定本轮合格条件，后者记录工具与核对步骤。能上传不等于合格。",
        "Một tạp chí trường hư cấu gọi bài quan sát đời sống trường. Chu Hòa chuyển thể lệ thành hướng dẫn cho người gửi mới, không được nhân đơn giản thuật ngữ mà nới điều kiện. Nguồn Giáp là thể lệ, nguồn Ất là ghi nhớ xử lý; bản đầu quy định điều kiện hợp lệ vòng này, bản sau ghi công cụ và bước đối chiếu. Tải lên được về kỹ thuật chưa có nghĩa hợp lệ theo thể lệ.",
        "A fictional school magazine calls for observations of campus life. Zhou He turns its notice into guidance for new contributors without relaxing conditions while simplifying terms. Source A is the submission notice; Source B is a processing memo. They specify this round's eligibility and tools/checks respectively. Being able to upload does not establish eligibility.",
      ],
      [
        "来源甲写，凡参加本轮评阅的稿件，均须在六月十五日十八点前提交，正文六百至九百字。正文不得出现作者姓名与联系方式，这些信息填在独立表中。除注明来源的少量已公开摘录外，正文应为本次未公开的新作；摘录仍计入字数，不能把整篇旧作改名后视为例外。满足形式要求只是进入评阅，不保证刊登。",
        "Nguồn Giáp ghi: mọi bài tham gia vòng nhận xét này đều phải nộp trước mười tám giờ ngày mười lăm tháng Sáu, phần chính từ sáu trăm tới chín trăm chữ. Phần chính không ghi tên tác giả hoặc thông tin liên hệ; điền chúng trong biểu mẫu riêng. Ngoại trừ trích đoạn ngắn đã công khai có ghi nguồn, bài phải là sáng tác mới chưa công khai cho đợt này. Trích đoạn vẫn tính vào độ dài, không được đổi tên cả bài cũ để coi là ngoại lệ. Đạt yêu cầu hình thức mới là vào nhận xét, chưa bảo đảm đăng.",
        "Source A requires every entry in this review round before six p.m. on June fifteen, with a main text of six hundred to nine hundred characters. Names and contact details belong in a separate form, not the main text. Apart from short, attributed public excerpts, the submission must be new and unpublished for this round. Excerpts still count toward length; renaming a whole old article is not an exception. Formal eligibility permits review, not guaranteed publication.",
      ],
      [
        "有人把允许摘录说成允许整篇转载，也有人说已公开文字一概不能出现。周禾保留少量、注明来源与计入字数，区分摘录与全文。凡均对应本轮参加者，不能把六月十五日扩大成以后所有活动同一期限。",
        "Một người suy cho trích là cho đăng lại toàn bài; người khác nói mọi chữ đã công khai đều không được dùng. Chu giữ ‘ít’, ‘ghi nguồn’, ‘tính vào số chữ’, phân biệt đoạn trích với toàn bài. Cặp 凡 và 均 áp dụng người tham gia vòng này, không biến hạn mười lăm tháng Sáu thành cùng hạn cho mọi hoạt động về sau.",
        "One person turns excerpt permission into permission to reproduce a whole article; another declares all public wording forbidden. Zhou retains short, attributed and counted in length, separating excerpts from whole works. 凡 and 均 apply to this round's entrants; June fifteen does not become every future event's deadline.",
      ],
      [
        "来源乙提醒，上传页面不会自动去掉文件名里的姓名，编辑应先核对独立信息表，再把供评阅的副本匿名化。页面能收附件，但附件不延长正文上限；旧活动截图还显示六月二十日，须链接本轮须知而不是继续转图。备忘录没有授权编辑改变截止时间，也没有说所有已上传文件都已通过核对。",
        "Nguồn Ất nhắc trang tải lên chưa tự xóa tên tác giả trong tên file. Biên tập cần đối chiếu biểu mẫu thông tin riêng rồi ẩn danh bản dành cho người nhận xét. Trang có nhận đính kèm nhưng không tăng giới hạn phần chính; ảnh lịch cũ còn hiện ngày hai mươi tháng Sáu, nên liên kết thể lệ vòng này thay vì chuyển ảnh tiếp. Bản ghi nhớ chưa trao quyền đổi hạn cho biên tập, cũng chưa nói mọi file tải lên đã qua kiểm tra. Khả năng của giao diện và quyết định xét duyệt vẫn riêng.",
        "Source B warns that uploading does not remove names embedded in filenames. Editors should check the separate information form and anonymize a review copy. Attachments are accepted but do not extend the main-text limit. An old event screenshot says June twenty; link this round's notice instead. The memo authorizes neither a changed deadline nor the assumption that every upload has passed checking.",
      ],
      [
        "一名新作者问，把两百字放附件，正文便能少算吗？周禾没有只答页面可以，而是解释规则数的是正文内容，不是某个按钮里显示的长度，不能靠移动位置避开上限。若附件只是补充图示，应按本轮要求另核对；目前材料未写它能替代正文。对未知事项标待编辑确认，比为了说明流畅随手补一个许可更可靠。",
        "Một tác giả mới hỏi chuyển hai trăm chữ sang đính kèm thì phần chính tính ít đi được không. Chu không chỉ đáp trang cho làm, mà giải thích thể lệ tính nội dung phần chính, không phải số hiện trong một nút; không thể né trần bằng đổi vị trí. Nếu đính kèm là hình bổ sung, cần đối chiếu yêu cầu vòng này riêng. Các tài liệu đang có chưa nói nó thay phần chính được. Ghi ‘chờ biên tập xác nhận’ cho phần chưa biết đáng tin hơn tự thêm quyền chỉ để lời giải trôi chảy.",
        "A new author asks whether moving two hundred characters into an attachment reduces the main-text count. Zhou explains content-based rules rather than merely saying the page allows it: moving material does not evade the limit. Supplementary illustrations need separate checking under this round's requirements; these documents do not authorize replacing the main text. Mark an unknown pending confirmation rather than invent permission for fluent guidance.",
      ],
      [
        "另一作者担心匿名化会抹去自己的经历。周禾说明，删除姓名并不要求把观察全部改成无人称；可保留事件与观点，把能直接识别作者的内容交编辑核对。评阅副本与独立信息表用途不同，前者供内容评估，后者用于联系。她没有保证所有身份线索都自动消失，也没有把工具缺口说成作者不得描述真实经历。",
        "Người khác lo ẩn danh sẽ xóa trải nghiệm cá nhân. Chu giải thích xóa tên không buộc đổi toàn bộ quan sát thành lối vô nhân xưng: có thể giữ sự kiện và quan điểm, đưa phần trực tiếp nhận diện tác giả cho biên tập đối chiếu. Bản nhận xét dùng đánh giá nội dung, biểu mẫu riêng dùng liên hệ nên khác mục đích. Cô không hứa mọi dấu nhận diện tự mất, cũng không biến hạn chế công cụ thành cấm tác giả mô tả trải nghiệm thật. Cần giải thích việc ẩn danh đang xử lý điều gì.",
        "Another author fears anonymity will erase personal experience. Removing a name does not require making every observation impersonal: retain events and views, referring direct identifying details for editorial checking. The review copy supports content evaluation; the separate form enables contact. Zhou guarantees neither automatic removal of every identity clue nor a ban on genuine experiences because the tool has limitations.",
      ],
      [
        "最终说明用编号列出期限、长度、匿名副本、摘录条件和待确认事项，并链接两份材料。除更新说明外，编辑还撤下旧日期截图，这里的除外是在增加行动，不是在排除更新。遇上传成功通知，只说文件已收到、仍待核对；若形式不合，就说明具体缺项与本轮可用的修正机会，不擅自答应延期。",
        "Hướng dẫn cuối đánh số hạn, độ dài, bản ẩn danh, điều kiện trích và phần chờ xác nhận; liên kết cả hai tài liệu. Ngoài cập nhật hướng dẫn, biên tập còn gỡ ảnh ngày cũ. ‘Ngoài…còn…’ này bổ sung hành động chứ không loại việc cập nhật. Thông báo tải thành công chỉ xác nhận đã nhận file, vẫn chờ đối chiếu. Nếu hình thức chưa đạt, nêu thiếu cụ thể và cơ hội sửa theo vòng này; không tự hứa gia hạn. Nhờ vậy tác giả có bước thực hiện thay vì chỉ nghe thuật ngữ.",
        "The final numbered guide links both documents and lists deadline, length, anonymous copy, excerpt conditions and unknowns. Besides updating the guide, editors remove the old dated screenshot: this 除…外… adds an action instead of excluding updating. Successful upload confirms receipt pending checks. For a formal defect, identify the missing part and available correction opportunity without independently promising an extension.",
      ],
      [
        "转述减少术语，保留权利限制与阶段，使新作者知道怎样提交。简化不是把一切写成可以或不可以，而是让条件对象可见。同事逐项对照须知，只要一句改变范围，措辞再亲切也须修正后发出。",
        "Bản chuyển diễn giảm thuật ngữ nhưng giữ quyền, giới hạn, giai đoạn và giúp người mới biết cách nộp. Đơn giản hóa chưa phải viết mọi việc thành có hay không, mà làm rõ điều kiện và đối tượng. Đồng nghiệp đối chiếu từng mục với thể lệ; câu nào đổi phạm vi thì dù nghe thân thiện hơn vẫn phải sửa trước khi gửi.",
        "Mediation reduces terminology while retaining permissions, limits and stages so new authors know how to submit. Simplification is not reducing everything to yes or no: it makes conditions and objects visible. Colleagues compare each item with the notice; any sentence changing scope needs revision before sending, however friendly it sounds.",
      ],
    ],
    explanation: [
      "Tách quy định, khả năng công cụ và bước xử lý; giữ đối tượng cùng hạn định trong 凡…均… và hai cách dùng 除…外…. Đây là thể lệ của tình huống hư cấu, không hướng dẫn pháp lý hay quy định của một tạp chí thật.",
      "Separate rules, tool capabilities and processing steps, retaining scope in 凡…均… and the two uses of 除…外…. These are fictional exercise rules, not legal advice or a real publication's policy.",
      "区分规则、工具能力与处理步骤，保留凡均的对象及除外的两种用法。材料是虚构练习须知，不是实际刊物规则。",
    ],
    objectives: [
      [
        "Chuyển quy định trang trọng sang hướng dẫn dễ thực hiện mà không thay quyền, hạn hoặc giai đoạn.",
        "Mediate formal rules into actionable guidance without changing permissions, deadlines or stages.",
        "把正式规则转成可执行说明，不改权限期限与阶段。",
      ],
      [
        "Phân biệt loại trừ với bổ sung, khả năng upload với việc đạt yêu cầu; ghi phần chưa xác nhận.",
        "Distinguish exclusion/addition and upload capability/eligibility, marking unconfirmed matters.",
        "区分排除补充与上传能力合格判断，标明待确认项。",
      ],
    ],
    points: [
      {
        title: [
          "凡…均… giữ đối tượng của quy định",
          "凡…均… retains a rule's population",
          "凡均保留规则对象",
        ],
        explanation: [
          "凡…均… dùng văn phong trang trọng để nói mọi thành viên trong phạm vi đã nêu đều phải/đều có đặc tính. Phải giữ cụm ‘本轮’: mọi bài vòng này không bằng mọi bài của mọi năm. 进入评阅 và 刊登 là hai giai đoạn; không biến điều kiện vào vòng nhận xét thành bảo đảm đăng.",
          "Formal 凡…均… applies a requirement or property to every member of its stated scope. Preserve 本轮: all entries this round does not mean all entries forever. Review admission and publication are separate stages; an admission condition is not a publication guarantee.",
          "凡均用于正式语体，表示指定范围所有成员适用某要求或性质。保留本轮，不把本轮稿件扩大成所有年份。进入评阅与刊登分阶段，不能把前者条件变成后者保证。",
        ],
        examples: [
          [
            "凡参加本轮评阅的稿件，均须按时提交。",
            "Fán cānjiā běn lún píngyuè de gǎojiàn, jūn xū ànshí tíjiāo.",
            "Mọi bài tham gia vòng nhận xét này đều phải nộp đúng hạn.",
            "Every submission in this review round must arrive on time.",
          ],
          [
            "凡上传成功的文件，均仍须核对。",
            "Fán shàngchuán chénggōng de wénjiàn, jūn réng xū héduì.",
            "Mọi file tải lên thành công vẫn đều cần đối chiếu.",
            "Every successfully uploaded file still requires checking.",
          ],
        ],
      },
      {
        title: [
          "除…外…: loại trừ hay thêm vào?",
          "除…外…: exclusion or addition?",
          "除外：排除还是补充",
        ],
        explanation: [
          "除…外… có thể loại một nhóm khỏi phạm vi hoặc thêm việc khác bên cạnh nó. Đọc vế sau và từ như 还 để xác định: 除摘录外，正文应为新作 nêu ngoại lệ có điều kiện; 除更新外，还撤下旧图 nêu cả hai hành động. Không suy kiểu dùng chỉ từ riêng 除外, và không bỏ các giới hạn ít/ghi nguồn/tính chữ.",
          "除…外… can exclude a group or add another action beside it. Read the following clause and markers such as 还: the excerpt sentence states a conditional exception; updating plus 还 removing an old image states both actions. Do not determine the use from 除外 alone or erase short/attributed/counted limits.",
          "除外可排除对象，也可补充其他行动，须看后句与还等标记。摘录句是有条件例外，更新外还撤旧图是两项行动。不能只凭除外判断，少量注明来源计字数等限定也不可省。",
        ],
        examples: [
          [
            "除注明来源的少量摘录外，正文应为新作。",
            "Chú zhùmíng láiyuán de shǎoliàng zhāilù wài, zhèngwén yīng wéi xīnzuò.",
            "Ngoại trừ ít trích đoạn ghi nguồn, phần chính phải là bài mới.",
            "Apart from short attributed excerpts, the main text should be new.",
          ],
          [
            "除更新说明外，编辑还撤下旧图。",
            "Chú gēngxīn shuōmíng wài, biānjí hái chèxià jiù tú.",
            "Ngoài cập nhật hướng dẫn, biên tập còn gỡ ảnh cũ.",
            "Besides updating the guide, editors also remove the old image.",
          ],
        ],
      },
    ],
    vocabulary: [
      ["征稿", "zhēnggǎo", "gọi bài", "call for submissions", "征集投稿"],
      ["须知", "xūzhī", "thể lệ cần biết", "instructions", "应了解的规则"],
      ["评阅", "píngyuè", "đọc nhận xét", "review", "阅读评价内容"],
      ["稿件", "gǎojiàn", "bài gửi", "submission", "送交编辑的文章"],
      ["正文", "zhèngwén", "phần chính", "main text", "文章主体内容"],
      [
        "匿名化",
        "nìmínghuà",
        "ẩn danh",
        "anonymize",
        "去掉可直接识别身份的信息",
      ],
      ["摘录", "zhāilù", "trích đoạn", "excerpt", "取出原文少量内容"],
      [
        "转载",
        "zhuǎnzǎi",
        "đăng lại",
        "reproduce a published text",
        "再次刊出已公开内容",
      ],
      ["截止", "jiézhǐ", "chốt hạn", "close at a deadline", "到期限停止接受"],
      ["附件", "fùjiàn", "đính kèm", "attachment", "随正文另交的材料"],
      ["副本", "fùběn", "bản sao", "copy", "供特定用途的另一份"],
      ["权限", "quánxiàn", "thẩm quyền", "authority", "有权决定的范围"],
      [
        "缺项",
        "quēxiàng",
        "mục còn thiếu",
        "missing item",
        "尚未提供的要求部分",
      ],
      [
        "转述",
        "zhuǎnshù",
        "chuyển diễn",
        "mediate / restate",
        "用另一表达传达原意",
      ],
      ["限定", "xiàndìng", "hạn định", "qualification", "确定适用范围的条件"],
      ["刊登", "kāndēng", "đăng", "publish", "正式呈现于刊物"],
    ],
    questions: [
      [
        "来源甲的凡与均适用哪个范围？",
        [
          "本轮参加评阅的稿件",
          "校刊所有年份都用同一期限",
          "所有已上传文件已合格",
        ],
        0,
        "保留本轮与参加评阅，不把局部规则扩大，也不把上传状态当评阅结果。",
      ],
      [
        "对已公开摘录的哪种说明忠实？",
        [
          "整篇旧作改名就自动例外",
          "少量注明来源且仍计入正文长度",
          "任何出现过的字都一律禁用",
        ],
        1,
        "少量、注明来源、计入长度须同时保留；不允许整篇借例外重发。",
      ],
      [
        "上传工具能收附件说明什么？",
        [
          "附件可以无限替代正文",
          "正文上限自动增加两百字",
          "技术能收，不等于规则允许改变上限",
        ],
        2,
        "来源乙区分工具能力与规则，未知用途需确认。",
      ],
      [
        "哪个日期应指导本轮投稿？",
        ["六月十五日十八点前", "旧截图六月二十日", "上传完成后的任何一天"],
        0,
        "本轮须知为来源甲，旧活动截图不得替换其期限。",
      ],
      [
        "如何回应匿名化会抹去经历的顾虑？",
        [
          "禁止写任何亲历事件",
          "保留事件观点，核对直接身份信息",
          "保证上传页面自动除尽身份线索",
        ],
        1,
        "正文与独立联系表用途不同，工具尚未自动去名，不作无依据保证。",
      ],
      [
        "除更新说明外，还撤旧图是什么关系？",
        [
          "排除更新，只撤旧图",
          "证明旧图也有同一新期限",
          "更新与撤图两项行动同时保留",
        ],
        2,
        "还标补充，与摘录例外的排除结构需按上下文区分。",
      ],
    ],
    typing: [
      "重组乱序词语，以所有本轮稿件作范围，不增减词语：均须按时提交／凡参加本轮评阅的稿件。",
      "凡参加本轮评阅的稿件均须按时提交",
      "凡引出对象，均须把按时要求施于该范围；入评阅不是保证刊登。",
    ],
    pronunciation: [
      [
        "凡参加本轮评阅的稿件，均须按时提交。",
        "Fán cānjiā běn lún píngyuè de gǎojiàn, jūn xū ànshí tíjiāo.",
        "Dừng sau 稿件; nhấn 本轮 và 均 để người nghe nắm đối tượng và mức bao quát. 评阅 có yuè thanh bốn, không nuốt đuôi vế trước khiến phạm vi nghe thành mọi năm.",
        "Pause after 稿件 and emphasize 本轮/均 for scope and coverage. Keep yuè's fourth tone in 评阅 clear so the first clause retains this-round scope.",
        "稿件后停顿，本轮与均重音清楚；评阅中的“阅”读清去声，不吞前句尾而把范围听成所有年份。",
      ],
      [
        "除更新说明外，编辑还撤下旧图。",
        "Chú gēngxīn shuōmíng wài, biānjí hái chèxià jiù tú.",
        "Ngắt sau 外 và giữ 还 nghe rõ để nêu bổ sung, không phải loại trừ. 编辑 đọc biānjí, 辑 thanh hai; đối chiếu nhịp hai việc 更新/撤下 thay vì tăng tốc cả câu.",
        "Pause after 外 and retain 还 as an audible addition marker. 编辑 is biānjí with rising jí; distinguish the updating and removing actions rather than racing the entire sentence.",
        "外后停顿，还读清作为补充标记；编辑读biānjí，辑为阳平，更新与撤下两项动作节奏分明，不整句抢读。",
      ],
    ],
    writing: {
      prompt: [
        "Viết 220–500 chữ Hán hướng dẫn người gửi mới từ hai tài liệu: giữ phạm vi/độ dài/ẩn danh/trích/hạn, phân biệt nhận file với nhận xét/đăng, nêu phần còn chờ.",
        "Write 220–500 Han characters guiding a new contributor from both sources: retain scope, length, anonymity, excerpts and deadline; separate receipt/review/publication and mark unknowns.",
        "写220—500汉字向新作者说明两来源，保留范围字数匿名摘录期限，区分收到评阅刊登并标待确认项。",
      ],
      model:
        "凡参加本轮评阅的稿件，均须在六月十五日十八点前提交，正文六百至九百字。请把姓名联系方式填入独立表，不放正文；文件名与直接身份线索仍要由编辑核对，上传不会自动除尽。除注明来源的少量已公开摘录外，正文应为新作，摘录也计字数，不可把整篇旧作改名后当例外。附件能上传但不延长正文上限，补充图示用途请先确认，不能移两百字到附件来少算。旧六月二十日截图来自别的活动，应查看本轮须知。上传通知只表示收到，仍待形式核对与内容评阅，合格也不保证刊登。除更新说明外，编辑还会撤旧图；遇缺项会说明本轮可用修正机会，不自行承诺延期。说明减少术语而保留条件，正式发送前应逐项与原须知对照。",
      rubric: [
        [
          "Hai nguồn, hạn/độ dài/phạm vi/ngoại lệ đúng, không tạo quyền từ khả năng nút tải.",
          "Keep both sources, scope, deadline, length and exception faithful; do not create permission from an upload button.",
          "两来源范围期限字数例外忠实，不从上传按钮创造权限。",
        ],
        [
          "Người mới có bước thực hiện; tách nhận/nhận xét/đăng, phần chưa rõ có cách xác nhận.",
          "Give actionable steps, separate receipt/review/publication and provide a confirmation path for unknowns.",
          "有执行步骤，收到评阅刊登分开，未知有确认路径。",
        ],
        [
          "Dùng 凡…均… và cả hai nghĩa 除…外… đúng ngữ cảnh, không hứa gia hạn.",
          "Use 凡…均… and both 除…外… uses in context without promising an extension.",
          "凡均与除外两用法情境准确，不承诺延期。",
        ],
      ],
    },
    speaking: {
      prompt: [
        "Giải thích cho tác giả muốn chuyển chữ sang đính kèm hoặc tưởng ẩn danh cấm trải nghiệm; dẫn điều kiện hai nguồn và cho bước làm tiếp mà không hứa vượt quyền.",
        "Explain to an author moving text into an attachment or treating anonymity as a ban on experience; retain both sources' conditions and offer next steps without exceeding authority.",
        "回应移字进附件或以为匿名禁亲历的作者，保留两来源条件并给下一步，不越权承诺。",
      ],
      model:
        "我理解你想保留文章的完整经历，但移动正文到附件不改变正文内容的长度要求。这轮是六百至九百字，页面可以收附件并不等于允许多写两百字；图示是否适用请先向编辑核对。匿名也不是把你的事件观点全部删去，而是正文不放姓名联系方式，文件名和直接身份线索仍需检查，联系信息另填表。凡参加本轮评阅的稿件均须六月十五日十八点前交，不要用旧截图的二十日。允许少量注明来源的公开摘录，但它仍计字数，不能借例外重发整篇。收到上传通知后仍待核对，进入评阅不保证刊登。除给新说明外，编辑还撤旧图；你可以先按这些条件修正，未明确的部分我会标待确认，不为方便答应延期或附件替代。",
      rubric: [
        [
          "Đáp cả hai mối lo, tách quy định với công cụ và ẩn danh với trải nghiệm.",
          "Address both concerns, separating rules/tools and anonymity/experience.",
          "回应两种顾虑，规则工具匿名经历分开。",
        ],
        [
          "Nêu hạn/độ dài/ngoại lệ chính xác và bước kiểm tra, không gán ảnh cũ cho vòng hiện tại.",
          "Give accurate deadline, length, exception and checks without assigning the old image to this round.",
          "期限字数例外核对准确，不把旧图归本轮。",
        ],
        [
          "Nói rõ giới hạn bằng cấu trúc nhượng bộ và bổ sung; dùng giọng hướng dẫn, không hứa thay biên tập.",
          "Make limits audible with acknowledgment and additions; guide without promising on behalf of editors.",
          "承认顾虑再补限制，语气指导而不代编辑承诺。",
        ],
      ],
    },
    review: [
      [
        "Che hai nguồn, kể điểm chỉ thuộc quy định và điểm thuộc cách xử lý; nêu hai suy diễn sai từ upload.",
        "Hide both sources and recall rule versus processing items and two invalid upload inferences.",
        "遮两来源回忆规则与处理项，指出两种从上传作出的错误推论。",
      ],
      [
        "Đổi một quy định hư cấu khác sang hướng dẫn, rồi kiểm tra bạn có mở rộng người, quyền hoặc giai đoạn không.",
        "Mediate another fictional rule into guidance, then check expansions of people, permissions or stages.",
        "把另一虚构规则转说明，核对是否扩大对象权限或阶段。",
      ],
    ],
  },
  {
    title: [
      "Đối chiếu truyện và lời bình",
      "Comparing a story and a reading of it",
      "对照故事与读者评论",
    ],
    paragraphs: [
      [
        "读书会对照虚构短篇节选与读者评论，为来源甲与来源乙。评论不是作者说明书。第一人称能写我看见记得什么，未必知道他人内心。应区分情节、叙述者判断与读者解释，不因评论有力就混合三层。",
        "Nhóm đọc đối chiếu đoạn truyện ngắn hư cấu và lời bình, lần lượt là nguồn Giáp và Ất. Lời bình không phải sách giải của tác giả. Ngôi thứ nhất nói được điều tôi thấy và nhớ, chưa chắc biết nội tâm người khác. Cần tách diễn biến, đánh giá người kể và diễn giải độc giả; lời bình mạnh chưa cho phép trộn ba tầng.",
        "A reading group compares a fictional short-story excerpt and a reader's comment, Sources A and B. Commentary is not the author's manual. First person reports what I saw and remember without necessarily knowing other minds. Distinguish events, narrator judgments and reader interpretations rather than merging them because commentary sounds forceful.",
      ],
      [
        "来源甲写，租期结束那天，我想把旧桌带到新城，搬运费用却超过手里余钱。母亲说，不是每件东西都能一起走。邻居愿意接桌，让孩子在上面写作业；我同意，又说以后有机会回来看看。邻居指着一只松动的抽屉把手，让我留作纪念。我把它放进衣袋，却没为回来约日期。",
        "Nguồn Giáp kể: ngày hết hạn thuê, tôi muốn đưa bàn cũ tới thành phố mới nhưng tiền vận chuyển vượt phần còn dư. Mẹ nói không phải món nào cũng đi cùng được. Hàng xóm muốn nhận bàn cho con làm bài; tôi đồng ý, nói sau này có dịp sẽ về xem. Họ chỉ một tay nắm ngăn kéo lỏng và để tôi giữ kỷ niệm. Tôi bỏ vào túi áo nhưng chưa hẹn ngày quay lại. Chi tiết này giữ cả mong muốn mang bàn lẫn giới hạn thực tế và lời hẹn chưa xác định.",
        "Source A says that when the lease ended, I wanted to take the old desk to the new city, but transport exceeded my remaining money. Mother said not everything could travel together. A neighbor offered to use it for a child's homework; I agreed, mentioning a future visit. The neighbor offered a loose drawer handle as a keepsake. I pocketed it without setting a return date.",
      ],
      [
        "三年后，我仍没去，常说等事情少一点再安排。新屋里，那只把手放在笔盒旁，写信时我有时碰它。收到邻居照片，桌上摊着作业，划痕还在，只多了几张贴纸。我觉得屋子空了，桌子却仍在被使用。照片没有告诉我孩子怎么看这桌，我也没问母亲当年的话是否还含别的意思。",
        "Ba năm sau tôi vẫn chưa đi, thường nói đợi bớt việc rồi thu xếp. Trong nhà mới, tay nắm để cạnh hộp bút; lúc viết thư tôi đôi khi chạm nó. Ảnh hàng xóm gửi có bài tập mở trên bàn, vết xước còn đó, chỉ thêm vài hình dán. Tôi thấy căn phòng đã trống nhưng bàn vẫn được dùng. Ảnh chưa cho biết đứa trẻ nghĩ gì về bàn; tôi cũng chưa hỏi lời mẹ năm xưa còn hàm ý khác không. Người kể vừa có quan sát mới vừa giữ những điều chưa tìm hiểu.",
        "Three years later I have not visited, often saying I will arrange it when less busy. The handle lies beside my pen box; I sometimes touch it while writing letters. A neighbor's photograph shows homework on the desk, its scratches and new stickers. I think the room is empty but the desk remains in use. The image does not reveal the child's thoughts, and I have not asked whether Mother meant anything else.",
      ],
      [
        "来源乙的读者说，三年没回已经证明我忘记旧生活，送走桌子与所谓纪念互相矛盾。她把完整保存物品当成珍惜过去的标准，也注意到口头说有机会而从未安排这一落差。但评论进一步断言母亲是在催我切断过去，孩子一定厌烦这旧家具。这两项内心判断在节选中无相应叙述。",
        "Nguồn Ất nói ba năm chưa về đã chứng minh ‘tôi’ quên đời cũ; cho bàn đi và cái gọi là kỷ niệm mâu thuẫn. Độc giả lấy giữ nguyên món đồ làm chuẩn trân trọng quá khứ và nhận đúng độ vênh giữa nói ‘có dịp’ với chưa thu xếp. Tuy nhiên lời bình còn khẳng định mẹ thúc cắt đứt quá khứ, đứa trẻ chắc chán đồ cũ. Đoạn truyện chưa kể hai trạng thái nội tâm ấy. Có thể công nhận một căn cứ của cách đọc mà vẫn kiểm tra phần nó suy thêm.",
        "Source B says three years without returning proves I forgot the old life and that giving away the desk contradicts the supposed keepsake. The reader treats intact preservation as the measure of valuing the past, noticing the gap between a possible visit and no arrangement. She further declares that Mother urged severing the past and the child must dislike the old furniture. The excerpt supplies neither inner judgment.",
      ],
      [
        "主持人先请大家保留乙看见的落差，不把不同读法一概说成错误。三年未回固然值得解释，却不直接证明全无记忆；把手与写信动作提供相反线索。搬运费用说明选择受限制，也没有替叙述者回答为什么后来仍未安排。承认困难与指出拖延可以同时成立，不必在完全无辜和彻底背叛之间二选一。",
        "Người dẫn đề nghị giữ độ vênh mà Ất thấy, không coi mọi cách đọc khác là sai. Ba năm chưa về quả đáng giải thích nhưng chưa trực tiếp chứng minh không còn ký ức; tay nắm và động tác viết thư cho manh mối ngược. Chi phí vận chuyển nói lựa chọn bị giới hạn, chưa trả lời hộ người kể vì sao sau này vẫn chưa thu xếp. Thừa nhận khó khăn và chỉ ra trì hoãn có thể cùng đúng. Không cần chỉ chọn hoàn toàn vô can hoặc phản bội trọn vẹn; mỗi nhận định phải đi với phần văn bản nó giải thích.",
        "The host retains B's observed gap rather than dismissing every different reading. Three years without a visit deserves explanation but does not establish total absence of memory; the handle and letter-writing offer counterevidence. Transport costs constrained the initial choice without explaining every later delay. Acknowledging difficulty and identifying postponement can coexist, without choosing only complete innocence or total betrayal.",
      ],
      [
        "另一读者认为，桌子交给邻居继续使用，使纪念从拥有物品转向保留联系。所谓保留联系，并不意味着已经按约回去；这也只是结合照片与把手作出的解释。她承认未写邻居是否长期欢迎来访，不能拿一张照片保证未来关系。不同理解可以比较证据强弱，而非只凭谁的词更动人。",
        "Người đọc khác cho rằng bàn sang hàng xóm tiếp tục được dùng, nên kỷ niệm chuyển từ sở hữu món đồ sang giữ liên hệ. Cái gọi là giữ liên hệ chưa có nghĩa đã trở về theo hẹn; đó cũng chỉ là cách giải thích kết hợp ảnh và tay nắm. Cô nhận văn bản chưa nói hàng xóm có luôn chào đón thăm không, không thể dùng một ảnh bảo đảm quan hệ tương lai. Có thể so sức mạnh chứng cứ giữa cách đọc, thay vì chỉ xem lời ai cảm động hơn.",
        "Another reader sees the desk's continued use as moving remembrance from possession toward connection. The proposed connection does not mean a visit already occurred; it is an interpretation combining photograph and handle. The text does not say whether visits remain welcome indefinitely, so one image cannot guarantee a future relationship. Compare evidential strength, not only whose language is more moving.",
      ],
      [
        "写书评时，小组把短引用与解释分开：三年没去是情节，把它解释为遗忘则需论证；我觉得标出叙述者视角，不是大家必有的感觉。可以说细节暗示联系仍在，同时注明拖延未获完整解释。母亲与孩子的话没有出现，就不编成直接引语；不同意见要尽量写成对方真正提出的版本，再指出其扩大的地方。",
        "Khi viết bình sách, nhóm tách trích ngắn và diễn giải: ba năm chưa đi là diễn biến; đọc thành quên thì cần lập luận. ‘Tôi thấy’ đánh dấu góc nhìn người kể, không phải cảm giác ai cũng có. Có thể nói chi tiết gợi liên hệ còn và nêu trì hoãn chưa giải thích đủ. Lời của mẹ và trẻ không xuất hiện thì không tự chế thành trích trực tiếp. Trình bày ý khác gần đúng điều người kia thực sự nói rồi chỉ phần mở rộng, thay vì dùng phiên bản dễ bác hơn.",
        "For a review, the group separates short quotations from explanation: three years without going is an event, while forgetting needs an argument. I think marks the narrator's viewpoint, not everyone's feeling. Details may suggest connection while postponement remains unexplained. Do not invent direct quotations for absent speech. Present the other reader's actual position before identifying its overreach.",
      ],
      [
        "讨论形成分层评价：甲提供行动物件与有限自述，乙兼有有据落差与过宽推断。读者可偏向某解释，但须说明支持细节与未知。文学含混不是任意补写或停止判断，而使判断有可讨论依据，不把共鸣当证明。",
        "Thảo luận tạo đánh giá có tầng: Giáp cho hành động, vật và tự kể hữu hạn; Ất có cả độ vênh có căn cứ lẫn suy đoán quá rộng. Người đọc được nghiêng về một cách hiểu nhưng phải nêu chi tiết hỗ trợ và phần chưa biết. Mơ hồ văn học chưa cho phép thêm tùy ý hay yêu cầu dừng đánh giá; nhận định cần căn cứ có thể bàn, không lấy cộng hưởng làm chứng minh.",
        "The discussion forms a layered evaluation: A supplies actions, objects and limited self-report, while B combines a grounded gap with overextended inference. Readers may favor an interpretation but must name support and unknowns. Literary ambiguity allows neither arbitrary additions nor abandoning judgment: it requires discussable grounds instead of resonance as proof.",
      ],
    ],
    explanation: [
      "So truyện và lời bình bằng chủ thể phát biểu, chi tiết và phạm vi. 固然…却… công nhận phần có lý rồi giữ giới hạn; 所谓…并不意味着… làm rõ nhãn diễn giải chưa kéo theo điều gì. Kịch bản và lời bình đều là nguyên tác hư cấu.",
      "Compare story and commentary by speaker, detail and scope. 固然…却… acknowledges a valid point while retaining a limit; 所谓…并不意味着… explains what an interpretive label does not entail. Both texts are original fiction.",
      "按发言主体细节范围比较故事评论。固然却承认有理部分而保留限制，所谓并不意味着说明解释标签不推出什么。两文均为原创虚构。",
    ],
    objectives: [
      [
        "Phân biệt diễn biến, góc nhìn người kể và cách đọc bình luận; giữ căn cứ tốt của ý kiến khác.",
        "Distinguish events, narrator viewpoint and commentary while retaining another reading's valid basis.",
        "区分情节叙述者视角与评论，保留他人读法的有效依据。",
      ],
      [
        "Viết bình so sánh có trích đúng, phản chứng và phần chưa biết, không tuyên bố dụng ý tác giả duy nhất.",
        "Write a comparative review with accurate quotation, counterevidence and unknowns without declaring a single authorial intention.",
        "写比较书评，引用反证未知准确，不宣布唯一作者用意。",
      ],
    ],
    points: [
      {
        title: [
          "固然…却…: công nhận rồi giới hạn",
          "固然…却…: acknowledgment and qualification",
          "固然却：承认再限定",
        ],
        explanation: [
          "固然 mở phần có lý cần giữ, 却 đưa phần khiến kết luận rộng chưa theo được. Việc ba năm chưa về là căn cứ cho trì hoãn, nhưng không tự bằng xóa ký ức. Nêu phản chứng cụ thể như chạm tay nắm lúc viết thư, không chỉ đáp ‘mỗi người nghĩ khác’ để tránh lập luận của đối phương.",
          "固然 preserves a point worth conceding; 却 introduces what prevents a broader conclusion. Three years without a visit grounds postponement, not automatically erased memory. Cite counterevidence such as touching the handle while writing rather than avoiding the argument with everyone thinks differently.",
          "固然保留值得承认部分，却引出阻止广结论的因素。三年未回说明拖延，不自动等于记忆消失。引写信触把手等反证，不只用各人不同来回避对方论证。",
        ],
        examples: [
          [
            "三年未回固然值得解释，却不证明全无记忆。",
            "Sān nián wèi huí gùrán zhíde jiěshì, què bú zhèngmíng quán wú jìyì.",
            "Ba năm chưa về quả đáng giải thích, nhưng chưa chứng minh không còn ký ức.",
            "Three years without returning deserves explanation, but does not prove all memory gone.",
          ],
          [
            "费用固然限制搬运，却不说明后来的全部拖延。",
            "Fèiyòng gùrán xiànzhì bānyùn, què bù shuōmíng hòulái de quánbù tuōyán.",
            "Chi phí có giới hạn vận chuyển nhưng chưa giải thích toàn bộ trì hoãn về sau.",
            "Cost constrains transport but does not explain all subsequent delay.",
          ],
        ],
      },
      {
        title: [
          "所谓…并不意味着…: nhãn và hệ quả",
          "所谓…并不意味着…: a label and its entailments",
          "所谓并不意味着：标签与后果",
        ],
        explanation: [
          "所谓 có thể dẫn khái niệm hoặc cách gọi của người nói/người khác; không phải lúc nào cũng chế nhạo. 并不意味着 chặn một hệ quả chưa có bằng chứng: gọi là giữ liên hệ chưa nói đã thăm hay được đón mãi. Ghi rõ ai dùng nhãn và chi tiết làm căn cứ, không đổi ý kiến thành lời tác giả hoặc nhân vật chưa nói.",
          "所谓 introduces a concept or someone's label, not always mockery. 并不意味着 blocks an unsupported entailment: maintaining connection does not mean visiting already or perpetual welcome. Attribute the label and its basis instead of turning it into unspoken authorial or character speech.",
          "所谓可引入概念或某人的名称，并非总是嘲讽。并不意味着阻止无据后果：保留联系不等于已来访或永远欢迎。写清标签主体与依据，不改成作者或人物未说的话。",
        ],
        examples: [
          [
            "所谓保留联系，并不意味着已经回去。",
            "Suǒwèi bǎoliú liánxì, bìng bú yìwèizhe yǐjīng huíqù.",
            "Cái gọi là giữ liên hệ chưa có nghĩa đã quay lại.",
            "The proposed ongoing connection does not mean a return already occurred.",
          ],
          [
            "所谓纪念，并不意味着完整拥有每件物品。",
            "Suǒwèi jìniàn, bìng bú yìwèizhe wánzhěng yōngyǒu měi jiàn wùpǐn.",
            "Gọi là kỷ niệm chưa có nghĩa sở hữu nguyên vẹn mọi món đồ.",
            "Calling something remembrance does not entail intact possession of every object.",
          ],
        ],
      },
    ],
    vocabulary: [
      ["节选", "jiéxuǎn", "đoạn tuyển", "excerpt", "选取的一段原文"],
      ["叙述者", "xùshùzhě", "người kể", "narrator", "故事讲述声音"],
      ["租期", "zūqī", "kỳ thuê", "lease term", "租用约定时段"],
      ["搬运", "bānyùn", "vận chuyển", "transport objects", "移动运送物品"],
      ["抽屉", "chōuti", "ngăn kéo", "drawer", "可拉出的储物部分"],
      ["把手", "bǎshǒu", "tay nắm", "handle", "握住以开合的部件"],
      ["划痕", "huáhén", "vết xước", "scratch mark", "物面被划留下的痕迹"],
      ["落差", "luòchā", "độ vênh", "gap / discrepancy", "两方面不一致的距离"],
      ["拖延", "tuōyán", "trì hoãn", "postpone", "迟迟未实行"],
      ["背叛", "bèipàn", "phản bội", "betrayal", "违背原有忠诚关系"],
      ["反证", "fǎnzhèng", "phản chứng", "counterevidence", "挑战某判断的根据"],
      ["共鸣", "gòngmíng", "đồng cảm cộng hưởng", "resonance", "引起相近感受"],
      ["含混", "hánhùn", "mơ hồ", "ambiguity", "未形成唯一清楚意义"],
      ["固然", "gùrán", "quả là / mặc dù", "admittedly", "承认一个方面"],
      [
        "所谓",
        "suǒwèi",
        "cái được gọi là",
        "what is called",
        "引入一种说法名称",
      ],
      [
        "意味着",
        "yìwèizhe",
        "có nghĩa kéo theo",
        "entail / mean",
        "表达包含的意义",
      ],
    ],
    questions: [
      [
        "旧桌没被带走的明确限制是什么？",
        ["搬运费超过手里余钱", "母亲直接说要切断过去", "孩子拒绝使用旧桌"],
        0,
        "来源甲明写费用；母亲与孩子的进一步内心不能由此补成事实。",
      ],
      [
        "来源乙哪项观察有直接情节依据？",
        [
          "孩子一定厌烦桌子",
          "口头说有机会与三年未安排有落差",
          "母亲已禁止以后来访",
        ],
        1,
        "保留有据的落差，再检查忘记一切等过大结论。",
      ],
      [
        "哪组细节挑战全无记忆的解释？",
        [
          "所有人都说她完全无辜",
          "租期结束证明将来必回",
          "保留把手、写信碰它、看到邻居照片",
        ],
        2,
        "反证来自实际物件动作，不靠替作者给唯一答案。",
      ],
      [
        "费用限制能直接解释到哪一步？",
        [
          "搬家当时不能运桌，不自动解释后来全部拖延",
          "三年不回的唯一原因已经证明",
          "任何照片都证明永久欢迎",
        ],
        0,
        "当时条件与后来的全部选择分开，不能扩大一个限制的因果范围。",
      ],
      [
        "一张照片没有提供什么？",
        [
          "桌子仍在被用于作业",
          "孩子内心和未来持续欢迎的保证",
          "桌上还有划痕和新贴纸",
        ],
        1,
        "照片提供可见物件，未提供内心或未来许可。",
      ],
      [
        "比较书评哪种写法符合讨论？",
        [
          "把评论全部当作者说明",
          "给母亲补一句支持自己意见的原话",
          "先呈对方有据落差，再引反证与未知",
        ],
        2,
        "准确呈对方观点，区分引文与解释，不补造直接话语。",
      ],
    ],
    typing: [
      "按乱序词语重组让步句，以三年未回作话题，不加词语：却不证明全无记忆／三年未回／固然值得解释。",
      "三年未回固然值得解释却不证明全无记忆",
      "固然承认需解释的事实，却限制从事实到全无记忆的推论。",
    ],
    pronunciation: [
      [
        "三年未回固然值得解释，却不证明全无记忆。",
        "Sān nián wèi huí gùrán zhíde jiěshì, què bú zhèngmíng quán wú jìyì.",
        "Ngắt sau 解释, nhấn 固然 để công nhận và 却 để giữ giới hạn. 值得 đọc zhíde, de nhẹ; 不 trước 证 thanh bốn khi nối lời đọc bú, Pinyin mẫu thể hiện cách nối lời này.",
        "Pause after 解释, making concession 固然 and limit 却 distinct. 值得 is zhíde with light de; 不 before fourth-tone 证 is bú in connected speech, as displayed in the connected-speech Pinyin.",
        "解释后停顿，固然承认却限定分明；值得读zhíde，得轻读，不在四声证前连读bú，例句拼音显示此连读。",
      ],
      [
        "所谓保留联系，并不意味着已经回去。",
        "Suǒwèi bǎoliú liánxì, bìng bú yìwèizhe yǐjīng huíqù.",
        "Dừng sau 联系 để người nghe tách nhãn với điều chưa kéo theo. 着 trong 意味着 đọc nhẹ zhe; 不 trước 意 thanh bốn nối lời đọc bú. Giữ 已经 để phân biệt đã xảy ra với dự định.",
        "Pause after 联系 to separate the label from an unproven entailment. 着 in 意味着 is light zhe; 不 before fourth-tone 意 becomes bú in connected speech. Retain 已经 to distinguish an event from an intention.",
        "联系后停顿，标签与未推出后果分开；意味着的着轻读zhe，不在四声意前连读bú，已经读清以区别已发生与意向。",
      ],
    ],
    writing: {
      prompt: [
        "Viết 220–500 chữ Hán so hai nguồn: trình đúng luận cứ tốt nhất của Ất, đối chiếu phản chứng và điều chưa biết từ Giáp; dùng trích ngắn có chủ thể, không chốt dụng ý tác giả.",
        "Write 220–500 Han characters comparing sources: present B's strongest basis, A's counterevidence and unknowns; attribute short quotes without declaring the author's intention.",
        "写220—500汉字比较两来源，准确呈乙最强依据、甲的反证未知，短引用有主体，不定作者唯一用意。",
      ],
      model:
        "来源乙指出有机会回去与三年未去的落差，这点有情节支持，值得保留，而不是因读法不同便全盘否定。但三年未回固然需解释，却不证明记忆全无。来源甲写叙述者保留把手，写信有时碰它，又收到旧桌继续被使用的照片，这些细节为联系仍在提供另一读法。搬运费限制当时选择，却不解释后来全部拖延；母亲与孩子内心也未被直接叙述，不能补成引语。所谓纪念并不意味着拥有每件物品，同样不意味着已经履行回来或永远被欢迎。我的解释是失去拥有与保留联系并存，同时承认拖延未明。它基于行动与物件，不是替作者给唯一答案；另一意见可比较其证据范围，而非只比谁的词更动人。",
      rubric: [
        [
          "Giữ căn cứ hợp lệ của Ất, phản chứng thật từ Giáp và giới hạn thời điểm/nội tâm.",
          "Retain B's valid basis, A's actual counterevidence and temporal/inner-state limits.",
          "乙有效依据甲真实反证、时点内心限制保留。",
        ],
        [
          "Trích và diễn giải tách rõ, chủ thể đầy đủ, không thêm lời mẹ/trẻ hay dụng ý tác giả.",
          "Separate quotation/interpretation and attribute speakers without inventing speech or authorial intent.",
          "引文解释与主体清楚，不补母子话或作者意图。",
        ],
        [
          "Dùng 固然…却… và 所谓…并不意味着… để công nhận và giới hạn, không phủ sạch ý khác.",
          "Use both patterns to concede and qualify rather than erase the other reading.",
          "固然却所谓并不意味着用于承认限定，不全盘抹去他人读法。",
        ],
      ],
    },
    speaking: {
      prompt: [
        "Đáp độc giả cho rằng chỉ giữ nguyên đồ mới là trân trọng: dựng lại lý do của họ, nêu chi tiết khác và giới hạn cách đọc của mình; mời so thêm chứng cứ.",
        "Reply to a reader equating intact possession with care: reconstruct their reason, give other details and your own reading's limits, and invite further comparison.",
        "回应把完整拥有等同珍惜的读者，重述其理由补细节限定自身读法，邀请再比较证据。",
      ],
      model:
        "我听到你把完整保留旧桌作为珍惜过去的标准，也注意到叙述者说有机会回来却三年未去的落差。这点我同意值得解释，不想用各人不同来避开。但叙述者当时余钱不够搬运，邻居继续用桌，叙述者保留把手并在写信时碰它，所以我不认为送走就直接等于忘记全部。三年未回固然需要讨论，却不取消那些记忆线索；费用也不能解释后来所有拖延。所谓保留联系并不意味着已经回去，或邻居永远欢迎，这两项我都不保证。母亲孩子的内心在节选中未知，不能替他们说话。我倾向拥有与联系不同的读法，同时保留未履行安排的不安；你若有别的细节，我们可以再比较，不把任何评论当作者说明书。",
      rubric: [
        [
          "Đối thoại đúng ý kiến giữ nguyên đồ/ba năm chưa về, không dựng đối phương yếu hơn.",
          "Address intact possession and the three-year gap without weakening the other position.",
          "回应完整保存与三年落差，不弱化对方立场。",
        ],
        [
          "Nêu chi tiết có nguồn, phân biệt hạn chi phí với trì hoãn, không bảo đảm quan hệ tương lai.",
          "Cite sourced details, distinguish cost/delay and avoid guaranteeing a future relationship.",
          "细节有据，费用拖延分开，不保证未来关系。",
        ],
        [
          "Nhịp công nhận→bổ sung→giới hạn rõ; lời mời so chứng cứ thay cho thắng bằng cảm xúc.",
          "Make acknowledgment/addition/limit audible and invite evidence comparison rather than emotional victory.",
          "承认补充限定节奏清楚，邀请比证据而非以情绪争胜。",
        ],
      ],
    },
    review: [
      [
        "Che nguồn, kể một nhận xét đúng của Ất, hai bước suy thêm và hai phản chứng từ Giáp.",
        "Hide sources and recall B's valid observation, two extra inferences and two counterdetails from A.",
        "遮来源回忆乙一有效观察两项扩大及甲两相反细节。",
      ],
      [
        "Viết hai cách đọc đoạn truyện hư cấu khác, mỗi cách giữ chứng cứ và một giới hạn; tách lời nhân vật/người kể/người bình.",
        "Write two readings of another fictional excerpt, each with evidence and a limit, separating character/narrator/commentator voices.",
        "为另一虚构节选写两读法，各有依据限制，区分人物叙述者评论声音。",
      ],
    ],
  },
  {
    title: [
      "Lời đồng ý chưa nói hết",
      "An unfinished agreement",
      "没说完的赞同",
    ],
    paragraphs: [
      [
        "读书会准备把讨论片段放到公开网页，主持人询问成员。以下会议对话与会后摘要为虚构，用于练习得体异议及话语转述。讨论有两问：是否留下供内部回顾的录音，以及是否向公众展示发言。两者用途不同，不能把前一项赞同直接移到后一项。",
        "Nhóm đọc sách định đưa những đoạn thảo luận lên trang web công khai, nên người điều phối hỏi ý kiến các thành viên trước. Hội thoại trong cuộc họp và bản tóm tắt sau họp dưới đây đều là hư cấu, dùng để luyện nêu ý kiến khác một cách phù hợp và thuật lại lời nói. Có hai vấn đề riêng: giữ bản thu để nhóm xem lại nội bộ, và công bố lời phát biểu cho công chúng. Hai mục đích khác nhau; đồng ý việc trước không tự chuyển thành đồng ý việc sau.",
        "A reading group plans to put discussion extracts on a public page, so the facilitator first asks members for their views. The meeting dialogue and subsequent summary are fictional, for practicing appropriate disagreement and reported speech. Two questions are separate: keeping a recording for internal review and showing contributions to the public. Agreement with the former cannot simply be transferred to the latter, because their purposes differ.",
      ],
      [
        "来源甲为会议节选。陈禾说：“留着给组内回顾，我没意见。不过，公开的话——”许帆接道：“对，精彩的部分值得分享。”陈禾随后补充：“我还没说完。我不是不愿意分享，而是想先看选了哪段、前后怎么接。”“对”属于重叠发言，陈禾没有确认它代表自己的意见。",
        "Nguồn Giáp là trích đoạn cuộc họp. Trần Hòa nói: “Giữ để nhóm xem lại thì tôi không có ý kiến phản đối. Nhưng nếu công khai thì—”. Hứa Phàm tiếp: “Đúng, phần hay đáng chia sẻ”. Trần Hòa bổ sung: “Tôi chưa nói hết. Không phải tôi không muốn chia sẻ, mà tôi muốn xem trước chọn đoạn nào và nối phần trước sau ra sao”. Tiếng “đúng” xuất hiện khi hai lời chồng nhau; Trần Hòa không xác nhận nó đại diện cho ý kiến của mình.",
        "Source A is a meeting extract. Chen He says, “For review within the group, I have no objection. But if it is public—”. Xu Fan comes in: “Right, the good parts deserve sharing.” Chen adds, “I haven't finished. It's not that I don't want to share; I want to see which extract is chosen and how its surrounding parts connect.” The overlapping “right” is not Chen's confirmation of a position attributed to Chen.",
      ],
      [
        "许帆提出删掉姓名。陈禾答：“这个办法有帮助，恐怕还不能解决我的顾虑。有些话是回应前一个问题的，单独剪出来，听起来像我在谈另一件事。”陈禾关注的是语境，不仅是身份。“恐怕”在这里缓和不同意见，不是害怕有人，也不是断言任何剪辑都会歪曲意思。",
        "Hứa Phàm đề xuất xóa tên. Trần Hòa đáp: “Cách ấy có ích, nhưng e là vẫn chưa giải quyết được điều tôi băn khoăn. Có lời vốn đáp câu hỏi trước; cắt riêng thì nghe như tôi đang bàn chuyện khác”. Điều được quan tâm là văn cảnh chứ không chỉ danh tính. Trong câu này, 恐怕 làm nhẹ cách nêu bất đồng, không có nghĩa sợ một người nào và cũng không khẳng định mọi bản biên tập đều bóp méo ý. Phạm vi lời phản đối vẫn cần được giữ.",
        "Xu suggests removing names. Chen replies, “That helps, but I'm afraid it may not resolve my concern. Some remarks answer an earlier question; isolated, they sound as if I am discussing something else.” The issue is context as well as identity. Here 恐怕 softens disagreement: it expresses neither fear of a person nor certainty that every edit distorts meaning. The scope of the objection must be retained when it is reported.",
      ],
      [
        "主持人改问：“是否先做内部样片，给涉及的成员看过，再决定哪些可以公开？”陈禾答：“按这个步骤可以试，但看过并不等于同意发布。”另一成员要求保留回应所需的提问。主持人说明当天只讨论下一步安排，公开范围尚待确认。有人一直未发言，节选没有解释其沉默原因。",
        "Người điều phối đổi câu hỏi: “Có thể làm bản mẫu nội bộ trước, cho thành viên có lời trong đó xem, rồi quyết định đoạn nào được công khai không?”. Trần Hòa đáp: “Theo bước đó có thể thử, nhưng đã xem không có nghĩa là đồng ý đăng”. Một thành viên khác yêu cầu giữ câu hỏi cần thiết để hiểu câu trả lời. Người điều phối nói hôm ấy chỉ bàn bước tiếp theo; phạm vi công khai còn chờ xác nhận. Có người không phát biểu, và trích đoạn không giải thích lý do họ im lặng.",
        "The facilitator asks whether an internal sample can first be shown to the members involved, before deciding what may be public. Chen agrees to try that sequence, while stating that seeing it does not mean agreeing to publication. Another member asks to retain questions needed to understand responses. The facilitator limits today's discussion to the next step; public scope remains unconfirmed. Some members stay silent, and the extract does not explain why.",
      ],
      [
        "来源乙是许帆草拟的会后摘要：“大家支持分享精彩片段。只要删去姓名，就可以公开；成员看过样片后，由编辑决定发布。”这段文字并非逐字记录，却把试做内部样片写成发布许可，省掉了陈禾对语境的要求，也把未发言者纳入“大家”。它应被核对，而非因为简洁就被默认准确。",
        "Nguồn Ất là bản tóm tắt Hứa Phàm soạn: “Mọi người ủng hộ chia sẻ phần hay. Chỉ cần bỏ tên là có thể công khai; sau khi thành viên xem bản mẫu, biên tập viên quyết định đăng”. Đây không phải ghi nguyên văn, nhưng nó biến việc thử làm mẫu nội bộ thành quyền công bố, bỏ yêu cầu về văn cảnh và gộp người im lặng vào “mọi người”. Cần đối chiếu lại, không mặc nhiên xem là chính xác vì cách viết ngắn gọn. Tóm tắt không được thêm một quyết định mà cuộc họp chưa có.",
        "Source B is Xu's draft summary: “Everyone supports sharing the good parts. Removing names is sufficient for publication; after members view the sample, the editor decides to publish.” Although not a transcript, it turns an internal trial into publication permission, omits the context requirement and includes silent members in “everyone.” Brevity cannot establish accuracy. It needs checking against the exchange and must not add a decision the meeting did not make.",
      ],
      [
        "核对时可以先承认分享的目标，再指出具体缺口：“我理解你想让更多人参与。不过，摘要中‘只要’把删名写成唯一充分条件，与会议的限定不符。”这比“你根本没听懂”更便于修正：它针对可核对的句子，不猜动机。礼貌不等于放弃实质异议；模糊地说再考虑，也不能说明哪里要改。",
        "Khi kiểm tra, có thể công nhận mục tiêu chia sẻ rồi chỉ thiếu sót cụ thể: “Tôi hiểu bạn muốn nhiều người tham gia hơn. Nhưng 只要 trong tóm tắt biến bỏ tên thành điều kiện duy nhất đã đủ, không khớp giới hạn của cuộc họp”. Cách ấy dễ sửa hơn “bạn chẳng hiểu gì”, vì nhắm vào câu có thể đối chiếu, không đoán động cơ. Lịch sự không có nghĩa bỏ ý kiến phản đối thực chất; nói mơ hồ rằng hãy cân nhắc thêm cũng chưa chỉ ra cần sửa chỗ nào.",
        "During checking, acknowledge the aim before naming the gap: “I understand that you want more people to join. However, 只要 makes removing names the sole sufficient condition, unlike the meeting's qualification.” This invites correction more effectively than saying the other person understood nothing. It addresses a checkable sentence rather than guessing motives. Politeness retains a substantive objection; a vague request to think again does not identify what needs changing.",
      ],
      [
        "改写可说：“会上讨论了先制作内部样片，并保留必要语境，再请涉及成员确认公开片段。陈禾愿意试行这个步骤，但未授权直接发布；未发言者的态度尚不清楚。”即使删名，也需要检查语境和确认范围。记录暂时共识时，应同时留下未决事项，不能把没有继续争论当成全体同意。",
        "Có thể sửa thành: “Cuộc họp bàn làm bản mẫu nội bộ trước, giữ văn cảnh cần thiết, rồi nhờ thành viên liên quan xác nhận các đoạn công khai. Trần Hòa sẵn lòng thử bước đó nhưng chưa cho phép đăng ngay; thái độ người không phát biểu chưa rõ”. Dù bỏ tên vẫn phải kiểm tra văn cảnh và phạm vi được xác nhận. Ghi đồng thuận tạm thời cần kèm việc chưa quyết; không tiếp tục tranh luận không đồng nghĩa tất cả đã đồng ý. Bản sửa giữ cả phần có thể hành động và giới hạn của nó.",
        "A revision can report an internal sample retaining necessary context, followed by confirmation of public extracts by the members involved. Chen is willing to try that process but has not authorized direct publication; silent members' views are unknown. Even with names removed, context and confirmed scope need checking. A provisional agreement should record unresolved matters too. The absence of further argument does not mean unanimous approval; the revision preserves action and its limits.",
      ],
      [
        "若有人仍把保留条件听成拒绝一切，可用“不是不……而是……”重述，再邀请对方复述下一步。口头停顿与重音能让转折更清楚，但不能代替明确条件。摘要须可追溯，修订应告知成员。这里练的是协商语言与准确转述，不据虚构对话推定真实活动的法律许可或人格。",
        "Nếu có người vẫn hiểu điều kiện giữ lại là từ chối mọi thứ, dùng 不是不…而是… để nói lại, rồi mời họ diễn đạt bước tiếp theo bằng lời mình. Ngắt và nhấn giúp nghe rõ chuyển ý, nhưng không thay cho điều kiện cụ thể. Tóm tắt phải truy được về lời nói; khi sửa cũng báo cho thành viên. Bài này luyện ngôn ngữ thương lượng và thuật ý chính xác, không suy từ hội thoại hư cấu ra quyền pháp lý của hoạt động thật hoặc tính cách của người tham gia.",
        "If a qualification is still heard as total rejection, use 不是不…而是… and invite the other person to restate the next step. Pauses and stress clarify the turn but cannot replace explicit conditions. Summaries should be traceable to contributions, and members should be told of revisions. This is practice in negotiation language and faithful reporting, not a basis for legal permission in a real event or judgments about participants' character.",
      ],
    ],
    explanation: [
      "Giữ phạm vi đồng ý và bất đồng khi người nói bị ngắt; dùng phản biện lịch sự có chỗ cần sửa rõ, thay vì suy động cơ hoặc xem im lặng là đồng ý.",
      "Preserve the scope of agreement and disagreement across interruption; make polite objections specific rather than guessing motives or treating silence as consent.",
      "在打断与转述中保留赞同和异议的范围；礼貌指出可修正之处，不猜动机或将沉默视为同意。",
    ],
    objectives: [
      [
        "Nhận ra câu nhượng bộ, lời bị ngắt và sự thay đổi phạm vi trong bản tóm tắt.",
        "Recognize concession, interrupted turns and changes of scope in a summary.",
        "识别让步、被打断话轮及摘要中的范围变化。",
      ],
      [
        "Phản đối một câu cụ thể, nói lại điều kiện và kiểm tra người nghe hiểu bước tiếp theo.",
        "Object to a specific sentence, restate conditions and check the listener's understanding of the next step.",
        "针对具体句子提出异议，重述条件并确认听者理解下一步。",
      ],
    ],
    points: [
      {
        title: [
          "Không phải không… mà là…",
          "不是不…而是…: repairing a presumed refusal",
          "用“不是不……而是……”修正拒绝推断",
        ],
        explanation: [
          "不是不愿意 phủ nhận cách hiểu không sẵn lòng, rồi 而是 nêu điều quan tâm thật. Không được suy người nói chấp nhận mọi phương án; phải giữ điều kiện cụ thể ở vế sau. Nó khác phủ định đơn không muốn.",
          "不是不愿意 rejects presumed unwillingness, then 而是 introduces the actual concern. It does not accept every proposal: preserve the specific condition in the second clause. This is different from a simple statement of unwillingness.",
          "“不是不愿意”否定被推定的拒绝，“而是”引出真正顾虑；不能据此推定接受所有方案，应保留后半句的具体条件。它不同于直接表达不愿意。",
        ],
        examples: [
          [
            "我不是不愿意分享，而是想先确认语境。",
            "Wǒ bú shì bú yuànyì fēnxiǎng, érshì xiǎng xiān quèrèn yǔjìng.",
            "Không phải tôi không muốn chia sẻ, mà tôi muốn xác nhận văn cảnh trước.",
            "It's not that I don't want to share; I want to check the context first.",
          ],
          [
            "这不是不支持合作，而是需要明确范围。",
            "Zhè bú shì bù zhīchí hézuò, érshì xūyào míngquè fànwéi.",
            "Đây không phải không ủng hộ hợp tác, mà là cần làm rõ phạm vi.",
            "This is not a lack of support for collaboration; its scope needs clarifying.",
          ],
        ],
      },
      {
        title: [
          "恐怕: làm nhẹ bất đồng nhưng vẫn nói rõ",
          "恐怕: softening a specific disagreement",
          "“恐怕”缓和具体异议",
        ],
        explanation: [
          "Trong 恐怕还不能…, 恐怕 đặt nhận định thận trọng trước kết luận; theo văn cảnh này không phải sợ hãi. Nêu lý do sau câu nhẹ để người nghe biết sửa gì. Đừng dùng nó để biến khẳng định chưa có chứng cứ thành đúng.",
          "In 恐怕还不能…, 恐怕 presents a cautious judgment rather than fear in this context. Follow the softened claim with its reason so the listener can revise something concrete. A hedge does not validate an unsupported assertion.",
          "在“恐怕还不能……”中，恐怕引出谨慎判断，此处不是恐惧。缓和后须说明理由，让听者知道如何修改；语气委婉不能使无据判断变成事实。",
        ],
        examples: [
          [
            "恐怕删名还不能解决语境问题。",
            "Kǒngpà shānmíng hái bù néng jiějué yǔjìng wèntí.",
            "E là bỏ tên vẫn chưa giải quyết vấn đề văn cảnh.",
            "I'm afraid removing names may not resolve the context issue.",
          ],
          [
            "我理解你的目标，不过这段摘要恐怕需要修改。",
            "Wǒ lǐjiě nǐ de mùbiāo, búguò zhè duàn zhāiyào kǒngpà xūyào xiūgǎi.",
            "Tôi hiểu mục tiêu của bạn, nhưng e là đoạn tóm tắt này cần sửa.",
            "I understand your aim, but this summary may need revision.",
          ],
        ],
      },
    ],
    vocabulary: [
      [
        "话轮",
        "huàlún",
        "lượt lời trong hội thoại",
        "a conversational turn",
        "交谈中一人发言的轮次",
      ],
      ["重叠", "chóngdié", "chồng lên nhau", "overlap", "两个过程同时出现"],
      [
        "转述",
        "zhuǎnshù",
        "thuật lại lời",
        "report another's words",
        "用自己的话传达他人所说",
      ],
      [
        "顾虑",
        "gùlǜ",
        "điều băn khoăn",
        "a concern or reservation",
        "行动前担心的问题",
      ],
      [
        "语境",
        "yǔjìng",
        "văn cảnh",
        "context of an utterance",
        "话语所处的前后内容与场合",
      ],
      [
        "剪辑",
        "jiǎnjí",
        "cắt ghép bản ghi",
        "edit recorded material",
        "选择并连接录制片段",
      ],
      [
        "缓和",
        "huǎnhé",
        "làm nhẹ sự căng thẳng",
        "soften tension or tone",
        "使语气或关系不那么强硬",
      ],
      [
        "样片",
        "yàngpiàn",
        "bản mẫu để xem trước",
        "a preview sample",
        "供事先查看的片段",
      ],
      [
        "涉及",
        "shèjí",
        "liên quan đến",
        "involve or concern",
        "与某人某事相关",
      ],
      [
        "草拟",
        "cǎonǐ",
        "soạn bản nháp",
        "draft for discussion",
        "先写出待修改的文本",
      ],
      [
        "充分",
        "chōngfèn",
        "đủ để đạt điều được nói",
        "sufficient",
        "足以支持某个结果",
      ],
      ["实质", "shízhì", "nội dung thực chất", "substance", "真正涉及的内容"],
      [
        "共识",
        "gòngshí",
        "nhận định chung",
        "a shared understanding",
        "各方共同认可的认识",
      ],
      ["未决", "wèijué", "chưa quyết định", "unresolved", "尚未作出决定"],
      [
        "追溯",
        "zhuīsù",
        "truy về nguồn",
        "trace back to a source",
        "回到原先依据进行核查",
      ],
      [
        "人格",
        "réngé",
        "tư cách hoặc tính cách một người",
        "a person's character",
        "个人整体的品格与性格",
      ],
    ],
    questions: [
      [
        "陈禾开始说“我没意见”时，明确赞同的范围是什么？",
        ["组内回顾所用的录音", "编辑独自决定公开所有片段", "删名后无条件发布"],
        0,
        "陈禾先说的是内部回顾，公开的转折还没说完；不能扩大到发布许可。",
      ],
      [
        "重叠发言中的“对”为什么不能证明陈禾已同意公开？",
        [
          "所有重叠话语都没有任何意义",
          "它由许帆说出，陈禾没有确认其代表自己的意见",
          "主持人已经禁止公开讨论",
        ],
        1,
        "要保留说话主体及后续修正；既不能转给陈禾，也不能说所有重叠发言均无意义。",
      ],
      [
        "摘要中的“大家”主要遗漏了什么限制？",
        [
          "所有人都明确反对制作内部样片",
          "未发言者的沉默已经证明反对",
          "未发言者的态度未知，不能算作赞同",
        ],
        2,
        "材料未说明沉默原因，赞成或反对都不能从沉默直接推出。",
      ],
      [
        "陈禾说“恐怕还不能解决我的顾虑”在这里主要起什么作用？",
        [
          "缓和具体异议，再说明语境问题",
          "表示害怕许帆这个人",
          "宣布所有剪辑都一定歪曲意思",
        ],
        0,
        "此处是谨慎判断与礼貌不同意见，后面具体说明孤立片段可能改变话题。",
      ],
      [
        "怎样改写“只要删去姓名，就可以公开”更符合会议限定？",
        [
          "即使删名也永远不能分享任何材料",
          "即使删名，也仍需检查语境并确认公开范围",
          "只要成员看过，就视为同意任何发布",
        ],
        1,
        "删名有帮助但不充分；会议仍留有语境与范围确认，未排除所有分享。",
      ],
      [
        "哪种会后说明同时准确且便于采取下一步？",
        [
          "编辑已获全体授权，马上发布",
          "每人各有意见，所以无法说明任何安排",
          "先试内部样片，保留语境，再确认可公开片段与未决事项",
        ],
        2,
        "有限的程序赞同可被记录，但未授权直接发布且未发言者态度不明。",
      ],
    ],
    typing: [
      "用乱序片段重组修正拒绝推断的句子，以我作主语，不加词语：而是想先确认语境／我／不是不愿意分享。",
      "我不是不愿意分享而是想先确认语境",
      "不是不愿意否定全面拒绝的推断，而是引出需要先确认的具体事项。",
    ],
    pronunciation: [
      [
        "我不是不愿意分享，而是想先确认语境。",
        "Wǒ bú shì bú yuànyì fēnxiǎng, érshì xiǎng xiān quèrèn yǔjìng.",
        "Ngắt nhẹ sau 分享, nhấn 而是 và 先 để người nghe nhận điều kiện. 不 trong 不是 trước 是 thanh bốn nối lời đọc bú; trong 不愿意, trước 愿 thanh bốn cũng đọc bú. Đây là đối lập ngữ nghĩa, không phải nói lớn hơn để thắng lời.",
        "Pause lightly after 分享 and stress 而是 and 先 to make the condition audible. 不 before fourth-tone 是 and 愿 becomes bú in connected speech. This is a contrast of meaning, not an instruction to overpower the other speaker.",
        "分享后稍停，突出而是与先，让条件听得清；不在四声是、愿前连读bú。语义对比不是提高音量压过对方。",
      ],
      [
        "这个办法有帮助，恐怕还不能解决我的顾虑。",
        "Zhège bànfǎ yǒu bāngzhù, kǒngpà hái bù néng jiějué wǒ de gùlǜ.",
        "Tách công nhận ở vế đầu với giới hạn sau 恐怕; giữ 还不能 để tránh nghe như đã đủ. 的 đọc nhẹ de, không kéo từng âm thành một câu thiếu mạch. 恐怕 làm nhẹ ý kiến, nhưng điều băn khoăn vẫn phải nói thành lời.",
        "Separate the initial acknowledgment from the limit after 恐怕; retain 还不能 so the listener does not hear sufficiency. 的 is light de. Keep connected phrasing rather than isolating every syllable. A softened reservation still needs to be stated explicitly.",
        "前半承认后半限定，读清还不能以免听成已经充分；的轻读de，保持意群而非逐音切碎。恐怕缓和语气，顾虑仍须明确说出。",
      ],
    ],
    writing: {
      prompt: [
        "Viết 220–500 chữ Hán sửa bản tóm tắt Ất dựa vào Giáp: tách nội bộ/công khai, thuật đúng phạm vi đồng ý và điều chưa quyết. Sau bản sửa, chỉ ra vì sao chỉ bỏ tên chưa đủ; không gán động cơ cho Hứa Phàm.",
        "Write 220–500 Han characters revising B from A: distinguish internal/public use and report the scope of agreement and unresolved matters. Explain why removing names is insufficient, without assigning Xu a motive.",
        "依据甲写220—500汉字修订乙，区分内部与公开，保留赞同范围与未决事项，再说明删名为何不充分，不猜许帆动机。",
      ],
      model:
        "会上先讨论组内回顾的录音，再讨论是否公开片段。陈禾对前项没意见，但公开的转折被打断；许帆说的对不能代替陈禾确认。陈禾不是不愿意分享，而是想先检查选段与前后语境。删名有帮助，却不能解决回应被剪离问题的顾虑。主持人提议先做内部样片，保留必要提问，让涉及成员查看，再确认哪些可以公开。陈禾愿意试这一步，并说明看过不等于同意发布。未发言者态度不明，不能纳入全体支持。因此摘要应删除删名就可公开、由编辑自行决定的表述，记录程序赞同及未决范围。即使删名，也仍需检查语境和具体确认。我指出的是两份文本可核对的差别，不推断许帆故意误导。修订后宜告知成员，并在确认前维持内部用途。",
      rubric: [
        [
          "Giữ chủ thể lời nói và phạm vi đồng ý; không gộp người im lặng vào mọi người.",
          "Preserve speakers and scope of agreement; do not count silent members as everyone.",
          "保留说话主体与赞同范围，不把沉默者计入全体同意。",
        ],
        [
          "Nêu bước mẫu nội bộ, văn cảnh và xác nhận phạm vi; không biến đã xem thành cho phép đăng.",
          "State the internal sample, context and scope confirmation; do not turn viewing into permission.",
          "说明内部样片语境与范围确认，不将看过改成发布许可。",
        ],
        [
          "Dùng câu đối lập và giới hạn có lý do; sửa câu cụ thể, không kết luận động cơ/tính cách.",
          "Use reasoned contrast and qualification; revise specific wording without judging motive or character.",
          "对比限定有理由，针对具体表述，不判断动机或人格。",
        ],
      ],
    },
    speaking: {
      prompt: [
        "Đóng vai Trần Hòa trả lời Hứa Phàm: công nhận mục tiêu chia sẻ, sửa ý rằng bạn phản đối mọi việc, nêu thiếu sót của tóm tắt và bước thử có điều kiện. Cuối cùng mời người kia nói lại điều sẽ làm trước.",
        "As Chen, acknowledge Xu's sharing aim, repair the assumption of total refusal, name the summary's gap and offer a conditional trial. End by inviting Xu to restate what happens first.",
        "扮陈禾回应许帆，承认分享目标，修正全面拒绝推断，指出摘要缺口并提出有条件试行，最后请对方复述先做什么。",
      ],
      model:
        "我理解你想把精彩讨论分享给更多人，这个目标我愿意继续商量。我不是不愿意分享，而是想先确认选段有没有保留前一个问题，否则回应可能听成我在说另一件事。删名确实有帮助，恐怕还不能解决这个顾虑。摘要里只要删名就可以公开，把它写成了充分条件；我在会上没有这样同意，也没有让编辑独自决定发布。我可以试先做内部样片，保留必要语境，请涉及成员看过后确认可公开的范围。看过不等于同意，未发言的人也需要另行询问，不能从沉默推定态度。我们先修订摘要并告知成员，再走确认步骤好吗？你能用自己的话说一下先做什么、哪些事尚未决定吗？这样是核对彼此理解，不是要证明谁的动机不好。",
      rubric: [
        [
          "Công nhận mục tiêu rồi nêu băn khoăn thật, không dùng lời mềm để bỏ điều kiện.",
          "Acknowledge the aim and name the actual concern without softening away the condition.",
          "先承认目标再说明真实顾虑，不因委婉而取消条件。",
        ],
        [
          "Chỉ đúng câu tóm tắt sai phạm vi, trình bước thử và điều chưa quyết với chủ thể rõ.",
          "Identify the summary's scope error and state the trial and unresolved matters with clear actors.",
          "指出摘要范围错误，明确主体与试行未决事项。",
        ],
        [
          "Nhịp công nhận/chuyển ý/đề nghị rõ; lời mời nói lại kiểm tra hiểu, không ép đồng ý.",
          "Make acknowledgment, turn and proposal audible; invite restatement to check understanding, not force agreement.",
          "承认转折建议节奏清楚，邀请复述核对理解而非强迫赞同。",
        ],
      ],
    },
    review: [
      [
        "Che nguồn rồi nhớ ai nói 对, câu nào chưa nói hết, ba khác biệt giữa tóm tắt với hội thoại và một điều còn chưa biết.",
        "Hide the sources and recall who said 对, the unfinished clause, three summary/dialogue differences and one unknown.",
        "遮来源回忆谁说对、哪句未完、摘要与对话三处差别及一个未知。",
      ],
      [
        "Thu một phản biện lịch sự cho tình huống họp khác: công nhận mục tiêu, chỉ câu cần sửa, nêu điều kiện và mời nói lại. Nghe lại xem điều kiện còn rõ không.",
        "Record a polite objection for another meeting: acknowledge the aim, name wording to revise, state a condition and invite restatement. Replay to check that the condition remains clear.",
        "为另一会议录礼貌异议，承认目标指出待改句说明条件邀请复述，回听检查条件是否清楚。",
      ],
    ],
  },
  {
    title: [
      "Dòng sông không hứa",
      "The river that made no promise",
      "没有答应的河流",
    ],
    paragraphs: [
      [
        "朗读展为短诗配导读。下列诗歌、节目说明与读者评论为虚构原创，不对应真实事件。任务不是寻找作者隐藏的生平，而是观察词语、意象及语气怎样形成不同理解。导读可以提出读法，但须让观众看到依据，也留下文本没有确定的部分。",
        "Một triển lãm đọc thơ nhỏ chuẩn bị lời dẫn cho một bài ngắn. Bài thơ, ghi chú chương trình và bình luận độc giả dưới đây đều là sáng tác hư cấu; nhân vật và cảnh không ứng với sự kiện thật. Nhiệm vụ không phải tìm tiểu sử tác giả giấu sau chữ, mà quan sát từ ngữ, hình ảnh và giọng tạo những cách hiểu khác nhau. Lời dẫn có thể đề xuất cách đọc, nhưng phải cho khách thấy căn cứ và giữ những phần văn bản chưa xác định.",
        "A small poetry-reading exhibition is preparing a guide for a short poem. The poem, program note and reader response are original fiction, with no corresponding real events or people. The task is to examine how words, imagery and tone produce different readings, rather than search for a hidden biography. A guide may offer an interpretation but should show its basis and preserve what the text leaves uncertain.",
      ],
      [
        "来源甲包含节目说明与诗的全文：“末班车把灯留在河边，／我把没说出口的话折成船。／水没有答应送到谁的窗前，／只是让它慢慢离开我的手。”节目说明称录音在室内完成，没有加入现场水声；末行拟稍放慢。斜线标出分行，不是叙述中的实物。诗中“我”也不能直接等同作者本人。",
        "Nguồn Giáp gồm ghi chú chương trình và toàn bài: “Chuyến xe cuối để ánh đèn lại bên sông, / Tôi gấp lời chưa nói thành con thuyền. / Nước không hứa đưa tới trước cửa sổ của ai, / Chỉ để nó chậm rãi rời tay tôi”. Ghi chú nói bản thu làm trong phòng, không thêm tiếng nước tại hiện trường; dự định đọc dòng cuối hơi chậm. Dấu gạch chỉ chỗ xuống dòng, không phải đồ vật trong câu chuyện. Cái tôi trữ tình cũng không tự đồng nhất với tác giả.",
        "Source A supplies the program note and full poem: “The last bus leaves its lights beside the river; / I fold unspoken words into a boat. / The water has not promised to bring it to anyone's window; / It only lets it slowly leave my hand.” The note specifies an indoor recording without on-site water sounds and proposes slowing the final line slightly. Slashes mark verse breaks, not objects; the lyric speaker is not automatically the author.",
      ],
      [
        "诗把不能触摸的“话”写成可以折叠的船，末班车与灯又给出离开时的场景。这些意象可让人联想到迟来的表达，但诗没有说话要送给谁，也未交代是否是一封信。水被赋予答应的能力，却没有作出承诺。没有承诺不等于明确拒绝，更不能据窗前便确定某段爱情故事的结局。",
        "Bài thơ biến lời vốn không sờ được thành thuyền có thể gấp; chuyến xe cuối và ánh đèn tạo cảnh lúc rời đi. Hình ảnh ấy có thể gợi sự bày tỏ đến muộn, nhưng thơ không nói lời gửi ai và không xác định đó là lá thư. Nước được gán khả năng hứa nhưng chưa hứa. Chưa có lời hứa không đồng nghĩa từ chối rõ ràng; chỉ từ cửa sổ cũng không thể chốt kết cục một câu chuyện tình. Những suy diễn ấy cần được gọi đúng là cách đọc.",
        "Untouchable words become a foldable boat, while the last bus and lights place us at a departure. The imagery may suggest delayed expression, but neither an addressee nor an actual letter is established. Water is given the ability to promise yet makes no promise. That differs from explicit refusal. A window alone cannot establish the ending of a love story; such additions need to be identified as interpretation rather than events in the poem.",
      ],
      [
        "来源乙是读者评论：“水替说话者完成了告白，末行的慢慢证明对方最后收到了心意。室外水声让人置身真实河岸。”它注意到诗有表达与离手的动作，这个观察值得保留；但收到了扩大了诗的范围，水声又与节目说明相反。评论有感染力，并不意味着细节都来自作品。",
        "Nguồn Ất là bình luận: “Nước giúp người nói hoàn thành lời thổ lộ; từ 慢慢 ở cuối chứng minh người kia cuối cùng nhận được tâm ý. Tiếng nước ngoài trời đưa người nghe tới bờ sông thật”. Bình luận nhận ra hành động bày tỏ và rời tay; quan sát ấy nên giữ. Nhưng “đã nhận” mở rộng điều thơ nói, còn tiếng nước trái ghi chú. Sức gợi cảm không bảo đảm mọi chi tiết đều từ tác phẩm. Cần tách quan sát có căn cứ với phần độc giả thêm vào.",
        "Source B is a reader response: “The water completes the speaker's confession; 慢慢 proves the other person eventually receives it. Outdoor water sounds put listeners on a real riverbank.” Its attention to expression and release is worth preserving. Receipt, however, exceeds the poem, and the claimed sound contradicts the note. An evocative response does not guarantee that all its details come from the work. Separate its grounded observation from added claims.",
      ],
      [
        "另一读法可把离手看作暂时放下，不保证消息到达。所谓放下也未必是不再关心：慢慢延长了动作，仍让人感到犹豫或不舍。这里的也许用于承认解释空间，不能把任何想象都说成同样有据。提出第二种读法，应说明它怎样回应没有答应与只是，而不是只换一个情绪标签。",
        "Một cách đọc khác coi rời tay là tạm buông xuống, không bảo đảm tin đến nơi. Buông cũng chưa hẳn hết quan tâm: 慢慢 kéo dài động tác, còn gợi do dự hoặc lưu luyến. Từ “có thể” thừa nhận khoảng giải thích, chứ không biến mọi tưởng tượng thành có căn cứ ngang nhau. Cách đọc thứ hai phải nói nó đáp 没有答应 và 只是 thế nào, không chỉ đổi nhãn cảm xúc. Nhận phần chưa rõ vẫn đi cùng trách nhiệm đối chiếu chữ trong bài.",
        "Another reading treats release as temporarily letting go, without guaranteeing delivery. Letting go need not mean no longer caring: 慢慢 prolongs the movement and can suggest hesitation or attachment. “Perhaps” acknowledges interpretive space rather than making every invention equally grounded. A second reading should explain its relation to 没有答应 and 只是, not merely replace one emotional label with another. Uncertainty still requires attention to the words.",
      ],
      [
        "导读若面向初学者，可以解释折成船的比喻，同时保留诗句，让他们比较字面与联想。换言之，它帮助进入文本，不替诗补写投递成功的后续。把河写成有意志的角色是拟人，不是现场事实报告；听众想象到水声，也不等于录音真的含有水声。解释与材料信息应分开标明。",
        "Nếu lời dẫn dành cho người mới, có thể giải thích ẩn dụ gấp thành thuyền nhưng vẫn giữ câu thơ để họ so nghĩa đen và liên tưởng. Nói cách khác, lời dẫn giúp bước vào văn bản, không viết thêm đoạn giao thành công. Viết sông như có ý chí là nhân hóa, không phải báo cáo hiện trường; người nghe tưởng tượng tiếng nước cũng không có nghĩa bản thu chứa tiếng ấy. Cần ghi riêng phần giải thích và thông tin về tài liệu để tránh nhầm cảm nhận với dữ kiện.",
        "For beginners, a guide can explain folding words into a boat while retaining the original line for comparison. In other words, it enables access without supplying a successful-delivery sequel. Giving a river agency is personification, not a factual field report. Imagined water sounds do not prove their presence in a recording. Mark interpretive explanation separately from information about the material so that a listener's response is not mistaken for a production fact.",
      ],
      [
        "朗读时可在分行处稍停，让没有答应与只是听得分明；不过分行不要求等长停顿。若把慢慢读得过分沉重，可能使一种悲伤读法盖过其他可能。倒是保持清楚的意群，再比较不同节奏，能帮助听者发现语气的影响。节目拟放慢不是诗本身规定的唯一正确表演。",
        "Khi đọc, có thể ngắt nhẹ ở dòng để nghe rõ 没有答应 và 只是; xuống dòng không bắt buộc mọi lần ngắt dài như nhau. Nếu đọc 慢慢 quá nặng, một cách hiểu buồn có thể lấn các khả năng khác. Ngược lại, giữ cụm nghĩa rõ rồi so các nhịp sẽ giúp nhận ra giọng tác động ra sao. Dự định đọc chậm trong chương trình không phải bài thơ quy định một trình diễn đúng duy nhất. Cần phân biệt lựa chọn người đọc với chữ nguyên tác.",
        "A slight pause at a verse break can distinguish 没有答应 and 只是, but every break need not have equal length. Excessive heaviness on 慢慢 may let a sad interpretation eclipse other possibilities. Clear meaning groups followed by comparison of rhythms can reveal the effect of delivery. The program's planned slowing is not the poem prescribing one uniquely correct performance. Distinguish a reader's choice from the original words.",
      ],
      [
        "导读应简短引诗，保留乙的观察，改正收件与水声的断言，再提供一种有据而未封闭的解释。可以邀请观众说出支持自己读法的词语，不要求情绪统一。准确不是消除想象，而是区分文本、节目资料与个人联想，使不同理解仍有可共同讨论的起点。",
        "Lời dẫn cuối nên trích ngắn bài, giữ quan sát hợp lệ của Ất, sửa khẳng định về người nhận và tiếng nước, rồi đưa một cách giải thích có căn cứ nhưng không khép kín. Có thể mời khách nêu từ hỗ trợ cách đọc của họ, không buộc cảm xúc giống nhau. Chính xác không xóa tưởng tượng, mà tách văn bản, thông tin chương trình và liên tưởng cá nhân, để những cách hiểu khác vẫn có điểm xuất phát chung cho thảo luận. Chữ được trích phải giữ đúng chủ thể.",
        "The final guide should quote briefly, retain B's useful observation, correct receipt and sound claims, and offer a grounded but open reading. Invite visitors to identify words supporting their own response rather than require uniform emotion. Accuracy does not eliminate imagination: it distinguishes the text, program information and personal association, providing a shared starting point for different interpretations. Quoted wording should preserve who speaks.",
      ],
    ],
    explanation: [
      "Đọc hình ảnh và nhân hóa qua chữ có mặt, tách cái tôi trữ tình với tác giả và liên tưởng với thông tin bản thu; diễn đạt cách hiểu có căn cứ mà vẫn giữ khoảng mở.",
      "Read imagery and personification through actual wording, separating the lyric speaker from the author and association from recording facts; offer a grounded yet open interpretation.",
      "依据词语解读意象与拟人，区分抒情主体和作者、联想与录音资料，提出有据而开放的理解。",
    ],
    objectives: [
      [
        "So sánh cách hiểu bài thơ mà không bổ sung người nhận, kết cục hay hiệu ứng âm thanh chưa có.",
        "Compare readings without adding an unestablished recipient, ending or sound effect.",
        "比较诗歌读法，不补造未确定的收件人、结局或音效。",
      ],
      [
        "Viết và đọc lời dẫn ngắn, giải thích ẩn dụ, giữ nguyên câu thơ và phân biệt diễn giải với dữ kiện.",
        "Write and deliver a short guide explaining metaphor, retaining original lines and separating interpretation from facts.",
        "写并朗读简短导读，解释比喻保留原句，区分阐释与资料事实。",
      ],
    ],
    points: [
      {
        title: [
          "换言之: diễn đạt lại, không thêm kết cục",
          "换言之: reformulate without adding an outcome",
          "“换言之”改述而非添加结局",
        ],
        explanation: [
          "换言之 báo cách nói khác của cùng ý, nên giữ phạm vi, chủ thể và độ chắc. Nó không cho phép chuyển chưa hứa giao thành chắc đã nhận. Khi lời dễ hiểu hơn cũng phải giữ điều chưa xác định trong câu nguồn.",
          "换言之 signals another formulation of the same idea, preserving scope, speaker and certainty. It cannot turn no delivery promise into definite receipt. An accessible paraphrase must retain what remains unspecified in the source.",
          "“换言之”以不同表达重述同一意思，应保留范围、主体与确定程度；不能把未承诺送达改成已经收到，通俗化也须保留原话未定之处。",
        ],
        examples: [
          [
            "水没有作出承诺；换言之，送达仍未确定。",
            "Shuǐ méiyǒu zuòchū chéngnuò; huànyánzhī, sòngdá réng wèi quèdìng.",
            "Nước chưa hứa; nói cách khác, việc tới nơi vẫn chưa xác định.",
            "The water made no promise; in other words, delivery remains uncertain.",
          ],
          [
            "导读帮助理解；换言之，它不是续写。",
            "Dǎodú bāngzhù lǐjiě; huànyánzhī, tā bú shì xùxiě.",
            "Lời dẫn giúp hiểu; nói cách khác, nó không phải viết tiếp câu chuyện.",
            "A guide supports understanding; in other words, it is not a sequel.",
          ],
        ],
      },
      {
        title: [
          "倒是: chuyển sang cách nghĩ khác dự kiến",
          "倒是: turning to an alternative expectation",
          "“倒是”转向另一种预期",
        ],
        explanation: [
          "倒是 trong đoạn đọc chuyển từ đọc quá nặng sang lựa chọn giữ cụm nghĩa rõ, có sắc thái trái điều đang kỳ vọng. Phải xét ý trước sau; 倒 không luôn chỉ động tác ngã. Nêu lý do của hướng khác, không xem từ chuyển ý là chứng minh.",
          "倒是 here turns from over-heavy delivery to clear meaning groups, against the preceding expectation. Context matters: 倒 does not always mean falling. Explain the alternative's basis; a contrast marker alone proves no interpretation.",
          "此处“倒是”从过度沉重转向清楚意群，带与前述预期不同的意味；须结合前后文，倒不总指倒下。应解释另一选择的依据，转折词本身不证明读法。",
        ],
        examples: [
          [
            "未必越慢越好，倒是意群清楚更重要。",
            "Wèibì yuè màn yuè hǎo, dàoshì yìqún qīngchu gèng zhòngyào.",
            "Không hẳn càng chậm càng tốt; trái lại, cụm nghĩa rõ quan trọng hơn.",
            "Slower is not necessarily better; clear meaning groups matter more.",
          ],
          [
            "我原以为诗写送达，倒是末行让我注意放手。",
            "Wǒ yuán yǐwéi shī xiě sòngdá, dàoshì mòháng ràng wǒ zhùyì fàngshǒu.",
            "Tôi ban đầu tưởng thơ nói tới nơi; ngược lại, dòng cuối khiến tôi chú ý buông tay.",
            "I initially expected delivery, but the last line drew my attention to letting go.",
          ],
        ],
      },
    ],
    vocabulary: [
      [
        "导读",
        "dǎodú",
        "lời hướng dẫn đọc",
        "a reading guide",
        "帮助进入文本的说明",
      ],
      [
        "意象",
        "yìxiàng",
        "hình ảnh gợi ý nghĩa trong tác phẩm",
        "a meaningful literary image",
        "作品中承载意味的形象",
      ],
      [
        "抒情",
        "shūqíng",
        "biểu đạt cảm xúc",
        "express feeling in literature",
        "表达情感",
      ],
      [
        "比喻",
        "bǐyù",
        "so sánh hình ảnh hoặc ẩn dụ",
        "figurative comparison or metaphor",
        "借另一事物表现某种特点",
      ],
      ["拟人", "nǐrén", "nhân hóa", "personification", "赋予非人事物人的能力"],
      [
        "联想",
        "liánxiǎng",
        "liên tưởng",
        "association of ideas",
        "由一事物想到另一事物",
      ],
      [
        "告白",
        "gàobái",
        "lời bày tỏ tâm ý",
        "a confession or disclosure",
        "表达内心想法",
      ],
      [
        "感染力",
        "gǎnrǎnlì",
        "sức tác động cảm xúc",
        "emotional appeal",
        "引发感受的力量",
      ],
      [
        "不舍",
        "bùshě",
        "lưu luyến không muốn rời",
        "reluctance to part",
        "不愿分离的感受",
      ],
      [
        "后续",
        "hòuxù",
        "phần tiếp theo",
        "a subsequent development",
        "之后发生的部分",
      ],
      [
        "投递",
        "tóudì",
        "gửi giao tới người nhận",
        "deliver a message or item",
        "向接收处送交",
      ],
      [
        "意群",
        "yìqún",
        "cụm từ tạo một đơn vị nghĩa",
        "a meaning group in delivery",
        "表达中相连的意义单位",
      ],
      [
        "沉重",
        "chénzhòng",
        "nặng nề",
        "heavy in feeling or tone",
        "情绪或语气分量较重",
      ],
      [
        "阐释",
        "chǎnshì",
        "giải thích ý nghĩa",
        "interpret and explain",
        "说明含义与理解依据",
      ],
      [
        "字面",
        "zìmiàn",
        "nghĩa trên mặt chữ",
        "literal wording",
        "词句直接表达的意思",
      ],
      [
        "分行",
        "fēnháng",
        "chia thành các dòng thơ",
        "verse line division",
        "把诗句分成不同行",
      ],
    ],
    questions: [
      [
        "来源甲中的“我”应怎样理解？",
        [
          "节目说明已确认是作者真实经历",
          "先作为诗中的抒情主体，不直接等同作者",
          "必然是评论乙的读者",
        ],
        1,
        "材料明确为虚构；文本声音与作者本人不能直接合并。",
      ],
      [
        "把“话”折成“船”主要怎样形成意义？",
        [
          "报告一种已证实的寄信技术",
          "证明话真的能变成可触摸物体",
          "把抽象表达写成可放手的形象",
        ],
        2,
        "比喻连接话与船的形象，不是技术或物理事实。",
      ],
      [
        "对“水没有答应”的准确理解是什么？",
        [
          "未作送达承诺，不等于明确拒绝或已经送达",
          "对方已收到，只是不回信",
          "水已明确拒绝，任何放手都失败",
        ],
        0,
        "没有承诺限定结果，不替诗补收件情节或拒绝事件。",
      ],
      [
        "乙的哪项观察可保留，同时需要限定？",
        [
          "室外真实水声与节目说明相符",
          "诗有表达与离手动作，但未证实对方收到",
          "慢慢唯一证明开心结局",
        ],
        1,
        "表达与离手在诗句中；收到了和现场水声没有相应依据。",
      ],
      [
        "哪句话恰当地用换言之重述材料？",
        [
          "未答应，换言之一定拒绝了所有表达",
          "没水声，换言之任何听者都不能想象河",
          "录音未加现场水声，换言之联想不能当作音效事实",
        ],
        2,
        "改述保持录音信息与想象的区别，不把未知变成新结论。",
      ],
      [
        "哪种朗读建议保留了文本的解释空间？",
        [
          "分清意群，比较不同节奏，不把拟放慢当唯一正确表演",
          "每处分行都必须停完全相同的秒数",
          "越沉重越慢就越能证明真实失恋",
        ],
        0,
        "节目选择不等于唯一诠释，语气应能比较而非替诗确定生平。",
      ],
    ],
    typing: [
      "按乱序片段重组改述句，以水开头，不加词语：送达仍未确定／换言之／水没有作出承诺。",
      "水没有作出承诺换言之送达仍未确定",
      "换言之保持未承诺的结果限制，不把未定改成拒绝或已收到。",
    ],
    pronunciation: [
      [
        "水没有答应送到谁的窗前，只是让它慢慢离开我的手。",
        "Shuǐ méiyǒu dāying sòngdào shéi de chuāngqián, zhǐshì ràng tā mànmàn líkāi wǒ de shǒu.",
        "Ngắt sau 窗前 để nghe rõ giới hạn 只是; 答应 ở đây dāying, 应 nhẹ, nghĩa hứa nhận việc chứ không phải 应 thanh bốn. Không nuốt 没有; 慢慢 có thể kéo vừa phải, nhưng tốc độ không chứng minh kết cục buồn hay vui.",
        "Pause after 窗前 so the limiting 只是 is clear. 答应 here is dāying with light ying, meaning agree or promise rather than fourth-tone 应. Retain 没有. A modestly prolonged 慢慢 is a delivery choice, not proof of a sad or happy ending.",
        "窗前后停以突出只是；答应读dāying，应轻声，不读四声。没有不能漏读，慢慢可适度放缓，但速度不证明悲喜结局。",
      ],
      [
        "未必越慢越好，倒是意群清楚更重要。",
        "Wèibì yuè màn yuè hǎo, dàoshì yìqún qīngchu gèng zhòngyào.",
        "Giữ hai 越 cho người nghe nhận cấu trúc tăng mức, ngắt trước 倒是 rồi nhấn 意群清楚. 倒 ở đây dào thanh bốn, không phải dǎo nghĩa ngã; 清楚 qīngchu, âm chu nhẹ. Đối lập nằm ở tiêu chí đọc, không ở việc nói lớn.",
        "Keep both 越 audible, pause before 倒是 and emphasize 意群清楚. 倒 here is fourth-tone dào, not dǎo meaning fall. 清楚 is qīngchu with light chu. Contrast the delivery criterion without simply increasing volume.",
        "两个越读清，倒是前停并突出意群清楚；倒读四声dào非倒下的dǎo，清楚的楚轻读chu。对比阅读标准而非单纯加大音量。",
      ],
    ],
    writing: {
      prompt: [
        "Viết lời dẫn 220–500 chữ Hán cho khách mới học: trích ngắn thơ, giữ một quan sát đúng của Ất, sửa hai khẳng định quá mức, giải thích một hình ảnh và mời khách đưa cách đọc có chứng cứ. Không viết thêm cốt truyện hay coi người nói là tác giả.",
        "Write a 220–500-Han guide for beginners: quote briefly, preserve one valid observation from B, correct two overclaims, explain an image and invite evidence-based responses. Do not add plot or identify speaker and author.",
        "为初学观众写220—500汉字导读，短引诗、保留乙一有效观察、修正两项扩大、解释一意象并邀请有据读法，不续写情节或合并主体作者。",
      ],
      model:
        "这首虚构短诗把没说出口的话折成船，让抽象表达变成能离手的形象。末班车与灯提供离开时的场景，可能让人想到迟来的表达，但收件人及具体关系并未确定。乙注意到表达与离手，这个观察有据；不过慢慢不证明对方已经收到，节目说明也说录音在室内且未加现场水声。想象河岸与听到真实音效需要区分。水没有答应不是明确拒绝，而是未承诺送达；换言之，结果仍开放。我倾向把末行读作暂时放下，同时慢慢保留不舍的可能。倒是比较不同节奏，更能看见语气怎样影响理解，而非认定越悲伤越正确。这里的我先是抒情主体，不能直接替作者说明生平。请找支持你读法的词语：我们可以理解不同，但共同从诗句和节目资料出发。",
      rubric: [
        [
          "Giữ từ thơ và ghi chú với chủ thể rõ; sửa đã nhận và tiếng nước, không phủ sạch quan sát đúng.",
          "Retain attributed poem/note wording; correct receipt and water sound without discarding the valid observation.",
          "诗与说明主体清楚，改正收件水声并保留有效观察。",
        ],
        [
          "Giải thích hình ảnh mà không biến nó thành sự kiện vật lý, tác giả thật hoặc cốt truyện thêm.",
          "Explain imagery without turning it into a physical event, real biography or added plot.",
          "解释意象不变成物理事实、真实生平或新增情节。",
        ],
        [
          "Dùng đổi lời giữ độ chắc, nêu cách đọc có chữ hỗ trợ và khoảng mở; lời dẫn dễ hiểu.",
          "Reformulate at the same certainty level, giving textual support and an open point in accessible language.",
          "改述保持确定度，读法有词语依据与开放之处，导读易懂。",
        ],
      ],
    },
    speaking: {
      prompt: [
        "Đóng vai người dẫn triển lãm: đọc hai dòng cuối, rồi giải thích một hình ảnh, đối thoại với bình luận Ất và mời khách so nhịp đọc. Nói rõ lựa chọn trình diễn không quyết định cách hiểu duy nhất.",
        "As an exhibition guide, read the final two lines, explain an image, respond to B and invite rhythm comparison. Clarify that performance choices do not determine a single interpretation.",
        "扮展览导读者读末两行，解释一意象、回应乙并邀观众比较节奏，说明表演选择不确定唯一理解。",
      ],
      model:
        "请听末两行：水没有答应送到谁的窗前，只是让它慢慢离开我的手。我在窗前后稍停，让没有答应与只是的限制分明。诗将话写成船，是把难以触摸的表达转为可放手的形象，不是实际寄信报告。乙看到表达与离手，我愿意保留这个观察；但没有承诺送达，不能说最后已经收到，节目说明未加室外水声。你想到河声可以是联想，不能当录音资料。我倾向听到暂时放下与不舍并存，仍不确定对象关系，也不把我等同作者本人。若把慢慢读得很沉重，会突出一种情绪；倒是保持意群再换节奏，便于比较语气影响。节目拟放慢是一种选择，不是唯一正确答案。现在请找一个支持自己读法的词，再说哪部分仍未确定，我们用诗句继续讨论。",
      rubric: [
        [
          "Đọc đúng lời trích và giới hạn 没有答应/只是, phân biệt giọng đọc với kết cục suy thêm.",
          "Preserve the quoted wording and limits 没有答应/只是, separating delivery from an inferred ending.",
          "引句与没有答应只是限制准确，区分朗读与增补结局。",
        ],
        [
          "Giải thích hình ảnh, giữ nhận xét có căn cứ và sửa thu âm/đã nhận; không đoán tiểu sử.",
          "Explain the image, keep the grounded observation and correct recording/receipt without inventing biography.",
          "解释意象保留有据观察，修正录音收件，不猜生平。",
        ],
        [
          "Nhóm nghĩa và nhịp chuyển từ đọc sang giải thích rõ; mời so chữ/nhịp, không ép cảm xúc đồng nhất.",
          "Make meaning groups and the shift to explanation clear; invite wording/rhythm comparison without prescribing emotion.",
          "意群与朗读转解释清楚，邀请比词语节奏，不规定情绪一致。",
        ],
      ],
    },
    review: [
      [
        "Che nguồn, đọc lại bốn dòng, phân loại ba điều thành chữ của thơ, ghi chú chương trình hay liên tưởng; nhớ hai khẳng định Ất cần sửa.",
        "Hide sources, recall the four lines and classify three claims as poem, program note or association; recall B's two overclaims.",
        "遮来源回忆四行，将三项判断分为诗句、节目资料或联想，再回忆乙两项扩大。",
      ],
      [
        "Viết lời dẫn cho một bài thơ nguyên tác khác với hai cách đọc có căn cứ. Thu hai nhịp cùng một câu; ghi điều giọng làm nổi bật và điều giọng không chứng minh.",
        "Guide another original poem with two grounded readings. Record two rhythms of one line, noting what delivery highlights and what it cannot prove.",
        "为另一原创诗写两种有据导读，同一句录两节奏，记语气突出什么及不能证明什么。",
      ],
    ],
  },
  {
    title: [
      "Một tỷ lệ, hai cách nói",
      "One rate, two descriptions",
      "一个比率，两种说法",
    ],
    paragraphs: [
      [
        "展馆为志愿讲解员开两期练习班，编辑据记录写简讯。班次、数字与报道为虚构，练习数量说明和结论限定，不代表真实教学效果。简讯不必列全数字，却须说明分母、对象与标准；否则，一句听似准确的增长也可能让读者误解变化规模。",
        "Bảo tàng mở hai đợt lớp thực hành cho thuyết minh viên tình nguyện, và biên tập viên muốn viết tin ngắn từ hồ sơ. Các đợt, số liệu và bài tin đều hư cấu, để luyện diễn đạt số lượng và giới hạn kết luận, không đại diện hiệu quả dạy học thật. Tin không cần chép mọi con số, nhưng phải nêu mẫu số, đối tượng so và tiêu chí đo. Nếu bỏ chúng, một câu tăng trưởng nghe chính xác vẫn có thể khiến người đọc hiểu sai quy mô thay đổi.",
        "A museum ran two practice groups for volunteer guides, and an editor wants a short report from the records. The groups, figures and reporting are fictional exercises in quantitative explanation and qualified conclusions, not real teaching-effect evidence. A report need not copy every figure, but must specify the denominator, comparison group and measure. Otherwise even a precise-sounding increase can mislead readers about the scale of change.",
      ],
      [
        "来源甲为负责人记录：前一期四十人完成同一份练习，其中二十四人达到事先公布的合格标准；后一期也有四十人完成，三十人合格。两期不是同一批人，均自愿报名。后期增加了示范环节，但记录没有提供报名者原有经验、未参加者或个人前后成绩。合格标准并未改变。",
        "Nguồn Giáp là hồ sơ người phụ trách: đợt đầu bốn mươi người làm cùng một bộ bài, hai mươi bốn đạt tiêu chí công bố trước; đợt sau cũng bốn mươi làm, ba mươi đạt. Hai đợt không cùng một nhóm người và đều đăng ký tự nguyện. Đợt sau thêm phần minh họa, nhưng không có kinh nghiệm ban đầu của người đăng ký, người không tham gia hoặc điểm trước sau của từng cá nhân. Tiêu chí đạt không đổi. Những điều được ghi và không được ghi cần tách rõ khi diễn đạt.",
        "Source A records forty people completing the same exercise in the first group, with twenty-four meeting a previously announced standard. In the later group, thirty of forty meet it. These are different voluntarily enrolled people. Demonstration was added later, but prior experience, nonparticipants and individual before-and-after scores are absent. The passing standard did not change. Keep what the record contains separate from what it does not when reporting results.",
      ],
      [
        "按甲的分母计算，前期合格率为百分之六十，后期为百分之七十五，两者相差十五个百分点。若以原来的六十为基数，增加的十五占它的四分之一，即相对增长百分之二十五。十五个百分点与百分之二十五并非矛盾，它们回答不同的比较问题；脱离基数，只写提高百分之十五则容易混淆。",
        "Theo mẫu số của Giáp, tỷ lệ đạt đầu là sáu mươi phần trăm, sau là bảy mươi lăm, chênh mười lăm điểm phần trăm. Nếu lấy mức sáu mươi ban đầu làm cơ sở, phần tăng mười lăm bằng một phần tư nó, tức tăng tương đối hai mươi lăm phần trăm. Mười lăm điểm phần trăm và hai mươi lăm phần trăm không mâu thuẫn: chúng trả lời hai cách so khác nhau. Bỏ cơ sở và chỉ viết tăng mười lăm phần trăm sẽ dễ nhầm; không nên đổi tên đơn vị.",
        "Using A's denominators, the earlier pass rate is sixty percent and the later rate seventy-five: a fifteen-percentage-point difference. Against the original sixty, the extra fifteen is one quarter, a relative increase of twenty-five percent. Fifteen points and twenty-five percent are not contradictory; they answer different comparison questions. Without stating the basis, writing a fifteen-percent increase invites confusion. The units cannot simply be exchanged.",
      ],
      [
        "来源乙是拟发标题：“新方法使准确率提高一倍，人人都比原来好。”它不仅算错了变化，还把合格率换成准确率：甲统计达到门槛的人数，并未报告每题正确的比例。提高一倍意味着原值增加自身那么多，这里不是。人人更好又需要个人比较，甲只有不同班次的整体数据。",
        "Nguồn Ất là tiêu đề dự định: “Phương pháp mới làm độ chính xác tăng gấp đôi; ai cũng tốt hơn trước”. Nó vừa tính sai thay đổi vừa đổi tỷ lệ đạt thành độ chính xác. Giáp đếm người qua ngưỡng, không báo tỷ lệ đúng từng câu. Tăng một lần bằng giá trị gốc nghĩa là mức tăng bằng chính giá trị gốc; ở đây không phải vậy. “Ai cũng hơn” cần so từng người, trong khi Giáp chỉ có dữ liệu tổng của hai đợt khác nhau. Cả tên chỉ số lẫn đối tượng kết luận đều đã bị đổi.",
        "Source B proposes the headline “The new method doubles accuracy; everyone improves.” Besides miscalculating, it replaces passing with accuracy. A counts people reaching a threshold, not the proportion of questions answered correctly. Doubling requires adding as much as the starting value, which did not happen here. Everyone improving requires individual comparisons; A contains only totals for different groups. Both the measure's name and the conclusion's population have changed.",
      ],
      [
        "就记录的合格率而言，后期较高，这个观察可以保留。至于是否由示范环节造成，则还要考虑人员差异等解释，不能只因先后出现就认定因果。谨慎并不是说示范必定无效，而是把可能原因与已经观察的结果分开。也不能用一项未测的能力，补成对后期讲解员全面水平的判断。",
        "Xét tỷ lệ đạt được ghi, đợt sau cao hơn; có thể giữ quan sát đó. Còn có phải do phần minh họa gây ra thì cần xét khác biệt người tham gia và cách giải khác, không chỉ thấy sau trước là chốt nhân quả. Thận trọng không nói minh họa chắc vô hiệu; nó tách nguyên nhân có thể với kết quả đã quan sát. Cũng không dùng kỹ năng chưa đo để kết luận toàn bộ trình độ thuyết minh viên đợt sau. Kết luận phải đi theo đúng chỉ số hiện có.",
        "The recorded pass rate is higher later; retain that observation. Whether demonstration caused it requires considering participant differences and other explanations, rather than inferring causation from sequence. Caution does not declare demonstration ineffective: it separates a possible cause from an observed result. Nor should an unmeasured ability be added to establish the later guides' overall proficiency. The conclusion must stay with the measure actually reported.",
      ],
      [
        "面向不熟悉比例的读者，可先说每期四十人，合格人数由二十四变为三十，再给两个比率。人数多六人与率差十五个百分点是同一记录的两种表达，却不表示六个特定的人从不合格变为合格，因为两期人员不同。解释还应指出报名总人数未知，不能由完成人数算出报名者的退出率。",
        "Với người chưa quen tỷ lệ, nói trước mỗi đợt bốn mươi người và số đạt đổi từ hai mươi bốn sang ba mươi, rồi đưa hai tỷ lệ. Thêm sáu người đạt và chênh mười lăm điểm phần trăm là hai cách nói cùng hồ sơ; không có nghĩa sáu cá nhân xác định chuyển từ chưa đạt sang đạt, vì hai đợt khác người. Tổng số đăng ký chưa biết, nên không tính tỷ lệ bỏ học của người đăng ký từ số hoàn thành. Một mẫu số khác không được tự điền vào.",
        "For readers unfamiliar with rates, first state forty completions per group and pass counts of twenty-four and thirty, then give the two rates. Six more passes and a fifteen-point difference describe the same record, not six identified people moving from failure to success, because the groups differ. Total enrollments are unknown, so completions cannot yield an enrollment-dropout rate. An absent denominator must not be silently supplied.",
      ],
      [
        "编辑可改题为“两期练习合格率不同，后期示范效果待进一步比较”。正文补人数与标准，说明并非个人追踪。要判断方法效果，可规划可比对象及事先标准，但不能把尚未做的调查写成已得结论。限制应靠近主要数字，而非放在读者不易看见的附注里。",
        "Biên tập viên có thể đổi tiêu đề thành “Tỷ lệ đạt hai đợt khác nhau; hiệu quả minh họa đợt sau còn cần so thêm”. Thân tin thêm số người và tiêu chí, nói rõ không theo dõi cùng cá nhân. Muốn đánh giá phương pháp có thể lập đối tượng so thích hợp và tiêu chí trước, nhưng không viết khảo sát chưa làm thành kết quả đã có. Giới hạn nên đặt cạnh con số chính, thay vì giấu ở ghi chú khó thấy. Như vậy độc giả hiểu được cả phát hiện lẫn điều chưa chứng minh.",
        "An editor can report differing pass rates, with the later demonstration's effect awaiting further comparison. Include counts and the standard, stating that the same people were not tracked. To assess the method, plan comparable groups and prior criteria, but do not present an unperformed inquiry as a conclusion. Put limitations near the main figure rather than in an obscure footnote, so readers see both the observation and what it does not establish.",
      ],
      [
        "口头说明读清百分点与百分之，先报基数再报变化，必要时请听者复述。不能为有力而省略限定，也不应用术语阻挡理解。准确与易懂可以并存：用人数搭桥，保留指标和对象的边界，指出待补记录，而非只留下醒目的增长。",
        "Khi giải thích miệng, đọc rõ điểm phần trăm với phần trăm, nêu cơ sở trước rồi thay đổi, và khi cần mời người nghe nói lại. Đừng bỏ giới hạn để nghe mạnh hơn; cũng không dùng thuật ngữ cản hiểu. Chính xác số và dễ hiểu có thể đi cùng: dùng số người cụ thể làm cầu, giữ giới hạn chỉ số và đối tượng, rồi chỉ câu hỏi nào cần thêm hồ sơ. Mục tiêu không phải để người nghe chỉ nhớ một mức tăng nổi bật và quên nó tính từ đâu.",
        "In speech, distinguish percentage points from percent and state the basis before the change; invite restatement where helpful. Neither omit qualifications for impact nor use terminology as a barrier. Accuracy and accessibility can coexist: bridge with concrete counts, preserve the measure and population, and identify questions needing more records. The aim is not simply to leave listeners remembering a striking increase while forgetting what it compares.",
      ],
    ],
    explanation: [
      "Phân biệt tỷ lệ đạt với tỷ lệ đúng, điểm phần trăm với tăng tương đối; giữ mẫu số, đối tượng và giới hạn nhân quả khi viết tin hoặc giải thích miệng.",
      "Distinguish passing from accuracy and percentage points from relative increase; preserve denominators, populations and causal limits in reports and speech.",
      "区分合格率与准确率、百分点与相对增长，在简讯和口头说明中保留分母、对象及因果限制。",
    ],
    objectives: [
      [
        "Diễn đạt đúng hai cách so 60% và 75% mà không đổi tên chỉ số hoặc kết luận về từng người.",
        "Describe both comparisons of 60% and 75% without renaming the measure or claiming individual improvement.",
        "准确表达百分之六十与七十五的两种比较，不改指标或推出个人进步。",
      ],
      [
        "Sửa tiêu đề quá mức và giải thích bằng số người, cơ sở tỷ lệ cùng điều chưa đo.",
        "Repair an overclaiming headline and explain with counts, the rate basis and unmeasured outcomes.",
        "修正扩大标题，用人数、比率基数与未测结果说明。",
      ],
    ],
    points: [
      {
        title: [
          "个百分点 khác 百分之",
          "Percentage points versus percent",
          "“个百分点”与“百分之”的区别",
        ],
        explanation: [
          "由百分之六十升至百分之七十五 chênh 15 个百分点; tăng tương đối dùng chênh 15 chia cơ sở 60, ra 25%. Viết cơ sở và đơn vị đầy đủ. Không thay 提高十五个百分点 bằng 提高百分之十五, vì hai phép so không như nhau.",
          "From sixty to seventy-five percent is fifteen percentage points; relative growth divides fifteen by the starting sixty, giving twenty-five percent. State basis and unit. Fifteen points cannot be substituted with a fifteen-percent increase.",
          "由百分之六十升至百分之七十五相差十五个百分点；相对增长用十五除以原来的六十，得百分之二十五。须说明基数单位，不能把十五个百分点改为百分之十五。",
        ],
        examples: [
          [
            "合格率由百分之六十升至百分之七十五。",
            "Hégélǜ yóu bǎifēnzhī liùshí shēngzhì bǎifēnzhī qīshíwǔ.",
            "Tỷ lệ đạt từ 60% tăng lên 75%.",
            "The pass rate rose from sixty to seventy-five percent.",
          ],
          [
            "两期相差十五个百分点，相对增长百分之二十五。",
            "Liǎng qī xiāngchà shíwǔ ge bǎifēndiǎn, xiāngduì zēngzhǎng bǎifēnzhī èrshíwǔ.",
            "Hai đợt chênh 15 điểm phần trăm, tương đối tăng 25%.",
            "The groups differ by fifteen percentage points, a relative increase of twenty-five percent.",
          ],
        ],
      },
      {
        title: [
          "就…而言 / 至于…则…: chia phạm vi",
          "就…而言 / 至于…则…: separating scope",
          "“就……而言”与“至于……则……”分开范围",
        ],
        explanation: [
          "就…而言 đặt phạm vi nhận định đang nói; 至于…则… chuyển sang vấn đề khác, không coi đã trả lời câu đầu là trả lời câu sau. Ở đây tỷ lệ là quan sát, nguyên nhân còn cần so; giữ sự khác nhau trong cả lời nói ngắn.",
          "就…而言 defines the current claim's scope; 至于…则… moves to another issue rather than treating the first answer as an answer to both. Here rate is observed while cause needs comparison. Preserve the distinction even in a brief explanation.",
          "“就……而言”限定当前判断范围，“至于……则……”转向另一问题，不把第一问的答案当成第二问的答案；此处比率为观察，原因待比较，简短说明也须保留区别。",
        ],
        examples: [
          [
            "就合格率而言，后期较高。",
            "Jiù hégélǜ éryán, hòuqī jiào gāo.",
            "Xét tỷ lệ đạt, đợt sau cao hơn.",
            "As far as the pass rate is concerned, the later group is higher.",
          ],
          [
            "至于是否由示范造成，则需要进一步比较。",
            "Zhìyú shìfǒu yóu shìfàn zàochéng, zé xūyào jìnyíbù bǐjiào.",
            "Còn có do minh họa tạo ra không thì cần so thêm.",
            "As for whether demonstration caused it, further comparison is needed.",
          ],
        ],
      },
    ],
    vocabulary: [
      ["比率", "bǐlǜ", "tỷ lệ", "a ratio or rate", "两个数量相比所得的关系"],
      ["分母", "fēnmǔ", "mẫu số", "denominator", "计算比例时作为总量的数"],
      [
        "基数",
        "jīshù",
        "giá trị cơ sở để so",
        "comparison base",
        "计算变化所依据的原有数量",
      ],
      [
        "百分点",
        "bǎifēndiǎn",
        "điểm phần trăm",
        "percentage point",
        "百分比数值差的单位",
      ],
      [
        "相对",
        "xiāngduì",
        "so với cơ sở",
        "relative to a basis",
        "与某个基础相比",
      ],
      ["门槛", "ménkǎn", "ngưỡng đạt", "a threshold", "达到标准所需的界限"],
      [
        "合格率",
        "hégélǜ",
        "tỷ lệ đạt tiêu chí",
        "pass rate",
        "达到标准者占相关总数的比例",
      ],
      [
        "准确率",
        "zhǔnquèlǜ",
        "tỷ lệ chính xác",
        "accuracy rate",
        "正确结果占相关结果的比例",
      ],
      [
        "追踪",
        "zhuīzōng",
        "theo dõi tiếp cùng đối tượng",
        "track the same subject",
        "持续记录同一对象后续情况",
      ],
      [
        "退出率",
        "tuìchūlǜ",
        "tỷ lệ rời bỏ",
        "withdrawal rate",
        "退出者占相应起始群体的比例",
      ],
      [
        "因果",
        "yīnguǒ",
        "quan hệ nguyên nhân kết quả",
        "cause and effect",
        "原因与结果的联系",
      ],
      ["可比", "kěbǐ", "có cơ sở so sánh", "comparable", "具备合理比较的条件"],
      [
        "附注",
        "fùzhù",
        "ghi chú bổ sung",
        "a supplementary note",
        "正文之外的补充说明",
      ],
      ["简讯", "jiǎnxùn", "tin ngắn", "a brief report", "简短报道"],
      [
        "衡量",
        "héngliáng",
        "đánh giá theo thước đo",
        "measure or assess",
        "依据标准判断",
      ],
      ["规模", "guīmó", "quy mô", "scale or size", "数量或范围的大小"],
    ],
    questions: [
      [
        "甲的两个合格率依据什么分母？",
        ["两期全部报名人数", "每份练习的题目数", "每期完成练习的四十人"],
        2,
        "记录只给每期完成的四十人，不能补造报名总量或题数。",
      ],
      [
        "百分之六十与百分之七十五相差多少？",
        ["十五个百分点", "百分之十五的相对增长", "原值增加一倍"],
        0,
        "百分比数值相减为十五个百分点；相对增长是十五除六十，即百分之二十五。",
      ],
      [
        "“准确率提高一倍”除增长算错外，还改动了什么？",
        [
          "已经记录了每人的前后成绩",
          "把达到标准的人数比例改成题目正确比例",
          "把相同标准准确说明了一遍",
        ],
        1,
        "甲报告合格人数，不是每题正确比例；不同指标不可替换。",
      ],
      [
        "多六人合格为什么不等于六个特定的人进步？",
        [
          "后期三十人从未完成练习",
          "任何整体数据都不能准确记录人数",
          "两期不是同一批人，没有个人前后追踪",
        ],
        2,
        "两个班次总数之差不对应六人的前后改变，不能推出人人进步。",
      ],
      [
        "哪种因果说明符合甲？",
        [
          "后期率较高，但示范的因果效果仍待可比调查",
          "示范一定无效，因为还需调查",
          "先后出现就证明示范是唯一原因",
        ],
        0,
        "可保留观测差异，不证明原因，也不将谨慎变成必定无效。",
      ],
      [
        "面向不熟悉比率的读者，怎样说明更完整？",
        [
          "只留提高一倍，删去限制让标题有力",
          "先给每期人数和合格人数，再解释单位、对象及未测问题",
          "由四十人完成直接算报名者退出率",
        ],
        1,
        "人数搭桥不省略范围；报名总人数未知，无法计算退出率。",
      ],
    ],
    typing: [
      "乱序重组范围转换句，以就开头，不加词语：则需要进一步比较／后期较高／至于原因／就合格率而言。",
      "就合格率而言后期较高至于原因则需要进一步比较",
      "就限定观察指标，至于则保留尚未回答的原因问题。",
    ],
    pronunciation: [
      [
        "合格率由百分之六十升至百分之七十五，相差十五个百分点。",
        "Hégélǜ yóu bǎifēnzhī liùshí shēngzhì bǎifēnzhī qīshíwǔ, xiāngchà shíwǔ ge bǎifēndiǎn.",
        "Ngắt sau 七十五, đọc đủ 百分之 cho hai tỷ lệ và 个百分点 cho chênh lệch. Đừng nuốt đơn vị khi nói số nhanh; 合格率 hégélǜ có ü ở 率. Pinyin số giữ thanh từ điển để so với chữ, không chấm điểm phát âm bằng việc nhìn dấu.",
        "Pause after 七十五, retaining 百分之 for each rate and 个百分点 for the difference. Do not swallow units while accelerating numbers; 率 in hégélǜ has ü. Number Pinyin displays lexical tones for comparison, not a visual pronunciation score.",
        "七十五后停，比率读清百分之，差值读清个百分点，快报数字不能吞单位；合格率的率读lǜ。数字拼音保留词典声调作对照，不凭看符号评发音。",
      ],
      [
        "就合格率而言，后期较高；至于原因，则需要进一步比较。",
        "Jiù hégélǜ éryán, hòuqī jiào gāo; zhìyú yuányīn, zé xūyào jìnyíbù bǐjiào.",
        "Ngắt chuyển vấn đề trước 至于, nhấn 原因 và 需要 để nghe rõ còn phải tìm hiểu. 较高 nói chênh trên chỉ số, không thay bằng 更优秀 thành đánh giá toàn diện. Giữ cụm nghĩa thay vì đọc từng chữ rời.",
        "Mark the topic shift before 至于, stressing 原因 and 需要 to keep further inquiry audible. 较高 compares a measure; replacing it with 更优秀 would broaden the evaluation. Preserve meaning groups rather than isolated characters.",
        "至于前标出问题转换，突出原因与需要保留待查范围；较高比较指标，改成更优秀会扩大评价。保持意群，不逐字切碎。",
      ],
    ],
    writing: {
      prompt: [
        "Viết tin 220–500 chữ Hán sửa tiêu đề Ất: nêu số người, tỷ lệ, hai cách mô tả thay đổi và lý do chưa chốt phương pháp/tiến bộ cá nhân. Đặt giới hạn cạnh số chính, không bổ sung dữ liệu vắng.",
        "Write a 220–500-Han report correcting B: give counts, rates, both change descriptions and the limits on causal/individual claims. Place qualifications beside figures without adding missing data.",
        "写220—500汉字简讯修正乙，写人数比率两种变化及方法个人结论限制，限定靠近主数字，不补缺失资料。",
      ],
      model:
        "负责人记录两期各有四十人完成同一练习，前期二十四人、后期三十人达到不变的事先标准。合格率分别为百分之六十与七十五，相差十五个百分点；以原六十为基数，相对增长百分之二十五，而非提高一倍。甲统计合格人数，不是每题正确比例，因此标题不能改称准确率。人数多六人也不表示六个特定的人进步，因为班次人员不同，未记录个人前后成绩。就合格率而言，后期较高，这点应保留；至于是否由新增示范造成，则需要考虑原有经验等差异并进一步作可比调查。报名总数未知，也算不出退出率。可改题为两期合格率不同，示范效果待比较，并把人数、指标及未确定原因写在一起。谨慎不宣称示范无效，也不把未来调查当成现有证据。",
      rubric: [
        [
          "Đúng 24/40, 30/40, 15 điểm và 25% tương đối, giữ tên chỉ số và cơ sở tính.",
          "Correctly report 24/40, 30/40, fifteen points and twenty-five percent relative growth, retaining measure and basis.",
          "二十四除以四十、三十除以四十、十五个百分点与相对百分之二十五正确，指标基数保留。",
        ],
        [
          "Tách khác biệt nhóm với tiến bộ từng người, khả năng nguyên nhân với kết luận; không chế tỷ lệ bỏ học.",
          "Separate group difference from individual improvement and possible cause from conclusion; invent no dropout rate.",
          "区分班次差异个人进步、可能原因与结论，不造退出率。",
        ],
        [
          "Tin dễ đọc, dùng số người giải thích tỷ lệ và đặt giới hạn gần dữ liệu chính.",
          "Make the report accessible with counts explaining rates and qualifications near the main data.",
          "简讯易读，以人数解释比率，限制靠近主数据。",
        ],
      ],
    },
    speaking: {
      prompt: [
        "Giải thích cho biên tập viên chưa quen tỷ lệ vì sao không dùng tiêu đề tăng gấp đôi/ai cũng hơn. Dùng số người làm cầu, nói rõ đơn vị và mời người nghe nói lại kết luận được phép.",
        "Explain to an editor unfamiliar with rates why doubling/everyone-improves is unsuitable. Bridge with counts, clarify units and invite a restatement of the warranted conclusion.",
        "向不熟悉比例的编辑解释为何不能用翻倍人人进步标题，以人数搭桥，说明单位并请复述有据结论。",
      ],
      model:
        "先看人数：两期都是四十人完成练习，前期二十四人合格，后期三十人合格。换成率就是百分之六十和七十五，相差十五个百分点。若问增加的十五占原六十多少，则是四分之一，也就是相对增长百分之二十五。两个数说的是不同比较，不是矛盾，更不是提高一倍。这里测合格人数，不能把指标叫每题准确率。多六人也不是追踪到六人进步，因为两批人不同。就记录合格率而言后期较高；至于是否示范造成，原有经验等因素还未排除，需要进一步比较。我们可以写后期合格率较高并说明范围，但不能写人人更好；不知道报名总量，也不能给退出率。请你用自己的话说一下十五的单位是什么、我们能肯定哪个观察和还不能肯定什么原因，我再核对说明是否清楚。",
      rubric: [
        [
          "Số và đơn vị rõ, phân biệt điểm với phần trăm và tăng gấp đôi.",
          "Make numbers/units clear and distinguish points, percent and doubling.",
          "数字单位清楚，区分百分点百分比与翻倍。",
        ],
        [
          "Giải thích chỉ số, nhóm khác nhau và nguyên nhân chưa biết mà không phủ phát hiện thật.",
          "Explain the measure, different groups and unknown cause without erasing the observed difference.",
          "说明指标不同班次原因未知，不抹去已见差异。",
        ],
        [
          "Nhịp có cơ sở rồi thay đổi, mời nói lại để kiểm tra hiểu chứ không ép đồng ý tiêu đề.",
          "Present basis before change and use restatement to check understanding rather than force headline approval.",
          "先基数后变化，复述为核对理解非强迫赞同标题。",
        ],
      ],
    },
    review: [
      [
        "Che nguồn, tính lại hai tỷ lệ, chênh điểm và tăng tương đối; nhớ ba điều chưa thể kết luận cùng mẫu số còn thiếu.",
        "Hide sources, recalculate rates, points and relative change; recall three unwarranted claims and the missing denominator.",
        "遮来源重算比率点差相对增长，回忆三项未能结论与缺失分母。",
      ],
      [
        "Tạo hồ sơ giả định 50% lên 60% cho hai nhóm khác nhau; giải thích chênh 10 điểm và tăng tương đối 20%, rồi viết hai câu giới hạn đối tượng/phương pháp.",
        "Create fictional rates of 50% and 60% for different groups; explain ten points and twenty-percent relative growth, then qualify population/method claims.",
        "为不同组拟百分之五十到六十，解释十点与相对二十，再写对象方法两项限制。",
      ],
    ],
  },
  {
    title: [
      "Khách sáo và điều muốn nói",
      "Courtesy and what is meant",
      "客气话与真正的意思",
    ],
    paragraphs: [
      [
        "语言手册解释送礼后的客气话。对话、访谈与翻译备忘为虚构，不代表各家庭或地区的习惯。要保留字面、关系和当事人说明的联系，帮助不熟悉语境的人，而非为每个汉语表达指定固定礼貌答案。",
        "Một sổ tay giao tiếp muốn giải thích lời khách sáo sau khi tặng quà. Hội thoại, phỏng vấn và ghi chú dịch đều hư cấu, không đại diện thói quen của mọi gia đình hay vùng. Nhiệm vụ là giữ quan hệ giữa nghĩa chữ, quan hệ của người nói và lời giải thích của chính họ, để giúp người chưa quen văn cảnh. Không nên gán cho mỗi cách nói tiếng Trung một đáp án lịch sự bất biến. Cách diễn giải ở đây phải dựa đúng tình huống được cung cấp.",
        "A communication handbook wants to explain courtesy after a gift. The dialogue, interview and translation memo are fictional, not the habits of every family or region. The task connects literal wording, the relationship and participants' explanations for readers unfamiliar with the context. It does not assign every Chinese expression one permanently correct polite meaning. Interpretation here must be tied to the particular situation supplied.",
      ],
      [
        "来源甲为梁安的访谈及对话回忆。朋友乔宁带茶来参加约好的聚会，梁安接过茶说：“你太客气了，让你破费了。下次来喝茶就好。”访谈中梁安说明自己欢迎朋友，也喜欢这份茶，但不希望每次见面都让对方花钱；当时没有拒收礼物，也没有要求换一种更贵的。",
        "Nguồn Giáp là phỏng vấn Lương An kèm hồi tưởng hội thoại. Bạn Kiều Ninh mang trà tới cuộc gặp đã hẹn; Lương An nhận rồi nói: “Bạn khách sáo quá, làm bạn tốn tiền rồi. Lần sau tới uống trà là được”. Trong phỏng vấn, Lương An nói mình chào đón bạn và thích phần trà, nhưng không muốn mỗi lần gặp đều khiến người kia tiêu tiền. Lúc đó không từ chối nhận và không yêu cầu đổi quà đắt hơn. Cần giữ lời giải thích này cùng hành động khi dịch.",
        "Source A combines Liang An's interview with recalled dialogue. Qiao Ning brings tea to an arranged gathering. Accepting it, Liang says, “You're too kind; you've gone to expense. Next time, just come for tea.” Liang explains welcoming the friend and liking the tea, while not wanting every meeting to involve spending. There was neither refusal of this gift nor a request for a more expensive replacement. Retain the explanation alongside the action.",
      ],
      [
        "乔宁当时追问：“听你的意思，下次不用带东西，对吗？”梁安答：“对，你能来就很好，时间我们再约。”这次确认让感谢与未来偏好分开：喜欢已经收到的礼物，不等于要求继续送。再约也保留了时间尚未确定的范围，不能被改成随时都可登门，更不意味着关系越亲近越不用询问安排。",
        "Kiều Ninh hỏi lại: “Theo ý bạn, lần sau không cần mang gì, đúng không?”. Lương An đáp: “Đúng, bạn tới đã rất tốt, thời gian mình hẹn sau”. Xác nhận này tách cảm ơn hiện tại với mong muốn cho tương lai: thích quà đã nhận không phải yêu cầu tặng tiếp. “Hẹn sau” còn giữ giờ chưa quyết, không thể đổi thành cứ đến bất kỳ lúc nào. Quan hệ gần hơn cũng không tự có nghĩa bỏ hỏi về sắp xếp; cần giữ điều đã được xác nhận và điều chưa có.",
        "Qiao asks, “Do you mean I don't need to bring anything next time?” Liang confirms: “Yes, your coming is enough; we'll arrange the time later.” This separates present gratitude from future preference: liking a received gift does not request more. Arranging time later keeps it unspecified, rather than permitting arrival whenever one likes. Closeness does not remove the need to check arrangements. Preserve both the confirmation and what is still unsettled.",
      ],
      [
        "来源乙是手册草稿的翻译备忘：“破费就是批评乱花钱，说明主人不喜欢礼物；下次来喝茶只是客套，客人仍应该带东西。既然关系好，就可随时来。”它把词义直接变成动机，又取消当事人的明确确认。三项判断均须回到甲核对，不能因为话语常被称为客气话便认定其中没有真实偏好。",
        "Nguồn Ất là ghi chú dịch trong bản thảo: “破费 là chê tiêu tiền phí, chứng tỏ chủ nhà không thích quà; lần sau tới uống trà chỉ là xã giao nên khách vẫn nên mang đồ. Đã thân thì cứ tới lúc nào”. Ghi chú biến nghĩa từ thành động cơ và xóa xác nhận rõ của người trong cuộc. Cả ba nhận định cần đối chiếu Giáp; gọi lời là khách sáo không có nghĩa trong đó không có sở thích thật. Nhãn chung không thay thế dữ kiện của cuộc trò chuyện này.",
        "Source B is the draft translation memo: “破费 criticizes wasteful spending, so the host dislikes the gift. Coming for tea is merely politeness; guests should still bring something. Friends can arrive at any time.” It turns vocabulary into motive and removes an explicit clarification. Check all three claims against A. Calling language courteous does not prove the absence of genuine preferences; a general label cannot replace this exchange's details.",
      ],
      [
        "这里的破费点出对方为来访花了钱，配合接茶及访谈，是感谢中顾及对方负担的表达。它在别的争执中可能带不同意味，因此不能只记一个机械译法。客气也可能指礼貌，或双方不必如此拘礼；本例须依据关系、后续回答和本人解释，避免用民族性格概括一个人。",
        "Ở đây 破费 nêu người kia đã bỏ tiền khi tới thăm; xét nhận trà và phỏng vấn, đó là cảm ơn có nghĩ tới gánh nặng của bạn. Trong tranh luận khác nó có thể mang ý khác, nên không chỉ thuộc một cách dịch máy móc. 客气 có thể chỉ lịch sự, hoặc hai bên không cần quá giữ lễ. Ở ví dụ này phải xét quan hệ, câu trả lời sau và giải thích của người nói, tránh dùng tính cách dân tộc để tóm tắt một cá nhân. Một từ không đủ xác định mọi động cơ.",
        "Here 破费 acknowledges the expense of visiting. Alongside acceptance and the interview, it expresses thanks attentive to the friend's burden. Another dispute could give it another force, so do not memorize one mechanical translation. 客气 may mean politeness or unnecessary formality between people. This example requires the relationship, subsequent answer and speaker's account, rather than a national-character generalization about an individual. A word alone cannot settle every motive.",
      ],
      [
        "手册可先给通俗转述：“谢谢这份心意；以后不必为见面特意花钱，我们再约时间。”再注释原句，让学习者看出破费不是本例的浪费指责。转述也不能只剩感谢，把不用带东西删掉；否则友好的译文仍改变了下一次行动。准确解释应同时保留语气与可确认的偏好。",
        "Sổ tay có thể nói lại dễ hiểu: “Cảm ơn tâm ý này; sau không cần cố tiêu tiền để gặp, ta sẽ hẹn thời gian”. Rồi chú thích câu gốc để người học thấy 破费 trong tình huống này không phải chê hoang phí. Cũng không chỉ giữ cảm ơn rồi xóa không cần mang đồ; bản dịch thân thiện như vậy vẫn đổi hành động lần sau. Giải thích chính xác phải giữ cả giọng lẫn mong muốn đã xác nhận, giúp người đọc biết nên hỏi tiếp chứ không dựa lời chung để làm theo.",
        "A plain paraphrase can thank the friend, say there is no need to spend specially for future meetings, and leave time to be arranged. Annotate the original so learners see why 破费 is not a wastefulness accusation here. A friendly translation that keeps only gratitude and deletes no need to bring anything still changes future action. Preserve both tone and confirmed preference, helping readers act on this clarification rather than a general rule.",
      ],
      [
        "不确定时，可以用“听你的意思，是……对吗”提出理解，给对方纠正机会。得到确认后才可说“既然你希望简单见面，我们就只约茶和时间”。既然引出已认可的前提，不应把猜测伪装成双方共识。确认也要针对具体问题，不要求对方代表所有人解释一种文化，更不逼人接受自己的礼物观。",
        "Khi chưa chắc, dùng “Theo ý bạn, là… đúng không?” để đưa cách hiểu và cho người kia sửa. Sau xác nhận mới nói “Đã bạn muốn gặp đơn giản thì ta chỉ hẹn trà và thời gian”. 既然 nêu tiền đề đã chấp nhận, không được ngụy đoán thành đồng thuận hai bên. Hỏi xác nhận cần nhằm việc cụ thể, không đòi người kia đại diện tất cả để giải thích một nền văn hóa, cũng không ép họ nhận quan điểm tặng quà của mình. Một lời hỏi lịch sự vẫn phải để mở khả năng được sửa.",
        "When unsure, offer an interpretation with “Do you mean…?” and allow correction. Only after confirmation say, “Since you want a simple meeting, let's just arrange tea and a time.” 既然 introduces an accepted premise, not speculation disguised as agreement. Clarify the particular matter without demanding that someone explain a culture for everyone, or forcing acceptance of your gift expectations. A polite clarification still needs room for a different answer.",
      ],
      [
        "最后，手册应把当事人解释与一般提示标明。甲只能支持梁安这次的意思，不保证每次相同用语都一样；乙的读法则与确认内容冲突。学习者既可掌握表达的常见功能，也应保留追问能力。跨语言帮助不在替朋友定人格，而在让彼此的感谢、偏好和未定安排更容易被准确听见。",
        "Cuối cùng, sổ tay cần ghi rõ đâu là giải thích người trong cuộc, đâu là gợi ý chung. Giáp chỉ hỗ trợ ý Lương An lần này, không bảo đảm cùng cách nói luôn mang nghĩa ấy; cách đọc của Ất trái phần xác nhận. Người học có thể nắm chức năng thường gặp và vẫn giữ khả năng hỏi lại. Hỗ trợ giữa ngôn ngữ không nhằm quyết tính cách bạn, mà giúp nghe đúng cảm ơn, mong muốn và lịch chưa quyết. Dịch rõ cần giữ cả sự gần gũi và điều kiện thực tế.",
        "The handbook should distinguish the participant's account from general advice. A supports Liang's meaning this time, not an identical meaning for every occurrence; B conflicts with the confirmation. Learners can acquire common communicative functions while retaining the ability to ask. Cross-language help should make thanks, preferences and unsettled arrangements audible, rather than decide a friend's personality. Clarity preserves both warmth and the practical conditions of this exchange.",
      ],
    ],
    explanation: [
      "Giải thích lời khách sáo bằng hành động, quan hệ và xác nhận cụ thể; giữ cả cảm ơn và mong muốn tương lai, tránh dịch cứng hay khuôn mẫu dân tộc.",
      "Interpret courtesy through actions, relationships and explicit clarification; retain gratitude and future preferences without rigid translation or national stereotypes.",
      "依据行动关系与具体确认解释客气话，保留感谢及未来偏好，不机械翻译或套民族性格。",
    ],
    objectives: [
      [
        "Đối chiếu nghĩa từ với văn cảnh và lời giải thích người nói, sửa ba suy đoán của bản dịch.",
        "Compare vocabulary with context and the speaker's account, correcting three translation assumptions.",
        "将词义与语境本人说明对照，修正译稿三项推定。",
      ],
      [
        "Nói lại ý cho người chưa quen rồi hỏi xác nhận, không biến quan hệ thân thành quyền tới bất kỳ lúc nào.",
        "Paraphrase for an unfamiliar listener and check meaning, without treating closeness as permission to arrive anytime.",
        "向不熟悉者转述并确认，不将亲近变成随时来访许可。",
      ],
    ],
    points: [
      {
        title: [
          "Hỏi cách hiểu, để người kia sửa",
          "Offer an interpretation for correction",
          "提出理解并留纠正空间",
        ],
        explanation: [
          "听你的意思，是…对吗 đưa cách hiểu của mình, không kể nó như lời chắc người kia đã nói. Giữ giọng hỏi và đợi trả lời. Một lần xác nhận chỉ trả vấn đề được hỏi, không xác nhận mọi suy luận về quan hệ hay văn hóa.",
          "听你的意思，是…对吗 proposes your interpretation rather than reports it as settled speech. Keep a questioning delivery and wait. One confirmation answers the specific matter, not all inferences about relationship or culture.",
          "“听你的意思，是……对吗”提出自己的理解，不当作对方已明确说过；保留问句等待回答。一项确认只回答所问，不认可关系文化的所有推论。",
        ],
        examples: [
          [
            "听你的意思，下次不用带东西，对吗？",
            "Tīng nǐ de yìsi, xià cì bú yòng dài dōngxi, duì ma?",
            "Theo ý bạn, lần sau không cần mang gì, đúng không?",
            "Do you mean I don't need to bring anything next time?",
          ],
          [
            "你是说时间还要再约，对吗？",
            "Nǐ shì shuō shíjiān hái yào zài yuē, duì ma?",
            "Bạn nói thời gian còn phải hẹn sau, đúng không?",
            "Are you saying we still need to arrange the time?",
          ],
        ],
      },
      {
        title: [
          "既然…就… dựa vào tiền đề đã nhận",
          "既然…就… from an accepted premise",
          "“既然……就……”依据已认可前提",
        ],
        explanation: [
          "既然 đưa điều đã nhận hoặc tạm nhận, 就 nối hành động theo nó. Ở đây chờ người nói xác nhận rồi đề nghị gặp đơn giản; không tự viết tiền đề cả hai thân nên bất kỳ giờ cũng được. Người nghe có thể sửa tiền đề hoặc đề nghị.",
          "既然 states an accepted or provisionally accepted premise, and 就 links an action. Here wait for confirmation before proposing a simple meeting. Do not invent closeness as a premise for unrestricted arrival. The listener can revise premise or proposal.",
          "既然引出已认可或暂认可前提，就连接行动；此处先确认再建议简单见面，不自造关系好故随时可来的前提。听者仍可修正前提或建议。",
        ],
        examples: [
          [
            "既然你希望简单见面，我们就只约茶和时间。",
            "Jìrán nǐ xīwàng jiǎndān jiànmiàn, wǒmen jiù zhǐ yuē chá hé shíjiān.",
            "Đã bạn muốn gặp đơn giản thì ta chỉ hẹn trà và thời gian.",
            "Since you want a simple meeting, let's just arrange tea and a time.",
          ],
          [
            "既然时间还未确定，我们就先问哪天方便。",
            "Jìrán shíjiān hái wèi quèdìng, wǒmen jiù xiān wèn nǎ tiān fāngbiàn.",
            "Đã giờ chưa quyết thì ta hỏi ngày nào tiện trước.",
            "Since the time is unsettled, let's first ask which day works.",
          ],
        ],
      },
    ],
    vocabulary: [
      [
        "客气",
        "kèqi",
        "khách sáo hoặc lịch sự",
        "polite or formal in interaction",
        "礼貌或拘礼的表达",
      ],
      [
        "破费",
        "pòfèi",
        "bỏ tiền vì việc tiếp đón hoặc tặng",
        "go to expense",
        "为某事花费钱财",
      ],
      [
        "心意",
        "xīnyì",
        "tâm ý gửi trong hành động",
        "thought or goodwill behind an act",
        "行动表达的想法或情意",
      ],
      [
        "拘礼",
        "jūlǐ",
        "giữ lễ quá chặt",
        "stand on formalities",
        "过于依照礼节行事",
      ],
      [
        "偏好",
        "piānhào",
        "mong muốn hoặc ưa thích",
        "a preference",
        "比较愿意的选择",
      ],
      [
        "访谈",
        "fǎngtán",
        "phỏng vấn trao đổi",
        "an interview",
        "通过交谈了解说明",
      ],
      [
        "备忘",
        "bèiwàng",
        "ghi chú để nhớ và xử lý",
        "a working memo",
        "记录待处理事项的文字",
      ],
      [
        "当事人",
        "dāngshìrén",
        "người trực tiếp trong việc",
        "a participant concerned",
        "直接参与事情的人",
      ],
      [
        "字面",
        "zìmiàn",
        "nghĩa chữ trực tiếp",
        "literal wording",
        "词句直接呈现的意思",
      ],
      ["动机", "dòngjī", "động cơ", "a motive", "推动行为的原因"],
      [
        "机械",
        "jīxiè",
        "máy móc không xét hoàn cảnh",
        "mechanical or rigid",
        "不考虑具体情况地照搬",
      ],
      [
        "登门",
        "dēngmén",
        "tới nhà thăm",
        "visit someone's home",
        "到别人住处拜访",
      ],
      ["前提", "qiántí", "tiền đề", "a premise", "作为后续判断基础的条件"],
      [
        "推定",
        "tuīdìng",
        "suy là đúng khi chưa rõ",
        "presume",
        "从线索作尚待确认的判断",
      ],
      [
        "概括",
        "gàikuò",
        "khái quát",
        "generalize or summarize",
        "归纳共同内容",
      ],
      [
        "注释",
        "zhùshì",
        "chú thích giải nghĩa",
        "an explanatory note",
        "补充解释词句",
      ],
    ],
    questions: [
      [
        "甲中的哪项最直接限制对破费的解释？",
        [
          "主人明确欢迎、喜欢茶且不希望每次花钱",
          "主人要求更贵礼物",
          "所有地区都有同一送礼规则",
        ],
        0,
        "本人解释与接茶行为支持本例感谢及未来偏好，非民族统一规则。",
      ],
      [
        "喜欢已收到的茶与下次不用带东西是什么关系？",
        [
          "互相矛盾，只能删掉一种",
          "可以并存：感谢当前礼物不等于要求继续送",
          "证明主人其实讨厌所有客人",
        ],
        1,
        "当前感谢和以后不必花钱是不同时间范围，甲已具体确认。",
      ],
      [
        "“时间我们再约”不能改成哪种意思？",
        ["下次时间尚未确定", "仍需协商方便的时间", "关系好就可随时登门"],
        2,
        "亲近不自动取消再约安排，乙扩大了来访范围。",
      ],
      [
        "乙为什么不能把来喝茶都解释为毫无实质的客套？",
        [
          "甲明确回答下次不用带东西并保留约时间",
          "任何客气话都必须按字面责备",
          "一次对话规定所有家庭习惯",
        ],
        0,
        "不要用客气标签取消当事人已确认的偏好，也不能扩大成普遍规则。",
      ],
      [
        "对语境仍不确定时，哪种做法更得体？",
        [
          "要求朋友证明所有人的文化规则",
          "提出具体理解并留纠正机会，再依确认行动",
          "自行认定隐含意思，忽略后续回答",
        ],
        1,
        "确认针对所问的安排，给对方纠正，不要求代表文化或接受礼物观。",
      ],
      [
        "哪种手册转述最保留甲的语气和行动偏好？",
        [
          "浪费钱被批评，所以必须换贵的",
          "只说谢谢，删掉未来不用带与再约",
          "感谢心意、以后不必特意花钱，时间另约并注明本例范围",
        ],
        2,
        "通俗翻译仍须保留感谢、具体偏好及未定时间，而非删条件或套统一译法。",
      ],
    ],
    typing: [
      "乱序重组据前提提建议的句子，以既然开头，不加词语：我们就只约茶和时间／既然你希望／简单见面。",
      "既然你希望简单见面我们就只约茶和时间",
      "既然接已确认的简单见面偏好，就引出安排，不自动允许随时来。",
    ],
    pronunciation: [
      [
        "听你的意思，下次不用带东西，对吗？",
        "Tīng nǐ de yìsi, xià cì bú yòng dài dōngxi, duì ma?",
        "Nhóm phần đề xuất cách hiểu rồi hỏi 对吗, để lời là yêu cầu xác nhận chứ không chốt thay người kia. 意思 yìsi, 东西 dōngxi có âm cuối nhẹ; 不 trước 用 thanh bốn nối lời đọc bú. Giữ ý hỏi và chờ trả lời, không suy đồng ý chỉ từ nhịp lịch sự.",
        "Group the proposed interpretation before 对吗 so it remains a confirmation request. 意思 yìsi and 东西 dōngxi have light final syllables; 不 before fourth-tone 用 is bú in connected speech. Wait for an answer rather than infer agreement from a courteous rhythm.",
        "理解提议后接对吗，保持确认问句；意思与东西末音轻声，不在四声用前连读bú。应等回答，不从礼貌节奏推定同意。",
      ],
      [
        "你太客气了，让你破费了。下次来喝茶就好。",
        "Nǐ tài kèqi le, ràng nǐ pòfèi le. Xià cì lái hē chá jiù hǎo.",
        "客气 kèqi có qi nhẹ, 破费 pòfèi giữ hai thanh bốn rõ. Ngắt sau cảm ơn rồi nói điều cho lần sau; đừng bỏ 下次 và 就好 thành chỉ cảm ơn chung. Giọng có thể ấm nhưng diễn giải vẫn phải dựa câu trả lời, không dùng audio để đoán tính cách.",
        "客气 is kèqi with light qi; retain both fourth tones in pòfèi. Separate gratitude from the next-time preference, keeping 下次 and 就好. Warm delivery does not replace the subsequent clarification or justify character judgments.",
        "客气的气轻声，破费两四声读清；感谢后分出下次偏好，不能漏下次就好。语气可温和，解释仍依后续确认，不凭声音定人格。",
      ],
    ],
    writing: {
      prompt: [
        "Viết chú giải 220–500 chữ Hán cho người mới học: giữ nguyên lời gốc, giải thích ba lỗi Ất theo Giáp rồi nói lại ý dễ hiểu. Nêu phạm vi một tình huống và cách hỏi xác nhận; không đổi thành luật của mọi người nói tiếng Trung.",
        "Write a 220–500-Han beginner note: retain original wording, explain B's three errors from A and give a plain paraphrase. State the example's scope and a clarification strategy without making a rule for all Chinese speakers.",
        "写220—500汉字初学者注释，保留原话，依甲说明乙三误再通俗转述，注明单次范围与确认方式，不变成全体汉语者规则。",
      ],
      model:
        "梁安接茶并说你太客气了，让你破费了，下次来喝茶就好。甲的访谈说明欢迎乔宁、喜欢这份茶，也不想每次见面让朋友花钱。因此破费在此顾及对方负担，不能直接译成批评浪费，更不能据此说礼物不受欢迎。喜欢已收的礼物与以后不用带可以并存；乔宁追问后，梁安已明确确认，乙不能把这项偏好全删成客套。时间我们再约也不允许随时登门。可通俗说感谢这份心意，以后不必特意为见面花钱，时间另约，再注释原句。这是梁安本次的意思，不规定每个家庭的做法。遇到不确定，用听你的意思是这样对吗给人纠正机会；既然前提得到确认，才据它商量下一步。手册帮助理解感谢、偏好与安排，不替朋友推定人格或民族性格。",
      rubric: [
        [
          "Giữ cảm ơn và sở thích đã xác nhận, sửa chê quà/bắt mang tiếp/đến tùy giờ với nguồn rõ.",
          "Keep gratitude and confirmed preference, correcting disliked-gift, required-gift and anytime-arrival claims with attribution.",
          "保留感谢与确认偏好，有来源地改礼物不喜继续必送随时来三项。",
        ],
        [
          "Nói lại dễ hiểu nhưng vẫn giữ câu gốc để đối chiếu; không xóa hành động tương lai.",
          "Paraphrase accessibly while retaining original comparison and the future action preference.",
          "通俗转述并留原句对照，不删未来行动偏好。",
        ],
        [
          "Giới hạn tình huống, mời hỏi xác nhận thay vì áp khuôn văn hóa hay gán động cơ.",
          "Limit the example and invite clarification rather than stereotypes or invented motives.",
          "限定实例并邀请确认，不套文化或补造动机。",
        ],
      ],
    },
    speaking: {
      prompt: [
        "Giúp một người bạn chưa quen lời khách sáo hiểu đoạn này: nêu điều biết từ Giáp, sửa ghi chú dịch và đóng vai hỏi xác nhận. Kết bằng đề nghị dựa vào điều đã xác nhận, vẫn để người kia sửa.",
        "Help an unfamiliar friend understand the courtesy: report A, correct the memo and model clarification. End with a proposal based on confirmation, still open to correction.",
        "帮助不熟悉者理解客气话，说明甲修正备忘示范确认，再据已确认前提提建议，仍留纠正空间。",
      ],
      model:
        "这段话不能只按浪费钱来理解。梁安已接茶并说明喜欢，也欢迎乔宁；让你破费了在这里顾及朋友花钱的负担，不是礼物不好的证据。不过也别把全部当成空客套，下次不用带东西已由追问明确确认。你可以听见两层意思：现在感谢，以后见面不必特意花钱。时间还要另约，所以关系好不表示随时都能来。如果我是乔宁，会先问听你的意思下次不用带东西对吗，让梁安能改正我的理解。得到确认后再说既然你希望简单见面，我们就只约茶和时间，哪天方便仍由双方商量。这样保留亲近也保留安排，不要求朋友代表所有人的习惯。甲只支持这次说明，其他场景同样的话可能不同；我们可记常见功能，但要继续听回答，不用民族性格代替核对，也不把礼貌声音当唯一证据。",
      rubric: [
        [
          "Giải thích cảm ơn/giới hạn tương lai theo nguồn, không dùng nghĩa chữ để chốt người nói.",
          "Explain sourced gratitude/future limits without settling intention from literal vocabulary alone.",
          "据来源说明感谢未来限定，不以字面独断说话者。",
        ],
        [
          "Hỏi xác nhận rõ, đề nghị sau tiền đề đã nhận và giữ giờ hẹn còn mở.",
          "Make clarification explicit, propose after an accepted premise and leave timing open.",
          "确认问句清楚，据已认前提建议并留时间未定。",
        ],
        [
          "Giọng thân thiện giữ nội dung thật; không ép tặng quà hay lấy ví dụ thành khuôn cả cộng đồng.",
          "Keep substantive meaning in friendly delivery without pressuring gifts or generalizing to a community.",
          "语气友好保留实质，不逼送礼或把实例扩大群体规则。",
        ],
      ],
    },
    review: [
      [
        "Che nguồn, nhớ câu gốc, lời xác nhận và ba lỗi của ghi chú; kể hai điều được biết và một điều chưa quyết.",
        "Hide sources and recall original words, confirmation and three memo errors; name two known matters and one unsettled arrangement.",
        "遮来源回忆原句确认及备忘三误，列两已知一未定。",
      ],
      [
        "Tạo hội thoại hư cấu về lời khách sáo khác, ghi rõ quan hệ và câu hỏi xác nhận; viết hai cách dịch rồi kiểm xem có mất sở thích cụ thể không.",
        "Create another fictional courtesy exchange with relationship and clarification; compare two translations for lost preferences.",
        "为另一客气话拟对话，写关系与确认，比较两译是否丢具体偏好。",
      ],
    ],
  },
  {
    title: [
      "Đề nghị cụ thể sau khi đổi lịch",
      "A specific request after rescheduling",
      "改期后的具体请求",
    ],
    paragraphs: [
      [
        "社区免费工作坊临时改期，报名者练习书面请求。通知与草稿为虚构，练习正式语体、事实陈述及补救协商，不是真实规则。请求可说明不便与所需答复，保留已知未知的界限；语气得体不等于只能接受安排，也不需要靠推测人格强化理由。",
        "Một buổi thực hành miễn phí của cộng đồng đổi lịch đột xuất; người đăng ký luyện viết yêu cầu. Thông báo và bản nháp đều hư cấu, dùng luyện giọng chính thức, trình bày sự việc và thương lượng cách khắc phục, không phải quy định hoạt động thật. Yêu cầu có thể nêu bất tiện và điều cần trả lời, giữ giới hạn đã biết với chưa biết. Phù hợp trong giọng không buộc chỉ chấp nhận sắp xếp, cũng không cần suy tính cách để tăng sức nặng lý do. Cần làm rõ việc muốn được xử lý.",
        "A free community workshop is rescheduled at short notice, and applicants practice written requests. The notice and draft are fictional exercises in formal register, factual reporting and negotiated remedies, not real event rules. A request can state inconvenience and needed answers while distinguishing known and unknown matters. Appropriate tone neither requires accepting the arrangement nor needs personality guesses to strengthen the case. Make the requested action clear.",
      ],
      [
        "来源甲是组织者通知：原定周六上午的讲解练习改到下周一晚，主题不变，已报名者名额保留。不能参加新时段的人可申请转入下一次同主题活动，但下次日期未定，名额需另行确认。受理申请后两个工作日内回复下一步；收到回执只说明申请已收到，不表示转班获准。",
        "Nguồn Giáp là thông báo: phần luyện thuyết minh từ sáng thứ Bảy chuyển sang tối thứ Hai tuần sau, chủ đề không đổi và suất đã đăng ký được giữ. Người không dự giờ mới có thể xin chuyển sang lần tiếp cùng chủ đề, nhưng ngày chưa định và suất phải xác nhận riêng. Sau khi thụ lý yêu cầu, trong hai ngày làm việc sẽ trả lời bước tiếp. Biên nhận chỉ báo đã nhận đơn, không phải đã cho chuyển. Phải giữ nguyên điểm bắt đầu, đơn vị hạn trả lời và nội dung được hứa.",
        "Source A moves the guiding practice from Saturday morning to next Monday evening, retaining the topic and registered places. Those unable to attend may request the next same-topic event, but its date is unsettled and places require separate confirmation. A next-step reply is promised within two working days after the request is taken for processing. A receipt acknowledges delivery, not an approved transfer. Preserve the deadline's starting event, unit and promised content.",
      ],
      [
        "报名者陆言原先为周六腾出了时间，周一晚已有别的安排。这个不便可以作为请求依据，无须先证明组织者恶意。甲确实改变了时间，但没有说取消陆言的报名资格。保留当前名额与能否转入下一场也是两件事：前者有通知依据，后者还有时间与名额条件。",
        "Người đăng ký Lục Ngôn đã dành giờ thứ Bảy và có việc khác tối thứ Hai. Bất tiện ấy đủ làm lý do nêu yêu cầu, không cần trước hết chứng minh người tổ chức có ác ý. Giáp thực sự đổi giờ nhưng không nói hủy tư cách đăng ký của Lục Ngôn. Giữ suất hiện tại và chuyển được sang lần sau là hai việc: việc đầu có trong thông báo, việc sau còn điều kiện thời gian và suất. Không nên đổi một bất tiện thật thành cáo buộc khác không có căn cứ chỉ để lời mạnh hơn.",
        "Lu Yan had cleared Saturday and has other plans on Monday evening. This inconvenience supports a request without first proving organizer malice. A changes the time but does not cancel Lu's registration eligibility. Retaining the current place and transferring to another event are separate: one is stated, while the other depends on date and availability. Do not turn a real inconvenience into another unsupported allegation merely to make the wording stronger.",
      ],
      [
        "来源乙是陆言的请求草稿：“你们取消了我的资格，还承诺本周必定完成转班。既然没有照做，请立即恢复并保证下次一定有空位。”草稿表达了希望继续参加的诉求，却把保留名额写成取消资格，把回复期限写成完成承诺。它应保留合理需求，改正两项未经通知支持的陈述。",
        "Nguồn Ất là nháp của Lục Ngôn: “Các bạn hủy tư cách tôi và hứa tuần này chắc làm xong chuyển lớp. Đã không làm, hãy phục hồi ngay và bảo đảm lần sau có chỗ”. Nháp thể hiện muốn tiếp tục tham gia, nhưng đổi giữ suất thành hủy tư cách và hạn trả lời thành cam kết hoàn tất. Nên giữ nhu cầu hợp lý rồi sửa hai phát biểu thông báo không hỗ trợ. Bỏ cáo buộc không đồng nghĩa xóa bất tiện hay bỏ yêu cầu người tổ chức trả lời rõ.",
        "Source B is Lu's draft: “You canceled my eligibility and promised to finish transferring me this week. Since you failed, restore it immediately and guarantee a place next time.” It conveys a wish to participate, but converts retention into cancellation and a reply deadline into completion. Keep the legitimate need and correct those unsupported statements. Removing allegations need not erase the inconvenience or the request for a clear organizational answer.",
      ],
      [
        "正式改写可先列原时间、新时间及本人冲突，再提出可处理的问题：“鉴于周一晚无法参加，烦请确认我保留的名额状态，并说明转班的条件。”这里烦请使请求礼貌，却不弱化无法参加的事实。把事情说清比反复写绝不接受更便于回应；也不能只剩感谢而删掉所需安排。",
        "Bản chính thức có thể nêu giờ cũ, mới và việc bị trùng trước, rồi hỏi việc xử lý được: “Do không thể dự tối thứ Hai, xin xác nhận trạng thái suất được giữ và điều kiện chuyển”. 烦请 làm yêu cầu lịch sự, không làm nhẹ sự thật không dự được. Nói rõ việc dễ đáp hơn lặp “tuyệt đối không chấp nhận”; cũng không chỉ còn cảm ơn rồi xóa sắp xếp cần có. Sự cụ thể phải còn trong thư sau khi đổi giọng để người nhận biết câu nào cần trả lời.",
        "A formal revision can state the original and new times and personal conflict before asking answerable questions: “As I cannot attend Monday evening, please confirm the retained place's status and transfer conditions.” 烦请 is courteous without weakening inability to attend. Specifics invite a response more effectively than repeated refusal slogans. Nor should gratitude remain while the needed arrangement disappears. After changing register, the recipient should still know which questions require answers.",
      ],
      [
        "若下一场日期仍未定，可请求一个更新时点及尚待确认事项，而非把不知道日期写成组织者已拒绝。两个工作日内回复下一步不等于当天完成所有处理，工作日也不能直接改成连续两天。通知未给具体日历，学习者只可保留原单位，不能自行算出保证的完成日期。",
        "Nếu ngày lần sau chưa định, có thể xin mốc cập nhật và việc còn chờ, thay vì viết chưa biết ngày thành đã bị từ chối. Trả lời bước tiếp trong hai ngày làm việc không phải hoàn tất mọi xử lý ngay hôm ấy; ngày làm việc cũng không tự đổi thành hai ngày liên tục. Thông báo không cho lịch cụ thể nên giữ đơn vị gốc, không tự tính ngày hoàn thành được bảo đảm. Yêu cầu thông tin khác với tuyên bố mình đã được cấp một kết quả hay một thời hạn mới.",
        "If the next date is unsettled, request an update time and outstanding matters rather than report ignorance as refusal. A next-step reply within two working days does not mean completion that day. Working days cannot be replaced with two consecutive days. Without a specific calendar, keep the original unit instead of calculating a guaranteed finish date. Asking for information differs from claiming a result or a new deadline has already been granted.",
      ],
      [
        "请求结尾可以给出选择：“若能转入下一场，请说明确认步骤；若暂时不能确定，请告知何时更新，以便我决定是否保留当前名额。”这种分支没有预先宣布哪项已获准，也不要求对方提供不可能的保证。本人仍需根据新信息决定；请求受理与最终接受方案必须分开。",
        "Kết yêu cầu có thể đưa lựa chọn: “Nếu chuyển được lần sau, xin nêu bước xác nhận; nếu chưa quyết, xin báo khi nào cập nhật để tôi chọn có giữ suất hiện tại không”. Phân nhánh ấy không tuyên bố trước phương án nào được duyệt và không đòi bảo đảm bất khả thi. Bản thân người đăng ký vẫn quyết theo thông tin mới; thụ lý đơn khác với cuối cùng chấp nhận phương án. Từ điều kiện cần được giữ khi thuật lại yêu cầu để người khác không nghe thành kết quả chắc chắn.",
        "Offer branches: if transfer is possible, ask for confirmation steps; if unsettled, ask when information will be updated so you can decide whether to retain the current place. This neither announces approval in advance nor demands an impossible guarantee. The applicant still decides using new information. Taking a request for processing differs from accepting a final proposal. Keep conditional wording in any report so it is not heard as a settled result.",
      ],
      [
        "电话跟进时，先核对申请是否收到，再简述冲突与需要的信息，最后复述双方确认的下一步。未确认的留作待答，不把沉默或回执算作同意。正式与口头表达虽不同，都能保持责任清楚、诉求具体和可修正的空间，让协商有依据而不是只比谁更强硬。",
        "Khi gọi theo dõi, kiểm đơn đã nhận chưa, nói ngắn việc trùng và thông tin cần, cuối cùng nhắc bước hai bên đã xác nhận. Chưa xác nhận thì giữ là chờ trả lời, không tính im lặng hay biên nhận thành đồng ý. Dù thư chính thức với lời nói khác, cả hai có thể giữ trách nhiệm rõ, yêu cầu cụ thể và chỗ sửa, để thương lượng có căn cứ thay vì chỉ so ai cứng hơn. Lời nhắc bước tiếp phải đúng điều thực sự được xác nhận trong cuộc trao đổi.",
        "In a follow-up call, check receipt, briefly state the conflict and needed information, then restate the next step actually confirmed by both sides. Leave unconfirmed matters pending; neither silence nor receipt is agreement. Written and spoken register differ, but both can keep responsibility clear, requests specific and revision possible. Negotiation then rests on grounds rather than toughness. Any final recap should match what the exchange actually established.",
      ],
    ],
    explanation: [
      "Chuyển nháp phản đối thành yêu cầu chính thức có căn cứ: giữ bất tiện thật, sửa cáo buộc sai, phân biệt nhận/thụ lý/trả lời/duyệt và nêu bước cần xác nhận.",
      "Turn an objection draft into a grounded formal request: preserve inconvenience, correct allegations, distinguish receipt/processing/reply/approval and name steps needing confirmation.",
      "将反对草稿改为有据正式请求，保留不便修正错误指控，区分收到受理回复获准并说明待确认步骤。",
    ],
    objectives: [
      [
        "Giữ các trạng thái và thời hạn đúng khi so thông báo với thư đề nghị.",
        "Preserve statuses and deadline scope when comparing a notice and request letter.",
        "比较通知与请求时保留状态和期限范围。",
      ],
      [
        "Viết và nói yêu cầu cụ thể, có phương án điều kiện và mốc cập nhật, không hứa thay bên kia.",
        "Write and voice a specific request with conditional alternatives and an update point, without promising for the other party.",
        "书面口头提出具体诉求、条件分支与更新点，不替他人作承诺。",
      ],
    ],
    points: [
      {
        title: [
          "鉴于…烦请…: lý do rồi đề nghị",
          "鉴于…烦请…: reason before request",
          "“鉴于……烦请……”先理由后请求",
        ],
        explanation: [
          "鉴于 dẫn sự việc làm căn cứ, 烦请 đánh dấu đề nghị chính thức. Chỉ dùng điều đã có nguồn làm lý do; cách nói trang trọng không biến suy đoán thành thật hoặc tạo bảo đảm bên nhận phải đồng ý. Giữ yêu cầu đủ cụ thể để trả lời.",
          "鉴于 introduces grounds and 烦请 marks a formal request. Use sourced matters as grounds: formality makes neither speculation true nor acceptance guaranteed. Keep the request specific enough to answer rather than merely more ceremonious.",
          "鉴于引出依据，烦请标明正式请求；理由应有来源，庄重语体不使猜测成真或保证对方同意。请求须具体可答，不只是增加客套。",
        ],
        examples: [
          [
            "鉴于周一晚无法参加，烦请说明转班条件。",
            "Jiànyú zhōuyī wǎn wúfǎ cānjiā, fánqǐng shuōmíng zhuǎnbān tiáojiàn.",
            "Do không thể dự tối thứ Hai, xin nêu điều kiện chuyển.",
            "As I cannot attend Monday evening, please explain transfer conditions.",
          ],
          [
            "鉴于下次日期未定，烦请告知更新时点。",
            "Jiànyú xià cì rìqī wèidìng, fánqǐng gàozhī gēngxīn shídiǎn.",
            "Do ngày lần sau chưa định, xin báo mốc cập nhật.",
            "As the next date is unsettled, please indicate an update time.",
          ],
        ],
      },
      {
        title: [
          "若…请…: giữ phương án là điều kiện",
          "若…请…: retain conditional alternatives",
          "“若……请……”保留条件分支",
        ],
        explanation: [
          "若 đặt điều kiện cho yêu cầu, không báo điều kiện đã đạt. Dùng hai nhánh chuyển được/chưa chắc để người nhận trả lời đúng trạng thái. 以便 nêu mục đích giúp mình quyết, không bảo đảm kết quả đã xảy ra. Đừng bỏ 若 khi thuật lại.",
          "若 conditions a request rather than states the condition holds. Possible-transfer and unsettled branches invite status-appropriate answers. 以便 states an intended purpose, not an achieved outcome. Keep 若 when reporting the request.",
          "若为请求设条件，不宣布条件已达；可转与未定两分支让对方按状态回答。以便说明目的，非结果已实现；转述不能漏若。",
        ],
        examples: [
          [
            "若能转入下一场，请说明确认步骤。",
            "Ruò néng zhuǎnrù xià yī chǎng, qǐng shuōmíng quèrèn bùzhòu.",
            "Nếu chuyển được sang lần sau, xin nêu bước xác nhận.",
            "If transfer to the next event is possible, please explain confirmation steps.",
          ],
          [
            "若暂时未定，请告知何时更新，以便我作决定。",
            "Ruò zànshí wèidìng, qǐng gàozhī héshí gēngxīn, yǐbiàn wǒ zuò juédìng.",
            "Nếu tạm chưa định, xin báo khi nào cập nhật để tôi quyết.",
            "If it is still unsettled, please say when you will update me so I can decide.",
          ],
        ],
      },
    ],
    vocabulary: [
      ["改期", "gǎiqī", "đổi lịch", "reschedule", "改变原定时间"],
      [
        "语体",
        "yǔtǐ",
        "lối diễn đạt theo tình huống",
        "register",
        "适应场合的表达方式",
      ],
      [
        "补救",
        "bǔjiù",
        "khắc phục ảnh hưởng",
        "remedy a problem",
        "采取措施减轻问题",
      ],
      [
        "腾出",
        "téngchū",
        "dành trống thời gian",
        "clear or make space",
        "安排出可用空间或时间",
      ],
      ["恶意", "èyì", "ý định xấu", "malice", "有意使人受损的想法"],
      [
        "诉求",
        "sùqiú",
        "điều yêu cầu được xử lý",
        "a stated request or demand",
        "希望得到处理的要求",
      ],
      [
        "名额",
        "míng'é",
        "suất tham gia",
        "a participation place",
        "可参加的人数位置",
      ],
      [
        "资格",
        "zīgé",
        "tư cách đủ điều kiện",
        "eligibility",
        "参加某事所需条件",
      ],
      [
        "回执",
        "huízhí",
        "biên nhận đã nhận yêu cầu",
        "an acknowledgment of receipt",
        "确认材料收到的回复",
      ],
      [
        "受理",
        "shòulǐ",
        "tiếp nhận để xử lý",
        "take for processing",
        "接下申请进入处理",
      ],
      ["获准", "huòzhǔn", "được chấp thuận", "be approved", "得到同意许可"],
      ["鉴于", "jiànyú", "xét việc đã nêu", "in view of", "考虑某一已知情况"],
      [
        "烦请",
        "fánqǐng",
        "xin vui lòng, giọng chính thức",
        "please, in formal requests",
        "礼貌请求对方处理",
      ],
      ["时点", "shídiǎn", "mốc thời gian", "a point in time", "时间中的某个点"],
      ["期限", "qīxiàn", "thời hạn", "a time limit", "规定的时间范围"],
      [
        "跟进",
        "gēnjìn",
        "theo dõi xử lý tiếp",
        "follow up",
        "继续了解或处理进展",
      ],
    ],
    questions: [
      [
        "甲对陆言已报名的名额怎么说明？",
        [
          "已取消全部资格",
          "只有转班成功才恢复",
          "当前名额保留，转入下一场另须确认",
        ],
        2,
        "当前名额与未来转场条件分开，乙把前者错误写成取消。",
      ],
      [
        "两个工作日的承诺具体是什么？",
        [
          "受理后回复下一步，不保证完成转班",
          "收到回执起连续两天内全部办完",
          "本周必定确认下一场日期",
        ],
        0,
        "起点是受理，单位为工作日，结果为回复下一步；不能扩大成批准完成。",
      ],
      [
        "乙的合理诉求怎样保留而不沿用错误指控？",
        [
          "只剩感谢，删除所有不便",
          "说明新时段冲突并请求状态、条件及更新点",
          "把保留名额重复写成资格被取消",
        ],
        1,
        "事实冲突支持具体请求，不需要捏造取消或猜测恶意。",
      ],
      [
        "下次日期未知主要支持哪种表达？",
        [
          "组织者已拒绝所有报名者",
          "转入未来活动已经自动获准",
          "请求更新时点及尚待确认事项",
        ],
        2,
        "未定与拒绝、获准都不同，应该问具体信息而非补结论。",
      ],
      [
        "“若能转入下一场，请说明确认步骤”为什么合适？",
        [
          "请求以可能条件为前提，没有预先宣布已获准",
          "它取消了名额确认条件",
          "若意味着对方已经保证有位",
        ],
        0,
        "若保留条件，说明步骤是请求，不是既定处理结果。",
      ],
      [
        "电话跟进最后应复述什么？",
        [
          "本人猜测的最有利方案并说双方同意",
          "双方实际确认的下一步，未知仍列待答",
          "用沉默和回执推定全部同意",
        ],
        1,
        "核对真实确认与未决事项，避免把受理或收到改成接受方案。",
      ],
    ],
    typing: [
      "乱序重组正式请求，以鉴于开头，不加词语：烦请告知／更新时点／鉴于下次日期未定。",
      "鉴于下次日期未定烦请告知更新时点",
      "鉴于陈述未定的事实，烦请提出可回答的更新请求，不保证日期已定。",
    ],
    pronunciation: [
      [
        "鉴于周一晚无法参加，烦请说明转班条件。",
        "Jiànyú zhōuyī wǎn wúfǎ cānjiā, fánqǐng shuōmíng zhuǎnbān tiáojiàn.",
        "Ngắt sau 参加 để nghe lý do rồi đề nghị; 烦请 không nuốt thành chỉ một âm. 转 trong 转班 đọc zhuǎn thanh ba, không dùng zhuàn chỉ quay vòng. Pinyin giữ thanh từ điển; giọng lịch sự không xóa nghĩa không thể tham gia.",
        "Pause after 参加 to distinguish grounds from request; keep both syllables of 烦请. 转 in 转班 is third-tone zhuǎn, not zhuàn for revolving. Pinyin displays lexical tones; courteous delivery retains the inability to attend.",
        "参加后停分出理由请求，烦请两音清楚；转班的转读三声zhuǎn非旋转zhuàn。拼音保留词典声调，礼貌不能删无法参加的意思。",
      ],
      [
        "若暂时未定，请告知何时更新，以便我作决定。",
        "Ruò zànshí wèidìng, qǐng gàozhī héshí gēngxīn, yǐbiàn wǒ zuò juédìng.",
        "Giữ 若 để người nghe biết điều kiện chưa chắc, ngắt sau 更新 rồi nêu mục đích với 以便. 更 trong 更新 đọc gēng thanh một; không dùng gèng nghĩa hơn. Không đọc mục đích như kết quả đã xảy ra, và giữ lời hỏi mốc cập nhật rõ.",
        "Retain 若 so the condition remains unsettled; pause after 更新 before the purpose with 以便. 更 in 更新 is first-tone gēng, not gèng meaning more. Do not deliver a purpose as an achieved result; keep the update request clear.",
        "若读清保留条件，更新后停再引以便目的；更新的更读一声gēng非更好的gèng。目的不能读成已实现结果，更新请求须清楚。",
      ],
    ],
    writing: {
      prompt: [
        "Viết thư 220–500 chữ Hán thay Ất: nêu bất tiện đúng, xác nhận trạng thái suất và xin phương án/mốc cập nhật có điều kiện. Giữ điểm bắt đầu, đơn vị và phạm vi trả lời của thông báo; không thêm cam kết hay ác ý.",
        "Write a 220–500-Han replacement for B: state the actual inconvenience, ask about retained status and request conditional options/update timing. Preserve the notice's deadline basis, unit and reply scope without invented promises or malice.",
        "写220—500汉字替代乙，说明真实不便、请求名额状态与有条件方案更新，保留期限起点单位回复范围，不造承诺恶意。",
      ],
      model:
        "您好，我已报名原定周六上午的讲解练习，并为该时段腾出了时间。通知改到下周一晚，但我已有其他安排，无法参加。我理解主题不变且当前名额保留，因此不把改期写成资格被取消。鉴于这一冲突，烦请确认保留名额状态及申请转入下一次同主题活动的条件。若能转入，请说明确认步骤；若日期或名额仍未定，请告知何时更新及尚待确认事项，以便我决定是否保留当前安排。我也想核对申请是否收到、何时受理。通知是在受理后两个工作日内回复下一步，不是连续两天内保证转班完成；收到回执也不代表获准。我的诉求是获得可作决定的信息及可行替代，不推测组织者恶意，也不要求预先保证未知的空位。请将实际确认的下一步书面回复，未定内容注明待答，谢谢。",
      rubric: [
        [
          "Đúng giờ đổi, việc trùng và giữ suất; sửa hai cáo buộc không có nguồn.",
          "Retain changed times, conflict and retained place; correct the two unsourced allegations.",
          "改期冲突保留名额准确，修正两项无据指控。",
        ],
        [
          "Phân biệt nhận/thụ lý/trả lời/duyệt, hạn hai ngày làm việc và điều kiện lần sau.",
          "Distinguish receipt/processing/reply/approval, the two-working-day scope and later-event conditions.",
          "收到受理回复获准分明，两个工作日范围与后场条件保留。",
        ],
        [
          "Thư có yêu cầu trả lời được, nhánh điều kiện/mốc cập nhật và giọng chính thức giữ nhu cầu thật.",
          "Offer answerable requests, conditional branches/update timing and formal language preserving the substantive need.",
          "请求可答有条件分支更新点，正式语体保留实质需求。",
        ],
      ],
    },
    speaking: {
      prompt: [
        "Đóng vai Lục Ngôn gọi theo dõi: kiểm nhận/thụ lý, nêu xung đột lịch, hỏi bước xác nhận hoặc mốc cập nhật; cuối cuộc nhắc điều đã xác nhận và giữ điều chưa biết. Không ép hứa chuyển ngay.",
        "As Lu, follow up by phone: check receipt/processing, state the conflict, ask confirmation steps or update timing, then recap confirmed and unknown matters without demanding immediate transfer.",
        "扮陆言电话跟进，核对收到受理、说明冲突、询问确认或更新，结尾复述已定未定，不逼立即转班保证。",
      ],
      model:
        "您好，我想跟进改期后的转班申请，请先帮我确认是否收到，以及是否已受理。我原来为周六上午留了时间，改到周一晚就与已有安排冲突，无法参加。通知说当前名额保留，所以我不是要求恢复被取消的资格，而是想知道替代活动条件。若能转入下一场同主题活动，请说明名额确认的步骤；若日期仍未定，请告知何时更新，我再决定是否保留当前名额。两个工作日内回复下一步与完成转班不同，也要核对受理起点，不能直接从回执推定获准。我希望获得明确信息，不先判断谁有恶意。我们结束前核对一下：您现在确认了哪些状态，下一步谁负责联系、何时更新，还有哪些事项待答？我会按实际确认内容记录，不把没回答的部分算作双方已同意，也不会把询问说成确定结果。",
      rubric: [
        [
          "Nêu bất tiện và lý do gọi gọn, kiểm trạng thái thay vì tự tuyên bố bị hủy hay được duyệt.",
          "State inconvenience and purpose concisely, checking status rather than declaring cancellation or approval.",
          "不便目的简明，核对状态不自断取消或获准。",
        ],
        [
          "Giữ điều kiện/ngày làm việc, hỏi người phụ trách và mốc cập nhật mà không chế bảo đảm.",
          "Retain conditions/working-day scope and ask responsible actor/update timing without invented guarantees.",
          "保留条件工作日范围，问负责人与更新点，不造保证。",
        ],
        [
          "Nhắc bước đúng điều hai bên xác nhận, nói rõ chưa biết; giọng hợp tác vẫn giữ nhu cầu.",
          "Recap actual confirmations and unknowns; cooperative delivery retains the need.",
          "复述双方实认步骤与未知，合作语气保留需求。",
        ],
      ],
    },
    review: [
      [
        "Che nguồn, kể giờ cũ/mới, hai lỗi thư nháp, bốn trạng thái và phạm vi hạn trả lời; viết một yêu cầu cập nhật không tuyên bố đã duyệt.",
        "Hide sources and recall times, two draft errors, four statuses and reply scope; write an update request without claiming approval.",
        "遮来源回忆原新时间、两误、四状态与回复范围，写未宣获准的更新请求。",
      ],
      [
        "Tạo thông báo hư cấu đổi lịch khác rồi viết thư/câu gọi theo dõi; đánh dấu sự việc có nguồn, đề nghị có điều kiện và điều còn chờ xác nhận.",
        "Create another fictional rescheduling notice and written/spoken follow-up, marking sourced facts, conditional requests and outstanding confirmations.",
        "拟另一虚构改期通知及书面口头跟进，标明有据事实条件请求待确认。",
      ],
    ],
  },
  {
    title: [
      "Nhượng bộ không phải nhận hết",
      "Concession is not blanket acceptance",
      "让步不是照单全收",
    ],
    paragraphs: [
      [
        "语言互助小组讨论错误应当马上纠正，还是留到话轮结束。下列专栏与课堂记录均为虚构，练习让步反驳和有条件建议，不是已验证的教学研究。讨论不仅关乎说得准，还关乎任务能否继续、学习者愿意怎样接受反馈；把这些目标混成一个对错，很难提出可执行的安排。",
        "Nhóm hỗ trợ ngôn ngữ bàn nên sửa lỗi ngay hay để hết lượt lời. Chuyên mục và ghi chép lớp dưới đây đều hư cấu, luyện công nhận rồi phản biện và đề nghị có điều kiện, không phải nghiên cứu dạy học đã xác minh. Cuộc bàn không chỉ về nói chính xác, mà còn nhiệm vụ tiếp tục được không và người học muốn nhận phản hồi thế nào. Gộp các mục tiêu thành một đúng sai thì khó đưa bố trí thực hiện được. Cần nói rõ đang đáp câu hỏi nào trước khi kết luận về cách sửa.",
        "A language-support group debates correction immediately or after a turn. The column and classroom notes are fictional practice in concession, rebuttal and conditional advice, not validated educational research. Accuracy is one issue; another is whether the task continues and how learners want feedback. Combining these goals into one right-or-wrong judgment makes workable arrangements difficult. State which question is being answered before concluding how correction should happen.",
      ],
      [
        "来源甲是指导者王宜的专栏：“错误若不立刻指出，就可能被记住。既然学习者愿意纠错，就应每处马上打断。”王宜强调准确和避免重复，担心结束后忘记原句。这个目标值得认真回应，但从愿意接受反馈到接受任何时间和方式，中间仍有需要确认的条件。",
        "Nguồn Giáp là chuyên mục người hướng dẫn Vương Nghi: “Không chỉ lỗi ngay thì có thể nhớ nó. Đã muốn sửa thì phải ngắt ngay mọi chỗ”. Vương Nghi nhấn chính xác, tránh lặp và lo hết hoạt động sẽ quên câu gốc. Mục tiêu ấy đáng được đáp nghiêm túc, nhưng từ sẵn lòng nhận phản hồi đến chấp nhận mọi lúc và mọi cách còn có điều kiện cần hỏi. Không nên làm lý do của Giáp yếu hơn để dễ bác, cũng không tự coi sự đồng ý chung là đã đồng ý với mọi cách ngắt lời.",
        "Source A is adviser Wang Yi's column: an uncorrected error might be remembered, so willing learners should be interrupted at every error. Wang values accuracy and avoiding repetition, worrying the original sentence may be forgotten later. Address that concern seriously. Willingness to receive feedback, however, does not establish acceptance of every timing and method. Do not weaken A's reason for an easy rebuttal or treat general willingness as agreement to every interruption.",
      ],
      [
        "来源乙是林可的两则课堂记录。一次约时间时，三点与四点发生误解，搭档立即问清，双方才能继续安排。另一次讲周末经历，学习者用了不合适的量词；搭档接连打断后，学习者忘了原先要说的故事。不过记录没有长期回访，不能判断哪种方法最终记得更牢。",
        "Nguồn Ất là hai ghi chép của Lâm Khả. Lần hẹn giờ, ba với bốn giờ bị hiểu khác; bạn cùng tập hỏi rõ ngay nên cả hai tiếp tục hẹn. Lần kể cuối tuần, người học dùng lượng từ chưa phù hợp; sau nhiều lần bị ngắt, họ quên câu chuyện định kể. Tuy vậy không có theo dõi lâu dài để biết cách nào cuối cùng nhớ chắc hơn. Hai việc trước mắt có thể gợi bố trí khác nhau, nhưng chưa đủ cho kết luận về hiệu quả học bền hay mọi người học.",
        "Source B records two episodes. A three-versus-four-o'clock misunderstanding blocks an appointment until the partner asks immediately. In a weekend story, repeated interruptions over an unsuitable measure word precede the learner forgetting the intended story. No long-term follow-up compares retention. These immediate observations can inform different arrangements, but not establish lasting learning effects or results for every learner. Keep the observed task consequences separate from those wider questions.",
      ],
      [
        "甲提出普遍建议，乙提供不同任务中的片段观察，不能直接当成互相等量的证明。乙支持当下澄清时间的必要，也提醒打断可能影响叙事；它不证明每次打断都坏，更不推翻准确本身。反驳应保留甲的最强理由，再指出建议从目标扩大成无条件做法的地方。",
        "Giáp đưa lời khuyên chung, Ất cho quan sát từng đoạn ở nhiệm vụ khác, không thể coi là hai chứng minh ngang loại. Ất hỗ trợ nhu cầu làm rõ giờ lúc đó và nhắc ngắt có thể ảnh hưởng kể; không chứng minh mọi lần ngắt đều xấu hay bác bỏ chính xác. Phản biện cần giữ lý do mạnh nhất của Giáp rồi chỉ chỗ mục tiêu bị kéo thành cách làm vô điều kiện. Nhận một mối lo không buộc nhận toàn bộ phương án, nhưng cũng không cho bỏ mối lo ấy khỏi câu đáp.",
        "A offers general advice; B offers episodes from different tasks, rather than an equivalent competing proof. B supports immediate time clarification and warns of possible narrative disruption. It proves neither that every interruption is bad nor that accuracy is unimportant. Preserve A's strongest reason and identify the move from a goal to an unconditional method. Acknowledging a concern neither accepts the whole proposal nor permits deleting the concern from a response.",
      ],
      [
        "可以先说：“诚然，及时发现错误能回应你对重复的担心；然而，是否中断还要看错误怎样影响当前任务。”这里承认的是目标与可能帮助，不保证立刻改就一定长期记住。若只说各有道理而不解释何时采用哪种反馈，听者仍不知道下一轮具体怎样配合。",
        "Có thể nói trước: “Đúng là phát hiện lỗi kịp có thể đáp lo lặp của bạn; tuy nhiên có ngắt không còn tùy lỗi ảnh hưởng nhiệm vụ hiện tại thế nào”. Ở đây công nhận mục tiêu và khả năng giúp, không bảo đảm sửa ngay là nhớ lâu chắc chắn. Chỉ nói ai cũng có lý mà không giải thích lúc nào dùng phản hồi nào thì người nghe vẫn chưa biết vòng sau phối hợp ra sao. Cần đưa điều kiện thành lời, thay vì dùng câu nhượng bộ chỉ để tạo vẻ cân bằng.",
        "First acknowledge that timely detection can address the repetition concern, then qualify interruption by its effect on the current task. This concedes the goal and possible help, not guaranteed long-term retention from immediate correction. Merely saying both sides have a point leaves the next interaction unspecified. Make the conditions explicit rather than use a concession solely to sound balanced. Listeners should know when each form of feedback is proposed.",
      ],
      [
        "即便当场反馈有帮助，也不足以推出每个错误都要马上打断。时间听错阻碍约定，适合先核对；叙事中不妨先记例句，结束后依学习者选择讨论。这个建议须说明只依据现有片段作暂时安排，若任务或偏好改变，就需要再确认，而不是把两则记录变成永久规则。",
        "Dù phản hồi tại chỗ có ích, cũng chưa đủ suy mọi lỗi đều phải ngắt ngay. Nghe sai giờ cản hẹn thì nên kiểm trước; trong kể chuyện có thể ghi câu rồi hết lượt bàn theo lựa chọn người học. Đề nghị chỉ dựa các đoạn hiện có để bố trí tạm; nhiệm vụ hay sở thích đổi thì hỏi lại, không biến hai ghi chép thành luật vĩnh viễn. Từ 即便 cho phép tạm nhận tiền đề để kiểm kết luận rộng, không công bố rằng tiền đề đã được đo ở mọi hoàn cảnh.",
        "Even if on-the-spot feedback helps, it does not follow that every error requires interruption. Clarify an appointment-blocking time; in narration, consider noting the sentence for later discussion by learner preference. State that this is a provisional arrangement from the available episodes. Recheck changed tasks or preferences instead of making two notes a permanent rule. 即便 may grant a premise for argument without declaring it empirically measured in every setting.",
      ],
      [
        "反馈可以先复述理解，再问：“你是说三点见面，还是四点？”不要顺便评价整个人能力。故事结束后可说：“刚才那句我们一起看看量词好吗？”问题让对方选择如何处理，不把没有立即讨论当成拒绝学习。双方也可约定表示希望继续说或停下解释的信号。",
        "Phản hồi có thể nói lại cách hiểu rồi hỏi: “Bạn nói gặp ba giờ hay bốn giờ?”. Không tiện thể đánh giá toàn bộ năng lực người kia. Sau câu chuyện có thể hỏi: “Câu vừa rồi mình cùng xem lượng từ nhé?”. Câu hỏi cho chọn cách xử lý, không xem chưa bàn ngay là từ chối học. Hai bên cũng có thể hẹn tín hiệu muốn kể tiếp hoặc dừng giải thích. Đây là lời đề nghị và kiểm hiểu, không phải một điểm chấm chính thức hay quyền ép người kia ngừng nói.",
        "Restate your understanding, then ask whether the meeting is at three or four, without judging the person's whole ability. After the story, invite a look at the measure word. Such questions permit a choice; delaying discussion need not reject learning. Partners can agree signals for continuing or stopping to explain. These are proposals and understanding checks, not formal proficiency scores or an entitlement to make another person stop speaking.",
      ],
      [
        "下一次可分别记录误解是否解除、故事能否继续与学习者偏好，日后再看回忆情况。这些计划尚未实施，不能写成证据。可靠建议把观察、让步和行动条件连起来，既不取消纠错，也不以准确为名忽略交流目的。口头辩论最后应复述共同接受的范围与仍待检验的部分。",
        "Lần sau có thể ghi riêng đã gỡ hiểu nhầm chưa, kể tiếp được không và sở thích người học, rồi theo trí nhớ sau này. Kế hoạch chưa làm không được viết thành bằng chứng. Đề nghị đáng tin nối quan sát, nhượng bộ và điều kiện hành động, không bỏ sửa lỗi cũng không nhân danh chính xác để quên mục đích giao tiếp. Cuối tranh luận miệng nên nhắc phạm vi hai bên cùng nhận và phần còn cần kiểm. Chỉ nói rõ điều cùng nhận, không làm đề nghị của mình thành quyết định chung chưa có.",
        "A later session could separately record resolved misunderstandings, narrative continuation and preferences, then examine recall later. Unperformed plans are not evidence. Connect observations, concessions and action conditions, retaining correction without ignoring communication in accuracy's name. End an oral debate by restating what both sides accept and what remains to be tested. Do not turn your proposal into a shared decision that has not been reached.",
      ],
    ],
    explanation: [
      "Công nhận lý do mạnh nhất của đối phương rồi kiểm bước suy từ mục tiêu sang cách làm vô điều kiện; đề nghị sửa lỗi theo nhiệm vụ, sở thích và chứng cứ hiện có.",
      "Acknowledge the strongest opposing reason, then examine the move from a goal to an unconditional method; condition feedback on task, preference and available evidence.",
      "承认对方最强理由，检验从目标到无条件做法的推论，依任务偏好及现有依据提出反馈安排。",
    ],
    objectives: [
      [
        "Phân biệt nhượng bộ mục tiêu với đồng ý mọi cách sửa, và quan sát hiện tại với hiệu quả nhớ lâu.",
        "Distinguish conceding a goal from accepting every method, and immediate observations from long-term retention.",
        "区分目标让步与全盘接受做法、当下观察与长期记忆效果。",
      ],
      [
        "Tranh luận có câu công nhận, phản biện phạm vi và đề nghị thực hiện được, giữ điều cần kiểm.",
        "Build a debate with acknowledgment, scoped rebuttal and workable advice, preserving open tests.",
        "以承认范围反驳可执行建议构成辩论，保留待检验部分。",
      ],
    ],
    points: [
      {
        title: [
          "诚然…然而…: nhận một phần rồi giới hạn",
          "诚然…然而…: concede and qualify",
          "“诚然……然而……”承认并限定",
        ],
        explanation: [
          "诚然 nhận lý do hoặc điểm đang xét, 然而 đưa giới hạn không bị điểm đó xóa. Nêu chính xác nhận điều gì, không mở bằng lịch sự rồi bác sạch; cũng không nhận một mục tiêu thành chấp nhận mọi phương pháp liên quan.",
          "诚然 acknowledges a reason or point; 然而 introduces a limit that survives it. Specify the concession rather than politely opening then dismissing everything. Accepting one goal does not accept every associated method.",
          "诚然承认所论的一点，然而引出未被该点取消的限定。须准确说明让步内容，不先客气后全盘否定，也不把承认目标变成接受全部方法。",
        ],
        examples: [
          [
            "诚然，准确很重要；然而，反馈时机还需协商。",
            "Chéngrán, zhǔnquè hěn zhòngyào; rán'ér, fǎnkuì shíjī hái xū xiéshāng.",
            "Đúng là chính xác quan trọng; tuy nhiên thời điểm phản hồi còn cần bàn.",
            "Accuracy matters; however, feedback timing still needs agreement.",
          ],
          [
            "诚然，这则记录有启发；然而，它不证明长期效果。",
            "Chéngrán, zhè zé jìlù yǒu qǐfā; rán'ér, tā bú zhèngmíng chángqī xiàoguǒ.",
            "Đúng là ghi chép này gợi ý; tuy nhiên không chứng minh hiệu quả dài hạn.",
            "The note is informative; however, it does not prove long-term effects.",
          ],
        ],
      },
      {
        title: [
          "即便…也…: tạm nhận tiền đề để kiểm kết luận",
          "即便…也…: grant a premise to test a conclusion",
          "“即便……也……”暂认前提检验结论",
        ],
        explanation: [
          "即便 có thể đặt tình huống giả định hoặc tạm nhận, 也 giữ kết luận vẫn còn sau nhượng bộ. Nó không tự chứng minh tiền đề là thật. Dùng trong phản biện để chỉ vì sao điều đúng một phần chưa đủ kéo theo quy tắc cho mọi lúc.",
          "即便 can hypothesize or provisionally grant a premise; 也 retains a conclusion despite that concession. It does not itself prove the premise. In rebuttal, show why partial truth is insufficient for a rule applying at every moment.",
          "即便可提出假设或暂认前提，也保留让步后的判断；结构本身不证明前提真实。反驳应解释为何部分成立不足以推出任何时候的规则。",
        ],
        examples: [
          [
            "即便当场反馈有帮助，也不等于每处都要打断。",
            "Jíbiàn dāngchǎng fǎnkuì yǒu bāngzhù, yě bù děngyú měi chù dōu yào dǎduàn.",
            "Dù phản hồi ngay có ích, cũng không có nghĩa chỗ nào cũng ngắt.",
            "Even if immediate feedback helps, it does not mean interrupting everywhere.",
          ],
          [
            "即便对方愿意纠错，也要确认怎样处理。",
            "Jíbiàn duìfāng yuànyì jiūcuò, yě yào quèrèn zěnyàng chǔlǐ.",
            "Dù bên kia muốn sửa lỗi, vẫn cần hỏi cách xử lý.",
            "Even if the partner welcomes correction, clarify how to handle it.",
          ],
        ],
      },
    ],
    vocabulary: [
      [
        "让步",
        "ràngbù",
        "công nhận một phần khi lập luận",
        "a concession in argument",
        "在论证中承认对方部分理由",
      ],
      [
        "反驳",
        "fǎnbó",
        "phản biện nhận định",
        "rebut a claim",
        "说明某种判断为何不成立",
      ],
      [
        "照单全收",
        "zhào dān quán shōu",
        "nhận hết không phân biệt",
        "accept everything wholesale",
        "不加区分地全部接受",
      ],
      [
        "话轮",
        "huàlún",
        "lượt lời",
        "a speaking turn",
        "一方在交谈中的发言轮次",
      ],
      [
        "时机",
        "shíjī",
        "thời điểm thích hợp",
        "an appropriate moment",
        "适合行动的时间",
      ],
      [
        "中断",
        "zhōngduàn",
        "ngắt tiến trình",
        "interrupt a process",
        "使正在进行的事停下",
      ],
      ["量词", "liàngcí", "lượng từ", "a measure word", "表示计量单位的词"],
      [
        "澄清",
        "chéngqīng",
        "làm rõ chỗ hiểu nhầm",
        "clarify",
        "使含糊或误解清楚",
      ],
      ["叙事", "xùshì", "kể diễn biến", "narration", "讲述事件过程"],
      [
        "回访",
        "huífǎng",
        "theo dõi hỏi lại sau",
        "follow up later",
        "之后再次了解情况",
      ],
      ["牢固", "láogù", "vững chắc", "firm or well retained", "稳定不易改变"],
      [
        "无条件",
        "wú tiáojiàn",
        "không có điều kiện giới hạn",
        "unconditional",
        "没有范围限制条件",
      ],
      [
        "推翻",
        "tuīfān",
        "bác bỏ kết luận",
        "overturn a conclusion",
        "否定原有判断",
      ],
      [
        "协商",
        "xiéshāng",
        "thương lượng cách làm",
        "negotiate",
        "通过讨论安排做法",
      ],
      ["暂时", "zànshí", "tạm thời", "provisional", "在一定时间内尚可调整"],
      [
        "检验",
        "jiǎnyàn",
        "kiểm bằng chứng hoặc cách làm",
        "test or examine",
        "检查是否成立",
      ],
    ],
    questions: [
      [
        "甲最值得保留的理由是什么？",
        [
          "准确及避免重复的目标，并担心忘记原句",
          "只要说话者慢就能力差",
          "任何未来调查都已经完成",
        ],
        0,
        "先认真回应准确、重复及原句遗忘的担心，不把对方改成较弱立场。",
      ],
      [
        "从愿意纠错到每处马上打断，遗漏了什么？",
        [
          "每个人都明确拒绝任何反馈",
          "具体时机、方式与任务影响仍需确认",
          "说得准在所有任务都无关",
        ],
        1,
        "一般反馈意愿不等于接受所有时间方式，甲的目标不直接证明无条件规则。",
      ],
      [
        "乙能支持哪种判断而不扩大范围？",
        [
          "任何打断都使长期学习失败",
          "延后一定比当场记得更牢",
          "时间误解须澄清，叙事打断可能影响当下，长期效果未测",
        ],
        2,
        "片段记录支持当下差异，不构成长期回访或所有场景的结论。",
      ],
      [
        "用诚然…然而…回应甲，哪项更准确？",
        [
          "承认准确目标，说明时机需按任务偏好安排",
          "先说同意然后否定一切纠错",
          "接受目标就必须无条件照做",
        ],
        0,
        "让步有明确范围，限制不抹去目标也不把目标扩大成全部做法。",
      ],
      [
        "“即便当场反馈有帮助，也不足以…”表达什么？",
        [
          "已经研究证明任何场合有帮助",
          "暂认可能前提，检验它是否足以推出普遍做法",
          "承认所有打断必定无效",
        ],
        1,
        "即便可暂认或假设，不是实证；有帮助未必足以推出每处打断。",
      ],
      [
        "哪种下一步把建议与证据分开？",
        [
          "把未实施回访写成已证明最佳方法",
          "只写各有道理不说明配合",
          "按任务约反馈并计划分项记录，未做调查仍待检验",
        ],
        2,
        "提出可执行暂时安排与后续记录，不伪称计划已经提供效果证明。",
      ],
    ],
    typing: [
      "乱序重组假设让步句，以即便开头，不加词语：也要确认怎样处理／愿意纠错／即便对方。",
      "即便对方愿意纠错也要确认怎样处理",
      "即便可暂认意愿，仍保留处理方式需要确认的结论。",
    ],
    pronunciation: [
      [
        "诚然，准确很重要；然而，反馈时机还需协商。",
        "Chéngrán, zhǔnquè hěn zhòngyào; rán'ér, fǎnkuì shíjī hái xū xiéshāng.",
        "Tách phần công nhận với phần giới hạn bằng ngắt trước 然而, nhấn 时机 thay vì phủ chính xác. 然而 dùng dấu tách âm rán'ér để thấy âm tiết; 然 không đọc như 让. Nhịp cho người nghe nhận phạm vi nhượng bộ, không biến nó thành nhận mọi cách làm.",
        "Pause before 然而 to distinguish concession from its surviving limit, stressing 时机 rather than denying accuracy. The apostrophe in rán'ér separates syllables; 然 differs from 让. Make the concession's scope audible without accepting every method.",
        "然而前停分出承认限定，突出时机不否定准确；rán'ér撇号分音，然不同于让。让步范围须听清，不扩大接受全部方法。",
      ],
      [
        "即便当场反馈有帮助，也不等于每处都要打断。",
        "Jíbiàn dāngchǎng fǎnkuì yǒu bāngzhù, yě bù děngyú měi chù dōu yào dǎduàn.",
        "Ngắt sau 帮助 để phân tiền đề tạm nhận và kết luận còn giữ. 处 trong 每处 đọc chù thanh bốn chỉ chỗ, khác chǔ trong 处理; 不 trước 等 thanh ba giữ bù. Đọc rõ 每处 để người nghe nhận phạm vi phổ quát đang bị bác.",
        "Pause after 帮助 to separate the granted premise from the retained conclusion. 处 in 每处 is chù for place, unlike chǔ in 处理; 不 before third-tone 等 stays bù. Keep 每处 clear so the universal scope being rejected is audible.",
        "帮助后停，暂认前提与保留结论分开；每处读chù非处理的chǔ，不在三声等前读bù。读清每处以标出被反驳的普遍范围。",
      ],
    ],
    writing: {
      prompt: [
        "Viết phản hồi 220–500 chữ Hán cho Giáp: giữ lý do mạnh nhất, công nhận có giới hạn, dùng hai ghi chép để đề nghị cách theo nhiệm vụ/sở thích. Nêu điều chưa đo, không viết kế hoạch thành chứng cứ.",
        "Write a 220–500-Han response to A: retain its strongest reason, make a scoped concession and use both episodes to propose task/preference-based feedback. State unmeasured effects; plans are not evidence.",
        "写220—500汉字回应甲，保留最强理由作范围让步，据两记录提出任务偏好安排，说明未测，不把计划当证据。",
      ],
      model:
        "王宜担心错误重复和结束后忘记原句，强调准确，这个理由应认真回应。诚然，及时发现错误可能帮助处理该担心；然而，愿意纠错不等于接受每处马上打断，还需确认任务与方式。乙中三点四点误解阻碍约定，立即问清支持继续交流；叙事中量词反馈接连打断后，学习者忘了故事，提醒当下成本。两则记录没有长期回访，不能据此宣称哪种方法永远记得更牢。即便当场反馈有帮助，也不足以推出所有错误都在同一时刻处理。可暂时约定影响任务理解时先澄清，叙事例句先记、结束后依偏好讨论，并设置继续或解释的信号。之后分项观察误解、故事与回忆，计划未做仍不是证明。建议保留纠错目标，也保留交流目的；条件变化时再确认，不以各有道理代替下一步。",
      rubric: [
        [
          "Giữ lý do chính xác/tránh lặp/quên câu của Giáp, không dựng đối phương yếu đi.",
          "Retain A's accuracy/repetition/original-sentence concern without weakening the opponent.",
          "保留甲准确重复原句担心，不弱化对方立场。",
        ],
        [
          "Đúng phạm vi hai ghi chép, không chốt trí nhớ dài hạn hoặc phổ quát hóa mọi lần ngắt.",
          "Keep both episodes' scope without declaring long-term retention or universal interruption effects.",
          "两片段范围准确，不断长期记忆或普遍打断效果。",
        ],
        [
          "Có nhượng bộ/giới hạn và đề nghị thực hiện theo điều kiện, kế hoạch phân biệt bằng chứng.",
          "Provide concession/limits and conditional workable advice, separating plans from evidence.",
          "让步限定与可执行条件建议齐备，计划证据分开。",
        ],
      ],
    },
    speaking: {
      prompt: [
        "Tranh luận với người muốn ngắt mọi lỗi: nói lại đúng mối lo của họ, công nhận một phần, phản biện phạm vi và đề nghị tín hiệu/cách phản hồi theo nhiệm vụ. Cuối cùng kiểm điều hai bên cùng nhận và điều còn chưa đo.",
        "Debate someone favoring interruption at every error: restate the concern, concede part, rebut scope and propose task-based signals/feedback. End by checking shared ground and unmeasured effects.",
        "与主张每错打断者辩论，准确重述担心、部分让步、范围反驳及任务信号建议，结尾核对共同认可和未测效果。",
      ],
      model:
        "我理解你希望说得准，担心错误重复和结束后忘记原句，不会把这当成没有必要。诚然，当场指出可能有帮助；然而，愿意反馈不等于每处每时都同意被打断。三点四点影响约定时，我赞成先问清再继续；讲故事的量词可以先记，等话轮结束再依学习者偏好讨论。乙只记录当下任务，没有证明长期哪种更好，所以我也不保证延后一定记牢。即便某次立即纠错有效，也不能直接成为所有任务的规则。我们能否约信号，让对方表明想继续说还是停下解释，影响理解时先澄清？下一次分别看误解是否解除、叙事能否继续和偏好，再计划回访。现在确认一下：我们都重视准确，也愿意商量时机，但长期效果仍待观察，对吗？如果任务变化，我们再调整，不以礼貌让步取消真实条件。",
      rubric: [
        [
          "Nghe được lý do phía khác, công nhận có phạm vi rồi giới hạn thay vì phủ hết.",
          "Make the other reason audible and concede with scope before qualifying rather than dismissing all.",
          "对方理由可听，让步有范围再限定，不全盘否定。",
        ],
        [
          "Dùng hai nhiệm vụ, tín hiệu và sở thích để đề nghị cụ thể, không hứa trí nhớ chắc.",
          "Use both tasks, signals and preference in a specific proposal without guaranteed retention.",
          "两任务信号偏好构成具体建议，不保证记忆。",
        ],
        [
          "Nhịp nhượng bộ/chuyển ý rõ, kết bằng kiểm phạm vi chung và chưa biết chứ không ép đồng ý.",
          "Mark concession/turns and end with a check of shared scope/unknowns rather than forced agreement.",
          "让步转折节奏清楚，核对共同范围未知，不强迫同意。",
        ],
      ],
    },
    review: [
      [
        "Che nguồn, nhớ lý do mạnh nhất Giáp, hai nhiệm vụ Ất, bước suy bị mở rộng và một điều chưa được đo.",
        "Hide sources and recall A's strongest reason, B's two tasks, the widened inference and one unmeasured effect.",
        "遮来源回忆甲最强理由乙两任务、扩大推论及一未测。",
      ],
      [
        "Với một tranh luận giả định khác, viết lời công nhận/giới hạn bằng hai cấu trúc rồi đề nghị điều kiện hành động; phân rõ dữ kiện, giả định và kế hoạch.",
        "For another fictional debate, concede/qualify with both patterns and propose action conditions, separating facts, assumptions and plans.",
        "为另一虚构争论用两结构承认限定再提行动条件，区分事实假设计划。",
      ],
    ],
  },
  {
    title: [
      "Đề án thử nhóm đọc tối",
      "A night-reading trial proposal",
      "夜读小组的试行说明",
    ],
    paragraphs: [
      [
        "书店拟试办双语夜读，组织者要给场地与读者可执行说明。计划与访谈为虚构，非已举办活动。任务保留参与机会，说明时间、空间、反馈及记录条件；不能把提案写成批准，也不能因有条件就取消全部可能。",
        "Nhà sách dự định thử nhóm đọc tối song ngữ, và người tổ chức cần hướng dẫn thực hiện được cho bên địa điểm cùng người đọc. Kế hoạch, phỏng vấn đều hư cấu, không phải hoạt động đã diễn ra. Nhiệm vụ giữ cơ hội tham gia, nêu điều kiện giờ, không gian, phản hồi và bản ghi. Không viết đề xuất thành đã duyệt, cũng không vì còn điều kiện mà xóa mọi khả năng. Cần giữ rõ ai đang đề nghị gì và việc nào phải xác nhận trước khi có thể công bố.",
        "A bookshop proposes a bilingual night-reading trial, requiring workable information for the venue and readers. The plan and interviews are fictional, not an event already held. Preserve participation while specifying time, space, feedback and recording conditions. Neither turn a proposal into approval nor eliminate every possibility because conditions remain. Keep actors, proposals and necessary confirmations clear before anything can be announced as settled.",
      ],
      [
        "来源甲为组织者草案：周六十九点到二十点半在后排活动，最多十二位读者、两名志愿者。先三十分钟阅读，四十五分钟讨论，最后十五分钟复查。草案拟宣传全程自由交流、每个错误即时纠正，并默认把录音公开供复习。这些都是拟议安排，不是已确认承诺或效果记录。",
        "Nguồn Giáp là nháp: thứ Bảy từ 19 giờ tới 20 giờ 30 ở phía sau, tối đa mười hai người đọc và hai tình nguyện viên. Đầu ba mươi phút đọc, bốn mươi lăm thảo luận, cuối mười lăm xem lại. Dự định quảng bá tự do trao đổi toàn buổi, sửa mọi lỗi ngay và mặc định công khai bản thu để ôn. Đó là bố trí được đề xuất, chưa phải cam kết đã xác nhận hoặc hồ sơ hiệu quả. Tên mục quảng bá không làm điều dự định tự thành dịch vụ được bảo đảm cho mọi người.",
        "Source A proposes Saturday, nineteen to twenty-thirty, in the rear area, with at most twelve readers and two volunteers. Thirty minutes of reading precede forty-five of discussion and fifteen of review. Proposed publicity promises free conversation throughout, instant correction of every error and recordings public by default for revision. These remain proposed arrangements, not confirmed commitments or effectiveness records. A promotional label cannot establish a guaranteed service for everyone.",
      ],
      [
        "来源乙包含店主与读者访谈。店主愿讨论一次试行，但须确认当晚空间；店二十一点关门，二十点四十五前要还原桌椅、留通道与静读区域，不用扩音。读者孟然愿先看问题再说，故事说完后讨论词句，不希望发言默认公开。这些意见有主体，不等于所有读者都同样选择。",
        "Nguồn Ất gồm phỏng vấn chủ nhà sách và người đọc. Chủ sẵn lòng bàn một lần thử, nhưng còn phải xác nhận chỗ tối ấy; cửa đóng 21 giờ, bàn ghế cần hoàn nguyên trước 20 giờ 45, giữ lối đi và chỗ đọc yên, không dùng khuếch đại. Mạnh Nhiên muốn xem câu hỏi trước, hết chuyện rồi bàn từ, không muốn lời mặc định công khai. Mỗi ý có chủ thể, không đại diện mọi người chọn như nhau. Sẵn lòng bàn cũng không tự là đã giao địa điểm cho đúng buổi trong nháp.",
        "Source B interviews the owner and a reader. The owner will discuss a trial but must confirm that evening's space. Closing is at twenty-one; furniture must be restored before twenty-forty-five, with passages and quiet reading retained and no amplification. Meng Ran wants advance questions, language discussion after stories and no default public speech. These attributed preferences do not represent every reader, nor does willingness to discuss grant the proposed venue automatically.",
      ],
      [
        "甲的时间分配合计九十分钟，二十点半结束后到还原桌椅有十五分钟，但留出了时间不等于一定够用，仍需确认布置工作。全程自由交流也与留静读区域产生实际取舍；两名志愿者服务十二位读者，不足以凭人数就保证每个错误即刻处理。说明应保留资源及空间限制。",
        "Phân giờ Giáp cộng chín mươi phút; từ kết thúc 20 giờ 30 tới hạn hoàn nguyên có mười lăm. Nhưng chừa thời gian không bảo đảm đủ, còn cần kiểm việc bố trí. Tự do trao đổi toàn buổi cũng có đánh đổi với giữ vùng yên; hai tình nguyện viên cho mười hai người không đủ căn cứ chỉ từ số lượng mà hứa mọi lỗi xử lý tức thì. Hướng dẫn cần giữ giới hạn nguồn lực và chỗ. Phép tính đúng chỉ hỗ trợ phần giờ, không xác nhận cả địa điểm hoặc mọi yêu cầu vận hành.",
        "A totals ninety minutes, leaving fifteen between the twenty-thirty finish and restoration deadline. A buffer does not guarantee sufficiency; setup work needs checking. Unrestricted talk trades off with quiet reading. Two volunteers for twelve readers cannot, from counts alone, guarantee immediate treatment of every error. Preserve resource and space limits. Correct arithmetic supports the timetable, not confirmation of the venue or every operational requirement.",
      ],
      [
        "可改为先发材料，阅读时用可选择的解释，讨论分小组、控制声量，并保留静读区。孟然的偏好支持提供先看问题、话轮结束再讨论的选项，不应被提升为人人必须延后纠错。阻碍理解时可先澄清，其他词句先记，依参与者选择回馈；不把暂时流程宣称为最有效的学习方法。",
        "Có thể phát tài liệu trước, cho chọn lời giải khi đọc, chia nhóm nhỏ nói vừa và giữ vùng yên. Mong muốn Mạnh Nhiên hỗ trợ cung cấp lựa chọn xem trước, hết lượt mới bàn, không thành mọi người phải hoãn sửa. Chỗ cản hiểu có thể làm rõ trước; từ câu khác ghi để phản hồi theo chọn. Không tuyên bố quy trình tạm là phương pháp hiệu quả nhất. Đề nghị vẫn phải phù hợp thời gian, người hỗ trợ và lựa chọn thực của người tham gia, không chỉ một lời quảng bá đổi tên.",
        "Send materials early, offer optional explanations, discuss in small groups at controlled volume and preserve quiet space. Meng's preference supports an advance-question/later-feedback option, not compulsory delayed correction for everyone. Clarify blocked understanding first; note other language for feedback by choice. Do not call a provisional process the most effective method. It still needs to fit time, helpers and participants' actual choices rather than merely renamed publicity.",
      ],
      [
        "记录方面，本次可提议不录音，供组内复习的书面摘要也先让涉及成员确认。删名并不自动得到公开许可，更不能把参加活动或看过摘要当作同意发布。需要改变用途时应另行询问具体范围。这样的安排回应担心，未声称具备不可追溯的匿名保证，也不以复习为由省略确认。",
        "Về bản ghi, lần này có thể đề xuất không thu âm; tóm tắt viết để nhóm ôn cũng cho người liên quan xác nhận trước. Bỏ tên không tự có quyền công khai, tham gia hay xem tóm tắt cũng không phải đồng ý đăng. Đổi mục đích phải hỏi riêng phạm vi. Bố trí đáp mối lo mà không tuyên bố ẩn danh không thể truy lại, cũng không viện ôn để bỏ xác nhận. Đây vẫn là phương án đề nghị cần bàn với thành viên, không được tóm tắt thành tất cả đã đồng ý dùng lời theo mọi cách.",
        "Propose no recording for this trial and ask involved members to confirm a written internal-review summary. Removing names supplies no automatic public permission; attendance or viewing is not publishing agreement. Ask separately about a changed use and its scope. This responds to concerns without guaranteeing untraceable anonymity or omitting confirmation for revision's sake. It is still a proposal, not everyone's agreement to every use of their words.",
      ],
      [
        "试行应以场地确认、静读通道及还原安排可行作为前提，否则另约时间或场地。若人数或反馈需求超出资源，可调整规模或分批，不先保证人人即时得到全部帮助。一次试行后分别问材料、交流和安排是否满足需要；计划收集的反馈尚未得到，不能用来证明活动已经成功。",
        "Thử cần tiền đề địa điểm xác nhận, vùng yên/lối đi và hoàn nguyên khả thi; nếu chưa đạt thì hẹn giờ hoặc chỗ khác. Số người hay nhu cầu phản hồi vượt nguồn lực có thể chỉnh quy mô hoặc chia lượt, không hứa trước ai cũng được mọi giúp ngay. Sau một lần thử hỏi riêng tài liệu, trao đổi và bố trí đáp nhu cầu không; phản hồi dự định thu chưa có, không chứng minh đã thành công. Tiêu chí phải giữ từng loại nhu cầu thay vì gom thành lời khen chung chưa được ghi.",
        "Make venue confirmation, quiet space/passages and workable restoration prerequisites, otherwise arranging another time or venue. Adjust scale or split groups if demand exceeds resources instead of promising everyone all help instantly. After a trial, ask separately about materials, communication and arrangements. Planned feedback is not yet evidence of success. Preserve distinct needs rather than combine them into unrecorded general praise, and keep the trial conditional until checked.",
      ],
      [
        "综上，说明欢迎不同偏好，也须写清限制、未决事项、责任人和复查时点。组织者仍需与店主核对当晚安排，并说明记录用途。口头邀请也要保留这些条件，不能为吸引报名把它们删掉。听者能据此决定参加与否，并对拟议步骤提出修正，而非只接受热情口号。",
        "Tổng hợp lại, hướng dẫn chào đón sở thích khác và viết rõ giới hạn, việc chưa quyết, người phụ trách, mốc xem lại. Người tổ chức còn phải kiểm tối ấy với chủ và nêu mục đích bản ghi. Mời bằng lời cũng giữ điều kiện, không xóa để hút đăng ký. Người nghe dựa đó quyết tham gia hoặc sửa bước dự định, thay vì chỉ nhận khẩu hiệu nhiệt tình. Phần kết phải nhắc việc còn cần kiểm để lời mời không nghe như xác nhận cả buổi, và giữ khả năng không tham gia.",
        "In conclusion, welcome differing preferences while specifying limits, unresolved matters, responsible people and a review point. The organizer still checks that evening with the owner and explains recording use. Spoken invitations must retain conditions rather than delete them to attract signups. Listeners can decide whether to participate or revise proposals instead of simply accepting an enthusiastic slogan. Keep outstanding checks audible, so the invitation is not heard as full confirmation.",
      ],
    ],
    explanation: [
      "Tổng hợp đề án và ý kiến có chủ thể thành thông tin hành động được; giữ điều kiện chung, lựa chọn từng người, nhu cầu phản hồi và phạm vi bản ghi, không biến dự định thành đã duyệt.",
      "Synthesize a proposal and attributed views into actionable information, preserving shared conditions, individual choices, feedback needs and recording scope without turning plans into approval.",
      "综合提案与注明主体的意见为可执行信息，保留共通条件个人选择反馈及记录范围，不将拟议写成获准。",
    ],
    objectives: [
      [
        "Đối chiếu giờ, nguồn lực và lựa chọn người đọc, phân việc tính được với việc còn phải xác nhận.",
        "Compare timing, resources and reader choices, separating calculable facts from outstanding confirmations.",
        "对照时间资源读者选择，区分可计算与仍待确认事项。",
      ],
      [
        "Viết hướng dẫn rồi mời bằng lời theo văn cảnh, với tiền đề, phương án và cách xem lại rõ.",
        "Write a guide and deliver a context-appropriate invitation with explicit prerequisites, options and review.",
        "书面说明与口头邀请适合语境，写清前提方案复查。",
      ],
    ],
    points: [
      {
        title: [
          "以…为前提 / 否则…: điều kiện trước hành động",
          "以…为前提 / 否则…: prerequisites and alternatives",
          "“以……为前提／否则……”行动条件与替代",
        ],
        explanation: [
          "以…为前提 nêu điều phải có trước bước được bàn, không nói điều ấy đã được đáp ứng. 否则 chỉ hướng khi điều kiện chưa đạt; ở đây đổi giờ/chỗ chứ không buộc bỏ mọi hoạt động mãi. Nêu các điều cần chung và ai xác nhận chúng.",
          "以…为前提 states prerequisites, not that they have been met. 否则 gives a route if unmet; here rescheduling rather than abandoning all future activity. State joint requirements and who confirms them. A conditional proposal is not a completed approval.",
          "以……为前提说明所需条件，不宣布条件已满足；否则给未满足时替代，此处另约而非永远取消。须列共同要求及确认主体，条件提议不是已获批准。",
        ],
        examples: [
          [
            "试行以场地确认及还原安排可行为前提。",
            "Shìxíng yǐ chǎngdì quèrèn jí huányuán ānpái kěxíng wéi qiántí.",
            "Thử lấy địa điểm xác nhận và hoàn nguyên khả thi làm tiền đề.",
            "The trial depends on venue confirmation and workable restoration.",
          ],
          [
            "若条件未满足，则另约时间或场地。",
            "Ruò tiáojiàn wèi mǎnzú, zé lìng yuē shíjiān huò chǎngdì.",
            "Nếu điều kiện chưa đạt thì hẹn giờ hoặc chỗ khác.",
            "If conditions are unmet, arrange another time or venue.",
          ],
        ],
      },
      {
        title: [
          "综上…仍…: tổng hợp vẫn giữ việc chưa xong",
          "综上…仍…: summarize without erasing open matters",
          "“综上……仍……”总结保留未决",
        ],
        explanation: [
          "综上 nối điều đã trình bày thành kết luận, không thêm một quyết định chưa có. 仍 giữ việc còn cần làm dù đã có tổng hợp. Câu kết nên cho người đọc thấy giới hạn và bước tiếp, không chỉ làm quảng cáo mạnh hơn hoặc xem đã tính giờ là xác nhận toàn bộ.",
          "综上 gathers preceding grounds rather than invents a new decision. 仍 retains outstanding action despite the summary. End with limits and next steps, not merely stronger publicity or the assumption that a timetable confirms everything.",
          "综上依据前文汇总，不补造决定；仍保留总结后尚需行动。结尾应让读者看见限制下一步，不仅增强宣传，也不把算过时间当全盘确认。",
        ],
        examples: [
          [
            "综上，可提出有条件试行，仍需核对当晚空间。",
            "Zōngshàng, kě tíchū yǒu tiáojiàn shìxíng, réng xū héduì dāngwǎn kōngjiān.",
            "Tổng hợp lại có thể đề nghị thử có điều kiện, vẫn cần kiểm chỗ tối ấy.",
            "In conclusion, propose a conditional trial while still checking that evening's space.",
          ],
          [
            "综上，反馈可以分项收集，效果仍待观察。",
            "Zōngshàng, fǎnkuì kěyǐ fēnxiàng shōují, xiàoguǒ réng dài guānchá.",
            "Tổng hợp lại có thể thu phản hồi từng mục, hiệu quả vẫn chờ quan sát.",
            "In conclusion, collect feedback separately; effects remain to be observed.",
          ],
        ],
      },
    ],
    vocabulary: [
      [
        "试行",
        "shìxíng",
        "thử triển khai có xem lại",
        "a provisional trial",
        "先实行再检查调整",
      ],
      ["拟议", "nǐyì", "đang được đề xuất", "proposed", "尚在讨论的安排"],
      ["场地", "chǎngdì", "địa điểm thực hiện", "venue", "活动使用的空间"],
      [
        "名额",
        "míng'é",
        "suất tham gia",
        "a participation place",
        "允许参加的人数位置",
      ],
      [
        "复查",
        "fùchá",
        "xem lại kiểm tra",
        "review or recheck",
        "再次检查已有内容",
      ],
      [
        "还原",
        "huányuán",
        "trả về bố trí ban đầu",
        "restore the original arrangement",
        "恢复原来的状态",
      ],
      ["通道", "tōngdào", "lối đi", "a passage", "供通过的路线或空间"],
      ["扩音", "kuòyīn", "khuếch đại tiếng", "amplify sound", "借设备放大声音"],
      ["静读", "jìngdú", "đọc yên lặng", "quiet reading", "安静阅读"],
      [
        "声量",
        "shēngliàng",
        "mức âm lượng khi nói",
        "voice volume",
        "说话声音的大小",
      ],
      [
        "分批",
        "fēnpī",
        "chia thành lượt",
        "split into batches",
        "分成不同批次进行",
      ],
      [
        "资源",
        "zīyuán",
        "nguồn lực sẵn có",
        "available resources",
        "可用于安排的人力物力",
      ],
      [
        "用途",
        "yòngtú",
        "mục đích sử dụng",
        "intended use",
        "使用某事物的目的",
      ],
      [
        "默认",
        "mòrèn",
        "mặc định chưa chọn khác",
        "default",
        "未另行选择时采用的安排",
      ],
      [
        "可追溯",
        "kě zhuīsù",
        "có thể truy lại nguồn",
        "traceable",
        "能回到来源或依据",
      ],
      ["未决", "wèijué", "chưa quyết", "unresolved", "尚待决定或确认"],
    ],
    questions: [
      [
        "甲的时间分配与乙的还原期限怎样对照？",
        [
          "二十点半结束后有十五分钟，但还原可行性仍须确认",
          "九十分钟必定超过二十一点关门",
          "留时间就证明场地与全部工作已获准",
        ],
        0,
        "三十加四十五加十五为九十，十九点起到二十点半；缓冲不保证任务已可行。",
      ],
      [
        "店主愿讨论试行，不能被写成什么？",
        ["愿意继续核对安排", "周六当晚空间已经无条件批准", "要留静读区与通道"],
        1,
        "乙明确仍需确认当晚空间，愿谈并非批准实际时段。",
      ],
      [
        "孟然的访谈如何进入说明更准确？",
        [
          "所有读者都必须延后纠错",
          "其选择证明即时反馈对所有人无效",
          "提供先看问题与后讨论选项，不替全部读者定偏好",
        ],
        2,
        "具体意见有主体，支持选项，不证明普遍方法或人人同样选择。",
      ],
      [
        "怎样修正每个错误即时纠正的宣传？",
        [
          "按理解需要与偏好安排反馈，说明资源而不保证每错即刻处理",
          "志愿者有两人就能保证十二人全部即时帮助",
          "完全取消任何澄清以保持交流",
        ],
        0,
        "任务阻碍可先澄清，其他依选择处理；资源计数本身不证明无限即时能力。",
      ],
      [
        "哪种记录安排回应乙且保留范围？",
        [
          "删名后默认公开一切发言",
          "提议本次不录音，内部摘要先确认，变用途另问具体范围",
          "参加或看过摘要就等于任何发布同意",
        ],
        1,
        "确认主体用途范围，不以删名或参与推定发布，也不保证不可追溯。",
      ],
      [
        "最终说明最需要保留哪一组内容？",
        [
          "活动已成功、所有条件自动通过",
          "只写欢迎口号，删未决以吸引报名",
          "有条件试行、责任与复查点，计划反馈尚不是成功证据",
        ],
        2,
        "综上总结前述依据仍留条件、主体与待测，不能把提案或计划提升为结果。",
      ],
    ],
    typing: [
      "乱序重组总结限定句，以综上开头，不加词语：仍需核对当晚空间／有条件试行／综上可提出。",
      "综上可提出有条件试行仍需核对当晚空间",
      "综上基于前文建议，仍保留未决确认，不把可提出写成已经获准。",
    ],
    pronunciation: [
      [
        "综上，可提出有条件试行，仍需核对当晚空间。",
        "Zōngshàng, kě tíchū yǒu tiáojiàn shìxíng, réng xū héduì dāngwǎn kōngjiān.",
        "Ngắt sau 试行 và nhấn 仍需, để tổng hợp không bị nghe thành đã duyệt. 试行 shìxíng, 行 ở đây xíng nghĩa thực hiện, khác háng trong dòng hay nghề. Giữ 有条件 và 当晚 để giới hạn cả cách làm lẫn buổi cần xác nhận.",
        "Pause after 试行 and stress 仍需 so synthesis does not sound like approval. 行 in shìxíng is xíng for implementation, unlike háng for a line or trade. Retain 有条件 and 当晚 to preserve both the arrangement and the evening needing confirmation.",
        "试行后停突出仍需，汇总不读成获准；行读xíng表示实行，非行业或行列háng。有条件当晚读清，保留做法时段限定。",
      ],
      [
        "十九点开始，二十点半结束，二十点四十五前还原桌椅。",
        "Shíjiǔ diǎn kāishǐ, èrshí diǎn bàn jiéshù, èrshí diǎn sìshíwǔ qián huányuán zhuōyǐ.",
        "Chia ba cụm giờ/bước rõ, không bỏ 前 thành hoàn nguyên bất kỳ lúc nào. 还 trong 还原 đọc huán, không hái nghĩa vẫn; đây là trả bố trí. Pinyin số giữ thanh từ điển, còn câu mẫu phải đọc đủ giờ để người nghe so khoảng mười lăm phút.",
        "Separate three time/action groups and retain 前 as a deadline. 还 in 还原 is huán, not hái for still. Number Pinyin displays lexical tones; keep full times so listeners can compare the fifteen-minute buffer rather than hear an unrestricted restoration time.",
        "三时间行动意群分开，前不能省；还原的还读huán非仍然hái。数字拼音保留词典调，时间读完整才能比较十五分钟余量。",
      ],
    ],
    writing: {
      prompt: [
        "Viết hướng dẫn thử 220–500 chữ Hán cho chủ/nhóm: tổng hợp hai nguồn, nêu giờ và giới hạn, cách chọn phản hồi/bản ghi, tiền đề và việc ai cần xác nhận. Giữ kế hoạch khảo sát là chưa làm, không tuyên bố hoạt động được duyệt hay hiệu quả đã đo.",
        "Write a 220–500-Han trial guide for owner/group: synthesize sources, timing/limits, feedback/record choices, prerequisites and responsible confirmations. Keep planned inquiry unperformed, not approval or measured effectiveness.",
        "为店主小组写220—500汉字试行说明，综合两来源时间限制反馈记录选择、前提与确认主体，计划调查仍未做，不宣获准或效果已测。",
      ],
      model:
        "甲拟周六十九点至二十点半夜读，三十分钟读、四十五分钟谈、十五分钟复查，最多十二读者与两志愿者。乙店主愿谈但当晚空间未确认，且须二十点四十五前还原并留静读通道、不用扩音。十五分钟余量仍需核对工作可行。可先发材料、小组控制声量，提供孟然希望先看问题和话轮后讨论的选项，不替所有人定偏好；阻碍理解先澄清，其余依选择回馈，不保证每错即刻处理。本次提议不录音，组内摘要先经涉及成员确认，公开或改用途另问范围，不以删名保证不可追溯。试行以场地和还原条件确认可行为前提，否则另约；需求超资源时调整规模。综上仍需组织者与店主核对当晚、分工与复查点。事后按材料交流安排分项问反馈，未得到的计划不证明已成功，口头邀请也保留条件。",
      rubric: [
        [
          "Tổng hợp đúng hai nguồn, giờ/buffer/không gian/nguồn lực với điều chưa xác nhận và chủ thể.",
          "Synthesize sources accurately with timing/buffer/space/resources, actors and outstanding confirmations.",
          "两来源综合准确，时间余量空间资源主体未确认俱明。",
        ],
        [
          "Cung cấp lựa chọn phản hồi và giới hạn bản ghi, không lấy một người làm tất cả hay suy đồng ý công khai.",
          "Offer feedback choices and recording limits without generalizing one preference or inferring publication consent.",
          "反馈有选择记录有限定，不以一人为全部或推定公开同意。",
        ],
        [
          "Tiền đề/phương án/ai kiểm/mốc xem lại rõ; không thay đề xuất, phép tính hoặc kế hoạch bằng hiệu quả đã chứng minh.",
          "Clarify prerequisites, alternatives, checks and review without replacing proposals/calculation/plans with proven outcomes.",
          "前提替代确认复查明确，不把提案算时计划变成已证效果。",
        ],
      ],
    },
    speaking: {
      prompt: [
        "Mời nhóm tham gia phương án đang bàn trong 220–500 chữ Hán: nói dễ hiểu giờ, lựa chọn, giới hạn phản hồi/bản ghi và điều cần xác nhận; cho người nghe hỏi/sửa và quyết định. Không quảng bá như lịch chắc hay bảo đảm mọi người được giúp ngay.",
        "Give a 220–500-Han invitation to the proposal under discussion: explain timing, choices, feedback/recording limits and outstanding confirmation. Invite questions/revision and choice without advertising a fixed schedule or instant help for all.",
        "用220—500汉字口头邀请尚在讨论方案，易懂说明时间选择反馈记录限制与待确认，留提问修正决定，不宣确定日程或人人即时帮助。",
      ],
      model:
        "我们想试一次双语夜读，拟周六十九点开始、二十点半结束，但书店当晚空间还要确认，不是已定报名承诺。三十分钟读材料，四十五分钟分组谈，最后十五分钟复查；十二位读者与两志愿者需要控制声量，保留静读区通道，并在二十点四十五前还原。这个余量仍需核对够不够。你可以先看问题，选择故事后讨论词句，影响理解时先澄清；其他反馈依需求安排，不保证每个错误即刻纠正，也不把孟然的偏好当所有人的。本次建议不录音，内部摘要先请涉及的人确认，变公开用途另问，参加不等于同意发布。若场地或还原条件不满足，我们另约或调整规模。组织者会先核对分工与复查时点，未来反馈还未得到，不说活动已经成功。听完这些条件，你可以决定是否适合自己，也欢迎提问和修改，不必只因邀请热情就答应。",
      rubric: [
        [
          "Lời mời dễ hiểu giữ giờ và chưa xác nhận, không nói như lịch đã chắc.",
          "Keep an accessible invitation's timing and unconfirmed status without presenting a settled schedule.",
          "邀请易懂保留时间与未确认，不读成确定日程。",
        ],
        [
          "Nghe được lựa chọn từng người, giới hạn nguồn lực/bản ghi và phương án khi điều kiện thiếu.",
          "Make individual options, resource/recording limits and unmet-condition alternatives audible.",
          "个人选择资源记录限制及条件不满足替代可听。",
        ],
        [
          "Kết tổng hợp vẫn giữ bước kiểm, cho hỏi/sửa/từ chối; không ép đồng ý hoặc hứa kết quả.",
          "Summarize while retaining checks and questions/revision/refusal, without forced agreement or promised results.",
          "总结仍留核对提问修正不参加，不逼同意或保证结果。",
        ],
      ],
    },
    review: [
      [
        "Che nguồn, dựng lại phân giờ, ba giới hạn địa điểm, ý Mạnh Nhiên và ba việc chưa được xác nhận; chỉ đâu là kế hoạch, đâu là dữ kiện.",
        "Hide sources and reconstruct timing, three venue limits, Meng's preference and three unconfirmed matters; distinguish plan and facts.",
        "遮来源重构时间三场地限制孟然偏好及三未确认，分计划事实。",
      ],
      [
        "Với một đề án hư cấu khác, viết bản cho địa điểm và thu lời mời cho người mới: dùng nhượng bộ, điều kiện, giới hạn số liệu và hỏi xác nhận; so hai bản có mất điều kiện không.",
        "For another fictional proposal, write a venue brief and record a newcomer invitation using concession, conditions, quantitative limits and clarification; check that neither version drops conditions.",
        "为另一虚构提案写场地方说明并录新人邀请，用让步条件数字限定确认，比较是否漏条件。",
      ],
    ],
  },
];
export const course: Course = {
  id: "zh-7",
  language: "zh",
  level: "Chinese 7",
  lessonCount: 10,
  script: "Simplified",
  title: {
    vi: "Tiếng Trung 7: lập luận và tổng hợp",
    en: "Mandarin 7: argument and synthesis",
    zh: "中文7级：论证与综合",
  },
  description: {
    vi: "Mười bài văn bản dài, suy luận, tổng hợp nguồn và giao tiếp theo văn cảnh với nhiệm vụ viết, nói và chuyển ý.",
    en: "Ten sustained units in inference, attributed synthesis and context-sensitive communication, with writing, speaking and mediation tasks.",
    zh: "十个持续阅读单元，训练推理、注明来源的综合与语境得体表达，配写作、口语及意义转述任务。",
  },
};
export const lessons: ContentLesson[] = definitions.map((d, index) => {
  const id = `zh-7-${String(index + 1).padStart(2, "0")}`;
  const text = d.paragraphs.map(([zh]) => zh).join("\n\n");
  return {
    id,
    courseId: course.id,
    title: l(d.title),
    skill: "reading",
    level: 7,
    position: index + 1,
    version: 1,
    minutes: 50,
    text,
    audioLocale: "zh-CN",
    explanation: l(d.explanation),
    vocabulary: d.vocabulary.map(([term, pinyin, vi, en, zh]) => ({
      term,
      pinyin,
      meaning: { vi, en, zh },
    })),
    questions: [
      ...d.questions.map(([prompt, options, correct, feedback], number) => {
        const offset = index % options.length;
        return {
          id: `${id}-q${number + 1}`,
          prompt,
          options: options.slice(offset).concat(options.slice(0, offset)),
          answer: options[correct]!,
          feedback,
          type: "choice" as const,
          skill: "reading" as const,
        };
      }),
      {
        id: `${id}-q7`,
        prompt: d.typing[0],
        answer: d.typing[1],
        feedback: d.typing[2],
        type: "typing" as const,
        skill: "typing" as const,
      },
    ],
    unit: {
      band: "Chinese 7",
      objectives: d.objectives.map(l),
      readingTranslation: {
        zh: text,
        vi: d.paragraphs.map(([, vi]) => vi).join("\n\n"),
        en: d.paragraphs.map(([, , en]) => en).join("\n\n"),
      },
      teachingPoints: d.points.map((p) => ({
        title: l(p.title),
        explanation: l(p.explanation),
        examples: p.examples.map(([text, pinyin, vi, en]) => ({
          text,
          pinyin,
          translation: { zh: text, vi, en },
        })),
      })),
      pronunciation: d.pronunciation.map(([text, pinyin, vi, en, zh]) => ({
        text,
        pinyin,
        guide: { vi, en, zh },
      })),
      tasks: (["writing", "speaking"] as const).map((kind) => ({
        id: `${id}-${kind}`,
        kind,
        prompt: l(d[kind].prompt),
        model: d[kind].model,
        minLength: 220,
        maxLength: 500,
        lengthUnit: "characters" as const,
        rubric: d[kind].rubric.map(l),
      })),
      review: d.review.map(l),
      sources: [
        {
          title:
            "GF0025-2021: official authoring reference; no certification or exam equivalence",
          url: "https://www.moe.gov.cn/jyb_xwfb/gzdt_gzdt/s5987/202103/t20210329_523304.html",
        },
        {
          title:
            "Center for Language Education and Cooperation: framework overview",
          url: "https://www.chinese.cn/zhuanti/202107/",
        },
      ],
    },
  };
});
