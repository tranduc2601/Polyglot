import { choice as c, typing as t } from "../en-a1.js";
import {
  buildChineseCandidate,
  chinesePoint as p,
  type ChineseCandidate,
} from "./chinese-candidate.js";

const drafts: ChineseCandidate[] = [
  {
    title: [
      "Đọc phạm vi thỏa thuận công việc hư cấu",
      "Reading the scope of a fictional work agreement",
      "读清虚构岗位约定的适用范围",
    ],
    text: "以下是一份虚构校园项目的岗位约定节选。图书角聘请学生助理整理书目、说明借阅流程，固定值班时间为周二、周四和周五晚六点到八点，每周共六小时。约定写明，周末活动协助不包含在固定安排中，如需参加，应至少提前两天提出，并经双方另行确认。助理须在交班前记录未处理完的问题；涉及读者个人资料的内容只能在指定系统里查看，不得自行复制到私人设备。小陈读到协助活动四个字，就认为周末只要有活动都必须到场，还打算把读者名单传到自己的手机，方便回家整理。\n\n安请他把相关句子连起来读，而不是只抽出一个短语。固定六小时的时段已经列出，周末另有提出与确认条件；协助活动不能脱离这个条件理解。资料限制也没有因为方便而自动失效。小陈又问，整理书目前的准备时间算不算在六小时里。节选没有说明，安没有替项目负责人回答，而是把问题记为待确认，建议在开始工作前问清，并把补充约定记录下来。两人最后做了一张表，分成已明确的任务、需要双方再同意的事项和文本未覆盖的问题。安认为，准确解释岗位约定，既不是把每一句话都扩大成无限义务，也不是把没写清的部分都理解为没有责任；要保留原文的条件、限制和需要进一步说明的空白。",
    vi: "Đây là trích đoạn thỏa thuận vị trí trong dự án trường hư cấu. Góc sách thuê sinh viên trợ lý xếp danh mục, giải thích thủ tục mượn; trực cố định thứ ba, năm, sáu từ sáu đến tám tối, tổng sáu giờ mỗi tuần. Hỗ trợ hoạt động cuối tuần không nằm trong lịch cố định: nếu cần, phải đề nghị trước ít nhất hai ngày và được cả hai bên xác nhận riêng. Trước giao ca, trợ lý ghi việc chưa xử lý; dữ liệu cá nhân người đọc chỉ xem trong hệ thống chỉ định, không tự chép ra thiết bị riêng. Trần chỉ thấy cụm hỗ trợ hoạt động liền nghĩ cuối tuần có gì cũng phải đến, còn định chuyển danh sách về điện thoại để ở nhà sắp cho tiện.\n\nAn nhờ đọc liền các câu liên quan thay vì tách cụm. Sáu giờ cố định đã có ngày giờ, cuối tuần còn điều kiện đề nghị và xác nhận; không được hiểu cụm hỗ trợ rời điều kiện ấy. Giới hạn dữ liệu cũng không tự mất hiệu lực vì sự tiện lợi. Trần hỏi thời gian chuẩn bị trước xếp mục có tính trong sáu giờ không. Đoạn chưa nêu, An ghi cần hỏi người phụ trách trước bắt đầu rồi lưu thỏa thuận bổ sung, không tự trả lời thay. Hai bạn làm bảng ba nhóm: việc đã rõ, việc cần hai bên đồng ý thêm, câu văn chưa bao quát. Đọc đúng không phải kéo mọi câu thành nghĩa vụ vô hạn, cũng không coi chỗ chưa rõ là không trách nhiệm; cần giữ điều kiện, giới hạn và câu hỏi cần làm rõ.",
    en: "This excerpt comes from a fictional campus project's work agreement. A book corner engages student assistants to organize the catalogue and explain borrowing procedures. Fixed shifts are Tuesday, Thursday and Friday from six to eight in the evening, six hours weekly. Weekend event help is outside the fixed arrangement: it must be requested at least two days ahead and separately confirmed by both parties. Assistants record unresolved issues before handing over. Readers' personal information may be viewed only in the designated system and must not be copied to private devices. Chen isolates the phrase 'help with activities' and assumes attendance is compulsory whenever a weekend event occurs, while planning to transfer reader lists to a personal phone for convenient work at home.\n\nAn asks for the connected sentences to be read rather than an isolated phrase. The six fixed hours have explicit times; weekend work retains its request and acceptance conditions. Convenience does not remove the data restriction either. Chen asks whether preparation before cataloguing counts within the six hours. The excerpt does not say. An marks it for clarification with the coordinator before work begins and recommends recording the supplemental agreement, rather than answering on the coordinator's behalf. They make a table of explicit duties, matters requiring further mutual agreement and questions outside the excerpt. Accurate interpretation neither expands every sentence into unlimited obligations nor treats every omission as absence of responsibility. It preserves the written conditions, limits and unresolved questions.",
    objectives: [
      [
        "Tách nhiệm vụ cố định, điều kiện thỏa thuận thêm và phần chưa nêu.",
        "Separate fixed duties, conditional extra arrangements and omissions.",
        "区分固定职责、另行确认条件与未说明事项。",
      ],
      [
        "Giữ giới hạn dữ liệu và đặt câu hỏi cụ thể trước nhận việc.",
        "Preserve the stated data limit and formulate a specific clarification before starting.",
        "保留资料限制，并在开始前提出具体澄清问题。",
      ],
    ],
    points: [
      p(
        [
          "Đọc điều kiện cùng phạm vi",
          "Read conditions with their scope",
          "条件与范围连起来读",
        ],
        [
          "不包含在固定安排中 không có nghĩa vĩnh viễn khỏi tham gia, cũng không phải bắt buộc mọi tuần. 另行确认 giữ yêu cầu đồng ý thêm; 至少提前两天 là thời gian báo, không số ngày làm.",
          "Outside the fixed arrangement means neither permanent exclusion nor compulsory every-week attendance. 另行确认 preserves separate agreement; 至少提前两天 describes notice, not days worked.",
          "不包含在固定安排中既不是永不参加，也不是每周强制参加。另行确认保留另行同意，至少提前两天是提出时间，不是工作天数。",
        ],
        [
          [
            "周末协助需双方另行确认。",
            "zhōu mò xié zhù xū shuāng fāng lìng xíng què rèn",
            "hỗ trợ cuối tuần cần hai bên xác nhận riêng",
            "Weekend assistance needs separate mutual confirmation",
          ],
          [
            "应至少提前两天提出。",
            "yīng zhì shǎo tí qián liǎng tiān tí chū",
            "cần đề nghị trước ít nhất hai ngày",
            "The request should be made at least two days ahead",
          ],
        ],
      ),
      p(
        [
          "Chưa nêu phải hỏi",
          "An omission needs a question",
          "未写明就提出问题",
        ],
        [
          "Đoạn thiếu cách tính giờ chuẩn bị nên chưa thể trả lời có/không. Ngược lại, câu 不得自行复制 đã rõ, không lấy sự thuận tiện để thay đổi nó.",
          "Preparation-time accounting is omitted, so neither answer is established. The no-copying clause is explicit and cannot be replaced by an appeal to convenience.",
          "准备时间怎样计算未写，不能直接答算或不算。不得自行复制则已明确，不能以方便取代该限制。",
        ],
        [
          [
            "准备时间是否计入，还需要问清。",
            "zhǔn bèi shí jiān shì fǒu jì rù hái xū yào wèn qīng",
            "giờ chuẩn bị có tính không vẫn cần hỏi rõ",
            "Whether preparation counts still needs clarification",
          ],
          [
            "方便不意味着限制自动失效。",
            "fāng biàn bù yì wèi zhe xiàn zhì zì dòng shī xiào",
            "tiện lợi không nghĩa giới hạn tự mất hiệu lực",
            "Convenience does not mean the restriction expires automatically",
          ],
        ],
      ),
    ],
    vocabulary: [
      [
        "岗位",
        "gǎng wèi",
        "vị trí công việc",
        "position",
        "承担具体工作的职位",
      ],
      ["约定", "yuē dìng", "thỏa thuận", "agreement", "双方明确商定的内容"],
      ["助理", "zhù lǐ", "trợ lý", "assistant", "帮助处理指定事务的人"],
      ["书目", "shū mù", "danh mục sách", "catalogue", "列明书籍信息的目录"],
      ["借阅", "jiè yuè", "mượn đọc", "borrow to read", "借出书刊供阅读"],
      ["值班", "zhí bān", "trực ca", "be on duty", "在指定时段负责工作"],
      ["固定", "gù dìng", "cố định", "fixed", "事先明确而不随意变动"],
      ["另行", "lìng xíng", "riêng, bằng bước khác", "separately", "另外进行"],
      [
        "交班",
        "jiāo bān",
        "giao ca",
        "hand over a shift",
        "把值班工作交给下一人",
      ],
      ["指定", "zhǐ dìng", "chỉ định", "designated", "明确选定"],
      ["复制", "fù zhì", "sao chép", "copy", "另做一份相同内容"],
      ["设备", "shè bèi", "thiết bị", "device", "用于工作的工具机器"],
      ["节选", "jié xuǎn", "trích đoạn", "excerpt", "从整体内容中选出一部分"],
      ["补充", "bǔ chōng", "bổ sung", "supplement", "增加未充分说明的部分"],
      ["义务", "yì wù", "nghĩa vụ", "obligation", "应当承担的事项"],
      ["空白", "kòng bái", "phần chưa được nêu", "gap", "尚未写明的内容"],
    ],
    questions: [
      c(
        "固定值班每周共多少小时？",
        ["六小时", "每天六小时", "周末二十四小时", "没有任何固定时段"],
        0,
        "三晚每晚两小时，共六小时。",
      ),
      c(
        "周末协助需要什么？",
        [
          "提前至少两天提出且双方另确认",
          "有活动就无条件到场",
          "只凭四字短语自动决定",
          "不用任何提出或确认",
        ],
        0,
        "保留提前提出和双方确认两个条件。",
      ),
      {
        ...c(
          "听课文，个人资料可以怎样处理？",
          [
            "只在指定系统查看",
            "任意传到私人手机",
            "为了方便随意复制",
            "交给无关朋友整理",
          ],
          0,
          "约定明确限制查看场所与复制。",
        ),
        skill: "listening",
      },
      c(
        "哪项在节选中没有说明？",
        [
          "准备时间是否计入六小时",
          "固定值班是哪几晚",
          "周末须另确认",
          "交班前记录未处理问题",
        ],
        0,
        "不能替负责人补出计时规则。",
      ),
      c(
        "安建议如何解决未写部分？",
        [
          "开始前问清并记录补充约定",
          "一律视为没有责任",
          "一律视为无限责任",
          "只听自己的方便需要",
        ],
        0,
        "问清并留记录，比无依据扩大或缩小更准确。",
      ),
      c(
        "哪种解释误读了原文？",
        [
          "只凭协助活动就认为周末全部必到",
          "固定六小时有列时段",
          "资料复制有明确限制",
          "准备时间需继续澄清",
        ],
        0,
        "不能将短语从另确认条件中抽离。",
      ),
      t(
        "补全表示单独办理、而非固定安排的词：另___。只写汉字。",
        "行",
        "原文该词连接的是双方单独确认的过程。",
      ),
    ],
    sound: [
      "周末协助不包含在固定安排中，需双方另行确认。",
      "zhōu mò xié zhù bù bāo hán zài gù dìng ān pái zhōng xū shuāng fāng lìng xíng què rèn",
      [
        "Ngắt phạm vi và điều kiện, nhấn 不包含、另行确认. 行 trong 另行 đọc xíng, không háng.",
        "Separate scope from condition and stress 不包含 and 另行确认. 行 in 另行 is xíng rather than háng.",
        "范围与条件之间停顿，突出不包含、另行确认；另行的行读xíng，不读háng，意群完整。",
      ],
    ],
    extraSound: [
      "准备时间是否计入，还需要进一步说明。",
      "zhǔn bèi shí jiān shì fǒu jì rù hái xū yào jìn yī bù shuō míng",
      [
        "Giữ câu hỏi 是否计入 và phần chưa chốt 还需要. 一步 khi nối thường yí bù, chú giải vẫn yī.",
        "Keep 是否计入 as the question and 还需要 as unresolved. In connected 一步, 一 normally becomes yí; annotations retain yī.",
        "读清是否计入的疑问与还需要的未定状态；一步连读一常变yí，注音保留yī，按意群停顿。",
      ],
    ],
    write: [
      "sentence",
      ["周末协助需双方另行确认。", "准备时间是否计入还要问清。"],
    ],
    extraWriting: [
      [
        "Viết đoạn chia việc đã rõ, việc cần thỏa thuận và câu hỏi còn thiếu.",
        "Write a paragraph separating explicit duties, additional agreement and unresolved questions.",
        "写段落区分明确职责、另行同意事项和待问问题。",
      ],
      "节选把固定职责列为整理书目、说明借阅流程，周二、周四、周五每晚两小时，共六小时。周末协助不在固定安排内，需要至少提前两天提出并由双方另确认，不能仅凭协助活动就认定每次必到。交班记录和资料限制已明确，方便不使复制限制失效。准备时间是否计入则未写，应在开始前向负责人问清并记录补充约定。解释时既不扩大成无限义务，也不把空白自动当成没有责任。",
    ],
    speak: [
      [
        "Giải thích cho Trần ba nhóm nội dung cùng giới hạn dữ liệu.",
        "Explain the three categories and data restriction to Chen.",
        "向小陈说明三类内容及资料限制。",
      ],
      "我会分三类解释。固定任务是整理书目和说明流程，每周三晚共六小时。周末协助另有提前提出与双方确认条件，不是有活动就自动到场。交班要记录未处理问题，个人资料不能复制到私人设备，这些限制已写明。准备时间是否计入没有写，要开始前问负责人并留下补充记录，不能自己选一个方便的答案。这样才保留原文范围和空白，并把待问事项单独列出。",
    ],
    review: [
      "Nhớ một nghĩa vụ rõ, một điều kiện thêm và một câu chưa thể trả lời.",
      "Recall one explicit duty, one additional condition and one unanswered question.",
      "回想一项明确职责、一个额外条件和一个尚未能答的问题。",
    ],
  },
  {
    title: [
      "So bản tin với báo cáo phía sau",
      "Comparing a news summary with its report",
      "把新闻摘要与原报告对照阅读",
    ],
    primarySkill: "listening",
    text: "以下新闻与报告都是虚构阅读材料。校园新闻标题写道，新路线让全市骑车通勤时间减半。正文引用了一份学生小组的试骑记录，说新路线更顺畅，值得所有通勤者改用。安没有只看标题，就打开了记录附件。报告实际跟踪十名自愿参加者，让他们在两个工作日的相近早高峰时段骑同一路线，前一次全程平均二十分钟，后一次平均十六分钟。其中经过改造的一个路段由平均八分钟降到四分钟，其余路程合计仍为十二分钟。两次都是晴天，没有记录雨天表现，也没有同时观察其他路线。\n\n安发现，减半说的是其中一个路段，不是全程；十个人的这次记录也不能直接代表全市所有骑车人。她还注意到，新闻把报告中的观察到时间下降写成新路线已经证明造成下降，可是附件没有排除交通流量等其他变化。报告作者在末尾只建议继续观察更多日期、不同天气和不同出发地，并没有建议所有人马上改线。小林问，既然标题不准确，是不是报告完全没有价值。安回答，不必这样反过来判断。记录仍提供十名试骑者在特定条件下的具体变化，只是不能超过它的范围使用。她把摘要改成，小组试骑记录显示部分路段用时下降，全程平均也缩短，但样本和观察日期有限，尚不能推广到全市或确定全部原因。她在笔记里同时保留标题出处和附件位置，让别人能够核对摘要究竟依据哪一层材料。",
    vi: "Bản tin và báo cáo sau đều là học liệu hư cấu. Tiêu đề tin trường nói tuyến mới giảm một nửa giờ đi xe đạp làm việc toàn thành phố; nội dung dẫn ghi chép nhóm sinh viên, bảo tuyến trôi hơn, đáng để mọi người đổi. An không dừng ở tiêu đề, mở tệp báo cáo. Thực tế chỉ theo mười người tự nguyện, hai ngày làm việc vào giờ cao điểm sáng gần nhau, cùng một tuyến: trung bình toàn hành trình lần trước hai mươi phút, sau mười sáu. Một đoạn được cải tạo giảm tám xuống bốn phút, phần còn lại vẫn tổng mười hai. Cả hai ngày nắng; không có mưa và không theo tuyến khác đồng thời.\n\nAn nhận ra giảm nửa chỉ một đoạn, không toàn chuyến; ghi chép mười người cũng không đại diện ngay mọi người đi xe thành phố. Tin còn đổi quan sát giờ giảm thành đã chứng minh tuyến mới gây giảm, trong khi tệp không loại trừ biến động lưu lượng hay tác động khác. Cuối báo cáo chỉ đề nghị theo thêm ngày, thời tiết và nơi xuất phát, không bảo ai cũng đổi ngay. Lâm hỏi vậy báo cáo có hoàn toàn vô giá trị không. An nói không cần đảo ngược: vẫn có thay đổi cụ thể của mười người trong điều kiện nhất định, chỉ đừng dùng vượt phạm vi. Bạn sửa tóm tắt: vài đoạn ngắn giờ hơn, toàn chuyến trung bình cũng giảm, nhưng mẫu/ngày hạn chế, chưa phổ quát toàn thành hay xác định mọi nguyên nhân. Trong vở An giữ nơi lấy tiêu đề và vị trí tệp để người khác đối chiếu bản tóm tắt dựa tầng nguồn nào.",
    en: "The following news item and report are fictional reading materials. A campus headline claims that a new route halves cycling commute times across the city. Citing a student group's trial, the article describes a smoother route and recommends it to all commuters. An opens the attached record rather than relying on the headline. The report follows ten volunteers on the same route during similar morning peak periods on two working days. The whole-trip average changes from twenty minutes to sixteen. One modified section falls from eight minutes to four, while the rest remains twelve. Both days are dry, with no wet-weather observations or simultaneous comparison route.\n\nAn sees that 'halved' concerns a section, not the whole trip, and ten riders cannot directly represent every city cyclist. The article also turns an observed time reduction into proof that the new route caused it, although traffic volume and other changes were not excluded. The report's closing recommendation is further observation across dates, weather and starting points, not universal immediate rerouting. Lin asks whether the inaccurate headline makes the report worthless. An rejects that reversal: the specific observations still have value within their conditions. The revised summary states that section times and the full-trip average declined in the trial, but limited people and dates prevent city-wide generalization or complete attribution. An retains both the headline's source and the attachment location so others can check which layer supports the summary.",
    objectives: [
      [
        "Đối chiếu con số, đối tượng và phạm vi giữa tin với báo cáo.",
        "Compare quantities, participants and scope between a news item and its report.",
        "对照新闻与报告中的数量、对象和适用范围。",
      ],
      [
        "Giữ quan sát có ích mà không phóng thành quan hệ nguyên nhân đã chứng minh.",
        "Retain useful observations without inflating them into proven causation.",
        "保留有用观察，不扩大成已证明的因果关系。",
      ],
    ],
    points: [
      p(
        [
          "Một đoạn và cả chuyến",
          "A section versus the whole trip",
          "路段与全程",
        ],
        [
          "八到四 là giảm nửa một đoạn. 全程二十到十六 giảm bốn phút, không giảm nửa. Phạm vi đo và nhóm mười người phải theo con số vào tóm tắt.",
          "Eight to four halves one section. Twenty to sixteen saves four minutes over the whole trip, not half. Keep the measurement scope and ten-person group with the figures.",
          "八到四是一个路段减半，二十到十六是全程少四分钟，不是减半。数字进入摘要时，测量范围和十人群体也要保留。",
        ],
        [
          [
            "减半的是路段，不是全程。",
            "jiǎn bàn de shì lù duàn bù shì quán chéng",
            "giảm nửa là đoạn, không toàn chuyến",
            "The section, not the whole trip, was halved",
          ],
          [
            "全程平均由二十分钟降到十六分钟。",
            "quán chéng píng jūn yóu èr shí fēn zhōng jiàng dào shí liù fēn zhōng",
            "trung bình cả chuyến từ hai mươi xuống mười sáu phút",
            "The whole-trip average fell from twenty minutes to sixteen",
          ],
        ],
      ),
      p(
        [
          "Quan sát và khuyến nghị của nguồn",
          "Keep observations and source recommendations distinct",
          "观察与来源建议分开",
        ],
        [
          "观察到 không phải 已证明造成. Báo cáo chỉ khuyên quan sát thêm; tin khuyên mọi người đổi tuyến là bước khác, cần căn cứ riêng.",
          "观察到 is not 已证明造成. The report recommends more observation; the article's universal rerouting advice is a different claim requiring its own support.",
          "观察到不等于已证明造成。报告建议补观察，新闻却让所有人改线，这是另一主张，需要另外依据。",
        ],
        [
          [
            "流量变化等因素还没有排除。",
            "liú liàng biàn huà děng yīn sù hái méi yǒu pái chú",
            "biến động lưu lượng và yếu tố khác chưa được loại trừ",
            "Traffic changes and other factors have not been ruled out",
          ],
          [
            "有限不等于完全没有价值。",
            "yǒu xiàn bù děng yú wán quán méi yǒu jià zhí",
            "có giới hạn không nghĩa hoàn toàn vô giá trị",
            "Limited does not mean entirely without value",
          ],
        ],
      ),
    ],
    vocabulary: [
      [
        "通勤",
        "tōng qín",
        "đi lại nơi làm hoặc học thường kỳ",
        "commute",
        "日常往返住处与工作学习地点",
      ],
      ["减半", "jiǎn bàn", "giảm một nửa", "halve", "减少到原来的一半"],
      ["顺畅", "shùn chàng", "thông suốt", "smooth", "进行时少有阻碍"],
      ["跟踪", "gēn zōng", "theo dõi", "track", "连续记录同一对象的变化"],
      ["高峰", "gāo fēng", "cao điểm", "peak period", "人数或流量较多的时段"],
      [
        "全程",
        "quán chéng",
        "toàn hành trình",
        "whole journey",
        "从起点到终点全部路程",
      ],
      ["路段", "lù duàn", "đoạn đường", "route section", "整条道路的一部分"],
      ["改造", "gǎi zào", "cải tạo", "modify", "改变原有结构或安排"],
      ["平均", "píng jūn", "trung bình", "average", "总量按对象数分配得到的值"],
      ["其余", "qí yú", "phần còn lại", "the remainder", "已提部分之外的内容"],
      [
        "排除",
        "pái chú",
        "loại trừ",
        "rule out",
        "证明某因素不构成解释或将其去掉",
      ],
      ["流量", "liú liàng", "lưu lượng", "traffic flow", "一定时段通过的数量"],
      [
        "推广",
        "tuī guǎng",
        "mở rộng áp dụng",
        "generalize",
        "把结论扩到更广范围",
      ],
      ["依据", "yī jù", "căn cứ", "basis", "支持判断的信息"],
      [
        "出处",
        "chū chù",
        "nơi xuất xứ thông tin",
        "source location",
        "内容从哪里取得",
      ],
      ["核对", "hé duì", "đối chiếu", "cross-check", "对照信息检查准确性"],
    ],
    questions: [
      c(
        "原报告跟踪了多少人？",
        [
          "十名自愿参加者",
          "全市所有骑车人",
          "一千名随机市民",
          "没有任何实际记录者",
        ],
        0,
        "群体范围仅十名自愿者。",
      ),
      c(
        "全程平均时间怎样变化？",
        ["二十到十六分钟", "二十到十分钟", "八到四就是全程", "十二到二十分钟"],
        0,
        "别把路段数值写成全程。",
      ),
      {
        ...c(
          "听课文，改造路段平均用时怎样变？",
          [
            "八到四分钟",
            "二十到十六分钟",
            "十二到十二就是该段",
            "十六到三十二分钟",
          ],
          0,
          "减半针对改造部分，其余仍十二分钟。",
        ),
        skill: "listening",
      },
      c(
        "哪种条件没有被观察？",
        ["雨天表现", "两个晴天", "相近早高峰", "同一路线的试骑"],
        0,
        "没有雨天和其他路线同时观察。",
      ),
      c(
        "报告末尾实际建议什么？",
        [
          "继续观察不同日期天气出发地",
          "所有人立刻改线",
          "宣布全市时间已减半",
          "永久停止任何记录",
        ],
        0,
        "文章和附件的建议不同，要回到原报告。",
      ),
      c(
        "哪句摘要最准确？",
        [
          "特定试骑中用时下降但范围及归因有限",
          "全市已证明所有通勤减半",
          "标题错所以任何观察无价值",
          "其他流量因素已全部排除",
        ],
        0,
        "保留观察同时限制推广与原因判断。",
      ),
      t(
        "补全表示整条道路中某一部分的词：路___。只写汉字。",
        "段",
        "本次减半发生于该部分，不能换成全程。",
      ),
    ],
    sound: [
      "一个路段用时减半，不等于全程减半。",
      "yī gè lù duàn yòng shí jiǎn bàn bù děng yú quán chéng jiǎn bàn",
      [
        "Đối chiếu 路段 và 全程, ngắt trước 不等于. Trong 一个, 一 khi nối thường đọc yí; chú giải giữ thanh gốc để nhận chữ.",
        "Contrast 路段 with 全程 and pause before 不等于. In 一个, connected 一 normally becomes yí; annotations retain citation tones for matching characters.",
        "对比路段与全程，不等于前停顿；一个连读一常读yí，注音保留本调以便认字，不把局部当整体。",
      ],
    ],
    extraSound: [
      "样本只有十人，且是在两个晴天观察。",
      "yàng běn zhǐ yǒu shí rén qiě shì zài liǎng gè qíng tiān guān chá",
      [
        "Nhấn 十人 và 两个晴天, 晴 qíng dùng q bật hơi. 观察 hai âm tiết rõ, giữ điều kiện đi cùng số liệu.",
        "Stress 十人 and 两个晴天. 晴 qíng has aspirated q; pronounce both syllables of 观察 and retain the conditions with the figures.",
        "突出十人、两个晴天；晴qíng的q送气，观察两音节完整，把人数和天气条件一起说清。",
      ],
    ],
    write: [
      "sentence",
      ["减半的是路段，不是全程。", "这次观察还不能代表全市。"],
    ],
    extraWriting: [
      [
        "Sửa bản tin bằng số toàn chuyến, số từng đoạn và giới hạn nguồn.",
        "Correct the article using whole-trip and section figures with source limits.",
        "用全程与路段数据及来源限制修正新闻摘要。",
      ],
      "附件跟踪十名自愿者在两个晴天的试骑，全程平均由二十降到十六分钟，其中改造路段八降到四，其余仍十二。因此减半只适用于一个路段，不能写成全市通勤减半。观察也没有排除流量变化，不能确定全部减少都由新路线造成。报告建议增加日期、天气和出发地观察，不是所有人立即改线。摘要应保留这些具体变化及限制，并标明附件出处，不因标题过宽而抹掉记录价值。",
    ],
    speak: [
      [
        "Đối chiếu tiêu đề với báo cáo và trình bày bản tóm tắt đã sửa.",
        "Compare the headline and report and present the corrected summary.",
        "比较标题与报告，并给出修正摘要。",
      ],
      "标题把局部写成全市通勤减半，但报告只有十人在两个晴天的记录。改造路段八到四分钟确实减半，全程却是二十到十六。其他流量变化还没排除，所以观察不能直接证明全部原因。报告只建议补更多日期、天气和出发地，不是所有人马上改线。我会保留有限而具体的变化，注明样本和条件，让读者找到附件核对，而不从夸大标题反过来说报告完全无用。",
    ],
    review: [
      "Nhớ hai cặp số và một khuyến nghị thực sự có trong báo cáo.",
      "Recall both pairs of figures and the recommendation actually made in the report.",
      "回想两组数值和原报告真正提出的建议。",
    ],
  },
  {
    title: [
      "Nhận ra thái độ qua chi tiết người kể chọn",
      "Inferring narrator stance from selected details",
      "从叙述者选择的细节辨认态度",
    ],
    text: "下面是一段虚构散文及读者讨论。片段写道：我照例从旧街口拐进去，才发现卖豆浆的小窗变成了一整面玻璃。新招牌亮得很整齐，像一排相同的答案。店员笑着问要不要试新品，我说先看看，手却下意识摸了摸口袋里那张旧纸票。过去老板总会多问一句，今天还带一份吗。现在菜单上选择更多，我站了很久，想说的话又咽了回去。走到后街，我看见原来的老板正在收摊，他说搬过来后租金低些，下午还可以早回家。我这才把一直皱着的眉头松开，买了两杯豆浆，顺手把新店送的优惠卡也收好。\n\n安读完就说，作者一定反对所有新店，也一定在这座城市住过。小林请她把判断放回具体措辞。相同的答案、站了很久和咽回去，确实让开头带有陌生与失落感；可是结尾听到老店主的新安排后松眉，还保留优惠卡，说明态度并非始终只有拒绝。两人进一步区分，文本中的我属于叙述者，不能直接证明真实作者的居住经历。安把笔记改成，叙述者起初怀念熟悉的人情，对整齐的新空间有所疏离，但在了解旧店主的处境后，情绪出现缓和，也留下尝试新店的可能。她不再把某个带有情绪的比喻当成所有改变都不好这一普遍观点，而是说明态度怎样随着被选择的细节逐步展开。",
    vi: "Sau đây là đoạn tản văn hư cấu và thảo luận. Người kể quen rẽ phố cũ, thấy cửa sổ bán sữa đậu thành cả mảng kính. Biển mới sáng đều như một hàng đáp án giống nhau. Nhân viên cười mời món mới, người kể nói xem trước, tay vô thức chạm vé giấy cũ trong túi. Chủ xưa luôn hỏi hôm nay vẫn mang thêm một phần chứ. Menu mới nhiều lựa chọn hơn, người kể đứng lâu, nuốt điều muốn nói. Ra phố sau thấy chủ cũ dọn hàng, nghe ông nói chuyển đến đây tiền thuê thấp hơn, chiều về sớm được. Lúc ấy người kể giãn mày, mua hai cốc và cất cả thẻ ưu đãi cửa hàng mới.\n\nAn đọc xong kết luận tác giả chắc phản đối mọi cửa hàng mới và từng sống ở thành phố này. Lâm nhờ quay về lời văn: hình ảnh đáp án giống nhau, đứng lâu và nuốt lời đúng là tạo cảm giác xa lạ, hụt hẫng đầu đoạn. Nhưng cuối nghe hoàn cảnh chủ cũ, giãn mày và giữ thẻ cho thấy không chỉ từ chối suốt. Họ tách cái tôi người kể khỏi tác giả thật; không thể từ đó chứng minh lịch sử cư trú. An sửa ghi chú: đầu nhớ tình người quen, hơi xa cách không gian mới đồng đều; biết chủ cũ có hoàn cảnh tốt hơn thì dịu, còn khả năng thử nơi mới. Bạn không lấy một ẩn dụ cảm xúc làm quan điểm mọi thay đổi đều xấu, mà tả thái độ triển khai dần qua các chi tiết được chọn.",
    en: "The following fictional prose excerpt is followed by a reader discussion. The narrator takes the familiar turn into the old street and finds the small soy-milk window replaced by a wall of glass. The bright, orderly new sign resembles a row of identical answers. A smiling assistant offers a new product; the narrator says they will look first, while unconsciously touching an old paper ticket. The former owner used to ask whether an extra portion was wanted. The new menu has more choices, but the narrator stands for a long time and swallows the intended words. On the back street, the old owner is closing up and explains that the new location costs less and allows an earlier return home. The narrator's brow relaxes; two drinks are bought, and the new shop's discount card is kept too.\n\nAn concludes that the author opposes all new shops and must have lived in this city. Lin returns to the wording. Identical answers, prolonged hesitation and swallowed words do suggest early estrangement and loss. Yet the relaxed expression after hearing the owner's circumstances and the retained card soften that response. They distinguish the narrated 'I' from the real author's biography. An revises the note: initial nostalgia and distance give way to greater openness. One emotional metaphor does not establish that all change is bad; the selected details develop a changing stance.",
    objectives: [
      [
        "Dẫn lựa chọn chi tiết, ẩn dụ và thay đổi để xác định giọng kể.",
        "Use selected details, metaphor and change to identify narrative stance.",
        "用细节取舍、比喻和变化辨认叙述态度。",
      ],
      [
        "Tách người kể với tác giả thật, giữ suy luận trong văn bản.",
        "Separate narrator and real author while keeping inference within the text.",
        "区分叙述者与真实作者，把推断限定在文本内。",
      ],
    ],
    points: [
      p(
        [
          "Chi tiết tạo giọng kể",
          "Details create a narrative tone",
          "细节形成叙述语气",
        ],
        [
          "相同的答案 là so sánh có thái độ, không chỉ đo độ sáng biển. 站久 và 咽回 đi cùng ký ức câu hỏi chủ cũ, giúp nêu cảm giác xa lạ mà không cần gắn chẩn đoán tâm lý.",
          "Identical answers is an evaluative comparison, not just brightness measurement. Hesitation, swallowed words and the remembered greeting support estrangement without a psychological diagnosis.",
          "相同的答案是带态度的比喻，不只是描述亮度。站久、咽回与旧问候共同支持疏离感，不必加入心理诊断。",
        ],
        [
          [
            "相同的答案让开头带有疏离感。",
            "xiāng tóng de dá àn ràng kāi tóu dài yǒu shū lí gǎn",
            "hình ảnh đáp án giống nhau tạo sự xa cách đầu đoạn",
            "The identical-answer image gives the opening distance",
          ],
          [
            "他把想说的话咽了回去。",
            "tā bǎ xiǎng shuō de huà yàn le huí qù",
            "người ấy nuốt điều định nói",
            "The intended words were swallowed",
          ],
        ],
      ),
      p(
        [
          "Theo diễn tiến, không đóng nhãn",
          "Follow development, not a fixed label",
          "看展开而不固定贴标签",
        ],
        [
          "松眉 và giữ thẻ là bằng chứng cần tính, không xóa ký ức ban đầu. 我 trong hư cấu là vai kể, không đủ làm hồ sơ cư trú tác giả.",
          "The relaxed brow and kept card matter without erasing the initial memory. The fictional 'I' is a narrative role, not evidence of the author's residence history.",
          "松眉、留卡必须纳入判断，也不抹去最初记忆。虚构的我是叙述角色，不足证明作者居住经历。",
        ],
        [
          [
            "结尾的细节使态度缓和。",
            "jié wěi de xì jié shǐ tài dù huǎn hé",
            "chi tiết cuối làm thái độ dịu lại",
            "The ending details soften the stance",
          ],
          [
            "叙述者的经历不等于作者的经历。",
            "xù shù zhě de jīng lì bù děng yú zuò zhě de jīng lì",
            "trải nghiệm người kể không đồng nghĩa trải nghiệm tác giả",
            "A narrator's experience is not necessarily the author's",
          ],
        ],
      ),
    ],
    vocabulary: [
      ["散文", "sǎn wén", "tản văn", "prose", "以叙述描写表达感受的文体"],
      ["照例", "zhào lì", "như lệ thường", "as usual", "按照过去习惯"],
      ["招牌", "zhāo pái", "biển hiệu", "shop sign", "表示店铺名称的牌子"],
      [
        "下意识",
        "xià yì shí",
        "vô thức",
        "unconsciously",
        "未特别思考就作出动作",
      ],
      ["咽", "yàn", "nuốt, nén lời", "swallow", "把话收回而不说出"],
      ["收摊", "shōu tān", "dọn hàng", "close a stall", "结束营业并收拾物品"],
      ["租金", "zū jīn", "tiền thuê", "rent payment", "租用场地所付费用"],
      [
        "眉头",
        "méi tóu",
        "đầu mày, nét mày",
        "brow",
        "常以皱或松表现神情的眉部",
      ],
      [
        "优惠卡",
        "yōu huì kǎ",
        "thẻ ưu đãi",
        "discount card",
        "用于获得价格优惠的卡",
      ],
      ["措辞", "cuò cí", "cách dùng lời", "wording", "表达时选用的词句"],
      ["叙述者", "xù shù zhě", "người kể", "narrator", "文本中讲述故事的声音"],
      ["疏离", "shū lí", "xa cách", "estrangement", "感到距离而不熟悉亲近"],
      ["怀念", "huái niàn", "hoài niệm", "nostalgia", "想念过去熟悉的人事"],
      ["缓和", "huǎn hé", "dịu lại", "soften", "由紧张或强烈转为较平和"],
      [
        "比喻",
        "bǐ yù",
        "ẩn dụ, ví von",
        "metaphorical comparison",
        "用另一形象帮助表达特点",
      ],
      [
        "取舍",
        "qǔ shě",
        "lựa chọn giữ bỏ",
        "selection",
        "决定写入与略去哪些内容",
      ],
    ],
    questions: [
      c(
        "开头哪个比喻带有评价意味？",
        [
          "招牌像一排相同的答案",
          "买了两杯豆浆",
          "店员问要不要新品",
          "后街有原来老板",
        ],
        0,
        "相同答案不仅是客观亮度记录，带整齐却疏离的感受。",
      ),
      c(
        "什么使叙述者后来松眉？",
        [
          "了解旧老板新安排的好处",
          "证实所有新店倒闭",
          "知道自己从未去过旧街",
          "决定丢掉全部卡片",
        ],
        0,
        "租金低和早回家使情绪缓和。",
      ),
      {
        ...c(
          "听课文，结尾叙述者怎样处理新店优惠卡？",
          ["也收好了", "撕掉并保证不再尝试", "交给城市档案馆", "说从未拿到卡"],
          0,
          "留卡保留开放可能，反驳始终纯拒绝。",
        ),
        skill: "listening",
      },
      c(
        "站很久、咽回话语与旧问候一起支持什么？",
        [
          "起初有陌生和失落感",
          "所有改变都被证明有害",
          "作者真实年龄已知",
          "叙述者从来不思念旧店",
        ],
        0,
        "推断应停留文本中的情绪，不扩大普遍命题。",
      ),
      c(
        "为什么不能证明作者住过此城？",
        [
          "虚构的我属于叙述者角色",
          "所有散文绝不含真实经验",
          "文中没有任何地点词",
          "读者已经核查作者档案",
        ],
        0,
        "未核实的作者经历不能从角色直接推出，也非反面绝对断言。",
      ),
      c(
        "哪种态度概括最完整？",
        [
          "怀念与疏离开始，后来有所缓和",
          "一直绝对拒绝所有新店",
          "只赞美新店从不怀念",
          "没有任何态度变化",
        ],
        0,
        "须综合开头与结尾细节。",
      ),
      t(
        "补全形容情绪比先前不那么紧张的词：缓___。只写汉字。",
        "和",
        "结尾的表情与留卡支持这种变化。",
      ),
    ],
    sound: [
      "开头带有疏离感，结尾的态度有所缓和。",
      "kāi tóu dài yǒu shū lí gǎn jié wěi de tài dù yǒu suǒ huǎn hé",
      [
        "Đối chiếu 开头 và 结尾, nhấn 有所 để giới hạn mức thay đổi. 和 trong 缓和 đọc hé.",
        "Contrast 开头 and 结尾 and emphasize 有所 to limit the degree of change. 和 in 缓和 is hé.",
        "开头与结尾对比读，突出有所，保留变化程度；缓和的和读hé，两意群之间自然停顿。",
      ],
    ],
    extraSound: [
      "叙述者的经历不能直接证明作者的经历。",
      "xù shù zhě de jīng lì bù néng zhí jiē zhèng míng zuò zhě de jīng lì",
      [
        "Phân biệt 叙述者 với 作者, ngắt trước 不能. 直接 zhíjiē giữ zh và j riêng, đọc rõ giới hạn chứng cứ.",
        "Distinguish narrator from author and pause before 不能. Keep zh and j distinct in 直接 zhíjiē and preserve the evidential limit.",
        "分清叙述者与作者，不能前停顿；直接zhíjiē的zh、j位置不同，读清证据限制。",
      ],
    ],
    write: ["sentence", ["结尾的细节使态度缓和。", "叙述者不等于真实作者。"]],
    extraWriting: [
      [
        "Phân tích diễn tiến thái độ bằng ba chi tiết, không gán tiểu sử tác giả.",
        "Analyze the changing stance through three details without inventing author biography.",
        "用三个细节分析态度展开，不补作者生平。",
      ],
      "开头把整齐招牌比作相同答案，又写叙述者摸旧票、想起老板问候，形成怀念与疏离感。站久而咽回话语，进一步表现犹豫。但后街老板说明租金低、能早回家后，叙述者松眉，还留着新店优惠卡，态度有所缓和。因此不能概括为反对所有新店，也不能把文本中的我直接当作真实作者的居住记录。分析要跟随被选择的细节，不只抽一个比喻下永久判断。",
    ],
    speak: [
      [
        "Giải thích thay đổi giọng kể và sửa hai suy đoán quá mức của An.",
        "Explain the changing tone and correct An's two overextended inferences.",
        "解释语气变化，并纠正安的两项过度推断。",
      ],
      "我会先看细节怎样展开。相同答案的比喻、旧票和过去的问候，使开头有怀念与陌生感；站很久、咽回话语也支持犹豫。但听说老板新处境后松眉，并收好新店卡，说明态度有所缓和，不是永久拒绝所有改变。还有，文本中的我是叙述者，不足以证明真实作者住过此城。应同时保留前后证据和角色限制，而不是选一个带情绪的短语就扩大判断，再说明哪些尚未写出。",
    ],
    review: [
      "Nhớ hai chi tiết đầu, một chi tiết cuối và lý do không suy tiểu sử.",
      "Recall two opening details, an ending detail and the limit on biographical inference.",
      "回想开头两处、结尾一处细节及不能推断生平的理由。",
    ],
  },
  {
    title: [
      "Chuyển đề cương buổi nói thành ghi chú có cấu trúc",
      "Turning a lecture outline into structured notes",
      "把讲座提纲整理成分层学习笔记",
    ],
    text: "下面是一场虚构校园设计讲座的提纲说明。老师先提出目标：让第一次来学校的人能找到目的地，而不是单纯把指示牌做得更漂亮。第一部分是了解对象，区分新生、访客和常驻人员的信息需要；老师举例，熟悉校园的人知道图书馆在哪，不代表访客也知道。第二部分是走一遍真实路线，记录在哪些转角看不到提示、哪些名称与地图不一致。老师提醒，先记录问题，不要一开始就决定所有牌子都换成红色。第三部分才是制作小样，请不同使用者试走，并观察是否走错路、是否需要停下来问人。字体大小只是可能调整的因素之一，不是唯一解释。\n\n安听课时把目标、例子和步骤混在同一行，回看笔记就以为学校已经测试过三个群体，而且红色牌子被证明最好。小林请她按提纲关系重新整理：总目标下面列了解对象、路线观察、小样测试三个环节；每个环节再记待收集的信息和老师用来解释的例子。三个群体是需要考虑的对象，不是已完成测试的样本；红色牌子是老师提醒不要过早决定的方案，不是推荐结论。安在笔记末尾另列行动，准备选一条从校门到图书馆的路线作一周小试，并记下还要与管理人员确认的位置安排。她发现，结构化笔记不只是缩短文字，更要保留层次、顺序和信息的身份，否则记得很多关键词，也可能记反讲座真正的意思。",
    vi: "Đây là giải thích đề cương buổi nói thiết kế trường hư cấu. Mục tiêu là người tới lần đầu tìm được nơi cần, không chỉ làm biển đẹp. Phần một xác định đối tượng, tách nhu cầu tân sinh viên, khách và người thường ở trường. Ví dụ người quen biết thư viện không có nghĩa khách biết. Phần hai đi tuyến thật, ghi góc thiếu chỉ dẫn, tên lệch bản đồ; ghi vấn đề trước, không vừa bắt đầu đã quyết toàn bộ biển đỏ. Phần ba mới làm mẫu nhỏ, cho người dùng khác nhau thử đường, quan sát đi sai hoặc dừng hỏi. Cỡ chữ chỉ một yếu tố có thể chỉnh, không phải lời giải duy nhất.\n\nAn ghi mục tiêu, ví dụ, bước chung một dòng; đọc lại tưởng trường đã thử ba nhóm, màu đỏ đã chứng minh tốt nhất. Lâm nhờ sắp theo quan hệ đề cương: dưới mục tiêu là hiểu người dùng, quan sát tuyến, thử mẫu; dưới mỗi khâu ghi dữ liệu còn thu và ví dụ giải thích. Ba nhóm là đối tượng cần tính, chưa phải mẫu đã kiểm. Biển đỏ là phương án cô cảnh báo đừng chốt sớm, không kết luận khuyên. Cuối vở An ghi hành động riêng: chọn đường cổng tới thư viện thử một tuần, ghi vị trí còn phải hỏi người quản lý. Bạn thấy ghi có cấu trúc không chỉ rút chữ mà giữ tầng, trình tự và vai trò thông tin; thuộc nhiều từ khóa vẫn có thể đảo nghĩa buổi nói. Tách ví dụ với kết quả giúp người đọc sau biết bước nào chỉ đang được dự kiến, thay vì tưởng đã có bằng chứng thực hiện.",
    en: "This explains the outline of a fictional campus-design lecture. The teacher's goal is helping first-time visitors reach destinations, not merely making signs prettier. Part one identifies users, separating new students, visitors and regular campus users. An example notes that regular users' knowledge of the library does not establish visitors' knowledge. Part two follows an actual route, recording corners without visible directions and names inconsistent with the map. Problems should be recorded before deciding to make every sign red. Only part three produces prototypes for different users to test, observing wrong turns and stops to ask for help. Font size is one possible factor, not the sole explanation.\n\nAn mixes aims, examples and steps on one line, later believing three groups have already been tested and red signs proved best. Lin reorganizes the notes: under the overall aim sit user needs, route observation and prototype testing; each has information to collect and explanatory examples. The three groups are audiences to consider, not an already tested sample. Red signs are a warning against premature choice, not a recommendation. An separately records a proposed one-week pilot from the gate to the library and locations still needing agreement with campus managers. Structured notes preserve hierarchy, order and information status rather than merely shorten the text. Many remembered keywords can still reverse the lecture's meaning if these relationships disappear.",
    objectives: [
      [
        "Chuyển mục tiêu, bước và ví dụ vào đúng tầng ghi chú.",
        "Place aims, steps and examples at the correct note hierarchy.",
        "把目标、步骤和例子放入正确笔记层级。",
      ],
      [
        "Tách kế hoạch thử, cảnh báo và kết quả thực đã có.",
        "Distinguish a proposed test, a warning and an actual result.",
        "区分拟做测试、提醒与已取得结果。",
      ],
    ],
    points: [
      p(
        [
          "Quan hệ thay vì danh sách từ",
          "Relations rather than a word list",
          "关系比关键词清单更重要",
        ],
        [
          "总目标 quyết định ba khâu, ví dụ chỉ giải thích một khâu. Ghi rõ 身份 để không biến nhóm đối tượng thành mẫu đã kiểm hoặc cảnh báo thành khuyến nghị.",
          "The overall aim organizes three stages; an example explains a stage. Mark information roles so an audience does not become a tested sample and a warning does not become a recommendation.",
          "总目标统领三环节，例子只解释环节。标明信息身份，才不把对象变样本、提醒变推荐。",
        ],
        [
          [
            "目标下面列步骤，步骤下面记例子。",
            "mù biāo xià miàn liè bù zhòu bù zhòu xià miàn jì lì zi",
            "dưới mục tiêu ghi bước, dưới bước ghi ví dụ",
            "List steps under aims and examples under steps",
          ],
          [
            "提到群体不等于已经测试。",
            "tí dào qún tǐ bù děng yú yǐ jīng cè shì",
            "nêu nhóm không đồng nghĩa đã kiểm thử",
            "Mentioning a group does not mean it was tested",
          ],
        ],
      ),
      p(
        ["Thứ tự có ý nghĩa", "The order has a purpose", "顺序本身有意义"],
        [
          "Tìm hiểu và quan sát trước rồi mới thiết kế, thử. Phần sau của An là đề xuất hành động, chưa kết quả. Cần hỏi vị trí trước thử không được đổi thành tự ý gắn biển.",
          "Understand and observe before designing and testing. An's final section is proposed action, not a result. Locations needing agreement are not permission to install signs independently.",
          "先了解观察，再设计测试。安末尾是行动建议，不是结果；需确认位置不等于可擅自安装指示牌。",
        ],
        [
          [
            "先记录问题，再制作小样。",
            "xiān jì lù wèn tí zài zhì zuò xiǎo yàng",
            "ghi vấn đề trước rồi làm mẫu",
            "Record problems before making a prototype",
          ],
          [
            "行动建议要与讲座结果分开。",
            "xíng dòng jiàn yì yào yǔ jiǎng zuò jié guǒ fēn kāi",
            "đề xuất hành động cần tách kết quả buổi nói",
            "Separate action proposals from lecture findings",
          ],
        ],
      ),
    ],
    vocabulary: [
      ["提纲", "tí gāng", "đề cương", "outline", "按层次列出的主要内容"],
      [
        "指示牌",
        "zhǐ shì pái",
        "biển chỉ dẫn",
        "direction sign",
        "提供方向或位置的信息牌",
      ],
      ["目的地", "mù dì dì", "đích đến", "destination", "想要到达的地点"],
      [
        "常驻",
        "cháng zhù",
        "thường trú",
        "regularly based",
        "长期在某处活动或居住",
      ],
      ["转角", "zhuǎn jiǎo", "góc rẽ", "corner", "路线改变方向的位置"],
      ["小样", "xiǎo yàng", "mẫu thử nhỏ", "prototype", "供初步测试的样品"],
      ["字体", "zì tǐ", "kiểu chữ", "typeface", "文字的形体样式"],
      ["因素", "yīn sù", "yếu tố", "factor", "可能影响情况的方面"],
      ["层次", "céng cì", "tầng bậc", "hierarchy", "内容上下所属的级别"],
      ["环节", "huán jié", "khâu", "stage", "整个过程的组成部分"],
      [
        "样本",
        "yàng běn",
        "mẫu được quan sát",
        "sample",
        "实际接受观察的一部分对象",
      ],
      ["过早", "guò zǎo", "quá sớm", "prematurely", "在条件充分前就进行"],
      [
        "结构化",
        "jié gòu huà",
        "có cấu trúc",
        "structured",
        "按明确关系组织内容",
      ],
      [
        "身份",
        "shēn fèn",
        "vai trò, tính chất",
        "role or status",
        "信息在当前语境中的性质",
      ],
      ["关键词", "guān jiàn cí", "từ khóa", "keyword", "概括主题的重要词"],
      [
        "拟做",
        "nǐ zuò",
        "dự định làm",
        "proposed action",
        "计划去做但尚未完成",
      ],
    ],
    questions: [
      c(
        "讲座总目标是什么？",
        [
          "让初次来者找到目的地",
          "所有牌子单纯更漂亮",
          "立即宣布红色最好",
          "只满足常驻人员",
        ],
        0,
        "美观不是唯一目标，首要是可找到目的地。",
      ),
      c(
        "第二部分是什么？",
        [
          "走路线并记录提示问题",
          "直接更换所有红牌",
          "宣布测试已经成功",
          "不看实际场景",
        ],
        0,
        "对象了解之后是观察，再作小样。",
      ),
      {
        ...c(
          "听课文，三个群体在提纲中是什么身份？",
          [
            "应考虑的使用对象",
            "已经完成测试的样本",
            "全部都试过红牌的人",
            "已经证明无差异的群体",
          ],
          0,
          "提及对象不能变成已测样本。",
        ),
        skill: "listening",
      },
      c(
        "红色牌子例子的作用是什么？",
        [
          "提醒别过早决定方案",
          "证明红色对所有人最佳",
          "已经批准安装",
          "讲座唯一正式结论",
        ],
        0,
        "这是反过早选择的提醒，不能记成推荐。",
      ),
      c(
        "小样测试观察什么？",
        [
          "走错与停下问人的情况",
          "只数图标颜色",
          "真实作者居住历史",
          "读者私人设备密码",
        ],
        0,
        "测试关注实际寻路表现，不只外观。",
      ),
      c(
        "安最后的一周小试属于什么？",
        [
          "拟进行的行动建议",
          "讲座已完成的结果",
          "已经获得全部位置许可",
          "所有学校都必须照做的规定",
        ],
        0,
        "方案和位置确认仍待实施，须保留信息身份。",
      ),
      t(
        "补全按层次列出要点的文本名称：提___。只写汉字。",
        "纲",
        "记笔记需要保留它的上下关系，而不只抄关键词。",
      ),
    ],
    sound: [
      "提纲中的例子不是已经实施的结果。",
      "tí gāng zhōng de lì zi bù shì yǐ jīng shí shī de jié guǒ",
      [
        "Nhấn 例子 và 结果, đọc đủ 实施 shíshī hai thanh khác nhau. 不是 khi nối thường bú shì, chú giải giữ bù.",
        "Contrast 例子 and 结果. Keep both syllables and tones in 实施 shíshī. Connected 不是 normally uses bú; annotations retain bù.",
        "对比例子、结果，实施shíshī两音节声调分清；不是连读不常变bú，注音保留bù，读清信息身份。",
      ],
    ],
    extraSound: [
      "先了解对象，再观察路线，最后制作小样。",
      "xiān liǎo jiě duì xiàng zài guān chá lù xiàn zuì hòu zhì zuò xiǎo yàng",
      [
        "Chia ba nhóm theo 先、再、最后. 了解 đọc liǎojiě, 了 không đọc le ở đây; giữ trình tự trước khi nói nhanh.",
        "Use 先, 再 and 最后 for three groups. 了解 is liǎojiě, not neutral le; preserve the sequence before increasing speed.",
        "按先、再、最后分三组；了解读liǎojiě，了不用轻声le，先说清步骤再提高语速。",
      ],
    ],
    write: [
      "sentence",
      ["先记录问题，再制作小样。", "例子不是已经实施的结果。"],
    ],
    extraWriting: [
      [
        "Viết ghi chú ba tầng và tách đề xuất thử một tuần.",
        "Write three-level notes and separate the proposed one-week pilot.",
        "整理三层笔记，并分开一周试用建议。",
      ],
      "总目标是帮助初来者找到目的地。第一步了解新生、访客和常驻者需要，熟悉者知道图书馆只是解释例子；第二步走路线，记录缺提示和名称不一致；第三步制作小样，观察错路和问人。红牌是不要过早决定的提醒，不是有效结论，三群体也不是已测样本。安可另列一周路线试用计划，并向管理者确认位置。笔记须保留这些层次、顺序和身份，不能把关键词混成已发生事实。",
    ],
    speak: [
      [
        "Tóm tắt theo mục tiêu, ba khâu và hai cách ghi sai cần tránh.",
        "Summarize the aim, three stages and two note-taking errors to avoid.",
        "按目标、三环节和两项易错理解概括。",
      ],
      "讲座先确定目标，是让第一次来的人能找到地方。下面分了解对象、观察路线和小样测试，每个环节再记信息与例子。三个群体只是待考虑对象，不是已测样本；红牌是提醒不要过早选定，不是已经证明最好。安拟做的一周试用要另列并确认位置，不能写成讲座结果。结构化笔记保留上下关系和先后，才不会记得很多词却理解相反，并保留待问的问题。",
    ],
    review: [
      "Lập lại ba tầng, đánh dấu một ví dụ và một hành động chưa làm.",
      "Rebuild the hierarchy and mark an example and a not-yet-completed action.",
      "重建层级，标出一个例子和一项尚未做的行动。",
    ],
  },
  {
    title: [
      "Đánh giá công nghệ ngôn ngữ theo giới hạn đã nêu",
      "Evaluating language technology within stated limits",
      "依据已说明的限制评估语言技术",
    ],
    primarySkill: "listening",
    text: "以下是一段虚构学习工具评议。某工具能把录音转写成文字，推广短文却说，只要转写全对，就证明每个字的发音都完美。安查看功能说明，发现工具只承诺提供转写，不提供逐音节的声调检测，也没有列出发音评分的验证资料。课堂里，老师用两段读音不同、意思相近的录音作例子，工具都输出了同样的预期句子。老师指出，读音中的部分差异可能没有出现在文字结果里，不能据此把正确转写等同于每个音都正确。另一方面，一位同学在有背景噪声时被漏掉一个词，换到安静环境重录后就识别出来；这也说明一次转写错误不必然证明学习者不会读那个词。\n\n小陈原来想按转写正确率给同伴排发音名次，听完后决定先停止这种比较。安建议，把转写用于查看自己说出了哪些内容，把需要改进的具体音节交给能够提供相关证据的反馈方式，并保留原录音供听辨。若要声称工具能可靠评分，还需要说明它测什么、在什么人群与录音条件下检验、与哪些参照比较，以及误差可能影响谁。现有说明并没有这些资料，不能用宣传里的完美替代验证。两人最后写成，工具可能帮助回顾表达内容，但本例没有证明它具备完整发音评估能力；使用时既不要把好看的文字当成满分保证，也不要把一次受噪声影响的错误当成对学习者能力的最终判断。",
    vi: "Đây là đánh giá công cụ học hư cấu. Công cụ chuyển âm thành chữ, nhưng bài quảng bá nói cứ chép đúng hết là chứng minh từng chữ phát âm hoàn hảo. An xem mô tả: chỉ cam kết bản chép, không kiểm thanh điệu từng âm tiết, không đưa dữ liệu xác thực điểm phát âm. Trong lớp cô dùng hai đoạn đọc khác, ý gần nhau; công cụ đều ra cùng câu dự kiến. Một phần khác biệt âm có thể không xuất hiện ở chữ, nên chép đúng không đồng nghĩa mọi âm đúng. Ngược lại, bạn bị bỏ sót từ khi có tiếng nền, sang chỗ yên đọc lại thì nhận được; một lỗi chép cũng chưa chắc bạn không biết đọc từ ấy.\n\nTrần từng định xếp hạng phát âm bạn bằng tỷ lệ chép đúng, giờ dừng cách so này. An gợi ý dùng bản chép xem mình đã nói nội dung gì, còn âm tiết cần cải thiện phải có phương thức phản hồi đưa chứng cứ liên quan, giữ ghi âm để nghe phân biệt. Muốn nói công cụ chấm đáng tin, cần nêu đo gì, kiểm trên nhóm nào/điều kiện nào, đối chiếu chuẩn nào, sai số ảnh hưởng ai. Mô tả hiện thiếu, không thể dùng chữ hoàn hảo trong quảng bá thay xác thực. Kết luận: công cụ có thể giúp xem lại nội dung biểu đạt, ví dụ chưa chứng minh đủ chấm phát âm. Không coi chữ đẹp là bảo đảm điểm tối đa, cũng không xem một lỗi do nhiễu là phán quyết cuối về khả năng người học. Cả hai chiều đánh giá đều phải giữ đúng loại bằng chứng và điều kiện thay vì gom thành một thước đo chung.",
    en: "This is a fictional learning-tool review. A tool transcribes recordings, while promotional copy claims that a completely correct transcript proves perfect pronunciation of every character. An reads the feature description: it promises transcription, not syllable-by-syllable tone detection, and supplies no pronunciation-score validation. In class, the teacher uses two recordings with different pronunciation and similar meaning. The tool produces the same expected sentence for both. Some sound differences may therefore be absent from the text output; correct transcription cannot be equated with every sound being correct. Conversely, background noise causes a word to be omitted for one learner, while a quiet rerecording is recognized. One transcription error does not necessarily mean the learner cannot pronounce that word.\n\nChen abandons plans to rank peers' pronunciation by transcription accuracy. An suggests using transcripts to review expressed content, seeking sound-specific feedback supported by relevant evidence and retaining recordings for listening. Reliable scoring claims need a defined measurement, tested populations and recording conditions, reference comparisons and an account of who may be affected by error. The existing description supplies none of this, so 'perfect' promotion cannot substitute for validation. They conclude that the tool may help review content but this example has not established comprehensive pronunciation assessment. Attractive text is not a full-mark guarantee, and a noise-affected error is not a final judgment on the learner's ability.",
    objectives: [
      [
        "Tách chuyển âm thành chữ với đánh giá âm và thanh điệu.",
        "Distinguish transcription from sound and tone assessment.",
        "区分语音转写与音节声调评估。",
      ],
      [
        "Dựa giới hạn chức năng để sửa cả kết luận tích cực lẫn tiêu cực quá mức.",
        "Use feature limits to repair both overpositive and overnegative judgments.",
        "依据功能限制修正正反两向的过度判断。",
      ],
    ],
    points: [
      p(
        [
          "Đo gì thì kết luận tới đó",
          "Match the conclusion to the measurement",
          "测什么就判断到哪里",
        ],
        [
          "转写 đánh nội dung chữ, còn chấm từng âm cần bằng chứng âm. Ví dụ này không mô tả cơ chế mọi sản phẩm, chỉ cho giới hạn của công cụ được nêu.",
          "Transcription concerns written content; individual sound scoring needs acoustic evidence. The example limits this described tool rather than defining every product's mechanism.",
          "转写针对文字内容，逐音评分要相应声音依据。本例限定所述工具，不概括所有产品的机制。",
        ],
        [
          [
            "转写正确，不等于声调都正确。",
            "zhuǎn xiě zhèng què bù děng yú shēng diào dōu zhèng què",
            "chép đúng không nghĩa thanh điệu đều đúng",
            "Correct transcription does not establish correct tones",
          ],
          [
            "说明没有提供逐音评分验证。",
            "shuō míng méi yǒu tí gōng zhú yīn píng fēn yàn zhèng",
            "mô tả chưa có xác thực chấm từng âm",
            "The description supplies no validation for individual-sound scoring",
          ],
        ],
      ),
      p(
        ["Sai số có điều kiện", "Errors have conditions", "误差与条件"],
        [
          "Nhiễu và lần ghi lại là chi tiết quan sát, không chứng minh mọi lỗi do nhiễu. Kiểm điều kiện giúp tránh xếp hạng thiếu cơ sở hay tự cho điểm hoàn hảo.",
          "Noise and rerecording are observed details, not proof that all errors arise from noise. Checking conditions guards against unsupported rankings and perfect-score claims.",
          "噪声与重录是本例观察，不证明所有错误都由噪声造成。检查条件，避免无依据排名或满分保证。",
        ],
        [
          [
            "一次漏词未必表示不会读。",
            "yī cì lòu cí wèi bì biǎo shì bù huì dú",
            "bỏ sót một lần chưa chắc không biết đọc",
            "One omitted word does not necessarily mean inability to read it",
          ],
          [
            "先保留原录音，再比较反馈依据。",
            "xiān bǎo liú yuán lù yīn zài bǐ jiào fǎn kuì yī jù",
            "giữ bản âm gốc rồi so căn cứ phản hồi",
            "Keep the original recording before comparing feedback evidence",
          ],
        ],
      ),
    ],
    vocabulary: [
      [
        "转写",
        "zhuǎn xiě",
        "chuyển âm thành chữ",
        "transcribe",
        "把听到的语音记为文字",
      ],
      ["推广", "tuī guǎng", "quảng bá", "promote", "向更多人介绍并推荐"],
      [
        "逐音节",
        "zhú yīn jié",
        "từng âm tiết",
        "syllable by syllable",
        "每个音节分别处理",
      ],
      [
        "声调",
        "shēng diào",
        "thanh điệu",
        "tone",
        "音节中有区别作用的音高变化",
      ],
      ["检测", "jiǎn cè", "phát hiện kiểm tra", "detect", "按方法检查相关特征"],
      ["验证", "yàn zhèng", "xác thực", "validate", "用相应资料检验主张"],
      ["预期", "yù qī", "dự kiến", "expected", "事先认为会出现的"],
      [
        "背景噪声",
        "bèi jǐng zào shēng",
        "tiếng nhiễu nền",
        "background noise",
        "目标语音以外的环境声音",
      ],
      ["漏掉", "lòu diào", "bỏ sót", "omit", "未记录本来存在的内容"],
      ["识别", "shí bié", "nhận dạng", "recognize", "判断输入内容属于什么"],
      [
        "正确率",
        "zhèng què lǜ",
        "tỷ lệ đúng",
        "accuracy rate",
        "正确部分占全部的比例",
      ],
      ["参照", "cān zhào", "mốc đối chiếu", "reference", "用来比较判断的标准"],
      ["误差", "wù chā", "sai số", "error", "观察或测量与参照之间的差异"],
      ["评估", "píng gū", "đánh giá", "assess", "依据资料作出评价"],
      ["满分", "mǎn fēn", "điểm tối đa", "full marks", "规定评分中的最高分"],
      ["判断", "pàn duàn", "phán đoán", "judgment", "根据依据作出的认识"],
    ],
    questions: [
      c(
        "工具说明明确承诺什么？",
        [
          "提供录音转写",
          "逐音声调完美验证",
          "任何人发音都满分",
          "可靠排名所有口音",
        ],
        0,
        "说明只有转写，推广夸大到完整发音。",
      ),
      c(
        "两种读音得到同样文字说明什么？",
        [
          "某些声音差异未必体现在文字中",
          "所有声调都已正确",
          "工具一定什么都没用",
          "老师必须取消语言课",
        ],
        0,
        "这只是本例界限，不作产品全盘结论。",
      ),
      {
        ...c(
          "听课文，漏词在什么改变后被识别？",
          [
            "换安静环境重录",
            "永久删除目标词",
            "只把电脑时钟调快",
            "给同伴直接满分",
          ],
          0,
          "条件变化与重录影响了本例识别。",
        ),
        skill: "listening",
      },
      c(
        "为什么暂停按转写率排发音名次？",
        [
          "该指标未验证完整发音能力",
          "所有人都不能学习",
          "根本没有任何录音",
          "一次转写就是正式考试",
        ],
        0,
        "测量类型和验证范围不支持该排名。",
      ),
      c(
        "可靠评分主张还需要什么？",
        [
          "测量定义人群条件与参照资料",
          "只出现完美两个字",
          "隐藏全部误差",
          "只看文字排版好看",
        ],
        0,
        "资料须与实际评分用途相关。",
      ),
      c(
        "哪项结论最符合评议？",
        [
          "可辅助回顾内容但发音评估未证实",
          "文字对就每个音完美",
          "一次漏词证明学习者不会读",
          "所有错误只能由噪声引起",
        ],
        0,
        "保留有限用途并限制正反过度判断。",
      ),
      t(
        "补全把语音记成文字的处理名称：转___。答案限一个汉字。",
        "写",
        "这种处理与完整发音评估并非同一概念。",
      ),
    ],
    sound: [
      "转写正确不等于每个声调都正确。",
      "zhuǎn xiě zhèng què bù děng yú měi gè shēng diào dōu zhèng què",
      [
        "Trong 转写 zhuǎnxiě, 转 đọc zhuǎn, không zhuàn. Nhấn 不等于, ngắt sau 正确 nếu cần để giữ hai loại đánh giá.",
        "转 in 转写 zhuǎnxiě is zhuǎn rather than zhuàn. Stress 不等于 and pause after 正确 if needed to separate the two assessments.",
        "转写的转读zhuǎn，不读zhuàn；突出不等于，必要时正确后停顿，分清两种评估。",
      ],
    ],
    extraSound: [
      "一次漏词未必表示不会读，还要检查录音条件。",
      "yī cì lòu cí wèi bì biǎo shì bù huì dú hái yào jiǎn chá lù yīn tiáo jiàn",
      [
        "Nhấn 未必 và 还要. 条件 tiáojiàn có 条 đọc tiáo; 一次 khi nối thường yí cì, chú giải giữ yī.",
        "Stress 未必 and 还要. 条件 is tiáojiàn; in connected 一次, 一 normally becomes yí, while annotations retain yī.",
        "突出未必、还要；条件tiáojiàn的条读tiáo，一次连读一常变yí，注音保留yī，限制意思完整。",
      ],
    ],
    write: [
      "sentence",
      ["转写正确不等于声调都正确。", "先检查录音条件，再判断。"],
    ],
    extraWriting: [
      [
        "Đánh giá lời quảng bá, nêu hai chiều sai và dữ liệu còn thiếu.",
        "Review the promotion, both directions of error and the missing validation.",
        "评议宣传，说明正反误判及缺少的验证资料。",
      ],
      "这个工具说明只提供转写，没有逐音节声调评分验证。两种读音得到相同文字，表明转写可能没有呈现部分声音差异，不能因全文正确就给发音满分。另一方面，噪声下漏词、安静重录识别出来，也不支持一次错误就判不会读。可以用文字回顾表达内容，但若要排名或完整评估，还需相关人群、录音条件、参照和误差资料。应保留录音并寻求具体反馈，不让推广用语替代证据。",
    ],
    speak: [
      [
        "Giải thích vì sao không dùng tỷ lệ chép chữ làm điểm phát âm đầy đủ.",
        "Explain why transcript accuracy is not a complete pronunciation score.",
        "解释为什么不能把转写正确率当作完整发音分。",
      ],
      "工具只承诺转写，没给逐音声调评分验证。不同读音可能得到同样文字，所以全文对不证明每个音完美；噪声造成一次漏词，也不能最终判学习者不会读。我会用转写看内容，保留原录音，针对具体音节寻找有依据的反馈。要可靠排名还需定义测量、检验人群和条件、比较参照并说明误差，而不是看宣传中的完美两个字。当前例子的功能限制要跟结论一起说明。",
    ],
    review: [
      "Nêu công dụng giới hạn, hai suy luận sai và một loại xác thực cần thêm.",
      "Name the limited use, two bad inferences and one additional validation requirement.",
      "说出有限用途、两种错误推断及一项所需验证。",
    ],
  },
  {
    title: [
      "Đề nghị chính thức kèm lý do và phương án khả thi",
      "A formal request with reasons and an alternative",
      "有理由和可行替代办法的正式请求",
    ],
    text: "下面是一封虚构活动申请邮件的准备过程。社团原定周五下午两点到四点布置图书展示，周日十点对外开放。运输方通知，书箱由原来周四送达改为周五晚上六点，原布置时段无法摆上实物。安负责联系场地老师，最初只写，时间不方便，请帮我们改一下。小林认为，这句话没交代原安排、变化原因和所需的新时段，也容易让对方不知道改动会影响谁。安在周三重新起草，主题写申请调整图书展示布置时间，正文先说明原预约与运输通知，再提出希望改到周六上午九点至十一点，仍使用两小时，周日开放时间不变。她查过公开日程，看起来该时段没有活动，但明确请老师核实是否可以使用，并没有把日程空白当成批准。\n\n邮件接着说明，小组愿自行搬运、恢复桌椅并承担原有清洁任务。如果周六不能安排，他们可以保留周五时段先搭书架，再申请周日开门前半小时补放书；这个补放办法同样需要老师确认。安请对方尽量在周四下午四点前答复，以便安排同学到场，同时附上运输改期消息和原预约资料。她删掉对方应该无条件答应的句子，改为如替代时段不合适，愿根据场地情况再协商。小林检查后认为，正式不等于堆很多客气话，而是让请求、理由、影响和可选择的办法清楚可查。发出申请也不等于已经改约成功，在收到答复之前，安仍把两种办法标成待确认，不向同学宣布周六一定能进场。",
    vi: "Đây là quá trình soạn email xin phép hoạt động hư cấu. Câu lạc bộ đã đặt thứ sáu hai đến bốn chiều bày sách, chủ nhật mười giờ mở. Nhà vận chuyển đổi giao thùng từ thứ năm sang sáu tối thứ sáu, nên khung bày cũ chưa có sách thật. An liên hệ cô quản lý, đầu chỉ ghi giờ bất tiện xin đổi giúp. Lâm nhắc thiếu lịch gốc, nguyên nhân, giờ xin mới, khiến bên nhận chưa biết ai bị ảnh hưởng. Thứ tư An soạn lại tiêu đề xin điều chỉnh giờ bày sách, thân nêu lịch và tin vận chuyển, đề nghị thứ bảy chín đến mười một sáng, vẫn hai giờ và chủ nhật mở như cũ. Lịch công khai dường trống nhưng An xin cô kiểm có dùng được không, không coi ô trống là đã được duyệt.\n\nThư nêu nhóm tự khuân, trả bàn ghế, giữ trách nhiệm dọn cũ. Nếu thứ bảy không xếp được, nhóm giữ thứ sáu dựng kệ trước rồi xin nửa giờ trước mở cửa chủ nhật bổ sung sách; phương án này cũng cần xác nhận. An nhờ phản hồi nếu có thể trước bốn chiều thứ năm để xếp người, đính tin đổi giao và đặt phòng gốc. Bạn bỏ lời đòi đồng ý vô điều kiện, thay bằng sẵn bàn tiếp theo tình hình phòng nếu giờ thay không hợp. Lâm thấy thư chính thức không phải nhiều lời khách sáo mà phải rõ yêu cầu, lý do, tác động và cách chọn kiểm được. Gửi đơn không đồng nghĩa đổi thành công; chưa có đáp thì An vẫn đánh dấu cả hai chờ xác nhận, không báo bạn chắc chắn thứ bảy vào được.",
    en: "This is the preparation of a fictional activity-request email. A club has booked Friday from two to four to arrange a book display that opens Sunday at ten. Delivery changes from Thursday to Friday at six, leaving no books during the original setup slot. An's first message merely says the time is inconvenient and asks for a change. Lin notes the missing original arrangement, reason and requested time. On Wednesday An redrafts with a specific subject, describes the booking and delivery notice, and requests Saturday from nine to eleven. It remains two hours and does not change Sunday's opening. The public calendar appears free, but An explicitly asks the teacher to verify access instead of treating a blank slot as permission.\n\nThe email retains moving, furniture restoration and cleaning responsibilities. If Saturday is unavailable, the group proposes keeping Friday for shelving and requesting half an hour before Sunday's opening to add books; this alternative also needs approval. A reply by four Thursday is requested where possible to organize participants, with the delivery notice and booking attached. An replaces unconditional demands with willingness to negotiate around venue constraints. Lin judges formality by a clear, checkable request, reasons, effects and options rather than elaborate politeness. Sending the request is not successful rescheduling. Both options remain pending, and An does not announce guaranteed Saturday access.",
    objectives: [
      [
        "Viết yêu cầu chính thức gồm lịch cũ, lý do, giờ mới và tác động.",
        "Write a formal request with the original arrangement, reason, replacement and effects.",
        "正式请求写清原安排、理由、新时段和影响。",
      ],
      [
        "Đề xuất thay thế có điều kiện, giữ trách nhiệm và trạng thái chưa duyệt.",
        "Offer a conditional alternative while preserving duties and pending approval.",
        "提出有条件替代办法，保留责任和待批状态。",
      ],
    ],
    points: [
      p(
        [
          "Cụ thể để người nhận quyết định",
          "Be specific enough for a decision",
          "具体到对方能决定",
        ],
        [
          "申请调整 cần nói điều gì thay, từ lúc nào sang lúc nào, vì sao. 请核实 giữ thẩm quyền bên nhận, không chỉ thêm từ lịch sự vào lời đòi bắt buộc.",
          "申请调整 specifies what changes, from when to when and why. 请核实 preserves the recipient's decision rather than decorating a demand with polite words.",
          "申请调整要说明改什么、从何时改到何时、原因何在。请核实保留对方决定权，不是把强制要求加客气词。",
        ],
        [
          [
            "申请把周五布置调整到周六上午。",
            "shēn qǐng bǎ zhōu wǔ bù zhì tiáo zhěng dào zhōu liù shàng wǔ",
            "xin chuyển bày thứ sáu sang sáng thứ bảy",
            "We request moving Friday setup to Saturday morning",
          ],
          [
            "请核实时段是否可以使用。",
            "qǐng hé shí shí duàn shì fǒu kě yǐ shǐ yòng",
            "xin kiểm khung giờ có dùng được không",
            "Please verify whether the slot is available for use",
          ],
        ],
      ),
      p(
        [
          "Phương án thay cũng cần đồng ý",
          "The alternative also needs agreement",
          "替代办法也要确认",
        ],
        [
          "Mẫu 如果不能…可以… đưa ra lựa chọn, không tự cho phép nửa giờ chủ nhật. Trách nhiệm dọn và hạn mở giữ nguyên giúp người nhận đánh giá tác động.",
          "如果不能…可以… offers an option without authorizing the extra Sunday access. Retained cleaning and opening commitments make the impact assessable.",
          "如果不能……可以……提出选择，不自行批准周日补放。保留清洁和开放时间，便于对方评估影响。",
        ],
        [
          [
            "如新时段不合适，愿再协商。",
            "rú xīn shí duàn bù hé shì yuàn zài xié shāng",
            "nếu khung mới không hợp, sẵn bàn lại",
            "If the new slot is unsuitable, we are willing to discuss alternatives",
          ],
          [
            "申请已发出，但调整仍待批准。",
            "shēn qǐng yǐ fā chū dàn tiáo zhěng réng dài pī zhǔn",
            "đơn đã gửi nhưng đổi vẫn chờ duyệt",
            "The request is sent, but the change still awaits approval",
          ],
        ],
      ),
    ],
    vocabulary: [
      [
        "申请",
        "shēn qǐng",
        "xin phép, nộp yêu cầu",
        "apply or request",
        "向有决定权的一方提出请求",
      ],
      ["预约", "yù yuē", "đặt trước", "booking", "事先约定使用时间"],
      ["布置", "bù zhì", "bố trí bày biện", "set up", "安排场地内的物品"],
      ["运输", "yùn shū", "vận chuyển", "transport", "把物品从一地送到另一地"],
      ["起草", "qǐ cǎo", "soạn nháp", "draft", "初步写成文件"],
      ["主题", "zhǔ tí", "chủ đề thư", "subject", "概括邮件主要目的的标题"],
      ["正文", "zhèng wén", "thân thư", "body text", "正式表达内容的主要部分"],
      ["核实", "hé shí", "kiểm chứng", "verify", "查明是否真实可行"],
      ["搬运", "bān yùn", "khuân chuyển", "move items", "把物品搬到另一处"],
      ["清洁", "qīng jié", "dọn sạch", "cleaning", "去除污物使场地整洁"],
      ["替代", "tì dài", "thay thế", "alternative", "代替原安排的办法"],
      [
        "协商",
        "xié shāng",
        "thương lượng",
        "negotiate",
        "双方讨论以寻找可行安排",
      ],
      [
        "客气话",
        "kè qi huà",
        "lời khách sáo",
        "polite formula",
        "表示礼貌的表达",
      ],
      ["批准", "pī zhǔn", "phê duyệt", "approve", "有权限者正式同意"],
      [
        "待确认",
        "dài què rèn",
        "chờ xác nhận",
        "pending confirmation",
        "尚未得到明确认可",
      ],
      ["影响", "yǐng xiǎng", "tác động", "impact", "对其他安排造成的作用"],
    ],
    questions: [
      c(
        "原布置时段是什么？",
        [
          "周五下午两点到四点",
          "周六九点到十一点已原定",
          "周日十点到十二点",
          "周四晚上六点",
        ],
        0,
        "要保留原预约，才看得清申请改什么。",
      ),
      c(
        "为什么提出调整？",
        [
          "书箱改为周五六点才到",
          "活动已取消",
          "所有老师都同意过了",
          "原场地根本没有预约",
        ],
        0,
        "实物在原时段后到达，理由有通知可核对。",
      ),
      {
        ...c(
          "听课文，希望改到哪个时段？",
          [
            "周六上午九点至十一点",
            "周日开放后两小时",
            "周一凌晨",
            "周五仍两点但保证书已到",
          ],
          0,
          "提出新两小时安排，开放不变。",
        ),
        skill: "listening",
      },
      c(
        "公开日程空白能证明什么？",
        [
          "不能单独证明使用已获批准",
          "一定可以自行进场",
          "所有清洁责任取消",
          "周日半小时也已同意",
        ],
        0,
        "仍需老师核实与批准。",
      ),
      c(
        "替代办法有什么条件？",
        [
          "保留周五搭架且补放须另确认",
          "不问就周日随时进",
          "把开放永久延后",
          "要求老师承担全部搬运",
        ],
        0,
        "后备方案也有批准前提，原职责保留。",
      ),
      c(
        "发申请之后应怎样转告同学？",
        [
          "仍待答复，不能宣布已改成",
          "周六一定获准",
          "所有责任都已转老师",
          "回复期限本身就是批准",
        ],
        0,
        "发出和批准是不同状态。",
      ),
      t(
        "补全有权限者正式同意请求的词：批___。只写汉字。",
        "准",
        "在得到这个结果前仍是待确认的安排。",
      ),
    ],
    sound: [
      "申请已发出，但调整仍待批准。",
      "shēn qǐng yǐ fā chū dàn tiáo zhěng réng dài pī zhǔn",
      [
        "Tách 已发出 với 仍待批准, nhấn 仍. 批准 pīzhǔn có p bật hơi, khác b; giữ n cuối 准.",
        "Contrast 已发出 with 仍待批准, stressing 仍. 批准 pīzhǔn has aspirated p, unlike b, and a final n in 准.",
        "已发出与仍待批准分组，突出仍；批准pīzhǔn的p送气，准保留n韵尾，读清状态不同。",
      ],
    ],
    extraSound: [
      "如替代时段不合适，我们愿意再协商。",
      "rú tì dài shí duàn bù hé shì wǒ men yuàn yì zài xié shāng",
      [
        "Ngắt điều kiện trước 我们, 协商 xiéshāng rõ x rồi sh. Giọng đề nghị bình tĩnh, không bỏ 如.",
        "Pause before 我们 to separate the condition. Keep x and sh distinct in 协商 xiéshāng and preserve 如 at a calm requesting pace.",
        "我们前停顿分开条件，协商xiéshāng分清x、sh，保留如，平稳表达愿意再讨论。",
      ],
    ],
    write: [
      "sentence",
      ["请核实时段是否可以使用。", "调整仍待批准，责任不变。"],
    ],
    extraWriting: [
      [
        "Viết thư đề nghị có lịch gốc, nguyên nhân, thay thế và trạng thái cần duyệt.",
        "Write the request with original timing, reason, alternative and approval status.",
        "写申请说明原时间、原因、替代及待批准状态。",
      ],
      "老师您好，我们原约周五两点至四点布置，但运输改为当晚六点到书，申请调整为周六九点到十一点，周日十点开放不变。公开日程似乎空闲，仍请核实是否能使用。我们负责搬运、恢复桌椅和清洁；如不能调整，愿保留周五搭架，再申请周日开放前半小时补书。两种方案都请确认，尽量周四四点前回复方便组织。附件有改期和预约记录，若时段不合适愿继续协商。",
    ],
    speak: [
      [
        "Tóm tắt yêu cầu chính thức và giải thích vì sao chưa thể báo đã đổi xong.",
        "Summarize the formal request and explain why rescheduling cannot yet be announced.",
        "概括正式申请，并解释为何不能宣布已改约成功。",
      ],
      "申请要先说明周五两点到四点的原预约，书箱改为六点到达，才提出周六九点到十一点的两小时替代。开放时间和搬运清洁责任不变。若周六不行，可提先搭架再补书，但补放也要批准。应附通知并请求适时回复，而不是说对方必须答应。公开日程空白或邮件已发出都不等于许可，收到确认前应告诉同学仍待处理。这样的请求让对方能核查影响，也知道哪些决定还没有作出。",
    ],
    review: [
      "Nhớ bốn phần thư và phân biệt một điều đã xảy ra với điều còn xin.",
      "Recall the request's components and distinguish what has happened from what is requested.",
      "回想申请组成，区分已发生事项与仍在请求的安排。",
    ],
  },
  {
    title: [
      "Phân biệt nhượng bộ lập luận và thừa nhận sự kiện",
      "Rhetorical concession versus factual agreement",
      "区分论证让步与事实承认",
    ],
    text: "下面是一次虚构校园博物馆推广讨论。小陈建议把经费用在短视频上，说播放量一定能带来更多参观者。小林回答，我理解大家希望让更多学生来，这个目标值得讨论；但目前没有说明播放量怎样统计，也没有参观人数与视频接触情况的对照，不能把传播数字直接当成到场效果。小陈在会议摘要里写，小林已经承认短视频带来了更多参观者，只是嫌数量还不够。安核对发言发现，理解目标是回应对方的动机，不是承认他提出的事实判断，原话也没有说数量不够。\n\n随后小林又说，即使观看人数增加，也不能只用播放量决定活动价值，还要看观众是否理解展览内容、是否愿意继续了解。小陈把即使后面的部分当成已经观察到的事实。安解释，这里是暂且接受一种设想来讨论后面的结论，不说明人数确实增加。她把摘要分成三栏：认可的目标、尚需证据的事实、即使前提成立仍需考虑的问题。小林并非反对所有视频，也没有证明视频一定无效；他建议不妨先小范围试做，明确统计口径，并在一周后同时查看传播与参观资料，再决定是否扩大。安认为，转述争论时，不能把礼貌让步剪成支持某项事实的引语，也不能因为说话人提出限制，就把他的态度改成全面反对。准确摘要要保留让步、条件和真正反驳的对象，才不会让一次讨论变成双方都没说过的立场。",
    vi: "Đây là thảo luận quảng bá bảo tàng trường hư cấu. Trần muốn dùng kinh phí làm video ngắn, nói lượt phát chắc mang nhiều người tham quan. Lâm đáp hiểu mọi người muốn sinh viên tới hơn, mục tiêu đáng bàn; nhưng chưa nói cách đếm lượt phát, chưa có đối chiếu số tới với tiếp xúc video, nên không lấy số lan truyền làm hiệu quả tới nơi. Trần ghi trong tóm tắt Lâm đã nhận video mang thêm khách, chỉ chê còn ít. An kiểm lời: hiểu mục tiêu là đáp động cơ, chưa nhận mệnh đề sự kiện, cũng chưa nói lượng thiếu.\n\nLâm nói tiếp ngay cả nếu người xem tăng vẫn không chỉ dùng lượt phát quyết giá trị hoạt động, còn xem hiểu triển lãm và muốn tìm tiếp. Trần đọc phần sau 即使 như quan sát có thật. An giải thích đây tạm nhận giả định để xét kết luận, không báo người xem thực tăng. Bạn chia ghi chú ba cột: mục tiêu tán thành, sự kiện còn cần bằng chứng, vấn đề vẫn cần xét dù tiền đề đúng. Lâm không chống mọi video, không chứng minh vô hiệu; gợi ý thử nhỏ, làm rõ cách thống kê, sau một tuần xem cả dữ liệu lan truyền và tham quan rồi quyết mở rộng. Khi kể lại tranh luận, không cắt nhượng bộ lịch sự thành trích dẫn ủng hộ sự kiện hay đổi giới hạn thành phản đối toàn diện. Tóm tắt đúng giữ nhượng bộ, điều kiện và đối tượng bị phản bác, tránh gán cho hai bên lập trường họ chưa nói. Tính chất câu hỏi và giả định cần đi cùng nội dung khi chuyển lời.",
    en: "This is a fictional campus-museum promotion discussion. Chen proposes spending funds on short videos, claiming view counts will certainly bring more visitors. Lin understands the goal of attracting students but notes that counting rules and comparisons linking video exposure with attendance are missing. Distribution figures cannot automatically establish visits. Chen's minutes claim Lin admits the videos have brought more visitors and merely finds the increase insufficient. An checks the wording: understanding a goal responds to motivation, not the truth of the factual claim, and no insufficient quantity was mentioned.\n\nLin adds that even if viewing increases, activity value should not be judged only by plays; understanding the exhibition and seeking more information matter too. Chen treats the clause after 即使 as an observed fact. An explains that it provisionally accepts a possibility to test a conclusion, without asserting that viewing increased. The summary is reorganized into the accepted goal, factual claims needing evidence and questions that remain even if the premise holds. Lin neither opposes all video nor proves it ineffective. A small trial, explicit counting rules and a one-week review of both reach and visits are proposed before expansion. Accurate reporting preserves concessions, conditions and the actual target of objection. Polite acknowledgment is not a factual endorsement, and a qualification is not wholesale opposition.",
    objectives: [
      [
        "Tách hiểu mục tiêu, thừa nhận sự kiện và giả định 即使.",
        "Separate understanding a goal, accepting a fact and the 即使 hypothetical.",
        "区分理解目标、承认事实和即使提出的假设。",
      ],
      [
        "Chuyển lời giữ điều kiện và đúng đối tượng phản biện.",
        "Report an argument while preserving conditions and the actual objection.",
        "转述时保留条件和真正反驳的对象。",
      ],
    ],
    points: [
      p(
        [
          "Công nhận động cơ chưa nhận sự kiện",
          "Acknowledging a goal is not accepting a fact",
          "认可动机不等于承认事实",
        ],
        [
          "我理解目标 thể hiện biết người khác muốn gì. Nó chưa xác thực video mang khách hay khẳng định số ít; cần tìm câu thực sự đưa ra mệnh đề đó.",
          "我理解目标 acknowledges what someone wants. It neither verifies increased visits nor says the number is small; find an actual statement supporting the reported claim.",
          "我理解目标回应别人想做什么，既未验证来客增加，也未说数量少。要找到真正表达该事实的句子。",
        ],
        [
          [
            "理解目标不等于承认事实判断。",
            "lǐ jiě mù biāo bù děng yú chéng rèn shì shí pàn duàn",
            "hiểu mục tiêu không đồng nghĩa nhận phán đoán sự kiện",
            "Understanding a goal does not endorse a factual claim",
          ],
          [
            "原话没有说参观增加不够多。",
            "yuán huà méi yǒu shuō cān guān zēng jiā bù gòu duō",
            "lời gốc không nói khách tăng chưa đủ nhiều",
            "The original statement did not say the rise in visits was insufficient",
          ],
        ],
      ),
      p(
        [
          "让步 có thể mang giả định",
          "A concession can be hypothetical",
          "让步可以是假设",
        ],
        [
          "即使…也… kiểm tra kết luận trong trường hợp tiền đề đúng, không báo tiền đề đã xảy ra. Giữ 也 và phần cần xét để tránh cắt trích dẫn sai.",
          "即使…也… tests a conclusion if a premise holds; it does not report that the premise occurred. Preserve 也 and the remaining concern rather than clipping the quote.",
          "即使……也……在前提成立时检验结论，不报告前提已发生。保留也及后面的关注点，避免剪断引语。",
        ],
        [
          [
            "即使人数增加，也不能只看播放量。",
            "jí shǐ rén shù zēng jiā yě bù néng zhǐ kàn bō fàng liàng",
            "dù số người tăng cũng không chỉ xét lượt phát",
            "Even if numbers rise, plays alone are insufficient",
          ],
          [
            "暂且设想不等于已经观察到。",
            "zàn qiě shè xiǎng bù děng yú yǐ jīng guān chá dào",
            "tạm giả sử không đồng nghĩa đã quan sát",
            "Provisionally imagining is not observing",
          ],
        ],
      ),
    ],
    vocabulary: [
      ["经费", "jīng fèi", "kinh phí", "funds", "为特定活动安排的费用"],
      [
        "播放量",
        "bō fàng liàng",
        "lượt phát",
        "play count",
        "按某种规则统计的播放次数",
      ],
      ["动机", "dòng jī", "động cơ", "motivation", "想采取行动的理由"],
      ["对照", "duì zhào", "đối chiếu", "comparison", "把相关资料放在一起查看"],
      ["传播", "chuán bō", "lan truyền", "distribution", "信息向更多人传递"],
      [
        "承认",
        "chéng rèn",
        "thừa nhận",
        "acknowledge as true",
        "接受某事实或判断",
      ],
      [
        "设想",
        "shè xiǎng",
        "giả định hình dung",
        "suppose",
        "先想象某种可能情况",
      ],
      ["前提", "qián tí", "tiền đề", "premise", "后续推理所依据的条件"],
      [
        "让步",
        "ràng bù",
        "nhượng bộ lập luận",
        "concession",
        "暂接受部分或假设以讨论后续",
      ],
      [
        "口径",
        "kǒu jìng",
        "quy tắc thống kê",
        "counting definition",
        "统计或表达所用的统一范围",
      ],
      [
        "转述",
        "zhuǎn shù",
        "chuyển lời",
        "report speech",
        "以自己的话传达别人内容",
      ],
      ["引语", "yǐn yǔ", "trích dẫn lời", "quotation", "引用别人的原有说法"],
      ["全面", "quán miàn", "toàn diện", "wholesale", "包括各方面而不留局部"],
      ["反驳", "fǎn bó", "phản bác", "rebut", "指出某判断不成立或不足"],
      ["立场", "lì chǎng", "lập trường", "position", "对争论问题采取的态度"],
      [
        "不妨",
        "bù fáng",
        "có thể thử, ngại gì",
        "might as well",
        "提出值得尝试的建议",
      ],
    ],
    questions: [
      c(
        "小林明确理解的是什么？",
        [
          "希望更多学生来这个目标",
          "视频已经导致来客增加",
          "增加数量太少这个结果",
          "所有播放量都等于到场",
        ],
        0,
        "目标认可不等于事实认可。",
      ),
      c(
        "即使观看人数增加表达什么？",
        [
          "暂设前提来讨论结论",
          "宣布人数已观察增加",
          "证明所有视频无效",
          "说不需要任何证据",
        ],
        0,
        "即使可提出让步假设，不能改成已发生。",
      ),
      {
        ...c(
          "听课文，建议多久后查看资料？",
          ["一周后", "一年后才考虑", "没有任何复看", "每一秒自动证明成功"],
          0,
          "小试一周后同时看传播与参观。",
        ),
        skill: "listening",
      },
      c(
        "小林认为活动价值还应看什么？",
        [
          "观众理解内容与继续了解意愿",
          "只看播放量越大越好",
          "只看标题字数",
          "不必看任何参观情况",
        ],
        0,
        "不能把一项传播指标当全部价值。",
      ),
      c(
        "哪项被错误添加到会议摘要？",
        [
          "小林嫌参观增加不够多",
          "小林希望核查统计口径",
          "需要相关对照资料",
          "可以小范围试做",
        ],
        0,
        "原话无此数量判断。",
      ),
      c(
        "最准确的立场是什么？",
        [
          "支持讨论目标但要求证据和多维评估",
          "反对所有视频",
          "已证实视频一定无效",
          "无条件承认来客增长",
        ],
        0,
        "保留认可、限制与实际建议。",
      ),
      t(
        "补全暂且接受某前提再限制推论的表达方式：让___。只写汉字。",
        "步",
        "它可能是假设，不自动说明事实已被承认。",
      ),
    ],
    sound: [
      "即使观看人数增加，也不能只看播放量。",
      "jí shǐ guān kàn rén shù zēng jiā yě bù néng zhǐ kàn bō fàng liàng",
      [
        "Nhấn 即使 và 也, giữ điều kiện. 观看 guānkàn có 看 kàn, phân biệt với kān khi dùng nghĩa khác.",
        "Stress 即使 and 也 to preserve the condition. 看 in 观看 guānkàn is kàn, distinct from kān in other uses.",
        "突出即使、也，保留条件身份；观看guānkàn的看读kàn，不用kān，前后按意群停顿。",
      ],
    ],
    extraSound: [
      "理解目标不等于承认事实判断。",
      "lǐ jiě mù biāo bù děng yú chéng rèn shì shí pàn duàn",
      [
        "Tách 理解目标 và 承认事实, nhấn 不等于. 事实 shìshí dùng cùng âm đầu nhưng hai thanh khác nhau.",
        "Separate 理解目标 from 承认事实, stressing 不等于. 事实 shìshí shares initials but uses different tones.",
        "理解目标与承认事实分组，突出不等于；事实shìshí声母相同而声调不同，四声与二声分清。",
      ],
    ],
    write: [
      "sentence",
      ["理解目标不等于承认事实。", "即使人数增加，也要看内容。"],
    ],
    extraWriting: [
      [
        "Sửa ghi chép ba cột, giữ mục tiêu, sự kiện chưa chắc và giả định.",
        "Correct the three-column notes, preserving goal, unproved claim and hypothetical.",
        "修正三栏摘要，保留目标、未证实事实和假设。",
      ],
      "小林理解吸引学生的目标，但未承认视频已增加参观，更没有嫌增加不够。他指出播放统计口径与到场对照缺失。即使人数增加是让步假设，不是观察报告；后面仍要求看观众理解和继续了解。他建议小试并在一周后查传播与参观资料，不是全面反对视频。摘要应分开目标、待证事实和前提成立后仍需考虑的问题，保留条件与真正反驳对象，不剪引语制造立场。",
    ],
    speak: [
      [
        "Giải thích hai lần chuyển lời sai và cách tóm tắt đúng.",
        "Explain both reporting errors and how to summarize the position correctly.",
        "解释两次转述错误和正确概括办法。",
      ],
      "第一次错误是把理解目标转成承认视频带来更多参观者，原话没有给这种事实，也没说数量不够。第二次是把即使后的设想当成已观察到。小林真正要求统计口径、对照资料和更多价值指标，并建议小试一周后复看，而不是全面反对。我会分开认可目标、待证明事实和让步假设，转述时保留条件和反驳对象，不能剪出说话人没表达的立场，也别把条件删去。",
    ],
    review: [
      "Tìm lời đồng cảm, lời giả định và lời yêu cầu bằng chứng rồi phân loại.",
      "Locate acknowledgment, a hypothetical and an evidence request, then classify them.",
      "找出理解动机、提出假设和要求证据的句子并分类。",
    ],
  },
  {
    title: [
      "Chuyển thông báo công cộng cho đúng người cần",
      "Adapting public information for a specific audience",
      "为特定读者改写公共通知",
    ],
    text: "下面是一则虚构图书馆通知及改写任务。通知说，甲馆周二晚上六点起至周三早上九点关闭维修，人工服务暂停。关闭期间，夜间还书箱临时移到乙馆东门外左侧雨棚下，可继续使用；投入前请核对屏幕书名，保留机器打印的凭条，账户记录将在下一个工作时段更新。通知还说明，如机器提示无法接收，不要把书留在旁边，可通过线上表单登记问题，人工答复在服务恢复后处理。线上查目录功能不受影响，但这不表示可以进入甲馆取书。新生小陈只在周二六点以后有空，中文阅读也比较慢，请安把与他还书有关的信息说得简单些。\n\n安没有逐字重复人工服务暂停、工作时段更新等词，而是按小陈要做的事重排。她先说，六点后别去甲馆，去乙馆东门外左边有顶棚的地方找还书机器；放书前看屏幕上的书名是否是你的书，拿好打印纸，账户可能要等服务恢复才显示。机器不收就把书带回，不要放在地上，先填写问题表，等人工恢复答复。小陈问，只要线上能查到书，是不是还可以进甲馆。安明确说不能，把查目录和进馆借书分开。她保留准确的关闭时间、地点和失败后的办法，省去与这位读者当前动作无关的铺陈。最后她请小陈复述去哪里、留什么、机器失败怎么办，发现他把账户延后更新听成还书一定失败，就再次解释凭条与显示时间的区别。改写不是删掉限制，而是让特定读者更容易按原通知正确行动。",
    vi: "Đây là thông báo thư viện hư cấu và nhiệm vụ chuyển lời. Tòa Giáp đóng sửa từ sáu tối thứ ba tới chín sáng thứ tư, tạm ngưng quầy người trực. Máy nhận sách đêm chuyển ra dưới mái che bên trái ngoài cửa đông tòa Ất, vẫn dùng được. Trước bỏ sách cần so tên trên màn hình, giữ phiếu in; tài khoản cập nhật ở ca làm tiếp. Nếu máy báo không nhận, đừng để sách bên cạnh; gửi biểu mẫu vấn đề trực tuyến, nhân viên trả khi khôi phục dịch vụ. Tra danh mục mạng vẫn chạy, không nghĩa được vào Giáp lấy sách. Tân sinh viên Trần chỉ rảnh sau sáu tối thứ ba, đọc Trung chậm, nhờ An nói dễ hiểu thông tin cần trả sách.\n\nAn không lặp từng thuật ngữ mà xếp theo hành động: sau sáu đừng tới Giáp, tìm máy dưới mái bên trái ngoài đông Ất; trước bỏ xem đúng tên sách mình, lấy giấy in, tài khoản có thể đợi mở dịch vụ mới hiện. Máy không nhận thì đem về, không đặt đất, điền báo vấn đề và chờ trả lời sau. Trần hỏi tra thấy sách mạng có được vào Giáp không; An nói rõ không, tách tra danh mục và vào mượn. Bạn giữ giờ đóng chính xác, vị trí và cách khi lỗi, bỏ đoạn dài không phục vụ hành động hiện tại. An nhờ Trần nói lại nơi đến, giữ gì, lỗi làm sao, phát hiện hiểu tài khoản cập nhật muộn là trả chắc thất bại nên giải thích lại phiếu khác giờ hiển thị. Chuyển lời không xóa giới hạn mà làm đúng thông báo dễ thực hiện hơn.",
    en: "A fictional library notice is adapted for a reader. Building A closes for maintenance from six Tuesday evening until nine Wednesday morning, suspending staffed service. The night-return machine moves under the canopy on the left outside Building B's east entrance and remains available. Users check the displayed title before inserting books and retain the printed receipt. Account records update during the next staffed period. If the machine refuses a book, it must not be left nearby; an online problem form is available, with staff replies after service resumes. Online catalogue searches remain available, without implying entry to Building A to collect books. New student Chen is free only after six on Tuesday and reads Chinese slowly, so asks An for a simpler return explanation.\n\nAn reorganizes by action instead of repeating formal terms: avoid Building A, locate the machine at B, check the title and keep the paper. Account display may wait for service restoration. A refused book goes home with Chen rather than onto the ground; submit the form and await staff response. An explicitly separates catalogue access from physical entry. Exact closure times, location and failure handling remain, while irrelevant elaboration is omitted. Chen's retelling reveals confusion between delayed account display and definite return failure. An explains the receipt versus update timing again. Adaptation makes the original instructions usable without deleting their limits.",
    objectives: [
      [
        "Sắp thông báo theo hành động và từ vựng phù hợp người đọc.",
        "Reorganize a notice by action and vocabulary suitable for its reader.",
        "按读者行动和理解程度重排通知。",
      ],
      [
        "Giữ thời gian, vị trí và phương án lỗi, kiểm hiểu bằng nói lại.",
        "Preserve timing, location and failure handling and check comprehension through retelling.",
        "保留时间地点和失败办法，用复述检查理解。",
      ],
    ],
    points: [
      p(
        [
          "Đơn giản lời, giữ hạn chế",
          "Simpler words, preserved limits",
          "措辞简化而限制保留",
        ],
        [
          "人工暂停 có thể giải thích chưa có người ở quầy giúp. Không bỏ chỉ dẫn mang sách về khi máy lỗi hoặc đổi chờ phản hồi thành hứa tức thì.",
          "Suspended staffed service can be explained as no counter help for now. Keep the instruction to retain refused books and do not promise an immediate response.",
          "人工暂停可解释为暂时没人柜台处理，但不能删机器拒收时带回的办法，也不能把等答复改成即时承诺。",
        ],
        [
          [
            "机器不接收，就先把书带回。",
            "jī qì bù jiē shōu jiù xiān bǎ shū dài huí",
            "máy không nhận thì mang sách về trước",
            "If the machine refuses the book, take it home for now",
          ],
          [
            "请保留机器打印的凭条。",
            "qǐng bǎo liú jī qì dǎ yìn de píng tiáo",
            "hãy giữ phiếu máy in",
            "Please retain the machine's printed receipt",
          ],
        ],
      ),
      p(
        [
          "Phân trạng thái và kiểm lại",
          "Separate states and check understanding",
          "区分状态并检查理解",
        ],
        [
          "查目录 khác vào lấy, có phiếu khác giờ tài khoản hiện. 复述 phát hiện nhầm mối quan hệ; không chỉ hỏi đã hiểu chưa rồi coi im lặng là hiểu.",
          "Searching differs from entering; a receipt differs from when the account displays it. Retelling detects a mistaken relation rather than treating silence as understanding.",
          "查目录不等于进馆，凭条不等于账户显示时刻。复述能发现关系误解，不把没有追问自动当作理解。",
        ],
        [
          [
            "能查目录，不代表可以进馆。",
            "néng chá mù lù bù dài biǎo kě yǐ jìn guǎn",
            "tra được danh mục không nghĩa được vào tòa",
            "Catalogue access does not mean permission to enter",
          ],
          [
            "显示延后不等于还书一定失败。",
            "xiǎn shì yán hòu bù děng yú huán shū yī dìng shī bài",
            "hiện muộn không nghĩa trả chắc thất bại",
            "Delayed display does not establish a failed return",
          ],
        ],
      ),
    ],
    vocabulary: [
      [
        "人工服务",
        "rén gōng fú wù",
        "dịch vụ người trực",
        "staffed service",
        "由工作人员直接处理的服务",
      ],
      ["暂停", "zàn tíng", "tạm dừng", "suspend temporarily", "一段时间内停止"],
      ["夜间", "yè jiān", "ban đêm", "at night", "天黑后的时段"],
      ["雨棚", "yǔ péng", "mái che mưa", "canopy", "挡雨用的顶棚"],
      ["投入", "tóu rù", "đưa bỏ vào", "insert", "把物品放入接收口"],
      [
        "凭条",
        "píng tiáo",
        "phiếu xác nhận",
        "receipt slip",
        "证明机器接收或处理的纸条",
      ],
      [
        "账户",
        "zhàng hù",
        "tài khoản",
        "account",
        "保存个人服务记录的系统项目",
      ],
      ["更新", "gēng xīn", "cập nhật", "update", "把记录改为较新的状态"],
      ["接收", "jiē shōu", "tiếp nhận", "accept", "收下交来的物品"],
      ["表单", "biǎo dān", "biểu mẫu", "form", "供填写指定信息的页面"],
      ["目录", "mù lù", "danh mục", "catalogue", "按项目列出书籍信息的记录"],
      ["铺陈", "pū chén", "trình bày dài", "elaboration", "详细展开的叙述"],
      ["当前", "dāng qián", "hiện tại", "current", "现在这个时候"],
      ["复述", "fù shù", "nói lại", "retell", "用自己话再表达内容"],
      ["显示", "xiǎn shì", "hiển thị", "display", "在屏幕等处呈现"],
      [
        "改写",
        "gǎi xiě",
        "viết lại thích nghi",
        "adapt",
        "保留信息而调整表达方式",
      ],
    ],
    questions: [
      c(
        "甲馆什么时候关闭维修？",
        ["周二六点起至周三九点", "周三九点后才关闭", "只周日十点", "从未关闭"],
        0,
        "简化不能丢准确时段。",
      ),
      c(
        "夜间机器移到哪里？",
        [
          "乙馆东门外左侧雨棚",
          "甲馆里面原柜台",
          "乙馆西门内二楼",
          "学校公交车上",
        ],
        0,
        "方向、门内外、左右都重要。",
      ),
      {
        ...c(
          "听课文，机器拒收时怎样做？",
          [
            "带回书并用表单报问题",
            "把书丢机器旁",
            "自动当成已还",
            "随便进入关闭的甲馆",
          ],
          0,
          "失败处理必须保留，不遗留物品。",
        ),
        skill: "listening",
      },
      c(
        "拿到凭条但账户还没更新，应如何理解？",
        [
          "可能要等下一工作时段显示",
          "一定失败且凭条全无用",
          "账户已经永久删除",
          "所有人都不许再借",
        ],
        0,
        "通知明确显示会延后，不能混同结果。",
      ),
      c(
        "线上目录仍可查意味着什么？",
        [
          "不表示可以进入甲馆取书",
          "甲馆任何时候都开",
          "机器不会出现问题",
          "人工一定即时回答",
        ],
        0,
        "在线查询与实体进入是不同能力。",
      ),
      c(
        "安怎样发现小陈误解？",
        [
          "请他复述去向凭条和失败处理",
          "只问一句懂了就结束",
          "删掉所有限制",
          "直接假定阅读慢就是不愿学",
        ],
        0,
        "复述显示具体误解，便于重新解释。",
      ),
      t(
        "补全机器打印的处理证明名称：凭___。只写汉字。",
        "条",
        "保留该记录与账户何时显示是不同事项。",
      ),
    ],
    sound: [
      "能查目录不代表可以进馆，别把两件事混淆。",
      "néng chá mù lù bù dài biǎo kě yǐ jìn guǎn bié bǎ liǎng jiàn shì hùn xiáo",
      [
        "Ngắt tại 进馆, nhấn 不代表. 馆 guǎn có n cuối, khác 广 guǎng; 混淆 hùnxiáo đọc đủ hai âm tiết.",
        "Pause after 进馆 and stress 不代表. 馆 guǎn ends in n rather than ng; keep both syllables of 混淆 hùnxiáo clear.",
        "进馆后停顿，突出不代表；馆guǎn是n韵尾，不读广guǎng，混淆hùnxiáo两音节清楚。",
      ],
    ],
    extraSound: [
      "机器拒收就把书带回，人工恢复后再答复。",
      "jī qì jù shōu jiù bǎ shū dài huí rén gōng huī fù hòu zài dá fù",
      [
        "Tách việc người học cần làm khỏi giờ nhân viên trả lời. 拒收 jùshōu dùng j không bật hơi, 书 shū giữ sh.",
        "Separate the learner's action from the staff-response time. 拒收 jùshōu has unaspirated j, while 书 shū retains sh.",
        "读者行动与人工答复时间分组；拒收jùshōu的j不送气，书shū保留sh，别读成即时答复。",
      ],
    ],
    write: ["sentence", ["请保留机器打印的凭条。", "机器不接收，就把书带回。"]],
    extraWriting: [
      [
        "Viết lời nhắc ngắn cho Trần, giữ vị trí, phiếu và phương án lỗi.",
        "Write an accessible reminder for Chen preserving location, receipt and failure handling.",
        "为小陈写易懂提醒，保留地点、凭条和失败处理。",
      ],
      "小陈，周二六点后甲馆关闭，请去乙馆东门外左边雨棚下的还书机器。投入前看屏幕书名是否正确，拿好打印的凭条。账户可能等下一工作时段才更新，不必把延后显示直接当成失败。若机器不收，把书带回，不要放旁边，先填写线上问题表，人工恢复后再答复。能查目录也不能进甲馆取书。请再说一遍地点、要留什么和拒收怎么办，确认没有混淆，也不要把查询当作入馆许可。",
    ],
    speak: [
      [
        "Giải thích thông báo dễ hiểu và kiểm Trần có hiểu đúng ba hành động.",
        "Explain the notice accessibly and check Chen's understanding of three actions.",
        "易懂说明通知，并检查小陈对三个动作的理解。",
      ],
      "我会按小陈六点后还书的行动来讲，不只重复术语。去乙馆东门外左边雨棚，先核对书名再投入并留凭条。账户显示等下一工作时段，延后不证明失败。机器拒收就带回书并填表，人工恢复才答复，不能把书放旁边。线上能查目录也不代表能进甲馆。最后请他复述地点、保留物和失败办法，再针对误解解释，简化措辞但不删限制，把理解不清的关系再讲清楚。",
    ],
    review: [
      "Kể lại ba hành động mà không bỏ giới hạn thời gian và điều kiện lỗi.",
      "Retell the three actions without losing timing or the failure condition.",
      "复述三个行动，不丢时间限制和失败条件。",
    ],
  },
  {
    title: [
      "Dịch theo bối cảnh mà không phổ quát một ví dụ văn hóa",
      "Cultural translation without universalizing one example",
      "结合情境翻译而不把一个例子普遍化",
    ],
    text: "下面是一段虚构文化交流课讨论。志愿者帮活动室搬完桌椅，负责人笑着说，辛苦了，谢谢大家。学习者安先按字面把前半句译成相当于你们很疲劳的意思，听者回答，其实我不累。老师请大家回看前后行为：工作刚结束，说话人带笑，后面还有明确感谢，因此在这个场合，前半句更主要是在认可付出、表达体谅，并不是检查每个人身体是否疲劳。安改成了感谢大家帮忙的译法，又在学习笔记里保留原词，注明字面和本次用法的区别。她认为，传达意图可以不照搬字面，但也不能把原文没说的承诺补进去，例如保证以后一定给每个人奖励。\n\n小陈听完就总结，所有中文说话者永远不直接表达，辛苦了在任何关系里都等于谢谢。另一位同学提醒，这又把一次情境扩成了固定文化规则。不同关系、语气、前后话语可能改变表达重点，这堂课只提供一个用例，没有调查所有人的习惯。即使同一说法，也可能兼有感谢和慰问，翻译要看当前交往想完成什么。大家于是把总结改成，本例的结束场景、笑容和后续感谢支持一种以认可付出为中心的理解，其他场合仍应结合背景，必要时礼貌确认。老师让他们比较几种译法的得失：直译可能留下词语形象，却使听者只想到疲劳；解释式译法较清楚，但学习材料中可以用简短注释保留原表达。安不再寻找一句适用于所有人的文化口号，而是练习说明依据、选择译法并承认仍可能有不同理解。",
    vi: "Đây là thảo luận giao lưu văn hóa hư cấu. Tình nguyện viên chuyển xong bàn ghế, người phụ trách cười nói 辛苦了 rồi cảm ơn mọi người. An dịch sát vế đầu thành ý mọi người rất mệt, người nghe đáp thực ra không mệt. Cô nhờ xem hành vi trước sau: vừa làm xong, mặt cười, có cảm ơn ngay tiếp, nên trong dịp này trọng tâm là ghi nhận công sức và thông cảm, không kiểm từng người có mệt thể chất không. An đổi thành cảm ơn giúp đỡ, giữ từ gốc trong vở, ghi khác biệt nghĩa sát và lần dùng này. Truyền ý định có thể không bám từng chữ nhưng không thêm lời hứa chưa nói, như bảo đảm sau này ai cũng được thưởng.\n\nTrần tổng kết mọi người nói Trung luôn gián tiếp, 辛苦了 mọi quan hệ đều là cảm ơn. Bạn khác nhắc lại mở một tình huống thành luật văn hóa cố định. Quan hệ, giọng, lời trước sau có thể đổi trọng tâm; lớp chỉ cho một ví dụ, chưa khảo sát thói quen tất cả. Cùng câu có thể vừa cảm ơn vừa hỏi han, nên cần xem giao tiếp đang làm việc gì. Nhóm sửa: cảnh kết thúc, nụ cười, câu cảm ơn hỗ trợ cách hiểu ghi nhận công sức ở ví dụ này; nơi khác vẫn theo nền và lịch sự hỏi nếu cần. Cô nhờ cân cách dịch: sát chữ giữ hình ảnh từ nhưng dễ chỉ nghĩ mệt; giải nghĩa rõ hơn, tài liệu học có chú thích ngắn giữ gốc. An không tìm khẩu hiệu văn hóa dùng cho mọi người nữa mà tập nêu căn cứ, chọn cách dịch, nhận có thể hiểu khác.",
    en: "This is a fictional cultural-exchange class discussion. After volunteers move furniture, the coordinator smiles and says 辛苦了, followed by thanks. An initially translates the first part as saying everyone is tired; a listener replies that they are not. The teacher asks for the surrounding actions: work has ended, the speaker smiles and explicit thanks follow. Here the main function is acknowledging effort and showing consideration, not checking each person's physical fatigue. An changes to a thanking interpretation but keeps the original expression in study notes, explaining the literal and contextual difference. Conveying intent need not copy each word, but must not add a promise of future rewards absent from the source.\n\nChen overgeneralizes that Chinese speakers are always indirect and the phrase means thanks in every relationship. Another student notes that one episode is not a fixed cultural rule. Relationship, tone and surrounding speech can alter emphasis; this class offers one use, not a survey of everyone's habits. The same expression may combine gratitude and concern. The revised summary ties its interpretation to the ending scene, smile and following thanks, leaving other settings to context and polite clarification. Literal translation may preserve imagery while overemphasizing fatigue; explanation may be clearer, with a brief learning-note gloss preserving the original. An practises explaining evidence, choosing wording and allowing different interpretations rather than adopting a universal cultural slogan.",
    objectives: [
      [
        "Chọn cách dịch theo hành động, giọng và lời trước sau.",
        "Choose a translation using actions, tone and surrounding speech.",
        "依据行动、语气和前后话语选择译法。",
      ],
      [
        "Giới hạn một ví dụ, giữ ý gốc mà không thêm lời hứa hay khuôn mẫu.",
        "Bound a single example and preserve intent without adding promises or stereotypes.",
        "限定单个用例，保留原意而不加承诺或文化定型。",
      ],
    ],
    points: [
      p(
        [
          "Nghĩa trong hành động giao tiếp",
          "Meaning in the interaction",
          "含义要放在交往里",
        ],
        [
          "辛苦了 có từ gợi công sức/mệt, nhưng ví dụ cho nụ cười và câu cảm ơn làm căn cứ hiểu ghi nhận. Không suy thành cam kết thưởng vì không có câu đó.",
          "The phrase evokes effort and tiredness, but the smile and thanks support acknowledgment here. No reward promise follows because the source contains none.",
          "辛苦了涉及付出与劳累，但本例笑容和感谢支持认可理解。原文没有奖励承诺，不能补出。",
        ],
        [
          [
            "这里主要是在认可大家的付出。",
            "zhè lǐ zhǔ yào shì zài rèn kě dà jiā de fù chū",
            "ở đây chủ yếu ghi nhận công sức mọi người",
            "Here the main function is acknowledging everyone's effort",
          ],
          [
            "传达意图不能增加原文没有的承诺。",
            "chuán dá yì tú bù néng zēng jiā yuán wén méi yǒu de chéng nuò",
            "truyền ý không được thêm lời hứa gốc chưa có",
            "Conveying intent must not add promises absent from the source",
          ],
        ],
      ),
      p(
        [
          "Ví dụ không là bản chất mọi người",
          "An example is not everyone's essence",
          "用例不是所有人的固定本质",
        ],
        [
          "Ví dụ này hỗ trợ cách hiểu theo bối cảnh cụ thể, không 永远/任何关系. Giải nghĩa và chú thích giữ gốc là lựa chọn theo mục đích, không có một cách thắng mọi nơi.",
          "The example supports this setting, not 永远 or every relationship. Explanation with a retained original gloss serves a purpose without being universally best.",
          "本例支持这个场景的理解，不支持永远、任何关系。解释加保留原词注释是按目的选择，不是所有场合都最佳。",
        ],
        [
          [
            "一个用例不代表所有人的习惯。",
            "yī gè yòng lì bù dài biǎo suǒ yǒu rén de xí guàn",
            "một cách dùng không đại diện thói quen mọi người",
            "One use does not represent everyone's habits",
          ],
          [
            "必要时可以礼貌确认对方的意思。",
            "bì yào shí kě yǐ lǐ mào què rèn duì fāng de yì si",
            "khi cần có thể lịch sự xác nhận ý người kia",
            "When necessary, politely check the other person's meaning",
          ],
        ],
      ),
    ],
    vocabulary: [
      ["字面", "zì miàn", "mặt chữ", "literal wording", "词句表面的意思"],
      ["疲劳", "pí láo", "mệt", "fatigue", "因劳动等感到累"],
      ["认可", "rèn kě", "ghi nhận", "acknowledge", "承认某种付出的价值"],
      [
        "体谅",
        "tǐ liàng",
        "thông cảm",
        "show consideration",
        "理解并照顾别人的处境",
      ],
      ["意图", "yì tú", "ý định giao tiếp", "intent", "说话希望完成的目的"],
      ["照搬", "zhào bān", "sao nguyên", "copy literally", "不作调整地搬用"],
      ["奖励", "jiǎng lì", "phần thưởng", "reward", "为肯定表现给出的回报"],
      ["场合", "chǎng hé", "dịp, bối cảnh", "setting", "交往发生的具体情境"],
      ["话语", "huà yǔ", "lời nói", "discourse", "实际交往中的表达"],
      [
        "用例",
        "yòng lì",
        "ví dụ sử dụng",
        "usage example",
        "某表达在具体情境的一次使用",
      ],
      [
        "慰问",
        "wèi wèn",
        "hỏi han động viên",
        "express concern",
        "对他人处境表达关心",
      ],
      [
        "背景",
        "bèi jǐng",
        "bối cảnh nền",
        "background",
        "理解当前事件所需的情况",
      ],
      ["得失", "dé shī", "mặt được mất", "trade-offs", "选择带来的好处与不足"],
      [
        "形象",
        "xíng xiàng",
        "hình ảnh gợi ra",
        "imagery",
        "词语引出的具体印象",
      ],
      ["注释", "zhù shì", "chú giải", "gloss", "帮助理解的补充说明"],
      ["口号", "kǒu hào", "khẩu hiệu", "slogan", "简短而概括的表达"],
    ],
    questions: [
      c(
        "为什么本例更支持认可付出的理解？",
        [
          "工作结束时笑着说且后续感谢",
          "调查了所有中文使用者",
          "原文保证每人奖励",
          "任何关系都必然相同",
        ],
        0,
        "解释依据是情境细节，不是民族性普遍断言。",
      ),
      c(
        "直译后听者怎样回应？",
        ["说其实不累", "确认一定获得奖励", "宣布所有人同意", "要求删除原表达"],
        0,
        "听者只抓疲劳说明直译可能偏离此时意图。",
      ),
      {
        ...c(
          "听课文，安在学习笔记里保留什么？",
          [
            "原词及字面与本次用法区别",
            "一个对所有人永远有效的口号",
            "原文没有的奖励计划",
            "未经发生的调查数据",
          ],
          0,
          "保留词语同时解释上下文，不必删去原表达。",
        ),
        skill: "listening",
      },
      c(
        "小陈的总结有什么问题？",
        [
          "把一次情境扩成固定文化规则",
          "承认语气可能变化",
          "区分感谢与承诺",
          "注明只是一种用例",
        ],
        0,
        "永远与任何关系超出材料范围。",
      ),
      c(
        "表达还可能兼有什么功能？",
        ["感谢和慰问", "必然批准所有请求", "永久取消一切工作", "保证经济奖励"],
        0,
        "材料保留多种可能重点，须看场合。",
      ),
      c(
        "哪种做法最符合讨论？",
        [
          "按情境选译法并必要时确认",
          "所有情况只用同一句",
          "任意补未说承诺",
          "把所有说话者分成一种性格",
        ],
        0,
        "选择应说明依据和仍有的差异空间。",
      ),
      t(
        "补全帮助理解词句的简短补充说明名称：注___。只写汉字。",
        "释",
        "学习材料可用它保留原词并说明本次理解。",
      ),
    ],
    sound: [
      "这里是在感谢付出，不一定是在判断疲劳。",
      "zhè lǐ shì zài gǎn xiè fù chū bù yī dìng shì zài pàn duàn pí láo",
      [
        "Tách hai chức năng và nhấn 不一定. 疲劳 píláo dùng p bật hơi, hai âm thanh hai; chú giải giữ 一 ở thanh gốc.",
        "Separate the two functions and stress 不一定. 疲劳 píláo begins with aspirated p and has two rising tones; 一 retains its citation form in annotations.",
        "两种功能分组，突出不一定；疲劳píláo的p送气，两音节二声，注音保留一的本调。",
      ],
    ],
    extraSound: [
      "一个用例不代表所有人的固定习惯。",
      "yī gè yòng lì bù dài biǎo suǒ yǒu rén de gù dìng xí guàn",
      [
        "Nhấn 一个 và 所有人 để giữ giới hạn. 习惯 xíguàn có x rồi g không bật hơi; không bỏ âm cuối guàn.",
        "Contrast 一个 with 所有人. 习惯 xíguàn uses x then unaspirated g; pronounce the final syllable guàn fully.",
        "对比一个、所有人，保留范围；习惯xíguàn的x与不送气g分清，guàn音节完整，按意群停顿。",
      ],
    ],
    write: [
      "sentence",
      ["一个用例不代表所有人的习惯。", "传达意图不能增加承诺。"],
    ],
    extraWriting: [
      [
        "Giải thích lựa chọn dịch, dẫn ba chi tiết và bác suy rộng văn hóa.",
        "Explain the translation through three details and reject a cultural overgeneralization.",
        "用三处细节说明译法，并修正文化泛化。",
      ],
      "本例发生在志愿者搬完桌椅后，说话人微笑，后面又明确感谢，所以把辛苦了理解为认可付出比只说身体疲劳更合情境。译文不能再加每个人都获奖励的承诺，因为原文没有。这个用例也不能证明所有中文说话者永远间接，关系、语气和前后话语仍会影响重点。学习材料可以解释意图并用短注保留原词，必要时礼貌确认，不寻找适用所有人的固定口号。",
    ],
    speak: [
      [
        "Giải thích ý trong bối cảnh, so hai cách dịch và giới hạn một ví dụ.",
        "Explain the contextual meaning, compare translation choices and bound the example.",
        "说明情境含义、比较译法并限定用例范围。",
      ],
      "这次在搬桌椅结束后，负责人微笑并说谢谢，所以辛苦了主要认可付出。只按字面说疲劳会让听者回答不累，解释成感谢较能传达这时意图，但不能补出奖励承诺。可以在学习注释保留原词和差别。一次使用不证明所有人的固定习惯，别用永远、任何关系来概括。应结合背景和语气，必要时确认，也承认不同译法各有得失，既保留原文限制，也让听者明白当前表达在做什么。",
    ],
    review: [
      "Nêu ba căn cứ bối cảnh, điều không được thêm và câu khái quát quá mức.",
      "Name three contextual clues, an impermissible addition and an overgeneralized claim.",
      "说出三项情境依据、一个不能添加的内容和一句过宽概括。",
    ],
  },
  {
    title: [
      "Khuyến nghị có điều kiện và hẹn đánh giá lại",
      "A conditional recommendation with a review point",
      "带明确复核时点的有条件建议",
    ],
    text: "下面是一份虚构口语小组方案讨论。六名学生表示愿意尝试录音互评，但平日都不容易同时在线。安建议先试行两周，每人每周交一段不超过一分钟的录音，并给另外两人各一个与内容有关的问题。回答和反馈只在参与者之间查看，不公开作能力排名。小陈想直接写，这个办法已经能提高所有人的口语，可以立刻推广全校。安提醒，六人的参与意愿只说明愿意试，不是已经实施的效果；方案还需要可检查的条件。大家约定，录音可在一周内自选时间完成，反馈尽量在收到后两天内给出，每人每周总投入不超过二十分钟。由一名协调者每周花一小时整理未收到回应的情况，帮助重新配对，但不替别人编造反馈。\n\n为避免试行无限拖下去，他们把复核安排在两周结束后的周一。每周六段录音应有十二条同伴问题，先检查至少十条是否在两天内收到，再看问题是否真的针对内容，并询问参与者有没有超时负担。若回应明显不足或多数人觉得太赶，就减少任务、调整配对，必要时暂停，不把缺失回复当成已完成。若过程可行，也只建议再做一轮并观察练习是否持续，不能直接宣称达到某个考试等级。安在结尾写，建议以自愿参与、时间可承受和具体回应为条件试行，复核后再决定是否扩大。她把判断依据、记录方式、停止条件和复看时间放在一起，让建议既能行动，也能根据新资料改变，而不是一句永远正确的口号。",
    vi: "Đây là bàn phương án nhóm nói hư cấu. Sáu sinh viên sẵn thử nhận xét ghi âm, nhưng ngày thường khó cùng trực tuyến. An đề nghị thử hai tuần: mỗi người mỗi tuần gửi đoạn tối đa một phút, hỏi hai người khác mỗi người một câu liên quan nội dung. Chỉ người tham gia xem đáp/phản hồi, không công khai xếp hạng năng lực. Trần muốn ghi cách đã giúp mọi người nói tốt, mở ngay toàn trường. An nhắc sáu người muốn thử chưa là hiệu quả thực hiện, cần điều kiện kiểm được. Nhóm cho tự chọn lúc trong tuần, cố phản hồi trong hai ngày từ khi nhận, tổng đầu tư mỗi người tối đa hai mươi phút mỗi tuần. Một điều phối viên dành một giờ tuần tổng hợp chỗ chưa có đáp, giúp ghép lại, không bịa lời thay.\n\nĐể không thử vô hạn, họ hẹn xem lại thứ hai sau hết hai tuần. Mỗi tuần sáu bản nên có mười hai câu hỏi bạn; kiểm ít nhất mười câu tới trong hai ngày, rồi xem thật liên quan nội dung không và hỏi gánh nặng quá thời lượng. Nếu thiếu đáp rõ hoặc đa số thấy gấp thì bớt việc, đổi ghép, cần thì tạm dừng, không coi thiếu là hoàn thành. Nếu quy trình chạy được cũng chỉ xin thêm một đợt, xem luyện có duy trì, không tuyên đạt cấp thi. Kết thư An khuyến nghị dựa tự nguyện, thời gian chịu được, phản hồi cụ thể; xem lại rồi quyết mở. Bạn đặt căn cứ, cách ghi, điều kiện dừng và giờ đánh giá cùng nhau để đề xuất hành động được, còn sửa theo dữ liệu mới chứ không khẩu hiệu luôn đúng.",
    en: "This is a fictional speaking-group proposal. Six students are willing to try recording-based peer feedback but cannot easily meet online simultaneously. An proposes two weeks: each submits a recording of at most one minute weekly and asks two peers one content-related question each. Responses remain within the group without public ability rankings. Chen wants immediate school-wide rollout, claiming improvement is already established. An distinguishes willingness from observed effectiveness and asks for checkable conditions. Participants may choose their time within the week, aim to respond within two days and spend no more than twenty minutes weekly. A coordinator has one hour per week to identify missing responses and help reassign partners, without inventing feedback.\n\nReview is fixed for the Monday after two weeks. Six weekly recordings imply twelve peer questions; check whether at least ten arrive within two days, whether they address content and whether participants exceed the intended workload. Insufficient response or widespread rushing triggers fewer tasks, revised pairing or suspension, not treating missing replies as completed. A feasible process supports another round and observation of sustained practice, not an examination-level claim. The final recommendation is conditional on voluntary participation, manageable time and specific responses, with expansion decided after review. Evidence, recording, stopping conditions and timing sit together so the proposal is actionable and revisable rather than an eternally correct slogan.",
    objectives: [
      [
        "Viết khuyến nghị nêu điều kiện, nguồn lực và tiêu chí kiểm.",
        "Write a recommendation with conditions, resource limits and checks.",
        "建议写清条件、资源限制和检查标准。",
      ],
      [
        "Hẹn đánh giá lại, điều kiện dừng và mức kết luận phù hợp dữ liệu.",
        "Specify a review point, stopping conditions and evidence-appropriate conclusions.",
        "明确复核时点、停止条件和与资料相符的结论程度。",
      ],
    ],
    points: [
      p(
        [
          "Ý muốn không phải hiệu quả",
          "Willingness is not effectiveness",
          "意愿不是效果",
        ],
        [
          "愿意尝试 là tín hiệu nhận tham gia, chưa thành kết quả học. 以…为条件 làm giới hạn khuyến nghị; điều phối một giờ cũng phải nằm trong kế hoạch thực.",
          "愿意尝试 indicates willingness, not an achieved learning outcome. 以…为条件 bounds the recommendation, while the coordinator's one hour is a real resource commitment.",
          "愿意尝试表示意愿，不是学习效果。以……为条件限定建议，协调者一小时也是需要落实的资源。",
        ],
        [
          [
            "参与意愿不等于已经改善能力。",
            "cān yù yì yuàn bù děng yú yǐ jīng gǎi shàn néng lì",
            "muốn tham gia không nghĩa đã cải thiện năng lực",
            "Willingness to participate does not establish improved ability",
          ],
          [
            "建议以时间可承受为条件试行。",
            "jiàn yì yǐ shí jiān kě chéng shòu wéi tiáo jiàn shì xíng",
            "khuyên thử với điều kiện thời gian chịu được",
            "Trial it on condition that the time commitment is manageable",
          ],
        ],
      ),
      p(
        [
          "Ngày xem lại và lối thay đổi",
          "A review date and a way to revise",
          "复核日期与调整出口",
        ],
        [
          "两周后周一 chốt điểm quyết định, không thử vô hạn. Ít nhất mười trong mười hai đo tiến độ phản hồi, không chứng nhận chất lượng ngôn ngữ; vẫn cần xem nội dung và gánh nặng.",
          "The Monday after two weeks provides a decision point. Ten of twelve checks response delivery, not language attainment; relevance and workload still need review.",
          "两周后周一给出决策点，不无限试。十二中至少十条检查回应交付，不认证语言水平；相关性和负担仍要看。",
        ],
        [
          [
            "回应不足就调整，不把缺失算完成。",
            "huí yìng bù zú jiù tiáo zhěng bù bǎ quē shī suàn wán chéng",
            "thiếu đáp thì chỉnh, không tính thiếu là xong",
            "Revise when responses are insufficient rather than count missing work as complete",
          ],
          [
            "复核后再决定是否扩大。",
            "fù hé hòu zài jué dìng shì fǒu kuò dà",
            "xem lại rồi mới quyết mở rộng không",
            "Decide about expansion after review",
          ],
        ],
      ),
    ],
    vocabulary: [
      [
        "互评",
        "hù píng",
        "đánh giá cho nhau",
        "peer feedback",
        "参与者相互提供意见",
      ],
      ["试行", "shì xíng", "thử áp dụng", "trial", "先按方案短时实行"],
      ["意愿", "yì yuàn", "ý muốn", "willingness", "愿意参与或行动的态度"],
      [
        "投入",
        "tóu rù",
        "thời gian/công sức bỏ ra",
        "effort invested",
        "用于活动的时间和精力",
      ],
      [
        "协调者",
        "xié tiáo zhě",
        "người điều phối",
        "coordinator",
        "帮助安排各方行动的人",
      ],
      ["配对", "pèi duì", "ghép cặp", "pair", "把参与者按任务相配"],
      ["复核", "fù hé", "xem xét lại", "review", "在约定时点重新检查资料"],
      ["负担", "fù dān", "gánh nặng", "burden", "行动需要承担的压力或工作量"],
      ["明显", "míng xiǎn", "rõ rệt", "clear", "容易观察辨认"],
      ["暂停", "zàn tíng", "tạm dừng", "suspend", "暂时停止以便调整"],
      ["缺失", "quē shī", "thiếu vắng", "missing", "本应有但未出现"],
      ["可行", "kě xíng", "khả thi", "feasible", "按当前条件可以实施"],
      ["扩大", "kuò dà", "mở rộng", "expand", "使参与范围或规模增加"],
      [
        "承受",
        "chéng shòu",
        "chịu được",
        "manage a burden",
        "能够承担相应压力",
      ],
      [
        "停止条件",
        "tíng zhǐ tiáo jiàn",
        "điều kiện dừng",
        "stopping condition",
        "出现后应停止或暂停的情况",
      ],
      ["复看", "fù kàn", "xem lại", "revisit", "在之后重新查看"],
    ],
    questions: [
      c(
        "六人表示愿试能证明什么？",
        [
          "有参与意愿而非已改善能力",
          "所有人口语已提高",
          "方案已推广全校",
          "任何资源都不需要",
        ],
        0,
        "意愿和实施结果须分开。",
      ),
      c(
        "每人每周的时间限制是什么？",
        [
          "总共不超过二十分钟",
          "每天两小时强制",
          "不限任何时长",
          "只协调者有时间所有人无限",
        ],
        0,
        "参与者每周二十分钟，协调者另每周一小时。",
      ),
      {
        ...c(
          "听课文，什么时候复核？",
          [
            "两周结束后的周一",
            "永远不用复核",
            "第一个录音前已证明",
            "下一年才首次讨论",
          ],
          0,
          "固定复核点防无限拖延。",
        ),
        skill: "listening",
      },
      c(
        "每周六段录音对应多少同伴问题？",
        ["十二条", "六十条", "只一条", "没有问题要求"],
        0,
        "每人给另外两人各一条，共十二。",
      ),
      c(
        "若回应不足或太赶，应该怎样？",
        [
          "减任务改配对或暂停",
          "把缺回复算完成",
          "伪造反馈满足数量",
          "直接宣布达考试等级",
        ],
        0,
        "停止调整条件与缺失记录必须真实。",
      ),
      c(
        "过程可行后能支持哪项？",
        [
          "建议再做一轮并观察持续练习",
          "已经证明每人都达等级",
          "永远不用看质量",
          "自动公开能力排名",
        ],
        0,
        "过程可行是有限结论，不是能力认证。",
      ),
      t(
        "补全在约定时点再次审看资料的词：复___。只写汉字。",
        "核",
        "这个节点要同时看回应、相关性和负担。",
      ),
    ],
    sound: [
      "建议有条件试行，两周后按约定复核。",
      "jiàn yì yǒu tiáo jiàn shì xíng liǎng zhōu hòu àn yuē dìng fù hé",
      [
        "Tách điều kiện và điểm xem lại. 试行 shìxíng có 行 đọc xíng, 复核 fùhé có 核 đọc hé.",
        "Separate the condition from the review point. 行 in 试行 shìxíng is xíng, and 核 in 复核 fùhé is hé.",
        "条件与复核时点分组；试行shìxíng的行读xíng，复核fùhé的核读hé，约定时点要读清。",
      ],
    ],
    extraSound: [
      "参与意愿不等于已经改善能力。",
      "cān yù yì yuàn bù děng yú yǐ jīng gǎi shàn néng lì",
      [
        "Ngắt trước 不等于, phân biệt 参与 cānyù với 意愿 yìyuàn theo nhóm nghĩa. 已经 đọc yǐjīng; phân biệt 已 yǐ với chữ gần giống 己 jǐ.",
        "Pause before 不等于 and group 参与 cānyù separately from 意愿 yìyuàn. 已经 is yǐjīng; distinguish 已 from the visually similar 己 jǐ.",
        "不等于前停顿，参与cānyù和意愿yìyuàn按意义分组；已经读yǐjīng，已与形近的己jǐ不要混读。",
      ],
    ],
    write: [
      "sentence",
      ["复核后再决定是否扩大。", "回应不足就调整，不把缺失算完成。"],
    ],
    extraWriting: [
      [
        "Viết đề xuất có điều kiện, giới hạn giờ, ngày xem lại và cách dừng.",
        "Write a conditional proposal with time limits, review date and stopping rules.",
        "写有条件方案，包含时限、复核日期和停止办法。",
      ],
      "建议六人自愿试两周，每周各一段一分钟内录音、给两位同伴问题，个人总投入不超过二十分钟，协调者每周一小时处理缺回应，不编反馈。两周后周一复核，每周十二条问题至少十条两天内收到，并检查是否针对内容、是否负担过重。回应不足则减任务、改配对或暂停。过程可行也只支持再试一轮，不等于已提高所有人口语或达到考试等级，扩大应等新资料。",
    ],
    speak: [
      [
        "Khuyến nghị kế hoạch thử, nêu cách đo, ngày quyết định và giới hạn kết luận.",
        "Recommend the trial, explaining checks, decision date and limits on conclusions.",
        "建议试行，说明检查、决策日期和结论限制。",
      ],
      "我建议以自愿、时间可承受和具体回应为条件试两周。六人每周各一段录音并问两位同伴，总共十二条问题，个人投入二十分钟内。协调者每周一小时查缺回应。两周后周一看至少十条是否及时、内容是否相关和是否太赶，不足就减任务、改配对或暂停。愿参与不等于已改善能力，过程可行也只是再试一轮的依据，不能直接扩大或宣称达考试等级。",
    ],
    review: [
      "Nhớ điều kiện nhận thử, một chỉ số, ngày xem lại và điều kiện dừng.",
      "Recall the trial conditions, a metric, review point and stopping condition.",
      "回想试行条件、一项指标、复核日期和停止条件。",
    ],
  },
];

export const chineseLevel5ExpansionLessons = drafts.map((draft, index) =>
  buildChineseCandidate(5, index + 11, draft),
);
