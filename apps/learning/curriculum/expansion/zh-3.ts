import { choice as c, typing as t } from "../en-a1.js";
import {
  buildChineseCandidate,
  chinesePoint as p,
  type ChineseCandidate,
} from "./chinese-candidate.js";

const drafts: ChineseCandidate[] = [
  {
    title: [
      "Đọc tin thuê phòng và hỏi phần còn thiếu",
      "Clarifying a room notice",
      "读租房通知并问清未说明的事",
    ],
    text: "安准备下个月换住处，在学校公告栏看到一张租房通知。上面写着房间离学校步行十分钟，每月房租一千二百元，可以做饭，周末可以看房。安觉得地点方便，却没有立刻答应。通知没有写水电费是否包括在房租里，也没有说最短要住几个月。她先给房主打电话，确认目前房间还空着，再问这两个问题。房主说水电费另算，至少租三个月，但周六下午才能看房。安把这些新信息记下来，发现自己的预算还要加上水电。她请房主看房时说明具体怎么算，并约好周六三点见。朋友说照片看起来很好，安回答，照片只能帮助了解样子，采光、噪声和实际空间还是要到现场看看。她决定看完再考虑，不把通知没写的条件当成已经同意的条件。",
    vi: "An muốn chuyển chỗ tháng sau, thấy tin thuê trên bảng trường: đi bộ mười phút, tiền nhà 1.200 mỗi tháng, nấu ăn được, xem phòng cuối tuần. Vị trí tiện nhưng bạn chưa nhận ngay. Tin không nói điện nước có gồm không hay tối thiểu thuê mấy tháng. An gọi, xác nhận còn trống rồi hỏi cả hai. Chủ nói điện nước tính riêng, ít nhất ba tháng, thứ bảy chiều mới xem được. An ghi lại, nhận ra phải cộng điện nước vào ngân sách, nhờ chủ giải thích cách tính lúc xem và hẹn ba giờ thứ bảy. Bạn khen ảnh đẹp; An nói ảnh chỉ giúp hình dung, ánh sáng, tiếng ồn và không gian phải tới xem. Bạn đợi xem rồi cân nhắc, không coi điều tin chưa ghi là đã thỏa thuận.",
    en: "Planning to move next month, An finds a school notice advertising a room ten minutes away on foot, rent of 1,200 per month, cooking facilities and weekend viewings. The location seems convenient, but An does not accept immediately. The notice omits whether utilities are included and the minimum rental period. An calls, confirms that the room is still vacant and asks both questions. The owner says utilities cost extra, the minimum is three months and viewing is possible only on Saturday afternoon. An records these details and adds utilities to the budget, asking for the calculation to be explained at a three o'clock Saturday viewing. A friend likes the photographs, but An says they show appearance only; light, noise and actual space need an in-person check. An will decide afterwards rather than treat omitted terms as agreed ones.",
    objectives: [
      [
        "Tách thông tin đã ghi và điều cần hỏi thêm trong tin thuê.",
        "Separate stated rental information from terms needing clarification.",
        "区分通知已写信息和仍需询问的条件。",
      ],
      [
        "Hỏi chi phí và thời hạn bằng 是否、至少 mà không tự suy.",
        "Clarify costs and duration with 是否 and 至少 without inventing terms.",
        "用是否、至少询问费用和期限，不自行补出条件。",
      ],
    ],
    points: [
      p(
        [
          "Không ghi chưa phải miễn",
          "Omission is not inclusion",
          "未写不等于已包含",
        ],
        [
          "是否包括 hỏi có nằm trong giá không. 另算 là tính riêng; tin không nhắc điện nước không đủ để kết luận miễn phí hoặc đã gồm.",
          "是否包括 asks whether a cost is included. 另算 means charged separately; silence about utilities proves neither free service nor inclusion.",
          "是否包括询问费用是否在内。另算表示另计，未提水电不能证明免费或已包含。",
        ],
        [
          [
            "水电费是否包括在房租里？",
            "shuǐ diàn fèi shì fǒu bāo kuò zài fáng zū lǐ",
            "điện nước có gồm trong tiền nhà không?",
            "Are utilities included in the rent?",
          ],
          [
            "水电费需要另算。",
            "shuǐ diàn fèi xū yào lìng suàn",
            "điện nước cần tính riêng",
            "Utilities must be calculated separately",
          ],
        ],
      ),
      p(
        [
          "Tối thiểu và hẹn cụ thể",
          "Minimum duration and a specific appointment",
          "最低期限与具体约定",
        ],
        [
          "至少三个月 là mức tối thiểu, không phải chỉ được ở đúng ba tháng. 周末 trong tin được làm rõ thành thứ bảy ba giờ qua cuộc gọi.",
          "至少三个月 is a minimum, not a maximum or an exactly three-month term. The call narrows the notice's weekend viewing to Saturday at three.",
          "至少三个月是最低期限，不是只能住三个月。电话把周末看房落实为周六三点。",
        ],
        [
          [
            "最少需要租几个月？",
            "zuì shǎo xū yào zū jǐ gè yuè",
            "ít nhất cần thuê mấy tháng?",
            "What is the minimum rental period?",
          ],
          [
            "我看完房再决定。",
            "wǒ kàn wán fáng zài jué dìng",
            "tôi xem phòng xong rồi quyết định",
            "I will decide after viewing the room",
          ],
        ],
      ),
    ],
    vocabulary: [
      ["住处", "zhù chù", "chỗ ở", "accommodation", "居住的地方"],
      [
        "公告栏",
        "gōng gào lán",
        "bảng thông báo",
        "noticeboard",
        "张贴公开通知的地方",
      ],
      ["租房", "zū fáng", "thuê nhà", "rent accommodation", "付钱使用房屋"],
      ["房租", "fáng zū", "tiền thuê nhà", "rent", "租用房屋的费用"],
      [
        "水电费",
        "shuǐ diàn fèi",
        "phí điện nước",
        "utility costs",
        "用水用电的费用",
      ],
      ["包括", "bāo kuò", "bao gồm", "include", "算在里面"],
      ["房主", "fáng zhǔ", "chủ nhà", "owner", "拥有房屋的人"],
      ["另算", "lìng suàn", "tính riêng", "charge separately", "另外计算"],
      ["至少", "zhì shǎo", "ít nhất", "at least", "不能少于某个数量"],
      ["预算", "yù suàn", "ngân sách", "budget", "预先计划的费用"],
      [
        "采光",
        "cǎi guāng",
        "ánh sáng tự nhiên",
        "natural lighting",
        "室内获得自然光的情况",
      ],
      ["现场", "xiàn chǎng", "tại chỗ", "on site", "事情实际发生或所在的地点"],
    ],
    questions: [
      c(
        "通知写的每月房租是多少？",
        ["一千二百元", "三千元", "一百二十元", "还没写任何房租"],
        0,
        "通知明确一千二百元，未说包括水电。",
      ),
      c(
        "电话补充了什么费用信息？",
        ["水电费另算", "全部免费", "水电已包括", "必须买照片"],
        0,
        "房主说水电另算。",
      ),
      {
        ...c(
          "听课文，至少租多久？",
          ["三个月", "三天", "一年", "只能住一个月"],
          0,
          "至少三个月是最低期限。",
        ),
        skill: "listening",
      },
      c(
        "最后约好什么时候看房？",
        ["周六下午三点", "周日上午十点", "周五晚上九点", "下月三号早上"],
        0,
        "周末条件被电话具体化为周六三点。",
      ),
      c(
        "安还要在现场了解什么？",
        [
          "采光噪声和实际空间",
          "学校有没有名字",
          "朋友照片里的衣服",
          "公交车发动机型号",
        ],
        0,
        "这些情况不能只凭照片确定。",
      ),
      c(
        "哪种结论缺少依据？",
        [
          "通知没写的费用一定不用付",
          "房间目前还空着",
          "周六下午可以看房",
          "通知说可以做饭",
        ],
        0,
        "未写不等于免费，电话证实水电另计。",
      ),
      t(
        "补全表示费用不含在报价内、须另外计入的词：另___。只写汉字。",
        "算",
        "另算说明费用不包含在已报房租中。",
      ),
    ],
    sound: [
      "水电费是否包括在房租里？",
      "shuǐ diàn fèi shì fǒu bāo kuò zài fáng zū lǐ",
      [
        "Ngắt sau 水电费, hỏi trọn 是否包括, giữ rõ z trong 租 zū với zh. Chú giải giữ thanh gốc để đối chiếu chữ.",
        "Group 水电费 before 是否包括. Keep z in 租 zū distinct from zh; annotations retain citation tones for character matching.",
        "水电费后略停，是否包括连读清楚；区分租zū的z与zh，注音保留本调便于认字。",
      ],
    ],
    write: ["sentence", ["水电费是否包括在房租里？", "我看完房再决定。"]],
    speak: [
      [
        "Tóm tắt giá, phí thêm, thời hạn và điều cần xem trước khi quyết.",
        "Summarize rent, extra costs, minimum duration and checks before deciding.",
        "概括房租、另付费用、最低期限及决定前要看的情况。",
      ],
      "通知写每月房租一千二百元，离学校步行十分钟。电话里房主补充，水电费另算，至少租三个月。我约了周六下午三点看房，会问清费用怎么算，再看采光和噪声。照片不错也不能替代现场查看，我看完再决定。",
    ],
    review: [
      "Nêu hai điều tin không ghi rồi nhắc lại thông tin đã hỏi được.",
      "Name two omissions and recall the terms clarified by the call.",
      "说出通知的两个缺项，再复述电话确认的条件。",
    ],
  },
  {
    title: [
      "Đã thử nhưng chưa làm được",
      "Explaining an unsuccessful attempt",
      "说明试过但没成功的事",
    ],
    primarySkill: "listening",
    text: "小林要在周五以前交一份课堂报告。周四晚上，他已经写完内容，准备把文件发给老师。他第一次点发送时，网络断了，页面一直转，后来出现发送失败四个字。小林没有把点过按钮当成已经交上。他先检查文件还在不在电脑里，确认保存好了，再等网络恢复。第二次发送时，文件太大，系统还是没有收下。他按照页面说明，把图片缩小，重新检查文字是否清楚，然后第三次发送。这次页面显示提交成功，还给了一个编号。小林把编号和时间记下来，第二天又在作业列表里看见自己的文件，才放心。朋友问他昨天怎么没参加活动，他说，不是没有写完，而是写完以后没有马上交成，花时间解决了发送问题。",
    vi: "Lâm phải nộp báo cáo trước thứ sáu. Tối thứ năm đã viết xong, định gửi cô. Lần đầu mạng ngắt, trang xoay rồi báo gửi thất bại. Bạn không coi bấm nút là đã nộp, kiểm file vẫn trên máy và đã lưu rồi đợi mạng. Lần hai file quá lớn, hệ thống vẫn chưa nhận. Bạn theo chỉ dẫn giảm ảnh, kiểm chữ rõ rồi gửi lần ba. Trang báo thành công, cấp mã; Lâm ghi mã và giờ, hôm sau thấy file trong danh sách mới yên tâm. Bạn hỏi sao hôm qua vắng hoạt động, Lâm giải thích không phải chưa viết xong mà viết xong chưa gửi thành, mất thời gian xử lý.",
    en: "Lin must submit a class report before Friday. On Thursday evening the writing is finished, but the first upload loses its network connection, spins and reports failure. Pressing Send is not treated as submission. Lin checks that the file remains safely saved, waits for the connection and retries. The second attempt fails because the file is too large. Following the page instructions, Lin reduces image sizes, checks that the text is readable and tries a third time. This time the page reports successful submission and provides a reference number. Lin records the number and time, and feels reassured after also finding the file in the assignment list the next day. Asked about missing an activity, Lin explains that the writing was complete; solving the unsuccessful submission took the extra time.",
    objectives: [
      [
        "Dùng bổ ngữ kết quả tách hành động đã thử với kết quả đạt được.",
        "Use result complements to distinguish an attempted action from its outcome.",
        "用结果补语区分做过动作和取得结果。",
      ],
      [
        "Kể ba lần thử đúng lý do và bằng chứng kết quả.",
        "Retell three attempts with their causes and evidence of the outcome.",
        "按顺序说明三次尝试的原因和结果依据。",
      ],
    ],
    points: [
      p(
        [
          "写完 không phải 交成",
          "Writing finished is not submission achieved",
          "写完不等于交成",
        ],
        [
          "写完 cho biết nội dung xong; 交成 nói nộp thành công. 没有交成 phủ định kết quả, không khẳng định chưa bấm hoặc chưa viết.",
          "写完 means the content is finished; 交成 means submission succeeded. 没有交成 denies the outcome, not necessarily the attempt or completion of the writing.",
          "写完表示内容完成，交成表示提交成功。没有交成否定结果，不代表没点过或没写完。",
        ],
        [
          [
            "报告写完了，可是还没交成。",
            "bào gào xiě wán le kě shì hái méi jiāo chéng",
            "báo cáo đã viết xong nhưng chưa nộp thành công",
            "The report is written but submission has not succeeded",
          ],
          [
            "我点过发送，但没有发出去。",
            "wǒ diǎn guò fā sòng dàn méi yǒu fā chū qù",
            "tôi đã bấm gửi nhưng chưa gửi được",
            "I pressed Send but it did not go through",
          ],
        ],
      ),
      p(
        ["Xác nhận bằng kết quả", "Confirming with an outcome", "按结果确认"],
        [
          "Lần đầu do mạng, lần hai do dung lượng. Lần ba có thông báo thành công và mã; không lấy vòng xoay hay thao tác bấm làm bằng chứng đã nộp.",
          "The first failure is the connection and the second the size. The third has success and a reference number; a spinner or click is not equivalent evidence.",
          "第一次网络断，第二次文件大。第三次有成功提示和编号，转圈或点击本身都不证明提交完成。",
        ],
        [
          [
            "缩小图片以后再发送。",
            "suō xiǎo tú piàn yǐ hòu zài fā sòng",
            "giảm ảnh rồi gửi lại",
            "Reduce the images before sending again",
          ],
          [
            "这次我收到提交编号了。",
            "zhè cì wǒ shōu dào tí jiāo biān hào le",
            "lần này tôi nhận được mã nộp",
            "This time I received a submission reference",
          ],
        ],
      ),
    ],
    vocabulary: [
      ["报告", "bào gào", "báo cáo", "report", "说明学习或工作内容的材料"],
      ["文件", "wén jiàn", "tệp", "file", "电脑中保存的资料"],
      ["发送", "fā sòng", "gửi", "send", "把信息传给别人或系统"],
      ["网络", "wǎng luò", "mạng", "network", "连接设备传递信息的系统"],
      ["失败", "shī bài", "thất bại", "failure", "没有达到目的"],
      ["保存", "bǎo cún", "lưu", "save", "留下资料以便以后使用"],
      ["恢复", "huī fù", "khôi phục", "restore", "重新回到原有状态"],
      ["缩小", "suō xiǎo", "thu nhỏ", "reduce", "使大小变小"],
      ["提交", "tí jiāo", "nộp", "submit", "交给负责接收的一方"],
      ["成功", "chéng gōng", "thành công", "success", "达到预期目的"],
      ["编号", "biān hào", "mã số", "reference number", "用来识别记录的号码"],
      ["列表", "liè biǎo", "danh sách", "list", "按项排列的记录"],
    ],
    questions: [
      c(
        "周四晚上小林完成了什么？",
        ["报告内容", "参加活动", "所有同学的作业", "第一次就成功提交"],
        0,
        "写完内容和交成是两件事。",
      ),
      c(
        "第一次发送为何失败？",
        ["网络断了", "图片完全没有", "老师已收下", "他还没开始写报告"],
        0,
        "第一次断网，第二次才是太大。",
      ),
      {
        ...c(
          "听课文，第二次没交成的原因是什么？",
          ["文件太大", "没有任何内容", "电脑被搬走", "已经过了周日"],
          0,
          "第二次系统因大小没收下。",
        ),
        skill: "listening",
      },
      c(
        "第三次前他做了什么？",
        [
          "缩小图片并检查文字",
          "删掉全部文字",
          "只改电脑时间",
          "不再检查就离开",
        ],
        0,
        "按说明缩小图片且保证文字清楚。",
      ),
      c(
        "哪项是成功的明确依据？",
        ["成功提示和提交编号", "页面一直转", "点过一次按钮", "已经写完报告"],
        0,
        "第三次有明确结果，随后列表也能看到。",
      ),
      c(
        "他怎么解释没参加活动？",
        [
          "写完后解决提交问题",
          "没有写报告",
          "不想见朋友是原文原因",
          "一整晚网络始终正常",
        ],
        0,
        "他说不是没写完，而是没有马上交成。",
      ),
      t(
        "补全与失败相对的结果词：成___。只写汉字。",
        "功",
        "成功是达到目的，不是只试过动作。",
      ),
    ],
    sound: [
      "报告写完了，可是还没交成。",
      "bào gào xiě wán le kě shì hái méi jiāo chéng",
      [
        "Nhấn khác biệt 完 và 成, ngắt sau 了. 还 đọc hái; nói trọn 没交成 để không làm mất nghĩa chưa thành công.",
        "Stress 完 versus 成 and pause after 了. 还 is hái; keep 没交成 together to preserve the unsuccessful outcome.",
        "突出完与成的区别，了后停顿；还读hái，没交成连成一组，别丢掉否定结果。",
      ],
    ],
    write: [
      "sentence",
      ["报告写完了，可是还没交成。", "我把提交编号记下来了。"],
    ],
    speak: [
      [
        "Kể ba lần gửi và phân biệt viết xong với nộp thành công.",
        "Retell the three sends and distinguish writing from successful submission.",
        "复述三次发送，区分写完与交成。",
      ],
      "小林周四晚上已经写完报告。第一次发送时断网，第二次文件太大，都没交成。他缩小图片、检查文字后再发，第三次才显示成功并给了编号。第二天列表里也有文件。写完和点过发送不等于已经交上。",
    ],
    review: [
      "Nhớ hai nguyên nhân thất bại và bằng chứng thành công lần ba.",
      "Recall both failure causes and the evidence of success on the third attempt.",
      "回想前两次失败原因及第三次成功的依据。",
    ],
  },
  {
    title: [
      "Đọc quảng cáo cùng hai nhận xét",
      "Comparing an advert and two comments",
      "比较广告和两条使用评价",
    ],
    text: "下面是一家虚构商店的广告和两位顾客的留言。广告说，一款水杯重二百克，装满后容易随身带，保温时间长，适合上课和旅行。留言甲说，他每天走路上学，杯子放进书包不漏水，带着很方便；不过，他通常在两小时内喝完，没有试过更长时间的保温。留言乙说，她带杯子坐了一次长途车，六小时后水还是温的，但装满以后比自己原来用的塑料杯重。安想买一个主要在学校用的杯子。她发现广告的二百克指空杯，不是装水后的重量，两条留言也不是在同样条件下比较。她准备先看容量和清洗方法，再到店里拿一下实物。她认为留言能提供具体体验，但两个人的经历不能证明每个人都会觉得轻，也不能保证任何天气下都保温同样久。",
    vi: "Đây là quảng cáo cửa hàng hư cấu và hai nhận xét. Quảng cáo nói cốc nặng 200 gam, đổ đầy vẫn dễ mang, giữ nhiệt lâu, hợp đi học và du lịch. Người A đi bộ học, để trong cặp không rò, tiện mang; thường uống hết trong hai giờ, chưa thử lâu hơn. Người B đi xe đường dài một lần, sáu giờ sau nước còn ấm, nhưng đầy nặng hơn cốc nhựa cũ. An mua chủ yếu dùng trường, nhận thấy 200 gam là cốc rỗng, hai nhận xét cũng khác điều kiện. Bạn định xem dung tích, cách rửa rồi cầm thử ở cửa hàng. Trải nghiệm cho chi tiết, nhưng hai người không chứng minh ai cũng thấy nhẹ hoặc mọi thời tiết giữ nhiệt bằng nhau.",
    en: "A fictional shop advertises a cup weighing 200 grams, easy to carry when full, with long heat retention for classes and travel. Customer A walks to school and finds it convenient and leak-free in a bag, but usually finishes the drink within two hours and has not tested longer retention. Customer B used it on one long coach journey: the water was still warm after six hours, although the filled cup was heavier than the old plastic one. An mainly wants it for school and notices that 200 grams refers to the empty cup, and that the comments describe different conditions. An will check capacity and cleaning instructions before handling one in the shop. The comments provide specific experiences, but two users cannot establish that everyone finds it light or that retention is identical in all weather.",
    objectives: [
      [
        "Gán nhận định cho đúng quảng cáo hay người nhận xét.",
        "Attribute each claim to the advert or the correct customer.",
        "把说法归给广告或正确的评价者。",
      ],
      [
        "Nêu giới hạn khi hai trải nghiệm có điều kiện khác nhau.",
        "Explain limits when experiences use different conditions.",
        "说明两次体验条件不同带来的限制。",
      ],
    ],
    points: [
      p(
        ["Tách nguồn phát biểu", "Keep the speakers separate", "分清说法来源"],
        [
          "广告说 nêu lời bán hàng; 留言甲说 và 乙说 là hai trải nghiệm. A chưa thử sáu giờ, không được gán trải nghiệm của B cho cả hai.",
          "广告说 introduces sales claims; 甲说 and 乙说 introduce different experiences. A has not tested six hours, so B's observation must not be attributed to both.",
          "广告说是销售主张，甲说、乙说是不同体验。甲没测六小时，不能把乙的经历归给两人。",
        ],
        [
          [
            "甲没有试过更长时间。",
            "jiǎ méi yǒu shì guò gèng cháng shí jiān",
            "A chưa thử thời gian dài hơn",
            "A has not tested a longer period",
          ],
          [
            "乙说六小时后水还是温的。",
            "yǐ shuō liù xiǎo shí hòu shuǐ hái shì wēn de",
            "B nói sáu giờ sau nước vẫn ấm",
            "B says the water was still warm after six hours",
          ],
        ],
      ),
      p(
        ["Điều kiện và phạm vi", "Conditions and scope", "条件与范围"],
        [
          "空杯 và 装满后 khác trạng thái cân. 不一定 phủ định chắc chắn, không phủ định toàn bộ quảng cáo hay bảo ai cũng thấy nặng.",
          "An empty cup and a full cup have different weights. 不一定 denies certainty, not every advert claim and not a claim that everyone finds it heavy.",
          "空杯与装满后不是同一称重状态。不一定否定必然性，不是全盘否定广告，也不是说人人都觉得重。",
        ],
        [
          [
            "二百克是空杯的重量。",
            "èr bǎi kè shì kōng bēi de zhòng liàng",
            "hai trăm gam là trọng lượng cốc rỗng",
            "Two hundred grams is the empty cup's weight",
          ],
          [
            "别人觉得轻，我不一定也这样想。",
            "bié rén jué de qīng wǒ bù yī dìng yě zhè yàng xiǎng",
            "người khác thấy nhẹ, chưa chắc tôi cũng vậy",
            "Someone else's feeling that it is light may not be mine",
          ],
        ],
      ),
    ],
    vocabulary: [
      [
        "广告",
        "guǎng gào",
        "quảng cáo",
        "advertisement",
        "介绍商品以吸引购买的信息",
      ],
      ["顾客", "gù kè", "khách hàng", "customer", "购买商品的人"],
      ["留言", "liú yán", "lời nhận xét", "comment", "留下的文字信息"],
      ["克", "kè", "gam", "gram", "质量单位"],
      ["随身", "suí shēn", "bên mình", "on one's person", "带在身边"],
      ["保温", "bǎo wēn", "giữ nhiệt", "retain heat", "保持原有温度"],
      ["漏水", "lòu shuǐ", "rò nước", "leak", "水从不该流出的地方出来"],
      [
        "长途车",
        "cháng tú chē",
        "xe đường dài",
        "long-distance coach",
        "行驶较远路程的客车",
      ],
      ["塑料", "sù liào", "nhựa", "plastic", "一种可制成物品的材料"],
      ["重量", "zhòng liàng", "trọng lượng", "weight", "物品轻重的量"],
      ["容量", "róng liàng", "dung tích", "capacity", "能装东西的多少"],
      ["实物", "shí wù", "vật thật", "physical item", "实际存在的物品"],
    ],
    questions: [
      c(
        "二百克指什么？",
        ["空杯重量", "装满水总重量", "容量二百升", "六小时后的水温"],
        0,
        "正文明确是空杯，不是装满状态。",
      ),
      c(
        "哪位没有试过较长时间保温？",
        ["留言甲", "留言乙", "两位都测过六小时", "安已经测过一年"],
        0,
        "甲两小时内喝完，没有长时测试。",
      ),
      {
        ...c(
          "听课文，乙在六小时后观察到什么？",
          [
            "水还是温的",
            "杯子一定轻于所有杯子",
            "空杯变成两公斤",
            "杯子完全漏空",
          ],
          0,
          "乙一次长途车体验中水仍温。",
        ),
        skill: "listening",
      },
      c(
        "乙把装满的杯子与什么比较？",
        ["自己原来的塑料杯", "所有商店的空杯", "一辆长途车", "甲的书包"],
        0,
        "比较对象是乙原来的塑料杯。",
      ),
      c(
        "安准备先了解哪些信息？",
        [
          "容量和清洗方法",
          "店员是否参加比赛",
          "学校所有学生体重",
          "所有天气的未来温度",
        ],
        0,
        "她先查容量清洗，再拿实物。",
      ),
      c(
        "哪种结论超出两条留言？",
        [
          "任何天气下都保温一样久",
          "甲觉得随身带方便",
          "乙的旧杯较轻",
          "甲没测更长时间",
        ],
        0,
        "两次不同条件体验不足以支持所有天气保证。",
      ),
      t(
        "补全不是照片而是眼前具体东西的词：实___。只写汉字。",
        "物",
        "看实物可补充照片和留言不能提供的感觉。",
      ),
    ],
    sound: [
      "二百克是空杯的重量，不是装满后的重量。",
      "èr bǎi kè shì kōng bēi de zhòng liàng bù shì zhuāng mǎn hòu de zhòng liàng",
      [
        "Nhấn 空杯 và 装满后, phân biệt 重 zhòng với cách đọc chóng trong từ khác. 不是 thường đọc bú shì khi nối; chú giải giữ bù.",
        "Contrast 空杯 and 装满后. 重 is zhòng for weight here, not chóng. In connected 不是, 不 normally becomes bú; annotations retain bù.",
        "对比空杯与装满后；重量的重读zhòng，不是chóng。不是连读不常读bú，注音保留bù。",
      ],
    ],
    write: ["sentence", ["二百克是空杯的重量。", "两次体验的条件不一样。"]],
    speak: [
      [
        "Tóm tắt hai nhận xét và điều chưa đủ để kết luận khi mua.",
        "Summarize both comments and the uncertainty that matters before buying.",
        "概括两条评价及购买前仍不能确定的事。",
      ],
      "广告写空杯二百克，甲觉得上学带方便，但只在两小时内喝完。乙坐长途车六小时后水仍温，不过装满比原来的塑料杯重。条件不同，不能保证人人都觉得轻。我会查容量和清洗方法，再看实物。",
    ],
    review: [
      "Nhớ ai nói gì và một kết luận cần thêm bằng chứng.",
      "Recall who said what and one conclusion requiring more evidence.",
      "回想谁说了什么，以及一个仍需更多依据的结论。",
    ],
  },
  {
    title: [
      "Nêu ý kiến và thừa nhận ngoại lệ",
      "An opinion with an exception",
      "表达意见并承认例外",
    ],
    text: "班里讨论自习室能不能用手机。安认为应该把手机调成静音，因为突然响起的声音会打断别人。她还建议，较长的电话去门外接，不在座位上一直说话。小林赞成安静，却提醒大家，不能把使用手机都看成不学习。有的同学用手机查词、看老师发的材料，也有人需要接收家人的重要消息。安听后说，自己反对的是影响别人，不是反对所有手机用途。两人一起提出一个更清楚的建议：室内保持静音，学习时可以查资料；需要说话就暂时出去，回来继续学习。老师问，如果有人没有耳机却要听课堂录音怎么办。小林建议他先去允许播放声音的房间，或者借耳机。大家发现，说明理由并考虑不同需要，比只写一条不能用手机的规定更容易让人理解和遵守。",
    vi: "Lớp bàn có dùng điện thoại trong phòng tự học không. An muốn để im lặng vì tiếng bất ngờ cắt ngang người khác, cuộc gọi dài nên ra ngoài. Lâm đồng ý yên tĩnh nhưng nhắc dùng điện thoại không đồng nghĩa bỏ học: có người tra từ, đọc tài liệu cô gửi, nhận tin quan trọng từ nhà. An làm rõ phản đối gây ảnh hưởng chứ không phản đối mọi cách dùng. Hai bạn đề xuất im lặng trong phòng, được tra tài liệu; cần nói thì ra tạm rồi vào học. Cô hỏi người không tai nghe mà cần nghe bài ghi âm; Lâm gợi ý phòng cho phát tiếng hoặc mượn tai nghe. Lớp thấy giải thích lý do, tính nhu cầu khác nhau dễ hiểu và tuân thủ hơn một lệnh cấm tất cả.",
    en: "The class discusses phone use in the study room. An favours silent mode because sudden sounds interrupt others, and suggests taking longer calls outside. Lin agrees about quiet but objects to treating every phone use as a failure to study: some students look up words, read teacher materials or receive important family messages. An clarifies that the concern is disturbance, not all uses. Together they propose silent mode indoors, allowing study-related searches, with conversations taken temporarily outside. The teacher asks about someone without headphones who needs a class recording. Lin suggests a room where audio playback is permitted, or borrowing headphones. The class finds that explaining reasons and accommodating different needs makes a rule easier to understand and follow than a blanket ban.",
    objectives: [
      [
        "Nêu lập trường kèm lý do và giới hạn phạm vi.",
        "State a position with a reason and a clear scope.",
        "表达立场、理由及适用范围。",
      ],
      [
        "Thừa nhận ngoại lệ và sửa đề xuất cho nhu cầu khác.",
        "Acknowledge an exception and refine a proposal for another need.",
        "承认例外，按不同需要调整建议。",
      ],
    ],
    points: [
      p(
        [
          "反对的是 làm rõ mục tiêu",
          "反对的是 identifies the concern",
          "反对的是限定对象",
        ],
        [
          "反对的是影响别人 khoanh việc gây phiền. 不是反对所有用途 đính chính khái quát quá mức, vẫn giữ mục tiêu yên tĩnh.",
          "反对的是影响别人 narrows the objection to disturbance. 不是反对所有用途 corrects an overgeneralization while keeping the aim of quiet.",
          "反对的是影响别人限定反对对象。不是反对所有用途纠正过度概括，同时保留安静目标。",
        ],
        [
          [
            "我反对的是打断别人。",
            "wǒ fǎn duì de shì dǎ duàn bié rén",
            "điều tôi phản đối là cắt ngang người khác",
            "What I oppose is interrupting others",
          ],
          [
            "查词不等于不学习。",
            "chá cí bù děng yú bù xué xí",
            "tra từ không đồng nghĩa không học",
            "Looking up words does not mean not studying",
          ],
        ],
      ),
      p(
        ["Thừa nhận rồi điều chỉnh", "Acknowledge, then adjust", "承认后调整"],
        [
          "可以查资料 thừa nhận cách dùng học tập. Nếu cần tiếng, đổi nơi hoặc mượn tai nghe; đây là đề xuất lớp, không tự gán là quy định mọi thư viện.",
          "可以查资料 acknowledges learning uses. When sound is needed, change rooms or borrow headphones. This is the class proposal, not a claim about every library's policy.",
          "可以查资料承认学习用途。需出声时换地点或借耳机。这是班级建议，不是所有图书馆规定。",
        ],
        [
          [
            "室内可以查资料，但要静音。",
            "shì nèi kě yǐ chá zī liào dàn yào jìng yīn",
            "trong phòng được tra tài liệu nhưng để im lặng",
            "You may search study materials indoors but keep silent mode",
          ],
          [
            "需要接电话，就暂时出去。",
            "xū yào jiē diàn huà jiù zàn shí chū qù",
            "cần nghe điện thoại thì tạm ra ngoài",
            "If you need to take a call, go outside temporarily",
          ],
        ],
      ),
    ],
    vocabulary: [
      [
        "自习室",
        "zì xí shì",
        "phòng tự học",
        "study room",
        "供学生独立学习的房间",
      ],
      [
        "静音",
        "jìng yīn",
        "im lặng, tắt tiếng",
        "silent mode",
        "不发出声音的状态",
      ],
      ["打断", "dǎ duàn", "cắt ngang", "interrupt", "使正在进行的事中止"],
      ["赞成", "zàn chéng", "đồng ý", "agree with", "支持某种意见"],
      ["查词", "chá cí", "tra từ", "look up words", "查找词语的解释"],
      ["材料", "cái liào", "tài liệu", "materials", "学习工作所用的信息"],
      ["重要", "zhòng yào", "quan trọng", "important", "有较大意义"],
      ["用途", "yòng tú", "công dụng", "use", "使用的目的"],
      ["暂时", "zàn shí", "tạm thời", "temporarily", "在一段短时间内"],
      ["耳机", "ěr jī", "tai nghe", "headphones", "戴在耳边听声音的设备"],
      ["允许", "yǔn xǔ", "cho phép", "permit", "同意可以做"],
      ["遵守", "zūn shǒu", "tuân thủ", "follow a rule", "按规定行动"],
    ],
    questions: [
      c(
        "安主张静音的主要理由是什么？",
        [
          "避免声音打断别人",
          "所有手机都坏了",
          "不能阅读任何材料",
          "老师要求大家买新手机",
        ],
        0,
        "她的理由是减少对他人的影响。",
      ),
      c(
        "小林提出了什么例外？",
        [
          "手机可用于查词和看材料",
          "所有电话必须大声接",
          "自习室不需要学习",
          "每个人都没有手机",
        ],
        0,
        "他指出合法学习用途，未反对安静目标。",
      ),
      {
        ...c(
          "听课文，较长电话建议在哪里接？",
          ["门外", "座位上一直说", "讲台上开免提", "任何地方都不准接"],
          0,
          "到门外暂时接电话，再回来。",
        ),
        skill: "listening",
      },
      c(
        "没有耳机又需听录音，可以怎样做？",
        [
          "去可放声音的房间或借耳机",
          "在自习室最大音量播放",
          "宣布别人都不能学",
          "删去录音当作听过",
        ],
        0,
        "建议给声音需求提供替代办法。",
      ),
      c(
        "安最后反对的对象是什么？",
        ["影响别人", "一切查资料", "所有家人消息", "每种手机用途"],
        0,
        "她明确不是反对所有用途。",
      ),
      c(
        "哪项最好概括最终建议？",
        [
          "保持安静且照顾学习需要",
          "完全取消自习室",
          "有手机的人都不学习",
          "不必说明任何理由",
        ],
        0,
        "安静目标和不同需求被同时考虑。",
      ),
      t(
        "补全手机不响铃时采用的模式名称：静___。只写汉字。",
        "音",
        "静音处理声音，不等于禁止一切用途。",
      ),
    ],
    sound: [
      "我反对的是影响别人，不是所有手机用途。",
      "wǒ fǎn duì de shì yǐng xiǎng bié rén bù shì suǒ yǒu shǒu jī yòng tú",
      [
        "Ngắt trước 不是 để làm rõ giới hạn, phân biệt 用 yòng và 影 yǐng. Các nhóm thanh ba như 所有 theo nhịp tự nhiên, không đổi máy móc cả dãy.",
        "Pause before 不是 to clarify scope and distinguish 用 yòng from 影 yǐng. Phrase third-tone groups such as 所有 naturally rather than mechanically changing a whole sequence.",
        "不是前停顿说明范围，区分用yòng与影yǐng；所有等三声组按自然意群读，不机械改整串声调。",
      ],
    ],
    write: ["sentence", ["我反对的是影响别人。", "需要接电话，就暂时出去。"]],
    speak: [
      [
        "Nêu ý kiến, ví dụ ngoại lệ và đề xuất cân bằng.",
        "Give the opinion, an exception and the balanced proposal.",
        "说明意见、例外和兼顾需要的建议。",
      ],
      "我赞成自习室保持安静，因为声音会打断别人。但不能把使用手机都看成不学习，有人要查词或看材料。建议室内静音，接电话暂时出去。没有耳机要听录音，可以借耳机或去允许播放声音的房间。",
    ],
    review: [
      "Nhắc mục tiêu yên tĩnh mà vẫn giữ một cách dùng hợp lý.",
      "Recall the quiet-room goal while preserving one reasonable use.",
      "复述安静目标，同时保留一个合理用途。",
    ],
  },
  {
    title: [
      "Kể sự việc, tách điều biết và đoán",
      "Events, observations and guesses",
      "按顺序说事实并区分猜测",
    ],
    primarySkill: "listening",
    text: "周二下午，安在图书馆做完作业，去楼下买水。回到座位时，她发现桌上的蓝色笔袋不见了。她先回想自己最后一次用它的时间：两点十分还从里面拿过笔，两点半离开座位，五分钟后回来。邻座同学说，刚才有工作人员整理过桌面，但没看清他拿了什么。安一开始猜笔袋被别人带走了，却没有把猜测当作事实告诉大家。她先检查书包和椅子下面，再去服务台说明颜色、位置和时间。工作人员查了失物记录，告诉她，另一个学生在地上捡到蓝色笔袋，刚送来。安说出里面有两支黑笔和一把小尺，核对后领回。她后来向朋友说明，自己只知道笔袋一度不在桌上，不能因为有人整理桌面，就说那个人拿走了。确认前先讲看见的事，能避免把不完整信息传成指责。",
    vi: "Chiều thứ ba An làm bài ở thư viện rồi xuống mua nước. Về thấy túi bút xanh không trên bàn. Bạn nhớ 2:10 còn lấy bút, 2:30 rời chỗ, năm phút sau quay lại. Người cạnh nói nhân viên đã dọn mặt bàn nhưng không nhìn rõ cầm gì. An thoạt đoán có người mang đi, song không truyền như sự thật. Bạn kiểm cặp, dưới ghế rồi tả màu, vị trí, giờ ở quầy. Nhân viên tra sổ đồ thất lạc, nói một sinh viên nhặt túi xanh dưới đất vừa nộp. An tả hai bút đen, thước nhỏ để đối chiếu nhận lại. Kể bạn, An nhấn chỉ biết có lúc túi vắng trên bàn; thấy người dọn không đủ kết luận người ấy lấy. Kể điều quan sát trước xác minh giúp tránh biến tin thiếu thành cáo buộc.",
    en: "On Tuesday afternoon An finishes work in the library and goes downstairs for water. Back at the seat, the blue pencil case is missing from the desk. An last took a pen from it at 2:10, left at 2:30 and returned five minutes later. A neighbour saw a staff member tidying the desk but could not see what was held. An initially guesses that someone took the case, but does not report the guess as fact. After checking the bag and under the chair, An describes the colour, place and times at the desk. Staff consult lost-property records: another student found a blue case on the floor and has just handed it in. An identifies two black pens and a small ruler and collects it after checking. Later An explains that the case's absence did not establish that the person tidying had taken it. Reporting observations before confirmation avoids turning incomplete information into an accusation.",
    objectives: [
      [
        "Kể thứ tự bằng mốc giờ và điều trực tiếp quan sát.",
        "Retell a sequence using times and direct observations.",
        "用时间和直接观察到的事复述经过。",
      ],
      [
        "Gắn nhãn 猜、没看清 cho điều chưa xác nhận.",
        "Mark unconfirmed information with 猜 and 没看清.",
        "用猜、没看清标明尚未确认的信息。",
      ],
    ],
    points: [
      p(
        [
          "Nguồn biết tới đâu",
          "What each source actually knows",
          "各自知道多少",
        ],
        [
          "同学看见整理桌面 nhưng 没看清 cầm gì. Câu sau giới hạn lời chứng; không đổi thành nhìn rõ ai lấy túi.",
          "The neighbour saw desk tidying but 没看清 what was held. That limit matters: the account does not identify someone taking the case.",
          "同学看见整理桌面，却没看清拿了什么。后句限定观察，不能改成看清谁拿了笔袋。",
        ],
        [
          [
            "我看见有人整理桌面。",
            "wǒ kàn jiàn yǒu rén zhěng lǐ zhuō miàn",
            "tôi thấy có người dọn bàn",
            "I saw someone tidying the desk",
          ],
          [
            "可是我没看清他拿了什么。",
            "kě shì wǒ méi kàn qīng tā ná le shén me",
            "nhưng tôi chưa nhìn rõ người ấy cầm gì",
            "But I could not see clearly what the person held",
          ],
        ],
      ),
      p(
        ["先…再… và xác minh", "Sequence and verification", "顺序与核实"],
        [
          "先检查再说明 là thứ tự hành động. 猜 không phải 确认; câu về đồ nhặt dưới đất có từ hồ sơ và đối chiếu vật bên trong, không chứng minh ai làm rơi.",
          "先检查再说明 orders the actions. 猜 is not 确认; the record and identified contents support recovery from lost property, not who dropped it.",
          "先检查再说明排列动作。猜不等于确认；记录与内部物品核对支持领回失物，不证明谁使它掉落。",
        ],
        [
          [
            "我猜有人带走了，但还没确认。",
            "wǒ cāi yǒu rén dài zǒu le dàn hái méi què rèn",
            "tôi đoán có người mang đi nhưng chưa xác nhận",
            "I guess someone took it, but that is unconfirmed",
          ],
          [
            "先查记录，再核对物品。",
            "xiān chá jì lù zài hé duì wù pǐn",
            "tra ghi chép trước rồi đối chiếu vật",
            "Check the record first, then compare the item",
          ],
        ],
      ),
    ],
    vocabulary: [
      ["笔袋", "bǐ dài", "túi bút", "pencil case", "装笔等文具的袋子"],
      ["邻座", "lín zuò", "chỗ bên cạnh", "neighbouring seat", "旁边的座位"],
      ["整理", "zhěng lǐ", "sắp xếp", "tidy", "使东西有条理"],
      ["桌面", "zhuō miàn", "mặt bàn", "desktop", "桌子的上面"],
      ["猜测", "cāi cè", "suy đoán", "guess", "根据不完整信息作判断"],
      ["事实", "shì shí", "sự thật", "fact", "实际发生或存在的情况"],
      ["检查", "jiǎn chá", "kiểm tra", "inspect", "查看是否有问题或遗漏"],
      ["失物", "shī wù", "đồ thất lạc", "lost property", "遗失的东西"],
      ["记录", "jì lù", "ghi chép", "record", "写下的情况资料"],
      [
        "捡到",
        "jiǎn dào",
        "nhặt được",
        "find and pick up",
        "拾起别人遗落的东西",
      ],
      ["领回", "lǐng huí", "nhận lại", "reclaim", "领取属于自己的东西"],
      [
        "指责",
        "zhǐ zé",
        "chỉ trích, cáo buộc",
        "accusation",
        "指出别人应负责任",
      ],
    ],
    questions: [
      c(
        "安几点离开座位？",
        ["两点半", "两点十分", "三点半", "五点"],
        0,
        "两点十分是用笔，离开为两点半。",
      ),
      c(
        "邻座直接看见了什么？",
        [
          "工作人员整理桌面",
          "工作人员拿走蓝笔袋",
          "安把笔袋扔掉",
          "有人把笔袋卖了",
        ],
        0,
        "他没看清拿了什么，不能扩大观察。",
      ),
      {
        ...c(
          "听课文，安离开多久后回来？",
          ["五分钟", "五十分钟", "两个小时", "三天"],
          0,
          "两点半离开，五分钟后回来。",
        ),
        skill: "listening",
      },
      c(
        "服务台的记录说谁送来笔袋？",
        ["在地上捡到的学生", "公告里的房主", "送货员", "教练"],
        0,
        "另一学生捡到后刚送来。",
      ),
      c(
        "安怎样核对身份信息？",
        [
          "说出两支黑笔和小尺",
          "只说有人一定拿走",
          "不看物品就带走",
          "改称自己的袋子是红色",
        ],
        0,
        "内部物品细节帮助确认归属。",
      ),
      c(
        "什么结论仍没有被证明？",
        [
          "整理桌面的人拿走笔袋",
          "安最后领回蓝笔袋",
          "笔袋曾不在桌上",
          "学生把笔袋交到服务台",
        ],
        0,
        "整理与失物同时出现，不证明那个人拿走。",
      ),
      t(
        "补全与猜测相对、表示确有其事的词：事___。只写汉字。",
        "实",
        "事实须与未证实的猜测分开。",
      ),
    ],
    sound: [
      "我没看清他拿了什么，所以还不能确定。",
      "wǒ méi kàn qīng tā ná le shén me suǒ yǐ hái bù néng què dìng",
      [
        "Nhấn 没看清 và 还不能, không bỏ từ phủ định. 清 qīng cần bật hơi, khác jīng; chia câu ở 所以.",
        "Stress 没看清 and 还不能 without dropping the negatives. 清 qīng has an aspirated initial, unlike jīng; phrase at 所以.",
        "突出没看清、还不能，不丢否定；清qīng的q送气，区别于jīng，在所以处划意群。",
      ],
    ],
    write: ["sentence", ["我没看清他拿了什么。", "这只是猜测，还没有确认。"]],
    speak: [
      [
        "Kể mốc giờ, lời chứng giới hạn và kết quả mà không cáo buộc.",
        "Retell the timeline, limited observation and outcome without an unsupported accusation.",
        "复述时间、观察限制和结果，不作无依据指责。",
      ],
      "安两点半离开座位，五分钟后发现蓝色笔袋不在桌上。同学看见工作人员整理，但没看清他拿什么。安检查后去服务台，得知学生捡到并送来。核对笔和尺后她领回了。不能因此说整理的人拿走了。",
    ],
    review: [
      "Tách ba điều có nguồn xác nhận và một suy đoán không đủ chứng cứ.",
      "Separate three supported observations from one unproven guess.",
      "区分三项有来源的情况与一个未证明的猜测。",
    ],
  },
  {
    title: [
      "Tóm tắt buổi chia sẻ cho bạn vắng",
      "Summarizing a talk for an absent classmate",
      "为缺席同学概括短讲",
    ],
    text: "周四老师用十分钟介绍下周小组展示的准备办法，小林因为去办理学生卡没有听到。安没有把整段话一字不差地重复，而是先告诉他最重要的任务：每组选择一个校园问题，提出一个可实行的改进建议，周二上课时展示。老师建议先了解实际情况，再分工找资料，最后一起检查内容是否前后一致。展示不超过五分钟，每个人都要说一部分。老师还特别说明，网上找到的照片要注明来源，不能把别人的调查结果说成自己做的。安把这些要求分成任务、时间和注意事项三部分，发给小林。小林问，报告要不要打印。安记得老师说展示文件要提前上传，却不记得是否提过纸质材料，于是没有直接回答不需要，而是说这点还没确认，会去问老师。她把确定的内容和待问的问题分开，免得补出老师没说过的话。",
    vi: "Thứ năm cô dành mười phút nói cách chuẩn bị thuyết trình nhóm tuần sau; Lâm đi làm thẻ nên vắng. An không lặp từng chữ mà nêu nhiệm vụ chính: chọn vấn đề trong trường, đề xuất cải tiến thực hiện được, trình bày tiết thứ ba. Cô gợi ý tìm hiểu thực tế, chia việc tìm tài liệu rồi kiểm tính nhất quán. Thời lượng không quá năm phút, ai cũng nói một phần. Ảnh mạng phải ghi nguồn, không nhận khảo sát người khác là của mình. An gửi Lâm theo ba nhóm nhiệm vụ, giờ hạn và lưu ý. Lâm hỏi có in không; An nhớ cần tải tệp trước nhưng không nhớ cô nói giấy, nên không trả lời chắc là khỏi in mà ghi còn phải hỏi. Bạn tách điều chắc và câu cần hỏi, tránh thêm lời cô chưa nói.",
    en: "On Thursday the teacher gives a ten-minute talk about next week's group presentations. Lin misses it while arranging a student card. Rather than repeat every word, An starts with the task: choose a campus problem, propose a practical improvement and present in Tuesday's class. The suggested sequence is to understand the situation, divide information gathering and check consistency together. Presentations must last no more than five minutes, with everyone speaking. Online photographs need source credits, and other people's surveys must not be claimed as the group's own. An messages Lin under task, time and cautions. Asked about printing, An remembers the requirement to upload presentation files in advance but cannot recall any paper requirement. Instead of saying no printing is needed, An marks it as unconfirmed and will ask the teacher, keeping known information separate from missing details.",
    objectives: [
      [
        "Tóm tắt nhiệm vụ, hạn và yêu cầu thay vì lặp nguyên văn.",
        "Summarize the task, timing and requirements instead of repeating verbatim.",
        "概括任务、时间和要求，而不是逐字重复。",
      ],
      [
        "Báo điều không nhớ rõ bằng 还没确认 thay vì tự điền.",
        "Use 还没确认 for uncertain recall instead of filling a gap.",
        "用还没确认说明记忆不清，不自行补全。",
      ],
    ],
    points: [
      p(
        [
          "Chọn ý chính để chuyển",
          "Select actionable main points",
          "按行动提取要点",
        ],
        [
          "任务、时间、注意事项 giúp bạn vắng biết làm gì, lúc nào và cần giữ điều gì. 不超过五分钟 gồm đúng năm phút, không có nghĩa tối thiểu năm.",
          "Task, timing and cautions tell an absent classmate what to do, when and under which constraints. 不超过五分钟 allows five exactly; it is not a five-minute minimum.",
          "任务、时间、注意事项让缺席者知道做什么、何时做和限制。不超过五分钟允许正好五分钟，不是至少五分钟。",
        ],
        [
          [
            "每个人都要说一部分。",
            "měi gè rén dōu yào shuō yī bù fen",
            "mỗi người đều phải nói một phần",
            "Everyone must speak for part of it",
          ],
          [
            "展示不能超过五分钟。",
            "zhǎn shì bù néng chāo guò wǔ fēn zhōng",
            "trình bày không được quá năm phút",
            "The presentation must not exceed five minutes",
          ],
        ],
      ),
      p(
        [
          "Không nhớ không phải không cần",
          "Not recalled does not mean not required",
          "没记住不等于不需要",
        ],
        [
          "记得上传 là điều An nhớ rõ. Không nhớ giấy thì ghi 待确认, hỏi lại cô; không suy từ định dạng điện tử rằng giấy bị cấm hoặc không cần.",
          "Uploading is clearly recalled. The paper question is pending confirmation; an electronic file requirement does not establish whether paper is required or prohibited.",
          "上传是记得的要求，纸质材料则待确认。要求电子文件不能推出纸张必需、免交或禁止。",
        ],
        [
          [
            "上传要求我记得，打印还没确认。",
            "shàng chuán yāo qiú wǒ jì de dǎ yìn hái méi què rèn",
            "yêu cầu tải tôi nhớ, in thì chưa xác nhận",
            "I recall the upload requirement; printing is unconfirmed",
          ],
          [
            "我问清楚以后再告诉你。",
            "wǒ wèn qīng chu yǐ hòu zài gào su nǐ",
            "tôi hỏi rõ rồi báo bạn",
            "I will tell you after checking",
          ],
        ],
      ),
    ],
    vocabulary: [
      ["办理", "bàn lǐ", "làm thủ tục", "arrange officially", "按程序处理事务"],
      ["展示", "zhǎn shì", "trình bày", "present", "向别人说明或展现内容"],
      ["校园", "xiào yuán", "khuôn viên trường", "campus", "学校的范围"],
      ["实行", "shí xíng", "thực hiện", "put into practice", "把办法付诸行动"],
      ["改进", "gǎi jìn", "cải tiến", "improve", "改变做法使其更好"],
      ["分工", "fēn gōng", "chia việc", "divide tasks", "把工作分给不同的人"],
      ["一致", "yī zhì", "nhất quán", "consistent", "没有相互冲突"],
      ["注明", "zhù míng", "ghi rõ", "state explicitly", "用文字写清楚"],
      ["来源", "lái yuán", "nguồn", "source", "信息或材料从哪里来"],
      ["事项", "shì xiàng", "hạng mục việc", "matter", "需要注意或处理的事情"],
      ["上传", "shàng chuán", "tải lên", "upload", "从本地传文件到系统"],
      ["纸质", "zhǐ zhì", "bản giấy", "paper-based", "以纸张为载体的"],
    ],
    questions: [
      c(
        "小林为什么没听到介绍？",
        ["去办理学生卡", "不愿听任何课", "在公园比赛", "已经交完打印材料"],
        0,
        "办理学生卡是给出的原因。",
      ),
      c(
        "小组要提出什么？",
        [
          "校园问题的可实行改进建议",
          "一份没有主题的广告",
          "全校所有人的成绩",
          "不说明来源的照片合集",
        ],
        0,
        "任务包括校园问题和可行改进。",
      ),
      {
        ...c(
          "听课文，展示最长多久？",
          ["五分钟", "十分钟", "三十分钟", "至少一小时"],
          0,
          "十分钟是老师介绍，不是小组展示上限。",
        ),
        skill: "listening",
      },
      c(
        "什么时候展示？",
        ["周二上课时", "周四当天已经完成", "明年周日", "没有任何时间要求"],
        0,
        "老师说下周周二课上展示。",
      ),
      c(
        "使用网上照片要做什么？",
        [
          "注明来源",
          "声称都是自己拍的",
          "删去所有出处",
          "只要下载就算自己创作",
        ],
        0,
        "明确要求注明来源。",
      ),
      c(
        "打印要求应该怎样转告？",
        [
          "还没确认，需问老师",
          "肯定禁止打印",
          "一定交十份",
          "完全没有任何文件要求",
        ],
        0,
        "安不记得纸质要求，不能填补成确定答案。",
      ),
      t(
        "补全把本地文件交给网上系统的动作：上___。只写汉字。",
        "传",
        "上传要求是已知，纸质材料仍待确认。",
      ),
    ],
    sound: [
      "展示不超过五分钟，打印要求还没确认。",
      "zhǎn shì bù chāo guò wǔ fēn zhōng dǎ yìn yāo qiú hái méi què rèn",
      [
        "Ngắt giữa giới hạn đã rõ và yêu cầu chưa xác nhận. 要求 dùng yāo qiú; giữ đủ 没 trong 还没确认.",
        "Pause between the known limit and the unconfirmed requirement. 要求 is yāo qiú; preserve 没 in 还没确认.",
        "明确时限与待确认事项之间停顿；要求读yāo qiú，读出还没确认中的没。",
      ],
    ],
    write: ["sentence", ["展示不能超过五分钟。", "打印要求还没有确认。"]],
    speak: [
      [
        "Báo nhiệm vụ, hạn, nguồn ảnh và điều cần hỏi lại.",
        "Report the task, timing, photo credits and remaining question.",
        "说明任务、时间、图片来源要求及待问问题。",
      ],
      "我们要选一个校园问题，提出可实行的改进建议，下周二上课展示，不能超过五分钟。每个人都要说，网上照片要注明来源，文件提前上传。打印要求我还没确认，会问老师以后再告诉你，不能自己补出答案。",
    ],
    review: [
      "Tóm tắt bằng ba nhóm, tách riêng câu hỏi chưa có đáp án.",
      "Summarize under three categories and keep the unanswered question separate.",
      "按三类概括，把尚未解答的问题单独列出。",
    ],
  },
  {
    title: [
      "Đọc quy trình dịch vụ và tìm bước thiếu",
      "Finding a missing step in a service process",
      "读服务流程并找出漏掉的步骤",
    ],
    text: "社区活动中心新开了体育用品借用服务。这里的通知是虚构的课堂材料：居民先在服务台查询有没有需要的用品，再出示借用卡，填写用品编号和预计归还日期。工作人员检查用品后，把领取记录交给借用人，双方确认没有问题，才可以带走。归还时也要到服务台检查，不能直接放回架子上。安想借两副球拍，看见架子上还有，就准备拿走。小林提醒她，看见用品不等于已经办完手续。安已经查询并出示卡，却忘了填写编号和日期。她回到服务台补上这一项，再和工作人员查看球拍，记下原有的小划痕，拿到记录后才离开。她发现通知不只是告诉大家有东西可借，还说明如何明确借了什么、什么时候归还以及物品原来的情况。这样归还时才能核对，而不是靠记忆争论。",
    vi: "Trung tâm cộng đồng mở dịch vụ mượn dụng cụ thể thao. Thông báo hư cấu cho lớp học: hỏi quầy còn đồ, xuất thẻ, điền mã và ngày dự kiến trả. Nhân viên kiểm đồ, giao biên nhận, hai bên xác nhận mới mang đi; lúc trả cũng kiểm ở quầy, không tự đặt lên kệ. An muốn hai bộ vợt, thấy còn định lấy. Lâm nhắc thấy đồ không đồng nghĩa xong thủ tục. An đã hỏi và xuất thẻ, còn thiếu ghi mã/ngày. Bạn quay lại bổ sung, kiểm vợt cùng nhân viên, ghi vết xước cũ rồi nhận giấy mới đi. An hiểu quy trình giúp rõ mượn gì, trả khi nào, tình trạng ban đầu để đối chiếu khi trả, tránh cãi bằng trí nhớ.",
    en: "A community centre opens a sports-equipment loan service. This fictional classroom notice requires residents to ask about availability, show a borrowing card and record the item number and expected return date. Staff inspect the item and issue a collection record; both parties confirm before it leaves. Returns also need a desk inspection rather than being placed straight on a shelf. Wanting two sets of rackets, An sees some available and prepares to take them. Lin points out that seeing stock does not complete the process. An has asked and shown the card but omitted the number and date. An returns to fill them in, checks the rackets with staff, notes an existing scratch and leaves only after receiving the record. The process clarifies what was borrowed, when it is due and its original condition, enabling a check on return instead of an argument from memory.",
    objectives: [
      [
        "Đối chiếu hành động với quy trình để tìm bước còn thiếu.",
        "Compare actions with a procedure to locate an omitted step.",
        "对照操作与流程，找出缺少的一步。",
      ],
      [
        "Dùng 才说明 điều kiện phải xong trước khi mang đồ đi.",
        "Use 才 to express the condition required before taking an item.",
        "用才说明带走物品前须完成的条件。",
      ],
    ],
    points: [
      p(
        [
          "Có đồ chưa phải đã mượn",
          "Available is not already borrowed",
          "有库存不等于已借好",
        ],
        [
          "先…再… dẫn các bước, nhưng đối chiếu phải xem bước thực làm. An đã hỏi và xuất thẻ, chỉ thiếu điền mã/ngày; không bắt làm lại bước khác mà không có lý do.",
          "先…再… orders steps, but compare the actions actually completed. An has asked and shown the card; the missing number and date are the identified gap.",
          "先……再……排列步骤，但要核对已完成动作。安已查询和出示卡，漏的是编号和日期，不是所有步骤都没做。",
        ],
        [
          [
            "出示卡以后，还要填写编号。",
            "chū shì kǎ yǐ hòu hái yào tián xiě biān hào",
            "xuất thẻ rồi còn phải điền mã",
            "After showing the card, enter the item number too",
          ],
          [
            "看见有球拍，不等于办完手续。",
            "kàn jiàn yǒu qiú pāi bù děng yú bàn wán shǒu xù",
            "thấy có vợt không đồng nghĩa xong thủ tục",
            "Seeing rackets does not mean the procedure is complete",
          ],
        ],
      ),
      p(
        ["Xác nhận rồi mới mang", "Confirm before taking", "确认后才带走"],
        [
          "双方确认后才可以 là điều kiện trước khi rời quầy. 原有划痕 phải ghi như cũ, không tự suy người mượn làm hỏng; trả tại quầy vẫn là bước riêng.",
          "双方确认后才可以 makes mutual confirmation a prerequisite. An existing scratch is recorded as pre-existing, not attributed to the borrower. Return inspection remains a separate step.",
          "双方确认后才可以把确认作为前提。原有划痕须按原状记录，不能自动归责借用人；归还检查也是独立步骤。",
        ],
        [
          [
            "双方确认后才可以带走。",
            "shuāng fāng què rèn hòu cái kě yǐ dài zǒu",
            "hai bên xác nhận rồi mới mang đi",
            "Take it only after both parties confirm",
          ],
          [
            "归还时也要到服务台检查。",
            "guī huán shí yě yào dào fú wù tái jiǎn chá",
            "lúc trả cũng phải tới quầy kiểm",
            "Have it checked at the desk when returning it too",
          ],
        ],
      ),
    ],
    vocabulary: [
      ["社区", "shè qū", "cộng đồng dân cư", "community", "居民生活的区域"],
      ["用品", "yòng pǐn", "đồ dùng", "equipment", "用于某种活动的物品"],
      ["借用", "jiè yòng", "mượn dùng", "borrow for use", "暂时使用别人的物品"],
      ["居民", "jū mín", "cư dân", "resident", "在当地居住的人"],
      ["查询", "chá xún", "hỏi tra thông tin", "inquire", "查找所需信息"],
      ["出示", "chū shì", "xuất trình", "show", "拿出来让人查看"],
      ["填写", "tián xiě", "điền", "fill in", "在指定地方写入资料"],
      ["归还", "guī huán", "trả lại", "return", "把借来的东西还给对方"],
      ["领取", "lǐng qǔ", "nhận lấy", "collect", "按手续拿到物品"],
      ["双方", "shuāng fāng", "hai bên", "both parties", "参与事情的两方"],
      ["手续", "shǒu xù", "thủ tục", "procedure", "办事须完成的步骤"],
      ["划痕", "huá hén", "vết xước", "scratch mark", "表面被划出的痕迹"],
    ],
    questions: [
      c(
        "出示借用卡前应该先做什么？",
        ["查询所需用品", "直接把用品带走", "删掉所有记录", "把物品放回家中"],
        0,
        "流程先查询，再出示卡。",
      ),
      c(
        "安漏了哪一步？",
        ["填写编号和归还日期", "出示借用卡", "询问有没有用品", "去活动中心"],
        0,
        "这些其他步骤已经完成，遗漏是填写。",
      ),
      {
        ...c(
          "听课文，安要借什么？",
          ["两副球拍", "两台洗衣机", "三张学生卡", "一本广告书"],
          0,
          "她想借两副球拍。",
        ),
        skill: "listening",
      },
      c(
        "什么时候才可以带走用品？",
        [
          "双方检查确认并拿到记录后",
          "只看见架上有物品",
          "从来不登记",
          "还没出示卡以前",
        ],
        0,
        "检查、确认和领取记录完成后才能离开。",
      ),
      c(
        "小划痕怎样处理？",
        [
          "作为原有情况记下",
          "一定说是安造成的",
          "不给任何人看",
          "改成物品全新无痕",
        ],
        0,
        "记录原有划痕以便归还核对。",
      ),
      c(
        "归还时怎样做？",
        [
          "到服务台检查",
          "自己放架上就走",
          "只告诉朋友不用还",
          "再拿走其他物品",
        ],
        0,
        "通知要求服务台检查，不能只放回。",
      ),
      t(
        "补全把借来东西交回的词：归___。只写汉字。",
        "还",
        "归还中的还读huán，表示交回。",
      ),
    ],
    sound: [
      "双方确认后才可以带走，归还时也要检查。",
      "shuāng fāng què rèn hòu cái kě yǐ dài zǒu guī huán shí yě yào jiǎn chá",
      [
        "Nối 归还 guī huán, khác 还要 hái yào. Ngắt hai điều kiện mang và trả, nhấn 才.",
        "Read 归还 as guī huán, unlike hái in 还要. Separate taking and return conditions, emphasizing 才.",
        "归还读guī huán，区别还要的hái；带走与归还条件之间停顿，突出才。",
      ],
    ],
    write: ["sentence", ["我还要填写编号和日期。", "双方确认后才可以带走。"]],
    speak: [
      [
        "Chỉ bước An thiếu và kể việc cần làm khi nhận/trả.",
        "Identify An's missing step and explain collection and return requirements.",
        "指出安遗漏的一步，并说明领取和归还要求。",
      ],
      "安已经查询用品并出示借用卡，却忘了写编号和归还日期。她补写后和工作人员检查球拍，记下原有划痕，拿到记录才带走。归还也要到服务台检查，不能直接放架子上。看到有用品不等于手续已完成。",
    ],
    review: [
      "Kể bước đã xong trước khi tìm bước thiếu, rồi nêu điều kiện rời quầy.",
      "Recall completed steps before identifying the gap, then state the condition for leaving.",
      "先说已完成步骤，再找缺项并说明离开前提。",
    ],
  },
  {
    title: [
      "Hẹn học với cam kết có điều kiện",
      "Negotiating a conditional study plan",
      "用有条件的承诺商量学习时间",
    ],
    primarySkill: "listening",
    text: "安和小林想在周末一起练口语。安周六上午有课，下午两点以后有空；小林下午三点要帮家里搬东西，不知道几点结束。小林先说，如果五点前忙完，就五点半到学校见。安提醒，这还不是确定的约定，因为结束时间可能更晚。她建议先找两人都能确定的时间。两人核对日程，发现周日上午十点都没有别的安排，于是把这时作为正式练习时间，地点定在学校的讨论室。他们还约定，周六如果小林提前忙完，可以临时加练二十分钟，但要先发消息，收到安的回复再出发。安把最后安排写成两行：周日十点正式练习；周六加练需双方再确认。小林觉得这样更清楚，不会把一个带有如果的想法误当成对方一定会到场的承诺，也不会因为临时加练取消原来的安排。",
    vi: "An và Lâm muốn luyện nói cuối tuần. An học sáng thứ bảy, rảnh sau hai giờ; Lâm ba giờ phụ chuyển đồ, chưa biết xong lúc nào. Lâm nói nếu xong trước năm thì năm rưỡi gặp trường. An nhắc còn điều kiện, chưa chắc lịch; đề nghị tìm giờ cả hai xác định được. Đối chiếu thấy chủ nhật mười giờ đều rảnh, chốt ở phòng thảo luận. Nếu thứ bảy Lâm xong sớm có thể tập thêm hai mươi phút, nhưng phải nhắn và đợi An trả lời rồi mới đi. An ghi hai dòng: lịch chính chủ nhật mười giờ; tập thêm thứ bảy cần xác nhận. Nhờ vậy không coi ý tưởng có nếu là lời hứa chắc tới, cũng không để buổi thêm tự hủy lịch chính.",
    en: "An and Lin want weekend speaking practice. An has class Saturday morning and is free after two; Lin helps move things at three and does not know the finishing time. Lin proposes meeting at school at five thirty if finished before five. An notes that this remains conditional and suggests finding a time both can confirm. Their calendars show Sunday at ten is free, so they make that the formal session in the school discussion room. An extra twenty minutes on Saturday is possible if Lin finishes early, but only after messaging and receiving An's reply before setting off. An writes two lines: the confirmed Sunday session and Saturday practice requiring mutual confirmation. This avoids treating an 'if' proposal as guaranteed attendance or letting an optional extra silently cancel the original plan.",
    objectives: [
      [
        "Tách lời hẹn chắc với đề xuất chứa 如果.",
        "Separate a confirmed appointment from a proposal containing 如果.",
        "区分确定约定与带如果的建议。",
      ],
      [
        "Chốt giờ chung, cách xác nhận và lịch dự phòng rõ ràng.",
        "Confirm a shared time, confirmation method and clear additional option.",
        "明确共同时间、确认办法和额外安排。",
      ],
    ],
    points: [
      p(
        [
          "Nếu thì chưa phải chắc",
          "Conditional is not guaranteed",
          "有条件不是保证",
        ],
        [
          "如果五点前忙完 giới hạn lời đề xuất. Năm rưỡi không phải lịch đã chốt vì chưa biết khi nào xong; đừng bỏ 如果 khi chuyển lời.",
          "如果五点前忙完 limits the proposal. Five thirty is not confirmed because the finishing time is unknown; preserve 如果 when reporting it.",
          "如果五点前忙完给建议加条件。结束时间未知，五点半不能算定好，转述时不能删掉如果。",
        ],
        [
          [
            "如果五点前忙完，就五点半见。",
            "rú guǒ wǔ diǎn qián máng wán jiù wǔ diǎn bàn jiàn",
            "nếu xong trước năm thì gặp năm rưỡi",
            "If finished before five, meet at five thirty",
          ],
          [
            "这个时间还需要确认。",
            "zhè gè shí jiān hái xū yào què rèn",
            "giờ này vẫn cần xác nhận",
            "This time still needs confirmation",
          ],
        ],
      ),
      p(
        [
          "Phân lịch chính và thêm",
          "Separate the main and extra sessions",
          "正式与加练分开",
        ],
        [
          "周日 là buổi chắc; 周六 chỉ thêm khi có phản hồi. 收到回复再出发 yêu cầu chờ trả lời, không coi đã gửi là đã được đồng ý.",
          "Sunday is confirmed; Saturday is extra and depends on a reply. 收到回复再出发 requires receiving confirmation, not merely sending a message.",
          "周日正式安排已定，周六只是加练且要回复。收到回复再出发要求等到回应，不把发出消息等于已同意。",
        ],
        [
          [
            "周日十点是正式安排。",
            "zhōu rì shí diǎn shì zhèng shì ān pái",
            "chủ nhật mười giờ là lịch chính",
            "Sunday at ten is the confirmed arrangement",
          ],
          [
            "收到回复以后再出发。",
            "shōu dào huí fù yǐ hòu zài chū fā",
            "nhận phản hồi rồi mới đi",
            "Set off only after receiving a reply",
          ],
        ],
      ),
    ],
    vocabulary: [
      ["口语", "kǒu yǔ", "khẩu ngữ, kỹ năng nói", "speaking", "口头使用的语言"],
      ["有空", "yǒu kòng", "rảnh", "be available", "有可用的时间"],
      ["忙完", "máng wán", "xong việc", "finish being busy", "把忙的事情做完"],
      [
        "约定",
        "yuē dìng",
        "thỏa thuận, cuộc hẹn",
        "agreement",
        "双方商定的安排",
      ],
      ["日程", "rì chéng", "lịch trình", "schedule", "按日期时间安排的事情"],
      ["正式", "zhèng shì", "chính thức", "formal", "明确确定的"],
      [
        "讨论室",
        "tǎo lùn shì",
        "phòng thảo luận",
        "discussion room",
        "供交流讨论使用的房间",
      ],
      [
        "临时",
        "lín shí",
        "phát sinh tạm thời",
        "at short notice",
        "事先未完全安排的",
      ],
      [
        "加练",
        "jiā liàn",
        "luyện thêm",
        "extra practice",
        "在原计划外增加练习",
      ],
      ["双方", "shuāng fāng", "hai bên", "both parties", "参加约定的两方"],
      ["出发", "chū fā", "xuất phát", "set off", "离开原地前往目的地"],
      ["承诺", "chéng nuò", "cam kết", "commitment", "答应做到某事"],
    ],
    questions: [
      c(
        "安周六什么时候以后有空？",
        ["下午两点", "上午十点", "晚上十点", "全天都不在"],
        0,
        "她上午有课，下午两点以后有空。",
      ),
      c(
        "小林周六不确定的是什么？",
        ["搬东西几点结束", "周日有没有学校", "安是否认识他", "讨论室的颜色"],
        0,
        "三点开始帮忙，结束时间不明。",
      ),
      {
        ...c(
          "听课文，正式练习时间是什么？",
          ["周日上午十点", "周六五点半已保证", "周六下午三点", "周一凌晨一点"],
          0,
          "最终固定周日十点，周六是条件加练。",
        ),
        skill: "listening",
      },
      c(
        "正式练习地点在哪里？",
        ["学校讨论室", "王明家门外", "旅馆前台", "长途车上"],
        0,
        "两人把地点定为学校讨论室。",
      ),
      c(
        "周六出发前要怎样做？",
        [
          "发消息并收到安回复",
          "只要自己忙完就去",
          "不问就取消周日",
          "把手机调快两小时",
        ],
        0,
        "条件满足也须双方确认。",
      ),
      c(
        "临时加练对周日安排有什么影响？",
        [
          "不自动取消周日正式安排",
          "一定取消周日",
          "周日改为三点搬家",
          "从此不练口语",
        ],
        0,
        "最后明确加练不取消原安排。",
      ),
      t(
        "补全表示明确确定、与临时相对的词：正___。只写汉字。",
        "式",
        "正式安排须与有条件的额外练习分开。",
      ),
    ],
    sound: [
      "周六加练需再确认，周日十点正式练习。",
      "zhōu liù jiā liàn xū zài què rèn zhōu rì shí diǎn zhèng shì liàn xí",
      [
        "Nêu hai ngày thành hai cụm, nhấn 再确认 và 正式. Phân biệt âm r trong 日 rì với l trong 六 liù.",
        "Phrase the two days separately, stressing 再确认 and 正式. Distinguish r in 日 rì from l in 六 liù.",
        "两天分成两组，突出再确认、正式，区分日rì的r和六liù的l。",
      ],
    ],
    write: ["sentence", ["周六加练还需要确认。", "收到回复以后再出发。"]],
    speak: [
      [
        "Báo lịch chính, điều kiện buổi thêm và bước chờ xác nhận.",
        "Report the confirmed session, extra-session condition and confirmation step.",
        "说明正式安排、加练条件和等待确认的步骤。",
      ],
      "正式练习是周日上午十点，在学校讨论室。周六小林要帮家里搬东西，如果提前忙完，可以再商量加练二十分钟。他先发消息，收到安的回复才出发。周六五点半不是已确定的承诺，加练也不取消周日安排。",
    ],
    review: [
      "Bỏ câu mẫu, nói một lịch chắc và một lịch có điều kiện mà không trộn.",
      "Without the model, state one confirmed and one conditional arrangement distinctly.",
      "不看范例，分清一个确定安排和一个有条件安排。",
    ],
  },
  {
    title: [
      "Viết phản ánh kèm yêu cầu cụ thể",
      "A practical complaint with a specific request",
      "说明问题并提出具体处理请求",
    ],
    text: "安在一家虚构网店订了一件蓝色外套，页面上写的是中号。收到包裹后，她发现衣服标签也是中号，颜色却是灰色。她先把订单和标签拍下来，确认不是自己下单时选错颜色，再联系店员。她没有只写东西不好，而是说明购买时间、所选颜色、收到的情况，并附上照片。她的请求是换成蓝色中号，不是同时要求退钱又保留原衣服。店员查过订单后承认发错了，问她能否把灰色衣服寄回。安愿意配合，但还想知道寄到哪里、运费怎样处理、蓝色是否有货。店员说先查库存，再把地址和寄送办法发给她。安没有马上寄走，因为这些步骤还没确认。她把对话保存，等收到明确办法再安排。对她来说，具体事实和清楚请求比生气地重复抱怨更有助于推进处理，也能让双方看出哪些问题仍未答复。",
    vi: "An đặt áo khoác xanh cỡ M ở cửa hàng mạng hư cấu. Nhận hàng, nhãn vẫn M nhưng màu xám. Bạn chụp đơn và nhãn, xác nhận mình không chọn sai rồi liên hệ. Thay vì chỉ chê, An nêu lúc mua, màu chọn, thực nhận, kèm ảnh. Bạn xin đổi xanh M, không vừa đòi tiền vừa giữ áo. Nhân viên kiểm đơn nhận gửi sai, hỏi có gửi lại xám không. An sẵn sàng nhưng hỏi địa chỉ, phí gửi và xanh còn hàng không. Nhân viên cần xem kho rồi gửi địa chỉ/cách gửi. An chưa gửi ngay vì chưa chốt bước đó, lưu hội thoại chờ hướng dẫn rõ. Sự kiện cụ thể, yêu cầu rõ giúp xử lý hơn lặp lời bực, và chỉ ra câu chưa trả lời.",
    en: "An orders a blue medium jacket from a fictional online shop. The parcel contains a medium-labelled jacket, but it is grey. An photographs the order and label and checks that the selected colour was correct before contacting staff. Rather than merely saying the product is bad, An gives the purchase time, chosen colour, observed discrepancy and photos. The request is an exchange for blue medium, not both a refund and keeping the original. Staff check the order, acknowledge the dispatch error and ask about returning the grey jacket. An agrees in principle but asks for the address, postage arrangements and blue stock availability. Staff will check stock and send the address and instructions. An saves the conversation and waits rather than send before the details are confirmed. Concrete facts and a clear request move the discussion forward and expose unanswered questions.",
    objectives: [
      [
        "Viết phản ánh gồm lựa chọn ban đầu, sai khác và yêu cầu.",
        "Compose a complaint with the order, discrepancy and requested remedy.",
        "写清原选择、实际差异和希望的处理办法。",
      ],
      [
        "Hỏi chi tiết còn thiếu mà không coi lời hẹn trả lời là đã xác nhận.",
        "Ask about missing details without treating a promised reply as confirmation.",
        "询问缺失细节，不把答应回复当成已经确认。",
      ],
    ],
    points: [
      p(
        [
          "不是…而是… chỉ đúng sai khác",
          "不是…而是… identifies the discrepancy",
          "不是……而是……说明差异",
        ],
        [
          "不是蓝色而是灰色 xác định lỗi màu, không thêm lỗi cỡ vì nhãn vẫn M. 请换成 nêu hành động muốn cửa hàng làm.",
          "不是蓝色而是灰色 identifies the colour error. Do not invent a size error when the label is medium. 请换成 specifies the requested action.",
          "不是蓝色而是灰色指出颜色差异，标签中号则不能另加尺码错误。请换成说明希望采取的行动。",
        ],
        [
          [
            "收到的不是蓝色，而是灰色。",
            "shōu dào de bù shì lán sè ér shì huī sè",
            "nhận không phải xanh mà là xám",
            "What arrived was grey rather than blue",
          ],
          [
            "请换成蓝色中号。",
            "qǐng huàn chéng lán sè zhōng hào",
            "xin đổi sang xanh cỡ M",
            "Please exchange it for a blue medium",
          ],
        ],
      ),
      p(
        [
          "Yêu cầu và việc chưa chốt",
          "The request and pending details",
          "请求与待确认事项",
        ],
        [
          "答应查库存 chưa cho biết có hàng. 地址、运费、寄送办法 còn phải hỏi; bài không đưa quy định pháp lý về ai trả phí.",
          "A promise to check stock does not establish availability. The address, postage and return method remain open; the passage states no legal rule about who pays.",
          "答应查库存不等于已有货，地址、运费、寄送办法仍待说明。课文不规定谁在法律上应付运费。",
        ],
        [
          [
            "请先说明地址和运费安排。",
            "qǐng xiān shuō míng dì zhǐ hé yùn fèi ān pái",
            "xin nêu địa chỉ và cách xử lý phí trước",
            "Please explain the address and postage arrangements first",
          ],
          [
            "等办法确认后，我再寄回。",
            "děng bàn fǎ què rèn hòu wǒ zài jì huí",
            "đợi chốt cách rồi tôi gửi lại",
            "I will return it after the method is confirmed",
          ],
        ],
      ),
    ],
    vocabulary: [
      [
        "网店",
        "wǎng diàn",
        "cửa hàng mạng",
        "online shop",
        "在网上销售商品的店铺",
      ],
      ["外套", "wài tào", "áo khoác", "jacket", "穿在外面的衣服"],
      ["中号", "zhōng hào", "cỡ M", "medium size", "介于大号小号之间的尺码"],
      ["包裹", "bāo guǒ", "bưu kiện", "parcel", "包装好供寄送的物品"],
      ["标签", "biāo qiān", "nhãn", "label", "说明物品信息的标记"],
      ["灰色", "huī sè", "màu xám", "grey", "黑白之间的颜色"],
      ["下单", "xià dān", "đặt đơn", "place an order", "提交购买订单"],
      ["附上", "fù shàng", "đính kèm", "attach", "在内容后另加材料"],
      ["退钱", "tuì qián", "hoàn tiền", "refund money", "把已付的钱退回"],
      ["库存", "kù cún", "hàng trong kho", "stock", "当前储存的商品"],
      ["运费", "yùn fèi", "phí vận chuyển", "postage", "运输物品所需费用"],
      ["答复", "dá fù", "phản hồi trả lời", "answer", "针对问题作出回应"],
    ],
    questions: [
      c(
        "安原来订的是什么？",
        ["蓝色中号外套", "灰色小号外套", "蓝色球拍", "灰色大号水杯"],
        0,
        "订单选择蓝色中号，问题在收到颜色。",
      ),
      c(
        "实际收到的差异是什么？",
        ["颜色是灰色", "标签写小号", "没有收到任何包裹", "衣服变成黑色书包"],
        0,
        "标签仍中号，不能说尺码也错。",
      ),
      {
        ...c(
          "听课文，安明确请求怎样处理？",
          [
            "换成蓝色中号",
            "退款同时保留灰衣",
            "把衣服改成球拍",
            "取消全部店铺",
          ],
          0,
          "她提出具体换货，不是双重要求。",
        ),
        skill: "listening",
      },
      c(
        "她先拍订单和标签是为了什么？",
        [
          "核实并说明实际问题",
          "证明所有顾客都发错",
          "替代一切对话",
          "宣布衣服没有任何尺寸",
        ],
        0,
        "照片和订单支持本次具体事实。",
      ),
      c(
        "店员说查库存后，什么仍不确定？",
        [
          "蓝色是否有货及寄回细节",
          "安原来选了蓝色",
          "收到的是灰色",
          "标签仍是中号",
        ],
        0,
        "将要查询不能当作已确认有货。",
      ),
      c(
        "安为什么还没寄回？",
        [
          "等待地址和寄送办法明确",
          "决定永不回应",
          "已要求无条件保留两件",
          "以为店员不懂任何语言",
        ],
        0,
        "她愿配合，但步骤未确认。",
      ),
      t(
        "补全寄送物品所需支付款项的词：运___。只写汉字。",
        "费",
        "运费由怎样安排仍需确认，不能自行补出。",
      ),
    ],
    sound: [
      "请换成蓝色中号，并说明寄回的办法。",
      "qǐng huàn chéng lán sè zhōng hào bìng shuō míng jì huí de bàn fǎ",
      [
        "Nêu màu/cỡ thành một cụm, ngắt trước 并. 号 ở 中号 đọc hào; giữ giọng bình tĩnh, đọc rõ yêu cầu cụ thể.",
        "Group colour and size, then pause before 并. 号 in 中号 is hào; keep the specific request clear at a calm pace.",
        "颜色尺码连成一组，并前停顿；中号的号读hào，语气平稳，具体请求要读清。",
      ],
    ],
    write: [
      "sentence",
      ["收到的是灰色，请换成蓝色中号。", "请先说明地址和运费安排。"],
    ],
    speak: [
      [
        "Phản ánh sai màu, yêu cầu đổi và hỏi ba chi tiết chưa rõ.",
        "State the colour error, request an exchange and ask for the three missing details.",
        "说明颜色错误、换货请求及三项待确认细节。",
      ],
      "我订的是蓝色中号，收到的标签也是中号，但颜色是灰色。我已附上订单和照片，请换成蓝色中号。我愿意寄回灰色衣服，不过请先确认蓝色是否有货、寄回地址和运费安排。收到明确办法后我再寄回。",
    ],
    review: [
      "Viết hai câu gồm sự kiện, yêu cầu và một câu hỏi còn mở.",
      "Write two sentences containing the observation, request and one open question.",
      "用两句写出事实、请求和一个尚待答复的问题。",
    ],
  },
  {
    title: [
      "Ghép hai thông báo thành kế hoạch hành động",
      "An action summary from two notices",
      "综合两则通知形成行动摘要",
    ],
    text: "以下两则通知是虚构的出行练习材料。活动中心通知：周六的文化体验课在二楼乙教室举行，十点开始，参加者九点四十五分到服务台签到，带上报名确认消息。原定的甲教室临时维修，因此课程换教室，但开始时间不变。交通通知：周六地铁东出口关闭，西出口正常开放，从西出口步行到活动中心约十五分钟，请按临时指示牌走。安以前从东出口去过中心，如果只看第一则，可能仍按旧路线走；只看第二则，又不知道要提前签到。她把两则信息合起来，告诉小林九点半到西出口，再一起步行，争取九点四十五分到服务台，然后去二楼乙教室。小林提醒，十五分钟只是大约，还要留一点余量。安于是把西出口会合时间提前到九点二十分，并请小林保存确认消息。她在最终摘要里保留了签到与开课两个时间，没有把换教室误写成延期。",
    vi: "Hai thông báo hư cấu để luyện đi lại. Trung tâm: lớp trải nghiệm thứ bảy ở phòng Ất tầng hai, bắt đầu mười giờ; tới quầy ký nhận 9:45, mang tin xác nhận đăng ký. Phòng Giáp cũ sửa tạm nên đổi phòng, giờ không đổi. Giao thông: cửa đông metro đóng, tây mở, đi bộ từ tây khoảng mười lăm phút theo biển tạm. An từng đi cửa đông; chỉ xem tin lớp dễ đi lối cũ, chỉ xem giao thông lại bỏ giờ ký nhận. Bạn ghép tin, hẹn Lâm 9:30 cửa tây đi cùng, cố tới quầy 9:45 rồi lên phòng Ất. Lâm nhắc thời gian chỉ xấp xỉ, cần dư. An đổi hẹn cửa tây 9:20, nhờ Lâm lưu xác nhận. Tóm tắt giữ riêng giờ ký nhận và khai lớp, không viết đổi phòng thành hoãn giờ.",
    en: "Two fictional travel notices are provided. The activity centre's Saturday cultural class is in Room B on floor two, starting at ten, with desk check-in at 9:45 and the registration confirmation message required. Room A is under temporary repair, so the room changes but the start time does not. A transport notice closes the metro's east exit on Saturday; the west exit remains open, with an approximately fifteen-minute signed walk to the centre. An has used the east exit before. Reading only the first notice could preserve that old route; reading only the second would miss check-in. Combining them, An initially proposes meeting Lin at the west exit at 9:30 to reach check-in at 9:45 before going to Room B. Lin notes the walk is approximate and needs a margin. An changes the meeting to 9:20 and asks Lin to save the confirmation. The final summary keeps check-in and class times separate and does not turn a room change into a postponement.",
    objectives: [
      [
        "Tổng hợp giờ, nơi và giấy xác nhận từ hai nguồn ngắn.",
        "Integrate timing, location and confirmation requirements from two short sources.",
        "综合两个短来源中的时间、地点和确认要求。",
      ],
      [
        "Giữ khoảng đệm khi nguồn nói 约 và tách đổi phòng với hoãn giờ.",
        "Allow a margin for 约 and distinguish a room change from a delay.",
        "看到约时留出余量，区分换教室与延期。",
      ],
    ],
    points: [
      p(
        [
          "Mỗi nguồn bổ sung gì",
          "What each source contributes",
          "各来源补什么",
        ],
        [
          "Tin hoạt động nêu phòng, giờ và xác nhận; tin giao thông nêu cửa và đường. Không nguồn đơn lẻ nào đủ toàn bộ kế hoạch; giữ nguồn để tránh gán nhầm.",
          "The class notice gives room, times and confirmation; transport gives the exit and walk. Neither alone supplies the whole plan, so retain which contributes each detail.",
          "活动通知给教室、时间和确认要求，交通通知给出口与步行。单一来源不足以形成全部计划，要分清信息出处。",
        ],
        [
          [
            "课程换教室，但时间不变。",
            "kè chéng huàn jiào shì dàn shí jiān bù biàn",
            "lớp đổi phòng nhưng giờ không đổi",
            "The class changes room but not time",
          ],
          [
            "从西出口按指示牌走。",
            "cóng xī chū kǒu àn zhǐ shì pái zǒu",
            "từ cửa tây theo biển hướng dẫn",
            "Follow the signs from the west exit",
          ],
        ],
      ),
      p(
        [
          "约 không phải cam kết chính xác",
          "约 is not an exact promise",
          "约不等于精确保证",
        ],
        [
          "约十五分钟 là ước lượng. An đổi gặp sang 9:20 để dư trước ký nhận 9:45; không dời giờ lớp 10:00 hoặc bỏ bước quầy.",
          "约十五分钟 is an estimate. An changes the meeting to 9:20 to allow time before 9:45 check-in, without changing the ten o'clock class or skipping the desk.",
          "约十五分钟是估计。改成九点二十分会合，为九点四十五分签到留余量，不改十点开课，也不跳过服务台。",
        ],
        [
          [
            "步行大约需要十五分钟。",
            "bù xíng dà yuē xū yào shí wǔ fēn zhōng",
            "đi bộ cần khoảng mười lăm phút",
            "The walk takes about fifteen minutes",
          ],
          [
            "我们提前会合，留一点余量。",
            "wǒ men tí qián huì hé liú yī diǎn yú liàng",
            "ta gặp sớm để dư chút thời gian",
            "Let us meet early to allow a little margin",
          ],
        ],
      ),
    ],
    vocabulary: [
      ["体验", "tǐ yàn", "trải nghiệm", "experience", "亲自参与感受"],
      [
        "参加者",
        "cān jiā zhě",
        "người tham gia",
        "participant",
        "参加活动的人",
      ],
      ["签到", "qiān dào", "ký nhận có mặt", "check in", "记录自己已到场"],
      ["报名", "bào míng", "đăng ký", "register", "提出参加申请"],
      ["维修", "wéi xiū", "sửa chữa", "maintenance", "检查并修理设施"],
      ["出口", "chū kǒu", "lối ra", "exit", "离开某处的通道"],
      ["关闭", "guān bì", "đóng", "close", "停止开放或使用"],
      ["开放", "kāi fàng", "mở cho sử dụng", "open", "允许进入或使用"],
      [
        "指示牌",
        "zhǐ shì pái",
        "biển chỉ dẫn",
        "direction sign",
        "给出方向信息的牌子",
      ],
      ["会合", "huì hé", "gặp tập trung", "meet up", "从不同地方来到一起"],
      ["余量", "yú liàng", "khoảng dư", "margin", "计划中预留的空间或时间"],
      ["延期", "yán qī", "hoãn", "postpone", "把原定时间推后"],
    ],
    questions: [
      c(
        "教室最后在哪里？",
        ["二楼乙教室", "一楼甲教室", "地铁东出口", "仍在维修的甲教室"],
        0,
        "活动通知明确改二楼乙教室。",
      ),
      c(
        "参加者几点签到？",
        ["九点四十五分", "十点后才签到", "九点二十分就是签到", "没有签到要求"],
        0,
        "九点四十五分签到，十点开课。",
      ),
      {
        ...c(
          "听课文，哪个地铁出口开放？",
          ["西出口", "东出口", "两边都关", "只有南出口"],
          0,
          "交通通知说东关、西正常开放。",
        ),
        skill: "listening",
      },
      c(
        "安最后约几点在西出口见？",
        ["九点二十分", "九点半仍是最后约定", "九点四十五分", "十点半"],
        0,
        "她为余量把原九点半提前十分钟。",
      ),
      c(
        "为什么不能把步行时间当精确保证？",
        [
          "通知说大约十五分钟",
          "通知说一定一秒到达",
          "步行路线已取消",
          "课程没有任何时间",
        ],
        0,
        "约表示估计，实际可能波动。",
      ),
      c(
        "最终摘要应保留什么？",
        [
          "确认消息及不同的签到开课时间",
          "课程延期到中午的说法",
          "从关闭东出口走",
          "不用去服务台",
        ],
        0,
        "应合并两则真实要求，不添加延期。",
      ),
      t(
        "补全把原定时间往后推的词：延___。只写汉字。",
        "期",
        "本课换教室但没有延期，注意不要混淆。",
      ),
    ],
    sound: [
      "九点四十五分签到，十点在乙教室开课。",
      "jiǔ diǎn sì shí wǔ fēn qiān dào shí diǎn zài yǐ jiào shì kāi kè",
      [
        "Đọc hai mốc riêng, nhấn 签到 và 开课. 乙 yǐ là tên phòng trong bài, khác 一 yī; chú giải giữ thanh gốc.",
        "Separate the times and emphasize 签到 versus 开课. 乙 yǐ names the room here and differs from 一 yī; annotations retain citation tones.",
        "两个时间分读，突出签到与开课。乙yǐ是本课教室名，不是 一yī，注音保留本调。",
      ],
    ],
    write: [
      "sentence",
      ["课程换教室，但时间不变。", "我们九点二十分在西出口会合。"],
    ],
    speak: [
      [
        "Tổng hợp lối đi, giờ gặp, ký nhận và giờ/phòng lớp.",
        "Combine the route, meeting, check-in and class time and room.",
        "综合路线、会合、签到与开课时间和教室。",
      ],
      "周六东出口关闭，我们从西出口走，步行大约十五分钟。最后约九点二十分会合，留出余量。九点四十五分带报名确认消息到服务台签到，十点在二楼乙教室开课。课程只是换教室，没有延期。",
    ],
    review: [
      "Gán mỗi yêu cầu về đúng nguồn và nhắc lại kế hoạch cuối, không kế hoạch bị sửa.",
      "Assign each requirement to its source and recall the final plan rather than the superseded one.",
      "把要求对应到来源，复述最终计划而不是已修改的方案。",
    ],
  },
];

export const chineseLevel3ExpansionLessons = drafts.map((draft, index) =>
  buildChineseCandidate(3, index + 11, draft),
);
