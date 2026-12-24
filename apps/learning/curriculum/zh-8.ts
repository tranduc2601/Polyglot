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
      "Phòng chờ: thời gian kể và điểm nhìn",
      "The waiting room: narrative time and perspective",
      "候车室：叙述时间与视角",
    ],
    explanation: [
      "Đọc truyện cần tách thứ tự kể khỏi thời gian sự kiện và ý nghĩ một nhân vật khỏi lời khuyên của tác giả. Dùng 与…相较 để đối chiếu giọng kể, 未尝不是 để đề xuất cách hiểu có căn cứ mà vẫn mở cho cách đọc khác.",
      "Distinguish narrative order from event chronology and a character's thought from authorial advice. Use 与…相较 to contrast voices and 未尝不是 to offer a grounded reading that leaves alternatives open.",
      "阅读小说须区分叙述顺序与事件时间，也区分人物想法与作者主张。用“与……相较”比较不同口吻，以“未尝不是”提出有依据而不排他的理解。",
    ],
    objectives: [
      [
        "Lập hai trình tự riêng cho sự kiện và lời kể, giữ thời điểm chưa được nêu.",
        "Construct separate event and narrative sequences, retaining unstated timing.",
        "分别排列事件时间和叙述顺序，保留文本未交代的时点。",
      ],
      [
        "Xác định người nghĩ, người nói và người quan sát trước khi suy luận cảm xúc.",
        "Identify thinkers, speakers and observers before inferring feelings.",
        "先辨认思想、话语和观察的归属，再推论情绪。",
      ],
      [
        "Viết lời bình có trích dẫn và giới thiệu thảo luận không biến hành động thành kết quả chắc chắn.",
        "Write an attributed commentary and lead a discussion without turning action into a guaranteed outcome.",
        "写有引文的评论并主持讨论，不把行动直接写成确定结果。",
      ],
    ],
    points: [
      {
        title: [
          "Đối chiếu giọng điệu bằng 与…相较",
          "Comparing voices with 与…相较",
          "用“与……相较”对照口吻",
        ],
        explanation: [
          "与…相较 xác định đối tượng dùng làm mốc so sánh; vế chính nêu khác biệt cụ thể. Cần so sánh cùng phương diện, chẳng hạn mức chắc chắn, và dẫn lời chứng minh; nó không tự khẳng định bên nào đúng trong mọi việc.",
          "与…相较 establishes a comparison point; the main clause identifies a particular difference. Compare the same dimension, such as certainty, and cite supporting wording. The construction does not declare one side right in every respect.",
          "“与……相较”标明比较的参照，主句指出具体差别。应比较同一方面，如判断的确定程度，并给出措辞依据；这个结构本身并不宣布某一方在所有问题上都正确。",
        ],
        examples: [
          [
            "与评论相较，叙述者的口吻更有保留。",
            "Yǔ pínglùn xiāngjiào, xùshùzhě de kǒuwěn gèng yǒu bǎoliú.",
            "So với bài bình, giọng người kể dè dặt hơn.",
            "Compared with the review, the narrator's tone is more qualified.",
          ],
          [
            "与当年的拖延相较，寄信呈现了行动上的变化。",
            "Yǔ dāngnián de tuōyán xiāngjiào, jì xìn chéngxiàn le xíngdòng shàng de biànhuà.",
            "So với trì hoãn năm ấy, gửi thư cho thấy thay đổi trong hành động.",
            "Compared with the earlier delay, mailing shows a change in action.",
          ],
        ],
      },
      {
        title: [
          "Cách hiểu mở với 未尝不是",
          "Offering a reading with 未尝不是",
          "用“未尝不是”提出开放的读法",
        ],
        explanation: [
          "未尝不是 là cách khẳng định dè dặt bằng phủ định kép: cũng có thể xem là, chẳng phải không là. Trong bài này nó mở một cách đọc từ dấu hiệu cụ thể, không chứng minh ý đồ tác giả duy nhất; cần nói rõ dấu hiệu và giới hạn, tránh dùng như từ trang trí cho suy đoán tùy tiện.",
          "未尝不是 affirms through a qualified double negative: it may indeed be, or it is not unreasonable to regard it as. Here it offers a reading from specific clues, not the sole authorial intention. State the grounds and limits rather than decorating an arbitrary guess.",
          "“未尝不是”以双重否定作有保留的肯定，可理解为也可以看作。这里依据具体线索提出一种读法，并非证明唯一的作者意图；应说明依据与限度，不能用它为任意猜测增添文饰。",
        ],
        examples: [
          [
            "空口袋的重量未尝不是责任感的形象表达。",
            "Kōng kǒudài de zhòngliàng wèicháng bú shì zérèngǎn de xíngxiàng biǎodá.",
            "Sức nặng của túi trống cũng có thể là hình ảnh diễn tả trách nhiệm.",
            "The weight of the empty pocket may indeed give figurative expression to responsibility.",
          ],
          [
            "寄出新信未尝不是改变的开始，却不等于已有回应。",
            "Jì chū xīn xìn wèicháng bú shì gǎibiàn de kāishǐ, què bù děngyú yǐ yǒu huíyìng.",
            "Gửi thư mới có thể là khởi đầu thay đổi, nhưng không đồng nghĩa đã được hồi đáp.",
            "Mailing the new letter may indeed begin a change, without establishing a response.",
          ],
        ],
      },
    ],
    vocabulary: [
      ["叙述", "xùshù", "kể lại sự việc", "narration", "讲述事情的经过"],
      [
        "倒叙",
        "dàoxù",
        "kể từ phần sau rồi quay về trước",
        "retrospective narration",
        "先写后发生的事，再回写过去",
      ],
      ["视角", "shìjiǎo", "điểm nhìn", "perspective", "观察和呈现事情的角度"],
      ["措辞", "cuòcí", "cách chọn lời", "wording", "表达时选择的词句"],
      [
        "隔阂",
        "géhé",
        "khoảng cách trong quan hệ",
        "estrangement",
        "关系中难以沟通的距离",
      ],
      [
        "自我辩解",
        "zìwǒ biànjiě",
        "tự biện hộ",
        "self-justification",
        "为自己的行为提出解释",
      ],
      [
        "口吻",
        "kǒuwěn",
        "giọng điệu thể hiện thái độ",
        "tone",
        "话语表现出的态度",
      ],
      [
        "赋予",
        "fùyǔ",
        "gán hoặc đem lại ý nghĩa",
        "attribute or give",
        "给予某种意义或性质",
      ],
      [
        "对照",
        "duìzhào",
        "đặt cạnh để đối chiếu",
        "contrast",
        "放在一起比较异同",
      ],
      [
        "线索",
        "xiànsuǒ",
        "dấu hiệu giúp diễn giải",
        "clue",
        "帮助理解或推断的迹象",
      ],
      [
        "悬念",
        "xuánniàn",
        "điều còn bỏ ngỏ gây chờ đợi",
        "suspense",
        "引人关注而尚未解决的问题",
      ],
      ["抹布", "mābù", "khăn lau", "cleaning cloth", "擦拭物件用的布"],
      [
        "彻底",
        "chèdǐ",
        "triệt để, hoàn toàn",
        "complete or thorough",
        "没有遗留的程度",
      ],
      ["相较", "xiāngjiào", "so sánh với", "compared with", "相互比较"],
      ["来意", "láiyì", "lý do đến", "purpose of a visit", "到来的目的"],
      [
        "照单全收",
        "zhào dān quán shōu",
        "nhận nguyên cả điều được đưa ra",
        "accept everything wholesale",
        "对提供的内容不加选择地接受",
      ],
    ],
    questions: [
      [
        "按故事事件的时间，哪一项先发生？",
        ["三年前离开候车室", "返回后擦椅子", "离开时寄出新信"],
        0,
        "离开属于三年前；叙述从返回讲起，不等于返回最早发生。",
      ],
      [
        "母亲对等找到工作再写的条件是什么态度？",
        [
          "明确同意，叙述者已说明",
          "片段未交代她认可这个条件",
          "她在新信里提出这个条件",
        ],
        1,
        "等找到工作是当年的内心辩解，不能当作母亲的同意。",
      ],
      [
        "来源乙哪项判断超出了所给结局？",
        [
          "擦椅子和寄信说明开始行动",
          "空口袋更重可联系责任感",
          "寄出新信便证明母子隔阂消除",
        ],
        2,
        "文本没有母亲收到信后的反应，还保留仍不知道。",
      ],
      [
        "为什么复述时值得提到倒叙？",
        [
          "空口袋先成疑问，旧信随后改变其意义",
          "证明时间在故事中永远停止",
          "确认新信写在返回的同一天",
        ],
        0,
        "这是阅读信息出现的顺序与效果；写信日期和时间停止都没有依据。",
      ],
      [
        "如何理解总比写自己还不知道的话强？",
        [
          "这是母亲说出的要求",
          "这是叙述者当年的自我辩解",
          "这是作者明确认可的唯一原则",
        ],
        1,
        "判断思想归属和时点，不能把人物当年的想法自动升级为作者主张。",
      ],
      [
        "哪种读书会提问最符合片段？",
        [
          "请大家猜母亲回信的准确内容",
          "请证明手抖只能是害怕",
          "哪些措辞同时支持已有行动与结果仍未知",
        ],
        2,
        "后一问可比较实际线索，不补造结局或限定唯一情绪。",
      ],
    ],
    typing: [
      "按短语组织完整句子，以“与评论相较”开头：更有保留／与评论相较／叙述者的口吻。",
      "与评论相较，叙述者的口吻更有保留。",
      "比较结构先给参照，再说明具体口吻差别；不要把比较改为绝对否定评论。",
    ],
    pronunciation: [
      [
        "抹布",
        "mābù",
        "Bài dùng chuẩn đọc phổ thông đại lục mābù cho 抹布; từ điển cũng ghi biến thể mǒbù trong mục Quốc ngữ. Đừng áp cách đọc mǒ của 抹去 thành quy tắc chung cho mọi từ. Giữ liền danh từ và ngắt theo hành động; biến thể vùng miền cần được nhận diện, không tự coi là lỗi.",
        "This lesson models mainland Mandarin mābù for 抹布; the dictionary also records mǒbù in its Guoyu entry. Do not make mǒ in 抹去 a general rule for every compound. Keep the noun together and pause by action; regional variants should be identified rather than automatically treated as errors.",
        "本课示范大陆普通话mābù；词典的国语释义另列mǒbù。不能把“抹去”的mǒ当作所有组合的规则。名词内部连读，按动作停顿；应辨认地区读法，不自动把有据的变体当作错误。",
      ],
      [
        "未尝不是",
        "wèicháng bú shì",
        "不是 khi đọc liền có 不 chuyển sang bú trước 是 thanh bốn. Chia nhịp sau toàn cụm để nghe được ý khẳng định dè dặt; đừng tách 不 thành phủ định độc lập hoặc nhấn đến mức biến cách đọc gợi mở thành kết luận duy nhất.",
        "In connected 不是, 不 becomes bú before fourth-tone 是. Keep the phrase together so its qualified affirmation is audible; isolating 不 can obscure the double negative, and excessive emphasis can overstate a proposed interpretation.",
        "连读“不是”时，不在四声“是”前读bú。把双重否定作为整体，再按分句停顿；不要孤立重读“不”，也不要把有保留的读法读成唯一结论。",
      ],
    ],
    writing: {
      prompt: [
        "Viết 280–600 chữ Hán sửa lời bình cho nhóm đọc sách. Lập thứ tự thời gian, dẫn hai cách diễn đạt, giữ nhận xét có căn cứ và sửa kết luận vượt nguồn. Dùng 与…相较 hoặc 未尝不是; kết thúc bằng một câu hỏi có thể thảo luận, không đoán kết thúc truyện.",
        "Write 280–600 Han characters revising the comment for a reading group. Establish chronology, cite two expressions, retain grounded observations and repair unsupported conclusions. Use 与…相较 or 未尝不是 and finish with a discussable question rather than an invented ending.",
        "用280—600个汉字为读书会修订评论。说明时间顺序，引用两处措辞，保留有依据的观察并修正越界结论。使用“与……相较”或“未尝不是”，以可讨论的问题结尾，不补造结局。",
      ],
      model:
        "我同意评论注意到了“空口袋更重”与“停钟、寄信”的对照。三年前，叙述者以找到工作为由推迟写信；如今把新信投入信箱，的确呈现了行动上的变化。不过，评论把这种变化说成“彻底的告别”，又据寄信断定母子隔阂消除，超过了片段提供的结局。第一人称只报告自己的动作、想法和眼前所见，不能直接交代母亲收到信后的感受。“仍不知道”恰好保留了这项限度。叙述顺序也值得保留：读者先看见空口袋，再读到三年前的旧信，因而重新理解所谓的重量。它未尝不是责任感的形象表达，却不必只有一种解释。与评论的确定口吻相较，我更愿意把结尾理解为开始承担责任，而非已经完成关系修复。守门人递抹布的帮助不等于看穿来意；手抖的原因同样没有明确写出。保留空白，不会抹掉实际寄信这一步。哪种读法更能兼顾行动与未知这两方面的线索？",
      rubric: [
        [
          "Phân biệt thời gian sự kiện và thứ tự kể; giữ ngày viết thư mới chưa rõ.",
          "Distinguish event time from narrative order and retain the unknown writing date.",
          "区分事件时间与叙述顺序，不补造新信的写作日期。",
        ],
        [
          "Dẫn ít nhất hai dấu hiệu cụ thể; không biến người kể thành người biết suy nghĩ mẹ.",
          "Use at least two specific clues without making the narrator know the mother's thoughts.",
          "至少引用两处具体线索，不让叙述者代替母亲报告思想。",
        ],
        [
          "Giữ nhận xét đúng của nguồn Ất và sửa rõ chỗ suy quá về hàn gắn, không bác toàn bộ lời bình.",
          "Retain Source B's grounded observations and precisely repair overreach about reconciliation.",
          "保留来源乙有据的观察，具体修正关系修复的越界结论，不全盘否定。",
        ],
        [
          "Dùng cấu trúc đối chiếu hoặc gợi cách đọc đúng phạm vi; câu cuối mở so sánh có căn cứ.",
          "Use comparison or a proposed reading within scope; end with a grounded comparison question.",
          "恰当地使用比较或提出读法的结构，以有据的比较问题结束。",
        ],
      ],
    },
    speaking: {
      prompt: [
        "Chuẩn bị phần mở 280–600 chữ Hán cho buổi đọc sách, rồi nói thành tiếng. Giới thiệu trình tự và điểm nhìn; đáp lại hai nhận xét của bài bình, mời người nghe đối chiếu hai dấu hiệu và nêu cách đọc khác. Phân biệt điều truyện kể với cách bạn diễn giải.",
        "Prepare a 280–600-Han-character reading-group opening and deliver it aloud. Introduce time and perspective, respond to two review claims, and invite listeners to compare two clues and offer alternatives. Distinguish narrated events from your interpretation.",
        "准备280—600个汉字的读书会开场并口头表达。介绍时间与视角，回应评论的两项判断，邀请听众比较两条线索并提出其他读法。区分故事所述与自己的解释。",
      ],
      model:
        "请先注意，我们看到的是一段虚构故事，不是作者说明自己的经历。它从返回候车室讲起，再退回三年前，最后回到眼前并写到寄信。按事件时间，三年前离开最早；本次返回后擦椅子，离开时寄信。新信在寄出前写好，写于返回前还是后却没交代。这个安排让空口袋先成为疑问，旧信的回忆随后改变我们对重量的理解。评论抓住了这一对照，也看见擦椅子和寄信代表行动，这些观察有道理。但“彻底告别”和“隔阂消除”需要更多根据。叙述者说自己仍不知道收信人会怎样读，这句话不能直接变成母亲已经谅解。我的读法是，寄信未尝不是承担责任的开始，同时留下关系如何发展的悬念。我们也不要把过去“等找到工作再写”的自我辩解，当作母亲认可的条件或作者教给读者的原则。接下来请各位找两处措辞，比较“已有变化”与“所有问题已解决”的区别。如果你有另一种解释，欢迎指出它如何回应实际寄信和仍不知道这两条线索，而不必猜一个唯一的作者意图。",
      rubric: [
        [
          "Nói rõ khung giả định và thứ tự, không đọc như báo cáo một sự kiện có thật.",
          "State the fictional frame and sequence rather than reporting a real occurrence.",
          "说明虚构框架和顺序，不把片段当作真实事件报道。",
        ],
        [
          "Nêu phần có lý và phần suy quá của lời bình bằng cách dẫn lời, không công kích người đọc.",
          "Quote grounded insight and overreach without attacking the reviewer.",
          "用措辞说明评论的洞见与越界，不攻击评论者。",
        ],
        [
          "Ngắt theo chuyển thời gian và đổi nguồn; đọc đúng 抹布 và 不 trước 是.",
          "Pause for shifts in time and source; pronounce 抹布 and 不 before 是 appropriately.",
          "按时间和来源转换停顿，读准“抹布”及“不是”中的变调。",
        ],
        [
          "Mời cách đọc khác có chứng cứ; không yêu cầu đoán một ý đồ tác giả duy nhất.",
          "Invite evidence-based alternatives rather than guessing one authorial intention.",
          "邀请有证据的不同读法，不要求猜唯一的作者意图。",
        ],
      ],
    },
    review: [
      [
        "Không nhìn bài, lập hai dòng sự kiện và trình tự kể. Kiểm tra lại xem có tự thêm ngày viết thư, mẹ hồi đáp hay lý do thư cũ mất không.",
        "Without the text, reconstruct event and narrative sequences. Check for invented writing dates, maternal replies or reasons the old letter disappeared.",
        "不看原文分别复述事件和叙述顺序，再检查是否补造写信日期、母亲回应或旧信消失原因。",
      ],
      [
        "Lần sau gặp truyện ngôi thứ nhất, chọn một suy nghĩ rồi xác định ai nghĩ, lúc nào và văn bản có tán thành không. Viết hai cách đọc cạnh tranh và dấu hiệu có thể khiến bạn sửa ý.",
        "In another first-person story, identify whose thought a sentence gives, when it occurs and whether it is endorsed. Set out two competing readings and clues that could make you revise.",
        "再读第一人称故事时，选一句思想描写，辨认归属、时点和认可范围；写出两种读法及可能促使修订的线索。",
      ],
    ],
    paragraphs: [
      [
        "本单元选取虚构短篇《候车室》的片段与一则虚构读后评论，练习辨认叙述顺序、人物视角和语气。两份材料均为练习原作。阅读时先区分故事中发生的事、人物当时的想法以及评论者后来赋予的意义。",
        "Bài này dùng một đoạn truyện ngắn giả định «Phòng chờ» và một bài bình luận sau khi đọc, cũng do người biên soạn sáng tác, để luyện nhận biết thứ tự kể, điểm nhìn nhân vật và sắc thái lời văn. Cả hai nguồn là sáng tác dành cho bài luyện. Khi đọc, trước hết hãy phân biệt sự kiện trong truyện, ý nghĩ của nhân vật lúc đó và ý nghĩa người bình luận gán vào sau này.",
        "This unit uses an original fictional extract from The Waiting Room and an original fictional reader's comment to examine narrative order, perspective and tone. Both are original practice materials. First distinguish events in the story, the character's thoughts at the time and meanings attributed later by the reviewer.",
      ],
      [
        "来源甲从结尾附近写起：“我又站在旧候车室门口。墙上的钟停在六点，窗边那把椅子倒还在。三年前，我就是坐在那里，把一封没有写完的信塞回口袋。如今口袋空了，我却觉得它比那天更重。”这里先写返回，再引出回忆；钟停了，不等于故事中的时间停止。",
        "Nguồn Giáp bắt đầu gần phần cuối: «Tôi lại đứng trước phòng chờ cũ. Đồng hồ trên tường dừng ở sáu giờ; chiếc ghế bên cửa sổ thì vẫn còn. Ba năm trước, tôi ngồi chính chỗ đó, cất lá thư chưa viết xong trở lại túi. Giờ túi trống rồi, mà tôi lại thấy nó nặng hơn ngày ấy». Đoạn văn kể lần trở về trước, rồi gợi lại ký ức. Đồng hồ đứng không có nghĩa thời gian trong thế giới truyện ngừng trôi.",
        "Source A begins near the ending: 'I stood at the old waiting-room door again. The wall clock had stopped at six; the chair by the window was still there. Three years earlier, I sat there and put an unfinished letter back in my pocket. Now the pocket was empty, yet it felt heavier than on that day.' The return introduces a memory. A stopped clock does not establish that time itself has stopped.",
      ],
      [
        "接着叙述转回三年前：“母亲叫我到站后寄信。我答了一个好字，心里却想，等找到工作再写，总比写自己还不知道的话强。车来了，我没有回头。”母亲提出要求，叙述者答应了；随后的自我辩解解释了拖延，却不能证明母亲认可这个条件。那封信当时也并未寄出。",
        "Sau đó lời kể quay về ba năm trước: «Mẹ dặn tôi đến nơi thì gửi thư. Tôi đáp “vâng”, nhưng trong lòng nghĩ: có việc làm rồi viết sẽ tốt hơn viết điều chính mình còn chưa biết. Xe đến, tôi không ngoảnh lại». Mẹ đưa ra lời dặn và người kể nhận lời. Lý lẽ tự biện hộ phía sau giúp hiểu sự trì hoãn, nhưng không chứng minh mẹ chấp nhận điều kiện đợi có việc. Lá thư lúc ấy cũng chưa được gửi.",
        "The narrative then returns to three years earlier: 'Mother told me to post a letter once I arrived. I said yes, but thought that writing after finding work was better than writing things I did not yet know myself. The bus came; I did not look back.' The mother makes a request and the narrator agrees. The private justification explains delay, without showing that she accepted that condition. The letter was not posted then.",
      ],
      [
        "又回到眼前：“守门的人问我找谁。我说不找谁，只想坐一会儿。他没再问，递来一块抹布。擦到椅背时，我才看见自己的手在发抖。他说，这里明天就拆了。”这个陌生人提供了实际帮助，但没有说出叙述者的来意；手抖也未被直接解释成害怕或后悔。",
        "Lời kể trở lại hiện tại: «Người trông cửa hỏi tôi tìm ai. Tôi nói chẳng tìm ai, chỉ muốn ngồi một lát. Anh không hỏi thêm mà đưa tôi một chiếc khăn lau. Lau đến lưng ghế, tôi mới thấy tay mình run. Anh nói: “Mai chỗ này sẽ bị dỡ”». Người lạ giúp một việc cụ thể, nhưng không nói mình biết lý do người kể đến. Văn bản cũng không trực tiếp quy bàn tay run cho sợ hãi hay hối tiếc.",
        "Back in the present: 'The attendant asked whom I was looking for. I said nobody; I just wanted to sit for a while. He asked no more and handed me a cloth. As I wiped the chair back, I noticed my hand trembling. He said the place would be demolished tomorrow.' The stranger offers practical help, without stating that he understands the visit. The trembling is not explicitly identified as fear or regret.",
      ],
      [
        "片段最后写：“离开时，我把新写的信投入街口信箱，没有等它落到底的声音。那封旧信已经不在了，至于信里的人会怎样读这一次，我仍不知道。”新信被投入信箱是明确行动；收信、回应和关系修复均未写出。旧信不在的原因，也不能凭空补成丢失或烧毁。",
        "Đoạn trích kết thúc: «Lúc rời đi, tôi bỏ lá thư mới viết vào hòm thư đầu phố, không chờ nghe tiếng nó chạm đáy. Lá thư cũ đã không còn; còn người trong thư sẽ đọc lần này thế nào, tôi vẫn không biết». Bỏ thư mới vào hòm là hành động được nêu rõ. Nhận thư, trả lời và hàn gắn quan hệ đều chưa được kể. Cũng không thể tự thêm rằng thư cũ bị mất hay bị đốt, vì nguyên nhân nó không còn chưa được nói.",
        "The extract ends: 'As I left, I put the newly written letter into the mailbox at the corner, without waiting for the sound of it landing. The old letter was gone; how the person in this letter would read it this time, I still did not know.' Mailing is explicit; receipt, response and repaired relations are not narrated. The unexplained absence of the old letter cannot simply be turned into loss or burning.",
      ],
      [
        "来源乙评论：“空口袋更重，写出了迟来的责任；擦椅子和寄新信，说明他开始行动。这堪称一次彻底的告别：既然信已寄出，母子隔阂便消除了。停钟则表明他一直困在过去。”前两项有文本依据，后两项却把动作推成完整结果，并把物件的状态等同于人的全部生活。",
        "Nguồn Ất bình luận: «Túi trống mà nặng hơn diễn tả trách nhiệm đến muộn; lau ghế và gửi thư mới cho thấy người ấy bắt đầu hành động. Đây có thể gọi là một cuộc chia tay hoàn toàn: thư đã gửi thì khoảng cách mẹ con đã được xóa. Đồng hồ dừng cho thấy người ấy luôn mắc kẹt trong quá khứ». Hai nhận xét đầu có căn cứ trong văn bản; hai nhận xét sau lại biến hành động thành kết quả trọn vẹn và đồng nhất trạng thái một đồ vật với toàn bộ đời sống con người.",
        "Source B says: 'The heavier empty pocket expresses belated responsibility; wiping the chair and mailing the new letter show a beginning of action. This can be called a complete farewell: once the letter is posted, the estrangement between mother and child is gone. The stopped clock shows that the narrator has always been trapped in the past.' The first observations have textual grounds; the later ones turn action into a completed outcome and an object's condition into an entire life.",
      ],
      [
        "按事件时间，三年前离开最早；本次返回后擦椅子，离开时寄新信。新信在寄出前写好，写于返回前还是后却未交代。叙述顺序则是返回、回忆、再返回、寄信。倒叙让空口袋先成为疑问，再让旧信赋予它重量；复述若只顺排事件，会丢掉这一阅读体验。",
        "Theo thời gian sự kiện, lần rời đi ba năm trước là sớm nhất; lần này người kể trở lại rồi lau ghế, và gửi thư mới lúc rời đi. Thư mới được viết xong trước khi gửi, nhưng truyện không cho biết nó được viết trước hay sau khi trở lại phòng chờ. Thứ tự kể là trở về, hồi tưởng, trở lại hiện tại, gửi thư. Cách kể đảo thời gian khiến chiếc túi trống thành câu hỏi trước, rồi lá thư cũ mới đem lại «sức nặng» cho nó. Kể lại thuần theo niên biểu sẽ làm mất trải nghiệm đọc này.",
        "In event time, departure three years earlier comes first; on this visit the narrator returns, wipes the chair and mails the new letter on leaving. It was written before mailing, but whether before or after the return is unstated. Narrative order is return, memory, present again, mailing. The retrospective passage first makes the empty pocket puzzling, then lets the old letter give it weight. A purely chronological retelling loses this reading experience.",
      ],
      [
        "与评论中的确定口吻相较，叙述者多次保留不知道的部分。第一人称能报告自己的答话、想法和观察，却无法直接报告母亲读信后的感受。“总比……强”在回忆中呈现当年的自我辩护，不是全文认可的处世准则；读者应判断这句话由谁在何时想起。",
        "So với giọng chắc chắn của bài bình, người kể nhiều lần giữ lại điều mình không biết. Ngôi thứ nhất có thể kể lời đáp, suy nghĩ và quan sát của bản thân, nhưng không thể trực tiếp kể cảm giác của mẹ sau khi đọc thư. «Còn hơn» trong hồi tưởng thể hiện cách tự bào chữa ngày trước, không phải nguyên tắc sống được toàn truyện tán thành. Người đọc cần xác định ai nghĩ câu ấy, vào thời điểm nào, thay vì nhận nó làm lời khuyên của tác giả.",
        "Compared with the review's certainty, the narrator repeatedly leaves matters unknown. A first-person account can report its own speech, thoughts and observations, but not directly the mother's feelings after reading. The 'better than' thought presents a past self-justification, not necessarily a principle endorsed by the whole story. Identify whose thought it is and when it occurs rather than treating it as authorial advice.",
      ],
      [
        "空与重、停与动的对照未尝不是理解片段的入口，但入口不等于唯一答案。可以把寄信看成承担责任的开始，同时保留行动之后仍有不确定性。若要主张彻底告别，就须解释“仍不知道”如何支持彻底；若认为完全没有变化，也须回应寄信与先前拖延之间的差别。",
        "Sự đối lập trống–nặng, dừng–chuyển động hoàn toàn có thể là điểm mở để hiểu đoạn trích, nhưng điểm mở không đồng nghĩa đáp án duy nhất. Có thể xem gửi thư là bắt đầu nhận trách nhiệm, đồng thời giữ sự bất định sau hành động. Nếu cho rằng đây là chia tay «hoàn toàn», cần giải thích vì sao câu «vẫn không biết» hỗ trợ mức chắc chắn ấy. Nếu cho rằng chẳng có gì thay đổi, cũng phải xét khác biệt giữa gửi thư lần này và trì hoãn trước kia.",
        "The contrasts of empty/heavy and stopped/moving can indeed offer an entry into interpretation, without constituting the sole answer. Mailing can be read as beginning to accept responsibility while uncertainty remains afterwards. A claim of complete farewell must explain how 'still did not know' supports completeness. A claim of no change must likewise address the difference between this mailing and the earlier delay.",
      ],
      [
        "读书会上，先用几句话复述时间与视角，再引用两处关键措辞回应评论。可以承认其洞见，却不必连同结论照单全收。提问不宜要求听众猜唯一的作者意图，而可邀请他们比较哪种解释兼顾更多线索。修订评论时，保留可论证的阅读，删去没有写出的结局。",
        "Trong buổi thảo luận sách, hãy tóm tắt thời gian và điểm nhìn bằng vài câu, rồi trích hai cách diễn đạt quan trọng để đáp lại bài bình. Có thể công nhận nhận xét sâu sắc mà không nhận nguyên cả kết luận. Đừng yêu cầu người nghe đoán một ý đồ tác giả duy nhất; hãy mời họ so sánh cách đọc nào xét được nhiều dấu hiệu hơn. Khi sửa bài bình, giữ cách đọc có thể lập luận và bỏ kết thúc mà truyện không kể.",
        "For a reading group, briefly explain time and perspective, then use two key expressions to respond to the review. Its insight can be acknowledged without accepting its entire conclusion. Instead of asking listeners to guess one authorial intention, invite comparison of interpretations that account for more clues. Revise the comment by retaining defensible readings and removing the unnarrated ending.",
      ],
    ],
  },
  {
    title: [
      "Diễn giải thơ và ranh giới chú giải",
      "Rewriting poetry and the limits of annotation",
      "诗句改写与注释的边界",
    ],
    paragraphs: [
      [
        "本课以一段虚构诗句、编辑说明和观众试读意见为材料，讨论把文学语言转成易懂展签时该保留什么。这里的改写在中文内部进行，不要求猜外文原句。重点不是挑出永远正确的译法，而是辨认文字的作用、读者需要以及改写增加或删去了哪些意思。",
        "Bài này dùng câu thơ giả định, ghi chú biên tập và ý kiến đọc thử của khách xem để bàn điều cần giữ khi chuyển lời văn chương thành lời giới thiệu dễ hiểu. Việc diễn giải diễn ra trong tiếng Trung; không cần đoán một nguyên bản ngoại ngữ. Mục tiêu không phải tìm một cách dịch đúng trong mọi tình huống mà là nhận biết tác dụng của chữ, nhu cầu người đọc và những nghĩa bản sửa thêm hoặc bỏ.",
        "This unit uses original fictional lines, an editorial note and visitor trial-reading comments to consider what an accessible exhibition caption should preserve. The rewriting is within Chinese; no foreign-language original must be guessed. Rather than selecting a universally correct translation, identify the words' functions, readers' needs and meanings added or removed by rewriting.",
      ],
      [
        "诗句写道：“我把半句话留在桥上，等一个未必归来的人。城灯醒着，河却不替我回答。”半句话可理解为未说完或难以说尽的话，不能据此计算恰好一半的字数。桥与河组成空间，醒着把人的状态给了灯；片段没有交代等待者的性别，也没有说明那个人为何离开。",
        "Câu thơ viết: «Tôi để nửa lời trên cầu, chờ một người chưa chắc trở lại. Đèn thành phố thức, nhưng dòng sông không trả lời thay tôi». Nửa lời có thể là lời chưa nói xong hoặc khó nói hết, không phải căn cứ tính đúng một nửa số chữ. Cầu và sông tạo không gian; “thức” đem trạng thái của người gán cho đèn. Đoạn thơ không cho biết giới tính người chờ hay lý do người kia rời đi.",
        "The lines say: 'I leave half a sentence on the bridge, waiting for someone who may not return. The city lights are awake, but the river does not answer for me.' Half a sentence can suggest unfinished or inexpressible words, not an exact half-count. Bridge and river establish space; awake gives lights a human state. The extract specifies neither the waiting person's gender nor why the other person left.",
      ],
      [
        "来源甲是编辑梁芷的说明。她拟了两个版本：甲一保留原句，旁注未必表示不确定；甲二改为“我在桥上留下未尽的话，等待不一定回来的人。城里的灯亮着，河水没有给我答案”。后者语序直白，却减弱了醒着的拟人和半句的停顿感。梁芷认为，两版可服务不同阅读目的。",
        "Nguồn Giáp là ghi chú của biên tập viên Lương Chỉ. Cô soạn hai bản: Giáp Một giữ nguyên câu, chú bên cạnh rằng 未必 chỉ sự không chắc chắn; Giáp Hai sửa thành «Tôi để lại trên cầu lời chưa nói hết, chờ người không nhất định trở về. Đèn trong thành phố sáng, dòng sông không cho tôi câu trả lời». Bản sau có trật tự lời trực tiếp hơn nhưng làm yếu phép nhân hóa “thức” và cảm giác ngập ngừng của nửa lời. Cô cho rằng hai bản phục vụ mục đích đọc khác nhau.",
        "Source A is editor Liang Zhi's note. Her first version retains the lines and annotates 未必 as uncertainty. Her second says: 'I leave unfinished words on the bridge, waiting for someone who does not necessarily return. The city lights shine; the river gives me no answer.' Its phrasing is more direct but weakens the personification in awake and the pause suggested by half a sentence. She regards the versions as serving different reading purposes.",
      ],
      [
        "她还提出，展签应让初次接触的人找到入口，不能只把生词换成更常见的词。若一味追求顺口，反而可能抹平犹疑；若一味保留奇特搭配，也可能让读者把隐喻当成事实。较妥的做法是保留关键形象，另用短注指出一种理解路径，而不宣布唯一的故事背景。",
        "Cô còn đề nghị lời giới thiệu phải mở lối cho người gặp tác phẩm lần đầu, thay vì chỉ đổi từ khó thành từ phổ biến. Nếu chỉ chăm làm câu thuận tai, có thể xóa sự do dự; nếu chỉ giữ kết hợp lạ, người đọc có thể nhận ẩn dụ thành sự thật. Một cách phù hợp hơn là giữ hình ảnh quan trọng và dùng chú thích ngắn chỉ một đường diễn giải, không tuyên bố một bối cảnh truyện duy nhất.",
        "She adds that captions should offer first-time readers an entry rather than merely replace unfamiliar vocabulary. Pursuing smoothness alone can flatten hesitation; retaining every unusual combination can let metaphor be mistaken for fact. One approach preserves key images and offers a short interpretive note without declaring a single story behind them.",
      ],
      [
        "来源乙是一次虚构试读的记录。十位观众各读一版，并可留言，但记录未说明分组方式。三条留言分别说：醒着很有画面；半句话不容易懂；未必让等待带着犹疑。记录者只保存了这三条。它们揭示具体阅读反应，却不能推出多数人更喜欢哪一版或哪版理解一定更准确。",
        "Nguồn Ất ghi một lượt đọc thử giả định. Mười khách mỗi người đọc một bản và được để lại nhận xét, nhưng tài liệu không nêu cách chia nhóm. Ba nhận xét nói rằng “thức” tạo hình ảnh rõ, “nửa lời” khó hiểu và 未必 khiến sự chờ đợi có do dự. Người ghi chỉ lưu ba ý này. Chúng cho thấy phản ứng cụ thể khi đọc, chứ không đủ suy ra đa số thích bản nào hơn hoặc bản nào chắc chắn được hiểu chính xác hơn.",
        "Source B records a fictional trial. Ten visitors each read one version and could comment, but allocation is unspecified. The three retained comments find awake vivid, half a sentence difficult, and 未必 a source of hesitation. These reveal particular responses, not the majority's preference or a guaranteed difference in accurate understanding.",
      ],
      [
        "记录末尾又附了宣传人员的建议：“我在桥上等爱人回家，城灯替我们作证。”句子流畅，也容易形成完整情节，却添上了亲密关系与回家目标，把灯醒着改成作证，并删去不确定与河的沉默。这不能仅以意译为名带过；需要说明它已是另作的文案，而非原句的等值转述。",
        "Cuối ghi chép còn có đề xuất của người làm quảng bá: «Tôi trên cầu chờ người thương về nhà, đèn thành phố làm chứng cho chúng tôi». Câu trôi chảy và dễ tạo cốt truyện trọn vẹn, nhưng thêm quan hệ tình cảm cùng đích đến là nhà, đổi đèn thức thành đèn làm chứng, rồi bỏ sự bất định và im lặng của sông. Không thể lướt qua bằng nhãn “dịch thoát ý”: cần ghi rõ đây là lời quảng bá sáng tác riêng, không phải lời diễn giải tương đương câu gốc.",
        "The record ends with a publicity writer's suggestion: 'I wait on the bridge for my beloved to come home; the city lights bear witness for us.' Fluent and narratively complete, it adds an intimate relationship and homecoming, turns awake into witness, and removes uncertainty and the river's silence. Calling it free translation is insufficient: it is newly created publicity copy rather than an equivalent restatement.",
      ],
      [
        "未必归来与必不归来，否定的范围不同。前者不保证回来，仍容许回来的可能；后者断言不会回来。若改成终会归来，又把犹疑变成肯定的未来。注释要先解释这些差别，再邀请读者思考等待的意义。谁在等谁、最终相见与否，仍不能由一个词替全篇回答。",
        "未必归来 và 必不归来 có phạm vi phủ định khác nhau. Cụm đầu không đảm bảo sẽ trở lại nhưng vẫn cho phép khả năng ấy; cụm sau quả quyết sẽ không trở lại. Đổi thành 终会归来 lại biến do dự thành lời khẳng định về tương lai. Chú thích nên giải thích khác biệt trước rồi mới mời người đọc xét ý nghĩa chờ đợi. Một từ vẫn không thể trả lời thay toàn bài ai chờ ai hay cuối cùng có gặp nhau không.",
        "未必归来 and 必不归来 negate different things: the former withholds a guarantee but allows a return; the latter asserts no return. 终会归来 instead affirms eventual return. Explain these distinctions before inviting reflection on waiting. No single word can settle who waits for whom or whether they meet.",
      ],
      [
        "展览给两种展示空间：入口的一段简短说明和阅读区的原句加注。梁芷宁可把必要解释移到边注，也不把未知关系写进诗句。这是她在本项目中的取舍，不是所有翻译的普遍禁令。入口说明可以压缩形象，但应标为导读；阅读区则让观众有机会返回文字，比较自己的理解。",
        "Triển lãm dự kiến hai chỗ trình bày: đoạn giới thiệu ngắn ở lối vào và câu gốc kèm chú ở khu đọc. Trong dự án này, Lương Chỉ thà chuyển giải thích cần thiết sang chú bên cạnh còn hơn viết quan hệ chưa biết vào thơ. Đây là đánh đổi của cô trong dự án, không phải lệnh cấm phổ quát cho mọi bản dịch. Lời ở cửa có thể rút gọn hình ảnh nhưng phải ghi là dẫn đọc; khu đọc cho khách trở lại chữ gốc và đối chiếu cách hiểu riêng.",
        "The exhibition provides a brief entrance introduction and original lines with notes in a reading area. For this project, Liang would rather move necessary explanation to a side note than insert an unknown relationship into the poem. That is her local trade-off, not a universal translation ban. Entrance guidance may compress imagery but should be labeled as such; the reading area lets visitors return to the wording and compare interpretations.",
      ],
      [
        "写编辑意见时，把原句、导读和新创文案分别标出。先承认顺口与清楚的价值，再指出改动了哪种形象、语气或事实范围。不要用忠实与背叛的标签代替分析，也不要以观众喜欢为由虚构试读结论。口头介绍可先读原句，再讲一个差别，让听众回到具体词语检验解释。",
        "Khi viết ý kiến biên tập, hãy đánh dấu riêng câu gốc, lời dẫn đọc và lời quảng bá mới sáng tác. Công nhận giá trị thuận tai, rõ ý trước, rồi chỉ ra hình ảnh, giọng điệu hoặc phạm vi sự thật nào đã đổi. Đừng dùng nhãn trung thành/phản bội thay phân tích, cũng đừng lấy lý do khách thích để tạo kết luận thử đọc không có. Khi giới thiệu miệng, có thể đọc nguyên câu, giải thích một khác biệt rồi mời người nghe quay về từ cụ thể để kiểm tra.",
        "In an editorial response, label original lines, reading guidance and new publicity copy separately. Acknowledge clarity and fluency, then identify changed imagery, tone or factual scope. Labels such as faithful or betrayal cannot replace analysis, and visitor preference cannot be invented from this record. An oral introduction can read the original, explain one difference and return listeners to specific words for checking.",
      ],
    ],
    explanation: [
      "Phân biệt câu gốc, dẫn đọc và lời quảng bá mới; chỉ ra hình ảnh, sắc thái và phạm vi phủ định đã đổi. Dùng 一味…反而… đánh giá việc chỉ theo một tiêu chí, 宁可…也不… nêu đánh đổi có lý do cho một tình huống cụ thể.",
      "Separate original lines, reading guidance and new publicity copy; identify changed imagery, tone and negation. Use 一味…反而… to evaluate a single-minded criterion and 宁可…也不… to justify a local trade-off.",
      "区分原句、导读与新创文案，指出形象、语气和否定范围的变化。用“一味……反而……”评价单一追求，以“宁可……也不……”说明特定情境下有理由的取舍。",
    ],
    objectives: [
      [
        "So sánh các bản diễn giải bằng dấu hiệu cụ thể, không chỉ nhãn trung thành hay thuận tai.",
        "Compare rewritings through specific wording rather than labels of fidelity or fluency.",
        "依据具体措辞比较改写，不只使用忠实或顺口的标签。",
      ],
      [
        "Giữ sự không chắc chắn và phân biệt phản ứng đọc với kết luận về đa số.",
        "Preserve uncertainty and distinguish particular reading responses from majority claims.",
        "保留不确定性，区分具体阅读反应与多数人的结论。",
      ],
      [
        "Viết ý kiến biên tập và giới thiệu miệng phù hợp hai không gian đọc.",
        "Write editorial feedback and deliver an introduction for two reading settings.",
        "按两种阅读空间写编辑意见并作口头介绍。",
      ],
    ],
    points: [
      {
        title: [
          "Theo một tiêu chí quá mức: 一味…反而…",
          "An excessive single criterion: 一味…反而…",
          "用“一味……反而……”分析单一追求",
        ],
        explanation: [
          "一味 nhấn việc chỉ theo một cách hoặc tiêu chí; 反而 nêu kết quả đi ngược điều mong muốn. Trong bài này cần nói thay đổi cụ thể của lời văn và phạm vi dự đoán, không biến cảnh báo có điều kiện thành quy luật rằng mọi bản dễ đọc đều làm sai nghĩa.",
          "一味 emphasizes pursuing one approach or criterion alone; 反而 introduces an outcome contrary to the intended one. Identify specific textual changes and the scope of a prediction instead of claiming that every accessible version changes meaning incorrectly.",
          "“一味”突出只沿一种方式或标准推进，“反而”引出与预期相反的结果。本课须说明具体文字变化和预测的范围，不能把有条件的提醒写成所有易读版本都损害意义的规律。",
        ],
        examples: [
          [
            "一味删掉犹疑，反而改变了原句的语气。",
            "Yíwèi shān diào yóuyí, fǎn'ér gǎibiàn le yuánjù de yǔqì.",
            "Chỉ chăm bỏ sự do dự lại làm đổi sắc thái câu gốc.",
            "Removing every hesitation instead changes the original tone.",
          ],
          [
            "一味替换生词，反而可能忽略形象的作用。",
            "Yíwèi tìhuàn shēngcí, fǎn'ér kěnéng hūlüè xíngxiàng de zuòyòng.",
            "Chỉ thay từ khó có thể lại bỏ qua tác dụng hình ảnh.",
            "Replacing unfamiliar words alone may instead overlook imagery.",
          ],
        ],
      },
      {
        title: [
          "Nêu đánh đổi: 宁可…也不…",
          "Stating a trade-off: 宁可…也不…",
          "用“宁可……也不……”说明取舍",
        ],
        explanation: [
          "宁可…也不… nêu lựa chọn chấp nhận phương án đầu thay vì phương án sau, thường dù phương án đầu có giá phải trả. Cần nêu ai chọn, mục đích và tình huống; ý kiến của biên tập viên trong dự án này không tự thành lệnh áp dụng mọi cách dịch hay mọi người đọc.",
          "宁可…也不… states a preference for the first option over the second, often accepting a cost. Identify the decision-maker, purpose and context. The editor's preference in this project does not automatically govern every translation or reader.",
          "“宁可……也不……”说明宁愿接受前项而不选后项，常包含前项需要承担的代价。应交代选择者、目的和情境；本项目编辑的取舍不自动成为所有译法或读者的共同规则。",
        ],
        examples: [
          [
            "我宁可增加边注，也不补造人物关系。",
            "Wǒ nìngkě zēngjiā biānzhù, yě bù bǔzào rénwù guānxì.",
            "Tôi thà thêm chú bên cạnh còn hơn bịa quan hệ nhân vật.",
            "I would rather add a side note than invent the relationship.",
          ],
          [
            "编辑宁可保留犹疑，也不宣布唯一结局。",
            "Biānjí nìngkě bǎoliú yóuyí, yě bù xuānbù wéiyī jiéjú.",
            "Biên tập viên thà giữ do dự còn hơn tuyên bố kết thúc duy nhất.",
            "The editor would rather preserve hesitation than announce a sole ending.",
          ],
        ],
      },
    ],
    vocabulary: [
      [
        "展签",
        "zhǎnqiān",
        "lời giới thiệu cạnh tác phẩm trưng bày",
        "exhibition caption",
        "展品旁的简短说明",
      ],
      [
        "译注",
        "yìzhù",
        "chú giải đi kèm bản dịch",
        "translation annotation",
        "随译文提供的解释",
      ],
      [
        "拟人",
        "nǐrén",
        "nhân hóa",
        "personification",
        "把人的状态或行为赋给非人事物",
      ],
      ["隐喻", "yǐnyù", "ẩn dụ", "metaphor", "借一种事物表达另一种意义"],
      ["犹疑", "yóuyí", "do dự, chưa chắc", "hesitation", "尚不确定的状态"],
      [
        "语气",
        "yǔqì",
        "sắc thái lời nói",
        "tone or modality",
        "话语表达的态度和确定程度",
      ],
      [
        "转述",
        "zhuǎnshù",
        "thuật lại bằng lời khác",
        "restatement",
        "换一种表达传达原话",
      ],
      [
        "等值",
        "děngzhí",
        "tương đương về giá trị hoặc tác dụng",
        "equivalent",
        "具有相对应的价值或作用",
      ],
      [
        "顺口",
        "shùnkǒu",
        "thuận miệng, dễ đọc",
        "fluent to say",
        "读说起来流畅",
      ],
      [
        "抹平",
        "mǒpíng",
        "xóa mờ khác biệt",
        "flatten distinctions",
        "使差别不再显现",
      ],
      [
        "边注",
        "biānzhù",
        "chú thích bên cạnh",
        "side note",
        "置于正文旁的解释",
      ],
      [
        "一味",
        "yīwèi",
        "chỉ một mực theo một cách",
        "single-mindedly",
        "只按一种方式而不顾其他",
      ],
      [
        "宁可",
        "nìngkě",
        "thà chọn phương án này",
        "would rather",
        "比较后宁愿选择一方",
      ],
      [
        "导读",
        "dǎodú",
        "hướng dẫn bước vào đọc",
        "reading guidance",
        "帮助进入文本的说明",
      ],
      ["取舍", "qǔshě", "đánh đổi lựa chọn", "trade-off", "有所选择并放弃其他"],
      [
        "试读",
        "shìdú",
        "đọc thử trước để lấy phản hồi",
        "trial reading",
        "正式使用前试着阅读",
      ],
    ],
    questions: [
      [
        "把未必归来改成必不归来，改变了什么？",
        [
          "从不保证回来变成断言不会回来",
          "把不确定原封不动地保留",
          "只改变字数，没有改判断",
        ],
        0,
        "未必仍容许回来；必不把否定置于归来这一结果。",
      ],
      [
        "甲二相较原句，哪一项说明最准确？",
        [
          "已保留所有声音和阅读效果",
          "较直白，但减弱拟人与半句的停顿感",
          "已证明原句不是文学语言",
        ],
        1,
        "可读入口有价值，但不等于每种形象效果都保留。",
      ],
      [
        "试读记录能直接支持哪种结论？",
        [
          "多数观众选择甲一",
          "甲二一定使所有人理解更准确",
          "三条保存意见显示了具体阅读反应",
        ],
        2,
        "分组及其余反馈未交代，不能由三条记录推断整体偏好或效果。",
      ],
      [
        "宣传人员的新句为何不能直接当作等值转述？",
        [
          "增加关系和结果意味，删掉原句的不确定与河的沉默",
          "因为所有流畅的句子都没有价值",
          "因为意译只允许逐字替换",
        ],
        0,
        "问题是可指出的意义改变，不是用流畅或意译标签判全部版本。",
      ],
      [
        "梁芷宁可用边注的选择适用于什么范围？",
        [
          "给所有翻译规定绝对禁止解释",
          "她在这个展览项目中的取舍",
          "证明所有观众都不想看导读",
        ],
        1,
        "说明者和用途限定这项偏好；并未确立普遍禁令或全体意愿。",
      ],
      [
        "入口与阅读区如何分工最符合材料？",
        [
          "入口删去出处，阅读区只放新文案",
          "两处都补上唯一作者意图",
          "入口标明导读，阅读区保留原句与必要注释",
        ],
        2,
        "不同用途可以并存，同时让读者区分导读与原句并返回文字检查。",
      ],
    ],
    typing: [
      "按短语写完整句子，以“我宁可”开头：也不补造关系／我宁可增加边注。",
      "我宁可增加边注，也不补造关系。",
      "先提出愿意承担的做法，再说明不选的替代项；不要把双方顺序或选择意向颠倒。",
    ],
    pronunciation: [
      [
        "宁可",
        "nìngkě",
        "Bài làm mẫu nìngkě theo phổ thông đại lục; mục Quốc ngữ cũng ghi níngkě, nên cần nhận diện biến thể. Mục từ ghi thanh gốc yīwèi; ví dụ 一味 đọc liền thành yíwèi vì 一 đứng trước thanh bốn. Đọc liền cụm chỉ lựa chọn, ngắt trước vế đối chiếu để nghe rõ điều ưu tiên.",
        "This lesson models mainland nìngkě; the Guoyu entry also records níngkě, so identify the variety. Vocabulary gives lexical yīwèi, while connected 一味 in the examples is yíwèi because 一 precedes a fourth tone. Keep a preference phrase together and pause before its contrast.",
        "本课示范大陆普通话nìngkě，国语释义另列níngkě，应辨认变体。词汇列一味的本调yīwèi，例句连读示为yíwèi，因为一在四声前变为二声。选择短语内部连读，对照项前停顿。",
      ],
      [
        "未必归来",
        "wèibì guīlái",
        "Đọc liền 未必归来 và ngắt trước lời giải thích; khi đối chiếu 必不归来, nhấn nhẹ vị trí của phủ định để người nghe nhận phạm vi. Đừng dùng ngữ điệu chắc chắn để tự thêm kết thúc, hay coi diễn xuất một giọng là cách hiểu duy nhất.",
        "Keep 未必归来 together and pause before explanation. In contrasting 必不归来, lightly emphasize the position of negation so listeners hear its scope. Do not use a confident delivery to invent an ending or make one performance the sole interpretation.",
        "连读“未必归来”，解释前停顿；对照“必不归来”时适度突出否定的位置，帮助听众辨认范围。不能凭确定语调补造结局，也不把某种表演当作唯一读法。",
      ],
    ],
    writing: {
      prompt: [
        "Viết 280–600 chữ Hán gửi nhóm biên tập: so sánh ba cách trình bày, dẫn hai chỗ đổi nghĩa và đề xuất phân công lối vào/khu đọc. Giữ giới hạn của thử đọc, dùng 宁可…也不… hoặc 一味…反而… với phạm vi rõ; đây là bản góp ý, không phải toàn bộ chữ trên triển lãm.",
        "Write 280–600 Han characters to the editorial team: compare three presentations, cite two meaning changes and propose roles for the entrance and reading area. Retain trial limits and use a scoped trade-off or single-criterion warning. This is feedback, not all exhibition text.",
        "用280—600个汉字给编辑组写意见：比较三种呈现，举两处意义变化，建议入口与阅读区的分工。保留试读局限，恰当地使用“宁可……也不……”或“一味……反而……”。这是编辑意见，不是整套展签文字。",
      ],
      model:
        "我建议把入口导读与阅读区的原句加注分开。甲一保留“城灯醒着”和“半句话”，能让读者直接接触拟人与未尽之意；甲二较直白，也提供了理解入口，但减弱了形象和停顿感。两版不必互相排斥，应标明各自用途。宣传人员的新句虽然顺口，却加入爱人与回家，把灯改成作证，又删掉未必和河的沉默，因此应作为新创文案单独说明，不能称为原句的等值转述。未必归来不保证回来，也没有断言永不回来；旁注可以解释这项范围，而不替诗决定结局。我宁可多留一行简短边注，也不把未知关系写成已知故事。十位观众的试读只留下三条意见，分组和其余反应未交代，不能宣布多数人支持某版。下一轮可请观众对照原句与导读，说出依据哪些词判断人物关系和结果，再分别记录理解与偏好。这样既回应初读者的困难，也保留返回原文和提出不同理解的机会。",
      rubric: [
        [
          "Phân biệt bản gốc, dẫn đọc và sáng tác quảng bá; nêu giá trị có căn cứ của từng lựa chọn.",
          "Distinguish original, guidance and publicity copy; recognize grounded value in the options.",
          "区分原句、导读和新创文案，承认各项有依据的价值。",
        ],
        [
          "Nêu hai thay đổi cụ thể về hình ảnh, sắc thái hoặc quan hệ; giữ 未必 khác 必不.",
          "Identify two concrete changes in imagery, tone or relationship; distinguish 未必 from 必不.",
          "指出两处形象、语气或关系变化，区分未必与必不。",
        ],
        [
          "Không suy từ ba ý kiến thành đa số; đề xuất kiểm tra hiểu và sở thích riêng.",
          "Do not turn three comments into a majority; propose separate checks of understanding and preference.",
          "不由三条意见推出多数，提出分别检查理解与偏好的办法。",
        ],
        [
          "Đánh đổi có người chọn, mục đích và phạm vi; chỉ rõ lời góp ý khác chữ trưng bày.",
          "Scope the trade-off by actor and purpose; distinguish feedback from display copy.",
          "取舍有选择者、目的和范围，区分编辑意见与展示文字。",
        ],
      ],
    },
    speaking: {
      prompt: [
        "Chuẩn bị 280–600 chữ Hán để giới thiệu cho khách lần đầu, rồi đọc/nói thành tiếng. Đọc câu gốc, giải thích hai khác biệt, công nhận lợi ích của bản trực tiếp và mời người nghe kiểm tra phủ định. Không trình bày nhận xét thử đọc thành lựa chọn của tất cả.",
        "Prepare a 280–600-Han-character introduction for first-time visitors and deliver it aloud. Read the original, explain two differences, acknowledge the direct version's value and invite a check of negation. Do not present trial comments as everyone's preference.",
        "准备280—600个汉字的初读者导览并口头表达。读原句，解释两项差别，承认直白版本的入口价值，邀请听众核对否定范围；不把试读意见说成所有人的偏好。",
      ],
      model:
        "各位可以先听原句：“我把半句话留在桥上，等一个未必归来的人。城灯醒着，河却不替我回答。”这里的半句话不要求计算一半字数，灯醒着也把人的状态给了灯。请注意未必：它没有保证回来，却也没有断言不回来。甲二用未尽的话和灯亮着帮助初读者理解，同时减弱了原句的形象。我们可以承认这种入口的价值，而不说它已经保留了全部阅读效果。另一条宣传句加入爱人回家和城灯作证，已创造更完整的故事，应该单独标为新文案。试读三条意见提醒我们，有人看见画面，有人对半句感到困难，有人注意到犹疑；记录不足以说明多数人的选择。我建议入口放简短导读，阅读区保留原句与必要边注。讲解时宁可说明一个关键差别，也不把所有空白填满。请大家比较未必归来与必不归来，哪一种仍容许回来？再说说你会怎样在不补造关系的情况下，让第一次读的人理解这份等待。",
      rubric: [
        [
          "Đọc nguyên câu và đánh dấu lúc chuyển sang lời giải thích của bạn.",
          "Read the original and signal the shift to your explanation.",
          "读出原句，标明转入自己解释的时点。",
        ],
        [
          "Giải thích 未必 và hình ảnh bằng lời dễ hiểu mà không bịa nhân vật hay kết thúc.",
          "Explain uncertainty and imagery accessibly without inventing people or an ending.",
          "易懂地解释未必与形象，不补造人物关系或结局。",
        ],
        [
          "Ngắt theo ý, nối cụm phủ định và nêu chuẩn phát âm đang làm mẫu.",
          "Pause by meaning, keep negation phrases together and identify the modeled pronunciation.",
          "按意义停顿，连读否定短语，说明示范的读法。",
        ],
        [
          "Mời kiểm tra một khác biệt cụ thể thay vì đoán duy nhất ý đồ tác giả.",
          "Invite checking a specific contrast rather than guessing one intention.",
          "邀请核对具体差别，不要求猜唯一作者意图。",
        ],
      ],
    },
    review: [
      [
        "Không nhìn bài, giải thích khác biệt 未必归来／必不归来／终会归来, rồi kiểm tra lại câu nào đảm bảo và câu nào vẫn mở khả năng.",
        "Without the text, distinguish 未必归来, 必不归来 and 终会归来; check which guarantees and which leaves possibilities open.",
        "不看材料解释未必归来、必不归来与终会归来，再核对保证与可能性的差别。",
      ],
      [
        "Chọn câu giàu hình ảnh khác, tạo một lời dẫn dễ hiểu và một chú ngắn. Đánh dấu nghĩa thêm/bỏ, đối chiếu người đọc hiểu gì với họ thích gì trước khi sửa.",
        "Choose another figurative line, make accessible guidance and a brief note, and mark additions/removals. Compare understanding separately from preference before revising.",
        "另选有形象的句子，写易懂导读与短注，标出增删意义；分别比较读者理解和偏好后再修订。",
      ],
    ],
  },
  {
    title: [
      "Tóm tắt thảo luận mà vẫn giữ bất đồng",
      "Summarizing discussion without erasing disagreement",
      "研讨摘要与保留分歧",
    ],
    paragraphs: [
      [
        "社区准备编纂旧车站口述资料册。本课给出虚构研讨会节录与会后摘要，练习听清概念、转述分歧和提出修订。人物车站日期均为练习设定。阅读时区分各人发言、已定事项与摘要添出的结论。",
        "Một cộng đồng dự định biên soạn tập tư liệu kể lại về nhà ga cũ. Bài cung cấp trích đoạn buổi thảo luận giả định và bản tóm tắt sau đó, để luyện nghe rõ khái niệm, thuật lại bất đồng và đề xuất sửa đổi. Nhân vật, ga và ngày đều do bài tập đặt ra. Khi đọc, hãy tách phát biểu của từng người, việc đã xác định và kết luận bản tóm tắt thêm vào.",
        "A community plans an oral-history booklet about an old station. An original fictional seminar extract and its subsequent summary provide practice in clarifying concepts, reporting disagreement and proposing revisions. People, station and dates are exercise settings. Distinguish individual statements, settled matters and conclusions added by the summary.",
      ],
      [
        "来源甲中，整理者许衡先说：“我说统一，是指每条材料都注明讲述者、访谈日期和地点，不是让大家说同一个故事。事情发生的日期另列，别和访谈时间混在一起。”志愿者周岚回应：“格式可以一致，但如果只留下讲得顺的版本，断断续续的回忆也会被抹掉。”",
        "Trong nguồn Giáp, người biên soạn Hứa Hành nói trước: «Tôi nói thống nhất là mỗi tài liệu đều ghi người kể, ngày và nơi phỏng vấn; không phải bắt mọi người kể cùng một chuyện. Ngày xảy ra sự việc ghi riêng, đừng trộn với lúc phỏng vấn». Tình nguyện viên Chu Lam đáp: «Định dạng có thể thống nhất, nhưng nếu chỉ giữ bản kể trôi chảy thì ký ức đứt quãng cũng bị xóa đi». Lời đáp phân biệt cách trình bày chung với điều người kể thực sự nhớ.",
        "In Source A, compiler Xu Heng says: 'By consistency I mean labeling each item with speaker, interview date and place, not making everybody tell one story. Record the event date separately from interview time.' Volunteer Zhou Lan replies: 'The format can be consistent, but keeping only fluent versions would also erase fragmented recollections.' The reply distinguishes shared presentation from what a speaker remembers.",
      ],
      [
        "韩宁接着问：“有人说最后一班车在七月十日，有人说七月十二日。若都收录，是否等于承认两种日期都是真的？”许衡回答：“记录来源不等于确认事实。下一步可查同期公告；目前未核对的说法并列，标明各自是谁回忆的。不能先挑顺耳的日期当作已经查实。”",
        "Hàn Ninh hỏi tiếp: «Có người nói chuyến tàu cuối vào ngày mười tháng bảy, người khác nói ngày mười hai. Nếu lưu cả hai có phải công nhận hai ngày đều đúng?». Hứa Hành đáp: «Ghi nguồn không đồng nghĩa xác nhận sự thật. Bước sau có thể tra thông báo cùng thời; hiện các lời chưa đối chiếu để cạnh nhau và ghi ai nhớ như vậy. Không thể chọn trước ngày nghe thuận tai rồi coi như đã xác minh». Cuộc trao đổi chưa nêu thông báo nào đã được tra.",
        "Han Ning asks: 'One person dates the last train to July tenth and another to July twelfth. Does retaining both mean accepting both dates as true?' Xu answers: 'Recording sources does not confirm facts. We can next consult contemporary notices; currently unverified recollections stay side by side with attribution. We cannot select a pleasing date and call it checked.' No notice has yet been reported as consulted.",
      ],
      [
        "周岚建议：“先做方便检索的摘要，原记录仍保留。摘要里可以说明两种日期待核对，但不能把不同语气合成一个人很确定的话。”韩宁说：“我担心读者看不懂待核对标记。”这句话指出展示困难，还不是反对保存分歧，更没有赞成统一日期。许衡提出先给标记加短释义。",
        "Chu Lam đề nghị: «Trước tiên làm tóm tắt để tiện tìm; vẫn giữ bản ghi gốc. Có thể nói hai ngày đang chờ đối chiếu, nhưng không gộp các giọng khác nhau thành lời quả quyết của một người». Hàn Ninh nói: «Tôi lo khách đọc không hiểu ký hiệu chờ kiểm tra». Câu ấy nêu khó khăn trình bày, chưa phải phản đối lưu bất đồng và cũng chưa tán thành thống nhất ngày. Hứa Hành đề xuất thêm giải thích ngắn cho ký hiệu trước, không nói vấn đề đã giải quyết.",
        "Zhou proposes a searchable summary while retaining original records. It can mark the two dates for checking without merging different voices into one person's certainty. Han worries that readers will not understand that label. This raises a display difficulty, not opposition to preserving disagreement or agreement on one date. Xu proposes a short definition, without saying the problem is already solved.",
      ],
      [
        "来源乙却写成：“三人一致认为应统一叙述，只要收入资料册，便可作为车站史实。韩宁反对保留不同日期，许衡决定用较顺畅的版本替代原记录。”这份摘要把格式、事实与意见混成了一件事，也把提问改写成反对。校对时应逐项指出改动，不必猜记录者是否有意误导。",
        "Nguồn Ất lại viết: «Ba người nhất trí thống nhất câu chuyện; hễ đưa vào tập tư liệu thì có thể xem là sự thật lịch sử nhà ga. Hàn Ninh phản đối giữ ngày khác nhau; Hứa Hành quyết định lấy bản trôi chảy hơn thay bản ghi gốc». Tóm tắt này trộn định dạng, sự thật và ý kiến thành một việc, đồng thời biến câu hỏi thành sự phản đối. Khi kiểm tra, cần chỉ từng chỗ đổi nghĩa; không cần đoán người ghi có cố ý dẫn sai hay không.",
        "Source B says instead: 'All three agreed on one narrative; inclusion in the booklet makes an item a station fact. Han opposed differing dates, and Xu chose a fluent version to replace the originals.' The summary conflates format, facts and opinions and turns a question into opposition. Identify each change when checking, without guessing the recorder's intent.",
      ],
      [
        "我所说的……是指……而不是……，在讨论中用来修复概念的范围。许衡把统一限定为标注格式，并未要求消除不同回忆。复述者可以压缩话语，却须保留这项对照。若只说大家讨论统一，听众仍不知道统一的是字段、事实判断，还是讲述方式。",
        "Trong thảo luận, 我所说的…是指…而不是… giúp sửa phạm vi khái niệm. Hứa Hành giới hạn «thống nhất» ở định dạng ghi nguồn, không yêu cầu xóa hồi ức khác nhau. Người thuật lại có thể rút gọn lời nhưng cần giữ đối chiếu này. Chỉ nói mọi người bàn về thống nhất thì người nghe vẫn không biết đang thống nhất trường thông tin, phán đoán sự thật hay cách kể.",
        "我所说的…是指…而不是… repairs a concept's scope in discussion. Xu confines consistency to source labeling, without demanding removal of conflicting memories. A concise report must retain that contrast. Saying merely that consistency was discussed leaves listeners unsure whether fields, factual judgments or styles of narration are being standardized.",
      ],
      [
        "韩宁的顾虑应被认真回应。读者若把待核对误解为资料不值得看，资料册就没有清楚传达它的用途。可以解释：它表示某项说法尚需比较证据，不等于讲述者说谎，也不等于永远无法判断。请读者试着复述标记的含义，比宣布加了说明就人人懂更能检查这项改动。",
        "Cần đáp lại mối lo của Hàn Ninh một cách nghiêm túc. Nếu khách hiểu «chờ kiểm tra» là tư liệu không đáng đọc, tập tư liệu chưa giải thích rõ công dụng. Có thể nói ký hiệu chỉ một lời kể còn cần so chứng cứ, không đồng nghĩa người kể nói dối hay mãi mãi không thể kết luận. Mời người đọc thử giải thích lại ký hiệu giúp kiểm tra sửa đổi tốt hơn tuyên bố rằng hễ thêm chú thì ai cũng hiểu.",
        "Han's concern deserves a serious response. If readers interpret pending verification as not worth reading, the booklet has not explained its purpose clearly. The label means a claim still needs comparison with evidence, not that its speaker lied or no judgment is ever possible. Asking readers to restate it checks the change better than assuming a note makes it universally understood.",
      ],
      [
        "换个角度看，整理不是只能在杂乱与单一之间选择。共同字段帮助检索，注明来源帮助比较，保留原记录则让后人检查摘要是否改变语气。这三种工作可以并行，但成本不同：逐条整理费时，释义需要试读，查公告还要找到合适材料。建议应写出优先次序，不只说全部都要做好。",
        "Nhìn từ góc khác, biên soạn không chỉ được chọn giữa lộn xộn và một giọng duy nhất. Trường thông tin chung giúp tìm kiếm, ghi nguồn giúp so sánh, giữ bản ghi gốc cho người sau kiểm tra tóm tắt có đổi giọng không. Ba việc có thể làm song song nhưng tốn nguồn lực khác nhau: xử lý từng mục mất giờ, giải thích cần đọc thử, tra thông báo cần tìm đúng tài liệu. Đề xuất phải nêu thứ tự ưu tiên thay vì chỉ nói mọi thứ đều phải tốt.",
        "From another angle, compilation need not choose only between disorder and a single voice. Shared fields aid retrieval, attribution enables comparison, and originals permit checking whether summaries changed tone. These can coexist, with different costs: item-by-item work takes time, definitions need trial reading, and notices require suitable evidence. A recommendation should prioritize work rather than demand that everything be done well.",
      ],
      [
        "会上可先请许衡确认字段，再请周岚选一条摘要与原记录对照，最后请韩宁检查释义能否回应自己的顾虑。这是建议的步骤，不是会中已经完成的决定。若核对发现日期仍冲突，资料册可报告冲突及其根据，不能为了结论整齐而写出没有证据的确定日子。",
        "Trong buổi trao đổi, có thể trước hết nhờ Hứa Hành xác nhận các trường thông tin, rồi nhờ Chu Lam chọn một tóm tắt đối chiếu bản gốc, cuối cùng nhờ Hàn Ninh xem giải thích có đáp ứng mối lo của mình không. Đây là các bước được đề xuất, không phải quyết định buổi họp đã hoàn thành. Nếu đối chiếu xong mà ngày vẫn xung đột, tập tư liệu có thể trình bày xung đột cùng căn cứ, không tạo ngày chắc chắn vô chứng cứ chỉ để kết luận gọn đẹp.",
        "The facilitator could ask Xu to confirm fields, Zhou to compare one summary with its original, and Han to assess whether the definition addresses the concern. These are proposed steps, not completed seminar decisions. If dates remain in conflict after checking, report the conflict and its grounds rather than invent a definite date for a tidier conclusion.",
      ],
      [
        "修订摘要时，用发言者的姓名和讨论状态组织句子：谁定义，谁提出顾虑，谁建议下一步，哪些仍待确认。口头调解则先确认自己听懂的意思，再邀请修正；共同点应帮助继续工作，不是替大家宣布相同立场。",
        "Khi sửa tóm tắt, hãy tổ chức câu theo tên người phát biểu và trạng thái trao đổi: ai định nghĩa, ai nêu lo ngại, ai đề xuất bước sau, điều gì còn chờ xác nhận. Khi điều phối bằng lời, trước tiên kiểm tra cách mình hiểu rồi mời người khác sửa. Điểm chung nên giúp làm tiếp, không phải thay mọi người tuyên bố cùng lập trường.",
        "Organize the revised summary by speaker and discussion status: definitions, concerns, next-step proposals and open confirmations. In oral mediation, check your understanding and invite correction. Common ground should permit further work, not declare that everyone holds the same position.",
      ],
    ],
    explanation: [
      "Làm rõ phạm vi khái niệm và trạng thái phát biểu: định nghĩa, câu hỏi, lo ngại, đề xuất khác nhau. Dùng 我所说的…是指…而不是… sửa hiểu lầm và 换个角度看 mở phương án có căn cứ, không xóa điều nguồn đã nói.",
      "Clarify conceptual scope and speech status: definitions, questions, concerns and proposals differ. Use 我所说的…是指…而不是… to repair misunderstanding and 换个角度看 to offer a grounded alternative without erasing the sources.",
      "厘清概念范围与发言状态：定义、提问、顾虑和建议并不相同。用“我所说的……是指……而不是……”修复误解，以“换个角度看”提出有据方案，不抹去原话。",
    ],
    objectives: [
      [
        "Giữ người nói, đối tượng của định nghĩa và trạng thái xác nhận khi thuật lại.",
        "Preserve speaker, the object of a definition and confirmation status in reporting.",
        "转述时保留发言者、定义对象和确认状态。",
      ],
      [
        "Đối chiếu tóm tắt với lời gốc để phát hiện đổi câu hỏi thành lập trường.",
        "Compare summary and original to detect a question turned into a position.",
        "对照摘要与原话，发现把提问改成立场的变化。",
      ],
      [
        "Điều phối bước tiếp theo có người phụ trách và kiểm tra hiểu mà không tuyên bố đồng thuận trước.",
        "Facilitate actionable next steps and check understanding without declaring advance consensus.",
        "调解可执行的下一步并检查理解，不预先宣布一致。",
      ],
    ],
    points: [
      {
        title: [
          "Sửa phạm vi bằng 我所说的…是指…",
          "Repairing scope with 我所说的…是指…",
          "用“我所说的……是指……”修复范围",
        ],
        explanation: [
          "Cấu trúc này xác định lại nghĩa người nói đang dùng cho một thuật ngữ, rồi đối chiếu nghĩa không định dùng bằng 而不是. Khi thuật lại cần giữ cả đối tượng và phạm vi; người kể không được gán định nghĩa của một người thành ý kiến đã được mọi người chấp thuận.",
          "This structure restates a speaker's intended meaning for a term and contrasts the unintended one with 而不是. Reporting must retain object and scope. One speaker's definition cannot be presented as everybody's endorsed position.",
          "这个结构重述发言者使用术语的特定意义，再用“而不是”排除非本意的解释。转述须保留对象与范围，不能把某人的定义写成全体已认可的立场。",
        ],
        examples: [
          [
            "我所说的统一，是指格式，而不是结论。",
            "Wǒ suǒ shuō de tǒngyī, shì zhǐ géshì, ér bú shì jiélùn.",
            "Điều tôi gọi là thống nhất chỉ định dạng, không phải kết luận.",
            "By consistency I mean the format rather than the conclusion.",
          ],
          [
            "我所说的待核对，是指还需比较证据，而不是已经证明说谎。",
            "Wǒ suǒ shuō de dài héduì, shì zhǐ hái xū bǐjiào zhèngjù, ér bú shì yǐjīng zhèngmíng shuōhuǎng.",
            "Tôi nói chờ đối chiếu là còn cần so chứng cứ, không phải đã chứng minh nói dối.",
            "Pending verification means further evidence comparison, not demonstrated lying.",
          ],
        ],
      },
      {
        title: [
          "Đổi góc nhìn bằng 换个角度看",
          "Reframing with 换个角度看",
          "用“换个角度看”提出替代框架",
        ],
        explanation: [
          "换个角度看 mời nhìn cùng việc qua một tiêu chí khác. Cần giữ dữ kiện và giải thích vì sao khung mới giúp hành động; không dùng câu mở này để né lo ngại có lý, biến dữ kiện chưa kiểm chứng thành thật hoặc gán đồng ý cho người nghe.",
          "换个角度看 invites another criterion for viewing the same issue. Retain facts and explain how the alternative enables action. This opening does not excuse ignoring a grounded concern, treating unchecked claims as facts or assigning agreement to listeners.",
          "“换个角度看”邀请用另一个标准理解同一问题。须保留事实并说明新框架怎样帮助行动；不能借此回避合理顾虑、把未核对内容当作事实，或替听众宣布同意。",
        ],
        examples: [
          [
            "换个角度看，格式一致与保留分歧可以并行。",
            "Huàn ge jiǎodù kàn, géshì yízhì yǔ bǎoliú fēnqí kěyǐ bìngxíng.",
            "Nhìn từ góc khác, thống nhất định dạng và giữ bất đồng có thể cùng thực hiện.",
            "From another angle, consistent format can coexist with disagreement.",
          ],
          [
            "换个角度看，短释义也需要让读者试读。",
            "Huàn ge jiǎodù kàn, duǎn shìyì yě xūyào ràng dúzhě shìdú.",
            "Nhìn từ góc khác, lời giải thích ngắn cũng cần người đọc thử.",
            "From another angle, even a short definition needs trial reading.",
          ],
        ],
      },
    ],
    vocabulary: [
      ["口述", "kǒushù", "kể lại bằng lời", "oral account", "用口头语言讲述"],
      [
        "编纂",
        "biānzuǎn",
        "biên soạn, tập hợp tư liệu",
        "compile",
        "搜集整理材料编成文本",
      ],
      [
        "节录",
        "jiélù",
        "trích một phần ghi chép",
        "extract",
        "从记录中选出的部分",
      ],
      [
        "字段",
        "zìduàn",
        "trường thông tin",
        "data field",
        "记录中的一项固定信息",
      ],
      [
        "访谈",
        "fǎngtán",
        "phỏng vấn trao đổi",
        "interview",
        "通过交谈获取资料",
      ],
      [
        "检索",
        "jiǎnsuǒ",
        "tra tìm thông tin",
        "retrieve information",
        "按线索查找材料",
      ],
      [
        "校对",
        "jiàoduì",
        "đối chiếu để sửa sai",
        "check and correct",
        "比对文字以订正差错",
      ],
      [
        "史实",
        "shǐshí",
        "sự thật lịch sử",
        "historical fact",
        "历史上实际发生的事",
      ],
      ["顾虑", "gùlǜ", "điều lo ngại", "concern", "对可能问题的担心"],
      [
        "释义",
        "shìyì",
        "lời giải nghĩa",
        "definition or gloss",
        "对意义的解释",
      ],
      [
        "分歧",
        "fēnqí",
        "bất đồng hoặc khác biệt quan điểm",
        "disagreement",
        "意见或看法的不同",
      ],
      [
        "归属",
        "guīshǔ",
        "điều thuộc về ai",
        "attribution",
        "属于何人或何种来源",
      ],
      [
        "并列",
        "bìngliè",
        "đặt cạnh nhau",
        "present side by side",
        "放在同一层次一起呈现",
      ],
      [
        "顺耳",
        "shùněr",
        "nghe thuận tai",
        "pleasing to hear",
        "听起来容易接受",
      ],
      ["杂乱", "záluàn", "lộn xộn", "disorderly", "缺乏清楚的组织"],
      [
        "优先次序",
        "yōuxiān cìxù",
        "thứ tự ưu tiên",
        "order of priority",
        "按重要或紧迫程度排列的顺序",
      ],
    ],
    questions: [
      [
        "许衡所说的统一主要指什么？",
        [
          "注明来源和访谈等信息的格式",
          "每个人必须说同一个日期",
          "所有回忆都已经成为史实",
        ],
        0,
        "他明确区分格式与同一故事，事件日期还须与访谈日期分开。",
      ],
      [
        "韩宁对待核对标记的发言是什么状态？",
        [
          "已经投票反对保存不同日期",
          "提出读者理解方面的顾虑",
          "宣布两种日期都核对为真",
        ],
        1,
        "顾虑值得回应，但不能被转写成已经反对或确认事实。",
      ],
      [
        "来源乙哪项表述最需要修正？",
        [
          "周岚关注原记录与摘要的关系",
          "许衡讨论标注格式",
          "只要收录便可作为车站史实",
        ],
        2,
        "记录来源不等于确认事实；这一结论与原话相反。",
      ],
      [
        "查同期公告在来源甲中属于什么？",
        [
          "准备进行的证据比较步骤",
          "已经完成并确定七月十日",
          "已经证明所有讲述者说谎",
        ],
        0,
        "可查是下一步方案，节录没有已核对的公告结果。",
      ],
      [
        "哪种处理最能保留原记录和摘要的关系？",
        [
          "用顺畅版本永久替代原话",
          "摘要便于检索，保留来源及原话供对照",
          "把不同语气合为一个人的确定结论",
        ],
        1,
        "摘要与原记录用途不同，方便检索不能抹掉声音和确认范围。",
      ],
      [
        "如何回应韩宁的展示困难更符合材料？",
        [
          "宣布加释义后所有人必定懂",
          "把待核对都删掉以免提问",
          "试读短释义，请读者复述其含义",
        ],
        2,
        "这是可检查的理解方式，不把解释的存在等同于已实现理解。",
      ],
    ],
    typing: [
      "按短语写完整句子，以“换个角度看”开头：可以并行／换个角度看／格式一致与保留分歧。",
      "换个角度看，格式一致与保留分歧可以并行。",
      "先引出观察角度，再说明两个工作可并行；没有说全部意见已经一致。",
    ],
    pronunciation: [
      [
        "校对",
        "jiàoduì",
        "校对 đọc jiàoduì, khác xiào trong 学校. Đọc từ riêng rồi đặt vào 校对摘要 để luyện nối với đối tượng; ngắt ở ranh giới ý cần giải thích, không chen ngắt vào giữa từ. Nhận nghĩa đối chiếu/sửa giúp nhớ cách đọc 校 trong ngữ cảnh này.",
        "校对 is jiàoduì, distinct from xiào in 学校. Read the word alone, then connect it to its object in 校对摘要. Pause at a meaning boundary rather than inside the word. Its checking-and-correction meaning helps recall this contextual reading of 校.",
        "“校对”读jiàoduì，与“学校”的xiào有别。先单读，再放进“校对摘要”连读，停顿放在意义边界，避免在词中插入不必要的停顿。联系比对订正的意义，记住这里校的读音。",
      ],
      [
        "而不是结论",
        "ér bú shì jiélùn",
        "Trong 而不是结论, 不 chuyển bú trước 是 thanh bốn. Ngắt nhẹ trước 而不是 để nghe rõ đối tượng bị loại trừ, nhưng giữ nối trong cụm phủ định. Không đọc tất cả bằng nhấn tuyệt đối khiến người nghe tưởng bạn bác cả ý kiến thay vì sửa phạm vi.",
        "In 而不是结论, 不 becomes bú before fourth-tone 是. A small pause before 而不是 helps identify the excluded meaning while keeping negation together. Avoid blanket emphatic delivery that sounds like rejection of the entire contribution.",
        "“而不是结论”中，不在四声是前读bú。可在“而不是”前略停，突出排除对象，内部保持连读；避免一概重读，让范围修复听成对整项意见的否定。",
      ],
    ],
    writing: {
      prompt: [
        "Viết 280–600 chữ Hán sửa nguồn Ất cho nhóm biên soạn. Giữ người nói, định nghĩa, lo ngại và điều còn chưa kiểm chứng; đề xuất thứ tự xử lý nguồn/tóm tắt/chú giải có bước kiểm tra hiểu. Không bịa biểu quyết hay kết quả tra thông báo.",
        "Write 280–600 Han characters revising Source B for the compilers. Preserve speakers, definitions, concerns and unchecked matters; prioritize records, summaries and definitions with a check of understanding. Invent neither a vote nor a notice-check result.",
        "用280—600个汉字为整理组修订来源乙。保留发言者、定义、顾虑与未核对事项，提出资料、摘要及释义的处理次序并检查理解；不补造表决或查公告的结果。",
      ],
      model:
        "修订摘要首先要恢复统一的对象。许衡所说的是讲述者、访谈日期和地点等字段，不是要求每个人说同一故事；事件日期也须另列。周岚建议做检索摘要并保留原记录，还提醒不能把不同语气合成一个人的确定判断。韩宁提出的是读者能否理解待核对标记的顾虑，并未反对保存不同日期。因此，三人一致统一叙述、收录即可当作史实，以及用顺畅版本替代原记录，都不是节录已确立的决定。七月十日与十二日目前是分别有来源的回忆；查同期公告只是下一步方案，不能说核对已经完成。我建议先确认字段与日期分类，再选一条摘要核对原话，随后试读标记释义，请读者复述其含义。这样既回应韩宁的展示困难，也不把待核对解释成说谎或永远无法判断。换个角度看，格式一致、证据比较和保留声音可以共同推进，但应排出先后并检查成本。下一次会面再确认谁负责哪项以及尚存分歧，不替参与者预先宣布一致。",
      rubric: [
        [
          "Giữ thống nhất ở định dạng; phân biệt ngày sự kiện với ngày phỏng vấn.",
          "Keep consistency scoped to format; distinguish event and interview dates.",
          "把统一限定为格式，区分事件与访谈日期。",
        ],
        [
          "Không đổi câu hỏi, lo ngại hay đề xuất thành phản đối, đồng thuận hoặc quyết định đã xong.",
          "Do not turn questions, concerns or proposals into opposition, consensus or completed decisions.",
          "不把提问、顾虑或建议改成反对、一致或已完成决定。",
        ],
        [
          "Hai ngày còn có nguồn khác nhau và chờ kiểm tra; không nói đã tra được kết quả.",
          "Retain differing attributed dates pending checking; do not report a result already obtained.",
          "保留有来源的日期分歧及待核对状态，不说已经查得结果。",
        ],
        [
          "Có thứ tự ưu tiên và kiểm tra người đọc hiểu ký hiệu, không hứa tất cả ai cũng hiểu.",
          "Prioritize work and check understanding of labels without promising universal comprehension.",
          "提出先后次序并检查标记理解，不保证人人懂。",
        ],
      ],
    },
    speaking: {
      prompt: [
        "Chuẩn bị 280–600 chữ Hán làm người điều phối buổi thảo luận rồi nói thành tiếng: kiểm tra cách hiểu với từng người, sửa ba chỗ đổi nghĩa của nguồn Ất và đề nghị bước sau. Mời họ sửa lời thuật lại của bạn, không tuyên bố đồng thuận thay họ.",
        "Prepare a 280–600-Han-character seminar mediation and deliver it aloud. Check understanding with participants, repair three changes in Source B and propose next steps. Invite corrections to your account instead of announcing consensus for them.",
        "准备280—600个汉字的研讨调解并口头表达。向各人确认理解，修正来源乙三项意义变化并建议下一步。邀请对方修正自己的转述，不替他们宣布一致。",
      ],
      model:
        "我先确认一下：许衡，你所说的统一，是标注格式一致，而不是每个人都给出同一日期，对吗？周岚的建议是做检索摘要，同时保留原记录和语气差别。我听到韩宁担心的是读者看不懂待核对，并不是已经反对收录两种回忆；如果我理解不对，请你修正。来源乙把这几项写成统一叙述，还把收录等同史实，需要逐项改回去。七月十日和十二日现在仍是不同讲述者的回忆，查公告只是准备做的比较，不是已经获得的核对结果。换个角度看，我们不必在杂乱和一个声音之间二选一。可以先确认共同字段，把访谈时间与事件日期分开，再拿一条摘要对照原记录。接着请初读者说明待核对是什么意思，看看短释义有没有回应展示困难。最后才讨论公告材料由谁查、何时回来报告。请大家确认哪些步骤愿意承担，哪些意见还不同；我会在摘要里分别写明建议、确认和待解决的问题，而不把提问改成反对或同意。",
      rubric: [
        [
          "Dẫn đúng người và hỏi xác nhận cách hiểu, không suy ý định thầm kín.",
          "Attribute statements and ask for confirmation without inventing hidden intent.",
          "准确注明发言者并询问确认，不猜隐秘意图。",
        ],
        [
          "Nêu giới hạn đối chiếu ngày và phản hồi lo ngại hiểu ký hiệu một cách cụ thể.",
          "State date-checking limits and respond concretely to label comprehension.",
          "说明日期核对的范围，具体回应标记理解的顾虑。",
        ],
        [
          "Đổi góc nhìn mà vẫn giữ nguồn, nguyên bản và thứ tự việc cần làm.",
          "Reframe while retaining sources, originals and a work sequence.",
          "转换角度时仍保留来源、原记录与工作次序。",
        ],
        [
          "Ngắt khi chuyển người/ý và đọc đúng 校对, 不 trước 是; cho người khác cơ hội sửa.",
          "Pause at speaker/topic shifts, pronounce 校对 and 不 before 是, and allow correction.",
          "按发言者与话题转换停顿，读准校对及不是中的变调，留出修正机会。",
        ],
      ],
    },
    review: [
      [
        "Không nhìn bài, ghi ai định nghĩa, ai lo ngại, ai đề xuất và điều nào còn chờ đối chiếu. Kiểm tra xem có tự biến đề nghị thành quyết định không.",
        "Without the text, identify definitions, concerns, proposals and pending checks. Look for a proposal mistakenly promoted to a decision.",
        "不看材料写出定义、顾虑、建议及待核对事项，再检查是否把建议升级为决定。",
      ],
      [
        "Chọn trao đổi khác có một từ đa nghĩa, viết hai câu sửa phạm vi và tóm tắt theo người nói. Xin người tham gia xác nhận rồi mới ghi mục đã đồng ý.",
        "In another exchange with an ambiguous term, repair its scope in two sentences and summarize by speaker. Seek participant confirmation before recording agreement.",
        "另选有歧义术语的交流，用两句修复范围并按发言者摘要；获得确认后再记录已同意事项。",
      ],
    ],
  },
  {
    title: [
      "Từ kết quả thử đọc đến lời kết luận",
      "From reading-trial findings to conclusions",
      "从阅读试验结果到结论",
    ],
    paragraphs: [
      [
        "本课比较一份虚构阅读试验报告与宣传稿，练习把研究发现转述给非专业读者。材料中的人数、题目与结果均为语言练习设定，不是真实教育研究。分析既要保留观察到的差别，也要检查研究设计允许怎样解释，不能用谨慎一词把所有结果都说成没有意义。",
        "Bài này so một báo cáo thử đọc giả định với bài quảng bá, để luyện thuật lại phát hiện nghiên cứu cho người không chuyên. Số người, câu hỏi và kết quả đều được đặt ra cho việc học ngôn ngữ, không phải nghiên cứu giáo dục thật. Phân tích cần giữ khác biệt đã quan sát và xem thiết kế cho phép giải thích thế nào; không dùng chữ “thận trọng” để coi mọi kết quả là vô nghĩa.",
        "This unit compares a fictional reading-trial report with publicity copy to practice communicating research to nonspecialists. Participants, questions and findings are language-exercise settings, not actual educational research. Retain observed differences while examining what the design permits; caution should not erase all meaning from the results.",
      ],
      [
        "来源甲记述：二十名自愿参加者先读旧格式的讲座通知，再读新格式的读书会通知，每次两分钟。新格式有小标题、分段和日期标记；两份通知的内容不同，顺序对所有人相同。每次阅读后立即回答六道题，不准返回通知，旧通知平均答对四题，新通知平均答对五题。",
        "Nguồn Giáp ghi: hai mươi người tự nguyện đọc thông báo buổi nói chuyện ở định dạng cũ trước, rồi thông báo nhóm đọc ở định dạng mới; mỗi lần hai phút. Bản mới có tiêu đề nhỏ, chia đoạn và đánh dấu ngày. Nội dung hai thông báo khác nhau và mọi người đều đọc cùng thứ tự. Ngay sau mỗi lượt họ trả lời sáu câu, không được xem lại thông báo. Trung bình bản cũ đúng bốn câu, bản mới đúng năm câu.",
        "Source A reports twenty volunteers reading an old-format lecture notice first and a new-format reading-group notice second, two minutes each. The new layout adds subheadings, paragraph breaks and date markers. Content differs and order is the same for everyone. Six questions follow each reading immediately, without returning to the notice. Mean correct answers are four for the old notice and five for the new.",
      ],
      [
        "报告将这个差别称为本次即时答题成绩的提高，同时列出限制：没有交换阅读顺序，也没有用相同内容比较两种格式。第二次成绩较高，可能与熟悉任务、内容难度或格式有关，现有安排无法把它们分开。报告未测数日后的记忆，也没有测所有语言能力。",
        "Báo cáo gọi khác biệt là tăng điểm trả lời ngay trong lượt thử này, đồng thời nêu giới hạn: không đổi thứ tự đọc và không dùng cùng nội dung để so hai định dạng. Điểm lần hai cao hơn có thể liên quan việc quen nhiệm vụ, độ khó nội dung hoặc định dạng; bố trí hiện tại không tách được chúng. Báo cáo chưa đo trí nhớ sau vài ngày và cũng chưa đo toàn bộ năng lực ngôn ngữ.",
        "The report calls this an increase in immediate question scores for this trial, listing the lack of order reversal and same-content comparison. Familiarity, content difficulty or layout could contribute to the higher second score; the arrangement cannot separate them. It tested neither memory days later nor overall language proficiency.",
      ],
      [
        "来源乙却写：“重新排版使阅读能力提高四分之一，对所有读者都有效，因此今后可以取消人工解释。”它抓住平均四题变五题，却把特定任务成绩改称阅读能力，又把同时出现的变化写成单一原因。二十名自愿者的平均值，也不能说明每个人都提高，更不能代表全部读者。",
        "Nguồn Ất viết: «Đổi dàn trang khiến năng lực đọc tăng một phần tư, có hiệu quả với mọi người đọc, nên sau này có thể bỏ giải thích trực tiếp». Nó dùng số trung bình từ bốn lên năm nhưng đổi điểm một nhiệm vụ cụ thể thành năng lực đọc, rồi biến thay đổi cùng xuất hiện thành một nguyên nhân duy nhất. Trung bình của hai mươi người tự nguyện không chứng minh từng người đều tăng, càng không đại diện tất cả người đọc.",
        "Source B claims that relayout raised reading ability by a quarter, works for all readers and permits removing human explanations. It uses the means of four and five but turns a particular task score into reading ability and an accompanying change into a sole cause. A volunteer-group mean establishes neither improvement for every individual nor effects on all readers.",
      ],
      [
        "四到五增加一题，相对原来的四题是百分之二十五。若只数每组六题中的平均错误，二降到一，确实少了一半。这两种计算可描述本次题目表现，但不能因此宣布能力加倍或格式效果已被证明。解释数字时，须同时说出题目总数、计量对象和比较条件，而不只挑显眼的比例。",
        "Từ bốn lên năm là thêm một câu, bằng hai mươi lăm phần trăm so với bốn câu ban đầu. Nếu chỉ đếm số sai trung bình trong mỗi bộ sáu câu, từ hai xuống một đúng là giảm một nửa. Cả hai phép tính mô tả kết quả câu hỏi ở lượt này, nhưng không cho phép tuyên bố năng lực gấp đôi hay đã chứng minh tác dụng định dạng. Giải thích số phải nói tổng câu, đại lượng và điều kiện so sánh, không chỉ chọn tỷ lệ nổi bật.",
        "Four to five is one additional correct answer, a twenty-five-percent increase relative to four. Mean errors within each six-question set fall from two to one, genuinely halving. These calculations describe trial question performance, not doubled ability or demonstrated layout effects. Give question totals, measures and comparison conditions instead of selecting a striking ratio.",
      ],
      [
        "仅凭两次平均成绩，尚不足以把差别归因于排版。这个表述限制的是原因判断，不是否认五比四高。若要进一步比较格式，就应尽量保持内容与题目可比，并考虑安排不同阅读顺序；还须报告参与者如何选择、有无未取得的数据，以及个人成绩的分布，而不以总数代替每个人。",
        "Chỉ dựa hai điểm trung bình vẫn chưa đủ quy khác biệt cho dàn trang. Câu này giới hạn phán đoán nguyên nhân, không phủ nhận năm lớn hơn bốn. Muốn so định dạng thêm, cần giữ nội dung và câu hỏi có tính so sánh, cân nhắc bố trí thứ tự đọc khác nhau. Cũng cần báo cách chọn người, có dữ liệu chưa thu được hay không và phân bố điểm cá nhân; không lấy tổng thay cho mỗi người.",
        "Two mean scores alone are insufficient to attribute the difference to layout; this limits causation, not the fact that five exceeds four. Further comparison should keep content and questions comparable and consider different reading orders. Report selection, whether any data are missing, and individual score distributions rather than substituting an aggregate for each person.",
      ],
      [
        "改进设计仍不自动产生理想结果。即使下一轮控制了内容，也要说明测的是找信息、理解关系，还是长期记忆；它们可以需要不同任务。想讨论取消解释，还应观察哪些人仍需帮助以及解释解决什么困难。研究支持某项改动，不等于所有服务都该被替换。",
        "Cải thiện thiết kế không tự sinh kết quả mong muốn. Dù vòng sau giữ nội dung ổn định, vẫn phải nói đang đo tìm thông tin, hiểu quan hệ hay nhớ lâu dài; những việc này có thể cần nhiệm vụ khác nhau. Muốn bàn bỏ giải thích, còn cần quan sát ai vẫn cần giúp và giải thích gỡ khó gì. Nghiên cứu hỗ trợ một thay đổi không đồng nghĩa mọi dịch vụ phải bị thay thế.",
        "Better design does not automatically yield desired findings. Even with content controlled, specify whether the task measures information retrieval, relational understanding or long-term memory; these may require different tasks. Removing explanations also requires examining who still needs help and what explanations address. Support for one change does not entail replacing every service.",
      ],
      [
        "给公众写短评时，可先说参加者在第二份通知的即时题目中平均多答对一题，再在同一段说明内容与顺序的差异，最后提出需要怎样补充比较。把限制放到读者看得见的位置，能避免标题制造的确定感。也不宜反过来说排版毫无作用，因为本次设计同样无法证明这个断言。",
        "Khi viết bình ngắn cho công chúng, có thể nói trước người tham gia trung bình đúng thêm một câu trong bộ hỏi ngay sau thông báo thứ hai, rồi ngay cùng đoạn nêu khác biệt nội dung và thứ tự, cuối cùng đề xuất cách so bổ sung. Đặt giới hạn nơi người đọc nhìn thấy giúp tránh độ chắc chắn do tiêu đề tạo ra. Cũng không nên nói ngược rằng dàn trang hoàn toàn vô tác dụng, vì thiết kế này cũng không chứng minh được quả quyết đó.",
        "A public comment can start with one additional correct immediate answer on the second notice, state content/order differences in the same paragraph and propose further comparison. Visible limitations counteract certainty manufactured by a headline. Nor should it claim layout has no effect; this design cannot establish that either.",
      ],
      [
        "口头答问时，先确认听众问的是数字还是结论，再用六题、四题、五题解释计量。遇到那到底有没有用，不必在万能与无效间选一边，可以说明目前观察到什么、暂不能解释什么、下一步如何检验。这样既给出实质信息，也让建议与已有发现保持不同状态。",
        "Khi trả lời miệng, trước hết xác định người nghe hỏi con số hay kết luận, rồi dùng sáu câu, bốn và năm để giải thích đại lượng. Gặp câu “vậy có ích hay không”, không cần chọn giữa thần kỳ và vô dụng: nói rõ đã quan sát gì, tạm chưa giải thích gì và sẽ kiểm tra ra sao. Cách ấy cung cấp thông tin thực chất đồng thời giữ đề xuất ở trạng thái khác phát hiện đã có.",
        "In spoken questions, first distinguish a query about numbers from one about conclusions, then use six, four and five to explain measurement. If asked whether it works, avoid a choice between miraculous and useless: state observations, unresolved explanation and next checks. This supplies substantive information while keeping proposals distinct from existing findings.",
      ],
    ],
    explanation: [
      "Giữ đúng đại lượng của con số và so thiết kế trước khi quy nguyên nhân. 仅凭…尚不足以… giới hạn điều chứng cứ hỗ trợ; 若要…就应… nêu việc cần làm cho mục đích mới, không công bố kết quả của nghiên cứu chưa diễn ra.",
      "Preserve a number's measure and compare designs before attributing cause. 仅凭…尚不足以… limits evidential support; 若要…就应… states work for a new purpose, without announcing findings from an unperformed study.",
      "保留数字所衡量的对象，先比较设计再归因。“仅凭……尚不足以……”限定证据支持，“若要……就应……”提出新目的所需工作，不宣布尚未进行的研究结果。",
    ],
    objectives: [
      [
        "Thuật lại kết quả với tổng câu, điểm trung bình và điều kiện đọc đúng phạm vi.",
        "Report findings with question totals, means and reading conditions within scope.",
        "按题目总数、平均成绩和阅读条件准确转述结果。",
      ],
      [
        "Phân biệt khác biệt quan sát với nguyên nhân, cá nhân và năng lực lâu dài.",
        "Distinguish an observed difference from cause, individual effects and enduring ability.",
        "区分观察差别、原因、个人效果与长期能力。",
      ],
      [
        "Viết nhận xét công chúng và trả lời câu hỏi bằng dữ kiện, giới hạn và bước kiểm tra.",
        "Write a public comment and answer questions using findings, limits and next checks.",
        "用发现、限制与下一步检验写公众短评并答问。",
      ],
    ],
    points: [
      {
        title: [
          "Giới hạn chứng cứ: 仅凭…尚不足以…",
          "Bounding evidence: 仅凭…尚不足以…",
          "用“仅凭……尚不足以……”限定证据",
        ],
        explanation: [
          "仅凭 giới hạn cơ sở đang dùng; 尚不足以 nói cơ sở ấy chưa đủ cho kết luận cụ thể. Nó không phủ nhận quan sát ban đầu hay chứng minh kết luận ngược lại. Phải nêu chính xác điều chưa được hỗ trợ, chẳng hạn nguyên nhân khác với điểm trung bình, rồi nói cần thêm so sánh gì.",
          "仅凭 bounds the basis being used; 尚不足以 says it is currently inadequate for a specified conclusion. It neither denies the observation nor proves its opposite. Identify the unsupported inference, such as cause rather than a mean score, and what further comparison is needed.",
          "“仅凭”限定当前依据，“尚不足以”表示它暂不够支持某项具体结论，并不否认观察或证明相反结论。须说清未获支持的是原因还是平均成绩等判断，再指出还需什么比较。",
        ],
        examples: [
          [
            "仅凭平均成绩，尚不足以说明原因。",
            "Jǐn píng píngjūn chéngjì, shàng bù zú yǐ shuōmíng yuányīn.",
            "Chỉ dựa điểm trung bình vẫn chưa đủ giải thích nguyên nhân.",
            "Mean scores alone are currently insufficient to explain the cause.",
          ],
          [
            "仅凭一次即时答题，尚不足以判断长期记忆。",
            "Jǐn píng yí cì jíshí dátí, shàng bù zú yǐ pànduàn chángqī jìyì.",
            "Một lượt trả lời ngay chưa đủ phán đoán trí nhớ lâu dài.",
            "One immediate-question session alone cannot establish long-term memory.",
          ],
        ],
      },
      {
        title: [
          "Đề nghị theo mục đích: 若要…就应…",
          "Purpose-linked proposals: 若要…就应…",
          "用“若要……就应……”提出相应工作",
        ],
        explanation: [
          "若要 đặt mục đích ở điều kiện giả định; 就应 nêu việc tương ứng cần cân nhắc hoặc thực hiện. Trong bài, đó là đề nghị cho lần so sánh sau chứ chưa phải quy trình đã chạy; một điều kiện cải thiện cũng không tự bảo đảm tất cả sai lệch biến mất hoặc kết quả như mong đợi.",
          "若要 makes a purpose conditional; 就应 proposes corresponding work to consider or perform. Here it concerns a later comparison, not one already conducted. An improved condition does not automatically remove every bias or guarantee desired findings.",
          "“若要”把目的放在假设条件中，“就应”提出相应考虑或工作。本课指向以后比较，不能说成已经实施；改善一项条件也不自动排除所有偏差或保证预期结果。",
        ],
        examples: [
          [
            "若要比较格式，就应保持内容一致。",
            "Ruò yào bǐjiào géshì, jiù yīng bǎochí nèiróng yízhì.",
            "Muốn so định dạng thì nên giữ nội dung thống nhất.",
            "To compare formats, content should be held consistent.",
          ],
          [
            "若要测长期记忆，就应另设任务。",
            "Ruò yào cè chángqī jìyì, jiù yīng lìng shè rènwù.",
            "Muốn đo trí nhớ lâu dài thì nên đặt nhiệm vụ riêng.",
            "Testing long-term memory requires a separate task.",
          ],
        ],
      },
    ],
    vocabulary: [
      [
        "归因",
        "guīyīn",
        "quy cho nguyên nhân",
        "attribute a cause",
        "把结果解释为某种原因所致",
      ],
      [
        "排版",
        "páibǎn",
        "bố trí chữ trên trang",
        "layout",
        "安排文字在页面上的形式",
      ],
      ["即时", "jíshí", "ngay lúc đó", "immediate", "当时随即进行的"],
      ["计量", "jìliáng", "đo bằng đại lượng", "measurement", "用明确单位衡量"],
      [
        "可比",
        "kěbǐ",
        "có thể so sánh hợp lý",
        "comparable",
        "具备适当比较条件",
      ],
      [
        "分布",
        "fēnbù",
        "phân bố dữ liệu",
        "distribution",
        "各个数据在范围中的状况",
      ],
      ["自愿", "zìyuàn", "tự nguyện", "voluntary", "出于本人意愿"],
      [
        "控制",
        "kòngzhì",
        "giữ điều kiện trong phạm vi xét",
        "control conditions",
        "使某项条件保持在指定范围",
      ],
      [
        "相对",
        "xiāngduì",
        "so với một mốc",
        "relative to a base",
        "与给定参照相比较",
      ],
      ["差别", "chābié", "khác biệt", "difference", "不同之处"],
      [
        "平均值",
        "píngjūnzhí",
        "giá trị trung bình",
        "mean value",
        "总量按数量平均后的数值",
      ],
      ["顺序", "shùnxù", "thứ tự", "order", "先后排列"],
      [
        "限制",
        "xiànzhì",
        "giới hạn của việc giải thích",
        "limitation",
        "适用或判断范围的界限",
      ],
      ["长期", "chángqī", "dài hạn", "long-term", "较长时间持续的"],
      ["解释", "jiěshì", "giải thích", "explanation", "说明意义或原因"],
      ["显眼", "xiǎnyǎn", "nổi bật dễ thấy", "conspicuous", "容易引起注意"],
    ],
    questions: [
      [
        "来源甲直接观察到的变化是什么？",
        [
          "第二份通知的即时题目平均多答对一题",
          "每个人的全部阅读能力都提高",
          "数日后的记忆已达到同样效果",
        ],
        0,
        "计量是即时题目平均成绩，报告没有个体或长期能力结论。",
      ],
      [
        "为何暂不能把差别单独归因于格式？",
        [
          "因为五和四之间没有差别",
          "内容不同且顺序相同，其他影响未分开",
          "因为任何阅读试验都不可能比较",
        ],
        1,
        "设计中内容和顺序未适当分开，限制原因解释，不否认平均值变化。",
      ],
      [
        "六题中平均错误二到一，哪种解释有依据？",
        [
          "阅读能力因此加倍",
          "所有人今后都不需要帮助",
          "本次平均错误数少一半，但不能据此证明格式效果",
        ],
        2,
        "算术可以描述本次计量，不能把题目错误数扩张成能力或原因。",
      ],
      [
        "对来源乙最准确的修订是什么？",
        [
          "保留平均成绩变化，修正能力、因果和全体适用的断言",
          "删掉五比四高，因为原因未知",
          "确认排版已证明对所有人毫无作用",
        ],
        0,
        "修订须保留可观察事实，并限定尚未得到支持的解释。",
      ],
      [
        "若要讨论长期记忆，下一步应注意什么？",
        [
          "把即时答题直接改名为长期结果",
          "另设能观察长期记忆的任务和时点",
          "只改标题便可证明长期效果",
        ],
        1,
        "目标改变需要适合该目标的观察；本次没有测数日后的记忆。",
      ],
      [
        "是否取消人工解释应怎样判断？",
        [
          "用一个平均值替代所有服务需求",
          "因结果有限而永远禁止调整服务",
          "另看谁仍需帮助以及解释解决哪些困难",
        ],
        2,
        "改版题目表现并未衡量各读者的人工作用需求，须另行观察。",
      ],
    ],
    typing: [
      "按短语组成完整句子，以“仅凭平均成绩”开头：说明原因／尚不足以／仅凭平均成绩。",
      "仅凭平均成绩，尚不足以说明原因。",
      "限定所用依据与暂不能支持的原因判断，不否认平均成绩本身。",
    ],
    pronunciation: [
      [
        "差别",
        "chābié",
        "差别 đọc chābié, âm chā thanh một trong nghĩa khác biệt. Không thay bằng chà của nghĩa kém trong câu 成绩很差. Đọc từ riêng rồi nối vào 成绩的差别; khi giải thích nguyên nhân, ngắt theo mệnh đề thay vì ngắt giữa hai âm tiết.",
        "差别 is chābié, with first-tone chā for difference. Do not substitute chà from 成绩很差, meaning poor results. Read the word alone, then connect it in 成绩的差别 and pause by clause when explaining causes.",
        "“差别”读chābié，差是表示不同的第一声，不套用“成绩很差”的chà。先单读再放入“成绩的差别”连读；解释原因时按分句停顿，不在词中割裂。",
      ],
      [
        "四分之一",
        "sì fēn zhī yī",
        "Phân số 四分之一 đọc mẫu số bốn trước, tử số một sau: sì fēn zhī yī. Ở cuối cụm này 一 giữ yī; ví dụ 一次 trong câu đọc liền là yí cì. Khi đối chiếu bốn và năm câu, ngắt sau đại lượng để người nghe biết tỷ lệ đang tính trên mốc nào.",
        "四分之一 gives the denominator four before numerator one: sì fēn zhī yī. Phrase-final 一 stays yī here; connected 一次 in the example is yí cì. Pause after a measure when contrasting four and five so listeners can identify the ratio's base.",
        "“四分之一”先说分母四，再说分子一，句末一读yī；例句“一次”连读为yí cì。比较四题与五题时，可在计量对象后停顿，让听众听清比例的参照。",
      ],
    ],
    writing: {
      prompt: [
        "Viết 280–600 chữ Hán sửa bài quảng bá cho độc giả không chuyên. Giải thích ít nhất hai con số, giữ kết quả quan sát và hai giới hạn thiết kế; nêu bước so sánh tiếp cùng điều chưa được đo. Không biến kế hoạch thành phát hiện đã có.",
        "Write 280–600 Han characters revising publicity for nonspecialists. Explain at least two numbers, retain the observation and two design limits, and propose further comparison with unmeasured outcomes. Do not turn plans into existing findings.",
        "用280—600个汉字为非专业读者修订宣传稿。解释至少两项数字，保留观察与两项设计限制，提出后续比较及未测目标；不把计划写成已有发现。",
      ],
      model:
        "我建议把宣传稿改为：二十名自愿者先后阅读两份内容不同的通知，在第二份新格式通知后的六道即时题目中，平均答对五题，比第一份的四题多一题。四到五相对原成绩增加百分之二十五，平均错误从二到一也可说少了一半，但计量对象都是本次题目表现，不是全部阅读能力。所有人顺序相同，内容也不同，仅凭两次平均成绩，尚不足以把差别归因于排版，更不能说对所有读者有效。报告的观察值得保留，而原因与长期记忆仍需研究。若要比较格式，就应考虑可比内容、题目和不同阅读顺序，并报告个人成绩与参与者选择。改进安排也不保证得到预期结果，须先说明要测哪项理解。至于取消人工解释，应另看哪些人仍需帮助以及帮助解决什么问题。我支持继续试验，但不把下一轮计划写成已有发现，也不从证据不足反推排版毫无作用。标题与正文都应让这项界限看得见。",
      rubric: [
        [
          "Nêu sáu câu, điểm bốn/năm và tỷ lệ đúng đại lượng; không biến điểm thành năng lực chung.",
          "Give six questions, four/five means and ratios with their measures; do not equate scores with general ability.",
          "给出六题、四五题平均值及其计量比例，不把成绩改称全部能力。",
        ],
        [
          "Giữ nội dung/thứ tự khác nhau và không suy trung bình thành từng người hoặc toàn bộ dân số.",
          "Retain content/order issues and avoid extending a mean to each person or everyone.",
          "保留内容与顺序问题，不把平均值扩展到每个人或全部人群。",
        ],
        [
          "Nêu nguyên nhân chưa xác định mà không phủ nhận kết quả hoặc chứng minh tác dụng bằng không.",
          "Leave cause unresolved without denying findings or asserting zero effect.",
          "保留原因未明，不否认结果，也不断言作用为零。",
        ],
        [
          "Đề xuất nhiệm vụ hợp mục đích, giữ bước tương lai riêng và không tự bỏ giải thích cho mọi người.",
          "Match further tasks to purpose, distinguish future steps and do not remove help for all.",
          "后续任务对应目的，区分未来步骤，不擅自取消所有人的帮助。",
        ],
      ],
    },
    speaking: {
      prompt: [
        "Chuẩn bị 280–600 chữ Hán trả lời công chúng hỏi “tăng một phần tư là gì” và “vậy có ích hay không”, rồi nói thành tiếng. Giải thích số trước, phân biệt nguyên nhân với kết quả, và nêu cách kiểm tra tiếp. Mời người nghe nhắc lại giới hạn của kết luận.",
        "Prepare a 280–600-Han-character public answer to 'what does a quarter higher mean?' and 'does it work?', then deliver it. Explain numbers, distinguish cause from findings and suggest checks. Invite listeners to restate the conclusion's limits.",
        "准备280—600个汉字回答公众的“提高四分之一是什么意思”和“到底有没有用”，再口头表达。先解释数字，区分原因与结果，说明后续检验，并邀请听众复述结论范围。",
      ],
      model:
        "如果大家问四分之一从哪里来，我们先看六道题：第一次平均答对四题，第二次五题，多一题相对于四题是百分之二十五。按平均错误数看，二题变一题，也确实少了一半。这两个比例说明本次题目表现的差别，却没有把原因一起证明。参加者先读旧通知，再读内容不同的新通知，顺序也没有交换，所以熟悉任务、内容和格式的影响暂不能分开。我们不应把五比四高说成没有意义，也不能直接称为阅读能力提高。若要继续比较，就应安排可比的内容和题目，并考虑不同顺序；测长期记忆还需另外的任务。我建议把观察、解释和下一步分三部分介绍。有人问能否取消解释时，先承认新设计可能提供帮助，再指出本次没有测哪些读者仍需人工补充。我们可以用更好的比较回答问题，而不用在万能和无效之间仓促选边。请各位试着复述：哪项数字已经观察到，哪项原因还不能下结论？",
      rubric: [
        [
          "Giải thích mẫu số, mốc so sánh và đại lượng bằng lời dễ hiểu.",
          "Explain denominator, base and measure accessibly.",
          "用易懂话说明分母、参照与计量对象。",
        ],
        [
          "Trả lời cả con số lẫn kết luận; không chọn giữa hai cực tuyệt đối.",
          "Answer both numerical and interpretive questions without an absolute either/or.",
          "同时回答数字与结论，不在两个绝对选项间选边。",
        ],
        [
          "Đọc đúng 差别 và phân số, ngắt theo dữ kiện/giới hạn/đề nghị.",
          "Pronounce 差别 and fractions and pause by findings, limits and proposals.",
          "读准差别及分数，按发现、限制与建议停顿。",
        ],
        [
          "Có câu kiểm tra người nghe hiểu giới hạn; không báo nghiên cứu thật hoặc chấm năng lực.",
          "Check comprehension of limits without claiming real research or proficiency scoring.",
          "检查听众对范围的理解，不宣称真实研究或能力评分。",
        ],
      ],
    },
    review: [
      [
        "Không nhìn bài, tính lại 4→5 và lỗi 2→1 trong sáu câu, rồi ghi tên đại lượng cạnh tỷ lệ. Nêu điều số đó chưa chứng minh.",
        "Without the text, recalculate 4→5 and 2→1 errors in six items, label measures beside ratios and state what they do not establish.",
        "不看材料重算四到五与六题中错误二到一，把计量对象写在比例旁，并指出未证明什么。",
      ],
      [
        "Gặp quảng bá nghiên cứu khác, tách quan sát/nguyên nhân/đề nghị; hỏi nội dung, thứ tự và người tham gia có thể so thế nào trước khi kết luận.",
        "For another research claim, separate observation, cause and recommendation; examine content, order and participants before concluding.",
        "再遇研究宣传时，分开观察、原因和建议，先问内容、顺序与参与者怎样比较，再判断结论。",
      ],
    ],
  },
  {
    title: [
      "Công bằng và đánh đổi trong không gian chung",
      "Fairness and trade-offs in shared space",
      "共享空间中的公平与取舍",
    ],
    paragraphs: [
      [
        "本单元以虚构共享自习室的一篇倡议演说和筹备记录为材料，练习回应价值分歧并提出可执行方案。场地与人物均为练习设定，不是正在施行的管理规定。不同意见各有理由；发言的目标不是证明谁不重视学习，而是说明机会、安静与有限时段怎样分配。",
        "Bài dùng diễn thuyết vận động và ghi chép chuẩn bị của một phòng tự học chung giả định để luyện đáp lại khác biệt giá trị và đề xuất phương án làm được. Địa điểm, nhân vật đều được đặt ra cho bài tập, không phải quy định quản lý đang thi hành. Các ý kiến đều có lý do; mục đích phát biểu không phải chứng minh ai không coi trọng học, mà là giải thích cách chia cơ hội, sự yên tĩnh và khung giờ hữu hạn.",
        "This unit uses a fictional shared-study-room appeal and preparation notes to practice responding to value disagreements with actionable proposals. Place and people are exercise settings, not rules in force. Different opinions have reasons; the aim is not to declare who disregards study but to explain allocation of opportunity, quiet and limited time.",
      ],
      [
        "来源甲是成员温澜的演说：“空间公平，不仅在于规则对所有人相同，更在于人们是否有机会实际使用。我赞成可预期的安静时段，也赞成给结伴讨论留位置。限制一段时间的音量，并非反对交流；把所有时间都留给讨论，同样会排除需要独读的人。”她先说明评价标准，再提出两种需求。",
        "Nguồn Giáp là bài nói của thành viên Ôn Lan: «Công bằng không chỉ ở quy tắc giống nhau cho mọi người, còn ở việc người ta có cơ hội dùng thật không. Tôi ủng hộ giờ yên tĩnh có thể biết trước và chỗ cho thảo luận theo nhóm. Giới hạn âm lượng trong một khung không phải chống giao tiếp; dành mọi giờ cho thảo luận cũng loại người cần đọc riêng». Cô nói tiêu chí đánh giá trước rồi nêu hai nhu cầu, không tự kết luận một nhóm không đáng được phục vụ.",
        "Source A is member Wen Lan's speech: 'Fairness concerns not only rules applying equally, but actual opportunities to use a space. I support predictable quiet periods and room for group discussion. Limiting volume for one period does not oppose communication; reserving all hours for discussion would also exclude independent readers.' She states evaluative criteria before identifying the two needs.",
      ],
      [
        "她建议先试四周：工作日十八至十九点可讨论，十九至二十一点安静阅读，入口提前公布时段。她说：“倘若大家知道何时适合哪种活动，便能少一些临时争执；但安排是否可行，仍须看场地与参与者的反馈。”这里是期待和试行建议，不是已经验证的效果或已通过的决定。",
        "Cô đề xuất thử bốn tuần: ngày thường được thảo luận từ mười tám đến mười chín giờ, đọc yên tĩnh từ mười chín đến hai mươi mốt giờ; công bố khung giờ trước ở cửa. Cô nói: «Nếu mọi người biết lúc nào hợp hoạt động nào thì có thể bớt tranh cãi đột xuất; nhưng phương án có làm được không vẫn cần xét địa điểm và phản hồi». Đây là điều kỳ vọng và đề nghị thử, không phải hiệu quả đã được kiểm chứng hay quyết định đã thông qua.",
        "She proposes a four-week trial: weekday discussion from 18:00 to 19:00, quiet reading from 19:00 to 21:00, with advance notices. Knowing suitable hours is expected to reduce improvised disputes, while feasibility still depends on space and feedback. This is an expectation and proposal, not a verified effect or adopted decision.",
      ],
      [
        "来源乙的筹备记录补充：房间开放时间确为十八至二十一点，但隔板不能隔音，没有另一个可用房间。成员李舟十九点半才下班后到达，希望仍有结伴交流的机会；另一位成员只在十八点能来，想安静读书。两条意见来自具体成员，不能概括为所有上班者或所有独读者的要求。",
        "Nguồn Ất bổ sung: phòng đúng là mở từ mười tám đến hai mươi mốt giờ, nhưng vách ngăn không cách âm và không có phòng khác dùng được. Thành viên Lý Chu chỉ đến lúc mười chín giờ rưỡi sau giờ làm, vẫn muốn có cơ hội trao đổi theo nhóm; thành viên khác chỉ đến được lúc mười tám giờ và muốn đọc yên tĩnh. Hai ý là nhu cầu của người cụ thể, không đại diện mọi người đi làm hay mọi người đọc riêng.",
        "Source B confirms opening from 18:00 to 21:00, but partitions do not isolate sound and no other room is available. Li Zhou arrives at 19:30 after work and wants group interaction; another member can come only at 18:00 and seeks quiet reading. These are particular requests, not the demands of all workers or independent readers.",
      ],
      [
        "有人提议把讨论移到角落，便宣称两边都不受影响。记录提醒，既然声音仍会传过来，角落的距离不能保证安静。也有人说只要规则相同就绝对公平，却没有回答两位成员能否使用所需时段。指出这些缺口，并不是否定共同规则或温澜的初衷，而是检验规则如何进入生活。",
        "Có người đề nghị đưa thảo luận vào góc rồi tuyên bố hai phía đều không bị ảnh hưởng. Ghi chép nhắc rằng tiếng vẫn truyền qua nên khoảng cách góc phòng không đảm bảo yên tĩnh. Người khác nói hễ quy tắc giống nhau thì tuyệt đối công bằng, nhưng chưa trả lời hai thành viên có dùng được giờ mình cần không. Chỉ những thiếu sót này không phải bác quy tắc chung hay ý định của Ôn Lan, mà là kiểm tra quy tắc đi vào đời sống thế nào.",
        "A suggestion to move discussion into a corner is accompanied by a claim that neither side would be affected. The notes warn that sound travels and distance does not guarantee quiet. Another claim equates identical rules with absolute fairness without addressing the two members' available hours. Identifying these gaps tests application rather than rejecting shared rules or Wen's purpose.",
      ],
      [
        "可考虑在部分晚间调整顺序，或寻找室外且适合交谈的地点，但材料尚未确认这些资源。调整会使某些独读时段变短，不能只写大家都得益。提议者应公开代价，说明先保障什么、替代安排需要谁核实，以及资源不足时怎样缩小试行范围。好意不能替代可用的场地与明确的时间。",
        "Có thể xét đổi thứ tự vào một số tối hoặc tìm chỗ ngoài trời hợp trò chuyện, nhưng tài liệu chưa xác nhận các nguồn lực ấy. Đổi lịch sẽ rút một số giờ đọc riêng, nên không thể chỉ viết ai cũng hưởng lợi. Người đề nghị cần công khai giá phải trả, ưu tiên bảo đảm điều gì, ai phải kiểm tra phương án khác và thu nhỏ phạm vi thử ra sao nếu thiếu nguồn lực. Ý tốt không thay được chỗ dùng được và giờ rõ ràng.",
        "Options include changing the order on some evenings or finding suitable outdoor conversation space, neither yet confirmed. Changes shorten some independent-reading periods; not everyone automatically benefits. State trade-offs, priorities, who will check alternatives and how to reduce the trial if resources are insufficient. Good intentions cannot replace usable space and clear timing.",
      ],
      [
        "不仅……更……可把讨论从表面一致推进到所重视的标准，但更字表达发言者的侧重，不自动证明所有人接受相同价值次序。倘若……便……把建议放在条件中，也不能隐去尚未具备的条件。演说应保留不同需求的具体例子，让听众知道判断所依据的对象，而不是只听见公平口号。",
        "不仅…更… có thể đưa thảo luận từ sự giống nhau bề ngoài sang tiêu chí người nói coi trọng, nhưng 更 thể hiện trọng tâm của người phát biểu, không tự chứng minh tất cả chấp nhận cùng thứ tự giá trị. 倘若…便… đặt đề nghị vào điều kiện, cũng không được che điều kiện còn thiếu. Diễn thuyết nên giữ ví dụ nhu cầu cụ thể để người nghe biết đang đánh giá đối tượng nào, thay vì chỉ nghe khẩu hiệu công bằng.",
        "不仅…更… can move from surface equality to a valued criterion, but 更 gives the speaker's emphasis, not universal acceptance of a value hierarchy. 倘若…便… makes a proposal conditional without concealing unmet conditions. Retain particular needs so listeners know what is being judged rather than hearing only a fairness slogan.",
      ],
      [
        "试行前可请管理者确认开放与音量边界，请成员说明可来时段，再公布暂定安排和四周后的复查办法。试行中记录谁仍无法使用及具体原因，不把未提出异议当成满意。复查可以保留方案、调整时段或停止不合适部分；四周只是本提议的期限，并非科学保证。",
        "Trước thử, có thể nhờ người quản lý xác nhận giờ mở và giới hạn tiếng, mời thành viên nói giờ họ đến được, rồi công bố lịch tạm cùng cách xét lại sau bốn tuần. Khi thử, ghi ai vẫn không dùng được và nguyên nhân cụ thể, không coi không phản đối là hài lòng. Xét lại có thể giữ phương án, đổi giờ hoặc dừng phần không phù hợp. Bốn tuần chỉ là thời hạn của đề nghị này, không phải bảo đảm khoa học.",
        "Before trialing, ask the manager to confirm hours and volume limits, gather members' available times and publish a provisional schedule with a four-week review. Record who remains unable to use it and why, without equating no objection with satisfaction. Review may retain, adjust or stop unsuitable parts. Four weeks is a proposed duration, not a scientific guarantee.",
      ],
      [
        "发表回应时，先承认可预期安排的价值，再用两位成员的情况解释为何同一规则仍须检验实际机会。随后提出有条件的试行、代价与检查点，邀请听众补充约束。不要许诺每个愿望同时实现，也不要把需要取舍说成无法合作。可讨论的方案，比替全体宣布满意更能让分歧继续被处理。",
        "Khi đáp lại diễn thuyết, hãy công nhận giá trị lịch biết trước, rồi dùng tình huống hai thành viên giải thích vì sao một quy tắc chung vẫn cần kiểm tra cơ hội dùng thật. Sau đó đề xuất thử có điều kiện, giá phải trả và điểm xét lại, mời người nghe bổ sung ràng buộc. Đừng hứa mọi mong muốn đồng thời thành hiện thực hay xem phải đánh đổi là không thể hợp tác. Phương án có thể bàn tiếp giúp xử lý bất đồng hơn việc thay toàn thể tuyên bố hài lòng.",
        "A response can acknowledge predictability, then use the two members to show why shared rules still require checking practical opportunity. Offer a conditional trial, costs and review point and invite other constraints. Neither promise every wish simultaneously nor treat trade-offs as making cooperation impossible. A discussable proposal handles disagreement better than declaring satisfaction for everyone.",
      ],
    ],
    explanation: [
      "Đọc diễn thuyết theo tiêu chí giá trị, ví dụ và phương án. 不仅…更… nêu trọng tâm của người nói; 倘若…便… đặt kết quả hoặc hành động trong điều kiện. Giữ phản hồi, nguồn lực và giá phải trả, không biến lời vận động thành quyết định đã thông qua.",
      "Read an appeal through values, examples and proposals. 不仅…更… gives the speaker's emphasis; 倘若…便… makes an outcome or action conditional. Retain feedback, resources and costs rather than treating advocacy as an adopted decision.",
      "按价值标准、例子与方案阅读倡议。“不仅……更……”表达发言者的侧重，“倘若……便……”把结果或行动置于条件中；保留反馈、资源与代价，不把倡议当作已通过决定。",
    ],
    objectives: [
      [
        "Đối chiếu quy tắc chung với cơ hội dùng thật bằng ví dụ nguồn, không gán mọi người cùng nhu cầu.",
        "Compare shared rules with practical opportunity through source examples without assigning common needs to all.",
        "用来源例子比较共同规则与实际机会，不替所有人规定相同需求。",
      ],
      [
        "Giữ lợi ích và mất mát của phương án trong một lập luận có điều kiện.",
        "Retain benefits and losses in a conditional argument.",
        "在有条件的论证中保留方案的收益与损失。",
      ],
      [
        "Viết phản hồi vận động và phát biểu để mời góp ý, có điểm xét lại cụ thể.",
        "Write an advocacy response and speak to invite feedback with a specific review point.",
        "写倡议回应并邀请补充意见，设置明确复查点。",
      ],
    ],
    points: [
      {
        title: [
          "Trọng tâm giá trị: 不仅…更…",
          "Value emphasis: 不仅…更…",
          "用“不仅……更……”说明侧重",
        ],
        explanation: [
          "不仅 bổ sung rằng vế đầu không phải toàn bộ vấn đề; 更 làm nổi bật vế sau theo thứ tự người nói coi trọng. Cần giải thích vì sao ưu tiên ấy hợp ví dụ, không dùng cấu trúc để khẳng định mọi người đã chia sẻ cùng giá trị hoặc bỏ hẳn vai trò của vế đầu.",
          "不仅 says the first clause is not the whole issue; 更 highlights the second within the speaker's priorities. Explain its relevance to examples rather than assuming shared values or erasing the first clause's importance.",
          "“不仅”说明前项不是全部问题，“更”按发言者的次序突出后项。须结合例子解释这项侧重，不能据句式宣布所有人共享同一价值，也不应抹去前项作用。",
        ],
        examples: [
          [
            "公平不仅在于规则相同，更在于实际机会。",
            "Gōngpíng bùjǐn zàiyú guīzé xiāngtóng, gèng zàiyú shíjì jīhuì.",
            "Công bằng không chỉ ở quy tắc giống nhau, còn ở cơ hội thực tế.",
            "Fairness concerns not only identical rules, but practical opportunity.",
          ],
          [
            "建议不仅要有善意，更要说明代价。",
            "Jiànyì bùjǐn yào yǒu shànyì, gèng yào shuōmíng dàijià.",
            "Đề nghị không chỉ cần thiện ý, còn cần nói rõ giá phải trả.",
            "A proposal needs not only good intentions but an account of costs.",
          ],
        ],
      },
      {
        title: [
          "Điều kiện trang trọng: 倘若…便…",
          "Formal conditions: 倘若…便…",
          "用“倘若……便……”保留条件",
        ],
        explanation: [
          "倘若 đưa giả định, 便 nối hành động hoặc kết quả theo điều kiện đó, có sắc thái trang trọng hơn lời nói thường dùng 如果. Phải phân biệt kỳ vọng và điều kiện với bằng chứng hiệu quả; nếu nguồn lực chưa xác nhận, lời diễn thuyết không được coi là đã có địa điểm hay đồng thuận.",
          "倘若 introduces an assumption and 便 links an action or result under it, in a more formal register than everyday 如果. Distinguish expectation and condition from effect evidence; unconfirmed resources cannot become a secured venue or consensus through speech.",
          "“倘若”提出假设，“便”接相应行动或结果，语体比日常如果更正式。须区分期待、条件与效果证据；未确认资源不能因演说而变成已获场地或一致意见。",
        ],
        examples: [
          [
            "倘若隔板不能隔音，便不能承诺互不干扰。",
            "Tǎngruò gébǎn bù néng géyīn, biàn bù néng chéngnuò hù bù gānrǎo.",
            "Nếu vách ngăn không cách âm thì không thể hứa hai bên không ảnh hưởng nhau.",
            "If partitions do not isolate sound, noninterference cannot be promised.",
          ],
          [
            "倘若条件未确认，便应暂缓试行。",
            "Tǎngruò tiáojiàn wèi quèrèn, biàn yīng zànhuǎn shìxíng.",
            "Nếu điều kiện chưa được xác nhận thì nên hoãn thử.",
            "If conditions remain unconfirmed, the trial should be deferred.",
          ],
        ],
      },
    ],
    vocabulary: [
      [
        "倡议",
        "chàngyì",
        "lời vận động đề xuất chung",
        "appeal or initiative",
        "提出共同推进的建议",
      ],
      [
        "可预期",
        "kě yùqī",
        "có thể biết trước",
        "predictable",
        "能够事先知道或估计",
      ],
      ["时段", "shíduàn", "khung thời gian", "time period", "一段指定的时间"],
      ["筹备", "chóubèi", "chuẩn bị tổ chức", "prepare", "为实施而安排准备"],
      [
        "隔音",
        "géyīn",
        "ngăn tiếng truyền qua",
        "sound isolation",
        "阻隔声音传播",
      ],
      ["初衷", "chūzhōng", "ý định ban đầu", "original purpose", "最初的意图"],
      ["取舍", "qǔshě", "đánh đổi lựa chọn", "trade-off", "选择部分并放弃部分"],
      ["代价", "dàijià", "giá phải trả", "cost", "选择带来的付出或损失"],
      [
        "异议",
        "yìyì",
        "ý kiến phản đối hoặc khác",
        "objection",
        "与已有安排不同的意见",
      ],
      ["约束", "yuēshù", "ràng buộc", "constraint", "需要遵守的限制"],
      [
        "复查",
        "fùchá",
        "xét lại sau khi dùng",
        "review again",
        "再次检查已有安排",
      ],
      ["核实", "héshí", "kiểm tra và xác nhận", "verify", "检查是否符合实际"],
      ["暂缓", "zànhuǎn", "tạm hoãn", "defer", "暂时不推进"],
      ["善意", "shànyì", "thiện ý", "good intentions", "愿意帮助或合作的意图"],
      [
        "分配",
        "fēnpèi",
        "phân chia nguồn lực",
        "allocate",
        "把资源或机会按方式安排",
      ],
      [
        "实际机会",
        "shíjì jīhuì",
        "cơ hội thực sự dùng được",
        "practical opportunity",
        "在真实条件下能使用的机会",
      ],
    ],
    questions: [
      [
        "温澜怎样理解空间公平？",
        [
          "既看共同规则，也看实际使用机会",
          "只要规则相同便不用看使用条件",
          "所有时间都必须用于同一种活动",
        ],
        0,
        "她保留规则价值，并用实际机会补充评价标准。",
      ],
      [
        "来源乙怎样影响原先的时段建议？",
        [
          "证明所有上班者都反对安静",
          "两位成员的可来时段提示原方案不能满足全部需求",
          "说明已经批准另一间隔音房",
        ],
        1,
        "具体成员的时段使机会问题显现，不能推广为全体立场或新增资源。",
      ],
      [
        "把讨论移到角落，为何不能保证安静？",
        [
          "因为所有讨论必定没有价值",
          "因为角落已经确认是独立隔音房",
          "隔板不能隔音，声音仍可能传来",
        ],
        2,
        "材料明确场地限制，位置变化不等于隔音保障。",
      ],
      [
        "四周试行在来源甲中是什么状态？",
        [
          "期待可检验的提议，尚非已通过或已证实效果",
          "已经成为现行管理规定",
          "已科学证明四周足以满足所有人",
        ],
        0,
        "倡议和期限不等于实施、表决通过或科学保证。",
      ],
      [
        "改变部分晚间安排时应怎样说明？",
        [
          "只宣布人人受益",
          "写出哪种机会改变、代价与待核实条件",
          "把未异议者全部登记为满意",
        ],
        1,
        "讨论公平需要可见的受益和损失，沉默也不代表满意。",
      ],
      [
        "复查时哪种做法最符合材料？",
        [
          "只看时间表是否整齐",
          "无论反馈如何都永久保持",
          "检查谁仍无法使用及原因，再决定保留、调整或停止",
        ],
        2,
        "复查应依据实际使用和问题，不把临时方案写成永久保证。",
      ],
    ],
    typing: [
      "按短语写完整句子，以“公平不仅”开头：更在于实际机会／公平不仅在于规则相同。",
      "公平不仅在于规则相同，更在于实际机会。",
      "先保留共同规则，再突出实际机会这一评价标准；结构不宣布全体已赞同。",
    ],
    pronunciation: [
      [
        "倘若",
        "tǎngruò",
        "倘若 đọc tǎngruò với 倘 thanh ba, 若 thanh bốn; đọc từ riêng rồi đặt vào câu điều kiện. Ngắt sau phần giả định để người nghe nhận phần nào còn cần xác nhận. Không dùng giọng chắc chắn để làm điều kiện chưa có thành sự thật đã xảy ra.",
        "倘若 is tǎngruò, third tone then fourth. Practice the word and then its conditional clause. Pause after the assumption so listeners hear what still needs confirmation; confident delivery must not turn an unmet condition into an accomplished fact.",
        "“倘若”读tǎngruò，倘三声、若四声。先单读再放进条件分句，假设部分结束后停顿，帮助听众分清未确认条件；不能用确定语调把未具备条件读成已发生事实。",
      ],
      [
        "不仅更",
        "bùjǐn gèng",
        "Trong 不仅…更…, 不 vẫn bù trước 仅 thanh ba. Giữ mỗi vế liền ý, dừng trước 更 để nghe trọng tâm tăng lên; đừng nhấn đến mức xóa giá trị quy tắc ở vế đầu. Có thể đọc hai lần và so xem người nghe nhận tiêu chí nào rõ hơn.",
        "In 不仅…更…, 不 remains bù before third-tone 仅. Keep each clause together and pause before 更 to reveal the emphasis without erasing the first criterion. Compare two deliveries for clarity of the intended priority.",
        "“不仅……更……”中，不在三声仅前仍读bù。每个分句内部连读，更前停顿以突出侧重，但不把前项价值抹掉；可比较两次表达中听众听清的标准。",
      ],
    ],
    writing: {
      prompt: [
        "Viết 280–600 chữ Hán đáp lại diễn thuyết: giữ ưu điểm biết trước, dùng hai ví dụ nguồn và hạn chế cách âm, rồi đề xuất thử có điều kiện. Nêu ít nhất một giá phải trả, việc cần xác nhận và xét lại sau bốn tuần; không biến đề nghị thành quy định đã có.",
        "Write 280–600 Han characters responding to the appeal: retain predictability, use both members and the sound limit, then propose a conditional trial. State a cost, required confirmation and four-week review. Do not present a proposal as rules already in force.",
        "用280—600个汉字回应倡议：保留可预期安排的价值，使用两位成员与隔音限制，提出有条件试行。说明至少一项代价、待确认事项及四周复查，不把建议说成现行规则。",
      ],
      model:
        "温澜提出可预期的安静时段和讨论机会，我赞成这两个目标。公平不仅在于规则相同，更在于人们实际能否使用。李舟十九点半才能到，而另一位成员只在十八点有空，原方案不能同时满足他们。隔板不隔音，也不能靠角落承诺互不影响。我建议在管理者确认后，先用四周试行，其中两晚拟十八至十九点安静、十九至二十点讨论、二十至二十一点再安静，其他晚间仍按原提议。这样给两位成员一些机会，却使那两晚十九点需要独读的人失去一小时安静，所以必须公开这项代价并征询反馈。倘若场地条件与值守安排未确认，便应暂缓这部分，而非宣布已经可行。入口需提前标时段，试行中记录无法使用的具体原因，四周后共同复查。未提出异议不等于满意；复查可调整、保留或停止不适合部分。我把这个安排作为待讨论建议，不替全体决定价值次序，也不保证所有愿望都能实现。",
      rubric: [
        [
          "Giữ cả nhu cầu yên tĩnh và trao đổi; không gán mọi người cùng một lịch hay lập trường.",
          "Retain quiet and interaction needs without assigning one schedule or position to all.",
          "保留安静与交流需求，不替全体指定同一时段或立场。",
        ],
        [
          "Dẫn hai thành viên và ràng buộc âm thanh đúng, không thêm phòng chưa có.",
          "Use both members and the sound constraint accurately without adding an available room.",
          "准确使用两位成员及声音限制，不新增未有房间。",
        ],
        [
          "Nêu thay đổi thời gian và người có thể mất cơ hội; không hứa tất cả hưởng lợi.",
          "State timing changes and possible lost opportunities; do not promise universal benefit.",
          "写出时段变化及可能失去的机会，不保证人人得益。",
        ],
        [
          "Đề nghị cần xác nhận, có xét lại và trạng thái tạm; không coi im lặng là hài lòng.",
          "Keep confirmation, review and provisional status; do not equate silence with satisfaction.",
          "保留确认、复查与暂定状态，不把沉默当满意。",
        ],
      ],
    },
    speaking: {
      prompt: [
        "Chuẩn bị 280–600 chữ Hán phát biểu trong cuộc họp giả định, rồi nói thành tiếng. Công nhận giá trị diễn thuyết, giải thích khác biệt quy tắc/cơ hội, đề nghị phương án cùng giá phải trả và mời thêm ràng buộc. Dùng 不仅…更… hoặc 倘若…便… đúng phạm vi.",
        "Prepare a 280–600-Han-character meeting response and deliver it. Recognize the appeal's value, distinguish rules and opportunity, propose an option with costs and invite constraints. Scope 不仅…更… or 倘若…便… appropriately.",
        "准备280—600个汉字的虚构会议发言并口头表达。承认倡议价值，解释规则与机会的差别，提出含代价方案并邀请补充约束，恰当地用“不仅……更……”或“倘若……便……”。",
      ],
      model:
        "我先承认温澜的倡议抓住了重要问题：安静和交流都需要可预期的机会。我们不应把限制某个时段的声音说成反对学习，也不该以人人规则相同就结束公平讨论。李舟十九点半到，另一位成员只能十八点来，他们使实际使用的问题更具体。隔板不能隔音，讨论移到角落仍可能干扰，因此不能许诺两边都不受影响。我建议先确认开放、值守和音量条件，再讨论四周的有限试行。可以拟在两晚改变顺序：十八至十九点安静，十九至二十点讨论，之后再安静；其他晚间保留原提议。这不是已经通过的规则，也会让两晚十九点的独读机会减少，需要把代价讲清。倘若条件不具备，便暂缓或缩小范围。请大家补充自己能来的时段，并指出哪种替代会带来新困难。试行后再检查谁仍用不上，不把沉默写成满意。我们的共同目标不仅是排出整齐的时间表，更是让它能被理解、被使用，也能在发现问题时被修订。",
      rubric: [
        [
          "Đáp lại quan điểm mạnh nhất, không công kích người ưu tiên yên tĩnh hoặc nhóm.",
          "Respond to the strongest point without attacking quiet or group users.",
          "回应最有力观点，不攻击偏好安静或结伴的人。",
        ],
        [
          "Tách trường hợp cụ thể với toàn thể và kỳ vọng với hiệu quả đã chứng minh.",
          "Separate particular cases from everyone and expectations from proved effects.",
          "区分具体成员与全体、期待与已证实效果。",
        ],
        [
          "Ngắt rõ điều kiện và trọng tâm, đọc đúng 倘若 và 不仅.",
          "Pause for conditions and emphasis; pronounce 倘若 and 不仅.",
          "按条件与侧重停顿，读准倘若及不仅。",
        ],
        [
          "Mời bổ sung khó khăn và xác nhận trách nhiệm, không thay mọi người biểu quyết.",
          "Invite constraints and responsibility confirmation rather than voting for others.",
          "邀请补充困难并确认责任，不替别人表决。",
        ],
      ],
    },
    review: [
      [
        "Không nhìn bài, lập ba cột: tiêu chí, ví dụ, đề nghị. Ghi trường hợp nào là điều đã biết và phần nào còn cần nguồn lực xác nhận.",
        "Without the text, list criteria, examples and proposals; mark known conditions and resources requiring confirmation.",
        "不看材料列标准、例子、建议三项，区分已知条件与待确认资源。",
      ],
      [
        "Chọn một quy tắc chung khác; hỏi ai thực sự dùng được và ai bị mất cơ hội. Viết đề nghị có giá phải trả, điều kiện và cách xét lại thay vì hứa mọi người hài lòng.",
        "Choose another shared rule; identify who can use it and who loses opportunity. Propose costs, conditions and review rather than universal satisfaction.",
        "另选共同规则，问谁实际能用、谁失去机会；写含代价、条件及复查的建议，不保证全体满意。",
      ],
    ],
  },
  {
    title: [
      "Đọc lời khen trong truyện trào phúng",
      "Reading praise in a satirical story",
      "反讽短篇中的赞语",
    ],
    paragraphs: [
      [
        "本课比较虚构短篇《等待已经安排好》与一则读后评论，练习从词语和事件的对照辨认反讽。地点、人员与流程均为原作设定，不是真实服务投诉。正面的字眼不必总是称赞，反讽也不等于可以任意猜恶意；解释须回到文本中的具体落差。",
        "Bài so truyện ngắn giả định «Chờ đợi đã được sắp xếp» với lời bình để luyện nhận ra mỉa mai qua đối chiếu từ ngữ và sự việc. Địa điểm, người và quy trình đều do người biên soạn sáng tác, không phải khiếu nại một dịch vụ thật. Chữ tích cực không luôn là lời khen, nhưng mỉa mai cũng không cho phép đoán ác ý tùy tiện; diễn giải cần trở về chênh lệch cụ thể trong văn bản.",
        "This unit compares original fictional story Waiting Has Been Arranged with a reader's comment to identify irony through language-event contrasts. Place, people and procedure are fictional, not a real service complaint. Positive words are not always praise, but irony does not license arbitrary guesses of malice; return to specific textual discrepancies.",
      ],
      [
        "来源甲的叙述者走进阅读卡办理处，看见牌子写着即取即办。自动机旁的小字说不用手写号码。他按键后，纸条几秒便吐出来，号码十分清楚。“机器倒真是快”，他说，“把我的等待印得整整齐齐。”这里取号速度和清楚号码是可见事实，等待被印出来则是形象表达。",
        "Người kể ở nguồn Giáp bước vào nơi làm thẻ đọc và thấy bảng «lấy ngay, làm ngay». Chữ nhỏ cạnh máy nói không phải viết số bằng tay. Nhấn nút xong, vài giây máy nhả phiếu với số rất rõ. Người kể nói: «Máy đúng là nhanh thật, in sự chờ đợi của tôi ngay ngắn đâu ra đấy». Tốc độ lấy số và số rõ là điều quan sát được; chờ đợi được in ra là cách nói hình tượng, không phải máy in một vật có tên chờ đợi.",
        "Source A's narrator enters a reading-card office with a 'take a number, get served immediately' sign. Small print says numbers need not be handwritten. A button produces a clear ticket within seconds. 'The machine really is fast,' the narrator says, 'printing my waiting so neatly.' Fast ticketing and clear numbers are observable; printed waiting is figurative.",
      ],
      [
        "窗口人员礼貌地请他先确认卡的种类，指向另一条队伍。旁边的人解释，那个窗口只确认种类，确认后还要回来办理。叙述者拿着纸条换队，觉得自己终于成为一个有顺序的人；事情却仍未办完。他并未报告等了几小时，读者也不能凭长队的印象补出确切时长。",
        "Nhân viên ở quầy lịch sự mời người kể xác nhận loại thẻ trước và chỉ sang hàng khác. Người cạnh đó giải thích quầy ấy chỉ xác nhận loại, sau đó còn phải quay lại làm thẻ. Cầm phiếu đổi hàng, người kể thấy mình cuối cùng thành người có thứ tự, nhưng việc vẫn chưa xong. Truyện không báo đã đợi mấy giờ; người đọc không thể lấy ấn tượng hàng dài để thêm thời lượng chính xác.",
        "The clerk politely directs the narrator to another queue to confirm card type, after which the narrator must return for processing. Changing queues with the ticket, the narrator feels like 'a person with an order at last'; the task remains incomplete. No hours of waiting are reported, and a long-queue impression cannot supply an exact duration.",
      ],
      [
        "前面有人问是否拿到号码就算办好，人员回答只是完成第一步。叙述者于是说：“好一个即取即办，取的是号码，办的是换队。”句子重复牌子的词，却用后半句改变对应对象。对照让人注意到宣传的便利与实际任务之间的距离，不必靠一句我非常生气才表达不满。",
        "Một người phía trước hỏi có số là đã làm xong chưa; nhân viên đáp chỉ hoàn tất bước đầu. Người kể nói: «Hay một màn lấy ngay, làm ngay: lấy là lấy số, làm là làm việc đổi hàng». Câu lặp từ trên bảng nhưng dùng vế sau đổi đối tượng tương ứng. Đối chiếu khiến người đọc chú ý khoảng cách giữa tiện lợi quảng bá và việc thực tế, không cần câu «tôi rất giận» mới thể hiện bất mãn.",
        "A person asks whether getting a number completes the application; the clerk says it is only the first step. The narrator echoes the sign: 'What an immediate service: what I take is a number; what I do is change queues.' The second clause changes the objects associated with the slogan. The contrast conveys a gap between advertised convenience and the actual task without explicitly declaring anger.",
      ],
      [
        "短篇末尾写，一位志愿者帮叙述者确认材料，说明下次应准备什么。叙述者感谢了她，却仍不知道当天什么时候能办完。他看着纸条说：“我的等待总算被管理好了。”帮助是实际发生的，是否完成仍未知；句末的好了可与未完的事情形成张力，而不必当作满意证明。",
        "Cuối truyện, một tình nguyện viên giúp kiểm tra giấy tờ và nói lần sau nên chuẩn bị gì. Người kể cảm ơn cô nhưng vẫn không biết hôm ấy lúc nào mới xong. Nhìn phiếu, người kể nói: «Sự chờ đợi của tôi cuối cùng được quản lý tốt rồi». Việc giúp thực sự có trong truyện, còn hoàn tất vẫn chưa rõ. Chữ «tốt rồi» cuối câu có thể tạo căng thẳng với việc chưa xong, không nhất thiết là chứng cứ hài lòng.",
        "At the ending, a volunteer checks the narrator's materials and explains preparation for a next visit. The narrator thanks her but still does not know when that day's task can be completed. 'My waiting has finally been well managed,' the narrator says over the ticket. Help occurred; completion remains unknown. The final 'well' can create tension with incompletion rather than prove satisfaction.",
      ],
      [
        "来源乙称这是新服务的赞歌，因为号码清楚、有人帮助，所以叙述者已顺利办卡，大家也都认可升级。评论的前两项观察有根据，后续结论却没有。号码表示队列中的位置，不等于业务完成；感谢一位帮助者不等于认可所有安排，一个叙述者也不能替所有人表达态度。",
        "Nguồn Ất gọi truyện là khúc ca khen dịch vụ mới: số rõ và có người giúp, nên người kể đã làm thẻ thuận lợi, mọi người cũng công nhận nâng cấp. Hai quan sát đầu có căn cứ nhưng kết luận sau thì không. Số chỉ vị trí trong hàng, không đồng nghĩa việc đã xong. Cảm ơn một người giúp không đồng nghĩa tán thành toàn bộ bố trí; một người kể cũng không thể nói thay thái độ tất cả.",
        "Source B calls the story a celebration of improved service: clear numbers and help mean the card was successfully issued and everyone approved the upgrade. The first observations are grounded; the conclusions are not. A queue position is not task completion, thanks to a helper is not approval of every arrangement, and one narrator cannot express everyone's attitude.",
      ],
      [
        "反讽的判断要同时考虑字面与上下文。倒真是可真诚承认机器快，又让随后的等待显示便利的限度；好一个也可用于欣赏，但这里的换队使赞语偏离字面。不能只列一个语气词就认定讽刺，更不能把文本对流程的批评直接改写成每位人员懒惰或故意刁难。",
        "Đánh giá mỉa mai cần xét cả nghĩa chữ lẫn ngữ cảnh. 倒真是 có thể thật lòng nhận máy nhanh, đồng thời để chờ đợi phía sau cho thấy giới hạn tiện lợi. 好一个 cũng có thể là tán thưởng, nhưng ở đây đổi hàng khiến lời khen lệch nghĩa chữ. Không thể chỉ thấy một từ thái độ là quyết mỉa mai, càng không đổi phê bình quy trình thành cáo buộc từng nhân viên lười hay cố tình làm khó.",
        "Assess irony through literal meaning and context together. 倒真是 can genuinely acknowledge the machine's speed while subsequent waiting limits the convenience; 好一个 can praise, but changing queues makes this use depart from literal appreciation. A single attitude marker is not enough, nor does criticism of procedure establish laziness or deliberate obstruction by every worker.",
      ],
      [
        "朗读可以先试平直陈述，再在即取即办与换队的对照处留停顿，比较听众听出的态度。重点不是夸张地笑或模仿某类人，而是让词语落差听得见。同一片段可以有不同表演；样例音频提供发音参考，不规定唯一情绪，也不能单靠语调断定现实说话者的意图。",
        "Khi đọc, có thể thử giọng thuật bình thường trước rồi ngắt ở đối chiếu «lấy ngay, làm ngay» với đổi hàng, so xem người nghe nhận thái độ nào. Mục đích không phải cười phóng đại hay nhại một kiểu người, mà làm nghe được độ lệch của chữ. Một đoạn có thể có nhiều cách diễn; audio mẫu là tham khảo phát âm, không quy định cảm xúc duy nhất, cũng không cho phép chỉ dựa giọng mà quyết ý định người nói ngoài đời.",
        "Try a plain reading and then pauses around the slogan/changing-queues contrast, comparing listeners' perceptions. The aim is not exaggerated laughter or imitation of a group, but audible discrepancy. Performances may differ; sample audio supplies pronunciation reference, not a prescribed emotion or sufficient evidence of a real speaker's intention.",
      ],
      [
        "写评论时，引用两处词语，再配上发生的事，说明为什么支持自己的读法。可承认清楚编号与志愿帮助的价值，同时指出未办完与夸赞措辞的张力。若提出改进，就把它另列为读者建议，不声称原作已有新方案。保留人物感谢与不满可能并存的层次，比一概说全好或全坏更能回应文本。",
        "Khi viết lời bình, trích hai cách nói rồi ghép với sự việc, giải thích vì sao chúng hỗ trợ cách đọc của bạn. Có thể công nhận số rõ và tình nguyện giúp, đồng thời nêu căng thẳng giữa việc chưa xong với chữ khen. Nếu đề nghị cải tiến, ghi riêng là ý kiến người đọc, không nói truyện đã có phương án mới. Giữ tầng nghĩa biết ơn và bất mãn có thể cùng tồn tại đáp lại văn bản tốt hơn phán tất cả tốt hoặc tất cả xấu.",
        "In commentary, pair two quotations with events and explain support for your reading. Acknowledge clear ticketing and volunteered help while identifying tension between praise and unfinished work. Separate any improvement idea as a reader's proposal, not a plan already in the story. The coexistence of thanks and dissatisfaction responds better to the text than an all-good or all-bad judgment.",
      ],
    ],
    explanation: [
      "Đối chiếu chữ khen với sự việc và phạm vi biết của người kể. 倒真是 có thể công nhận một mặt rồi làm lộ giới hạn; 好一个 có thể tán thưởng hoặc mỉa mai tùy vế sau. Giữ sự biết ơn, chưa hoàn tất và cách đọc khác nhau thay vì quy ý xấu cho tất cả.",
      "Compare praise with events and the narrator's knowledge. 倒真是 may acknowledge one aspect while exposing limits; 好一个 may praise or ironize through its continuation. Retain thanks, incompletion and alternative readings rather than assigning malice to all.",
      "对照赞语、事件与叙述者所知。“倒真是”可承认一面并显出限度，“好一个”可随后文表现欣赏或反讽。保留感谢、未完及不同读法，不替所有人设定恶意。",
    ],
    objectives: [
      [
        "Dùng hai chênh lệch chữ/sự kiện để lập luận một cách đọc mỉa mai.",
        "Use two wording-event discrepancies to argue for an ironic reading.",
        "用两处词语与事件的落差论证反讽读法。",
      ],
      [
        "Giữ ích lợi cụ thể và kết quả chưa biết, không mở rộng người kể thành toàn thể.",
        "Retain particular benefits and unknown outcomes without extending one narrator to everyone.",
        "保留具体价值与未知结果，不把叙述者扩为全体。",
      ],
      [
        "Viết lời bình và thử hai cách đọc thành tiếng, so bằng ngữ cảnh thay vì nhại người.",
        "Write commentary and compare two spoken readings through context rather than imitation.",
        "写评论并比较两种朗读，依据语境而不模仿人群。",
      ],
    ],
    points: [
      {
        title: [
          "Công nhận rồi đối chiếu: 倒真是",
          "Acknowledgment and contrast: 倒真是",
          "用“倒真是”承认并形成对照",
        ],
        explanation: [
          "倒真是 có thể nhận điều có thật hoặc khác dự đoán; vế sau mới cho thấy giới hạn hay sự lệch giữa mặt tốt và toàn việc. Trong truyện, máy nhanh có căn cứ nhưng chưa làm xong việc. Không thể từ từ 倒 suy luôn người nói giễu cợt hay phủ nhận mọi lợi ích.",
          "倒真是 can acknowledge a true or unexpected feature; the continuation reveals limits or a mismatch with the whole task. The machine's speed is grounded here but does not complete the application. 倒 alone establishes neither mockery nor rejection of every benefit.",
          "“倒真是”可承认真实或出乎意料的一面，后文才显出局限及局部与整体的落差。机器快有依据，却未完成业务；不能只凭倒认定嘲笑或否定所有便利。",
        ],
        examples: [
          [
            "机器倒真是快，任务却未完成。",
            "Jīqì dào zhēn shì kuài, rènwù què wèi wánchéng.",
            "Máy đúng là nhanh thật, nhưng việc chưa xong.",
            "The machine really is fast, but the task remains incomplete.",
          ],
          [
            "号码倒真是清楚，却还不知道何时能办完。",
            "Hàomǎ dào zhēn shì qīngchu, què hái bù zhīdào héshí néng bàn wán.",
            "Số rõ thật, nhưng vẫn chưa biết lúc nào làm xong.",
            "The number is indeed clear, yet completion time is still unknown.",
          ],
        ],
      },
      {
        title: [
          "Lời cảm thán trong ngữ cảnh: 好一个",
          "Contextual exclamation: 好一个",
          "在语境中理解“好一个”",
        ],
        explanation: [
          "好一个 đưa cảm thán có sắc thái đánh giá; có thể khen thật hoặc dùng lời khen để làm rõ trái ngược. Cần xét điều được gọi là 好 và sự việc theo sau, không chấm theo một ngữ điệu cố định. Nêu căn cứ cho cách đọc vẫn khác việc biết chắc ý định của tác giả hay người thật.",
          "好一个 introduces an evaluative exclamation that may genuinely praise or use praise to expose contrast. Examine its object and subsequent events rather than a fixed intonation. Supporting a reading differs from certain access to an author's or real person's intent.",
          "“好一个”引出带评价的感叹，可真诚赞赏，也可借赞语显出反差。应看好指什么及后续事件，不能按一种固定语调判定；支持读法不同于确知作者或真人的意图。",
        ],
        examples: [
          [
            "好一个即取即办，取的是号码，办的是换队。",
            "Hǎo yí ge jí qǔ jí bàn, qǔ de shì hàomǎ, bàn de shì huàn duì.",
            "Hay một màn lấy ngay làm ngay: lấy số, làm việc đổi hàng.",
            "What immediate service: taking a number and changing queues.",
          ],
          [
            "好一个清楚的说明，这次我终于知道下一步了。",
            "Hǎo yí ge qīngchu de shuōmíng, zhè cì wǒ zhōngyú zhīdào xià yí bù le.",
            "Một lời giải thích rõ thật, lần này cuối cùng tôi biết bước sau.",
            "What a clear explanation: this time I finally know the next step.",
          ],
        ],
      },
    ],
    vocabulary: [
      [
        "反讽",
        "fǎnfěng",
        "mỉa mai qua sự trái ngược chữ/ngữ cảnh",
        "irony",
        "字面与语境形成反差的表达",
      ],
      [
        "字面",
        "zìmiàn",
        "nghĩa trên bề mặt lời",
        "literal wording",
        "词句表面表达的意义",
      ],
      ["语调", "yǔdiào", "ngữ điệu", "intonation", "话语中音高的变化"],
      [
        "张力",
        "zhānglì",
        "sự căng giữa hai mặt",
        "tension",
        "不同意义或状态间的拉力",
      ],
      [
        "落差",
        "luòchā",
        "độ chênh giữa lời và việc",
        "discrepancy",
        "预期或说法与实际之间的差距",
      ],
      [
        "赞歌",
        "zàngē",
        "lời ca ngợi",
        "celebration or praise",
        "表达赞美的文字或歌",
      ],
      [
        "流程",
        "liúchéng",
        "trình tự xử lý việc",
        "procedure",
        "处理事情的步骤",
      ],
      [
        "刁难",
        "diāonàn",
        "cố tình gây khó",
        "deliberate obstruction",
        "有意使人为难",
      ],
      [
        "编号",
        "biānhào",
        "đánh số nhận diện",
        "numbering",
        "以号码标明次序或身份",
      ],
      ["队列", "duìliè", "hàng theo thứ tự", "queue", "按次序排列的队伍"],
      [
        "取号",
        "qǔhào",
        "lấy số thứ tự",
        "take a queue number",
        "领取办理次序的号码",
      ],
      [
        "办理",
        "bànlǐ",
        "xử lý việc hoặc thủ tục",
        "process a task",
        "处理相应事情",
      ],
      ["叙述者", "xùshùzhě", "người kể", "narrator", "讲述故事的人"],
      ["对照", "duìzhào", "đối chiếu", "contrast", "并置比较差异"],
      [
        "形象",
        "xíngxiàng",
        "hình ảnh có tác dụng biểu đạt",
        "imagery",
        "有具体感的表达或形态",
      ],
      [
        "不满",
        "bùmǎn",
        "không hài lòng",
        "dissatisfaction",
        "对状况不满意的态度",
      ],
    ],
    questions: [
      [
        "机器倒真是快之后的哪项事实重要？",
        ["取号快但任务仍未完成", "机器从未给出号码", "所有业务已即时完成"],
        0,
        "局部便利与整体任务存在落差，不能把快推成全部完成。",
      ],
      [
        "好一个即取即办这句怎样形成反差？",
        [
          "明确报道已经办卡成功",
          "把宣传词对象换成取号码与换队",
          "只计算叙述者等了几小时",
        ],
        1,
        "后半句改变取与办的对应内容，让广告承诺与实际形成对照。",
      ],
      [
        "来源乙哪项结论缺少依据？",
        ["号码清楚", "有志愿者帮助", "叙述者已办好卡且大家都认可"],
        2,
        "完成与全体态度没有写出，不能从编号和感谢推出。",
      ],
      [
        "怎样理解感谢帮助者与流程不满的关系？",
        [
          "两种态度可以并存",
          "感谢必然等于认可所有安排",
          "不满必然证明每位人员有恶意",
        ],
        0,
        "具体帮助与整体流程属于不同评价对象，不能互相替代。",
      ],
      [
        "怎样支持反讽读法更可靠？",
        [
          "只见好字就判定讽刺",
          "把赞语与未完成及换队等事件对照",
          "规定必须夸张笑才算正确",
        ],
        1,
        "判断应依文字与情境，不是一个词或唯一表演。",
      ],
      [
        "提出流程改进时应保持什么状态？",
        [
          "说原作已经实施新方案",
          "把所有人员行为定为故意刁难",
          "标明是读者建议，不是故事已发生的结果",
        ],
        2,
        "新的改进可以提出，但不能冒充原作的事实或归罪全体。",
      ],
    ],
    typing: [
      "按短语组成完整句子，以“机器倒真是快”开头：任务却未完成／机器倒真是快。",
      "机器倒真是快，任务却未完成。",
      "承认局部速度，再保留整体任务未完，不把对照改成全部否定。",
    ],
    pronunciation: [
      [
        "倒真是",
        "dào zhēn shì",
        "倒真是 dùng dào thanh bốn trong nghĩa đối chiếu, khác dǎo của 倒下. Đọc liền cụm nhận xét rồi ngắt ở vế đối chiếu để nghe máy nhanh nhưng việc chưa xong. Từ đúng và ngữ cảnh đều quan trọng; không cần biến mọi câu có 倒 thành giọng giễu.",
        "倒真是 uses fourth-tone dào for contrast, distinct from dǎo in 倒下. Keep the acknowledgment together, then pause at its contrast so speed and incompletion are audible. Correct reading and context matter; not every 倒 sentence requires mockery.",
        "“倒真是”的倒读dào，与倒下的dǎo不同。评价短语连读，对照项前停顿，让快与未完都听得见；读准词语并结合语境，不把所有倒句都读成嘲笑。",
      ],
      [
        "取号办理",
        "qǔhào bànlǐ",
        "取号 đọc qǔhào, 办理 đọc bànlǐ. Thử nói 请先取号，再办理, ngắt giữa hai bước nhưng không xé từng từ; khi đọc lấy số xong, vẫn giữ rõ làm việc chưa xong. Cách ngắt giúp nhận sự khác nhau của trạng thái, không tự chứng minh giọng người kể là cảm xúc nào.",
        "取号 is qǔhào and 办理 is bànlǐ. In 请先取号，再办理, pause between steps without splitting the words. Preserve the distinction between finishing ticketing and finishing the task; phrasing clarifies states without fixing the narrator's emotion.",
        "“取号”读qǔhào，“办理”读bànlǐ。试读“请先取号，再办理”，在两步之间停顿，不割裂词语；保留取号完成与业务未完的区别，停顿帮助理解状态，不规定人物唯一情绪。",
      ],
    ],
    writing: {
      prompt: [
        "Viết 280–600 chữ Hán đáp lại nguồn Ất: dẫn hai đối chiếu lời/sự việc, công nhận lợi ích cụ thể và sửa kết luận vượt nguồn. Nếu có đề nghị cải tiến, ghi rõ đó là ý kiến người đọc. Không bịa thời gian đợi, kết quả hay ý xấu của nhân viên.",
        "Write 280–600 Han characters responding to Source B: cite two wording-event contrasts, acknowledge specific benefits and repair overreach. Label any improvement as a reader proposal. Invent neither duration, completion nor workers' malice.",
        "用280—600个汉字回应来源乙：举两处词语与事件对照，承认具体便利并修正越界结论。若提出改进，标明读者建议；不补造等待时长、完成结果或人员恶意。",
      ],
      model:
        "我不赞成把短篇直接读成新服务的赞歌。机器几秒给出清楚号码，志愿者也提供了帮助，这两项价值应该保留；但叙述者还要换队，并不知道何时能办完。“把我的等待印得整整齐齐”把快与等待放在一起，承认取号效率的同时显出任务没有因此完成。随后“好一个即取即办，取的是号码，办的是换队”又让宣传词与实际对象错开，所以反讽读法有具体依据。最后的“管理好了”也与未完形成张力，不必解释成满意。评论从清楚编号推到成功办卡，再替所有人宣布认可，超出了原作。感谢帮助者与不满流程可以并存，不能据此说每位人员懒惰或有意刁难。若由我提出建议，可另列取号与业务状态的清楚说明，但这是读者的新提议，不是短篇已实行的方案。朗读也可有不同处理；我会在宣传词与换队之间略停，让听者比较词语和事实，而不用夸张嘲笑替代解释。",
      rubric: [
        [
          "Dẫn hai cụm và sự việc tương ứng thay vì chỉ nhãn mỉa mai.",
          "Pair two expressions with relevant events rather than simply labeling irony.",
          "把两处措辞与相关事件配对，不只贴反讽标签。",
        ],
        [
          "Giữ máy nhanh, số rõ, người giúp và việc chưa xong cùng phạm vi người kể.",
          "Retain speed, clarity, help and incompletion within the narrator's scope.",
          "保留机器快、号码清楚、帮助与未完，限定叙述者范围。",
        ],
        [
          "Không biến cảm ơn thành đồng thuận toàn thể hay phê bình thành ác ý mỗi người.",
          "Do not turn thanks into universal approval or criticism into everyone's malice.",
          "不把感谢写成全体认可，不把批评写成所有人恶意。",
        ],
        [
          "Đề nghị mới và cách đọc có căn cứ giữ trạng thái riêng, không áp một kết thúc hay biểu diễn.",
          "Separate new proposals and grounded readings without imposing one ending or performance.",
          "区分新建议与有据读法，不规定唯一结局或表演。",
        ],
      ],
    },
    speaking: {
      prompt: [
        "Chuẩn bị 280–600 chữ Hán giới thiệu hai câu đối chiếu cho nhóm đọc rồi nói thành tiếng. Thử giọng thuật bình thường và một cách ngắt làm rõ sự chênh lệch; mời người nghe dẫn căn cứ và giữ cách đọc khác. Không nhại nhóm người hay coi một cảm xúc là đáp án duy nhất.",
        "Prepare a 280–600-Han-character reading-group introduction to two contrasts and deliver it. Compare plain narration with phrasing that highlights discrepancy; invite evidence and alternative readings. Avoid imitating groups or treating one emotion as the sole answer.",
        "准备280—600个汉字的读书会介绍并口头表达。呈现两处对照，比较平直陈述与突出落差的停顿，邀请依据和不同读法；不模仿人群，不把一种情绪当唯一答案。",
      ],
      model:
        "先请大家听这两句：机器倒真是快，把我的等待印得整整齐齐；好一个即取即办，取的是号码，办的是换队。如果只抓快和好，我们可能听成称赞；把它们与换队、仍未办完放在一起，态度就更复杂。我先承认机器确实快速给出清楚号码，志愿者也帮了忙。反讽读法并不需要抹掉这些事实，而是指出这些便利没有等同于任务完成。最后一句等待管理好了，也可以与未知完成时间形成张力。请注意，故事没有交代等了几小时，没有让所有人表态，也没有证明人员的恶意。我会读一次较平直的版本，再在宣传词与实际动作之间停一下，请大家说哪处对照使你改变理解。我们比较的是文字依据与表达效果，不必认定只有一种情绪正确。如果你更愿意把结尾读作无奈中的感谢，请说明这个读法怎样同时回应帮助与未完。无论怎样读，都不能把未知结局补成已经办卡成功。",
      rubric: [
        [
          "Trích đúng hai câu và dẫn tới sự việc hỗ trợ cách đọc.",
          "Quote two expressions accurately and link events supporting the reading.",
          "准确引用两处话语，联系支持读法的事件。",
        ],
        [
          "Giữ biết ơn và bất mãn có thể cùng có, không bỏ lợi ích để tạo mỉa mai.",
          "Retain possible thanks and dissatisfaction without deleting benefits to manufacture irony.",
          "保留感谢与不满可能并存，不删便利来制造反讽。",
        ],
        [
          "Đọc đúng 倒真是, 取号 và 办理, ngắt theo đối chiếu.",
          "Pronounce 倒真是, 取号 and 办理; pause at contrasts.",
          "读准倒真是、取号与办理，按对照停顿。",
        ],
        [
          "Mời kiểm tra chữ và ngữ cảnh, giữ kết quả chưa biết và không chấm giọng thành ý định chắc chắn.",
          "Invite wording/context checks, retain unknown outcomes and avoid judging definite intent from delivery.",
          "邀请核对词语与语境，保留未知结果，不凭表演断定意图。",
        ],
      ],
    },
    review: [
      [
        "Không nhìn bài, kể ba việc đã xảy ra và hai điều chưa biết. Ghép mỗi chữ khen với việc hỗ trợ hoặc làm nó có sắc thái khác.",
        "Without the text, recall three events and two unknowns. Pair praise with supporting or qualifying events.",
        "不看材料复述三项已发生事情和两项未知，再把赞语与支持或改变其意味的事件配对。",
      ],
      [
        "Gặp lời khen có vẻ mỉa mai ngoài bài, viết một cách đọc theo nghĩa chữ và một cách đọc khác với dấu hiệu ngữ cảnh. Nếu thiếu bằng chứng, hỏi lại thay vì gán ý xấu.",
        "For apparent irony elsewhere, offer a literal reading and an alternative with contextual clues. If evidence is insufficient, clarify instead of assigning malice.",
        "再遇似有反讽的赞语，写字面及另一读法与语境线索；证据不足时询问，不先设恶意。",
      ],
    ],
  },
  {
    title: [
      "Viết lại thuyết minh triển lãm và giới hạn tư liệu",
      "Adapting exhibition explanations within source limits",
      "展览说明的改写与资料边界",
    ],
    paragraphs: [
      [
        "来源甲是虚构地方展的资料说明，讨论柳溪桥的名称与外观，不对应真实遗址。策展人拟用一块简明入口牌引导初次参观者，再把材料差异放进旁边的详细说明。她希望文字有吸引力，却不愿让顺口的故事替观众消除仍未解决的问题。",
        "Nguồn A là phần chú giải tư liệu của một triển lãm địa phương giả định, bàn về tên và hình dáng cầu Liễu Khê, không chỉ một di tích có thật. Người phụ trách định dùng bảng ngắn ở lối vào để hướng dẫn khách lần đầu, rồi đặt phần giải thích khác biệt tư liệu bên cạnh. Cô muốn lời văn hấp dẫn, nhưng không muốn một câu chuyện thuận tai xóa hộ người xem những vấn đề còn chưa được giải quyết.",
        "Source A is a material note for a fictional local exhibition about the name and appearance of Liuxi Bridge; it concerns no actual historic site. The curator proposes a concise entrance panel for first-time visitors and a neighboring detailed explanation of differences among materials. She wants engaging wording without letting a smooth story erase questions that remain unresolved for visitors.",
      ],
      [
        "材料一是一张标注一九三二年的照片，画面可见木栏杆和桥头小亭，照片背面写柳溪桥。资料员提醒，年份和名称都来自背注，尚未找到拍摄者的说明。照片可以帮助观察当时被拍下的外观，但背注何时写成、是否经过后来补写，仍待核对。",
        "Tư liệu thứ nhất là ảnh được ghi năm 1932, thấy lan can gỗ và một đình nhỏ ở đầu cầu; mặt sau ghi cầu Liễu Khê. Nhân viên tư liệu nhắc rằng năm và tên đều lấy từ ghi chú mặt sau, chưa tìm được lời giải thích của người chụp. Ảnh giúp quan sát hình dáng được chụp lại khi ấy, nhưng thời điểm viết ghi chú và việc có bổ sung về sau hay không vẫn cần đối chiếu.",
        "The first item is a photograph labeled 1932, showing wooden railings and a small pavilion at the bridgehead; its reverse says Liuxi Bridge. The archivist notes that both year and name come from that inscription, with no photographer's account found. The image helps examine the appearance captured, but when the inscription was written and whether it was added later remain to be checked.",
      ],
      [
        "材料二是一九三五年印行的地图，河道旁标了柳溪桥，却没有画栏杆或小亭。地图的用途是指示道路，不是逐项描绘建筑。它支持这个名称在该版地图中出现，并不直接证明桥在一九三五年仍与照片完全相同；图上未画亭子，也不能据此断定亭子已经拆除。",
        "Tư liệu thứ hai là bản đồ in năm 1935, đánh dấu cầu Liễu Khê cạnh dòng sông nhưng không vẽ lan can hay đình nhỏ. Bản đồ dùng để chỉ đường, không mô tả từng chi tiết kiến trúc. Nó chứng tỏ tên này xuất hiện trong bản đồ đó, không trực tiếp chứng minh cầu năm 1935 còn giống hệt ảnh; việc không vẽ đình cũng không đủ để kết luận đình đã bị tháo dỡ.",
        "The second item is a map printed in 1935, labeling Liuxi Bridge beside the river but depicting neither railings nor pavilion. Its purpose is to indicate routes, not every architectural detail. It supports the name's appearance in that edition, not the bridge's complete resemblance to the photograph in 1935. The absent pavilion drawing also does not establish that the pavilion had been removed.",
      ],
      [
        "材料三是林先生一九八〇年的回忆稿。他写童年过桥时常到亭中避雨，桥后来重建，邻居仍沿用旧名。稿件没有注明童年对应哪几年，也没有交代重建的时间和规模。这段记载能呈现一个人的生活经验与称谓习惯，却不能独自填出完整的工程年表。",
        "Tư liệu thứ ba là bản hồi ức ông Lâm viết năm 1980. Ông kể lúc nhỏ qua cầu thường trú mưa ở đình, về sau cầu được xây lại và hàng xóm vẫn dùng tên cũ. Bản thảo không nói tuổi thơ ứng với những năm nào, cũng không nêu thời gian và quy mô xây lại. Ghi chép này thể hiện trải nghiệm sống và thói quen gọi tên của một người, nhưng không thể tự nó lập đầy đủ niên biểu công trình.",
        "The third item is Mr Lin's memoir written in 1980. He recalls sheltering in the pavilion when crossing as a child; the bridge was later rebuilt, while neighbors continued using the old name. The manuscript dates neither his childhood nor the rebuilding and gives no scale of construction. It conveys one person's experience and naming practice without independently supplying a complete construction chronology.",
      ],
      [
        "研究说明因而区分三件事：图像中的外观、特定资料所用的名称，以及回忆中的经历。不同载体回答的问题不一样，不能只因年份接近就当作彼此证实全部细节。所谓共同指向柳溪桥，并非已经证明建筑从未改变；同名也不自动等于同一结构一直保存。",
        "Vì vậy phần nghiên cứu tách ba việc: hình dáng trong ảnh, tên được một tư liệu cụ thể dùng và trải nghiệm trong hồi ức. Mỗi loại tư liệu trả lời câu hỏi khác nhau; năm gần nhau không khiến chúng xác nhận mọi chi tiết của nhau. Nói cùng hướng tới cầu Liễu Khê không có nghĩa đã chứng minh kiến trúc chưa từng đổi; cùng tên cũng không tự động có nghĩa một kết cấu được giữ mãi.",
        "The research note therefore separates appearance in an image, the name used by a particular source and remembered experience. Different media answer different questions; nearby dates do not make them corroborate every detail. Saying they point to Liuxi Bridge does not prove the building never changed. A shared name also does not automatically establish continuous preservation of the same structure.",
      ],
      [
        "来源乙是两版入口牌草稿。第一版写：这座桥从一九三二年原样保存至今，林先生的童年记忆证实了地图，亭子见证每一代人的日常。编辑称它简短、有画面感，也担心观众读不懂载体与年表。不过，简短这一优点不能代替对原样、至今和每一代的依据检查。",
        "Nguồn B gồm hai bản nháp bảng ở lối vào. Bản thứ nhất viết: cây cầu giữ nguyên từ năm 1932 đến nay, ký ức tuổi thơ ông Lâm xác nhận bản đồ, đình chứng kiến đời sống mọi thế hệ. Biên tập viên khen ngắn và giàu hình ảnh, đồng thời lo khách không hiểu các từ chỉ loại tư liệu và niên biểu. Nhưng ưu điểm ngắn không thay thế việc kiểm tra căn cứ cho giữ nguyên, đến nay và mọi thế hệ.",
        "Source B consists of two draft entrance panels. The first says the bridge has survived unchanged from 1932 until today, Lin's childhood memory confirms the map, and the pavilion witnessed every generation's daily life. The editor praises its brevity and imagery while worrying that visitors may not understand technical terms for media and chronology. Brevity cannot replace checking grounds for unchanged, today and every generation.",
      ],
      [
        "第二版写：照片背注与一九三五年地图都用了柳溪桥这个名字；林先生则回忆过桥避雨，并提到后来的重建。名称把不同材料联系起来，外观和时间的细节还需要继续查证。请比较照片里可见的东西与地图上标出的内容，想想两种材料各能告诉我们什么。",
        "Bản thứ hai viết: ghi chú mặt sau ảnh và bản đồ năm 1935 đều dùng tên cầu Liễu Khê; ông Lâm thì nhớ qua cầu trú mưa và nhắc việc xây lại về sau. Tên gọi nối các tư liệu, còn chi tiết hình dáng và thời gian vẫn cần xác minh thêm. Hãy so thứ thấy trong ảnh với nội dung được đánh dấu trên bản đồ, rồi nghĩ xem mỗi loại tư liệu cho biết điều gì.",
        "The second says the photograph's reverse inscription and the 1935 map both use Liuxi Bridge; Lin recalls crossing to shelter from rain and mentions subsequent rebuilding. The name links the materials, while details of appearance and timing still require investigation. Visitors are invited to compare what the photograph shows with what the map marks and consider what each kind of material can tell them.",
      ],
      [
        "策展人认为第二版较能保留来源归属，但没有宣布它已经通过试读。她建议详细牌解释载体就是承载信息的材料，并列出照片背注、印行年份和回忆写作时间。与其把未知写成一个完整故事，不如把已知与疑问分层呈现，再请初次参观者用自己的话复述三种材料的区别。",
        "Người phụ trách cho rằng bản thứ hai giữ được nguồn thông tin tốt hơn, nhưng không tuyên bố đã vượt qua thử đọc. Cô đề nghị bảng chi tiết giải thích loại tư liệu là vật mang thông tin, đồng thời liệt kê ghi chú mặt sau ảnh, năm in bản đồ và thời gian viết hồi ức. Thay vì biến điều chưa biết thành câu chuyện đầy đủ, nên trình bày điều đã biết và câu hỏi theo lớp, rồi mời khách lần đầu tự thuật lại khác biệt giữa ba tư liệu.",
        "The curator considers the second better at retaining attribution but does not announce that it has passed a reading trial. She proposes explaining media as materials carrying information on the detailed panel and listing the reverse inscription, map publication year and memoir composition date. Rather than turning unknowns into a complete story, she would layer known information and questions, then ask new visitors to restate the three materials' differences.",
      ],
      [
        "这项改写仍须接受检验：读者能否分清拍摄、背注、印图与写回忆的时间，是否把尚待查证听成什么都不知道。展览可以留下探索空间，也要给出清楚的观察起点。入口牌并非研究报告的缩印，更不应为了显得亲切而替材料作出没有依据的承诺。",
        "Bản viết lại vẫn cần kiểm tra: người đọc có phân biệt lúc chụp, lúc ghi sau ảnh, lúc in bản đồ và lúc viết hồi ức không; có hiểu còn cần xác minh thành không biết gì không. Triển lãm có thể để mở chỗ tìm hiểu và vẫn cần điểm khởi đầu quan sát rõ. Bảng lối vào không phải bản thu nhỏ của báo cáo nghiên cứu, càng không nên vì muốn thân thiện mà hứa thay tư liệu điều không có căn cứ.",
        "The adaptation still needs testing: can readers distinguish photographing, reverse inscription, map printing and memoir writing, and do they hear further investigation as knowing nothing at all? An exhibition can leave room for exploration while giving a clear starting point for observation. An entrance panel is no miniature research report and should not make unsupported promises on behalf of materials merely to sound welcoming.",
      ],
    ],
    explanation: [
      "Chuyển chú giải nghiên cứu thành lời dẫn dễ đọc mà giữ nguồn, phạm vi và điều chưa biết. Dùng 所谓…并非… để sửa cách hiểu một tên gọi, 与其…不如… để đề nghị cách trình bày có mục đích; không biến sự dễ đọc thành chứng cứ lịch sử.",
      "Adapt research notes into accessible guidance while preserving attribution, scope and unknowns. Use 所谓…并非… to repair an interpretation of a label and 与其…不如… to propose a purpose-matched presentation; readability does not become historical evidence.",
      "把研究说明改成易读导览，保留来源、范围与未知。用“所谓……并非……”修正称谓的理解，以“与其……不如……”提出符合目的的呈现方式，不把易读程度变成历史证据。",
    ],
    objectives: [
      [
        "Đối chiếu ảnh, bản đồ và hồi ức theo điều mỗi loại thực sự cung cấp.",
        "Compare photographs, maps and memoirs by what each actually supplies.",
        "按照片、地图与回忆各自提供的信息进行比较。",
      ],
      [
        "Giữ riêng thời điểm sự kiện, ghi chú và tạo tư liệu; không suy ra kết cấu không đổi từ cùng tên.",
        "Separate event, inscription and document-creation dates without inferring structural continuity from a shared name.",
        "区分事件、背注与资料形成时间，不从同名推定结构始终不变。",
      ],
      [
        "Viết lời dẫn theo lớp và hướng dẫn quan sát, rồi đề nghị kiểm tra cách người đọc hiểu.",
        "Write layered guidance and lead observation, then propose checking reader understanding.",
        "撰写分层导览并引导观察，再提出检验读者理解的方法。",
      ],
    ],
    points: [
      {
        title: [
          "Sửa phạm vi bằng 所谓…并非…",
          "Repairing scope with 所谓…并非…",
          "用“所谓……并非……”修正范围",
        ],
        explanation: [
          "所谓… nêu cách gọi hoặc phát biểu đang được giải thích; 并非… phủ định cách hiểu cụ thể ở vế sau. Trong bài này, cùng chỉ một tên không chứng minh kết cấu luôn giữ nguyên. Cần giữ thông tin được nguồn hỗ trợ; cấu trúc không tự phủ định mọi giá trị của tư liệu hay nhất thiết mang ý chế giễu.",
          "所谓… identifies a label or claim being explained; 并非… rejects a particular interpretation in the following clause. Here a shared name does not prove unchanged structure. Retain supported information: the construction neither dismisses every value of a source nor necessarily conveys mockery.",
          "“所谓……”提出正在解释的称谓或说法，“并非……”否定后面的特定理解。这里同名不证明结构始终不变。须保留来源支持的信息；这个结构既不自行否定资料的所有价值，也未必带嘲讽意味。",
        ],
        examples: [
          [
            "所谓同名，并非外观始终相同。",
            "Suǒwèi tóngmíng, bìngfēi wàiguān shǐzhōng xiāngtóng.",
            "Nói cùng tên không có nghĩa hình dáng luôn giống nhau.",
            "A shared name does not mean an appearance that has always stayed the same.",
          ],
          [
            "所谓待核对，并非什么都不知道。",
            "Suǒwèi dài héduì, bìngfēi shénme dōu bù zhīdào.",
            "Nói còn chờ đối chiếu không có nghĩa không biết gì.",
            "Pending verification does not mean knowing nothing at all.",
          ],
        ],
      },
      {
        title: [
          "Đề nghị lựa chọn bằng 与其…不如…",
          "Proposing a choice with 与其…不如…",
          "用“与其……不如……”提出选择",
        ],
        explanation: [
          "与其…不如… so hai cách làm và ưu tiên cách sau cho mục đích đang nói. Lời đề nghị cần chỉ ra tiêu chí: ở đây là giúp khách hiểu đúng nguồn và giới hạn. Nó không chứng minh bản sau đã được thử hay luôn tốt hơn ở mọi nơi; vẫn cần giữ lợi ích của ngắn gọn và kiểm tra độ dễ hiểu.",
          "与其…不如… compares two courses of action and prefers the latter for the stated purpose. Specify the criterion: here helping visitors understand sources and limits. It does not prove that the preferred version has been tested or is universally better; preserve brevity's value and check comprehension.",
          "“与其……不如……”比较两种做法，并为当前目的选择后一种。须说明标准，这里是让观众读懂来源及限度。它不证明后者已经试读或处处更好；仍要保留简明的价值并检验理解。",
        ],
        examples: [
          [
            "与其补出年表，不如标明时间仍待核对。",
            "Yǔqí bǔ chū niánbiǎo, bùrú biāomíng shíjiān réng dài héduì.",
            "Thay vì tự điền niên biểu, nên ghi rõ thời gian còn chờ đối chiếu.",
            "Rather than filling in a chronology, indicate that the timing still needs checking.",
          ],
          [
            "与其堆放术语，不如先给出观察问题。",
            "Yǔqí duīfàng shùyǔ, bùrú xiān gěi chū guānchá wèntí.",
            "Thay vì chất thuật ngữ, nên nêu trước câu hỏi quan sát.",
            "Rather than piling up terminology, first offer a question for observation.",
          ],
        ],
      },
    ],
    vocabulary: [
      [
        "策展",
        "cèzhǎn",
        "tổ chức nội dung triển lãm",
        "curating an exhibition",
        "规划与组织展览内容",
      ],
      [
        "背注",
        "bèizhù",
        "ghi chú mặt sau",
        "reverse inscription",
        "写在材料背面的说明",
      ],
      ["印行", "yìnxíng", "in và phát hành", "print and publish", "印刷并发行"],
      [
        "载体",
        "zàitǐ",
        "vật hoặc loại tư liệu mang thông tin",
        "medium carrying information",
        "承载信息的材料或事物",
      ],
      [
        "记载",
        "jìzǎi",
        "ghi lại bằng văn bản",
        "record in writing",
        "用文字记录事情",
      ],
      ["重建", "chóngjiàn", "xây lại", "rebuild", "重新建造"],
      [
        "沿用",
        "yányòng",
        "tiếp tục dùng cách hoặc tên cũ",
        "continue using",
        "继续使用原有名称或办法",
      ],
      [
        "称谓",
        "chēngwèi",
        "cách gọi, tên gọi",
        "designation",
        "对人或事物的称呼",
      ],
      [
        "年表",
        "niánbiǎo",
        "bảng diễn biến theo năm",
        "chronology",
        "按年份排列事情的表",
      ],
      [
        "核对",
        "héduì",
        "đối chiếu kiểm tra",
        "check against",
        "对照检查是否相符",
      ],
      [
        "缩印",
        "suōyìn",
        "in thu nhỏ",
        "reduced-size reproduction",
        "缩小原件后印刷",
      ],
      [
        "归属",
        "guīshǔ",
        "thuộc về nguồn hay chủ thể nào",
        "attribution or belonging",
        "属于哪一来源或主体",
      ],
      [
        "原样",
        "yuányàng",
        "dáng vẻ ban đầu",
        "original condition",
        "原来的样子",
      ],
      [
        "查证",
        "cházhèng",
        "kiểm tra tìm căn cứ",
        "investigate and verify",
        "调查核实依据",
      ],
      [
        "分层",
        "fēncéng",
        "chia thành các lớp thông tin",
        "layer information",
        "按层次区分呈现",
      ],
      [
        "复述",
        "fùshù",
        "thuật lại bằng lời mình",
        "restate",
        "用自己的话再次叙述",
      ],
    ],
    questions: [
      [
        "一九三二年这一标注的来源是什么？",
        ["照片背面的文字", "地图上详细的施工日期", "林先生童年的出生记录"],
        0,
        "照片年份来自背注，背注形成时间尚待核对，不是另有拍摄者说明。",
      ],
      [
        "地图没有画小亭，可以直接推出什么？",
        [
          "亭子在印图之前拆除",
          "该版图没有描绘这个细节",
          "原照片中的亭子并不存在",
        ],
        1,
        "地图用于指路；没有画出不等于建筑不存在或已经拆除。",
      ],
      [
        "回忆稿的一九八〇年是什么时间？",
        ["桥开始重建的时间", "林先生童年过桥的确切年份", "回忆稿写作的时间"],
        2,
        "写作时间不等于童年事件或重建时间，后两者没有明确年份。",
      ],
      [
        "对入口牌第一版，哪种评价保留优点又检查依据？",
        [
          "文字简短，但原样至今等说法缺少支持",
          "有画面感就足以证明全部历史细节",
          "有错误，所以照片与地图都没有价值",
        ],
        0,
        "简短与画面感是呈现优点，不能代替对原样、至今与每一代的事实检查。",
      ],
      [
        "策展人对第二版及试读的态度是什么？",
        [
          "已经确认每位观众都能读懂",
          "认为较能保留归属，仍建议检验理解",
          "要求删除全部疑问才能对外展示",
        ],
        1,
        "她提出分层和复述检查，没有报告完成试读或宣布全部读者理解。",
      ],
      [
        "所谓共同指向柳溪桥，并非已经证明建筑从未改变，主要修正什么？",
        [
          "地图印行年份与回忆写作年份完全相等",
          "三种材料必须互相否定才有价值",
          "从共同名称到结构一直不变的推论",
        ],
        2,
        "句子限定同名能够支持的范围，仍保留各材料实际提供的信息。",
      ],
    ],
    typing: [
      "按词块重组句子，以“与其”开头：不如／补出年表／标明未知／与其。",
      "与其补出年表，不如标明未知。",
      "与其引出未选的做法，不如引出更合当前目的的选择；这里不自行补造年份。",
    ],
    pronunciation: [
      [
        "记载；载体",
        "jìzǎi; zàitǐ",
        "Bài dùng cách đọc phổ thông đại lục: 载 trong 记载 là zǎi, trong 载体 là zài. Đọc từng từ rồi câu dài, giữ thanh ba và thanh bốn khác nhau. Từ điển Quốc ngữ Đài Loan còn ghi 记载 là jìzài; không suy từ chữ đơn ra mọi từ hay coi mọi biến thể là sai.",
        "This unit uses mainland standard readings: 载 is zǎi in 记载 and zài in 载体. Practice words before the full sentence, distinguishing third and fourth tones. Taiwanese Guoyu dictionaries also record jìzài; do not generalize one reading to every word or label all variants errors.",
        "本单元用大陆普通话读法：记载的载读zǎi，载体的载读zài。先分词再读长句，区分三声与四声。台湾国语辞典另记jìzài，不从单字推定所有词，也不把所有变体视为错误。",
      ],
      [
        "重建；重要",
        "chóngjiàn; zhòngyào",
        "重建 nói xây lại nên đọc chóng; 重要 nói quan trọng nên đọc zhòng. Đặt mỗi từ trong ngữ cảnh trước khi đọc đoạn. Không dùng 重建 làm bằng chứng về năm hay quy mô công trình; âm đúng và suy luận đúng là hai việc riêng.",
        "重建 means rebuilding and takes chóng; 重要 means important and takes zhòng. Place each word in context before reading the passage. 重建 does not establish the construction's date or scale; pronunciation and inference are separate matters.",
        "重建表示重新建造，重读chóng；重要表示重要性，重读zhòng。先放入语境再读段落。重建一词不确定工程年份或规模，读音与推论分别检查。",
      ],
    ],
    writing: {
      prompt: [
        "Viết 280–600 chữ Hán cho khách lần đầu: một lời dẫn ngắn và chú giải chi tiết, ghi rõ hai lớp. Giữ nguồn và điều còn cần đối chiếu, sửa một khẳng định quá mức ở bản đầu. Thêm cách kiểm tra người đọc hiểu; không tự điền năm xây lại hay hiện trạng cầu.",
        "Write 280–600 Han characters for first-time visitors: labeled brief guidance and a detailed note. Preserve attribution and pending checks, repair one overreach in the first draft and propose checking comprehension. Invent no rebuilding date or present bridge condition.",
        "用280—600个汉字为初次参观者写简明导览与详细说明，标明两个层次。保留归属和待核对内容，修正第一版一项越界判断，再提出理解检查；不补造重建年份或桥的现状。",
      ],
      model:
        "【入口导览】不同材料怎样讲述柳溪桥？照片背注和一九三五年地图用了这个名字，林先生则回忆过桥避雨，并提到后来的重建。请先找出照片里可见的木栏杆与小亭，再看看地图标了什么。所谓同名，并非外观始终相同。【详细说明】照片的年份来自背注，其写作时间尚待核对；地图印于一九三五年，主要指示道路，没有画亭子并不证明亭子已拆除。林先生的稿件写于一九八〇年，却没有注明童年或重建的确切年份。三种载体能提供不同线索，不能据此补出完整年表，更不能说桥原样保存至今。第一版简短、有画面感，这个优点可以保留，但应删去无依据的确定说法。与其替观众编出完整故事，不如让已知与疑问各有位置。我建议请初次参观者复述三种材料各说明什么，并解释待核对不等于什么都不知道；这是待做的理解检查，不是已获成功的试读。",
      rubric: [
        [
          "Lời dẫn và chú giải có lớp rõ, từ khó được đặt trong ngữ cảnh quan sát.",
          "Clearly layer guidance and detail, placing difficult terms in observable context.",
          "导览与细注层次清楚，把难词放入观察语境。",
        ],
        [
          "Giữ nguồn năm ảnh, năm in và năm viết; không biến thiếu hình thành tháo dỡ.",
          "Keep photograph-label, printing and writing dates attributed; absent depiction is not removal.",
          "保留背注、印图与写作时间的归属，不把未画写成拆除。",
        ],
        [
          "Sửa liên tục nguyên dạng nhưng giữ thông tin đã biết và ưu điểm ngắn gọn.",
          "Repair unchanged-continuity claims while retaining known information and brevity's value.",
          "修正原样延续的判断，保留已知信息与简明优点。",
        ],
        [
          "Kiểm tra hiểu là đề nghị, không tuyên bố có kết quả; giữ năm xây lại và hiện trạng chưa rõ.",
          "Label comprehension checking as proposed, retaining unknown rebuilding date and current condition.",
          "把理解检查标为建议，保留重建年份与现状未知。",
        ],
      ],
    },
    speaking: {
      prompt: [
        "Chuẩn bị 280–600 chữ Hán rồi hướng dẫn khách so ảnh, bản đồ và hồi ức. Mở bằng câu hỏi quan sát, giải thích tên gọi khác kết cấu, mời người nghe diễn đạt lại một giới hạn. Không nói người đọc đã hiểu hay cho một câu chuyện hoàn chỉnh thay nguồn.",
        "Prepare 280–600 Han characters and guide visitors through photograph, map and memoir comparison. Open with observation, distinguish name from structure and invite listeners to restate one limit. Do not assume understanding or supply a complete story in place of sources.",
        "准备280—600个汉字并口头引导观众比较照片、地图与回忆。以观察问题开场，解释名称与结构的区别，邀请听者复述一项限度；不预设已经读懂，不用完整故事取代资料。",
      ],
      model:
        "各位先看照片：你能找到木栏杆和小亭吗？再看地图，它标出了柳溪桥，却没有逐项画出建筑。没有画出亭子不等于亭子已经拆除，两种材料的用途不同。这里说照片标注一九三二年，年份来自背面的文字，我们还要核对背注何时写成；地图则印行于一九三五年。林先生在一九八〇年写回忆，记载了童年在亭中避雨的经历，并提到后来桥重建了，但童年和重建都没有确切年份。所谓三种材料共同指向这座桥，并非建筑从未改变，同一个名字可以联系不同经历。与其把疑问填成一条完整年表，不如先分清材料实际说了什么。请一位朋友用自己的话解释，为什么地图上没有亭子不能直接证明拆除。如果还有词不清楚，我们可以回到照片与地图对照。这个问题是帮助我们检查理解，不是宣布大家已经明白；也请继续保留对重建时间和桥的现状的疑问。",
      rubric: [
        [
          "Mở bằng quan sát cụ thể và phân biệt mục đích từng tư liệu.",
          "Open with concrete observation and distinguish each source's purpose.",
          "从具体观察开场，区分各材料用途。",
        ],
        [
          "Giải thích riêng tên, hình dáng và thời điểm mà không bịa năm.",
          "Separate name, appearance and timing without inventing dates.",
          "分别解释名称、外观与时间，不编造年份。",
        ],
        [
          "Đọc đúng 记载 và 重建; ngắt giữa điều có nguồn và giới hạn.",
          "Pronounce 记载 and 重建 accurately; pause between sourced statements and limits.",
          "读准记载与重建，在来源陈述与限度之间停顿。",
        ],
        [
          "Mời thuật lại và làm rõ, không giả kết quả hiểu hay ép một kết luận lịch sử.",
          "Invite restatement and clarification without assuming comprehension or imposing a historical conclusion.",
          "邀请复述与澄清，不预设理解或强定历史结论。",
        ],
      ],
    },
    review: [
      [
        "Không nhìn bài, ghép ba tư liệu với điều mỗi loại cung cấp và một giới hạn. Tách năm tạo tư liệu khỏi năm sự việc được kể.",
        "Without the text, pair each source with its contribution and one limit. Separate document creation from narrated events.",
        "不看材料，把三种资料分别配上能提供的信息与一项限度，区分形成时间与所述事件时间。",
      ],
      [
        "Chọn một lời thuyết minh ngắn bạn gặp; viết lại thành lời dẫn và chú giải. Giữ nguồn, giải thích từ khó và đặt câu hỏi kiểm tra thay vì tự bổ sung điều chưa biết.",
        "Choose a brief public explanation and rewrite it as guidance plus detail. Retain sources, explain difficult terms and ask a checking question instead of supplying unknowns.",
        "选一则简短说明，改成导览加细注；保留来源，解释难词，以检查问题代替补写未知。",
      ],
    ],
  },
  {
    title: [
      "Thương lượng biên tập: nhượng bộ, điều kiện và xác nhận",
      "Editorial negotiation: concessions, conditions and confirmation",
      "编辑协商：让步、条件与确认",
    ],
    paragraphs: [
      [
        "来源甲是虚构杂志编辑会谈，讨论一篇访谈如何删节，不是实际授权文件或通用法律规则。苏敏想把陈老师的千字答问缩成六百字，星期六刊出。篇幅要求是编辑提出的目标，双方还没有共同确认最终稿，也未约定不回复便算同意。",
        "Nguồn A là cuộc trao đổi biên tập tạp chí giả định về cách rút gọn một bài phỏng vấn, không phải văn bản cho phép có thật hay quy tắc pháp luật chung. Tô Mẫn muốn rút phần hỏi đáp một nghìn chữ của thầy Trần xuống sáu trăm chữ, đăng thứ Bảy. Độ dài là mục tiêu biên tập viên đề xuất; hai bên chưa xác nhận chung bản cuối và chưa thỏa thuận rằng không trả lời được xem là đồng ý.",
        "Source A is a fictional magazine editing conversation about shortening an interview, not an actual permission document or a general legal rule. Su Min wants to reduce Mr Chen's thousand-character interview to six hundred and publish on Saturday. The length is the editor's proposed target; the parties have neither jointly confirmed a final version nor agreed that silence counts as consent.",
      ],
      [
        "苏敏说，读者可能跳过重复的例子，若留下一个例子，文章会更紧凑。陈老师回应，可以先试着删去重复部分，但请保留根据这次访谈记录以及仍需进一步观察。他谈的是几位受访者的经历，不希望删节后听起来像对所有学习者作保证。这是对试改范围的回应，不是认可一切修改。",
        "Tô Mẫn nói người đọc có thể bỏ qua ví dụ lặp; giữ một ví dụ sẽ làm bài gọn hơn. Thầy Trần đáp có thể thử bỏ phần trùng, nhưng hãy giữ dựa trên ghi chép cuộc phỏng vấn này và vẫn cần quan sát thêm. Thầy nói về trải nghiệm của vài người được phỏng vấn, không muốn bản rút gọn nghe như bảo đảm cho mọi người học. Đây là phản hồi về phạm vi thử sửa, không phải chấp thuận mọi thay đổi.",
        "Su says readers might skip repeated examples and retaining one would make the article tighter. Chen replies that they can try removing repetition, but should retain based on this interview record and further observation is still needed. He discusses a few interviewees' experiences and does not want the shortened text to sound like a guarantee for all learners. This addresses the trial edit's scope, not every possible change.",
      ],
      [
        "苏敏还建议把标题改为人人都能靠这个办法突破。陈老师没有接受，他认为人人与突破都超出访谈所能支持的结论。他提出可考虑几位学习者怎样调整练习，但要看到标题和正文一起的版本再确认。苏敏说可以带回编辑组讨论，没有说新标题已经获得批准。",
        "Tô Mẫn còn đề nghị đổi tiêu đề thành ai cũng có thể bứt phá nhờ cách này. Thầy Trần không nhận, cho rằng ai cũng và bứt phá vượt kết luận cuộc phỏng vấn hỗ trợ. Thầy đề nghị cân nhắc vài người học điều chỉnh luyện tập thế nào, nhưng cần xem tiêu đề cùng thân bài trước khi xác nhận. Tô Mẫn nói có thể mang về nhóm biên tập bàn, không nói tiêu đề mới đã được duyệt.",
        "Su also proposes the headline Everyone can achieve a breakthrough with this method. Chen declines: everyone and breakthrough exceed conclusions supported by the interview. He suggests considering How several learners adjusted their practice, but needs to see the title with the body before confirming. Su can take it to the editorial team for discussion; she does not report approval of the new headline.",
      ],
      [
        "关于进度，苏敏原想星期四晚八点发试改稿，并在星期五傍晚六点前定稿。陈老师说明，他只有星期四晚六点到八点能看稿；之后外出，到星期五晚才回来。苏敏于是提出把发送时间提前到星期四晚六点，但要先问排版同事是否来得及。这一提前方案尚未落实。",
        "Về tiến độ, Tô Mẫn ban đầu muốn gửi bản thử sửa lúc 20 giờ thứ Năm và chốt trước 18 giờ thứ Sáu. Thầy Trần nói chỉ có thể xem từ 18 đến 20 giờ thứ Năm; sau đó đi xa, tối thứ Sáu mới về. Tô Mẫn bèn đề nghị gửi sớm lúc 18 giờ thứ Năm, nhưng phải hỏi người dàn trang có kịp không. Phương án gửi sớm chưa được thực hiện.",
        "On timing, Su initially wants to send the trial edit at 8 p.m. Thursday and finalize before 6 p.m. Friday. Chen can review only from 6 to 8 p.m. Thursday; he then travels and returns Friday evening. Su proposes bringing delivery forward to 6 p.m. Thursday, subject to checking whether the layout colleague can manage it. The earlier delivery remains unimplemented.",
      ],
      [
        "陈老师说，除非我看到包含标题的完整试改稿，否则不能把没有回复写成确认。看过也要明确答复。即使星期六刊出很重要，也请不要替我删掉保留意见。苏敏表示理解这两点，并提议若提前发送做不到，就讨论延后刊期；不过延后须由编辑组决定，她不能当场承诺一定改期。",
        "Thầy Trần nói: trừ khi tôi thấy bản thử sửa đầy đủ có cả tiêu đề, nếu không đừng ghi không trả lời thành xác nhận. Xem rồi vẫn cần trả lời rõ. Dù đăng thứ Bảy quan trọng, xin đừng xóa ý kiến dè dặt thay tôi. Tô Mẫn nói hiểu hai điểm này và đề nghị nếu không gửi sớm được thì bàn lùi kỳ đăng; nhưng nhóm biên tập phải quyết định việc lùi, cô không thể tại chỗ cam đoan sẽ đổi lịch.",
        "Chen says that unless he sees the complete trial edit including the title, a lack of reply must not be recorded as confirmation. An explicit reply is also needed after review. Even if Saturday publication matters, his qualifications should not be removed for him. Su understands these points and proposes discussing delayed publication if earlier delivery is impossible. The editorial team must decide a delay; she cannot promise one on the spot.",
      ],
      [
        "会谈末尾，双方只确定下一步核对：苏敏询问排版进度和标题意见，陈老师在能够按时收到完整稿的情况下审阅。两人没有确认定稿，没有把六百字称为已达到的结果，也没有宣布延期。苏敏答应更新情况，却没有答应代替陈老师认可正文或代替编辑组改变刊期。",
        "Cuối trao đổi, hai bên chỉ xác định bước kiểm tra tiếp: Tô Mẫn hỏi tiến độ dàn trang và ý kiến tiêu đề; thầy Trần đọc nếu có thể nhận đúng lúc bản đầy đủ. Họ chưa xác nhận bản chốt, chưa nói đã đạt sáu trăm chữ, cũng chưa tuyên bố hoãn. Tô Mẫn hứa cập nhật tình hình, không hứa thay thầy Trần chấp thuận thân bài hay thay nhóm biên tập đổi kỳ đăng.",
        "At the end, they establish only the next checks: Su will ask about layout timing and the headline; Chen will review if he can receive a complete version in time. They confirm no final text, do not report achieving six hundred characters and announce no postponement. Su promises updates, not approval of the body on Chen's behalf or a publication change on behalf of the team.",
      ],
      [
        "来源乙是会后摘要草稿：陈老师已授权全文修改，并认可人人都能突破。双方商定星期四晚八点发送，星期五六点前未回复就视为确认。为了赶上刊期，编辑可以删除限制性表达；若未赶上，就自动延期。草稿读起来整齐，却把未接受的建议、条件和不同人的权限混成了完成事项。",
        "Nguồn B là nháp tóm tắt sau trao đổi: thầy Trần đã cho phép sửa toàn văn và chấp thuận ai cũng bứt phá; hai bên thống nhất gửi 20 giờ thứ Năm, trước 18 giờ thứ Sáu không trả lời được coi là xác nhận; để kịp kỳ đăng biên tập viên có thể xóa lời hạn định, nếu không kịp thì tự hoãn. Nháp nghe gọn ghẽ nhưng trộn đề nghị chưa nhận, điều kiện và quyền quyết định của những người khác nhau thành việc hoàn tất.",
        "Source B is a draft post-meeting summary: Chen has authorized changes throughout and endorsed everyone's breakthrough; the parties agreed to send at 8 p.m. Thursday, treating no reply before 6 p.m. Friday as confirmation; editors may delete qualifications to meet publication, and otherwise publication automatically moves. The tidy draft turns rejected suggestions, conditions and different people's authority into completed decisions.",
      ],
      [
        "整理记录不能只把争议消成一句双方同意。删例子的试改、标题的建议、送稿时间的协调和刊期的决定，应分别写清谁提出、谁回应、还有什么条件。退一步说，篇幅真的压到六百字，仍不等于意义已经保留；字数符合要求不能替代对范围、保留意见与引语的核对。",
        "Ghi chép không thể chỉ xóa tranh luận bằng câu hai bên đồng ý. Cần tách thử bỏ ví dụ, đề nghị tiêu đề, phối hợp gửi bản và quyết định kỳ đăng, ghi ai nêu, ai đáp, còn điều kiện nào. Lùi một bước mà nói, dù thật sự nén còn sáu trăm chữ, vẫn không có nghĩa ý đã được giữ. Đủ số chữ không thay kiểm tra phạm vi, ý dè dặt và lời trích.",
        "A record cannot erase disagreement with a single the parties agreed. Separately attribute the trial removal of examples, headline proposal, delivery coordination and publication decision, including responses and outstanding conditions. Even granting a reduction to six hundred characters, preservation of meaning does not follow. Meeting a word-count requirement cannot replace checking scope, qualifications and quotations.",
      ],
      [
        "一个可用的协调说明应让双方容易纠正，而不是制造已定案的气氛。它可以列出待核对清单，先问提前送稿是否可行，再由陈老师查看完整试改稿，由编辑组处理标题与刊期。若任何一步无法完成，就更新计划而不假装默认通过。合作中的让步要有边界，清楚表达这些边界也能为继续讨论留下空间。",
        "Một bản điều phối hữu ích cần dễ để hai bên sửa, không tạo không khí mọi việc đã chốt. Nó có thể liệt kê việc cần kiểm tra: hỏi gửi sớm có khả thi không, để thầy Trần xem bản đầy đủ, để nhóm biên tập xử lý tiêu đề và kỳ đăng. Nếu bước nào không làm được thì cập nhật kế hoạch, không giả mặc định thông qua. Nhượng bộ hợp tác cần giới hạn; diễn đạt rõ giới hạn cũng để lại chỗ tiếp tục bàn.",
        "A usable coordination note should be easy for both sides to correct, rather than creating an impression of final settlement. It can list pending checks: establish whether earlier delivery is feasible, have Chen examine the complete edit and have the team handle headline and publication. If any step fails, update the plan instead of pretending default approval. Collaborative concessions need boundaries; expressing them clearly can also leave room for further discussion.",
      ],
    ],
    explanation: [
      "Ghi đúng ai đề nghị, ai nhận phần nào và điều gì còn phải kiểm tra khi thương lượng một bản phỏng vấn. Dùng 除非…否则… để giữ điều kiện cần, 退一步说…仍… để tạm chấp nhận một giả thiết mà không tự nhận kết luận. Sửa tóm tắt suôn sẻ nhưng xóa mất ranh giới đồng ý.",
      "Track who proposes, who accepts which part and what still needs checking in interview-editing negotiations. Use 除非…否则… to retain a necessary condition and 退一步说…仍… to grant a premise provisionally without conceding the conclusion. Repair smooth summaries that erase consent boundaries.",
      "在访谈编辑协商中记清谁提出、谁接受哪部分、什么仍待核对。用“除非……否则……”保留必要条件，以“退一步说……仍……”暂让一个前提而不接受结论，修正流畅却删去同意边界的摘要。",
    ],
    objectives: [
      [
        "Tách đề nghị, thử sửa được chấp nhận một phần, xác nhận cuối và thẩm quyền quyết định.",
        "Separate proposals, partially accepted trial edits, final confirmation and decision authority.",
        "区分建议、部分接受的试改、最终确认与决定权限。",
      ],
      [
        "Theo dõi hạn gửi và khoảng thời gian xem, không biến kế hoạch thành việc đã thực hiện.",
        "Track delivery deadlines and review windows without turning a plan into completed action.",
        "核对送稿时点与审阅时段，不把计划写成已经落实。",
      ],
      [
        "Viết ghi chép sửa được và điều phối bước tiếp theo, giữ ý dè dặt cùng người nói.",
        "Write a correctable record and coordinate next steps while retaining qualifications and speakers.",
        "写可纠正的记录并协调下一步，保留意见限度及话语归属。",
      ],
    ],
    points: [
      {
        title: [
          "Giữ điều kiện cần với 除非…否则…",
          "Retaining necessary conditions with 除非…否则…",
          "用“除非……否则……”保留必要条件",
        ],
        explanation: [
          "除非…否则… nêu điều kiện ngoại lệ và điều xảy ra hoặc không thể làm khi thiếu nó. Bản đầy đủ đến đúng lúc là điều kiện để thầy xem; nhận được không tự là thầy đã duyệt. Không đảo điều kiện cần thành điều kiện đủ, và không đổi việc có thể xem thành im lặng mặc định đồng ý.",
          "除非…否则… states an exception condition and what happens or cannot be done without it. Timely receipt of a complete draft is needed for Chen's review; receipt is not approval. Do not reverse a necessary condition into a sufficient one or turn the chance to review into default consent through silence.",
          "“除非……否则……”提出例外条件，以及缺少条件时发生或不能做的事。按时收到完整稿是陈老师审阅的条件，收到不等于认可。不能把必要条件倒成充分条件，也不能把能看稿改成沉默默认同意。",
        ],
        examples: [
          [
            "除非看到完整稿，否则不能确认定稿。",
            "Chúfēi kàn dào wánzhěng gǎo, fǒuzé bù néng quèrèn dìnggǎo.",
            "Trừ khi thấy bản đầy đủ, nếu không không thể xác nhận bản chốt.",
            "Unless the complete draft is available for review, the final version cannot be confirmed.",
          ],
          [
            "除非编辑组同意，否则不能承诺延期。",
            "Chúfēi biānjízǔ tóngyì, fǒuzé bù néng chéngnuò yánqī.",
            "Trừ khi nhóm biên tập đồng ý, nếu không không thể hứa hoãn.",
            "Unless the editorial team agrees, a postponement cannot be promised.",
          ],
        ],
      },
      {
        title: [
          "Nhượng một giả thiết bằng 退一步说…仍…",
          "Granting a premise with 退一步说…仍…",
          "用“退一步说……仍……”暂让前提",
        ],
        explanation: [
          "退一步说 tạm nhận một điểm để tiếp tục lập luận, không nhất thiết xác nhận điểm ấy là sự thật hay rút toàn bộ ý kiến. 仍… chỉ ra kết luận còn đứng sau sự nhượng bộ đó. Ở đây, ngay cả đủ sáu trăm chữ vẫn phải kiểm tra ý nghĩa; chưa được viết đủ chữ thành việc đã xảy ra.",
          "退一步说 grants a point for argument without necessarily reporting it as fact or withdrawing the entire position. 仍… states what remains after that concession. Here even meeting six hundred characters leaves meaning to be checked; the desired count must not be reported as achieved.",
          "“退一步说”为继续论证而暂让一点，不必表示已确认事实或撤回全部立场。“仍……”说明让步后依然成立的判断。这里即便字数达标，意义仍须核对，不能把目标字数写成已达到的结果。",
        ],
        examples: [
          [
            "退一步说，字数达标，意义仍须核对。",
            "Tuì yí bù shuō, zìshù dábiāo, yìyì réng xū héduì.",
            "Lùi một bước mà nói, đủ số chữ rồi thì ý nghĩa vẫn cần đối chiếu.",
            "Even granting the target length, meaning still needs checking.",
          ],
          [
            "退一步说，提前送稿可行，标题仍待确认。",
            "Tuì yí bù shuō, tíqián sònggǎo kěxíng, biāotí réng dài quèrèn.",
            "Lùi một bước mà nói, gửi bản sớm khả thi thì tiêu đề vẫn chờ xác nhận.",
            "Even granting feasible early delivery, the headline still awaits confirmation.",
          ],
        ],
      },
    ],
    vocabulary: [
      [
        "删节",
        "shānjié",
        "lược bớt để rút ngắn văn bản",
        "abridge",
        "删去部分文字以缩短篇幅",
      ],
      ["篇幅", "piānfú", "độ dài văn bản", "text length", "文章文字的长度"],
      [
        "紧凑",
        "jǐncòu",
        "gọn và liên kết chặt",
        "concise and closely connected",
        "组织集中而不松散",
      ],
      [
        "保留意见",
        "bǎoliú yìjiàn",
        "ý kiến dè dặt chưa đồng thuận hoàn toàn",
        "qualification or reservation",
        "尚未完全认可的意见",
      ],
      [
        "试改稿",
        "shìgǎigǎo",
        "bản thử biên tập",
        "trial edit",
        "尚待核对的试行修改稿",
      ],
      [
        "定稿",
        "dìnggǎo",
        "chốt bản cuối",
        "finalize a text",
        "确认最后使用的版本",
      ],
      [
        "排版",
        "páibǎn",
        "dàn trang",
        "typeset or lay out",
        "安排版面的文字与图像",
      ],
      [
        "刊期",
        "kānqī",
        "kỳ hay thời điểm xuất bản",
        "publication schedule",
        "刊物出版的期次或时间",
      ],
      [
        "协调",
        "xiétiáo",
        "phối hợp các yêu cầu và tiến độ",
        "coordinate",
        "调节各方要求与进度",
      ],
      [
        "权限",
        "quánxiàn",
        "phạm vi được quyết định",
        "decision authority",
        "有权处理的范围",
      ],
      [
        "让步",
        "ràngbù",
        "nhượng một phần quan điểm hoặc yêu cầu",
        "concession",
        "放宽部分立场或要求",
      ],
      [
        "折中",
        "zhézhōng",
        "điều hòa lựa chọn giữa các phía",
        "compromise",
        "在不同要求间调和选择",
      ],
      [
        "落实",
        "luòshí",
        "đưa kế hoạch vào thực hiện",
        "put into effect",
        "使计划实际完成或执行",
      ],
      [
        "授权",
        "shòuquán",
        "cho phép trong phạm vi cụ thể",
        "grant permission within a scope",
        "把一定范围的权力交给对方",
      ],
      [
        "限定",
        "xiàndìng",
        "giới hạn phạm vi lời nói",
        "qualification of scope",
        "规定表达的适用范围",
      ],
      [
        "定案",
        "dìng'àn",
        "chốt phương án hay quyết định",
        "settle a decision",
        "确定最终处理方案",
      ],
    ],
    questions: [
      [
        "陈老师对删例子的回应是什么范围？",
        [
          "允许先试删重复部分，要求保留限定",
          "已同意编辑随意改全部观点",
          "禁止任何例子或标题进入试改稿",
        ],
        0,
        "他接受特定范围的试改，同时要求保留依据与观察限度；不是全面授权。",
      ],
      [
        "关于几位学习者怎样调整练习这个标题，哪项准确？",
        [
          "已获得编辑组与陈老师最终确认",
          "是陈老师提出、还需结合正文确认的建议",
          "是苏敏宣布必须刊出的最终标题",
        ],
        1,
        "陈老师提出可考虑，苏敏带回讨论，标题与正文共同版本仍待确认。",
      ],
      [
        "原定星期四晚八点发送与陈老师看稿时间有什么关系？",
        [
          "可保证他审阅两小时后同意",
          "已经由双方确认是最合适的时间",
          "正处可看时段结束点，没有保证他能审阅",
        ],
        2,
        "他能看六点到八点，原发送时间在结束点；提前六点仍需核对排版可行性。",
      ],
      [
        "若完整稿按时发来，能直接推出什么？",
        [
          "提供了审阅条件，但仍需明确确认",
          "无须回复就已经同意全文",
          "编辑组已批准所有标题和延期",
        ],
        0,
        "收到完整稿满足一项必要条件，不等于看过、认可或替其他人作决定。",
      ],
      [
        "来源乙把延期写成自动执行，问题是什么？",
        [
          "会谈已确认延期，但没有明确新日期",
          "苏敏只提出讨论，决定仍属编辑组",
          "陈老师已经要求取消所有未来刊期",
        ],
        1,
        "延期是条件下待讨论方案，苏敏不能当场保证编辑组决定。",
      ],
      [
        "退一步说，篇幅真的压到六百字，仍不等于意义已经保留，这里让了什么？",
        [
          "所有学习者都将突破的结论",
          "已经出版并获得每位读者认可的事实",
          "暂让字数达标，保留意义须核对的判断",
        ],
        2,
        "暂接受篇幅假设不证明已经达标，也不接受删节后意义必然不变。",
      ],
    ],
    typing: [
      "按词块重组句子，以“退一步说”开头：意义仍须核对／字数达标／退一步说。",
      "退一步说，字数达标，意义仍须核对。",
      "先暂让字数达标这一点，再用仍保留意义检查；假设让步不是宣布稿件已完成。",
    ],
    pronunciation: [
      [
        "折中；让步",
        "zhézhōng; ràngbù",
        "折中 đọc zhézhōng, không suy cách đọc 折 từ một từ khác; 让步 là ràngbù, hai thanh bốn nối nhau vẫn cần rõ. Đọc câu nhượng bộ với giọng bình tĩnh và ngắt ở phạm vi còn giữ; không diễn thành đồng ý toàn bộ.",
        "折中 is zhézhōng; do not import 折's reading from another word. 让步 is ràngbù: keep both fourth tones clear. Deliver a concession calmly and pause at the retained boundary without making it sound like complete agreement.",
        "折中读zhézhōng，不从其他词套用折的读音；让步读ràngbù，两字四声须清楚。平静表达让步，在保留范围处停顿，不把部分让步读成全部同意。",
      ],
      [
        "删节；删去重复部分",
        "shānjié; shān qù chóngfù bùfen",
        "删节 là shānjié: đầu âm sh có vị trí lưỡi khác j; nghe mẫu rồi luyện từng từ trước câu. 部分 trong cụm này đọc bùfen. Ngắt sau đề nghị thử bỏ, rồi đọc riêng ý cần giữ; không nhấn mạnh hạn đăng đến mức làm mất điều kiện.",
        "删节 is shānjié: sh and j have different tongue positions; listen and practice the word before the sentence. 部分 here is bùfen. Pause after the trial-removal proposal, then state what must remain; publication urgency must not swallow the conditions.",
        "删节读shānjié，sh与j的舌位不同，先听样音再由词到句；这里部分读bùfen。试删建议后停顿，再说明须保留什么，不以刊期紧迫掩盖条件。",
      ],
    ],
    writing: {
      prompt: [
        "Viết 280–600 chữ Hán thay nháp tóm tắt sau trao đổi: tách phần thử sửa, tiêu đề, gửi bản và kỳ đăng, ghi chủ thể cùng điều kiện. Sửa mặc định đồng ý và nêu bước kiểm tra kế tiếp. Không giả bản đủ sáu trăm chữ hay đã duyệt, hoãn hoặc xuất bản.",
        "Write 280–600 Han characters replacing the post-meeting draft: separately attribute trial edits, headline, delivery and publication with their conditions. Repair default consent and identify next checks. Invent no achieved length, approval, postponement or publication.",
        "用280—600个汉字替换会后摘要，分别记录试改、标题、送稿与刊期的主体和条件。修正默认同意，提出下一步核对；不补造六百字已达标、认可、延期或出版。",
      ],
      model:
        "【待核对的会谈记录】陈老师允许先试删重复例子，但要求保留根据这次访谈记录与仍需进一步观察；这不是全文修改的授权。他没有接受人人都能突破，提出几位学习者怎样调整练习供讨论，仍需看到标题与正文合在一起的版本。苏敏原拟星期四晚八点发稿，与陈老师六点到八点的审阅时段不合适。她提出提前到六点发送，须先核对排版进度，尚未落实。除非能够按时收到完整试改稿，否则审阅条件不具备；即使收到，也需要陈老师明确确认，不能把没有回复写成同意。若提前发送做不到，苏敏建议讨论延后刊期，决定仍属编辑组，不能记成自动延期。退一步说，字数达标，意义仍须核对，不能删掉限制后替所有学习者作保证。下一步请苏敏核对排版及标题意见，再更新可行安排；请双方纠正这份记录。定稿、六百字目标与星期六刊出都不能写成已经完成。",
      rubric: [
        [
          "Bốn việc được tách và gắn với đúng người đề nghị hoặc quyết định.",
          "Separate four matters and attribute proposals and decisions correctly.",
          "分开四项事项，正确注明建议及决定主体。",
        ],
        [
          "Giữ hạn nhận bản, khoảng xem và việc dàn trang chưa rõ; nhận bản khác xác nhận.",
          "Retain delivery/review windows and pending layout checks; receipt differs from approval.",
          "保留送稿与审阅时段及排版待核对，收到不等于确认。",
        ],
        [
          "Giữ phạm vi thử bỏ và ý dè dặt, không ghi im lặng thành đồng ý hoặc tự hoãn.",
          "Retain trial-edit scope and qualifications without consent by silence or automatic delay.",
          "保留试删范围与限定，不写沉默同意或自动延期。",
        ],
        [
          "Bước kế tiếp sửa được, giả thiết số chữ và kết quả xuất bản chưa hoàn tất.",
          "Provide correctable next checks and keep length/publication outcomes uncompleted.",
          "提出可纠正的下一步，保留字数假设与出版未完成。",
        ],
      ],
    },
    speaking: {
      prompt: [
        "Chuẩn bị 280–600 chữ Hán rồi điều phối cuộc nói tiếp giữa hai bên: thuật lại phạm vi mỗi lời đáp, hỏi một điều chưa rõ và đề nghị trình tự kiểm tra. Nhượng nhu cầu ngắn gọn nhưng giữ nghĩa và xác nhận riêng. Không nói thay nhóm biên tập hoặc coi hạn chót là sự đồng ý.",
        "Prepare 280–600 Han characters and facilitate a follow-up: restate each response's scope, ask one unresolved question and propose ordered checks. Acknowledge brevity while retaining meaning and explicit confirmation. Speak for neither the team nor silence at a deadline.",
        "准备280—600个汉字并主持后续沟通：复述双方回应的范围，询问一项未知，再建议核对顺序。承认简短的需求而保留意义及明确确认，不代编辑组决定，不把期限当同意。",
      ],
      model:
        "我先复述目前的边界，请两位纠正。苏敏希望删节到六百字，陈老师同意先试删重复部分，但要求留下访谈依据与进一步观察的限定；双方还没有确认最终稿。标题也未定，人人都能突破没有被接受，另一个建议要与正文一起查看。关于时间，原拟晚八点发送正处审阅时段结束点，提前到六点须问排版同事。我想先请苏敏说明，这个提前安排是否来得及？若不能落实，可以把延期作为待讨论方案交给编辑组，而不是当场宣布自动改期。除非完整稿能按时送到，否则陈老师没有合适的审阅条件；即便送到，也请明确回复，不能用沉默代替确认。退一步说，字数达标，意义仍须核对，折中也不应删除保留意见。接下来先核对送稿，再核对标题与正文，更新记录并请双方确认各自能够决定的部分。我们可以继续协调，但不要把还没完成的步骤写成定案。",
      rubric: [
        [
          "Bắt đầu bằng thuật lại có thể sửa, ghi đúng phạm vi hai bên.",
          "Begin with correctable restatement and attribute each side's scope.",
          "以可纠正的复述开场，注明双方范围。",
        ],
        [
          "Hỏi tính khả thi gửi sớm và giữ quyền quyết định của nhóm.",
          "Ask about feasible early delivery and retain the team's decision authority.",
          "询问提前发送的可行性，保留编辑组权限。",
        ],
        [
          "Đọc rõ 删节, 折中 và điều kiện; ngắt giữa nhượng bộ và phần giữ.",
          "Pronounce 删节, 折中 and conditions clearly; pause between concession and retained position.",
          "读清删节、折中及条件，在让步与保留之间停顿。",
        ],
        [
          "Không coi thời hạn, nhận bản hay im lặng là đồng ý; giữ mục tiêu và kết quả khác nhau.",
          "Do not equate deadlines, receipt or silence with consent; distinguish targets from results.",
          "不把期限、收到或沉默当同意，区分目标与结果。",
        ],
      ],
    },
    review: [
      [
        "Không nhìn bài, lập bốn dòng về thử sửa, tiêu đề, gửi bản và kỳ đăng: ai nêu, ai có quyền, còn gì cần kiểm tra. Nói một điều kiện cần mà chưa đủ.",
        "Without the text, list trial edits, headline, delivery and publication: proposer, authority and pending check. State a necessary but insufficient condition.",
        "不看材料，为试改、标题、送稿和刊期各写提出者、权限与待核对项，说出一项必要但不充分的条件。",
      ],
      [
        "Chọn một ghi chép trao đổi khác; đánh dấu đề nghị, đồng ý phần nào và xác nhận. Viết lời hỏi lại lịch sự khi thiếu căn cứ, đừng dùng suôn sẻ thay sự thật.",
        "Choose another conversation record and label proposals, partial agreement and confirmation. Write a polite clarification where evidence is missing; fluency cannot replace facts.",
        "另选一份沟通记录，标出建议、部分同意与确认；证据不足时写礼貌澄清，不以流畅代替事实。",
      ],
    ],
  },
  {
    title: [
      "Bình sách: tiêu chí, lời trích và phạm vi đánh giá",
      "Book reviewing: criteria, quotations and evaluative scope",
      "书评：标准、引语与评价范围",
    ],
    paragraphs: [
      [
        "来源甲是虚构访谈集《街角的声音》的前言和两段正文摘录。作者在二〇一九至二〇二一年访问一个街区的十位居民，再选取材料编成十篇。前言说明，这不是全城意见调查，目的是让读者听见不同的人怎样描述同一条路，而不是从十个人推算每一类居民的共同态度。",
        "Nguồn A là lời tựa và hai trích đoạn của tuyển tập phỏng vấn giả định Tiếng nói góc phố. Tác giả gặp mười cư dân một khu phố từ năm 2019 đến 2021 rồi chọn tư liệu thành mười bài. Lời tựa nói đây không phải khảo sát ý kiến toàn thành phố; mục đích là để người đọc nghe những người khác nhau mô tả cùng một con đường, không suy thái độ chung của từng nhóm cư dân từ mười người.",
        "Source A contains the preface and two extracts of the fictional interview collection Voices at the Street Corner. The author interviewed ten residents in one neighborhood between 2019 and 2021 and selected material for ten pieces. The preface says this is not a citywide opinion survey: it lets readers hear different people describing one road, rather than extrapolating every resident group's attitudes from ten speakers.",
      ],
      [
        "作者保留部分停顿、重复和个人称谓，同时删去与主题无关的闲谈，并在篇末交代访问时间与删节方式。她认为这些处理有助于阅读，却承认选材会改变读者看到的比例。没有收入书中的话仍属于原访问材料，不能因为未刊出就当作受访者没有说过。",
        "Tác giả giữ một phần ngắt, lặp và cách gọi riêng, đồng thời bỏ trò chuyện ngoài chủ đề, ghi thời gian phỏng vấn và cách lược ở cuối bài. Cô nghĩ xử lý này giúp đọc, nhưng thừa nhận chọn tư liệu thay đổi tỷ lệ người đọc thấy. Lời không đưa vào sách vẫn thuộc tư liệu gốc; không được vì chưa in mà coi người được phỏng vấn chưa từng nói.",
        "The author retains some pauses, repetition and personal expressions, removes off-topic conversation, and explains interview dates and abridgment at each piece's end. She believes these choices aid reading but acknowledges that selection changes the proportions readers see. Omitted speech remains part of the original interviews; absence from print does not mean an interviewee never said it.",
      ],
      [
        "第二篇中，周先生说：过去走这条路，后来还是走，只是慢一点。前面的问句是询问步行习惯怎样变化，后面他提到路边多了几张长椅，可以走一段便坐坐。这里的慢一点关联个人的步行方式，不能不看问答就改成整座城市发展的速度变慢。",
        "Trong bài thứ hai, ông Chu nói: trước đi đường này, về sau vẫn đi, chỉ chậm một chút. Câu hỏi trước hỏi thói quen đi bộ đổi thế nào; sau đó ông nhắc ven đường thêm vài ghế dài, có thể đi một đoạn rồi ngồi. Chậm một chút ở đây gắn cách đi bộ của cá nhân, không thể bỏ ngữ cảnh hỏi đáp mà sửa thành tốc độ phát triển toàn thành phố giảm.",
        "In the second piece, Mr Zhou says he used to take this road and still does, only a little more slowly. The preceding question asks how his walking habits changed; afterward he mentions new benches where he can sit after walking a stretch. A little more slowly concerns personal walking, not a claim that the whole city's development has slowed.",
      ],
      [
        "第七篇中，林女士说：我说安静，不是没声音，是我能分清是谁在说。前后谈到街上熟悉的招呼与新来的店主。她对安静有自己的解释，这段话适合讨论熟悉感，却不是测量声音强弱的报告。若书评把它引成居民一致认为街道没有噪声，就既删了定义，也扩大了人数范围。",
        "Trong bài thứ bảy, bà Lâm nói: tôi nói yên tĩnh không phải không có tiếng, mà là tôi phân biệt được ai đang nói. Ngữ cảnh bàn về lời chào quen trên phố và chủ tiệm mới. Bà giải thích yên tĩnh theo cách riêng; đoạn thích hợp bàn cảm giác quen thuộc, không phải báo cáo đo độ mạnh âm thanh. Nếu bài bình trích thành cư dân nhất trí phố không ồn thì vừa xóa định nghĩa vừa mở rộng số người.",
        "In the seventh piece, Ms Lin says that by quiet she means not an absence of sound, but being able to tell who is speaking. Surrounding discussion concerns familiar greetings and a new shopkeeper. Her personal definition supports discussing familiarity, not measured sound levels. A review claiming residents unanimously find the street free of noise would delete her definition and expand the group.",
      ],
      [
        "来源乙是何青的书评草稿。他先肯定篇末说明让读者看到选材过程，也称第二篇的重复保留了日常语感。这些评价指向具体做法，有可以查对的位置。随后他却说，所有十篇都完整保留原话，书中从未删节；这一断语与前言的处理说明并不相符，两个摘录也不足以证明全部篇章。",
        "Nguồn B là nháp bài bình sách của Hà Thanh. Trước hết anh khen chú giải cuối bài cho thấy cách chọn tư liệu, và câu lặp ở bài hai giữ cảm giác lời thường ngày. Đánh giá này chỉ thao tác cụ thể, có chỗ đối chiếu. Sau đó anh lại nói cả mười bài đều giữ nguyên đủ lời gốc, sách chưa hề lược; khẳng định ấy không hợp lời tựa, hai trích đoạn cũng không chứng minh toàn bộ bài.",
        "Source B is He Qing's draft review. He praises endnotes for making selection visible and repetition in the second piece for retaining an everyday speech quality. These evaluations concern identifiable choices. He then declares that all ten pieces preserve every original word without abridgment. That assertion conflicts with the preface, and two extracts cannot establish the treatment of every piece.",
      ],
      [
        "书评还提出，访谈人数少，所以本书对理解生活经验没有价值；然而，它又把十位受访者称作全城居民的代表。两种判断用了不同范围的标准，却没有说明转换理由。就全城比例而言，这些材料不能独自给出答案；就个体如何赋予街道意义而言，具体问答仍可成为阅读与讨论的依据。",
        "Bài bình còn nói ít người nên sách vô giá trị để hiểu trải nghiệm sống, nhưng lại gọi mười người đại diện toàn thành phố. Hai nhận xét dùng chuẩn có phạm vi khác mà không giải thích chuyển đổi. Xét tỷ lệ toàn thành phố, tư liệu không thể tự cho đáp án; xét cá nhân gán ý nghĩa cho đường phố ra sao, hỏi đáp cụ thể vẫn là căn cứ đọc và bàn.",
        "The review also says few interviewees make the book worthless for understanding lived experience, yet calls those ten representatives of the whole city. It switches between standards with different scopes without explanation. Regarding citywide proportions, these materials cannot independently answer the question. Regarding how individuals give a street meaning, particular exchanges still offer grounds for reading and discussion.",
      ],
      [
        "何青担心注释太多会打断阅读，建议把说明移到附录。这个建议可以讨论，不必因为其他判断有错就一并拒绝。作者的目的固然重要，却不能替代读者对呈现效果的检验；反过来，读者觉得顺畅，也不能证明省去上下文后意思没有变化。书评须把事实核对、效果评价和修改建议分开。",
        "Hà Thanh lo chú giải nhiều ngắt việc đọc, đề nghị chuyển sang phụ lục. Đề nghị có thể bàn, không cần vì nhận xét khác sai mà bác cả. Mục đích tác giả tuy quan trọng nhưng không thay kiểm tra hiệu quả trình bày từ phía người đọc; ngược lại thấy suôn sẻ cũng không chứng minh bỏ ngữ cảnh mà nghĩa không đổi. Bài bình cần tách kiểm tra sự thật, đánh giá hiệu quả và đề nghị sửa.",
        "He worries that many notes interrupt reading and proposes moving explanations to an appendix. This is discussable rather than automatically rejected because other judgments are wrong. Authorial purpose matters but cannot replace examining effects on readers; conversely, perceived fluency cannot prove unchanged meaning after context is removed. A review needs to separate factual checking, evaluation of effects and revision proposals.",
      ],
      [
        "若要改写这篇书评，应先准确描述选材与删节，再用具体段落评价优点及代价。可以询问读者能否找出说话者和问句，比较注释位置是否便于回看。这样的检验还没有进行，不能写成读者普遍满意。评价标准要贴合所问的问题，也要允许指出作品在自己目标之内仍有不足。",
        "Muốn viết lại bài bình, trước hết phải mô tả đúng chọn và lược, rồi dùng đoạn cụ thể đánh giá lợi và giá phải trả. Có thể hỏi người đọc tìm được người nói và câu hỏi không, so vị trí chú giải có dễ xem lại không. Chưa làm kiểm tra nên không thể ghi người đọc nói chung hài lòng. Tiêu chí phải hợp câu hỏi đang xét, đồng thời vẫn cho phép chỉ hạn chế ngay trong mục tiêu riêng của sách.",
        "A revised review should first describe selection and abridgment accurately, then evaluate gains and costs through particular passages. Readers could be asked to identify speakers and questions and compare how easily they revisit differently placed notes. Such testing has not occurred and is not widespread satisfaction. Criteria should suit the question while still allowing criticism of shortcomings within the book's own aims.",
      ],
      [
        "好的书评不必在全盘称赞与全盘否定之间选一边。它既能承认声音的差异和日常表达的力量，也能审视材料怎样被整理、引语如何保持归属。意见可以鲜明，但从段落走向全书、从个体走向群体的每一步，都需要说明依据和限度，不能靠评价语气代替论证。",
        "Bài bình tốt không bắt buộc chọn khen hết hay phủ định hết. Nó có thể nhận sự khác nhau của tiếng nói, sức biểu đạt đời thường, đồng thời xem xét cách tổ chức tư liệu và giữ nguồn lời trích. Ý kiến có thể rõ, nhưng mỗi bước từ đoạn tới cả sách, cá nhân tới nhóm đều cần nói căn cứ và giới hạn, không lấy giọng đánh giá thay lập luận.",
        "A good review need not choose wholesale praise or rejection. It can acknowledge varied voices and the power of everyday expression while examining how materials are organized and quotations attributed. Opinions may be clear, but each move from passage to whole book or individual to group needs grounds and limits. An evaluative tone cannot substitute for an argument.",
      ],
    ],
    explanation: [
      "Đọc lời tựa và trích đoạn để bình sách theo câu hỏi cụ thể, giữ lời trích trong ngữ cảnh và nguồn người nói. Dùng 就…而言 xác định phương diện, 固然…却… nhận một điểm nhưng giữ phê bình khác. Kiểm tra sự thật, giá trị trình bày và đề nghị sửa cần có căn cứ riêng.",
      "Read a preface and extracts to evaluate a book against a specific question, keeping quotations in context and attributed. Use 就…而言 to specify a dimension and 固然…却… to acknowledge one point while retaining another criticism. Factual checking, presentation value and revision proposals need separate grounds.",
      "结合前言与摘录，按具体问题评价作品，保留引语的上下文与说话者。用“就……而言”限定方面，以“固然……却……”承认一点并保留另一判断。事实核对、呈现价值与修改建议须分别给出依据。",
    ],
    objectives: [
      [
        "Chọn tiêu chí theo mục đích và phạm vi, không vì ít người mà bác mọi giá trị hay suy toàn thành phố.",
        "Select criteria by purpose and scope without dismissing every value or generalizing to a city from few interviewees.",
        "按目的与范围选择标准，不因人数少否定全部价值或推广到全城。",
      ],
      [
        "Đối chiếu lời trích cùng câu hỏi trước và diễn giải riêng của người nói.",
        "Check quotations against preceding questions and speakers' own definitions.",
        "把引语与前面的问句、说话者自己的定义对照。",
      ],
      [
        "Viết bài bình cân nhắc lợi và giá, nói ý kiến có căn cứ rồi mời kiểm tra trình bày.",
        "Write a review weighing benefits and costs, then present grounded opinions and invite presentation checks.",
        "写权衡优点与代价的书评，再陈述有据意见并邀请检验呈现。",
      ],
    ],
    points: [
      {
        title: [
          "Giới hạn phương diện bằng 就…而言",
          "Specifying a dimension with 就…而言",
          "用“就……而言”限定方面",
        ],
        explanation: [
          "就…而言 nêu phương diện dùng để xét lời đánh giá. Xét tỷ lệ toàn thành phố khác xét cách một cá nhân hiểu con đường; giới hạn của câu hỏi trước không tự xóa giá trị cho câu hỏi sau. Cần giữ bằng chứng đúng phương diện và không dùng một tiêu chí để đánh giá mọi tác dụng.",
          "就…而言 specifies the dimension of an evaluation. Citywide proportions differ from one person's understanding of a road; limits for the first question do not erase value for the second. Match evidence to the dimension rather than applying one criterion to every possible use.",
          "“就……而言”指定评价的方面。全城比例不同于个体如何理解道路，前一问题的限度不自行取消后一问题的价值。须按所问方面核对依据，不能用一个标准评价所有用途。",
        ],
        examples: [
          [
            "就全城比例而言，十次访问不足以定论。",
            "Jiù quánchéng bǐlì éryán, shí cì fǎngwèn bù zú yǐ dìnglùn.",
            "Xét tỷ lệ toàn thành phố, mười lần phỏng vấn chưa đủ chốt kết luận.",
            "Regarding citywide proportions, ten interviews are insufficient for a firm conclusion.",
          ],
          [
            "就个人经验而言，问答提供了具体线索。",
            "Jiù gèrén jīngyàn éryán, wèndá tígōng le jùtǐ xiànsuǒ.",
            "Xét trải nghiệm cá nhân, hỏi đáp cho dấu hiệu cụ thể.",
            "Regarding individual experience, the exchanges supply specific clues.",
          ],
        ],
      },
      {
        title: [
          "Nhận một điểm bằng 固然…却…",
          "Acknowledging one point with 固然…却…",
          "用“固然……却……”承认并保留",
        ],
        explanation: [
          "固然…却… nhận một điểm rồi đưa điều cần đặt cạnh nó hoặc giới hạn kết luận. Mục đích tác giả có giá trị nhưng hiệu quả với người đọc còn phải kiểm tra; lời nhận không phải miễn mọi phê bình. Vế sau cần có căn cứ riêng, không dùng chuyển ý để biến nhận xét chủ quan thành kết quả thử đọc.",
          "固然…却… acknowledges a point before setting another consideration or limit beside it. Authorial purpose matters, while effects on readers still need checking; acknowledgment is not exemption from criticism. Ground the second clause independently rather than turning a personal judgment into a reading-trial result.",
          "“固然……却……”先承认一点，再提出须并置的考虑或结论限度。作者目的有价值，读者效果却仍待检验，承认不是免于所有批评。后句须有独立依据，不能借转折把主观看法写成试读结果。",
        ],
        examples: [
          [
            "作者目的固然重要，却不能替代效果检验。",
            "Zuòzhě mùdì gùrán zhòngyào, què bù néng tìdài xiàoguǒ jiǎnyàn.",
            "Mục đích tác giả tuy quan trọng nhưng không thay kiểm tra hiệu quả.",
            "Authorial purpose matters, but cannot replace testing effects.",
          ],
          [
            "文字固然顺畅，却仍须保留引语归属。",
            "Wénzì gùrán shùnchàng, què réng xū bǎoliú yǐnyǔ guīshǔ.",
            "Lời văn tuy suôn sẻ nhưng vẫn phải giữ nguồn lời trích.",
            "The prose may flow well, but quotations still need attribution.",
          ],
        ],
      },
    ],
    vocabulary: [
      [
        "前言",
        "qiányán",
        "lời giới thiệu đầu sách",
        "preface",
        "书前介绍目的与背景的文字",
      ],
      ["摘录", "zhāilù", "trích đoạn", "extract", "选取的部分原文"],
      ["选材", "xuǎncái", "chọn tư liệu", "select material", "选择使用的材料"],
      [
        "删节",
        "shānjié",
        "lược văn bản",
        "abridgment",
        "删去部分文字使篇幅缩短",
      ],
      ["称谓", "chēngwèi", "cách gọi", "designation", "对人或事物的称呼"],
      [
        "语感",
        "yǔgǎn",
        "cảm giác về cách dùng lời",
        "feel for language",
        "对语言表达的感受",
      ],
      ["引语", "yǐnyǔ", "lời được dẫn lại", "quotation", "引用的原话"],
      [
        "归属",
        "guīshǔ",
        "nguồn lời thuộc về ai",
        "attribution",
        "属于哪一主体或来源",
      ],
      [
        "赋予",
        "fùyǔ",
        "đem lại hoặc gán ý nghĩa",
        "give or attribute",
        "给予某种意义或性质",
      ],
      ["审视", "shěnshì", "xem xét kỹ", "examine closely", "仔细察看与考虑"],
      [
        "断语",
        "duànyǔ",
        "lời khẳng định có tính chốt",
        "categorical assertion",
        "作确定判断的话",
      ],
      [
        "论证",
        "lùnzhèng",
        "lập luận bằng căn cứ",
        "argument with grounds",
        "以理由和证据说明判断",
      ],
      [
        "论断",
        "lùnduàn",
        "nhận định hay kết luận",
        "judgment or conclusion",
        "经过思考作出的判断",
      ],
      ["附录", "fùlù", "phụ lục", "appendix", "正文后补充的材料"],
      [
        "标准",
        "biāozhǔn",
        "tiêu chí đánh giá",
        "criterion",
        "评价所依照的尺度",
      ],
      [
        "一并",
        "yībìng",
        "gộp cùng một lần",
        "together in one action",
        "一起处理",
      ],
    ],
    questions: [
      [
        "前言对本书目的的说明是什么？",
        [
          "呈现个体怎样描述道路，并非全城意见调查",
          "统计全城每类居民意见的完整比例",
          "证明所有人走路变慢所以城市停滞",
        ],
        0,
        "前言限定街区十位受访者，目的在不同经验表达，不能替全城群体作统计结论。",
      ],
      [
        "第二篇慢一点的上下文主要谈什么？",
        [
          "城市发展速度与全部居民意见",
          "个人步行习惯及路边长椅",
          "作者删节全部原话后的满意度",
        ],
        1,
        "前问步行习惯，后谈长椅；不应脱离问答改成整座城市发展速度。",
      ],
      [
        "第七篇安静的解释最接近哪项？",
        [
          "测量证实街上完全没有声音",
          "全城居民一致赞同没有噪声",
          "说话者能分清熟悉与不同的声音",
        ],
        2,
        "林女士明确说不是没声音，而是能分清是谁在说；这是个人解释。",
      ],
      [
        "所有篇章完整保留原话的断语为什么有问题？",
        [
          "与前言的删节说明冲突，两个摘录也不证明全书",
          "作者说从来没有访问任何居民",
          "书中任何重复都必须视为未经采访",
        ],
        0,
        "前言明确删去部分闲谈，摘录的重复只能支持局部评价。",
      ],
      [
        "怎样回应把说明移到附录的建议较合适？",
        [
          "其他判断有错，所以这个建议必定不能讨论",
          "作为呈现方案讨论，并检查回看及理解效果",
          "直接宣布所有读者已满意附录版本",
        ],
        1,
        "可保留合理担忧，方案效果要另做检查，不是因其他错误全盘拒绝或假定成功。",
      ],
      [
        "固然重要，却不能替代效果检验承认并保留什么？",
        [
          "作者目的可以免除所有事实核对",
          "顺畅必然意味着引语没有变义",
          "承认作者目的，仍需检验读者效果",
        ],
        2,
        "承认一方面不取消另一检查；未进行的读者检验也不能写成已完成结果。",
      ],
    ],
    typing: [
      "按词块重组，以“就”开头：问答提供线索／而言／个人经验／就。",
      "就个人经验而言，问答提供线索。",
      "就…而言先限定评价方面；个体线索不自动等于全城比例。",
    ],
    pronunciation: [
      [
        "引语",
        "yǐnyǔ",
        "引语 ghi thanh từ điển là yǐnyǔ. Khi nói liền hai thanh ba, chữ trước thường nghe gần thanh hai, yínyǔ; nếu ngắt giữa chữ thì không áp máy móc. Luyện cả cụm nguồn lời trích rồi câu dài, giữ rõ ai là người nói.",
        "引语 is written with dictionary tones yǐnyǔ. In connected third-tone pairs the first commonly sounds near a second tone, yínyǔ; do not apply this mechanically across a pause. Practice attribution phrases before full sentences, keeping the speaker clear.",
        "引语标词典调为yǐnyǔ，三声相连时前字通常接近二声，连读近yínyǔ；停顿处不机械套用。先练引语归属短语再读长句，清楚交代说话者。",
      ],
      [
        "论证；论断",
        "lùnzhèng; lùnduàn",
        "论证 là lùnzhèng, 论断 là lùnduàn; phân biệt phần âm zh và d, không nuốt âm khi đọc nhận xét dài. Dừng giữa lời nhận một ưu điểm và giới hạn đi sau. Giọng quả quyết không làm một kết luận có thêm bằng chứng.",
        "论证 is lùnzhèng and 论断 lùnduàn; distinguish zh from d rather than swallowing consonants in a long evaluation. Pause between an acknowledged benefit and the following limit. A firm voice does not add evidence to a conclusion.",
        "论证读lùnzhèng，论断读lùnduàn，区分zh与d，长句不吞音。在承认优点与后面的限度间停顿；语气肯定不等于结论多了证据。",
      ],
    ],
    writing: {
      prompt: [
        "Viết 280–600 chữ Hán thay bài bình B: giới thiệu phạm vi và mục đích, dẫn hai trích đoạn đúng ngữ cảnh, nhận một ưu điểm và sửa khái quát quá mức. Đề nghị kiểm tra vị trí chú giải mà không giả kết quả hay đọc đủ toàn sách.",
        "Write 280–600 Han characters replacing Review B: introduce scope and purpose, contextualize both quotations, acknowledge one benefit and repair overgeneralization. Propose checking note placement without inventing results or claiming to have read the whole book.",
        "用280—600个汉字替换来源乙：介绍范围和目的，结合上下文引用两段，承认一项优点并修正过度推广。建议检验注释位置，不补造结果或假装读完全部篇章。",
      ],
      model:
        "《街角的声音》整理一个街区十位居民的访问，旨在呈现不同经验，不是全城意见调查。就全城比例而言，材料不足以定论；就个人经验而言，具体问答仍有价值。第二篇的慢一点联系步行习惯和长椅，不能改成城市发展放慢。第七篇把安静解释为能分清是谁在说，也不等于街道没有声音。何青肯定篇末说明及日常语感，有可查对的依据；但全书从未删节与前言不符，两个摘录更不能证明全部篇章完整保留原话。把人数少说成毫无价值，再称十人代表全城，也混用了标准。作者目的固然重要，却不能替代效果检验；移注释到附录的建议仍可讨论。我建议比较读者能否找出说话者、问句与删节说明，以及是否方便回看，再决定注释位置。这个检验尚未进行，不能宣称普遍满意。书评可以有鲜明意见，但须区分事实、评价和建议，不用赞语或责语替代引语归属与论证。",
      rubric: [
        [
          "Gắn tiêu chí với câu hỏi, giữ mười người một khu phố khác cả thành phố.",
          "Tie criteria to the question and distinguish ten neighborhood residents from the city.",
          "标准贴合问题，区分街区十人与全城。",
        ],
        [
          "Dẫn chậm đi bộ và định nghĩa yên tĩnh đúng ngữ cảnh, không biến thành đo chung.",
          "Contextualize slower walking and quiet's definition without population measurement claims.",
          "结合语境解释步行与安静，不改成群体测量。",
        ],
        [
          "Nhận giá trị chú giải và lời thường ngày, sửa không hề lược hoặc đại diện toàn thành phố.",
          "Retain notes and everyday speech benefits while repairing no-abridgment or citywide representation.",
          "保留说明与日常表达优点，修正从未删节或代表全城。",
        ],
        [
          "Tách sự thật, đánh giá, đề nghị; kiểm tra người đọc chưa làm và không giả đã đọc toàn sách.",
          "Separate facts, evaluation and proposals; no invented trial or whole-book reading.",
          "区分事实、评价与建议，不编造试读或全书阅读。",
        ],
      ],
    },
    speaking: {
      prompt: [
        "Chuẩn bị 280–600 chữ Hán rồi giới thiệu cách đánh giá sách ở nhóm đọc. Đối chiếu hai tiêu chí và hai lời trích, giữ một góp ý hợp lý của bài bình. Mời người nghe kiểm tra ngữ cảnh và cách đặt chú giải, không ép khen hay phủ định toàn bộ.",
        "Prepare 280–600 Han characters and introduce criteria at a reading group. Contrast two criteria and two quotations, retaining one reasonable review suggestion. Invite context and note-placement checks without demanding wholesale praise or rejection.",
        "准备280—600个汉字并向读书组介绍评价方法。比较两个标准和两处引语，保留书评一项合理建议，邀请核对语境与注释位置，不要求全盘称赞或否定。",
      ],
      model:
        "今天我们先问，这本书要回答什么问题？前言说作者访问街区十位居民，希望呈现不同的人如何描述道路，不是调查全城意见。就比例而言，它不能独自给出全城答案；就经验而言，问答仍提供线索。请把第二篇慢一点与前面的步行问题、后面的长椅一起看，再把第七篇安静与说话者自己的定义一起读。两处都不能删掉上下文后变成全体居民的结论。何青看到篇末说明和重复的日常语感，这些优点可以保留；但从未删节违反前言，两个摘录也不足以评价全部十篇。作者目的固然重要，却仍要检验呈现效果，因此移注释到附录不是不能讨论的建议。请大家说说，哪一种位置更方便找到说话者和原来的问句，并说明依据。如果还没比较，就把它写成待检验，而不是普遍满意。我们可以批评作品，也可以承认价值；引语归属与论证需要核对，鲜明的语气不能代替这一步。",
      rubric: [
        [
          "Giới thiệu đúng phạm vi và hai phương diện đánh giá.",
          "Introduce scope and two evaluative dimensions accurately.",
          "准确介绍范围与两个评价方面。",
        ],
        [
          "Đặt hai trích đoạn cạnh ngữ cảnh và nguồn người nói.",
          "Pair both quotations with context and speakers.",
          "把两处引语与上下文及说话者配对。",
        ],
        [
          "Nói rõ nhượng một ưu điểm khác đồng ý mọi kết luận; đọc rõ 引语 và 论证.",
          "Distinguish acknowledging a benefit from accepting all conclusions; pronounce 引语 and 论证.",
          "说明承认优点不等于接受全部结论，读清引语与论证。",
        ],
        [
          "Mời thảo luận có căn cứ, giữ kiểm tra chưa làm và lựa chọn chưa chốt.",
          "Invite grounded discussion, retaining unperformed checks and undecided choices.",
          "邀请有据讨论，保留检验未做与选择未定。",
        ],
      ],
    },
    review: [
      [
        "Không nhìn bài, nêu hai câu hỏi đánh giá khác nhau và một điều tư liệu có thể hoặc chưa thể trả lời cho mỗi câu. Thuật lại định nghĩa yên tĩnh của bà Lâm.",
        "Without the text, state two evaluative questions and what the materials can or cannot answer for each. Recall Lin's definition of quiet.",
        "不看材料，列两个评价问题及资料对每个能或不能回答的内容，复述林女士对安静的定义。",
      ],
      [
        "Tìm một lời bình khác, tách mô tả sự thật, đánh giá và đề nghị. Lần về nguồn một lời trích và sửa một khái quát nếu ngữ cảnh chưa hỗ trợ.",
        "Take another review and separate factual description, evaluation and proposals. Trace one quotation to its source and repair a generalization lacking context.",
        "另选一则评论，分开事实描述、评价与建议，追溯一处引语，修正上下文未支持的推广。",
      ],
    ],
  },
  {
    title: [
      "Tổng hợp cuối khóa: cùng một câu trong nhiều ngữ cảnh",
      "Capstone synthesis: one sentence across contexts",
      "综合练习：同一句话的不同语境",
    ],
    paragraphs: [
      [
        "来源甲是虚构展览《一句话的不同声音》的准备材料，含两段新写的对话和一次文字试读记录。策展组想让初学者比较你可真会选时候在不同情境中的意味，再给进阶读者讨论依据。对话不是居民访谈原录，也不代表某地区人人都这样表达；展览尚未开放。",
        "Nguồn A là tư liệu chuẩn bị triển lãm giả định Những tiếng nói khác nhau của một câu, gồm hai đoạn hội thoại mới viết và ghi chép một lần thử đọc chữ. Nhóm phụ trách muốn người mới so ý của câu bạn thật biết chọn lúc trong các tình huống, rồi để người đọc nâng cao bàn căn cứ. Hội thoại không phải ghi âm phỏng vấn cư dân, cũng không đại diện cách nói của mọi người một vùng; triển lãm chưa mở.",
        "Source A is preparation material for the fictional exhibition One Sentence, Different Voices, containing two newly written dialogues and a text-reading trial record. The team wants beginners to compare the meaning of You really know how to pick your moment in different situations, then give advanced readers room to discuss grounds. The dialogues are not resident interview recordings or universal regional speech, and the exhibition has not opened.",
      ],
      [
        "第一段写两位朋友约好在院中读书，一人刚拿来两把伞，雨便落下。另一人接过伞说，你可真会选时候，正好不用跑回屋了，接着道谢。字面上的会选时候与实际帮助相呼应，赞许读法有后一句和道谢支持。不过，材料没有交代全部语调，也没有规定每次说这句话都在称赞。",
        "Đoạn đầu kể hai người bạn hẹn đọc sách ngoài sân; một người vừa mang hai ô tới thì mưa rơi. Người kia nhận ô, nói bạn thật biết chọn lúc, vừa hay khỏi chạy vào nhà, rồi cảm ơn. Biết chọn lúc theo nghĩa chữ ứng với sự giúp đỡ thật; câu sau và lời cảm ơn hỗ trợ cách hiểu khen. Tuy vậy tư liệu không ghi toàn bộ ngữ điệu, cũng không quy định lần nào nói câu này đều là khen.",
        "In the first dialogue, two friends plan to read in a courtyard. One has just brought two umbrellas when rain begins. The other takes one, says the sentence, adds that they need not run indoors, and thanks the friend. Its literal praise fits the help, supported by the following line and thanks. The material supplies no complete intonation and does not make every use praise.",
      ],
      [
        "第二段写资料室五点关门，当天登记已在四点五十分结束。一位熟人四点五十九分来问能否登记借走一箱材料。值班者说，你可真会选时候，今天的登记已经结束了。选时的赞语与迟来的要求形成落差，可能带责怪或无奈；关系中的玩笑也未被排除。后句支持理解迟到造成问题，却不证明对方永远不受欢迎。",
        "Đoạn hai kể phòng tư liệu đóng lúc 17 giờ, đăng ký ngày đó đã kết thúc lúc 16 giờ 50. Một người quen đến 16 giờ 59 hỏi có thể đăng ký mượn một thùng tư liệu không. Người trực nói bạn thật biết chọn lúc, đăng ký hôm nay đã xong rồi. Lời khen chọn lúc lệch với yêu cầu đến muộn, có thể mang trách hoặc bất lực; đùa trong quan hệ quen cũng chưa bị loại. Câu sau cho thấy đến muộn gây vấn đề, không chứng minh người đó mãi không được chào đón.",
        "In the second, the materials room closes at five and that day's registration ended at 4:50. An acquaintance arrives at 4:59 asking to register a box for borrowing. The attendant says the sentence and that registration has ended. Praise for timing contrasts with the late request and may carry reproach or resignation, while familiar joking remains possible. The following line supports a timing problem, not permanent rejection of the visitor.",
      ],
      [
        "文字试读请八位自愿参加者阅读两段，目前只保留四份回应：两人提到后一句帮助判断，两人把第二段读成生气。其余四份没有保留，读者背景也未记录。没有试听或前后测，不能从这份记录算出全体理解比例、音频优势或学习进步，更不能把生气作为唯一已验证的答案。",
        "Lần thử đọc mời tám người tự nguyện đọc hai đoạn, hiện chỉ giữ bốn phản hồi: hai người nhắc câu sau giúp phán đoán, hai người đọc đoạn hai thành giận. Bốn phần kia không giữ, cũng không ghi nền tảng người đọc. Không có nghe thử hay đo trước sau; ghi chép không cho tỷ lệ hiểu toàn thể, ưu thế audio hoặc tiến bộ học, càng không xác nhận giận là đáp án duy nhất.",
        "Eight volunteers read both dialogues; only four responses remain: two mention the following line as a clue, and two read the second dialogue as anger. The other four responses and reader backgrounds are unavailable. There was no audio trial or pre/post measurement, so the record establishes neither overall comprehension, audio advantage nor learning gains. Anger is not the sole validated answer.",
      ],
      [
        "来源乙是展板与讲解方案草稿。它打算把同一句话单独放大，写上这句话总是反讽，再用一种夸张语气录音，让观众只凭升降调判断意思。草稿还称八位读者都证实声音比文字有效。方案强调醒目与互动，有吸引注意的意图，但结论和试读方法之间并不相符。",
        "Nguồn B là nháp phương án bảng trưng bày và thuyết minh. Nó định phóng to riêng câu này, ghi câu luôn mỉa mai, rồi thu một giọng cường điệu để người xem chỉ dựa lên xuống giọng đoán nghĩa. Nháp còn nói tám người đều xác nhận tiếng hiệu quả hơn chữ. Phương án nhấn nổi bật và tương tác, có ý thu hút chú ý, nhưng kết luận không hợp cách thử đọc.",
        "Source B is a draft display and guided-explanation plan. It proposes enlarging the isolated sentence, labeling it always ironic and recording one exaggerated delivery so visitors judge meaning from pitch movement alone. It also claims all eight readers proved sound more effective than text. The attention and interaction aims may be engaging, but conclusions do not match the trial's method.",
      ],
      [
        "另一位编辑建议入口保留两段简短情境和后一句，让观众先说哪处改变了理解；详细牌再解释字面称赞、语境落差与未排除的读法。若加试听，应注明角色朗读和表达尝试，而不是原说话者意图的证据。这个改版还未录音、试用或获最终确认，不能写成已解决全部理解困难。",
        "Một biên tập viên khác đề nghị lối vào giữ hai tình huống ngắn cùng câu sau, để khách nói chỗ nào đổi cách hiểu; bảng chi tiết giải thích khen theo chữ, độ lệch ngữ cảnh và cách đọc chưa loại. Nếu thêm nghe thử thì ghi đọc vai và thử thể hiện, không làm bằng chứng ý định người nói gốc. Bản sửa chưa thu âm, thử dùng hay xác nhận cuối, không thể ghi đã giải mọi khó hiểu.",
        "Another editor proposes keeping short versions of both situations and following lines at the entrance and asking what changes visitors' interpretation. A detailed panel would explain literal praise, contextual discrepancy and remaining readings. Audio, if added, should be labeled role reading and delivery experiment, not evidence of an original speaker's intention. The revision is neither recorded, trialed nor finally confirmed and solves no difficulties by demonstrated result.",
      ],
      [
        "讲解者不必先宣布正确情绪再让观众配合。他可以在第一段指出伞、后句与道谢，在第二段指出登记时间和迟来的要求，再邀请有文本依据的不同解释。说话者的关系与语调若未知，就明确保留。情境比较有助于提出问题，不能据此声称一种文化只有一种交流方式。",
        "Người thuyết minh không cần tuyên bố cảm xúc đúng trước rồi buộc khách theo. Có thể chỉ ô, câu sau và cảm ơn ở đoạn đầu; giờ đăng ký và yêu cầu muộn ở đoạn hai, rồi mời giải thích khác có căn cứ chữ. Nếu quan hệ người nói và ngữ điệu chưa rõ thì giữ rõ phần chưa biết. So tình huống giúp đặt câu hỏi, không đủ tuyên bố một nền văn hóa chỉ có một cách giao tiếp.",
        "The guide need not announce a correct emotion and demand agreement. They can point to umbrellas, the following line and thanks in the first, and registration timing and the late request in the second, then invite different text-grounded readings. Unknown relationship details and intonation should remain explicit. Context comparison helps pose questions, not establish one communication style for an entire culture.",
      ],
      [
        "综合建议应分别注明材料事实、解释与待做的工作。由已知两段对话出发，我们可以比较同句异境；由四份回应出发，可以提出检查上下文是否易找，却不能保证改版效果。尚未确认的录音与试用应另列负责人和检查问题，不以展示计划代替已经取得的学习证据。",
        "Đề xuất tổng hợp cần tách sự thật tư liệu, cách giải thích và việc chưa làm. Từ hai hội thoại đã có, có thể so cùng câu khác cảnh; từ bốn phản hồi, có thể đặt kiểm tra dễ tìm ngữ cảnh không, chưa bảo đảm hiệu quả bản sửa. Thu âm và thử dùng chưa xác nhận nên có người phụ trách, câu hỏi kiểm tra riêng, không lấy kế hoạch trưng bày thay chứng cứ học đã đạt.",
        "A synthesis should label material facts, interpretations and pending work separately. The two dialogues allow comparison of one sentence across contexts; four responses allow proposing a check of accessible context, not guaranteeing revision effects. Unconfirmed recording and trials need separate owners and checking questions. A display plan cannot stand in for evidence of achieved learning.",
      ],
      [
        "读者可以借这项练习学习怎样从一处引语走向多来源说明：先核对归属与范围，再比较哪些观察彼此支持，哪些结论仍需检验。综观材料，保留差异比把它们压成一个口号更接近当前目的。清楚讲解并非消除所有不确定，而是让听者知道依据在哪里，以及下一步可以怎样继续核对。",
        "Người đọc có thể qua bài học tập cách đi từ một lời trích tới giải thích nhiều nguồn: kiểm tra nguồn và phạm vi trước, rồi so quan sát nào hỗ trợ nhau, kết luận nào còn phải kiểm tra. Xét toàn tư liệu, giữ khác biệt gần mục đích hiện tại hơn nén thành khẩu hiệu. Giải thích rõ không có nghĩa xóa hết bất định, mà giúp người nghe biết căn cứ ở đâu và bước tiếp có thể đối chiếu thế nào.",
        "This exercise lets readers move from one quotation to a multi-source explanation: check attribution and scope, then compare mutually supporting observations and conclusions awaiting testing. Viewed together, retaining differences better suits the present aim than compressing them into one slogan. Clear guidance does not remove every uncertainty; it shows listeners where the grounds lie and how checking may continue.",
      ],
    ],
    explanation: [
      "Tổng hợp hội thoại, phản hồi thử đọc và phương án trưng bày mà giữ nguồn cùng trạng thái chứng cứ. Chuyển ý thành lời dẫn dễ theo, giải thích cùng câu khác cảnh và đề nghị kiểm tra tiếp. Dùng 由…出发 nêu điểm bắt đầu có căn cứ, 综观… tổng hợp mà không tạo đồng thuận hay kết quả chưa có.",
      "Synthesize dialogues, trial responses and display proposals while retaining provenance and evidence status. Mediate them into accessible guidance, explain one sentence across contexts and propose further checks. Use 由…出发 for a grounded starting point and 综观… for synthesis without inventing agreement or results.",
      "综合对话、试读回应与展示方案，保留来源及证据状态。转成易跟随的导览，解释同句异境并提出后续检查。用“由……出发”说明有据起点，以“综观……”作综合，不制造共识或未有结果。",
    ],
    objectives: [
      [
        "Đối chiếu hai hội thoại, câu sau và hành động để nêu cách đọc có căn cứ cùng điều chưa rõ.",
        "Compare dialogues, following lines and actions to offer grounded readings with unknowns.",
        "比较两段对话、后句与行动，提出有据读法并保留未知。",
      ],
      [
        "Tách bốn phản hồi giữ lại khỏi tám người, thử chữ khỏi nghe và đo tiến bộ.",
        "Separate four retained responses from eight participants, text trials from audio and progress measurement.",
        "区分四份保留回应与八位参加者，区分文字试读、试听及进步测量。",
      ],
      [
        "Viết đề xuất tổng hợp và hướng dẫn nói theo lớp, giữ phỏng đoán, nhiệm vụ kiểm tra và trách nhiệm riêng.",
        "Write a synthesis proposal and give layered spoken guidance, separating interpretations, checks and responsibility.",
        "写综合建议并作分层口头导览，区分解释、检查任务与责任。",
      ],
    ],
    points: [
      {
        title: [
          "Nêu điểm bắt đầu bằng 由…出发",
          "Grounding a starting point with 由…出发",
          "用“由……出发”说明起点",
        ],
        explanation: [
          "由…出发 lấy một nguồn, quan sát hoặc mục đích làm điểm bắt đầu cho suy luận. Cần nói bước tiếp được nguồn hỗ trợ tới đâu: hai hội thoại giúp so ngữ cảnh, bốn phản hồi gợi câu hỏi kiểm tra. Điểm bắt đầu không tự là bằng chứng cho mọi người hiểu hay audio tốt hơn; không đổi đề nghị thành kết quả.",
          "由…出发 takes a source, observation or purpose as a starting point for reasoning. State how far the next step is supported: two dialogues allow context comparison, four responses suggest a check. A starting point does not prove universal understanding or audio superiority; do not turn a proposal into a result.",
          "“由……出发”把来源、观察或目的作为推理起点，须交代下一步支持到哪里。两段对话支持比较语境，四份回应提示检查问题；起点不证明人人理解或声音更好，不能把建议写成结果。",
        ],
        examples: [
          [
            "由两段对话出发，我们比较同句异境。",
            "Yóu liǎng duàn duìhuà chūfā, wǒmen bǐjiào tóng jù yì jìng.",
            "Từ hai hội thoại làm điểm bắt đầu, ta so cùng câu khác cảnh.",
            "Starting from the two dialogues, we compare one sentence in different contexts.",
          ],
          [
            "由四份回应出发，可以提出核对问题。",
            "Yóu sì fèn huíyìng chūfā, kěyǐ tíchū héduì wèntí.",
            "Từ bốn phản hồi, có thể nêu câu hỏi đối chiếu.",
            "Starting from four responses, we can pose checking questions.",
          ],
        ],
      },
      {
        title: [
          "Tổng hợp có giới hạn bằng 综观…",
          "Bounded synthesis with 综观…",
          "用“综观……”作有界综合",
        ],
        explanation: [
          "综观… mời nhìn các tư liệu cùng nhau trước khi nêu nhận định tổng hợp. Không có nghĩa mọi tư liệu nói giống nhau hoặc chứng minh mọi điều. Nên chỉ rõ chỗ cùng hỗ trợ, khác nhau và còn thiếu: ở đây giữ ngữ cảnh hợp mục đích, nhưng bản sửa, thu âm và hiệu quả học chưa được kiểm tra.",
          "综观… invites consideration of materials together before a synthesis. It does not mean all sources agree or establish everything. Identify converging support, differences and gaps: here context retention fits the purpose, while revision, recording and learning effects remain untested.",
          "“综观……”先把材料放在一起考察，再提出综合判断；不表示资料全都相同或证明一切。须指出共同支持、差异与空缺：这里保留语境符合目的，改版、录音与学习效果仍待检验。",
        ],
        examples: [
          [
            "综观材料，情境不能被一句口号取代。",
            "Zōngguān cáiliào, qíngjìng bù néng bèi yí jù kǒuhào qǔdài.",
            "Xét toàn tư liệu, một khẩu hiệu không thay được tình huống.",
            "Viewed together, the materials show that a slogan cannot replace context.",
          ],
          [
            "综观两种方案，理解检查仍须另做。",
            "Zōngguān liǎng zhǒng fāng'àn, lǐjiě jiǎnchá réng xū lìng zuò.",
            "Xét hai phương án, vẫn cần làm riêng kiểm tra hiểu.",
            "Considering both plans, comprehension checks still need to be conducted separately.",
          ],
        ],
      },
    ],
    vocabulary: [
      [
        "语境",
        "yǔjìng",
        "ngữ cảnh lời nói",
        "context of an utterance",
        "话语所在的前后文与情境",
      ],
      [
        "语调",
        "yǔdiào",
        "ngữ điệu lên xuống",
        "intonation",
        "说话时声音的高低变化",
      ],
      [
        "字面",
        "zìmiàn",
        "nghĩa theo lời được viết",
        "literal wording",
        "文字表面的表达",
      ],
      [
        "反讽",
        "fǎnfěng",
        "lời có độ lệch mỉa mai với ngữ cảnh",
        "irony",
        "表达与语境形成反向意味",
      ],
      [
        "落差",
        "luòchā",
        "độ chênh giữa kỳ vọng và thực tế",
        "discrepancy",
        "预期与实际之间的差异",
      ],
      ["责怪", "zéguài", "trách móc", "reproach", "因问题而表达不满"],
      [
        "无奈",
        "wúnài",
        "bất lực hoặc đành chịu",
        "resignation or helplessness",
        "没有办法的状态或感受",
      ],
      ["排除", "páichú", "loại một khả năng", "rule out", "去掉一种可能"],
      ["夸张", "kuāzhāng", "phóng đại", "exaggeration", "超过原有程度的表现"],
      [
        "角色",
        "juésè",
        "vai trong phần đọc hay diễn",
        "role in a reading or performance",
        "表演或朗读中的身份",
      ],
      [
        "试读",
        "shìdú",
        "thử cho người đọc xem",
        "reading trial",
        "先让读者阅读以检查效果",
      ],
      [
        "归属",
        "guīshǔ",
        "nguồn thông tin thuộc về ai",
        "attribution",
        "属于哪一主体或来源",
      ],
      [
        "综观",
        "zōngguān",
        "xét tổng thể nhiều phần",
        "consider together",
        "从整体考察多个方面",
      ],
      [
        "异境",
        "yìjìng",
        "những tình huống khác nhau",
        "different contexts",
        "不同的情境",
      ],
      [
        "分层",
        "fēncéng",
        "chia lớp nội dung",
        "layer presentation",
        "按层次组织呈现",
      ],
      [
        "核对",
        "héduì",
        "đối chiếu kiểm tra",
        "check against",
        "比较并检查是否相符",
      ],
    ],
    questions: [
      [
        "第一段的赞许读法主要依据什么？",
        [
          "伞带来实际帮助，后句及道谢相呼应",
          "这句话在任何情境都只有称赞",
          "已经测量所有说话者的情绪",
        ],
        0,
        "具体帮助、后句与道谢支持这里的赞许，不等于同一句永远只有一种意味。",
      ],
      [
        "第二段能够确定的时间问题是什么？",
        [
          "熟人从此不能进入任何资料室",
          "到来时当天登记已结束，要求晚于登记时段",
          "值班者已答应延长所有未来登记",
        ],
        1,
        "登记四点五十结束，熟人四点五十九到；时间事实不等于永久拒绝或已经改安排。",
      ],
      [
        "四份保留回应可以支持哪一项？",
        [
          "全部八位都证明音频更好",
          "第二段唯一正确情绪已验证为生气",
          "部分读者提到后句，可据此提出检查问题",
        ],
        2,
        "只有四份回应、没有试听或前后测，不能推全体、音频优势或学习进步。",
      ],
      [
        "来源乙的这句话总是反讽主要有什么问题？",
        [
          "第一段的帮助与道谢支持赞许，不能一概而论",
          "两个对话都没有包含这句话",
          "只要把文字放大就一定能修正归属",
        ],
        0,
        "同句可因情境呈现不同意味；放大不能替代上下文。",
      ],
      [
        "若加入角色朗读，怎样标注更恰当？",
        [
          "作为原说话者唯一真实意图的证据",
          "表达示范，仍需结合上下文比较",
          "作为八人已完成试听的成绩记录",
        ],
        1,
        "角色朗读是新示范，不能替代原意图证据或未发生的试听结果。",
      ],
      [
        "综观材料时，哪种结论保留了状态与范围？",
        [
          "新版已经解决每位观众全部困难",
          "一种语调足以代表整种文化",
          "保留语境合当前目的，改版效果还要检查",
        ],
        2,
        "综合保留共同依据与差异，不宣称未经检验的效果或单一文化交流方式。",
      ],
    ],
    typing: [
      "按词块重组，以“综观材料”开头：解释仍须／范围／综观材料／保留。",
      "综观材料，解释仍须保留范围。",
      "综观标明合看材料，仍须保留解释范围；综合不抹掉差异或未知。",
    ],
    pronunciation: [
      [
        "角色朗读",
        "juésè lǎngdú",
        "Bài dùng 角色 là juésè theo phổ thông đại lục; từ điển Quốc ngữ cũng ghi jiǎosè. Chọn theo từ và biến thể thay vì suy từ 角 riêng. Luyện cụm rồi hai lời thoại với ngắt theo tình huống. Mẫu thể hiện không chứng minh ý định duy nhất hay giọng của cả nhóm người.",
        "The unit uses mainland 角色 as juésè; Guoyu dictionaries also record jiǎosè. Choose by word and variety rather than inferring from 角 alone. Practice the phrase and both dialogues with contextual pauses. Comparative delivery models prove neither sole intention nor an entire group's voice.",
        "本单元按大陆普通话读角色juésè，国语辞典另记jiǎosè。按词与变体选择，不从角单字推定。先练短语再按情境读两段，表达示范不证明唯一意图，也不代表整类人的声音。",
      ],
      [
        "语境；语气",
        "yǔjìng; yǔqì",
        "语境 là yǔjìng, 语气 là yǔqì; giữ rõ j và q, thanh ba trước thanh bốn không cần cố kéo thành đầy đủ đường lên xuống. Dừng sau câu được trích rồi đọc câu sau cùng tình huống; đừng chỉ dựa một đường giọng để gán cảm xúc chắc chắn.",
        "语境 is yǔjìng and 语气 yǔqì; distinguish j and q, and avoid forcing a full dipping-rising third tone before the fourth. Pause after the quotation, then read the following line in context. One pitch contour is insufficient for certain emotion attribution.",
        "语境读yǔjìng，语气读yǔqì，区分j与q，三声在四声前不必硬拉成完整降升。引语后停顿，再结合情境读后句；不凭一条声调曲线确定情绪。",
      ],
    ],
    writing: {
      prompt: [
        "Viết 280–600 chữ Hán đề xuất thay bảng B: có lời dẫn ngắn và chú giải cho người đọc nâng cao; so hai tình huống với hai dẫn chứng, sửa kết luận từ thử đọc. Đề nghị việc thu âm hoặc kiểm tra hiểu, ghi rõ người phụ trách là đề xuất, giữ trạng thái chưa thực hiện.",
        "Write 280–600 Han characters replacing Panel B with brief guidance plus an advanced note. Compare the contexts with two clues and repair trial-derived claims. Propose recording or comprehension checks with explicitly proposed responsibility, preserving unimplemented status.",
        "用280—600个汉字提出替换来源乙的方案，含简明导览与进阶说明。以两处依据比较情境，修正试读结论；建议录音或理解检查，责任分配注明是建议，保留尚未实行的状态。",
      ],
      model:
        "【入口导览】同一句你可真会选时候为什么有不同意味？先读两段情境和后一句，再指出哪处改变了理解。第一段的伞、正好不用跑回屋与道谢支持赞许；第二段登记已结束，迟来的要求与赞语形成落差，可读作责怪或无奈，仍未排除熟人间的玩笑。【进阶说明】由两段对话出发，可以比较同句异境，不能推出这句话总是反讽或一种文化只有一种说法。八位文字试读者只留下四份回应，其中两人提到后句，两人读成生气；没有试听和前后测，不能宣称声音更有效或学习进步。我建议由编辑保留对话归属及上下文，由讲解者邀请观众说明依据，再请准备组核对录音与试用安排。若加入角色朗读，应标为表达尝试，不能代替原说话者意图。综观材料，改版方向较贴合目的，但效果、录音和最终确认仍待完成。可检查观众能否找到后句、区分事实与解释，再决定如何调整，不能写成全部困难已经解决。",
      rubric: [
        [
          "Hai lớp rõ và hai tình huống có dẫn chứng riêng; giữ cách đọc khác còn khả dĩ.",
          "Provide two layers and separate clues for both contexts, retaining possible alternatives.",
          "两层清楚，两种情境各有依据，保留未排除读法。",
        ],
        [
          "Giữ tám người khác bốn phản hồi, thử chữ khác nghe hoặc đo tiến bộ.",
          "Distinguish eight readers from four responses and text trials from audio/progress tests.",
          "区分八人与四份回应，区分文字试读、试听和进步测量。",
        ],
        [
          "Phân công là đề nghị, mẫu đọc là thể hiện mới, không bịa xác nhận hoặc ý định người gốc.",
          "Label responsibilities as proposed and readings as new delivery, without invented approval or original intent.",
          "责任分配是建议，朗读是新表达，不编确认或原意图。",
        ],
        [
          "Tổng hợp giữ sự thật, cách hiểu và bước kiểm tra riêng; không tuyên bố giải hết khó khăn.",
          "Keep facts, interpretations and checks distinct without claiming all difficulties solved.",
          "综合仍区分事实、解释与检查，不宣称全部困难已解决。",
        ],
      ],
    },
    speaking: {
      prompt: [
        "Chuẩn bị 280–600 chữ Hán rồi hướng dẫn người mới xem triển lãm: so hai hội thoại, mời kiểm tra câu sau, giải thích giới hạn bốn phản hồi. Giới thiệu đọc vai như lựa chọn đang đề nghị và hỏi một câu để kiểm tra hiểu. Không ép một cảm xúc, giọng vùng hay kết quả học chắc chắn.",
        "Prepare 280–600 Han characters and guide a newcomer: compare the dialogues, invite checking following lines and explain the four-response limit. Introduce role reading as a proposed option and ask a comprehension question. Impose no emotion, regional voice or guaranteed learning outcome.",
        "准备280—600个汉字并作新观众导览：比较两段，邀请核对后句，解释四份回应的限度。把角色朗读介绍为建议选项，问一个理解检查问题，不强定情绪、地域声音或学习结果。",
      ],
      model:
        "请先看你可真会选时候后面的句子。第一段朋友带来伞，另一人说正好不用跑回屋并道谢，所以赞许读法有具体支持。第二段的熟人到来时，登记已经结束，选时的赞语与迟来的要求不一致，可能有责怪或无奈，也可能带熟人间的玩笑。请说哪一句使你改变理解，别只凭单个词或预想的语气决定。由两段对话出发，我们练习比较情境，不是宣布每个人都用同一种方式说话。试读记录有八位参加者，却只保留四份回应，没有试听或前后测；它可以提示我们检查后句是否易找，不能证明音频更好。若今后增加角色朗读，我建议听两种表达后再回到文字比较，把它们当示范而非唯一意图。综观材料，入口保留情境、详细处解释依据较贴合目的，但新版还未录音、试用或最终确认。最后请试着解释，为什么第二段造成时间问题不等于这个人永远不受欢迎？我们用回答继续澄清，不预先宣布已经读懂。",
      rubric: [
        [
          "Lời dẫn đi từ sự việc và câu sau tới cách hiểu, không áp nhãn trước.",
          "Move from events and following lines to interpretation rather than starting with imposed labels.",
          "从事件和后句走向解释，不先强贴标签。",
        ],
        [
          "Nêu rõ giới hạn phản hồi và phân biệt nghe chưa thử với chữ đã thử.",
          "State response limits and distinguish untried audio from tried text.",
          "说明回应限度，区分试听未做与文字已试。",
        ],
        [
          "Đọc rõ 角色朗读, 语境 và 语气, ngắt để giữ quy nguồn và điều kiện.",
          "Pronounce 角色朗读, 语境 and 语气 clearly, pausing to preserve attribution and conditions.",
          "读清角色朗读、语境与语气，以停顿保留归属及条件。",
        ],
        [
          "Mời đáp câu hỏi, giữ cách đọc khác và tình trạng đề nghị, không giả điểm hiểu.",
          "Invite a checking answer, retaining alternatives and proposed status without invented comprehension scores.",
          "邀请回答检查问题，保留读法与建议状态，不假造理解成绩。",
        ],
      ],
    },
    review: [
      [
        "Không nhìn bài, đặt cùng câu vào hai tình huống khác và nêu câu sau giúp hiểu ra sao. Nhớ tám người và bốn phản hồi không cho cùng một loại kết luận.",
        "Without the text, place the sentence in two other contexts and explain how a following line helps. Recall that eight participants and four responses support different claims.",
        "不看材料，把同句放入另外两种情境，说明后句怎样帮助理解；记住八人与四份回应支持的结论不同。",
      ],
      [
        "Chọn một giải thích gồm nhiều nguồn khác; đánh dấu sự thật, cách hiểu và đề nghị, rồi viết lời dẫn ngắn giữ các giới hạn. Thêm câu hỏi để kiểm tra thay vì hứa mọi người sẽ hiểu.",
        "Choose another multi-source explanation, label facts, interpretations and proposals, then write bounded brief guidance. Add a checking question instead of promising universal understanding.",
        "另选多来源说明，标事实、解释与建议，再写保留限度的简明导览；加检查问题，不保证人人理解。",
      ],
    ],
  },
];
export const course: Course = {
  id: "zh-8",
  language: "zh",
  level: "Chinese 8",
  lessonCount: 10,
  script: "Simplified",
  title: {
    vi: "Tiếng Trung 8: diễn giải và trung gian",
    en: "Mandarin 8: interpretation and mediation",
    zh: "中文8级：阐释与调解",
  },
  description: {
    vi: "Mười bài văn bản dài, suy luận, tổng hợp nguồn và giao tiếp theo văn cảnh với nhiệm vụ viết, nói và chuyển ý.",
    en: "Ten sustained units in inference, attributed synthesis and context-sensitive communication, with writing, speaking and mediation tasks.",
    zh: "十个持续阅读单元，训练推理、注明来源的综合与语境得体表达，配写作、口语及意义转述任务。",
  },
};
export const lessons: ContentLesson[] = definitions.map((d, index) => {
  const id = `zh-8-${String(index + 1).padStart(2, "0")}`;
  const text = d.paragraphs.map(([zh]) => zh).join("\n\n");
  return {
    id,
    courseId: course.id,
    title: l(d.title),
    skill: "reading",
    level: 8,
    position: index + 1,
    version: 1,
    minutes: 55,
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
      band: "Chinese 8",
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
        minLength: 280,
        maxLength: 600,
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
