import { choice as c, typing as t } from "../en-a1.js";
import {
  buildChineseFoundation,
  chinesePoint as p,
  type ChineseCandidate,
} from "./chinese-candidate.js";

const drafts: ChineseCandidate[] = [
  {
    title: [
      "Bốn thanh, bốn nghĩa",
      "Four tones, four meanings",
      "四个声调，四个意思",
    ],
    text: "老师拿出四张卡：妈、麻、马、骂。安先听，再指卡。老师说：马。安指着动物卡。老师说：很好，第三声。现在听：妈妈。安发现第二个音又轻又短。老师说：先分清四个本调，再听词里的轻声，不要只看字母。",
    vi: "Cô đưa ra bốn thẻ: mẹ, cây gai, ngựa, mắng. An nghe rồi chỉ thẻ. Cô nói ‘ngựa’. An chỉ thẻ con vật. Cô nói: Tốt, thanh ba. Giờ nghe ‘mẹ’. An nhận thấy âm thứ hai nhẹ và ngắn. Cô dặn phân biệt bốn thanh gốc trước, rồi nghe thanh nhẹ trong từ, đừng chỉ nhìn chữ cái.",
    en: "The teacher shows four cards: mother, hemp, horse and scold. An listens, then points. The teacher says ‘horse’. An points to the animal card. ‘Good, third tone. Now listen to mother.’ An notices the second syllable is light and short. The teacher asks An to distinguish the four citation tones first, then notice neutral tone in words rather than just looking at letters.",
    objectives: [
      [
        "Phân biệt bốn thanh trên cùng một âm tiết.",
        "Distinguish four tones on the same syllable.",
        "分辨同一音节的四个声调。",
      ],
      [
        "Nhận ra âm nhẹ trong 妈妈.",
        "Notice the light second syllable in 妈妈.",
        "听出妈妈的第二个轻声音节。",
      ],
    ],
    points: [
      p(
        ["Đường đi của giọng", "Pitch paths", "声调走势"],
        [
          "Thanh một cao và bằng; thanh hai đi lên; thanh ba khi đọc riêng hạ rồi lên; thanh bốn đi xuống. Giữ giọng thoải mái, không cần ép cao độ.",
          "First tone is high and level; second rises; an isolated third dips then rises; fourth falls. Use a comfortable voice without forcing a pitch.",
          "一声高平，二声上升，三声单读时先降后升，四声下降。自然发声，不必勉强提高音高。",
        ],
        [
          [
            "妈，麻，马，骂。",
            "mā má mǎ mà",
            "mẹ, cây gai, ngựa, mắng",
            "mother, hemp, horse, scold",
          ],
        ],
      ),
      p(
        ["Thanh nhẹ trong từ", "Neutral tone in a word", "词里的轻声"],
        [
          "Trong 妈妈, âm thứ hai không mang dấu thanh và nhẹ hơn. Thanh nhẹ không phải một đường cao độ cố định thứ năm.",
          "In 妈妈, the second syllable has no tone mark and is lighter. Neutral tone is not a fixed fifth pitch contour.",
          "妈妈的第二个音节不标调，读得轻一些。轻声不是固定的第五条调形。",
        ],
        [["妈妈。", "mā ma", "mẹ", "mother"]],
      ),
    ],
    vocabulary: [
      ["妈", "mā", "mẹ", "mother", "母亲"],
      ["麻", "má", "cây gai", "hemp", "一种植物"],
      ["马", "mǎ", "ngựa", "horse", "一种动物"],
      ["骂", "mà", "mắng", "scold", "责骂"],
    ],
    questions: [
      c(
        "老师说第三声时，安指哪张卡？",
        ["马", "妈", "麻", "骂"],
        0,
        "安指动物卡，马是第三声。",
      ),
      {
        ...c(
          "听课文，安发现妈妈的第二个音怎么样？",
          ["轻而短", "又高又长", "完全没有声音", "和第一个一样重"],
          0,
          "课文说第二个音又轻又短。",
        ),
        skill: "listening",
      },
      c(
        "老师建议先做什么？",
        ["分清四个本调", "只看字母", "把每个音都喊出来", "跳过听音"],
        0,
        "先练本调，再留意词中的轻声。",
      ),
      t(
        "写出卡片中表示动物、读第三声的那个字。",
        "马",
        "动物是马，注意它与妈、麻、骂的区别。",
      ),
    ],
    sound: [
      "妈，麻，马，骂。",
      "mā má mǎ mà",
      [
        "Nghe từng chữ với bốn thanh rồi bắt chước; thanh ba ở đây luyện theo cách đọc chữ đứng riêng.",
        "Listen to each tone before repeating; practice the isolated third tone here.",
        "先听清四个单字的声调再跟读；这里练三声的单字读法。",
      ],
    ],
    write: ["glyph", ["马", "妈"]],
    speak: [
      [
        "Đọc bốn thẻ rồi nói 妈妈.",
        "Read the four cards, then say 妈妈.",
        "读四张卡，再说妈妈。",
      ],
      "妈，麻，马，骂。妈妈。",
    ],
    review: [
      "Che thẻ, nghe lại rồi chỉ từ có nghĩa ‘ngựa’.",
      "Hide the cards, listen again and identify ‘horse’.",
      "遮住卡片，重听并找出表示动物的字。",
    ],
    primarySkill: "listening",
  },
  {
    title: [
      "Hai thanh ba đi liền",
      "Two third tones together",
      "两个三声连着读",
    ],
    text: "安看到朋友，说：你好。朋友回答：你好。老师请安先读单字你，再读好，然后连起来说。安听到第一个音向上走。老师说：两个三声连读，前一个通常变成二声；拼音仍按本调写。安再说：很好。朋友点点头。",
    vi: "An gặp bạn và nói xin chào; bạn đáp lại. Cô yêu cầu An đọc riêng 你, rồi 好, sau đó nối lại. An nghe âm đầu đi lên. Cô giải thích khi hai thanh ba nối liền, thanh đầu thường đổi thành thanh hai; pinyin vẫn viết thanh gốc. An nói ‘rất tốt’, bạn gật đầu.",
    en: "An greets a friend, who replies. The teacher asks An to say 你 and 好 separately, then join them. An hears the first pitch rise. The teacher explains that when two third tones are spoken together, the first normally becomes a second tone, while pinyin retains citation-tone spelling. An says ‘very good’, and the friend nods.",
    objectives: [
      [
        "Đọc 你好 và 很好 theo biến điệu hai thanh ba.",
        "Say 你好 and 很好 with third-tone sandhi.",
        "按三声变调读你好、很好。",
      ],
      [
        "Phân biệt dấu thanh gốc với cách đọc nối.",
        "Separate citation-tone notation from connected pronunciation.",
        "区分本调标注与连读。",
      ],
    ],
    points: [
      p(
        ["Nghe khi nối âm", "Listen when joining", "听连读"],
        [
          "你 và 好 đều mang thanh ba khi tra riêng. Trong 你好 đọc liền, 你 đổi thành giọng đi lên gần thanh hai. Đây là quy tắc cho cặp hai thanh ba, không áp dụng máy móc cho mọi chuỗi dài.",
          "你 and 好 each have a third citation tone. In connected 你好, the first becomes rising, like a second tone. This two-tone rule should not be applied mechanically to every longer sequence.",
          "你、好单字都是三声。你好连读时，前一个三声变为二声。这个双音节规则不能机械套用于所有长串三声。",
        ],
        [["你好。", "nǐ hǎo", "xin chào", "hello"]],
      ),
      p(
        ["Viết dấu gốc", "Keep citation marks", "保留本调"],
        [
          "Pinyin ở đây ghi nǐ hǎo và hěn hǎo để nhận mặt từ. Khi nói, làm theo mẫu biến điệu; không đổi chính tả chữ Hán.",
          "The pinyin here uses nǐ hǎo and hěn hǎo to identify words. Follow the model's tone change in speech; Han character spelling stays the same.",
          "这里拼音写nǐ hǎo、hěn hǎo，便于识词；说话时按范例变调，汉字不变。",
        ],
        [["很好。", "hěn hǎo", "rất tốt", "very good"]],
      ),
    ],
    vocabulary: [
      ["你", "nǐ", "bạn", "you", "称对方"],
      ["好", "hǎo", "tốt", "good", "良好"],
      ["很", "hěn", "rất", "very", "表示程度"],
      ["朋友", "péng you", "bạn bè", "friend", "相识相好的人"],
    ],
    questions: [
      c(
        "两个三声连读时，前一个通常怎么读？",
        ["变成二声", "变成四声", "完全不读", "总是拖长"],
        0,
        "你好中的第一个三声在连读时变为二声。",
      ),
      {
        ...c(
          "听课文，安最后说什么？",
          ["很好", "再见", "谢谢", "对不起"],
          0,
          "安最后说很好。",
        ),
        skill: "listening",
      },
      c(
        "本课的拼音标注按什么写？",
        ["单字本调", "所有字都写二声", "不标任何声调", "按字的大小"],
        0,
        "本课保留本调，另说明连读变化。",
      ),
      t(
        "补全文中的评价：很___。",
        "好",
        "很好表示非常好；连读时前一个三声会变调。",
      ),
    ],
    sound: [
      "你好。很好。",
      "nǐ hǎo hěn hǎo",
      [
        "Chú giải giữ thanh gốc; khi nối từng cặp, âm đầu đổi sang thanh hai. Ngắt giữa hai cụm.",
        "Annotations retain citation tones; in each connected pair the first becomes second tone. Pause between pairs.",
        "注音保留本调；每组连读时前一个读二声，两组之间停顿。",
      ],
    ],
    write: ["glyph", ["你", "好"]],
    speak: [
      [
        "Chào một bạn và nhận xét ‘rất tốt’.",
        "Greet a friend and say ‘very good’.",
        "向朋友问好，再说很好。",
      ],
      "你好。很好。",
    ],
    review: [
      "Nhớ lại vì sao chữ ghi thanh ba nhưng nghe âm đầu đi lên.",
      "Recall why a written third tone can sound rising in the first position.",
      "回想为什么标三声而前一个音听起来上升。",
    ],
    primarySkill: "listening",
  },
  {
    title: [
      "Có bật hơi và ít bật hơi",
      "More and less aspiration",
      "送气与不送气",
    ],
    text: "桌上有一张白纸和一张票。老师说：白纸。安拿起白纸。老师再说：票。安拿起票。老师请安把手放在嘴前，读八、怕，再读大、他。安发现怕和他的气更强。老师说：不用喊，轻松地比较气流，再读整句话。",
    vi: "Trên bàn có tờ giấy trắng và vé. Cô nói giấy trắng, An cầm giấy lên; cô nói vé, An cầm vé. Cô bảo An để tay trước miệng, đọc 八、怕 rồi 大、他. An nhận ra 怕 và 他 bật hơi mạnh hơn. Cô dặn không cần hét, hãy thoải mái so sánh luồng hơi rồi đọc cả câu.",
    en: "There is white paper and a ticket on the table. The teacher names the paper, and An picks it up, then does the same with the ticket. An holds a hand in front of the mouth and says 八、怕, then 大、他. An notices stronger airflow in 怕 and 他. The teacher says to compare the airflow comfortably without shouting, then read a full sentence.",
    objectives: [
      [
        "Phân biệt b/p và d/t bằng luồng hơi.",
        "Distinguish b/p and d/t through aspiration.",
        "用气流区别b/p、d/t。",
      ],
      [
        "Chọn đúng giấy hoặc vé khi nghe.",
        "Choose paper or a ticket from spoken instructions.",
        "听指令选白纸或票。",
      ],
    ],
    points: [
      p(
        ["Môi và luồng hơi", "Lips and airflow", "双唇与气流"],
        [
          "b và p đều bắt đầu bằng khép môi. p bật hơi mạnh hơn b; b không phải phụ âm hữu thanh giống b tiếng Anh. Đưa tay cách miệng một khoảng để so sánh, không cần thêm sức.",
          "Both b and p begin with closed lips. p has stronger aspiration; Mandarin b is not the voiced English b. Hold a hand a little away from the mouth to compare without forcing the sound.",
          "b、p都先闭双唇，p送气较强；汉语b不是英语的浊音b。手放嘴前留些距离，轻松比较。",
        ],
        [["八。怕。", "bā pà", "tám; sợ", "eight; be afraid"]],
      ),
      p(
        ["Đầu lưỡi", "Tongue tip", "舌尖"],
        [
          "Với d/t, đầu lưỡi chạm lợi trên rồi nhả. t bật hơi mạnh hơn d. Phân biệt bật hơi và cao độ: chữ 他 vẫn là thanh một.",
          "For d/t, touch the upper gum ridge with the tongue tip, then release. t has more aspiration. Airflow and tone are separate: 他 still has first tone.",
          "d、t用舌尖抵住上齿龈再放开，t送气更强。送气与声调不同：他仍读一声。",
        ],
        [["大。他。", "dà tā", "to; anh ấy", "big; he"]],
      ),
    ],
    vocabulary: [
      ["白纸", "bái zhǐ", "giấy trắng", "white paper", "白色的纸"],
      ["票", "piào", "vé", "ticket", "入场或乘车凭证"],
      ["八", "bā", "tám", "eight", "数字八"],
      ["怕", "pà", "sợ", "be afraid", "害怕"],
    ],
    questions: [
      c(
        "桌上有什么？",
        ["白纸和票", "茶和水", "书和地图", "笔和手机"],
        0,
        "课文明确说有白纸和票。",
      ),
      {
        ...c(
          "听课文，老师说票以后，安拿起什么？",
          ["票", "白纸", "书", "杯子"],
          0,
          "安根据第二个指令拿起票。",
        ),
        skill: "listening",
      },
      c(
        "怕和他开头的气流怎样？",
        [
          "比对应的不送气音强",
          "完全没有气流",
          "必须喊才有气流",
          "只与字的大小有关",
        ],
        0,
        "p、t是送气音，练习不需要喊叫。",
      ),
      t(
        "根据课文，写出桌上的乘车凭证的一个字。",
        "票",
        "乘车凭证是票；不是纸。",
      ),
    ],
    sound: [
      "八，怕。大，他。",
      "bā pà dà tā",
      [
        "Khép môi cho b/p; chạm lợi trên cho d/t. So sánh bật hơi, không biến b/d thành âm hữu thanh tiếng Anh.",
        "Close the lips for b/p; touch the gum ridge for d/t. Compare aspiration without adding English b/d voicing.",
        "b/p先闭唇，d/t先抵上齿龈；比较送气，不加英语b/d式浊音。",
      ],
    ],
    write: ["glyph", ["八", "大"]],
    speak: [
      [
        "Đọc các cặp rồi yêu cầu lấy giấy trắng.",
        "Read the pairs, then request the white paper.",
        "读两组音，再请对方拿白纸。",
      ],
      "八，怕。大，他。请拿白纸。",
    ],
    review: [
      "Nhớ cặp nào bật hơi mạnh hơn mà không nhìn mẫu.",
      "Recall which member of each pair has more aspiration.",
      "不看范例，回想每组哪个音送气较强。",
    ],
    primarySkill: "listening",
  },
  {
    title: ["Âm mũi n và âm bên l", "Nasal n and lateral l", "鼻音与边音"],
    text: "安在门口等老师。老师说：你来了吗？安说：我来了。老师让安先说你，再说来。读你时，声音从鼻腔出来；读来时，气流从舌头两边通过。安慢慢说：你来，我来。老师说：很好，现在自然地说，不要一直捏着鼻子。",
    vi: "An đợi cô ở cửa. Cô hỏi em đến rồi à, An đáp em đến rồi. Cô cho An đọc 你 rồi 来: n thoát âm qua mũi, l có luồng hơi qua hai bên lưỡi. An nói chậm ‘bạn đến, tôi đến’. Cô bảo giờ nói tự nhiên, đừng giữ mũi bịt suốt.",
    en: "An waits at the door. The teacher asks whether An has arrived, and An says yes. They practice 你, then 来: n sends sound through the nose, while l allows airflow around the sides of the tongue. An slowly says ‘you come, I come’. The teacher asks for natural speech without keeping the nose pinched.",
    objectives: [
      [
        "Nhận ra n và l có đường thoát hơi khác nhau.",
        "Recognize different airflow paths for n and l.",
        "认识n、l不同的气流通道。",
      ],
      [
        "Dùng 来 để trả lời lời gọi đơn giản.",
        "Use 来 in a simple response to a call.",
        "用来回应简单招呼。",
      ],
    ],
    points: [
      p(
        ["Chung chỗ đặt lưỡi", "A shared tongue contact", "相近的舌尖位置"],
        [
          "Với n và l, đầu lưỡi chạm vùng lợi trên. n cho âm qua mũi; l cho hơi qua hai bên lưỡi. Nói chậm, rồi trở lại tốc độ thoải mái.",
          "Both n and l involve tongue-tip contact near the upper gum ridge. n uses a nasal passage; l lets air pass around the tongue's sides. Practice slowly, then return to a comfortable pace.",
          "n、l都用舌尖接触上齿龈附近。n让气流经鼻腔，l让气流从舌两侧通过。先慢后自然。",
        ],
        [["你来。", "nǐ lái", "bạn đến", "you come"]],
      ),
      p(
        ["Một từ trong câu", "A word in a sentence", "放进句子"],
        [
          "来 có nghĩa đến; 来了 cho biết đã đến trong đoạn hội thoại này. Học âm cùng một câu có ý nghĩa thay vì đọc chữ cái theo tên tiếng Anh.",
          "来 means come; 来了 reports arrival in this exchange. Connect the sound to a meaningful sentence instead of reading letter names in English.",
          "来表示到这里，来了在本段表示已经到达。把声音放进有意义的句子，不按英文字母名称读。",
        ],
        [["我来了。", "wǒ lái le", "tôi đến rồi", "I have arrived"]],
      ),
    ],
    vocabulary: [
      ["你", "nǐ", "bạn", "you", "称对方"],
      ["来", "lái", "đến", "come", "到这里"],
      ["门口", "mén kǒu", "cửa ra vào", "doorway", "门的出入口"],
      ["老师", "lǎo shī", "giáo viên", "teacher", "教课的人"],
    ],
    questions: [
      c(
        "安在哪里等老师？",
        ["门口", "车站", "厨房", "商店"],
        0,
        "开头说安在门口。",
      ),
      {
        ...c(
          "听课文，安怎样回答老师？",
          ["我来了", "我走了", "我不来", "他来了"],
          0,
          "安说我来了，说明自己已到。",
        ),
        skill: "listening",
      },
      c(
        "读来开头的音时，气流主要从哪里通过？",
        ["舌头两边", "只从鼻腔", "完全不通过", "只从耳朵"],
        0,
        "l是边音，气流从舌头两边通过。",
      ),
      t("补全安的话：我___了。", "来", "安已到门口，所以说我来了。"),
    ],
    sound: [
      "你来。我来了。",
      "nǐ lái wǒ lái le",
      [
        "n qua mũi, l qua hai bên lưỡi; giữ nguyên thanh điệu của từng từ.",
        "Use nasal airflow for n and side airflow for l; preserve each word's tone.",
        "n经鼻腔，l经舌两侧，注意各字声调。",
      ],
    ],
    write: ["glyph", ["来", "你"]],
    speak: [
      [
        "Trả lời rằng bạn đã đến và mời bạn kia đến.",
        "Say you have arrived and invite the other person to come.",
        "说自己到了，再请对方来。",
      ],
      "我来了。你来。",
    ],
    review: [
      "So sánh n và l bằng vị trí lưỡi và đường đi của hơi.",
      "Compare n and l through tongue contact and airflow.",
      "用舌位和气流通道比较n、l。",
    ],
  },
  {
    title: [
      "Đầu lưỡi phía trước và phía sau",
      "Front and back tongue-tip sounds",
      "平舌与翘舌",
    ],
    text: "安买水果。阿姨问：要四个，还是十个？安说：四个。阿姨先拿出十个，安马上说：不是十个，是四个。阿姨听清以后拿走六个。老师提醒安：四和十不只是声调不同，开头的舌位也不同。说清楚，再请对方确认。",
    vi: "An mua trái cây. Cô bán hàng hỏi bốn hay mười quả, An đáp bốn. Cô lấy mười, An nói ngay không phải mười mà là bốn. Nghe rõ, cô bỏ sáu quả ra. Giáo viên nhắc 四 và 十 khác cả thanh lẫn vị trí đầu lưỡi; hãy nói rõ rồi nhờ người nghe xác nhận.",
    en: "An buys fruit. The seller asks whether An wants four or ten, and An says four. The seller first takes ten. An clarifies: not ten, four. The seller removes six. The teacher points out that 四 and 十 differ in tone and in the starting tongue position. Speak clearly and ask the listener to confirm.",
    objectives: [
      [
        "Phân biệt nhóm z/c/s với zh/ch/sh qua vị trí đầu lưỡi.",
        "Distinguish z/c/s from zh/ch/sh through tongue-tip position.",
        "从舌尖位置区别z/c/s与zh/ch/sh。",
      ],
      [
        "Sửa nhầm số lượng bằng 不是…是….",
        "Correct a quantity with 不是…是….",
        "用不是……是……澄清数量。",
      ],
    ],
    points: [
      p(
        [
          "Đổi vị trí, giữ thoải mái",
          "Change position comfortably",
          "自然调整舌位",
        ],
        [
          "z/c/s dùng đầu lưỡi gần mặt sau răng trên; zh/ch/sh đưa đầu lưỡi lùi về phía trước vòm cứng. Không cần cuộn lưỡi quá mức. c/ch còn có bật hơi mạnh hơn z/zh.",
          "For z/c/s, use the tongue tip near the back of the upper teeth; for zh/ch/sh, move it farther back toward the front of the hard palate. Do not overcurl it. c/ch also have more aspiration than z/zh.",
          "z/c/s的舌尖靠近上齿背；zh/ch/sh的舌尖位置后移，靠近硬腭前端，不必过度卷舌。c/ch比z/zh送气强。",
        ],
        [["四，十。", "sì shí", "bốn; mười", "four; ten"]],
      ),
      p(
        ["Xác nhận số lượng", "Confirm a quantity", "确认数量"],
        [
          "不是十个，是四个 phủ định nhầm lẫn rồi nói số đúng. Trong 不是, 不 đọc gần bú trước thanh bốn; chú giải từ có thể vẫn ghi thanh gốc bù.",
          "不是十个，是四个 rejects the mistaken number and gives the correct one. In 不是, 不 is pronounced with a rising tone before fourth-tone 是; a citation annotation may still show bù.",
          "不是十个，是四个先否定误听，再说正确数量。不是中的不在四声前读二声；本调注音可仍写bù。",
        ],
        [["是四个。", "shì sì gè", "là bốn quả", "it is four"]],
      ),
    ],
    vocabulary: [
      ["四", "sì", "bốn", "four", "数字四"],
      ["十", "shí", "mười", "ten", "数字十"],
      ["水果", "shuǐ guǒ", "trái cây", "fruit", "可食用的果实"],
      ["不是", "bù shì", "không phải", "is not", "表示否定判断"],
    ],
    questions: [
      c(
        "安想买多少个水果？",
        ["四个", "十个", "六个", "一个"],
        0,
        "安明确说四个。",
      ),
      {
        ...c(
          "听课文，阿姨最先拿出多少个？",
          ["十个", "四个", "六个", "两个"],
          0,
          "阿姨先误拿十个，后来拿走六个。",
        ),
        skill: "listening",
      },
      c(
        "老师说四和十有哪些不同？",
        ["舌位和声调", "只有声音大小", "只有写法", "必须读得很快"],
        0,
        "不能只注意声调，还要比较s与sh的舌位。",
      ),
      t(
        "补全安澄清的话：不是十个，是___个。请用一个汉字。",
        "四",
        "正确数量是四个；按要求写汉字。",
      ),
    ],
    sound: [
      "四，十。是四个。",
      "sì shí shì sì gè",
      [
        "So sánh s với sh bằng vị trí đầu lưỡi, rồi đọc cả cụm số lượng; không cuộn quá mạnh.",
        "Compare s and sh through tongue-tip position, then read the full quantity phrase without excessive curling.",
        "比较s、sh的舌尖位置，再读整个数量短语，不要过度卷舌。",
      ],
    ],
    write: ["glyph", ["四", "十"]],
    speak: [
      [
        "Sửa nhầm mười thành bốn rồi hỏi lại.",
        "Correct ten to four and ask for confirmation.",
        "把十个改成四个，并请对方确认。",
      ],
      "不是十个，是四个。对吗？",
    ],
    review: [
      "Nhớ cách nói số đúng sau khi người nghe hiểu nhầm.",
      "Recall how to state the right number after a misunderstanding.",
      "回想对方听错数量时怎样澄清。",
    ],
    primarySkill: "listening",
  },
  {
    title: ["j/q/x và âm ü", "j/q/x and rounded ü", "j/q/x与撮口音"],
    text: "下课后，安问同学：你去哪儿？同学说：去学校。安说：我也去，请等我。老师让他们听去和需里的圆唇音，再看拼音。安问：为什么没有两点？老师说：在这些声母后，拼写省略两点，读音没有变成乌。两人一起去学校。",
    vi: "Tan giờ, An hỏi bạn đi đâu; bạn nói đi trường. An cũng đi và nhờ chờ. Cô cho nghe âm tròn môi trong 去 và 需 rồi xem pinyin. An hỏi sao không có hai chấm; cô giải thích sau những phụ âm đầu này, chữ viết bỏ hai chấm nhưng âm không đổi thành u như 乌. Hai bạn cùng đến trường.",
    en: "After class, An asks a classmate where they are going. The classmate says to school. An asks them to wait. The teacher has them hear the rounded vowel in 去 and 需 before looking at pinyin. An asks about the missing dots. The teacher explains that after these initials the dots are omitted in spelling, but the vowel does not become the u in 乌. They go to school together.",
    objectives: [
      [
        "Nhận ra j/q/x kết hợp âm ü dù viết u.",
        "Recognize the ü vowel after j/q/x despite written u.",
        "知道j/q/x后写u时仍是ü音。",
      ],
      [
        "Hỏi và trả lời đi đâu bằng 去.",
        "Ask and answer where someone is going using 去.",
        "用去问答去向。",
      ],
    ],
    points: [
      p(
        [
          "Môi tròn, lưỡi ở trước",
          "Rounded lips, front tongue",
          "圆唇与前舌位",
        ],
        [
          "Để thử ü, bắt đầu với vị trí lưỡi của i rồi tròn môi mà không kéo lưỡi về sau như u. j/q/x dùng phần trước mặt lưỡi gần vòm cứng; q bật hơi hơn j.",
          "To try ü, keep a tongue position like i and round the lips without pulling the tongue back as for u. j/q/x use the front tongue surface near the hard palate; q is more aspirated than j.",
          "试读ü可先保持i的舌位，再拢圆嘴唇，不像u那样后缩舌头。j/q/x用舌面前部，q比j送气强。",
        ],
        [["去，需。", "qù xū", "đi; cần", "go; need"]],
      ),
      p(
        ["Chính tả pinyin", "Pinyin spelling", "拼写规则"],
        [
          "Sau j/q/x, ü bỏ hai chấm: ju, qu, xu; sau n/l vẫn giữ trong nü, lü. Vì vậy qù không đọc như kù. Phím v để nhập ü là quy ước của một số bộ gõ, không phải chữ pinyin chuẩn.",
          "After j/q/x, ü loses its dots in spelling: ju, qu, xu; they remain after n/l in nü, lü. Thus qù is not pronounced kù. Using v to type ü is an input-method convention, not standard pinyin spelling.",
          "ü跟j/q/x拼时省略两点，写ju、qu、xu；跟n/l拼时保留，如nü、lü。因此qù不是kù。输入法用v代ü是输入约定，不是正式拼写。",
        ],
        [["女，去。", "nǚ qù", "nữ; đi", "female; go"]],
      ),
    ],
    vocabulary: [
      ["去", "qù", "đi", "go", "到别处"],
      ["需", "xū", "cần", "need", "需要"],
      ["学校", "xué xiào", "trường học", "school", "学习的地方"],
      ["等", "děng", "chờ", "wait", "等待"],
    ],
    questions: [
      c(
        "同学要去哪里？",
        ["学校", "医院", "商店", "车站"],
        0,
        "同学说去学校。",
      ),
      {
        ...c(
          "听课文，安请同学做什么？",
          ["等自己", "马上离开", "买票", "关门"],
          0,
          "安说请等我。",
        ),
        skill: "listening",
      },
      c(
        "j/q/x后写成u的韵母，怎样发音？",
        ["保持ü的圆唇前元音", "总是读乌", "完全不发音", "按英文字母名读"],
        0,
        "省略两点是拼写规则，不改变ü的发音。",
      ),
      t(
        "补全同学的话：___学校。只写表示动作的一个字。",
        "去",
        "去学校表示go to school。",
      ),
    ],
    sound: [
      "去，需。女，去。",
      "qù xū nǚ qù",
      [
        "Giữ lưỡi ở trước, tròn môi cho ü; chữ u sau q/x ở đây vẫn biểu diễn âm này.",
        "Keep a front tongue position and round the lips for ü; written u after q/x here represents that vowel.",
        "舌位靠前、嘴唇拢圆；这里q/x后的u仍表示ü。",
      ],
    ],
    write: ["glyph", ["去", "女"]],
    speak: [
      [
        "Hỏi bạn đi đâu rồi nói cùng đi trường.",
        "Ask where a friend is going, then say you are also going to school.",
        "问朋友去哪儿，再说自己也去学校。",
      ],
      "你去哪儿？我也去学校，请等我。",
    ],
    review: [
      "Nhớ khi nào ü bỏ hai chấm, khi nào phải giữ.",
      "Recall when ü loses its dots and when it keeps them.",
      "回想ü何时省略两点、何时保留。",
    ],
  },
  {
    title: ["Âm cuối n và ng", "Final n and ng", "前鼻音与后鼻音"],
    text: "老师问：你姓什么？安说：我姓陈。老师写下陈和成，请安听。陈的末尾用舌尖，成的末尾用舌后部。安先慢读，再说：我姓陈，不姓成。老师说：很好，姓名需要确认。安又问同学：你姓什么？同学说：我姓林。",
    vi: "Cô hỏi họ gì; An nói họ Trần. Cô viết 陈 và 成 rồi cho nghe: cuối 陈 dùng đầu lưỡi, cuối 成 dùng phần sau lưỡi. An đọc chậm rồi nói tôi họ Trần, không phải Thành. Cô khen và nhắc cần xác nhận tên họ. An hỏi bạn; bạn nói họ Lâm.",
    en: "The teacher asks An's surname, and An says Chen. The teacher writes 陈 and 成 and asks An to listen: 陈 ends with tongue-tip contact, while 成 uses the back of the tongue. An practices slowly, then clarifies the surname. The teacher stresses confirming names. An asks a classmate, whose surname is Lin.",
    objectives: [
      [
        "So sánh cách kết thúc âm n và ng.",
        "Compare final n and ng articulation.",
        "比较n、ng韵尾的收音。",
      ],
      [
        "Nói họ và sửa một tên nghe nhầm.",
        "Give a surname and correct a misheard name.",
        "说姓氏并纠正误听。",
      ],
    ],
    points: [
      p(
        ["Giữ âm mũi cuối", "Keep the nasal ending", "保留鼻韵尾"],
        [
          "Cuối n, đầu lưỡi chạm lợi trên; cuối ng, phần sau lưỡi nâng lên vòm mềm. Cả hai cho hơi qua mũi. Không thêm một âm g bật ra sau ng.",
          "For final n, the tongue tip contacts the upper gum ridge; for ng, the back of the tongue rises to the soft palate. Both are nasal. Do not add a separate released g after ng.",
          "n韵尾舌尖抵上齿龈，ng韵尾舌后部抬向软腭，二者都经鼻腔通气；ng后不要再加一个爆破g。",
        ],
        [["陈，成。", "chén chéng", "họ Trần; họ Thành", "Chen; Cheng"]],
      ),
      p(
        ["Xác nhận họ", "Confirm a surname", "确认姓氏"],
        [
          "我姓陈，不姓成 nói họ thật và sửa họ nghe nhầm. 陈/成 cùng thanh hai; sự khác biệt không chỉ ở âm cuối mà nguyên âm cũng có thể đổi. Nghe cả âm tiết.",
          "我姓陈，不姓成 gives the correct surname and rejects the mistaken one. Both names have second tone; their vowels can also differ, so listen to the whole syllable as well as the ending.",
          "我姓陈，不姓成既报姓又纠正误听。陈、成都读二声，韵母的元音也有差别，要听整个音节。",
        ],
        [["我姓林。", "wǒ xìng lín", "tôi họ Lâm", "My surname is Lin"]],
      ),
    ],
    vocabulary: [
      ["姓", "xìng", "mang họ", "have the surname", "姓氏"],
      ["陈", "chén", "họ Trần", "Chen", "一个姓氏"],
      ["成", "chéng", "họ Thành", "Cheng", "一个姓氏"],
      ["林", "lín", "họ Lâm", "Lin", "一个姓氏"],
    ],
    questions: [
      c("安姓什么？", ["陈", "成", "林", "李"], 0, "安说我姓陈。"),
      {
        ...c(
          "听课文，同学姓什么？",
          ["林", "陈", "成", "王"],
          0,
          "最后一句是我姓林。",
        ),
        skill: "listening",
      },
      c(
        "读ng韵尾时要避免什么？",
        ["再加一个爆破g", "听整个音节", "让气流过鼻腔", "抬起舌后部"],
        0,
        "ng是鼻音韵尾，不再接一个独立爆破音。",
      ),
      t("补全安的原句：我___陈。", "姓", "姓用来说明姓氏。"),
    ],
    sound: [
      "陈，成。林，零。",
      "chén chéng lín líng",
      [
        "So sánh n và ng bằng vị trí kết thúc; không thêm g. Nghe cả thay đổi nguyên âm trong từng cặp.",
        "Compare ending positions without adding g; also listen to vowel differences in each pair.",
        "比较收尾舌位，不加g；同时听每组元音的差别。",
      ],
    ],
    write: ["glyph", ["林", "成"]],
    speak: [
      [
        "Nói họ Trần và sửa nhầm thành họ Thành.",
        "Give the surname Chen and correct a mistaken Cheng.",
        "说明姓陈，不是姓成。",
      ],
      "我姓陈，不姓成。你姓什么？",
    ],
    review: [
      "Nhớ ng được kết thúc ở đâu và vì sao không thêm g.",
      "Recall where ng ends and why no extra g is added.",
      "回想ng的收音位置，以及为什么不加g。",
    ],
    primarySkill: "listening",
  },
  {
    title: [
      "Đếm sách và chọn số lượng",
      "Counting books and choosing a quantity",
      "数书与确认数量",
    ],
    text: "安帮老师整理书。桌上原来有一本书，老师又放了两本。安数一数：一、二、三，现在有三本书。老师说：给小林两本，给我一本。安先分好，再请老师检查。老师点头说：对。安发现数数说二，放在本前面说两更自然。",
    vi: "An giúp cô xếp sách. Bàn ban đầu có một quyển, cô đặt thêm hai. An đếm một, hai, ba: giờ có ba quyển. Cô bảo đưa Lâm hai và đưa cô một. An chia xong nhờ cô kiểm tra; cô gật đầu. An nhận thấy khi đếm dùng 二, còn trước lượng từ 本 nói 两 tự nhiên hơn.",
    en: "An helps sort books. There is one on the table, and the teacher adds two. An counts one, two, three. The teacher asks An to give Lin two books and keep one for her. An divides them and asks for a check. The teacher confirms. An notices that 二 is used for counting, while 两 is more natural before the classifier 本.",
    objectives: [
      [
        "Đếm từ một đến mười và đọc số lượng sách.",
        "Count from one to ten and read quantities of books.",
        "数一到十，并说书的数量。",
      ],
      [
        "Dùng 两本 thay cho 二本 trong tình huống này.",
        "Use 两本 rather than 二本 in this context.",
        "在本场景中用两本。",
      ],
    ],
    points: [
      p(
        ["Đếm và số lượng", "Counting and quantities", "数数与数量"],
        [
          "Chuỗi đếm là 一、二、三、四、五、六、七、八、九、十. Khi nói hai quyển sách, dùng 两本书. 本 là lượng từ thường dùng cho sách.",
          "The counting sequence is 一、二、三、四、五、六、七、八、九、十. Say 两本书 for two books. 本 is a common classifier for books.",
          "数数用一、二、三、四、五、六、七、八、九、十。说书的数量用两本书，本是书的量词。",
        ],
        [["两本书。", "liǎng běn shū", "hai quyển sách", "two books"]],
      ),
      p(
        ["Kiểm tra trước khi giao", "Check before handing over", "交付前核对"],
        [
          "给小林两本 nêu người nhận trước số lượng. Đếm lại tổng và từng phần để kiểm tra đã chia đúng; chỉ dựa trên số thật trong đoạn.",
          "给小林两本 places the recipient before the quantity. Recount the total and each share to check the allocation against the passage.",
          "给小林两本先说接收者，再说数量。核对总数和每部分，按课文事实分配。",
        ],
        [
          [
            "给老师一本。",
            "gěi lǎo shī yī běn",
            "đưa cô một quyển",
            "give the teacher one book",
          ],
        ],
      ),
    ],
    vocabulary: [
      ["一", "yī", "một", "one", "数字一"],
      ["二", "èr", "hai khi đếm", "two in counting", "数数的二"],
      [
        "两",
        "liǎng",
        "hai trước lượng từ",
        "two before a classifier",
        "表示数量的二",
      ],
      ["本", "běn", "lượng từ cho sách", "classifier for books", "书的量词"],
    ],
    questions: [
      c(
        "桌上最后一共有几本书？",
        ["三本", "一本", "两本", "十本"],
        0,
        "原来一本，加两本，一共三本。",
      ),
      {
        ...c(
          "听课文，小林得到几本？",
          ["两本", "一本", "三本", "四本"],
          0,
          "老师说给小林两本。",
        ),
        skill: "listening",
      },
      c(
        "说两本书时，哪种说法更自然？",
        ["两本书", "二本书", "两书本", "本两书"],
        0,
        "本课的数量表达是数词＋量词＋名词。",
      ),
      t("给老师的是几本？请只写表示数字的汉字。", "一", "老师一本，小林两本。"),
    ],
    sound: [
      "一，二，三，四，五，六，七，八，九，十。",
      "yī èr sān sì wǔ liù qī bā jiǔ shí",
      [
        "Đọc từng số như đang đếm, giữ thanh gốc của 一 trong chuỗi số. Đừng nối toàn bộ chuỗi thành một từ.",
        "Read each number as a count, retaining the citation tone of 一 in the number sequence. Do not merge the sequence into one word.",
        "按数数逐个读，一在数列中读本调；不要把整串数连成一个词。",
      ],
    ],
    write: ["word", ["两本书", "三本书"]],
    speak: [
      [
        "Đếm đến mười rồi nói cách chia ba quyển sách.",
        "Count to ten, then explain how the three books are divided.",
        "数到十，再说三本书怎样分。",
      ],
      "一，二，三，四，五，六，七，八，九，十。给小林两本，给老师一本。",
    ],
    review: [
      "Nhớ từ nào dùng khi đếm và từ nào đứng trước 本 để nói hai quyển.",
      "Recall the word used in counting and the word used before 本 for two books.",
      "回想数数的二与两本书的两。",
    ],
  },
  {
    title: [
      "Đọc ngày và hẹn lại",
      "Reading a date and checking a plan",
      "读日期与核对安排",
    ],
    text: "安把活动日期写在卡上：六月八日。小林看了一眼，说：是六月六日吗？安指着最后两个字说：不是，是八日。两人一起看日历，找到了六月八日。小林在手机上改好日期，再读一遍。安说：对，到时候见。",
    vi: "An ghi ngày hoạt động trên thẻ: ngày 8 tháng 6. Lâm nhìn rồi hỏi ngày 6 tháng 6 à. An chỉ hai chữ cuối, nói không, ngày 8. Hai bạn xem lịch và tìm đúng ngày. Lâm sửa ngày trong điện thoại, đọc lại; An xác nhận và hẹn gặp.",
    en: "An writes the activity date on a card: June 8. Lin asks whether it is June 6. An points to the last two characters and corrects the day to the eighth. They locate June 8 on a calendar. Lin updates the phone entry and reads it back. An confirms and says they will meet then.",
    objectives: [
      [
        "Đọc ngày theo thứ tự tháng rồi ngày.",
        "Read dates with month before day.",
        "按先月后日的顺序读日期。",
      ],
      [
        "Nhận ra và sửa nhầm 六 với 八 trên thẻ.",
        "Identify and correct 六 versus 八 on a date card.",
        "发现并纠正日期卡上的六、八误读。",
      ],
    ],
    points: [
      p(
        ["Đơn vị ngày tháng", "Date units", "日期单位"],
        [
          "六月八日 là tháng sáu, ngày tám. Trong cách nói thông thường có thể dùng 八号; trên thẻ này dùng 日. Đọc cả số và đơn vị để tránh đảo ngày tháng.",
          "六月八日 is the sixth month, eighth day. 八号 is also common in speech; this card uses 日. Read each number with its unit to avoid reversing month and day.",
          "六月八日先说月份，再说日期。口语中也常说八号，这张卡写日。连着单位读，避免颠倒。",
        ],
        [["六月八日。", "liù yuè bā rì", "ngày 8 tháng 6", "June 8"]],
      ),
      p(
        ["Nhìn nét khác nhau", "Notice distinct strokes", "观察不同笔画"],
        [
          "六 và 八 khác cấu trúc, không chỉ khác số nét. Nhìn mẫu và đối chiếu trước khi đọc lại. Các hình gợi nhớ chỉ giúp phân biệt hình, không phải giải thích nguồn gốc chữ.",
          "六 and 八 have different structures, not just different stroke counts. Compare them with the models before reading back. Visual memory aids distinguish shapes; they are not claims about character origins.",
          "六、八的结构不同，不只是笔画数不同。先对照范字再复读；形状记忆法不是字源解释。",
        ],
        [["六，八。", "liù bā", "sáu; tám", "six; eight"]],
      ),
    ],
    vocabulary: [
      ["月", "yuè", "tháng", "month", "月份单位"],
      ["日", "rì", "ngày", "day", "日期单位"],
      ["六月", "liù yuè", "tháng sáu", "June", "第六个月"],
      ["日历", "rì lì", "lịch", "calendar", "查看日期的工具"],
    ],
    questions: [
      c(
        "卡上的活动日期是哪一天？",
        ["六月八日", "六月六日", "八月六日", "八月八日"],
        0,
        "卡上是六月八日。",
      ),
      {
        ...c(
          "听课文，小林把日期改在哪里？",
          ["手机上", "黑板上", "书里", "门上"],
          0,
          "小林在手机上改好日期。",
        ),
        skill: "listening",
      },
      c(
        "六月八日的第一个单位月表示什么？",
        ["月份", "小时", "人数", "星期几"],
        0,
        "月标记月份，日标记日期。",
      ),
      t(
        "补全卡片的日期：六月___日。请只写一个汉字。",
        "八",
        "不是六月六日，而是六月八日。",
      ),
    ],
    sound: [
      "六月八日。六，八。",
      "liù yuè bā rì liù bā",
      [
        "Đọc trọn ngày cùng đơn vị; tách riêng 六 và 八 khi so sánh, rồi trở lại cụm ngày.",
        "Read the full date with its units; separate 六 and 八 for comparison, then return to the date phrase.",
        "连着单位读完整日期；比较时分开读六、八，再回到日期短语。",
      ],
    ],
    write: ["word", ["六月八日", "八月六日"]],
    speak: [
      [
        "Nói ngày trên thẻ và sửa cách nghe nhầm thành ngày sáu.",
        "Give the date on the card and correct a mistaken sixth day.",
        "读出卡上的日期，纠正误听的六日。",
      ],
      "不是六月六日，是六月八日。到时候见。",
    ],
    review: [
      "Che thẻ và nhớ lại thứ tự tháng, ngày, cùng hai đơn vị.",
      "Hide the card and recall month-day order and both units.",
      "遮住卡片，回想月、日的顺序和单位。",
    ],
  },
  {
    title: [
      "Nhãn đồ dùng trong lớp",
      "Labels on classroom objects",
      "教室里的物品标签",
    ],
    text: "老师在桌上放了书本、铅笔和杯子，每样东西旁边都有标签。安先看字，再找东西。她把铅笔放在书本旁边，把杯子放远一点。老师说：请拿铅笔，不是拿杯子。安拿对了，又把三个标签读给同学听。",
    vi: "Cô đặt sách, bút chì và cốc trên bàn, cạnh mỗi vật có nhãn. An đọc chữ rồi tìm vật. Bạn đặt bút chì bên sách, để cốc xa ra. Cô yêu cầu lấy bút chì chứ không phải cốc. An lấy đúng rồi đọc ba nhãn cho bạn nghe.",
    en: "The teacher places books, a pencil and a cup on the table, with a label beside each. An reads the characters and locates each object. An puts the pencil beside the books and moves the cup farther away. The teacher requests the pencil, not the cup. An chooses correctly and reads the three labels to a classmate.",
    objectives: [
      [
        "Nối nhãn chữ với sách, bút chì và cốc.",
        "Match written labels to books, a pencil and a cup.",
        "把书本、铅笔、杯子的标签和实物对应。",
      ],
      [
        "Làm theo yêu cầu 请拿… mà không chọn vật bị phủ định.",
        "Follow 请拿… without choosing the negated object.",
        "按请拿……取物，排除被否定的物品。",
      ],
    ],
    points: [
      p(
        ["Từ hai chữ", "Two-character words", "双字词"],
        [
          "书本、铅笔、杯子 đều là từ gồm hai chữ. Luyện gõ cả từ, kiểm tra chữ được bộ gõ chọn, rồi mới xác nhận; không chỉ chấp nhận pinyin chưa chuyển thành chữ.",
          "书本、铅笔 and 杯子 are two-character words. Type the whole word, check the input method's chosen characters, then confirm; unconverted pinyin is not the completed Han word.",
          "书本、铅笔、杯子都是双字词。输入整词，核对候选汉字后再确认，不能把未转换的拼音当成汉字答案。",
        ],
        [["铅笔。", "qiān bǐ", "bút chì", "pencil"]],
      ),
      p(
        ["Nghe vật cần lấy", "Hear the requested object", "听清要取的物品"],
        [
          "请拿铅笔 yêu cầu lấy bút chì. 不是拿杯子 loại bỏ cốc. Nghe hết câu rồi chọn vật; đọc lại nhãn để tự kiểm tra.",
          "请拿铅笔 requests the pencil. 不是拿杯子 rules out the cup. Hear the whole instruction, then choose and read the label back to check.",
          "请拿铅笔要求取铅笔，不是拿杯子排除杯子。听完整句再选择，并复读标签核对。",
        ],
        [
          [
            "请拿铅笔。",
            "qǐng ná qiān bǐ",
            "hãy lấy bút chì",
            "Please take the pencil",
          ],
        ],
      ),
    ],
    vocabulary: [
      ["书本", "shū běn", "sách vở", "books", "书籍"],
      ["铅笔", "qiān bǐ", "bút chì", "pencil", "一种书写工具"],
      ["杯子", "bēi zi", "cốc", "cup", "喝水的容器"],
      ["拿", "ná", "cầm, lấy", "take", "用手取物"],
    ],
    questions: [
      c(
        "铅笔放在什么旁边？",
        ["书本", "门", "窗户", "手机"],
        0,
        "安把铅笔放在书本旁边。",
      ),
      {
        ...c(
          "听课文，老师要求拿什么？",
          ["铅笔", "杯子", "书本", "标签"],
          0,
          "请拿铅笔，不是拿杯子。",
        ),
        skill: "listening",
      },
      c(
        "输入课文里的物品名后，应先检查什么？",
        ["候选汉字是否正确", "键盘颜色", "屏幕有多大", "是否全部写英文字母"],
        0,
        "先核对候选字，再确认。",
      ),
      t(
        "写出老师要求拿的书写工具的名称，写两个汉字。",
        "铅笔",
        "老师要求拿铅笔；请转换并确认两个汉字。",
      ),
    ],
    sound: [
      "书本，铅笔，杯子。",
      "shū běn qiān bǐ bēi zi",
      [
        "Ngắt giữa ba nhãn, không tách mạnh hai chữ trong từng từ. 子 trong 杯子 đọc nhẹ.",
        "Pause between the three labels without a heavy break inside each word. 子 in 杯子 is neutral tone.",
        "三个标签之间停顿，词内不重断；杯子的子读轻声。",
      ],
    ],
    write: ["word", ["书本", "铅笔", "杯子"]],
    speak: [
      [
        "Đọc ba nhãn rồi yêu cầu bạn lấy bút chì.",
        "Read the three labels, then ask a classmate for the pencil.",
        "读三个标签，再请同学拿铅笔。",
      ],
      "书本，铅笔，杯子。请拿铅笔，谢谢。",
    ],
    review: [
      "Không nhìn nhãn, gọi tên ba đồ dùng rồi kiểm tra lại.",
      "Name the three objects without their labels, then check.",
      "不看标签说出三种物品，再核对。",
    ],
  },
  {
    title: [
      "Đọc thẻ tên và xác nhận",
      "Reading and checking a name card",
      "读姓名卡并确认",
    ],
    text: "桌上有两张姓名卡。一张写王安，另一张写李林。安想找王安，先看姓，再看名。她问同学：你是王安吗？同学说：不是，我是李林。王安在那边。安把卡交给王安，请他再检查一次。王安说：对，这是我的名字。",
    vi: "Trên bàn có hai thẻ tên: Vương An và Lý Lâm. An muốn tìm Vương An nên nhìn họ rồi tên. Bạn hỏi một người có phải Vương An không; người đó đáp mình là Lý Lâm, Vương An ở đằng kia. An đưa thẻ đúng người và nhờ kiểm tra lại; Vương An xác nhận tên của mình.",
    en: "Two name cards on a table read Wang An and Li Lin. An looks at the surname and then the given name to find Wang An. A classmate clarifies that they are Li Lin and points out Wang An. An hands over the correct card and asks for another check. Wang An confirms that the name is right.",
    objectives: [
      [
        "Tách họ và tên trên thẻ tên ngắn.",
        "Separate surname and given name on a short name card.",
        "分清短姓名卡上的姓与名。",
      ],
      [
        "Hỏi có phải đúng người và xác nhận bằng 是/不是.",
        "Check a person's identity with 是/不是.",
        "用是、不是核对身份。",
      ],
    ],
    points: [
      p(
        ["Thứ tự trong thẻ này", "Order on these cards", "本卡的姓名顺序"],
        [
          "Trong 王安 và 李林, chữ đầu là họ, chữ sau là tên. Đây là hai ví dụ tên ngắn; không suy rằng mọi họ và tên Trung Quốc đều chỉ một chữ.",
          "In 王安 and 李林, the first character is the surname and the second the given name. These are short examples; Chinese surnames and given names are not always one character each.",
          "王安、李林的第一个字是姓，第二个字是名。这只是两个短例子，不能认为所有姓和名都只有一个字。",
        ],
        [
          [
            "我姓王，叫王安。",
            "wǒ xìng wáng jiào wáng ān",
            "tôi họ Vương, tên Vương An",
            "My surname is Wang; my name is Wang An",
          ],
        ],
      ),
      p(
        ["Hỏi mà không đoán", "Ask rather than guess", "询问而不猜测"],
        [
          "你是王安吗？ là câu hỏi xác nhận. Nếu không đúng, 不是，我是李林 sửa thông tin nhẹ nhàng. Không suy danh tính thật hoặc người bản ngữ từ tên tài khoản.",
          "你是王安吗？ checks identity. 不是，我是李林 politely corrects the information. A display name does not establish a real identity or native-speaker status.",
          "你是王安吗？用来确认身份。不是，我是李林礼貌地纠正信息；账号名不能证明真实身份或母语背景。",
        ],
        [
          [
            "你是王安吗？",
            "nǐ shì wáng ān ma",
            "bạn là Vương An phải không?",
            "Are you Wang An?",
          ],
        ],
      ),
    ],
    vocabulary: [
      ["姓名", "xìng míng", "họ tên", "full name", "姓和名"],
      [
        "王安",
        "wáng ān",
        "Vương An, tên trong ví dụ",
        "Wang An, an example name",
        "示例姓名",
      ],
      [
        "李林",
        "lǐ lín",
        "Lý Lâm, tên trong ví dụ",
        "Li Lin, an example name",
        "示例姓名",
      ],
      ["名字", "míng zi", "tên", "name", "人的称呼"],
    ],
    questions: [
      c(
        "王安的姓是什么？",
        ["王", "安", "李", "林"],
        0,
        "这张卡先写姓王，再写名安。",
      ),
      {
        ...c(
          "听课文，第一个被问的同学是谁？",
          ["李林", "王安", "老师", "安的妈妈"],
          0,
          "同学回答不是，我是李林。",
        ),
        skill: "listening",
      },
      c(
        "安最后把卡交给谁？",
        ["王安", "李林", "所有人", "没有交给别人"],
        0,
        "安把王安的卡交给王安，并请他检查。",
      ),
      t(
        "根据安最后交出的那张姓名卡，只写卡上排在名之前的姓。",
        "王",
        "王是姓，安是名。",
      ),
    ],
    sound: [
      "王安。李林。你是王安吗？",
      "wáng ān lǐ lín nǐ shì wáng ān ma",
      [
        "Ngắt giữa hai tên; 吗 là thanh nhẹ. Trong ghi tên pinyin liền, Wang An có ranh giới họ/tên; chú giải dưới từng chữ phục vụ nghe đọc.",
        "Pause between names; 吗 has neutral tone. Full-name pinyin separates surname and given name; the per-character annotations here support reading.",
        "两个姓名之间停顿，吗读轻声。完整姓名拼音分写姓与名；这里逐字注音用于跟读。",
      ],
    ],
    write: ["word", ["王安", "李林", "姓名"]],
    speak: [
      [
        "Hỏi người kia có phải Vương An không rồi tự giới thiệu là Lý Lâm.",
        "Ask whether the other person is Wang An, then introduce yourself as Li Lin.",
        "问对方是不是王安，再以李林的身份自我介绍。",
      ],
      "你是王安吗？我叫李林。",
    ],
    review: [
      "Nhớ hai bước nhìn họ rồi nhìn tên để chọn đúng thẻ.",
      "Recall how checking both surname and given name helps select the card.",
      "回想怎样同时核对姓和名来选卡。",
    ],
  },
  {
    title: [
      "Trái, phải và hai chỉ dẫn",
      "Left, right and two-step directions",
      "左右与两步指令",
    ],
    text: "安想去教室，在门口问老师。老师说：先向左走，再看右边。右边第二个门就是教室。安把左和右看反了，走到办公室。她回来再问一次，先用手指方向，再往前走。这次找到教室了。安说：谢谢，我记住了。",
    vi: "An hỏi đường đến lớp. Cô nói đi trái trước, rồi nhìn bên phải; cửa thứ hai bên phải là lớp. An nhầm trái phải nên tới văn phòng. Bạn quay lại hỏi, chỉ hướng bằng tay rồi đi. Lần này tìm được lớp, An cảm ơn và nói đã nhớ.",
    en: "An asks the teacher how to reach the classroom. The teacher says to go left first, then look to the right: the second door on that side is the classroom. An confuses the directions and reaches the office. After asking again and pointing to confirm the direction, An finds the classroom and thanks the teacher.",
    objectives: [
      [
        "Phân biệt chữ 左 và 右 trong chỉ đường.",
        "Distinguish 左 and 右 in directions.",
        "在指路中分辨左、右。",
      ],
      [
        "Làm theo hai bước 先…再….",
        "Follow a two-step 先…再… instruction.",
        "执行先……再……的两步指令。",
      ],
    ],
    points: [
      p(
        ["Đọc hình chữ", "Read the character shapes", "辨认字形"],
        [
          "Nhìn mẫu 左 và 右: phần dưới 左 giống 工, phần dưới 右 là 口. Đây là mẹo nhận hình để phân biệt, không phải giải thích lịch sử tạo chữ.",
          "Compare 左 and 右: the lower part of 左 looks like 工, while the lower part of 右 is 口. This is a visual distinction, not a historical account of character formation.",
          "对照左、右：左下部像工，右下部是口。这是辨形提示，不是字源解释。",
        ],
        [["左，右。", "zuǒ yòu", "trái; phải", "left; right"]],
      ),
      p(
        ["Giữ thứ tự hành động", "Keep the action order", "保持行动顺序"],
        [
          "先向左走，再看右边 có hai bước theo thứ tự. Khi chưa chắc, chỉ hướng và hỏi lại trước khi đi; không đoán từ một chữ riêng lẻ.",
          "先向左走，再看右边 gives two actions in sequence. If unsure, point and confirm before moving rather than guessing from a single character.",
          "先向左走，再看右边规定两个动作的顺序。不确定时先指方向再确认，不只凭单字猜。",
        ],
        [
          [
            "先向左走，再看右边。",
            "xiān xiàng zuǒ zǒu zài kàn yòu biān",
            "đi trái trước, rồi nhìn bên phải",
            "Go left first, then look right",
          ],
        ],
      ),
    ],
    vocabulary: [
      ["左", "zuǒ", "trái", "left", "左方"],
      ["右", "yòu", "phải", "right", "右方"],
      ["先", "xiān", "trước tiên", "first", "在前面做"],
      ["再", "zài", "rồi, tiếp đó", "then", "之后再做"],
    ],
    questions: [
      c(
        "老师让安先往哪边走？",
        ["左边", "右边", "后面", "楼上"],
        0,
        "第一步是先向左走。",
      ),
      {
        ...c(
          "听课文，安走错到哪里？",
          ["办公室", "商店", "车站", "食堂"],
          0,
          "安把方向看反，走到办公室。",
        ),
        skill: "listening",
      },
      c(
        "右边第几个门是教室？",
        ["第二个", "第一个", "第三个", "第四个"],
        0,
        "老师说右边第二个门就是教室。",
      ),
      t("补全第一步：先向___走。写一个方向字。", "左", "先向左走，再看右边。"),
    ],
    sound: [
      "左，右。先向左走，再看右边。",
      "zuǒ yòu xiān xiàng zuǒ zǒu zài kàn yòu biān",
      [
        "Ngắt theo hai bước; 左走 là cặp thanh ba nên âm đầu đổi khi nói liền. Chú giải vẫn giữ thanh gốc.",
        "Pause between the two steps; 左走 is a third-tone pair, so the first changes in connected speech. Annotations retain citation tones.",
        "两步之间停顿；左走是两个三声，连读时前一个变调，注音仍保留本调。",
      ],
    ],
    write: ["sentence", ["请向左走。", "请看右边。"]],
    speak: [
      [
        "Chỉ hai bước đến lớp và xác nhận cửa thứ hai.",
        "Give the two steps and confirm the second door.",
        "说出两步指路，并确认第二个门。",
      ],
      "先向左走，再看右边。是第二个门，对吗？",
    ],
    review: [
      "Không nhìn mẫu, kể lại cả hai bước đúng thứ tự.",
      "Retell both steps in order without looking.",
      "不看范例，按顺序复述两个步骤。",
    ],
  },
  {
    title: [
      "Người, miệng và thành phần chữ",
      "Person, mouth and character components",
      "人与口的字形部件",
    ],
    text: "老师在黑板上写人和口，再写你和吃。她说：你左边的单人旁，和人有关；吃左边有口，可以帮助记住这个字。安先圈出部件，再读整字。老师提醒：部件能帮助记忆，但不能看见一个部件就猜出每个字的意思。安把新字记在小卡上。",
    vi: "Cô viết 人、口 rồi 你、吃 lên bảng. Cô nói bộ nhân đứng bên trái 你 liên hệ với 人; chữ 吃 có 口 bên trái giúp nhớ hình. An khoanh thành phần rồi đọc cả chữ. Cô nhắc thành phần giúp ghi nhớ nhưng không thể nhìn một bộ phận rồi đoán đúng nghĩa mọi chữ. An ghi chữ mới lên thẻ nhỏ.",
    en: "The teacher writes 人 and 口, then 你 and 吃. The person component on the left of 你 is related to 人, and the 口 on the left of 吃 can help recall its shape. An marks the components, then reads each full character. The teacher warns that a component is a memory aid, not a rule for guessing every character's meaning. An records the new characters on cards.",
    objectives: [
      [
        "Tìm 人/亻 và 口 trong những ví dụ đã học.",
        "Find 人/亻 and 口 in the taught examples.",
        "在已学例字中找人/亻、口。",
      ],
      [
        "Dùng thành phần làm mẹo nhớ thay vì suy nghĩa chắc chắn.",
        "Use components as memory aids without certain meaning guesses.",
        "用部件辅助记忆，不机械猜义。",
      ],
    ],
    points: [
      p(
        ["Dạng đứng bên trái", "The left-side form", "左侧变形"],
        [
          "人 đứng riêng đọc rén; trong 你, thành phần bên trái viết 亻 và gọi là bộ nhân đứng. Luyện hình cả chữ 你; không đọc bộ phận thay cho cả từ.",
          "人 alone is rén; in 你 its left-side component is written 亻. Practice the complete 你 character rather than reading the component as the whole word.",
          "人单独读rén；你左边写成亻，叫单人旁。练习完整的你，不把部件当整词读。",
        ],
        [["人。你。", "rén nǐ", "người; bạn", "person; you"]],
      ),
      p(
        ["Gợi nhớ có giới hạn", "A bounded memory aid", "记忆提示的边界"],
        [
          "吃 là ăn và có 口 ở bên trái; đây là liên hệ dễ nhớ cho chữ này. Cùng một thành phần xuất hiện ở nhiều chữ không có nghĩa các chữ đều đồng nghĩa hoặc đồng âm.",
          "吃 means eat and has 口 on the left, a useful memory link for this example. Sharing a component does not make all characters synonyms or homophones.",
          "吃表示吃东西，左边有口，可帮助记住此字。共同部件不代表所有字同义或同音。",
        ],
        [["我吃米饭。", "wǒ chī mǐ fàn", "tôi ăn cơm", "I eat rice"]],
      ),
    ],
    vocabulary: [
      ["人", "rén", "người", "person", "人类个体"],
      ["口", "kǒu", "miệng", "mouth", "嘴"],
      ["你", "nǐ", "bạn", "you", "称对方"],
      ["吃", "chī", "ăn", "eat", "吃东西"],
    ],
    questions: [
      c(
        "你左边的部件是什么？",
        ["单人旁", "三点水", "木字旁", "围字框"],
        0,
        "课文把你左侧的亻与人联系起来。",
      ),
      {
        ...c(
          "听课文，安先做什么，再读整字？",
          ["圈出部件", "擦黑板", "画日历", "关上书"],
          0,
          "安先圈出部件，再读整字。",
        ),
        skill: "listening",
      },
      c(
        "老师怎样看部件记忆法？",
        [
          "可以帮助记忆，但不能机械猜义",
          "能保证猜对每个字",
          "所有同部件字都同音",
          "不需要读整字",
        ],
        0,
        "部件是提示，不是确定所有意义的规则。",
      ),
      t(
        "补全例句：我___米饭。写表示动作的一个字。",
        "吃",
        "吃表示进食；例字左侧有口。",
      ),
    ],
    sound: [
      "人，口。你，吃。",
      "rén kǒu nǐ chī",
      [
        "Đọc cả chữ trong từng ví dụ; đây là ôn nhận dạng, không đọc tên bộ phận 亻 thay cho 你.",
        "Read each complete character; this reviews recognition, not substituting a component name for 你.",
        "读每个完整例字；这是辨认练习，不用部件名代替你。",
      ],
    ],
    write: ["sentence", ["我是学生。", "我吃米饭。"]],
    speak: [
      [
        "Nói bạn là học viên và bạn ăn cơm.",
        "Say you are a student and you eat rice.",
        "说自己是学生，并说吃米饭。",
      ],
      "我是学生。我吃米饭。",
    ],
    review: [
      "Vẽ lại 人 và 口, rồi tìm hai dạng trong 你 và 吃.",
      "Draw 人 and 口, then locate the components in 你 and 吃.",
      "写人、口，再在你、吃中找相应部件。",
    ],
  },
  {
    title: [
      "Khung bao và chữ miệng",
      "Enclosing frame and mouth",
      "围字框与口字",
    ],
    text: "安把回和口写得很像。老师拿出两张字卡，说：口是一个完整的字；回的外面是围字框，里面还有一个口。先看外面，再看里面。安对照字卡重写回，又找出国字的外框。老师说：手写时跟着笔顺动画练习，不要只把两个方框随便套起来。",
    vi: "An viết 回 và 口 quá giống nhau. Cô đưa hai thẻ: 口 là một chữ hoàn chỉnh; 回 có khung bao bên ngoài và 口 bên trong. Nhìn ngoài rồi nhìn trong. An đối chiếu để viết lại 回 và tìm khung ngoài của 国. Cô dặn theo hoạt ảnh thứ tự nét khi viết tay, không chỉ vẽ tùy ý hai hình vuông lồng nhau.",
    en: "An writes 回 and 口 so similarly that they are hard to distinguish. The teacher shows cards: 口 is a complete character, while 回 has an enclosing frame with a 口 inside. An compares outside and inside, rewrites 回, then identifies the outer frame in 国. The teacher asks An to follow the stroke-order animation rather than drawing arbitrary nested squares.",
    objectives: [
      [
        "Phân biệt chữ 口 với khung bao trong 回/国.",
        "Distinguish 口 from the enclosing frame in 回/国.",
        "分辨口字与回、国的围字框。",
      ],
      [
        "Theo mẫu nét của chữ hoàn chỉnh khi viết tay.",
        "Follow whole-character stroke models for handwriting.",
        "手写时跟完整字的笔顺范例。",
      ],
    ],
    points: [
      p(
        ["Nhìn cả bên trong", "Look at the inside too", "同时看内部"],
        [
          "口 là chữ miệng. Khung ngoài 回/国 thuộc thành phần bao quanh, không nên gọi mọi hình vuông là chữ 口. So sánh toàn bộ chữ và khoảng trống trong hình.",
          "口 is the mouth character. The outer structure of 回/国 is an enclosing component; not every square shape is 口. Compare the complete character and its internal space.",
          "口是口字；回、国外侧是包围部件，不能把所有方框都叫口。要比较整字和内部空间。",
        ],
        [
          [
            "口，回，国。",
            "kǒu huí guó",
            "miệng; trở về; nước",
            "mouth; return; country",
          ],
        ],
      ),
      p(
        ["Nét cuối của khung", "The frame's closing stroke", "外框的收口笔画"],
        [
          "Với 回 và 国, theo mẫu: làm phần ngoài chưa khép đáy, viết phần trong, rồi khép đáy ngoài. Mẹo này áp dụng các ví dụ này, không thay thế dữ liệu nét chuẩn của từng chữ.",
          "For 回 and 国, follow the model: begin the outer frame without its bottom closure, write the inside, then close the outer bottom. This cue applies to these examples and does not replace each character's stroke data.",
          "回、国按范例先写外框但暂不封底，再写里面，最后封外框底。这是本组提示，不能代替逐字笔顺数据。",
        ],
        [["我回家。", "wǒ huí jiā", "tôi về nhà", "I go home"]],
      ),
    ],
    vocabulary: [
      ["口", "kǒu", "miệng", "mouth", "嘴"],
      ["回", "huí", "trở về", "return", "返回"],
      ["国", "guó", "nước, quốc gia", "country", "国家"],
      ["家", "jiā", "nhà", "home", "住的地方"],
    ],
    questions: [
      c(
        "回的外框里面有什么？",
        ["一个口", "一个人", "一个木", "没有部件"],
        0,
        "回里面还有一个口。",
      ),
      {
        ...c(
          "听课文，安还找了哪个字的外框？",
          ["国", "你", "林", "八"],
          0,
          "安又找出国字的外框。",
        ),
        skill: "listening",
      },
      c(
        "练回和国时，外框的底边应该何时封上？",
        ["写完里面后", "最先单独画", "不需要写", "任意顺序都作为本课标准"],
        0,
        "按这两个字的范例，先外后内再封口。",
      ),
      t(
        "补全例句：我___家。写表示到家的动作的汉字。",
        "回",
        "回家表示返回家中。",
      ),
    ],
    sound: [
      "口，回，国。我回家。",
      "kǒu huí guó wǒ huí jiā",
      [
        "Đọc các chữ thông dụng, không đọc tên khung hiếm thành âm đoán. Chú ý 回 là thanh hai.",
        "Read the common complete characters without guessing a reading for a rare standalone frame. 回 has second tone.",
        "读常用整字，不猜读生僻的独立框形字；回读二声。",
      ],
    ],
    write: ["sentence", ["我回家。", "这是中国。"]],
    speak: [
      [
        "Đọc ba chữ rồi nói mình về nhà.",
        "Read the three characters, then say you are going home.",
        "读三个字，再说自己回家。",
      ],
      "口，回，国。我回家。",
    ],
    review: [
      "Theo lại hoạt ảnh chữ 回: khung chưa kín, bên trong, rồi khép đáy.",
      "Follow 回's animation again: open frame, inside, bottom closure.",
      "再跟回的动画：先外框未封底，再里面，最后封底。",
    ],
  },
  {
    title: [
      "Hẹn buổi nào, lúc mấy giờ",
      "Which part of the day and what time",
      "约定时段与时间",
    ],
    text: "安想和小林一起复习。小林说：明天下午三点，可以吗？安先看课表，回答：上午有课，下午三点可以。小林说：在图书馆门口见。安在手机上记好，再问：明天下午三点，图书馆门口，对吗？小林说：对，明天见。",
    vi: "An muốn ôn cùng Lâm. Lâm hẹn ba giờ chiều mai. An xem lịch học, nói buổi sáng có lớp, chiều ba giờ được. Lâm hẹn trước cửa thư viện. An ghi điện thoại rồi đọc lại đủ chiều mai, ba giờ, cửa thư viện; Lâm xác nhận và hẹn mai gặp.",
    en: "An wants to review with Lin. Lin suggests three tomorrow afternoon. An checks the timetable: there is class in the morning, but three in the afternoon works. They choose the library doorway. An records the arrangement and reads back the day, part of day, time and place. Lin confirms and says they will meet tomorrow.",
    objectives: [
      [
        "Phân biệt 上午 và 下午 trong lịch hẹn.",
        "Distinguish 上午 and 下午 in appointments.",
        "在约定中分清上午、下午。",
      ],
      [
        "Nhắc lại ngày, giờ và nơi để xác nhận.",
        "Repeat day, time and place to confirm.",
        "复述日期、时间和地点来确认。",
      ],
    ],
    points: [
      p(
        [
          "Đặt buổi trước giờ",
          "Put part of day before the hour",
          "先说时段再说时刻",
        ],
        [
          "明天下午三点 nêu ngày, buổi rồi giờ. Chỉ nói 三点 có thể chưa đủ rõ; khi hẹn, giữ cả 下午 để tránh nhầm ba giờ sáng.",
          "明天下午三点 gives day, part of day and hour. 三点 alone can be unclear; keep 下午 when arranging a meeting to avoid a three-in-the-morning interpretation.",
          "明天下午三点按日期、时段、时刻表达。只说三点可能不清楚，约定时保留下午以免误解。",
        ],
        [
          [
            "明天下午三点。",
            "míng tiān xià wǔ sān diǎn",
            "ba giờ chiều mai",
            "three tomorrow afternoon",
          ],
        ],
      ),
      p(
        ["Đọc lại cả nơi", "Read back the place too", "同时复述地点"],
        [
          "在图书馆门口见 là gặp ở cửa thư viện. Câu cuối của An kiểm tra cả thời gian và địa điểm; 对 xác nhận cả cụm, không chỉ một con số.",
          "在图书馆门口见 means meet at the library doorway. An's final question checks both time and place; 对 confirms the whole arrangement, not only a number.",
          "在图书馆门口见说明见面地点。安最后同时核对时间、地点，对确认整个约定，不只是数字。",
        ],
        [
          [
            "在图书馆门口见。",
            "zài tú shū guǎn mén kǒu jiàn",
            "gặp ở cửa thư viện",
            "Meet at the library doorway",
          ],
        ],
      ),
    ],
    vocabulary: [
      ["明天", "míng tiān", "ngày mai", "tomorrow", "今天的后一天"],
      ["上午", "shàng wǔ", "buổi sáng", "morning", "中午以前的时段"],
      ["下午", "xià wǔ", "buổi chiều", "afternoon", "中午以后的时段"],
      ["图书馆", "tú shū guǎn", "thư viện", "library", "借阅图书的地方"],
    ],
    questions: [
      c(
        "两人约定什么时候见面？",
        ["明天下午三点", "今天下午三点", "明天上午三点", "明天下午六点"],
        0,
        "最后确认的是明天下午三点。",
      ),
      {
        ...c(
          "听课文，安上午有什么安排？",
          ["有课", "买水果", "坐火车", "去医院"],
          0,
          "安说上午有课。",
        ),
        skill: "listening",
      },
      c(
        "约定的地点在哪里？",
        ["图书馆门口", "教室里面", "办公室门口", "车站外面"],
        0,
        "小林说在图书馆门口见。",
      ),
      t(
        "补全约定时段：明天___午三点。写一个汉字。",
        "下",
        "约的是下午，不是上午。",
      ),
    ],
    sound: [
      "明天下午三点。明天见。",
      "míng tiān xià wǔ sān diǎn míng tiān jiàn",
      [
        "Giữ 明天、下午、三点 thành các nhóm nghĩa; 三点 đọc rõ nhưng không bỏ từ 下午.",
        "Keep 明天, 下午 and 三点 as meaning groups; make the hour clear without omitting 下午.",
        "按明天、下午、三点分组，读清时刻但不省下午。",
      ],
    ],
    write: ["sentence", ["明天下午三点见。", "在图书馆门口见。"]],
    speak: [
      [
        "Xác nhận đầy đủ lịch hẹn trong đoạn.",
        "Confirm the full appointment from the passage.",
        "完整确认课文中的约定。",
      ],
      "明天下午三点，图书馆门口，对吗？明天见。",
    ],
    review: [
      "Nhớ ba phần bắt buộc của lịch hẹn này: ngày, giờ kèm buổi và nơi.",
      "Recall this arrangement's day, time with part of day, and place.",
      "回想本次约定的日期、带时段的时间和地点。",
    ],
  },
  {
    title: [
      "Nghe chưa rõ thì hỏi lại",
      "Asking again when speech is unclear",
      "没听清时请重说",
    ],
    text: "小林给安说教室号码，外面很吵。安只听到最后一个数字，没有马上猜。她说：不好意思，我没听清，请再说一遍。小林慢一点说：二零三。安重复：二零三，对吗？小林说：对。安把号码记好，这次没有走错。",
    vi: "Lâm nói số phòng nhưng bên ngoài rất ồn. An chỉ nghe số cuối và không đoán ngay. Bạn xin lỗi, nói nghe chưa rõ và nhờ nhắc lại. Lâm nói chậm 203, An lặp lại rồi hỏi đúng không. Lâm xác nhận. An ghi số, lần này không đi nhầm.",
    en: "Lin gives An a classroom number, but it is noisy outside. An hears only the last digit and avoids guessing. An apologizes, says the number was unclear and asks for a repeat. Lin slowly says two-zero-three. An repeats it and asks for confirmation. After Lin confirms, An records the number and reaches the right room.",
    objectives: [
      [
        "Xin nhắc lại bằng 请再说一遍.",
        "Request repetition with 请再说一遍.",
        "用请再说一遍请求重说。",
      ],
      [
        "Xác nhận số phòng theo từng chữ số.",
        "Confirm a room number digit by digit.",
        "逐位复述并确认房间号。",
      ],
    ],
    points: [
      p(
        ["Nói chưa nghe rõ", "Say it was unclear", "说明没听清"],
        [
          "我没听清 nói chưa nghe rõ, không đánh giá người kia nói sai. 请再说一遍 là yêu cầu lịch sự. Có thể thêm 请慢一点 để nhờ chậm lại.",
          "我没听清 says that you did not hear clearly rather than blaming the speaker. 请再说一遍 politely asks for repetition; add 请慢一点 to request a slower pace.",
          "我没听清说明自己没有听清，不指责对方。请再说一遍是礼貌请求，也可加请慢一点。",
        ],
        [
          [
            "请再说一遍。",
            "qǐng zài shuō yī biàn",
            "xin nói lại một lần",
            "Please say it again",
          ],
        ],
      ),
      p(
        [
          "Số hiệu khác đếm lượng",
          "Identifiers differ from quantities",
          "编号与数量不同",
        ],
        [
          "Phòng 203 ở đây đọc 二零三, từng chữ số, không đọc thành lượng hai trăm linh ba trong bài. Đọc lại đúng thứ tự và hỏi 对吗; đừng đổi 二 thành 两 trong chuỗi số hiệu.",
          "Room 203 here is 二零三, read digit by digit rather than as a quantity of two hundred and three. Keep the order and ask 对吗; do not replace 二 with 两 in this identifier.",
          "本课房号203逐位读二零三，不读成数量二百零三。按原顺序复述并问对吗，编号中的二不换成两。",
        ],
        [
          [
            "二零三，对吗？",
            "èr líng sān duì ma",
            "hai-không-ba, đúng không?",
            "Two-zero-three, right?",
          ],
        ],
      ),
    ],
    vocabulary: [
      [
        "没听清",
        "méi tīng qīng",
        "nghe chưa rõ",
        "did not hear clearly",
        "没有听清楚",
      ],
      ["再", "zài", "lại", "again", "再一次"],
      ["慢", "màn", "chậm", "slow", "速度不快"],
      ["零", "líng", "không, số 0", "zero", "数字零"],
    ],
    questions: [
      c(
        "安为什么请求重说？",
        ["外面很吵，没听清", "不喜欢教室", "想换同学", "已经全记住了"],
        0,
        "环境吵，安只听到最后一个数字。",
      ),
      {
        ...c(
          "听课文，教室号码是什么？",
          ["二零三", "三零二", "二三零", "二零四"],
          0,
          "小林慢说，安又确认二零三。",
        ),
        skill: "listening",
      },
      c(
        "哪句话能礼貌地请对方重复？",
        ["请再说一遍", "你一定说错了", "不用说了", "我不去"],
        0,
        "请再说一遍是本课请求重复的表达。",
      ),
      t(
        "课文中的教室号码，中间的数字是什么？请写汉字。",
        "零",
        "号码按二、零、三的顺序读。",
      ),
    ],
    sound: [
      "请再说一遍。二零三，对吗？",
      "qǐng zài shuō yī biàn èr líng sān duì ma",
      [
        "Trong 一遍, 一 đổi thành giọng đi lên trước thanh bốn; chú giải giữ yī là thanh gốc. Đọc số phòng từng chữ số.",
        "In 一遍, 一 rises before the fourth tone; the annotation retains citation yī. Read the room number digit by digit.",
        "一遍中一在四声前读二声，注音保留本调yī；房号逐位读。",
      ],
    ],
    write: ["sentence", ["请再说一遍。", "二零三，对吗？"]],
    speak: [
      [
        "Xin nhắc chậm lại rồi xác nhận số phòng 203.",
        "Ask for a slower repeat, then confirm room 203.",
        "请对方慢一点重说，再确认二零三。",
      ],
      "不好意思，我没听清。请再说一遍，慢一点。二零三，对吗？",
    ],
    review: [
      "Nhớ câu cần dùng thay vì đoán khi chỉ nghe được một phần.",
      "Recall what to say instead of guessing from partial speech.",
      "回想只听清一部分时怎样请求重说。",
    ],
    primarySkill: "listening",
  },
  {
    title: [
      "Tin nhắn ngắn, làm đủ bước",
      "A short message, every step",
      "读短消息，完成每一步",
    ],
    text: "安收到小林的消息：明天下午三点，在图书馆门口见。请带两本书和一支笔。安先看时间，再看地点，最后看要带的东西。她把两本书放进包里，又检查有没有笔。安回复：收到，明天下午三点见。小林说：好的，谢谢。",
    vi: "An nhận tin của Lâm: ba giờ chiều mai gặp ở cửa thư viện, mang hai quyển sách và một cây bút. An kiểm tra thời gian, nơi, rồi đồ cần mang. Bạn bỏ hai quyển sách vào túi, kiểm tra bút và đáp đã nhận, chiều mai ba giờ gặp. Lâm cảm ơn.",
    en: "An receives Lin's message: meet at the library doorway at three tomorrow afternoon and bring two books and a pen. An checks the time, then place, then required items. After packing the two books and checking for a pen, An replies that the message was received and confirms three tomorrow afternoon. Lin thanks An.",
    objectives: [
      [
        "Tìm đúng thời gian, địa điểm và đồ dùng trong tin nhắn.",
        "Find the time, place and items in a short message.",
        "从短消息中找时间、地点和物品。",
      ],
      [
        "Gõ hoặc viết câu trả lời ngắn, rồi đọc thành tiếng.",
        "Type or handwrite a short reply, then read it aloud.",
        "打字或手写简短回复，再朗读。",
      ],
    ],
    points: [
      p(
        ["Ba lượt kiểm tra", "Three checks", "分三步核对"],
        [
          "Trong tin nhắn này, lần lượt tìm thời gian, nơi gặp và đồ cần mang. Không suy thiếu thông tin: sách có số lượng 两本, bút có số lượng 一支.",
          "Check the time, meeting place and items in that order. Preserve the details: 两本 gives the book quantity and 一支 the pen quantity.",
          "依次找时间、见面地点、要带的东西。保留数量细节：书是两本，笔是一支。",
        ],
        [
          [
            "请带两本书和一支笔。",
            "qǐng dài liǎng běn shū hé yī zhī bǐ",
            "hãy mang hai quyển sách và một cây bút",
            "Please bring two books and a pen",
          ],
        ],
      ),
      p(
        ["Trả lời có xác nhận", "A confirming reply", "回复时确认"],
        [
          "收到 cho biết đã nhận tin; nhắc lại chiều mai ba giờ để người gửi kiểm tra. Luyện gõ và viết tay là hai lựa chọn riêng, không bắt buộc làm cả hai để hoàn thành bài.",
          "收到 acknowledges receipt; repeating three tomorrow afternoon lets the sender check the plan. Typing and handwriting are separate practice choices; completing both is not required to finish the lesson.",
          "收到表示已接收消息，复述明天下午三点可让对方核对。打字和手写是独立练习选择，不强制两项都做才完成本课。",
        ],
        [
          [
            "收到，明天下午三点见。",
            "shōu dào míng tiān xià wǔ sān diǎn jiàn",
            "đã nhận, ba giờ chiều mai gặp",
            "Received; see you at three tomorrow afternoon",
          ],
        ],
      ),
    ],
    vocabulary: [
      ["消息", "xiāo xi", "tin nhắn", "message", "传来的信息"],
      ["带", "dài", "mang theo", "bring", "随身携带"],
      ["支", "zhī", "lượng từ cho bút", "classifier for pens", "笔的量词"],
      ["收到", "shōu dào", "đã nhận", "received", "已经接收到"],
    ],
    questions: [
      c(
        "消息要求带几本书？",
        ["两本", "一本", "三本", "十本"],
        0,
        "原消息写请带两本书。",
      ),
      {
        ...c(
          "听课文，安回复的见面时间是什么？",
          ["明天下午三点", "今天下午三点", "明天上午三点", "明天下午五点"],
          0,
          "安回复明天下午三点见。",
        ),
        skill: "listening",
      },
      c(
        "除了书，还要带什么？",
        ["一支笔", "两个杯子", "一张票", "四个水果"],
        0,
        "消息中另一个物品是一支笔。",
      ),
      t(
        "补全安的确认回复：收___，明天下午三点见。只写一个汉字。",
        "到",
        "收到表示已经接收到消息。",
      ),
    ],
    sound: [
      "收到，明天下午三点见。",
      "shōu dào míng tiān xià wǔ sān diǎn jiàn",
      [
        "Ngắt nhẹ sau 收到, đọc rõ cả buổi và giờ. Chỉ dùng chú giải khi luyện; khi kiểm tra hãy nhớ và nghe nội dung.",
        "Pause lightly after 收到 and keep both part of day and hour clear. Use annotations for practice; recall and listen to the message during assessment.",
        "收到后轻停，读清时段和时刻。注音用于练习，测验时靠记忆与听辨。",
      ],
    ],
    write: ["sentence", ["收到，明天下午三点见。", "我带两本书和一支笔。"]],
    speak: [
      [
        "Đọc lại lịch hẹn và hai đồ dùng cần mang.",
        "Read back the arrangement and the two required items.",
        "复述约定以及要带的两种物品。",
      ],
      "明天下午三点，在图书馆门口见。我带两本书和一支笔。",
    ],
    review: [
      "Che tin nhắn rồi nêu đủ thời gian, nơi và hai đồ dùng.",
      "Hide the message and recall time, place and both items.",
      "遮住消息，说全时间、地点和两种物品。",
    ],
  },
];

export const chineseFoundationExpansionLessons = drafts.map((draft, index) =>
  buildChineseFoundation(index + 4, draft),
);
