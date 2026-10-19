import { choice as c, typing as t } from "../en-a1.js";
import {
  buildChineseCandidate,
  chinesePoint as p,
  type ChineseCandidate,
} from "./chinese-candidate.js";

const drafts: ChineseCandidate[] = [
  {
    title: [
      "Đọc khảo sát và nêu đúng nhóm được hỏi",
      "Reading a survey within its population",
      "读调查并说明受访范围",
    ],
    text: "下面是一项虚构的校园调查。学生会想了解新生需要怎样的晚间学习空间，在周一到周四的迎新活动上发出问卷，四十名愿意填写的新生交回了完整答案。问卷要求在安静自习区和可讨论区之间选出最需要的一项，二十四人选安静区，十六人选讨论区。负责人小陈据此建议先试开一间安静自习室。另一位同学却把结果写成全校学生大多不需要讨论区。小陈指出，这句话超出了调查范围：参加者都是迎新活动中的自愿答题者，没有问到高年级学生，也没有问未参加活动的新生；单选题还不能说明一个人完全不需要另一个空间。大家把标题改为四十名受访新生的优先选择，并在建议后说明样本来源。他们决定先做两周试用，记录实际到场人数和使用时段，同时向没参加活动的学生收集意见。小陈认为，这次调查可以帮助提出一个可检查的起点，却不能替代所有学生的意见，更不能仅凭一次选择就永久取消讨论区。试用之后还要重新讨论空间怎样分配。",
    vi: "Đây là khảo sát trong trường hư cấu. Hội sinh viên muốn biết nhu cầu chỗ học buổi tối của tân sinh viên, phát phiếu ở hoạt động đón mới từ thứ hai đến thứ năm; bốn mươi người tự nguyện trả lời đầy đủ. Câu hỏi buộc chọn nhu cầu ưu tiên giữa khu yên tĩnh và khu thảo luận: hai mươi bốn chọn yên, mười sáu chọn thảo luận. Trần đề nghị thử mở một phòng yên tĩnh. Bạn khác viết đa số toàn trường không cần khu thảo luận. Trần chỉ ra vượt phạm vi: chỉ hỏi người tự nguyện tại sự kiện, thiếu khóa trên và tân sinh viên không dự; chọn một ưu tiên cũng không có nghĩa hoàn toàn khỏi cần lựa chọn kia. Nhóm sửa tiêu đề thành ưu tiên của bốn mươi tân sinh viên được hỏi, ghi nguồn mẫu trong đề xuất. Họ định thử hai tuần, ghi số người thực đến, giờ dùng, đồng thời lấy ý kiến người ngoài sự kiện. Khảo sát giúp đặt điểm khởi đầu kiểm tra được, không thay mọi ý kiến hay đủ căn cứ đóng vĩnh viễn khu thảo luận. Sau thử vẫn cần bàn cách chia không gian.",
    en: "This is a fictional campus survey. The student union wants to understand first-year students' evening study-space needs. Questionnaires are distributed at welcome events from Monday to Thursday, and forty willing first-year students return complete answers. A single-choice question asks which space is the higher priority: a quiet study area or a discussion area. Twenty-four choose quiet and sixteen discussion. Chen proposes a trial quiet room. Another student turns the result into a statement that most students across the university do not need discussion space. Chen explains the overreach: respondents are volunteers at welcome events, excluding older students and first-years absent from the events. Choosing one priority also does not mean having no need for the alternative. The group changes the heading to the priority choices of forty surveyed first-years and records the sample source. It plans a two-week trial, collecting actual attendance and usage times while seeking views from students outside the events. Chen treats the survey as a checkable starting point, not a substitute for all students' views or grounds for permanently removing discussion space. Allocation will be reviewed after the trial.",
    objectives: [
      [
        "Nêu cỡ mẫu, cách chọn người và ưu tiên được hỏi.",
        "Identify sample size, recruitment and the priority actually asked about.",
        "说出样本数量、招募方式和实际询问的优先需要。",
      ],
      [
        "Sửa kết luận vượt nhóm trả lời và đề xuất kiểm tra tiếp.",
        "Repair a conclusion beyond the respondents and propose a further check.",
        "修正超出受访群体的结论，并提出后续核查。",
      ],
    ],
    points: [
      p(
        ["Ai đã trả lời?", "Who actually responded?", "谁实际回答了"],
        [
          "四十名受访新生 là phạm vi có dữ liệu, không toàn trường. 自愿、迎新活动 giúp chỉ rõ người có thể bị thiếu, không tự khẳng định người thiếu sẽ chọn khác.",
          "四十名受访新生 names the observed group, not the whole university. Voluntary event recruitment identifies missing groups without establishing what those groups would choose.",
          "四十名受访新生限定数据群体，不是全校。自愿、迎新活动说明可能遗漏谁，不代表遗漏者必定选另一项。",
        ],
        [
          [
            "四十名新生自愿填写问卷。",
            "sì shí míng xīn shēng zì yuàn tián xiě wèn juàn",
            "bốn mươi tân sinh viên tự nguyện điền phiếu",
            "Forty first-year students voluntarily completed the questionnaire",
          ],
          [
            "没有问到的人，意见还不清楚。",
            "méi yǒu wèn dào de rén yì jiàn hái bù qīng chu",
            "ý kiến người chưa hỏi vẫn chưa rõ",
            "The views of people not asked remain unknown",
          ],
        ],
      ),
      p(
        ["Ưu tiên khác loại bỏ", "Priority is not exclusion", "优先不等于取消"],
        [
          "最需要的一项 hỏi xếp ưu tiên, không đo nhu cầu bằng không đối với phương án còn lại. 据此先试开 là đề xuất hạn chế; 永久取消 là bước lớn chưa có căn cứ.",
          "A highest-priority single choice does not measure zero need for the other option. A trial based on it is limited; permanent removal is an unsupported larger step.",
          "最需要的一项询问优先顺序，不测另一项需求是否为零。据此先试开是有限建议，永久取消则是无充分依据的更大决定。",
        ],
        [
          [
            "优先选安静区，不等于完全不要讨论区。",
            "yōu xiān xuǎn ān jìng qū bù děng yú wán quán bù yào tǎo lùn qū",
            "ưu tiên khu yên không đồng nghĩa bỏ hẳn khu thảo luận",
            "Prioritizing quiet does not mean rejecting discussion space entirely",
          ],
          [
            "先试用两周，再看实际使用情况。",
            "xiān shì yòng liǎng zhōu zài kàn shí jì shǐ yòng qíng kuàng",
            "thử hai tuần rồi xem thực tế sử dụng",
            "Trial it for two weeks, then examine actual use",
          ],
        ],
      ),
    ],
    vocabulary: [
      ["调查", "diào chá", "khảo sát", "survey", "收集信息了解情况"],
      [
        "学生会",
        "xué shēng huì",
        "hội sinh viên",
        "student union",
        "学生参与组织活动的团体",
      ],
      ["新生", "xīn shēng", "tân sinh viên", "new student", "刚进入学校的学生"],
      ["问卷", "wèn juàn", "phiếu hỏi", "questionnaire", "收集回答的一组问题"],
      ["自愿", "zì yuàn", "tự nguyện", "voluntary", "自己愿意参加"],
      ["完整", "wán zhěng", "đầy đủ", "complete", "没有缺少部分"],
      ["优先", "yōu xiān", "ưu tiên", "priority", "先于其他选项考虑"],
      ["受访", "shòu fǎng", "được hỏi", "surveyed", "接受询问或调查"],
      ["样本", "yàng běn", "mẫu khảo sát", "sample", "被实际观察的一部分对象"],
      ["范围", "fàn wéi", "phạm vi", "scope", "所涵盖的界限"],
      [
        "单选题",
        "dān xuǎn tí",
        "câu chọn một",
        "single-choice question",
        "只允许选一项的问题",
      ],
      ["时段", "shí duàn", "khung giờ", "time period", "一段具体时间"],
      ["替代", "tì dài", "thay thế", "replace", "代替另一事物"],
      ["分配", "fēn pèi", "phân bổ", "allocate", "把资源安排给不同用途"],
    ],
    questions: [
      c(
        "完整答案来自谁？",
        [
          "活动中自愿填写的四十名新生",
          "全校每个学生",
          "所有高年级学生",
          "没有参加活动的全部新生",
        ],
        0,
        "样本是自愿参与迎新活动答题的新生。",
      ),
      c(
        "多少人优先选安静区？",
        ["二十四人", "十六人", "四十人全部", "两周所有人"],
        0,
        "四十人中二十四选安静，十六选讨论。",
      ),
      {
        ...c(
          "听课文，试用计划持续多久？",
          ["两周", "两年", "一天", "永久不再评估"],
          0,
          "计划先两周，再讨论。",
        ),
        skill: "listening",
      },
      c(
        "单选优先项不能证明什么？",
        [
          "完全不需要另一空间",
          "本次选了哪项",
          "受访人数是四十",
          "两项各有多少选择",
        ],
        0,
        "优先不是对另一需求的完全否定。",
      ),
      c(
        "哪个标题符合数据范围？",
        [
          "四十名受访新生的优先选择",
          "全校一致反对讨论区",
          "所有年级不再讨论",
          "所有人的永久决定",
        ],
        0,
        "标题应保留受访群体限制。",
      ),
      c(
        "怎样补充本次信息？",
        [
          "试用观察并问活动外的学生",
          "删除样本来源",
          "假设所有未问者同意",
          "只重复永久取消",
        ],
        0,
        "后续行为与补访能增加证据，但仍须看结果。",
      ),
      t(
        "补全指被实际观察对象一部分的术语：样___。只写汉字。",
        "本",
        "样本的来源决定本次直接描述的范围。",
      ),
    ],
    sound: [
      "这是受访新生的选择，不代表全校意见。",
      "zhè shì shòu fǎng xīn shēng de xuǎn zé bù dài biǎo quán xiào yì jiàn",
      [
        "Nhấn 受访 và 全校 ở hai vế; 代表 dàibiǎo cần giữ đủ hai âm tiết. Ngắt rõ trước 不代表 để giới hạn kết luận.",
        "Contrast 受访 with 全校 and keep both syllables of 代表 dàibiǎo. Pause before 不代表 to make the limitation clear.",
        "对比受访、全校，代表dàibiǎo两音节完整；不代表前停顿，读清结论的范围。",
      ],
    ],
    extraSound: [
      "先试用两周，再记录实际情况。",
      "xiān shì yòng liǎng zhōu zài jì lù shí jì qíng kuàng",
      [
        "Tách thử và ghi nhận thành hai bước; phân biệt 记录 jìlù với 几 jǐ trong câu hỏi số lượng.",
        "Separate trial and recording into two steps. Keep jì in 记录 distinct from jǐ in quantity questions.",
        "试用与记录分成两步；记录的jì读四声，区别询问数量的几jǐ，按意群自然停顿。",
      ],
    ],
    write: [
      "sentence",
      ["这只代表受访新生的选择。", "先试用两周，再收集意见。"],
    ],
    extraWriting: [
      [
        "Viết đoạn sửa kết luận toàn trường, nêu mẫu và đề xuất kiểm tra tiếp.",
        "Write a paragraph correcting the whole-university claim, describing the sample and proposing follow-up.",
        "写段落修正全校结论，说明样本并提出后续核查。",
      ],
      "这次问卷由迎新活动中四十名自愿参加的新生填写，其中二十四人优先选安静区。但没有问到高年级学生和活动外的新生，单选也不能证明完全不需要讨论空间。因此可以先试开安静室两周，记录到场和使用时段，同时收集其他学生意见，再决定怎样分配空间，不能现在就永久取消讨论区。",
    ],
    speak: [
      [
        "Giải thích kết quả, giới hạn và bước tiếp theo cho hội sinh viên.",
        "Explain the result, limits and next step to the student union.",
        "向学生会解释结果、限制和下一步。",
      ],
      "四十名在迎新活动中自愿答题的新生里，二十四人优先选安静区，十六人选讨论区。这只说明受访者的优先选择，不代表全校，也不说明另一种需要不存在。我建议先试用两周，记录实际使用，同时询问没有参加活动的学生。拿到更多信息后再讨论分配，不能直接永久取消讨论区。",
    ],
    review: [
      "Nhớ mẫu, hai số và điều kiện trước khi mở rộng kết luận.",
      "Recall the sample, both counts and what is needed before broadening a conclusion.",
      "回想样本、两个数量，以及扩大结论前还需要什么。",
    ],
  },
  {
    title: [
      "Làm rõ lời hẹn với 就 và 才",
      "Clarifying a promise with 就 and 才",
      "用就和才说明承诺的条件",
    ],
    primarySkill: "listening",
    text: "小组周五下午六点前要上传一份活动方案。周四中午，安问小林能不能帮忙检查文字。小林说，我三点下课就看，晚上八点前把意见发给你。安起初把这句话理解为三点就会收到全部修改。小林马上澄清，就看是说下课后开始检查，不是保证三点已经完成；明确答应的是八点前发意见。两人又讨论什么时候上传。王明负责的两项费用还没有核实，安说，资料齐了才提交，不能把估计数写成已确认金额。小林同意先整理已有内容，同时请王明五点前说明费用来源。王明发现其中一项还要等场地负责人回复，不能保证五点查清。他没有随便答应，而是把待确认项目单独列出来。小组决定先向老师询问，能否在方案中明确标注这一项暂定，并在得到回复后决定怎样提交；原定周五六点的期限并没有自动改变。安最后把三件事分别记下：开始检查的时间、反馈承诺的期限、提交前需要满足的条件。她发现，只抓住就或才一个字、不看后面的动作和实际约定，很容易把开始、完成和许可混成一件事。",
    vi: "Nhóm phải tải phương án hoạt động trước sáu giờ chiều thứ sáu. Trưa thứ năm An nhờ Lâm xem chữ. Lâm hẹn ba giờ tan học sẽ xem ngay, gửi ý kiến trước tám giờ tối. An ban đầu tưởng đúng ba giờ nhận toàn bộ sửa. Lâm làm rõ 就看 là bắt đầu sau lớp, không bảo đảm đã xong lúc ba; cam kết rõ là gửi trước tám. Nhóm bàn nộp: hai khoản phí Minh phụ trách chưa xác minh. An muốn đủ thông tin mới nộp, không ghi ước lượng thành số xác nhận. Lâm đề nghị gom phần sẵn, nhờ Minh trước năm nêu nguồn phí. Một khoản còn đợi người phụ trách địa điểm nên Minh không hứa chắc, tách mục chưa rõ. Nhóm hỏi cô có được ghi tạm định khoản đó trong phương án không, đợi phản hồi rồi quyết định cách nộp; hạn sáu giờ thứ sáu không tự đổi. An ghi riêng giờ bắt đầu xem, hạn phản hồi và điều kiện nộp. Chỉ nhìn chữ 就 hay 才 mà bỏ hành động, thỏa thuận dễ lẫn bắt đầu, hoàn thành và được phép.",
    en: "The group must upload an activity proposal before six on Friday afternoon. At noon on Thursday, An asks Lin to check the wording. Lin promises to start after class at three and send comments before eight that evening. An initially expects all edits at three. Lin clarifies that 就看 describes starting after class, not guaranteed completion at three; the explicit delivery commitment is before eight. They discuss uploading next. Two costs assigned to Wang Ming remain unchecked. An says to submit only once the information is complete, without presenting estimates as confirmed amounts. Lin suggests organizing available material and asks Wang Ming to explain the sources before five. One cost still awaits the venue coordinator's reply, so Wang Ming refuses to guarantee it and lists it separately. The group will ask the teacher whether the proposal may clearly label this item provisional, then decide how to submit after the reply. Friday's six o'clock deadline has not automatically changed. An records three distinct things: the start of checking, the feedback deadline and the submission condition. Reading 就 or 才 without the action and actual agreement can confuse starting, finishing and permission.",
    objectives: [
      [
        "Diễn giải 就 theo hành động bắt đầu, không biến thành hoàn thành.",
        "Interpret 就 with its start action rather than inventing completion.",
        "结合开始动作理解就，不改成已完成。",
      ],
      [
        "Tách điều kiện 才、hạn phản hồi và hạn nộp vẫn có hiệu lực.",
        "Separate the 才 condition, feedback deadline and unchanged submission deadline.",
        "区分才的前提、反馈时限和仍有效的提交期限。",
      ],
    ],
    points: [
      p(
        [
          "就 đi cùng hành động nào",
          "Which action follows 就?",
          "就后面是什么动作",
        ],
        [
          "下课就看 ở đây là sẽ bắt đầu xem ngay sau lớp. Bổ ngữ 完 không có trong lời này; thời điểm gửi ý kiến được nói riêng là trước tám tối.",
          "下课就看 here promises to begin looking after class. It contains no completion complement 完; the comments have a separately stated before-eight deadline.",
          "下课就看在这里承诺下课后开始看，没有完成补语完。发意见的期限另说为八点前。",
        ],
        [
          [
            "我三点下课就开始检查。",
            "wǒ sān diǎn xià kè jiù kāi shǐ jiǎn chá",
            "tôi ba giờ tan học sẽ bắt đầu kiểm ngay",
            "I will start checking when class ends at three",
          ],
          [
            "八点前把意见发给你。",
            "bā diǎn qián bǎ yì jiàn fā gěi nǐ",
            "gửi bạn ý kiến trước tám giờ",
            "I will send comments before eight",
          ],
        ],
      ),
      p(
        [
          "才 chỉ điều kiện trong ngữ cảnh",
          "才 marks the prerequisite here",
          "才在本句说明前提",
        ],
        [
          "资料齐了才提交 nêu điều kiện phải đủ thông tin. Nếu chưa đủ thì báo mục thiếu, xin cách xử lý trước hạn; câu này không cấp quyền tự dời hạn.",
          "资料齐了才提交 makes completeness a prerequisite. Missing information needs disclosure and an agreed way forward before the deadline, not a unilateral extension.",
          "资料齐了才提交把齐全作为前提。缺资料要说明并在期限前询问处理办法，这句话不给自行延期的许可。",
        ],
        [
          [
            "资料齐了才可以提交。",
            "zī liào qí le cái kě yǐ tí jiāo",
            "đủ tài liệu rồi mới nộp được",
            "Submit only once the information is complete",
          ],
          [
            "暂定项目要明确标注。",
            "zàn dìng xiàng mù yào míng què biāo zhù",
            "mục tạm định cần ghi rõ",
            "Provisional items need explicit labels",
          ],
        ],
      ),
    ],
    vocabulary: [
      ["方案", "fāng àn", "phương án", "proposal", "为处理事情设计的计划"],
      ["澄清", "chéng qīng", "làm rõ", "clarify", "把误解或含糊之处说明白"],
      ["承诺", "chéng nuò", "cam kết", "promise", "明确答应做到的事"],
      ["反馈", "fǎn kuì", "phản hồi", "feedback", "针对内容给出的意见"],
      ["期限", "qī xiàn", "thời hạn", "deadline", "必须完成的时间界限"],
      ["核实", "hé shí", "xác minh", "verify", "查明情况是否真实"],
      ["估计", "gū jì", "ước lượng", "estimate", "根据已有信息作大致判断"],
      ["金额", "jīn é", "số tiền", "amount of money", "钱的具体数量"],
      ["场地", "chǎng dì", "địa điểm hoạt động", "venue", "进行活动的地方"],
      ["暂定", "zàn dìng", "tạm định", "provisional", "暂时确定但可能修改"],
      [
        "标注",
        "biāo zhù",
        "ghi chú đánh dấu",
        "label explicitly",
        "写出标记说明",
      ],
      ["满足", "mǎn zú", "đáp ứng", "satisfy", "达到所需条件"],
      ["许可", "xǔ kě", "sự cho phép", "permission", "允许做某事"],
      ["齐全", "qí quán", "đầy đủ", "complete", "应有部分都具备"],
    ],
    questions: [
      c(
        "小林承诺三点下课后做什么？",
        [
          "开始检查文字",
          "已经发完所有修改",
          "延长周五期限",
          "把费用全部核实完",
        ],
        0,
        "就看指开始动作，不能改成完成。",
      ),
      c(
        "意见最晚何时发送？",
        ["周四晚上八点前", "周五六点以后", "三点整已完成", "从未给出期限"],
        0,
        "明确反馈承诺是当天八点前。",
      ),
      {
        ...c(
          "听课文，原方案上传期限是什么？",
          ["周五下午六点前", "周四三点前", "周日八点以后", "自动延到下个月"],
          0,
          "上传期限没有自动变化。",
        ),
        skill: "listening",
      },
      c(
        "王明为什么不能保证五点查清一项费用？",
        [
          "还等场地负责人回复",
          "已经知道全部费用",
          "不愿说明任何问题",
          "老师已经取消活动",
        ],
        0,
        "有一个外部回复尚未收到。",
      ),
      c(
        "资料齐了才提交表达什么？",
        [
          "提交前有信息完整的条件",
          "资料越少越应马上交",
          "可以无限推迟不报告",
          "三点一定所有事完成",
        ],
        0,
        "才在这里强调前提，不自动修改期限。",
      ),
      c(
        "待确认费用下一步怎样处理？",
        [
          "问老师能否明确标暂定并再决定",
          "把估计假写为已确认",
          "删掉老师的期限",
          "无须告诉任何人",
        ],
        0,
        "小组先询问可接受处理，不伪造金额。",
      ),
      t(
        "补全尚未最终确认、仍可能修改的词：暂___。只写汉字。",
        "定",
        "暂定须与核实后的金额区分。",
      ),
    ],
    sound: [
      "我下课就开始检查，八点前发意见。",
      "wǒ xià kè jiù kāi shǐ jiǎn chá bā diǎn qián fā yì jiàn",
      [
        "Tách bắt đầu kiểm và hạn gửi thành hai cụm, nhấn 开始 và 前. Đừng đọc lướt khiến 就看 nghe như 已看完.",
        "Separate starting the check from the delivery deadline, stressing 开始 and 前. Keep the distinction from a completed check audible.",
        "开始检查与发送期限分组，突出开始、前，别含混成已经看完；按意思自然停顿。",
      ],
    ],
    extraSound: [
      "资料齐了才提交，期限没有自动改变。",
      "zī liào qí le cái tí jiāo qī xiàn méi yǒu zì dòng gǎi biàn",
      [
        "资料 zīliào dùng z, 齐 qí dùng q bật hơi. Ngắt tại 提交 để giữ rõ điều kiện và hạn.",
        "资料 zīliào begins with z, while 齐 qí has aspirated q. Pause after 提交 to distinguish the condition from the deadline.",
        "资料zīliào的z与齐qí的送气q分清；提交后停顿，把前提与期限分别说清。",
      ],
    ],
    write: ["sentence", ["我下课就开始检查。", "资料齐了才可以提交。"]],
    extraWriting: [
      [
        "Viết tin nhắn tách ba mốc và cách báo khoản phí chưa rõ.",
        "Write a message separating the three commitments and handling the unconfirmed cost.",
        "写消息区分三项约定，并说明未核实费用怎样处理。",
      ],
      "请大家分清三件事：小林周四三点下课后开始检查，八点前发意见；方案原定周五六点前上传；资料齐全是提交前的条件。王明有一项费用还等场地回复，不能把估计数当成确认数。我们先向老师询问能否标注暂定，收到答复再决定提交办法，不能自行改期限。",
    ],
    speak: [
      [
        "Giải thích lời hẹn ban đầu, điều kiện nộp và bước cần hỏi cô.",
        "Explain the original promise, submission condition and question for the teacher.",
        "解释原承诺、提交条件及需向老师询问的事。",
      ],
      "小林说下课就看，是三点后开始检查，不是三点已经完成。他明确答应八点前发意见。资料齐了才提交是前提，但不能因此自动推迟周五六点的期限。一项费用还等回复，应说明未核实并问老师能否标暂定，得到答复后再决定怎样按要求提交，并及时沟通。",
    ],
    review: [
      "Nhắc đúng động từ sau 就、điều kiện 才 và hạn nộp riêng.",
      "Recall the exact action after 就, the 才 condition and the separate deadline.",
      "回想就后的具体动作、才的条件和独立的提交期限。",
    ],
  },
  {
    title: [
      "Tóm tắt mở đầu nghiên cứu khi chưa có kết luận",
      "Summarizing an introduction before results",
      "概括研究引言而不补出结论",
    ],
    text: "下面是一篇虚构研究计划的引言节选，不是已经完成的实验报告。作者注意到，有的学生喜欢早上背词，有的学生习惯晚上学习。以往的课堂讨论常把自己的习惯直接说成对所有人都有效的方法，却很少说明学习时长、原有基础和复习次数是否相近。因此，这项计划想了解，在同样练习时间和材料下，两个时段的短期回忆表现是否有差别。作者准备招募三十名自愿参加的学生，先了解他们的基础，再安排每个人分别在两个时段完成不同但难度相近的词表练习，并记录睡眠和额外复习情况。引言还说明，短期回忆只是其中一个观察指标，不能单独代表长期语言能力。安读完后写了摘要：作者已证明早学一定比晚学好。小林指出，文本只介绍问题、比较条件和拟用办法，还没有结果，更没有最终结论。安于是改写为，该计划准备比较两个时段的短期表现，并控制部分可能影响比较的条件。她把准备、是否这些词保留下来，也注明只能依据这一段说明研究目的，不能替作者宣布哪种方法获胜。",
    vi: "Đây là đoạn mở đầu của kế hoạch nghiên cứu hư cấu, chưa phải báo cáo thí nghiệm hoàn tất. Tác giả thấy người thích học từ sáng, người quen tối; thảo luận lớp thường coi thói quen riêng hiệu quả cho mọi người mà chưa nêu thời lượng, nền ban đầu hay số lần ôn có gần nhau không. Kế hoạch hỏi khi thời gian và tài liệu như nhau, nhớ ngắn hạn ở hai buổi có khác không. Dự định mời ba mươi sinh viên tự nguyện, xem nền rồi cho mỗi người làm hai bộ từ khác nhưng độ khó gần nhau ở hai buổi, ghi giấc ngủ và ôn thêm. Đoạn cũng giới hạn nhớ ngắn hạn chỉ là một chỉ số, không thay năng lực dài hạn. An tóm tắt thành đã chứng minh sáng luôn hơn tối. Lâm sửa: chỉ có câu hỏi, điều kiện so và phương pháp dự tính, chưa kết quả hay kết luận. An đổi thành chuẩn bị so biểu hiện ngắn hạn, kiểm soát một phần điều kiện tác động. Bạn giữ từ chuẩn bị, liệu có, ghi chỉ được mô tả mục đích từ đoạn này, không tuyên bên nào thắng thay tác giả.",
    en: "This is an introduction excerpt from a fictional research plan, not a completed experimental report. The author observes that some students prefer morning vocabulary practice and others study at night. Classroom discussions often turn personal habits into universally effective methods without checking comparable study duration, initial knowledge or review frequency. The plan asks whether short-term recall differs between the two periods under equal practice time and materials. It proposes thirty volunteers, a baseline check and separate exercises in both periods using different but similarly difficult word lists, while recording sleep and additional review. The introduction also limits short-term recall to one indicator rather than a complete measure of long-term language ability. An summarizes it as proof that morning study is always better. Lin points out that the excerpt gives a question, comparison conditions and proposed methods, but no results or final conclusion. An revises the summary: the plan will compare short-term performance while controlling some conditions that could affect the comparison. Keeping words such as 'plans' and 'whether' preserves the distinction. This excerpt supports a description of the research purpose, not an announcement that either method has won.",
    objectives: [
      [
        "Nhận ra câu hỏi, kế hoạch và giới hạn chỉ số trong mở đầu.",
        "Identify the question, proposed method and indicator limit in an introduction.",
        "识别引言中的问题、拟用办法和指标限制。",
      ],
      [
        "Giữ mức chắc chắn của 准备、是否 khi tóm tắt.",
        "Preserve the uncertainty of 准备 and 是否 in a summary.",
        "摘要保留准备、是否表达的未确定性。",
      ],
    ],
    points: [
      p(
        [
          "Kế hoạch chưa phải kết quả",
          "A proposal is not a result",
          "计划不是结果",
        ],
        [
          "准备招募 cho biết chưa khẳng định đã làm. 是否有差别 là câu hỏi; đổi thành 已证明 tạo kết luận không có trong đoạn.",
          "准备招募 describes a proposed action, not its completion. 是否有差别 is a question; changing it to 已证明 invents a conclusion absent from the excerpt.",
          "准备招募不等于已完成招募，是否有差别是问题。改成已证明就加入了段落没有给的结论。",
        ],
        [
          [
            "作者准备比较两个时段。",
            "zuò zhě zhǔn bèi bǐ jiào liǎng gè shí duàn",
            "tác giả chuẩn bị so hai thời điểm",
            "The author plans to compare two periods",
          ],
          [
            "这里还没有报告结果。",
            "zhè lǐ hái méi yǒu bào gào jié guǒ",
            "đây chưa báo cáo kết quả",
            "No results are reported here yet",
          ],
        ],
      ),
      p(
        [
          "Giới hạn cái đang đo",
          "Limit what the indicator measures",
          "限定指标所代表的内容",
        ],
        [
          "短期回忆 trong kế hoạch khác toàn bộ năng lực lâu dài. 文本说控制部分条件 cũng không có nghĩa kiểm soát được mọi khác biệt.",
          "Short-term recall in the plan differs from total long-term ability. Controlling some conditions also does not establish control of every possible difference.",
          "计划中的短期回忆不同于完整长期能力。控制部分条件，也不等于控制所有可能差异。",
        ],
        [
          [
            "短期回忆只是一个指标。",
            "duǎn qī huí yì zhǐ shì yī gè zhǐ biāo",
            "nhớ ngắn hạn chỉ là một chỉ số",
            "Short-term recall is only one indicator",
          ],
          [
            "摘要应说明目的，不补结论。",
            "zhāi yào yīng shuō míng mù dì bù bǔ jié lùn",
            "tóm tắt nên nêu mục đích, không tự thêm kết luận",
            "A summary should state the purpose without adding a conclusion",
          ],
        ],
      ),
    ],
    vocabulary: [
      [
        "引言",
        "yǐn yán",
        "mở đầu nghiên cứu",
        "introduction",
        "文章开头介绍问题的部分",
      ],
      ["节选", "jié xuǎn", "trích đoạn", "excerpt", "从完整文本中选出的一段"],
      ["实验", "shí yàn", "thí nghiệm", "experiment", "按计划观察比较的方法"],
      ["时长", "shí cháng", "thời lượng", "duration", "持续的时间长度"],
      ["基础", "jī chǔ", "nền tảng", "baseline knowledge", "原有的知识水平"],
      ["次数", "cì shù", "số lần", "frequency count", "发生的回数"],
      ["短期", "duǎn qī", "ngắn hạn", "short-term", "较短的一段时间"],
      ["回忆", "huí yì", "nhớ lại", "recall", "重新想起学过的内容"],
      [
        "招募",
        "zhāo mù",
        "tuyển người tham gia",
        "recruit",
        "邀请合适的人参加",
      ],
      ["词表", "cí biǎo", "bảng từ", "word list", "按项列出的词语"],
      ["指标", "zhǐ biāo", "chỉ số", "indicator", "用来观察某方面表现的项目"],
      [
        "拟用",
        "nǐ yòng",
        "dự kiến dùng",
        "proposed for use",
        "计划使用但未必已实行",
      ],
      ["控制", "kòng zhì", "kiểm soát", "control", "安排条件以减少影响"],
      ["结论", "jié lùn", "kết luận", "conclusion", "根据结果作出的判断"],
    ],
    questions: [
      c(
        "这段属于什么文本？",
        [
          "虚构研究计划的引言",
          "已经结束的实验结果",
          "保证学习效果的广告",
          "全校学生的最终成绩单",
        ],
        0,
        "开头明确是计划引言，尚无结果。",
      ),
      c(
        "计划准备招募多少人？",
        ["三十名自愿学生", "三百名教师", "全校所有人", "没有任何招募打算"],
        0,
        "准备三十名，不是已完成实验。",
      ),
      {
        ...c(
          "听课文，准备比较什么？",
          [
            "两个时段的短期回忆表现",
            "所有语言能力的终身成绩",
            "两所学校的房租",
            "教师收入",
          ],
          0,
          "问题限定在同样练习条件的短期表现。",
        ),
        skill: "listening",
      },
      c(
        "词表怎样安排？",
        [
          "不同但难度相近",
          "完全不考虑难度",
          "一组只学零个词",
          "用结果倒推词表",
        ],
        0,
        "不同表但难度相近是拟用方法。",
      ),
      c(
        "安原摘要有什么问题？",
        [
          "把研究问题改成已经证明的结论",
          "保留了准备和是否",
          "注明尚无结果",
          "说明了观察范围",
        ],
        0,
        "已证明早学一定好是自加结论。",
      ),
      c(
        "哪个摘要最符合这一段？",
        [
          "计划比较时段表现并控制部分条件",
          "已证明早学永远更好",
          "已证明晚学无效",
          "短期回忆就是全部长期能力",
        ],
        0,
        "符合文本阶段、目的和有限控制。",
      ),
      t(
        "补全根据研究结果作出判断的词：结___。只写汉字。",
        "论",
        "本段尚未给出该研究的最终判断。",
      ),
    ],
    sound: [
      "作者准备比较两个时段，还没有报告结果。",
      "zuò zhě zhǔn bèi bǐ jiào liǎng gè shí duàn hái méi yǒu bào gào jié guǒ",
      [
        "Nhấn 准备 và 还没有, ngắt sau 时段. Phân biệt jié trong 结果 với jiè, không bỏ âm cuối guǒ.",
        "Stress 准备 and 还没有, pausing after 时段. Distinguish jié in 结果 from jiè and retain the final syllable guǒ.",
        "突出准备、还没有，时段后停顿；结果的jié读二声，不读jiè，guǒ音节完整。",
      ],
    ],
    extraSound: [
      "短期回忆不能单独代表长期能力。",
      "duǎn qī huí yì bù néng dān dú dài biǎo cháng qī néng lì",
      [
        "Đối chiếu 短期 duǎnqī với 长期 chángqī. 单独 dāndú có âm d không bật hơi; nói rõ giới hạn 不能.",
        "Contrast 短期 duǎnqī with 长期 chángqī. The d in 单独 is unaspirated; make 不能 clear to preserve the limit.",
        "对比短期duǎnqī和长期chángqī；单独dāndú的d不送气，不能要读清，保留限制。",
      ],
    ],
    write: ["sentence", ["作者准备比较两个时段。", "这里还没有报告结果。"]],
    extraWriting: [
      [
        "Tóm tắt mở đầu bằng mục tiêu, cách so và điều chưa biết.",
        "Summarize the introduction through its purpose, comparison and remaining unknowns.",
        "按目的、比较办法和未知事项概括引言。",
      ],
      "这段引言提出在相近条件下，早晚练习的短期回忆是否不同。作者准备招募三十名学生，先了解基础，再让每个人在两个时段练难度相近的不同词表，并记录睡眠和额外复习。文本还没有结果，不能说已证明哪种方法更好。短期指标也不代表全部长期语言能力，摘要应保留这些限制。",
    ],
    speak: [
      [
        "Giải thích vì sao chưa thể tuyên bố phương pháp thắng.",
        "Explain why no winning method can yet be announced.",
        "说明为什么现在不能宣布哪种方法胜出。",
      ],
      "这里是虚构计划的引言，只给出问题和准备采用的办法。作者想在相近条件下比较两个时段的短期回忆，准备招募三十名学生，但还没有报告结果。我们可以说明目的、样本计划和观察指标，不能补成早学已经被证明更好，也不能把短期表现当作全部长期能力。",
    ],
    review: [
      "Nhận diện ba từ chỉ giai đoạn kế hoạch rồi tóm tắt không thêm kết quả.",
      "Identify planning-stage language and summarize without adding a result.",
      "找出计划阶段的用语，再作不添加结果的摘要。",
    ],
  },
  {
    title: [
      "Đối chiếu hai cách giải thích việc chậm trễ",
      "Comparing explanations for a service delay",
      "比较服务延迟的两种解释",
    ],
    text: "下面是一次虚构活动延迟的两份说明。周五讲座原定下午两点开始，实际两点二十分才开场。服务台说明，打印机一点五十分出故障，两点十二分恢复，最后几张签到凭条到两点十五分才打完，因此部分听众办手续较晚。志愿者的观察记录则写，一点五十五分已有较长队伍，最初只有一个窗口，两点零五分才增加第二名工作人员。他认为窗口开得晚也是原因。组织者起初想只保留打印机故障这一解释，觉得设备问题最容易写清。安提醒，两份材料关注的环节不同，一个说设备和凭条，一个说排队与人手，不能因为一种解释具体，就删掉另一种可能。另一方面，两份说明都没有记录每位听众完成手续的时刻，也没有给出讲座等候最后一人的决定过程，所以还不能精确分出每个因素造成几分钟延迟。小组决定在总结中同时列出已知时间和待查问题，并询问当班记录。下一次先提前测试打印机，同时检查高峰时段的窗口安排。安说，采取两个预防办法不等于已经证明两个因素各占一半，改进建议与原因比例仍要分开说明。",
    vi: "Hai bản giải thích một hoạt động trễ hư cấu: diễn thuyết thứ sáu định hai giờ, thực tế 2:20. Quầy nói máy in hỏng 1:50, khôi phục 2:12, phiếu cuối 2:15 mới in xong, vài người làm thủ tục muộn. Nhật ký tình nguyện viên nói 1:55 đã hàng dài, chỉ một cửa, 2:05 mới thêm người thứ hai; bạn nghĩ mở quầy chậm cũng góp phần. Ban đầu ban tổ chức muốn chỉ giữ lỗi máy vì dễ tả. An nhắc hai nguồn nhìn hai khâu: thiết bị/phiếu và hàng đợi/nhân lực. Giải thích cụ thể không đủ loại khả năng kia. Nhưng cả hai đều thiếu giờ xong thủ tục từng người và quyết định đợi người cuối, nên chưa chia được mỗi yếu tố gây mấy phút. Nhóm liệt kê giờ biết, câu cần tra và hỏi sổ trực. Lần sau thử máy sớm, kiểm lịch quầy lúc cao điểm. Hai biện pháp phòng không chứng minh hai nguyên nhân chia đôi; đề xuất cải thiện cần tách tỷ lệ nguyên nhân.",
    en: "Two accounts explain a fictional delayed event. Friday's public lecture was originally scheduled to begin at two o'clock but actually started at 2:20. The service desk reports a printer failure at 1:50, restoration at 2:12 and final check-in slips printed at 2:15, delaying some registrations. A volunteer records a long queue at 1:55, only one counter initially and a second worker added at 2:05, suggesting staffing also contributed. Organizers initially want to retain only the printer explanation because the equipment fault is easy to describe. An notes that the sources focus on different stages: equipment and slips versus queues and staffing. One specific account does not eliminate the other possibility. Neither source records each attendee's completion time or the decision to wait for the last person, so minutes attributable to each factor cannot be precisely separated. The group will list known times and open questions and consult shift records. Next time it will test the printer early and review peak counter staffing. An emphasizes that taking two preventive measures does not prove equal causal shares. Improvement proposals and the proportions of causes remain distinct questions.",
    objectives: [
      [
        "Đối chiếu thời gian và phạm vi giải thích của hai nguồn.",
        "Compare the timelines and explanatory scope of two sources.",
        "对照两个来源的时间和解释范围。",
      ],
      [
        "Giữ các nguyên nhân khả dĩ mà không tự chia tỷ lệ tác động.",
        "Retain possible contributing causes without inventing their shares.",
        "保留可能因素，不自行分配影响比例。",
      ],
    ],
    points: [
      p(
        [
          "Khác khâu không nhất thiết mâu thuẫn",
          "Different stages need not conflict",
          "环节不同未必矛盾",
        ],
        [
          "服务台 nêu máy và phiếu, 志愿者 nêu quầy và hàng đợi. 也是原因 là đề xuất yếu tố thêm, không tự chứng minh máy không hỏng.",
          "The desk covers printer and slips; the volunteer covers counters and queues. 也是原因 proposes an additional factor rather than showing there was no printer fault.",
          "服务台说设备凭条，志愿者说窗口队伍。也是原因提出附加因素，不自动证明打印机没故障。",
        ],
        [
          [
            "设备问题和人手安排可能同时影响。",
            "shè bèi wèn tí hé rén shǒu ān pái kě néng tóng shí yǐng xiǎng",
            "thiết bị và nhân lực có thể cùng tác động",
            "Equipment and staffing may both have an effect",
          ],
          [
            "两份说明关注不同环节。",
            "liǎng fèn shuō míng guān zhù bù tóng huán jié",
            "hai giải thích chú ý các khâu khác nhau",
            "The accounts focus on different stages",
          ],
        ],
      ),
      p(
        [
          "Biện pháp không chứng minh tỷ lệ",
          "A remedy does not establish a share",
          "办法不证明比例",
        ],
        [
          "同时预防 hai rủi ro là lựa chọn hành động dưới thông tin thiếu. Muốn tách tỷ lệ nguyên nhân cần ghi chép bổ sung, không lấy số biện pháp để chia đôi tác động.",
          "Preventing both risks is an action under incomplete information. Separating causal shares needs more records, not division based on the number of measures.",
          "同时预防两种风险是在信息不全下行动。区分原因比例要补记录，不能按办法数量平分影响。",
        ],
        [
          [
            "现在还不能分出各造成几分钟。",
            "xiàn zài hái bù néng fēn chū gè zào chéng jǐ fēn zhōng",
            "hiện chưa tách được mỗi yếu tố gây mấy phút",
            "We cannot yet separate the minutes each caused",
          ],
          [
            "先查记录，再讨论原因比例。",
            "xiān chá jì lù zài tǎo lùn yuán yīn bǐ lì",
            "tra ghi chép trước rồi bàn tỷ lệ nguyên nhân",
            "Check records before discussing causal shares",
          ],
        ],
      ),
    ],
    vocabulary: [
      ["延迟", "yán chí", "chậm trễ", "delay", "比原定时间晚"],
      [
        "凭条",
        "píng tiáo",
        "phiếu xác nhận",
        "receipt slip",
        "证明办理过事项的纸条",
      ],
      [
        "故障",
        "gù zhàng",
        "sự cố thiết bị",
        "malfunction",
        "设备不能正常工作的情况",
      ],
      ["恢复", "huī fù", "khôi phục", "restore", "回到可用状态"],
      ["听众", "tīng zhòng", "người nghe", "audience", "听讲座等内容的人"],
      [
        "志愿者",
        "zhì yuàn zhě",
        "tình nguyện viên",
        "volunteer",
        "自愿提供服务的人",
      ],
      [
        "窗口",
        "chuāng kǒu",
        "quầy dịch vụ",
        "service counter",
        "办理业务的位置",
      ],
      ["人手", "rén shǒu", "nhân lực", "staffing", "可参与工作的人员"],
      [
        "组织者",
        "zǔ zhī zhě",
        "người tổ chức",
        "organizer",
        "负责安排活动的人",
      ],
      ["环节", "huán jié", "khâu", "stage", "流程中的一个部分"],
      ["精确", "jīng què", "chính xác", "precise", "细致而准确"],
      ["当班", "dāng bān", "đang ca trực", "on shift", "在指定时段负责工作"],
      ["高峰", "gāo fēng", "cao điểm", "peak period", "需求或人数特别多的时段"],
      ["比例", "bǐ lì", "tỷ lệ", "proportion", "部分与整体或彼此数量关系"],
    ],
    questions: [
      c(
        "讲座实际几点开始？",
        ["两点二十分", "两点整", "一点五十分", "两点十二分"],
        0,
        "两点原定，两点二十分实际。",
      ),
      c(
        "服务台说明重点是什么？",
        [
          "打印故障及凭条完成时间",
          "所有人到场的完整路径",
          "志愿者从未出现",
          "没有任何签到手续",
        ],
        0,
        "其范围是设备和凭条，不是所有流程。",
      ),
      {
        ...c(
          "听课文，第二名工作人员何时加入？",
          ["两点零五分", "一点五十五分", "两点二十分以后", "上午十点"],
          0,
          "志愿者记录两点零五分增加人手。",
        ),
        skill: "listening",
      },
      c(
        "为什么不能只因设备解释具体就排除人手因素？",
        [
          "它们涉及不同环节且可同时影响",
          "具体说法必定错误",
          "人手永远不影响排队",
          "已有所有个体时间数据",
        ],
        0,
        "两种机制不必互斥，资料仍不完整。",
      ),
      c(
        "哪种信息两份材料都没有？",
        [
          "每人完成手续的时刻",
          "原定开场时间",
          "打印机恢复时间",
          "第二窗口加入时间",
        ],
        0,
        "缺少个人完成记录，难精确归因。",
      ),
      c(
        "同时采取两个办法能证明什么？",
        [
          "不自动证明两个因素各占一半",
          "两原因一定各十分钟",
          "打印机一定没坏",
          "不用再核查任何记录",
        ],
        0,
        "行动安排和原因比例不能混为一谈。",
      ),
      t(
        "补全部分数量关系的术语：比___。只写汉字。",
        "例",
        "原因的数量关系还需证据，不能按办法数来分。",
      ),
    ],
    sound: [
      "两份说明关注不同环节，可能同时有影响。",
      "liǎng fèn shuō míng guān zhù bù tóng huán jié kě néng tóng shí yǒu yǐng xiǎng",
      [
        "Ngắt trước 可能, giữ mức khả dĩ. 环节 huánjié có n cuối 环; phân biệt với huá không âm cuối.",
        "Pause before 可能 to preserve possibility. 环 in 环节 huánjié ends in n; retain it rather than saying huá.",
        "可能前停顿，保留推测程度；环节huánjié中环有n韵尾，不读成没有韵尾的huá。",
      ],
    ],
    extraSound: [
      "改进办法不等于已经证明原因比例。",
      "gǎi jìn bàn fǎ bù děng yú yǐ jīng zhèng míng yuán yīn bǐ lì",
      [
        "Nhấn 不等于 để tách đề xuất với chứng minh. 比例 bǐlì có hai thanh khác nhau, giữ rõ l trong lì.",
        "Emphasize 不等于 to separate a proposal from proof. 比例 bǐlì uses contrasting tones; keep the l in lì clear.",
        "突出不等于，分开行动建议与证明；比例bǐlì三声接四声，l声母清楚，按意群停顿。",
      ],
    ],
    write: ["sentence", ["两份说明关注不同环节。", "原因比例还需要查记录。"]],
    extraWriting: [
      [
        "Viết tổng kết giữ hai khả năng, giờ đã biết và dữ liệu còn thiếu.",
        "Write a summary preserving both possibilities, known times and missing evidence.",
        "写总结保留两种可能、已知时间和缺失依据。",
      ],
      "讲座比原定晚二十分钟。服务台报告打印机故障，志愿者记录排队和窗口增加较晚，两份说明关注不同环节，可能同时有影响。但没有每位听众完成手续的时间，也缺少等候决定的记录，现在不能精确分出各因素造成几分钟。可以提前测试设备并检查人手安排，同时补查记录，不把两个办法写成原因各占一半。",
    ],
    speak: [
      [
        "So sánh hai nguồn, nêu giới hạn và hai bước phòng ngừa.",
        "Compare both accounts, state the limit and describe two preventive actions.",
        "比较两个来源，说明限制和两项预防办法。",
      ],
      "服务台说打印机一点五十故障、两点十二恢复，志愿者说队伍较长、两点零五才加人。这些涉及设备和人手两个环节，可能同时影响开场。但没有个体完成时间和等候决定，不能分出准确比例。建议下次提前测试机器并安排高峰窗口，同时补查记录。",
    ],
    review: [
      "Nhớ một mốc mỗi nguồn và một câu không thể suy ra từ dữ liệu.",
      "Recall one time from each source and one claim the evidence cannot establish.",
      "回想各来源一个时间，以及资料不能支持的一个断言。",
    ],
  },
  {
    title: [
      "Suy luận tính cách từ lời văn",
      "Supporting a character inference with wording",
      "用文中措辞支持人物判断",
    ],
    primarySkill: "listening",
    text: "这是一段虚构人物描写。阿岚第一次参加读书会，坐在靠门的位置，把准备好的问题折在书里。别人轮流发言时，她几次抬起头，又低头在纸边补字。主持人问她是否有想法，她先说，可能只是我读漏了，然后指出结尾的一句话似乎和前面的承诺不一致。她没有提高声音，却把两处页码都找了出来。旁边的同学解释，前面的承诺是另一个人物说的，阿岚翻回去确认后笑了，说那我刚才的比较要改一下，谢谢你提醒。讨论结束，她帮忙把椅子推回原位，又问下次能不能提前收到篇目。安读完说，阿岚很内向，所以肯定没有自己的意见。小林不同意，认为低头补字和谨慎开场可能显示她发言前在斟酌，但指出矛盾、给出页码都表明她有主动思考。愿意修正也不等于什么都随别人说。两人最后把判断改成，在这次陌生场合里，阿岚表达比较谨慎，却愿意提出有依据的问题并接受纠正。文本没有写她在所有场合的表现，不能仅凭一次读书会给她下永久的性格结论。",
    vi: "Đoạn tả nhân vật hư cấu: lần đầu tới câu lạc bộ đọc, A Lam ngồi gần cửa, gấp câu hỏi trong sách. Khi người khác lần lượt nói, cô vài lần ngẩng rồi cúi bổ sung bên giấy. Được hỏi, cô mở đầu có thể mình đọc sót rồi chỉ câu cuối dường khác lời hứa trước. Cô không nói lớn nhưng tìm cả hai số trang. Bạn cạnh giải thích lời hứa là nhân vật khác nói; A Lam giở xác nhận, cười sửa so sánh và cảm ơn. Tan buổi cô xếp ghế, hỏi lần sau nhận danh mục sớm được không. An nhận xét hướng nội nên chắc không có ý riêng. Lâm cho rằng ghi thêm và mở lời dè dặt có thể là cân nhắc; nêu mâu thuẫn, dẫn trang cho thấy chủ động suy nghĩ. Sẵn sửa không có nghĩa ai nói cũng theo. Nhóm sửa kết luận: trong buổi lạ này cô phát biểu thận trọng, vẫn hỏi có căn cứ và nhận sửa. Không có hành vi mọi hoàn cảnh, không thể định tính cách vĩnh viễn từ một buổi.",
    en: "In this fictional character sketch, Alan attends a reading group for the first time, sits near the door and folds prepared questions inside a book. As others speak in turn, Alan looks up several times, then adds notes on the paper's edge. When invited, Alan begins by suggesting something may have been missed and identifies an ending sentence that seems inconsistent with an earlier promise. Without raising their voice, Alan locates both page numbers. A neighbour explains that a different character made the promise. Alan checks, smiles, revises the comparison and thanks the neighbour. Afterwards, Alan helps replace chairs and asks for the next reading list in advance. An concludes that Alan is introverted and therefore has no independent views. Lin disagrees: the notes and cautious opening may show deliberation, while identifying a conflict and giving page references show active thought. Accepting correction does not mean agreeing with everything. They revise the interpretation to cautious expression in this unfamiliar setting, combined with evidence-based questions and willingness to correct. The passage gives no account of every setting, so one meeting cannot establish a permanent personality judgment.",
    objectives: [
      [
        "Dẫn hành động, lời nói cụ thể để hỗ trợ nhận xét nhân vật.",
        "Support a character interpretation with specific actions and wording.",
        "引用具体行动和措辞支持人物理解。",
      ],
      [
        "Giới hạn suy luận trong hoàn cảnh được kể và xét bằng chứng ngược.",
        "Limit inference to the narrated setting and consider counterevidence.",
        "把推断限定于所写场合，并考虑相反依据。",
      ],
    ],
    points: [
      p(
        [
          "Suy luận có lời văn đỡ",
          "Inference needs textual support",
          "推断要有措辞支撑",
        ],
        [
          "可能只是我读漏了 là lời mở dè dặt. Trang sách và câu hỏi cụ thể chống lại kết luận không có ý riêng; tách lời kể quan sát với nhãn của người đọc.",
          "可能只是我读漏了 is cautious phrasing. Specific questions and page references challenge the 'no independent view' label; separate observed narration from a reader's label.",
          "可能只是我读漏了语气谨慎。具体提问和页码反驳没有自己意见的判断，须分清叙述观察与读者标签。",
        ],
        [
          [
            "她说得谨慎，但提出了具体问题。",
            "tā shuō de jǐn shèn dàn tí chū le jù tǐ wèn tí",
            "cô nói thận trọng nhưng nêu vấn đề cụ thể",
            "She spoke cautiously but raised a specific question",
          ],
          [
            "页码说明她查过文本。",
            "yè mǎ shuō míng tā chá guò wén běn",
            "số trang cho thấy cô đã tra văn bản",
            "The page references show she checked the text",
          ],
        ],
      ),
      p(
        [
          "Sửa ý không phải mất ý riêng",
          "Revision is not absence of thought",
          "修正不等于没有主见",
        ],
        [
          "翻回确认 rồi mới sửa là đáp ứng thông tin mới. Giới hạn 在这次场合里 ngăn biến một tình huống thành tính cách cố định mọi nơi.",
          "Checking before revising responds to new information. 在这次场合里 prevents turning one episode into a fixed trait across all situations.",
          "翻回确认后修正是回应新信息。在这次场合里限定场景，防止一次表现变成所有场合的固定性格。",
        ],
        [
          [
            "确认后修正，不等于盲目同意。",
            "què rèn hòu xiū zhèng bù děng yú máng mù tóng yì",
            "xác nhận rồi sửa không đồng nghĩa đồng ý mù quáng",
            "Revising after checking is not blind agreement",
          ],
          [
            "这里不能说明她在所有场合都这样。",
            "zhè lǐ bù néng shuō míng tā zài suǒ yǒu chǎng hé dōu zhè yàng",
            "đây không nói cô ở mọi hoàn cảnh đều vậy",
            "This does not establish that she acts the same everywhere",
          ],
        ],
      ),
    ],
    vocabulary: [
      ["描写", "miáo xiě", "miêu tả", "portrayal", "用语言展现人物或场景"],
      ["轮流", "lún liú", "lần lượt", "take turns", "按顺序先后进行"],
      [
        "主持人",
        "zhǔ chí rén",
        "người điều phối",
        "moderator",
        "引导活动进程的人",
      ],
      ["结尾", "jié wěi", "đoạn kết", "ending", "文本最后的部分"],
      ["承诺", "chéng nuò", "lời hứa", "promise", "答应要做到的事"],
      ["页码", "yè mǎ", "số trang", "page number", "标明页面位置的数字"],
      ["原位", "yuán wèi", "vị trí cũ", "original position", "最初所在的位置"],
      [
        "篇目",
        "piān mù",
        "danh mục bài đọc",
        "reading list",
        "文章或作品的目录",
      ],
      [
        "内向",
        "nèi xiàng",
        "hướng nội",
        "introverted",
        "常用来描述较少外露的性格倾向",
      ],
      ["斟酌", "zhēn zhuó", "cân nhắc", "deliberate", "仔细考虑怎样表达或决定"],
      ["矛盾", "máo dùn", "mâu thuẫn", "inconsistency", "两种说法难以同时成立"],
      [
        "主见",
        "zhǔ jiàn",
        "chính kiến",
        "independent judgment",
        "自己的看法和判断",
      ],
      ["陌生", "mò shēng", "xa lạ", "unfamiliar", "以前不熟悉的"],
      ["措辞", "cuò cí", "cách dùng lời", "wording", "表达时选择的词句"],
    ],
    questions: [
      c(
        "阿岚发言前做了什么？",
        [
          "抬头后又低头补字",
          "一直不看书就离开",
          "把所有问题扔掉",
          "已保证自己绝不出错",
        ],
        0,
        "叙述给出具体准备动作，不能直接贴无主见标签。",
      ),
      c(
        "哪项反驳她没有自己的意见？",
        [
          "主动指出不一致并给页码",
          "只因坐在门边",
          "只因音量不大",
          "所有场合都没说话的记录",
        ],
        0,
        "问题及页码显示主动阅读思考。",
      ),
      {
        ...c(
          "听课文，别人解释后她怎样回应？",
          [
            "翻回确认后修正并道谢",
            "不核对就指责对方",
            "立即离场不再阅读",
            "说全部文本都错",
          ],
          0,
          "修正经过确认，不是毫无判断地附和。",
        ),
        skill: "listening",
      },
      c(
        "哪句话最显示开场谨慎？",
        [
          "可能只是我读漏了",
          "我保证永远正确",
          "所有人都必须同意",
          "我不需要看文本",
        ],
        0,
        "可能和自我限定体现谨慎措辞。",
      ),
      c(
        "活动结束她还做了什么？",
        [
          "整理椅子并问下次篇目",
          "删除所有人的页码",
          "宣布读书会永久停办",
          "承诺从此不提问",
        ],
        0,
        "结尾的参与行动仍须按文本说。",
      ),
      c(
        "哪种判断范围最恰当？",
        [
          "本次陌生场合谨慎且愿意提问纠正",
          "所有场合永远没有意见",
          "她所有比较都不会错",
          "她永远拒绝新信息",
        ],
        0,
        "保留场合限制并兼顾两类证据。",
      ),
      t(
        "补全表示自己判断和看法的词：主___。只写汉字。",
        "见",
        "愿意纠正不能自动证明缺少自己的判断。",
      ),
    ],
    sound: [
      "她表达谨慎，却愿意提出有依据的问题。",
      "tā biǎo dá jǐn shèn què yuàn yì tí chū yǒu yī jù de wèn tí",
      [
        "Nhấn 却 để nối hai đặc điểm không loại nhau. 谨慎 jǐnshèn có n cuối, giữ rõ thanh ba rồi bốn.",
        "Emphasize 却 to connect compatible traits. Keep the n endings and third-then-fourth tones of 谨慎 jǐnshèn clear.",
        "突出却，连接并不互斥的特点；谨慎jǐnshèn保留n韵尾，三声接四声按意群自然读。",
      ],
    ],
    extraSound: [
      "确认以后再修正，不等于没有主见。",
      "què rèn yǐ hòu zài xiū zhèng bù děng yú méi yǒu zhǔ jiàn",
      [
        "Ngắt sau 修正, nhấn 不等于. 主见 zhǔjiàn bắt đầu zh, khác z; giữ rõ kết luận có giới hạn.",
        "Pause after 修正 and emphasize 不等于. 主见 zhǔjiàn begins with zh rather than z; preserve the limited inference.",
        "修正后停顿，突出不等于；主见zhǔjiàn的zh区别于z，别把有限判断读成永久性格结论。",
      ],
    ],
    write: [
      "sentence",
      ["她谨慎，却提出了具体问题。", "愿意修正不等于没有主见。"],
    ],
    extraWriting: [
      [
        "Viết nhận xét nhân vật, dẫn hai chi tiết và giới hạn bối cảnh.",
        "Write a character interpretation with two details and a setting limit.",
        "写人物分析，引用两处细节并限定场景。",
      ],
      "阿岚在第一次读书会里表达谨慎，从可能只是我读漏了和发言前补字可以看出。但她主动提出结尾与承诺的不一致，还找出页码，不能说没有自己的意见。别人指出人物不同后，她翻回确认再修正，说明愿意接受新信息。结论应限定在本次陌生场合，不把一次表现当作所有场合的永久性格。",
    ],
    speak: [
      [
        "Dùng lời văn để sửa nhận xét cô không có ý riêng.",
        "Use the passage to correct the claim that Alan has no independent views.",
        "用文本纠正她没有自己意见的说法。",
      ],
      "我不同意只凭谨慎就说阿岚没有主见。她准备问题，指出两句话不一致，还给出页码，这些表明主动思考。别人解释人物不同后，她回去确认再修改，不是盲目附和。可以说本次陌生场合里她表达谨慎，也愿意问有依据的问题；文本不足以推断她所有场合的性格。",
    ],
    review: [
      "Nêu một lời mở dè dặt, một hành động chủ động và phạm vi kết luận.",
      "Recall cautious wording, an active choice and the interpretation's scope.",
      "回想一句谨慎措辞、一项主动行为和结论范围。",
    ],
  },
  {
    title: [
      "Giải thích hướng dẫn kỹ thuật cho người mới",
      "Mediating a technical instruction for a beginner",
      "向初学者转述技术操作说明",
    ],
    text: "这是一份虚构文档软件的操作说明。社团要把两页活动安排发给参加者，文件应导出为PDF，但原稿仍要保留，方便以后修改。说明要求先保存原稿，再选择导出，格式选PDF，页面范围选全部，最后打开导出的文件检查两页是否完整。刚接手的同学看不懂导出，以为只要把文件名最后几个字改成PDF就行。安没有只把原说明读一遍，而是解释，改名字不会改变里面的格式，导出是让软件另外生成一个指定格式的文件，原稿不应被覆盖。她示范先保存，再从菜单选择导出，并提醒两页都要包括。预览时，他们发现第二页表格右边被截掉。安没有因为文件能打开就说已经完成，而是回到原稿调整版式，再重新导出并检查。她请同学用自己的话复述，确认他理解保存、导出和核对三个不同动作。最后，同学把检查过的PDF作为附件发送，原稿留在原来的文件夹里。安还说明，这些按钮是本课示例软件的叫法，换软件时要对照相应说明，不能只凭相似图标猜。",
    vi: "Đây là chỉ dẫn của phần mềm văn bản hư cấu. Câu lạc bộ gửi hai trang lịch hoạt động dạng PDF, vẫn giữ bản gốc để sửa sau. Cần lưu gốc, chọn xuất, định dạng PDF, toàn bộ trang rồi mở file mới kiểm đủ hai trang. Bạn mới không hiểu xuất, tưởng đổi đuôi tên thành PDF là xong. An không chỉ đọc lại mà giải thích đổi tên không đổi định dạng; xuất là tạo tệp khác theo định dạng chọn, không đè gốc. Bạn minh họa lưu rồi mở mục xuất trong menu, nhắc gồm cả hai trang. Xem trước thấy bảng trang hai cụt mép phải. Mở được chưa phải xong, An trở về gốc chỉnh bố cục, xuất và kiểm lại. Bạn nhờ người mới nói lại để phân biệt lưu, xuất, đối chiếu. Cuối cùng gửi PDF đã kiểm làm đính kèm, giữ gốc trong thư mục cũ. An nhắc tên nút chỉ thuộc phần mềm ví dụ; đổi ứng dụng phải đọc chỉ dẫn tương ứng thay vì đoán từ biểu tượng giống.",
    en: "These instructions belong to fictional document software. A club must send participants a two-page activity plan as a PDF while keeping the editable original for later changes. The instructions say to save the original, choose Export, select PDF and all pages, then open the output to verify both pages. A new helper misunderstands exporting as merely changing the filename ending to PDF. Rather than repeat the technical wording, An explains that renaming does not change the internal format: exporting creates another file in the selected format without overwriting the original. An demonstrates saving, choosing the menu option and including both pages. The preview reveals that the table's right side is cut off on page two. An does not treat successful opening as completion, but adjusts the original layout, exports again and checks. Asking the helper to retell the steps verifies understanding of saving, exporting and checking as distinct actions. The checked PDF is finally sent as an attachment, with the original retained in its folder. An explains that the button names belong to the example software; another application needs its own instructions rather than guesses from similar icons.",
    objectives: [
      [
        "Giải thích thuật ngữ bằng hành động dễ hiểu mà giữ điều kiện gốc.",
        "Explain a technical term through accessible actions while preserving its conditions.",
        "用易懂动作解释术语，同时保留原有条件。",
      ],
      [
        "Kiểm sản phẩm thực và nhờ người mới nói lại để xác nhận hiểu.",
        "Check the actual output and use a beginner's retelling to verify understanding.",
        "检查实际输出，并请初学者复述以确认理解。",
      ],
    ],
    points: [
      p(
        [
          "Nói dễ hiểu vẫn giữ ý",
          "Plain language preserves meaning",
          "说得简单但不改意思",
        ],
        [
          "也就是说 có thể diễn giải 导出 thành tạo file khác theo định dạng. Không giản lược thành đổi tên hoặc bỏ điều kiện giữ bản gốc.",
          "也就是说 can unpack 导出 as creating another file in a specified format. Do not simplify it into renaming or omit retaining the original.",
          "也就是说可把导出解释为按格式另生成文件，但不能简化成改名字，也不能删掉保留原稿的条件。",
        ],
        [
          [
            "导出，也就是说另外生成指定格式的文件。",
            "dǎo chū yě jiù shì shuō lìng wài shēng chéng zhǐ dìng gé shì de wén jiàn",
            "xuất nghĩa là tạo tệp khác theo định dạng chỉ định",
            "Export means creating another file in the specified format",
          ],
          [
            "改文件名不等于改变格式。",
            "gǎi wén jiàn míng bù děng yú gǎi biàn gé shì",
            "đổi tên file không đồng nghĩa đổi định dạng",
            "Renaming is not changing the format",
          ],
        ],
      ),
      p(
        ["Mở được chưa đủ", "Opening is not sufficient", "能打开还不够"],
        [
          "Hai trang và bảng đủ là tiêu chí nội dung; ứng dụng mở file chỉ kiểm được một phần. 复述 kiểm hiểu, không phải chỉ hỏi nghe rõ chưa.",
          "Complete pages and tables are content checks; a file opening passes only part of the check. Retelling checks understanding beyond simply asking whether instructions were heard.",
          "两页和表格完整才满足内容核对，能打开只检查一部分。复述检验理解，不只是问听清没有。",
        ],
        [
          [
            "请检查两页和表格是否完整。",
            "qǐng jiǎn chá liǎng yè hé biǎo gé shì fǒu wán zhěng",
            "hãy kiểm hai trang và bảng có đầy đủ không",
            "Please check both pages and the table are complete",
          ],
          [
            "请用自己的话说一遍步骤。",
            "qǐng yòng zì jǐ de huà shuō yī biàn bù zhòu",
            "hãy nói lại các bước bằng lời mình",
            "Please retell the steps in your own words",
          ],
        ],
      ),
    ],
    vocabulary: [
      [
        "原稿",
        "yuán gǎo",
        "bản gốc chỉnh sửa",
        "editable original",
        "最初可继续修改的文档",
      ],
      ["导出", "dǎo chū", "xuất tệp", "export", "按指定格式另生成文件"],
      ["格式", "gé shì", "định dạng", "format", "文件内容存储和组织的形式"],
      ["页面", "yè miàn", "trang", "page", "文档中一页的内容"],
      ["范围", "fàn wéi", "phạm vi", "range", "选择所包括的界限"],
      ["文件名", "wén jiàn míng", "tên tệp", "filename", "识别文件的名称"],
      ["覆盖", "fù gài", "ghi đè", "overwrite", "用新内容替换原内容"],
      ["菜单", "cài dān", "menu thao tác", "menu", "软件中列出的操作选项"],
      ["预览", "yù lǎn", "xem trước", "preview", "正式使用前查看结果"],
      ["表格", "biǎo gé", "bảng", "table", "按行列组织信息的形式"],
      ["截掉", "jié diào", "bị cắt mất", "cut off", "使一部分没有显示"],
      ["版式", "bǎn shì", "bố cục trang", "layout", "页面内容的排列方式"],
      ["复述", "fù shù", "nói lại", "retell", "按理解重新表达内容"],
      ["附件", "fù jiàn", "tệp đính kèm", "attachment", "随消息一起发送的文件"],
    ],
    questions: [
      c(
        "要求怎样处理原稿？",
        [
          "保留以便以后修改",
          "导出前永久删除",
          "只把名字改成PDF",
          "用截掉的表格覆盖",
        ],
        0,
        "保留原稿是明确条件。",
      ),
      c(
        "初学者误解了哪个动作？",
        [
          "把导出当作改文件名",
          "认为要核对两页",
          "知道原稿应保留",
          "选择全部页面",
        ],
        0,
        "改名不改变文件内容格式。",
      ),
      {
        ...c(
          "听课文，预览发现了什么？",
          [
            "第二页表格右边被截掉",
            "只有文件名太长",
            "所有页完全没问题",
            "原稿已经不能保存",
          ],
          0,
          "能打开不代表表格完整。",
        ),
        skill: "listening",
      },
      c(
        "发现问题后安怎样做？",
        [
          "回原稿调版式再导出检查",
          "直接把有缺失文件发出",
          "只改文件名不重做",
          "删除第二页代替修复",
        ],
        0,
        "修正原稿后重新输出并核对。",
      ),
      c(
        "请同学复述是为了什么？",
        [
          "确认理解三个不同动作",
          "证明软件永远不会出错",
          "代替检查输出",
          "让他背每个按钮拼写",
        ],
        0,
        "用自己的话复述检验理解，不替代结果检查。",
      ),
      c(
        "换软件时应该怎样？",
        [
          "对照该软件说明",
          "只猜相似图标",
          "认为所有按钮完全同名",
          "任何文件都只改名",
        ],
        0,
        "本课按钮属于示例，其他软件须核对。",
      ),
      t(
        "补全按指定格式另生成文件的操作：导___。只写汉字。",
        "出",
        "该操作与仅改文件名不同。",
      ),
    ],
    sound: [
      "改文件名不等于导出，原稿仍要保留。",
      "gǎi wén jiàn míng bù děng yú dǎo chū yuán gǎo réng yào bǎo liú",
      [
        "Ngắt hai ý, nhấn 不等于 và 保留. 导出 dǎochū dùng ch bật hơi trong 出, khác zhū.",
        "Separate the two points and stress 不等于 and 保留. 出 in 导出 dǎochū has aspirated ch, unlike zhū.",
        "两个要点分组，突出不等于、保留；导出dǎochū的出用送气ch，区别于zhū。",
      ],
    ],
    extraSound: [
      "先检查两页是否完整，再作为附件发送。",
      "xiān jiǎn chá liǎng yè shì fǒu wán zhěng zài zuò wéi fù jiàn fā sòng",
      [
        "先 và 再 giữ đúng trình tự. 作为 ở đây đọc zuòwéi; ghép 附件 fùjiàn thành từ, không bỏ âm cuối.",
        "Use 先 and 再 to preserve the order. 作为 is zuòwéi here; keep 附件 fùjiàn together and pronounce both syllables.",
        "先、再读清顺序；作为在这里读zuòwéi，附件fùjiàn两音节完整，按意群停顿。",
      ],
    ],
    write: [
      "sentence",
      ["改文件名不等于改变格式。", "检查完整以后再发送附件。"],
    ],
    extraWriting: [
      [
        "Giải thích cho bạn mới xuất PDF và kiểm bảng mà không làm mất gốc.",
        "Explain PDF export and table checking to a beginner while preserving the original.",
        "向新同学解释导出及表格检查，同时保留原稿。",
      ],
      "请先保存原稿，再按本课软件菜单选择导出，格式选PDF，范围选全部页面。这会另外生成文件，不是只把名字改成PDF，也不应该覆盖原稿。打开新文件后要检查两页和表格是否完整。如果右边截掉，回原稿调整版式再导出。确认后发送附件，原稿保留方便修改；换软件时还要对照相应说明。",
    ],
    speak: [
      [
        "Dùng lời dễ hiểu kể ba thao tác và cách xử lý bảng bị cắt.",
        "Explain the three actions plainly and how to handle the cropped table.",
        "用简单话说明三个动作及表格被截掉的处理。",
      ],
      "保存、导出和核对不是同一个动作。先保留可修改的原稿，再让软件生成全部两页的PDF。改名字不会改变格式。新文件能打开也要看表格有没有截掉，有问题回原稿调版式再导出。检查完整后才发附件，再请同学复述确认理解。本课按钮名称不能保证所有软件都一样。",
    ],
    review: [
      "Giải thích 导出 không dùng lại chính từ đó, rồi kể tiêu chí kiểm xong.",
      "Explain 导出 without repeating the term, then name the output checks.",
      "不用导出这个词解释其意思，再说完成前的核对标准。",
    ],
  },
  {
    title: [
      "Chọn gợi ý học trực tuyến theo nhu cầu rõ",
      "Testing a learning recommendation against needs",
      "按明确需要评估网课推荐",
    ],
    text: "安想练习求职时的英语口语，请朋友帮她比较两种虚构网课。她先列出需要：平日晚上八点半以后才有空，每次最多二十分钟，主要想练回答问题，不希望只看视频；手机空间有限，也希望不必下载很大的文件。甲课程每周二晚上七点有九十分钟直播，能现场提问，课后有完整录像。乙课程把练习分成十五到二十分钟的小任务，可以在线播放，也能提交录音，说明写导师通常在两天内给文字意见。朋友因为甲的直播人数多，马上说甲一定更适合。安指出，人数不能替代时间和练习方式的比较：她赶不上七点直播，录像虽然能补看，却没有当时提问的机会。乙的时间更合适，但两天内反馈不等于遇到困难马上有人回答，文字意见是否具体也还没看过。她决定先看一份真实反馈样例，并试做一次录音任务，确认手机上能顺利操作，再考虑是否连续使用。她在比较表里把符合、部分符合和未确认分开，没有因为一项方便就把整门课程说成完美，也没有从课程名称推断自己已经达到面试要求。",
    vi: "An muốn luyện nói tiếng Anh khi xin việc, nhờ bạn so hai khóa mạng hư cấu. Bạn ghi rõ chỉ rảnh sau 8:30 tối ngày thường, mỗi lần tối đa hai mươi phút, muốn trả lời câu hỏi chứ không chỉ xem video, điện thoại ít chỗ nên tránh tệp lớn. Khóa A trực tiếp thứ ba bảy giờ, chín mươi phút, hỏi tại chỗ, có bản ghi. Khóa B chia việc mười lăm đến hai mươi phút, phát trực tuyến, cho gửi ghi âm; mô tả nói thường trong hai ngày có góp ý chữ của người hướng dẫn. Bạn chọn A ngay vì đông người. An chỉ ra số người không thay so giờ và cách luyện: không kịp bảy giờ, xem ghi lại không còn cơ hội hỏi lúc đó. B hợp giờ hơn nhưng hai ngày không phải trợ giúp tức thì, chưa biết góp ý cụ thể. An định xem mẫu phản hồi thật và thử một nhiệm vụ ghi âm trên điện thoại rồi mới cân nhắc dùng tiếp. Bảng so tách phù hợp, phần nào và chưa xác nhận; tiện một mặt không làm cả khóa hoàn hảo, tên khóa cũng không chứng minh đủ kỹ năng phỏng vấn.",
    en: "An wants English speaking practice for job applications and asks a friend to compare two fictional online courses. An first specifies the needs: availability after 8:30 on weekday evenings, at most twenty minutes per session, practice answering questions rather than only watching videos, and limited phone storage without large downloads. Course A has a ninety-minute live session on Tuesdays at seven, with questions during the session and a full recording afterwards. Course B offers fifteen-to-twenty-minute tasks streamed online and accepts recordings, with a description saying mentors usually provide written comments within two days. The friend immediately favours A because its live audience is large. An notes that popularity cannot replace a fit check. A's timing is inaccessible, and replaying it does not preserve live questions. B fits the schedule better, but feedback within two days is not immediate help, and the usefulness of the comments remains untested. An will inspect a real feedback example and try one recording task on the phone before considering continued use. The comparison distinguishes matching, partial and unconfirmed needs. One convenience does not make a perfect course, nor does a course title establish interview readiness.",
    objectives: [
      [
        "So đề xuất với giờ, thời lượng, nhiệm vụ và thiết bị đã nêu.",
        "Compare a recommendation with stated timing, task and device needs.",
        "按时间、时长、任务和设备需要比较推荐。",
      ],
      [
        "Đánh dấu phù hợp một phần và chưa rõ, rồi chọn cách thử.",
        "Mark partial fit and unknowns, then choose a useful trial.",
        "标明部分符合和未知项，再选择核查办法。",
      ],
    ],
    points: [
      p(
        [
          "Tiêu chí trước số đông",
          "Criteria before popularity",
          "先看需要再看人数",
        ],
        [
          "八点半以后、最多二十分钟 là điều kiện thực. 录像 có ích nhưng không thay câu hỏi trực tiếp; đừng kết luận đông người là phù hợp cho mọi người.",
          "After 8:30 and at most twenty minutes are real constraints. A recording can help without recreating live questions; popularity does not establish individual suitability.",
          "八点半以后、最多二十分钟是实际条件。录像有用却不能恢复现场提问，人数多不证明适合每个人。",
        ],
        [
          [
            "人数多不等于符合我的时间。",
            "rén shù duō bù děng yú fú hé wǒ de shí jiān",
            "đông người không đồng nghĩa hợp giờ của tôi",
            "A large audience does not mean it fits my schedule",
          ],
          [
            "我主要需要开口回答问题。",
            "wǒ zhǔ yào xū yào kāi kǒu huí dá wèn tí",
            "tôi chủ yếu cần mở lời trả lời câu hỏi",
            "My main need is to answer questions aloud",
          ],
        ],
      ),
      p(
        [
          "Phù hợp một phần vẫn cần thử",
          "Partial fit still needs checking",
          "部分符合还需验证",
        ],
        [
          "通常两天内 không bảo đảm tức thì cho mọi câu hỏi. 先看样例、再试任务 kiểm chất lượng và thao tác; không vì nhãn 导师 mà tự xác nhận chất lượng.",
          "Usually within two days does not guarantee immediate answers. A sample and trial check usefulness and operation; the mentor label alone does not verify quality.",
          "通常两天内不是每次即时回答。看样例、试任务能检查质量和操作，不能只因导师标签就认定有效。",
        ],
        [
          [
            "反馈在两天内，不代表马上回答。",
            "fǎn kuì zài liǎng tiān nèi bù dài biǎo mǎ shàng huí dá",
            "phản hồi trong hai ngày không nghĩa trả lời ngay",
            "Feedback within two days does not mean an immediate answer",
          ],
          [
            "先看样例，再试录音任务。",
            "xiān kàn yàng lì zài shì lù yīn rèn wù",
            "xem ví dụ trước rồi thử việc ghi âm",
            "Inspect an example before trying a recording task",
          ],
        ],
      ),
    ],
    vocabulary: [
      ["求职", "qiú zhí", "tìm việc", "seek employment", "寻找工作机会"],
      ["最多", "zuì duō", "nhiều nhất", "at most", "不超过某个数量"],
      ["直播", "zhí bō", "phát trực tiếp", "live stream", "与实际过程同时播放"],
      [
        "录像",
        "lù xiàng",
        "video ghi lại",
        "recorded video",
        "保存下来的影像声音",
      ],
      ["在线", "zài xiàn", "trực tuyến", "online", "通过网络进行"],
      ["导师", "dǎo shī", "người hướng dẫn", "mentor", "提供学习指导的人"],
      ["通常", "tōng cháng", "thông thường", "usually", "一般情况下"],
      ["替代", "tì dài", "thay thế", "substitute for", "代替另一项"],
      ["符合", "fú hé", "phù hợp", "meet a criterion", "与条件相一致"],
      ["即时", "jí shí", "tức thì", "immediate", "几乎当时就发生"],
      [
        "样例",
        "yàng lì",
        "ví dụ mẫu",
        "sample example",
        "用于展示实际做法的例子",
      ],
      ["顺利", "shùn lì", "suôn sẻ", "smoothly", "没有明显阻碍地"],
      ["连续", "lián xù", "liên tục", "continuously", "接连而不中断"],
      ["完美", "wán měi", "hoàn hảo", "perfect", "各方面都没有缺点"],
    ],
    questions: [
      c(
        "安平日何时能学习？",
        ["晚上八点半以后", "每周二七点一定空", "任何时候都行", "只能早上六点"],
        0,
        "先列出的限制是八点半后。",
      ),
      c(
        "甲的直播多长？",
        ["九十分钟", "十五分钟", "二十分钟", "两天不停"],
        0,
        "时间和时长都与安的条件有冲突。",
      ),
      {
        ...c(
          "听课文，乙说明的反馈通常多久给？",
          ["两天内", "每次马上", "一年后", "从不提供意见"],
          0,
          "通常两天内不能换成即时保证。",
        ),
        skill: "listening",
      },
      c(
        "甲的录像不能替代哪项？",
        [
          "直播当时的提问机会",
          "重复观看内容",
          "之后了解视频内容",
          "保存课堂过程",
        ],
        0,
        "重播无法恢复过去的实时提问。",
      ),
      c(
        "乙的哪件事仍未确认？",
        [
          "文字意见是否具体有用",
          "任务可在线进行的说明",
          "任务标为十五至二十分钟",
          "允许提交录音的说明",
        ],
        0,
        "介绍只说会反馈，质量仍需看样例。",
      ),
      c(
        "最符合安需要的下一步是什么？",
        [
          "看反馈样例并在手机试做任务",
          "仅看人数就永久决定",
          "下载全部大文件不测试",
          "凭课程名称认定面试已达标",
        ],
        0,
        "试用检查实际用途和设备操作，不作能力捷径推断。",
      ),
      t(
        "补全表示与条件一致的词：符___。只写汉字。",
        "合",
        "推荐应按时间和任务等具体条件来判断。",
      ),
    ],
    sound: [
      "时间比较合适，但反馈质量还需要核查。",
      "shí jiān bǐ jiào hé shì dàn fǎn kuì zhì liàng hái xū yào hé chá",
      [
        "Ngắt tại 但, nhấn 还需要. 核查 héchá có h và ch khác vị trí, nói đủ hai âm tiết để rõ điều còn mở.",
        "Pause at 但 and emphasize 还需要. Keep both syllables and distinct h/ch initials in 核查 héchá to make the open question clear.",
        "但处停顿，突出还需要；核查héchá两音节完整，分清h与ch，保留尚待核实的意思。",
      ],
    ],
    extraSound: [
      "两天内给意见，不等于随时马上回答。",
      "liǎng tiān nèi gěi yì jiàn bù děng yú suí shí mǎ shàng huí dá",
      [
        "Đối chiếu 两天内 và 马上. 随时 suíshí có s rồi sh; tách rõ để không biến giới hạn thành lời hứa tức thì.",
        "Contrast 两天内 with 马上. Distinguish s and sh in 随时 suíshí, preserving the stated limit instead of an instant-response promise.",
        "对比两天内与马上；随时suíshí区分s、sh，不把有时限的反馈读成随时即时承诺。",
      ],
    ],
    write: ["sentence", ["人数多不等于适合我。", "先看反馈样例，再试任务。"]],
    extraWriting: [
      [
        "Viết khuyến nghị có điều kiện dựa vào bốn nhu cầu của An.",
        "Write a conditional recommendation based on An's four needs.",
        "根据安的四项需要写有条件的推荐。",
      ],
      "安晚上八点半后才空，每次最多二十分钟，想开口练且手机空间有限。甲七点九十分钟直播不合时间，录像不能恢复现场提问。乙的小任务和在线播放较合适，但两天内反馈不是即时帮助，质量尚未确认。因此建议先看反馈样例，再在手机提交一次录音检查操作和意见是否有用，不只按人数或课程名称决定。",
    ],
    speak: [
      [
        "So hai khóa theo nhu cầu, nêu điểm chưa rõ và cách thử.",
        "Compare both courses against needs, naming the unknown and a practical trial.",
        "按需要比较两课，说出未知项及试用办法。",
      ],
      "我会先看安的时间和目标。甲七点开始九十分钟，安八点半后才有空，而且每次最多二十分钟；录像也不能提供当时提问。乙更合时间并可交录音，但反馈通常两天内，不保证马上解决困难。先看具体样例并在手机试一次，才能确认质量和操作，不能按人多就认定适合。",
    ],
    review: [
      "Nhớ một điều phù hợp, một điều không phù hợp và một điều chưa biết.",
      "Recall one match, one mismatch and one remaining unknown.",
      "回想一项符合、一项不符合和一项尚未确认。",
    ],
  },
  {
    title: [
      "Sửa khẳng định quá rộng với 未必 và 不见得",
      "Repairing a broad claim with 未必 and 不见得",
      "用未必和不见得修正过宽判断",
    ],
    primarySkill: "listening",
    text: "班里用两个虚构课程例子讨论在线学习。小陈说，录音任务都没有交流，只能自己对着手机说话。安请他先看任务要求。课程甲让学生录完一段介绍后，听两位同伴的录音，各提一个与内容有关的问题，再根据收到的问题补充回答。课程乙则只要求上传一段录音，没有同伴提问或导师回应。安说，不能现场见面，不见得就没有交流；是否能交流，要看具体任务和回应方式。小陈承认甲有来回回应，却又改口说，只要能互相发录音，口语一定提高得快。小林提醒，有回应也未必就提高得快，还要看问题是否相关、反馈是否清楚、学生有没有据此再练，不能把原来绝对否定的一句话直接反转成绝对肯定。大家把结论改为，异步录音可以设计交流环节，但不同任务的支持程度可能不同，学习效果还需观察。小陈最后列出三个检查点：有没有收到针对内容的问题，有没有机会追问，修改回答后有没有得到反馈。他不再仅凭录音或在线这两个标签判断整门课程，也没有从一个反例推出所有课程都有效。",
    vi: "Lớp bàn học mạng bằng hai khóa hư cấu. Trần nói mọi nhiệm vụ ghi âm không giao tiếp, chỉ nói vào máy. An nhờ đọc yêu cầu: khóa A cho ghi giới thiệu rồi nghe hai bạn, hỏi từng người một câu liên quan và bổ sung trả lời câu nhận; B chỉ tải ghi âm, không có bạn hỏi hay người hướng dẫn đáp. An nói không gặp tại chỗ chưa chắc thiếu giao tiếp, phải xem nhiệm vụ/cách đáp. Trần thừa nhận A có qua lại, rồi đảo thành cứ gửi âm nhau là nói chắc tiến nhanh. Lâm nhắc có đáp chưa chắc nhanh, còn cần câu liên quan, phản hồi rõ, người học luyện lại; không đảo phủ định tuyệt đối sang khẳng định tuyệt đối. Nhóm kết luận âm thanh không đồng thời có thể thiết kế giao tiếp, mức hỗ trợ khác nhau, hiệu quả cần quan sát. Trần ghi ba điểm: có câu hỏi đúng nội dung, được hỏi tiếp không, sửa câu trả lời có phản hồi không. Bạn không xét cả khóa chỉ bằng nhãn ghi âm/trực tuyến, cũng không dùng một phản ví dụ để khẳng định mọi khóa hiệu quả.",
    en: "The class discusses online learning through two fictional courses. Chen claims all recording tasks lack communication and amount to talking alone into a phone. An asks for the instructions to be read. In Course A, students record an introduction, hear two peers, ask each a content-related question and supplement their answers in response to received questions. Course B only requires an upload, with no peer questions or mentor response. An says that not meeting live does not necessarily mean no communication; the task and response design matter. Chen accepts that A has exchanges but swings to claiming that exchanging recordings guarantees rapid speaking improvement. Lin notes that responses do not necessarily establish rapid progress: questions must be relevant, feedback clear and learners must practise again. An absolute negative should not simply become an absolute positive. They conclude that asynchronous recordings can include communication, but support varies and learning outcomes need observation. Chen records three checks: receiving content-specific questions, opportunities to follow up and feedback after revising an answer. A recording or online label cannot judge an entire course, and one counterexample does not establish universal effectiveness.",
    objectives: [
      [
        "Dùng 不见得、未必 để phủ định tính tất yếu, giữ nghĩa không chắc.",
        "Use 不见得 and 未必 to deny necessity without claiming the opposite.",
        "用不见得、未必否定必然性，而不肯定相反结果。",
      ],
      [
        "Giữ phạm vi của một phản ví dụ và chỉ ra điều cần kiểm thêm.",
        "Keep a counterexample within scope and name what still needs checking.",
        "限定反例适用范围，并指出仍需核查的内容。",
      ],
    ],
    points: [
      p(
        [
          "Không chắc không phải chắc ngược",
          "Not necessarily is not certainly the opposite",
          "未必不是反面必然",
        ],
        [
          "不见得没有交流 mở khả năng có giao tiếp, chưa nói mọi khóa có. 未必提高得快 phủ định bảo đảm nhanh, không kết luận chắc chắn vô ích.",
          "不见得没有交流 leaves communication possible without claiming it in all courses. 未必提高得快 denies guaranteed speed, not all usefulness.",
          "不见得没有交流保留可能，不是说所有课都有。未必提高得快否定快速提升的保证，不是肯定一定无用。",
        ],
        [
          [
            "不见面，不见得没有交流。",
            "bù jiàn miàn bù jiàn de méi yǒu jiāo liú",
            "không gặp mặt chưa chắc không trao đổi",
            "Not meeting does not necessarily mean no exchange",
          ],
          [
            "有回应也未必提高得快。",
            "yǒu huí yìng yě wèi bì tí gāo de kuài",
            "có đáp cũng chưa chắc tiến nhanh",
            "Responses do not necessarily mean rapid progress",
          ],
        ],
      ),
      p(
        ["Phản ví dụ giới hạn", "A bounded counterexample", "反例的范围"],
        [
          "Khóa A đủ để bác 'mọi nhiệm vụ đều không trao đổi'; không đủ chứng minh mọi khóa tốt. Tách tương tác, chất lượng và kết quả như ba câu hỏi.",
          "Course A challenges 'no recording task communicates', but cannot establish quality for every course. Interaction, quality and outcomes remain three distinct questions.",
          "甲能反驳所有录音任务都没交流，却不能证明所有课都好。互动、质量、结果是三个不同问题。",
        ],
        [
          [
            "一个反例不能证明所有课程都有效。",
            "yī gè fǎn lì bù néng zhèng míng suǒ yǒu kè chéng dōu yǒu xiào",
            "một phản ví dụ không chứng minh mọi khóa hiệu quả",
            "One counterexample cannot prove all courses effective",
          ],
          [
            "还要看反馈后有没有再练。",
            "hái yào kàn fǎn kuì hòu yǒu méi yǒu zài liàn",
            "còn phải xem sau phản hồi có luyện lại không",
            "We must also check whether feedback leads to practice",
          ],
        ],
      ),
    ],
    vocabulary: [
      ["交流", "jiāo liú", "trao đổi", "exchange", "信息在不同人之间来回传递"],
      ["同伴", "tóng bàn", "bạn cùng học", "peer", "一起学习或活动的人"],
      ["相关", "xiāng guān", "liên quan", "relevant", "与当前内容有联系"],
      ["补充", "bǔ chōng", "bổ sung", "supplement", "增加缺少的信息"],
      ["回应", "huí yìng", "đáp lại", "respond", "对问题或内容作出反应"],
      ["不见得", "bù jiàn de", "chưa chắc", "not necessarily", "不一定如此"],
      [
        "未必",
        "wèi bì",
        "không nhất thiết",
        "not necessarily",
        "不能保证一定发生",
      ],
      ["绝对", "jué duì", "tuyệt đối", "absolute", "不留条件或例外"],
      ["反转", "fǎn zhuǎn", "đảo ngược", "reverse", "转成相反方向"],
      ["异步", "yì bù", "không đồng thời", "asynchronous", "不要求同时进行"],
      ["程度", "chéng dù", "mức độ", "degree", "达到的深浅多少"],
      [
        "追问",
        "zhuī wèn",
        "hỏi tiếp",
        "follow-up question",
        "根据已有回答继续询问",
      ],
      ["标签", "biāo qiān", "nhãn", "label", "概括分类用的名称"],
      [
        "反例",
        "fǎn lì",
        "phản ví dụ",
        "counterexample",
        "不符合普遍断言的例子",
      ],
    ],
    questions: [
      c(
        "课程甲包含哪种交流？",
        [
          "同伴提问后补充回答",
          "只上传从不回应",
          "老师永久不看",
          "学生不能听任何录音",
        ],
        0,
        "甲有针对内容的来回任务。",
      ),
      c(
        "课程乙的描述有什么限制？",
        [
          "只上传，没有提问或回应",
          "保证每次即时反馈",
          "所有人都快速提高",
          "要求同伴追问三遍",
        ],
        0,
        "不能把甲任务自动套到乙。",
      ),
      {
        ...c(
          "听课文，不见得没有交流是什么意思？",
          [
            "不见面仍可能有交流",
            "每门课一定都有交流",
            "所有录音课绝对无用",
            "只要在线就一定有效",
          ],
          0,
          "不见得否定必然，不肯定所有情况。",
        ),
        skill: "listening",
      },
      c(
        "小陈改口后又有什么问题？",
        [
          "把有回应直接说成快速提高保证",
          "开始检查任务要求",
          "区分课程甲乙",
          "承认原说法有例外",
        ],
        0,
        "从绝对否定跳到绝对肯定仍过宽。",
      ),
      c(
        "哪个检查点与学习过程有关？",
        [
          "修改回答后有没有反馈",
          "图标颜色是否流行",
          "标签字数是否相等",
          "课程名字是否最长",
        ],
        0,
        "反馈和再练关系更直接，仍需观察实际结果。",
      ),
      c(
        "一个反例能支持什么？",
        [
          "原来所有都没有的说法不成立",
          "所有课程效果都已证明",
          "无需再观察学习",
          "所有反面说法都必然真",
        ],
        0,
        "反例推翻过宽普遍断言，不证明相反普遍断言。",
      ),
      t(
        "补全能推翻过宽普遍断言的特定情况的术语：反___。只写汉字。",
        "例",
        "它的作用不能被扩大为所有相反情况都成立。",
      ),
    ],
    sound: [
      "不见面，不见得没有交流。",
      "bù jiàn miàn bù jiàn de méi yǒu jiāo liú",
      [
        "Hai cụm 不见面 và 不见得 khác nghĩa dù gần âm. Khi nối trước thanh bốn, 不 thường thành bú; chú giải giữ thanh gốc bù.",
        "Distinguish 不见面 from 不见得 despite similar sounds. Before a fourth tone, connected 不 normally becomes bú; annotations retain citation bù.",
        "分清不见面与不见得的意义；不在四声前连读常变bú，注音保留bù，得在本词读轻声。",
      ],
    ],
    extraSound: [
      "有回应也未必提高得快，还要观察效果。",
      "yǒu huí yìng yě wèi bì tí gāo de kuài hái yào guān chá xiào guǒ",
      [
        "Nhấn 未必, rồi tách 还要 quan sát. 得 ở đây nhẹ de, không đọc dé; giữ giới hạn thay vì đọc như bảo đảm.",
        "Stress 未必, then separate the further check. 得 is neutral de here rather than dé; preserve the limit rather than a guarantee.",
        "突出未必，再分组说还要观察；得在这里读轻声de，不读dé，别把限制读成效果保证。",
      ],
    ],
    write: ["sentence", ["不见面，不见得没有交流。", "有回应也未必提高得快。"]],
    extraWriting: [
      [
        "Sửa hai khẳng định tuyệt đối và nêu ba điểm cần kiểm.",
        "Repair both absolute claims and give three process checks.",
        "修正两个绝对说法，并列出三个核查点。",
      ],
      "不能说录音任务都没有交流。甲让同伴提问并补充回答，说明异步任务也可以有来回回应，但乙只上传，没有这种安排。另一方面，有回应未必提高得快。还要检查问题是否针对内容、是否能追问、修改后是否得到具体反馈，并观察学生有没有再练。一个反例能修正原来过宽的话，不能证明所有课程都有效。",
    ],
    speak: [
      [
        "Giải thích 不见得、未必 và sửa kết luận dựa vào hai khóa.",
        "Explain 不见得 and 未必 while correcting the conclusion using both courses.",
        "结合两课解释不见得、未必并修正结论。",
      ],
      "课程甲有同伴提问和补充回答，所以不见面不见得没有交流；课程乙只有上传，不能说两者一样。但有回应也未必提高得快，还要看相关性、追问机会和修改后的反馈。我们应检查实际任务并观察效果，不能从一个反例跳到所有在线课都有效的结论。",
    ],
    review: [
      "Đọc lại hai câu phủ định tính tất yếu, giải thích vì sao không phải khẳng định ngược.",
      "Explain why the two not-necessarily statements are not opposite guarantees.",
      "复述两个未必判断，说明为何不等于保证反面成立。",
    ],
  },
  {
    title: [
      "Thương lượng thay việc mà giữ trách nhiệm và hạn",
      "Changing a task while preserving responsibility",
      "协商调整分工并保留责任和期限",
    ],
    text: "社团准备一张双语活动海报，周三下午五点前必须把最终文件交给印刷店。原来安负责排版，小林负责核对文字，王明提供图片。周一安临时接到出差安排，周二晚上不能继续排版，就在群里请求调整。她起初只说，谁有空帮一下。小林提醒，这样不知道要接哪一项、做到什么程度，也不能保证有人真的接手。安重新说明，自己已完成标题和第一页草图，需要别人接着排两页内容；文字核对仍由小林负责，图片仍由王明周二六点前提供。小陈表示可以接排版，但要求周二八点前收到可用图片和最新文字，周三中午发预览。安接受这个安排，负责把现有文件整理好，并在周二八点前检查材料是否齐全。她还答应周三一点前一起看预览，不把调整任务理解为自己不再参与。大家最后逐项回复确认，保留周三五点交印刷店的总期限。小陈指出，如果图片缺失要马上在群里说明，不能到期限才说没法完成。安把最终分工写清后，大家才认为交接成立；仅发一句求助或把文件转到群里，并不等于别人已同意承担全部工作。",
    vi: "Câu lạc bộ làm áp phích song ngữ, phải giao tệp cuối cho tiệm in trước năm giờ thứ tư. An dàn trang, Lâm so chữ, Minh cung ảnh. Thứ hai An đột xuất công tác, tối thứ ba không dàn tiếp được nên nhờ đổi. Ban đầu chỉ hỏi ai rảnh giúp. Lâm nhắc chưa rõ việc, mức hoàn thành hay ai thật nhận. An nói lại đã có tiêu đề và phác trang đầu, cần dàn tiếp hai trang; Lâm vẫn so chữ, Minh vẫn gửi ảnh trước sáu tối thứ ba. Trần nhận dàn nếu trước tám nhận ảnh dùng được và chữ mới, hẹn xem trước trưa thứ tư. An nhận trách nhiệm gom tệp và kiểm đủ trước tám, hứa cùng xem trước một giờ chiều thứ tư, không coi đổi việc là rút hết. Mọi người xác nhận từng mục, giữ hạn năm giờ thứ tư. Nếu thiếu ảnh phải báo nhóm ngay, không đợi hạn mới nói. Chỉ khi phân việc được đồng ý mới xong bàn giao, một lời nhờ hay chuyển tệp không đủ đẩy mọi việc cho người khác.",
    en: "A club is producing a bilingual event poster and must deliver the final file to the printer before five on Wednesday. An handles layout, Lin checks wording and Wang Ming supplies images. Unexpected travel means An cannot continue Tuesday evening, so a change is requested on Monday. The first vague request asks anyone available to help. Lin notes that the task, completion standard and acceptance are unclear. An specifies that the title and first-page sketch exist, with two pages still needing layout. Lin retains text checking, and Wang Ming still owes images before six on Tuesday. Chen accepts layout provided usable images and current wording arrive before eight Tuesday, promising a preview by Wednesday noon. An will organize the files, verify completeness before eight and jointly review the preview before one on Wednesday, rather than withdraw entirely. Everyone confirms each assignment, preserving Wednesday's five o'clock printing deadline. Missing images must be reported immediately instead of discovered at the deadline. Only the clarified, accepted division constitutes a handover. A vague request or forwarding files into the chat does not mean someone else has agreed to all the work.",
    objectives: [
      [
        "Nêu rõ việc chuyển, đầu vào và điều kiện người nhận đồng ý.",
        "Specify the transferred task, inputs and acceptance condition.",
        "明确转交任务、所需材料和接手条件。",
      ],
      [
        "Giữ trách nhiệm còn lại và hạn tổng sau khi đổi phân công.",
        "Preserve remaining responsibilities and the overall deadline after reassignment.",
        "调整后保留其余责任和总期限。",
      ],
    ],
    points: [
      p(
        ["Đề nghị phải cụ thể", "Make the request specific", "求助要具体"],
        [
          "接排版 chỉ chuyển dàn trang, không chuyển luôn so chữ, ảnh hay toàn bộ trách nhiệm. Cụm …前收到 nêu hạn nhận đầu vào người nhận cần.",
          "Accepting layout transfers layout only, not wording, image supply or all responsibilities. Stating what must arrive by when makes the receiving condition clear.",
          "接排版只接这一项，不含文字核对、供图或全部责任。说明何时前收到什么，明确接手所需条件。",
        ],
        [
          [
            "你能接着排版两页吗？",
            "nǐ néng jiē zhe pái bǎn liǎng yè ma",
            "bạn có thể dàn tiếp hai trang không?",
            "Can you take over layout for the two pages?",
          ],
          [
            "八点前需要收到可用图片。",
            "bā diǎn qián xū yào shōu dào kě yòng tú piàn",
            "cần nhận ảnh dùng được trước tám giờ",
            "Usable images must arrive before eight",
          ],
        ],
      ),
      p(
        [
          "Bàn giao có chấp nhận",
          "A handover requires acceptance",
          "交接需要确认接受",
        ],
        [
          "逐项回复确认 cho biết ai đã nhận việc gì. Tổng hạn không tự đổi; người nhờ vẫn gom tài liệu và xem thử, thiếu đầu vào phải báo sớm.",
          "Item-by-item replies establish who accepted which work. The total deadline stays, An still organizes and reviews, and missing inputs need early notice.",
          "逐项回复明确谁接了什么。总期限不自动改变，安仍整理和审看，缺材料须及时报告。",
        ],
        [
          [
            "调整分工，但总期限不变。",
            "tiáo zhěng fēn gōng dàn zǒng qī xiàn bù biàn",
            "đổi phân việc nhưng tổng hạn không đổi",
            "Responsibilities change, but the overall deadline does not",
          ],
          [
            "收到文件不等于接受全部工作。",
            "shōu dào wén jiàn bù děng yú jiē shòu quán bù gōng zuò",
            "nhận tệp không đồng nghĩa nhận toàn bộ việc",
            "Receiving files does not mean accepting all the work",
          ],
        ],
      ),
    ],
    vocabulary: [
      ["社团", "shè tuán", "câu lạc bộ", "club", "有共同活动的学生团体"],
      ["双语", "shuāng yǔ", "song ngữ", "bilingual", "使用两种语言"],
      ["海报", "hǎi bào", "áp phích", "poster", "公开展示活动信息的版面"],
      ["印刷", "yìn shuā", "in ấn", "printing", "把版面批量印在纸上"],
      ["排版", "pái bǎn", "dàn trang", "layout work", "安排文字图片的位置"],
      ["出差", "chū chāi", "đi công tác", "business trip", "因工作到外地去"],
      ["草图", "cǎo tú", "bản phác", "sketch", "初步画出的布局"],
      [
        "接手",
        "jiē shǒu",
        "tiếp nhận việc",
        "take over",
        "接受别人原来负责的事情",
      ],
      ["可用", "kě yòng", "dùng được", "usable", "能够满足当前用途"],
      ["预览", "yù lǎn", "bản xem trước", "preview", "正式交付前查看的版本"],
      ["齐全", "qí quán", "đủ mọi phần", "complete", "所需各项都具备"],
      ["逐项", "zhú xiàng", "từng mục", "item by item", "一项一项地"],
      ["交接", "jiāo jiē", "bàn giao", "handover", "把工作与材料交给接受方"],
      ["承担", "chéng dān", "đảm nhận", "undertake", "接受并负责某项工作"],
    ],
    questions: [
      c(
        "最终文件总期限是什么？",
        [
          "周三下午五点前",
          "周二八点是交印期限",
          "周三中午所有事都已结束",
          "安出差后期限自动取消",
        ],
        0,
        "五点交印刷店仍保留。",
      ),
      c(
        "小陈接的主要任务是什么？",
        [
          "排版两页",
          "所有人的全部工作",
          "单独核对全部文字并供图",
          "替老师办理学生卡",
        ],
        0,
        "接手排版不等于接所有责任。",
      ),
      {
        ...c(
          "听课文，小陈要求何时前收到可用材料？",
          ["周二八点前", "周三五点以后", "周一已经必须有最终版", "周五六点前"],
          0,
          "可用图片和最新文字需周二八点前。",
        ),
        skill: "listening",
      },
      c(
        "文字核对仍由谁负责？",
        ["小林", "安完全独自做", "印刷店自动承担", "没有人再负责"],
        0,
        "调整只转排版，文字仍小林。",
      ),
      c(
        "安还保留什么责任？",
        [
          "整理核查材料并参与预览",
          "出差后不再参与任何事",
          "取消所有人的回复",
          "把缺图隐瞒到最后",
        ],
        0,
        "安负责材料和共同审看，不是完全退出。",
      ),
      c(
        "如果图片缺失应该怎样？",
        [
          "及时在群里说明",
          "等总期限过了再说",
          "写成所有图片已齐",
          "直接认定别人同意全部延期",
        ],
        0,
        "尽早报告便于处理，不能靠未确认假设。",
      ),
      t(
        "补全双方同意后把工作转给他人的过程名称：交___。只写汉字。",
        "接",
        "仅发送文件而无人明确承担，不等于这个过程已完成。",
      ),
    ],
    sound: [
      "调整分工，但总期限不变。",
      "tiáo zhěng fēn gōng dàn zǒng qī xiàn bù biàn",
      [
        "调整 ở đây tiáozhěng, 调 đọc tiáo, không dùng diào. Nhấn 总 và 不变, phân việc với hạn chung.",
        "调整 is tiáozhěng here, using tiáo rather than diào. Emphasize 总 and 不变 to distinguish roles from the overall deadline.",
        "调整读tiáozhěng，调不用diào；突出总、不变，分清分工改变与总时限保留。",
      ],
    ],
    extraSound: [
      "收到文件不等于已经接受全部工作。",
      "shōu dào wén jiàn bù děng yú yǐ jīng jiē shòu quán bù gōng zuò",
      [
        "Ngắt trước 不等于, nhấn 接受 và 全部. 接受 jiēshòu khác 收到 shōudào về nghĩa lẫn nhịp.",
        "Pause before 不等于 and stress 接受 and 全部. Distinguish accepting work, 接受 jiēshòu, from receiving files, 收到 shōudào.",
        "不等于前停顿，突出接受、全部；接受jiēshòu与收到shōudào意义和节奏不同，要读清。",
      ],
    ],
    write: [
      "sentence",
      ["调整分工，但总期限不变。", "请逐项回复确认接手范围。"],
    ],
    extraWriting: [
      [
        "Viết tin nhắn phân công cuối có đầu vào, hạn và việc An còn giữ.",
        "Write the final assignment message with inputs, deadlines and An's retained duties.",
        "写最终分工消息，明确材料、期限和安保留的责任。",
      ],
      "小陈接两页排版，条件是周二八点前收到可用图片和最新文字，周三中午给预览。小林继续核对文字，王明周二六点前供图。安整理文件、八点前检查齐全，并在周三一点前参与审看。总期限仍是周三五点交印刷店，缺图片须及时报告。请各人逐项确认，文件已发送不代表有人接受了全部工作。",
    ],
    speak: [
      [
        "Tóm tắt ai nhận việc, điều kiện, trách nhiệm còn giữ và hạn chung.",
        "Summarize the accepted task, conditions, retained duties and overall deadline.",
        "概括接手内容、条件、保留责任和总期限。",
      ],
      "小陈同意接排版，但周二八点前要有可用图片和最新文字，周三中午出预览。小林仍核对文字，王明供图，安负责整理检查并参与预览。周三五点交印刷店的期限不变。缺材料要及时说，大家逐项确认后才算交接，不能把发文件当成别人已承担一切。",
    ],
    review: [
      "Nhớ một việc chuyển, hai việc giữ và điều kiện để bàn giao có hiệu lực.",
      "Recall a transferred task, retained duties and what makes the handover agreed.",
      "回想转交任务、保留职责及交接成立的确认条件。",
    ],
  },
  {
    title: [
      "Đánh giá đợt thử bằng chứng cứ và giới hạn",
      "Reviewing a small pilot with evidence and limits",
      "依据证据和限制评议小型试用",
    ],
    text: "下面是一个虚构读书小组的四次试用记录。十二名学生报名，十人至少来过一次，其中六人四次都参加，另外四人只来了一到三次，两名报名者从未来过。最后一次活动后，组织者向到过场的十人发出反馈表，八人回复，六人说讨论有帮助，两人觉得安排太赶。组织者还保留了六名全程参加者的前后小测，后一次答对的题更多，但前后不是同一套题，也没有说明难度是否相当。安准备写评议，最初用了所有学生都满意，而且活动已经证明能提高阅读能力这句话。小林建议先把人数和资料范围写清：满意看法来自回复者中的六人，不是全体报名者；小测变化也可能受题目难度和熟悉形式影响，不能单独证明活动造成了提高。安修改后说，试用显示有一部分学生愿意持续参加，部分回复者认为有帮助，同时有人反映节奏紧。下一轮可以延长讨论时间，并联系没来或没回复的人了解障碍；如果要评价学习效果，还要设计更可比的检查。她把建议与已证实事实分开，既没有因为数据有限就说试用完全没价值，也没有把有限的积极反馈写成对每个人有效的保证。",
    vi: "Ghi chép thử bốn buổi nhóm đọc hư cấu: mười hai đăng ký, mười từng tới, trong đó sáu đủ bốn buổi, bốn tới một đến ba, hai chưa tới. Cuối đợt phát phản hồi cho mười người từng dự, tám trả, sáu nói thảo luận có ích, hai thấy quá gấp. Có bài kiểm tra trước/sau của sáu người dự đủ, sau đúng nhiều hơn nhưng đề khác, chưa rõ khó tương đương. An định viết mọi sinh viên hài lòng, hoạt động đã chứng minh nâng đọc. Lâm nhắc ghi số và phạm vi: sáu ý kiến trong người trả lời, không toàn bộ đăng ký; điểm thay đổi có thể do độ khó/quen dạng, không tự chứng minh do hoạt động. An sửa: một phần sẵn tham gia đều, vài phản hồi thấy giúp, có người báo nhịp gấp. Đợt sau tăng giờ thảo luận, hỏi người vắng hay không trả để biết trở ngại; muốn xét hiệu quả học cần phép kiểm so sánh được hơn. Bạn tách đề xuất với sự kiện biết, không vì ít dữ liệu nói vô giá trị, cũng không biến tích cực hạn chế thành bảo đảm hiệu quả mọi người.",
    en: "A fictional reading group records a four-session pilot. Twelve students register; ten attend at least once, including six at all four sessions and four at one to three. Two never attend. Of ten feedback forms sent to attendees after the last meeting, eight return: six find discussion helpful, while two feel rushed. Before-and-after quizzes exist for the six full attenders. More answers are correct afterwards, but the tests differ and comparable difficulty is not established. An initially writes that all students were satisfied and the activity has proved improved reading ability. Lin recommends specifying counts and scope: the positive view comes from six respondents, not all registrants. Changed quiz performance may also reflect difficulty or familiarity, so it does not alone establish an effect caused by the activity. An revises the review to sustained participation by some, helpfulness reported by some respondents and concerns about pace. The next round could extend discussion and contact absent or non-responding students about barriers. Evaluating learning outcomes needs more comparable checks. The review separates suggestions from established observations, neither discarding the pilot because evidence is limited nor turning limited positive feedback into a guarantee for everyone.",
    objectives: [
      [
        "Viết đánh giá đúng mẫu số tham gia, phản hồi và bài kiểm tra.",
        "Review participation, feedback and quizzes using the correct populations.",
        "用正确群体范围评议参加、反馈和小测。",
      ],
      [
        "Tách thay đổi quan sát, nguyên nhân chưa chắc và cải tiến đề xuất.",
        "Separate observed change, uncertain cause and proposed improvement.",
        "区分观察变化、未证实原因和改进建议。",
      ],
    ],
    points: [
      p(
        ["Mẫu số nào?", "Which denominator?", "分母是哪群人"],
        [
          "报名12、到过10、回复8、认为有帮助6 là bốn nhóm lồng nhau, không được đổi 6/8 thành tất cả. Người không trả chưa biết ý kiến, không tự tính hài lòng hay không.",
          "Registered twelve, attended ten, replied eight and found help six are nested groups. Six of eight is not everyone. Non-respondents' views remain unknown.",
          "报名十二、到过十、回复八、说有帮助六是不同嵌套群体，六比八不是全部。未回复者意见未知，不能自动归为满意或不满。",
        ],
        [
          [
            "八人回复，其中六人说有帮助。",
            "bā rén huí fù qí zhōng liù rén shuō yǒu bāng zhù",
            "tám trả lời, trong đó sáu thấy có ích",
            "Eight replied, of whom six found it helpful",
          ],
          [
            "不能把回复者当成所有报名者。",
            "bù néng bǎ huí fù zhě dàng chéng suǒ yǒu bào míng zhě",
            "không được coi người trả là toàn bộ đăng ký",
            "Do not treat respondents as all registrants",
          ],
        ],
      ),
      p(
        [
          "Thay đổi chưa xác lập nguyên nhân",
          "Change does not establish causation",
          "变化不单独证明原因",
        ],
        [
          "Bài sau đúng nhiều hơn là ghi chép, nhưng hai bộ đề chưa rõ khó tương đương. Có thể đề xuất kiểm tốt hơn mà không xóa dữ liệu tích cực hay tuyên chứng minh hiệu quả.",
          "More later correct answers are recorded, but difficulty across different tests is unknown. Propose better checks without erasing positive observations or declaring proved efficacy.",
          "后测答对更多是记录，但两套难度是否相当未知。可建议改进检查，不必删积极观察，也不能宣布效果已证明。",
        ],
        [
          [
            "题目不同，难度是否相当还不清楚。",
            "tí mù bù tóng nán dù shì fǒu xiāng dāng hái bù qīng chu",
            "đề khác, chưa rõ độ khó tương đương không",
            "The tests differ, and comparable difficulty is unclear",
          ],
          [
            "下一轮可延长讨论，再检查效果。",
            "xià yī lún kě yán cháng tǎo lùn zài jiǎn chá xiào guǒ",
            "đợt sau có thể tăng thảo luận rồi kiểm hiệu quả",
            "The next round could extend discussion and assess outcomes",
          ],
        ],
      ),
    ],
    vocabulary: [
      ["试用", "shì yòng", "đợt thử", "pilot use", "先小规模实行以了解情况"],
      ["全程", "quán chéng", "suốt đợt", "throughout", "从开始到结束全部过程"],
      [
        "反馈表",
        "fǎn kuì biǎo",
        "phiếu phản hồi",
        "feedback form",
        "收集参与感受的表格",
      ],
      ["其中", "qí zhōng", "trong đó", "among them", "在已提群体内部"],
      [
        "小测",
        "xiǎo cè",
        "bài kiểm tra ngắn",
        "short quiz",
        "较简短的学习检查",
      ],
      ["相当", "xiāng dāng", "tương đương", "comparable", "程度相近"],
      ["评议", "píng yì", "nhận xét đánh giá", "review", "根据材料讨论优缺点"],
      ["满意", "mǎn yì", "hài lòng", "satisfied", "认为符合期待"],
      ["熟悉", "shú xī", "quen thuộc", "familiar", "了解而不陌生"],
      ["持续", "chí xù", "tiếp tục duy trì", "sustained", "在一段时间内继续"],
      ["节奏", "jié zòu", "nhịp độ", "pace", "活动进行的快慢安排"],
      ["障碍", "zhàng ài", "trở ngại", "barrier", "使参与或行动困难的因素"],
      ["可比", "kě bǐ", "so sánh được", "comparable", "条件足以进行比较"],
      ["积极", "jī jí", "tích cực", "positive", "支持或有利的一面"],
    ],
    questions: [
      c(
        "十二名报名者中，多少人至少来过一次？",
        ["十人", "十二人都来", "只有六人", "只有两人"],
        0,
        "十人到过，六人全程，两人从未来。",
      ),
      c(
        "反馈表收到多少份回复？",
        ["八份", "十二份", "十份全部", "六份就是全部回复"],
        0,
        "十份发出，八份回复，其中六积极。",
      ),
      {
        ...c(
          "听课文，两名回复者提出什么问题？",
          ["安排太赶", "课程从未开始", "没有任何学生到场", "全部文件丢失"],
          0,
          "负面意见是节奏紧，不应在总结消失。",
        ),
        skill: "listening",
      },
      c(
        "前后小测有什么比较限制？",
        [
          "题不同且难度相当未说明",
          "所有人都做同一题已经校准",
          "没有任何前测",
          "成绩都完全一样",
        ],
        0,
        "已有变化记录，但不能单独归因活动。",
      ),
      c(
        "六人说有帮助应怎样报告？",
        [
          "八名回复者中的六人",
          "全体十二名都满意",
          "所有未来学生都会满意",
          "两个未到者已明确反对",
        ],
        0,
        "须保留回复者范围，不替未答者发言。",
      ),
      c(
        "哪项是建议而非已证实结果？",
        [
          "下一轮延长讨论并补充可比检查",
          "十二人报名",
          "八人回复",
          "六人四次全参加",
        ],
        0,
        "未来改进应标建议，与现有记录分开。",
      ),
      t(
        "补全形容条件足以相互对照的词：可___。只写汉字。",
        "比",
        "两套题还需要更明确的条件才能据此评价变化。",
      ),
    ],
    sound: [
      "八人回复，其中六人认为讨论有帮助。",
      "bā rén huí fù qí zhōng liù rén rèn wéi tǎo lùn yǒu bāng zhù",
      [
        "Nhấn 八人 và 其中六人 để giữ mẫu số. 认为 rènwéi có 为 đọc wéi, nối theo cụm nghĩa.",
        "Stress 八人 and 其中六人 to preserve the population. 认为 is rènwéi, with 为 pronounced wéi; phrase by meaning.",
        "突出八人、其中六人，保留群体范围；认为rènwéi的为读wéi，按意思分组，不混成全员满意。",
      ],
    ],
    extraSound: [
      "观察到变化，不等于已经证明活动效果。",
      "guān chá dào biàn huà bù děng yú yǐ jīng zhèng míng huó dòng xiào guǒ",
      [
        "Ngắt trước 不等于, phân biệt 变化 và 效果. 观察 guānchá cần ch bật hơi, giữ rõ giới hạn suy luận.",
        "Pause before 不等于, separating change from the activity's effect. Keep aspirated ch in 观察 guānchá and preserve the inference limit.",
        "不等于前停顿，区分变化与活动效果；观察guānchá中ch送气，读清推断限制。",
      ],
    ],
    write: [
      "sentence",
      ["八人回复，其中六人说有帮助。", "前后题目是否可比还不清楚。"],
    ],
    extraWriting: [
      [
        "Đánh giá đợt thử bằng số liệu, hạn chế và cải tiến chưa được thử.",
        "Review the pilot using counts, limits and proposed improvements not yet tested.",
        "用人数、限制和未试过的改进建议评议试用。",
      ],
      "十二人报名，十人到过，六人全程参加。八份反馈中六人说有帮助，两人觉得太赶，不能把这写成所有人满意。六名全程参加者后测答对更多，但题不同且难度相当未说明，还不能单独证明活动提高能力。下一轮建议延长讨论并了解缺席和未回复者的障碍，同时设计可比检查。既保留积极观察，也说明资料范围。",
    ],
    speak: [
      [
        "Báo kết quả theo đúng nhóm và nêu điều chưa thể chứng minh.",
        "Report findings within each population and explain what remains unproved.",
        "按各群体报告结果，并说明尚不能证明的事。",
      ],
      "试用有十二人报名，十人至少参加一次，六人全程。八名回复者中六人觉得讨论有帮助，两人觉得太赶，不能代表所有报名者。后测答对更多，但两套题难度是否相当不清楚，不能单独证明活动效果。建议下一轮放慢节奏、了解未参加者并设计可比检查。",
    ],
    review: [
      "Nhớ bốn mẫu số và một đề xuất, không biến đề xuất thành kết quả.",
      "Recall the different populations and one proposal without treating it as an outcome.",
      "回想不同群体人数和一项建议，不把建议写成已取得结果。",
    ],
  },
];

export const chineseLevel4ExpansionLessons = drafts.map((draft, index) =>
  buildChineseCandidate(4, index + 11, draft),
);
