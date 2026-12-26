import type { Course } from "../../../packages/contracts/index.js";
import type { ContentLesson } from "../content-types.js";

type Triple = [string, string, string];
type Quad = [string, string, string, string];
type Productive = { prompt: Triple; model: string; rubric: Triple[] };
type Definition = {
  title: Triple;
  paragraphs: Triple[];
  explanation: Triple;
  objectives: Triple[];
  points: { title: Triple; explanation: Triple; examples: Triple[] }[];
  vocabulary: Quad[];
  questions: [string, string[], number, string][];
  typing: [string, string, string];
  pronunciation: Quad[];
  writing: Productive;
  speaking: Productive;
  review: Triple[];
};
const localize = ([vi, en, zh]: Triple) => ({ vi, en, zh });
const definitions: Definition[] = [
  {
    title: [
      "Bằng chứng sau sự hào hứng",
      "Evidence after enthusiasm",
      "热情之后的证据",
    ],
    paragraphs: [
      [
        "A community library is considering replacing part of its printed collection with a digital service. The following documents are fictional teaching sources, not accounts of an actual library. The issue is not whether digital reading is intrinsically better. It is whether a limited trial provides sufficient grounds for a permanent change, and what the institution owes readers whose needs were not captured by that trial.",
        "Một thư viện cộng đồng đang cân nhắc thay một phần sách in bằng dịch vụ số. Các tài liệu sau là nguồn giả định để học, không phải chuyện về thư viện có thật. Vấn đề không phải đọc số vốn tốt hơn hay không, mà thử nghiệm hạn chế có đủ căn cứ cho thay đổi lâu dài và thư viện có trách nhiệm gì với độc giả chưa được phản ánh trong thử nghiệm.",
        "一家社区图书馆考虑用数字服务替代部分纸质藏书。下列文件是虚构教学来源，并非真实图书馆的记录。问题不在于数字阅读本身是否更好，而在于有限试验是否足以支持永久改变，以及机构对试验未涵盖需求的读者负有什么责任。",
      ],
      [
        "Source A, an internal memorandum by service manager Ellis, reports that digital loans increased during a six-week pilot. Participating readers particularly valued remote access and adjustable text size. Ellis recommends expanding the service, while acknowledging that registration was voluntary. The memorandum calls the result encouraging rather than conclusive. Its proposed next step is a larger trial with staff support, not the immediate removal of every printed title.",
        "Nguồn A, bản ghi nhớ nội bộ của quản lý dịch vụ Ellis, báo lượt mượn số tăng trong thử nghiệm sáu tuần. Người tham gia đặc biệt coi trọng truy cập từ xa và chỉnh cỡ chữ. Ellis đề nghị mở rộng nhưng thừa nhận đăng ký tự nguyện. Bản ghi nhớ gọi kết quả đáng khích lệ chứ chưa kết luận chắc chắn; bước tiếp là thử nghiệm lớn hơn có nhân viên hỗ trợ, không lập tức bỏ toàn bộ sách in.",
        "来源A是服务经理Ellis的内部备忘录，报告六周试验中数字借阅增加。参与者尤其重视远程使用和可调字号。Ellis建议扩大服务，同时承认报名是自愿的。备忘录称结果令人鼓舞，而非定论；下一步是有工作人员支持的扩大试验，并非立即移除全部纸质书。",
      ],
      [
        "Source B, a letter from reader representative Noor, questions what the increase can establish. Readers with reliable devices may have been more likely to volunteer. Some people who continued borrowing printed books never saw the survey. Noor does not reject digital access; her father benefits from enlarged text. She objects to describing nonparticipation as resistance, because absence from a sample can reflect a practical barrier rather than a settled preference.",
        "Nguồn B, thư của đại diện độc giả Noor, đặt câu hỏi mức tăng chứng minh được gì. Người có thiết bị tin cậy có thể dễ tình nguyện hơn. Một số người vẫn mượn sách in chưa từng thấy khảo sát. Noor không phản đối truy cập số; bố cô hưởng lợi từ chữ lớn. Cô phản đối gọi việc không tham gia là chống đối, vì vắng khỏi mẫu có thể do rào cản thực tế chứ không phải sở thích cố định.",
        "来源B是读者代表Noor的来信，质疑增长究竟能证明什么。拥有可靠设备的读者可能更愿意报名。一些仍借纸质书的人根本没看到调查。Noor并不反对数字访问，她父亲受益于大字号。她反对把未参与称为抵触，因为样本缺席可能源于实际障碍，而非固定偏好。",
      ],
      [
        "The documents therefore disagree less about the value of the service than about the reach of the evidence. Ellis describes what volunteers used; Noor asks whom those volunteers represent. Combining their claims does not require declaring one author mistaken. It requires distinguishing an observed change in a selected group from a prediction about the entire community. That distinction becomes urgent when the recommendation would reduce another service.",
        "Hai tài liệu vì thế bất đồng về phạm vi bằng chứng hơn là giá trị dịch vụ. Ellis mô tả điều người tình nguyện sử dụng; Noor hỏi họ đại diện cho ai. Tổng hợp không cần tuyên bố một tác giả sai, mà cần phân biệt thay đổi quan sát ở nhóm được chọn với dự đoán cho toàn cộng đồng. Phân biệt ấy cấp thiết khi đề nghị sẽ giảm một dịch vụ khác.",
        "因此，两份文件的分歧更多是证据适用范围，而非服务价值。Ellis描述志愿者使用了什么，Noor追问他们代表谁。综合两者不必宣布某位作者错误，而应区分选定群体的观察变化与对全社区的预测。当建议会缩减另一项服务时，这一区分尤为迫切。",
      ],
      [
        "A cautious interpretation must also avoid an opposite overstatement. An unrepresentative sample is not a worthless sample. It may reveal useful features, suggest questions and justify further investigation. Conversely, increased borrowing does not automatically show increased satisfaction: more loans might arise from shorter loan periods. Neither document supplies enough information to settle that possibility. A persuasive report names such uncertainty without turning every unknown into a reason to do nothing.",
        "Cách hiểu thận trọng cũng phải tránh quá lời theo hướng ngược lại. Mẫu không đại diện không phải mẫu vô giá trị; nó có thể chỉ ra tính năng hữu ích, gợi câu hỏi và biện minh cho nghiên cứu thêm. Ngược lại, mượn nhiều hơn không tự chứng minh hài lòng hơn: thời hạn mượn ngắn hơn cũng có thể tăng lượt. Cả hai tài liệu chưa đủ giải quyết khả năng đó. Báo cáo thuyết phục nêu bất định mà không biến mọi điều chưa biết thành lý do bất động.",
        "谨慎解读也要避免相反的夸张。不具代表性的样本并非毫无价值，它可能揭示有用功能、提出问题并支持继续研究。反之，借阅增加不自动说明满意度提高，较短借期也可能增加次数。两份文件都没有足够信息解决这种可能。好的报告指出不确定性，却不把所有未知都当成不行动的理由。",
      ],
      [
        "The library could retain printed provision while extending the pilot, invite readers through several channels and record why some decline. It could compare both use and satisfaction, reporting the groups separately. These measures would not guarantee unanimity. They would make a later decision more defensible by connecting its scope to the evidence available. A review date would also prevent a temporary experiment from becoming permanent through administrative inertia.",
        "Thư viện có thể giữ sách in trong khi mở rộng thử nghiệm, mời độc giả qua nhiều kênh và ghi lý do một số người từ chối. Có thể so sánh cả sử dụng lẫn hài lòng, báo từng nhóm riêng. Các biện pháp không bảo đảm đồng thuận nhưng làm quyết định sau có căn cứ hơn khi nối phạm vi quyết định với bằng chứng hiện có. Ngày đánh giá còn tránh thử nghiệm tạm trở thành vĩnh viễn do quán tính quản lý.",
        "图书馆可在扩大试验时保留纸质服务，通过多种渠道邀请读者，并记录拒绝原因。可比较使用情况和满意度，分别报告各群体。这不能保证一致同意，却能让后续决定把范围与现有证据相连，更经得起论证。设定复查日期也可防止临时试验因行政惯性而永久化。",
      ],
      [
        "In writing to the board, the strongest formulation would be conditional: the pilot supports expansion for evaluation, provided that access barriers are investigated before printed provision is reduced. This sentence preserves Ellis's promising observation and Noor's reservation. Its restraint is not a lack of commitment. It states exactly which action is warranted now, which larger action remains unjustified, and what evidence could alter that judgment.",
        "Khi viết cho hội đồng, cách diễn đạt mạnh nhất là có điều kiện: thử nghiệm ủng hộ mở rộng để đánh giá, với điều kiện rào cản tiếp cận được tìm hiểu trước khi giảm sách in. Câu giữ cả quan sát hứa hẹn của Ellis và bảo lưu của Noor. Sự tiết chế không phải thiếu cam kết; nó chỉ rõ hành động được phép lúc này, hành động lớn hơn chưa đủ căn cứ và bằng chứng có thể đổi nhận định.",
        "给理事会写作时，最有力的表述应有条件：试验支持为评估而扩大服务，前提是在减少纸质供应前调查访问障碍。这既保留Ellis的积极观察，也保留Noor的保留意见。克制不是缺乏立场，而是明确现在何种行动有据、更大行动为何尚无据，以及什么证据会改变判断。",
      ],
    ],
    explanation: [
      "Phân biệt quan sát, suy luận và đề nghị; dùng điều kiện để giới hạn kết luận thay vì làm giọng yếu đi.",
      "Separate observation, inference and recommendation; conditions limit a claim rather than merely weaken its tone.",
      "区分观察、推断和建议，用条件限定结论，而非仅把语气变弱。",
    ],
    objectives: [
      [
        "Tổng hợp hai nguồn mà giữ phạm vi từng nhận định.",
        "Synthesize two sources while preserving each claim's scope.",
        "综合两来源并保留各项主张的范围。",
      ],
      [
        "Đề nghị bước đi tương xứng bằng chứng.",
        "Recommend action proportionate to the evidence.",
        "提出与证据相称的行动。",
      ],
    ],
    points: [
      {
        title: ["Giới hạn suy luận", "Bound an inference", "限定推断"],
        explanation: [
          "May chỉ khả năng; supports không đồng nghĩa proves. Nêu nhóm và điều đo được.",
          "May marks possibility; supports does not mean proves. Identify the group and the outcome measured.",
          "may表示可能，supports不等于proves；写明群体和测量结果。",
        ],
        examples: [
          [
            "The rise may reflect shorter loans.",
            "Mức tăng có thể phản ánh kỳ mượn ngắn hơn.",
            "增长可能反映借期缩短。",
          ],
          [
            "The pilot supports a further trial, not universal replacement.",
            "Thử nghiệm ủng hộ thử thêm, không thay toàn bộ.",
            "试验支持继续测试，而非全面替代。",
          ],
        ],
      },
      {
        title: [
          "Điều kiện có tác dụng",
          "A consequential condition",
          "有作用的条件",
        ],
        explanation: [
          "Provided that nối đề nghị với điều kiện cần kiểm tra; nói rõ điều sẽ đổi nếu điều kiện không đạt.",
          "Provided that links a recommendation to a checkable condition; make clear what changes if it is unmet.",
          "provided that把建议与可核查条件相连，说明条件未满足时应如何改变。",
        ],
        examples: [
          [
            "Expand the trial, provided that printed access is retained.",
            "Mở rộng thử nghiệm với điều kiện giữ truy cập sách in.",
            "扩大试验，前提是保留纸质访问。",
          ],
          [
            "Until barriers are assessed, replacement remains premature.",
            "Trước khi đánh giá rào cản, thay thế vẫn quá sớm.",
            "障碍评估前，替代仍为时过早。",
          ],
        ],
      },
    ],
    vocabulary: [
      ["intrinsically", "vốn có", "by its inherent nature", "本质上"],
      [
        "sufficient grounds",
        "căn cứ đủ",
        "adequate reasons for a decision",
        "充分依据",
      ],
      [
        "conclusive",
        "đủ kết luận",
        "settling the issue decisively",
        "结论性的",
      ],
      ["registration", "đăng ký", "formal enrolment in a service", "登记"],
      [
        "nonparticipation",
        "không tham gia",
        "absence from an activity",
        "未参与",
      ],
      [
        "representative",
        "có tính đại diện",
        "reflecting the relevant population",
        "有代表性的",
      ],
      [
        "settled preference",
        "sở thích cố định",
        "an established choice",
        "稳定偏好",
      ],
      ["warranted", "có căn cứ", "justified by available reasons", "有理由的"],
      ["provision", "sự cung ứng", "a service made available", "供应"],
      ["defensible", "có thể bảo vệ", "supportable under scrutiny", "可辩护的"],
      [
        "inertia",
        "quán tính",
        "continuation without active reconsideration",
        "惯性",
      ],
      [
        "reservation",
        "ý kiến bảo lưu",
        "a qualified objection or doubt",
        "保留意见",
      ],
    ],
    questions: [
      [
        "Where is the principal disagreement?",
        [
          "Whether any digital text can be useful",
          "Whether volunteer results justify a community-wide change",
          "Whether borrowing increased among the volunteers",
        ],
        1,
        "Ellis reports volunteer use; Noor questions representation and decision scope.",
      ],
      [
        "Why mention Noor's father?",
        [
          "To show her objection is not blanket opposition to digital access",
          "To establish that all older readers prefer screens",
          "To replace evidence with his opinion",
        ],
        0,
        "His benefit separates criticism of inference from rejection of the service.",
      ],
      [
        "Which conclusion exceeds Source A?",
        [
          "The result is encouraging",
          "A supported larger trial is reasonable",
          "All printed books should immediately disappear",
        ],
        2,
        "Ellis recommends investigation, not universal immediate replacement.",
      ],
      [
        "What function does the shorter-loan example serve?",
        [
          "It proves borrowing fell",
          "It offers an alternative explanation for the measured rise",
          "It establishes satisfaction among every reader",
        ],
        1,
        "The possibility prevents a loan count being equated with satisfaction.",
      ],
      [
        "Why specify a review date?",
        [
          "To eliminate all disagreement",
          "To stop temporary arrangements becoming permanent by inertia",
          "To make further evidence unnecessary",
        ],
        1,
        "The date preserves active reconsideration.",
      ],
      [
        "Which board statement best preserves both sources?",
        [
          "Expand evaluation while investigating barriers and retaining printed access",
          "Cancel every digital loan because the sample is imperfect",
          "Replace print because nonparticipants oppose progress",
        ],
        0,
        "A bounded action retains the promising result and representation concern.",
      ],
    ],
    typing: [
      "Replace proves with supports and retain the stated object: The pilot proves a further trial.",
      "The pilot supports a further trial",
      "Supports avoids implying that a limited pilot settles the whole issue.",
    ],
    pronunciation: [
      [
        "encouraging rather than conclusive",
        "Nhấn hai tính từ; ngắt nhẹ trước rather than để đối chiếu mức chắc chắn.",
        "Stress the two adjectives and use a small boundary before rather than to contrast certainty.",
        "重读两个形容词，在rather than前略停，凸显确定程度差异。",
      ],
      [
        "provided that access barriers are investigated",
        "Giữ cụm điều kiện liền nhau; giảm tốc ở access barriers, không cần ép giọng bản ngữ.",
        "Keep the condition together and slow slightly at access barriers; intelligibility matters more than accent imitation.",
        "条件语块连读，在access barriers略放慢，重在可理解而非模仿口音。",
      ],
    ],
    writing: {
      prompt: [
        "Viết ghi nhớ 120–240 từ cho hội đồng, tổng hợp Ellis/Noor, nêu một cách hiểu khác và điều kiện mở rộng.",
        "Write a 120–240 word board memo synthesizing Ellis and Noor, an alternative explanation and a condition for expansion.",
        "写120–240词理事会备忘录，综合Ellis与Noor、替代解释及扩大条件。",
      ],
      model:
        "The pilot provides a reasonable basis for expanding evaluation, but not for withdrawing printed provision. Ellis identifies benefits among volunteers, including remote access and adjustable text. Noor's objection concerns representation rather than the value of those features: readers facing device barriers may not have entered the sample. These positions are compatible if the next decision is framed as further investigation. Increased loans should also be distinguished from increased satisfaction, since a different loan period could affect the total. I recommend retaining print, recruiting through several channels and collecting both usage and satisfaction information. Readers who decline should be invited to explain their reasons without being labelled resistant. The board should agree a review date and specify what evidence would justify any later reduction in print. This approach accepts the pilot's promise while preventing a limited observation from carrying a decision broader than it can support.",
      rubric: [
        [
          "Ghi đúng tác giả và phạm vi nhận định.",
          "Attribute each claim and preserve its scope.",
          "准确归属主张并保留范围。",
        ],
        [
          "Không coi khả năng khác là sự thật đã chứng minh.",
          "Do not present an alternative possibility as established fact.",
          "不把替代可能当已证事实。",
        ],
        [
          "Đề nghị có điều kiện và ngày xem lại.",
          "State a condition and a review point for the recommendation.",
          "建议含条件和复查节点。",
        ],
      ],
    },
    speaking: {
      prompt: [
        "Trình bày 100–210 từ cho độc giả hoài nghi: nêu lợi ích, giới hạn và bước tiếp, không hứa đồng thuận.",
        "Give a 100–210 word briefing to skeptical readers: benefits, limits and a next step, without promising unanimity.",
        "向持疑读者作100–210词说明，谈好处、局限和下一步，不承诺全体一致。",
      ],
      model:
        "The digital trial is promising, but it does not tell us what every reader needs. Ellis reports useful features among volunteers. Noor reminds us that volunteering may depend on having a device and that some printed-book users missed the survey. She is not rejecting digital reading; her father uses enlarged text. My proposal is therefore to extend the trial while retaining print and inviting responses in several ways. We should ask about satisfaction as well as count loans, and we should listen to people who decline. At a set review date, the library can explain what the broader evidence supports. That will not make every reader agree, but it will make the reasons for the decision clearer.",
      rubric: [
        [
          "Phân biệt phản đối kết luận và phản đối dịch vụ.",
          "Distinguish criticism of the conclusion from opposition to the service.",
          "区分质疑结论与反对服务。",
        ],
        [
          "Điều kiện nghe rõ và gắn hành động.",
          "Make the condition audible and link it to action.",
          "条件清楚可听并关联行动。",
        ],
        [
          "Đáp lại hoài nghi bằng lý do cụ thể.",
          "Address skepticism with specific reasons.",
          "用具体理由回应怀疑。",
        ],
      ],
    },
    review: [
      [
        "Không nhìn bài, giải thích vì sao mẫu hạn chế vẫn hữu ích.",
        "Without the text, explain why a limited sample can still be useful.",
        "不看文章，解释有限样本为何仍有用。",
      ],
      [
        "Đổi đề nghị mở rộng thành thay toàn bộ; cần thêm bằng chứng gì?",
        "Change expansion to universal replacement: what extra evidence is needed?",
        "把扩大改为全面替代，需要哪些额外证据？",
      ],
    ],
  },
  {
    title: [
      "Phản đối có giới hạn",
      "A carefully bounded objection",
      "有界限的异议",
    ],
    paragraphs: [
      [
        "A design cooperative must decide whether to introduce two fixed office days each week. Its members already meet clients in person when projects require it. The proposed rule concerns ordinary coordination, not every possible task. This fictional case places two internal sources beside a draft objection. The challenge is to disagree with a proposal without misrepresenting its purpose, and to concede a genuine advantage without surrendering the central objection.",
        "Một hợp tác xã thiết kế phải quyết định có quy định hai ngày làm tại văn phòng mỗi tuần không. Thành viên đã gặp khách trực tiếp khi dự án cần; quy định mới nói về phối hợp thường ngày, không phải mọi việc. Tình huống giả định đặt hai nguồn nội bộ cạnh bản phản đối. Thách thức là bất đồng mà không bóp méo mục đích, thừa nhận ưu điểm thật mà không bỏ phản đối chính.",
        "一家设计合作社须决定是否规定每周两个固定办公日。项目需要时，成员本已与客户见面。新规则针对日常协调，而非所有任务。这个虚构案例把两份内部来源与异议草稿并置。难点在于不同意而不歪曲目的，承认真正优点而不放弃核心异议。",
      ],
      [
        "Source A, operations coordinator Mara's proposal, argues that predictable overlap would reduce the effort of arranging informal conversations. New members could ask questions without booking separate calls, and teams might notice misunderstandings earlier. Mara explicitly allows exceptions for caring responsibilities. She does not claim that every creative task improves in an office. Her argument is that shared availability has a collective value which individual schedules may fail to provide consistently.",
        "Nguồn A, đề xuất của điều phối viên Mara, cho rằng lịch trùng cố định giảm công sắp trò chuyện không chính thức. Thành viên mới hỏi mà không đặt cuộc gọi riêng; nhóm có thể phát hiện hiểu nhầm sớm. Mara cho phép ngoại lệ trách nhiệm chăm sóc. Cô không nói mọi việc sáng tạo tốt hơn ở văn phòng, mà thời gian sẵn có chung có giá trị tập thể khó bảo đảm bằng lịch riêng.",
        "来源A是协调员Mara的提案：可预测的共同在场能减少安排非正式谈话的成本。新成员不用另约电话就能提问，团队或可更早发现误解。她明确允许照护责任例外，并不声称每项创作在办公室都更好。她认为共同可用时间具有个人日程难以稳定提供的集体价值。",
      ],
      [
        "Source B, designer Arun's response, accepts the need for reliable contact but questions a uniform solution. Long journeys would consume time that some members currently use for focused work. Exceptions might also require people to disclose circumstances they prefer to keep private. Arun suggests scheduled team overlap, a visible question channel and a short induction partnership. He asks that any office experiment be assessed against those alternatives rather than against an imagined system with no coordination at all.",
        "Nguồn B, phản hồi của nhà thiết kế Arun, công nhận cần liên hệ tin cậy nhưng nghi ngờ giải pháp đồng loạt. Đi xa lấy thời gian đang dùng cho tập trung. Ngoại lệ còn có thể buộc người ta khai hoàn cảnh riêng. Arun đề nghị giờ trùng theo nhóm, kênh câu hỏi dễ thấy và bạn hỗ trợ giai đoạn đầu. Anh muốn so thử nghiệm văn phòng với các phương án đó, không với hệ thống tưởng tượng hoàn toàn không phối hợp.",
        "来源B是设计师Arun的回复。他接受可靠联系的需要，但质疑统一方案。长途通勤会占用部分成员原本集中工作的时间；申请例外还可能要求披露想保密的情况。他建议团队约定重叠时间、公开的问题渠道和短期入职伙伴制度。他要求把办公试验与这些替代方案比较，而非与完全不协调的假想系统比较。",
      ],
      [
        "A weak objection would announce that Mara distrusts employees or wants to abolish flexibility. Neither assertion follows from her proposal. Such language may attract agreement from existing opponents, yet it makes a negotiated decision harder. A stronger opening would acknowledge the coordination problem before identifying the disputed mechanism. Although predictable contact is necessary, it does not follow that identical office days are the least burdensome way to secure it.",
        "Phản đối yếu sẽ nói Mara không tin nhân viên hoặc muốn xóa linh hoạt. Đề xuất không suy ra điều đó. Lời ấy có thể kéo người vốn phản đối nhưng làm thỏa thuận khó hơn. Mở đầu mạnh hơn công nhận vấn đề phối hợp rồi xác định cơ chế tranh cãi. Dù cần liên hệ dự đoán được, không suy ra ngày văn phòng giống nhau là cách ít gánh nặng nhất để đạt nó.",
        "弱的异议会宣称Mara不信任员工或想取消灵活性，提案却不能推出这些说法。这能吸引既有反对者，却使协商更困难。更有力的开头先承认协调问题，再指出争议机制。尽管可预测联系必要，也不能推出统一办公日是代价最小的实现办法。",
      ],
      [
        "The distinction between aim and mechanism allows a practical counterproposal. Teams could publish common availability for a defined trial, pair new members with an experienced colleague and track unresolved questions. Office attendance could be offered for activities benefiting from immediate exchange. These arrangements might fail; the point is not to declare them superior in advance. It is to test whether they achieve the same purpose while distributing costs differently across members.",
        "Phân biệt mục tiêu và cơ chế mở đường cho phản đề thực tế. Nhóm có thể công bố giờ chung cho thử nghiệm xác định, ghép người mới với đồng nghiệp có kinh nghiệm và theo dõi câu hỏi chưa giải quyết. Có thể mở lựa chọn đến văn phòng cho hoạt động cần trao đổi ngay. Các cách này có thể thất bại; không phải tuyên bố tốt hơn trước mà kiểm tra có đạt cùng mục tiêu với phân bổ chi phí khác không.",
        "区分目标和机制让实际反提案成为可能。团队可在限定试验中公布共同时间，为新人配资深同事，跟踪未解决问题。对受益于即时交流的活动，可提供到办公室的选择。这些措施可能失败；重点并非预先宣称更好，而是检验能否实现同一目的，同时以不同方式分配成员负担。",
      ],
      [
        "The cooperative should consequently agree the criteria before choosing the arrangement: access to help, delays caused by misunderstanding, concentrated work and the burden of attendance. If only visible office contact is counted, Mara's proposal wins by definition. If only individual convenience is counted, collective learning disappears. An objection becomes constructive when it exposes that choice of criteria, offers a workable comparison and remains open to an outcome the author may not personally prefer.",
        "Vì vậy hợp tác xã nên thống nhất tiêu chí trước khi chọn: khả năng nhận giúp đỡ, chậm trễ do hiểu nhầm, công việc tập trung và gánh nặng có mặt. Chỉ đếm liên hệ văn phòng thấy được thì đề xuất Mara thắng theo định nghĩa. Chỉ đếm tiện riêng thì mất học tập chung. Phản đối có tính xây dựng khi chỉ ra lựa chọn tiêu chí, đưa so sánh khả thi và mở với kết quả tác giả có thể không thích.",
        "因此合作社应先定标准再选安排：获得帮助、误解造成的延误、专注工作和出勤负担。若只统计可见的办公室联系，Mara的提案按定义就赢；若只看个人方便，集体学习便消失。建设性异议揭示标准的选择，提出可行比较，并接受作者本人未必喜欢的结果。",
      ],
    ],
    explanation: [
      "Nhượng bộ mục tiêu không buộc chấp nhận cơ chế. Dùng although và it does not follow that để chặn bước suy luận thiếu căn cứ.",
      "Conceding an aim does not require accepting a mechanism. Use although and it does not follow that to challenge an unsupported step.",
      "承认目标不等于接受机制；用although和it does not follow that质疑无据推论。",
    ],
    objectives: [
      [
        "Phản hồi đúng mục đích của đối phương trước khi phản bác.",
        "Represent an opposing purpose accurately before objecting.",
        "反驳前准确呈现对方目的。",
      ],
      [
        "Thiết kế so sánh theo tiêu chí công bằng.",
        "Design a comparison using defensible criteria.",
        "以可辩护标准设计比较。",
      ],
    ],
    points: [
      {
        title: ["Nhượng bộ có trọng tâm", "Focused concession", "聚焦让步"],
        explanation: [
          "Although công nhận điều có giá trị, mệnh đề chính nêu phần chưa được chứng minh; đừng giả vờ nhượng bộ rồi xuyên tạc.",
          "Although acknowledges a valid point while the main clause identifies what remains unproven; do not follow a token concession with distortion.",
          "although承认有效观点，主句指出未证部分；不要表面让步后歪曲。",
        ],
        examples: [
          [
            "Although overlap helps, a uniform rule may distribute costs unevenly.",
            "Dù giờ trùng giúp ích, quy định chung có thể chia chi phí không đều.",
            "虽有重叠时间有益，统一规则或不均分负担。",
          ],
          [
            "I accept the aim, but question the proposed mechanism.",
            "Tôi nhận mục tiêu nhưng nghi ngờ cơ chế đề xuất.",
            "我认可目标，但质疑建议的机制。",
          ],
        ],
      },
      {
        title: [
          "Phản đề kiểm chứng được",
          "A testable counterproposal",
          "可检验反提案",
        ],
        explanation: [
          "Nêu phương án và tiêu chí chung, không đổi tiêu chí để phương án mình tự thắng.",
          "State the alternative and shared criteria; do not change the criteria so your option wins automatically.",
          "提出替代办法及共同标准，不为自己的方案自动获胜而改标准。",
        ],
        examples: [
          [
            "Assess both arrangements against access to help.",
            "Đánh giá cả hai cách theo khả năng nhận hỗ trợ.",
            "按获得帮助的程度评估两种安排。",
          ],
          [
            "The alternative should be tested rather than assumed effective.",
            "Phương án khác cần thử, không mặc định hiệu quả.",
            "替代方案应测试，而非假定有效。",
          ],
        ],
      },
    ],
    vocabulary: [
      ["cooperative", "hợp tác xã", "a jointly owned organization", "合作社"],
      ["overlap", "thời gian trùng", "shared availability", "重叠时间"],
      ["coordination", "phối hợp", "organizing connected work", "协调"],
      ["uniform", "đồng loạt", "the same for everyone", "统一的"],
      ["disclose", "tiết lộ", "make private information known", "披露"],
      [
        "induction",
        "hướng dẫn đầu vào",
        "introduction to a new role",
        "入职引导",
      ],
      ["mechanism", "cơ chế", "the means by which an aim is achieved", "机制"],
      [
        "burdensome",
        "gây gánh nặng",
        "imposing substantial difficulty",
        "负担重的",
      ],
      [
        "counterproposal",
        "phản đề",
        "an alternative proposed in response",
        "反提案",
      ],
      ["criteria", "tiêu chí", "standards for judgment", "标准"],
      [
        "by definition",
        "theo định nghĩa",
        "as a consequence of the chosen meaning",
        "按定义",
      ],
      [
        "constructive",
        "có tính xây dựng",
        "helping improve a situation",
        "建设性的",
      ],
    ],
    questions: [
      [
        "What does Arun concede?",
        [
          "A uniform office rule is already optimal",
          "Reliable contact is needed",
          "Private circumstances should be published",
        ],
        1,
        "He accepts the coordination aim but disputes the method.",
      ],
      [
        "Which response misrepresents Mara?",
        [
          "She sees collective value in shared availability",
          "Her proposal allows caring exceptions",
          "She wants to abolish all flexibility",
        ],
        2,
        "The source explicitly allows exceptions and limits its claim.",
      ],
      [
        "Why compare against alternatives rather than no coordination?",
        [
          "To test the mechanism against other ways of achieving the aim",
          "To avoid measuring any result",
          "To prove remote work always succeeds",
        ],
        0,
        "An unrealistically weak comparator would conceal the real choice.",
      ],
      [
        "What risk accompanies requesting exceptions?",
        [
          "Exceptions remove the need for shared availability",
          "Private circumstances may need disclosure",
          "Client details must be made public to coordinate work",
        ],
        1,
        "Arun identifies the privacy burden of qualifying for exceptions.",
      ],
      [
        "What does the criteria paragraph imply?",
        [
          "Measures can predetermine which arrangement appears best",
          "Criteria have no effect on decisions",
          "Collective and individual costs are identical",
        ],
        0,
        "Counting only office contact or only convenience excludes competing values.",
      ],
      [
        "Which formulation is most constructive?",
        [
          "Your proposal proves distrust",
          "Although contact matters, compare this rule with scheduled team overlap",
          "Any result I dislike must be invalid",
        ],
        1,
        "It preserves the shared aim and proposes a real comparison.",
      ],
    ],
    typing: [
      "Complete the logical qualification using the given words: It / does not follow / that / uniform office days / are necessary.",
      "It does not follow that uniform office days are necessary",
      "This rejects the inference without denying the coordination aim.",
    ],
    pronunciation: [
      [
        "Although predictable contact is necessary",
        "Ngắt sau mệnh đề nhượng bộ, giữ phần phản đối có nhấn riêng.",
        "Pause after the concessive clause and give the objection its own focus.",
        "让步分句后停顿，给异议独立焦点。",
      ],
      [
        "the aim, not the mechanism",
        "Nhấn aim và mechanism; không nuốt not làm đổi lập trường.",
        "Stress aim and mechanism and retain not so the stance remains clear.",
        "重读aim和mechanism，保留not以明确立场。",
      ],
    ],
    writing: {
      prompt: [
        "Viết phản hồi 120–240 từ cho Mara, công nhận mục tiêu, nêu hai gánh nặng và phản đề có tiêu chí.",
        "Write a 120–240 word response to Mara: concede the aim, identify two burdens and propose a comparison with criteria.",
        "写120–240词回复Mara，认可目标、指出两种负担并提出按标准比较的反提案。",
      ],
      model:
        "Your proposal addresses a genuine difficulty: new members need dependable access to colleagues, and arranging separate calls can be inefficient. I nevertheless question whether identical office days are the least burdensome solution. Long journeys reduce focused working time, while an exception system may require members to disclose private circumstances. Neither concern means that shared contact has no value. I suggest a defined trial of published team availability, an induction partner and a visible question channel, with office meetings for activities requiring immediate exchange. We should compare this arrangement with fixed attendance using the same criteria: access to help, misunderstandings, concentrated work and attendance costs. If the alternative leaves new members isolated, it should be revised. Equally, if fixed attendance adds travel without improving support, that outcome should count against it. Agreeing these criteria first would keep the decision focused on the purpose rather than on either side's preferred routine.",
      rubric: [
        [
          "Không gán động cơ chưa có bằng chứng.",
          "Avoid attributing motives without evidence.",
          "不无据归因动机。",
        ],
        [
          "Nhượng bộ không xóa phản đối chính.",
          "Keep the central objection despite the concession.",
          "让步后仍保留核心异议。",
        ],
        [
          "Cả hai cách dùng cùng tiêu chí.",
          "Apply the same criteria to both arrangements.",
          "两方案采用同一标准。",
        ],
      ],
    },
    speaking: {
      prompt: [
        "Phát biểu 100–210 từ ở cuộc họp, phân biệt mục tiêu/cơ chế và nêu điều có thể khiến bạn đổi ý.",
        "Speak for 100–210 words at the meeting: distinguish aim from mechanism and name evidence that could change your view.",
        "作100–210词会议发言，区分目标与机制，说明可改变立场的证据。",
      ],
      model:
        "I agree that our present arrangements do not always give new members dependable help. Mara is right to raise that problem. My concern is about the mechanism, not the aim. A uniform rule would impose different travel costs and might make exceptions depend on personal disclosure. Could we compare it with planned team overlap and an induction partner? I would judge both by whether people receive timely help and avoid misunderstandings, while also considering focused work and attendance burdens. If the alternative fails new members, I am willing to change it. I ask only that office contact should not be the sole measure of success, because that would settle the result before the trial begins.",
      rubric: [
        [
          "Nêu đúng điểm đồng ý trước bất đồng.",
          "State the real agreement before the disagreement.",
          "先说真正同意之处，再说分歧。",
        ],
        [
          "Giải thích tiêu chí không dùng khẩu hiệu.",
          "Explain criteria rather than using slogans.",
          "解释标准，不用口号。",
        ],
        [
          "Có điều kiện đổi quan điểm rõ.",
          "Give a clear condition for changing your view.",
          "给出改变观点的明确条件。",
        ],
      ],
    },
    review: [
      [
        "Nhớ lại một xuyên tạc Mara và sửa nó.",
        "Recall one distortion of Mara and correct it.",
        "回忆一种对Mara的歪曲并修正。",
      ],
      [
        "Tạo câu although công nhận mục tiêu nhưng phản đối cách làm.",
        "Create an although sentence that concedes an aim but disputes a method.",
        "造although句认可目标但质疑做法。",
      ],
    ],
  },
  {
    title: [
      "Khi con số thành câu chuyện",
      "When numbers become a story",
      "数字成为故事时",
    ],
    paragraphs: [
      [
        "The same attendance figures can support remarkably different headlines. In this fictional museum case, a committee receives a publicity note and an evaluation note about a late-opening experiment. Both use the same records. Neither is entitled to invent a cause that the records cannot establish. Readers must separate an accurate number from the narrative built around it, then decide what a responsible public summary should retain.",
        "Cùng số lượt đến có thể tạo tiêu đề rất khác. Trong tình huống bảo tàng giả định, ủy ban nhận thông báo quảng bá và ghi chú đánh giá về thử nghiệm mở muộn. Cả hai dùng cùng hồ sơ, không nguồn nào được tự đặt nguyên nhân hồ sơ không chứng minh. Người đọc phải tách con số chính xác khỏi câu chuyện dựng quanh nó, rồi chọn điều bản tóm tắt công khai có trách nhiệm nên giữ.",
        "相同参观数字能支持截然不同的标题。这个虚构博物馆案例中，委员会收到关于延长开放试验的宣传说明和评估记录。两者用相同资料，都不能编造记录无法证明的原因。读者须把准确数字与围绕它构建的叙事分开，再决定负责任的公开摘要应保留什么。",
      ],
      [
        "Source A, publicity officer Celia's note, states that visits rose from one hundred and fifty in the comparison week to two hundred in the experiment week. The museum was open on three days in the comparison week. It proposes the headline 'A new evening brings new audiences'. Celia observes that several visitors arrived after work and describes the additional opening as a welcome opportunity. She asks the committee to continue it, but supplies no record showing whether those visitors had previously attended at another time.",
        "Nguồn A của cán bộ quảng bá Celia nêu lượt đến tăng từ một trăm năm mươi trong tuần so sánh lên hai trăm trong tuần thử nghiệm. Trong tuần so sánh, bảo tàng mở ba ngày. Cô đề nghị tiêu đề Một buổi tối mới mang khán giả mới, nhận xét vài khách đến sau giờ làm và gọi giờ mở thêm là cơ hội đáng hoan nghênh. Cô xin tiếp tục nhưng không đưa hồ sơ cho biết họ trước đây từng đến lúc khác chưa.",
        "宣传员Celia的来源A说，比较周有一百五十次参观，试验周二百次。比较周博物馆开放三天。她建议标题“新夜晚带来新观众”，指出几位访客下班后到来，把新增开放称为可喜机会。她请求继续，但未提供这些人以前是否在其他时间来过的记录。",
      ],
      [
        "Source B, evaluator Tomas's note, points out that the museum also opened on one extra day during the experiment week. Average visits per open day were therefore unchanged in the supplied figures. A temporary exhibition began that week as well. Tomas accepts that the total increased; he disputes the claim that evening access alone produced new audiences. He recommends distinguishing total visits, visits per open day and first-time visitors before interpreting the experiment as an accessibility success.",
        "Nguồn B của người đánh giá Tomas chỉ ra tuần thử nghiệm bảo tàng còn mở thêm một ngày. Theo số liệu, trung bình lượt mỗi ngày mở không đổi. Tuần ấy cũng bắt đầu triển lãm tạm. Tomas công nhận tổng tăng nhưng phản đối nói riêng mở tối tạo khán giả mới. Anh đề nghị phân biệt tổng lượt, lượt mỗi ngày mở và người đến lần đầu trước khi coi thử nghiệm là thành công tiếp cận.",
        "评估员Tomas的来源B指出，试验周还多开放一天，因此所给数字中每个开放日的平均参观量未变；那周也开始了临时展览。他接受总量增加，但质疑仅晚间开放就带来新观众。他建议先区分总参观量、每日参观量和首次访客，再把试验解释为改善访问的成功。",
      ],
      [
        "Tomas's qualification does not make Celia's observation false. An extra day can create real opportunities even if the daily average remains stable. Equally, a visitor arriving after work is not necessarily a first-time visitor. The disagreement concerns categories and attribution, not arithmetic alone. A summary that substitutes 'no improvement' for 'no change in the daily average' would be as misleading as one that substitutes 'new audiences' for 'additional visits'.",
        "Tomas bổ sung giới hạn không làm quan sát Celia sai. Một ngày thêm có thể tạo cơ hội thật dù trung bình ngày ổn định. Người đến sau giờ làm cũng chưa chắc lần đầu. Bất đồng nói về nhóm phân loại và quy nguyên nhân, không chỉ phép tính. Tóm tắt đổi không đổi trung bình ngày thành không cải thiện cũng sai như đổi thêm lượt đến thành khán giả mới.",
        "Tomas的限定并不使Celia的观察变假。即使日均稳定，额外一天仍可创造实际机会；下班后来的人也未必是首次访客。分歧涉及分类和归因，不只是算术。把“日均未变”换成“没有改善”，与把“额外参观”换成“新观众”同样误导。",
      ],
      [
        "A better evaluation would ask a question before choosing the measure. If the aim is to increase available visiting opportunities, total opening time matters. If the aim is to reach people excluded by the old schedule, information about visitor history and scheduling barriers matters. The exhibition complicates both interpretations because it provides another reason to attend. These distinctions do not prohibit publicity; they establish what publicity can honestly say while the causes remain unresolved.",
        "Đánh giá tốt hơn đặt câu hỏi trước khi chọn phép đo. Nếu mục tiêu tăng cơ hội đến, tổng thời gian mở quan trọng. Nếu muốn tiếp cận người bị lịch cũ loại trừ, cần lịch sử khách và rào cản lịch. Triển lãm làm cả hai cách hiểu phức tạp vì thêm lý do đến. Các phân biệt không cấm quảng bá mà xác định lời quảng bá trung thực khi nguyên nhân chưa giải quyết.",
        "更好的评估先提问题再选指标。若目标是增加参观机会，总开放时间重要；若要覆盖受旧日程排除的人，访客历史和时间障碍的信息重要。展览提供另一参观理由，使两种解释都复杂。这些区分不禁止宣传，而界定原因未明时宣传能诚实说什么。",
      ],
      [
        "The committee could publish a restrained headline: 'Additional opening coincides with higher weekly visits'. The accompanying paragraph should give the totals, explain the extra day and mention the new exhibition. It could describe the after-work comments as useful feedback rather than proof of a new demographic. Further trials should record the intended outcome and possible competing explanations. In no sense would this wording erase the experiment's promise; it would protect that promise from being converted into an unsupported success story.",
        "Ủy ban có thể đăng tiêu đề tiết chế: Mở thêm trùng với lượt đến tuần cao hơn. Đoạn kèm nên nêu tổng, giải thích thêm ngày và nhắc triển lãm mới; coi nhận xét sau giờ làm là phản hồi hữu ích thay vì chứng minh nhóm khán giả mới. Thử nghiệm tiếp cần ghi kết quả muốn đạt và cách hiểu cạnh tranh. Lời này không hề xóa triển vọng mà bảo vệ nó khỏi biến thành câu chuyện thành công thiếu căn cứ.",
        "委员会可用克制标题：“增加开放与周参观量上升同时出现”。附文给出总量，说明多开放一天并提及新展览。下班后的评论可作为有用反馈，而非新人口群的证明。后续试验应记录预期结果和竞争解释。这种表述绝非抹掉前景，而是保护前景不被变成无据成功故事。",
      ],
    ],
    explanation: [
      "Chọn mẫu số và đối tượng đúng trước khi quy nguyên nhân. Coincide with không đồng nghĩa cause.",
      "Choose the denominator and population before attributing cause. Coincide with is not synonymous with cause.",
      "归因前选对分母和群体；coincide with不等于cause。",
    ],
    objectives: [
      [
        "Đối chiếu tiêu đề với dữ liệu và giới hạn nguồn.",
        "Check a headline against the data and source limitations.",
        "对照数据与来源局限审查标题。",
      ],
      [
        "Sửa tuyên bố nhân quả thành quan sát chính xác.",
        "Revise a causal assertion into a precise observation.",
        "把因果断言改成准确观察。",
      ],
    ],
    points: [
      {
        title: ["Phép đo và kết luận", "Measure and conclusion", "指标与结论"],
        explanation: [
          "Nêu total, per day hoặc first-time để người đọc biết đang so gì; một chỉ số không đại diện mọi mục tiêu.",
          "Specify total, per day or first-time so the comparison is clear; one measure does not represent every aim.",
          "写明总量、每日或首次，使比较清楚；单一指标不能代表所有目标。",
        ],
        examples: [
          [
            "Weekly visits increased, although daily averages were unchanged.",
            "Lượt tuần tăng dù trung bình ngày không đổi.",
            "周参观增加，虽日均未变。",
          ],
          [
            "Additional visits do not necessarily mean additional visitors.",
            "Thêm lượt không nhất thiết là thêm người.",
            "更多参观次数未必等于更多访客。",
          ],
        ],
      },
      {
        title: [
          "Nhấn phủ định bằng đảo ngữ",
          "Negative-fronted emphasis",
          "否定前置强调",
        ],
        explanation: [
          "In no sense đầu câu đi với trợ động từ trước chủ ngữ; dùng để bác một cách hiểu cụ thể, không khoa trương.",
          "Fronted in no sense takes auxiliary-subject inversion; reject a specific interpretation rather than exaggerate.",
          "in no sense前置须助动词与主语倒装；针对具体解释，避免夸张。",
        ],
        examples: [
          [
            "In no sense does a stable average prove failure.",
            "Trung bình ổn định không hề chứng minh thất bại.",
            "平均值稳定绝不证明失败。",
          ],
          [
            "Only after defining success should we select the measure.",
            "Chỉ sau định nghĩa thành công mới nên chọn phép đo.",
            "只有界定成功后才应选指标。",
          ],
        ],
      },
    ],
    vocabulary: [
      [
        "attendance",
        "lượt tham dự",
        "recorded visits or participation",
        "出席量",
      ],
      [
        "comparison week",
        "tuần so sánh",
        "the week used as a reference",
        "比较周",
      ],
      [
        "attribution",
        "quy nguyên nhân",
        "assigning a result to a cause",
        "归因",
      ],
      ["daily average", "trung bình ngày", "mean amount per day", "日平均"],
      [
        "first-time visitor",
        "khách lần đầu",
        "a person not previously attending",
        "首次访客",
      ],
      [
        "accessibility",
        "khả năng tiếp cận",
        "the ease of using an opportunity",
        "可访问性",
      ],
      ["category", "loại", "a defined group or class", "类别"],
      ["denominator", "mẫu số", "the base of a ratio", "分母"],
      ["coincide", "trùng xảy ra", "occur at the same time", "同时发生"],
      ["demographic", "nhóm dân số", "a population group", "人口群体"],
      [
        "competing explanation",
        "cách hiểu cạnh tranh",
        "another account of the result",
        "竞争解释",
      ],
      ["restrained", "tiết chế", "careful rather than overstated", "克制的"],
    ],
    questions: [
      [
        "What additional change weakens an evening-only causal claim?",
        [
          "One extra open day and a new exhibition",
          "The museum stopped recording visits",
          "All visitors were previously absent",
        ],
        0,
        "Source B identifies both concurrent changes.",
      ],
      [
        "Why is new audiences stronger than additional visits?",
        [
          "It implies something about visitor identity, not just a count",
          "It proves that visitors stayed longer",
          "It establishes a more accurate daily average",
        ],
        0,
        "The records do not establish whether visitors were new.",
      ],
      [
        "Which conclusion does Tomas accept?",
        [
          "Evening access alone caused growth",
          "Total visits increased",
          "The experiment had no value",
        ],
        1,
        "He challenges attribution, not the reported total.",
      ],
      [
        "Which aim requires visitor-history evidence?",
        [
          "Counting opening hours",
          "Reaching people excluded by the old schedule",
          "Printing the weekly total",
        ],
        1,
        "To establish new access, the previous exclusion and visitor identity matter.",
      ],
      [
        "Why is no improvement an unsafe summary?",
        [
          "It extends an unchanged daily average into a judgment of every possible benefit",
          "It understates a proven fall",
          "Tomas proves all aims succeeded",
        ],
        0,
        "A stable average does not rule out increased opportunities.",
      ],
      [
        "Which headline fits the evidence best?",
        [
          "Evenings alone transform our audience",
          "Extra opening coincides with higher weekly visits",
          "Stable daily averages prove total failure",
        ],
        1,
        "Coincides avoids assigning an unresolved cause.",
      ],
    ],
    typing: [
      "Revise the verb only from causes to coincides with: Extra opening causes higher weekly visits.",
      "Extra opening coincides with higher weekly visits",
      "The revision reports association without asserting cause.",
    ],
    pronunciation: [
      [
        "total visits; visits per open day",
        "Nhấn total và per open day, tạo hai nhóm đối chiếu rõ.",
        "Give total and per open day contrastive stress in separate thought groups.",
        "将total与per open day分别成组并对比重读。",
      ],
      [
        "In no sense does a stable average prove failure.",
        "Không tăng tốc ở đảo ngữ; nhấn no sense và failure để phủ định đúng ý.",
        "Do not rush the inversion; stress no sense and failure to target the denied interpretation.",
        "倒装不抢快，重读no sense和failure以锁定被否定解释。",
      ],
    ],
    writing: {
      prompt: [
        "Viết thông báo 120–240 từ, dùng cả hai nguồn, giữ số liệu và sửa tiêu đề quá lời.",
        "Write a 120–240 word public note using both sources, retaining figures and revising the overstated headline.",
        "用两来源写120–240词公开说明，保留数字并修改夸大标题。",
      ],
      model:
        "Additional opening coincided with higher weekly visits during the museum's experiment. The recorded total rose from one hundred and fifty to two hundred. As Celia notes, several visitors welcomed the opportunity to attend after work. That feedback is useful, but it does not establish that the visitors were new to the museum. Tomas also identifies an extra open day and the start of a temporary exhibition. The supplied daily average was unchanged, so the larger weekly total should not be presented as evidence that evening access alone created growth. Equally, a stable average does not show that extra visiting opportunities lacked value. We recommend a further trial with a stated aim: reaching people constrained by the old schedule. It should record visitor history and scheduling barriers while noting concurrent exhibitions. These results are encouraging enough to investigate, but the claim of a new audience remains to be tested.",
      rubric: [
        [
          "Phân biệt lượt và người.",
          "Distinguish visits from visitors.",
          "区分次数与人数。",
        ],
        [
          "Giữ cả kết quả và giải thích cạnh tranh.",
          "Retain the result and competing explanations.",
          "保留结果与竞争解释。",
        ],
        [
          "Tiêu đề không vượt thân bài.",
          "Keep the headline within the body's evidence.",
          "标题不超正文证据。",
        ],
      ],
    },
    speaking: {
      prompt: [
        "Giải thích 100–210 từ vì sao hai ghi chú không nhất thiết mâu thuẫn; đề xuất chỉ số cho một mục tiêu.",
        "Explain in 100–210 words why the notes need not contradict, then propose a measure for one aim.",
        "用100–210词解释两记录未必矛盾，并为一个目标提出指标。",
      ],
      model:
        "Celia and Tomas can both be correct about the figures. The weekly total increased, while the average per open day stayed the same because the museum opened for an extra day. Their disagreement concerns what the increase means. Celia's proposed headline suggests a new audience, but the records do not tell us whether the visitors had attended before. A new exhibition also provides another possible reason for attendance. If our aim is to reach people who cannot use the old schedule, we should ask about that barrier and visitor history. We should not call the experiment either a transformation or a failure on the basis of one measure. Its value depends on the question we are trying to answer.",
      rubric: [
        [
          "Nêu mẫu số rõ trong lời nói.",
          "Make the denominator clear aloud.",
          "口头说明分母。",
        ],
        [
          "Không đồng nhất tương quan và nhân quả.",
          "Do not equate association with causation.",
          "不混同关联与因果。",
        ],
        [
          "Chỉ số gắn mục tiêu đã chọn.",
          "Link the measure to the selected aim.",
          "指标联系所选目标。",
        ],
      ],
    },
    review: [
      [
        "Nhớ ba khái niệm total/per day/first-time và tạo ví dụ khác.",
        "Recall total/per day/first-time and create a new example.",
        "回忆总量、每日、首次并造新例子。",
      ],
      [
        "Sửa một tiêu đề của bạn bằng coincide with rồi nêu dữ liệu còn thiếu.",
        "Revise your own headline with coincide with and name missing data.",
        "用coincide with改自己的标题，指出缺失数据。",
      ],
    ],
  },
  {
    title: [
      "Chuyển chuyên môn thành lời giải thích",
      "Translating expertise for an audience",
      "面向听众解释专业知识",
    ],
    paragraphs: [
      [
        "A town panel asks an engineer to explain a proposed riverside restoration scheme. This is a fictional consultation, and the technical details are invented for language practice. The panel needs enough information to make a considered choice, not a lesson in every specialist term. The problem for the writer is to simplify the explanation while preserving the uncertainty that matters to the decision and the conditions on which a favorable outcome depends.",
        "Một hội đồng thị trấn nhờ kỹ sư giải thích kế hoạch phục hồi ven sông. Đây là tham vấn giả định; chi tiết kỹ thuật được sáng tác để luyện ngôn ngữ. Hội đồng cần đủ thông tin chọn có suy xét, không học mọi thuật ngữ. Người viết cần đơn giản lời giải thích mà giữ bất định ảnh hưởng quyết định và điều kiện để kết quả thuận lợi xảy ra.",
        "镇评议组请工程师解释河岸修复方案。咨询是虚构的，技术细节为语言练习而编。评议组需要足以审慎选择的信息，而非所有专业术语的课程。作者须简化解释，同时保留影响决定的不确定性和有利结果依赖的条件。",
      ],
      [
        "Source A, engineer Leila's briefing, proposes replacing a damaged path and adding planted areas beside it. In the scenario, her estimate assumes that the existing drainage channel remains clear and that maintenance occurs twice each year. She describes the expected improvement as moderate. The report does not promise that the site will remain usable in every kind of weather. A short appendix identifies the assumptions, but these qualifications are absent from the opening summary.",
        "Nguồn A, bản trình bày của kỹ sư Leila, đề nghị thay lối đi hỏng và thêm khu trồng cây bên cạnh. Trong tình huống này, ước tính giả định kênh thoát nước hiện tại thông và bảo dưỡng hai lần mỗi năm. Cô gọi cải thiện dự kiến là vừa phải, không hứa nơi luôn dùng được trong mọi thời tiết. Phụ lục ngắn nêu giả định nhưng tóm tắt mở đầu bỏ các giới hạn ấy.",
        "来源A是工程师Leila的说明，建议换损坏的小路并增种植区。本案例估计假设现有排水渠畅通、每年维护两次。她把预期改善称为适度，并不保证任何天气都可使用。短附录列出假设，但开头摘要未含这些限定。",
      ],
      [
        "Source B, resident advocate Pavel's hearing statement, praises the clearer path but worries about the word 'restoration'. Some residents have interpreted it as a guarantee that previous access problems will disappear. Pavel asks who will maintain the drainage channel and whether the proposed budget covers that work. He is not requesting absolute certainty. He wants the public explanation to include the operational responsibility without which the engineer's estimate may no longer apply.",
        "Nguồn B, phát biểu của đại diện cư dân Pavel, khen lối rõ hơn nhưng lo từ phục hồi. Một số người hiểu là bảo đảm vấn đề tiếp cận cũ biến mất. Pavel hỏi ai bảo dưỡng kênh và ngân sách có bao gồm việc đó không. Anh không đòi chắc chắn tuyệt đối mà muốn giải thích công khai có trách nhiệm vận hành; thiếu nó, ước tính kỹ sư có thể không còn áp dụng.",
        "来源B是居民代表Pavel的听证发言。他赞赏更清晰的小路，却担忧“修复”一词。一些居民把它当成以往通行问题必定消失的保证。他问谁维护排水渠、预算是否覆盖。并非索求绝对确定，而是希望公开说明包括运作责任；没有它，工程师估计可能不再适用。",
      ],
      [
        "The sources reveal a communication gap rather than a simple clash between expertise and public opinion. Leila has supplied conditions, yet the document places them where hurried readers may miss them. Pavel shows why that placement matters. A public summary need not repeat the appendix word for word. It should bring the consequential assumptions forward: the path is expected to improve access, provided that drainage and scheduled maintenance are funded and completed.",
        "Hai nguồn cho thấy khoảng cách truyền đạt chứ không chỉ xung đột chuyên môn với ý dân. Leila nêu điều kiện nhưng đặt nơi người đọc vội dễ bỏ qua. Pavel cho thấy vị trí ấy quan trọng. Tóm tắt công khai không cần lặp từng từ phụ lục; nên đưa giả định hệ quả lên trước: lối đi dự kiến cải thiện tiếp cận với điều kiện thoát nước và bảo dưỡng định kỳ được cấp tiền và thực hiện.",
        "两来源揭示传播缺口，而非专家与公众简单冲突。Leila给出条件，却放在匆忙读者易漏处；Pavel说明位置为何重要。公开摘要无需逐字复制附录，应前置有后果的假设：小路预计改善通行，前提是排水和定期维护得到资金并完成。",
      ],
      [
        "Analogies can assist this explanation, but they require care. Calling the project a repair, like fixing a roof, may communicate that ongoing upkeep still matters. It cannot establish that the river behaves like a building or that the same risks apply. The writer should explicitly mark where the comparison ends. A helpful analogy illuminates one relation; an overextended analogy smuggles additional claims into the explanation under the appearance of familiarity.",
        "So sánh tương tự có thể giúp nhưng cần cẩn thận. Gọi dự án là sửa chữa như sửa mái có thể nói bảo dưỡng liên tục vẫn quan trọng; không chứng minh sông vận hành như tòa nhà hoặc có cùng rủi ro. Người viết nên nói ranh giới so sánh. Tương tự hữu ích làm sáng một quan hệ; kéo quá xa lén đưa nhận định thêm dưới vẻ quen thuộc.",
        "类比有帮助，但须谨慎。把项目比作修屋顶可说明后续维护仍重要，却不能证明河流像建筑运行或风险相同。作者应明确类比终止之处。适当类比照亮一种关系，过度类比则借熟悉感暗带额外主张。",
      ],
      [
        "Before approving the explanation, the panel should check whether a non-specialist can identify the expected benefit, its limit and the person responsible for upkeep. If readers hear only uncertainty, the benefit has been obscured. If they hear only reassurance, the conditions have been concealed. Precision lies in holding both together. The revised summary should therefore offer a usable answer to the public's question while keeping a clear route back to the fuller technical account.",
        "Trước khi thông qua lời giải thích, hội đồng nên kiểm người không chuyên có nhận ra lợi ích dự kiến, giới hạn và người bảo dưỡng không. Chỉ nghe bất định là lợi ích bị che; chỉ nghe trấn an là điều kiện bị giấu. Chính xác là giữ cả hai. Tóm tắt sửa nên trả lời câu hỏi công chúng theo cách dùng được, đồng thời có đường rõ quay lại bản kỹ thuật đầy đủ.",
        "通过说明前，评议组应核查非专业人士能否指出预期好处、限制和维护责任人。若只听见不确定，好处被遮蔽；若只听见保证，条件被隐藏。精确在于同时保留两者。修订摘要应可用地回答公众问题，同时提供通往完整技术报告的清晰路径。",
      ],
    ],
    explanation: [
      "Đơn giản thuật ngữ nhưng giữ giả định ảnh hưởng quyết định; đánh dấu ranh giới của tương tự.",
      "Simplify terminology while preserving decision-relevant assumptions; mark the boundary of an analogy.",
      "简化术语但保留影响决定的假设，并标示类比边界。",
    ],
    objectives: [
      [
        "Giải thích một đề nghị có điều kiện cho người không chuyên.",
        "Explain a conditional proposal to non-specialists.",
        "向非专业人士解释有条件方案。",
      ],
      [
        "Phân biệt hỗ trợ hiểu và chứng minh bằng tương tự.",
        "Distinguish an explanatory analogy from evidence.",
        "区分解释性类比与证据。",
      ],
    ],
    points: [
      {
        title: ["Giả định đặt trước", "Foreground assumptions", "前置假设"],
        explanation: [
          "Expected nói dự kiến, guaranteed nói bảo đảm. Đưa điều kiện vận hành cạnh lợi ích, không chỉ ở phụ lục.",
          "Expected expresses a prediction, guaranteed a promise. Put operational conditions beside the benefit, not solely in an appendix.",
          "expected是预期，guaranteed是保证；运作条件应与好处并列，不仅置于附录。",
        ],
        examples: [
          [
            "Access is expected to improve if maintenance is completed.",
            "Tiếp cận dự kiến tốt hơn nếu bảo dưỡng hoàn tất.",
            "若完成维护，通行预计改善。",
          ],
          [
            "The estimate assumes a clear drainage channel.",
            "Ước tính giả định kênh thoát nước thông.",
            "估计以排水渠畅通为假设。",
          ],
        ],
      },
      {
        title: ["Giới hạn tương tự", "Limit an analogy", "限定类比"],
        explanation: [
          "Like giúp giải thích một mặt; unlike hoặc only in this respect xác định phần không thể suy rộng.",
          "Like clarifies one aspect; unlike or only in this respect identifies where extrapolation stops.",
          "like解释一个方面，unlike或only in this respect标明不能外推处。",
        ],
        examples: [
          [
            "Like a roof repair, it still needs upkeep.",
            "Như sửa mái, nó vẫn cần bảo dưỡng.",
            "像修屋顶一样，它仍需维护。",
          ],
          [
            "The comparison holds only in this respect.",
            "So sánh chỉ đúng ở mặt này.",
            "类比仅在此方面成立。",
          ],
        ],
      },
    ],
    vocabulary: [
      [
        "restoration",
        "phục hồi",
        "work intended to improve a damaged site",
        "修复",
      ],
      ["considered", "có suy xét", "carefully thought through", "审慎的"],
      ["drainage", "thoát nước", "removal or movement of excess water", "排水"],
      [
        "maintenance",
        "bảo dưỡng",
        "work that keeps something functioning",
        "维护",
      ],
      ["moderate", "vừa phải", "limited rather than extreme", "适度的"],
      [
        "qualification",
        "điều kiện hạn chế",
        "a limit placed on a claim",
        "限定",
      ],
      [
        "operational",
        "vận hành",
        "relating to practical functioning",
        "运作的",
      ],
      [
        "consequential",
        "có hệ quả",
        "important for the resulting decision",
        "有后果的",
      ],
      [
        "analogy",
        "tương tự",
        "a comparison used to explain a relation",
        "类比",
      ],
      ["upkeep", "chăm giữ", "ongoing maintenance", "保养"],
      [
        "smuggle a claim",
        "lén đưa nhận định",
        "introduce an unsupported claim indirectly",
        "暗带主张",
      ],
      ["reassurance", "trấn an", "language intended to reduce worry", "安抚"],
    ],
    questions: [
      [
        "What condition does Leila's estimate depend on?",
        [
          "The word restoration being popular",
          "Clear drainage and twice-yearly maintenance",
          "All weather being predictable",
        ],
        1,
        "Source A states both operational assumptions.",
      ],
      [
        "What is Pavel's main demand?",
        [
          "Remove all technical material",
          "Include responsibility and funding for upkeep",
          "Guarantee no uncertainty exists",
        ],
        1,
        "He asks who maintains the channel and whether the budget covers it.",
      ],
      [
        "Why is an appendix alone insufficient here?",
        [
          "Its conditions may be missed by hurried readers",
          "The appendix changes a moderate prediction into a guarantee",
          "The conditions show that maintenance has already occurred",
        ],
        0,
        "Placement matters when the opening suggests an unconditional benefit.",
      ],
      [
        "What can the roof analogy legitimately explain?",
        [
          "The river shares every building risk",
          "Upkeep can remain necessary after improvement",
          "The budget has already been approved",
        ],
        1,
        "The comparison illuminates ongoing maintenance, not identical behavior.",
      ],
      [
        "What would conceal the conditions?",
        [
          "Giving a route to the full report",
          "Presenting only reassurance",
          "Naming who performs upkeep",
        ],
        1,
        "Reassurance without limits turns an estimate into a promise.",
      ],
      [
        "Which revision best combines the sources?",
        [
          "All access problems will disappear",
          "The path may improve access if funded maintenance occurs",
          "No public explanation can be useful",
        ],
        1,
        "It states benefit and consequential assumption together.",
      ],
    ],
    typing: [
      "Replace guaranteed with expected while retaining the passive: Access is guaranteed to improve.",
      "Access is expected to improve",
      "Expected preserves a prediction without inventing a guarantee.",
    ],
    pronunciation: [
      [
        "expected, not guaranteed",
        "Nhấn hai mức cam kết và giữ not rõ.",
        "Contrast the two commitment levels and make not clear.",
        "对比两种承诺程度，not清晰。",
      ],
      [
        "provided that drainage and maintenance are funded",
        "Ngắt trước điều kiện, không tách drainage khỏi maintenance thành hai câu rời.",
        "Pause before the condition without splitting its coordinated requirements into disconnected sentences.",
        "条件前停顿，不把并列要求拆成无关联句。",
      ],
    ],
    writing: {
      prompt: [
        "Viết 120–240 từ cho hội đồng: giải thích lợi ích, điều kiện và trách nhiệm; dùng một tương tự có giới hạn.",
        "Write a 120–240 word panel summary explaining benefit, conditions and responsibility, using one bounded analogy.",
        "写120–240词评议摘要，解释好处、条件、责任并使用一个有界类比。",
      ],
      model:
        "The proposed path replacement is expected to improve access, but it is not a guarantee of usability in every kind of weather. Leila's estimate assumes that the drainage channel stays clear and that maintenance takes place twice a year. These conditions should appear in the public summary rather than only in the appendix. Pavel's question therefore deserves an operational answer: the panel must identify who performs this work and whether the budget covers it. The project is like a roof repair in one limited respect: an improvement can still require ongoing upkeep. This analogy does not mean that a river behaves like a building. I recommend presenting the moderate expected benefit together with the maintenance arrangements, and providing a link to the complete technical account. Readers should leave knowing both what may improve and what must happen for the estimate to remain applicable.",
      rubric: [
        [
          "Giữ đúng mức dự kiến và giới hạn thời tiết.",
          "Preserve the predicted benefit and weather limitation.",
          "保留预期好处与天气限制。",
        ],
        [
          "Nêu người và tiền cho bảo dưỡng.",
          "Identify responsibility and funding for maintenance.",
          "说明维护责任和资金。",
        ],
        [
          "Tương tự có ranh giới rõ.",
          "Give the analogy an explicit boundary.",
          "类比边界明确。",
        ],
      ],
    },
    speaking: {
      prompt: [
        "Giải thích 100–210 từ cho cư dân không chuyên và kiểm tra họ hiểu điều kiện nào.",
        "Explain the proposal in 100–210 words to residents and check their understanding of a condition.",
        "用100–210词向居民解释方案并核查条件理解。",
      ],
      model:
        "The new path should make access better, but the report does not promise that every weather problem will disappear. The estimate depends on a clear drainage channel and maintenance twice a year. Pavel is right to ask who will do that work and how it will be paid for. Think of a roof repair: it can improve a building without removing the need for upkeep. That comparison concerns maintenance only, not how a river behaves. Before approval, I would like the panel to make the responsibility and budget clear in the opening summary. Could you tell me which condition you would check first? That question helps us see whether the explanation has made the practical requirement understandable.",
      rubric: [
        [
          "Tránh bỏ điều kiện khi nói đơn giản.",
          "Do not omit conditions when simplifying aloud.",
          "口头简化不遗漏条件。",
        ],
        [
          "Giữ tốc độ nghe được ở thuật ngữ.",
          "Keep technical terms intelligible at your chosen pace.",
          "术语在所选语速下清楚可懂。",
        ],
        [
          "Có câu kiểm hiểu thực tế.",
          "Include a practical understanding check.",
          "包含实际理解核查。",
        ],
      ],
    },
    review: [
      [
        "Kể lại ba điều người đọc nên biết sau tóm tắt.",
        "Recall the three things a reader should know after the summary.",
        "回忆读完摘要应知的三项信息。",
      ],
      [
        "Tạo tương tự mới và nói rõ nó không chứng minh gì.",
        "Create a new analogy and state what it does not establish.",
        "造新类比，说明它不能证明什么。",
      ],
    ],
  },
  {
    title: [
      "Giải thích mà không né trách nhiệm",
      "Explanation without evasion",
      "解释而不回避责任",
    ],
    paragraphs: [
      [
        "When a community festival is cancelled, an apology must do more than sound regretful. It must distinguish what the organizers could not control from what they could reasonably have prepared for. The two sources in this fictional case are a public statement and an internal review. Their different audiences explain some differences in detail, but audience alone cannot justify concealing a relevant failure. The writer has to combine accountability with an accurate account of uncertainty.",
        "Khi lễ hội cộng đồng bị hủy, lời xin lỗi phải hơn giọng tiếc nuối: phân biệt điều ban tổ chức không kiểm soát với điều có thể chuẩn bị hợp lý. Hai nguồn giả định là tuyên bố công khai và đánh giá nội bộ. Khán giả khác giải thích phần chi tiết khác nhau nhưng không biện minh giấu thất bại liên quan. Người viết phải nối trách nhiệm với mô tả bất định chính xác.",
        "社区节取消时，道歉不应只显得遗憾，还须区分无法控制之事与合理可预备之事。虚构案例两来源是公开声明和内部复盘。受众不同可解释部分细节差异，却不能据此隐瞒相关失误。作者须兼顾问责与准确说明不确定性。",
      ],
      [
        "Source A, the organizing committee's initial statement, says that severe rain forced cancellation and that the decision was taken for visitors' comfort. It adds, 'We apologize if anyone was disappointed', and promises to learn lessons. The statement does not explain when visitors were informed or what alternatives were considered. Its passive description of the decision places the event itself in the foreground while leaving the organizers' choices difficult to examine.",
        "Nguồn A, tuyên bố đầu của ban tổ chức, nói mưa lớn buộc hủy để khách thoải mái. Có câu Chúng tôi xin lỗi nếu ai thất vọng và hứa rút kinh nghiệm, nhưng không nêu lúc báo khách hay phương án đã xét. Cách bị động đưa sự kiện lên trước, khiến lựa chọn của người tổ chức khó xem xét.",
        "来源A是组委会最初声明：大雨迫使取消，决定为游客舒适而作。它说“如果有人失望，我们道歉”，并承诺吸取教训，却不说明何时通知游客、考虑过什么替代方案。被动措辞把事件置于前景，使组织者的选择难以审视。",
      ],
      [
        "Source B, coordinator Jin's internal review, confirms that the rain was unusually heavy in the scenario. However, it also records that the committee had discussed a covered alternative several weeks earlier but had not checked its availability. A decision to cancel was made in the morning, while the public notice was posted only shortly before opening. Jin recommends a named decision contact, a backup-venue check and a clear notification deadline for future events.",
        "Nguồn B, đánh giá nội bộ của điều phối viên Jin, xác nhận mưa nặng bất thường trong tình huống. Nhưng ban đã bàn nơi có mái vài tuần trước mà chưa kiểm còn trống. Quyết định hủy đưa ra buổi sáng, thông báo công khai chỉ đăng gần giờ mở. Jin đề nghị người liên hệ quyết định cụ thể, kiểm nơi dự phòng và hạn báo rõ cho lần sau.",
        "协调员Jin的内部复盘来源B确认本情境雨特别大，但也记录委员会几周前谈过有顶场地，却没查是否可用。上午决定取消，临近开场才发布通知。他建议以后指定决策联系人、核查备用场地并明确通知期限。",
      ],
      [
        "The review does not prove that a covered venue would have saved the festival. It does establish that an available option was never investigated, and that notification lagged behind the decision. A revised apology should preserve this distinction. Organizers need not accept responsibility for controlling the weather. They should accept responsibility for the checks and communication within their remit. Admitting a specific omission is more credible than promising vaguely that nothing similar will ever happen again.",
        "Đánh giá không chứng minh nơi có mái đã cứu được lễ hội; nó xác lập một lựa chọn không được tìm hiểu và báo tin chậm hơn quyết định. Lời xin lỗi sửa cần giữ phân biệt đó. Người tổ chức không phải nhận trách nhiệm điều khiển thời tiết nhưng nên nhận việc kiểm tra và truyền đạt thuộc phạm vi mình. Nhận thiếu sót cụ thể đáng tin hơn hứa mơ hồ sẽ không bao giờ tái diễn.",
        "复盘并未证明有顶场地就能挽救活动，却确立某个选项未调查、通知晚于决策。修订道歉应保留此区别。组织者不须为控制天气负责，应对职责范围内的核查和沟通负责。承认具体遗漏比含糊承诺绝不再发生更可信。",
      ],
      [
        "The phrase 'if anyone was disappointed' also deserves revision. In a context where people travelled to a cancelled event, the conditional can appear to question whether inconvenience occurred. A direct acknowledgment need not exaggerate the consequences: 'We are sorry that we informed you too late' identifies a known failure. An explanation can follow, but it should not cancel the apology by implying that disappointment was unreasonable or that the weather excused every decision.",
        "Cụm nếu ai thất vọng cũng cần sửa. Khi người ta đã đi đến sự kiện bị hủy, điều kiện có thể như nghi ngờ bất tiện có xảy ra. Công nhận trực tiếp không cần phóng đại: Chúng tôi xin lỗi vì báo quá muộn xác định thất bại đã biết. Sau đó có thể giải thích nhưng không xóa xin lỗi bằng ngụ ý thất vọng vô lý hay thời tiết miễn mọi quyết định.",
        "“如果有人失望”也值得修订。当人们已赶去被取消的活动时，条件措辞似乎质疑不便是否发生。直接承认不必夸大后果：“很抱歉我们通知太晚”指出已知失误。随后可解释，但不应暗示失望不合理或天气为所有选择免责，从而抵消道歉。",
      ],
      [
        "The strongest public response would name the delay, state that the backup location was not checked and describe the proposed safeguards as commitments to process rather than guarantees of success. It would say when a further update is expected. Readers may still judge the original decision harshly; an apology cannot demand forgiveness. Its task is to make the account candid and the next steps verifiable, so that trust can rest on observable conduct rather than on an impressive expression of regret.",
        "Phản hồi mạnh nhất nêu chậm trễ, việc chưa kiểm địa điểm dự phòng và các bước bảo vệ như cam kết quy trình chứ không bảo đảm thành công; nói lúc dự kiến cập nhật. Độc giả vẫn có thể đánh giá nặng quyết định cũ; xin lỗi không thể đòi tha thứ. Nó cần bản giải trình thẳng thắn và bước tiếp kiểm được để tin cậy dựa hành vi quan sát chứ không lời tiếc nuối ấn tượng.",
        "最有力的公开回应会指出延迟、未查备用场地，并把保障措施描述为流程承诺而非成功保证，说明何时更新。读者仍可能严厉评价原决定，道歉不能要求原谅。其任务是坦诚说明、让后续可核查，使信任基于可观察行为，而非漂亮的遗憾表达。",
      ],
    ],
    explanation: [
      "Chọn chủ thể rõ khi nói trách nhiệm; tách nguyên nhân ngoài kiểm soát khỏi thiếu sót có thể sửa.",
      "Make agency clear when assigning responsibility; separate uncontrollable causes from remediable omissions.",
      "说明责任时明确行动者，区分不可控原因与可修正遗漏。",
    ],
    objectives: [
      [
        "Đánh giá cách bị động và điều kiện tác động trách nhiệm.",
        "Evaluate how passive and conditional wording affects accountability.",
        "评估被动和条件措辞如何影响问责。",
      ],
      [
        "Viết lời xin lỗi cụ thể có bước kiểm được.",
        "Write a specific apology with verifiable next steps.",
        "写有具体且可核查后续的道歉。",
      ],
    ],
    points: [
      {
        title: [
          "Chủ thể và trách nhiệm",
          "Agency and responsibility",
          "行动者与责任",
        ],
        explanation: [
          "Bị động hợp khi tác nhân không quan trọng; ở xin lỗi, nó có thể che ai quyết và ai phải sửa.",
          "A passive suits an irrelevant agent; in an apology it can conceal who decided and who must act.",
          "行动者不重要时可用被动，道歉中却可能遮蔽谁决定、谁须行动。",
        ],
        examples: [
          [
            "We posted the notice too late.",
            "Chúng tôi đăng thông báo quá muộn.",
            "我们通知发布太晚。",
          ],
          [
            "The notice was delayed, but the committee controlled publication.",
            "Thông báo chậm nhưng ban kiểm soát việc đăng.",
            "通知延迟，但发布由委员会掌控。",
          ],
        ],
      },
      {
        title: [
          "Công nhận không điều kiện",
          "Unconditional acknowledgment",
          "无条件承认",
        ],
        explanation: [
          "Sorry that công nhận sự việc; sorry if có thể đặt nghi vấn. Cam kết bước làm thay vì hứa mọi kết quả.",
          "Sorry that acknowledges an event; sorry if may question it. Commit to actions rather than promise every outcome.",
          "sorry that承认事件，sorry if可能质疑；承诺行动而非一切结果。",
        ],
        examples: [
          [
            "We are sorry that you received late information.",
            "Chúng tôi xin lỗi vì các bạn nhận tin muộn.",
            "很抱歉您收到信息太晚。",
          ],
          [
            "We will check the backup venue before announcing the event.",
            "Chúng tôi sẽ kiểm nơi dự phòng trước khi công bố.",
            "宣布活动前我们会核查备用场地。",
          ],
        ],
      },
    ],
    vocabulary: [
      ["evasion", "né tránh", "avoidance of a relevant responsibility", "回避"],
      [
        "accountability",
        "trách nhiệm giải trình",
        "answerability for decisions",
        "问责",
      ],
      ["foreground", "đưa lên trước", "make prominent", "置于前景"],
      [
        "availability",
        "tình trạng có thể dùng",
        "whether something can be obtained or used",
        "可用性",
      ],
      ["notification", "báo tin", "the act of informing people", "通知"],
      ["lag behind", "chậm hơn", "occur later than something else", "落后于"],
      [
        "remit",
        "phạm vi trách nhiệm",
        "the area of assigned responsibility",
        "职责范围",
      ],
      ["omission", "thiếu sót", "something left undone", "遗漏"],
      ["acknowledgment", "công nhận", "direct recognition of a fact", "承认"],
      [
        "safeguard",
        "biện pháp bảo vệ",
        "a measure intended to prevent a problem",
        "保障措施",
      ],
      ["candid", "thẳng thắn", "open about relevant facts", "坦诚的"],
      ["verifiable", "kiểm chứng được", "capable of being checked", "可核查的"],
    ],
    questions: [
      [
        "Which failure does Source B establish?",
        [
          "Rain could certainly have been prevented",
          "The backup option was not checked and notice was late",
          "A covered venue was definitely available",
        ],
        1,
        "The review establishes process omissions, not a guaranteed alternative outcome.",
      ],
      [
        "What does the passive decision was taken obscure?",
        [
          "Whether the rain was unusually heavy",
          "Who made choices that could be examined",
          "When the weather was expected to improve",
        ],
        1,
        "Agency is relevant to accountability here.",
      ],
      [
        "Why may sorry if be poorly received?",
        [
          "It can seem to question an already experienced inconvenience",
          "It automatically admits every failure",
          "Conditionals are always ungrammatical",
        ],
        0,
        "The conditional may distance the speaker from a known consequence.",
      ],
      [
        "What should the committee not claim?",
        [
          "It controls notification",
          "It failed to check the backup venue",
          "Checking a venue would certainly have saved the event",
        ],
        2,
        "Neither source establishes the counterfactual outcome.",
      ],
      [
        "Which is a verifiable commitment?",
        [
          "Nothing bad will ever happen",
          "We will check the backup venue before announcement",
          "We ask everyone to forgive us",
        ],
        1,
        "A specific process action can be checked.",
      ],
      [
        "What is the apology's appropriate aim?",
        [
          "Demand forgiveness after explanation",
          "Provide a candid account and observable next steps",
          "Prove disappointment was unreasonable",
        ],
        1,
        "The conclusion explicitly rejects demanding forgiveness.",
      ],
    ],
    typing: [
      "Replace if with that and retain every other word: We are sorry if we informed you too late.",
      "We are sorry that we informed you too late",
      "The revised complement acknowledges the stated delay.",
    ],
    pronunciation: [
      [
        "We informed you too late.",
        "Nhấn we và too late khi nhận trách nhiệm, giữ tốc độ bình tĩnh.",
        "Stress we and too late when accepting responsibility, keeping a measured pace.",
        "承担责任时重读we和too late，语速平稳。",
      ],
      [
        "an explanation, not an excuse",
        "Tạo đối chiếu rõ, không dùng giọng mỉa đối với người nghe.",
        "Make the contrast clear without adopting a sarcastic tone toward listeners.",
        "明确对比，不对听众使用讽刺语气。",
      ],
    ],
    writing: {
      prompt: [
        "Viết lời xin lỗi 120–240 từ dựa hai nguồn, nêu trách nhiệm thật và hai bước tiếp không bảo đảm kết quả.",
        "Write a 120–240 word apology based on both sources, stating actual responsibility and two next steps without guaranteeing outcomes.",
        "依据两来源写120–240词道歉，说明实际责任、两个后续步骤，不保证结果。",
      ],
      model:
        "We are sorry that we informed visitors too late about the festival cancellation. The unusually heavy rain explains why the outdoor event could not proceed, but it does not excuse the delay in our notice. We made the decision in the morning and published it only shortly before opening. We also failed to check the covered venue discussed earlier. We cannot say that this alternative would certainly have saved the festival; we should nevertheless have investigated it. For future events, we will name a decision contact, check a backup location before announcement and set a notification deadline. These measures are commitments to improve our process, not guarantees that every disruption can be prevented. We will publish an update on the arrangements before the next event is advertised. We understand that visitors may remain dissatisfied, and we will judge our progress by what we do rather than ask this statement to restore trust on its own.",
      rubric: [
        [
          "Nhận thiếu sót, không nhận kiểm soát thời tiết.",
          "Accept the omissions without claiming control of weather.",
          "承认遗漏，不声称控制天气。",
        ],
        [
          "Không biến giả định về địa điểm thành chắc chắn.",
          "Do not turn the venue counterfactual into certainty.",
          "不把场地反事实变成确定。",
        ],
        [
          "Cam kết có hành động và mốc báo lại.",
          "Include actions and a point for reporting back.",
          "包含行动和更新节点。",
        ],
      ],
    },
    speaking: {
      prompt: [
        "Nói 100–210 từ với người đã đến lễ hội, xin lỗi trực tiếp, giải thích và nêu một cam kết kiểm được.",
        "Address visitors in 100–210 words with a direct apology, an explanation and a checkable commitment.",
        "用100–210词向已到场游客直接道歉、解释并给可核查承诺。",
      ],
      model:
        "I am sorry that our notice reached you too late. We knew in the morning that the outdoor festival would be cancelled, but we did not publish the decision promptly. The heavy rain was outside our control; that communication delay was not. We had also discussed a covered location without checking whether it was available. I cannot promise that it would have solved the problem, but we should have investigated it. Before the next event is announced, we will check the backup venue and name the person responsible for communicating a decision. You may still be disappointed. We are not asking you to treat this explanation as an excuse, and our next update will show what has actually been arranged.",
      rubric: [
        [
          "Xin lỗi nghe rõ, không ngụ ý người nghe vô lý.",
          "Make the apology clear without implying listeners are unreasonable.",
          "道歉清楚，不暗示听众无理。",
        ],
        [
          "Tách nguyên nhân và trách nhiệm bằng nhấn/ngắt.",
          "Separate cause and responsibility through stress and phrasing.",
          "用重音分组区分原因与责任。",
        ],
        [
          "Một cam kết có thể kiểm sau.",
          "Give a commitment that can later be checked.",
          "提供以后可核查的承诺。",
        ],
      ],
    },
    review: [
      [
        "Nhớ một câu bị động che chủ thể và sửa chủ động.",
        "Recall a passive that hides agency and revise it actively.",
        "回忆遮蔽行动者的被动句并改主动。",
      ],
      [
        "Viết khác biệt giữa giải thích và miễn trách nhiệm bằng ví dụ mới.",
        "Explain explanation versus exemption using a new example.",
        "用新例子说明解释与免责的区别。",
      ],
    ],
  },
  {
    title: [
      "Đề xuất dưới giới hạn nguồn lực",
      "A proposal under constraints",
      "资源约束下的提案",
    ],
    paragraphs: [
      [
        "A fictional town transport group has enough staff time for one small service experiment. It can extend an existing bus route on two evenings or improve coordination between the last bus and a community shuttle. The exercise is not a recommendation about any real transport system. It asks how a proposal can make its trade-offs explicit when two desirable options cannot both be funded, and when the people who benefit from them are not identical.",
        "Một nhóm giao thông thị trấn giả định chỉ đủ thời gian nhân viên cho một thử nghiệm nhỏ: kéo dài tuyến buýt hai tối hoặc phối hợp chuyến cuối với xe đưa đón cộng đồng. Bài không khuyên hệ thống thật; nó hỏi cách nêu rõ đánh đổi khi hai lựa chọn tốt không cùng được cấp tiền và người hưởng lợi không giống nhau.",
        "虚构城镇交通组的人员工时只够一次小试验：两晚延长现有公交，或改善末班公交与社区接驳的衔接。练习并非对真实系统的建议，而是问两项好选择无法同时资助、受益者不同之时，如何明确取舍。",
      ],
      [
        "Source A, route planner Ada's memorandum, favors the extension. People finishing late shifts could travel without arranging a separate shuttle booking. The familiar route would also be easier to explain publicly. Ada acknowledges that the bus would still miss one outlying neighborhood. She proposes a four-week trial and asks passengers about journeys they could not previously make. Her case concerns new travel opportunities, not merely the number of people occupying an added bus.",
        "Nguồn A, ghi nhớ của người lập tuyến Ada, chọn kéo dài. Người tan ca muộn đi mà không đặt xe đưa đón riêng; tuyến quen còn dễ giải thích công khai. Ada nhận buýt vẫn bỏ một khu xa, đề nghị thử bốn tuần và hỏi hành trình trước không đi được. Lập luận nói cơ hội đi mới, không chỉ số người ngồi trên chuyến thêm.",
        "线路规划员Ada的来源A偏向延长。晚班下班者不用另订接驳，熟悉路线也易公开说明。她承认仍漏一个偏远社区，建议试四周并问乘客以前无法完成的行程。论点是新出行机会，不仅新增公交上坐了多少人。",
      ],
      [
        "Source B, shuttle organizer Kofi's response, favors coordinated departures. The shuttle already reaches the outlying neighborhood, but passengers sometimes miss it when the last bus is delayed. Adjusting its departure could therefore help people whom the extension would not reach. Kofi concedes that a booking system is less convenient than simply boarding a bus. He asks the group to consider reliability and geographic coverage alongside ease of use, rather than choosing the option with the clearest publicity slogan.",
        "Nguồn B, phản hồi của người tổ chức xe đưa đón Kofi, chọn phối hợp giờ chạy. Xe đã đến khu xa nhưng khách đôi lúc lỡ khi buýt cuối chậm. Đổi giờ có thể giúp người kéo tuyến không đến. Kofi nhận đặt chỗ kém tiện hơn lên buýt trực tiếp; muốn xét tin cậy và phủ địa lý cùng dễ dùng, thay vì chọn khẩu hiệu quảng bá rõ nhất.",
        "接驳组织者Kofi的来源B支持协调发车。接驳已覆盖偏远社区，但末班公交延误时乘客会错过，调整发车可帮助延长线路覆盖不到的人。他承认预订不如直接上公交方便，要求同时考虑可靠性、地理覆盖和易用性，不按最清楚的宣传口号选择。",
      ],
      [
        "A proposal that lists only its preferred option's benefits hides the opportunity cost. Extending the route would consume the staff time available for improving the connection; coordinating the shuttle would leave some late-shift travelers with a booking requirement. Neither consequence proves that the corresponding option is unacceptable. It does mean that the report should identify who remains disadvantaged and explain why the chosen benefit takes priority for the trial's stated purpose.",
        "Đề xuất chỉ liệt kê lợi ích phương án thích sẽ giấu chi phí cơ hội. Kéo tuyến dùng thời gian dành cải thiện nối chuyến; phối hợp xe vẫn để người tan ca chịu đặt chỗ. Không hệ quả nào chứng minh phương án không chấp nhận được, nhưng báo cáo phải nêu ai còn thiệt và giải thích vì sao lợi ích chọn ưu tiên theo mục tiêu thử nghiệm.",
        "只列偏好方案好处会隐瞒机会成本。延长线路占用改善衔接的工时；协调接驳则让一些晚班旅客仍须预订。两种后果都不证明相应方案不可接受，却要求报告指出谁仍不利，并解释按试验目标为何优先某种好处。",
      ],
      [
        "The group might choose connection reliability as the first trial's objective because the scenario identifies repeated missed shuttles. It should then record missed connections and completed journeys in the outlying area. A bus extension could be considered in a later trial with a different objective. This sequence is defensible only if the report describes it as a prioritization under a constraint, not as proof that the other need is trivial or permanently resolved.",
        "Nhóm có thể chọn tin cậy nối chuyến trước vì tình huống nêu lỡ xe lặp lại; khi đó ghi chuyến lỡ và hành trình hoàn tất ở khu xa. Kéo buýt có thể xét thử sau theo mục tiêu khác. Trình tự chỉ có căn cứ nếu báo cáo gọi ưu tiên dưới giới hạn, không chứng minh nhu cầu kia nhỏ hay được giải quyết mãi.",
        "组方可先试衔接可靠性，因为案例指出反复错过接驳；应记录错接及偏远区完成行程。公交延长可在不同目标的后续试验考虑。只有把此称为约束下的优先安排，而非证明另一需求微不足道或永久解决，顺序才可辩护。",
      ],
      [
        "The conclusion should state a choice, a reason, a cost and a review point. It could recommend testing coordinated departures while publishing the remaining limitation for late-shift travelers. A report that ends with 'both sides have valid concerns' has performed analysis but not made a decision. A report that erases the losing option has made a decision without adequate analysis. Advanced persuasive writing must resist both temptations and show how the chosen action could be revised if the expected benefit does not materialize.",
        "Kết luận nên nêu lựa chọn, lý do, giá phải trả và mốc xem lại. Có thể thử phối hợp giờ chạy và công bố giới hạn còn cho người tan ca. Kết bằng hai phía đều có lo ngại đúng là phân tích nhưng chưa quyết; xóa phương án không chọn là quyết thiếu phân tích. Viết thuyết phục nâng cao tránh cả hai và chỉ cách sửa hành động nếu lợi ích dự kiến không thành.",
        "结论应说选择、理由、代价和复查节点。可建议试协调发车，同时公布晚班旅客仍受的限制。“双方都有合理顾虑”只分析未决定；抹去未选方案则决定却分析不足。高级说服写作须抗拒两者，说明预期好处未实现时如何修订行动。",
      ],
    ],
    explanation: [
      "Đề xuất mạnh nêu đánh đổi và mục tiêu ưu tiên, không chỉ danh sách lợi ích; cấu trúc song song làm so sánh công bằng.",
      "A strong proposal names trade-offs and a priority objective, not only benefits; parallel structure makes comparison fair.",
      "有力提案说明取舍和优先目标，不仅列好处；平行结构使比较公平。",
    ],
    objectives: [
      [
        "So sánh phương án theo một giới hạn chung.",
        "Compare options under a common constraint.",
        "在共同约束下比较方案。",
      ],
      [
        "Viết quyết định có chi phí và mốc sửa.",
        "Write a decision with a cost and revision point.",
        "写含代价和修订节点的决定。",
      ],
    ],
    points: [
      {
        title: ["Đánh đổi được ghi rõ", "Explicit trade-offs", "明确取舍"],
        explanation: [
          "Whereas đối chiếu hai hệ quả; nêu cả điều đạt và điều còn thiếu cho từng cách.",
          "Whereas contrasts consequences; state both what each option achieves and what it leaves unmet.",
          "whereas对比后果；写明各方案所得和未满足部分。",
        ],
        examples: [
          [
            "The extension removes booking, whereas coordination improves the connection.",
            "Kéo tuyến bỏ đặt chỗ, còn phối hợp cải thiện nối chuyến.",
            "延长免预订，而协调改善衔接。",
          ],
          [
            "Choosing one trial delays investigation of the other.",
            "Chọn một thử nghiệm hoãn tìm hiểu cách kia.",
            "选一试验会推迟调查另一方案。",
          ],
        ],
      },
      {
        title: [
          "Kết luận có quyết định",
          "A decisive conclusion",
          "有决定的结论",
        ],
        explanation: [
          "Recommend theo sau hành động cụ thể; while có thể giữ giới hạn trong cùng kết luận.",
          "Recommend should introduce a specific action; while can retain the limitation in the same conclusion.",
          "recommend后给具体行动，while可在同一结论保留限制。",
        ],
        examples: [
          [
            "We recommend coordinated departures while retaining a later review of extension.",
            "Đề nghị phối hợp giờ và giữ xem xét kéo tuyến sau.",
            "建议协调发车，同时保留后续延长评估。",
          ],
          [
            "If missed connections persist, revise the arrangement.",
            "Nếu lỡ nối chuyến tiếp diễn, sửa bố trí.",
            "若仍错接，修订安排。",
          ],
        ],
      },
    ],
    vocabulary: [
      ["constraint", "giới hạn", "a restriction on available choices", "约束"],
      ["extension", "kéo dài", "an addition to a service", "延长"],
      ["shuttle", "xe đưa đón", "a service connecting short routes", "接驳车"],
      ["outlying", "xa trung tâm", "distant from the central area", "偏远的"],
      ["departure", "giờ khởi hành", "the leaving of a vehicle", "出发"],
      [
        "geographic coverage",
        "phủ địa lý",
        "the area a service reaches",
        "地理覆盖",
      ],
      [
        "opportunity cost",
        "chi phí cơ hội",
        "the foregone alternative when choosing",
        "机会成本",
      ],
      [
        "corresponding",
        "tương ứng",
        "relating to the matching option",
        "相应的",
      ],
      ["prioritization", "xếp ưu tiên", "ranking needs for action", "优先安排"],
      ["trivial", "không đáng kể", "of little importance", "微不足道的"],
      ["materialize", "thành hiện thực", "occur as expected", "实现"],
      ["trade-off", "đánh đổi", "a benefit gained at another cost", "取舍"],
    ],
    questions: [
      [
        "What is the common constraint?",
        [
          "The group has staff time for one small experiment",
          "Both options must run permanently",
          "Only the familiar route can be explained publicly",
        ],
        0,
        "The scenario limits the available staff time.",
      ],
      [
        "Who may benefit from coordination but not extension?",
        [
          "Only publicity writers",
          "People in the outlying neighborhood",
          "Every traveler regardless of location",
        ],
        1,
        "The shuttle already reaches an area the bus would miss.",
      ],
      [
        "What does Kofi concede?",
        [
          "Booking is less convenient than direct boarding",
          "Geography is irrelevant",
          "The extension has no advantages",
        ],
        0,
        "He recognizes a real disadvantage of his preferred method.",
      ],
      [
        "What would hide opportunity cost?",
        [
          "Naming the delayed alternative",
          "Listing only the selected option's benefits",
          "Publishing remaining limitations",
        ],
        1,
        "The foregone use of staff time must be visible.",
      ],
      [
        "Which evidence matches a reliability objective?",
        [
          "Missed connections and completed outlying journeys",
          "The number of publicity slogans",
          "Only the familiarity of the bus name",
        ],
        0,
        "The measure must concern the stated problem.",
      ],
      [
        "Why is both sides have valid concerns insufficient as a conclusion?",
        [
          "It makes every source false",
          "It recognizes concerns without choosing an action",
          "It specifies the review date",
        ],
        1,
        "The analysis still needs a bounded decision.",
      ],
    ],
    typing: [
      "Use whereas to connect the exact clauses: The extension removes booking / coordination improves connections.",
      "The extension removes booking whereas coordination improves connections",
      "Whereas marks the contrasting benefits.",
    ],
    pronunciation: [
      [
        "a choice, a reason, a cost and a review point",
        "Đọc danh sách theo bốn nhóm, không làm cost biến mất vì đọc nhẹ.",
        "Read the four items as distinct groups, keeping cost perceptible.",
        "四项分别成组，cost不能因弱读消失。",
      ],
      [
        "whereas coordination improves the connection",
        "Nhấn coordination và connection để người nghe hiểu mặt đối chiếu.",
        "Stress coordination and connection to clarify the contrast.",
        "重读coordination和connection以明确对比。",
      ],
    ],
    writing: {
      prompt: [
        "Viết đề xuất 120–240 từ chọn một thử nghiệm, tổng hợp Ada/Kofi, nêu chi phí cơ hội và tiêu chí sửa.",
        "Write a 120–240 word proposal choosing one trial, synthesizing Ada/Kofi and naming opportunity cost and a revision criterion.",
        "写120–240词提案选一试验，综合Ada/Kofi并说明机会成本、修订标准。",
      ],
      model:
        "I recommend testing coordinated shuttle departures first, with reliability in the outlying neighborhood as the stated objective. Kofi identifies repeated missed connections, and the shuttle reaches people whom the proposed bus extension would still miss. Ada's extension has a genuine advantage: late-shift passengers could board directly without a separate booking. Selecting coordination does not make that need unimportant. It means delaying its investigation because staff time allows only one experiment. The trial should record missed connections and completed journeys, while asking whether the booking process prevents use. At the review point, continuing coordination should depend on an actual improvement in reliability rather than on favorable publicity. If missed connections persist, the arrangement should be revised. The group should also publish the unresolved limitation for other late-shift travelers and identify a later opportunity to consider extension. This is a priority choice under a constraint, not a claim that one proposal settles every travel need.",
      rubric: [
        [
          "Nêu ai đạt lợi ích và ai còn thiếu.",
          "Name who benefits and whose need remains unmet.",
          "说明谁受益、谁仍未满足。",
        ],
        [
          "Công nhận ưu điểm phương án không chọn.",
          "Acknowledge the unselected option's real advantage.",
          "承认未选方案的真实优点。",
        ],
        [
          "Chỉ số và điều kiện sửa gắn mục tiêu.",
          "Tie measures and revision conditions to the objective.",
          "指标与修订条件联系目标。",
        ],
      ],
    },
    speaking: {
      prompt: [
        "Bảo vệ lựa chọn trong 100–210 từ, trả lời người hỏi vì sao không chọn phương án kia.",
        "Defend the choice in 100–210 words, answering why the other option was not selected.",
        "用100–210词维护选择，回答为何未选另一方案。",
      ],
      model:
        "I would begin with coordinated departures because our first objective is reducing missed connections in the outlying area. The shuttle already reaches that neighborhood, whereas the bus extension would not. This is not a claim that Ada's idea lacks value. Direct boarding would be easier for late-shift workers, and coordination still leaves them with a booking requirement. We cannot run both trials with the staff time available, so choosing one has a real cost. I would review completed journeys and missed connections after the trial, not judge success by publicity alone. If reliability does not improve, we should revise the arrangement. The extension should remain an option for a later trial with its own objective.",
      rubric: [
        [
          "Có lý do ưu tiên chứ không phủ nhận người khác.",
          "Give a reason for priority without dismissing others.",
          "说明优先理由而不否定他人。",
        ],
        [
          "Nhấn mặt đánh đổi rõ.",
          "Make the trade-off audible.",
          "口头取舍清楚。",
        ],
        [
          "Giữ khả năng xem lại quyết định.",
          "Keep the decision open to review.",
          "保留复查决定的可能。",
        ],
      ],
    },
    review: [
      [
        "Nhớ chi phí cơ hội của từng cách.",
        "Recall each option's opportunity cost.",
        "回忆各方案机会成本。",
      ],
      [
        "Tạo kết luận bốn phần cho một lựa chọn khác.",
        "Create a four-part conclusion for another choice.",
        "为另一选择写四部分结论。",
      ],
    ],
  },
  {
    title: [
      "Khung ngôn từ định hình tranh luận",
      "How a frame shapes an argument",
      "措辞框架如何塑造论证",
    ],
    paragraphs: [
      [
        "An empty railway building is the subject of a fictional neighborhood debate. One group wants a commercial workshop there; another proposes a shared community room. The sources below are opinion pieces rather than neutral inventories of the building's possible uses. Their facts overlap, but their chosen labels invite readers to value those facts differently. A critical reader must notice the invitation without assuming that persuasive language makes every underlying claim false.",
        "Một tòa nhà đường sắt trống là đề tài tranh luận khu phố giả định. Một nhóm muốn xưởng thương mại, nhóm kia phòng cộng đồng. Nguồn dưới là bài ý kiến, không phải bảng trung lập về mọi cách dùng. Sự kiện trùng nhau nhưng nhãn từ khiến người đọc đánh giá khác. Đọc phê bình nhận ra lời mời ấy mà không mặc định ngôn ngữ thuyết phục làm mọi nhận định sai.",
        "闲置铁路建筑成为虚构街区争论主题。一组想开商业工坊，另一组提共享社区室。下列来源是评论文章，非中立用途清单。事实重叠，但选用标签邀请读者不同评价。批判读者须注意这种邀请，不能假定说服措辞使所有基础主张为假。",
      ],
      [
        "Source A, an editorial by workshop advocate Grace, calls the building 'dead space'. She says paid work could bring regular activity and support repairs. The editorial describes the workshop as giving the site a future rather than preserving it as a monument to inactivity. Grace acknowledges that some current informal meetings would need another location. Her central contrast is between visible productive use and an absence of activity which her language presents as waste.",
        "Nguồn A, xã luận của người ủng hộ xưởng Grace, gọi nhà là không gian chết. Cô nói việc có trả tiền tạo hoạt động đều và hỗ trợ sửa; xưởng cho địa điểm tương lai thay vì tượng đài bất động. Grace nhận vài cuộc họp không chính thức phải chuyển. Đối chiếu chính là dùng có năng suất thấy được với thiếu hoạt động mà lời cô trình bày như lãng phí.",
        "工坊支持者Grace的社论来源A称建筑为“死空间”。她说有偿工作能带来定期活动并支持维修，把工坊描为赋予未来，而非保留为无所作为的纪念碑。她承认一些非正式聚会需迁址。核心对比是可见生产使用与被其语言呈现为浪费的无活动状态。",
      ],
      [
        "Source B, community organizer Mateo's column, calls the same site a 'common room waiting to open'. He argues that meetings, rehearsals and informal support have value even when no product is sold. A shared room would require volunteer coordination and a repair fund, both of which his group has only begun to organize. Mateo criticizes the assumption that an activity counts as productive only if it generates direct income. His frame makes availability to residents the primary benefit.",
        "Nguồn B, bài của tổ chức viên Mateo, gọi nơi ấy phòng chung chờ mở. Anh nói họp, tập diễn và giúp nhau có giá trị dù không bán sản phẩm. Phòng chung cần điều phối tình nguyện và quỹ sửa, nhóm mới bắt đầu tổ chức. Mateo chỉ trích giả định chỉ tạo thu nhập trực tiếp mới có năng suất. Khung của anh lấy khả năng cư dân sử dụng làm lợi ích chính.",
        "社区组织者Mateo的专栏来源B把同一场地称为“等待开放的公共客厅”。他说会议、排练、互助即使不卖产品也有价值。共享室需志愿协调和维修基金，小组才开始筹划。他批评只有直接创收才算生产性的假设；其框架把居民可用性当主要好处。",
      ],
      [
        "Neither label describes the complete situation. 'Dead space' obscures existing informal use, while 'waiting to open' can obscure the work required to operate a shared room. The images guide attention toward different omissions. Rejecting both metaphors would not remove the value judgment from the decision; a plain list of activities would still require a view about which benefits matter. The task is to make those judgments visible and compare the practical commitments attached to them.",
        "Không nhãn nào mô tả hết. Không gian chết che sử dụng không chính thức hiện có; chờ mở có thể che công vận hành phòng chung. Hình ảnh hướng chú ý tới chỗ bỏ sót khác. Bỏ cả hai ẩn dụ không xóa phán đoán giá trị; danh sách hoạt động đơn giản vẫn cần chọn lợi ích quan trọng. Cần làm phán đoán lộ ra và so cam kết thực tế kèm nó.",
        "标签都不完整。“死空间”遮蔽现有非正式使用，“等待开放”可遮蔽运营共享室的工作。意象把注意力导向不同遗漏。拒绝两个比喻也不能消除价值判断；朴素活动清单仍须判断何种好处重要。任务是显明判断，比较其实际承诺。",
      ],
      [
        "A fair response to Grace would ask how displaced meetings would be accommodated, rather than accuse her of valuing only money. A fair response to Mateo would ask how volunteers and repairs would be sustained, rather than dismiss community activity as idleness. These questions take each proposal seriously enough to examine its implications. They also avoid accepting the opponent's most hostile description as the starting point for the discussion.",
        "Đáp công bằng Grace hỏi nơi cho cuộc họp chuyển đi, không buộc tội chỉ quý tiền. Đáp Mateo hỏi duy trì tình nguyện và sửa ra sao, không gọi hoạt động cộng đồng là lười. Câu hỏi coi đề nghị nghiêm túc để xét hệ quả và tránh lấy mô tả thù địch nhất của đối phương làm điểm bắt đầu.",
        "公平回应Grace应问迁出的聚会如何安置，而非指她只重金钱；回应Mateo应问志愿者和维修如何持续，而非把社区活动说成懒散。问题认真审视各提案含义，也避免以对方最敌对描述为讨论起点。",
      ],
      [
        "A balanced editorial could therefore acknowledge two meanings of productive use, identify the unfulfilled commitments and ask for comparable operating plans. It need not pretend that the options express identical values. It should show readers where the value disagreement begins and where practical evidence could still help. The point of analyzing a frame is not to outlaw imagery. It is to prevent a memorable phrase from doing the work that reasons, acknowledged costs and an implementable plan should do.",
        "Xã luận cân bằng có thể nhận hai nghĩa sử dụng có ích, xác định cam kết chưa hoàn thành và xin kế hoạch vận hành so được. Không cần giả vờ các cách mang giá trị giống nhau, mà chỉ chỗ bất đồng giá trị bắt đầu và nơi bằng chứng thực tế còn giúp. Phân tích khung không cấm hình ảnh; nó ngăn cụm đáng nhớ làm việc đáng ra do lý do, chi phí công nhận và kế hoạch khả thi làm.",
        "平衡社论可承认两种生产性使用含义，指出未履行承诺并要求可比较运营计划。不必假装两选项价值相同，应展示价值分歧起点及实际证据仍能帮助处。分析框架不是禁用意象，而是不让好记短语代替理由、承认的代价和可实施计划。",
      ],
    ],
    explanation: [
      "Ẩn dụ định hướng chú ý, không tự chứng minh hay bác sự kiện. Phân tích chỗ làm nổi và chỗ che.",
      "Metaphors direct attention without proving or refuting facts. Analyze what a frame foregrounds and obscures.",
      "比喻引导注意，不自证或反驳事实；分析框架凸显与遮蔽什么。",
    ],
    objectives: [
      [
        "Giải thích giá trị được ngầm chọn trong nhãn từ.",
        "Explain the value choice implicit in a label.",
        "解释标签隐含的价值选择。",
      ],
      [
        "Phản hồi bằng câu hỏi thực tế thay vì nhãn thù địch.",
        "Respond through practical questions rather than hostile labels.",
        "以实际问题而非敌对标签回应。",
      ],
    ],
    points: [
      {
        title: ["Dấu hiệu lập trường", "Stance markers", "立场标记"],
        explanation: [
          "Calls/describes as đánh dấu lời của tác giả; đừng viết nhãn đánh giá như sự thật của bạn.",
          "Calls/describes as attributes the author's label; do not present an evaluative label as your own settled fact.",
          "calls/describes as归属作者标签，不将评价当自己的已定事实。",
        ],
        examples: [
          [
            "Grace describes the building as dead space.",
            "Grace mô tả nhà là không gian chết.",
            "Grace把建筑描述为死空间。",
          ],
          [
            "Mateo frames availability as the primary benefit.",
            "Mateo đặt khả năng sử dụng làm lợi ích chính.",
            "Mateo把可用性框为主要好处。",
          ],
        ],
      },
      {
        title: [
          "Phê bình mà không hạ thấp",
          "Critique without dismissal",
          "批评而不贬低",
        ],
        explanation: [
          "Rather than đổi từ buộc tội sang câu hỏi có thể trả lời; giữ giá trị đối phương trước kiểm kế hoạch.",
          "Rather than shifts from accusation to an answerable question; retain the opposing value while examining the plan.",
          "rather than将指责改为可答问题，审查计划时保留对方价值。",
        ],
        examples: [
          [
            "Ask how repairs will be sustained rather than call the plan idle.",
            "Hỏi duy trì sửa thế nào thay vì gọi kế hoạch lười.",
            "问维修如何持续，而非称计划懒散。",
          ],
          [
            "The image is persuasive, but it does not supply an operating plan.",
            "Hình ảnh thuyết phục nhưng không cho kế hoạch vận hành.",
            "意象有说服力，却未提供运营方案。",
          ],
        ],
      },
    ],
    vocabulary: [
      [
        "frame",
        "khung diễn giải",
        "a perspective organizing interpretation",
        "框架",
      ],
      ["editorial", "xã luận", "an opinion article", "社论"],
      ["monument", "tượng đài", "an enduring symbol or structure", "纪念碑"],
      ["inactivity", "bất động", "absence of activity", "无活动"],
      ["rehearsal", "tập diễn", "practice before a performance", "排练"],
      ["generate", "tạo ra", "produce a result", "产生"],
      ["obscure", "che khuất", "make less visible or clear", "遮蔽"],
      ["metaphor", "ẩn dụ", "imagery applying one idea to another", "隐喻"],
      ["displace", "dời đi", "remove from a current location", "迁出"],
      ["idleness", "nhàn rỗi vô ích", "absence of useful activity", "闲散"],
      ["implicit", "ngầm", "not stated directly", "隐含的"],
      [
        "implementable",
        "thực hiện được",
        "capable of being put into practice",
        "可实施的",
      ],
    ],
    questions: [
      [
        "What does dead space foreground?",
        [
          "Existing informal meetings",
          "The apparent absence of productive activity",
          "The completed volunteer repair plan",
        ],
        1,
        "Grace's contrast presents inactivity as waste.",
      ],
      [
        "What may waiting to open conceal?",
        [
          "The work needed to sustain coordination and repairs",
          "The existence of income-generating work",
          "The building's location alone",
        ],
        0,
        "Mateo's group has only begun organizing those commitments.",
      ],
      [
        "Why not simply remove every metaphor?",
        [
          "Without metaphors the choice becomes free of values",
          "Plain descriptions still require judgments about benefits",
          "Both proposals already use identical operating criteria",
        ],
        1,
        "The value choice survives plain wording.",
      ],
      [
        "Which question treats Grace fairly?",
        [
          "Why do you care only about money?",
          "How will displaced meetings be accommodated?",
          "Why must all community use end?",
        ],
        1,
        "It examines a consequence without inventing her motive.",
      ],
      [
        "Where can practical evidence help?",
        [
          "Comparing credible operating plans and unfulfilled commitments",
          "Proving both values are identical",
          "Selecting the most hostile label",
        ],
        0,
        "Plans can inform decisions even when values differ.",
      ],
      [
        "What is the main warning?",
        [
          "Imagery is always dishonest",
          "Memorable language should not substitute for reasons and a workable plan",
          "Community activity cannot be productive",
        ],
        1,
        "The conclusion permits imagery but limits its argumentative role.",
      ],
    ],
    typing: [
      "Attribute the label with describes as: Grace / describes / the building / as / dead space.",
      "Grace describes the building as dead space",
      "Attribution separates the author's frame from the summarizer's fact claim.",
    ],
    pronunciation: [
      [
        "productive use; community use",
        "Nhấn phần định nghĩa khác của productive, không dùng giọng chế giễu ở community.",
        "Highlight the differing meanings of productive without mocking community use.",
        "凸显productive不同含义，不嘲讽community use。",
      ],
      [
        "what the frame foregrounds and what it obscures",
        "Tạo hai vế nhịp tương ứng, nhấn foregrounds/obscures.",
        "Use matched phrasing and stress foregrounds and obscures.",
        "两部分节奏对应，重读foregrounds/obscures。",
      ],
    ],
    writing: {
      prompt: [
        "Viết xã luận 120–240 từ so hai khung, nêu chỗ bỏ sót và hai câu hỏi kiểm kế hoạch.",
        "Write a 120–240 word editorial comparing frames, omissions and two questions for testing the plans.",
        "写120–240词社论，比较框架、遗漏并提两项检验计划的问题。",
      ],
      model:
        "The railway building is neither simply dead space nor a community room that can open without preparation. Grace's phrase directs attention to regular paid activity and the resources it might bring for repairs. Mateo's phrase values residents' access to meetings, rehearsals and support even when no product is sold. These are different meanings of productive use, not evidence that one side has no legitimate concern. Each frame also obscures a commitment. Grace should explain where displaced informal meetings would go. Mateo should explain how volunteer coordination and the repair fund would be sustained. The committee should request comparable operating plans before letting either image settle the choice. Practical evidence may not erase the value disagreement, but it can show which proposal can deliver its promised benefit and at what cost. A memorable label can help readers understand a position; it should not replace the work of making that position feasible.",
      rubric: [
        [
          "Quy nhãn đúng nguồn, không dùng như sự thật trung lập.",
          "Attribute labels instead of treating them as neutral facts.",
          "归属标签，不作中立事实。",
        ],
        [
          "Nêu thiếu sót cả hai khung.",
          "Identify an omission in each frame.",
          "指出两框架各一遗漏。",
        ],
        [
          "Câu hỏi thực tế không gán động cơ.",
          "Ask practical questions without inventing motives.",
          "提实际问题，不编动机。",
        ],
      ],
    },
    speaking: {
      prompt: [
        "Giải thích 100–210 từ cho nhóm tranh luận vì sao một nhãn không đủ quyết định và cần thông tin gì.",
        "Explain in 100–210 words why a label cannot settle the debate and what information is needed.",
        "用100–210词解释标签为何不能定争论及需要何种信息。",
      ],
      model:
        "Both labels invite us to notice something real, but neither gives a complete account. Dead space highlights the lack of regular paid work while overlooking existing informal use. A common room waiting to open highlights residents' access while making the necessary coordination sound easier than it may be. We do not need to ban those images. We need to ask what each proposal must actually do. Where would the current meetings go if the workshop opened? How would volunteers and repairs be sustained if the room stayed shared? Comparable operating plans would help us judge those commitments. They would not make our values identical, but they would stop a vivid phrase from standing in for an implementable decision.",
      rubric: [
        [
          "Nêu cả ích và giới hạn của hình ảnh.",
          "State both the use and the limit of imagery.",
          "说明意象的作用和界限。",
        ],
        [
          "Giữ giọng tôn trọng hai phía.",
          "Maintain respect for both positions.",
          "尊重两种立场。",
        ],
        [
          "Thông tin cần thêm gắn quyết định.",
          "Link missing information to the decision.",
          "缺失信息联系决定。",
        ],
      ],
    },
    review: [
      [
        "Không nhìn bài, nêu một từ đổi đánh giá nhưng không đổi sự kiện.",
        "Without the text, name a word that changes evaluation without changing facts.",
        "不看文章，举改变评价但不改事实的词。",
      ],
      [
        "Đổi nhãn thù địch thành câu hỏi trả lời được.",
        "Turn a hostile label into an answerable question.",
        "将敌对标签改成可答问题。",
      ],
    ],
  },
  {
    title: [
      "Độ tin chắc không phải độ chính xác",
      "Confidence is not accuracy",
      "信心并非准确性",
    ],
    paragraphs: [
      [
        "A club is preparing an academic-style summary of two fictional studies about learning to identify plants. The details are invented, and no botanical guidance is offered. The source texts report different outcomes and use different methods. An effective synthesis must identify those differences before deciding whether the findings conflict. It must also distinguish what participants say about their experience from what an independent assessment can show about their performance.",
        "Một câu lạc bộ chuẩn bị tóm tắt theo văn phong học thuật về hai nghiên cứu giả định học nhận cây. Chi tiết được sáng tác, không hướng dẫn thực vật. Các nguồn báo kết quả và dùng phương pháp khác; tổng hợp phải chỉ khác biệt trước khi xét mâu thuẫn, đồng thời tách lời người tham gia về trải nghiệm khỏi đánh giá độc lập về năng lực làm bài.",
        "俱乐部准备学术风格摘要，讨论两项学习辨认植物的虚构研究。细节为编写，并非植物学指导。来源报告不同结果、使用不同方法。综合须先辨差异再判断冲突，还须区分参与者对体验的自述与独立评估对表现的证明。",
      ],
      [
        "Source A, researcher Signe's interview report, follows thirty hobby learners after a guided walk. Most describe feeling more confident about recognizing common plants. Several value the chance to discuss uncertain observations with an instructor. The interviews do not include a scored identification task. Signe concludes that guided discussion may support confidence and engagement. Her report explicitly leaves the relationship between this reported confidence and actual identification accuracy for further investigation.",
        "Nguồn A, báo cáo phỏng vấn của Signe, theo ba mươi người học sở thích sau chuyến đi hướng dẫn. Đa số tự tin hơn nhận cây thường gặp; vài người quý trao đổi quan sát chưa chắc với hướng dẫn viên. Không có bài nhận dạng chấm điểm. Signe kết luận trao đổi có thể hỗ trợ tự tin và tham gia, để quan hệ giữa tự tin báo lại với độ chính xác cho tìm hiểu tiếp.",
        "研究者Signe的访谈报告来源A在导览后跟进三十位兴趣学习者。多数说更有信心认常见植物，几位重视与指导员讨论不确定观察。访谈没有评分辨认题。她结论是讨论或支持信心和投入，并明确把自述信心与实际准确性的关系留待研究。",
      ],
      [
        "Source B, researcher Arlo's task report, compares identification responses before and after a short independent reading session. The scenario's scores show little change. Arlo notes that the task used unfamiliar images and that learners had no opportunity to ask questions. He concludes that reading alone did not produce a clear immediate improvement on that task. He does not conclude that guided walks are ineffective, nor that learners felt no more engaged after reading.",
        "Nguồn B, báo cáo nhiệm vụ của Arlo, so câu trả lời trước/sau đọc độc lập ngắn. Điểm giả định ít đổi; bài dùng hình lạ, người học không hỏi được. Anh kết luận chỉ đọc không tạo cải thiện tức thời rõ trên bài đó, không kết luận đi có hướng dẫn vô hiệu hoặc đọc không tăng hứng thú.",
        "研究者Arlo的任务报告来源B比较短暂独立阅读前后辨认回答，情境分数变化小。他指出使用陌生图片、学习者无提问机会。他只结论单独阅读未在该任务产生明确即时改善，不结论导览无效，也不说阅读后投入未增。",
      ],
      [
        "The findings are therefore not direct opposites. One study concerns reported confidence after interactive activity; the other concerns scored accuracy after independent reading. Treating both as measures of 'learning' erases differences in method, activity and outcome. This does not make comparison impossible. It changes the appropriate question from which researcher is right to how confidence, engagement and accuracy might relate under comparable conditions, with each outcome measured explicitly.",
        "Kết quả không đối lập trực tiếp: một bên tự tin tự báo sau tương tác, bên kia chính xác chấm sau đọc một mình. Gọi cả hai là học xóa khác biệt phương pháp, hoạt động và kết quả. Không phải không so được, mà đổi câu hỏi ai đúng thành tự tin, tham gia và chính xác liên quan thế nào dưới điều kiện so được, đo từng kết quả rõ.",
        "发现并非直接相反：一项是互动后自述信心，一项是独立阅读后评分准确性。都称为“学习”抹去方法、活动、结果差异。比较并非不可能，而应从谁对改问在可比条件下信心、投入、准确性如何关联，并明确测量各项。",
      ],
      [
        "Academic language can either preserve or conceal these distinctions. 'An improvement in learning was demonstrated' is concise but ambiguous about what improved and who demonstrated it. 'Participants reported greater confidence after the guided walk' retains the method and the outcome. Nominalizations such as improvement and identification are useful when the referent is already clear; they become misleading when they allow the writer to glide over a missing measurement or an unsupported causal step.",
        "Ngôn ngữ học thuật có thể giữ hoặc che phân biệt. Cải thiện học tập được chứng minh ngắn nhưng mơ hồ điều gì tăng và ai chứng minh. Người tham gia báo tự tin hơn sau chuyến hướng dẫn giữ phương pháp/kết quả. Danh từ hóa như cải thiện, nhận dạng hữu ích khi đối tượng rõ nhưng sai khi giúp lướt qua đo lường thiếu hoặc bước nhân quả thiếu căn cứ.",
        "学术语言可保留或隐藏区分。“学习改善被证明”简洁，却不清何者改善、谁证明；“参与者报告导览后信心增强”保留方法与结果。improvement、identification等名词化在指代明确时有用，若让作者略过缺失测量或无据因果，就误导。",
      ],
      [
        "A defensible synthesis would attribute both findings, specify their limits and propose a study that examines the outcomes together without claiming that it would necessarily settle every issue. It might compare activities using both interview questions and an identification task, while matching the task conditions. The conclusion should remain proportionate: interactive discussion appears promising for engagement in this scenario, but the evidence does not yet establish a corresponding gain in accuracy. Precision is an intellectual commitment, not merely a more formal vocabulary.",
        "Tổng hợp có căn cứ quy cả hai kết quả, nêu giới hạn và đề nghị nghiên cứu cùng kết quả mà không nói chắc giải mọi vấn đề. Có thể so hoạt động bằng phỏng vấn và bài nhận dạng, khớp điều kiện bài. Kết luận vừa mức: trao đổi tương tác có vẻ hứa hẹn cho tham gia ở tình huống nhưng chưa chứng minh chính xác tăng tương ứng. Chính xác là cam kết tư duy, không chỉ từ trang trọng.",
        "可辩护综合归属两发现、限定范围，提议共同考察结果的研究，不声称必能解决所有问题。可用访谈和辨认任务比较活动并匹配任务条件。结论须适度：本情境互动讨论对投入似有前景，但尚未证实准确性相应提升。精确是思想承诺，不只是正式词汇。",
      ],
    ],
    explanation: [
      "Giữ phương pháp, kết quả và điều kiện khi tóm tắt nghiên cứu; danh từ hóa không được che thiếu bằng chứng.",
      "Retain method, outcome and conditions in research summaries; nominalization must not conceal missing evidence.",
      "总结研究保留方法、结果、条件，名词化不可遮蔽证据缺失。",
    ],
    objectives: [
      [
        "So kết quả không đồng nhất mà không tạo mâu thuẫn giả.",
        "Compare unlike outcomes without inventing a contradiction.",
        "比较不同结果而不造假矛盾。",
      ],
      [
        "Sửa văn học thuật mơ hồ thành câu có chủ thể và đo lường.",
        "Revise vague academic prose to specify agency and measurement.",
        "修订模糊学术句，说明行动者和测量。",
      ],
    ],
    points: [
      {
        title: [
          "Động từ báo cáo chính xác",
          "Precise reporting verbs",
          "准确报告动词",
        ],
        explanation: [
          "Reported không phải demonstrated; concluded gắn tác giả, suggests giữ suy luận có giới hạn.",
          "Reported is not demonstrated; concluded attributes an interpretation, while suggests keeps inference bounded.",
          "reported不同于demonstrated；concluded归属解释，suggests限定推论。",
        ],
        examples: [
          [
            "Signe reports increased confidence, not tested accuracy.",
            "Signe báo tự tin tăng, không độ chính xác kiểm tra.",
            "Signe报告信心增强，而非经测准确性。",
          ],
          [
            "Arlo concludes that this task showed little immediate change.",
            "Arlo kết luận bài này ít thay đổi tức thời.",
            "Arlo结论此任务即时变化小。",
          ],
        ],
      },
      {
        title: [
          "Danh từ hóa có đối tượng rõ",
          "Nominalization with a clear referent",
          "指代明确的名词化",
        ],
        explanation: [
          "Improvement in gì cần cụ thể; đổi câu bị động trừu tượng thành người + động từ + kết quả khi chưa rõ.",
          "Specify improvement in what; replace an unclear abstract passive with an agent, verb and outcome.",
          "说明何方面改善；不明的抽象被动改为主体、动词、结果。",
        ],
        examples: [
          [
            "The improvement in reported confidence was not an accuracy score.",
            "Tự tin tự báo tăng không phải điểm chính xác.",
            "自述信心改善不是准确分数。",
          ],
          [
            "Participants reported greater confidence after the walk.",
            "Người tham gia báo tự tin hơn sau chuyến đi.",
            "参与者报告步行后信心增强。",
          ],
        ],
      },
    ],
    vocabulary: [
      [
        "synthesis",
        "tổng hợp",
        "an integrated account of multiple sources",
        "综合",
      ],
      [
        "hobby learner",
        "người học sở thích",
        "a learner pursuing a personal interest",
        "兴趣学习者",
      ],
      ["engagement", "sự tham gia", "active interest and involvement", "投入"],
      ["scored", "được chấm điểm", "evaluated using a score", "经评分的"],
      ["accuracy", "độ chính xác", "correctness of performance", "准确性"],
      ["interactive", "tương tác", "involving mutual exchange", "互动的"],
      ["outcome", "kết quả đo", "the result examined", "结果"],
      [
        "comparable",
        "so sánh được",
        "similar enough for a relevant comparison",
        "可比的",
      ],
      [
        "nominalization",
        "danh từ hóa",
        "expressing an action or quality as a noun",
        "名词化",
      ],
      ["referent", "đối tượng chỉ", "what an expression refers to", "所指"],
      [
        "causal step",
        "bước nhân quả",
        "an inference from one factor to an effect",
        "因果步骤",
      ],
      [
        "proportionate",
        "tương xứng",
        "matched to the strength of the basis",
        "相称的",
      ],
    ],
    questions: [
      [
        "Why do the findings not directly contradict?",
        [
          "They measure different outcomes after different activities",
          "Both show identical scores",
          "One source rejects all interviews",
        ],
        0,
        "Confidence after discussion differs from scored accuracy after reading.",
      ],
      [
        "What can Source A establish within its method?",
        [
          "All plants were identified correctly",
          "Participants reported greater confidence",
          "Reading always fails",
        ],
        1,
        "No scored task appears in Signe's interviews.",
      ],
      [
        "What conclusion exceeds Arlo's report?",
        [
          "This reading task showed little immediate change",
          "Unfamiliar images were used",
          "Guided walks are ineffective",
        ],
        2,
        "Arlo did not test guided walks.",
      ],
      [
        "Why is improvement in learning ambiguous?",
        [
          "It fails to specify the outcome and measurement",
          "It always means accuracy",
          "Nominalizations cannot be grammatical",
        ],
        0,
        "The abstract phrase can erase essential distinctions.",
      ],
      [
        "What would a better comparison include?",
        [
          "Matching conditions and measuring confidence and accuracy explicitly",
          "Selecting whichever result sounds optimistic",
          "Replacing every score with an opinion",
        ],
        0,
        "The proposed study examines the relationship under comparable conditions.",
      ],
      [
        "Which summary is most accurate?",
        [
          "Confidence proves correct identification",
          "Interactive discussion appears promising for engagement, but accuracy gains remain unestablished",
          "Both studies demonstrate no learning",
        ],
        1,
        "It preserves a positive bounded finding and its limit.",
      ],
    ],
    typing: [
      "Make the reported outcome explicit using the exact words: Participants / reported / greater confidence / after the walk.",
      "Participants reported greater confidence after the walk",
      "The active sentence identifies reporter, outcome and context.",
    ],
    pronunciation: [
      [
        "reported confidence, not tested accuracy",
        "Nhấn reported/tested và confidence/accuracy để phân biệt cách đo.",
        "Contrast reported/tested and confidence/accuracy to distinguish measurement types.",
        "对比重读reported/tested与confidence/accuracy，区分测量。",
      ],
      [
        "under comparable conditions",
        "Giữ trọng âm COMparable theo cách đọc bạn dùng nhất quán; ngắt cụm trước kết luận.",
        "Keep the lexical stress of comparable clear in your consistent pronunciation and phrase the condition before the conclusion.",
        "按所用读音清楚保留comparable词重音，结论前将条件成组。",
      ],
    ],
    writing: {
      prompt: [
        "Viết tổng hợp học thuật 120–240 từ giữ phương pháp hai nguồn, giải thích không mâu thuẫn và đề nghị nghiên cứu tiếp.",
        "Write a 120–240 word academic synthesis retaining both methods, explaining non-contradiction and proposing further research.",
        "写120–240词学术综合，保留两方法、解释不矛盾并提后续研究。",
      ],
      model:
        "The two reports address related but distinct outcomes. Signe's interviews suggest that guided discussion may support confidence and engagement: learners described feeling more confident after a walk, but did not complete a scored identification task. Arlo found little immediate score change after independent reading under conditions involving unfamiliar images and no questions. This does not refute Signe, because neither the activity nor the measured outcome is equivalent. Nor does reported confidence demonstrate improved accuracy. A further study could compare the activities under matched task conditions and collect both interview responses and scored identification answers. Such a design would help examine the relationship between confidence and performance, although it would not automatically settle every issue. The current synthesis should therefore describe interactive discussion as promising for engagement in the scenario, while leaving a corresponding accuracy gain unestablished. Formal wording is useful only when it preserves these methodological distinctions.",
      rubric: [
        [
          "Phương pháp và kết quả đúng từng tác giả.",
          "Assign each method and outcome to the correct author.",
          "各方法、结果归对作者。",
        ],
        [
          "Không biến tự tin thành chính xác.",
          "Do not convert confidence into accuracy.",
          "不把信心变准确性。",
        ],
        [
          "Nghiên cứu tiếp trả lời quan hệ còn thiếu.",
          "Use further research to address the missing relationship.",
          "后续研究回应缺失关系。",
        ],
      ],
    },
    speaking: {
      prompt: [
        "Giải thích 100–210 từ cho người nói hai nghiên cứu chứng minh trái nhau; sửa suy luận bằng ví dụ.",
        "Explain in 100–210 words why the studies do not prove opposites, correcting the inference with an example.",
        "用100–210词说明研究未证明相反结论，以例子修正推理。",
      ],
      model:
        "The studies sound opposed only if we use learning as though it were one measure. Signe asked people about confidence after an interactive walk. Arlo scored identification after independent reading. Someone can feel more confident without becoming more accurate, and a score can stay stable without telling us whether the person became more engaged. We should therefore preserve both the activity and the outcome when summarizing. Arlo's result does not show that a guided walk fails, because his study did not test one. To compare more directly, I would measure confidence and accuracy under similar task conditions after each activity. For now, we can describe the reported confidence benefit without claiming a demonstrated performance gain.",
      rubric: [
        [
          "Ví dụ phân biệt hai kết quả.",
          "Use an example that separates the outcomes.",
          "例子区分两结果。",
        ],
        [
          "Động từ reported/demonstrated nghe khác ý.",
          "Make reported and demonstrated distinct in meaning.",
          "reported与demonstrated意义区分清楚。",
        ],
        [
          "Kết luận giữ giới hạn đúng.",
          "Keep the conclusion within its limits.",
          "结论不超范围。",
        ],
      ],
    },
    review: [
      [
        "Nhớ ba thành phần cần giữ khi tóm tắt nghiên cứu.",
        "Recall three elements to preserve in a study summary.",
        "回忆研究摘要须保留的三成分。",
      ],
      [
        "Sửa câu Improvement was demonstrated để biết ai đo gì.",
        "Revise Improvement was demonstrated to identify who measured what.",
        "修订Improvement was demonstrated以明确谁测了什么。",
      ],
    ],
  },
  {
    title: [
      "Trung gian mà không làm phẳng bất đồng",
      "Mediation without flattening disagreement",
      "调解而不抹平分歧",
    ],
    paragraphs: [
      [
        "A neighborhood garden committee is trying to settle a disagreement about occasional performances. This fictional consultation contains two statements and a mediator's working note. The mediator is not asked to decide which speaker is nicer, nor to replace their preferences with a bland compromise. The task is to restate concerns accurately, identify an area of possible agreement and explain what remains unresolved. A useful summary allows each participant to recognize a position they could actually hold.",
        "Ủy ban vườn khu phố muốn giải quyết bất đồng về buổi biểu diễn thỉnh thoảng. Tham vấn giả định có hai phát biểu và ghi chú trung gian. Người trung gian không chọn ai dễ mến hơn hay đổi sở thích thành thỏa hiệp nhạt; cần nhắc đúng lo ngại, tìm vùng có thể đồng ý và nêu điều chưa giải. Tóm tắt hữu ích để mỗi người nhận ra lập trường mình có thể thật giữ.",
        "街区花园委员会想解决偶尔演出的分歧。虚构咨询有两声明和调解者工作笔记。调解者不是判断谁更好相处，也不应把偏好变成平淡折衷，而须准确重述顾虑、找可能共同点、说明未决事项。有效摘要让各方认出自己确实可能持有的立场。",
      ],
      [
        "Source A, resident Amira's statement, asks that the garden remain a dependable quiet space. She uses it to read after work and worries that amplified performances would change its character. Amira does not oppose every gathering; she has attended a small daytime poetry reading. Her objection concerns unpredictability and volume. She wants advance notice, limited hours and a genuinely quiet alternative if a performance is approved, not simply an assurance that everyone will enjoy it.",
        "Nguồn A của cư dân Amira muốn vườn là chỗ yên tĩnh tin cậy. Cô đọc sau việc và lo khuếch âm đổi tính chất. Không phản đối mọi họp, cô từng dự đọc thơ ban ngày nhỏ. Phản đối nói về khó dự đoán và âm lượng; cô muốn báo trước, giới hạn giờ và lựa chọn yên thật nếu duyệt biểu diễn, không chỉ bảo ai cũng thích.",
        "居民Amira的来源A要求花园保持可靠的安静空间。她下班后阅读，担心扩音演出改变性质。她不反对所有聚会，参加过小型日间诗歌朗读。异议针对不可预测和音量：若批准演出，须预告、限时、提供真正安静替代，而非保证人人会喜欢。",
      ],
      [
        "Source B, performer Leon's statement, asks for a small number of accessible events. He says local groups cannot always afford indoor venues and that a public garden can welcome people who would not attend formal performances. Leon accepts restrictions on amplification and duration. He objects to a rule that treats all performance as disturbance before considering its form. He asks for a transparent application process so that approval does not depend on personal familiarity with committee members.",
        "Nguồn B của người biểu diễn Leon xin ít sự kiện dễ tiếp cận. Nhóm địa phương không luôn đủ tiền thuê trong nhà; vườn đón người không dự buổi trang trọng. Leon nhận giới hạn khuếch âm và thời lượng, phản đối quy mọi biểu diễn thành quấy trước xét hình thức. Anh xin quy trình đăng ký minh bạch để duyệt không phụ thuộc quen người trong ban.",
        "表演者Leon的来源B申请少量易参与活动。地方团体不总能负担室内场地，公共花园可吸引不参加正式演出的人。他接受扩音和时长限制，反对未看形式就把一切演出视为扰乱，并要求透明申请，避免审批依赖与委员熟识。",
      ],
      [
        "A careless summary might say that Amira wants silence and Leon wants unrestricted entertainment. That would harden a conflict neither source actually states. Both recognize some shared use and some limits. Their concerns overlap around predictability, the form of an event and fair procedures. Yet overlap is not complete agreement: Amira's request for a quiet alternative could be difficult to meet, and Leon has not specified how applications should be selected when several groups request the same time.",
        "Tóm tắt cẩu thả nói Amira muốn im lặng và Leon muốn giải trí vô hạn, làm cứng xung đột không nguồn nào nói. Cả hai nhận dùng chung và giới hạn, giao nhau ở dự đoán được, hình thức và thủ tục công bằng. Nhưng giao không là đồng ý hoàn toàn: lựa chọn yên Amira xin có thể khó; Leon chưa nói chọn đơn khi nhiều nhóm xin cùng giờ.",
        "粗心摘要会说Amira要绝对寂静、Leon要无限娱乐，固化来源未说的冲突。两者均认可部分共用与限制，关注交于可预测性、形式、公平流程。但重叠不等全同意：安静替代可能难满足，Leon也未说明多组同时申请如何取舍。",
      ],
      [
        "The mediator could propose a limited trial of unamplified daytime events, with advance notice and a published application procedure. This would respond to several concerns without pretending to settle all of them. Before calling it a compromise, the committee should ask whether a quiet alternative is feasible and agree how competing applications are handled. A promise to listen later would not substitute for these checks, because the disputed conditions concern whether the trial should begin at all.",
        "Trung gian có thể đề nghị thử giới hạn sự kiện ban ngày không khuếch âm, báo trước và công khai quy trình. Nó đáp vài lo ngại mà không giả giải hết. Trước gọi thỏa hiệp, ban cần hỏi có chỗ yên khác khả thi không và thống nhất xử lý đơn cạnh tranh. Hứa nghe sau không thay kiểm này vì điều tranh cãi ảnh hưởng thử có nên bắt đầu.",
        "调解可提有限日间无扩音试验，提前通知、公开申请程序。这回应多项顾虑却不假装全解决。称折衷前，委员会应问安静替代是否可行、定竞争申请处理。承诺以后听取不能替代，因为争议条件关系试验是否应开始。",
      ],
      [
        "The resulting note should distinguish agreement, a tentative proposal and an outstanding question. Phrases such as 'Amira accepts that' and 'Leon is willing to' preserve attribution; 'the committee has agreed' must be reserved for an actual decision. Mediation requires linguistic tact, but tact is not the dilution of every disagreement. It is the ability to represent strong concerns precisely enough that participants can negotiate a real change rather than argue against exaggerated versions of one another.",
        "Ghi chú nên phân biệt đồng ý, đề nghị tạm và câu hỏi tồn đọng. Amira công nhận và Leon sẵn sàng giữ quy nguồn; ban đã thống nhất chỉ dành quyết định thật. Trung gian cần khéo lời nhưng không pha loãng mọi bất đồng; là biểu đạt lo ngại mạnh chính xác đủ để đàm phán thay đổi thật thay vì cãi phiên bản phóng đại của nhau.",
        "记录应区分共识、暂定提案、未决问题。Amira认可、Leon愿意保留归属；委员会已同意只能用于真实决定。调解需语言分寸，却非稀释一切分歧，而是精确呈现强烈顾虑，使人协商真实改变，而非争辩彼此夸大版本。",
      ],
    ],
    explanation: [
      "Trung gian phân biệt đồng ý với sẵn sàng xét; quy đúng tác giả và giữ điều còn tranh cãi.",
      "Mediation distinguishes agreement from willingness to consider; attribute positions and retain unresolved issues.",
      "调解区分同意与愿考虑，归属立场并保留未决问题。",
    ],
    objectives: [
      [
        "Nhắc lại hai lo ngại mà tác giả nhận ra mình.",
        "Restate two concerns their authors could recognize.",
        "重述两顾虑使作者可认可。",
      ],
      [
        "Ghi biên bản tách quyết định/đề nghị/câu hỏi.",
        "Write a note separating decision, proposal and question.",
        "写记录区分决定、提案、问题。",
      ],
    ],
    points: [
      {
        title: [
          "Động từ tường thuật lập trường",
          "Report a stance accurately",
          "准确报告立场",
        ],
        explanation: [
          "Accepts, objects to, is willing to có mức khác nhau; không đổi willing to consider thành agreed.",
          "Accepts, objects to and is willing to encode different stances; do not turn willing to consider into agreed.",
          "accepts、objects to、is willing to立场不同，不把愿考虑写成已同意。",
        ],
        examples: [
          [
            "Leon is willing to accept limits on duration.",
            "Leon sẵn sàng nhận giới hạn thời lượng.",
            "Leon愿接受时长限制。",
          ],
          [
            "Amira objects to unpredictability, not every gathering.",
            "Amira phản đối khó dự đoán, không mọi cuộc họp.",
            "Amira反对不可预测，并非所有聚会。",
          ],
        ],
      },
      {
        title: ["Trạng thái thông tin", "Information status", "信息状态"],
        explanation: [
          "Could proposes, has agreed records decision; remains unresolved giữ câu hỏi chưa có đáp án.",
          "Could proposes; has agreed records a decision; remains unresolved preserves an unanswered question.",
          "could提出建议，has agreed记录决定，remains unresolved保留未答问题。",
        ],
        examples: [
          [
            "The committee could trial daytime events.",
            "Ban có thể thử sự kiện ban ngày.",
            "委员会可试日间活动。",
          ],
          [
            "The selection of competing applications remains unresolved.",
            "Chọn đơn cạnh tranh vẫn chưa giải.",
            "竞争申请选择仍未解决。",
          ],
        ],
      },
    ],
    vocabulary: [
      [
        "mediation",
        "trung gian",
        "helping parties negotiate understanding",
        "调解",
      ],
      ["dependable", "tin cậy", "consistently reliable", "可靠的"],
      ["amplified", "khuếch âm", "made louder through equipment", "扩音的"],
      ["duration", "thời lượng", "the length of time", "时长"],
      ["transparent", "minh bạch", "open and understandable", "透明的"],
      ["harden", "làm cứng", "make a position less flexible", "固化"],
      ["overlap", "vùng chung", "shared aspects of positions", "重叠"],
      ["feasible", "khả thi", "practicable under the circumstances", "可行的"],
      ["tentative", "tạm", "not yet settled", "暂定的"],
      ["outstanding", "còn tồn", "still requiring resolution", "未决的"],
      ["tact", "khéo lời", "sensitivity in communication", "分寸"],
      ["dilution", "làm loãng", "weakening or loss of specificity", "稀释"],
    ],
    questions: [
      [
        "Which restatement distorts Amira?",
        [
          "She values predictability",
          "She wants no gathering of any kind",
          "She asks for notice and limited hours",
        ],
        1,
        "She attended a poetry reading and does not reject all gatherings.",
      ],
      [
        "What does Leon explicitly accept?",
        [
          "Restrictions on amplification and duration",
          "Approval through personal familiarity",
          "A ban before considering event form",
        ],
        0,
        "His statement concedes both limits.",
      ],
      [
        "What remains difficult to establish?",
        [
          "Whether a quiet alternative is feasible",
          "Whether either person mentions an event",
          "Whether Leon wants any procedure",
        ],
        0,
        "The trial cannot assume the alternative is available.",
      ],
      [
        "Why is a promise to listen later insufficient?",
        [
          "The conditions affect whether the trial should start",
          "A later review can authorize the trial retroactively",
          "Overlap has removed the need for operational checks",
        ],
        0,
        "The relevant checks precede the trial.",
      ],
      [
        "Which phrase falsely implies a decision?",
        [
          "The committee could trial daytime events",
          "The committee has agreed, when only a proposal exists",
          "The selection question remains unresolved",
        ],
        1,
        "Agreement language requires an actual decision.",
      ],
      [
        "What is tact according to the conclusion?",
        [
          "Removing all strong objections",
          "Precise representation enabling real negotiation",
          "Replacing every preference with silence",
        ],
        1,
        "Tact retains strong concerns without exaggeration.",
      ],
    ],
    typing: [
      "Retain proposal status using could: The committee / could / trial / daytime events.",
      "The committee could trial daytime events",
      "Could keeps a proposed step distinct from an agreed decision.",
    ],
    pronunciation: [
      [
        "agreement, proposal and outstanding question",
        "Tách ba loại bằng ngắt ngắn và nhấn danh từ chính.",
        "Separate the three statuses with brief pauses and noun stress.",
        "三状态短暂停顿，重读核心名词。",
      ],
      [
        "willing to consider, not agreed",
        "Nhấn consider và agreed, giữ not rõ để không báo sai quyết định.",
        "Contrast consider with agreed and keep not clear to avoid falsely announcing a decision.",
        "对比consider与agreed，not清楚，避免误报决定。",
      ],
    ],
    writing: {
      prompt: [
        "Viết ghi chú trung gian 120–240 từ, giữ điều hai nguồn chấp nhận, đề nghị thử và hai việc chưa giải.",
        "Write a 120–240 word mediation note preserving concessions, a trial proposal and two unresolved issues.",
        "写120–240词调解记录，保留让步、试验提案和两个未决问题。",
      ],
      model:
        "Amira asks for a dependable quiet space, especially through predictable hours and manageable volume. She does not oppose every gathering. Leon asks for accessible performances and is willing to accept limits on amplification and duration. He also wants transparent applications rather than approval based on familiarity. These positions overlap, although they do not amount to a completed agreement. The committee could consider a limited trial of unamplified daytime events, announced in advance through a published procedure. Two issues should be resolved before that proposal is described as a compromise: whether a genuinely quiet alternative can be provided, and how applications competing for the same time would be selected. A later promise to listen would not settle conditions relevant to starting the trial. This note records concerns and a possible next step; it does not announce approval. Participants should first confirm that the restatements accurately represent their positions.",
      rubric: [
        [
          "Không tạo hai lập trường cực đoan giả.",
          "Avoid inventing two extreme positions.",
          "不编造两种极端立场。",
        ],
        [
          "Trạng thái đề nghị/quyết định đúng.",
          "Keep proposal and decision status accurate.",
          "提案与决定状态准确。",
        ],
        [
          "Hai câu hỏi chưa giải được giữ rõ.",
          "Preserve the two unresolved questions clearly.",
          "清楚保留两未决问题。",
        ],
      ],
    },
    speaking: {
      prompt: [
        "Tóm tắt 100–210 từ cho hai bên rồi hỏi họ xác nhận bạn hiểu đúng, không báo đồng thuận giả.",
        "Summarize in 100–210 words and ask both parties to confirm your understanding without announcing false consensus.",
        "用100–210词概述并请双方确认理解，不宣布虚假共识。",
      ],
      model:
        "Amira, I understand that your concern is not every gathering but unpredictable volume and the loss of a reliable quiet space. Leon, you want a fair route for accessible events and can accept limits on amplification and duration. Have I stated both positions accurately? There may be room to consider a small daytime trial with advance notice, but that is a proposal rather than an agreement. We still need to establish whether a quiet alternative exists and how competing applications would be chosen. I would like us to answer those questions before announcing approval. Recognizing an overlap does not require either of you to withdraw a concern that the proposal has not yet addressed.",
      rubric: [
        [
          "Gọi đúng lo ngại từng người.",
          "Identify each person's actual concern.",
          "准确指出各人顾虑。",
        ],
        [
          "Hỏi xác nhận thay vì áp bản tóm tắt.",
          "Seek confirmation instead of imposing the summary.",
          "求确认，不强加摘要。",
        ],
        [
          "Không che câu hỏi chưa giải bằng giọng hòa giải.",
          "Do not hide unresolved questions behind a conciliatory tone.",
          "不以和缓语气隐藏未决问题。",
        ],
      ],
    },
    review: [
      [
        "Nhớ một điểm chung và một bất đồng còn nguyên.",
        "Recall one overlap and one remaining disagreement.",
        "回忆一共同点及一仍存分歧。",
      ],
      [
        "Sửa has agreed thành could consider rồi nói khác trạng thái.",
        "Revise has agreed to could consider and explain the status change.",
        "将has agreed改could consider，解释状态差异。",
      ],
    ],
  },
  {
    title: [
      "Thương lượng bằng điều kiện rõ",
      "Negotiating with explicit conditions",
      "以明确条件协商",
    ],
    paragraphs: [
      [
        "A local archive is discussing an exhibition of a family's photographs. All participants and documents in this scenario are fictional. The family is willing to lend selected images, while the archive wants a public display and a small online catalogue. The correspondence is courteous, yet the parties have not reached a complete agreement. The reader must track offers, reservations and dependencies rather than mistake a polite exchange for an unconditional commitment.",
        "Một kho lưu trữ địa phương bàn triển lãm ảnh gia đình. Người và tài liệu đều giả định. Gia đình sẵn cho mượn ảnh chọn; kho muốn trưng bày công khai và danh mục mạng nhỏ. Thư lịch sự nhưng chưa thỏa thuận hoàn chỉnh. Người đọc theo lời đề nghị, bảo lưu và phụ thuộc, không nhầm trao đổi lịch sự với cam kết vô điều kiện.",
        "地方档案馆商议展出家庭照片。人物和文件均虚构。家庭愿借选定影像，馆方希望公开展览和小型在线目录。通信礼貌，但未达完整协议。读者须跟踪要约、保留与依赖，而非把礼貌交流误作无条件承诺。",
      ],
      [
        "Source A, curator Helen's email, offers to cover scanning costs if the final selection is approved by the end of the month. She asks whether the family would permit the selected images to appear online with captions checked jointly. The archive can provide a draft catalogue before publication. Helen also notes that an exhibition opening depends on preparation time, so a later selection would require revisiting the proposed date. She expresses enthusiasm without promising an opening regardless of the remaining work.",
        "Nguồn A, email của giám tuyển Helen, đề nghị trả phí quét nếu chọn ảnh cuối duyệt trước cuối tháng. Cô hỏi gia đình cho đăng ảnh chọn cùng chú thích kiểm chung không; kho gửi danh mục nháp trước xuất bản. Mở triển lãm phụ thuộc thời gian chuẩn bị, chọn muộn cần xét lại ngày. Cô hào hứng nhưng không hứa mở mặc công việc còn.",
        "策展人Helen邮件来源A提议月底前批准最终选择则承担扫描费，询问能否把选图与共同核对的图注上线。馆方可出版前给目录草稿。开幕取决准备时间，晚选须重议日期。她表达热情，却未承诺不管余下工作都按时开幕。",
      ],
      [
        "Source B, family representative Daria's reply, welcomes scanning support but distinguishes lending for the display from agreeing to online publication. Some captions contain personal details about living relatives. Daria asks to remove those details and to review the final captions before any online use. She can confirm the exhibition selection within the month if the archive sends a complete image list next week. Her reply is a conditional route forward, not a refusal of the project.",
        "Nguồn B, trả lời của đại diện Daria, hoan nghênh hỗ trợ quét nhưng phân biệt cho mượn trưng bày với đồng ý đăng mạng. Vài chú thích có chi tiết riêng người còn sống; cô xin bỏ và duyệt chú thích cuối trước dùng mạng. Có thể xác nhận chọn trong tháng nếu kho gửi danh sách ảnh đầy đủ tuần sau. Trả lời là đường tiến có điều kiện, không từ chối dự án.",
        "家属代表Daria回复来源B欢迎扫描支持，却区分借展与同意网络发布。部分图注含在世亲属私事，她要求删除并在任何上线前审核最终图注。若下周收到完整图片清单，可月内确认展览选图。回复是有条件推进路线，非拒绝项目。",
      ],
      [
        "The correspondence reveals several linked decisions. The selection deadline depends on receiving a list; the opening date depends on the selection and preparation; online use depends on a further caption review. These dependencies should be made explicit in the next email. A sentence saying 'Thank you for agreeing to the catalogue' would wrongly convert a request for review into approval. Conversely, describing Daria as unwilling to cooperate would overlook the specific conditions she has offered for progress.",
        "Thư cho thấy quyết định liên kết: hạn chọn phụ thuộc danh sách, ngày mở phụ thuộc chọn và chuẩn bị, dùng mạng phụ thuộc duyệt chú thích thêm. Email tiếp nên làm rõ. Cảm ơn đồng ý danh mục sai vì biến xin duyệt thành duyệt; ngược lại gọi Daria không hợp tác bỏ điều kiện cụ thể cô đưa để tiến.",
        "通信显示连锁决定：选图期限依赖收到清单，开幕依赖选图和准备，上线依赖再次审核图注。下封须明确。“感谢同意目录”误把审核请求变批准；反称Daria不合作，又忽略其推进条件。",
      ],
      [
        "Courteous negotiation can be precise rather than evasive. 'Would you be able to confirm the selection after receiving the list?' asks about a workable step. 'Online publication remains subject to approval of the final captions' records the limit clearly. The phrase subject to is useful only if the condition is identifiable; attaching it to unspecified future agreement can make every promise uncertain. Each condition should therefore name the action, the responsible party and the relevant sequence.",
        "Thương lượng lịch sự có thể chính xác, không né. Bạn có thể xác nhận chọn sau nhận danh sách không hỏi bước khả thi. Đăng mạng vẫn cần duyệt chú thích cuối ghi giới hạn rõ. Subject to chỉ hữu ích khi điều kiện nhận diện được; nối thỏa thuận tương lai không rõ khiến mọi hứa bất định. Mỗi điều kiện nên nêu việc, bên chịu và thứ tự.",
        "礼貌协商可精确而不回避。“收到清单后能确认选择吗”询问可行步骤；“上线须经最终图注批准”明确限度。subject to仅在条件可辨时有用，连未说明未来协议会使所有承诺不定。每条件须写行动、责任方、顺序。",
      ],
      [
        "A closing summary should list what is accepted and what still needs confirmation, invite corrections and avoid inventing urgency as a pressure tactic. Helen can promise to send the list next week without pretending that the family has approved online use. Daria can promise timely review without guaranteeing agreement to every caption. The purpose is to leave a reliable record that another colleague could follow, not merely to make the exchange sound agreeable. Successful register balances warmth with a clear boundary around each commitment.",
        "Tóm tắt kết nên liệt kê điều nhận/điều cần xác nhận, mời sửa và không bịa cấp bách ép. Helen hứa gửi danh sách tuần sau mà không giả gia đình duyệt mạng; Daria hứa duyệt kịp mà không bảo đảm đồng ý mọi chú thích. Mục tiêu là hồ sơ tin cậy đồng nghiệp khác theo được, không chỉ làm thư dễ chịu. Văn phong tốt cân ấm áp với ranh giới rõ từng cam kết.",
        "结尾须列已接受与待确认，邀更正，不编紧迫性施压。Helen可承诺下周送清单，却不能假装家庭已准上线；Daria可承诺及时审核，却不保证批准每图注。目的是留别人可依循的可靠记录，不只让交流好听。恰当语域平衡温暖与每承诺的清楚边界。",
      ],
    ],
    explanation: [
      "Theo dõi điều kiện nối giữa các lời đề nghị; lịch sự không được biến yêu cầu duyệt thành đã duyệt.",
      "Track dependencies between offers; politeness must not turn a request for approval into approval already granted.",
      "跟踪要约依赖，礼貌不可把审批请求变已获审批。",
    ],
    objectives: [
      [
        "Lập bản đồ cam kết và điều kiện trong thư.",
        "Map commitments and conditions in correspondence.",
        "梳理通信承诺与条件。",
      ],
      [
        "Viết email ấm áp nhưng chính xác trạng thái.",
        "Write a warm email with accurate commitment status.",
        "写温暖而状态准确的邮件。",
      ],
    ],
    points: [
      {
        title: ["Điều kiện cam kết", "Conditions on commitments", "承诺条件"],
        explanation: [
          "Subject to ghi điều chưa hoàn thành; cần chỉ rõ duyệt cái gì, ai duyệt và trước bước nào.",
          "Subject to records an unmet condition; specify what is approved, by whom and before which step.",
          "subject to记录未满足条件，说明谁批准什么及在哪步前。",
        ],
        examples: [
          [
            "Online use is subject to approval of the final captions.",
            "Dùng mạng cần duyệt chú thích cuối.",
            "上线以最终图注获批为条件。",
          ],
          [
            "A later selection would require revisiting the opening date.",
            "Chọn muộn cần xét lại ngày mở.",
            "晚选须重议开幕日期。",
          ],
        ],
      },
      {
        title: [
          "Câu hỏi lịch sự có hành động",
          "Actionable courteous questions",
          "可行动的礼貌问句",
        ],
        explanation: [
          "Would you be able to hỏi khả năng bước cụ thể; tổng kết riêng điều đã và chưa xác nhận.",
          "Would you be able to asks about a specific feasible step; summarize confirmed and unconfirmed items separately.",
          "would you be able to询问具体可行步骤，分别总结已确认与未确认。",
        ],
        examples: [
          [
            "Would you be able to review the list next week?",
            "Bạn duyệt danh sách tuần sau được không?",
            "您能下周审核清单吗？",
          ],
          [
            "Please correct this summary if I have misunderstood a condition.",
            "Xin sửa tóm tắt nếu tôi hiểu nhầm điều kiện.",
            "若我误解条件，请更正摘要。",
          ],
        ],
      },
    ],
    vocabulary: [
      [
        "curator",
        "giám tuyển",
        "a person responsible for an exhibition",
        "策展人",
      ],
      ["caption", "chú thích ảnh", "text accompanying an image", "图注"],
      ["catalogue", "danh mục", "an organized record of exhibits", "目录"],
      ["jointly", "cùng nhau", "by the parties together", "共同地"],
      ["revisit", "xét lại", "consider again", "重议"],
      [
        "conditional",
        "có điều kiện",
        "dependent on a specified event",
        "有条件的",
      ],
      [
        "dependency",
        "sự phụ thuộc",
        "a requirement linking one step to another",
        "依赖",
      ],
      ["convert", "biến thành", "change something into another form", "转变"],
      [
        "subject to",
        "với điều kiện",
        "dependent on approval or another condition",
        "以此为条件",
      ],
      ["sequence", "thứ tự", "the order of steps", "顺序"],
      [
        "pressure tactic",
        "cách ép",
        "a method intended to force agreement",
        "施压策略",
      ],
      ["commitment", "cam kết", "an undertaking to act", "承诺"],
    ],
    questions: [
      [
        "What does Helen's scanning offer depend on?",
        [
          "The final selection being approved by month end",
          "Immediate approval of every caption",
          "No further preparation",
        ],
        0,
        "Source A links costs to timely selection.",
      ],
      [
        "What distinction does Daria make?",
        [
          "Lending for display is not approval for online publication",
          "Scanning is the same as publication",
          "All captions are already accepted",
        ],
        0,
        "Her reservation concerns another use and personal details.",
      ],
      [
        "What would Thank you for agreeing to the catalogue get wrong?",
        [
          "The scanning offer has become unconditional",
          "Review has not become online approval",
          "Image selection guarantees the date regardless of preparation",
        ],
        1,
        "A conditional review request does not grant permission.",
      ],
      [
        "Which dependency comes first for Daria's selection?",
        [
          "A complete image list next week",
          "The final online catalogue being published",
          "The exhibition already opening",
        ],
        0,
        "Her deadline depends on receiving the list.",
      ],
      [
        "Why avoid unspecified subject to future agreement?",
        [
          "It makes commitments difficult to interpret",
          "It guarantees every promise",
          "It removes all conditions",
        ],
        0,
        "Conditions should identify the action and responsible party.",
      ],
      [
        "What is the purpose of the closing record?",
        [
          "To sound agreeable regardless of status",
          "To let another colleague follow commitments accurately",
          "To create artificial urgency",
        ],
        1,
        "The conclusion emphasizes reliable, transferable understanding.",
      ],
    ],
    typing: [
      "Use subject to with the exact words: Online use / is / subject to / approval of the final captions.",
      "Online use is subject to approval of the final captions",
      "The condition limits the commitment to online use.",
    ],
    pronunciation: [
      [
        "subject to approval of the final captions",
        "Nhấn approval và final; giữ toàn cụm điều kiện cùng nhóm.",
        "Stress approval and final and keep the condition in one thought group.",
        "重读approval与final，条件保持一个语块。",
      ],
      [
        "accepted; awaiting confirmation",
        "Tạo hai nhịp khác để người nghe không nhầm trạng thái.",
        "Use distinct phrasing so listeners do not confuse the two statuses.",
        "分组不同以免混淆两状态。",
      ],
    ],
    writing: {
      prompt: [
        "Viết email Helen trả Daria 120–240 từ, xác nhận bước đã nhận, giữ giới hạn mạng và ghi thứ tự tiếp.",
        "Write Helen's 120–240 word reply to Daria, confirming accepted steps, retaining online limits and recording the next sequence.",
        "写Helen回复Daria的120–240词邮件，确认已接受步骤、保留上线限制并记录后续顺序。",
      ],
      model:
        "Dear Daria, Thank you for distinguishing the exhibition loan from possible online use. We will send the complete image list next week so that you can confirm the selection within the month. Our offer to cover scanning costs remains linked to approval of that selection by month end. We understand that online publication is subject to removal of the personal details and your review of the final captions. We will therefore send a draft catalogue before any publication, and will not describe the online use as approved at this stage. If the selection is delayed, we will revisit the opening date together, since preparation time remains necessary. Would you be able to confirm that this sequence reflects your understanding? Please correct any condition I have misstated. We are enthusiastic about the exhibition and would like our record of the agreement to be as clear as the project is welcoming. Best wishes, Helen.",
      rubric: [
        [
          "Không gọi đăng mạng là đã duyệt.",
          "Do not describe online publication as approved.",
          "不把上线描述为已批准。",
        ],
        [
          "Thứ tự và mốc thời gian đúng nguồn.",
          "Keep sequence and timing faithful to the sources.",
          "顺序、时间忠于来源。",
        ],
        [
          "Giọng lịch sự nhưng điều kiện xác định.",
          "Use courtesy with identifiable conditions.",
          "礼貌且条件可辨。",
        ],
      ],
    },
    speaking: {
      prompt: [
        "Báo lại 100–210 từ cho đồng nghiệp mới: đã nhận gì, còn chờ gì và bước nào phụ thuộc bước nào.",
        "Brief a new colleague in 100–210 words on accepted items, pending items and dependencies.",
        "用100–210词向新同事说明已接受、待定项目及依赖。",
      ],
      model:
        "The family is willing to lend selected photographs, but online publication is not yet approved. Helen offered scanning support if the final selection is confirmed by the end of the month. Daria can meet that deadline if we send the complete image list next week. She also wants personal details removed and the final captions reviewed before anything goes online. We should therefore send the list first, record the exhibition selection, and provide the draft catalogue for further review. A delay in selection would mean revisiting the opening date, not silently keeping an impossible timetable. The emails are positive, but their warmth does not remove the conditions. Please use this sequence when discussing the project with other colleagues.",
      rubric: [
        [
          "Tách trưng bày và mạng rõ.",
          "Separate display from online use clearly.",
          "清楚区分展览与上线。",
        ],
        [
          "Nêu phụ thuộc bằng ngắt logic.",
          "Phrase dependencies in a logical order.",
          "按逻辑顺序表述依赖。",
        ],
        [
          "Không biến hào hứng thành cam kết thêm.",
          "Do not turn enthusiasm into extra commitments.",
          "不把热情变额外承诺。",
        ],
      ],
    },
    review: [
      [
        "Nhớ ba liên kết phụ thuộc không nhìn thư.",
        "Recall three dependencies without the emails.",
        "不看邮件回忆三依赖。",
      ],
      [
        "Viết một subject to có người chịu trách nhiệm rõ.",
        "Write a subject to condition with clear responsibility.",
        "写责任明确的subject to条件。",
      ],
    ],
  },
  {
    title: [
      "Phê bình có tiêu chí và căn cứ",
      "A critique with criteria and evidence",
      "有标准和依据的评论",
    ],
    paragraphs: [
      [
        "A discussion group reviews a fictional documentary about a station's final week before renovation. The film follows cleaners, commuters and a café owner, using repeated images of an empty platform between interviews. The two sources below are a director's note and a review. Neither is an authority on the only possible meaning of the work. The reader must distinguish artistic intention, a viewer's response and a judgment supported by identifiable features of the film.",
        "Một nhóm thảo luận phim tài liệu giả định về tuần cuối nhà ga trước sửa. Phim theo người dọn, khách đi và chủ quán, lặp hình sân ga trống giữa phỏng vấn. Hai nguồn là ghi chú đạo diễn và bài nhận xét, không ai có quyền duy nhất về ý nghĩa. Người đọc tách ý đồ, phản ứng người xem và phán đoán dựa đặc điểm nhận diện được.",
        "讨论组评论虚构纪录片，讲车站翻修前最后一周，跟随清洁工、通勤者、咖啡店主，访谈间重复空站台画面。两来源是导演说明和评论，都非唯一意义的权威。读者须区分创作意图、观众反应及有可辨影片特征支持的判断。",
      ],
      [
        "Source A, director Rhea's note, says that the empty-platform sequences allow viewers to reflect on ordinary work that often goes unnoticed. She deliberately avoided a narrator telling the audience what to conclude. Rhea wanted the station to appear as a network of daily relationships rather than a single landmark. She acknowledges that the film contains little explanation of the renovation plan, because its focus is the experience of departure rather than the administration of rebuilding.",
        "Nguồn A của đạo diễn Rhea nói đoạn sân trống cho suy ngẫm công việc thường bị bỏ qua. Cô chủ ý tránh người dẫn bảo khán giả kết luận, muốn ga là mạng quan hệ thường nhật thay vì một dấu mốc. Phim ít giải thích kế hoạch sửa vì tập trung trải nghiệm rời chứ không quản lý xây lại, điều cô công nhận.",
        "导演Rhea说明来源A说空站台片段让人思考常被忽视的日常劳动。她故意不设告诉观众结论的旁白，希望车站呈现为日常关系网络而非单一地标。她承认改建说明很少，因焦点为离别体验而非重建管理。",
      ],
      [
        "Source B, critic Ivo's review, finds the interviews affecting but considers some repeated images overly insistent. He argues that quiet scenes may invite reflection, yet repetition can also prescribe a mood of loss. Ivo wants more explanation of what will return after renovation, because without it the departure may seem permanent. He praises the attention to cleaners while questioning whether the film's structure gives viewers enough room to imagine change as well as disappearance.",
        "Nguồn B của nhà phê bình Ivo thấy phỏng vấn cảm động nhưng hình lặp quá nhấn. Cảnh yên mời suy ngẫm, song lặp có thể áp tâm trạng mất mát. Anh muốn biết điều sẽ quay lại sau sửa, vì không có thì rời như vĩnh viễn. Anh khen chú ý người dọn nhưng hỏi cấu trúc có đủ chỗ tưởng thay đổi cùng biến mất không.",
        "评论者Ivo来源B认为访谈动人，但部分重复画面过度坚持。安静画面可邀反思，重复也可规定失落情绪。他要更多改建后将回来什么的说明，否则离别似永久。他赞赏清洁工得到关注，却质疑结构是否容许想象变化而不只是消失。",
      ],
      [
        "The sources disagree about the effect of a shared technique, not about whether the technique exists. Rhea interprets the pauses as space for reflection; Ivo interprets their accumulation as emotional direction. A fair critique should not treat intention as proof of success or response as proof of manipulation. It can point to the placement and frequency of the sequences, explain the effect experienced and acknowledge that another viewer may interpret the same pattern differently.",
        "Nguồn bất đồng hiệu ứng kỹ thuật chung, không sự tồn tại. Rhea coi ngừng là chỗ suy ngẫm; Ivo coi tích lũy là dẫn cảm xúc. Phê bình công bằng không coi ý đồ chứng minh thành công hay phản ứng chứng minh thao túng. Có thể chỉ vị trí/tần suất, giải hiệu ứng cảm và nhận người khác đọc mẫu khác.",
        "来源争的是同一手法效果，非手法存在。Rhea把停顿读作反思空间，Ivo把累积读作情绪引导。公平评论不以意图证明成功，亦不以反应证明操纵。可指序列位置频率、说明体验效果并承认别人对同模式有不同解读。",
      ],
      [
        "Criteria also need to match the work's stated ambition. Demanding a complete planning report would miss Rhea's chosen focus. Asking whether limited contextual information makes that focus misleading is more relevant. The question is whether the emotional account remains intelligible as one perspective on a temporary closure. A reviewer could value the intimate attention to workers while arguing that a short indication of the future would make the departure less absolute without turning the film into an administrative explanation.",
        "Tiêu chí cần khớp tham vọng tác phẩm. Đòi báo cáo quy hoạch đầy đủ bỏ lỡ trọng tâm Rhea; hỏi thiếu bối cảnh có làm trọng tâm sai lệch liên quan hơn. Cần xem kể cảm xúc vẫn hiểu là một góc về đóng tạm không. Người đánh giá có thể quý chú ý gần người lao động, nhưng nói chỉ báo ngắn tương lai làm rời bớt tuyệt đối mà không thành giải trình quản trị.",
        "标准须匹配作品所言目标。要求完整规划报告错失Rhea焦点；问有限背景是否使焦点误导更相关。问题是情绪叙事能否仍被理解为暂时关闭的一种视角。评论可重视亲密关注工人，同时认为简短未来提示使离别不那么绝对，且不把影片变行政解释。",
      ],
      [
        "A strong review would therefore make an evaluative claim, attach it to a specific formal feature and qualify its scope. It might say that the recurring empty platform powerfully foregrounds overlooked labor, although its repeated placement risks making temporary departure feel irreversible. This is more useful than calling the film either beautiful or biased without explanation. Critical register can be firm without presenting taste as a universal verdict, and generous without surrendering the obligation to examine how a work achieves its effects.",
        "Nhận xét mạnh đưa đánh giá, nối đặc điểm hình thức cụ thể và giới hạn phạm vi. Có thể nói sân trống lặp đưa lao động bị quên nổi bật, dù vị trí lặp có nguy cơ làm rời tạm cảm như không đảo. Hữu ích hơn gọi đẹp hoặc thiên lệch không giải thích. Văn phê bình có thể chắc mà không coi gu là phán quyết toàn thể, rộng lượng mà vẫn xét cách tác phẩm đạt hiệu ứng.",
        "有力评论提出评价、连具体形式并限定范围。例如重复空站台强烈凸显忽视劳动，虽反复安置有使暂别感觉不可逆的风险。这比无解释说美或偏颇有用。评论语域可坚定而不把品味当普遍判决，宽厚而不放弃审视效果如何产生。",
      ],
    ],
    explanation: [
      "Nhận xét nối đánh giá với hình thức và tiêu chí phù hợp mục đích; ý đồ không tự chứng minh hiệu quả.",
      "Link evaluation to form and criteria suited to the purpose; intention does not establish effect.",
      "评价联系形式及适合目的的标准；意图不自证效果。",
    ],
    objectives: [
      [
        "So ý đồ và phản ứng mà không coi một bên tuyệt đối.",
        "Compare intention and response without treating either as absolute.",
        "比较意图与反应而不绝对化。",
      ],
      [
        "Viết đánh giá có chi tiết hình thức và giới hạn.",
        "Write an evaluation with formal detail and scope.",
        "写有形式细节及范围的评价。",
      ],
    ],
    points: [
      {
        title: ["Đánh giá có đối tượng", "Ground an evaluation", "评价有依据"],
        explanation: [
          "Danh từ kỹ thuật như repetition/placement gắn phán đoán với chi tiết; tránh tính từ khen/chê đứng một mình.",
          "Terms such as repetition and placement connect judgment to a feature; avoid unsupported praise or blame adjectives.",
          "repetition、placement连接判断与特征，避免无据褒贬词。",
        ],
        examples: [
          [
            "Repeated placement makes the departure feel final.",
            "Vị trí lặp làm ra đi có vẻ cuối cùng.",
            "反复安置使离别像终结。",
          ],
          [
            "The interviews foreground work usually overlooked.",
            "Phỏng vấn làm nổi việc thường bị bỏ qua.",
            "访谈凸显常忽视的劳动。",
          ],
        ],
      },
      {
        title: [
          "Giới hạn nhận xét mạnh",
          "Qualify a firm judgment",
          "限定有力判断",
        ],
        explanation: [
          "Risks making nói nguy cơ hiệu ứng, không tuyên bố mọi người cảm giống; although giữ ưu điểm trong phê bình.",
          "Risks making describes a potential effect rather than every viewer's response; although retains a strength within criticism.",
          "risks making说潜在效果而非所有观众反应，although在批评中保留优点。",
        ],
        examples: [
          [
            "The device is affecting, although its repetition risks narrowing interpretation.",
            "Thủ pháp cảm động nhưng lặp có thể hẹp diễn giải.",
            "手法动人，虽重复可能收窄解读。",
          ],
          [
            "For this viewer, the pauses direct mood more than invite reflection.",
            "Với người xem này, ngừng dẫn tâm trạng hơn mời suy nghĩ.",
            "对本观众，停顿更引情绪而非邀反思。",
          ],
        ],
      },
    ],
    vocabulary: [
      [
        "documentary",
        "phim tài liệu",
        "a film presenting a subject through recorded material",
        "纪录片",
      ],
      ["renovation", "sửa mới", "work to renew a place", "翻修"],
      ["narrator", "người dẫn", "a voice presenting a narrative", "叙述者"],
      ["affecting", "cảm động", "producing an emotional response", "动人的"],
      [
        "insistent",
        "quá nhấn",
        "persistently emphasizing something",
        "反复强调的",
      ],
      ["prescribe", "áp định", "determine what response is expected", "规定"],
      [
        "accumulation",
        "tích lũy",
        "the combined effect of repeated elements",
        "累积",
      ],
      [
        "manipulation",
        "thao túng",
        "steering response in a concealed way",
        "操纵",
      ],
      ["intelligible", "hiểu được", "capable of being understood", "可理解的"],
      ["irreversible", "không đảo được", "unable to be undone", "不可逆的"],
      ["verdict", "phán quyết", "a conclusive judgment", "判决"],
      [
        "formal feature",
        "đặc điểm hình thức",
        "an element of a work's structure",
        "形式特征",
      ],
    ],
    questions: [
      [
        "What common feature receives different interpretations?",
        [
          "The recurring empty-platform sequences",
          "The explanation of the renovation timetable",
          "The interviews' attention to cleaners",
        ],
        0,
        "Both authors discuss the effect of repeated quiet images.",
      ],
      [
        "Why does intention not settle the review?",
        [
          "The intended reflection may be experienced as emotional direction",
          "The director supplied no account of her purpose",
          "Every viewer must agree with a director",
        ],
        0,
        "Effect cannot simply be inferred from purpose.",
      ],
      [
        "What criticism best matches the stated ambition?",
        [
          "Demand every administrative detail",
          "Ask whether limited future context makes a temporary closure seem permanent",
          "Require no interviews with workers",
        ],
        1,
        "The question tests the perspective without replacing the work's purpose.",
      ],
      [
        "What does Ivo praise?",
        [
          "Attention to cleaners",
          "Complete explanation of renovation",
          "The absence of all quiet scenes",
        ],
        0,
        "He values the worker focus while questioning structure.",
      ],
      [
        "Which review claim is adequately grounded?",
        [
          "The film is biased because I dislike it",
          "Repeated empty images risk making temporary departure feel irreversible",
          "The director intended reflection, so all viewers reflect",
        ],
        1,
        "It connects a bounded effect to a formal feature.",
      ],
      [
        "What would generosity without scrutiny lose?",
        [
          "The obligation to examine how effects are achieved",
          "All positive comments",
          "The possibility of acknowledging intention",
        ],
        0,
        "A generous tone does not replace critical examination.",
      ],
    ],
    typing: [
      "Retain the cautious effect claim using risks: Repetition / risks / narrowing interpretation.",
      "Repetition risks narrowing interpretation",
      "Risks describes a possible effect rather than a universal response.",
    ],
    pronunciation: [
      [
        "intention, response and supported judgment",
        "Tách ba khái niệm và nhấn judgment ở kết luận.",
        "Separate the three concepts and focus judgment in the conclusion.",
        "三概念分组，结论重读judgment。",
      ],
      [
        "affecting, although overly insistent",
        "Ngắt ở although để người nghe nhận khen trước phê bình.",
        "Mark the although boundary so listeners hear the strength before the criticism.",
        "although处设边界，先听优点再听批评。",
      ],
    ],
    writing: {
      prompt: [
        "Viết nhận xét 120–240 từ tổng hợp Rhea/Ivo, dùng chi tiết hình thức và đề nghị sửa phù hợp mục tiêu.",
        "Write a 120–240 word review synthesizing Rhea/Ivo, with formal evidence and a revision suited to the ambition.",
        "写120–240词评论，综合Rhea/Ivo，附形式依据和适合目标的修订建议。",
      ],
      model:
        "The documentary gives overlooked station workers an affecting presence, especially through interviews placed beside the empty platform. Rhea intends the quiet sequences to offer space for reflection rather than a narrator's conclusion. Ivo nevertheless identifies a plausible limit: repeated images can direct a mood of loss as well as invite thought. For this viewer, their accumulation risks making a temporary closure feel irreversible. This is not a reason to demand a complete renovation report, which would replace the film's chosen focus. A short indication of what will return could instead preserve the intimate account while making its context clearer. The review should therefore recognize both the value of the worker-centered perspective and the effect of the repeated structure. Artistic intention does not prove success, but a viewer's discomfort does not by itself prove manipulation. The strongest judgment explains the formal basis of its response and leaves room for other interpretations.",
      rubric: [
        [
          "Có căn cứ hình thức cho đánh giá.",
          "Give formal evidence for the evaluation.",
          "评价含形式依据。",
        ],
        [
          "Giữ đúng ý đồ nhưng không coi là kết quả chắc.",
          "Preserve intention without treating it as guaranteed effect.",
          "保留意图不作必然效果。",
        ],
        [
          "Đề nghị sửa không đổi tác phẩm thành thể loại khác.",
          "Do not turn the work into a different genre through the proposed revision.",
          "修订不把作品变另一体裁。",
        ],
      ],
    },
    speaking: {
      prompt: [
        "Nói 100–210 từ với người thích phim, giữ ưu điểm và giải thích một hạn chế bằng chi tiết.",
        "Speak in 100–210 words to someone who liked the film, retaining its strength and explaining a limitation through detail.",
        "用100–210词向喜欢影片的人说明优点及有细节支持的局限。",
      ],
      model:
        "I also value the attention to cleaners and the station's daily relationships. My reservation concerns the repeated empty-platform images, not the choice to focus on workers. Rhea describes those pauses as space for reflection. Ivo's review helps explain why their accumulation may also direct us toward a strong sense of permanent loss. I would not replace the film with a planning report. I would add a brief indication of what returns after renovation so that departure remains understandable as temporary. Another viewer may feel differently about the same structure. The important point is that my judgment rests on the placement and repetition of the images, rather than on saying simply that the film is beautiful or biased.",
      rubric: [
        [
          "Khen và phê bình đều có đối tượng.",
          "Give both praise and criticism a specific object.",
          "褒贬均有具体对象。",
        ],
        [
          "Giọng thảo luận không áp gu riêng.",
          "Use a discussion tone without imposing taste.",
          "讨论语气不强加品味。",
        ],
        [
          "Liên hệ chi tiết với hiệu ứng rõ.",
          "Connect detail and effect clearly.",
          "细节与效果联系清楚。",
        ],
      ],
    },
    review: [
      [
        "Nhớ ba loại ý đồ/phản ứng/phán đoán có căn cứ.",
        "Recall intention, response and grounded judgment.",
        "回忆意图、反应、有据判断。",
      ],
      [
        "Chọn một tác phẩm khác và thay tính từ trống bằng chi tiết.",
        "Choose another work and replace an empty adjective with a detail.",
        "选另一作品，以细节替换空泛形容词。",
      ],
    ],
  },
  {
    title: [
      "Bản ghi nhớ quyết định tổng hợp",
      "An integrated decision memorandum",
      "综合决策备忘录",
    ],
    paragraphs: [
      [
        "A town board must decide whether to make a reading pavilion's evening programme permanent. This fictional capstone combines source evaluation, trade-offs, register and a checkable recommendation. The board has one funded coordinator for a limited number of hours. It cannot promise every desirable service at once. The task is to construct a memorandum that a board member can act on without mistaking a promising observation, an unresolved condition or an attractive public phrase for a settled fact.",
        "Hội đồng thị trấn phải quyết định chương trình tối của nhà đọc thành lâu dài không. Bài tổng hợp giả định nối đánh giá nguồn, đánh đổi, văn phong và đề nghị kiểm được. Có một điều phối viên với số giờ cấp tiền giới hạn, không thể hứa mọi dịch vụ tốt cùng lúc. Cần ghi nhớ thành viên dùng được, không nhầm quan sát hứa hẹn, điều kiện chưa giải hoặc lời công khai đẹp thành sự thật đã định.",
        "镇理事会须决定阅读亭晚间项目是否永久化。虚构综合课结合来源评价、取舍、语域、可核查建议。只有一位获资助且工时有限的协调员，不能同时承诺所有好服务。须写可据以行动的备忘录，避免把积极观察、未决条件或好听短语误作已定事实。",
      ],
      [
        "Source A, programme lead Nia's proposal, reports that the four trial evenings attracted a mix of regular library readers and several self-described first-time visitors. Nia calls the pavilion 'an open door to shared learning'. She recommends monthly evening sessions with a published schedule. Her plan includes a coordinator, but assumes that volunteers will arrange seating and clean up. Nia acknowledges that the present records do not show which visitors would return regularly or how reliable volunteer availability would be.",
        "Nguồn A, đề xuất của Nia phụ trách chương trình, báo bốn tối thử có độc giả quen và vài người tự nói lần đầu. Cô gọi nhà đọc cánh cửa mở cho học chung, đề nghị tối hàng tháng lịch công khai. Kế hoạch có điều phối nhưng giả định tình nguyện xếp ghế/dọn; nhận hồ sơ chưa biết ai quay đều hay tình nguyện có sẵn tin cậy không.",
        "项目负责人Nia的来源A报告四个试验晚上吸引常客及几位自述首次访客，称阅读亭为“共同学习的开放之门”，建议每月晚间并公布日程。计划有协调员，却假设志愿者布椅清场。她承认记录未显示谁会定期再来、志愿者可用性多可靠。",
      ],
      [
        "Source B, volunteer coordinator Omar's review, supports evening access but warns that the trial depended on unusual personal availability. Two volunteers attended every session because their other commitments were temporarily lighter. Omar proposes fewer initial evenings with a confirmed rota and a fallback plan if a volunteer withdraws. He also notes that daytime assistance uses the same coordinator's hours. A permanent evening programme would therefore reduce another service unless the allocation changed; describing it as an addition alone would conceal that cost.",
        "Nguồn B, đánh giá của điều phối tình nguyện Omar, ủng hộ mở tối nhưng cảnh báo thử phụ thuộc thời gian cá nhân bất thường: hai người dự hết vì việc khác tạm ít. Anh đề nghị ban đầu ít tối hơn, lịch trực xác nhận và dự phòng nếu ai rút. Hỗ trợ ban ngày dùng cùng giờ điều phối; tối lâu dài giảm dịch vụ khác trừ khi phân bổ đổi. Chỉ gọi thêm sẽ giấu giá ấy.",
        "志愿协调员Omar复盘来源B支持夜间访问，却警告试验依赖异常个人空闲：两志愿者其他事务暂少而每次都来。他提议先较少晚场、确认轮值和退出备用计划。白天协助也用同一协调员工时，故永久晚场会减少另一服务，除非改分配；仅称新增会遮蔽代价。",
      ],
      [
        "The two sources support continued investigation, but neither justifies unconditional permanence. Nia supplies a plausible benefit and a public rationale; Omar identifies the staffing dependency and the foregone daytime provision. A memorandum should retain both, distinguishing first-time self-reports from evidence of sustained participation. It should also explain that a rota is not a minor administrative detail. It is a condition of delivering the service which the board would be promising to the public.",
        "Hai nguồn ủng hộ tìm hiểu tiếp nhưng không bên nào biện minh lâu dài vô điều kiện. Nia cho lợi ích hợp lý và lý do công khai; Omar nêu phụ thuộc nhân lực và dịch vụ ngày bỏ. Ghi nhớ giữ cả hai, tách tự báo lần đầu khỏi tham gia bền; lịch trực không chi tiết hành chính nhỏ mà điều kiện cung cấp dịch vụ hội đồng hứa.",
        "两来源支持继续研究，都未支持无条件永久化。Nia给合理好处和公开理由，Omar指出人手依赖与放弃的白天供应。备忘录须保留，区分首次自述与持续参与证据，并说明轮值非小行政细节，而是兑现公共服务承诺的条件。",
      ],
      [
        "A proportionate next step would be a time-limited continuation with fewer confirmed evenings, a named fallback and a published account of the effect on daytime hours. Attendance records could distinguish repeat visits from first visits, while volunteers record tasks and unavailable dates. The review should examine both the participation benefit and the displaced service, not merely celebrate the busiest evening. If staffing fails or daytime support is unacceptably reduced, the arrangement would need revision rather than a more persuasive slogan.",
        "Bước tương xứng là tiếp có hạn với ít tối xác nhận, dự phòng có người và công bố ảnh hưởng giờ ngày. Hồ sơ tách lượt lại/lần đầu, tình nguyện ghi việc và ngày bận. Đánh giá xét lợi tham gia lẫn dịch vụ mất, không chỉ mừng tối đông nhất. Nếu thiếu nhân lực hoặc giảm hỗ trợ ngày không chấp nhận, cần sửa bố trí chứ không khẩu hiệu hay hơn.",
        "相称下一步是限期续行、较少确认晚场、指定备用者并公布白天工时影响。记录区分复访与初访，志愿者记任务和不可用日期。复查应看参与好处和被挤服务，不只庆祝最热闹一晚。若人手失效或白天减少不可接受，应改安排而非换更有说服力口号。",
      ],
      [
        "The public version should sound welcoming while remaining faithful to this conditional decision. It could announce a further scheduled trial, explain how evenings are staffed and invite feedback on the revised daytime provision. It should not claim that the board has secured a permanent open door for everyone. The final memorandum must likewise name what is being authorized, why the evidence supports it and what would trigger reconsideration. Its strongest conclusion is a decision with visible limits, not a list of unresolved concerns disguised as balance.",
        "Bản công khai nên ấm áp nhưng đúng quyết định có điều kiện: báo thử tiếp có lịch, giải thích nhân lực tối và mời phản hồi giờ ngày sửa. Không nên nói hội đồng đã có cánh cửa vĩnh viễn cho mọi người. Ghi nhớ cuối nêu cho phép gì, vì sao bằng chứng đủ và điều kích hoạt xem lại. Kết mạnh là quyết định có giới hạn lộ, không danh sách lo chưa giải giả cân bằng.",
        "公开版须欢迎但忠于有条件决定，可宣布排定的续试、解释晚场人手并邀白天供应变化反馈，不能称已保障人人永久开放之门。终稿须说授权什么、证据为何支持、何者触发重议。最强结尾是限制可见的决定，非把未决顾虑清单伪装成平衡。",
      ],
    ],
    explanation: [
      "Tổng hợp bằng chứng, nguồn lực và điều kiện thành quyết định hành động được; đổi văn phong không đổi mức cam kết.",
      "Integrate evidence, resources and conditions into an actionable decision; register changes must preserve commitment strength.",
      "综合证据、资源、条件为可行动决定；换语域须保留承诺强度。",
    ],
    objectives: [
      [
        "Viết ghi nhớ tổng hợp có ủy quyền và tiêu chí xem lại.",
        "Write an integrated memo with authorization and review criteria.",
        "写含授权和复查标准的综合备忘录。",
      ],
      [
        "Chuyển quyết định sang thông báo không phóng đại.",
        "Translate the decision into a public notice without overstatement.",
        "将决定转公开通知而不夸大。",
      ],
    ],
    points: [
      {
        title: [
          "Từ nguồn đến quyết định",
          "From sources to decision",
          "从来源到决定",
        ],
        explanation: [
          "Mỗi bước quan sát→suy luận→cho phép phải rõ; continued investigation không là permanence.",
          "Make observation, inference and authorization explicit; continued investigation is not permanence.",
          "明确观察、推论、授权；继续研究不等永久化。",
        ],
        examples: [
          [
            "The trial supports continuation for evaluation, not unconditional permanence.",
            "Thử nghiệm ủng hộ tiếp để đánh giá, không lâu dài vô điều kiện.",
            "试验支持为评估续行，非无条件永久化。",
          ],
          [
            "The rota is a delivery condition, not a peripheral detail.",
            "Lịch trực là điều kiện cung cấp, không chi tiết phụ.",
            "轮值是履约条件，非边缘细节。",
          ],
        ],
      },
      {
        title: [
          "Hai văn phong, một cam kết",
          "Two registers, one commitment",
          "两语域同一承诺",
        ],
        explanation: [
          "Bản công khai đơn giản hơn nhưng không bỏ điều kiện hay chi phí; bản hội đồng chi tiết đúng hành động.",
          "The public version is simpler but must retain conditions and costs; the board version specifies the action.",
          "公开版更简但保留条件代价，理事版详述行动。",
        ],
        examples: [
          [
            "We are offering a further scheduled trial.",
            "Chúng tôi tổ chức thử tiếp có lịch.",
            "我们提供进一步排期试验。",
          ],
          [
            "The board authorizes a time-limited continuation subject to confirmed staffing.",
            "Hội đồng cho tiếp có hạn với nhân lực xác nhận.",
            "理事会授权限期续行，以人手确认作条件。",
          ],
        ],
      },
    ],
    vocabulary: [
      ["capstone", "bài tổng hợp", "a culminating integrated task", "综合课"],
      ["rationale", "lý do nền", "the reasoning behind a proposal", "理由"],
      ["rota", "lịch trực", "an organized schedule of duties", "轮值表"],
      [
        "fallback",
        "phương án dự phòng",
        "an alternative if the first arrangement fails",
        "备用方案",
      ],
      ["allocation", "phân bổ", "distribution of limited resources", "分配"],
      [
        "foregone",
        "bị bỏ",
        "not obtained because another choice was made",
        "放弃的",
      ],
      [
        "unconditional",
        "vô điều kiện",
        "not dependent on a further requirement",
        "无条件的",
      ],
      [
        "sustained participation",
        "tham gia bền",
        "continued involvement over time",
        "持续参与",
      ],
      ["peripheral", "phụ", "not central to the issue", "边缘的"],
      ["authorize", "cho phép", "formally approve a defined action", "授权"],
      ["trigger", "kích hoạt", "cause a specified response to begin", "触发"],
      [
        "reconsideration",
        "xem lại",
        "a fresh assessment of a decision",
        "重议",
      ],
    ],
    questions: [
      [
        "What evidence is missing from Nia's records?",
        [
          "Whether any trial visitor had used the library before",
          "Sustained participation and reliable future volunteer availability",
          "Whether the proposal names a coordinator",
        ],
        1,
        "Nia acknowledges both limits.",
      ],
      [
        "Why does Omar mention two volunteers' unusual availability?",
        [
          "To show trial staffing may not persist under ordinary conditions",
          "To prove every volunteer will withdraw",
          "To deny the evening benefit",
        ],
        0,
        "A temporary circumstance may not support permanence.",
      ],
      [
        "What is the opportunity cost of evening hours?",
        [
          "Potential reduction in daytime assistance",
          "The slogan becoming shorter",
          "No effect on any other service",
        ],
        0,
        "The same coordinator supplies both services.",
      ],
      [
        "Why is the rota central?",
        [
          "It is a condition of delivering the public promise",
          "It establishes regular demand independently of attendance records",
          "It proves daytime assistance will retain all present hours",
        ],
        0,
        "The promise requires confirmed staffing.",
      ],
      [
        "Which public notice matches the recommendation?",
        [
          "Permanent access for everyone is secured",
          "A further scheduled trial will run with confirmed staffing and review",
          "All daytime support will vanish permanently",
        ],
        1,
        "The recommended authorization is bounded and conditional.",
      ],
      [
        "Which review would be inadequate?",
        [
          "Examining repeat visits and daytime effects",
          "Considering staffing failures",
          "Celebrating only the busiest evening",
        ],
        2,
        "A single favorable measure ignores dependency and cost.",
      ],
    ],
    typing: [
      "Use subject to with the exact sequence: Continuation / is / subject to / confirmed staffing.",
      "Continuation is subject to confirmed staffing",
      "The condition limits what the board is authorizing.",
    ],
    pronunciation: [
      [
        "a time-limited continuation, not permanence",
        "Nhấn giới hạn thời gian và not để phân biệt mức quyết định.",
        "Stress the time limit and not to distinguish the authorization from permanence.",
        "重读时间限制和not，区分授权与永久化。",
      ],
      [
        "benefit, dependency, cost and review",
        "Chia bốn nhóm rõ để người nghe theo cấu trúc ghi nhớ.",
        "Use four clear groups to let listeners follow the memorandum's structure.",
        "四项清楚成组，让听者跟随备忘录结构。",
      ],
    ],
    writing: {
      prompt: [
        "Viết ghi nhớ 120–240 từ cho hội đồng: tổng hợp nguồn, chọn hành động, nêu chi phí, điều kiện và tiêu chí sửa.",
        "Write a 120–240 word board memo synthesizing sources, choosing an action and stating cost, condition and revision criteria.",
        "写120–240词理事备忘录，综合来源、选择行动并说明代价、条件、修订标准。",
      ],
      model:
        "I recommend authorizing a time-limited continuation with fewer confirmed evenings rather than unconditional permanence. Nia's trial suggests an opportunity for shared learning, including self-described first-time visitors, but the records do not establish sustained participation. Omar identifies a separate limitation: volunteer availability was unusually favorable, and evening coordination would use hours otherwise allocated to daytime assistance. The authorization should therefore depend on a confirmed rota, a named fallback and a published account of the daytime change. Evaluation should distinguish repeat from first visits, record staffing tasks and collect feedback on the displaced provision. It should not judge success solely by the busiest evening. If the rota fails or daytime support is unacceptably reduced, the board should revise the arrangement. A public notice can be welcoming while explaining that this is a further scheduled trial, not permanent access already secured for everyone. This choice preserves the programme's promise without hiding the resource constraint. The board should agree the review point and the evidence needed for a later decision before announcing the continuation.",
      rubric: [
        [
          "Nguồn và giới hạn kết luận được quy đúng.",
          "Attribute sources and preserve their evidential limits.",
          "归属来源并保留证据界限。",
        ],
        [
          "Cho phép cụ thể có điều kiện và chi phí.",
          "Give specific authorization with a condition and cost.",
          "具体授权含条件代价。",
        ],
        [
          "Tiêu chí sửa và thông báo cùng mức cam kết.",
          "Align revision criteria and public wording with the commitment.",
          "修订标准与公开措辞匹配承诺。",
        ],
      ],
    },
    speaking: {
      prompt: [
        "Trình bày 100–210 từ cho hội đồng rồi đáp câu hỏi tại sao chưa lâu dài, dùng hai nguồn và điều kiện thay đổi.",
        "Brief the board in 100–210 words, answering why permanence is premature using both sources and a change condition.",
        "用100–210词向理事会说明为何永久化尚早，引用两来源及改变条件。",
      ],
      model:
        "The trial is promising, but permanence would make a stronger commitment than the evidence supports. Nia reports a mixed audience and some first-time visitors. Omar reminds us that the staffing depended on unusual availability and that evening hours would displace daytime assistance. I propose fewer confirmed evenings in a time-limited continuation, with a rota, fallback and a clear account of the daytime effect. We should examine repeat participation and staffing reliability, not just the busiest evening. If those conditions hold and the benefit persists, a later permanent arrangement can be considered. If staffing fails or the daytime cost is unacceptable, we should revise it. The public message should therefore announce a scheduled further trial rather than permanent access for everyone. This is a decision to act within visible limits, not a refusal to recognize the programme's value.",
      rubric: [
        [
          "Trả lời trực tiếp vì sao chưa lâu dài.",
          "Answer directly why permanence is premature.",
          "直接回答永久化为何尚早。",
        ],
        [
          "Hai nguồn tạo lý do khác, không chỉ kể tên.",
          "Use the two sources for distinct reasons, not just names.",
          "两来源提供不同理由，不只报名字。",
        ],
        [
          "Điều kiện đổi quyết định nghe rõ.",
          "Make conditions for changing the decision audible.",
          "改变决定的条件清楚可听。",
        ],
      ],
    },
    review: [
      [
        "Không nhìn bài, tạo chuỗi quan sát→giới hạn→hành động→xem lại.",
        "Without the text, build observation→limit→action→review.",
        "不看文章，建立观察→界限→行动→复查。",
      ],
      [
        "Viết thông báo ngắn giữ một chi phí và một điều kiện.",
        "Write a short notice retaining one cost and one condition.",
        "写保留一代价、一条件的短通知。",
      ],
    ],
  },
];
export const course: Course = {
  id: "en-c1",
  language: "en",
  level: "C1",
  lessonCount: 12,
  script: "Latin",
  title: {
    vi: "Tiếng Anh C1: lập luận có căn cứ",
    en: "English C1: reasoned communication",
    zh: "英语C1：有据交流",
  },
  description: {
    vi: "Mười hai bài lập luận, tổng hợp nguồn, điều chỉnh văn phong và sửa diễn đạt chính xác.",
    en: "Twelve original units in sustained argument, attributed synthesis, register and precise revision.",
    zh: "十二个原创单元，练习持续论证、注明来源的综合、语域与精确修改。",
  },
};
export const lessons: ContentLesson[] = definitions.map((definition, index) => {
  const id = `en-c1-${String(index + 1).padStart(2, "0")}`;
  const text = definition.paragraphs.map(([en]) => en).join("\n\n");
  return {
    id,
    courseId: course.id,
    title: localize(definition.title),
    skill: "reading",
    level: 5,
    minutes: index === 11 ? 50 : 40,
    position: index + 1,
    version: 1,
    text,
    audioLocale: "en-US",
    explanation: localize(definition.explanation),
    vocabulary: definition.vocabulary.map(([term, vi, en, zh]) => ({
      term,
      meaning: { vi, en, zh },
    })),
    questions: [
      ...definition.questions.map(
        ([prompt, options, correct, feedback], number) => ({
          id: `${id}-q${number + 1}`,
          type: "choice" as const,
          skill: "reading" as const,
          prompt,
          options,
          answer: options[correct]!,
          feedback,
        }),
      ),
      {
        id: `${id}-q7`,
        type: "typing" as const,
        skill: "typing" as const,
        prompt: definition.typing[0],
        answer: definition.typing[1],
        feedback: definition.typing[2],
      },
    ],
    unit: {
      band: "C1",
      objectives: definition.objectives.map(localize),
      readingTranslation: {
        en: text,
        vi: definition.paragraphs.map(([, vi]) => vi).join("\n\n"),
        zh: definition.paragraphs.map(([, , zh]) => zh).join("\n\n"),
      },
      teachingPoints: definition.points.map((point) => ({
        title: localize(point.title),
        explanation: localize(point.explanation),
        examples: point.examples.map(([text, vi, zh]) => ({
          text,
          translation: { en: text, vi, zh },
        })),
      })),
      pronunciation: definition.pronunciation.map(([text, vi, en, zh]) => ({
        text,
        guide: { vi, en, zh },
      })),
      tasks: (["writing", "speaking"] as const).map((kind) => ({
        id: `${id}-${kind}`,
        kind,
        prompt: localize(definition[kind].prompt),
        model: definition[kind].model,
        minLength: kind === "writing" ? 120 : 100,
        maxLength: kind === "writing" ? 240 : 210,
        lengthUnit: "words" as const,
        rubric: definition[kind].rubric.map(localize),
      })),
      review: definition.review.map(localize),
      sources: [
        {
          title:
            "Council of Europe, CEFR Companion Volume 2020: authoring reference; not accredited equivalence",
          url: "https://www.coe.int/en/web/common-european-framework-reference-languages/cefr-companion-volume-and-its-language-versions",
        },
      ],
    },
  };
});
