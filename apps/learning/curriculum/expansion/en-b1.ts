import type { ContentLesson } from "../../content-types.js";
import { choice, typing, point } from "../en-a1.js";
import {
  buildEnglishCandidate,
  type EnglishCandidate,
} from "./english-candidate.js";

const drafts: EnglishCandidate[] = [
  {
    title: [
      "Làm rõ khoản thu khác xác nhận đặt phòng",
      "Clarifying a charge against a booking",
      "核对预订中的额外收费",
    ],
    primarySkill: "reading",
    text: "Two weeks before a weekend language seminar, I booked a room for two nights. The confirmation email showed eighty dollars per night, breakfast and taxes included. I paid a forty-dollar deposit, so I expected to pay one hundred and twenty dollars at the hotel. When I checked in, the receptionist gave me a bill showing one hundred and forty dollars still due. My first thought was that the deposit had been forgotten. Before making that claim, I looked through each line. The forty dollars was already listed as a payment. The difference came from two breakfast charges of ten dollars each. I opened the confirmation email and showed the sentence about breakfast. I said, Could you check whether breakfast is included in my booking? The receptionist explained that the computer was displaying a room-only rate. She compared the booking reference and dates with my email, then corrected the breakfast lines. The remaining balance became one hundred and twenty dollars. I asked for the corrected bill and checked it before paying. I also confirmed the breakfast hours for the next morning. The problem was solved by comparing the same booking details in two places, rather than assuming the staff were deliberately overcharging me. Later I sent a short message to the seminar organizer saying I had checked in and would arrive at the morning session on time. I kept the confirmation and the corrected bill together in case I needed them again.",
    vi: "Hai tuần trước buổi hội thảo ngôn ngữ cuối tuần, tôi đặt phòng hai đêm. Email xác nhận ghi tám mươi đô la mỗi đêm, đã gồm bữa sáng và thuế. Tôi đặt cọc bốn mươi đô la nên dự kiến trả thêm một trăm hai mươi đô la tại khách sạn. Khi nhận phòng, tiếp tân đưa hóa đơn còn phải trả một trăm bốn mươi đô la. Ban đầu tôi nghĩ tiền cọc bị quên, nhưng trước khi kết luận, tôi xem từng dòng. Bốn mươi đô la đã được ghi nhận là thanh toán. Chênh lệch đến từ hai khoản bữa sáng, mỗi khoản mười đô la. Tôi mở email và chỉ câu nói về bữa sáng, rồi hỏi khách sạn kiểm tra việc bữa sáng đã nằm trong đặt phòng chưa. Tiếp tân giải thích máy đang hiển thị giá chỉ gồm phòng. Cô đối chiếu mã đặt chỗ và ngày với email rồi sửa các dòng bữa sáng. Số còn lại trở về một trăm hai mươi đô la. Tôi xin hóa đơn sửa và kiểm tra trước khi trả, đồng thời xác nhận giờ ăn sáng hôm sau. Vấn đề được giải quyết bằng đối chiếu cùng thông tin ở hai nơi, thay vì cho rằng nhân viên cố tình thu quá. Sau đó tôi báo ban tổ chức đã nhận phòng và sẽ đến đúng giờ buổi sáng, rồi giữ email cùng hóa đơn sửa để dùng khi cần.",
    zh: "周末语言研讨会开始前两周，我预订了两晚客房。确认邮件写明每晚八十美元，含早餐和税。我已付四十美元订金，因此预计到店再付一百二十美元。入住时，前台却给出仍需支付一百四十美元的账单。我最初以为订金被漏掉了，但先逐项查看，发现四十美元已经记为已付款。差额来自两次早餐收费，每次十美元。我打开确认邮件，指出含早餐的句子，问能否核实预订是否包括早餐。前台解释，系统显示的是不含早餐的房价。她对照邮件核对预订编号和日期后，纠正了早餐收费，剩余应付额变回一百二十美元。我索取更正账单，核对后再付款，并确认第二天早餐时间。问题通过对照两处的同一预订信息得到解决，而非先认定员工故意多收钱。之后我告诉研讨会组织者自己已入住，会准时参加早间活动，并把确认邮件与更正账单放在一起，以备再查。",
    objectives: [
      [
        "Tóm tắt điều kiện đặt phòng, khoản đã trả và khoản còn lại.",
        "Summarize booking terms, prior payment and the remaining balance.",
        "概括预订条件、已付款和剩余应付额。",
      ],
      [
        "Dùng tài liệu xác nhận để làm rõ chênh lệch mà không suy đoán động cơ.",
        "Use confirmation evidence to clarify a discrepancy without assuming intent.",
        "凭确认资料核对差额，而不揣测对方动机。",
      ],
    ],
    points: [
      point(
        [
          "Included gắn với điều kiện cụ thể",
          "Included refers to stated terms",
          "Included对应明确条款",
        ],
        [
          "Chỉ nói bữa sáng được bao gồm vì email của đặt chỗ này nêu rõ; không suy rộng cho mọi loại giá phòng.",
          "Breakfast is included because this booking's email explicitly says so; do not generalize to every room rate.",
          "这次邮件明确写含早餐，不能据此推断所有房价都包含。",
        ],
        [
          [
            "My confirmation says breakfast and taxes are included.",
            "Xác nhận của tôi ghi đã bao gồm bữa sáng và thuế.",
            "我的确认邮件写明含早餐和税。",
          ],
        ],
      ),
      point(
        [
          "Giá và số dư còn lại",
          "Rate and remaining balance",
          "单价与剩余应付额",
        ],
        [
          "Rate là giá mỗi đêm; balance ở đây là phần còn trả sau khi đã trừ cọc. Xem các dòng trước khi kết luận quên cọc.",
          "Rate is the nightly price; balance here is what remains after the deposit. Inspect the lines before claiming the deposit was missed.",
          "Rate是每晚单价，balance是扣除订金后的应付余额，应先看明细再判断订金是否遗漏。",
        ],
        [
          [
            "The rate is eighty dollars, and the remaining balance is one hundred and twenty.",
            "Giá mỗi đêm là tám mươi đô la, số còn trả là một trăm hai mươi.",
            "每晚八十美元，剩余应付一百二十美元。",
          ],
        ],
      ),
      point(
        [
          "Could you check whether",
          "Could you check whether",
          "用Could you check whether核实",
        ],
        [
          "Nêu điều cần kiểm tra cùng bằng chứng; cách hỏi này tạo cơ hội so sánh đúng đặt chỗ trước khi sửa hóa đơn.",
          "State the point to check and the evidence; this request allows the same booking to be compared before correcting the bill.",
          "说明要核实的内容和证据，便于先核对同一预订再更正账单。",
        ],
        [
          [
            "Could you check whether this charge matches my confirmation?",
            "Bạn kiểm tra khoản này có khớp xác nhận của tôi không?",
            "请核实这笔费用是否与我的确认信息一致，好吗？",
          ],
        ],
      ),
    ],
    vocabulary: [
      [
        "deposit",
        "tiền đặt cọc",
        "money paid in advance as part of an agreed payment",
        "订金",
      ],
      [
        "remaining balance",
        "số tiền còn phải trả",
        "the amount still due after earlier payments",
        "剩余应付额",
      ],
      ["charge", "khoản thu", "an amount requested for a service", "收费"],
      [
        "confirmation",
        "xác nhận",
        "a message recording an agreed booking or arrangement",
        "确认信息",
      ],
    ],
    questions: [
      {
        ...choice(
          "Listen. What nightly rate does the confirmation show?",
          [
            "Forty dollars",
            "Eighty dollars",
            "One hundred and twenty dollars",
            "One hundred and forty dollars",
          ],
          1,
          "The confirmation gives eighty dollars per night. The other figures refer to the deposit or balances.",
        ),
        skill: "listening",
      },
      choice(
        "Why is the initial assumption about the deposit incorrect?",
        [
          "The guest never paid one",
          "The forty dollars is already listed as a payment",
          "The deposit is another breakfast fee",
          "The seminar organizer paid the whole bill",
        ],
        1,
        "Checking the bill shows the deposit was applied; the discrepancy is in breakfast charges.",
      ),
      choice(
        "Which items create the twenty-dollar difference?",
        [
          "Two taxes of twenty dollars",
          "Two breakfast charges of ten dollars",
          "A new room booking",
          "An extra night",
        ],
        1,
        "The bill includes two ten-dollar breakfast charges despite the booking's included breakfast.",
      ),
      choice(
        "What evidence supports asking for a correction?",
        [
          "A guess about all hotels",
          "The confirmation's statement that breakfast is included",
          "A friend's unrelated booking",
          "The guest's opinion about the city",
        ],
        1,
        "The request relies on this booking's written confirmation, not a general expectation.",
      ),
      choice(
        "Why does the receptionist compare the reference and dates?",
        [
          "To change the seminar time",
          "To check that both records describe the same booking",
          "To add another night",
          "To remove the deposit",
        ],
        1,
        "Matching the reference and dates helps avoid comparing different bookings or rates.",
      ),
      choice(
        "What does the guest do before paying?",
        [
          "Pays the old balance without checking",
          "Checks the corrected bill",
          "Deletes the confirmation",
          "Assumes every charge is now free",
        ],
        1,
        "The guest asks for and checks the corrected bill showing the remaining one hundred and twenty dollars.",
      ),
      typing(
        "Use the confirmation's word: Breakfast is ___ in my booking.",
        "included",
        "Included means the confirmed rate already covers the stated service.",
      ),
    ],
    write: ["sentence", "Could you check whether breakfast is included?"],
    speak: [
      [
        "Trình bày điều kiện đặt phòng và tiền cọc, chỉ ra hai khoản bữa sáng rồi nhờ kiểm tra với xác nhận.",
        "Explain the booking terms and deposit, identify the two breakfast charges and request a check against the confirmation.",
        "说明预订条件和订金，指出两笔早餐费，并请对照确认邮件核实。",
      ],
      "I booked a room for two nights at eighty dollars per night, with breakfast and taxes included. I have already paid a forty-dollar deposit. The bill shows that payment, so I am not asking you to apply it again. However, it also lists two breakfast charges. My confirmation says breakfast is included. Could you compare the booking reference and dates with this email and check those lines? I expect the remaining balance to be one hundred and twenty dollars. Please give me a corrected bill if the breakfast charges are a mistake.",
    ],
    extraWriting: {
      prompt: [
        "Viết email lịch sự cho tiếp tân, dùng các số liệu đã xác nhận và nhờ làm rõ khoản bữa sáng. Phần viết mở rộng này là tùy chọn.",
        "Write a polite email to reception using the confirmed figures and asking about the breakfast charges. This extended writing is optional.",
        "给前台写一封礼貌邮件，引用已确认的金额并询问早餐费。这项拓展写作为自选。",
      ],
      model:
        "Dear Reception, I am writing about my two-night booking for the language seminar. My confirmation gives a rate of eighty dollars per night with breakfast and taxes included. I have paid a forty-dollar deposit, which appears correctly on the bill. However, the bill also includes two breakfast charges of ten dollars, leaving one hundred and forty dollars due. Could you compare these charges with my confirmation and check the booking reference and dates? I expected a remaining balance of one hundred and twenty dollars. Please send me a corrected copy if the breakfast charges were added by mistake. Thank you for your help.",
      limits: [90, 170],
      rubric: [
        [
          "Dùng đúng giá hai đêm, tiền cọc và chênh lệch bữa sáng.",
          "Use the two-night rate, deposit and breakfast discrepancy accurately.",
          "准确使用两晚房价、订金和早餐差额。",
        ],
        [
          "Phân biệt bằng chứng với suy đoán về động cơ nhân viên.",
          "Distinguish evidence from assumptions about staff intentions.",
          "区分证据和对员工动机的猜测。",
        ],
        [
          "Nêu yêu cầu kiểm tra rõ, giữ giọng lịch sự và kết thúc phù hợp.",
          "Make the checking request clear, maintain a polite tone and close appropriately.",
          "核实请求明确，语气礼貌，结尾合适。",
        ],
      ],
    },
    sound: [
      "Breakfast is included in my booking.",
      ["ˈbrɛkfəst", "ɪz", "ɪnˈkluːdɪd", "ɪn", "maɪ", "ˈbʊkɪŋ"],
      [
        "Nhấn âm thứ hai của included; có thể nhấn mạnh từ này khi đối chiếu điều kiện, không cần tăng giọng giận dữ.",
        "Stress the second syllable of included; emphasize the word to contrast the terms without using an angry tone.",
        "included重读第二音节，核对条款时可突出该词，不必用愤怒语气。",
      ],
    ],
    review: [
      "Tái dựng phép đối chiếu: tổng giá, cọc đã ghi nhận, khoản thu gây lệch và số dư sửa lại.",
      "Reconstruct the comparison: total rate, recorded deposit, disputed items and corrected balance.",
      "重新梳理总房价、已记订金、差额项目和更正余额。",
    ],
  },
  {
    title: [
      "Ghi chú rõ việc, người và hạn",
      "Taking action notes from a briefing",
      "从简报中记录任务、负责人和期限",
    ],
    primarySkill: "listening",
    text: "At Monday's team briefing, our coordinator explains several changes to the community open day. The event is still on Thursday, but it has moved from the town hall to the library hall because the old room's projector is unavailable. The doors open to visitors at half past five, and the public talk begins at six. Volunteers must arrive at quarter to five to arrange the room and test the equipment. Sam will send the final attendance figures to Mia by Wednesday noon. He should use the updated registration list, not the earlier estimate. Mia will edit the handout and send the finished file to the printer by four that afternoon. Other team members should not send separate unfinished versions to the printer. I begin taking notes, but I accidentally put the visitors' arrival time beside the volunteers' names. A colleague notices the mistake, and we ask the coordinator to repeat the two times. I correct my notes immediately. Someone suggests that forty chairs may be enough. The coordinator says the number is not confirmed and will be checked against the final registration count on Wednesday afternoon. I write chairs: awaiting confirmation rather than recording forty as a final decision. At the end, I organize my notes under place, people, actions and deadlines. The notes do not repeat every sentence of the briefing. They preserve what each person must do and clearly mark the information that still needs a later update.",
    vi: "Trong buổi họp nhóm thứ Hai, điều phối viên giải thích các thay đổi của ngày hội cộng đồng. Sự kiện vẫn diễn ra thứ Năm nhưng chuyển từ hội trường thị trấn sang thư viện vì máy chiếu phòng cũ không dùng được. Cửa mở cho khách lúc năm giờ rưỡi, bài nói công khai bắt đầu sáu giờ. Tình nguyện viên phải tới bốn giờ bốn mươi lăm để sắp phòng và thử thiết bị. Sam gửi số liệu tham dự cuối cùng cho Mia trước trưa thứ Tư. Bạn ấy cần dùng danh sách đăng ký cập nhật thay vì số ước tính cũ. Mia sửa tờ phát tay và gửi bản hoàn chỉnh tới nhà in trước bốn giờ chiều hôm đó; người khác không gửi các bản dở riêng lẻ. Tôi ghi chú nhưng đặt nhầm giờ khách đến cạnh tên tình nguyện viên. Đồng nghiệp phát hiện, chúng tôi nhờ nhắc lại hai giờ và tôi sửa ngay. Có người đề xuất bốn mươi ghế, nhưng điều phối viên nói chưa xác nhận, sẽ đối chiếu số đăng ký cuối vào chiều thứ Tư. Tôi ghi ghế đang chờ xác nhận thay vì coi bốn mươi là quyết định. Cuối buổi, tôi sắp ghi chú theo địa điểm, người, việc và hạn. Ghi chú không lặp từng câu mà giữ việc từng người phải làm, đánh dấu rõ phần còn cần cập nhật.",
    zh: "星期一的团队简报中，协调员解释社区开放日的几项变化。活动仍在星期四举行，但因旧房间投影仪无法使用，地点从市政礼堂改到图书馆礼堂。访客五点半入场，公开讲座六点开始。志愿者要四点四十五分到场布置和测试设备。Sam应在星期三中午前把最终人数数据发给Mia，使用更新后的登记名单，而不是之前的估计。Mia编辑宣传单并在当天下午四点前把完成稿送印，其他人不要另送未完成版本。我记录时误把访客入场时间写在志愿者旁边，同事发现后，我们请协调员重复两个时间，我立即更正。有人建议四十把椅子可能足够，但协调员说数量尚未确认，星期三下午要根据最终登记人数核对。我写下椅子待确认，而没有把四十当成定案。最后我按地点、人员、行动和期限整理笔记，不逐句照录，而保留各人的任务，明确标出仍待更新的信息。",
    objectives: [
      [
        "Ghi lại đúng hành động, người chịu trách nhiệm và thời hạn từ lời nói.",
        "Record actions, responsible people and deadlines accurately from speech.",
        "从口头信息中准确记录行动、负责人和期限。",
      ],
      [
        "Tách quyết định đã xác nhận khỏi con số mới đề xuất.",
        "Separate confirmed decisions from proposed figures.",
        "区分已确认的决定与提议中的数字。",
      ],
    ],
    points: [
      point(
        [
          "Giờ khác nhau cho nhóm khác nhau",
          "Different times for different groups",
          "不同人群的时间不同",
        ],
        [
          "Ghép mỗi giờ với đúng đối tượng: tình nguyện viên tới trước khách và giờ bắt đầu bài nói lại là mốc khác.",
          "Link each time to its group: volunteers arrive before visitors, and the talk has a separate starting time.",
          "把每个时间对应到正确人群：志愿者早于访客到，讲座又有单独开始时间。",
        ],
        [
          [
            "Volunteers arrive at quarter to five; visitors enter at half past five.",
            "Tình nguyện viên tới bốn giờ bốn mươi lăm; khách vào năm giờ rưỡi.",
            "志愿者四点四十五分到，访客五点半入场。",
          ],
        ],
      ),
      point(
        [
          "Ai làm gì trước mốc nào",
          "Who does what by when",
          "谁在何时之前做什么",
        ],
        [
          "Dùng tên người, động từ cụ thể và by cùng hạn; đừng chỉ chép một giờ đứng riêng.",
          "Use a person's name, a concrete action and by with the deadline rather than copying an isolated time.",
          "记录姓名、具体动作和by后的期限，而不是只记一个孤立时间。",
        ],
        [
          [
            "Sam sends the figures to Mia by Wednesday noon.",
            "Sam gửi số liệu cho Mia trước trưa thứ Tư.",
            "Sam在星期三中午前把数据发给Mia。",
          ],
        ],
      ),
      point(
        ["Awaiting confirmation", "Awaiting confirmation", "等待确认"],
        [
          "Giữ trạng thái chờ khi người nói chưa chốt; một gợi ý về bốn mươi ghế không thành quyết định chỉ vì đã được nhắc tới.",
          "Keep an item pending when it is not settled; mentioning forty chairs does not make that suggestion a decision.",
          "说话人未定案时应标记待确认，提到四十把椅子并不意味着已作决定。",
        ],
        [
          [
            "The chair count is awaiting confirmation.",
            "Số ghế đang chờ xác nhận.",
            "椅子数量仍待确认。",
          ],
        ],
      ),
    ],
    vocabulary: [
      [
        "briefing",
        "buổi phổ biến ngắn",
        "a short meeting that gives necessary information",
        "简报会",
      ],
      [
        "deadline",
        "thời hạn",
        "the latest time an action must be completed",
        "截止时间",
      ],
      ["figures", "số liệu", "numbers used to describe a situation", "数据"],
      [
        "handout",
        "tài liệu phát tay",
        "a document given to an audience",
        "分发材料",
      ],
    ],
    questions: [
      {
        ...choice(
          "Listen. When must volunteers arrive?",
          ["Half past five", "Six", "Quarter to five", "Wednesday noon"],
          2,
          "Volunteers arrive at quarter to five to set up; half past five is for visitors.",
        ),
        skill: "listening",
      },
      choice(
        "Where will the event now take place?",
        [
          "The old town hall room",
          "The printer's office",
          "The library hall",
          "Sam's classroom",
        ],
        2,
        "The venue changes to the library hall because the previous projector is unavailable.",
      ),
      choice(
        "What must Sam send to Mia?",
        [
          "An unconfirmed chair order",
          "A projector",
          "Final attendance figures",
          "Every unfinished printing file",
        ],
        2,
        "Sam's responsibility is to send the final attendance figures by Wednesday noon.",
      ),
      choice(
        "Who sends the finished handout to the printer?",
        [
          "Every team member separately",
          "Sam before the figures are ready",
          "Mia",
          "The first visitor",
        ],
        2,
        "Mia edits and sends the final file; separate unfinished versions should not be sent.",
      ),
      choice(
        "Why should forty not be written as the final chair count?",
        [
          "No one mentioned chairs",
          "The event has been cancelled",
          "It is only a suggestion awaiting confirmation",
          "The hall has exactly forty fixed seats",
        ],
        2,
        "The coordinator explicitly says the final count still needs checking.",
      ),
      choice(
        "What makes the final notes useful?",
        [
          "They copy every spoken word",
          "They remove every unknown detail",
          "They link actions, people and deadlines and mark pending information",
          "They replace every time with the talk's start time",
        ],
        2,
        "The notes preserve actionable details and uncertainty rather than treating every statement as a confirmed decision.",
      ),
      typing(
        "Use the briefing's word for midday: Sam sends the figures by Wednesday ___.",
        "noon",
        "Noon is the stated deadline for Sam's figures, distinct from Mia's four o'clock deadline.",
      ),
    ],
    write: ["sentence", "Send the figures to Mia by Wednesday noon."],
    speak: [
      [
        "Tóm tắt địa điểm, hai giờ đến, nhiệm vụ của Sam và Mia, rồi nêu số ghế còn chờ xác nhận.",
        "Summarize the venue, two arrival times, Sam's and Mia's tasks, and the chair count still awaiting confirmation.",
        "概括地点、两类到场时间、Sam与Mia的任务，并说明椅子数量待确认。",
      ],
      "The open day is still on Thursday, but the venue is now the library hall. Volunteers should arrive at quarter to five, while visitors enter at half past five. The public talk begins at six. Sam must send the attendance figures to Mia by Wednesday noon. Mia will send the finished handout to the printer by four that afternoon. We should not send separate unfinished versions. The chair count is still awaiting confirmation, so forty is not yet a final decision.",
    ],
    extraWriting: {
      prompt: [
        "Viết ghi chú hành động ngắn từ buổi phổ biến, có người, việc, hạn và phần đang chờ xác nhận. Không cần chép nguyên bài; đây là phần viết thêm tùy chọn.",
        "Write concise action notes with people, actions, deadlines and pending information. Do not copy the whole briefing; this extended writing is optional.",
        "写简明行动笔记，包含负责人、任务、期限和待确认项。不必照录整段简报，这是自选拓展写作。",
      ],
      model:
        "Venue: library hall on Thursday. Volunteers arrive at quarter to five; visitors enter at half past five; the talk starts at six. Sam sends final attendance figures to Mia by Wednesday noon. Mia edits and sends the completed handout to the printer by four that afternoon. Other members should not send separate unfinished files. Chair count: awaiting confirmation after the final registration check on Wednesday afternoon. Forty is a suggestion, not a confirmed total.",
      limits: [60, 130],
      rubric: [
        [
          "Ghép đúng người, hành động và thời hạn; phân biệt giờ khách với tình nguyện viên.",
          "Match each person, action and deadline, distinguishing visitors from volunteers.",
          "正确对应人员、行动和期限，区分访客与志愿者时间。",
        ],
        [
          "Giữ trạng thái chờ xác nhận của số ghế và không tự tạo con số cuối cùng.",
          "Keep the chair count pending and do not invent a final number.",
          "保留椅子数量待确认的状态，不编造最终数目。",
        ],
        [
          "Ghi ngắn gọn, rõ ý và dễ dùng để thực hiện công việc.",
          "Keep notes concise, clear and usable for carrying out the work.",
          "笔记简洁清楚，便于执行任务。",
        ],
      ],
    },
    sound: [
      "Please send the figures by Wednesday.",
      ["pliːz", "sɛnd", "ðə", "ˈfɪɡjɚz", "baɪ", "ˈwɛnzdeɪ"],
      [
        "Wednesday thường đọc /ˈwɛnzdeɪ/, không đọc từng chữ theo cách viết; figures giữ âm /z/ cuối.",
        "Wednesday is commonly /ˈwɛnzdeɪ/, not a letter-by-letter reading; keep final /z/ in figures.",
        "Wednesday通常读/ˈwɛnzdeɪ/，不要逐字母拼读，figures保留词尾/z/。",
      ],
    ],
    review: [
      "Không nhìn ghi chú, nêu ba cặp người–việc–hạn và một điều chưa chốt.",
      "Without the notes, recall three person-action-deadline links and one unsettled item.",
      "不看笔记，回忆三组人员、行动与期限对应关系，以及一个待定项。",
    ],
  },
  {
    title: [
      "Viết đơn có dẫn chứng kinh nghiệm",
      "Supporting an application with experience",
      "用具体经历支持申请",
    ],
    primarySkill: "reading",
    text: "Our local museum is looking for volunteers for one weekend shift. The advertisement asks volunteers to welcome visitors, explain simple directions and keep a record of group bookings. Training is available, so applicants do not need to know every exhibition in advance. Lan wants to apply. Her first draft says she is hardworking and has excellent communication skills, but it gives no examples. A classmate asks what she has actually done that relates to the work. Lan remembers helping at six college open days. At one event she welcomed about thirty visitors, checked the room list and helped a family find the lift. When she was unsure about an entrance, she asked a member of staff before giving directions. She also helped keep a booking list in order. In her revised application, she describes these actions and explains how they connect with the museum tasks. She does not claim to be an expert guide or fluent in three languages. She says she can use clear English for simple visitor questions and is willing to take the training. She can work on Saturday afternoons or Sundays, but not Saturday mornings because she has a regular job then. She asks whether those times fit the available shifts. Before sending the application, she checks that the examples are accurate and removes an unrelated paragraph about her favorite films. The revised message gives the coordinator useful evidence and a clear question about availability. It does not guarantee that Lan will be selected.",
    vi: "Bảo tàng địa phương tuyển tình nguyện viên cho một ca cuối tuần. Quảng cáo yêu cầu đón khách, chỉ đường đơn giản và giữ danh sách đặt chỗ của nhóm. Có đào tạo nên ứng viên không cần biết trước mọi khu trưng bày. Lan muốn ứng tuyển. Bản đầu chỉ nói chăm chỉ, giao tiếp rất tốt nhưng không có ví dụ. Bạn học hỏi Lan đã thực sự làm gì liên quan. Lan nhớ từng hỗ trợ sáu ngày hội ở trường. Một lần, cô đón khoảng ba mươi khách, kiểm tra danh sách phòng và giúp một gia đình tìm thang máy. Khi chưa chắc về lối vào, cô hỏi nhân viên trước khi chỉ đường, đồng thời từng sắp xếp danh sách đặt chỗ. Bản sửa mô tả các hành động đó và liên hệ với việc ở bảo tàng. Lan không nhận mình là hướng dẫn viên chuyên gia hay thông thạo ba thứ tiếng. Cô nói dùng được tiếng Anh rõ ràng cho câu hỏi đơn giản và sẵn sàng học khóa đào tạo. Cô rảnh chiều thứ Bảy hoặc Chủ nhật, không rảnh sáng thứ Bảy vì đi làm. Cô hỏi giờ đó có phù hợp ca cần tuyển không. Trước khi gửi, cô kiểm tra dẫn chứng và bỏ đoạn không liên quan về phim yêu thích. Thư mới giúp điều phối viên có bằng chứng và câu hỏi lịch rảnh rõ ràng, chứ chưa bảo đảm Lan được chọn.",
    zh: "当地博物馆招募周末一班的志愿者，广告要求接待访客、说明简单路线并记录团体预约。馆方提供培训，因此申请者不必事先了解所有展览。Lan想申请，初稿只说自己勤奋、沟通能力出色，却没举例。同学问她实际做过什么相关工作。Lan想起曾协助六次学院开放日，其中一次接待约三十位访客，核对房间名单，并帮助一家人找到电梯。不确定入口时，她先向员工确认再指路，还帮忙整理过预约名单。修改后的申请描述这些行动，并联系博物馆任务。她不自称专业导游或精通三种语言，而说明能用清楚英语回答简单访客问题，也愿意参加培训。她周六下午或周日有空，周六上午要做固定工作，因此询问是否符合可选班次。发送前，她核实例子并删除与工作无关的电影爱好段落。新邮件提供有用证据和明确的时间问题，但并不保证她会获选。",
    objectives: [
      [
        "Thay nhận xét chung bằng hành động cụ thể liên quan vị trí ứng tuyển.",
        "Replace general claims with concrete actions relevant to an application.",
        "用与申请岗位相关的具体行动替代笼统自评。",
      ],
      [
        "Nêu năng lực và lịch rảnh trung thực, cùng câu hỏi cần xác nhận.",
        "State skills and availability honestly, with a question requiring confirmation.",
        "诚实说明能力与空闲时间，并提出需确认的问题。",
      ],
    ],
    points: [
      point(
        ["Hành động làm dẫn chứng", "Actions as evidence", "用行动提供证据"],
        [
          "Nêu việc đã làm, bối cảnh và kết quả cụ thể giúp người đọc hiểu kỹ năng hơn câu tự khen không có dẫn chứng.",
          "A specific action, context and outcome show a skill more clearly than unsupported praise.",
          "具体行动、背景和结果，比没有例子的自我赞扬更能说明能力。",
        ],
        [
          [
            "At a college open day, I welcomed visitors and checked the room list.",
            "Trong ngày hội ở trường, tôi đón khách và kiểm tra danh sách phòng.",
            "学院开放日时，我接待访客并核对房间名单。",
          ],
        ],
      ),
      point(
        [
          "Liên hệ với yêu cầu",
          "Connect experience to the role",
          "将经历与岗位要求联系",
        ],
        [
          "Chọn dẫn chứng tương ứng nhiệm vụ trong quảng cáo; đón khách và quản lý danh sách phù hợp hơn một đoạn về sở thích không liên quan.",
          "Select examples matching the advertised tasks; welcoming visitors and organizing lists are more relevant than an unrelated hobby paragraph.",
          "选择与广告任务对应的例子，接待访客和整理名单比无关爱好更切题。",
        ],
        [
          [
            "This experience would help me welcome visitors at the museum.",
            "Kinh nghiệm này sẽ giúp tôi đón khách tại bảo tàng.",
            "这段经历能帮助我在博物馆接待访客。",
          ],
        ],
      ),
      point(
        [
          "Lịch rảnh có giới hạn",
          "Availability with clear limits",
          "说明可用时间及限制",
        ],
        [
          "Nêu thời gian có thể làm và ngoại lệ, rồi hỏi ca phù hợp; nêu lịch rảnh không có nghĩa đã được phân ca.",
          "Give available times and exceptions, then ask which shifts fit; stating availability does not mean a shift is already assigned.",
          "说明有空时间与例外，再询问合适班次，提供时间不代表已经排班。",
        ],
        [
          [
            "I am available on Saturday afternoons or Sundays. Would those times fit a shift?",
            "Tôi rảnh chiều thứ Bảy hoặc Chủ nhật. Giờ đó có phù hợp ca nào không?",
            "我周六下午或周日有空，这些时间符合班次吗？",
          ],
        ],
      ),
    ],
    vocabulary: [
      [
        "applicant",
        "ứng viên",
        "someone asking to be considered for a position",
        "申请者",
      ],
      [
        "relevant",
        "liên quan; phù hợp",
        "connected to the purpose or question",
        "相关的",
      ],
      [
        "availability",
        "thời gian có thể tham gia",
        "the times when someone can take part",
        "可用时间",
      ],
      ["shift", "ca làm", "a scheduled period of work", "班次"],
    ],
    questions: [
      {
        ...choice(
          "Listen. Which times can Lan offer?",
          [
            "Every Saturday morning",
            "Every weekday",
            "Only Friday nights",
            "Saturday afternoons or Sundays",
          ],
          3,
          "Lan has a regular Saturday-morning job and offers afternoons or Sundays instead.",
        ),
        skill: "listening",
      },
      choice(
        "What is weak about the first draft?",
        [
          "It contains no greeting at all",
          "It asks a question about shifts",
          "It admits training is available",
          "Its positive claims have no concrete examples",
        ],
        3,
        "The first draft says hardworking and excellent communication skills without describing supporting actions.",
      ),
      choice(
        "Which experience directly supports the advertised duties?",
        [
          "Watching favorite films",
          "Inventing expert qualifications",
          "Knowing every exhibition before applying",
          "Welcoming visitors and organizing a booking list",
        ],
        3,
        "Those actions match greeting visitors, giving directions and keeping group-booking records.",
      ),
      choice(
        "What does Lan's response to an uncertain entrance show?",
        [
          "She always guesses quickly",
          "She refuses to help anyone",
          "She knows every museum route",
          "She checks with staff before giving uncertain directions",
        ],
        3,
        "The example shows careful communication rather than pretending to know an answer.",
      ),
      choice(
        "Why does Lan ask about available shifts?",
        [
          "She has already been appointed manager",
          "She can work every possible hour",
          "The museum has no opening times",
          "Her offered availability still needs to match the museum's needs",
        ],
        3,
        "She has given possible times, but the coordinator must confirm whether they fit.",
      ),
      choice(
        "What does the revised application establish?",
        [
          "A guaranteed appointment",
          "Fluency in three languages",
          "That films are the museum's main task",
          "Relevant examples and a clear availability question",
        ],
        3,
        "It improves the evidence and clarity of the application without guaranteeing selection.",
      ),
      typing(
        "Use the advertisement's work-period word: Lan is applying for one weekend ___.",
        "shift",
        "Shift names the scheduled work period; Lan asks which one could match her availability.",
      ),
    ],
    write: ["sentence", "I am available on Saturday afternoons or Sundays."],
    speak: [
      [
        "Trình bày kinh nghiệm đón khách, một lần kiểm tra khi chưa chắc và lịch rảnh phù hợp; không tự nhận năng lực chưa có.",
        "Describe visitor experience, a time you checked uncertain information and suitable availability without inventing qualifications.",
        "说明接待经历、不确定时如何核实，以及合适时间，不虚构资历。",
      ],
      "I would like to apply for a weekend volunteer shift. I have helped at six college open days, where I welcomed visitors, checked room information and helped organize a booking list. When I was unsure about an entrance, I asked a member of staff before giving directions. These experiences relate to the museum's visitor tasks. I can use clear English for simple questions and would be happy to take the training. I am available on Saturday afternoons or Sundays. Could you tell me whether those times fit an available shift?",
    ],
    extraWriting: {
      prompt: [
        "Viết thư ứng tuyển có hai dẫn chứng cụ thể và lịch rảnh rõ ràng. Không thêm bằng cấp hoặc kinh nghiệm ngoài tình huống; phần mở rộng là tùy chọn.",
        "Write an application with two concrete examples and clear availability. Do not invent qualifications or experience beyond the scenario; this extension is optional.",
        "写一封申请，提供两个具体例子并明确可用时间，不增添情境外的资历或经历。这是自选拓展。",
      ],
      model:
        "Dear Volunteer Coordinator, I would like to apply for a weekend shift at the museum. I have helped at six college open days. At one event I welcomed about thirty visitors and checked the room list so I could direct them correctly. I also helped organize group bookings. When I was uncertain about an entrance, I checked with staff rather than guessing. I believe these experiences would help with your visitor tasks, and I am willing to take the training. I am available on Saturday afternoons or Sundays, but not Saturday mornings. Could you tell me whether this availability fits one of your shifts? Thank you for considering my application.",
      limits: [90, 170],
      rubric: [
        [
          "Dùng dẫn chứng có trong tình huống và liên hệ với nhiệm vụ bảo tàng.",
          "Use evidence from the scenario and connect it to museum duties.",
          "使用情境中的证据，并联系博物馆任务。",
        ],
        [
          "Nêu đúng lịch rảnh, giới hạn và câu hỏi về ca làm.",
          "State availability, its limits and the shift question accurately.",
          "准确说明可用时间、限制和班次问题。",
        ],
        [
          "Giữ cấu trúc thư rõ ràng, giọng lịch sự và không phóng đại năng lực.",
          "Use a clear letter structure and polite tone without exaggerating skills.",
          "信件结构清晰、语气礼貌，不夸大能力。",
        ],
      ],
    },
    sound: [
      "I am available on Sunday.",
      ["aɪ", "æm", "əˈveɪləbəl", "ɑn", "ˈsʌndeɪ"],
      [
        "Available nhấn âm chứa /veɪ/; ngắt theo ý để người nghe nhận rõ ngày có thể làm.",
        "Stress /veɪ/ in available and phrase the sentence so the offered day is clear.",
        "available重读/veɪ/，按意思分组，让听者听清可用日期。",
      ],
    ],
    review: [
      "Chọn hai chi tiết chứng minh kỹ năng và nói một giới hạn lịch rảnh cần xác nhận.",
      "Choose two details that evidence skills and state one availability limit needing confirmation.",
      "选择两项能证明技能的细节，并说明一项需确认的时间限制。",
    ],
  },
  {
    title: [
      "Mô tả quy trình và đề xuất một sửa đổi",
      "A process and one practical improvement",
      "描述流程并提出一项改进",
    ],
    primarySkill: "reading",
    text: "Our study centre lends headphones to learners who need them for listening practice. The current borrowing process has several steps. A learner asks at reception, a member of staff checks the available equipment and the learner tries the headphones briefly. Staff then record the learner's name and the item code before handing over the equipment. The return process is less clear. Learners leave returned headphones on a shared table, and staff update the record when they have time. Last week two similar pairs were left beside each other with their labels facing down. One learner later received a reminder about equipment she had already returned. At first the team suggested sending more reminders, but that would not fix the gap between physical return and the recorded status. I describe the problem in a short process report and suggest one change: a checked handover at the return desk. A member of staff reads the item code, marks it returned and then puts it in a separate tray. The learner can see the confirmation before leaving. This does not require a new borrowing form or a complete replacement of the system. However, it may make the desk busier just after class. We propose a one-week trial and agree to record both mistaken reminders and waiting times. If errors decrease without an unreasonable queue, we can keep the change. If queues become too long, we will adjust staffing or the handover arrangement rather than claiming that the first idea solved every problem.",
    vi: "Trung tâm cho học viên cần luyện nghe mượn tai nghe. Quy trình mượn hiện tại gồm hỏi tiếp tân, nhân viên kiểm tra thiết bị còn sẵn, học viên thử nhanh, rồi nhân viên ghi tên và mã món trước khi giao. Quy trình trả chưa rõ bằng: học viên để tai nghe trên bàn chung, nhân viên cập nhật khi có thời gian. Tuần trước, hai bộ giống nhau nằm cạnh nhau với nhãn úp xuống. Sau đó một học viên nhận nhắc trả món mình đã trả rồi. Nhóm ban đầu đề nghị gửi thêm nhắc nhở, nhưng việc đó không lấp khoảng trống giữa trả thật và trạng thái đã ghi. Tôi mô tả vấn đề trong báo cáo ngắn và đề xuất một thay đổi: bàn giao có kiểm tra ở quầy trả. Nhân viên đọc mã, đánh dấu đã trả rồi đặt vào khay riêng; học viên thấy xác nhận trước khi đi. Không cần phiếu mượn mới hay thay cả hệ thống, nhưng quầy có thể bận hơn sau giờ học. Nhóm thử một tuần, theo dõi cả nhắc nhầm lẫn thời gian chờ. Nếu lỗi giảm mà hàng chờ không quá mức thì giữ cách làm. Nếu chờ lâu, nhóm điều chỉnh người trực hoặc cách bàn giao, không tuyên bố ý tưởng đầu đã giải quyết mọi vấn đề.",
    zh: "学习中心把耳机借给需要练听力的学员。现有借用流程是：学员到前台申请，员工查可用设备，学员简单试用，然后员工记录姓名和设备编号再交出。归还流程却不够清楚：学员把耳机放在共用桌上，员工有空才更新记录。上周两副相似耳机并排放着，标签朝下，之后一位已归还的学员仍收到催还通知。团队起初建议多发提醒，但这不能填补实物归还与记录状态之间的缺口。我在简短流程报告中描述问题，只建议改一处：在归还处当面核验交接。员工读编号、标记归还，再放入单独托盘，学员离开前可以看到确认。这不需要新借用表或更换整个系统，但下课后前台可能更忙。我们建议试行一周，同时记录误发提醒和排队时间。若错误减少且队伍不过长，就保留；若等待太久，则调整人手或交接安排，而不是声称第一个想法已解决所有问题。",
    objectives: [
      [
        "Mô tả các bước hiện tại và vị trí phát sinh lỗi.",
        "Describe the current steps and locate the point where errors occur.",
        "描述现有步骤并定位出错环节。",
      ],
      [
        "Đề xuất một thay đổi có cơ chế, giới hạn và cách thử.",
        "Propose one change with a mechanism, limitation and way to test it.",
        "提出一项包含原理、限制和测试方法的改进。",
      ],
    ],
    points: [
      point(
        [
          "Trình tự trước và sau",
          "Before and after in a process",
          "流程中的前后顺序",
        ],
        [
          "Dùng before hoặc then để nêu rõ thứ tự; ở quy trình mới, ghi nhận trả phải diễn ra trước khi cất thiết bị.",
          "Use before or then to make the order clear; in the proposed return process, recording comes before storage.",
          "用before或then说清顺序，新流程要求先登记归还，再收好设备。",
        ],
        [
          [
            "Record the return before putting the headphones away.",
            "Ghi nhận việc trả trước khi cất tai nghe.",
            "先登记归还，再把耳机收好。",
          ],
        ],
      ),
      point(
        ["Sửa nguyên nhân gần", "Address the immediate cause", "处理直接原因"],
        [
          "Nhắc nhiều hơn không sửa được ghi nhận chậm. Bàn giao kiểm tra nối hành động trả thật với việc cập nhật hồ sơ.",
          "More reminders do not fix delayed recording. A checked handover links the physical return to the record update.",
          "更多提醒不能修复登记滞后，当面核验把实物归还和记录更新连接起来。",
        ],
        [
          [
            "The problem is not a missing reminder; the return has not been recorded.",
            "Vấn đề không phải thiếu lời nhắc; việc trả chưa được ghi nhận.",
            "问题并非少了提醒，而是归还尚未登记。",
          ],
        ],
      ),
      point(
        [
          "Một đề xuất có điều kiện đánh giá",
          "A proposal with evaluation conditions",
          "带有评估条件的建议",
        ],
        [
          "Nêu cả tác dụng mong đợi và chi phí chờ đợi; dùng thử và đo thay vì hứa loại bỏ mọi lỗi.",
          "State the expected benefit and waiting-time cost; trial and measure instead of promising to remove every error.",
          "同时说明预期收益和等待成本，通过试行衡量，不承诺消除所有错误。",
        ],
        [
          [
            "We will compare mistaken reminders and waiting times during the trial.",
            "Chúng tôi sẽ đối chiếu nhắc nhầm và thời gian chờ trong đợt thử.",
            "试行期间我们会比较误发提醒和等待时间。",
          ],
        ],
      ),
    ],
    vocabulary: [
      [
        "handover",
        "việc bàn giao",
        "passing responsibility or an item to another person",
        "交接",
      ],
      [
        "record",
        "ghi nhận",
        "write or store information so it can be checked later",
        "记录",
      ],
      ["trial", "đợt thử", "a limited test before a wider decision", "试行"],
      ["queue", "hàng chờ", "people waiting in order for a service", "队伍"],
    ],
    questions: [
      {
        ...choice(
          "Listen. When is equipment recorded during borrowing?",
          [
            "Only after a reminder",
            "Before staff hand it over",
            "At the end of every month",
            "After another learner returns it",
          ],
          1,
          "The borrowing steps record the name and item code before handover.",
        ),
        skill: "listening",
      },
      choice(
        "What creates the problem in the old return process?",
        [
          "Learners cannot ask at reception",
          "Physical returns and record updates happen at different times",
          "Every headphone has a unique shape",
          "There are too many confirmation screens",
        ],
        1,
        "Staff update the record later, so equipment can be physically returned while still appearing borrowed.",
      ),
      choice(
        "Why would sending more reminders be insufficient?",
        [
          "All reminders are always wrong",
          "It does not fix the missing return update",
          "Learners never use headphones",
          "The centre has no reception desk",
        ],
        1,
        "The error is the gap in recording, which extra reminders do not close.",
      ),
      choice(
        "What is the proposed order at the return desk?",
        [
          "Store first and record next week",
          "Read the code, record the return, then use the separate tray",
          "Send a reminder, then ask whose item it is",
          "Replace all forms before accepting returns",
        ],
        1,
        "The checked handover ties the code and record to the physical item before storage.",
      ),
      choice(
        "What possible drawback is acknowledged?",
        [
          "The names will disappear",
          "The desk may become busier after class",
          "No learner can borrow again",
          "The headphones will stop working",
        ],
        1,
        "The proposal may increase immediate desk work and queues, which the trial must measure.",
      ),
      choice(
        "What would justify keeping the change?",
        [
          "A claim that all errors are impossible",
          "Fewer mistaken reminders with a reasonable wait",
          "An increase in every queue",
          "Only a new name for the same table",
        ],
        1,
        "The trial considers both error reduction and waiting time, not a single positive claim.",
      ),
      typing(
        "Use the report's testing word: We propose a one-week ___.",
        "trial",
        "Trial means a limited test whose results can support or change the proposal.",
      ),
    ],
    write: ["sentence", "Record the return before putting the item away."],
    speak: [
      [
        "Mô tả khoảng trống giữa trả thiết bị và ghi nhận, đề xuất bàn giao kiểm tra và giải thích cách thử hiệu quả.",
        "Describe the physical-return versus record gap, propose checked handover and explain how its effect would be tested.",
        "说明实物归还与记录的缺口，提出核验交接并解释如何测试效果。",
      ],
      "The borrowing process records equipment before it is handed over, but returns are updated later. That delay can produce reminders for items already returned. I suggest a checked handover at the return desk: staff read the code, mark the return and then store the item separately. This should reduce mismatches, although it may create a queue after class. We should try it for one week and compare mistaken reminders with waiting times before deciding whether to keep or adjust the change.",
    ],
    extraWriting: {
      prompt: [
        "Viết báo cáo quy trình ngắn: nêu cách hiện tại, nguyên nhân nhắc nhầm, một sửa đổi và hai điều cần đo. Đây là phần mở rộng tùy chọn.",
        "Write a short process report: describe current practice, the reminder error's cause, one change and two measures. This is optional extended writing.",
        "写简短流程报告，说明现状、误发提醒的原因、一项改进和两个衡量指标。这是自选拓展。",
      ],
      model:
        "At present, learners leave returned headphones on a shared table and staff update the record later. This delay can make a returned item appear still borrowed. I suggest checking the handover at the return desk. Staff should read the item code, record the return and put the equipment in a separate tray while the learner sees the confirmation. The change may reduce mismatches but could increase queues after class. A one-week trial should measure both mistaken reminders and waiting times. We can then keep the improvement or adjust staffing if the wait is too long.",
      limits: [90, 170],
      rubric: [
        [
          "Mô tả đúng khoảng trống giữa hành động thực tế và ghi nhận.",
          "Describe the gap between physical action and recording accurately.",
          "准确描述实际动作与记录之间的缺口。",
        ],
        [
          "Nêu một sửa đổi cụ thể theo đúng thứ tự, không chỉ thêm tên phương pháp.",
          "Give one concrete ordered change rather than only naming a method.",
          "提出顺序明确的具体改动，而不只报一个方法名称。",
        ],
        [
          "Nhắc lợi ích, giới hạn hàng chờ và cách đo trong đợt thử.",
          "Include the benefit, queue limitation and trial measurements.",
          "说明收益、排队限制和试行衡量方式。",
        ],
      ],
    },
    sound: [
      "Please record the return before putting it away.",
      ["pliːz", "rɪˈkɔrd", "ðə", "rɪˈtɝn", "bɪˈfɔr", "ˈpʊtɪŋ", "ɪt", "əˈweɪ"],
      [
        "Record là động từ trong câu này nên nhấn âm sau; ngắt theo hai bước ghi nhận rồi cất đi.",
        "Record is a verb here, with second-syllable stress; phrase the recording and storage steps clearly.",
        "这里record是动词，重读第二音节，按登记和收好两个步骤清楚分组。",
      ],
    ],
    review: [
      "Giải thích thay đổi sẽ tác động lỗi ra sao và điều gì vẫn cần thử để biết chắc.",
      "Explain how the change addresses the error and what still requires testing.",
      "解释改动如何处理错误，以及还有什么需要试行验证。",
    ],
  },
  {
    title: [
      "Sửa hiểu nhầm trong cuộc hẹn",
      "Repairing a misunderstanding",
      "修复一次沟通误解",
    ],
    primarySkill: "reading",
    text: "On Wednesday, Mia and I discuss meeting to prepare a presentation. Her message says, Let's meet next Friday at five in the library. I understand next Friday as the coming Friday, the twelfth on our class calendar. Mia means the Friday of the following week, the nineteenth. We both reply that the plan sounds fine, but neither of us writes the full date. On the twelfth I arrive at the library and cannot find her. I begin writing an annoyed message accusing her of forgetting. Before sending it, I read our earlier conversation again. The original wording does not show which calendar date we confirmed, because we never actually confirmed one. I call Mia and explain what I understood. She explains her interpretation, and we realize why our plans differ. I say, Let me check that I understood correctly: you mean Friday the nineteenth, not today? She confirms that and apologizes for not making the date clearer. I also acknowledge that I could have checked instead of assuming. We agree on Friday the nineteenth at five in the afternoon in room two, and we each repeat the details. I send one clear written confirmation afterward. Our repair works because we describe the two interpretations and settle the missing details. We do not need to decide that one person was deliberately careless. In later arrangements, we include the day, date, time and exact meeting point rather than relying on a relative phrase alone.",
    vi: "Thứ Tư, Mia và tôi bàn hẹn chuẩn bị thuyết trình. Tin nhắn ghi gặp thứ Sáu tới lúc năm giờ ở thư viện. Tôi hiểu là thứ Sáu gần nhất, ngày mười hai trên lịch lớp; Mia hiểu thứ Sáu tuần sau nữa, ngày mười chín. Cả hai nói đồng ý nhưng không viết đủ ngày. Ngày mười hai tôi tới mà không thấy Mia, bắt đầu soạn tin bực bội trách bạn quên. Trước khi gửi, tôi đọc lại và nhận ra lời hẹn cũ không cho biết ngày cụ thể vì chúng tôi chưa xác nhận. Tôi gọi giải thích cách mình hiểu; Mia nói cách hiểu của bạn ấy, và chúng tôi thấy nguyên nhân khác nhau. Tôi hỏi lại có phải thứ Sáu ngày mười chín chứ không phải hôm nay. Mia xác nhận và xin lỗi vì chưa nói rõ; tôi cũng nhận mình có thể hỏi thay vì đoán. Cả hai chốt thứ Sáu ngày mười chín, năm giờ chiều, phòng hai, mỗi người nhắc lại rồi tôi gửi xác nhận rõ ràng. Việc sửa hiểu nhầm hiệu quả vì mô tả hai cách hiểu và thống nhất chi tiết thiếu, không cần kết luận ai cố tình thiếu trách nhiệm. Các lần sau chúng tôi ghi cả thứ, ngày, giờ và điểm gặp thay vì chỉ dùng cách nói tương đối.",
    zh: "星期三，Mia和我商量见面准备展示。她发消息说下个星期五五点在图书馆见。我理解为即将到来的星期五，也就是班级日历上的十二日；Mia指的是再后一周的星期五，十九日。我们都回复说可以，却都没写完整日期。十二日我到图书馆找不到她，开始写生气的消息，指责她忘了约定。发送前我重读对话，发现原文没有确认具体日期，因为我们实际上从没确认过。我给Mia打电话，说明自己的理解，她也解释了她的意思，我们终于发现差异。我问：让我确认一下，你指的是十九日星期五，不是今天，对吗？她确认并为没说清日期道歉，我也承认自己本可以先核实而不是假定。我们重新约定十九日星期五下午五点在二号室，各自重复细节，我随后发出明确书面确认。修复成功，是因为我们说明两种理解并补齐细节，不必断定谁故意不负责任。之后约时间，我们会写明星期、日期、时间和具体地点，不只依赖相对说法。",
    objectives: [
      [
        "Mô tả hai cách hiểu khác nhau dựa trên lời nhắn thực tế.",
        "Describe two interpretations using the actual message.",
        "依据原消息说明两种不同理解。",
      ],
      [
        "Dùng câu xác nhận để sửa chi tiết còn mơ hồ.",
        "Use a checking question to repair an ambiguous detail.",
        "用确认问题修复模糊细节。",
      ],
    ],
    points: [
      point(
        [
          "Cách nói tương đối có thể mơ hồ",
          "Relative wording may be ambiguous",
          "相对说法可能不明确",
        ],
        [
          "Next Friday trong tình huống này được hai người hiểu khác nhau; cần đối chiếu ngày trên lịch chứ không mặc định một cách hiểu đã được đồng ý.",
          "Next Friday has two interpretations in this situation; check the calendar date instead of assuming one was agreed.",
          "这个情境中双方对next Friday理解不同，应核对日历日期，不能假定某种理解已被同意。",
        ],
        [
          [
            "Do you mean Friday the nineteenth?",
            "Bạn muốn nói thứ Sáu ngày mười chín phải không?",
            "你指的是十九日星期五吗？",
          ],
        ],
      ),
      point(
        ["Nêu mình đã hiểu gì", "State what you understood", "说明自己的理解"],
        [
          "I understood diễn đạt cách hiểu của mình, không khẳng định đối phương đã cố ý làm sai.",
          "I understood states your interpretation without claiming the other person acted deliberately.",
          "I understood说明自己的理解，而不宣称对方是故意做错。",
        ],
        [
          [
            "I understood the message as the coming Friday.",
            "Tôi hiểu tin nhắn là thứ Sáu gần nhất.",
            "我把消息理解为即将到来的星期五。",
          ],
        ],
      ),
      point(
        ["Xác nhận đủ chi tiết", "Confirm all key details", "确认完整细节"],
        [
          "Sau khi sửa, nhắc lại ngày, giờ và phòng; một lời đồng ý chung chưa giải quyết được chi tiết thiếu.",
          "After repairing the misunderstanding, repeat the date, time and room; a general agreement alone does not settle missing details.",
          "修复后重复日期、时间和房间，仅笼统同意不能补齐缺少的信息。",
        ],
        [
          [
            "Friday the nineteenth, at five in the afternoon, in room two. Is that correct?",
            "Thứ Sáu ngày mười chín, năm giờ chiều, phòng hai. Đúng chứ?",
            "十九日星期五下午五点，二号室，对吗？",
          ],
        ],
      ),
    ],
    vocabulary: [
      [
        "interpretation",
        "cách hiểu",
        "the meaning someone takes from words or events",
        "理解方式",
      ],
      [
        "relative",
        "tương đối; phụ thuộc mốc tham chiếu",
        "understood in relation to another time or point",
        "相对的",
      ],
      [
        "acknowledge",
        "thừa nhận; ghi nhận",
        "recognize a fact or your part in a situation",
        "承认；认可",
      ],
      [
        "confirmation",
        "lời xác nhận",
        "a statement making agreed details explicit",
        "确认",
      ],
    ],
    questions: [
      {
        ...choice(
          "Listen. Which date does Mia intend?",
          [
            "The twelfth",
            "The nineteenth",
            "The following Wednesday",
            "No Friday at all",
          ],
          1,
          "Mia intends Friday the nineteenth, while the speaker initially expects the twelfth.",
        ),
        skill: "listening",
      },
      choice(
        "What is missing from the original agreement?",
        [
          "Any mention of a library",
          "An explicit calendar date",
          "A time of day",
          "A reason for meeting",
        ],
        1,
        "The message names Friday and five but does not confirm which date.",
      ),
      choice(
        "Why does the speaker pause before sending the annoyed message?",
        [
          "Mia has already arrived",
          "Reviewing the conversation reveals an unconfirmed assumption",
          "The library has no rooms",
          "The presentation is cancelled",
        ],
        1,
        "Reading the actual wording shows that neither person had confirmed the full date.",
      ),
      choice(
        "Which question helps repair the misunderstanding?",
        [
          "Why are you always careless?",
          "Do you mean Friday the nineteenth, not today?",
          "Can every library close?",
          "Why did you delete the date?",
        ],
        1,
        "It checks the uncertain detail without inventing a pattern of deliberate behavior.",
      ),
      choice(
        "What is the final meeting point?",
        [
          "Any room in town",
          "Room two in the library",
          "The original classroom outside",
          "The seminar hotel",
        ],
        1,
        "The repaired arrangement includes room two as well as the date and time.",
      ),
      choice(
        "Why do both repeat the final details?",
        [
          "To prove every earlier word was wrong",
          "To confirm the same concrete arrangement",
          "To avoid writing anything afterward",
          "To blame another person",
        ],
        1,
        "Repeating the date, time and place checks shared understanding rather than a vague yes.",
      ),
      typing(
        "Use the passage's word: Mia explains her ___ of next Friday.",
        "interpretation",
        "Interpretation names the meaning she took from the relative phrase.",
      ),
    ],
    write: ["sentence", "Let me check that I understood correctly."],
    speak: [
      [
        "Giải thích hai cách hiểu của next Friday, nhận phần giả định của mình và xác nhận lại lịch cụ thể.",
        "Explain the two meanings of next Friday, acknowledge your assumption and confirm a concrete arrangement.",
        "说明对next Friday的两种理解，承认自己的假定并确认具体安排。",
      ],
      "I think we understood next Friday differently. I thought it meant the twelfth, but you meant the nineteenth. Our earlier message did not include a full date, so I should have checked instead of assuming. Let me confirm the new arrangement: Friday the nineteenth at five in the afternoon in room two in the library. Is that what you mean? If so, I will send those details in one written confirmation so we can both check the same plan.",
    ],
    extraWriting: {
      prompt: [
        "Viết tin nhắn sửa hiểu nhầm, nêu hai cách hiểu và xác nhận lại đủ ngày, giờ, nơi. Không cáo buộc động cơ không có bằng chứng; phần mở rộng tùy chọn.",
        "Write a repair message explaining the two interpretations and confirming date, time and place. Do not accuse someone of an unsupported motive; this extension is optional.",
        "写消息修复误解，说明两种理解并确认日期、时间、地点，不无依据地指责动机。这是自选拓展。",
      ],
      model:
        "Hi Mia, I realize we understood next Friday differently. I expected the twelfth, while you meant the nineteenth. I checked our earlier message and saw that neither of us had written the full date. I am sorry I assumed we meant the same Friday. Let me confirm the new plan: Friday the nineteenth at five in the afternoon in room two in the library. Please tell me if any detail is still different from your understanding. Once we agree, I will keep this written confirmation so we can refer to the same date and place. Thank you for explaining what you meant.",
      limits: [90, 170],
      rubric: [
        [
          "Phân biệt đúng hai ngày và nguyên nhân thiếu xác nhận.",
          "Distinguish the two dates and the missing confirmation accurately.",
          "准确区分两个日期及缺少确认的原因。",
        ],
        [
          "Dùng giọng hợp tác, không tự khẳng định ý đồ người khác.",
          "Use a cooperative tone without claiming another person's intention.",
          "语气合作，不擅自断言他人的意图。",
        ],
        [
          "Nêu đầy đủ lịch mới và đề nghị người nhận xác nhận.",
          "Give the complete new arrangement and ask the recipient to confirm.",
          "完整说明新安排，并请对方确认。",
        ],
      ],
    },
    sound: [
      "Let me check that I understood correctly.",
      ["lɛt", "miː", "tʃɛk", "ðæt", "aɪ", "ˌʌndɚˈstʊd", "kəˈrɛktli"],
      [
        "Understood nhấn phần /stʊd/ và correctly nhấn âm thứ hai; dùng nhịp bình tĩnh khi xin xác nhận.",
        "Stress /stʊd/ in understood and the second syllable of correctly; keep a calm checking rhythm.",
        "understood重读/stʊd/，correctly重读第二音节，确认时保持平静节奏。",
      ],
    ],
    review: [
      "Nhớ lại chi tiết mơ hồ, hai cách hiểu và một câu hỏi xác nhận không đổ lỗi.",
      "Recall the ambiguous detail, two interpretations and a non-accusing checking question.",
      "回忆模糊细节、两种理解和一句不指责的确认问题。",
    ],
  },
  {
    title: [
      "Đối chiếu quảng cáo với điều kiện sử dụng",
      "Comparing an advertisement with its conditions",
      "对照广告与实际使用条件",
    ],
    primarySkill: "reading",
    text: "Sam sees an advertisement for a swimming-pool pass while planning his monthly activities. The headline says Unlimited visits for twenty dollars a month. He first assumes this means he can enter whenever the pool is open. Before buying, he reads the conditions below the headline. The pass covers weekday visits between nine in the morning and three in the afternoon. Weekend entry is paid separately at five dollars per visit. The pass also excludes coached classes. Sam works during weekday mornings and afternoons, so Saturday is usually his only free swimming day. The advertised pass therefore does not match the use he had in mind. He asks at reception whether any weekend visits are included and whether there is a different option for Saturday users. Staff confirm the weekday restriction and show the separate weekend price. Sam decides to compare that price with how often he actually expects to swim before paying for anything. His friend Leila, who works in the evenings, may find the weekday pass more useful. The same offer can suit one schedule and not another. Sam does not conclude from the headline alone that every entry and every lesson is covered, nor does he invent a refund rule that is not stated. He writes a short comparison of the headline, included use and excluded use. This helps him ask clear questions about the actual conditions instead of arguing from an assumption about the word unlimited.",
    vi: "Sam thấy quảng cáo vé tháng hồ bơi khi lập kế hoạch hoạt động. Dòng lớn ghi vào không giới hạn với hai mươi đô la mỗi tháng. Ban đầu bạn ấy tưởng được vào bất cứ lúc nào hồ mở. Trước khi mua, Sam đọc điều kiện bên dưới: vé chỉ gồm lượt ngày thường từ chín giờ sáng đến ba giờ chiều; cuối tuần trả riêng năm đô la mỗi lần, lớp có huấn luyện cũng không gồm. Sam đi làm cả sáng và chiều ngày thường, thường chỉ rảnh bơi thứ Bảy nên gói không đúng cách dùng dự định. Bạn ấy hỏi tiếp tân có lượt cuối tuần nào nằm trong gói không và có lựa chọn khác cho người đi thứ Bảy không. Nhân viên xác nhận giới hạn ngày thường và chỉ giá cuối tuần riêng. Sam quyết định đối chiếu giá ấy với số lần thực sự định bơi trước khi trả. Leila, bạn làm buổi tối, có thể thấy gói ngày thường hữu ích hơn; cùng ưu đãi hợp lịch người này nhưng không hợp người khác. Sam không dựa riêng dòng lớn để kết luận mọi lượt và mọi lớp đều gồm, cũng không tự tạo quy định hoàn tiền chưa được nêu. Bạn ấy viết so sánh ngắn giữa quảng cáo, phần được dùng và phần không gồm, từ đó hỏi rõ điều kiện thay vì tranh luận từ giả định về chữ không giới hạn.",
    zh: "Sam安排每月活动时看到一张泳池月卡广告，标题写着每月二十美元，不限次数。他最初以为只要泳池营业就能进。购买前他读了下方条款：月卡只含工作日上午九点至下午三点的使用，周末每次另付五美元，也不包含教练课程。Sam工作日白天要上班，通常只有星期六能游泳，因此月卡不符合原本用途。他向前台询问是否含任何周末次数，以及周六使用者有没有其他选择。员工确认工作日限制，并展示单独的周末价格。Sam决定先把价格与自己预计游泳次数比较，再付款。朋友Leila晚上工作，可能更适合工作日月卡，同一优惠可以适合一种时间安排而不适合另一种。Sam没有只凭标题就认定所有入场和课程都包含，也不编造条款未写的退款规则。他简要对照标题、包含与不包含的使用，借此明确询问实际条件，而不是依据对不限次数的假定争论。",
    objectives: [
      [
        "Phân biệt lời quảng cáo nổi bật với giới hạn nêu trong điều kiện.",
        "Distinguish a headline offer from its stated limits.",
        "区分醒目广告与条款中的限制。",
      ],
      [
        "Đối chiếu điều kiện với lịch dùng thực tế và hỏi phần còn chưa rõ.",
        "Match conditions to actual availability and ask about remaining uncertainties.",
        "把条件与实际可用时间对照，并询问未明事项。",
      ],
    ],
    points: [
      point(
        [
          "Unlimited vẫn có phạm vi",
          "Unlimited still has a scope",
          "Unlimited仍有适用范围",
        ],
        [
          "Trong quảng cáo này, không giới hạn số lượt chỉ áp dụng khung giờ ngày thường được nêu; không tự mở rộng thành mọi lúc hoặc mọi dịch vụ.",
          "In this offer, unlimited visits apply within the stated weekday hours; do not expand that to all times or services.",
          "这份优惠的不限次数限于所写工作日时段，不能扩大成所有时间或服务。",
        ],
        [
          [
            "The pass allows unlimited visits during the included weekday hours.",
            "Vé cho số lượt không giới hạn trong khung giờ ngày thường đã gồm.",
            "月卡在包含的工作日时段内不限次数。",
          ],
        ],
      ),
      point(
        ["Included và excluded", "Included and excluded", "包含与不包含"],
        [
          "Ghi riêng phần được bao gồm và phần phải trả riêng; lớp có huấn luyện không tự trở thành miễn phí chỉ vì đã có vé vào hồ.",
          "Separate included access from separately charged services; a pool-entry pass does not automatically include coached classes.",
          "把包含的入场与另收费服务分开，泳池入场卡不自动包含教练课程。",
        ],
        [
          [
            "Weekend visits and coached classes are not included.",
            "Lượt cuối tuần và lớp có huấn luyện không nằm trong gói.",
            "周末入场和教练课程不包含在内。",
          ],
        ],
      ),
      point(
        [
          "Phù hợp mục đích cụ thể",
          "Suitability for a particular use",
          "是否符合具体用途",
        ],
        [
          "Một gói có thể phù hợp lịch Leila nhưng không phù hợp Sam; cần xét giờ rảnh và tần suất thực tế trước khi đánh giá.",
          "An offer may fit Leila's schedule but not Sam's; consider availability and likely frequency before evaluating it.",
          "优惠可能适合Leila而不适合Sam，应先考虑可用时间和预计频率。",
        ],
        [
          [
            "I am usually free on Saturdays. Is there an option for weekend users?",
            "Tôi thường rảnh thứ Bảy. Có lựa chọn cho người dùng cuối tuần không?",
            "我通常星期六有空，有适合周末使用者的选项吗？",
          ],
        ],
      ),
    ],
    vocabulary: [
      [
        "headline",
        "dòng tiêu đề nổi bật",
        "the prominent first statement in an advertisement or text",
        "醒目标题",
      ],
      [
        "restriction",
        "giới hạn; hạn chế",
        "a rule limiting when or how something can be used",
        "限制",
      ],
      [
        "exclude",
        "không bao gồm",
        "leave something outside an offer or group",
        "不包含",
      ],
      ["separately", "riêng", "apart from something else", "另行"],
    ],
    questions: [
      {
        ...choice(
          "Listen. Which time range does the pass include?",
          [
            "All weekend hours",
            "Every evening",
            "Weekdays from nine to three",
            "Only Saturday mornings",
          ],
          2,
          "The stated coverage is weekday use between nine in the morning and three in the afternoon.",
        ),
        skill: "listening",
      },
      choice(
        "What does Sam initially assume?",
        [
          "The pool has no opening hours",
          "The pass costs five dollars",
          "The pass works whenever the pool is open",
          "Only coached classes are included",
        ],
        2,
        "He first expands unlimited to every opening time before reading the conditions.",
      ),
      choice(
        "Why does the pass not match his intended use?",
        [
          "He only wants evening coaching",
          "He never likes swimming",
          "He is mainly free on Saturday, which is outside the pass",
          "He has already received a refund",
        ],
        2,
        "His free day is usually Saturday, while the pass covers weekday daytime use.",
      ),
      choice(
        "What is the listed weekend entry price?",
        [
          "Twenty dollars for every visit",
          "Free with any lesson",
          "Five dollars per visit, paid separately",
          "No weekend price is available",
        ],
        2,
        "The conditions give a separate five-dollar weekend entry fee.",
      ),
      choice(
        "Why might Leila find the pass useful?",
        [
          "She has a promise of free coaching",
          "She can remove the conditions",
          "Her evening work may leave the included daytime hours free",
          "She always swims on Saturdays only",
        ],
        2,
        "Her schedule may fit the covered weekday hours, unlike Sam's.",
      ),
      choice(
        "Which question is most directly useful before choosing?",
        [
          "Why must every service be free?",
          "Who can guarantee all advertisements are false?",
          "What option fits Saturday use and how much would it cost?",
          "Can the word unlimited replace the full conditions?",
        ],
        2,
        "The question checks actual suitable coverage and cost rather than relying on an unstated assumption.",
      ),
      typing(
        "Use the text's word: Weekend entry is paid ___.",
        "separately",
        "Separately distinguishes an additional payment from the monthly pass's included use.",
      ),
    ],
    write: ["sentence", "The pass does not include weekend visits."],
    speak: [
      [
        "Tóm tắt tiêu đề và ba giới hạn, giải thích vì sao gói không hợp lịch Sam rồi nêu câu hỏi cần hỏi tiếp.",
        "Summarize the headline and three limits, explain Sam's schedule mismatch and state a useful follow-up question.",
        "概括标题和三项限制，说明与Sam时间安排的冲突，并提出后续问题。",
      ],
      "The headline offers unlimited visits for twenty dollars a month, but the conditions limit entry to weekday hours from nine to three. Weekend visits cost five dollars each, and coached classes are excluded. Sam usually works during the included hours, so the pass does not fit his Saturday plan. Leila may find it more useful because she works in the evenings. Before deciding, Sam should ask what option covers weekends and compare the cost with the number of visits he actually expects.",
    ],
    extraWriting: {
      prompt: [
        "Viết email hỏi rõ gói vé theo lịch của Sam, đối chiếu tiêu đề với điều kiện và tránh thêm quyền lợi chưa được nêu. Phần viết mở rộng tùy chọn.",
        "Write an inquiry about the pass for Sam's schedule, comparing the headline with the conditions without inventing benefits. This extended writing is optional.",
        "按Sam的时间安排写邮件询问月卡，对照标题和条款，不编造未说明的权益。这是自选拓展。",
      ],
      model:
        "Dear Reception, I saw the advertisement offering unlimited visits for twenty dollars a month. I have read that the pass covers weekday entry from nine to three, while weekends are charged separately and coached classes are excluded. I work during the included weekday hours and am usually free on Saturdays. Could you confirm whether any Saturday entry is included in this pass? If not, please tell me about the weekend option and its cost per visit. I would like to compare that with how often I expect to come before choosing. Thank you for clarifying the actual coverage.",
      limits: [90, 170],
      rubric: [
        [
          "Nêu đúng khung giờ, giá riêng và phần không gồm.",
          "State the covered hours, separate price and exclusions accurately.",
          "准确说明适用时段、另付价格和排除内容。",
        ],
        [
          "Liên hệ câu hỏi với lịch Sam thay vì kết luận gói vô dụng cho mọi người.",
          "Connect the inquiry to Sam's schedule without declaring the pass useless for everyone.",
          "把询问联系Sam的时间，而不说月卡对所有人都无用。",
        ],
        [
          "Hỏi chi tiết có thể xác nhận, không tự thêm bảo đảm hay quy tắc hoàn tiền.",
          "Ask confirmable questions without adding guarantees or refund rules.",
          "询问可确认细节，不擅加保证或退款规则。",
        ],
      ],
    },
    sound: [
      "Weekend visits are not included.",
      ["ˈwiːkɛnd", "ˈvɪzɪts", "ɑr", "nɑt", "ɪnˈkluːdɪd"],
      [
        "Nhấn not để làm rõ giới hạn; visits có cụm /ts/ cuối và included nhấn âm thứ hai.",
        "Emphasize not to make the limit clear; visits ends with /ts/ and included has second-syllable stress.",
        "突出not说明限制，visits保留词尾/ts/，included重读第二音节。",
      ],
    ],
    review: [
      "Nêu phần gồm, phần loại trừ và đối tượng có lịch phù hợp của ưu đãi.",
      "Recall included use, exclusions and a schedule that fits the offer.",
      "回忆包含内容、排除内容以及适合优惠的时间安排。",
    ],
  },
  {
    title: [
      "Tóm tắt bài nói bằng ý chính và dẫn chứng",
      "Summarizing an educational talk",
      "用主旨和细节概括教育讲座",
    ],
    primarySkill: "listening",
    text: "At our English club, a tutor gives a short talk about checking understanding after a lesson. Her main point is that recognizing a familiar example is not the same as using the idea independently. She suggests three small checks: recall a point without looking, apply it to a new example and check the result with feedback. To illustrate recall, she asks learners to close a vocabulary page and explain one word in their own terms. For application, she shows a different situation where the word could be used. A learner remembers the definition of appointment but is unsure how to put it in a sentence. The tutor treats this as useful information about what needs practice, not as a reason to stop learning. She offers a model, asks the learner to make a new sentence and discusses the difference. The third check is to identify a specific difficulty when asking for help rather than saying only that everything is confusing. She also suggests beginning a later study session by recalling a few earlier items before adding new ones. She does not tell learners to review every word every day or to avoid all models. Models and explanations remain useful, especially when a learner is stuck. In my summary, I keep the three checks and the appointment example. I leave out the tutor's opening greeting and a joke about her old notebook. I also preserve her qualification that this is a practical routine to adapt, not one fixed schedule guaranteed to suit everyone.",
    vi: "Tại câu lạc bộ tiếng Anh, một gia sư nói ngắn về cách kiểm tra hiểu bài sau giờ học. Ý chính là nhận ra ví dụ quen chưa đồng nghĩa tự dùng được ý đó. Cô gợi ý ba bước nhỏ: nhớ lại không nhìn, áp dụng vào ví dụ mới và kiểm tra bằng phản hồi. Để minh họa, cô yêu cầu đóng trang từ vựng rồi giải thích một từ bằng lời mình; sau đó đưa tình huống khác để dùng từ. Một học viên nhớ định nghĩa appointment nhưng chưa biết đặt câu. Cô xem đó là thông tin hữu ích về phần cần luyện, không phải lý do bỏ học. Cô cho mẫu, yêu cầu tạo câu mới và trao đổi điểm khác. Bước kiểm tra thứ ba là nêu khó khăn cụ thể khi xin giúp, thay vì chỉ bảo mọi thứ đều rối. Cô cũng gợi ý đầu buổi học sau nhớ lại vài mục cũ trước khi thêm mới, không yêu cầu ôn mọi từ mỗi ngày hay tránh mọi câu mẫu. Mẫu và giải thích vẫn hữu ích khi bị kẹt. Trong tóm tắt, tôi giữ ba bước và ví dụ appointment, bỏ lời chào cùng câu đùa về sổ cũ, đồng thời giữ giới hạn rằng đây là thói quen thực hành cần điều chỉnh, không phải lịch cố định bảo đảm phù hợp tất cả.",
    zh: "英语俱乐部里，一位导师简短讲解课后如何检查理解。核心观点是，认出熟悉例子不等于能独立运用。她提出三个小检查：不看资料回忆一个要点、用于新例子、再用反馈检查结果。她让学员合上词汇页，用自己的话解释一个词，再换一个情境使用。一名学员记得appointment的定义，却不确定怎么造句。导师把这当作发现练习需要的有用信息，而非放弃学习的理由。她给出范例，让学员造新句，再讨论差别。第三个检查是求助时指出具体难点，不只是说全部都不懂。她还建议下次学习先回忆少量旧内容，再加新内容，并未要求每天复习每个词或完全不用范例。卡住时，范例和解释仍有帮助。我的摘要保留三个检查与appointment例子，省略开场问候和关于旧笔记本的笑话，同时保留她的限定：这是一套可调整的实用流程，不是保证适合所有人的固定时间表。",
    objectives: [
      [
        "Chọn ý chính và dẫn chứng hỗ trợ từ bài nói.",
        "Select a talk's main point and supporting detail.",
        "从讲话中选择主旨与支持细节。",
      ],
      [
        "Giữ lại giới hạn của lời khuyên khi tóm tắt.",
        "Preserve the limits of advice when summarizing it.",
        "概括时保留建议的适用限制。",
      ],
    ],
    points: [
      point(
        [
          "Ý chính khác với chi tiết bên lề",
          "Main point versus incidental detail",
          "主旨与旁枝细节",
        ],
        [
          "Giữ thông điệp giải thích mục đích của bài nói; lời chào và chuyện đùa không bắt buộc trong tóm tắt ngắn.",
          "Keep the message explaining the talk's purpose; a greeting or joke need not appear in a short summary.",
          "保留说明讲话目的的核心信息，简短摘要不必包含问候和笑话。",
        ],
        [
          [
            "The tutor argues that learners should check whether they can use an idea independently.",
            "Gia sư cho rằng cần kiểm tra mình có tự dùng được kiến thức không.",
            "导师认为学员应检查能否独立运用知识。",
          ],
        ],
      ),
      point(
        ["Ví dụ hỗ trợ", "A supporting example", "支持性例子"],
        [
          "Appointment minh họa khoảng cách giữa nhớ định nghĩa và tự đặt câu; nêu ví dụ để làm rõ ý chính thay vì liệt kê mọi từ.",
          "Appointment illustrates the gap between recalling a definition and forming a sentence; use it to support the point instead of listing every word.",
          "Appointment例子说明记得定义与独立造句的差距，应以例子支持主旨，而非罗列所有词。",
        ],
        [
          [
            "A learner knows the definition but needs help applying it in a new sentence.",
            "Một học viên biết định nghĩa nhưng cần giúp để dùng trong câu mới.",
            "一名学员知道定义，却需要帮助才能用于新句子。",
          ],
        ],
      ),
      point(
        [
          "Giữ đúng mức độ khẳng định",
          "Keep the claim's original strength",
          "保留原主张的程度",
        ],
        [
          "Practical routine to adapt không phải lịch đảm bảo hiệu quả cho tất cả; không thêm số liệu hay kết luận nghiên cứu mà bài nói không cung cấp.",
          "A practical routine to adapt is not a guaranteed schedule for all; do not add statistics or research conclusions the talk does not provide.",
          "可调整的实用流程不是适合所有人的保证，不增添讲话未提供的统计或研究结论。",
        ],
        [
          [
            "She offers an adaptable routine, not a guarantee for every learner.",
            "Cô đưa ra thói quen có thể điều chỉnh, không bảo đảm cho mọi học viên.",
            "她提出可调整的流程，而不是对每位学员作保证。",
          ],
        ],
      ),
    ],
    vocabulary: [
      ["recall", "nhớ lại", "bring information back to mind", "回忆"],
      ["apply", "áp dụng", "use an idea in a situation", "运用"],
      [
        "supporting detail",
        "chi tiết hỗ trợ",
        "information that explains or illustrates a main point",
        "支持细节",
      ],
      [
        "qualification",
        "phần giới hạn nhận định",
        "a detail limiting how broadly a statement applies",
        "限定说明",
      ],
    ],
    questions: [
      {
        ...choice(
          "Listen. What is the tutor's main distinction?",
          [
            "A familiar example is always useless",
            "Recognizing an example differs from using an idea independently",
            "Every notebook must be replaced",
            "Learning requires avoiding all help",
          ],
          1,
          "The main point separates familiarity from independent application, without rejecting examples.",
        ),
        skill: "listening",
      },
      choice(
        "Which sequence summarizes the three checks?",
        [
          "Copy, memorize the letter, stop",
          "Recall, apply, check with feedback",
          "Read every word daily, then never ask",
          "Skip the example, ignore mistakes, guess",
        ],
        1,
        "The talk proposes recalling, applying to a new example and checking the result.",
      ),
      choice(
        "What does the appointment example show?",
        [
          "The learner knows no English",
          "Knowing a definition does not automatically mean being able to use it",
          "Every definition is wrong",
          "The tutor forbids model sentences",
        ],
        1,
        "The learner recalls the meaning but needs support to make a sentence in a new context.",
      ),
      choice(
        "What can be left out of a short content summary?",
        [
          "All three checks",
          "The opening greeting and notebook joke",
          "The qualification about adapting the routine",
          "Every supporting example",
        ],
        1,
        "These incidental details are not needed to preserve the explanation's main content.",
      ),
      choice(
        "Which statement would distort the advice?",
        [
          "Models can help when someone is stuck",
          "The exact same schedule is guaranteed to suit everyone",
          "Specific questions can improve help",
          "A few earlier items can be recalled in a later session",
        ],
        1,
        "The tutor explicitly presents an adaptable routine, not a universal guaranteed schedule.",
      ),
      choice(
        "Why does the tutor ask for a new sentence?",
        [
          "To prove every student must write the same words",
          "To see whether the idea can be applied beyond the familiar example",
          "To avoid giving any feedback",
          "To change the subject to a different language",
        ],
        1,
        "A new sentence tests use rather than only repeating a memorized definition.",
      ),
      typing(
        "Use the talk's action word: First ___ a point without looking.",
        "recall",
        "Recall means retrieving the point from memory before consulting the material again.",
      ),
    ],
    write: ["sentence", "Try a new example before checking the model."],
    speak: [
      [
        "Tóm tắt ba bước kiểm tra, dùng ví dụ appointment và giữ giới hạn rằng thói quen có thể điều chỉnh.",
        "Summarize the three checks, include the appointment example and preserve the routine's adaptable scope.",
        "概括三个检查，包含appointment例子，并保留流程可调整的限定。",
      ],
      "The tutor explains that recognizing a familiar example is not the same as using an idea independently. She suggests recalling a point, applying it to a new example and checking with feedback. The learner who knows appointment but cannot form a sentence illustrates the gap. Models can help with that difficulty, and a precise question makes support more useful. The routine may include reviewing a few earlier items, but the tutor does not prescribe one fixed schedule or guarantee the same result for everyone.",
    ],
    extraWriting: {
      prompt: [
        "Viết tóm tắt bài nói với ý chính, ba bước, một ví dụ và giới hạn. Không thêm nghiên cứu hoặc tỷ lệ thành công ngoài nguồn; phần mở rộng tùy chọn.",
        "Summarize the talk with its main point, three checks, one example and limitation. Do not add research or success rates absent from the source; this extension is optional.",
        "概括讲话，写出主旨、三个检查、一个例子和限制，不添加来源没有的研究或成功率。这是自选拓展。",
      ],
      model:
        "The tutor's main point is that familiarity with an example does not prove independent use. She recommends recalling an idea without looking, applying it to a new example and checking the result with feedback. The appointment example shows that a learner may remember a definition but still need help making a sentence. A model and a specific question can support that next step. She also suggests recalling a few earlier items in a later session. However, she presents an adaptable routine, not a fixed schedule guaranteed for everyone. A short summary should preserve these points while omitting the greeting and unrelated joke.",
      limits: [90, 170],
      rubric: [
        [
          "Nêu đúng ý chính và ba bước thay vì chỉ kể chuyện mở đầu.",
          "State the main point and three checks instead of retelling only the opening.",
          "准确说明主旨和三个检查，而不只复述开场。",
        ],
        [
          "Dùng một ví dụ để giải thích, không thêm chi tiết ngoài bài.",
          "Use an example to explain the point without adding unsupported details.",
          "用一个例子解释观点，不添加文外细节。",
        ],
        [
          "Giữ mức độ khẳng định và giới hạn của thói quen được đề xuất.",
          "Preserve the original claim strength and the routine's limitation.",
          "保留原来的主张程度及流程限制。",
        ],
      ],
    },
    sound: [
      "Try to explain the main point.",
      ["traɪ", "tə", "ɪkˈspleɪn", "ðə", "meɪn", "pɔɪnt"],
      [
        "Explain nhấn âm thứ hai; nhấn main point để người nghe nhận ra trọng tâm tóm tắt.",
        "Explain has second-syllable stress; emphasize main point to mark the summary's focus.",
        "explain重读第二音节，突出main point以标明摘要重点。",
      ],
    ],
    review: [
      "Không nhìn bài, nhắc ý chính, một ví dụ và một điều gia sư không hề khẳng định.",
      "Without the text, recall the main point, an example and one claim the tutor did not make.",
      "不看课文，回忆主旨、一个例子以及导师并未作出的一项主张。",
    ],
  },
  {
    title: [
      "Phát triển ý kiến với phản ví dụ",
      "An opinion with a counterexample",
      "用反例完善观点",
    ],
    primarySkill: "reading",
    text: "At the end of our English course, the class discusses whether every exercise should be done in pairs. My first opinion is yes, because partners can ask questions and notice mistakes that one learner misses. I remember a task where Sam helped me see that my invitation had no meeting time. That example supports using a partner to check whether a message is clear. However, Leila describes a different need. When she first practices a difficult pronunciation pattern, she wants a few minutes alone to listen, repeat and record herself. A partner who answers quickly can interrupt that first attempt before she has noticed the sound. After individual practice, she is ready to join a role-play and respond more confidently. Her example challenges the word every in the original claim. It does not show that pair work is generally unhelpful or that everyone should always study alone. Another student worries that too much individual work might remove opportunities for feedback. I therefore revise my opinion: use pair work when the purpose is interaction or checking a message, and allow individual time for a first attempt or focused practice. A lesson can include both stages with a clear transition between them. In my short opinion text, I state the revised claim, give a reason, explain the counterexample and reach a conclusion about matching the method to the task. I describe our classroom experiences as examples, not as research proving one rule for every learner. The conclusion is narrower than my first claim, but it explains the evidence more accurately.",
    vi: "Cuối khóa tiếng Anh, lớp bàn xem có nên làm mọi bài theo cặp không. Ban đầu tôi đồng ý vì bạn cùng học có thể hỏi và nhận lỗi mình bỏ sót. Tôi nhớ Sam từng giúp thấy lời mời của tôi thiếu giờ gặp; ví dụ ấy ủng hộ nhờ bạn kiểm tra thông điệp rõ chưa. Tuy nhiên, Leila có nhu cầu khác. Khi mới luyện mẫu phát âm khó, bạn ấy muốn vài phút một mình để nghe, nhắc và thu âm. Một người trả lời quá nhanh có thể ngắt lần thử đầu trước khi Leila nhận ra âm. Sau khi tự luyện, bạn ấy sẵn sàng đóng vai và phản hồi tự tin hơn. Ví dụ thách thức chữ mọi trong ý kiến ban đầu, không chứng minh học cặp nói chung vô ích hay ai cũng nên luôn học một mình. Bạn khác lo quá nhiều bài riêng làm mất cơ hội nhận phản hồi. Tôi sửa ý kiến: học cặp khi mục đích là tương tác hoặc kiểm tra thông điệp, cho thời gian riêng lúc thử đầu hay luyện một điểm cụ thể. Buổi học có thể gồm cả hai giai đoạn với chuyển tiếp rõ. Trong bài ý kiến ngắn, tôi nêu nhận định đã sửa, lý do, phản ví dụ và kết luận chọn cách theo nhiệm vụ. Tôi coi trải nghiệm lớp là ví dụ chứ không phải nghiên cứu chứng minh quy tắc cho mọi người. Kết luận hẹp hơn nhưng phản ánh chứng cứ chính xác hơn.",
    zh: "英语课程结束时，班上讨论是否每个练习都应两人完成。我起初同意，因为同伴可以提问并发现一个人漏掉的错误。我记得Sam曾指出我的邀请没有见面时间，这支持用同伴检查消息是否清楚。然而Leila提出不同需要：初练困难发音时，她想独自听、重复并录音几分钟。若同伴回答太快，会在她注意到声音前打断第一次尝试。独自练后，她更愿意加入角色扮演，回应也更有信心。这个例子挑战原主张中的每个，并不证明结对学习普遍无用或所有人都应一直独学。另一名同学担心独立任务太多会失去反馈机会。因此我修正观点：互动或核对消息时用结对，初次尝试或集中练一点时留独立时间。一节课可有两阶段，并清楚衔接。短论述中，我先说明修正后的主张，再给理由、解释反例，最后得出应按任务选方法的结论。我把课堂经历作为例子，而非证明适合所有学员规则的研究。结论虽比最初的范围窄，却更准确反映证据。",
    objectives: [
      [
        "Phát triển ý kiến có lý do và ví dụ liên quan.",
        "Develop an opinion with a relevant reason and example.",
        "用相关理由和例子展开观点。",
      ],
      [
        "Dùng phản ví dụ để điều chỉnh mức khái quát của kết luận.",
        "Use a counterexample to adjust a conclusion's scope.",
        "用反例调整结论的概括范围。",
      ],
    ],
    points: [
      point(
        [
          "Claim, reason, example",
          "Claim, reason, example",
          "主张、理由、例子",
        ],
        [
          "Nêu ý kiến, giải thích vì sao rồi đưa ví dụ có quan hệ với lý do; việc Sam phát hiện thiếu giờ hỗ trợ kiểm tra thông điệp theo cặp.",
          "State the opinion, explain why and give a related example; Sam noticing a missing time supports partner checking of a message.",
          "先提出观点、解释原因，再给相关例子；Sam发现缺时间支持同伴核对消息。",
        ],
        [
          [
            "Pair work can help because another learner may notice a missing detail.",
            "Học cặp có thể hữu ích vì người khác nhận ra chi tiết thiếu.",
            "结对可能有帮助，因为另一名学员会发现漏掉的细节。",
          ],
        ],
      ),
      point(
        [
          "Phản ví dụ giới hạn chữ every",
          "A counterexample limits every",
          "反例限制every的范围",
        ],
        [
          "Nhu cầu tự luyện ban đầu của Leila phản bác quy tắc mọi bài theo cặp, không phủ nhận mọi ích lợi của tương tác.",
          "Leila's initial solo practice challenges a rule about every exercise, without rejecting all interaction benefits.",
          "Leila初期独练的需要挑战每题都结对的规则，却不否定互动的一切价值。",
        ],
        [
          [
            "However, a first pronunciation attempt may benefit from individual time.",
            "Tuy nhiên, lần thử phát âm đầu có thể cần thời gian riêng.",
            "然而，第一次尝试发音可能需要独立时间。",
          ],
        ],
      ),
      point(
        [
          "Kết luận bám theo bằng chứng",
          "A conclusion matched to evidence",
          "结论与证据相匹配",
        ],
        [
          "Có thể thu hẹp ý kiến sau khi cân nhắc ví dụ; không biến trải nghiệm lớp thành số liệu hay quy luật phổ quát chưa được chứng minh.",
          "An opinion can become narrower after examples are considered; do not turn classroom experience into unsupported statistics or a universal law.",
          "考虑例子后可缩小主张范围，不把课堂经历说成无依据的统计或普遍规律。",
        ],
        [
          [
            "The method should match the purpose of the task.",
            "Cách học cần phù hợp mục đích của nhiệm vụ.",
            "学习方式应与任务目的相适应。",
          ],
        ],
      ),
    ],
    vocabulary: [
      [
        "claim",
        "nhận định; luận điểm",
        "a statement someone argues for",
        "主张",
      ],
      [
        "counterexample",
        "phản ví dụ",
        "an example that challenges a broad statement",
        "反例",
      ],
      [
        "interaction",
        "sự tương tác",
        "people responding to each other",
        "互动",
      ],
      [
        "conclusion",
        "kết luận",
        "a final judgment drawn from the discussion",
        "结论",
      ],
    ],
    questions: [
      {
        ...choice(
          "Listen. What is the speaker's first opinion?",
          [
            "No exercise should involve interaction",
            "Only teachers can work in pairs",
            "Every exercise should be done in pairs",
            "Every learner should study alone",
          ],
          2,
          "The initial claim supports pair work for every exercise, before the counterexample leads to revision.",
        ),
        skill: "listening",
      },
      choice(
        "What does Sam's example support?",
        [
          "That all pronunciation must be private",
          "That meeting times are never needed",
          "A partner can notice a missing message detail",
          "That no one should write invitations",
        ],
        2,
        "Sam notices the invitation lacks a time, illustrating a useful partner-checking role.",
      ),
      choice(
        "Why does Leila want some individual time?",
        [
          "She refuses every future conversation",
          "She has finished all pronunciation practice",
          "She needs to hear and record an initial difficult attempt",
          "She believes feedback is always harmful",
        ],
        2,
        "The individual stage lets her notice the sound before joining a later role-play.",
      ),
      choice(
        "What does Leila's example challenge most directly?",
        [
          "The existence of English classes",
          "The possibility of useful feedback",
          "The word every in the pair-work rule",
          "The need for any practice",
        ],
        2,
        "It supplies a case where a different stage may fit, limiting the universal rule rather than rejecting pair work entirely.",
      ),
      choice(
        "What is the revised conclusion?",
        [
          "Always choose the same method",
          "Use only the fastest partner",
          "Match interaction and individual stages to the task's purpose",
          "Remove every opportunity for feedback",
        ],
        2,
        "The speaker proposes both stages when they serve different purposes.",
      ),
      choice(
        "How should the classroom stories be presented?",
        [
          "As proof of a law for every learner",
          "As invented success percentages",
          "As examples supporting a qualified opinion",
          "As evidence that all group work has failed",
        ],
        2,
        "The text explicitly treats them as examples, without making unsupported research claims.",
      ),
      typing(
        "Use the passage's contrast word: ___, Leila describes a different need.",
        "However",
        "However introduces the counterexample that leads the speaker to qualify the original claim.",
      ),
    ],
    write: ["sentence", "The method should match the purpose of the task."],
    speak: [
      [
        "Nêu ý kiến đã điều chỉnh, một lợi ích của học cặp, phản ví dụ Leila và kết luận phù hợp nhiệm vụ.",
        "Give the revised opinion, one benefit of pairs, Leila's counterexample and a task-matched conclusion.",
        "说明修正后的观点、结对的一项益处、Leila的反例和按任务选择的结论。",
      ],
      "Pair work can be valuable when learners need interaction or a check on a message. Sam's example shows how a partner can notice a missing detail. However, Leila's pronunciation practice suggests that an individual first attempt can also be useful before a role-play. I would therefore avoid one rule for every exercise. A lesson can combine individual and paired stages, with a clear purpose for each. These classroom examples support a qualified opinion, but they do not prove that every learner must follow the same method.",
    ],
    extraWriting: {
      prompt: [
        "Viết ý kiến ngắn có nhận định, lý do, phản ví dụ và kết luận. Có thể diễn đạt khác mẫu nếu giữ bằng chứng và giới hạn phù hợp; phần mở rộng tùy chọn.",
        "Write a short opinion with a claim, reason, counterexample and conclusion. Different wording is welcome if evidence and scope remain appropriate; this extension is optional.",
        "写简短观点文，包含主张、理由、反例和结论。可用不同措辞，但证据与范围应合适。这是自选拓展。",
      ],
      model:
        "I support using pairs for tasks that require interaction or checking a message, but I would not require it for every exercise. Sam helped a partner notice a missing meeting time, which shows one useful benefit. However, Leila needed individual time to hear and record a difficult pronunciation pattern before joining a role-play. That counterexample limits the original universal claim without removing the value of feedback. I would organize both individual and paired stages according to the task's purpose. Our classroom experiences support this practical conclusion, but they are not research proving the same rule for every learner.",
      limits: [90, 170],
      rubric: [
        [
          "Nêu nhận định và lý do có ví dụ phù hợp.",
          "State a claim and reason with a relevant example.",
          "提出主张、理由及相关例子。",
        ],
        [
          "Giải thích phản ví dụ và tác động lên phạm vi nhận định.",
          "Explain the counterexample and how it changes the claim's scope.",
          "解释反例如何改变主张范围。",
        ],
        [
          "Kết luận nhất quán, không thêm thống kê hay quy luật chưa có nguồn.",
          "Reach a consistent conclusion without unsupported statistics or universal laws.",
          "结论一致，不添加无来源统计或普遍规律。",
        ],
      ],
    },
    sound: [
      "However, we should consider another example.",
      ["haʊˈɛvɚ", "wiː", "ʃʊd", "kənˈsɪdɚ", "əˈnʌðɚ", "ɪɡˈzæmpəl"],
      [
        "Ngắt nhẹ sau however để báo chuyển ý; consider và example đều có trọng âm ở âm thứ hai.",
        "Pause lightly after however to signal contrast; consider and example both have second-syllable stress.",
        "however后稍作停顿表示转折，consider和example都重读第二音节。",
      ],
    ],
    review: [
      "Tạo một nhận định rộng, một phản ví dụ liên quan rồi thu hẹp kết luận cho đúng bằng chứng.",
      "Make a broad claim, a relevant counterexample and a narrower evidence-matched conclusion.",
      "提出一个宽泛主张、相关反例，再形成与证据相符的较窄结论。",
    ],
  },
];

export const b1ExpansionLessons: ContentLesson[] = drafts.map((draft, index) =>
  buildEnglishCandidate("en-b1", "B1", index + 13, draft),
);
