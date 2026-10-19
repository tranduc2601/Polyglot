import { choice as c, typing as t, point as p } from "../en-a1.js";
import {
  buildEnglishCandidate,
  type EnglishCandidate,
} from "./english-candidate.js";

const rubric: [string, string, string][] = [
  [
    "Phân biệt lời trích, giọng kể, lập trường và suy luận bằng chi tiết văn bản.",
    "Distinguish quotation, voice, stance and inference through textual detail.",
    "以文本细节区分引语、声音、立场与推断。",
  ],
  [
    "Giữ đúng phần mơ hồ và mức chắc chắn, xét cách hiểu khác có căn cứ.",
    "Preserve relevant ambiguity and certainty while considering supported alternatives.",
    "保留相关含混与确定度，考虑有依据的其他解读。",
  ],
  [
    "Tổ chức đáp án tinh tế theo người đọc, không phóng ý hay bịa động cơ.",
    "Organize a nuanced response for the audience without enlarging claims or inventing motives.",
    "面向受众组织细致回应，不扩大主张或编造动机。",
  ],
];
const drafts: EnglishCandidate[] = [
  {
    title: [
      "Giọng khen và khoảng cách trong bài phê bình",
      "Praise and distance in a fictional review",
      "虚构评论中的赞语与距离",
    ],
    text: `The following review and response are original fictional teaching texts. A small local museum has reopened with an exhibition about welcome and belonging. Its publicity calls the building a place for everyone. The reviewer, Rowan, attends the opening and writes about the relation between that assurance and the visit itself. Readers need to distinguish the review's evaluative voice from both the museum's publicity and claims about the private intentions of its staff.

Rowan describes the entrance as offering an admirably democratic view of the same flight of stairs. Inside, a sign invites visitors to take their time, although the only seats belong to a ticketed talk that begins later. The exhibition has, Rowan writes, a generous collection of places where a bench might eventually be imagined. The objects are beautifully lit, and a recording of two former residents is called genuinely moving. In the final line, the museum is praised for having made belonging a question visitors cannot avoid, even when some of them would rather have somewhere to sit.

Read literally and in isolation, democratic, generous and praised could suggest straightforward approval. Their local surroundings complicate that reading. Everyone seeing the same stairs does not establish that everyone can use them equally. Places where a bench might be imagined do not provide an actual rest. The repeated gap between an expansive assurance and a narrower practical provision creates distance from the institution's self-description. The humour makes the criticism memorable, but the text supplies its grounds rather than asking readers to infer disapproval from a smile alone.

A volunteer's response adds context. The museum has reopened in stages, and portable seating is expected next month. Staff made substantial efforts to produce the recordings, including additional opportunities for contributors to hear their edited words. The volunteer worries that readers may overlook this work. Yet the response does not say that seating was available on opening day, nor does a future delivery alter what a visitor encountered then. The review and response can therefore be accurate about different parts of the situation without cancelling each other out.

An attentive interpretation should also retain Rowan's specific praise. The beautiful lighting and moving recording need not become sarcastic merely because other sentences are ironic. A writer can value the exhibition and challenge the adequacy of its public welcome. Conversely, the volunteer's explanation is not evidence that Rowan secretly intended to attack individual staff, and a reader cannot settle that motive from the review. The defensible inference concerns the stance taken in the words: sympathy for parts of the work, combined with resistance to a promise the visit does not fully support.

The review's tone also depends on a reader able to recognize the publicity it echoes. Someone encountering an extracted sentence may hear ordinary approval. That difference in reception concerns the context a reader has, not evidence that one reader lacks intelligence or that the words have no reasonably constrained meaning.

In an editorial discussion, one reader proposes replacing the review with a direct complaint so nobody misses the criticism. Another wants to quote only the praise in the museum newsletter. Each change would remove a consequential relation. The direct complaint could preserve the access issue but lose the particular contrast through which Rowan tests the publicity. Isolated praise would make the critic seem to endorse the very assurance being questioned. A careful summary should describe that tension, attach each evaluation to its object and leave unsupported claims about temperament or hidden hostility outside the account.`,
    vi: "Bài phê bình và đáp lại sau là văn bản học giả định nguyên tác. Bảo tàng nhỏ mở lại với triển lãm về đón chào và thuộc về, quảng bá là nơi cho mọi người. Rowan đến khai mạc, viết về lời hứa và trải nghiệm; người đọc cần tách giọng đánh giá với quảng bá và ý định riêng của nhân viên. Rowan gọi cửa vào cho tầm nhìn dân chủ đáng khen về cùng cầu thang; bên trong biển mời thong thả nhưng ghế thuộc buổi nói chuyện có vé sau đó. Tác giả bảo có bộ sưu tập hào phóng nơi người ta có thể tưởng tượng ghế sẽ xuất hiện. Vật trưng bày chiếu sáng đẹp, ghi âm hai cư dân cũ thật xúc động. Câu cuối khen bảo tàng khiến người ta không tránh được câu hỏi thuộc về, dù có người chỉ muốn ngồi. Đọc riêng các từ dân chủ, hào phóng, khen có thể tưởng tán thành, nhưng ngữ cảnh thay đổi: cùng nhìn cầu thang chưa là cùng dùng được, chỗ tưởng ghế không cho nghỉ. Khoảng cách giữa bảo đảm rộng và cung cấp hẹp tạo xa cách với tự mô tả; hài hước giúp nhớ nhưng văn bản có căn cứ chứ không chỉ gợi nụ cười. Tình nguyện viên bổ sung bảo tàng mở từng giai đoạn, ghế di động dự kiến tháng sau; nhân viên tốn công làm bản ghi, tạo thêm cơ hội cho người góp nghe lời đã biên tập, lo người đọc bỏ công ấy. Song đáp lại không nói khai mạc có ghế, giao sau không đổi trải nghiệm hôm đó; hai bài có thể đúng ở phần khác nhau. Cần giữ lời khen cụ thể: chiếu sáng đẹp và ghi âm xúc động không tự thành châm biếm vì câu khác mỉa. Người viết có thể quý triển lãm và chất vấn chào đón. Giải thích tình nguyện không chứng minh Rowan muốn công kích cá nhân, văn bản không chốt động cơ. Suy luận bảo vệ được là lập trường trong lời: thông cảm phần công việc và chống lời hứa trải nghiệm chưa đủ đáp. Giọng bài còn tùy người đọc nhận ra quảng bá được nhắc lại; đọc câu tách riêng có thể nghe như khen thường. Khác tiếp nhận là do bối cảnh người đọc có, không chứng minh ai kém thông minh hay từ ngữ không có nghĩa được giới hạn hợp lý. Thảo luận biên tập có người muốn thay bằng khiếu nại trực tiếp, người khác chỉ trích lời khen vào bản tin. Cả hai bỏ quan hệ quan trọng: khiếu nại giữ tiếp cận nhưng mất cách đối chiếu quảng bá, trích khen riêng làm như tán thành chính bảo đảm bị hỏi. Tóm tắt nên giữ căng thẳng, nối từng đánh giá với đối tượng, không bịa tính nết hay thù địch ẩn.",
    zh: "以下评论与回应为原创虚构教学文本。小型地方博物馆重开，以欢迎和归属为主题，宣传称人人都能来的地方。评论者罗文比较这一保证与实际参观，读者需区分评价声音、馆方宣传及员工私人意图。罗文称入口让人平等欣赏同一段楼梯，内部标牌邀人慢慢看，唯一座位却属于稍后收费讲座；展览慷慨收藏了可想象未来长椅的位置。展品照明漂亮，两位旧居民录音被称真切动人，结尾赞博物馆使归属成为无法回避问题，即便有人只想坐。孤立看民主、慷慨、赞扬似认可，语境却改变：同看楼梯不等于同样可用，想象座位不供休息。宏大保证与有限供给反复错位，构成对机构自述的距离，幽默可记但批评有文本依据。志愿者回应分阶段开放，便携椅预计下月到，员工为录音付出，还增加贡献者听取编辑后话语的机会，担忧付出被忽略。但这未说开幕当天有座位，未来交付不改当天经历，双方可分别准确而非相互抵消。还应保留具体赞美，灯光漂亮、录音动人不因其他句讽刺就全变反话；可以珍视展览又质疑欢迎承诺。志愿者解释不证明罗文暗意攻击个人，评论也不足判动机，可支持的是语言立场：同情部分工作，同时抗拒参观未充分实现的承诺。语调也依赖读者识别其回声般引用的宣传，孤立句可能被听成普通称赞。接收差异关乎读者所具语境，不证明谁不聪明，也不证明词语没有合理受限的含义。编辑讨论中有人想改成直接投诉，另有人只摘赞语进馆刊，两者都损重要关系：投诉可保留可及问题却失去测试宣传的具体对照，孤立赞语会让评论者看似认可正被质疑的保证。谨慎摘要须描述张力、把每项评价接到对象，并不加入无据性格或暗藏敌意判断。",
    objectives: [
      [
        "Suy giọng mỉa từ quan hệ lời và ngữ cảnh, không từ nhãn tính cách.",
        "Infer ironic distance from words in context rather than personality labels.",
        "从词语与语境关系推断反讽距离，不贴性格标签。",
      ],
      [
        "Giữ phần khen thật và giới hạn suy động cơ khi tóm tắt phê bình.",
        "Preserve genuine praise and limits on motive inference in a review summary.",
        "摘要评论时保留真赞美与动机推断界限。",
      ],
    ],
    points: [
      p(
        [
          "Đối tượng của lời đánh giá",
          "The object of evaluation",
          "评价指向的对象",
        ],
        [
          "Lời khen chiếu sáng và bản ghi hướng vào tác phẩm cụ thể; mỉa hướng vào khoảng cách lời hứa chào đón với điều kiện. Không gom toàn văn vào một thái độ duy nhất.",
          "Praise of lighting and recordings concerns specific work; irony targets the gap in the welcome claim. Do not reduce the whole text to one undifferentiated attitude.",
          "灯光录音之赞指具体工作，反讽指欢迎承诺的落差，不把全篇缩成一种无差别态度。",
        ],
        [
          [
            "The recording is valued, while the publicity is questioned.",
            "Bản ghi được quý, quảng bá bị chất vấn.",
            "录音被珍视，宣传受质疑。",
          ],
          [
            "An ironic sentence does not make every neighbouring sentence ironic.",
            "Một câu mỉa không làm mọi câu bên cạnh đều mỉa.",
            "一句反讽不使邻句全为反讽。",
          ],
        ],
      ),
      p(
        [
          "Từ vựng và phần thiếu",
          "Lexical praise and absent provision",
          "赞语与缺失供给",
        ],
        [
          "Generous gắn với chỗ chỉ có thể tưởng ghế: chính khoảng trống làm từ khen đổi lực. Nêu chi tiết này thay vì chỉ khẳng định giọng mỉa rõ ràng.",
          "Generous modifies places where a bench can only be imagined: absent provision changes the praise's force. Cite that relation rather than merely announcing obvious sarcasm.",
          "Generous修饰只能想象长椅的位置，供给缺失改变赞语力量，应指出关系而非只说显然讽刺。",
        ],
        [
          [
            "Imagined benches do not provide an actual rest.",
            "Ghế tưởng tượng không cho nghỉ thực.",
            "想象长椅不提供实际休息。",
          ],
          [
            "The contrast supplies a textual basis for the ironic reading.",
            "Tương phản cho căn cứ văn bản của cách đọc mỉa.",
            "对照为反讽解读提供文本依据。",
          ],
        ],
      ),
      p(
        [
          "Lập trường không là tâm lý riêng",
          "Stance is not private psychology",
          "立场不等于私人心理",
        ],
        [
          "Có thể nói tác giả giữ khoảng cách với lời hứa; không tự nói ghét nhân viên. Đáp lại bổ sung kế hoạch sau này không xóa trải nghiệm ngày mở.",
          "One can identify distance from a claim without asserting hatred of staff. Later plans in a response do not erase the opening-day experience.",
          "可识别对主张的距离，不断言憎恨员工；回应中的未来计划不抹开幕经历。",
        ],
        [
          [
            "The words support criticism of an assurance, not a proven personal motive.",
            "Lời hỗ trợ phê lời bảo đảm, không chứng minh động cơ cá nhân.",
            "文字支持批评保证，不证明个人动机。",
          ],
          [
            "The response adds context without disproving the visit's account.",
            "Đáp lại thêm bối cảnh mà không bác trải nghiệm.",
            "回应补语境，不推翻参观叙述。",
          ],
        ],
      ),
    ],
    vocabulary: [
      [
        "ironic distance",
        "khoảng cách mỉa",
        "a gap between surface wording and evaluative force",
        "反讽距离",
      ],
      [
        "stance",
        "lập trường trong lời",
        "the position a text takes toward its object",
        "立场",
      ],
      [
        "qualified praise",
        "khen có giới hạn",
        "approval restricted to particular features",
        "有限赞许",
      ],
      ["assurance", "lời bảo đảm", "a claim inviting confidence", "保证"],
      [
        "provision",
        "điều thực cung cấp",
        "what is actually made available",
        "供给",
      ],
      [
        "juxtaposition",
        "đặt cạnh tạo nghĩa",
        "placing details together to expose a relation",
        "并置",
      ],
      [
        "endorsement",
        "sự tán thành",
        "expressed approval of a claim or action",
        "认可",
      ],
      ["temperament", "tính nết", "a person's habitual disposition", "性情"],
      [
        "hostility",
        "sự thù địch",
        "antagonism toward a person or group",
        "敌意",
      ],
      [
        "detach",
        "tách khỏi ngữ cảnh",
        "separate wording from its relation to other detail",
        "脱离",
      ],
      [
        "consequential",
        "có ảnh hưởng đáng kể",
        "important to the meaning or effect",
        "有实质影响的",
      ],
      [
        "evaluative",
        "mang đánh giá",
        "expressing a judgment of value or adequacy",
        "评价性的",
      ],
    ],
    questions: [
      c(
        "What chiefly produces distance in the entrance description?",
        [
          "Equal views of stairs are treated as if they established equal access",
          "A factual claim that the building has no entrance",
          "An explicit insult against each volunteer",
          "A report of a completed seating delivery",
        ],
        0,
        "The inflated democratic praise is tested by what the stairs actually permit.",
      ),
      c(
        "Which evaluation need not be ironic?",
        [
          "The recording is genuinely moving",
          "Imagined benches provide generous rest",
          "The stairs establish universal welcome",
          "Every visitor already has a place to sit",
        ],
        0,
        "The text preserves specific praise rather than making all approval sarcastic.",
      ),
      c(
        "What does the volunteer's response establish?",
        [
          "Later seating plans and work on the recordings",
          "Seats were available on opening day",
          "Rowan hates the staff",
          "Every criticism is factually false",
        ],
        0,
        "Added context neither supplies past seating nor proves motive.",
      ),
      {
        ...c(
          "Listen to the final review line. What practical need remains beside belonging?",
          [
            "Somewhere to sit",
            "A new exhibition title",
            "A claim to know staff motives",
            "An instruction to remove every recording",
          ],
          0,
          "The ending reconnects the thematic assurance with an ordinary unmet need.",
        ),
        skill: "listening",
      },
      c(
        "What would quoting only the praise in the newsletter risk?",
        [
          "Turning a qualified evaluation into apparent endorsement",
          "Preserving the complete tension",
          "Proving Rowan's private intention",
          "Adding the absent opening-day seats",
        ],
        0,
        "Detached praise can reverse the apparent relation to the institution's claim.",
      ),
      c(
        "Which inference is best supported?",
        [
          "Rowan values parts of the work while challenging the welcome assurance",
          "Rowan rejects every object and every employee",
          "The volunteer denies all access difficulties",
          "Every positive adjective must be sarcastic",
        ],
        0,
        "Stance must be attached to specific objects and evidence.",
      ),
      c(
        "Why might a direct complaint not preserve the whole review?",
        [
          "It could retain the issue while losing the particular ironic contrast",
          "Direct wording can never communicate a concern",
          "The access issue is invented",
          "The original contains no evaluation",
        ],
        0,
        "Reformulation can keep a proposition while changing voice and its testing relation.",
      ),
      t(
        "Complete with the exact source word: a careful summary should describe that ___.",
        "tension",
        "Tension preserves the relation between valued work and the challenged assurance.",
      ),
    ],
    write: [
      "sentence",
      "The review values the recording while questioning the promise of welcome.",
    ],
    sound: [
      "The praise is specific; the endorsement is withheld.",
      ["ðə", "preɪz", "ɪz", "spəˈsɪfɪk", "ðə", "ɪnˈdɔrsmənt", "ɪz", "wɪðˈhɛld"],
      [
        "Ngắt ở dấu chấm phẩy, nhấn specific và withheld; không gán mỉa cho mọi từ khen.",
        "Pause at the semicolon and stress specific and withheld without making every approving word sarcastic.",
        "分号停顿，重读specific、withheld，不把所有赞词都读成反话。",
      ],
    ],
    speak: [
      [
        "Giải thích giọng của Rowan, dùng hai chi tiết, giữ phần khen thật và giới hạn suy động cơ.",
        "Explain Rowan's voice using two details while retaining genuine praise and limits on motive inference.",
        "用两处细节解释罗文声音，保留真赞及动机推断边界。",
      ],
      "I read Rowan as sympathetic to parts of the exhibition while distant from its expansive claim of welcome. The democratic view of the same stairs sounds approving until we ask whether an equal view amounts to equal use. Similarly, a generous collection of places where a bench might be imagined makes absence do the work of a positive adjective. Those relations support an ironic reading without requiring us to guess at the writer's personality. The beautiful lighting and genuinely moving recording should still be taken as specific praise unless further textual evidence changes that interpretation. The volunteer's response adds valuable context about staged reopening and staff effort, but future seating does not alter the opening-day visit. I would summarize the review's tension rather than call it either wholehearted endorsement or a personal attack. Quoting only the praise would detach it from the assurance being tested and could misrepresent the critic's position.",
    ],
    extraWriting: {
      prompt: [
        "Viết phân tích 210–300 từ về giọng bài phê bình và đáp lại, dùng chi tiết, giữ phần khen và không bịa động cơ.",
        "Write a 210–300-word analysis of the review and response using textual detail, preserving praise and avoiding invented motives.",
        "写210至300词分析评论与回应，用细节保留赞美且不编动机。",
      ],
      model:
        "Rowan's review creates distance from the museum's claim to welcome everyone without rejecting every part of the exhibition. The entrance offers an equal view of stairs, but the democratic adjective exposes a gap between seeing the same obstacle and being equally able to enter. Likewise, generous applies to places where a bench can only be imagined. The absent rest changes the force of apparent praise. These relations provide a textual basis for irony; the interpretation does not need a claim that Rowan is habitually hostile. The lighting and recording, however, receive particular approval that should remain visible. Calling the whole review sarcastic would flatten its discrimination. The volunteer's response adds the staged reopening, future seating and work undertaken with contributors. That context may qualify an impression of neglect, but it does not establish that seats existed during the opening visit. Nor does it prove a private intention to attack staff. The accounts address different parts of the situation. A direct complaint could preserve the access concern while losing the review's distinctive test of publicity against experience. Conversely, extracting only the praise for a newsletter could make Rowan appear to endorse the assurance under challenge. An accurate summary should retain this tension, attach each evaluation to its object and distinguish a defensible account of textual stance from speculation about personal motive.",
      limits: [210, 300],
      rubric,
    },
    review: [
      "Nhớ chi tiết tạo mỉa, chi tiết khen thật và điều văn bản không cho biết về động cơ.",
      "Recall a detail creating irony, a genuine praise detail and what the text cannot establish about motive.",
      "回想反讽细节、真赞细节及文本无法证明的动机。",
    ],
  },
  {
    title: [
      "Cùng điều kiện, ba văn phong và lực lời",
      "One condition, three registers and pragmatic force",
      "同一条件、三种语域与语用力量",
    ],
    text: `Three fictional messages concern the announcement of a joint exhibition. All are written after the partners agree that the final contributor list must be checked before a public notice appears. Their wording differs because the speakers address different recipients and have different immediate tasks. Comparing them requires more than deciding which sounds most polite: a reader must identify the requested action, the condition on proceeding and the degree of commitment actually expressed.

In a chat between colleagues, Jo writes, Let's hold off on the notice until Mara checks the names. It gives a proposed joint action in familiar language. Hold off means postpone, and until supplies the condition under which the delay can end. The message does not say that the exhibition has been cancelled. Nor does it establish when Mara will finish. The colleague replies, Fine, I'll keep the draft offline. That reply supplies a practical acknowledgement of the request, rather than a promise that every part of the project is complete.

In an email to the partner organization, Jo writes, We would be grateful if the contributor list could be checked before the notice is released. The form presents the action as a courteous request, but the established context gives before substantial force. The names are a prerequisite, not merely an optional improvement that can be considered after publication. The email's restraint may help maintain a cooperative relation; it does not make the request irrelevant. At the same time, a reader should not infer a threat to end the partnership, because the message contains no such consequence.

An internal planning note states, Release remains conditional on confirmation of the contributor list. This version foregrounds decision status and leaves personal relations in the background. It is more explicit about the condition, but less explicit about who will perform the check. If the note were the only instruction a new colleague received, an owner would still need to be named. Formality can remove some uncertainty while leaving another kind untouched.

A careless paraphrase might label the chat an order, the email a weak suggestion and the note full approval. Those labels confuse grammatical shape, interpersonal presentation and the state of the decision. The chat proposes a jointly accepted delay, the email requests the prerequisite action, and the note records that the release cannot yet proceed. None confirms that the names have already been checked. Their practical relation depends on the earlier agreement and the recipients' responses, not on a universal rule that longer wording is weaker.

When adapting one version for another audience, the writer should preserve the condition while supplying whatever context that audience lacks. A public-facing update might say that the notice is being prepared and will follow once the list is confirmed. It should not disclose an unnecessary internal exchange or claim a publication date that nobody supplied. A message to the person doing the work should identify the task and ask for a feasible completion time.

If a recipient is unsure whether the condition still applies, a clarification question is more reliable than silently ranking messages by formality. The answer would become new evidence about the arrangement, not a retrospective change to the quoted words.

Pragmatic interpretation remains accountable to the words and situation. Courtesy may carry a firm practical request, and formal language may still omit ownership. Recognizing these possibilities does not license readers to invent hidden ultimatums. The aim is a reformulation that preserves action and commitment while changing the social fit of the expression.`,
    vi: "Ba tin nhắn giả định liên quan thông báo triển lãm chung, sau khi đối tác thống nhất phải kiểm danh sách người góp trước công khai. Cách viết khác theo người nhận và nhiệm vụ, nên không chỉ xếp lịch sự mà phải tìm hành động, điều kiện tiến hành và cam kết thực. Trong chat đồng nghiệp, Jo viết hãy hoãn thông báo đến khi Mara kiểm tên. Hold off là hoãn, until đặt điều kiện kết thúc; không nói hủy triển lãm hay Mara xong lúc nào. Bạn đáp sẽ giữ bản nháp chưa lên mạng, là xác nhận làm theo chứ không đảm bảo toàn dự án xong. Email cho tổ chức đối tác viết sẽ biết ơn nếu danh sách được kiểm trước phát hành. Hình thức lịch sự nhưng bối cảnh thỏa thuận làm before có lực điều kiện bắt buộc, không là cải tiến tùy chọn sau công bố; dè dặt giữ hợp tác, không làm yêu cầu vô nghĩa và cũng chưa có lời dọa chấm dứt quan hệ. Ghi chú nội bộ nói phát hành còn phụ thuộc xác nhận danh sách. Bản này nhấn trạng thái, giảm quan hệ cá nhân, điều kiện rõ hơn nhưng chưa rõ ai kiểm; người mới chỉ nhận ghi chú vẫn cần chủ việc. Trang trọng có thể giảm một loại mơ hồ mà để loại khác. Diễn đạt ẩu sẽ gọi chat là lệnh, email là gợi ý yếu, ghi chú là duyệt đủ, trộn dạng ngữ pháp, trình bày quan hệ và trạng thái quyết định. Thực ra chat đề nghị hoãn được cùng nhận, email xin làm việc tiên quyết, ghi chú ghi chưa thể phát; không bản nào nói tên đã kiểm. Quan hệ thực tùy thỏa thuận trước và đáp lại, không phải quy tắc càng dài càng yếu. Đổi đối tượng cần giữ điều kiện và thêm bối cảnh thiếu: thông báo công khai có thể nói đang chuẩn bị, sẽ có khi danh sách chốt, không cần lộ trao đổi nội bộ hay bịa ngày chưa ai nêu. Tin cho người làm phải nêu nhiệm vụ và hỏi hạn khả thi. Nếu chưa chắc điều kiện còn hiệu lực, người nhận nên hỏi rõ hơn là ngầm xếp tin theo độ trang trọng; câu đáp sẽ là bằng chứng mới về bố trí, không sửa ngược lời đã trích. Diễn giải ngữ dụng vẫn chịu ràng buộc từ và tình huống: lịch sự có thể là yêu cầu vững, trang trọng vẫn thiếu chủ việc; nhận ra không cho phép bịa tối hậu thư. Mục tiêu đổi cách hợp xã hội mà giữ hành động và cam kết.",
    zh: "三条虚构信息涉及联合展览公告，背景是伙伴已约定公开前须核对贡献者名单。不同措辞面向不同对象与即时任务，比较不只排礼貌程度，还要识别行动、推进条件及真实承诺。同事聊天中乔说先别发，等玛拉核姓名；hold off为推迟，until给结束等待条件，不是取消展览，也未定完成时间。同事答应保留离线草稿，确认具体行动而非整个项目完成。给伙伴组织邮件说若名单能在公告发布前核查将不胜感激，礼貌形式下，既有协议赋before实质条件，名单不是发布后再考虑的可选改进。克制可维系合作，不削弱事项重要，也不能无据推断终止合作威胁。内部计划写发布仍取决于名单确认，突出决策状态、淡化人际，条件更明却未说谁核查；新同事若只看此条仍需负责人，正式可消一种不确定又留另一种。粗心改述会把聊天叫命令、邮件叫弱建议、记录叫完全批准，混淆语法形态、关系呈现与决策状态。实际聊天提出被共同接受的延迟，邮件请求前置行动，记录说明尚不能发布，没有任何一条确认姓名已核。作用依赖前约与回应，不是文字越长越弱的普遍规则。转给其他受众应保留条件并补缺少语境，面向公众可说公告准备中、名单确认后发布，不需披露无关内部交流或编日期；给执行者须明确任务并询问可行完成时间。若不确定条件是否仍有效，应澄清而非暗按正式度排名，回答会成为安排的新证据，不是对已引文字的追溯修改。语用解读仍受文字情境约束，礼貌可承载坚定请求，正式仍可能漏负责人，但这不准读者编隐藏最后通牒。改写目标是改变社会适配，同时保留行动与承诺。",
    objectives: [
      [
        "So lực lời qua chat, email và ghi chú mà giữ điều kiện tiến hành.",
        "Compare pragmatic force across chat, email and a note while preserving the prerequisite.",
        "比较聊天、邮件与记录的语用力量并保留前提。",
      ],
      [
        "Đổi văn phong theo người nhận mà không thêm đe dọa, duyệt hoặc hạn chưa có.",
        "Adapt register without inventing threats, approval or an unavailable deadline.",
        "改语域而不虚构威胁、批准或未提供期限。",
      ],
    ],
    points: [
      p(
        [
          "Hình thức lịch sự, nhiệm vụ có lực",
          "Courteous form, consequential request",
          "礼貌形式与实质请求",
        ],
        [
          "Would be grateful làm mềm cách nói chứ không xóa before trong bối cảnh đã thỏa thuận. Không dùng độ lịch sự làm thước đo đơn giản về có cần thực hiện không.",
          "Would be grateful softens presentation without erasing before in an agreed context. Politeness alone is not a simple scale of practical necessity.",
          "Would be grateful柔化呈现，不抹既定语境的before，不能仅以礼貌度衡量是否须执行。",
        ],
        [
          [
            "We would be grateful if the list could be checked first.",
            "Chúng tôi mong danh sách được kiểm trước.",
            "若能先核名单，我们将不胜感激。",
          ],
          [
            "The courteous wording still carries the agreed prerequisite.",
            "Lời lịch sự vẫn mang điều kiện đã thống nhất.",
            "礼貌措辞仍承载已约前提。",
          ],
        ],
      ),
      p(
        [
          "Trạng thái khác chủ việc",
          "Status differs from ownership",
          "状态不同于负责人",
        ],
        [
          "Conditional on nói chưa thể phát nếu chưa xác nhận; câu bị động và danh từ hóa không nêu ai làm. Đổi sang hướng dẫn công việc cần bổ sung chủ việc từ bối cảnh có thật.",
          "Conditional on records an outstanding condition. Passive or nominal forms may omit the actor; an instruction needs an owner supplied from available context.",
          "Conditional on记录待满足条件，被动与名词化可省行为者，工作指令需从已有语境补负责人。",
        ],
        [
          [
            "Mara will check the names; release remains conditional on her confirmation.",
            "Mara sẽ kiểm tên; phát hành còn chờ xác nhận của cô.",
            "玛拉核姓名，发布仍待其确认。",
          ],
          [
            "The note alone does not report completion.",
            "Ghi chú riêng không báo đã hoàn tất.",
            "记录本身未报告完成。",
          ],
        ],
      ),
      p(
        [
          "Đổi độ gần, giữ điều kiện",
          "Change social distance, retain the condition",
          "改变关系距离，保留条件",
        ],
        [
          "Có thể thay hold off bằng will follow once khi nói công chúng, nhưng không biến hoãn có điều kiện thành ngày chắc. Không tự suy email lịch sự là dọa chấm dứt.",
          "Hold off may become will follow once for a public audience, but a conditional delay must not become a fixed date. Courtesy does not imply a hidden termination threat.",
          "面向公众可把hold off换成will follow once，但条件延迟不变固定日期，礼貌不暗含终止威胁。",
        ],
        [
          [
            "The notice will follow once the list is confirmed.",
            "Thông báo sẽ có khi danh sách được xác nhận.",
            "名单确认后将发布公告。",
          ],
          [
            "No specific release date has been supplied.",
            "Chưa có ngày phát hành cụ thể được nêu.",
            "尚未提供具体发布日期。",
          ],
        ],
      ),
    ],
    vocabulary: [
      [
        "pragmatic force",
        "lực lời theo bối cảnh",
        "the action performed by an utterance in context",
        "语用力量",
      ],
      [
        "prerequisite",
        "điều kiện tiên quyết",
        "a condition required before proceeding",
        "前提",
      ],
      ["hold off", "tạm hoãn", "delay a planned action", "暂缓"],
      [
        "restraint",
        "sự tiết chế",
        "controlled presentation of a request or judgment",
        "克制",
      ],
      [
        "ultimatum",
        "tối hậu thư",
        "a demand with an explicit final consequence",
        "最后通牒",
      ],
      [
        "nominal form",
        "dạng danh từ hóa",
        "wording presenting an action as a noun",
        "名词形式",
      ],
      [
        "foreground",
        "đưa ra trọng tâm",
        "make an aspect especially prominent",
        "突出",
      ],
      [
        "interpersonal",
        "thuộc quan hệ giữa người",
        "concerning relations between speakers",
        "人际的",
      ],
      [
        "reformulation",
        "diễn đạt lại",
        "a new wording retaining relevant meaning",
        "改述",
      ],
      ["proceed", "tiến hành", "continue with an intended action", "推进"],
      [
        "acknowledgement",
        "xác nhận nhận và hiểu",
        "a response showing receipt or acceptance of an action",
        "确认回应",
      ],
      [
        "social fit",
        "độ hợp quan hệ và hoàn cảnh",
        "suitability of expression to recipient and situation",
        "社会适配",
      ],
    ],
    questions: [
      c(
        "What condition is shared across the three messages?",
        [
          "The contributor list must be checked before release",
          "The exhibition has been cancelled",
          "Mara has already completed every check",
          "The partnership must end",
        ],
        0,
        "Different registers retain the same outstanding prerequisite.",
      ),
      c(
        "What does the chat reply confirm?",
        [
          "The colleague will keep the draft offline",
          "The whole project is ready",
          "A publication date is fixed",
          "The names are all correct",
        ],
        0,
        "The reply acknowledges a concrete action without certifying completion.",
      ),
      c(
        "Why is the email not merely an optional suggestion here?",
        [
          "Its before clause operates within an earlier agreement",
          "Every courteous request is always an order",
          "Longer messages are inherently stronger",
          "It contains an explicit threat",
        ],
        0,
        "Context supplies the agreed prerequisite; universal politeness rules are inadequate.",
      ),
      {
        ...c(
          "Listen to the planning note. What information is less explicit?",
          [
            "Who performs the check",
            "That release has a condition",
            "That the list concerns contributors",
            "That the decision is not yet complete",
          ],
          0,
          "Formal status wording can omit ownership.",
        ),
        skill: "listening",
      },
      c(
        "Which paraphrase invents a consequence?",
        [
          "The partner threatens to terminate the exhibition unless obeyed",
          "The list needs checking before the notice",
          "Release remains conditional",
          "The colleague will keep the draft offline",
        ],
        0,
        "The email contains no termination consequence.",
      ),
      c(
        "Which public update preserves the supplied information?",
        [
          "The notice will follow once the list is confirmed",
          "The notice is guaranteed on Monday",
          "All checks have finished",
          "Internal colleagues refuse to cooperate",
        ],
        0,
        "The conditional update avoids an invented date or motive.",
      ),
      c(
        "What is the central comparison?",
        [
          "Register changes presentation while action and commitment still require contextual reading",
          "The most formal message always means full approval",
          "Chat always cancels what emails propose",
          "Courtesy removes every practical condition",
        ],
        0,
        "The passage separates grammatical form, relation and decision status.",
      ),
      t(
        "Complete with the exact source word: pragmatic interpretation remains ___ to the words and situation.",
        "accountable",
        "Accountable limits interpretation: context does not authorize invented hidden meanings.",
      ),
    ],
    write: [
      "sentence",
      "The wording is courteous, while the prerequisite remains in force.",
    ],
    sound: [
      "The request is courteous, but the condition remains.",
      [
        "ðə",
        "rɪˈkwɛst",
        "ɪz",
        "ˈkɜrtiəs",
        "bʌt",
        "ðə",
        "kənˈdɪʃən",
        "rɪˈmeɪnz",
      ],
      [
        "Nhấn courteous và remains, không làm giọng xin phép thành lời dọa; giữ ranh giới hai ý.",
        "Stress courteous and remains without performing an invented threat; retain both aspects.",
        "重读courteous、remains，不演成虚构威胁，保留两方面。",
      ],
    ],
    speak: [
      [
        "Giải thích ba văn phong, chỉ cùng điều kiện và một điều mỗi bản chưa xác nhận.",
        "Explain the three registers, the shared condition and a limit on what each confirms.",
        "解释三语域、共同条件及各自未确认内容。",
      ],
      "The three messages differ in social presentation, but all retain checking the contributor list as a prerequisite to release. The chat proposes a shared delay in familiar language, and the colleague's reply confirms that the draft will remain offline. It does not certify the whole project. The partner email is courteous, yet its before clause has practical force within the earlier agreement. I would not weaken it into an optional afterthought or strengthen it into a threat to end the partnership. The planning note makes decision status explicit but omits who will perform the check. Formality therefore resolves one issue without supplying every instruction. For a public audience, I would say that the notice will follow once the list is confirmed, without inventing a date. For Mara, I would identify the check and ask for a feasible completion time. Register adaptation should preserve the action and condition while adjusting the context and relationship made visible.",
    ],
    extraWriting: {
      prompt: [
        "Viết phân tích 210–300 từ so ba bản, giữ lực lời và điều kiện, rồi đề xuất hai cách diễn đạt cho hai đối tượng.",
        "Write a 210–300-word comparison preserving force and condition, then propose formulations for two audiences.",
        "写210至300词比较，保留语用力量与条件，并为两类受众提出改述。",
      ],
      model:
        "The chat, partner email and planning note share a condition on release, although they distribute interpersonal and operational detail differently. Let's hold off proposes a joint delay in familiar language, and until names the event that can end it. The colleague's acknowledgement commits to keeping the draft offline, not to certifying the whole exhibition. The email's would be grateful form is courteous, but the before clause remains consequential within the earlier agreement. Reducing it to a weak optional suggestion would lose that context; calling it an ultimatum would invent a threat. The internal note foregrounds the decision as conditional, yet its impersonal form does not identify the person responsible for checking. It is explicit about status without being a complete work instruction. None of the three messages says that the contributor list has already been confirmed. For the public, a suitable reformulation is that the notice will follow once the list is confirmed. This retains the condition while omitting an unnecessary internal exchange and an unavailable date. For Mara, the message should name the check and ask when completion is feasible, rather than presume that a deadline has been accepted. Pragmatic interpretation must remain accountable to the wording, prior agreement and response. Changing register adjusts the social fit of an expression; it need not change the action requested or the strength of the actual commitment.",
      limits: [210, 300],
      rubric,
    },
    review: [
      "Nhớ vì sao lịch sự không tự thành yếu, trang trọng không tự thành đã duyệt và ngữ cảnh không cho phép bịa tối hậu thư.",
      "Recall why courteous need not mean weak, formal need not mean approved and context does not license invented ultimatums.",
      "回想礼貌未必弱、正式未必已批、语境不准编最后通牒。",
    ],
  },
  {
    title: [
      "Dịch mà không giải hộ mọi điều còn mở",
      "Translating without settling every open question",
      "翻译而不替原文决定所有悬念",
    ],
    primarySkill: "listening",
    text: `The following vignette is an original fictional text for a translation workshop. When Arun returned, the lamp had been moved to the window. Lea said, We thought you might see it. He put his bag down without taking off his coat. In the kitchen, someone had set a third cup beside the two already drying. You can stay, Lea said, and then, after a moment, if you like. The scene offers actions and speech without a full account of the relationship or the reason for Arun's return.

Two workshop readers propose different interpretations. One hears a carefully protected welcome: the lamp makes arrival possible, the extra cup anticipates company and the final condition gives Arun room to choose. Another hears uncertainty: the coat remains on, the agent who placed the cup is unnamed and the pause interrupts an invitation that might not be wholehearted. Each reading connects actual details. Neither can establish from this passage alone that Lea wants Arun gone or that everyone in the house has planned a reunion.

The translation problem is not simply whether to choose the warm or reserved reading. It is how much of that choice the new wording should make for a reader. A version that turns You can stay into We have all been longing for you to stay introduces collective feeling that the source does not state. A version equivalent to You may remain, but only if you insist introduces reluctance and pressure. Either might fit an imagined larger story, but the workshop has not supplied that story as evidence.

The passive opening also matters. The lamp had been moved tells us a change occurred before the return, while leaving the agent unstated. Replacing it with Lea moved the lamp would make her responsible for a potentially welcoming gesture. That may be a plausible inference, but it is still an addition. The unnamed someone by the cups creates another opening that a smoother version could accidentally close. The translator should ask whether the target wording requires an actor or whether a natural construction can preserve the absence.

Punctuation and rhythm carry further choices. Removing the pause before if you like can make the condition flow as a routine polite ending. Overdramatizing it as a long, hostile silence can make hesitation conclusive. A spoken rendering may need some timing, but timing is an interpretive performance rather than new factual evidence of a character's intention. A written translator's note can explain that choice without claiming to recover a single hidden emotional state.

Preserving ambiguity does not mean making the whole scene vague. Arun returns; a lamp has changed position; there is an additional cup; Lea offers the possibility of staying. Those details should remain clear. What remains open is their relation to feeling, agency and commitment. A translation that obscures the actions in the name of uncertainty would lose the very evidence on which alternative readings depend.

When a target expression forces a choice, the translator can record it as a necessary local decision rather than silently promoting it into a fact about the story.

The workshop therefore asks for a rendering and a short account of one consequential decision. The note should identify what the chosen expression preserves, what it risks narrowing and why another plausible version was not selected. This makes the translator's intervention visible while allowing the reader to continue the interpretive work that the original scene invites.`,
    vi: "Đoạn ngắn sau là văn bản giả định nguyên tác cho lớp dịch. Khi Arun trở lại, chiếc đèn đã được chuyển ra cửa sổ. Lea nói chúng tôi nghĩ có thể anh sẽ nhìn thấy. Anh đặt túi xuống, chưa cởi áo khoác. Trong bếp, ai đó đặt chiếc cốc thứ ba bên hai chiếc đang hong. Anh có thể ở lại, Lea nói, rồi sau một lúc, nếu anh muốn. Cảnh chỉ cho hành động và lời, chưa đủ quan hệ hay lý do trở về. Một người đọc nghe chào đón được giữ khéo: đèn giúp đến, cốc đón khách, điều kiện cho Arun lựa chọn. Người khác nghe chưa chắc: áo còn, người đặt cốc chưa nêu, ngừng giữa câu khiến lời mời có thể chưa trọn lòng. Cả hai dựa chi tiết, nhưng chưa chứng minh Lea muốn đuổi hay cả nhà đã lên kế hoạch đoàn tụ. Vấn đề dịch là quyết định bao nhiêu thay độc giả, không chỉ chọn ấm hay dè. Đổi có thể ở lại thành cả nhà mong anh ở thêm cảm xúc tập thể chưa có; đổi thành chỉ nếu anh nhất quyết thêm miễn cưỡng và áp lực. Hai cách có thể hợp chuyện lớn được tưởng, nhưng lớp chưa cung cấp chuyện ấy. Câu bị động đèn đã được chuyển cho biết đổi trước trở lại, không chỉ chủ thể; viết Lea chuyển đèn gán trách nhiệm cho cử chỉ chào đón khả dĩ, là thêm suy luận. Ai đó ở cốc mở điều tương tự, bản trôi chảy có thể vô tình đóng. Hỏi ngôn ngữ đích có bắt nêu người hay cấu trúc tự nhiên giữ được thiếu vắng. Dấu câu và nhịp cũng quyết định: bỏ ngừng làm điều kiện thành lời lịch sự thường, diễn quá như im thù địch kéo dài làm do dự thành chắc. Bản nói cần thời gian nhưng đó là trình diễn diễn giải, không chứng cứ ý định mới; chú thích người dịch có thể giải lựa chọn mà không nhận biết một cảm xúc ẩn duy nhất. Giữ mơ hồ không làm tất cả mù mờ: Arun trở lại, đèn đổi vị trí, thêm cốc, Lea cho khả năng ở. Điều mở là quan hệ với cảm xúc, tác nhân, cam kết. Nếu làm mờ hành động thì mất chứng cứ cho cách hiểu khác. Nếu cách nói ngôn ngữ đích buộc phải chọn, người dịch có thể ghi nhận đó là quyết định cục bộ cần thiết thay vì lặng lẽ nâng thành sự thật về câu chuyện. Lớp yêu cầu bản dịch và ghi chú một quyết định hệ trọng, nêu giữ gì, nguy cơ thu hẹp gì, vì sao không chọn bản khả dĩ khác; can thiệp người dịch rõ nhưng độc giả tiếp tục suy việc nguyên tác mời.",
    zh: "以下微型叙事为翻译课原创虚构文本。阿伦回来时，灯已被移到窗边。莉娅说，我们想你也许会看见。他放下包却没脱外套。厨房里，有人在两只正晾干的杯旁放了第三只。你可以留下，莉娅说，过了一会又加，如果你愿意。场景给行动话语，未全交代关系或归来原因。一位读者听出谨慎欢迎：灯引路、杯备客、条件给选择；另一人听出不确定：外套仍在、放杯者未名、停顿使邀请可能非全心。两读都连实际细节，却不能证明莉娅想他走或全家已策划团聚。翻译问题不只选温暖还是保留，而是新措辞替读者决定多少。把你可以留下改成我们一直盼你留下增添未说的集体感情，改成只有你坚持才可留则添不情愿和压力，或合想象大故事，但课堂未提供那故事作证。被动灯已被移只说归来前有变化，不说谁；改莉娅移灯就把可能欢迎举动归她，合理推断仍属添加。杯子旁的有人也留空，顺滑版本可能误关。译者应问目标语是否必须给行动者，还是自然句可保留缺席。标点节奏亦有选择，删if you like前停顿可成普通礼貌尾句，夸张为敌意长默则把迟疑坐实。口译需时序，但时序是解释性表演，不是角色意图的新事实，译注可说明选择而不称恢复唯一隐情。保留含混不使全景模糊：阿伦回来、灯换位、杯增、莉娅提供留下可能，都须清楚；开放的是与感情、施事、承诺的关系。若为不确定而模糊行动，就失去其他读法赖以成立的证据。若目标表达迫使选择，译者可注明这是必要的局部决定，而非暗中提升为故事事实。课堂要求译文及一项关键决定短注，指出保留何意、可能收窄何处、为何未选另一合理版本，使译者介入可见，同时让读者继续原文邀请的解释工作。",
    objectives: [
      [
        "Giữ chủ thể chưa nêu và lực lời mời còn mở khi dịch.",
        "Preserve unspecified agency and an invitation's open force in translation.",
        "翻译中保留未明施事与邀请的开放力量。",
      ],
      [
        "Giải thích quyết định nhịp và từ mà không tuyên bố biết ý định ẩn.",
        "Explain rhythm and wording choices without claiming hidden intention as fact.",
        "解释节奏措辞选择，不把隐意断言为事实。",
      ],
    ],
    points: [
      p(
        ["Mơ hồ có giới hạn", "Bounded ambiguity", "有边界的含混"],
        [
          "Hành động rõ, cảm xúc chưa chốt. Không viết mọi chuyện có thể có để né chọn; giữ chính xác chi tiết làm căn cứ cho hai cách đọc.",
          "Actions are clear while feeling remains unsettled. Do not make anything possible indiscriminately; retain the details that constrain competing readings.",
          "行动清楚而感情未定，不任意说一切皆可，保留约束不同解读的细节。",
        ],
        [
          [
            "He put his bag down without taking off his coat.",
            "Anh đặt túi xuống mà chưa cởi áo khoác.",
            "他放下包却未脱外套。",
          ],
          [
            "That action is given; its emotional meaning remains open.",
            "Hành động có sẵn; nghĩa cảm xúc còn mở.",
            "行动已给，情感意义仍开放。",
          ],
        ],
      ),
      p(
        [
          "Không tự điền tác nhân",
          "Do not automatically supply an agent",
          "不自动补施事",
        ],
        [
          "Bị động giữ người chuyển đèn chưa biết. Thêm Lea là một suy luận, không chỉ chỉnh câu cho gọn. Tìm cấu trúc tự nhiên ngôn ngữ đích giữ được chỗ chưa nói.",
          "The passive leaves the lamp mover unknown. Adding Lea is an inference, not merely a shorter sentence. Seek a natural target construction that preserves the omission.",
          "被动保留移灯者未知，加莉娅是推断而非压缩，应找自然目标语保留未说部分。",
        ],
        [
          [
            "The lamp had been moved to the window.",
            "Chiếc đèn đã được chuyển ra cửa sổ.",
            "灯已经被移到窗边。",
          ],
          [
            "Someone had set a third cup beside the others.",
            "Ai đó đặt chiếc cốc thứ ba cạnh những chiếc kia.",
            "有人在别的杯旁放了第三只。",
          ],
        ],
      ),
      p(
        [
          "Nhịp là quyết định diễn giải",
          "Timing is an interpretive choice",
          "节奏是解释选择",
        ],
        [
          "Giữ ngừng nhưng đừng gọi thời gian diễn là bằng chứng động cơ. Ghi chú có thể nêu nguy cơ bản chọn nghe quá ấm hay quá dè.",
          "Retain a pause without treating performed timing as evidence of motive. A note can name the risk that a chosen version sounds too warm or too reserved.",
          "可保留停顿而不把表演时长当动机证据，译注能指出所选版过暖或过保留的风险。",
        ],
        [
          [
            "You can stay, if you like.",
            "Anh có thể ở lại, nếu anh muốn.",
            "你可以留下，如果你愿意。",
          ],
          [
            "A pause may invite a reading without proving it.",
            "Ngừng có thể gợi cách đọc mà không chứng minh.",
            "停顿可邀请解读而不证明它。",
          ],
        ],
      ),
    ],
    vocabulary: [
      [
        "vignette",
        "đoạn cảnh ngắn",
        "a brief evocative fictional scene",
        "微型叙事",
      ],
      [
        "agency",
        "vai tác nhân",
        "who performs or is responsible for an action",
        "施事",
      ],
      [
        "rendering",
        "bản diễn đạt dịch",
        "a version produced in another form or language",
        "译本",
      ],
      [
        "reserved",
        "dè dặt",
        "not fully expressing warmth or commitment",
        "保留的",
      ],
      ["wholehearted", "trọn lòng", "without emotional reservation", "全心的"],
      ["reunion", "cuộc gặp lại", "a meeting after separation", "重聚"],
      [
        "intervention",
        "sự can thiệp vào nghĩa",
        "a choice that shapes how meaning is presented",
        "介入",
      ],
      [
        "narrow",
        "thu hẹp cách hiểu",
        "reduce the range of supported interpretations",
        "收窄",
      ],
      [
        "agent",
        "người thực hiện",
        "the actor responsible for an action",
        "行动者",
      ],
      [
        "rhythm",
        "nhịp",
        "the pattern of pauses and movement in expression",
        "节奏",
      ],
      [
        "conclusive",
        "chốt được kết luận",
        "sufficient to settle an interpretation",
        "定论性的",
      ],
      [
        "omission",
        "phần không nói",
        "something left unspecified in the wording",
        "省略",
      ],
    ],
    questions: [
      c(
        "Which fact does the vignette provide directly?",
        [
          "Arun leaves his coat on after setting down his bag",
          "Lea moved the lamp herself",
          "The whole household planned a reunion",
          "Lea wants Arun to leave",
        ],
        0,
        "The action is stated, while agency and motives remain open.",
      ),
      c(
        "What can support the welcoming reading?",
        [
          "The lamp, extra cup and room to choose",
          "An explicit statement that everyone loves the return",
          "A confirmed promise of permanent residence",
          "The fact that all pauses mean happiness",
        ],
        0,
        "Those details support a possible reading without settling it.",
      ),
      c(
        "What does replacing the passive with Lea moved the lamp add?",
        [
          "An agent not specified in the source",
          "Only a typographic change",
          "A fact already explicitly stated",
          "No interpretive choice at all",
        ],
        0,
        "A plausible inferred agent is still additional information.",
      ),
      {
        ...c(
          "Listen to the vignette. Which phrase follows a pause?",
          ["If you like", "Before dawn", "Everyone agreed", "You must leave"],
          0,
          "The pause precedes the condition on staying.",
        ),
        skill: "listening",
      },
      c(
        "Why is only if you insist a consequential rendering?",
        [
          "It adds reluctance and pressure",
          "It preserves every available reading equally",
          "It removes all actors naturally",
          "It only corrects spelling",
        ],
        0,
        "The stronger condition narrows the emotional and pragmatic interpretation.",
      ),
      c(
        "What would overdramatizing the pause risk?",
        [
          "Making hesitation look like conclusive hostility",
          "Adding a stated publication date",
          "Keeping all interpretations untouched",
          "Proving an unknown character's actual intention",
        ],
        0,
        "Performance can steer a reading without becoming new evidence.",
      ),
      c(
        "What should the translator's note explain?",
        [
          "A choice, what it preserves and what it risks narrowing",
          "A definitive biography invented for the characters",
          "Why every reader must hear the same emotion",
          "Why all clear actions should be obscured",
        ],
        0,
        "The note makes intervention accountable while preserving bounded openness.",
      ),
      t(
        "Complete with the exact source word: the passive opening leaves the ___ unstated.",
        "agent",
        "Agent names who moved the lamp, which the source does not specify.",
      ),
    ],
    write: [
      "sentence",
      "The actions are clear, while their emotional relation remains open.",
    ],
    sound: [
      "A pause may invite a reading without proving it.",
      ["ə", "pɔz", "meɪ", "ɪnˈvaɪt", "ə", "ˈridɪŋ", "wɪˈðaʊt", "ˈpruvɪŋ", "ɪt"],
      [
        "Nhấn may và without để giữ cách đọc là khả dĩ. Thử hai cách ngắt, không coi cảm xúc diễn là điểm đúng duy nhất.",
        "Stress may and without to preserve possibility. Try two phrasings without treating one performed emotion as the sole correct answer.",
        "重读may、without保留可能，可试两种分句，不把某表演情绪当唯一正确。",
      ],
    ],
    speak: [
      [
        "Nêu hai cách đọc cảnh, giải thích một lựa chọn dịch về tác nhân hoặc ngừng và giới hạn.",
        "Offer two readings of the scene and explain a bounded translation choice about agency or the pause.",
        "提出两种场景解读，解释关于施事或停顿的有限翻译选择。",
      ],
      "One reading hears a protected welcome: the lamp may guide Arun back, the third cup may anticipate him and if you like leaves him a choice. Another notices uncertainty in the coat that remains on, the unnamed person who placed the cup and the pause within Lea's offer. Both readings use details without proving a complete emotional story. In translation, I would preserve the passive lamp sentence rather than make Lea the agent, because the source does not identify who moved it. I would also retain a pause before the final condition while avoiding a performance that makes it unmistakably hostile. A warmer or more reserved rhythm could be defensible, but neither supplies new facts about intention. My note would explain the choice and its risk of narrowing the scene. Preserving ambiguity should leave the actual actions clear, since those actions are what let readers consider more than one supported interpretation.",
    ],
    extraWriting: {
      prompt: [
        "Viết ghi chú dịch 210–300 từ, xét hai cách đọc và một lựa chọn tác nhân hoặc nhịp; dùng ví dụ ngắn mà không bịa chuyện nền.",
        "Write a 210–300-word translator's note considering two readings and an agency or rhythm choice, with a short example and no invented backstory.",
        "写210至300词译者说明，考虑两读及施事或节奏选择，举短例而不编背景。",
      ],
      model:
        "My rendering preserves the actions while leaving their emotional relation open. Arun returns, a lamp has changed position, an additional cup appears and Lea offers him the possibility of staying. These details can support a careful welcome: the light may guide him, the cup may anticipate company and the condition gives him choice. They can also support a more reserved encounter, particularly through the coat he does not remove and the pause before if you like. Neither reading proves that Lea wants him gone or that the household has arranged a reunion. I would retain the passive opening rather than name Lea as the person who moved the lamp. Supplying that agent would attach a potentially welcoming gesture to her without explicit evidence. I would likewise avoid a version equivalent to only if you insist, which adds reluctance and pressure. My spoken rendering keeps a brief pause before the condition, but does not perform it as a conclusive hostile silence. That timing is an interpretation and may still make the offer sound more hesitant than another defensible performance. The note should acknowledge this risk rather than claim access to a single hidden intention. Ambiguity here is bounded: preserving it does not require obscuring the stated actions. The aim is to retain the evidence on which readers can continue deciding how the details belong together.",
      limits: [210, 300],
      rubric,
    },
    review: [
      "Nhớ phần nào cảnh cho chắc, phần nào chưa nói và một lựa chọn dịch sẽ đóng điều còn mở.",
      "Recall what the scene fixes, what it leaves open and a translation choice that would close that opening.",
      "回想场景确定什么、留开什么，以及哪种翻译选择会关闭开放处。",
    ],
  },
  {
    title: [
      "Phê bình câu chuyện nhân quả mà giữ điều đã thấy",
      "Questioning a causal story without erasing its observations",
      "质疑因果叙事而不抹除观察",
    ],
    text: `The two sources below concern a fictional town's restored public clock. Source A is a commemorative article published after the repair. Its writer recalls an uncertain winter of missed buses, late meetings and neighbours apologizing in doorways. When the clock began to strike again, the article says, the town remembered how to keep its promises. The account offers recognizable scenes and an attractive turning point. Source B, a set of contemporary notices, complicates the causal sequence without making every scene imaginary.

The clock was repaired on the twentieth of March. A transport notice dated the first of March had already introduced a revised bus timetable and longer turnaround periods at the depot. A meeting notice dated the fifteenth moved the community committee's start from nine to quarter past nine. The article describes more regular arrivals and fewer apologies in late March, but supplies no consistent count of delays before or after the repair. The notices do not prove the exact contribution of either scheduling change; they establish that relevant changes preceded the celebrated moment.

A critical reader should distinguish what the article observes from what its narrative asks the observations to explain. Buses may have arrived more regularly in late March, and committee members may have entered without apologizing. Yet a later meeting start changes what counts as late, while a revised timetable offers another possible explanation for bus regularity. The repaired clock could have helped people coordinate, but neither source isolates that effect. The temporal phrase when the clock began to strike again gives the changes a shared beginning that the documentary timeline does not fully support.

The metaphor of a town remembering its promises also moves from coordination to character. It makes punctuality seem the recovery of a moral community rather than an arrangement shaped partly by working timetables. That image may communicate why residents cared about the repair. It does not measure a collective change of heart, and rejecting it as a causal explanation need not make its emotional or commemorative value disappear. A public object can become a symbol of changes to which it was not the sole practical cause.

One proposed response accuses the article's writer of inventing the entire recovery to flatter the council. This exceeds the evidence in another direction. The records support a challenge to sequence and attribution, not a settled motive or proof that every observation was fabricated. A better response would quote the turning point, name the earlier notices and explain precisely which causal inference becomes uncertain. It could acknowledge that the repair gave the town a visible occasion to recognize improvements already under way.

The article might then be revised to present the clock as part of a broader recovery rather than its demonstrated origin. Such a revision would preserve the remembered sounds and doorway scenes while making room for transport workers, timetable changes and a different definition of meeting lateness. It would not need to replace every image with a statistical table. The important distinction is between an evocative way of joining events and sufficient evidence that one event produced the others.

An exact critique therefore resists both the charm of a complete causal arc and the satisfaction of a complete exposure. It asks what remains true after the strongest claim is narrowed. Here, the observations and symbolic importance may survive, while the single-origin story and claims about private motives do not become more secure merely because they are rhetorically satisfying.`,
    vi: "Hai nguồn sau nói về đồng hồ công cộng thị trấn giả định được sửa. Nguồn A là bài kỷ niệm, nhớ mùa đông lỡ xe, họp muộn, hàng xóm xin lỗi ở cửa; khi đồng hồ điểm lại, thị trấn nhớ giữ lời. Cảnh dễ hình dung, bước ngoặt hấp dẫn. Nguồn B là thông báo đương thời làm phức tạp chuỗi nhân quả mà không biến mọi cảnh thành bịa. Đồng hồ sửa ngày 20/3; thông báo 1/3 đã đổi lịch xe và tăng thời gian quay đầu ở bến, thông báo 15/3 dời họp từ 9 sang 9:15. Bài mô tả đến đều hơn, ít xin lỗi cuối tháng nhưng không đếm nhất quán trước sau. Thông báo không chứng minh đóng góp chính xác của hai đổi lịch, chỉ cho chúng xảy ra trước mốc được tôn vinh. Cần tách quan sát khỏi vai giải thích: xe có thể đều hơn, người vào không xin lỗi, nhưng họp muộn giờ đổi định nghĩa trễ, lịch xe mới là lời giải khác. Đồng hồ có thể giúp phối hợp song chưa tách tác động. Mệnh đề khi đồng hồ điểm cho khởi đầu chung mà dòng thời gian không hỗ trợ đầy đủ. Ẩn dụ thị trấn nhớ lời hứa chuyển từ phối hợp sang phẩm chất, làm đúng giờ như hồi phục đạo đức thay vì bố trí lịch làm. Hình ảnh nói được vì sao dân quý sửa đồng hồ, không đo đổi lòng chung; bác nhân quả không xóa giá trị cảm xúc/kỷ niệm. Vật công cộng có thể là biểu tượng thay đổi mà không là nguyên nhân thực duy nhất. Một đáp lại muốn buộc tác giả bịa toàn hồi phục để nịnh hội đồng, lại vượt chứng cứ: hồ sơ cho chất vấn trình tự và quy kết, không chứng minh động cơ hay mọi cảnh giả. Đáp tốt trích bước ngoặt, nêu thông báo sớm và xác định suy luận nào chưa chắc; có thể công nhận sửa tạo dịp nhìn thấy cải thiện đang diễn ra. Bản sửa để đồng hồ là một phần hồi phục, không gốc đã chứng minh, giữ tiếng chuông và cảnh cửa nhưng thêm công người vận tải, lịch, định nghĩa trễ đổi, không cần thay mọi ảnh bằng bảng số. Phân biệt nối sự kiện gợi cảm với đủ chứng cứ cái này sinh cái kia. Phê bình chính xác chống cả sức hút chuyện nhân quả trọn lẫn khoái cảm vạch trần trọn; hỏi còn gì đúng khi thu nhận định mạnh nhất. Quan sát và biểu tượng có thể còn, chuyện một gốc và động cơ không chắc hơn vì kể hay.",
    zh: "两来源讲虚构镇修复公共钟。来源A纪念文回忆错过公交、迟会、邻人在门口道歉的冬季，称钟重新敲响时小镇记起守承诺；场景可辨、转折诱人。来源B同期通知复杂化因果而不使场景全虚构。钟三月二十修好，三月一日通知已改班表及延长车站周转，十五日把委员会会议九点改九点一刻。文章写月底到达更规律、道歉更少，却无一致前后延迟统计；通知不证明各项贡献，只证明相关变更早于被纪念时刻。应区分观察和叙事让它解释什么，月底公交或真更稳、成员或真少道歉，但会议后移改变迟到定义，新班表另能解释车况，钟或助协调却未分离效果。钟再次响起时这个时间表达赋共同起点，而文件时间线不全支持。小镇记起承诺的隐喻把协调转成品格，像道德复归而非部分由工作班表塑造；它可传居民重视之情，却不测集体转心，拒其为因果不须消其情感纪念价值，公共物可象征变化而非唯一实际原因。一回应指作者为讨好议会捏造全复苏，亦超证据；记录支持质疑顺序归因，不定动机或证每观察伪造。更好回应引转折、列早先通知、明确何因果推断不稳，也承认修钟给已在发生的改善一个可见认领时刻。修改可写钟属广泛复苏而非已证起源，保钟声门口场景，同时容纳运输工作、班表与迟到定义，不必每幅图换统计表；关键是动人连接与充分因果证据不同。精确批评既抗完整因果弧魅力，也抗彻底揭穿快感，问最强断言收窄后什么仍真。观察和象征或保留，单一起源与私人动机不因修辞满足而更确定。",
    objectives: [
      [
        "Giữ quan sát và biểu tượng trong khi chất vấn chuỗi nhân quả.",
        "Retain observations and symbolic meaning while challenging a causal sequence.",
        "保留观察与象征，同时质疑因果链。",
      ],
      [
        "Dùng dòng thời gian để giới hạn quy kết mà không bịa chủ ý lừa.",
        "Use chronology to bound attribution without inventing deceptive intent.",
        "用时间线限定归因，不编欺骗意图。",
      ],
    ],
    points: [
      p(
        [
          "Thời điểm kể và thời điểm hồ sơ",
          "Narrative and documentary time",
          "叙事时间与记录时间",
        ],
        [
          "When nối mốc trong chuyện nhưng thông báo cho thay đổi đã trước. Trình bày quan hệ này thay vì suy cái đến trước luôn là nguyên nhân.",
          "When joins a turning point in the story, but the notices show earlier changes. Explain that relation without assuming that any earlier event must itself be the cause.",
          "When连接故事转折，通知却示变更更早；说明此关系，不假定先发生必为原因。",
        ],
        [
          [
            "The timetable change preceded the clock repair.",
            "Đổi lịch xảy ra trước sửa đồng hồ.",
            "班表变化早于修钟。",
          ],
          [
            "That chronology weakens a single-origin explanation.",
            "Dòng thời gian làm yếu chuyện một gốc.",
            "该时序削弱单一起源解释。",
          ],
        ],
      ),
      p(
        ["Đổi tiêu chí trễ", "A changed lateness criterion", "迟到标准改变"],
        [
          "Dời giờ họp có thể giảm lời xin lỗi mà chưa chứng minh con người đổi đạo đức. Nêu điều đếm/nhìn và nghĩa được gán.",
          "A later start can reduce apologies without establishing a moral change. Separate the observed behaviour from the character judgment attached to it.",
          "晚开会可少道歉，却未证道德变化；区分可见行为与附着品格判断。",
        ],
        [
          [
            "The start changed from nine to quarter past nine.",
            "Bắt đầu đổi 9 thành 9:15.",
            "开始由九点改九点一刻。",
          ],
          [
            "Fewer apologies need not establish a collective change of heart.",
            "Ít xin lỗi chưa chứng minh đổi lòng chung.",
            "少道歉未必证明集体转心。",
          ],
        ],
      ),
      p(
        [
          "Thu câu chuyện, không xóa cảnh",
          "Narrow the story without erasing the scenes",
          "收窄叙事，不抹场景",
        ],
        [
          "Có thể giữ xe đều, chuông thành biểu tượng, rồi giới hạn vai nguyên nhân. Phản bác động cơ nịnh hay bịa tất cả cần chứng cứ riêng.",
          "One may retain regular buses and the symbolic clock while limiting causal credit. Allegations of flattery or total fabrication require their own evidence.",
          "可保公交规律与钟的象征，限定因果功劳；谄媚或全伪指控需另证。",
        ],
        [
          [
            "The repair marked improvements it did not necessarily originate.",
            "Sửa đánh dấu cải thiện chưa chắc do nó khởi.",
            "修复标记改善，未必开创改善。",
          ],
          [
            "The critique concerns attribution, not a proven hidden motive.",
            "Phê bình về quy kết, không động cơ ẩn đã chứng minh.",
            "批评关归因，非已证隐动机。",
          ],
        ],
      ),
    ],
    vocabulary: [
      [
        "causal arc",
        "đường chuyện nhân quả",
        "a narrative sequence organized around cause and result",
        "因果叙事弧",
      ],
      [
        "commemorative",
        "để kỷ niệm",
        "written to mark an event's significance",
        "纪念性的",
      ],
      ["chronology", "dòng thời gian", "the order and dates of events", "时序"],
      [
        "attribution",
        "quy vai nguyên nhân",
        "assigning an outcome to a cause or actor",
        "归因",
      ],
      [
        "turnaround",
        "thời gian quay vòng",
        "time allowed before a vehicle starts another trip",
        "周转",
      ],
      [
        "evocative",
        "gợi cảm, gợi cảnh",
        "bringing a scene or feeling vividly to mind",
        "唤起感受的",
      ],
      [
        "fabrication",
        "sự bịa đặt",
        "invention presented as an event or fact",
        "捏造",
      ],
      [
        "collective",
        "thuộc cộng đồng chung",
        "shared or described across a group",
        "集体的",
      ],
      ["sole", "duy nhất", "the only relevant one", "唯一的"],
      ["originate", "khởi sinh", "bring something into being", "发端"],
      [
        "narrow",
        "giới hạn phạm vi",
        "reduce a claim to what its support permits",
        "收窄",
      ],
      [
        "rhetorically satisfying",
        "kể hấp dẫn về lập luận",
        "pleasing as an organized persuasive story",
        "修辞上满足的",
      ],
    ],
    questions: [
      c(
        "Which change occurred first in the documentary sequence?",
        [
          "The revised bus timetable",
          "The restored clock striking",
          "The April celebration",
          "The article's revised conclusion",
        ],
        0,
        "The transport notice was dated the first of March, before the repair on the twentieth.",
      ),
      c(
        "How did the committee start time change?",
        [
          "From nine to quarter past nine",
          "From quarter past nine to nine",
          "From morning to midnight",
          "It was not changed",
        ],
        0,
        "A later meeting changes the boundary for being late.",
      ),
      c(
        "What can the notices establish directly?",
        [
          "Relevant changes preceded the repaired clock",
          "The precise causal contribution of each change",
          "The writer's private wish to flatter",
          "That all late-March scenes were invented",
        ],
        0,
        "Chronology is documented; effect size and motive are not.",
      ),
      {
        ...c(
          "Listen to the commemorative image. What does remembering promises add?",
          [
            "A moral interpretation of coordination",
            "A measured count of every resident's punctuality",
            "A proven cause for bus scheduling",
            "An explicit denial of the clock's symbolism",
          ],
          0,
          "The metaphor moves from arrangements to community character.",
        ),
        skill: "listening",
      },
      c(
        "Which critique preserves what remains supported?",
        [
          "The observations and symbolic meaning may survive while causal credit is narrowed",
          "Every scene is false because one inference is weak",
          "The earlier notice proves the clock had no possible effect",
          "A vivid metaphor establishes a universal cause",
        ],
        0,
        "The passage rejects both an unqualified causal arc and total exposure without evidence.",
      ),
      c(
        "Why is a flattery accusation not established?",
        [
          "The documents do not determine the writer's motive",
          "All writers are incapable of flattering",
          "The council never appears in any interpretation",
          "Chronology always proves intention",
        ],
        0,
        "A challenge to sequence and attribution is not evidence of private motivation.",
      ),
      c(
        "What revision would best retain the article's value?",
        [
          "Present the clock as part and symbol of broader changes",
          "Replace every scene with a claim of deception",
          "Remove all earlier timetable changes",
          "Declare the clock the sole proven origin",
        ],
        0,
        "A narrower account can keep remembered scenes and acknowledge other work.",
      ),
      t(
        "Complete with the exact source word: the question is what remains true after the strongest claim is ___.",
        "narrowed",
        "Narrowed keeps a supported remainder rather than treating criticism as total erasure.",
      ),
    ],
    write: [
      "sentence",
      "The clock may symbolize changes without being their sole demonstrated cause.",
    ],
    sound: [
      "A compelling story can outrun the evidence for its cause.",
      [
        "ə",
        "kəmˈpɛlɪŋ",
        "ˈstɔri",
        "kən",
        "ˌaʊtˈrʌn",
        "ðə",
        "ˈɛvɪdəns",
        "fɔr",
        "ɪts",
        "kɔz",
      ],
      [
        "Nhấn compelling và evidence; giọng có thể công nhận giá trị chuyện trong khi giới hạn nhân quả.",
        "Stress compelling and evidence, allowing recognition of the story's value while bounding causation.",
        "重读compelling、evidence，认可故事价值同时限定因果。",
      ],
    ],
    speak: [
      [
        "Phê bình câu chuyện đồng hồ, dùng hai mốc hồ sơ, giữ biểu tượng và tránh cáo buộc động cơ.",
        "Critique the clock story with two documentary dates while preserving symbolism and avoiding motive accusations.",
        "用两个记录日期批评钟的叙事，保留象征且不指控动机。",
      ],
      "The article makes the restored clock a turning point through which the town remembers its promises. That is an evocative image, but the documents complicate its causal role. The bus timetable changed on the first of March, and the committee moved its start to quarter past nine on the fifteenth, before the clock was repaired on the twentieth. More regular arrivals and fewer apologies may still be accurate observations. However, the schedule changes offer relevant explanations, and a later start also changes what counts as late. Neither source isolates the clock's contribution. I would therefore present the repair as part and symbol of a broader recovery, rather than its demonstrated sole origin. I would not accuse the writer of fabricating every scene to flatter the council; the available evidence does not establish that motive. The strongest critique narrows the causal story while preserving the observations and the emotional importance residents may attach to the clock.",
    ],
    extraWriting: {
      prompt: [
        "Viết phê bình 210–300 từ, đối chiếu chuyện với dòng thời gian và giữ điều vẫn đúng sau khi thu kết luận.",
        "Write a 210–300-word critique comparing narrative and chronology while preserving what remains true after narrowing the claim.",
        "写210至300词批评，对照叙事与时序，并保留收窄后仍成立的部分。",
      ],
      model:
        "The commemorative article gives the repaired clock an attractive causal role: when it began striking, the town supposedly remembered how to keep promises. The image links practical coordination to a moral recovery, but the contemporary notices complicate the common beginning it supplies. The bus timetable changed on the first of March, and the committee's start moved from nine to quarter past nine on the fifteenth. Both preceded the repair on the twentieth. These dates do not quantify either scheduling change's effect, but they weaken the presentation of the clock as a single origin. Regular bus arrivals and fewer apologies in late March may remain accurate observations. A later meeting, however, changes what counts as lateness, and a revised timetable offers a separate explanation for transport regularity. The clock could still have helped coordination, although its contribution is not isolated. I would retain it as a visible symbol and occasion for recognizing improvements already under way. This preserves the article's sounds and doorway scenes without treating an evocative sequence as sufficient causal evidence. Accusing the writer of inventing the whole recovery to flatter the council would overreach in another direction, since chronology does not establish private motive. A precise revision should narrow attribution, acknowledge other work and keep the distinction between symbolic importance and demonstrated practical origin.",
      limits: [210, 300],
      rubric,
    },
    review: [
      "Nhớ điều được giữ, điều bị thu và cáo buộc nào cần chứng cứ riêng khi phê chuyện nhân quả.",
      "Recall what survives, what is narrowed and which accusation needs separate evidence in causal critique.",
      "回想因果批评中保留什么、收窄什么、何种指控需另证。",
    ],
  },
  {
    title: [
      "Đổi đối tượng mà giữ điều kiện kỹ thuật",
      "Recasting a technical argument for different readers",
      "为不同读者重述技术论证而保留条件",
    ],
    text: `A fictional public archive is preparing explanations of a search update. The system in this teaching scenario has three distinct stages: a contributor saves a draft, an editor releases an approved record, and a later search build incorporates released records. A released record can be opened through its direct link before a completed build includes it in search. Drafts are not public. These are the scenario's stated operating conditions, not claims about any particular software product.

The technical note says that search reflects the latest completed build, rather than every release at the instant it occurs. Builds are scheduled to begin each hour, but a scheduled start does not guarantee a finishing time. If a record is released after the content used for a build was collected, that build need not contain it. The note warns against treating a successful release acknowledgement as evidence that all later discovery routes have already refreshed. The distinction concerns separate operations, not necessarily a lost record.

An engineer reading this note may need to know which operation completed, what content the build used and which signal establishes completion. A contributor may begin with a different assumption: if the archive has accepted my record, searching its title should immediately find it. A visitor may assume that no search result means the archive holds no such item. The writer must recognize these starting points without assigning stupidity to a non-specialist or assuming that the engineer needs no explanation of the actual guarantee.

The contributor-facing draft currently says that approved work appears soon. That sentence is reassuring but leaves approval, release and search discovery partly merged. Soon also supplies an expectation the technical note has not measured. An alternative could explain that a released record is available from its direct link while search may not yet include it, and invite the contributor to check the recorded release status before reporting a missing search result. This preserves a practical action without exposing an unnecessary internal sequence.

The engineer-facing version should not be weakened into the same broad reassurance. It should retain the distinction between release completion and build completion, together with the rule about which released content is eligible for a build. It should ask for an observable completion signal rather than infer one from an hourly schedule. A note that sounds precise because it uses technical nouns can still fail if the reader cannot tell which event proves which claim.

Neither audience benefits from a guarantee that nothing can ever be delayed or lost. The stated distinction explains why one absent search result is not by itself proof of loss; it does not prove that loss is impossible. Equally, public wording should not turn an expected intermediate state into a dramatic failure announcement. The account should identify what the given evidence establishes, what remains uncertain and what check is appropriate next.

Before approving either version, the editor can ask the reader to explain what they believe has happened and what they expect next. That response tests whether simplification has preserved the distinction, rather than merely whether the wording sounds friendly.

Adaptation therefore changes the route through the explanation, not the underlying condition. For specialists, operational distinctions may be the shortest route to a useful decision. For contributors, beginning with the record they can open may be clearer. In both cases the writer must preserve the boundary between what has completed and what is merely expected, while selecting detail that lets this particular reader act without acquiring a false assurance.`,
    vi: "Kho lưu trữ công cộng giả định cần giải thích cập nhật tìm kiếm. Tình huống định ba giai đoạn: lưu nháp, biên tập phát hành hồ sơ được duyệt, lần dựng tìm kiếm sau đưa hồ sơ đã phát hành vào. Hồ sơ phát hành mở bằng link trực tiếp trước khi tìm thấy; nháp không công khai. Đây là điều kiện tình huống, không nói sản phẩm cụ thể. Ghi chú kỹ thuật: tìm kiếm phản ánh lần dựng hoàn tất mới nhất, không mọi phát hành ngay lúc đó. Lần dựng lên lịch bắt đầu mỗi giờ nhưng bắt đầu không bảo đảm lúc xong. Phát hành sau khi thu nội dung cho một lần dựng có thể chưa được đưa vào. Xác nhận phát hành không chứng minh mọi đường tìm đã làm mới, là thao tác riêng chứ chưa chắc mất hồ sơ. Kỹ sư cần biết thao tác nào xong, nội dung nào dùng, tín hiệu nào xác nhận; người góp có thể nghĩ đã nhận thì tìm tên phải thấy ngay, khách có thể nghĩ không có kết quả là không lưu. Cần nhận giả định mà không gán người thường ngu hay cho kỹ sư tự biết bảo đảm. Bản cho người góp hiện nói tác phẩm duyệt sẽ sớm xuất hiện, trộn duyệt, phát hành, tìm thấy và bịa kỳ vọng sớm chưa đo. Có thể nói hồ sơ đã phát hành có link mở trong khi tìm kiếm chưa chứa, mời kiểm trạng thái ghi nhận trước khi báo thiếu; giữ hành động mà không lộ chuỗi nội bộ không cần. Bản kỹ sư không nên bị rút thành trấn an chung, phải giữ hoàn tất phát hành khác dựng, quy tắc nội dung đủ điều kiện, tín hiệu xong quan sát được chứ không suy từ lịch giờ. Nhiều danh từ kỹ thuật vẫn thiếu chính xác nếu không biết sự kiện chứng minh gì. Không bên nào cần bảo đảm không bao giờ trễ hay mất: một kết quả vắng chưa chứng minh mất, không phải chứng minh mất là bất khả. Ngược lại đừng biến trạng thái trung gian dự kiến thành báo lỗi kịch tính. Nêu chứng cứ cho gì, chưa chắc gì, kiểm gì kế. Trước khi duyệt bản nào, có thể nhờ độc giả nói lại điều họ nghĩ đã xảy ra và đang chờ gì. Phản hồi kiểm xem viết đơn giản có giữ phân biệt hay chỉ nghe thân thiện. Đổi đối tượng là đổi đường giải chứ không điều kiện: chuyên gia có thể cần phân thao tác nhanh nhất, người góp bắt đầu bằng hồ sơ mở được. Cả hai phải giữ ranh giới hoàn tất và chỉ dự kiến, chọn chi tiết để độc giả hành động mà không mang bảo đảm sai.",
    zh: "虚构公共档案馆需解释搜索更新。本教学系统分三阶段：贡献者存草稿，编辑发布已批记录，稍后搜索构建纳入已发布记录。发布后可先经直链打开，搜索待完成构建才可能收录；草稿不公开。这是情境条件而非特定产品事实。技术说明说搜索反映最近完成构建，不是每次即时发布；每小时计划启动不保证结束时间，若发布晚于该次内容采集可不在其中，发布成功确认不证明后续发现路径均已刷新，是操作不同而非必然丢记录。工程师需知道何操作完成、用了何内容、何信号证明，贡献者或假定接收就应立即搜标题，访客或把无结果当无馆藏。作者需认起点而非贬非专业者，也不假定工程师不需实际保证解释。面向贡献者草稿说已批作品很快出现，混审批、发布、发现，soon添未测预期；替代可说已发布可直链打开而搜索暂未纳入，建议先查发布状态再报搜索缺失，给行动而不披露无关内部链。工程版不该变同样空泛安慰，须留发布完成与构建完成、内容纳入规则及可观完成信号，不从小时表推知。技术名词多仍可能不精确，若读者不知何事件证何主张。双方都不受益于永不延迟或丢失的保证，缺一搜索结果不单独证明丢失，不是丢失不可能；公开说明也不把预期中间态戏剧化成故障公告。应说证据证明何、何未知、下一步查何。批准任一版前，可请读者说明自认为已发生什么、接下来期待什么，借此检验简化是否保留区别，而非只问措辞亲切。改受众是改解释路线非底层条件，专家可由操作区别最快决策，贡献者由可打开的记录入手更清楚。双方须保完成与预期边界，选让特定读者行动而不获得虚假保证的细节。",
    objectives: [
      [
        "Đổi đường giải thích theo giả định độc giả mà giữ bảo đảm thật.",
        "Change the explanatory route for audience assumptions while preserving actual guarantees.",
        "按读者假设改解释路线，同时保真实保证。",
      ],
      [
        "Tách lịch dự kiến, tín hiệu hoàn tất và điều chứng cứ chưa chứng minh.",
        "Separate schedules, completion signals and limits of the evidence.",
        "区分计划、完成信号与证据未证明之事。",
      ],
    ],
    points: [
      p(
        [
          "Giữ mệnh đề, đổi điểm bắt đầu",
          "Keep the condition, change the entry point",
          "保留条件，改变切入点",
        ],
        [
          "Người góp cần biết mở được gì; kỹ sư cần biết sự kiện nào xong. Cả hai vẫn phải hiểu phát hành chưa đồng nghĩa tìm kiếm đã dựng xong.",
          "Contributors need a usable route to their record; engineers need event distinctions. Both must retain that release does not establish a completed search build.",
          "贡献者需可用记录路径，工程师需事件区别，双方都保留发布未证搜索构建完成。",
        ],
        [
          [
            "The released record can be opened before search includes it.",
            "Hồ sơ phát hành mở được trước khi tìm kiếm có nó.",
            "记录可在搜索收录前直链打开。",
          ],
          [
            "Release completion and build completion are different claims.",
            "Hoàn tất phát hành và hoàn tất dựng là nhận định khác.",
            "发布完成与构建完成是不同主张。",
          ],
        ],
      ),
      p(
        [
          "Lịch không là tín hiệu xong",
          "A schedule is not a completion signal",
          "计划不是完成信号",
        ],
        [
          "Scheduled to begin chỉ lúc dự kiến khởi động, không lúc bảo đảm dùng được. Không biến hourly thành hạn làm mới chắc.",
          "Scheduled to begin specifies an expected start, not guaranteed availability. Hourly must not become an assured refresh deadline.",
          "Scheduled to begin为预期开始，不保证可用，每小时不变确定刷新期限。",
        ],
        [
          [
            "A scheduled start does not establish a finishing time.",
            "Lịch bắt đầu không xác nhận lúc xong.",
            "计划开始不确立结束时间。",
          ],
          [
            "An observable completion signal would support the stronger claim.",
            "Tín hiệu hoàn tất quan sát được sẽ hỗ trợ nhận định mạnh hơn.",
            "可观完成信号才支持更强主张。",
          ],
        ],
      ),
      p(
        [
          "Không đủ chứng minh khác chứng minh không thể",
          "Insufficient proof is not impossibility",
          "未足证明不同于不可能",
        ],
        [
          "Vắng kết quả không tự là mất hồ sơ; nhưng lời giải trung gian không chứng minh không thể mất. Giữ hai giới hạn khi trấn an.",
          "An absent result does not alone prove loss; an intermediate-state explanation does not prove loss impossible. Preserve both limits in reassurance.",
          "无结果不单独证丢失，中间态解释也不证不可能丢，安慰须保两界。",
        ],
        [
          [
            "The absent result alone does not establish loss.",
            "Chỉ thiếu kết quả chưa chứng minh mất.",
            "单独无结果不证明丢失。",
          ],
          [
            "The stated conditions do not guarantee that loss can never occur.",
            "Điều kiện đã nêu không bảo đảm chẳng bao giờ mất.",
            "给定条件不保证永不丢失。",
          ],
        ],
      ),
    ],
    vocabulary: [
      [
        "recast",
        "diễn đạt theo khung khác",
        "reformulate for another purpose or audience",
        "重述",
      ],
      [
        "acknowledgement",
        "xác nhận thao tác",
        "a signal that a particular operation was accepted or completed",
        "操作确认",
      ],
      [
        "discovery route",
        "đường tìm thấy",
        "a method by which a record can be found",
        "发现路径",
      ],
      [
        "incorporate",
        "đưa vào",
        "include material within a later result",
        "纳入",
      ],
      [
        "eligible",
        "đủ điều kiện",
        "meeting the stated rule for inclusion",
        "符合条件的",
      ],
      [
        "snapshot",
        "ảnh chụp trạng thái",
        "a representation of content at a defined stage",
        "状态快照",
      ],
      [
        "completion signal",
        "tín hiệu hoàn tất",
        "observable evidence that an operation finished",
        "完成信号",
      ],
      [
        "intermediate",
        "ở giữa các bước",
        "between an initial action and a later outcome",
        "中间的",
      ],
      [
        "assumption",
        "giả định ban đầu",
        "something a reader takes as a starting point",
        "起始假设",
      ],
      [
        "availability",
        "tình trạng có thể dùng",
        "whether material can be accessed",
        "可用性",
      ],
      [
        "operational",
        "thuộc cách vận hành",
        "concerning how stated processes occur",
        "操作性的",
      ],
      [
        "assurance",
        "lời bảo đảm",
        "a statement inviting confidence in an outcome",
        "保证",
      ],
    ],
    questions: [
      c(
        "What does the latest search result reflect in this scenario?",
        [
          "The latest completed build",
          "Every saved private draft",
          "Every release instantly",
          "A guarantee that no record can be missing",
        ],
        0,
        "The operating conditions distinguish release from completed search incorporation.",
      ),
      c(
        "What can a contributor use before search includes a released record?",
        [
          "Its direct link",
          "An unpublished private draft list",
          "A guaranteed hourly finishing time",
          "A claim that the build has already completed",
        ],
        0,
        "Direct-link access precedes search discovery under the given conditions.",
      ),
      c(
        "What does the hourly schedule establish?",
        [
          "Planned starts rather than guaranteed completion times",
          "Immediate inclusion of every later release",
          "A proof that loss is impossible",
          "Approval of all drafts",
        ],
        0,
        "A schedule is not the observable completion signal the stronger claim requires.",
      ),
      {
        ...c(
          "Listen to the audience comparison. What might a visitor infer from no result?",
          [
            "The archive holds no such item",
            "The direct record must be open already",
            "Every draft is public",
            "The engineer has finished every operation",
          ],
          0,
          "The writer needs to address that starting assumption accurately.",
        ),
        skill: "listening",
      },
      c(
        "Why is approved work appears soon inadequate?",
        [
          "It merges distinct stages and adds an unmeasured expectation",
          "It gives a precise measured completion guarantee",
          "It identifies every required actor and signal",
          "It accurately says private drafts are public",
        ],
        0,
        "Approval, release and search are not interchangeable, and soon was not measured.",
      ),
      c(
        "Which reassurance overreaches?",
        [
          "A missing result proves nothing can ever be lost",
          "The result alone does not establish loss",
          "Check the recorded release status",
          "A released item may be available by direct link",
        ],
        0,
        "Rejecting one inference does not establish the opposite universal guarantee.",
      ),
      c(
        "What should audience adaptation preserve?",
        [
          "The underlying condition while changing the explanatory route",
          "Every internal detail for every visitor",
          "A stronger guarantee whenever wording is simpler",
          "An assumption that specialists need no actual event definition",
        ],
        0,
        "Selection changes presentation, not the substance of the condition.",
      ),
      t(
        "Complete with the exact source word: adaptation changes the route, not the underlying ___.",
        "condition",
        "Condition names what must remain accurate across audience versions.",
      ),
    ],
    write: [
      "sentence",
      "A completed release does not establish that the search build has finished.",
    ],
    sound: [
      "Change the explanation, but preserve the underlying condition.",
      [
        "tʃeɪndʒ",
        "ðə",
        "ˌɛkspləˈneɪʃən",
        "bʌt",
        "prɪˈzɜrv",
        "ðə",
        "ˌʌndərˈlaɪɪŋ",
        "kənˈdɪʃən",
      ],
      [
        "Nhấn change và preserve, giữ âm trọng tâm của underlying condition khi đổi đối tượng.",
        "Stress change and preserve, maintaining prominence on underlying condition across audience versions.",
        "重读change、preserve，面向不同受众仍突出underlying condition。",
      ],
    ],
    speak: [
      [
        "Nói hai bản giải thích cho kỹ sư và người góp, giữ cùng điều kiện và không bịa hạn.",
        "Give engineer and contributor explanations preserving the same condition without inventing a deadline.",
        "分别向工程师与贡献者说明，保留相同条件且不编期限。",
      ],
      "For the engineer, I would say that search reflects a completed build, not the release acknowledgement. A record released after the build's content was collected need not appear in that build, and the hourly start schedule does not supply a finishing guarantee. The explanation should identify the operation and observable signal supporting each claim. For the contributor, I would begin with what they can use: a released record can be opened through its direct link while search may not yet include it. They can check recorded release status before reporting a missing result. Neither version should claim that nothing can ever be delayed or lost. An absent result alone is insufficient evidence of loss, but that is not a universal assurance of impossibility. The audiences need different entry points and detail, yet the distinction between completed release and completed search incorporation must survive in both. Simpler wording should make the actual condition clearer rather than quietly replace it with a stronger promise.",
    ],
    extraWriting: {
      prompt: [
        "Viết 210–300 từ gồm hai bản cho người góp và kỹ sư, rồi giải thích điều giữ nguyên qua hai bản.",
        "Write 210–300 words giving contributor and engineer versions, then explain the condition both preserve.",
        "写210至300词，给贡献者与工程师两版，并解释共同保留的条件。",
      ],
      model:
        "For contributors, I would explain that a released record can be opened through its direct link even when search does not yet return it. Search may still reflect an earlier completed build. The next useful step is to check the recorded release status and use the direct link, rather than assume the record is lost. I would avoid appears soon because the scenario supplies no measured finishing time. For engineers, the explanation must retain the separate claims established by release and build completion. A successful release acknowledgement does not prove that search has incorporated the record. A record released after the content for a build was collected need not appear in that build, and scheduled hourly starts are not completion signals. The version should name observable evidence for the operation being discussed. Both accounts should avoid an absolute assurance that loss is impossible. The stated process explains why one absent search result is insufficient evidence of loss, not why every possible problem has been excluded. The public version begins with a usable record and a next check, while the specialist version begins with operational distinctions. This changes the route through the argument without changing its condition. Audience adaptation is successful when each reader can act on an accurate boundary between what has completed and what is merely expected, without needing irrelevant detail or receiving an invented guarantee.",
      limits: [210, 300],
      rubric,
    },
    review: [
      "Nhớ chi tiết kỹ thuật nào phải giữ, chi tiết nào có thể bỏ khi đổi đối tượng và bảo đảm nào chưa được cho.",
      "Recall which technical condition must survive, which detail can be omitted and which guarantee was never supplied.",
      "回想哪项技术条件须保留、哪项细节可省、哪种保证从未提供。",
    ],
  },
  {
    title: [
      "Phá thế chỉ có hai đường mà vẫn giữ khan hiếm",
      "Beyond a false dilemma without wishing away scarcity",
      "突破虚假两难而不抹去资源稀缺",
    ],
    primarySkill: "listening",
    text: `At a fictional arts meeting, the festival chair says that the town must either accept a sponsor's branding package or cancel the festival. The planned full programme costs twelve thousand dollars, while eight thousand is already secured. The sponsor offers the missing four thousand in exchange for prominent branding on the main stage and publicity. The chair's argument is urgent because a decision is needed before bookings close. It is also framed around a question the meeting has not clearly separated: preserving the full programme or holding any viable festival.

Source A is the current budget. It supports the chair's account of the gap for the unchanged programme. It does not establish that the full plan is the only feasible version of the event. Source B contains an organizer's confirmed estimate for a smaller two-afternoon programme costing eight thousand dollars, using the same booked site but fewer performances and no additional stage lighting. That option fits secured funds, although it would offer fewer performance opportunities and a different experience for audiences.

A third proposal suggests keeping the full programme and replacing sponsorship with public donations. It has attracted five hundred dollars in confirmed pledges, not the four thousand required. Future support is possible, but enthusiasm cannot be entered in the budget as money already secured. A challenge to the chair would therefore be incomplete if it simply announced that the community could pay instead. The relevant distinction is between an evidenced alternative and a hoped-for resource.

The smaller programme exposes the either-or frame as incomplete when the goal is a viable festival. It does not show that there is a costless route to the unchanged programme. For that narrower goal, the chair has identified a real funding problem. A careful response should state which goal it is revising and acknowledge the loss involved, rather than quietly exchange full festival for any festival and claim to have solved exactly the same question.

The branding issue also needs specification. One speaker calls any sponsor presence a sale of the town's cultural identity; another calls all objections hostility to local business. Neither description distinguishes prominent stage branding from smaller acknowledgement, or explores whether the sponsor will negotiate. There is no confirmed offer on different terms. Asking about one is a useful next action, but it must not be described as an agreement that already closes the gap.

The chair notes that several performers expected the larger programme. The organizer's earlier public schedule was marked provisional, yet reducing it would still affect people who planned around it. A qualified alternative should explain that consequence, consult those affected and decide how remaining places will be allocated. Calling the proposal provisional cannot make disappointment or lost opportunity disappear. Equally, acknowledging those costs does not establish that cancellation is the only responsible response.

A defensible recommendation could support the affordable smaller version unless a verified acceptable offer is available by the booking deadline. It would name the changed scope, the confirmed budget and the consequences of fewer performances, while treating donation growth and negotiated branding as unresolved possibilities. The recommendation should also identify who will verify a late offer, so an attractive last-minute suggestion does not bypass the conditions already applied to the confirmed options. The point of exposing a false dilemma is to improve the choice set honestly. It should neither preserve an artificially narrow frame nor produce an imaginary abundance in which every valued feature survives without funding.`,
    vi: "Ở cuộc họp nghệ thuật giả định, chủ tịch nói thị trấn chỉ có nhận gói thương hiệu tài trợ hoặc hủy lễ hội. Chương trình đầy đủ tốn 12.000, đã có 8.000; nhà tài trợ cho 4.000 còn thiếu đổi logo nổi bật trên sân khấu và quảng bá. Cần quyết trước hạn đặt chỗ, nhưng chưa tách giữ chương trình đầy với tổ chức lễ hội khả thi bất kỳ. Nguồn A ngân sách xác nhận khoảng thiếu của kế hoạch giữ nguyên, không chứng minh chỉ có bản đầy là làm được. Nguồn B ước tính đã xác nhận cho hai chiều nhỏ hơn giá 8.000, cùng địa điểm đã đặt, ít tiết mục và không thêm đèn sân khấu. Đủ tiền nhưng ít cơ hội diễn, trải nghiệm khác. Đề xuất ba giữ đủ bằng quyên góp mới có 500 cam kết chắc, không phải 4.000; ủng hộ tương lai không là tiền có sẵn. Phản đối chỉ nói cộng đồng trả thay chưa đủ; phải tách lựa chọn có chứng cứ với nguồn hy vọng. Bản nhỏ làm hai đường chưa đủ nếu mục tiêu lễ hội khả thi, nhưng không cho cách miễn phí giữ nguyên. Với mục tiêu hẹp đầy chương trình, thiếu tài trợ là thật. Đáp phải nói đổi mục tiêu nào và chịu mất gì, không âm thầm đổi rồi nhận giải đúng câu cũ. Thương hiệu cũng cần rõ: gọi mọi logo là bán bản sắc hay mọi phản đối là ghét kinh doanh đều không phân sân khấu lớn với ghi nhận nhỏ hay khả năng thương lượng. Chưa có đề nghị khác đã xác nhận, hỏi là bước tới chứ chưa thỏa thuận lấp thiếu. Chủ tịch nhắc nghệ sĩ trông chương trình lớn; lịch công khai trước ghi tạm, nhưng giảm vẫn ảnh hưởng người đã lên kế hoạch. Bản thay phải giải hậu quả, hỏi người bị tác động và chia chỗ còn lại; chữ tạm không làm thất vọng hay cơ hội mất biến mất, công nhận cũng chưa chứng minh chỉ hủy mới có trách nhiệm. Có thể đề nghị chọn bản nhỏ đủ tiền trừ khi có gói chấp nhận được xác minh trước hạn đặt; nêu quy mô đổi, ngân sách chắc, ít tiết mục, coi quyên góp tăng và đổi logo còn chờ. Đề nghị còn nên nêu ai xác minh gói đến muộn để ý hấp dẫn phút chót không bỏ qua điều kiện đã áp cho lựa chọn chắc. Vạch hai đường giả để cải thiện lựa chọn trung thực, không giữ khung quá hẹp hay bịa dư dả giữ mọi thứ không cần tiền.",
    zh: "虚构艺术会议主席说要么接受赞助品牌包，要么取消节庆。完整计划一万二千美元，已筹八千，赞助者提供缺口四千换主舞台及宣传显著标识，须订场截止前决定。但保持完整与举办任何可行节庆未被区分。来源A预算支持原案缺口，不证明原案唯一可行；来源B确认较小两下午版八千，用同已订场地、减表演不加舞台灯，钱足但机会与体验减少。第三方案保原案靠公众捐款，目前仅五百确定承诺，未来热情不入已筹预算，单说社区可付不足以反驳，须分有证替代与希望资源。若目标可行节庆，小版使二选不穷尽，但未显示无成本保原计划；对完整原案的窄目标，主席资金问题确实。回应应说修改何目标及何损失，不暗换完整为任意后称解同题。品牌问题也须具体，有人称任何赞助都是卖文化身份，有人称反对者仇本地商，均未分舞台大标与小致谢，也未探谈判；目前无不同条款确认，询问是有用下一步而非已填缺口协议。演员曾期待大节目，旧公开表虽标暂定，缩减仍影响按它计划者，须说明后果、咨询并决定余位分配；暂定不消失望与机会损失，承认成本也不证明取消唯一负责。合理可选已负担小版，除非截止前有核实且可接受方案，明确范围变化、确定预算、少表演后果，把捐增长与品牌谈判视未决。还应指明谁核实迟来方案，防止临时诱人建议绕开已对确定选项适用的条件。指出假两难是诚实改善选择，不保过窄框，也不制造无资金仍保所有好处的想象丰裕。",
    objectives: [
      [
        "Chỉ ra khung hai lựa chọn chưa đủ theo đúng mục tiêu đang xét.",
        "Identify an incomplete binary relative to the goal actually being considered.",
        "相对于实际目标识别未穷尽的二分。",
      ],
      [
        "Đề xuất lựa chọn có chứng cứ mà giữ chi phí và nguồn chưa chắc.",
        "Construct an evidenced alternative retaining costs and unsecured resources.",
        "构造有证替代，同时保成本与未确定资源。",
      ],
    ],
    points: [
      p(
        [
          "Mục tiêu phải được gọi tên",
          "Name the goal being changed",
          "明确被改变的目标",
        ],
        [
          "Có lựa chọn lễ hội nhỏ không chứng minh giữ được nguyên chương trình. Thừa nhận đổi quy mô mới phản biện đúng và kiểm được.",
          "A smaller festival does not prove the unchanged programme is affordable. Acknowledging the changed scope makes the challenge precise.",
          "小节庆不证原案可负担，承认范围变化才使反驳准确。",
        ],
        [
          [
            "The binary is incomplete for a viable festival, not necessarily for the unchanged plan.",
            "Hai đường chưa đủ cho lễ hội khả thi, chưa chắc cho kế hoạch giữ nguyên.",
            "对可行节庆二分不全，对原案未必如此。",
          ],
          [
            "The alternative changes the scope and carries a loss.",
            "Phương án đổi quy mô và có mất mát.",
            "替代改变范围且有损失。",
          ],
        ],
      ),
      p(
        [
          "Nguồn hy vọng không là tiền chắc",
          "Hoped-for resources are not secured money",
          "希望资源不是确定资金",
        ],
        [
          "500 cam kết chưa là 4.000. Đàm phán cũng chưa thành tài trợ mới; gọi đúng trạng thái trước khi tính thiếu đã giải.",
          "Five hundred pledged is not four thousand secured. Negotiation is not a new offer; preserve status before calling the gap resolved.",
          "五百承诺不等于四千已筹，谈判不等于新报价，先保状态再称填缺。",
        ],
        [
          [
            "Donation growth remains possible but unconfirmed.",
            "Quyên góp tăng còn có thể nhưng chưa chắc.",
            "捐款增长可能但未确认。",
          ],
          [
            "A verified offer must arrive before the booking deadline.",
            "Gói xác minh phải đến trước hạn đặt.",
            "核实方案须截止前到。",
          ],
        ],
      ),
      p(
        ["Giữ chi phí xã hội", "Retain the social cost", "保留社会成本"],
        [
          "Dù lịch tạm, người diễn có thể mất dịp đã lên kế hoạch. Nêu tham vấn và cách chia, không dùng nhãn tạm để xóa hệ quả.",
          "Even a provisional schedule can shape performers' plans. State consultation and allocation rather than using provisional to erase consequences.",
          "暂定表也塑造演员计划，须说明咨询分配，不借暂定抹后果。",
        ],
        [
          [
            "Fewer performances mean fewer opportunities.",
            "Ít tiết mục nghĩa ít cơ hội.",
            "少表演即少机会。",
          ],
          [
            "The smaller plan is affordable, not costless in every sense.",
            "Bản nhỏ đủ tiền, không phải mọi mặt miễn phí.",
            "小版可负担，不是各方面无成本。",
          ],
        ],
      ),
    ],
    vocabulary: [
      [
        "false dilemma",
        "thế chỉ hai đường giả",
        "a choice frame that omits relevant feasible alternatives",
        "虚假两难",
      ],
      [
        "viable",
        "khả thi để tồn tại",
        "capable of operating within stated conditions",
        "可行的",
      ],
      [
        "secured funds",
        "tiền đã chắc",
        "resources already confirmed as available",
        "已筹确定资金",
      ],
      [
        "pledge",
        "cam kết đóng góp",
        "a stated commitment to provide support",
        "捐款承诺",
      ],
      [
        "branding",
        "gắn thương hiệu",
        "visible identification with a sponsor or organization",
        "品牌展示",
      ],
      [
        "acknowledgement",
        "lời ghi nhận tài trợ",
        "a recognition of support",
        "致谢",
      ],
      ["scope", "quy mô phạm vi", "the range of what a plan includes", "范围"],
      [
        "provisional",
        "tạm, còn điều chỉnh",
        "not yet a final settled arrangement",
        "暂定的",
      ],
      [
        "exhaustive",
        "bao hết lựa chọn",
        "covering all relevant possibilities",
        "穷尽的",
      ],
      [
        "scarcity",
        "sự khan hiếm",
        "limited resources requiring choices",
        "稀缺",
      ],
      ["abundance", "sự dư dả", "more than enough available resources", "丰裕"],
      [
        "qualified alternative",
        "lựa chọn có điều kiện và giới hạn",
        "an option with explicit dependencies and costs",
        "有限定替代",
      ],
    ],
    questions: [
      c(
        "What gap exists for the unchanged full programme?",
        [
          "Four thousand dollars",
          "Five hundred dollars",
          "Eight thousand dollars",
          "Twelve thousand dollars after all funding",
        ],
        0,
        "Twelve thousand required minus eight thousand secured leaves four thousand.",
      ),
      c(
        "Which evidenced option makes the binary incomplete for any viable festival?",
        [
          "The confirmed eight-thousand-dollar smaller programme",
          "Unspecified future donations for the full programme",
          "An already-agreed smaller sponsor logo",
          "A costless unchanged festival",
        ],
        0,
        "The smaller version is confirmed affordable but changes the offering.",
      ),
      c(
        "Why is simply saying the community can pay inadequate?",
        [
          "Only five hundred is confirmed against a four-thousand gap",
          "No one may ever donate",
          "The smaller programme costs nothing",
          "The sponsor has already withdrawn",
        ],
        0,
        "Hoped-for support cannot be treated as secured funding.",
      ),
      {
        ...c(
          "Listen to the goal distinction. What does the smaller plan fail to preserve?",
          [
            "The full unchanged programme",
            "Any viable event at all",
            "The already-secured money",
            "The need to make a decision",
          ],
          0,
          "A change of scope must be acknowledged rather than presented as solving the same narrow goal.",
        ),
        skill: "listening",
      },
      c(
        "What is known about an offer with different branding terms?",
        [
          "It has not been confirmed",
          "It already fills the gap",
          "It is necessarily impossible",
          "It has been signed by all performers",
        ],
        0,
        "Negotiating is a possible action, not an agreement already available.",
      ),
      c(
        "Why does provisional not eliminate consequences?",
        [
          "People may have planned around the earlier schedule",
          "Every provisional plan is a guaranteed contract",
          "Fewer performances always affect no one",
          "The budget becomes unlimited",
        ],
        0,
        "The text avoids inventing a legal guarantee while preserving practical costs.",
      ),
      c(
        "Which recommendation respects both alternatives and scarcity?",
        [
          "Use the affordable smaller version unless an acceptable verified offer arrives in time",
          "Keep every feature on unconfirmed donations",
          "Cancel because no smaller version exists",
          "Call all sponsor objections hostility",
        ],
        0,
        "The bounded recommendation names scope, funds, deadline and consequences.",
      ),
      t(
        "Complete with the exact source word: exposing a false dilemma should improve the choice set ___.",
        "honestly",
        "Honestly excludes both an artificially narrow frame and imaginary abundance.",
      ),
    ],
    write: [
      "sentence",
      "The alternative is feasible only with its changed scope made explicit.",
    ],
    sound: [
      "A wider choice set does not remove the resource limit.",
      [
        "ə",
        "ˈwaɪdər",
        "tʃɔɪs",
        "sɛt",
        "dʌz",
        "nɑt",
        "rɪˈmuv",
        "ðə",
        "ˈrisɔrs",
        "ˈlɪmɪt",
      ],
      [
        "Nhấn wider và limit để vừa mở lựa chọn vừa giữ ràng buộc thật.",
        "Stress wider and limit to expand alternatives without erasing constraints.",
        "重读wider、limit，扩选择而不抹约束。",
      ],
    ],
    speak: [
      [
        "Phản biện hai đường tài trợ/hủy, nêu mục tiêu đổi và lựa chọn đủ tiền với chi phí.",
        "Challenge sponsor-or-cancel, naming the goal change and an affordable option with its costs.",
        "反驳赞助或取消二选，说明目标变化及可负担方案的成本。",
      ],
      "The chair identifies a real four-thousand-dollar gap for the unchanged full programme. However, sponsor or cancellation is not exhaustive if the goal is any viable festival: the confirmed two-afternoon version costs the eight thousand already secured. I would support that smaller version unless an acceptable verified funding offer arrives before the booking deadline. This is a change of scope, not a costless way to preserve every performance. The loss of opportunities should be explained and discussed with affected performers, even though the earlier schedule was provisional. The donation proposal currently has only five hundred in confirmed pledges, and different branding terms have not been agreed. Both can be explored without being entered as secured resources. The response should therefore widen the choice set while preserving the actual budget, deadline and social costs. It should also distinguish objections to particular prominent branding from a general rejection of local business, rather than replace one false binary with another.",
    ],
    extraWriting: {
      prompt: [
        "Viết 210–300 từ phá khung hai đường, phân biệt mục tiêu và đề xuất phương án có chứng cứ, giữ chi phí.",
        "Write 210–300 words challenging the binary, distinguishing goals and proposing an evidenced alternative with costs retained.",
        "写210至300词质疑二分，区分目标并提出保成本的有证替代。",
      ],
      model:
        "The chair's argument is incomplete if the question is whether any viable festival can take place. Source A confirms that the full twelve-thousand-dollar programme lacks four thousand, but Source B supplies an affordable two-afternoon version costing the eight thousand already secured. This does not reveal a costless way to retain the unchanged programme. It changes the scope and reduces performance opportunities, so the response should acknowledge that it is answering a wider question. I recommend the smaller version unless a verified acceptable offer arrives before bookings close. The donation proposal has only five hundred dollars in confirmed pledges, while a negotiated branding arrangement is not yet an offer. Exploring them is reasonable; counting them as secured funds is not. The branding debate also needs precision, since concern about a prominent stage identity is not automatically opposition to every form of business acknowledgement. Before reducing the programme, organizers should explain the consequences to performers, discuss affected plans and state how remaining opportunities will be allocated. Provisional wording does not erase the practical expectations people formed. The choice can therefore be widened without pretending that every valued feature survives. A defensible alternative retains the budget, deadline and costs while separating existing evidence from hoped-for resources. Exposing a false dilemma should produce a more honest decision, not an imaginary abundance that makes the difficult parts disappear.",
      limits: [210, 300],
      rubric,
    },
    review: [
      "Nhớ khung hai đường thiếu ở mục tiêu nào, và điều gì vẫn thiếu cho kế hoạch đầy đủ.",
      "Recall for which goal the binary is incomplete and what remains missing for the full plan.",
      "回想对何目标二分不全、原完整计划仍缺什么。",
    ],
  },
  {
    title: [
      "Trả lời khi lời trích bị hiểu là tán thành",
      "Responding when quotation is mistaken for endorsement",
      "回应把引语误当赞同的阅读",
    ],
    text: `A fictional student magazine publishes a column about a revised application process. The column opens with the service director's statement that the one-page form puts people first. It then describes an applicant being asked for four separate attachments before the form can be accepted. The columnist, Inez, comments that everything important now fits in the attachments. Later, she praises a desk volunteer who patiently explains the sequence. The column's target is the gap between the headline promise of simplicity and the work an applicant still has to do.

When the magazine promotes the column, it extracts puts people first as a large quotation beside Inez's name. The director's attribution is missing from that display. A reader writes that Inez appears to endorse the new process and to believe applicants should be grateful for extra paperwork. The reader also cites everything important now fits in the attachments as if it were a straightforward statement of the columnist's policy preference. The misunderstanding has a textual route: extraction has altered whose voice seems to be speaking and removed the relation that gives the later sentence its ironic force.

In the full column, the director's words are reported speech, not automatically the columnist's endorsement. Inez places them beside the attachment requirement so that they can be tested against a particular experience. The comment about where important things fit echoes the institution's emphasis on one page while directing attention to the displaced work. Its surface neatness is part of the criticism. To say that Inez supports more paperwork would require evidence beyond the presence of that sentence, especially when its immediate context describes what the applicant must still gather.

That does not mean every positive evaluation in the column is merely ironic. The patient explanation receives specific approval. Inez can value the volunteer's help without declaring the whole process simple. Nor does the attachment account establish that every part of the revision is useless. The text gives enough information to challenge a headline claim, not a complete evaluation of all previous and current requirements. A response should preserve those limits instead of escalating a correction into a wider claim the column has not supported.

The editor asks Inez to answer the reader. One draft begins by saying that anyone reading carefully would have understood the joke. This would ignore the magazine's own unattributed display and turn a correctable presentation problem into a judgment of the reader. Another draft apologizes for recommending the process, which would accept an endorsement Inez did not make. An adequate reply needs a more exact object: it can acknowledge that the extract was misleading, restore the director's voice and explain the ironic relation without pretending the reader invented the confusion.

Inez's revised reply therefore distinguishes three things: the director's quoted assurance, the columnist's critical echo and the genuine praise of the volunteer. She asks the editor to restore attribution in the display and link the quotation to the passage about attachments. The reply does not have to prove that all reasonable readers will hear the same tone. It should make the relevant evidence available and correct the specific implication created by the promotion.

This is a practical problem of quotation as well as interpretation. Words can remain unchanged while attribution, placement and surrounding detail alter what a reader reasonably takes them to endorse. Correcting the record requires more than insisting that a sentence was copied accurately. It requires examining the relation between voices and the responsibility of the person who selects and displays them.`,
    vi: "Tạp chí sinh viên giả định đăng cột của Inez về đăng ký sửa đổi. Mở bằng lời giám đốc rằng biểu mẫu một trang đặt người lên trước, rồi kể người xin phải nộp bốn đính kèm mới nhận mẫu. Inez bình rằng mọi điều quan trọng nay vừa trong đính kèm; sau khen tình nguyện viên kiên nhẫn giải thứ tự. Đích là khoảng hứa đơn giản với việc người xin vẫn làm. Quảng bá lấy puts people first in lớn cạnh tên Inez, mất nguồn giám đốc. Độc giả viết tưởng Inez tán thành và muốn người ta biết ơn giấy tờ thêm, còn lấy câu mọi thứ vừa đính kèm như sở thích chính sách thật. Hiểu nhầm có đường văn bản: tách trích đổi giọng có vẻ nói và bỏ quan hệ tạo mỉa. Trong toàn cột, giám đốc là lời thuật, chưa là Inez đồng ý; đặt cạnh yêu cầu đính kèm để kiểm bằng trải nghiệm. Bình luận lặp nhấn một trang nhưng chỉ việc bị dời sang chỗ khác, bề mặt gọn chính là phê. Nói Inez ủng hộ giấy thêm cần chứng cứ khác, nhất là ngữ cảnh kể thứ còn phải gom. Không vì thế mọi khen đều mỉa: giải kiên nhẫn được khen thật, quý trợ giúp không tuyên bố toàn quy trình đơn giản; kể đính kèm cũng chưa chứng minh mọi sửa vô ích. Chỉ đủ chất vấn tiêu đề, chưa đánh giá toàn yêu cầu cũ mới. Trả lời phải giữ giới hạn, không biến sửa hiểu lầm thành đòi lớn hơn. Bản nháp đáp ai đọc kỹ cũng hiểu đùa sẽ bỏ lỗi trích không nguồn của tạp chí và xét người đọc; bản xin lỗi vì khuyên quy trình lại nhận tán thành không hề có. Đáp đúng cần đối tượng chính xác: nhận mẩu trích gây hiểu, trả giọng giám đốc, giải quan hệ mỉa mà không nói độc giả tự bịa. Bản sửa phân ba: bảo đảm được trích của giám đốc, tiếng vọng phê của người viết, khen thật tình nguyện viên; đề nghị biên tập trả nguồn ở trích lớn và nối đoạn đính kèm. Không cần chứng minh mọi người hợp lý nghe một giọng, mà đưa chứng cứ và sửa hàm ý cụ thể của quảng bá. Đây là việc trích lẫn đọc: từ giữ nguyên nhưng nguồn, vị trí, chi tiết quanh đổi điều độc giả hợp lý tưởng được tán thành. Sửa hồ sơ không chỉ bảo câu chép đúng, cần xem quan hệ giọng và trách nhiệm người chọn, trưng lời.",
    zh: "虚构学生杂志刊登伊内兹专栏谈申请流程修改。开头引服务主任称一页表以人为先，后写申请者仍须四份附件，作者评重要东西如今全放附件，之后真赞志愿者耐心解释步骤。目标是简单标题与申请者实际工作之差。杂志推广把以人为先大字置作者名旁，漏主任归属；读者以为作者赞流程、要申请者感激额外文件，还把重要东西放附件当直陈政策偏好。误读有文本路径：提取改似乎谁说话，并删后句反讽所需关系。全篇中主任是转述声，不自动是作者认可；与附件并置是用经历检验保证，评论回声一页整洁却指被转移工作，表面利落本身为批评。说作者支持更多文件须另证，邻文恰描述仍要搜集什么。但正面评价非全反话，耐心说明确实获赞，认可志愿帮助不宣整体简单，附件叙述亦不证所有修改无用；来源足以质疑标题，非旧新要求完整评估。回复需保界限，不把纠误升级。编辑请答读者，一稿说细读就懂笑话，会忽略杂志自身无归属展示，转成评价读者；另一稿为推荐流程道歉，又接受未作的认可。合适回复应准确指对象：承认摘句误导、恢复主任声音、解释反讽关系，不装读者凭空困惑。修订分主任引述保证、作者批评回声与志愿者真赞，请编辑恢复归属并连接附件段，无须证明所有合理读者同听语调，只需给证据并修推广产生的具体暗示。这是引语实践也关解释，字不改，归属位置周边可改合理读者所认赞同。纠记录不只坚持逐字复制准确，还须查声音关系及选择展示者责任。",
    objectives: [
      [
        "Tách người được trích, lời vọng mỉa và khen thật trong cùng cột.",
        "Separate quoted voice, ironic echo and genuine praise within one column.",
        "区分同篇引述声音、反讽回声与真赞。",
      ],
      [
        "Viết hồi đáp sửa hàm ý sai mà không nhận tán thành chưa nói hoặc đổ độc giả.",
        "Write a reply correcting false endorsement without accepting it or blaming the reader.",
        "回复纠正虚假认可，不认未作赞同也不责读者。",
      ],
    ],
    points: [
      p(
        [
          "Nguồn giọng không tự còn khi trích",
          "Voice attribution does not survive extraction automatically",
          "提取不自动保留声音归属",
        ],
        [
          "Lời puts people first của giám đốc xuất hiện trong cột để được kiểm, không là khẩu hiệu Inez. Trích cạnh tên tác giả mà bỏ nguồn làm đổi hàm ý.",
          "The director's puts people first appears for examination, not as Inez's slogan. Displaying it beside her name without attribution changes its implication.",
          "主任的以人为先被检验，非作者口号；去归属置作者名旁会改暗示。",
        ],
        [
          [
            "The director says the form puts people first.",
            "Giám đốc nói mẫu đặt người lên trước.",
            "主任说表格以人为先。",
          ],
          [
            "The columnist reports that assurance and tests it against the attachments.",
            "Người viết thuật bảo đảm rồi kiểm với đính kèm.",
            "作者转述保证并用附件检验。",
          ],
        ],
      ),
      p(
        [
          "Tiếng vọng giữ đối tượng phê",
          "An echo retains its critical object",
          "回声保留批评对象",
        ],
        [
          "Câu về vừa vào đính kèm lặp logic một trang để lộ việc bị dời, không nhất thiết khuyên cần thêm giấy. Nêu chính quan hệ tạo mỉa.",
          "The attachments sentence echoes the one-page logic to expose displaced work, not necessarily recommend more paperwork. Name the relation creating irony.",
          "附件句回声一页逻辑以揭转移工作，并非推荐多文件；须说出反讽关系。",
        ],
        [
          [
            "The surface neatness points to work moved elsewhere.",
            "Gọn bề mặt chỉ việc chuyển sang chỗ khác.",
            "表面整洁指向被移往别处的工作。",
          ],
          [
            "An ironic echo is not a straightforward policy endorsement.",
            "Tiếng vọng mỉa không là tán thành chính sách thẳng.",
            "反讽回声不是直陈政策认可。",
          ],
        ],
      ),
      p(
        [
          "Nhận lỗi trình bày chính xác",
          "Acknowledge the actual presentation fault",
          "承认实际呈现问题",
        ],
        [
          "Có thể xin lỗi trích thiếu nguồn mà không xin lỗi vì ý không viết. Giải phần mỉa, giữ lời khen giúp đỡ, không coi người đọc kém.",
          "One can acknowledge an unattributed extract without apologizing for an opinion not expressed. Explain irony, retain praise of help and avoid judging the reader.",
          "可承认无归属摘句，不为未说意见道歉；解释反讽、保帮助之赞、不贬读者。",
        ],
        [
          [
            "The display made the director's words appear to be mine.",
            "Bố trí khiến lời giám đốc như lời tôi.",
            "展示使主任话似我的话。",
          ],
          [
            "We should restore the attribution and relevant context.",
            "Nên trả nguồn và ngữ cảnh liên quan.",
            "应恢复归属与相关语境。",
          ],
        ],
      ),
    ],
    vocabulary: [
      [
        "reported voice",
        "giọng được thuật",
        "the words of a speaker represented within another text",
        "转述声音",
      ],
      [
        "endorsement",
        "tán thành",
        "approval presented as one's own position",
        "认可",
      ],
      [
        "ironic echo",
        "lời vọng có mỉa",
        "repetition whose context distances the writer from the original claim",
        "反讽回声",
      ],
      [
        "pull quote",
        "trích nổi bật",
        "a selected sentence displayed prominently",
        "醒目摘句",
      ],
      [
        "extraction",
        "việc tách câu khỏi văn bản",
        "selection detached from surrounding material",
        "提取",
      ],
      [
        "conflate",
        "nhập làm một",
        "treat distinct voices or claims as identical",
        "混同",
      ],
      [
        "attribution",
        "nguồn người nói",
        "identification of who said the quoted words",
        "归属",
      ],
      [
        "rectify",
        "sửa cho đúng",
        "correct a misleading record or implication",
        "纠正",
      ],
      [
        "implication",
        "hàm ý",
        "what an arrangement of words leads readers to infer",
        "暗示",
      ],
      [
        "displaced work",
        "việc bị chuyển chỗ",
        "effort moved outside the supposedly simplified part",
        "被转移工作",
      ],
      [
        "straightforward",
        "theo nghĩa thẳng",
        "direct rather than contextually ironic",
        "直陈的",
      ],
      [
        "escalate",
        "nâng lên mạnh hơn",
        "expand a claim beyond the immediate issue",
        "升级",
      ],
    ],
    questions: [
      c(
        "Whose assurance opens the column?",
        [
          "The service director's",
          "Inez's own policy recommendation",
          "The desk volunteer's complaint",
          "The reader's original proposal",
        ],
        0,
        "The full column attributes the claim to the director.",
      ),
      c(
        "What makes the promotional display misleading?",
        [
          "The director's attribution is removed beside Inez's name",
          "It accurately labels every voice",
          "It adds all attachment context",
          "The sentence's spelling alone is changed",
        ],
        0,
        "Unchanged words can gain a different apparent endorsement through placement.",
      ),
      c(
        "What is the critical function of the attachments sentence?",
        [
          "It echoes simplicity while exposing work moved outside the form",
          "It unambiguously demands more paperwork",
          "It proves every revision useless",
          "It records the director checking the forms",
        ],
        0,
        "Its ironic force arises from the one-page claim and separate requirements.",
      ),
      {
        ...c(
          "Listen to the column's positive detail. Who receives specific praise?",
          [
            "The patient desk volunteer",
            "Every aspect of the new process",
            "The promotional extract's missing label",
            "The policy of adding documents",
          ],
          0,
          "Praise of helpful explanation is genuine without endorsing the whole process.",
        ),
        skill: "listening",
      },
      c(
        "Why is anyone careful would understand an inadequate reply?",
        [
          "It ignores the magazine's display problem and judges the reader",
          "It correctly accepts every inference",
          "It restores the missing attribution",
          "It identifies the exact publication fault",
        ],
        0,
        "The misunderstanding has a textual route the publisher helped create.",
      ),
      c(
        "Why should Inez not apologize for recommending the process?",
        [
          "That would accept an endorsement she did not make",
          "No presentation fault occurred",
          "Every apology proves the whole column false",
          "The volunteer gave no help",
        ],
        0,
        "A precise acknowledgement concerns the misleading extract rather than an invented opinion.",
      ),
      c(
        "Which action best corrects the implication?",
        [
          "Restore the director's attribution and link the attachment context",
          "Keep only praise and remove every other detail",
          "Claim all readers lack irony",
          "Invent an impact study",
        ],
        0,
        "The repair restores relations between voices and evidence.",
      ),
      t(
        "Complete with the exact source word: correcting the record requires examining the relation between ___.",
        "voices",
        "Voices distinguishes who speaks, what is echoed and what the columnist actually values.",
      ),
    ],
    write: [
      "sentence",
      "The extract reports the director's assurance rather than the columnist's endorsement.",
    ],
    sound: [
      "The words are quoted; the endorsement is not established.",
      [
        "ðə",
        "wɜrdz",
        "ɑr",
        "ˈkwoʊtɪd",
        "ðə",
        "ɪnˈdɔrsmənt",
        "ɪz",
        "nɑt",
        "ɪˈstæblɪʃt",
      ],
      [
        "Ngắt dấu chấm phẩy, nhấn quoted và not established để tách có lời với có tán thành.",
        "Pause at the semicolon and stress quoted and not established to separate presence from endorsement.",
        "分号停，突出quoted、not established，区分出现与认可。",
      ],
    ],
    speak: [
      [
        "Trả lời độc giả: nhận lỗi trích thiếu nguồn, phân ba giọng và nêu sửa cụ thể.",
        "Reply to the reader, acknowledging extraction, separating three voices and naming a correction.",
        "回应读者，承认摘句问题，分三种声音并提出修正。",
      ],
      "Thank you for explaining how the promotional extract appeared. Without the director's attribution, puts people first beside my name could make it sound like my own endorsement. In the full column, those are the director's words, placed against an applicant's need to gather four attachments. My comment that important things now fit in the attachments echoes the one-page promise to question where the work has gone; it is not a recommendation for more paperwork. The praise of the patient volunteer is different and should remain genuine. Helpful explanation does not make the whole process simple, and the column does not provide a complete evaluation of every revision. I have asked the editor to restore the quoted speaker and connect the display to the relevant passage. I would not blame a reader for missing a relation that our extract removed, or apologize for endorsing a policy I did not endorse. The correction should address the actual implication created.",
    ],
    extraWriting: {
      prompt: [
        "Viết hồi đáp 210–300 từ cho độc giả, nhận chính xác lỗi trình bày, tách ba giọng và nêu cách sửa.",
        "Write a 210–300-word reply acknowledging the actual presentation fault, separating three voices and proposing a correction.",
        "写210至300词答读者，准确承认呈现问题，分三声音并提修正。",
      ],
      model:
        "Thank you for writing about the impression created by the magazine's promotion. The phrase puts people first was the service director's assurance quoted at the start of my column. Displaying it beside my name without that attribution could make it appear to be my own endorsement, and the extract should be corrected. In the full text, the director's words are placed beside the requirement for four attachments. My comment that everything important now fits in the attachments echoes the one-page promise to question whether effort has merely moved elsewhere. It does not recommend additional paperwork. A separate evaluation praises the volunteer who patiently explains the sequence, and that approval is genuine. Recognizing helpful work does not mean the whole process is simple, just as the attachment example does not establish that every element of the revision is useless. The column is more limited than either of those conclusions. I have asked the editor to restore the director's attribution and link the displayed words to their relevant context. A reply claiming that any careful reader should hear the irony would ignore the relation our own extract removed. Equally, apologizing for recommending the process would accept an opinion I did not express. The appropriate correction concerns quotation and apparent endorsement. It should make the evidence and voices clear rather than ask readers to rely on an unsupported assurance about what I secretly intended.",
      limits: [210, 300],
      rubric,
    },
    review: [
      "Nhớ lời ai, mỉa hướng gì, khen thật gì và lỗi trích nào phải sửa.",
      "Recall whose words, the ironic target, the genuine praise and the extraction fault to correct.",
      "回想谁的话、反讽对象、真赞何处与须纠的摘句问题。",
    ],
  },
  {
    title: [
      "Đọc văn chương cùng số liệu mà không ép cùng một chứng cứ",
      "Reading literary and analytical evidence without flattening either",
      "并读文学与分析证据而不压平任一方",
    ],
    text: `A fictional reading-room committee is considering earlier evening closure. It receives two different kinds of text. Source A is an original prose piece by Sera, a visitor who often arrives after work. Source B is a short usage report prepared for the committee. The question is not which genre deserves to count as real evidence in every situation. It is what each can support, where the claims differ and how a recommendation can acknowledge both without enlarging either.

Sera writes that her day begins when the clocks on the reading tables are nearly finished. She arrives with work still clinging to her coat and opens a book at a window that seems to keep a little evening for her. There is rarely a crowd. Yet the final chair, she says, is not an empty place waiting for a better use; it is the part of the town where she can stop being in the way. When the room closes, the page stays open in her mind, but the desk has gone. The piece gives access the shape of a particular experience rather than a count of everyone who might need it.

The report records thirty entries during the final two hours on six observed evenings, compared with ninety entries during the preceding two hours on those same evenings. It calls late use lower in that observation window. It does not identify unique visitors, ask why people arrived then or include evenings outside the sample. Nor does it calculate staffing savings from an earlier closure. The committee would need separate information about actual staffing arrangements before turning a change in opening time into a confirmed financial saving.

An initial response uses the report to dismiss Sera's piece as one person's feeling against objective demand. That formulation confuses the question each source answers. The counts describe recorded use; the prose describes what a particular opportunity means in a life. Low use can be relevant to resource allocation without making each remaining user's need negligible. Conversely, the force of the prose does not prove that every late visitor shares Sera's experience or that all present hours can be retained without a resource decision.

Its images also require interpretation rather than conversion into literal findings. A window keeping evening gives time and place an active role in the experience. The desk going away describes the loss of usable space, not evidence that staff physically remove the furniture after closing. Such images can make a cost visible that an entry count leaves unmeasured. A response should explain that contribution without pretending the piece supplies a representative survey or a staffing estimate.

The committee could seek further observations across a wider range of evenings and invite accounts from late users and people unable to attend. A limited retained evening might be tested if staffing can be confirmed, with the changed arrangement clearly explained. That is a proposal, not a demonstrated solution. Its assessment should ask about usable access as well as recorded entries, and about actual resource effects rather than assumed savings. The conditions matter even when the purpose is strongly supported.

A reasoned extended response can therefore retain the report's narrower observation, the prose's particular account and the values involved in deciding what to protect. It should cite details rather than treat either numbers or imagery as an automatic winner. The sources need not converge into one kind of proof. Their different contributions can make the decision more accountable, provided the writer states what remains unknown and how the next action would test rather than conceal it.`,
    vi: "Ủy ban phòng đọc giả định xét đóng sớm, nhận hai loại nguồn: văn xuôi nguyên tác của Sera thường đến sau giờ làm và báo cáo sử dụng. Không hỏi thể loại nào luôn là chứng cứ thật, mà mỗi nguồn hỗ trợ gì, khác ở đâu, đề nghị nhận cả hai không phóng. Sera viết ngày cô bắt đầu lúc đồng hồ trên bàn gần xong, đến với công việc còn vương áo, mở sách cạnh cửa sổ dường giữ chút tối. Ít đông nhưng chiếc ghế cuối không là chỗ trống chờ việc tốt hơn; đó là phần thị trấn nơi cô thôi thấy mình vướng. Phòng đóng, trang còn mở trong óc nhưng bàn không còn. Đó là trải nghiệm riêng về tiếp cận, không đếm mọi người cần. Báo cáo ghi 30 lượt trong hai giờ cuối của sáu tối quan sát, so 90 lượt trong hai giờ liền trước cùng tối; gọi dùng muộn thấp hơn trong khoảng đó. Không nhận diện người riêng, hỏi lý do giờ đến hay gồm tối ngoài mẫu; cũng chưa tính tiết kiệm nhân sự, cần thông tin bố trí thật trước khi coi đóng sớm là tiền tiết kiệm chắc. Đáp đầu dùng số bác Sera như cảm xúc một người đối nhu cầu khách quan, trộn câu hỏi: số ghi sử dụng, văn kể cơ hội có nghĩa gì trong đời. Dùng thấp liên quan phân bổ nhưng không làm người còn lại không đáng kể; ngược sức văn chưa chứng minh mọi người muộn giống Sera hay giữ hết giờ không cần quyết nguồn lực. Hình ảnh cũng cần đọc, không đổi thành kết quả chữ thật: cửa sổ giữ tối cho thời gian và nơi vai chủ động, bàn biến nói mất không gian dùng chứ không nhân viên khiêng bàn sau đóng. Hình có thể cho thấy mất mát số lượt không đo, không là khảo sát đại diện hay ước tính nhân sự. Có thể quan sát thêm tối đa dạng, mời người dùng muộn và người không đến được. Thử giữ một tối nếu xác nhận nhân sự, giải thích lịch đổi; đây là đề nghị, chưa giải pháp đã chứng minh. Đánh giá cả tiếp cận dùng được, số lượt và tác động nguồn thật, không tiết kiệm đoán; điều kiện vẫn quan trọng dù mục đích được ủng hộ. Đáp dài có lý giữ quan sát hẹp, trải nghiệm riêng, giá trị quyết bảo vệ gì, dẫn chi tiết thay coi số hay ảnh tự thắng. Hai nguồn không cần thành cùng dạng chứng minh; đóng góp khác làm quyết định rõ trách nhiệm nếu nêu chưa biết và hành động kế kiểm thay vì che.",
    zh: "虚构阅览室委员会考虑提早关门，收到晚班后常来者塞拉的原创散文与使用报告。问题非何体裁永算真证据，而各支持什么、主张何异，建议怎样兼顾而不放大。塞拉写自己的日子开始于阅览桌时钟将尽时，工作仍黏外套，窗似留一点夜给她。人少但最后椅并非待更好用途的空位，而是镇里让她不再碍事之处；闭馆后书页仍开在脑海，桌却不在。它塑造个体可及体验，不数所有需要者。报告六个观察晚间最后两小时共三十次进入，前两小时同晚共九十，故称该窗口晚段较少；未识独立人、未问时段原因、未涵样本外晚上，也不算省人手，需实际排班资料才把缩时转确定省款。初回应以客观需求反驳一人感受，混两种问题：数描述记录使用，散文述机会在人生中意义。低量可关资源分配，却不让余用户需要微不足道；文之力也不证所有晚客同体验，或全保时段不用资源决定。意象须解释非转字面发现，窗留夜使时地在经验中有主动性，桌消失指可用空间失去，不证员工闭馆搬桌；意象可显计数未测成本，却不是代表调查或排班估计。委员会可扩大晚间观察，邀晚用户及无法到者叙述，在确认人手条件下试保一晚并清楚解释变化，这是建议非已证解法。评价应问实际可及、次数及真实资源作用，不靠假定省款，目的获支持仍须条件。理性长答可保报告窄观察、散文个体经验及保护什么的价值判断，举细节而不令数或意象自动胜。来源不必汇成一种证明，差异贡献可增问责，只要说未知及下一行动怎样检验而非遮掩。",
    objectives: [
      [
        "Kết hợp nguồn văn chương và nguồn đếm theo đúng câu hỏi mỗi bên.",
        "Combine literary and counted evidence according to the question each addresses.",
        "按各自所答问题结合文学与计数证据。",
      ],
      [
        "Viết đáp dài giữ trải nghiệm, số đo, giá trị và điều kiện chưa xác minh.",
        "Write an extended response retaining experience, measures, values and unverified conditions.",
        "长答保留体验、测量、价值与未核条件。",
      ],
    ],
    points: [
      p(
        [
          "Hai nguồn, hai câu hỏi",
          "Two sources, distinct questions",
          "两来源、不同问题",
        ],
        [
          "Báo cáo đếm lượt trong mẫu; văn cho nghĩa cơ hội của một người. Đừng chuyển giá trị riêng thành số đại diện hay dùng số để xóa mọi ý nghĩa riêng.",
          "The report counts entries in a sample; the prose gives an opportunity's meaning for one visitor. Do not turn the account into a representative count or the count into erasure of meaning.",
          "报告数样本进入，散文给一访客机会之义，不将个案变代表数，也不以数抹意义。",
        ],
        [
          [
            "The report describes lower use in its observation window.",
            "Báo cáo mô tả dùng thấp trong cửa sổ quan sát.",
            "报告描述该窗口使用较少。",
          ],
          [
            "The prose shows a particular cost of losing access.",
            "Văn cho một mất mát cụ thể khi mất tiếp cận.",
            "散文显失去可及的个别成本。",
          ],
        ],
      ),
      p(
        [
          "Hình ảnh không là phát hiện chữ thật",
          "Imagery is not a literal operational finding",
          "意象不是字面运作发现",
        ],
        [
          "Bàn biến là không còn chỗ dùng, không chứng cứ bàn bị khiêng. Nêu hình làm thấy điều gì rồi giới hạn suy từ nó.",
          "The desk's disappearance concerns unusable space, not proof of furniture removal. Explain what the image reveals and bound the inference.",
          "桌消失关空间不可用，不证明搬家具；解释意象显什么并限推断。",
        ],
        [
          [
            "The window seems to keep a little evening for her.",
            "Cửa sổ dường giữ cho cô chút buổi tối.",
            "窗似为她留一点夜。",
          ],
          [
            "That image gives time and place an active role in the experience.",
            "Hình cho thời gian và nơi vai chủ động trong trải nghiệm.",
            "意象使时地在经验中有主动作用。",
          ],
        ],
      ),
      p(
        [
          "Mục đích mạnh vẫn cần điều kiện",
          "A strong purpose still needs conditions",
          "强目的仍需条件",
        ],
        [
          "Giữ một tối phải có nhân sự xác nhận, tiết kiệm phải đo theo bố trí thật. Cả cảm động lẫn con số không tự là giải pháp đủ tiền.",
          "A retained evening needs confirmed staffing; savings require actual arrangements. Neither moving prose nor counts automatically fund a solution.",
          "保一晚需确认人手，省款需真实安排，动人散文或次数都不自动出资金。",
        ],
        [
          [
            "The retained evening is a proposal subject to staffing.",
            "Tối giữ lại là đề xuất phụ thuộc nhân sự.",
            "保留晚间是取决于人手的提案。",
          ],
          [
            "Its resource effects have not yet been established.",
            "Tác động nguồn lực chưa được xác lập.",
            "资源效果尚未建立。",
          ],
        ],
      ),
    ],
    vocabulary: [
      [
        "converge",
        "hội tụ thành",
        "come together into one form or conclusion",
        "汇合",
      ],
      [
        "genre",
        "thể loại",
        "a form with particular purposes and conventions",
        "体裁",
      ],
      [
        "imagery",
        "hệ hình ảnh",
        "figurative detail evoking experience",
        "意象",
      ],
      [
        "negligible",
        "không đáng kể",
        "too small to matter in a given account",
        "微不足道的",
      ],
      [
        "representative",
        "có thể đại diện rộng",
        "reflecting a wider relevant group",
        "有代表性的",
      ],
      [
        "observation window",
        "khoảng quan sát",
        "the bounded period covered by measurements",
        "观察窗口",
      ],
      ["allocation", "phân bổ", "distribution of resources among uses", "分配"],
      ["retained", "được giữ lại", "continued rather than removed", "保留的"],
      [
        "operational finding",
        "kết quả về vận hành",
        "evidence about what a process actually does",
        "运作发现",
      ],
      [
        "particular",
        "của trường hợp riêng",
        "specific rather than universally representative",
        "具体个别的",
      ],
      [
        "flatten",
        "làm phẳng khác biệt",
        "erase distinctions in purpose or meaning",
        "压平",
      ],
      [
        "accountable",
        "kiểm và giải trình được",
        "open to reasons, evidence and revision",
        "可问责的",
      ],
    ],
    questions: [
      c(
        "What is Source A's primary evidential contribution?",
        [
          "A particular visitor's meaning of late access",
          "A representative count of every late user",
          "A confirmed staffing saving",
          "A literal furniture-removal report",
        ],
        0,
        "The prose gives situated experience without becoming a population survey.",
      ),
      c(
        "What does Source B directly compare?",
        [
          "Entries in the final and preceding two hours on six evenings",
          "Unique visitors across a full year",
          "Every resident's preferred closing time",
          "Staffing costs after a completed closure",
        ],
        0,
        "The observation window and counted unit bound the finding.",
      ),
      c(
        "What does the desk image most defensibly express?",
        [
          "Loss of usable space after closing",
          "Proof that employees carry out furniture nightly",
          "A measured change in every visitor's mental state",
          "An exact financial cost",
        ],
        0,
        "The figurative relation should be interpreted without converting it into an operational fact.",
      ),
      {
        ...c(
          "Listen to Sera's account. What remains open in her mind after closing?",
          [
            "The page",
            "A new staffing budget",
            "A count of ninety distinct people",
            "A confirmed later session",
          ],
          0,
          "The prose contrasts continuing mental reading with the lost physical desk.",
        ),
        skill: "listening",
      },
      c(
        "Which inference does lower late use fail to establish by itself?",
        [
          "That remaining users' needs are negligible",
          "That thirty entries were recorded",
          "That the sample had six evenings",
          "That the periods being compared differ",
        ],
        0,
        "Resource relevance does not settle the value or nature of each need.",
      ),
      c(
        "What condition applies to testing a retained evening?",
        [
          "Staffing must be confirmed",
          "Poetry alone guarantees funding",
          "All visitors must share one experience",
          "The current report already proves savings",
        ],
        0,
        "The proposed next step remains conditional rather than demonstrated.",
      ),
      c(
        "Which synthesis best respects both genres?",
        [
          "Use the counted pattern and particular experience while stating values and unknown resources",
          "Declare imagery the sole truth and ignore counts",
          "Let numbers erase every personal cost",
          "Convert every metaphor into a staffing estimate",
        ],
        0,
        "The conclusion retains distinct contributions without forcing one kind of proof.",
      ),
      t(
        "Complete with the exact source word: the sources need not ___ into one kind of proof.",
        "converge",
        "Converge identifies the unnecessary demand that different kinds of evidence become identical.",
      ),
    ],
    write: [
      "sentence",
      "The sources address different questions and do not establish staffing savings.",
    ],
    sound: [
      "Different evidence can inform one decision without becoming identical.",
      [
        "ˈdɪfərənt",
        "ˈɛvɪdəns",
        "kən",
        "ɪnˈfɔrm",
        "wʌn",
        "dɪˈsɪʒən",
        "wɪˈðaʊt",
        "bɪˈkʌmɪŋ",
        "aɪˈdɛntɪkəl",
      ],
      [
        "Nhấn different và one decision; nhịp cuối giữ without để không xóa khác biệt nguồn.",
        "Stress different and one decision; retain without in the closing group so distinct evidence is not flattened.",
        "重读different、one decision，末组保without，不抹来源差别。",
      ],
    ],
    speak: [
      [
        "Tổng hợp văn Sera và số liệu, nêu nghĩa hình ảnh và khuyến nghị có điều kiện.",
        "Synthesize Sera's prose and the report, interpreting an image and offering a conditional recommendation.",
        "综合塞拉散文与报告，解释意象并提有条件建议。",
      ],
      "The report describes lower use in the final two hours on six observed evenings: thirty entries compared with ninety in the preceding two hours. It does not count unique visitors or establish staffing savings. Sera's prose contributes a different kind of evidence, showing what late space means for someone arriving after work. The window keeping evening makes time and place active in that experience; the desk going away concerns lost use, not a literal claim about removing furniture. Low counts can matter for allocation without making her need negligible. Her account also cannot represent every late visitor or prove that all hours are affordable. I would seek wider observations and accounts from users and people unable to attend. A retained evening could be tested if staffing is confirmed, with actual access and resource effects assessed together. The sources need not become one type of proof to inform an accountable decision.",
    ],
    extraWriting: {
      prompt: [
        "Viết tổng hợp 210–300 từ, phân tích một hình ảnh, giữ mẫu số và đề nghị tiếp theo có điều kiện.",
        "Write a 210–300-word synthesis analysing one image, retaining measurement scope and proposing a conditional next step.",
        "写210至300词综合，分析一意象、保测量范围并提有条件下一步。",
      ],
      model:
        "The reading-room sources should inform the same decision without being forced to supply the same kind of evidence. Source B records thirty entries in the final two hours on six observed evenings, compared with ninety in the preceding two hours. That supports lower recorded late use in the sample, not a full measure of unique visitors, unmet demand or staffing savings. Source A gives a particular account of what the late opportunity means to Sera after work. The window keeping a little evening makes the space seem to hold time for her, while the desk going away expresses the loss of usable access. It is not evidence that staff remove the furniture. Such imagery can reveal a cost that counts do not measure, but it does not make Sera representative of everyone or fund the retention of every hour. Conversely, lower use does not establish that each remaining need is negligible. I would recommend wider observations and invitations to late users and people unable to attend, alongside actual staffing information. A limited retained evening could be tested if coverage is confirmed and the arrangement clearly explained. Evaluation should examine usable access and real resource effects as well as entries. This is a proposal requiring evidence, not a demonstrated solution. The synthesis should preserve the report's bounded finding, the prose's situated experience and the values involved in deciding what to protect, while stating what remains unknown.",
      limits: [210, 300],
      rubric,
    },
    review: [
      "Nhớ mỗi nguồn trả lời gì, hình ảnh không chứng minh gì và điều kiện chưa thể bỏ khi khuyến nghị.",
      "Recall what each source answers, what imagery does not prove and the condition the recommendation must retain.",
      "回想各来源所答、意象不证什么及建议不可删的条件。",
    ],
  },
];

export const c2ExpansionLessons = drafts.map((draft, index) =>
  buildEnglishCandidate("en-c2", "C2", index + 13, draft),
);
