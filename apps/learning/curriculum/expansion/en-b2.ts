import { choice as c, typing as t, point as p } from "../en-a1.js";
import {
  buildEnglishCandidate,
  type EnglishCandidate,
} from "./english-candidate.js";

const rubric: [string, string, string][] = [
  [
    "Dẫn đúng bằng chứng của nguồn, phân biệt dữ kiện với suy luận.",
    "Use source evidence accurately and distinguish facts from inferences.",
    "准确使用来源证据，区分事实与推断。",
  ],
  [
    "Giải thích tiêu chí, nêu ý kiến đối lập và giới hạn kết luận.",
    "Explain criteria, address an alternative and bound the conclusion.",
    "解释标准，回应另一观点并限定结论。",
  ],
  [
    "Liên kết ý và chọn giọng phù hợp với người nhận; không cần chép mẫu.",
    "Link ideas and match register to the audience without copying the model.",
    "连贯组织观点，语域适合受众，不必照抄范例。",
  ],
];
const drafts: EnglishCandidate[] = [
  {
    title: [
      "Đọc thông số theo nhu cầu thực tế",
      "Reading specifications against a real need",
      "按实际需求解读产品规格",
    ],
    text: `A community language centre needs a portable speaker for classes held in borrowed rooms. The coordinator, Maya, has written three requirements: it must work without a wall socket for four hours, connect to the centre's older laptop by cable, and be light enough for one volunteer to carry with the books. Clear speech matters more than loud music. The purchase limit is one hundred and twenty dollars, including any essential accessories.

The catalogue describes the ClearSound Mini as having up to eight hours of battery life, a wireless connection and a weight of one kilogram. Its listed price is ninety dollars. A note at the bottom says the battery figure was measured at half volume with the display switched off. There is no cable input on this model. An optional wireless adapter for the old laptop costs thirty-five dollars, but the centre has not tested whether the laptop can run its software.

The second model, the RoomTalk Go, costs one hundred and ten dollars and weighs two kilograms. It has a cable input, and a suitable cable is included. Its specification gives five hours of playback at the volume used in a small classroom. However, neither supplier provides an independent test of spoken-word clarity in a noisy room. A customer review praising strong bass does not settle that question.

Maya recommends borrowing the RoomTalk Go for a trial before placing an order. It fits the stated budget and connection requirement, while the advertised battery period appears sufficient for a four-hour session. The extra weight is a disadvantage, so a volunteer should try carrying it with the usual materials. If speech is unclear or the battery runs out early, the centre should continue looking rather than treating a published specification as a guarantee. Maya's recommendation is conditional: the second product is the better candidate for testing, not automatically the best speaker for every classroom.`,
    vi: "Một trung tâm ngoại ngữ cộng đồng cần loa di động cho lớp ở phòng mượn. Điều phối viên Maya đặt ba yêu cầu: dùng pin bốn giờ, nối dây với laptop cũ và đủ nhẹ để một tình nguyện viên mang cùng sách. Nghe lời nói rõ quan trọng hơn nhạc lớn. Trần chi là 120 đô la, gồm phụ kiện bắt buộc. ClearSound Mini quảng cáo pin tối đa tám giờ, kết nối không dây, nặng một ký và giá 90 đô la. Chú thích nói số pin đo ở nửa âm lượng, tắt màn hình; mẫu này không có cổng dây. Bộ chuyển không dây cho laptop giá 35 đô la, nhưng phần mềm chưa được thử trên máy cũ. RoomTalk Go giá 110 đô la, nặng hai ký, có cổng dây và kèm dây phù hợp. Thông số ghi năm giờ ở âm lượng lớp nhỏ. Tuy nhiên, cả hai hãng không có kiểm tra độc lập độ rõ lời nói trong phòng ồn; đánh giá khen âm trầm không trả lời được câu này. Maya đề nghị mượn RoomTalk Go thử trước khi mua: giá và kết nối đạt yêu cầu, thời lượng công bố có vẻ đủ bốn giờ. Trọng lượng thêm là nhược điểm, nên cho tình nguyện viên thử mang cùng tài liệu. Nếu lời nói khó nghe hoặc pin hết sớm thì tiếp tục tìm, không xem thông số là bảo đảm. Đây là khuyến nghị có điều kiện: mẫu hai phù hợp hơn để thử, không phải luôn tốt nhất cho mọi lớp.",
    zh: "社区语言中心需要一台可带到借用教室的音箱。协调员玛雅提出三项要求：离开插座使用四小时、用线连接旧笔记本电脑、让一名志愿者能连同书本搬运。语音清晰比音乐响亮更重要，含必需配件的预算为一百二十美元。ClearSound Mini标称续航最长八小时、无线连接、重一公斤，售价九十美元；脚注说明电池数据在半音量和关显示条件下测得，而且没有有线输入口。旧电脑所需无线适配器另售三十五美元，软件兼容性也没测试。RoomTalk Go售价一百一十美元、重两公斤，有线输入并附合适连接线，规格称在小教室音量下可播放五小时。不过两家都没有嘈杂房间语音清晰度的独立测试，顾客对低音的好评不能解决这个问题。玛雅建议先借第二款试用：它符合预算与连接要求，标称续航似乎足够四小时，但额外重量需要志愿者连书试搬。若语音不清或电池提前耗尽，就继续寻找，不能把规格当保证。这是有条件的试用建议，并非宣称第二款在所有教室都最好。",
    objectives: [
      [
        "Đối chiếu điều kiện đo thông số với nhu cầu sử dụng.",
        "Compare specification test conditions with actual use requirements.",
        "对照规格测试条件与实际需求。",
      ],
      [
        "Khuyến nghị sản phẩm có điều kiện và nêu phép thử còn thiếu.",
        "Make a conditional recommendation and identify a missing test.",
        "提出有条件的推荐并指出待补测试。",
      ],
    ],
    points: [
      p(
        [
          "Up to không phải mức tối thiểu",
          "Up to is not a minimum",
          "Up to不是最低保证",
        ],
        [
          "Up to eight hours là mức tối đa trong điều kiện nêu ở chú thích, không chứng minh pin đủ ở mọi âm lượng.",
          "Up to eight hours is an upper figure under stated conditions, not proof of the same endurance at every volume.",
          "Up to eight hours是在特定条件下的上限，不保证所有音量下都能达到。",
        ],
        [
          [
            "The battery may last less time at a higher volume.",
            "Pin có thể dùng ngắn hơn ở âm lượng lớn.",
            "音量更高时续航可能缩短。",
          ],
        ],
      ),
      p(
        [
          "Chi phí trọn yêu cầu",
          "Total cost of meeting the need",
          "满足需求的总成本",
        ],
        [
          "Cộng phụ kiện thiết yếu trước khi so ngân sách; 90 cộng 35 thành 125, vượt 120 dù giá thân máy thấp hơn.",
          "Include essential accessories before comparing budgets: ninety plus thirty-five is one hundred and twenty-five, above the limit.",
          "比较预算前加上必需配件，九十加三十五为一百二十五，超过一百二十的上限。",
        ],
        [
          [
            "The adapter would take the total above the budget.",
            "Bộ chuyển sẽ đẩy tổng chi vượt ngân sách.",
            "适配器会使总价超预算。",
          ],
        ],
      ),
      p(
        [
          "Better candidate for testing",
          "Better candidate for testing",
          "更值得试用的候选",
        ],
        [
          "Giữ đánh giá tạm thời tách khỏi quyết định mua. Một tiêu chí đạt không bù cho tiêu chí bắt buộc chưa được thử.",
          "Separate a provisional choice from purchase approval. Meeting one criterion does not replace testing another required one.",
          "把初步候选与购买批准分开，满足一项标准不代替另一项必要测试。",
        ],
        [
          [
            "We should order it only if the trial confirms clear speech.",
            "Chỉ nên đặt mua nếu thử nghiệm xác nhận nghe lời nói rõ.",
            "只有试用证实语音清晰才应下单。",
          ],
        ],
      ),
    ],
    vocabulary: [
      [
        "specification",
        "thông số kỹ thuật",
        "a stated description of product capabilities",
        "产品规格",
      ],
      [
        "essential accessory",
        "phụ kiện thiết yếu",
        "an additional item required for use",
        "必需配件",
      ],
      [
        "playback",
        "phát lại âm thanh",
        "reproduction of recorded sound",
        "音频播放",
      ],
      [
        "conditional",
        "có điều kiện",
        "dependent on a stated requirement",
        "有条件的",
      ],
    ],
    questions: [
      c(
        "Which requirement does the first model fail to meet directly?",
        [
          "A cable connection to the laptop",
          "A weight below two kilograms",
          "A listed price below one hundred dollars",
          "A wireless connection",
        ],
        0,
        "The Mini has no cable input; its adapter adds cost and an untested dependency.",
      ),
      c(
        "What is the Mini's total cost with the adapter?",
        [
          "One hundred and twenty-five dollars",
          "Ninety dollars",
          "One hundred and ten dollars",
          "One hundred and twenty dollars",
        ],
        0,
        "Ninety plus thirty-five is one hundred and twenty-five.",
      ),
      c(
        "Why is the eight-hour figure qualified?",
        [
          "It was measured under specific settings",
          "It applies only to a cable",
          "It is an independent classroom test",
          "It guarantees any volume",
        ],
        0,
        "The note specifies half volume and a switched-off display.",
      ),
      {
        ...c(
          "Listen to Maya's priorities. Which matters more than loud music?",
          [
            "Clear speech",
            "Strong bass",
            "A bright display",
            "A wireless logo",
          ],
          0,
          "The centre's main listening purpose is understandable speech.",
        ),
        skill: "listening",
      },
      c(
        "What remains untested for both products?",
        [
          "Speech clarity in a noisy room",
          "Their listed prices",
          "Whether either has a weight",
          "Whether the catalogue exists",
        ],
        0,
        "Neither supplier gives an independent spoken-word clarity test in that setting.",
      ),
      c(
        "Why should a volunteer carry the second model in the trial?",
        [
          "The load includes teaching materials as well as the speaker",
          "The cable must be replaced",
          "The review guarantees comfort",
          "Its weight is unknown",
        ],
        0,
        "The two-kilogram speaker must be manageable with the usual books.",
      ),
      c(
        "Which statement best represents Maya's conclusion?",
        [
          "Test the second model before a conditional purchase",
          "Buy the second model without a trial",
          "The first model is impossible to use anywhere",
          "Customer bass reviews prove classroom suitability",
        ],
        0,
        "She chooses a candidate for testing and states reasons to reject it if the trial fails.",
      ),
      t(
        "Complete with the exact source word: Maya's recommendation is ___.",
        "conditional",
        "Conditional preserves the dependency on the trial results.",
      ),
    ],
    write: [
      "sentence",
      "The recommendation depends on a successful classroom trial.",
    ],
    sound: [
      "We should test the claim before we commit.",
      ["wi", "ʃʊd", "tɛst", "ðə", "kleɪm", "bɪˈfɔr", "wi", "kəˈmɪt"],
      [
        "Nhấn test, claim và commit; giữ should nhẹ để trọng tâm là hành động kiểm chứng.",
        "Stress test, claim and commit; keep should lighter to foreground verification.",
        "重读test、claim、commit，should较轻，突出验证行动。",
      ],
    ],
    speak: [
      [
        "Đề xuất mẫu nên thử, dùng ba tiêu chí và nêu một điều kiện không mua.",
        "Recommend a trial candidate using three criteria and one reason to reject it.",
        "按三项标准推荐试用候选，并说明一个放弃购买的条件。",
      ],
      "I would test the RoomTalk Go first because its included cable works with the stated connection requirement and its total price stays within the limit. Its advertised five-hour playback period also appears suitable for a four-hour class. However, that figure does not replace a trial under our actual conditions. We still need to hear speech clearly in a noisy room and check whether a volunteer can carry the speaker with the books. The Mini looks lighter, but its adapter would bring the cost above the budget and compatibility is uncertain. If the second model fails the clarity or battery test, I would postpone the purchase rather than call it suitable merely because the catalogue is encouraging.",
    ],
    extraWriting: {
      prompt: [
        "Viết khuyến nghị mua 140–220 từ cho điều phối viên, đối chiếu hai mẫu và đặt điều kiện rõ.",
        "Write a 140–220-word recommendation to the coordinator comparing both models and stating a clear condition.",
        "给协调员写140至220词的建议，对比两款并明确条件。",
      ],
      model:
        "I recommend borrowing the RoomTalk Go before approving a purchase. The centre needs four hours away from a socket, a wired connection to its existing laptop and a manageable load for one volunteer. At one hundred and ten dollars with the cable included, this model fits the connection requirement and leaves ten dollars within the stated budget. The Mini is lighter and has a lower headline price. However, its necessary adapter raises the total to one hundred and twenty-five dollars, and the required software has not been tested on our laptop. Its eight-hour battery claim also comes from specified settings rather than our classroom. The second model is therefore a stronger trial candidate, although its extra weight deserves attention. During the loan, we should test spoken-word clarity in a noisy room, battery endurance and carrying comfort with the usual books. If any required criterion fails, we should keep looking. This recommendation supports a trial, not an unconditional order.",
      limits: [140, 220],
      rubric,
    },
    review: [
      "Che bài, kể lại tiêu chí nào đã có chứng cứ và tiêu chí nào còn phải thử.",
      "Hide the text and separate supported criteria from criteria still needing a trial.",
      "遮住文章，区分已有证据的标准与仍需试验的标准。",
    ],
  },
  {
    title: [
      "Hai email, một lịch họp",
      "Two emails, one meeting schedule",
      "两封邮件与同一会议安排",
    ],
    text: `On Monday morning, the project team received a calendar invitation for a review on Thursday from two to three in the afternoon. It named Room Four as the location and asked everyone to submit their short reports by Wednesday at noon. The invitation came from Sara, the project coordinator. Several participants accepted immediately, so the slot appeared settled.

An hour later, a message from the building assistant said that Room Four would be unavailable all Thursday because its lighting was being repaired. The assistant suggested Room Seven, which was free after three in the afternoon. The message dealt with rooms, not the team's availability, and did not say that the meeting had moved. Nevertheless, one participant forwarded it with the subject New meeting time and told a colleague to arrive at three.

Sara then sent another email. She explained that moving the discussion to three would exclude a remote participant who had a fixed appointment at that time. Instead, she had reserved Room Two for the original two o'clock slot. The online link would remain unchanged, and the report deadline would also stay at noon on Wednesday. She asked the team to ignore the forwarded subject line and look for an updated calendar invitation issued by her.

At the end of the morning, Leo compared the messages rather than selecting whichever one had the latest-looking subject. The building assistant was authoritative about room availability, but Sara was responsible for the meeting plan. Her clarification addressed both the room problem and the participant constraint. Leo updated only the location in his notes, checked that the calendar now showed Room Two, and replied that he would join at two.

The exchange illustrates why recency alone is an unreliable rule for resolving conflicting messages. A later message can suggest an option without authorizing it. A sound summary identifies who controls each decision, which details actually changed and which earlier instructions remain in force. If the promised updated invitation had not appeared, Leo would have needed confirmation rather than another assumption.`,
    vi: "Sáng thứ hai, nhóm nhận lịch họp rà soát chiều thứ năm từ hai đến ba giờ tại phòng Bốn, báo cáo ngắn nộp trưa thứ tư. Điều phối viên Sara gửi và nhiều người chấp nhận. Một giờ sau, trợ lý tòa nhà báo phòng Bốn sửa đèn cả thứ năm, gợi ý phòng Bảy trống sau ba giờ. Email chỉ nói về phòng, không quyết định giờ nhóm họp, nhưng một người chuyển tiếp với tiêu đề giờ họp mới và bảo đồng nghiệp đến ba giờ. Sara giải thích chuyển sang ba sẽ loại một người dự từ xa có hẹn cố định, nên bà đã đặt phòng Hai cho giờ hai ban đầu. Link trực tuyến và hạn báo cáo vẫn giữ. Bà yêu cầu bỏ qua tiêu đề chuyển tiếp và chờ lịch cập nhật do bà phát hành. Cuối buổi sáng, Leo đối chiếu nội dung chứ không chọn tiêu đề có vẻ mới nhất. Trợ lý biết tình trạng phòng, Sara chịu trách nhiệm lịch họp; giải thích của Sara giải quyết cả phòng lẫn ràng buộc người dự. Leo chỉ sửa địa điểm trong ghi chú, kiểm tra lịch đã hiện phòng Hai và xác nhận dự lúc hai. Tình huống cho thấy độ mới không đủ giải quyết thông tin mâu thuẫn: email sau có thể gợi ý chứ chưa phê duyệt thay đổi. Tóm tắt đúng phải chỉ ra ai quyết định việc gì, chi tiết nào đổi và chỉ dẫn nào giữ. Nếu lịch cập nhật chưa xuất hiện, Leo cần hỏi xác nhận thay vì đoán.",
    zh: "周一上午，团队收到周四下午两点至三点在四号室开评审会的日历邀请，短报告周三中午截止，发件人是协调员萨拉，几位成员已接受。一小时后，楼宇助理通知四号室周四全天修灯，建议使用下午三点后空闲的七号室。那只是房间信息，并没有决定团队时间，但有人转发时把主题改成新会议时间，让同事三点到。萨拉随后澄清，三点会使一位已有固定预约的远程成员无法参加，因此已为原定两点时段预订二号室；线上链接和报告截止均不变。她请大家忽略转发主题，以她发出的更新日历为准。上午结束时，利奥对照内容，而非选看似最新的主题。楼宇助理对房间可用情况有权威，萨拉负责会议安排，她的说明同时解决房间问题与成员时间限制。利奥只修改地点，检查日历已显示二号室，并回复两点参加。这说明不能仅凭新旧判断冲突邮件，较晚的信息可能只是建议而非正式变更。准确摘要应说明谁负责哪项决定、哪些细节改变、哪些旧指令仍有效。若承诺的更新邀请未出现，利奥应先确认，不能继续猜测。",
    objectives: [
      [
        "Hợp nhất lịch và email theo phạm vi thẩm quyền.",
        "Reconcile schedules and emails by the sender's decision scope.",
        "按发件人决策范围核对日程与邮件。",
      ],
      [
        "Tóm tắt điều thay đổi và điều giữ nguyên.",
        "Summarize changed and unchanged instructions.",
        "概括已更改与保持不变的指令。",
      ],
    ],
    points: [
      p(
        [
          "Suggested khác confirmed",
          "Suggested differs from confirmed",
          "建议不同于确认",
        ],
        [
          "Gợi ý một phòng chỉ là đưa ra phương án, chưa xác nhận đổi giờ họp của nhóm. Đọc động từ tình thái và phạm vi trách nhiệm của người gửi.",
          "A suggested room is an option, not a confirmed change of the team's time. Read modal verbs and the sender's scope.",
          "建议房间只是选项，不是确认更改团队时间，要看情态表达和职责范围。",
        ],
        [
          [
            "The assistant suggested a room; Sara confirmed the meeting plan.",
            "Trợ lý gợi ý phòng; Sara xác nhận kế hoạch họp.",
            "助理建议房间，萨拉确认会议安排。",
          ],
        ],
      ),
      p(
        ["Remain unchanged", "Remain unchanged", "保持不变"],
        [
          "Khi một địa điểm đổi, không tự suy hạn nộp hay link cũng đổi. Nêu tường minh các chi tiết vẫn có hiệu lực.",
          "A changed location does not imply a changed deadline or link. State which instructions remain valid.",
          "地点变化不意味着截止时间或链接变化，应明确哪些指令仍有效。",
        ],
        [
          [
            "The link and deadline remain unchanged.",
            "Link và hạn nộp vẫn giữ nguyên.",
            "链接与截止时间保持不变。",
          ],
        ],
      ),
      p(
        ["Thẩm quyền theo việc", "Authority by decision", "按事项判断权限"],
        [
          "Nguồn biết phòng trống có thể không quyết định giờ họp. Kết hợp đúng phạm vi thay vì tin mọi thông tin của cùng một nguồn như nhau.",
          "A source responsible for room availability may not control meeting times. Combine the relevant scopes rather than treating one sender as authoritative about everything.",
          "掌握空房信息的人未必决定会议时间，应结合相应职责，而非把一个来源的所有说法都视为权威。",
        ],
        [
          [
            "The later email clarifies the room without moving the meeting.",
            "Email sau làm rõ phòng mà không đổi giờ họp.",
            "后来的邮件澄清房间，但不改变开会时间。",
          ],
        ],
      ),
    ],
    vocabulary: [
      [
        "clarification",
        "lời làm rõ",
        "an explanation resolving uncertainty",
        "澄清",
      ],
      [
        "constraint",
        "ràng buộc",
        "a condition limiting available choices",
        "限制条件",
      ],
      ["in force", "còn hiệu lực", "still applicable", "仍然有效"],
      [
        "authoritative",
        "có thẩm quyền trong phạm vi",
        "reliable or responsible within a relevant scope",
        "在相关范围内有权威的",
      ],
    ],
    questions: [
      c(
        "What is the confirmed meeting location?",
        ["Room Two", "Room Four", "Room Seven", "An unnamed online-only room"],
        0,
        "Sara reserved Room Two for the original slot.",
      ),
      c(
        "When does the meeting start?",
        [
          "Thursday at two in the afternoon",
          "Thursday at three in the afternoon",
          "Wednesday at noon",
          "Monday at two in the afternoon",
        ],
        0,
        "The time remains two; only the room changed.",
      ),
      c(
        "What did the building assistant's message actually establish?",
        [
          "Room Four was unavailable and another room was an option",
          "The team's new start time was three",
          "The report deadline moved",
          "The remote participant cancelled",
        ],
        0,
        "It covered room availability, not team scheduling authority.",
      ),
      {
        ...c(
          "Listen to Sara's explanation. Why was three unsuitable?",
          [
            "A remote participant had a fixed appointment",
            "The lights were already working",
            "All reports were late",
            "The online link expired",
          ],
          0,
          "A three o'clock meeting would exclude the remote participant.",
        ),
        skill: "listening",
      },
      c(
        "Which deadline remains in force?",
        [
          "Wednesday at noon",
          "Thursday at noon",
          "Monday afternoon",
          "No deadline",
        ],
        0,
        "Sara explicitly retains the original report deadline.",
      ),
      c(
        "What should Leo do if the updated invitation does not appear?",
        [
          "Ask for confirmation",
          "Assume Room Seven at three",
          "Ignore the meeting",
          "Change the report deadline himself",
        ],
        0,
        "The final paragraph requires confirmation rather than another assumption.",
      ),
      c(
        "What is the main lesson of the exchange?",
        [
          "Check scope and actual changes rather than recency alone",
          "Every forwarded subject is official",
          "Only the earliest email matters",
          "Room information always changes deadlines",
        ],
        0,
        "A newer suggestion need not authorize a change.",
      ),
      t(
        "Complete with the exact word from Sara's instruction: the link would remain ___.",
        "unchanged",
        "Unchanged states that the existing link continues to apply.",
      ),
    ],
    write: [
      "sentence",
      "Only the location has changed; the time and deadline remain unchanged.",
    ],
    sound: [
      "Only the location has changed.",
      ["ˈoʊnli", "ðə", "loʊˈkeɪʃən", "hæz", "tʃeɪndʒd"],
      [
        "Nhấn only và location để giới hạn điều thay đổi; phát rõ âm cuối changed.",
        "Stress only and location to limit what changed; retain the ending of changed.",
        "重读only、location限定变更范围，读清changed词尾。",
      ],
    ],
    speak: [
      [
        "Báo lại lịch họp, giải thích nguồn gây nhầm và nêu chi tiết giữ nguyên.",
        "Brief the team on the meeting, the source of confusion and the unchanged details.",
        "向团队简报会议安排、误会来源及不变事项。",
      ],
      "The review is still on Thursday from two to three in the afternoon, but it will be in Room Two rather than Room Four. The building assistant's email explained that the original room was unavailable and suggested another option. It did not confirm a new meeting time. Sara rejected the three o'clock option because a remote participant could not attend then, and she reserved a room for the original slot. The online link and Wednesday noon report deadline remain unchanged. Please check the updated calendar invitation from Sara. If that invitation is missing or contradicts this summary, ask her to confirm the arrangement before making another change.",
    ],
    extraWriting: {
      prompt: [
        "Viết email tóm tắt 140–220 từ cho người chỉ đọc bản chuyển tiếp gây nhầm.",
        "Write a 140–220-word email to someone who has seen only the misleading forwarded message.",
        "给只看过误导性转发邮件的人写140至220词的澄清邮件。",
      ],
      model:
        "Hello everyone. Please keep Thursday's original two-to-three afternoon slot for the review. The confirmed location is now Room Two, not Room Four or Room Seven. The building assistant correctly reported that Room Four would be unavailable for lighting repairs and suggested Room Seven after three. However, that suggestion concerned room availability; it did not approve a new meeting time. The forwarded subject line created the confusion. Sara has clarified that moving to three would exclude a remote participant with a fixed appointment. She has therefore reserved Room Two for our original slot. The online link is unchanged, and short reports are still due at noon on Wednesday. Please check the updated calendar invitation issued by Sara and amend the location in your notes. If you cannot see that invitation, or its details differ from this message, ask Sara for confirmation before changing your plans. Thank you for checking both the time and the room.",
      limits: [140, 220],
      rubric,
    },
    review: [
      "Nhớ ai chịu trách nhiệm phòng, ai chịu trách nhiệm giờ và chỉ một chi tiết đã đổi.",
      "Recall who controls rooms, who controls the meeting and the one changed detail.",
      "回想谁管房间、谁管会议，以及唯一改变的细节。",
    ],
  },
  {
    title: [
      "Kết quả đi cùng nhau chưa chứng minh nguyên nhân",
      "Association is not proof of cause",
      "相关结果不等于因果证明",
    ],
    primarySkill: "listening",
    text: `In a fictional college study, forty adult learners were invited to keep a weekly reading diary. Twenty also chose to attend a voluntary discussion group. The other twenty continued their usual independent study. After six weeks, a researcher compared reading tests taken at the beginning and end of the period. A newsletter headline announced that group discussion had improved reading performance.

The summary beneath the headline was more cautious. Among the eighteen discussion participants who completed both tests, the average score rose from sixty-four to seventy-two. All twenty independent learners completed both tests, and their average rose from sixty to sixty-six. Two discussion participants missed the final test because their work shifts changed. Their later reading performance was therefore unknown, not zero.

The discussion group showed a larger average gain, but the difference in gains was two points, not the six-point gap between the final averages. The groups had already differed at the start. Moreover, learners chose whether to join discussions, so motivation, available time or confidence could have influenced both attendance and improvement. The diary records also suggested that discussion participants spent more time reading outside the meetings. The study could not separate that extra practice from the discussions themselves.

None of these limitations means that the meetings were useless. Several participants described feeling more willing to explain a difficult passage, and that experience could matter even if the test difference were uncertain. However, the small, self-selected sample and missing final results do not support a claim that every learner will gain two additional points by attending a group.

For the next stage, the researcher proposes recording outside practice more consistently and offering discussion places by a fair allocation process among willing learners. Any comparison should use the same tests and report missing results openly. A responsible account would say that discussion attendance was associated with improvement in this sample and deserves further investigation. It would distinguish the observed pattern, a possible explanation and the stronger evidence needed for a causal conclusion.`,
    vi: "Trong nghiên cứu giả định ở trường, bốn mươi người lớn ghi nhật ký đọc hằng tuần; hai mươi người tự chọn tham gia nhóm thảo luận, hai mươi người học riêng như cũ. Sau sáu tuần, người nghiên cứu so bài đọc đầu và cuối kỳ. Tiêu đề bản tin nói thảo luận đã cải thiện việc đọc, nhưng tóm tắt thận trọng hơn: mười tám người nhóm thảo luận làm đủ hai bài có điểm trung bình từ 64 lên 72; cả hai mươi người học riêng từ 60 lên 66. Hai người nhóm thảo luận vắng bài cuối vì đổi ca làm; kết quả sau của họ là chưa biết, không phải điểm không. Nhóm thảo luận tăng nhiều hơn, nhưng chênh lệch mức tăng chỉ hai điểm, không phải sáu điểm chênh cuối kỳ vì ban đầu hai nhóm đã khác. Việc tự chọn nhóm làm động lực, thời gian và tự tin có thể ảnh hưởng cả việc tham gia lẫn tiến bộ. Nhật ký còn cho thấy nhóm thảo luận đọc thêm nhiều hơn; nghiên cứu không tách được tác động luyện thêm với họp nhóm. Giới hạn này không có nghĩa thảo luận vô ích: có người thấy tự tin giải thích đoạn khó hơn. Tuy nhiên, mẫu nhỏ tự chọn và thiếu kết quả không chứng minh mỗi người dự đều tăng thêm hai điểm. Bước tới nên ghi luyện ngoài giờ nhất quán, phân chỗ công bằng giữa người muốn tham gia, dùng cùng bài đo và báo thiếu dữ liệu rõ ràng. Tường thuật đúng nói tham gia đi cùng tiến bộ trong mẫu, đáng nghiên cứu thêm, và phân biệt mẫu quan sát, lời giải thích khả dĩ với chứng cứ mạnh hơn cho nhân quả.",
    zh: "一项虚构大学研究邀请四十名成人每周记阅读日记，其中二十人自愿参加讨论，另二十人照常独立学习。六周后研究者比较前后阅读测验，简报标题称讨论改善了表现，但正文更谨慎。完成两次测验的十八名讨论者均分从六十四升至七十二，独学组二十人全完成，均分从六十升至六十六。两名讨论者因换班缺考，后续表现未知，并非零分。讨论组平均进步更大，但增幅只多两分，不是末次均分相差的六分，因为起点已经不同。自愿选组意味着动机、时间、信心可能同时影响参与及进步，日记还显示讨论者在会外阅读更久，研究无法分离额外练习与讨论的作用。这些局限不等于讨论无用，有人觉得更敢解释难文，但小型自选样本和缺失数据不能证明每个参会者都会多得两分。下一步拟更一致地记录会外练习，并在愿意参与者间公平分配名额；比较应使用相同测验，公开报告缺失结果。负责任的说法是本样本中讨论参与与进步相关，值得继续研究，并区分观察模式、可能解释与因果结论所需的更强证据。",
    objectives: [
      [
        "Phân biệt chênh điểm cuối với chênh mức tiến bộ.",
        "Distinguish final-score gaps from differences in gains.",
        "区分最终分差与进步幅度差。",
      ],
      [
        "Giới hạn kết luận khi có tự chọn nhóm và dữ liệu thiếu.",
        "Limit conclusions when selection and missing data affect a comparison.",
        "在自选组与缺失数据下限定结论。",
      ],
    ],
    points: [
      p(
        ["Tính cùng đại lượng", "Compare the same quantity", "比较同一数量"],
        [
          "Nhóm thảo luận tăng tám, nhóm riêng tăng sáu; chênh mức tăng hai. Không dùng chênh điểm cuối để thay cho chênh tiến bộ.",
          "The discussion gain is eight and the independent gain six, giving a two-point difference in gains. The final-score gap measures something else.",
          "讨论组增八分、独学组增六分，增幅差两分；末次分差是另一数量。",
        ],
        [
          [
            "The groups improved by eight and six points respectively.",
            "Hai nhóm lần lượt tăng tám và sáu điểm.",
            "两组分别提高八分和六分。",
          ],
        ],
      ),
      p(
        ["May have influenced", "May have influenced", "可能影响"],
        [
          "Dùng may/could cho lời giải thích chưa được tách riêng. Thời gian luyện ngoài giờ là một biến có thể gây nhiễu, không phải nguyên nhân đã chứng minh.",
          "Use may or could for an explanation that has not been isolated. Extra practice is a possible confounder, not an established cause.",
          "未分离验证的解释用may或could。额外练习可能是混杂因素，不是已证实原因。",
        ],
        [
          [
            "Extra practice may have influenced both the choice and the outcome.",
            "Luyện thêm có thể ảnh hưởng cả lựa chọn và kết quả.",
            "额外练习可能同时影响选择和结果。",
          ],
        ],
      ),
      p(
        [
          "Thiếu không phải không điểm",
          "Missing is not zero",
          "缺失不等于零分",
        ],
        [
          "Nêu số người được đưa vào kết quả và lý do thiếu. Không bịa điểm sau cho người vắng hay suy rằng họ không tiến bộ.",
          "State who is included and why results are missing. Do not invent follow-up scores or assume absent learners made no progress.",
          "说明纳入人数与缺失原因，不编造缺考者后测分数，也不假定他们没有进步。",
        ],
        [
          [
            "The missing results leave part of the outcome unknown.",
            "Kết quả thiếu khiến một phần kết luận còn chưa biết.",
            "缺失结果使部分成效仍未知。",
          ],
        ],
      ),
    ],
    vocabulary: [
      [
        "self-selected",
        "tự chọn tham gia",
        "formed through participants' own choices",
        "自选的",
      ],
      [
        "associated with",
        "có liên hệ với",
        "observed together without necessarily being causal",
        "与……相关",
      ],
      ["gain", "mức tăng", "the change from an earlier measure", "增幅"],
      [
        "confounder",
        "biến gây nhiễu",
        "a factor that may affect both exposure and outcome",
        "混杂因素",
      ],
    ],
    questions: [
      c(
        "How many discussion participants completed both tests?",
        ["Eighteen", "Twenty", "Forty", "Thirty-eight"],
        0,
        "Two of the twenty discussion participants missed the final test.",
      ),
      c(
        "What was the discussion group's average gain?",
        ["Eight points", "Six points", "Two points", "Seventy-two points"],
        0,
        "Seventy-two minus sixty-four is eight.",
      ),
      c(
        "What was the difference between the groups' gains?",
        ["Two points", "Six points", "Eight points", "Twelve points"],
        0,
        "The independent group's gain was six, so eight minus six equals two.",
      ),
      {
        ...c(
          "Listen to the report. Why were two final results missing?",
          [
            "Their work shifts changed",
            "They scored zero",
            "They refused the diary",
            "Their first tests were lost",
          ],
          0,
          "The passage gives changed work shifts, not evidence of failure.",
        ),
        skill: "listening",
      },
      c(
        "Which detail weakens a simple causal claim?",
        [
          "Learners chose whether to join",
          "The same period lasted six weeks",
          "A newsletter existed",
          "The researcher reported averages",
        ],
        0,
        "Self-selection may relate to motivation, time or confidence.",
      ),
      c(
        "What does the researcher say about discussion benefits?",
        [
          "Possible benefits deserve investigation despite limitations",
          "The groups were proved useless",
          "Every attendee will gain two extra points",
          "Confidence was fully measured by the tests",
        ],
        0,
        "Participant experiences may matter, but they do not prove a universal score effect.",
      ),
      c(
        "Which headline is best supported?",
        [
          "Discussion attendance and reading gains were associated in a small sample",
          "Discussions guarantee a two-point benefit for everyone",
          "Independent study prevents improvement",
          "Missing learners made no progress",
        ],
        0,
        "The cautious headline reports the observed association without claiming causality.",
      ),
      t(
        "Complete with the source word: the groups were small and ___.",
        "self-selected",
        "Self-selected identifies how participants joined rather than being randomly allocated.",
      ),
    ],
    write: [
      "sentence",
      "The observed association does not establish a causal effect.",
    ],
    sound: [
      "The evidence suggests a link, not a guarantee.",
      ["ðə", "ˈɛvɪdəns", "səˈdʒɛsts", "ə", "lɪŋk", "nɑt", "ə", "ˌɡærənˈti"],
      [
        "Nhấn link và guarantee để thể hiện mức chắc chắn; ngắt ngắn sau link.",
        "Stress link and guarantee to show the strength of the claim; pause briefly after link.",
        "重读link、guarantee，表达结论强度，在link后短停。",
      ],
    ],
    speak: [
      [
        "Tóm tắt kết quả giả định, tính đúng mức tăng và nêu hai giới hạn.",
        "Summarize the fictional findings, compare gains accurately and give two limitations.",
        "概括虚构结果，准确比较增幅并指出两项局限。",
      ],
      "The discussion participants who completed both tests improved by eight points on average, while the independent learners improved by six. The difference in gains was therefore two points. This is an encouraging association, but it does not establish that the meetings caused the difference. Learners chose their own group, and discussion participants also reported more reading outside meetings. In addition, two final results were missing because of changed work shifts. We should not count those results as zero or assume they would match the others. I would describe the findings cautiously and support a follow-up that records outside practice consistently and reports all missing data openly.",
    ],
    extraWriting: {
      prompt: [
        "Viết tóm tắt nghiên cứu giả định 140–220 từ thay cho tiêu đề quá mạnh, phân biệt kết quả và nhân quả.",
        "Write a 140–220-word study summary to replace the overstrong headline, distinguishing results from causation.",
        "写140至220词的虚构研究摘要，替换过强标题并区分结果与因果。",
      ],
      model:
        "The fictional reading study found an association between discussion attendance and improvement, but it did not establish a causal benefit. Eighteen discussion participants completed both tests, with their average rising from sixty-four to seventy-two. The independent group's twenty learners improved from sixty to sixty-six. Thus, the difference in gains was two points, rather than the six-point difference between final averages. Several limitations affect the interpretation. Participants selected their own groups, so motivation or available time may have influenced both participation and outcomes. Discussion participants also reported more outside reading, which the study could not separate from the meetings. Two discussion participants missed the final test after their work shifts changed; their results remain unknown, not zero. Some learners valued feeling more confident when explaining passages, and that experience should not be dismissed. A follow-up should record practice consistently, compare like measures and report missing data. For now, the observed pattern supports further investigation rather than a guaranteed improvement claim.",
      limits: [140, 220],
      rubric,
    },
    review: [
      "Không nhìn nguồn, phân biệt chênh điểm cuối, chênh mức tăng và kết luận nhân quả.",
      "Without the source, distinguish final gaps, gain differences and causal conclusions.",
      "不看来源，区分最终分差、增幅差与因果结论。",
    ],
  },
  {
    title: [
      "So số đếm, tỉ lệ và điều kiện đo",
      "Comparing counts, rates and measurement conditions",
      "比较计数、比例与测量条件",
    ],
    text: `A fictional library service is comparing visits to two reading rooms before and after a publicity campaign. Its report covers one Saturday before the campaign and one Saturday afterwards. The East room recorded one hundred visits during ten opening hours before the campaign, then one hundred and thirty visits during thirteen opening hours afterwards. The West room recorded two hundred visits during twenty opening hours before and two hundred and twenty during the same number of hours afterwards.

An initial draft says that East performed better because its visits rose by thirty, compared with twenty at West. That is accurate as a comparison of additional visits. East also had the larger percentage increase in total visits: thirty per cent against ten per cent. However, those measures do not account for the three extra opening hours at East.

When visits are expressed per opening hour, East recorded ten both before and after the campaign. West rose from ten to eleven. The hourly figures therefore tell a different story from the totals. They do not make the extra East visits unimportant; the longer opening period may have given some readers access that they previously lacked. They simply answer a different question about use relative to opening time.

The combined total increased from three hundred to three hundred and fifty visits, approximately sixteen point seven per cent. Taking the simple average of the two percentage increases would give twenty per cent, which is not the combined growth rate because the rooms began with different totals. The figures also count visits, not unique readers: one person entering twice could contribute two visits.

The service manager asks for a revised comparison that reports totals and hourly rates side by side. She also wants the extra opening time stated clearly and more Saturdays observed before judging the campaign. Weather, other local events and the unusually small time window could all affect the pattern. The data support a precise description of those two Saturdays, not a conclusion that the campaign alone caused either room's change or that one room is generally more successful.`,
    vi: "Dịch vụ thư viện giả định so lượt vào hai phòng đọc vào một thứ bảy trước và một thứ bảy sau chiến dịch quảng bá. Phòng Đông từ 100 lượt trong 10 giờ mở thành 130 lượt trong 13 giờ; phòng Tây từ 200 lượt trong 20 giờ thành 220 lượt vẫn trong 20 giờ. Bản nháp cho Đông tốt hơn vì thêm 30 so với 20 lượt, đúng nếu đang so số lượt tăng. Phần trăm tổng lượt cũng là 30% so với 10%, nhưng chưa tính ba giờ Đông mở thêm. Theo giờ, Đông đều 10 lượt mỗi giờ, Tây từ 10 lên 11. Hai đại lượng kể chuyện khác nhau; lượt thêm ở Đông vẫn có giá trị vì mở lâu có thể tạo cơ hội cho người trước đây không vào được. Tổng chung tăng từ 300 lên 350, khoảng 16,7%. Lấy trung bình hai phần trăm ra 20% không phải tăng trưởng chung vì cơ số khác nhau. Số liệu đếm lượt, không phải người riêng biệt; cùng người vào hai lần có thể được tính hai lượt. Quản lý yêu cầu trình tổng và tỉ lệ theo giờ cạnh nhau, nêu rõ mở thêm và quan sát nhiều thứ bảy trước khi đánh giá chiến dịch. Thời tiết, sự kiện khác và khoảng quan sát rất ngắn đều có thể ảnh hưởng. Dữ liệu mô tả hai ngày cụ thể, không chứng minh chiến dịch tự gây ra thay đổi hay phòng nào thành công hơn nói chung.",
    zh: "虚构图书馆服务比较宣传前后各一个周六两间阅览室的访问量。东室由开放十小时的一百次访问变为开放十三小时的一百三十次，西室由二十小时两百次变为相同二十小时两百二十次。初稿说东室更好，因为新增三十次，多于西室二十次；作为新增总次数比较这没错，百分比也为百分之三十与百分之十，但没有考虑东室多开的三小时。按每小时计算，东室前后均为十次，西室由十增至十一次，因此小时率与总数体现不同方面。东室新增访问仍有意义，延长时间可能让原本无法到访的人有机会，只是这与单位时间使用量是不同问题。两室总数由三百增至三百五十，约增长百分之十六点七，不能简单平均两室百分比得百分之二十，因为起始总量不同。数据统计访问次数，不是独立读者，同一个人两次入内可能计两次。主管要求并列报告总量和小时率，明确额外开放时间，并观察更多周六再评价宣传。天气、当地活动、过短观察期都可能影响结果；这些数据只能精确描述两天，不能证明宣传单独造成变化或某室普遍更成功。",
    objectives: [
      [
        "Chọn mẫu số đúng để so mức sử dụng.",
        "Choose an appropriate denominator for a use comparison.",
        "选择合适分母比较使用情况。",
      ],
      [
        "Viết mô tả số liệu giả định mà không suy người dùng hay nhân quả vượt nguồn.",
        "Describe fictional data without inventing user counts or causal effects.",
        "描述虚构数据而不虚构独立人数或因果作用。",
      ],
    ],
    points: [
      p(
        [
          "Per hour thay đổi câu hỏi",
          "Per hour changes the question",
          "每小时改变比较问题",
        ],
        [
          "Tổng lượt nói mức sử dụng chung; lượt mỗi giờ chuẩn hóa theo thời gian mở. Nêu rõ đại lượng, không gọi một phía đúng còn phía kia vô nghĩa.",
          "Totals describe overall use; visits per hour account for opening time. Name the measure rather than treating one as meaningful and the other as worthless.",
          "总次数体现总体使用，小时率考虑开放时长，要说明指标，而非贬低另一指标。",
        ],
        [
          [
            "East's total rose, whereas its hourly rate remained constant.",
            "Tổng lượt Đông tăng, trong khi tỉ lệ theo giờ không đổi.",
            "东室总数上升，但小时率不变。",
          ],
        ],
      ),
      p(
        ["Gộp từ số gốc", "Combine from base counts", "从基础计数合并"],
        [
          "Lấy 50 chia 300 để tính tăng chung; không trung bình đơn giản 30% và 10% khi cơ số hai phòng khác nhau.",
          "Divide fifty by three hundred for combined growth; do not simply average thirty and ten per cent when the initial totals differ.",
          "总体增长用五十除三百，起始量不同就不能简单平均百分之三十与十。",
        ],
        [
          [
            "The combined increase was approximately sixteen point seven per cent.",
            "Mức tăng chung khoảng mười sáu phẩy bảy phần trăm.",
            "合计增幅约为百分之十六点七。",
          ],
        ],
      ),
      p(
        [
          "Visits khác readers",
          "Visits differ from readers",
          "访问次数不同于读者人数",
        ],
        [
          "Không đổi số lượt thành số người nếu nguồn không khử trùng. Giới hạn thời gian quan sát và nguyên nhân đều phải được nêu.",
          "Do not convert visits into people without deduplication. State the observation window and limits on causal interpretation.",
          "来源未去重就不能把次数换成人数，同时说明观察期与因果解释的限制。",
        ],
        [
          [
            "These figures describe visits on two Saturdays, not unique readers.",
            "Số này mô tả lượt của hai thứ bảy, không phải người riêng biệt.",
            "这些数字描述两个周六的访问次数，并非独立读者人数。",
          ],
        ],
      ),
    ],
    vocabulary: [
      ["denominator", "mẫu số", "the quantity used as a rate's base", "分母"],
      ["constant", "không đổi", "remaining at the same level", "不变的"],
      [
        "combined",
        "gộp chung",
        "considered together from the relevant totals",
        "合计的",
      ],
      [
        "observation window",
        "khoảng quan sát",
        "the period covered by the measurements",
        "观察时段",
      ],
    ],
    questions: [
      c(
        "How many extra opening hours did East provide?",
        ["Three", "Ten", "Thirteen", "Twenty"],
        0,
        "Thirteen minus ten is three extra hours.",
      ),
      c(
        "What happened to East's visits per hour?",
        [
          "They stayed at ten",
          "They rose to thirteen",
          "They fell to seven",
          "They rose by thirty per cent",
        ],
        0,
        "One hundred divided by ten and one hundred thirty divided by thirteen both equal ten.",
      ),
      c(
        "What was West's later hourly rate?",
        ["Eleven visits", "Ten visits", "Twenty visits", "Twenty-two visits"],
        0,
        "Two hundred twenty divided by twenty is eleven.",
      ),
      {
        ...c(
          "Listen to the comparison. Which room added more total visits?",
          [
            "East",
            "West",
            "They added the same number",
            "Neither room added any",
          ],
          0,
          "East added thirty and West twenty; this does not settle the hourly comparison.",
        ),
        skill: "listening",
      },
      c(
        "Why is twenty per cent not the combined growth rate?",
        [
          "The two initial visit totals were different",
          "The opening hours were identical everywhere",
          "Percentages cannot be calculated",
          "Every visit was a unique reader",
        ],
        0,
        "A simple mean gives equal weight to rooms with different starting totals.",
      ),
      c(
        "What do the reported counts measure?",
        [
          "Visits, potentially including repeated visitors",
          "Exactly three hundred and fifty different people",
          "Only first-time readers",
          "Successful learning outcomes",
        ],
        0,
        "The passage explicitly distinguishes visits from unique readers.",
      ),
      c(
        "Which conclusion does the report support?",
        [
          "Both total and hourly measures are useful within the stated window",
          "The campaign alone caused all increases",
          "East is generally more successful",
          "West's added visits do not matter",
        ],
        0,
        "The manager requests both measures and a longer observation period.",
      ),
      t(
        "Complete with the exact source word: visits should be expressed per opening ___.",
        "hour",
        "Hour identifies the time denominator, not a count of people.",
      ),
    ],
    write: [
      "sentence",
      "Total visits increased, whereas the hourly rate remained constant.",
    ],
    sound: [
      "The rate remained constant, whereas the total increased.",
      [
        "ðə",
        "reɪt",
        "rɪˈmeɪnd",
        "ˈkɑnstənt",
        "wɛrˈæz",
        "ðə",
        "ˈtoʊtəl",
        "ɪnˈkrist",
      ],
      [
        "Nhấn rate và total; whereas nối hai mô tả khác nhau, không phủ định dữ liệu nào.",
        "Stress rate and total; whereas contrasts the measures without rejecting either observation.",
        "重读rate、total；whereas对比两个指标，不否认任何观察。",
      ],
    ],
    speak: [
      [
        "So sánh hai phòng theo tổng lượt và lượt mỗi giờ; nêu giới hạn của số liệu.",
        "Compare both rooms using totals and hourly rates, then state the data limits.",
        "用总次数和小时率比较两室，并说明数据局限。",
      ],
      "East added thirty visits and West added twenty, so East had the larger increase in total use. However, East also opened for three additional hours. Its rate stayed at ten visits per hour, while West's rose from ten to eleven. The combined increase was fifty visits on an original total of three hundred, approximately sixteen point seven per cent. A simple average of the two room percentages would be misleading. These figures count visits rather than different people and cover only two Saturdays. I would report both totals and rates, mention the longer opening time and gather more observations before attributing the changes to the campaign.",
    ],
    extraWriting: {
      prompt: [
        "Viết bản so sánh 140–220 từ, nêu tổng, tỉ lệ theo giờ và giới hạn, không bịa người dùng.",
        "Write a 140–220-word comparison covering totals, hourly rates and limitations without inventing reader counts.",
        "写140至220词的比较，包含总次数、小时率及局限，不虚构读者人数。",
      ],
      model:
        "Both fictional reading rooms recorded more visits after the campaign, although the measures show different patterns. East rose from one hundred to one hundred and thirty visits, a thirty per cent increase. West rose from two hundred to two hundred and twenty, an increase of ten per cent. However, East's opening time also expanded from ten to thirteen hours. Consequently, its rate remained at ten visits per hour, whereas West's increased from ten to eleven across unchanged opening hours. The combined total grew by fifty visits from a base of three hundred, approximately sixteen point seven per cent. Averaging the two percentage increases would incorrectly produce twenty per cent because the starting totals differ. Additional East visits may still represent valuable access, even without an hourly rise. The counts are visits, not unique readers, and the report covers only two Saturdays. More observations and information about other local conditions are needed before crediting the campaign with either change.",
      limits: [140, 220],
      rubric,
    },
    review: [
      "Nhớ vì sao 30% và 10% không thể trung bình đơn giản để ra tăng trưởng chung.",
      "Recall why thirty and ten per cent cannot simply be averaged for combined growth.",
      "回想为什么不能简单平均百分之三十与十作为总增长。",
    ],
  },
  {
    title: [
      "Phản hồi khiếu nại với biện pháp có giới hạn",
      "Responding to a complaint with a bounded remedy",
      "以有边界的方案回应投诉",
    ],
    text: `A fictional training centre offered a six-session evening writing course for ninety dollars. Its advertisement promised small classes and feedback on one short assignment each week. After the fourth session, the final two classes were cancelled because the tutor became unavailable. Participants received a brief message saying that replacement dates would be announced, but no dates followed during the next fortnight.

One learner, Daniel, wrote to the centre. He acknowledged that the first four meetings had been useful, yet explained that uncertainty about the remaining sessions prevented him from arranging childcare. He had also submitted an assignment for the fifth week and had not received feedback. He asked for either confirmed replacement dates within three working days or a refund for the two undelivered sessions. His message included the course reference, payment confirmation and the unanswered assignment email.

The administrator checked the attendance record and found that Daniel's account matched the available evidence. She could arrange a review of the outstanding assignment, but her role did not permit her to approve refunds. Instead of promising money she could not authorize, she proposed a thirty-dollar refund to the manager, calculated as two of the six equally priced sessions. This was the centre's proposed response in the scenario, not a statement of anyone's legal entitlement.

Her reply to Daniel distinguished what was confirmed from what was still pending. She confirmed that the assignment would be reviewed by Friday and that the manager would decide on the refund request by the same day. She apologized for the cancellation and the lack of a clear update. She did not suggest that useful earlier classes cancelled out the missing ones, nor did she claim that illness made the complaint unreasonable.

The manager later approved the proposal, and the administrator sent a separate confirmation explaining the amount and expected processing time. The response worked because it recognized the specific failure, used the evidence and named a responsible next step. A polite tone alone would not have resolved the problem; the learner needed a practical remedy and a deadline that the centre could actually meet.`,
    vi: "Trung tâm giả định tổ chức khóa viết tối sáu buổi giá 90 đô la, quảng cáo lớp nhỏ và phản hồi một bài ngắn mỗi tuần. Sau buổi bốn, hai buổi cuối hủy vì giáo viên không thể tiếp tục. Thông báo nói sẽ có lịch bù nhưng hai tuần chưa có. Daniel khiếu nại: bốn buổi đầu hữu ích, nhưng việc chưa rõ lịch cản sắp xếp người trông con; bài tuần năm cũng chưa được nhận xét. Anh yêu cầu lịch bù xác nhận trong ba ngày làm việc hoặc hoàn phần hai buổi, kèm mã khóa, xác nhận trả tiền và email bài chưa được đáp. Quản trị viên kiểm hồ sơ thấy phù hợp, có thể sắp người nhận xét bài nhưng không có quyền duyệt hoàn tiền. Cô đề xuất quản lý hoàn 30 đô la, tính hai trong sáu buổi giá bằng nhau; đó là phương án của trung tâm trong tình huống, không tuyên bố quyền pháp lý. Trả lời tách việc chắc chắn với việc chờ duyệt: bài sẽ được xem trước thứ sáu, quản lý quyết định hoàn tiền cùng ngày. Cô xin lỗi về hủy và thiếu cập nhật, không dùng bốn buổi tốt để phủ nhận hai buổi thiếu hay coi khiếu nại vô lý vì bệnh. Sau khi quản lý duyệt, cô gửi xác nhận riêng nêu tiền và thời gian xử lý dự kiến. Cách xử lý hiệu quả vì nhìn nhận lỗi cụ thể, dựa chứng cứ và có người chịu trách nhiệm cùng bước kế tiếp; chỉ lịch sự chưa đủ, học viên cần biện pháp thực tế và hạn trung tâm làm được.",
    zh: "虚构培训中心以九十美元提供六次晚间写作课，宣传小班及每周一篇短作业反馈。第四次后因导师无法继续，最后两次取消，通知称将公布补课日期，但两周未更新。学员丹尼尔来信认可前四次有用，同时说明日期不明使他无法安排照看孩子，第五周作业也未获反馈。他要求三个工作日内确认补课日期，或退还未提供的两次费用，并附课程编号、付款凭证及未回复的作业邮件。管理员核查记录后认可情况，可安排作业评阅，却无权批准退款。她没有擅自承诺，而按六次等价课程中的两次计算，向经理建议退三十美元；这只是情境中中心的处理方案，不是法律权利判断。回复区分已确认与待决定事项：周五前评阅作业，经理同日前决定退款申请。她为取消和缺乏明确更新道歉，不用前四次有用来抵消缺课，也不因导师生病而否定投诉。经理后来批准，她另发金额及预计处理时间确认。有效回应在于承认具体问题、使用证据并明确负责人与下一步，只有礼貌不足以解决问题，还需要可执行补救和能兑现的期限。",
    objectives: [
      [
        "Phân biệt lời xin lỗi, biện pháp và cam kết chờ duyệt.",
        "Distinguish an apology, a remedy and a decision awaiting approval.",
        "区分道歉、补救与待批决定。",
      ],
      [
        "Đề xuất phản hồi tương xứng, không tự hứa vượt quyền.",
        "Propose a proportionate response without making unauthorized promises.",
        "提出相称处理而不越权承诺。",
      ],
    ],
    points: [
      p(
        [
          "Acknowledge without dismissing",
          "Acknowledge without dismissing",
          "认可而不否定",
        ],
        [
          "Yet nối việc bốn buổi hữu ích với khiếu nại vẫn có căn cứ; nhận điểm tốt không xóa phần dịch vụ thiếu.",
          "Yet links the useful earlier meetings to the continuing complaint; acknowledging a benefit does not erase an undelivered service.",
          "Yet连接前期有用与投诉仍成立，承认好处不等于缺失服务被抵消。",
        ],
        [
          [
            "The earlier classes were useful, yet two sessions remain undelivered.",
            "Các buổi trước hữu ích, nhưng hai buổi vẫn chưa được cung cấp.",
            "此前课程有用，但两次仍未提供。",
          ],
        ],
      ),
      p(
        ["Confirmed and pending", "Confirmed and pending", "已确认与待决定"],
        [
          "Nêu riêng hạn xem bài chắc chắn và hạn ra quyết định hoàn tiền; đừng viết yêu cầu đang chờ thành tiền đã được duyệt.",
          "Separate a confirmed review deadline from a refund decision deadline; an application awaiting a decision is not an approved payment.",
          "把确认评阅期限与退款决定期限分开，待决定申请不等于已批准付款。",
        ],
        [
          [
            "The manager will decide by Friday; approval is still pending.",
            "Quản lý sẽ quyết định trước thứ sáu; hiện còn chờ duyệt.",
            "经理周五前决定，目前仍待批准。",
          ],
        ],
      ),
      p(
        [
          "Biện pháp có người chịu trách nhiệm",
          "A remedy with an owner",
          "有负责人落实的补救",
        ],
        [
          "Một phản hồi hữu ích nêu vấn đề, hành động, người quyết định và hạn. Bài này chỉ luyện ngôn ngữ trong tình huống giả định, không xác định quyền pháp lý hoàn tiền.",
          "A useful response names the problem, action, decision-maker and deadline. This fictional language task does not determine legal refund rights.",
          "有效回复指出问题、行动、决策者与期限；虚构语言练习不判断法定退款权利。",
        ],
        [
          [
            "I have referred the refund request to the manager.",
            "Tôi đã chuyển yêu cầu hoàn tiền cho quản lý.",
            "我已把退款申请交给经理。",
          ],
        ],
      ),
    ],
    vocabulary: [
      [
        "undelivered",
        "chưa được cung cấp",
        "promised but not provided",
        "未交付的",
      ],
      [
        "outstanding assignment",
        "bài còn chưa xử lý",
        "submitted work still awaiting action",
        "待处理作业",
      ],
      [
        "proportionate",
        "tương xứng",
        "appropriate in scale to the problem",
        "相称的",
      ],
      [
        "pending",
        "đang chờ quyết định",
        "not yet decided or completed",
        "待决定的",
      ],
    ],
    questions: [
      c(
        "How many course sessions were cancelled?",
        ["Two", "Four", "Five", "Six"],
        0,
        "The last two of six sessions were cancelled.",
      ),
      c(
        "What practical difficulty did the uncertain dates create?",
        [
          "Daniel could not arrange childcare",
          "Daniel lost his payment confirmation",
          "The centre changed its address",
          "The earlier classes became longer",
        ],
        0,
        "His complaint explains the effect on childcare planning.",
      ),
      c(
        "What additional work had not been completed?",
        [
          "Feedback on the fifth-week assignment",
          "Registration for the first session",
          "Printing the course advertisement",
          "Attendance at the four delivered meetings",
        ],
        0,
        "Daniel had submitted the assignment but received no feedback.",
      ),
      {
        ...c(
          "Listen to the administrator's role. Which decision required the manager?",
          [
            "Approving the refund",
            "Checking attendance",
            "Reading Daniel's message",
            "Acknowledging the cancellation",
          ],
          0,
          "The administrator could propose but not authorize a refund.",
        ),
        skill: "listening",
      },
      c(
        "How was the proposed thirty-dollar amount calculated?",
        [
          "Two of six equally priced sessions",
          "A fixed legal penalty",
          "Half of the whole fee",
          "The cost of childcare",
        ],
        0,
        "Ninety divided by six is fifteen per session; two sessions give thirty.",
      ),
      c(
        "What was confirmed before the refund decision?",
        [
          "The assignment review by Friday",
          "Immediate payment of the refund",
          "A new legal entitlement",
          "Replacement dates already accepted",
        ],
        0,
        "The reply separately confirmed review and a decision deadline.",
      ),
      c(
        "What made the response effective?",
        [
          "Specific evidence, an actionable remedy and a responsible deadline",
          "Politeness with no action",
          "Dismissing the complaint because earlier classes helped",
          "Promising any amount immediately",
        ],
        0,
        "The response paired recognition with feasible next steps.",
      ),
      t(
        "Complete with the exact source word: approval was still ___.",
        "pending",
        "Pending means the decision had not yet been made; it does not mean refused.",
      ),
    ],
    write: [
      "sentence",
      "The request has been referred to the manager for approval.",
    ],
    sound: [
      "I can confirm the review, but approval is pending.",
      [
        "aɪ",
        "kæn",
        "kənˈfɜrm",
        "ðə",
        "rɪˈvju",
        "bʌt",
        "əˈpruvəl",
        "ɪz",
        "ˈpɛndɪŋ",
      ],
      [
        "Ngắt trước but; nhấn review và pending để tách việc xác nhận với việc chờ duyệt.",
        "Pause before but; stress review and pending to separate confirmation from a decision still awaited.",
        "but前停顿，重读review、pending，区分已确认与待批事项。",
      ],
    ],
    speak: [
      [
        "Đóng vai nhân viên: nhìn nhận khiếu nại, nêu điều đã xác nhận và điều đang chờ.",
        "As the administrator, acknowledge the complaint and separate confirmed actions from pending decisions.",
        "扮演管理员，认可投诉并区分已确认行动和待批决定。",
      ],
      "Thank you for explaining what happened and for sending the course reference and payment confirmation. Our records confirm that the final two sessions were cancelled and that your fifth-week assignment still needs feedback. I am sorry that we did not provide a clear update, particularly when you needed to arrange childcare. I can confirm that the assignment will be reviewed by Friday. I have also proposed a thirty-dollar refund to the manager, based on the two undelivered sessions, but I cannot approve that payment myself. The manager will decide by Friday, and I will send you a separate confirmation of the outcome and any processing arrangements.",
    ],
    extraWriting: {
      prompt: [
        "Viết phản hồi 140–220 từ trước khi quản lý duyệt, không biến đề xuất thành cam kết.",
        "Write a 140–220-word reply before manager approval without presenting the proposal as a confirmed payment.",
        "在经理批准前写140至220词回复，不把建议写成已确认付款。",
      ],
      model:
        "Dear Daniel, thank you for sending the course reference, payment confirmation and your earlier assignment email. I have checked our records and can confirm that the final two sessions were cancelled and that your fifth-week work has not yet received feedback. I am sorry both for the interruption and for the unclear update about replacement dates. I understand that this has made childcare arrangements difficult. We have arranged for your outstanding assignment to be reviewed by Friday. I have also referred a proposed thirty-dollar refund to the manager, representing two of the six equally priced sessions. This remains a proposal because I do not have authority to approve payments. The manager will decide on the request by Friday, and I will contact you separately with the outcome and any processing details. The usefulness of the earlier classes does not remove the need to address the missing sessions. Thank you for giving us the opportunity to resolve the specific issues you have raised.",
      limits: [140, 220],
      rubric,
    },
    review: [
      "Kể lại lời hứa nào nằm trong quyền nhân viên và quyết định nào còn chờ quản lý.",
      "Recall which action the administrator could confirm and which decision awaited the manager.",
      "回想管理员能确认哪项行动、哪项决定仍待经理批准。",
    ],
  },
  {
    title: [
      "Tổng hợp hai quan điểm về học số",
      "Synthesizing two views on digital learning",
      "综合数字学习的两种观点",
    ],
    primarySkill: "listening",
    text: `At a fictional adult-learning forum, two speakers discuss a new online practice system. Elena, a tutor, says that immediate hints have helped learners restart when they get stuck between classes. Before the system was introduced, some waited several days to ask a question. She describes one learner who used a hint to identify the missing verb and then completed a new sentence without help. For Elena, the value lies in supporting another attempt, not supplying a sentence to copy.

Ravi, a learner representative, accepts that this can be useful but questions whether everyone can benefit equally. Several members of his group share a device with relatives, and others rely on a weak connection. A task that loads quickly on the centre's computers may still be difficult to open at home. He also worries that unlimited hints could make a successful practice record look like independent mastery when it reflects repeated assistance.

The forum chair asks whether their views actually conflict. Elena is describing a possible learning benefit; Ravi is identifying access conditions and limits on interpreting the records. Both agree that a learner should be able to review an explanation in a familiar language while keeping the target-language task visible. Neither speaker argues that technology should replace all contact with a teacher or that every automated answer is reliable.

A proposed follow-up combines the two concerns. The centre would test a small set of checked hints, provide low-data materials and opportunities to use shared computers, and distinguish assisted practice from a later task completed without hints. Learners could report an unclear explanation and receive a correction. The group would monitor who could actually access the materials, rather than treating account registration as proof of participation.

In summarizing the discussion, the chair attributes each claim to its speaker and presents the follow-up as a proposal, not an established success. Faster responses might reduce waiting, but access and the quality of explanations still require attention. A fair synthesis preserves the benefit Elena describes and the conditions Ravi raises, instead of forcing a choice between unrestricted automation and rejecting digital learning altogether.`,
    vi: "Tại diễn đàn học người lớn giả định, Elena là giáo viên cho biết gợi ý tức thì giúp học viên tiếp tục khi kẹt giữa các buổi, thay vì chờ nhiều ngày. Bà kể người dùng gợi ý nhận ra động từ thiếu rồi tự làm câu mới; giá trị ở lần thử tiếp, không phải chép câu. Đại diện học viên Ravi công nhận lợi ích nhưng hỏi cơ hội có công bằng không: có người dùng chung thiết bị, mạng yếu, bài tải nhanh ở trung tâm chưa chắc mở được tại nhà. Gợi ý vô hạn cũng có thể làm lịch sử luyện thành công trông như đã làm chủ độc lập dù nhờ trợ giúp nhiều lần. Chủ tọa hỏi hai quan điểm có thật mâu thuẫn: Elena nói lợi ích khả dĩ, Ravi nêu điều kiện tiếp cận và giới hạn đọc lịch sử. Cả hai đồng ý cho xem giải thích bằng ngôn ngữ quen trong khi giữ nhiệm vụ ở ngôn ngữ học; không ai muốn bỏ toàn bộ tương tác giáo viên hay cho mọi đáp án máy đều đáng tin. Đề xuất tiếp theo kết hợp gợi ý đã kiểm, tài liệu ít dữ liệu, cơ hội dùng máy chung, tách luyện có gợi ý với bài làm không gợi ý sau đó. Người học có thể báo giải thích mơ hồ để sửa; cần đo ai thật truy cập được, không coi đăng ký là đã tham gia. Chủ tọa tóm tắt quy nguồn từng nhận định và ghi biện pháp là đề xuất, chưa thành công được chứng minh. Trả lời nhanh có thể giảm chờ, nhưng tiếp cận và chất lượng vẫn cần kiểm. Tổng hợp công bằng giữ cả lợi ích Elena kể và điều kiện Ravi nêu, không ép chọn tự động hóa vô hạn hoặc loại bỏ học số.",
    zh: "在虚构成人学习论坛，教师埃琳娜认为即时提示能让课间卡住的学生继续尝试，以前有人得等几天才能提问。她举例，一名学生借提示找出缺失动词，再独立完成新句，价值是支持下次尝试而非提供可抄句子。学员代表拉维认可潜在作用，却问受益是否公平：有人与家人共用设备，有人网络不稳，中心电脑上很快的任务在家可能打不开；无限提示还会让多次获助后的成功记录看似独立掌握。主持人指出两人未必冲突：一人描述学习益处，一人指出使用条件与记录解释的边界。两人都赞成在保留目标语言任务时用熟悉语言看解释，也都不主张完全取代教师接触或相信所有自动答案。后续提议结合经检查的少量提示、低数据材料、共享电脑机会，并区分有提示练习与之后无提示任务；学生可报告不清楚解释以便纠正，还要观察实际访问情况，而非把注册当参与证明。主持人总结时把说法归于相应发言者，称后续为方案而非已证成功。快速回应或能减少等待，但可及性和解释质量仍需验证。公允综合应保留埃琳娜的潜在益处和拉维的条件，避免把选择简化为无限自动化或完全拒绝数字学习。",
    objectives: [
      [
        "Tổng hợp lợi ích và điều kiện mà không dựng đối lập giả.",
        "Synthesize benefits and conditions without inventing a false opposition.",
        "综合益处与条件而不制造虚假对立。",
      ],
      [
        "Quy nguồn phát biểu và tách đề xuất khỏi kết quả đã xác minh.",
        "Attribute statements and separate a proposal from verified outcomes.",
        "注明发言来源并区分提案与已验证结果。",
      ],
    ],
    points: [
      p(
        [
          "Attribution giữ người phát biểu",
          "Attribution preserves the speaker",
          "归属明确发言者",
        ],
        [
          "Dùng Elena reports hoặc Ravi raises để không biến một ví dụ thành kết luận của mọi người. Không viết hai bên đều đồng ý điều chỉ một người nói.",
          "Use Elena reports or Ravi raises to avoid turning one example into everyone's conclusion. Do not attribute a claim to both when only one made it.",
          "用Elena reports或Ravi raises，避免把单个例子变成全体结论，也不把一人的说法归于双方。",
        ],
        [
          [
            "Elena describes a benefit, while Ravi identifies access conditions.",
            "Elena mô tả lợi ích, còn Ravi nêu điều kiện tiếp cận.",
            "埃琳娜描述益处，拉维指出可及条件。",
          ],
        ],
      ),
      p(
        [
          "Could là đề xuất chưa chạy",
          "Could marks an untested possibility",
          "Could表示尚未验证的可能",
        ],
        [
          "The centre would test mô tả phương án tương lai trong tình huống, không phải hệ thống đã thành công. Giữ động từ phù hợp trạng thái bằng chứng.",
          "The centre would test describes a proposed action, not a successful deployment. Keep the verb consistent with the evidence status.",
          "The centre would test描述拟议行动，不是已成功部署，动词应符合证据状态。",
        ],
        [
          [
            "The proposal could reduce waiting if the explanations are reliable.",
            "Đề xuất có thể giảm chờ nếu giải thích đáng tin.",
            "若解释可靠，该方案可能减少等待。",
          ],
        ],
      ),
      p(
        [
          "Assisted không đồng nghĩa independent",
          "Assisted is not independent",
          "获助不等于独立",
        ],
        [
          "Luyện có gợi ý hữu ích nhưng chưa là chứng cứ tự làm. Tóm tắt cần giữ điều kiện này thay vì hạ thấp việc học có hỗ trợ.",
          "Assisted practice can be useful without proving independent performance. Preserve that distinction without dismissing supported learning.",
          "获助练习可以有用，但不证明独立表现；保留区别而非否定支持性学习。",
        ],
        [
          [
            "A later task without hints would provide different evidence.",
            "Bài sau không gợi ý sẽ cung cấp dạng chứng cứ khác.",
            "之后无提示任务可提供另一类证据。",
          ],
        ],
      ),
    ],
    vocabulary: [
      [
        "attribution",
        "quy nguồn phát biểu",
        "identifying who made a claim",
        "观点归属",
      ],
      [
        "assisted practice",
        "luyện có hỗ trợ",
        "practice completed with help",
        "辅助练习",
      ],
      [
        "access conditions",
        "điều kiện tiếp cận",
        "requirements enabling actual use",
        "可及条件",
      ],
      [
        "synthesis",
        "tổng hợp có liên kết",
        "an account combining related views coherently",
        "综合论述",
      ],
    ],
    questions: [
      c(
        "What does Elena identify as a useful role for hints?",
        [
          "Helping learners make another attempt",
          "Supplying all answers to copy",
          "Replacing every teacher conversation",
          "Proving every learner's independent mastery",
        ],
        0,
        "Her example ends with a new sentence completed without help.",
      ),
      c(
        "What access issue does Ravi mention?",
        [
          "Shared devices and weak connections",
          "No one has an account",
          "The centre has no computers",
          "Every explanation is missing",
        ],
        0,
        "Ravi distinguishes home access from loading at the centre.",
      ),
      c(
        "What risk concerns Ravi about practice records?",
        [
          "Assisted success might look like independent mastery",
          "Every record must be false",
          "All hints prevent learning",
          "Registration proves participation",
        ],
        0,
        "Repeated assistance changes how successful practice should be interpreted.",
      ),
      {
        ...c(
          "Listen to the chair. How are the two main views related?",
          [
            "A possible benefit and the conditions needed to use it",
            "A demand for full automation and a complete rejection",
            "Identical claims from the same speaker",
            "Two confirmed research results",
          ],
          0,
          "The chair says the perspectives can be combined.",
        ),
        skill: "listening",
      },
      c(
        "Which point do both speakers accept?",
        [
          "Familiar-language explanation alongside the target-language task",
          "Every automated answer is reliable",
          "Teachers should have no role",
          "Only centre computers should be allowed",
        ],
        0,
        "The text states this shared point explicitly.",
      ),
      c(
        "What is the status of the follow-up?",
        [
          "A proposal needing testing",
          "An established success",
          "A completed national study",
          "A rule banning corrections",
        ],
        0,
        "The chair calls it a proposal, not an established result.",
      ),
      c(
        "What would make a summary unfair?",
        [
          "Saying Ravi rejects all digital learning",
          "Naming access conditions",
          "Attributing Elena's example to her",
          "Distinguishing assisted and unassisted work",
        ],
        0,
        "Ravi accepts usefulness but raises conditions; total rejection misrepresents him.",
      ),
      t(
        "Complete with the exact source word: the chair ___ each claim to its speaker.",
        "attributes",
        "Attributes preserves who said what instead of inventing consensus.",
      ),
    ],
    write: [
      "sentence",
      "The speakers agree on the potential benefit but raise different conditions.",
    ],
    sound: [
      "The proposal could help, provided access is fair.",
      ["ðə", "prəˈpoʊzəl", "kʊd", "hɛlp", "prəˈvaɪdɪd", "ˈæksɛs", "ɪz", "fɛr"],
      [
        "Nhấn could và provided để làm rõ tính khả dĩ và điều kiện, không đọc như lời bảo đảm.",
        "Stress could and provided to signal possibility and a condition rather than a guarantee.",
        "重读could、provided表达可能性与条件，不读成保证。",
      ],
    ],
    speak: [
      [
        "Tóm tắt có quy nguồn hai quan điểm và đề xuất bước tiếp theo chưa được xác minh.",
        "Summarize both attributed views and a follow-up whose outcome is still unverified.",
        "注明来源概括两方观点，并提出尚未验证结果的后续方案。",
      ],
      "Elena reports that immediate hints can help learners restart between classes, especially when the hint supports a new attempt rather than copying. Ravi accepts that possible benefit but raises shared-device access, weak connections and the interpretation of assisted practice records. These views do not require a choice between unlimited automation and no digital learning. The proposed follow-up combines checked hints with low-data materials and access to shared computers. It would also separate assisted work from a later unassisted task and allow unclear explanations to be reported. I would describe this as a testable proposal, not an established success, and monitor who can actually participate as well as how quickly answers arrive.",
    ],
    extraWriting: {
      prompt: [
        "Viết tổng hợp 140–220 từ, quy nguồn đúng và đề xuất cân bằng có điều kiện.",
        "Write a 140–220-word attributed synthesis with a balanced, conditional follow-up.",
        "写140至220词的综合，正确归属观点并提出平衡、有条件的后续方案。",
      ],
      model:
        "Elena and Ravi address different aspects of digital practice rather than simply taking opposite sides. Elena describes how immediate hints may reduce waiting and help a learner make another attempt. Ravi accepts the possible benefit but asks whether shared devices and weak connections prevent equal participation. He also warns that a successful assisted record should not automatically be treated as evidence of independent mastery. Both speakers support familiar-language explanations alongside visible target-language tasks, and neither claims that every automated answer is reliable. A reasonable follow-up would test a limited set of checked hints, offer low-data materials and provide opportunities to use shared computers. It should distinguish assisted practice from a later task completed without hints and give learners a way to report unclear explanations. This remains a proposal, not a verified outcome. Evaluation should consider actual access and explanation quality as well as response speed, while preserving the potential learning benefit that motivated the trial.",
      limits: [140, 220],
      rubric,
    },
    review: [
      "Nhớ ai nêu lợi ích, ai nêu điều kiện và điều hai người cùng đồng ý.",
      "Recall who described the benefit, who raised conditions and what both accepted.",
      "回想谁说益处、谁提条件，以及双方共同认可什么。",
    ],
  },
  {
    title: [
      "Từ tin nhắn vội sang bản tin chuyên nghiệp",
      "From a rushed message to a professional briefing",
      "把匆忙消息改写为专业简报",
    ],
    text: `At ten in the morning, a course assistant posted an informal message in the staff chat: The upload went weird again. A few files are missing, but I think it is the new tool. I'll sort it somehow. The message expressed concern, yet gave colleagues little reliable information for deciding what to do. It mixed an observation with a suspected cause and an undefined promise.

When the coordinator asked for details, the assistant checked the transfer log. Forty course files had been submitted, thirty-four had completed and six had failed. A manual retry restored two of the failed files, leaving four still unavailable at ten past ten. The log did not identify why those four transfers failed. The new tool had been introduced the previous day, but the timing alone did not establish that it was responsible.

The teaching team needed the complete set by half past ten to prepare a class. The coordinator therefore asked the assistant to prioritize the four outstanding files, tell the teachers which materials were affected and give another update at twenty past ten. She did not ask for a guarantee that the problem would be solved by then. If the files were still missing, the teachers would need a fallback using the materials already available.

The assistant rewrote the message as a short briefing. It stated the confirmed numbers and the time of the latest check, separated the possible cause from the known problem, and named the immediate action. It also said when the next update would arrive. Instead of blaming the new tool, it noted that the cause remained under investigation. Instead of promising to sort it somehow, it made a commitment within the assistant's control: to report progress and identify any unresolved items before the preparation deadline.

The revised briefing was more professional because it was precise and useful, not because it used longer words. A calm register should not conceal urgency or uncertainty. Colleagues need enough information to coordinate a response, while a suspected cause must remain visibly provisional until evidence supports it.`,
    vi: "Lúc mười giờ, trợ lý khóa học nhắn nội bộ rằng tải lên lại kỳ lạ, thiếu vài tệp, chắc do công cụ mới, rồi sẽ tìm cách sửa. Tin thể hiện lo lắng nhưng thiếu thông tin để xử lý, trộn quan sát, nguyên nhân đoán và lời hứa mơ hồ. Khi được hỏi, trợ lý kiểm nhật ký: 40 tệp gửi, 34 thành công, 6 thất bại. Thử lại thủ công phục hồi 2, nên lúc 10:10 còn 4 tệp thiếu; nhật ký không cho biết nguyên nhân. Công cụ mới dùng từ hôm trước nhưng trùng thời điểm chưa chứng minh gây lỗi. Nhóm giáo viên cần đủ tệp lúc 10:30, nên điều phối viên yêu cầu ưu tiên bốn tệp, báo tài liệu nào bị ảnh hưởng và cập nhật lúc 10:20. Bà không đòi bảo đảm sửa xong lúc đó; nếu còn thiếu, giáo viên dùng phương án dự phòng với tài liệu sẵn. Trợ lý viết bản tin ngắn nêu số đã xác nhận và giờ kiểm tra, tách nguyên nhân khả dĩ khỏi vấn đề biết chắc, chỉ hành động ngay và giờ báo tiếp. Thay vì đổ công cụ mới, ghi nguyên nhân còn điều tra; thay lời hứa tìm cách sửa, cam kết điều tự kiểm soát được là báo tiến độ và mục chưa giải quyết trước hạn chuẩn bị. Bản chuyên nghiệp hơn do chính xác, hữu ích chứ không vì từ dài; giọng bình tĩnh vẫn phải giữ tính khẩn và mức chưa chắc. Đồng nghiệp cần thông tin để phối hợp, nguyên nhân nghi ngờ phải còn tạm thời đến khi có chứng cứ.",
    zh: "上午十点，课程助理在员工聊天中匆忙留言：上传又出怪事，缺几个文件，大概是新工具，我会想办法解决。它表达担忧，却缺少可行动的信息，混合观察、猜测原因与模糊承诺。协调员追问后，助理查日志：提交四十份，成功三十四份、失败六份；手动重试恢复两份，到十点十分仍缺四份，日志未说明原因。新工具前一天上线，但时间接近不证明因果。教师十点半前需要完整资料，协调员要求优先处理四份，说明受影响材料，并在十点二十分更新；她未要求保证那时修好，若仍缺则用已有资料作备用。助理将消息改成简报，写明确认数及检查时刻，区分已知问题与可能原因，指出即时行动和下次更新时间。不再归咎新工具，而说明原因仍在调查；不再模糊承诺一定解决，而承诺自己可控制的进展报告与截止前未解事项清单。专业性来自精确有用，不来自长词，平静语域不能掩盖紧迫性或不确定。信息应支持协作，怀疑原因在有证据前仍须明确是暂定解释。",
    objectives: [
      [
        "Chuyển tin nhắn mơ hồ thành bản tin có dữ kiện, hành động và hạn cập nhật.",
        "Turn a vague message into a briefing with facts, action and an update time.",
        "把模糊消息改为含事实、行动与更新时间的简报。",
      ],
      [
        "Giữ rõ tính khẩn và bất định trong giọng chuyên nghiệp.",
        "Preserve urgency and uncertainty in professional register.",
        "在专业语域中保留紧迫与不确定。",
      ],
    ],
    points: [
      p(
        [
          "Observation trước suspected cause",
          "Observation before suspected cause",
          "先观察再疑因",
        ],
        [
          "Bốn tệp còn thiếu là dữ kiện ở mốc 10:10; công cụ mới gây lỗi là giả thuyết chưa có chứng cứ. Đừng biến I think thành điều chắc chắn khi chỉnh văn phong.",
          "Four unavailable files is a fact at ten past ten; tool failure is an unverified hypothesis. Editing register must not turn I think into certainty.",
          "十点十分缺四份是事实，新工具致错是未证假设，改语域不能把I think变成确定。",
        ],
        [
          [
            "Four files remain unavailable; the cause is under investigation.",
            "Bốn tệp vẫn chưa có; nguyên nhân đang được điều tra.",
            "四份文件仍不可用，原因正在调查。",
          ],
        ],
      ),
      p(
        [
          "Cam kết trong quyền kiểm soát",
          "A controllable commitment",
          "可控制的承诺",
        ],
        [
          "Có thể hứa báo lại lúc 10:20 dù chưa biết sửa xong không. Giờ cập nhật khác hạn khắc phục, cần tách bằng câu rõ.",
          "A ten-twenty update can be promised even when the resolution time is unknown. An update time is not a repair deadline; state the distinction.",
          "即使修复时间未知，也可承诺十点二十分更新；更新时间不是修复期限，须明确分开。",
        ],
        [
          [
            "I will update you at ten twenty, even if the issue is unresolved.",
            "Tôi sẽ cập nhật lúc 10:20 dù vấn đề chưa giải quyết.",
            "即使尚未解决，我也会十点二十分更新。",
          ],
        ],
      ),
      p(
        [
          "Chuyên nghiệp là hữu ích",
          "Professional means useful",
          "专业意味着有用",
        ],
        [
          "Dùng số, mốc giờ, người phụ trách và bước tiếp theo, không thêm thuật ngữ để che thiếu dữ kiện. Nói rõ phương án dự phòng.",
          "Use numbers, timestamps, ownership and next steps rather than jargon that hides missing facts. State the fallback clearly.",
          "用数字、时间、负责人和下一步，避免术语遮掩缺失事实，同时说明备用安排。",
        ],
        [
          [
            "Teachers may need a fallback if the remaining files cannot be restored.",
            "Giáo viên có thể cần dự phòng nếu không phục hồi được tệp còn lại.",
            "若余下文件未恢复，教师可能需要备用方案。",
          ],
        ],
      ),
    ],
    vocabulary: [
      [
        "provisional",
        "tạm thời, chờ kiểm chứng",
        "subject to change with further evidence",
        "暂定的",
      ],
      [
        "outstanding files",
        "tệp còn chưa xử lý xong",
        "files still requiring action",
        "待处理文件",
      ],
      [
        "fallback",
        "phương án dự phòng",
        "an alternative used if the main plan fails",
        "备用方案",
      ],
      [
        "register",
        "văn phong theo hoàn cảnh",
        "a style suited to a situation and audience",
        "语域",
      ],
    ],
    questions: [
      c(
        "How many files were still unavailable at ten past ten?",
        ["Four", "Six", "Two", "Thirty-four"],
        0,
        "Six initially failed and two were restored, leaving four.",
      ),
      c(
        "What does the log establish about the cause?",
        [
          "It does not identify the cause",
          "It proves the new tool caused failure",
          "It proves a teacher deleted files",
          "It shows the deadline was wrong",
        ],
        0,
        "The cause remains under investigation despite the timing of the new tool.",
      ),
      c(
        "What is due at ten twenty?",
        [
          "A progress update",
          "A guaranteed complete repair",
          "The first submission of all files",
          "A refund decision",
        ],
        0,
        "The coordinator asks for an update without demanding guaranteed resolution.",
      ),
      {
        ...c(
          "Listen to the coordinator. When do teachers need the complete set?",
          ["Half past ten", "Ten o'clock", "Ten past ten", "Eleven thirty"],
          0,
          "The preparation deadline is ten thirty.",
        ),
        skill: "listening",
      },
      c(
        "Which revision improperly strengthens the evidence?",
        [
          "The new tool definitely caused the failures",
          "The cause remains under investigation",
          "Four files remain unavailable",
          "A retry restored two files",
        ],
        0,
        "A suspected cause cannot become certainty through a register edit.",
      ),
      c(
        "Why is the revised message more professional?",
        [
          "It provides precise, actionable information",
          "It uses longer words regardless of meaning",
          "It removes every uncertain detail",
          "It promises an outcome outside the assistant's control",
        ],
        0,
        "Professional register supports coordination with facts and feasible commitments.",
      ),
      c(
        "What should teachers consider if files remain missing?",
        [
          "A fallback using available materials",
          "Assuming all forty are ready",
          "Waiting with no update",
          "Treating a hypothesis as proven",
        ],
        0,
        "The coordinator identifies the available-materials fallback.",
      ),
      t(
        "Complete with the exact source word: the cause remained under ___.",
        "investigation",
        "Investigation marks an unresolved cause, not a confirmed accusation.",
      ),
    ],
    write: [
      "sentence",
      "Four files remain unavailable, and the cause is under investigation.",
    ],
    sound: [
      "I will report progress, even if the issue remains unresolved.",
      [
        "aɪ",
        "wɪl",
        "rɪˈpɔrt",
        "ˈprɑɡrɛs",
        "ˈivən",
        "ɪf",
        "ðə",
        "ˈɪʃu",
        "rɪˈmeɪnz",
        "ˌʌnrɪˈzɑlvd",
      ],
      [
        "Ngắt sau progress, giữ even if để không biến cam kết cập nhật thành bảo đảm sửa xong.",
        "Pause after progress and retain even if so the update commitment is not heard as guaranteed resolution.",
        "progress后停顿，保留even if，避免把进展承诺听成必定解决。",
      ],
    ],
    speak: [
      [
        "Báo trạng thái lúc 10:10 và nêu hành động, giờ cập nhật, phương án dự phòng.",
        "Give the ten-ten status with action, next update and a fallback.",
        "简报十点十分状态、行动、更新时间与备用方案。",
      ],
      "At ten past ten, thirty-six of the forty course files were available. Thirty-four completed the original transfer, and a manual retry restored two more. Four remain unavailable, and the cause is still under investigation. The timing of the new tool does not establish that it caused the failures. I am prioritizing the four outstanding files and will tell the teaching team which materials are affected. I will provide another update at ten twenty, even if the problem remains unresolved. Since teachers need the complete set by ten thirty, they should prepare a fallback using the materials already available if the remaining transfers cannot be restored in time.",
    ],
    extraWriting: {
      prompt: [
        "Viết bản tin 140–220 từ thay tin nhắn ban đầu, không bịa nguyên nhân hay hứa sửa chắc chắn.",
        "Write a 140–220-word replacement briefing without inventing a cause or guaranteeing repair.",
        "写140至220词替代简报，不虚构原因或保证修复。",
      ],
      model:
        "At ten past ten, thirty-six of the forty submitted course files were available. The original transfer completed thirty-four files and failed on six. A manual retry restored two, leaving four still unavailable. The transfer log does not identify the cause. Although the new tool was introduced yesterday, that timing alone does not establish responsibility, so the cause remains under investigation. I am prioritizing the four outstanding files and will identify the affected materials for the teaching team. I will send another progress update at ten twenty, including any unresolved items. This is an update commitment, not a guarantee that all transfers will be repaired by then. Teachers need the complete set by ten thirty and should have a fallback using the materials already available if the remaining files cannot be restored in time. Please use these confirmed figures for planning rather than the earlier description of a few missing files. Further conclusions about the cause should wait for evidence.",
      limits: [140, 220],
      rubric,
    },
    review: [
      "Nhớ cách tách dữ kiện, giả thuyết và cam kết cập nhật trong một bản tin.",
      "Recall how to separate facts, hypotheses and an update commitment in one briefing.",
      "回想如何在简报中区分事实、假设与更新承诺。",
    ],
  },
  {
    title: [
      "Chọn ưu tiên bằng tiêu chí và ngoại lệ",
      "Prioritizing with criteria and exceptions",
      "依据标准与例外确定优先事项",
    ],
    text: `A fictional community study club has one hundred and sixty dollars and three volunteer hours available for a one-week pilot. Members have made three requests. An additional online conversation session would cost one hundred and twenty dollars and use all three hours. Printed practice packs would cost eighty dollars and one volunteer hour. A morning study group would also cost eighty dollars but require two hours.

The conversation session has twenty-five expressions of interest, the packs have twelve and the morning group has eight. A quick vote would favour conversation. However, the committee agreed in advance to prioritize removing barriers to existing learning before adding more opportunities for members who already have a usable option. It must also stay within both the money and time limits. Popularity matters, but it is not the only criterion.

The request forms show that the conversation applicants can already attend a regular weekday session. The pack applicants report that unreliable home connections prevent them from using current online practice. The morning applicants work during the club's existing evening hours. These are reported circumstances, not verified counts of entirely separate people. A member may have requested both a pack and a morning place, so adding twelve and eight would not establish twenty unique beneficiaries.

Using its agreed criteria, the committee recommends the packs and morning group together. The combination costs exactly one hundred and sixty dollars and uses three volunteer hours. It addresses two access barriers while leaving the additional conversation session for later consideration. The decision does not mean conversation practice is unimportant, or that a smaller group automatically deserves priority. It follows a stated purpose within specific constraints.

The committee will explain the criteria, check whether the pilot actually reaches the intended members and review the decision after the week. Members whose circumstances were misunderstood can request a correction. If a person has an urgent unmet need that the two pilots do not address, the committee will consider that case separately rather than force it into the original categories. A defensible priority decision needs a reason, a feasible plan and a way to revise an imperfect understanding.`,
    vi: "Câu lạc bộ học giả định có 160 đô la và ba giờ tình nguyện cho thử nghiệm một tuần. Ba yêu cầu: thêm buổi hội thoại trực tuyến tốn 120 và cả ba giờ; tài liệu in tốn 80 cùng một giờ; nhóm buổi sáng tốn 80 cùng hai giờ. Số bày tỏ quan tâm lần lượt 25, 12, 8; bỏ phiếu nhanh sẽ chọn hội thoại. Tuy vậy, ủy ban đã thống nhất ưu tiên gỡ rào cản với việc học hiện có trước khi thêm cơ hội cho người đã có lựa chọn dùng được, đồng thời tuân cả tiền lẫn giờ. Phiếu cho thấy người xin hội thoại có thể dự lớp thường ngày; người xin bản in báo mạng nhà không ổn; người xin buổi sáng làm việc đúng giờ tối hiện tại. Đây là tự báo, chưa chứng minh các nhóm người riêng; một người có thể xin cả hai nên 12 cộng 8 không thành 20 người hưởng lợi độc nhất. Theo tiêu chí, ủy ban chọn gói in và nhóm sáng: đúng 160, ba giờ, giải quyết hai rào cản; hội thoại để xem sau. Không phải hội thoại không quan trọng hay nhóm nhỏ tự đáng ưu tiên, mà do mục đích và ràng buộc. Ủy ban sẽ giải thích tiêu chí, kiểm thử có đến đúng người và rà sau một tuần. Ai bị hiểu sai hoàn cảnh được xin sửa; nhu cầu gấp chưa được hai thử nghiệm đáp ứng sẽ xem riêng thay vì ép vào nhóm ban đầu. Quyết định có thể bảo vệ cần lý do, kế hoạch khả thi và cách sửa hiểu biết chưa hoàn hảo.",
    zh: "虚构社区学习社为一周试点留出一百六十美元及三小时志愿时间。三项请求是：新增线上会话课花一百二十美元和三小时，印制练习包花八十美元和一小时，晨间小组花八十美元和两小时。兴趣人数分别为二十五、十二、八，简单投票会选会话。但委员会已事先同意优先消除现有学习的障碍，再为已有可用选择者增加机会，同时遵守金钱和时间两项限制，受欢迎只是标准之一。申请表显示会话申请者可参加现有平日课程，练习包申请者报告家庭网络不稳，晨组申请者在现有晚间时段工作。这些是自述，不是完全不同人群的验证统计；同一人可能同时申请资料与晨组，十二加八不证明二十名独立受益者。按既定标准，委员会建议资料加晨组，总计正好一百六十美元及三小时，处理两类障碍，把额外会话留后考虑。这不是说会话不重要，也不是小群体自动优先，而是在特定约束下遵循明确目的。委员会将解释标准，检查试点是否接触到目标成员，一周后复核；情况被误解者可申请更正，两项试点仍未覆盖的紧急需求可另案考虑，不强塞原类别。可辩护的排序需要理由、可行计划以及修正不完整理解的渠道。",
    objectives: [
      [
        "Bảo vệ lựa chọn ưu tiên theo mục đích, tiền và giờ.",
        "Defend a priority choice against purpose, money and time criteria.",
        "按目的、资金与时间标准论证优先选择。",
      ],
      [
        "Giữ ngoại lệ và rà soát mà không phủ nhận nhu cầu chưa chọn.",
        "Allow exceptions and review without dismissing unselected needs.",
        "保留例外与复核，不否定未选需求。",
      ],
    ],
    points: [
      p(
        ["Given our criteria", "Given our criteria", "依据既定标准"],
        [
          "Nối khuyến nghị với tiêu chí đã công khai trước thay vì chọn rồi mới bịa lý do. Cùng nguồn lực, mục đích khác có thể cho lựa chọn khác.",
          "Link the recommendation to previously stated criteria rather than inventing a reason afterwards. A different purpose could justify a different choice under the same resources.",
          "把建议连到事先公布的标准，而不是选后编理由；同等资源下目的不同可有不同选择。",
        ],
        [
          [
            "Given our access priority, the combined pilot is the better fit.",
            "Theo ưu tiên tiếp cận, thử nghiệm kết hợp phù hợp hơn.",
            "按可及性优先标准，组合试点更合适。",
          ],
        ],
      ),
      p(
        [
          "Concession không tự hủy lập luận",
          "A concession need not undo the case",
          "让步不等于推翻论证",
        ],
        [
          "Although conversation is popular công nhận giá trị nhưng chưa bỏ tiêu chí tiếp cận. Đừng bóp méo lựa chọn chưa được chọn thành vô dụng.",
          "Although conversation is popular recognizes its value without abandoning the access criterion. Do not portray an unselected option as worthless.",
          "Although conversation is popular承认价值但不放弃可及性标准，不把未选项目说成无用。",
        ],
        [
          [
            "Although conversation is popular, these pilots address unmet access needs.",
            "Dù hội thoại được thích, hai thử nghiệm này xử lý nhu cầu tiếp cận chưa đáp ứng.",
            "虽会话受欢迎，这两项试点针对尚未满足的可及需求。",
          ],
        ],
      ),
      p(
        [
          "Ngoại lệ và số người riêng",
          "Exceptions and unique people",
          "例外与独立人数",
        ],
        [
          "Cho phép sửa hoàn cảnh khai báo và xem nhu cầu gấp. Không cộng hai số yêu cầu chồng lấp để tuyên bố số người riêng đã phục vụ.",
          "Allow corrections and urgent-case review. Do not add potentially overlapping request counts and call the result unique people served.",
          "允许更正情况与审看紧急个案，不把可能重叠的申请数相加后声称是独立服务人数。",
        ],
        [
          [
            "The request counts may overlap, so the unique total is unknown.",
            "Số yêu cầu có thể chồng lấp nên chưa biết tổng người riêng.",
            "申请数可能重叠，独立总人数仍未知。",
          ],
        ],
      ),
    ],
    vocabulary: [
      [
        "prioritize",
        "đặt ưu tiên",
        "give precedence according to a criterion",
        "确定优先",
      ],
      ["constraint", "ràng buộc", "a limit that a plan must respect", "约束"],
      [
        "unmet need",
        "nhu cầu chưa đáp ứng",
        "a requirement not served by current provision",
        "未满足需求",
      ],
      [
        "defensible",
        "có lý do bảo vệ được",
        "supported by reasons that can be examined",
        "有依据可辩护的",
      ],
    ],
    questions: [
      c(
        "What are the pilot's two resource limits?",
        [
          "One hundred and sixty dollars and three volunteer hours",
          "One hundred and twenty dollars and one hour",
          "Eighty dollars and two hours",
          "Unlimited funds and a one-week deadline",
        ],
        0,
        "The opening sentence states both limits.",
      ),
      c(
        "Which option has the most expressions of interest?",
        [
          "The additional conversation session",
          "The printed packs",
          "The morning group",
          "The combined total is the only count",
        ],
        0,
        "Conversation has twenty-five expressions of interest.",
      ),
      c(
        "Why are packs and the morning group recommended?",
        [
          "They address access barriers within both limits",
          "They are the two most popular individual options",
          "Conversation has no value",
          "Small groups automatically deserve priority",
        ],
        0,
        "The decision follows the advance access criterion and fits money and time.",
      ),
      {
        ...c(
          "Listen to the requests. Why do the morning applicants need a different time?",
          [
            "They work during existing evening hours",
            "They all lack printers",
            "They dislike every online activity",
            "They already attend the morning pilot",
          ],
          0,
          "Their work conflicts with current evening provision.",
        ),
        skill: "listening",
      },
      c(
        "What is the combined resource use of the selected pilots?",
        [
          "One hundred and sixty dollars and three hours",
          "One hundred and sixty dollars and four hours",
          "Two hundred dollars and three hours",
          "Eighty dollars and one hour",
        ],
        0,
        "Eighty plus eighty equals one hundred sixty; one plus two equals three.",
      ),
      c(
        "Why can the committee not claim twenty unique beneficiaries?",
        [
          "The two request groups may overlap",
          "All requests are invalid",
          "The budget is unknown",
          "Every member chose only conversation",
        ],
        0,
        "Twelve and eight are request counts, not verified non-overlapping people.",
      ),
      c(
        "What makes the decision open to correction?",
        [
          "A review and a route for misunderstood or urgent cases",
          "A claim that the categories are perfect",
          "A permanent ban on conversation",
          "Counting every applicant twice",
        ],
        0,
        "Members can correct circumstances and urgent unmet cases can be considered separately.",
      ),
      t(
        "Complete with the exact source word: a defensible decision needs a feasible ___.",
        "plan",
        "Plan is the source noun: the reason must connect to something workable.",
      ),
    ],
    write: [
      "sentence",
      "The combined pilot fits the budget and addresses unmet access needs.",
    ],
    sound: [
      "Given these limits, we should review the decision after the pilot.",
      [
        "ˈɡɪvən",
        "ðiz",
        "ˈlɪmɪts",
        "wi",
        "ʃʊd",
        "rɪˈvju",
        "ðə",
        "dɪˈsɪʒən",
        "ˈæftər",
        "ðə",
        "ˈpaɪlət",
      ],
      [
        "Ngắt sau limits; nhấn review để giữ quyết định có thể kiểm lại, không phải phán quyết vĩnh viễn.",
        "Pause after limits and stress review to make the decision revisable rather than permanent.",
        "limits后停顿，重读review，表示可复核而非永久决定。",
      ],
    ],
    speak: [
      [
        "Bảo vệ thử nghiệm kết hợp, công nhận hội thoại và nêu cơ chế sửa quyết định.",
        "Defend the combined pilot, acknowledge conversation and explain how the decision can be corrected.",
        "论证组合试点，认可会话价值并说明更正决定的渠道。",
      ],
      "I recommend the printed packs and morning group for this one-week pilot. Together they use the full one hundred and sixty dollars and three volunteer hours, so the plan fits both constraints. More importantly, they address barriers reported by members who cannot use existing provision: unreliable home connections and work during evening hours. The additional conversation session is popular and valuable, but its applicants already have a usable weekday option. We should not claim that the two selected groups represent twenty different people, because requests may overlap. After the week, we should check actual access, review the decision and allow corrections or separate consideration of urgent needs that the original categories missed.",
    ],
    extraWriting: {
      prompt: [
        "Viết khuyến nghị 140–220 từ, nêu tiêu chí, ràng buộc, ý kiến đối lập và cách xem lại.",
        "Write a 140–220-word recommendation with criteria, constraints, a concession and a review route.",
        "写140至220词建议，包含标准、约束、让步与复核渠道。",
      ],
      model:
        "I support combining the printed packs with the morning study group for the one-week pilot. The two proposals cost eighty dollars each and require one and two volunteer hours respectively, so their combined cost and time fit the club's limits exactly. The main reason is the access criterion agreed before the decision. Pack applicants report unreliable home connections, while morning applicants work during current evening provision. The additional conversation session has more expressions of interest and should remain a future option. However, its applicants can already use a regular weekday session, so popularity alone does not override the stated priority. We should not add twelve and eight and report twenty unique beneficiaries because the request groups may overlap. The committee should explain these reasons, check who actually gains access and review the result after the week. Members need a route to correct misunderstood circumstances, and urgent needs outside the two categories should receive separate consideration rather than automatic rejection.",
      limits: [140, 220],
      rubric,
    },
    review: [
      "Che bài, bảo vệ lựa chọn mà vẫn nói rõ giá trị phương án chưa được chọn và cách sửa khi sai.",
      "Hide the text and defend the choice while preserving the unselected option's value and a correction route.",
      "遮住文章，论证选择同时保留未选方案价值与纠错途径。",
    ],
  },
];

export const b2ExpansionLessons = drafts.map((draft, index) =>
  buildEnglishCandidate("en-b2", "B2", index + 13, draft),
);
