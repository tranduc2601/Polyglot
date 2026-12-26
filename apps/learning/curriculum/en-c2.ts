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
      "Lời hứa ẩn trong câu",
      "The promise hidden in a sentence",
      "句子里隐藏的承诺",
    ],
    paragraphs: [
      [
        "At a residents' forum, the chair of a fictional arts trust explains a proposal to convert its rehearsal room into a shared exhibition space. The exchange below and the subsequent documents are original teaching simulations. No actual trust or legal undertaking is involved. The disagreement concerns how a sentence can be grammatically modest yet socially weighty: an assurance about a process may be heard as an assurance about an outcome, especially when the speaker holds authority and the audience has already lost confidence.",
        "Tại diễn đàn cư dân, chủ tịch một quỹ nghệ thuật hư cấu giải thích đề xuất chuyển phòng tập thành không gian triển lãm chung. Cuộc trao đổi và tài liệu sau là mô phỏng giảng dạy nguyên gốc, không liên quan quỹ thật hay cam kết pháp lý. Tranh luận là một câu có thể khiêm tốn về ngữ pháp nhưng nặng về ý nghĩa xã hội: bảo đảm quy trình dễ được nghe thành bảo đảm kết quả, nhất là khi người nói có quyền và người nghe đã mất lòng tin.",
        "居民论坛上，一个虚构艺术基金会的主席说明把排练室改成共享展厅的提议。以下交流与文件是原创教学模拟，不涉及真实基金会或法律承诺。争议在于句子语法上克制，社会分量却很重：对程序的保证可能被听成对结果的保证，尤其当发言者掌权、听众已经失去信任时。",
      ],
      [
        "Source A is the chair's recorded reply: 'I can promise that no proposal will go forward without reviewing residents' comments. We are not here to rubber-stamp a decision.' The first sentence commits the trust to a review, not explicitly to agreement with the comments. The second denies an intention to approve automatically, but it supplies no test of what would count as genuine reconsideration. A long pause follows. Several residents then applaud, and the chair moves to another question without checking what reassurance they have taken from the exchange.",
        "Nguồn A là câu trả lời được ghi của chủ tịch: 'Tôi có thể hứa không đề xuất nào tiến tiếp nếu chưa xem ý kiến cư dân. Chúng tôi không ở đây để đóng dấu thông qua sẵn một quyết định.' Câu đầu cam kết xem xét, không nói rõ sẽ đồng ý với ý kiến. Câu hai phủ nhận ý định duyệt tự động nhưng không đưa tiêu chí xem xét lại thực sự. Sau khoảng im lặng dài, vài người vỗ tay; chủ tịch chuyển câu hỏi mà chưa kiểm tra họ hiểu lời trấn an thế nào.",
        "来源A是主席的录音回答：‘我可以保证，任何提议在审阅居民意见之前都不会推进。我们来这里不是为了盖章通过一个既定决定。’第一句承诺审阅，而非明确同意意见。第二句否认自动批准的意图，却没有给出何谓真正重新考虑的标准。长时间停顿后，几位居民鼓掌；主席转向另一个问题，没有核对他们从交流中获得了什么保证。",
      ],
      [
        "Source B is a resident's letter written the following morning. She says, 'We understood that our objections could stop the conversion. Your promise appeared to put the decision back in our hands.' Her account does not reproduce the chair's wording inaccurately; rather, it spells out an implication she derived from the setting, the denial of a predetermined decision and the opportunity to speak. She asks for a statement that objections will either change the proposal or receive a publicly available explanation. This demand is stronger than a promise merely to read them.",
        "Nguồn B là thư một cư dân sáng hôm sau: 'Chúng tôi hiểu phản đối của mình có thể dừng việc chuyển đổi. Lời hứa của ông dường như trả quyết định lại tay chúng tôi.' Cô không trích sai câu chủ tịch mà nêu điều suy ra từ bối cảnh, lời phủ nhận quyết định sẵn và cơ hội phát biểu. Cô xin tuyên bố rằng phản đối sẽ làm đề xuất đổi hoặc nhận giải thích công khai. Yêu cầu ấy mạnh hơn lời hứa chỉ đọc ý kiến.",
        "来源B是居民次晨写的信：‘我们理解为我们的反对能够阻止改造。您的承诺似乎把决定交回了我们手里。’她没有错误复述主席用语，而是说明从场景、否认预定结果及发言机会推导的含义。她要求声明，反对意见要么改变提案，要么获得公开解释。这比只保证阅读意见更强。",
      ],
      [
        "It would be too easy to describe one speaker as precise and the other as careless. Source A has a defensible narrow reading, but defensibility is not the same as successful communication. An institution can exploit the distance between literal commitment and invited expectation without saying anything demonstrably false. Conversely, disappointment does not by itself prove that a veto was promised. The analyst must preserve both distinctions, avoiding an accusation unsupported by the record while refusing to treat grammatical correctness as a complete answer to the resident's concern.",
        "Gọi một người chính xác, người kia bất cẩn thì quá dễ. Nguồn A có cách hiểu hẹp bảo vệ được, nhưng bảo vệ được khác truyền đạt thành công. Cơ quan có thể tận dụng khoảng cách giữa cam kết chữ nghĩa và kỳ vọng được gợi mà không nói điều chứng minh là sai. Ngược lại, thất vọng không tự chứng minh đã hứa quyền phủ quyết. Phân tích phải giữ cả hai phân biệt, tránh cáo buộc thiếu chứng cứ nhưng không coi đúng ngữ pháp là trả lời trọn lo ngại cư dân.",
        "把一人称为精确、另一人称为粗心过于简单。A可作狭义解释，但解释站得住不等于沟通成功。机构可以利用字面承诺与所引期待的距离，而不说出可证为假的话。反过来，失望本身也不证明曾承诺否决权。分析须保留这两个区别：避免记录不支持的指控，也拒绝把语法正确当成对居民忧虑的完整回答。",
      ],
      [
        "The scope of 'without' matters. It makes review a necessary condition for proceeding; it does not make resident approval a necessary condition. Nor does 'not here to rubber-stamp' identify who will decide after the review. A responsible revision would name the decision-maker, the evidence considered and the form of the response. It might say that the board will publish how comments affected the design before deciding whether to proceed. Such wording is less emotionally expansive, but more accountable because the promised action can be checked.",
        "Phạm vi của without quan trọng: xem xét là điều kiện cần để tiến, còn cư dân đồng ý không được nêu là điều kiện cần. 'Không đóng dấu thông qua sẵn' cũng không chỉ ai quyết sau xem. Bản sửa có trách nhiệm gọi tên người quyết, chứng cứ xem và hình thức phản hồi; chẳng hạn hội đồng sẽ công bố ý kiến tác động thiết kế thế nào trước quyết tiến hay không. Lời đó ít rộng về cảm xúc nhưng có trách nhiệm hơn vì kiểm tra được hành động hứa.",
        "without的范围很重要：审阅是推进的必要条件，居民同意却并未被设为必要条件。‘不是盖章通过’也不指明审阅后谁决定。负责任的修订应说明决策者、所考虑证据和回应形式，例如董事会在决定是否推进前，公布意见如何影响设计。这不那么煽情，却更可问责，因为承诺的行动能被核查。",
      ],
      [
        "The trust's draft response nevertheless begins, 'We are sorry if anyone assumed that consultation meant control.' That phrase relocates the problem entirely into the audience's assumption. A more adequate response would acknowledge that the earlier assurance left decision-making authority unclear. It could distinguish the board's retained authority from a commitment to reasoned public answers. Acknowledging an ambiguity need not concede every interpretation. It does require resisting the temptation to retreat into the smallest meaning of one's words after having benefited from their larger effect.",
        "Tuy nhiên, quỹ mở dự thảo trả lời bằng 'Chúng tôi lấy làm tiếc nếu ai tưởng tham vấn nghĩa là kiểm soát.' Câu này chuyển toàn bộ vấn đề sang suy đoán người nghe. Trả lời tốt hơn thừa nhận lời trấn an trước chưa rõ quyền quyết, phân biệt quyền còn của hội đồng với cam kết trả lời công khai có lý do. Nhận mơ hồ không cần nhận mọi cách hiểu, nhưng phải tránh rút về nghĩa nhỏ nhất sau khi hưởng lợi từ tác động rộng của lời nói.",
        "基金会回复草稿却以‘如果有人以为咨询意味着控制，我们很遗憾’开头，把问题全放在听众的假设里。更充分的回应应承认先前保证没有说清决策权，并区分董事会保留的权限与公开说明理由的承诺。承认歧义不必认可所有解读，但应避免从话语较大效果获益后，又退回其最小含义。",
      ],
      [
        "The eventual disagreement is therefore partly semantic, partly procedural and partly relational. A synthesis that merges these dimensions into a single question of who was right will lose what made the exchange consequential. The useful conclusion is not that institutions should promise nothing. It is that a promise should identify its object, its limits and a visible route to fulfilment, while the account of a misunderstanding should leave room for the speaker's contribution to it.",
        "Vậy bất đồng vừa thuộc nghĩa, quy trình và quan hệ. Tổng hợp gộp chúng thành ai đúng sẽ mất điều làm trao đổi quan trọng. Kết luận hữu ích không phải cơ quan đừng hứa gì, mà lời hứa phải chỉ đối tượng, giới hạn, đường thực hiện thấy được; giải thích hiểu lầm phải chừa chỗ cho phần người nói góp vào.",
        "因此分歧部分关乎语义、程序和关系。若综合只问谁对，就会丢掉交流产生后果的原因。有用结论不是机构什么都不承诺，而是承诺须明确对象、边界和可见的兑现路径；解释误解时也须容纳发言者对误解的贡献。",
      ],
    ],
    explanation: [
      "Phân biệt nội dung nói rõ, hàm ý do bối cảnh và kỳ vọng do quyền lực. Phân tích phạm vi phủ định/điều kiện rồi sửa câu để hành động, người chịu trách nhiệm và giới hạn đều kiểm tra được.",
      "Separate explicit commitment, contextual implication and authority-shaped expectation. Analyse negative/conditional scope, then revise so action, ownership and limits are checkable.",
      "区分明确承诺、语境含义与权力塑造的期待。分析否定及条件范围，再修订为可核查的行动、责任与边界。",
    ],
    objectives: [
      [
        "Đánh giá hai cách hiểu mà không quy hết lỗi cho một bên.",
        "Evaluate competing readings without assigning all responsibility to one side.",
        "评估竞争解读，不把责任全归一方。",
      ],
      [
        "Sửa cam kết mơ hồ thành lời hứa có đối tượng và giới hạn.",
        "Convert an ambiguous assurance into a bounded, accountable commitment.",
        "把模糊保证改为有边界、可问责的承诺。",
      ],
    ],
    points: [
      {
        title: [
          "Phạm vi của điều kiện cần",
          "The scope of a necessary condition",
          "必要条件的范围",
        ],
        explanation: [
          "Without review đặt điều kiện xem, không đặt điều kiện đồng ý. Đừng suy từ điều kiện cần sang bảo đảm kết quả.",
          "Without review conditions progress on review, not on agreement. A necessary condition is not a guaranteed outcome.",
          "without review把推进取决于审阅，而非同意；必要条件不等于保证结果。",
        ],
        examples: [
          [
            "No decision will follow without a published response.",
            "Sẽ không có quyết định sau nếu chưa công bố phản hồi.",
            "未公布回应就不会作出决定。",
          ],
          [
            "Only after review will the board decide whether to proceed.",
            "Chỉ sau xem xét hội đồng mới quyết có tiến không.",
            "只有审阅后，董事会才决定是否推进。",
          ],
        ],
      },
      {
        title: [
          "Hàm ý và trách nhiệm giao tiếp",
          "Implication and communicative responsibility",
          "含义与沟通责任",
        ],
        explanation: [
          "A defensible reading is not the only foreseeable reading phân biệt đúng nghĩa hẹp với hiệu quả xã hội. Giữ attribution khi mô tả kỳ vọng.",
          "A defensible reading is not the only foreseeable reading distinguishes narrow correctness from social effect. Attribute expectations to their holders.",
          "可辩护解读不等于唯一可预见解读；描述期待时注明谁抱持它。",
        ],
        examples: [
          [
            "The resident understood the assurance as returning control.",
            "Cư dân hiểu lời trấn an là trả quyền kiểm soát.",
            "居民把保证理解为交还控制权。",
          ],
          [
            "The wording invited a stronger expectation than it expressly guaranteed.",
            "Cách nói gợi kỳ vọng mạnh hơn điều bảo đảm rõ.",
            "措辞引出比明确保证更强的期待。",
          ],
        ],
      },
    ],
    vocabulary: [
      ["undertaking", "cam kết", "a commitment to perform an action", "承诺"],
      [
        "rubber-stamp",
        "duyệt tự động",
        "approve without substantive examination",
        "盖章式批准",
      ],
      ["predetermined", "định trước", "decided before examination", "预定的"],
      [
        "implication",
        "hàm ý",
        "a meaning inferred rather than expressly stated",
        "隐含意义",
      ],
      ["veto", "quyền phủ quyết", "power to prevent a decision", "否决权"],
      [
        "defensible",
        "có thể bảo vệ",
        "supported by a reasonable argument",
        "可辩护的",
      ],
      [
        "literal commitment",
        "cam kết chữ nghĩa",
        "what the wording explicitly binds the speaker to",
        "字面承诺",
      ],
      [
        "necessary condition",
        "điều kiện cần",
        "something required but not sufficient by itself",
        "必要条件",
      ],
      [
        "scope",
        "phạm vi tác động",
        "the part of a proposition affected by an expression",
        "作用范围",
      ],
      [
        "accountable",
        "chịu trách nhiệm kiểm tra được",
        "answerable for a stated action",
        "可问责的",
      ],
      ["relocates", "chuyển vị trí", "moves the focus elsewhere", "转移"],
      [
        "relational",
        "thuộc quan hệ",
        "concerning the relationship between participants",
        "关系层面的",
      ],
    ],
    questions: [
      [
        "What does Source A expressly make necessary?",
        [
          "Resident agreement with the conversion",
          "Review of residents' comments",
          "Public approval of every design detail",
        ],
        1,
        "Without reviewing makes review necessary; agreement and design approval are not stated conditions.",
      ],
      [
        "Why is Source B more than an inaccurate quotation?",
        [
          "It articulates an implication derived from context.",
          "It supplies a verbatim record of the entire meeting.",
          "It establishes that residents had formal decision authority.",
        ],
        0,
        "The letter expands the perceived implication without claiming to reproduce a new literal promise.",
      ],
      [
        "Which distinction prevents an unsupported accusation?",
        [
          "A narrow reading always settles communication quality.",
          "Disappointment establishes an explicit veto promise.",
          "Invited expectation and explicit guarantee are different.",
        ],
        2,
        "The distinction permits criticism of communication without inventing an explicit guarantee.",
      ],
      [
        "What is missing from 'not here to rubber-stamp'?",
        [
          "A stated decision-maker and test of reconsideration",
          "Any denial of predetermined approval",
          "An assurance that comments will be heard",
        ],
        0,
        "The denial is present, but procedure and authority after review remain unspecified.",
      ],
      [
        "What effect does the draft apology have?",
        [
          "It accepts every resident interpretation.",
          "It locates the misunderstanding in audience assumptions.",
          "It identifies a concrete review mechanism.",
        ],
        1,
        "Sorry if anyone assumed centres audience inference rather than the speaker's contribution to ambiguity.",
      ],
      [
        "Which revision is most accountable?",
        [
          "Your comments matter more than anything else.",
          "We guarantee that everyone will be satisfied.",
          "The board will publish its response before deciding.",
        ],
        2,
        "The revision specifies an actor, observable action and sequence without guaranteeing agreement.",
      ],
    ],
    typing: [
      "Order review, only, after to form the fronted condition: ___ will the board decide whether to proceed.",
      "Only after review",
      "Fronted only after triggers auxiliary inversion in the following main clause.",
    ],
    pronunciation: [
      [
        "We will REVIEW your objections; we have not promised to ACCEPT them.",
        "Nhấn review/accept để nghe rõ giới hạn, không nhấn your theo giọng đổ lỗi.",
        "Contrast REVIEW and ACCEPT; avoid accusatory stress on your.",
        "对比重读REVIEW与ACCEPT，避免在your上责备性重读。",
      ],
      [
        "The wording was defensible, but the expectation was foreseeable.",
        "Ngắt trước but, giữ cả hai đánh giá bằng nhịp cân bằng.",
        "Pause before but and give the two judgements comparable weight.",
        "but前停顿，让两个判断得到相近的语音分量。",
      ],
    ],
    writing: {
      prompt: [
        "Viết 210–300 từ phân tích hai nguồn rồi đề xuất phản hồi mới của quỹ; tách bảo đảm rõ, hàm ý và trách nhiệm, không tạo quyền pháp lý ngoài mô phỏng.",
        "Write 210–300 words analysing both sources and proposing the trust's response. Distinguish guarantee, implication and responsibility without inventing legal rights outside the simulation.",
        "用210–300词分析两来源并提出基金会新回复，区分保证、含义和责任，不编造模拟之外的法律权利。",
      ],
      model:
        "The chair's assurance and the resident's interpretation concern different kinds of commitment. Source A makes reviewing comments a condition of progress, but does not make resident agreement a condition. Source B nevertheless identifies a foreseeable implication: in a forum presented as genuine reconsideration, a denial of rubber-stamping can sound like a transfer of control. That reading does not establish an explicit veto, yet the trust should not answer it merely by repeating its narrowest grammatical meaning. The applause and the uncorrected transition left the stronger expectation unexamined. A suitable response would acknowledge the uncertainty about authority before clarifying what can actually be promised. I would propose: 'Our earlier assurance did not make clear who would decide after consultation. The board retains that responsibility. Before taking a decision, it will publish a response showing which comments changed the proposal and giving reasons where suggestions were not adopted. Residents will be able to check that response against the issues raised at the forum.' This neither guarantees satisfaction nor places the whole misunderstanding in the audience's imagination. The commitment has a named actor, a sequence and an observable product. Its adequacy will depend on whether the response genuinely engages with objections, rather than using publication itself as another ceremonial gesture. Consultation cannot be made trustworthy by precision alone, but precision about a substantive action gives trust something assessable to rest on.",
      rubric: [
        [
          "Giữ phân biệt bảo đảm rõ với hàm ý hợp lý.",
          "Preserve the distinction between express guarantee and reasonable implication.",
          "保留明确保证与合理含义的区别。",
        ],
        [
          "Dẫn đúng cả hai nguồn, không tạo quyền phủ quyết.",
          "Attribute both sources accurately without inventing a veto.",
          "准确归属两来源，不编造否决权。",
        ],
        [
          "Bản sửa nêu người, hành động, thứ tự và giới hạn.",
          "The revision names actor, action, sequence and limits.",
          "修订明确主体、行动、顺序及边界。",
        ],
      ],
    },
    speaking: {
      prompt: [
        "Nói 150–250 từ tại diễn đàn để giải thích vì sao cả nghĩa hẹp và kỳ vọng cư dân phải được xem; đề nghị cam kết kiểm tra được và mời phản biện.",
        "Speak for 150–250 words at the forum, explaining why both narrow meaning and resident expectation matter. Propose a checkable commitment and invite challenge.",
        "在论坛用150–250词说明狭义与居民期待为何都重要，提出可核查承诺并邀请质疑。",
      ],
      model:
        "I do not think we should reduce this disagreement to careless listening or deliberate deception. The recorded sentence promises review, not agreement, and we should keep that distinction clear. However, the setting and the rejection of rubber-stamping could reasonably encourage a stronger expectation. A speaker with authority has some responsibility for that foreseeable effect. I suggest that the trust acknowledge that its assurance left the final decision-maker unclear. It can then explain that the board retains the decision while promising a published, reasoned response before it acts. That response should show which comments changed the design and why others were not adopted. This would be more useful than saying that comments matter without showing what that means. It would also give residents something they could examine and contest. Would such a response address the concern, or is there another procedural gap we have overlooked? We should hear that answer before treating the revised wording as a complete repair.",
      rubric: [
        [
          "Công nhận hai tầng nghĩa bằng giọng cân bằng.",
          "Acknowledge both levels of meaning with balanced delivery.",
          "以平衡表达承认两层含义。",
        ],
        [
          "Đề nghị kiểm tra được thay vì lời trấn an chung.",
          "Propose an assessable action rather than general reassurance.",
          "提出可评估行动而非泛泛安抚。",
        ],
        [
          "Câu hỏi cuối mở phản biện thực chất.",
          "The final question invites substantive challenge.",
          "结尾问题邀请实质质疑。",
        ],
      ],
    },
    review: [
      [
        "Nhớ lại câu có without; nêu điều kiện nào cần và điều gì không được hứa.",
        "Recall a sentence with without; identify what is required and what is not promised.",
        "回忆含without的句子，指出必要事项和未承诺事项。",
      ],
      [
        "Không nhìn mẫu, sửa một lời hứa mơ hồ thành hành động kiểm tra được.",
        "Without the model, revise an ambiguous promise into a checkable action.",
        "不看范文，把模糊承诺改为可核查行动。",
      ],
    ],
  },
  {
    title: [
      "Lời xin lỗi thiếu trọng tâm",
      "An apology with its centre missing",
      "失去中心的道歉",
    ],
    paragraphs: [
      [
        "A fictional theatre school changes the date of its final public performance after students have invited relatives and arranged time away from work. These sources are teaching simulations, not reports of a real dispute. The school's manager wants to acknowledge distress without claiming knowledge she does not possess. That legitimate caution, however, can become a rhetorical shelter: language that appears to accept responsibility may acknowledge only an audience's emotional reaction, leaving the institution's action almost invisible.",
        "Một trường sân khấu hư cấu đổi ngày diễn cuối sau khi sinh viên mời người nhà và thu xếp nghỉ làm. Hai nguồn là mô phỏng giảng dạy, không là vụ việc thật. Quản lý muốn nhận nỗi buồn mà không nhận điều chưa biết. Sự thận trọng chính đáng ấy có thể thành chỗ trú tu từ: lời có vẻ nhận trách nhiệm lại chỉ nhận phản ứng cảm xúc, gần như giấu hành động cơ quan.",
        "虚构戏剧学校在学生邀请亲属、安排工作请假后更改结业公演日期。两来源是教学模拟，不是真实纠纷报道。主管想承认困扰而不宣称未知事实，但合理谨慎也可能成为修辞庇护：貌似负责的语言只承认观众情绪，几乎隐去机构行为。",
      ],
      [
        "Source A is the initial statement: 'We regret any confusion that may have arisen regarding the revised schedule. If anyone felt inconvenienced, we are sorry. The arrangements were reviewed in light of operational requirements, and lessons will be learned.' Each clause offers something recognizable as an apology. Yet 'may have arisen' treats confusion as uncertain, 'felt inconvenienced' turns a practical disruption into a perception, and the passive description of review leaves unnamed the people who changed the date. The final promise has neither an actor nor a specified lesson.",
        "Nguồn A là thông báo đầu: 'Chúng tôi tiếc mọi nhầm lẫn có thể đã phát sinh về lịch sửa. Nếu ai cảm thấy bất tiện, chúng tôi xin lỗi. Việc sắp xếp được xem lại theo yêu cầu vận hành, và sẽ rút bài học.' Mỗi mệnh đề có dạng xin lỗi quen. Nhưng may have arisen làm nhầm lẫn thành chưa chắc, felt inconvenienced biến gián đoạn thực tế thành cảm nhận, câu bị động không nêu ai đổi ngày. Lời cuối không có người thực hiện hay bài học xác định.",
        "来源A是最初声明：‘我们对修订日程可能引起的任何混淆表示遗憾。如有人感到不便，我们道歉。安排已按运营要求重新审议，今后将吸取教训。’每句都有可辨的道歉形式，但may have arisen把混淆说成不确定，felt inconvenienced把实际扰动转成感受，被动审议不说谁改日期。末句既无主体，也无具体教训。",
      ],
      [
        "Source B is a student's reply. He accepts that the room may have become unavailable, but notes that the earlier invitation described the date as confirmed. His sister cannot attend the replacement evening, and he has already exchanged a work shift. He does not ask the school to guarantee that every relative can come. He asks it to acknowledge the change it made, explain when it knew about the room problem and provide a realistic route for individual concerns. He distinguishes the reason for the change from the way it was communicated.",
        "Nguồn B là thư sinh viên. Anh chấp nhận phòng có thể không còn dùng được nhưng thư mời trước gọi ngày đã xác nhận. Chị anh không đến tối thay thế được; anh đã đổi ca làm. Anh không đòi bảo đảm mọi người nhà đến được mà xin trường nhận thay đổi mình làm, giải thích biết vấn đề phòng lúc nào và có cách xử lý lo riêng thực tế. Anh tách lý do đổi với cách báo đổi.",
        "来源B是学生回复。他接受场地可能无法使用，但先前邀请称日期已确认。姐姐不能来替代晚场，他也已交换班次。他不要求保证所有亲属都能到，而要求学校承认所作更改、说明何时得知场地问题，并提供现实的个别沟通途径。他区分改期原因与通知方式。",
      ],
      [
        "The reply gives the manager a way out of a false choice. She need not either defend every decision or accept every allegation. The school can state what is established: it changed a previously confirmed date, and that change disrupted some arrangements. It can leave open what has not been checked, including whether an earlier warning was possible. Caution belongs around the unverified sequence, not around the existence of the change itself. The placement of uncertainty is therefore an ethical as well as a grammatical decision.",
        "Thư giúp quản lý thoát lựa chọn giả: không cần bảo vệ mọi quyết định hoặc nhận mọi cáo buộc. Trường có thể nêu điều rõ: đổi ngày từng xác nhận, gây đảo lộn một số thu xếp. Có thể để ngỏ điều chưa kiểm, gồm có báo sớm được không. Thận trọng nên quanh chuỗi sự việc chưa xác minh, không quanh sự tồn tại việc đổi. Đặt bất định ở đâu vì thế vừa là quyết định ngữ pháp vừa đạo đức.",
        "回复让主管摆脱假两难：不必维护每个决定，也不必接受每项指控。学校可说已确定的事：更改了曾确认的日期，并扰乱一些安排；可保留未核实部分，包括能否更早预警。谨慎应围绕未核实的时间线，而非更改本身是否存在。不确定性的位置因此既是语法选择，也是伦理选择。",
      ],
      [
        "A revised statement might begin, 'We changed the confirmed performance date, and we are sorry for the disruption this caused.' It could then give the verified room explanation, identify a contact person and say when the communication sequence will be reviewed. These additions do not erase the student's lost evening. Nor should a contact address be presented as though providing it were compensation. What changes is the statement's centre: it moves from possible feelings to an acknowledged action, a bounded explanation and an available response.",
        "Thông báo sửa có thể mở 'Chúng tôi đổi ngày diễn đã xác nhận, và xin lỗi vì xáo trộn việc đó gây ra.' Sau đó nêu lý do phòng đã kiểm, người liên hệ và lúc xem chuỗi báo tin. Những điều thêm không xóa tối người sinh viên mất. Cũng không nên gọi địa chỉ liên hệ là bồi đắp. Trọng tâm đổi: từ cảm xúc có thể có sang hành động được nhận, giải thích có giới hạn và phản hồi có thể tiếp cận.",
        "修订可开头说：‘我们更改了已确认的演出日期，对由此造成的扰动道歉。’随后给已核实场地解释、联系人及审查通知时间线的时间。这些并不抹去学生失去的晚上，也不该把联系地址说成补偿。改变的是中心：从可能的感受转向承认的行动、有边界解释和可获得的回应。",
      ],
      [
        "Tone complicates this repair. A brisk list of remedies can sound as though the institution wants gratitude for fixing a problem it created. An elaborate expression of sorrow can sound theatrical if it displaces practical information. Neither sincerity nor insincerity can be established from one formula alone. The analyst should examine the relation between acknowledgement, explanation and action, as well as what a reasonable reader would have to infer. Direct agency does not require aggression; measured pacing can make responsibility audible without turning an apology into a performance of self-punishment.",
        "Giọng điệu làm sửa khó hơn. Liệt kê giải pháp gấp có thể nghe như trường muốn được cảm ơn vì sửa lỗi mình tạo. Nỗi tiếc diễn dài có thể thành kịch nếu đẩy thông tin thực ra ngoài. Không công thức đơn lẻ nào chứng minh thật lòng hay không. Phân tích quan hệ giữa thừa nhận, giải thích, hành động và điều người đọc hợp lý phải suy. Gọi thẳng chủ thể không cần hung hăng; nhịp vừa giúp nghe trách nhiệm mà không biến xin lỗi thành màn tự phạt.",
        "语气让修复更复杂。急促列补救办法，可能听来像机构要求因修自己造成的问题而被感谢；过度铺陈遗憾、挤掉实用信息，也可能显得戏剧化。单一套语不能证明真诚或虚伪。应考察承认、解释、行动的关系及合理读者须推断什么。直接说明主体不等于攻击；适度节奏可让责任被听见，而不把道歉演成自罚。",
      ],
      [
        "A critical synthesis should therefore resist judging the statement solely by whether it contains 'sorry'. The question is what that sorrow attaches to, which facts remain hedged and which next steps are proportionate to the harm described. Source B sharpens those questions without settling the unverified chronology. Source A supplies the language to revise, not sufficient evidence of a hidden motive. Keeping those limits visible makes the critique harder, and also fairer.",
        "Tổng hợp phê bình vì thế đừng chỉ xét có từ sorry. Hãy hỏi tiếc gắn với gì, sự thật nào còn giảm chắc và bước tiếp có tương xứng tổn thất được mô tả không. B làm rõ câu hỏi mà không xác định chuỗi thời gian chưa kiểm. A cho ngôn ngữ cần sửa, chưa đủ chứng cứ động cơ giấu. Giữ giới hạn khiến phê bình khó hơn nhưng công bằng hơn.",
        "批判综合不应只看有没有sorry。要问遗憾依附什么、哪些事实仍被弱化、下一步是否与所述损失相称。B使问题尖锐，却没有确定未核实时间线；A提供待修语言，不足以证明隐藏动机。保留这些边界使批评更难，也更公正。",
      ],
    ],
    explanation: [
      "Xem lời xin lỗi nhận hành động hay chỉ cảm xúc. Đặt bất định đúng phần chưa biết, tách nguyên nhân với cách báo và không suy động cơ từ một công thức.",
      "Ask whether an apology acknowledges action or only feelings. Place uncertainty around what remains unknown, separate cause from communication, and avoid inferring motive from a formula.",
      "考察道歉承认行动还是仅感受，把不确定性放在未知处，区分原因与沟通，不从套语推定动机。",
    ],
    objectives: [
      [
        "Phân tích tác dụng của bị động, điều kiện và mức chắc trong xin lỗi.",
        "Analyse passive agency, conditionality and certainty in an apology.",
        "分析道歉中的被动主体、条件性和确定程度。",
      ],
      [
        "Sửa thông báo có trách nhiệm mà giữ giới hạn chứng cứ.",
        "Revise a statement responsibly while preserving evidential limits.",
        "负责任地修订声明，同时保留证据边界。",
      ],
    ],
    points: [
      {
        title: [
          "Bất định gắn đúng đối tượng",
          "Attaching uncertainty precisely",
          "精确附着不确定性",
        ],
        explanation: [
          "Đừng hedge việc đổi đã rõ; hedge thời điểm chưa kiểm. Tách mệnh đề biết với mệnh đề chưa biết.",
          "Do not hedge an established change; hedge the unchecked timeline. Separate known and unknown clauses.",
          "不要弱化已确定更改，应限定未核实时间线，分开已知与未知分句。",
        ],
        examples: [
          [
            "We changed the date; whether earlier notice was possible is under review.",
            "Chúng tôi đổi ngày; việc có thể báo sớm đang được xem.",
            "我们改了日期；能否更早通知正在审查。",
          ],
          [
            "The disruption is established, although its full extent is not yet known.",
            "Xáo trộn đã rõ, dù chưa biết hết mức độ.",
            "扰动已确定，尽管全貌尚不清楚。",
          ],
        ],
      },
      {
        title: [
          "Chủ thể không cần tự kết án",
          "Agency without self-condemnation",
          "说明主体而不自我定罪",
        ],
        explanation: [
          "We changed nêu trách nhiệm hành động, không tự là thừa nhận mọi cáo buộc. Xin lỗi, lý do và phản hồi làm ba chức năng khác.",
          "We changed identifies agency without accepting every allegation. Apology, explanation and response perform distinct functions.",
          "we changed说明行动主体，不等于接受每项指控；道歉、解释和回应作用不同。",
        ],
        examples: [
          [
            "We are sorry for the disruption our change caused.",
            "Chúng tôi xin lỗi vì xáo trộn việc đổi gây ra.",
            "我们为更改造成的扰动道歉。",
          ],
          [
            "The explanation accounts for the change; it does not undo its effects.",
            "Giải thích nêu lý do đổi, không xóa tác động.",
            "解释说明更改原因，却不撤销影响。",
          ],
        ],
      },
    ],
    vocabulary: [
      [
        "rhetorical shelter",
        "chỗ trú tu từ",
        "wording that protects a position indirectly",
        "修辞庇护",
      ],
      [
        "agency",
        "chủ thể hành động",
        "identifiable responsibility for action",
        "行动主体",
      ],
      [
        "inconvenienced",
        "bị bất tiện",
        "put to practical difficulty",
        "感到不便的",
      ],
      [
        "chronology",
        "trình tự thời gian",
        "the sequence of events",
        "时间顺序",
      ],
      [
        "allegation",
        "cáo buộc chưa xác minh",
        "an unproven claim of wrongdoing",
        "未证实指控",
      ],
      ["verified", "đã xác minh", "checked against evidence", "已核实的"],
      ["bounded", "có giới hạn", "limited in scope", "有边界的"],
      [
        "displaces",
        "đẩy sang ngoài",
        "takes the place of something important",
        "挤掉",
      ],
      [
        "proportionate",
        "tương xứng",
        "appropriate to the scale of an issue",
        "相称的",
      ],
      [
        "sincerity",
        "sự thành thật",
        "honest expression of feeling or intention",
        "真诚",
      ],
      ["self-punishment", "tự trừng phạt", "punishing oneself", "自罚"],
      [
        "hedged",
        "được giảm mức chắc",
        "qualified in certainty or scope",
        "有所限定的",
      ],
    ],
    questions: [
      [
        "What does 'felt inconvenienced' shift attention towards?",
        [
          "The timetable decision itself",
          "The audience's perception",
          "The verified room chronology",
        ],
        1,
        "Felt places the focus on perceived inconvenience rather than directly naming disruption.",
      ],
      [
        "What does Source B explicitly distinguish?",
        [
          "The cause of the change and how it was communicated",
          "Sincere staff and insincere students",
          "A confirmed performance and an unconfirmed work shift",
        ],
        0,
        "The student accepts a possible room problem while questioning communication and acknowledgement.",
      ],
      [
        "Where is caution most appropriately placed?",
        [
          "Around whether the school changed the date",
          "Around whether every concern deserves contact",
          "Around the unchecked possibility of earlier notice",
        ],
        2,
        "The change is established; whether an earlier warning was possible remains unverified.",
      ],
      [
        "Why is a contact address not equivalent to compensation?",
        [
          "It offers a response route without undoing the loss.",
          "It proves that no inconvenience occurred.",
          "It guarantees that every concern will be resolved.",
        ],
        0,
        "A practical route can be useful while remaining distinct from restoration of lost arrangements.",
      ],
      [
        "What cannot be concluded from one apology formula?",
        [
          "That the wording makes some matters uncertain",
          "The speaker's sincerity or hidden motive",
          "That the passive omits an explicit actor",
        ],
        1,
        "The wording can be analysed, but motive and sincerity require evidence beyond the formula.",
      ],
      [
        "Which synthesis is most defensible?",
        [
          "The statement contains sorry, so the concern is answered.",
          "The passive proves that management knew the change was avoidable.",
          "The statement needs clearer agency while chronology remains open.",
        ],
        2,
        "This critiques the language without settling unknown facts about what management knew.",
      ],
    ],
    typing: [
      "Order extent, although, full, its to complete: The disruption is established, ___ is not yet known.",
      "although its full extent",
      "Although introduces concession, while its links extent to the established disruption.",
    ],
    pronunciation: [
      [
        "We changed the date, and we are sorry for the disruption.",
        "Nhấn changed và disruption, ngắt vừa; không đọc sorry lướt như nghĩa vụ.",
        "Stress changed and disruption, with a measured pause; do not rush sorry as a formality.",
        "重读changed与disruption，适度停顿，不把sorry匆匆当手续。",
      ],
      [
        "The cause is explained; the effect is not erased.",
        "Hai nhịp đối xứng, nhấn explained/erased để tách chức năng.",
        "Use parallel thought groups and contrast explained with erased.",
        "使用平行意群，对比explained与erased。",
      ],
    ],
    writing: {
      prompt: [
        "Viết 210–300 từ phê bình rồi sửa lời xin lỗi của mô phỏng, dùng A/B, đặt bất định đúng chỗ và nêu phản hồi khả thi; không suy động cơ hoặc hứa bồi thường chưa có.",
        "Write 210–300 words critiquing and revising the simulated apology. Use A/B, attach uncertainty precisely and offer a feasible response without inventing motives or compensation.",
        "用210–300词批评并修订模拟道歉，使用A/B，精确限定未知并给可行回应，不编造动机或补偿。",
      ],
      model:
        "Source A acknowledges possible confusion and feelings of inconvenience, but leaves the school's action outside the centre of the apology. Its passive account of review also obscures who changed the date. Source B makes a narrower and more useful request than a demand that every relative be accommodated: acknowledge the confirmed date's alteration, explain the known sequence and provide a route for individual concerns. The revision should therefore separate established disruption from unresolved questions about earlier notice. I propose: 'We changed the confirmed performance date, and we are sorry for the disruption this caused to students and their families. The room was unavailable for the original evening. We are reviewing when that information reached the school and whether our notice could have been earlier. The course administrator will respond to individual scheduling concerns, and we will publish an account of the communication review by the stated review date.' Before publication, the school would need to name that administrator and supply a date it could meet. The statement does not pretend that an address restores the student's sister's attendance. Nor does it assume that the room problem was avoidable. It takes responsibility for the action it can identify while keeping the unverified chronology open. This is a more accountable apology, although its eventual value will depend on whether the promised review and responses occur rather than on the elegance of the revised wording alone.",
      rubric: [
        [
          "Xác định câu giảm trách nhiệm bằng chứng ngôn ngữ.",
          "Identify responsibility-shifting wording with textual evidence.",
          "以语言证据指出转移责任的措辞。",
        ],
        [
          "Bản sửa tách sự thật đã rõ với chuỗi chưa kiểm.",
          "The revision separates established facts from unchecked chronology.",
          "修订区分已定事实与未核实时间线。",
        ],
        [
          "Không đánh đồng giải thích, xin lỗi và bồi đắp.",
          "Do not conflate explanation, apology and restoration.",
          "不混同解释、道歉与恢复损失。",
        ],
      ],
    },
    speaking: {
      prompt: [
        "Nói 150–250 từ cho quản lý muốn dùng thông báo cũ: giải thích hai điểm sửa, công nhận giới hạn chứng cứ và đề nghị giọng điệu cùng hành động phù hợp.",
        "Speak for 150–250 words to a manager defending the original statement. Explain two revisions, acknowledge evidential limits and recommend suitable delivery and action.",
        "用150–250词对维护原声明的主管说明两处修改，承认证据局限，并建议合适表达与行动。",
      ],
      model:
        "I understand why you do not want to accept facts that have not been checked. But the uncertainty should attach to the chronology, not to whether the school changed a confirmed date. We can say directly that we changed it and apologise for the disruption. That does not establish that earlier notice was possible, and we should explain that this question remains under review. Secondly, I would replace 'if anyone felt inconvenienced' because the student's reply describes practical arrangements, not merely an emotional interpretation. A named contact and a review date would give the acknowledgement a visible next step. They should not be described as compensation or as a guarantee that every concern will be resolved. In delivery, I would avoid both rushing the apology and dwelling theatrically on regret. The action, its effect and the bounded response should be equally clear. We cannot prove sincerity with a phrase, but we can give readers a statement whose factual claims and future actions they can assess.",
      rubric: [
        [
          "Công nhận lo chính đáng rồi sửa phạm vi thận trọng.",
          "Acknowledge legitimate caution and relocate its scope.",
          "承认合理谨慎并调整其范围。",
        ],
        [
          "Nêu hai sửa cụ thể có dẫn chứng.",
          "Give two concrete, evidenced revisions.",
          "给出两处有依据的具体修改。",
        ],
        [
          "Giọng nói hỗ trợ trách nhiệm, không diễn cảm quá mức.",
          "Delivery supports responsibility without excessive performance.",
          "表达支持负责而非过度表演。",
        ],
      ],
    },
    review: [
      [
        "Nhớ ba cách tránh chủ thể trong A và sửa một cách.",
        "Recall three ways Source A avoids agency and revise one.",
        "回忆A回避主体的三种方式并修改一种。",
      ],
      [
        "Tự viết hai câu tách sự thật đã biết với phần đang xem.",
        "Write two sentences separating a known fact from what remains under review.",
        "自行写两句区分已知与待审部分。",
      ],
    ],
  },
  {
    title: [
      "Nụ cười bên lề",
      "Reading the smile in the margin",
      "读出页边的微笑",
    ],
    paragraphs: [
      [
        "The following fictional passages describe the same dinner at a small writers' club. They are original literary simulations, not historical testimony. Source A is a letter from Nell, a young guest, to a friend; Source B is the steward's private notebook. Neither voice is supplied as the author's final judgement. Their juxtaposition asks the reader to distinguish what happened, how a narrator presents it and what an apparently complimentary sentence might invite us to understand without openly stating it.",
        "Hai đoạn hư cấu sau mô tả cùng bữa tối tại câu lạc bộ nhà văn nhỏ. Đây là mô phỏng văn học nguyên gốc, không chứng ngôn lịch sử. A là thư khách trẻ Nell cho bạn; B là sổ riêng người quản bàn. Không giọng nào là phán quyết cuối tác giả. Đặt cạnh nhau đòi tách sự việc, cách người kể trình bày và điều câu dường khen mời hiểu mà không nói thẳng.",
        "以下虚构片段描述小作家俱乐部同一晚餐，是原创文学模拟，非历史证词。A为年轻客人Nell致友人的信，B为管事的私人笔记。两种声音都不是作者最终判断。并置要求区分事件、叙述呈现及貌似称赞的句子未明说却邀请理解的意思。",
      ],
      [
        "Source A reads: 'Mr Vale welcomed us with that remarkable generosity which leaves nothing for anyone else to do. He chose our places, our wine and, by the second course, our opinions. The new members sat near the door, where we could admire the established writers without troubling them with introductions. When I mentioned my unfinished novel, he kindly explained why finishing it would probably be unnecessary. I have never enjoyed such complete freedom from the burden of speaking. We left early, which he described as proof that the evening had been comfortably informal.'",
        "Nguồn A: 'Ông Vale chào chúng tôi với sự hào phóng kỳ lạ chẳng để ai còn việc gì. Ông chọn chỗ, rượu, và đến món hai chọn cả ý kiến của chúng tôi. Thành viên mới ngồi gần cửa, đủ ngắm nhà văn đã nổi danh mà khỏi làm phiền giới thiệu. Khi tôi nói tiểu thuyết chưa xong, ông tử tế giải thích vì sao có lẽ không cần hoàn thành. Tôi chưa từng hưởng tự do trọn vẹn khỏi gánh nặng phát biểu thế. Chúng tôi ra sớm, được ông gọi là chứng minh buổi tối thoải mái thân mật.'",
        "来源A：‘Vale先生以那种不给别人留下任何事可做的非凡慷慨欢迎我们。他选了座位、酒，第二道菜时连我们的观点也选了。新成员坐门边，可欣赏成名作家而不必用自我介绍打扰他们。我提到未写完的小说，他体贴解释为何大概不必写完。我从未如此完全摆脱发言负担。我们提早离开，他称这证明当晚舒适随意。’",
      ],
      [
        "Source B records: 'The room was smaller than expected because the rear section was being painted. Vale selected the seats before the guests arrived. I suggested mixing the tables, but he preferred to keep his regular group together. He did order wine for everyone; I cannot say whether anyone had been asked about a preference. Two new members left before coffee. Vale told me they had another engagement. I noticed that Nell's place card had been turned face down, though that may have happened while the plates were cleared.' The notebook records details but does not explain every motive.",
        "Nguồn B ghi: 'Phòng nhỏ hơn dự kiến vì khu sau đang sơn. Vale chọn ghế trước khách đến. Tôi gợi trộn bàn, ông muốn giữ nhóm quen. Ông có gọi rượu cho tất cả; tôi không biết đã hỏi ai thích gì. Hai người mới ra trước cà phê. Vale bảo họ có cuộc hẹn khác. Tôi thấy thẻ tên Nell úp xuống, có thể lúc dọn đĩa.' Sổ ghi chi tiết nhưng không giải thích mọi động cơ.",
        "来源B：‘后区正在油漆，房间比预期小。Vale在客人来前安排座位。我建议混坐，他宁愿熟人同桌。他确实给所有人点酒，是否问过偏好我不知道。两位新成员在咖啡前离开；Vale说他们另有约。我注意到Nell名牌翻面，但也可能是收盘时弄的。’笔记记录细节，不解释所有动机。",
      ],
      [
        "The letter's irony is not established merely by calling its tone sarcastic. The reader must show the mismatch between positive labels and their consequences. Generosity removes choice; kindness discourages writing; freedom means exclusion from conversation. The escalating list of places, wine and opinions moves from plausible hospitality to control of something a host cannot literally select. That impossible final item makes the earlier compliments unstable. A flat paraphrase, 'Vale was rude', would discard the precise way Nell turns the language of welcome against an experience of being managed.",
        "Không thể chứng minh mỉa mai chỉ bằng gọi giọng châm biếm. Cần chỉ lệch giữa nhãn tích cực với hệ quả: hào phóng bỏ lựa chọn, tử tế ngăn viết, tự do là bị loại khỏi trao đổi. Danh sách tăng từ chỗ, rượu đến ý kiến đi từ hiếu khách hợp lý sang kiểm soát thứ chủ không thể chọn theo nghĩa đen. Mục cuối bất khả làm lời khen trước lung lay. Diễn 'Vale thô lỗ' làm mất cách chính xác Nell dùng ngôn ngữ chào đón chống trải nghiệm bị điều khiển.",
        "不能只称语气讽刺就证明反讽。须指出正面标签与后果错位：慷慨剥夺选择，体贴阻止写作，自由意味着被排除于谈话。座位、酒、观点的递进从合理招待走向主人不能字面选择的东西；不可能的末项使前面的赞美不稳。平说‘Vale无礼’会丢失Nell如何用欢迎语言反击被管理的体验。",
      ],
      [
        "The notebook complicates rather than cancels this reading. Painting provides a practical explanation for reduced space, but does not settle the choice to separate newcomers. The turned card could be a deliberate gesture, an accident or a detail Nell never noticed. It should not become decisive proof of humiliation. Likewise, Vale's report of another engagement is an attributed explanation, not independent confirmation of the guests' reason for leaving. The sources can support an account of unequal hospitality while leaving several actions and intentions unresolved.",
        "Sổ làm cách đọc phức tạp chứ không hủy. Sơn giải thích diện tích giảm nhưng không quyết việc tách người mới. Thẻ úp có thể cố ý, tai nạn hay Nell không thấy; không nên thành chứng cứ quyết định nhục mạ. Vale nói hẹn khác là giải thích được gắn nguồn, không xác nhận độc lập lý do ra. Hai nguồn có thể hỗ trợ tiếp đón bất bình đẳng mà vẫn để ngỏ hành động, ý định.",
        "笔记使解读复杂，而非取消它。油漆解释空间缩小，却不确定分开新人的选择。名牌翻面可能故意、偶然，或Nell从未注意；不应作为羞辱的决定性证明。Vale说另有约是归属他的解释，非独立确认离场原因。来源可支持不平等招待的解读，同时保留若干行为和意图未定。",
      ],
      [
        "A reader might object that Nell's wit makes her account self-serving. She writes to a friend, perhaps hoping for sympathy, and her polished reversals make her seem intellectually superior to the host. That possibility belongs in the interpretation. It does not make the letter worthless or mean that every incident is invented. Literary analysis can recognise a narrator's persuasive investment without replacing one absolute judgement with another. The question becomes how the text recruits us: through shared amusement, selective detail and the pleasure of seeing an authority figure lose control of his own flattering vocabulary.",
        "Có thể phản bác sự dí dỏm làm Nell thiên về mình. Cô viết cho bạn, có lẽ mong đồng cảm; đảo ý trau chuốt khiến mình trí tuệ hơn chủ. Khả năng ấy thuộc diễn giải, không làm thư vô giá trị hay mọi việc bịa. Phân tích văn học nhận lợi ích thuyết phục người kể mà không thay phán tuyệt đối bằng cái khác. Hãy hỏi văn bản lôi kéo ta thế nào: cười chung, chọn chi tiết, vui nhìn người quyền thế mất kiểm soát vốn từ tâng bốc của mình.",
        "读者可反驳Nell的机智使叙述利己：给朋友写信也许求同情，精巧反转让她显得比主人聪明。这可能性应纳入解释，却不使信无价值或所有事都编造。文学分析可承认叙述者的劝服投入，而不把一种绝对判断换成另一种。问题转为文本如何招募我们：共同发笑、选择细节，以及看权威失去对自我美化词汇的控制之乐。",
      ],
      [
        "A strong commentary consequently preserves the double movement. Nell's compliments expose restriction, while her elegance also shapes the terms on which we judge it. The steward supplies corroborating limits and alternative explanations, not a neutral key that unlocks the only correct story. Reading the smile in the margin means explaining an invitation to irony with textual evidence, then showing where that invitation stops short of proof about the world beyond the two voices.",
        "Bình luận mạnh giữ hai chiều: lời khen Nell lộ hạn chế, sự tinh tế cũng định cách ta xét. Quản bàn cho giới hạn đối chứng và cách giải khác, không chìa trung lập mở chuyện đúng duy nhất. Đọc nụ cười bên lề là dùng văn bản giải lời mời hiểu mỉa mai rồi chỉ chỗ lời mời chưa đủ chứng minh thế giới ngoài hai giọng.",
        "有力评论保留双向运动：Nell赞美揭露限制，她的优雅也塑造判断条件。管事提供有限佐证与替代解释，不是解锁唯一故事的中立钥匙。读出页边微笑，就是用文本证据解释反讽邀请，再指出它不足以证明两声音之外的世界。",
      ],
    ],
    explanation: [
      "Chứng minh mỉa mai qua lệch nghĩa, cấu trúc tăng và người kể có mục đích. Dùng nguồn đối chiếu để giới hạn suy luận, không biến nó thành chìa đúng tuyệt đối.",
      "Demonstrate irony through semantic mismatch, escalation and narratorial investment. Use the contrasting source to constrain inference, not as an absolute interpretive key.",
      "通过语义错位、递进及叙述投入证明反讽，用对照来源限制推论，而非当绝对解释钥匙。",
    ],
    objectives: [
      [
        "Đưa diễn giải giọng điệu có chứng cứ và cách đọc thay thế.",
        "Offer an evidenced interpretation of tone with an alternative reading.",
        "提供有证据的语气解释及替代解读。",
      ],
      [
        "Phân biệt đối chứng sự việc với chứng minh động cơ.",
        "Distinguish corroboration of an event from proof of motive.",
        "区分事件佐证与动机证明。",
      ],
    ],
    points: [
      {
        title: [
          "Lời khen tự phá nghĩa",
          "Self-undermining praise",
          "自我拆解的赞美",
        ],
        explanation: [
          "Khi khen dẫn đến mất lựa chọn, đọc quan hệ từ-kết quả chứ không chỉ nhãn tone. Liệt kê tăng làm chi tiết cuối đổi cách hiểu cả chuỗi.",
          "When praise leads to lost choice, analyse wording and consequence. Escalation lets a final item alter the entire sequence.",
          "赞美导致失去选择时，分析措辞与后果；递进末项可改变整个序列理解。",
        ],
        examples: [
          [
            "He generously relieved us of every decision, including our opinions.",
            "Ông hào phóng giải chúng tôi khỏi mọi quyết định, cả ý kiến.",
            "他慷慨免去我们所有决定，包括观点。",
          ],
          [
            "Her freedom from speaking is presented as a benefit with a restrictive cost.",
            "Tự do khỏi nói được trình như lợi nhưng có giá hạn chế.",
            "免于发言的自由被呈为好处，却有受限代价。",
          ],
        ],
      },
      {
        title: [
          "Độ tin của người kể có giới hạn",
          "Bounded narratorial reliability",
          "有限的叙述可靠性",
        ],
        explanation: [
          "Self-serving không tự là fabricated. Nêu người kể muốn gì và phần nào nguồn kia kiểm được.",
          "Self-serving does not automatically mean fabricated. Identify the narrator's interest and what the other source can check.",
          "利己不自动等于编造；明确叙述者利益及另一来源能核对什么。",
        ],
        examples: [
          [
            "The notebook supports separate seating, but not the host's intention to humiliate.",
            "Sổ hỗ trợ việc ngồi tách, không ý định làm nhục.",
            "笔记支持分坐事实，却不证明主人羞辱意图。",
          ],
          [
            "Nell's polished wit invites sympathy without guaranteeing factual completeness.",
            "Dí dỏm trau chuốt mời đồng cảm, không bảo đảm đủ sự thật.",
            "Nell精巧机智引人同情，却不保证事实完整。",
          ],
        ],
      },
    ],
    vocabulary: [
      [
        "juxtaposition",
        "đặt cạnh đối chiếu",
        "placing accounts side by side",
        "并置",
      ],
      [
        "irony",
        "mỉa mai lệch nghĩa",
        "a gap between literal praise and invited meaning",
        "反讽",
      ],
      ["escalating", "tăng dần", "increasing in force or scope", "递进的"],
      ["hospitality", "sự tiếp đãi", "the reception of guests", "招待"],
      [
        "unstable",
        "không ổn định về nghĩa",
        "open to reinterpretation",
        "不稳定的",
      ],
      [
        "paraphrase",
        "diễn đạt lại",
        "a restatement in different words",
        "改述",
      ],
      [
        "attributed",
        "được gắn người nói",
        "identified as belonging to a speaker",
        "归属的",
      ],
      [
        "corroborating",
        "đối chứng hỗ trợ",
        "supporting with another account",
        "佐证的",
      ],
      [
        "self-serving",
        "có lợi cho người kể",
        "serving the speaker's own position",
        "利己的",
      ],
      [
        "persuasive investment",
        "lợi ích thuyết phục",
        "an interest in directing an audience's judgement",
        "劝服投入",
      ],
      [
        "recruits",
        "lôi kéo người đọc",
        "draws someone into a shared position",
        "招募",
      ],
      [
        "flattering",
        "tâng bốc",
        "giving pleasing positive descriptions",
        "美化的",
      ],
    ],
    questions: [
      [
        "Which feature most directly destabilises the letter's praise?",
        [
          "The choice of a dinner setting",
          "The host selecting the guests' opinions",
          "The friend's absence from the room",
        ],
        1,
        "Selecting opinions extends hospitality into impossible literal control, recasting the compliments.",
      ],
      [
        "What does the painting explanation establish?",
        [
          "A possible practical reason for reduced space",
          "A complete justification for seating newcomers separately",
          "That Nell invented the seating arrangement",
        ],
        0,
        "Reduced space is explained, but the distribution of seats still requires separate interpretation.",
      ],
      [
        "Why is the turned card inconclusive?",
        [
          "Nell explicitly says she turned it herself.",
          "The steward identifies the host's motive.",
          "Several explanations remain compatible with the observation.",
        ],
        2,
        "The notebook leaves accident and deliberate gesture open and does not establish humiliation.",
      ],
      [
        "What would 'Vale was rude' lose?",
        [
          "The mechanism by which complimentary language becomes restrictive",
          "The steward's full name",
          "The sequence of the meal's dishes",
        ],
        0,
        "A flat label removes the text's precise reversals of welcome, kindness and freedom.",
      ],
      [
        "How should Nell's wish for sympathy affect analysis?",
        [
          "It makes corroborating details irrelevant.",
          "It should be considered without making every event fictional within the story.",
          "It establishes the steward as an entirely neutral judge.",
        ],
        1,
        "Narratorial investment shapes presentation but does not automatically disprove events.",
      ],
      [
        "Which conclusion best respects both sources?",
        [
          "Every compliment should be taken literally.",
          "The notebook proves deliberate humiliation at every step.",
          "Unequal hospitality is supported, while some intentions remain open.",
        ],
        2,
        "This uses common evidence while retaining limits on motive and the uncertain card detail.",
      ],
    ],
    typing: [
      "Order of, stops, short to form a three-word limit: The notebook ___ proving a deliberate attempt to humiliate.",
      "stops short of",
      "Stops short of marks a limit: supporting details do not reach proof of the stronger motive.",
    ],
    pronunciation: [
      [
        "He chose our places, our wine and our opinions.",
        "Tăng nhẹ qua danh sách rồi nhấn opinions; tránh diễn giọng chế nhạo quá mức thay cho chứng cứ.",
        "Build the list lightly, stressing opinions; do not substitute exaggerated mockery for evidence.",
        "轻微递进列表并重读opinions，不以夸张嘲笑代替证据。",
      ],
      [
        "The detail supports a reading; it does not settle a motive.",
        "Nhấn supports/settle, ngắt ở ranh giới để giữ mức chắc.",
        "Contrast supports and settle, pausing at the boundary to preserve evidential strength.",
        "对比supports与settle，在边界停顿保留证据强度。",
      ],
    ],
    writing: {
      prompt: [
        "Viết bình luận văn học 210–300 từ về mỉa mai trong A, dùng hai chi tiết từ B để hỗ trợ hoặc giới hạn; xét lợi ích người kể và phản bác cách đọc thay thế có lý.",
        "Write a 210–300-word literary commentary on Source A's irony. Use two details from B to support or limit it, consider narratorial investment and answer a plausible alternative reading.",
        "用210–300词评论A的反讽，以B两个细节支持或限制，考虑叙述者投入并回应合理替代解读。",
      ],
      model:
        "Nell's letter turns the vocabulary of welcome into an account of restriction. The host's generosity leaves guests nothing to choose, while his kindness makes finishing her novel unnecessary. Most sharply, the list of places, wine and opinions moves from ordinary hospitality to a choice that cannot literally belong to the host. This final item invites us to reinterpret the earlier compliments as ironic. The freedom from speaking is consequently not simple relief but exclusion presented in flattering terms. Source B supports the unequal distribution of hospitality: the steward proposed mixing tables, and Vale preferred his regular group together. It also limits the interpretation. Painting explains some reduction in space, and the turned card might be an accident rather than an intentional insult. Vale's account of another engagement remains attributed, not independently verified. A charitable reading might see an over-organising host rather than a conscious attempt to humiliate. That alternative does not remove Nell's experience of being managed, but it makes a claim about deliberate cruelty harder to sustain. Her letter is itself persuasive: polished reversals make her entertaining and invite her friend's sympathy. We should recognise that investment without treating it as proof that the events were invented. The texts support an interpretation of unequal hospitality and social control, while resisting a complete verdict on motive. The irony lies in this carefully constructed gap between welcoming labels and restricted choices, not merely in a hostile tone we attribute to Nell.",
      rubric: [
        [
          "Giải thích cơ chế mỉa mai bằng trích chi tiết cụ thể.",
          "Explain irony's mechanism through specific textual details.",
          "用具体文本细节解释反讽机制。",
        ],
        [
          "B được dùng cả hỗ trợ và giới hạn suy luận.",
          "Use B for both corroboration and inferential limits.",
          "用B既佐证又限制推论。",
        ],
        [
          "Xét người kể và đáp một cách đọc thay thế hợp lý.",
          "Consider narratorial interest and answer a plausible alternative.",
          "考虑叙述者利益并回应合理替代解读。",
        ],
      ],
    },
    speaking: {
      prompt: [
        "Nói 150–250 từ trong nhóm đọc: bảo vệ cách đọc mỉa mai mà không dùng giọng chế thay chứng cứ; công nhận một chi tiết chưa rõ và mời cách đọc khác.",
        "Speak for 150–250 words in a reading group, defending irony without performing mockery in place of evidence. Acknowledge an unresolved detail and invite another reading.",
        "在读书组用150–250词有证据地说明反讽，不以模仿嘲讽替代分析，承认未定细节并邀请其他解读。",
      ],
      model:
        "I read the letter as ironic because its compliments repeatedly lead to a loss of choice. Generosity decides everything for the guests, kindness discourages Nell's novel, and freedom means not speaking. The list ending in opinions is particularly important: a host can select wine, but not literally select what others think. That contrast makes the positive language unstable. The steward's notebook supports separate seating and Vale's preference for his regular group. Yet it does not prove that the turned card was a deliberate insult, and painting provides a practical explanation for the smaller room. We should also remember that Nell is writing to a friend and presents herself through polished wit. Her wish for sympathy may shape the account without making it entirely unreliable. I therefore favour a reading of unequal hospitality rather than a complete verdict about cruelty. Could we explain the host as over-organising rather than malicious, and would that change the restrictive effect Nell describes?",
      rubric: [
        [
          "Dùng ít nhất hai quan hệ từ-kết quả chứng minh giọng.",
          "Use at least two wording–consequence relations to support tone.",
          "至少用两组措辞与后果关系说明语气。",
        ],
        [
          "Giữ chi tiết chưa rõ và lợi ích người kể.",
          "Preserve an unresolved detail and narratorial interest.",
          "保留未定细节和叙述者利益。",
        ],
        [
          "Câu hỏi mời diễn giải khác có căn cứ.",
          "Invite an evidenced alternative interpretation.",
          "邀请有依据的替代解释。",
        ],
      ],
    },
    review: [
      [
        "Nhớ lại danh sách ba mục và giải thích mục cuối đổi toàn chuỗi.",
        "Recall the three-item list and explain how its last item changes the sequence.",
        "回忆三项列表，解释末项如何改变序列。",
      ],
      [
        "Không nhìn bài, phân biệt hỗ trợ sự việc và chứng minh động cơ bằng ví dụ mới.",
        "Without the text, distinguish event support from motive proof with a new example.",
        "不看原文，以新例区分事件支持与动机证明。",
      ],
    ],
  },
  {
    title: [
      "Ký ức nào còn sau biên tập?",
      "Whose memory survives the edit?",
      "编辑后留下谁的记忆？",
    ],
    paragraphs: [
      [
        "A fictional neighbourhood archive prepares a panel about the reopening of a communal workshop. Source A is an editor's planning note; Source B is an invented interview extract from Mara, who worked there. Both are teaching simulations. The challenge is not to decide whether editing should occur: a public panel cannot reproduce an hour of conversation. It is to distinguish compression that preserves a speaker's position from compression that quietly replaces it with the institution's preferred story of collective recovery.",
        "Kho tư liệu khu phố hư cấu soạn bảng về xưởng chung mở lại. A là ghi chú biên tập; B là đoạn phỏng vấn sáng tác của Mara từng làm ở đó. Cả hai là mô phỏng giảng dạy. Khó khăn không phải có biên tập không: bảng không chép một giờ nói. Cần tách nén giữ vị trí người nói với nén âm thầm thay nó bằng chuyện phục hồi tập thể cơ quan muốn.",
        "虚构社区档案馆为共同作坊重开准备展板。A是编辑计划，B是曾在那里工作的Mara的虚构采访片段，均为教学模拟。难点不是要不要编辑：展板无法复现一小时谈话，而是区分保留发言者立场的压缩与悄悄换成机构偏爱的集体复苏叙事。",
      ],
      [
        "Source A proposes: 'After a difficult winter, the neighbourhood came together to reopen the workshop. Mara remembers the first morning as a moment of shared relief. We should remove interruptions and uncertain dates, combine her two examples of helping neighbours, and finish with the line about the door being open again.' The note presents these changes as practical decisions for readability. It does not ask whether the combined examples occurred on the same morning, or whether shared relief is Mara's phrase. Its smooth chronological arc is supplied by the editor.",
        "A đề nghị: 'Sau mùa đông khó, khu phố chung tay mở xưởng. Mara nhớ sáng đầu là nhẹ nhõm chung. Nên bỏ ngắt và ngày chưa chắc, gộp hai ví dụ giúp hàng xóm, kết bằng câu cửa mở lại.' Ghi chú gọi sửa là quyết định dễ đọc. Nó không hỏi hai ví dụ cùng sáng không, hoặc nhẹ nhõm chung có là từ Mara. Đường thời gian trơn được biên tập viên cung cấp.",
        "A建议：‘艰难冬天后，社区共同重开作坊。Mara把第一天早晨记作共同释然时刻。应删掉中断和不确定日期，合并她两例帮助邻居的事，最后用门再次打开那句。’这些被说成便于阅读的实用决定，却没问两例是否同晨、共同释然是不是Mara用语。顺滑时间弧由编辑提供。",
      ],
      [
        "Source B begins, 'Was that the first morning? No, the first one was mostly waiting. I brought a kettle, but there was no socket we could use. The day I helped Arun mend his stool was later, after the shelves went up. People say we all pulled together. Some did. My brother stopped coming; he could not manage the new hours. I remember the door being open again, yes, but I don't want that to sound as though everything was back.' The interviewer then asks about the brother rather than returning immediately to the reopening date.",
        "B mở: 'Đó là sáng đầu à? Không, buổi đầu chủ yếu đợi. Tôi đem ấm mà không có ổ dùng được. Tôi giúp Arun sửa ghế sau đó, khi dựng kệ. Người ta bảo tất cả chung tay. Một số có. Anh tôi ngừng đến vì không theo giờ mới. Tôi nhớ cửa mở lại, đúng, nhưng đừng để nghe như mọi thứ đã trở lại.' Người phỏng vấn hỏi về anh thay vì quay ngay ngày mở.",
        "B开头：‘那是第一天早上吗？不，第一天多是在等。我带水壶，却没能用的插座。帮Arun修凳子是后来，架子装好后。人们说大家齐心。有些人是。我哥哥不来了，适应不了新时间。我确实记得门又开了，但不想让它听起来像一切都回来了。’采访者随后问哥哥，而没马上回到开门日期。",
      ],
      [
        "The hesitations do different work. The opening correction changes chronology; 'some did' restricts a collective claim; the final qualification rejects a narrative of complete restoration. Removing all three as verbal clutter would alter content, not merely style. Nevertheless, keeping every repetition could make the panel difficult to follow and might expose the speaker's conversational uncertainty without explaining it. Fidelity is not achieved by refusing every edit. It requires identifying which features carry a distinction and making the intervention visible where readers could otherwise mistake a constructed sequence for an unbroken recollection.",
        "Ngập ngừng làm việc khác nhau: sửa đầu đổi thời gian, some did hạn chế toàn thể, điều kiện cuối bác khôi phục trọn. Bỏ cả ba như từ thừa đổi nội dung chứ không chỉ văn phong. Nhưng giữ mọi lặp có thể khó theo và phơi không chắc hội thoại mà không giải thích. Trung thành không đạt bằng từ chối mọi sửa; cần nhận nét mang phân biệt, cho thấy can thiệp nơi người đọc dễ tưởng chuỗi dựng là hồi tưởng liền.",
        "停顿作用不同：开头纠正时间，some did限制集体主张，末尾限定拒绝完整复原叙事。全删作口头杂音会改内容而非只改风格。但保留每次重复可能难读，并无解释地暴露谈话不确定。忠实不是拒绝一切编辑，而是识别承载区别的特征，并在读者可能把构造序列当连续回忆处显示干预。",
      ],
      [
        "An edited quotation could retain the contrast: 'Some people pulled together. My brother stopped coming because he could not manage the new hours. The door was open again, but that did not mean everything was back.' If the editor substitutes the shortened causal phrase for Mara's original sentence, the quotation policy should say that extracts have been lightly edited and checked with speakers. Better still, the panel could paraphrase the brother's situation outside quotation marks and reserve a direct quotation for the qualification Mara explicitly insists upon.",
        "Trích sửa có thể giữ đối chiếu: 'Một số chung tay. Anh tôi ngừng đến vì không theo giờ mới. Cửa mở lại nhưng không nghĩa mọi thứ về như cũ.' Nếu thay câu gốc bằng cụm nguyên nhân ngắn, chính sách trích nên nói đoạn đã sửa nhẹ và kiểm với người nói. Tốt hơn có thể diễn tình thế anh ngoài ngoặc trích, để lời trực tiếp cho giới hạn Mara nhất định giữ.",
        "编辑引文可保留对比：‘一些人齐心。哥哥因适应不了新时间而不来了。门又开了，但不等于一切恢复。’若用缩短因果句替换原句，引文政策应说明轻度编辑并请发言者核对。更好也可在引号外改述哥哥处境，把直接引文留给Mara明确坚持的限定。",
      ],
      [
        "Source A's celebratory purpose is not inherently illegitimate. An archive may reasonably highlight mutual help. The problem arises when an editorial purpose is allowed to pass as the interviewee's own conclusion, especially by choosing a final sentence that she immediately qualifies. Source B does not establish that the reopening was a failure; it shows that its gains were uneven and that an individual's recovery cannot be assumed from an institution's reopened door. A critical account must resist both the polished success story and a reverse story in which every act of cooperation becomes suspicious.",
        "Mục đích mừng thành quả của A không tự sai. Kho có thể nhấn giúp nhau hợp lý. Vấn đề khi mục đích biên tập đi qua như kết luận người phỏng vấn, nhất là chọn câu cuối cô lập tức giới hạn. B không xác lập mở lại thất bại; lợi không đều và không suy cá nhân phục hồi từ cửa cơ quan. Phê bình phải tránh chuyện thành công trau lẫn chuyện đảo coi mọi hợp tác đáng ngờ.",
        "A庆祝目的并非本身不正当；档案馆可合理强调互助。问题是编辑目的冒作受访者结论，尤其选她立即限定的句子收尾。B不证明重开失败，而显示收益不均，也不能由机构开门推知个体复原。批判应抵抗光滑成功故事及把每项合作都视为可疑的反向故事。",
      ],
      [
        "The final panel can remain concise without pretending that concision is neutral. It should separate the editor's framing, the speaker's words and contextual facts, preserve consequential qualifications, and offer access to the fuller interview where possible. Readers would then encounter memory as situated testimony rather than a decorative endorsement. The ethical gain is not perfect transparency; it is a more honest relationship between the authority of quotation and the visible choices that made the quotation readable.",
        "Bảng cuối vẫn gọn mà không giả gọn là trung lập. Tách khung biên tập, lời người nói, sự thật bối cảnh; giữ giới hạn hệ quả, cho tiếp cận phỏng vấn đầy đủ nếu được. Người đọc gặp ký ức như lời chứng có vị trí, không lời tán thành trang trí. Lợi đạo đức không phải minh bạch hoàn hảo mà quan hệ thật hơn giữa uy tín trích và lựa chọn thấy được làm nó dễ đọc.",
        "最终展板可简短而不假装简短中立。应区分编辑框架、说话者原话与背景事实，保留重要限定，尽可能提供完整采访。读者接触的是有位置的证言，而非装饰性背书。伦理收益不是完美透明，而是引文权威与使它可读的可见选择之间更诚实的关系。",
      ],
    ],
    explanation: [
      "Ngập ngừng có thể mang nội dung về thời gian, lượng và lập trường. Sửa phải tách lời trích, diễn đạt lại và khung biên tập; không dùng câu bị cắt để dựng đồng thuận.",
      "Hesitation can carry chronology, quantification and stance. Distinguish quotation, paraphrase and editorial framing; do not manufacture consensus from a truncated sentence.",
      "停顿可承载时间、数量和立场；区分引文、改述与编辑框架，不用截断句制造共识。",
    ],
    objectives: [
      [
        "Nhận chi tiết lời nói mang phân biệt cần giữ.",
        "Identify speech features carrying distinctions that must survive editing.",
        "识别编辑必须保留的言语区别。",
      ],
      [
        "Viết ghi chú biên tập giải thích can thiệp và giới hạn.",
        "Write an editorial note explaining intervention and limits.",
        "写说明干预及边界的编辑注。",
      ],
    ],
    points: [
      {
        title: [
          "Giới hạn lượng và kết luận",
          "Restricting quantity and conclusion",
          "限制数量与结论",
        ],
        explanation: [
          "Some bác all nhưng không bác hợp tác. But that did not mean giữ thành quả riêng khỏi tổng phục hồi.",
          "Some rejects all without denying cooperation. But that did not mean keeps a specific gain distinct from full recovery.",
          "some否定all却不否定合作，but that did not mean区分局部收益与完全恢复。",
        ],
        examples: [
          [
            "Some helped; that does not mean the whole neighbourhood benefited equally.",
            "Một số giúp; không nghĩa cả khu được lợi đều.",
            "有些人帮助，并非全社区同等受益。",
          ],
          [
            "The workshop reopened, but her brother did not return.",
            "Xưởng mở lại nhưng anh cô không trở lại.",
            "作坊重开，哥哥却未回来。",
          ],
        ],
      },
      {
        title: [
          "Ranh giới trích và diễn",
          "Quotation and paraphrase boundaries",
          "引文与改述边界",
        ],
        explanation: [
          "Câu diễn của biên tập viên không nên trông như lời nguyên văn. Nếu lược, giữ quan hệ logic và cho biết chính sách sửa.",
          "An editor's paraphrase should not look verbatim. Shortening must retain logical relations and disclose the editing policy.",
          "编辑改述不应冒充原话；缩短须保留逻辑关系并说明编辑政策。",
        ],
        examples: [
          [
            "Mara distinguishes reopening from complete restoration.",
            "Mara tách mở lại khỏi khôi phục trọn.",
            "Mara区分重开与完整复原。",
          ],
          [
            "This extract has been shortened; the qualification remains in the speaker's words.",
            "Đoạn được rút; giới hạn vẫn bằng lời người nói.",
            "片段已缩短，限定仍保留发言者原话。",
          ],
        ],
      },
    ],
    vocabulary: [
      [
        "compression",
        "nén nội dung",
        "reducing length while selecting content",
        "压缩",
      ],
      [
        "collective recovery",
        "phục hồi tập thể",
        "restoration presented as shared",
        "集体复苏",
      ],
      [
        "chronological arc",
        "đường diễn tiến thời gian",
        "a shaped sequence across time",
        "时间弧",
      ],
      [
        "qualification",
        "giới hạn phát biểu",
        "a restriction on a claim",
        "限定",
      ],
      [
        "verbal clutter",
        "phần nói bị xem thừa",
        "speech features treated as unnecessary",
        "口头杂音",
      ],
      [
        "fidelity",
        "sự trung thành nội dung",
        "faithfulness to a source's meaning",
        "忠实",
      ],
      [
        "intervention",
        "can thiệp biên tập",
        "an alteration introduced by an editor",
        "干预",
      ],
      ["recollection", "hồi tưởng", "a remembered account", "回忆"],
      ["celebratory", "mừng thành quả", "emphasising achievement", "庆祝性的"],
      ["uneven", "không đồng đều", "distributed unequally", "不均的"],
      [
        "situated testimony",
        "lời chứng có vị trí",
        "an account shaped by a speaker's circumstances",
        "有位置的证言",
      ],
      ["endorsement", "sự tán thành", "an expression of approval", "背书"],
    ],
    questions: [
      [
        "Which proposed edit would change chronology?",
        [
          "Separating framing from quotation",
          "Combining helping examples into the first morning",
          "Explaining the quotation policy",
        ],
        1,
        "Mara explicitly places stool repair later, so the combined morning would manufacture a sequence.",
      ],
      [
        "What does 'some did' accomplish?",
        [
          "It limits collective participation without denying all help.",
          "It says nobody cooperated.",
          "It confirms equal benefit for every resident.",
        ],
        0,
        "Some restricts all; it preserves cooperation while rejecting a universal account.",
      ],
      [
        "Why is the door sentence a misleading ending when isolated?",
        [
          "The interview says the door never reopened.",
          "The editor checked it with every resident.",
          "Mara immediately qualifies what reopening meant.",
        ],
        2,
        "The adjacent qualification rejects the interpretation of complete restoration.",
      ],
      [
        "What would make a shortened causal quotation more transparent?",
        [
          "A disclosed editing policy and speaker check",
          "Removing reference to the original interview",
          "Presenting paraphrase as unbroken speech",
        ],
        0,
        "Disclosure and checking show intervention rather than disguising it as verbatim speech.",
      ],
      [
        "Which conclusion is supported by B?",
        [
          "Every cooperation story is suspicious.",
          "Benefits were uneven, not necessarily absent.",
          "The reopening failed for everyone.",
        ],
        1,
        "The brother's exclusion limits collective recovery without cancelling mutual help.",
      ],
      [
        "What is the central editorial risk?",
        [
          "That concise panels cannot contain direct speech",
          "That all hesitations are equally important",
          "That institutional framing passes as the speaker's conclusion",
        ],
        2,
        "The concern is substitution of a preferred narrative for the interviewee's qualified position.",
      ],
    ],
    typing: [
      "Order imply, necessarily, not to complete the bounded claim: An institution's reopened door does ___ an individual's recovery.",
      "not necessarily imply",
      "Not necessarily denies the inference while leaving some individual recovery possible.",
    ],
    pronunciation: [
      [
        "Some did. My brother stopped coming.",
        "Ngắt sau some did, nhấn some để lượng giới hạn không bị nuốt.",
        "Pause after some did and stress some to preserve restricted quantity.",
        "some did后停顿并重读some，保留数量限制。",
      ],
      [
        "The door was open again, but not everything was back.",
        "Đối chiếu door/everything, không đọc đuôi giới hạn nhỏ hơn câu thành quả.",
        "Contrast door with everything; give the qualification equal audibility.",
        "对比door与everything，限定语保持同等可听。",
      ],
    ],
    writing: {
      prompt: [
        "Viết 210–300 từ gồm ghi chú biên tập và đoạn bảng ngắn: giải thích hai sửa cần bác, giữ giới hạn Mara, tách diễn và trích; nói rõ chính sách lược.",
        "Write 210–300 words combining an editorial note and short panel text. Reject two distorting edits, preserve Mara's qualification, separate paraphrase from quotation and disclose shortening.",
        "用210–300词写编辑注加短展板，拒绝两处扭曲编辑，保留Mara限定、区分改述与引文并披露缩短。",
      ],
      model:
        "Editorial note: I would not combine the two helping examples into the first morning. Source B places the stool repair after the shelves were installed, whereas the opening morning mainly involved waiting. Nor would I end with the reopened door without Mara's qualification. She explicitly resists making it sound as though everything returned. These are content-bearing distinctions, not merely conversational clutter. The panel may still celebrate mutual help, but that framing must remain the archive's rather than be attributed to Mara as a complete endorsement. I recommend paraphrasing the brother's scheduling difficulty outside quotation marks and retaining the final contrast in direct speech. Any shortened extracts should be identified as edited and checked with the speaker before publication. Panel text: The reopening created opportunities for neighbours to help one another, though participation and benefits were uneven. Mara remembers waiting on the first morning and helping with a repair later. Her brother did not return because the new hours were difficult for him. As she puts it, 'I remember the door being open again, yes, but I don't want that to sound as though everything was back.' This account distinguishes a reopened institution from complete personal recovery. The extract has been selected for this panel; readers should be able to consult the fuller interview. Such a presentation remains concise while showing the boundary between editorial summary and the speaker's qualified memory.",
      rubric: [
        [
          "Giữ mốc thời gian và lượng của B.",
          "Preserve B's chronology and restricted quantity.",
          "保留B的时间顺序与数量限制。",
        ],
        [
          "Ranh giới lời biên tập và trích rõ.",
          "Keep editorial wording and quotation visibly distinct.",
          "清楚区分编辑措辞与引文。",
        ],
        [
          "Giải thích sửa và giữ điều kiện cuối, không đảo sang thất bại toàn.",
          "Explain intervention and retain the final limit without reversing into total failure.",
          "说明干预并保留末尾限制，不反转为全面失败。",
        ],
      ],
    },
    speaking: {
      prompt: [
        "Nói 150–250 từ với biên tập viên muốn câu chuyện gọn: công nhận nhu cầu đọc, giải thích ba nét lời nói mang nghĩa và đề xuất lược có trách nhiệm.",
        "Speak for 150–250 words to an editor seeking a smooth story. Acknowledge readability, explain three meaning-bearing speech features and propose responsible compression.",
        "用150–250词向想要顺畅叙事的编辑承认可读性，解释三项承载意义的言语特征，并提出负责任压缩。",
      ],
      model:
        "I agree that the panel cannot reproduce the whole conversation. But three features must survive because they change the meaning. Mara's opening correction separates the first morning from the later stool repair. 'Some did' limits the claim that everyone pulled together. Her final qualification distinguishes reopening from everything being restored. Removing these would produce a different conclusion, not just a shorter account. We can omit repetitions that carry no such distinction and place background about her brother in a clearly labelled paraphrase. I would reserve direct quotation for the contrast she explicitly wants us to preserve. The panel should state that the extract has been shortened and offer access to the fuller interview where possible. This does not require abandoning the archive's celebratory purpose. It requires making that purpose visible instead of lending it the authority of Mara's voice. Could we check the selected wording with her before deciding that our smoother version is faithful?",
      rubric: [
        [
          "Nhu cầu đọc được công nhận nhưng không ưu tiên tuyệt đối.",
          "Acknowledge readability without treating it as overriding.",
          "承认可读性但不视为压倒一切。",
        ],
        [
          "Giải thích chức năng ba nét với ví dụ.",
          "Explain three speech features through examples.",
          "以例解释三项言语特征。",
        ],
        [
          "Đề nghị có ranh giới trích và kiểm với người nói.",
          "Propose quotation boundaries and a speaker check.",
          "提出引文边界及发言者核对。",
        ],
      ],
    },
    review: [
      [
        "Nhớ ba phần có thể bị gọi là thừa và chức năng khác nhau.",
        "Recall three apparent clutter features and their distinct functions.",
        "回忆三项貌似杂音及不同功能。",
      ],
      [
        "Tự rút một lời kể nhưng đánh dấu trích, diễn và khung.",
        "Shorten an account yourself while marking quotation, paraphrase and framing.",
        "自行缩短叙述并标记引文、改述与框架。",
      ],
    ],
  },
  {
    title: [
      "Ranh giới của phép tương tự",
      "The boundary of an analogy",
      "类比的边界",
    ],
    paragraphs: [
      [
        "A fictional cultural foundation is choosing how to allocate rehearsal space among established ensembles and new groups. The two teaching sources offer competing metaphors rather than competing attendance figures. Source A describes the foundation as a garden; Source B describes it as a machine. Both images can illuminate a relationship, but each can also move an argument past a disputed premise by making a human decision appear natural, inevitable or technically required. The task is to identify that movement without assuming that figurative language is inherently misleading.",
        "Quỹ văn hóa hư cấu chọn chia chỗ tập giữa nhóm lâu năm và mới. Hai nguồn giảng dạy đưa ẩn dụ cạnh tranh, không số người. A gọi quỹ là vườn, B là máy. Mỗi ảnh làm sáng quan hệ nhưng có thể đưa lập luận qua tiền đề tranh cãi bằng khiến quyết định con người trông tự nhiên, tất yếu hoặc kỹ thuật bắt buộc. Cần nhận chuyển động ấy mà không cho mọi hình ảnh là lừa.",
        "虚构文化基金会分配老团体与新团体排练空间。教学来源提出竞争隐喻，而非人数数据：A称基金会为花园，B为机器。两图像都可照亮关系，也可能把人类选择说成自然、必然或技术所需，从而越过有争议前提。任务是识别这种移动，不预设比喻本身误导。",
      ],
      [
        "Source A, the director's essay, says: 'A garden cannot flourish if every plant receives the same treatment. Some need shelter; others need space to grow. We must cultivate promising groups and occasionally prune arrangements that have become unproductive.' The image makes differentiated support sound attentive rather than arbitrary. Yet it leaves open who defines promise, which kind of productivity matters and whether an ensemble's loss of space is comparable to pruning. The foundation's staff are implicitly cast as gardeners, while the groups appear as objects of expert care rather than participants in a decision.",
        "A là tiểu luận giám đốc: 'Vườn không phát triển nếu mọi cây chăm giống nhau. Cây cần che, cây cần chỗ. Ta phải nuôi nhóm có triển vọng và thỉnh thoảng tỉa sắp xếp không còn hiệu quả.' Ảnh làm hỗ trợ khác biệt nghe quan tâm, không tùy tiện. Nhưng ai định triển vọng, hiệu quả nào, mất chỗ có như tỉa chưa rõ. Nhân viên ngầm là người làm vườn, nhóm là vật được chuyên gia chăm chứ không người cùng quyết.",
        "A为主任文章：‘每株植物同样对待，花园无法繁盛。有的需遮蔽，有的需生长空间。我们须培养有前途团体，有时修剪不再有效的安排。’差异支持由此听来关怀而非任性，却未说明谁定义前途、哪种生产性重要、失去场地是否如修剪。员工被隐喻为园丁，团体成为专业照料对象而非决策参与者。",
      ],
      [
        "Source B, a members' response, argues: 'A fair allocation system should work like a well-calibrated machine. The same input should produce the same result, and no group should depend on a gardener's personal taste.' This is a powerful objection to unexplained discretion. However, rehearsal requests are not interchangeable inputs. A dance group, a choir and a group developing access support may need different amounts and kinds of space. Calibration itself requires choices about what to measure. A machine does not remove judgement; its apparent neutrality can conceal the judgement built into its settings.",
        "B phản hồi thành viên: 'Chia công bằng nên như máy cân chuẩn: đầu vào giống cho đầu ra giống, nhóm không phụ thuộc gu người làm vườn.' Đây là phản bác mạnh quyền tùy nghi không giải thích. Nhưng xin tập không là đầu vào thay nhau: múa, hợp xướng, nhóm phát triển hỗ trợ tiếp cận cần lượng, loại chỗ khác. Cân chuẩn cũng cần chọn đo gì. Máy không bỏ phán đoán; vẻ trung lập có thể giấu phán đoán cài trong nó.",
        "B是成员回应：‘公平分配应像校准机器，同样输入有同样结果，团体不应靠园丁个人趣味。’这有力反对无解释裁量，但申请不是可互换输入：舞团、合唱团和开发使用支持的团体需要不同数量、类型空间。校准本身要选择测量对象；机器不消除判断，表面中立可能掩盖设置内的判断。",
      ],
      [
        "The sources therefore disagree at more than the level of style. The garden foregrounds differentiated need and stewardship; the machine foregrounds consistency and protection from personal preference. These values need not be mutually exclusive. The mistake would be to accept either image's background assumptions as though they followed automatically from its familiar associations. Gardeners can be accountable, and consistent rules can accommodate relevant differences. Equally, neither proposition is guaranteed by using the corresponding metaphor. The analyst should translate the image back into a claim that can be questioned.",
        "Hai nguồn vì thế khác hơn phong cách: vườn làm nổi nhu cầu khác và quản giữ; máy nổi nhất quán, tránh gu cá nhân. Giá trị không nhất thiết loại nhau. Sai là nhận giả định nền mỗi ảnh như tự suy từ quen thuộc. Người làm vườn có thể chịu trách nhiệm; luật nhất quán có thể tính khác liên quan. Cũng không điều nào được bảo đảm chỉ dùng ảnh. Hãy dịch lại ảnh thành phát biểu để hỏi.",
        "分歧不止风格：花园突出差异需求与管护，机器突出一致性与抵御个人偏好。这些价值未必互斥。错误是把背景假设当熟悉联想的自动结论。园丁可以被问责，一致规则也可容纳相关差异；但用某隐喻不保证其中任一命题。应把图像还原成可质疑主张。",
      ],
      [
        "For example, 'pruning unproductive arrangements' might mean reducing long-standing reservations that prevent new participation. It might also mean privileging commercially attractive work over experimentation. The essay supplies no criterion that settles the difference. Likewise, 'the same input' might mean identical requested hours, comparable access needs or the same number of members. Each definition would distribute space differently. The debate becomes more substantive when participants specify those meanings and explain why the differences they retain or disregard are relevant to the foundation's stated purpose.",
        "Ví dụ tỉa sắp xếp không hiệu quả có thể giảm đặt lâu ngăn người mới, hoặc ưu tiên tác phẩm bán được hơn thử nghiệm. Bài không có tiêu chí phân định. Đầu vào giống có thể cùng giờ xin, nhu cầu tiếp cận tương đương hoặc số thành viên bằng; mỗi định chia khác. Tranh luận thực hơn khi chỉ nghĩa và giải thích khác giữ hoặc bỏ liên quan mục đích quỹ thế nào.",
        "例如修剪低效安排可指减少阻碍新参与的长期预约，也可指偏爱商业吸引力而非实验。文章没给区分标准。同样输入可指相同小时、类似使用需求或相同成员数，每一定义分配不同。明确含义，并解释保留或忽略的差异与基金会目的为何相关，才使争论实质化。",
      ],
      [
        "A revised policy discussion could retain a modest version of both images. The foundation would support different needs within publicly stated criteria, explain exceptions and offer a review route. That is not a magical compromise which resolves every scarcity. It is a shift from rival pictures to accountable reasons. Some groups would still receive less than they request, and the explanation would need to address that loss directly. Describing an allocation as healthy growth or efficient operation should not spare the decision-maker from naming whose opportunity is reduced.",
        "Thảo luận sửa có thể giữ bản vừa phải của hai ảnh: hỗ trợ nhu cầu khác trong tiêu chí công khai, giải ngoại lệ, có đường xem lại. Không thỏa hiệp thần kỳ giải thiếu chỗ mà chuyển từ tranh ảnh sang lý do chịu trách nhiệm. Nhóm vẫn nhận ít hơn xin; giải thích phải đối tổn thất. Gọi chia là tăng trưởng lành hay vận hành hiệu quả không miễn người quyết khỏi nêu cơ hội ai giảm.",
        "修订讨论可保留两图像的克制版本：按公开标准支持不同需求、解释例外并提供复核。这非解决稀缺的魔法折中，而是从竞争图像转向可问责理由。有的团体仍得少于所求，须直面损失。称为健康生长或高效运行，不能免除决策者说明谁机会减少。",
      ],
      [
        "The best critical synthesis does not ban metaphor. It shows where a comparison helps, where it ceases to fit and which unspoken judgement it carries across the boundary. Source A reminds us that equal treatment is not automatically appropriate treatment; Source B reminds us that care can become unreviewable preference. Holding those insights together requires more precision than choosing the warmer or more mechanical vocabulary. It requires deciding what fairness would mean in this particular allocation and making that decision arguable.",
        "Tổng hợp tốt không cấm ẩn dụ; chỉ nó giúp đâu, không khớp đâu, mang phán đoán ngầm gì qua ranh. A nhắc đối xử bằng chưa tự phù hợp; B nhắc chăm có thể thành gu không xem lại. Giữ hai ý cần hơn chọn từ ấm hay máy: quyết công bằng nghĩa gì trong chia này và làm quyết định tranh luận được.",
        "最佳综合不禁止隐喻，而指出它哪里有用、哪里不再适合、把何种未明判断带过边界。A提醒平等对待不自动合适，B提醒关怀可成为不可复核偏好。兼顾两点需超越选择温暖或机械词汇，明确本次分配的公平意义，使决定可辩论。",
      ],
    ],
    explanation: [
      "Chuyển ẩn dụ về mệnh đề, giả định và chủ thể. So giá trị làm nổi với phán đoán bị che; không bác chính sách chỉ vì có hình ảnh, cũng không chấp nhận vì hình ảnh quen.",
      "Translate metaphors into propositions, assumptions and agency. Compare foregrounded values with concealed judgements; neither reject a policy for using imagery nor accept it because the image is familiar.",
      "把隐喻还原成命题、假设与主体，比较突出价值和隐藏判断，不因用图像就否定政策，也不因熟悉就接受。",
    ],
    objectives: [
      [
        "Vạch giả định và giới hạn phép tương tự bằng chứng từ.",
        "Expose assumptions and limits of an analogy through wording.",
        "以措辞揭示类比假设与边界。",
      ],
      [
        "Tổng hợp giá trị cạnh tranh thành tiêu chí có thể phản biện.",
        "Synthesise competing values into contestable criteria.",
        "把竞争价值综合为可质疑标准。",
      ],
    ],
    points: [
      {
        title: [
          "Trả ảnh về phát biểu",
          "Returning images to claims",
          "把图像还原成主张",
        ],
        explanation: [
          "Hỏi prune ai, productive theo tiêu chí nào. Cách gọi không tự là lý do.",
          "Ask who is pruned and by which productivity criterion. A label is not itself a reason.",
          "问修剪谁、依何生产性标准；标签本身不是理由。",
        ],
        examples: [
          [
            "By pruning, the director may mean reducing long-standing reservations.",
            "Giám đốc nói tỉa có thể là giảm đặt lâu.",
            "主任所说修剪可能指减少长期预约。",
          ],
          [
            "The metaphor makes discretion sound natural without justifying its criteria.",
            "Ẩn dụ làm tùy nghi nghe tự nhiên mà chưa biện tiêu chí.",
            "隐喻把裁量说得自然，却未证明标准。",
          ],
        ],
      },
      {
        title: [
          "Giữ hai giá trị không xóa đánh đổi",
          "Retaining values without erasing trade-offs",
          "保留价值而不抹取舍",
        ],
        explanation: [
          "Consistency need not mean identical treatment bác đánh đồng. Nêu khác liên quan và đường xem lại để care không thành gu.",
          "Consistency need not mean identical treatment rejects a conflation. Name relevant differences and review routes so care does not become taste.",
          "一致性未必相同对待；明确相关差异与复核途径，避免关怀变趣味。",
        ],
        examples: [
          [
            "Consistent criteria can recognise different access needs.",
            "Tiêu chí nhất quán nhận nhu cầu khác được.",
            "一致标准能承认不同使用需求。",
          ],
          [
            "The compromise still reduces some opportunities and must explain that loss.",
            "Thỏa hiệp vẫn giảm cơ hội vài người, phải giải mất ấy.",
            "折中仍减少一些机会，须解释该损失。",
          ],
        ],
      },
    ],
    vocabulary: [
      ["allocate", "phân bổ", "distribute a limited resource", "分配"],
      [
        "disputed premise",
        "tiền đề tranh cãi",
        "an assumption whose validity is contested",
        "争议前提",
      ],
      ["flourish", "phát triển tốt", "grow successfully", "繁盛"],
      ["prune", "cắt tỉa", "remove selected parts", "修剪"],
      ["arbitrary", "tùy tiện", "not based on explained criteria", "任意的"],
      [
        "interchangeable",
        "có thể thay nhau",
        "equivalent for a given purpose",
        "可互换的",
      ],
      [
        "calibration",
        "hiệu chỉnh chuẩn",
        "adjustment against chosen measures",
        "校准",
      ],
      [
        "discretion",
        "quyền tùy nghi",
        "room for judgement rather than a fixed rule",
        "裁量",
      ],
      ["foregrounds", "làm nổi", "gives prominence to", "突出"],
      [
        "stewardship",
        "quản giữ có trách nhiệm",
        "responsible care for resources",
        "管护",
      ],
      ["scarcity", "sự khan hiếm", "limited availability", "稀缺"],
      [
        "unreviewable",
        "không thể xem lại",
        "not open to meaningful reconsideration",
        "不可复核的",
      ],
    ],
    questions: [
      [
        "What judgement does the garden image leave unstated?",
        [
          "That every group has identical needs",
          "Who defines promise and productivity",
          "That differentiated support is impossible",
        ],
        1,
        "The image legitimates differentiation without specifying the criteria or their decision-maker.",
      ],
      [
        "What is the strongest contribution of B?",
        [
          "Protection against unexplained personal preference",
          "Proof that requests are interchangeable",
          "Elimination of all judgement through calibration",
        ],
        0,
        "B raises consistency and preference concerns, though its machine image cannot remove embedded choices.",
      ],
      [
        "Why can calibration conceal judgement?",
        [
          "It requires no measures.",
          "It inevitably favours dance groups.",
          "Someone chooses which inputs and differences matter.",
        ],
        2,
        "Settings embody decisions about comparability and relevance rather than being neutral by definition.",
      ],
      [
        "What should an analyst do with pruning?",
        [
          "Specify the allocation claim it represents",
          "Treat it as sufficient proof of unfairness",
          "Assume it means commercial selection",
        ],
        0,
        "The image is ambiguous between different policies, so its actual criterion must be made explicit.",
      ],
      [
        "Which synthesis preserves both insights?",
        [
          "Equal treatment is always appropriate.",
          "Use consistent public criteria that recognise relevant needs.",
          "Care should replace rules entirely.",
        ],
        1,
        "This combines accountable differentiation with protection against arbitrary preference.",
      ],
      [
        "What remains even under the proposed synthesis?",
        [
          "A guarantee that every request is met",
          "No need to explain exceptions",
          "Scarcity and reduced opportunities for some groups",
        ],
        2,
        "Public criteria improve accountability but do not remove limited space or distributional loss.",
      ],
    ],
    typing: [
      "Order mean, need, not to form the bounded claim: Consistency ___ identical treatment.",
      "need not mean",
      "Need not mean rejects a necessary equivalence while allowing some identical treatment.",
    ],
    pronunciation: [
      [
        "Equal treatment is not automatically appropriate treatment.",
        "Nhấn equal/appropriate, giữ not automatically rõ thay vì phủ hết equal.",
        "Contrast equal and appropriate; keep not automatically audible as a qualified denial.",
        "对比equal与appropriate，清楚说not automatically以保留限定否定。",
      ],
      [
        "Who decides what counts as promising?",
        "Nhấn who và counts; ngữ điệu hỏi thực thay câu buộc tội.",
        "Stress who and counts, using a genuine question rather than an accusatory performance.",
        "重读who与counts，保持真实提问而非责难表演。",
      ],
    ],
    writing: {
      prompt: [
        "Viết 210–300 từ phân tích hai ẩn dụ và đề xuất tiêu chí phân bổ; chỉ lợi và giới hạn mỗi ảnh, nêu người thiệt cùng đường xem lại, không coi thỏa hiệp hết khan hiếm.",
        "Write 210–300 words analysing the metaphors and proposing allocation criteria. Identify each image's gain and limit, name those losing opportunity and a review route, and retain scarcity.",
        "用210–300词分析隐喻并提出分配标准，说明各自收益与边界、谁失去机会及复核途径，保留稀缺问题。",
      ],
      model:
        "The director's garden metaphor usefully challenges the assumption that identical treatment is always appropriate. Different groups may need different support. However, calling a reduction pruning makes it sound like expert care while leaving promise and productivity undefined. Groups become objects tended by staff rather than participants who can question an allocation. The machine response supplies an important objection: access should not depend on personal taste. Yet calibration still requires decisions about relevant inputs. Requested hours alone may not capture the needs of a group developing access support, so consistency cannot be achieved simply by treating every request as interchangeable. I recommend publicly stated criteria connecting space to the foundation's purpose, with explanations for differentiated support and exceptions. The process should include a review route where groups can contest how a criterion was applied. This would retain the garden's attention to need and the machine's resistance to arbitrary preference without pretending either picture determines the policy. Scarcity remains. Some long-standing reservations may be reduced to admit new participation, and the foundation should name that loss rather than describe it only as healthy growth. Nor should commercially attractive work automatically count as more promising. The final decision must explain which differences matter and why. Metaphor can introduce those reasons, but it cannot discharge the responsibility to argue them. An accountable allocation would make its criteria open to challenge instead of relying on the familiarity of its chosen image.",
      rubric: [
        [
          "Mỗi ảnh được phân tích lợi, giả định và giới hạn.",
          "Analyse each image's contribution, assumptions and limits.",
          "分析每种图像贡献、假设及边界。",
        ],
        [
          "Tiêu chí gắn mục đích và có đường phản biện.",
          "Connect criteria to purpose and provide a challenge route.",
          "标准联系目的并有质疑途径。",
        ],
        [
          "Nêu tổn thất còn thay vì thỏa hiệp thần kỳ.",
          "Name remaining loss rather than presenting a magical compromise.",
          "说明剩余损失，不呈魔法折中。",
        ],
      ],
    },
    speaking: {
      prompt: [
        "Nói 150–250 từ điều phối tranh luận: diễn đạt mạnh nhất của mỗi bên, chỉ một suy luận quá đà rồi hỏi tiêu chí thực và ai chịu mất cơ hội.",
        "Speak for 150–250 words to mediate the debate. State each side's strongest point, identify an overextended inference and ask about actual criteria and lost opportunity.",
        "用150–250词调解争论，提出双方最强观点、指出过度推论，并询问实际标准及谁失去机会。",
      ],
      model:
        "I think the garden image reminds us that different needs may require different support. The machine image reminds us that support should not depend on unexplained personal preference. Those concerns need not be enemies. But neither metaphor decides the allocation. Pruning makes a reduction sound natural without telling us who defines productivity. Calibration sounds neutral without telling us which inputs count as comparable. I suggest that we put the pictures aside briefly and name the criteria. Are we prioritising new participation, access needs, requested hours or another feature tied to the foundation's purpose? How will an exception be explained and reviewed? Even a fairer process will leave some groups with less space, so we should identify that loss directly. We can then use either image modestly to explain the policy, rather than allowing it to settle the judgement in advance. Which relevant difference would each side insist that the rules must preserve?",
      rubric: [
        [
          "Hai quan điểm được trình bày không biếm họa.",
          "Present both positions without caricature.",
          "不漫画化双方立场。",
        ],
        [
          "Chỉ suy luận giấu trong ảnh bằng ví dụ.",
          "Identify an image's concealed inference with an example.",
          "以例揭示图像隐藏推论。",
        ],
        [
          "Câu hỏi dẫn về tiêu chí và đánh đổi cụ thể.",
          "Questions return to concrete criteria and trade-offs.",
          "问题回到具体标准与取舍。",
        ],
      ],
    },
    review: [
      [
        "Nhớ một giả định mỗi ẩn dụ và viết lại thành mệnh đề.",
        "Recall one assumption per metaphor and rewrite it as a proposition.",
        "回忆每隐喻一个假设并改成命题。",
      ],
      [
        "Tạo một ảnh mới, tự chỉ ranh nơi nó không còn khớp.",
        "Create a new image and identify where it ceases to fit.",
        "创造新图像并指出不再适合的边界。",
      ],
    ],
  },
  {
    title: [
      "Một tỷ lệ, hai câu chuyện",
      "One percentage, two stories",
      "同一个百分比，两种叙述",
    ],
    paragraphs: [
      [
        "A fictional community learning centre commissions a report on two successive evening courses. The documents in this reading are original teaching simulations; their numbers describe an invented programme, not a published study. The director wants a headline that donors can remember, whereas the evaluation officer wants a statement that another reader can reconstruct. Their disagreement is not simply between enthusiasm and caution. It concerns what a percentage is allowed to stand for, which people its denominator includes, and how much uncertainty disappears when a qualification is removed from a sentence.",
        "Một trung tâm học tập cộng đồng hư cấu đặt viết báo cáo về hai khóa buổi tối liên tiếp. Những tài liệu trong bài đọc này là mô phỏng giảng dạy nguyên gốc; các con số mô tả chương trình được tưởng tượng, không phải nghiên cứu đã công bố. Giám đốc muốn một tiêu đề nhà tài trợ dễ nhớ, còn cán bộ đánh giá muốn một phát biểu để người khác có thể dựng lại phép tính. Bất đồng của họ không chỉ là nhiệt tình đối lập với thận trọng. Vấn đề là một tỷ lệ phần trăm được phép đại diện cho điều gì, mẫu số gồm những người nào và bao nhiêu bất định biến mất khi một câu bỏ đi điều kiện giới hạn.",
        "一个虚构的社区学习中心委托撰写关于连续两期晚间课程的报告。本阅读中的文件是原创教学模拟；数字描述的是虚构项目，并非已发表研究。主任希望有一个捐助者容易记住的标题，评估专员则希望别人能根据陈述重建计算。两人的分歧不只是热情与谨慎的对立，而涉及一个百分比可以代表什么、分母包括哪些人，以及删掉句中的限定条件会让多少不确定性消失。",
      ],
      [
        "Source A, the proposed publicity summary, reads: 'Completion remains at eighty per cent, while the centre supports one fifth more learners.' In the earlier course, one hundred people were admitted, sixty answered a follow-up questionnaire and forty-eight respondents said they had completed the course. In the later course, the corresponding numbers were one hundred and twenty, ninety and seventy-two. Dividing reported completions by returned questionnaires produces eighty per cent in both years. The calculation is arithmetically correct. The headline nevertheless presents a rate among respondents as if it covered everyone admitted.",
        "Nguồn A, bản tóm tắt quảng bá được đề xuất, viết: 'Tỷ lệ hoàn thành vẫn ở mức tám mươi phần trăm, trong khi trung tâm hỗ trợ nhiều hơn một phần năm số học viên.' Ở khóa trước, một trăm người được nhận, sáu mươi người trả lời bảng hỏi sau khóa và bốn mươi tám người trong số người trả lời nói họ đã hoàn thành khóa học. Ở khóa sau, các con số tương ứng là một trăm hai mươi, chín mươi và bảy mươi hai. Chia số người báo đã hoàn thành cho số bảng hỏi gửi lại cho kết quả tám mươi phần trăm ở cả hai năm. Phép tính đúng về số học. Tuy nhiên, tiêu đề trình bày tỷ lệ trong nhóm trả lời như thể nó bao quát tất cả người được nhận.",
        "来源A是拟议的宣传摘要：‘完成率保持在百分之八十，而中心支持的学员增加了五分之一。’前一期录取了一百人，六十人回答课后问卷，其中四十八人表示完成了课程。后一期相应数字是一百二十、九十和七十二。用报告完成的人数除以收回的问卷数，两年都得到百分之八十。计算在算术上正确，但标题把回答者中的比例写得仿佛涵盖了全部录取者。",
      ],
      [
        "Source B, the evaluation officer's note, separates three measures: admission, response and documented completion. Seventy-two reported completions amount to sixty per cent of the later admitted group; forty-eight amount to forty-eight per cent of the earlier group. These are documented proportions, not complete estimates of either group's eventual completion. Nothing in the questionnaire establishes what happened to the thirty later non-respondents or the forty earlier ones. Treating every unanswered questionnaire as a failure would exchange one unjustified certainty for another. The officer asks that unknown outcomes remain visible rather than quietly being assigned a result.",
        "Nguồn B, ghi chú của cán bộ đánh giá, tách ba thước đo: số được nhận, số trả lời và số hoàn thành được ghi nhận. Bảy mươi hai người báo hoàn thành chiếm sáu mươi phần trăm nhóm được nhận ở khóa sau; bốn mươi tám người chiếm bốn mươi tám phần trăm nhóm khóa trước. Đây là các tỷ lệ được ghi nhận, không phải ước lượng đầy đủ về việc cuối cùng mỗi nhóm hoàn thành ra sao. Bảng hỏi không xác định chuyện gì xảy ra với ba mươi người không trả lời ở khóa sau hoặc bốn mươi người ở khóa trước. Coi mọi bảng hỏi không được trả lời là một trường hợp thất bại chỉ thay một sự chắc chắn thiếu căn cứ bằng sự chắc chắn thiếu căn cứ khác. Cán bộ yêu cầu giữ rõ các kết quả chưa biết, thay vì âm thầm gán kết quả cho chúng.",
        "来源B是评估专员的说明，区分录取、回答和有记录的完成三项指标。七十二名自报完成者占后一期录取人数的百分之六十；四十八人占前一期的百分之四十八。这些是有记录的比例，不是对两组最终完成情况的完整估计。问卷无法说明后一期三十名未回答者或前一期四十名未回答者的情况。把每份未返回的问卷都当作失败，只是用另一种无根据的确定性替换原来的确定性。专员要求让未知结果保持可见，而不是悄悄为它们指定结果。",
      ],
      [
        "The director objects that qualifications make a positive story unreadable. That concern has some force: a paragraph crowded with every possible limitation can obscure its central finding. Yet intelligibility does not require a misleading denominator. 'Among those who responded, eighty per cent reported completing the course' is short enough to read aloud and precise enough to locate the claim. A second sentence can state that admissions increased from one hundred to one hundred and twenty. Neither fact demonstrates that teaching improved. More admissions may reflect demand, capacity or recruitment, none of which the available figures distinguish.",
        "Giám đốc phản đối rằng các điều kiện giới hạn khiến một câu chuyện tích cực trở nên khó đọc. Lo ngại ấy có phần hợp lý: một đoạn nhồi mọi hạn chế có thể che khuất phát hiện chính. Nhưng sự dễ hiểu không đòi hỏi mẫu số gây hiểu lầm. 'Trong số những người đã trả lời, tám mươi phần trăm báo rằng họ hoàn thành khóa học' đủ ngắn để đọc thành tiếng và đủ chính xác để xác định phạm vi phát biểu. Câu thứ hai có thể nói số được nhận tăng từ một trăm lên một trăm hai mươi. Không dữ kiện nào chứng minh chất lượng dạy đã cải thiện. Số được nhận tăng có thể phản ánh nhu cầu, năng lực tiếp nhận hoặc tuyển sinh; các con số hiện có không phân biệt được những nguyên nhân đó.",
        "主任反对说，限定条件会让积极的故事难以阅读。这个担忧有一定道理：段落若塞满一切可能的局限，会遮住主要发现。不过，清晰易懂并不要求使用误导性的分母。‘在回答者中，百分之八十表示完成了课程’足够简短，可以朗读，也足够精确，可以定位主张范围。第二句可以说明录取人数从一百增至一百二十。两项事实都不能证明教学有所改善。录取增加可能反映需求、容量或招生工作，而现有数字无法区分这些因素。",
      ],
      [
        "Even the documented increase needs interpretation. The response proportion rose from sixty to seventy-five per cent, so the later survey reached a larger share of its admitted group. Better follow-up could therefore reveal more completions without changing the underlying completion rate. Alternatively, outcomes could have improved; the evidence does not rule that out either. The officer recommends checking comparable administrative records and reporting results by relevant groups before making a stronger claim. Disaggregation would answer whether a reassuring overall figure conceals a group that was poorly served, although smaller groups may also produce less stable estimates.",
        "Ngay cả mức tăng được ghi nhận cũng cần được diễn giải. Tỷ lệ trả lời tăng từ sáu mươi lên bảy mươi lăm phần trăm, nên khảo sát khóa sau tiếp cận phần lớn hơn của nhóm được nhận. Việc liên hệ sau khóa tốt hơn vì vậy có thể ghi nhận thêm người hoàn thành mà tỷ lệ hoàn thành thực tế không đổi. Ngược lại, kết quả cũng có thể đã cải thiện; chứng cứ cũng không loại trừ điều đó. Cán bộ đề nghị kiểm tra hồ sơ hành chính có thể so sánh và báo cáo theo các nhóm liên quan trước khi phát biểu mạnh hơn. Tách số liệu theo nhóm sẽ giúp trả lời liệu một tỷ lệ tổng thể đáng yên tâm có che giấu nhóm được phục vụ kém hay không, dù nhóm nhỏ hơn cũng có thể tạo ra các ước lượng kém ổn định hơn.",
        "即使有记录的增加也需要解释。回答比例从百分之六十升至百分之七十五，因此后一期调查覆盖了录取组中更大的一部分。更好的追访可能发现更多完成者，而实际完成率并未改变。另一种可能是结果确实改善了；证据也没有排除这一点。专员建议，在作出更强主张前，核对可比的行政记录，并按相关群体报告结果。分组数据有助于判断令人安心的总体数字是否掩盖了服务不足的群体，但较小的组也可能产生更不稳定的估计。",
      ],
      [
        "The useful linguistic distinction is between 'consistent with', 'evidence of' and 'proof of'. A finding can be consistent with improvement while also being consistent with better ascertainment. Calling it proof prematurely closes that interpretive space. Conversely, saying 'the figures mean nothing' discards genuine information about admissions and reported outcomes. An accurate synthesis should preserve the useful observations while identifying the inference that remains unsettled. Caution is strongest when it names the missing information and the additional comparison required, rather than surrounding every assertion with a vague cloud of may, perhaps and possibly.",
        "Phân biệt ngôn ngữ hữu ích ở đây là giữa 'phù hợp với', 'chứng cứ cho' và 'bằng chứng chứng minh'. Một phát hiện có thể phù hợp với sự cải thiện, đồng thời cũng phù hợp với việc xác định kết quả tốt hơn. Gọi nó là bằng chứng chứng minh quá sớm sẽ đóng lại không gian diễn giải ấy. Ngược lại, nói 'những con số chẳng có ý nghĩa gì' sẽ bỏ mất thông tin thực về số được nhận và kết quả được báo cáo. Một bản tổng hợp chính xác cần giữ các quan sát hữu ích, đồng thời chỉ ra suy luận vẫn chưa ngã ngũ. Sự thận trọng có sức thuyết phục nhất khi gọi tên thông tin còn thiếu và phép so sánh cần thêm, thay vì bao quanh mọi khẳng định bằng đám mây mơ hồ của có thể, có lẽ và khả năng.",
        "这里有用的语言区别是‘与……一致’、‘支持……的证据’和‘证明……的证据’。一个发现可以符合改善，也同时符合更充分的结果确认。过早称之为证明，就封闭了这种解释空间。反过来，声称‘这些数字毫无意义’又会丢掉关于录取和报告结果的真实信息。准确的综合应保留有用观察，并指出仍未确定的推论。最有力的谨慎表达会说明缺什么信息、还需要什么比较，而不是用模糊的可能、也许、或许包围每一个断言。",
      ],
      [
        "The revised report leads with the two observed counts, labels the respondent rate explicitly and leaves the unknown outcomes unallocated. It also states which follow-up would justify revisiting the conclusion. This is not an agreement to suppress good news until every uncertainty disappears. It is an agreement that the reader should be able to tell an observation from an interpretation. The percentage becomes more informative when its boundaries are visible, and the centre's confidence becomes more credible when the report shows what would be capable of changing it.",
        "Báo cáo sửa lại mở đầu bằng hai số lượng quan sát được, ghi rõ tỷ lệ là của người trả lời và không gán kết quả cho những trường hợp chưa biết. Báo cáo cũng nói hoạt động theo dõi nào sẽ tạo cơ sở xem lại kết luận. Đây không phải thỏa thuận giấu tin tốt cho đến khi mọi bất định biến mất. Đó là thỏa thuận để người đọc phân biệt quan sát với diễn giải. Tỷ lệ phần trăm cung cấp nhiều thông tin hơn khi ranh giới của nó hiện rõ; sự tự tin của trung tâm cũng đáng tin hơn khi báo cáo cho thấy điều gì có thể khiến nó thay đổi.",
        "修订后的报告先列两项观察到的数量，明确标注回答者比例，并不为未知结果分配结局。报告还说明，哪种后续核查可以支持重新审视结论。这不是约定在一切不确定性消失前压下好消息，而是约定让读者能区分观察与解释。百分比的边界清楚时更有信息价值；当报告说明什么能够改变判断时，中心的信心也更可信。",
      ],
    ],
    explanation: [
      "Đánh giá nguồn bằng cách giữ mẫu số, các kết quả chưa biết và giới hạn suy luận; một phép chia đúng vẫn có thể tạo tiêu đề sai phạm vi.",
      "Evaluate a source by retaining its denominator, unknown outcomes and inference limits: correct arithmetic can still support a misleading headline.",
      "评价来源时应保留分母、未知结果和推论边界：算术正确仍可能产生范围误导的标题。",
    ],
    objectives: [
      [
        "Phân biệt tỷ lệ người trả lời với tỷ lệ của cả nhóm, không gán kết quả cho người chưa trả lời.",
        "Distinguish a respondent rate from a whole-group rate without assigning outcomes to non-respondents.",
        "区分回答者比例与全组比例，不替未回答者指定结果。",
      ],
      [
        "Viết tổng hợp giữ dữ kiện hữu ích, giới hạn phát biểu nhân quả và đề xuất chứng cứ cần thêm.",
        "Write a synthesis that retains useful observations, limits causal claims and specifies further evidence.",
        "撰写综合，保留有用观察，限制因果主张，说明需要的进一步证据。",
      ],
    ],
    points: [
      {
        title: ["Nêu rõ mẫu số", "Make the denominator explicit", "明确分母"],
        explanation: [
          "Cụm among those who responded thu hẹp phạm vi ngay trong câu. Đừng đổi documented thành actual khi kết quả còn thiếu.",
          "The phrase among those who responded scopes the claim inside the sentence. Do not replace documented with actual when outcomes are missing.",
          "among those who responded在句中限定主张范围。结果缺失时，不要把documented换成actual。",
        ],
        examples: [
          [
            "Among those who responded, eighty per cent reported completion.",
            "Trong số những người trả lời, tám mươi phần trăm báo đã hoàn thành.",
            "在回答者中，百分之八十报告完成。",
          ],
          [
            "Documented completions represented sixty per cent of all admissions; the remaining outcomes were not all known.",
            "Số hoàn thành được ghi nhận chiếm sáu mươi phần trăm số được nhận; không phải mọi kết quả còn lại đều đã biết.",
            "有记录的完成者占全部录取者的百分之六十；其余结果并非全部已知。",
          ],
        ],
      },
      {
        title: [
          "Thận trọng có nội dung",
          "Make caution informative",
          "让谨慎表达有信息",
        ],
        explanation: [
          "Dùng consistent with để giữ nhiều cách giải thích. Sau giới hạn, gọi tên hồ sơ hoặc phép so sánh cần kiểm tra, thay vì chỉ thêm perhaps.",
          "Use consistent with to keep competing explanations open. Follow a limitation with the record or comparison needed, rather than merely adding perhaps.",
          "用consistent with保留竞争解释。提出局限后说明需要的记录或比较，而不只是加perhaps。",
        ],
        examples: [
          [
            "The increase is consistent with better outcomes, but also with more successful follow-up.",
            "Mức tăng phù hợp với kết quả tốt hơn, nhưng cũng phù hợp với việc theo dõi thành công hơn.",
            "增加与结果改善相符，也与更成功的追访相符。",
          ],
          [
            "Comparable attendance records would help distinguish these explanations.",
            "Hồ sơ tham dự có thể so sánh sẽ giúp phân biệt những cách giải thích này.",
            "可比的出勤记录有助于区分这些解释。",
          ],
        ],
      },
    ],
    vocabulary: [
      [
        "denominator",
        "mẫu số của một tỷ lệ",
        "the quantity by which another quantity is divided",
        "分母",
      ],
      [
        "respondent",
        "người trả lời khảo sát",
        "a person who answers a survey",
        "调查回答者",
      ],
      [
        "ascertainment",
        "việc xác định hoặc ghi nhận thông tin",
        "the process of finding out and establishing information",
        "查明或确认信息的过程",
      ],
      [
        "non-response",
        "việc không trả lời khảo sát",
        "failure to provide a survey response",
        "未回答调查",
      ],
      [
        "documented",
        "được ghi nhận trong hồ sơ",
        "recorded with an identifiable evidential basis",
        "有记录依据的",
      ],
      [
        "unallocated",
        "chưa được gán vào nhóm kết quả",
        "not assigned to an outcome or category",
        "未分配到结果类别的",
      ],
      [
        "disaggregation",
        "tách dữ liệu tổng hợp theo nhóm",
        "separating combined data into relevant groups",
        "按相关群体拆分汇总数据",
      ],
      [
        "comparability",
        "tính có thể so sánh trên cùng cơ sở",
        "the extent to which measures can be fairly compared",
        "可在公平基础上比较的程度",
      ],
      [
        "warranted",
        "có căn cứ đủ để biện minh",
        "justified by the available reasons or evidence",
        "有理由或证据支持的",
      ],
      [
        "qualification",
        "điều kiện giới hạn một phát biểu",
        "a restriction that narrows the scope of a statement",
        "限定陈述范围的条件",
      ],
      [
        "underlying",
        "thực tế nền bên dưới điều quan sát",
        "existing beneath what is directly observed",
        "位于直接观察之下的实际情况",
      ],
      [
        "inference",
        "suy luận từ chứng cứ",
        "a conclusion drawn from evidence rather than directly observed",
        "从证据推得而非直接观察的结论",
      ],
    ],
    questions: [
      [
        "Why can Source A be arithmetically correct and still misleading?",
        [
          "It leaves the respondent denominator unstated.",
          "It counts every admitted learner twice.",
          "It divides admissions by reported completions.",
        ],
        0,
        "The eighty per cent calculation uses respondents, whereas the headline sounds like a claim about all admissions.",
      ],
      [
        "What does seventy-two out of one hundred and twenty establish in Source B?",
        [
          "The actual final completion rate of the whole later group.",
          "The number of later learners who certainly failed.",
          "The proportion of admissions with a reported completion.",
        ],
        2,
        "Sixty per cent is documented completion among admissions; the outcomes of non-respondents remain unknown.",
      ],
      [
        "Which explanation could increase documented completions without improving actual outcomes?",
        [
          "Reducing the number of returned questionnaires.",
          "Reaching a larger proportion of learners during follow-up.",
          "Assigning every unknown outcome to failure.",
        ],
        1,
        "A higher response proportion can reveal completions that an earlier survey missed without changing the actual rate.",
      ],
      [
        "Which wording best preserves the evidence limit without dismissing the data?",
        [
          "The increase is consistent with improvement, but follow-up also changed.",
          "The programme has proved that its teaching is better.",
          "Because some outcomes are unknown, every figure is meaningless.",
        ],
        0,
        "The first wording retains the observed increase while leaving competing explanations open.",
      ],
      [
        "What would disaggregated reporting help investigate?",
        [
          "Whether arithmetic should use a different decimal system.",
          "Whether every non-respondent disliked the course.",
          "Whether an overall figure conceals a poorly served group.",
        ],
        2,
        "Disaggregation examines variation across groups; the passage also notes that smaller groups can give less stable estimates.",
      ],
      [
        "What is the strongest response to the director's readability concern?",
        [
          "Hide limitations because readers cannot interpret them.",
          "Use a short explicit respondent phrase and a separate admissions sentence.",
          "Replace every factual statement with perhaps.",
        ],
        1,
        "A concise scope phrase and separate observed count make the report readable without erasing the denominator.",
      ],
    ],
    typing: [
      "Type the four-word scope phrase that identifies the survey denominator: among ___ ___ ___.",
      "among those who responded",
      "Use among those who responded to make clear that the rate refers to survey respondents, not everyone admitted.",
    ],
    pronunciation: [
      [
        "Among those who responded, eighty per cent reported completion.",
        "Ngắt nhẹ sau responded; nhấn RESPONDED và EIGHTY để người nghe nhận được cả nhóm và tỷ lệ.",
        "Pause lightly after responded; stress RESPONDED and EIGHTY so the group and the rate are both audible.",
        "在responded后轻停，重读RESPONDED和EIGHTY，让听众同时听清群体与比例。",
      ],
      [
        "Consistent with improvement is not proof of improvement.",
        "Đặt trọng âm tương phản vào CONSISTENT và PROOF; không nuốt not khi nối âm.",
        "Contrast CONSISTENT with PROOF and keep not audible when linking the phrase.",
        "对比重读CONSISTENT与PROOF，连读时仍清楚保留not。",
      ],
    ],
    writing: {
      prompt: [
        "Viết bản khuyến nghị 210–300 từ cho giám đốc: so sánh A/B, giữ số đúng, sửa tiêu đề và nêu một kiểm tra có thể thay đổi kết luận. Đừng coi người không trả lời là thất bại.",
        "Write a 210–300-word recommendation to the director: compare A/B, retain valid counts, revise the headline and identify one check that could change the conclusion. Do not classify non-respondents as failures.",
        "给主任写210–300词建议：比较A/B，保留正确数量，修改标题，指出一项能够改变结论的核查。不要把未回答者归为失败。",
      ],
      model:
        "Source A correctly calculates an eighty per cent completion figure among respondents in each course. Its headline, however, removes the qualification that makes the calculation interpretable. Readers could reasonably understand the figure as describing all admitted learners, although the survey does not establish their outcomes. The admissions increase is a separate valid observation and should remain in the report.\n\nSource B is more careful about the denominator. It records seventy-two reported completions among one hundred and twenty admissions in the later course, compared with forty-eight among one hundred earlier admissions. These documented proportions are sixty and forty-eight per cent. Neither should be presented as the actual final completion rate, because unanswered questionnaires do not establish failure.\n\nI recommend this headline: 'Admissions increased; eighty per cent of respondents reported completion in both courses.' The accompanying paragraph should give the admitted and responding counts and state explicitly that some outcomes remain unknown. This preserves good news without making a claim about improved teaching.\n\nBefore drawing that stronger conclusion, the centre should compare attendance and completion records collected on the same basis in both courses. The response proportion also increased, so improved follow-up could partly explain the larger documented number. If comparable records show a genuine outcome difference, the report can be revised. Until then, an explicit boundary makes the conclusion more credible rather than less positive.",
      rubric: [
        [
          "Nêu đúng mẫu số và hai tỷ lệ được ghi nhận; giữ kết quả chưa biết.",
          "State the correct denominators and documented proportions; retain unknown outcomes.",
          "准确说明分母和有记录的比例，保留未知结果。",
        ],
        [
          "So sánh giới hạn A/B mà không gọi dữ liệu vô nghĩa hoặc chứng minh nhân quả.",
          "Compare A/B's limitations without calling the data meaningless or claiming causal proof.",
          "比较A/B的局限，不称数据无意义，也不声称因果已获证明。",
        ],
        [
          "Đưa tiêu đề dễ đọc và một kiểm tra cụ thể có thể khiến kết luận được sửa.",
          "Offer a readable headline and a specific check capable of revising the conclusion.",
          "提出易读标题和一项可支持修改结论的具体核查。",
        ],
      ],
    },
    speaking: {
      prompt: [
        "Chuẩn bị lời giải thích 150–250 từ cho nhà tài trợ: bảo vệ tin tốt nhưng chỉ rõ mẫu số, dữ kiện chưa biết và một bước kiểm tra tiếp.",
        "Prepare a 150–250-word explanation for a donor: retain the positive observations while stating the denominator, unknown outcomes and one next check.",
        "准备150–250词向捐助者解释：保留积极观察，同时明确分母、未知结果和一项下一步核查。",
      ],
      model:
        "There is positive news here, but two different measures need to stay separate. The centre admitted one hundred and twenty learners in the later course, compared with one hundred before. Among the people who answered the follow-up questionnaire, eighty per cent reported completion in both courses.\n\nThat second figure does not tell us the outcome for everyone admitted. Seventy-two later learners reported completing, and thirty did not respond. We should not assume that those thirty failed, just as we should not assume they all completed.\n\nThe recorded number of completions increased, but the survey also reached a larger proportion of learners. Better follow-up could explain part of the increase. That makes the result useful, although it does not yet prove that teaching improved.\n\nI would keep the admissions increase and the clearly labelled respondent rate in the donor summary. Our next step should be to compare course records collected on the same basis in both years. Those records could strengthen or change the conclusion. Being explicit about that possibility gives you a clearer account of what your support achieved.",
      rubric: [
        [
          "Đọc rõ nhóm trả lời và số được nhận; không trộn hai thước đo.",
          "Make respondents and admissions audible; do not merge the two measures.",
          "清楚说出回答者与录取者，不混合两项指标。",
        ],
        [
          "Giữ giọng giải thích tích cực nhưng không khẳng định kết quả chưa biết.",
          "Maintain a constructive explanatory tone without asserting unknown outcomes.",
          "保持建设性的解释语气，不断言未知结果。",
        ],
        [
          "Kết nối giới hạn với bước kiểm tra, dùng nhấn tương phản giúp người nghe theo được.",
          "Link the limitation to a next check and use contrastive stress to guide the listener.",
          "把局限连接到下一步核查，用对比重音帮助听众理解。",
        ],
      ],
    },
    review: [
      [
        "Không nhìn bài: nói mẫu số của 80%, 60% và vì sao hai tỷ lệ trả lời không chứng minh dạy tốt hơn.",
        "Without looking: name the denominators of 80% and 60%, and explain why response rates do not prove better teaching.",
        "不看原文，说出80%与60%的分母，并解释回答率为何不能证明教学改善。",
      ],
      [
        "Sửa một tiêu đề bỏ điều kiện, rồi nêu thông tin phải có để phát biểu mạnh hơn.",
        "Revise a headline with a missing qualification, then name the information needed for a stronger claim.",
        "修改一个遗漏限定条件的标题，再指出更强主张需要的信息。",
      ],
    ],
  },
  {
    title: [
      "Giải thích khác biệt mà không nói thay",
      "Mediating difference without speaking for others",
      "解释差异而不替他人表态",
    ],
    paragraphs: [
      [
        "Two partners are preparing a fictional neighbourhood sound exhibition. One team records contributors' memories; the other designs the online listening page. The correspondence and meeting record below are original teaching simulations. They do not describe the habits of any national or linguistic group. A mediator is asked to explain why the teams believe different decisions have been made. Her task is to make the disagreement intelligible without inventing a speaker's intention, turning a local practice into a cultural law, or quietly making the publication decision that belongs to the partners themselves.",
        "Hai đối tác đang chuẩn bị một triển lãm âm thanh khu phố hư cấu. Một nhóm ghi lại ký ức của người đóng góp; nhóm kia thiết kế trang nghe trực tuyến. Thư từ và biên bản dưới đây là mô phỏng giảng dạy nguyên gốc. Chúng không mô tả thói quen của bất kỳ nhóm quốc gia hay ngôn ngữ nào. Một người trung gian được nhờ giải thích vì sao các nhóm tin rằng đã có những quyết định khác nhau. Nhiệm vụ của cô là làm bất đồng trở nên dễ hiểu mà không bịa ý định người nói, biến một cách làm tại chỗ thành quy luật văn hóa, hoặc âm thầm đưa ra quyết định xuất bản vốn thuộc về các đối tác.",
        "两个合作方正在筹备一个虚构的街区声音展览。一组录制贡献者的回忆，另一组设计在线收听页面。下面的往来信件与会议记录是原创教学模拟，并不描述任何国家或语言群体的习惯。一位协调者受托解释两组为何认为已经作出了不同决定。她的任务是让分歧变得可理解，而不编造发言者意图、不把当地做法变成文化定律，也不悄悄替合作方作出本应由他们决定的发布决策。",
      ],
      [
        "Source A is a recording partner's email: 'Perhaps we could revisit who is named on the public listening page. Several contributors have not seen the final captions. We would be glad to continue once everyone has had a chance to comment.' The opening is grammatically tentative, but the following sentences supply a concrete unresolved issue and a condition for continuing. It would be inaccurate to paraphrase the email as an unqualified endorsement of publication. It would also go beyond the words to claim that the partner rejects the whole exhibition or requires every contributor to approve every caption.",
        "Nguồn A là email của đối tác ghi âm: 'Có lẽ chúng ta có thể xem lại ai được ghi tên trên trang nghe công khai. Một số người đóng góp chưa xem chú thích cuối cùng. Chúng tôi sẵn lòng tiếp tục khi mọi người đã có cơ hội góp ý.' Câu mở đầu dè dặt về ngữ pháp, nhưng những câu sau nêu vấn đề cụ thể chưa giải quyết và điều kiện để tiếp tục. Diễn giải email thành sự tán thành xuất bản vô điều kiện sẽ không chính xác. Cũng sẽ vượt quá lời đã nói nếu khẳng định đối tác bác bỏ cả triển lãm hoặc yêu cầu mỗi người đóng góp chấp thuận từng chú thích.",
        "来源A是录音合作方的邮件：‘也许我们可以重新讨论公开收听页面上署名的人。几位贡献者还没有看过最终说明文字。等每个人都有机会提出意见后，我们很愿意继续。’开头在语法上试探，但后面的句子提出了具体的未决问题和继续的条件。把邮件转述成对发布的无条件赞同是不准确的。声称合作方否定整个展览，或要求每位贡献者批准每条说明文字，也超出了原话。",
      ],
      [
        "Source B is the design coordinator's meeting record: 'The recording team supports publication; minor caption edits can follow the launch.' Asked about the difference, he explains that 'perhaps' sounded like an optional suggestion and 'glad to continue' sounded like agreement. His reading isolates reassuring phrases from their surrounding qualifications. Nevertheless, the mediator should not begin by accusing him of deliberately suppressing objections. The record establishes a mismatch between the email and the recorded decision. It does not establish whether the mismatch arose from haste, a different meeting convention, selective listening or a conscious attempt to bypass consultation.",
        "Nguồn B là biên bản của điều phối viên thiết kế: 'Nhóm ghi âm ủng hộ việc xuất bản; có thể chỉnh sửa nhỏ chú thích sau khi ra mắt.' Khi được hỏi về khác biệt, anh giải thích rằng 'có lẽ' nghe như gợi ý tùy chọn và 'sẵn lòng tiếp tục' nghe như đồng ý. Cách đọc của anh tách các cụm tạo yên tâm khỏi những điều kiện giới hạn xung quanh. Tuy vậy, người trung gian không nên mở đầu bằng cáo buộc anh cố tình che giấu phản đối. Hồ sơ chứng minh có sự không khớp giữa email và quyết định được ghi nhận. Nó không chứng minh sự không khớp ấy đến từ vội vàng, quy ước họp khác nhau, nghe có chọn lọc hay cố ý bỏ qua tham vấn.",
        "来源B是设计协调员的会议记录：‘录音组支持发布；说明文字的小修改可以在上线后完成。’被问到差异时，他解释说，‘也许’听起来像可选建议，‘愿意继续’听起来像同意。他的解读把令人安心的短语从周围的限定条件中分离出来。不过，协调者不应一开始就指控他故意压下异议。记录能确立邮件与所记决定之间存在不一致，却不能确立这种不一致源于匆忙、不同会议惯例、选择性倾听，还是有意绕开咨询。",
      ],
      [
        "A tempting explanation would assign each team a fixed cultural style: one indirect, the other direct. Such a story is memorable but too complete for the evidence. It can make the recording partner's actual words disappear behind a presumed group identity and excuse the coordinator from checking a specific condition. The mediator instead describes the textual sequence: a tentative opening, an unresolved attribution issue and a conditional willingness to proceed. She can mention that participants may attach different force to a tentative suggestion, while inviting these particular participants to explain their own conventions rather than having conventions assigned to them.",
        "Một cách giải thích hấp dẫn là gán cho mỗi nhóm phong cách văn hóa cố định: một bên gián tiếp, bên kia trực tiếp. Câu chuyện ấy dễ nhớ nhưng kết luận quá đầy đủ so với chứng cứ. Nó có thể khiến lời thực của đối tác ghi âm biến mất sau căn tính nhóm được suy đoán, đồng thời miễn cho điều phối viên việc kiểm tra một điều kiện cụ thể. Người trung gian thay vào đó mô tả trình tự văn bản: mở đầu thăm dò, vấn đề ghi tên chưa giải quyết và sự sẵn lòng tiếp tục có điều kiện. Cô có thể nói người tham gia gán sức nặng khác nhau cho một gợi ý dè dặt, nhưng mời chính những người này giải thích quy ước của họ thay vì áp quy ước lên họ.",
        "一个诱人的解释是给每组指定固定的文化风格：一方间接，另一方直接。这种故事易于记忆，却比证据允许的更完整。它可能让录音合作方的原话消失在推定的群体身份后面，也免去协调员核对具体条件的责任。协调者改为描述文本顺序：试探性的开头、未解决的署名问题，以及有条件的继续意愿。她可以提到参与者可能赋予试探性建议不同的分量，同时邀请这些具体参与者解释自己的惯例，而不是替他们指定惯例。",
      ],
      [
        "Her proposed bridge statement reads: 'The email expresses willingness to continue, subject to a chance for contributors to comment. The meeting record treats publication as agreed. We need to confirm whether the comment process was completed and whether publication was actually authorised.' This wording distinguishes a textual interpretation from a procedural question. It neither disguises the mismatch nor converts it into a verdict on someone's character. A follow-up question asks which decisions may be made by each team and which require joint confirmation. Clarifying authority is more useful than asking the parties to promise that no misunderstanding will ever recur.",
        "Lời kết nối cô đề xuất là: 'Email thể hiện sự sẵn lòng tiếp tục, với điều kiện người đóng góp có cơ hội góp ý. Biên bản coi việc xuất bản đã được đồng ý. Chúng ta cần xác nhận quy trình góp ý đã hoàn tất hay chưa và việc xuất bản có thực sự được cho phép hay không.' Cách viết này phân biệt diễn giải văn bản với câu hỏi về thủ tục. Nó không giấu sự không khớp, cũng không biến nó thành phán quyết về tính cách ai. Câu hỏi tiếp theo là mỗi nhóm được tự quyết việc gì và việc gì cần hai bên cùng xác nhận. Làm rõ thẩm quyền hữu ích hơn yêu cầu các bên hứa rằng hiểu lầm sẽ không bao giờ tái diễn.",
        "她提出的衔接陈述是：‘邮件表达继续的意愿，条件是贡献者有机会提出意见。会议记录则把发布视为已经同意。我们需要确认征求意见的过程是否完成，以及发布是否真的获得授权。’这种表述区分文本解释与程序问题。它既不掩饰不一致，也不把不一致变成对某人人格的裁定。后续问题是，各组能自行决定哪些事项，哪些需要共同确认。澄清权限比要求双方保证永不再发生误解更有用。",
      ],
      [
        "The parties provisionally separate private technical testing from public release. They agree to correct the meeting record, show contributors the current captions and record a joint publication decision afterwards. The mediator makes clear that this procedure is a new agreement, not something she discovered hidden in Source A. That distinction matters: a helpful proposal can become a misleading paraphrase if it is presented as another person's existing position. Mediation may create options, but it should label them as options and leave the parties responsible for accepting, rejecting or amending them.",
        "Các bên tạm tách kiểm thử kỹ thuật riêng khỏi việc phát hành công khai. Họ đồng ý sửa biên bản, cho người đóng góp xem chú thích hiện tại và sau đó ghi nhận quyết định xuất bản chung. Người trung gian làm rõ thủ tục này là thỏa thuận mới, không phải điều cô phát hiện ẩn trong Nguồn A. Sự phân biệt quan trọng: một đề xuất hữu ích có thể thành diễn giải gây hiểu lầm nếu được trình bày như quan điểm đã có của người khác. Trung gian có thể tạo phương án, nhưng cần ghi rõ đó là phương án và để các bên chịu trách nhiệm chấp nhận, từ chối hoặc sửa đổi.",
        "双方暂时把内部技术测试与公开发布分开，同意更正会议记录、向贡献者展示现有说明文字，再记录共同的发布决定。协调者明确指出，这个程序是新协议，不是她从来源A中发现的隐藏内容。这个区别很重要：如果把有帮助的提议说成他人已有的立场，它就会变成误导性转述。协调可以创造选项，但应标明它们是选项，并让各方负责接受、拒绝或修改。",
      ],
      [
        "Successful mediation therefore requires both generosity and restraint. Generosity makes another account understandable before judging it; restraint prevents that understanding from hardening into an invented explanation. The mediator preserves attribution, distinguishes stated conditions from inferred motives and checks whether her summary is recognisable to its speakers. A shared vocabulary may reduce confusion, but agreement is not achieved merely because everyone can repeat the same sentence. The partners must still know which commitment the sentence records, who may make it and what action will show that it has been honoured.",
        "Vì vậy, làm trung gian thành công cần cả thiện chí lẫn tự giới hạn. Thiện chí khiến một lời giải thích khác trở nên hiểu được trước khi phán xét; tự giới hạn ngăn sự hiểu ấy hóa thành lời giải thích bị bịa. Người trung gian giữ rõ ai nói gì, phân biệt điều kiện được nêu với động cơ được suy và kiểm tra xem người nói có nhận ra lời mình trong bản tóm tắt không. Từ vựng chung có thể giảm nhầm lẫn, nhưng việc ai cũng lặp được cùng một câu chưa có nghĩa đã đồng ý. Các đối tác vẫn cần biết câu đó ghi nhận cam kết nào, ai có thể đưa ra cam kết và hành động nào cho thấy nó được thực hiện.",
        "因此，成功协调既需要善意，也需要克制。善意让另一种说法在受到判断前变得可理解；克制防止这种理解凝固成编造的解释。协调者保留话语归属、区分明示条件与推测动机，并核对发言者能否在摘要中认出自己的意思。共同词汇可能减少混乱，但每个人能重复同一句话并不等于达成协议。合作方仍须知道句子记录哪种承诺、谁有权作出承诺，以及什么行动表明承诺已被履行。",
      ],
    ],
    explanation: [
      "Làm rõ khác biệt bằng chứng cứ văn bản và câu hỏi xác nhận; phân biệt tóm tắt lời đã nói, suy đoán động cơ và đề xuất mới.",
      "Clarify difference through textual evidence and confirmation questions; distinguish a summary of what was said from inferred motives and new proposals.",
      "通过文本证据与确认问题澄清差异，区分已说内容的摘要、推测的动机与新提议。",
    ],
    objectives: [
      [
        "Giữ điều kiện và người phát biểu khi diễn giải lời dè dặt, tránh gán thói quen cho cả nhóm.",
        "Preserve conditions and attribution when interpreting tentative wording, without assigning habits to a whole group.",
        "解释试探性措辞时保留条件与话语归属，不替整个群体指定习惯。",
      ],
      [
        "Viết lời kết nối và câu hỏi xác nhận thẩm quyền mà không tự quyết thay các bên.",
        "Write a bridge statement and authority-checking questions without deciding on behalf of the parties.",
        "撰写衔接陈述与权限确认问题，不代替各方决定。",
      ],
    ],
    points: [
      {
        title: [
          "Dè dặt không đồng nghĩa tùy ý",
          "Tentative does not mean optional",
          "试探不等于可有可无",
        ],
        explanation: [
          "Đọc perhaps cùng vấn đề và điều kiện theo sau. Once giới hạn sự sẵn lòng; nó không tự yêu cầu mọi người đồng ý với mọi chú thích.",
          "Read perhaps with the issue and condition that follow. Once limits the willingness; it does not itself require unanimous approval of every caption.",
          "把perhaps与后面的议题和条件一起读。once限定意愿，但本身不要求所有人批准每条说明文字。",
        ],
        examples: [
          [
            "We would be glad to continue once everyone has had a chance to comment.",
            "Chúng tôi sẵn lòng tiếp tục khi mọi người đã có cơ hội góp ý.",
            "等每个人都有机会提出意见后，我们很愿意继续。",
          ],
          [
            "The willingness is conditional; the message does not specify a unanimous vote.",
            "Sự sẵn lòng có điều kiện; thư không quy định bỏ phiếu nhất trí.",
            "意愿附有条件；邮件并未规定全体一致表决。",
          ],
        ],
      },
      {
        title: [
          "Tách diễn giải và đề xuất",
          "Separate interpretation from proposal",
          "区分解释与提议",
        ],
        explanation: [
          "The email says gắn nội dung với nguồn; we could propose mở phương án mới. Dùng hai cách dẫn khác nhau để không biến đề xuất của mình thành ý người khác.",
          "The email says attributes content to a source; we could propose introduces a new option. Keep the frames distinct so your proposal does not become someone else's position.",
          "The email says把内容归于来源，we could propose引入新选项。保持两种框架不同，避免把自己的提议变成他人的立场。",
        ],
        examples: [
          [
            "The email conditions further work on an opportunity to comment.",
            "Email đặt điều kiện để làm tiếp là có cơ hội góp ý.",
            "邮件把进一步工作建立在有机会提出意见的条件上。",
          ],
          [
            "We could propose separate approval for private testing and public release.",
            "Chúng ta có thể đề xuất chấp thuận riêng cho kiểm thử nội bộ và phát hành công khai.",
            "我们可以提议分别批准内部测试与公开发布。",
          ],
        ],
      },
    ],
    vocabulary: [
      [
        "mediation",
        "việc giúp các bên hiểu và giải quyết bất đồng",
        "helping parties understand and address a disagreement",
        "帮助各方理解并处理分歧",
      ],
      [
        "attribution",
        "việc xác định lời hoặc đóng góp thuộc về ai",
        "identifying whose statement or contribution something is",
        "确定陈述或贡献属于谁",
      ],
      [
        "reservation",
        "điểm dè dặt hoặc lo ngại về đề xuất",
        "a concern or qualification about a proposal",
        "对提议的保留或顾虑",
      ],
      [
        "endorsement",
        "sự công khai tán thành",
        "an expression of approval or support",
        "赞同或支持的表达",
      ],
      [
        "conditional",
        "có hiệu lực khi điều kiện được đáp ứng",
        "dependent on a stated condition being met",
        "取决于所述条件得到满足的",
      ],
      [
        "tentative",
        "mang tính thăm dò, chưa quyết chắc",
        "expressed provisionally rather than decisively",
        "试探性而非确定表达的",
      ],
      [
        "essentialise",
        "gán đặc điểm cố định cho mọi người trong một nhóm",
        "treat members of a group as sharing a fixed defining nature",
        "把群体成员视为具有固定共同本质",
      ],
      [
        "imputation",
        "việc gán động cơ hoặc trách nhiệm",
        "the attribution of a motive or responsibility to someone",
        "把动机或责任归于某人",
      ],
      [
        "interlocutor",
        "người tham gia cuộc trao đổi",
        "a participant in an exchange or conversation",
        "交谈或交流的参与者",
      ],
      [
        "ratify",
        "xác nhận chính thức một quyết định hoặc thỏa thuận",
        "formally confirm a decision or agreement",
        "正式确认决定或协议",
      ],
      [
        "provisional",
        "tạm thời và có thể xem lại",
        "temporary and open to later confirmation or revision",
        "暂时且可再确认或修改的",
      ],
      [
        "paraphrase",
        "diễn đạt lại mà giữ đúng ý",
        "restate meaning in different wording",
        "用不同措辞保留意思地转述",
      ],
    ],
    questions: [
      [
        "Which interpretation of Source A stays within its wording?",
        [
          "The team rejects the entire exhibition.",
          "The team requires every contributor to approve every caption.",
          "The team is willing to continue after an opportunity for comment.",
        ],
        2,
        "The email expresses conditional willingness, but neither rejects the exhibition nor states a unanimous approval rule.",
      ],
      [
        "What does comparing the email with Source B establish?",
        [
          "A mismatch between a stated condition and the recorded agreement.",
          "A proven deliberate attempt by the coordinator to suppress objections.",
          "A permanent difference between two national communication styles.",
        ],
        0,
        "The documents show a mismatch; they do not establish the motive or a general cultural explanation.",
      ],
      [
        "Why is a fixed indirect-versus-direct cultural explanation inadequate here?",
        [
          "It prevents people from using tentative language.",
          "It substitutes an assumed group identity for the actual text and participants' accounts.",
          "It proves that the recording team is legally responsible.",
        ],
        1,
        "The passage asks the mediator to use textual evidence and invite participants to explain their own conventions.",
      ],
      [
        "Which follow-up question most directly clarifies the unresolved authority?",
        [
          "Will both teams promise never to misunderstand anything again?",
          "Which national culture is more efficient in meetings?",
          "Which decisions can each team make, and which require joint confirmation?",
        ],
        2,
        "Clarifying decision authority produces an actionable procedure rather than a vague promise or group stereotype.",
      ],
      [
        "How should the mediator describe separate testing and release approval?",
        [
          "As a new option the parties can accept or amend.",
          "As an existing requirement explicitly stated in Source A.",
          "As proof that the coordinator intended to bypass consultation.",
        ],
        0,
        "The separate approval procedure is a new agreement, not content hidden in the original email.",
      ],
      [
        "Which summary best combines generosity with restraint?",
        [
          "Both teams agreed all along, so the record needs no change.",
          "Their readings differ; the stated condition and actual publication authority need confirmation.",
          "The design coordinator acted dishonestly because the email was tentative.",
        ],
        1,
        "The summary makes the disagreement understandable, retains the condition and checks authority without inventing a motive.",
      ],
    ],
    typing: [
      "Copy the condition beginning with once from Source A, without the final full stop.",
      "once everyone has had a chance to comment",
      "The once-clause makes the willingness to continue conditional on an opportunity for comment, not on an unstated unanimous vote.",
    ],
    pronunciation: [
      [
        "We would be glad to continue once everyone has had a chance to comment.",
        "Ngắt nhẹ trước once, nhấn CHANCE và COMMENT; giữ điều kiện rõ như mệnh đề chính.",
        "Pause lightly before once; stress CHANCE and COMMENT so the condition remains as clear as the main clause.",
        "在once前轻停，重读CHANCE与COMMENT，使条件与主句同样清楚。",
      ],
      [
        "This is a new proposal, not an existing agreement.",
        "Nhấn NEW và EXISTING để phân biệt; đọc not rõ, tránh giọng buộc tội.",
        "Contrast NEW and EXISTING, keep not audible and use an explanatory rather than accusatory tone.",
        "对比重读NEW与EXISTING，清楚保留not，采用解释而非指责的语气。",
      ],
    ],
    writing: {
      prompt: [
        "Viết ghi chú trung gian 210–300 từ cho hai nhóm: dẫn đúng A/B, nêu điều chưa biết, đề xuất một lời kết nối và quy trình xác nhận. Ghi rõ đề xuất mới là của bạn, tránh giải thích bằng định kiến quốc gia.",
        "Write a 210–300-word mediation note to both teams: attribute A/B accurately, identify what remains unknown and propose a bridge statement and confirmation procedure. Label your new proposal and avoid national stereotypes.",
        "给两组写210–300词协调说明：准确归属A/B，指出未知事项，提出衔接陈述与确认程序。标明新提议由你提出，并避免国家刻板印象。",
      ],
      model:
        "The email and meeting record do not describe the same agreement. Source A expresses willingness to continue after contributors have had an opportunity to comment. Source B records support for publication and treats caption changes as something that can follow the launch. The email does not support that unqualified interpretation, but it also does not establish a requirement for unanimous approval of every caption.\n\nThe mismatch needs correction without an unsupported account of anyone's motive. The documents do not tell us whether haste, different meeting conventions or selective attention produced the recorded decision. Assigning a fixed cultural style to either team would replace their actual accounts with an assumption.\n\nI suggest this bridge statement: 'We share an interest in continuing the exhibition. The email names an unresolved comment process, while the minutes record publication as agreed. We need to confirm whether that process was completed and who authorised release.' Each team should be invited to correct the summary before it is treated as a joint account.\n\nAs a new proposal, I recommend separating private technical testing from public release. Contributors could see the current captions, after which both teams would record the publication decision and identify who may approve later changes. This procedure is not already specified in Source A. It is an option for the partners to accept, reject or amend, keeping responsibility for the decision with them.",
      rubric: [
        [
          "Giữ đúng điều kiện của A và sự không khớp với B; không thêm quyền phủ quyết không được nêu.",
          "Preserve A's condition and its mismatch with B without adding an unstated veto.",
          "保留A的条件及其与B的不一致，不添加未说明的否决权。",
        ],
        [
          "Phân biệt chứng cứ, động cơ chưa biết và đề xuất mới; không gán định kiến nhóm.",
          "Distinguish evidence, unknown motives and new proposals without group stereotypes.",
          "区分证据、未知动机与新提议，不使用群体刻板印象。",
        ],
        [
          "Đưa lời kết nối và bước xác nhận thẩm quyền để các bên tự quyết.",
          "Offer a bridge statement and authority-confirmation steps that leave decisions with the parties.",
          "提供衔接陈述与权限确认步骤，让各方保留决定权。",
        ],
      ],
    },
    speaking: {
      prompt: [
        "Chuẩn bị lời mở cuộc họp 150–250 từ: giải thích sự khác nhau giữa A/B, hỏi xác nhận và nêu một phương án mới mà không đổ lỗi hay tự thay các bên quyết định.",
        "Prepare a 150–250-word meeting opening: explain the A/B difference, ask for confirmation and offer one new option without assigning blame or deciding for the parties.",
        "准备150–250词会议开场：说明A/B的区别，请求确认，提出一项新选项，不归罪，也不替各方决定。",
      ],
      model:
        "I would like to check that both teams recognise this account before we discuss solutions. The email says the recording team would be glad to continue once contributors have had a chance to comment. The meeting record describes publication as agreed, with caption edits to follow. Those statements are different, even though both contain positive language.\n\nI am not assuming why the difference arose. Could the recording team confirm whether the opportunity to comment has now been provided? Could the design team explain what decision it understood had been authorised, and by whom? The answers will help us separate a wording problem from an unfinished process.\n\nI would also like to offer a new option, rather than claim it was already agreed. We could continue private technical testing while keeping public release pending until the comment process and a joint publication decision are recorded. Both teams should be able to change that proposal.\n\nThe aim is a summary you recognise and a commitment whose meaning, authority and next action are clear.",
      rubric: [
        [
          "Đọc rõ điều kiện sau once và sự khác biệt với biên bản.",
          "Make the once-condition and the difference from the minutes audible.",
          "清楚说出once条件及其与会议记录的区别。",
        ],
        [
          "Dùng câu hỏi cụ thể, giọng giải thích tôn trọng và không gán động cơ.",
          "Use specific questions and a respectful explanatory tone without assigning motives.",
          "用具体问题与尊重的解释语气，不指定动机。",
        ],
        [
          "Gắn nhãn phương án mới và mời các bên sửa hoặc từ chối.",
          "Label the new option and invite parties to amend or reject it.",
          "标明新选项并邀请各方修改或拒绝。",
        ],
      ],
    },
    review: [
      [
        "Nhớ lại: A nói điều kiện nào, B bỏ điều gì và hồ sơ không chứng minh động cơ nào?",
        "Recall A's condition, what B omits and which motives the record does not establish.",
        "回忆A的条件、B遗漏什么，以及记录未能确立哪些动机。",
      ],
      [
        "Viết một câu dẫn nguồn và một câu đề xuất; kiểm tra hai câu không đánh tráo người phát biểu.",
        "Write one attributed sentence and one proposal; check that they do not switch the speaker's ownership.",
        "写一句有来源归属的陈述和一句提议，核对没有调换话语归属。",
      ],
    ],
  },
  {
    title: [
      "Tiến tiếp mà không xóa bất đồng",
      "Proceeding without erasing dissent",
      "继续推进而不抹去异议",
    ],
    paragraphs: [
      [
        "A fictional community gallery is considering a trial of two late openings each week. Its committee has enough volunteers for ordinary hours but no reliable evidence about evening demand. The meeting extracts and correspondence here are original teaching simulations. The chair wants a decision before the next programme is printed; a volunteer representative wants the burden of an experiment acknowledged. Neither objective requires complete agreement about the trial's likely value. The difficulty is to negotiate an actionable decision without rewriting dissent as enthusiasm or allowing an unresolved prediction to postpone every possible test indefinitely.",
        "Một phòng trưng bày cộng đồng hư cấu đang cân nhắc thử nghiệm mở muộn hai buổi mỗi tuần. Ban điều hành có đủ tình nguyện viên cho giờ thường lệ nhưng chưa có chứng cứ đáng tin về nhu cầu buổi tối. Những đoạn họp và thư từ ở đây là mô phỏng giảng dạy nguyên gốc. Chủ tọa muốn quyết định trước khi in chương trình kế tiếp; đại diện tình nguyện viên muốn gánh nặng của thử nghiệm được thừa nhận. Không mục tiêu nào đòi hỏi đồng thuận hoàn toàn về giá trị dự kiến của thử nghiệm. Khó khăn là thương lượng một quyết định có thể thực hiện mà không viết lại sự phản đối thành nhiệt tình, cũng không để một dự đoán chưa giải quyết trì hoãn vô hạn mọi phép thử có thể làm.",
        "一个虚构的社区画廊正考虑每周两次延长开放的试行。委员会的志愿者足以维持普通时段，却没有关于晚间需求的可靠证据。这里的会议摘录与往来信件是原创教学模拟。主席希望在下一期活动单印刷前作出决定，志愿者代表则希望实验负担得到承认。两项目标都不要求大家完全认同试行的预期价值。难题是协商出可执行的决定，既不把异议改写成热情，也不让未解决的预测无限推迟所有可能的检验。",
      ],
      [
        "Source A is the chair's first draft of the minutes: 'All members agreed to introduce evening openings, demonstrating broad confidence in the proposal.' The first clause might mean agreement to conduct a trial, but the second converts that procedural decision into a shared prediction of success. Several members spoke positively about reaching workers who cannot visit during the day. The volunteer representative, however, warned that existing shifts already depended on a small number of people. Her objection concerned both the distribution of work and the risk that a supposedly temporary arrangement would become permanent without another decision.",
        "Nguồn A là dự thảo biên bản đầu tiên của chủ tọa: 'Mọi thành viên đồng ý đưa vào các buổi mở tối, thể hiện sự tin tưởng rộng rãi vào đề xuất.' Vế đầu có thể nghĩa là đồng ý tiến hành thử nghiệm, nhưng vế thứ hai biến quyết định về quy trình thành dự đoán chung về thành công. Một số thành viên nói tích cực về việc tiếp cận người đi làm không thể ghé ban ngày. Tuy nhiên, đại diện tình nguyện viên cảnh báo rằng các ca hiện có đã phụ thuộc vào rất ít người. Phản đối của cô liên quan cả việc phân bổ công việc lẫn nguy cơ một sắp xếp được cho là tạm thời trở thành lâu dài mà không có quyết định khác.",
        "来源A是主席的第一版会议记录：‘所有成员同意引入晚间开放，体现了对提案的广泛信心。’前一分句可能意味着同意开展试行，后一分句却把程序决定变成对成功的共同预测。几位成员积极谈到服务白天无法来访的上班者。不过，志愿者代表警告说，现有轮班已经依赖少数人。她的反对既关乎工作分配，也关乎所谓临时安排可能未经再次决定就变为永久安排的风险。",
      ],
      [
        "Source B is her reply: 'I will not obstruct a four-week trial, provided that evening shifts are voluntary, ordinary hours are not weakened and continuation requires a fresh decision. I remain unconvinced that the likely demand justifies the additional work.' Not obstructing is weaker than endorsing. Her conditions also define a narrower proposal than an open-ended introduction of evening hours. A fair account should preserve both her willingness to participate in a bounded process and her continuing objection to the expected balance of benefit and cost. Reporting only either part would misrepresent the position she has actually taken.",
        "Nguồn B là trả lời của cô: 'Tôi sẽ không cản trở thử nghiệm bốn tuần, với điều kiện ca tối là tự nguyện, giờ thường lệ không bị suy yếu và việc tiếp tục cần một quyết định mới. Tôi vẫn chưa bị thuyết phục rằng nhu cầu có khả năng xuất hiện biện minh được cho công việc tăng thêm.' Không cản trở yếu hơn tán thành. Những điều kiện của cô cũng xác định đề xuất hẹp hơn việc đưa giờ tối vào không có hạn kết thúc. Một bản ghi công bằng phải giữ cả sự sẵn lòng tham gia quy trình có giới hạn lẫn phản đối còn tiếp diễn về cân bằng lợi ích và chi phí dự kiến. Chỉ báo cáo một trong hai phần đều sẽ xuyên tạc lập trường cô thực sự đưa ra.",
        "来源B是她的回复：‘我不会阻挠四周试行，条件是晚间轮班自愿、普通开放不受削弱，而且继续需要新的决定。我仍不确信预期需求足以证明额外工作合理。’不阻挠弱于赞同。她的条件也界定了一个比无限期引入晚间时段更窄的提案。公平的记录应同时保留她参与有限程序的意愿，以及对预期收益与成本平衡的持续异议。只报告任何一部分都会歪曲她实际表达的立场。",
      ],
      [
        "The chair initially treats the requested correction as reopening a settled argument. Yet a correction to the record need not reverse the decision. The distinction is between what the committee will do and what each member believes about doing it. An accurate minute could record agreement to a conditional trial while attaching the representative's reservation. Such a record would be less triumphant but more useful at the review meeting, because it would retain the reasons for the safeguards. Erasing those reasons might later make the safeguards look like needless obstacles rather than terms that enabled the trial.",
        "Ban đầu chủ tọa coi yêu cầu sửa là mở lại cuộc tranh luận đã kết thúc. Nhưng sửa bản ghi không nhất thiết đảo ngược quyết định. Cần phân biệt ban điều hành sẽ làm gì với từng thành viên nghĩ gì về việc đó. Biên bản chính xác có thể ghi sự đồng ý tiến hành thử nghiệm có điều kiện, đồng thời kèm ý kiến bảo lưu của đại diện. Bản ghi ấy bớt vẻ thắng lợi nhưng hữu ích hơn ở buổi đánh giá, vì nó giữ lý do của những biện pháp bảo vệ. Xóa các lý do đó về sau có thể khiến biện pháp bảo vệ trông như chướng ngại thừa, thay vì những điều khoản đã giúp thử nghiệm được phép diễn ra.",
        "主席最初把更正要求视为重启已结束的争论。但更正记录不一定要推翻决定。需要区分委员会将做什么与每位成员对此怎么想。准确的记录可以写明同意有条件试行，并附上代表的保留意见。这种记录少些胜利色彩，却在复审会上更有用，因为它保留了保障措施的理由。抹掉理由可能让这些措施日后看起来像多余障碍，而不是使试行得以开展的条款。",
      ],
      [
        "Negotiation becomes productive when the conditions are made observable. 'Do not overburden volunteers' is a valuable intention but an uncertain test. A roster of expressly accepted evening shifts, a record of any cancelled ordinary opening and a dated review make the commitment checkable. Visitor counts would inform the demand question, but they would not alone settle whether the workload was acceptable. The committee therefore proposes reviewing attendance alongside volunteer reports and ordinary-hour coverage. These are newly negotiated measures, not evidence that the earlier objection has vanished or that every possible cost can be reduced to a single number.",
        "Thương lượng có ích khi điều kiện được biến thành điều có thể quan sát. 'Đừng gây quá tải cho tình nguyện viên' là ý định đáng quý nhưng tiêu chí kiểm tra chưa rõ. Danh sách ca tối được đồng ý rõ ràng, hồ sơ mọi buổi thường lệ bị hủy và buổi xem lại có ngày cụ thể khiến cam kết kiểm tra được. Số khách giúp trả lời câu hỏi nhu cầu nhưng riêng nó không quyết được khối lượng việc có chấp nhận được không. Vì vậy, ban đề xuất xem số người tham dự cùng báo cáo tình nguyện viên và mức duy trì giờ thường lệ. Đây là thước đo mới được thương lượng, không phải chứng cứ rằng phản đối trước đã biến mất hoặc mọi chi phí đều rút về một con số.",
        "当条件变得可观察时，协商才富有成效。‘不要让志愿者负担过重’是有价值的意图，却不是明确的检验标准。明确接受的晚间轮班名单、被取消的普通开放记录，以及定期复审，使承诺可被核查。访客数量可帮助判断需求，但单凭它不能决定工作负担是否可接受。因此委员会提议，把出席数据与志愿者报告、普通时段保障情况一起审视。这些是新协商的衡量方式，不证明先前异议已消失，也不证明所有成本都能化为单一数字。",
      ],
      [
        "A compromise should not be described as equally satisfying merely because everyone can live with it temporarily. Some participants may have conceded more than others, and an invitation to speak does not guarantee that a concern affected the outcome. The closing statement therefore specifies which condition changed the proposal, which concern remains unresolved and when the decision expires. It avoids the flattering claim that the discussion revealed no real disagreement. Recognising a continuing disagreement can strengthen cooperation when participants know that their consent to a process will not later be quoted as consent to an unlimited policy.",
        "Không nên mô tả thỏa hiệp là khiến mọi người hài lòng ngang nhau chỉ vì ai cũng tạm chấp nhận được. Có người có thể nhượng bộ nhiều hơn người khác; được mời nói không bảo đảm lo ngại đã ảnh hưởng kết quả. Vì vậy, lời chốt nêu điều kiện nào đã thay đổi đề xuất, lo ngại nào còn chưa giải quyết và khi nào quyết định hết hiệu lực. Nó tránh tuyên bố dễ nghe rằng thảo luận cho thấy chẳng có bất đồng thực sự. Nhận rõ bất đồng còn tiếp diễn có thể tăng hợp tác khi người tham gia biết sự đồng ý với quy trình sẽ không về sau bị trích thành đồng ý với chính sách vô hạn.",
        "不能仅因所有人暂时能接受，就把妥协描述成让大家同样满意。有些参与者可能让步更多，而被邀请发言并不保证顾虑影响了结果。因此结束陈述说明，哪项条件改变了提案、哪项顾虑仍未解决，以及决定何时到期。它避免说出悦耳却不实的说法，即讨论表明没有真正分歧。当参与者知道自己同意一个程序不会日后被引述成同意无限期政策时，承认持续分歧反而能加强合作。",
      ],
      [
        "The final record does not claim a unanimous prediction of success. It records a four-week voluntary trial, preserved ordinary hours, a review of demand and workload, and a fresh decision before continuation. The representative's reservation remains attached. If the trial produces little demand, the committee can stop it without treating the outcome as anyone's humiliation. If it works well, the committee still has to revisit the conditions rather than assuming permanent permission. Agreement has become a defined permission to learn, with limits that remain visible even to a reader who was not in the room.",
        "Bản ghi cuối không tuyên bố mọi người nhất trí dự đoán thành công. Nó ghi thử nghiệm tự nguyện bốn tuần, giữ giờ thường lệ, xem lại nhu cầu và khối lượng việc, cùng một quyết định mới trước khi tiếp tục. Ý kiến bảo lưu của đại diện vẫn được đính kèm. Nếu thử nghiệm thu hút ít nhu cầu, ban có thể dừng mà không coi kết quả là ai bị làm nhục. Nếu nó hoạt động tốt, ban vẫn phải xem lại điều kiện, thay vì cho rằng đã có sự cho phép vĩnh viễn. Đồng ý trở thành sự cho phép xác định để học từ thử nghiệm, có giới hạn vẫn thấy được với cả người đọc không có mặt trong phòng.",
        "最终记录不声称大家一致预测成功，而是记录四周自愿试行、保留普通时段、复审需求与工作量，以及继续前作出新决定。代表的保留意见仍作为附件。若试行需求很少，委员会可以停止，而不把结果当作对谁的羞辱。若效果很好，委员会仍须重新审视条件，不能假定已有永久许可。协议成了界定清楚的学习许可，其边界对未在会场的读者也仍然可见。",
      ],
    ],
    explanation: [
      "Phân biệt tán thành chính sách với đồng ý một quy trình có điều kiện. Thương lượng tốt giữ ý kiến bảo lưu và biến giới hạn thành hành động kiểm tra được.",
      "Distinguish policy endorsement from consent to a conditional process. Effective negotiation retains reservations and turns limits into checkable actions.",
      "区分对政策的赞同与对有条件程序的同意。有效协商保留保留意见，把边界变成可核查行动。",
    ],
    objectives: [
      [
        "Tổng hợp sự đồng ý có giới hạn và phản đối còn giữ mà không làm phẳng khác biệt.",
        "Synthesize bounded consent and continuing dissent without flattening their difference.",
        "综合有限同意与持续异议，不抹平区别。",
      ],
      [
        "Thương lượng điều kiện quan sát được, thời hạn và cách ra quyết định tiếp.",
        "Negotiate observable conditions, an expiry and a subsequent decision process.",
        "协商可观察条件、到期时间与后续决定程序。",
      ],
    ],
    points: [
      {
        title: ["Đồng ý điều gì?", "Consent to what?", "同意什么？"],
        explanation: [
          "Will not obstruct nói về hành động; remain unconvinced nói về nhận định. Hai vế có thể cùng đúng, nên đừng viết lại thành confidence.",
          "Will not obstruct concerns conduct; remain unconvinced concerns judgement. Both can be true, so do not rewrite them as confidence.",
          "will not obstruct关乎行动，remain unconvinced关乎判断。两者可同时成立，不要改写成confidence。",
        ],
        examples: [
          [
            "She accepted a bounded trial while retaining her objection to permanent evening hours.",
            "Cô chấp nhận thử nghiệm có giới hạn nhưng giữ phản đối giờ tối lâu dài.",
            "她接受有限试行，同时保留对永久晚间时段的反对。",
          ],
          [
            "Agreement on the procedure does not establish agreement on its likely value.",
            "Đồng ý quy trình không xác lập đồng ý về giá trị có khả năng của nó.",
            "对程序的同意不能确立对其预期价值的同意。",
          ],
        ],
      },
      {
        title: [
          "Biến giới hạn thành phép kiểm tra",
          "Turn limits into checks",
          "把边界变成核查",
        ],
        explanation: [
          "Provided that đặt điều kiện; cần nói ai làm gì, khi nào và chứng cứ nào cho biết điều kiện được giữ. Đừng dùng số khách thay mọi chi phí.",
          "Provided that introduces a condition; specify who does what, when and what evidence shows compliance. Do not let visitor counts stand for every cost.",
          "provided that引入条件；说明谁做什么、何时做、什么证据能显示遵守。不要用访客数量代替一切成本。",
        ],
        examples: [
          [
            "The trial may proceed, provided that every evening shift is expressly accepted by its volunteer.",
            "Thử nghiệm có thể tiến hành với điều kiện mỗi ca tối được tình nguyện viên phụ trách đồng ý rõ.",
            "试行可以开展，条件是每个晚间轮班都得到相应志愿者明确接受。",
          ],
          [
            "Continuation requires a fresh decision after attendance and workload have both been reviewed.",
            "Tiếp tục cần quyết định mới sau khi cả mức tham dự và khối lượng việc được xem lại.",
            "继续需要在复审出席情况与工作量后作出新决定。",
          ],
        ],
      },
    ],
    vocabulary: [
      [
        "dissent",
        "ý kiến phản đối được giữ lại",
        "disagreement with a prevailing view or decision",
        "对主流观点或决定的异议",
      ],
      [
        "bounded",
        "có giới hạn được xác định",
        "restricted by specified limits",
        "受到明确边界限制的",
      ],
      [
        "obstruct",
        "cản trở việc tiến hành",
        "prevent or hinder a process from proceeding",
        "阻止或妨碍程序推进",
      ],
      [
        "endorse",
        "tán thành hoặc ủng hộ",
        "express approval or support for a proposal",
        "表示赞同或支持提议",
      ],
      [
        "reservation",
        "ý kiến bảo lưu hoặc lo ngại",
        "a concern retained despite some agreement",
        "在一定同意下仍保留的顾虑",
      ],
      [
        "safeguard",
        "biện pháp giữ giới hạn hoặc bảo vệ",
        "a measure designed to protect against an identified risk",
        "针对已识别风险的保障措施",
      ],
      [
        "roster",
        "danh sách phân ca",
        "a schedule assigning people to duties or shifts",
        "安排人员职责或轮班的名单",
      ],
      [
        "concession",
        "điểm nhượng bộ trong thương lượng",
        "something yielded in reaching an agreement",
        "达成协议时作出的让步",
      ],
      [
        "expiry",
        "thời điểm hết hiệu lực",
        "the point at which a permission or arrangement ends",
        "许可或安排终止的时间点",
      ],
      [
        "unconvinced",
        "chưa bị thuyết phục",
        "not persuaded that a claim or proposal is justified",
        "未被说服某主张或提议合理的",
      ],
      [
        "procedural",
        "thuộc cách ra hoặc thực hiện quyết định",
        "relating to how a process or decision is conducted",
        "与过程或决策如何进行有关的",
      ],
      [
        "open-ended",
        "không có điểm kết thúc được nêu",
        "without a specified limit or ending",
        "没有规定边界或终点的",
      ],
    ],
    questions: [
      [
        "What inference does Source A add beyond agreement to a trial?",
        [
          "The trial must last exactly four weeks.",
          "Members share confidence in the proposal's success.",
          "Ordinary hours depend on volunteers.",
        ],
        1,
        "The phrase broad confidence turns a procedural agreement into a shared positive prediction that Source B does not support.",
      ],
      [
        "Which summary most accurately represents Source B?",
        [
          "She accepts every future evening opening without qualification.",
          "She refuses any test until evening demand has already been proved.",
          "She will not obstruct a conditional trial but remains unconvinced of its value.",
        ],
        2,
        "Source B combines bounded cooperation with a continuing reservation; neither part should be erased.",
      ],
      [
        "Why does correcting the minutes not necessarily reverse the decision?",
        [
          "A record can distinguish what will be done from what each member believes.",
          "Minutes are never used to guide later reviews.",
          "The representative has secretly withdrawn all her conditions.",
        ],
        0,
        "Accurate minutes can preserve the conditional trial decision and attach the reservation without cancelling the trial.",
      ],
      [
        "Which measure makes the voluntary-shift condition most directly checkable?",
        [
          "A promise that everyone will feel equally satisfied.",
          "A roster showing each evening shift was expressly accepted.",
          "An estimate of the total number of future visitors.",
        ],
        1,
        "An accepted roster records the relevant action; demand counts do not establish whether a shift was voluntary.",
      ],
      [
        "Why should the review consider workload as well as visitor counts?",
        [
          "Because attendance can never provide useful information.",
          "Because a successful trial automatically permits permanent hours.",
          "Because demand alone does not establish that the burden is acceptable.",
        ],
        2,
        "Visitor counts inform demand, but workload and ordinary-hour coverage address different conditions of the agreement.",
      ],
      [
        "What follows even if the four-week trial works well?",
        [
          "Continuation still requires a fresh decision about the conditions.",
          "The representative's earlier reservation becomes dishonest.",
          "The initial trial automatically becomes an unlimited policy.",
        ],
        0,
        "A successful result does not remove the trial's expiry or the requirement for a new continuation decision.",
      ],
    ],
    typing: [
      "Copy the five-word phrase in Source B that requires another decision before continuation.",
      "continuation requires a fresh decision",
      "This condition limits the permission to the trial; success does not itself authorise indefinite continuation.",
    ],
    pronunciation: [
      [
        "I will not obstruct the trial, but I remain unconvinced of its value.",
        "Nhấn NOT OBSTRUCT rồi UNCONVINCED, ngắt trước but để giữ cả hợp tác và bảo lưu.",
        "Stress NOT OBSTRUCT and then UNCONVINCED; pause before but to retain both cooperation and reservation.",
        "重读NOT OBSTRUCT再重读UNCONVINCED，在but前停顿，保留合作与保留意见两面。",
      ],
      [
        "Agreement on the procedure is not agreement on the prediction.",
        "Nhấn PROCEDURE và PREDICTION đối nhau, đọc rõ not; giữ giọng bình tĩnh khi sửa biên bản.",
        "Contrast PROCEDURE with PREDICTION and keep not audible; use a calm tone when correcting the record.",
        "对比重读PROCEDURE与PREDICTION，清楚保留not，更正记录时保持平静语气。",
      ],
    ],
    writing: {
      prompt: [
        "Viết bản chốt thương lượng 210–300 từ: sửa A dựa vào B, giữ bảo lưu, đưa thời hạn và hai điều kiện kiểm tra được. Nêu cách xem lại nếu thử nghiệm thành công hoặc thất bại.",
        "Write a 210–300-word negotiation record: correct A using B, retain the reservation and specify an expiry and two checkable conditions. Explain the review if the trial succeeds or fails.",
        "写210–300词协商记录：根据B更正A，保留保留意见，明确到期时间与两项可核查条件。说明试行成功或失败时如何复审。",
      ],
      model:
        "The committee agrees to a four-week trial of two evening openings each week, subject to the conditions below. This records consent to a limited procedure, rather than unanimous confidence that evening demand will justify the additional work. The volunteer representative remains unconvinced of the proposal's expected value and asks that this reservation be attached to the minutes.\n\nEach evening shift must be expressly accepted by the volunteer assigned to it. The coordinator will maintain a roster of those accepted shifts. Ordinary opening hours must also be preserved; any cancellation will be recorded with its reason. These measures make two conditions observable without assuming that an invitation to volunteer guarantees a manageable workload.\n\nAt the end of the four weeks, the committee will review visitor counts alongside volunteer reports and ordinary-hour coverage. Attendance can inform the demand question, but it cannot alone determine whether the burden is acceptable. The review should therefore state which benefits appeared and which concerns remain unresolved.\n\nThe permission expires with the trial. Continuation requires a fresh recorded decision, even if visitor numbers are encouraging. If demand is low or the conditions cannot be maintained, the committee can stop or redesign the arrangement without treating that result as a defeat for any member. If the trial succeeds, the committee must still consider a sustainable workload. This record preserves the cooperation that enables an experiment without converting dissent into enthusiasm or temporary consent into permanent permission.",
      rubric: [
        [
          "Phân biệt đồng ý thử nghiệm với tin tưởng thành công; giữ ý kiến bảo lưu của B.",
          "Distinguish consent to the trial from confidence in success; retain B's reservation.",
          "区分同意试行与相信成功，保留B的保留意见。",
        ],
        [
          "Nêu thời hạn, người ghi nhận và điều kiện có chứng cứ kiểm tra.",
          "Specify an expiry, a recorder and conditions with checkable evidence.",
          "明确到期、记录人员与有可核查证据的条件。",
        ],
        [
          "Xem lợi ích và chi phí riêng, yêu cầu quyết định mới dù kết quả tích cực.",
          "Review benefits and costs separately and require a new decision even after positive results.",
          "分别复审收益与成本，即使结果积极也要求新决定。",
        ],
      ],
    },
    speaking: {
      prompt: [
        "Chuẩn bị lời chốt họp 150–250 từ: giữ điểm chung và bảo lưu, nêu hai điều kiện, thời điểm xem lại và quyền sửa quyết định. Đừng tuyên bố mọi người hài lòng như nhau.",
        "Prepare a 150–250-word meeting close: retain shared action and the reservation, state two conditions, a review point and a route to revise the decision. Do not claim equal satisfaction.",
        "准备150–250词会议结束陈述：保留共同的行动与保留意见，说明两项条件、复审时间及修改决定的路径。不要声称大家同样满意。",
      ],
      model:
        "Let me check the agreement we are recording. We will try two evening openings each week for four weeks. That is a shared decision about a limited test, not a claim that everyone expects the same benefits. The volunteer representative's concern about demand and workload remains part of the record.\n\nTwo conditions need to stay visible. Evening shifts must be accepted voluntarily, with the accepted roster recorded. Ordinary opening hours must be preserved, and any cancellation must be reported. We should not use an encouraging visitor count to overlook either condition.\n\nAt the end of four weeks, we will consider attendance, volunteer reports and ordinary-hour coverage together. If the trial has not justified the work, stopping or changing it will be a legitimate result of the test. If it has gone well, continuation will still require a fresh decision about a sustainable arrangement.\n\nPlease correct this summary if it changes your position. I want the minutes to show what we have agreed to do and what remains disputed, so temporary cooperation is not later quoted as unlimited approval.",
      rubric: [
        [
          "Nói rõ hành động chung và bảo lưu còn lại, không chuyển thành đồng thuận dự đoán.",
          "State shared action and the continuing reservation without converting them into predictive consensus.",
          "明确共同行动与持续保留，不把它们转为预测上的共识。",
        ],
        [
          "Dùng nhấn tương phản và thứ tự rõ cho điều kiện, thời hạn, quyết định mới.",
          "Use contrastive stress and clear sequencing for conditions, expiry and the new decision.",
          "用对比重音与清晰顺序说明条件、到期与新决定。",
        ],
        [
          "Mời sửa bản ghi, giữ giọng hợp tác và cho phép dừng thử nghiệm có lý do.",
          "Invite corrections, maintain a cooperative tone and allow a reasoned end to the trial.",
          "邀请更正，保持合作语气，允许有理由地结束试行。",
        ],
      ],
    },
    review: [
      [
        "Không nhìn bài: nêu ba giới hạn trong B và vì sao not obstruct yếu hơn endorse.",
        "Without looking: name B's three limits and explain why not obstruct is weaker than endorse.",
        "不看原文，说出B的三项边界，并解释not obstruct为何弱于endorse。",
      ],
      [
        "Sửa một biên bản biến hợp tác tạm thời thành ủng hộ vô hạn, rồi thêm bước xem lại.",
        "Revise minutes that turn temporary cooperation into unlimited support, then add a review step.",
        "修改把暂时合作变成无限支持的会议记录，再加上复审步骤。",
      ],
    ],
  },
  {
    title: [
      "Kết thúc câu chuyện, mở lại cách đọc",
      "Ending the story, reopening the reading",
      "结束故事，重新打开解读",
    ],
    paragraphs: [
      [
        "A fictional author is revising a story about Mara, who has kept her late mother's letters from her brother for several years. Mara calls this protection; her brother regards it as another instance of her deciding what he may know. The passages and editorial discussion in this reading are original teaching simulations, not extracts from a published work. At the end of the story, Mara places a gate key beneath a flowerpot so her brother can enter the old house and retrieve the letters. The author must decide how much of the response the ending should disclose.",
        "Một tác giả hư cấu đang sửa truyện về Mara, người giữ thư của mẹ đã mất, không cho em trai xem suốt nhiều năm. Mara gọi việc này là bảo vệ; em trai coi đó là một lần nữa chị quyết định anh được biết điều gì. Các đoạn văn và trao đổi biên tập trong bài này là mô phỏng giảng dạy nguyên gốc, không trích từ tác phẩm đã xuất bản. Ở cuối truyện, Mara đặt chìa khóa cổng dưới chậu hoa để em có thể vào nhà cũ lấy thư. Tác giả phải quyết định kết thúc nên hé lộ bao nhiêu về phản ứng của người em.",
        "一位虚构作者正在修改一个关于Mara的故事。她多年扣留已故母亲的信，不让弟弟看。Mara称这是保护，弟弟则认为她又一次决定他可以知道什么。本阅读的片段与编辑讨论是原创教学模拟，不是已出版作品的摘录。故事末尾，Mara把门钥匙放在花盆下，让弟弟能进入旧屋取信。作者必须决定结尾应披露多少回应。",
      ],
      [
        "Source A, the first ending, reads: 'Mara opened the gate, and her brother stepped into the garden. At last she knew she had been forgiven.' The gate supplies a visible resolution, while the final sentence supplies an emotional one. Yet the phrase 'she knew' places certainty inside Mara's perspective. The reader has seen her mistake her own protective intention for her brother's consent before. Unless the surrounding story gives independent grounds for forgiveness, the statement may reproduce that habit rather than establish that the relationship has been repaired. A character's certainty is not automatically the reader's knowledge.",
        "Nguồn A, kết thúc đầu tiên, viết: 'Mara mở cổng, và em trai bước vào vườn. Cuối cùng chị biết mình đã được tha thứ.' Cánh cổng đem lại sự giải quyết nhìn thấy được, còn câu cuối đem lại sự giải quyết cảm xúc. Tuy nhiên, cụm 'chị biết' đặt sự chắc chắn trong góc nhìn Mara. Người đọc trước đó đã thấy chị nhầm ý định bảo vệ của mình với sự đồng ý của em. Nếu phần truyện xung quanh không đưa căn cứ độc lập cho việc tha thứ, phát biểu này có thể lặp lại thói quen ấy thay vì xác lập quan hệ đã được hàn gắn. Sự chắc chắn của nhân vật không tự động là hiểu biết của người đọc.",
        "来源A是第一版结尾：‘Mara打开门，弟弟走进花园。她终于知道自己已得到原谅。’门带来可见的解决，最后一句则带来情感解决。不过，‘她知道’把确定性放在Mara的视角里。读者此前见过她把自己的保护意图误当成弟弟的同意。除非前后文给出原谅的独立依据，这句话可能重演那种习惯，而非确立关系已经修复。人物的确信并不自动成为读者的知识。",
      ],
      [
        "Source B, the revised ending, reads: 'At dawn the pot had moved. The key lay where she had left it. Mara straightened the pot and went inside.' The brother's arrival is not narrated. A moved pot suggests disturbance, but neither identifies its cause nor proves that the key was used. His absence from the final scene prevents Mara from receiving an explicit verdict. The unchanged key can be read as an unused invitation, although that interpretation remains provisional. Readers who announce that the brother has certainly rejected her exceed the evidence just as surely as readers who declare a complete reconciliation.",
        "Nguồn B, kết thúc sửa lại, viết: 'Lúc bình minh, chậu hoa đã xê dịch. Chìa khóa nằm nguyên nơi chị để. Mara chỉnh lại chậu rồi vào nhà.' Việc em trai đến không được kể. Chậu dịch chuyển gợi có sự xáo động, nhưng không xác định nguyên nhân hay chứng minh chìa khóa đã được dùng. Người em vắng mặt ở cảnh cuối khiến Mara không nhận được một phán quyết rõ. Chìa khóa không đổi có thể được đọc như lời mời chưa được sử dụng, dù cách hiểu ấy còn tạm thời. Người đọc tuyên bố em trai chắc chắn từ chối chị vượt chứng cứ không khác người tuyên bố đã hòa giải hoàn toàn.",
        "来源B是修订结尾：‘黎明时，花盆移了位置。钥匙仍在她放下的地方。Mara扶正花盆，走进屋里。’弟弟的到来没有被叙述。花盆移动暗示发生过扰动，却既不指明原因，也不证明钥匙被使用。他缺席最后场景，使Mara得不到明确裁定。未变的钥匙可被读成未被使用的邀请，但这种解释仍是暂定的。宣布弟弟肯定拒绝她的读者，与宣布已经完全和解的读者一样，都超出了证据。",
      ],
      [
        "The editor prefers Source B because it separates restitution from forgiveness. Giving access to the letters addresses an action Mara controlled; receiving forgiveness is not an outcome she can arrange. The ending's restraint leaves that distinction visible. However, ambiguity is not a virtue merely because it withholds an answer. If the earlier story has not established the importance of the letters, the key and the habit of straightening things, the final images may feel arbitrary. An open ending still requires preparation: its uncertainty should grow from a recognisable conflict rather than from the author's refusal to provide necessary information.",
        "Biên tập viên thích Nguồn B hơn vì nó tách việc trả lại quyền tiếp cận khỏi sự tha thứ. Cho lấy thư xử lý hành động Mara kiểm soát; được tha thứ không phải kết quả chị có thể sắp xếp. Sự tiết chế của kết thúc giữ rõ phân biệt đó. Tuy vậy, mơ hồ không phải đức tính chỉ vì nó giữ lại câu trả lời. Nếu truyện trước chưa thiết lập tầm quan trọng của thư, chìa khóa và thói quen chỉnh mọi thứ thẳng lại, các hình ảnh cuối có thể tùy tiện. Kết thúc mở vẫn cần chuẩn bị: bất định nên mọc từ xung đột nhận ra được, thay vì tác giả từ chối cung cấp thông tin cần thiết.",
        "编辑更喜欢B，因为它把归还权利与原谅分开。让对方取信，处理的是Mara能够控制的行为；获得原谅却不是她能安排的结果。结尾的克制保留了这种区别。不过，仅仅扣住答案并不会使歧义成为优点。如果前文没有建立信、钥匙以及把东西摆正的习惯的重要性，最后的意象可能显得随意。开放结尾仍需铺垫：其不确定性应从可辨认的冲突中生长，而不是来自作者拒绝提供必要信息。",
      ],
      [
        "Mara's final gesture admits more than one defensible reading. Straightening the pot could repeat her desire to restore order on her own terms. It could also be an ordinary act performed while she waits without demanding a response. The difference depends partly on the gestures and narrative distance established earlier. A careful commentary should name those possible connections and distinguish them from events the ending does not show. 'The gesture may echo her controlling habits' is an interpretive claim with a textual anchor; 'she has secretly decided to destroy the letters' introduces an unsupported event into the story.",
        "Cử chỉ cuối của Mara cho phép hơn một cách đọc có thể bảo vệ. Chỉnh chậu thẳng có thể lặp mong muốn khôi phục trật tự theo ý mình. Nó cũng có thể là hành động thường ngày trong khi chị chờ mà không đòi phản hồi. Khác biệt phần nào phụ thuộc vào cử chỉ và khoảng cách kể chuyện đã được thiết lập trước. Bình luận cẩn thận nên gọi tên các liên hệ có thể ấy và phân biệt chúng với sự kiện kết thúc không cho thấy. 'Cử chỉ có thể vọng lại thói quen kiểm soát của chị' là diễn giải có điểm tựa văn bản; 'chị đã bí mật quyết định hủy thư' đưa một sự kiện thiếu căn cứ vào truyện.",
        "Mara最后的动作容许不止一种可辩护的解读。扶正花盆可能重演她按自己方式恢复秩序的愿望，也可能是她不索求回应、等待时的普通动作。区别部分取决于前文建立的动作模式与叙述距离。谨慎的评论应指出这些可能联系，并把它们与结尾未展示的事件分开。‘这个动作可能呼应她的控制习惯’是有文本支点的解释；‘她已秘密决定毁掉信’则给故事加入了没有依据的事件。",
      ],
      [
        "A revision could therefore improve either ending without declaring one form universally superior. Source A might retain the brother's arrival but replace Mara's certainty with an observed exchange that allows the reader to judge its limits. Source B might strengthen an earlier scene so the pot's movement and correction have a clear relation to Mara's habits. Neither revision needs to explain every emotion. The relevant test is whether the form serves this story's conflict, not whether open endings are more sophisticated than closed ones. Closure is a distribution of knowledge and agency as well as an arrangement of final events.",
        "Vì vậy, chỉnh sửa có thể cải thiện cả hai kết thúc mà không tuyên bố hình thức nào luôn ưu việt. Nguồn A có thể giữ việc em đến nhưng thay sự chắc chắn của Mara bằng một trao đổi quan sát được để người đọc đánh giá giới hạn. Nguồn B có thể tăng sức cho cảnh trước, khiến việc chậu dịch rồi được chỉnh liên hệ rõ với thói quen Mara. Không bản sửa nào cần giải thích mọi cảm xúc. Phép kiểm tra phù hợp là hình thức phục vụ xung đột của truyện này không, chứ không phải kết thúc mở tinh tế hơn kết thúc đóng không. Khép lại là phân bổ hiểu biết và quyền hành động, đồng thời cũng là sắp xếp sự kiện cuối.",
        "因此，修改可以改善任一结尾，而无需宣布某种形式普遍更优。A可以保留弟弟到来，却用可观察的交流替换Mara的确定感，让读者判断其边界。B可以加强前面的一场戏，使花盆移动与扶正同Mara的习惯建立清晰联系。两种修改都不必解释所有情绪。合适的标准是形式是否服务于这个故事的冲突，而不是开放结尾是否比封闭结尾更高级。收束不仅是末尾事件的安排，也是知识与行动权的分配。",
      ],
      [
        "In discussing the two versions, the strongest reader does not simply choose a favourite and defend it with adjectives. She identifies what each ending resolves, what it leaves uncertain and whose interpretation it invites her to adopt. She can prefer restraint while acknowledging its risks, or prefer resolution while questioning an unearned emotional verdict. Such a reading keeps the story open to argument without making every interpretation equally defensible. The reader's freedom increases when she can show where the text supports her account and where her account must stop.",
        "Khi bàn hai bản, người đọc vững nhất không chỉ chọn bản thích rồi bảo vệ bằng tính từ. Cô xác định mỗi kết thúc giải quyết gì, để gì chưa chắc và mời mình theo diễn giải của ai. Cô có thể thích tiết chế nhưng nhận rủi ro, hoặc thích sự giải quyết nhưng chất vấn phán quyết cảm xúc chưa được tạo căn cứ. Cách đọc ấy giữ truyện mở cho tranh luận mà không coi mọi diễn giải đều bảo vệ được như nhau. Tự do của người đọc tăng khi cô chỉ ra văn bản hỗ trợ lời giải thích ở đâu và lời giải thích phải dừng ở đâu.",
        "讨论两版时，最有力的读者不只是选出偏好，再用形容词捍卫它。她会指出各结尾解决什么、留下什么不确定，以及邀请她采用谁的解释。她可以偏爱克制，同时承认风险；也可以偏爱解决，同时质疑未经铺垫的情感裁定。这样的阅读让故事开放于论辩，却不把每种解释都视为同样站得住。读者能展示文本在哪里支持自己的说法、说法在哪里必须停止时，阅读自由才更大。",
      ],
    ],
    explanation: [
      "Đọc kết thúc qua điều được biết, điều được suy và quyền hành động của nhân vật. Cách hiểu cần điểm tựa văn bản; kết thúc mở không tự tốt hơn kết thúc đóng.",
      "Read an ending through knowledge, inference and character agency. Interpretations need textual anchors; an open ending is not automatically better than a closed one.",
      "通过知识、推论与人物行动权阅读结尾。解释需要文本支点；开放结尾并不自动优于封闭结尾。",
    ],
    objectives: [
      [
        "So sánh việc khép sự kiện với việc khép cảm xúc, phân biệt góc nhìn nhân vật và căn cứ người đọc.",
        "Compare event closure with emotional closure, distinguishing a character's perspective from the reader's evidence.",
        "比较事件收束与情感收束，区分人物视角与读者证据。",
      ],
      [
        "Bảo vệ một cách đọc có giới hạn và đề xuất sửa cụ thể thay vì khen mơ hồ chung chung.",
        "Defend a bounded interpretation and propose a specific revision rather than praise ambiguity in general.",
        "论证有边界的解读，提出具体修改，而非笼统赞美歧义。",
      ],
    ],
    points: [
      {
        title: ["Ai biết điều đó?", "Who knows that?", "谁知道这一点？"],
        explanation: [
          "She knew có thể đặt chắc chắn trong góc nhìn nhân vật. Kiểm tra truyện có căn cứ ngoài nhận định ấy trước khi coi nó là sự thật chung.",
          "She knew can locate certainty in a character's perspective. Check for grounds beyond that judgement before treating it as shared fact.",
          "she knew可能把确信放在人物视角中。把它当作共同事实前，应寻找该判断之外的依据。",
        ],
        examples: [
          [
            "Mara's certainty may repeat the habit the story has already questioned.",
            "Sự chắc chắn của Mara có thể lặp thói quen truyện đã chất vấn.",
            "Mara的确信可能重演故事已质疑的习惯。",
          ],
          [
            "The arrival resolves a physical separation; it does not alone establish forgiveness.",
            "Việc đến giải quyết cách biệt thể chất; riêng nó không xác lập tha thứ.",
            "到来解决身体上的分离，却不能单独确立原谅。",
          ],
        ],
      },
      {
        title: ["Mơ hồ có điểm tựa", "Anchor ambiguity", "为歧义提供支点"],
        explanation: [
          "May echo nêu liên hệ diễn giải; certainly happened đòi chứng cứ sự kiện. Đừng biến một chi tiết bỏ ngỏ thành cốt truyện mới không có căn cứ.",
          "May echo proposes an interpretive connection; certainly happened requires event evidence. Do not turn an unresolved detail into an unsupported new plot.",
          "may echo提出解释联系，certainly happened要求事件证据。不要把未决细节变成无依据的新情节。",
        ],
        examples: [
          [
            "Straightening the pot may echo a desire to control disorder.",
            "Chỉnh chậu có thể vọng lại mong muốn kiểm soát lộn xộn.",
            "扶正花盆可能呼应控制混乱的愿望。",
          ],
          [
            "The moved pot suggests disturbance but does not identify who moved it.",
            "Chậu xê dịch gợi xáo động nhưng không xác định ai làm nó dịch.",
            "移动的花盆暗示扰动，却未指明是谁移动它。",
          ],
        ],
      },
    ],
    vocabulary: [
      [
        "closure",
        "sự khép lại xung đột hoặc câu chuyện",
        "the resolution or ending of a narrative conflict",
        "叙事冲突的解决或收束",
      ],
      [
        "focalisation",
        "việc kể qua điểm nhìn của một người",
        "the perspective through which narrative information is presented",
        "呈现叙事信息的视角",
      ],
      [
        "restitution",
        "việc trả lại thứ đã giữ hoặc lấy đi",
        "restoring something that was withheld or taken",
        "归还被扣留或取走之物",
      ],
      [
        "restraint",
        "sự tiết chế trong diễn đạt",
        "deliberate limitation of what is expressed or disclosed",
        "有意限制表达或披露的克制",
      ],
      [
        "equivocal",
        "cho phép hơn một cách hiểu",
        "open to more than one interpretation",
        "容许不止一种解释的",
      ],
      [
        "motif",
        "hình ảnh hoặc chi tiết lặp có ý nghĩa",
        "a recurring image or detail with thematic significance",
        "具有主题意义的反复意象或细节",
      ],
      [
        "agency",
        "quyền hoặc khả năng tự hành động",
        "the capacity to act or make consequential choices",
        "行动或作出重要选择的能力",
      ],
      [
        "arbitrary",
        "thiếu liên hệ hoặc căn cứ nhận ra được",
        "not grounded in an identifiable reason or pattern",
        "缺乏可辨理由或模式依据的",
      ],
      [
        "reconciliation",
        "việc hàn gắn quan hệ",
        "the restoration of a damaged relationship",
        "受损关系的修复",
      ],
      [
        "textual anchor",
        "chi tiết văn bản làm điểm tựa diễn giải",
        "a specific textual detail supporting an interpretation",
        "支持解释的具体文本细节",
      ],
      [
        "unearned",
        "chưa được truyện tạo căn cứ thuyết phục",
        "not sufficiently prepared or justified by the preceding narrative",
        "未获前文充分铺垫或支持的",
      ],
      [
        "narrative distance",
        "khoảng cách giữa lời kể và góc nhìn nhân vật",
        "the relationship between narration and a character's perspective",
        "叙述与人物视角之间的关系",
      ],
    ],
    questions: [
      [
        "Why should a reader question the emotional certainty in Source A?",
        [
          "Entering a garden is impossible in this story.",
          "The certainty belongs to Mara, whose assumptions have already been questioned.",
          "The text proves that the brother has destroyed the letters.",
        ],
        1,
        "She knew locates certainty in Mara's perspective; the passage asks for independent grounds before accepting forgiveness as established.",
      ],
      [
        "What does the moved pot in Source B establish?",
        [
          "A disturbance, without identifying its cause or proving use of the key.",
          "A definite refusal by the brother to enter the house.",
          "A complete reconciliation between the siblings.",
        ],
        0,
        "Movement is observed, but the cause and the brother's response remain unspecified.",
      ],
      [
        "Which distinction explains the editor's preference for Source B?",
        [
          "The brother's arrival is physically impossible.",
          "Closed endings can never be sophisticated.",
          "Restoring access is within Mara's control; forgiveness is not.",
        ],
        2,
        "The editor values separating an action Mara can take from an emotional response she cannot arrange.",
      ],
      [
        "Which interpretation has a textual anchor without adding an unsupported event?",
        [
          "Mara has secretly decided to destroy the letters.",
          "Straightening the pot may echo her controlling habits.",
          "The brother certainly moved the pot at midnight.",
        ],
        1,
        "The gesture can be connected to an established habit; the other options add events that the ending does not show.",
      ],
      [
        "What could strengthen Source B without explaining every emotion?",
        [
          "An earlier scene linking the pot and straightening gesture to Mara's habits.",
          "A statement that all possible readings are equally correct.",
          "Removing the letters' significance from the preceding story.",
        ],
        0,
        "Preparation gives the final images a recognisable relation to the conflict without eliminating all uncertainty.",
      ],
      [
        "What is the reading's main criterion for choosing an ending?",
        [
          "Whether it withholds the maximum possible information.",
          "Whether it gives every character complete happiness.",
          "Whether its form serves this story's conflict and distribution of knowledge.",
        ],
        2,
        "The passage rejects universal preference for open or closed endings and asks how form serves the particular conflict.",
      ],
    ],
    typing: [
      "Complete the sentence in the discussion of Source A: A character's certainty is not automatically ___.",
      "the reader's knowledge",
      "A character's certainty belongs to a perspective; the reader needs grounds before accepting it as established knowledge.",
    ],
    pronunciation: [
      [
        "The arrival resolves a separation, not necessarily a relationship.",
        "Nhấn SEPARATION và RELATIONSHIP; ngắt trước not necessarily, không đọc như kết luận tuyệt đối.",
        "Contrast SEPARATION with RELATIONSHIP and pause before not necessarily without making the limit sound absolute.",
        "对比重读SEPARATION与RELATIONSHIP，在not necessarily前停顿，不把限定读成绝对结论。",
      ],
      [
        "It may echo a habit; it does not establish an event.",
        "Nhấn MAY ECHO và ESTABLISH; giữ does not rõ khi chuyển từ diễn giải sang sự kiện.",
        "Contrast MAY ECHO with ESTABLISH and keep does not audible when moving from interpretation to event evidence.",
        "对比MAY ECHO与ESTABLISH，转向事件证据时清楚保留does not。",
      ],
    ],
    writing: {
      prompt: [
        "Viết bình luận 210–300 từ so sánh A/B: phân biệt điều giải quyết và điều chưa biết, bảo vệ một cách đọc có điểm tựa, đề xuất sửa cụ thể. Đừng coi kết thúc mở luôn tốt hơn.",
        "Write a 210–300-word commentary comparing A/B: distinguish resolution from uncertainty, defend an anchored interpretation and propose one specific revision. Do not assume open endings are always better.",
        "写210–300词评论比较A/B：区分解决与不确定性，论证有文本支点的解读，提出具体修改。不要假定开放结尾总是更好。",
      ],
      model:
        "Source A resolves the physical separation by bringing the brother into the garden and appears to resolve the emotional conflict through Mara's certainty that she has been forgiven. That certainty should be examined rather than simply adopted. The earlier story has already questioned her tendency to treat her intention as sufficient authority over another person's experience. Without independent grounds, the final sentence may repeat that tendency.\n\nSource B leaves the brother's response unreported. The moved pot establishes disturbance, but it does not identify its cause or prove that the invitation was accepted or rejected. This restraint usefully separates restoring access to the letters from receiving forgiveness. Mara can perform the first action; she cannot arrange the second outcome.\n\nI read the straightening gesture as a possible echo of her desire to restore order on her own terms. The action supports that connection, but it does not justify inventing a secret decision to destroy the letters. A quieter reading, in which she waits without demanding an answer, remains possible.\n\nI would strengthen Source B by preparing the pot and Mara's repeated straightening gestures in an earlier scene. That revision would connect the final image to the story's conflict without specifying the brother's response. Source A could also work if an observed exchange replaced the unearned emotional verdict. The relevant preference concerns this story's distribution of knowledge and agency, rather than a general belief that ambiguity is more sophisticated.",
      rubric: [
        [
          "Phân biệt sự kiện, góc nhìn Mara và kết luận tha thứ chưa đủ căn cứ.",
          "Distinguish events, Mara's perspective and a forgiveness conclusion lacking independent grounds.",
          "区分事件、Mara的视角与缺乏独立依据的原谅结论。",
        ],
        [
          "Gắn diễn giải với chi tiết, thừa nhận cách đọc khác và không bịa sự kiện.",
          "Anchor an interpretation in a detail, acknowledge another reading and avoid invented events.",
          "把解释建立在细节上，承认另一种解读，不编造事件。",
        ],
        [
          "Đề xuất sửa có chức năng đối với truyện, tránh khen mơ hồ hoặc hạnh phúc chung chung.",
          "Propose a revision with a function in this story rather than general praise of ambiguity or happiness.",
          "提出服务本故事的修改，而非笼统赞美歧义或幸福。",
        ],
      ],
    },
    speaking: {
      prompt: [
        "Chuẩn bị phản hồi biên tập 150–250 từ: chọn A hoặc B có điều kiện, giải thích một hình ảnh và một giới hạn cách đọc, rồi nêu sửa nhỏ giúp truyện.",
        "Prepare 150–250 words of editorial feedback: prefer A or B with qualifications, interpret one image and state a limit, then suggest a small helpful revision.",
        "准备150–250词编辑反馈：有条件地偏好A或B，解释一个意象并说明边界，再提出有帮助的小修改。",
      ],
      model:
        "I prefer the restraint of Source B for this story, although an open ending is not automatically a stronger ending. Mara can restore access to the letters, but she cannot decide that her brother has forgiven her. Leaving his response unreported keeps that distinction visible.\n\nThe straightened pot interests me because it may echo her habit of restoring order on her own terms. I would keep that as a possibility, rather than claim that it proves an unchanged desire to control him. The ending also permits a quieter reading: she may simply be waiting without demanding an answer.\n\nI suggest preparing the pot and the repeated gesture in an earlier scene. That would give the final image a clearer relation to the conflict without explaining every emotion.\n\nSource A could still work if an observed exchange replaced the statement of complete forgiveness. My concern is not that closure is unsophisticated. It is that the emotional verdict needs grounds beyond Mara's certainty, so the reader can distinguish what happened from what she wants it to mean.",
      rubric: [
        [
          "Nêu lựa chọn có lý do và điều kiện, không biến sở thích thành luật cho mọi truyện.",
          "Give a reasoned, qualified preference without making it a rule for every story.",
          "提出有理由和条件的偏好，不把它变成适用于所有故事的规则。",
        ],
        [
          "Phân biệt possible interpretation và established event bằng lời và nhấn giọng.",
          "Distinguish a possible interpretation from an established event through wording and stress.",
          "通过措辞与重音区分可能解释和已确立事件。",
        ],
        [
          "Đưa sửa nhỏ có mục đích rõ và giữ quyền diễn giải người đọc.",
          "Offer a small purposeful revision that preserves the reader's interpretive agency.",
          "提出目的明确的小修改，保留读者的解释权。",
        ],
      ],
    },
    review: [
      [
        "Nhớ lại: mỗi bản giải quyết điều gì và không chứng minh điều gì?",
        "Recall what each version resolves and what it does not establish.",
        "回忆每版解决什么、未能确立什么。",
      ],
      [
        "Nêu một cách đọc có điểm tựa rồi tự chỉ giới hạn; đề xuất cảnh chuẩn bị thay vì thêm kết luận.",
        "Give an anchored reading and its limit; propose preparation rather than an added verdict.",
        "提出有支点的解读及其边界，建议铺垫而非添加裁定。",
      ],
    ],
  },
  {
    title: [
      "Phản biện nguyên tắc, giữ phần đúng",
      "Challenging a principle without losing its strength",
      "质疑原则而保留其合理之处",
    ],
    paragraphs: [
      [
        "A fictional study hall has fewer quiet desks than people requesting them. Its committee proposes replacing informal bookings with a single online queue. The statements and responses below are original teaching simulations, not evidence about a real institution. The debate gives the reader a chance to examine an attractive principle rather than dismiss a weak opponent. A common procedure can limit favouritism and make decisions easier to explain. Yet a procedure's consistency does not by itself settle whether everyone has a comparable opportunity to use it or whether its priority rules deserve acceptance.",
        "Một phòng tự học hư cấu có ít bàn yên tĩnh hơn số người xin dùng. Ban điều hành đề xuất thay việc đặt chỗ không chính thức bằng một hàng đợi trực tuyến chung. Các phát biểu và phản hồi dưới đây là mô phỏng giảng dạy nguyên gốc, không phải chứng cứ về cơ sở có thật. Tranh luận cho người đọc cơ hội xem xét một nguyên tắc hấp dẫn thay vì gạt một đối thủ yếu. Quy trình chung có thể hạn chế ưu ái và giúp giải thích quyết định dễ hơn. Nhưng tính nhất quán của quy trình tự nó không quyết được ai cũng có cơ hội tương đương để dùng nó hay không, hoặc quy tắc ưu tiên có đáng được chấp nhận hay không.",
        "一个虚构的自习室，安静书桌少于申请使用的人数。委员会提议用统一的在线队列替代非正式预约。下面的陈述与回应是原创教学模拟，不是关于真实机构的证据。辩论让读者有机会检验一个有吸引力的原则，而非驳倒弱对手。共同程序能限制偏袒，也使决定更容易解释。但程序一致本身并不能决定每个人是否有相近机会使用它，或其优先规则是否值得接受。",
      ],
      [
        "Source A is the committee's proposal: 'A single digital queue is fair because every applicant meets the same deadline and receives the same published priority rules.' Its strongest argument is not that a website is inherently virtuous. It is that informal requests previously left applicants unable to see why someone else received a desk. A visible queue and published rules could constrain discretionary decisions. A counterargument that merely calls the proposal cold or bureaucratic fails to address that concern. To challenge the conclusion seriously, the critic must locate a gap between a defensible premise and the stronger claim made from it.",
        "Nguồn A là đề xuất của ban: 'Một hàng đợi số chung là công bằng vì mọi người xin chỗ chịu cùng hạn và được áp dụng cùng quy tắc ưu tiên công bố.' Lập luận mạnh nhất không phải website tự nó là tốt. Đó là các yêu cầu không chính thức trước đây khiến người xin không thấy vì sao người khác nhận được bàn. Hàng đợi nhìn được và quy tắc công bố có thể hạn chế quyết định tùy ý. Phản biện chỉ gọi đề xuất lạnh lùng hoặc quan liêu không trả lời lo ngại ấy. Muốn chất vấn kết luận nghiêm túc, người phản biện phải tìm khoảng trống giữa tiền đề có thể bảo vệ và phát biểu mạnh hơn rút từ nó.",
        "来源A是委员会的提案：‘统一数字队列是公平的，因为每位申请人遵守相同截止时间，并适用同样公布的优先规则。’其最强论点不是网站天生有德，而是此前非正式申请使申请者看不清别人为何获得书桌。可见队列与公布规则能够约束任意决定。仅称提案冷漠或官僚的反论证，没有回应这种顾虑。要认真质疑结论，批评者必须找出可辩护前提与从中推出的更强主张之间的缺口。",
      ],
      [
        "Source B, a volunteer's response, accepts the value of common rules but questions the route into the queue. Some applicants in this fictional setting lack reliable access to the booking page or need assistance completing the form. 'An identical doorway is not an equal opportunity to enter,' she writes. This is a challenge to an unstated assumption: that everyone can use the procedure on comparable terms. Her letter does not measure how many applicants face that difficulty. It therefore identifies a plausible access problem without proving its size, and it does not establish that every digital system necessarily excludes the same people.",
        "Nguồn B, phản hồi của tình nguyện viên, chấp nhận giá trị quy tắc chung nhưng chất vấn đường vào hàng đợi. Một số người xin trong bối cảnh hư cấu này không truy cập trang đặt chỗ ổn định hoặc cần giúp điền biểu mẫu. Cô viết: 'Cánh cửa giống hệt nhau không phải cơ hội bước vào ngang nhau.' Đây là chất vấn giả định không được nêu: ai cũng có thể dùng quy trình trên điều kiện tương đương. Thư của cô không đo bao nhiêu người gặp khó đó. Vì thế, nó chỉ ra vấn đề tiếp cận có cơ sở khả dĩ mà chưa chứng minh quy mô, cũng không xác lập mọi hệ thống số đều tất yếu loại cùng những người ấy.",
        "来源B是志愿者的回应，她接受共同规则的价值，却质疑进入队列的途径。在这个虚构情境中，一些申请者无法可靠访问预约页，或需要帮助填写表格。她写道：‘相同的门口不等于相等的进入机会。’这质疑了一个未明说的假设：所有人都能在相近条件下使用程序。她的信没有测量多少人面临这种困难，因此指出了合理可能的接入问题，却没有证明其规模，也没有确立所有数字系统必然排除同样的人。",
      ],
      [
        "A principled reply should retain both insights. It could keep one published allocation process while allowing staff to enter requests received by telephone or at a desk. Those requests would join the same queue rather than receive hidden priority. The revised procedure would need to specify when a request counts as received, how applicants can check their position and how inconsistent entries are corrected. These requirements introduce work and possible error; naming them is part of the argument, not an excuse to ignore access. The proposal should be judged against both its access benefit and its administrative cost.",
        "Một trả lời dựa trên nguyên tắc nên giữ cả hai nhận định. Có thể giữ một quy trình phân chỗ công bố, đồng thời cho nhân viên nhập yêu cầu nhận qua điện thoại hoặc tại quầy. Các yêu cầu đó vào cùng hàng đợi thay vì nhận ưu tiên ẩn. Quy trình sửa cần nói khi nào yêu cầu được coi là đã nhận, người xin kiểm tra vị trí ra sao và sửa mục nhập không nhất quán thế nào. Những yêu cầu ấy tạo công việc và khả năng sai sót; gọi tên chúng là một phần lập luận, không phải cớ bỏ qua tiếp cận. Cần đánh giá đề xuất theo cả lợi ích tiếp cận và chi phí quản trị.",
        "有原则的回应应保留两项见解。可以维持一套公布的分配程序，同时允许工作人员录入电话或柜台收到的申请。这些申请进入同一队列，而非获得隐藏优先。修订程序需要说明申请何时算收到、申请人如何查看位置，以及如何更正不一致的录入。这些要求带来工作与可能错误；说明它们是论证的一部分，不是忽略接入问题的借口。应同时依据接入收益与管理成本评价提案。",
      ],
      [
        "The committee raises a further objection: assisted entry might itself create favouritism if staff control the time recorded. This concern should not be dismissed as resistance to inclusion. It directly relates to the original reason for a common queue. A possible answer is a visible receipt record, a correction route and review of entries across channels. Such measures do not guarantee perfect fairness. They make a specific risk more observable and contestable. The reply is stronger when it shows how an objection has changed the design, rather than briefly acknowledging it and then repeating the original conclusion unchanged.",
        "Ban nêu phản đối thêm: hỗ trợ nhập có thể tự tạo ưu ái nếu nhân viên kiểm soát thời gian được ghi. Không nên gạt lo ngại này như chống hòa nhập. Nó liên quan trực tiếp đến lý do ban đầu để có hàng đợi chung. Một trả lời khả dĩ là bản ghi tiếp nhận nhìn được, đường sửa sai và xem lại mục nhập giữa các kênh. Các biện pháp ấy không bảo đảm công bằng hoàn hảo. Chúng làm một rủi ro cụ thể dễ quan sát và chất vấn hơn. Trả lời mạnh hơn khi cho thấy phản đối đã thay đổi thiết kế ra sao, thay vì chỉ thừa nhận ngắn rồi lặp kết luận cũ nguyên vẹn.",
        "委员会进一步反对说，如果工作人员控制记录时间，辅助录入本身也可能制造偏袒。不应把这个担忧当作反对包容而一笔带过，它直接关系到建立共同队列的原始理由。可能的回应是可见的接收记录、更正途径与跨渠道录入复审。这些措施不能保证完美公平，却让特定风险更可观察、更可质疑。回应若展示异议如何改变设计，比简短承认异议后原样重复最初结论更有力。",
      ],
      [
        "The language of the revised claim matters. 'The queue is fair' compresses access, rules and enforcement into a verdict. 'The queue can reduce discretionary allocation, provided that entry routes are accessible and records can be checked' identifies the mechanism and its conditions. This is not a retreat into saying that nothing can be decided. It is a narrower conclusion that gives readers something to evaluate. A remaining question concerns the priority rules themselves: applying an unjustified rule consistently would not justify it. The committee would need a separate argument for those rules rather than borrowing legitimacy from the queue's technical uniformity.",
        "Ngôn ngữ của phát biểu sửa quan trọng. 'Hàng đợi công bằng' nén tiếp cận, quy tắc và thực thi thành phán quyết. 'Hàng đợi có thể giảm phân chỗ tùy ý, với điều kiện đường vào dễ tiếp cận và bản ghi kiểm tra được' nêu cơ chế và điều kiện. Đây không phải rút về nói không thể quyết gì. Đó là kết luận hẹp hơn, cho người đọc thứ để đánh giá. Câu hỏi còn lại là chính quy tắc ưu tiên: áp dụng nhất quán quy tắc không được biện minh không làm nó được biện minh. Ban cần lập luận riêng cho quy tắc ấy, thay vì mượn tính chính đáng từ sự đồng nhất kỹ thuật của hàng đợi.",
        "修订主张的语言很重要。‘队列是公平的’把接入、规则和执行压成一个裁定。‘只要进入途径可用、记录可核查，队列就能减少任意分配’则指出机制及其条件。这不是退到什么都无法决定的立场，而是给读者可评价内容的更窄结论。仍有一个问题关乎优先规则本身：一致执行未经论证的规则，并不会使其获得正当性。委员会需要为规则另作论证，而不能向队列的技术一致性借取合法性。",
      ],
      [
        "The resulting counterargument neither defeats a caricature nor accepts the proposal unchanged. It states the strongest reason for common rules, identifies the assumption connecting those rules to fairness, and revises the procedure to address a serious objection. It also marks what remains unmeasured and unresolved. Readers can then disagree about the proposal's costs or its priority rules without losing the shared concern about accountable allocation. A productive challenge improves the terms on which a conclusion could be accepted, and makes clear what further evidence or reasoning would still be needed.",
        "Phản biện thành ra không đánh bại một hình nộm, cũng không chấp nhận đề xuất nguyên vẹn. Nó nêu lý do mạnh nhất cho quy tắc chung, chỉ giả định nối quy tắc với công bằng và sửa quy trình để đáp lại phản đối nghiêm túc. Nó cũng đánh dấu điều chưa đo và chưa giải quyết. Người đọc sau đó có thể bất đồng về chi phí hoặc quy tắc ưu tiên mà không mất lo ngại chung về phân chỗ có trách nhiệm giải trình. Chất vấn có ích cải thiện điều kiện để kết luận có thể được chấp nhận và làm rõ chứng cứ hoặc lý lẽ nào vẫn cần thêm.",
        "形成的反论证既没有打败一个稻草人，也没有原封接受提案。它说明共同规则的最强理由，指出把规则与公平相连的假设，并修改程序以回应严肃异议。它还标明哪些尚未测量、哪些仍未解决。读者于是可以争论成本或优先规则，而不丢掉对可问责分配的共同关切。有成效的质疑改善结论可被接受的条件，也说明还需要什么证据或推理。",
      ],
    ],
    explanation: [
      "Phản biện lập luận mạnh nhất, chỉ giả định còn thiếu và sửa kết luận theo cơ chế cùng điều kiện. Thừa nhận phản đối phải ảnh hưởng lập luận, không chỉ là câu trang trí.",
      "Challenge the strongest argument, locate a missing assumption and revise the conclusion around a mechanism and conditions. Acknowledging an objection should affect the argument, not decorate it.",
      "质疑最强论证，找出缺失假设，围绕机制与条件修改结论。承认异议应影响论证，而非只是装饰。",
    ],
    objectives: [
      [
        "Tái dựng lập luận đối phương công bằng, phân biệt tiền đề hợp lý với kết luận quá rộng.",
        "Reconstruct an opposing argument fairly, distinguishing a reasonable premise from an overbroad conclusion.",
        "公平重建对方论证，区分合理前提与过宽结论。",
      ],
      [
        "Đưa phản hồi giữ phần đúng, đáp lo ngại nghiêm túc và nêu điều còn cần chứng cứ hoặc lý do.",
        "Give a reply that retains valid insights, answers a serious concern and identifies remaining evidence or reasoning needs.",
        "提出保留合理见解、回应严肃顾虑并指出仍需证据或理由的答复。",
      ],
    ],
    points: [
      {
        title: [
          "Nhượng bộ có tác dụng",
          "Make concession do work",
          "让让步发挥作用",
        ],
        explanation: [
          "Although giữ điểm có giá trị trước khi chỉ giới hạn. Phải cho thấy giới hạn thay đổi kết luận hoặc thiết kế, thay vì chỉ viết I understand.",
          "Although retains a valuable point before locating a limitation. Show how the limitation changes the conclusion or design rather than merely writing I understand.",
          "although在指出局限前保留有价值的论点。应展示局限如何改变结论或设计，而不只是写I understand。",
        ],
        examples: [
          [
            "Although a common queue can limit favouritism, access to that queue must also be examined.",
            "Dù hàng đợi chung có thể hạn chế ưu ái, khả năng vào hàng đợi cũng phải được xem xét.",
            "虽然共同队列能限制偏袒，仍须检查进入队列的机会。",
          ],
          [
            "The access objection supports assisted entry, not an unrecorded exception to the rules.",
            "Phản đối về tiếp cận ủng hộ hỗ trợ nhập, không phải ngoại lệ không ghi nhận với quy tắc.",
            "接入异议支持辅助录入，而不是不作记录的规则例外。",
          ],
        ],
      },
      {
        title: [
          "Thu hẹp phán quyết thành cơ chế",
          "Narrow a verdict into a mechanism",
          "把裁定收窄为机制",
        ],
        explanation: [
          "Can reduce nêu lợi ích cơ chế có thể tạo; provided that nêu điều kiện. Đừng suy quy tắc đúng từ việc quy tắc được áp dụng đều.",
          "Can reduce states a benefit the mechanism may produce; provided that names conditions. Do not infer a rule's justification from uniform application.",
          "can reduce说明机制可能产生的收益，provided that说明条件。不要从统一执行推导规则的正当性。",
        ],
        examples: [
          [
            "The process can reduce discretionary allocation, provided that records are checkable.",
            "Quy trình có thể giảm phân chỗ tùy ý với điều kiện bản ghi kiểm tra được.",
            "只要记录可核查，程序就能减少任意分配。",
          ],
          [
            "A consistently applied rule still needs a reason that applicants can examine.",
            "Quy tắc được áp dụng nhất quán vẫn cần lý do người xin có thể xem xét.",
            "一致执行的规则仍需要申请者能审视的理由。",
          ],
        ],
      },
    ],
    vocabulary: [
      [
        "premise",
        "tiền đề làm cơ sở lập luận",
        "a statement on which an argument rests",
        "论证所依据的前提",
      ],
      [
        "counterargument",
        "lập luận chất vấn một kết luận",
        "an argument challenging another argument or conclusion",
        "质疑另一论证或结论的反论证",
      ],
      [
        "discretionary",
        "tùy vào quyết định cá nhân hơn là quy tắc cố định",
        "dependent on individual judgement rather than a fixed rule",
        "取决于个人判断而非固定规则的",
      ],
      [
        "favouritism",
        "sự ưu ái không có lý do công bằng",
        "unjustified preference for particular people",
        "对特定人员无正当理由的偏爱",
      ],
      [
        "uniformity",
        "tính đồng nhất của cách áp dụng",
        "consistency of form or application",
        "形式或执行的一致性",
      ],
      [
        "legitimacy",
        "tính có thể biện minh để được chấp nhận",
        "justification for authority or acceptance",
        "权威或接受的正当依据",
      ],
      [
        "caricature",
        "cách mô tả méo hoặc quá đơn giản",
        "a distorted or oversimplified representation",
        "扭曲或过度简化的描述",
      ],
      [
        "contestable",
        "có thể chất vấn và yêu cầu xem lại",
        "open to challenge or review",
        "可被质疑或复审的",
      ],
      [
        "allocation",
        "việc phân bổ nguồn có giới hạn",
        "the distribution of limited resources",
        "有限资源的分配",
      ],
      [
        "administrative cost",
        "chi phí công việc quản trị",
        "the effort or resources needed to manage a procedure",
        "管理程序所需的工作或资源成本",
      ],
      [
        "unstated assumption",
        "giả định chưa được nói ra",
        "a belief required by an argument but not explicitly expressed",
        "论证所需却未明确说出的假设",
      ],
      [
        "concession",
        "sự công nhận một điểm có giá trị của bên kia",
        "acknowledgement of a valid point in an opposing position",
        "承认对方立场中有效的论点",
      ],
    ],
    questions: [
      [
        "What is Source A's strongest reason for a common queue?",
        [
          "It can constrain favouritism through visible, published allocation rules.",
          "Digital systems are virtuous regardless of their rules.",
          "Every applicant necessarily has reliable access to the website.",
        ],
        0,
        "The strongest argument concerns accountable allocation, not an inherent virtue of technology or assumed universal access.",
      ],
      [
        "Which unstated assumption does Source B most directly challenge?",
        [
          "That the hall has fewer desks than requests.",
          "That applicants can enter the common procedure on comparable terms.",
          "That records should ever be visible to applicants.",
        ],
        1,
        "Source B accepts common rules but questions the comparable opportunity to use the route into the queue.",
      ],
      [
        "What limitation applies to Source B's access claim?",
        [
          "It proves every digital system excludes the same people.",
          "It establishes that staff assistance has no cost.",
          "It identifies a plausible problem without measuring its size.",
        ],
        2,
        "The letter describes a plausible access difficulty but supplies no measurement of how many applicants face it.",
      ],
      [
        "Which revision answers access concerns while retaining Source A's core benefit?",
        [
          "Assisted requests enter the same recorded queue under published rules.",
          "Staff give assisted requests hidden priority without records.",
          "The hall abandons all explanations for allocation decisions.",
        ],
        0,
        "Assisted entry into a common recorded process can address access without restoring opaque discretionary allocation.",
      ],
      [
        "Why should the staff-timestamp objection change the proposed design?",
        [
          "It proves that inclusion is impossible in principle.",
          "It identifies a risk to the original aim of limiting favouritism.",
          "It establishes that every assisted entry is dishonest.",
        ],
        1,
        "The objection concerns the same accountability aim as Source A, so receipt records and correction routes respond to it.",
      ],
      [
        "Which issue still needs a separate argument after access and records improve?",
        [
          "Whether applicants can repeat the word fair.",
          "Whether the procedure can be described in one sentence.",
          "Whether the published priority rules themselves are justified.",
        ],
        2,
        "Uniform application cannot supply the justification of a priority rule; that requires additional reasoning.",
      ],
    ],
    typing: [
      "Copy the four-word phrase in the revised conditional claim that starts with can and ends with allocation.",
      "can reduce discretionary allocation",
      "The bounded mechanism claim can reduce discretionary allocation is weaker and more checkable than the universal verdict the queue is fair.",
    ],
    pronunciation: [
      [
        "A common rule is valuable, but access to it must also be examined.",
        "Nhấn COMMON RULE rồi ACCESS; ngắt trước but để nhượng bộ không che mất phản biện.",
        "Stress COMMON RULE and then ACCESS; pause before but so the concession does not obscure the challenge.",
        "先重读COMMON RULE再重读ACCESS，在but前停顿，使让步不遮住质疑。",
      ],
      [
        "Consistency of application does not establish justification of the rule.",
        "Nhấn APPLICATION và JUSTIFICATION tương phản, đọc not rõ; chia câu thành hai nhóm ý.",
        "Contrast APPLICATION with JUSTIFICATION, retain not and deliver the sentence in two clear sense groups.",
        "对比重读APPLICATION与JUSTIFICATION，保留not，把句子分成两个清晰意群。",
      ],
    ],
    writing: {
      prompt: [
        "Viết phản biện 210–300 từ: trình bày A ở dạng mạnh nhất, chỉ giả định bị B chất vấn, đề xuất sửa và đáp phản đối về thời gian nhập. Nêu vấn đề quy tắc ưu tiên còn chưa được biện minh.",
        "Write a 210–300-word counterargument: present A at its strongest, locate the assumption B challenges, revise the proposal and answer the entry-time objection. State the unresolved justification of priority rules.",
        "写210–300词反论证：呈现A的最强版本，指出B质疑的假设，修改提案并回应录入时间异议。说明优先规则正当性仍未解决。",
      ],
      model:
        "Source A has a serious strength: a common queue with published rules can make allocation more visible and limit favouritism. A criticism that merely calls it bureaucratic would miss the problem it is trying to solve. However, consistency is not sufficient to establish the wider claim that the process is fair. That conclusion assumes applicants can enter the queue on comparable terms.\n\nSource B challenges this access assumption while retaining the value of common rules. Its examples identify a plausible difficulty, although the letter does not measure how many applicants face it. The response should therefore address the risk without claiming that all digital systems inevitably exclude people.\n\nI recommend keeping one allocation process and allowing staff to enter telephone and desk requests into it. These requests should receive the same published rules, not hidden priority. The committee's concern about staff-controlled timestamps is relevant: assisted entry could undermine the accountability the queue was intended to provide. A visible receipt record, a correction route and review across channels would make that risk easier to detect and challenge.\n\nThe revised claim should be conditional: the queue can reduce discretionary allocation if entry routes are accessible and records are checkable. Administrative work and possible error must remain part of the evaluation. Even with those improvements, the priority rules themselves need a separate justification. Uniform enforcement cannot make an unjustified rule acceptable, so the proposal remains open to further reasoning rather than receiving a blanket verdict of fairness.",
      rubric: [
        [
          "Giữ lập luận mạnh nhất của A, không dựng đối thủ yếu để phản bác.",
          "Retain A's strongest argument rather than constructing a weak opponent.",
          "保留A的最强论证，不构造弱对手来反驳。",
        ],
        [
          "Chỉ giả định tiếp cận, giới hạn chứng cứ B và thiết kế đáp lại phản đối cụ thể.",
          "Identify the access assumption, B's evidence limit and a design response to a specific objection.",
          "指出接入假设、B的证据局限与针对具体异议的设计回应。",
        ],
        [
          "Thu hẹp kết luận và giữ câu hỏi biện minh quy tắc, không hứa công bằng hoàn hảo.",
          "Narrow the conclusion and retain the rule-justification question without promising perfect fairness.",
          "收窄结论并保留规则正当性问题，不保证完美公平。",
        ],
      ],
    },
    speaking: {
      prompt: [
        "Chuẩn bị phản hồi tranh luận 150–250 từ: công nhận điểm mạnh A, trả lời bằng B có giới hạn và một sửa cụ thể, rồi nêu câu hỏi cần bàn tiếp.",
        "Prepare a 150–250-word debate reply: acknowledge A's strength, answer using B with its limitation and one concrete revision, then state a question for further discussion.",
        "准备150–250词辩论答复：承认A的优点，用有局限的B与一项具体修改回应，再提出后续讨论问题。",
      ],
      model:
        "I agree that a common queue can improve on informal decisions. Published rules and a visible position give applicants a reason they can examine, rather than asking them to trust an unexplained allocation. We should keep that strength.\n\nThe gap is the assumption that everyone can enter the process on comparable terms. Source B describes applicants who need another route or assistance. It does not tell us how many there are, so I would treat it as a serious access risk rather than a measured verdict on every digital system.\n\nA practical revision is to allow telephone and desk requests into the same recorded queue. They should receive the same rules, with a visible receipt record and a way to correct errors. That also answers the committee's concern that staff might control timestamps unfairly, although it introduces work we need to evaluate.\n\nFinally, common enforcement does not justify the priority rules themselves. Can we explain those rules to an applicant who loses a place? That remains a separate question, even if we improve entry and records.",
      rubric: [
        [
          "Nhượng bộ cụ thể trước phản biện, không dùng lời lịch sự rỗng.",
          "Make a specific concession before the challenge rather than an empty polite formula.",
          "在质疑前作具体让步，不用空洞礼貌公式。",
        ],
        [
          "Phân biệt rủi ro khả dĩ với quy mô đã đo; đọc rõ điều kiện kết luận.",
          "Distinguish a plausible risk from a measured scale and make the conclusion's conditions audible.",
          "区分合理风险与已测规模，清楚说出结论条件。",
        ],
        [
          "Nêu sửa đáp đúng phản đối và câu hỏi còn mở, giữ giọng tranh luận tôn trọng.",
          "Offer a revision that answers the objection and an open question in a respectful debating tone.",
          "以尊重的辩论语气提出回应异议的修改与开放问题。",
        ],
      ],
    },
    review: [
      [
        "Nhớ lại chuỗi: điểm mạnh A, giả định thiếu, phản đối B, sửa và vấn đề quy tắc còn mở.",
        "Recall the chain: A's strength, missing assumption, B's objection, revision and the open rule question.",
        "回忆链条：A的优点、缺失假设、B的异议、修改与未决规则问题。",
      ],
      [
        "Đổi một phán quyết công bằng thành phát biểu cơ chế có điều kiện và nói chứng cứ cần kiểm tra.",
        "Turn a fairness verdict into a conditional mechanism claim and name evidence to check.",
        "把公平裁定改成有条件的机制主张，并指出需核查的证据。",
      ],
    ],
  },
  {
    title: [
      "Ai sở hữu lời khuyến nghị?",
      "Who owns the recommendation?",
      "谁对建议负责？",
    ],
    paragraphs: [
      [
        "A fictional museum commissions a short report on opening its collection room for evening visits. The brief, draft and editing exchange below are original teaching simulations, not advice about a real organisation. The writer is paid to produce something useful within a limited commission, while the director intends to quote the conclusion in a public announcement. This creates a problem of scope and authorship: a report can answer a narrow question responsibly and still be misleading when its conclusion is presented as an unrestricted evaluation. The writer must decide which revisions improve communication and which change the claim she is prepared to own.",
        "Một bảo tàng hư cấu đặt viết báo cáo ngắn về việc mở phòng bộ sưu tập cho khách buổi tối. Đề bài, dự thảo và trao đổi biên tập dưới đây là mô phỏng giảng dạy nguyên gốc, không phải tư vấn cho tổ chức thật. Người viết được trả tiền để tạo sản phẩm hữu ích trong một nhiệm vụ giới hạn, còn giám đốc định trích kết luận vào thông báo công khai. Điều này tạo vấn đề về phạm vi và trách nhiệm tác giả: báo cáo có thể trả lời câu hỏi hẹp có trách nhiệm nhưng vẫn gây hiểu lầm nếu kết luận được trình bày như đánh giá không giới hạn. Người viết phải quyết định sửa đổi nào giúp giao tiếp và sửa đổi nào thay đổi phát biểu cô sẵn sàng chịu trách nhiệm.",
        "一个虚构博物馆委托撰写短报告，讨论晚上开放藏品室。下面的任务书、草稿与编辑交流是原创教学模拟，不是对真实机构的建议。作者获报酬，在有限委托内提供有用成果；馆长则打算在公开通知中引用结论。这产生范围与署名责任问题：报告可以负责任地回答狭窄问题，却在结论被呈现为无限制评估时仍然误导。作者必须判断，哪些修改改善沟通，哪些改变了她愿意负责的主张。",
      ],
      [
        "Source A is the agreed brief: 'Describe the access benefits of an evening pilot and provide one clear recommendation. Staffing costs are outside the agreed scope.' The exclusion does not establish that staffing is inexpensive, already available or irrelevant. It says that this report will not assess it. A useful response can identify possible access benefits and recommend a bounded test, but it cannot use the absence of cost analysis as evidence of overall feasibility. The public reader may not have seen the brief, so a scope boundary that exists only in the commissioning correspondence will not adequately qualify the published conclusion.",
        "Nguồn A là đề bài đã thống nhất: 'Mô tả lợi ích tiếp cận của thử nghiệm buổi tối và đưa một khuyến nghị rõ. Chi phí nhân sự nằm ngoài phạm vi đã đồng ý.' Việc loại trừ không xác lập nhân sự rẻ, đã có sẵn hay không liên quan. Nó nói báo cáo này sẽ không đánh giá nhân sự. Trả lời hữu ích có thể chỉ lợi ích tiếp cận khả dĩ và đề xuất phép thử có giới hạn, nhưng không thể dùng việc thiếu phân tích chi phí làm chứng cứ cho tính khả thi tổng thể. Người đọc công khai có thể chưa thấy đề bài, nên ranh giới phạm vi chỉ có trong thư đặt viết không đủ để giới hạn kết luận được công bố.",
        "来源A是已商定任务书：‘描述晚间试行的接入收益，并给出一项明确建议。人员成本不在商定范围内。’排除并不证明人员成本低廉、已经具备或不相关，只说明本报告不会评估它。有用的答复可以指出可能的接入收益并建议有限检验，但不能把缺少成本分析当作整体可行性的证据。公开读者可能没看过任务书，因此仅存在于委托往来中的范围边界，不足以限定已发表结论。",
      ],
      [
        "Source B is the writer's draft conclusion: 'An evening pilot could improve access for visitors unable to attend ordinary hours. I recommend a four-session trial, subject to confirmation of staffing and a review of displaced daytime work.' It gives a clear action and names conditions outside the report's assessment. The director proposes deleting the final qualification, explaining that the announcement needs confidence rather than hesitation. Yet 'I recommend a four-session trial' alone would no longer state the same recommendation. The deleted words identify dependencies; they are not merely a decorative expression of the writer's cautious personality.",
        "Nguồn B là kết luận dự thảo của người viết: 'Thử nghiệm buổi tối có thể cải thiện tiếp cận cho khách không đến được giờ thường lệ. Tôi khuyến nghị thử bốn buổi, với điều kiện xác nhận nhân sự và xem lại công việc ban ngày bị thay chỗ.' Câu này nêu hành động rõ và gọi tên điều kiện nằm ngoài phần báo cáo đánh giá. Giám đốc đề xuất xóa điều kiện cuối, giải thích thông báo cần sự tự tin thay vì do dự. Nhưng riêng câu 'Tôi khuyến nghị thử bốn buổi' sẽ không còn phát biểu cùng một khuyến nghị. Các từ bị xóa xác định yếu tố phụ thuộc; chúng không chỉ là trang trí thể hiện tính thận trọng của người viết.",
        "来源B是作者的结论草稿：‘晚间试行可能改善普通时段无法来访者的接入。我建议试行四次，条件是确认人员安排，并复审被挤占的白天工作。’它给出明确行动，也指出报告未评估的条件。馆长建议删除最后的限定，解释说通知需要信心而非迟疑。但单独的‘我建议试行四次’不再表达同一项建议。删去的词语指明依赖条件，并非仅仅装饰作者谨慎性格的表达。",
      ],
      [
        "Not every requested change threatens integrity. The director could ask the writer to replace a dense opening, explain an unfamiliar term or move a qualification nearer the recommendation. Those changes might make the boundary easier to understand. The useful distinction is therefore not between an untouched original and a corrupted revision. It is between revisions that preserve the proposition and revisions that alter its conditions, certainty or attribution. A writer who refuses every edit can be unhelpful; a writer who accepts every edit may allow a commissioned analysis to become an endorsement she did not actually give.",
        "Không phải yêu cầu sửa nào cũng đe dọa tính trung thực. Giám đốc có thể nhờ thay mở đầu khó đọc, giải thích thuật ngữ lạ hoặc đưa điều kiện gần khuyến nghị hơn. Những sửa ấy có thể giúp ranh giới dễ hiểu. Vì vậy, phân biệt hữu ích không phải giữa bản gốc bất động và bản sửa hỏng. Đó là giữa sửa giữ mệnh đề với sửa thay điều kiện, mức chắc chắn hoặc quy nguồn của nó. Người viết từ chối mọi sửa có thể không hữu ích; người chấp nhận mọi sửa có thể để phân tích đặt hàng thành lời tán thành mình chưa thực sự đưa.",
        "并非每项修改要求都威胁真实性。馆长可以请作者改写晦涩开头、解释陌生术语，或把限定移近建议。这些修改可能让边界更容易理解。因此有用的区分不是原文不动与修订腐败，而是修改保留命题，还是改变条件、确定程度或归属。拒绝一切编辑的作者可能无助于沟通；接受一切编辑的作者则可能让受委托分析变成自己并未给出的背书。",
      ],
      [
        "The writer offers a shorter public wording: 'Consider a four-session evening trial after staffing is confirmed; this report has not assessed staffing costs or displaced work.' She also asks to see the final attributed excerpt, rather than only the internal draft. That request creates a checkable point at which she can recognise the claim attached to her name. It does not transfer the museum's decision to her. The director remains responsible for deciding whether the unassessed conditions are met and whether to proceed. The report informs that decision without pretending to contain every argument needed to justify it.",
        "Người viết đưa câu công khai ngắn hơn: 'Cân nhắc thử bốn buổi tối sau khi nhân sự được xác nhận; báo cáo này chưa đánh giá chi phí nhân sự hoặc công việc bị thay chỗ.' Cô cũng xin xem đoạn trích cuối được ghi tên mình, thay vì chỉ dự thảo nội bộ. Yêu cầu tạo điểm kiểm tra nơi cô nhận ra phát biểu gắn với tên mình. Nó không chuyển quyết định bảo tàng sang cô. Giám đốc vẫn chịu trách nhiệm quyết điều kiện chưa đánh giá đã được đáp ứng không và có tiến hành không. Báo cáo cung cấp thông tin cho quyết định mà không giả vờ chứa mọi lập luận cần để biện minh.",
        "作者提供更短的公开措辞：‘确认人员安排后，可考虑四次晚间试行；本报告未评估人员成本或被挤占的工作。’她还请求查看最终署名摘录，而不只是内部草稿。这个要求创造了可核查节点，让她能认出与自己姓名相连的主张。它并不把博物馆的决定转移给她。馆长仍负责判断未评估条件是否满足，以及是否推进。报告为决定提供信息，而不假装包含使决定合理所需的一切论证。",
      ],
      [
        "A record of the agreed scope, substantive changes and final excerpt would help both parties distinguish disagreement about wording from disagreement about substance. Such a record should not be presented as a guarantee that a public reader can never misunderstand. Its purpose is narrower: to make the boundary, the accepted wording and responsibility for later changes visible. The writer can acknowledge the director's communication problem while declining to remove a material dependency. A constructive refusal explains what would be lost and supplies an alternative that meets the legitimate need for brevity.",
        "Bản ghi phạm vi thống nhất, thay đổi nội dung và đoạn trích cuối giúp hai bên phân biệt bất đồng câu chữ với bất đồng thực chất. Không nên trình bày bản ghi như bảo đảm người đọc công khai không bao giờ hiểu lầm. Mục đích hẹp hơn: làm rõ ranh giới, câu được chấp nhận và trách nhiệm về thay đổi sau đó. Người viết có thể thừa nhận khó khăn truyền thông của giám đốc mà từ chối bỏ yếu tố phụ thuộc quan trọng. Từ chối có tính xây dựng giải thích điều sẽ mất và đưa phương án đáp ứng nhu cầu ngắn gọn hợp lý.",
        "记录商定范围、实质修改与最终摘录，有助双方区分措辞分歧与实质分歧。不应把这种记录说成保证公开读者永不误解。目的更窄：让边界、接受的措辞及后续修改责任可见。作者可以承认馆长的传播难题，同时拒绝删掉重要依赖条件。建设性的拒绝会说明将失去什么，并提供满足合理简洁需求的替代方案。",
      ],
      [
        "Commissioned writing is therefore neither independent of its purpose nor reducible to pleasing its sponsor. The author works within a brief, but the brief does not entitle a quotation to say more than the analysis supports. Scope can be limited without being concealed; a recommendation can be clear without becoming unconditional. The final test is whether someone encountering the attributed claim can understand what was assessed, what remains unresolved and who must supply the next decision. That is a more useful form of confidence than the appearance of certainty produced by deleting its grounds and limits.",
        "Viết theo đặt hàng vì vậy không tách rời mục đích, cũng không chỉ là làm hài lòng bên đặt. Tác giả làm trong đề bài nhưng đề bài không cho phép trích dẫn nói quá điều phân tích hỗ trợ. Phạm vi có thể giới hạn mà không bị giấu; khuyến nghị có thể rõ mà không thành vô điều kiện. Phép kiểm tra cuối là người gặp phát biểu được ghi nguồn có hiểu đã đánh giá gì, điều gì còn chưa giải quyết và ai phải đưa quyết định tiếp không. Đó là dạng tự tin hữu ích hơn vẻ chắc chắn tạo ra bằng xóa căn cứ và giới hạn.",
        "受委托写作因此既不独立于目的，也不等于取悦委托方。作者在任务书内工作，但任务书不授权引文超出分析支持的内容。范围可以有限而不隐瞒，建议可以明确而不无条件。最终检验是，遇到署名主张的人能否理解评估了什么、什么仍未解决，以及谁须作下一决定。这比删掉依据与边界制造的确定表象更有用，也更值得信任。",
      ],
    ],
    explanation: [
      "Giữ phạm vi, điều kiện và trách nhiệm tác giả khi sửa văn bản đặt hàng. Phân biệt sửa giúp đọc dễ với sửa thay phát biểu được tác giả tán thành.",
      "Preserve scope, conditions and authorship responsibility when revising commissioned writing. Distinguish clearer expression from a change to the claim the writer endorses.",
      "修订受委托文本时保留范围、条件与署名责任。区分表达更清晰与改变作者认可的主张。",
    ],
    objectives: [
      [
        "Nhận diện cách trích kết luận làm mất giới hạn phạm vi hoặc yếu tố phụ thuộc.",
        "Identify how quoting a conclusion can remove a scope limit or material dependency.",
        "识别引用结论如何删去范围限制或重要依赖条件。",
      ],
      [
        "Viết từ chối có phương án thay thế, giữ ranh giới phân tích và thẩm quyền quyết định.",
        "Write a constructive refusal with an alternative that preserves analysis boundaries and decision authority.",
        "撰写附替代方案的建设性拒绝，保留分析边界与决定权限。",
      ],
    ],
    points: [
      {
        title: [
          "Không được đánh giá không có nghĩa không quan trọng",
          "Unassessed does not mean irrelevant",
          "未评估不等于不重要",
        ],
        explanation: [
          "Outside the agreed scope mô tả công việc đã làm, không phải kết luận rằng chi phí thấp. Đặt giới hạn nơi người đọc công khai nhìn được.",
          "Outside the agreed scope describes work performed, not a finding that costs are low. Put the limit where the public reader can see it.",
          "outside the agreed scope描述工作范围，不是成本低的发现。把边界放在公开读者可见之处。",
        ],
        examples: [
          [
            "The report describes access benefits but has not assessed staffing costs.",
            "Báo cáo mô tả lợi ích tiếp cận nhưng chưa đánh giá chi phí nhân sự.",
            "报告描述接入收益，却未评估人员成本。",
          ],
          [
            "The scope exclusion cannot establish overall feasibility.",
            "Việc loại khỏi phạm vi không xác lập tính khả thi tổng thể.",
            "排除在范围之外不能确立整体可行性。",
          ],
        ],
      },
      {
        title: [
          "Từ chối bằng phần nghĩa sẽ mất",
          "Explain what an edit would lose",
          "说明修改会丢失什么",
        ],
        explanation: [
          "I can shorten...provided that giữ hợp tác và điều kiện. Nói rõ xóa từ nào thay nội dung, rồi đưa câu ngắn hơn có cùng giới hạn.",
          "I can shorten...provided that keeps cooperation and a condition. Explain which deletion changes the substance, then offer shorter wording with the same limit.",
          "I can shorten...provided that同时保留合作与条件。说明删除如何改变实质，再给出保留同样边界的短句。",
        ],
        examples: [
          [
            "I can shorten the conclusion, provided that the staffing dependency remains explicit.",
            "Tôi có thể rút kết luận với điều kiện yếu tố phụ thuộc nhân sự còn được nêu rõ.",
            "我可以缩短结论，条件是人员依赖仍被明确说明。",
          ],
          [
            "Removing subject to would turn a conditional recommendation into an unconditional one.",
            "Xóa subject to sẽ biến khuyến nghị có điều kiện thành vô điều kiện.",
            "删掉subject to会把有条件建议变成无条件建议。",
          ],
        ],
      },
    ],
    vocabulary: [
      [
        "commission",
        "nhiệm vụ đặt người khác viết hoặc làm",
        "an assignment requested from another person",
        "委托他人完成的任务",
      ],
      [
        "scope",
        "phạm vi công việc hoặc phân tích",
        "the boundaries of an assignment or analysis",
        "任务或分析的范围",
      ],
      [
        "dependency",
        "điều kiện phải có để việc khác tiến hành",
        "a condition on which another action depends",
        "另一行动所依赖的条件",
      ],
      [
        "attributed",
        "được ghi là lời của một tác giả",
        "identified as belonging to a particular speaker or writer",
        "注明属于特定发言者或作者的",
      ],
      [
        "substantive",
        "làm thay đổi nội dung thực chất",
        "affecting the substance rather than merely the expression",
        "影响实质而非仅表达的",
      ],
      [
        "excerpt",
        "đoạn được trích khỏi văn bản dài hơn",
        "a passage selected from a longer text",
        "从较长文本选出的摘录",
      ],
      [
        "endorsement",
        "lời tán thành hoặc hỗ trợ được đưa ra",
        "an expression of approval or support",
        "赞同或支持的表达",
      ],
      [
        "feasibility",
        "khả năng thực hiện trong điều kiện có",
        "the practical possibility of carrying out a proposal",
        "实施提案的实际可能性",
      ],
      [
        "material",
        "quan trọng đối với ý nghĩa hoặc quyết định",
        "significant to the meaning or decision",
        "对意思或决定重要的",
      ],
      [
        "qualification",
        "điều kiện giới hạn phạm vi phát biểu",
        "a condition or limit on the scope of a claim",
        "限定主张范围的条件",
      ],
      [
        "displaced work",
        "công việc bị thay thế bởi việc mới",
        "existing work pushed aside by a new activity",
        "被新活动挤占的原有工作",
      ],
      [
        "integrity",
        "việc giữ phân tích và phát biểu trung thực",
        "faithfulness to the supported analysis and attributed claim",
        "忠实于有依据分析与署名主张的真实性",
      ],
    ],
    questions: [
      [
        "What does Source A's staffing-cost exclusion establish?",
        [
          "Staffing is already confirmed and inexpensive.",
          "The report does not assess staffing costs.",
          "Staffing cannot affect the evening pilot.",
        ],
        1,
        "Outside the agreed scope limits the assignment; it does not provide a finding about cost, availability or relevance.",
      ],
      [
        "Why is deleting the final qualification in Source B substantive?",
        [
          "It removes the dependencies that define the recommendation.",
          "It changes the number of proposed trial sessions to six.",
          "It proves that the writer has no recommendation.",
        ],
        0,
        "The conditions are part of the recommendation's meaning, not merely an expression of a cautious personality.",
      ],
      [
        "Which requested edit could improve communication without changing the claim?",
        [
          "Removing every unassessed condition from the public announcement.",
          "Presenting the report as a complete feasibility study.",
          "Moving the scope limit nearer the recommendation.",
        ],
        2,
        "A nearby qualification can make the same boundary clearer; the other options erase or expand the analysis's scope.",
      ],
      [
        "Why should the writer see the final attributed excerpt?",
        [
          "To take over the director's institutional decision.",
          "To check the wording that will be attached to her name.",
          "To guarantee that no reader can ever misunderstand it.",
        ],
        1,
        "Reviewing the final excerpt checks the attributed claim; it does not transfer authority or eliminate all possible misunderstanding.",
      ],
      [
        "Who must decide whether the unassessed conditions are met?",
        [
          "The director, informed but not replaced by the report.",
          "The writer automatically, because she drafted a conclusion.",
          "No one, because excluded conditions are irrelevant.",
        ],
        0,
        "The director retains decision responsibility and must consider conditions the commissioned report did not assess.",
      ],
      [
        "Which response best addresses the legitimate need for brevity?",
        [
          "Refuse every edit because revisions always corrupt a report.",
          "Accept deletion because confidence requires no conditions.",
          "Offer shorter wording that preserves the staffing dependency and scope limit.",
        ],
        2,
        "A constructive refusal names the material loss and offers a concise alternative preserving the recommendation's meaning.",
      ],
    ],
    typing: [
      "Copy the four-word phrase in Source A that limits what the report assesses.",
      "outside the agreed scope",
      "Outside the agreed scope states a boundary on the work; it is not evidence that the excluded issue is unimportant.",
    ],
    pronunciation: [
      [
        "I can shorten the conclusion, provided that the condition stays explicit.",
        "Ngắt trước provided that, nhấn SHORTEN và CONDITION; thể hiện hợp tác mà không làm mờ giới hạn.",
        "Pause before provided that and stress SHORTEN and CONDITION to show cooperation without blurring the limit.",
        "在provided that前停顿，重读SHORTEN与CONDITION，显示合作而不模糊边界。",
      ],
      [
        "The report has not assessed staffing costs; it has not found them irrelevant.",
        "Giữ hai not rõ; nhấn ASSESSED và IRRELEVANT tương phản, không đọc thành cùng một ý.",
        "Keep both occurrences of not audible and contrast ASSESSED with IRRELEVANT rather than merging the statements.",
        "清楚保留两个not，对比ASSESSED与IRRELEVANT，不把两句混成一意。",
      ],
    ],
    writing: {
      prompt: [
        "Viết email 210–300 từ cho giám đốc: giải thích A/B, từ chối sửa làm mất điều kiện, đưa câu công khai ngắn hơn và bước kiểm tra quy nguồn. Giữ rõ trách nhiệm quyết định của bảo tàng.",
        "Write a 210–300-word email to the director: explain A/B, decline an edit that removes a condition, offer shorter public wording and an attribution check. Preserve the museum's decision responsibility.",
        "给馆长写210–300词邮件：解释A/B，拒绝删除条件的修改，提供较短公开措辞与署名核查，保留博物馆的决定责任。",
      ],
      model:
        "Thank you for explaining the announcement's need for brevity. I agree that the report should give readers a clear recommendation rather than leave them searching through qualifications. However, the proposed deletion would change the recommendation rather than simply shorten its expression.\n\nSource A excludes staffing costs from the agreed assessment. That boundary does not establish that staffing is inexpensive or already available. Source B therefore recommends a four-session trial subject to staffing confirmation and review of displaced daytime work. Removing those dependencies would present an unconditional endorsement that the analysis does not support.\n\nI suggest this public wording: 'Consider a four-session evening trial after staffing is confirmed; this report has not assessed staffing costs or displaced work.' This is shorter while retaining the distinction between potential access benefits and overall feasibility. If the announcement needs a still shorter version, I can discuss alternatives that preserve the same material limit.\n\nPlease send the final attributed excerpt before publication so I can check the statement attached to my name. We should also retain the agreed scope and any substantive revisions with the final wording. That record will help distinguish edits I accepted from later changes.\n\nThe museum remains responsible for deciding whether the unassessed conditions are met and whether to proceed. My report can inform that decision within its scope, but it cannot replace the additional assessment. I hope this alternative meets the communication need without expanding the claim beyond the work commissioned.",
      rubric: [
        [
          "Giải thích loại khỏi phạm vi không có nghĩa đã đáp ứng; giữ điều kiện B.",
          "Explain that exclusion from scope does not mean a condition is met; retain B's dependency.",
          "说明排除在范围外不等于条件已满足，保留B的依赖条件。",
        ],
        [
          "Từ chối một sửa cụ thể, đưa phương án ngắn hơn giữ cùng ý.",
          "Decline a specific substantive edit and offer shorter wording preserving the claim.",
          "拒绝一项具体实质修改，提供保留主张的短句。",
        ],
        [
          "Nêu kiểm tra đoạn trích cuối và thẩm quyền giám đốc, không hứa hết hiểu lầm.",
          "Specify a final-excerpt check and the director's authority without promising to eliminate misunderstanding.",
          "明确最终摘录核查与馆长权限，不保证消灭误解。",
        ],
      ],
    },
    speaking: {
      prompt: [
        "Chuẩn bị phản hồi 150–250 từ tại cuộc họp biên tập: thừa nhận nhu cầu rõ/ngắn, giải thích vì sao bỏ điều kiện thay ý và đề xuất kiểm tra trước công bố.",
        "Prepare a 150–250-word editorial-meeting reply: acknowledge clarity and brevity, explain why removing a condition changes meaning and propose a prepublication check.",
        "准备150–250词编辑会议回应：承认清晰与简洁需求，解释删除条件为何改变意思，提出发表前核查。",
      ],
      model:
        "I understand that the announcement needs a clear, memorable recommendation. I can simplify the wording and put the main action first. The difficulty is that deleting the staffing qualification would change what I am recommending.\n\nThe brief asked me to examine access benefits and excluded staffing costs. It did not establish that those costs are low or that staff are already available. My conclusion therefore supports a four-session trial only after staffing is confirmed and displaced work is reviewed.\n\nA shorter version could say: 'Consider a four-session evening trial after staffing is confirmed; this report has not assessed staffing costs or displaced work.' That still leaves the director responsible for the additional assessment and the decision to proceed.\n\nBefore publication, I would like to check the final excerpt attached to my name. We can keep the agreed scope and accepted changes with that wording. This will not guarantee that every reader interprets it perfectly, but it makes the supported claim and its boundary visible. I am happy to work on expression while retaining that material dependency.",
      rubric: [
        [
          "Nói rõ chưa đánh giá khác với đã xác nhận, không chuyển trách nhiệm quyết định.",
          "Make unassessed distinct from confirmed and do not transfer decision responsibility.",
          "清楚区分未评估与已确认，不转移决定责任。",
        ],
        [
          "Dùng giọng hợp tác, nhấn điều kiện và nêu phương án sửa thực tế.",
          "Use a cooperative tone, stress the condition and offer a practical wording alternative.",
          "用合作语气，强调条件，提出实际措辞替代方案。",
        ],
        [
          "Kết thúc bằng bước kiểm tra quy nguồn cụ thể, không chỉ tuyên bố tính trung thực.",
          "End with a specific attribution check rather than an abstract declaration of integrity.",
          "以具体署名核查结束，而非抽象宣称真实性。",
        ],
      ],
    },
    review: [
      [
        "Nhớ phạm vi A và điều kiện B; giải thích một sửa phong cách và một sửa nội dung.",
        "Recall A's scope and B's condition; explain one expression edit and one substantive edit.",
        "回忆A的范围与B的条件，解释一项表达修改和一项实质修改。",
      ],
      [
        "Viết một câu từ chối giữ hợp tác, rồi đưa phiên bản ngắn mà không xóa giới hạn.",
        "Write a cooperative refusal, then offer a shorter version without erasing the limit.",
        "写出合作式拒绝，再给出不抹去边界的短版。",
      ],
    ],
  },
  {
    title: [
      "Một quyết định có thể xem lại",
      "A decision that can be revisited",
      "能够重新审视的决定",
    ],
    paragraphs: [
      [
        "A fictional learning hub has six staff-hours available for evening activities each week. It currently offers four one-hour quiet-study sessions and one one-hour introductory workshop. A quiet session needs one member of staff; a workshop needs two. The documents and figures below are original teaching simulations, not a description of a real learning provider. The committee must decide whether to add a workshop within the same staffing allowance. Its task is to make a provisional decision that can be explained to different learners, while retaining both the resource limit and the possibility that later evidence will justify a different arrangement.",
        "Một trung tâm học tập hư cấu có sáu giờ-nhân sự dành cho hoạt động buổi tối mỗi tuần. Hiện trung tâm mở bốn buổi tự học yên tĩnh, mỗi buổi một giờ, và một hội thảo nhập môn một giờ. Buổi yên tĩnh cần một nhân viên; hội thảo cần hai. Tài liệu và số liệu dưới đây là mô phỏng giảng dạy nguyên gốc, không mô tả nhà cung cấp học tập thật. Ban điều hành phải quyết có thêm hội thảo trong cùng mức nhân lực không. Nhiệm vụ là đưa quyết định tạm thời giải thích được cho học viên khác nhau, giữ cả giới hạn nguồn lực lẫn khả năng chứng cứ sau này biện minh cho sắp xếp khác.",
        "一个虚构学习中心每周有六个人员工时用于晚间活动，目前提供四次一小时安静自习及一次一小时入门工作坊。安静场次需要一名工作人员，工作坊需要两名。下面的文件与数字是原创教学模拟，不描述真实学习机构。委员会必须决定，能否在同一人员额度内增加工作坊。任务是作出能向不同学员解释的暂定决定，同时保留资源上限，以及后续证据支持另一安排的可能。",
      ],
      [
        "Source A is a proposed public announcement: 'An additional introductory workshop will expand evening access without reducing quiet study.' Its strongest concern is legitimate: newcomers may need guided entry rather than simply a room in which to work. The existing workshop has twelve seats, and both of the last two sessions were full. Those observations identify use of the current offer. They do not establish the number of different learners reached, because the same person could attend twice, or the demand for a second weekly workshop. The announcement joins an access goal to an outcome it has not yet demonstrated.",
        "Nguồn A là thông báo công khai đề xuất: 'Một hội thảo nhập môn bổ sung sẽ mở rộng tiếp cận buổi tối mà không giảm tự học yên tĩnh.' Mối quan tâm mạnh nhất của nó hợp lý: người mới có thể cần được hướng dẫn vào học, thay vì chỉ một phòng để làm việc. Hội thảo hiện có mười hai chỗ, và cả hai buổi gần nhất đều đầy. Quan sát ấy xác định việc sử dụng dịch vụ hiện có. Nó không xác lập số học viên khác nhau được tiếp cận, vì cùng người có thể dự hai lần, hoặc nhu cầu cho hội thảo thứ hai mỗi tuần. Thông báo nối mục tiêu tiếp cận với kết quả chưa chứng minh.",
        "来源A是拟议公开通知：‘增加一次入门工作坊将扩大晚间接入，而不减少安静自习。’它最有力的关切合理：新学员可能需要有引导的进入，而不只是一个可以工作的房间。现有工作坊有十二席，最近两场都坐满。这些观察说明现有服务被使用，却不能确立覆盖了多少不同学员，因为同一人可能参加两次，也不能确立每周第二场的需求。通知把接入目标与尚未证明的结果连在一起。",
      ],
      [
        "Source B is the coordinator's staffing note. The current arrangement uses all six staff-hours: four for quiet study and two for the workshop. Keeping four quiet sessions and adding a second workshop would require eight, not six. Two quiet sessions and two workshops would remain within the allowance. The note also records an average of ten visits to each quiet session in the last two weeks. Visits are not unique people, and two weeks do not establish every learner's future need. Nevertheless, replacing two quiet sessions creates an identifiable loss of provision that the public announcement currently denies.",
        "Nguồn B là ghi chú nhân lực của điều phối viên. Sắp xếp hiện tại dùng đủ sáu giờ-nhân sự: bốn cho tự học yên tĩnh và hai cho hội thảo. Giữ bốn buổi yên tĩnh, thêm hội thảo thứ hai sẽ cần tám, không phải sáu. Hai buổi yên tĩnh cùng hai hội thảo vẫn trong mức cho phép. Ghi chú cũng ghi trung bình mười lượt đến mỗi buổi yên tĩnh trong hai tuần gần nhất. Lượt đến không phải người khác nhau, và hai tuần không xác lập mọi nhu cầu tương lai của học viên. Tuy vậy, thay hai buổi yên tĩnh tạo mất mát dịch vụ xác định được mà thông báo công khai đang phủ nhận.",
        "来源B是协调员的人员说明。现有安排用完六个人员工时：安静自习四个，工作坊两个。保留四次安静场次并增加第二次工作坊，需要八个而非六个。两次安静场次加两次工作坊仍在额度内。说明还记录，最近两周每次安静场次平均有十次到访。到访不是不同的人，两周也不能确立每位学员的未来需求。不过，替换两次安静场次会造成可识别的服务损失，而公开通知目前否认了这种损失。",
      ],
      [
        "The alternatives therefore need to be stated on comparable terms. Retaining the current timetable protects four quiet sessions and one workshop; changing it provides two quiet sessions and two workshops. Both use six staff-hours. Neither option automatically maximises access, because access can refer to different people, purposes and barriers. A defence of change must acknowledge displaced study time. A defence of retention must address the possibility that guided entry is insufficient. Framing the choice as generosity against indifference would misrepresent both positions and hide the distributional question the committee actually needs to answer.",
        "Vì vậy, cần nêu phương án trên cùng cơ sở so sánh. Giữ lịch bảo vệ bốn buổi yên tĩnh và một hội thảo; đổi lịch cung cấp hai buổi yên tĩnh và hai hội thảo. Cả hai dùng sáu giờ-nhân sự. Không phương án nào tự tối đa hóa tiếp cận, vì tiếp cận có thể chỉ người, mục đích và trở ngại khác nhau. Bảo vệ thay đổi phải thừa nhận thời gian tự học bị thay chỗ. Bảo vệ giữ nguyên phải đáp khả năng hướng dẫn nhập môn chưa đủ. Đóng khung lựa chọn thành hào phóng đối lập thờ ơ sẽ xuyên tạc cả hai lập trường và giấu câu hỏi phân phối ban thực sự cần trả lời.",
        "因此，应在可比条件下列出选项。保留当前课表，保护四次安静场次和一次工作坊；改动则提供两次安静场次和两次工作坊。两者都用六个人员工时。任一选项都不自动最大化接入，因为接入可能涉及不同的人、目的和障碍。支持改动必须承认被挤占的自习时间；支持保留则须回应入门引导可能不足的问题。把选择框成慷慨对冷漠，会歪曲两方立场，并掩盖委员会真正须回答的分配问题。",
      ],
      [
        "One member proposes a four-week test of the changed timetable, with a dated review and a published account of the displaced sessions. The committee would record attendance, requests that could not be accommodated and feedback from learners using both forms of provision. It should distinguish repeat visits from the number of different learners where its records allow, and state the limit where they do not. A review threshold must also identify which benefit or harm would justify continuing, restoring or modifying the timetable. Collecting numbers without specifying what decision they inform would give the experiment an appearance of accountability without a usable route to revision.",
        "Một thành viên đề xuất thử lịch đổi trong bốn tuần, có ngày xem lại và bản công khai về các buổi bị thay chỗ. Ban sẽ ghi mức tham dự, yêu cầu không phục vụ được và phản hồi từ học viên dùng cả hai dạng dịch vụ. Cần phân biệt lượt lặp với số học viên khác nhau khi hồ sơ cho phép và nói giới hạn khi không cho phép. Ngưỡng xem lại cũng phải xác định lợi ích hoặc tổn hại nào biện minh cho tiếp tục, khôi phục hoặc chỉnh lịch. Thu con số mà không chỉ quyết định chúng phục vụ sẽ tạo vẻ trách nhiệm giải trình cho thử nghiệm mà không có đường sửa dùng được.",
        "一位成员提议试行改后课表四周，设定复审日期，并公布被替换场次的说明。委员会将记录出席、无法容纳的请求，以及两种服务使用者的反馈。在记录允许时，应区分重复到访与不同学员数量；不允许时须说明局限。复审标准还必须指出，何种收益或损害支持继续、恢复或调整课表。收集数字却不说明它们支持哪个决定，只会让实验看似可问责，而没有可用的修改路径。",
      ],
      [
        "The revised announcement would describe a trial, not a guaranteed improvement for everyone. It would state that quiet sessions fall from four to two during the test and that the result will be reviewed before continuation. Some learners may oppose this decision even after its reasons are clear. Their objection should remain part of the record rather than be rewritten as agreement once they submit feedback. A transparent procedure does not make every outcome equally acceptable, but it lets participants identify the claim, the authority behind it and the evidence that could change it.",
        "Thông báo sửa sẽ mô tả thử nghiệm, không phải cải thiện bảo đảm cho mọi người. Nó nêu buổi yên tĩnh giảm từ bốn xuống hai trong phép thử và kết quả được xem lại trước khi tiếp tục. Một số học viên có thể phản đối ngay cả khi lý do rõ. Phản đối nên ở lại trong hồ sơ thay vì bị viết thành đồng ý khi họ gửi phản hồi. Quy trình minh bạch không khiến mọi kết quả được chấp nhận ngang nhau, nhưng cho người tham gia xác định phát biểu, thẩm quyền đứng sau và chứng cứ có thể thay đổi nó.",
        "修订通知将描述试行，而非保证人人改善。它会说明试行期间安静场次从四次降至两次，继续前将复审结果。即使理由清楚，一些学员仍可能反对这个决定。他们的异议应保留在记录中，不能因提交反馈就被改写成同意。透明程序不会让每种结果都同样可接受，却能让参与者识别主张、背后的权限，以及可改变它的证据。",
      ],
      [
        "A responsible conclusion can choose a bounded test or retain the present arrangement, provided it gives a coherent reason and addresses the strongest competing concern. Decisiveness does not require pretending that limited evidence settles every value. The conclusion should connect the chosen action to its resource calculation, acknowledge who may lose provision, and specify a revision route. In this capstone, the strongest recommendation is one whose reader can reconstruct both its justification and its limits. It remains a decision rather than a list of possibilities, while leaving the next decision open to what the test actually reveals.",
        "Kết luận có trách nhiệm có thể chọn phép thử giới hạn hoặc giữ hiện tại, miễn có lý do nhất quán và đáp lo ngại cạnh tranh mạnh nhất. Dứt khoát không đòi giả vờ chứng cứ ít quyết được mọi giá trị. Kết luận nên nối hành động chọn với phép tính nguồn lực, thừa nhận ai có thể mất dịch vụ và nêu đường xem lại. Trong bài tổng hợp này, khuyến nghị mạnh nhất là khuyến nghị để người đọc dựng lại cả biện minh và giới hạn. Nó vẫn là quyết định thay vì danh sách khả năng, đồng thời để quyết định tiếp theo mở với điều phép thử thực sự cho thấy.",
        "负责任的结论可以选择有限试验或保留现有安排，只要给出连贯理由并回应最强竞争关切。果断不要求假装有限证据解决所有价值。结论应把选定行动与资源计算相连，承认谁可能失去服务，并说明修改路径。在这个综合单元中，最强建议能让读者重建其理由与边界。它仍是决定，而不是可能性清单，同时让下一决定向试验实际揭示的情况开放。",
      ],
    ],
    explanation: [
      "Tổng hợp mục tiêu, giới hạn nhân lực, chứng cứ và quyền quyết định. Chọn một phương án có lý do, nói rõ đánh đổi và đường xem lại thay vì hứa mọi bên đều được lợi.",
      "Synthesize aims, staffing limits, evidence and decision authority. Choose a reasoned option, state its trade-off and specify revision rather than promise benefits for every party.",
      "综合目标、人员上限、证据与决策权限。选择有理由的方案，明确取舍和修改路径，而非保证各方都受益。",
    ],
    objectives: [
      [
        "Đối chiếu A/B và so sánh phương án trên cùng đơn vị nguồn lực, không nhầm lượt với người.",
        "Reconcile A/B and compare options using the same resource unit without confusing visits with people.",
        "核对A/B，用同一资源单位比较选项，不混淆到访与人数。",
      ],
      [
        "Viết và trình bày khuyến nghị giữ đánh đổi, bảo lưu, điều kiện tiếp tục và cách sửa quyết định.",
        "Write and present a recommendation retaining trade-offs, reservations, continuation conditions and a revision route.",
        "撰写并陈述保留取舍、异议、继续条件与修改路径的建议。",
      ],
    ],
    points: [
      {
        title: [
          "So sánh trên cùng cơ sở",
          "Compare like with like",
          "在相同基础上比较",
        ],
        explanation: [
          "Staff-hours đếm giờ của từng nhân viên, không chỉ giờ phòng mở. Phân biệt hai nhóm lợi ích và đơn vị visits/learners trước khi kết luận phương án tốt hơn.",
          "Staff-hours count each worker's time, not merely room opening hours. Distinguish benefit groups and visits from learners before claiming one option is better.",
          "人员工时计算每位人员的时间，不只是房间开放时数。在称方案更好前，区分受益群体与到访、学员单位。",
        ],
        examples: [
          [
            "Four quiet sessions and one workshop use six staff-hours; four quiet sessions and two workshops need eight.",
            "Bốn buổi yên tĩnh và một hội thảo dùng sáu giờ-nhân sự; bốn buổi yên tĩnh và hai hội thảo cần tám.",
            "四次安静场次加一次工作坊用六个人员工时；四次安静场次加两次工作坊需要八个。",
          ],
          [
            "Twenty-four workshop attendances do not establish twenty-four different learners.",
            "Hai mươi bốn lượt dự hội thảo không xác lập hai mươi bốn học viên khác nhau.",
            "二十四次工作坊出席不能确立二十四名不同学员。",
          ],
        ],
      },
      {
        title: [
          "Dứt khoát nhưng có đường sửa",
          "Decide with a revision route",
          "作决定并保留修改路径",
        ],
        explanation: [
          "I recommend...for four weeks nêu hành động; subject to review giới hạn tiếp tục. Nêu chứng cứ ảnh hưởng quyết định gì, và giữ phản đối như phản đối.",
          "I recommend...for four weeks gives an action; subject to review limits continuation. Name what decision the evidence will inform and retain dissent as dissent.",
          "I recommend...for four weeks给出行动，subject to review限制继续。说明证据将支持什么决定，并保留异议本身。",
        ],
        examples: [
          [
            "I recommend the changed timetable for four weeks, with review before any continuation.",
            "Tôi khuyến nghị lịch đổi trong bốn tuần, xem lại trước mọi tiếp tục.",
            "我建议改后课表试行四周，任何继续前都须复审。",
          ],
          [
            "Participation in feedback does not establish endorsement of the decision.",
            "Tham gia phản hồi không xác lập tán thành quyết định.",
            "参与反馈不能确立对决定的赞同。",
          ],
        ],
      },
    ],
    vocabulary: [
      [
        "staff-hour",
        "một giờ làm việc của một nhân viên",
        "one hour of work by one staff member",
        "一名工作人员工作一小时的工时",
      ],
      [
        "trade-off",
        "việc đạt lợi ích bằng chấp nhận mất lợi ích khác",
        "a benefit gained at the expense of another benefit",
        "取得一种收益而牺牲另一种收益的取舍",
      ],
      [
        "provision",
        "dịch vụ hoặc cơ hội được cung cấp",
        "a service or opportunity made available",
        "提供的服务或机会",
      ],
      [
        "displaced",
        "bị thay chỗ bởi phương án mới",
        "pushed aside by a new arrangement",
        "被新安排挤占的",
      ],
      [
        "distributional",
        "liên quan ai nhận lợi ích hoặc chịu mất mát",
        "concerning who receives benefits or bears losses",
        "涉及谁获益或承担损失的",
      ],
      [
        "attendance",
        "lượt tham gia có ghi nhận",
        "recorded presence at an activity",
        "在活动中有记录的出席",
      ],
      [
        "coherent",
        "có các phần lý do nối nhất quán",
        "having reasons or parts that fit together consistently",
        "理由或部分相互一致的",
      ],
      [
        "provisional",
        "tạm thời và có thể được xem lại",
        "temporary and subject to reconsideration",
        "暂时且可重新审视的",
      ],
      [
        "threshold",
        "mức điều kiện dùng để quyết định bước tiếp",
        "a specified point or condition informing a decision",
        "用于决定的明确界点或条件",
      ],
      [
        "accommodate",
        "đáp ứng hoặc cung cấp chỗ cho yêu cầu",
        "provide for a request or need",
        "容纳或满足请求需求",
      ],
      [
        "retention",
        "việc giữ sắp xếp hiện có",
        "keeping an existing arrangement",
        "保留现有安排",
      ],
      [
        "revision route",
        "cách thức rõ để thay đổi quyết định",
        "an explicit process for changing a decision",
        "修改决定的明确程序",
      ],
    ],
    questions: [
      [
        "Why can Source A's no-reduction promise not be met within the stated allowance?",
        [
          "A workshop needs no staff at all.",
          "Quiet-study visits count as extra staff-hours.",
          "Four quiet sessions plus two workshops require eight staff-hours.",
        ],
        2,
        "Four one-staff sessions use four hours and two two-staff workshops use four more, exceeding the six-hour allowance.",
      ],
      [
        "What do two full twelve-seat workshops establish?",
        [
          "Twenty-four attendances, without necessarily twenty-four different learners.",
          "Demand for any number of future workshops.",
          "That nobody needs quiet study.",
        ],
        0,
        "The same person may attend twice; observed attendance does not by itself establish unique reach or future demand.",
      ],
      [
        "Which comparison keeps the resource unit consistent?",
        [
          "Four quiet sessions plus two workshops and any unlimited staffing.",
          "Four quiet plus one workshop versus two quiet plus two workshops, both using six staff-hours.",
          "Six opening hours always meaning six staff-hours.",
        ],
        1,
        "Both feasible options use six staff-hours, while workshops and quiet sessions need different staffing.",
      ],
      [
        "What must a defence of the changed timetable acknowledge?",
        [
          "No learner could reasonably oppose it.",
          "The existing timetable has no value.",
          "Two quiet sessions are displaced during the test.",
        ],
        2,
        "The change reduces quiet sessions from four to two; recognising this loss is necessary for an accurate public explanation.",
      ],
      [
        "Which review plan provides a usable route to revision?",
        [
          "Link attendance, unmet requests and feedback to a decision about continuation, restoration or modification.",
          "Collect numbers indefinitely without a review date or decision purpose.",
          "Treat everyone who submits feedback as endorsing the trial.",
        ],
        0,
        "Accountability needs evidence connected to a dated decision; feedback participation does not erase dissent.",
      ],
      [
        "What makes the capstone recommendation decisive but revisable?",
        [
          "It promises that every learner will benefit equally.",
          "It chooses a reasoned bounded action and states the evidence and authority for reviewing it.",
          "It avoids choosing any action until every uncertainty disappears.",
        ],
        1,
        "A bounded choice can be decisive while preserving resource limits, competing concerns and a route for a later decision.",
      ],
    ],
    typing: [
      "Copy the four-word promise in Source A that conflicts with the staffing calculation.",
      "without reducing quiet study",
      "Without reducing quiet study promises no loss of quiet provision, but the additional workshop requires two staff-hours beyond the current allowance.",
    ],
    pronunciation: [
      [
        "The change adds a workshop and removes two quiet sessions.",
        "Nhấn ADDS và REMOVES ngang nhau, không làm nhỏ tiếng phần mất mát.",
        "Give ADDS and REMOVES comparable stress rather than making the loss less audible.",
        "给ADDS与REMOVES相近重音，不把损失部分读得更轻。",
      ],
      [
        "I recommend a trial, with review before continuation.",
        "Nhấn TRIAL và REVIEW, ngắt nhẹ trước with; tránh đọc continuation như đã được đồng ý.",
        "Stress TRIAL and REVIEW, pause lightly before with and do not make continuation sound already authorised.",
        "重读TRIAL与REVIEW，在with前轻停，不把continuation读成已经获准。",
      ],
    ],
    writing: {
      prompt: [
        "Viết bản khuyến nghị 210–300 từ cho ban: đối chiếu A/B, tính cùng đơn vị, chọn giữ hoặc thử lịch đổi, đáp lo ngại mạnh nhất bên kia và nêu thông báo cùng đường xem lại.",
        "Write a 210–300-word committee recommendation: reconcile A/B, calculate in the same unit, choose retention or a changed-timetable trial, answer the strongest opposing concern and specify public wording and review.",
        "给委员会写210–300词建议：核对A/B，按同一单位计算，选择保留或试行改后课表，回应最强反对关切，说明公开措辞与复审。",
      ],
      model:
        "I recommend a four-week trial of two quiet-study sessions and two introductory workshops, followed by a recorded review before continuation. This is a bounded choice to investigate guided access, not a finding that every learner will benefit.\n\nSource A identifies a legitimate concern: newcomers may need more than an opportunity for quiet study. Two full workshops show use of the existing offer, but twenty-four attendances do not establish twenty-four different learners or demand for a second weekly workshop. Source B supplies the resource constraint. Four quiet sessions and one workshop already use six staff-hours; keeping four quiet sessions with two workshops would require eight. The changed option remains within six but displaces two quiet sessions.\n\nThat loss is the strongest objection to the trial. Quiet sessions have recorded use and support a different purpose. The public announcement must therefore state the reduction from four to two, rather than promise change without reduced quiet study. Learners who oppose the decision should retain their reservation even if they provide feedback.\n\nThe review should consider attendance, requests that cannot be accommodated and feedback from both groups. It should distinguish repeat visits from different learners where possible and disclose record limits. Before starting, the committee should specify what benefit or harm would justify continuation, restoration or modification. The permission expires after four weeks unless a fresh decision is recorded. This makes the experiment actionable while preserving a route to change the conclusion if the observed trade-off is unacceptable.",
      rubric: [
        [
          "Tính đúng sáu/tám giờ-nhân sự, phân biệt lượt dự với học viên và giữ giới hạn nguồn.",
          "Calculate six/eight staff-hours correctly, distinguish attendance from learners and retain evidence limits.",
          "正确计算六与八个人员工时，区分出席与学员，保留证据局限。",
        ],
        [
          "Chọn phương án có lý do, đáp lợi ích cạnh tranh và nói rõ mất mát dịch vụ.",
          "Choose a reasoned option, answer the competing benefit and state displaced provision.",
          "选择有理由的方案，回应竞争收益，明确被挤占服务。",
        ],
        [
          "Đưa câu công khai trung thực, ngày xem lại, tiêu chí và thẩm quyền quyết định tiếp.",
          "Specify accurate public wording, a review point, criteria and authority for the next decision.",
          "明确真实公开措辞、复审节点、标准与下一决定权限。",
        ],
      ],
    },
    speaking: {
      prompt: [
        "Chuẩn bị trình bày 150–250 từ cho học viên: nêu quyết định và phép tính, giữ lợi ích cùng mất mát, mời phản hồi mà không coi là tán thành và giải thích cách xem lại.",
        "Prepare a 150–250-word learner-facing presentation: state the decision and calculation, retain benefit and loss, invite feedback without treating it as endorsement and explain review.",
        "准备150–250词面向学员的陈述：说明决定与计算，保留收益及损失，邀请反馈而不把它当作赞同，解释复审。",
      ],
      model:
        "We propose testing two quiet sessions and two introductory workshops each week for four weeks. The purpose is to investigate whether more guided entry helps learners who need it, rather than promise that everyone will gain from the change.\n\nThe staffing allowance is six hours. Each quiet session uses one staff-hour and each workshop uses two. The proposed timetable therefore fits, but keeping four quiet sessions as well as two workshops would need eight. During the test, quiet sessions will fall from four to two. That is a real loss of provision, and the announcement should say so.\n\nWe will review attendance, requests we cannot accommodate and feedback from people using both activities. Full workshops do not automatically tell us how many different learners benefit, so we will explain any limits in the records.\n\nPlease tell us how the change affects your study. Giving feedback does not mean you support the decision; your objection can remain in the record. At the end of four weeks, continuation requires a fresh decision. We should be ready to restore or modify the timetable if the benefit does not justify the displaced study time.",
      rubric: [
        [
          "Đọc đơn vị và phép tính rõ, không chỉ nói số buổi phòng mở.",
          "Make the unit and calculation clear rather than merely counting room-opening sessions.",
          "清楚说明单位与计算，不只是数房间开放场次。",
        ],
        [
          "Nhấn lợi ích và mất mát cân bằng, giữ lời mời phản hồi tôn trọng bảo lưu.",
          "Stress benefit and loss comparably and invite feedback while respecting reservations.",
          "平衡强调收益与损失，邀请反馈时尊重保留意见。",
        ],
        [
          "Nêu thời hạn và cách sửa thật, không hứa mọi người sẽ đồng ý sau thử.",
          "Give an expiry and a real revision route without promising eventual agreement from everyone.",
          "说明到期与实际修改路径，不保证试行后人人同意。",
        ],
      ],
    },
    review: [
      [
        "Không nhìn bài: tính hai phương án và kể một giới hạn nguồn, một mất mát, một điều kiện xem lại.",
        "Without looking: calculate both options and recall one evidence limit, one loss and one review condition.",
        "不看原文，计算两个方案，并回忆一个证据局限、一项损失与一个复审条件。",
      ],
      [
        "Tự phản biện lựa chọn của mình ở dạng mạnh nhất, rồi sửa một câu khuyến nghị để giữ điều kiện.",
        "Challenge your own choice at its strongest, then revise one recommendation sentence to retain its condition.",
        "用最强方式质疑自己的选择，再修改一句建议以保留条件。",
      ],
    ],
  },
];
export const course: Course = {
  id: "en-c2",
  language: "en",
  level: "C2",
  lessonCount: 12,
  script: "Latin",
  title: {
    vi: "Tiếng Anh C2: diễn đạt tinh tế",
    en: "English C2: nuanced communication",
    zh: "英语C2：精细表达",
  },
  description: {
    vi: "Mười hai bài sắc thái ngôn ngữ, hàm ý ẩn dụ, tu từ học thuật và biên tập văn bản chuyên sâu.",
    en: "Twelve original units in nuanced register, implicit inference, rhetorical precision and editorial synthesis.",
    zh: "十二个原创单元，聚焦细腻语域、隐含推理、修辞精准度与深度文本编校。",
  },
};
export const lessons: ContentLesson[] = definitions.map((definition, index) => {
  const id = `en-c2-${String(index + 1).padStart(2, "0")}`;
  const text = definition.paragraphs.map(([en]) => en).join("\n\n");
  return {
    id,
    courseId: course.id,
    title: localize(definition.title),
    skill: "reading",
    level: 6,
    minutes: 45,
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
      band: "C2",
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
        minLength: kind === "writing" ? 210 : 150,
        maxLength: kind === "writing" ? 300 : 250,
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
