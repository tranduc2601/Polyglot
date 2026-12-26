import type { ContentLesson } from "../../content-types.js";
import { choice, typing, point } from "../en-a1.js";
import {
  buildEnglishCandidate,
  type EnglishCandidate,
} from "./english-candidate.js";

const drafts: EnglishCandidate[] = [
  {
    title: [
      "Xin thông tin cụ thể về đơn hàng chậm",
      "Requesting an update on a late delivery",
      "询问延迟配送的具体情况",
    ],
    text: "On Monday I ordered headphones for my English practice. The shop said they were due on Wednesday, but it is now Thursday and they have not arrived. The tracking page only says that a delivery label was created. It does not say the parcel has left the warehouse. I contact the shop and give my order number. I explain the problem without saying the parcel is lost, because I do not know that. I ask, Has it left the warehouse, and when should I expect it? The agent says she needs to check with the delivery company. She promises to send an update by four this afternoon. She does not promise delivery today. I save the time of the promised update. My speaking class is on Saturday, so I also ask a friend if I can borrow headphones if the parcel is still late.",
    vi: "Thứ Hai, tôi đặt tai nghe để luyện tiếng Anh. Cửa hàng nói dự kiến giao thứ Tư nhưng giờ đã thứ Năm và hàng chưa đến. Trang theo dõi chỉ ghi đã tạo nhãn giao hàng, chưa nói kiện hàng rời kho. Tôi liên hệ cửa hàng và cung cấp mã đơn. Tôi giải thích vấn đề mà không nói kiện hàng bị mất vì chưa biết điều đó. Tôi hỏi: Hàng đã rời kho chưa và khi nào tôi có thể nhận? Nhân viên nói cần kiểm tra với bên giao hàng và hứa cập nhật trước bốn giờ chiều nay, chứ không hứa giao hôm nay. Tôi lưu giờ hẹn cập nhật. Lớp nói vào thứ Bảy nên tôi cũng hỏi bạn có thể cho mượn tai nghe nếu hàng vẫn chậm không.",
    zh: "星期一我订了练英语用的耳机。商店说预计星期三送到，但现在星期四了，货还没到。物流页面只显示已创建运单，没有说包裹已经出库。我联系商店并提供订单号，说明问题，但没有说包裹丢了，因为我并不知道。我问：包裹出库了吗？预计什么时候到？客服说需要向配送公司核实，承诺今天下午四点前回复进展，并没有承诺今天送到。我记下了回复时间。口语课在星期六，所以我也问朋友，如果包裹仍没到，能否借用耳机。",
    objectives: [
      [
        "Mô tả sự chậm trễ bằng thông tin đã xác nhận.",
        "Describe a delay using confirmed information.",
        "用已确认的信息描述延迟。",
      ],
      [
        "Hỏi tình trạng, thời gian dự kiến và mốc cập nhật cụ thể.",
        "Ask for status, an expected time and a specific update deadline.",
        "询问状态、预计时间和具体回复时限。",
      ],
    ],
    points: [
      point(
        [
          "Chưa đến khác với bị mất",
          "Not arrived is different from lost",
          "未到不等于丢失",
        ],
        [
          "Have not arrived chỉ việc đến nay chưa nhận được; không đủ để khẳng định kiện hàng bị mất.",
          "Have not arrived reports non-receipt up to now; it does not establish that the parcel is lost.",
          "Have not arrived只说明到现在还没收到，不能据此断定包裹丢失。",
        ],
        [
          [
            "The headphones have not arrived yet.",
            "Tai nghe vẫn chưa đến.",
            "耳机还没到。",
          ],
        ],
      ),
      point(
        ["Xin mốc cập nhật", "Ask for an update time", "询问回复时间"],
        [
          "Phân biệt giờ nhận thông tin với giờ giao hàng; by four là hạn muộn nhất để gửi cập nhật.",
          "Distinguish the update time from delivery time; by four gives the latest time for the update.",
          "区分回复时间和送达时间，by four表示最迟四点前更新情况。",
        ],
        [
          [
            "Could you give me an update by four?",
            "Bạn cập nhật cho tôi trước bốn giờ được không?",
            "请在四点前给我回复进展，好吗？",
          ],
        ],
      ),
    ],
    vocabulary: [
      ["due", "dự kiến đến hạn", "expected at a particular time", "预计到期的"],
      ["warehouse", "kho hàng", "a building where goods are stored", "仓库"],
      [
        "update",
        "thông tin cập nhật",
        "new information about a situation",
        "最新情况",
      ],
    ],
    questions: [
      {
        ...choice(
          "Listen. When was the delivery originally due?",
          ["Monday", "Wednesday", "Thursday", "Saturday"],
          1,
          "The shop originally said Wednesday. Thursday is the day the learner contacts it.",
        ),
        skill: "listening",
      },
      choice(
        "What does the tracking page actually confirm?",
        [
          "The parcel has been delivered",
          "A delivery label was created",
          "The parcel is lost",
          "The headphones are broken",
        ],
        1,
        "The page confirms only label creation, not dispatch or loss.",
      ),
      choice(
        "What does the agent promise by four?",
        [
          "A full refund",
          "An update",
          "Delivery at the door",
          "A new speaking class",
        ],
        1,
        "The promise concerns information by four, not delivery that day.",
      ),
      choice(
        "Why does the learner avoid saying the parcel is lost?",
        [
          "The shop has closed",
          "There is not enough evidence for that claim",
          "The headphones have arrived",
          "The tracking page confirms theft",
        ],
        1,
        "The learner knows only that the headphones are late and the page lacks dispatch confirmation.",
      ),
      choice(
        "What is the learner's backup plan for Saturday?",
        [
          "Cancel every class",
          "Borrow headphones from a friend if needed",
          "Buy a delivery company",
          "Wait at the warehouse all week",
        ],
        1,
        "A friend may lend headphones if the delayed parcel still has not arrived.",
      ),
      typing(
        "Use the noun from the agent's promise: Could you give me an ___ by four?",
        "update",
        "Update asks for new information, while delivery refers to receiving the parcel.",
      ),
    ],
    write: ["sentence", "The headphones have not arrived yet."],
    speak: [
      [
        "Nêu hàng dự kiến giao thứ Tư nhưng chưa đến, hỏi đã rời kho chưa và xin cập nhật trước bốn giờ.",
        "Explain the Wednesday delivery has not arrived, ask whether it has left the warehouse and request an update by four.",
        "说明原定星期三的货还没到，询问是否出库，并请四点前回复。",
      ],
      "My headphones were due on Wednesday, but they have not arrived. Have they left the warehouse? Could you give me an update by four?",
    ],
    sound: [
      "Could you give me an update?",
      ["kʊd", "juː", "ɡɪv", "miː", "ən", "ˈʌpdeɪt"],
      [
        "Update là danh từ sau an nên nhấn âm đầu; could dùng /ʊ/ ngắn.",
        "Update is a noun after an, with first-syllable stress; could has short /ʊ/.",
        "an后面的update是名词，重读第一音节，could用短元音/ʊ/。",
      ],
    ],
    review: [
      "Tách ba điều: thông tin đã biết, điều chưa biết và lời hứa thực sự của nhân viên.",
      "Separate what is known, what remains unknown and the agent's actual promise.",
      "区分已知信息、未知情况和客服实际承诺。",
    ],
  },
  {
    title: [
      "Thói quen trước đây và hiện tại",
      "A past habit and life now",
      "过去的习惯与现在的生活",
    ],
    text: "When I lived with my parents, my school was far from our house. I used to take the bus every morning. I used to leave home at seven because the journey took about thirty minutes. On the bus I often listened to music, but I rarely reviewed my English notes. Last year I moved near my college, and my mornings changed. Now I usually walk to class with a friend. The walk takes fifteen minutes, and we sometimes practice a short English conversation on the way. I do not need to leave so early. However, I still take the bus on very rainy days. My old bus journey was useful when I lived far away, and walking suits my present address. I tell a classmate about the change using used to for the old regular habit and now for my current routine.",
    vi: "Khi còn sống với bố mẹ, trường cách nhà tôi khá xa. Tôi thường đi xe buýt mỗi sáng và thường rời nhà lúc bảy giờ vì mất khoảng ba mươi phút di chuyển. Trên xe, tôi hay nghe nhạc nhưng ít khi ôn ghi chép tiếng Anh. Năm ngoái tôi chuyển đến gần trường cao đẳng và buổi sáng thay đổi. Giờ tôi thường đi bộ đến lớp cùng bạn. Đường đi mất mười lăm phút; đôi khi chúng tôi luyện hội thoại tiếng Anh ngắn trên đường. Tôi không cần đi sớm như trước. Tuy nhiên, ngày mưa rất to tôi vẫn đi xe buýt. Trước đây đi xe tiện khi nhà xa, còn đi bộ phù hợp chỗ ở hiện tại. Tôi kể với bạn học bằng used to cho thói quen cũ và now cho sinh hoạt hiện nay.",
    zh: "以前和父母住在一起时，学校离家很远。我过去每天早上坐公交，常常七点出门，因为路上大约要三十分钟。在车上我常听音乐，却很少复习英语笔记。去年我搬到学院附近，早上的习惯变了。现在我通常和朋友步行上课，走十五分钟，有时路上练一小段英语对话。我不用那么早出门。不过下大雨时我仍坐公交。以前住得远，公交很方便；现在的住址更适合步行。我向同学介绍这种变化，用used to说过去的常规习惯，用now说明现在的作息。",
    objectives: [
      [
        "Dùng used to cùng động từ nguyên dạng để nói thói quen cũ.",
        "Use used to with a base verb to describe an old habit.",
        "用used to加动词原形描述过去的习惯。",
      ],
      [
        "Đối chiếu với hiện tại mà không khái quát quá mức.",
        "Contrast the present without overgeneralizing.",
        "对比现在，同时避免过度概括。",
      ],
    ],
    points: [
      point(
        [
          "Used to cho việc thường làm trước đây",
          "Used to for a former habit",
          "Used to表示以前的习惯",
        ],
        [
          "Used to take nói việc lặp lại trong giai đoạn trước; sau to vẫn dùng take, không dùng took.",
          "Used to take describes a repeated former habit; use take after to, not took.",
          "Used to take说明过去经常做的事，to后用take，不用took。",
        ],
        [
          [
            "I used to take the bus every morning.",
            "Trước đây tôi thường đi xe buýt mỗi sáng.",
            "我过去每天早上坐公交。",
          ],
        ],
      ),
      point(
        ["Now và ngoại lệ", "Now and an exception", "现在的情况与例外"],
        [
          "Usually walk không có nghĩa không bao giờ đi xe; câu về ngày mưa nêu ngoại lệ rõ ràng.",
          "Usually walk does not mean never taking the bus; the rainy-day sentence gives an explicit exception.",
          "Usually walk不等于从不坐公交，雨天的句子说明了例外。",
        ],
        [
          [
            "Now I usually walk, but I still take the bus on rainy days.",
            "Giờ tôi thường đi bộ nhưng ngày mưa vẫn đi xe buýt.",
            "现在我通常步行，但雨天仍坐公交。",
          ],
        ],
      ),
    ],
    vocabulary: [
      ["habit", "thói quen", "something done regularly", "习惯"],
      [
        "journey",
        "chuyến đi; quãng di chuyển",
        "travel from one place to another",
        "路程",
      ],
      ["usually", "thường", "in most cases, though not always", "通常"],
    ],
    questions: [
      {
        ...choice(
          "Listen. How long did the old bus journey take?",
          ["Five minutes", "Fifteen minutes", "Thirty minutes", "An hour"],
          2,
          "The old bus journey took about thirty minutes. The present walk takes fifteen.",
        ),
        skill: "listening",
      },
      choice(
        "What changed last year?",
        [
          "The school became a bus station",
          "The parents moved into the college",
          "The speaker moved near the college",
          "The speaker stopped studying English",
        ],
        2,
        "Moving near the college made walking a practical current routine.",
      ),
      choice(
        "Which sentence correctly describes the old habit?",
        [
          "I used to took the bus.",
          "I use took the bus.",
          "I used to take the bus.",
          "I used take to the bus.",
        ],
        2,
        "Used to is followed by the base verb take.",
      ),
      choice(
        "Does the speaker never use the bus now?",
        [
          "Yes, the passage says never",
          "Yes, every bus has closed",
          "No, the speaker still uses it on very rainy days",
          "No, the speaker now uses it every morning",
        ],
        2,
        "The stated exception is very rainy days; usually walking is not the same as always walking.",
      ),
      choice(
        "How is the present journey sometimes used for English?",
        [
          "By buying a new bus",
          "By writing on the road",
          "By practicing conversation with a friend",
          "By repeating the entire textbook",
        ],
        2,
        "The speaker and a friend sometimes practice a short conversation while walking.",
      ),
      typing(
        "Use the travel verb from the passage: I used to ___ the bus every morning.",
        "take",
        "Use the base form take after used to.",
      ),
    ],
    write: ["sentence", "I used to take the bus."],
    speak: [
      [
        "Đối chiếu việc trước đây đi xe buýt với nay thường đi bộ, và nêu ngoại lệ ngày mưa.",
        "Contrast the old bus habit with usually walking now, and include the rainy-day exception.",
        "对比过去坐公交和现在通常步行的习惯，并说明雨天的例外。",
      ],
      "I used to take the bus when I lived far from school. Now I usually walk because college is near. I still take the bus on rainy days.",
    ],
    sound: [
      "I used to take the bus.",
      ["aɪ", "juːst", "tə", "teɪk", "ðə", "bʌs"],
      [
        "Trong used to chỉ thói quen, âm cuối used đọc /t/ và to thường đọc nhẹ.",
        "In habitual used to, used ends in /t/ and to is usually weak.",
        "表示习惯的used to中，used词尾读/t/，to通常弱读。",
      ],
    ],
    review: [
      "Nói một thói quen cũ, tình trạng hiện nay và một ngoại lệ nếu có.",
      "State one former habit, the current situation and an exception if relevant.",
      "说出一个过去习惯、现在情况和适用的例外。",
    ],
  },
  {
    title: [
      "Hướng dẫn dùng đèn đọc sách",
      "Explaining a reading lamp's controls",
      "说明阅读灯的操作方法",
    ],
    text: "Sam brings a small reading lamp to our study room. The instruction card describes one control button. When the lamp is off, press the button once to turn it on at low brightness. Press briefly again for medium brightness and once more for high brightness. After high, another brief press returns to low. To turn the lamp off, hold the button for two seconds. Sam holds the button when he wants a brighter light, and the lamp turns off. He thinks it is broken. We read the card together and notice the difference between press briefly and hold. I turn it on, show him the three brightness levels and then turn it off with a long press. Sam repeats the steps in his own words before trying again. This time he uses short presses to choose medium brightness for reading his notes.",
    vi: "Sam mang một đèn đọc sách nhỏ vào phòng học. Thẻ hướng dẫn mô tả một nút điều khiển. Khi đèn tắt, nhấn một lần để bật ở mức sáng thấp. Nhấn nhanh lần nữa để chuyển mức vừa, rồi thêm lần nữa để lên mức cao. Sau mức cao, nhấn nhanh sẽ về mức thấp. Muốn tắt, giữ nút hai giây. Sam muốn đèn sáng hơn nhưng lại giữ nút nên đèn tắt. Bạn ấy nghĩ đèn hỏng. Chúng tôi cùng đọc thẻ và nhận ra khác biệt giữa nhấn nhanh với giữ. Tôi bật đèn, cho bạn ấy xem ba mức rồi tắt bằng cách nhấn giữ. Sam nhắc lại các bước bằng lời của mình trước khi thử lại. Lần này bạn ấy nhấn nhanh để chọn mức vừa và đọc ghi chép.",
    zh: "萨姆把一盏小阅读灯带到自习室。说明卡介绍了唯一的控制按钮。灯关着时，按一下会以低亮度开灯；再短按一下变为中亮度，再按一次是高亮度；高亮度后再短按会回到低亮度。关灯要按住按钮两秒。萨姆想调亮，却一直按着按钮，灯就关了。他以为灯坏了。我们一起读说明卡，发现短按与按住的区别。我开灯演示三种亮度，再长按关灯。萨姆先用自己的话复述步骤，再试一次。这次他通过短按选择中亮度，读自己的笔记。",
    objectives: [
      [
        "Giải thích các bước điều khiển từ một hướng dẫn cụ thể.",
        "Explain control steps from a particular instruction card.",
        "根据具体说明卡解释操作步骤。",
      ],
      [
        "Phân biệt hành động ngắn với hành động có thời lượng.",
        "Distinguish a brief action from an action held for a duration.",
        "区分短暂动作与持续一定时间的动作。",
      ],
    ],
    points: [
      point(
        ["Press và hold", "Press and hold", "按一下与按住"],
        [
          "Press briefly là nhấn nhanh rồi thả; hold for two seconds là giữ nút trong khoảng thời gian nêu ra.",
          "Press briefly means press and release quickly; hold for two seconds keeps the button down for that duration.",
          "Press briefly是快按后松开，hold for two seconds是按住两秒。",
        ],
        [
          [
            "Press briefly to change the brightness. Hold for two seconds to turn it off.",
            "Nhấn nhanh để đổi độ sáng. Giữ hai giây để tắt.",
            "短按调亮度，按住两秒关灯。",
          ],
        ],
      ),
      point(
        ["Đọc cả chu trình", "Read the whole sequence", "读完整个循环顺序"],
        [
          "Hướng dẫn này có ba mức theo vòng thấp, vừa, cao rồi trở lại thấp; không suy rằng lần nhấn sau mức cao sẽ tắt.",
          "This card cycles low, medium, high and back to low; do not assume a press after high switches the lamp off.",
          "这张说明卡的顺序是低、中、高、再回到低，不应假定高亮度后再按就关灯。",
        ],
        [
          [
            "After high brightness, a short press returns to low.",
            "Sau mức cao, nhấn nhanh sẽ trở lại mức thấp.",
            "高亮度后短按会回到低亮度。",
          ],
        ],
      ),
    ],
    vocabulary: [
      ["brightness", "độ sáng", "how much light something produces", "亮度"],
      ["briefly", "trong chốc lát; nhanh", "for only a short time", "短暂地"],
      ["hold", "giữ", "keep something in a position", "按住；保持"],
    ],
    questions: [
      {
        ...choice(
          "Listen. How do you turn this lamp off?",
          [
            "Press once briefly",
            "Press three times quickly",
            "Leave it at high brightness",
            "Hold the button for two seconds",
          ],
          3,
          "The instruction card says to hold the button for two seconds to switch it off.",
        ),
        skill: "listening",
      },
      choice(
        "What happens after a short press at high brightness?",
        [
          "The lamp breaks",
          "It turns off immediately",
          "It starts a timer",
          "It returns to low brightness",
        ],
        3,
        "The card describes a cycle that returns from high to low.",
      ),
      choice(
        "Why does the lamp turn off when Sam wants more light?",
        [
          "There is no control button",
          "Every lamp uses the same controls",
          "The card says to hold for brighter light",
          "He holds instead of pressing briefly",
        ],
        3,
        "Holding activates this lamp's off command, while short presses change its brightness.",
      ),
      choice(
        "What does Sam do before trying again?",
        [
          "Throws the lamp away",
          "Ignores the card",
          "Changes the room's windows",
          "Repeats the steps in his own words",
        ],
        3,
        "Repeating the sequence helps him check the difference between the two actions.",
      ),
      choice(
        "Which action from the off state gives low brightness?",
        [
          "A long press only",
          "Three long presses",
          "Removing the button",
          "One short press",
        ],
        3,
        "The first brief press from off turns the lamp on at low brightness.",
      ),
      typing(
        "Complete: ___ the button for two seconds to turn it off.",
        "Hold",
        "Hold describes keeping the button pressed, rather than a quick press and release.",
      ),
    ],
    write: ["sentence", "Hold the button for two seconds."],
    speak: [
      [
        "Giải thích cách bật, đổi mức sáng bằng nhấn nhanh và tắt bằng giữ hai giây.",
        "Explain how to turn it on, change brightness with short presses and switch it off by holding for two seconds.",
        "说明如何开灯、短按调亮度、按住两秒关灯。",
      ],
      "Press once to turn the lamp on. Use short presses to change brightness. After high, it returns to low. Hold for two seconds to turn it off.",
    ],
    sound: [
      "Press the button once.",
      ["prɛs", "ðə", "ˈbʌtən", "wʌns"],
      [
        "Press bắt đầu bằng cụm /pr/; once kết thúc bằng /ns/.",
        "Press starts with /pr/; once ends with /ns/.",
        "press以/pr/开头，once以/ns/结尾。",
      ],
    ],
    review: [
      "Giải thích vì sao nhấn giữ không làm đèn sáng hơn trong hướng dẫn này.",
      "Explain why holding the button does not increase brightness in this card's instructions.",
      "解释为什么按照这张说明卡，按住按钮不会让灯变亮。",
    ],
  },
  {
    title: [
      "Đổi chuyến theo thông báo tàu",
      "Choosing a connection after a train notice",
      "根据列车变更通知选择换乘",
    ],
    text: "I am traveling to a language workshop and need to change trains at Central. My first train was due there at ten ten, and my original connection leaves at ten twenty-five. A new notice says my first train will arrive at ten thirty-five on platform five. I will miss the original connection. The notice lists two later trains toward the workshop town: ten forty-five from platform seven and eleven from platform three. A station map says the walk from platform five to seven takes fifteen minutes, but the walk to platform three takes ten minutes. Passengers must reach their platform five minutes before departure. The ten forty-five train looks earlier, but I cannot get there in time. I choose the eleven o'clock train. I tell my workshop partner that I will arrive later and check the station board again when my first train reaches Central.",
    vi: "Tôi đi dự một buổi học ngôn ngữ và cần đổi tàu ở Central. Tàu đầu dự kiến đến lúc mười giờ mười, chuyến nối ban đầu rời lúc mười giờ hai mươi lăm. Thông báo mới nói tàu đầu sẽ đến lúc mười giờ ba mươi lăm ở sân ga năm nên tôi sẽ lỡ chuyến nối. Có hai chuyến sau đi về thị trấn tổ chức buổi học: mười giờ bốn mươi lăm ở sân ga bảy và mười một giờ ở sân ga ba. Bản đồ cho biết đi từ sân ga năm sang bảy mất mười lăm phút, còn sang ba mất mười phút. Hành khách phải đến sân ga trước giờ chạy năm phút. Chuyến mười giờ bốn mươi lăm có vẻ sớm hơn nhưng tôi không kịp đến. Tôi chọn chuyến mười một giờ, báo bạn học mình đến muộn và kiểm tra bảng ga lần nữa khi tàu đầu tới Central.",
    zh: "我去参加语言工作坊，需要在Central换乘。第一班车原定十点十分到，原来的接驳车十点二十五分开。新通知说第一班车改为十点三十五分到五号站台，我会错过原来的接驳车。通知列出两班去工作坊所在城镇的后续车：七号站台十点四十五分，三号站台十一点。站内地图说从五号走到七号要十五分钟，到三号要十分钟。乘客必须在开车前五分钟到达站台。十点四十五分那班看起来更早，但我来不及走到那里。我选择十一点那班，告诉同伴会晚到，并在第一班车到达Central后再次查看车站信息板。",
    objectives: [
      [
        "Kết hợp giờ đến mới với thời gian chuyển sân ga.",
        "Combine a revised arrival time with platform transfer time.",
        "结合新到达时间和换站台所需时间。",
      ],
      [
        "Chọn chuyến khả thi thay vì chỉ nhìn giờ chạy sớm nhất.",
        "Choose a feasible connection rather than only the earliest departure.",
        "选择赶得上的车，而不只看最早发车时间。",
      ],
    ],
    points: [
      point(
        ["Arrival và departure", "Arrival and departure", "到达与发车"],
        [
          "Arrival là giờ tàu đến; departure là giờ tàu rời ga. Cần đối chiếu cả hai khi đổi chuyến.",
          "Arrival is when a train reaches a station; departure is when it leaves. Compare both for a connection.",
          "Arrival是到达时间，departure是发车时间，换乘时两者都要对照。",
        ],
        [
          [
            "The first train arrives at ten thirty-five. The next train leaves at eleven.",
            "Tàu đầu đến lúc mười giờ ba mươi lăm. Tàu tiếp theo đi lúc mười một giờ.",
            "第一班十点三十五分到，下一班十一点开。",
          ],
        ],
      ),
      point(
        [
          "Tính cả thời gian chuyển",
          "Include the transfer time",
          "算上换乘所需时间",
        ],
        [
          "Phải cộng thời gian đi bộ và tính mốc đến sân ga sớm năm phút theo thông báo này.",
          "Include walking time and this notice's requirement to reach the platform five minutes early.",
          "需要加上步行时间，并考虑这份通知要求提前五分钟到站台。",
        ],
        [
          [
            "I need ten minutes to reach platform three.",
            "Tôi cần mười phút để tới sân ga ba.",
            "我需要十分钟走到三号站台。",
          ],
        ],
      ),
    ],
    vocabulary: [
      [
        "connection",
        "chuyến nối; chuyến chuyển tiếp",
        "a later service taken after changing from another",
        "接驳班次",
      ],
      [
        "platform",
        "sân ga",
        "the place beside tracks where passengers board",
        "站台",
      ],
      [
        "departure",
        "sự khởi hành; giờ rời ga",
        "the act or time of leaving",
        "发车；出发",
      ],
    ],
    questions: [
      {
        ...choice(
          "Listen. What is the revised arrival time at Central?",
          ["Ten thirty-five", "Ten ten", "Ten twenty-five", "Eleven"],
          0,
          "The new notice moves the first train's arrival from ten ten to ten thirty-five.",
        ),
        skill: "listening",
      },
      choice(
        "Why will the original connection be missed?",
        [
          "It leaves before the first train now arrives",
          "It uses platform five",
          "The workshop is at ten ten",
          "It is the last train of the day",
        ],
        0,
        "The original departure at ten twenty-five is earlier than the revised ten thirty-five arrival.",
      ),
      choice(
        "Why is the ten forty-five connection not feasible?",
        [
          "The fifteen-minute walk is too long for its boarding deadline",
          "It goes to a different country",
          "Its platform is closed all day",
          "The first train arrives at eleven",
        ],
        0,
        "Arriving at ten thirty-five and walking fifteen minutes reaches platform seven at ten fifty, after even its departure.",
      ),
      choice(
        "Which later train does the speaker choose?",
        [
          "Eleven from platform three",
          "Ten twenty-five from the original platform",
          "Ten forty-five from platform seven",
          "Ten ten from platform five",
        ],
        0,
        "The walk to platform three takes ten minutes, leaving time before the eleven o'clock departure.",
      ),
      choice(
        "What does the speaker plan to do at Central?",
        [
          "Check the board again for current information",
          "Assume no further changes are possible",
          "Walk to every platform",
          "Ignore the workshop partner",
        ],
        0,
        "The speaker plans to check the board again rather than treating the earlier notice as permanently current.",
      ),
      typing(
        "Write the platform number in words: The eleven o'clock train leaves from platform ___.",
        "three",
        "The later feasible connection is at eleven from platform three.",
      ),
    ],
    write: ["sentence", "I will take the eleven o'clock train."],
    speak: [
      [
        "Nói tàu đầu đến muộn, không kịp chuyến nối sớm và chọn chuyến mười một giờ ở sân ga ba.",
        "Explain the first train is late, the earlier connection is not feasible and you will take the eleven o'clock train from platform three.",
        "说明第一班晚点、赶不上较早的接驳车，将坐三号站台十一点的车。",
      ],
      "My first train arrives at ten thirty-five. I cannot reach the earlier connection in time. I will take the eleven o'clock train from platform three and check the board again.",
    ],
    sound: [
      "The train leaves from platform three.",
      ["ðə", "treɪn", "liːvz", "frəm", "ˈplætfɔrm", "θriː"],
      [
        "Three bắt đầu bằng /θ/ không rung thanh; the bắt đầu bằng /ð/ có rung thanh.",
        "Three begins with voiceless /θ/, while the begins with voiced /ð/.",
        "three以清辅音/θ/开头，the以浊辅音/ð/开头。",
      ],
    ],
    review: [
      "Đối chiếu giờ đến, thời gian đi bộ và hạn tới sân ga để giải thích lựa chọn.",
      "Compare arrival, walking time and platform deadline to explain the choice.",
      "对照到达时间、步行时间和到站台期限，解释选择。",
    ],
  },
  {
    title: [
      "Hỏi đúng chỗ chưa hiểu",
      "Asking a precise learning question",
      "准确地提出学习问题",
    ],
    text: "During an English review, I choose the wrong time word in a sentence. The exercise says, I have waited here for two hours, but I choose since instead of for. At first I send my teacher a message saying only, I do not understand. She asks which sentence and which part are difficult. I send the full sentence, name the two choices and explain that I understand the waiting action. My problem is the time phrase. I ask, Why do we use for with two hours instead of since? The teacher explains that for introduces a length of time, while since introduces a starting point, such as nine o'clock. I write one example with each word. Then I try a new question without looking at the answer. Giving the sentence and the exact difficulty helps the teacher respond to my real problem instead of guessing what I mean.",
    vi: "Trong buổi ôn tiếng Anh, tôi chọn sai từ chỉ thời gian. Bài có câu I have waited here for two hours nhưng tôi chọn since thay vì for. Ban đầu tôi chỉ nhắn giáo viên rằng mình không hiểu. Cô hỏi câu nào và phần nào gây khó. Tôi gửi cả câu, nêu hai lựa chọn và giải thích đã hiểu hành động chờ; vấn đề là cụm thời gian. Tôi hỏi: Vì sao dùng for với two hours thay vì since? Cô giải thích for nêu một khoảng thời gian, còn since nêu mốc bắt đầu như chín giờ. Tôi viết mỗi từ một ví dụ rồi thử câu mới mà không nhìn đáp án. Việc đưa câu và chỗ vướng cụ thể giúp giáo viên trả lời đúng vấn đề thay vì đoán ý tôi.",
    zh: "英语复习时，我选错了句子中的时间词。题目是I have waited here for two hours，但我选了since而不是for。一开始我只给老师发：我不明白。老师问是哪一句、哪一部分难。我发出完整句子，说明两个选项，并解释自己明白等待这个动作，不懂的是时间短语。我问：为什么two hours前用for而不是since？老师解释，for后接一段时间，since后接起始时间，例如九点。我分别写了一个例句，再不看答案尝试新题。提供句子和确切难点，能让老师回答真正的问题，而不用猜我的意思。",
    objectives: [
      [
        "Trích đúng câu và nêu phần gây khó khi xin trợ giúp.",
        "Quote the sentence and identify the difficult part when requesting help.",
        "求助时引用原句并指出具体难点。",
      ],
      [
        "Phân biệt khoảng thời gian với mốc bắt đầu trong ví dụ.",
        "Distinguish a duration from a starting point in the examples.",
        "在例句中区分时长与起始时间。",
      ],
    ],
    points: [
      point(
        ["Câu hỏi có ngữ cảnh", "A question with context", "提供语境的问题"],
        [
          "Nêu câu đầy đủ, lựa chọn đã thử và phần chưa hiểu để người hỗ trợ không phải đoán.",
          "Give the full sentence, the choice you tried and the exact difficulty so the helper need not guess.",
          "说明完整句子、试过的选项和确切难点，让帮助者不必猜测。",
        ],
        [
          [
            "I understand waited, but why is for correct here?",
            "Tôi hiểu waited, nhưng vì sao for đúng ở đây?",
            "我明白waited，但这里为什么用for？",
          ],
        ],
      ),
      point(
        [
          "For với khoảng, since với mốc",
          "For with duration, since with a starting point",
          "For接时长，since接起点",
        ],
        [
          "Trong các câu hiện tại hoàn thành này, two hours là khoảng thời gian nên dùng for; nine o'clock là mốc nên dùng since.",
          "In these present-perfect examples, two hours is a duration with for; nine o'clock is a starting point with since.",
          "在这些现在完成时例句中，two hours是时长，用for；nine o'clock是起点，用since。",
        ],
        [
          [
            "I have waited for two hours. I have waited since nine o'clock.",
            "Tôi đã chờ hai giờ. Tôi đã chờ từ chín giờ.",
            "我已经等了两小时。我从九点就开始等了。",
          ],
        ],
      ),
    ],
    vocabulary: [
      ["duration", "khoảng thời gian", "how long something lasts", "持续时间"],
      [
        "starting point",
        "mốc bắt đầu",
        "the time when something begins",
        "起始时间",
      ],
      ["specific", "cụ thể", "clear and exact rather than general", "具体的"],
    ],
    questions: [
      {
        ...choice(
          "Listen. Which part causes the learner's difficulty?",
          [
            "The teacher's name",
            "The waiting action",
            "The spelling of English",
            "The time phrase with for or since",
          ],
          3,
          "The learner understands the action and identifies the time phrase as the problem.",
        ),
        skill: "listening",
      },
      choice(
        "Why is the first message hard to answer precisely?",
        [
          "It contains too many examples",
          "It already explains the grammar",
          "It names both choices",
          "It does not identify a sentence or difficult part",
        ],
        3,
        "I do not understand alone leaves the teacher without the sentence and the exact issue.",
      ),
      choice(
        "Why does two hours take for in the example?",
        [
          "It is a place",
          "It names a person",
          "It is the start time",
          "It gives a length of time",
        ],
        3,
        "Two hours tells how long the waiting lasts, so it is a duration.",
      ),
      choice(
        "Which phrase gives a starting point?",
        [
          "For two hours",
          "For ten minutes",
          "For a long time",
          "Since nine o'clock",
        ],
        3,
        "Nine o'clock identifies when the waiting began, unlike a length of time.",
      ),
      choice(
        "How does the learner check understanding afterward?",
        [
          "By memorizing only the answer letter",
          "By asking an unrelated question",
          "By never looking at the sentence again",
          "By writing examples and attempting a new question",
        ],
        3,
        "The learner applies the explanation to examples and a new question without the answer visible.",
      ),
      typing(
        "Complete with for or since: I have waited ___ two hours.",
        "for",
        "For introduces the duration two hours in this sentence.",
      ),
    ],
    write: ["sentence", "I have waited for two hours."],
    speak: [
      [
        "Nêu câu đang học, giải thích hiểu hành động nhưng chưa hiểu từ chỉ thời gian, rồi hỏi vì sao dùng for.",
        "Name the sentence, explain that the action is clear but the time word is not, and ask why for is used.",
        "说明正在学的句子，解释已懂动作但不懂时间词，再问为什么用for。",
      ],
      "I understand the action, but I am confused about the time word. Why do we use for with two hours instead of since?",
    ],
    sound: [
      "I have waited for two hours.",
      ["aɪ", "hæv", "ˈweɪtɪd", "fɔr", "tuː", "aʊɚz"],
      [
        "Waited có thêm âm tiết /ɪd/ sau /t/; chữ h trong hours không phát âm.",
        "Waited adds a syllable /ɪd/ after /t/; the h in hours is silent.",
        "waited在/t/后增加/ɪd/音节，hours中的h不发音。",
      ],
    ],
    review: [
      "Tạo câu hỏi trợ giúp có câu gốc và chỗ vướng cụ thể, rồi đưa một ví dụ for và một ví dụ since.",
      "Make a help request containing the sentence and exact difficulty, then give one for and one since example.",
      "提出包含原句和确切难点的求助问题，再各举一个for和since的例子。",
    ],
  },
  {
    title: [
      "Một lời hứa có điều kiện",
      "A conditional promise for a shared task",
      "共同任务中的有条件承诺",
    ],
    text: "Sam and I are preparing a short presentation for our English club. He is writing the notes, and I am checking the language. I am free between six and seven this evening, but I have another plan afterward. I tell him, If you send all the notes by six, I will check them tonight. If they arrive later, I will check them tomorrow. Sam agrees. At five forty-five he sends an unfinished file with one paragraph missing. I explain that I need the complete notes to check how the ideas connect. He adds the last paragraph and sends the full file at five fifty-five. Now the condition is met, so I check it that evening. We both understand that my promise depended on receiving the complete file on time. It was not a promise to check any unfinished material immediately, and it did not include making all the presentation slides.",
    vi: "Sam và tôi chuẩn bị một bài thuyết trình ngắn cho câu lạc bộ tiếng Anh. Bạn ấy viết ghi chú, còn tôi kiểm tra ngôn ngữ. Tối nay tôi rảnh từ sáu đến bảy giờ nhưng sau đó có việc khác. Tôi nói: Nếu bạn gửi đủ ghi chú trước sáu giờ, tối nay tôi sẽ kiểm tra. Nếu gửi muộn hơn, tôi kiểm tra vào ngày mai. Sam đồng ý. Lúc năm giờ bốn mươi lăm, bạn ấy gửi tệp chưa xong, thiếu một đoạn. Tôi giải thích cần bản đầy đủ để kiểm tra sự liên kết giữa các ý. Sam thêm đoạn cuối và gửi đủ lúc năm giờ năm mươi lăm. Điều kiện được đáp ứng nên tôi kiểm tra tối đó. Cả hai hiểu lời hứa phụ thuộc vào việc nhận đủ tệp đúng hạn, không phải kiểm tra ngay mọi bản dở dang hay làm toàn bộ trang trình chiếu.",
    zh: "萨姆和我为英语俱乐部准备一个简短展示。他写讲稿，我检查语言。我今晚六点到七点有空，之后另有安排。我告诉他：如果六点前把完整讲稿发来，我今晚就检查；晚于六点的话，明天检查。萨姆同意了。五点四十五分他发来一个缺少一段的未完成文件。我解释需要完整讲稿才能检查观点之间的联系。他补好最后一段，五点五十五分发来完整版。条件满足了，我当晚检查。我们都明白，承诺以按时收到完整文件为条件，并不是答应立即检查任何未完成材料，也不包括制作所有演示幻灯片。",
    objectives: [
      [
        "Nêu điều kiện và kết quả hứa làm bằng if.",
        "State a condition and a promised result using if.",
        "用if说明条件和承诺的结果。",
      ],
      [
        "Xác định cả thời hạn lẫn phạm vi của một lời hứa.",
        "Identify both the deadline and scope of a promise.",
        "识别承诺的期限与范围。",
      ],
    ],
    points: [
      point(
        [
          "If cộng hiện tại, kết quả dùng will",
          "Present form after if, will in the result",
          "If后用现在形式，结果用will",
        ],
        [
          "Trong mẫu điều kiện tương lai này, dùng send sau if; will check nêu việc sẽ làm nếu điều kiện đúng.",
          "In this future-condition pattern, use send after if; will check states the result if that condition is met.",
          "在这个未来条件句型中，if后用send，will check表示满足条件后的行动。",
        ],
        [
          [
            "If you send it by six, I will check it tonight.",
            "Nếu bạn gửi trước sáu giờ, tối nay tôi sẽ kiểm tra.",
            "如果六点前发来，我今晚会检查。",
          ],
        ],
      ),
      point(
        ["Đủ nội dung và đúng hạn", "Complete and on time", "完整且按时"],
        [
          "All the notes và by six là hai phần của điều kiện; gửi sớm nhưng còn thiếu chưa đáp ứng đủ.",
          "All the notes and by six are both part of the condition; an early incomplete file does not meet it.",
          "All the notes和by six都是条件的一部分，虽提早发来但不完整也不算满足。",
        ],
        [
          [
            "Please send the complete file by six.",
            "Vui lòng gửi tệp đầy đủ trước sáu giờ.",
            "请在六点前发送完整文件。",
          ],
        ],
      ),
    ],
    vocabulary: [
      [
        "condition",
        "điều kiện",
        "something that must be true for a result to apply",
        "条件",
      ],
      [
        "complete",
        "đầy đủ; hoàn chỉnh",
        "having all necessary parts",
        "完整的",
      ],
      [
        "presentation",
        "bài thuyết trình",
        "a talk or display of information for others",
        "展示；演讲",
      ],
    ],
    questions: [
      {
        ...choice(
          "Listen. By what time must the complete notes arrive for checking tonight?",
          ["Six", "Seven", "Five forty-five", "Tomorrow morning"],
          0,
          "The promise requires all notes by six. Seven is when the speaker's free period ends.",
        ),
        skill: "listening",
      },
      choice(
        "Why does the first file not fully meet the condition?",
        [
          "It is missing one paragraph",
          "It arrives after seven",
          "It contains all the slides",
          "It is sent tomorrow",
        ],
        0,
        "The first file is early enough but incomplete; both timing and completeness matter.",
      ),
      choice(
        "Why is the full file checked that evening?",
        [
          "It arrives complete at five fifty-five",
          "Any file always gets immediate checking",
          "The speaker cancels every other plan",
          "The condition is removed",
        ],
        0,
        "The complete version arrives before six, meeting the agreed condition.",
      ),
      choice(
        "What would happen if the notes arrived after six?",
        [
          "They would be checked tomorrow",
          "They would automatically be deleted",
          "The slides would be made at once",
          "They would count as arriving before six",
        ],
        0,
        "The speaker explicitly offers checking tomorrow for later arrival.",
      ),
      choice(
        "What is outside the promised task?",
        [
          "Making all the presentation slides",
          "Checking the language of complete notes",
          "Receiving the full file",
          "Reading the completed ideas",
        ],
        0,
        "The promise covers language checking, not making every slide.",
      ),
      typing(
        "Complete: If you ___ it by six, I will check it tonight.",
        "send",
        "Use the present form send in this if clause.",
      ),
    ],
    write: ["sentence", "If you send it, I will check it."],
    speak: [
      [
        "Hứa kiểm tra ghi chú tối nay nếu nhận đủ trước sáu giờ; nếu muộn, chuyển sang ngày mai.",
        "Promise to check the notes tonight if the complete file arrives by six; otherwise offer tomorrow.",
        "承诺六点前收到完整讲稿就今晚检查，否则明天检查。",
      ],
      "If you send all the notes by six, I will check them tonight. If they arrive later, I will check them tomorrow.",
    ],
    sound: [
      "If you send it, I will check it.",
      ["ɪf", "juː", "sɛnd", "ɪt", "aɪ", "wɪl", "tʃɛk", "ɪt"],
      [
        "Ngắt nhẹ giữa điều kiện và kết quả; check bắt đầu bằng /tʃ/, không phải chỉ /ʃ/.",
        "Pause lightly between condition and result; check starts with /tʃ/, not just /ʃ/.",
        "条件与结果之间稍作停顿，check词首是/tʃ/，不是单独的/ʃ/。",
      ],
    ],
    review: [
      "Nhớ lại hai phần của điều kiện, việc được hứa làm và phương án nếu gửi muộn.",
      "Recall both parts of the condition, the promised task and the alternative for late arrival.",
      "回忆条件的两部分、承诺的任务以及晚发时的安排。",
    ],
  },
  {
    title: [
      "Đọc đánh giá dịch vụ có chọn lọc",
      "Comparing service reviews carefully",
      "审慎比较服务评价",
    ],
    text: "In our English class, we compare review cards for two repair services. Service A advertises a lower price. Its two reviews are six months old, and both describe friendly staff. Service B costs a little more and has two recent reviews. One customer says the staff explained the repair clearly. Another calls the service slow because she waited a long time on a busy Tuesday. My partner says Service B is always slow. I point out that the card contains one person's report of one visit. We do not know what happened on other days or whether every detail is accurate. The older positive reviews of Service A do not prove its waiting time is short today either. Before making a booking, I would ask each service for the current total price and an available appointment. The reviews give us useful questions to ask, but they do not settle every fact about the services.",
    vi: "Trong lớp tiếng Anh, chúng tôi so sánh thẻ đánh giá của hai dịch vụ sửa chữa. Dịch vụ A quảng cáo giá thấp hơn. Hai đánh giá của họ từ sáu tháng trước đều nói nhân viên thân thiện. Dịch vụ B giá cao hơn chút và có hai đánh giá gần đây. Một khách nói nhân viên giải thích rõ việc sửa chữa. Một người khác gọi dịch vụ chậm vì phải chờ lâu vào thứ Ba đông khách. Bạn học kết luận B lúc nào cũng chậm. Tôi lưu ý đó là lời kể của một người về một lần đến. Chúng tôi chưa biết ngày khác ra sao hay mọi chi tiết có chính xác không. Đánh giá tốt nhưng cũ của A cũng không chứng minh hôm nay chờ ít. Trước khi đặt hẹn, tôi sẽ hỏi từng nơi tổng giá hiện tại và giờ còn trống. Đánh giá giúp nêu câu hỏi hữu ích nhưng không quyết định mọi sự thật về dịch vụ.",
    zh: "英语课上，我们比较两家维修服务的评价卡。A服务的宣传价格较低，两条评价都是六个月前的，都说员工友善。B服务稍贵，有两条近期评价：一位顾客说员工把维修解释得很清楚，另一位说一个繁忙的星期二等了很久，所以觉得服务慢。同伴说B总是很慢。我指出，这只是一个人对一次到访的描述，我们不知道其他日子怎样，也不知道每个细节是否准确。A较早的好评同样不能证明今天等待很短。预约前，我会询问各家当前总价和可约时间。评价能帮助我们提出有用问题，但不能确定服务的全部事实。",
    objectives: [
      [
        "Dẫn lại ý kiến của người đánh giá mà không biến thành kết luận chung.",
        "Report a reviewer's opinion without turning it into a universal conclusion.",
        "转述评价者意见而不将其变成普遍结论。",
      ],
      [
        "So sánh độ mới của thông tin và xác định điều cần hỏi thêm.",
        "Compare how recent information is and identify what still needs checking.",
        "比较信息新旧并确定还需核实的问题。",
      ],
    ],
    points: [
      point(
        ["Một người nói gì", "What one reviewer says", "一位评价者怎么说"],
        [
          "One reviewer says giới hạn nguồn của ý kiến; không được tự đổi thành everyone hoặc always.",
          "One reviewer says identifies the opinion's source; do not silently change it into everyone or always.",
          "One reviewer says说明意见来源，不能擅自改成everyone或always。",
        ],
        [
          [
            "One reviewer says the service is slow.",
            "Một người đánh giá nói dịch vụ chậm.",
            "一位评价者说服务慢。",
          ],
        ],
      ),
      point(
        [
          "Gần đây vẫn cần kiểm tra",
          "Recent information still needs checking",
          "近期信息仍需核实",
        ],
        [
          "Recent chỉ độ mới, không bảo đảm đúng mọi chi tiết; hỏi giá và lịch hiện tại khi cần quyết định.",
          "Recent describes timing, not guaranteed accuracy; ask for current prices and availability when deciding.",
          "Recent只说明时间较近，不保证每个细节准确，决定前仍应询问现价和可约时间。",
        ],
        [
          [
            "The reviews are recent, but I still need the current appointment times.",
            "Đánh giá còn mới nhưng tôi vẫn cần giờ hẹn hiện có.",
            "评价是近期的，但我仍需了解当前可约时间。",
          ],
        ],
      ),
    ],
    vocabulary: [
      [
        "review",
        "đánh giá",
        "someone's account and opinion of a service or product",
        "评价",
      ],
      ["recent", "gần đây", "from a short time ago", "近期的"],
      [
        "appointment",
        "lịch hẹn",
        "an agreed time to meet or receive a service",
        "预约",
      ],
    ],
    questions: [
      {
        ...choice(
          "Listen. Which service advertises the lower price?",
          [
            "Service B",
            "Service A",
            "Both advertise the same price",
            "Neither has a price",
          ],
          1,
          "The text explicitly says Service A advertises a lower price.",
        ),
        skill: "listening",
      },
      choice(
        "How old are Service A's reviews?",
        ["One day", "Six months", "One week", "Six years"],
        1,
        "Both of A's reviews are six months old, while B's are described as recent.",
      ),
      choice(
        "What does one negative review of B establish by itself?",
        [
          "B is always slow",
          "One customer reports a long wait on one visit",
          "Every customer dislikes B",
          "The repair was certainly dangerous",
        ],
        1,
        "The evidence is one customer's report about a busy Tuesday, not a verified statement about every visit.",
      ),
      choice(
        "Why do A's older positive reviews not settle today's waiting time?",
        [
          "Friendly staff always work slowly",
          "They describe earlier experiences, not necessarily today's situation",
          "Old reviews are automatically false",
          "Prices determine every waiting time",
        ],
        1,
        "The passage does not call the old reviews false; it says they do not prove the current wait.",
      ),
      choice(
        "What does the speaker want to check before booking?",
        [
          "Only which service has more letters in its name",
          "Current total price and appointment availability",
          "Every customer's address",
          "Whether all reviews have the same opinion",
        ],
        1,
        "These specific current details are not fully settled by the review cards.",
      ),
      typing(
        "Complete: One ___ says the service is slow.",
        "reviewer",
        "Reviewer identifies the person giving the opinion instead of presenting it as a universal fact.",
      ),
    ],
    write: ["sentence", "One reviewer says the service is slow."],
    speak: [
      [
        "So sánh giá và độ mới của đánh giá, giới hạn kết luận về chờ lâu và nói điều cần hỏi thêm.",
        "Compare price and review recency, qualify the long-wait claim and state what to check next.",
        "比较价格和评价新旧，限定长时间等待的说法，并说明还要核实什么。",
      ],
      "Service A looks cheaper, but its reviews are older. One customer reports a long wait at Service B. I would ask both services for current prices and appointment times.",
    ],
    sound: [
      "One review says the service is slow.",
      ["wʌn", "rɪˈvjuː", "sɛz", "ðə", "ˈsɝvɪs", "ɪz", "sloʊ"],
      [
        "Says đọc /sɛz/, không đọc theo nguyên âm của say; slow bắt đầu bằng /sl/.",
        "Says is /sɛz/, unlike the vowel in say; slow starts with /sl/.",
        "says读/sɛz/，与say的元音不同，slow以/sl/开头。",
      ],
    ],
    review: [
      "Nêu một nhận định được thẻ đánh giá hỗ trợ và một kết luận quá mức cần tránh.",
      "Give one claim supported by the review cards and one overgeneralization to avoid.",
      "说出一个评价卡支持的说法，以及一个应避免的过度概括。",
    ],
  },
  {
    title: [
      "Kết hợp hai nguồn để viết email đi học",
      "A practical email from two short sources",
      "根据两份简短资料写出行邮件",
    ],
    text: "Kim and I are planning to attend a Saturday language workshop. We have two short sources. The workshop message says registration opens at nine thirty, the class starts at ten and participants should bring a notebook. The venue is a ten-minute walk from the station. A separate transport card lists a bus that leaves at eight, reaches the station at nine ten and costs six dollars. A train leaves at eight thirty, arrives at nine thirty-five and costs ten dollars. Kim wants to spend no more than eight dollars on the journey. I choose the bus for our suggested plan. We can walk to the venue by about nine twenty and wait ten minutes for registration. I write Kim a short email that combines the fare and arrival information with the workshop instructions. Before traveling, we should check that the transport times have not changed, rather than treating the card as a permanent timetable.",
    vi: "Kim và tôi dự định tham gia buổi học ngôn ngữ thứ Bảy. Chúng tôi có hai nguồn ngắn. Tin nhắn buổi học cho biết mở đăng ký lúc chín giờ ba mươi, lớp bắt đầu mười giờ và cần mang vở. Địa điểm cách ga mười phút đi bộ. Thẻ phương tiện riêng ghi xe buýt đi lúc tám giờ, đến ga chín giờ mười, giá sáu đô la; tàu đi tám giờ ba mươi, đến chín giờ ba mươi lăm, giá mười đô la. Kim muốn tốn không quá tám đô la cho hành trình. Tôi đề xuất xe buýt. Chúng tôi có thể đi bộ tới nơi khoảng chín giờ hai mươi và chờ mười phút đến giờ đăng ký. Tôi viết email ngắn kết hợp giá vé, giờ đến và yêu cầu của buổi học. Trước khi đi, chúng tôi cần kiểm tra giờ phương tiện có đổi không, thay vì coi thẻ là lịch cố định mãi.",
    zh: "Kim和我计划参加星期六的语言工作坊。我们有两份简短资料。工作坊消息说九点半开始报到，十点上课，参加者要带笔记本；场地离车站步行十分钟。另一张交通卡列出：公交八点出发，九点十分到站，六美元；火车八点半出发，九点三十五分到站，十美元。Kim希望路费不超过八美元。我在建议方案中选择公交。我们大约九点二十分走到场地，等十分钟开始报到。我给Kim写一封短邮件，把车费、到达时间和工作坊要求结合起来。出发前仍应核实交通时间有无变化，不能把这张卡当成永远不变的时刻表。",
    objectives: [
      [
        "Ghép thông tin chi phí, giờ đến và yêu cầu từ hai nguồn.",
        "Combine fare, arrival and event requirements from two sources.",
        "结合两份资料中的费用、到达时间和活动要求。",
      ],
      [
        "Soạn email ngắn có đề xuất cùng các chi tiết được nguồn hỗ trợ.",
        "Write a short email containing a suggestion and supported details.",
        "写出包含建议及有资料支持细节的简短邮件。",
      ],
    ],
    points: [
      point(
        [
          "Nguồn nào nói điều gì",
          "Which source supports which detail",
          "哪份资料支持哪条信息",
        ],
        [
          "Tin nhắn buổi học nêu giờ đăng ký và đồ cần mang; thẻ phương tiện nêu giá và giờ xe, không được đổi lẫn các mốc.",
          "The event message gives registration and materials; the transport card gives fares and vehicle times. Keep those details distinct.",
          "活动消息说明报到时间和需带物品，交通卡说明车费和车次时间，不要混淆。",
        ],
        [
          [
            "The bus costs six dollars. The workshop asks us to bring a notebook.",
            "Xe buýt giá sáu đô la. Buổi học yêu cầu mang vở.",
            "公交六美元，工作坊要求带笔记本。",
          ],
        ],
      ),
      point(
        ["Đề xuất có lý do", "A suggestion with a reason", "有理由的建议"],
        [
          "Nêu lựa chọn rồi thêm because hoặc so để giải thích chi phí và lịch trình; không tự thêm thông tin không có trong nguồn.",
          "State the choice and use because or so to explain cost and timing; do not add unsupported facts.",
          "先说明选择，再用because或so解释费用和时间，不要补充资料中没有的事实。",
        ],
        [
          [
            "I suggest the bus because it costs less than eight dollars.",
            "Tôi đề xuất xe buýt vì giá dưới tám đô la.",
            "我建议坐公交，因为费用不到八美元。",
          ],
        ],
      ),
    ],
    vocabulary: [
      [
        "registration",
        "việc đăng ký; báo danh",
        "giving your details before joining an event",
        "报到；登记",
      ],
      [
        "venue",
        "địa điểm tổ chức",
        "the place where an event happens",
        "活动场地",
      ],
      [
        "fare",
        "giá vé đi lại",
        "the cost of a journey on public transport",
        "车费",
      ],
    ],
    questions: [
      {
        ...choice(
          "Listen. When does the workshop class start?",
          ["Nine ten", "Nine thirty", "Ten", "Eight thirty"],
          2,
          "Class starts at ten. Nine thirty is the start of registration, not the class.",
        ),
        skill: "listening",
      },
      choice(
        "Which source gives the bus fare?",
        [
          "The notebook cover",
          "The workshop message",
          "The transport card",
          "Kim's completed email",
        ],
        2,
        "The separate transport card lists the six-dollar bus fare.",
      ),
      choice(
        "Which listed journey fits Kim's eight-dollar limit?",
        [
          "Only the ten-dollar train",
          "Both journeys cost eight dollars",
          "The six-dollar bus",
          "Neither journey has a price",
        ],
        2,
        "Six dollars is within the limit; the ten-dollar train is above it.",
      ),
      choice(
        "Why will the suggested plan involve a short wait at the venue?",
        [
          "The bus arrives after class",
          "The train is cancelled",
          "They reach it around nine twenty, before registration opens",
          "The walk always takes an hour",
        ],
        2,
        "Nine ten at the station plus a ten-minute walk gives about nine twenty, ten minutes before registration.",
      ),
      choice(
        "Which item should the email remind Kim to bring?",
        [
          "Headphones bought on Monday",
          "A reading lamp",
          "A notebook",
          "A repair receipt",
        ],
        2,
        "The workshop message explicitly asks participants to bring a notebook.",
      ),
      typing(
        "Complete: The bus is ___ than the train.",
        "cheaper",
        "Six dollars is less than ten, so the bus is cheaper in this transport card.",
      ),
    ],
    write: ["sentence", "Take the six-dollar bus and bring a notebook."],
    speak: [
      [
        "Đề xuất xe buýt giá sáu đô la, giờ đến ga và giờ đăng ký; nhắc Kim mang vở.",
        "Suggest the six-dollar bus, give station arrival and registration time, and remind Kim to bring a notebook.",
        "建议坐六美元公交，说明到站和报到时间，并提醒Kim带笔记本。",
      ],
      "I suggest the bus because it costs six dollars. We reach the station at nine ten and can register from nine thirty. Please bring a notebook.",
    ],
    extraWriting: {
      prompt: [
        "Soạn email ngắn cho Kim, kết hợp giá và giờ xe buýt với giờ đăng ký và yêu cầu mang vở. Đây là phần viết thêm tùy chọn.",
        "Write a short email to Kim combining the bus fare and arrival with registration and the notebook requirement. This is optional extended writing.",
        "给Kim写一封短邮件，结合公交费用、到达时间、报到时间和带笔记本的要求。这是自选拓展写作。",
      ],
      model:
        "Hi Kim, I suggest the bus because it costs six dollars. It reaches the station at nine ten. We can walk to the venue and register from nine thirty. Please bring a notebook. See you there.",
      limits: [25, 65],
      rubric: [
        [
          "Dùng đúng giá và giờ đến trong thẻ phương tiện.",
          "Use the fare and arrival from the transport card accurately.",
          "准确使用交通卡中的费用和到达时间。",
        ],
        [
          "Nêu giờ đăng ký và yêu cầu mang vở từ tin nhắn buổi học.",
          "Include registration time and the notebook requirement from the event message.",
          "包含活动消息中的报到时间和带笔记本要求。",
        ],
        [
          "Đề xuất rõ ràng, có lời chào và kết thúc phù hợp; không cần chép đúng từng chữ của mẫu.",
          "Give a clear suggestion with a suitable greeting and closing; exact copying of the model is not required.",
          "建议清楚，有合适的问候和结尾，不要求逐字照抄范例。",
        ],
      ],
    },
    sound: [
      "The bus is cheaper than the train.",
      ["ðə", "bʌs", "ɪz", "ˈtʃiːpɚ", "ðæn", "ðə", "treɪn"],
      [
        "Cheaper nhấn âm đầu; than bắt đầu bằng /ð/ có rung thanh.",
        "Cheaper has first-syllable stress; than begins with voiced /ð/.",
        "cheaper重读第一音节，than以浊辅音/ð/开头。",
      ],
    ],
    review: [
      "Không nhìn hai nguồn, nêu lựa chọn phù hợp ngân sách, giờ đăng ký và đồ cần mang.",
      "Without the sources, recall the budget-fitting option, registration time and required material.",
      "不看两份资料，回忆符合预算的选项、报到时间和需带物品。",
    ],
  },
];

export const a2ExpansionLessons: ContentLesson[] = drafts.map((draft, index) =>
  buildEnglishCandidate("en-a2", "A2", index + 13, draft),
);
