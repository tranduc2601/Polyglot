import { choice as c, typing as t, point as p } from "../en-a1.js";
import {
  buildEnglishCandidate,
  type EnglishCandidate,
} from "./english-candidate.js";

const rubric: [string, string, string][] = [
  [
    "Giữ đúng nguồn, phạm vi và mức chắc chắn; không thêm kết quả chưa có.",
    "Preserve attribution, scope and certainty without adding unavailable findings.",
    "保留来源、范围与确定程度，不增添未提供结果。",
  ],
  [
    "Tổ chức lập luận, giải thích phụ thuộc và xử lý phản đề công bằng.",
    "Organize the argument, explain dependencies and treat alternatives fairly.",
    "组织论证，解释依赖并公允处理另一立场。",
  ],
  [
    "Điều chỉnh văn phong theo người nhận, giữ ý nghĩa khi diễn đạt lại.",
    "Adapt register to the recipient while preserving meaning in reformulation.",
    "按受众调整语域，改述时保留原意。",
  ],
];
const drafts: EnglishCandidate[] = [
  {
    title: [
      "Diễn giải bản tóm tắt cho độc giả không chuyên",
      "Mediating an abstract for a public audience",
      "向非专业读者转述研究摘要",
    ],
    text: `A neighbourhood garden is preparing a public notice about an experiment with plant labels. The documents below are fictional teaching sources, not an account of a real study. Source A is an academic abstract reporting that illustrated labels may facilitate delayed recall of plant names under controlled conditions. Source B is a note from the research team warning against turning that finding into a claim that pictures improve every kind of learning. The garden editor needs a readable explanation that preserves both the result and its limits.

In the experiment, sixty-four adult visitors volunteered and were randomly assigned to read either illustrated or plain labels. Each group began with thirty-two people, saw the same plant names and had the same viewing time. All completed an immediate task. Two weeks later, twenty-eight people from the illustrated group and thirty-one from the plain group completed a twenty-item recall task. Among those returning, the respective average scores were fourteen and twelve. The documents do not provide an uncertainty interval or explain why five people did not return.

Random allocation gives the comparison a stronger basis than a design in which visitors choose their preferred labels. It helps reduce the chance that existing preferences systematically determine group membership. However, it does not make this volunteer sample representative of children, professional gardeners or every visitor. Nor does it settle how the missing follow-up responses affect the estimated difference. The research note does not ask readers to disregard the finding; it asks them to keep those qualifications attached to it.

The editor's first draft says that pictures make learning last. That phrase is short and attractive, but it widens a two-week plant-name result into a general statement about durable learning. It also removes the distinction between the people initially assigned and those who returned. A replacement could explain delayed recall as remembering names after two weeks, name the adult volunteer setting and describe the returning groups' averages without presenting the observed difference as a guaranteed benefit for each individual.

The garden may reasonably test illustrated signs in another limited display while asking who can use them and what information they convey. Such a decision need not wait for proof about every possible audience. The notice should nevertheless separate that practical proposal from the study's measured outcome. Good mediation is neither a word-for-word transfer of specialist vocabulary nor a reassuring story stripped of uncertainty. It selects the detail a new audience needs, explains technical terms plainly and retains the conditions that prevent an accessible account from becoming a different claim.`,
    vi: "Vườn cộng đồng chuẩn bị thông báo về thử nghiệm nhãn cây. Đây là nguồn học giả định, không phải nghiên cứu thật. Nguồn A là tóm tắt học thuật: nhãn có hình có thể hỗ trợ nhớ tên sau một thời gian trong điều kiện kiểm soát. Nguồn B là lưu ý của nhóm nghiên cứu, tránh biến kết quả thành khẳng định hình ảnh cải thiện mọi loại học. Biên tập viên cần giải thích dễ hiểu mà giữ kết quả lẫn giới hạn. Thí nghiệm có 64 khách trưởng thành tự nguyện được chia ngẫu nhiên vào hai nhóm 32, đọc nhãn có hình hoặc chữ thường, cùng tên cây và thời gian xem. Tất cả làm nhiệm vụ ngay; sau hai tuần, 28 người nhóm có hình và 31 người nhóm chữ trở lại làm bài nhớ 20 mục, trung bình tương ứng 14 và 12. Nguồn không cho khoảng bất định hay lý do năm người không quay lại. Chia ngẫu nhiên tạo cơ sở so sánh mạnh hơn tự chọn loại nhãn vì giảm việc sở thích quyết định nhóm, nhưng không làm mẫu đại diện trẻ em, người làm vườn chuyên nghiệp hay mọi khách; cũng không giải quyết ảnh hưởng kết quả thiếu. Lưu ý không phủ nhận kết quả mà yêu cầu giữ điều kiện kèm theo. Bản nháp nói hình ảnh làm việc học bền lâu: hấp dẫn nhưng mở rộng kết quả tên cây hai tuần thành học bền nói chung, xóa khác biệt giữa người được chia ban đầu và người trở lại. Bản thay nên giải nghĩa nhớ trễ là nhớ tên sau hai tuần, nêu người lớn tình nguyện và điểm nhóm trở lại, không bảo đảm lợi ích cho từng người. Vườn có thể thử bảng hình ở trưng bày hạn chế khác và hỏi ai dùng được, thông tin truyền đạt gì, không cần đợi chứng minh mọi đối tượng. Tuy nhiên thông báo phải tách đề xuất thực tế với kết quả đo. Diễn giải tốt không phải dịch từng chữ chuyên môn hay kể chuyện yên tâm bỏ bất định; nó chọn chi tiết độc giả cần, giải nghĩa dễ và giữ điều kiện để dễ hiểu mà không đổi khẳng định.",
    zh: "社区花园准备向公众介绍植物标签实验。以下为虚构教学来源，不是真实研究。来源A的学术摘要称，在控制条件下图示标签可能有助于延迟回忆植物名；来源B的团队说明提醒，不可把这说成图片改善所有学习。编辑需以易读语言保留结果及限制。实验中六十四名成年访客志愿参加，随机分配到图示或普通文字标签组，各三十二人，名称与观看时间相同，全部完成即时任务。两周后图示组二十八人、文字组三十一人返回完成二十项回忆任务，返回者均分分别十四与十二。文件不提供不确定区间，也不解释五人未返回原因。随机分配比自行选标签提供更强比较基础，可减少既有偏好系统决定分组，却不让志愿样本代表儿童、专业园丁或所有访客，也未解决随访缺失如何影响差异估计。团队不是要求无视发现，而是保留限定。初稿称图片让学习持久，简短但把两周植物名结果扩大为普遍持久学习，并抹掉初始分组者与返回者之别。替代文字可将延迟回忆解释为两周后记住名称，说明成年志愿者场景及返回组均值，不保证人人受益。花园可合理地在另一个有限展区试图示牌，观察谁可使用及传达何种信息，无须等待对所有人群的证明；但须区分实践提案与已测结果。好的转述既非逐字搬运术语，也非删去不确定的安慰故事，而是选择受众所需细节、通俗解释术语并保留防止易读改写变成另一主张的条件。",
    objectives: [
      [
        "Giải nghĩa thuật ngữ cho người không chuyên mà giữ điều kiện của kết quả.",
        "Explain specialist terms for non-specialists while retaining result conditions.",
        "通俗解释术语，同时保留结果条件。",
      ],
      [
        "Phân biệt mẫu, phân nhóm ngẫu nhiên và dữ liệu theo dõi thiếu.",
        "Distinguish sampling, random allocation and missing follow-up data.",
        "区分抽样、随机分配与随访缺失。",
      ],
    ],
    points: [
      p(
        [
          "Dễ hiểu nhưng không đổi phạm vi",
          "Accessible without widening scope",
          "易懂而不扩大范围",
        ],
        [
          "Delayed recall là nhớ sau khoảng chờ nêu trong nguồn: ở đây hai tuần. Không tự đổi thành nhớ vĩnh viễn hoặc mọi kỹ năng học.",
          "Delayed recall means remembering after the interval the source specifies, here two weeks. Do not expand it to permanent memory or every learning skill.",
          "Delayed recall是在来源指定间隔后回忆，此处为两周，不扩大为永久记忆或所有学习能力。",
        ],
        [
          [
            "The task measured recall after two weeks.",
            "Nhiệm vụ đo nhớ lại sau hai tuần.",
            "任务测量两周后的回忆。",
          ],
          [
            "It did not measure every form of long-term learning.",
            "Nó không đo mọi dạng học lâu dài.",
            "它未测所有长期学习形式。",
          ],
        ],
      ),
      p(
        [
          "Ngẫu nhiên khác đại diện",
          "Random allocation differs from representativeness",
          "随机分配不同于代表性",
        ],
        [
          "Phân nhóm ngẫu nhiên tăng chất lượng đối chiếu trong mẫu nhưng không biến người tự nguyện thành đại diện toàn dân. Nêu lợi thế thực của thiết kế cùng giới hạn.",
          "Random allocation strengthens the within-sample comparison without making volunteers representative of everyone. Preserve both the design's real advantage and its limit.",
          "随机分组强化样本内比较，却不让志愿者代表所有人；保留设计优势与边界。",
        ],
        [
          [
            "The groups were randomly assigned within a volunteer sample.",
            "Các nhóm được chia ngẫu nhiên trong mẫu tự nguyện.",
            "在志愿样本内随机分组。",
          ],
          [
            "That does not establish the same effect in children.",
            "Điều đó chưa chứng minh cùng tác động với trẻ em.",
            "这未证实儿童中有相同作用。",
          ],
        ],
      ),
      p(
        [
          "Giữ mẫu số theo dõi",
          "Retain follow-up denominators",
          "保留随访人数",
        ],
        [
          "Các trung bình là của người trở lại, không phải cả 32 người mỗi nhóm. Thiếu khoảng bất định thì không bịa kết luận có ý nghĩa thống kê.",
          "The averages concern returnees, not all thirty-two in each initial group. Without reported uncertainty, do not invent a statistical-significance conclusion.",
          "均值针对返回者，不是每组最初三十二人；未报告不确定性就不编造显著性结论。",
        ],
        [
          [
            "Among those returning, the average was fourteen.",
            "Trong số người trở lại, trung bình là mười bốn.",
            "返回者中均分为十四。",
          ],
          [
            "The missing responses remain a limitation.",
            "Phản hồi thiếu vẫn là giới hạn.",
            "缺失回复仍是局限。",
          ],
        ],
      ),
    ],
    vocabulary: [
      [
        "mediate",
        "diễn giải giữa nguồn và độc giả",
        "make meaning accessible across audiences",
        "跨受众转述",
      ],
      [
        "abstract",
        "tóm tắt học thuật",
        "a concise account of a study",
        "学术摘要",
      ],
      [
        "delayed recall",
        "nhớ lại sau thời gian chờ",
        "remembering after a specified interval",
        "延迟回忆",
      ],
      ["allocation", "phân nhóm", "assignment to a study condition", "分配"],
      [
        "representative",
        "mang tính đại diện",
        "reflecting the relevant wider population",
        "有代表性的",
      ],
      [
        "follow-up",
        "theo dõi sau",
        "a later observation of participants",
        "随访",
      ],
      [
        "uncertainty interval",
        "khoảng bất định",
        "a range expressing estimation uncertainty",
        "不确定区间",
      ],
      [
        "qualification",
        "điều kiện giới hạn nhận định",
        "a restriction on a claim's scope",
        "限定条件",
      ],
      [
        "respective",
        "tương ứng",
        "relating to listed items in their order",
        "各自相应的",
      ],
      ["facilitate", "hỗ trợ, làm thuận lợi", "make a process easier", "促进"],
      ["retain", "giữ lại", "keep a relevant feature in an account", "保留"],
      ["durable", "bền lâu", "lasting over time", "持久的"],
    ],
    questions: [
      c(
        "Who formed the initial sample?",
        [
          "Sixty-four adult volunteers visiting the garden",
          "All children in the neighbourhood",
          "Professional gardeners selected nationally",
          "Fifty-nine randomly sampled citizens",
        ],
        0,
        "Voluntary participation and random assignment are different stages.",
      ),
      c(
        "What is the source of the reported fourteen-point average?",
        [
          "The twenty-eight returning illustrated-label participants",
          "All thirty-two initially assigned participants",
          "The entire community",
          "Only the five missing participants",
        ],
        0,
        "The follow-up mean is explicitly among those who returned.",
      ),
      c(
        "What advantage does random allocation provide here?",
        [
          "A stronger comparison less determined by label preference",
          "Proof that every audience is represented",
          "An explanation for missing follow-ups",
          "A guarantee for every individual",
        ],
        0,
        "Allocation reduces preference-driven group membership within the sample.",
      ),
      {
        ...c(
          "Listen to the editor's problem. What does delayed recall mean in this study?",
          [
            "Remembering names after two weeks",
            "Keeping every skill permanently",
            "Remembering only while reading the label",
            "All future test performance",
          ],
          0,
          "The named delay is two weeks and the task concerns plant names.",
        ),
        skill: "listening",
      },
      c(
        "Which statement would add information the documents do not supply?",
        [
          "The difference was statistically significant",
          "Five participants did not return",
          "Both groups had equal viewing time",
          "The plain-label group had thirty-one returnees",
        ],
        0,
        "No uncertainty interval or significance result is given.",
      ),
      c(
        "What is wrong with pictures make learning last?",
        [
          "It generalizes beyond the task, interval and sample",
          "It contains specialist vocabulary that no one can read",
          "It accurately retains every limit",
          "It reports only a proposal with no claim",
        ],
        0,
        "The slogan widens a qualified plant-name result into a general learning claim.",
      ),
      c(
        "Which practical response is consistent with both sources?",
        [
          "A limited further display trial with scope made explicit",
          "Immediate claims of universal learning benefit",
          "Rejecting all illustrated signs as worthless",
          "Suppressing missing-data information",
        ],
        0,
        "A bounded practical trial can respect the useful finding and its limitations.",
      ),
      t(
        "Complete with the exact source word: the notice must retain the result and its ___.",
        "limits",
        "Limits preserves the boundary that an accessible explanation still needs.",
      ),
    ],
    write: [
      "sentence",
      "The finding concerns returning adult volunteers in a two-week task.",
    ],
    sound: [
      "A useful finding can remain limited in scope.",
      ["ə", "ˈjusfəl", "ˈfaɪndɪŋ", "kən", "rɪˈmeɪn", "ˈlɪmɪtɪd", "ɪn", "skoʊp"],
      [
        "Nhấn useful và limited: giá trị của kết quả và phạm vi hẹp cùng tồn tại.",
        "Stress useful and limited so value and restricted scope remain compatible.",
        "重读useful、limited，表达有价值与范围有限可同时成立。",
      ],
    ],
    speak: [
      [
        "Giải thích kết quả cho khách tham quan, giữ dữ liệu người trở lại và hai giới hạn.",
        "Explain the finding to garden visitors, retaining returnee data and two limits.",
        "向花园访客解释发现，保留返回者数据及两项限制。",
      ],
      "The fictional study suggests that illustrated plant labels may help some adults remember names after two weeks. Sixty-four volunteers were randomly placed into two equal groups, so their preferred label type did not determine the assignment. At the later task, twenty-eight illustrated-label readers and thirty-one plain-label readers returned. Their average scores were fourteen and twelve out of twenty. That is a useful result, but the averages describe the returning participants, and we are not told why five people were absent or how uncertain the difference is. The study also does not represent every age group or every kind of learning. The garden could test illustrated signs in another small display while explaining these limits. We should not turn the finding into a promise that pictures make everyone's learning permanent.",
    ],
    extraWriting: {
      prompt: [
        "Viết thông báo 160–240 từ cho khách tham quan, giải thích kết quả dễ hiểu mà giữ phạm vi và dữ liệu thiếu.",
        "Write a 160–240-word visitor notice explaining the finding plainly while retaining scope and missing-data limits.",
        "为访客写160至240词说明，通俗解释发现并保留范围与缺失数据限制。",
      ],
      model:
        "Could illustrated signs help visitors remember plant names? In a fictional teaching study, sixty-four adult volunteers were randomly placed into two groups. They saw the same names for the same amount of time, but one group had pictures alongside the text. Two weeks later, twenty-eight people from that group and thirty-one from the plain-text group returned for a twenty-item recall task. Their average scores were fourteen and twelve respectively. This suggests a possible benefit under the study's conditions. However, the averages cover returning participants rather than everyone originally assigned, and the documents do not explain the five missing responses or provide an uncertainty interval. Random assignment strengthens the comparison within this sample without making it representative of children or every garden visitor. The task measured plant-name recall after two weeks, not all lasting learning. We are considering a limited trial of illustrated signs in another display and will check how visitors use them. That proposal builds on a useful finding while keeping its boundaries clear; it is not a guarantee that every individual will remember more.",
      limits: [160, 240],
      rubric,
    },
    review: [
      "Nhớ ba điều không được mất khi viết đơn giản: ai được đo, đo gì và điều kiện nào còn chưa biết.",
      "Recall three details simplification must retain: who was measured, what was measured and what remains uncertain.",
      "回想简化时必须保留的三点：测谁、测什么、还有什么不确定。",
    ],
  },
  {
    title: [
      "Bàn giao chưa đồng nghĩa được mở đăng ký",
      "Handover does not mean approval to open",
      "交接不等于获准开放报名",
    ],
    text: `A fictional community arts centre is transferring responsibility for a weekend workshop from Nadia to Omar. Nadia's final summary begins, The workshop pack is ready for handover. It lists a draft timetable, trainer biographies, a room plan and a proposed registration page. Omar initially reads ready as meaning that he can publish the page on Monday. The documents that follow show why the phrase needs a narrower interpretation.

Source A is the handover checklist. The timetable is marked reviewed, but the accessible entrance for the proposed room is still awaiting confirmation from the facilities team. The registration text has been edited, but the centre manager has not approved the final fee. The trainer has confirmed availability for the Saturday morning session only; the afternoon arrangement depends on another commitment. Each item has a named owner, although not all owners have accepted the new deadlines.

Source B is Nadia's email explaining the checklist. Ready for handover means that the working documents are organized and Omar can continue coordinating them. It does not mean that the workshop is ready for public registration. Nadia asks Omar to confirm receipt, identify any missing files and contact the listed owners. She can answer questions until Tuesday afternoon, but she will not remain responsible for decisions made after that point. Omar therefore needs to distinguish her temporary availability from an indefinite guarantee of support.

Rather than silently accepting every date, Omar replies with a conditional plan. He will take responsibility for coordination on Monday, while publication remains subject to the manager's fee approval, confirmed room access and a settled trainer timetable. He asks the facilities lead to accept a Monday noon check and the manager to name a decision time for the fee. If a required confirmation is missing, he will report the unresolved dependency and propose postponing registration rather than assume silence means consent.

The centre also needs a contingency if the proposed room cannot be used. Omar suggests checking another room before promising an alternative to participants. That suggestion is not yet a booking, and it must not appear on the registration page as if confirmed. A fallback with an unverified dependency is still a possibility, not a completed recovery plan.

The handover succeeds when responsibility, current evidence and remaining conditions are understood by both parties. Omar's acknowledgement can accept the coordination role without certifying every inherited statement. Nadia's organized pack can be useful without being complete approval for launch. Precise conditional language protects continuity by making the next decision visible, not by pretending that uncertainty has disappeared with the change of coordinator.`,
    vi: "Trung tâm nghệ thuật cộng đồng giả định chuyển trách nhiệm hội thảo cuối tuần từ Nadia sang Omar. Tóm tắt nói bộ tài liệu sẵn sàng bàn giao, gồm lịch nháp, hồ sơ giảng viên, sơ đồ phòng, trang đăng ký đề xuất. Omar tưởng có thể đăng công khai thứ hai, nhưng tài liệu đòi nghĩa hẹp hơn. Nguồn A là danh sách: lịch đã xem, lối vào tiếp cận phòng còn chờ bộ phận cơ sở; nội dung đăng ký đã biên tập nhưng quản lý chưa duyệt phí; giảng viên chỉ xác nhận sáng thứ bảy, buổi chiều phụ thuộc việc khác. Mỗi việc có người phụ trách nhưng chưa phải ai cũng nhận hạn mới. Nguồn B là email giải thích sẵn sàng bàn giao nghĩa hồ sơ được tổ chức để Omar tiếp tục điều phối, không phải sẵn sàng mở đăng ký. Nadia yêu cầu xác nhận nhận đủ, tìm tệp thiếu và liên hệ người phụ trách; bà trả lời được đến chiều thứ ba, không chịu quyết định sau đó vô thời hạn. Omar đáp có điều kiện: nhận điều phối thứ hai, nhưng phát hành chờ phí được duyệt, lối vào xác nhận và lịch giảng viên chốt. Anh đề nghị trưởng cơ sở nhận mốc kiểm trưa thứ hai, quản lý nêu hạn quyết định phí. Thiếu xác nhận bắt buộc thì báo phụ thuộc chưa giải quyết, đề nghị hoãn thay vì coi im lặng là đồng ý. Nếu phòng không dùng được cần dự phòng; Omar đề nghị kiểm phòng khác trước khi hứa, nhưng đó chưa là đặt phòng và không được đăng như đã xác nhận. Phương án có phụ thuộc chưa kiểm vẫn chỉ là khả năng. Bàn giao thành công khi hai bên hiểu trách nhiệm, chứng cứ hiện có và điều kiện còn lại. Xác nhận của Omar có thể nhận vai điều phối mà không chứng nhận mọi thông tin cũ; tài liệu Nadia hữu ích nhưng không là toàn bộ phê duyệt mở. Ngôn ngữ có điều kiện giữ liên tục bằng làm rõ quyết định kế, không giả bất định hết vì đổi người.",
    zh: "虚构社区艺术中心将周末工作坊从娜迪娅交给奥马尔。总结说资料包可交接，含日程草稿、讲师简介、房间图和拟议报名页。奥马尔起初把准备好理解为周一可发布，但后续文件限制了含义。来源A清单中，日程已审阅，房间无障碍入口仍待设施组确认；报名文字已编辑，最终费用未获主管批准；讲师只确认周六上午，下午取决于另一承诺。各项有负责人，却非所有人已接受新期限。来源B邮件解释，可交接指工作文件整理好，让奥马尔继续协调，不等于可公众报名。娜迪娅请他确认收件、找缺失文件并联系负责人，她只可答疑至周二下午，不无限担保之后决定。奥马尔没有默许所有日期，而条件式接手：周一负责协调，发布仍须费用批准、入口确认和讲师时间确定；要求设施负责人接受周一中午核查，主管给出费用决定时间。必需确认缺失时，他将报告未决依赖并建议延后，不把沉默当同意。若房间不可用还需备用，先核查另一房间再承诺；建议不是预订，不能在报名页写成已确认，依赖未核实的备用仍只是可能。交接成功在于双方理解责任、现有证据及余下条件。奥马尔的确认可接受协调职责而不认证所有继承说法，娜迪娅的整理包有用但非完整开放批准。精确条件语言让下一决定可见以维持连续，而非假装换人后不确定即消失。",
    objectives: [
      [
        "Tách nhận vai trò điều phối với phê duyệt điều kiện còn chờ.",
        "Separate accepting coordination from approving pending conditions.",
        "区分接受协调职责与批准待决条件。",
      ],
      [
        "Thương lượng chủ việc, hạn và đường báo phụ thuộc chưa giải quyết.",
        "Negotiate ownership, deadlines and escalation for unresolved dependencies.",
        "协商负责人、期限及未决依赖的上报。",
      ],
    ],
    points: [
      p(
        [
          "Ready for có bổ ngữ quan trọng",
          "Ready for has a consequential complement",
          "Ready for后接内容决定范围",
        ],
        [
          "Ready for handover chỉ sẵn sàng chuyển hồ sơ và trách nhiệm; không thay được ready for public registration. Giữ đầy đủ đối tượng khi diễn đạt lại.",
          "Ready for handover concerns transferring documents and responsibility, not readiness for public registration. Retain the complement when paraphrasing.",
          "Ready for handover指文件与责任移交，不是公众报名就绪；改述需保留补语。",
        ],
        [
          [
            "The pack is ready for handover, not yet for publication.",
            "Bộ tài liệu sẵn sàng bàn giao, chưa sẵn sàng phát hành.",
            "资料可交接，尚不可发布。",
          ],
          [
            "Receipt does not certify every inherited assumption.",
            "Nhận tài liệu không chứng nhận mọi giả định thừa hưởng.",
            "收件不认证所有继承假设。",
          ],
        ],
      ),
      p(
        [
          "Subject to nêu phụ thuộc",
          "Subject to names a dependency",
          "Subject to指出依赖",
        ],
        [
          "Subject to approval giữ quyết định còn chờ gắn vào hành động, không chỉ thêm từ dè dặt cho đẹp. Bỏ cụm có thể đổi nghĩa cam kết.",
          "Subject to approval attaches a real outstanding condition to the action, rather than decorative caution. Removing it may change the commitment.",
          "Subject to approval把实质待批条件连到行动，而非装饰性谨慎，删掉可改变承诺。",
        ],
        [
          [
            "Publication remains subject to fee approval and confirmed access.",
            "Phát hành vẫn phụ thuộc duyệt phí và xác nhận lối vào.",
            "发布仍取决于费用批准和入口确认。",
          ],
          [
            "If either is missing, I will report the dependency.",
            "Nếu thiếu một trong hai, tôi sẽ báo phụ thuộc còn chờ.",
            "若任一缺失，我会报告未决依赖。",
          ],
        ],
      ),
      p(
        [
          "Chủ việc khác người nhận hạn",
          "An owner still needs to accept the deadline",
          "负责人仍需接受期限",
        ],
        [
          "Có tên trên danh sách chưa chắc đã nhận hạn mới. Hỏi xác nhận và nêu cách báo khi trễ; kế hoạch dự phòng cũng cần kiểm, không tự thành chỗ đã đặt.",
          "Being named does not prove acceptance of a new deadline. Ask for confirmation and state an escalation route; a suggested fallback also needs checking.",
          "被列名不证明已接受新期限，需确认并说明延期上报；备用建议也须核查。",
        ],
        [
          [
            "Please confirm whether Monday noon is achievable.",
            "Vui lòng xác nhận trưa thứ hai có làm được không.",
            "请确认周一中午是否可行。",
          ],
          [
            "The alternative room is a proposal, not a confirmed booking.",
            "Phòng thay thế là đề xuất, chưa là đặt chỗ đã xác nhận.",
            "替代房间是建议，不是确认预订。",
          ],
        ],
      ),
    ],
    vocabulary: [
      [
        "handover",
        "bàn giao",
        "a transfer of responsibility and working information",
        "交接",
      ],
      [
        "dependency",
        "điều kiện phải có trước",
        "a prerequisite on which an action relies",
        "依赖条件",
      ],
      [
        "subject to",
        "phụ thuộc vào",
        "conditional on a stated requirement",
        "取决于",
      ],
      [
        "coordination",
        "điều phối",
        "organizing related actions and people",
        "协调",
      ],
      [
        "contingency",
        "phương án cho tình huống khác",
        "an arrangement for a possible difficulty",
        "应急安排",
      ],
      [
        "acknowledgement",
        "xác nhận đã nhận",
        "confirmation that something was received",
        "收讫确认",
      ],
      [
        "inherited",
        "thừa hưởng từ người trước",
        "received from a previous holder of a role",
        "继承的",
      ],
      [
        "indefinite",
        "không có hạn rõ",
        "without a specified end",
        "无明确期限的",
      ],
      [
        "escalation",
        "báo lên người có thẩm quyền",
        "referring an unresolved issue to a responsible decision-maker",
        "上报处理",
      ],
      ["consent", "sự đồng ý", "agreement to a proposed action", "同意"],
      [
        "continuity",
        "tính liên tục",
        "the maintained connection between stages",
        "连续性",
      ],
      [
        "certify",
        "chứng nhận",
        "formally confirm as meeting a condition",
        "认证",
      ],
    ],
    questions: [
      c(
        "What does Nadia mean by ready for handover?",
        [
          "The organized documents can transfer for continued coordination",
          "Public registration is fully approved",
          "All owners have accepted every deadline",
          "An alternative room is booked",
        ],
        0,
        "Source B limits readiness to the transfer of working information and responsibility.",
      ),
      c(
        "Which trainer arrangement is confirmed?",
        [
          "Saturday morning only",
          "Both full days",
          "Saturday afternoon only",
          "No availability at all",
        ],
        0,
        "The afternoon depends on another commitment.",
      ),
      c(
        "Which fee status is supported?",
        [
          "Edited text exists but final fee approval is pending",
          "The manager approved the fee",
          "Omar can choose any fee",
          "The fee has been refunded",
        ],
        0,
        "Editing the registration text does not approve the fee.",
      ),
      {
        ...c(
          "Listen to Nadia's support offer. When does her stated availability end?",
          [
            "Tuesday afternoon",
            "Monday noon",
            "After public registration closes",
            "It has no defined end",
          ],
          0,
          "She can answer questions until Tuesday afternoon, not indefinitely.",
        ),
        skill: "listening",
      },
      c(
        "What does Omar agree to take on Monday?",
        [
          "Coordination while retaining publication conditions",
          "Certification of all inherited statements",
          "Immediate unconditional publication",
          "Responsibility for the trainer's other work",
        ],
        0,
        "He accepts the role while preserving explicit prerequisites.",
      ),
      c(
        "What should happen if a required confirmation is missing?",
        [
          "Report the dependency and propose postponement",
          "Treat silence as consent",
          "Remove the condition from the page",
          "Promise an unbooked room",
        ],
        0,
        "Omar names an escalation and postponement route.",
      ),
      c(
        "Why is the alternative room not yet a completed fallback?",
        [
          "Its availability has not been verified or booked",
          "Every alternative is impossible",
          "The original room has already passed all checks",
          "A proposal automatically counts as a booking",
        ],
        0,
        "The alternative has its own unresolved dependency.",
      ),
      t(
        "Complete with the exact source word: publication remains subject to the manager's fee ___.",
        "approval",
        "Approval is a prerequisite, distinct from the text having been edited.",
      ),
    ],
    write: [
      "sentence",
      "I accept coordination, while publication remains subject to approval.",
    ],
    sound: [
      "The handover is conditional on a completed test.",
      [
        "ðə",
        "ˈhændˌoʊvər",
        "ɪz",
        "kənˈdɪʃənəl",
        "ɑn",
        "ə",
        "kəmˈplitɪd",
        "tɛst",
      ],
      [
        "Nhấn conditional và completed test để người nghe giữ điều kiện, tránh nghe thành đã bàn giao xong.",
        "Stress conditional and completed test to retain the prerequisite rather than imply completion.",
        "重读conditional、completed test保留前提，不暗示已经完成。",
      ],
    ],
    speak: [
      [
        "Nhận vai Omar: xác nhận bàn giao, nêu ba phụ thuộc, người phụ trách và cách báo trễ.",
        "As Omar, acknowledge the handover and state three dependencies, ownership and an escalation route.",
        "扮演奥马尔确认交接，说明三项依赖、负责人及上报渠道。",
      ],
      "Thank you for organizing the workshop pack. I will take responsibility for coordination on Monday and check that the timetable, room plan and registration draft are present. I understand that this acknowledgement does not mean the workshop is ready for public registration. Publication still depends on the manager's fee approval, confirmed access to the proposed room and a settled trainer timetable. Please could the facilities lead confirm whether Monday noon is achievable, and could the manager name a fee decision time? If a required confirmation is missing, I will report it and propose postponing registration rather than treating silence as consent. I will also check any alternative room before presenting it as a fallback. I understand that Nadia's remaining question support ends on Tuesday afternoon.",
    ],
    extraWriting: {
      prompt: [
        "Viết email nhận bàn giao 160–240 từ, nêu rõ phạm vi nhận trách nhiệm, điều kiện, hạn và phương án chưa kiểm.",
        "Write a 160–240-word handover acknowledgement stating responsibility, conditions, deadlines and the unverified fallback.",
        "写160至240词交接确认邮件，明确责任、条件、期限与未核实备用方案。",
      ],
      model:
        "Dear Nadia, thank you for preparing the workshop pack. I will take over coordination on Monday and check that the draft timetable, trainer information, room plan and registration text are complete enough to continue the work. My acknowledgement confirms receipt and responsibility for coordination; it does not approve public registration. Publication remains subject to the manager's final fee decision, confirmation of the room's accessible entrance and a settled trainer timetable. I understand that only the Saturday morning trainer session is currently confirmed. Please ask the facilities lead to confirm whether a Monday noon check is feasible, and the manager to specify when the fee decision can be made. If a required confirmation is missing, I will report the unresolved dependency and propose postponement rather than assume consent. I will also investigate the suggested alternative room before describing it as a confirmed fallback. Please flag any missing document while you remain available for questions. I understand that your support ends on Tuesday afternoon, so later decisions will need clear ownership within the receiving team.",
      limits: [160, 240],
      rubric,
    },
    review: [
      "Nhớ khác biệt giữa nhận hồ sơ, nhận điều phối và duyệt mở cho công chúng.",
      "Recall the difference between receiving documents, accepting coordination and approving public opening.",
      "回想收件、接受协调与批准公众开放之间的区别。",
    ],
  },
  {
    title: [
      "Đọc tuyên bố dịch chính xác theo đúng phép thử",
      "Reading a translation claim against its actual test",
      "按实际测试理解翻译准确率主张",
    ],
    primarySkill: "listening",
    text: `A fictional language-service supplier presents a new translation tool to a volunteer exchange programme. Its demonstration sheet says that ninety per cent of test messages were acceptable. The programme coordinator is interested because volunteers frequently need help understanding routine notices in another language. Before recommending the tool, however, she compares the demonstration with a separate review note. The issue is not whether automated assistance can ever be useful, but what this particular evidence permits the programme to rely on.

Source A describes thirty short messages translated from English into Chinese. Two bilingual reviewers used an agreed task-based checklist and jointly classified twenty-seven outputs as acceptable for the intended routine notice. They did not claim that every word was flawless. The remaining three outputs changed a consequential detail: one removed a negative condition, one gave the wrong weekday, and one turned a tentative suggestion into a promise. The sheet does not report results in the reverse language direction or in other subject areas.

Source B reproduces one test pair. The original says that registration cannot be confirmed until the form is received. The translated version, when explained back in English for this teaching example, says that registration is confirmed when the form is sent. That change affects both the condition and the stage of the process. A reader might stop checking before the receiving office had the document. A fluent-looking sentence can therefore be inadequate for the specific action it is meant to support.

The supplier's representative accepts the correction and proposes retaining the original beside the translation, allowing users to flag uncertainty and requiring staff review of messages that determine access or deadlines. These are proposed safeguards, not features whose effectiveness has already been established by the demonstration. The coordinator also asks whether names, conditions and dates can be highlighted for checking. She does not describe every ordinary greeting as equally consequential, but wants the review effort matched to the potential effect of an error.

In her recommendation, the coordinator preserves the useful result: most messages in this small, defined test met the reviewers' routine-notice criteria. She rejects the broader inference that the tool is ninety per cent accurate for every language pair and purpose. She also avoids the opposite inference that three important mistakes make every output worthless. A reasonable next step is a limited, monitored trial with clear review boundaries and a way to correct misunderstandings. The programme should judge the actual workflow, including how users respond to doubtful translations, rather than treating a single percentage as a complete assurance of meaning.`,
    vi: "Nhà cung cấp dịch ngôn ngữ giả định giới thiệu công cụ cho chương trình trao đổi tình nguyện, ghi 90% tin thử đạt chấp nhận. Điều phối viên quan tâm vì người dùng cần hiểu thông báo thường nhật khác ngôn ngữ, nhưng đối chiếu bản demo với ghi chú rà soát. Câu hỏi là chứng cứ cụ thể cho phép dựa đến đâu, không phải máy có bao giờ hữu ích không. Nguồn A gồm ba mươi tin ngắn Anh sang Trung. Hai người song ngữ dùng danh sách theo nhiệm vụ, cùng xếp 27 đầu ra chấp nhận cho thông báo đã định, không nói mọi từ hoàn hảo. Ba đầu ra đổi chi tiết quan trọng: mất điều kiện phủ định, sai thứ, biến gợi ý dè dặt thành lời hứa. Không có kết quả chiều ngược hay lĩnh vực khác. Nguồn B đưa cặp ví dụ: gốc nói không thể xác nhận đăng ký đến khi nhận biểu mẫu; bản dịch giải thích lại bằng Anh trong bài lại nói xác nhận khi gửi. Nó đổi điều kiện và giai đoạn, có thể khiến người đọc dừng kiểm trước khi văn phòng nhận tài liệu. Câu trôi chảy vẫn không phù hợp hành động cụ thể. Đại diện nhận sửa và đề xuất giữ bản gốc cạnh dịch, cho báo chưa chắc, yêu cầu nhân viên xem thông báo quyết định quyền tham gia hay hạn. Đó là bảo vệ được đề xuất, chưa được demo chứng minh hiệu quả. Điều phối viên còn hỏi có đánh dấu tên, điều kiện, ngày để kiểm được không; không xem lời chào nào cũng nghiêm trọng như nhau, mà điều chỉnh công xem theo hậu quả lỗi. Khuyến nghị giữ kết quả có ích: đa số tin của phép thử nhỏ rõ phạm vi đạt tiêu chí. Bác suy rộng công cụ đúng 90% mọi cặp và mục đích, cũng không xem ba lỗi khiến mọi đầu ra vô ích. Bước hợp lý là thử giới hạn có giám sát, ranh giới rà soát và cách sửa hiểu nhầm; đánh giá cả quy trình người dùng phản ứng với bản dịch đáng ngờ thay vì coi một phần trăm là bảo đảm trọn nghĩa.",
    zh: "虚构语言服务商向志愿交流项目演示翻译工具，称测试信息九成可接受。协调员因志愿者常需理解外语常规通知而感兴趣，但先比较演示与独立复核说明，问题是本证据允许依赖到何种程度，而非自动辅助是否可能有用。来源A为三十条英译中短信息，两名双语审阅者按任务清单共同把二十七条判为适合相应日常通知，并非每词无瑕。另三条分别改变否定条件、星期、把试探建议变承诺，资料未报告反向或其他领域结果。来源B举例，原文说收到表格之前不能确认报名，译文在本教学例中回述成寄出表格时即确认，改变条件与流程阶段，可能让读者在办公室收到前停止核查。流畅句子也可能不适合要支持的行动。代表接受纠正，建议原文与译文并列、允许标疑、对决定参与资格或期限的信息进行人工复核，但这是拟议防护，不是演示已证明有效的功能。协调员还问可否突出姓名、条件及日期供核查，不把普通问候都当同等重大，而按潜在后果分配复核。建议保留有用结果：小型、定义清楚测试中多数信息符合常规通知标准，拒绝扩大为所有语言对与用途均九成准确，也不因三处重要错误说一切输出无用。合理下一步是有限受监测试点，明确复核范围及纠正渠道，评价包含用户如何应对疑译的实际流程，而非把单一百分比当作完整意义保证。",
    objectives: [
      [
        "Đối chiếu phần trăm chấp nhận với hướng dịch, loại nhiệm vụ và tiêu chí.",
        "Compare acceptability percentages with direction, task and criteria.",
        "把可接受百分比放回语言方向、任务与标准中。",
      ],
      [
        "Giữ đúng điều kiện, mốc quá trình và mức cam kết khi dịch.",
        "Preserve conditions, process stages and commitment strength in translation.",
        "翻译中保留条件、流程阶段与承诺强度。",
      ],
    ],
    points: [
      p(
        [
          "Acceptable for a purpose",
          "Acceptable for a purpose",
          "适合特定用途",
        ],
        [
          "Chấp nhận cho thông báo định sẵn không đồng nghĩa mỗi từ đúng hay mọi lĩnh vực được kiểm. Khi tóm tắt, giữ người đánh giá, tiêu chí và hướng dịch.",
          "Acceptable for specified notices does not mean every word is correct or every domain tested. Retain reviewers, criteria and language direction.",
          "适合指定通知不等于逐词正确或所有领域已测，须保留审阅者、标准与翻译方向。",
        ],
        [
          [
            "Twenty-seven outputs met the routine-notice criteria.",
            "Hai mươi bảy đầu ra đạt tiêu chí thông báo thường nhật.",
            "二十七项符合日常通知标准。",
          ],
          [
            "No reverse-direction result is reported.",
            "Không có kết quả chiều ngược được báo.",
            "未报告反向结果。",
          ],
        ],
      ),
      p(
        ["Sent khác received", "Sent differs from received", "寄出不同于收到"],
        [
          "Mệnh đề until gắn hành động với điều kiện xảy ra; không đổi received thành sent. Ngữ pháp trôi chảy không bù mất điều kiện.",
          "An until clause ties an action to a condition; received cannot become sent without changing the process. Fluency does not repair the lost requirement.",
          "Until从句把行动连到条件，received换成sent即改流程，流畅不能弥补条件损失。",
        ],
        [
          [
            "Confirmation depends on receipt, not merely sending.",
            "Xác nhận phụ thuộc đã nhận, không chỉ đã gửi.",
            "确认取决于收到，而非仅寄出。",
          ],
          [
            "The original condition must remain visible.",
            "Điều kiện gốc phải còn rõ.",
            "原条件须清晰保留。",
          ],
        ],
      ),
      p(
        [
          "Safeguard chưa là bằng chứng hiệu quả",
          "A safeguard proposal is not effectiveness evidence",
          "拟议防护不等于效果证据",
        ],
        [
          "Đề xuất đối chiếu gốc và rà soát nên được thử cùng quy trình thật. Không viết would review thành has prevented all mistakes.",
          "Parallel originals and review should be tested within the real workflow. Do not turn would review into has prevented all mistakes.",
          "并列原文与复核需在实际流程测试，不把would review改成has prevented all mistakes。",
        ],
        [
          [
            "Staff review would be required for consequential notices.",
            "Thông báo hệ trọng sẽ cần nhân viên xem.",
            "重大后果通知拟要求员工复核。",
          ],
          [
            "The proposed workflow still needs evaluation.",
            "Quy trình đề xuất vẫn cần đánh giá.",
            "拟议流程仍须评价。",
          ],
        ],
      ),
    ],
    vocabulary: [
      [
        "acceptability",
        "mức chấp nhận theo nhiệm vụ",
        "fitness for a stated use rather than perfection",
        "按用途的可接受性",
      ],
      [
        "consequential",
        "có hậu quả đáng kể",
        "affecting an important action or decision",
        "后果重大的",
      ],
      [
        "fluent-looking",
        "có vẻ trôi chảy",
        "appearing natural without guaranteed fidelity",
        "表面流畅的",
      ],
      [
        "fidelity",
        "độ giữ đúng nghĩa",
        "preservation of source meaning",
        "忠实度",
      ],
      [
        "tentative",
        "còn thăm dò",
        "not expressing a firm commitment",
        "试探的",
      ],
      [
        "condition",
        "điều kiện",
        "a requirement before an action applies",
        "条件",
      ],
      ["receipt", "việc đã nhận", "the act of receiving a document", "收件"],
      [
        "reverse direction",
        "chiều dịch ngược",
        "translation in the opposite language order",
        "反向翻译",
      ],
      [
        "safeguard",
        "biện pháp bảo vệ",
        "an action intended to reduce a risk",
        "防护措施",
      ],
      [
        "monitored",
        "được theo dõi",
        "observed during use for problems and results",
        "受监测的",
      ],
      [
        "assurance",
        "sự bảo đảm",
        "confidence offered about an outcome",
        "保证",
      ],
      [
        "workflow",
        "quy trình làm việc",
        "the connected steps by which a task is done",
        "工作流程",
      ],
    ],
    questions: [
      c(
        "What does the ninety per cent figure describe?",
        [
          "Twenty-seven of thirty messages accepted for defined routine tasks",
          "Every word in every language pair",
          "All reverse translations",
          "Thirty flawless outputs",
        ],
        0,
        "The reported unit is a task-judged message in one direction.",
      ),
      c(
        "Which language direction was tested?",
        [
          "English into Chinese",
          "Chinese into English",
          "All directions equally",
          "No particular direction",
        ],
        0,
        "Source A states the direction and leaves the reverse unreported.",
      ),
      c(
        "What changed in the example pair?",
        [
          "Receipt as a condition became sending as a confirmation trigger",
          "Only the sentence's font",
          "An unimportant greeting word",
          "Nothing affecting the action",
        ],
        0,
        "The condition and the process stage changed together.",
      ),
      {
        ...c(
          "Listen to the review. Which other error involved commitment strength?",
          [
            "A tentative suggestion became a promise",
            "A long sentence became shorter",
            "A reviewer asked a question",
            "A plant name was repeated",
          ],
          0,
          "The third error changes pragmatic force, not just vocabulary.",
        ),
        skill: "listening",
      },
      c(
        "What is the status of the proposed staff review?",
        [
          "A safeguard needing evaluation",
          "A feature proven to prevent all errors",
          "A replacement for every human interaction",
          "An established result of the thirty-message test",
        ],
        0,
        "The demonstration has not established the workflow's effectiveness.",
      ),
      c(
        "Which conclusion fairly preserves both benefit and limits?",
        [
          "A bounded monitored trial is reasonable",
          "Every output is worthless",
          "The percentage guarantees any future use",
          "Only fluency matters",
        ],
        0,
        "A limited trial uses the evidence without universalizing it or dismissing it.",
      ),
      c(
        "How should review effort be assigned in the proposal?",
        [
          "According to the consequences of an error",
          "Every greeting must receive the same scrutiny as access conditions",
          "No message should ever be checked",
          "Only according to sentence length",
        ],
        0,
        "The coordinator explicitly relates review effort to potential effects.",
      ),
      t(
        "Complete with the exact source word: the programme should judge the actual ___.",
        "workflow",
        "Workflow includes how people check and respond, not only the output percentage.",
      ),
    ],
    write: [
      "sentence",
      "The result supports a limited trial, not a universal accuracy claim.",
    ],
    sound: [
      "A fluent sentence may still change the condition.",
      ["ə", "ˈfluənt", "ˈsɛntəns", "meɪ", "stɪl", "tʃeɪndʒ", "ðə", "kənˈdɪʃən"],
      [
        "Nhấn fluent và condition để phân biệt bề mặt ngôn ngữ với ý nghĩa hành động.",
        "Stress fluent and condition to distinguish surface naturalness from action-relevant meaning.",
        "重读fluent、condition，区分表面自然与行动相关含义。",
      ],
    ],
    speak: [
      [
        "Giải thích số 90% cho ban điều phối và đề nghị thử có ranh giới rà soát.",
        "Explain the ninety per cent figure to coordinators and recommend a trial with review boundaries.",
        "向协调组解释九成结果，并建议有复核边界的试点。",
      ],
      "The ninety per cent figure means that two reviewers accepted twenty-seven of thirty English-to-Chinese messages for defined routine-notice tasks. It does not describe every word, the reverse direction or all subject areas. The remaining errors matter because they changed a condition, a weekday and the strength of a commitment. In the example, receiving the form became sending it, which could change what a volunteer does next. I would support a limited monitored trial rather than reject all assistance. Original messages should remain available, doubtful translations should be reportable, and consequential access or deadline notices should receive review. These safeguards are proposals that still need testing. We should evaluate the workflow and correction process, not treat the single percentage as a complete guarantee.",
    ],
    extraWriting: {
      prompt: [
        "Viết đánh giá 160–240 từ về tuyên bố 90%, giữ lợi ích, rủi ro và trạng thái đề xuất.",
        "Write a 160–240-word assessment of the ninety per cent claim, preserving benefits, risks and proposal status.",
        "写160至240词评价九成主张，保留益处、风险及提案状态。",
      ],
      model:
        "The supplier's demonstration provides a useful but narrowly defined result. Two bilingual reviewers accepted twenty-seven of thirty English-to-Chinese outputs for routine notices under an agreed task-based checklist. This does not establish word-level perfection, performance in the reverse direction or suitability for every subject. The three rejected outputs changed details with practical consequences: a negative condition, a weekday and a tentative commitment. In the reproduced example, confirmation after receipt became confirmation after sending, so fluent wording concealed a different instruction. I recommend a limited monitored trial rather than either a universal approval or a rejection of every automated output. The original should remain alongside the translation, uncertainty should be reportable, and notices determining access or deadlines should receive staff review. These are proposed safeguards, not features already proved effective by the demonstration. Evaluation should therefore examine how users notice problems, obtain corrections and act on the messages. A percentage can summarize a defined test, but the programme needs evidence about the actual workflow before relying on it more widely.",
      limits: [160, 240],
      rubric,
    },
    review: [
      "Nhớ đơn vị, tiêu chí và chiều dịch của số 90%, cùng một điều bản dịch đã làm đổi.",
      "Recall the unit, criteria and direction behind ninety per cent, plus one changed meaning.",
      "回想九成背后的单位、标准、方向，以及一处被改变的意义。",
    ],
  },
  {
    title: [
      "Hai lời giải thích cho cùng một xu hướng",
      "Two explanations for one economic pattern",
      "同一经济趋势的两种解释",
    ],
    text: `The following fictional teaching documents concern a cooperative shop. Over two comparable thirty-day periods, its recorded card transactions rose from four hundred to four hundred and fifty, while the value of those transactions fell from ten thousand to nine thousand dollars. Both figures use the same accounting definition. Cash purchases are outside this dataset. A local newsletter describes the pattern as evidence that shoppers are abandoning the cooperative, although the records do not directly count different shoppers.

Source A is the manager's explanation. During the second period, the shop ran discounts on several everyday products and advertised inexpensive starter bundles. The manager argues that lower prices may explain why more transactions generated less money. She sees the rising transaction count as an encouraging sign that the promotion attracted activity, but acknowledges that a transaction is not the same as a new customer. A regular shopper making several small visits could contribute repeatedly to the count.

Source B is a note from the stock coordinator. Two expensive product ranges were unavailable for part of the second period because deliveries were delayed. Customers could still buy lower-priced items, while some larger orders were postponed. The coordinator suggests that a changed mix of products, rather than price reductions alone, may have reduced the average amount per transaction. The note does not quantify the share of sales affected, so it cannot establish how much of the decline this explanation accounts for.

The figures imply that the average recorded card transaction fell from twenty-five dollars to twenty. That calculation is compatible with both explanations. It does not isolate a general fall in prices, because an average transaction can change when buyers choose different quantities or different products. Nor does a higher transaction count establish that more unique people visited. The newsletter moves too quickly from a narrow set of records to a story about the cooperative's relationship with its community.

A useful comparison would preserve the distinction between an observation and an account of why it occurred. The manager's promotion explanation and the coordinator's availability explanation may both contribute; they need not compete as if only one can be true. Further records on product mix, discounts and postponed orders could help test their relative importance. Information about cash purchases would also be needed before describing the shop's total trading activity.

The revised report should therefore state the measured pattern, explain the two hypotheses and identify what is not yet known. It can recognize the possible value of increased activity without declaring the promotion a success, and recognize lower receipts without calling the cooperative abandoned. The purpose of qualified analysis is to make the next question more precise, not to replace one confident narrative with another.`,
    vi: "Các nguồn học sau nói về cửa hàng hợp tác giả định. Hai kỳ ba mươi ngày so sánh được cho thấy giao dịch thẻ từ 400 lên 450, giá trị từ 10.000 xuống 9.000 đô la, cùng định nghĩa kế toán, không gồm tiền mặt. Bản tin nói khách bỏ cửa hàng nhưng dữ liệu không đếm người riêng. Nguồn A là giải thích quản lý: kỳ hai giảm giá vài hàng thường và quảng bá gói khởi đầu rẻ; giá thấp có thể làm nhiều giao dịch mà ít tiền. Bà thấy hoạt động tăng đáng khích lệ nhưng biết một khách ghé nhiều lần vẫn được tính lặp. Nguồn B của phụ trách kho: hai dòng đắt thiếu một phần kỳ vì giao trễ, người mua vẫn lấy hàng rẻ còn đơn lớn bị hoãn. Thay cơ cấu hàng chứ không riêng giảm giá có thể kéo trung bình xuống, nhưng nguồn không định lượng phần bị ảnh hưởng nên chưa tính được đóng góp. Trung bình mỗi giao dịch thẻ giảm 25 xuống 20 đô la; phép tính hợp cả hai giải thích, không tách được mức giảm giá nói chung vì trung bình còn đổi theo lượng hay loại hàng mua. Nhiều giao dịch cũng chưa là nhiều người. Bản tin đi quá nhanh từ hồ sơ hẹp sang câu chuyện quan hệ cộng đồng. So sánh tốt giữ quan sát khác giải thích vì sao; khuyến mãi và nguồn hàng đều có thể cùng góp, không bắt buộc chỉ một đúng. Cần cơ cấu hàng, giảm giá, đơn hoãn để kiểm tầm quan trọng tương đối, và tiền mặt trước khi mô tả toàn hoạt động. Bản sửa nên nêu mẫu đo, hai giả thuyết và điều chưa biết: nhận giá trị khả dĩ của hoạt động tăng không tuyên bố khuyến mãi thành công, nhận thu giảm không gọi cửa hàng bị bỏ rơi. Phân tích có giới hạn làm câu hỏi kế chính xác hơn, không thay một chuyện quả quyết bằng chuyện khác.",
    zh: "以下为虚构合作商店教学资料。两个可比三十日期间，刷卡交易由四百增至四百五十次，金额由一万美元降至九千，统计定义相同且不含现金。本地简报称顾客正抛弃商店，但记录不直接统计独立顾客。来源A中经理解释第二期若干日用品降价并推广低价入门组合，较低价格可能使更多交易带来更少收入；次数增加令人鼓舞，却不等于新客增加，常客多次小额购买可重复计数。来源B库存协调员说明两类高价货因延迟到货而部分时段缺货，低价品仍卖，部分大单延后；产品组合变化而非单纯降价可能拉低单笔金额，但未量化受影响占比，不能说明贡献多少。平均刷卡交易额据此由二十五降至二十美元，兼容两种解释，不分离一般价格下降，因为平均金额也随数量及产品组合变化，更多交易同样不证明更多独立访客。简报从狭窄记录过快跳到商店与社区关系的故事。有效比较应区分观察与解释，促销和供应因素可同时作用，不必互斥。需产品组合、折扣及延后订单记录以比较相对作用，也需现金信息才能描述整体经营。修改报告应说清测得模式、两项假设及未知；可认可活动增加的潜在价值而不宣布促销成功，也可承认收入下降而不说商店被抛弃。限定分析的目的在于让下个问题更精确，而非用另一确信故事替换原故事。",
    objectives: [
      [
        "So sánh hai giả thuyết có thể cùng đúng với cùng dữ kiện.",
        "Compare two potentially compatible explanations against the same observations.",
        "用同一观察比较可能兼容的两种解释。",
      ],
      [
        "Tách trung bình giao dịch, giá cả và số người riêng.",
        "Separate average transaction value, prices and unique-customer counts.",
        "区分平均交易额、价格与独立顾客人数。",
      ],
    ],
    points: [
      p(
        [
          "Observation và explanation",
          "Observation and explanation",
          "观察与解释",
        ],
        [
          "Thẻ ghi số giao dịch và giá trị, không ghi trực tiếp động cơ khách. Dùng may/could khi quy kết một phần cho giá hay cơ cấu.",
          "Records give transaction counts and values, not customer motives. Use may or could when attributing a contribution to prices or product mix.",
          "记录给次数与金额，不直接给顾客动机；归因价格或组合时用may、could。",
        ],
        [
          [
            "The records show lower receipts, not why every customer acted.",
            "Hồ sơ cho thấy thu giảm, không cho lý do mỗi khách hành động.",
            "记录显示收入下降，不说明每位顾客为何行动。",
          ],
          [
            "Both explanations could contribute.",
            "Cả hai giải thích có thể cùng góp.",
            "两种解释可能都起作用。",
          ],
        ],
      ),
      p(
        [
          "Trung bình không là chỉ số giá",
          "An average is not a price index",
          "均额不是价格指数",
        ],
        [
          "10.000/400 là 25, 9.000/450 là 20. Đây là giá trị mỗi giao dịch thẻ, không chứng minh mọi giá đều giảm 20% hay người mua ít hơn.",
          "Ten thousand divided by four hundred is twenty-five; nine thousand divided by four hundred fifty is twenty. This is value per card transaction, not proof that all prices fell twenty per cent or that there were fewer shoppers.",
          "一万除四百为二十五，九千除四百五十为二十；这是单笔刷卡金额，不证明所有价格降两成或顾客变少。",
        ],
        [
          [
            "The average may change because the product mix changes.",
            "Trung bình có thể đổi do cơ cấu hàng đổi.",
            "平均值可能随产品组合改变。",
          ],
          [
            "Cash purchases remain outside the comparison.",
            "Tiền mặt vẫn ngoài phép so này.",
            "现金购买仍在比较之外。",
          ],
        ],
      ),
      p(
        [
          "Tương thích khác đã chứng minh",
          "Compatible differs from established",
          "兼容不同于已证实",
        ],
        [
          "Một giả thuyết khớp dữ kiện chưa là nguyên nhân định lượng được. Nêu phép đo còn thiếu thay vì buộc chọn hai chuyện đối lập.",
          "A hypothesis fitting the pattern is not yet a quantified cause. Name missing measurements rather than forcing a choice between two narratives.",
          "假设符合模式不等于已量化原因，应指出缺失测量而非强迫二选一。",
        ],
        [
          [
            "Product-level records could test their relative importance.",
            "Hồ sơ theo hàng có thể kiểm vai trò tương đối.",
            "分产品记录可检验相对作用。",
          ],
          [
            "The current note does not quantify either contribution.",
            "Ghi chú hiện chưa lượng hóa đóng góp nào.",
            "现有说明未量化任一贡献。",
          ],
        ],
      ),
    ],
    vocabulary: [
      [
        "receipts",
        "khoản thu ghi nhận",
        "money received in recorded sales",
        "销售收入",
      ],
      ["transaction", "giao dịch", "one recorded purchase event", "交易"],
      [
        "product mix",
        "cơ cấu sản phẩm",
        "the combination of different products sold",
        "产品组合",
      ],
      [
        "compatible",
        "tương thích",
        "able to fit the same evidence without contradiction",
        "兼容的",
      ],
      [
        "hypothesis",
        "giả thuyết",
        "a proposed explanation requiring examination",
        "假设",
      ],
      [
        "isolate",
        "tách riêng tác động",
        "separate a factor from other influences",
        "分离作用",
      ],
      ["quantify", "lượng hóa", "express an amount using measurements", "量化"],
      ["postponed", "bị hoãn", "moved to a later time", "推迟的"],
      [
        "relative importance",
        "tầm quan trọng tương đối",
        "how much one factor matters compared with another",
        "相对重要性",
      ],
      [
        "comparable",
        "so sánh được",
        "sufficiently similar in relevant measurement conditions",
        "可比的",
      ],
      [
        "cooperative",
        "hợp tác xã hoặc cửa hàng hợp tác",
        "an organization operated cooperatively",
        "合作组织",
      ],
      [
        "narrative",
        "câu chuyện giải thích",
        "an organized account interpreting events",
        "解释叙事",
      ],
    ],
    questions: [
      c(
        "What did the records measure?",
        [
          "Card transaction counts and values",
          "Every shopper's motive",
          "All cash and card trading",
          "Only unique new customers",
        ],
        0,
        "The dataset excludes cash and does not deduplicate shoppers.",
      ),
      c(
        "What happened to average card transaction value?",
        [
          "It fell from twenty-five to twenty dollars",
          "It rose from twenty to twenty-five dollars",
          "It stayed at twenty-five dollars",
          "It fell from four hundred to fifty dollars",
        ],
        0,
        "Divide each period's value by its card transaction count.",
      ),
      c(
        "What does Source A propose as an explanation?",
        [
          "Discounts and inexpensive bundles may have reduced receipts per transaction",
          "Every customer left permanently",
          "The stock delivery was proved irrelevant",
          "The prices of every item were unchanged",
        ],
        0,
        "The manager points to the promotion while not claiming proof of its full effect.",
      ),
      {
        ...c(
          "Listen to Source B. What supply issue occurred?",
          [
            "Two expensive product ranges were temporarily unavailable",
            "All card payments stopped",
            "The shop had no low-priced items",
            "Cash purchases were banned",
          ],
          0,
          "Delayed deliveries changed what customers could buy.",
        ),
        skill: "listening",
      },
      c(
        "Why can both explanations fit?",
        [
          "Lower prices and a changed product mix can both affect averages",
          "Only one factor is allowed in economic changes",
          "Transactions always equal people",
          "The figures prove neither occurred",
        ],
        0,
        "The factors are not mutually exclusive and their relative contributions are unknown.",
      ),
      c(
        "Which inference is unsupported?",
        [
          "The community is abandoning the cooperative",
          "Recorded receipts fell",
          "Recorded transactions rose",
          "The average card value declined",
        ],
        0,
        "That story about people exceeds the narrow transaction data.",
      ),
      c(
        "What additional information would improve the analysis?",
        [
          "Product-level discounts, availability, postponed orders and cash records",
          "A stronger headline alone",
          "Another unverified claim about motives",
          "The same total relabelled as unique customers",
        ],
        0,
        "These records address the proposed mechanisms and incomplete trading scope.",
      ),
      t(
        "Complete with the exact source word: the two explanations need not ___ as if only one can be true.",
        "compete",
        "Compete is the source verb; compatible contributions can be examined together.",
      ),
    ],
    write: [
      "sentence",
      "Both explanations fit the pattern, but neither contribution is quantified.",
    ],
    sound: [
      "Both accounts fit the pattern without settling the cause.",
      [
        "boʊθ",
        "əˈkaʊnts",
        "fɪt",
        "ðə",
        "ˈpætərn",
        "wɪˈðaʊt",
        "ˈsɛtəlɪŋ",
        "ðə",
        "kɔz",
      ],
      [
        "Nhấn both và without để giữ hai giả thuyết cùng khả dĩ mà chưa chốt nguyên nhân.",
        "Stress both and without to preserve compatibility without announcing a settled cause.",
        "重读both、without，保留兼容而不宣告原因已定。",
      ],
    ],
    speak: [
      [
        "So sánh giải thích giá và cơ cấu hàng, tính trung bình rồi nêu dữ kiện cần thêm.",
        "Compare the price and product-mix explanations, calculate the averages and identify further evidence.",
        "比较价格与产品组合解释，计算均额并指出待补证据。",
      ],
      "The fictional shop recorded more card transactions but less card revenue. Average value fell from twenty-five dollars to twenty, which fits both the manager's discount explanation and the stock coordinator's product-mix explanation. Lower prices may reduce receipts per transaction, while the temporary absence of expensive products may shift purchases toward cheaper items. These mechanisms could operate together. The current records do not quantify either contribution, and transaction counts do not identify unique shoppers. Cash is also outside the dataset. I would report the observed figures, compare the hypotheses and request product-level discounts, availability and postponed-order records. That would make the next investigation more precise without calling either the promotion a proven success or the cooperative abandoned.",
    ],
    extraWriting: {
      prompt: [
        "Viết so sánh 160–240 từ, tách quan sát, hai cơ chế và giới hạn dữ liệu.",
        "Write a 160–240-word comparison separating observations, two mechanisms and data limits.",
        "写160至240词比较，区分观察、两种机制与数据边界。",
      ],
      model:
        "The fictional cooperative's records show a rise in card transactions from four hundred to four hundred and fifty alongside a fall in their value from ten thousand to nine thousand dollars. Average card transaction value therefore declined from twenty-five dollars to twenty. Source A proposes that discounts and inexpensive bundles encouraged activity while reducing receipts per transaction. Source B suggests that delayed deliveries of expensive product ranges changed the mix of purchases and postponed some larger orders. Both mechanisms are compatible with the averages and may contribute together. Neither source quantifies its contribution, so the figures do not isolate a general price fall or prove that the promotion succeeded. The transaction count also does not identify unique shoppers, and cash purchases are excluded. The newsletter's claim that people are abandoning the cooperative consequently exceeds the evidence. A revised account should retain the measured pattern, present both explanations as hypotheses and request records on product mix, discounts, availability and postponed orders. Cash data would be needed before describing total trading activity. The next step is a more precise investigation, not a more confident story about customer motives.",
      limits: [160, 240],
      rubric,
    },
    review: [
      "Nhớ hai cơ chế có thể cùng góp và ba điều trung bình giao dịch không tự chứng minh.",
      "Recall the two compatible mechanisms and three things transaction averages do not establish.",
      "回想两种可兼容机制，以及平均交易额不能自行证明的三件事。",
    ],
  },
  {
    title: [
      "Dữ kiện không tự chọn giá trị ưu tiên",
      "Observations do not choose our priorities",
      "观察事实不自动决定价值优先",
    ],
    text: `A fictional neighbourhood centre must recommend how to use its only shared room, which is available on six evenings each week. Source A is a booking report covering the previous month. Seventy of one hundred recorded bookings were for social activities such as games and conversation clubs. Its author, the events organizer, recommends keeping the current flexible system because the report demonstrates strong use. Source B is a letter signed by twelve residents requesting regular quiet study periods. They say that an unpredictable room atmosphere makes it difficult to plan reading or online coursework.

The report establishes the distribution of recorded bookings, not the preferences of every resident. A frequent club can make several bookings, and people unable to use the existing arrangement may never appear in the record. The letter establishes that its signatories have expressed a need, but it does not measure how many other people share that need. Neither source provides a complete, non-overlapping count of individuals, and neither by itself dictates how the centre ought to allocate time.

At the planning meeting, one member calls the booking report objective and the letter merely emotional. Another responds that preserving the existing system also reflects a value: giving priority to demonstrated demand under current conditions. A proposal for quiet periods reflects a different value, predictable access for uses not well served by those conditions. Both can refer to observations, but the move from describing demand to deciding what should matter requires a reasoned judgment.

The coordinator recommends a four-week trial with two published quiet evenings and four evenings continuing under the flexible system. She explains that the purpose is to test predictable access without abandoning social activities. This recommendation does not follow automatically from the seventy bookings or twelve signatures. It depends on valuing a broader range of usable opportunities and on accepting some adjustment to existing schedules. The actual displaced bookings must be identified rather than described as a cost nobody bears.

Before the trial, current groups should see the proposed dates and be offered a route to discuss conflicts. During it, the centre should record actual use, unmet requests and whether the published arrangement is understandable. A low initial turnout should prompt questions about notice and access, not an immediate conclusion that the original letter was insincere. Equally, expressions of interest alone would not establish that the trial worked.

A defensible recommendation therefore states its evidence and its values separately, then shows how they connect. It acknowledges a cost, names a review period and leaves room to revise the balance. Calling a decision neutral cannot remove the priorities built into it; explaining those priorities makes disagreement more specific and the decision more accountable.`,
    vi: "Trung tâm khu phố giả định có một phòng chung mở sáu tối mỗi tuần. Nguồn A báo tháng trước 70 trong 100 lượt đặt là hoạt động xã hội như chơi và câu lạc bộ nói chuyện; người tổ chức muốn giữ hệ thống linh hoạt vì dùng nhiều. Nguồn B do 12 cư dân ký xin giờ học yên tĩnh cố định, nói không khí khó đoán khiến khó lên lịch đọc và học trực tuyến. Báo cáo chứng minh phân bổ lượt đặt, không là sở thích mọi người: một câu lạc bộ đặt nhiều, người không dùng được có thể vắng khỏi sổ. Thư chứng minh người ký đã bày tỏ nhu cầu, không đo bao nhiêu người khác giống họ; cả hai không cho tổng người không trùng hay tự quyết cách chia. Ở cuộc họp có người gọi báo cáo khách quan còn thư cảm tính. Người khác nói giữ nguyên cũng là giá trị: ưu tiên nhu cầu được thể hiện trong điều kiện cũ. Giờ yên tĩnh đặt giá trị vào cơ hội dự đoán được cho việc chưa được phục vụ tốt. Cả hai dùng quan sát, nhưng chuyển sang điều nên ưu tiên cần phán đoán có lý. Điều phối viên đề nghị thử bốn tuần với hai tối yên tĩnh công bố, bốn tối linh hoạt; mục đích thử cơ hội chắc chắn mà không bỏ giao lưu. Đề xuất không tự rút ra từ 70 lượt hay 12 chữ ký, mà tùy giá trị đa dạng cơ hội dùng được và chấp nhận sửa lịch. Phải tìm lượt đặt nào bị dời, không nói như chẳng ai chịu phí. Nhóm cũ cần xem ngày và đường trao đổi xung đột trước; trong thử nghiệm ghi dùng thật, yêu cầu chưa đáp ứng, lịch có dễ hiểu. Lượt đầu thấp cần hỏi thông báo và tiếp cận, không ngay coi thư không chân thành; quan tâm suông cũng chưa chứng minh thành công. Khuyến nghị có thể bảo vệ nêu riêng bằng chứng và giá trị rồi nối chúng, nhìn nhận chi phí, hạn rà soát, cho sửa cân bằng. Gọi trung lập không xóa ưu tiên bên trong; giải thích giúp bất đồng cụ thể và trách nhiệm rõ hơn.",
    zh: "虚构邻里中心只有一间每周开放六晚的共用室。来源A记上月一百次预订中七十次为游戏、会话等社交活动，活动组织者据此建议保留灵活制。来源B由十二名居民联名请求固定安静学习时段，称氛围不可预测使阅读及线上课程难以安排。记录说明预订分布而非所有居民偏好，常用团体可重复订，无法利用现制者可能不出现；信证明签名者表达需求，却未测其他同需者。两者都未提供不重叠人数，也不自行规定应怎样分配。会议中有人称报告客观、信只是情绪；另一人指出保留现制也体现价值，即优先当前条件下已显示需求。安静时段重视当前不易满足用途的可预测可及性，双方可用观察，但从需求描述转向应优先什么仍需有理由的判断。协调员建议四周试行两晚公布安静时段、四晚灵活制，既试可预测机会也保留社交。这不从七十预订或十二签名自动推出，而依赖重视多样可用机会并接受调整旧排程。应查清具体挤出的预订，不说成无人承担成本。试行前原有团体应看到日期并能协商冲突，期间记录实际使用、未满足请求与安排是否易懂。初期到场少应查通知与可及问题，不立刻说原信不真诚；表达兴趣同样未证成功。可辩护建议分别说明证据与价值再连接，承认成本、规定复核期并可调整。称决定中立不能消除内置优先，解释才使分歧具体与责任明确。",
    objectives: [
      [
        "Phân biệt quan sát thực tế với nguyên tắc nên ưu tiên.",
        "Distinguish observations from principles about what should take priority.",
        "区分事实观察与应优先事项的原则。",
      ],
      [
        "Nêu khuyến nghị có chi phí, giá trị và điều kiện rà soát rõ.",
        "Recommend with explicit values, costs and review conditions.",
        "提出价值、成本与复核条件明确的建议。",
      ],
    ],
    points: [
      p(
        [
          "Is không tự suy ought",
          "Is does not determine ought",
          "事实不自动推出应当",
        ],
        [
          "Nhiều lượt đặt là quan sát, còn giữ ưu tiên cho lượt đang có là lựa chọn giá trị. Nêu cả hai để người nghe đánh giá được bước suy luận.",
          "High booking use is an observation; prioritizing current bookings is a value choice. State both so the reasoning can be examined.",
          "预订多是观察，优先现有预订是价值选择，二者都说明才能检验推理。",
        ],
        [
          [
            "The report describes use; the recommendation prioritizes continuity.",
            "Báo cáo mô tả dùng; khuyến nghị ưu tiên liên tục.",
            "报告描述使用，建议优先连续性。",
          ],
          [
            "That priority needs a reason, not only a number.",
            "Ưu tiên cần lý do chứ không chỉ số.",
            "优先需要理由，不只一个数字。",
          ],
        ],
      ),
      p(
        [
          "Nguồn không cùng mẫu số",
          "Sources lack a shared denominator",
          "来源分母不同",
        ],
        [
          "70 lượt đặt không là 70 người, 12 chữ ký không đại diện toàn bộ nhu cầu chưa dùng. Không tính 12/100 rồi gọi phần trăm dân cư.",
          "Seventy bookings are not seventy people, and twelve signatures do not measure all excluded demand. Do not divide twelve by one hundred and call it a resident percentage.",
          "七十次不等于七十人，十二签名不测全部未用需求，不能十二除一百称居民占比。",
        ],
        [
          [
            "The counts refer to different units.",
            "Các số nói về đơn vị khác nhau.",
            "计数单位不同。",
          ],
          [
            "Non-use may reflect a barrier rather than no interest.",
            "Không dùng có thể do rào cản chứ không phải không thích.",
            "未使用可能因障碍而非没兴趣。",
          ],
        ],
      ),
      p(
        [
          "Thừa nhận phần bị dời",
          "Acknowledge displaced use",
          "承认被挤出的使用",
        ],
        [
          "Không gọi thử nghiệm miễn phí nếu nhóm cũ mất lịch. Nêu người chịu thay đổi, trao đổi xung đột và hạn xem lại để khuyến nghị kiểm được.",
          "Do not call a trial costless if existing groups lose slots. Identify displaced use, discuss conflicts and specify review so the recommendation is accountable.",
          "若旧团体失时段就不能称试点无成本，应指出替代使用、协商冲突并定复核。",
        ],
        [
          [
            "The trial has a purpose, but existing schedules may need adjustment.",
            "Thử nghiệm có mục đích nhưng lịch cũ có thể cần đổi.",
            "试点有目的，但旧排程可能需调整。",
          ],
          [
            "The balance should be reviewed after four weeks.",
            "Nên xem lại cân bằng sau bốn tuần.",
            "四周后应复核平衡。",
          ],
        ],
      ),
    ],
    vocabulary: [
      [
        "normative",
        "mang phán đoán nên làm",
        "concerning what ought to be valued or done",
        "规范性的",
      ],
      [
        "signatory",
        "người ký",
        "a person who signs a shared document",
        "签署人",
      ],
      ["allocation", "phân bổ", "distribution of a limited resource", "分配"],
      [
        "predictable access",
        "cơ hội dùng dự đoán được",
        "reliable opportunities to use a service",
        "可预测可及机会",
      ],
      [
        "displaced",
        "bị dời hoặc thay thế",
        "moved out of a previously available slot",
        "被挤出的",
      ],
      [
        "accountable",
        "chịu giải trình",
        "open to examination and responsibility for reasons",
        "可问责的",
      ],
      [
        "continuity",
        "sự tiếp tục ổn định",
        "maintenance of an existing arrangement",
        "连续性",
      ],
      [
        "unmet request",
        "yêu cầu chưa đáp ứng",
        "a stated need without provision",
        "未满足请求",
      ],
      ["turnout", "số người thực dự", "attendance at an activity", "到场情况"],
      [
        "insincere",
        "không chân thành",
        "not reflecting a genuine stated intention",
        "不真诚的",
      ],
      [
        "neutral",
        "được coi không thiên giá trị",
        "presented as free from preference or priority",
        "中立的",
      ],
      ["trade-off", "đánh đổi", "a gain requiring a cost elsewhere", "取舍"],
    ],
    questions: [
      c(
        "What does Source A directly establish?",
        [
          "The distribution of recorded bookings",
          "Every resident's preference",
          "Seventy different people using the room",
          "That quiet study has no value",
        ],
        0,
        "Bookings are events, not a complete resident preference survey.",
      ),
      c(
        "What does the signed letter establish?",
        [
          "Twelve signatories have expressed a need",
          "All residents reject social activities",
          "Exactly twelve people lack access",
          "The whole neighbourhood has been sampled",
        ],
        0,
        "The letter does not quantify all other people sharing the need.",
      ),
      c(
        "Which statement is a value judgment rather than merely an observation?",
        [
          "Predictable access should receive some priority",
          "Seventy bookings concerned social activities",
          "The room opens six evenings",
          "Twelve people signed a letter",
        ],
        0,
        "Should states a normative priority that needs justification.",
      ),
      {
        ...c(
          "Listen to the proposal. How long is the trial?",
          ["Four weeks", "Two evenings in total", "Six months", "One year"],
          0,
          "The coordinator proposes a four-week review period.",
        ),
        skill: "listening",
      },
      c(
        "How many evenings remain flexible each week in the proposal?",
        ["Four", "Two", "Six", "None"],
        0,
        "Two of six are quiet and four continue flexibly.",
      ),
      c(
        "What cost must be made explicit?",
        [
          "Existing groups may need to change scheduled use",
          "No group can be affected",
          "All activities must be cancelled",
          "The letter guarantees free room expansion",
        ],
        0,
        "The proposal may displace real bookings; the cost cannot be erased rhetorically.",
      ),
      c(
        "How should low early turnout be interpreted?",
        [
          "Investigate notice and access before drawing a conclusion",
          "It proves the signatories were insincere",
          "It proves the trial worked",
          "It establishes everyone's preferences",
        ],
        0,
        "Low use prompts investigation rather than an automatic judgment of motive.",
      ),
      t(
        "Complete with the exact source word: a defensible recommendation states its evidence and its ___ separately.",
        "values",
        "Values explains the priority connecting observations to a recommendation.",
      ),
    ],
    write: [
      "sentence",
      "The recommendation combines observed demand with an explicit access priority.",
    ],
    sound: [
      "Our recommendation reflects a value as well as an observation.",
      [
        "ˈaʊər",
        "ˌrɛkəmɛnˈdeɪʃən",
        "rɪˈflɛkts",
        "ə",
        "ˈvælju",
        "æz",
        "wɛl",
        "æz",
        "ən",
        "ˌɑbzərˈveɪʃən",
      ],
      [
        "Nhấn value và observation ngang rõ để không trình lựa chọn giá trị như sự thật tự chọn.",
        "Give value and observation clear prominence rather than presenting the priority as an automatic fact.",
        "清楚突出value、observation，不把价值优先说成事实自动决定。",
      ],
    ],
    speak: [
      [
        "Đề xuất thử hai tối yên tĩnh, nêu giá trị, chứng cứ, chi phí và cách đánh giá.",
        "Recommend the two-quiet-evening trial with its values, evidence, costs and review.",
        "建议两晚安静试行，说明价值、证据、成本与复核。",
      ],
      "I support a four-week trial of two published quiet evenings and four flexible evenings because predictable access is a need the current arrangement may not serve well. The booking report shows substantial social use, while the letter records a stated quiet-study need. Neither gives a complete count of residents or decides the priority automatically. My recommendation therefore includes a value judgment: a broader range of usable opportunities deserves some protected time. Social activities remain valuable, and existing groups may have to adjust real bookings, so their conflicts should be discussed. During the trial we should monitor actual use, unmet requests and clarity of the schedule. After four weeks we should review the balance without treating either low initial turnout or expressions of interest as decisive alone.",
    ],
    extraWriting: {
      prompt: [
        "Viết khuyến nghị 160–240 từ, tách chứng cứ và giá trị, công nhận chi phí cho nhóm cũ.",
        "Write a 160–240-word recommendation separating evidence from values and acknowledging displaced use.",
        "写160至240词建议，区分证据与价值并承认被替代使用的成本。",
      ],
      model:
        "I recommend a four-week trial with two published quiet evenings and four evenings under the current flexible system. Source A shows that social activities account for seventy of one hundred bookings; Source B records twelve residents requesting predictable quiet study. These figures use different units and do not provide a complete measure of individual preferences. The recommendation therefore rests partly on an explicit value: the centre should offer usable opportunities to needs not well served by its existing arrangement. This does not make social activity unimportant or the trial costless. Current groups may lose preferred slots, so the centre should identify affected bookings, publish proposed dates and provide a way to discuss conflicts. During the trial it should record actual use, unmet requests and whether the schedule is understandable. Low early turnout should lead to questions about notice and access before judgments about sincerity. Expressions of interest alone would also be insufficient proof of success. After four weeks the centre should review the evidence and the balance of priorities, explaining any changes rather than describing its original choice as neutral or inevitable.",
      limits: [160, 240],
      rubric,
    },
    review: [
      "Kể riêng một quan sát, một giá trị ưu tiên và một chi phí không được bỏ qua.",
      "Recall one observation, one priority value and one cost that must remain visible.",
      "分别回想一项观察、一个优先价值与一项不可掩盖成本。",
    ],
  },
  {
    title: [
      "Phản biện mà giữ lý do mạnh của đối phương",
      "Counterargument with a defensible concession",
      "保留对方有力理由的反驳",
    ],
    primarySkill: "listening",
    text: `A fictional evening seminar is reviewing a proposal to stop admitting participants ten minutes after the start. Source A is the facilitator's argument. Several presentations require uninterrupted attention, and repeated arrivals have caused speakers to pause while people find seats. A published cutoff would make expectations clear and protect the time of those who arrive promptly. The facilitator does not claim that every late arrival is careless; her concern is the effect on the session, whatever the cause.

Source B is a learner's response. The learner travels after an evening shift and sometimes relies on a bus connection that arrives later than scheduled. Missing ten minutes already limits participation; losing the entire seminar adds a much larger cost. The learner asks whether a rule intended to reduce interruption could allow discreet entry at a planned pause instead. This account identifies a possible access problem, but it does not establish how often delays occur across the whole group.

An effective counterargument should first represent the facilitator's case accurately. Replacing it with she wants to punish workers would invent a motive and avoid the real issue of interrupted attention. Acknowledging that presentations need protection is a meaningful concession, not surrender. The response can then question whether complete exclusion after ten minutes is the least disruptive feasible way to achieve that purpose.

The learner proposes a limited alternative. A small number of seats near the entrance could be kept available until the first scheduled pause, provided the room layout allows access without crossing the presentation area. Late arrivals would wait outside until that pause and enter together with assistance from a volunteer. Anyone arriving after the pause would use the existing catch-up material and ask about a later session. The alternative preserves a boundary; it does not promise entry at any moment regardless of the effect on others.

The facilitator raises a practical objection: the seminar cannot assume that an additional volunteer is always available. The learner accepts that point and suggests testing the arrangement on two evenings when support is already scheduled. If it still creates repeated disturbance or demands unavailable staffing, the centre should revise it rather than insist that an inclusive intention proves a workable result. The trial would record interruptions and missed participation without turning either measure into the whole definition of success.

A balanced response therefore concedes the legitimate aim, challenges the proposed means and offers a conditional alternative that can be examined. It should also state what evidence could change the writer's recommendation. Fair treatment of an opposing case makes disagreement more exact: the question becomes how to protect attention and access together, not which group deserves to have its concerns ignored.`,
    vi: "Hội thảo tối giả định xem đề xuất ngừng nhận người sau mười phút. Nguồn A của điều phối viên nói bài trình bày cần tập trung, người vào liên tục khiến diễn giả dừng đợi tìm chỗ; hạn công khai làm kỳ vọng rõ và bảo vệ người đúng giờ. Bà không bảo mọi người trễ đều cẩu thả, chỉ lo tác động bất kể nguyên nhân. Nguồn B là người học đi sau ca tối, đôi lúc chuyến nối xe muộn: mất mười phút đã thiệt, mất cả buổi thiệt lớn hơn. Họ hỏi có thể vào kín đáo ở chỗ nghỉ định trước không; đây là vấn đề tiếp cận khả dĩ, chưa đo tần suất cả nhóm. Phản biện tốt phải nêu đúng lý mạnh của A; đổi thành bà muốn phạt người đi làm là bịa động cơ và né gián đoạn thật. Công nhận cần bảo vệ bài là nhượng bộ có ý nghĩa, không là đầu hàng; rồi hỏi loại cả buổi có phải cách khả thi ít gián đoạn nhất. Phương án là để vài ghế gần cửa đến chỗ nghỉ đầu, với điều kiện phòng cho đi mà không cắt ngang khu trình bày. Người trễ chờ ngoài rồi vào cùng với tình nguyện viên; đến sau chỗ nghỉ thì dùng tài liệu bù hiện có và hỏi buổi sau. Đó vẫn có ranh giới, không hứa vào mọi lúc bất kể ảnh hưởng. Điều phối viên phản đối không luôn có thêm người hỗ trợ. Người học chấp nhận, đề nghị thử hai tối đã có hỗ trợ. Nếu vẫn nhiễu hoặc cần nhân sự không có thì sửa, không lấy ý định bao trùm làm bằng chứng vận hành được. Ghi cả gián đoạn lẫn người mất cơ hội, không để một số đo định nghĩa toàn thành công. Đáp cân bằng công nhận mục đích, hỏi lại phương tiện và đưa lựa chọn có điều kiện kiểm được, nêu chứng cứ nào làm đổi đề nghị. Đối xử công bằng quan điểm ngược làm tranh luận chính xác: bảo vệ tập trung lẫn tiếp cận, không chọn nhóm bị bỏ qua.",
    zh: "虚构晚间研讨会讨论开场十分钟后不再入场。来源A中主持人说报告需连续注意，反复有人入座迫使讲者停顿，公开截止让预期清楚并保护准时者；她未称迟到者都粗心，而关注不论原因的影响。来源B学员晚班后搭接驳公交，有时班次延误，少听十分钟已有限制，整场拒入代价更大，询问能否在计划停顿时安静进入。这指出可能的可及问题，却未测全组延迟频率。有效反驳应准确代表A，把她说成要惩罚工人会编造动机并回避干扰。承认报告需保护是实质让步而非投降，再问十分钟后完全排除是否为最少干扰且可行手段。学员建议入口附近少数座位留至首次休息，条件是布局允许不穿过报告区；迟到者外等，休息时由志愿者协助一同入内，休息后才到者使用现有补学资料并问下次，不承诺随时无条件入场。主持人指出不能假设总有额外志愿者，学员接受并建议只在已有支持的两个晚上试。若仍反复扰动或需不可用人力，应修订，而非以包容意图证明可行。试点同时记干扰与失去参与，不把一指标当全部成功。平衡回应承认正当目标、质疑手段并提可检验的条件替代，也说清何种证据会改变建议。公允对待反方让问题更精确：怎样兼顾注意与可及，而非哪群人的关切该被忽略。",
    objectives: [
      [
        "Trình bày lý do mạnh nhất của đối phương mà không gán động cơ.",
        "Represent the opposing case strongly without inventing motives.",
        "准确陈述反方有力理由，不编造动机。",
      ],
      [
        "Nhượng bộ mục đích, phản biện cách làm và nêu phép thử làm đổi ý.",
        "Concede an aim, challenge the means and state a test that could change the recommendation.",
        "承认目标、质疑手段并说明可改变建议的检验。",
      ],
    ],
    points: [
      p(
        ["Concession có nội dung", "A substantive concession", "有实质的让步"],
        [
          "Công nhận gián đoạn là vấn đề thật trước khi phản đối loại cả buổi. Không dùng although chỉ làm phép rồi bỏ qua chi phí đã nhận.",
          "Acknowledge interruption as a real problem before challenging total exclusion. Do not use although ceremonially and then ignore the conceded cost.",
          "先承认干扰真实，再质疑整场拒入；不用although敷衍后忽视已承认代价。",
        ],
        [
          [
            "Although attention needs protection, complete exclusion may not be the only workable means.",
            "Dù cần bảo vệ tập trung, loại cả buổi có thể không là cách khả thi duy nhất.",
            "虽需保护注意，整场排除未必是唯一可行手段。",
          ],
          [
            "That concern remains part of my proposal.",
            "Mối lo đó vẫn là phần của phương án tôi.",
            "该关切仍是我方案的一部分。",
          ],
        ],
      ),
      p(
        ["Phản biện phương tiện", "Challenge the means", "质疑手段"],
        [
          "Mục đích hợp lý không tự chứng minh mọi cách làm. Nêu phương án giữ mục đích và điều kiện khả thi, thay vì chỉ nói quy tắc không công bằng.",
          "A legitimate aim does not establish every proposed means. Offer an alternative preserving the aim and feasibility conditions rather than only calling the rule unfair.",
          "正当目的不证明任何手段都好，应提出保留目标及可行条件的替代，而非只称不公。",
        ],
        [
          [
            "A planned pause could protect attention while allowing limited entry.",
            "Chỗ nghỉ định trước có thể bảo vệ tập trung và cho vào giới hạn.",
            "计划停顿可保护注意，同时允许有限入场。",
          ],
          [
            "The layout and available support must make that feasible.",
            "Bố trí và hỗ trợ sẵn có phải cho cách đó làm được.",
            "布局与可用支持须使之可行。",
          ],
        ],
      ),
      p(
        [
          "Nhượng bộ có thể sửa phương án",
          "Concession can revise the proposal",
          "让步可推动修订",
        ],
        [
          "Khi thiếu tình nguyện viên là phản đối đúng, giới hạn thử vào tối có hỗ trợ. Nêu kết quả xấu nào sẽ làm sửa đề xuất.",
          "If staffing is a valid objection, limit the trial to evenings with support. State what adverse result would lead to revision.",
          "人手反对有据时，把试行限于有支持的晚上，说明何种不利结果将促使修订。",
        ],
        [
          [
            "If interruptions persist, we should revise the arrangement.",
            "Nếu vẫn gián đoạn, nên sửa cách làm.",
            "若干扰持续，应修改安排。",
          ],
          [
            "An inclusive intention does not establish a workable result.",
            "Ý định bao trùm không chứng minh vận hành hiệu quả.",
            "包容意图不证明结果可行。",
          ],
        ],
      ),
    ],
    vocabulary: [
      [
        "concession",
        "nhượng bộ có căn cứ",
        "acknowledging a valid part of another position",
        "有据让步",
      ],
      [
        "counterargument",
        "phản biện",
        "a reasoned challenge to an argument",
        "反驳",
      ],
      [
        "means",
        "phương tiện thực hiện",
        "the method used to pursue an aim",
        "手段",
      ],
      [
        "legitimate",
        "chính đáng",
        "supported by a reasonable purpose",
        "正当的",
      ],
      [
        "discreet",
        "kín đáo, ít gây chú ý",
        "avoiding unnecessary disturbance or attention",
        "谨慎不扰的",
      ],
      [
        "cutoff",
        "mốc ngừng nhận",
        "a defined boundary for admission or action",
        "截止点",
      ],
      ["promptly", "đúng giờ, nhanh chóng", "without delay", "及时地"],
      ["regardless of", "bất kể", "without making something depend on", "不论"],
      [
        "workable",
        "vận hành được",
        "practical under the actual conditions",
        "可行的",
      ],
      ["adverse", "bất lợi", "unfavourable for a proposed outcome", "不利的"],
      [
        "surrender",
        "đầu hàng lập trường",
        "abandoning one's position entirely",
        "放弃立场",
      ],
      [
        "disturbance",
        "sự gián đoạn",
        "an interruption to an ongoing activity",
        "扰动",
      ],
    ],
    questions: [
      c(
        "What is the facilitator's stated concern?",
        [
          "The interruption caused by repeated arrivals",
          "Punishing all workers",
          "Proving every late person careless",
          "Removing every access option",
        ],
        0,
        "Her argument concerns effects on attention, not an asserted motive of every participant.",
      ),
      c(
        "What limitation applies to the learner's account?",
        [
          "It does not measure delay frequency across the whole group",
          "It proves nobody can arrive on time",
          "It establishes that all transport is late",
          "It eliminates the interruption concern",
        ],
        0,
        "A specific access experience is relevant without becoming a population estimate.",
      ),
      c(
        "Which is a meaningful concession?",
        [
          "Accepting that presentations need uninterrupted attention",
          "Pretending the facilitator dislikes learners",
          "Saying all rules are useless",
          "Promising entry at every moment",
        ],
        0,
        "The alternative retains attention as a legitimate aim.",
      ),
      {
        ...c(
          "Listen to the alternative. When would waiting late arrivals enter?",
          [
            "At the first scheduled pause",
            "Immediately whenever they arrive",
            "Only after the whole seminar ends",
            "At an unspecified random time",
          ],
          0,
          "The planned pause limits interruption and keeps a boundary.",
        ),
        skill: "listening",
      },
      c(
        "Which practical objection changes the proposed trial?",
        [
          "Additional volunteer support is not always available",
          "The room is open every hour",
          "The learner refuses all limits",
          "The facilitator has confirmed no interruptions",
        ],
        0,
        "The learner limits testing to two already-supported evenings.",
      ),
      c(
        "What should happen if the trial still causes repeated disturbance?",
        [
          "Revise the arrangement",
          "Claim that good intentions prove success",
          "Ignore those already present",
          "Invent a transport statistic",
        ],
        0,
        "The proposal states evidence that could change the recommendation.",
      ),
      c(
        "What structure best describes the response?",
        [
          "Concede the aim, challenge the means, offer a conditional alternative",
          "Attack motive, reject every concern, promise anything",
          "Repeat only one person's experience as proof",
          "Avoid proposing any test",
        ],
        0,
        "The concluding paragraph identifies this argument structure.",
      ),
      t(
        "Complete with the exact source word: acknowledging attention needs is a meaningful ___, not surrender.",
        "concession",
        "Concession recognizes a valid point while preserving room to challenge the means.",
      ),
    ],
    write: [
      "sentence",
      "I accept the aim while questioning whether exclusion is the best means.",
    ],
    sound: [
      "I accept the concern, while questioning the proposed means.",
      [
        "aɪ",
        "əkˈsɛpt",
        "ðə",
        "kənˈsɜrn",
        "waɪl",
        "ˈkwɛstʃənɪŋ",
        "ðə",
        "prəˈpoʊzd",
        "minz",
      ],
      [
        "Nhấn accept và questioning, ngắt ở dấu phẩy để nhượng bộ và phản biện cùng rõ.",
        "Stress accept and questioning, with a comma pause, so concession and challenge are both clear.",
        "重读accept、questioning，逗号停顿，使让步与质疑都明确。",
      ],
    ],
    speak: [
      [
        "Phản biện quy tắc mười phút, công nhận tập trung và nêu điều kiện thử thay thế.",
        "Challenge the ten-minute rule while conceding attention needs and setting a conditional alternative.",
        "反驳十分钟规则，同时承认注意需求并设条件替代。",
      ],
      "I accept that repeated arrivals interrupt presentations and that participants deserve a predictable rule. My concern is whether losing the whole seminar after ten minutes is the only workable way to protect attention. I suggest limited entry at the first scheduled pause, using seats near the entrance if the layout permits it. Late arrivals would wait until that point, rather than entering at any moment. I also accept that additional volunteer support cannot be assumed. We could test the arrangement on two evenings when support is already scheduled, recording both interruptions and missed participation. If disturbance persists or the staffing requirement proves unrealistic, I would revise the proposal. The purpose is to protect attention and access together, not dismiss either concern.",
    ],
    extraWriting: {
      prompt: [
        "Viết phản biện 160–240 từ, nhượng bộ điểm mạnh, đề xuất điều kiện và nêu chứng cứ làm đổi ý.",
        "Write a 160–240-word counterargument with a substantive concession, conditional alternative and evidence that could change your view.",
        "写160至240词反驳，实质让步、提出条件替代并说明何种证据可改变立场。",
      ],
      model:
        "The facilitator is right to protect uninterrupted attention. Repeated arrivals can make speakers pause and reduce the value of a seminar for people who arrive promptly. However, excluding everyone who misses the first ten minutes may impose a much greater participation cost than necessary, particularly when an evening worker's connection is delayed. This experience does not establish how often the problem occurs, but it identifies an access issue worth testing. I propose limited entry at the first scheduled pause, with a small number of entrance-side seats where the layout permits discreet access. Those arriving would wait until that pause, while later arrivals would use existing catch-up material and ask about another session. I accept the objection that extra volunteer support is not always available. The trial should therefore begin on two already-supported evenings, recording interruptions and missed participation together. If disturbance persists or the support requirement is not feasible, the arrangement should be revised. This alternative retains a boundary and the original aim of protecting attention while examining whether total exclusion is necessary.",
      limits: [160, 240],
      rubric,
    },
    review: [
      "Nhớ điểm đã nhượng bộ phải còn ảnh hưởng đến phương án cuối, không chỉ là câu mở đầu lịch sự.",
      "Recall that the conceded point must still shape the final alternative, not merely decorate the opening.",
      "回想让步内容须继续塑造最终方案，而非只装饰开头。",
    ],
  },
  {
    title: [
      "Chỉnh bài giới thiệu bằng chứng cụ thể",
      "Editing a personal statement with specific evidence",
      "用具体证据修改个人陈述",
    ],
    text: `Mina is applying to a fictional course in learning support and has drafted a personal statement. Her opening says that she single-handedly transformed a community programme and inspired every participant. The sentence sounds confident, but the course asks applicants to explain one contribution, what they learned and why further study is relevant. An editor therefore compares Mina's draft with the activity notes she has supplied rather than simply replacing ordinary words with impressive synonyms.

The notes describe a six-week language-practice group run by a small volunteer team. Mina attended all six sessions and co-facilitated two. She helped rewrite one registration sheet in clearer language and drafted bilingual instructions that another volunteer checked before use. One learner later told her that the revised sheet was easier to understand. The notes do not record a measured increase in participation, an independent evaluation or responsibility for the entire programme.

These facts offer a stronger basis for a statement than the original grand claim, provided the revision preserves their scale. Co-facilitated credits a shared role; led the programme would suggest a different level of responsibility. A learner's comment can illustrate an experience without becoming evidence that every participant benefited. Mina can describe her contribution positively without erasing the team or inventing an impact figure.

The editor also asks what Mina learned from the work. Mina explains that a sentence she considered simple was unclear to a new participant. Revising it with another volunteer made her notice the difference between familiar vocabulary and a clear sequence of actions. She now wants to learn how to check explanations systematically instead of relying only on her own sense of clarity. This reflection links the example to the course more effectively than a general claim to have always been passionate about education.

In the revised structure, one paragraph describes the context and contribution, another examines the difficulty and learning, and a final sentence identifies a relevant question for further study. Transitions make those relationships explicit. They should not merely add however or therefore where no real contrast or inference exists. The register can be professional and personal at the same time; Mina does not need to remove her own voice to sound credible.

The editor's role is to help the applicant select, organize and phrase authentic material, not manufacture a more successful biography. A polished sentence that enlarges the role or the evidence may be less accurate than a modest first draft. Effective revision makes a supported contribution visible, gives others appropriate credit and explains why the experience creates a specific need for further learning. Confidence comes from the account's precision, not from claiming that uncertainty and collaboration never existed.`,
    vi: "Mina xin vào khóa hỗ trợ học tập giả định. Mở bài cô nói một mình biến đổi chương trình cộng đồng và truyền cảm hứng mọi người, nhưng đề yêu cầu một đóng góp, điều học được, lý do học tiếp. Biên tập viên đối chiếu ghi chú hoạt động thay vì chỉ thay từ hoành tráng. Ghi chú là nhóm luyện ngôn ngữ sáu tuần do nhóm tình nguyện vận hành: Mina dự đủ sáu, cùng điều phối hai, giúp sửa một phiếu đăng ký rõ hơn, soạn hướng dẫn song ngữ được người khác kiểm trước dùng. Một học viên sau đó nói phiếu dễ hiểu hơn; không có đo tăng tham gia, đánh giá độc lập hay trách nhiệm toàn chương trình. Các dữ kiện đủ mạnh nếu giữ đúng quy mô: co-facilitated ghi nhận vai chung, led the programme sẽ khác. Bình luận một người minh họa trải nghiệm chứ không là mọi người hưởng lợi. Mina có thể tích cực mà giữ công đội và không bịa chỉ số. Hỏi học được gì, cô kể câu tưởng đơn giản lại khó hiểu với người mới; sửa cùng bạn giúp nhận ra từ quen chưa đủ, còn thứ tự hành động. Cô muốn học kiểm giải thích có hệ thống thay vì chỉ tự cảm thấy rõ. Suy ngẫm nối ví dụ với khóa tốt hơn tự nhận luôn đam mê giáo dục. Bản sửa có đoạn bối cảnh và đóng góp, đoạn khó khăn và bài học, câu cuối về câu hỏi muốn nghiên cứu; từ nối cần có quan hệ thật, không gắn however/therefore vô cớ. Văn phong chuyên nghiệp vẫn cá nhân, không cần xóa giọng riêng. Người biên tập giúp chọn, tổ chức, diễn đạt chất liệu thật, không chế tiểu sử thành công hơn. Câu bóng bẩy mà phóng vai hay bằng chứng có thể kém đúng hơn bản thô khiêm tốn. Sửa tốt làm đóng góp có căn cứ nổi rõ, ghi công người khác, giải thích vì sao trải nghiệm tạo nhu cầu học tiếp cụ thể. Tự tin đến từ chính xác, không từ giả chưa từng bất định hay hợp tác.",
    zh: "米娜申请虚构学习支持课程，个人陈述开头称独力改变社区项目并鼓舞每位参与者。但申请要求一项贡献、所学及继续学习的理由，编辑因而核对她提供的活动笔记，而非只换华丽同义词。笔记记载小志愿队运行六周语言练习组，米娜全勤六次、共同主持两次，帮助改写一张报名表，并起草经另一志愿者核查的双语说明。一名学员后来称新版更易懂，没有参与增长测量、独立评估或统筹整个项目的记录。这些事实可更有力，但须保留规模：co-facilitated承认共享角色，led the programme暗示不同责任；一人评论可举体验，不证明人人受益。她可积极述贡献而不抹团队或编影响数。编辑问所学，米娜说自己认为简单的句子却让新成员困惑，与同伴修改后认识到熟词不等于行动顺序清楚，希望学习系统核查解释而非只靠自己感受。这比一直热爱教育的泛泛陈述更能连接课程。新版一段写背景贡献，一段写困难所学，末句明确继续学习的问题，连接词应反映真实对比或推论，不能随意加however、therefore；专业仍可有个人声音。编辑应帮助选择组织真实材料，而非制造更成功履历。夸大角色证据的流畅句可能比朴素初稿更不准确。有效修改凸显有据贡献、适当归功他人，并解释经历为何产生具体学习需要；信心来自精确，而非假装从无不确定或协作。",
    objectives: [
      [
        "Chỉnh văn phong mà không phóng đại vai trò hoặc tác động.",
        "Edit register without enlarging responsibility or impact.",
        "改语域而不夸大责任或影响。",
      ],
      [
        "Nối đóng góp, suy ngẫm và mục tiêu học bằng quan hệ ý thật.",
        "Link contribution, reflection and study goals through real relationships.",
        "以真实关系连接贡献、反思与学习目标。",
      ],
    ],
    points: [
      p(
        ["Động từ giữ đúng vai", "Verbs preserve the role", "动词保留角色"],
        [
          "Co-facilitated giữ công chung, helped rewrite chỉ phần đóng góp cụ thể. Không đổi thành transformed hoặc led nếu hồ sơ không có.",
          "Co-facilitated preserves shared responsibility; helped rewrite specifies a contribution. Do not replace these with transformed or led without evidence.",
          "Co-facilitated保留共同责任，helped rewrite明确贡献，无证据不改为transformed、led。",
        ],
        [
          [
            "I co-facilitated two of the six sessions.",
            "Tôi cùng điều phối hai trong sáu buổi.",
            "我共同主持六次中的两次。",
          ],
          [
            "Another volunteer checked the instructions before use.",
            "Một tình nguyện viên khác kiểm hướng dẫn trước khi dùng.",
            "另一志愿者使用前核查了说明。",
          ],
        ],
      ),
      p(
        [
          "Suy ngẫm cần một chỗ khó",
          "Reflection needs a specific difficulty",
          "反思需要具体困难",
        ],
        [
          "Nêu giả định ban đầu, điểm không rõ và cách đổi hiểu. Một câu hỏi muốn học tiếp cụ thể thuyết phục hơn đam mê chung không ví dụ.",
          "Name an initial assumption, a difficulty and a changed understanding. A specific study question is more informative than unsupported general enthusiasm.",
          "说最初假设、具体困难与理解变化，明确学习问题比无例证热情更有信息。",
        ],
        [
          [
            "I learned that familiar words do not guarantee a clear sequence.",
            "Tôi học rằng từ quen không bảo đảm thứ tự rõ.",
            "我认识到熟词不保证步骤清楚。",
          ],
          [
            "I want to learn how to check explanations systematically.",
            "Tôi muốn học kiểm giải thích có hệ thống.",
            "我希望学习系统核查解释。",
          ],
        ],
      ),
      p(
        [
          "Từ nối theo logic thật",
          "Transitions follow actual logic",
          "连接词服从实际逻辑",
        ],
        [
          "Therefore cần suy ra được, however cần tương phản thật. Chuyên nghiệp không đồng nghĩa nhồi từ nối hay xóa người viết.",
          "Therefore requires an inference and however a genuine contrast. Professional writing need not accumulate connectors or erase the applicant's voice.",
          "Therefore须有推论，however须有真对比，专业写作不必堆连接词或抹个人声音。",
        ],
        [
          [
            "That difficulty led me to a specific question for further study.",
            "Khó khăn ấy dẫn tôi đến câu hỏi học tiếp cụ thể.",
            "该困难使我形成继续学习的具体问题。",
          ],
          [
            "A polished claim still needs accurate support.",
            "Nhận định bóng bẩy vẫn cần căn cứ đúng.",
            "流畅主张仍需准确支持。",
          ],
        ],
      ),
    ],
    vocabulary: [
      [
        "personal statement",
        "bài giới thiệu mục tiêu cá nhân",
        "an applicant's account of experience and study purpose",
        "个人陈述",
      ],
      [
        "co-facilitate",
        "cùng điều phối",
        "help lead an activity with another person",
        "共同主持",
      ],
      [
        "authentic",
        "đúng trải nghiệm thật",
        "grounded in the applicant's actual material",
        "真实的",
      ],
      [
        "reflection",
        "suy ngẫm",
        "an examination of what an experience taught",
        "反思",
      ],
      [
        "biography",
        "tiểu sử",
        "an account of a person's life and roles",
        "生平",
      ],
      [
        "contribution",
        "đóng góp",
        "a specific part added to shared work",
        "贡献",
      ],
      [
        "credit",
        "sự ghi công",
        "recognition of responsibility or assistance",
        "功劳认可",
      ],
      [
        "cohesion",
        "liên kết ý",
        "connections making a text hold together",
        "衔接",
      ],
      [
        "transition",
        "cách nối ý",
        "a phrase showing the relationship between ideas",
        "过渡",
      ],
      [
        "enlarge",
        "phóng đại phạm vi",
        "make a claim greater than its support",
        "夸大",
      ],
      [
        "credible",
        "có cơ sở đáng tin",
        "supported sufficiently to be believable",
        "可信的",
      ],
      [
        "precision",
        "sự chính xác cụ thể",
        "exactness about scope and detail",
        "精确性",
      ],
    ],
    questions: [
      c(
        "What role is supported by Mina's notes?",
        [
          "Co-facilitating two of six sessions",
          "Leading the whole programme alone",
          "Independently evaluating all outcomes",
          "Designing every course material",
        ],
        0,
        "The notes specify a shared role in two sessions.",
      ),
      c(
        "What impact evidence is actually reported?",
        [
          "One learner found the revised sheet clearer",
          "Every participant improved",
          "A measured participation increase",
          "An independent programme evaluation",
        ],
        0,
        "The comment is useful but limited to one learner's reported experience.",
      ),
      c(
        "Why is the original opening problematic?",
        [
          "It enlarges responsibility and benefit beyond the notes",
          "It is too modest about every recorded fact",
          "It has no confident tone",
          "It uses a first-person pronoun",
        ],
        0,
        "Single-handedly and every participant overstate the evidence.",
      ),
      {
        ...c(
          "Listen to the editing discussion. Who checked the bilingual instructions?",
          [
            "Another volunteer",
            "An independent national examiner",
            "Every applicant",
            "No one before use",
          ],
          0,
          "The notes explicitly credit another volunteer's check.",
        ),
        skill: "listening",
      },
      c(
        "What did Mina learn from the unclear sentence?",
        [
          "Familiar vocabulary does not ensure a clear action sequence",
          "Every short sentence is automatically clear",
          "Learners should not ask questions",
          "Collaboration removes personal contribution",
        ],
        0,
        "Her reflection connects a concrete difficulty to a future study question.",
      ),
      c(
        "What should determine the use of therefore or however?",
        [
          "A real inference or contrast between the ideas",
          "A desire to use as many connectors as possible",
          "The need to remove personal voice",
          "Whether the sentence looks longer",
        ],
        0,
        "Transitions should express relationships that the content actually supports.",
      ),
      c(
        "What is the editor's appropriate role?",
        [
          "Organize authentic material without manufacturing achievements",
          "Invent a more successful biography",
          "Remove all evidence and keep adjectives",
          "Claim shared work was done alone",
        ],
        0,
        "The final paragraph defines accurate revision as selection and reformulation, not invention.",
      ),
      t(
        "Complete with the exact source word: confidence comes from the account's ___.",
        "precision",
        "Precision means the scope and detail support the applicant's confidence.",
      ),
    ],
    write: [
      "sentence",
      "I co-facilitated two sessions and learned to check my explanations.",
    ],
    sound: [
      "Specific evidence makes the contribution credible.",
      ["spəˈsɪfɪk", "ˈɛvɪdəns", "meɪks", "ðə", "ˌkɑntrɪˈbjuʃən", "ˈkrɛdəbəl"],
      [
        "Nhấn specific và credible; chia cụm để tránh nuốt âm dài contribution.",
        "Stress specific and credible, grouping the sentence without swallowing contribution.",
        "重读specific、credible，分组读清长词contribution。",
      ],
    ],
    speak: [
      [
        "Đóng vai Mina giới thiệu đóng góp thật và câu hỏi muốn học, giữ ghi công cộng tác.",
        "As Mina, describe the supported contribution and study question while crediting collaboration.",
        "扮演米娜，说明有据贡献与学习问题，并承认协作。",
      ],
      "During a six-week community language group, I attended each session and co-facilitated two with other volunteers. I helped make a registration sheet clearer and drafted bilingual instructions that another volunteer checked before we used them. One learner said the revised sheet was easier to understand, although we did not conduct a formal impact evaluation. The work made me notice that a sentence familiar to me could still leave a new participant unsure about the next action. Revising it collaboratively changed how I think about clarity. I want to study ways of checking explanations systematically rather than relying only on my own judgment. This is a specific learning goal arising from a shared contribution, not a claim that I transformed the programme alone.",
    ],
    extraWriting: {
      prompt: [
        "Viết bài giới thiệu 160–240 từ theo dữ kiện Mina, có đóng góp, khó khăn, suy ngẫm và mục tiêu học.",
        "Write a 160–240-word statement using Mina's notes, with contribution, difficulty, reflection and a study goal.",
        "按米娜笔记写160至240词陈述，含贡献、困难、反思与学习目标。",
      ],
      model:
        "My interest in learning support developed through a six-week community language group. I attended all six sessions and co-facilitated two as part of a small volunteer team. I also helped rewrite a registration sheet and drafted bilingual instructions, which another volunteer checked before use. One learner later described the revised sheet as easier to understand. That response was encouraging, although we did not measure the programme's overall impact. The most useful difficulty was discovering that a sentence I considered simple did not make the next action clear to a new participant. Revising it with another volunteer helped me distinguish familiar vocabulary from a clear sequence of instructions. I now want to learn how to check explanations systematically and adapt them without losing important conditions. This course is relevant because it would let me examine that question more carefully rather than rely only on my own sense of clarity. My contribution was limited and collaborative, but it gave me concrete experience to reflect on and a specific reason for further study.",
      limits: [160, 240],
      rubric,
    },
    review: [
      "Nhớ ví dụ sửa động từ để giữ đúng vai và một suy ngẫm nối được với học tiếp.",
      "Recall a verb edit preserving the actual role and a reflection connecting to further study.",
      "回想保留真实角色的动词修改，以及连接继续学习的反思。",
    ],
  },
  {
    title: [
      "Tổng hợp nguồn thành khuyến nghị kiểm được",
      "From competing sources to a checkable recommendation",
      "从相互竞争的来源形成可检验建议",
    ],
    text: `A fictional neighbourhood tool library is deciding whether to expand a lending pilot. Three documents address the decision from different positions. Source A is the volunteer coordinator's report. Forty households registered and twenty-four borrowed at least once. In a voluntary survey, fifteen of eighteen respondents said that borrowing had allowed them to delay a purchase. The coordinator recommends expansion, arguing that the scheme may help residents use shared equipment rather than buy something needed only occasionally.

Source B is the repair technician's log. Recorded maintenance time rose from fourteen hours in the first month to twenty-two in the second, while loans increased from thirty-two to forty-eight. The technician does not say that sharing is unsuccessful. She asks who will provide the additional repair time if the stock and lending hours expand. Her log covers maintenance work, not all volunteer duties, and does not establish whether the increase came mainly from more loans, ageing equipment or a different mix of tools.

Source C is a letter from residents who work during the current Wednesday afternoon collection period. They support the possibility of borrowing but say that registration alone does not make the service usable for them. They request an alternative collection time. The letter does not measure how many other households face the same barrier, and it does not show that everyone who has not borrowed is dissatisfied. Some registered households may simply not have needed a tool yet.

A draft announcement combines the documents into the claim that the pilot has reduced buying across the neighbourhood and can now expand at little extra cost. Neither part follows. Survey responses describe what a self-selected group says about delayed purchases, not measured buying by all residents. The maintenance log identifies a resource question that cannot be erased by calling volunteers enthusiastic. At the same time, incomplete outcome evidence does not make the borrowers' reported benefit meaningless, and a staffing question does not amount to opposition to sharing.

The manager proposes extending the pilot for six weeks without adding stock immediately. During that period, an alternative collection slot would be tested only if volunteers confirm coverage, while repair capacity and actual use are recorded. Survey invitations would reach borrowers and registered non-borrowers with questions appropriate to their different experiences. The purpose is to examine benefits, access and workload together before deciding the scale of a later expansion.

A reasoned response should attribute each observation, explain where the documents complement or qualify one another and state the conditions attached to the recommendation. It should not manufacture consensus or treat a suggestion as a funded commitment. Supporting a limited extension can be a clear position, provided the writer names what the trial must establish and what result would require a different plan.`,
    vi: "Thư viện dụng cụ khu phố giả định quyết định mở rộng thử nghiệm cho mượn qua ba tài liệu. Nguồn A của điều phối viên: 40 hộ đăng ký, 24 mượn ít nhất một lần; khảo sát tự nguyện có 15 trong 18 người đáp nói mượn giúp hoãn mua. Bà đề nghị mở rộng, cho rằng chia sẻ có thể tránh mua đồ ít dùng. Nguồn B là nhật ký kỹ thuật: giờ bảo trì từ 14 tháng đầu lên 22 tháng sau, lượt mượn từ 32 lên 48. Kỹ thuật viên không nói chia sẻ thất bại mà hỏi ai lo thêm công sửa nếu tăng kho và giờ. Nhật ký chỉ bảo trì, không mọi việc tình nguyện, chưa tách do số lượt, thiết bị cũ hay cơ cấu dụng cụ. Nguồn C của người làm trong giờ nhận chiều thứ tư: ủng hộ mượn nhưng đăng ký chưa làm dịch vụ dùng được, xin giờ khác. Thư chưa đo bao nhiêu hộ khác bị cản, không chứng minh ai chưa mượn đều bất mãn; có thể đơn giản chưa cần. Thông báo nháp gộp thành đã giảm mua toàn khu và mở thêm ít tốn công, cả hai không suy được. Khảo sát kể tự báo nhóm tự chọn về hoãn mua, không đo mọi dân; nhật ký nêu câu hỏi nguồn lực, không xóa bằng khen nhiệt tình. Tuy nhiên chứng cứ chưa đủ không làm lợi ích người mượn báo vô nghĩa, câu hỏi nhân sự cũng không là chống chia sẻ. Quản lý đề nghị gia hạn sáu tuần, chưa thêm kho; thử giờ nhận khác chỉ khi tình nguyện viên xác nhận trực, đồng thời ghi khả năng sửa và dùng thật. Khảo sát mời cả người đã mượn và đăng ký chưa mượn bằng câu phù hợp trải nghiệm; mục đích xét lợi ích, tiếp cận, tải công trước mở quy mô. Đáp có lý cần quy nguồn, giải thích tài liệu bổ sung hay giới hạn nhau, giữ điều kiện khuyến nghị, không bịa đồng thuận hay biến gợi ý thành cam kết có tiền. Ủng hộ gia hạn hẹp vẫn là lập trường rõ nếu nêu cần chứng minh gì và kết quả nào làm đổi kế hoạch.",
    zh: "虚构社区工具借用馆依据三份材料决定是否扩展试点。来源A志愿协调员报告四十户注册、二十四户至少借过一次，自愿调查十八人中十五人称借用让其推迟购买，因此建议扩大，认为共享可减少为偶尔使用而买设备。来源B维修日志显示维护由首月十四小时增至次月二十二，借出由三十二次增至四十八；技术员未说共享失败，而问扩库存与时段后谁承担增加维修。日志只涵维护，不含全部志愿工作，也未分离借量、老化或工具组合影响。来源C为现行周三下午取件时仍在工作的居民来信，支持借用却称注册不等于可用，请求替代时段。它未测其他受阻户数，也不表明所有未借者不满，有些可能暂时不需工具。初稿却称全区购买已减少且扩展几乎无额外成本，两者皆不成立：调查为自选者对推迟购买的自述，不是全居民购买实测；维修日志提出资源问题，不能用志愿热情抹去。但结果证据不完整也不让借用者所报益处无意义，人手疑问并非反对共享。主管建议续六周但暂不加库存，仅在志愿者确认值班时试替代领取时段，同时记录维护能力与实际使用；向已借与注册未借者分别提符合经历的问题，综合检查益处、可及与工作量再定扩展规模。有理回应应归属观察、解释互补和限定关系，保留建议条件，不制造共识或把提议写成已拨款承诺。支持有限延长可很明确，只要说明试点须建立什么证据及何种结果会改变计划。",
    objectives: [
      [
        "Tổng hợp nguồn khác vai trò mà không bịa đồng thuận hoặc đối lập.",
        "Synthesize role-specific sources without inventing consensus or opposition.",
        "综合不同角色来源，不制造共识或对立。",
      ],
      [
        "Đề xuất gia hạn có mục đích đo, điều kiện và tiêu chí đổi kế hoạch.",
        "Recommend an extension with evaluation aims, conditions and revision criteria.",
        "提出含评价目的、条件与修订标准的延期建议。",
      ],
    ],
    points: [
      p(
        [
          "Giữ đơn vị và nguồn",
          "Retain units and attribution",
          "保留单位与来源",
        ],
        [
          "24 hộ đã mượn khác 15 người đáp nói hoãn mua. Không lấy khảo sát tự chọn làm số mua toàn khu đã giảm.",
          "Twenty-four borrowing households differs from fifteen respondents reporting a delayed purchase. A voluntary survey is not a measured neighbourhood buying total.",
          "二十四借用户不同于十五答卷者说推迟购买，自愿调查不是全区购买实测。",
        ],
        [
          [
            "The coordinator reports a benefit among survey respondents.",
            "Điều phối viên báo lợi ích trong người đáp khảo sát.",
            "协调员报告答卷者中的益处。",
          ],
          [
            "That does not quantify purchases avoided across the neighbourhood.",
            "Điều đó chưa lượng hóa mua tránh được toàn khu.",
            "这未量化全区避免购买数。",
          ],
        ],
      ),
      p(
        [
          "Bổ sung khác chống đối",
          "Qualification differs from opposition",
          "限定不同于反对",
        ],
        [
          "Kỹ thuật viên hỏi công sửa không đồng nghĩa phản đối chia sẻ; thư xin giờ khác không phủ nhận dịch vụ. Tổng hợp giữ câu hỏi thật của từng nguồn.",
          "A maintenance question is not rejection of sharing; an access request is not rejection of the service. Preserve each source's actual question.",
          "维修疑问不等于反对共享，时间请求不等于拒绝服务；综合应保留各自实际问题。",
        ],
        [
          [
            "The log qualifies the expansion plan by naming workload.",
            "Nhật ký giới hạn kế hoạch mở rộng bằng tải công.",
            "日志以工作量限定扩展计划。",
          ],
          [
            "The letter supports borrowing while questioning access.",
            "Thư ủng hộ mượn đồng thời hỏi tiếp cận.",
            "来信支持借用同时质疑可及。",
          ],
        ],
      ),
      p(
        [
          "Cam kết thử có phụ thuộc",
          "A conditional trial commitment",
          "有依赖的试点承诺",
        ],
        [
          "Giờ thay thế chỉ thử nếu có người nhận trực, không viết như đã vận hành. Nêu điều phải biết sau sáu tuần và trường hợp cần đổi.",
          "An alternative slot is conditional on confirmed coverage, not already running. State what six weeks should establish and what would change the plan.",
          "替代时段取决于确认值班，非已经运行；说明六周要建立何种证据及何时改计划。",
        ],
        [
          [
            "The slot would be tested only if coverage is confirmed.",
            "Chỉ thử khung giờ nếu xác nhận có người trực.",
            "仅在确认有人值班时测试时段。",
          ],
          [
            "Insufficient repair capacity would require a revised plan.",
            "Khả năng sửa không đủ sẽ cần sửa kế hoạch.",
            "维修能力不足将要求修改计划。",
          ],
        ],
      ),
    ],
    vocabulary: [
      [
        "lending pilot",
        "thử nghiệm cho mượn",
        "a limited trial of a borrowing service",
        "借用试点",
      ],
      [
        "stock",
        "kho dụng cụ sẵn có",
        "the equipment held by the service",
        "库存",
      ],
      ["maintenance", "bảo trì", "work keeping equipment usable", "维护"],
      [
        "coverage",
        "người nhận trực đủ",
        "confirmed staffing for a period",
        "值班覆盖",
      ],
      [
        "respondent",
        "người đáp khảo sát",
        "a person answering a survey",
        "答卷者",
      ],
      [
        "self-reported",
        "tự báo",
        "described by participants rather than independently observed",
        "自述的",
      ],
      [
        "expansion",
        "mở rộng",
        "an increase in service scale or provision",
        "扩展",
      ],
      ["complement", "bổ sung nhau", "add a different useful aspect", "互补"],
      [
        "qualify",
        "giới hạn nhận định",
        "attach a relevant condition or restriction",
        "限定",
      ],
      [
        "consensus",
        "đồng thuận",
        "shared agreement among the relevant people",
        "共识",
      ],
      [
        "capacity",
        "năng lực đáp ứng",
        "the amount of work a service can support",
        "承载能力",
      ],
      [
        "extension",
        "gia hạn",
        "a continuation for an additional period",
        "延长",
      ],
    ],
    questions: [
      c(
        "What does Source A report about actual borrowing?",
        [
          "Twenty-four households borrowed at least once",
          "Forty households all borrowed weekly",
          "Fifteen households never bought tools",
          "Eighteen households completed every loan",
        ],
        0,
        "Registration and use are distinct; twenty-four used the service at least once.",
      ),
      c(
        "What does the survey establish?",
        [
          "Fifteen of eighteen respondents reported delaying a purchase",
          "All neighbourhood buying fell by a measured amount",
          "Every registered household answered",
          "Buying stopped entirely",
        ],
        0,
        "The claim is self-reported and confined to voluntary respondents.",
      ),
      c(
        "What is Source B's main question?",
        [
          "Who will supply the additional maintenance effort",
          "Why sharing must be banned",
          "Why no tools have ever been borrowed",
          "Whether every resident dislikes the service",
        ],
        0,
        "The technician raises workload rather than rejecting the scheme.",
      ),
      {
        ...c(
          "Listen to Source C. What barrier is described?",
          [
            "Working during the current collection period",
            "A confirmed lack of interest in tools",
            "A ban on registration",
            "An absence of any borrowing stock",
          ],
          0,
          "The letter requests an alternative collection time.",
        ),
        skill: "listening",
      },
      c(
        "Why is the draft announcement unsupported?",
        [
          "It turns limited reports into general buying and cost claims",
          "It preserves every source qualification",
          "It only describes a proposed survey",
          "It asks whether volunteers can help",
        ],
        0,
        "Neither neighbourhood-wide buying reduction nor negligible extra workload is established.",
      ),
      c(
        "What is proposed for stock during the extension?",
        [
          "No immediate addition",
          "An already-funded doubling",
          "Removal of every tool",
          "An unspecified completed expansion",
        ],
        0,
        "The manager suggests six more weeks without adding stock immediately.",
      ),
      c(
        "What condition applies to an alternative collection slot?",
        [
          "Volunteers must confirm coverage",
          "Survey respondents must all agree on purchases",
          "The log must show no past maintenance",
          "The slot is already operating unconditionally",
        ],
        0,
        "The proposed access test depends on real staffing confirmation.",
      ),
      t(
        "Complete with the exact source word: the response should not manufacture ___.",
        "consensus",
        "Consensus cannot be invented from documents raising different but related concerns.",
      ),
    ],
    write: [
      "sentence",
      "The extension should test benefits, access and maintenance capacity together.",
    ],
    sound: [
      "The sources support a trial, subject to confirmed coverage.",
      [
        "ðə",
        "ˈsɔrsɪz",
        "səˈpɔrt",
        "ə",
        "ˈtraɪəl",
        "ˈsʌbdʒɪkt",
        "tu",
        "kənˈfɜrmd",
        "ˈkʌvərɪdʒ",
      ],
      [
        "Ngắt sau trial, nhấn subject to và confirmed để giữ điều kiện của đề xuất.",
        "Pause after trial and emphasize subject to and confirmed to preserve the proposal's condition.",
        "trial后停顿，突出subject to、confirmed以保留条件。",
      ],
    ],
    speak: [
      [
        "Tổng hợp ba nguồn và bảo vệ gia hạn sáu tuần, nêu điều kiện trực và khả năng sửa.",
        "Synthesize the three sources and defend six more weeks with staffing and repair conditions.",
        "综合三来源，论证延长六周并说明值班与维修条件。",
      ],
      "I support extending the fictional tool-library pilot for six weeks without immediately adding stock. The coordinator reports borrowing by twenty-four households and a possible benefit among voluntary survey respondents. The technician identifies increased maintenance work, while the residents' letter shows that current collection hours may not provide usable access. These are complementary concerns, not proof that one source supports sharing and the others reject it. An alternative slot should be tested only if volunteers confirm coverage, and repair capacity should be recorded alongside actual use. Surveys should reach borrowers and registered non-borrowers with appropriate questions. If maintenance cannot be supported or the proposed slot remains unusable, the expansion plan should change. This recommendation uses the reported benefits without claiming neighbourhood-wide reductions in buying.",
    ],
    extraWriting: {
      prompt: [
        "Viết khuyến nghị tổng hợp 160–240 từ, dùng cả ba nguồn và giữ điều kiện, phạm vi, kết quả làm đổi ý.",
        "Write a 160–240-word synthesis recommendation using all three sources with conditions, scope and a revision criterion.",
        "写160至240词综合建议，使用三来源并保留条件、范围与修订标准。",
      ],
      model:
        "I recommend a six-week extension of the fictional tool-lending pilot without an immediate stock increase. Source A reports borrowing by twenty-four of forty registered households and a possible benefit: fifteen of eighteen voluntary respondents said they delayed a purchase. This is useful experience, not a measured neighbourhood-wide buying reduction. Source B identifies increasing maintenance time and asks who will support expansion; it does not reject sharing. Source C likewise supports borrowing while questioning whether Wednesday afternoon collection is usable for working residents. These sources should be synthesized as benefit, workload and access questions rather than a simple conflict between enthusiasts and opponents. During the extension, an alternative slot should be tested only with confirmed volunteer coverage, while actual borrowing and repair capacity are recorded. Survey invitations should reach borrowers and registered non-borrowers without assuming they have the same experience. If maintenance capacity is inadequate or the alternative slot fails to improve usable access, the later expansion plan should be revised. The recommendation is a bounded investigation with conditions, not an announcement that wider benefits and low extra costs have already been proved.",
      limits: [160, 240],
      rubric,
    },
    review: [
      "Nhớ ba nguồn đóng góp ba câu hỏi khác nhau và điều kiện nào không được bỏ khỏi đề xuất.",
      "Recall the three different questions the sources contribute and the condition the proposal must retain.",
      "回想三来源分别贡献的问题，以及提案不可删的条件。",
    ],
  },
];

export const c1ExpansionLessons = drafts.map((draft, index) =>
  buildEnglishCandidate("en-c1", "C1", index + 13, draft),
);
