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
  sources?: { title: string; url: string }[];
};
const l = ([vi, en, zh]: Tri) => ({ vi, en, zh });
const definitions: Definition[] = [
  {
    title: [
      "Hai giọng về nhà cũ: so sánh tản văn và thư riêng",
      "Two old-house voices: comparing essay and private letter",
      "旧屋的两种声音：散文与私人信",
    ],
    paragraphs: [
      [
        "来源甲、乙是两篇独立虚构作品中的旧屋片段：一篇面向公众的散文，一封写给母亲的私人信。屋子、人物和事件互不相续，不能拼成同一家庭的生平。比较的起点是两种声音怎样使用窗、桌面与空位这些相近意象，而不是寻找谁报告了唯一真实的旧屋历史。",
        "Nguồn A và B là những đoạn về nhà cũ trong hai tác phẩm giả định độc lập: một bài tản văn hướng tới công chúng và một thư riêng gửi mẹ. Nhà, người và sự việc không nối tiếp nhau, không được ghép thành tiểu sử cùng một gia đình. Điểm bắt đầu so sánh là hai giọng dùng những hình ảnh gần nhau như cửa sổ, mặt bàn và chỗ trống thế nào, không phải tìm ai báo lịch sử thật duy nhất của ngôi nhà.",
        "Sources A and B are old-house passages from two independent fictional works: a public-facing essay and a private letter to a mother. Houses, people and events do not continue one another and cannot be assembled into one family's biography. Comparison begins with how two voices use related images of windows, desktops and empty places, rather than deciding who reports the house's sole true history.",
      ],
      [
        "散文《窗内与窗外》写道：旧屋改成了社区读书室，我第一次进去，竟先找那扇窗。窗框换过，风却仍从一边进来。同行的人问，这样还算保存吗？我没有立刻回答，先看一位孩子把书摊在长桌上。她读到一处停住，指头沿着字慢慢走，好像在给陌生的房间留下自己的路。",
        "Tản văn Trong và ngoài cửa sổ viết: nhà cũ đổi thành phòng đọc cộng đồng; lần đầu vào tôi lại tìm cửa sổ trước. Khung cửa đã thay nhưng gió vẫn vào từ một phía. Người đi cùng hỏi như vậy còn tính là bảo tồn không. Tôi chưa đáp ngay, nhìn một em nhỏ mở sách trên bàn dài. Em dừng ở một chỗ, ngón tay chậm đi theo chữ, như để lại con đường của riêng mình trong căn phòng lạ.",
        "The essay Inside and Outside the Window describes an old house converted into a community reading room. On entering for the first time, the narrator looks first for the window. Its frame has changed, but wind still enters from one side. A companion asks whether this counts as preservation. Rather than answer immediately, the narrator watches a child opening a book and tracing its words, as if leaving her own path through an unfamiliar room.",
      ],
      [
        "我从前把保存想成不动，今天却看见一张桌子的用途正在移动。它不再只放一家人的茶杯，也可以承接陌生人的问题。这里的我们不是原来的住户，而是此刻进来、尚未彼此熟悉的读者。我不敢替他们宣布共同记忆；他们甚至未必知道这屋子以前住过谁，却可以在同一张桌边开始新的交谈。",
        "Trước đây tôi nghĩ bảo tồn là không động; hôm nay lại thấy công dụng chiếc bàn đang chuyển. Nó không chỉ đặt chén trà một nhà mà có thể đón câu hỏi của người lạ. Chúng tôi ở đây không là cư dân cũ, mà là độc giả hiện vào, chưa quen nhau. Tôi không dám tuyên bố ký ức chung thay họ; họ thậm chí chưa chắc biết ai từng sống ở đây, nhưng có thể bắt đầu trò chuyện mới bên cùng chiếc bàn.",
        "The narrator once imagined preservation as keeping things still, but now sees a table's use moving. It can hold strangers' questions as well as one family's teacups. We here means the present readers, unfamiliar with one another, not former residents. The narrator does not announce shared memories for them: they may not know who lived there, yet can begin new conversations at the same table.",
      ],
      [
        "散文最后说：与其说房子被留在过去，不如说它替尚未来到的人空了一张椅子。空位不是遗忘的凭据，也不是未来一定热闹的保证。我所看见的只是一次阅读；何以愿意把它叫作延续，要从新的使用与旧的痕迹一起说明。这比说窗框一换，记忆就全断了，或桌子一留，意义便永远不变，都更需要耐心。",
        "Cuối tản văn nói: nói căn nhà để trống một ghế cho người chưa tới hợp hơn nói nó bị giữ trong quá khứ. Chỗ trống không làm chứng cho quên, cũng không bảo đảm mai sau đông vui. Tôi chỉ thấy một lần đọc; muốn gọi nó là tiếp nối thì cần giải thích từ cả sử dụng mới và dấu cũ. Việc này cần kiên nhẫn hơn nói thay khung là ký ức đứt hết, hay giữ bàn là nghĩa mãi không đổi.",
        "The essay closes by preferring a house leaving a chair for someone yet to arrive over a house held in the past. An empty place proves neither forgetting nor a lively future. The narrator has seen one reading occasion; calling it continuity needs both new use and old traces. That takes more patience than declaring memory severed by a new frame or meaning eternal because a table remains.",
      ],
      [
        "来源乙的信《搬家前夜》另起一段生活：妈，明天我要搬出这间租来的小屋。窗外那家店的招牌还亮着，我却已经把桌面收空。你上次来时留下的灯，今晚最后一次照着这个角落。我原想把灯打包得早一点，后来又拆开纸箱，不是怕它摔坏，是不知道熄灯以后该怎样把这一晚写完。",
        "Thư Đêm trước chuyển nhà ở nguồn B mở một đời sống khác: mẹ, mai con ra khỏi căn nhà nhỏ thuê này. Bảng hiệu tiệm ngoài cửa còn sáng, con đã dọn trống mặt bàn. Đèn mẹ để lại lần trước tối nay lần cuối soi góc này. Con định gói đèn sớm, rồi lại mở thùng; không phải sợ đèn vỡ mà không biết tắt rồi viết hết tối nay thế nào.",
        "Source B's letter The Night Before Moving opens a separate life: tomorrow the writer will leave a small rented room. The shop sign outside still shines while the desk is empty. A lamp left by the mother on her previous visit lights this corner for the last evening. The writer packed it early, then reopened the box—not fearing breakage, but unsure how to finish writing this night after turning it off.",
      ],
      [
        "信接着写：你常说换个地方也可以好好过，我知道这句话是安慰，不是要我马上高兴。明天的住处我已经看过，窗边能放这张桌子，别的事还没有安排。灯可以带走，今晚听见的街声却不能装进箱子。我不愿把不能带走的一切都叫作失去，也不能因为带走一盏灯，就说自己已经不难过。",
        "Thư tiếp: mẹ thường nói đổi chỗ vẫn có thể sống ổn, con biết đó là an ủi chứ không yêu cầu con vui ngay. Con đã xem chỗ ở mai tới, cạnh cửa đặt được bàn này, việc khác chưa xếp. Đèn mang đi được, tiếng phố nghe tối nay không bỏ thùng được. Con không muốn gọi mọi thứ không mang theo là mất, cũng không thể vì đem một đèn mà nói đã hết buồn.",
        "The letter continues that the mother's reassurance about living well elsewhere does not demand instant happiness. The writer has seen the new place and can fit this desk beside its window, but other arrangements remain open. The lamp can travel; tonight's street sounds cannot be boxed. Not everything left behind must be called loss, yet carrying a lamp does not mean sadness has already ended.",
      ],
      [
        "结尾说：空出的桌面让我想起还没有写下的话。等住稳了，我想请你再来坐坐；日期还没定，这封信也还没寄。今晚先把灯放回桌上，让我看清纸上删掉的句子，再写一个不急着解释自己的开头。这里的等待指向写信者自己的表达和将来的邀请，母亲是否答应、何时到访，都没有在结尾交代。",
        "Kết thư: mặt bàn trống làm con nhớ lời chưa viết. Khi ở ổn, con muốn mời mẹ lại ngồi chơi; ngày chưa chốt, thư cũng chưa gửi. Tối nay đặt đèn lại bàn trước, để nhìn rõ câu gạch trên giấy rồi viết một mở đầu không vội giải thích mình. Chờ ở đây hướng tới lời người viết và lời mời mai sau; mẹ có nhận hay đến lúc nào không được nêu ở kết.",
        "The ending links the empty desktop to unwritten words. Once settled, the writer wants to invite the mother again, but no date is set and the letter is unsent. Tonight the lamp returns to the desk to illuminate crossed-out sentences and begin again without hurried self-explanation. Waiting concerns the writer's expression and future invitation; acceptance and visit timing are not supplied.",
      ],
      [
        "一则附在材料后的读者批语认为，两篇都在证明旧物必须原样保存，改用途就是背叛；既然信里带走了灯，写信者便已经解决离别。批语把不同的空位压成同一个意义，又把可以做的行动改成已经发生的情绪结果。它留意到物件承接经验，却忽略散文讨论新使用，信也明说仍有难过与未定安排。",
        "Một lời bình đính sau tư liệu cho rằng cả hai chứng minh đồ cũ phải giữ nguyên, đổi công dụng là phản bội; đã mang đèn thì người viết giải quyết chia biệt rồi. Lời bình nén hai chỗ trống thành cùng nghĩa, đổi hành động có thể làm thành kết quả cảm xúc đã có. Nó chú ý vật gắn trải nghiệm, nhưng bỏ việc tản văn bàn sử dụng mới, thư nói còn buồn và việc chưa định.",
        "An appended reader's comment says both prove old objects must remain unchanged and new uses betray them; taking the lamp supposedly resolves farewell. It compresses different empty places into one meaning and turns a possible action into a completed emotional result. It notices objects carrying experience but misses the essay's new use and the letter's continuing sadness and undecided arrangements.",
      ],
      [
        "比较不必把两位叙述者排成乐观与悲观两队。散文面向不特定读者，以观察引出公共用途的思考；信对母亲说话，借具体物件寻找尚未完成的表达。前者不替所有住户计算损失，后者也没有反对公共改用。两种声音的张力可以并置，而无需让一方替另一方回答自己没有问过的问题。",
        "So sánh không cần chia người kể thành đội lạc quan và bi quan. Tản văn nói với người đọc không cụ thể, từ quan sát nghĩ công dụng công; thư nói với mẹ, nhờ vật cụ thể tìm lời chưa hoàn tất. Bên trước không tính tổn thất thay mọi cư dân, bên sau không phản đối chuyển dùng công cộng. Có thể đặt cạnh độ căng hai giọng mà không buộc bên này trả lời hộ câu bên kia chưa hỏi.",
        "Comparison need not sort the narrators into optimistic and pessimistic camps. The essay addresses unspecified readers and develops public-use reflection from observation; the letter addresses a mother and seeks unfinished expression through objects. The former does not calculate all residents' losses, and the latter opposes no public conversion. Their tension can remain side by side without making either answer a question it never asked.",
      ],
      [
        "精细阅读可以先追踪代词的指向、说话对象和每个意象所在的动作，再讨论它怎样扩大意义。空位、灯与窗不是随处可替换的象征标签；相同物件会在不同句法和叙述节奏中承担不同任务。解释要能回到文字，也要给不完全相同但有依据的读法留下位置，不把自己的整齐结论强加给作品。",
        "Đọc tinh tế có thể lần theo đại từ chỉ ai, nói với ai và hành động chứa mỗi hình ảnh, rồi bàn cách nó mở nghĩa. Chỗ trống, đèn, cửa không là nhãn biểu tượng thay được ở mọi nơi; cùng vật làm nhiệm vụ khác trong cú pháp và nhịp kể khác. Diễn giải cần về lại chữ, để chỗ cho cách đọc không hoàn toàn giống nhưng có căn cứ, không áp kết luận gọn của mình lên tác phẩm.",
        "Close reading can track pronoun reference, addressee and each image's associated action before discussing extended meaning. Empty places, lamps and windows are not interchangeable symbolic labels: the same object takes different functions in different syntax and narrative rhythms. Interpretation should return to wording and leave room for other grounded readings, rather than impose the reader's tidy conclusion on the works.",
      ],
    ],
    explanation: [
      "So sánh hai tác phẩm độc lập bằng đại từ, người nhận lời, hành động chứa hình ảnh và nhịp câu. Dùng 与其说…不如说… để điều chỉnh cách gọi một hiện tượng, 何以… để hỏi căn cứ diễn giải. Chỗ trống công cộng và mặt bàn riêng có thể gợi khác nhau; giữ hành động, cảm xúc cùng kết quả chưa biết.",
      "Compare independent works through pronouns, addressees, image-associated actions and sentence rhythm. Use 与其说…不如说… to revise a characterization and 何以… to ask for interpretive grounds. A public empty chair and a private desktop can suggest different meanings; preserve actions, feelings and unknown outcomes.",
      "通过代词、说话对象、意象所在动作与句子节奏比较独立作品。用“与其说……不如说……”调整对现象的称说，以“何以……”询问解释依据。公共空椅与私人桌面可有不同意味，须保留行动、情绪及未知结果。",
    ],
    objectives: [
      [
        "Theo dõi chúng tôi, tôi và mẹ thuộc giọng nào; không ghép hai tác phẩm thành cùng tiểu sử.",
        "Track we, I and mother within each voice without constructing one shared biography.",
        "追踪我们、我与母亲各属哪种声音，不拼成同一生平。",
      ],
      [
        "So hai hình ảnh chỗ trống theo hành động và câu đi sau, không gắn nhãn biểu tượng cố định.",
        "Compare empty-place images through actions and following sentences rather than fixed symbolic labels.",
        "依据动作及后句比较空位意象，不套固定象征标签。",
      ],
      [
        "Viết bình so sánh, nói một cách đọc có căn cứ và mời cách khác không xóa khác biệt.",
        "Write a comparative commentary, present a grounded reading and invite alternatives retaining differences.",
        "写比较评论，陈述有据读法并邀请保留差异的其他理解。",
      ],
    ],
    points: [
      {
        title: [
          "Sửa cách gọi bằng 与其说…不如说…",
          "Revising a characterization with 与其说…不如说…",
          "用“与其说……不如说……”调整称说",
        ],
        explanation: [
          "Cấu trúc này so hai cách nói về cùng hiện tượng và ưu tiên cách sau phù hợp chữ hơn. Trong tản văn, để ghế cho người chưa tới là cách hiểu khác giữ nhà trong quá khứ, không phải chứng minh quá khứ hết giá trị. Cần chỉ căn cứ cho bước chuyển cách gọi; câu văn hay không tự là kết luận duy nhất hoặc dự báo đã thành thật.",
          "The construction compares two characterizations of a phenomenon and prefers the latter as closer to the wording. The essay's chair for a future reader differs from holding the house in the past without proving the past worthless. Ground the shift in characterization: an elegant formulation is neither the sole conclusion nor an accomplished prediction.",
          "这个结构比较同一现象的两种称说，认为后者更贴近文字。散文为未来读者留椅不同于把屋留在过去，却不证明过去无价值。须说明称说转移的依据，漂亮句子不是唯一结论或已经实现的预言。",
        ],
        examples: [
          [
            "与其说空位意味着遗忘，不如说它保留了新的可能。",
            "Yǔqí shuō kōngwèi yìwèizhe yíwàng, bùrú shuō tā bǎoliú le xīn de kěnéng.",
            "Nói chỗ trống giữ khả năng mới hợp hơn nói nó có nghĩa quên lãng.",
            "The empty place may better be called an opening for new possibilities than a sign of forgetting.",
          ],
          [
            "与其说带灯便不难过，不如说行动与情绪并存。",
            "Yǔqí shuō dài dēng biàn bù nánguò, bùrú shuō xíngdòng yǔ qíngxù bìngcún.",
            "Nói hành động và cảm xúc cùng tồn tại hợp hơn nói mang đèn là hết buồn.",
            "Coexisting action and feeling better describes carrying the lamp than an end to sadness.",
          ],
        ],
      },
      {
        title: [
          "Hỏi căn cứ bằng 何以…",
          "Asking for grounds with 何以…",
          "用“何以……”询问依据",
        ],
        explanation: [
          "何以 là dạng viết có thể hỏi vì sao hoặc dựa vào gì; cách hiểu cần theo câu và mục đích. Ở bài này nó mời dẫn hành động cùng chữ để giải thích vì sao gọi một hình ảnh là tiếp nối. Không cần trả lời bằng ý đồ tác giả chắc chắn, và cũng không dùng câu hỏi trang trọng để che việc chưa có căn cứ.",
          "何以 is a written form that can ask why or by what means/grounds, depending on sentence and purpose. Here it invites actions and wording explaining why an image is called continuity. A response need not claim certain authorial intent; formal phrasing cannot conceal missing grounds.",
          "“何以”是书面问法，可问为什么或凭什么，须依句子及目的理解。这里邀请用动作和措辞说明为何把意象叫作延续。回答不必断定作者意图，也不能用庄重问句掩盖没有依据。",
        ],
        examples: [
          [
            "何以把新的阅读叫作延续？请联系桌子的用途。",
            "Héyǐ bǎ xīn de yuèdú jiào zuò yánxù? Qǐng liánxì zhuōzi de yòngtú.",
            "Vì sao gọi việc đọc mới là tiếp nối? Hãy liên hệ công dụng bàn.",
            "On what grounds is new reading called continuity? Relate it to the table's use.",
          ],
          [
            "何以认为邀请已经实现？结尾并未交代回应。",
            "Héyǐ rènwéi yāoqǐng yǐjīng shíxiàn? Jiéwěi bìng wèi jiāodài huíyìng.",
            "Dựa gì nghĩ lời mời đã thành? Kết không nêu hồi đáp.",
            "On what grounds is the invitation considered fulfilled? The ending supplies no response.",
          ],
        ],
      },
    ],
    vocabulary: [
      [
        "意象",
        "yìxiàng",
        "hình ảnh mang ý nghĩa trong tác phẩm",
        "meaning-bearing literary image",
        "作品中承载意味的形象",
      ],
      ["物件", "wùjiàn", "vật cụ thể", "object", "具体的物品"],
      [
        "代词",
        "dàicí",
        "từ thay hoặc chỉ người, vật",
        "pronoun",
        "代替或指示人事物的词",
      ],
      [
        "指向",
        "zhǐxiàng",
        "đối tượng mà lời hướng tới",
        "reference or direction",
        "话语所指的对象",
      ],
      ["句法", "jùfǎ", "cách tổ chức câu", "syntax", "句子的组织方式"],
      ["节奏", "jiézòu", "nhịp câu hoặc kể", "rhythm", "表达的快慢与停顿安排"],
      [
        "张力",
        "zhānglì",
        "độ căng giữa những mặt khác",
        "tension",
        "不同方面之间相互牵动的关系",
      ],
      [
        "并置",
        "bìngzhì",
        "đặt cạnh để cùng xem",
        "juxtapose",
        "把不同事物放在一起呈现",
      ],
      [
        "象征",
        "xiàngzhēng",
        "dùng hình ảnh gợi ý nghĩa khác",
        "symbolize",
        "借具体形象提示其他意义",
      ],
      [
        "承接",
        "chéngjiē",
        "đón nhận hoặc nối tiếp",
        "receive or carry forward",
        "接住或接续",
      ],
      [
        "相续",
        "xiāngxù",
        "nối tiếp nhau",
        "continue one another",
        "彼此接着发生",
      ],
      [
        "住户",
        "zhùhù",
        "người hoặc hộ cư trú",
        "residents",
        "居住在房屋中的人家",
      ],
      ["痕迹", "hénjì", "dấu còn lại", "trace", "留下的迹象"],
      [
        "安慰",
        "ānwèi",
        "lời hoặc việc xoa dịu",
        "comfort",
        "使人得到宽慰的话或行动",
      ],
      ["背叛", "bèipàn", "phản bội", "betray", "违背原有关系或信任"],
      ["延续", "yánxù", "tiếp nối", "continuity", "接着持续下去"],
      [
        "批语",
        "pīyǔ",
        "lời nhận xét trên văn bản",
        "written comment",
        "附在材料上的评价文字",
      ],
      [
        "何以",
        "héyǐ",
        "vì sao hoặc dựa vào gì",
        "why or on what grounds",
        "为什么或凭什么",
      ],
    ],
    questions: [
      [
        "两篇中的人物与旧屋能怎样比较？",
        [
          "比较相近意象的不同作用，不拼同一生平",
          "确认同一个孩子就是成年写信者",
          "把母亲的灯作为读书室开放日期证明",
        ],
        0,
        "材料明确两篇独立，比较文字关系不等于重建共同人物或事件史。",
      ],
      [
        "散文里的我们主要指谁？",
        [
          "已经表达一致意见的全部原住户",
          "此刻进来的、尚未相熟的读者",
          "信里已经答应到访的母亲与家人",
        ],
        1,
        "散文明确区分当前读者和原住户，也没有替他们宣布共同记忆。",
      ],
      [
        "信中可以带走灯与难过的关系是什么？",
        [
          "已经带走便必定不再难过",
          "灯已坏所以无法作任何表达",
          "可带走物件不等于情绪已结束",
        ],
        2,
        "信明确不能因带灯便说不难过；它保留搬家、书写和情绪的未完状态。",
      ],
      [
        "空位在两篇中的差别怎样描述有依据？",
        [
          "散文向新读者打开可能，信联系未写之话与邀请",
          "两篇都证明所有旧物永远不得改变用途",
          "两篇都已获得母亲的完整回应",
        ],
        0,
        "分别联系未来读者和私人表达；不压成一个固定意义，不补结尾未给结果。",
      ],
      [
        "附读者批语哪种观察可以保留而不接受其全结论？",
        [
          "改用途必然背叛全部住户",
          "物件承接经验，但不证明原样永存或离别已解决",
          "两位作者已合作完成同一公共改建",
        ],
        1,
        "批语留意物件与经验有关，但从此推固定保存与情绪完成超出两篇。",
      ],
      [
        "何以愿意把它叫作延续在这里邀请什么？",
        [
          "完全放弃文字，以个人感觉定唯一答案",
          "只记一个术语就无须比较动作",
          "结合新使用与旧痕迹说明读法依据",
        ],
        2,
        "何以在这里询问解释的理由；须回到动作和措辞，而不是假装确定唯一意图。",
      ],
    ],
    typing: [
      "按词块重组，以“与其说”开头：不如说／行动与情绪并存／与其说／带灯便不难过。",
      "与其说带灯便不难过，不如说行动与情绪并存。",
      "先提出较不贴合的称说，再转向更符合文字的描述；不把可带走的物件写成情绪已结束。",
    ],
    pronunciation: [
      [
        "空位；空出",
        "kōngwèi; kòngchū",
        "Bài dùng 空位 là kōngwèi theo phổ thông đại lục, 空出 là kòngchū khi nói làm trống. Từ điển Quốc ngữ cũng ghi 空位 là kòngwèi. Luyện theo từ và ngữ cảnh, không coi mọi biến thể là sai; đọc câu ghế trống rồi câu dọn bàn với ngắt theo hành động.",
        "The unit uses mainland 空位 as kōngwèi and 空出 as kòngchū for making room. Guoyu dictionaries also record kòngwèi. Practice words in context without labeling all variants errors; read the chair and cleared-desk sentences with action-sensitive phrasing.",
        "本单元按大陆读空位kōngwèi，表示腾出时空出读kòngchū；国语辞典另记空位kòngwèi。依词与语境练习，不把所有变体视为错，按动作读空椅与收桌句。",
      ],
      [
        "意象；意向",
        "yìxiàng; yìxiàng",
        "意象 và 意向 cùng âm yìxiàng nhưng khác chữ và nghĩa: ở đây bàn hình ảnh trong văn học, không phải dự định. Nghe cả câu và đối chiếu chữ, dừng giữa trích dẫn và giải thích. Một âm giống nhau không đủ xác định từ hoặc ý nghĩa của đoạn.",
        "意象 and 意向 share yìxiàng but differ in writing and meaning: this unit concerns literary images, not intentions. Listen to the sentence and check characters, pausing between quotation and interpretation. Identical sound alone does not determine the word or passage meaning.",
        "意象与意向同读yìxiàng，但字形、意义不同，这里讨论文学形象而非打算。听全句并核字，在引文与解释间停顿，不能只凭同音确定词或段落意味。",
      ],
    ],
    writing: {
      prompt: [
        "Viết 350–700 chữ Hán bình so hai giọng: xác định người kể và người nhận, dẫn hai hình ảnh gắn hành động, sửa một khẳng định của lời bình. Dùng 与其说…不如说… hoặc 何以… có căn cứ, giữ cảm xúc và lời mời chưa hoàn tất, kết bằng một câu hỏi mở.",
        "Write 350–700 Han characters comparing the voices: identify narrators/addressees, cite two action-linked images and repair a reader-comment claim. Ground 与其说…不如说… or 何以…, retaining unfinished feeling and invitation, and end with an open question.",
        "用350—700个汉字比较两种声音：辨明叙述者与说话对象，引用两处关联动作的意象，修正批语一项判断。有据使用与其说……不如说……或何以……，保留情绪及邀请未完，以开放问题结尾。",
      ],
      model:
        "两篇旧屋文字不属于同一人物的生平。散文向公众发问，信则对母亲说话，不能把它们的我与我们合成一个家庭。散文中的我们是此刻进入读书室的读者，不等于原住户已有共同记忆。孩子的手指沿字移动，长桌承接陌生人的问题，使新的使用与旧痕迹形成联系。何以称之为延续？依据不只是旧物留着，更是它仍能进入别人的生活。与其说空椅意味着遗忘，不如说它为尚未来到的人留下可能，但一次观察也不保证未来必定热闹。信中的桌面关联未写的话，灯又被放回桌上，让写信者看清删掉的句子。这里的空与等待偏向私人表达，不能直接套上公共读书室的意义。可以带走灯，不等于离别情绪已经解决；信也还未寄，邀请日期未定，母亲是否答应没有交代。批语看到物件承接经验，这一点可保留，却把改用途说成背叛、把带灯说成已不难过，抹掉了差异。我们可以并置两种张力，而不要求信替散文反对改用，或让散文替家庭计算全部损失。若把同一盏灯换进散文，句子和说话对象要怎样改变，它才可能承担另一种意义？",
      rubric: [
        [
          "Hai tác phẩm độc lập, đại từ và người nhận được xác định đúng.",
          "Keep works independent and identify pronouns and addressees.",
          "保持作品独立，辨准代词与说话对象。",
        ],
        [
          "Hai hình ảnh có hành động và lời cụ thể hỗ trợ thay vì nhãn biểu tượng chung.",
          "Ground two images in actions and wording rather than generic symbolic labels.",
          "两处意象有动作及措辞依据，不套泛泛象征。",
        ],
        [
          "Sửa khẳng định quá mức nhưng nhận phần quan sát có giá trị.",
          "Repair overreach while retaining the useful observation.",
          "修正越界，保留有价值的观察。",
        ],
        [
          "Giữ xúc cảm, thư chưa gửi và lời mời chưa chốt; câu hỏi cuối thật sự mở cho diễn giải.",
          "Retain feeling, unsent letter and unsettled invitation; end with a genuinely open interpretive question.",
          "保留情绪、信未寄及邀请未定，末问为解释留空间。",
        ],
      ],
    },
    speaking: {
      prompt: [
        "Chuẩn bị 350–700 chữ Hán rồi mở thảo luận nhóm đọc: giới thiệu hai giọng, đọc hai câu trong ngữ cảnh, nêu một cách hiểu và hỏi người nghe đối chiếu. Không gộp nhân vật, ép một cảm xúc hay đoán mẹ đã hồi đáp.",
        "Prepare 350–700 Han characters and open a reading-group discussion: introduce voices, read two lines in context, propose a reading and invite comparison. Merge no characters, impose no single emotion and invent no mother's response.",
        "准备350—700个汉字并主持读书组开场：介绍声音，结合语境读两句，提出一种读法并邀请对照；不合并人物，不强定情绪，不补造母亲回应。",
      ],
      model:
        "先请大家把这两篇看成独立作品：散文面对不特定读者，私人信面对母亲，不是同一人的前后经历。我要读两处文字：房子替尚未来到的人空了一张椅子；空出的桌面让我想起还没有写下的话。声音相近，却不能只给空贴上遗忘的标签。前一句联系孩子阅读、长桌的新用途和未来读者，后一句联系收拾桌面、重新放灯与仍在修改的信。与其说两篇都主张原样不动，不如说它们从不同关系中询问如何接续经验。散文承认窗框换过，并不以新使用为背叛；信仍有难过，也没有反对公共改用。何以把新的阅读叫作延续？请回到孩子的动作与桌子的用途找依据，而不要替所有原住户宣布同一种感受。带灯是可以做的行动，不保证情绪已完，信还没寄、邀请日期未定，也没有母亲答应的结局。我的读法是公共可能与私人未完可以并置，但不是唯一的作者意图。请大家挑一处代词或意象，说明它怎样支持或限制这个理解。如果你更强调不舍，也请保留重新写开头的行动；若更强调希望，也别把未定邀请读成已经实现。我们讨论的依据在文字里，不同读法仍需逐处核对。",
      rubric: [
        [
          "Giới thiệu đúng hai loại văn bản và người nhận lời.",
          "Introduce both genres and addressees accurately.",
          "准确介绍文体与说话对象。",
        ],
        [
          "Đọc hai câu rồi đối chiếu với hành động, không chỉ nói giống hình ảnh.",
          "Read two lines and link actions, rather than simply noting shared images.",
          "读两句并联系动作，不只说意象相似。",
        ],
        [
          "Luyện 空位 và 空出 trong ngữ cảnh; ngắt giữa trích, cách hiểu và điều kiện.",
          "Practice 空位 and 空出 in context; pause between quotation, interpretation and qualification.",
          "语境中练空位与空出，在引文、解释及限度间停顿。",
        ],
        [
          "Mời phản biện có chữ làm căn cứ và giữ kết quả chưa biết, không biến đọc mẫu thành điểm cảm xúc.",
          "Invite text-grounded challenge and retain unknowns without treating delivery as an emotion score.",
          "邀请有文字依据的不同意见，保留未知，不把朗读当情绪成绩。",
        ],
      ],
    },
    review: [
      [
        "Không nhìn bài, ghép mỗi giọng với đại từ, người nhận và hai hành động chứa hình ảnh. Nhắc một việc đã xảy ra và một kết quả chưa được cho ở mỗi tác phẩm.",
        "Without the text, pair each voice with pronouns, addressee and two image-related actions. Recall one event and one unsupplied outcome per work.",
        "不看材料，为每种声音配代词、说话对象及两项意象动作，各说一项发生的事与未给结果。",
      ],
      [
        "Chọn một hình ảnh trong bài, thử viết lại thành lời công khai rồi thành thư riêng. Nêu điều đổi ở đại từ, nhịp câu và ý nghĩa; không chỉ thay tên người.",
        "Choose an image and rewrite it as public prose and a private letter. Explain changes in pronouns, sentence rhythm and meaning, beyond replacing names.",
        "选一意象，改作公共文字与私人信，说明代词、节奏及意味怎样改变，不只换人名。",
      ],
    ],
  },
  {
    title: [
      "Bản đồ, dấu chân và giới hạn của phép ví",
      "Maps, footprints and the limits of analogy",
      "地图、脚印与类比的边界",
    ],
    paragraphs: [
      [
        "来源甲是一篇虚构论述《地图不是脚印》，以地图比喻模型，讨论抽象怎样帮助回答特定问题。文中的路线只是设例，不是实地测量或导航产品评测。作者既不把模型说成生活的原件，也不把亲身走过一回当作推翻所有模型的充分理由；他要追问的是，用什么标准把一种简化称为有用。",
        "Nguồn A là bài luận giả định Bản đồ không phải dấu chân, dùng bản đồ ví mô hình để bàn sự trừu tượng giúp trả lời câu hỏi cụ thể ra sao. Tuyến đường chỉ là ví dụ, không đo ngoài thực địa hay đánh giá sản phẩm dẫn đường. Tác giả không gọi mô hình là bản gốc đời sống, cũng không lấy một lần đi qua làm đủ lý do lật mọi mô hình; điều muốn hỏi là lấy tiêu chí nào gọi một giản lược là hữu ích.",
        "Source A is the fictional essay A Map Is Not a Footprint, using maps as a metaphor for models and discussing how abstraction answers particular questions. Routes are illustrative, not field measurements or a navigation-product review. The author neither treats models as original life nor makes one personal walk sufficient to overthrow every model. The question is what criterion makes a simplification useful.",
      ],
      [
        "作者写道，纸上把道路画成线，首先是为了让某种关系变得可见。线条没有石板的湿冷，不因此失去指示方向的作用；可若用线条直接回答谁走起来最省力，就要检查它是否记录台阶、坡度与行走条件。把暂未表示的细节当作不存在，无异于把记录的边界误当成现实的边界。",
        "Tác giả viết rằng vẽ đường thành nét trên giấy trước hết để làm một quan hệ thấy được. Nét không có lạnh ướt của đá lát, không vì vậy mất tác dụng chỉ hướng; nhưng dùng nét trả lời ai đi đỡ sức nhất thì phải kiểm tra có ghi bậc, độ dốc, điều kiện đi không. Coi chi tiết chưa biểu thị là không tồn tại chẳng khác gì lầm ranh giới ghi chép thành ranh giới thực tế.",
        "Drawing roads as lines first makes a relationship visible. Lines lack paving stones' damp chill without losing their directional use. But asking those lines who can walk with least effort requires checking stairs, slopes and walking conditions. Treating unrepresented detail as nonexistent amounts to confusing a record's boundaries with reality's boundaries.",
      ],
      [
        "设例中，甲路长二百米，有台阶；乙路长二百六十米，有坡道。只比较距离，甲路较短，这个判断与设定相符。若一位学生抱着重纸箱，距离较短未必更适合；选择乙路需要另看坡度等条件，也不能只凭坡道二字宣布任何人都走得轻松。评价问题换了，所需的信息就可能随之改变。",
        "Ví dụ cho tuyến A dài hai trăm mét, có bậc; tuyến B hai trăm sáu mươi mét, có đường dốc. Chỉ so khoảng cách thì A ngắn hơn, đúng dữ kiện giả định. Một sinh viên ôm thùng nặng thì ngắn chưa chắc hợp hơn; chọn B cần xem độ dốc cùng điều kiện khác, không vì hai chữ đường dốc mà tuyên bố ai cũng đi nhẹ. Câu hỏi đánh giá đổi thì thông tin cần có cũng có thể đổi.",
        "In the example, Route A is two hundred meters with stairs; B is two hundred sixty with a ramp. Comparing distance alone, A is shorter, consistent with the setup. For a student carrying a heavy box, shorter need not be more suitable. Choosing B requires examining slope and other conditions, not declaring every walker comfortable because it has a ramp. Changed evaluation questions may require changed information.",
      ],
      [
        "因此作者区分简化、遗漏与误用。简化针对所问的问题选择关系，遗漏提醒某些信息没有进入表示，误用则把本来有限的答案推到别的问题。三者不能混成一个贬词。换言之，最短路可以是一个清楚的回答，却不是最好走的自动同义词；不说明谁在走、为何而走，最好这个词就把需要讨论的标准藏起来了。",
        "Vì vậy tác giả tách giản lược, bỏ sót và dùng sai. Giản lược chọn quan hệ theo câu hỏi; bỏ sót nhắc thông tin chưa vào biểu thị; dùng sai đẩy đáp án vốn có hạn sang câu hỏi khác. Không được gộp cả thành một từ chê. Nói cách khác, ngắn nhất có thể là đáp án rõ, nhưng không tự đồng nghĩa dễ đi nhất; không nói ai đi, đi để làm gì thì tốt nhất che tiêu chí cần bàn.",
        "The author separates simplification, omission and misuse. Simplification selects relations for a question; omission notes information outside a representation; misuse extends a limited answer to a different question. They are not one dismissive label. In other words, shortest can be a clear answer without automatically meaning easiest to walk. Best conceals a disputed criterion unless who walks and why are specified.",
      ],
      [
        "他也承认，问题与使用者会变，模型的适用条件应允许复查。有人觉得路难走，可以提示新的检查项目，但感受本身不能直接给出坡度数值或所有人的耗时。脚印提醒我们曾有人经过，并不替每一种测量作答。比喻在这里打开思路，不能承担没有实际资料支持的精确结论。",
        "Tác giả cũng nhận câu hỏi và người dùng đổi, nên điều kiện áp dụng mô hình cần cho xem lại. Có người thấy đường khó đi có thể gợi kiểm tra mới, nhưng cảm giác không tự cho số độ dốc hay thời gian của mọi người. Dấu chân nhắc từng có người qua, không đáp thay mọi phép đo. Ẩn dụ ở đây mở lối nghĩ, không gánh kết luận chính xác thiếu tư liệu thực tế.",
        "Questions and users can change, so applicability should be reviewable. A report that a path feels difficult can suggest new checks, but feelings alone give neither slope values nor everyone's travel time. Footprints remind us someone passed without answering every measurement. The metaphor opens thought rather than supplying precise conclusions without actual data.",
      ],
      [
        "来源乙是读者的札记。写作者说，昨天拿一张去年的展馆导览图找入口，图上画着侧门，到达时却锁着。他绕到正门才进去，对这次使用很失望。图上没有营业时间或当天入口调整的说明。札记保留了到达时的情况，不说明侧门是否永久关闭，也没有比较所有版本的导览图。",
        "Nguồn B là ghi chú của người đọc. Người viết kể hôm qua lấy bản hướng dẫn phòng triển lãm năm trước tìm lối vào; bản vẽ cửa bên nhưng đến thì khóa. Phải vòng tới cửa chính mới vào, thất vọng về lần dùng đó. Bản không có giờ mở hay thay đổi cửa ngày ấy. Ghi chép giữ tình trạng lúc tới, không nói cửa bên đóng mãi, cũng không so mọi phiên bản bản đồ.",
        "Source B is a reader's note: yesterday an exhibition guide from the previous year showed a side entrance, but it was locked on arrival. The writer went around to the main entrance, disappointed with that use. The guide contained neither hours nor that day's entrance changes. The note records the arrival situation, not permanent closure or comparison of every guide edition.",
      ],
      [
        "札记继而主张，既然地图不是现实，就应该全部弃用，只相信亲身经验；作者所谓简化，不过是替信息不全开脱。然而，他也承认图上的正门位置帮助自己找到入口。这个承认使批评更复杂：侧门的状态没有及时说明，可以质疑这次信息的适用性，却不能抹掉正门位置仍提供的帮助。",
        "Ghi chú tiếp cho rằng bản đồ không là thực tế thì nên bỏ hết, chỉ tin trải nghiệm riêng; giản lược tác giả nói chỉ biện hộ thiếu thông tin. Nhưng người viết cũng nhận vị trí cửa chính trên bản giúp tìm vào. Lời nhận làm phê bình phức tạp hơn: chưa nói kịp trạng thái cửa bên có thể khiến hỏi tính áp dụng lần này, không xóa giúp đỡ còn có từ vị trí cửa chính.",
        "The note then argues that maps should all be discarded because they are not reality, trusting only personal experience, and calls simplification an excuse for incomplete information. Yet the writer admits that the main entrance's mapped location helped. That complicates the criticism: the missing side-door status calls this use's applicability into question without erasing help from the main entrance location.",
      ],
      [
        "论述者也不能拿正门位置有用来要求读者收回全部不满。方向信息与开放状态是不同项目，使用者本来需要哪一种，应清楚说出。若打算改图，可提出标版本日期、另查当天入口安排等建议，但这些尚未执行。更新后是否更便于使用，仍要以相应问题检验，不能预先宣称已消除所有误导。",
        "Người luận cũng không được vì vị trí cửa chính hữu ích mà đòi người đọc rút hết bất mãn. Chỉ hướng và tình trạng mở là hai mục khác; cần nói rõ người dùng cần gì. Định sửa thì có thể đề nghị ghi ngày phiên bản, tra thêm bố trí cửa hôm đó, nhưng chưa thực hiện. Cập nhật có dễ dùng hơn không cần kiểm tra theo câu hỏi tương ứng, chưa được tuyên bố xóa mọi chỉ dẫn sai.",
        "The essayist cannot demand withdrawal of all dissatisfaction because the main-entrance location helped. Direction and opening status are different items; the user's actual need should be explicit. Version dates and separate checks of current entrances can be proposed, but are unimplemented. Improved usability after updates still needs purpose-matched testing, not advance claims that every misleading impression is removed.",
      ],
      [
        "读这组材料时，应把类比所对应的部分与未对应的部分分开。地图之于方向、模型之于特定关系，可以帮助讨论；由此断言所有模型都可靠或都无用，就越过了类比。札记提供一次遭遇和情绪，论述提供区分问题的框架，两者可以互相提出疑问，却不能替对方补出没有记录的数据。",
        "Đọc nhóm tư liệu cần tách phần tương ứng và không tương ứng của ví dụ so. Bản đồ với hướng, mô hình với quan hệ cụ thể giúp bàn; từ đó nói mọi mô hình đáng tin hoặc vô dụng là vượt phép so. Ghi chú cho một lần gặp và cảm xúc, bài luận cho khung tách câu hỏi; hai bên đặt câu hỏi cho nhau được, không điền hộ số liệu chưa ghi.",
        "Separate what the analogy maps and leaves unmapped. Maps for direction and models for particular relations aid discussion; declaring all models reliable or useless exceeds that analogy. The note supplies an encounter and feeling; the essay supplies a framework for distinguishing questions. They can question each other without supplying unrecorded data on the other's behalf.",
      ],
      [
        "精细转述不仅换个较顺的说法，还须保留原判断的范围。把未必适合重物搬运改成一定危险，或把一次入口失望改成全部工具无效，都不是换言之，而是增加结论。可以提出明确建议，也可以批评遗漏；关键是让每个推断知道自己从哪一项事实出发，在哪一步还需要继续核对。",
        "Thuật lại tinh tế không chỉ đổi sang lời trôi hơn, còn giữ phạm vi nhận định. Sửa chưa chắc hợp mang đồ nặng thành chắc chắn nguy hiểm, hay một lần thất vọng tìm cửa thành mọi công cụ vô hiệu, không phải nói cách khác mà thêm kết luận. Có thể đề nghị rõ và phê bỏ sót; quan trọng là mỗi suy luận biết đi từ sự thật nào, bước nào còn cần đối chiếu.",
        "Precise reformulation requires preserving scope, beyond finding smoother wording. Turning may not suit carrying heavy objects into certainly dangerous, or one entrance disappointment into every tool ineffective, adds conclusions rather than restates them. Clear proposals and criticism of omissions are possible; each inference should identify its starting fact and the step requiring further checking.",
      ],
    ],
    explanation: [
      "Phân tích phép ví bằng câu hỏi nó trả lời và phần tương ứng, giữ giản lược khác dùng sai. Dùng 无异于 cho một sự tương đương cần được chứng minh, 换言之 cho chuyển lời vẫn giữ nghĩa và phạm vi. Từ khoảng cách, trải nghiệm và phản hồi, viết hướng dẫn không hứa kết quả chưa được kiểm tra.",
      "Analyze an analogy through its question and mapped features, keeping simplification distinct from misuse. Use 无异于 for an equivalence that needs grounds and 换言之 for reformulation preserving meaning and scope. Turn distance, experience and feedback into guidance without promising untested outcomes.",
      "按所答问题及对应部分分析类比，区分简化与误用。用“无异于”提出须有依据的等同，以“换言之”保持意义和范围地转述。结合距离、经历与反馈写导引，不承诺未经检验的结果。",
    ],
    objectives: [
      [
        "Theo dõi mô hình trả lời khoảng cách hay phù hợp đi bộ, không âm thầm đổi tiêu chí tốt nhất.",
        "Track whether a model answers distance or walking suitability without silently changing best's criterion.",
        "追踪模型回答距离还是行走适合度，不暗换最好的标准。",
      ],
      [
        "Đối chiếu ví dụ giả định và một lần gặp cửa khóa; giữ hữu ích cục bộ cùng điều còn thiếu.",
        "Compare an illustrative case and one locked-door encounter, retaining local use and missing information.",
        "比较设例与一次锁门遭遇，保留局部作用与缺少信息。",
      ],
      [
        "Viết lời bình và chuyển thành lời hướng dẫn, giữ phản hồi cá nhân khác đo lường hoặc kết quả cập nhật.",
        "Write commentary and mediate it into guidance, separating personal feedback from measurements or update outcomes.",
        "写评论并转成导引，区分个人反馈、测量与更新结果。",
      ],
    ],
    points: [
      {
        title: [
          "Nêu tương đương có căn cứ bằng 无异于",
          "Grounded equivalence with 无异于",
          "用“无异于”提出有据等同",
        ],
        explanation: [
          "无异于 nghĩa chẳng khác gì, đưa một hành động hoặc nhận định gần tương đương với điều sau. Trong bài, coi điều chưa vẽ là không có làm lẫn ghi chép với thực tế. Phải chỉ quan hệ tương đương này, không chỉ tăng sức câu bằng chữ mạnh; nó không chứng minh mọi bản đồ vô dụng hoặc một người đại diện tất cả.",
          "无异于 means amounts to or is no different from, presenting an action or claim as equivalent to what follows. Here treating undrawn things as absent confuses a record with reality. Explain that equivalence rather than merely intensifying wording; it proves neither all maps useless nor one person representative of everyone.",
          "“无异于”表示没有区别、相当于，把行动或判断与后者作等同。这里把未画出当作不存在混淆记录与现实。须交代等同关系，不只增强语势；它不证明所有地图无用或一人代表全体。",
        ],
        examples: [
          [
            "把未标出当不存在，无异于混淆记录与现实。",
            "Bǎ wèi biāo chū dàng bù cúnzài, wúyìyú hùnxiáo jìlù yǔ xiànshí.",
            "Coi chưa đánh dấu là không tồn tại chẳng khác gì lẫn ghi chép với thực tế.",
            "Treating unmarked things as absent amounts to confusing a record with reality.",
          ],
          [
            "不说明标准便说最好，无异于把问题藏起来。",
            "Bù shuōmíng biāozhǔn biàn shuō zuì hǎo, wúyìyú bǎ wèntí cáng qǐlái.",
            "Nói tốt nhất không nêu tiêu chí chẳng khác gì giấu câu hỏi.",
            "Calling something best without a criterion amounts to hiding the question.",
          ],
        ],
      },
      {
        title: [
          "Chuyển lời giữ phạm vi bằng 换言之",
          "Scope-preserving reformulation with 换言之",
          "用“换言之”保持范围地转述",
        ],
        explanation: [
          "换言之 báo sẽ dùng lời khác diễn đạt cùng ý, không cho phép thêm mức chắc chắn hoặc mở phạm vi. Đổi chưa chắc phù hợp thành chắc chắn nguy hiểm là kết luận mới, không phải thuật lại. Cần đối chiếu chủ thể, điều kiện và từ chỉ khả năng trước và sau; diễn đạt trôi chảy vẫn có thể sai nghĩa.",
          "换言之 announces another expression of the same point, not permission to add certainty or scope. Replacing may not suit with certainly dangerous creates a new conclusion. Compare subject, conditions and modality before and after; fluent wording can still distort meaning.",
          "“换言之”表示换一种说法表达同一点，不许可增加确定程度或扩大范围。把未必适合变成一定危险是新结论。须比较前后的主体、条件与可能词，流畅表达也可能改变意义。",
        ],
        examples: [
          [
            "距离较短，换言之，只在长度这一项占优。",
            "Jùlí jiào duǎn, huànyánzhī, zhǐ zài chángdù zhè yí xiàng zhàn yōu.",
            "Khoảng cách ngắn hơn, nói cách khác chỉ có lợi ở mục độ dài này.",
            "Shorter distance means an advantage specifically in length.",
          ],
          [
            "这次使用有遗漏，换言之，适用条件需要核对。",
            "Zhè cì shǐyòng yǒu yílòu, huànyánzhī, shìyòng tiáojiàn xūyào héduì.",
            "Lần dùng này có thông tin thiếu, nói cách khác cần đối chiếu điều kiện áp dụng.",
            "Missing information in this use means the applicability conditions need checking.",
          ],
        ],
      },
    ],
    vocabulary: [
      [
        "模型",
        "móxíng",
        "mô hình biểu thị một quan hệ",
        "model representing a relationship",
        "表示某种关系的模型",
      ],
      [
        "抽象",
        "chōuxiàng",
        "chọn quan hệ khái quát khỏi chi tiết",
        "abstraction",
        "从具体细节中提取关系",
      ],
      [
        "类比",
        "lèibǐ",
        "so tương ứng giữa các trường hợp",
        "analogy",
        "比较不同对象的对应部分",
      ],
      [
        "简化",
        "jiǎnhuà",
        "giảm chi tiết cho mục đích",
        "simplification",
        "为一定目的减少细节",
      ],
      ["遗漏", "yílòu", "thông tin bị bỏ ngoài", "omission", "未纳入的信息"],
      [
        "误用",
        "wùyòng",
        "dùng sai mục đích hoặc phạm vi",
        "misuse",
        "在不合适的问题或范围使用",
      ],
      [
        "适用性",
        "shìyòngxìng",
        "khả năng phù hợp mục đích",
        "applicability",
        "适合某一目的的程度",
      ],
      [
        "框架",
        "kuàngjià",
        "khung tổ chức câu hỏi",
        "framework",
        "组织问题的基本结构",
      ],
      [
        "札记",
        "zhájì",
        "ghi chú sau đọc hoặc gặp việc",
        "reading or encounter notes",
        "阅读或经历后写的记录",
      ],
      [
        "开脱",
        "kāituō",
        "biện hộ giảm trách",
        "excuse",
        "为问题推卸或减轻责任",
      ],
      ["坡度", "pōdù", "mức nghiêng của đường", "slope", "道路倾斜的程度"],
      ["耗时", "hàoshí", "thời gian cần dùng", "time taken", "所花的时间"],
      ["导航", "dǎoháng", "hướng dẫn đường đi", "navigation", "引导路线"],
      ["原件", "yuánjiàn", "bản gốc", "original", "原来的物件或文本"],
      [
        "贬词",
        "biǎncí",
        "từ mang đánh giá thấp",
        "dismissive word",
        "带贬低评价的词",
      ],
      [
        "转述",
        "zhuǎnshù",
        "nói lại ý theo lời khác",
        "reformulate",
        "用其他话表达原有意思",
      ],
      ["无异于", "wúyìyú", "chẳng khác gì", "amounts to", "相当于或没有区别"],
      [
        "换言之",
        "huànyánzhī",
        "nói cách khác",
        "in other words",
        "换一种说法表达同一点",
      ],
    ],
    questions: [
      [
        "甲路二百米、乙路二百六十米这一组信息的性质是什么？",
        [
          "论述设例，支持例内距离比较而非实测报告",
          "已验证所有人走乙路更安全的试验",
          "昨天展馆所有入口的实际测量值",
        ],
        0,
        "材料标明设例；甲路较短只回答距离，不能冒充现场或全体使用者结果。",
      ],
      [
        "从距离最短改成最好走，需要注意什么？",
        [
          "二者天然同义，不需要使用者信息",
          "评价问题改变，可能需台阶、坡度及行走条件",
          "只要有坡道就保证任何人都轻松",
        ],
        1,
        "最短和适合涉及不同标准，坡道一词也不保证所有条件。",
      ],
      [
        "札记里侧门锁着能直接支持哪项？",
        [
          "侧门永久关闭且全部导览图失效",
          "所有地图都没有任何实际价值",
          "这次到达时侧门未开，状态适用性应检查",
        ],
        2,
        "它记录这次遭遇，不给永久状态、全部版本或所有工具的结论。",
      ],
      [
        "正门位置帮助找到入口，对批评有什么影响？",
        [
          "保留一项作用，不取消对侧门状态缺漏的失望",
          "说明札记所有不满都必须撤回",
          "证明作者已完成新版并消除全部误导",
        ],
        0,
        "局部有用和使用中遗漏可以并存，不证明改图成功或要求消除感受。",
      ],
      [
        "把未必适合搬重物换成一定危险，为什么不合换言之？",
        [
          "新句字数更少所以必然更准确",
          "增加确定性与评价，改变原判断",
          "地图上已有所有人的受伤比例",
        ],
        1,
        "转述须保留主体、条件和可能程度；增加危险结论不是同义改写。",
      ],
      [
        "地图比喻在论述中的合适作用是什么？",
        [
          "替代坡度数值及每个人的实测耗时",
          "证明模型永远正确并免于任何反馈",
          "解释特定关系与使用边界，仍需问题对应的信息",
        ],
        2,
        "类比帮助区分问题，不直接给精确数据或全体模型结论。",
      ],
    ],
    typing: [
      "按词块重组，以“换言之”开头：适用条件／需要核对／换言之。",
      "换言之，适用条件需要核对。",
      "换言之改表达而保持同一判断；不要把需要核对改成已经更新成功。",
    ],
    pronunciation: [
      [
        "模型；模样",
        "móxíng; múyàng",
        "模型 đọc móxíng, 模样 đọc múyàng trong cách dùng ở đây. Đối chiếu từ và nghĩa trước câu, không áp một âm của 模 lên mọi từ. Đọc nhận định về mô hình với ngắt ở tiêu chí; giọng chắc không làm phép ví biến thành dữ kiện đo.",
        "模型 is móxíng and 模样 múyàng in these uses. Check word and meaning before the sentence rather than applying one 模 reading everywhere. Pause at the criterion in claims about models; confident delivery does not turn an analogy into measured data.",
        "这里模型读móxíng，模样读múyàng，先核词义再读句，不把模的一种读音套给所有词。谈模型时在标准处停顿，肯定语气不使类比变成测量资料。",
      ],
      [
        "测量；数量",
        "cèliáng; shùliàng",
        "测量 là cèliáng khi nói đo, 数量 là shùliàng khi nói số lượng. Phân biệt thanh hai và thanh bốn của 量 rồi luyện câu dài. Trước khi đọc số, xác định đó là giả định hay đo thật; phát âm số đúng không làm dữ liệu giả định thành kết quả thực địa.",
        "测量 is cèliáng for measuring and 数量 shùliàng for quantity. Distinguish 量's second and fourth tones before long sentences. Identify hypothetical versus measured figures before reading them; correct number pronunciation does not turn an illustration into a field result.",
        "测量表示测读cèliáng，数量表示多少读shùliàng，先区分量的二声与四声再练长句。读数前说明是设例或实测，数字读准不把设定变成现场结果。",
      ],
    ],
    writing: {
      prompt: [
        "Viết 350–700 chữ Hán bình hai nguồn: giải thích phép ví giúp tới đâu, giữ một lợi ích và một thiếu hụt, sửa lời bỏ hết bản đồ. Sau đó chuyển thành ba bước hướng dẫn sinh viên mới kiểm tra bản dẫn đường; bước đề nghị không phải đã làm, không thêm nguy hiểm hoặc kết quả đo.",
        "Write 350–700 Han characters evaluating both sources: explain the analogy's reach, retain one benefit and one gap, and repair rejection of all maps. Then give a newcomer three checking steps. Proposed steps are not completed actions; invent no danger or measurements.",
        "用350—700个汉字评论两来源：说明类比支持到哪里，保留一项作用及一项遗漏，修正全部弃图。再转成新生可用的三步核对；建议不等于已做，不添加危险或测量结果。",
      ],
      model:
        "《地图不是脚印》借地图说明模型如何回答特定问题，并未把简化等同于错误。设例甲路二百米、乙路二百六十米，甲较短符合距离标准；搬重物是否适合仍要看台阶、坡度等条件，不能从坡道直接保证所有人轻松。换言之，最短路不自动等于最好走。把未标出当不存在，无异于混淆记录与现实；但这也不证明所有模型无用。札记记下到达时侧门锁着，足以提出当天入口状态需要核对，却不给永久关闭或全部版本失效的结论。正门位置仍帮助找到入口，应该保留，同时不要求读者撤回失望。地图类比解释关系，亲身遭遇提示检查项目，两者都不能替代未有的坡度或耗时数据。给新生的导引可分三步：先说明自己要找方向、开放入口还是合适搬运路线；再核对版次、所标项目与当天安排；最后把未明条件询问清楚，必要时比较其他路线并记录这次反馈。这是建议流程，未报告已经改图或解决所有误导。若转述成一定危险、所有地图都无效，就增加了原文没有的判断；解释应让每一步回到相应依据，而不让顺口的口号取代条件。",
      rubric: [
        [
          "Giữ ví dụ giả định và tiêu chí khoảng cách, không biến ramp thành bảo đảm.",
          "Retain illustrative status and distance criterion without making ramps a guarantee.",
          "保留设例与距离标准，不把坡道当保证。",
        ],
        [
          "Giữ tác dụng cửa chính và thiếu trạng thái cửa bên, không bác cảm xúc hay khái quát mọi bản.",
          "Retain main-entrance help and side-door status gaps without dismissing feeling or generalizing to all editions.",
          "保留正门帮助与侧门状态缺漏，不取消情绪或推广所有版本。",
        ],
        [
          "Phân tích tương ứng phép ví và giới hạn; chuyển lời không tăng chắc chắn hoặc thêm số đo.",
          "Explain mapped features and limits; reformulate without increased certainty or added measurements.",
          "分析对应与边界，转述不增确定性或测量。",
        ],
        [
          "Ba bước phù hợp người mới, giữ đề nghị khác thực hiện và kết quả chưa kiểm tra.",
          "Offer newcomer-appropriate steps, separating proposals from implementation and untested results.",
          "三步合新生，区分建议与落实、结果未检验。",
        ],
      ],
    },
    speaking: {
      prompt: [
        "Chuẩn bị 350–700 chữ Hán rồi giải thích cho sinh viên mới vì sao bản đồ có ích nhưng không thay mọi câu hỏi. So hai nguồn và hỏi người nghe xác định tiêu chí trước chọn. Đọc số với nhãn ví dụ, giữ phản hồi cá nhân và đề nghị kiểm tra, không hứa đường nào luôn tốt nhất.",
        "Prepare 350–700 Han characters explaining to newcomers why maps help without answering every question. Compare sources and ask listeners to name a criterion before choosing. Label figures illustrative, retain feedback and checks, and promise no universally best route.",
        "准备350—700个汉字并向新生解释地图有用却不代答所有问题。比较来源，请听者先说明选择标准。数字标为设例，保留反馈及检查，不承诺某路永远最好。",
      ],
      model:
        "先请大家说，找路时你要回答哪一个问题：距离多短、入口是否开放，还是抱纸箱怎样更方便？来源甲用地图比喻模型，设了二百米有台阶的甲路与二百六十米有坡道的乙路。这些是设例，甲较短不等于对所有人最好走，坡道也不保证每个人轻松。换言之，标准变了，可能需要另一组信息。把图上没有标出的东西当作不存在，无异于让记录代替现实；反过来，一次走不通也不能推成所有图无用。来源乙到侧门时门锁着，这次失望应该被听见，但图上的正门位置又提供了帮助。我们要分开方向与开放状态，而不是要求读者接受一切或拒绝一切。请先核对版次和标出的项目，再查当天入口安排；若要搬运，还要询问台阶、坡度及自己的条件。这些是可以做的检查，不是已经取得的更新效果。现在请你说明，若只知道路线较短，还缺什么才能判断是否适合抱重物？可以从个人感受提出线索，却不要把感受报成坡度数值或每个人的耗时。模型不是生活原件，但用途可以明确；亲身经验也有范围，需要继续核对。",
      rubric: [
        [
          "Mở bằng câu hỏi để nêu tiêu chí, ghi số là ví dụ chứ không đo thật.",
          "Open with a criterion question and label figures illustrative.",
          "开场用问题说明标准，设例数字不当实测。",
        ],
        [
          "So tác dụng cùng thiếu hụt, không biến phản hồi một người thành toàn thể.",
          "Compare help and gaps without making one person's feedback universal.",
          "比较作用与遗漏，不把一人反馈推广全体。",
        ],
        [
          "Đọc rõ 模型 và 测量, ngắt ở điều kiện và từ chỉ khả năng.",
          "Pronounce 模型 and 测量, pausing at conditions and modality.",
          "读准模型与测量，在条件及可能词处停顿。",
        ],
        [
          "Mời trả lời để kiểm tra hiểu và giữ đề nghị chưa làm, không hứa đã giải lỗi.",
          "Invite a checking answer and retain unimplemented proposals without promising solved problems.",
          "邀请回答以核对理解，保留建议未做，不承诺已解决。",
        ],
      ],
    },
    review: [
      [
        "Không nhìn bài, tách ba câu hỏi khoảng cách, sức đi và cửa mở; nêu thông tin còn cần cho mỗi câu. Gọi đúng hai số là ví dụ và một cửa khóa là một lần gặp.",
        "Without the text, separate distance, walking effort and open-entrance questions with needed information. Label figures illustrative and the locked door one encounter.",
        "不看材料，分距离、省力和开放入口三个问题及所需信息；把两数称为设例，把锁门称为一次遭遇。",
      ],
      [
        "Chọn một phép ví khác; viết phần tương ứng và phần không đủ kết luận. Dùng 换言之 đổi lời nhưng giữ chủ thể, điều kiện và khả năng; kiểm tra xem có tự thêm khẳng định không.",
        "Choose another analogy and mark mapped features and unproved conclusions. Reformulate with 换言之 while preserving subject, conditions and possibility; check added assertions.",
        "另选类比，列对应部分与未证结论。用换言之保持主体、条件与可能地改说，检查是否新增判断。",
      ],
    ],
  },
  {
    title: [
      "Lời trích thuộc ai: giọng kể và khoảng cách lập trường",
      "Whose quotation: narrative voices and distance",
      "引语属于谁：叙述声音与立场距离",
    ],
    paragraphs: [
      [
        "本课来源甲、乙均为虚构，分别是一篇市集特写和编辑往来。练习不是判断人物谁更讨喜，而是辨认文章里的声音：谁观察、谁引述、谁猜想，读者又把哪一种声音误当成了作者认可的立场。材料没有提供真实市集的调查数据，也不要求把一次场景推广为所有小店的命运。",
        "Nguồn A và B đều là tư liệu giả định: một bài phóng sự về chợ và trao đổi với biên tập viên. Bài tập không chọn nhân vật đáng mến hơn, mà nhận diện các giọng trong bài: ai quan sát, ai trích lời, ai phỏng đoán, độc giả đã nhận lầm giọng nào thành lập trường tác giả tán thành. Tư liệu không cho số liệu điều tra một chợ thật, cũng không yêu cầu khái quát cảnh một lần thành số phận mọi tiệm nhỏ.",
        "Sources A and B are fictional: a market feature and editorial correspondence. The task is not to choose the most likeable character but to identify voices: who observes, quotes or speculates, and which voice a reader mistakes for an author-endorsed position. No survey of a real market is supplied, nor should one scene be generalized into the fate of every small shop.",
      ],
      [
        "来源甲《收摊以后》写：傍晚我经过市集，听见卖碗的顾叔对隔壁说，如今大家只认包装，谁还肯看碗底。隔壁没有接话，正低头把剩下的花捆好。顾叔的抱怨先到我的耳朵，街另一头的灯才逐盏亮起。我也曾顺着这句话想，旧手艺恐怕已经无人问津；但这个念头很快被桌边的一次停步打断。",
        "Nguồn A, Sau lúc dọn hàng, kể: chiều tối tôi qua chợ, nghe chú Cố bán bát nói với quầy bên rằng giờ ai cũng chỉ biết bao bì, còn ai chịu xem đáy bát. Người bên cạnh không đáp, đang cúi bó hoa còn lại. Tôi nghe lời than của chú trước khi đèn đầu phố kia lần lượt sáng. Tôi cũng từng theo lời ấy nghĩ nghề cũ e chẳng còn ai hỏi, nhưng ý nghĩ nhanh chóng bị một người dừng cạnh bàn ngắt.",
        "Source A, After Packing Up, describes an evening walk past the market. Bowl seller Uncle Gu tells the neighboring stall that people now care only about packaging and asks who still looks under a bowl. The neighbor does not answer, bending over the remaining flowers. The narrator hears the complaint before lights appear at the other end of the street, briefly thinking old craftsmanship may have no audience. A pause beside the table interrupts that thought.",
      ],
      [
        "一位年轻人拿起碗，翻过来看底上的印，再问这种釉色是不是每只都一样。顾叔把两只并排，请他看边缘的深浅，说手做的总会有点差别。年轻人听完没有买，说要先量家里架子的空位。顾叔点头，把碗放回去。特写只记下询问和暂不购买，不能把停步写成成交，也不能从未成交断定询问是假装欣赏。",
        "Một người trẻ cầm bát, lật xem dấu dưới đáy, hỏi màu men mỗi chiếc có giống nhau không. Chú Cố đặt hai chiếc cạnh nhau, chỉ độ đậm nhạt ở mép và nói làm tay luôn có chút khác. Người trẻ nghe xong không mua, nói cần đo chỗ trống trên kệ nhà trước. Chú gật, đặt bát lại. Phóng sự chỉ ghi hỏi và tạm chưa mua; không biến dừng xem thành giao dịch, cũng không từ chưa bán suy ra lời hỏi là giả vờ thích.",
        "A young visitor lifts a bowl, checks the mark underneath and asks whether the glaze is identical on every piece. Gu puts two bowls side by side, showing differences at the rim and explaining variation in handmade work. The visitor buys nothing, saying the space on a shelf at home must first be measured. Gu nods and puts the bowls back. Inquiry and deferred purchase are recorded; stopping is not a sale, and no sale does not prove that appreciation was pretended.",
      ],
      [
        "我把刚才的无人问津划掉，改成这一晚有人问，却不知道后来会不会回来。着眼于这次交谈，抱怨提供了顾叔当时的失望，停步则使我的早先判断失去绝对性。两者可以同时留在文章里；卖者的情绪不因一次询问便消失，文章也不因保留抱怨就附和其中的每个全称判断。",
        "Tôi gạch ý chẳng ai hỏi, đổi thành tối này có người hỏi nhưng chưa biết sau có trở lại không. Xét cuộc trò chuyện lần này, lời than cho biết chú Cố lúc đó thất vọng, việc dừng xem khiến nhận định trước của tôi hết tuyệt đối. Có thể giữ cả hai trong bài; cảm xúc người bán không biến mất chỉ vì một câu hỏi, bài giữ lời than cũng không có nghĩa hùa theo mọi khẳng định toàn thể trong lời ấy.",
        "The narrator crosses out the thought that nobody asks and substitutes: someone asked this evening, but a return is unknown. Looking at this conversation, the complaint conveys Gu's disappointment while the visitor's pause removes the earlier judgment's absoluteness. Both can remain in the feature. One inquiry does not erase the seller's feelings, and preserving his complaint does not endorse every universal assertion it contains.",
      ],
      [
        "来源乙是编辑给作者的短信：开头很有现场感，但若只摘出谁还肯看碗底，读者可能把反问当作整篇结论。请考虑在导语中交代后面的询问，或把那句抱怨明确归给顾叔。编辑没有要求删去人物，也没有宣布采访已验证大家只认包装；他的意见着眼于摘引后仍能辨认话语归属。",
        "Nguồn B là tin biên tập gửi tác giả: mở bài tạo cảm giác tại chỗ tốt, nhưng nếu chỉ trích còn ai xem đáy bát, người đọc có thể lấy câu hỏi tu từ thành kết luận cả bài. Hãy cân nhắc nêu lần hỏi sau đó trong đoạn dẫn, hoặc gắn rõ lời than với chú Cố. Biên tập không yêu cầu xóa nhân vật, cũng không tuyên bố phỏng vấn đã xác minh ai cũng chỉ biết bao bì; ý kiến nhắm việc còn nhận ra lời thuộc ai sau khi trích.",
        "Source B is an editor's message to the author. The opening has a strong sense of place, but extracting only who still looks under a bowl could make a rhetorical question seem the whole feature's conclusion. The editor suggests mentioning the subsequent inquiry in the lead or explicitly attributing the complaint to Gu. Neither deleting the character nor declaring an interview has verified everyone's interest in packaging is requested. Attribution after extraction is the concern.",
      ],
      [
        "作者回复：我愿意调整导语，不愿把顾叔改写成他没有说过的乐观口吻。有人问过这一回，不等于手艺从此没有困难；我也不能替年轻人许诺一定回来。把引语放回叙事位置，既不是替所有抱怨背书，也不是借一个反例取消人物说话的资格。回复表达修订意向，材料未附修改后的全文。",
        "Tác giả đáp: tôi sẵn lòng chỉnh đoạn dẫn, không muốn viết lại chú Cố thành giọng lạc quan chú chưa nói. Có người hỏi lần này không đồng nghĩa từ nay nghề không khó; tôi cũng không thể hứa thay người trẻ chắc sẽ quay lại. Đặt trích dẫn về vị trí kể không là bảo chứng mọi lời than, cũng không dùng một phản ví dụ tước tư cách nói của nhân vật. Đây là ý định sửa; tư liệu không kèm toàn văn đã sửa.",
        "The author agrees to adjust the lead while refusing to give Gu an optimistic tone he never used. This inquiry does not mean craftsmanship will face no further difficulties, and the author cannot promise the visitor's return. Restoring a quotation's narrative position neither endorses all complaints nor uses one counterexample to disqualify a character from speaking. The reply states an intention to revise; no revised full text is attached.",
      ],
      [
        "一张读者留言写：作者终于承认年轻人都不懂手艺，编辑却要用一次围观粉饰生意很好。留言把顾叔的话、叙述者曾有的念头和最后的改写压成一个立场，又把编辑的归属提醒换成了市场成绩。它注意到开头的强烈口吻，却忽略谁说、何时想以及后来为何划掉，因而需要保留观察、修正归因。",
        "Một lời độc giả nói: tác giả cuối cùng thừa nhận người trẻ đều không hiểu nghề, biên tập lại dùng một lần xem để tô thành kinh doanh tốt. Lời ấy nén câu của chú Cố, ý từng có của người kể và chỉnh cuối thành một lập trường, đổi nhắc gán lời của biên tập thành thành tích thị trường. Nó nhận ra giọng mạnh ở mở bài, nhưng bỏ ai nói, nghĩ lúc nào và sau vì sao gạch; cần giữ quan sát, sửa quy kết.",
        "A reader's comment says the author finally admits young people know nothing of craft, while the editor uses one onlooker to disguise business as thriving. It compresses Gu's remark, the narrator's former thought and the later correction into one position, then converts an attribution reminder into market performance. It notices the strong opening tone but overlooks who speaks, when the thought occurs and why it is crossed out. Keep that observation while repairing attribution.",
      ],
      [
        "细读可把同一句话放在三个框内：人物原话、叙述者的过去判断、作者安排的反思。框不是给每人分配永久身份，而是追踪这一段里声音怎样转移。引号标出部分引语，但无引号的转述也需要主体；第一人称可以报告自己以前误想，并不使那个误想自动成为文章现在的主张。",
        "Đọc kỹ có thể đặt câu tương tự trong ba khung: lời nhân vật, phán đoán trước của người kể, phản tư tác giả bố trí. Khung không cấp căn cước vĩnh viễn cho từng người, mà theo chuyển giọng trong đoạn này. Ngoặc kép đánh dấu một số trích dẫn, lời kể gián tiếp không ngoặc vẫn cần chủ thể; ngôi tôi có thể báo mình từng nghĩ sai, không tự biến ý sai thành chủ trương hiện của bài.",
        "Close reading can place related wording in three frames: a character's words, the narrator's earlier judgment and a reflection arranged by the author. These frames track changing voices in this passage rather than permanent identities. Quotation marks indicate some quotations, but unquoted reported speech still needs a speaker. First person can report a former mistake without automatically making that mistake the feature's present claim.",
      ],
      [
        "口头介绍时，可先说顾叔当晚抱怨，再说叙述者一度认同而后修正。切换处停顿，说明这是转述，不必学人物的年龄口音，也不靠夸张语气暗示他愚蠢。若用手机标题概括，不妨把范围留在一次询问怎样改变判断；标题短可以取舍信息，却不应把未购买改成畅销。",
        "Khi giới thiệu nói, có thể nêu chú Cố than tối ấy rồi người kể một lúc đồng tình, sau sửa. Ngắt khi chuyển, nói đây là thuật lại; không cần bắt chước giọng theo tuổi, không dùng giọng quá mức ám chỉ chú ngốc. Tóm bằng tiêu đề trên điện thoại có thể giữ phạm vi một lần hỏi đổi phán đoán ra sao. Tiêu đề ngắn được chọn lọc, nhưng không nên biến chưa mua thành bán chạy.",
        "For an oral introduction, attribute Gu's complaint to that evening, then explain the narrator's brief agreement and later correction. Pause at transitions and identify reported speech. No imitation of an age-associated accent or exaggerated voice implying foolishness is necessary. A mobile headline can focus on how one inquiry changed a judgment. Brevity allows selection, but not changing no purchase into strong sales.",
      ],
      [
        "讨论的终点不是统一评价市集好坏，而是让每个判断找到对应的说话者、场景和证据。既保留人物经验，也标出作者与它的距离；既回应编辑建议，也承认尚无修订成品。下一步可试写导语，请读者复述声音归属，再核对哪里仍被误认，不能预先宣布这种安排已经消除所有误读。",
        "Kết thảo luận không nhằm thống nhất chợ tốt hay xấu, mà giúp từng nhận định tìm người nói, cảnh và căn cứ tương ứng. Giữ trải nghiệm nhân vật, đồng thời chỉ khoảng cách tác giả với nó; đáp đề nghị biên tập nhưng thừa nhận chưa có sản phẩm sửa. Có thể viết thử đoạn dẫn, nhờ độc giả thuật lời thuộc ai rồi kiểm chỗ còn lầm. Không tuyên bố trước bố trí ấy đã xóa mọi hiểu sai.",
        "Discussion should connect each judgment to its speaker, scene and evidence rather than agree whether the market is good or bad. Preserve experience while identifying the author's distance from it; respond to editorial suggestions while acknowledging no finished revision. A possible next step is a trial lead followed by readers' restatement of voice attribution and checks for remaining confusion. Do not announce that this arrangement has already eliminated every misreading.",
      ],
    ],
    explanation: [
      "Theo lời nhân vật, ý nghĩ trước và chỉnh sau của người kể. Dùng 既…也… giữ hai khía cạnh, 着眼于… chỉ tiêu điểm đánh giá. Tóm đúng người nói và trạng thái, không biến giữ lời than thành tán thành, một lần hỏi thành bán chạy hay ý định sửa thành bản đã xong.",
      "Track character speech, earlier thought and later narrative correction. Use 既…也… to retain two aspects and 着眼于… to specify evaluative focus. Attribute speech and status accurately: preserving a complaint is not endorsing it, one inquiry is not sales success, and intended revision is not a finished text.",
      "追踪人物言语、叙述者早先念头及后来修正。用既……也……并存两面，以着眼于……说明评价焦点。转述须明归属与状态，不把保留抱怨当附和、一次询问当畅销、修订意向当成品。",
    ],
    objectives: [
      [
        "Lập sơ đồ chuyển giọng: chú Cố nói, người kể từng nghĩ, sau gạch; phân biệt trích với tán thành.",
        "Map voice transitions from Gu's speech through former thought to correction; distinguish quotation from endorsement.",
        "标出顾叔说、叙述者曾想与后来划掉的声音转移，区分引述与认可。",
      ],
      [
        "Đánh giá lời độc giả bằng cả điểm quan sát có lý và quy kết quá mức, giữ chưa mua và chưa biết quay lại.",
        "Evaluate the reader's observation and overattribution, retaining no purchase and unknown return.",
        "评价留言的可据观察与过度归因，保留未购买及是否回来未知。",
      ],
      [
        "Viết đoạn dẫn và thuyết minh ngắn cho người đọc khác; ghi ý định, phản hồi chưa thử và phạm vi một cảnh.",
        "Write a lead and oral introduction for other readers, labeling intention, untested feedback and one-scene scope.",
        "为其他读者写导语并口头介绍，标意向、未试反馈与单次场景范围。",
      ],
    ],
    points: [
      {
        title: [
          "Giữ hai mặt bằng 既…也…",
          "Retaining two aspects with 既…也…",
          "用既……也……并存两面",
        ],
        explanation: [
          "既…也… có thể đặt hai thuộc tính hoặc hai việc song song, không tự tạo nguyên nhân hay phủ định nhau. Ở bài này dùng để vừa giữ trải nghiệm người bán vừa chỉ khoảng cách người viết. Hai vế nên cùng cấp diễn đạt; đừng biến việc ghi lời than thành chứng cứ tán thành mọi từ tuyệt đối trong đó.",
          "既…也… coordinates two properties or actions without automatically making them causal or contradictory. Here it retains the seller's experience alongside the writer's distance. Keep the clauses structurally parallel; recording a complaint is not evidence of endorsing all its absolute wording.",
          "既……也……可并列两种性质或行动，并不自动构成因果或互相否定。本课用来保留卖者经验并说明作者距离，两部分宜层次相称。记录抱怨不等于赞同其中所有绝对措辞，转述仍须说明谁在何时说。",
        ],
        examples: [
          [
            "文章既保留抱怨，也写出后来的一次询问。",
            "Wénzhāng jì bǎoliú bàoyuàn, yě xiě chū hòulái de yí cì xúnwèn.",
            "Bài vừa giữ lời than, vừa kể một lần hỏi sau đó.",
            "The feature both preserves the complaint and records a later inquiry.",
          ],
          [
            "介绍既说明话语归属，也保留结果未知。",
            "Jièshào jì shuōmíng huàyǔ guīshǔ, yě bǎoliú jiéguǒ wèizhī.",
            "Giới thiệu vừa nêu lời thuộc ai, vừa giữ kết quả chưa biết.",
            "The introduction explains attribution and preserves an unknown outcome.",
          ],
        ],
      },
      {
        title: [
          "Nêu tiêu điểm bằng 着眼于…",
          "Naming the focus with 着眼于…",
          "用着眼于……说明焦点",
        ],
        explanation: [
          "着眼于 nghĩa hướng chú ý hoặc cân nhắc vào một phương diện. Sau 于 có thể là danh ngữ như lời thuộc ai hoặc một lần trò chuyện. Nó nêu góc phân tích, không chứng minh đó là tiêu chí duy nhất hoặc khảo sát đã hoàn tất. Có thể đổi tiêu điểm từ sức hút mở bài sang tính rõ của trích dẫn mà vẫn giữ sự việc.",
          "着眼于 directs attention or consideration toward an aspect, followed by a phrase such as speech attribution or this conversation. It names an analytical focus, not proof of a sole valid criterion or completed investigation. Shift focus from an engaging opening to clear quotation while retaining events.",
          "着眼于表示把注意或考虑放在某方面，于后可接话语归属、这次交谈等。它指出分析焦点，不证明这是唯一标准或调查已完成。可以从开头吸引力转向摘引清晰度，同时保留原来的询问、未买及未知结果。",
        ],
        examples: [
          [
            "着眼于话语归属，导语需要补出说话者。",
            "Zhuóyǎn yú huàyǔ guīshǔ, dǎoyǔ xūyào bǔ chū shuōhuàzhě.",
            "Xét lời thuộc ai, đoạn dẫn cần nêu thêm người nói.",
            "Focusing on attribution, the lead needs to identify the speaker.",
          ],
          [
            "着眼于这次交谈，不能推断全市生意好坏。",
            "Zhuóyǎn yú zhè cì jiāotán, bù néng tuīduàn quán shì shēngyi hǎo huài.",
            "Xét cuộc nói chuyện lần này, không thể suy kinh doanh toàn thành phố tốt xấu.",
            "Considering this conversation does not establish the whole city's business performance.",
          ],
        ],
      },
    ],
    vocabulary: [
      [
        "引述",
        "yǐnshù",
        "trích và kể lời nguồn",
        "quote or cite speech",
        "引用并叙述原话",
      ],
      [
        "归属",
        "guīshǔ",
        "thuộc về ai",
        "attribution or belonging",
        "属于何人或何处",
      ],
      [
        "口吻",
        "kǒuwěn",
        "giọng và sắc thái lời nói",
        "tone of expression",
        "说话的语气",
      ],
      [
        "立场",
        "lìchǎng",
        "lập trường nhìn nhận",
        "position or standpoint",
        "看问题的态度",
      ],
      [
        "附和",
        "fùhè",
        "hùa hoặc theo lời người khác",
        "echo or go along with",
        "随着别人说或做",
      ],
      [
        "着眼",
        "zhuóyǎn",
        "chú ý hoặc xét vào",
        "focus attention on",
        "把注意放在某方面",
      ],
      [
        "导语",
        "dǎoyǔ",
        "đoạn mở dẫn nội dung",
        "introductory lead",
        "引出内容的开头文字",
      ],
      [
        "摘引",
        "zhāiyǐn",
        "trích chọn một phần",
        "extract a quotation",
        "选择部分引文",
      ],
      [
        "归因",
        "guīyīn",
        "quy nguyên do hoặc nguồn cho",
        "attribute a cause or origin",
        "把原因或来源归给某方",
      ],
      [
        "粉饰",
        "fěnshì",
        "tô đẹp che mặt bất lợi",
        "gloss over or embellish",
        "掩盖缺点使表面好看",
      ],
      [
        "背书",
        "bèishū",
        "bảo chứng hay tán thành trong ngữ cảnh",
        "endorsement in this context",
        "此处指为观点作保证",
      ],
      [
        "反问",
        "fǎnwèn",
        "hỏi tu từ để nhấn ý",
        "rhetorical question",
        "用问句表达强调",
      ],
      [
        "全称",
        "quánchēng",
        "nói bao trùm mọi đối tượng",
        "universal scope",
        "涵盖全部对象的说法",
      ],
      ["釉色", "yòusè", "màu lớp men", "glaze color", "器物表面釉的颜色"],
      [
        "问津",
        "wènjīn",
        "hỏi tới hoặc quan tâm",
        "inquire or show interest",
        "询问或表示关注",
      ],
      [
        "修订",
        "xiūdìng",
        "sửa và điều chỉnh văn bản",
        "revise a text",
        "修改调整文字",
      ],
      [
        "转述",
        "zhuǎnshù",
        "thuật lại lời đã nghe",
        "report or retell speech",
        "把听到的话传给别人",
      ],
      [
        "成交",
        "chéngjiāo",
        "hoàn tất mua bán",
        "complete a transaction",
        "买卖达成",
      ],
    ],
    questions: [
      [
        "谁还肯看碗底这句话首先属于谁？",
        [
          "顾叔当晚对隔壁的抱怨",
          "编辑对全市调查的定论",
          "作者最终对所有青年的判断",
        ],
        0,
        "人物原话须归给顾叔；后文叙述者还修正了早先判断。",
      ],
      [
        "年轻人询问后的实际状态是什么？",
        [
          "已买两只并承诺次日回来",
          "未买，说要先量家里架子空位",
          "拒绝所有手艺并从未提问",
        ],
        1,
        "材料只记未买与所说理由，是否回来未知，不补成交。",
      ],
      [
        "叙述者划掉无人问津最能说明什么？",
        ["顾叔已完全不失望", "所有小店开始畅销", "一次询问使绝对判断需要修正"],
        2,
        "反例限制无人问津，但不证明全市销售或情绪全部改变。",
      ],
      [
        "编辑意见的重点是什么？",
        [
          "摘引后仍明确话语归属并提示后文",
          "删掉顾叔让他永久不能说话",
          "宣布采访验证大家只认包装",
        ],
        0,
        "编辑建议导语/归属，并未要求删除人物或宣布市场结论。",
      ],
      [
        "作者回复后，修订处于什么状态？",
        [
          "全文已改并消除所有误读",
          "表达愿调导语，未附修改后的全文",
          "拒绝任何调整且许诺年轻人回来",
        ],
        1,
        "意向和成品不能混同；是否试读、效果如何均未报告。",
      ],
      [
        "怎样回应读者留言最合材料？",
        [
          "把一次围观宣传为生意很好",
          "认定提到一句话就是认可全部",
          "保留开头口吻观察，修正声音合并及市场归因",
        ],
        2,
        "有据观察可保留，但人物/过去念头/后续反思不能压为一个立场。",
      ],
    ],
    typing: [
      "按词块重组，以“文章”开头：也保留未知／文章／既说明归属。",
      "文章既说明归属，也保留未知。",
      "既……也……并列两项，不把未知改成已有成交或已经修订。",
    ],
    pronunciation: [
      [
        "着眼；附和",
        "zhuóyǎn; fùhè",
        "Trong 着眼 đọc 着 là zhuó, trong 附和 đọc 和 là hè. Học theo từ mang nghĩa chú ý và hùa theo, không áp zhe hay hé lên mọi chữ. Khi chuyển từ lời chú Cố sang người kể, ngắt và nêu người nói, tránh dùng giọng chắc làm mất phần từng nghĩ rồi sửa.",
        "In 着眼, 着 is zhuó; in 附和, 和 is hè. Learn each with its meaning of focus or echoing rather than extending zhe or hé to every use. At Gu-to-narrator transitions, pause and name the voice; confident delivery must not erase former thought followed by correction.",
        "着眼的着读zhuó，附和的和读hè，按注意与跟随言语的词义练习，不把zhe或hé套到所有用法。由顾叔切换叙述者时停顿并说明主体，肯定语气不能删去曾想及后来修正。",
      ],
      [
        "口吻；转述",
        "kǒuwěn; zhuǎnshù",
        "口吻 hai thanh ba trong cùng cụm thường đọc âm đầu gần thanh hai: kóuwěn; phiên âm từ điển giữ kǒuwěn. 转述 bắt đầu thanh ba trước thanh bốn, không đọc thành hai thanh hai. Ngắt ở ranh giới lời thuật; không cần bắt chước giọng tuổi nhân vật để làm rõ người nói.",
        "口吻 has two third tones in one phrase, normally shifting the first toward second tone: kóuwěn, while lexical Pinyin remains kǒuwěn. 转述 begins with third tone before fourth; do not make it two second tones. Mark report boundaries with pauses rather than imitating a character's age-associated accent.",
        "口吻在同一语组两个三声相连时前音通常变近二声kóuwěn，词典拼音仍记kǒuwěn。转述为三声接四声，不读成两个二声。用停顿标明转述边界，不必模仿人物年龄口音。",
      ],
    ],
    writing: {
      prompt: [
        "Viết 350–700 chữ Hán đánh giá lời độc giả, phân biệt ba giọng và trạng thái sửa. Giữ nhận xét hợp lý về mở bài, sửa quy kết thị trường. Kết bằng đoạn dẫn hai câu cho người đọc mới và một cách kiểm tra lời thuộc ai; không thêm mua, trở lại hay kết quả thử đọc.",
        "Write 350–700 Han characters evaluating the reader's comment, separating three voices and revision status. Retain a valid opening observation and repair market attribution. End with a two-sentence lead for new readers and an attribution check, without inventing sales, return or trial-reading results.",
        "用350—700个汉字评价留言，区分三种声音及修订状态。保留开头观察，修正市场归因。末尾写给新读者的两句导语并提归属核对，不增成交、回来或试读结果。",
      ],
      model:
        "留言听出了开头抱怨的强烈口吻，这一点有文字依据；但它把人物、叙述者的早先念头和后来反思并为作者的最终立场。顾叔当晚说谁还肯看碗底，隔壁没有回应，不能替隔壁宣布同意。叙述者一度想到无人问津，随后见年轻人翻碗、问釉色，便划掉绝对判断。年轻人未买，说要量架子空位；材料不交代后来是否回来，也不能从未买认定是假装欣赏。着眼于声音转移，文章既保留卖者失望，也使早先概括受到限制，一次询问不保证困难全消。编辑着眼于摘引归属，建议导语补出后面的询问，不是在宣传市场成绩。作者愿调导语而不愿捏造顾叔的乐观，这仍是意向，未见修订成品。给新读者的导语可以写：顾叔当晚抱怨如今大家只认包装，叙述者起初顺着他想。随后的一次询问使叙述者修正无人问津，但询问并未成交，是否回来未知。再请试读者分别指出抱怨、旧念头与改写属于谁，核对导语有没有把转述变认可。这个流程是建议，不是已经证明能消除所有误读的结果。",
      rubric: [
        [
          "Chỉ đúng chú Cố, ý trước và phản tư sau; không lấy im lặng quầy bên làm đồng ý.",
          "Identify Gu, former thought and later reflection without making the neighbor's silence agreement.",
          "分清顾叔、旧念头与后来反思，不把隔壁沉默当同意。",
        ],
        [
          "Giữ hỏi, chưa mua, lý do được nói và kết quả chưa biết; không suy toàn chợ.",
          "Retain inquiry, no purchase, stated reason and unknown outcome without market-wide inference.",
          "保留询问、未买、所说理由及未知，不推全市。",
        ],
        [
          "Giữ giá trị quan sát giọng mạnh nhưng sửa quy kết; tách ý định và thành phẩm.",
          "Retain the strong-tone observation while repairing attribution and separating intention from finished work.",
          "保留口吻观察并修归因，分意向与成品。",
        ],
        [
          "Đoạn dẫn hai câu rõ giọng; kiểm tra là đề nghị, không kết quả đã thành.",
          "Provide a clear two-sentence lead and a proposed check rather than an achieved result.",
          "两句导语声音清楚，核对属建议而非已有成效。",
        ],
      ],
    },
    speaking: {
      prompt: [
        "Chuẩn bị 350–700 chữ Hán làm người dẫn thảo luận. Giới thiệu hai nguồn, đọc một lời than với tên người nói rồi nêu chỉnh sau. So giá trị cùng giới hạn lời độc giả; hỏi người nghe kiểm lời thuộc ai và đề nghị một tiêu đề đúng phạm vi, không chế giọng, thêm giao dịch hay hứa thành công.",
        "Prepare 350–700 Han characters as a discussion facilitator. Introduce sources, attribute a complaint and explain later correction. Compare the reader's valid observation and limits; ask listeners to check voice attribution and suggest a scoped headline without mockery, invented transactions or guaranteed success.",
        "准备350—700个汉字作讨论主持，介绍两来源，注明主体读一句抱怨并说明后来修正。比较留言可据与越界部分，请听者核对声音并建议合范围标题，不嘲弄、增成交或保证成效。",
      ],
      model:
        "今天请大家先不评市集兴衰，先听文章中是谁在说。来源甲是一篇虚构特写，顾叔当晚抱怨谁还肯看碗底；这是人物的话，不是全市调查。叙述者曾顺着它想到无人问津，后来年轻人翻碗底、问釉色，便划掉这个绝对判断。这里我要停一下，区分先前念头和后来的改写。年轻人没有买，说要先量家里架子空位，我们不知道后来是否回来。文章既让顾叔的失望被听见，也保留一次询问对旧概括的限制；二者不必互相取消。来源乙的编辑着眼于摘引后的归属，建议导语补出询问或注明顾叔，作者表示愿调，但材料没有修订全文。读者留言注意到开头口吻强，这可以保留；它把三个声音合成作者最终立场，并把编辑建议讲成粉饰销售，这部分应修正。现在请你指出，引述顾叔与附和他每个判断有何不同？可以用谁说、何时想、为何划掉回答，不必靠模仿人物口音。我建议手机标题写一次询问如何改变叙述者的判断，范围留在这晚，不把未买写成畅销。请提出你的版本，再请另一位复述声音归属；这是待试的讨论安排，不能先说已经消除误读。",
      rubric: [
        [
          "Nêu hai nguồn giả định, mở câu hỏi giọng thay cho kết luận chợ.",
          "Name fictional sources and open with voices rather than a market verdict.",
          "说明虚构来源，以声音问题而非市场定论开场。",
        ],
        [
          "Chuyển giọng có chủ thể và ngắt; không chế giọng tuổi, luyện 着眼 và 附和.",
          "Name voices and pause at transitions without age mockery; practice 着眼 and 附和.",
          "主体清楚并停顿，不嘲弄年龄口音，练着眼与附和。",
        ],
        [
          "Giữ giá trị và sửa quá mức lời độc giả; không mua hay hứa quay lại.",
          "Retain value and repair the comment's overreach without inventing sales or return.",
          "保留留言价值并修越界，不增购买或回来。",
        ],
        [
          "Mời đáp căn cứ và tiêu đề đúng phạm vi, ghi thử thảo luận chưa có kết quả.",
          "Invite grounded answers and a scoped headline, marking the discussion trial untested.",
          "邀请有据回答及合范围标题，标讨论试法尚无结果。",
        ],
      ],
    },
    review: [
      [
        "Không nhìn bài, vẽ ba ô lời nhân vật, nghĩ trước, sửa sau rồi đặt đúng mỗi nhận định. Nêu một điều biết và một kết quả chưa biết về người trẻ.",
        "Without the text, map character speech, former thought and later correction. State one known fact and one unknown visitor outcome.",
        "不看材料画人物话、先前念头、后来修正三框，归入各判断；说年轻人一项已知与一项未知。",
      ],
      [
        "Chọn một trích dẫn khác từ bài đọc của bạn, thử tiêu đề ngắn rồi đối chiếu người nói, phạm vi và chắc chắn. Dùng 既…也… giữ hai mặt; không coi trích là tự tán thành.",
        "Choose another quotation from your reading, try a short headline and check speaker, scope and certainty. Use 既…也… to retain two aspects without automatic endorsement.",
        "另选阅读中的引语，试短标题并查主体、范围与确定性；用既……也……保留两面，不把引述自动当附和。",
      ],
    ],
  },
  {
    title: [
      "Cùng một yêu cầu: email, chat và cập nhật nhóm",
      "One request across email, chat and team update",
      "同一请求的写法：邮件、聊天与团队更新",
    ],
    paragraphs: [
      [
        "以下来源甲、乙是虚构的展览筹备往来，用来练习同一请求在不同关系中的写法。背景只有本周四十四时的布置工作，不是机构的正式规章。比较时先保留日期、动作和是否答应，再看称呼、理由与收束如何变化；文字更客气不代表对方已经承诺，句子更短也不自动构成失礼。",
        "Nguồn A và B là trao đổi chuẩn bị triển lãm giả định, dùng luyện cùng một đề nghị trong quan hệ khác nhau. Bối cảnh chỉ là việc bố trí lúc 14 giờ thứ Năm tuần này, không phải quy định chính thức cơ quan. Trước giữ ngày, hành động và đã nhận hay chưa, sau xem cách gọi, lý do, kết thay đổi. Viết khách khí hơn không nghĩa người kia đã hứa; câu ngắn cũng không tự là thất lễ.",
        "Sources A and B are fictional exhibition preparations, used to practice a request across relationships. The setting is setup at fourteen hundred this Thursday, not an institution's official rules. First retain date, action and response status; then examine address, reasons and closing. More courteous writing does not mean the recipient has committed, and a shorter sentence is not automatically rude.",
      ],
      [
        "来源甲是筹备者林发给场地联络人何的邮件：何老师，您好。我们计划周四十四时到场布置，烦请确认届时是否能使用北侧小桌。如需另行登记，请告知办理方式。为免误把申请当成已获同意，我们会在收到明确回复后安排搬运。感谢您协助核对，若尚不能确认，烦请说明预计何时可以答复。",
        "Nguồn A là email người chuẩn bị Lâm gửi Hà, người liên lạc địa điểm: chào thầy/cô Hà, chúng tôi dự kiến 14 giờ thứ Năm tới bố trí, phiền xác nhận lúc đó có dùng bàn nhỏ phía bắc được không. Nếu cần đăng ký riêng, xin cho biết cách làm. Để tránh coi đơn xin là đã được đồng ý, chúng tôi sẽ xếp vận chuyển sau hồi đáp rõ. Cảm ơn hỗ trợ kiểm; nếu chưa xác nhận, phiền cho biết dự kiến khi nào trả lời được.",
        "Source A is organizer Lin's email to venue contact He: hello, we plan to arrive for setup at fourteen hundred Thursday; please confirm whether the small north-side table can be used then. If separate registration is needed, please explain the procedure. To avoid treating an application as approval, transport will be arranged after an explicit reply. Thanks for checking; if confirmation is not yet possible, please indicate an expected reply time.",
      ],
      [
        "何回复：周四十四时至十六时，北侧小桌已另有安排，恕难按原请求提供；十六时以后是否空出仍待核对。若贵组能改用南侧长桌，可先说明需要摆放的物品，我再确认是否适合。这封回复拒绝了原时段的原桌请求，同时给出待核对的另一条路径，不是已经批准任何替代桌。",
        "Hà đáp: 14–16 giờ thứ Năm bàn nhỏ phía bắc đã có sắp xếp khác, tiếc không thể cấp theo đề nghị gốc; sau 16 giờ có trống không vẫn cần kiểm. Nếu nhóm có thể dùng bàn dài phía nam, hãy nêu đồ cần bày, tôi sẽ xác nhận có hợp không. Hồi đáp từ chối bàn và khung gốc, đồng thời cho đường khác cần kiểm, không phê duyệt sẵn bất cứ bàn thay thế nào.",
        "He replies that the north-side table has another arrangement from fourteen to sixteen hundred Thursday and regrettably cannot be supplied as requested. Availability after sixteen hundred remains to be checked. If the group can use the long south-side table, they should describe the items so He can confirm suitability. The original table and time request is refused; an alternative checking path is offered, not approval of any replacement.",
      ],
      [
        "来源乙是林发给熟悉的同伴周的聊天：周四两点原来那张小桌用不了。要不要改问南边长桌？我们先列清东西，等何老师确认再搬。周回：可以问问，我今晚列清单，但别先把两点到场取消，我还要看能不能在那里等。聊天中的可以问问支持继续询问，不是场地同意，也不是周已经接受改变到场时间。",
        "Nguồn B là chat Lâm gửi đồng đội thân quen Chu: hai giờ thứ Năm bàn nhỏ dự định không dùng được. Hay hỏi bàn dài phía nam? Mình liệt kê đồ trước, đợi Hà xác nhận rồi chuyển. Chu đáp: có thể hỏi, tối nay tôi liệt kê, nhưng đừng hủy giờ tới hai giờ trước, tôi còn xem có đợi ở đó được không. Có thể hỏi ủng hộ việc hỏi tiếp, không là địa điểm cho phép, cũng không là Chu đã nhận đổi giờ tới.",
        "Source B is Lin's chat to familiar teammate Zhou: the original small table is unavailable at two Thursday; shall we ask about the long south-side one? List items first and move them after He confirms. Zhou agrees to ask and will list items tonight, but asks that the two o'clock arrival not yet be canceled while checking whether waiting there is possible. Agreement to inquire is neither venue permission nor acceptance of a changed arrival time.",
      ],
      [
        "两种写法都能交代问题和下一步。邮件的称呼、烦请、感谢适合这次不熟悉的工作联系，聊天省掉重复背景，保留问法与等待条件。不能把它们排成正式一定更尊重、简短一定更粗鲁。若同伴不知道原来那张是哪张，就要补位置；若联络人已经熟悉流程，也不必为显得高级而堆叠客套。",
        "Cả hai cách nêu được vấn đề và bước tiếp. Cách gọi, phiền, cảm ơn trong email hợp lần liên hệ việc với người chưa thân; chat bỏ nền lặp, giữ câu hỏi và điều kiện chờ. Không xếp thành chính thức luôn tôn trọng hơn, ngắn luôn thô hơn. Nếu đồng đội không biết bàn ban đầu là bàn nào, cần thêm vị trí; nếu người liên lạc quen quy trình, không cần chất khách sáo để trông cao cấp.",
        "Both forms communicate a problem and next step. The email's address, polite request and thanks suit this less familiar working contact; the chat omits repeated background while retaining a question and waiting condition. Formality is not always greater respect, nor brevity always greater rudeness. Add location if a teammate cannot identify the original table; avoid piling on courtesies merely to sound advanced when a contact already knows the procedure.",
      ],
      [
        "一位旁观者建议把邮件改成承蒙应允，我们周四十四时搬入南侧长桌，并把聊天改成桌子搞定了。两句看似省心，却把请求、核对与承诺混为已获许可，还替周取消了原时间安排的讨论。承蒙用在感谢已经得到的帮助时可有作用，这里尚无替代桌获准的事实，不能只因语气顺就换入。",
        "Một người ngoài đề nghị đổi mail thành cảm tạ đã chấp thuận, chúng tôi 14 giờ thứ Năm chuyển vào bàn dài phía nam, và chat thành bàn xong rồi. Hai câu có vẻ nhẹ đầu nhưng trộn yêu cầu, kiểm tra, hứa thành đã cho phép, đồng thời thay Chu bỏ thảo luận giờ ban đầu. Cách cảm tạ có ích khi đã nhận giúp; ở đây chưa có bàn thay thế được duyệt, không đổi chỉ vì câu thuận tai.",
        "An observer suggests an email thanking He for approval and announcing use of the south-side table at fourteen hundred, plus a chat saying the table is sorted. Both sound convenient but turn requests, checks and commitments into permission, while bypassing Zhou's discussion of the original arrival. Thanks for received assistance can be appropriate; here no replacement table has been approved, so fluent wording cannot justify the substitution.",
      ],
      [
        "另一位同伴认为恕难提供只是客气说法，真正意思是拖一拖就能照旧拿桌。材料却明说原时段另有安排，不能以礼貌形式抹掉拒绝内容。反过来，拒绝原请求也不等于何拒绝与团队合作：他提出物品清单和适合性核对。应分清拒绝的对象，不把一处边界扩大成整段关系破裂。",
        "Người khác cho rằng tiếc không thể cấp chỉ khách khí, thực ra trì chút là vẫn lấy bàn cũ. Nhưng tư liệu nói rõ khung gốc có sắp xếp khác; không xóa nội dung từ chối bằng hình thức lịch sự. Ngược lại, từ chối yêu cầu gốc không đồng nghĩa Hà từ chối hợp tác: Hà đề nghị danh sách đồ và kiểm sự phù hợp. Cần tách đối tượng bị từ chối, không kéo một ranh giới thành quan hệ đổ vỡ.",
        "Another teammate treats regrettably cannot supply as mere politeness, supposedly meaning waiting will secure the original table. The text explicitly states another arrangement for that time; courtesy cannot erase refusal. Conversely, refusing the original request is not refusing cooperation: He proposes an item list and suitability check. Identify what is refused instead of extending one boundary into collapse of the relationship.",
      ],
      [
        "林拟了一条更新：北侧小桌十四时至十六时不可用，南侧长桌尚待确认；周今晚拟列清单，十四时到场是否保留还要商量。为免误报完成，我们先不写桌子已解决。这里的拟列是周所说的计划，不是清单已经送达；届时若没有进一步回复，也不能把沉默补成批准或自动撤销。",
        "Lâm soạn cập nhật: bàn nhỏ phía bắc 14–16 giờ không dùng được, bàn dài phía nam chưa xác nhận; Chu dự định tối nay liệt kê, có giữ giờ tới 14 giờ không còn bàn. Để tránh báo đã xong, chưa viết bàn giải quyết rồi. Dự định liệt kê là kế hoạch Chu nói, không phải danh sách đã gửi; khi ấy nếu không hồi đáp thêm cũng không điền im lặng thành phê duyệt hay tự hủy.",
        "Lin drafts an update: the north-side table is unavailable from fourteen to sixteen hundred, the south-side one is unconfirmed, Zhou plans an item list tonight, and retaining the fourteen-hundred arrival still needs discussion. To avoid reporting completion, do not call the table resolved. The list is Zhou's stated plan, not a delivered document. No further reply does not establish approval or automatic cancellation.",
      ],
      [
        "语体转换可用同一事实表做底稿，再按读者需要选择表达。给联络人要清楚动作与条件，给同伴要保留未定事项和分工，向新成员介绍则补地点、人物和时段。改变称呼、句长与礼貌词不应改变许可状态；也无需把每句聊天译成公文，才能让它成为认真沟通。",
        "Đổi văn phong có thể dùng một bảng sự thật làm nền, chọn lời theo nhu cầu đọc. Với người liên lạc, rõ hành động và điều kiện; với đồng đội, giữ việc chưa chốt và phân công; giới thiệu thành viên mới thì thêm nơi, người, thời gian. Đổi xưng hô, độ dài, từ lịch sự không đổi trạng thái cho phép; cũng không cần dịch mọi chat thành công văn mới thành giao tiếp nghiêm túc.",
        "Register adaptation can begin with one fact table, selecting expression for readers' needs. Make actions and conditions clear to a contact, unsettled matters and roles clear to teammates, and location, people and times clear to newcomers. Changing address, sentence length and politeness should not change permission status. Serious communication does not require rewriting every chat message as an official document.",
      ],
      [
        "最后可让两位试读者分别说明哪项被拒、哪项待核、谁计划做什么，再比较不同写法是否留下相同理解。这是后续验证的建议，材料没有试读结果。得体表达不仅看词够不够客气，还看对方能否辨认选择与边界；清楚地说不能或尚待确认，也可以为继续合作保留空间。",
        "Cuối cùng có thể nhờ hai người thử đọc nêu việc bị từ chối, việc chờ kiểm, ai dự định làm gì, rồi so xem các cách viết còn cùng hiểu không. Đây là đề nghị kiểm sau, chưa có kết quả thử. Phù hợp không chỉ đo từ đủ khách khí không, mà xem người kia nhận ra lựa chọn và ranh giới. Nói rõ không thể hoặc chưa xác nhận cũng có thể giữ chỗ cho hợp tác tiếp.",
        "Two trial readers could identify the refused item, pending checks and planned responsibilities, then compare whether forms retain the same understanding. This is a suggested later validation, with no results supplied. Appropriateness depends on recognizable choices and boundaries as well as courteous words. Clearly saying cannot or unconfirmed can still leave room for cooperation.",
      ],
    ],
    explanation: [
      "Đổi cách diễn đạt theo người đọc nhưng giữ bảng sự thật: bàn bắc 14–16 không dùng, bàn nam chưa duyệt, danh sách là kế hoạch và giờ tới còn bàn. Dùng 烦请… mở yêu cầu lịch sự, 为免… nêu điều cần tránh. Tách độ khách khí khỏi nội dung từ chối và trạng thái đồng ý.",
      "Adapt expression to readers while retaining facts: the north table is unavailable fourteen to sixteen hundred, the south table is unapproved, the list is planned and arrival is unsettled. Use 烦请… for a courteous request and 为免… for an unwanted outcome. Separate courtesy from refusal content and consent status.",
      "依读者转换表达而保留事实：北桌十四至十六时不可用，南桌未准，清单属计划，到场时间待商量。用烦请……作礼貌请求，以为免……说明避免事项，区分客气程度、拒绝内容与同意状态。",
    ],
    objectives: [
      [
        "Lập bảng bị từ chối, chờ kiểm, kế hoạch và chưa chốt; không lấy im lặng hay có thể hỏi làm phép.",
        "Separate refusal, pending checks, plans and unsettled matters without turning silence or agreement to ask into permission.",
        "分拒绝、待核、计划与未定，不把沉默或可以问问当批准。",
      ],
      [
        "So cách gọi, câu dài và kết trong mail/chat theo thông tin người nhận đã biết, không xếp trang trọng luôn tốt.",
        "Compare address, sentence length and closings against readers' knowledge rather than ranking formality universally best.",
        "按读者已知比较称呼、句长及收束，不把正式永久排第一。",
      ],
      [
        "Chuyển yêu cầu thành cập nhật cho người mới, giữ lịch và phân công, đề nghị kiểm mức hiểu mà không thêm kết quả.",
        "Mediate the request into a newcomer update with schedule and roles, proposing comprehension checks without invented outcomes.",
        "把请求转成新成员更新，保留时段分工，建议理解核对而不增加结果。",
      ],
    ],
    points: [
      {
        title: [
          "Yêu cầu bằng 烦请…",
          "Courteous requests with 烦请…",
          "用烦请……提出请求",
        ],
        explanation: [
          "烦请 là cách xin người khác giúp một việc, hợp email liên hệ lần này. Sau nó cần hành động rõ như xác nhận dùng bàn hoặc cho biết cách đăng ký. Nó không tự gây nghĩa đã nhận lời, cũng không biến mọi từ chối thành tạm ngần ngại. Với người thân quen có thể hỏi ngắn hơn nhưng vẫn giữ điều kiện và quyền trả lời.",
          "烦请 courteously asks someone to do something and suits this working email. Follow it with an explicit action such as confirming table use or explaining registration. It neither means agreement has been received nor makes every refusal temporary hesitation. Familiar teammates may use shorter questions while preserving conditions and a real response.",
          "烦请是有求于人的客套说法，适合这次工作邮件，后接确认桌子使用、告知登记方式等明确动作。它不表示已经获同意，也不把拒绝都变成暂时犹豫。对熟悉同伴可用较短问句，仍须保留条件与回应空间。",
        ],
        examples: [
          [
            "烦请确认周四十四时能否使用北侧小桌。",
            "Fánqǐng quèrèn Zhōusì shísì shí néngfǒu shǐyòng běicè xiǎo zhuō.",
            "Phiền xác nhận 14 giờ thứ Năm có dùng bàn nhỏ phía bắc được không.",
            "Please confirm whether the north-side small table can be used at fourteen hundred Thursday.",
          ],
          [
            "若尚不能确认，烦请说明预计答复时间。",
            "Ruò shàng bù néng quèrèn, fánqǐng shuōmíng yùjì dáfù shíjiān.",
            "Nếu chưa xác nhận được, phiền nêu lúc dự kiến trả lời.",
            "If confirmation is not yet possible, please indicate the expected reply time.",
          ],
        ],
      },
      {
        title: [
          "Nêu điều cần tránh bằng 为免…",
          "Naming prevention with 为免…",
          "用为免……说明避免事项",
        ],
        explanation: [
          "为免 nêu mục đích tránh việc không mong muốn, thường văn viết gọn hơn 为了避免. Sau đó nói hành động dự định phòng việc ấy. Ở đây nhận hồi đáp trước chuyển đồ để khỏi báo sai phép. Mục đích không chứng minh rủi ro đã xảy ra hoặc biện pháp chắc chắn hiệu quả; chuyển sang chat có thể nói rõ để khỏi… rồi giữ cùng điều kiện.",
          "为免 introduces an unwanted outcome to avoid, a compact written alternative to 为了避免, followed by the intended preventive action. Here awaiting a reply avoids misreporting permission. Purpose does not prove the risk already occurred or prevention will certainly work. A chat can use plainer wording while retaining the same condition.",
          "为免说明避免不愿发生之事的目的，是比为了避免简练的书面说法，随后交代防范行动。此处收到回复再搬，以免误报许可。目的不证明风险已发生或措施必有效；改成聊天可用更直白说法，但条件不能删去。",
        ],
        examples: [
          [
            "为免误把申请当同意，我们收到回复后再搬。",
            "Wèimiǎn wù bǎ shēnqǐng dàng tóngyì, wǒmen shōudào huífù hòu zài bān.",
            "Để tránh coi xin là đồng ý, chúng tôi nhận hồi đáp rồi mới chuyển.",
            "To avoid treating an application as consent, we will move items after receiving a reply.",
          ],
          [
            "为免误报完成，更新中应注明尚待核对。",
            "Wèimiǎn wùbào wánchéng, gēngxīn zhōng yīng zhùmíng shàng dài héduì.",
            "Để tránh báo sai đã xong, cập nhật nên ghi còn cần kiểm.",
            "To avoid wrongly reporting completion, the update should mark checks still pending.",
          ],
        ],
      },
    ],
    vocabulary: [
      [
        "语体",
        "yǔtǐ",
        "văn phong theo tình huống dùng",
        "language register",
        "适合使用场景的表达方式",
      ],
      [
        "称呼",
        "chēnghu",
        "cách gọi người nhận",
        "form of address",
        "对人的叫法",
      ],
      [
        "收束",
        "shōushù",
        "cách khép đoạn hay lời",
        "closing or bringing to a close",
        "把表达结束并收拢",
      ],
      [
        "烦请",
        "fánqǐng",
        "phiền xin người khác giúp",
        "courteously request",
        "表示诚恳请求的客套语",
      ],
      [
        "恕难",
        "shùnán",
        "xin thông cảm khó có thể",
        "regrettably unable to",
        "请原谅难以做到",
      ],
      [
        "届时",
        "jièshí",
        "vào lúc đó đã nói",
        "at the stated time",
        "到所说的时间",
      ],
      [
        "另行",
        "lìngxíng",
        "tiến hành riêng hoặc khác",
        "separately or otherwise",
        "另外进行",
      ],
      ["登记", "dēngjì", "ghi đăng ký", "register or record", "记下所需信息"],
      [
        "应允",
        "yìngyǔn",
        "nhận lời hay chấp thuận",
        "agree or grant approval",
        "答应并同意",
      ],
      [
        "承蒙",
        "chéngméng",
        "kính cảm tạ đã nhận sự giúp",
        "respectfully acknowledge received help",
        "客气地表示受到帮助",
      ],
      [
        "客套",
        "kètào",
        "lời khách khí theo phép",
        "courtesy formula",
        "表示礼貌的套语",
      ],
      ["堆叠", "duīdié", "chất thêm nhiều lớp", "pile up", "层层加在一起"],
      ["许可", "xǔkě", "cho phép", "permission", "准许"],
      [
        "撤销",
        "chèxiāo",
        "hủy quyết định hay sắp xếp",
        "revoke or cancel",
        "取消已有决定或安排",
      ],
      [
        "底稿",
        "dǐgǎo",
        "bản nền để sửa và chuyển",
        "base draft",
        "供修改转换的初稿",
      ],
      [
        "分工",
        "fēngōng",
        "chia phần công việc",
        "division of responsibilities",
        "分配各自任务",
      ],
      ["未定", "wèidìng", "chưa chốt", "unsettled", "尚未确定"],
      [
        "得体",
        "détǐ",
        "hợp tình huống và quan hệ",
        "appropriate to context",
        "符合场景与关系",
      ],
    ],
    questions: [
      [
        "何的回复怎样处理原请求？",
        [
          "同意十四时使用北侧小桌",
          "拒绝北桌十四至十六时请求，替代仍待核",
          "取消整个展览及全部团队合作",
        ],
        1,
        "原桌原时段另有安排；南侧需先物品清单再确认，不是全局拒绝。",
      ],
      [
        "周说可以问问意味着什么？",
        [
          "批准场地并已改成十六时到场",
          "清单已送达且南桌适合",
          "支持继续询问，计划列单但到场时间仍待商量",
        ],
        2,
        "同伴能支持询问，不能代场地批准；今晚列单是计划。",
      ],
      [
        "旁观者的承蒙应允改写有什么问题？",
        [
          "把待确认桌子及时间写成已获批准",
          "只因为句子较长就必然失礼",
          "准确保留了尚待核对及未定时间",
        ],
        0,
        "礼貌并不修复事实错误，替代桌仍未获许可。",
      ],
      [
        "怎样理解恕难按原请求提供？",
        [
          "只是口头客气，等一等原桌必可用",
          "客气地拒绝原桌原时段，不排除另议替代",
          "何已拒绝与团队一切交流",
        ],
        1,
        "原安排明确，礼貌不能抹掉拒绝；物品清单路径显示仍可核对。",
      ],
      [
        "邮件和聊天的合理比较是什么？",
        [
          "正式必比聊天尊重，越多客套越好",
          "聊天短所以一定不认真，需全改公文",
          "按关系与已知信息选写法，保持事实和等待条件",
        ],
        2,
        "表达可变，动作/状态/条件不可因语体转换而走样。",
      ],
      [
        "目前关于后续验证可说什么？",
        [
          "拟请试读者核归属和事项，尚无试读结果",
          "两位试读者已证实所有误解消失",
          "沉默已自动批准并撤销原到场计划",
        ],
        0,
        "试读是建议，材料未报告结果；沉默不能代明确状态。",
      ],
    ],
    typing: [
      "按词块重组，以“为免”开头：再搬物品／我们收到回复后／为免误报许可。",
      "为免误报许可，我们收到回复后再搬物品。",
      "为免说明预防目的，收到回复后保持条件，不能改为已经获准。",
    ],
    pronunciation: [
      [
        "烦请；恕难",
        "fánqǐng; shùnán",
        "烦请 fánqǐng là thanh hai rồi ba, 恕难 shùnán là bốn rồi hai. Luyện từ riêng rồi đưa vào yêu cầu và từ chối; giọng mềm không xóa không thể. Đọc lý do và lựa chọn khác thành cụm rõ, đừng hạ nhỏ chữ từ chối để người nghe tưởng đã đồng ý.",
        "烦请 fánqǐng has second then third tone, while 恕难 shùnán has fourth then second. Practice words before requests and refusals; a gentle voice does not remove inability. Group the reason and alternative clearly rather than hiding refusal so listeners hear agreement.",
        "烦请为二声接三声fánqǐng，恕难为四声接二声shùnán，先练词再入请求与拒绝。语气温和不删去不能，理由与替代分组读清，不把拒绝压得听不见而误成同意。",
      ],
      [
        "十四时至十六时；尚待核对",
        "shísì shí zhì shíliù shí; shàng dài héduì",
        "Đọc trọn 14–16 rồi mới ngắt sang bàn thay thế chưa kiểm. 至 nối đầu và cuối khoảng, không biến thành hai hẹn riêng. Nhấn chưa xác nhận vừa đủ để phân biệt phép đã có; khi kể cho bạn thân có thể nói 两点到四点 nhưng phải giữ cùng buổi chiều thứ Năm.",
        "Read the fourteen-to-sixteen interval as a whole before pausing into the unconfirmed alternative. 至 joins interval endpoints rather than two separate appointments. Make pending status audible; familiar chat may use 两点到四点 if Thursday afternoon remains clear.",
        "把十四时至十六时作为完整区间读，再停顿说替代待核。至连接起止，不拆成两次约定；尚待核对须清楚。熟人聊天可说两点到四点，但保留周四下午，别把语体变化变成时段变化。",
      ],
    ],
    writing: {
      prompt: [
        "Viết 350–700 chữ Hán đánh giá hai sửa sai rồi tạo email ngắn cho Hà và chat cho Chu cùng bảng sự thật. Giữ từ chối, chờ kiểm, kế hoạch danh sách và giờ đến chưa chốt; dùng 烦请 và 为免 hợp chỗ. Nêu cách kiểm người mới hiểu, không giả cấp phép, bỏ lịch hay kết quả thử.",
        "Write 350–700 Han characters evaluating the two mistaken rewrites, then compose a brief email to He and chat to Zhou from one fact table. Retain refusal, checks, planned list and unsettled arrival; use 烦请 and 为免 appropriately. Propose a newcomer check without invented permission, canceled schedules or trial results.",
        "用350—700个汉字评价两处误改，再依同一事实表写给何的短邮件和给周的聊天。保留拒绝、待核、拟列清单及到场未定，合处用烦请与为免。提新成员理解核对，不虚报许可、取消安排或试读结果。",
      ],
      model:
        "邮件和聊天可以不同语体，不能不同许可状态。何说北侧小桌周四十四时至十六时另有安排，已拒原桌原时段；南侧长桌需要物品清单和适合性核对，并未准用。旁观者把承蒙应允写入邮件，客气却虚报批准；另一人把恕难当拖延，又用礼貌形式取消明确拒绝。两种误读都应修正，仍可保留寻找替代的合作路径。给何的短邮件可写：何老师，感谢您说明原桌安排。烦请告知南侧长桌核对需要哪些物品信息；我们拟补清单，为免误报许可，收到明确确认后再安排搬运。给周的聊天可写：北桌两点到四点用不了，南桌还没确认。你今晚列单后我们再问；两点是否到场先别取消，等你看能否在那里等，再一起商量。这样保留周今晚列单的计划，不说已经送达，也不替他接受新时间。称呼与句长按关系变化，信息不足时应补地点和背景，不能为显得高级不断加客套。最后可请新成员分别指出已拒、待核与计划，再查两种写法有没有让人听成桌子已解决。这只是建议验证，尚无试读结果，也不以沉默代替批准或自动撤销。",
      rubric: [
        [
          "Giữ chính xác bắc 14–16 từ chối, nam chưa duyệt; không suy Hà bác mọi hợp tác.",
          "Retain north-table refusal fourteen to sixteen and unapproved south table without rejecting all cooperation.",
          "保留北桌十四至十六拒绝、南桌未准，不推拒绝全部合作。",
        ],
        [
          "Sửa cả cảm tạ chưa có phép và coi lịch sự là đồng ý; giữ ưu điểm diễn đạt nếu có.",
          "Repair premature approval thanks and politeness-as-agreement while retaining useful expression.",
          "修正未准先谢与礼貌即同意，保留可用表达。",
        ],
        [
          "Email/chat khác văn phong nhưng cùng kế hoạch, điều kiện và giờ chưa chốt.",
          "Use different registers with the same plans, conditions and unsettled arrival.",
          "邮件聊天语体可变，计划条件到场未定相同。",
        ],
        [
          "Đề nghị kiểm hiểu tách kết quả; không lấy im lặng cho phép hoặc tự hủy.",
          "Separate proposed comprehension checks from results; silence is neither permission nor automatic cancellation.",
          "理解核对与结果分开，沉默非批准或自动撤销。",
        ],
      ],
    },
    speaking: {
      prompt: [
        "Chuẩn bị 350–700 chữ Hán giới thiệu cho thành viên mới chưa biết hai người. Giải thích mail/chat và hai hiểu sai, nêu mỗi người dự định làm gì, đọc giờ rõ, mời thính giả nhắc việc còn chờ. Giữ hợp tác có thể tiếp mà không báo phép hay kiểm đã xong.",
        "Prepare 350–700 Han characters briefing a newcomer unfamiliar with the people. Explain email, chat and two misreadings, identify plans, articulate times and invite listeners to restate pending items. Leave room for cooperation without reporting permission or checks as completed.",
        "准备350—700个汉字向不认识双方的新成员介绍。解释邮件聊天及两误读，说明各人计划，读清时段，请听者复述待核事项。保留合作空间，不说许可或检查已经完成。",
      ],
      model:
        "我先介绍人物和时间，林负责筹备，何是场地联络人，周是熟悉的同伴。背景是本周四下午两点布置，不是新规章。林给何的邮件问北侧小桌能否使用，烦请和感谢适合这次联系，但请求不等于应允。何明确说北桌十四时至十六时另有安排，恕难按原请求提供；十六时以后还待核，不要听成原桌只要等就保证可用。他提出南侧长桌路径，先要物品信息，再核是否适合，所以南桌也未批准。林对周可用短聊天，周说可以问问并计划今晚列单，但还没接受取消两点到场。两点到四点与十四时至十六时是同一下午时段，语体换了，时间不能换。旁观者的承蒙应允很客气，却加了许可；另一种解释把恕难听成拖延，抹掉拒绝，也不准确。我们既可以说明边界，也继续询问替代，不必把拒绝一张桌子讲成关系破裂。现在请你复述哪项已拒，哪项待核，谁计划做什么。为免误报完成，我建议更新标明南桌待确认、清单计划和到场待议；这是待实施的沟通安排，材料没有清单送达、许可回复或试读结果。",
      rubric: [
        [
          "Giới thiệu vai trò, thứ Năm chiều và mục đích, không ngầm người mới đã biết.",
          "Introduce roles, Thursday afternoon and purpose without assuming prior knowledge.",
          "补角色、周四下午与目的，不假定新人已知。",
        ],
        [
          "Đọc rõ 14–16 và chờ kiểm; không làm từ chối mất khi nói mềm.",
          "Articulate the interval and pending status; gentleness must not erase refusal.",
          "时段与待核读清，温和不抹拒绝。",
        ],
        [
          "Phân biệt phép địa điểm, đồng đội ủng hộ hỏi, dự định và việc đã làm.",
          "Distinguish venue permission, support for asking, plans and completed actions.",
          "区分场地许可、同伴支持问、计划与已做。",
        ],
        [
          "Mời nhắc lại và kiểm hiểu có căn cứ; không thêm phép hoặc kết quả thử.",
          "Invite grounded restatement without invented permission or trial results.",
          "邀请有据复述，不增许可或试读成效。",
        ],
      ],
    },
    review: [
      [
        "Không nhìn bài, nói bốn trạng thái đã từ chối, chờ kiểm, dự định và chưa chốt; đặt đúng bắc, nam, danh sách cùng giờ tới. Giải thích im lặng chưa nói được gì.",
        "Without the text, sort refusal, pending checks, plans and unsettled matters for both tables, list and arrival. Explain what silence does not establish.",
        "不看文分已拒、待核、计划、未定，将北桌南桌清单到场归入，说明沉默不能补什么。",
      ],
      [
        "Chuyển một yêu cầu từ email sang tin bạn thân rồi cập nhật người mới. So lại ngày, điều kiện và nhận lời; dùng ngắn khi phù hợp, không thay sự thật để câu khách khí hơn.",
        "Adapt a request from email to familiar chat and newcomer update. Recheck dates, conditions and agreement; shorten when suitable without changing facts for courtesy.",
        "把请求由邮件转熟人聊天及新人更新，复查日期条件与应允；适合时简短，不为客气改事实。",
      ],
    ],
  },
  {
    title: [
      "Thành ngữ, hình ảnh và lời phê đúng văn cảnh",
      "Idioms, images and context-sensitive criticism",
      "成语、图像与合语境的批评",
    ],
    paragraphs: [
      [
        "本课来源甲、乙是虚构的读书活动记录与导读草稿。筹备者讨论怎样给新版故事选集做索引，三种成语在争论中先后出现。练习要区分成语的图像、通常意味和这次发言所指，不把词典释义当作现场事实，也不因听见古典故事就认定某位同伴愚笨。材料没有提供真实选集或活动成效调查。",
        "Nguồn A và B là biên bản hoạt động đọc cùng bản dẫn đọc giả định. Người chuẩn bị bàn cách làm mục tra cho tuyển truyện mới; ba thành ngữ lần lượt xuất hiện. Cần tách hình ảnh, nghĩa thường và ý chỉ trong lần nói này, không lấy nghĩa từ điển làm sự thật tại chỗ, cũng không vì nghe chuyện cổ mà kết luận đồng đội ngu. Không có tuyển tập thật hoặc khảo sát hiệu quả hoạt động.",
        "Sources A and B are fictional reading-activity notes and an introductory draft. Organizers discuss an index for a new story collection, using three idioms during disagreement. Separate an idiom's image, ordinary meaning and particular target here. A dictionary meaning is not an observed fact, and mentioning an old story does not establish a teammate's foolishness. No real collection or activity-effect survey is supplied.",
      ],
      [
        "来源甲记：旧版把《回声》排在第二十页，新版因新增一篇开场短文，将它移到第三十四页；题名未改。吴说，去年大家记得第二十页，索引不如仍用旧页码，免得重新说明。叶回答，书页已经换了还守旧数，这不是刻舟求剑吗？她指的是以不再对应的页码找同一篇文，不是在反对保存旧版。",
        "Nguồn A ghi: bản cũ đặt Tiếng vọng trang 20, bản mới thêm một bài ngắn mở đầu nên chuyển nó tới trang 34, tên không đổi. Ngô nói năm ngoái mọi người nhớ trang 20, hay mục tra vẫn dùng số cũ để khỏi giải thích lại. Diệp đáp trang đổi mà giữ số cũ, chẳng phải khắc thuyền tìm kiếm sao? Diệp chỉ dùng số hết khớp để tìm cùng bài, không phản đối giữ bản cũ.",
        "Source A records that Echo appeared on page twenty in the old edition; adding an opening piece moves it to page thirty-four in the new one, with its title unchanged. Wu suggests keeping the old page number because last year's readers remember it. Ye calls that 刻舟求剑: seeking the same text through a reference that no longer matches. She is not arguing against preserving the old edition.",
      ],
      [
        "记录接着说：叶解释，这个成语借船在移动而寻剑位置不能跟着船上记号固定的图像，提醒条件变了却仍套旧办法。索引里的旧数与新书页的对应正是她要指出的部分。她没有说每次沿用旧经验都错；同一本旧版的第二十页仍有用，给拿新版的人才需要标新版页码或写清两版对照。",
        "Biên bản tiếp: Diệp giải thích thành ngữ mượn hình ảnh thuyền chuyển mà nơi tìm kiếm không thể cố định theo dấu trên thuyền, nhắc điều kiện đổi vẫn áp cách cũ. Sự tương ứng giữa số cũ và trang sách mới là phần Diệp chỉ. Không nói dùng kinh nghiệm cũ lần nào cũng sai; trang 20 của cùng bản cũ còn hữu ích, người cầm bản mới cần số mới hoặc đối chiếu hai bản rõ.",
        "The notes explain Ye's image: a boat moves while the sword's location cannot be fixed by its mark. She targets changed conditions with an unchanged method, specifically the mismatch between old numbers and new pages. She does not reject every use of past experience. Page twenty remains useful in the old edition; new-edition readers need new page references or a clearly labeled cross-edition comparison.",
      ],
      [
        "吴担心重新排索引太慢，提议先留空，等读者发现问题再告诉他们。叶问，这是不是在守株待兔？不过，她马上补充，若先核对样书再公布，那是主动查证，不宜也叫坐等好运。记录保留这一自我限缩：批评等待偶然提醒，并不是把所有等待都当懒惰，更不是已经报告有人因索引错误而迷路。",
        "Ngô lo xếp lại mục tra chậm, đề nghị để trống trước, đợi độc giả gặp lỗi rồi nói. Diệp hỏi thế có phải ôm cây đợi thỏ không, rồi thêm ngay: nếu kiểm sách mẫu rồi công bố thì là chủ động xác minh, không nên cũng gọi ngồi đợi may. Biên bản giữ tự hạn ấy: phê chờ nhắc tình cờ không là gọi mọi chờ đợi lười, càng không báo đã có ai lạc vì mục sai.",
        "Wu worries that rebuilding the index takes time and suggests leaving it blank until readers report trouble. Ye asks whether that is 守株待兔, then qualifies herself: checking a sample copy before publication is active verification, not waiting for luck. Her self-limitation criticizes reliance on accidental reminders without calling all waiting lazy or reporting that any reader has already been misdirected.",
      ],
      [
        "另一位成员钱提出，把新版新增短文整篇删掉，就不用改原页码。吴这次说，那岂不是削足适履？他所担心的是为了维持旧索引这个工具，反而删掉已选入的内容。新增短文到底有多大文学价值仍可讨论，成语只指出手段与目的可能倒置，不能代替关于是否收录的具体评议。",
        "Thành viên Tiền đề nghị xóa toàn bài mới để khỏi đổi trang cũ. Lần này Ngô nói vậy chẳng phải gọt chân cho vừa giày sao? Ngô lo để giữ công cụ mục tra cũ lại xóa nội dung đã chọn. Giá trị văn học bài mới lớn bao nhiêu vẫn bàn được; thành ngữ chỉ đảo phương tiện và mục tiêu có thể có, không thay phê bình cụ thể nên thu bài không.",
        "Qian proposes removing the entire new opening piece so old pagination can remain. Wu calls that 削足适履: protecting an index as a tool by cutting selected content. The new piece's literary value remains discussable. The idiom identifies a possible reversal of means and ends rather than supplying a full evaluation of whether the piece belongs in the collection.",
      ],
      [
        "来源乙的导读草稿把三句都译成别犯傻，并说吴坚持旧数，叶完全否定旧经验，钱已同意删文。草稿语言顺口，却丢掉三个图像各自指向的关系，还把提出方案和质疑方案写成同意实施。读者若只看它，就看不见吴后来也批评删文，或叶为主动核对所作的保留。",
        "Nguồn B, bản dẫn đọc, chuyển cả ba câu thành đừng ngốc, nói Ngô giữ số cũ, Diệp phủ nhận toàn kinh nghiệm cũ, Tiền đã đồng ý xóa. Lời trôi nhưng mất quan hệ mỗi hình ảnh chỉ, biến nêu và chất vấn thành nhất trí làm. Chỉ đọc bản ấy sẽ không thấy Ngô sau cũng phê xóa, hay Diệp để chỗ cho kiểm chủ động.",
        "Source B's draft renders all three remarks as do not be foolish, saying Wu insists on old numbers, Ye rejects all past experience and Qian has agreed to deletion. Fluent wording loses each image's distinct relation and turns proposal and challenge into implementation agreement. Readers miss Wu's later criticism of deletion and Ye's qualification for active checking.",
      ],
      [
        "一位试读者提出可保留成语，但给第一次遇到的读者一行关系提示：指参照失配、靠偶然重复，或反过来牺牲目的去迁就工具。提示是这次发言的入口，不是三个成语所有用法的全集。材料只记这一条意见，不交代其他人的理解程度、投票或新导读已获采用，不能称作全体读者证明。",
        "Một người thử đọc đề nghị giữ thành ngữ nhưng cho độc giả lần đầu một dòng gợi quan hệ: mốc tham chiếu lệch, trông may lặp, hoặc hy sinh mục đích chiều công cụ. Đó là cửa vào lần nói này, không phải toàn bộ mọi cách dùng ba từ. Chỉ ghi một ý kiến, không nêu người khác hiểu, bỏ phiếu hay đã nhận bản dẫn mới; không gọi toàn độc giả chứng minh.",
        "One trial reader suggests retaining the idioms with a one-line relational hint for newcomers: a mismatched reference, reliance on repeated luck, or sacrificing an end to fit a tool. These introduce the present remarks, not every possible idiom use. Only this comment is recorded; others' comprehension, a vote and adoption of a new guide are not reported.",
      ],
      [
        "成语进入现代对话后，既可以压缩论点，也可能加重指责。解释不必把字面译文硬放进每段口头介绍，更不能把对方改写成故事里所有过失的承担者。面对不熟悉典故的人，可先说明这里为何使用，再补图像；面对熟悉读者，则要留意是否用一个标签遮住了仍需讨论的条件。",
        "Vào đối thoại hiện đại, thành ngữ vừa nén lập luận vừa có thể tăng trách. Không cần ép dịch từng chữ vào mọi giới thiệu nói, càng không viết đối phương thành chịu mọi lỗi của người trong truyện. Với người chưa biết tích, có thể nói vì sao dùng ở đây rồi thêm hình ảnh; với người quen, vẫn chú ý một nhãn có che điều kiện cần bàn không.",
        "An idiom in modern conversation can compress an argument and sharpen blame. Explanation need not force a literal translation into every oral introduction or assign a counterpart every failing of the story's character. For newcomers, explain the present use before adding its image; for familiar readers, check whether a label conceals conditions still needing discussion.",
      ],
      [
        "一种修订办法是逐条标出谁在何处用成语、所批评的关系和仍然开放的判断，再用通俗句转述。刻舟求剑并非不许保存旧书，而是不让新版索引继续冒充对应；削足适履也没有完成文学评审。反问增强语气，但不能把它的问法或气势当作投票通过、已经删除或调查完成。",
        "Có thể sửa bằng ghi từng lời ai dùng ở đâu, quan hệ bị phê và phán đoán còn mở, rồi thuật câu thường. Khắc thuyền tìm kiếm không cấm giữ sách cũ, mà không để mục tra mới giả như còn khớp; gọt chân vừa giày cũng chưa làm xong phê bình văn học. Hỏi tu từ tăng giọng, nhưng câu hỏi hay khí thế không là bỏ phiếu thông qua, đã xóa hay đã điều tra.",
        "A revision can mark each speaker, idiom context, criticized relation and open judgment before plain-language reporting. 刻舟求剑 does not forbid keeping old books but challenges a new index pretending to match. 削足适履 does not complete literary review. A rhetorical question strengthens delivery without becoming a passed vote, completed deletion or finished investigation.",
      ],
      [
        "活动还可把旧版和新版并列，试让新成员依题名、版次与页码寻找短文，再问导读能否帮助复述三种批评。这个试法是建议，尚无执行结果。理解成语的目标不是越多越高级，而是知道一句话为何合此处、何处会过头，以及什么时候应换成更明确、给对方回应空间的表达。",
        "Còn có thể đặt hai bản cạnh, thử để thành viên mới tìm bài theo tên, bản và trang rồi hỏi dẫn đọc có giúp thuật ba phê bình không. Đó là đề nghị, chưa có kết quả làm. Hiểu thành ngữ không nhắm càng nhiều càng cao, mà biết vì sao hợp chỗ này, chỗ nào quá và khi nào đổi thành lời rõ cho đối phương chỗ đáp.",
        "Another proposal places editions side by side, asking newcomers to locate the piece by title, edition and page, then restate the three criticisms with the guide. This remains unexecuted. The aim is not maximum idiom density but knowing why an expression fits, where it overreaches and when clearer wording can leave a counterpart space to respond.",
      ],
    ],
    explanation: [
      "Theo ba thành ngữ để chỉ quan hệ lệch mốc, chờ may lặp và chiều công cụ hại mục đích. Tách hình ảnh và nghĩa thường khỏi phát ngôn cụ thể; phản hỏi 这不是…吗/那岂不是…tăng sức nhấn nhưng không xác lập mọi dữ kiện. Chú giải cho người mới rồi đánh giá phạm vi lời phê, không biến người đối thoại thành nhân vật ngu trong truyện.",
      "Track three idioms criticizing mismatched reference, reliance on repeated luck, and sacrificing ends for a tool. Separate images and usual meanings from particular remarks. 这不是…吗/那岂不是… strengthen a challenge without establishing every fact. Annotate for newcomers and evaluate scope without equating counterparts with foolish story characters.",
      "辨三种成语批评参照失配、靠偶然重复及牺牲目的迁就工具。区分图像、通常意味与此处发言，反问这不是……吗、那岂不是……增强挑战而不确定全部事实。为新读者注解并评价范围，不把同伴等同故事中的愚者。",
    ],
    objectives: [
      [
        "Ghép mỗi thành ngữ với mốc số cũ, chờ nhắc may hoặc xóa bài giữ công cụ; nêu điều lời phê không chứng minh.",
        "Map each idiom to old-page mismatch, accidental reminders or deleting content for an index, with unproved conclusions.",
        "将成语对应旧数失配、偶然提醒、删文保工具，列不支持的结论。",
      ],
      [
        "Giữ Ngô đổi ý ở việc xóa, Diệp giới hạn phê việc chờ; so với bản dẫn mất khác biệt.",
        "Retain Wu's changed role on deletion and Ye's waiting qualification, compared with the flattening draft.",
        "保留吴对删文的转向、叶对等待的限定，对比导读的抹平。",
      ],
      [
        "Viết chú giải ngắn và dẫn thảo luận cho người mới, dùng phản hỏi có căn cứ và câu thường khi phù hợp.",
        "Write newcomer annotations and facilitate discussion, using grounded rhetorical questions and plain wording when suitable.",
        "写新读者注解并主持讨论，合处有据反问或改通俗句。",
      ],
    ],
    points: [
      {
        title: [
          "Phản hỏi 这不是…吗?",
          "Challenges with 这不是…吗?",
          "用这不是……吗反问",
        ],
        explanation: [
          "这不是…吗 ở đây không tìm một dữ kiện hoàn toàn chưa biết mà gợi người nghe nhận ra quan hệ bị phê. Muốn dùng cần nêu điều kiện đổi và mốc cũ hết khớp trước. Sức nhấn không chứng minh mọi thói quen cũ sai; người nghe vẫn có thể phản bác quan hệ hoặc giới hạn. Khi diễn lại bằng câu thường, giữ là nhận xét của Diệp.",
          "这不是…吗 here invites recognition of a criticized relation rather than simply seeking an unknown fact. First identify changed conditions and a mismatching reference. Emphasis does not prove every old habit wrong; listeners may dispute the mapping or limit. Plain reporting should retain Ye's attribution.",
          "这里这不是……吗邀请听者看出被批评的关系，不只是询问未知事实。先说明条件已变与旧参照失配，语气强调不证明一切旧习都错。听者仍可质疑对应或范围，改作通俗转述时保留叶的归属。",
        ],
        examples: [
          [
            "新版页码已改，还用旧数，这不是刻舟求剑吗？",
            "Xīnbǎn yèmǎ yǐ gǎi, hái yòng jiù shù, zhè bú shì kè zhōu qiú jiàn ma?",
            "Trang bản mới đã đổi mà còn số cũ, chẳng phải khắc thuyền tìm kiếm sao?",
            "With new-edition pages changed, isn't retaining old numbers 刻舟求剑?",
          ],
          [
            "只等偶然提醒，这不是把主动核对放下了吗？",
            "Zhǐ děng ǒurán tíxǐng, zhè bú shì bǎ zhǔdòng héduì fàngxià le ma?",
            "Chỉ đợi nhắc tình cờ, chẳng phải bỏ kiểm chủ động rồi sao?",
            "If we only wait for an accidental reminder, haven't we set active checking aside?",
          ],
        ],
      },
      {
        title: [
          "Suy xét hệ quả bằng 那岂不是…?",
          "Questioning a consequence with 那岂不是…?",
          "用那岂不是……追问结果",
        ],
        explanation: [
          "那 nối đề nghị vừa nghe với hệ quả bị chất vấn; 岂不是 là hỏi tu từ mang sắc thái viết hoặc mạnh. Ngô hỏi mục tiêu và công cụ có đảo không, không báo Tiền đã đồng ý xóa. Đừng bỏ vế nếu/đề nghị trước khi tóm, vì như vậy kết quả đang được chất vấn sẽ thành sự việc đã có. Có thể thay bằng vậy có thành…không với cùng điều kiện.",
          "那 links a prior proposal to a questioned consequence; 岂不是 is an emphatic rhetorical form. Wu questions whether end and tool are reversed, not whether Qian has completed consent to deletion. Keep the preceding proposal or condition in summaries so a questioned consequence does not become an event. A plainer question can retain the same condition.",
          "那承接先前建议，岂不是是较强或书面色彩的反问。吴追问目的与工具是否倒置，不报告钱已同意删文。概括须保留建议或条件，不能让待质疑后果变成已发生事实；可用较直白问法保持同一条件。",
        ],
        examples: [
          [
            "为保旧索引而删内容，那岂不是削足适履？",
            "Wèi bǎo jiù suǒyǐn ér shān nèiróng, nà qǐ bú shì xuē zú shì lǚ?",
            "Xóa nội dung để giữ mục tra cũ, vậy chẳng phải gọt chân vừa giày?",
            "Deleting content to preserve an old index—wouldn't that be 削足适履?",
          ],
          [
            "把所有等待叫懒惰，那岂不是抹掉主动查证？",
            "Bǎ suǒyǒu děngdài jiào lǎnduò, nà qǐ bú shì mǒdiào zhǔdòng cházhèng?",
            "Gọi mọi chờ đợi là lười, chẳng phải xóa kiểm chứng chủ động sao?",
            "Calling all waiting lazy—wouldn't that erase active verification?",
          ],
        ],
      },
    ],
    vocabulary: [
      [
        "刻舟求剑",
        "kè zhōu qiú jiàn",
        "khắc thuyền tìm kiếm: cứng cách khi điều kiện đổi",
        "cling to a method despite changed conditions",
        "条件变了仍拘泥旧办法",
      ],
      [
        "守株待兔",
        "shǒu zhū dài tù",
        "ôm cây đợi thỏ: trông cơ may lặp hoặc giữ kinh nghiệm hẹp",
        "wait for repeated luck or cling to narrow experience",
        "靠偶然好运或死守狭隘经验",
      ],
      [
        "削足适履",
        "xuē zú shì lǚ",
        "gọt chân vừa giày: ép theo công cụ gây hại điều chính",
        "force a fit at the expense of what matters",
        "为迁就工具等而损害根本",
      ],
      [
        "典故",
        "diǎngù",
        "chuyện hay tích làm nền cách nói",
        "literary or historical allusion",
        "表达所借的故事或旧事",
      ],
      ["图像", "túxiàng", "hình ảnh cụ thể", "image", "具体形象"],
      ["语境", "yǔjìng", "văn cảnh dùng lời", "context of use", "话语使用环境"],
      [
        "索引",
        "suǒyǐn",
        "mục dẫn để tìm phần văn bản",
        "index",
        "帮助查找内容的指引",
      ],
      ["题名", "tímíng", "tên văn bản", "title", "作品名称"],
      ["版次", "bǎncì", "bản phát hành", "edition", "出版的版本次序"],
      [
        "参照",
        "cānzhào",
        "mốc hay cách dùng đối chiếu",
        "reference",
        "用于对照的依据",
      ],
      ["失配", "shīpèi", "không còn khớp", "mismatch", "不能对应"],
      ["偶然", "ǒurán", "tình cờ", "chance or accidental", "不是固定必然发生"],
      [
        "限缩",
        "xiànsuō",
        "thu hẹp phạm vi",
        "limit or narrow scope",
        "缩小适用范围",
      ],
      [
        "倒置",
        "dàozhì",
        "đảo thứ tự hay quan hệ",
        "reverse an order or relation",
        "颠倒原来关系",
      ],
      [
        "评议",
        "píngyì",
        "bàn đánh giá có nội dung",
        "evaluate through discussion",
        "讨论并评价",
      ],
      [
        "顺口",
        "shùnkǒu",
        "thuận lời khi nói",
        "easy or fluent to say",
        "说起来流畅",
      ],
      ["取舍", "qǔshě", "chọn giữ hay bỏ", "select or omit", "决定保留或放弃"],
      [
        "复述",
        "fùshù",
        "thuật lại nội dung",
        "restate or retell",
        "重新叙述内容",
      ],
    ],
    questions: [
      [
        "新版《回声》与旧版有什么不同？",
        [
          "题名相同，新版第三十四页，旧版第二十页",
          "新版已删《回声》且题名永远不可用",
          "两版都二十页，页码从未变化",
        ],
        0,
        "新增开场文使页码变，题名未改；两版页数须分别标清。",
      ],
      [
        "叶的刻舟求剑主要批评什么？",
        [
          "保存任何旧书和使用一切旧经验",
          "新版索引沿用不再对应的旧页码",
          "吴作为人物必然犯古故事所有过失",
        ],
        1,
        "批评关系是条件变后参照失配，并不等于全部旧经验无用。",
      ],
      [
        "哪种等待不宜依记录也叫守株待兔？",
        [
          "放下核对等偶然提醒",
          "盼读者偶然指出问题才处理",
          "先主动核对样书再公布",
        ],
        2,
        "叶明确给主动查证留位置，不把所有等待同称懒惰。",
      ],
      [
        "吴问削足适履时主要担心什么？",
        [
          "为保旧索引这个工具而牺牲已选内容",
          "钱已经同意删除且文学评审全部完成",
          "旧版二十页从此对所有旧书也无用",
        ],
        0,
        "成语指目的工具可能倒置，不替文学评议或批准程序。",
      ],
      [
        "来源乙的主要失真是什么？",
        [
          "保留三种具体关系和发言者变化",
          "抹平成别犯傻，混淆提出与同意并漏掉限定",
          "标清每种成语并报告尚无改写结果",
        ],
        1,
        "导读丢差异与声音转向，且把方案/质疑变成实施同意。",
      ],
      [
        "一位试读者的意见可以支持什么？",
        [
          "全体读者已经理解且新稿获一致采用",
          "三个成语任何语境都只可能一个含义",
          "可考虑给新人关系提示，理解成效和采用状态仍未知",
        ],
        2,
        "只有一条意见，提示范围在此次发言；没有全体或采用证据。",
      ],
    ],
    typing: [
      "按词块重组，以“为保”开头：那岂不是本末倒置／而牺牲内容／为保工具。",
      "为保工具而牺牲内容，那岂不是本末倒置？",
      "反问质疑条件下的关系，不把提议写成已经删文。",
    ],
    pronunciation: [
      [
        "削足适履",
        "xuē zú shì lǚ",
        "Trong giọng phổ thông đại lục ở bài, 削足适履 bắt đầu xuē thanh một; từ điển Quốc ngữ Đài Loan ghi xuè thanh bốn. Giữ một biến thể nhất quán, không gọi biến thể kia sai. Luyện lǚ với môi tròn và l trước nguyên âm ü; chia bốn âm rõ rồi đặt vào lời phản hỏi, không chế giọng người bị phê.",
        "The lesson's mainland Mandarin uses initial xuē, first tone; the Taiwan Guoyu dictionary records xuè, fourth tone. Keep a chosen variant consistent rather than treating the other as wrong. Practice lǚ with rounded lips and l before ü; articulate the four syllables before placing them in the rhetorical question without mocking a counterpart.",
        "本课大陆普通话削足适履首音记xuē一声，台湾国语辞典记xuè四声；选定变体保持一致，不把另一种判错。履lǚ用圆唇ü与l声母先练，再四音连入反问，不借读法嘲弄被批评者。",
      ],
      [
        "刻舟求剑；守株待兔",
        "kè zhōu qiú jiàn; shǒu zhū dài tù",
        "Phân biệt kè–zhōu–qiú–jiàn là bốn/một/hai/bốn, shǒu–zhū–dài–tù là ba/một/bốn/bốn. Đọc thành ngữ thành nhóm rồi ngắt sang quan hệ nó chỉ. Khi kể lại phản hỏi, nêu ai nói trước; giọng tăng không làm câu hỏi thành bỏ phiếu hay kết quả đã xảy ra.",
        "Distinguish the four-first-second-fourth pattern in 刻舟求剑 from third-first-fourth-fourth in 守株待兔. Group each idiom, then pause into its targeted relation. Attribute a reported rhetorical question before delivery; emphasis does not turn it into a vote or completed event.",
        "刻舟求剑是四、一、二、四声，守株待兔是三、一、四、四声；成语整体读后停顿说明对应关系。转述反问先明说话者，增强语气不使问句变成投票或已发生结果。",
      ],
    ],
    writing: {
      prompt: [
        "Viết 350–700 chữ Hán sửa nguồn B, giữ mỗi người và quan hệ ba thành ngữ. Thêm một dòng chú giải cho người mới, giới hạn từng lời phê, phân biệt đề xuất và đã làm. Kết bằng cách kiểm đọc chưa thực hiện; không dịch mọi từ thành đừng ngốc hay phán giá trị bài mới đã chốt.",
        "Write 350–700 Han characters repairing Source B, retaining speakers and three idiom relations. Add newcomer annotations, limit criticism and distinguish proposals from events. End with an unexecuted reading check, without flattening everything to foolishness or claiming literary value already settled.",
        "用350—700个汉字修订来源乙，保留发言者和三成语关系。加新读者提示，限定批评并分建议与已做。末尾提未执行试读，不一概译别犯傻或宣布新文价值已定。",
      ],
      model:
        "导读把三种成语都讲成别犯傻，虽然顺口，却取消了这次争论的重要差别。《回声》旧版二十页，新版三十四页，题名未改。叶用刻舟求剑，批评新版索引仍套不对应的旧数，不是反对保存旧书；拿旧版的读者仍可用二十页。给新人的提示可写：条件已变，参照未跟着核对。守株待兔指放下主动核对而依靠偶然提醒，叶又说明先核样书再公布不属坐等好运，所以不能把一切等待叫懒惰。提示可以是不要用偶然重复代替检查。钱提出删新增文以保旧页数，吴反问削足适履，担心牺牲内容去迁就索引工具；这不是钱已同意，也没有完成新文文学价值的评议。提示是不要为工具损害原来目的。三条注解都只对应本次发言，不是全部成语用法，也不把同伴等同故事人物的所有过失。试读者只提一条保留成语加提示的意见，不能写成全体理解或新稿获准。我建议把两版并列，让新成员按题名版次页码找文，再复述三种批评及仍待讨论之处。这是待做验证，材料没有结果；反问可有力量，但力量不替代关系依据或实施状态。",
      rubric: [
        [
          "Giữ 20/34, tên không đổi và mỗi người chuyển lời, không bác giữ sách cũ.",
          "Retain pages 20/34, unchanged title and changing voices without rejecting preservation.",
          "保留二十/三十四页、题名及声音变化，不反对旧书保存。",
        ],
        [
          "Tách ba quan hệ, giữ Diệp giới hạn chờ và phê Ngô đổi đối tượng.",
          "Distinguish three relations and retain Ye's waiting limitation and Wu's changed target.",
          "分三关系，保留叶的等待限定与吴批评转向。",
        ],
        [
          "Chú giải cho người mới không thay nghĩa toàn bộ, không biến đề nghị thành phê duyệt.",
          "Make annotations introductory rather than exhaustive and keep proposals distinct from approval.",
          "提示是入口非全部义，不把提议当同意。",
        ],
        [
          "Đề nghị kiểm đọc giữ một ý kiến khác toàn thể và thử chưa có kết quả.",
          "Propose reading checks, separating one comment from all readers and a trial from results.",
          "试读建议分一条意见与全体、试法与成效。",
        ],
      ],
    },
    speaking: {
      prompt: [
        "Chuẩn bị 350–700 chữ Hán dẫn nhóm lần đầu gặp ba thành ngữ. Giới thiệu vấn đề mục tra, kể hình ảnh ngắn rồi nối quan hệ đúng từng lời. Mời người nghe đổi phản hỏi thành câu thường có chủ thể; giữ giới hạn, chưa xóa bài và đề nghị kiểm chưa làm.",
        "Prepare 350–700 Han characters introducing the three idioms to newcomers. Explain the index problem, briefly give images and map each remark. Invite plain attributed reformulations of rhetorical questions, retaining limits, no completed deletion and unexecuted checks.",
        "准备350—700个汉字为初遇三成语者导读。交代索引问题，简述图像并对应各发言；请听者把反问改成有主体通俗句，保留限定、尚未删文及未执行检查。",
      ],
      model:
        "先请大家看这场虚构读书活动的问题，不急着给同伴贴愚笨标签。《回声》题名没有变，页码从旧版二十移到新版三十四。吴先说仍用旧数，叶问这不是刻舟求剑吗。故事图像是船在移动，船上记号不能固定水里的寻剑位置；此处重点是新索引参照失配，不是旧版或所有旧经验都没价值。守株待兔的树桩和偶然得兔图像，用来质疑等待偶然提醒；叶同时留出先查样书的主动等待，别把这项限定删掉。钱又提删新增文以保原页数，吴问那岂不是削足适履，像牺牲脚去迁就鞋，在这里是内容服从索引工具。新文是否值得收录还可评议，钱没有被记录成已同意删除。来源乙用别犯傻概括，省掉了三种关系及发言变化，不能当等义说明。我会给每句一行提示，再请你把叶的一句反问改成平常话，说明她批评哪种关系、没有反对什么。成语可以有力，但不必借夸张语气取笑年龄或身份。最后可试让新人拿两版查文，再复述三种批评。这个方案还没做，唯一试读意见也不证明所有人理解；请保留未知，再提出你的解释。",
      rubric: [
        [
          "Mở bằng bối cảnh và vấn đề, không nhãn người ngốc.",
          "Open with context and problem rather than labels of foolishness.",
          "以场景问题开场，不贴愚笨标签。",
        ],
        [
          "Nối mỗi hình ảnh với quan hệ cụ thể, không bắt tương ứng mọi lỗi trong truyện.",
          "Map images to particular relations without importing all story failings.",
          "图像对应具体关系，不搬所有过失。",
        ],
        [
          "Đọc biến thể 削 và ba nhóm rõ, nêu chủ thể khi chuyển thành lời thường.",
          "Articulate the chosen 削 variant and idiom groups, naming subjects in plain reporting.",
          "削变体与成语组读清，通俗转述主体明确。",
        ],
        [
          "Mời phản hồi có căn cứ, giữ chưa quyết định/đã làm và một ý kiến không toàn thể.",
          "Invite grounded responses, preserving pending decisions and limited feedback.",
          "邀请有据回应，保留未决未做与反馈范围。",
        ],
      ],
    },
    review: [
      [
        "Không nhìn bài, ghép ba hình ảnh với ba quan hệ và nêu một điều không được suy ra cho mỗi lời. Giữ việc chờ kiểm chủ động khác chờ may.",
        "Without the text, map three images to relations with one unproved inference each. Keep active waiting distinct from waiting for luck.",
        "不看文将三图像配关系，各说一项不能推出，区分主动待核与坐等好运。",
      ],
      [
        "Tìm một thành ngữ bạn biết, đặt hai văn cảnh khác nhau rồi viết chú giải theo người đọc. Đổi một phản hỏi sang câu thường mà giữ người nói, điều kiện và chưa biết.",
        "Place a known idiom in two contexts and annotate for readers. Reformulate a rhetorical question, retaining speaker, conditions and unknowns.",
        "将熟悉成语放两语境，按读者写注解；反问改通俗句，保留主体条件及未知。",
      ],
    ],
    sources: [
      {
        title:
          "Ministry of Education concise dictionary: 刻舟求劍 image and use",
        url: "https://dict.concised.moe.edu.tw/dictView.jsp?ID=18053&la=0&powerMode=0",
      },
      {
        title: "Zdic lexical reference: 守株待兔",
        url: "https://www.zdic.net/hans/守株待兔",
      },
      {
        title: "Zdic mainland and Guoyu readings: 削足适履",
        url: "https://www.zdic.net/hans/削足适履",
      },
      {
        title:
          "Ministry of Education concise dictionary: 削足適履 Guoyu variant",
        url: "https://dict.concised.moe.edu.tw/dictView.jsp?ID=28559&la=0&powerMode=0",
      },
    ],
  },
  {
    title: [
      "Số liệu, phản hồi và kết luận đúng phạm vi",
      "Numbers, feedback and scoped conclusions",
      "数字、反馈与合范围的结论",
    ],
    paragraphs: [
      [
        "来源甲、乙是虚构活动的反馈与任务记录，本课练习把数字写成不越界的结论。甲来自一次说明会问卷，乙比较两版通知的查找任务，参与者是否重叠没有记录。不能把不同材料拼成同一批人的前后测，也不能因为有百分数，就把意见、行为与长期学习进步当作同一种指标。",
        "Nguồn A và B là phản hồi và ghi nhiệm vụ của hoạt động giả định, dùng luyện viết kết luận không vượt số liệu. A là bảng hỏi một buổi giải thích, B so nhiệm vụ tìm trong hai bản thông báo; không ghi người tham gia có trùng không. Không ghép thành trước–sau của cùng nhóm, cũng không vì có phần trăm mà coi ý kiến, hành vi, tiến bộ lâu dài cùng chỉ số.",
        "Sources A and B are fictional feedback and task records, used to write conclusions within numerical scope. A is a briefing questionnaire and B a comparison of searches in two notice versions. Participant overlap is unrecorded. They cannot be assembled into a single group's pre/post test, nor do percentages make opinions, behavior and long-term learning the same measure.",
      ],
      [
        "来源甲记有四十人报名说明会，活动后收到二十八份答卷，每份对应一名报名者。对于我觉得讲解表达清楚这一项，二十一人选同意，七人选不同意。其余十二名报名者未交答卷，实际到场人数也未记。题目问的是感受，不是让人解一道理解题；二十一份肯定不能直接叫作二十一人掌握了全部内容。",
        "Nguồn A ghi 40 người đăng ký buổi giải thích, sau nhận 28 phiếu, mỗi phiếu ứng một người đăng ký. Mục tôi cảm thấy lời giải thích diễn đạt rõ có 21 đồng ý, 7 không đồng ý. 12 người còn lại không nộp; số đến thật không ghi. Câu hỏi hỏi cảm nhận, không cho làm bài hiểu; không gọi thẳng 21 phiếu thuận là 21 người nắm toàn nội dung.",
        "Source A records forty briefing registrants and twenty-eight returned questionnaires, each from one registrant. Twenty-one agree that the explanation felt clearly expressed; seven disagree. Twelve registrants return nothing, and actual attendance is not recorded. This asks about perception, not performance on a comprehension question. Twenty-one favorable responses are not twenty-one people mastering all content.",
      ],
      [
        "二十一除以二十八是百分之七十五，分母为已答这一项的答卷者。二十一除以四十是百分之五十二点五，只说明已记录的同意人数占报名者的比例，不能报告为全部报名者的实际理解率。十二份缺失既不能补成同意，也不能补成反对；不知道他们为什么没有回应，更不能替他们安排统一态度。",
        "21 chia 28 là 75%, mẫu số là người trả lời mục này. 21 chia 40 là 52,5%, chỉ cho số đồng ý đã ghi chiếm bao nhiêu người đăng ký, không báo thành tỷ lệ hiểu thật của toàn người đăng ký. 12 phiếu thiếu không điền đồng ý cũng không điền phản đối; không biết vì sao họ không phản hồi, không gán họ cùng thái độ.",
        "Twenty-one divided by twenty-eight is seventy-five percent, with item respondents as the denominator. Twenty-one divided by forty is fifty-two point five percent: recorded favorable responses as a share of registrants, not all registrants' actual comprehension rate. Missing responses are neither agreement nor disagreement; reasons and a shared attitude cannot be assigned to those twelve.",
      ],
      [
        "来源乙说，周一十二名志愿者看旧版通知，周三另十二名看新版，在四十五秒内寻找报名截止时间。两版文字内容相同，段落结构不同，旧版八人、新版十人找到正确位置。两组不是同一批人，如何分组和先前熟悉度未记；场景、设备等条件是否一致也未交代，记录只给任务、人数与这一回的结果。",
        "Nguồn B: thứ Hai 12 tình nguyện viên xem bản cũ, thứ Tư 12 người khác xem bản mới, tìm hạn đăng ký trong 45 giây. Chữ nội dung giống, cấu trúc đoạn khác; bản cũ 8, bản mới 10 người tìm đúng vị trí. Hai nhóm khác người, không ghi chia nhóm và độ quen trước; cảnh, thiết bị có như nhau không cũng không nêu. Chỉ có nhiệm vụ, số người, kết quả lần này.",
        "Source B describes twelve volunteers viewing the old notice Monday and a different twelve viewing the new one Wednesday, finding the registration deadline within forty-five seconds. Wording matches while paragraph structure differs. Eight succeed with the old version and ten with the new. Allocation and prior familiarity are unrecorded; equivalence of settings or devices is unspecified. Only task, counts and this occasion's outcomes are supplied.",
      ],
      [
        "这次旧组约百分之六十六点七，新组约百分之八十三点三，相差约十六点七个百分点。若以旧组的成功比例为比较基数，相对增加是百分之二十五，不能把二十五写成百分点。小数是四舍五入展示，复核宜先用八除以十二、十除以十二的原数，不让显示的近似值制造另一个精确结论。",
        "Nhóm cũ lần này khoảng 66,7%, nhóm mới 83,3%, chênh khoảng 16,7 điểm phần trăm. Lấy tỷ lệ thành công cũ làm gốc so thì tăng tương đối 25%, không viết 25 thành điểm phần trăm. Số thập phân làm tròn để hiện; kiểm nên dùng gốc 8/12 và 10/12, không để số gần đúng trên màn hình tạo kết luận chính xác khác.",
        "The old group succeeds at about sixty-six point seven percent and the new at eighty-three point three, a gap of about sixteen point seven percentage points. Relative to the old group's success proportion, the increase is twenty-five percent, not twenty-five percentage points. Display decimals are rounded; verify with eight-twelfths and ten-twelfths rather than treating rounded figures as exact inputs.",
      ],
      [
        "一条宣传文案把两来源合写成75%的全体学员已经理解，新版又使每个人长期能力提高二十五个百分点。它换了分母、指标与时间范围，还把两组之间的描述差别改成每个人的因果增长。不能不指出这些转换；但指出越界也不意味着数据全无价值，已答意见和本次查找差别仍可准确保留。",
        "Một câu quảng bá ghép hai nguồn thành 75% toàn học viên đã hiểu, bản mới khiến mỗi người tăng năng lực lâu dài 25 điểm phần trăm. Nó đổi mẫu số, chỉ số, thời gian, biến chênh mô tả giữa hai nhóm thành tăng do nguyên nhân của từng người. Không thể không chỉ các đổi ấy; chỉ vượt phạm vi không nghĩa số liệu vô giá trị, ý kiến đã trả và chênh tìm lần này còn giữ chính xác được.",
        "Publicity combines both sources into seventy-five percent of all learners already understanding, with the new version raising everyone's long-term ability by twenty-five percentage points. It changes denominator, measure and time scope, turning a between-group description into each person's causal gain. Those shifts must be identified without declaring the data worthless: respondent opinions and this search difference can still be retained.",
      ],
      [
        "谨慎报告可以说，已答者中多数觉得表达清楚，但报名者整体态度未知；本次新版组找到位置的人数较多，是否由结构变化造成尚不能确定。这不是为了把所有句子加可能而含混，而是让确定部分与未知部分分别清楚。判断可比的前提在于指标和比较条件说明充分，不在于数字看起来整齐。",
        "Báo cáo thận trọng có thể nói đa số người trả cảm thấy diễn đạt rõ, thái độ toàn đăng ký chưa biết; nhóm mới lần này có nhiều người tìm được hơn, có do cấu trúc đổi chưa xác định. Không phải gắn có thể vào mọi câu làm mơ hồ, mà rõ riêng phần chắc và chưa biết. Điều kiện để so nằm ở chỉ số và điều kiện so được nêu đủ, không ở số trông đẹp.",
        "A careful report can say most respondents perceived clear expression while registrants' overall attitude remains unknown, and that more people in this new-version group found the location while a layout cause remains unestablished. This is not indiscriminate hedging. State known and unknown parts separately. Meaningful comparison depends on sufficiently specified measures and conditions, not tidy-looking numbers.",
      ],
      [
        "若后续要查结构是否帮助查找，可先说明分组办法，核对内容与任务一致，再记录熟悉度和相关环境。若要讨论理解或记忆，则要另设对应任务及时间点，而不是让一次找日期代答全部能力。这里提出的是进一步核验方向，没有报告已完成随机分组、长期追踪或新增题目的结果。",
        "Nếu sau muốn kiểm cấu trúc có giúp tìm không, có thể nêu chia nhóm, kiểm nội dung/nhiệm vụ như nhau, ghi độ quen và môi trường liên quan. Muốn bàn hiểu hay nhớ thì đặt nhiệm vụ và mốc tương ứng, không lấy một lần tìm ngày trả thay toàn khả năng. Đây là hướng kiểm tiếp, không báo đã chia ngẫu nhiên, theo lâu dài hay có kết quả câu thêm.",
        "Further checking of layout assistance could specify allocation, verify matching content and tasks, and record familiarity and relevant environment. Comprehension or memory needs purpose-matched tasks and timing rather than a single date search standing in for all ability. These are directions for later verification, not completed random allocation, longitudinal follow-up or new-task results.",
      ],
      [
        "向新读者口头解释时，可先说谁回答了什么，再读分子分母，最后说明哪种比较。百分比与百分点要完整读出，别只喊提高二十五而让听者自己补单位。转成给筹备团队的摘要，还须保留未答、未记和未测的区别：没有答卷不等于态度消极，没有到场记录不等于四十人都来过。",
        "Khi giải thích nói cho người mới, trước ai trả lời gì, rồi đọc tử/mẫu, cuối loại so. Đọc đủ phần trăm và điểm phần trăm, đừng chỉ tăng 25 để người nghe tự điền đơn vị. Chuyển thành tóm cho đội chuẩn bị cần giữ không trả, không ghi, không đo khác nhau: không phiếu không là thái độ xấu, không ghi đến không là cả 40 đã tới.",
        "For an oral explanation, identify who answered what before giving numerator, denominator and comparison type. Pronounce percent and percentage points in full instead of leaving listeners to fill in increase of twenty-five. A team summary should distinguish nonresponse, unrecorded information and unmeasured ability. No questionnaire is not a negative attitude; absent attendance records do not mean all forty attended.",
      ],
      [
        "讨论后可形成两层说明：一层用两句概括已知与边界，另一层列人数、计算和后续问题。让试读者分别指出七十五的分母、二十五的单位及尚未建立的关系，再核对摘要是否让他们分清。这个试读方案尚待实施，不能先宣称已消除误解，也不必为了易懂而删掉使数字有意义的范围。",
        "Sau bàn có thể làm hai lớp: hai câu tóm điều biết và giới hạn, lớp khác liệt kê số, phép tính, câu hỏi tiếp. Nhờ thử đọc chỉ mẫu của 75, đơn vị 25, quan hệ chưa xác lập rồi kiểm tóm có giúp tách không. Chưa thực hiện kế hoạch thử, không nói đã xóa lầm; cũng không vì dễ hiểu mà bỏ phạm vi làm số có nghĩa.",
        "Discussion could produce a two-layer account: two sentences for findings and limits, plus counts, calculations and further questions. Trial readers could identify seventy-five's denominator, twenty-five's unit and an unestablished relation, then check the summary's clarity. This trial is unimplemented. Do not announce misunderstandings eliminated or remove the scope that makes numbers meaningful merely for simplicity.",
      ],
    ],
    explanation: [
      "Tách cảm nhận, nhiệm vụ tìm và tiến bộ lâu dài; giữ ai đã trả lời, số thiếu cùng điều chưa ghi. Dùng 前提在于… nêu điều kiện cần cho suy xét, 不能不… nhấn việc phải làm nhưng không kéo quá mức. Phân biệt tăng tương đối và điểm phần trăm, viết kết luận chắc phần biết và rõ phần chưa biết.",
      "Separate perception, search performance and long-term progress, retaining respondents, missing responses and unrecorded facts. Use 前提在于… to name a prerequisite and 不能不… to emphasize a necessary action without overreach. Distinguish relative increase from percentage points, stating known findings firmly and unknowns clearly.",
      "分感受、查找表现与长期进步，保留答卷者、缺失及未记事实。用前提在于……说必要条件，以不能不……强调须做而不越界。区分相对增加与百分点，已知坚定说明，未知清楚标出。",
    ],
    objectives: [
      [
        "Xác định 75% thuộc 28 phiếu, 52,5% là 21 trong 40 đăng ký; không gán thái độ 12 thiếu hay giả đủ người đến.",
        "Identify 75% of 28 responses and 52.5% as 21 of 40 registrants, without assigning missing attitudes or full attendance.",
        "说明75%分母28，52.5%是21占40报名者，不给12缺失赋态度或假全员到场。",
      ],
      [
        "So 8/12 và 10/12 bằng điểm phần trăm và tăng tương đối, giữ hai nhóm khác nhau và giới hạn nguyên nhân.",
        "Compare 8/12 and 10/12 using percentage points and relative increase, retaining separate groups and causal limits.",
        "以百分点及相对增加比较8/12与10/12，保留不同组及因果边界。",
      ],
      [
        "Sửa quảng bá rồi làm tóm hai lớp và giải thích nói cho người mới, đề nghị kiểm tương ứng chỉ số chưa làm.",
        "Repair publicity and produce a layered summary and oral explanation, proposing unimplemented measure-matched checks.",
        "修宣传并作分层摘要与口头说明，提对应指标而未实施的核验。",
      ],
    ],
    points: [
      {
        title: [
          "Nêu điều kiện bằng 前提在于…",
          "Naming a prerequisite with 前提在于…",
          "用前提在于……说明条件",
        ],
        explanation: [
          "前提在于… chỉ điều phải xem trước khi một suy xét có thể đứng vững. Ở đây cần định nghĩa chỉ số và điều kiện so theo câu hỏi; nêu tên điều kiện không làm nó đã thỏa mãn, cũng không nói đây là điều duy nhất đủ chứng minh nguyên nhân. Có thể giữ so mô tả chính xác, rồi nêu vì sao kết luận mạnh hơn chưa có nền.",
          "前提在于… names something needed before a judgment can stand. Here define measures and comparison conditions for the question. Naming a prerequisite does not establish it satisfied or sufficient by itself for causation. Retain an accurate descriptive comparison before explaining why a stronger conclusion lacks support.",
          "前提在于……说判断成立前须考虑之事。此处按问题界定指标与比较条件；列出条件不表示已经满足，也不表示单凭它足以证明因果。先保留准确描述，再说明更强结论为什么尚无依据。",
        ],
        examples: [
          [
            "解释百分比的前提在于说清分母与所问内容。",
            "Jiěshì bǎifēnbǐ de qiántí zàiyú shuō qīng fēnmǔ yǔ suǒ wèn nèiróng.",
            "Điều trước để giải thích phần trăm là nói rõ mẫu số và điều đã hỏi.",
            "Explaining a percentage requires specifying the denominator and what was asked.",
          ],
          [
            "讨论因果的前提在于核对与问题相关的比较条件。",
            "Tǎolùn yīnguǒ de qiántí zàiyú héduì yǔ wèntí xiāngguān de bǐjiào tiáojiàn.",
            "Muốn bàn nhân quả cần kiểm điều kiện so liên quan câu hỏi.",
            "Discussing causation requires checking comparison conditions relevant to the question.",
          ],
        ],
      },
      {
        title: [
          "Nhấn nghĩa vụ bằng 不能不…",
          "Emphasizing necessity with 不能不…",
          "用不能不……强调必要",
        ],
        explanation: [
          "不能不 là phủ định đôi nhấn mạnh việc cần hoặc phải làm sau nó, khác với chỉ 不能. Trong bài phải chỉ ra việc đổi mẫu số và đơn vị, nhưng không vì vậy bác mọi dữ liệu. Khi chuyển lời, giữ hành động và trạng thái: 不能不核对 không thành 已核对, vì cần kiểm không có nghĩa đã xong.",
          "不能不 is double negation emphasizing an action must be taken, unlike 不能 alone. Here numerical shifts must be identified without rejecting all data. Reformulation should retain the action and status: needing to check does not mean checking is complete.",
          "不能不以双重否定强调后面的行动有必要，不等同单独不能。这里须指出分母和单位转换，而非否定全部资料。改说须保留行动及状态；不能不核对不变成已核对，必要不等于完成。",
        ],
        examples: [
          [
            "我们不能不指出分母被换了。",
            "Wǒmen bù néng bù zhǐchū fēnmǔ bèi huàn le.",
            "Chúng ta không thể không chỉ mẫu số đã bị đổi.",
            "We must identify the changed denominator.",
          ],
          [
            "不能不保留未知，不等于放弃所有比较。",
            "Bù néng bù bǎoliú wèizhī, bù děngyú fàngqì suǒyǒu bǐjiào.",
            "Phải giữ điều chưa biết không là bỏ mọi so sánh.",
            "Keeping unknowns does not mean abandoning every comparison.",
          ],
        ],
      },
    ],
    vocabulary: [
      ["分子", "fēnzǐ", "tử số", "numerator", "分数中在分数线以上的数"],
      ["分母", "fēnmǔ", "mẫu số", "denominator", "分数中在分数线以下的数"],
      [
        "百分点",
        "bǎifēndiǎn",
        "điểm phần trăm",
        "percentage point",
        "百分比差的单位",
      ],
      [
        "相对",
        "xiāngduì",
        "tương đối với gốc so",
        "relative to a reference",
        "依照某参照而说",
      ],
      [
        "基数",
        "jīshù",
        "số hay gốc dùng so ở đây",
        "comparison base in this context",
        "此处指比较所依的数",
      ],
      [
        "指标",
        "zhǐbiāo",
        "chỉ số cần định nghĩa",
        "measure or indicator",
        "表示某方面状况的量",
      ],
      [
        "缺失",
        "quēshī",
        "thiếu thông tin hay phần dữ liệu",
        "missing information",
        "所需信息不存在于记录",
      ],
      [
        "答卷",
        "dájuàn",
        "phiếu trả lời đã điền",
        "returned questionnaire",
        "已经回答的问卷",
      ],
      [
        "熟悉度",
        "shúxīdù",
        "mức quen nội dung",
        "familiarity",
        "对内容熟悉的程度",
      ],
      [
        "分组",
        "fēnzǔ",
        "chia nhóm tham gia",
        "group allocation",
        "将参加者分成各组",
      ],
      [
        "追踪",
        "zhuīzōng",
        "theo dõi theo thời gian",
        "follow up over time",
        "继续跟进变化",
      ],
      ["核验", "héyàn", "kiểm và xác minh", "verify", "检查并验证"],
      ["归并", "guībìng", "gộp thông tin", "combine", "合到一起"],
      [
        "外推",
        "wàituī",
        "suy vượt phạm vi dữ liệu",
        "extrapolate beyond data",
        "把结论扩到现有资料范围之外",
      ],
      ["描述", "miáoshù", "mô tả điều ghi nhận", "describe", "说明已见情况"],
      [
        "因果",
        "yīnguǒ",
        "quan hệ nguyên nhân kết quả",
        "causation",
        "原因与结果关系",
      ],
      ["含混", "hánhùn", "mơ hồ chưa rõ", "ambiguous or unclear", "不清楚"],
      ["概括", "gàikuò", "tóm ý giữ phạm vi", "summarize", "归纳主要内容"],
    ],
    questions: [
      [
        "来源甲的百分之七十五准确指什么？",
        [
          "四十报名者中全体已经通过理解题",
          "二十八答卷者中二十一同意表达清楚",
          "二十一人长期能力均提高",
        ],
        1,
        "分母28，指标是表达清楚的感受，不是全部报名者或理解成绩。",
      ],
      [
        "十二份未交答卷和到场人数未记应怎样处理？",
        [
          "统一补成反对，认定四十人都到场",
          "统一补成同意，认定十二人从未听过",
          "保留未知，不给缺失赋态度或虚报全体到场",
        ],
        2,
        "未答原因及实际到场未知，不能代填态度或人数。",
      ],
      [
        "来源乙两组的成功比例差如何表述？",
        [
          "约十六点七个百分点，相对旧组增加百分之二十五",
          "增加二十五个百分点，且每个人都有同样增幅",
          "增加十六点七倍，长期记忆已证实",
        ],
        0,
        "8/12到10/12，差约16.7百分点，相对增25%；不是个人前后或长期成绩。",
      ],
      [
        "新版造成每个人能力进步为什么越界？",
        [
          "因为任何数字比较都没有一点价值",
          "两组不同，分配/熟悉度等未明，且仅一次找日期",
          "因为新版十人找到这一事实一定是假",
        ],
        1,
        "描述可保留，但不同组和任务范围不支持每人因果或长期能力。",
      ],
      [
        "前提在于核对比较条件意味着什么？",
        [
          "只要说了前提就已经完成检查",
          "需要检查所以新版作用一定为零",
          "指出必要核对，不表示已满足或单凭它足证因果",
        ],
        2,
        "条件的提出不同于满足，也不推翻已有描述或证明零效果。",
      ],
      [
        "怎样改写宣传最忠实？",
        [
          "分别报告答卷意见和两组本次查找差别，标未知与待核",
          "把问卷和找日期合成同一批学员长期前后测",
          "删掉全部资料，只保留新版必有用口号",
        ],
        0,
        "两来源分别保留指标分母群体时间，既不越界也不取消有效观察。",
      ],
    ],
    typing: [
      "按词块重组，以“我们”开头：分母与单位／我们／不能不核对。",
      "我们不能不核对分母与单位。",
      "不能不强调核对必要，不改成已经核验完或原数字都无效。",
    ],
    pronunciation: [
      [
        "比率；坦率",
        "bǐlǜ; tǎnshuài",
        "率 trong 比率 đọc lǜ, trong 坦率 đọc shuài. Xác định nghĩa tỷ lệ hay thẳng thắn trước luyện; lǜ giữ môi tròn với ü, shuài không dùng nguyên âm ấy. Đọc số phải kèm nhóm và đơn vị; phát âm đúng tỷ lệ không làm quan hệ nhân quả thành đã chứng minh.",
        "率 is lǜ in 比率 and shuài in 坦率. Identify ratio versus frankness before practicing; lǜ uses rounded ü, unlike shuài. Read figures with their group and unit. Correct pronunciation of a rate does not establish causation.",
        "比率的率读lǜ，坦率读shuài，先辨比值与坦白语义；lǜ用圆唇ü，shuài不用这个元音。数字连群体和单位读清，读准比率不等于因果已证。",
      ],
      [
        "百分之二十五；二十五个百分点",
        "bǎifēn zhī èrshíwǔ; èrshíwǔ gè bǎifēndiǎn",
        "Đọc trọn 百分之二十五 khác 二十五个百分点; không bỏ đơn vị khi chuyển lời viết sang nói. Chia số và đơn vị rồi ngắt ở nhóm so. Tư liệu này chênh khoảng 16,7 điểm, tăng tương đối 25%; đừng nghe mẫu cụm thứ hai rồi gắn 25 điểm vào kết quả.",
        "Read 百分之二十五 separately from 二十五个百分点, retaining units when moving from writing to speech. Group figure and unit before pausing at the comparison group. This record has about 16.7 points and 25% relative increase; the second practice phrase must not be mistaken for its result.",
        "百分之二十五与二十五个百分点须完整区分，书面转口头不省单位。数字与单位先分组，再说明比较群体。本材料差约16.7百分点、相对增25%，第二练读词组不代表此处结果。",
      ],
    ],
    writing: {
      prompt: [
        "Viết 350–700 chữ Hán sửa quảng bá bằng cả nguồn A/B, kiểm mẫu và đơn vị rồi viết tóm hai lớp cho đội tổ chức. Giữ cảm nhận khác hiểu, hai nhóm khác trước–sau và điều chưa đo. Dùng 前提在于/不能不 hợp chỗ, nêu kiểm tiếp chưa làm, không bỏ mọi dữ liệu hoặc hứa nhân quả.",
        "Write 350–700 Han characters repairing publicity from both sources, checking denominators and units, then producing a layered team summary. Distinguish perception from comprehension, separate groups from pre/post change and unmeasured outcomes. Use 前提在于/不能不 appropriately and propose unexecuted checks without dismissing all data or promising causation.",
        "用350—700个汉字据两来源修宣传，核分母单位并作团队分层摘要。分感受与理解、两组与前后变化及未测结果；合处用前提在于、不能不，提未做核验，不弃全部资料或保证因果。",
      ],
      model:
        "宣传不能把两来源归并成同一批人的长期进步。甲有四十人报名，二十八份答卷对应报名者，二十一同意表达清楚，七不同意。二十一除二十八是百分之七十五，分母是答卷者，指标是感受；二十一占四十为百分之五十二点五，只说已记同意人数占报名者比例。十二未答和到场未记必须留未知，不补态度或掌握程度。乙的旧版组八除十二，新版组十除十二，分别约百分之六十六点七与八十三点三，差约十六点七个百分点，相对旧组增加百分之二十五。我们不能不指出单位替换，不能写成二十五个百分点。两组不同人，分配熟悉度和条件未明，又只有一次找日期，不建立每人的因果或长期能力。简短层可写：多数答卷者觉得清楚，新版组本次找到的人较多；整体态度、成因与长期结果未知。详细层保留人数计算和未记项，再提出下一步。讨论结构作用的前提在于核对比较条件，并另设符合理解或记忆目的的任务。这个方向未实施，不能报告随机分组或追踪已经完成；谨慎不等于数据无价值。",
      rubric: [
        [
          "Giữ đúng 21/28 và 21/40, cảm nhận và 12 phiếu thiếu; không giả đủ người đến hoặc đã hiểu.",
          "Retain 21/28 and 21/40, perceptions and 12 missing responses, without inventing attendance or comprehension.",
          "保留21/28与21/40、感受及12缺失，不虚报到场或掌握。",
        ],
        [
          "Phân biệt chênh 16,7 điểm với tăng tương đối 25%; số làm tròn không là dữ kiện chính xác mới.",
          "Separate 16.7 points from 25% relative increase, keeping rounded display distinct from new exact facts.",
          "分16.7百分点与相对25%，近似展示不新造精确事实。",
        ],
        [
          "Giữ hai nhóm, giới hạn nhân quả và lâu dài; không xóa giá trị mô tả.",
          "Retain separate groups and causal/long-term limits without rejecting description.",
          "保留不同组及因果长期边界，不否定描述价值。",
        ],
        [
          "Tóm hai lớp theo người đọc; kiểm tương ứng chỉ số vẫn là đề nghị.",
          "Write a reader-oriented layered summary with proposed measure-matched checks.",
          "按读者分层摘要，对应指标核验属建议。",
        ],
      ],
    },
    speaking: {
      prompt: [
        "Chuẩn bị 350–700 chữ Hán giải thích hai nguồn cho người mới. Đọc ai trả lời gì rồi tử số, mẫu số; phân biệt phần trăm với điểm phần trăm, giữ người chưa trả và số đến chưa ghi. Mời hỏi lại 75 và 25 chỉ gì, đề nghị kiểm chưa làm; không ghép thành mỗi người tiến bộ hay khẳng định không có tác động.",
        "Prepare 350–700 Han characters explaining both sources to newcomers. Identify respondents, questions and numerator/denominator; distinguish percent from points, nonresponse from unrecorded attendance. Ask listeners what 75 and 25 refer to and propose unexecuted checks without inventing individual gains or proving no causal effect.",
        "准备350—700个汉字向新读者说明两来源，读清谁答什么与分子分母，分百分比/百分点、未答与到场未记。请听者说75和25指什么，提未做核验，不虚报个人进步或证明因果为零。",
      ],
      model:
        "先请大家听清每个数回答哪一个问题。来源甲是虚构说明会的反馈，四十人报名，二十八交卷，二十一觉得表达清楚，七不这样觉得。我们说答卷者中百分之七十五同意，不是全体报名者已经理解。二十一占四十是百分之五十二点五，只给已记同意在报名者中的份额；十二未答原因未知，到场人数也没记，不能用肯定或否定填空。来源乙是两组不同志愿者找通知日期，旧组八人、新组十人在四十五秒内找到，各组十二人。两成功率约百分之六十六点七和八十三点三，差约十六点七个百分点；相对旧组成功比例增加百分之二十五。请把单位读完整，别把二十五换成百分点。两组分配、熟悉度和环境未明，又未测长期记忆，所以不能不修正宣传的每个人长期因果进步。但这不证明结构毫无作用，仍可说本次新组找到的人更多。讨论原因的前提在于核对符合问题的条件，讨论记忆还要另设任务和时间。现在请你指出七十五的分母、二十五的单位，及哪项还未确定。我建议做简短摘要加人数计算明细，再让人复述边界；这些是后续方向，不是已完成的检查或试读成效。",
      rubric: [
        [
          "Nêu ai trả lời gì trước số; không biến cảm nhận thành điểm hiểu.",
          "Identify who answered what before figures without converting perception to comprehension scores.",
          "先谁答什么再数字，不把感受改理解成绩。",
        ],
        [
          "Đọc trọn tỷ lệ và điểm phần trăm, nêu gốc so và giữ đơn vị.",
          "Articulate percentages and points with the comparison base and units.",
          "读全百分比与百分点，说明基数不省单位。",
        ],
        [
          "Giữ thiếu, không ghi, chưa đo cùng hai nhóm; không khẳng định tác động bằng không.",
          "Retain missing, unrecorded and unmeasured information and separate groups without declaring zero effect.",
          "保留缺失未记未测及两组，不宣布零效应。",
        ],
        [
          "Mời nhắc ý nghĩa số và đề nghị kiểm chưa làm; không hứa kết quả.",
          "Invite restatement of numerical meanings and propose checks without promising results.",
          "邀请复述数字含义，提未做核验不保证结果。",
        ],
      ],
    },
    review: [
      [
        "Không nhìn bài, giải thích 21/28 khác 21/40, 12 phiếu thiếu khác 12 phản đối. Nêu một điều chưa ghi và một kỹ năng chưa đo.",
        "Without the text, distinguish 21/28 from 21/40 and 12 missing responses from 12 disagreeing. Name unrecorded information and an unmeasured skill.",
        "不看文分21/28与21/40、12缺失与12反对，列未记信息和未测能力。",
      ],
      [
        "Viết một cặp tỷ lệ có gốc rõ, so bằng điểm và tăng tương đối. Chuyển lời mạnh thành tóm chắc điều biết, rõ điều chưa biết; không chỉ thêm có thể vào mọi câu.",
        "Create a rate pair with a stated base and compare points with relative change. Restate strong claims with firm findings and explicit unknowns rather than hedging every sentence.",
        "自写比率对并明基数，分百分点与相对变化；强说改为已知坚定未知明确，不对每句只添可能。",
      ],
    ],
    sources: [
      {
        title: "Zdic lexical reference: 率 lǜ and shuài",
        url: "https://www.zdic.net/hans/率",
      },
      {
        title: "Zdic lexical reference: 概括",
        url: "https://www.zdic.net/hans/概括",
      },
      {
        title: "Zdic lexical reference: 分母",
        url: "https://www.zdic.net/hans/分母",
      },
    ],
  },
  {
    title: [
      "Chuyển ngữ ý kiến: điều kiện, phủ định và lập trường",
      "Mediating opinions: conditions, negation and stance",
      "跨语转述：条件、否定与立场",
    ],
    paragraphs: [
      [
        "本课来源甲是虚构双语读书组的一封英文意见信，来源乙是两种中文摘要。材料把原信的关键句与中文意思并列，不要求读者先精通英语；训练重点是跨语转述时保留条件、否定范围与意见归属。内容涉及三周导读试行，而非平台新规，也没有提供实际阅读测验或审核决定。",
        "Nguồn A là thư ý kiến bằng Anh của nhóm đọc song ngữ giả định, nguồn B là hai bản tóm Trung. Tư liệu đặt câu then chốt cạnh nghĩa Trung, không đòi trước giỏi Anh; trọng tâm chuyển qua ngôn ngữ khác vẫn giữ điều kiện, phạm vi phủ định, lời thuộc ai. Nội dung là thử dẫn đọc ba tuần, không là quy định web mới, cũng không có bài đo đọc thật hoặc quyết định duyệt.",
        "Source A is a fictional bilingual reading group's English opinion letter; Source B contains two Chinese summaries. Key English wording is paired with Chinese meaning, so prior English mastery is unnecessary. The focus is preserving conditions, negation scope and attribution across languages. The subject is a three-week guide trial, not platform policy, with no actual reading test or approval decision supplied.",
      ],
      [
        "信中一位成员说：I can support a three-week trial, provided the current version remains accessible. 对应的中文是：我可以支持三周试行，条件是现有版本仍可查阅。这里的支持有前提，所支持的是有期限的试行，不是永久替换。现有版本是否已安排继续可查，信里没有交代，不能把条件句译成安排已经落实。",
        "Một thành viên viết: I can support a three-week trial, provided the current version remains accessible. Nghĩa Trung: tôi có thể ủng hộ thử ba tuần, điều kiện bản hiện tại còn tra được. Ủng hộ có điều kiện, đối tượng là thử có hạn, không phải thay vĩnh viễn. Thư không nêu đã sắp để bản cũ còn xem chưa; không chuyển câu điều kiện thành bố trí đã làm.",
        "The member writes: I can support a three-week trial, provided the current version remains accessible. Its Chinese meaning is conditional support for a time-limited trial, not permanent replacement. The letter does not establish that continued access to the current version has been arranged. A condition must not be translated into completed implementation.",
      ],
      [
        "下一句说：I am not yet convinced that the shorter guide improves understanding. 中文可说：我尚未确信较短导读能增进理解。这不是断言短导读必然无效，也不是已经证实它有用。未被说服描述说话者当前判断；还缺什么依据需要继续问，而不能把不确信译成他从来反对任何改写。",
        "Câu sau: I am not yet convinced that the shorter guide improves understanding. Có thể nói Trung: tôi chưa tin chắc bản ngắn giúp hiểu hơn. Không khẳng định dẫn ngắn chắc vô ích, cũng không đã chứng minh hữu dụng. Chưa được thuyết phục là phán đoán người nói hiện tại; cần hỏi còn thiếu căn cứ gì, không đổi chưa chắc thành luôn phản mọi viết lại.",
        "The next sentence says: I am not yet convinced that the shorter guide improves understanding. The Chinese equivalent retains not yet being certain of improved understanding. It asserts neither inevitable ineffectiveness nor demonstrated benefit. This reports the speaker's current judgment; needed evidence remains a question. Uncertainty cannot become permanent opposition to any rewriting.",
      ],
      [
        "信又说，较短文本或许便于第一次参加者开始讨论，但字数少本身不等于理解深。成员愿意在试行后讨论读者能否用自己的话复述核心疑问，且希望记录不同意见。这些是可考虑的观察方式，不是已经有三周结果，也不是规定所有读者必须接受同一解释；信没有给出效应数字。",
        "Thư còn nói chữ ngắn có thể giúp người lần đầu vào bàn, nhưng ít chữ không bằng hiểu sâu. Thành viên muốn sau thử bàn người đọc có thuật nghi vấn chính bằng lời mình được không, mong ghi ý khác. Đây là cách quan sát có thể xét, không đã có kết quả ba tuần, không buộc mọi người nhận cùng cách hiểu; thư không cho số tác động.",
        "The letter allows that a shorter text may help first-time participants enter discussion, while fewer words alone do not mean deeper understanding. The member would discuss readers' own restatements of central questions after the trial and retain differing views. These are possible observations, not three-week results, a required common interpretation or effect figures.",
      ],
      [
        "来源乙的摘要甲写成：成员已批准永久改短，原版可以舍弃；他证明短文本无效，却同意用三周统一大家的解释。摘要把有条件支持改成无条件决定，把不确信变证明，再把保留不同意见改成统一理解。问题不只是词选得生硬，而是动作、权限与证据状态被改变，顺畅也不能抵销这些变化。",
        "Tóm A trong nguồn B viết: thành viên đã duyệt rút ngắn vĩnh viễn, bỏ bản gốc được; đã chứng minh chữ ngắn vô hiệu nhưng nhận dùng ba tuần thống nhất diễn giải. Nó đổi ủng hộ có điều kiện thành quyết định vô điều kiện, chưa chắc thành chứng minh, giữ khác ý thành thống nhất. Không chỉ từ cứng mà hành động, quyền, trạng thái căn cứ bị đổi; trôi chảy không bù các đổi ấy.",
        "Summary A in Source B declares permanent shortening approved and the original disposable, claiming proof of ineffectiveness plus agreement to unify everyone's interpretations in three weeks. Conditional support becomes an unconditional decision, uncertainty becomes proof, and retained disagreement becomes uniformity. This changes actions, authority and evidence status; fluency cannot compensate.",
      ],
      [
        "摘要乙写成：一位成员有条件支持三周试行，须保留现版可查；对理解增益尚不确信，建议讨论复述与不同意见。它保留了主要边界，不过若读者没看原信，现版可查可能还被误认为已落实。因此可以补明条件是否满足未记、试行是否获准亦未交代，而不为了写短便删掉未知。",
        "Tóm B: một thành viên ủng hộ thử ba tuần có điều kiện, cần bản hiện tại còn tra; chưa chắc tăng hiểu, đề nghị bàn thuật lại và ý khác. Giữ ranh chính, nhưng người không xem thư còn có thể tưởng đã làm bản cũ tra được. Có thể thêm chưa ghi điều kiện đã đáp không, cũng không nêu thử đã duyệt; không bỏ chưa biết chỉ để viết ngắn.",
        "Summary B retains one member's conditional three-week support, current-version access, uncertainty about comprehension gains and proposed restatement/disagreement discussion. It preserves key boundaries, yet newcomers could read access as already arranged. Add that fulfillment and trial approval are unrecorded rather than removing unknowns merely to shorten the account.",
      ],
      [
        "组内有人把两种摘要叫作直译和意译，认为意译只要自然，就能换掉所有条件。标签不能先替文本免责：不同句式可以传同一关系，逐词对应也可能丢失语境。评议要指出哪一处使前提变已做、态度变证明或一人意见变全组许可，不把自然与准确安排成永远不能并存的两端。",
        "Một người gọi hai tóm là dịch sát và dịch ý, cho rằng dịch ý tự nhiên thì đổi hết điều kiện được. Nhãn không miễn trách trước: cú pháp khác có thể truyền cùng quan hệ, bám từng từ vẫn mất cảnh. Phê cần chỉ chỗ biến điều kiện thành đã làm, thái độ thành chứng minh hay ý một người thành phép cả nhóm; không đặt tự nhiên và đúng là hai đầu mãi loại nhau.",
        "Someone labels the summaries literal and free, treating natural free translation as permission to replace every condition. Labels do not excuse changes: different syntax can preserve a relation, and wordwise matching can still lose context. Identify where a prerequisite became an action, a stance became proof or one opinion became group authority. Naturalness and accuracy need not be permanently opposed.",
      ],
      [
        "给新成员介绍时，可先用通俗中文说明谁支持什么、在何种条件下、对哪项结果未确信，再把关键英文放在旁注以便核对。需要解释试行为何仍有价值，也要说结果尚未报告。斟酌词语是为了传递细分关系，不是把含蓄改成一律同意，或把语气坚定当成掌握了说话者未提供的信息。",
        "Khi giới thiệu người mới, trước dùng Trung thường nói ai ủng hộ gì, điều kiện gì, kết quả nào chưa chắc; thêm Anh then chốt bên để kiểm. Giải thích thử vẫn có giá trị gì đồng thời kết quả chưa báo. Cân nhắc từ để chuyển quan hệ tinh, không đổi kín ý thành luôn đồng ý hay lấy giọng chắc thành biết tin người nói không cho.",
        "Brief newcomers in plain Chinese: who supports what, under which condition, and which result remains uncertain. Place key English wording in a side note for comparison. Explain the possible value of a trial while keeping results unreported. Word choice serves precise relations, not universal assent from indirectness or certainty about information the speaker never gave.",
      ],
      [
        "一个待议流程是先核现版可查安排，再向团队确认试行范围和记录方式，之后才按选定问题观察。所述先后只是建议，不报告任何步骤已经完成。成员的信提供立场和条件，却没有自称替全组签发决定；转述者也不应因为写成会议口吻，就给它增加来源没有的审批权限。",
        "Quy trình còn bàn: kiểm cách giữ bản hiện tại tra, hỏi đội phạm vi và cách ghi thử rồi quan sát câu chọn. Thứ tự là đề nghị, không bước nào đã báo xong. Thư cho lập trường và điều kiện, không tự nhận quyết định thay nhóm; người chuyển không vì viết giọng họp mà thêm quyền duyệt nguồn không có.",
        "A possible sequence checks current-version access, confirms trial scope and recording with the team, then observes selected questions. It is proposed, not completed. The letter supplies stance and conditions without claiming to issue a decision for everyone. Turning it into meeting-style prose cannot add approval authority absent from the source.",
      ],
      [
        "评读可以保留摘要乙的优势，并修好最后一点歧义，而无需宣称只有一种句法正确。让试读者分别说出支持的期限、条件是否落实及不确信指向什么，再核对两语版本有无同样边界。这个检验尚未做，译文质量不能靠听起来像专家来认证；可接受的表达应让读者继续追问，也让原意见仍可辨认。",
        "Phê đọc có thể giữ ưu điểm tóm B và sửa mơ hồ cuối, không tuyên bố chỉ một cú pháp đúng. Nhờ thử đọc nói hạn ủng hộ, điều kiện đã làm chưa, chưa chắc chỉ gì, rồi kiểm hai ngữ có ranh giống không. Kiểm chưa làm; dịch hay không không chứng bằng nghe như chuyên gia. Lời chấp nhận được cho người đọc hỏi tiếp, lời gốc còn nhận ra.",
        "Retain Summary B's strengths and repair its remaining ambiguity without insisting on one correct syntax. Trial readers could identify support duration, condition fulfillment and uncertainty's object, then compare boundaries across languages. This check is unperformed. Expert-sounding delivery does not certify translation; acceptable wording allows further questions while preserving the recognizable opinion.",
      ],
    ],
    explanation: [
      "Chuyển ý kiến Anh–Trung có nghĩa Trung sẵn, giữ ủng hộ ba tuần có điều kiện khác quyết định toàn nhóm. 尚未确信 không là chứng minh vô ích. Dùng 以…为前提 và 尚待…方可… để giữ ranh điều cần làm với đã làm; tóm tự nhiên nhưng không đổi người nói, hạn, mức chắc hoặc khác ý.",
      "Mediate an English/Chinese opinion with supplied meaning, distinguishing conditional three-week support from a group decision. 尚未确信 is not proof of ineffectiveness. Use 以…为前提 and 尚待…方可… to preserve prerequisites versus completed acts. Natural summaries must retain attribution, duration, certainty and disagreement.",
      "依已给意思转述英中文意见，分有条件三周支持与全组决定；尚未确信不等于证明无效。以……为前提、尚待……方可……保留必要与已做边界，通顺摘要不改归属、期限、确定性或不同意见。",
    ],
    objectives: [
      [
        "Ghép provided với điều kiện còn tra bản hiện tại, not yet convinced với chưa tin chắc; không thêm triển khai hay tác động đã chứng minh.",
        "Map provided to current-version access and not yet convinced to present uncertainty, without completed implementation or demonstrated effects.",
        "将provided对应现版可查条件，not yet convinced对应当前未确信，不增落实或已证效果。",
      ],
      [
        "So hai tóm bằng hạn, quyền, phủ định và ý khác; giữ ưu điểm tóm B rồi sửa mơ hồ còn lại.",
        "Compare summaries through duration, authority, negation and disagreement; retain B's strengths and repair its remaining ambiguity.",
        "按期限权限否定及异议对比摘要，保留乙优点并修余歧义。",
      ],
      [
        "Viết bản cho người mới và dẫn nhóm kiểm hai ngôn ngữ, giữ kiểm mới là đề nghị và không áp một cú pháp duy nhất.",
        "Write a newcomer version and facilitate a bilingual check, keeping it proposed without requiring one syntax.",
        "作新人版并主持两语核对，保留属建议不定唯一句法。",
      ],
    ],
    points: [
      {
        title: [
          "Giữ điều kiện bằng 以…为前提",
          "Retaining conditions with 以…为前提",
          "用以……为前提保留条件",
        ],
        explanation: [
          "以…为前提 lấy một điều làm điều kiện trước của việc nói tới. Trong ý kiến này, bản hiện tại còn tra là điều kiện hỗ trợ thử, không tự báo đã giữ bản hay cả nhóm chấp thuận. Cần rõ chủ thể hỗ trợ và đối tượng ba tuần; khi chuyển lời, không bỏ điều kiện cho câu ngắn hoặc biến nó thành cam kết người khác.",
          "以…为前提 makes a condition a prerequisite for the action under discussion. Here continued access conditions support for a trial; it does not report that access is arranged or the group approves. Name the supporter and three-week scope rather than shortening away the condition or making it another person's promise.",
          "以……为前提把一项条件放在所述行动之前。此处现版可查是支持试行的条件，不报告保留已落实或全组已准。明说支持者及三周期限，不为缩短而删条件或改成别人的承诺。",
        ],
        examples: [
          [
            "他的支持以现有版本仍可查阅为前提。",
            "Tā de zhīchí yǐ xiànyǒu bǎnběn réng kě cháyuè wéi qiántí.",
            "Sự ủng hộ của anh ấy lấy bản hiện tại còn tra làm điều kiện.",
            "His support is conditional on the current version remaining accessible.",
          ],
          [
            "试行以保留不同意见的记录空间为前提，是待议建议。",
            "Shìxíng yǐ bǎoliú bù tóng yìjiàn de jìlù kōngjiān wéi qiántí, shì dài yì jiànyì.",
            "Đề nghị còn bàn là thử với điều kiện giữ chỗ ghi ý khác.",
            "A trial conditional on recording differing views is a proposal for discussion.",
          ],
        ],
      },
      {
        title: [
          "Còn chờ trước khi có thể: 尚待…方可…",
          "Pending before action: 尚待…方可…",
          "尚待……方可……",
        ],
        explanation: [
          "尚待…方可… diễn đạt việc còn phải có trước khi bước sau có thể làm; hơi viết, khi nói có thể đổi còn cần…rồi mới…. Dùng ở quy trình đề nghị, không gán quy tắc mới cho nhóm hay nói mọi điều kiện khác đủ. Chưa xác nhận khác bị bác vĩnh viễn; cần giữ trạng thái chưa làm và câu hỏi còn mở.",
          "尚待…方可… states something still needed before a later step may proceed; in speech, use a plainer still need…then…. Apply it to the proposed sequence without inventing a group rule or all other conditions satisfied. Unconfirmed is not permanently rejected; retain pending status and open questions.",
          "尚待……方可……表示后续行动之前仍须完成某事，较书面，口头可改还需要……再……。用于所提流程，不增加组内规章或宣布其他条件都足够；未确认不等于永久拒绝，保留待做与开放问题。",
        ],
        examples: [
          [
            "尚待核对现版可查安排，方可按所提流程继续讨论。",
            "Shàng dài héduì xiànbǎn kě chá ānpái, fāng kě àn suǒ tí liúchéng jìxù tǎolùn.",
            "Theo quy trình đề nghị, còn cần kiểm bản hiện tại tra được rồi mới bàn tiếp.",
            "In the proposed sequence, access arrangements still need checking before discussion proceeds.",
          ],
          [
            "理解增益尚待检验，方可作相应证据判断。",
            "Lǐjiě zēngyì shàng dài jiǎnyàn, fāng kě zuò xiāngyìng zhèngjù pànduàn.",
            "Còn cần kiểm tăng hiểu rồi mới đưa phán đoán căn cứ tương ứng.",
            "Comprehension gains still need testing before a corresponding evidence judgment.",
          ],
        ],
      },
    ],
    vocabulary: [
      [
        "跨语",
        "kuàyǔ",
        "qua hai ngôn ngữ",
        "across languages",
        "在两种语言之间",
      ],
      ["原信", "yuánxìn", "thư gốc", "original letter", "原来的信"],
      [
        "关键句",
        "guānjiànjù",
        "câu then chốt",
        "key sentence",
        "表达重要关系的句子",
      ],
      [
        "前提",
        "qiántí",
        "điều kiện trước",
        "prerequisite",
        "某判断或行动所需条件",
      ],
      ["期限", "qīxiàn", "hạn thời gian", "time limit", "规定的时间范围"],
      ["确信", "quèxìn", "tin chắc", "be convinced", "肯定相信"],
      ["增益", "zēngyì", "phần tăng có ích", "gain", "增加的益处"],
      [
        "歧义",
        "qíyì",
        "khả năng hiểu nhiều nghĩa",
        "ambiguity",
        "可有不同理解",
      ],
      [
        "直译",
        "zhíyì",
        "dịch gần hình thức lời nguồn",
        "literal translation",
        "较贴原表达形式的翻译",
      ],
      [
        "意译",
        "yìyì",
        "dịch theo ý không bám từng hình thức",
        "sense-based translation",
        "依意思调整表达的翻译",
      ],
      ["逐词", "zhúcí", "theo từng từ", "word by word", "一个词一个词地"],
      ["抵销", "dǐxiāo", "bù trừ hay xóa tác động", "offset", "使某影响相抵"],
      [
        "免责",
        "miǎnzé",
        "miễn trách trong lời đánh giá này",
        "excuse responsibility in this critique",
        "此处指不再追究表达变化",
      ],
      [
        "斟酌",
        "zhēnzhuó",
        "cân nhắc từ hoặc cách nói",
        "weigh wording",
        "反复考虑选择",
      ],
      [
        "断言",
        "duànyán",
        "khẳng định rất chắc",
        "assert firmly",
        "十分肯定地说",
      ],
      [
        "旁注",
        "pángzhù",
        "ghi bên cạnh để đối chiếu",
        "side note",
        "旁边补充的说明",
      ],
      [
        "权限",
        "quánxiàn",
        "phạm vi quyền ra quyết định",
        "decision authority",
        "可作决定的范围",
      ],
      ["舍弃", "shěqì", "bỏ không giữ", "give up or discard", "放弃不再保留"],
    ],
    questions: [
      [
        "原信支持的对象及前提是什么？",
        [
          "永久替换且原版任意舍弃",
          "已批准的全组安排，条件都落实",
          "三周试行，现有版本仍可查阅",
        ],
        2,
        "支持有条件且期限三周，条件落实和全组审批未记。",
      ],
      [
        "not yet convinced在这里支持哪种中文？",
        [
          "当前尚未确信理解增益，不断言必然无效",
          "已证明短导读对所有人无效",
          "从来反对全部改写且不愿讨论",
        ],
        0,
        "未被说服是当前判断，不等于反向因果证明或永久反对。",
      ],
      [
        "原信关于复述和不同意见说了什么？",
        [
          "已取得三周结果并统一每人答案",
          "愿讨论这些观察，未报告结果或要求同一解释",
          "宣布解释必须永久相同，且给出效应数字",
        ],
        1,
        "可考虑观察方式，不是已做测验或全组统一要求。",
      ],
      [
        "摘要甲怎样越界？",
        [
          "保留了所有条件及明确待核",
          "仅仅更短，任何省略都不影响关系",
          "条件支持变决定，未确信变证明，异议变统一",
        ],
        2,
        "动作、权限与证据状态变了，顺口不抵销这些改变。",
      ],
      [
        "摘要乙还能怎样修订？",
        [
          "保留主要边界，补条件满足及试行获准未记",
          "宣布所有条件已满足且正式替换立即生效",
          "因为不是逐词对应就必须整份删掉",
        ],
        0,
        "乙有优势仍可补未知；不要求唯一句法或把自然/准确对立。",
      ],
      [
        "所提先后流程处于什么状态？",
        [
          "全组新规及三步已完成的报告",
          "核现版、确认范围后观察的待议方案",
          "一人信已替团队签发永久审批",
        ],
        1,
        "流程是建议，信未自称审批权限，步骤完成也未报告。",
      ],
    ],
    typing: [
      "按词块重组，以“他的”开头：为前提／以现版可查／他的支持。",
      "他的支持以现版可查为前提。",
      "条件支持不改成现版保留已落实或全组已经获准。",
    ],
    pronunciation: [
      [
        "舍弃；宿舍",
        "shěqì; sùshè",
        "舍弃 dùng shě thanh ba; 宿舍 dùng shè thanh bốn trong từ nơi ở. Theo cả từ và nghĩa, không cho một chữ chỉ một âm. Đọc phần điều kiện thành cụm riêng, giữ bản cũ chưa được phép bỏ; giọng kết câu không tạo quyền quyết định nguồn chưa nói.",
        "舍弃 uses shě, third tone, while 宿舍 uses shè, fourth tone, for accommodation. Identify the whole word and meaning rather than assigning one sound to a character. Group the condition distinctly and preserve unapproved disposal; final intonation creates no authority absent from the source.",
        "舍弃读shěqì，宿舍的舍读shè，按整词和词义辨，不给同字定唯一音。条件成组读清，保留旧版不可直接舍弃的边界，落句语气不增加原信未有的权限。",
      ],
      [
        "尚未确信；有条件支持",
        "shàng wèi quèxìn; yǒu tiáojiàn zhīchí",
        "Đọc 尚未确信 đủ để nghe là hiện chưa chắc, không nuốt 尚未 hoặc nhấn thành chắc vô ích. Ngắt trước điều kiện của hỗ trợ, nêu người nói khi đổi giọng. Có thể đọc cả câu rồi thuật bằng Trung thường; đúng ngữ điệu không tự chứng minh bản dịch đã thử đọc tốt.",
        "Make 尚未确信 audibly current uncertainty, without swallowing 尚未 or implying certain uselessness. Pause before the support condition and name speakers at transitions. Read the full clause then restate in plain Chinese; good intonation does not establish a successful translation trial.",
        "尚未确信要读清当前未定，不吞尚未或强调成必然无效。支持的条件前停顿，切换声音明主体；先整句再通俗转述，语调正确不等于译文试读已成功。",
      ],
    ],
    writing: {
      prompt: [
        "Viết 350–700 chữ Hán đánh giá hai tóm, giữ ưu điểm B và sửa phần chưa rõ. Tạo tóm cho người mới có lời Anh then chốt hoặc nghĩa Trung kèm, giữ chủ thể, ba tuần, điều kiện và chưa chắc. Dùng cấu trúc điều kiện hợp chỗ, đề nghị kiểm hai ngôn ngữ chưa làm, không thêm duyệt hay kết quả.",
        "Write 350–700 Han characters comparing summaries, retaining B's strengths and repairing uncertainty. Produce a newcomer summary with key English wording or its supplied Chinese meaning, preserving speaker, three weeks, conditions and uncertainty. Use conditional structures appropriately and propose an unperformed bilingual check without invented approval or outcomes.",
        "用350—700个汉字评两摘要，保留乙优点并修未清处。作新人摘要，附关键英文或已给中文意思，保留主体三周条件及未确信。合处用条件结构，提未做两语核对，不增审批或结果。",
      ],
      model:
        "两种摘要不能只按直译或意译标签排好坏，应核查保留了哪些关系。原信是一位成员的意见，支持三周试行，以现有版本仍可查阅为前提；条件是否落实和试行是否获准都未记，不能译成永久替换已批准。尚未确信较短导读增进理解，是当前未被说服，不是证明必然无效，更不是从来拒绝所有改写。原信愿讨论读者用自己的话复述核心疑问，并记录不同意见，这属观察方向，没有三周成绩或统一解释要求。摘要甲把条件、否定与归属同时换掉，即使顺口也应修正。摘要乙保留主要边界，有条件支持与尚不确信的写法可用，但仍宜补条件落实未记，避免新人把现版可查看成已安排。给新人可概括：一位成员愿在现版仍可查的条件下支持三周试行，对理解增益还不确信；他建议讨论复述和异议，尚无实施或测验结果。关键英文可放旁注供核对，不要求先会英语。尚待核对现版安排，方可按所提流程确认范围并观察，这是建议先后，不是新增组规。我会让试读者说期限、前提和未确信的对象，再比两语边界。该检验尚未做，不宣布只有一个句法正确或已经认证质量。",
      rubric: [
        [
          "Giữ người nói, ba tuần và điều kiện với trạng thái chưa ghi, không thêm quyền cả nhóm.",
          "Retain speaker, three weeks and condition fulfillment unrecorded, without group authority.",
          "保留主体三周条件及落实未记，不增全组权限。",
        ],
        [
          "Phủ định chưa chắc khác chứng minh vô ích; giữ đề nghị thuật lại/ý khác chưa kết quả.",
          "Distinguish uncertainty from proof of ineffectiveness and retain proposed restatement/disagreement without results.",
          "分未确信与证明无效，保留复述异议建议而无结果。",
        ],
        [
          "Giữ ưu điểm B, sửa phần mơ hồ không ép một cú pháp; tóm hợp người mới.",
          "Retain B's strengths and repair ambiguity without one required syntax; orient the summary to newcomers.",
          "保留乙优势修歧义，不定唯一句法，摘要合新人。",
        ],
        [
          "Kế hoạch và kiểm hai ngôn ngữ chỉ đề nghị, không báo duyệt/thực hiện/chứng nhận.",
          "Mark sequence and bilingual checks proposed rather than approved, performed or certified.",
          "流程两语核对属建议，不虚报批准实施认证。",
        ],
      ],
    },
    speaking: {
      prompt: [
        "Chuẩn bị 350–700 chữ Hán làm người dẫn nhóm song ngữ. Giải thích hai câu gốc bằng nghĩa Trung đã có, so hai tóm rồi hỏi người nghe điều kiện và phạm vi chưa chắc. Ghi bước đề nghị, ngắt giữa các giọng; không đổi phản hồi thành thẩm quyền hoặc kết quả đã xong.",
        "Prepare 350–700 Han characters facilitating a bilingual group. Explain the key clauses through supplied Chinese meaning, compare summaries and ask listeners about conditions and uncertainty scope. Label proposals and pause between voices without turning feedback into authority or completed outcomes.",
        "准备350—700个汉字主持双语组，以所给中文说明两句，比较摘要并问条件和未确信范围。明建议步骤，声音切换停顿，不把意见变权限或已得结果。",
      ],
      model:
        "今天我们先保留关系，再选自然句式。来源甲是虚构英文意见信，关键句已经配中文，不需要大家先精通英语。第一句说可以支持三周试行，provided引出前提，现版仍可查阅；这是有条件支持，不是永久改短，也没有报告条件落实。第二句的not yet convinced可说尚未确信短导读增进理解，不可换成证明它必然无效。请先听清尚未，再问他缺哪种依据，不给他安一个永久反对者身份。成员还愿讨论读者能否用自己的话复述核心疑问并保留异议，这未成为统一答案要求或三周结果。来源乙甲摘要顺口，却把支持变审批、态度变证明、不同意见变统一；乙摘要保住主要关系，还应补条件是否满足和试行获准未记。我建议给新人先讲谁支持什么、期限与前提，再把关键英文放旁注，既可自然也需准确。现在请你分别说支持的对象、未确信的结果和哪项仍未知。若按所提流程，尚待核现版安排，方可继续确认范围与记录方式；这是待议方案，不是信给全组签发的新规。最后可让听者复述再对照两语，结果还没有，不能靠专家口吻认定质量已经认证。",
      rubric: [
        [
          "Dùng nghĩa Trung có sẵn đưa câu gốc vào, không đòi trước giỏi Anh; nêu giả định.",
          "Use supplied Chinese meanings to introduce clauses without prior English mastery; mark fiction.",
          "以中文意思引入原句，不预设精通英语，标虚构。",
        ],
        [
          "Ngắt trước điều kiện và đọc rõ 尚未确信; giữ người nói khi chuyển tóm.",
          "Pause before conditions and articulate 尚未确信, preserving attribution through summary transitions.",
          "条件前停顿，尚未确信读清，切换摘要保留主体。",
        ],
        [
          "So ưu điểm và lỗi tóm, không biến tự nhiên/đúng thành luôn loại nhau.",
          "Compare strengths and errors without permanent naturalness/accuracy opposition.",
          "比优势错误，不把自然准确永久对立。",
        ],
        [
          "Mời người nghe đáp điều kiện/chưa biết, giữ kiểm chỉ đề nghị và chưa kết quả.",
          "Invite conditions/unknowns and keep checks proposed with results unreported.",
          "邀回应条件未知，核对属建议无结果。",
        ],
      ],
    },
    review: [
      [
        "Không nhìn bài, nói ba tuần, điều kiện, phủ định và người nói bằng hai câu thường. Phân biệt chưa chắc với chắc vô ích; nêu điều chưa ghi về thực hiện.",
        "Without the text, state three weeks, conditions, negation and attribution in two plain sentences. Distinguish uncertainty from certain uselessness and name unrecorded implementation.",
        "不看文两通俗句说三周条件否定主体，分未确信与必无效，列落实未记。",
      ],
      [
        "Chọn một câu có điều kiện trong ngôn ngữ bạn biết rồi diễn Trung theo hai cách. So chủ thể, mức chắc, trạng thái và người đọc; không để nhãn dịch sát/dịch ý miễn kiểm tra.",
        "Choose a conditional sentence in a known language and render it in two Chinese forms. Compare speaker, certainty, status and reader; translation labels cannot excuse checks.",
        "选熟悉语言条件句作两种中文，核主体确定性状态读者，不以直意译标签免核。",
      ],
    ],
    sources: [
      {
        title: "Zdic lexical reference: 断言",
        url: "https://www.zdic.net/hans/断言",
      },
      {
        title: "Zdic lexical reference: 舍弃",
        url: "https://www.zdic.net/hans/舍弃",
      },
      {
        title: "Zdic lexical reference: 宿舍",
        url: "https://www.zdic.net/hans/宿舍",
      },
    ],
  },
  {
    title: [
      "Làm rõ khái niệm và các tầng đồng thuận trong họp",
      "Clarifying terms and levels of agreement",
      "会议中的概念澄清与同意层次",
    ],
    paragraphs: [
      [
        "来源甲、乙是虚构读书社月刊的更正会议与会后草稿。前一期把两篇短文的作者署名对调，成员讨论如何告知读者、保留原稿以及界定谁能查看核对材料。练习并不把所有人排成开放派与保守派，而是追踪同一词在不同发言中的所指，分清议题、责任与待议范围。",
        "Nguồn A và B là họp đính chính cùng bản sau họp của nguyệt san hội đọc giả định. Kỳ trước đảo tên tác giả hai bài ngắn; nhóm bàn báo độc giả, giữ bản gốc và xác định ai xem tư liệu kiểm. Không chia mọi người thành phe mở và bảo thủ, mà theo cùng từ chỉ khác trong từng lời, tách vấn đề, trách nhiệm, phạm vi còn bàn.",
        "Sources A and B are fictional minutes and a later draft concerning a reading society's monthly newsletter. The previous issue swapped two short pieces' author credits. Members discuss informing readers, retaining drafts and defining access to checking material. Track differing references within shared terms, separating issues, responsibilities and pending scope rather than sorting everyone into open and conservative camps.",
      ],
      [
        "来源甲记姜说：我们需要可追溯。我所谓可追溯，是能核原稿、修订时间和更正理由，并非把所有往来公开给每位读者。原稿与更正稿应留在核对记录里，谁可查仍要明说。姜的定义把保存、核验与访问范围分开；不能只摘需要可追溯，就代他说赞成原件全部上网。",
        "Nguồn A: Khương nói cần truy lại được. Tôi gọi truy lại là kiểm bản gốc, giờ sửa, lý do đính chính, không phải mở mọi trao đổi cho từng độc giả. Nên giữ bản gốc và sửa trong hồ sơ kiểm, ai xem vẫn cần rõ. Định nghĩa tách giữ, xác minh, phạm vi truy cập; không chỉ trích cần truy lại rồi nói thay anh tán thành đưa hết bản lên mạng.",
        "Jiang says traceability means checking originals, revision times and correction reasons, not showing every exchange to every reader. Originals and corrections should remain in the checking record, with access explicitly defined. His definition separates preservation, verification and audience. Extracting need traceability does not authorize attributing support for posting every original online.",
      ],
      [
        "韩接着说：我说透明，是让读者知道哪一项署名改了、为什么改，并能找到更正说明。我没有要求每个人看到未发表来信，也没有反对留原稿。若说明只写内部已处理，读者仍不知道该怎样引用。她提出的是对外说明内容的可辨认性，不是反对保存或赞成不分范围地公开。",
        "Hàn nói minh bạch là để độc giả biết tên nào đổi, vì sao, tìm được giải thích. Tôi không đòi ai cũng xem thư chưa xuất bản, cũng không phản giữ bản gốc. Nếu chỉ ghi nội bộ xử rồi, họ vẫn không biết trích thế nào. Hàn nêu nhận diện được nội dung giải thích bên ngoài, không phản giữ hay ủng hộ mở không ranh.",
        "Han defines transparency as readers knowing which credit changed, why, and where to find the correction. She asks neither for unpublished letters to be seen by everyone nor for originals to be discarded. Internal handling completed would leave readers unsure how to cite. Her focus is identifiable public explanation, not opposition to preservation or unrestricted disclosure.",
      ],
      [
        "陆担心两版并列会让新读者继续引用旧署名，提议首页先突出更正说明，再告诉读者旧稿如何标示。他说愿意请几位读者试辨，但没有保证零误读，也未提出销毁旧稿。担心混淆是一个需要回应的问题，不宜把问如何标旧版缩成反对一切留档，或直接把担心写成已经发生的普遍误引。",
        "Lục lo hai bản cạnh làm người mới còn dẫn tên cũ, đề nghị trang đầu làm nổi giải thích sửa, rồi cho biết bản cũ gắn nhãn thế nào. Lục sẵn lòng nhờ vài người thử phân biệt, không bảo đảm hết hiểu sai, không đề nghị hủy bản cũ. Lo nhầm cần đáp, không rút hỏi cách nhãn bản cũ thành phản mọi lưu hồ sơ, hay biến lo thành đã nhầm khắp.",
        "Lu worries that side-by-side versions could encourage new readers to cite old credits. He proposes highlighting the correction on the front page and explaining labels on older drafts, and is willing to ask a few readers to distinguish versions. He guarantees no zero-confusion outcome and proposes no destruction. A concern is neither opposition to all archiving nor evidence of widespread misquotation.",
      ],
      [
        "主持人孟回应：退一步说，即使先做简短更正摘要，也不能把核对记录当作已经不需要。可追溯与对外说明可以分别设计，全部原件公开仍须另议。这个退一步是在暂按摘要先行的设想考察条件，不是他已退让并批准公开。会议没有列投票数，也没有记一次最终发布决定。",
        "Người dẫn Mạnh đáp: lùi một bước mà nói, ngay nếu làm tóm đính chính ngắn trước, vẫn không xem hồ sơ kiểm là hết cần. Có thể thiết kế truy lại và giải thích ngoài riêng; mở mọi bản gốc vẫn bàn khác. Lùi ở đây tạm xét điều kiện của giả định tóm đi trước, không phải đã nhượng bộ duyệt mở. Không ghi phiếu hay quyết định công bố cuối.",
        "Facilitator Meng considers a provisional concession: even producing a short correction first would not remove the need for checking records. Traceability and public explanation can be designed separately, while releasing every original needs another discussion. 退一步 explores conditions under a temporary assumption; it is not granted disclosure approval. Votes and a final publication decision are absent.",
      ],
      [
        "姜愿意在周五十六时前整理更正条目供组内核对，韩愿写对外摘要草案，陆愿询问试辨方式。三人说明这些分工不等于同意原件全部公开；谁有核对权限、摘要什么时候发布和试读怎样记录仍未定。周五十六时是姜所说的条目目标，不是全部材料上线时刻，也不是已完成的交付。",
        "Khương sẵn lòng trước 16 giờ thứ Sáu soạn mục sửa để nhóm kiểm; Hàn viết nháp tóm ngoài, Lục hỏi cách thử phân. Ba người nói phân công không nghĩa nhận mở hết bản; ai có quyền kiểm, tóm công bố lúc nào, ghi thử ra sao chưa chốt. 16 giờ thứ Sáu là đích Khương nêu cho mục, không giờ mọi tư liệu lên mạng, không giao đã xong.",
        "Jiang offers to prepare correction entries for internal checking by sixteen hundred Friday; Han offers an external-summary draft and Lu inquiries about trial distinction. They separate those roles from consent to release all originals. Checking access, publication timing and trial records remain unsettled. Friday's time is Jiang's target for entries, not full online release or completed delivery.",
      ],
      [
        "来源乙的会后草稿说：全员通过全部原件公开，韩反对留档，陆保证读者不再误解，周五已经上线。草稿把三种问题压进公开一个标签，且把承担部分工作变成整体批准、未来目标变成过去完成。它抓住需要更正这一共同方向，却删去各人界定、担心与尚未解决的程序。",
        "Nháp sau họp nguồn B nói toàn nhóm thông qua mở mọi bản gốc, Hàn phản lưu, Lục bảo đảm không hiểu sai, thứ Sáu đã lên mạng. Nó nén ba vấn đề vào nhãn mở, biến nhận phần việc thành duyệt toàn, đích tương lai thành xong quá khứ. Giữ được hướng chung cần đính chính, nhưng bỏ định nghĩa, lo và thủ tục chưa giải.",
        "Source B claims unanimous approval to release all originals, Han's opposition to records, Lu's guaranteed elimination of confusion and publication already completed Friday. It compresses three issues into public, converts partial work into overall approval and a future target into past completion. It retains the common correction direction while dropping definitions, concerns and unresolved procedures.",
      ],
      [
        "修订会议记录可按三栏整理：已说明的概念、愿承担的动作、仍待确认的决定。共同需要更正，不等于每一方案都已一致；愿写摘要也不等于接受任何发布日期。把不同层次分别标出，既能承认形成了一些推进路径，也能保留未定，而不把分歧写成毫无合作或强行宣告全部解决。",
        "Có thể sửa biên bản theo ba cột: khái niệm đã giải thích, hành động muốn nhận, quyết định còn xác nhận. Chung cần sửa không là đã nhất trí từng phương án, muốn viết tóm không là nhận mọi ngày công bố. Tách tầng để vừa nhận đã có đường tiến, vừa giữ chưa chốt, không viết bất đồng là không hợp tác hoặc ép báo mọi việc xong.",
        "Revise minutes in three columns: concepts clarified, actions offered and decisions still pending. A shared need for correction is not agreement on every arrangement; offering a summary is not accepting any release date. Distinguishing levels recognizes paths forward while preserving uncertainty, without presenting disagreement as no cooperation or declaring everything solved.",
      ],
      [
        "给新成员的口头回顾宜先讲署名错置这一事件，再说明各人用词的范围及分工，最后问哪项还须确认。引用所谓时要跟随说话者自己的界定，不能用轻蔑语气把定义变成讽刺。读出周五十六时后，可立即补条目整理目标，避免听者把唯一时间误配到整个发布流程。",
        "Ôn miệng cho người mới nên kể việc đảo tên trước, rồi phạm vi từ mỗi người, phân công, cuối hỏi việc còn xác nhận. Khi dẫn 所谓, theo định nghĩa người nói, không dùng giọng khinh biến nó thành mỉa. Sau đọc 16 giờ thứ Sáu, thêm ngay đích soạn mục, tránh người nghe gắn thời gian duy nhất vào toàn quy trình công bố.",
        "For newcomers, first state the swapped-credit event, then speakers' definitions and roles, then pending decisions. Follow a speaker's own definition after 所谓 rather than using contemptuous tone to turn clarification into ridicule. Immediately label Friday sixteen hundred as the entry-preparation target, preventing the sole stated time from becoming the entire release schedule.",
      ],
      [
        "下一步可以把三栏送回发言者核对，再围绕访问范围、摘要发布日期和试读记录分别提问。这个回看程序是建议，未报告已获所有人签认，更正条目或摘要也未附成品。准确回顾不是只写一致或不一致，而是让谁同意到哪里、愿做什么以及何处仍开放，都能被后来加入的人继续核验。",
        "Bước tiếp có thể gửi ba cột lại người nói kiểm, hỏi riêng phạm vi truy cập, ngày tóm ra, ghi thử. Đây là đề nghị xem lại, không báo mọi người ký nhận; mục sửa/tóm cũng không kèm bản xong. Ôn chính xác không chỉ viết nhất trí hoặc không, mà cho ai nhận tới đâu, muốn làm gì, chỗ còn mở để người vào sau kiểm tiếp.",
        "Send the three columns back to speakers for checking, with separate questions on access, summary timing and trial records. This review is proposed, not signed off by everyone; finished entries and summaries are not attached. Accurate reporting goes beyond agreement/disagreement labels so later participants can verify who agreed how far, offered what, and left which matters open.",
      ],
    ],
    explanation: [
      "Tách cần sửa tên, giữ hồ sơ, giải thích ngoài và quyền xem thay vì dồn thành mở/không mở. Dùng 所谓…是指…并非… theo định nghĩa người nói, 退一步说… để xét một giả định chứ không tự cấp phép. Ghi ba cột khái niệm, hành động nhận và quyết định chờ; hạn 16 giờ thứ Sáu chỉ là mục sửa của Khương.",
      "Separate correcting credits, keeping records, public explanation and access rather than collapsing them into public/not public. Use 所谓…是指…并非… for attributed definitions and 退一步说… for a provisional assumption rather than permission. Record concepts, offered actions and pending decisions separately; Friday sixteen hundred applies only to Jiang's entry target.",
      "分更正署名、留档、对外说明及权限，不压成公开/不公开。所谓……是指……并非……按说话者定义，退一步说……暂设条件不自批准。三栏分概念、愿做与待决，周五十六时只属姜的条目目标。",
    ],
    objectives: [
      [
        "Nêu mỗi người hiểu truy lại, minh bạch và nhãn bản cũ khác gì; không chia hai phe cố định.",
        "Explain traceability, transparency and old-version labeling in each speaker's terms without fixed camps.",
        "依各人说法说明可追溯、透明及旧版标示，不分固定两派。",
      ],
      [
        "Phân biệt hướng chung, nhận phần việc, quyết định chờ và mục tiêu chưa xong; sửa nháp ép nhất trí.",
        "Separate shared direction, offered work, pending decisions and unfinished targets; repair imposed unanimity.",
        "分共同方向、承担工作、待决及未完成目标，修强加一致草稿。",
      ],
      [
        "Viết biên bản ba cột và dẫn ôn cho người mới, hỏi lại phạm vi thay vì báo đã ký nhận/phát hành.",
        "Write a three-column record and brief newcomers, checking scope instead of reporting sign-off or release.",
        "作三栏记录并新人回顾，核范围不报告签认发布。",
      ],
    ],
    points: [
      {
        title: [
          "Định nghĩa theo người nói: 所谓…是指…并非…",
          "Attributed definitions: 所谓…是指…并非…",
          "所谓……是指……并非……",
        ],
        explanation: [
          "所谓 có thể dẫn cái đang được gọi hay nói tới; trong cuộc họp này gắn với định nghĩa của chính người nói, không tự là mỉa. 是指 nêu nghĩa được chọn, 并非 loại cách hiểu gây nhầm. Khi thuật, giữ ai dùng và ở cuộc họp nào; không lấy một định nghĩa địa phương thành nghĩa duy nhất cho mọi nơi.",
          "所谓 introduces what is called or discussed; here it accompanies a speaker's own definition rather than automatic irony. 是指 names the intended meaning and 并非 excludes confusion. Preserve speaker and meeting scope when reporting rather than making a local definition the sole universal meaning.",
          "所谓引出所称或所谈，此处配说话者自己的界定，并非自动讽刺。是指说明选定意思，并非排除混淆。转述保留谁在此次会议使用，不把局部定义说成所有语境唯一意义。",
        ],
        examples: [
          [
            "姜所谓可追溯，是指能核原稿，并非全部原件公开。",
            "Jiāng suǒwèi kě zhuīsù, shì zhǐ néng hé yuángǎo, bìng fēi quánbù yuánjiàn gōngkāi.",
            "Khương gọi truy lại là kiểm được bản gốc, không phải mở mọi nguyên bản.",
            "Jiang's traceability means checking originals, not publishing every original.",
          ],
          [
            "韩所谓透明，是指更正说明可辨，并非反对留档。",
            "Hán suǒwèi tòumíng, shì zhǐ gēngzhèng shuōmíng kě biàn, bìng fēi fǎnduì liúdàng.",
            "Hàn gọi minh bạch là giải thích sửa nhận ra được, không phản giữ hồ sơ.",
            "Han's transparency means an identifiable correction, not opposition to records.",
          ],
        ],
      },
      {
        title: [
          "Xét giả định bằng 退一步说…",
          "Provisional reasoning with 退一步说…",
          "用退一步说……暂设",
        ],
        explanation: [
          "退一步说 thường tạm nhận một góc hay giả định để xem hệ quả, không nhất thiết là nhượng quyền thật hoặc đổi toàn lập trường. Mạnh xét tóm ngắn đi trước mà vẫn cần hồ sơ, các vấn đề khác còn bàn. Thuật cần giữ 即使 nếu có và trạng thái tạm xét, không viết thành người dẫn đã cấp phép hoặc công bố quyết định.",
          "退一步说 can provisionally accept a perspective or assumption to examine consequences without an actual grant or wholesale stance change. Meng considers a short summary first while retaining records and other questions. Preserve 即使 and provisional status rather than reporting facilitator approval or a published decision.",
          "退一步说可暂接一角度或假定而考察后果，不必是真实让权或全盘改立场。孟暂设摘要先做而仍需留档，其他问题待议。转述保留即使及暂设状态，不写成主持人已批准或公布决定。",
        ],
        examples: [
          [
            "退一步说，即使摘要先行，也不能省掉核对记录。",
            "Tuì yí bù shuō, jíshǐ zhāiyào xiānxíng, yě bù néng shěngdiào héduì jìlù.",
            "Tạm lùi mà xét, ngay nếu tóm đi trước cũng không bỏ hồ sơ kiểm.",
            "Even provisionally allowing the summary first would not remove checking records.",
          ],
          [
            "退一步说，愿写草案也不等于接受所有发布日期。",
            "Tuì yí bù shuō, yuàn xiě cǎo'àn yě bù děngyú jiēshòu suǒyǒu fābù rìqī.",
            "Tạm xét nhượng một bước, nhận viết nháp cũng không là nhận mọi ngày công bố.",
            "Even granting that point, offering a draft is not accepting every release date.",
          ],
        ],
      },
    ],
    vocabulary: [
      [
        "澄清",
        "chéngqīng",
        "làm rõ điều mơ hồ ở đây",
        "clarify in this context",
        "此处指弄清模糊之处",
      ],
      ["追溯", "zhuīsù", "lần ngược nguồn", "trace back", "回查根源"],
      [
        "署名",
        "shǔmíng",
        "tên người được ghi dưới tác phẩm",
        "author credit",
        "在作品上标作者姓名",
      ],
      [
        "错置",
        "cuòzhì",
        "đặt nhầm vị trí",
        "misplace or swap positions",
        "放错位置",
      ],
      [
        "更正",
        "gēngzhèng",
        "đính chính lỗi đã ghi",
        "correct an error",
        "改正已发现错误",
      ],
      ["修订", "xiūdìng", "sửa và chỉnh bản", "revision", "修改调整"],
      [
        "界定",
        "jièdìng",
        "xác định phạm vi nghĩa",
        "define scope",
        "确定意义或范围",
      ],
      [
        "访问",
        "fǎngwèn",
        "truy cập tư liệu ở đây",
        "access material in this context",
        "此处指查看资料",
      ],
      ["留档", "liúdàng", "giữ hồ sơ", "retain records", "保存记录供核对"],
      [
        "标示",
        "biāoshì",
        "ghi nhãn hay nêu dấu phân biệt",
        "label or indicate",
        "标出以便辨认",
      ],
      ["层次", "céngcì", "tầng phân tích", "level or layer", "不同层面的区分"],
      [
        "暂设",
        "zànshè",
        "tạm đặt giả định",
        "provisionally assume",
        "暂时假定",
      ],
      [
        "承担",
        "chéngdān",
        "nhận phần việc",
        "undertake a responsibility",
        "负责某项工作",
      ],
      ["签认", "qiānrèn", "ký xác nhận", "sign off", "签署并确认"],
      ["草案", "cǎo'àn", "bản nháp để bàn", "draft for discussion", "待议初稿"],
      [
        "原件",
        "yuánjiàn",
        "nguyên bản tư liệu",
        "original document",
        "原来的文件",
      ],
      ["分歧", "fēnqí", "khác ý ở vấn đề", "disagreement", "不同意见"],
      [
        "先行",
        "xiānxíng",
        "làm trước trong trình tự",
        "proceed first",
        "在顺序中先做",
      ],
    ],
    questions: [
      [
        "姜所说的可追溯主要指什么？",
        [
          "所有往来永久向每人无条件公开",
          "核原稿、修订时间及理由，查看范围另明",
          "反对任何更正且要毁掉现有材料",
        ],
        1,
        "姜把保存核验和访问范围分开，不自动赞成全部上网。",
      ],
      [
        "韩说透明如何理解最忠实？",
        [
          "反对留原稿，只留内部处理四个字",
          "要求每个读者看未发表来信",
          "读者辨署名改项/理由并找到说明，不反对留档",
        ],
        2,
        "韩明确未反对留档，关注对外说明而非无限原件访问。",
      ],
      [
        "陆的试辨意见处于什么状态？",
        [
          "愿问几位读者、提出标示问题，未保证零误读",
          "已经调查全体且证实所有人误引",
          "已经批准销毁旧稿并禁止记录",
        ],
        0,
        "担心和拟试不同于普遍问题已测或零误读保证。",
      ],
      [
        "孟的退一步说在记录中做什么？",
        [
          "已经授权全部原件上线",
          "暂设摘要先做而保留核对需要，公开全部另议",
          "宣布所有概念从此只有一种词典义",
        ],
        1,
        "暂设是论证角度，不是授权或最终发布决定。",
      ],
      [
        "周五十六时对应哪项？",
        [
          "所有原件已上线的证据",
          "韩接受所有发布日期的永久承诺",
          "姜整理条目供组内核对的目标，非已交付",
        ],
        2,
        "时间绑定姜的目标，不扩到整个发布或已完成。",
      ],
      [
        "怎样修来源乙最有依据？",
        [
          "保留更正方向，三栏分定义/愿做/待决，不虚报一致",
          "保留全员批准并把韩写成反对留档",
          "抹掉所有推进，因为有待决就绝无合作",
        ],
        0,
        "共同方向可以保留，部分分工不等于全部方案同意；也不取消合作。",
      ],
    ],
    typing: [
      "按词块重组，以“共同”开头：全部方案已同意／不等于／共同需要更正。",
      "共同需要更正不等于全部方案已同意。",
      "共同方向与方案同意层次不同，不能加已经发布。",
    ],
    pronunciation: [
      [
        "更正；更好",
        "gēngzhèng; gènghǎo",
        "更正 gēngzhèng là thanh một của 更, 更好 gènghǎo là thanh bốn khi nói hơn/tốt hơn. Luyện từ theo nghĩa, không đọc mọi 更 một âm. Đọc giờ đi kèm phần việc của Khương, ngắt trước điều chưa chốt; tiếng nói chắc không biến mục tiêu thành giao xong.",
        "更正 gēngzhèng uses first-tone 更; 更好 gènghǎo uses fourth tone for more/better. Practice whole words by meaning rather than one sound for every 更. Attach the time to Jiang's entries and pause before pending matters; confident delivery cannot turn a target into finished delivery.",
        "更正的更读gēng一声，更好读gèng四声，按整词语义练，不套同一音。时间连姜的条目任务读，再停顿待定事项；肯定语气不使目标变已交付。",
      ],
      [
        "澄清概念；澄清液体",
        "chéngqīng gàiniàn; dèngqīng yètǐ",
        "Trong làm rõ khái niệm đọc chéngqīng; từ điển cũng có dèngqīng cho để cặn lắng làm chất lỏng trong. Chọn nghĩa trong cuộc họp, không trộn hai thanh. Khi dẫn 所谓, đọc trung tính theo định nghĩa người nói, không áp giọng mỉa để đổi lập trường.",
        "For clarifying concepts, use chéngqīng; the dictionary also records dèngqīng for settling impurities so liquid clears. Choose the meeting meaning rather than mixing tones. Read 所谓 neutrally within the speaker's definition, without imposed irony changing the stance.",
        "澄清概念读chéngqīng，辞典另收使液体杂质沉淀的dèngqīng；依会议词义选读，不混两声。所谓随说话者界定中性读，不用讽刺语气强改立场。",
      ],
    ],
    writing: {
      prompt: [
        "Viết 350–700 chữ Hán sửa nháp nguồn B bằng biên bản ba cột: nghĩa đã nêu, việc muốn nhận, quyết định chờ. Giữ người/hạn/câu lo, dùng định nghĩa và giả định hợp chỗ. Viết hai câu tóm cho người mới, đề nghị xem lại chưa làm; không thêm phiếu, ký nhận, công bố hoặc ý toàn thể.",
        "Write 350–700 Han characters repairing Source B with three columns: stated definitions, offered actions and pending decisions. Retain people, timing and concerns, using definitions and provisional reasoning appropriately. Add two newcomer-summary sentences and an unperformed review without invented votes, sign-off, release or unanimity.",
        "用350—700个汉字三栏修来源乙：已明概念、愿做行动、待确认决定。保留主体时段担心，合处用界定与暂设；加新人两句摘要及未做回看，不增票数签认发布全体意见。",
      ],
      model:
        "来源乙保留了需要更正的共同方向，却把不同层次压为原件公开，导致归属与完成状态改变。第一栏应列已说明概念：姜所谓可追溯，是指核原稿、修订时间和更正理由，并非全部往来给每个读者看；韩所谓透明，是让署名改项、理由及更正说明可辨，不是反对留档。陆担心新读者继续引旧署名，提首页突出更正与旧稿标示，未要求销毁，也未保证零误读。第二栏是愿做动作：姜拟周五十六时前整理条目供组内核对，韩愿写摘要草案，陆愿问试辨方式。这个时间不绑定所有材料上线，动作亦未交付。第三栏列待决：谁可查核对材料、摘要何时发布、试读怎样记录及全部原件是否公开。孟退一步说暂按短摘要先做来考察，仍要留核对记录，不是授权。给新人两句可写：会议围绕署名错置形成更正方向，成员分别愿整理条目、写摘要和问试辨。保存核验与对外说明已作区分，权限、发布日期及试读记录仍须确认，没有最终发布或全员投票结果。我建议把三栏送回发言者核对，再逐项问范围。该回看未实施，不能报已签认，也不因未定便说全无合作。",
      rubric: [
        [
          "Giữ hướng đính chính, không giả toàn nhóm nhất trí; gán đúng định nghĩa và lo cho từng người.",
          "Retain correction direction without unanimity and attribute definitions/concerns accurately.",
          "保留更正方向不虚报一致，定义担心归属正确。",
        ],
        [
          "Tách việc muốn nhận và quyết định chờ; 16 giờ thứ Sáu chỉ thuộc mục Khương soạn, chưa giao xong.",
          "Separate offered work and decisions, attaching Friday sixteen hundred only to Jiang's unfinished target.",
          "愿做待决分栏，周五十六时只属姜条目且未交。",
        ],
        [
          "Dùng 所谓 và 退一步说 theo nguồn, không thay cấp phép; nhận tiến triển đồng thời giữ phần chưa chốt.",
          "Keep definitions and provisional reasoning source-grounded, recognizing progress and pending matters without authorization.",
          "界定暂设依源，不代授权；认推进也留未定。",
        ],
        [
          "Hai câu tóm phù hợp người mới; xem lại vẫn là đề nghị, không thêm phiếu, ký nhận hay kết quả công bố.",
          "Give a newcomer summary and proposed review without votes, sign-off or release results.",
          "摘要合新人，回看属建议，不增票签认发布。",
        ],
      ],
    },
    speaking: {
      prompt: [
        "Chuẩn bị 350–700 chữ Hán dẫn ôn họp cho người mới. Nêu lỗi tên, ba định nghĩa và nhận việc, đọc hạn đúng phần, rồi hỏi việc nào còn chờ. So nháp sai bằng tầng đồng thuận, dùng giọng trung tính khi 所谓, giữ kiểm và thử chưa kết quả.",
        "Prepare 350–700 Han characters briefing newcomers. Introduce the credit error, definitions and offered tasks, read the deadline with its scope, and ask about pending matters. Compare the draft by levels of agreement, using neutral 所谓 and retaining unperformed checks and trials.",
        "准备350—700个汉字新人会议回顾，说明署名错置、各定义及愿做，时间配正确任务并问待决。依同意层次评草稿，所谓中性读，保留核对试读未得结果。",
      ],
      model:
        "我们先从前一期两篇短文署名对调说起，再看大家同意到哪一层。姜说可追溯，所指是核原稿、修订时间和理由，不是让全部往来给每人看。韩说透明，所指是读者知道改哪项、为什么及何处有说明，她没有反对留档。陆担心两版使新读者仍引旧署名，提突出更正和标示旧稿，愿问试辨方式；担心不等于已测到普遍误引，也没有零误读保证。请听清周五十六时，这是姜整理更正条目供组内核对的目标，不是整个上线时间，更不是已经交了。韩愿写摘要，陆愿问试法，这些分工不替团队批准所有原件公开。孟的退一步说暂设短摘要先做，仍保留核对记录，不能听成他给出最终许可。来源乙把这几层压成全员通过，又把韩写为反留档，把陆写为保证，把未来写成过去，都应修正。现在请你分别说一项已说明概念、一项愿做动作和一项待决。可以承认形成更正方向，却继续确认访问范围、发布日期及记录方式。我建议把三栏送回说话者看，再请新人复述；尚无签认或试读结果。回顾不是用一致或不一致结束问题，而是留清谁说什么，愿做到哪一步。",
      rubric: [
        [
          "Mở từ lỗi tên và mục đích, nêu định nghĩa theo người, không chia phe cứng.",
          "Open with credit error and purpose, attributing definitions without fixed camps.",
          "由错置目的开场，定义随主体，不分固定两派。",
        ],
        [
          "Đọc 更正 và 澄清 theo nghĩa, 所谓 trung tính, hạn gắn đúng phần.",
          "Pronounce 更正/澄清 by meaning, keep 所谓 neutral and attach time to its task.",
          "更正澄清依义读，所谓中性，时间配任务。",
        ],
        [
          "So nháp có căn cứ, giữ cùng hướng nhưng phần việc khác quyết định.",
          "Compare the draft with evidence, retaining common direction but separate work and decisions.",
          "据源评草稿，保共同方向而分工作与决定。",
        ],
        [
          "Mời phân ba tầng và đề nghị xem lại; không thêm ký nhận hay kết quả thử.",
          "Invite three-level restatement and propose review without sign-off or trial outcomes.",
          "邀三层复述并提回看，不增签认试读成效。",
        ],
      ],
    },
    review: [
      [
        "Không nhìn bài, nói mỗi người định nghĩa gì và chỉ một điều họ không yêu cầu; gắn hạn thứ Sáu đúng việc.",
        "Without the text, state each definition and one thing not requested; attach Friday's target correctly.",
        "不看文说各人定义及未要求一项，周五目标配正确事。",
      ],
      [
        "Tìm một biên bản giả định ngắn, chia khái niệm/nhận việc/chờ quyết. Dùng 退一步说 xét điều kiện rồi thuật trung tính, không lấy nhượng luận làm cấp phép.",
        "Take a short fictional record and separate concepts, offered work and decisions. Use 退一步说 for provisional reasoning, then report neutrally without granting permission.",
        "自选短虚构记录分概念愿做待决，退一步说暂设条件再中性转述，不以论证让步代许可。",
      ],
    ],
    sources: [
      {
        title: "Zdic lexical reference: 更正",
        url: "https://www.zdic.net/hans/更正",
      },
      {
        title: "Zdic lexical readings: 澄清 chéngqīng/dèngqīng",
        url: "https://www.zdic.net/hans/澄清",
      },
      {
        title: "Zdic lexical reference: 追溯",
        url: "https://www.zdic.net/hans/追溯",
      },
    ],
  },
  {
    title: [
      "Nhượng bộ, từ nối và sửa lời bình có chừng mực",
      "Concession, cohesion and a measured revision",
      "让步、照应与有分寸的改写",
    ],
    paragraphs: [
      [
        "来源甲是虚构读者周闻为短篇《渡口的回声》写的书评，来源乙是编辑给他的回复；小说、书评与来信都为本课创作。短篇写一名孩子在渡口等人，薄雾里传来两次呼喊，却没有交代来者是谁。材料的任务不是替小说补结局，而是比较书评的阅读转折以及删改怎样改变论证。",
        "Nguồn A là lời bình người đọc giả định Châu Văn viết về truyện ngắn Tiếng vọng bến đò; nguồn B là hồi thư của biên tập viên. Truyện, lời bình và thư đều được sáng tác cho bài này. Truyện kể một em nhỏ chờ người ở bến, trong sương mỏng nghe hai tiếng gọi nhưng không nêu người đến là ai. Nhiệm vụ không phải bổ sung kết truyện mà so bước chuyển trong cách đọc và việc cắt sửa làm đổi lập luận thế nào.",
        "Source A is fictional reader Zhou Wen's review of The Ferry's Echo; source B is an editor's reply. Story, review and letter were created for this lesson. A child waits at a ferry landing and hears two calls through thin mist, without identification of the approaching person. The task is to compare the reviewer's change of reading and the argumentative consequences of editing, rather than supply the story's missing ending.",
      ],
      [
        "周闻的开头说：初读时，我嫌结尾太轻，仿佛作者没有把人等来的事说完。再读才发现，孩子在第二次呼喊后把手从栏杆上移开，又停在半空。这个动作既没有完成迎接，也没有宣布离开。我仍想知道来者是谁，但开始理解，等待的重量未必靠一个姓名承担。",
        "Mở đầu Châu Văn nói: lần đầu tôi chê kết quá nhẹ, như tác giả chưa kể hết việc chờ người đến. Đọc lại mới thấy sau tiếng gọi thứ hai, em rời tay khỏi lan can rồi dừng giữa không. Động tác chưa hoàn thành đón tiếp, cũng chưa tuyên bố rời đi. Tôi vẫn muốn biết người đến là ai nhưng bắt đầu hiểu sức nặng của chờ đợi chưa chắc phải do một cái tên gánh. Đó là chuyển trong người bình, không phải em đã gặp ai.",
        "The review initially calls the ending too light, as though the author had left the arrival unfinished. Rereading reveals the child lifting a hand from the railing, then stopping it in midair after the second call. This completes neither greeting nor departure. Zhou still wants an identity but begins to see that waiting's weight need not rest on a name. The change belongs to the reviewer, not an invented encounter.",
      ],
      [
        "接着写：诚然，未交代身份会使部分读者觉得悬空；然而，空缺并不等于没有组织。第一声呼喊让孩子握紧栏杆，第二声让手离开，声音与动作在重复中有了差别。这里的轻不是篇幅薄或感情浅，而是收笔不把所有方向压定。我的保留没有消失，只是评价的着眼点换了。",
        "Tiếp đó: đúng là không nêu thân phận có thể khiến một phần độc giả thấy lửng; tuy nhiên chỗ trống không đồng nghĩa thiếu tổ chức. Tiếng gọi đầu khiến em nắm chặt lan can, tiếng thứ hai làm tay rời ra: âm và động tác khác đi trong lặp lại. Nhẹ ở đây không là ít trang hay tình nông, mà là dừng bút không ép mọi hướng cố định. Điều tôi còn dè dặt không biến mất; trọng tâm đánh giá đã đổi.",
        "The next paragraph concedes that unnamed identity may leave some readers suspended, yet an opening does not mean absent structure. The first call tightens the child's grip; the second lifts the hand, differentiating repeated sound and action. Light means an ending that does not fix every direction, rather than thin length or shallow feeling. Reservations remain while the reviewer's focus changes; the concession is not later cancelled.",
      ],
      [
        "书评又提到一次同伴交流。朋友林青说自己更喜欢交代身份的结尾，周闻回她：这个偏好有道理，不过我不能据此说本篇的动作没有作用。他写下这段对话，是为了让审美偏好与对文本安排的判断分开。朋友没有随后改口，材料也没有投票，不能把一次讨论写成读者都被说服。",
        "Lời bình nhắc một lần trao đổi với bạn Lâm Thanh, người thích kết nêu thân phận hơn. Châu đáp: sở thích đó có lý, nhưng tôi không thể từ đó nói động tác trong truyện vô ích. Anh ghi đối thoại để tách sở thích thẩm mỹ và phán đoán cách văn bản tổ chức. Bạn không đổi lời sau đó, tư liệu không có bỏ phiếu. Không được biến một cuộc trao đổi thành mọi độc giả đã bị thuyết phục, hay xem sở thích riêng là bằng chứng vô giá trị.",
        "The review recalls Lin Qing preferring an ending that identifies the arrival. Zhou respects the preference but rejects inferring that this story's gestures do nothing. Recording the exchange separates taste from judgment about textual arrangement. Lin does not subsequently retract her view, and no vote occurs. One discussion cannot become universal persuasion, nor does respecting a preference require treating it as evidence that the gestures are ineffective.",
      ],
      [
        "来源乙中，编辑认可书评把初读与再读区分开，却指出中段连续用了三个不过。第一处由承认不安转向动作证据，第二处补充个人仍有的疑问，第三处引入朋友的偏好；关系并不完全一样。编辑建议给第二处换一个明确的主语，让读者知道保留是谁的，并用至于标出讨论对象的转换。",
        "Ở nguồn B, biên tập viên ghi nhận lời bình tách lần đọc đầu và sau nhưng chỉ ra đoạn giữa dùng ba 不过 liên tiếp. Chỗ đầu từ thừa nhận bất an chuyển sang chứng cứ động tác, chỗ hai bổ sung nghi vấn còn lại của cá nhân, chỗ ba đưa sở thích bạn vào; quan hệ không hệt nhau. Người ấy đề nghị đổi chỗ hai thành chủ ngữ rõ để biết ai còn dè dặt, dùng 至于 đánh dấu đổi đối tượng bàn. Đề nghị chưa phải bản sửa đã công bố.",
        "The editor values the distinction between first reading and rereading but identifies three consecutive 不过 clauses serving different relations: moving from admitted unease to gesture evidence, adding a remaining personal question, and introducing the friend's preference. The suggestion is to specify the second clause's subject and mark a change of topic with 至于. This is an editorial proposal, not an already published revision or a blanket ban on repeated connectives.",
      ],
      [
        "编辑还写：删去重复不等于删去让步。若只留下空缺有组织和朋友偏好不同，读者可能误以为你从未迟疑，甚至在嘲笑想知道身份的人。请保留仍想知道的句子，再说明它为何不推翻你对动作的观察。这样的改写可以更短，但短不是唯一尺度，论点、例证与回应要能相互照应。",
        "Biên tập viên còn viết: bỏ lặp không bằng bỏ nhượng bộ. Nếu chỉ giữ chỗ trống có tổ chức và sở thích bạn khác, độc giả có thể tưởng anh chưa từng do dự, thậm chí giễu người muốn biết thân phận. Hãy giữ câu vẫn muốn biết rồi giải thích tại sao nó không lật quan sát động tác. Có thể viết ngắn hơn nhưng ngắn không là thước duy nhất; luận điểm, ví dụ và hồi đáp phải nối được với nhau. Không hề yêu cầu xoá mọi nghi vấn.",
        "The editor adds that removing repetition differs from deleting concession. Keeping only structured openness and differing taste could falsely suggest Zhou never hesitated or mocks readers seeking identity. Retain the remaining wish to know and explain why it does not overturn the gesture observation. A revision may be shorter, but length alone is insufficient: claim, illustration and response should connect. No instruction to erase all remaining questions is given.",
      ],
      [
        "一位排版者据此拟了导语：周闻证明留下空白总比明确结局高明，朋友最终接受了他的观点。导语整齐，却把某篇的阅读改成所有作品的等级，把尚存的保留删成胜负，又添了朋友的回应。周闻说愿意重新写导语，但没有在材料中提交版本；编辑对新导语的意见也尚未出现。",
        "Một người dàn trang theo đó soạn lời dẫn: Châu chứng minh để trống luôn cao hơn kết rõ, bạn cuối cùng chấp nhận quan điểm anh. Lời dẫn gọn nhưng đổi cách đọc một truyện thành thứ bậc mọi tác phẩm, xoá dè dặt để thành thắng thua, thêm hồi đáp bạn không có. Châu nói muốn viết lại dẫn nhưng chưa nộp phiên bản trong tư liệu; biên tập viên cũng chưa cho ý kiến về bản mới. Mong sửa không được thuật thành sửa xong.",
        "A layout worker proposes a lead claiming Zhou proves open endings always superior and ultimately persuades his friend. Its neatness converts reading one work into a ranking of all works, removes reservations for a victory and invents a response. Zhou is willing to rewrite the lead, but supplies no new version here; an editor's view of a new lead is also absent. Willingness is not completed revision.",
      ],
      [
        "有分寸的改写可先列三项：初读的期待、再读的动作根据、仍保留的疑问，再决定哪句话靠前。给新读者的导语未必需要每次呼喊的细节，却不能说周闻已经不在意身份；给读书小组的讨论稿则可保留两次动作，邀请别人指出不同解读所依据的词，而不要求他们一唱一和。",
        "Có thể sửa có chừng mực bằng cách liệt kê ba mục: kỳ vọng lúc đọc đầu, căn cứ động tác khi đọc lại, nghi vấn vẫn còn, rồi quyết câu nào đi trước. Lời dẫn cho người mới không cần mọi chi tiết tiếng gọi nhưng không được nói Châu hết quan tâm thân phận. Bản thảo thảo luận nhóm có thể giữ hai động tác, mời người khác chỉ từ làm căn cứ cách đọc khác, không yêu cầu họ hùa theo. Hai người nhận lời dẫn đến độ chi tiết khác nhau.",
        "A measured revision can list first-reading expectation, rereading evidence and the question that remains before ordering sentences. A newcomer lead may omit every call detail but cannot say Zhou no longer cares about identity. A reading-group discussion can retain both gestures and invite wording behind alternative interpretations without demanding agreement. Audience affects detail, while the reviewer's stance and the friend's unaltered preference must remain accurately represented.",
      ],
      [
        "试读也可以按关系来做，而不是只问顺不顺。请读者指出诚然之后承认了什么，然而之后改变了哪项判断，至于之后又换了哪个对象；若他把朋友的偏好当成作者的结论，就回到引述处改主语。这里提出的是检查办法，还没有试读记录，更不能预先宣布改写消除了所有误会。",
        "Đọc thử có thể kiểm quan hệ thay vì chỉ hỏi trôi chảy không. Nhờ người đọc chỉ sau 诚然 thừa nhận gì, sau 然而 đổi phán đoán nào, sau 至于 chuyển đối tượng nào. Nếu họ nhầm sở thích bạn là kết luận tác giả, quay về chỗ trích và sửa chủ ngữ. Đây là cách kiểm được đề nghị, chưa có hồ sơ đọc thử; không được thông báo trước rằng bản sửa đã xoá hết hiểu lầm. Người sửa cần xem đáp án thực rồi quyết chỗ làm rõ.",
        "Trial reading can check relations rather than merely ask whether prose flows. Ask what follows 诚然 as a concession, which judgment shifts after 然而 and whose topic begins after 至于. If the friend's preference is mistaken for the author's conclusion, revisit attribution and subject. These are proposed checks without a trial record. They cannot support an advance announcement that every misunderstanding has been eliminated or that readers already agree.",
      ],
      [
        "精细表达并非让每一句都堆满限定，也不是越庄重越正确。让步要有实际承认的内容，反驳要对准对方真正说过的话，照应要让代词找得到对象。最后可以清楚提出自己的解读，同时说明它解释了哪些文字、还留下哪些问题。读者无需放弃不同偏好，才能参与一场有根据的交流。",
        "Diễn đạt tinh tế không là chất giới hạn vào từng câu, cũng không phải càng trang trọng càng đúng. Nhượng bộ cần điều thực sự thừa nhận, phản biện cần đúng lời bên kia đã nói, từ nối và đại từ phải tìm được đối tượng. Cuối cùng vẫn nêu cách đọc của mình rõ ràng, giải thích nó làm sáng chữ nào và để lại câu hỏi nào. Độc giả không cần bỏ sở thích khác mới được dự trao đổi có căn cứ. Sửa lời bình là làm rõ quan hệ, không buộc đồng ý.",
        "Precision neither loads every sentence with qualifications nor makes formality a guarantee of correctness. Concession needs something actually admitted; rebuttal addresses what was really said; pronouns need identifiable referents. A writer can state an interpretation clearly while naming the wording explained and the questions left open. Readers need not surrender different preferences to participate in grounded discussion. Revision clarifies relations and stance rather than manufacturing consensus or ending interpretive debate.",
      ],
    ],
    explanation: [
      "Đọc bước chuyển lần đầu/đọc lại, phân nhượng bộ và kết luận rồi sửa từ nối, chủ ngữ, lời dẫn theo người nhận. 诚然…然而… giữ điều thừa nhận; 至于… đổi chủ đề rõ. Không gộp sở thích bạn vào tác giả, không biến sửa lời bình thành thắng mọi người.",
      "Track first reading and rereading, separate concession from conclusion, and revise connectives, subjects and leads for their audience. 诚然…然而… retains the admitted point; 至于… marks a topic change. Do not merge a friend's taste with the reviewer or make revision a universal victory.",
      "追踪初读与再读，分让步和结论，按对象改连接、主语与导语。诚然然而保承认内容，至于明确转题。不把朋友偏好合成作者判断，不把修改写成说服所有人。",
    ],
    objectives: [
      [
        "Phân lời chê ban đầu, quan sát sau và nghi vấn còn lại; giữ người nói mỗi lời.",
        "Separate initial criticism, later observation and remaining questions with clear speakers.",
        "分最初批评、后来的观察与仍存疑问，标清说话者。",
      ],
      [
        "Chọn từ nối theo quan hệ thay vì đổi máy móc; đại từ có đối tượng rõ.",
        "Choose connectives by relation rather than substitution; give pronouns clear referents.",
        "依关系选连接词，不机械替换，代词对象清楚。",
      ],
      [
        "Viết lời dẫn hai câu và giải thích bản sửa, mời cách đọc khác có căn cứ.",
        "Write a two-sentence lead and explain revisions, inviting grounded alternatives.",
        "写两句导语并解释修改，邀请有据不同读法。",
      ],
    ],
    points: [
      {
        title: [
          "Giữ nhượng bộ với 诚然…然而…",
          "Retaining concession with 诚然…然而…",
          "诚然……然而……：让步仍有效",
        ],
        explanation: [
          "诚然 thừa nhận một điểm cụ thể; 然而 đưa điều cần xét thêm hoặc phán đoán khác. Trong bài, có người thấy lửng vẫn được nhận, nhưng không từ đó suy thiếu tổ chức. Vế sau không xoá vế trước; cần nêu chứng cứ động tác để chuyển hợp lý, không dựng một ý yếu mà người kia chưa nói.",
          "诚然 concedes a specific point; 然而 introduces another consideration or judgment. Some readers' suspended feeling remains admitted without proving absent structure. The second clause does not erase the first: gesture evidence grounds the turn rather than a weak claim no interlocutor made.",
          "诚然承认具体一点，然而补充另一考虑或判断。有人觉得悬空仍被承认，却不证明缺少组织。后句不抹掉前句，应以动作依据说明转折，不虚构对方没说的弱论点。",
        ],
        examples: [
          [
            "诚然，身份仍未交代；然而，两次动作并不相同。",
            "Chéngrán, shēnfèn réng wèi jiāodài; rán'ér, liǎng cì dòngzuò bìng bù xiāngtóng.",
            "Đúng là thân phận chưa nêu; tuy nhiên hai động tác không giống nhau.",
            "Identity is indeed unnamed; nevertheless, the two gestures differ.",
          ],
          [
            "诚然，我仍有疑问；然而，这不抹去再读的发现。",
            "Chéngrán, wǒ réng yǒu yíwèn; rán'ér, zhè bù mǒqù zàidú de fāxiàn.",
            "Đúng là tôi còn nghi vấn; tuy nhiên điều đó không xoá phát hiện khi đọc lại.",
            "I still have questions, yet that does not erase the rereading discovery.",
          ],
        ],
      },
      {
        title: [
          "Chuyển đối tượng bằng 至于…",
          "Changing topic with 至于…",
          "至于：标清讨论对象",
        ],
        explanation: [
          "至于 báo đổi sang đối tượng hoặc khía cạnh được chỉ rõ, không tự có nghĩa bác bỏ. Có thể sau khi nói động tác chuyển sang sở thích Lâm Thanh rồi giữ lời cô đúng người. Câu sau phải có nội dung thích hợp; chỉ thay mọi 不过 bằng 至于 sẽ đổi quan hệ lập luận.",
          "至于 signals a specified new topic or aspect without intrinsically refuting it. After discussing gestures, move to Lin's preference while keeping attribution. The following content must fit the relation: replacing every 不过 with 至于 mechanically changes the argument.",
          "至于标出具体对象或方面的转移，本身不表示反驳。讲动作后可转林青偏好，仍须标清归属。后面内容要符合关系，机械把所有不过换成至于会改变论证。",
        ],
        examples: [
          [
            "至于林青的偏好，她并没有在讨论后改口。",
            "Zhìyú Lín Qīng de piānhào, tā bìng méiyǒu zài tǎolùn hòu gǎikǒu.",
            "Còn sở thích Lâm Thanh, cô không đổi lời sau thảo luận.",
            "As for Lin Qing's preference, she did not retract it after discussion.",
          ],
          [
            "至于导语的修改，材料只记录了周闻的意愿。",
            "Zhìyú dǎoyǔ de xiūgǎi, cáiliào zhǐ jìlù le Zhōu Wén de yìyuàn.",
            "Còn sửa lời dẫn, tư liệu chỉ ghi ý muốn của Châu Văn.",
            "As for the lead's revision, only Zhou's willingness is recorded.",
          ],
        ],
      },
    ],
    vocabulary: [
      [
        "让步",
        "ràngbù",
        "thừa nhận một phần trong lập luận",
        "concession",
        "论证中承认对方一点",
      ],
      [
        "照应",
        "zhàoyìng",
        "liên kết nội dung trước sau",
        "cohesive correspondence",
        "前后内容互相联系",
      ],
      [
        "收笔",
        "shōubǐ",
        "dừng hoặc kết đoạn viết",
        "end a written passage",
        "结束书写",
      ],
      [
        "悬空",
        "xuánkōng",
        "ở tình trạng lửng, chưa có điểm tựa",
        "left suspended",
        "没有明确着落",
      ],
      [
        "着眼点",
        "zhuóyǎndiǎn",
        "trọng tâm nhìn xét",
        "focus of attention",
        "观察判断的重点",
      ],
      [
        "保留",
        "bǎoliú",
        "điều còn dè dặt trong đánh giá",
        "reservation",
        "判断中仍存疑虑",
      ],
      ["初读", "chūdú", "lần đọc đầu", "first reading", "第一次阅读"],
      ["再读", "zàidú", "đọc lại", "rereading", "再次阅读"],
      ["导语", "dǎoyǔ", "lời dẫn đầu bài", "lead", "文章开头的引导语"],
      [
        "引述",
        "yǐnshù",
        "dẫn lời người khác",
        "quotation or reported speech",
        "引用叙述他人话语",
      ],
      [
        "反诘",
        "fǎnjié",
        "hỏi ngược để nhấn lập luận",
        "rhetorical challenge",
        "用反问强调论点",
      ],
      [
        "主语",
        "zhǔyǔ",
        "thành phần chỉ đối tượng phát lời/câu",
        "subject",
        "句中被陈述的对象",
      ],
      ["呼喊", "hūhǎn", "gọi to", "call out", "大声呼叫"],
      ["栏杆", "lángān", "thanh chắn lan can", "railing", "起围挡作用的杆架"],
      ["薄雾", "bówù", "sương mỏng", "thin mist", "轻淡的雾"],
      ["篇幅", "piānfú", "độ dài văn bản", "length of a piece", "文章长短"],
      [
        "分寸",
        "fēncùn",
        "mức độ thích hợp trong xử trí",
        "appropriate measure",
        "言行适当的限度",
      ],
      [
        "一唱一和",
        "yíchàngyíhè",
        "hùa theo nhau, tùy văn cảnh",
        "echo one another",
        "一方发声另一方应和",
      ],
    ],
    questions: [
      [
        "周闻再读后怎样改变判断？",
        [
          "不再想知道来者是谁",
          "认定朋友已经被说服",
          "看到动作关系，同时仍想知道身份",
        ],
        2,
        "再读改变着眼点，不消除身份疑问，也不报告说服结果。",
      ],
      [
        "诚然…然而…在书评里保留了什么关系？",
        [
          "承认部分读者悬空感，同时指出动作组织",
          "宣布悬空感都是错误",
          "证明结尾总比明确身份高明",
        ],
        0,
        "具体让步不因后句消失；动作依据限于此篇。",
      ],
      [
        "编辑为什么建议改第二处不过？",
        [
          "禁止书评里重复任何词",
          "标清个人保留的主语，区分不同关系",
          "要求删掉所有疑问",
        ],
        1,
        "主语与关系才是问题，不是重复词的一律禁令。",
      ],
      [
        "导语哪项内容没有材料支持？",
        ["周闻由初读转向再读", "朋友偏好明确身份", "朋友最终接受他的观点"],
        2,
        "朋友未改口，材料没有投票或最终说服回应。",
      ],
      [
        "新读者导语怎样缩短较合适？",
        [
          "保留阅读转折与仍有疑问，按受众减少细节",
          "只说周闻彻底不关心结局",
          "把一个作品推广成所有作品的等级",
        ],
        0,
        "缩短可减动作细节，不能删成立场相反或普遍等级。",
      ],
      [
        "至于换用与试读检查怎样理解？",
        [
          "任何不过都可直接换成至于",
          "至于标转题；试读方法提出但无结果",
          "至于证明改写已经没有误会",
        ],
        1,
        "词依关系选择；提出检查不等于已经实施或消除误会。",
      ],
    ],
    typing: [
      "按词块组成一句：身份的疑问／然而／动作的差别／诚然／仍然存在／也值得分析（加标点）。",
      "诚然，身份的疑问仍然存在；然而，动作的差别也值得分析。",
      "让步保留身份疑问；转折提出动作分析，不改成疑问已消失。",
    ],
    pronunciation: [
      [
        "薄雾、薄纸、薄荷",
        "bówù, báozhǐ, bòhe",
        "薄雾 đọc bó, 薄纸 báo, 薄荷 bò; luyện theo từ hoàn chỉnh thay vì đặt một âm cho mọi 薄. b bật hơi ít, h luồng hơi họng nhẹ; nhận đúng từ trước khi tăng tốc. Không coi giọng từ vựng này là điểm máy chấm.",
        "In mainland readings, 薄雾 has bó, 薄纸 báo and 薄荷 bò. Practise complete words rather than assign one sound to every 薄. Keep b unaspirated and h a light back-of-mouth airflow; identify the word before increasing speed. This is practice guidance, not an automated score.",
        "大陆常读薄雾bó、薄纸báo、薄荷bò。按完整词练，不给所有薄套一音。b不送气，h为舌后轻气流；先辨词再加速，不把词读提示当机器评分。",
      ],
      [
        "诚然、然而、至于",
        "chéngrán, rán'ér, zhìyú",
        "Đọc nhượng bộ đến hết trước nghỉ ngắn, 然而 nêu bước chuyển, 至于 báo đổi đối tượng. r đầu 然 dùng đầu lưỡi hơi nâng, không nhầm l; zh trong 至 có vị trí lưỡi sau z hơn. Nhấn nội dung nhận và chuyển, không đọc ba từ như khẩu hiệu.",
        "Finish the conceded point before a short pause, use 然而 for the turn and 至于 for a topic change. Initial r in 然 uses a slightly raised tongue tip, distinct from l; zh in 至 is farther back than z. Emphasize admitted and changed content rather than chant the connectives.",
        "先读完承认内容稍停，然而带转折，至于带转题。然的r舌尖稍抬，别混l；至的zh比z舌位后。突出承认与转换的内容，不把连接词读成口号。",
      ],
    ],
    writing: {
      prompt: [
        "Viết 350–700 chữ Hán phân tích bước đọc của Châu, sửa dẫn thành hai câu cho người mới rồi giải thích đổi từ nối/chủ ngữ. Dùng 诚然…然而… và 至于, giữ sở thích bạn, nghi vấn và việc chưa thực hiện. Cuối đề nghị đọc thử cụ thể.",
        "Write 350–700 Han analysing Zhou's reading change, a two-sentence newcomer lead and the connective/subject revisions. Use 诚然…然而… and 至于, preserving the friend's preference, remaining question and unperformed work. Propose a concrete trial-reading check.",
        "写350至700汉字分析周闻阅读转折，改两句新读者导语并解释连接主语调整。用诚然然而及至于，保朋友偏好、疑问和未完成工作，提出具体试读办法。",
      ],
      model:
        "周闻初读嫌结尾太轻，再读注意到孩子两次听见呼喊后的动作不同。诚然，来者身份仍未交代，周闻也仍想知道；然而，握紧栏杆与手停半空给等待安排了变化，不能因没有姓名就说没有组织。他的评价转了着眼点，保留却没有全消失。林青喜欢明确身份的结尾，这是她的偏好，并无随后改口的记录。\n\n给新读者的两句导语可写：周闻从结尾太轻的初感出发，在再读中注意到呼喊与动作的照应。他仍有身份疑问，却尝试说明空缺如何组织等待，并与偏好明确结局的朋友展开交流。这样的导语减去细节而保留转折，不把一篇的读法升成所有作品的等级，也不宣布朋友被说服。\n\n至于中段修改，三个不过的关系不同，应明确个人保留由周闻提出，转朋友偏好时标出林青。删重复不是删让步，至于也不能代替每个转折。可以请试读者分别指出初感、动作根据和仍存疑问，再问导语是否暗示朋友改变观点。若归属混淆，就回看主语与引述。这个检查尚是建议，材料未提供新导语、编辑回应或试读结果。",
      rubric: [
        [
          "Theo lần đầu/đọc lại đúng động tác, còn nghi vấn; lời bạn đúng người.",
          "Track both readings and gestures with the remaining question and attributed preference.",
          "追两次阅读及动作，保疑问与朋友归属。",
        ],
        [
          "Dẫn đúng hai câu, phù hợp người mới; không phong mọi kết mở cao hơn.",
          "Provide two audience-appropriate lead sentences without universal open-ending superiority.",
          "两句导语合新读者，不判所有开放结局更高。",
        ],
        [
          "Dùng nhượng bộ/chuyển đề theo quan hệ, sửa chủ ngữ rõ và giải thích.",
          "Use concession and topic change by relation, explaining clarified subjects.",
          "按关系用让步转题，解释主语澄清。",
        ],
        [
          "Đề nghị kiểm tra cụ thể, không thuật đã sửa/duyệt/đọc thử hay thuyết phục.",
          "Propose a concrete check without completed revision, approval, trials or persuasion.",
          "提具体检查，不称改完获批试读或说服。",
        ],
      ],
    },
    speaking: {
      prompt: [
        "Chuẩn bị 350–700 chữ Hán cho nhóm đọc: giải thích vì sao sửa dẫn, trình bày dẫn hai câu, chỉ hai chỗ nối/đại từ cần sửa rồi mời một cách đọc khác có căn cứ. Luyện âm 薄雾 và 诚然／然而／至于; không ép mọi người bỏ sở thích.",
        "Prepare 350–700 Han for a reading group: explain the lead revision, present two sentences, identify two connective/referent repairs and invite an evidenced alternative. Practise 薄雾 and 诚然/然而/至于 without demanding abandonment of preferences.",
        "为读书组备350至700汉字发言，说明导语为何改、讲两句新版、指出两处连接或指代修整，邀请有据不同读法。练薄雾及诚然然而至于，不要求放弃偏好。",
      ],
      model:
        "各位，我想先把导语里谁说了什么讲清楚。短篇中孩子在薄雾里听见两次呼喊，来者身份没有交代。周闻初读嫌结尾轻，再读看到手由握栏杆到停半空的变化。诚然，他仍想知道身份；然而，这个疑问不抹去他对动作组织的发现。林青的偏好也仍在，不能为了让导语有胜负，就替她说已经接受。\n\n我拟的两句是：周闻由结尾太轻的初感转向呼喊与动作的照应。他仍保留身份疑问，同时尝试解释等待的组织，并与喜欢明确结局的朋友交流。这里是我的练习改写，不是材料中已经提交或批准的版本。对新读者可少讲动作细节，对小组讨论则可以把两次变化再展开。\n\n至于连接词，承认悬空感后用然而转动作依据；至于适合转到林青的偏好，不表示偏好被反驳。个人保留的主语也应写出周闻，免得读者把它当编辑的意见。可以请一位同伴复述这三种声音，再提出不同解读所依据的词。愿意知道身份不妨碍他参与讨论，我们也不用一唱一和。试读尚未进行；若复述混淆，再具体调整主语和导语。",
      rubric: [
        [
          "Phát âm từ hoàn chỉnh 薄雾, ngắt theo nhượng bộ/chuyển đề; không chấm máy.",
          "Deliver complete 薄雾 and relation-aware pauses without claiming machine scoring.",
          "读完整薄雾，按让步转题停顿，不称机器评分。",
        ],
        [
          "Trình bày dẫn hai câu là bài tập mình, không thêm đồng ý hay đã duyệt.",
          "Present two sentences as your practice, without invented agreement or approval.",
          "两句标自己练习，不增同意或已批。",
        ],
        [
          "Chỉ căn cứ động tác, chủ ngữ, từ nối, giữ sở thích khác và câu hỏi.",
          "Explain gestures, subjects and connectives, preserving preference and questions.",
          "解释动作主语连接，保不同偏好疑问。",
        ],
        [
          "Mời cách đọc có chữ làm căn cứ và bước kiểm đề nghị; chưa có kết quả.",
          "Invite a wording-based alternative and proposed check without outcomes.",
          "邀有文字依据读法及待做检查，无结果。",
        ],
      ],
    },
    review: [
      [
        "Không nhìn bài, kể bước đọc của Châu và một câu còn dè dặt; thuật sở thích bạn mà không thêm đổi lời.",
        "Without the text, recall Zhou's change and a remaining reservation; report the friend's unchanged preference.",
        "不看文说周闻转折与保留，转述朋友偏好不增改口。",
      ],
      [
        "Viết một lời bình giả định khác, đánh dấu nhượng bộ/chứng cứ/chuyển đề. Rút còn hai câu cho người mới rồi kiểm chủ ngữ, không xoá lập trường để tiết kiệm chữ.",
        "Write another fictional review, mark concession/evidence/topic change, shorten to two newcomer sentences and check subjects without deleting stance for brevity.",
        "写另一虚构评论标让步依据转题，缩两句新读者版并检主语，不为省字删立场。",
      ],
    ],
    sources: [
      {
        title: "Zdic readings: 薄 báo/bó/bò",
        url: "https://www.zdic.net/hans/薄",
      },
      {
        title: "Zdic lexical reference: 一唱一和",
        url: "https://www.zdic.net/hans/一唱一和",
      },
      {
        title: "Zdic lexical reference: 反诘",
        url: "https://www.zdic.net/hans/反诘",
      },
    ],
  },
  {
    title: [
      "Tổng kết: biên tập dự án nghe và đọc nhiều nguồn",
      "Capstone: editing a multi-source listening and reading project",
      "综合任务：多源听读项目的编辑",
    ],
    paragraphs: [
      [
        "以下是虚构项目“河岸听读”的四份材料，均为本课原作。来源甲为策划札记，乙为作者来信，丙为试读记录，丁为参加者短评。团队想把五篇短诗中的两篇配成文字与朗读页，让新读者比较声音和纸面停顿。材料中的计划、意见与结果层次不同，综合时要保留各自对象，不能用一份替另一份回答。",
        "Dưới đây là bốn tư liệu của dự án giả định Nghe đọc bờ sông, đều là nguyên tác cho bài: A là ghi chép kế hoạch, B là thư tác giả, C là hồ sơ đọc thử, D là nhận xét ngắn của người tham gia. Nhóm muốn chọn hai trong năm bài thơ ngắn làm trang chữ và đọc thành tiếng, giúp người mới so tiếng với ngắt trên giấy. Kế hoạch, ý kiến, kết quả có cấp và đối tượng khác nhau; tổng hợp phải giữ mỗi loại, không lấy một phần trả lời thay phần khác.",
        "Four original fictional documents concern Riverside Listening and Reading: a planning note, an author's letter, a trial record and a participant's comment. The team wants text-and-recitation pages for two of five short poems, enabling newcomers to compare sound with printed pauses. Plans, opinions and results have distinct subjects and statuses. Synthesis must preserve those differences rather than make one document answer a question addressed only in another.",
      ],
      [
        "来源甲记下策划者的想法：诗《桥的两侧》里，叙述者说我把一句话留在桥上，让水声替它走远。读者可以把留理解为停顿，也可以联系后句理解为另一种传递，不必只有一种答案。朗读若把替它读得过重，可能让水声像确定的代言人；若一味放轻，又可能掩去这层关系。",
        "Nguồn A ghi suy nghĩ người lập kế hoạch: trong thơ Hai bên cầu, người kể nói tôi để một câu trên cầu, để tiếng nước đưa nó đi xa. Độc giả có thể hiểu để là ngừng, hoặc gắn câu sau là cách chuyển đi khác, không cần duy nhất một đáp án. Nếu đọc 替它 quá nặng có thể làm tiếng nước như người phát ngôn chắc chắn; nếu luôn làm nhẹ có thể che quan hệ. Đây là khả năng diễn giải và cách thể hiện, không phải ghi âm đã thử hay chủ ý tác giả đã xác nhận.",
        "The planner quotes The Bridge's Two Sides: a speaker leaves a sentence on a bridge for water sounds to carry away. Leaving may suggest a pause or, with the next clause, another mode of transmission; interpretation need not be singular. Strong stress on 替它 could make the water a certain spokesperson, while consistently light delivery could obscure the relation. These are interpretive possibilities, not tested recordings or established authorial intent.",
      ],
      [
        "札记据此提出，先保留纸面分行，再给一段可暂停的朗读，旁注用问句邀请回到词。周五想完成选段和署名核对，之后才讨论公开日期；尚未决定声音版本，也没有承诺所有诗都上线。策划者愿意组织比较，不等于已经取得作者同意，更不等于每个读者都会因声音而理解得更深。",
        "Ghi chép đề xuất giữ dòng trên giấy rồi thêm đoạn đọc có thể dừng, chú bên dùng câu hỏi mời về từ. Thứ Sáu nhóm muốn xong chọn đoạn và so tên tác giả, sau đó mới bàn ngày công bố; chưa chọn bản âm hay hứa đưa mọi thơ lên. Sẵn sàng tổ chức so sánh không bằng đã có đồng ý tác giả, cũng không bảo đảm mỗi độc giả hiểu sâu hơn nhờ tiếng. Mốc thứ Sáu là mục tiêu chuẩn bị hai việc, không phải đã công bố hay ngày mở chắc chắn.",
        "The note proposes retaining lineation, adding pausable recitation and using questions in side notes to return readers to words. Selection and credit checks are targeted for Friday, before discussion of a public release date. Neither voice version nor publication of every poem is decided. Willingness to organize comparison establishes neither author consent nor deeper understanding for every reader. Friday is a preparation target, not a confirmed or completed launch.",
      ],
      [
        "来源乙是作者许禾的信：我同意团队在这次项目中使用我写的两篇，条件是署名清楚、选段不删转折句，录音稿请先给我看。其他三篇出自不同作者，我不能替他们答应。我欢迎读者有不同解读，不过不希望旁注写成作者唯一想说什么。信没有交代录音稿已送达或已获确认。",
        "Nguồn B là thư tác giả Hứa Hòa: tôi đồng ý nhóm dùng hai bài mình viết trong dự án này với điều kiện tên rõ, đoạn chọn không cắt câu chuyển ý, kịch bản thu gửi tôi xem trước. Ba bài kia của tác giả khác, tôi không thể nhận thay họ. Tôi hoan nghênh cách hiểu khác nhưng không muốn chú viết thành tác giả duy nhất muốn nói gì. Thư không nêu bản thu đã gửi hoặc xác nhận. Cần giữ đồng ý có điều kiện, không biến điều kiện thành đã làm xong.",
        "Author Xu He permits use of two works in this project conditional on clear credit, retained turning sentences and prior review of the recording script. Three other works belong to different authors whom Xu cannot represent. Different interpretations are welcome; side notes should not prescribe a sole authorial meaning. The letter reports neither delivery nor confirmation of the script. Its conditional permission cannot be summarized as fulfilled preparation or consent covering all five poems.",
      ],
      [
        "来源丙记录一次内部试读：六人看同一页文字并听同一版朗读，随后四人说能辨出何处是诗句、何处是旁注；另两人的这一项回答没有记下。没有设置只看文字的组，也没测诗意理解或以后记忆。四比六可以说明本次有记录的辨别报告，不能说其余两人答错，更不能算出声音使理解提高多少。",
        "Nguồn C ghi một lần đọc thử nội bộ: sáu người xem cùng trang và nghe cùng bản đọc, sau đó bốn nói phân biệt được đâu thơ đâu chú; câu trả lời mục ấy của hai người khác không được ghi. Không có nhóm chỉ nhìn chữ, cũng không đo hiểu ý thơ hay nhớ về sau. Bốn trên sáu mô tả báo cáo phân biệt được ghi lần này, không có nghĩa hai người sai và không tính được tiếng làm hiểu tăng bao nhiêu. Tự báo phân biệt cũng không tự thành điểm kiểm chứng.",
        "The internal trial gives six people one text page and recitation version. Four report distinguishing poem from side note; the other two responses to that item are unrecorded. There is no text-only group and no measurement of poetic understanding or later memory. Four of six describes recorded distinction reports in this session, not two incorrect answers or an effect size for sound improving understanding. Self-report is also distinct from an independently scored identification task.",
      ],
      [
        "来源丁是其中一人的短评：我第一次只看诗句，觉得留在桥上是在停住。听后再看，我又想到水声会把话带走，但不想放弃最初的读法。旁注问是哪两个动词让你这样想，我便回看留与走。短评展示一次读法扩展，与丙的辨别项目有关联却不相同，也不是六个人共同的感受。",
        "Nguồn D là nhận xét một người trong nhóm: đầu chỉ xem câu thơ, tôi thấy để trên cầu là dừng. Nghe rồi nhìn lại, tôi nghĩ tiếng nước mang lời đi, nhưng không muốn bỏ cách đọc ban đầu. Chú hỏi hai động từ nào khiến nghĩ vậy, tôi về xem 留 và 走. Lời bình cho thấy một lần mở rộng cách đọc, liên quan nhưng khác mục phân biệt của C; không là cảm giác chung sáu người. Trình tự nghe sau nhìn không riêng nó chứng minh nguyên nhân.",
        "One participant first reads leaving on the bridge as stopping. After listening and rereading, carrying words away becomes another possibility without abandoning the first reading. A side-note question about two verbs prompts a return to 留 and 走. This comment illustrates one interpretive expansion, related to but different from the trial's distinction item. It is neither six people's shared feeling nor proof that listening alone caused the change.",
      ],
      [
        "团队的一份宣传草稿却说：五篇都已获授权，周五公开；试读证明声音让每个人掌握唯一诗意，旁注可以省掉。草稿同时跨过数量、时间、指标和解释四道界线。修正不应抹掉已获得的两篇条件性同意，或否认短评的价值；要把真实进展与尚待确认的事并列，让新读者知道项目能邀请什么。",
        "Nháp quảng bá của nhóm lại nói: cả năm đã được phép, công bố thứ Sáu; đọc thử chứng minh tiếng làm mọi người nắm ý thơ duy nhất, có thể bỏ chú. Nháp vượt ranh số lượng, thời gian, chỉ tiêu và cách hiểu. Sửa không nên xoá đồng ý có điều kiện hai bài đã nhận hay phủ nhận giá trị lời bình. Đặt tiến triển thật cạnh phần chờ xác nhận để người mới biết dự án mời họ làm gì. Không đổi mọi khẳng định sai thành không có chút tiến triển.",
        "A publicity draft claims all five works authorized for Friday release, a trial proving sound gives everyone the sole poetic meaning, and side notes unnecessary. It crosses boundaries of quantity, time, measurement and interpretation. Correction should retain genuine conditional consent for two works and the participant comment's value. Present real progress alongside pending confirmation so newcomers understand the invitation, without turning exaggerated success into a claim that nothing useful has happened.",
      ],
      [
        "面向团队的备忘可按用途统筹：以甲说明选段与声音的讨论方向，以乙列出这两篇的使用条件，以丙写清六人、四份记录和未测项目，再用丁举出一种有文字依据的读法。每条后面标明来源，遇到矛盾先查对象是否相同。不要把一个人的读法当统计结论，也别让授权信替代声音比较。",
        "Có thể tổ chức bản nhớ cho nhóm theo mục đích: A giải thích hướng bàn chọn đoạn và tiếng, B liệt điều kiện dùng hai bài, C ghi sáu người, bốn báo cáo cùng mục chưa đo, D nêu một cách đọc có từ làm căn cứ. Gắn nguồn sau từng mục; khi thấy mâu thuẫn kiểm đối tượng có cùng không trước. Không lấy cách đọc cá nhân làm kết luận thống kê, không lấy thư đồng ý thay thử tiếng. Cũng không dùng hồ sơ đọc thử để cấp phép tác phẩm.",
        "A team memo can coordinate by purpose: A supplies selection and voice questions, B the two works' conditions, C six participants, four reports and unmeasured outcomes, and D a text-grounded interpretation. Attribute each item and check whether apparently conflicting statements concern the same object. An individual's reading is no statistical conclusion; permission letters do not compare voice versions, and trial reports cannot grant permission to use other works.",
      ],
      [
        "下一步可先核实选段、署名与录音稿递交情况，再讨论是否需要比较不同停顿和只有文字的条件。若收反馈，要分别问辨别、解读根据与使用感受，不把三者挤成一个好不好。至于其余作者与公开日期，需另行确认。这个顺序是学习者可提出的方案，不是材料报告的已完成决定。",
        "Bước tiếp có thể so đoạn, tên và tình trạng gửi bản thu trước, rồi bàn có cần so ngắt khác và điều kiện chỉ chữ không. Nếu nhận phản hồi, hỏi riêng phân biệt, căn cứ cách hiểu và cảm nhận sử dụng, không nén ba điều thành tốt không. Còn tác giả khác và ngày công bố phải xác nhận riêng. Thứ tự này là phương án học viên có thể đề nghị, chưa thành quyết định đã hoàn thành được tư liệu kể; không bịa người được giao hay hạn họ đã nhận.",
        "Possible next steps are checking excerpts, credit and script delivery, then considering comparisons of pauses and text-only conditions. Feedback can separately ask about distinction, interpretive grounds and usability rather than collapse them into good or bad. Other authors and release timing need separate confirmation. This sequence is a learner's proposal, not a completed decision reported by the documents, nor authority to invent assigned owners or their accepted deadlines.",
      ],
      [
        "给公众的两句简介则可突出阅读邀请：项目尝试让纸面与声音相互参照，欢迎读者从留与走等具体词提出解释。两篇已有条件性同意，选段、录音稿及公开安排仍在核对。表达既可以吸引人，也可以诚实；精细综合不是把所有材料压成同一句肯定，而是让不同证据在合适的位置发挥作用。",
        "Lời giới thiệu hai câu cho công chúng có thể nhấn lời mời đọc: dự án thử cho giấy và tiếng tham chiếu nhau, hoan nghênh giải thích từ từ cụ thể như 留 và 走. Hai bài có đồng ý kèm điều kiện, việc chọn đoạn, bản thu và công bố còn đối chiếu. Diễn đạt có thể vừa hấp dẫn vừa thành thật. Tổng hợp tinh tế không ép tất cả vào cùng câu khẳng định mà đặt chứng cứ khác nhau đúng chỗ; người đọc vẫn có quyền giữ hoặc phát triển cách hiểu có căn cứ.",
        "A two-sentence public introduction can invite comparison between page and sound and interpretations grounded in words such as 留 and 走. It can then state conditional consent for two works while excerpts, script and public arrangements remain under checking. Attraction and honesty can coexist. Precise synthesis gives different evidence appropriate roles instead of compressing every document into one confident claim, leaving readers room to retain or develop interpretations grounded in the text.",
      ],
    ],
    explanation: [
      "Tổng hợp bốn loại nguồn cho bản nhớ nội bộ và dẫn công chúng: xác định giọng thơ, điều kiện hai bài, bốn phản hồi và cách đọc cá nhân. Dùng 据…所述 đánh dấu nguồn, 在…尚未…之前 giữ thứ tự và phần chờ. Tự đề xuất bước kiểm, không biến kế hoạch thành kết quả.",
      "Synthesize four genres for an internal memo and public lead: poetic voice, conditional permission, four reports and individual interpretation. 据…所述 attributes; 在…尚未…之前 retains sequence and pending conditions. Propose checks without turning plans into outcomes.",
      "为团队备忘与公众简介综合四类来源：诗的声音、两篇条件同意、四份报告与个人解读。据所述标来源，在尚未之前保顺序及待定。提出核对而不把计划写成结果。",
    ],
    objectives: [
      [
        "Lập bảng nguồn, đối tượng, đã có/chờ, dùng mỗi chứng cứ đúng nhiệm vụ.",
        "Map sources, objects and established/pending status; use each for its proper task.",
        "列来源对象及已有待定，各种依据用于相应任务。",
      ],
      [
        "Giải thích 留／走 cùng ngắt/nhấn như khả năng đọc; không áp một ý thơ.",
        "Explain 留/走 and pauses/stress as reading possibilities without imposing one meaning.",
        "讲留走与停顿重音为读法可能，不强定单一诗意。",
      ],
      [
        "Viết tổng hợp và nói dẫn hai câu, sửa quảng bá rồi đề xuất kiểm tra cụ thể.",
        "Write a synthesis and deliver a two-sentence lead, repairing publicity and proposing concrete checks.",
        "写综合并讲两句简介，改宣传并提具体检查。",
      ],
    ],
    points: [
      {
        title: [
          "Gắn nguồn với 据…所述",
          "Attributing with 据…所述",
          "据所述：标来源与范围",
        ],
        explanation: [
          "据…所述 báo điều theo nguồn đã nêu, không tự bảo đảm đúng mọi mặt. Cần viết đúng ai, điều gì và phạm vi: thư tác giả chỉ hai bài của người ấy, hồ sơ là bốn báo cáo trong sáu người. Khi chuyển từ mô tả sang đề nghị của mình, đổi dấu chủ ngữ để không gán người nguồn đã quyết.",
          "据…所述 attributes a report rather than guaranteeing universal truth. Name source, object and scope: the letter concerns the author's two works, the trial four reports among six people. When moving to your recommendation, mark your own voice instead of inventing a source decision.",
          "据所述标信息来源，不自动保证全面正确。须写谁、何事和范围：作者信限其两篇，试读为六人中四份报告。转自己的建议要换主体，别伪造来源已决定。",
        ],
        examples: [
          [
            "据许禾信中所述，两篇的使用仍有条件。",
            "Jù Xǔ Hé xìn zhōng suǒ shù, liǎng piān de shǐyòng réng yǒu tiáojiàn.",
            "Theo thư Hứa Hòa, dùng hai bài vẫn có điều kiện.",
            "According to Xu He's letter, use of the two works remains conditional.",
          ],
          [
            "据试读记录所述，诗意理解并未测量。",
            "Jù shìdú jìlù suǒ shù, shīyì lǐjiě bìng wèi cèliáng.",
            "Theo hồ sơ đọc thử, chưa đo hiểu ý thơ.",
            "According to the trial record, poetic understanding was not measured.",
          ],
        ],
      },
      {
        title: [
          "Thứ tự với 在…尚未…之前",
          "Sequencing with 在…尚未…之前",
          "在尚未之前：保待完成条件",
        ],
        explanation: [
          "Cấu trúc nói trạng thái chưa thực hiện làm ranh cho hành động hoặc lời nói. Trước khi kịch bản chưa xác nhận thì đừng bảo đã đủ để công bố. Nó không cấm mọi chuẩn bị song song, cũng không cho biết ai chịu trách nhiệm hay bao giờ sẽ xong; cần theo thư và đề nghị thực.",
          "The construction treats an unfinished condition as a boundary for action or wording. Before script confirmation, do not announce everything ready for publication. It does not ban every parallel preparation or establish an owner or completion date; interpret it with the actual letter and proposal.",
          "以尚未完成状态作行为或表达边界。录音稿未确认前别称公开已齐备；不禁止一切并行准备，也不确定负责人或完成日。要结合来信与实际建议理解。",
        ],
        examples: [
          [
            "在录音稿尚未确认之前，不宜宣布准备全部完成。",
            "Zài lùyīnggǎo shàng wèi quèrèn zhīqián, bù yí xuānbù zhǔnbèi quánbù wánchéng.",
            "Trước khi xác nhận bản thu, không nên tuyên bố chuẩn bị xong hết.",
            "Before the script is confirmed, do not announce all preparation complete.",
          ],
          [
            "在其余作者尚未回应之前，简介只写已有同意的范围。",
            "Zài qíyú zuòzhě shàng wèi huíyìng zhīqián, jiǎnjiè zhǐ xiě yǐ yǒu tóngyì de fànwéi.",
            "Trước khi tác giả còn lại trả lời, giới thiệu chỉ ghi phạm vi đã đồng ý.",
            "Before the other authors respond, state only the scope of existing consent.",
          ],
        ],
      },
    ],
    vocabulary: [
      [
        "统筹",
        "tǒngchóu",
        "sắp xếp tổng thể nhiều phần",
        "coordinate as a whole",
        "通盘安排各部分",
      ],
      ["札记", "zhájì", "ghi chép ngắn", "notes", "随事记录的短文"],
      ["分行", "fēnháng", "chia dòng văn bản", "lineation", "文字分成各行"],
      ["旁注", "pángzhù", "chú bên văn bản", "side note", "正文旁的注解"],
      [
        "代言",
        "dàiyán",
        "nói thay hoặc đại diện lời",
        "speak on behalf of",
        "代他人表达",
      ],
      ["选段", "xuǎnduàn", "đoạn được chọn", "selected excerpt", "选取的片段"],
      ["署名", "shǔmíng", "ghi tên tác giả", "author credit", "写明作者姓名"],
      ["转折", "zhuǎnzhé", "bước đổi quan hệ ý", "turn", "意思方向的变化"],
      ["递交", "dìjiāo", "gửi nộp", "submit", "送交"],
      ["辨别", "biànbié", "phân biệt", "distinguish", "区分不同事物"],
      [
        "诗意",
        "shīyì",
        "ý hoặc cảm nghĩa thơ",
        "poetic meaning",
        "诗所传达的意味",
      ],
      [
        "参照",
        "cānzhào",
        "tham chiếu để xem xét",
        "refer to for comparison",
        "参看比较",
      ],
      ["指标", "zhǐbiāo", "mục cụ thể để đo xét", "indicator", "具体考察项目"],
      ["层次", "céngcì", "cấp độ phân biệt", "level or layer", "区别的层面"],
      [
        "授权",
        "shòuquán",
        "cho quyền theo phạm vi",
        "authorization",
        "给予特定权限",
      ],
      ["核实", "héshí", "kiểm tra đúng tình trạng", "verify", "查证实际情况"],
      ["归还", "guīhuán", "trả lại", "return something", "把东西还回"],
      [
        "重音",
        "zhòngyīn",
        "âm hoặc phần được nhấn",
        "stress",
        "读音中的突出部分",
      ],
    ],
    questions: [
      [
        "甲对诗句与声音怎样定位？",
        [
          "提出不同读法与声音可能影响，未定唯一诗意",
          "确认水声代表作者唯一意思",
          "记录朗读已让每个人更理解",
        ],
        0,
        "甲为讨论方向，留与走可支持不同读法，声音可能影响未验证。",
      ],
      [
        "乙的同意适用于什么？",
        [
          "其他作者的所有诗",
          "许禾两篇且保署名转折、先看录音稿",
          "五篇无条件公开",
        ],
        1,
        "同意限定作者自己的两篇与条件，不能代其他作者答应。",
      ],
      [
        "丙的四比六可以说明什么？",
        [
          "两人答错辨别",
          "声音提高诗意理解四分之六",
          "六人中四份有记录的辨别报告",
        ],
        2,
        "其余回答未记，报告不是诗意测量或独立辨别得分。",
      ],
      [
        "丁的价值较合适怎样写？",
        [
          "一个人由词展开读法，仍保留初读方向",
          "六人都变成同一解读",
          "单独证明声音造成理解增长",
        ],
        0,
        "个人评论给出留走依据，不作群体统计或单一原因证据。",
      ],
      [
        "周五在甲中是什么？",
        [
          "五篇已经公开的日期",
          "选段与署名核对的目标，公开日随后讨论",
          "所有录音已经确认的期限",
        ],
        1,
        "周五目标两项准备，不把讨论顺序改成发布完成。",
      ],
      [
        "改宣传并提出下一步应怎样做？",
        [
          "删掉真实同意与评论才能谨慎",
          "用乙代替声音比较，丙代替授权",
          "保真实进展，分源核条件与指标并标自己的建议",
        ],
        2,
        "修夸大不抹进展；各种来源不能越权回答，下一步尚是方案。",
      ],
    ],
    typing: [
      "按词块组成一句：录音稿尚未确认／准备全部完成／之前／不宜宣布／在（加标点）。",
      "在录音稿尚未确认之前，不宜宣布准备全部完成。",
      "保未完成状态与不宜宣布的关系，不变成准备已经齐备。",
    ],
    pronunciation: [
      [
        "重读诗句、突出重音",
        "chóngdú shījù, tūchū zhòngyīn",
        "重读 ở đây là đọc lại, chóng; 重音 là nhấn, zhòng. ch bật hơi rõ, zh ít bật hơn; giữ đuôi ong, không thêm âm sau g. Trước nói hãy nêu nghĩa rồi luyện cặp; câu 重读 có thể đổi nghĩa theo văn cảnh, không chấm một âm cho mọi nơi.",
        "重读 here means reread, chóng; 重音 is stress, zhòng. Aspirated ch contrasts with less aspirated zh; retain final ong without an extra sound after g. Name the meaning before practice: 重读 changes reading with context, so one pronunciation does not fit every use.",
        "这里重读是再读chóng，重音用zhòng。ch送气，zh较少；保ong韵尾不在g后添音。先明义再练，重读可随语境变义，别处不能一律判同音。",
      ],
      [
        "归还原稿、还未确认",
        "guīhuán yuángǎo, hái wèi quèrèn",
        "归还 đọc huán có u chuyển sang an; 还未 đọc hái, nguyên âm đi về i. Luyện trả bản thảo và chưa xác nhận như hai ý riêng. Khi báo trạng thái, nghe rõ 还未 và tên việc, ngắt trước đề nghị của mình; không nói như việc đã xong.",
        "归还 has huán, with u moving into an; 还未 has hái, its vowel moving toward i. Practise returning a draft and not-yet-confirmed status as separate meanings. Make 还未 and its task audible and pause before your recommendation rather than deliver pending work as completed.",
        "归还huán由u过渡到an，还未hái韵向i。分别练归还原稿与未确认两义。汇报让还未及任务听清，个人建议前停顿，不把待办读成已完成。",
      ],
    ],
    writing: {
      prompt: [
        "Viết 350–700 chữ Hán: tổng hợp bốn nguồn cho nhóm, sửa quảng bá thành hai câu công chúng rồi đề xuất thứ tự kiểm. Dùng 据…所述 và 在…尚未…之前; phân giọng thơ, số liệu/giới hạn, điều kiện hai bài, việc chờ và đề nghị mình.",
        "Write 350–700 Han: synthesize all four sources for the team, repair publicity into two public sentences and propose a checking sequence. Use 据…所述 and 在…尚未…之前; distinguish poetic voice, numerical limits, conditional consent, pending work and your recommendation.",
        "写350至700汉字综合四源给团队，改两句公众简介并提核对顺序。用据所述及在尚未之前，分诗的声音、数字限制、两篇条件同意、待办和个人建议。",
      ],
      model:
        "甲提出文字分行与声音停顿的比较方向，留与走可以引出不同读法，不必固定唯一诗意。乙是另一种依据：据许禾信中所述，同意限于他写的两篇，须清楚署名、保留转折句并先送录音稿。其余三篇不能由他代答，材料也未报录音稿已确认。周五是甲的选段和署名核对目标，不是公开日。\n\n丙有六名试读者，其中四人报告能辨别诗句与旁注，另两项回答未记，不能算作答错。没有文字单独组，也未测诗意或记忆，故不能量化声音的理解效果。丁给出一人从留到走扩展解释的过程，同时保留初读方向；这有具体词依据，却不是全体共同结果。\n\n两句简介可写：河岸听读尝试让纸面与声音相互参照，邀请读者从具体词提出解释。两篇已有条件性同意，选段、录音稿和公开安排仍在核对。对团队，我建议先核选段署名及递交状态，再分辨别、解释依据与使用感受来设计反馈，另问其余作者及公开日。在录音稿尚未确认之前，不宜宣布准备全部完成。这是我的方案，未有执行或比较结果。",
      rubric: [
        [
          "Gắn đủ bốn nguồn đúng đối tượng/loại; giọng thơ giữ cách hiểu có từ.",
          "Attribute all four sources by object/genre and retain word-grounded poetic possibilities.",
          "四源标对象种类，保有词依据诗的读法。",
        ],
        [
          "Sáu/bốn/hai chưa ghi đúng; không coi báo cáo là điểm hiểu, tăng hay nhân quả.",
          "Keep six/four/two-unrecorded correct without comprehension scores, gains or causality.",
          "六四二未记正确，不报理解分提高或因果。",
        ],
        [
          "Dẫn hai câu hấp dẫn đúng trạng thái, giữ hai bài có điều kiện và mốc chuẩn bị.",
          "Give two inviting, accurate sentences retaining conditional two-work consent and preparation target.",
          "两句吸引且准确，保两篇条件同意及准备目标。",
        ],
        [
          "Dùng hai cấu trúc đúng, đề nghị kiểm cụ thể là của mình, chưa xong.",
          "Use both structures correctly and label concrete checks as your unperformed proposal.",
          "两结构正确，具体检查标自己未做建议。",
        ],
      ],
    },
    speaking: {
      prompt: [
        "Chuẩn bị 350–700 chữ Hán trình bày trước nhóm: nêu cơ hội đọc thơ, giới hạn từng nguồn, dẫn hai câu và ba bước đề nghị. Phân đọc lại/nhấn, trả bản/chưa xác nhận; mời người nghe nhắc phạm vi và đề xuất cách đọc có căn cứ.",
        "Prepare 350–700 Han for the team: present the poetic opportunity, each source's limit, two public sentences and three proposed steps. Distinguish rereading/stress and return/not-yet-confirmed; invite scope restatement and an evidenced reading.",
        "为团队备350至700汉字，讲诗的机会、各源限度、两句简介和三步建议。辨再读重音、归还还未，邀复述范围及有据读法。",
      ],
      model:
        "各位，河岸听读有一个值得保留的邀请：从纸面分行和声音停顿，重新看诗里的留与走。甲讨论怎样读，不是宣布作者只有一种意思。丁的一位读者也没有放弃最初的停住，而在听后想到另一种传递。我们可以重读诗句，比较重音的位置，让解释回到词，而不用先规定大家都得到同一答案。\n\n据乙所述，两篇已有许禾的条件性同意，选段不能删转折，署名须清楚，录音稿还未报告确认。其余三篇和公开日不能一起推定。丙的六人中四份辨别报告是本次进展，另两项未记；没有独立理解评分，也无文字单独比较。请不要把四比六读成理解增幅。\n\n对公众我拟两句：项目尝试让文字与声音相互参照，邀请读者提出有词依据的解释。两篇已有条件性同意，选段、录音稿与公开安排仍在核对。接着我建议三步：先核选段署名和递交状态，再分开反馈项目，最后另行问其余作者和公开日期。在这些条件尚未确认之前，别宣布全部齐备。请同伴复述两篇范围与周五目标，再给一处不同停顿的理由。这是待讨论方案，不是团队已经执行的决定。",
      rubric: [
        [
          "Nói rõ chóng đọc lại/zhòng nhấn, hái chưa; ngắt trạng thái và đề nghị.",
          "Distinguish chóng rereading/zhòng stress and hái pending status, pausing before recommendations.",
          "辨chóng再读zhòng重音hái未定，状态建议分停。",
        ],
        [
          "Giữ cơ hội thơ và lời bình cá nhân, không áp cùng nghĩa cho mọi người.",
          "Retain poetic opportunity and the individual comment without imposed group meaning.",
          "保诗的机会与个人评语，不强全体同义。",
        ],
        [
          "Thuật đúng hai bài/điều kiện, sáu/bốn/chưa ghi, mốc thứ Sáu.",
          "Accurately report two-work conditions, six/four/unrecorded and Friday's target.",
          "两篇条件六四未记及周五目标准确。",
        ],
        [
          "Dẫn hai câu, bước kiểm của mình và mời nhắc phạm vi; không giả quyết định.",
          "Deliver two sentences and your proposed checks, inviting restatement without invented decisions.",
          "两句及自己检查方案，邀复述不假定已决。",
        ],
      ],
    },
    review: [
      [
        "Không nhìn nguồn, ghép mỗi tư liệu với việc nó có thể trả lời và một việc không thể trả lời. Kể số sáu/bốn và phần hai không được ghi.",
        "Without sources, match each document to a question it can and cannot answer; recall six/four and the two unrecorded responses.",
        "不看源配各自能答与不能答问题，复述六四及二项未记。",
      ],
      [
        "Tự làm một hồ sơ giả định gồm kế hoạch/thư/hồi đáp cá nhân/số liệu. Viết bản nhớ và hai câu công chúng, đổi thứ tự theo người nhận rồi so nguồn, trạng thái, mẫu số, đại từ.",
        "Create a fictional plan/letter/comment/numerical record. Write a memo and two public sentences, reorder for each audience and check sources, status, denominators and referents.",
        "自编计划信评数据四类虚构档案，写备忘两句公众版，按对象换顺序并检来源状态分母指代。",
      ],
    ],
    sources: [
      {
        title: "Zdic readings: 重 chóng/zhòng",
        url: "https://www.zdic.net/hans/重",
      },
      {
        title: "Zdic readings: 还 huán/hái",
        url: "https://www.zdic.net/hans/还",
      },
      {
        title: "Zdic lexical reference: 统筹",
        url: "https://www.zdic.net/hans/统筹",
      },
    ],
  },
];
export const course: Course = {
  id: "zh-9",
  language: "zh",
  level: "Chinese 9",
  lessonCount: 10,
  script: "Simplified",
  title: {
    vi: "Tiếng Trung 9: tư duy và diễn đạt tinh tế",
    en: "Mandarin 9: precision and rhetorical judgment",
    zh: "中文9级：精细思辨与表达",
  },
  description: {
    vi: "Mười bài văn bản dài, suy luận, tổng hợp nguồn và giao tiếp theo văn cảnh với nhiệm vụ viết, nói và chuyển ý.",
    en: "Ten sustained units in inference, attributed synthesis and context-sensitive communication, with writing, speaking and mediation tasks.",
    zh: "十个持续阅读单元，训练推理、注明来源的综合与语境得体表达，配写作、口语及意义转述任务。",
  },
};
export const lessons: ContentLesson[] = definitions.map((d, index) => {
  const id = `zh-9-${String(index + 1).padStart(2, "0")}`;
  const text = d.paragraphs.map(([zh]) => zh).join("\n\n");
  return {
    id,
    courseId: course.id,
    title: l(d.title),
    skill: "reading",
    level: 9,
    position: index + 1,
    version: 1,
    minutes: 60,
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
      band: "Chinese 9",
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
        minLength: 350,
        maxLength: 700,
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
        ...(d.sources ?? []),
      ],
    },
  };
});
