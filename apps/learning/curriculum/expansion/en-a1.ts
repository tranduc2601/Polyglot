import type { ContentLesson } from "../../content-types.js";
import { choice, typing, point } from "../en-a1.js";
import {
  buildEnglishCandidate,
  type EnglishCandidate,
} from "./english-candidate.js";

const drafts: EnglishCandidate[] = [
  {
    title: [
      "Hỏi lại trước khi điền phiếu",
      "Checking an instruction before writing",
      "填写前确认指令",
    ],
    text: "Before an activity, our teacher gives us a form with three boxes. The first box is blue, the second is green and the last is white. The teacher asks us to write our names in the blue box and our group in the green box. Kim thinks the blue box is for the group. I am not sure, so I ask, Do I write my name here? The teacher points to the blue box and says yes. I repeat the two instructions to Kim. We write our names and group in the right places. We leave the white box empty because it is for the teacher.",
    vi: "Trước một hoạt động, giáo viên đưa cho chúng tôi phiếu có ba ô. Ô đầu màu xanh dương, ô thứ hai xanh lá và ô cuối màu trắng. Giáo viên yêu cầu viết tên vào ô xanh dương và nhóm vào ô xanh lá. Kim nghĩ ô xanh dương dành cho nhóm. Tôi chưa chắc nên hỏi: Em viết tên ở đây phải không? Giáo viên chỉ ô xanh dương và nói đúng rồi. Tôi nhắc lại hai chỉ dẫn cho Kim. Chúng tôi viết tên và nhóm vào đúng chỗ. Chúng tôi để trống ô trắng vì ô đó dành cho giáo viên.",
    zh: "活动前，老师给我们一张有三个方框的表格。第一个是蓝色的，第二个是绿色的，最后一个是白色的。老师让我们在蓝框里写姓名，在绿框里写小组。Kim以为蓝框是写小组的。我不太确定，于是问：我在这里写名字吗？老师指着蓝框说对。我向Kim复述了两个指令。我们把姓名和小组填在正确的位置，留着白框不填，因为那是老师填写的。",
    objectives: [
      [
        "Hỏi để làm rõ một chỉ dẫn chưa chắc chắn.",
        "Ask to clarify an instruction you are unsure about.",
        "不确定指令时提问确认。",
      ],
      [
        "Nhắc lại hai thông tin và thực hiện đúng vị trí.",
        "Repeat two details and put information in the right place.",
        "复述两条信息并填入正确位置。",
      ],
    ],
    points: [
      point(
        ["Câu hỏi Do I", "A Do I question", "用Do I提问"],
        [
          "Dùng Do I cùng động từ để kiểm tra mình cần làm gì; câu hỏi này không phải lời khẳng định đã làm xong.",
          "Use Do I plus a verb to check what you should do; it does not claim the action is finished.",
          "用Do I加动词确认该做什么，这并不表示已经完成。",
        ],
        [
          [
            "Do I write my name here?",
            "Tôi viết tên ở đây phải không?",
            "我在这里写名字吗？",
          ],
        ],
      ),
      point(
        [
          "In với ô trên phiếu",
          "In with a box on a form",
          "用in表示填在方框里",
        ],
        [
          "In the blue box cho biết chỗ điền; lặp lại tên và nhóm để kiểm tra cả hai yêu cầu.",
          "In the blue box identifies where to write; repeat both name and group to check the two instructions.",
          "In the blue box指填写位置，复述姓名和小组以核对两个要求。",
        ],
        [
          [
            "My name goes in the blue box. My group goes in the green box.",
            "Tên tôi điền vào ô xanh dương. Nhóm tôi điền vào ô xanh lá.",
            "我的名字填在蓝框里，小组填在绿框里。",
          ],
        ],
      ),
    ],
    vocabulary: [
      [
        "form",
        "phiếu; biểu mẫu",
        "a document with spaces for information",
        "表格",
      ],
      ["empty", "trống", "with nothing written or placed inside", "空的"],
      ["group", "nhóm", "people working or learning together", "小组"],
    ],
    questions: [
      {
        ...choice(
          "Listen. What goes in the green box?",
          ["The teacher's name", "The date", "The group", "The student's name"],
          2,
          "The teacher asks for names in the blue box and the group in the green box.",
        ),
        skill: "listening",
      },
      choice(
        "Why does the speaker ask a question?",
        [
          "The form has no boxes",
          "Kim is the teacher",
          "The instruction is not clear to the speaker",
          "The activity is finished",
        ],
        2,
        "The speaker says I am not sure before asking where to write the name.",
      ),
      choice(
        "Which box do the students leave empty?",
        ["Blue", "Green", "White", "All three"],
        2,
        "The white box is for the teacher, so the students do not fill it.",
      ),
      choice(
        "What helps Kim correct her understanding?",
        [
          "Changing the form's colors",
          "Writing the date",
          "Hearing the two instructions repeated",
          "Leaving every box empty",
        ],
        2,
        "The speaker repeats the instructions, and both students write in the right places.",
      ),
      typing(
        "Complete: Do I ___ my name here?",
        "write",
        "After Do I, use the base verb write.",
      ),
    ],
    write: ["sentence", "Do I write my name here?"],
    speak: [
      [
        "Hỏi tên điền ở ô nào rồi giải thích tên vào ô xanh dương, nhóm vào ô xanh lá.",
        "Ask where the name goes, then explain that the name goes in the blue box and the group in the green box.",
        "询问姓名填在哪里，再解释姓名填蓝框，小组填绿框。",
      ],
      "Do I write my name in the blue box? Yes, write your name there and your group in the green box.",
    ],
    sound: [
      "Do I write my name here?",
      ["duː", "aɪ", "raɪt", "maɪ", "neɪm", "hɪr"],
      [
        "Write bắt đầu bằng /r/, chữ w không đọc; giữ nguyên âm đôi /aɪ/.",
        "Write begins with /r/; its w is silent. Keep the diphthong /aɪ/.",
        "write以/r/开头，w不发音，保留双元音/aɪ/。",
      ],
    ],
    review: [
      "Nhắc lại vị trí điền tên và nhóm, rồi tạo một câu hỏi làm rõ.",
      "Recall the boxes for name and group, then make a clarification question.",
      "回忆姓名和小组各填哪个框，再说一句确认问题。",
    ],
  },
  {
    title: [
      "Đối chiếu giá và tiền thừa",
      "Checking a price and the change",
      "核对价格和找零",
    ],
    text: "At a small shop, I choose a blue notebook. Its price tag says four dollars. A red notebook beside it costs five dollars, but I do not buy that one. I give the shopkeeper ten dollars for the blue notebook. She gives me five dollars back. I look at the tag again and count the money. I say, The blue notebook is four dollars. Could you check the change, please? She looks at the two tags and sees the mistake. She gives me one more dollar. Now I have six dollars in change, and I thank her for checking.",
    vi: "Ở một cửa hàng nhỏ, tôi chọn quyển vở xanh dương. Nhãn giá ghi bốn đô la. Quyển vở đỏ cạnh đó giá năm đô la nhưng tôi không mua quyển ấy. Tôi đưa người bán mười đô la để mua quyển xanh dương. Cô ấy trả lại năm đô la. Tôi nhìn nhãn giá lần nữa rồi đếm tiền. Tôi nói: Quyển xanh dương giá bốn đô la. Cô kiểm tra lại tiền thừa giúp cháu được không? Cô nhìn hai nhãn giá và nhận ra lỗi. Cô đưa thêm một đô la. Giờ tôi nhận đủ sáu đô la tiền thừa và cảm ơn cô đã kiểm tra.",
    zh: "在一家小商店，我选了一本蓝色笔记本，价签上写着四美元。旁边的红本子五美元，但我没买那本。我把十美元交给店主买蓝本子。她找给我五美元。我又看了价签，数了数钱，说：蓝本子是四美元，请帮我核对一下找零好吗？她看了两个价签，发现了错误，又给我一美元。现在我收到了六美元找零，并感谢她核对。",
    objectives: [
      [
        "Đối chiếu món đã chọn với đúng nhãn giá.",
        "Match a chosen item with its correct price tag.",
        "将所选物品与正确价签对应。",
      ],
      [
        "Nhờ kiểm tra lại tiền thừa một cách lịch sự.",
        "Ask politely for the change to be checked.",
        "礼貌地请对方核对找零。",
      ],
    ],
    points: [
      point(
        [
          "Giá của đúng món",
          "The price of the right item",
          "找准所选物品的价格",
        ],
        [
          "Dùng màu hoặc tên đồ vật để chỉ rõ nhãn giá nào cần đọc, thay vì lấy giá món bên cạnh.",
          "Use a color or item name to identify the right tag instead of the neighboring item's price.",
          "用颜色或物品名称找准价签，不要看成旁边物品的价格。",
        ],
        [
          [
            "The blue notebook is four dollars.",
            "Quyển vở xanh dương giá bốn đô la.",
            "蓝色笔记本四美元。",
          ],
        ],
      ),
      point(
        ["Lời nhờ Could you", "A Could you request", "用Could you请求帮助"],
        [
          "Could you check cộng please là một cách nhờ kiểm tra lịch sự; nói rõ cần kiểm tra change.",
          "Could you check plus please is a polite request; name the change as the thing to check.",
          "Could you check加please表示礼貌请求，并说明需要核对change。",
        ],
        [
          [
            "Could you check the change, please?",
            "Bạn kiểm tra tiền thừa giúp tôi được không?",
            "请帮我核对一下找零好吗？",
          ],
        ],
      ),
    ],
    vocabulary: [
      ["price tag", "nhãn giá", "a label showing an item's price", "价签"],
      [
        "change",
        "tiền thừa",
        "money returned after paying more than the price",
        "找零",
      ],
      ["mistake", "lỗi; nhầm lẫn", "something done incorrectly", "错误"],
    ],
    questions: [
      {
        ...choice(
          "Listen. What is the price of the blue notebook?",
          ["Four dollars", "Five dollars", "Six dollars", "Ten dollars"],
          0,
          "The blue notebook's tag says four dollars; the red notebook is five dollars.",
        ),
        skill: "listening",
      },
      choice(
        "How much change does the speaker first receive?",
        ["Five dollars", "Four dollars", "Six dollars", "One dollar"],
        0,
        "At first the shopkeeper gives back five dollars. She adds one dollar later.",
      ),
      choice(
        "Why is another dollar returned?",
        [
          "Ten minus four is six, not five",
          "The speaker buys the red notebook",
          "The notebook is free",
          "The speaker gives eleven dollars",
        ],
        0,
        "The chosen notebook costs four dollars and the payment is ten, so the correct change is six.",
      ),
      choice(
        "Which sentence politely asks for a check?",
        [
          "Could you check the change, please?",
          "The notebook is blue.",
          "I have a name.",
          "The shop is small.",
        ],
        0,
        "Could you check asks the shopkeeper to review the payment rather than merely describing something.",
      ),
      typing(
        "Complete: The correct change is six ___.",
        "dollars",
        "The speaker pays ten dollars for a four-dollar notebook and receives six dollars back.",
      ),
    ],
    write: ["sentence", "The change is six dollars."],
    speak: [
      [
        "Nói nhãn giá bốn đô la, bạn trả mười đô la và nhờ kiểm tra tiền thừa sáu đô la.",
        "State the four-dollar price and ten-dollar payment, then ask for the six-dollar change to be checked.",
        "说明价格四美元、付款十美元，并请对方核对六美元找零。",
      ],
      "The tag says four dollars. I gave you ten dollars, so the change is six dollars. Could you check it, please?",
    ],
    sound: [
      "The change is six dollars.",
      ["ðə", "tʃeɪndʒ", "ɪz", "sɪks", "ˈdɑlɚz"],
      [
        "Change có /tʃ/ đầu và /dʒ/ cuối; giữ cả hai thay vì bỏ âm cuối.",
        "Change begins with /tʃ/ and ends with /dʒ/; keep both rather than dropping the ending.",
        "change以/tʃ/开头，以/dʒ/结尾，两个都要保留。",
      ],
    ],
    review: [
      "Che bài, nhớ lại giá, số tiền trả và tiền thừa đúng.",
      "Hide the passage and recall the price, payment and correct change.",
      "遮住课文，回忆价格、付款和正确找零。",
    ],
  },
  {
    title: [
      "Đổi kế hoạch khi trời mưa",
      "A plan for a rainy day",
      "雨天的计划",
    ],
    text: "Kim, Sam and I want to meet at the weekend. On our planning chart, Saturday is sunny and Sunday is rainy. Sam wants to walk in the park, but Kim works on Saturday. She can only meet on Sunday. We look for a place where rain is not a problem. I suggest the library because we can read and talk quietly there. Sam agrees, and we plan to meet at ten on Sunday. We keep the park idea for a sunny day. Kim repeats the new plan so nobody waits at the park by mistake. We all choose the library for this weekend.",
    vi: "Kim, Sam và tôi muốn gặp nhau cuối tuần. Trên bảng lập kế hoạch, thứ Bảy trời nắng và Chủ nhật trời mưa. Sam muốn đi bộ trong công viên nhưng Kim đi làm thứ Bảy. Bạn ấy chỉ gặp được vào Chủ nhật. Chúng tôi tìm nơi mà mưa không ảnh hưởng. Tôi đề xuất thư viện vì có thể đọc và nói khẽ ở đó. Sam đồng ý và chúng tôi hẹn mười giờ Chủ nhật. Chúng tôi để ý tưởng đi công viên cho một ngày nắng. Kim nhắc lại kế hoạch mới để không ai chờ nhầm ở công viên. Cả nhóm chọn thư viện cho cuối tuần này.",
    zh: "Kim、萨姆和我想周末见面。计划表上星期六是晴天，星期日下雨。萨姆想去公园散步，但Kim星期六要工作，只能星期日见面。我们找一个不受下雨影响的地方。我提议去图书馆，因为可以在那里读书和轻声交谈。萨姆同意了，我们约好星期日上午十点见面。公园留到晴天再去。Kim复述新计划，以免有人误去公园等。这个周末我们都选择图书馆。",
    objectives: [
      [
        "Chọn địa điểm phù hợp với thời tiết và lịch rảnh.",
        "Choose a place that fits the weather and availability.",
        "根据天气和空闲时间选择地点。",
      ],
      [
        "Nêu lý do đơn giản bằng because.",
        "Give a simple reason using because.",
        "用because说明简单原因。",
      ],
    ],
    points: [
      point(
        ["Nắng và mưa trong kế hoạch", "Weather and a plan", "天气与计划"],
        [
          "Sunny phù hợp với đi bộ ngoài trời; rainy có thể khiến nhóm chọn hoạt động trong nhà.",
          "Sunny weather suits an outdoor walk; rainy weather can lead a group to choose an indoor activity.",
          "晴天适合户外散步，雨天可让大家改选室内活动。",
        ],
        [
          [
            "We can meet in the library on a rainy day.",
            "Chúng ta có thể gặp ở thư viện vào ngày mưa.",
            "下雨天我们可以在图书馆见面。",
          ],
        ],
      ),
      point(
        ["Because cho lý do", "Because gives a reason", "Because引出原因"],
        [
          "Đặt because trước lý do của lựa chọn, không nhầm lý do với thời gian hẹn.",
          "Put because before the reason for a choice; distinguish the reason from the meeting time.",
          "Because后说明选择的原因，要与约定时间区分。",
        ],
        [
          [
            "We choose the library because it is indoors.",
            "Chúng tôi chọn thư viện vì ở trong nhà.",
            "我们选图书馆，因为它在室内。",
          ],
        ],
      ),
    ],
    vocabulary: [
      ["sunny", "có nắng", "with plenty of sunshine", "晴朗的"],
      ["rainy", "có mưa", "with rain", "下雨的"],
      ["indoors", "ở trong nhà", "inside a building", "在室内"],
    ],
    questions: [
      {
        ...choice(
          "Listen. When do they agree to meet?",
          [
            "Saturday at nine",
            "Sunday at ten",
            "Saturday at ten",
            "Sunday at twelve",
          ],
          1,
          "The group agrees to meet at ten on Sunday.",
        ),
        skill: "listening",
      },
      choice(
        "Why can Kim not meet on Saturday?",
        [
          "She is at the park",
          "She works that day",
          "The library is closed",
          "She dislikes Sam",
        ],
        1,
        "Kim works on Saturday and can only meet on Sunday.",
      ),
      choice(
        "Why does the group choose the library?",
        [
          "It is a sunny park",
          "Rain is not a problem indoors",
          "They must buy notebooks",
          "Kim works there on Saturday",
        ],
        1,
        "Sunday is rainy on the planning chart, and they can read and talk quietly inside the library.",
      ),
      choice(
        "What happens to the park idea?",
        [
          "It becomes the final Sunday plan",
          "They keep it for a sunny day",
          "Kim must wait there alone",
          "They decide never to go there",
        ],
        1,
        "The passage keeps the park idea for a sunny day rather than rejecting it forever.",
      ),
      typing(
        "Use the reason word from the lesson: We choose the library ___ it is indoors.",
        "because",
        "Because introduces the reason for choosing an indoor place.",
      ),
    ],
    write: ["sentence", "We can meet in the library."],
    speak: [
      [
        "Nói Chủ nhật có mưa, đề xuất thư viện lúc mười giờ và để công viên cho ngày nắng.",
        "Say Sunday is rainy, suggest the library at ten and keep the park for a sunny day.",
        "说明星期日下雨，提议十点在图书馆见面，晴天再去公园。",
      ],
      "Sunday is rainy. We can meet in the library at ten because it is indoors. We can go to the park on a sunny day.",
    ],
    sound: [
      "We can meet in the library.",
      ["wiː", "kæn", "miːt", "ɪn", "ðə", "ˈlaɪbrɛri"],
      [
        "Nhấn âm đầu của library; giữ /t/ cuối meet khi nối sang in.",
        "Stress the first syllable of library and keep the final /t/ of meet before in.",
        "library重读第一音节，meet接in前保留词尾/t/。",
      ],
    ],
    review: [
      "Nhớ lại ngày Kim rảnh, thời tiết hôm đó và địa điểm cuối cùng.",
      "Recall Kim's available day, its weather and the final meeting place.",
      "回忆Kim有空的日子、当天的天气和最终地点。",
    ],
  },
  {
    title: [
      "Tìm lối vào đúng theo biển chỉ dẫn",
      "Finding the right entrance",
      "根据标识找到正确入口",
    ],
    text: "Sam and I arrive at the community hall for an English event. There is a sign on the front door: Front entrance closed. Please use the side entrance. Sam thinks the whole building is closed, but I see people going in at the side. We walk around the corner and find the open door. Another sign says, No food or drink in the hall. Sam has a drink, so we finish our drinks outside before we enter. A volunteer at the side door shows us the room for the event. We are not late because we follow the signs instead of waiting at the front.",
    vi: "Sam và tôi đến hội trường cộng đồng dự một sự kiện tiếng Anh. Trên cửa trước có biển: Lối vào phía trước đóng. Vui lòng dùng lối bên hông. Sam nghĩ cả tòa nhà đóng nhưng tôi thấy người đi vào từ bên hông. Chúng tôi đi vòng qua góc và tìm thấy cửa mở. Một biển khác ghi: Không mang đồ ăn hoặc thức uống vào hội trường. Sam có đồ uống nên chúng tôi uống xong ở ngoài rồi mới vào. Tình nguyện viên ở cửa bên hông chỉ phòng tổ chức sự kiện. Chúng tôi không bị muộn vì làm theo biển thay vì đứng đợi trước cửa.",
    zh: "我和萨姆到社区礼堂参加英语活动。前门有标识：正门关闭，请走侧门。萨姆以为整栋楼都关了，但我看到有人从侧面进去。我们绕过拐角，找到了开着的门。另一块标识写着：礼堂内禁止饮食。萨姆带了饮料，所以我们在外面喝完再进去。侧门的志愿者指给我们活动房间。我们跟着标识走，没有一直等在正门，所以没有迟到。",
    objectives: [
      [
        "Hiểu biển chỉ dẫn lối vào và quy định ngắn.",
        "Understand an entrance sign and a short rule.",
        "理解入口标识和简短规定。",
      ],
      [
        "Phân biệt đóng một lối vào với đóng cả tòa nhà.",
        "Distinguish one closed entrance from a closed building.",
        "区分一个入口关闭和整栋楼关闭。",
      ],
    ],
    points: [
      point(
        ["Đọc hết biển chỉ dẫn", "Read the whole sign", "读完整块标识"],
        [
          "Closed ở cửa trước chưa có nghĩa cả nơi đó đóng; câu tiếp theo có thể chỉ lối khác.",
          "Closed at the front door does not necessarily mean the building is closed; the next sentence may give another entrance.",
          "前门写closed不一定表示整栋楼关闭，后一句可能指向其他入口。",
        ],
        [
          [
            "Please use the side entrance.",
            "Vui lòng dùng lối vào bên hông.",
            "请走侧门。",
          ],
        ],
      ),
      point(
        ["No với quy định", "No in a rule", "规定中的No"],
        [
          "No food or drink là quy định không ăn uống hoặc mang đồ ăn thức uống vào khu vực được nêu; nhóm hoàn tất đồ uống ở ngoài.",
          "No food or drink prohibits food and drinks in the named area; the group finishes its drinks outside.",
          "No food or drink表示所指区域禁止饮食，大家在外面喝完饮料。",
        ],
        [
          [
            "No food or drink in the hall.",
            "Không mang đồ ăn hoặc thức uống vào hội trường.",
            "礼堂内禁止饮食。",
          ],
        ],
      ),
    ],
    vocabulary: [
      ["entrance", "lối vào", "a way into a building or place", "入口"],
      [
        "side",
        "bên hông; phía bên",
        "a part away from the front or back",
        "侧面",
      ],
      [
        "volunteer",
        "tình nguyện viên",
        "a person who helps by choice",
        "志愿者",
      ],
    ],
    questions: [
      {
        ...choice(
          "Listen. Which entrance is open?",
          [
            "The front entrance",
            "No entrance",
            "The side entrance",
            "The roof entrance",
          ],
          2,
          "People enter at the side, and the group finds the open side door.",
        ),
        skill: "listening",
      },
      choice(
        "What does Sam first misunderstand?",
        [
          "The event's language",
          "The volunteer's name",
          "He thinks the whole building is closed",
          "He thinks all drinks are free",
        ],
        2,
        "The front entrance is closed, but Sam initially thinks that means the whole building is closed.",
      ),
      choice(
        "Why do they finish their drinks outside?",
        [
          "The event is outside",
          "There is no water in the town",
          "The hall has a no-food-or-drink rule",
          "The front door opens at ten",
        ],
        2,
        "The second sign says No food or drink in the hall.",
      ),
      choice(
        "What helps them arrive without being late?",
        [
          "Waiting at the front",
          "Ignoring the signs",
          "Following the signs to the side entrance",
          "Looking for a different town",
        ],
        2,
        "They follow the directions and do not waste time waiting at the closed front entrance.",
      ),
      typing(
        "Complete: Please use the side ___.",
        "entrance",
        "Entrance names the way into the hall.",
      ),
    ],
    write: ["sentence", "Please use the side entrance."],
    speak: [
      [
        "Giải thích cửa trước đóng, dùng lối bên hông và uống xong ở ngoài trước khi vào.",
        "Explain that the front entrance is closed, use the side entrance and finish drinks outside before entering.",
        "说明正门关闭，要走侧门，并在进入前在外面喝完饮料。",
      ],
      "The front entrance is closed. Please use the side entrance. Finish your drink outside before you go into the hall.",
    ],
    sound: [
      "Please use the side entrance.",
      ["pliːz", "juːz", "ðə", "saɪd", "ˈɛntrəns"],
      [
        "Động từ use kết thúc bằng /z/; entrance nhấn âm đầu.",
        "The verb use ends in /z/; entrance has first-syllable stress.",
        "动词use词尾读/z/，entrance重读第一音节。",
      ],
    ],
    review: [
      "Nhắc lại lối vào thay thế và quy định với đồ uống.",
      "Recall the alternative entrance and the rule about drinks.",
      "回忆替代入口以及关于饮料的规定。",
    ],
  },
  {
    title: [
      "Sửa một chữ số khi đọc số liên lạc",
      "Correcting a digit in a contact number",
      "纠正联系号码中的数字",
    ],
    text: "At our English club, we practice giving contact numbers. Kim asks for the number on my practice card. I read it slowly: five five five, zero one four seven. She writes it down and reads it back. She says the last digit is one. I do not say the whole number is wrong. I say, The last digit is seven, not one. Kim changes that digit and reads the number again: five five five, zero one four seven. I confirm it is right. Then we change roles. I listen to her card number and check every digit before I write it.",
    vi: "Ở câu lạc bộ tiếng Anh, chúng tôi luyện đọc số liên lạc. Kim hỏi số trên thẻ thực hành của tôi. Tôi đọc chậm: năm năm năm, không một bốn bảy. Bạn ấy ghi rồi đọc lại nhưng nói chữ số cuối là một. Tôi không nói cả số đều sai. Tôi nói: Chữ số cuối là bảy, không phải một. Kim sửa chữ số đó rồi đọc lại: năm năm năm, không một bốn bảy. Tôi xác nhận đã đúng. Sau đó chúng tôi đổi vai. Tôi nghe số trên thẻ của bạn ấy và kiểm tra từng chữ số trước khi viết.",
    zh: "在英语俱乐部，我们练习说联系号码。Kim问我练习卡上的号码。我慢慢读：五五五，零一四七。她写下来再读给我听，但把最后一位说成了一。我没有说整个号码都错了，而是说：最后一位是七，不是一。Kim改好那一位，又读了一遍：五五五，零一四七。我确认正确。然后我们交换角色，我听她卡片上的号码，写之前核对每一位。",
    objectives: [
      [
        "Đọc số liên lạc theo từng chữ số và kiểm tra khi được nhắc lại.",
        "Give a contact number digit by digit and check its repetition.",
        "逐位说出联系号码并核对复述。",
      ],
      [
        "Chỉ rõ một chữ số cần sửa bằng not.",
        "Identify one digit to correct using not.",
        "用not说明需要纠正的某一位数字。",
      ],
    ],
    points: [
      point(
        ["Số liên lạc và chữ số", "A number and its digits", "号码与数字位"],
        [
          "Số liên lạc gồm nhiều chữ số; last digit chỉ đúng chữ số cuối chứ không phải cả số.",
          "A contact number contains several digits; last digit identifies only its final part.",
          "联系号码由多个数字组成，last digit只指最后一位，不是整个号码。",
        ],
        [["The last digit is seven.", "Chữ số cuối là bảy.", "最后一位是七。"]],
      ),
      point(
        [
          "Sửa rõ phần nhầm",
          "Correct the mistaken part clearly",
          "清楚纠正错误部分",
        ],
        [
          "Seven, not one đối chiếu giá trị đúng với giá trị nghe nhầm; sau đó đọc lại cả số để kiểm tra.",
          "Seven, not one contrasts the correct value with the misheard one; repeat the whole number afterward to check.",
          "Seven, not one将正确值与听错的值对比，然后再复述整个号码进行核对。",
        ],
        [
          [
            "It is seven, not one.",
            "Là bảy, không phải một.",
            "是七，不是一。",
          ],
        ],
      ),
    ],
    vocabulary: [
      ["digit", "chữ số", "one numerical symbol in a number", "一位数字"],
      ["last", "cuối cùng", "coming after all the others", "最后的"],
      ["confirm", "xác nhận", "say that information is correct", "确认"],
    ],
    questions: [
      {
        ...choice(
          "Listen. What is the correct last digit?",
          ["One", "Four", "Zero", "Seven"],
          3,
          "The speaker corrects the final digit to seven, not one.",
        ),
        skill: "listening",
      },
      choice(
        "What does Kim change?",
        [
          "The first three digits",
          "The whole card",
          "The speaker's name",
          "Only the last digit",
        ],
        3,
        "Only one digit was wrong, so Kim changes that final digit.",
      ),
      choice(
        "Why does Kim read the number again?",
        [
          "To ask for a price",
          "To introduce her family",
          "To change the role immediately",
          "To check the corrected number",
        ],
        3,
        "The second repetition lets the speaker confirm the number is now right.",
      ),
      choice(
        "Which phrase clearly corrects the mistake?",
        [
          "It is a number.",
          "My card is small.",
          "The whole club is wrong.",
          "The last digit is seven, not one.",
        ],
        3,
        "This phrase identifies both the position of the mistake and its correct value.",
      ),
      typing(
        "Complete: The last digit is seven, ___ one.",
        "not",
        "Not contrasts the mistaken digit one with the correct digit seven.",
      ),
    ],
    write: ["sentence", "The last digit is seven."],
    speak: [
      [
        "Đọc số trên thẻ rồi sửa chữ số cuối từ one thành seven và xác nhận.",
        "Read the card number, correct its last digit from one to seven and confirm it.",
        "读出卡片号码，把最后一位从one纠正为seven并确认。",
      ],
      "Five five five, zero one four seven. The last digit is seven, not one. Yes, the number is right now.",
    ],
    sound: [
      "The last digit is seven.",
      ["ðə", "læst", "ˈdɪdʒɪt", "ɪz", "ˈsɛvən"],
      [
        "Giữ cụm /st/ cuối last; digit và seven đều nhấn âm đầu.",
        "Keep final /st/ in last; digit and seven both have first-syllable stress.",
        "last保留词尾/st/，digit和seven都重读第一音节。",
      ],
    ],
    review: [
      "Nói lại toàn bộ số trên thẻ và chỉ rõ chữ số Kim nghe nhầm.",
      "Recall the whole card number and identify the digit Kim misheard.",
      "回忆卡片上的整个号码，并指出Kim听错的一位。",
    ],
  },
  {
    title: [
      "Nhắn giáo viên khi vắng học",
      "A short absence message",
      "给老师发请假消息",
    ],
    text: "It is Tuesday morning, and I do not feel well. My English class starts at ten, but I cannot go today. I send my teacher a short message before the class: Dear Ms Lee, I cannot come to class today because I am ill. Can you tell me which page to read? Thank you, Lan. I do not ask the teacher to repeat the whole lesson in a message. She replies that the class is working on page eight. She also tells me where to find the lesson recording. I thank her and keep the page number so I can review when I feel better.",
    vi: "Sáng thứ Ba, tôi thấy không khỏe. Lớp tiếng Anh bắt đầu lúc mười giờ nhưng hôm nay tôi không đi được. Tôi nhắn giáo viên trước giờ học: Thưa cô Lee, hôm nay em không đến lớp được vì bị ốm. Cô cho em biết cần đọc trang nào được không? Em cảm ơn cô, Lan. Tôi không nhờ cô nhắc lại cả bài trong tin nhắn. Cô trả lời lớp đang học trang tám và cho biết chỗ tìm bản ghi âm bài học. Tôi cảm ơn và lưu số trang để ôn khi khỏe hơn.",
    zh: "星期二早上，我感觉不舒服。英语课十点开始，但我今天不能去。我上课前给老师发了一条简短消息：李老师您好，今天我生病了，不能来上课。请告诉我需要读哪一页，好吗？谢谢您，Lan。我没有请老师在消息里重讲整节课。她回复说班上正在学第八页，还告诉我在哪里找课程录音。我向她道谢，记下页码，等好一些再复习。",
    objectives: [
      [
        "Viết lời nhắn ngắn nêu việc vắng học và lý do.",
        "Write a short message stating an absence and a reason.",
        "写简短消息说明不能上课及原因。",
      ],
      [
        "Hỏi một thông tin cụ thể để ôn lại sau.",
        "Ask for one specific detail to support later review.",
        "询问一条具体信息以便之后复习。",
      ],
    ],
    points: [
      point(
        ["Việc gì và vì sao", "What happens and why", "说明情况和原因"],
        [
          "I cannot come to class today nêu việc không đến lớp; because I am ill đưa ra lý do.",
          "I cannot come to class today states the absence; because I am ill gives the reason.",
          "I cannot come to class today说明不能到课，because I am ill说明原因。",
        ],
        [
          [
            "I cannot come to class today because I am ill.",
            "Hôm nay tôi không đến lớp được vì bị ốm.",
            "我今天生病了，不能来上课。",
          ],
        ],
      ),
      point(
        ["Hỏi đúng một thông tin", "Ask for a specific detail", "询问具体信息"],
        [
          "Which page to read là yêu cầu rõ ràng, giúp giáo viên trả lời ngắn và học viên ghi nhớ việc cần ôn.",
          "Which page to read is a precise request that allows a short reply and identifies what to review.",
          "Which page to read是明确请求，便于老师简短回复，也便于学员知道复习内容。",
        ],
        [
          [
            "Can you tell me which page to read?",
            "Bạn cho tôi biết cần đọc trang nào được không?",
            "请告诉我需要读哪一页，好吗？",
          ],
        ],
      ),
    ],
    vocabulary: [
      ["ill", "ốm; bị bệnh", "not well", "生病的"],
      ["reply", "trả lời; hồi đáp", "respond to a message or question", "回复"],
      [
        "recording",
        "bản ghi âm",
        "sound saved so it can be heard again",
        "录音",
      ],
    ],
    questions: [
      {
        ...choice(
          "Listen. When does Lan send the message?",
          [
            "Before the class",
            "After the whole course",
            "On Friday night",
            "After watching the recording",
          ],
          0,
          "Lan sends the short message before the class starts.",
        ),
        skill: "listening",
      },
      choice(
        "Why can Lan not attend today?",
        [
          "She is ill",
          "The classroom is closed",
          "She has the wrong notebook",
          "The teacher changes the time",
        ],
        0,
        "Lan explains that she cannot come because she is ill.",
      ),
      choice(
        "What specific information does Lan request?",
        [
          "Which page to read",
          "Everyone's phone numbers",
          "The price of the course",
          "A different teacher",
        ],
        0,
        "The message asks which page she should read, not for the whole lesson to be retaught by message.",
      ),
      choice(
        "What does the teacher say about the page?",
        [
          "The class is working on page eight",
          "Every page is blank",
          "There is no book",
          "Lan must write eight messages",
        ],
        0,
        "The reply identifies page eight and also points Lan to the lesson recording.",
      ),
      typing(
        "Use the reason word from the message: I cannot come to class today ___ I am ill.",
        "because",
        "Because introduces Lan's reason for being absent.",
      ),
    ],
    write: ["sentence", "I cannot come to class today."],
    speak: [
      [
        "Nêu việc hôm nay không đến lớp được, lý do bị ốm và hỏi cần đọc trang nào.",
        "State that you cannot come today because you are ill and ask which page to read.",
        "说明今天因病不能到课，并询问需要读哪一页。",
      ],
      "Dear Ms Lee, I cannot come to class today because I am ill. Can you tell me which page to read? Thank you.",
    ],
    sound: [
      "I cannot come to class today.",
      ["aɪ", "ˈkænɑt", "kʌm", "tə", "klæs", "təˈdeɪ"],
      [
        "Giữ /k/ và /l/ liền nhau trong class; today nhấn âm sau.",
        "Keep /k/ and /l/ together in class; today has second-syllable stress.",
        "class的/k/和/l/连续发出，today重读第二音节。",
      ],
    ],
    review: [
      "Nhớ lại ba phần: việc vắng học, lý do và câu hỏi cụ thể.",
      "Recall three parts: the absence, its reason and the specific question.",
      "回忆三部分：不能到课、原因和具体问题。",
    ],
  },
  {
    title: [
      "Chốt một lời mời cuối tuần",
      "Agreeing on a weekend invitation",
      "商定周末邀请",
    ],
    text: "Sam sends me a message on Friday: Would you like to visit the town museum on Saturday? I want to go, but I help my family at the market on Saturday. I tell him that Sunday is better for me. Sam is free on Sunday too. The museum opens at ten that day, so he suggests meeting at half past ten by the front door. I agree and ask if we can leave at twelve because I have lunch with my family at one. Sam says that is fine. I write back the day, time and place to confirm our plan before the weekend.",
    vi: "Thứ Sáu, Sam nhắn: Bạn muốn đi bảo tàng thị trấn vào thứ Bảy không? Tôi muốn đi nhưng thứ Bảy phải giúp gia đình ở chợ. Tôi nói Chủ nhật phù hợp hơn. Sam cũng rảnh Chủ nhật. Hôm đó bảo tàng mở lúc mười giờ nên bạn ấy đề xuất gặp lúc mười giờ rưỡi cạnh cửa trước. Tôi đồng ý và hỏi có thể ra về lúc mười hai giờ không vì một giờ tôi ăn trưa với gia đình. Sam nói được. Tôi nhắn lại ngày, giờ và chỗ gặp để xác nhận trước cuối tuần.",
    zh: "星期五，萨姆给我发消息：星期六想去镇上的博物馆吗？我想去，但星期六要去市场帮家人。我告诉他星期日更合适。萨姆星期日也有空。那天博物馆十点开门，他提议十点半在正门旁见面。我同意，并问能否十二点离开，因为一点要和家人吃午饭。萨姆说没问题。我在周末前回复日期、时间和地点，确认计划。",
    objectives: [
      [
        "Trả lời lời mời bằng đồng ý hoặc đề xuất ngày khác.",
        "Respond to an invitation by accepting or suggesting another day.",
        "接受邀请或建议另一天。",
      ],
      [
        "Xác nhận ngày, giờ, chỗ gặp và thời gian kết thúc.",
        "Confirm a day, meeting time, place and finishing time.",
        "确认日期、见面时间、地点和结束时间。",
      ],
    ],
    points: [
      point(
        ["Would you like to", "Would you like to", "用Would you like to邀请"],
        [
          "Would you like to cộng động từ là mẫu lời mời; có thể muốn đi nhưng cần đổi ngày.",
          "Would you like to plus a verb is an invitation; you may want to go while needing a different day.",
          "Would you like to加动词构成邀请，可以愿意参加但需要改日期。",
        ],
        [
          [
            "Would you like to visit the museum?",
            "Bạn muốn đi bảo tàng không?",
            "想去博物馆吗？",
          ],
        ],
      ),
      point(
        ["Half past với giờ", "Half past with an hour", "用half past表示半点"],
        [
          "Half past ten là mười giờ ba mươi; nhắc lại giờ cùng địa điểm để xác nhận đầy đủ.",
          "Half past ten means ten thirty; repeat the time with the place to confirm both.",
          "Half past ten是十点三十分，复述时间和地点才能确认完整。",
        ],
        [
          [
            "Meet me at half past ten by the front door.",
            "Gặp tôi lúc mười giờ rưỡi cạnh cửa trước.",
            "十点半在正门旁见我。",
          ],
        ],
      ),
    ],
    vocabulary: [
      [
        "museum",
        "bảo tàng",
        "a place where objects are displayed for learning",
        "博物馆",
      ],
      ["free", "rảnh", "available without another plan at that time", "有空的"],
      ["agree", "đồng ý", "accept a suggestion or plan", "同意"],
    ],
    questions: [
      {
        ...choice(
          "Listen. Which day do they finally choose?",
          ["Friday", "Saturday", "Sunday", "Monday"],
          2,
          "The speaker is busy on Saturday, so they agree to visit on Sunday.",
        ),
        skill: "listening",
      },
      choice(
        "What time is the meeting?",
        ["Nine thirty", "Ten", "Ten thirty", "Twelve"],
        2,
        "Half past ten means ten thirty, after the museum opens at ten.",
      ),
      choice(
        "Where do they agree to meet?",
        [
          "At the market",
          "Inside the library",
          "By the museum's front door",
          "At the speaker's family lunch",
        ],
        2,
        "Sam suggests the front door, and the speaker agrees.",
      ),
      choice(
        "Why does the speaker want to leave at twelve?",
        [
          "The museum never opens",
          "Sam works at twelve",
          "There is a family lunch at one",
          "The museum is at the market",
        ],
        2,
        "The speaker has lunch with family at one and asks to leave earlier, at twelve.",
      ),
      typing(
        "Complete in words: Half past ten means ten ___.",
        "thirty",
        "Half past an hour means thirty minutes after that hour.",
      ),
    ],
    write: ["sentence", "Sunday is better for me."],
    speak: [
      [
        "Nhận lời đi Chủ nhật, xác nhận mười giờ rưỡi ở cửa trước và xin ra về lúc mười hai giờ.",
        "Accept Sunday, confirm half past ten at the front door and ask to leave at twelve.",
        "接受星期日的安排，确认十点半在正门见，并请求十二点离开。",
      ],
      "Sunday is better for me. We can meet at half past ten by the front door. Can we leave at twelve?",
    ],
    sound: [
      "Would you like to come?",
      ["wʊd", "juː", "laɪk", "tə", "kʌm"],
      [
        "Would dùng /ʊ/ ngắn; to thường đọc nhẹ /tə/ trong mẫu lời mời.",
        "Would has short /ʊ/; to is often weak /tə/ in the invitation pattern.",
        "would用短元音/ʊ/，邀请句型中的to常弱读/tə/。",
      ],
    ],
    review: [
      "Không nhìn tin nhắn, nhắc lại bốn chi tiết của cuộc hẹn cuối cùng.",
      "Without the messages, recall the four details of the final arrangement.",
      "不看消息，回忆最终安排的四个细节。",
    ],
  },
  {
    title: [
      "Trả lời thông tin cho học viên mới",
      "Answering a new visitor's questions",
      "回答新学员的问题",
    ],
    text: "Our study centre sends new students a welcome message. The reception desk is open from nine to twelve in the morning. It is on the left when you enter the building. The Thursday English class starts at eleven in room four, upstairs. There is a lift beside the stairs that goes to the same floor. New students should give their names at reception before they go to class. My friend Ana reads the message but still asks where to go first. I tell her to visit reception, then find room four. She plans to arrive at ten, so the desk will be open and she will have time before class.",
    vi: "Trung tâm học tập gửi học viên mới một tin nhắn chào đón. Quầy tiếp tân mở từ chín giờ đến mười hai giờ buổi sáng và ở bên trái khi bước vào tòa nhà. Lớp tiếng Anh thứ Năm bắt đầu lúc mười một giờ tại phòng bốn trên tầng trên. Thang máy cạnh cầu thang cũng lên tầng đó. Học viên mới cần báo tên ở tiếp tân trước khi vào lớp. Bạn Ana đọc tin nhắn nhưng vẫn hỏi nên đến đâu trước. Tôi bảo bạn ấy đến tiếp tân rồi tìm phòng bốn. Ana định đến lúc mười giờ, khi quầy đang mở và vẫn còn thời gian trước buổi học.",
    zh: "学习中心给新学员发送了欢迎消息。接待处上午九点到十二点开放，进楼后在左边。星期四的英语课十一点在楼上的四号教室开始。楼梯旁的电梯也能到同一层。新学员上课前应先在接待处报名字。朋友Ana读完消息后仍问我应该先去哪里。我告诉她先到接待处，再找四号教室。她计划十点到，那时接待处已开放，上课前也还有时间。",
    objectives: [
      [
        "Tìm giờ, vị trí và thứ tự việc cần làm trong tin nhắn chào đón.",
        "Find opening hours, a location and an action order in a welcome message.",
        "在欢迎消息中找出开放时间、位置和办事顺序。",
      ],
      [
        "Dùng thông tin đã đọc để trả lời câu hỏi của người mới.",
        "Use the message to answer a new visitor's question.",
        "用读到的信息回答新来者的问题。",
      ],
    ],
    points: [
      point(
        [
          "From và to chỉ khoảng giờ",
          "From and to show a time range",
          "用from和to表示时间段",
        ],
        [
          "From nine to twelve là khoảng quầy mở, khác với giờ bắt đầu lớp là eleven.",
          "From nine to twelve is the desk's opening period, separate from the class start at eleven.",
          "From nine to twelve是接待处开放时段，和十一点的上课时间不同。",
        ],
        [
          [
            "Reception is open from nine to twelve.",
            "Tiếp tân mở từ chín giờ đến mười hai giờ.",
            "接待处九点到十二点开放。",
          ],
        ],
      ),
      point(
        [
          "Before và then cho trình tự",
          "Before and then give an order",
          "用before和then表示顺序",
        ],
        [
          "Báo tên trước khi vào lớp; khi giải thích cho bạn, có thể dùng first và then để nêu hai bước.",
          "Give your name before class; explain the two steps with first and then.",
          "先报名字再上课，向朋友解释时可用first和then说清两步。",
        ],
        [
          [
            "First, go to reception. Then, find room four.",
            "Đầu tiên đến tiếp tân. Sau đó tìm phòng bốn.",
            "先到接待处，再找四号教室。",
          ],
        ],
      ),
    ],
    vocabulary: [
      [
        "reception",
        "quầy tiếp tân",
        "a desk where visitors receive help or give their names",
        "接待处",
      ],
      ["upstairs", "ở tầng trên", "on a higher floor in a building", "在楼上"],
      [
        "lift",
        "thang máy",
        "a machine that carries people between floors",
        "电梯",
      ],
    ],
    questions: [
      {
        ...choice(
          "Listen. When is the reception desk open?",
          [
            "From eight to ten",
            "From eleven to one",
            "From twelve to three",
            "From nine to twelve",
          ],
          3,
          "The welcome message gives reception hours from nine to twelve in the morning.",
        ),
        skill: "listening",
      },
      choice(
        "Where should Ana go first?",
        [
          "Straight to the museum",
          "To the park",
          "To room four without giving her name",
          "To reception",
        ],
        3,
        "New students should give their names at reception before going to the classroom.",
      ),
      choice(
        "How can someone reach the classroom floor without using the stairs?",
        [
          "By going to the park",
          "By waiting outside until twelve",
          "By using the closed front door",
          "By using the lift beside the stairs",
        ],
        3,
        "The message says the lift beside the stairs reaches the same floor.",
      ),
      choice(
        "Why is Ana's ten o'clock arrival suitable?",
        [
          "The class finishes at ten",
          "Reception is closed then",
          "The room is downstairs",
          "Reception is open and class has not started",
        ],
        3,
        "Ten is within reception hours and before the eleven o'clock class.",
      ),
      typing(
        "Complete: The reception desk is on the ___ when you enter.",
        "left",
        "The message locates the desk on the left as a visitor enters the building.",
      ),
    ],
    write: ["sentence", "First, go to reception."],
    speak: [
      [
        "Trả lời Ana: tiếp tân ở bên trái, đến đó trước rồi vào phòng bốn lúc mười một giờ.",
        "Tell Ana reception is on the left, she should go there first and class is in room four at eleven.",
        "告诉Ana接待处在左边，应先去那里，十一点到四号教室上课。",
      ],
      "Reception is on the left. Go there first and give your name. Then find room four upstairs. The class starts at eleven.",
    ],
    sound: [
      "The reception desk is on the left.",
      ["ðə", "rɪˈsɛpʃən", "dɛsk", "ɪz", "ɑn", "ðə", "lɛft"],
      [
        "Reception nhấn âm thứ hai; giữ /sk/ cuối desk và /ft/ cuối left.",
        "Stress the second syllable of reception; keep final /sk/ in desk and /ft/ in left.",
        "reception重读第二音节，desk保留词尾/sk/，left保留/ft/。",
      ],
    ],
    review: [
      "Tóm tắt giờ tiếp tân, nơi báo tên, giờ học và phòng học cho một người mới.",
      "Summarize desk hours, where to give a name, class time and room for a new visitor.",
      "向新来者概括接待时间、报到地点、上课时间和教室。",
    ],
  },
];

export const a1ExpansionLessons: ContentLesson[] = drafts.map((draft, index) =>
  buildEnglishCandidate("en-a1", "A1", index + 13, draft),
);
