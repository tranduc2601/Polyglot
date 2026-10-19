import { choice as c, typing as t } from "../en-a1.js";
import {
  buildChineseCandidate,
  chinesePoint as p,
  type ChineseCandidate,
} from "./chinese-candidate.js";

const drafts: ChineseCandidate[] = [
  {
    title: [
      "Cây cầu trong truyện và cây cầu của cách đọc",
      "The story's bridge and the reader's bridge",
      "故事里的桥与读法中的桥",
    ],
    text: "以下短篇及读书笔记均为虚构。来源甲，短篇《桥灯》：河上只有一座窄桥，桥头挂一盏灯。守灯人每晚擦玻璃，却从不走到桥的另一端。他说，灯亮着，大家自然知道路。有个送菜的女孩每天摸黑过桥，回来时总把一片湿叶放在灯下。守灯人起初扫掉，后来用小碗盛着，像在替陌生的树收信。冬天第一场大雨后，灯仍很亮，女孩却没有来。他等到深夜，终于提灯走上桥，看见中段木板翻起，水从缝里冲上来。第二天他在桥头加了一块写着路在这里的牌，牌比灯还高。女孩拄着借来的木棍回来，指着牌问，路是给谁看的。他想解释灯一直没灭，开口时却先听见自己鞋里尚未倒出的水声。结尾写，他把牌放低，在断板前坐下，灯照着手，也照着还没有接好的地方。故事没有写桥后来修好，也没写女孩原谅了他。\n\n来源乙，一位读者的笔记：灯是知识，桥是社会，女孩是弱者，所以故事证明有知识的人都只会空谈，最后一定由弱者完成修复。另一位读者安提出不同看法。灯、牌、湿叶、水声的重复确实邀请超出日常事件的理解：照亮并不等于能够通行，宣告道路存在也不等于承担维修。守灯人只在桥头维护灯光，直到鞋里有水才改变观察位置，可以读成抽象善意与实际参与的距离。可是把每个人物固定成一类人，又说最后必定修好，已经越过叙述。女孩懂得指出障碍，不代表她应独自承担修复责任；守灯人的迟悟也不能证明所有有知识的人都一样。若只按现实事件阅读，雨后损坏、借木棍、断板前停下仍构成一个关于失职、受阻与开始面对问题的故事，并非没有寓意就全无价值。\n\n两位读者接着争论湿叶为什么重要。第一位说它必然是女孩对制度的控诉，安说也可看作来往的痕迹，守灯人把叶盛碗时可能已经有照料愿望，只是把照料留在自己熟悉的事情里。信的比喻使这种温柔与隔绝并存，并不让他成为单纯恶人。水声则将他原本要说的灯没灭打断，让身体经验先于辩解进入结尾。安愿意提出寓意读法，但要用这些语言关系支持，而不是先有一套象征表，再把故事装进去。她也承认，文本没有明说守灯人的内心，坐在断板前可以是承担的开端，也可能仍只是在等待；接好的地方尚不存在，不能用读者希望代替结局。老师请大家写两段互相检查的解读：先说明现实层面谁做了什么、造成哪些可见后果，再说明重复与对照如何支持较抽象的判断，并保留会削弱自己读法的细节。象征不必只有唯一答案，却也不是任何联想都同样有根据。能解释湿叶的温柔、牌的过高与鞋里的水为何在同一故事中相遇，比简单宣布桥等于社会更接近可讨论的阅读。标题把灯放在中心，读完却发现没有亮度不足的问题，真正被遮住的是灯光以外的路况。这种重心移动可支持对可见成绩与实际需要的反思。不过故事没有给出完整维修程序，也不是要求关掉灯；有用的照明与不足的责任可以同时成立。若读者把寓意写成灯毫无用处，便又删掉女孩确实需要看路这一现实层面。",
    vi: "Truyện ngắn và ghi chép đọc sách sau đây đều là hư cấu. Nguồn A là truyện Đèn cầu. Trên sông chỉ có một cây cầu hẹp, đầu cầu treo một ngọn đèn. Người giữ đèn lau kính mỗi tối nhưng chưa từng đi đến đầu cầu bên kia. Ông nói: đèn sáng thì mọi người tự biết đường. Một cô gái giao rau ngày nào cũng qua cầu trong bóng tối; lúc về, cô luôn đặt một chiếc lá ướt dưới đèn. Ban đầu ông quét đi, sau lại lấy bát nhỏ đựng, như đang nhận thư thay một cái cây xa lạ. Sau trận mưa lớn đầu tiên của mùa đông, đèn vẫn sáng mà cô gái không đến. Chờ đến khuya, ông mới xách đèn lên cầu và thấy ván ở giữa bật lên, nước tràn qua khe. Hôm sau ông dựng thêm tấm biển ghi đường ở đây, cao hơn cả đèn. Cô gái trở lại, chống chiếc gậy gỗ mượn được. Cô chỉ biển, hỏi đường này để ai nhìn. Ông định giải thích đèn chưa từng tắt, nhưng vừa mở miệng đã nghe tiếng nước còn đọng trong giày mình. Cuối truyện, ông hạ biển thấp xuống, ngồi trước chỗ ván gãy; đèn soi bàn tay và cả nơi chưa được nối lại. Truyện không kể cầu đã sửa xong hay cô gái tha thứ cho ông.\n\nNguồn B là ghi chép của một độc giả: đèn tượng trưng tri thức, cầu tượng trưng xã hội, cô gái tượng trưng người yếu thế; vậy truyện chứng minh người có tri thức chỉ biết nói suông và cuối cùng người yếu thế chắc chắn sẽ hoàn thành việc sửa chữa. Độc giả An phản biện. Sự lặp lại của đèn, biển, lá ướt và tiếng nước đúng là gợi cách hiểu vượt khỏi sự việc thường ngày: chiếu sáng chưa đồng nghĩa đi qua được; tuyên bố có đường chưa đồng nghĩa chịu trách nhiệm sửa đường. Người giữ đèn chỉ chăm ánh sáng ở đầu cầu, đến khi giày ngấm nước mới đổi vị trí quan sát. Có thể đọc đó là khoảng cách giữa thiện ý trừu tượng và tham gia thực tế. Nhưng cố định mỗi nhân vật thành một nhóm người, rồi khẳng định cầu chắc chắn được sửa, đã vượt lời kể. Cô gái nhận ra trở ngại không có nghĩa cô phải một mình sửa nó; sự tỉnh ngộ muộn của ông cũng không chứng minh mọi người có tri thức đều như vậy. Nếu đọc theo sự việc tả thực, hư hỏng sau mưa, chiếc gậy mượn và việc dừng trước ván gãy vẫn tạo thành câu chuyện về thiếu trách nhiệm, bị cản đường và bắt đầu đối diện vấn đề. Không tìm ẩn dụ không có nghĩa truyện vô giá trị.\n\nHai người tranh luận tiếp vì sao chiếc lá ướt quan trọng. Người đầu khẳng định nó nhất định là lời cô gái lên án thể chế. An cho rằng cũng có thể xem nó là dấu vết đi về. Khi đặt lá vào bát, ông có lẽ đã muốn chăm sóc, chỉ là giữ sự chăm sóc trong công việc quen thuộc. So sánh chiếc lá với lá thư khiến dịu dàng và cách biệt cùng tồn tại, không biến ông thành kẻ xấu hoàn toàn. Tiếng nước cắt ngang lời ông định biện hộ rằng đèn không tắt, đưa trải nghiệm thân thể vào kết thúc trước lời giải thích. An sẵn sàng đọc theo nghĩa ẩn dụ, nhưng cần dùng quan hệ giữa các chi tiết ngôn ngữ để hỗ trợ, thay vì lập bảng tượng trưng trước rồi nhét truyện vào. Cô cũng thừa nhận văn bản không nói thẳng nội tâm ông: ngồi trước ván gãy có thể là khởi đầu nhận trách nhiệm, cũng có thể vẫn chỉ chờ đợi. Chỗ nối xong còn chưa tồn tại, không thể dùng mong muốn của độc giả thay kết cục. Thầy yêu cầu viết hai đoạn kiểm tra lẫn nhau: trước tiên kể ai làm gì và hệ quả thấy được ở tầng sự việc; sau đó giải thích lặp lại và đối chiếu hỗ trợ nhận định trừu tượng thế nào, đồng thời giữ chi tiết có thể làm yếu cách đọc của mình. Biểu tượng không nhất thiết chỉ có một đáp án, nhưng không phải liên tưởng nào cũng có căn cứ ngang nhau. Giải thích được vì sao sự dịu dàng của lá, tấm biển quá cao và nước trong giày gặp nhau trong cùng truyện tạo ra cuộc thảo luận có cơ sở hơn việc chỉ tuyên bố cầu bằng xã hội. Nhan đề đặt đèn ở trung tâm, nhưng đọc xong lại thấy vấn đề không phải thiếu độ sáng mà là tình trạng đường ngoài vùng sáng chưa được nhìn nhận. Sự chuyển trọng tâm ấy có thể gợi suy nghĩ về thành tích dễ thấy và nhu cầu thực tế. Tuy nhiên, truyện không cung cấp quy trình sửa chữa hoàn chỉnh, cũng không đòi tắt đèn: ánh sáng hữu ích và trách nhiệm chưa đầy đủ có thể cùng tồn tại. Nếu kết luận đèn hoàn toàn vô dụng, độc giả lại xóa mất tầng sự việc rằng cô gái thực sự cần nhìn đường.",
    en: "The short story and reading notes are fictional. Source A is The Bridge Lamp. A narrow bridge crosses the river, with a lamp at its entrance. Its keeper cleans the glass nightly but never walks to the other end. He says that while the lamp shines, everyone will naturally know the way. A girl delivering vegetables crosses in darkness each day and leaves a wet leaf beneath the lamp on her return. He initially sweeps these away, then collects them in a small bowl, as though receiving letters for an unfamiliar tree. After winter's first heavy rain, the lamp still shines, but the girl does not come. Late at night he finally carries it onto the bridge and finds raised boards and water surging through a gap. Next day he erects a sign saying the way is here, higher than the lamp. The girl returns with a borrowed wooden stick and asks whom this way is for. He means to explain that the light never went out, but hears water still trapped in his shoes before he speaks. He lowers the sign and sits before the broken boards. Light falls on his hands and the place not yet joined. The story reports neither a completed repair nor the girl's forgiveness.\n\nSource B is a reader's note: the lamp represents knowledge, the bridge society and the girl disadvantaged people; therefore knowledgeable people only talk, and disadvantaged people must eventually complete the repair. Another reader, An, disagrees. Recurring light, signs, wet leaves and water sounds invite more than an everyday reading: illumination does not guarantee passage, and announcing a road does not undertake its maintenance. The keeper remains at the entrance until water in his own shoes changes his observational position. This can suggest distance between abstract goodwill and practical involvement. But assigning every character a fixed social identity and guaranteeing eventual repair exceeds the narration. Recognizing an obstacle does not make the girl solely responsible for removing it. Nor does one keeper's late realization prove that all knowledgeable people behave alike. A literal reading still follows rain damage, a borrowed stick and a pause before broken boards into a story of neglect, obstruction and beginning to face a problem. It does not become worthless without an allegorical code.\n\nThe readers then debate the leaves. The first calls them necessarily an indictment of institutions. An also sees traces of repeated journeys. Collecting leaves may already express care, confined to the keeper's familiar activity. The letter comparison allows tenderness and isolation to coexist rather than making him wholly malicious. Water interrupts his intended defense about the light, admitting bodily experience before justification. An accepts allegorical interpretation when these linguistic relationships support it, rather than fitting the story into a prewritten symbol table. She acknowledges that his thoughts are not directly disclosed. Sitting before damage might begin responsibility or continue waiting; the joined place does not yet exist, so readers cannot substitute a desired ending. The teacher requests two mutually checking readings: first identify actions and visible consequences literally, then show how recurrence and contrast support abstraction, retaining details that challenge the interpretation. Symbols need not have a single answer, but associations are not equally grounded. Explaining why tender leaves, an excessively high sign and water-filled shoes meet in one narrative offers more discussable reading than simply declaring that bridge means society. The title centers the lamp, yet insufficient brightness is not the problem; unseen road conditions lie outside its familiar focus. That shift can invite reflection on visible achievements versus practical need. The story supplies no complete repair procedure and does not demand extinguishing the lamp. Useful illumination and inadequate responsibility can coexist. Declaring light entirely useless would erase the literal fact that the girl needs to see her route.",
    objectives: [
      [
        "Phân biệt sự việc tả thực với cách đọc ẩn dụ có căn cứ.",
        "Distinguish literal events from an evidenced allegorical reading.",
        "区分现实事件与有依据的寓意解读。",
      ],
      [
        "Dùng chi tiết phản chứng để giới hạn kết luận về nhân vật và kết thúc.",
        "Use challenging details to qualify conclusions about character and ending.",
        "用反向细节限定人物与结局判断。",
      ],
    ],
    points: [
      p(
        [
          "Hai tầng đọc cùng kiểm tra nhau",
          "Two mutually checking readings",
          "两层阅读互相检查",
        ],
        [
          "Trước hết xác định hành động và hệ quả văn bản kể. Sau đó giải thích chi tiết lặp lại, đối chiếu hỗ trợ ẩn dụ nào. Không dùng bảng biểu tượng thay việc đọc hoặc coi mọi người có tri thức giống một nhân vật.",
          "Establish narrated actions and consequences first. Then explain the recurrence and contrast supporting an allegory. A symbol table cannot replace reading or turn one character into a verdict on every knowledgeable person.",
          "先核叙述的行为与后果，再说明重复、对照支持什么寓意。象征表不能代替细读，也不能把一人迟悟推成一类人全同。",
        ],
        [
          [
            "照亮不等于能够通行。",
            "zhào liàng bù děng yú néng gòu tōng xíng",
            "Chiếu sáng không đồng nghĩa có thể đi qua.",
            "Illumination does not guarantee passage.",
          ],
          [
            "寓意需要语言关系支持。",
            "yù yì xū yào yǔ yán guān xi zhī chí",
            "Cách đọc ẩn dụ cần quan hệ ngôn ngữ hỗ trợ.",
            "Allegory needs support from linguistic relationships.",
          ],
        ],
      ),
      p(
        [
          "Chi tiết chống lại kết luận dễ dãi",
          "Details resisting an easy verdict",
          "细节抵抗简单定论",
        ],
        [
          "Bát đựng lá gợi mong muốn chăm sóc song vẫn cách biệt; nước trong giày đổi vị trí quan sát. Ngồi trước ván gãy chưa phải đã sửa xong. Giữ các chi tiết ấy để cách đọc của mình có thể được kiểm tra.",
          "The leaf bowl permits care alongside distance, and wet shoes change the observational position. Sitting before broken boards is not completed repair. Retain these details so your interpretation remains open to scrutiny.",
          "盛叶的小碗允许照料与隔绝并存，鞋中水改变观察位置；坐在断板前并非已经修复。保留这些细节，使自己的读法可以被核对。",
        ],
        [
          [
            "他可能开始承担，却还没有修好桥。",
            "tā kě néng kāi shǐ chéng dān què hái méi yǒu xiū hǎo qiáo",
            "Ông có thể bắt đầu nhận trách nhiệm nhưng chưa sửa xong cầu.",
            "He may begin taking responsibility without having repaired the bridge.",
          ],
          [
            "温柔的细节使人物不止一种颜色。",
            "wēn róu de xì jié shǐ rén wù bù zhǐ yì zhǒng yán sè",
            "Chi tiết dịu dàng khiến nhân vật không chỉ có một sắc thái.",
            "A tender detail gives the character more than one shade.",
          ],
        ],
      ),
    ],
    vocabulary: [
      [
        "寓意",
        "yù yì",
        "ý nghĩa ngụ gửi",
        "implied meaning",
        "故事寄托的较抽象意思",
      ],
      ["字面", "zì miàn", "mặt chữ", "literal wording", "直接表达的层面"],
      ["窄桥", "zhǎi qiáo", "cầu hẹp", "narrow bridge", "宽度有限的桥"],
      [
        "守灯人",
        "shǒu dēng rén",
        "người giữ đèn",
        "lamp keeper",
        "负责照料灯的人",
      ],
      ["盛", "chéng", "đựng", "hold in a vessel", "把东西放入容器"],
      ["陌生", "mò shēng", "xa lạ", "unfamiliar", "不熟悉的"],
      ["断板", "duàn bǎn", "ván gãy", "broken boards", "断裂的木板"],
      ["迟悟", "chí wù", "tỉnh ngộ muộn", "late realization", "很晚才理解"],
      [
        "失职",
        "shī zhí",
        "thiếu trách nhiệm trong chức phận",
        "neglect of duty",
        "没有尽到责任",
      ],
      ["隔绝", "gé jué", "cách biệt", "isolation", "相互难以接触"],
      ["辩解", "biàn jiě", "biện hộ", "justification", "为自己解释"],
      ["照料", "zhào liào", "chăm sóc", "care for", "照顾与料理"],
      ["对照", "duì zhào", "đối chiếu", "contrast", "放在一起比较差异"],
      ["承担", "chéng dān", "gánh trách nhiệm", "undertake", "接受并负起责任"],
      [
        "定论",
        "dìng lùn",
        "kết luận dứt khoát",
        "settled verdict",
        "确定的结论",
      ],
      ["联想", "lián xiǎng", "liên tưởng", "association", "由一事想到另一事"],
    ],
    questions: [
      {
        ...c(
          "听故事，女孩每天留下什么？",
          ["一片湿叶", "一张选票", "修好的木板", "一封署名道歉信"],
          0,
          "叶子是来往的重复痕迹，不能补成信的实际文字。",
        ),
        skill: "listening",
      },
      c(
        "哪件事在结尾尚未发生？",
        ["桥已修好", "他把牌放低", "灯照着手", "他坐在断板前"],
        0,
        "尚未接好明确限制修复完成的判断。",
      ),
      c(
        "来源乙的第一种读法越界在哪里？",
        [
          "把人物固定分类并保证修复结局",
          "注意到灯的反复",
          "区分亮与通行",
          "指出雨后损坏",
        ],
        0,
        "象征解释不能增加未写结局与全体判断。",
      ),
      c(
        "小碗盛叶怎样影响人物解读？",
        [
          "允许照料愿望与实际隔绝并存",
          "证明他从不关心别人",
          "证明女孩已原谅",
          "证明所有叶来自同一树",
        ],
        0,
        "温柔细节抵抗单纯恶人标签，却不消除失职。",
      ),
      c(
        "鞋中水声与原拟辩解有什么关系？",
        [
          "身体经验先打断关于灯没灭的辩解",
          "证明灯从未点亮",
          "公布桥的维修预算",
          "保证他内心毫无犹豫",
        ],
        0,
        "应分析叙述位置与对照，不补心理全知。",
      ),
      c(
        "最有依据的阅读方法是什么？",
        [
          "核现实行为，再用重复对照论证并保反向细节",
          "每个物件只准一种寓意",
          "读者希望什么就补什么结尾",
          "没有寓意便没有价值",
        ],
        0,
        "允许多种解读，同时要求具体语言依据。",
      ),
      t(
        "补全课文中表示深层含义的词：寓___。答案限一个汉字。",
        "意",
        "可有多种读法，但都须回到叙述细节。",
      ),
    ],
    sound: [
      "照亮道路并不等于保证每个人能够通行。",
      "zhào liàng dào lù bìng bù děng yú bǎo zhèng měi gè rén néng gòu tōng xíng",
      [
        "Nhấn 并不等于, ngắt trước 保证. 通行 tōngxíng giữ ng ở cả hai âm; đừng biến 行 xíng thành háng.",
        "Stress 并不等于 and pause before 保证. 通行 tōngxíng ends both syllables with ng; 行 here is xíng, not háng.",
        "突出并不等于，保证前分组；通行tōngxíng两音节韵尾ng，行在这里读xíng，不读háng。",
      ],
    ],
    extraSound: [
      "多种解读需要具体细节，而不是任意联想。",
      "duō zhǒng jiě dú xū yào jù tǐ xì jié ér bú shì rèn yì lián xiǎng",
      [
        "Ngắt sau 细节; 具体 jùtǐ có j không bật hơi, t bật hơi. 不 trước 是 đọc thanh hai khi nói liền; chú giải giữ nghĩa đối chiếu.",
        "Pause after 细节. In 具体 jùtǐ, j is unaspirated and t aspirated. 不 before fourth-tone 是 surfaces with rising tone in connected speech.",
        "细节后停顿；具体jùtǐ的j不送气、t送气。不在四声是前连读变二声，转折关系要完整。",
      ],
    ],
    write: ["sentence", ["照亮不等于能够通行。", "结尾没有写桥已经修好。"]],
    extraWriting: [
      [
        "Viết hai tầng giải thích, dùng chi tiết ủng hộ và giới hạn cách đọc ẩn dụ.",
        "Write literal and allegorical readings, including supporting and limiting details.",
        "写现实与寓意两层解读，保支持与限制细节。",
      ],
      "现实层面，守灯人一直擦灯却不走过桥，女孩雨后受阻，他后来看到断板，立牌仍没有解决通行问题。结尾只写放低牌、坐下，不能补桥修好或女孩原谅。寓意层面，灯与牌都提供可见的方向，却不等于能走过去，支持抽象善意与实际承担之间距离的读法。鞋中水声先于辩解，表现观察位置从桥头转入自身经验。但湿叶盛碗的比喻使守灯人不只是冷漠者，他可能想照料，只把照料留在熟悉范围。因此不能把他等同所有知识者，把女孩等同所有弱者，更不能让她承担必然修复的责任。第一位读者抓到象征可能，却把分类与结局说得过满。较稳妥的解读说明每个推断来自哪个重复或对照，也承认坐下可能开始承担或继续等待，文本没有交代内心。现实故事仍可讨论失职与受阻，不靠一张固定寓意表才有价值。不同读法可以比较哪一种解释更多细节、需要补入更少情节，而不是因开放就断言所有联想都一样成立。尤其陌生的树收信保留了温柔和距离同时存在的语言张力，应让这处细节有机会反过来修改我们的最初判断。",
    ],
    speak: [
      [
        "Đối chiếu hai cách đọc và nêu điều kết thúc chưa xác nhận.",
        "Compare the readings and identify what the ending leaves unconfirmed.",
        "对比两种读法，说明结尾尚未确认什么。",
      ],
      "我会先把故事实际写的动作说清楚。灯一直亮，守灯人却不走到另一端；女孩留下叶，雨后没来，他才上桥看到断板，第二天的高牌也不等于修桥。结尾灯照着手和未接处，没有完成修复，也没有原谅。再读寓意，照亮与通行的落差、鞋中水声打断辩解，都支持善意需要实际参与的理解，但不能由此说所有有知识的人只会空谈。盛叶的小碗像替树收信，说明他可能有温柔，只是照料还困在自己熟悉的地方。这会限制纯粹恶人的判断。女孩指出问题也不等于应独自修复。来源乙的第一位读者把每个物件固定等同一类，又补上最终修好，超过叙述。我更愿意保留两层互查：现实层面的失职和开始面对问题，以及由重复对照支持的抽象阅读。坐下是承担开端还是等待仍未定，不拿希望填结局。开放不代表随便，读法须解释具体细节，也接受不方便的细节来修订。这样不同读者可以回到同一段语言讨论，而不是仅交换象征标签或判谁找到唯一答案。灯仍有照路作用，批评责任不足并不要求把它关掉，两个判断可以同时成立。",
    ],
    review: [
      "Che bài, kể sự việc trước rồi chỉ ra hai chi tiết hỗ trợ và một chi tiết giới hạn cách đọc.",
      "Hide the text, retell events, then name two supporting details and one limiting detail.",
      "遮课文先述事件，再说两处支持与一处限制读法的细节。",
    ],
  },
  {
    title: [
      "Khi kết luận đi xa hơn tư liệu được chọn",
      "When a conclusion outruns selected evidence",
      "结论如何越过所选证据",
    ],
    primarySkill: "listening",
    text: "以下为虚构学习中心的项目报告及复核记录，不是真实教学成效研究。来源甲，报告摘要：阅读工作坊使所有学生的理解能力显著提高，应立即替代全校原有辅导。上月八十名自愿参加者中，六十人填了问卷，其中五十四人选择对我有帮助；报告把这个结果写成九成学生能力提高。摘要又引了三句热情留言，写大家一致希望扩大。负责人解释，读者没有时间看全部附件，宣传必须抓住最有力证据；那些觉得一般的人不值得占位置。报告还列出课后练习平均分高于课前，便说工作坊产生了提升，效果能持续到以后。来源乙，复核记录：问卷题目问主观帮助，并非理解能力测验；未填问卷的二十人没有回答，不能默认他们满意。三句留言来自主动同意公开者，另有关于时段不便、讲义过快的意见未收入摘要。八十人都自愿报名，不能代表全校学生，候补未参加者也没有同一指标的后续资料。\n\n复核者继续查看练习。前后使用同一篇文章、同样五道题，第二次在讲解后立即完成；题目熟悉、讲解记忆和真正理解迁移尚未区分。记录没有说明评分规则是否一致，也没有延迟或新文章任务，不能据此宣布长期效果。有人因此主张把报告整份作废，说只要不是随机研究，所有资料都无用。安不同意：六十份问卷仍能说明这些答卷者在特定问题上的体验，关于速度与时段的意见也可用于改善组织；前后分数可以描述这次同题练习的变化，只是需要交代条件。问题不是资料必须毫无价值或已经证明全校因果二选一，而是每类资料能回答什么问题、不能支撑什么结论。把有帮助写成能力提高，把答卷者写成全校，把立即重做写成持续迁移，是三个不同层面的越界，不能只补一句样本有限就算修好。\n\n安提出重新组织报告。正文先准确写参加、答卷与选择帮助的人数，保留没有答卷者未明；体验反馈分正面与困难，不把未公开的私人姓名放进摘要。练习结果单列为同题即时表现，并说明尚无迁移和长期证据。建议可以是继续小范围试行、调整速度并补充评估，而不是已经有足够根据替代全校辅导。若要比较不同方法，可事先明确对象、任务、评分、随访和选择方式，再讨论怎样减少差异解释；设计词本身不保证实施无误。负责人担心这样写没有亮点，安回答，值得保留的亮点是可确认的体验和可改进的线索，不是把结论推到证据走不到的地方。她也不把补收二十份答卷当作解决一切的办法，因为自愿报名、题目重复和长期任务缺失仍在。最后版本把观察、解释与行动建议分别标出，引用既能支持观点也能暴露限制。批判性阅读不仅找一句数字错算，还要检查指标的含义、分母的范围、材料选择的规则与结论适用的时间。写得审慎并非一律拒绝行动，而是让试行的代价、后续需要和改变建议的条件都可以被看见，也使以后得到的新证据真正有机会修正原来立场。",
    vi: "Sau đây là báo cáo và hồ sơ rà soát hư cấu của một trung tâm học tập, không phải nghiên cứu hiệu quả giảng dạy có thật. Nguồn A là tóm tắt báo cáo: hội thảo đọc hiểu làm năng lực hiểu của mọi sinh viên tăng rõ rệt, nên lập tức thay toàn bộ chương trình phụ đạo của trường. Trong tám mươi người tự nguyện tham gia tháng trước, sáu mươi người trả lời khảo sát; năm mươi tư người chọn có ích cho tôi. Báo cáo chuyển kết quả ấy thành chín mươi phần trăm sinh viên tăng năng lực. Tóm tắt trích thêm ba lời khen nhiệt tình rồi viết mọi người nhất trí muốn mở rộng. Người phụ trách giải thích độc giả không có thời gian đọc hết phụ lục, quảng bá phải chọn chứng cứ mạnh nhất; người thấy bình thường không đáng chiếm chỗ. Báo cáo còn nêu điểm luyện tập trung bình sau buổi học cao hơn trước, từ đó khẳng định hội thảo gây ra tiến bộ và hiệu quả sẽ kéo dài. Nguồn B là hồ sơ rà soát: câu khảo sát hỏi cảm nhận có ích, không phải phép đo năng lực hiểu. Hai mươi người chưa trả lời vẫn chưa có ý kiến, không thể mặc định hài lòng. Ba lời khen đến từ người chủ động đồng ý công khai, trong khi nhận xét về giờ bất tiện và tài liệu đi quá nhanh không được đưa vào tóm tắt. Tám mươi người đều tự đăng ký, không đại diện toàn trường; những người chờ chỗ nhưng chưa tham gia cũng không có dữ liệu theo dõi cùng chỉ số.\n\nNgười rà soát tiếp tục xem bài tập. Trước và sau đều dùng cùng bài đọc, cùng năm câu hỏi; lần hai làm ngay sau phần giải thích. Chưa tách được việc quen đề, nhớ lời giảng và thực sự vận dụng hiểu biết sang nhiệm vụ mới. Hồ sơ chưa nêu quy tắc chấm có nhất quán không, cũng không có bài làm sau một khoảng thời gian hoặc bài đọc mới, nên chưa thể tuyên bố hiệu quả lâu dài. Có người vì vậy muốn bỏ toàn bộ báo cáo, cho rằng không phải nghiên cứu ngẫu nhiên thì mọi dữ liệu đều vô ích. An không đồng ý: sáu mươi phiếu vẫn nói được trải nghiệm của những người trả lời đối với câu hỏi cụ thể; ý kiến về tốc độ và giờ học cũng giúp cải thiện tổ chức. Điểm trước sau có thể mô tả thay đổi trong lần luyện lại cùng đề này, nếu trình bày rõ điều kiện. Không phải chỉ có hai lựa chọn dữ liệu hoàn toàn vô giá trị hoặc đã chứng minh quan hệ nhân quả cho toàn trường, mà phải hỏi từng loại tư liệu trả lời được gì và không đỡ được kết luận nào. Đổi có ích thành năng lực tăng, đổi người trả lời thành toàn trường, đổi làm lại ngay thành vận dụng bền vững là ba bước vượt chứng cứ khác nhau. Thêm câu mẫu có giới hạn không đủ sửa hết chúng.\n\nAn đề nghị tổ chức lại báo cáo. Phần chính ghi đúng số tham gia, số trả lời và số chọn có ích, giữ trạng thái chưa rõ của người không trả lời. Phản hồi trải nghiệm cần có cả mặt tích cực lẫn khó khăn, không đưa tên riêng chưa được phép công khai vào tóm tắt. Kết quả bài tập tách thành biểu hiện tức thời với cùng đề, nêu rõ chưa có chứng cứ vận dụng hoặc duy trì lâu dài. Có thể đề nghị thử tiếp ở quy mô nhỏ, điều chỉnh tốc độ và bổ sung đánh giá, thay vì nói đã đủ căn cứ thay toàn bộ phụ đạo. Muốn so sánh các phương pháp, cần xác định trước đối tượng, nhiệm vụ, cách chấm, theo dõi và tuyển chọn, rồi bàn cách giảm những giải thích khác biệt; chỉ gọi tên thiết kế không bảo đảm thực hiện đúng. Người phụ trách sợ báo cáo mất điểm sáng. An đáp điểm sáng đáng giữ là trải nghiệm xác nhận được và gợi ý cải thiện, không phải kết luận đi đến nơi chứng cứ chưa tới. Cô cũng không coi thu thêm hai mươi phiếu là giải quyết tất cả, vì tự đăng ký, lặp đề và thiếu nhiệm vụ dài hạn vẫn còn. Bản cuối phân biệt quan sát, giải thích và khuyến nghị hành động. Trích dẫn vừa hỗ trợ quan điểm vừa làm lộ giới hạn. Đọc phản biện không chỉ tìm phép tính sai, mà còn kiểm tra nghĩa chỉ số, phạm vi mẫu số, quy tắc chọn tư liệu và thời gian áp dụng kết luận. Thận trọng không đồng nghĩa từ chối mọi hành động: nó giúp thấy chi phí thử nghiệm, việc cần làm tiếp và điều kiện đổi khuyến nghị, để chứng cứ mới sau này thực sự sửa được lập trường ban đầu.",
    en: "These are a fictional learning center's report and review records, not an actual teaching-effectiveness study. Source A's summary claims that a reading workshop significantly improves every student's comprehension and should immediately replace existing support across the school. Of eighty volunteers last month, sixty answered a survey and fifty-four selected helpful to me. The report transforms this into ninety percent of students improving their ability. Three enthusiastic comments become unanimous demand for expansion. The organizer says busy readers cannot inspect every appendix, promotion needs the strongest evidence and ordinary responses do not deserve space. Higher average post-workshop exercise scores are also presented as improvement caused by the workshop, lasting into the future. Source B notes that perceived helpfulness is not a comprehension test. Twenty nonrespondents remain unknown rather than implicitly satisfied. The quoted comments come from people actively consenting to publication, while inconvenient scheduling and excessively fast materials are omitted. Volunteers do not represent the entire school. Waitlisted nonparticipants also have no follow-up using the same indicator.\n\nThe reviewer then inspects the exercises. Both administrations use the same passage and five questions, with the second immediately after explanation. Familiarity, memory of instruction and genuine transfer remain unseparated. Records do not specify consistent marking, delayed work or a new passage, so lasting effects cannot be declared. Someone proposes rejecting the entire report because evidence outside a randomized study is useless. An disagrees. Sixty responses still describe those respondents' experiences of the particular question. Scheduling and pace comments can improve organization. Before-and-after scores can describe this immediate repeated exercise if its conditions are disclosed. Evidence need not be either worthless or a school-wide causal demonstration. Each type answers certain questions and cannot support others. Replacing helpfulness with ability, respondents with the school and immediate repetition with lasting transfer are three separate overextensions. A generic statement about a limited sample does not repair them all.\n\nAn proposes restructuring. State participation, response and helpfulness counts accurately, preserving nonresponse as unknown. Present positive experiences and difficulties without exposing private names lacking publication permission. Report scores separately as immediate performance on repeated questions, without transfer or long-term evidence. Continued limited piloting, adjusted pace and further evaluation are defensible proposals; replacing all school support is not yet justified. Comparing methods requires specifying participants, tasks, marking, follow-up and selection before discussing ways to reduce alternative explanations. Naming a study design does not guarantee sound implementation. The organizer fears losing a compelling highlight. An argues that verified experience and actionable clues are highlights, without sending conclusions beyond the evidence. Obtaining the twenty missing surveys would not remove volunteer selection, repeated tasks or missing long-term assessment. Final reporting separates observation, explanation and recommended action. Citations can expose limitations as well as support a position. Critical reading examines indicator meaning, denominator scope, selection rules and the time over which a conclusion is asserted, not merely arithmetic. Caution does not prohibit action. It makes pilot costs, further needs and conditions for revising advice visible, allowing later evidence to change the initial position rather than merely decorate it.",
    objectives: [
      [
        "Kiểm tra chỉ số, mẫu số và thời gian trong một kết luận.",
        "Inspect the indicator, denominator and timeframe of a claim.",
        "检查结论的指标、分母与时间范围。",
      ],
      [
        "Sửa báo cáo nhưng giữ giá trị có giới hạn của dữ liệu.",
        "Revise a report while retaining the data's bounded usefulness.",
        "修订报告，同时保留资料的有限价值。",
      ],
    ],
    points: [
      p(
        ["Ba lần đổi nghĩa", "Three shifts in meaning", "三层概念替换"],
        [
          "Có ích là tự đánh giá, không tự động là năng lực; 54/60 là người trả lời chứ không phải toàn trường; làm lại ngay không cho thấy vận dụng lâu dài. Cần sửa từng kết luận tương ứng, không chỉ thêm một câu giới hạn chung.",
          "Helpfulness is self-report rather than automatic ability; 54/60 concerns respondents rather than the school; immediate repetition is not lasting transfer. Repair each corresponding claim, not just a general limitations sentence.",
          "有帮助是自报体验，不自动等于能力；五十四比六十是答卷者而非全校；立即重做不等于长期迁移。应逐项修结论，不能只加笼统限制。",
        ],
        [
          [
            "九成答卷者选择有帮助。",
            "jiǔ chéng dá juàn zhě xuǎn zé yǒu bāng zhù",
            "Chín phần mười người trả lời chọn có ích.",
            "Nine tenths of respondents selected helpful.",
          ],
          [
            "同题即时表现尚不能证明长期迁移。",
            "tóng tí jí shí biǎo xiàn shàng bù néng zhèng míng cháng qī qiān yí",
            "Biểu hiện tức thời với cùng đề chưa chứng minh vận dụng lâu dài.",
            "Immediate performance on repeated questions does not establish lasting transfer.",
          ],
        ],
      ),
      p(
        [
          "Giữ chứng cứ trong đúng phạm vi",
          "Retain evidence within its scope",
          "保价值而限范围",
        ],
        [
          "Ý kiến về tốc độ, giờ học giúp điều chỉnh tổ chức dù chưa chứng minh hiệu quả nhân quả. Chọn cả khó khăn liên quan, bảo vệ danh tính, tách mô tả với đề nghị thử tiếp. Thu đủ phiếu không tự sửa mọi vấn đề thiết kế.",
          "Pace and scheduling comments can improve organization without proving causation. Include relevant difficulties, protect identities and separate description from further piloting. Full survey response would not repair every design issue.",
          "速度与时段意见可改组织，虽未证明因果。保留相关困难并保护身份，分描述与继续试行建议；补齐答卷不自动修复所有设计问题。",
        ],
        [
          [
            "资料有限不等于毫无用途。",
            "zī liào yǒu xiàn bù děng yú háo wú yòng tú",
            "Dữ liệu có giới hạn không đồng nghĩa vô dụng.",
            "Limited evidence is not useless evidence.",
          ],
          [
            "建议应说明需要什么新证据。",
            "jiàn yì yīng shuō míng xū yào shén me xīn zhèng jù",
            "Khuyến nghị cần nêu chứng cứ mới phải có.",
            "Advice should state which new evidence is needed.",
          ],
        ],
      ),
    ],
    vocabulary: [
      ["概括", "gài kuò", "khái quát", "generalize", "提取主要内容"],
      ["指标", "zhǐ biāo", "chỉ số", "indicator", "用于观察比较的项目"],
      ["分母", "fēn mǔ", "mẫu số", "denominator", "比例的基数"],
      [
        "答卷者",
        "dá juàn zhě",
        "người trả lời",
        "respondent",
        "填写并提交问卷者",
      ],
      ["候补", "hòu bǔ", "chờ chỗ", "waitlisted", "等待补入名额"],
      [
        "迁移",
        "qiān yí",
        "vận dụng sang tình huống mới",
        "transfer",
        "把所学用于新任务",
      ],
      ["随访", "suí fǎng", "theo dõi tiếp", "follow-up", "以后再次了解情况"],
      ["评分", "píng fēn", "chấm điểm", "marking", "按标准给分"],
      ["复核", "fù hé", "rà soát lại", "review", "再次检查"],
      ["主观", "zhǔ guān", "chủ quan", "subjective", "与个人体验判断有关"],
      ["自愿", "zì yuàn", "tự nguyện", "voluntary", "出于本人意愿"],
      ["越界", "yuè jiè", "vượt phạm vi", "overextend", "超过可支持范围"],
      ["因果", "yīn guǒ", "nhân quả", "cause and effect", "原因与结果的联系"],
      ["时段", "shí duàn", "khung giờ", "time slot", "一段时间范围"],
      ["试行", "shì xíng", "thử triển khai", "pilot", "先在一定范围实施"],
      ["审慎", "shěn shèn", "thận trọng", "careful", "仔细考虑而不轻率"],
    ],
    questions: [
      {
        ...c(
          "听报告，填写问卷的有多少人？",
          ["六十人", "八十人", "五十四人", "二十人"],
          0,
          "八十参加，六十答卷，五十四选帮助，分母不能混。",
        ),
        skill: "listening",
      },
      c(
        "五十四人选择的实际题目是什么？",
        [
          "对我有帮助",
          "已通过全校能力测验",
          "一年后仍保持提升",
          "不同方法已被随机比较",
        ],
        0,
        "主观体验不能直接改成能力因果结论。",
      ),
      c(
        "前后分数为什么不能单独证明长期迁移？",
        [
          "同题、即时重做且无延迟新任务",
          "所有人都拒绝作答",
          "问卷里没有任何正面体验",
          "已经证明工作坊完全无效",
        ],
        0,
        "记录可描述本次表现，不能增加长期证据。",
      ),
      c(
        "补收二十份答卷仍未解决什么？",
        [
          "自愿选择和重复题目等问题",
          "原来只有六十份答卷这一事实",
          "可增加体验反馈的机会",
          "统计答卷总数的可能",
        ],
        0,
        "补回答率不自动修全部设计。",
      ),
      c(
        "安保留资料哪种用途？",
        [
          "用时段与速度反馈改组织",
          "无条件替代全校辅导",
          "认定所有沉默者满意",
          "保证长期因果效果",
        ],
        0,
        "有限体验仍有组织改进价值。",
      ),
      c(
        "哪种修订最符合证据？",
        [
          "准确列人数，分体验与同题表现，提出有限试行",
          "仅加样本有限却保所有强结论",
          "只留下最热情评论",
          "因非随机而删全部资料",
        ],
        0,
        "逐项恢复指标、对象、时间范围并保有用线索。",
      ),
      t(
        "补全提取主要内容的动词：概___。答案限一个汉字。",
        "括",
        "概括时不能扩大材料所支持的范围。",
      ),
    ],
    sound: [
      "主观帮助不自动等于长期能力的提高。",
      "zhǔ guān bāng zhù bù zì dòng děng yú cháng qī néng lì de tí gāo",
      [
        "Nhấn 不自动等于; 长期 chángqī có ch và q bật hơi, giữ ng cuối 长. 的 de nhẹ, không thêm thanh mạnh.",
        "Stress 不自动等于. In 长期 chángqī, ch and q are aspirated and 长 retains ng. Keep 的 de light and unstressed.",
        "突出不自动等于；长期chángqī的ch、q送气，长保ng韵尾；的de轻读，不抢重点。",
      ],
    ],
    extraSound: [
      "资料可以有用，但结论仍需限定范围。",
      "zī liào kě yǐ yǒu yòng dàn jié lùn réng xū xiàn dìng fàn wéi",
      [
        "Ngắt trước 但, giữ hai vế. 仍 réng có r và ng, khác 人 rén; 结论 jiélùn không đọc 结 thành jiē trong từ này.",
        "Pause before 但 and retain both clauses. 仍 réng has r and ng, distinct from 人 rén; 结 in 结论 is jié, not jiē.",
        "但前分组，保两面判断；仍réng的r与ng清楚，区别人rén；结论jiélùn的结读二声。",
      ],
    ],
    write: ["sentence", ["答卷者不代表全校学生。", "同题重做尚未证明迁移。"]],
    extraWriting: [
      [
        "Sửa tóm tắt báo cáo, phân biệt dữ liệu, giới hạn và đề nghị thử tiếp.",
        "Revise the summary, separating observations, limits and further piloting.",
        "修订摘要，区分资料、限制与继续试行建议。",
      ],
      "上月八十名自愿参加者中六十人填问卷，五十四人选有帮助，应准确称九成答卷者的体验，不能写全校九成能力提高。未答二十人仍未知，三句热情留言不代表一致意见，时段不便与速度过快也应进入改进分析，同时保护未同意公开者身份。前后练习同文章五题，第二次讲解后立即完成，分数变化可记录，却未分熟悉题目、记忆讲解与新任务迁移，也没有延迟证据或一致评分说明。因此不宜宣布长期因果效果或立即替代全校辅导。可保留体验反馈用于调整速度时段，继续小范围试行，并预先明确比较对象、任务、评分、随访与选择方式。资料有限不是全无价值，补二十份答卷也不解决自愿选择和重复题问题。最终摘要把观察、解释、建议分开，为每种结论说明指标、分母、时间边界。正面体验是可确认亮点，不必靠删负面反馈或夸大长期作用来宣传；以后若取得新文章、延迟表现与更合适比较，建议可再修订。研究设计名称也不能代替实施记录，应让读者知道还有哪些解释尚未被区分。",
    ],
    speak: [
      [
        "Giải thích ba bước vượt chứng cứ và đề xuất cách giữ phần dữ liệu hữu ích.",
        "Explain three overextensions and preserve the evidence's useful part.",
        "说明三层越界，并保留资料有用的部分。",
      ],
      "这份报告最重要的问题不是五十四除以六十算错，而是把比例的意思换了。问卷问有帮助，不能直接称能力提高；六十名答卷者不能代替全校；同题讲解后马上重做不能保证长期迁移。八十人又是自愿参加，候补者没有同指标资料，三句同意公开的热情留言也不证明大家一致希望扩大。复核应保留二十人未答与时段速度困难，保护姓名，不把沉默补成满意。不过我不会说非随机就所有资料无用，六十份体验仍有改组织价值，练习变化可在条件明确时如实描述。建议是有限继续、调速度并补评估，不是立即替代全校。后续要说清对象任务、评分随访与选择，设计名称不保证执行好。补足答卷只改善部分信息，自愿选择、重复与长期任务缺失仍在。审慎报告把观察解释建议分开，明确何种新证据能改变建议，使行动有条件也有复核，而不是要么绝不做事要么宣称效果已证。真正可宣传的亮点是确认的体验和改善线索，不需要把结论推到证据之外。每种资料应对应它真正回答的问题。",
    ],
    review: [
      "Nêu chỉ số, mẫu số, thời gian và một hành động dữ liệu hiện tại còn hỗ trợ được.",
      "Name the indicator, denominator, timeframe and one currently supported action.",
      "说出指标、分母、时间与现有资料仍能支持的一项行动。",
    ],
  },
  {
    title: [
      "Giữ lực yêu cầu khi đổi văn phong",
      "Preserving a request across registers",
      "语体变化中的请求力度",
    ],
    text: "以下为虚构展览小组的邮件、聊天与翻译讨论。来源甲，协调邮件：烦请各组于周三中午前提交图片说明终稿，以便当天下午排版。如预计无法按时完成，请于周二下班前告知缺项和可交时间；延期须经协调人确认。邮件没有要求今晚交稿，也未把迟交通知当成自动延期。来源乙，同事在聊天里转述：有空帮我把说明看一下，周三中午前发我就好；要是赶不上，周二先说一声，我们再和协调人确认。一位新成员把聊天译成完全自选的小帮忙，觉得有空就说明没有期限；另一位为了显得专业，改成所有组必须今晚提交，否则取消资格。两种译法都没有保住原来的安排。协调人没有授权取消资格，今晚也不是邮件时间；有空在同事请求里缓和关系，却不能单独抹掉随后明确的周三中午。聊天里的说一声比邮件简略，若对方第一次接触安排，还需要补清缺项、可交时间与确认人，不能依赖没看过的共同背景。\n\n安请大家分开看词面、交际行为与可执行条件。烦请语气客气，但在这封工作协调邮件中仍传达一个有期限的请求，不等于提问你愿不愿随便参加；就好降低负担感，也没有把终稿改成随便一个草稿。译者可以不用逐字保留礼貌词，却应保留谁交什么、给谁、何时、赶不上怎样处理以及谁能确认延期。若改写给熟悉项目的同事，可用简短聊天；发给首次合作的人则要把隐去的前提展开。安示范回复：我能周三上午交图片说明终稿；其中一张图的署名尚待核对，如周二下午仍未取得，会按邮件说明缺项与预计补交时间，请协调人确认处理。她没有把准备告知写成已经获准，也没为了表示诚意承诺自己控制不了的授权结果。另一个回复只说收到，大家都以为对方理解，但它不交代交付理解，关键项目可适度复述，免得表面客气掩盖不同理解。\n\n讨论随后转到跨语言表达。安说，英语里的一个问句形式也可能在具体关系中提出请求，汉语不用把它机械改成命令才显得有效；相反，也不能见到请、方便、可以就译成没有后果的任意选择。应查看全文、角色关系与后续条件，而不是从某个礼貌词推出所有情境的固定强度。若原信真正没有明确期限，译者应询问，不擅自补周三；本例期限已明确，也不该用文化差异当理由删去。正式语体可更清楚地列条件，口语可利用共享背景，但两者都能坚定或含糊，并不是正式必然更强、口语必然可忽略。最后大家对照两个改写版本，先找事实条件有没有变化，再看语气是否适合对象。生硬但准确的版本可调整词序和称呼，流畅却改了权限的版本必须先修含义。交际成功不只让译文听起来像本地人，还要让接收者据此作出的下一步与原安排一致。需要补解释时，可以另加清楚标记的说明，不把译者自己的处罚、承诺或延期决定混进原发信人的话。这样既保住关系上的礼貌，也保住对时间、交付与责任的共同理解，给首次合作的读者留下核对条件的路径。",
    vi: "Sau đây là email, tin nhắn và thảo luận dịch thuật hư cấu của nhóm triển lãm. Nguồn A là email điều phối: kính nhờ các nhóm nộp bản cuối chú thích ảnh trước trưa thứ Tư để dàn trang chiều hôm đó. Nếu dự kiến không kịp, hãy báo phần còn thiếu và thời gian có thể giao trước cuối giờ làm thứ Ba; gia hạn phải được người điều phối xác nhận. Email không đòi nộp tối nay và không coi báo trễ là tự động được gia hạn. Nguồn B là lời đồng nghiệp nhắn lại: lúc tiện xem giúp phần chú thích, gửi mình trước trưa thứ Tư là được; nếu không kịp thì thứ Ba báo trước, rồi cùng xác nhận với người điều phối. Thành viên mới dịch thành việc giúp nhỏ hoàn toàn tùy chọn, nghĩ lúc tiện nghĩa là không có hạn. Người khác muốn nghe chuyên nghiệp lại đổi thành mọi nhóm phải nộp tối nay, nếu không sẽ bị loại. Cả hai đều làm mất sắp xếp gốc. Người điều phối không trao quyền loại ai, tối nay không phải thời hạn trong email. Cụm lúc tiện làm mềm quan hệ trong lời nhờ đồng nghiệp, nhưng không tự xóa hạn trưa thứ Tư ngay sau đó. Báo một tiếng trong tin nhắn ngắn hơn email; nếu người nhận lần đầu biết việc, cần nói rõ phần thiếu, thời gian giao và người xác nhận, không dựa vào bối cảnh chung họ chưa biết.\n\nAn đề nghị tách mặt chữ, hành động giao tiếp và điều kiện thực hiện. Cụm kính nhờ có giọng lịch sự nhưng trong email điều phối công việc này vẫn là lời yêu cầu có hạn, không phải hỏi có muốn tham gia tùy thích không. Cụm là được giảm cảm giác gánh nặng, cũng không biến bản cuối thành bản nháp bất kỳ. Người dịch không cần giữ từng chữ lịch sự nhưng phải giữ ai giao gì, cho ai, khi nào, không kịp thì xử lý thế nào và ai xác nhận gia hạn. Có thể nhắn ngắn với đồng nghiệp quen dự án; người mới hợp tác cần được giải thích tiền đề bị lược. An minh họa câu trả lời: tôi có thể giao bản cuối sáng thứ Tư; tên tác giả một ảnh còn chờ đối chiếu, nếu chiều thứ Ba vẫn chưa có sẽ báo phần thiếu và dự kiến bổ sung theo email, nhờ người điều phối xác nhận hướng xử lý. Cô không đổi chuẩn bị báo thành đã được cho phép, cũng không vì tỏ thành ý mà hứa kết quả cấp phép ngoài quyền kiểm soát. Một người chỉ trả lời đã nhận khiến ai cũng tưởng họ hiểu, nhưng không thể hiện đã hiểu sản phẩm giao ra sao. Với việc quan trọng, nhắc lại vừa đủ có thể tránh sự lịch sự bề ngoài che đi cách hiểu khác nhau.\n\nNhóm chuyển sang diễn đạt giữa các ngôn ngữ. An nói một câu hỏi tiếng Anh cũng có thể là lời yêu cầu trong quan hệ cụ thể; không cần máy móc đổi thành mệnh lệnh tiếng Trung mới có hiệu lực. Ngược lại, không thể cứ thấy xin, tiện, có thể là dịch thành lựa chọn tùy ý không hệ quả. Cần đọc toàn văn, quan hệ vai trò và điều kiện sau đó, thay vì suy ra sức nặng cố định cho mọi tình huống từ một từ lịch sự. Nếu thư gốc thực sự chưa nêu hạn, người dịch nên hỏi, không tự thêm thứ Tư; ví dụ này đã rõ hạn nên cũng không lấy khác biệt văn hóa làm cớ xóa đi. Văn phong trang trọng có thể liệt kê điều kiện rõ, khẩu ngữ dùng bối cảnh chung, nhưng cả hai đều có thể dứt khoát hoặc mơ hồ. Không phải trang trọng luôn mạnh hơn, khẩu ngữ luôn có thể bỏ qua. Cuối cùng, mọi người đối chiếu hai bản viết lại: kiểm tra điều kiện thực tế có đổi không trước, rồi xét giọng có hợp người nhận không. Bản cứng nhưng đúng có thể sửa thứ tự từ và cách xưng hô; bản trôi chảy mà đổi thẩm quyền phải sửa nghĩa trước. Giao tiếp thành công không chỉ nghe như người địa phương mà còn giúp người nhận hành động tiếp phù hợp sắp xếp gốc. Nếu cần giải thích, có thể thêm ghi chú được đánh dấu rõ, không trộn hình phạt, cam kết hoặc quyết định gia hạn của người dịch vào lời người gửi. Như vậy giữ được cả lịch sự trong quan hệ lẫn cách hiểu chung về thời gian, sản phẩm và trách nhiệm, giúp người mới hợp tác có đường đối chiếu điều kiện.",
    en: "These are fictional exhibition-team emails, chats and translation discussions. Source A, a coordination email, politely requests final image captions by Wednesday noon for layout that afternoon. Anyone expecting delay must report missing items and a feasible delivery time by Tuesday's close of work. Extensions require the coordinator's confirmation. It neither demands tonight's delivery nor treats notice of delay as automatic extension. Source B, a colleague's chat, asks for a look at the captions when convenient, with delivery by Wednesday noon; if that is impossible, say so on Tuesday and confirm with the coordinator. A new member translates this as an entirely optional favor, assuming convenience means no deadline. Another seeks professionalism by demanding submission tonight on pain of disqualification. Both lose the arrangement. No disqualification power was authorized, and tonight is not the stated deadline. The convenience phrase softens a colleague's request without erasing the subsequent explicit time. The chat's say something is abbreviated: a first-time recipient needs missing items, feasible timing and the confirming role explained, rather than presumed shared background.\n\nAn separates wording, communicative action and operational conditions. The courteous opening still conveys a timed work request in this coordination email, not an invitation to participate whenever desired. The phrase that will do reduces the burden without changing final captions into any draft. Translators need not retain politeness word for word, but should preserve who submits what, to whom, when, how delay is handled and who can confirm extension. Familiar colleagues may receive a brief chat; new collaborators need omitted premises expanded. An models a reply promising Wednesday-morning final captions, identifying one image credit awaiting verification and stating that, if unresolved Tuesday afternoon, missing information and expected completion will be reported for the coordinator to confirm handling. Planned notification is not already permission, and sincerity cannot justify promising an authorization outside one's control. Another reply merely acknowledges receipt. That does not show the understood deliverable. Proportionate restatement in an important task can prevent surface politeness from hiding incompatible interpretations.\n\nThe group turns to cross-language expression. An notes that an English question may perform a request in a particular relationship; Chinese need not mechanically turn it into an order to be effective. Conversely, please, convenient and can do not invariably mean consequence-free choice. Inspect the full message, roles and subsequent conditions rather than assigning universal force to one courtesy word. If the original truly lacks a deadline, ask instead of inventing Wednesday. Here the deadline is explicit and cannot be removed under a cultural-difference rationale. Formal language can list conditions, and conversation can rely on shared context, but either may be firm or vague. Formality is not necessarily stronger, nor speech necessarily ignorable. Compare factual conditions before audience suitability. An accurate but stiff version can adjust order and address; a fluent version altering authority needs semantic repair first. Successful communication lets recipients act consistently with the original arrangement, beyond sounding locally natural. Any added explanation should be marked separately, not blend the translator's penalties, promises or extension decisions into the sender's words. This retains relational courtesy and shared understanding of time, delivery and responsibility, giving first-time collaborators a way to check the conditions.",
    objectives: [
      [
        "Giữ hành động giao tiếp và điều kiện khi đổi văn phong.",
        "Preserve communicative action and conditions across registers.",
        "改变语体时保留交际行为与执行条件。",
      ],
      [
        "Phân biệt lịch sự, hạn nộp và thẩm quyền gia hạn.",
        "Distinguish courtesy, deadline and extension authority.",
        "区分礼貌、期限与延期权限。",
      ],
    ],
    points: [
      p(
        [
          "Từ lịch sự không tự xóa điều kiện",
          "Courtesy does not erase conditions",
          "礼貌不抹条件",
        ],
        [
          "Trong bối cảnh email này, 烦请 và 有空 làm mềm lời nhờ nhưng hạn trưa thứ Tư vẫn rõ. Không suy ra mọi cách dùng 有空 đều có cùng lực; phải đọc cả câu, vai trò và điều kiện sau đó.",
          "Here 烦请 and 有空 soften a request while Wednesday noon remains explicit. This does not assign every use of 有空 the same force: read the full sentence, roles and following conditions.",
          "本例烦请、有空缓和请求，周三中午仍是明确期限。不是说有空在所有情境中力度相同，应结合全文、角色和后续条件。",
        ],
        [
          [
            "有空帮我看一下，周三中午前发我。",
            "yǒu kòng bāng wǒ kàn yí xià zhōu sān zhōng wǔ qián fā wǒ",
            "Lúc tiện xem giúp, gửi mình trước trưa thứ Tư.",
            "Please look when convenient and send it by Wednesday noon.",
          ],
          [
            "客气表达没有取消交付期限。",
            "kè qi biǎo dá méi yǒu qǔ xiāo jiāo fù qī xiàn",
            "Cách nói lịch sự chưa hủy hạn giao.",
            "Courteous phrasing has not cancelled the delivery deadline.",
          ],
        ],
      ),
      p(
        [
          "Thông báo khác được phép",
          "Notification is not permission",
          "告知与获准有别",
        ],
        [
          "Báo thiếu và thời gian dự kiến là nghĩa vụ giao tiếp trước khi người điều phối xác nhận. Bản dịch không được thêm hình phạt, đẩy hạn sớm hoặc hứa cấp phép. Người mới cần đủ tiền đề dù tin nhắn với người quen có thể ngắn.",
          "Reporting missing items and expected timing precedes the coordinator's decision. A translation cannot invent penalties, advance the deadline or promise authorization. New recipients need premises that familiar colleagues may omit.",
          "告知缺项与预计时间在协调人确认之前，不是已获延期。译文不能加处罚、提前期限或承诺授权；新成员须补全熟人聊天可省的前提。",
        ],
        [
          [
            "我会告知缺项，请协调人确认。",
            "wǒ huì gào zhī quē xiàng qǐng xié tiáo rén què rèn",
            "Tôi sẽ báo phần thiếu, nhờ người điều phối xác nhận.",
            "I will report missing items and ask the coordinator to confirm.",
          ],
          [
            "通知迟交不等于自动延期。",
            "tōng zhī chí jiāo bù děng yú zì dòng yán qī",
            "Báo nộp muộn không đồng nghĩa tự động gia hạn.",
            "Notice of delay does not mean automatic extension.",
          ],
        ],
      ),
    ],
    vocabulary: [
      ["语体", "yǔ tǐ", "văn phong", "register", "不同使用场合的表达风格"],
      ["烦请", "fán qǐng", "kính nhờ", "courteously request", "客气提出请求"],
      ["协调", "xié tiáo", "điều phối", "coordinate", "安排各方配合"],
      [
        "终稿",
        "zhōng gǎo",
        "bản cuối",
        "final draft",
        "完成修改准备交付的稿件",
      ],
      ["排版", "pái bǎn", "dàn trang", "layout", "安排文字图片版面"],
      ["缺项", "quē xiàng", "phần còn thiếu", "missing item", "尚未具备的项目"],
      ["延期", "yán qī", "gia hạn", "extension", "把期限向后调整"],
      ["获准", "huò zhǔn", "được cho phép", "be authorized", "得到批准"],
      ["权限", "quán xiàn", "thẩm quyền", "authority", "能够决定的范围"],
      ["缓和", "huǎn hé", "làm dịu", "soften", "降低紧张或生硬程度"],
      ["前提", "qián tí", "tiền đề", "premise", "理解或行动所依据的先决条件"],
      ["署名", "shǔ míng", "ghi tên tác giả", "credit", "写明作者名字"],
      ["复述", "fù shù", "nhắc lại", "restate", "用自己的话再说一遍"],
      ["含糊", "hán hu", "mơ hồ", "vague", "不够清楚明确"],
      ["生硬", "shēng yìng", "cứng nhắc", "stiff", "表达不自然灵活"],
      ["交付", "jiāo fù", "bàn giao", "deliver", "按安排提供成果"],
    ],
    questions: [
      {
        ...c(
          "听邮件，终稿原定何时提交？",
          ["周三中午前", "今晚", "周二早上前", "完全没有期限"],
          0,
          "周二是预计迟交的告知时间，不是终稿原期限。",
        ),
        skill: "listening",
      },
      c(
        "延期需要谁确认？",
        ["协调人", "任何转发聊天的人", "只要自己告知即生效", "所有观众投票"],
        0,
        "通知与确认是不同动作。",
      ),
      c(
        "聊天里的有空在本例能推出什么？",
        [
          "请求较缓和，后面期限仍有效",
          "所有期限被取消",
          "今晚必须交",
          "不交自动取消资格",
        ],
        0,
        "结合随后明确期限，不从单个礼貌词作绝对规则。",
      ),
      c(
        "给新成员转述时应补清什么？",
        [
          "缺项、可交时间与确认人",
          "译者自创处罚",
          "保证所有署名已授权",
          "未经询问缩短一天",
        ],
        0,
        "不要假定对方拥有熟人共享的背景。",
      ),
      c(
        "安回复中哪项边界正确？",
        [
          "待核署名先说明，处理仍请协调人确认",
          "已保证延期获准",
          "承诺控制他人的授权",
          "把终稿改成随便草稿",
        ],
        0,
        "诚意不能制造权限或未得同意。",
      ),
      c(
        "怎样评估两个改写版本？",
        [
          "先核条件与权限，再调对象合适的语气",
          "只要顺口就可改期限",
          "正式一定比口语强",
          "所有问句都只是闲聊",
        ],
        0,
        "保交际行为与执行条件，语气随后可优化。",
      ),
      t(
        "补全表示获得许可的词：获___。答案限一个汉字。",
        "准",
        "告知不等于这个状态，需有权者确认。",
      ),
    ],
    sound: [
      "客气的请求仍然可以带有明确期限。",
      "kè qi de qǐng qiú réng rán kě yǐ dài yǒu míng què qī xiàn",
      [
        "客气 kèqi có 气 nhẹ; 请求 qǐngqiú giữ ng ở 请 và q bật hơi ở hai âm. Nhấn 明确期限 chứ không kéo mọi âm ngang nhau.",
        "Keep 气 light in 客气 kèqi. 请求 qǐngqiú retains ng in 请 and aspirated q in both syllables. Stress the explicit deadline, not every syllable equally.",
        "客气kèqi的气轻读；请求qǐngqiú的请保ng，两音节q送气。突出明确期限，不把每字等重。",
      ],
    ],
    extraSound: [
      "告知预计时间，并不表示已经获准延期。",
      "gào zhī yù jì shí jiān bìng bù biǎo shì yǐ jīng huò zhǔn yán qī",
      [
        "Ngắt sau 时间 rồi nhấn 并不表示. 获准 huòzhǔn giữ huò và zh khác nhau, 延期 yánqī có n rồi q bật hơi.",
        "Pause after 时间 and stress 并不表示. Keep huò and retroflex zh distinct in 获准; 延期 yánqī has n followed by aspirated q.",
        "时间后分组，突出并不表示；获准huòzhǔn的huò与翘舌zh分清，延期yánqī保n韵尾与q送气。",
      ],
    ],
    write: ["sentence", ["告知不等于获准延期。", "客气没有取消原定期限。"]],
    extraWriting: [
      [
        "Viết lại yêu cầu cho người mới rồi giải thích điều kiện được giữ.",
        "Rewrite the request for a newcomer and explain the retained conditions.",
        "向新成员改写请求，并说明保留的条件。",
      ],
      "请各组周三中午前提交图片说明终稿，供当天下午排版；若预计不能完成，请在周二下班前说明缺项与可交时间，延期由协调人确认。这是给新成员的完整转述，保了对象、交付物、期限、迟交告知和确认人，不增加今晚或取消资格。聊天有空帮我看一下可以缓和同事关系，但随后周三中午并未消失，就好也不把终稿降为任意草稿。新成员没有共享背景，所以把说一声展开为具体告知内容。正式邮件的烦请仍是本场景的工作请求，不宜译成完全自选；也不必为有效而变成生硬命令。若回复，可写我能周三上午交，署名待核，周二仍未解决会按要求报缺项与时间，请协调人确认，不写已经获延期。改语体应先核事实条件与权限，再调称呼词序。原信若无期限应询问，本例已明示便不能借文化差异删掉。追加说明要标明，不能把译者自己的承诺放进发信人话里。这样既保礼貌，也让接收者按原安排采取行动，不以流畅或专业外观掩盖责任变化。关键安排适度复述，也能使对方发现并及时纠正不同理解，避免只有收到的表面一致。",
    ],
    speak: [
      [
        "Giải thích vì sao hai bản dịch đều sai rồi trình bày lời nhắn phù hợp.",
        "Explain why both translations fail, then give an appropriate message.",
        "说明两种译法为何失真，再给合适转述。",
      ],
      "第一种把有空译成完全自选，删了后面周三中午的明确期限；第二种为显专业加今晚与取消资格，也没有原信根据。邮件烦请和聊天就好都能缓和关系，不自动改变交付内容与权限。原安排是各组交图片说明终稿，周三中午前，下午排版；预计迟交周二下班前说缺项和可交时间，延期仍请协调人确认。熟人聊天可短，新成员应补全这些前提，不假设他看过邮件。我会礼貌完整转述，而非靠命令口气提高有效性。回复可说明能交时间及待核署名，若仍缺按要求报，请确认，不能把准备通知写成已经获准。也不能概括所有正式更强、口语更弱，要结合全文角色与后续条件。遇到原文没给的期限应问，本例既明确就保住。准确但生硬可以调词序称呼，流畅却改权限先修含义。成功不是仅像本地表达，而是让接收者理解同样的下一步。必要附注应单独标记，让读者分清解释与原发信人的承诺，不让礼貌或文化说明成为新增处罚的借口。关键安排可适度复述来核对，不用一句收到掩盖理解差别。",
    ],
    review: [
      "Nhắc lại ai giao gì, hạn nào, khi chậm phải báo gì và ai xác nhận.",
      "Recall who delivers what, the deadline, delay notice and confirming authority.",
      "复述谁交什么、期限、迟交告知内容与确认权限。",
    ],
  },
  {
    title: [
      "Bản tin ghi ngày, hồi ức giữ tiếng còi",
      "A dated report and a remembered whistle",
      "有日期的报道与记忆里的汽笛",
    ],
    text: "以下地点、人物、报道与回忆均为虚构，用于比较叙述方法，不是地方史资料。来源甲，岚溪镇旧报抄件：一九八四年十月十二日，旧站仓库改成阅览室试开门，登记入内二十六人。四家店铺借出桌椅，管理人员说，今后拟每周开放三天，藏书将逐步增加。报道配图里有几个成年人坐在窗边，但没有写他们的职业、识字程度或参加原因，也没有后续开放记录。来源乙，三十年后许宁的回忆：那年大雪后，父亲牵我去站旁，全镇的人好像都来了。桐油味从新擦的桌沿浮起来，汽笛一响，我把握紧的手松开。父亲把一本薄书递给我，说，里面也有路。我多年后才知道，他那天看了很久的不是书页，而是封面；至于为什么，我再也没来得及问。许宁随后写，那是镇上第一间给所有人平等读书的地方，开门那天改变了一代人的命运。编者想用回忆中的大雪把开门日期改成十一月，又打算用报道的登记数证明全镇只有二十六名读者。\n\n安把两种材料放在一起，先不急着判谁更真。报道的日期与登记数是其明确记录，但登记入内不必等于全部使用者，更不是全镇读者总数；拟开放三天是当时计划，不证明此后始终执行。回忆中的好像提示儿童视角的拥挤感，不是人口普查，不能删成全镇都参加的事实。大雪可能关联另一次到访，日期记忆也可能移动；目前没有其他材料，不应只因画面鲜明就直接改报道日期，也不凭报道有日期便宣布许宁所有感受虚假。桐油味、汽笛与松手让读者进入童年身体经验，父亲的里面也有路把书与离开、选择联系起来。封面而非书页的回看增加成年后的疑问，却没有证明父亲不识字或已决定远行；作者自己写没来得及问，正限制了我们替他回答。\n\n两人再检查回忆后段的历史性判断。第一间、所有人平等、改变一代都超出眼前的个体场景，需要不同范围的资料：此前有没有其他阅读空间，谁能进入、谁被实际排除，哪些人的经历发生什么变化。四店借椅可说明具体支持，不能自动推出全镇自发一致，更不能抹掉未被报道者的贡献。档案没有写某类人的声音，可能与记录目的或保存情况有关，不应未经证据断定蓄意删除；但缺声本身也提醒研究者继续寻找材料。安建议编辑保留回忆的好像、气味、问而未答和时间距离，另注与报载日期尚未对应，不把它压成冷硬年表。历史叙述则把确定、计划、推测与缺口分开，引用回忆时说明讲述时间及视角，不能把抒情句换一个客观口气就当成证实。两种写法可以互补：报纸提供当时记录的开门条件，回忆提示一个孩子怎样感受空间和父亲，后者也能提出档案没回答的问题。互补不是把相同处都加粗、不同处悄悄删掉；矛盾与沉默本来就是后续核查的入口。最终展板写清两种来源各说了什么、仍需核对什么，让读者既能听见个人声音，也知道从声音走到公共历史判断还需要哪些桥梁，不同材料的限制也应在展板上清楚标明。",
    vi: "Địa điểm, nhân vật, bản tin và hồi ức sau đây đều hư cấu, nhằm so sánh cách kể, không phải tư liệu lịch sử địa phương. Nguồn A là bản chép báo cũ thị trấn Lam Khê: ngày 12 tháng 10 năm 1984, kho ga cũ được đổi thành phòng đọc và mở thử, ghi nhận hai mươi sáu người đăng ký vào. Bốn cửa hàng cho mượn bàn ghế. Người quản lý nói dự định mở ba ngày mỗi tuần và tăng sách dần. Ảnh có vài người lớn ngồi cạnh cửa sổ nhưng không nêu nghề, khả năng đọc viết hoặc lý do đến, cũng không có hồ sơ hoạt động về sau. Nguồn B là hồi ức Hứa Ninh kể ba mươi năm sau: sau trận tuyết lớn năm ấy, cha dắt tôi đến cạnh ga; dường như cả thị trấn đều đến. Mùi dầu trẩu thoảng từ mép bàn mới lau; còi tàu vang, tôi buông bàn tay đang nắm chặt. Cha đưa cuốn sách mỏng, nói trong này cũng có đường. Nhiều năm sau tôi mới biết hôm ấy ông nhìn rất lâu vào bìa chứ không phải trang sách; vì sao thì tôi không còn kịp hỏi. Hứa Ninh tiếp rằng đó là phòng đọc đầu tiên cho mọi người đọc bình đẳng, ngày mở cửa thay đổi số phận cả một thế hệ. Biên tập viên muốn dựa vào tuyết trong hồi ức để đổi ngày mở cửa thành tháng Mười Một, rồi dùng số đăng ký trong báo chứng minh toàn thị trấn chỉ có hai mươi sáu người đọc.\n\nAn đặt hai nguồn cạnh nhau, chưa vội phán ai thật hơn. Ngày và số đăng ký là điều bản tin ghi rõ, nhưng đăng ký vào không nhất thiết bằng toàn bộ người sử dụng, càng không phải tổng người đọc của thị trấn. Dự định mở ba ngày là kế hoạch lúc ấy, không chứng minh sau đó luôn thực hiện. Dường như trong hồi ức gợi cảm giác đông đúc qua mắt trẻ nhỏ, không phải điều tra dân số; không thể xóa nó thành sự thật mọi người đều dự. Tuyết có thể thuộc lần đến khác, ký ức thời gian cũng có thể dịch chuyển. Chưa có nguồn khác thì không nên vì hình ảnh sống động mà sửa ngay ngày báo, cũng không vì báo có ngày mà gọi mọi cảm giác của Hứa Ninh là giả. Mùi dầu, còi tàu và động tác buông tay đưa người đọc vào trải nghiệm thân thể tuổi thơ. Câu trong này cũng có đường nối sách với ra đi và lựa chọn. Việc nhìn lại bìa thay vì trang sách thêm câu hỏi của người trưởng thành, nhưng chưa chứng minh cha không biết chữ hoặc quyết đi xa. Chính câu chưa kịp hỏi của tác giả giới hạn việc chúng ta trả lời thay.\n\nHai người xem tiếp nhận định mang tính lịch sử ở cuối hồi ức. Đầu tiên, mọi người bình đẳng và thay đổi cả thế hệ vượt khỏi cảnh cá nhân trước mắt, cần tư liệu tương ứng: trước đó có không gian đọc khác không, ai được vào và ai thực tế bị loại, đời những người nào thay đổi ra sao. Bốn cửa hàng cho mượn ghế cho thấy hỗ trợ cụ thể, không tự chứng minh toàn thị trấn nhất trí tự nguyện, cũng không xóa đóng góp của người báo không nhắc. Hồ sơ thiếu tiếng nói một nhóm có thể do mục đích ghi chép hoặc tình trạng lưu giữ, chưa thể kết luận cố ý xóa; nhưng thiếu vắng ấy vẫn nhắc nhà nghiên cứu tìm thêm. An đề nghị giữ dường như, mùi, câu hỏi chưa trả lời và khoảng cách thời gian trong hồi ức, chú thích riêng rằng chưa đối chiếu được với ngày đăng báo, không ép thành niên biểu khô cứng. Tường thuật lịch sử cần tách điều xác định, kế hoạch, suy đoán và chỗ trống; trích hồi ức phải nêu thời điểm kể cùng góc nhìn, không chỉ đổi câu trữ tình sang giọng khách quan là coi đã chứng thực. Hai cách kể bổ sung nhau: báo ghi điều kiện mở cửa đương thời, hồi ức cho thấy đứa trẻ cảm nhận không gian và cha, đồng thời đặt câu hỏi hồ sơ chưa đáp. Bổ sung không phải tô đậm chỗ giống rồi lặng lẽ xóa chỗ khác. Mâu thuẫn và im lặng là lối vào cho rà soát tiếp. Bảng triển lãm cuối ghi rõ mỗi nguồn nói gì và còn phải kiểm gì, giúp độc giả vừa nghe tiếng nói cá nhân vừa biết cần nối thêm những gì trước khi từ tiếng nói ấy đi đến nhận định lịch sử chung. Giới hạn từng loại tư liệu cũng cần được ghi rõ trên bảng.",
    en: "The places, people, report and recollection are fictional, for comparing narration rather than documenting local history. Source A copies an old Lanxi town newspaper: on October 12, 1984, an old station warehouse became a trial reading room, registering twenty-six entrants. Four shops lent furniture. Management planned three opening days a week and gradual additions to the books. A photograph shows adults beside a window but identifies neither occupation, literacy nor reasons for attending; no later opening records accompany it. Source B is Xu Ning's recollection thirty years later: after heavy snow, Father led me near the station; it seemed the whole town was there. Tung-oil scent rose from a freshly wiped table. A train whistle sounded, and I loosened my tightly held hand. Father offered a thin book, saying there were roads inside too. Years later I realized he had watched its cover, not its pages; I never had time to ask why. Xu then calls it the first place offering equal reading to everyone, whose opening changed a generation's fate. An editor wants the snow to move the opening to November and the registration figure to prove the town had only twenty-six readers.\n\nAn compares without immediately ranking one source as truer. The report explicitly records date and registrations, but registered entrants need not equal all users, much less every reader in town. Planned opening days do not establish continued operation. Seemed marks childhood perception of a crowd, not a census; removing it manufactures universal attendance. Snow could belong to another visit, or temporal memory could have shifted. Without other material, vividness cannot change the reported date, nor a printed date invalidate every remembered feeling. Scent, whistle and loosening hands convey bodily childhood experience. Roads inside connects books with departure and choice. The adult distinction between cover and pages raises questions without proving illiteracy or an intention to leave. Never having asked expressly limits readers' answers on the father's behalf.\n\nThe later historical claims require broader evidence. First, equal access for everyone and a changed generation exceed the individual scene: were there earlier reading spaces, who could enter, who was excluded in practice and whose experiences changed how? Four shops lending chairs show specific support, not unanimous town-wide initiative or the absence of unreported contributions. Missing voices may reflect recording purposes or preservation, rather than proven deliberate erasure; absence still directs further inquiry. An recommends retaining seemed, scent, unanswered questions and temporal distance, separately noting the unresolved relationship to the reported date instead of flattening memory into a chronology. Historical narration should distinguish established facts, plans, conjectures and gaps, identifying a recollection's telling date and viewpoint. A lyrical sentence does not become corroborated by adopting an objective tone. The sources can complement each other: contemporary opening conditions and a child's experience of space and father, including questions the archive leaves unanswered. Complementarity cannot mean highlighting agreement while silently deleting differences. Contradictions and silences invite further checks. The final display states what each source says and what remains to verify, allowing personal voices to be heard while showing the bridges still needed before making public historical judgments. The display should also identify each type of material's limits.",
    objectives: [
      [
        "So sánh phạm vi chứng cứ của bản tin và hồi ức.",
        "Compare the evidential scope of a report and a recollection.",
        "比较报道与回忆的证据范围。",
      ],
      [
        "Giữ giọng hồi ức mà không biến nó thành sự thật công cộng chưa xác nhận.",
        "Retain a recollection's voice without inventing public historical certainty.",
        "保留回忆声音，不制造未经确认的公共历史定论。",
      ],
    ],
    points: [
      p(
        [
          "Góc nhìn có dấu hiệu ngôn ngữ",
          "Viewpoint has linguistic markers",
          "视角有语言标记",
        ],
        [
          "好像, mùi và tiếng còi đặt người đọc trong cảm giác tuổi thơ; 没来得及问 giữ câu hỏi chưa đáp. Không xóa các dấu hiệu ấy để biến đám đông thành toàn dân hoặc cái bìa thành bằng chứng cha không biết chữ.",
          "Seemed, scent and whistle locate childhood perception; never having asked retains an open question. Removing these markers converts a crowd into a census or a cover into unsupported proof of illiteracy.",
          "好像、气味、汽笛构成儿童感受，没来得及问保留未答问题。不能删标记，把拥挤变普查，或把封面变父亲不识字的证明。",
        ],
        [
          [
            "好像都来了，不是全镇都参加。",
            "hǎo xiàng dōu lái le bú shì quán zhèn dōu cān jiā",
            "Dường như đều đến không phải cả thị trấn đều tham dự.",
            "It seemed everyone came is not town-wide attendance.",
          ],
          [
            "没来得及问，限制了替他回答。",
            "méi lái de jí wèn xiàn zhì le tì tā huí dá",
            "Chưa kịp hỏi giới hạn việc trả lời thay ông.",
            "Never having asked limits answering for him.",
          ],
        ],
      ),
      p(
        ["Hồ sơ cũng có phạm vi", "Records also have scope", "档案也有边界"],
        [
          "Bản tin ghi đăng ký và kế hoạch, không tự chứng minh toàn bộ người dùng hoặc vận hành về sau. Nhận định đầu tiên, bình đẳng, cả thế hệ cần nguồn khác. Thiếu tiếng nói gợi tìm tiếp nhưng chưa xác nhận cố ý xóa.",
          "The report records registrations and plans, not automatically all users or later operation. First, equality and a generation require other sources. Missing voices invite inquiry without proving deliberate deletion.",
          "报道记登记与计划，不自动证明全部使用者或以后执行。第一、平等、一代需别种资料；缺声提示继续找，不直接证明蓄意删除。",
        ],
        [
          [
            "拟每周开放三天，仍只是当时计划。",
            "nǐ měi zhōu kāi fàng sān tiān réng zhǐ shì dāng shí jì huà",
            "Dự định mở ba ngày mỗi tuần vẫn chỉ là kế hoạch khi đó.",
            "Three planned opening days remain an intention at that time.",
          ],
          [
            "互补不是把矛盾悄悄删去。",
            "hù bǔ bú shì bǎ máo dùn qiāo qiāo shān qù",
            "Bổ sung nhau không phải lặng lẽ xóa mâu thuẫn.",
            "Complementing is not silently deleting contradictions.",
          ],
        ],
      ),
    ],
    vocabulary: [
      ["回忆", "huí yì", "hồi ức", "recollection", "对过去经历的回想"],
      ["抄件", "chāo jiàn", "bản chép", "transcription", "从原件抄录的文本"],
      ["仓库", "cāng kù", "nhà kho", "warehouse", "储存物品的场所"],
      ["阅览室", "yuè lǎn shì", "phòng đọc", "reading room", "供人阅读的空间"],
      ["桐油", "tóng yóu", "dầu trẩu", "tung oil", "故事里擦桌留下气味的油"],
      ["汽笛", "qì dí", "còi tàu", "train whistle", "火车发声装置的声音"],
      ["封面", "fēng miàn", "bìa sách", "cover", "书的外面一页"],
      ["登记", "dēng jì", "đăng ký", "register", "把有关信息记录下来"],
      ["拟", "nǐ", "dự định", "plan to", "准备打算"],
      ["普查", "pǔ chá", "điều tra toàn bộ", "census", "对全部对象进行调查"],
      ["年表", "nián biǎo", "niên biểu", "chronology", "按年代排列的记录"],
      ["缺口", "quē kǒu", "chỗ trống", "gap", "尚未补足的部分"],
      ["蓄意", "xù yì", "cố ý", "deliberately", "事先有意安排"],
      ["抒情", "shū qíng", "trữ tình", "lyrical expression", "表达感情"],
      ["互补", "hù bǔ", "bổ sung nhau", "complement", "相互补充"],
      ["核查", "hé chá", "kiểm tra xác minh", "verify", "检查事实与依据"],
    ],
    questions: [
      {
        ...c(
          "听报道，登记入内多少人？",
          ["二十六人", "全镇所有人", "四个人", "三十万人"],
          0,
          "四是借家具的店铺数，登记数不是全镇读者总数。",
        ),
        skill: "listening",
      },
      c(
        "回忆的好像有什么作用？",
        [
          "标记儿童对拥挤的感受",
          "证明全镇人口全到",
          "证明报纸一定造假",
          "保证日期精确",
        ],
        0,
        "保留感受和视角，不冒充人口事实。",
      ),
      c(
        "父亲看封面能直接证明什么？",
        [
          "回忆如此描述，但原因仍未答",
          "父亲必定不识字",
          "他已决定远行",
          "所有成年人都不读书",
        ],
        0,
        "没来得及问限制替人物补答案。",
      ),
      c(
        "拟每周开放三天属于什么？",
        [
          "当时的计划",
          "此后三十年执行证明",
          "全代命运统计",
          "全镇一致决定的证据",
        ],
        0,
        "计划与实施记录不能混同。",
      ),
      c(
        "怎样处理大雪与报道日期的关系？",
        [
          "标明尚未对应并寻找其他材料",
          "因鲜明直接改十一月",
          "宣布所有感受虚假",
          "删掉一方免矛盾",
        ],
        0,
        "目前资料不足以直接确定哪个日期或到访。",
      ),
      c(
        "两种叙述怎样互补？",
        [
          "保各自范围、声音与矛盾，提出待查问题",
          "将抒情换客观口气即证实",
          "把第一间等大判断全接收",
          "无记录者必遭故意删除",
        ],
        0,
        "从个体声音走向公共判断还需相应范围的证据。",
      ),
      t(
        "完成表示各取所长、彼此完善的词：互___。答案限一个汉字。",
        "补",
        "保不同来源的范围，不能靠删差异制造一致。",
      ),
    ],
    sound: [
      "回忆保留个人声音，历史判断仍需核查。",
      "huí yì bǎo liú gè rén shēng yīn lì shǐ pàn duàn réng xū hé chá",
      [
        "Ngắt sau 声音. 核查 héchá có h rồi ch bật hơi; 历史 lìshǐ giữ sh quặt lưỡi, đừng đọc thành x.",
        "Pause after 声音. 核查 héchá has h then aspirated ch; keep the retroflex sh in 历史 lìshǐ rather than x.",
        "声音后停顿；核查héchá的h与送气ch分清，历史lìshǐ保持翘舌sh，不换成x。",
      ],
    ],
    extraSound: [
      "当时的计划不等于后来始终得到执行。",
      "dāng shí de jì huà bù děng yú hòu lái shǐ zhōng dé dào zhí xíng",
      [
        "Nhấn 不等于; 始终 shǐzhōng có sh rồi zh không bật hơi. 执行 zhíxíng giữ ng cuối 行; 的 de nhẹ.",
        "Stress 不等于. 始终 shǐzhōng has sh then unaspirated zh. Preserve final ng in 执行 zhíxíng and keep 的 de light.",
        "突出不等于；始终shǐzhōng的sh与不送气zh分清，执行zhíxíng保行的ng，的de轻读。",
      ],
    ],
    write: ["sentence", ["当时计划不等于后来执行。", "好像保留了儿童的感受。"]],
    extraWriting: [
      [
        "Viết chú giải triển lãm, giữ khác biệt giữa hai nguồn và điều chưa biết.",
        "Write a display note preserving source differences and unknowns.",
        "写展板说明，保留来源差异与未知。",
      ],
      "旧报抄件记一九八四年十月十二日试开阅览室，二十六人登记，四家店借家具，拟每周开三天。这些是当时报载，不等于全镇只有二十六名读者或以后始终三天。许宁三十年后回想雪后随父亲到场，好像全镇都来，桐油与汽笛、松手和封面使儿童经验与成年疑问交叠。好像不应删成普查事实，父亲看封面也未证不识字，作者未及问原因。雪与报载日期尚未对应，可是另次到访或记忆变化，需要其他材料，不能因一方有日期就抹另一方感受。回忆的第一间、人人平等与改变一代，需查此前空间、实际进入与不同人的经历；四店支持不等于全镇一致，缺声也不能直接定蓄意删除。展板可保个人语言，另注日期差异和资料范围，历史叙述分事实计划推测缺口。互补不是把矛盾删平，而是让当时记录与个人经验各提出问题，说明由声音到公共判断还缺什么。这样读者既能理解书与路的感情联系，又不会把有力的比喻误认作已经完成的社会成效证明。对无法回答的问题保留出处与缺口，比用客观口气填满更诚实。",
    ],
    speak: [
      [
        "So sánh hai nguồn, phân tích một chi tiết văn chương và một nhận định cần thêm chứng cứ.",
        "Compare the sources, analyze a literary detail and qualify a broader claim.",
        "比较来源，分析一处文学细节与一项待证的大判断。",
      ],
      "这两种材料不能简单排谁全真谁全假。报道记开门日期登记与拟开放，提供当时记录，却没说全部读者、以后执行和每个人背景。回忆在三十年后讲，雪后好像全镇都来是儿童感受，桐油汽笛和松手让身体记忆进入叙述。父亲说书里有路，可把阅读和选择联系，但看封面不能证明不识字，没来得及问保留原因未知。日期差别需标尚未对应，再找其他材料，不直接用鲜明雪景改十一月，也不因报纸日期否定所有感受。第一间、人人平等和改变一代都要更大范围资料，四店借桌椅只说明这几家具体支持。档案缺声可促继续寻找，不自动等于故意删。编辑应保好像和问而未答，不压成年表；历史说明需标来源时间视角，分事实计划推断。互补也保矛盾，因为差别是后续核查入口。我们能让观众听到个人声音，同时说明走向公共历史结论还有哪些桥梁，既不把文学感受当统计，也不把统计记录当全部经验。读者以后找到新来源，还应能回头检查这些差别，让历史叙述可以修订而不牺牲个人声音。",
    ],
    review: [
      "Nêu một chi tiết giữ giọng kể và một khẳng định cần nguồn rộng hơn.",
      "Name one voice-bearing detail and one claim needing broader sources.",
      "说一处保声音的细节与一项需要更广来源的判断。",
    ],
  },
  {
    title: [
      "Phản biện mạnh mà vẫn giữ lý do chính đáng của bên kia",
      "A firm critique that preserves the other side's case",
      "有力度的批评与站得住的反方",
    ],
    primarySkill: "listening",
    text: "以下剧本片段、导演说明与评论均为虚构。短剧《未寄出的信》写，姐姐把信放进抽屉，弟弟问寄了吗，她答，明天再说。第二场只有空椅和一只未封的信封，最后姐姐对门外说，你若听见，就敲一下；门外没有声音，灯慢慢暗。原稿没有说明收信人身份或沉默原因。来源甲，导演的修改说明：试排时两名首次看戏的观众问谁收信，后排又有人听不清台词。我建议增加字幕，并在最后加旁白，母亲已经原谅她，所以她终于能够告别。新观众需要理解剧情，不能只服务熟悉文学暗示的人。来源乙，一篇反对评论：导演怕观众思考，所有字幕都是讨好，解释一次就毁掉全部艺术。评论没有区分字幕重复台词与新增旁白，也没有回应后排听不清的问题。安最初赞同来源乙，想把文章写得更尖锐，但老师让她先写一段导演看后也能认出自己理由的陈述，不准把帮助理解偷换成害怕思考。\n\n安重新提出批评标准：作品应让观众获得足够信息来跟随动作，同时允许未确定的关系与情绪继续产生张力。按这一标准，导演关注新观众与听辨困难是合理目标，两名观众提问也是值得检查的信号，不能因人数少就一概忽略。不过提问不自动证明所有人都需要同一个确定结局，后排听不清也不必由解释心理来解决。字幕若准确呈现台词与相关声音提示，可以帮助获得原已提供的信息；新增旁白却将母亲、原谅与完成告别写成事实，改变未寄、未封、若听见和无声之间的关系。批评的焦点应是新增确定意义是否以损失核心张力为代价，而不是把任何辅助都归为艺术失败。安引用明天再说与未封信封，说明拖延和未完成反复出现；又指出若听见后没有回应，使结尾停在向外发话而未获确认的位置。旁白可能使某些读者更容易形成连贯情节，但这种收益与失去的开放性都应明说。\n\n她也给自己的立场留下可反驳之处。如果剧社的本次目标是面向特定新观众清楚讲述一个已确定的家庭故事，改编可以主动改变原稿，只需承认那是新的解释版本，而不是宣称原文早已唯一如此。若仍想保原稿的悬置，可以先改善听见台词的条件、设计不补动机的字幕，再用短介绍说明角色动作而不预告原谅。辅助是否适合还应邀请不同需要的观众反馈，不能把一种字幕方案称为人人都已获得支持。试排后可问观众能否分清谁做什么，以及哪些意义仍被体验为开放，别只统计喜欢不喜欢。安最终文章先公平呈现导演的可理解目标，再解释两类修改的不同作用，随后给出保张力又改善进入条件的替代。她没有许诺替代必然成功，也不把反方缩成愚蠢才显得自己有力。老师说，承认对方有一个真正问题，不等于必须接受其全部解决办法；同样，坚定批评一种改法，不必否定对方所有动机与贡献。可回应的评论让读者看见标准、细节、得失和条件，还让反方能够指出你在哪个联系上判断错了，而不是只能反驳一个从未说过的立场。",
    vi: "Đoạn kịch, lời đạo diễn và bài bình luận sau đây đều hư cấu. Kịch ngắn Lá thư chưa gửi kể chị cất thư vào ngăn kéo; em trai hỏi gửi chưa, chị đáp mai hãy nói. Cảnh hai chỉ có ghế trống và phong bì chưa dán. Cuối cùng chị nói ra ngoài cửa: nếu nghe thấy thì gõ một tiếng; bên ngoài im lặng, đèn tối dần. Bản gốc không xác định người nhận thư hoặc lý do im lặng. Nguồn A là giải thích sửa của đạo diễn: lúc tập, hai người lần đầu xem hỏi ai nhận thư, còn người ngồi sau nghe lời thoại không rõ. Tôi đề nghị thêm phụ đề và lời dẫn cuối: mẹ đã tha thứ nên chị cuối cùng có thể từ biệt. Người mới cần hiểu cốt truyện, không thể chỉ phục vụ người quen ám chỉ văn chương. Nguồn B là bình luận phản đối: đạo diễn sợ khán giả suy nghĩ, mọi phụ đề đều chiều lòng, giải thích một lần là phá hỏng toàn bộ nghệ thuật. Bài không phân biệt phụ đề lặp lời thoại với lời dẫn thêm mới, cũng không đáp vấn đề hàng sau nghe không rõ. Ban đầu An tán thành B và muốn viết sắc hơn, nhưng thầy yêu cầu trình bày lý do đạo diễn sao cho chính người ấy cũng nhận ra, không được đổi giúp hiểu thành sợ suy nghĩ.\n\nAn xác lập lại tiêu chuẩn phê bình: tác phẩm cần cho đủ thông tin để theo hành động, đồng thời cho quan hệ và cảm xúc chưa xác định tiếp tục tạo sức căng. Theo đó, quan tâm người mới và khó nghe là mục tiêu hợp lý; hai người đặt câu hỏi cũng là dấu hiệu cần xem xét, không nên vì ít mà bỏ qua. Tuy nhiên, hỏi không tự chứng minh ai cũng cần cùng kết thúc rõ ràng; nghe không rõ cũng chưa cần giải bằng cách giảng tâm lý. Phụ đề trình bày chính xác lời thoại và tín hiệu âm thanh liên quan có thể giúp tiếp nhận thông tin vốn đã có. Lời dẫn mới lại biến mẹ, tha thứ và hoàn tất từ biệt thành sự thật, đổi quan hệ giữa chưa gửi, chưa dán, nếu nghe và không tiếng đáp. Cần phê bình việc thêm nghĩa chắc chắn có làm mất sức căng cốt lõi không, thay vì gọi mọi hỗ trợ là thất bại nghệ thuật. An dẫn mai hãy nói và phong bì chưa dán để chỉ sự trì hoãn, chưa hoàn tất lặp lại; sau nếu nghe không có đáp lời, kết thúc dừng ở hành động hướng ra ngoài chưa được xác nhận. Lời dẫn có thể giúp một số người hình thành tình tiết liền mạch hơn, nhưng cần nói cả lợi ấy lẫn độ mở bị mất.\n\nCô để lập trường mình có chỗ phản bác. Nếu mục tiêu lần này là kể rõ một chuyện gia đình đã xác định cho nhóm người mới cụ thể, đoàn có thể chủ động đổi nguyên tác, miễn thừa nhận đây là phiên bản diễn giải mới thay vì nói bản gốc vốn chỉ có một nghĩa ấy. Nếu muốn giữ trạng thái bỏ ngỏ, có thể cải thiện điều kiện nghe lời thoại, thiết kế phụ đề không bổ sung động cơ rồi giới thiệu ngắn hành động nhân vật mà không báo trước tha thứ. Cần mời người có nhu cầu khác nhau phản hồi về hỗ trợ, không gọi một phương án phụ đề là đã giúp tất cả. Sau tập có thể hỏi họ phân biệt được ai làm gì không và ý nghĩa nào còn mở trong cảm nhận, thay vì chỉ đếm thích hay không. Bài cuối An trình bày công bằng mục tiêu có lý của đạo diễn, giải thích tác dụng khác nhau của hai kiểu sửa rồi đề xuất vừa giữ sức căng vừa cải thiện điều kiện tiếp nhận. Cô không hứa cách thay chắc chắn thành công, cũng không biến đối phương thành ngu để mình có vẻ mạnh. Thầy nói thừa nhận bên kia gặp vấn đề thật không đồng nghĩa nhận hết giải pháp; phê bình dứt khoát một cách sửa cũng không phải phủ định mọi động cơ và đóng góp của họ. Bình luận có thể đối thoại cho thấy tiêu chuẩn, chi tiết, được mất và điều kiện, để bên kia chỉ ra mình suy sai ở liên hệ nào, thay vì buộc họ phản bác một lập trường chưa từng nói.",
    en: "The script, director's note and review are fictional. In The Unsent Letter, a sister puts a letter in a drawer. Her brother asks whether it is sent; she says, tomorrow. A second scene has an empty chair and an unsealed envelope. At the end she speaks through the doorway: if you hear, knock once. No sound comes and light fades. The original identifies neither recipient nor reason for silence. Source A, the director, reports that two newcomers at rehearsal asked who receives the letter, while someone at the back could not hear. He proposes captions and a closing voice-over: Mother has forgiven her, so she can finally say goodbye. New audiences need to follow the plot, not only those familiar with literary implication. Source B accuses him of fearing thought, labels all captions pandering and says any explanation destroys the entire artwork. It fails to distinguish repeated dialogue from added narration or answer the hearing problem. An initially agrees, but the teacher asks her to state the director's reason in terms he would recognize, without replacing access to understanding with fear of thinking.\n\nAn reformulates a criterion: provide enough information to follow action while allowing unsettled relationships and emotion to sustain tension. The director's concern for newcomers and audibility is legitimate; two questions deserve examination rather than dismissal for their small number. But questions do not establish everyone's need for the same closed ending, nor does inaudibility require psychological explanation. Accurate captions of dialogue and relevant sounds can provide information already present. New narration instead makes Mother, forgiveness and completed farewell factual, changing the relationships among unsent, unsealed, if you hear and silence. The critique should ask whether added certainty costs central tension, rather than equate every aid with artistic failure. An links tomorrow to the unsealed envelope as recurring delay and incompletion. The unanswered conditional leaves an outward address without confirmation. Narration may help some form a coherent plot, but both that benefit and lost openness require acknowledgment.\n\nHer own view remains contestable. If this production aims to tell a definite family story clearly to a specific new audience, adaptation may deliberately change the original, provided it acknowledges a new interpretation rather than claiming the source always had that single meaning. To retain suspension, improve audibility, design captions without invented motives and offer brief action-based introduction without announcing forgiveness. Invite audiences with differing needs to assess support, rather than claim one caption format serves everyone. Rehearsal questions can ask who does what and which meanings remain open, beyond counting likes. An's final critique fairly states the director's aim, distinguishes the modifications and proposes alternatives combining tension with access. She guarantees neither success nor the stupidity of opponents. Recognizing a real problem does not require accepting every solution; firmly criticizing a change need not deny all motives and contributions. A responsive critique exposes criteria, detail, gains, losses and conditions, permitting opponents to identify a mistaken connection rather than defend a position they never held. Fairness toward an opposing case enables a stronger, more precisely targeted disagreement.",
    objectives: [
      [
        "Trình bày lý do chính đáng của đối phương trước khi phản biện.",
        "State the opponent's defensible reason before critiquing it.",
        "批评前准确陈述反方站得住的理由。",
      ],
      [
        "Phân tích được mất của hai cách sửa theo tiêu chuẩn rõ.",
        "Analyze two revisions' gains and costs against an explicit criterion.",
        "按明确标准分析两种修改的得失。",
      ],
    ],
    points: [
      p(
        [
          "Không biến đối thủ thành hình nộm",
          "Do not invent a weaker opponent",
          "不把反方变成稻草人",
        ],
        [
          "Đạo diễn muốn người mới hiểu và hàng sau nghe được; ông chưa nói sợ suy nghĩ. Giữ mục tiêu ấy rồi phân tích giải pháp. Thừa nhận vấn đề có thật không buộc chấp nhận lời dẫn thêm nghĩa.",
          "The director wants newcomers to understand and back-row audiences to hear; he did not say he feared thought. Preserve the aim before assessing the solution. A real access problem does not compel added narrative certainty.",
          "导演关注新观众理解与后排听辨，没有说害怕思考。先保真实目标，再评方案；承认进入问题不等于必须加确定旁白。",
        ],
        [
          [
            "目标合理，不代表改法全都合适。",
            "mù biāo hé lǐ bù dài biǎo gǎi fǎ quán dōu hé shì",
            "Mục tiêu hợp lý không nghĩa mọi cách sửa đều phù hợp.",
            "A reasonable aim does not justify every revision.",
          ],
          [
            "反驳他实际提出的办法。",
            "fǎn bó tā shí jì tí chū de bàn fǎ",
            "Phản biện giải pháp họ thực sự nêu.",
            "Challenge the solution actually proposed.",
          ],
        ],
      ),
      p(
        [
          "Thông tin có sẵn và nghĩa thêm mới",
          "Existing information and added interpretation",
          "已有信息与新增解释",
        ],
        [
          "Phụ đề có thể giúp lấy lời thoại vốn có; lời dẫn mẹ tha thứ thêm sự kiện và đóng kết thúc. Cần so với chưa gửi, chưa dán, nếu nghe và im lặng, nói cả lợi mạch lạc lẫn mất độ mở, không gộp mọi hỗ trợ thành một loại.",
          "Captions can expose existing dialogue; forgiveness narration adds facts and closes the ending. Compare unsent, unsealed, conditional address and silence, acknowledging coherence gained and openness lost rather than treating all support alike.",
          "字幕可提供原有台词，原谅旁白增加事实并关闭结尾。对照未寄未封、条件发话与无声，说明连贯收益与开放损失，别把所有辅助混为一谈。",
        ],
        [
          [
            "字幕不必替人物补出动机。",
            "zì mù bú bì tì rén wù bǔ chū dòng jī",
            "Phụ đề không nhất thiết phải thêm động cơ nhân vật.",
            "Captions need not invent characters' motives.",
          ],
          [
            "改编可以选择，但要承认取舍。",
            "gǎi biān kě yǐ xuǎn zé dàn yào chéng rèn qǔ shě",
            "Chuyển thể có thể lựa chọn nhưng cần nhận rõ đánh đổi.",
            "An adaptation can choose, while acknowledging trade-offs.",
          ],
        ],
      ),
    ],
    vocabulary: [
      [
        "旁白",
        "páng bái",
        "lời dẫn ngoài thoại",
        "voice-over",
        "角色对话之外的说明声音",
      ],
      ["字幕", "zì mù", "phụ đề", "captions", "显示台词或相关声音的文字"],
      ["试排", "shì pái", "tập thử", "trial rehearsal", "正式演出前的排演"],
      [
        "听辨",
        "tīng biàn",
        "nghe phân biệt",
        "auditory understanding",
        "听清并分辨内容",
      ],
      ["封口", "fēng kǒu", "dán kín miệng", "seal", "把开口封起来"],
      ["悬置", "xuán zhì", "để bỏ ngỏ", "suspension", "暂不确定或解决"],
      ["张力", "zhāng lì", "sức căng", "tension", "不同因素之间形成的紧张联系"],
      ["连贯", "lián guàn", "liền mạch", "coherent", "前后衔接清楚"],
      ["取舍", "qǔ shě", "lựa chọn đánh đổi", "trade-off", "选择保留与放弃"],
      ["改编", "gǎi biān", "chuyển thể", "adaptation", "按新需要调整作品"],
      ["讨好", "tǎo hǎo", "chiều lòng", "pander", "设法使别人喜欢"],
      ["动机", "dòng jī", "động cơ", "motive", "推动行为的内在原因"],
      ["反驳", "fǎn bó", "phản bác", "rebut", "指出对方观点的问题"],
      ["标准", "biāo zhǔn", "tiêu chuẩn", "criterion", "判断所依据的尺度"],
      ["贡献", "gòng xiàn", "đóng góp", "contribution", "对事情起的积极作用"],
      [
        "稻草人",
        "dào cǎo rén",
        "đối thủ giả bị làm yếu",
        "straw man",
        "把对方歪曲后再反驳的假立场",
      ],
    ],
    questions: [
      {
        ...c(
          "听导演说明，后排有人遇到什么问题？",
          ["听不清台词", "确认母亲已来现场", "收到正式原谅信", "拒绝任何字幕"],
          0,
          "听辨是原说明的真实问题，评论不能忽略。",
        ),
        skill: "listening",
      },
      c(
        "新增旁白改变了什么？",
        [
          "把母亲、原谅和告别完成设为确定",
          "仅准确显示原台词",
          "证明所有观众看法一样",
          "只调整座位",
        ],
        0,
        "它超出未寄未封与无回应的原稿。",
      ),
      c(
        "来源乙怎样弱化了反方？",
        [
          "把帮助理解改成害怕思考",
          "准确陈述后排困难",
          "区分字幕与旁白",
          "承认改编的目标条件",
        ],
        0,
        "批评应回应真实目标与办法，不能捏造动机。",
      ),
      c(
        "安的标准允许什么同时成立？",
        [
          "获得已有信息与保未定张力",
          "所有人只需一种辅助",
          "所有解释都毁全部艺术",
          "原稿已经确认原谅",
        ],
        0,
        "不是进入条件和开放性只能二选一。",
      ),
      c(
        "若选择明确家庭故事的改编，应怎样说明？",
        [
          "承认是新的解释版本与取舍",
          "宣称原文唯一早已如此",
          "否认任何开放性损失",
          "保证替代一定成功",
        ],
        0,
        "改编可选择，不能改写原文已提供什么。",
      ),
      c(
        "最可回应的批评结构是什么？",
        [
          "公平述目标，再按细节比得失与替代条件",
          "只把形容词变得更强",
          "称所有观众必同意",
          "先否定全部动机贡献",
        ],
        0,
        "让反方能指出具体联系哪里不同意。",
      ),
      t(
        "补全两种有价值目标之间的选择：取___。答案限一个汉字。",
        "舍",
        "保留什么、放弃什么，都应明确说明。",
      ),
    ],
    sound: [
      "承认对方的问题，不等于接受全部办法。",
      "chéng rèn duì fāng de wèn tí bù děng yú jiē shòu quán bù bàn fǎ",
      [
        "Ngắt sau 问题, nhấn 不等于. 承认 chéngrèn có ng rồi r; 接受 jiēshòu phân j trước và sh quặt lưỡi.",
        "Pause after 问题 and stress 不等于. 承认 chéngrèn moves from ng to r; 接受 jiēshòu contrasts front j with retroflex sh.",
        "问题后分组，突出不等于；承认chéngrèn由ng接r，接受jiēshòu分清j与翘舌sh。",
      ],
    ],
    extraSound: [
      "明确批评标准，才能比较修改的得失。",
      "míng què pī píng biāo zhǔn cái néng bǐ jiào xiū gǎi de dé shī",
      [
        "批评 pīpíng có p bật hơi hai lần, âm sau giữ ng. 得失 déshī đối chiếu được và mất; 的 de nhẹ trước cụm.",
        "Both p sounds in 批评 pīpíng are aspirated; the second syllable ends ng. Contrast gains and losses in 得失 déshī, keeping 的 de light.",
        "批评pīpíng两音节p送气，评保ng；得失déshī表达两面，前面的的de轻读，标准突出。",
      ],
    ],
    write: ["sentence", ["目标合理不代表办法全对。", "字幕可以不补人物动机。"]],
    extraWriting: [
      [
        "Viết phản biện có tiêu chuẩn, dẫn chi tiết và giữ lý do hợp lý của đạo diễn.",
        "Write a criterion-based critique retaining the director's defensible reason.",
        "按标准写批评，引细节并保导演合理理由。",
      ],
      "导演希望新观众跟上情节，也回应后排听不清，这是应认真对待的目标，不能改写成怕人思考。但我认为保足够信息与保未定张力可以兼顾，需区分两种修改。准确字幕呈现原有台词和声音，未必增加动机；最后母亲已原谅的旁白则把身份、情感与告别完成确定下来。原稿明天再说、未封信封和若听见后的无声反复保留未完成，新增解释让部分人更易连贯，也失去这层关系。批评应说清该代价，而非称所有字幕讨好、所有解释毁艺术。若本次就是明确家庭故事的改编，可承认新版本选择，不宣称原文唯一如此；若仍保悬置，先改听辨条件、做不补动机字幕和不预告原谅的短介绍。不同需要观众应参与反馈，不能保证一种格式支持全部。试排可问动作是否清楚和意义是否仍开放，不只统计喜欢。我不保证替代一定成功，却认为它回应导演真问题而不必接受全部办法。坚定立场应让标准、细节、收益、损失与条件可核，给反方指出联系有误的机会，而不是逼他替从没说过的动机辩护。",
    ],
    speak: [
      [
        "Trình bày phê bình công bằng rồi đưa phương án có điều kiện.",
        "Present a fair critique and a conditional alternative.",
        "公允陈述批评，再提有条件的替代。",
      ],
      "我先准确说导演理由，他要新观众理解和后排听清，不是说怕人思考。两位观众提问值得检查，却不等于人人需要同一结局。我用足够信息同时保未定张力作标准：字幕可提供原已有台词，新增旁白却把母亲原谅与告别完成补成事实。明天再说、未封信与最后无声相互支持未完成，旁白虽可能更连贯，也拿走开放性，应明确这笔取舍。若剧社选择清楚家庭故事的改编，可以承认新解，不说原稿唯一意义；若保原张力，先改善听辨、设计不补动机字幕及简短动作介绍。还需不同需要观众反馈，一种格式不是万能，试排问动作与意义而不只喜欢。反方的进入问题是真的，我不同意它必须靠确定心理解决。公平保其目标能让批评更有力，因为讨论落在方案作用，不在我虚构的坏动机。我也不保证替代成功，只给可试可改的条件，让对方能说哪处联系判断不同，并共同看新反馈。这样可以坚定批评而不否定其全部贡献。原稿本身未说明收信人或沉默原因，这也是比较各种解释之前必须共同承认的起点。",
    ],
    review: [
      "Thuật lại lý do đạo diễn cho công bằng, rồi chỉ ra khác biệt giữa phụ đề và lời dẫn.",
      "Restate the director's reason fairly, then distinguish captions and narration.",
      "公平复述导演理由，再说字幕与旁白的差别。",
    ],
  },
  {
    title: [
      "Hòa giải tranh chấp nghề nghiệp khi hồ sơ còn thiếu",
      "Mediating a professional dispute with incomplete records",
      "资料不全时调解专业分歧",
    ],
    text: "以下为虚构展览音频项目的三方沟通记录，不是实际合同争议或法律意见。来源甲，文字编辑：我们周一十四点已经在共享区提交二版说明，改了三处展品名称；录音团队周二仍读一版，返工显然应全由对方承担。来源乙，录音负责人：周一上午双方确认的是一版，我们只收到共享链接，没有单独收到更版通知；录音前打开同名文件，内容仍像旧稿，因此不接受已经明确采用二版的说法。来源丙，平台记录：周一十四点显示一次文件上传，文件名与旧稿相同；当前下载的是二版，但旧文件内容未保存在该界面。记录没有显示每个人实际打开哪一版，也没有二版被双方确认采用的标记。三方同意录音目前有三处名称与现行展示稿不一致，周五预展需要可用音频，却在何时通知、谁看过什么与费用责任上分歧很大。项目经理请安先整理情况，希望她发一封邮件让争论马上结束。\n\n安没有把两边各责一半写成看似中立的答案。甲的上传记录可以支持有提交行为，不能独自证明对方已收到明确更版通知或确认采用；乙说打开仍像旧稿是其陈述，缺少当时下载副本，也不能直接证明平台未更新。当前二版不等于过去每次打开都见到二版，链接存在也不自动等于内容与采用状态已同步。她先按来源列已确认、当事人陈述和待核：三处差异可逐项对照；十四点上传可见；一版周一上午确认需附双方原确认；通知与下载过程则寻找邮件、消息及保留副本。缺少记录不是说谁一定说谎，也不是说责任永远不能判断。项目可先固定当前稿件编号和名称清单，避免后面继续使用同名替换而争到另一件事；保存现有资料时只收与本次交付相关内容，不要求公开无关私人聊天。\n\n为了不让事实调查阻断预展准备，安提出两条并行线。第一条请双方核对需改的三处及相邻句，录音方估时，编辑方指定一名确认者，确认文本后再补录；这只是在准备修复，不构成费用责任的最终承认。第二条由有权负责人核对原安排、变更通知与采用确认，另行讨论费用，不由整理邮件的人承诺全免或全收。其他五段目前未列差异，仍须按约检查，不能因三处被指出就宣布其余全部合格。若周五前来不及完成，预展可否暂不播放相应段落也需主办方决定，不能拿安的建议当批准。给三方的邮件保留各自理由与未知，写下一步由谁在何时提供哪项资料、何时再确认，不把回应时限当成保证争议届时解决。最后她在摘要中说，我们有一个共同目标和三个可核差异，有部分时间记录，但还没有足够材料作费用结论。专业调解不是把不确定写得模糊，而是把不确定放到具体问题上，同时让可执行步骤有明确边界。双方可以在修复上合作而继续保留责任异议，后续得到新证据再修判断；这比用所有人都有错结束一封邮件更尊重事实，也让受影响的展览团队知道什么可以依赖、什么仍不能承诺。",
    vi: "Sau đây là trao đổi hư cấu của ba bên trong dự án âm thanh triển lãm, không phải tranh chấp hợp đồng thật hay tư vấn pháp lý. Nguồn A, biên tập viên văn bản, nói đã đưa bản hai lên vùng chia sẻ lúc 14 giờ thứ Hai, sửa ba tên hiện vật; nhóm thu âm thứ Ba vẫn đọc bản một, nên rõ ràng phải chịu toàn bộ việc làm lại. Nguồn B, phụ trách thu âm, nói hai bên xác nhận bản một sáng thứ Hai; họ chỉ nhận liên kết chung, không nhận thông báo đổi bản riêng. Trước lúc thu, họ mở tệp cùng tên, thấy nội dung vẫn giống bản cũ nên không nhận cách nói đã rõ ràng chốt dùng bản hai. Nguồn C, bản ghi nền tảng, hiển thị một lần tải tệp lên lúc 14 giờ thứ Hai với tên giống bản cũ. Tệp hiện tải xuống là bản hai, nhưng giao diện không giữ nội dung tệp cũ. Hồ sơ không cho thấy mỗi người thực sự mở bản nào, cũng không có dấu hai bên xác nhận dùng bản hai. Ba bên đồng ý âm thanh hiện có ba tên không khớp bản trưng bày đang dùng và buổi xem trước thứ Sáu cần âm thanh sử dụng được. Tuy nhiên, họ bất đồng lớn về lúc thông báo, ai đã xem gì và trách nhiệm chi phí. Quản lý nhờ An tổng hợp, muốn một email làm tranh cãi chấm dứt ngay.\n\nAn không chia mỗi bên một nửa lỗi thành câu trả lời có vẻ trung lập. Bản ghi tải lên hỗ trợ việc A đã nộp, chưa tự chứng minh bên kia nhận thông báo rõ hoặc xác nhận dùng. B nói mở thấy giống bản cũ là lời họ kể; thiếu bản tải xuống khi ấy nên cũng chưa chứng minh nền tảng không cập nhật. Bản hai hiện có không nghĩa mọi lần mở trước đều thấy bản hai; có liên kết cũng không nghĩa nội dung và trạng thái chốt dùng đã đồng bộ. Cô liệt kê theo nguồn: điều xác nhận được, lời các bên và việc cần kiểm. Có thể đối chiếu ba khác biệt, thấy lần tải 14 giờ; việc sáng thứ Hai chốt bản một cần kèm xác nhận gốc hai bên; quá trình thông báo và tải xuống cần tìm email, tin nhắn cùng bản còn giữ. Thiếu hồ sơ không chứng minh ai nói dối, cũng không nghĩa vĩnh viễn không thể xác định trách nhiệm. Trước hết cố định mã bản đang dùng và danh sách tên để tránh tiếp tục ghi đè cùng tên rồi tranh sang chuyện khác. Chỉ thu thông tin liên quan lần giao này, không đòi công khai trò chuyện riêng không liên quan.\n\nĐể điều tra không chặn chuẩn bị buổi xem trước, An đề nghị hai hướng song song. Một là hai bên kiểm ba chỗ sửa và câu liền kề; nhóm thu ước lượng thời gian, bên biên tập chỉ định người xác nhận, chốt chữ rồi mới thu bổ sung. Đây là chuẩn bị khắc phục, chưa phải nhận trách nhiệm chi phí cuối cùng. Hai là người có thẩm quyền kiểm thỏa thuận gốc, thông báo thay đổi và xác nhận sử dụng, sau đó bàn riêng tiền; người viết tổng hợp không hứa miễn hết hoặc thu hết. Năm đoạn khác chưa có khác biệt được liệt kê vẫn cần kiểm theo thỏa thuận, không thể vì chỉ ba chỗ được chỉ ra mà tuyên bố phần còn lại hoàn toàn đạt. Nếu không kịp thứ Sáu, việc tạm không phát đoạn liên quan phải do ban tổ chức quyết, không coi gợi ý của An là phê duyệt. Email giữ lý do và phần chưa biết của từng bên, nêu ai cung cấp gì, hạn nào, lúc nào xác nhận tiếp; hạn trả lời không phải bảo đảm tranh chấp được giải xong. Cô tóm tắt có mục tiêu chung, ba khác biệt kiểm được và một phần mốc thời gian, nhưng chưa đủ hồ sơ kết luận tiền. Hòa giải chuyên nghiệp không phải viết mơ hồ về bất định mà đặt nó vào câu hỏi cụ thể, đồng thời định rõ ranh giới việc có thể làm. Hai bên có thể hợp tác sửa mà vẫn giữ ý kiến khác về trách nhiệm, rồi đổi nhận định khi có chứng cứ mới. Cách ấy tôn trọng sự thật hơn câu ai cũng có lỗi, đồng thời giúp nhóm triển lãm biết điều gì tin cậy được và điều gì chưa thể cam kết.",
    en: "These are fictional communications about exhibition audio, not an actual contract dispute or legal advice. Source A, the text editor, says version two was submitted to a shared area at 14:00 Monday, changing three exhibit names. The recording team still read version one on Tuesday, so it should bear all rework. Source B, recording lead, says Monday morning's agreement concerned version one. They received a shared link without a separate revision notice, opened the identically named file before recording and saw apparently old content; adoption of version two was not clearly agreed. Source C, platform records, shows a Monday 14:00 upload under the same filename. Today's download is version two, but the interface retains no earlier content. It records neither each person's actual opened version nor mutual confirmation of adopting the revision. All agree that three recorded names differ from the current display text and Friday's preview needs usable audio. Notification, individual access and costs remain disputed. A manager asks An for an email ending the argument immediately.\n\nAn does not assign half the blame to each side as apparent neutrality. The upload supports submission, not receipt of explicit revision notice or agreement to adopt. B's account of apparently old content lacks a contemporaneous download and does not prove a platform failure. Today's file does not show what appeared at every earlier opening. A link's existence does not establish synchronized content and approval. An labels confirmed items, attributed statements and questions to verify: compare the three differences; preserve the visible upload; attach original mutual confirmation of Monday's first version; seek relevant notices and saved downloads. Missing records prove neither dishonesty nor permanent impossibility of assigning responsibility. Before any additional editing, fix the current manuscript's version identifier and the exhibit-name list, so later overwriting under the same filename does not turn this disagreement into a different one. Collect only delivery-related material, without demanding unrelated private conversations.\n\nTo avoid blocking preview preparation, An proposes parallel tracks. First, jointly confirm three corrections and adjacent sentences, estimate recording time and name an editor-side confirmer before rerecording. Preparing repair does not finally concede costs. Second, authorized managers examine the original arrangement, revision notice and adoption confirmation before discussing payment. The summarizer cannot promise total waiver or total charges. Five other sections have no listed difference yet but still need agreed checks; three identified errors do not certify everything else. If time runs short, organizers must decide whether to omit affected preview segments. An's suggestion is not approval. The email retains each side's reasons and unknowns, naming who supplies what by when and the next confirmation point, without promising resolution at the response deadline. Its summary states a common aim, three checkable differences and partial timing records, but insufficient grounds for a cost verdict. Professional mediation locates uncertainty in specific questions while bounding executable actions. Repair cooperation can coexist with reserved responsibility objections, revised as new evidence arrives. This respects facts better than declaring everyone at fault and tells the exhibition team what it can rely on and what remains unpromised.",
    objectives: [
      [
        "Tổng hợp ba nguồn mà không biến thiếu hồ sơ thành phán quyết.",
        "Synthesize three sources without turning missing records into a verdict.",
        "综合三方材料，不把缺记录变成定责。",
      ],
      [
        "Tách sửa việc trước mắt khỏi kết luận chi phí và thẩm quyền.",
        "Separate immediate repair from cost conclusions and authority.",
        "区分眼前修复、费用结论与决定权限。",
      ],
    ],
    points: [
      p(
        [
          "Gán đúng trạng thái chứng cứ",
          "Label evidential status",
          "标明证据身份",
        ],
        [
          "Có tải lên chưa chứng minh nhận thông báo hoặc chốt dùng. Lời kể mở thấy cũ chưa chứng minh lỗi nền tảng. Phân điều đã xác nhận, lời từng bên và điều cần kiểm; đừng chia lỗi một nửa chỉ để có vẻ trung lập.",
          "An upload does not prove notice or adoption; an account of old content does not prove platform failure. Separate confirmed facts, attributed accounts and pending checks. Half-blame is not a substitute for evidence.",
          "上传未证通知送达或确认采用，打开像旧稿的陈述未证平台故障。分确认、当事人陈述与待核，不用各半责任装中立。",
        ],
        [
          [
            "提交记录不等于确认采用。",
            "tí jiāo jì lù bù děng yú què rèn cǎi yòng",
            "Bản ghi nộp chưa đồng nghĩa xác nhận dùng.",
            "A submission record is not adoption confirmation.",
          ],
          [
            "缺少副本不直接证明谁说谎。",
            "quē shǎo fù běn bù zhí jiē zhèng míng shéi shuō huǎng",
            "Thiếu bản sao chưa trực tiếp chứng minh ai nói dối.",
            "A missing copy does not directly establish dishonesty.",
          ],
        ],
      ),
      p(
        ["Hai hướng có ranh giới", "Two bounded tracks", "两条有边界的线"],
        [
          "Sửa ba tên để chuẩn bị không tự nhận toàn bộ tiền; việc tạm bỏ đoạn cần ban tổ chức duyệt. Người tổng hợp nêu ai kiểm gì và khi nào, không tự hứa quyền của bên khác hoặc coi hạn phản hồi là hạn giải xong.",
          "Repairing three names does not automatically concede costs; omitting segments needs organizer approval. Name checks, owners and timing without promising another role's authority or resolution by a response deadline.",
          "准备改三名不自动承认全部费用，预展停播须主办方决定。写明谁核什么何时，不代别人授权，也不把回应时限当解决保证。",
        ],
        [
          [
            "修复可先准备，费用责任另核。",
            "xiū fù kě xiān zhǔn bèi fèi yòng zé rèn lìng hé",
            "Có thể chuẩn bị sửa trước, kiểm trách nhiệm tiền riêng.",
            "Repair can be prepared while cost responsibility is examined separately.",
          ],
          [
            "建议不是已经批准的安排。",
            "jiàn yì bú shì yǐ jīng pī zhǔn de ān pái",
            "Gợi ý chưa phải sắp xếp đã được duyệt.",
            "A suggestion is not an approved arrangement.",
          ],
        ],
      ),
    ],
    vocabulary: [
      ["调解", "tiáo jiě", "hòa giải", "mediate", "协助各方处理分歧"],
      ["返工", "fǎn gōng", "làm lại", "rework", "重新完成不合要求的工作"],
      ["采用", "cǎi yòng", "chọn sử dụng", "adopt", "决定使用某个版本或办法"],
      ["更版", "gēng bǎn", "đổi bản", "revise a version", "换成新的版本"],
      ["副本", "fù běn", "bản sao", "copy", "保留的复制文件"],
      ["界面", "jiè miàn", "giao diện", "interface", "用户看到并操作的页面"],
      ["陈述", "chén shù", "lời trình bày", "account", "对情况的说明"],
      ["待核", "dài hé", "chờ kiểm", "pending verification", "还需核对"],
      ["并行", "bìng xíng", "song song", "parallel", "同时进行而不混同"],
      [
        "估时",
        "gū shí",
        "ước lượng thời gian",
        "estimate time",
        "估计所需时长",
      ],
      [
        "补录",
        "bǔ lù",
        "thu bổ sung",
        "rerecord missing or corrected parts",
        "补充录制",
      ],
      ["豁免", "huò miǎn", "miễn trừ", "waiver", "免除某项义务"],
      ["相邻", "xiāng lín", "liền kề", "adjacent", "位置彼此靠近"],
      ["异议", "yì yì", "ý kiến phản đối", "objection", "不同的看法或保留意见"],
      [
        "定责",
        "dìng zé",
        "xác định trách nhiệm",
        "assign responsibility",
        "确定责任归属",
      ],
      ["依据", "yī jù", "căn cứ", "basis", "判断所凭借的材料"],
    ],
    questions: [
      {
        ...c(
          "听平台记录，当前界面缺什么？",
          [
            "当时旧文件内容与各人实际打开版本",
            "周一十四点上传显示",
            "当前二版下载",
            "同名文件这一信息",
          ],
          0,
          "当前文件不能替代历史访问与采用记录。",
        ),
        skill: "listening",
      },
      c(
        "三方已经共同确认什么？",
        [
          "三处名称与现行展示稿不一致",
          "费用全归录音方",
          "双方早已采用二版",
          "其余五段全部合格",
        ],
        0,
        "差异可对照，费用与采用仍待核。",
      ),
      c(
        "为什么不能各责一半直接结束？",
        [
          "比例不是从现有证据得出",
          "中立必须一边全对",
          "记录永远不可能补",
          "修复必须先承认全费",
        ],
        0,
        "中立应精确呈现证据，不是平均未知责任。",
      ),
      c(
        "准备补录意味着什么？",
        [
          "可以先修复但不自动最终承认费用",
          "编辑已同意承担全费",
          "录音已被证明故意犯错",
          "预展停播已获批准",
        ],
        0,
        "行动与责任判断分轨，边界要明示。",
      ),
      c(
        "怎样处理其余五段？",
        [
          "尚未列差异，仍按约检查",
          "因只提三错便全验收",
          "立即全删无需同意",
          "认为必有相同错误",
        ],
        0,
        "未指出不等于已合格，也不能反向编错误。",
      ),
      c(
        "给三方的邮件应写什么？",
        [
          "来源状态、待核资料、负责人时点与权限边界",
          "保证回应时限前争议全解",
          "所有私人聊天都公开",
          "以整理者身份承诺免全费",
        ],
        0,
        "让受影响方看清可依赖与不能承诺的内容。",
      ),
      t(
        "完成表示判断应由谁承担后果的词：定___。答案限一个汉字。",
        "责",
        "需要对应资料与有权者处理，不能平均猜测。",
      ),
    ],
    sound: [
      "提交记录不等于对方已经确认采用。",
      "tí jiāo jì lù bù děng yú duì fāng yǐ jīng què rèn cǎi yòng",
      [
        "Nhấn 不等于, tách 提交记录 và 确认采用. 采用 cǎiyòng có c bật hơi; 确认 quèrèn phân q và r, không nhập hai âm.",
        "Stress 不等于, contrasting submission and adoption. 采用 cǎiyòng starts with aspirated c; keep q and r distinct in 确认 quèrèn.",
        "突出不等于，对照提交记录与确认采用；采用cǎiyòng的c送气，确认quèrèn分清q和r，不吞音。",
      ],
    ],
    extraSound: [
      "修复可以并行，费用判断仍需核对依据。",
      "xiū fù kě yǐ bìng xíng fèi yòng pàn duàn réng xū hé duì yī jù",
      [
        "Ngắt sau 并行, giữ ng cuối 并 và 行. 依据 yījù có j không bật hơi; pinyin là chỉ dẫn phát âm, không phải lời thêm vào bản thu.",
        "Pause after 并行, preserving ng in both syllables. 依据 yījù has unaspirated j; keep the condition on cost judgment audible.",
        "并行后分组，两音节保ng；依据yījù的j不送气，费用判断仍需核对的条件要完整。",
      ],
    ],
    write: ["sentence", ["提交不等于确认采用。", "费用责任需要另行核对。"]],
    extraWriting: [
      [
        "Viết email hòa giải ba bên, tách sửa trước mắt và trách nhiệm còn chờ.",
        "Write a three-party mediation email separating repair and unresolved responsibility.",
        "写三方调解邮件，分修复与待核责任。",
      ],
      "三方目前确认三处名称与现行展示稿不符，周五需要可用音频。甲称周一十四点交二版，乙称只确认一版且未单独获通知，平台有同名上传但无当时下载与采用确认，因此上传不独证送达采用，乙的旧稿印象也不独证平台故障。请保存相关确认、通知和副本，分已核记录、双方陈述与未知，不公开无关私聊。先固定现行编号和名称清单，双方核三处及相邻句，由录音估时、编辑指定确认者，文本确认后准备补录。这是修复准备，不构成费用责任最终承认。费用由有权负责人另核原安排与更版采用过程，整理者不承诺全免或全收。其余五段仍按约检查，未列差异不是已合格；若来不及，是否暂不播相应段落由主办方决定。邮件应写谁何时供哪项资料和下一确认点，回应截止不是保证届时争议结束。合作修复可与保留异议并存，新证据来再修判断，不能用各半责任当中立。这样展览团队知道能依赖什么，同时看清尚不能承诺的费用与交付条件。记录缺口可继续补查，不是今天材料不足就永远无法判断。",
    ],
    speak: [
      [
        "Tóm tắt bất đồng và nêu hai hướng xử lý với ranh giới thẩm quyền.",
        "Summarize the dispute and two tracks with clear authority limits.",
        "概括争点，提出两线处理与权限边界。",
      ],
      "我不会先判双方各错一半。共同确认的是现音频三处名称与现稿不一致，不是费用已经有结论。甲的十四点上传可证明提交，但不自动证明单独通知或对方采用；乙说打开像旧稿缺当时副本，也不能独证平台没更新。当前二版不说明每次历史打开内容。应保存原确认、通知、相关副本，分来源与未知，只收交付所需，不暴露无关聊天。为预展，两条线并行：固定现稿编号和三名，双方核相邻句，估时并指定确认者，文本确认后准备补录；费用另由有权者核原约定与更版过程，不把准备修复变成认全费。未列的五段仍需验，三处已知不代表其余合格。周五来不及可提停播建议，但主办批准前不是安排。邮件列谁何时供何资料、何时再确认，不把回复时限保证为解决期限。把不确定落到具体问题才清楚，不是用模糊措辞让争论看似结束。双方可修复合作而保责任异议，后续证据改变判断，让展览团队知道可依赖事项和未获承诺的边界。资料虽不全也能先核三处差异，未知部分不该吞没已经可做的工作。",
    ],
    review: [
      "Nêu điều đã thống nhất, hai điều chưa chứng minh và ai được quyết từng bước.",
      "Name agreement, two unproven points and each step's deciding role.",
      "说已同意事项、两项未证及每步谁有权决定。",
    ],
  },
  {
    title: [
      "Sửa lời giới thiệu mà giữ giọng văn",
      "Editing an introduction without flattening its voice",
      "修改导读而不磨平声音",
    ],
    text: "以下散文、导读初稿与编辑谈话均为虚构。来源甲，散文《河边的慢步》片段：新栏杆比旧的高，我伸手时，指尖先碰到一块没有温度似的平面。旧栏杆也许并不矮，是我那时候还小。卖栗子的人不在原来的桥下，香味却在拐弯处突然追上来，我差点把一位陌生人叫成叔叔。河若记得，想必也会把某些事记错吧。我沿新铺的路走得很慢，不是等旧路回来，只想知道，换了走法以后，脚还会怎样认识家。片段后面写，新路让推车更容易经过，母亲说这回不用绕远，我点点头，又把手在口袋里握了握。来源乙，导读初稿：作者以亲身经历证明城市更新彻底摧毁故乡，所有居民都失去归属；新栏杆象征冷漠，栗子人永远离开，河流见证唯一真实的过去。读者应拒绝新路，追寻已经完整保存的旧日。编辑觉得这段立场鲜明、容易传播，准备将也许、不知和迟疑全部删去，让文章显得更有力量。\n\n安提醒，导读首先应帮读者进入作品，而不是替它建立没有说过的宣言。旧栏杆也许并不矮把成年记忆与儿童身体放在一起，动摇了开头看似确定的比较；河若记得又加记错，让拟人带着自我怀疑，并非河保存唯一真实史料。栗子人不在原桥下不等于永远离开，香味追上来反而使改变与延续同时出现。差点叫叔叔写熟悉感与陌生人相撞，若改成认出旧人便失去这层错位。母亲推车省路是新路的实际便利，点头与口袋握手又不让便利消除全部不安。因此导读可以说作品关注变化中的身体记忆和归属，却不能把一人的复杂经验推成所有居民受毁，也不能把不知道脚怎样认识家改成已经知道唯一答案。作品的力量可能正在停顿与不一致，不是只有绝对断言才有力量。\n\n她试写一个新开头：一只伸向栏杆的手，一阵追上来的香味，把回家变成既熟悉又需要重新学习的动作。作者沿新路慢走，在省路的便利与未平复的感受之间停留；这些迟疑邀请我们问，环境变了，身体怎样继续辨认家。这个导读保留意象与问题，也明确是编辑对文本的进入方式，不假装续写作者内心。安没有原句全搬，而是保住手、香味、步速的联系与未决口气；若为短版删材料，也应保至少一处便利和一处迟疑，免得选择本身把立场拉偏。她建议把作品引文、导读说明与阅读问题在版面上区分，引用不得悄悄把也许改成当然。若要补城市背景，须另核资料，不从散文的河会记错反推出真实改造历史。编辑仍可提出有方向的阅读，甚至与安不同，但要让读者找到所据语言，并承认其他细节可能调整判断。最终他们比较的不是谁用了更多华丽形容词，而是谁让未读作品的人愿意进入，也不会因导读先收到一个原文不支持的全体结论。保声音不是永远不改字，而是改写后仍听得到犹疑、转折、节奏与看问题的位置，让文学中的复杂关系在新的篇幅里继续起作用。他们把导读接在原文前朗读，检查它是否过早宣布了原文还在追问的答案；若有，就把判词退回能邀请读者继续看的问题。",
    vi: "Bài tản văn, lời giới thiệu nháp và trao đổi biên tập sau đây đều hư cấu. Nguồn A là trích Đi chậm bên sông: lan can mới cao hơn cũ; khi đưa tay, đầu ngón chạm trước vào mặt phẳng dường như không có hơi ấm. Có lẽ lan can cũ chẳng thấp, chỉ là khi ấy tôi còn bé. Người bán hạt dẻ không ở dưới cầu cũ, nhưng mùi thơm bất ngờ đuổi kịp ở khúc ngoặt; tôi suýt gọi người lạ là chú. Nếu sông biết nhớ, hẳn nó cũng nhớ sai vài chuyện nhỉ. Tôi đi rất chậm trên đường mới lát, không đợi đường cũ trở về, chỉ muốn biết đổi cách bước rồi bàn chân còn nhận ra nhà thế nào. Phần sau kể đường mới giúp xe đẩy đi dễ hơn; mẹ nói lần này khỏi vòng xa, tôi gật đầu rồi lại nắm bàn tay trong túi. Nguồn B, lời giới thiệu nháp, nói tác giả dùng trải nghiệm thật chứng minh cải tạo đô thị hủy hoàn toàn quê nhà, mọi cư dân mất nơi thuộc về; lan can mới tượng trưng lạnh lùng, người bán hạt dẻ đi mãi, sông làm chứng quá khứ thật duy nhất. Độc giả nên từ chối đường mới, tìm ngày cũ đã được lưu giữ nguyên vẹn. Biên tập viên thấy lập trường rõ, dễ lan truyền nên định xóa hết có lẽ, chưa biết và do dự để bài mạnh hơn.\n\nAn nhắc lời dẫn cần giúp người đọc bước vào tác phẩm, không lập thay một tuyên ngôn tác phẩm chưa nói. Có lẽ lan can cũ chẳng thấp đặt ký ức trưởng thành bên thân thể trẻ nhỏ, làm lung lay so sánh tưởng chắc lúc đầu. Nếu sông nhớ rồi lại nhớ sai khiến nhân hóa mang tự hoài nghi, không phải sông giữ nguồn lịch sử thật duy nhất. Người bán không ở cầu cũ chưa nghĩa đi vĩnh viễn; mùi thơm đuổi kịp còn cho thay đổi và tiếp nối cùng hiện diện. Suýt gọi chú cho cảm giác quen va vào người lạ; đổi thành nhận ra người cũ sẽ mất lệch pha ấy. Mẹ đẩy xe bớt vòng là tiện lợi thực tế; gật đầu rồi nắm tay trong túi lại không để tiện lợi xóa hết bất an. Có thể giới thiệu tác phẩm quan tâm ký ức thân thể và nơi thuộc về giữa thay đổi, nhưng không biến trải nghiệm phức tạp của một người thành mọi cư dân bị hủy, hay đổi chưa biết bàn chân nhận nhà ra sao thành đã biết đáp án duy nhất. Sức mạnh có thể ở ngừng lại và không nhất quán, không chỉ trong khẳng định tuyệt đối.\n\nCô thử mở đầu mới: bàn tay vươn tới lan can và mùi thơm đuổi kịp khiến về nhà thành động tác vừa quen vừa phải học lại. Tác giả chậm bước trên đường mới, lưu lại giữa tiện lợi đỡ vòng và cảm giác chưa nguôi; do dự mời ta hỏi môi trường đổi rồi thân thể tiếp tục nhận nhà thế nào. Lời dẫn giữ hình ảnh và câu hỏi, đồng thời rõ đây là cách biên tập viên đưa vào văn bản, không giả viết tiếp nội tâm tác giả. An không chép nguyên hết mà giữ quan hệ bàn tay, mùi và tốc độ cùng giọng chưa quyết. Nếu rút ngắn, vẫn nên giữ ít nhất một tiện lợi và một do dự, tránh lựa chọn tư liệu tự kéo lệch lập trường. Cô đề nghị bố cục phân biệt trích tác phẩm, giải thích và câu hỏi đọc; trích dẫn không được lặng đổi có lẽ thành đương nhiên. Muốn thêm bối cảnh đô thị phải kiểm nguồn khác, không từ sông nhớ sai suy ngược thành lịch sử cải tạo thật. Biên tập viên vẫn có thể đưa cách đọc có hướng, kể cả khác An, nhưng cần để độc giả tìm được ngôn ngữ làm căn cứ và thừa nhận chi tiết khác có thể sửa nhận định. Cuối cùng họ không so ai dùng nhiều tính từ đẹp hơn mà so ai khiến người chưa đọc muốn bước vào, đồng thời không nhận trước một kết luận toàn thể nguyên tác không đỡ được. Giữ giọng không phải mãi không đổi chữ, mà sau viết lại vẫn nghe do dự, chuyển ý, nhịp và vị trí nhìn, để quan hệ phức tạp trong văn chương tiếp tục tác động ở độ dài mới. Họ đọc lời dẫn nối ngay trước nguyên tác để kiểm xem nó có tuyên bố quá sớm đáp án tác phẩm còn đang hỏi không. Nếu có, họ đổi lời phán trở lại câu hỏi mời độc giả đọc tiếp.",
    en: "The essay, draft introduction and editorial conversation are fictional. Source A, Slow Steps beside the River, begins: the new railing is higher; my fingers first meet a seemingly temperatureless surface. Perhaps the old railing was not low; I was smaller then. The chestnut seller is absent from the old bridge, but scent suddenly catches me at the bend, and I almost call a stranger Uncle. If the river remembers, surely it misremembers some things too. I walk slowly on the newly paved path, not waiting for the old road to return, only wondering how feet will recognize home after their way of walking changes. Later, the new path eases a cart's passage. Mother says there is no longer a detour. I nod, then clench a hand in my pocket. Source B's introduction claims personal experience proves urban renewal completely destroys home, leaving every resident without belonging. It makes the new railing coldness, the seller permanently departed and the river witness to the sole true past. Readers should reject the new path and pursue perfectly preserved old days. An editor finds this forceful and shareable, intending to delete perhaps, uncertainty and hesitation.\n\nAn argues that an introduction opens a work rather than assigning it an unspoken manifesto. Perhaps the old railing was not low places adult memory beside a child's body, unsettling an initially certain comparison. The river's possible misremembering makes personification self-questioning, not a unique historical record. Absence from the old bridge is not permanent departure; returning scent permits change and continuity together. Almost calling a stranger Uncle collides familiarity with unfamiliarity; recognizing an old acquaintance would erase that displacement. The mother's easier cart journey is a genuine benefit, while nodding and clenching prevent convenience from dissolving every unease. The introduction can address bodily memory and belonging amid change without turning one complex experience into universal destruction or an open question into a unique answer. Hesitation and inconsistency may carry force rather than merely weaken assertion.\n\nAn proposes a new opening: a hand reaching for a railing and scent catching up make homecoming familiar and newly learned. Slow walking inhabits both easier access and unsettled feeling, asking how a body recognizes home in a changed environment. Images and questions remain, clearly presented as an editorial route into the text rather than invented continuation of the author's thoughts. An does not copy everything: she preserves relationships among hand, scent and pace, with an unresolved tone. A shorter version should retain at least one convenience and one hesitation, lest selection itself skew the position. Layout should distinguish quotation, editorial explanation and reading questions. A quotation cannot silently replace perhaps with certainly. City background requires other verified sources, not historical reconstruction from a misremembering river. Editors may offer a directed reading different from An's, provided readers can locate its linguistic grounds and see how other details might revise it. The comparison concerns inviting unread audiences without supplying an unsupported universal verdict, not accumulating decorative adjectives. Preserving voice allows rewritten prose to retain hesitation, turns, rhythm and a position of observation, so complex literary relationships continue operating at a new length. They read the introduction immediately before the original, checking whether it prematurely announces an answer the work still asks about. Where it does, they replace the verdict with a question inviting further reading.",
    objectives: [
      [
        "Giữ giọng, hình ảnh và trạng thái chưa quyết khi viết lời dẫn.",
        "Preserve voice, imagery and unresolved stance in an introduction.",
        "导读改写保留声音、意象与未决口气。",
      ],
      [
        "Phân biệt định hướng đọc với tuyên ngôn tác giả chưa đưa ra.",
        "Distinguish a directed reading from an invented authorial manifesto.",
        "区分阅读引导与替作者编出的宣言。",
      ],
    ],
    points: [
      p(
        ["Từ do dự có tác dụng", "Hesitation does work", "迟疑词在起作用"],
        [
          "也许 sửa so sánh lan can bằng chiều cao tuổi thơ; 河若记得...记错 tự giới hạn nhân hóa; 差点 chưa phải nhận đúng người. Xóa các dấu hiệu ấy không chỉ làm câu mạnh hơn mà đổi quan hệ và mức chắc chắn.",
          "Perhaps revises the railing comparison through a child's height; a misremembering river qualifies personification; almost is not recognition. Deleting these markers changes relationships and certainty, not just rhetorical strength.",
          "也许以童年身高修正栏杆比较，河若记得又记错自限拟人，差点不是已认出。删标记改变关系与确定程度，不只是增强口气。",
        ],
        [
          [
            "也许不是栏杆矮，而是我那时小。",
            "yě xǔ bú shì lán gān ǎi ér shì wǒ nà shí xiǎo",
            "Có lẽ không phải lan can thấp mà tôi khi đó nhỏ.",
            "Perhaps the railing was not low; I was small then.",
          ],
          [
            "差点叫叔叔，仍是陌生人。",
            "chà diǎn jiào shū shu réng shì mò shēng rén",
            "Suýt gọi chú nhưng vẫn là người lạ.",
            "Almost called Uncle, yet still a stranger.",
          ],
        ],
      ),
      p(
        [
          "Chọn tư liệu cũng định hướng",
          "Selection also directs reading",
          "选择本身也引导",
        ],
        [
          "Giữ mẹ đẩy xe tiện và tay nắm trong túi cho lợi ích với bất an cùng tồn tại. Lời dẫn có thể ngắn và có hướng nhưng đừng xóa mọi chi tiết ngược để gán cả thành phố một thái độ. Tách trích dẫn khỏi cách đọc của biên tập.",
          "Retain the easier cart route and clenched hand to keep benefit alongside unease. A brief directed introduction must not erase contrary details to assign the city one attitude. Separate quotation from editorial interpretation.",
          "保推车方便与口袋握手，使收益和不安并存。短导读可有方向，但别删全部反向细节，替全城定态度；区分引文与编辑读法。",
        ],
        [
          [
            "点头没有消除全部不安。",
            "diǎn tóu méi yǒu xiāo chú quán bù bù ān",
            "Gật đầu chưa xóa hết bất an.",
            "Nodding does not remove every unease.",
          ],
          [
            "短版也应保留重要的转折。",
            "duǎn bǎn yě yīng bǎo liú zhòng yào de zhuǎn zhé",
            "Bản ngắn cũng cần giữ chuyển ý quan trọng.",
            "A short version should retain important turns.",
          ],
        ],
      ),
    ],
    vocabulary: [
      [
        "导读",
        "dǎo dú",
        "lời hướng dẫn đọc",
        "reading introduction",
        "引导进入作品的说明",
      ],
      ["栏杆", "lán gān", "lan can", "railing", "路边桥边的护栏"],
      ["栗子", "lì zi", "hạt dẻ", "chestnut", "故事中有香味的食物"],
      ["拐弯", "guǎi wān", "rẽ ngoặt", "turn a corner", "改变前进方向"],
      [
        "归属",
        "guī shǔ",
        "cảm giác thuộc về",
        "belonging",
        "与某处某群体相连的感觉",
      ],
      [
        "拟人",
        "nǐ rén",
        "nhân hóa",
        "personification",
        "赋予事物人的活动或感觉",
      ],
      ["宣言", "xuān yán", "tuyên ngôn", "manifesto", "公开明确表达立场的文字"],
      ["迟疑", "chí yí", "do dự", "hesitation", "尚未确定而犹豫"],
      ["错位", "cuò wèi", "lệch pha", "displacement", "预期与实际位置不相合"],
      [
        "意象",
        "yì xiàng",
        "hình tượng gợi nghĩa",
        "image",
        "带有感受与意义的具体形象",
      ],
      ["步速", "bù sù", "tốc độ bước", "walking pace", "走路的速度"],
      ["未决", "wèi jué", "chưa ngã ngũ", "unresolved", "还没有确定"],
      ["磨平", "mó píng", "mài phẳng", "flatten", "使差异或棱角消失"],
      ["便利", "biàn lì", "tiện lợi", "convenience", "使行动更容易的条件"],
      ["平复", "píng fù", "lắng lại", "settle", "使情绪恢复平静"],
      ["转折", "zhuǎn zhé", "chuyển ý", "turn", "方向或意义发生变化"],
    ],
    questions: [
      {
        ...c(
          "听片段，母亲说新路有什么便利？",
          [
            "推车不用绕远",
            "全城都不再走路",
            "栗子人一定回来",
            "旧栏杆被完整保存",
          ],
          0,
          "具体便利与个人不安同时保留。",
        ),
        skill: "listening",
      },
      c(
        "旧栏杆也许并不矮怎样影响开头？",
        [
          "用童年身体重新审视比较",
          "保证测量数据准确",
          "证明所有新栏杆一样高",
          "否定作者小时候存在",
        ],
        0,
        "也许使记忆自我修正，不是城市测量报告。",
      ),
      c(
        "栗子人的情况能确定到哪里？",
        [
          "不在原桥下，未说明永远离开",
          "已永远离开城市",
          "已被陌生人认出",
          "香味完全不存在",
        ],
        0,
        "位置变化不能补永久结局，香味又提示延续。",
      ),
      c(
        "为什么不宜把河当唯一真实史料？",
        [
          "若记得又记错让拟人自带怀疑",
          "所有拟人都没有文学作用",
          "散文提供完整城市档案",
          "编辑已核对全部历史",
        ],
        0,
        "不能把修辞直接升级为公共史实。",
      ),
      c(
        "短导读如何避免立场被选择拉偏？",
        [
          "保一处便利、一处迟疑及关键联系",
          "删除所有相反细节",
          "把也许引成当然",
          "把一人变全体居民",
        ],
        0,
        "保重要转折，篇幅缩短不必磨平声音。",
      ),
      c(
        "有方向的导读何时仍可讨论？",
        [
          "读者可找语言依据且看见会修正它的细节",
          "替作者说未提宣言",
          "只要华丽就不需对应文本",
          "声称原文唯一结论",
        ],
        0,
        "保引文、读法与问题的身份边界。",
      ),
      t(
        "完成表示还没有定下来的词：未___。答案限一个汉字。",
        "决",
        "保留问题与迟疑，不替作者补唯一答案。",
      ),
    ],
    sound: [
      "迟疑与转折本来就是作品声音的一部分。",
      "chí yí yǔ zhuǎn zhé běn lái jiù shì zuò pǐn shēng yīn de yí bù fen",
      [
        "部分 bùfen âm 分 nhẹ; 一 trước 部 bù là yí trong cụm nói liền này. Chú ý 转折 zhuǎnzhé có zh không bật hơi, khác ch ở 迟 chí.",
        "Keep 分 light in 部分 bùfen; 一 surfaces as yí before fourth-tone 部 here. Contrast unaspirated zh in 转折 with aspirated ch in 迟.",
        "部分bùfen的分轻读，一在部前连读为yí；转折zhuǎnzhé的zh不送气，与迟chí的ch送气区别。",
      ],
    ],
    extraSound: [
      "导读可以引导，但不能替原文制造宣言。",
      "dǎo dú kě yǐ yǐn dǎo dàn bù néng tì yuán wén zhì zào xuān yán",
      [
        "Ngắt trước 但; 宣言 xuānyán có x trước, không đọc sh. Không đọc chuỗi thanh ba thành ba nhịp rơi lên tách biệt, nghe cách nhóm nghĩa ở mẫu.",
        "Pause before 但. 宣言 xuānyán begins with x rather than sh. Avoid isolated full dips for each third tone; follow the model's meaning groups.",
        "但前分组；宣言xuānyán起首为x，不读sh。三声连读不逐字完整降升，随范例意思分组。",
      ],
    ],
    write: [
      "sentence",
      ["便利与不安可以同时存在。", "导读不能替原文制造宣言。"],
    ],
    extraWriting: [
      [
        "Viết lời dẫn ngắn rồi giải thích cách giữ giọng và chuyển ý quan trọng.",
        "Write an introduction and explain how it preserves voice and important turns.",
        "写简短导读，解释如何保声音与重要转折。",
      ],
      "一只伸向栏杆的手与突然追来的栗香，让回家既熟悉又需要重新学习。作者在新路上慢走，看到母亲推车不必绕远，也留下口袋里握紧的手；便利没有消除全部未安。可以邀请读者问，环境变后身体怎样辨认家，而不宣布作者反对一切更新。这个导读保手、香味、步速的关系和问题口气，并非替作者续写内心。原稿也许以童年身高修比较，河若记得又会记错使拟人自怀疑，差点叫叔叔保熟悉与陌生错位。栗子人不在原桥下不等于永久离开，一人经验不等于全居民失归属。来源乙删迟疑、补全体毁灭与唯一真实过去，虽然鲜明却改了作品。短版仍应保一便利与一迟疑，引用不把也许偷偷换当然，版面分原句、编辑说明与阅读问题。要补城市背景另查，不能把散文修辞当史料。保声音不是字字不动，而是改后犹疑、转折、节奏和看问题位置仍起作用，读者愿进入，也可找到依据来修订导读给的方向。尤其开头伸手遇冷面与末尾把手握在口袋里，可以保身体动作的呼应，不必改成全知心理说明。读者能在这些联系中形成自己的理解，而非只接受编辑给的标签。",
    ],
    speak: [
      [
        "Giải thích ba chỗ lời dẫn đã đổi nghĩa, rồi đưa cách giới thiệu giữ giọng.",
        "Explain three distortions and offer a voice-preserving introduction.",
        "说三处导读失真，再给保声音的引入。",
      ],
      "来源乙把一人迟疑经验变成全居民受毁，把栗子人不在桥下变成永远走，把会记错的河变唯一真实史料，已经不是只把口气写强。原稿也许并不矮将成年比较交给童年身体再看；差点叫叔叔让熟悉感撞陌生人；母亲推车方便和自己握手不安同时在。我会用手、栗香与慢步引入，问环境变后身体怎样认识家，保便利与未安，不替作者说拒绝所有新路。导读可以有方向，但应说明是编辑读法，让读者回到细节，别把问题补成唯一答案。短版也要保重要转折，不能引用时把也许换当然。若补城市背景，另核资料，不靠河的拟人编历史。文学声音不等于原句全部照搬，关键是犹疑、节奏、转折与位置还在，新读者既愿意进入也不会先收一个原文没有的宣言。其他编辑可有不同入口，但需要能解释反向细节，让便利不被抹、失落也不被便利抹掉，这才保住作品复杂联系。还可以把导读放原文前朗读，问是否过早回答原作的问题；若是，改回邀请进入的提问。开头伸手与末尾握手的呼应也应让读者自己看见，不必预先解释成唯一情绪。",
    ],
    review: [
      "Đọc lại lời dẫn, tìm từ đã tăng độ chắc chắn hoặc xóa chi tiết trái chiều.",
      "Reread the introduction for inflated certainty or erased contrary details.",
      "重读导读，找被加强的确定口气与被删的反向细节。",
    ],
  },
  {
    title: [
      "Dùng phép ví von để nối hiểu biết, không thay quy tắc",
      "An analogy as a bridge, not a replacement for rules",
      "类比搭桥，但不代替规则",
    ],
    primarySkill: "listening",
    text: "以下为两个虚构社区书屋的交流材料，规则只属于故事，不代表任何国家或民族的统一习惯。来源甲，河岸书屋说明：每次值班结束，由当班志愿者把公用钥匙交给下一班指定接收人，双方核对借出和归还记录；无人接收时按书屋约定联系管理人，不能留在门外。给外地访客介绍时，负责人说，这像接力，把棒交稳才能继续。不过书屋还有由管理人保管的备用钥匙，排班可协商，退出志愿服务不受比赛式惩罚。来源乙，另一书屋的访客理解：既然像比赛，钥匙一定只有一把，谁传得慢谁输；大家必须一直参加，才能证明属于这个社区。他又把这段话译成一种民族天生重集体、另一种民族天生重个人的对比。安作为口译协助者，发现问题不在接力这个比方毫无帮助，而在它被不加限制地当成完整规则，还被扩展为对所有成员性格的判断。访客熟悉接力，因此能迅速理解前后交接，但熟悉感也把竞赛、输赢和必须参加偷偷带进来了。\n\n安先列对应关系与不对应关系。相似处是前一人结束、后一人接手，以及交接要明确；不同处是书屋目标为持续开放，不是战胜另一队，钥匙可有备用，班次可协商，人可退出。接力棒需要沿赛道向前，不说明钥匙该如何安全保管；跑得快也不等于核账准确。负责人说交稳是帮助记忆的形象，不是已经写全紧急处理。跨文化说明要把听者熟悉的图像当入口，再回到实际规则，不能因为一个词在两种语言都找得到，就假定两边联想到的义务一样。安也不把访客误解归咎于某个民族缺乏责任感，误解可能来自类比范围未说明、规则文本未提供或听者先前经验。原因要就本次沟通核对，不用文化标签代替解释。两书屋各自如何排班还需分别询问，不能把甲的规定自动应用给乙。\n\n面对第一次来参观的人，安给短解释：这里用接力帮助记住交给指定下一位，但不是比赛；可以协商班次和退出，没人接要联系管理人，不留门外。随后给出完整说明的入口，让想参与者了解细节。面对准备合作管理的人，她不只重复比方，而列接收人、记录核对、备用保管、无人接的处理与确认职责，说明哪些是甲规则、哪些尚待乙确认；双方有差异就记录，不假造同一流程。听众不同，深度与词汇可变，义务和退出权不能一个版本说有、另一个说没有。若使用另一比方，例如把钥匙当作漂流书，也要检查它是否错误暗示可以自由转给任何人，不是换得更亲切就更准确。最后安请访客用自己的话说下一步怎样交、没人接怎么办、能否退出，比问听懂了吗更能暴露带入的误会。类比有价值在于让陌生过程暂时可想象，有边界在于它永远只选若干关系；解释者应让这些选择可见，也允许听者指出比方在哪处不合用。这样跨文化表达既不取消差异，也不把差异固定成天生性格，而是在共同可核的行动上逐步建立理解。若听者说自己熟悉的接力还意味着不能停下，解释者可明说这一关系不在此例中；必要时暂时不用比方，直接演示一次交接和缺人处理。放弃一个失效比方不是沟通失败，而是让实际安排优先于漂亮形象。",
    vi: "Đây là tài liệu trao đổi giữa hai nhà sách cộng đồng hư cấu. Quy tắc chỉ thuộc câu chuyện, không đại diện thói quen thống nhất của quốc gia hay dân tộc nào. Nguồn A là hướng dẫn nhà sách Bờ Sông: cuối ca, tình nguyện viên giao chìa khóa chung cho người nhận được chỉ định của ca sau, hai bên đối chiếu ghi chép mượn và trả; nếu không có người nhận thì liên hệ người quản lý theo thỏa thuận, không để ngoài cửa. Khi giới thiệu với khách nơi khác, người phụ trách ví như tiếp sức, giao gậy vững mới tiếp tục được. Nhưng nhà sách có chìa dự phòng do quản lý giữ, lịch trực có thể thương lượng và rút khỏi tình nguyện không chịu phạt kiểu thi đấu. Nguồn B là cách khách nhà sách khác hiểu: đã như cuộc thi thì chắc chỉ một chìa, ai giao chậm thua; mọi người buộc phải tham gia mãi mới chứng tỏ thuộc cộng đồng. Anh còn dịch thành so sánh một dân tộc bẩm sinh trọng tập thể, dân tộc kia bẩm sinh trọng cá nhân. An hỗ trợ phiên dịch thấy vấn đề không phải ví von tiếp sức hoàn toàn vô ích, mà là bị coi không giới hạn thành toàn bộ quy tắc, rồi mở rộng thành tính cách mọi thành viên. Khách quen tiếp sức nên hiểu nhanh việc người trước giao người sau, nhưng cảm giác quen cũng lén mang vào thi đấu, thắng thua và bắt buộc tham gia.\n\nAn liệt kê quan hệ tương ứng và không tương ứng. Điểm giống là người trước kết thúc, người sau tiếp nhận và phải giao rõ ràng. Điểm khác là nhà sách nhằm mở cửa liên tục, không thắng đội khác; có chìa dự phòng, có thể thương lượng ca và rút lui. Gậy cần theo đường chạy không nói cách giữ chìa an toàn; chạy nhanh không đồng nghĩa đối chiếu sổ đúng. Giao vững chỉ là hình ảnh giúp nhớ, không phải đã ghi hết cách xử lý khẩn cấp. Giải thích xuyên văn hóa cần lấy hình ảnh người nghe quen làm cửa vào rồi trở lại quy tắc thực, không vì hai ngôn ngữ có cùng từ mà cho rằng nghĩa vụ họ liên tưởng giống nhau. An cũng không đổ hiểu lầm cho dân tộc nào thiếu trách nhiệm. Có thể do chưa giới hạn phép ví, chưa đưa văn bản quy tắc hoặc kinh nghiệm sẵn của người nghe. Cần kiểm nguyên nhân trong lần giao tiếp này thay vì dùng nhãn văn hóa. Cách xếp ca của mỗi nhà sách phải hỏi riêng, không tự áp quy định A cho B.\n\nVới người lần đầu tham quan, An nói ngắn: ở đây dùng tiếp sức để nhớ giao cho đúng người tiếp theo, nhưng không thi; có thể thương lượng ca và nghỉ tham gia, không ai nhận thì gọi quản lý, không để ngoài cửa. Sau đó cô chỉ nơi đọc đầy đủ để ai muốn tham gia tìm chi tiết. Với người chuẩn bị hợp tác quản lý, cô không chỉ lặp ví von mà liệt người nhận, đối chiếu sổ, giữ chìa dự phòng, xử lý không có người nhận và trách nhiệm xác nhận; nêu rõ gì là quy tắc A, gì còn chờ B xác nhận. Khác nhau thì ghi nhận, không giả cùng quy trình. Người nghe khác có thể đổi độ sâu và từ vựng, nhưng không để bản này có nghĩa vụ hoặc quyền rút mà bản kia lại không. Nếu đổi ví von sang sách chuyền tay cũng phải xem có gợi sai rằng tự do giao chìa cho bất cứ ai không; thân thiện hơn chưa chắc chính xác hơn. Cuối cùng An nhờ khách dùng lời mình kể bước giao tiếp theo, nếu không ai nhận thì làm gì, có rút được không. Cách đó dễ lộ hiểu lầm được mang vào hơn câu đã hiểu chưa. Giá trị ví von là giúp hình dung tạm quy trình lạ; giới hạn là nó luôn chỉ chọn vài quan hệ. Người giải thích cần làm rõ lựa chọn ấy và cho người nghe chỉ chỗ không hợp. Giao tiếp xuyên văn hóa như vậy không xóa khác biệt, cũng không đóng cứng nó thành tính cách bẩm sinh, mà dần tạo hiểu biết qua hành động hai bên kiểm được. Nếu người nghe nói tiếp sức họ quen còn nghĩa là không được dừng, người giải thích có thể nói rõ quan hệ đó không thuộc ví dụ này. Khi cần, tạm bỏ ví von, trực tiếp làm mẫu một lần giao và xử lý vắng người. Bỏ hình ảnh không còn hiệu quả không phải giao tiếp thất bại mà là ưu tiên sắp xếp thật hơn cách nói đẹp.",
    en: "These are exchanges between two fictional community reading rooms. Their rules represent neither a country nor an ethnicity. Source A, Riverside, requires each outgoing volunteer to pass the shared key to the designated next-shift receiver and jointly check lending and return records. If no receiver arrives, contact management under the room's arrangement rather than leave the key outside. Introducing this to visitors, its coordinator compares it to a relay: a secure handover keeps things moving. But management holds a spare, schedules are negotiable and leaving voluntary service carries no race-style penalty. Source B, a visitor from another room, assumes there is one key, slow passers lose and everyone must keep participating to prove community membership. He translates this into one ethnicity being naturally collective and another individualistic. An, assisting interpretation, finds the analogy helpful but improperly expanded into complete rules and universal character. Familiarity with relay racing quickly explains successive handover while smuggling in competition, winning and compulsory participation.\n\nAn lists correspondence and noncorrespondence. Successive responsibility and explicit handover match; continued opening rather than defeating another team, spare keys, negotiable shifts and withdrawal do not. A baton's route cannot prescribe safe key storage, and speed cannot establish accurate record checking. Secure handover is a mnemonic image, not a complete emergency procedure. Cross-cultural explanation should use familiar imagery as entry before returning to actual rules. Finding an equivalent word in two languages does not guarantee identical imagined obligations. Nor should misunderstanding become an ethnic failure of responsibility. Unspecified analogy limits, absent rule text or prior experience may explain this exchange and require checking. Each room's scheduling needs separate inquiry; A's rules cannot automatically govern B.\n\nFor first-time visitors, An gives a short version: relay helps remember passing to the designated next person, but this is not a race; shifts and withdrawal are negotiable, and absent receivers require contacting management rather than leaving a key outside. She points to the full explanation for prospective participants. For collaborating managers, she specifies receiver, record checks, spare custody, absence handling and confirming roles, marking A's rules and B's pending decisions. Differences are recorded rather than replaced by a fictional common process. Audience changes may alter depth and vocabulary, not make an obligation or exit right exist in one version and vanish in another. A friendlier alternative analogy, such as a travelling book, also needs scrutiny for an erroneous suggestion that a key may freely go to anyone. Finally An asks visitors to explain the next handover, missing-receiver response and withdrawal in their own words, exposing imported assumptions better than asking whether they understood. Analogies make unfamiliar processes temporarily imaginable but select only certain relationships. Explainers should disclose those selections and let listeners identify mismatches. Cross-cultural communication can build understanding through mutually checkable action without erasing difference or fixing it as innate character. If a listener associates familiar relays with never stopping, explicitly exclude that relationship here. When necessary, set the image aside and demonstrate one handover and a missing-receiver response directly. Abandoning a failing analogy is not failed communication: it gives actual arrangements priority over attractive imagery.",
    objectives: [
      [
        "Nêu điểm tương ứng và giới hạn của phép ví von.",
        "Identify an analogy's correspondences and limits.",
        "指出类比的对应关系与边界。",
      ],
      [
        "Giải thích cho hai nhóm nghe mà giữ nguyên nghĩa vụ và quyền.",
        "Explain to two audiences while preserving duties and rights.",
        "向两类听众说明，保义务与权利一致。",
      ],
    ],
    points: [
      p(
        [
          "Chỉ mượn quan hệ phù hợp",
          "Borrow only matching relationships",
          "只借合用的关系",
        ],
        [
          "Tiếp sức hỗ trợ hình dung người trước giao người sau, không tự mang thắng thua, một chìa duy nhất hoặc nghĩa vụ tham gia mãi. Đối chiếu lại quy tắc thật, nhất là người nhận, chìa dự phòng và cách xử lý vắng người.",
          "Relay conveys successive handover, not necessarily winning, a unique key or perpetual participation. Recheck the actual rules, particularly receivers, spares and absence handling.",
          "接力帮助理解前后交接，不自动带入输赢、唯一钥匙或永久参加。回到真实规则，核接收人、备用与无人接的处理。",
        ],
        [
          [
            "像接力，只取交接明确这一点。",
            "xiàng jiē lì zhǐ qǔ jiāo jiē míng què zhè yì diǎn",
            "Giống tiếp sức chỉ lấy điểm giao nhận rõ.",
            "The relay comparison borrows explicit handover.",
          ],
          [
            "比方亲切，不保证规则完整。",
            "bǐ fang qīn qiè bù bǎo zhèng guī zé wán zhěng",
            "Ví von thân thiện không bảo đảm quy tắc đầy đủ.",
            "A familiar analogy does not guarantee complete rules.",
          ],
        ],
      ),
      p(
        [
          "Đổi độ sâu, giữ ranh giới",
          "Change depth, retain boundaries",
          "变深度而保边界",
        ],
        [
          "Khách mới cần bước làm và nơi xem đầy đủ; người hợp tác cần vai trò, đối chiếu, dự phòng và việc chưa chốt. Không biến khác biệt tổ chức thành tính dân tộc, cũng không đổi quyền rút chỉ vì phiên bản khác người nghe.",
          "New visitors need actions and a route to full details; collaborators need roles, checks, backup and pending decisions. Organizational differences do not establish ethnic character, and exit rights must not change with the audience.",
          "新访客要步骤及完整说明入口，合作人要角色、核对、备用与待决。组织差异不证明民族性格，退出权不能随听众改变。",
        ],
        [
          [
            "深度可以变，退出权不能变。",
            "shēn dù kě yǐ biàn tuì chū quán bù néng biàn",
            "Độ sâu có thể đổi, quyền rút không thể đổi.",
            "Depth may change; withdrawal rights may not.",
          ],
          [
            "请用自己的话说无人接时怎么办。",
            "qǐng yòng zì jǐ de huà shuō wú rén jiē shí zěn me bàn",
            "Xin dùng lời mình nói làm gì khi không ai nhận.",
            "Explain in your own words what happens if no receiver arrives.",
          ],
        ],
      ),
    ],
    vocabulary: [
      [
        "类比",
        "lèi bǐ",
        "phép ví theo quan hệ",
        "analogy",
        "用相似关系帮助理解",
      ],
      ["接力", "jiē lì", "tiếp sức", "relay", "前后接续完成一项活动"],
      ["交接", "jiāo jiē", "bàn giao", "handover", "从前一人转交下一人"],
      ["值班", "zhí bān", "trực ca", "be on duty", "按安排负责一定时段"],
      ["备用", "bèi yòng", "dự phòng", "backup", "准备在需要时使用"],
      ["保管", "bǎo guǎn", "giữ bảo quản", "custody", "负责保存和看护"],
      ["排班", "pái bān", "xếp ca", "schedule shifts", "安排各人值班时间"],
      ["协商", "xié shāng", "thương lượng", "negotiate", "共同讨论安排"],
      ["退出", "tuì chū", "rút lui", "withdraw", "停止参加"],
      ["对应", "duì yìng", "tương ứng", "correspond", "两边关系相合"],
      ["义务", "yì wù", "nghĩa vụ", "duty", "按规则应履行的事项"],
      ["惩罚", "chéng fá", "hình phạt", "penalty", "对违反要求所作处理"],
      ["误解", "wù jiě", "hiểu lầm", "misunderstanding", "与原意不同的理解"],
      ["天生", "tiān shēng", "bẩm sinh", "innate", "生来具有而非本次形成"],
      ["归咎", "guī jiù", "quy lỗi", "attribute blame", "把问题原因责给某方"],
      ["入口", "rù kǒu", "cửa vào", "entry point", "开始了解的途径"],
    ],
    questions: [
      {
        ...c(
          "听甲规则，无人接钥匙时怎样做？",
          [
            "按约联系管理人，不留门外",
            "放门外就走",
            "随意交任何访客",
            "必须永远继续值班",
          ],
          0,
          "比方不能取代实际无人接处理。",
        ),
        skill: "listening",
      },
      c(
        "哪项是接力与甲规则的合用对应？",
        ["前后接手要明确", "谁慢谁输", "钥匙永远唯一", "退出必受比赛惩罚"],
        0,
        "只借关系，不能带入所有竞赛特征。",
      ),
      c(
        "为什么不能由一个相同译词推所有义务相同？",
        [
          "听者先前联想与实际规则未必对应",
          "所有语言永远无法沟通",
          "甲乙必有同一流程",
          "礼貌一定证明理解正确",
        ],
        0,
        "应回到规则并核理解。",
      ),
      c(
        "对合作管理者应补什么？",
        [
          "接收记录备用应急与待确认角色",
          "只重复比方更热情",
          "未经问乙便套甲规则",
          "把退出权省掉",
        ],
        0,
        "深度适配听众，权利条件保持一致。",
      ),
      c(
        "怎样解释本次误解较合理？",
        [
          "核类比边界、规则提供与先前经验",
          "直接判民族天生无责任",
          "认定全部访客都一样",
          "认为甲规则代表一国",
        ],
        0,
        "具体沟通原因不由文化标签代替。",
      ),
      c(
        "什么检查更能暴露带入的误会？",
        [
          "请对方复述下一步与无人接及退出",
          "只问听懂了吗",
          "把比方换得更亲切就结束",
          "要求同意所有民族评价",
        ],
        0,
        "以可核行动检验理解。",
      ),
      t(
        "完成表示按共同讨论形成安排的词：协___。答案限一个汉字。",
        "商",
        "甲的班次可以这样处理，不是必须永远参加。",
      ),
    ],
    sound: [
      "类比只选部分关系，不能代替完整规则。",
      "lèi bǐ zhǐ xuǎn bù fen guān xi bù néng dài tì wán zhěng guī zé",
      [
        "部分 bùfen và 关系 guānxi có âm sau nhẹ. Nhấn 不能代替, giữ ng ở 完整 wánzhěng chứ không trộn n của 完 với ng của 整.",
        "Keep second syllables light in 部分 bùfen and 关系 guānxi. Stress 不能代替; distinguish n in 完 from ng in 整 in 完整 wánzhěng.",
        "部分bùfen、关系guānxi后音节轻读。突出不能代替，完整wánzhěng分清完的n与整的ng。",
      ],
    ],
    extraSound: [
      "听众不同，解释深度与权利不能混为一谈。",
      "tīng zhòng bù tóng jiě shì shēn dù yǔ quán lì bù néng hùn wéi yì tán",
      [
        "Ngắt sau 不同, tách 深度 và 权利. 听众 tīngzhòng giữ ng hai âm, zh không bật hơi; 一 trước 谈 tán đọc yì.",
        "Pause after 不同, contrasting depth with rights. Preserve both ng endings in 听众 tīngzhòng and unaspirated zh; 一 before 谈 tán surfaces as yì.",
        "不同后分组，对照深度与权利。听众tīngzhòng两处ng、zh不送气；一在谈tán前连读为yì。",
      ],
    ],
    write: ["sentence", ["类比不能代替完整规则。", "解释深度不应改变退出权。"]],
    extraWriting: [
      [
        "Viết hai lời giải thích cho khách mới và người hợp tác, nêu giới hạn ví von.",
        "Explain to visitors and collaborators, making analogy limits explicit.",
        "向访客与合作人说明，明示类比边界。",
      ],
      "给新访客可说，像接力是帮助记住交给指定下一人，不是比赛；班次可协商、人可退出，无人接就联系管理人，不能放门外，并提供完整规则入口。给合作人要列接收角色、借归记录核对、备用钥匙管理与无人接处理，说明甲已规定而乙尚待确认，不假造共同流程。两版深度不同，义务与退出权不能一版有一版没。接力只合前后接手和交清楚，不带入胜负、唯一棒与必须一直参赛；跑快不等于核账准确。换成漂流书也可能误暗示自由交任何人，所以亲切比方仍要核范围。误解需看本次类比未限、规则未给和先前经验，不能推成民族天生集体或个人性格。最后请听者复述交谁、无人接怎么办、能否退出，使错误联想可见。跨文化沟通可用熟悉图像搭桥，却须回规则，不把共享词当共享全部义务。不同书屋具体制度另问，差异保留，理解在共同可核行动上建立。解释者也应允许对方指出比方不合用处，必要时舍弃比方而直接讲清步骤，不把形象本身当成必须维护的正确答案。",
    ],
    speak: [
      [
        "Giải thích điểm giống, điểm không giống rồi chuyển cách nói cho hai nhóm nghe.",
        "Explain matches and mismatches, then adapt to the two audiences.",
        "说对应与不对应，再向两类听众改述。",
      ],
      "我会先说接力帮助理解前一人交下一人和交接要明，却不是全部书屋规则。甲有备用，班可协商，人能退出，不是只有一棒、慢者输或永远参加。无人接不能留门外，要按约联系管理人；跑快也不能保证核记录对。对新访客用短步骤加完整说明入口，对合作管理人列接收者、借归核对、备用保管和缺人处理，分甲已知与乙待确认。两版用词深度可变，义务退出权不能变。我不会把误会叫某民族天生不负责任，应核是否比方没限、规则没给或先前经验不同。相同译词不能保证两边想到义务一样，换更亲切图像也可能带来新误解。最后让对方用自己话说下一步、没人接和退出，比只问懂不懂更能查理解。文化桥梁不是把差异消掉，也不是把差异定成天生性格，而是让相关行动可核。若比方继续误导，就直接讲规则，让听者有机会指出不合用的关系，不为保住一个形象而牺牲实际安排。比方只选若干关系，这些选择应当明示，而不是要求访客猜出哪些特点可以带入。已有误解也可成为检查说明缺口的线索。",
    ],
    review: [
      "Liệt hai điểm không tương ứng và một quyền phải giữ ở cả hai lời giải thích.",
      "Name two mismatches and a right that both explanations must preserve.",
      "列两处不对应与两版都必须保留的一项权利。",
    ],
  },
  {
    title: [
      "Tách nguyên nhân, tiêu chí và lựa chọn trong một bản tổng hợp",
      "Separating causes, criteria and choices in a synthesis",
      "综合中分清原因、标准与选择",
    ],
    text: "以下为虚构校园会话沙龙的三组材料，不是真实调查。来源甲，签到汇总：上月六场共九十次到场，本月三场共六十次，表格未去重。同事说，参加量少了三分之一，可见新主持法使大家失望，必须立即换回旧法。记录旁另写本月因场地检修少开三场，两月主题和考试安排也不同，没有记录每人的满意度。来源乙，六名受访者的意见：两位初学者希望有更多准备时间，两位较熟练者嫌等候太久，另两位关注能否稳定每周来一次。其中一人同时希望题目更难又希望大家都有发言机会。采访者没有按总体比例抽人，也没有问所有缺席者原因。来源丙，组织者方案：以后全部按水平分组并收取预约费，必然提升满意、减少迟到而且更公平。方案没有人手测算，也未说明费用是否使部分人无法参与。安需要给委员会写综合报告，有人建议她把数据写作原因、意见写作结论、方案写作事实，形成一条看上去顺畅的链。\n\n安先拆开三种问题。为何总到场次数下降，是解释过去的原因问题；什么样的沙龙算好，是选择评价标准的问题；下一月采用什么安排，是行动选择问题。九十到六十的总量下降真实地出现在表内，但场数从六降三，每场平均反而从十五到二十；去重人数与满意未知，所以不能只凭总量把责任定为新主持法。六份访谈能提示准备时间、等候、稳定性与挑战度这些关注点，不证明全体比例，更不自动回答什么造成上月变化。公平也不是表格里自己长出来的数字：是优先让初学者敢说、让熟练者获得挑战，还是让不同支付能力的人都能进入，需要公开说明判断依据及冲突。某个人同时提出两种需要并非数据错误，恰好提醒评价不必只有一条尺度。\n\n接着她把方案作为待比较选择，而非原因已证后的必然答案。分组可能改善难度匹配，也可能减少不同水平互相帮助，并增加主持需求；预约费可能影响出席，但会不会阻挡参与、怎样处理临时变更都尚未核。还可以保持混合组而增加准备环节，或在部分场次试分组，每项都需核人手、时间与谁受影响。安没有声称这些替代已获批准，也不把所有标准平均成一个没有说明权重的总分。报告先如实列记录及其单位，再归纳不同参与者关切，明确委员会选择标准的理由，最后比较各方案能回应哪些关切、代价与待补资料。后续若试行，应先说明检查什么、多久、哪种结果会促使调整，不能只问总体喜欢就把目标达成写满。委员会仍可能在相同事实下作不同取舍，这不是调查一定失败，而是事实判断与价值优先并非同一件事。新证据可改变某个原因解释，也可影响方案可行性，却不自动替大家决定何种公平最重要。最终综合让读者逐步看见证据怎样通向有限解释、解释在哪里尚未确定，以及行动为什么按某种标准被选，而不是用因此把尚未建立的关系黏成一条必然结论。读者可分别质疑计数单位、原因解释或优先选择，不必把整套顺畅故事当成一个不可分的判断；调查仍在继续时，也能说明已有资料允许哪种有限行动。",
    vi: "Sau đây là ba nhóm tư liệu hư cấu về buổi giao lưu hội thoại trong trường, không phải khảo sát thật. Nguồn A tổng hợp điểm danh: tháng trước sáu buổi có chín mươi lượt đến, tháng này ba buổi có sáu mươi lượt, chưa loại người lặp. Một đồng nghiệp nói lượng tham gia giảm một phần ba, rõ ràng cách dẫn mới làm mọi người thất vọng, phải lập tức quay về cách cũ. Ghi chú cho biết tháng này sửa địa điểm nên ít hơn ba buổi; chủ đề và lịch thi hai tháng cũng khác, không ghi mức hài lòng từng người. Nguồn B phỏng vấn sáu người: hai người mới cần thêm thời gian chuẩn bị, hai người khá hơn thấy đợi lâu, hai người khác quan tâm có thể đến đều mỗi tuần không. Một người vừa muốn câu khó hơn vừa muốn ai cũng có lượt nói. Không chọn người theo tỷ lệ toàn thể, cũng chưa hỏi mọi người vắng mặt. Nguồn C đề nghị từ nay chia tất cả theo trình độ và thu phí đặt chỗ, chắc chắn tăng hài lòng, giảm trễ và công bằng hơn. Phương án chưa tính nhân lực, chưa rõ phí có khiến ai không thể tham gia không. An phải tổng hợp cho ủy ban. Có người gợi dùng dữ liệu làm nguyên nhân, ý kiến làm kết luận, phương án làm sự thật để tạo chuỗi nghe trôi chảy.\n\nAn tách ba loại câu hỏi. Vì sao lượt đến giảm là giải thích nguyên nhân quá khứ; giao lưu thế nào được coi tốt là chọn tiêu chí đánh giá; tháng sau sắp xếp gì là lựa chọn hành động. Tổng từ chín mươi xuống sáu mươi đúng trong bảng, nhưng số buổi từ sáu xuống ba, bình quân mỗi buổi lại tăng từ mười lăm lên hai mươi. Chưa biết số người riêng biệt và hài lòng nên chưa thể đổ trách nhiệm cho cách dẫn mới chỉ từ tổng. Sáu phỏng vấn gợi các quan tâm về chuẩn bị, chờ, đều đặn và thử thách, chưa cho tỷ lệ toàn thể, cũng chưa tự trả lời vì sao tháng trước thay đổi. Công bằng không tự mọc thành con số trong bảng: ưu tiên người mới dám nói, người khá có thử thách hay người với khả năng chi trả khác đều tiếp cận được cần giải thích công khai căn cứ và xung đột. Một người muốn hai điều không phải dữ liệu lỗi mà nhắc rằng đánh giá có thể có nhiều thước đo.\n\nCô coi phương án là lựa chọn chờ so sánh, không phải đáp án tất yếu sau nguyên nhân đã chứng minh. Chia nhóm có thể hợp độ khó hơn nhưng giảm giúp đỡ chéo trình độ và tăng nhu cầu người dẫn. Phí có thể ảnh hưởng đến tham gia, song có cản người đến hay xử lý đổi kế hoạch đột xuất thế nào còn chưa kiểm. Cũng có thể giữ nhóm hỗn hợp mà thêm bước chuẩn bị, hoặc thử chia ở vài buổi; mỗi cách phải xem nhân lực, thời gian và ai chịu tác động. An không nói các cách thay đã được duyệt, cũng không lấy trung bình mọi tiêu chí thành điểm tổng chưa rõ trọng số. Báo cáo ghi dữ liệu cùng đơn vị trước, tổng hợp quan tâm của người khác nhau, nêu lý do ủy ban chọn tiêu chí, rồi so mỗi phương án đáp ứng gì, cái giá và thông tin còn thiếu. Nếu thử, cần nêu kiểm gì, trong bao lâu, kết quả nào sẽ khiến điều chỉnh, không chỉ hỏi thích chung rồi ghi mọi mục tiêu đã đạt. Cùng sự thật, ủy ban vẫn có thể chọn đánh đổi khác; đó chưa hẳn là khảo sát thất bại vì phán đoán sự kiện và ưu tiên giá trị khác nhau. Chứng cứ mới có thể sửa giải thích nguyên nhân hoặc tính khả thi, không tự quyết thay mọi người kiểu công bằng quan trọng nhất. Bản tổng hợp cuối cho thấy chứng cứ dẫn đến giải thích có giới hạn ra sao, ở đâu còn chưa chắc và vì sao hành động được chọn theo tiêu chí nhất định, thay vì dùng từ vì vậy để dán quan hệ chưa thiết lập thành một kết luận tất yếu. Người đọc có thể chất vấn riêng đơn vị đếm, cách giải thích nguyên nhân hoặc ưu tiên, không cần coi cả câu chuyện trôi chảy là một phán đoán không tách được. Trong khi khảo sát tiếp tục, vẫn có thể nêu hành động có giới hạn mà dữ liệu hiện tại cho phép.",
    en: "These are three fictional sources about a campus conversation group, not an actual survey. Source A's attendance totals show ninety visits across six sessions last month and sixty across three this month, without deduplication. A colleague interprets the one-third decline as disappointment caused by a new facilitation method and demands immediate reversal. Notes also record three cancellations for venue maintenance, different themes and examination schedules, and no individual satisfaction records. Source B interviews six people: two beginners want preparation time, two more proficient speakers dislike waiting, and two prioritize reliable weekly access. One wants both harder tasks and speaking opportunities for everyone. Interview selection does not represent population proportions, and not all absentees were asked why. Source C proposes universal level grouping with booking fees, guaranteeing satisfaction, punctuality and fairness without staffing estimates or examining financial exclusion. An must synthesize for a committee. Someone suggests a smooth chain treating totals as causes, opinions as conclusions and proposals as facts.\n\nAn separates three questions. Explaining the past attendance decline concerns causes; defining a good group concerns criteria; next month's arrangement concerns choice. The total decline is accurately tabulated, but sessions halve and average attendance rises from fifteen to twenty. Unique participants and satisfaction remain unknown, so totals alone cannot blame facilitation. Six interviews identify preparation, waiting, reliability and challenge as concerns, without establishing overall proportions or explaining last month's change. Fairness does not emerge automatically as a number: prioritizing beginners' confidence, proficient speakers' challenge or access across financial circumstances requires public justification and acknowledgment of conflict. One person's dual needs are not a data error; they reveal multiple possible evaluative dimensions.\n\nAn treats proposals as comparisons rather than inevitable consequences of a demonstrated cause. Grouping may improve difficulty matching but reduce cross-level help and require more facilitators. Fees may influence attendance yet create access barriers or problems with last-minute changes. Alternatives include mixed groups with preparation or limited grouping trials, each needing staffing, time and impact checks. None is already approved. She avoids averaging all criteria into an unexplained weighted score. The report states records and units, synthesizes different concerns, makes the committee's criterion choices explicit and compares each option's responses, costs and missing information. Any trial should specify checks, duration and findings that trigger revision, rather than convert general liking into proof of every goal. People may make different trade-offs under the same facts; that is not necessarily a failed survey because factual judgment and value priority differ. New evidence may revise causal explanation or feasibility without deciding which conception of fairness matters most. The synthesis exposes the steps from evidence to bounded explanation, remaining uncertainty and criterion-based action, rather than using therefore to glue unestablished relationships into necessity. Readers can then challenge the unit being counted, the interpretation being proposed or the priority being chosen separately, instead of being forced to accept or reject an entire smooth-looking story as one indivisible claim. While further inquiry continues, the report can still identify which limited actions the current evidence permits, rather than require either complete certainty or complete inactivity.",
    objectives: [
      [
        "Phân biệt giải thích nguyên nhân, chọn tiêu chí và quyết định hành động.",
        "Distinguish causal explanation, evaluative criteria and action choice.",
        "区分原因解释、评价标准与行动选择。",
      ],
      [
        "Tổng hợp tư liệu theo từng bước suy luận có thể kiểm tra.",
        "Synthesize through separately checkable inference steps.",
        "按可分别核查的推理步骤综合材料。",
      ],
    ],
    points: [
      p(
        [
          "Đơn vị đếm trước nguyên nhân",
          "Count units before explaining causes",
          "先核单位再解释原因",
        ],
        [
          "Lượt đến không phải người riêng biệt; tổng giảm cùng số buổi giảm, trong khi trung bình tăng. Điều đó không tự chứng minh cách dẫn tốt hay xấu. Tách điều mô tả đúng khỏi nguyên nhân chưa được phân biệt.",
          "Visits are not unique people. Totals fall with fewer sessions while the mean rises, proving neither good nor bad facilitation. Separate accurate description from unisolated causes.",
          "到场次数不是去重人数；场数下降而每场平均上升，不直接证明主持好坏。分准确描述与尚未区分的原因。",
        ],
        [
          [
            "总量下降，每场平均却上升。",
            "zǒng liàng xià jiàng měi chǎng píng jūn què shàng shēng",
            "Tổng giảm mà trung bình mỗi buổi tăng.",
            "The total falls while the per-session mean rises.",
          ],
          [
            "缺席原因尚未被同一指标记录。",
            "quē xí yuán yīn shàng wèi bèi tóng yī zhǐ biāo jì lù",
            "Lý do vắng chưa được ghi bằng cùng chỉ số.",
            "Absence reasons have not been recorded with a common indicator.",
          ],
        ],
      ),
      p(
        [
          "Tiêu chí không tự chọn phương án",
          "Criteria do not choose themselves",
          "标准与选择须说明",
        ],
        [
          "Thử thách, lượt nói và khả năng tiếp cận đều có thể có giá trị nhưng xung đột. Nêu vì sao ưu tiên, so phương án theo giá và điều chưa biết. Phỏng vấn không tự chứng minh phí tạo công bằng hoặc ai cũng muốn chia nhóm.",
          "Challenge, speaking access and affordability may all matter while conflicting. Explain priorities and compare costs and unknowns. Interviews do not establish that fees create fairness or everyone wants grouping.",
          "挑战、发言机会与可进入性都可有价值却冲突。说明优先理由，比较代价未知；访谈不自动证明收费更公平或全体要分组。",
        ],
        [
          [
            "相同事实下仍可能有不同取舍。",
            "xiāng tóng shì shí xià réng kě néng yǒu bù tóng qǔ shě",
            "Cùng sự thật vẫn có thể có lựa chọn đánh đổi khác.",
            "Identical facts can still permit different trade-offs.",
          ],
          [
            "试行要说明什么结果会改变建议。",
            "shì xíng yào shuō míng shén me jié guǒ huì gǎi biàn jiàn yì",
            "Thử nghiệm cần nêu kết quả nào đổi khuyến nghị.",
            "A trial should specify findings that would change advice.",
          ],
        ],
      ),
    ],
    vocabulary: [
      ["综合", "zōng hé", "tổng hợp", "synthesis", "把多种材料有关系地组织"],
      ["总量", "zǒng liàng", "tổng lượng", "total", "合计数量"],
      ["去重", "qù chóng", "loại trùng", "deduplicate", "剔除重复计入"],
      ["平均", "píng jūn", "trung bình", "mean", "总数按单位分配的数值"],
      ["检修", "jiǎn xiū", "kiểm tra sửa chữa", "maintenance", "检查并修理"],
      ["缺席", "quē xí", "vắng mặt", "absence", "应来而未到场"],
      ["熟练", "shú liàn", "thành thạo", "proficient", "技能运用比较自如"],
      ["挑战", "tiǎo zhàn", "thử thách", "challenge", "需要进一步努力的任务"],
      ["尺度", "chǐ dù", "thước đo", "evaluative scale", "判断大小好坏的标准"],
      [
        "权重",
        "quán zhòng",
        "trọng số",
        "weight",
        "各项在总判断中所占重要程度",
      ],
      [
        "可行性",
        "kě xíng xìng",
        "tính khả thi",
        "feasibility",
        "安排能否实际实施",
      ],
      [
        "取舍",
        "qǔ shě",
        "lựa chọn đánh đổi",
        "trade-off",
        "决定保留什么放弃什么",
      ],
      ["比例", "bǐ lì", "tỷ lệ", "proportion", "部分与整体的数量关系"],
      ["迟到", "chí dào", "đến muộn", "lateness", "晚于规定时间到达"],
      ["优先", "yōu xiān", "ưu tiên", "prioritize", "先考虑或处理"],
      ["黏合", "nián hé", "dán nối", "glue together", "把原本分开的东西粘连"],
    ],
    questions: [
      {
        ...c(
          "听签到数据，本月每场平均多少次到场？",
          ["二十次", "十五次", "六十次", "九十次"],
          0,
          "六十除三为二十，不能把总量当每场。",
        ),
        skill: "listening",
      },
      c(
        "签到汇总尚未直接给出什么？",
        ["去重人数与满意度", "上月总九十次", "本月三场", "上月六场"],
        0,
        "单位与未记录指标限制解释。",
      ),
      c(
        "六份访谈最适合支持什么？",
        [
          "识别不同关切而非全体比例",
          "全校都支持收费",
          "主持法已被证为下降原因",
          "所有缺席者动机已知",
        ],
        0,
        "可提示评价维度，不自动变总体因果。",
      ),
      c(
        "公平在报告中应怎样处理？",
        [
          "说明优先标准与冲突，不能从表格自动得出",
          "只要有总分就无需权重",
          "收费必然公平",
          "只听最熟练者便代表全体",
        ],
        0,
        "价值优先须给理由，数据不替人作全部选择。",
      ),
      c(
        "怎样评价分组和预约费？",
        [
          "作为待核收益代价的方案",
          "当成已证事实",
          "认为绝不会影响任何人",
          "称已经委员会批准",
        ],
        0,
        "可行性与谁被影响仍需检查。",
      ),
      c(
        "最清楚的综合结构是什么？",
        [
          "记录单位、有限解释、标准理由、选项条件",
          "用因此连成未经证明的必然链",
          "只问喜欢便宣布全目标达成",
          "相同事实必强制同一价值",
        ],
        0,
        "让读者分别检查每一步推理。",
      ),
      t(
        "完成表示各项目在总判断中所占份量的名词：权___。答案限一个汉字。",
        "重",
        "总分若使用它，需说明怎样设置与为什么。",
      ),
    ],
    sound: [
      "原因解释与评价标准不是同一个问题。",
      "yuán yīn jiě shì yǔ píng jià biāo zhǔn bú shì tóng yí gè wèn tí",
      [
        "Ngắt sau 解释, nhấn 不是同一个. 原因 yuányīn phân n; 评价 píngjià giữ ng của 评 rồi j không bật hơi.",
        "Group after 解释 and stress 不是同一个. Keep n endings in 原因 yuányīn and ng before unaspirated j in 评价 píngjià.",
        "解释后分组，突出不是同一个；原因yuányīn保n，评价píngjià保评的ng后接不送气j。",
      ],
    ],
    extraSound: [
      "新的证据可以修正解释，却不自动决定取舍。",
      "xīn de zhèng jù kě yǐ xiū zhèng jiě shì què bù zì dòng jué dìng qǔ shě",
      [
        "Ngắt trước 却; 修正 xiūzhèng phân x và zh, âm 正 giữ ng. 取舍 qǔshě có q bật hơi rồi sh quặt lưỡi.",
        "Pause before 却. Contrast x and retroflex zh in 修正 xiūzhèng, retaining ng. 取舍 qǔshě has aspirated q then retroflex sh.",
        "却前停顿；修正xiūzhèng分x与翘舌zh，正保ng；取舍qǔshě的q送气，接翘舌sh。",
      ],
    ],
    write: ["sentence", ["总量下降不等于每场变少。", "评价标准需要说明理由。"]],
    extraWriting: [
      [
        "Tổng hợp ba nguồn, đánh dấu nguyên nhân, tiêu chí và lựa chọn riêng.",
        "Synthesize the sources, separating causes, criteria and choices.",
        "综合三源，分原因、标准与选择。",
      ],
      "记录上月六场九十次、本月三场六十次，是总到场而非去重人数，每场平均十五变二十。场地检修、主题与考试也变，满意未记，不能把总下降直接归新主持。六份访谈提示准备、等候、稳定与挑战，选择不代表总体，亦不解释所有缺席。什么算好需要委员会说明标准，初学敢说、熟练挑战和支付能力不同者能进都可能重要且冲突，不由数据自动选优先。分组收费是待评方案，或改善匹配出席，亦可能少互助、增人手或挡参与，不能叫已证公平。混合加准备、部分分组可比较，也未批准。报告先列单位与限制，再归关切，明示标准理由，最后比较收益代价未知；若合总分要说明权重，不平均出看似客观答案。试行先定检查目标、时长与会促修订的结果，不只问喜欢。新证据能改原因解释和可行性，却未必消除价值分歧。让每一步可核比用因此黏成必然链更有用，读者可分别质疑统计、推断或优先，而不必把整套叙事全盘接受或拒绝。比如稳定每周一次和题目更难可以分别检查，不把总喜欢当两项都完成的证据。",
    ],
    speak: [
      [
        "Trình bày bản tổng hợp và giải thích vì sao dữ liệu chưa tự chọn một phương án.",
        "Present a synthesis and explain why the data do not select an option by themselves.",
        "口述综合，说明资料为何不自动选定方案。",
      ],
      "我先分三个问题，过去为何变、怎样算好、以后做什么。九十到六十是总次下降，场数六到三，每场十五到二十，去重和满意未知，检修主题考试也不同，不能只归主持新法。六名访谈给准备等候稳定挑战关切，不是总体比例或全体缺席原因。公平标准要说优先谁、为什么，初学敢说和熟练挑战、可支付参与都可能冲突，同人要两点也不是错误。分组收费是选择，需看匹配、人手、互助与排除，不能直接当事实。还可混合加准备或部分试组，每项查影响而非已批准。综合先讲记录单位，后有限解释、标准理由，最后比选项成本未知。用总分就交代权重，试行先定目标检查多久和何结果改建议。相同事实仍可能不同取舍，不一定是调查失败；新证据可修因果和可行性，不自动决定哪种公平最重要。因此不该把数据、意见、方案用因此粘成一条必然链，要使读者看清各步从哪里来、在哪里停，知道可分别质疑哪个判断而不是只能全盘站队。尤其同人同时要挑战和他人有机会，可作为改设计的线索，不该为求单一标准删掉。",
    ],
    review: [
      "Lấy một câu trong bài và xác định nó mô tả, giải thích, đánh giá hay đề nghị.",
      "Classify a statement as description, explanation, evaluation or proposal.",
      "选一句辨它是描述、解释、评价还是建议。",
    ],
  },
  {
    title: [
      "Sửa lập trường sau một phản bác thực chất",
      "Revising a position after a substantive objection",
      "在实质反对后修订立场",
    ],
    text: "以下为虚构课程设计研讨，不是本平台已经采用的规则。来源甲，安的初始提案：为了让所有人认真练习口语，每位学生都应每周公开一段录音，并由同伴留言；公开会使人更自律，也让别人从错误中学习，所以这应成为通过课程的必要条件。她把认真练习、获得反馈和公开展示连成一条必然关系，却没有提供公开比私下更有效的资料。来源乙，小林的反对：有人愿向教师交录音，却不愿把自己的声音与个人经历向全班长期展示；公开也可能使人选最安全的内容，而非真正困难的表达。若把同意公开当作及格条件，所谓自愿就不成立。不过小林没有否定口语练习，也不反对有人主动分享；他问的是为什么所有人的学习目标必须依靠同一种公开方式，以及谁能听、保留多久、可否退出。另一位同学只说这个主意太差，安原本准备把两种反对都当作怕努力，但后来发现小林指出的是目标与手段之间未证明的联系。\n\n安先复述这一点，承认自己的初稿把公开假定为认真学习的唯一途径，忽略了展示边界与评价条件的冲突。她保留定期口语实践和获得反馈的目标，撤回强制向全班公开的要求，提出私下提交给指定评价者、另设可选分享的修订版本。谁可访问、用途、保留与退出应在参与前说清，分享许可与学习评价分开，不因拒绝公开自动扣分。她也不把说清就当成已经有足够保护，具体安排仍需审核。有人建议改成所有人交文字就能彻底解决，安指出，若目标是口语，文字不能自动证明发音与实时表达；不能为方便把未评估说成已达标。可研究更短、内容自选的口语任务或在可支持的条件下由教师单独评价，但是否可行、工作量如何都待验证，不能口头宣布所有障碍已消失。\n\n修订后的说明不是把原稿偷偷换掉。安写明原目标是什么，哪项反对触及了哪条假设，撤回什么、保留什么以及新增了哪些待核问题。她没有为了显得善于倾听而把所有反对都同等接受：一句太差需要追问理由，而小林给出了能改变方案的具体联系；如果以后发现公开分享确有某种学习收益，仍需比较它与进入条件和选择权的关系，不会自动恢复强制。反过来，保留口语目标也不等于永远保原考核形式。研讨者计划先征求不同参与意愿者对修订流程的意见，检查任务是否仍测到目标、反馈能否及时、退出是否实际可行，再由有权课程组决定是否试行。参与意愿不等于公开授权，讨论中的样例也不能拿去当真实学生材料。安结束发言时说，我改变的是把公开当必要条件的结论，理由是原先没有证明手段唯一且忽略了真实代价；我没有放弃口语学习，也没有声称新版本已经成功。可追溯的立场修订让听众看见学习与判断发生在哪里，而不是只听见我接受建议这样的礼貌句。稳健并非永不改变，也不是谁反对就转向，而是有理由地改动承诺范围，同时承担尚未回答的问题，并让下一轮证据有机会继续改变方案。",
    vi: "Đây là buổi thảo luận thiết kế khóa học hư cấu, không phải quy tắc nền tảng đã áp dụng. Nguồn A là đề xuất đầu của An: để mọi người nghiêm túc luyện nói, mỗi sinh viên phải công khai một đoạn thu âm mỗi tuần, cho bạn học bình luận; công khai khiến tự giác hơn, người khác học từ lỗi nên phải là điều kiện qua khóa. Cô nối luyện nghiêm túc, nhận phản hồi và trình bày công khai thành quan hệ tất yếu nhưng chưa đưa chứng cứ công khai hiệu quả hơn riêng tư. Nguồn B là phản bác của Lâm: có người sẵn lòng nộp giáo viên nhưng không muốn giọng và trải nghiệm cá nhân lưu lâu trước cả lớp; công khai còn có thể khiến chọn nội dung an toàn thay vì phần diễn đạt thật sự khó. Nếu đồng ý công khai là điều kiện đậu thì không còn tự nguyện. Lâm không phủ định luyện nói hay người chủ động chia sẻ; anh hỏi vì sao mục tiêu mọi người phải dựa cùng một kiểu công khai, ai được nghe, giữ bao lâu, rút được không. Người khác chỉ nói ý tưởng quá tệ. An định coi cả hai là sợ cố gắng, rồi nhận ra Lâm chỉ liên hệ chưa chứng minh giữa mục tiêu và phương tiện.\n\nAn nhắc lại chính xác, thừa nhận bản đầu coi công khai là đường duy nhất học nghiêm túc, bỏ qua xung đột giữa phạm vi trưng bày và điều kiện đánh giá. Cô giữ mục tiêu luyện nói thường xuyên, nhận phản hồi, rút yêu cầu bắt buộc công khai cả lớp và đề nghị bản sửa nộp riêng người đánh giá được chỉ định, thêm mục chia sẻ tùy chọn. Ai truy cập, mục đích, thời hạn lưu và cách rút cần rõ trước tham gia; quyền chia sẻ tách khỏi đánh giá, không tự trừ điểm vì từ chối công khai. Nói rõ chưa chứng minh đã đủ bảo vệ, cách làm cụ thể vẫn cần xét. Có người đề nghị ai cũng nộp chữ là giải quyết hết. An chỉ ra nếu mục tiêu là nói thì chữ không tự chứng minh phát âm và diễn đạt trực tiếp; không vì tiện mà gọi chưa đánh giá thành đã đạt. Có thể nghiên cứu nhiệm vụ nói ngắn hơn, tự chọn nội dung hoặc giáo viên đánh giá riêng khi điều kiện hỗ trợ được, nhưng tính khả thi và khối lượng còn cần kiểm, không tuyên bố miệng rằng mọi cản trở biến mất.\n\nLời giải thích sửa không lặng lẽ thay bản gốc. An nêu mục tiêu cũ, phản bác nào đụng giả định nào, rút gì, giữ gì và thêm việc chưa kiểm nào. Cô không nhận mọi phản đối ngang nhau chỉ để tỏ biết nghe: câu quá tệ cần hỏi lý do, còn Lâm nêu liên hệ cụ thể làm đổi phương án. Nếu sau này thấy chia sẻ công khai có lợi học tập nào đó, vẫn cần cân với điều kiện tham gia và quyền chọn, không tự khôi phục bắt buộc. Giữ mục tiêu nói cũng không nghĩa giữ mãi hình thức kiểm tra cũ. Nhóm dự định hỏi người có mức sẵn lòng tham gia khác nhau về quy trình sửa, kiểm nhiệm vụ còn đo đúng mục tiêu không, phản hồi có kịp không, rút có thực hiện được không, rồi nhóm phụ trách có thẩm quyền quyết định thử. Sẵn lòng tham gia không đồng nghĩa cho công khai; ví dụ thảo luận cũng không được lấy làm dữ liệu sinh viên thật. An kết rằng cô đổi kết luận coi công khai là điều kiện bắt buộc vì chưa chứng minh phương tiện duy nhất, lại bỏ qua chi phí thực; cô chưa bỏ học nói và chưa nói bản mới thành công. Sửa lập trường có thể lần theo cho người nghe thấy học và phán đoán thay đổi ở đâu, không chỉ nghe câu lịch sự tôi nhận góp ý. Vững vàng không phải không bao giờ đổi hay ai phản đối cũng quay, mà có lý do khi đổi phạm vi cam kết, nhận trách nhiệm với điều chưa trả lời và để chứng cứ vòng sau tiếp tục thay phương án.",
    en: "This is a fictional course-design seminar, not a rule already adopted by this platform. Source A is An's initial proposal: every student must publish one weekly recording for peer comments to ensure serious speaking practice. Public exposure supposedly increases discipline and lets others learn from errors, so it should be required to pass. She connects practice, feedback and publication as necessary without evidence that public work outperforms private work. Source B, Lin, objects that some willingly submit to teachers without wanting voices and personal experiences displayed to classmates long-term. Publication may encourage safe content rather than difficult expression. Consent conditioned on passing is not voluntary. He rejects neither speaking practice nor optional sharing, but questions the necessity of one public format, audience, retention and withdrawal. Another person simply calls the idea terrible. An initially treats both as avoiding effort, then recognizes Lin's specific challenge to an unproven link between goal and means.\n\nShe restates that challenge, acknowledging her assumption that publication alone produces serious study and her neglect of display boundaries conflicting with assessment. She recognizes that the original passing condition made sharing compulsory despite calling it voluntary. Regular speaking and feedback remain; mandatory class-wide publication is withdrawn. She proposes private submission to a designated assessor plus optional sharing. Access, purpose, retention and exit must be explained beforehand; sharing permission and learning evaluation stay separate, without automatic deductions for refusing publicity. Explanation alone does not prove adequate protection; arrangements still need review. A suggestion that everyone submit writing would not establish pronunciation or live expression when speaking is the target. Unassessed work cannot become achieved proficiency for convenience. Shorter oral tasks with chosen content or supported individual teacher assessment could be explored, but feasibility and workload remain unverified, rather than every obstacle being declared solved.\n\nAn does not silently replace the initial proposal. Her revision names the original goal, the objection challenging a particular assumption, withdrawals, retained commitments and newly open questions. She does not accept all opposition equally to appear receptive. Terrible needs reasons; Lin supplies a connection that changes the plan. Evidence of a public-sharing benefit would still require balancing access and choice, not automatically restore compulsion. Retaining speaking goals does not freeze assessment format forever. The group plans feedback from people with differing willingness, checking task alignment, timely assessment and practicable withdrawal before authorized course leaders decide on piloting. Participation interest is not publication permission, and seminar examples cannot become real student records. An says her changed conclusion concerns compulsory publicity because uniqueness of means was unproven and real costs were ignored. She has abandoned neither speaking nor uncertainty about the revision's success. Traceable revision exposes where learning and judgment occur, beyond a polite acceptance of suggestions. Robustness means neither never changing nor turning with every objection: it means reasoned changes to commitments, responsibility for unanswered questions and openness to the next round of evidence. Listeners can distinguish genuine revision of the disputed assumption from decorative concessions that leave the original obligation intact, and from abandoning a defensible learning aim merely to make disagreement disappear.",
    objectives: [
      [
        "Chỉ ra phản bác đã thay đổi giả định và kết luận nào.",
        "Identify the assumption and conclusion changed by an objection.",
        "指出反对改变了哪项假设与结论。",
      ],
      [
        "Trình bày bản sửa có thể lần theo mà không tuyên bố thành công chưa kiểm.",
        "Present a traceable revision without claiming untested success.",
        "给出可追溯修订，不宣称未经验证的成功。",
      ],
    ],
    points: [
      p(
        [
          "Giữ mục tiêu, xét phương tiện",
          "Retain the aim, examine the means",
          "保目标而审手段",
        ],
        [
          "Lâm không phủ định học nói mà phản bác công khai bắt buộc là đường duy nhất. An có thể giữ luyện nói và phản hồi, rút nghĩa vụ công khai. Nhưng không đổi bài viết thành bằng chứng phát âm khi chưa đánh giá.",
          "Lin challenges compulsory publicity as the sole means, not speaking itself. An can retain practice and feedback while withdrawing publication. Writing must not become evidence of pronunciation without assessment.",
          "小林反对强制公开作为唯一手段，不是否定口语。可保练习反馈、撤公开义务，却不能把文字未评口语说成发音已达。",
        ],
        [
          [
            "改变手段不等于放弃学习目标。",
            "gǎi biàn shǒu duàn bù děng yú fàng qì xué xí mù biāo",
            "Đổi phương tiện không đồng nghĩa bỏ mục tiêu học.",
            "Changing means is not abandoning the learning goal.",
          ],
          [
            "尚未评估，不能写成已经达标。",
            "shàng wèi píng gū bù néng xiě chéng yǐ jīng dá biāo",
            "Chưa đánh giá không thể ghi đã đạt chuẩn.",
            "Unassessed cannot be reported as achieved.",
          ],
        ],
      ),
      p(
        ["Sửa có thể lần theo", "Make revision traceable", "修订可追溯"],
        [
          "Nêu mục tiêu ban đầu, giả định bị phản bác, phần rút, phần giữ và điều phải kiểm. Không coi mọi câu phản đối đều có căn cứ ngang nhau; không chỉ đổi lời lịch sự mà giữ nguyên nghĩa vụ gây tranh chấp.",
          "Name the original aim, challenged assumption, withdrawn and retained commitments, and checks still needed. Objections need reasons; a polite wording change that retains the disputed duty is not substantive revision.",
          "写原目标、被反对触及的假设、撤回与保留、待核事项。反对需理由，不能只换客气词而保原争议义务，也不把所有反对当同样有据。",
        ],
        [
          [
            "我撤回强制公开，不撤回口语实践。",
            "wǒ chè huí qiáng zhì gōng kāi bù chè huí kǒu yǔ shí jiàn",
            "Tôi rút công khai bắt buộc, không rút thực hành nói.",
            "I withdraw compulsory publication, not speaking practice.",
          ],
          [
            "新版本仍需检查是否可行。",
            "xīn bǎn běn réng xū jiǎn chá shì fǒu kě xíng",
            "Bản mới vẫn cần kiểm khả thi.",
            "The revision still needs feasibility checks.",
          ],
        ],
      ),
    ],
    vocabulary: [
      ["修订", "xiū dìng", "sửa có xem xét", "revise", "根据问题重新修改"],
      [
        "实质",
        "shí zhì",
        "thực chất",
        "substantive core",
        "真正涉及的核心内容",
      ],
      ["假设", "jiǎ shè", "giả định", "assumption", "尚需检验的前提判断"],
      ["手段", "shǒu duàn", "phương tiện", "means", "实现目标的方法"],
      ["强制", "qiáng zhì", "bắt buộc", "compulsory", "不以本人选择为条件"],
      ["自律", "zì lǜ", "tự giác kỷ luật", "self-discipline", "自我约束行为"],
      ["受众", "shòu zhòng", "người tiếp nhận", "audience", "能够接触内容的人"],
      ["保留", "bǎo liú", "giữ lại", "retain", "继续保有而不撤去"],
      ["撤回", "chè huí", "rút lại", "withdraw", "收回先前提出的要求"],
      ["许可", "xǔ kě", "cho phép", "permission", "明确允许"],
      ["扣分", "kòu fēn", "trừ điểm", "deduct marks", "从已有分数减去"],
      ["评估", "píng gū", "đánh giá", "assess", "按目标与证据判断"],
      [
        "可追溯",
        "kě zhuī sù",
        "có thể lần theo",
        "traceable",
        "能查明变化的来源过程",
      ],
      ["让步", "ràng bù", "nhượng bộ", "concession", "接受部分反对而调整"],
      [
        "稳健",
        "wěn jiàn",
        "vững vàng có căn cứ",
        "robust",
        "考虑充分而可经检验",
      ],
      ["承诺", "chéng nuò", "cam kết", "commitment", "明确答应承担的事项"],
    ],
    questions: [
      {
        ...c(
          "听小林反对，他否定什么？",
          [
            "所有人必须同样公开才能及格",
            "一切口语练习",
            "所有自愿分享",
            "一切教师反馈",
          ],
          0,
          "反对针对目标与强制手段的未证联系。",
        ),
        skill: "listening",
      },
      c(
        "安修订后保留什么？",
        [
          "定期口语与反馈目标",
          "必须全班公开",
          "拒绝公开自动扣分",
          "已证明新版成功",
        ],
        0,
        "分保留目标与撤回手段。",
      ),
      c(
        "为什么全改交文字不是自动解决？",
        [
          "不能据此证明发音与实时口语",
          "文字永远无学习价值",
          "任何人都不愿写",
          "所有口语必须公开",
        ],
        0,
        "评价目标不能为方便偷换，未评不装已达。",
      ),
      c(
        "有证据显示公开有收益会自动推出什么吗？",
        [
          "不会，还需权衡进入条件与选择权",
          "必须恢复所有强制",
          "先前反对全是谎言",
          "所有人已授权公开",
        ],
        0,
        "收益不自动决定唯一手段及权限。",
      ),
      c(
        "可追溯修订应包含什么？",
        [
          "原目标、被挑战假设、撤保部分与待核",
          "偷偷换文不留解释",
          "只说我接受建议",
          "把每个反对都当正确",
        ],
        0,
        "说明理由怎样改了结论，而非仅礼貌姿态。",
      ),
      c(
        "试行前哪些状态仍须分清？",
        [
          "意愿与公开许可、建议与批准、待核与成功",
          "愿讨论即已授权真实记录",
          "说清即证明全部安全",
          "目标保留即形式永不改",
        ],
        0,
        "修订不制造新未经验证的保证。",
      ),
      t(
        "完成表示依问题重新修改的词：修___。答案限一个汉字。",
        "订",
        "应说明原假设和改动理由，让过程可检查。",
      ),
    ],
    sound: [
      "修改结论需要说明哪项理由改变了判断。",
      "xiū gǎi jié lùn xū yào shuō míng nǎ xiàng lǐ yóu gǎi biàn le pàn duàn",
      [
        "Ngắt sau 说明, nhấn 哪项理由. 判断 pànduàn phân p bật hơi và d không bật hơi; 了 le nhẹ, đừng kéo thành liǎo.",
        "Group after 说明 and stress 哪项理由. 判断 pànduàn contrasts aspirated p with unaspirated d; keep 了 le light rather than liǎo.",
        "说明后分组，突出哪项理由；判断pànduàn区分p送气与d不送气，了le轻读，不读liǎo。",
      ],
    ],
    extraSound: [
      "保留学习目标，并不等于坚持原来的强制办法。",
      "bǎo liú xué xí mù biāo bìng bù děng yú jiān chí yuán lái de qiáng zhì bàn fǎ",
      [
        "Ngắt sau 目标, nhấn 并不等于. 强制 qiángzhì có q bật hơi rồi zh không bật hơi; giữ ng cuối 强.",
        "Pause after 目标 and stress 并不等于. 强制 qiángzhì has aspirated q followed by unaspirated retroflex zh, with ng retained in 强.",
        "目标后停顿，突出并不等于；强制qiángzhì的q送气、zh不送气，强保ng韵尾。",
      ],
    ],
    write: [
      "sentence",
      ["改变手段不等于放弃目标。", "新版本尚未证明已经成功。"],
    ],
    extraWriting: [
      [
        "Viết lập trường đã sửa và giải thích phản bác thay đổi cam kết nào.",
        "Write the revised position and explain which commitment the objection changed.",
        "写修订立场，说明反对改变了哪项承诺。",
      ],
      "我原提每周公开录音作为及格必要条件，认为会促自律与互学，却没有证据证明公开是认真口语的唯一路。小林不否定练习和自愿分享，而指出展示个人声音经历、长期访问与选择权问题，强制及格不能称自愿。这反对触及目标与手段未证联系，所以我撤强制全班公开，保定期口语及反馈，提私下给指定评价者与另设可选分享。访问用途保留退出要先明，分享许可与评价分开，不拒公开就扣分；具体保护仍需审，不因说清就宣称足够。也不把文字任务自动当发音已达，口语目标可研究短、自选内容与支持下单独评价，工作量可行待核。修订明写原目标、受挑战假设、撤保与新问题，不偷偷换稿或只说接受建议。一句太差需追理由，不能与实质反对同等当有据。以后公开若有收益仍要权衡，不自动复强制；保目标也不冻原形式。最后由有权课程组评估试行，查目标对齐反馈及时与退出实际可行，我不称新版成功，而让后续证据继续改变承诺范围。讨论中的样例不能直接当作已获公开授权的真实学生资料。",
    ],
    speak: [
      [
        "Trình bày thay đổi lập trường, lý do và điều còn cần kiểm tra.",
        "Present the revised position, its reason and outstanding checks.",
        "说明立场改变、理由及仍需核查事项。",
      ],
      "我改变的是把强制公开当作及格条件，不是放弃口语。原稿把公开、自律与反馈连成必然，却未证明比私下更好。小林指出有人愿交教师不愿全班长期听，公开还可让人选安全内容，及格绑许可不是自愿。他给具体理由，不同于一句太差。我保定期练习反馈，撤全班强制，提出指定评价者私交和可选分享，访问用途保留退出要明，拒公开不自动扣分，具体仍需审。不能为了方便让文字替代发音证明，未评估不装已达标，可查短自选口语或支持下个别评，工作量可行未定。修订要列原目标、哪假设受反对、撤什么保什么和待核，不偷偷替换也不只说接受。后来若知公开有益仍需权衡，不自动恢复强制；保目标不等于原形式永不改。由有权者看目标是否测到、反馈及时及退出可行再决定试，不把参与意愿当授权。这样听众能追理由如何改变承诺，也知道我没宣称新版本成功，让下一轮证据有机会继续修，而非永不变或一被反对就全弃。讨论参与意愿仍不是公开许可，保留这条边界也是新方案必须核实的内容。",
    ],
    review: [
      "Nói rõ một điều rút lại, một mục tiêu giữ lại và một kiểm tra chưa làm.",
      "Name one withdrawal, one retained aim and one outstanding check.",
      "说一项撤回、一项目标保留与一项尚待检查。",
    ],
  },
];

export const chineseLevel9ExpansionLessons = drafts.map((draft, index) =>
  buildChineseCandidate(9, index + 11, draft),
);
