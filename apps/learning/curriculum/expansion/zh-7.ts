import { choice as c, typing as t } from "../en-a1.js";
import {
  buildChineseCandidate,
  chinesePoint as p,
  type ChineseCandidate,
} from "./chinese-candidate.js";

const drafts: ChineseCandidate[] = [
  {
    title: [
      "So bài thơ gốc và lời diễn nghĩa sát",
      "Comparing a poem with a literal paraphrase",
      "比较原创诗与字面释义",
    ],
    text: "以下两份来源都是本课原创的虚构阅读材料。来源甲是一首短诗：旧站台把黄昏折进衣袋，末班车还没有名字。母亲说路不远，我却把票根握出一道河。风从空椅间经过，像有人轻轻让出一句话。来源乙是同学给出的字面释义：一个人在傍晚的旧站台等车，想起母亲说目的地不远，手里握着票根，旁边有空椅子，风吹过去。他把不容易直接说明的句子转换成了事件顺序，读者因此大致知道谁在什么地方、拿着什么东西。安读完说，乙把甲说清了，所以所有诗意都已经完整保留，只是去掉没用的装饰。小林不同意，认为事件框架变清楚和表达效果全部等同是两种判断。\n\n两人回看甲，发现站台折黄昏让时间像能收藏的物件，票根握出河把手中的小纸片与阻隔、距离联系起来；这些联系不是在报道真的有一条河，也不要求读者只接受一种象征解释。末班车没有名字与路不远之间存在张力：实际路程可能有限，离开熟悉之处的感受却未必容易量化。空椅和让出一句话又保留了未被说出的部分，声音、停顿与先后位置共同构成阅读感。乙没有说错所有事件，但把这些不确定的联想收成了比较固定的说明。若把票根握出河直接释为一定有人落水，反而会添加甲没有的情节。安于是区分可直接指出的措辞、由措辞支持的多种理解和无法从片段确定的背景，例如人物年龄、车次、母亲是否在场。她没有把不知道背景等同于任何解释都同样充分。\n\n比较时，小林先肯定乙对初读者的帮助，再指出它更适合说明事件，不足以替代原诗的语气与空间。安把学习笔记写成三列：乙保留什么，乙削弱什么，自己的解释依据哪处语言。她尝试把乙再译回诗句，发现单纯恢复站台、母亲、票根等名词，仍不自动恢复折、握出和让出形成的关系。老师让大家用朗读试验不同停顿，并说明这只能帮助体验表达，不是用一次朗读证实唯一正确含义。安最后认为，释义是阅读入口而不是原作的等价替身；评价一种改写，需要先说明目的，再讨论它带来的清晰与失去的开放性，既不因它不够诗意就说毫无价值，也不因它易懂就把原文所有细节当成可删除的负担。",
    vi: "Hai nguồn dưới là học liệu hư cấu do bài này sáng tác. A là thơ ngắn: sân ga cũ gấp hoàng hôn vào túi áo, chuyến cuối chưa có tên. Mẹ bảo đường chẳng xa, tôi lại nắm cuống vé thành một dòng sông. Gió qua ghế trống, như ai nhẹ nhường một câu chưa nói. B là diễn nghĩa sát của bạn học: một người đợi xe ở ga cũ chiều tối, nhớ mẹ bảo đích không xa, cầm cuống vé, bên có ghế trống, gió thổi. Bạn đổi câu khó tả trực tiếp thành chuỗi sự kiện, giúp biết sơ ai ở đâu, cầm gì. An nói B đã làm rõ nên giữ trọn mọi ý thơ, chỉ bỏ trang trí vô ích. Lâm phản đối: rõ khung sự kiện không đồng nghĩa toàn bộ hiệu quả biểu đạt giống nhau.\n\nXem lại A, gấp hoàng hôn khiến thời gian như vật cất được, nắm vé thành sông nối giấy nhỏ trong tay với khoảng cách/ngăn cách. Đó không báo có sông thật, cũng không bắt chỉ một tượng trưng đúng. Chuyến cuối không tên căng với đường chẳng xa: đường thực có thể ngắn, cảm giác rời quen thuộc chưa dễ lượng hóa. Ghế trống, nhường một câu giữ điều chưa nói, âm, ngắt, vị trí cùng tạo cảm nhận. B không sai mọi sự kiện nhưng thu liên tưởng mở thành lời khá cố định. Nếu diễn vé thành sông là chắc có người rơi nước thì lại thêm tình tiết không có. An chia từ trực tiếp chỉ được, nhiều cách hiểu được từ hỗ trợ và nền chưa biết như tuổi, chuyến xe, mẹ có ở đó không. Thiếu nền cũng không khiến mọi cách hiểu đầy đủ chứng cứ như nhau.\n\nLâm trước nhận B có ích với lần đọc đầu, rồi chỉ mục tiêu giải sự kiện không thay được giọng/khoảng trống thơ. An ghi ba cột: B giữ gì, làm yếu gì, giải thích mình dựa chỗ nào. Thử đổi B về thơ, chỉ phục hồi danh từ ga, mẹ, vé vẫn không tự phục hồi quan hệ do gấp, nắm thành, nhường tạo. Cô cho thử đọc với các chỗ ngắt khác, nói đây giúp trải nghiệm cách biểu đạt chứ không một lần đọc chứng minh nghĩa duy nhất. An kết luận diễn nghĩa là cửa vào, không bản thay tương đương; đánh giá cải biên phải nêu mục đích rồi cân rõ ràng và độ mở mất, không vì ít thơ mà vô giá trị, cũng không vì dễ hiểu mà coi mọi chi tiết gốc là gánh nặng xóa được. Người học cần giữ cả hai văn bản để còn trở về đối chiếu bằng chứng thay vì chỉ nhớ lời kết luận của người diễn giải.",
    en: "Both sources are original fictional reading material written for this lesson. Source A is a short poem: the old platform folds dusk into a coat pocket; the last bus has no name yet. Mother says the journey is short, but I grip a river into the ticket stub. Wind crosses empty chairs as if someone gently makes room for an unspoken sentence. Source B is a classmate's literal paraphrase: someone waits at an old station at dusk, remembers the mother's comment about the short journey, holds a ticket stub beside empty chairs and feels the wind. Turning difficult expressions into events helps an initial reader identify who is where and holding what. An says this preserves all poetic meaning and merely removes useless decoration. Lin distinguishes a clearer event framework from identical expressive effect.\n\nIn A, folding dusk makes time seem collectible; gripping a river connects a small paper object with distance or separation. This does not report a real river or require one exclusive symbolic reading. The unnamed last bus creates tension with the supposedly short journey: physical distance may be limited while leaving familiarity resists measurement. Empty chairs and the yielded sentence retain what is unsaid; sound, pauses and position contribute. B does not falsify every event, but fixes some open associations. Interpreting the river as definite drowning would add an absent incident. An separates observable wording, interpretations supported by it and unknown background such as age, vehicle identity or the mother's presence. Missing background does not make every interpretation equally supported.\n\nLin acknowledges B's usefulness as an introduction before noting its limits as a substitute for tone and openness. An records what it retains, weakens and what wording supports each interpretation. Restoring the nouns platform, mother and ticket does not alone restore relations created by fold, grip into and make room. Reading aloud with different pauses explores expression without proving one final meaning. A paraphrase is an entry rather than an equivalent replacement. Assessing it requires a purpose and trade-offs between clarity and openness, neither dismissing it for reduced poetry nor treating every original detail as a removable burden.",
    objectives: [
      [
        "So thông tin sự kiện giữ được với quan hệ hình ảnh và độ mở bị giảm.",
        "Compare retained events with weakened imagery relations and openness.",
        "比较保留的事件与削弱的意象关系和开放性。",
      ],
      [
        "Nêu cách hiểu có căn cứ mà không thêm tình tiết hay chốt nghĩa duy nhất.",
        "Support an interpretation without inventing events or claiming an exclusive meaning.",
        "给有依据的理解，不补情节或宣布唯一含义。",
      ],
    ],
    points: [
      p(
        [
          "Quan hệ của từ, không chỉ vật được kể",
          "Relations between words, not only named objects",
          "看词间关系而不只看物件",
        ],
        [
          "折、握出、让出 tạo liên hệ giữa vật với thời gian, khoảng cách và lời chưa nói. Diễn nghĩa liệt danh từ giữ khung nhưng không tự giữ những quan hệ ấy.",
          "Fold, grip into and make room connect objects to time, distance and withheld speech. A noun-and-event paraphrase retains a framework without automatically preserving those relations.",
          "折、握出、让出把物件与时间、距离和未说话语连起来。名词事件释义保留框架，不自动保留这些关系。",
        ],
        [
          [
            "恢复名词不等于恢复意象关系。",
            "huī fù míng cí bù děng yú huī fù yì xiàng guān xi",
            "khôi phục danh từ không nghĩa khôi phục quan hệ hình ảnh",
            "Restoring nouns does not restore imagery relations",
          ],
          [
            "这里的河不必理解成真实情节。",
            "zhè lǐ de hé bù bì lǐ jiě chéng zhēn shí qíng jié",
            "sông ở đây không cần hiểu là sự kiện thật",
            "The river need not be read as a literal incident",
          ],
        ],
      ),
      p(
        [
          "Độ mở vẫn cần chứng cứ",
          "Openness still requires evidence",
          "开放性仍要依据",
        ],
        [
          "Có nhiều liên tưởng không nghĩa tùy ý. Gắn mỗi cách hiểu với câu, giữ nền chưa biết; rõ sự kiện và bằng toàn bộ hiệu quả là hai thước đo cần phân biệt theo mục đích.",
          "Multiple associations are not arbitrary license. Tie readings to wording and retain unknowns; event clarity and complete expressive equivalence are different purpose-dependent standards.",
          "联想可多不代表随意。每种理解对应措辞并保留未知，事件清楚与表达等价是按目的区分的两种标准。",
        ],
        [
          [
            "背景未知不表示任何解释都一样充分。",
            "bèi jǐng wèi zhī bù biǎo shì rèn hé jiě shì dōu yī yàng chōng fèn",
            "nền chưa biết không khiến mọi giải thích ngang đủ",
            "Unknown background does not make every explanation equally adequate",
          ],
          [
            "释义可以帮助进入，却不能完全替代原诗。",
            "shì yì kě yǐ bāng zhù jìn rù què bù néng wán quán tì dài yuán shī",
            "diễn nghĩa giúp vào nhưng không thay trọn thơ",
            "A paraphrase can introduce without replacing the poem fully",
          ],
        ],
      ),
    ],
    vocabulary: [
      ["释义", "shì yì", "diễn nghĩa", "paraphrase", "用较直接的话说明含义"],
      ["票根", "piào gēn", "cuống vé", "ticket stub", "使用后保留的一部分票"],
      [
        "意象",
        "yì xiàng",
        "hình tượng thơ",
        "poetic image",
        "带有感受联想的具体形象",
      ],
      ["象征", "xiàng zhēng", "tượng trưng", "symbolize", "以形象联系其他意义"],
      ["张力", "zhāng lì", "sức căng", "tension", "不同意义并置形成的作用"],
      ["量化", "liàng huà", "lượng hóa", "quantify", "用数量表达"],
      [
        "联想",
        "lián xiǎng",
        "liên tưởng",
        "association",
        "由一项想到另一项的联系",
      ],
      ["框架", "kuàng jià", "khung", "framework", "保留主要事件关系的结构"],
      ["措辞", "cuò cí", "cách dùng lời", "wording", "具体表达中选择的词句"],
      [
        "开放性",
        "kāi fàng xìng",
        "độ mở",
        "openness",
        "允许多种有依据理解的空间",
      ],
      ["语气", "yǔ qì", "giọng điệu", "tone", "表达所形成的情绪与态度"],
      ["削弱", "xuē ruò", "làm yếu", "weaken", "使某种效果减少"],
      [
        "等价",
        "děng jià",
        "tương đương",
        "equivalent",
        "在指定方面具有相同作用",
      ],
      ["替身", "tì shēn", "bản thay thế", "stand-in", "被用来代替原对象的东西"],
      [
        "铺陈",
        "pū chén",
        "triển khai chi tiết",
        "elaboration",
        "把细节逐步展开",
      ],
      [
        "情节",
        "qíng jié",
        "tình tiết",
        "incident in a plot",
        "叙述中实际发生的事情",
      ],
    ],
    questions: [
      c(
        "来源乙主要使什么更清楚？",
        [
          "人物地点与物件的事件框架",
          "已证明所有诗意等价",
          "作者真实年龄与车次",
          "河里确实有人落水",
        ],
        0,
        "清楚事件不等于恢复全部效果。",
      ),
      c(
        "折黄昏的表达有什么作用？",
        [
          "把时间写成似可收藏的物件",
          "报告站台真实能折叠太阳",
          "证明只存在一种象征",
          "提供准确天气测量",
        ],
        0,
        "比喻关系须与字面事实区分。",
      ),
      {
        ...c(
          "听课文，哪些背景不能从片段确定？",
          [
            "年龄车次及母亲是否在场",
            "有票根和空椅措辞",
            "提到黄昏",
            "出现路不远这句话",
          ],
          0,
          "未给背景不应补写成事实。",
        ),
        skill: "listening",
      },
      c(
        "把河解释成肯定有人落水有什么问题？",
        [
          "添加了原诗没有的情节",
          "只是完全保留事件",
          "已得到来源乙证实",
          "所有读法都无需依据",
        ],
        0,
        "有联想空间也不等于可添确定事件。",
      ),
      c(
        "只恢复名词为什么还不够？",
        [
          "动作和词间关系也参与表达",
          "所有名词都无意义",
          "声音停顿已证唯一义",
          "原诗本来没有动词",
        ],
        0,
        "折握出让出等关系不能靠名词清单替代。",
      ),
      c(
        "哪项比较最合适？",
        [
          "按目的说明保留削弱及解释依据",
          "乙易懂所以所有原细节没用",
          "乙不诗意所以无价值",
          "未知所以每个解释一样好",
        ],
        0,
        "承认入口价值同时指出边界与取舍。",
      ),
      t(
        "补全把原文用直接语言说明其意思的处理名称：释___。只写汉字。",
        "义",
        "它有入口作用，但不能自动替代原作效果。",
      ),
    ],
    sound: [
      "事件说清楚了，不等于所有表达效果都保留。",
      "shì jiàn shuō qīng chu le bù děng yú suǒ yǒu biǎo dá xiào guǒ dōu bǎo liú",
      [
        "Nhấn 不等于, chia 事件 và 表达效果. 清楚 ở đây qīngchu với 楚 nhẹ, giữ q bật hơi và ng cuối 清.",
        "Stress 不等于 and contrast events with expressive effects. 清楚 is qīngchu here, with neutral 楚, aspirated q and final ng in 清.",
        "突出不等于，对比事件与表达效果；清楚读qīngchu，楚轻声，清保留送气q和ng韵尾，意群完整。",
      ],
    ],
    extraSound: [
      "开放理解仍需措辞依据，不能随意补情节。",
      "kāi fàng lǐ jiě réng xū cuò cí yī jù bù néng suí yì bǔ qíng jié",
      [
        "Ngắt hai vế, nhấn 仍需 và 不能. 措辞 cuòcí dùng c bật hơi, phân biệt z trong 做 zuò.",
        "Separate the clauses, stressing 仍需 and 不能. 措辞 cuòcí has aspirated c, distinct from z in 做 zuò.",
        "两句分组，突出仍需、不能；措辞cuòcí的c送气，区别做zuò的z，多义不等于无据添加。",
      ],
    ],
    write: [
      "sentence",
      ["释义保留事件，却未必保留语气。", "开放理解仍需要措辞依据。"],
    ],
    extraWriting: [
      [
        "So hai nguồn, chỉ điều giữ/mất và hai giới hạn diễn giải bằng lời thơ.",
        "Compare retained and weakened effects and two interpretation limits using the poem.",
        "据诗句比较保留与削弱效果，并说明两项解释限制。",
      ],
      "来源乙把人、黄昏站台、母亲的话和票根整理为事件，对初读有帮助。但甲用折、握出、让出连接时间、距离和未说话语，单列名词不能恢复这些关系。河可引出阻隔联想，不必变成真实河流，更不能补有人落水。母亲是否在场、人物年龄车次仍未知，多种理解也不是一样有据。评价应先说明目的：若解释事件，乙有价值；若代替原诗全部语气开放性，则不足。可以比较不同朗读停顿体验表达，但一次读法不证唯一义。笔记宜列保留、削弱及对应措辞，既不把释义说成无用，也不把原文细节全当装饰。例如路程不远与票根成河之间的张力，可以支持感受距离不同于物理距离的阅读。",
    ],
    speak: [
      [
        "Giải thích vì sao dễ hiểu hơn không đồng nghĩa giữ toàn bộ thơ.",
        "Explain why greater clarity does not mean complete poetic preservation.",
        "解释为什么更易懂不等于完整保留诗意。",
      ],
      "我会先肯定乙把事件框架说清，初读者知道人在哪里、拿什么。但甲的折黄昏、握出河、让出一句话不仅列物件，还把时间、距离和沉默联系起来，乙固定说明时削弱了开放性。不能因河字就补落水事件，也不能从片段定年龄车次或母亲在场。未知不代表所有读法同样有据，解释要对措辞负责。只恢复几个名词或选一种朗读也不能证明效果全等或含义唯一。比较应按目的列乙保留什么、削弱什么和自己的依据，把释义当入口，保留返回原诗的空间，不贴易懂即完美或不诗意即无用的标签。路不远与票根成河形成张力，可以说明情感距离未必随物理路程缩短。",
    ],
    review: [
      "Nhớ ba động từ, một điều diễn nghĩa giữ và một tình tiết không được thêm.",
      "Recall three relational verbs, a retained event and an impermissible invented incident.",
      "回想三个关系动词、一项保留事件及一个不能补的情节。",
    ],
  },
  {
    title: [
      "Suy lời phê bình hàm ý theo văn phong và bối cảnh",
      "Inferring an implied criticism from register and context",
      "结合语域与情境推断隐含批评",
    ],
    primarySkill: "listening",
    text: "以下来源均为虚构课堂材料。来源甲是社团会议发言片段：新生到访活动结束后，大家评价一份二十页的使用说明。负责者说，资料做得很厚，说明大家投入了时间。安接着说，确实，若读者已经知道每个按钮叫什么，再有半天慢慢看，大概就很容易找到了。她说完把第一页翻到第二页，指出新生最常问的入口位置直到第十七页才出现。随后她建议把第一次使用的三步放在开头，术语表留作后查。主持人问是否要删掉全部细节，安回答不用，详细资料有价值，但入口不能只对早就知道的人友好。来源乙是旁听笔记：安称赞说明非常容易使用，还建议大家给新人半天时间阅读，证明她支持现有顺序不变。笔记者只听到前半句就先写下结论，后面关于页码和三步的部分没有记录。\n\n小林比较后指出，安表面用了确实和很容易，但若、已经、再有半天这些条件使好评的适用者变成几乎不需要入门帮助的人。放在新生频繁找不到入口的背景里，这种看似附和的说法可能隐含对门槛过高的批评。判断不是仅凭一个词就认定讽刺，而是要把条件与后续指出第十七页、建议重排的行动一起看。若只有一句录音而不知前后情况，理解仍须保留不确定性；不能因为有人语气礼貌，就断定一定没有反对，也不能因为句子有夸张条件，就把说话人每句话都解释成反话。安最后明确保留细节价值，更说明她的批评针对初次使用的入口和组织方式，不是指责编写者没有付出，更不是要求所有长文都删掉。\n\n两人把来源乙修正为，安先承认资料投入，再通过带条件的好评指出入门不便，并提出把三步前置的办法。他们分别标出原话、观察到的后续动作和对隐含态度的推断，避免把推断伪装成逐字引语。小陈问，是否只要听到确实就应往相反意思想。小林回答，语域与语境会改变表达作用，词典里的同意用法仍可能成立，必须比较证据；如果记录将用于需要准确立场的正式总结，还可向发言者核对。学习这一点不是训练猜别人心思，而是练习在措辞、条件和行动之间建立可说明的联系，知道推断能走到哪里，以及什么时候需要问一句你是在建议调整顺序吗来确认。",
    vi: "Các nguồn là học liệu hư cấu. A trích họp câu lạc bộ sau đón tân sinh viên, bàn tài liệu hai mươi trang. Người phụ trách nói dày cho thấy mọi người bỏ công. An tiếp: đúng, nếu độc giả đã biết từng nút tên gì, lại có nửa ngày từ từ xem, chắc sẽ dễ tìm. Bạn giở hai trang đầu, chỉ chỗ vào mà người mới hay hỏi tận trang mười bảy mới xuất hiện. An đề nghị ba bước dùng lần đầu ở đầu, bảng thuật ngữ tra sau. Chủ trì hỏi xóa mọi chi tiết chăng, An bảo không, tài liệu chi tiết có giá trị nhưng lối vào không chỉ thân với người vốn biết. B là vở người nghe dự: An khen rất dễ dùng, gợi dành nửa ngày cho người mới, ủng hộ giữ trật tự. Người ghi chỉ nghe đầu đã kết, không ghi trang và ba bước.\n\nLâm so: bề mặt có đúng/vô cùng dễ nhưng các điều kiện nếu, đã biết, có thêm nửa ngày biến người hợp lời khen thành người gần như không cần nhập môn. Trong nền người mới liên tục không tìm được lối, cách như đồng ý có thể phê bình ngầm ngưỡng cao. Không từ một chữ kết mỉa; phải ghép điều kiện với chỉ trang mười bảy và đề nghị xếp lại. Chỉ có một câu ghi âm thiếu trước sau thì vẫn chưa chắc. Lịch sự không bảo đảm không phản đối, điều kiện phóng cũng không biến mọi câu thành nói ngược. An rõ giữ giá trị chi tiết, nghĩa là nhắm lối vào/cách tổ chức lần đầu, không chê công người viết, không đòi xóa mọi bài dài.\n\nHọ sửa B: An nhận công đầu tư rồi dùng khen có điều kiện chỉ bất tiện nhập môn, đề nghị đưa ba bước lên. Ghi riêng lời nguyên, hành động sau quan sát và suy thái độ hàm ý, tránh giả suy luận thành trích từng chữ. Trần hỏi cứ nghe đúng là nghĩ ngược? Lâm nói văn phong, bối cảnh đổi chức năng, nghĩa đồng ý từ điển vẫn có thể thật, phải cân chứng cứ; nếu tổng kết chính thức cần lập trường chuẩn thì hỏi người phát biểu. Học không để đoán đầu người khác mà luyện mối nối giải thích được giữa từ, điều kiện và hành động, biết suy tới đâu và khi nào hỏi bạn đang đề nghị đổi thứ tự phải không. Nhờ hỏi đúng phần còn mơ hồ, người viết tóm tắt có thể kiểm lại cách hiểu thay vì lấy ấn tượng của mình làm lời chắc chắn của người khác.",
    en: "Both sources are fictional classroom material. Source A records a club meeting after an orientation event, discussing a twenty-page guide. The coordinator comments that the substantial guide shows that the group has invested time in preparing the material. An replies: certainly, if readers already know every button's name and have half a day to browse, finding things should be easy. An then turns the opening pages and identifies the entry point repeatedly sought by newcomers, appearing only on page seventeen. The proposal is to move three first-use steps to the front and retain the glossary for later reference. Asked whether every detail should go, An says detailed information has value, but the entrance should not favour only those who already know. Source B, a listener's note, reports praise for easy use and a recommendation that newcomers spend half a day reading, with the order unchanged. The listener wrote after hearing only the first part and omitted the page example and proposal.\n\nLin observes that apparently agreeing words sit under conditions: prior button knowledge and abundant time make the praised reader someone who scarcely needs an introduction. Against newcomers' difficulties, this can imply criticism of a high entry barrier. The inference rests not on one word but on conditions, page seventeen and the proposed reordering. An isolated recording without surrounding context would retain uncertainty. Politeness does not guarantee agreement, nor does an exaggerated condition make every sentence ironic. An explicitly values detail, narrowing the objection to first-use organization rather than effort or all long documents.\n\nThey revise B to distinguish acknowledged effort, conditional praise, implied criticism and the three-step alternative. Original words, observed later actions and inferred stance are separately marked rather than turning interpretation into quotation. Chen asks whether 'certainly' always means its opposite. Lin rejects a fixed trick: register and context alter function, while ordinary agreement remains possible. When the record is intended for a formal summary requiring an accurate position, the note-taker can ask the speaker to verify the interpretation. The skill is explaining links among wording, conditions and actions, recognizing inference limits and asking whether reordering is being proposed when confirmation matters.",
    objectives: [
      [
        "Dùng điều kiện, văn phong và hành động sau để suy phê bình hàm ý.",
        "Use conditions, register and later actions to infer implied criticism.",
        "结合条件、语域和后续行动推断隐含批评。",
      ],
      [
        "Tách trích lời với suy thái độ, giữ độ chưa chắc khi thiếu bối cảnh.",
        "Separate quotation from inferred stance and retain uncertainty without context.",
        "区分引语与态度推断，缺语境时保留不确定性。",
      ],
    ],
    points: [
      p(
        [
          "Khen dành cho ai theo điều kiện?",
          "Who fits the conditional praise?",
          "条件中的好评适合谁",
        ],
        [
          "若…已经…再有… loại người mới đang cần lối vào. Sau đó trang17 và ba bước làm căn cứ; không lấy 确实 đơn lẻ làm công thức nói ngược.",
          "The conditions exclude the newcomer needing an entry. Page seventeen and the three steps support the reading; 确实 alone is no mechanical irony signal.",
          "若、已经、再有把需要入门的人排除，后续页码与三步补依据。不能只拿确实当反话公式。",
        ],
        [
          [
            "好评附带的条件暴露了入门门槛。",
            "hǎo píng fù dài de tiáo jiàn bào lù le rù mén mén kǎn",
            "điều kiện lời khen lộ ngưỡng vào",
            "The conditions attached to praise expose the entry barrier",
          ],
          [
            "后续建议使批评对象更明确。",
            "hòu xù jiàn yì shǐ pī píng duì xiàng gèng míng què",
            "đề nghị sau làm đối tượng phê rõ hơn",
            "The following proposal clarifies the criticism's target",
          ],
        ],
      ),
      p(
        ["Suy có thể kiểm lại", "An inference can be checked", "推断可被核对"],
        [
          "保留细节 là giới hạn đối tượng, không đổ lỗi công sức. Khi chỉ có câu rời thì ghi khả dĩ và hỏi, không đặt lời suy vào ngoặc như nguyên văn.",
          "Retaining detail narrows the objection without denying effort. With an isolated sentence, mark possibility and ask; do not place an inference in quotation marks as exact speech.",
          "保留细节限定批评对象，不否认投入。只有单句时标可能并询问，不把推断加引号冒充原话。",
        ],
        [
          [
            "礼貌不证明没有反对。",
            "lǐ mào bù zhèng míng méi yǒu fǎn duì",
            "lịch sự không chứng minh không phản đối",
            "Politeness does not prove absence of disagreement",
          ],
          [
            "推断应与原话和观察分别标明。",
            "tuī duàn yīng yǔ yuán huà hé guān chá fēn bié biāo míng",
            "suy luận cần ghi riêng với lời gốc và quan sát",
            "Mark inference separately from original speech and observation",
          ],
        ],
      ),
    ],
    vocabulary: [
      [
        "语域",
        "yǔ yù",
        "văn phong theo môi trường",
        "register",
        "特定交往场景中的表达方式",
      ],
      [
        "附和",
        "fù hè",
        "hùa, tỏ đồng tình",
        "echo agreement",
        "顺着别人的说法回应",
      ],
      [
        "门槛",
        "mén kǎn",
        "ngưỡng tiếp cận",
        "entry barrier",
        "开始使用或理解所需条件",
      ],
      [
        "术语表",
        "shù yǔ biǎo",
        "bảng thuật ngữ",
        "glossary",
        "说明专门词语的列表",
      ],
      ["前置", "qián zhì", "đưa lên trước", "move earlier", "把内容放到前面"],
      ["隐含", "yǐn hán", "hàm ý", "implied", "没有直接说出但可据线索理解"],
      [
        "讽刺",
        "fěng cì",
        "mỉa mai",
        "ironic criticism",
        "用表面话语形成批评效果",
      ],
      [
        "夸张",
        "kuā zhāng",
        "phóng đại biểu đạt",
        "exaggeration",
        "有意放大条件或特征",
      ],
      ["立场", "lì chǎng", "lập trường", "stance", "对问题的具体态度"],
      ["逐字", "zhú zì", "từng chữ", "verbatim", "按原有每个字表达"],
      ["核对", "hé duì", "xác nhận đối chiếu", "check", "对照原资料确认准确"],
      [
        "推断",
        "tuī duàn",
        "suy luận",
        "infer",
        "根据线索形成但非直接引语的判断",
      ],
      ["语境", "yǔ jìng", "ngữ cảnh", "context", "前后话语与行动条件"],
      ["误读", "wù dú", "đọc hiểu sai", "misread", "把表达作用理解错"],
      ["后续", "hòu xù", "phần tiếp sau", "subsequent", "之后发生的内容"],
      ["醒目", "xǐng mù", "dễ chú ý", "salient", "容易引起注意"],
    ],
    questions: [
      c(
        "容易找到的说法附带什么条件？",
        [
          "已知按钮名称且有半天",
          "完全初学且只一秒",
          "无需看任何说明",
          "所有人已完成实测",
        ],
        0,
        "条件本身限制了表面好评的适用者。",
      ),
      c(
        "哪个后续行动支持批评入门不便？",
        [
          "指出入口在第十七页并提三步前置",
          "要求全部细节删除",
          "宣布编写者没有投入",
          "只重复确实不加任何内容",
        ],
        0,
        "具体页码与方案定位组织门槛。",
      ),
      {
        ...c(
          "听课文，原说明共有多少页？",
          ["二十页", "十七页就是总数", "只有三页", "没有任何纸页"],
          0,
          "十七是入口位置，二十是总长。",
        ),
        skill: "listening",
      },
      c(
        "来源乙怎样误记？",
        [
          "把条件好评写成支持现顺序",
          "完整保留后续建议",
          "标明只可能隐含批评",
          "向发言者确认不确定处",
        ],
        0,
        "只听前半写结论遗漏关键后文。",
      ),
      c(
        "安的批评不包括什么？",
        [
          "否定全部细节与所有编写投入",
          "初用三步位置",
          "入口只适熟手",
          "顺序需要重排",
        ],
        0,
        "她明确承认投入和资料价值。",
      ),
      c(
        "孤立一句缺语境时应该怎样？",
        [
          "保留可能并在必要时核对",
          "确实必定说反话",
          "礼貌必定完全赞同",
          "每句话都可随意当讽刺",
        ],
        0,
        "语境推断可说明也有边界。",
      ),
      t(
        "补全没有明说而藏在表达中的性质：隐___。只写汉字。",
        "含",
        "它表示意义未直接明说，不能把推断当作逐字引语。",
      ),
    ],
    sound: [
      "礼貌的附和可能隐含批评，还要结合语境。",
      "lǐ mào de fù hè kě néng yǐn hán pī píng hái yào jié hé yǔ jìng",
      [
        "Nhấn 可能 và 还要, 附和 fùhè có 和 đọc hè, khác hé trong 结合. Đừng bỏ mức chưa chắc khi đọc.",
        "Stress 可能 and 还要. 和 in 附和 fùhè is hè, unlike hé in 结合. Preserve the uncertainty while reading.",
        "突出可能、还要；附和fùhè的和读hè，区别结合的hé，别省略推断的不确定程度。",
      ],
    ],
    extraSound: [
      "原话、后续行动和态度推断应分别标明。",
      "yuán huà hòu xù xíng dòng hé tài dù tuī duàn yīng fēn bié biāo míng",
      [
        "Chia ba loại thông tin rồi dừng trước 应. 行动 xíngdòng giữ ng cuối hai âm; phân biệt nguyên văn và diễn giải.",
        "List the three information types before 应. Keep ng endings in 行动 xíngdòng and preserve the distinction between original speech and interpretation.",
        "三类信息列清再读应，行动xíngdòng两音节保留ng韵尾；原话与解释身份分开，意群自然停顿。",
      ],
    ],
    write: ["sentence", ["礼貌不证明没有反对。", "推断要与逐字引语分开标明。"]],
    extraWriting: [
      [
        "Sửa vở B bằng điều kiện, hành động sau và giới hạn phê bình.",
        "Correct B's notes using conditions, subsequent actions and the criticism's scope.",
        "用条件、后续行动和批评范围修正乙笔记。",
      ],
      "乙只记表面好评，把安写成支持现顺序。甲中若已知按钮、再有半天才容易，实际上让需要入门者难以满足条件；随后指出入口第十七页、建议三步前置，支持对组织门槛的隐含批评。安仍承认投入和细节价值，并非要求全删或否定编写者。应分别记录原话、页码动作和态度推断，不把后者伪装逐字引语。孤句没有语境不能机械认讽刺，确实也可真同意，正式总结必要时问本人。比较条件与行动让推断可解释、可核对，不训练随意猜心理或把礼貌当无异议保证。资料厚、投入多的认可与入口不便的批评并不冲突，把作者努力当作批评对象也是另一种误读。摘要应保留这种区分，才不会制造别人未说过的立场。",
    ],
    speak: [
      [
        "Giải thích hàm ý với ba dấu hiệu, sửa vở và chỉ khi nào cần hỏi lại.",
        "Explain the implication with three clues, repair the notes and identify when to check.",
        "用三项线索解释隐意、修正笔记并说明何时核对。",
      ],
      "我不能只因确实就说反话。这里的条件要求读者已知按钮还有半天，和新生找不到入口的背景相冲突；随后安指第十七页，并要三步放前，合起来支持批评入门门槛。她仍说细节有价值，不是反全部长文或否认投入。乙只听前半把它写成现顺序很好，须补后续并标原话、行动、态度推断三类。若只有一句录音还要留不确定，正式总结可问你是否建议重排。礼貌可能承载不同立场，推断要有可说明线索，不能套确实等于反对的口诀，也不把自己的解释加引号冒充安的原文。承认资料投入与提议调整入口可以同时成立，不必把两者拆成只能选一边的态度。",
    ],
    review: [
      "Nhớ ba dấu hiệu phối hợp và một suy luận không được coi nguyên văn.",
      "Recall the combined clues and one inference that must not become a quotation.",
      "回想联合线索和一个不能当原话的推断。",
    ],
  },
  {
    title: [
      "Giải thích tóm tắt kỹ thuật bằng lời rõ cho người nghe",
      "Mediating a technical abstract into speech",
      "把技术摘要转成清楚的口头说明",
    ],
    text: "以下材料是虚构校园项目，不描述现实产品。来源甲是一份取书提示屏测试摘要：原型读取已经由人工确认的书目位置，把楼层、区号与步行方向按预设模板显示；它不检查实际书架有没有书，也不实时追踪使用者。团队在六个预先选定的路径上进行内部测试，十二次输入中十次得到与预设相符的方向，两次因区号表未更新而显示旧位置。测试未涵盖全部楼栋、临时封路或使用者看不清屏幕的情况。摘要提出下一步应与现场记录核对位置表，并测试不同阅读能力的使用者；目前不支持原型能独立保证到书这一结论。来源乙是新志愿者的提问记录：模板是不是电脑自己理解了书在哪里，十次成功是不是每十个人都会有八九个人拿到书，不追踪是不是只要开始就不会再记录任何信息。问题把几个技术词连到了更强的日常保证。\n\n安要在三分钟内解释给志愿者。她先用一条实际路线说明，人工先告诉系统书应在三楼乙区，屏幕按已写好的句式显示如何走；这比只重复预设模板更容易理解，同时保留了输入来源和功能边界。她把读取位置、显示方向与确认实物分成三个动作，前两个由这个原型做，最后一个没有在摘要中实现。十次相符是十二次选定输入的内部检查，不是随机人群真实取书成功率；区号表出错说明资料可能旧，而不只说明人走错。至于不实时追踪，它只限定所述功能，没有给出全部日志和保存细则，不能替项目作绝不留任何信息的承诺。安把这个问题带回团队核实，没有为了使解释简短就删除两次失败或未测条件。\n\n小林请她再缩短一点，她保留核心比喻，像按已填地址印路线条，但随即说明比喻只是帮助理解显示过程，不证明地址总正确或终点物品必在。最后她请志愿者分别说屏幕知道什么、不知道什么和何时应问现场人员，发现对方把原型未追踪听成从此不需再看路，于是强调提示不能替代现场情况确认。清楚的口头转述应围绕听者要做的行动，解释术语与证据的意义，并把条件、失败和待问事项连同例子一起带过去。它不是把专业摘要改成更响亮的广告，也不是把每个术语逐字翻译后就认为理解已经完成。",
    vi: "Các tài liệu là dự án trường hư cấu, không mô tả sản phẩm thực. A là tóm tắt kiểm màn hình chỉ đường lấy sách: nguyên mẫu đọc vị trí danh mục đã do người xác nhận, hiện tầng, khu, hướng đi theo mẫu định sẵn; không kiểm kệ thật có sách, không theo người dùng thời gian thực. Nhóm thử nội bộ sáu tuyến chọn trước, mười trong mười hai đầu vào ra hướng khớp dự kiến, hai sai vì bảng mã khu chưa cập nhật. Chưa bao quát mọi tòa, đường tạm đóng hoặc người nhìn màn khó. Kế hoạch tiếp là đối chiếu bảng với hiện trường, thử người có mức đọc khác. Hiện chưa hỗ trợ kết luận nguyên mẫu độc lập bảo đảm lấy được sách. B ghi câu hỏi tình nguyện viên mới: mẫu là máy tự hiểu sách ở đâu chăng, mười thành nghĩa mười người có tám chín lấy được chăng, không theo dõi nghĩa khởi động rồi không ghi gì nữa chăng. Các từ kỹ thuật đang thành bảo đảm đời thường mạnh hơn.\n\nAn có ba phút giải thích. Bạn lấy tuyến cụ thể: người điền sách dự kiến tầng ba khu Ất, máy theo câu viết sẵn hiện cách đi. Vậy dễ hơn chỉ lặp mẫu định sẵn, vẫn giữ nguồn đầu vào, ranh giới. Bạn tách đọc vị trí, hiện hướng, xác nhận vật thật, hai đầu nguyên mẫu làm, cuối không có trong tóm tắt. Mười khớp là mười hai đầu vào đã chọn để kiểm nội bộ, không tỷ lệ người ngẫu nhiên lấy sách thật. Mã khu sai cho thấy nguồn có thể cũ, không chỉ người đi nhầm. Không theo dõi thực chỉ giới hạn chức năng nêu, chưa toàn bộ quy tắc nhật ký/lưu, nên không được thay nhóm hứa tuyệt đối không để thông tin. An mang câu hỏi về kiểm, không vì cần ngắn mà bỏ hai lỗi hay điều kiện chưa thử.\n\nLâm nhờ rút nữa, An dùng ví như in chỉ đường từ địa chỉ đã điền, rồi nói rõ chỉ ví quá trình hiện, không bảo địa chỉ luôn đúng hay cuối chắc có vật. Bạn nhờ người nghe nói màn biết gì, chưa biết, khi nào hỏi người tại chỗ; phát hiện hiểu không theo dõi thành từ đó khỏi nhìn đường, nên nhấn chỉ dẫn không thay xác nhận tình huống. Chuyển lời rõ theo hành động người nghe, giải nghĩa thuật ngữ/chứng cứ, giữ điều kiện, lỗi, câu cần hỏi cùng ví dụ. Không phải đổi kỹ thuật thành quảng cáo vang hơn hay dịch từng từ rồi mặc định hiểu; còn phải kiểm xem mối quan hệ người nghe đã nắm có đúng chức năng thật hay chưa.",
    en: "The sources concern a fictional campus project, not a real product. Source A abstracts a book-location display test. The prototype reads catalogue positions previously confirmed by staff, showing floor, zone and directions through preset templates. It neither checks shelf stock nor tracks users in real time. Internal tests cover six preselected routes: ten of twelve inputs match expected directions, while two show old positions because a zone table is outdated. Other buildings, temporary closures and screen-reading difficulties are untested. Next steps are to reconcile tables with field records and test readers with different abilities. Independent guaranteed book retrieval is not established. Source B records new volunteers asking whether a template means the computer understands the book's location, whether ten successes predict eight or nine successful people in every ten, and whether no tracking means no information is ever recorded. Technical terms have become stronger everyday assurances.\n\nAn has three minutes to explain. A concrete route starts with staff supplying a third-floor zone, followed by a prewritten sentence displayed as directions. This explains the template while retaining input provenance and boundaries. Reading a location, showing directions and confirming a physical book are three actions; only the first two occur here. The ten matching outputs come from twelve inputs selected for internal checking; they are not an observed success rate from a random sample of people actually retrieving books. A stale zone table is a source error, not merely someone walking wrongly. No real-time tracking describes a function but supplies no complete logging or retention policy, so An cannot promise no information ever remains. The team must clarify. Neither failed outputs nor untested conditions disappear for brevity.\n\nA printed route from a filled address provides a shorter analogy, immediately bounded: it explains display, not perfect addresses or guaranteed items. Retelling asks what the screen knows, lacks and when staff help is needed. It reveals a mistaken belief that no tracking removes the need to check the route, which An corrects. Clear mediation supports listener action, explains terms and evidence and carries conditions, failures and questions alongside examples. It is neither louder marketing nor word-for-word terminology followed by assumed understanding.",
    objectives: [
      [
        "Giải thích chức năng bằng tuyến cụ thể mà giữ nguồn đầu vào, điều chưa làm.",
        "Explain a function through a concrete route while preserving input source and exclusions.",
        "用具体路线解释功能，保留输入来源和未做部分。",
      ],
      [
        "Tách đầu vào thử với người dùng thật, giới hạn chức năng với chính sách lưu.",
        "Separate test inputs from actual users and function limits from retention policy.",
        "区分测试输入与真实使用者，功能限制与保存细则。",
      ],
    ],
    points: [
      p(
        ["Hành động nào đã có", "Which actions exist?", "哪些动作已实现"],
        [
          "读取、显示、确认实物 cần tách; màn hiện địa chỉ không tự chứng vật ở đó. Ví dụ tuyến làm thuật ngữ dễ hiểu nhưng không nâng khả năng.",
          "Separate reading, displaying and verifying an item. A displayed address does not prove stock. A route example clarifies a term without upgrading capability.",
          "读取、显示、确认实物分开，屏幕有地址不证明物品在场。路线例子帮助理解术语，不提高实际能力。",
        ],
        [
          [
            "显示方向不等于确认书在架上。",
            "xiǎn shì fāng xiàng bù děng yú què rèn shū zài jià shàng",
            "hiện hướng không nghĩa xác nhận sách trên kệ",
            "Showing directions does not confirm a book on the shelf",
          ],
          [
            "预设模板依据人工确认的位置。",
            "yù shè mú bǎn yī jù rén gōng què rèn de wèi zhì",
            "mẫu sẵn dựa vị trí người xác nhận",
            "The preset template uses positions confirmed by staff",
          ],
        ],
      ),
      p(
        [
          "Giữ loại số và phạm vi cam kết",
          "Preserve measurement type and assurance scope",
          "保留数值类型和承诺范围",
        ],
        [
          "Mười hai đầu vào khác mười hai người lấy sách thật. Không theo dõi thời gian thực chưa đủ nói không có nhật ký; ghi câu hỏi cần trả thay vì rút bỏ giới hạn cho dễ nói.",
          "Twelve inputs differ from twelve real retrieval users. No real-time tracking does not establish no logs; retain unanswered questions rather than drop limits for ease.",
          "十二输入不同十二真实取书者。不实时追踪不证明无日志，保留待问而不为好说删边界。",
        ],
        [
          [
            "内部相符次数不是实际取书成功率。",
            "nèi bù xiāng fú cì shù bù shì shí jì qǔ shū chéng gōng lǜ",
            "số lần khớp nội bộ không là tỷ lệ lấy sách thật",
            "Internal match counts are not real retrieval success rates",
          ],
          [
            "没有追踪功能不等于没有任何保存。",
            "méi yǒu zhuī zōng gōng néng bù děng yú méi yǒu rèn hé bǎo cún",
            "không chức năng theo không nghĩa không lưu gì",
            "No tracking function does not establish no retention at all",
          ],
        ],
      ),
    ],
    vocabulary: [
      ["摘要", "zhāi yào", "tóm tắt", "abstract", "概括功能方法结果限制的短文"],
      ["原型", "yuán xíng", "nguyên mẫu", "prototype", "尚用于试验的初步版本"],
      ["读取", "dú qǔ", "đọc đầu vào", "read input", "从资料中取得内容"],
      ["预设", "yù shè", "định trước", "preset", "事先安排好的"],
      ["模板", "mú bǎn", "mẫu định dạng", "template", "事先写好的显示结构"],
      ["追踪", "zhuī zōng", "theo dõi", "track", "连续知道对象当前情况"],
      ["涵盖", "hán gài", "bao quát", "cover", "把相应情况包括在内"],
      ["日志", "rì zhì", "nhật ký hoạt động", "log", "系统记录的操作信息"],
      ["保留", "bǎo liú", "giữ lại", "retain", "继续保存某内容"],
      ["来源", "lái yuán", "nguồn", "provenance", "输入信息从哪里取得"],
      ["比喻", "bǐ yù", "ví von", "analogy", "借另一情况帮助理解"],
      ["边界", "biān jiè", "ranh giới", "boundary", "能做与未说明部分的范围"],
      ["核实", "hé shí", "xác minh", "verify", "向相关来源检查准确性"],
      ["误解", "wù jiě", "hiểu nhầm", "misunderstanding", "把关系或功能理解错"],
      ["实时", "shí shí", "thời gian thực", "real time", "随当下变化连续进行"],
      ["实物", "shí wù", "vật thật", "physical item", "实际在场的东西"],
    ],
    questions: [
      c(
        "原型的位置输入从哪里来？",
        [
          "人工已确认的书目位置",
          "实时自动看每个书架",
          "每位用户脑中的地址",
          "未知来源但已保证全对",
        ],
        0,
        "解释模板仍需保留输入来源。",
      ),
      c(
        "原型没有实现哪项？",
        [
          "确认实际架上有没有书",
          "按模板显示方向",
          "读取给定位置",
          "显示楼层区号",
        ],
        0,
        "功能分界不能被日常例子掩盖。",
      ),
      {
        ...c(
          "听课文，内部十二输入有几次相符？",
          ["十次", "十二次全部", "两次", "没有任何结果"],
          0,
          "两次失败也要保留。",
        ),
        skill: "listening",
      },
      c(
        "两次旧位置出自什么？",
        [
          "区号表未更新",
          "已证明用户全走错",
          "所有手机网络问题",
          "书本根本不存在已核实",
        ],
        0,
        "来源资料错误不能全归给用户。",
      ),
      c(
        "不实时追踪可以推出什么？",
        [
          "不能单凭此保证不保存任何信息",
          "全部日志必定删除",
          "任何情形绝无记录",
          "使用者再不用看实际路线",
        ],
        0,
        "功能未追踪与保存政策不同问题。",
      ),
      c(
        "最清楚又忠实的解释方式是什么？",
        [
          "具体路线加功能限制和复述检查",
          "只改成保证取到书广告",
          "删失败再讲易懂比喻",
          "逐词读术语就当懂",
        ],
        0,
        "例子帮助理解，不应扩大功能或证据。",
      ),
      t(
        "补全供初步测试的产品版本名称：原___。只写汉字。",
        "型",
        "这个状态不自动包含最终能力保证。",
      ),
    ],
    sound: [
      "显示方向不等于确认书已经在架上。",
      "xiǎn shì fāng xiàng bù děng yú què rèn shū yǐ jīng zài jià shàng",
      [
        "Nhấn 不等于, phân biệt 显示 với 确认. 架上 jiàshàng có j rồi sh, giữ đủ âm cuối ng.",
        "Stress 不等于, contrasting display with confirmation. 架上 jiàshàng uses j followed by sh and retains final ng.",
        "突出不等于，显示与确认分组；架上jiàshàng分清j、sh并保留ng韵尾，能力边界完整。",
      ],
    ],
    extraSound: [
      "没有实时追踪，不等于没有任何日志保存。",
      "méi yǒu shí shí zhuī zōng bù děng yú méi yǒu rèn hé rì zhì bǎo cún",
      [
        "Tách giới hạn chức năng với câu hỏi lưu nhật ký. 日志 rìzhì có r/zh, phân biệt với 直 zhí; không bỏ 任何.",
        "Separate a function limit from log retention. 日志 rìzhì uses r and zh; keep 任何 to preserve the full claim being denied.",
        "功能限制与日志保存分组；日志rìzhì分清r、zh，保留任何，别把未说明读成绝不保存。",
      ],
    ],
    write: [
      "sentence",
      ["显示方向不等于确认实物。", "内部相符次数不是取书成功率。"],
    ],
    extraWriting: [
      [
        "Giải thích nguyên mẫu cho tình nguyện viên, giữ số thử và câu hỏi về lưu dữ liệu.",
        "Explain the prototype to volunteers with test scope and the retention question.",
        "向志愿者解释原型，保留测试范围与保存疑问。",
      ],
      "系统先读人工确认的位置，再用预设句式显示楼层区号和方向，像按已填地址印路线，不代表实物还在架上。摘要只有六条选定路线的十二输入，十次相符、两次区号表旧，不是随机用户取书成功率，也未测封路和阅读困难。不实时追踪只说功能，不说明全部日志与保存，应向团队问清而不保证绝无信息。转述可用三楼乙区例子，仍保留输入来源、读取显示与实物确认的区别、失败和待测条件。最后让听者说知道什么未知什么及何时问现场人员，检查是否把提示当成一定拿到或无需看路。简明不是更响广告，更不是删掉限制。操作问题未有按钮说明时也应回到团队问，而不自行补步骤。",
    ],
    speak: [
      [
        "Dùng ví dụ rõ để giải thích chức năng, bằng chứng và phần chưa xác nhận.",
        "Use a clear example to explain the function, evidence and unresolved details.",
        "用清楚例子说明功能、依据和待确认内容。",
      ],
      "我会说，人工先填书应在三楼乙区，系统按固定句式显示怎么走，像按地址印路线条。它读位置并显示，不看书架实物，所以不能保证拿到。十二次选定输入十次相符，两次表旧，也不是十个真实人成功，更没涵盖封路和看屏困难。没有实时追踪也未给全部保存细则，我会记录问题问团队，不替它保证没日志。解释保留来源、两个失败、未测条件，再请志愿者复述知道什么、何时问现场人员。比喻只帮理解显示，不提高能力；逐词读完或讲得自信不等于听者已懂，也不能把技术摘要变成万能广告。测试计划还只是下一步，应与已经完成的内部结果分开，现场情况仍需要自己确认。",
    ],
    review: [
      "Nêu ba hành động, một số đúng loại và một lời bảo đảm chưa có cơ sở.",
      "Name three actions, a correctly scoped figure and an unsupported guarantee.",
      "说出三个动作、范围正确的数字和一个无据保证。",
    ],
  },
  {
    title: [
      "Đối chiếu hai lời kể mà không bịa ký ức chung",
      "Reconciling accounts without inventing shared memory",
      "对照两份叙述而不编造共同记忆",
    ],
    text: "以下为一次虚构旧书展的两份回忆。来源甲，负责门口接待的小陈：我记得开门后不久，走廊里的广播响过一次。几个人以为活动换到楼上，转身去找楼梯。我去问负责者，她说仍在原厅。我回来时，看见安把一张纸贴到玻璃门上。我一直以为那张纸就是临时更正的通知，但当时忙着核对名单，没有读上面的字。来源乙，负责展台的安：我到的时候门已经开了，里面有几个人在看目录。我没听清走廊广播，只记得有人问二楼是不是也有展。我说我们这一场在这里。后来贴了一张大字目录，因为窗边的原件反光，看不清题名。是否另有人贴过更正通知，我没注意。两人都保留了我记得、以为、没读、没听清等词，没有声称看见所有过程。\n\n社团要写纪念文章，编辑最初想合成一句，广播说错了地点，大家一起发现后由安贴更正通知。小林指出，这条顺畅叙事把推测填进了三个空位。甲只看见有人误会，不知道广播具体原句，也没有读纸；乙说明自己贴的是目录，未听清广播，不能替广播内容作证。两份叙述共同支持开门后有人对楼层提问、安后来贴过纸，但并未共同确认误播原因或更正通知。若把乙的目录解释当成甲当时也知道的事，就又把后来听来的信息写进早先记忆。小陈听到安说明后可以更新现在的理解，却不能反过来说自己当时亲眼读到了目录。两人叙述没有完全重合，也不等于其中一人一定在撒谎；不同岗位、到场时段与注意焦点可能使记录各有限制。\n\n安建议把文章分成可确认的事件、各自观察和仍未知的联系，并寻找当天照片或广播值班记录核对。即使照片显示纸上是目录，也只能补足那个时刻纸的内容，不自动说明广播说了什么或所有人怎样理解。若暂时没有补充材料，纪念文章可并列两种记忆，明确甲最初的推断和乙所说明的用途，而不是为了文字流畅强造一个全体共同知道的版本。编辑最后保留了来源和不确定词，把一个因果句改成两个带视角的句子。小林认为，协调叙述不是消除所有差异，也不是把真相交给最自信的口气，而是让每项信息的时间、观察者和依据仍能辨认。这样既尊重记忆的意义，也不给空白编上看似大家都记得的情节。",
    vi: "Hai nguồn hồi tưởng hội sách cũ hư cấu. A là Trần trực cửa: nhớ vừa mở không lâu loa hành lang vang một lần. Vài người tưởng chuyển tầng trên, đi tìm cầu thang. Trần hỏi phụ trách, biết vẫn phòng cũ; quay lại thấy An dán giấy cửa kính, cứ tưởng thông báo sửa địa điểm, nhưng bận kiểm danh sách nên không đọc chữ. B là An trực bàn trưng: tới lúc cửa đã mở, trong có người xem mục lục. Không nghe rõ loa, chỉ nhớ người hỏi tầng hai có triển lãm nữa không, An nói buổi này ở đây. Sau dán mục lục chữ lớn vì bản gần cửa sổ lóa không rõ tựa. Có ai khác dán sửa không thì không chú ý. Cả hai giữ các từ nhớ, tưởng, chưa đọc, chưa nghe rõ, không nhận thấy hết.\n\nViết kỷ niệm, biên tập muốn gộp loa báo sai, mọi người phát hiện rồi An dán đính chính. Lâm chỉ câu trơn ấy lấp ba khoảng. A chỉ thấy hiểu nhầm, không biết nguyên câu loa, chưa đọc giấy; B chỉ rõ giấy là mục lục, chưa nghe rõ nên không làm chứng cho loa. Chung hai nguồn hỗ trợ có người hỏi tầng sau mở, An dán giấy, chưa xác nhận nguyên nhân hiểu nhầm hay đính chính. Đưa giải thích của B thành điều A lúc đó biết lại lấy tin nghe sau lấp ký ức trước. Trần có thể đổi cách hiểu hiện tại khi nghe An, không vì vậy nói khi ấy đã tận đọc mục lục. Không trùng hết cũng không chứng một người dối; vị trí, giờ tới, điều chú ý có thể làm mỗi nguồn hạn chế.\n\nAn đề nghị chia sự kiện xác nhận, quan sát riêng và liên hệ chưa biết, tìm ảnh ngày đó hoặc sổ trực loa. Dù ảnh cho giấy là mục lục cũng chỉ lấp nội dung giấy ở khoảnh đó, không tự chứng loa nói gì hay ai hiểu sao. Chưa có bổ sung thì bài có thể đặt hai nhớ cạnh, ghi suy đoán ban đầu A và công dụng B nêu, thay vì ép phiên bản chung chỉ cho liền văn. Cuối giữ nguồn/từ chưa chắc, đổi một câu nguyên nhân thành hai câu có góc nhìn. Điều hòa lời kể không xóa hết khác biệt, không giao sự thật cho giọng tự tin nhất, mà giữ thời điểm, người quan sát và căn cứ của từng tin. Ký ức vẫn có nghĩa, khoảng trống không bị bịa thành điều tưởng ai cũng nhớ. Người đọc có thể theo dấu chuyện nào được thấy trực tiếp, chuyện nào chỉ được người khác giải thích sau, và câu nào vẫn còn thiếu bằng chứng nối kết.",
    en: "Two fictional memories concern a used-book exhibition. Source A is Chen at reception: shortly after opening, a corridor announcement played. Several people assumed the event had moved upstairs and sought the stairs. The organizer said it remained in the original hall. Returning, Chen saw An attach paper to the glass door and assumed a correction notice, but was too busy checking names to read it. Source B is An at the display: the doors were already open on arrival and people were browsing a catalogue. An did not hear the announcement clearly, remembers a question about another exhibition upstairs and replied that this event was here. The later paper was a large-print catalogue because glare obscured the original near the window. An did not notice whether anyone else posted a correction. Both accounts retain remembered, assumed, unread and unheard details rather than claiming full observation.\n\nFor a commemorative article, the editor combines them into an incorrect announcement discovered by everyone and corrected by An's notice. Lin finds invented links. A observed misunderstanding, not the announcement's actual wording or the paper's text. B identifies a catalogue but cannot testify to unclear audio. Together they support a floor question and posted paper, not a confirmed broadcast error or correction. Later information must not be inserted into earlier observation: Chen may update current understanding without claiming to have read the catalogue at the time. Non-identical accounts also do not establish deception; roles, arrival times and attention can differ.\n\nAn separates confirmed events, personal observations and unknown connections, proposing photographs and announcement-duty records. A photo of a catalogue identifies that paper at that moment, not the broadcast or everyone's interpretation. Without further evidence, the article can juxtapose memories, explicitly marking A's original inference and B's stated purpose rather than invent a shared version for fluency. In the final version, the editor keeps each source attribution and the words marking uncertainty, replacing a single causal sentence with two sentences grounded in separate viewpoints. Reconciliation preserves who observed what, when and on what basis, neither erasing differences nor assigning truth to the most confident voice. Memory remains meaningful without filling gaps with supposedly universal recollection.",
    objectives: [
      [
        "Tách quan sát trực tiếp, suy đoán lúc đó và hiểu biết có sau.",
        "Separate direct observation, the original inference and later knowledge.",
        "区分直接观察、当时推断和后来得知的信息。",
      ],
      [
        "Đối chiếu điểm chung/khác và đề xuất kiểm nguồn mà không bịa chuỗi nguyên nhân.",
        "Compare overlap and difference and propose checks without inventing a causal chain.",
        "对照共同与差异并建议核查，不编因果链。",
      ],
    ],
    points: [
      p(
        ["Khi nào biết điều gì", "What was known when?", "何时知道什么"],
        [
          "以为但没读 là dấu giới hạn của A. B giải thích sau đổi hiểu hiện tại, không đổi điều A trực tiếp thấy ngày đó. Giữ mốc tri thức như giữ mốc sự kiện.",
          "A's assumed-but-unread account has a limit. B's later explanation changes current understanding, not what A directly saw then. Preserve knowledge timing as carefully as event timing.",
          "以为但没读限定甲。乙后来的解释改变现在理解，不改变甲当时亲见。知识时间也要像事件时间一样保留。",
        ],
        [
          [
            "后来听说不能写成当时亲眼看见。",
            "hòu lái tīng shuō bù néng xiě chéng dāng shí qīn yǎn kàn jiàn",
            "nghe sau không viết thành tận thấy lúc đó",
            "Later hearsay cannot become direct observation at the time",
          ],
          [
            "共同出现不自动建立因果联系。",
            "gòng tóng chū xiàn bù zì dòng jiàn lì yīn guǒ lián xì",
            "cùng có không tự lập quan hệ nguyên nhân",
            "Co-occurrence does not automatically establish causation",
          ],
        ],
      ),
      p(
        [
          "Hòa hợp không xóa khoảng chưa biết",
          "Reconciliation leaves unknowns visible",
          "协调不抹去未知",
        ],
        [
          "Ảnh chỉ xác nhận giấy tại lúc chụp, không toàn bộ loa và suy nghĩ. Hai câu có góc nhìn có thể trung thành hơn một câu trơn nhưng tăng độ chắc.",
          "A photograph confirms the paper at capture, not all audio and interpretations. Two situated sentences may be more faithful than one fluent but inflated assertion.",
          "照片确认拍摄时纸面，不确认全部广播与理解。两句带视角可能比一句顺畅但增确定性的句子更忠实。",
        ],
        [
          [
            "照片能补纸面内容，未必补广播原句。",
            "zhào piàn néng bǔ zhǐ miàn nèi róng wèi bì bǔ guǎng bō yuán jù",
            "ảnh bổ nội dung giấy, chưa chắc câu loa",
            "A photo can supply the paper text without supplying the announcement",
          ],
          [
            "并列记忆不等于宣布任何说法都真。",
            "bìng liè jì yì bù děng yú xuān bù rèn hé shuō fǎ dōu zhēn",
            "đặt nhớ cạnh không nghĩa nói mọi lời đều thật",
            "Juxtaposing memories does not declare every claim true",
          ],
        ],
      ),
    ],
    vocabulary: [
      ["回忆", "huí yì", "hồi tưởng", "recollection", "后来想起的事件经历"],
      ["接待", "jiē dài", "tiếp đón", "reception", "在入口引导到访者"],
      [
        "广播",
        "guǎng bō",
        "loa phát thanh",
        "announcement",
        "通过扩音设备传出的信息",
      ],
      ["更正", "gēng zhèng", "đính chính", "correction", "明确修改先前错误"],
      ["反光", "fǎn guāng", "lóa phản chiếu", "glare", "光线反射使文字难看清"],
      ["题名", "tí míng", "tựa đề", "title", "书目作品的名称"],
      ["推测", "tuī cè", "phỏng đoán", "inference", "由有限线索得出的可能解释"],
      ["合成", "hé chéng", "gộp thành", "combine", "把多份信息组成一段"],
      ["空位", "kòng wèi", "chỗ thiếu liên hệ", "gap", "资料中尚未确认的连接"],
      ["重合", "chóng hé", "trùng khớp", "overlap", "不同叙述涉及相同部分"],
      ["在场", "zài chǎng", "có mặt", "present", "当时处于事件现场"],
      ["并列", "bìng liè", "đặt cạnh", "juxtapose", "保留各自来源同时呈现"],
      [
        "纪念",
        "jì niàn",
        "tưởng niệm ghi nhớ",
        "commemorate",
        "回顾并保存活动意义",
      ],
      ["辨认", "biàn rèn", "nhận rõ", "identify", "分清信息身份来源"],
      ["衔接", "xián jiē", "nối mạch", "connect", "使语句先后连起来"],
      ["亲眼", "qīn yǎn", "tận mắt", "with one's own eyes", "本人直接看见"],
    ],
    questions: [
      c(
        "甲对纸的更正用途有什么依据？",
        [
          "以为如此但没有读字",
          "亲眼完整读过",
          "广播原句已经证明",
          "乙当时已告诉他",
        ],
        0,
        "需要保留以为和未读。",
      ),
      c(
        "乙说明自己贴的是什么？",
        ["大字目录", "亲自写的更正广播", "所有人的共同回忆", "报名取消通知"],
        0,
        "用途由贴纸者自己说明，但仍不证全部广播。",
      ),
      {
        ...c(
          "听课文，甲去向谁核实活动地点？",
          ["负责者", "未知公交司机", "从未到场的全体学生", "机器自动日志"],
          0,
          "负责者说仍原厅。",
        ),
        skill: "listening",
      },
      c(
        "编辑合成句的主要问题是什么？",
        [
          "加入广播误报与共同发现等未证联系",
          "保留了全部不确定词",
          "把两个来源分别列出",
          "只说后来贴过纸",
        ],
        0,
        "顺畅不代表已证实因果链。",
      ),
      c(
        "照片若显示目录，可以直接补足什么？",
        [
          "拍摄时那张纸内容",
          "广播全部原句",
          "每个人的想法",
          "甲当时已读的经历",
        ],
        0,
        "一种补证也有范围。",
      ),
      c(
        "最忠实处理是什么？",
        [
          "标各观察和未知，必要时并列并核查",
          "选最自信的人当真",
          "后来信息写回当时亲见",
          "把所有差异一律认作说谎",
        ],
        0,
        "保留来源时间依据而不编共享记忆。",
      ),
      t(
        "补全本人直接看见的表达：亲___。只写汉字。",
        "眼",
        "后来听说不能改写为当时有这种直接观察。",
      ),
    ],
    sound: [
      "后来听说不能改写成当时亲眼看见。",
      "hòu lái tīng shuō bù néng gǎi xiě chéng dāng shí qīn yǎn kàn jiàn",
      [
        "Nhấn 后来 và 当时, tách 听说 với 亲眼. 亲 qīn dùng q bật hơi và n cuối, khác qīng.",
        "Contrast 后来 with 当时 and 听说 with 亲眼. 亲 qīn has aspirated q and final n, unlike qīng.",
        "突出后来、当时，对比听说与亲眼；亲qīn的q送气、n韵尾，别读qīng，知识时间要完整。",
      ],
    ],
    extraSound: [
      "协调叙述不是为流畅编造共同记忆。",
      "xié tiáo xù shù bù shì wèi liú chàng biān zào gòng tóng jì yì",
      [
        "协调 xiétiáo có 调 đọc tiáo. 为流畅 ở đây wèi, giữ rõ mục đích và nhấn 不是 để không coi hòa hợp là bịa.",
        "调 in 协调 xiétiáo is tiáo. 为 in 为流畅 is wèi; stress 不是 to distinguish reconciliation from invention for fluency.",
        "协调xiétiáo的调读tiáo，为流畅的为读wèi；突出不是，不把协调变成顺畅所需的编造。",
      ],
    ],
    write: [
      "sentence",
      ["后来听说不等于当时亲见。", "共同事件与未知联系要分开。"],
    ],
    extraWriting: [
      [
        "Tổng hợp hai lời kể, chỉ ba khoảng thiếu và giới hạn kiểm ảnh.",
        "Synthesize the accounts, identifying gaps and the limit of photographic checks.",
        "综合两份叙述，说明缺口及照片核查范围。",
      ],
      "甲在门口看见有人往楼上走，问负责者后回来看安贴纸，以为更正却没读；乙在厅内没听清广播，说自己贴大字目录。共同可见楼层疑问与贴纸，未共同证明广播误说、全体发现或更正用途。听到乙解释后甲可更新现在理解，但不能写成当时亲读。差异也不自动等于欺骗，岗位时间注意范围不同。可找照片和值班记录，但纸面照片不证明广播原句或所有人的想法。纪念文章宜保留来源、我记得与以为，分事件、各观察、未知联系；没有补证就并列，不为顺畅编大家共享的记忆，也不把并列当任何主张都真。应明确当时观察、后来说明各在何时进入叙述，避免把现在能解释的事写成过去已经知道。",
    ],
    speak: [
      [
        "Giải thích vì sao không thể gộp thành câu nguyên nhân chắc chắn.",
        "Explain why the accounts cannot be merged into a certain causal sentence.",
        "解释为何不能合成确定因果句。",
      ],
      "我先标甲乙各看见什么。甲未读纸也不知道广播原句，只以为更正；乙没听清广播，却说明自己贴目录。共同事件不能补成广播报错、大家发现、安更正三环。甲后来听解释可以改现在理解，不能倒写当时亲眼已读。若补照片，只确认那时纸内容，不确认广播和全体思维。应该保留来源、时间和不确定词，列共同事件与未知联系，必要时并列记忆并查值班记录。协调不要求所有差别消失，也不能取最自信口气当真；文章流畅不值得用编造共享经历交换。只有清楚每句依据，读者才分得出记忆意义与待查事实。安对目录的用途说明不能让甲变成当时读过字的人；新的了解要标为后来获得。",
    ],
    review: [
      "Tách thấy, tưởng, nghe sau và chưa rõ của từng nguồn.",
      "Separate each source's observation, assumption, later knowledge and unknowns.",
      "分清各来源亲见、以为、后来得知和未知。",
    ],
  },
  {
    title: [
      "Giá trị giải thích và giới hạn của ẩn dụ",
      "A metaphor's explanatory value and limits",
      "分析比喻的解释作用及边界",
    ],
    primarySkill: "listening",
    text: "以下来源为虚构教学讨论。来源甲是一篇学习建议，把复习比作给花园浇水：一次倒很多水，不如隔一段时间再照看，学习者不应只在考试前把整本书匆忙读一遍。作者接着建议，先在第二天试着回忆，发现仍混淆的内容再安排练习，已经熟练的项目可以拉开间隔；不同内容和个人情况应调整，而不是套固定表。来源乙是一则读者改写，把比喻推进成，每个词都像同一种花，必须每隔两天复习一次，只要照这个时间表就永远不会忘。安发现，甲借照看花园让人理解持续关注与一次猛做的差别，乙却把园艺图像中的某些想象变成了关于记忆的精确规律。这个规律没有由比喻本身验证，甲也未给出每个词同间隔或永不忘的承诺。\n\n小林建议把比喻拆成对应关系和未对应部分。能帮助解释的是，学习后还要回来看，安排可能随状态调整；不能直接搬过来的，是水量、植物种类和固定天数与人类记忆之间的数量关系。甲的建议是否适合某项学习任务，还应看实际回忆与应用，而不是因为说成花园就自动可靠。安同时指出，不能因比喻不够精确就说它完全无用。初学者可能正需要一个容易记住的图像理解不要只靠一次集中突击；只要明确它不是机制模型或保证，解释价值仍可保留。老师让大家尝试另一个比喻，复习像检查桥梁。这个图像突出了发现薄弱处，却可能使人误以为学习内容是静止结构、检查一次就能永久确认安全。换一个比喻也会带来新的盲点，不是换成更严肃的名词就更科学。\n\n两人最终写了一个面向学习者的说明：可以把复习想成定期回看花园，但具体练什么、间隔多长要根据记忆和使用表现调整；例子中的第二天尝试只是起点，不是对所有人的唯一排程。记录哪些项目能独立说出、哪些仍需提示，比把每个词当同种植物更接近当前需要核查的问题。若比较两种复习安排，还要明确内容难度、实际投入和观察时间，不能让生动说法代替资料。安在笔记里把像、因此和一定三种连接词标出来，提醒自己从形象相似走到因果规律需要另外论据。评价比喻应同时说明照亮哪里、遮住哪里、使用到何处就应停止，以及补充什么证据才能作更强的建议，而不是只给好听或不严谨两个结论。",
    vi: "Các nguồn là thảo luận dạy học hư cấu. A ví ôn như tưới vườn: một lần đổ nhiều nước không bằng cách thời gian quay chăm, đừng chỉ sát thi đọc vội cả sách. Tác giả gợi hôm sau thử nhớ, phần còn lẫn thì luyện, phần thành thạo kéo khoảng; đổi theo nội dung/cá nhân, không khuôn bảng cố định. B là người đọc cải biên thành mỗi từ cùng loài hoa, bắt buộc cứ hai ngày ôn một lần, theo bảng sẽ chẳng bao giờ quên. An thấy A dùng chăm vườn để giải quan tâm liên tục khác làm dồn, còn B lấy tưởng tượng vườn thành quy luật chính xác về nhớ. Ẩn dụ không xác thực luật ấy, A chưa hứa mọi từ cùng khoảng hay không quên.\n\nLâm đề nghị tách điều tương ứng với không. Giúp hiểu: học xong cần quay lại, lịch đổi theo tình trạng; không bê thẳng quan hệ số lượng nước, loài cây, số ngày sang trí nhớ. Khuyên A hợp một nhiệm vụ không vẫn xem nhớ và áp dụng thật, không vì ví vườn tự đáng tin. An cũng không bỏ hết ẩn dụ do thiếu chính xác. Người mới có thể cần hình ảnh dễ nhớ để tránh chỉ dồn một lần; nói rõ không mô hình cơ chế hay bảo đảm thì giá trị giải thích vẫn còn. Cô thử ví khác, ôn như kiểm cầu: nổi bật tìm chỗ yếu nhưng dễ làm tưởng nội dung học tĩnh, kiểm một lần bảo đảm an toàn mãi. Đổi ẩn dụ có điểm mù mới, không vì danh từ nghiêm mà khoa học hơn.\n\nHọ viết cho người học: có thể hình dung ôn như quay vườn định kỳ nhưng luyện gì, cách bao lâu theo biểu hiện nhớ/dùng; thử hôm sau chỉ điểm đầu, không lịch duy nhất mọi người. Ghi mục tự nói được, mục còn cần gợi gần vấn đề cần kiểm hơn coi từ như cùng cây. Muốn so lịch ôn phải nêu độ khó, đầu tư thật và thời gian theo, không để hình ảnh thay dữ liệu. An đánh dấu các từ như, do đó, nhất định, nhắc từ tương tự hình ảnh sang luật nguyên nhân cần luận cứ khác. Đánh giá nên nêu soi rõ đâu, che đâu, tới chỗ nào dừng, thêm chứng cứ gì mới khuyên mạnh, thay vì chỉ nhãn nghe hay hoặc thiếu nghiêm. Việc giữ ví dụ dễ nhớ có thể đi cùng sửa cách khẳng định, không cần chọn giữa giải thích sinh động và giới hạn bằng chứng. Người học còn phải quay về câu khuyên gốc để biết điểm nào thật được nói, điểm nào chỉ do người cải biên thêm.",
    en: "Both sources are fictional teaching discussion. Source A compares review with watering a garden: pouring a great deal once is less helpful than returning to care for it, so learners should not rely solely on rushed reading before an examination. It suggests trying recall the next day, revisiting confused items and spacing familiar ones further apart, adapting to content and the person rather than a fixed table. Source B extends this into every word being the same kind of flower, requiring review every two days and guaranteeing no forgetting. An distinguishes A's image of continued care from B's invented precise memory law. The analogy does not validate that law, and A promises neither identical intervals nor permanent retention.\n\nLin separates mapped relationships from unmapped ones. Returning after learning and adjusting care can explain a principle; water quantities, plant species and exact days do not automatically map numerically onto human memory. Suitability for a task still requires actual recall and use. Yet lack of precision does not remove every explanatory benefit: beginners may remember an image against one-off cramming, provided it is not sold as a mechanism or guarantee. The teacher offers another comparison, review as bridge inspection. This highlights finding weaknesses but can suggest static knowledge or one inspection ensuring permanent safety. A more serious image is not automatically more scientific; every analogy has blind spots.\n\nThe final learner explanation retains the garden image while adapting content and spacing to performance. Next-day recall is a starting point, not the single schedule for everyone. Recording independently produced items and remaining hints addresses the practical question better than treating words as identical plants. Comparing review schedules needs difficulty, actual effort and observation periods, not vividness instead of data. An marks 'like', 'therefore' and 'certainly', noting that similarity cannot cross into causal law without additional support. A balanced appraisal states what the metaphor illuminates, hides, where its use should stop and what evidence stronger advice requires. It neither rejects accessible imagery nor accepts precise guarantees invented from it. Returning to A also reveals which advice was actually stated and which B added, so memorable explanation and disciplined claims can coexist.",
    objectives: [
      [
        "Phân tích quan hệ được soi rõ và phần không tương ứng của ẩn dụ.",
        "Analyze mapped relationships and unmapped parts of an analogy.",
        "分析比喻照亮的对应关系与未对应部分。",
      ],
      [
        "Tách hình ảnh dễ nhớ với cơ chế, số chính xác và lời bảo đảm.",
        "Separate memorable imagery from mechanisms, exact quantities and guarantees.",
        "区分易记形象与机制、精确数值及保证。",
      ],
    ],
    points: [
      p(
        [
          "Từ giống sang luật cần cầu nối",
          "Similarity needs a bridge to a law",
          "从相似到规律需要连接依据",
        ],
        [
          "像 giúp tưởng tượng chăm liên tục, không xác thực hai ngày hay mãi nhớ. Đối chiếu lời nguồn để nhận chỗ B tự thêm, thay vì phản ứng chỉ với hình ảnh đẹp.",
          "Like supports an image of continued care without validating two days or permanent recall. Compare the sources to identify B's additions rather than react only to vivid imagery.",
          "像帮助理解持续照看，不验证两天或永不忘。对照来源找乙新增内容，不只回应形象是否生动。",
        ],
        [
          [
            "形象相似不能直接证明数量规律。",
            "xíng xiàng xiāng sì bù néng zhí jiē zhèng míng shù liàng guī lǜ",
            "giống hình ảnh không chứng thẳng luật số lượng",
            "Imagery similarity does not establish a numerical law",
          ],
          [
            "第二天尝试是起点，不是唯一排程。",
            "dì èr tiān cháng shì shì qǐ diǎn bù shì wéi yī pái chéng",
            "thử ngày sau là điểm đầu, không lịch duy nhất",
            "Trying the next day is a starting point, not the only schedule",
          ],
        ],
      ),
      p(
        [
          "Giá trị và điểm mù cùng tồn tại",
          "Value and blind spots coexist",
          "解释价值与盲点并存",
        ],
        [
          "Vườn soi sự quay lại, cầu soi chỗ yếu, cả hai không mô hình hoàn chỉnh. Có thể giữ ví để dễ hiểu, gắn giới hạn và kiểm thực thay vì chọn toàn đúng/toàn vô dụng.",
          "Garden highlights return; bridge highlights weaknesses. Neither is complete. Retain accessibility with limits and practical checks rather than total truth or uselessness.",
          "花园突出回看，桥突出薄弱处，都非完整模型。可保留易懂性并加边界与实际检查，不必全真或全无用二选一。",
        ],
        [
          [
            "换个严肃比喻不会自动更科学。",
            "huàn gè yán sù bǐ yù bù huì zì dòng gèng kē xué",
            "đổi ví nghiêm không tự khoa học hơn",
            "A more serious analogy is not automatically more scientific",
          ],
          [
            "解释要说明照亮处和停止处。",
            "jiě shì yào shuō míng zhào liàng chù hé tíng zhǐ chù",
            "giải thích phải nêu nơi soi và nơi dừng",
            "Explain where the analogy helps and where it stops",
          ],
        ],
      ),
    ],
    vocabulary: [
      ["照看", "zhào kàn", "chăm nom", "care for", "持续关注状态并适时处理"],
      ["突击", "tū jī", "học dồn", "cram", "短时集中完成大量任务"],
      [
        "间隔",
        "jiàn gé",
        "khoảng cách thời gian",
        "interval",
        "两次练习之间的时间",
      ],
      ["混淆", "hùn xiáo", "lẫn", "confuse", "把不同内容弄错"],
      ["对应", "duì yìng", "tương ứng", "map onto", "两种事物在某方面相联系"],
      ["机制", "jī zhì", "cơ chế", "mechanism", "变化如何产生的实际过程"],
      [
        "规律",
        "guī lǜ",
        "quy luật",
        "law or regularity",
        "需要相应证据支持的稳定关系",
      ],
      ["盲点", "máng diǎn", "điểm mù", "blind spot", "一种解释未照顾的方面"],
      ["静止", "jìng zhǐ", "tĩnh", "static", "状态不随过程变化"],
      ["排程", "pái chéng", "lịch sắp", "schedule", "按时间安排练习顺序"],
      ["独立", "dú lì", "độc lập", "independent", "不靠当前提示完成"],
      [
        "因果",
        "yīn guǒ",
        "nguyên nhân kết quả",
        "causation",
        "某因素引起结果的关系",
      ],
      ["论据", "lùn jù", "luận cứ", "support", "支撑判断的资料或理由"],
      ["严谨", "yán jǐn", "chặt chẽ", "rigorous", "条件与推论有明确依据"],
      ["生动", "shēng dòng", "sinh động", "vivid", "容易引发具体印象"],
      ["照亮", "zhào liàng", "soi rõ", "illuminate", "帮助看清某个方面"],
    ],
    questions: [
      c(
        "甲的花园比喻主要说明什么？",
        [
          "持续回看不同于一次突击",
          "每词必须两天一复习",
          "永久不会忘已验证",
          "水量可精算记忆能力",
        ],
        0,
        "保留对应关系，不把乙新增当甲本义。",
      ),
      c(
        "哪项是乙增添的保证？",
        [
          "每两天即可永不忘",
          "根据薄弱调整练习",
          "熟练项目可拉间隔",
          "不同内容需区别",
        ],
        0,
        "固定精度和永久承诺没有比喻证据。",
      ),
      {
        ...c(
          "听课文，桥梁比喻可能造成什么误会？",
          [
            "检查一次就永久安全",
            "应发现薄弱处",
            "存在检查需要",
            "要留意解释边界",
          ],
          0,
          "另个图像也带新盲点，不因严肃自动可靠。",
        ),
        skill: "listening",
      },
      c(
        "为什么不能说不精确就完全无用？",
        [
          "图像可帮助初学理解持续关注",
          "它已给出完整机制",
          "任何比喻都完美",
          "无需观察回忆表现",
        ],
        0,
        "解释用途与精确模型不是同一标准。",
      ),
      c(
        "比较实际复习安排还需什么？",
        [
          "难度投入和观察时间",
          "只看哪个比喻更好听",
          "不用记录表现",
          "让所有词变同种花",
        ],
        0,
        "更强建议需要与学习相关资料。",
      ),
      c(
        "最完整评价比喻应包含什么？",
        [
          "照亮遮住使用边界及补证",
          "只评好听或不严谨",
          "无条件搬全部数量关系",
          "换严肃名词就结束",
        ],
        0,
        "平衡价值和限制，不靠二元标签。",
      ),
      t(
        "补全一种解释没有照顾到的方面名称：盲___。只写汉字。",
        "点",
        "新比喻也可能带来这种遗漏，须说明边界。",
      ),
    ],
    sound: [
      "形象相似不等于已经证明精确规律。",
      "xíng xiàng xiāng sì bù děng yú yǐ jīng zhèng míng jīng què guī lǜ",
      [
        "Đối chiếu 相似 với 证明, nhấn 不等于. 规律 guīlǜ có ü trong 律, đừng đọc lù; giữ mức chính xác cần chứng.",
        "Contrast similarity with proof and stress 不等于. 律 in 规律 guīlǜ uses ü rather than u; preserve the exactness claim being limited.",
        "相似与证明对比，突出不等于；规律guīlǜ的律是ü，不读lù，精确规律的要求完整。",
      ],
    ],
    extraSound: [
      "比喻能照亮一部分，也可能遮住另一部分。",
      "bǐ yù néng zhào liàng yī bù fen yě kě néng zhē zhù lìng yī bù fen",
      [
        "Chia hai phần tại 也可能, nhấn 照亮 và 遮住. 部分 bùfen có 分 nhẹ ở cụm này; chú giải giữ 一 thanh gốc.",
        "Pause at 也可能 and contrast 照亮 with 遮住. 部分 is bùfen here, with neutral 分; 一 retains citation tone in annotations.",
        "也可能处分组，对比照亮、遮住；部分bùfen的分轻声，注音保留一的本调，读清双重作用。",
      ],
    ],
    write: [
      "sentence",
      ["相似形象不能证明数量规律。", "比喻有价值，也有使用边界。"],
    ],
    extraWriting: [
      [
        "So A/B, giữ giá trị ví dụ, bác quy luật thêm và nêu cách kiểm.",
        "Compare A and B, retaining the image's value while rejecting invented laws and naming checks.",
        "比较甲乙，保留比喻价值，指出新增规律并说明核查。",
      ],
      "甲用花园说明持续回看比考前一次突击更值得考虑，再按回忆与熟练调整间隔。乙却加每词同种花、两天一次、永不忘，这是未由比喻验证的数量与永久保证。可保留图像帮助初学，但不把水量物种天数直接搬到记忆。桥梁检查也只突出薄弱处，可能误导成静止或一次永安，不因名字严肃就更科学。评价应说对应与未对应、照亮与遮住、何处停止，并补实际回忆使用、难度投入和时间资料。第二天试回忆是起点而非全员唯一表，既不把形象当完整机制，也不因不精确否定其解释用途。笔记可标像、因此、一定，检查哪里只是相似，哪里已经提出需另证的因果结论。",
    ],
    speak: [
      [
        "Đánh giá ẩn dụ bằng quan hệ, giới hạn và chứng cứ cần cho khuyến nghị mạnh.",
        "Evaluate the analogy through its mapping, limits and evidence needed for stronger advice.",
        "按对应、边界及强建议所需证据评估比喻。",
      ],
      "甲的像花园帮助看清持续关注与一次突击的差别，且保留按薄弱点调整。乙把它推进每词两天一次永不忘，已经从相似走到精确规律与保证，需要另外证据。水量植物种类不能自动对应记忆，桥梁图像也有静止和一次永安的盲点。可以保留好懂图像而标停止处，记录独立说出和仍需提示，再比较难度、投入与观察期。甲的第二天只是起点，不是所有内容的唯一排程。评价既要说照亮哪里，也要说遮住什么和怎样补证，不以生动当证明，也不因非完整模型就说无价值。我会回原文区分甲实际建议与乙追加承诺，让记忆图像保持可用，却不偷偷代替学习数据。",
    ],
    review: [
      "Nêu một tương ứng đúng, một suy rộng sai, một điểm mù và một dữ liệu cần thêm.",
      "Recall a valid mapping, bad extension, blind spot and needed observation.",
      "说出正确对应、错误扩展、盲点及所需观察。",
    ],
  },
  {
    title: [
      "Viết đề nghị xem xét lại, tách quy trình với kết quả",
      "A formal appeal separating process and outcome",
      "正式申诉区分程序与结果",
    ],
    text: "以下来源为虚构校园展览申请材料，不构成法律程序说明。来源甲是公开选择办法：申请者周三十二点前上传作品说明与图片，系统发送收件编号；未收到编号者应在当日四点前联系工作组核查。入选由三名评审按主题相关、呈现清晰和空间可行性评分，分数与可用位置一起决定，不保证每个按时提交者都有展位。复核可在结果公布后两天内提出，须指出资料或程序方面的具体问题，由未参加原评分的协调者核查记录；复核不是自动增加分数。来源乙是安保存的记录：十一点四十八分点击上传，十一点四十九分页面显示连接中断，没有收件编号；十二点十分她发邮件附原文件，工作组两点回复，只看见截止后的邮件，未找到系统收件。安没有在四点前继续提供中断页面截图，结果公布后才整理到该图片。她认为自己确实尝试过，所以展位一定应该补给她。\n\n小林帮助她分清可以提出的事实和希望得到的处理。点击尝试有时间记录，不等于已经成功收件；工作组没有找到编号，也不自动证明申请者从未尝试。截图可能帮助核查系统状态与处理过程，但不能仅凭这一项说明评审分数应是多少，或证明她在空间分配中一定排在其他人之前。安还需要说明为何当日未继续联系，而不能删掉这一段使记录看起来完全符合所有要求。两人把申诉写成，请核对十一点四十八至四十九分的系统接收与中断记录，比较邮件附件和原文件是否一致，并说明补充材料是否能按公开办法纳入复核。安请求若发现程序处理有误，按规则重新处理，而不是要求协调者跳过评审直接给位置。她把上传成功、获得评审和最终入选分成三个状态，避免用前一个争议替代后两个决定。\n\n信中保留了当日四点联系要求、自己的未完成动作和所有附件来源，也明确此次希望得到记录核查与理由说明。安不再把失望当成所有人员偏心的证据，也没有因为结果不如愿就认定复核毫无意义。协调者若确认没有程序差错，结果可能不变；若发现问题，也仍需按办法处理后续，而不是承诺理想结果。小林认为，正式申诉可以态度明确而不扩大事实，把时间线、依据、缺口和具体请求连起来，比指责动机或只说我付出很多更可回应。维护程序并非不关心结果，而是让任何调整有可说明的来源，同时不暗中取消其他人依规则获得的安排。",
    vi: "Các nguồn là hồ sơ xin trưng bày trường hư cấu, không hướng dẫn pháp lý. A nêu cách chọn công khai: trước trưa thứ tư tải thuyết minh và ảnh, hệ thống gửi mã nhận; chưa mã phải liên hệ nhóm trước bốn chiều cùng ngày kiểm. Ba người chấm theo liên quan chủ đề, trình bày rõ, khả thi không gian; điểm cùng số vị trí quyết, không bảo mọi nộp đúng đều có. Xin xem lại trong hai ngày sau công bố, nêu lỗi dữ liệu/quy trình cụ thể, người điều phối không tham gia chấm cũ kiểm hồ sơ; không tự tăng điểm. B là An lưu: 11:48 bấm tải, 11:49 ngắt kết nối, không mã. 12:10 gửi email tệp gốc, hai chiều nhóm trả chỉ thấy thư sau hạn, không có nhận hệ thống. An chưa đưa ảnh báo ngắt tiếp trước bốn, tới kết quả mới gom ảnh. Bạn nghĩ đã thử thật thì chắc phải bù suất.\n\nLâm giúp tách sự kiện có thể nêu và xử lý mong. Có giờ bấm không đồng nghĩa nhận thành, không mã cũng không chứng chưa từng thử. Ảnh giúp tra trạng thái/quy trình, không một mình cho biết điểm hay chứng chắc xếp trên người khác về không gian. An cần nói vì sao không liên hệ tiếp ngày đó, không xóa để hồ sơ trông hoàn toàn đúng. Đề nghị thành: kiểm hệ thống nhận/ngắt 11:48–49, so email với gốc, giải thích tài liệu bổ sung có thể đưa vào theo cách công khai không. Nếu thấy lỗi xử lý thì làm lại theo quy tắc, không bảo điều phối bỏ chấm cho ngay chỗ. An tách tải thành, được chấm, cuối được chọn thành ba trạng thái, không lấy tranh cãi đầu thay hai quyết định sau.\n\nThư giữ yêu cầu liên hệ bốn giờ, việc mình chưa xong, nguồn từng tệp, rõ mong kiểm ghi chép và giải thích lý do. Thất vọng không thành bằng chứng tất cả thiên vị, kết quả không mong cũng không khiến xem lại vô nghĩa. Nếu không lỗi, kết quả có thể giữ; có lỗi vẫn theo cách xử lý sau, không hứa kết quả lý tưởng. Xin chính thức có thể dứt khoát mà không phóng sự kiện; nối thời gian, căn cứ, thiếu và yêu cầu cụ thể dễ đáp hơn đoán động cơ hay chỉ nói bỏ nhiều công. Giữ quy trình không là thờ ơ kết quả mà để thay đổi có lý do, không âm thầm hủy quyền người khác nhận đúng cách. Người xem lại cần phân biệt điều được hồ sơ hỗ trợ với điều vẫn cần hỏi để tránh bảo vệ người này bằng cách tự thêm một bất công chưa giải thích cho người kia.",
    en: "These are fictional campus exhibition application records, not a legal-procedure guide. Source A requires a description and pictures uploaded before noon Wednesday, followed by a receipt number. Applicants without one should contact the team by four that day. Three reviewers score thematic relevance, clarity and spatial feasibility; scores and available places determine selection, without guaranteeing a place for timely submission. Review requests within two days of results identify specific information or procedure problems. A coordinator who did not participate in the original scoring is assigned to examine the relevant records. The published method explicitly says that requesting this review does not automatically increase the applicant's marks. Source B records An clicking at 11:48, a connection failure at 11:49 and no receipt. A 12:10 email attaches the original file. At two the team reports only the late email and no system receipt. An does not supply the failure screenshot before four and organizes it after results, yet believes an attempted upload necessarily warrants a place.\n\nLin separates supported facts and desired treatment. A timed attempt is not successful receipt, while no receipt does not prove no attempt. A screenshot may inform system and process checks without establishing a score or priority over others. An must explain the omitted follow-up rather than erase it to appear fully compliant. The appeal requests checks of reception and interruption at 11:48–49, comparison of emailed and original files and an explanation of whether supplemental evidence can enter review under the published method. Any identified error should trigger rule-based reprocessing, not a direct award bypassing assessment. Successful upload, access to scoring and final selection are distinct states.\n\nThe letter retains the four o'clock instruction, An's incomplete action and attachment provenance, requesting record checks and reasons. Disappointment is not evidence of universal bias, nor does an unwanted outcome make review meaningless. No error may leave the result unchanged; an error still requires the applicable process rather than a promised ideal outcome. A firm appeal connects timeline, basis, gaps and a specific request instead of asserting motives or effort alone. Procedural care makes changes explainable without silently cancelling another person's duly obtained arrangement.",
    objectives: [
      [
        "Viết đề nghị kiểm lại với thời gian, chứng cứ, thiếu sót và yêu cầu cụ thể.",
        "Write an appeal with timeline, evidence, omissions and a specific request.",
        "申诉写清时间线、依据、遗漏和具体请求。",
      ],
      [
        "Tách nộp thành, được chấm và trúng chọn, giữ quyền của người khác.",
        "Separate receipt, assessment and selection while preserving others' arrangements.",
        "区分收件、获评审和入选，保留他人已有安排。",
      ],
    ],
    points: [
      p(
        [
          "Trạng thái không tự kéo theo hết",
          "States do not imply every later outcome",
          "状态不自动推出全部后果",
        ],
        [
          "点击→收件→评分→入选 cần các bằng chứng riêng. Có lỗi ở bước đầu chưa cho điểm, không có mã chưa chứng không thử. Nêu thiếu của mình không làm lời xin yếu, làm nó kiểm được.",
          "Click, receipt, scoring and selection need separate evidence. An early fault does not assign marks; no number does not erase an attempt. Naming one's omission makes the request checkable.",
          "点击、收件、评分、入选各需依据。前步有错不直接给分，无编号不抹去尝试；说明自己的遗漏使请求可核查。",
        ],
        [
          [
            "尝试上传不等于成功收件。",
            "cháng shì shàng chuán bù děng yú chéng gōng shōu jiàn",
            "thử tải không đồng nghĩa nhận thành",
            "Attempting upload is not successful receipt",
          ],
          [
            "程序复核不保证入选结果改变。",
            "chéng xù fù hé bù bǎo zhèng rù xuǎn jié guǒ gǎi biàn",
            "kiểm quy trình không bảo đảm kết quả đổi",
            "Process review does not guarantee a selection change",
          ],
        ],
      ),
      p(
        [
          "Xin cách xử lý, không áp kết quả",
          "Request a process, not an imposed result",
          "请求处理而不强定结果",
        ],
        [
          "核查时间段、比文件、解释可否纳入 đều có đối tượng rõ. Muốn suất không đủ thay chấm hay xóa chỗ người khác; giữ căn cứ điều chỉnh là quan tâm công bằng thực.",
          "Checking a time window, comparing files and explaining admission of evidence are specific. Wanting a place cannot replace scoring or erase another's place; grounded changes serve fairness.",
          "核查时段、比文件、说明纳入都有明确对象。想得位置不能替评分或删他人安排，让调整有据才照顾公平。",
        ],
        [
          [
            "请按公开办法核查并说明理由。",
            "qǐng àn gōng kāi bàn fǎ hé chá bìng shuō míng lǐ yóu",
            "xin kiểm theo cách công khai và nêu lý do",
            "Please check under the published method and explain the reasons",
          ],
          [
            "补充证据是否纳入仍需说明。",
            "bǔ chōng zhèng jù shì fǒu nà rù réng xū shuō míng",
            "chứng cứ thêm có nhận không vẫn cần giải thích",
            "Whether supplemental evidence is admitted still needs explanation",
          ],
        ],
      ),
    ],
    vocabulary: [
      [
        "申诉",
        "shēn sù",
        "đề nghị xem xét lại",
        "appeal",
        "就具体处理问题请求复核",
      ],
      [
        "收件",
        "shōu jiàn",
        "nhận hồ sơ",
        "receipt",
        "系统或工作组实际接受材料",
      ],
      ["编号", "biān hào", "mã số", "reference number", "识别具体记录的号码"],
      [
        "评审",
        "píng shěn",
        "đánh giá xét chọn",
        "review and score",
        "按公开标准评价材料",
      ],
      [
        "可行性",
        "kě xíng xìng",
        "tính khả thi",
        "feasibility",
        "按场地条件能否实施",
      ],
      ["复核", "fù hé", "kiểm lại", "recheck", "针对记录程序重新检查"],
      [
        "中断",
        "zhōng duàn",
        "gián đoạn",
        "interruption",
        "进行过程突然未能继续",
      ],
      [
        "截图",
        "jié tú",
        "ảnh chụp màn hình",
        "screenshot",
        "保存当时页面显示的图片",
      ],
      ["缺口", "quē kǒu", "phần thiếu", "gap", "记录或行动尚不完整处"],
      [
        "纳入",
        "nà rù",
        "đưa vào xét",
        "include for consideration",
        "允许进入相应处理范围",
      ],
      ["入选", "rù xuǎn", "được chọn", "selected", "按评审及容量获得位置"],
      ["偏心", "piān xīn", "thiên vị", "bias in favour", "缺乏依据地偏向某方"],
      [
        "不如愿",
        "bù rú yuàn",
        "không như mong",
        "not as wished",
        "结果没有符合愿望",
      ],
      ["动机", "dòng jī", "động cơ", "motive", "作某行为的内在目的"],
      ["逐项", "zhú xiàng", "từng mục", "item by item", "分事项逐个处理"],
      ["来源", "lái yuán", "nguồn", "provenance", "信息与附件从哪里取得"],
    ],
    questions: [
      c(
        "按来源甲，收到编号之前是什么状态？",
        [
          "尚无成功收件确认",
          "保证有展位",
          "三评审已全部打分",
          "结果已必然改变",
        ],
        0,
        "尝试与收件别混，之后也还有评分容量。",
      ),
      c(
        "安当日未完成什么？",
        [
          "四点前继续提供中断截图",
          "十一点四十八点击尝试",
          "十二点十分发邮件",
          "收到两点工作组回复",
        ],
        0,
        "保留自己遗漏，不能为了申诉删时间线。",
      ),
      {
        ...c(
          "听课文，复核在结果公布后多久内提出？",
          ["两天内", "两个月以后", "没有任何窗口", "只要上传就自动复核"],
          0,
          "本虚构办法有两天窗口。",
        ),
        skill: "listening",
      },
      c(
        "中断截图可以直接证明什么？",
        [
          "可帮助核查当时状态而非评审分数",
          "安一定排名第一",
          "所有评审偏心",
          "其他人展位应立即取消",
        ],
        0,
        "证据用途有限，须配日志等核查。",
      ),
      c(
        "最具体的请求是什么？",
        [
          "核时段收件中断并解释补证处理",
          "直接绕评审给展位",
          "因为失望宣布全部无效",
          "删除任何不利记录",
        ],
        0,
        "有对象有依据的处理，比强定结果可回应。",
      ),
      c(
        "复核如果发现问题，应怎样理解后果？",
        [
          "按办法再处理，不保证理想结果",
          "任何错误都自动得满分",
          "无须理由直接夺别人位",
          "问题越多越不需记录",
        ],
        0,
        "程序调整与结果决定分开。",
      ),
      t(
        "补全请求针对记录与程序重新检查的动作：复___。只写汉字。",
        "核",
        "它不自动增加评审分或保证入选。",
      ),
    ],
    sound: [
      "程序复核不等于自动改变入选结果。",
      "chéng xù fù hé bù děng yú zì dòng gǎi biàn rù xuǎn jié guǒ",
      [
        "Ngắt sau 复核, nhấn 不等于 và 自动. 入选 rùxuǎn giữ r rồi x; đừng biến việc kiểm thành lời hứa.",
        "Pause after 复核 and stress 不等于 and 自动. 入选 rùxuǎn has r then x; preserve the distinction from a promised outcome.",
        "复核后停顿，突出不等于、自动；入选rùxuǎn分清r与x，不把程序检查读成结果保证。",
      ],
    ],
    extraSound: [
      "尝试上传、成功收件和最终入选要分开。",
      "cháng shì shàng chuán chéng gōng shōu jiàn hé zuì zhōng rù xuǎn yào fēn kāi",
      [
        "Chia ba trạng thái, nhấn 最终. 尝试 chángshì có ch bật hơi trước sh; giữ ng trong 成功.",
        "Read three separate states and emphasize 最终. 尝试 chángshì uses aspirated ch before sh; retain ng in 成功.",
        "三种状态分别读，突出最终；尝试chángshì的ch送气再接sh，成功保留ng韵尾，次序清楚。",
      ],
    ],
    write: [
      "sentence",
      ["尝试上传不等于成功收件。", "请按公开办法复核并说明理由。"],
    ],
    extraWriting: [
      [
        "Viết đề nghị xem lại đúng nguồn, kể cả phần An chưa làm, không đòi suất tự động.",
        "Write a source-based appeal retaining An's omission without demanding an automatic place.",
        "按来源写申诉，保留安的遗漏，不强求自动给位。",
      ],
      "我十一点四十八尝试上传，四十九分页面中断且没有编号，十二点十分补邮件，两点收到工作组未找到收件的回复。我未在当日四点前继续提供截图，现附原图并说明遗漏，请核对相应系统时段、比较附件与原件，解释补证能否按办法纳入。尝试不是收件，收件也不保证分数或入选；截图帮助核流程，不直接证明应给展位。若处理有错，请按公开规则重新处理并说明理由，而非跳过评审或取消他人安排。申诉可明确关切结果，同时不把失望当偏心证据，保留时间线、依据及未完成动作，让协调者逐项回应。应注明每份附件何时形成，不把结果公布后才整理的图片写成早已提交给工作组。",
    ],
    speak: [
      [
        "Trình bày yêu cầu kiểm quy trình và giới hạn mong đợi kết quả.",
        "Present a process-review request and the limits on expected outcomes.",
        "说明程序复核请求及结果期待的边界。",
      ],
      "我会把上传、收件、评审和入选四步分开。安有尝试与中断截图，但没有编号，且未在四点前继续补证；这些事实都保留，不能删不利部分。请协调者核十一点四十八至四十九的接收记录，比较原件和邮件，说明补证可否纳入。若发现错误按办法再处理，不要求直接给位或取消他人既有安排。截图不决定分数，未收件也不证明未尝试。申诉应列时间依据缺口和请求，不以失望猜全部人偏心，也不因结果可能不变就认定无意义。维护程序是让改变可说明，不是对结果不关心，语言可以坚定而不编事实。还要标明截图何时提供与邮件何时送达，让补充材料身份不被混同为原来按时收件的证明。",
    ],
    review: [
      "Nhớ bốn trạng thái, một thiếu sót cần giữ và yêu cầu có thể đáp cụ thể.",
      "Recall the four states, an omission to preserve and a specifically answerable request.",
      "回想四状态、一项需保留遗漏及可具体答复的请求。",
    ],
  },
  {
    title: [
      "Cân các giá trị trong đề án bảo tồn văn hóa hư cấu",
      "Competing values in a cultural preservation proposal",
      "按竞争价值评估虚构文化保存方案",
    ],
    text: "以下来源都是虚构地方文化项目材料。来源甲，项目组建议：把旧市场的一排木门面完整保存，外观不得改变，并将现有摊位统一移到隔壁新楼。说明认为，这样能留下街区共同记忆，也便于参观者看见连贯的旧样式。来源乙，六位受访使用者的意见：两位老摊主担心新楼楼梯妨碍搬货，另一位说新楼遮雨更好；一位轮椅使用者说旧市场入口有高台阶，保存时应改善通行；两位附近居民希望保留熟悉招牌与日常买卖，而不是只剩没有人的门面。访谈是自愿参加，未问到全部商户、顾客或房屋管理者，也没有列出改造费用与产权安排。安最初想用原样越多越好概括保护，小林则差点说，只要不方便就全部拆掉。两人都被对方提醒，单一价值不能自动回答全部问题。\n\n安重新列出几种目标：物质样式、生活用途、通行条件、经营连续与成本责任。保存门面可能保护一部分视觉记忆，却不保证保住买卖关系；搬新楼可能改善遮雨，却仍有搬货与通达性疑问。轮椅使用者的台阶意见不能被当成不爱文化，也不能仅凭六人就声称所有人赞同某一方案。把通行改善和外观保留说成必然不能共存，同样需要具体设计资料，不能先用口号排除尝试。小林提出先请设计者说明入口能否作可逆调整、摊主怎样分阶段搬移，并公开费用、责任者和仍需同意的事项；可逆并非没有影响，阶段安排也不应把临时不便永久压给同一群人。这些都是需要核查的提案，不是已有工程结论。\n\n两人最后写了一份条件评议：支持记录与保护旧街形式，也要求生活使用者参与讨论，保留对经营和通行的实际检查。若先做小范围样段，应与受影响者确认范围、时间和停止修订条件，再比较使用表现，而不是先移走全部摊位后再说可以提意见。居民所说共同记忆也不应被项目组替每个人统一定义，访谈可呈现不同关系而不替未受访者发言。安承认，决定有时确实要取舍，但取舍应说明依据和谁承担代价，而不能把保存二字当作取消其他需要的许可证。小林也修正全部拆除的冲动，认为改善通行不要求先否定所有旧样式。评估文化方案的目的不是选一个价值压倒其余，而是让各方可看见的收益、损失、未知和同意程序一起进入可复核的判断。",
    vi: "Các nguồn là dự án văn hóa địa phương hư cấu. A, nhóm đề nghị giữ trọn dãy mặt tiền gỗ chợ cũ, không đổi vẻ ngoài, chuyển mọi sạp sang nhà mới cạnh. Cho rằng vậy lưu ký ức chung phố, khách thấy mẫu cũ liền mạch. B là sáu người tự nguyện: hai chủ sạp lâu năm lo cầu thang nhà mới khó chuyển hàng, một thấy che mưa hơn; một người xe lăn nói cửa chợ cũ có bậc cao cần sửa đường vào; hai cư dân muốn biển quen và mua bán hàng ngày, không chỉ mặt tiền vắng. Chưa hỏi hết người bán, khách, quản lý nhà, chưa phí và sắp quyền sở hữu. An đầu gói bảo vệ thành nguyên trạng càng nhiều càng tốt, Lâm suýt nói bất tiện cứ phá hết. Họ nhắc nhau một giá trị không trả hết câu hỏi.\n\nAn chia mục tiêu: mẫu vật chất, công dụng sống, đi lại, liên tục kinh doanh, chi phí/trách nhiệm. Giữ mặt tiền lưu phần ký ức thị giác chưa giữ quan hệ mua bán; nhà mới che mưa hơn chưa hết hỏi chuyển hàng/tiếp cận. Người xe lăn nêu bậc không có nghĩa ghét văn hóa, sáu người không đại diện tất cả đồng ý. Khẳng định đi lại tốt và vẻ cũ tất yếu không cùng tồn tại cần thiết kế cụ thể, không khẩu hiệu chặn thử. Lâm xin người thiết kế giải cửa vào chỉnh đảo được không, chủ sạp chuyển theo giai đoạn sao, công khai phí/người chịu/đồng ý thiếu. Đảo được không nghĩa không ảnh hưởng, chuyển đợt không đẩy bất tiện tạm thành mãi cho một nhóm. Đó đều đề xuất cần kiểm, chưa kết luận kỹ thuật.\n\nHọ viết đánh giá có điều kiện: hỗ trợ ghi và giữ hình thức cũ, cần người sống dùng được bàn, giữ kiểm kinh doanh và di chuyển thật. Nếu thử một đoạn phải chốt phạm vi, thời gian, điều kiện dừng/sửa với người ảnh hưởng rồi so dùng, không chuyển sạch sạp mới cho ý kiến. Ký ức chung không để nhóm định hộ mọi người; phỏng vấn cho quan hệ khác, không nói thay chưa hỏi. An nhận quyết định có đánh đổi nhưng phải nêu căn cứ, ai chịu giá, không dùng chữ giữ làm phép bỏ nhu cầu khác. Lâm bỏ phản ứng phá hết, cải đi lại không cần bác mọi mẫu cũ. Đánh giá không chọn một giá trị đè hết mà cho lợi, mất, chưa biết, thủ tục đồng ý cùng vào phán đoán kiểm lại được. Tên của mục tiêu không thay việc xem người nào thực hưởng và người nào gánh chi phí, kể cả người chưa có tiếng trong sáu cuộc phỏng vấn ban đầu.",
    en: "Both sources are fictional local-cultural project materials. Source A proposes preserving an entire row of old market wooden façades unchanged while moving every stall into the neighbouring building. It claims this retains shared neighbourhood memory and a continuous historic appearance for visitors. Source B records six voluntary users: two long-standing traders worry about stairs for goods, one prefers the new shelter, a wheelchair user identifies high entrance steps, and two residents want familiar signs and everyday trade rather than empty fronts. Other traders, shoppers and building managers have not been consulted; the sources also omit the proposed costs and property arrangements. An initially equates protection with maximum unchanged fabric, while Lin nearly favours demolition whenever something is inconvenient. Each recognizes that one value cannot answer every question.\n\nAn separates physical appearance, living use, access, business continuity and cost responsibility. A façade may preserve visual memory without trading relationships; shelter may improve while delivery and access remain unresolved. The step objection is not hostility to culture, and six views cannot become universal consent. Assuming accessibility and appearance cannot coexist also needs design evidence rather than a slogan. Lin requests assessment of reversible entrance changes, phased moves, costs, ownership of duties and outstanding consent. Reversible does not mean impact-free, and phasing must not make one group's temporary burden permanent. These are proposals, not engineering findings.\n\nThe conditional review supports documentation and historic form alongside user participation and practical access and business checks. A small prototype section needs agreement on scope, duration and stopping or revision conditions before comparison, rather than moving everyone first and inviting comments afterwards. The project team cannot define shared memory for every resident; interviews reveal different relationships without speaking for absent people. Trade-offs may be unavoidable, but evidence and who bears costs must be explicit. Preservation is no licence to cancel other needs; access improvements do not require rejecting every old form. Evaluation brings benefits, losses, unknowns and consent into a reviewable judgment rather than letting one value erase the others. A goal's name does not establish who actually benefits, who pays or whose voice is still missing from the original six interviews.",
    objectives: [
      [
        "So lợi ích văn hóa vật chất, sinh hoạt, tiếp cận và chi phí theo nguồn.",
        "Compare form, living use, access and cost values using the sources.",
        "据来源比较物质形式、生活使用、通达和成本价值。",
      ],
      [
        "Viết đánh giá có điều kiện và tham gia mà không định nghĩa thay mọi người.",
        "Write a conditional, participatory review without defining everyone's views for them.",
        "写有条件且重参与的评议，不替所有人定义意见。",
      ],
    ],
    points: [
      p(
        ["Bảo tồn cái gì cho ai", "Preserve what for whom?", "为谁保存什么"],
        [
          "门面、买卖、通行 không đồng nghĩa. Cần gán lợi/giá cho người thật và giữ mẫu6 hạn, không gọi phản đối một cách làm là chống mục tiêu văn hóa.",
          "Façades, trade and access differ. Attribute benefits and costs, retain the six-person scope and avoid treating objections to a method as opposition to culture.",
          "门面、买卖、通行不同，收益代价需对应人，六人范围保留；反对一种办法不等于反对文化目标。",
        ],
        [
          [
            "保留外观未必保留日常关系。",
            "bǎo liú wài guān wèi bì bǎo liú rì cháng guān xi",
            "giữ dáng ngoài chưa chắc giữ quan hệ thường ngày",
            "Preserving appearance need not preserve everyday relationships",
          ],
          [
            "通行意见不等于否定文化。",
            "tōng xíng yì jiàn bù děng yú fǒu dìng wén huà",
            "ý kiến đi lại không nghĩa phủ định văn hóa",
            "An access concern is not rejection of culture",
          ],
        ],
      ),
      p(
        [
          "Thử có giới hạn và đồng ý",
          "Bounded trials and agreement",
          "有限试做与同意",
        ],
        [
          "可逆、分阶段 cần kiểm, không tên đẹp là không giá. Hỏi trước khi chuyển toàn bộ, công khai ai chịu, giữ điều kiện dừng; phương án chưa thực thì đừng gọi kết quả kỹ thuật.",
          "Reversible and phased need checking, not attractive labels as proof of no cost. Consult before moving all, identify burdens and stopping conditions; a proposal is no engineering finding.",
          "可逆、分阶段须检查，名称不证明无代价。整体搬前协商，公开承担者和停止条件，方案未做不叫工程结论。",
        ],
        [
          [
            "可逆并不代表没有影响。",
            "kě nì bìng bù dài biǎo méi yǒu yǐng xiǎng",
            "đảo được không nghĩa không ảnh hưởng",
            "Reversible does not mean impact-free",
          ],
          [
            "取舍要说明依据与代价承担者。",
            "qǔ shě yào shuō míng yī jù yǔ dài jià chéng dān zhě",
            "đánh đổi cần nêu căn cứ và người chịu giá",
            "Trade-offs must state evidence and who bears the cost",
          ],
        ],
      ),
    ],
    vocabulary: [
      ["门面", "mén miàn", "mặt tiền", "façade", "店铺面向街道的外部部分"],
      ["摊位", "tān wèi", "sạp hàng", "stall", "固定经营买卖的位置"],
      ["连贯", "lián guàn", "liền mạch", "continuous", "各部分视觉或内容相接"],
      [
        "通达性",
        "tōng dá xìng",
        "khả năng tiếp cận",
        "accessibility",
        "不同使用者能否顺利到达使用",
      ],
      [
        "产权",
        "chǎn quán",
        "quyền sở hữu",
        "property rights",
        "与物产归属使用相关的安排",
      ],
      [
        "可逆",
        "kě nì",
        "có thể hoàn nguyên",
        "reversible",
        "调整后有恢复原状的可能",
      ],
      ["连续", "lián xù", "liên tục", "continuity", "过程不中断或少中断"],
      [
        "样段",
        "yàng duàn",
        "đoạn mẫu thử",
        "prototype section",
        "用于小范围观察的一段",
      ],
      ["临时", "lín shí", "tạm thời", "temporary", "限于一段较短时间"],
      ["收益", "shōu yì", "lợi ích nhận", "benefit", "安排带来的有利结果"],
      ["代价", "dài jià", "giá phải chịu", "cost", "为某安排承担的不利或资源"],
      [
        "许可证",
        "xǔ kě zhèng",
        "giấy phép, cớ cho phép",
        "licence",
        "在比喻中指允许其他行为的依据",
      ],
      ["参与", "cān yù", "tham gia", "participate", "进入讨论或决定过程"],
      ["复核", "fù hé", "xem lại", "review", "依据资料重新检查决定"],
      [
        "文化保存",
        "wén huà bǎo cún",
        "gìn giữ văn hóa",
        "cultural preservation",
        "维护有意义形式与实践的活动",
      ],
      ["取舍", "qǔ shě", "đánh đổi", "trade-off", "在相互影响目标间作选择"],
    ],
    questions: [
      c(
        "甲主要保护什么形式？",
        [
          "木门面连续旧外观",
          "所有买卖关系已保证",
          "新楼楼梯已改善",
          "全部参与者需求已调查",
        ],
        0,
        "目标之一不是全部效果证实。",
      ),
      c(
        "轮椅使用者提出什么？",
        [
          "旧入口高台阶需改善",
          "反对一切文化存在",
          "所有旧门面必须消失",
          "新楼一定无任何障碍",
        ],
        0,
        "具体接近意见不能被改成价值敌对。",
      ),
      {
        ...c(
          "听课文，乙访谈有多少人？",
          ["六人", "全体居民", "五十商户已随机", "没有任何人"],
          0,
          "自愿六人仍有未受访群体。",
        ),
        skill: "listening",
      },
      c(
        "资料尚缺哪项？",
        [
          "改造费用与产权安排",
          "项目要搬摊位的建议",
          "有人偏好遮雨",
          "居民想保留日常买卖",
        ],
        0,
        "缺项影响可行与分担，不能装已解决。",
      ),
      c(
        "小范围试段前应怎样？",
        [
          "确认影响范围时间停止修订条件",
          "先搬所有人再问",
          "叫可逆就不用查影响",
          "把六人当全体同意",
        ],
        0,
        "试行也须明确条件与参与，不是免责任。",
      ),
      c(
        "最完整评议是什么？",
        [
          "同时公开价值取舍未知与谁承担",
          "原样越多永远越好",
          "只要不便就全部拆",
          "文化一词可取消其他需要",
        ],
        0,
        "不同价值进入可复核判断，而非互相抹去。",
      ),
      t(
        "补全某调整有恢复原状可能的性质：可___。只写汉字。",
        "逆",
        "这种性质也不自动说明没有影响或代价。",
      ),
    ],
    sound: [
      "保留外观未必保留日常关系，仍要看使用。",
      "bǎo liú wài guān wèi bì bǎo liú rì cháng guān xi réng yào kàn shǐ yòng",
      [
        "Đối chiếu 外观 và 日常关系, nhấn 未必. 关系 guānxi có 系 nhẹ ở từ này, hướng dẫn giữ đúng cụm.",
        "Contrast appearance and everyday relationships, stressing 未必. 关系 is guānxi here, with neutral 系; preserve the word group.",
        "外观与日常关系对比，突出未必；关系读guānxi，系在本词轻声，按意群说明仍需实际使用。",
      ],
    ],
    extraSound: [
      "可逆不代表没有代价，取舍需要公开依据。",
      "kě nì bù dài biǎo méi yǒu dài jià qǔ shě xū yào gōng kāi yī jù",
      [
        "Ngắt giữa giới hạn và yêu cầu, nhấn 代价、依据. 取舍 qǔshě có q bật hơi và sh, thanh ba theo cụm tự nhiên.",
        "Separate the limit from the requirement, stressing 代价 and 依据. 取舍 qǔshě has aspirated q and sh, with third tones phrased naturally.",
        "限制与要求分组，突出代价、依据；取舍qǔshě的q送气接sh，三声连读按意群自然处理。",
      ],
    ],
    write: ["sentence", ["可逆不等于没有影响。", "取舍须说明谁承担代价。"]],
    extraWriting: [
      [
        "Đánh giá đề án theo nhiều giá trị, mẫu nguồn và điều kiện thử.",
        "Evaluate the proposal through competing values, source scope and trial conditions.",
        "按竞争价值、来源范围和试行条件评估方案。",
      ],
      "甲保存木门面并移摊位，可留视觉形式，却不保证生活关系。乙六人有搬货、遮雨、入口台阶、熟悉招牌和买卖等不同关注，不能代表全体，也不能把通行要求说成不爱文化。还缺成本产权与设计资料，不应先断外观与通达必不共存。可询可逆入口和分阶段搬移，但名称不证明无影响，不能让同群体永久承担临时负担。若做样段，应先与受影响者确认范围时间停止修订条件，记录使用并公开谁负责。支持保护也需生活使用者参与，不替共同记忆统一定义；改善通行同样不要求拆光旧样。取舍要有依据、未知和分担，可被复核，而非选一个价值压掉其余。",
    ],
    speak: [
      [
        "Trình bày đánh giá cân bằng và câu cần trả trước di chuyển người dùng.",
        "Present a balanced review and questions to answer before moving users.",
        "作平衡评议并提出搬移使用者前应答的问题。",
      ],
      "我会分物质样式、生活用途、通行、经营连续和费用责任。保门面有视觉价值，不保证留住买卖关系；新楼遮雨有利，楼梯搬货和入口仍待查。乙只六名自愿者，不能替所有人同意，也不能把轮椅意见当反文化。需问成本产权、设计能否兼顾和谁承担过渡代价。可逆入口、阶段搬移是提案，尚非工程结果；做样段也应先定范围时间、停止修订与参与办法，不能先搬全体再问。保存和改善不必先判互斥，取舍有时必要但应公开依据，不暗让同群体一直付出，也不替所有人定义共同记忆。居民要熟悉招牌和日常买卖，这提示需问生活是否仍在，而不只看连续外观；还有未受访者应另听取。",
    ],
    review: [
      "Nhớ năm giá trị, một giới hạn mẫu và hai điều kiện trước thử.",
      "Recall competing values, a sample limit and conditions before a trial.",
      "回想竞争价值、样本限制和试做前条件。",
    ],
  },
  {
    title: [
      "Dịch lời kể ngắn và giữ mức chưa chắc",
      "Translating a narrative while preserving uncertainty",
      "翻译短叙述并保留说话人的不确定性",
    ],
    primarySkill: "listening",
    text: "以下为虚构双语故事工作坊材料。来源甲是一段口述：我到院门口时，好像已经有人把灯打开了。那会儿天还没完全黑，我只看见窗上亮了一小块。小周也许在里面，因为走廊放着他常带的蓝伞；不过伞也可能是别人借来的。我似乎听见有人说等一下，但车经过得很响，没听清是谁。我在门口站了几分钟，后来把信放进门边盒子，没有进去。说起那晚，我仍不确定灯是不是在我到之前就开着，还是我走近时才亮。来源乙是给外国读者的初译说明：我到达时，小周早已开灯在屋里等我，并亲口叫我等一下；我等几分钟后把信交给他。译者为使故事顺畅，删掉了好像、也许、可能、似乎和最后的犹疑，还把放进盒子改成当面交付。安认为这不只是风格更利落，而是改变了人物在场、说话者身份和信件接收三个事实层次。\n\n小林请她先做证据表。说话人直接观察的是窗上亮块、蓝伞、门口停留和把信放盒；推断的是灯已开、小周可能在、声音可能说等一下；明确未知的是灯亮时间和声音归属。常用蓝伞为推断提供线索，但不能排除借伞，来源甲自己已提出这个替代解释。翻译若只在开头加也许，然后后面所有句子都写成小周确定在场，也没有真正保留每处不确定范围。把没进去留在一处却写把信交给他，则让译文内部还出现行动冲突。安尝试用较自然的目标语分配这些限定，不必每个词一对一重复，却必须让读者知道哪些是看到的、哪些只是当时猜测，最后仍有何处不清。保留犹疑不等于让所有句子都变成完全不知道，窗上光和盒子动作仍可明确叙述。\n\n工作坊后来找到一张次日早晨的盒子照片，里面有信，但照片没有当晚小周的在场记录，也不能确认谁先看到信。译者想用这张图补写小周已经读过，安再次指出，补充来源有自己的时间与范围，不能填上故事未给的接收结果。两人把修订说明分成原叙述内容、初译增加的确定性与新照片能支持的部分，并请讲述者核对是否准确保留当时视野，而不是逼他在几年后的回忆里选出一个自己原本就不知道的答案。小林总结，叙事翻译应让语气流畅但认识边界仍可见，不能把缺少资料当需要修补的写作缺陷。读者可能更喜欢一个明确结局，但译者的责任不是替未见的相遇补场，也不是把所有含混都浪漫化；它是准确传达一个人知道多少、怎样猜测和何处仍停下来。",
    vi: "Đây là bài xưởng truyện song ngữ hư cấu. A là kể miệng: tới cổng sân hình như ai đã bật đèn. Trời chưa tối hẳn, chỉ thấy một mảng sáng trên cửa sổ. Có lẽ Tiểu Châu trong vì hành lang có ô xanh hay mang, nhưng có thể người khác mượn. Dường nghe ai nói chờ chút, xe ngang ồn, không rõ ai. Đứng vài phút, đặt thư hộp cạnh cửa, không vào. Nhớ đêm ấy vẫn không chắc đèn sáng trước hay lúc tới gần. B, bản đầu cho độc giả ngoại ngữ, lại nói tới thì Châu đã bật đèn đợi, chính miệng bảo chờ; vài phút sau trao thư tận tay. Dịch giả muốn trơn bỏ mọi hình như/có lẽ/có thể/dường, bỏ nghi cuối, đổi hộp thành giao người. An nói không chỉ gọn phong cách mà đổi sự có mặt, người nói, người nhận thư ở ba tầng sự kiện.\n\nLâm nhờ lập bảng: trực thấy mảng sáng, ô, đứng cổng, đặt hộp; suy đèn đã bật, Châu có thể ở, tiếng có lẽ chờ; không rõ giờ đèn và ai nói. Ô hay dùng có manh mối nhưng không loại mượn, A đã tự nêu giải thích khác. Dịch chỉ đặt có lẽ đầu rồi câu sau chắc Châu có không giữ hết phạm vi chưa chắc từng nơi. Giữ không vào nhưng viết giao anh còn xung đột hành động. An thử phân bố hạn định tự nhiên trong ngôn ngữ đích, không bắt một từ đổi một, nhưng người đọc phải phân thấy/suy và chỗ chưa rõ cuối. Giữ lưỡng lự không làm mọi câu thành chẳng biết gì: ánh cửa sổ, hành động hộp vẫn kể rõ.\n\nSau tìm ảnh hộp sáng hôm sau có thư, không ghi Châu có đêm ấy hay ai xem đầu. Người dịch muốn thêm đã đọc, An nhắc nguồn mới cũng có giờ/phạm vi, không tự lấp kết quả nhận. Sửa chú giải thành nội dung gốc, mức chắc bản đầu thêm, phần ảnh mới hỗ trợ, nhờ người kể xác nhận giữ đúng tầm biết lúc đó, không ép sau nhiều năm chọn đáp án vốn chẳng biết. Dịch truyện có thể trôi nhưng ranh giới hiểu còn thấy; thiếu dữ liệu không là lỗi sáng tác cần tự vá. Độc giả thích kết rõ không cho phép bịa cuộc gặp chưa thấy, cũng không tô mọi mơ hồ thành thơ, mà truyền người biết bao nhiêu, suy thế nào, dừng đâu. Muốn kể gọn cần chỉnh nhịp và cách nối thay vì thay điều chưa biết bằng khẳng định; ảnh ngày sau chỉ là nguồn bổ sung đúng phần chụp, không lời giải cuối cho những việc khác trong đêm.",
    en: "These are fictional bilingual story-workshop sources. A's oral account says that on reaching the courtyard gate, someone seemed already to have switched on a light. It was not fully dark; only a bright patch on a window was visible. Zhou might be inside because his usual blue umbrella stood in the corridor, although someone could have borrowed it. The speaker seemed to hear 'wait', but passing traffic obscured whose voice it was. After a few minutes outside, the letter went into a box by the door, without entry. Even in recollection, the speaker cannot decide whether the light preceded arrival or came on while approaching. B's first translation says Zhou had already lit the room to wait, personally asked for a pause and received the letter by hand. To make the story read more smoothly, the translator removes seemed, might and could, drops the final hesitation about the light, and changes the box action into a personal handover. An identifies changed presence, speaker identity and receipt, not just brisker style.\n\nLin separates direct observations—light, umbrella, waiting and placing the letter—from inferences and acknowledged unknowns. The familiar umbrella is a clue, not exclusion of borrowing. One initial 'perhaps' does not preserve later claims made certain; retaining no entry while adding handover creates an action conflict. Natural target wording need not mechanically repeat every hedge, but must retain which claim is inferred and where doubt remains. This does not turn visible light or the box action into total ignorance.\n\nA next-morning photograph shows a letter in the box without establishing Zhou's earlier presence or who first saw it. It cannot justify adding that Zhou had read it. The revision distinguishes original content, certainty invented by B and the later photo's narrow support, inviting the narrator to check the earlier field of knowledge rather than forcing a retrospective answer never known. Fluent narrative translation preserves epistemic boundaries. Missing evidence is not a writing defect to repair, and a desired clear ending authorizes neither an invented encounter nor romanticizing all ambiguity. It conveys what was known, how it was inferred and where the speaker stopped.",
    objectives: [
      [
        "Giữ phạm vi từng từ chưa chắc và tách quan sát, suy luận, chưa biết.",
        "Preserve the scope of each hedge and separate observation, inference and unknowns.",
        "保留各限定范围，区分观察、推断与未知。",
      ],
      [
        "Chuyển lời tự nhiên mà không thêm người nhận hay kết quả từ nguồn muộn.",
        "Translate naturally without adding a recipient or outcome from later evidence.",
        "自然转述，不从后期资料补出接收者和结果。",
      ],
    ],
    points: [
      p(
        [
          "Mức biết nằm từng mệnh đề",
          "Knowledge scope belongs to each claim",
          "认识范围落在每项判断",
        ],
        [
          "Một 也许 đầu chưa phủ mọi khẳng định sau. Ai ở, ai nói, ai nhận cần bằng chứng riêng; gọn câu không đổi 放盒 thành 面交.",
          "One initial 也许 does not hedge every later assertion. Presence, speech and receipt need separate support; brevity does not turn a box into handover.",
          "开头一个也许不限定后面所有肯定。谁在、谁说、谁收各需依据，简洁不把放盒改为面交。",
        ],
        [
          [
            "保留一次也许不足以保留所有边界。",
            "bǎo liú yī cì yě xǔ bù zú yǐ bǎo liú suǒ yǒu biān jiè",
            "giữ một có lẽ không đủ mọi ranh giới",
            "One perhaps is insufficient to preserve every boundary",
          ],
          [
            "直接观察与猜测应有不同表达。",
            "zhí jiē guān chá yǔ cāi cè yīng yǒu bù tóng biǎo dá",
            "thấy trực và đoán cần diễn đạt khác",
            "Direct observation and guesses need distinct wording",
          ],
        ],
      ),
      p(
        [
          "Không chắc không phải tất cả không biết",
          "Uncertainty is not total ignorance",
          "不确定不是一切不知",
        ],
        [
          "Mảng sáng và đặt hộp vẫn rõ, đèn từ khi nào chưa rõ. Ảnh ngày sau không lấp nhận/đọc đêm trước; giữ người kể được nói chưa biết mà không ép kết rõ.",
          "The light patch and box action remain clear while timing is not. A later photo does not establish earlier receipt or reading; leave the narrator room not to know.",
          "光块与放盒仍明确，开灯时间不明。次日照片不补前夜接收或阅读，允许叙述者保留不知道。",
        ],
        [
          [
            "照片能补所见，不自动补未见的相遇。",
            "zhào piàn néng bǔ suǒ jiàn bù zì dòng bǔ wèi jiàn de xiāng yù",
            "ảnh bổ điều thấy, không tự bổ cuộc gặp chưa thấy",
            "A photo supplies what it shows, not an unseen meeting",
          ],
          [
            "流畅不能靠增加确定性来换取。",
            "liú chàng bù néng kào zēng jiā què dìng xìng lái huàn qǔ",
            "không đổi độ chắc thêm lấy câu trơn",
            "Fluency cannot be bought with invented certainty",
          ],
        ],
      ),
    ],
    vocabulary: [
      ["口述", "kǒu shù", "kể miệng", "oral account", "说话人用口头讲述"],
      ["犹疑", "yóu yí", "chưa quyết được", "hesitation", "对情况仍不能确定"],
      ["利落", "lì luo", "gọn gàng dứt khoát", "brisk", "表达简洁而不拖沓"],
      ["归属", "guī shǔ", "thuộc về ai", "attribution", "确认声音等来自何人"],
      ["线索", "xiàn suǒ", "manh mối", "clue", "支持可能解释但未必决定的信息"],
      [
        "替代解释",
        "tì dài jiě shì",
        "giải thích thay",
        "alternative explanation",
        "对同一观察的另一可能",
      ],
      [
        "限定",
        "xiàn dìng",
        "đánh giới hạn",
        "qualification",
        "把判断限于某范围程度",
      ],
      [
        "视野",
        "shì yě",
        "phạm vi thấy biết",
        "field of knowledge",
        "当时能观察了解的范围",
      ],
      ["接收", "jiē shōu", "tiếp nhận", "receipt", "实际收到某物"],
      ["追溯", "zhuī sù", "nhìn ngược nguồn", "trace back", "回到先前记录确认"],
      [
        "认识边界",
        "rèn shi biān jiè",
        "ranh giới hiểu biết",
        "epistemic limit",
        "知道与未知的范围",
      ],
      ["缺陷", "quē xiàn", "khiếm khuyết", "defect", "需要修正的不足"],
      [
        "补场",
        "bǔ chǎng",
        "bịa thêm cảnh",
        "insert a scene",
        "把原文未给场景补入叙述",
      ],
      ["含混", "hán hùn", "mơ hồ", "ambiguity", "无法明确确定的部分"],
      ["逐字", "zhú zì", "từng chữ", "word for word", "按每个原词对应处理"],
      [
        "确定性",
        "què dìng xìng",
        "mức chắc chắn",
        "certainty",
        "判断被表达为确定的程度",
      ],
    ],
    questions: [
      c(
        "甲直接看到什么？",
        ["窗上光块与蓝伞", "小周亲手开灯", "小周亲口叫他", "信已被小周读完"],
        0,
        "人的身份和行动仍是推测或未知。",
      ),
      c(
        "蓝伞的替代解释是什么？",
        ["别人可能借来", "必然证明小周在", "从未出现任何伞", "照片已说明全部"],
        0,
        "原叙述自己保留另一可能。",
      ),
      {
        ...c(
          "听课文，信最后怎样放置？",
          [
            "放门边盒里且没进去",
            "当面交小周",
            "烧掉后没有留下",
            "交给交通司机",
          ],
          0,
          "动作不能为顺畅改成面交。",
        ),
        skill: "listening",
      },
      c(
        "开头保留也许就够吗？",
        [
          "不够，要保每处限定范围",
          "够，后面都可肯定",
          "所有句子都须改未知",
          "不需看原文最后怀疑",
        ],
        0,
        "局部限定不自动覆盖后续身份和接收。",
      ),
      c(
        "次日照片支持到哪里？",
        [
          "照片当时盒内有信",
          "昨晚小周必然读过",
          "声音确定来自小周",
          "灯一定在到前已开",
        ],
        0,
        "补充来源也有限时间范围。",
      ),
      c(
        "最忠实又自然的翻译应怎样？",
        [
          "自然分配限定并保留已知未知",
          "删疑问制造明确结尾",
          "把所有观察都抹掉",
          "逼讲述者认一个从不知答案",
        ],
        0,
        "流畅与认识边界要共同保持。",
      ),
      t(
        "补全判断被表达为已经确认程度的术语：确定___。答案限一个汉字。",
        "性",
        "初译把这种程度扩大了，须按原叙述修正。",
      ),
    ],
    sound: [
      "流畅不能靠删掉不确定性来换取。",
      "liú chàng bù néng kào shān diào bù què dìng xìng lái huàn qǔ",
      [
        "Nhấn 不能 và 不确定性, giữ hai lần 不 khác vai trò. 换取 huànqǔ có q bật hơi, n cuối 换.",
        "Stress 不能 and 不确定性 and retain both negatives with different roles. 换取 huànqǔ has aspirated q and final n in 换.",
        "突出不能、不确定性，两个不作用不同都保留；换取huànqǔ的q送气，换保留n韵尾，按意群读清。",
      ],
    ],
    extraSound: [
      "看见光块不等于知道谁在里面。",
      "kàn jiàn guāng kuài bù děng yú zhī dào shéi zài lǐ miàn",
      [
        "Đối chiếu 看见 với 知道, nhấn 不等于. 谁 có thể đọc shéi như mẫu này; đừng biến ánh sáng thành người đã xác nhận.",
        "Contrast seeing with knowing and stress 不等于. 谁 is shéi in this model; the light must not become a confirmed person's presence.",
        "看见与知道对比，突出不等于；谁本范例读shéi，不把光块线索读成已确定谁在场。",
      ],
    ],
    write: [
      "sentence",
      ["看见光块不等于知道谁在。", "放进盒子不能改成当面交付。"],
    ],
    extraWriting: [
      [
        "Sửa bản dịch bằng bảng biết/suy/chưa biết và giới hạn ảnh sau.",
        "Repair the translation using known, inferred and unknown information and the later photo's limit.",
        "按已知推测未知及后照范围修正译文。",
      ],
      "甲直接见光块蓝伞、在门口停留并把信放盒，没有进去。灯先亮、小周在、声音说等一下都带猜测，且保留借伞与交通噪声。乙删好像也许等并补小周亲口和面交，改变在场、说话身份、接收三个层次。不能只开头一个也许就把后句全肯定，也不能把所有明确动作改成无知。自然译法可调整词序但保每处范围，最后开灯时间仍未知。次日照片只示盒中信，不证小周已读或当晚相遇。应分原文、初译新增、补证支持，核对当时视野而不强逼讲述者补不知道答案。流畅不该用增加确定性换取，缺资料不是译者可擅修的情节洞。尤其声音归属、人在何处与物品接收须各自有据，不能一条线索同时证明三者。",
    ],
    speak: [
      [
        "Giải thích ba tầng bị bản dịch thay và cách sửa không ép kết rõ.",
        "Explain the three altered layers and a repair without forcing a clear ending.",
        "说明译文改变的三层及不强造结尾的修正。",
      ],
      "乙把光与伞线索变小周在场，把模糊声音变亲口叫等，把放盒变面交，所以不只风格变短，而是增加事实确定性。甲直接看见光块和伞，明确没进去，仍怀疑灯何时亮、谁说话，借伞也是自己提的可能。翻译要每处保范围，不能一个也许罩后面全肯定，也不把可见动作都写成完全未知。照片次晨有信只支持那时盒中内容，不证谁先收或读。可请讲述者核对是否保留当时视野，不能逼他回忆一个本就不知的答案。自然表达仍能保不确定边界，读者想要结局也不允许译者补未见的相遇或把含混全浪漫化。每种事实层次需相应来源，不能因蓝伞熟悉就替一个人确定他说过、等过并收到了信。",
    ],
    review: [
      "Nhớ ba mức đã biết, ba việc bản dịch thêm và giới hạn nguồn ảnh.",
      "Recall knowledge levels, invented certainty and the photograph's limited support.",
      "回想认识层次、初译新增确定及照片支持边界。",
    ],
  },
  {
    title: [
      "Trả lời câu hỏi áp đặt bằng cách làm rõ tiền đề",
      "Clarifying a loaded question's premise",
      "澄清预设来回应带倾向的问题",
    ],
    text: "以下来源是虚构课程座谈材料。来源甲为提问：你们既然已经放弃弱基础学生，为什么还要把新安排说成公平？提问者随后解释，原来每天晚上都有一次全体实时答疑，现在改成每周两场小组答疑，其余时间可提交问题等待反馈。他认为场次少，就一定等于所有弱基础学生被放弃。来源乙为课程记录：新安排试行两周，答疑入口仍对全部学员开放，学习者可选择两种时段并提交异步问题；但目前只记录了总问题数，没有按基础、作息、设备或等待时长分别统计。教师减少重复讲解是目标之一，尚未报告弱基础群体实际获得多少帮助，也没有公布所有异步回复都完成的证据。安被要求现场回应，第一反应是说我们从来不放弃任何人。小林提醒，这样虽然表达立场，却还没有处理群体经历是否被观察到的问题。\n\n安改为先拆开提问。已经放弃是尚需证据的前提，为什么仍说公平建立在这个前提上；直接回答因为某某，可能让听者误以为自己接受了前提。她说，我不接受目前资料已证明放弃这一表述，但同意需要检验减少实时场次是否让某些学习者更难获得支持。她没有把质疑者一概说成恶意，也没有反过来声称入口仍开放就证明每个人都得到了相同帮助。形式入口与实际可达性、等待、回应质量不同，来源乙的总数无法回答这些分布问题。安提出补看基础较弱者在不同时间设备下的问题接收、完成与等待，并收集无法参加的人怎样使用替代途径；记录缺失应明确说明，不能把未回复算成已解决。\n\n提问者又问，那你是不是承认公平只是口号。安指出，这又把证据不足改成必然虚假：目前不能证明充分公平，不等于已证明所有安排完全不公平。可先说明公平目标怎样落实为可检查标准，再看实际结果。她建议在一周后公布按群体汇总且不暴露个人信息的支持数据，若发现某类学员持续失去帮助，就调整时段、分配与反馈资源，并说明可用人力和责任者。这个建议不是保证新安排一定成功，也不是无限推迟回应的借口；它需要明确复核时间和届时缺资料怎样处理。小林最后总结，回应带倾向问题并非只用巧妙措辞躲开不便，而是区分预设、合理关切、已有证据与行动责任。否定未经证明的前提可以同时认真接受需要调查的风险，使讨论不必困在全盘认罪或全盘否认的两个选项里。",
    vi: "Các nguồn là tọa đàm khóa học hư cấu. A hỏi đã bỏ người nền yếu rồi sao vẫn gọi lịch mới công bằng? Người hỏi giải thích trước tối nào cũng đáp trực tiếp chung, giờ tuần hai buổi nhóm, còn gửi vấn đề đợi phản hồi. Họ coi ít buổi tất yếu mọi người yếu bị bỏ. B ghi thử hai tuần, cửa hỏi vẫn mở toàn bộ, được chọn hai giờ/gửi không đồng thời; mới ghi tổng câu, chưa chia theo nền, lịch sống, thiết bị, chờ. Giảm giảng lặp là mục tiêu, chưa báo nhóm yếu thực nhận mấy hỗ trợ, chưa chứng mọi phản hồi đã xong. An được đáp tại chỗ, ban đầu muốn nói chẳng bao giờ bỏ ai. Lâm nhắc đó là lập trường, chưa xử lý đã quan sát trải nghiệm nhóm chưa.\n\nAn tách câu: đã bỏ là tiền đề cần chứng, sao vẫn công bằng dựa nó; đáp thẳng vì có thể nghe như đã nhận tiền đề. Bạn nói không nhận mô tả dữ liệu hiện đã chứng bỏ, nhưng đồng ý phải kiểm giảm trực tiếp có làm vài người khó được giúp hơn. Không gán mọi chất vấn ác ý, cũng không đảo thành cửa mở chứng mọi người giúp giống. Cửa hình thức khác tiếp cận, chờ, chất lượng thực; tổng số không trả phân bố. Đề nghị xem người nền yếu theo giờ/máy: câu được nhận, hoàn thành, thời chờ, hỏi người không dự dùng thay thế sao; thiếu ghi thì nói rõ, không tính chưa trả là đã giải.\n\nNgười hỏi tiếp vậy công bằng chỉ khẩu hiệu? An nhắc lại đổi chưa đủ chứng thành chắc sai: chưa chứng đủ công bằng không đồng nghĩa chứng mọi sắp hoàn toàn bất công. Nêu mục tiêu chuyển thành chuẩn kiểm rồi xem kết. Đề nghị sau một tuần công bố dữ liệu hỗ trợ tổng theo nhóm không lộ cá nhân, thấy nhóm liên tục hụt giúp thì đổi giờ, phân bổ, nguồn phản hồi, nêu nhân lực/người chịu. Không phải bảo đảm lịch sẽ thành công, không cớ trì hoãn vô hạn; phải giờ kiểm rõ và khi đó thiếu xử lý sao. Lâm kết trả câu có xu hướng không chỉ dùng mẹo né bất tiện mà tách tiền đề, lo hợp lý, chứng cứ, trách nhiệm hành động. Bác tiền đề chưa chứng có thể cùng nhận rủi ro phải điều tra, không mắc hai chọn nhận tội toàn bộ hoặc phủ hết. Khi buổi sau còn thiếu dữ liệu, trách nhiệm báo thiếu và quyết định giới hạn vẫn phải giữ, không lấy việc hẹn kiểm làm bảo đảm đã giải quyết ngay. Cách trả lời đúng còn cần người nghe biết phần nào thực được kiểm, phần nào mới là đề xuất và ai sẽ theo đến kết quả.",
    en: "Both sources are fictional course-forum materials. Source A asks why the course still calls a new arrangement fair after already abandoning beginners. Daily whole-class live help has become two weekly small-group sessions, with submitted questions answered later. Fewer sessions are treated as necessarily abandoning every weaker learner. Source B records a two-week pilot: all learners retain access, two time choices and asynchronous questions. Only total questions are counted, not foundation level, schedules, devices or waiting. Less repetitive teaching is one aim, but actual support for beginners and completion of every reply are unreported. An initially wants to answer that nobody is ever abandoned. Lin notes that a value statement does not establish whose experiences were observed.\n\nAn separates the loaded premise from the question built on it. Directly answering 'because' may appear to accept proven abandonment. Instead, An rejects that as established while accepting the need to examine whether fewer live sessions impede some learners. The questioner is not dismissed as malicious, nor does an open entry prove equal help. Formal access differs from practical availability, waiting and response quality; totals cannot answer distribution. Proposed checks cover weaker learners' question receipt, completion and waiting under different schedules and devices, including those unable to attend. Missing records stay missing rather than unanswered becoming solved.\n\nThe next challenge asks whether fairness is therefore only a slogan. An rejects replacing insufficient evidence with guaranteed falsity: not proving adequate fairness is not proving universal unfairness. Translate the aim into explicit checks and examine outcomes. In one week, publish group-level support summaries without exposing individuals, and adjust times, allocation and feedback resources if a group consistently loses help. Name staff capacity and owners. This proposal guarantees neither success nor an unlimited delay; it needs a review date and handling of continued missing data. Responding to a loaded question is not clever evasion but separating assumptions, legitimate concern, evidence and action responsibility. Rejecting an unproved premise can coexist with investigating the risk, beyond total confession or denial. The later review still owes an account of missing information and bounded decisions; scheduling a check is not an immediate resolution.",
    objectives: [
      [
        "Nhận ra tiền đề bị coi đã đúng trước khi trả phần vì sao.",
        "Identify a premise treated as established before answering why.",
        "回答为什么前识别被当成已成立的前提。",
      ],
      [
        "Bác tiền đề thiếu chứng mà vẫn nhận lo hợp lý và trách nhiệm kiểm lại.",
        "Reject an unsupported premise while accepting a legitimate concern and review responsibility.",
        "拒绝无据前提，同时接受合理关切和复核责任。",
      ],
    ],
    points: [
      p(
        [
          "Tách câu hỏi và điều đã giả định",
          "Separate the question from its assumption",
          "问题与预设分开",
        ],
        [
          "既然 đã đặt bỏ rơi như sự thật, phần hỏi tại sao dựa trên đó. Cần nói điều nào chưa chứng và nhận kiểm khó hỗ trợ, không đáp vì hay gán chất vấn là phá.",
          "既然 treats abandonment as given, making why depend on it. State what is unproved and accept the support-risk check rather than answer because or label the questioner disruptive.",
          "既然把放弃当已知，为什么依此而问。说明未证部分并接受支持风险核查，不直接答因为或贴恶意标签。",
        ],
        [
          [
            "我不接受这个前提已被资料证明。",
            "wǒ bù jiē shòu zhè gè qián tí yǐ bèi zī liào zhèng míng",
            "tôi không nhận tiền đề đã được dữ liệu chứng",
            "I do not accept that the premise has been established",
          ],
          [
            "但可以认真检查背后的关切。",
            "dàn kě yǐ rèn zhēn jiǎn chá bèi hòu de guān qiè",
            "nhưng có thể kiểm nghiêm túc lo phía sau",
            "But the underlying concern can be examined seriously",
          ],
        ],
      ),
      p(
        [
          "Không chứng một phía chưa chứng phía ngược",
          "Unproved on one side is not proof of the opposite",
          "一面未证不是反面已证",
        ],
        [
          "入口 mở chưa đủ công bằng thực, thiếu dữ liệu chưa đủ chắc bất công toàn bộ. Nêu chuẩn phân bố hỗ trợ, ngày kiểm và người làm; nếu không, lời khéo không thay hành động.",
          "Open access does not establish actual fairness, while missing data does not establish universal unfairness. Name checks, date and ownership or eloquence substitutes for action.",
          "入口开放不充分证明实际公平，缺数据不充分证明全盘不公。列分布标准、日期和负责人，否则好话替代行动。",
        ],
        [
          [
            "未证明充分公平不等于证明全盘不公。",
            "wèi zhèng míng chōng fèn gōng píng bù děng yú zhèng míng quán pán bù gōng",
            "chưa chứng đủ công bằng không nghĩa chứng toàn bất công",
            "Not establishing adequate fairness is not establishing total unfairness",
          ],
          [
            "复核要有日期、责任与缺失处理。",
            "fù hé yào yǒu rì qī zé rèn yǔ quē shī chǔ lǐ",
            "kiểm lại cần ngày, trách nhiệm và xử lý thiếu",
            "Review needs a date, ownership and handling of missing data",
          ],
        ],
      ),
    ],
    vocabulary: [
      [
        "预设",
        "yù shè",
        "tiền giả định",
        "presupposition",
        "提问前被当成成立的内容",
      ],
      [
        "倾向",
        "qīng xiàng",
        "xu hướng thiên lệch",
        "loaded framing",
        "表达预先朝某结论引导",
      ],
      [
        "异步",
        "yì bù",
        "không đồng thời",
        "asynchronous",
        "不要求双方同时在线",
      ],
      [
        "可达性",
        "kě dá xìng",
        "khả năng tiếp cận thực",
        "practical accessibility",
        "在实际条件下能否获得支持",
      ],
      ["分布", "fēn bù", "phân bố", "distribution", "总量落在不同群体的情况"],
      [
        "关切",
        "guān qiè",
        "mối lo chính đáng",
        "concern",
        "值得认真处理的问题",
      ],
      ["全盘", "quán pán", "toàn bộ", "wholesale", "对全部安排作总体判断"],
      ["虚假", "xū jiǎ", "sai giả", "false", "判断不符合事实"],
      ["汇总", "huì zǒng", "tổng hợp", "aggregate", "按群体整合记录"],
      ["暴露", "bào lù", "làm lộ", "expose", "让不应公开的个人信息可见"],
      ["分配", "fēn pèi", "phân bổ", "allocate", "安排有限资源给不同需要"],
      ["无限", "wú xiàn", "vô hạn", "indefinite", "没有明确终点的"],
      ["拖延", "tuō yán", "trì hoãn", "delay", "把应处理事项往后推"],
      [
        "认罪",
        "rèn zuì",
        "nhận tội, nhận lỗi toàn",
        "confess",
        "在本例比喻中接受全部指控",
      ],
      ["否认", "fǒu rèn", "phủ nhận", "deny", "不接受某项判断成立"],
      [
        "回应",
        "huí yìng",
        "trả lời có trách nhiệm",
        "respond",
        "针对关切作实质答复",
      ],
    ],
    questions: [
      c(
        "甲的问题预设了什么？",
        [
          "课程已经放弃弱基础者",
          "还需调查是否有风险",
          "仅总数不足判断",
          "入口仍开放但结果待查",
        ],
        0,
        "既然把指控当已证，需要先拆开。",
      ),
      c(
        "乙资料的主要局限是什么？",
        [
          "只有总量没有群体时长等分布",
          "完整记录全部人的帮助",
          "已经证明每人相同",
          "没有任何新安排",
        ],
        0,
        "总数不支持实际公平的强结论。",
      ),
      {
        ...c(
          "听课文，新实时答疑每周几场？",
          ["两场", "原来每天仍没变化", "无限场", "零场且无其他入口"],
          0,
          "事实变化也需保留，不能全盘口号化。",
        ),
        skill: "listening",
      },
      c(
        "如何既不接受预设又处理问题？",
        [
          "说明未证并检验减少场次风险",
          "直接因为回答已放弃",
          "骂所有提问者恶意",
          "只说从来不会就结束",
        ],
        0,
        "拆预设不等于忽略关切。",
      ),
      c(
        "缺充分公平证明意味着什么？",
        [
          "不自动证明所有安排完全不公",
          "必然已证一切虚假",
          "完全不需再查",
          "未回复自动算解决",
        ],
        0,
        "不把证据不足转成反面必然。",
      ),
      c(
        "哪项是有责任的后续？",
        [
          "一周群体汇总并指明调整和责任",
          "永远只说以后再看",
          "暴露私人细节强证公平",
          "把总数当所有人经验",
        ],
        0,
        "时间、隐私、标准、人手与缺失处理都需具体。",
      ),
      t(
        "补全提问之前已被当作成立的假定名称：预___。只写汉字。",
        "设",
        "可以不接受它已证，同时接受问题背后的合理担忧。",
      ),
    ],
    sound: [
      "拒绝未经证明的前提，不等于拒绝合理关切。",
      "jù jué wèi jīng zhèng míng de qián tí bù děng yú jù jué hé lǐ guān qiè",
      [
        "Đối chiếu 前提 và 关切, nhấn 不等于. 关切 guānqiè có q bật hơi ở 切, khác jiè.",
        "Contrast 前提 with 关切 and stress 不等于. 切 in 关切 guānqiè has aspirated q, not j.",
        "前提与关切对比，突出不等于；关切guānqiè的q送气，别读jiè，区分质疑证据与拒绝风险。",
      ],
    ],
    extraSound: [
      "入口开放不自动证明每个人得到相同帮助。",
      "rù kǒu kāi fàng bù zì dòng zhèng míng měi gè rén dé dào xiāng tóng bāng zhù",
      [
        "Ngắt trước 不自动, đọc rõ 每个人. 得到 dédào có 得 đọc dé; giữ nghĩa đạt hỗ trợ thực, không chỉ cửa mở.",
        "Pause before 不自动 and articulate 每个人. 得到 is dédào, with 得 pronounced dé, referring to actual help rather than an open entry.",
        "不自动前停顿，每个人读清；得到dédào的得读dé，指实际获得而不只是有入口，范围完整。",
      ],
    ],
    write: [
      "sentence",
      ["拒绝预设不等于拒绝合理关切。", "总量不能代替群体支持分布。"],
    ],
    extraWriting: [
      [
        "Trả lời tiền đề áp đặt, giữ lo hợp lý và đề xuất kiểm có ngày.",
        "Answer the loaded premise while retaining the concern and dated review.",
        "回应预设，保留合理关切并提出定期复核。",
      ],
      "甲把已经放弃当作前提，直接答因为可能被听成接受。我不认为现有总数证明全体弱基础被放弃，但承认减少实时场次可能使某些人更难获帮助，须核查。乙入口开放也不证明每人相同，总量缺基础、作息、设备与等待分布。建议一周后汇总不同群体接收、完成、等待与替代途径，保护个人信息，缺回复不算解决；持续落空就调整时段资源并说明责任和人手。未证充分公平不是已证全盘不公，不能全认或全否二选一。复核有日期及缺资料处理才不是拖延，反驳无据预设可与调查风险并行。规则减少不是群体经历数据，不能把一个事实变化直接变成全部后果，标准和观察也要分开写。",
    ],
    speak: [
      [
        "Ứng đáp câu hỏi với ranh giới chứng cứ và trách nhiệm hành động.",
        "Respond with evidence limits and action responsibility.",
        "用证据边界和行动责任作现场回应。",
      ],
      "我先澄清已经放弃是未经资料证明的预设，不能直接接因为。但减少实时帮助是否影响弱基础者值得认真查，不把提问者全说恶意。乙只总问题数，入口仍开不能证每人得到同等支持，要看作息设备、接收完成和等待，也问不能到场者怎样用替代。一周后给不暴露个人的群体汇总，缺记录明示，未回复不算解决，若持续失助就调时段与资源并写负责人和人力。缺充分公平证明也不等于全盘不公已证。这样不认无据前提又接受风险责任，复核不能无限拖，届时仍缺数据也须说明下一步，不是用聪明话术回避问题。总数之外要看谁仍没有得到回应，不能让平均情况掩盖分布风险。",
    ],
    review: [
      "Tách tiền đề, lo đáng xem, dữ liệu thiếu và một bước có trách nhiệm.",
      "Separate premise, legitimate concern, missing evidence and accountable action.",
      "区分预设、合理关切、缺资料与责任行动。",
    ],
  },
  {
    title: [
      "Ghép phỏng vấn và hồ sơ thành lời giới thiệu có sắc thái",
      "A nuanced introduction from an interview and a document",
      "综合访谈与文档写有层次的介绍",
    ],
    text: "以下人物和机构均为虚构。来源甲是一段对旧街图书角负责人周岚的访谈。她说，我大约在十年前开始周末帮忙，起初只负责还书；后来慢慢整理书目、带孩子读故事。大家愿意回来，可能因为这里允许坐着不急着买东西，也有人只是顺路。我不敢说全街都需要我们，有些人更愿在网上找材料。她还记得一次大雨后，志愿者把潮湿书搬到楼上，但不确定那是正式注册前还是以后。来源乙是项目档案摘录：图书角八年前登记为社区阅读项目，首年记录每月两次开放；三年后改为每周开放。档案把周岚列为现任协调者，未列最早一批志愿者开始日期；去年统计到访一百八十人次，说明同一人可重复计数，未统计独立读者数或街区覆盖比例。修复记录提过雨后除湿处理，却没有列出相关事件日期。\n\n安准备为展板写一百多字的介绍，初稿说，周岚十年前创办图书角，全街一百八十人都是固定读者，她带领的雨后救书发生在注册当年。小林要求把每个分句指回来源，发现三个连贯但没有支持的连接。大约十年前帮忙不能自动变成她独自创办，也不能把志愿活动开始与八年前正式登记混成同一天；一百八十人次不是一百八十独立人，更不证明全街覆盖；两份材料都没确定雨后事件日期，不能用档案出现注册年份就替它定位。访谈关于回来原因用了可能、也有人，并非经过调查的唯一解释，写简介时也不应改成她已证明每个人因同一理由来。\n\n两人改用分层表达，先说明项目八年前登记、现由周岚协调，再注明她回忆大约十年前已参与周末还书，保留个人经验与机构记录的不同时间性质。介绍可提儿童故事和逐步增加开放频率，但区分前者来自访谈、后者来自档案；去年到访以人次计，并附简短注释，不把可读性当成删计量单位的理由。雨后搬书可以作为一段待查记忆在旁栏呈现，不硬塞进已确认年表。安发现，资料不同并非必须选一个全真，也不意味着把两份各取一半就自然形成可靠中间版本。好的综合要找交集、补充与仍不相接的部分，让引语、记录和自己的组织语句有清楚身份。最终展板既不把负责人塑造成无所不知的唯一创始人，也不因记忆模糊而抹去她持续参与的意义；读者能获得简明介绍，同时知道哪些日期、数量和原因还需要进一步核查。",
    vi: "Người và tổ chức đều hư cấu. A phỏng vấn Châu Lam phụ trách góc sách phố cũ: khoảng mười năm trước bắt đầu giúp cuối tuần, đầu chỉ nhận sách trả rồi xếp mục, đọc truyện trẻ. Người quay lại có thể vì được ngồi không cần vội mua, cũng có người chỉ tiện đường. Cô không dám bảo cả phố cần, có người thích mạng. Nhớ mưa lớn tình nguyện viên bê sách ẩm tầng trên, chưa chắc trước hay sau đăng ký chính thức. B là hồ sơ: tám năm trước đăng ký dự án đọc cộng đồng, năm đầu mở hai lần tháng, ba năm sau đổi hàng tuần. Ghi Châu hiện điều phối nhưng không ngày nhóm đầu bắt tình nguyện. Năm ngoái 180 lượt, nêu cùng người đếm lại, chưa người riêng hay tỷ lệ cả phố. Có ghi xử ẩm sau mưa, không ngày sự kiện.\n\nAn viết giới thiệu trăm hơn chữ: Châu lập mười năm, toàn phố 180 người đều đọc cố định, cứu sách dưới cô ngay năm đăng ký. Lâm nhờ chỉ nguồn mỗi vế, thấy ba nối trơn nhưng không đỡ. Khoảng mười năm giúp không tự thành một mình sáng lập, không gộp đầu tình nguyện với đăng ký tám năm thành cùng ngày. 180 lượt không 180 người riêng, không chứng cả phố. Hai nguồn chưa ngày mưa, không lấy năm đăng ký nơi khác lấp. Lý do trở lại trong phỏng vấn dùng có thể/cũng có, chưa khảo sát duy nhất, không viết cô đã chứng ai cũng chung lý do.\n\nSửa theo tầng: dự án đăng ký tám năm, hiện Châu điều phối, cô nhớ khoảng mười năm giúp trả cuối tuần. Giữ trải nghiệm cá nhân với ghi chép cơ quan khác tính chất thời gian. Có thể kể truyện trẻ và tăng mở dần nhưng gán cái đầu từ phỏng vấn, cái sau hồ sơ. Lượt năm ngoái giữ đơn vị kèm chú ngắn, không vì dễ đọc xóa cách đếm. Mưa có thể đặt bên ký ức cần tra, không ép niên biểu. Nguồn khác không phải chọn một đúng hết, cũng không mỗi bên lấy nửa tự thành trung bình tin. Tổng hợp tìm giao, bổ sung, chỗ chưa nối, để trích lời, bản ghi, lời người viết có vai rõ. Bảng cuối không nặn người phụ trách thành sáng lập độc nhất biết hết, cũng không xóa ý nghĩa tham gia dài do nhớ mờ. Độc giả biết ngắn gọn nhưng vẫn thấy ngày, số, lý do nào cần tra tiếp. Lời giới thiệu có sắc thái không buộc phải dài, chỉ cần giữ những từ và đơn vị quyết định phạm vi, cho nguồn gốc rõ ở nơi người đọc kiểm được thay vì che mọi bất định dưới giọng quảng bá.",
    en: "All people and institutions are fictional. Source A interviews Zhou Lan, coordinator of an old-street book corner. Zhou recalls starting weekend help about ten years ago, initially handling returns, later cataloguing and children's stories. Visitors may return because they can sit without pressure to buy, while others simply pass by. Zhou does not claim the whole street needs the service and notes online preferences. A remembered rainstorm involved volunteers moving damp books upstairs, but whether it preceded formal registration is uncertain. Source B records community-project registration eight years ago, twice-monthly opening in year one and weekly opening three years later. Zhou is the current coordinator; early volunteers' start dates are absent. Last year's 180 visits allow repeats and do not count unique readers or neighbourhood coverage. A damp-treatment note gives no event date.\n\nAn's short display introduction makes Zhou the founder ten years ago, all 180 residents regular readers and the rescue a registration-year event. Lin traces each clause and finds unsupported links. Helping about ten years ago does not establish sole founding or merge volunteering with later registration. Visits are not unique people or the whole street. Neither source dates the rain event, and a nearby registration date cannot supply it. Tentative return motives are not survey-proven reasons shared by everyone.\n\nThe revision identifies registration and current coordination, then separately attributes the recollection of earlier weekend help. Children's stories come from the interview, opening frequency from the document. The introduction keeps the original visits unit, with a short explanatory note that the same person may be counted again, rather than using readability to erase the measurement distinction. The rain memory can sit in a side panel awaiting checks rather than an asserted chronology. Different sources require neither one wholly true version nor an average assembled from halves. Synthesis finds overlap, additions and unconnected details while distinguishing quotation, record and the writer's organization. The display neither constructs an all-knowing sole founder nor erases sustained participation because memory is uncertain. It stays concise while showing which dates, quantities and motives remain open. Nuance depends on retaining scope-setting words and units and making sources checkable, not necessarily a long text or promotional certainty.",
    objectives: [
      [
        "Tổng hợp lịch thời gian và vai trò từ phỏng vấn/hồ sơ, giữ loại nguồn.",
        "Synthesize chronology and roles while retaining interview/document status.",
        "综合时间与角色，保留访谈和档案身份。",
      ],
      [
        "Giữ đơn vị đếm, lý do có thể và chỗ chưa nối trong lời giới thiệu.",
        "Preserve count units, tentative motives and gaps in an introduction.",
        "介绍保留计量单位、可能原因和未连接处。",
      ],
    ],
    points: [
      p(
        [
          "Ngày hoạt động khác ngày đăng ký",
          "Participation dates differ from registration",
          "参与日期与登记日期不同",
        ],
        [
          "大约十年前帮忙 là hồi ức tham gia, 八年前登记 là mốc hồ sơ của dự án hư cấu, không mặc nhiên sáng lập đơn độc. Giữ mốc và nguồn thay vì ép chung.",
          "Helping about ten years ago is recollection; registration eight years ago is an institutional record, not sole founding. Keep dates and sources rather than merge them.",
          "约十年前帮忙是回忆，八年前登记是机构记录，不自动证明独自创办。日期与来源保留，不硬合并。",
        ],
        [
          [
            "开始帮忙不等于独自创办。",
            "kāi shǐ bāng máng bù děng yú dú zì chuàng bàn",
            "bắt đầu giúp không nghĩa một mình lập",
            "Starting to help does not mean founding alone",
          ],
          [
            "回忆和登记有不同时间性质。",
            "huí yì hé dēng jì yǒu bù tóng shí jiān xìng zhì",
            "hồi tưởng và đăng ký khác loại mốc thời gian",
            "Recollection and registration have different chronological status",
          ],
        ],
      ),
      p(
        [
          "Gọn mà không đổi đơn vị",
          "Concise without changing units",
          "简明不改单位",
        ],
        [
          "人次 khác 人数; chưa rõ ngày mưa thì ghi chưa rõ, lý do có thể không là kết luận khảo sát. Chi tiết đưa cột phụ nếu cần, không xóa hạn định để thêm uy tín.",
          "Visits differ from people; an undated storm stays undated and possible motives are not survey findings. Use a side panel rather than delete limits for authority.",
          "人次不同人数，雨未定日期保留未知，可能原因非调查结论。可旁栏呈现，不为权威感删限定。",
        ],
        [
          [
            "人次不是独立读者人数。",
            "rén cì bù shì dú lì dú zhě rén shù",
            "lượt không phải số độc giả riêng",
            "Visits are not the number of unique readers",
          ],
          [
            "没有日期的事件不硬塞进年表。",
            "méi yǒu rì qī de shì jiàn bù yìng sāi jìn nián biǎo",
            "sự kiện không ngày không ép vào niên biểu",
            "Do not force an undated event into a chronology",
          ],
        ],
      ),
    ],
    vocabulary: [
      ["档案", "dàng àn", "hồ sơ lưu", "archive record", "机构保存的资料"],
      [
        "协调者",
        "xié tiáo zhě",
        "người điều phối",
        "coordinator",
        "组织日常事务的人",
      ],
      ["登记", "dēng jì", "đăng ký", "register", "按指定方式记录机构身份"],
      [
        "人次",
        "rén cì",
        "lượt người",
        "visits counting repeats",
        "同一人多次可分别计算的量",
      ],
      [
        "独立读者",
        "dú lì dú zhě",
        "độc giả riêng biệt",
        "unique reader",
        "按人而非重复到访计算的读者",
      ],
      ["覆盖", "fù gài", "bao phủ", "coverage", "实际涉及的群体范围"],
      ["除湿", "chú shī", "khử ẩm", "dehumidify", "减少潮湿状态"],
      ["创办", "chuàng bàn", "sáng lập", "found", "最初建立一个组织或活动"],
      [
        "纪年",
        "jì nián",
        "ghi niên đại",
        "date chronologically",
        "把事件标入相应年份",
      ],
      ["年表", "nián biǎo", "niên biểu", "chronology", "按年份排列事件的表"],
      ["旁栏", "páng lán", "cột bên", "side panel", "正文旁补充信息的区域"],
      ["交集", "jiāo jí", "phần giao", "overlap", "不同来源共同支持的部分"],
      ["独自", "dú zì", "một mình", "alone", "没有其他人参与承担"],
      [
        "塑造",
        "sù zào",
        "tạo dựng hình tượng",
        "portray",
        "通过叙述形成角色形象",
      ],
      ["持续", "chí xù", "duy trì lâu", "sustained", "在一段时间里继续存在"],
      ["层次", "céng cì", "các lớp", "layers", "信息性质与关系的不同级别"],
    ],
    questions: [
      c(
        "甲关于约十年前的说法是什么？",
        [
          "开始周末帮忙还书",
          "已独自创办并登记",
          "所有街民成读者",
          "精确日期已由档案确认",
        ],
        0,
        "参与、创办、登记不是一件事。",
      ),
      c(
        "乙记录的项目登记是什么时候？",
        ["八年前", "十年前已同一日", "去年一百八十天前", "雨后当日已确定"],
        0,
        "不要把两类日期硬合一。",
      ),
      {
        ...c(
          "听课文，去年一百八十计的是什么？",
          [
            "可重复的到访人次",
            "独立固定读者人数",
            "全街人口",
            "所有受访者都同意",
          ],
          0,
          "计量单位决定可说范围。",
        ),
        skill: "listening",
      },
      c(
        "雨后搬书日期能怎样写？",
        [
          "待核查记忆，不能锁注册年",
          "一定注册当年",
          "一定十年前第一天",
          "档案有除湿就证具体日期",
        ],
        0,
        "两源都未给精确时间，附近年份不补。",
      ),
      c(
        "回来原因怎样转述？",
        [
          "访谈者提可能且不唯一",
          "已证明每个人同一原因",
          "全街需求已调查",
          "档案已列所有动机",
        ],
        0,
        "保留可能、也有人和来源身份。",
      ),
      c(
        "最完整简介做法是什么？",
        [
          "分来源日期单位，未知旁列",
          "各取一半就是可靠中间值",
          "只留最自信版本",
          "记忆不清所以全部参与无意义",
        ],
        0,
        "综合不是删差异或塑造万能角色。",
      ),
      t(
        "补全允许同一人重复到访分别计入的单位：人___。只写汉字。",
        "次",
        "不应把这个数量改成独立读者人数或全街覆盖。",
      ),
    ],
    sound: [
      "人次不是独立人数，登记也不是最初参与。",
      "rén cì bù shì dú lì rén shù dēng jì yě bù shì zuì chū cān yù",
      [
        "Chia hai phân biệt, nhấn 不是. 人次 réncì có c bật hơi ở 次, 登记 dēngjì giữ ng rồi j rõ.",
        "Read two distinctions and stress 不是. 次 in 人次 réncì has aspirated c; keep ng followed by j in 登记 dēngjì clear.",
        "两个区别分读，突出不是；人次réncì的c送气，登记dēngjì保留ng再接j，单位与时间身份都清楚。",
      ],
    ],
    extraSound: [
      "简明介绍仍要保留来源和不确定词。",
      "jiǎn míng jiè shào réng yào bǎo liú lái yuán hé bù què dìng cí",
      [
        "Nhấn 仍要, ngắt trước 来源. 介绍 jièshào có j rồi sh, không vì nói nhanh bỏ hạn định.",
        "Stress 仍要 and group 来源 with uncertainty. 介绍 jièshào has j then sh; speed must not erase qualifications.",
        "突出仍要，来源和不确定词分组；介绍jièshào分清j、sh，简明不以省略限定来换取。",
      ],
    ],
    write: ["sentence", ["人次不是独立读者人数。", "开始帮忙不等于独自创办。"]],
    extraWriting: [
      [
        "Viết giới thiệu ngắn, giữ vai hiện tại, hai mốc, đơn vị và ký ức chưa rõ.",
        "Write an introduction retaining current role, distinct dates, count unit and uncertain memory.",
        "写介绍保留现角色、不同日期、计量单位和未定记忆。",
      ],
      "图书角八年前登记为社区阅读项目，现由周岚协调。她回忆约十年前已周末帮还书，后来整理书目、带儿童故事，不能据此称她独自创办或合并登记时间。档案首年每月两次，三年后每周开放；去年一百八十为人次，可重复，非独立读者或全街比例。回来原因是访谈中的可能和顺路等，不是统一调查结论。雨后搬书记忆有除湿记录呼应，但都未定日期，可旁列待查而不写注册年。简介应标个人话与机构记录及组织语句，找交集补充与空白，不塑全知创始人，也不抹持续参与。简明保单位和限定，才能让读者复查。尤其去年统计没有独立人数，不能为了介绍简短就悄悄把重复到访改成不同人的覆盖；作者组织句也要与原记录分开。",
    ],
    speak: [
      [
        "Tổng hợp giới thiệu có nguồn và sửa ba kết nối sai của bản đầu.",
        "Synthesize a sourced introduction and repair the initial unsupported links.",
        "综合带来源介绍并修正初稿无据连接。",
      ],
      "我会先用档案说项目八年前登记、现由周岚协调，再用访谈注明她回忆约十年前周末帮还书。这不等于她独自创办，也不合并两个时间。去年一百八十是重复可计的人次，不是全街独立固定读者。雨后搬书两源未定日期，不能安到注册年，可放旁栏待查；原因的可能和也有人也不能删。儿童故事属个人经验，开放频率属档案，分别标明。综合要找交集、补充和未连接处，不各取一半就宣布可靠，不因记忆模糊就抹贡献。展板能简明，仍须保单位、限定和出处，让读者知道哪些已记录、哪些仍需核实。档案没有列初志愿者开始日，所以不能用未记这一点否认较早帮忙，也不能把口述近似时间提高成精确年表。",
    ],
    review: [
      "Nhớ ba nối sai, hai loại nguồn và một đơn vị phải giữ.",
      "Recall unsupported links, source types and the unit that must remain.",
      "回想无据连接、两类来源及必须保留的计量单位。",
    ],
  },
];

export const chineseLevel7ExpansionLessons = drafts.map((draft, index) =>
  buildChineseCandidate(7, index + 11, draft),
);
