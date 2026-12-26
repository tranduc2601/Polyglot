import type { Course } from "../../../packages/contracts/index.js";
import type { ContentLesson, ContentQuestion } from "../content-types.js";

type Tri = [string, string, string];
type Unit = NonNullable<ContentLesson["unit"]>;
const l = ([vi, en, zh]: Tri) => ({ vi, en, zh });
const vocab = (rows: string): ContentLesson["vocabulary"] =>
  rows.split(";").map((row) => {
    const [term, pinyin, vi, en, zh] = row.split("|");
    return {
      term: term!,
      pinyin: pinyin!,
      meaning: { vi: vi!, en: en!, zh: zh! },
    };
  });
const point = (
  title: Tri,
  explanation: Tri,
  examples: [string, string, string, string, string][],
): Unit["teachingPoints"][number] => ({
  title: l(title),
  explanation: l(explanation),
  examples: examples.map(([text, pinyin, vi, en]) => ({
    text,
    pinyin,
    translation: { vi, en, zh: text },
  })),
});
const pron = (
  text: string,
  pinyin: string,
  guide: Tri,
): Unit["pronunciation"][number] => ({ text, pinyin, guide: l(guide) });
const choice = (
  prompt: string,
  options: string[],
  answer: string,
  feedback: string,
): Omit<ContentQuestion, "id"> => ({
  prompt,
  options,
  answer,
  feedback,
  type: "choice",
  skill: "reading",
});
const typing = (
  prompt: string,
  answer: string,
  feedback: string,
): Omit<ContentQuestion, "id"> => ({
  prompt,
  answer,
  feedback,
  type: "typing",
  skill: "typing",
});
const task = (
  kind: "writing" | "speaking",
  prompt: Tri,
  model: string,
  content: Tri,
  form: Tri,
): Unit["tasks"][number] => ({
  id: kind,
  kind,
  prompt: l(prompt),
  model,
  minLength: 140,
  maxLength: 550,
  lengthUnit: "characters",
  rubric: [
    l(content),
    l(form),
    l(
      kind === "writing"
        ? [
            "Viết câu rõ nghĩa và dùng dấu câu; đọc lại bằng cách che mẫu.",
            "Write understandable sentences with punctuation; reread with the model hidden.",
            "句意清楚，使用标点；遮住范文后检查。",
          ]
        : [
            "Đọc rõ âm tiết và thanh điệu; dừng ở ranh giới câu, không cần bắt chước tốc độ mẫu.",
            "Keep syllables and tones clear; pause at sentence boundaries without copying the model's speed.",
            "音节与声调清楚，在句末停顿，不必模仿范例速度。",
          ],
    ),
  ],
});
type Draft = {
  title: Tri;
  text: string;
  translation: [string, string];
  objectives: Tri[];
  points: Unit["teachingPoints"];
  vocabulary: ContentLesson["vocabulary"];
  questions: Omit<ContentQuestion, "id">[];
  pronunciation: Unit["pronunciation"];
  tasks: Unit["tasks"];
  review: Tri[];
};
const make = (draft: Draft, index: number): ContentLesson => {
  const id = "zh-5-" + String(index + 1).padStart(2, "0");
  return {
    id,
    courseId: "zh-5",
    title: l(draft.title),
    skill: "reading",
    level: 5,
    minutes: 40,
    position: index + 1,
    version: 1,
    text: draft.text,
    audioLocale: "zh-CN",
    explanation: draft.points[0]!.explanation,
    vocabulary: draft.vocabulary,
    questions: draft.questions.map((question, number) => ({
      ...question,
      ...(question.options
        ? {
            options: question.options
              .slice((index + number) % question.options.length)
              .concat(
                question.options.slice(
                  0,
                  (index + number) % question.options.length,
                ),
              ),
          }
        : {}),
      id: id + "-q" + (number + 1),
    })),
    unit: {
      band: "Chinese 5",
      objectives: draft.objectives.map(l),
      readingTranslation: {
        vi: draft.translation[0],
        en: draft.translation[1],
        zh: draft.text,
      },
      teachingPoints: draft.points,
      pronunciation: draft.pronunciation,
      tasks: draft.tasks.map((value) => ({
        ...value,
        id: id + "-" + value.kind,
      })),
      review: draft.review.map(l),
      sources: [
        {
          title:
            "GF0025-2021: Ministry of Education authoring reference; no certification or exam equivalence",
          url: "https://www.moe.gov.cn/jyb_xwfb/gzdt_gzdt/s5987/202103/t20210329_523304.html",
        },
      ],
    },
  };
};

export const course: Course = {
  id: "zh-5",
  language: "zh",
  title: l([
    "Tiếng Trung 5: nguồn, sắc thái và lập luận",
    "Chinese 5: sources, nuance and structured argument",
    "中文五级：来源、语气与有结构的论证",
  ]),
  description: l([
    "Đọc nguồn có giới hạn, điều chỉnh mức chắc chắn và phối hợp các góc nhìn trong kể chuyện, đề xuất và thư từ.",
    "Read bounded sources, calibrate certainty and coordinate perspectives in narratives, proposals and correspondence.",
    "阅读有范围的来源，调整确定程度，在叙述建议与书信中协调多种视角。",
  ]),
  level: "Chinese 5",
  lessonCount: 10,
  script: "Simplified",
};

export const lessons: ContentLesson[] = (
  [
    {
      title: [
        "Nguồn nói gì và đại diện cho ai?",
        "What does the source say and whom does it represent?",
        "来源说什么又代表谁",
      ],
      text: "社区中心计划延长晚间开放时间，先通过邮件询问八十位登记读者。两周后收到二十四份回复，其中十七人希望晚八点以后仍能使用自习室，五人认为现有时间足够，两人没有明确选择。王在小组群里写，据调查，大多数居民都要求延长开放。林月指出，这句话有两处扩大：回复者主要是登记读者，不是所有居民；十七人在二十四份回复中占多数，但未回复的五十六人意见未知。王问，既然这些人愿意回答，难道意见就不重要吗？林说当然重要，只是要说明谁回答、怎样询问和有多少人未答，不能用来源名称代替范围。安建议把转述改成：据本次邮件调查，在二十四位回复者中，十七人希望延长自习室晚间开放。中心还收到一位工作人员的提醒，延长时间需要安排值班和交通，调查没有计算这些成本。小组决定保留支持意见，同时另外询问晚班人员，并邀请不常用邮件的读者到现场填写简短表格。一周后他们把新增意见单独列出，没有为了让数字好看就和原调查随意合并。最后的建议不是立即永久延长，而是先试两晚，记录实际使用、值班负担和离开时的交通情况。王在汇报中保留了调查日期、人数和未答信息，也承认样本还不能代表全体居民。大家发现，清楚交代来源不削弱真实意见，反而让建议更容易被判断。",
      translation: [
        "Trung tâm cộng đồng định kéo dài giờ tối, gửi thư hỏi tám mươi người đọc đã đăng ký. Hai tuần có hai mươi bốn trả lời: mười bảy muốn vẫn dùng phòng tự học sau tám giờ, năm thấy giờ hiện tại đủ, hai chưa chọn. Vương viết nhóm rằng theo khảo sát đa số cư dân đòi kéo dài. Lâm chỉ hai sự mở rộng: người trả lời chủ yếu là độc giả đăng ký, không toàn cư dân; mười bảy là đa số trong hai mươi bốn, còn năm mươi sáu chưa trả lời chưa biết ý. Vương hỏi người chịu trả lời thì ý không quan trọng sao. Lâm nói vẫn quan trọng nhưng phải nêu ai, cách hỏi, số chưa đáp, không dùng tên nguồn thay phạm vi. An sửa thành theo lần khảo sát thư này, trong hai mươi bốn đáp có mười bảy muốn kéo giờ phòng tự học. Một nhân viên nhắc kéo giờ cần ca trực và giao thông, khảo sát chưa tính chi phí. Nhóm giữ ý ủng hộ, hỏi thêm người trực tối và mời độc giả ít dùng thư điền mẫu ngắn tại chỗ. Một tuần sau họ liệt kê riêng ý mới, không tùy gộp khảo sát để số đẹp. Đề xuất cuối không kéo vĩnh viễn ngay mà thử hai tối, ghi dùng thực, gánh ca và giao thông lúc ra về. Vương giữ ngày, số người, thông tin chưa đáp, nhận mẫu chưa đại diện toàn cư dân. Nhóm thấy nói rõ nguồn không làm nhẹ ý thật, trái lại giúp đánh giá đề xuất dễ hơn.",
        "The community center considers longer evening hours and emails eighty registered readers. After two weeks it receives twenty-four replies: seventeen favor keeping the study room open after eight, five find current hours sufficient, and two give no clear preference. Wang writes that, according to the survey, most residents demand an extension. Lin identifies two expansions: respondents are mainly registered readers, not all residents, and seventeen form a majority of twenty-four replies, while the fifty-six nonrespondents' views remain unknown. Wang asks whether willing respondents' views therefore matter less. Lin says they matter, but who answered, how they were asked and how many did not reply must be stated; naming a source cannot replace its scope. An proposes a precise report: in this email survey, seventeen of twenty-four respondents support later study-room hours. A staff member adds that longer hours require staffing and transport arrangements, costs the survey did not measure. The group retains support while separately consulting evening staff and inviting infrequent email users to fill a brief paper form. A week later they list new responses separately rather than casually combining samples to make the figures look better. Their final proposal is a two-evening trial, recording actual use, staffing burden and departure transport, rather than an immediate permanent extension. Wang retains survey dates, counts and nonresponse information and acknowledges limited representativeness. Clear source attribution does not erase genuine views; it makes the proposal easier to assess.",
      ],
      objectives: [
        [
          "Dẫn nguồn bằng 据 với đối tượng, mẫu và giới hạn rõ.",
          "Attribute with 据 while specifying population, sample and limits.",
          "用据引来源并说明对象样本和限制。",
        ],
        [
          "Tách đa số trong người trả lời khỏi đa số cả cộng đồng.",
          "Separate respondent majority from a community-wide majority.",
          "区分回复者多数与全体居民多数。",
        ],
      ],
      points: [
        point(
          [
            "Dẫn nguồn không thay phạm vi",
            "Attribution does not replace scope",
            "来源不替代范围",
          ],
          [
            "据本次调查/根据二十四份回复 giúp đánh dấu thông tin từ đâu. Sau đó vẫn cần số người, ngày, cách lấy ý; ‘据调查，居民都…’ thiếu phạm vi. 大多数 chỉ một nhóm đã xác định, không tự dịch thành toàn bộ. Đừng bỏ số chưa đáp khi chúng ảnh hưởng đánh giá đại diện.",
            "据本次调查 or 根据二十四份回复 marks origin, but counts, date and collection method still matter. A source label followed by all residents lacks scope. 大多数 applies to an identified group, not everyone. Preserve nonresponse when assessing representativeness.",
            "据或根据标信息来源，仍需人数日期与收集方式。据调查后说居民都缺乏范围。大多数属于明确群体，不等于全体；评价代表性时保留未答情况。",
          ],
          [
            [
              "据本次调查，十七位回复者希望延长。",
              "Jù běn cì diàochá, shíqī wèi huífùzhě xīwàng yáncháng.",
              "Theo khảo sát này, mười bảy người đáp muốn kéo dài.",
              "Seventeen respondents favor an extension in this survey.",
              "来源和对象都说清。",
            ],
            [
              "未回复者的意见仍然未知。",
              "Wèi huífùzhě de yìjiàn réngrán wèizhī.",
              "Ý người chưa đáp vẫn chưa biết.",
              "Nonrespondents' views remain unknown.",
              "不把沉默当成同意或反对。",
            ],
          ],
        ),
        point(
          [
            "Giữ ý quan trọng mà giới hạn suy rộng",
            "Value evidence while limiting generalization",
            "保留意见并限制推广",
          ],
          [
            "不是不重要，只是不能代表全体纠正 nhị phân ‘đại diện hoặc vô giá trị’. 反而 biểu đạt trái kỳ vọng: giới hạn rõ lại khiến dễ đánh giá hơn, không cần nói hạn chế càng nhiều thì luôn chất lượng càng cao. 另外/单独列出 phân biệt dữ liệu nguồn khác, không cộng vô điều kiện.",
            "不是不重要，只是不能代表全体 avoids the false choice of representative or worthless. 反而 introduces an unexpected benefit: limits aid assessment, without implying every extra caveat always improves quality. 另外/单独列出 keep differently gathered data distinct rather than summing automatically.",
            "不是不重要只是不能代表全体避免代表或无价值二选一。反而说明限制清楚却更便判断，不说限制越多必越好。另外单独列出区分不同来源，不无条件相加。",
          ],
          [
            [
              "这些意见重要，只是不能代表全体。",
              "Zhèxiē yìjiàn zhòngyào, zhǐshì bù néng dàibiǎo quántǐ.",
              "Ý này quan trọng nhưng chưa đại diện hết.",
              "These views matter but do not represent everyone.",
              "价值与推广范围分开。",
            ],
            [
              "说明限制反而让建议更容易判断。",
              "Shuōmíng xiànzhì fǎn'ér ràng jiànyì gèng róngyì pànduàn.",
              "Nêu giới hạn lại giúp đánh giá dễ hơn.",
              "Stating limits instead makes the proposal easier to assess.",
              "逆预期作用，不否认支持意见。",
            ],
          ],
        ),
      ],
      vocabulary: vocab(
        "延长|yáncháng|kéo dài|extend|增加时间长度;登记读者|dēngjì dúzhě|độc giả đã đăng ký|registered reader|已登记的使用者;回复者|huífùzhě|người hồi đáp|respondent|对询问作答者;多数|duōshù|đa số|majority|某群体中较多部分;未答|wèi dá|chưa trả lời|nonresponse|没有回答;样本|yàngběn|mẫu|sample|被观察的一部分;代表|dàibiǎo|đại diện|represent|反映更大范围;全体|quántǐ|toàn thể|all members|完整群体;值班|zhí bān|trực|be on duty|按安排负责;成本|chéngběn|chi phí|cost|所需投入;单独|dāndú|riêng|separately|不与其他合在一起;合并|hébìng|gộp|combine|并作一组;负担|fùdān|gánh nặng|burden|需要承担的工作;判断|pànduàn|đánh giá|assess|分析形成意见",
      ),
      questions: [
        choice(
          "十七人的多数属于哪个范围？",
          ["二十四位回复者", "八十人全部", "所有社区居民"],
          "二十四位回复者",
          "分母为实际回复者，未答意见未知。",
        ),
        choice(
          "未回复有多少人？",
          ["五十六人", "二十四人", "十七人"],
          "五十六人",
          "八十邀请减二十四回复，需区分不同计数。",
        ),
        choice(
          "调查尚未测量哪项？",
          ["值班与交通成本", "回复者支持人数", "收到回复的总数"],
          "值班与交通成本",
          "态度回复不能替代资源评估。",
        ),
        choice(
          "哪句来源转述最准确？",
          [
            "据本次调查，十七位回复者支持。",
            "据调查，所有居民都要求。",
            "五十六人没答，所以都支持。",
          ],
          "据本次调查，十七位回复者支持。",
          "保留次数与群体，不把未答当投票。",
        ),
        choice(
          "新现场表格为什么单独列出？",
          [
            "收集方式不同，不能随意合并",
            "现场意见必定没有价值",
            "邮件人数从此不再存在",
          ],
          "收集方式不同，不能随意合并",
          "区分来源和收集条件，不抹掉任何来源。",
        ),
        choice(
          "‘反而更容易判断’说明什么？",
          [
            "限制说明带来逆预期帮助",
            "限制使数据自动代表全体",
            "所有支持者都改变意见",
          ],
          "限制说明带来逆预期帮助",
          "反而连接与可能预期相反的作用，未创造新样本。",
        ),
        typing(
          "补全：___本次邮件调查，十七位回复者支持。只输入引出来源的一个字。",
          "据",
          "据引出处，还须保留人数与范围。",
        ),
      ],
      pronunciation: [
        pron(
          "据本次调查，在二十四位回复者中",
          "jù běn cì diàochá, zài èrshísì wèi huífùzhě zhōng",
          [
            "Dừng sau nguồn rồi nhóm số và đối tượng; không nuốt 在…中 vì đó là phạm vi. 调查 ở đây diàochá, không tiáochá.",
            "Pause after attribution and group the count with respondents. Keep 在…中 audible because it limits the claim. 调查 here is diàochá.",
            "来源后短停，人数与对象成组，在中范围词不吞；调查读diàochá。",
          ],
        ),
        pron("反而；五十六人未答", "fǎn'ér; wǔshíliù rén wèi dá", [
          "Dấu phân âm trong fǎn'ér giúp giữ hai âm n/ér, không thêm âm đệm. Đọc số chưa trả lời rõ như số ủng hộ, để không thiên lệch báo cáo.",
          "The apostrophe in fǎn'ér separates syllables without inserting a sound. Make nonresponse counts as audible as support counts.",
          "反而分音不加音，未答数字和支持数字同样读清，避免报告偏重。",
        ]),
      ],
      tasks: [
        task(
          "writing",
          [
            "Viết báo cáo khảo sát có mẫu/mời/chưa đáp, nguồn chi phí khác và đề xuất thử giới hạn.",
            "Write a survey report with invited/responded/nonresponse counts, separate cost evidence and a bounded trial.",
            "写调查报告，包含邀请回复未答、另行成本信息与有限试用。",
          ],
          "本次邮件发给八十位登记读者，收到二十四份回复，其中十七人支持延长自习室晚间开放，五人觉得现有时间够，两人未明确选择。五十六位未回复者意见未知，不能说全体居民多数支持。这些意见仍然重要，但调查未计算值班和交通成本。现场表格与晚班人员意见另列，避免随意合并。建议先试两晚，记录实际使用、工作负担和交通，再判断是否扩大，而非直接永久延长。",
          [
            "Có nguồn, mẫu, giới hạn và bước dữ liệu mới đáp ứng thiếu.",
            "Include source, sample, limits and evidence-gathering addressing gaps.",
            "来源样本限制与补证据步骤齐全。",
          ],
          [
            "Dùng 据/其中/未/另列 đúng phạm vi, không đổi đa số thành全体.",
            "Use source and subset markers without expanding majority to everyone.",
            "来源其中未与另列范围准确，不把多数扩大为全体。",
          ],
        ),
        task(
          "speaking",
          [
            "Phản hồi người cho rằng giới hạn mẫu làm khảo sát vô ích; giữ giá trị và nêu cách tiếp.",
            "Respond to someone calling a limited sample useless, preserving value and a next step.",
            "回应样本有限所以无用的说法，保留价值并提出后续。",
          ],
          "这二十四份回复不是没有价值，十七个人的支持值得保留。只是他们是回复的登记读者，不代表所有居民，五十六人没答也不能当同意。把这些限制说清反而方便判断。我们再问晚班人员的负担，让不常用邮件的人现场表达，并把不同来源单独列出。下一轮还要记录现场问卷能覆盖哪些人。先试两晚、记录实际使用，再讨论扩大，这样既尊重现有意见，也不让结论超过证据。",
          [
            "Giải thích không nhị phân, có nguồn bổ sung và quyết định thực tế.",
            "Avoid a false binary and propose complementary evidence and a practical decision.",
            "不作二选一，有补充来源与可行决定。",
          ],
          [
            "Thể hiện 只是 và 反而 rõ, không nâng mẫu thành dân số.",
            "Make 只是 and 反而 clear without treating sample as population.",
            "只是反而清楚，不把样本当总体。",
          ],
        ),
      ],
      review: [
        [
          "Nhớ bốn số 80/24/17/56 và mỗi số đo điều gì.",
          "Recall 80/24/17/56 and what each counts.",
          "回忆四个数各计算什么。",
        ],
        [
          "Đổi nguồn từ thư sang phỏng vấn tại quầy, nêu điều cần giữ khi转述.",
          "Change email to desk interviews and state what attribution must retain.",
          "把邮件换为服务台访谈，说明转述需保留哪些信息。",
        ],
      ],
    },
    {
      title: [
        "Chưa chắc hơn: diễn đạt dè dặt có căn cứ",
        "Not necessarily better: justified hedging",
        "未必更好：有依据的保留",
      ],
      text: "林月想买一副耳机练习听力，商店把最贵的一款写成‘学习效果更好’，却没有说明比较对象。店员说价格高的声音更清楚，林问这是不是意味着听不懂的词也会自然听懂。店员承认，耳机只能影响声音条件，词汇和背景知识仍要靠学习。安陪她试了三款，在安静的店内区别不明显，戴久以后舒适程度却不同。林没有因此说便宜的肯定最好，而是记下自己的使用目标：每天听二十分钟，主要在公交上和房间里，不需要复杂的功能。她问能否在较吵的区域试听，并检查调节音量是否方便。最贵的一款隔音较好，但太紧；中间价格的一款较舒适，外面的声音仍可听见；便宜的一款线太短，不适合她平常放手机的位置。安说，贵的未必最合适，便宜的也不见得不够用，关键是条件和目的。他们还查看了店里的退换说明，发现拆开以后能否退货有具体条件，不能把网上另一家店的政策用在这里。林最后选择中间价格的一款，说明这是针对自己的舒适和使用习惯，不证明别人都应该同选。回家后她试了一段陌生主题录音，仍有几个词不懂，于是把这些词列出来练习，而没有把困难全部归到设备上。她认为，保留语气不是不作决定，而是让理由与承诺都落在实际能支持的范围内。",
      translation: [
        "Lâm muốn mua tai nghe luyện, cửa hàng ghi mẫu đắt nhất ‘hiệu quả học tốt hơn’ nhưng không nói so với gì. Nhân viên bảo đắt âm rõ, Lâm hỏi vậy từ chưa hiểu tự hiểu được sao. Họ nhận tai nghe chỉ ảnh hưởng âm, từ vựng và kiến thức nền vẫn phải học. An cùng thử ba mẫu: trong cửa hàng yên khác biệt không rõ, đeo lâu độ thoải mái khác. Lâm không kết luận rẻ chắc tốt nhất, ghi mục tiêu: nghe hai mươi phút mỗi ngày, chủ yếu trên buýt và trong phòng, không cần chức năng phức tạp. Cô xin thử nơi ồn, xem chỉnh âm tiện không. Mẫu đắt cách âm tốt nhưng chặt; giá giữa thoải mái hơn vẫn nghe bên ngoài; mẫu rẻ dây quá ngắn với chỗ thường để điện thoại. An nói đắt chưa chắc hợp nhất, rẻ cũng chưa chắc thiếu dùng, quan trọng điều kiện và mục đích. Họ xem quy định đổi trả: sau mở bao có điều kiện cụ thể, không dùng chính sách cửa hàng khác trên mạng ở đây. Lâm chọn giá giữa theo sự thoải mái, thói quen riêng, không chứng minh ai cũng phải chọn vậy. Về nhà nghe chủ đề lạ còn từ chưa hiểu, cô liệt kê để học chứ không quy hết khó cho thiết bị. Với cô, giọng dè dặt không là không quyết, mà đặt lý do và cam kết trong phạm vi thực tế hỗ trợ.",
        "Lin wants headphones for listening practice. The shop labels its most expensive model better for learning without identifying a comparison. The assistant claims clearer sound, and Lin asks whether unknown words would then become understandable automatically. The assistant acknowledges that equipment affects sound conditions, while vocabulary and background knowledge still require study. An helps test three models. Differences are modest in the quiet shop, but longer wearing reveals comfort differences. Lin does not therefore declare the cheapest best. She records her purpose: twenty minutes daily, mainly on buses and in her room, without complex features. She requests a noisier test area and checks volume controls. The expensive pair isolates sound well but feels tight; the mid-priced pair is more comfortable while allowing outside sound; the cheapest cable is too short for her usual phone position. An notes that costly need not mean most suitable, and cheap is not necessarily inadequate: conditions and goals matter. They read the shop's exchange policy, which sets particular conditions after opening; another online store's policy cannot be imported here. Lin chooses the mid-priced pair for her own comfort and habits, not as a universal recommendation. At home she still misses words in an unfamiliar recording and lists them for practice rather than blaming everything on equipment. Hedging does not prevent decisions; it keeps reasons and commitments within what the experience supports.",
      ],
      objectives: [
        [
          "Dùng 未必/不见得 giảm khẳng định chắc mà vẫn chọn phương án.",
          "Use 未必/不见得 to reject certainty while still making a choice.",
          "用未必不见得否定必然，同时作出选择。",
        ],
        [
          "Phân biệt điều kiện âm, kiến thức và tính phù hợp cá nhân.",
          "Distinguish sound conditions, knowledge and personal suitability.",
          "区分声音条件知识与个人适用性。",
        ],
      ],
      points: [
        point(
          ["未必 và 不见得", "未必 and 不见得", "未必与不见得"],
          [
            "未必 + mệnh đề thường nghĩa chưa chắc, không必定; 不见得 gần nghĩa trong ngữ cảnh này. 贵的未必合适 không kết luận 贵的一定不合适. 便宜的也不见得不够用 phủ định sự nhất định thiếu dùng, không bảo đảm tất cả đồ rẻ đủ. Kiểm tra phạm vi phủ định thay vì dịch từng 不 rời.",
            "未必 and 不见得 deny necessity or certainty here. 贵的未必合适 is not definitely unsuitable. 便宜的也不见得不够用 rejects guaranteed inadequacy without proving every cheap item sufficient. Interpret negation scope rather than counting individual negatives.",
            "未必与不见得在这里否定必然。贵的未必合适不等于一定不合适，便宜的也不见得不够用不是保证全部便宜款够用。要看否定范围，不按不字数量机械解读。",
          ],
          [
            [
              "贵的未必最合适。",
              "Guì de wèibì zuì héshì.",
              "Đắt chưa chắc hợp nhất.",
              "The costly one is not necessarily most suitable.",
              "拒绝价格必然决定适用性。",
            ],
            [
              "便宜的也不见得不够用。",
              "Piányi de yě bù jiànde bù gòu yòng.",
              "Rẻ cũng chưa chắc không đủ.",
              "The cheaper one is not necessarily inadequate.",
              "双重否定保留可能，不保证普遍充分。",
            ],
          ],
        ),
        point(
          [
            "针对自己 thay cho 所有人",
            "Personal grounds rather than universal claims",
            "针对自己而非所有人",
          ],
          [
            "针对我的习惯/在这种条件下 đặt giới hạn lựa chọn. 仍有词不懂保留 vấn đề từ vựng không được thiết bị tự sửa. 并没有因此 nói kết luận kia không được suy ra từ quan sát trước. Điều kiện退换来自本店说明, không nói mọi nơi cùng quy định.",
            "针对我的习惯 and 在这种条件下 scope a decision. 仍有词不懂 preserves vocabulary needs that equipment does not solve. 并没有因此 blocks an unsupported inference from an observation. Exchange terms belong to this shop's notice, not every retailer.",
            "针对我的习惯在这种条件下限制选择。仍有词不懂保留设备无法自动解决的知识问题。并没有因此不接受从观察过度推出的结论。退换条件来自本店说明，不推广所有商店。",
          ],
          [
            [
              "这是针对我的习惯作的选择。",
              "Zhè shì zhēnduì wǒ de xíguàn zuò de xuǎnzé.",
              "Đây là chọn theo thói quen tôi.",
              "This choice is based on my habits.",
              "选择有个人适用范围。",
            ],
            [
              "声音清楚了，仍有几个词不懂。",
              "Shēngyīn qīngchu le, réng yǒu jǐ ge cí bù dǒng.",
              "Âm rõ rồi nhưng còn từ không hiểu.",
              "The sound is clear, but some words remain unknown.",
              "区分听清和知识理解。",
            ],
          ],
        ),
      ],
      vocabulary: vocab(
        "耳机|ěrjī|tai nghe|headphones|个人听音设备;比较对象|bǐjiào duìxiàng|đối tượng so|comparison baseline|与之比较的对象;背景知识|bèijǐng zhīshi|kiến thức nền|background knowledge|理解主题的相关知识;舒适|shūshì|thoải mái|comfortable|使用感觉适合;功能|gōngnéng|chức năng|feature function|设备可做的事;隔音|géyīn|cách âm|sound isolation|减少外部声音;音量|yīnliàng|âm lượng|volume|声音的强弱;未必|wèibì|chưa chắc|not necessarily|否定必然;不见得|bù jiànde|chưa chắc|not necessarily|保留确定判断;退换|tuì huàn|đổi trả|returns exchanges|退回或更换物品;针对|zhēnduì|nhắm theo|in relation to|对特定对象;设备|shèbèi|thiết bị|equipment|提供功能的器具;归到|guī dào|quy về|attribute to|把原因归入;承诺|chéngnuò|cam kết|commitment|对未来结果的答应",
      ),
      questions: [
        choice(
          "商店宣传缺少什么？",
          ["明确比较对象", "最贵款的存在", "所有商品名称"],
          "明确比较对象",
          "更好需知道相对谁以及哪种学习条件。",
        ),
        choice(
          "林为什么没选最贵款？",
          ["戴着太紧", "完全没有任何声音", "店员禁止所有人购买"],
          "戴着太紧",
          "个人舒适目标导致不选，未说明贵款对所有人无用。",
        ),
        choice(
          "新耳机后陌生录音仍不懂词，她怎样处理？",
          ["列词练习，不全怪设备", "宣布所有学习无效", "把外店政策当本站规则"],
          "列词练习，不全怪设备",
          "区分知识缺口与声音条件。",
        ),
        choice(
          "‘未必最合适’等于哪项？",
          ["不能保证最合适", "肯定最不合适", "每个人都已经使用"],
          "不能保证最合适",
          "拒绝必然，非断言相反。",
        ),
        choice(
          "‘不见得不够用’是否保证所有便宜款够用？",
          ["不保证，保留可能", "保证，没有条件", "证明所有都完全不能用"],
          "不保证，保留可能",
          "否定必定不足，不是普遍充分结论。",
        ),
        choice(
          "哪种退换转述符合原文？",
          [
            "本店开封后有具体条件",
            "所有店都完全同政策",
            "网上政策自动代替本店",
          ],
          "本店开封后有具体条件",
          "范围在本店的实际说明。",
        ),
        typing(
          "补全：贵的___最合适，还要看习惯。输入否定必然的词。",
          "未必",
          "未必保留不确定，不等于一定不。",
        ),
      ],
      pronunciation: [
        pron("未必；不见得不够用", "wèibì; bù jiànde bù gòu yòng", [
          "Giữ hai lớp phủ định nghe được theo nhóm nghĩa, không đọc quá nhanh thành phủ định chắc. de trong 见得 thường nhẹ; 本调不在四声前常变bú.",
          "Keep both negation scopes audible by meaning groups rather than rushing into an absolute denial. de is commonly light; citation bù before a fourth tone often becomes bú.",
          "按意义组读清两层否定，见得的de常轻读；不在四声前连读常变bú。",
        ]),
        pron("针对我的习惯；舒适程度", "zhēnduì wǒ de xíguàn; shūshì chéngdù", [
          "Nhấn phạm vi 我的习惯 vừa đủ, không biến lựa chọn cá nhân thành lời bắt bạn. So sánh sh và ch qua hơi, tránh gộp 程度 thành một âm.",
          "Give the personal scope gentle prominence without making a demand. Compare sh and aspirated ch while retaining both 程度 syllables.",
          "个人范围适度突出不成命令，区分sh与送气ch，程度保留两音节。",
        ]),
      ],
      tasks: [
        task(
          "writing",
          [
            "Viết quyết định mua giả định có mục đích, hai quan sát, hạn chế thử và phần học thiết bị không giải quyết.",
            "Write a hypothetical buying decision with purpose, observations, trial limits and learning needs equipment cannot solve.",
            "写假设购买决定，含目的观察试用限制与设备不能解决的学习需要。",
          ],
          "我的目标是每天听二十分钟，主要在公交与房间里。三款在安静店内声音区别小，舒适程度却不同：贵款隔音好但太紧，中价款较舒适，便宜款线短。贵的未必最合适，便宜的也不见得不够用，需要按条件判断。我暂选中价款，先查本店开封后的退换要求，不用外店政策替代。陌生词仍需学习，不能把理解困难全归设备，也不建议所有人照我的习惯选。",
          [
            "Gắn quan sát với mục đích, giữ rõ điều kiện thử và phần kiến thức vẫn cần học.",
            "Connect observations to goals while retaining conditions and knowledge needs.",
            "观察对应目的，保留条件与知识需要。",
          ],
          [
            "Dùng 未必/不见得/针对 scope đúng, phân biệt听清听懂.",
            "Use hedging and personal scope accurately and distinguish audibility from understanding.",
            "保留语气与个人范围准确，区分听清听懂。",
          ],
        ),
        task(
          "speaking",
          [
            "Giải thích với bạn vì sao bạn chọn mà không hứa họ sẽ học tốt hơn nếu mua giống.",
            "Explain your choice without promising better learning for a friend buying the same model.",
            "解释个人选择，不承诺同伴同买就学得更好。",
          ],
          "我选中价款主要因为舒适，不是它能让我自动听懂所有词。贵的未必最适合我的习惯，便宜的也不见得完全不够用。店内很安静，试听还有条件限制，我先问了能否在较吵处试，并查本店退换说明。回家听陌生主题仍有词不懂，所以要继续词汇练习。你用的地方、时间和手机位置可能不同，不必同选；我们可以先说各自目的，再比较实际体验。如果戴久了不舒服，就重新比较。",
          [
            "Có lựa chọn, lý do và quyền khác của người nghe, không cam kết vô căn cứ.",
            "Give a decision, reasons and room for a different choice without unsupported promises.",
            "有选择理由和同伴不同选择空间，不无据承诺。",
          ],
          [
            "Giữ phủ định đúng mức và ưu tiên rõ hơn tốc độ nói.",
            "Keep negation calibrated and priorities clearer than speed.",
            "否定程度适当，优先信息清楚不求速度。",
          ],
        ),
      ],
      review: [
        [
          "Nhớ một câu 未必 rồi viết 一定不 để thấy nghĩa thay đổi.",
          "Rewrite 未必 as 一定不 and explain the changed meaning.",
          "把未必改成一定不，解释变化。",
        ],
        [
          "Đổi người sử dụng/địa điểm, cập nhật tiêu chí thay vì chép lựa chọn.",
          "Change user and setting and revise criteria instead of copying the choice.",
          "更换使用者地点，更新标准不照抄选择。",
        ],
      ],
    },
    {
      title: [
        "Nói chuyện và yên tĩnh: giữ cả hai nhu cầu",
        "Conversation and quiet: retaining both needs",
        "口语和安静：保留两种需要",
      ],
      text: "一间社区自习室每周三晚上开放。几位学员希望在这里练口语，另一些人要准备考试。以下是虚构的学习场景，不代表所有学校的规定。起初，大家只争论能不能说话，没有说明各自需要什么、什么时候需要。负责人请双方先把要求说清，再讨论场地和时段。\n\n王林说，一方面，练口语需要有人回应，只在心里背句子不够；另一方面，同一房间里的同学也有安静学习的需要。他建议留出半小时讨论，但没有要求所有人都参加。陈悦担心，讨论声音会打断做题，尤其是已经提前安排复习的人。她反对的不是口语练习本身，而是没有通知就改变环境。\n\n如果把王林说成不尊重考试，把陈悦说成不愿合作，就会错过问题的重点。双方的时间都有限，两个要求也不是谁更重要的比赛。负责人查看预约后发现，小会议室当天空着，不过只能容纳六人。这个条件提供了一个选择，却不能证明每位学员都能得到想要的时间。\n\n于是大家提出临时安排：六人以内先到会议室练口语，原房间保持安静；人数超过六人时，登记后再协商其他时段，不能直接扩大音量。安排试行两周，提前公布地点、人数和结束时间。如果会议室被占用，讨论应暂停或另找时段，不把原房间当成默认替代。\n\n两周后要检查实际使用、未能参加的请求和安静区的反馈。参加反馈不等于同意这项安排，保留意见也应记录。这样的协商没有消除所有限制，但把需要、边界和调整办法放在一起。一方面与另一方面帮助我们保留两边理由，不是把同一句话重复两次。",
      translation: [
        "Một phòng tự học cộng đồng mở tối thứ Tư hằng tuần. Vài học viên muốn luyện nói ở đây, những người khác cần ôn thi. Đây là bối cảnh học tập hư cấu, không đại diện quy định mọi trường. Ban đầu, mọi người chỉ tranh luận được nói chuyện không, chưa nêu mỗi bên cần gì và khi nào. Người phụ trách đề nghị hai bên nói rõ yêu cầu trước, rồi bàn địa điểm và khung giờ.\n\nVương Lâm nói, một mặt luyện nói cần người đáp lại, chỉ nhẩm câu trong đầu chưa đủ; mặt khác, bạn cùng phòng cũng cần học yên tĩnh. Anh đề nghị dành nửa giờ thảo luận nhưng không yêu cầu ai cũng tham gia. Trần Duyệt lo tiếng thảo luận cắt ngang làm bài, nhất là người đã lên lịch ôn trước. Cô không phản đối bản thân luyện nói mà phản đối đổi môi trường không báo.\n\nNếu coi Vương Lâm không tôn trọng kỳ thi, Trần Duyệt không muốn hợp tác sẽ bỏ lỡ trọng tâm. Thời gian hai bên đều hạn chế; hai yêu cầu cũng không phải cuộc thi bên nào quan trọng hơn. Sau khi xem lịch đặt, người phụ trách thấy phòng họp nhỏ hôm ấy trống nhưng chỉ chứa sáu người. Điều này tạo lựa chọn chứ không chứng minh mỗi học viên đều có thời gian muốn.\n\nMọi người đề xuất sắp xếp tạm: nhóm tối đa sáu người sang phòng họp luyện nói, phòng cũ giữ yên tĩnh; hơn sáu người thì đăng ký rồi thương lượng giờ khác, không được tăng âm lượng thẳng. Thử hai tuần, báo trước địa điểm, số người và giờ kết thúc. Nếu phòng họp có người dùng, thảo luận phải tạm dừng hoặc tìm giờ khác, không coi phòng cũ là chỗ thay mặc định.\n\nSau hai tuần, kiểm tra việc sử dụng thực, yêu cầu không tham gia được và phản hồi khu yên tĩnh. Gửi phản hồi không nghĩa đồng ý; ý kiến bảo lưu cũng cần ghi. Thương lượng không xóa mọi giới hạn nhưng đặt nhu cầu, ranh giới và cách điều chỉnh cùng nhau. Một mặt và mặt khác giúp giữ lý do hai bên, không phải lặp cùng câu hai lần.",
        "A community study room opens every Wednesday evening. Some learners want to practise speaking there; others need to prepare for exams. This is a fictional learning scenario, not a rule for all schools. Initially, they argue only about whether talking is allowed, without stating what each side needs or when. The coordinator asks them to clarify their requests before discussing space and time.\n\nWang Lin says that, on one hand, speaking practice needs another person's response: silently memorising sentences is insufficient. On the other hand, classmates in the same room also need quiet study. He proposes half an hour of discussion without requiring everyone to participate. Chen Yue worries that discussion will interrupt problem solving, especially for people who scheduled revision beforehand. She opposes an unannounced change of environment, not speaking practice itself.\n\nCalling Wang Lin disrespectful of exams or Chen Yue unwilling to cooperate misses the point. Both sides have limited time; the requests are not a contest over whose needs matter more. Checking bookings, the coordinator finds the small meeting room available that day, but it holds only six people. This creates an option without proving that every learner can get their preferred time.\n\nThey propose a temporary arrangement: up to six people practise in the meeting room while the original room stays quiet. Larger groups register and negotiate another time rather than increase the volume. The arrangement runs for two weeks, with the place, numbers and finishing time announced beforehand. If the meeting room is occupied, discussion pauses or moves to another time; the original room is not the automatic substitute.\n\nAfter two weeks, they check actual use, requests that could not be accommodated and feedback from the quiet area. Providing feedback does not mean approving the arrangement; reservations should be recorded too. Negotiation has not removed every limit, but it links needs, boundaries and adjustment. On one hand and on the other hand retain both reasons instead of repeating the same sentence.",
      ],
      objectives: [
        [
          "Dùng 一方面/另一方面 giữ hai lý do có liên quan mà khác nhau.",
          "Use 一方面/另一方面 to retain two related but distinct reasons.",
          "用一方面、另一方面保留相关但不同的两边理由。",
        ],
        [
          "Phân biệt phản đối cách sắp xếp với phản đối mục tiêu, nêu giới hạn và cách xem lại.",
          "Distinguish opposition to an arrangement from opposition to its aim and state limits and review.",
          "区分反对安排与反对目标，说明边界和复查办法。",
        ],
      ],
      points: [
        point(
          [
            "Đặt hai mặt cạnh nhau",
            "Keep both sides visible",
            "把两方面放在一起",
          ],
          [
            "Một mặt nêu lý do luyện nói, mặt khác giữ nhu cầu yên tĩnh. Vế sau thêm góc nhìn khác, không tự phủ nhận vế trước. Hai bên có thể cùng đúng; dùng cấu trúc này chưa chứng minh xung đột đã được giải quyết.",
            "One side gives the reason for speaking; the other retains the need for quiet. The second adds another perspective without denying the first. Both may hold simultaneously; using this structure does not prove the conflict has been resolved.",
            "一方面说口语理由，另一方面保留安静需要；后句增加角度，不自动否定前句。两方面可以同时成立，不能把这个结构当作已解决冲突的证据。",
          ],
          [
            [
              "一方面要练口语，另一方面也要尊重安静学习。",
              "Yì fāngmiàn yào liàn kǒuyǔ, lìng yì fāngmiàn yě yào zūnzhòng ānjìng xuéxí.",
              "Một mặt cần luyện nói, mặt khác cũng phải tôn trọng học yên tĩnh.",
              "On one hand we need speaking practice; on the other we must respect quiet study.",
              "两个需要都应保留。",
            ],
            [
              "她反对的不是练习，而是没有通知就改变环境。",
              "Tā fǎnduì de bú shì liànxí, ér shì méiyǒu tōngzhī jiù gǎibiàn huánjìng.",
              "Cô không phản đối luyện tập mà phản đối đổi môi trường không báo.",
              "She opposes the unannounced change of environment, not practice.",
              "把反对的对象说清。",
            ],
          ],
        ),
        point(
          [
            "Phương án có ranh giới",
            "An option has boundaries",
            "方案也有边界",
          ],
          [
            "Nếu phòng trống thì có phương án, không suy ai cũng được phục vụ. Viết điều kiện khi phòng bận và thời điểm xem lại. Tách điều kiện hiện có, thời hạn thử và quy tắc hủy; có chỗ chưa thay thế được cam kết đáng tin.",
            "An available room creates an option, not universal access. State what happens when it is occupied and when review takes place. Separate current conditions, trial duration and cancellation rules; an available space alone is not a dependable promise.",
            "空房间提供选择，不代表人人得到安排；说清被占用时怎么办和何时检查。把现有条件、试用期限和取消规则分开，避免用有地方代替可靠承诺。",
          ],
          [
            [
              "人数超过六人时，先登记，再协商时段。",
              "Rénshù chāoguò liù rén shí, xiān dēngjì, zài xiéshāng shíduàn.",
              "Khi hơn sáu người, đăng ký trước rồi thương lượng khung giờ.",
              "When numbers exceed six, register first and then negotiate a time.",
              "先后顺序不应省略。",
            ],
            [
              "如果会议室被占用，原房间不自动变成讨论区。",
              "Rúguǒ huìyìshì bèi zhànyòng, yuán fángjiān bù zìdòng biànchéng tǎolùnqū.",
              "Nếu phòng họp bị dùng, phòng cũ không tự thành khu thảo luận.",
              "If the meeting room is occupied, the original room does not automatically become a discussion area.",
              "保留条件与安静区边界。",
            ],
          ],
        ),
      ],
      vocabulary: vocab(
        "协商|xiéshāng|thương lượng|negotiate a mutually workable arrangement|讨论双方可行的安排;诉求|sùqiú|yêu cầu hoặc nhu cầu được nêu|an expressed request or need|提出的要求与需要;时段|shíduàn|khung giờ|a period allocated to an activity|安排活动的时间段;场地|chǎngdì|địa điểm hoạt động|a place used for an activity|进行活动的地方;打断|dǎduàn|cắt ngang|interrupt an ongoing activity|中断正在做的事;容纳|róngnà|chứa được|hold or accommodate a number of people|能安排的人数;边界|biānjiè|ranh giới|a limit defining an arrangement|安排的限制;临时|línshí|tạm thời|temporary rather than permanent|暂时的;默认|mòrèn|được coi là mặc định|assumed to apply automatically|不另说明就采用的;保留|bǎoliú|giữ lại|retain rather than remove|留下不取消;反馈|fǎnkuì|phản hồi|information returned about an experience|对使用情况的回应;占用|zhànyòng|đang sử dụng|occupy or use a space|使用场地;调整|tiáozhěng|điều chỉnh|modify an arrangement in response to circumstances|按情况改变安排;尊重|zūnzhòng|tôn trọng|give due consideration to another person's needs|认真考虑别人的需要",
      ),
      questions: [
        choice(
          "王林用一方面与另一方面想保留什么？",
          [
            "口语回应与安静学习的两种需要",
            "所有人必须参加口语讨论",
            "只要声音大就能提高成绩",
          ],
          "口语回应与安静学习的两种需要",
          "他同时说明练习理由和同房间学员的需要，不要求所有人参加。",
        ),
        choice(
          "陈悦主要反对哪一点？",
          [
            "没有通知就改变学习环境",
            "任何时候都不能练口语",
            "会议室必须永远空着",
          ],
          "没有通知就改变学习环境",
          "文章区分反对练习目标与反对未通知的安排；陈悦针对后者。",
        ),
        choice(
          "小会议室空着说明什么？",
          [
            "出现一个最多六人的选择",
            "所有人都能获得想要的时间",
            "原房间可以随时提高音量",
          ],
          "出现一个最多六人的选择",
          "场地空着提供选择，但容量与时间仍有限，不能扩大成人人可满足。",
        ),
        choice(
          "人数超过六人时应该怎么做？",
          [
            "登记后协商其他时段",
            "直接在原房间大声讨论",
            "要求安静区学员放弃复习",
          ],
          "登记后协商其他时段",
          "临时安排保留容量边界，超额请求需要登记与协商而不是增加音量。",
        ),
        choice(
          "会议室被占用时，哪种理解正确？",
          [
            "暂停讨论或另找时段",
            "自动把原房间变成讨论区",
            "因为试行所以不用遵守边界",
          ],
          "暂停讨论或另找时段",
          "原房间不是默认替代；被占用时要暂停或另外安排。",
        ),
        choice(
          "两周后的反馈应怎样理解？",
          [
            "可用来调整，但参加反馈不等于同意",
            "只要反馈就表示没有保留意见",
            "只能计算人数而不能记录未满足请求",
          ],
          "可用来调整，但参加反馈不等于同意",
          "检查应包含使用、未满足请求和保留意见，不能把参与反馈改写为赞同。",
        ),
        typing(
          "根据课文填完整句子：她反对的不是口语练习本身，____没有通知就改变环境。",
          "而是",
          "不是与而是区分被否认的对象和真正反对的安排，不否定全部口语练习。",
        ),
      ],
      pronunciation: [
        pron(
          "一方面需要练习，另一方面也要尊重安静。",
          "Yì fāngmiàn xūyào liànxí, lìng yì fāngmiàn yě yào zūnzhòng ānjìng.",
          [
            "Ngắt nhẹ giữa hai vế, giữ vế thứ hai rõ ngang vế đầu để người nghe nhận cả hai lý do.",
            "Pause lightly between clauses and give the second comparable clarity so both reasons remain audible.",
            "两句之间轻停，第二方面不要读得过轻，让两边理由都听清。",
          ],
        ),
        pron(
          "先登记，再协商，不直接扩大音量。",
          "Xiān dēngjì, zài xiéshāng, bù zhíjiē kuòdà yīnliàng.",
          [
            "Nhấn nhẹ 先 và 再, nhóm lời theo từng bước; đọc liền 不直接扩大音量 để phủ định gắn với hành động, không ngắt sau 不.",
            "Give 先 and 再 light emphasis and group the steps; keep 不直接扩大音量 together so negation stays attached to its action rather than pausing after 不.",
            "先与再分别轻强调，按步骤分组；不直接扩大音量连续读，把否定范围连到动作上，不在不字后断开。",
          ],
        ),
      ],
      tasks: [
        task(
          "writing",
          [
            "Viết thông báo tạm cho hai nhóm: nêu nhu cầu, giới hạn sáu người, trường hợp phòng bận và bước xem lại, không coi phản hồi là đồng ý.",
            "Write a temporary notice to both groups stating their needs, the six-person limit, the occupied-room contingency and review without treating feedback as approval.",
            "给两组写临时通知，说明需要、六人边界、房间占用时的办法与检查，不把反馈当同意。",
          ],
          "一方面，口语练习需要同伴回应；另一方面，准备考试的人也需要安静。我们试行两周的安排：六人以内到小会议室练习，原房间保持安静。超过六人先登记，再协商别的时段，不能直接扩大音量。若会议室被占用，应暂停或另找时间，不自动使用安静区。地点、人数与结束时间提前公布。两周后检查实际使用、未满足请求和两组反馈；参加反馈不等于同意，保留意见也记录。安排有边界，检查后才能决定是否调整。",
          [
            "Giữ hai nhu cầu và điều kiện thực tế, có hành động khi không đáp ứng.",
            "Retain both needs and actual conditions with an action when they cannot be met.",
            "两边需要、实际条件和条件不满足时的办法齐全。",
          ],
          [
            "Dùng 一方面/另一方面 và 如果 đúng quan hệ, không biến điều kiện thành hứa cho mọi người.",
            "Use 一方面/另一方面 and 如果 accurately without turning a condition into a promise for everyone.",
            "一方面另一方面与如果关系准确，不把条件扩大成人人成立。",
          ],
        ),
        task(
          "speaking",
          [
            "Giải thích với bạn đang bất mãn: nói đúng điều họ phản đối, giữ lý do luyện nói và đề xuất cách xử lý có giới hạn.",
            "Explain the arrangement to a dissatisfied classmate, identify their actual objection and retain speaking needs while offering a bounded response.",
            "向不满意的同学解释，说明真正反对的内容，保留口语需要并提出有边界的办法。",
          ],
          "你担心的不是口语练习本身，而是复习环境没有通知就改变，这个区别要保留。另一边也需要同伴回应，不只是想聊天。我们先让六人以内到会议室，原房间继续安静；人数多就登记再协商，不把你们的时间直接拿走。如果会议室被占用，先暂停讨论或找别的时段。两周后一起看实际使用与未满足请求。你可以提出反馈并保留反对，不必因为参加讨论就表示同意。这个办法还会调整，不能说所有需要已经解决。",
          [
            "Phản ánh đúng lo ngại và lý do của bên kia, nêu giới hạn cụ thể.",
            "Represent the objection and the other reason accurately with concrete limits.",
            "准确反映不满和另一方理由，有具体边界。",
          ],
          [
            "Nói rõ hai mặt và trình tự, dùng giọng giải thích thay vì gán tính cách.",
            "Make both sides and the sequence clear in an explanatory tone without assigning character traits.",
            "两方面与顺序清楚，解释而不评价对方性格。",
          ],
        ),
      ],
      review: [
        [
          "Nhớ hai lý do rồi đổi 一方面/另一方面 thành một câu chỉ có một bên; nói điều đã mất.",
          "Recall both reasons, replace the paired frame with one side only and explain what was lost.",
          "回忆两边理由，改成只说一边，解释丢失的信息。",
        ],
        [
          "Đổi điều kiện thành phòng chỉ chứa bốn người, cập nhật phương án và tình huống không đáp ứng.",
          "Change the room capacity to four and revise the arrangement and unmet-request contingency.",
          "把容量改成四人，更新安排与不能满足时的办法。",
        ],
      ],
    },
    {
      title: [
        "Sửa nhiều chưa chắc giúp nói tốt hơn",
        "More correction may not produce better speaking",
        "纠正多，未必说得更好",
      ],
      text: "四位学员每周在线练习十分钟口语。他们事先同意互相帮助，但没有约定什么时候纠正。以下交流是虚构的教学场景，不是关于学习效果的研究。第一周，阿杰听到小雨发音不准就马上打断，连她想表达的意思也没问。他认为提醒越及时越好，结果小雨每说半句就停下来。\n\n小雨说，她愿意知道错误，只是希望先把一件事讲完整。她停顿多不一定说明忘了所有词，也可能是在等别人再次打断。阿杰的目的不是让她紧张，然而好的目的不能代替对方法的检查。帮助本来为了让交流继续，连续打断反而让表达变得更困难。\n\n两人先区分两类情况：如果大家完全听不懂，可以马上问她想说什么；如果意思已经清楚，只是个别音或语法有误，就记下来，等她说完再讨论。这个办法不是忽略错误，而是安排反馈顺序。他们每轮先选一个重复出现的问题，不把十个提醒同时交给学员。\n\n讨论时先播放或读出正确例句，再请小雨比较差别、重说一遍。阿杰应说明自己听到什么，不说她总是学不会。若他也不确定正确读法，就把问题留下核对，不凭感觉给高低分。小雨可以选择先看提示，或者先自己尝试；选择要记住，下一轮不用再问同样的问题。\n\n一周后，他们检查小雨是否能说完整、是否仍有同类错误，以及提示是否真的有用。一次顺利不能证明所有人都适合这个方法，停顿少也不等于发音全对。反而指出结果与原来期待相反，未必保留判断空间。有效的反馈要让学员知道下一步怎么做，而不只是看到错误越来越多。",
      translation: [
        "Bốn học viên luyện nói trực tuyến mười phút mỗi tuần. Họ đồng ý giúp nhau trước nhưng chưa hẹn khi nào sửa. Trao đổi dưới đây là bối cảnh giảng dạy hư cấu, không phải nghiên cứu hiệu quả học. Tuần đầu, A Kiệt nghe Tiểu Vũ phát âm chưa chuẩn liền ngắt, còn chưa hỏi điều cô muốn nói. Anh nghĩ nhắc càng kịp thời càng tốt; kết quả cô nói nửa câu lại dừng.\n\nTiểu Vũ nói cô muốn biết lỗi, chỉ mong kể trọn một việc trước. Dừng nhiều không nhất thiết nghĩa quên mọi từ, cũng có thể chờ người khác ngắt lần nữa. A Kiệt không muốn làm cô căng thẳng, nhưng mục đích tốt không thay việc kiểm tra phương pháp. Giúp vốn để trao đổi tiếp, ngắt liên tục lại làm diễn đạt khó hơn.\n\nHai người tách hai tình huống: nếu mọi người hoàn toàn không hiểu, có thể hỏi ngay cô muốn nói gì; nếu ý đã rõ, chỉ vài âm hoặc ngữ pháp sai thì ghi lại, chờ nói hết rồi bàn. Cách này không bỏ lỗi mà sắp thứ tự phản hồi. Mỗi lượt chọn một vấn đề lặp lại trước, không giao mười lời nhắc cùng lúc.\n\nKhi bàn, phát hoặc đọc câu đúng trước, rồi nhờ Tiểu Vũ so khác biệt, nói lại. A Kiệt nên nói mình nghe gì, không nói cô luôn không học được. Nếu anh cũng chưa chắc cách đọc, giữ câu hỏi để kiểm tra, không chấm cao thấp theo cảm giác. Tiểu Vũ có thể chọn xem gợi ý trước hoặc tự thử; cần nhớ lựa chọn, lượt sau không hỏi lại cùng việc.\n\nSau một tuần, họ xem cô nói trọn được không, còn lỗi cùng loại không và gợi ý thật sự hữu ích không. Một lần thuận lợi không chứng minh ai cũng phù hợp phương pháp; ít dừng cũng không đồng nghĩa phát âm đúng hết. Từ 反而 chỉ kết quả ngược kỳ vọng, còn 未必 giữ không gian phán đoán. Phản hồi hữu ích cần cho học viên biết bước tiếp làm gì, thay vì chỉ thấy ngày càng nhiều lỗi.",
        "Four learners practise speaking online for ten minutes each week. They agree to help each other but have not agreed when correction should happen. The exchange is a fictional teaching scenario, not research into learning outcomes. In the first week, A-Jie interrupts whenever Xiao-Yu's pronunciation is inaccurate, without asking what she wants to express. He thinks the quicker the reminder, the better; she consequently stops after every half sentence.\n\nXiao-Yu says she wants to know her errors but hopes to finish describing one event first. Frequent pauses do not necessarily mean she has forgotten every word; she may be waiting for another interruption. A-Jie does not intend to make her tense, but a good aim cannot replace checking the method. Help was meant to keep communication going; continual interruption instead makes expression harder.\n\nThey distinguish two situations. If nobody understands, they can ask immediately what she wants to say. If the meaning is clear but individual sounds or grammar are wrong, they record the problem and discuss it after she finishes. This does not ignore errors; it arranges feedback. Each round starts with one recurring problem rather than ten simultaneous reminders.\n\nDuring discussion, they first play or read a correct example, then ask Xiao-Yu to compare the difference and repeat it. A-Jie should describe what he heard, not say she can never learn. If he is unsure of the correct pronunciation himself, he keeps the question for checking rather than awarding a score by instinct. Xiao-Yu can choose to see a hint first or try independently; they remember the choice instead of asking again every round.\n\nAfter a week, they check whether she can finish, whether the same error persists and whether the hint is useful. One successful occasion does not prove the method suits everybody, and fewer pauses do not mean every sound is correct. 反而 marks a result contrary to expectation; 未必 preserves room for judgement. Useful feedback tells a learner what to do next instead of merely displaying more and more errors.",
      ],
      objectives: [
        [
          "Dùng 反而 đối chiếu mục đích với kết quả khác kỳ vọng, giữ giới hạn nhận định bằng 未必.",
          "Use 反而 to contrast an aim with an unexpected result and retain judgement limits using 未必.",
          "用反而对照目的与相反结果，用未必保留判断边界。",
        ],
        [
          "Giải thích cách phản hồi có thứ tự, ví dụ đúng, lựa chọn và bước kiểm tra thay vì gán năng lực từ một lần.",
          "Explain sequenced feedback with a correct example, choice and a next check rather than infer ability from one occasion.",
          "说明有顺序、正确例句、选择与检查的反馈，不从一次表现推断能力。",
        ],
      ],
      points: [
        point(
          ["Kỳ vọng và kết quả", "Expectation and result", "期待与结果"],
          [
            "反而 nối kết quả khác điều mong: giúp giao tiếp nhưng ngắt làm khó. Nêu mục đích/kỳ vọng trước, rồi hiệu quả thực. Không có đối lập thì 而且 hợp hơn để thêm thông tin. 未必 phủ nhận tính tất yếu, không khẳng định kết quả chắc chắn ngược lại.",
            "反而 links a result against expectation: help aims at communication but interruption makes it harder. State the aim or expectation before the actual effect. Use 而且 to add information without a contrast. 未必 denies necessity without asserting a certain opposite outcome.",
            "反而连接与期待相反的结果，不只是增加无关信息。先说明原来的目的或期待，再说实际效果；没有对照时用而且增加信息更合适。未必只否定必然，不表示一定相反。",
          ],
          [
            [
              "提醒本来为了帮助，连续打断反而让她更难表达。",
              "Tíxǐng běnlái wèile bāngzhù, liánxù dǎduàn fǎn'ér ràng tā gèng nán biǎodá.",
              "Nhắc vốn để giúp, ngắt liên tục lại khiến cô khó diễn đạt hơn.",
              "Reminders were intended to help; continual interruption instead makes expression harder.",
              "提醒本来为了帮助，连续打断反而让她更难表达。",
            ],
            [
              "停顿少未必说明每个音都读对了。",
              "Tíngdùn shǎo wèibì shuōmíng měi ge yīn dōu dú duì le.",
              "Dừng ít chưa chắc nghĩa mỗi âm đều đọc đúng.",
              "Fewer pauses do not necessarily show that every sound is correct.",
              "停顿少未必说明每个音都读对了。",
            ],
          ],
        ),
        point(
          [
            "Phản hồi có bước tiếp",
            "Feedback needs a next step",
            "反馈要有下一步",
          ],
          [
            "先/再/若 đặt trình tự và điều kiện. Tả lỗi đã nghe, đưa mẫu và cách thử lại, không gán luôn luôn hoặc điểm không có căn cứ. Điều kiện sau 若 chưa chắc đã xảy ra; một lần luyện thuận lợi không chứng minh phương pháp hiệu quả với mọi người.",
            "先/再/若 specify sequence and conditions. Describe the heard error, give an example and retry rather than assign always or an unsupported score. The condition after 若 is not established; one smooth practice session does not prove effectiveness for everyone.",
            "先、再、若说明顺序条件；说听到的问题，给例句重试，不用总是或无依据分数。若后面提出尚未确定的条件，不能把一次顺利练习说成对所有人都有效。",
          ],
          [
            [
              "先听她说完，再选一个重复出现的问题。",
              "Xiān tīng tā shuō wán, zài xuǎn yí ge chóngfù chūxiàn de wèntí.",
              "Nghe cô nói xong trước, rồi chọn một vấn đề lặp lại.",
              "First let her finish, then choose one recurring problem.",
              "先听她说完，再选一个重复出现的问题。",
            ],
            [
              "若正确读法还不确定，留下问题核对。",
              "Ruò zhèngquè dúfǎ hái bù quèdìng, liúxià wèntí héduì.",
              "Nếu cách đọc đúng còn chưa chắc, giữ vấn đề để kiểm tra.",
              "If the correct pronunciation is uncertain, keep the question for checking.",
              "若正确读法还不确定，留下问题核对。",
            ],
          ],
        ),
      ],
      vocabulary: vocab(
        "纠正|jiūzhèng|sửa lỗi|correct an error|改正错误;打断|dǎduàn|ngắt lời|interrupt someone speaking|中断说话;表达|biǎodá|diễn đạt|express an intended meaning|说出想法;反而|fǎn'ér|ngược lại so với kỳ vọng|instead with a result contrary to expectation|与原来期待相反;未必|wèibì|chưa chắc|not necessarily|不一定;核对|héduì|kiểm tra đối chiếu|check against a reliable example|比较确认;顺序|shùnxù|thứ tự|the order of actions|做事先后;重复|chóngfù|lặp lại|recur or repeat|再次出现;提示|tíshì|gợi ý|a hint or prompt for a next action|帮助下一步的提醒;紧张|jǐnzhāng|căng thẳng|tense or nervous|心情不放松;忽略|hūlüè|bỏ qua|overlook or ignore|不注意;差别|chābié|sự khác biệt|a difference between examples|不同之处;判断|pànduàn|phán đoán|a judgement based on available information|根据信息作结论;完整|wánzhěng|trọn vẹn|complete rather than interrupted|不缺部分",
      ),
      questions: [
        choice(
          "第一周小雨经常停下，与哪种情况相连？",
          ["阿杰连续打断她", "她已经忘了所有词", "所有同学都拒绝帮助"],
          "阿杰连续打断她",
          "课文把停顿与连续打断联系起来，没有证明她忘了所有词。",
        ),
        choice(
          "反而在第二段表达什么关系？",
          [
            "帮助的目的与表达更难的结果相反",
            "两个没有联系的事件按日期排列",
            "因为提醒所以所有错误消失",
          ],
          "帮助的目的与表达更难的结果相反",
          "原来期待帮助交流，结果连续打断让表达更困难，这才是反而的对照。",
        ),
        choice(
          "如果意思已经清楚，只是个别音有误，应怎样做？",
          ["记录后等她说完再讨论", "每个音都马上打断", "说明她总是学不会"],
          "记录后等她说完再讨论",
          "这安排反馈顺序，不等于忽略错误；完全听不懂时才可能马上问意思。",
        ),
        choice(
          "每轮先选一个重复问题，有什么作用？",
          [
            "让下一步练习集中，不同时给十个提醒",
            "保证从此没有任何错误",
            "证明其他问题永远不重要",
          ],
          "让下一步练习集中，不同时给十个提醒",
          "选择一个问题安排可行的练习，不是保证没有错误或永久忽略其他问题。",
        ),
        choice(
          "阿杰自己不确定正确读法时应该怎么办？",
          [
            "留下问题核对，不凭感觉给分",
            "因为是同伴就随意给高分",
            "直接说小雨发音肯定全错",
          ],
          "留下问题核对，不凭感觉给分",
          "不确定应先核对，而不是把个人感觉包装成可靠评分。",
        ),
        choice(
          "一周后停顿少了，可以得到哪种有限判断？",
          [
            "表达可能更完整，但不证明发音全对",
            "所有人都适合这个方法",
            "提示从来不会失效",
          ],
          "表达可能更完整，但不证明发音全对",
          "课文把表达完整、同类错误和提示用途分开检查，避免从一次表现推出全部结论。",
        ),
        typing(
          "用课文中表示结果与期待相反的词填空：连续打断____让表达变得更困难。",
          "反而",
          "反而指出提醒本来想帮助，实际却让表达更困难，不是一般的增加信息。",
        ),
      ],
      pronunciation: [
        pron(
          "连续打断，反而让她更难表达。",
          "Liánxù dǎduàn, fǎn'ér ràng tā gèng nán biǎodá.",
          [
            "Ngắt nhẹ trước 反而, nhấn kết quả 更难表达 để người nghe nhận đối lập với mục đích ban đầu.",
            "Pause lightly before 反而 and stress 更难表达 so the contrast with the original aim is audible.",
            "反而前轻停，更难表达有重音，让期待与结果的对照清楚。",
          ],
        ),
        pron(
          "先听例句，再比较差别，最后重说一遍。",
          "Xiān tīng lìjù, zài bǐjiào chābié, zuìhòu chóng shuō yí biàn.",
          [
            "Dùng nhịp riêng cho 先、再、最后; 一遍 đọc yí biàn, không dừng giữa hai âm tiết.",
            "Give 先、再、最后 distinct beats; pronounce 一遍 as yí biàn without splitting the two syllables.",
            "先、再、最后有清楚节奏；一遍读yí biàn，不在两音节之间断开。",
          ],
        ),
      ],
      tasks: [
        task(
          "writing",
          [
            "Viết quy ước luyện nói cho nhóm: phân biệt chưa hiểu với lỗi nhỏ, thứ tự phản hồi, mẫu đúng, lựa chọn gợi ý và việc kiểm tra chưa chắc.",
            "Write a speaking-group agreement distinguishing unclear meaning from minor errors, feedback sequence, correct examples, hint choice and uncertainty checks.",
            "写口语小组约定，区分听不懂与小错，安排反馈顺序、正确例句、提示选择和不确定时的核对。",
          ],
          "我们的目的是让交流继续，不是把所有提醒同时交给学员。完全听不懂时可以马上问意思；意思清楚但个别音有误，就先记录，等说完再讨论。每轮选一个重复问题，先听正确例句，再比较差别并重说一遍。连续打断反而可能使表达更困难，停顿少也未必说明发音全对。学员可以先看提示或自己试，选择记下来。若同伴也不确定，就留下问题核对，不凭感觉给分。一周后检查表达完整、同类错误与提示用途，再调整办法。",
          [
            "Giữ tình huống, trình tự và cách thử lại thực hiện được, không hứa hết lỗi.",
            "Retain situations, sequence and a usable retry without promising all errors vanish.",
            "情况、顺序与可行重试齐全，不保证错误全消失。",
          ],
          [
            "Dùng 反而/未必/若 đúng mức, tách mục đích tốt khỏi hiệu quả đã đo.",
            "Calibrate 反而/未必/若 and distinguish a good aim from measured effectiveness.",
            "反而未必若程度准确，区分好目的与已测效果。",
          ],
        ),
        task(
          "speaking",
          [
            "Giải thích với bạn muốn sửa mọi lỗi ngay: giữ ý muốn giúp, đưa thứ tự khác và bước kiểm tra sau một tuần, không đánh giá tính cách.",
            "Explain an alternative to a peer wanting immediate correction of every error: retain the helpful aim, offer a sequence and a one-week review without judging character.",
            "向想马上改每个错的同伴解释，保留帮助目的，给另一顺序与一周检查，不评价性格。",
          ],
          "我知道你想及时帮助，但连续打断反而让她说不完整。我们先问是否听懂：完全不懂就马上确认意思，意思清楚的小错先记录。等她讲完，选一个重复问题，听正确例句，再比较和重试。这样不是放弃纠正，而是把提醒变成下一步。她可以选先看提示或先自己试，我们记住选择。你也不确定读法时，先核对，不用感觉给分。一周后看她能否讲完整、是否还有同类错误。一次顺利未必说明方法适合所有人，我们可以继续调整。",
          [
            "Công nhận mục đích, nói đúng giới hạn và đưa bước kiểm tra cụ thể.",
            "Acknowledge the aim, state limits accurately and give a specific review.",
            "承认目的，边界准确，有具体检查。",
          ],
          [
            "Nhấn kết quả đối lập và trình tự, giữ giọng hợp tác thay vì buộc tội.",
            "Stress the unexpected result and sequence in a cooperative rather than accusatory tone.",
            "对照结果与顺序清楚，合作解释不指责。",
          ],
        ),
      ],
      review: [
        [
          "Tạo một cặp mục đích/kết quả dùng 反而, rồi viết một câu dùng 未必 giữ giới hạn.",
          "Create an aim/result pair with 反而 and a separate limit using 未必.",
          "用反而写目的结果对照，再用未必写一个边界。",
        ],
        [
          "Nhớ hai tình huống phải xử lý khác, rồi giải thích vì sao ít dừng không nghĩa mọi âm đúng.",
          "Recall the two situations needing different responses and explain why fewer pauses do not mean every sound is correct.",
          "回忆两种不同处理情况，解释少停顿不等于发音全对。",
        ],
      ],
    },
    {
      title: [
        "Hứa trong điều kiện nào?",
        "Under what conditions is it promised?",
        "承诺在什么条件下成立",
      ],
      text: "周一上午，林月为周六的讲座联系打印店，询问五十份双面资料能否在周五下午五点领取。客服说，只要周四中午以前确认最终文件，普通黑白打印就能按时完成，每份两元。林月在群里简写成周五肯定拿到，大家便以为任何时候交稿都行。安提醒她，原话有提交期限、文件确认和打印方式，删掉条件就改变了承诺。\n\n当天晚上，作者发来新稿，其中一页有彩色图，另有两处字体在店里无法正常显示。客服建议先输出固定版式的文件，确认图是否改成黑白，再打印一份样张。有人说，只要付钱就能解决；客服回答，付款并不能代替文件确认，也没有答应临时彩印仍用原价。\n\n周三，林月把安排写成清单：作者负责确认内容，安检查样张，林月汇总意见并回复店家。大家可以在周四上午十一点以前提出修改，她留一小时核对。店家接受最后文件后，再发一条消息确认数量、价格和领取时间。这样每个人知道自己的任务，而不是都等别人确认。\n\n一位同伴问，周四下午才发现错字怎么办。林月没有说一定不能改，也没有保证照常交货。她说，只有店家确认新的时间和费用，我们才按新安排执行；还未确认时，原来的条件不能自动覆盖新稿。紧急修改的费用目前未知，要先询问，不能写成免费。\n\n周四上午，图已改成黑白，样张检查通过，作者确认最终内容。林月在中午以前发出文件，收到五十份共一百元、周五五点领取的书面回复。她把原话保存，并在群里说明这次承诺的范围。大家发现，准确转述不是故意推卸责任，而是让合作中的下一步、负责人和未定事项都看得见。",
      translation: [
        "Sáng thứ Hai, Lâm Nguyệt liên hệ tiệm in để chuẩn bị buổi nói chuyện thứ Bảy, hỏi có thể nhận năm mươi bộ tài liệu hai mặt lúc năm giờ chiều thứ Sáu không. Nhân viên nói nếu xác nhận tập tin cuối cùng trước trưa thứ Năm thì việc in đen trắng thông thường sẽ xong đúng giờ, mỗi bộ hai nhân dân tệ. Lâm viết tắt trong nhóm rằng thứ Sáu chắc chắn nhận được; mọi người vì thế tưởng nộp bản thảo lúc nào cũng được. An nhắc lời gốc có hạn nộp, xác nhận tập tin và phương thức in; bỏ điều kiện là thay đổi cam kết.\n\nTối ấy, tác giả gửi bản mới có một trang hình màu và hai chỗ dùng phông chữ không hiển thị đúng ở tiệm. Nhân viên đề nghị xuất tập tin giữ nguyên bố cục, xác nhận có đổi hình sang đen trắng không, rồi in một bản mẫu. Có người nói cứ trả tiền là giải quyết được. Nhân viên đáp thanh toán không thay việc xác nhận tập tin, và họ chưa hứa in màu đột xuất vẫn theo giá cũ.\n\nThứ Tư, Lâm ghi rõ tác giả xác nhận nội dung, An kiểm tra bản mẫu, còn mình tổng hợp ý kiến và trả lời tiệm. Mọi người được đề nghị sửa trước mười một giờ sáng thứ Năm để cô còn một giờ đối chiếu. Khi nhận tập tin cuối, tiệm sẽ gửi xác nhận số lượng, giá và giờ nhận. Từng người biết nhiệm vụ của mình thay vì cùng chờ người khác xác nhận.\n\nMột bạn hỏi nếu chiều thứ Năm mới phát hiện lỗi chữ thì sao. Lâm không khẳng định hoàn toàn không sửa được, cũng không bảo đảm giao đúng lịch cũ. Cô nói chỉ sau khi tiệm xác nhận giờ và phí mới thì nhóm mới làm theo lịch mới. Điều kiện ban đầu chưa tự động bao trùm bản sửa khi chưa được xác nhận. Phí sửa gấp còn chưa biết, cần hỏi trước chứ không ghi là miễn phí.\n\nSáng thứ Năm, hình đã đổi sang đen trắng, bản mẫu đạt và tác giả duyệt nội dung cuối. Lâm gửi trước trưa, nhận xác nhận bằng văn bản: năm mươi bộ, tổng một trăm nhân dân tệ, nhận lúc năm giờ thứ Sáu. Cô giữ lời gốc và nêu phạm vi cam kết trong nhóm. Trình bày chính xác giúp thấy bước tiếp theo, người chịu trách nhiệm và việc còn chưa chốt.",
        "On Monday morning, Lin contacts a print shop for Saturday's talk and asks whether fifty sets of double-sided handouts can be collected at five on Friday. The clerk promises timely ordinary black-and-white printing at two yuan per set provided the final file is confirmed before Thursday noon. Lin shortens this to a definite Friday delivery in the group chat. Others assume any submission time is acceptable. An points out that removing the deadline, file confirmation and printing method changes the promise.\n\nThat evening the author sends a new draft containing a color image and two fonts that do not display correctly at the shop. The clerk recommends a fixed-layout export, a decision on converting the image to black and white, and a printed proof. A peer claims that paying will solve everything. The clerk explains that payment does not replace file approval and no original-price promise covers urgent color printing.\n\nOn Wednesday Lin assigns content approval to the author, proof checking to An, and consolidation and shop communication to herself. Changes are due by eleven on Thursday morning, leaving an hour for checking. After accepting the final file, the shop will confirm quantity, price and collection time in writing. Each person has a task instead of waiting for someone else.\n\nAsked about a typo found on Thursday afternoon, Lin neither rules out corrections nor guarantees the old delivery time. A revised arrangement requires the shop's confirmation of new timing and charges. The original conditions do not automatically cover a replacement file. Urgent revision charges remain unknown and cannot be described as free.\n\nOn Thursday morning the black-and-white image, proof and final content are approved. Lin submits before noon and receives written confirmation of fifty sets for one hundred yuan, ready at five on Friday. She retains the exact reply and explains its scope. Accurate reporting makes responsibilities, next actions and unresolved matters visible.",
      ],
      objectives: [
        [
          "Phân biệt điều kiện đủ được hứa bằng 只要…就 và điều kiện cần bằng 只有…才.",
          "Distinguish a promised sufficient condition with 只要…就 from a necessary condition with 只有…才.",
          "区分只要就提出的充分条件与只有才限制的必要条件。",
        ],
        [
          "Giữ hạn, người xác nhận và phạm vi khi chuyển lời cam kết; không tự quyết phí chưa biết.",
          "Retain deadlines, confirmation roles and scope when reporting promises, without inventing unknown charges.",
          "转述承诺保留期限负责人范围，不擅自决定未知费用。",
        ],
      ],
      points: [
        point(
          ["Hai kiểu điều kiện", "Two kinds of condition", "两种条件关系"],
          [
            "只要A就B trình bày A là điều kiện đủ trong phạm vi lời hứa: đúng tập tin, hạn và cách in ở đây. 只有A才B nêu A cần có trước khi làm B, không hứa cứ có A thì mọi việc còn lại tự thành. Không thay hai cấu trúc cho nhau hay tách chúng khỏi phạm vi cụ thể.",
            "只要A就B presents A as sufficient within a stated scope, including this file, deadline and printing method. 只有A才B makes A necessary before B, without promising that A alone settles every other requirement. The patterns are not interchangeable and retain their contextual limits.",
            "只要A就B把A作为特定范围内足够的条件，本例还包含文件期限与打印方式。只有A才B强调没有A便不能B，不保证有A其余条件全自动满足。两种结构不能随意互换，也不能脱离具体范围。",
          ],
          [
            [
              "只要中午前确认文件，就能按时打印。",
              "Zhǐyào zhōngwǔ qián quèrèn wénjiàn, jiù néng ànshí dǎyìn.",
              "Nếu xác nhận tập tin trước trưa thì có thể in đúng giờ.",
              "Provided the file is confirmed before noon, printing can be completed on time.",
              "",
            ],
            [
              "只有店家确认新安排，我们才执行。",
              "Zhǐyǒu diànjiā quèrèn xīn ānpái, wǒmen cái zhíxíng.",
              "Chỉ khi tiệm xác nhận lịch mới, chúng tôi mới thực hiện.",
              "We proceed with the revised arrangement only when the shop confirms it.",
              "",
            ],
          ],
        ),
        point(
          [
            "Giữ nguyên phạm vi chuyển lời",
            "Retain the scope when reporting",
            "转述保留适用范围",
          ],
          [
            "肯定 có thể làm cam kết nghe vô điều kiện nếu bỏ vế hạn chế. 用‘客服说…条件是…’ giữ chủ thể và điều kiện; 目前未知 cho biết thiếu thông tin chứ không suy thành 免费 hoặc 一定不行. Sau thay đổi, yêu cầu xác nhận mới thay vì xem trả tiền là đã duyệt nội dung.",
            "肯定 can make a bounded promise sound unconditional when restrictions disappear. Reporting who spoke and the conditions preserves responsibility. 目前未知 marks missing information rather than implying free service or certain refusal. A change calls for fresh confirmation; payment is not content approval.",
            "删掉限制后，肯定可能把有限承诺说成无条件保证。客服说与条件是保留说话者和范围；目前未知说明信息不足，不等于免费或一定不行。修改后另行确认，不能把付款当作内容已经批准。",
          ],
          [
            [
              "客服说能按时完成，条件是提前确认。",
              "Kèfú shuō néng ànshí wánchéng, tiáojiàn shì tíqián quèrèn.",
              "Nhân viên nói có thể xong đúng giờ với điều kiện xác nhận trước.",
              "The clerk says it can be ready on time on condition of advance confirmation.",
              "",
            ],
            [
              "修改费目前未知，需要另行询问。",
              "Xiūgǎi fèi mùqián wèizhī, xūyào lìngxíng xúnwèn.",
              "Phí sửa hiện chưa biết, cần hỏi riêng.",
              "Revision charges are currently unknown and require a separate inquiry.",
              "",
            ],
          ],
        ),
      ],
      vocabulary: vocab(
        "承诺|chéngnuò|cam kết|promise|答应承担的事项;双面|shuāngmiàn|hai mặt|double-sided|纸张两面;最终文件|zuìzhōng wénjiàn|tập tin cuối|final file|最后确认的文件;期限|qīxiàn|thời hạn|deadline|必须完成的时间界限;样张|yàngzhāng|bản in mẫu|printed proof|用于检查的试印页;字体|zìtǐ|phông chữ|font|文字的设计形式;版式|bǎnshì|bố cục trang|page layout|页面内容排列;汇总|huìzǒng|tổng hợp|consolidate|整理集中各项信息;核对|héduì|đối chiếu|check against|比较并确认正确;领取|lǐngqǔ|nhận hàng|collect|到指定处拿取;另行|lìngxíng|thực hiện riêng|separately|另作一次处理;紧急|jǐnjí|khẩn cấp|urgent|需要迅速处理;未知|wèizhī|chưa biết|unknown|还没有确定的信息;推卸责任|tuīxiè zérèn|đùn đẩy trách nhiệm|evade responsibility|把该负责的事推给别人",
      ),
      questions: [
        choice(
          "原来的交货承诺适用于哪种情况？",
          [
            "周四中午前确认最终黑白文件",
            "周五才提交任何新稿",
            "付钱后临时彩印也必用原价",
          ],
          "周四中午前确认最终黑白文件",
          "期限、文件与打印方式共同限制原承诺，不能只保留领取日。",
        ),
        choice(
          "群里‘周五肯定拿到’造成什么误解？",
          [
            "大家以为交稿时间没有限制",
            "大家以为只需印一份",
            "大家以为店家已拒绝订单",
          ],
          "大家以为交稿时间没有限制",
          "删除条件使有限承诺听起来覆盖任何提交时间。",
        ),
        choice(
          "为什么小组的修改截止时间比店家早一小时？",
          [
            "留时间汇总核对后再提交",
            "把店家的期限改成周三",
            "保证临时彩印一定免费",
          ],
          "留时间汇总核对后再提交",
          "十一点是内部截止，中午是店家的确认期限，中间一小时用于检查。",
        ),
        choice(
          "周四下午发现错字，哪种回应符合课文？",
          [
            "询问新的费用和时间再确认",
            "保证旧条件自动覆盖所有修改",
            "不问店家就断定绝不能改",
          ],
          "询问新的费用和时间再确认",
          "未知不等于免费或拒绝；修改需要新确认。",
        ),
        choice(
          "‘只有店家确认新安排，我们才执行’强调什么？",
          [
            "店家确认是执行新安排的必要条件",
            "只要付款就不需确认",
            "未确认也必须执行新安排",
          ],
          "店家确认是执行新安排的必要条件",
          "只有才限定执行前必须满足的条件，不把付款当成确认。",
        ),
        choice(
          "最后书面确认的普通打印总价是多少？",
          ["一百元", "五十元", "两百元"],
          "一百元",
          "五十份乘每份两元；该价格不是未知的紧急修改费。",
        ),
        typing(
          "填入与‘只有’配合、表示必要条件的一个字：只有收到确认，我们____按新安排执行。",
          "才",
          "只有才表示先有必要的确认，再执行；不是把两个条件结构任意混用。",
        ),
      ],
      pronunciation: [
        pron(
          "只要提前确认，就能按时完成。",
          "Zhǐyào tíqián quèrèn, jiù néng ànshí wánchéng.",
          [
            "Gom điều kiện bắt đầu bằng 只要 nối thành nhóm rồi ngắt ở dấu phẩy; nhấn 提前确认 để hạn không bị che bởi lời hứa đúng giờ.",
            "Group the condition and pause at the comma; stress 提前确认 so the deadline is not lost beneath the delivery promise.",
            "条件部分成组，逗号处轻停，提前确认突出，不能让按时完成盖过期限。",
          ],
        ),
        pron(
          "只有收到确认，我们才按新安排执行。",
          "Zhǐyǒu shōudào quèrèn, wǒmen cái àn xīn ānpái zhíxíng.",
          [
            "Nhấn nhẹ 只有 và 才 thành cặp, không đọc như hai câu rời. 执行 là zhíxíng, giữ âm x rõ, không đổi thành sh.",
            "Give 只有 and 才 paired emphasis rather than reading disconnected sentences. In zhíxíng, keep the second syllable's x distinct from sh.",
            "只有与才成对轻强调，不读成互不相关的两句；执行的第二音节是xíng，注意x与sh不同。",
          ],
        ),
      ],
      tasks: [
        task(
          "writing",
          [
            "Viết tin xác nhận đơn: phạm vi đen trắng, hạn, ba người chịu trách nhiệm, thời gian đối chiếu và cách hỏi sửa muộn.",
            "Write an order confirmation retaining black-and-white scope, deadline, three responsibilities, checking time and a late-change inquiry.",
            "写订单确认，保留黑白范围期限三方责任核对时间与迟改询问。",
          ],
          "我们订五十份双面黑白资料，每份两元，共一百元。作者确认内容，安检查样张，我汇总并联系店家。请在周四上午十一点前提出修改，让我们留一小时核对，最终文件中午前确认。只要符合这些条件，店家答应周五五点可领取。若中午以后发现错字，不保证原时间原价仍有效，也不直接判断不能修改。只有店家确认新的费用和时间，我们才执行新安排。紧急修改费目前未知，需要另行询问，收到书面回复后再通知大家。",
          [
            "Giữ đầy đủ điều kiện, số lượng/giá đúng và việc chưa biết tách riêng.",
            "Retain all conditions, accurate quantity and price, and a separate unknown charge.",
            "条件完整，数量价格准确，未知费用单独说明。",
          ],
          [
            "Phân biệt 只要/只有 và các mốc nội bộ/tiệm, không biến lời hứa có hạn thành vô điều kiện.",
            "Distinguish 只要/只有 and internal/shop deadlines without making a bounded promise unconditional.",
            "只要只有与内外期限有区别，不把有限承诺改为无条件。",
          ],
        ),
        task(
          "speaking",
          [
            "Giải thích cho bạn vì sao trả tiền chưa đủ, rồi nêu việc cần làm trước trưa và khi sửa muộn.",
            "Explain why payment alone is insufficient, then give the steps before noon and after a late revision.",
            "向同伴解释付款为何不够，再说明中午前步骤和迟改办法。",
          ],
          "店家不是说付钱以后任何稿件都能照旧处理。原承诺是周四中午前确认最终黑白文件，五十份每份两元，周五五点领取。彩色图和字体先检查，作者批准内容，安看样张，我汇总回复。请十一点前给修改意见，让我们有一小时核对。只要按这些条件确认，就能按原订单完成。下午发现错字就另问时间和费用，不把未知说成免费，也不说一定不能改。只有收到新的确认，我们才按新安排做。我会保存书面回复，让大家知道责任和下一步。",
          [
            "Nêu nguyên nhân, trình tự, phạm vi và hướng xử lý chưa chắc.",
            "Give reasons, sequence, scope and a response to uncertainty.",
            "原因顺序范围与不确定时办法齐全。",
          ],
          [
            "Ngắt hai vế điều kiện rõ và phân biệt cam kết cũ với yêu cầu mới bằng giọng hợp tác.",
            "Separate conditional clauses and distinguish the original promise from a new request cooperatively.",
            "条件两部分清楚，合作语气区分旧承诺与新要求。",
          ],
        ),
      ],
      review: [
        [
          "Che bài rồi ghi ba giới hạn của cam kết và vì sao mốc mười một giờ khác mốc trưa.",
          "Hide the passage, recall three limits and explain why eleven differs from noon.",
          "遮住课文回忆三项限制，解释十一点与中午不同。",
        ],
        [
          "Đặt một câu 只要…就 và một câu 只有…才, giải thích điều kiện đủ/cần mà không đổi vị trí.",
          "Create one 只要…就 and one 只有…才 sentence and explain sufficient versus necessary conditions.",
          "各写只要就与只有才一句，解释足够条件和必要条件。",
        ],
      ],
    },
    {
      title: [
        "Câu chuyện đổi khi biết điều gì?",
        "What new knowledge changes the story?",
        "知道什么以后故事变了",
      ],
      text: "为旧物展写说明时，阿宁找到一张寄给母亲的明信片。卡上画着山路，落款是舅舅，写着今年可能不回来。母亲记得，那年家里等他参加外婆的生日，没见到人。阿宁起初把说明写成舅舅不愿参加家庭聚会；母亲说，她当时也这样想，但记忆不能证明对方的理由。\n\n整理第二个盒子时，阿宁发现舅舅的短日记：生日之前一周，他已买好车票；出发当天，山路因大雨关闭，车站通知旅客改期。日记最后写，我想打电话，可是家里的号码已经换了。盒子里还有未使用的票，日期与日记相符。这些材料说明他计划回来，不能直接说明他后来做过哪些联系。\n\n阿宁问，那明信片不是早就告诉大家他不回来了吗？母亲让她看邮戳。卡片是在道路关闭之后寄出的，比生日晚三天才到。原来母亲记住了卡片上的话，却把收卡与生日的先后顺序记反。直到核对日期，阿宁才发现，自己把后来知道的消息放进了当时的等待。\n\n她重新采访母亲。母亲说，那天失望是真的，后来也很少谈这件事，但她不再把失望当作舅舅不在乎的证据。阿宁在说明里保留这段感受，同时分开写购票、道路关闭、寄卡和收到卡的时间。没有记录的通话或再次购票，她写成尚未找到材料，而不是一定没有发生。\n\n展出前，同伴建议删掉原来的误会，免得故事显得不够漂亮。阿宁没有接受。她写明最初的判断怎样形成，又怎样被新材料修正；明信片与日记都是家中保存的材料，不是能解释所有内心的答案。观众可以看到一句话的意义如何随时间信息改变，也能分清经历者当时的感受与叙述者后来得到的知识。",
      translation: [
        "Khi viết chú thích cho triển lãm đồ vật cũ, A Ninh tìm được một bưu thiếp gửi mẹ. Trên thiếp vẽ đường núi, ký tên cậu và viết năm nay có thể không về. Mẹ nhớ năm ấy nhà đợi cậu dự sinh nhật bà ngoại nhưng cuối cùng không gặp. Ban đầu A Ninh viết cậu không muốn dự họp gia đình. Mẹ nói mình khi đó cũng nghĩ vậy, nhưng ký ức không chứng minh được lý do của người khác.\n\nTrong hộp thứ hai, A Ninh thấy nhật ký ngắn: một tuần trước sinh nhật, cậu đã mua vé; ngày khởi hành, đường núi đóng vì mưa lớn và nhà ga báo khách đổi lịch. Cuối nhật ký ghi cậu muốn gọi điện nhưng nhà đã đổi số. Hộp còn vé chưa sử dụng có ngày phù hợp. Tài liệu cho thấy cậu dự định về, không trực tiếp cho biết sau đó cậu đã liên hệ bằng những cách nào.\n\nA Ninh hỏi chẳng phải bưu thiếp đã báo trước là không về sao. Mẹ bảo xem dấu bưu điện: thiếp gửi sau lúc đường đóng, đến ba ngày sau sinh nhật. Hóa ra mẹ nhớ câu trên thiếp nhưng đảo thứ tự nhận thiếp và sinh nhật. Chỉ khi đối chiếu ngày, A Ninh mới nhận ra mình đặt thông tin biết sau này vào thời gian mọi người còn đang chờ.\n\nCô phỏng vấn mẹ lại. Mẹ nói thất vọng ngày đó là thật, về sau hiếm nhắc chuyện ấy, nhưng không còn coi cảm giác đó là bằng chứng cậu không quan tâm. A Ninh giữ cảm xúc trong chú thích, đồng thời tách thời điểm mua vé, đóng đường, gửi và nhận thiếp. Với cuộc gọi hay lần mua vé khác không có ghi chép, cô viết chưa tìm thấy tài liệu thay vì chắc chắn chưa xảy ra.\n\nTrước triển lãm, bạn đề nghị xóa hiểu lầm để câu chuyện đẹp hơn. A Ninh từ chối. Cô kể phán đoán đầu hình thành và được tài liệu mới sửa thế nào. Thiếp và nhật ký là đồ gia đình lưu lại, không phải đáp án cho mọi nội tâm. Người xem phân biệt cảm giác lúc trải qua sự việc với kiến thức người kể có được sau đó.",
        "While writing a label for the old-objects exhibition, A Ning finds a postcard addressed to her mother. It shows a mountain road, is signed by her uncle and says he may not return that year. Her mother remembers expecting him for her grandmother's birthday and not seeing him. A Ning initially writes that he did not want to attend the family gathering. Her mother admits thinking the same then, but memory cannot establish his reasons.\n\nIn another box A Ning finds a short diary. Her uncle bought a ticket a week before the birthday. On departure day heavy rain closed the mountain road and the station told passengers to reschedule. He wrote that he wanted to call but the family's number had changed. An unused ticket matches the diary's date. These materials show an intention to return, not every subsequent attempt at contact.\n\nA Ning asks whether the postcard had already warned the family. Her mother points to the postmark: it was sent after the road closure and arrived three days after the birthday. Her mother retained its words but reversed receipt and birthday in memory. Only after checking dates does A Ning realize she has inserted later knowledge into the family's earlier wait.\n\nInterviewed again, her mother says the disappointment was real and rarely discussed afterwards, but no longer treats it as proof that her brother did not care. A Ning keeps the feeling while separately recording ticket purchase, road closure, posting and receipt. Missing records of calls or another ticket become materials not yet found, rather than events that certainly never happened.\n\nA peer suggests deleting the misunderstanding to improve the story. A Ning instead shows how a judgment formed and changed. Family postcards and diaries do not explain every inner motive. Visitors can distinguish feelings during events from knowledge the narrator acquired later.",
      ],
      objectives: [
        [
          "Sắp xếp trình tự sự kiện và trình tự biết tin, dùng 直到…才 để chỉ điểm thay đổi hiểu biết.",
          "Order events separately from acquiring information and use 直到…才 for a change in understanding.",
          "区分事件顺序与得知顺序，用直到才表示理解变化的时间点。",
        ],
        [
          "Giữ cảm xúc thật nhưng không xem nó là bằng chứng động cơ, giới hạn 原来 theo tài liệu.",
          "Preserve genuine feelings without treating them as motive evidence and bound 原来 by the materials.",
          "保留真实感受但不当作动机证据，原来的发现受材料限制。",
        ],
      ],
      points: [
        point(
          [
            "Thời gian xảy ra và thời gian biết",
            "Event time and knowledge time",
            "发生时间与得知时间",
          ],
          [
            "起初 nêu nhận định đầu, 直到A才B nhấn chỉ đến mốc A mới có B: đối chiếu ngày rồi mới hiểu sai thứ tự. Không đổi thành mua vé sau sinh nhật; đó là sự kiện khác. 原来 đưa phát hiện sửa nhận thức trước, không phải quyền khẳng định mọi điều về nội tâm.",
            "起初 introduces an initial view. 直到A才B emphasizes that B happens only when A is reached: checking dates leads to recognizing the reversed order. It does not move ticket purchase after the birthday. 原来 introduces a discovery that revises understanding, without licensing claims about every motive.",
            "起初介绍最早判断，直到A才B强调到了A才出现B，本例核对日期后才发现顺序错了。这不改变买票本身的发生时间。原来引出修正认识的发现，不让叙述者自动知道所有内心。",
          ],
          [
            [
              "直到核对邮戳，她才发现卡片晚到了。",
              "Zhídào héduì yóuchuō, tā cái fāxiàn kǎpiàn wǎn dào le.",
              "Chỉ đến khi đối chiếu dấu bưu điện, cô mới phát hiện thiếp đến muộn.",
              "Only after checking the postmark did she discover the card arrived late.",
              "",
            ],
            [
              "原来我们把两件事的顺序记反了。",
              "Yuánlái wǒmen bǎ liǎng jiàn shì de shùnxù jì fǎn le.",
              "Hóa ra chúng ta nhớ ngược thứ tự hai việc.",
              "It turns out we remembered the two events in reverse order.",
              "",
            ],
          ],
        ),
        point(
          [
            "Chứng cứ, cảm giác và điều chưa biết",
            "Evidence, feeling and uncertainty",
            "证据感受与未知",
          ],
          [
            "‘失望是真的，但不能证明他不在乎’ công nhận cảm xúc rồi giới hạn suy luận, không nói người mẹ phải hết buồn. ‘尚未找到材料’ nêu tình trạng tra cứu; 一定没有发生 lại kết luận về sự kiện. Giữ nguồn cùng phạm vi, đừng dùng 日记 ghi muốn gọi để nói đã gọi thành công.",
            "失望是真的，但不能证明他不在乎 acknowledges feeling while limiting inference, without demanding that sadness disappear. 尚未找到材料 describes the search; 一定没有发生 asserts an event's absence. A diary about wanting to call does not establish a successful call. Keep source and scope together.",
            "失望是真的但不能证明他不在乎，先承认感受再限制推论，不要求难过立刻消失。尚未找到材料说的是查找状态，一定没有发生则断定事件不存在。日记写想打电话不能证明已经打通，要保留来源与范围。",
          ],
          [
            [
              "失望是真的，却不是他不在乎的证据。",
              "Shīwàng shì zhēn de, què bú shì tā bú zàihu de zhèngjù.",
              "Thất vọng là thật, nhưng không là bằng chứng cậu không quan tâm.",
              "The disappointment is real, but is not evidence that he did not care.",
              "",
            ],
            [
              "我们尚未找到通话记录，不能说一定没联系。",
              "Wǒmen shàngwèi zhǎodào tōnghuà jìlù, bù néng shuō yídìng méi liánxì.",
              "Chưa tìm thấy ghi chép cuộc gọi, không thể nói chắc chưa liên hệ.",
              "We have not found call records and cannot claim there was certainly no contact.",
              "",
            ],
          ],
        ),
      ],
      vocabulary: vocab(
        "明信片|míngxìnpiàn|bưu thiếp|postcard|可邮寄的图文卡片;落款|luòkuǎn|chữ ký cuối|signature at the end|文末署名;舅舅|jiùjiu|cậu|maternal uncle|母亲的兄弟;聚会|jùhuì|cuộc họp mặt|gathering|多人相聚活动;邮戳|yóuchuō|dấu bưu điện|postmark|邮局盖的日期地点标记;改期|gǎiqī|đổi ngày|reschedule|更改原定日期;相符|xiāngfú|khớp nhau|match|互相一致;顺序|shùnxù|trình tự|sequence|先后次序;记反|jì fǎn|nhớ ngược|remember in reverse|把先后等记颠倒;当时|dāngshí|lúc đó|at that time|事情发生的时候;尚未|shàngwèi|vẫn chưa|not yet|到现在还没有;内心|nèixīn|nội tâm|inner thoughts|心里的感受想法;叙述者|xùshùzhě|người kể|narrator|讲述事件的人;修正|xiūzhèng|chỉnh lại|revise|依据新信息改正",
      ),
      questions: [
        choice(
          "日记与车票支持哪项判断？",
          ["舅舅曾计划回来", "舅舅已打通电话", "舅舅从未关心家人"],
          "舅舅曾计划回来",
          "购票和对应日期支持计划；未使用的票不证明到达，也不说明所有联系。",
        ),
        choice(
          "明信片何时到达母亲手中？",
          ["生日后三天", "生日前一周", "道路关闭前一天"],
          "生日后三天",
          "收到日期与卡上内容分开，晚到的信息不能放回生日当天的等待。",
        ),
        choice(
          "阿宁最初说明的主要问题是什么？",
          [
            "把缺席与失望直接解释成不愿参加",
            "把明信片画成彩色山路",
            "承认母亲确实等过舅舅",
          ],
          "把缺席与失望直接解释成不愿参加",
          "缺席和感受本身真实，但未证明动机；新材料支持另一解释。",
        ),
        choice(
          "‘直到核对日期，阿宁才发现’强调什么？",
          [
            "理解在核对以后发生变化",
            "买票在核对以后才发生",
            "生日因核对而推迟",
          ],
          "理解在核对以后发生变化",
          "才标记认识变化的时间，不改变历史事件发生时间。",
        ),
        choice(
          "没有找到通话记录，应怎样表述？",
          ["尚未找到材料", "一定没有联系过", "已经证实通话成功"],
          "尚未找到材料",
          "查找状态不同于事件存在与否，日记中想打也不等于已经打通。",
        ),
        choice(
          "为什么保留最初的误会而不是删掉？",
          [
            "让观众看到判断形成与修正的过程",
            "为了坚持舅舅一定不在乎",
            "为了证明家中材料解释所有内心",
          ],
          "让观众看到判断形成与修正的过程",
          "新说明保留感受与发现过程，也限制材料能解释的范围。",
        ),
        typing(
          "填入两字表示新发现修正先前认识：____，卡片是在道路关闭之后寄出的。",
          "原来",
          "原来引出后来发现的情况，修正早先判断，不凭它扩展到未知内心。",
        ),
      ],
      pronunciation: [
        pron(
          "直到核对日期，她才发现顺序记反了。",
          "Zhídào héduì rìqī, tā cái fāxiàn shùnxù jì fǎn le.",
          [
            "Ngắt sau 日期, nhấn 才 và 记反 để nổi bật thời điểm hiểu lại. 直到 đọc zhídào, giữ âm đầu cuốn lưỡi zh khác z.",
            "Pause after 日期 and emphasize 才 and 记反 to foreground the revised understanding. In zhídào, keep the initial retroflex zh distinct from z.",
            "日期后停顿，才与记反突出认识变化；直到的zh与z区分，不把发生时间读成得知时间。",
          ],
        ),
        pron(
          "失望是真的，但不能证明他不在乎。",
          "Shīwàng shì zhēn de, dàn bù néng zhèngmíng tā bú zàihu.",
          [
            "Giữ phần công nhận cảm xúc có trọng âm trước 但, sau đó nói giới hạn bình tĩnh. 不在乎 đọc bú zàihu vì 不 đứng trước thanh bốn.",
            "Give the acknowledgement weight before 但, then state the limit calmly. In 不在乎, pronounce 不 as bú before fourth-tone zài.",
            "但前承认感受有重音，后面平静说限制；不在乎中的不读bú，因为后面在是四声。",
          ],
        ),
      ],
      tasks: [
        task(
          "writing",
          [
            "Viết chú thích triển lãm có trình tự mua vé/đóng đường/gửi/nhận thiếp, nhận định đầu và điều mới sửa nó; giữ cảm xúc và việc chưa biết.",
            "Write an exhibition label with ticket, closure, posting and receipt order, an initial judgment and its revision, while retaining feeling and uncertainty.",
            "写展品说明，列买票封路寄收卡顺序、最初判断与修正，保留感受和未知。",
          ],
          "起初，我们把舅舅缺席理解为不愿参加聚会。新找到的日记和车票显示，他生日前一周已计划回来，出发当天却因大雨封路改期。明信片在封路后寄出，生日后三天才收到。直到核对邮戳，我们才发现自己把后来消息放进当时的等待。母亲的失望是真的，却不是舅舅不在乎的证据。尚未找到通话或再次购票的材料，不等于一定没有发生。说明保留误会形成与修正，也提醒观众家庭记录不能解释每个人全部内心。",
          [
            "Trình tự và phạm vi chứng cứ đúng, giữ cảm xúc cùng điều chưa biết.",
            "Keep sequence and evidence scope accurate while retaining feeling and uncertainty.",
            "顺序与证据范围正确，保留感受与未知。",
          ],
          [
            "Dùng 起初/直到…才/却/尚未 để nối các tầng kiến thức, không biến thiếu ghi chép thành phủ định tuyệt đối.",
            "Link knowledge stages with 起初/直到…才/却/尚未 without converting absent records into absolute denial.",
            "用起初直到才却尚未连接认识层次，不把缺记录变成绝对否定。",
          ],
        ),
        task(
          "speaking",
          [
            "Kể lại cho người muốn xóa hiểu lầm: vì sao giữ quá trình đổi nhận định, điều nhật ký chứng minh và điều nó không chứng minh.",
            "Explain to someone wanting the misunderstanding removed why the change of judgment matters and what the diary proves and does not prove.",
            "向想删掉误会的人解释为何保留判断变化，以及日记能证明和不能证明什么。",
          ],
          "我想保留最初的误会，因为观众能看到我们怎样改变判断。母亲当时等不到人很失望，这个感受不需要否认，但不能直接证明舅舅不在乎。日记和车票说明他计划回来，道路关闭打乱了安排。卡片后来才到，我们不能把那句话放进生日当天。直到核对日期，我才发现先后顺序错了。日记写想打电话不等于已打通，也没有材料证明每次后来联系。原来故事比最初理解复杂，所以说明要区分经历时感受、后来知识和目前未知。",
          [
            "Giữ câu chuyện đủ rõ, công nhận cảm xúc và nêu chứng cứ trong giới hạn.",
            "Keep the story understandable, acknowledge feeling and report bounded evidence.",
            "故事清楚，承认感受，证据不超范围。",
          ],
          [
            "Dùng nhịp để tách lúc xảy ra/lúc biết tin, giọng không quy tội hoặc phủ nhận cảm xúc.",
            "Use phrasing to separate event and knowledge time without blame or dismissal of feeling.",
            "节奏区分发生与得知时间，不指责也不否认感受。",
          ],
        ),
      ],
      review: [
        [
          "Không xem bài, dựng bốn mốc sự kiện và mốc nhận ra thứ tự sai; nói hai thứ không thể kết luận từ nhật ký.",
          "Without the passage, reconstruct four event stages and the discovery, then state two conclusions the diary cannot support.",
          "不看课文重建四项事件与发现时点，再说日记不能支持的两个结论。",
        ],
        [
          "Sửa câu ‘không có ghi chép nên chắc chắn không xảy ra’ thành câu giới hạn; dùng 直到…才 kể một lần bạn hiểu lại chuyện.",
          "Bound a claim that missing records prove nothing happened; use 直到…才 for a personal revision of understanding.",
          "把没有记录所以一定没发生改为有限判断，用直到才讲一次重新理解。",
        ],
      ],
    },
    {
      title: [
        "Kinh nghiệm và lời hứa trong thư ứng tuyển",
        "Experience and promises in an application",
        "申请信里的经历与承诺",
      ],
      text: "博物馆招募八周的周六上午导览助理，要求清楚介绍展品、与同伴合作并说明可用时间，欢迎活动经验，却不要求独立主持大型活动。林月想申请，写了我独立组织过两次大型活动。安看过记录，知道她负责社区读者登记，其他人负责现场安排，提醒说法超出职责。\n\n林月担心协助显得能力弱。安说，具体贡献比漂亮头衔有用。她们改成：我曾协助登记读者，不仅记录人数，还整理常见问题，方便同伴准备说明。两次活动的登记表和问题清单确实存在。这说明她做过什么，不证明她独自解决所有现场问题，也不证明能讲解每件展品。\n\n接着她练习介绍熟悉展品，能说清基本用途，但有些背景问题还答不出。申请信写愿意提前阅读资料并参加培训，不说已掌握全部知识。她附介绍样稿，请负责人指出需补充处。愿意学习是未来态度，曾经完成是过去经历，两者不能混成同一证据。\n\n八个周六中两周可能考试，学校尚未公布时间。林月列出已确认的六周，询问另两周能否换班，不填每周都能参加。安提醒，询问不是负责人同意；如果连续八周是不可变条件，她须接受目前尚未符合，不隐瞒缺席风险。\n\n最后信保留岗位兴趣、真实经历、样稿和时间边界。负责人回复先看样稿再安排面谈，未承诺录用或换班。林月把回复与申请存好，继续准备。她发现，有分寸不是自我否定：对方看见已有贡献，双方知道还需核对什么，避免合作开始才发现承诺无法做到。",
      translation: [
        "Bảo tàng tuyển trợ lý hướng dẫn vào sáng thứ Bảy trong tám tuần. Thông báo yêu cầu giới thiệu hiện vật rõ ràng, phối hợp với đồng đội và nêu thời gian có thể tham gia. Kinh nghiệm hoạt động được hoan nghênh, nhưng không đòi từng tự chủ trì sự kiện lớn. Lâm Nguyệt muốn ứng tuyển, ban đầu viết mình đã độc lập tổ chức hai hoạt động lớn. An xem hồ sơ và biết cô phụ trách đăng ký độc giả ở hoạt động cộng đồng, người khác lo bố trí tại chỗ; cách viết ấy vượt quá trách nhiệm thực tế.\n\nLâm lo chữ hỗ trợ khiến năng lực có vẻ yếu. An nói đóng góp cụ thể hữu ích hơn chức danh đẹp. Họ sửa thành cô từng hỗ trợ đăng ký độc giả, không chỉ ghi số người mà còn tổng hợp câu hỏi thường gặp để đồng đội chuẩn bị giải thích. Hồ sơ thật có phiếu đăng ký và danh sách câu hỏi của hai hoạt động. Chúng cho biết cô đã làm gì, không chứng minh cô tự giải quyết mọi vấn đề tại chỗ hoặc giải thích được mọi hiện vật.\n\nCô tập giới thiệu một hiện vật quen thuộc, nói rõ công dụng cơ bản nhưng chưa trả lời được một số câu hỏi về bối cảnh. Thư viết cô sẵn sàng đọc tài liệu trước và dự đào tạo, không viết đã nắm toàn bộ kiến thức. Cô gửi bản giới thiệu mẫu và nhờ người phụ trách chỉ phần cần bổ sung. Sẵn sàng học là thái độ hướng tới tương lai, từng hoàn thành là kinh nghiệm quá khứ; không thể gộp chúng thành cùng một bằng chứng.\n\nTrong tám thứ Bảy có hai tuần có thể thi, trường chưa công bố ngày cụ thể. Lâm liệt kê sáu tuần đã xác nhận và hỏi hai tuần kia có đổi ca được không, thay vì ghi tuần nào cũng tham gia được. An nhắc câu hỏi chưa là sự đồng ý. Nếu đủ tám tuần liên tục là điều kiện không thể thay đổi, cô phải thừa nhận hiện chưa đáp ứng, không giấu rủi ro vắng mặt.\n\nThư cuối giữ sự quan tâm tới vị trí, kinh nghiệm thật, bản mẫu và giới hạn thời gian. Người phụ trách nói xem bản mẫu rồi sắp phỏng vấn, chưa hứa nhận hoặc đổi ca. Lâm lưu cả hai thư và tiếp tục chuẩn bị. Cách nói đúng mức thể hiện đóng góp đã có và việc cần đối chiếu, tránh bắt đầu hợp tác mới thấy không thực hiện được lời hứa.",
        "The museum seeks a Saturday-morning guiding assistant for eight weeks. Its notice asks for clear exhibit explanations, teamwork and available dates. Event experience is welcome, but independent leadership of large events is not required. Lin first writes that she independently organized two large events. An has seen her records: Lin handled reader registration at community events while others managed on-site arrangements. The statement exceeds her actual responsibility.\n\nLin worries that describing assistance sounds weak. An says specific contributions are more useful than impressive titles. They rewrite the experience: Lin previously assisted with registration, not only counting readers but also organizing common questions so teammates could prepare explanations. Records include registration sheets and question lists from two events. These show her tasks, not independent resolution of every problem or knowledge of every exhibit.\n\nPractising an explanation of a familiar exhibit, Lin can describe its basic use but not answer some background questions. Her application offers to read materials and attend training rather than claiming complete knowledge. She attaches a sample explanation and requests advice on gaps. Willingness to learn concerns future attitude; completed work is past experience. They are different evidence.\n\nTwo Saturdays may coincide with examinations whose dates are not yet published. Lin lists six confirmed weeks and asks whether shifts in the other two could change instead of claiming universal availability. A question is not approval. If eight consecutive weeks are nonnegotiable, she must acknowledge that she does not currently meet the requirement rather than conceal possible absence.\n\nThe final letter retains interest, actual experience, the sample and time limits. The coordinator will review the sample before arranging an interview, promising neither appointment nor shift changes. Lin keeps both letters and continues preparing. Calibrated language makes existing contributions and unresolved checks visible before cooperation begins.",
      ],
      objectives: [
        [
          "Nêu hành động đã làm bằng 曾/负责/协助 với phạm vi trách nhiệm đúng.",
          "Report completed actions with 曾/负责/协助 while preserving responsibility scope.",
          "用曾负责协助报告做过的行动，保持职责范围准确。",
        ],
        [
          "Phân biệt kinh nghiệm, thái độ học và thời gian đã xác nhận trong thư lịch sự.",
          "Distinguish experience, learning willingness and confirmed availability in courteous correspondence.",
          "在礼貌书信中区分经历学习态度和已确认的可用时间。",
        ],
      ],
      points: [
        point(
          [
            "Động từ xác định trách nhiệm",
            "Verbs define responsibility",
            "动词说明责任范围",
          ],
          [
            "曾/曾经 đặt hành động trong kinh nghiệm quá khứ nhưng không tự chứng minh kết quả. 负责登记 nêu phần mình chịu trách nhiệm, 协助登记 nêu vai trò hỗ trợ; 独立组织扩大 thành tự tổ chức. Chọn động từ theo hồ sơ và tách việc đã làm khỏi năng lực chưa kiểm tra.",
            "曾/曾经 places an action in past experience without proving outcomes by itself. 负责登记 identifies a responsibility, 协助登记 a supporting role, and 独立组织 expands the claim to independent organization. Choose verbs supported by records and separate performed tasks from untested abilities.",
            "曾曾经把行动放在过去经历中，本身不证明效果。负责登记说明负责哪一部分，协助登记说明帮助角色，独立组织扩大到独自安排活动。按记录选择动词，不把做过某项任务当作所有能力已获验证。",
          ],
          [
            [
              "我曾协助登记读者并整理常见问题。",
              "Wǒ céng xiézhù dēngjì dúzhě bìng zhěnglǐ chángjiàn wèntí.",
              "Tôi từng hỗ trợ đăng ký độc giả và tổng hợp câu hỏi thường gặp.",
              "I previously assisted with reader registration and organized common questions.",
              "",
            ],
            [
              "我负责登记，其他同伴负责现场安排。",
              "Wǒ fùzé dēngjì, qítā tóngbàn fùzé xiànchǎng ānpái.",
              "Tôi phụ trách đăng ký; các bạn khác lo bố trí tại chỗ.",
              "I handled registration; other teammates managed on-site arrangements.",
              "",
            ],
          ],
        ),
        point(
          [
            "Thêm đóng góp, không thêm chứng cứ giả",
            "Add contributions, not invented evidence",
            "增加贡献不增加虚假证据",
          ],
          [
            "不仅A还B bổ sung hai hành động cùng vai trò: ghi số và tổng hợp câu hỏi. Không dùng nó để biến hỗ trợ thành lãnh đạo. 愿意 đọc tài liệu là thái độ tương lai; 尚未确认 nêu thời gian chưa chốt. 请问是否能换班 là yêu cầu lịch sự, không thay cho 已获同意.",
            "不仅A还B adds two contributions within the same role: counting and organizing questions. It does not turn assistance into leadership. 愿意 expresses a future attitude, 尚未确认 marks unsettled dates, and 请问是否能换班 asks politely rather than reporting approval already granted.",
            "不仅A还B增加同一角色中的两项贡献，记录人数与整理问题不让协助变成领导。愿意读资料是未来态度，尚未确认说明日期未定。请问是否能换班提出礼貌请求，不等于已经得到同意。",
          ],
          [
            [
              "我不仅记录人数，还整理常见问题。",
              "Wǒ bùjǐn jìlù rénshù, hái zhěnglǐ chángjiàn wèntí.",
              "Tôi không chỉ ghi số người mà còn tổng hợp câu hỏi thường gặp.",
              "I not only recorded attendance but also organized common questions.",
              "",
            ],
            [
              "另两周尚未确认，请问能否换班？",
              "Lìng liǎng zhōu shàngwèi quèrèn, qǐngwèn néngfǒu huàn bān?",
              "Hai tuần còn lại chưa chốt; xin hỏi có thể đổi ca không?",
              "The other two weeks are unconfirmed; may I ask whether shifts can be changed?",
              "",
            ],
          ],
        ),
      ],
      vocabulary: vocab(
        "招募|zhāomù|tuyển người tham gia|recruit|公开寻找参加者;岗位|gǎngwèi|vị trí công việc|position|工作中的职责位置;导览|dǎolǎn|hướng dẫn tham quan|guided tour|带人观看并介绍;经历|jīnglì|kinh nghiệm trải qua|experience|过去参与的事情;协助|xiézhù|hỗ trợ|assist|帮助别人完成工作;独立|dúlì|độc lập|independently|不依靠别人完成;职责|zhízé|trách nhiệm|responsibility|应负责的任务范围;头衔|tóuxián|chức danh|title|身份职务的名称;贡献|gòngxiàn|đóng góp|contribution|为共同目标提供的工作;样稿|yànggǎo|bản mẫu|sample draft|供查看的内容示例;培训|péixùn|đào tạo|training|有安排的学习练习;换班|huàn bān|đổi ca|change shifts|改变值班安排;缺席|quēxí|vắng mặt|absence|未到场参加;录用|lùyòng|nhận vào làm|appoint|决定接受申请者",
      ),
      questions: [
        choice(
          "哪句话符合林月实际的活动职责？",
          [
            "协助登记读者并整理问题",
            "独立组织全部大型活动",
            "独自解决所有现场问题",
          ],
          "协助登记读者并整理问题",
          "登记表和问题清单支持具体贡献，其他人承担现场安排。",
        ),
        choice(
          "公告是否要求曾独立主持大型活动？",
          ["没有，这是被扩大后的说法", "要求至少主持八次", "只录用活动负责人"],
          "没有，这是被扩大后的说法",
          "公告欢迎经验，但列出的是清楚介绍、合作和可用时间。",
        ),
        choice(
          "附上介绍样稿主要有什么作用？",
          [
            "让负责人查看表现并指出缺口",
            "自动证明掌握每件展品",
            "代替所有时间确认",
          ],
          "让负责人查看表现并指出缺口",
          "样稿给出具体表现供查看，不等于全面能力或可用日期的证明。",
        ),
        choice(
          "‘愿意提前阅读资料’属于什么？",
          ["未来学习态度", "已掌握全部知识的证明", "换班已经同意的回复"],
          "未来学习态度",
          "愿意是态度和意向，不能改写成曾经完成或全部掌握。",
        ),
        choice(
          "时间安排中已经确认的是哪部分？",
          ["六周，另两周尚需核对", "全部八周都无条件可用", "只有两周可以参加"],
          "六周，另两周尚需核对",
          "两周可能考试而日期未公布；请求换班未获同意。",
        ),
        choice(
          "负责人回复目前承诺了什么？",
          ["先看样稿，再安排面谈", "保证录用并允许换班", "不必看样稿就录用"],
          "先看样稿，再安排面谈",
          "回复只说明接下来的流程，没有扩大为录用或换班批准。",
        ),
        typing(
          "用课文改后的经历中的两字填空，说明帮助而非独立领导：我曾____登记读者。",
          "协助",
          "协助保留支持角色，独立组织会扩大实际职责。",
        ),
      ],
      pronunciation: [
        pron(
          "我不仅记录人数，还整理常见问题。",
          "Wǒ bùjǐn jìlù rénshù, hái zhěnglǐ chángjiàn wèntí.",
          [
            "Đọc hai đóng góp thành hai nhóm, ngắt trước 还; 不仅 đọc bùjǐn vì 不 đứng trước thanh ba, không đổi thành bú.",
            "Read the contributions in two groups, pausing before 还. In bùjǐn, 不 stays bù before third-tone jǐn rather than becoming bú.",
            "两项贡献成组，还前轻停；不仅中的不读bù，因为后面仅是三声，不在这里读bú。",
          ],
        ),
        pron(
          "另两周尚未确认，请问能否换班？",
          "Lìng liǎng zhōu shàngwèi quèrèn, qǐngwèn néngfǒu huàn bān?",
          [
            "Đọc giới hạn thời gian rõ trước khi hỏi lịch sự; giữ 另两周 và 尚未确认 nghe được, không nói nhỏ để che phần chưa chốt.",
            "Make the availability limit audible before the polite question; do not soften 另两周 or 尚未确认 until the unresolved dates disappear.",
            "时间边界读清再礼貌询问，不把另两周尚未确认读得过轻，避免听者误以为八周都已确定。",
          ],
        ),
      ],
      tasks: [
        task(
          "writing",
          [
            "Viết thư ứng tuyển trợ lý: hai đóng góp có hồ sơ, giới hạn kiến thức, cách chuẩn bị, sáu tuần đã chốt và câu hỏi hai tuần còn lại.",
            "Write an assistant application with two recorded contributions, knowledge limits, preparation, six confirmed weeks and a question about the other two.",
            "写助理申请，包含两项有记录贡献、知识边界、准备、六周确认时间与另两周询问。",
          ],
          "您好，我对导览助理岗位感兴趣。我曾协助社区活动登记，不仅记录人数，还整理常见问题，登记表与问题清单可供查看。现场安排由其他同伴负责，不能说我独立组织了全部活动。我能介绍熟悉展品的基本用途，背景知识仍需补充，愿意提前读资料并参加培训，附上介绍样稿请您指点。八周中六周已确认，另两周可能考试，日期尚未公布，请问能否换班？如果连续八周不能改变，我会说明目前尚未符合，不隐瞒时间限制。",
          [
            "Kinh nghiệm, hồ sơ, việc cần học và lịch đúng phạm vi; không tự coi câu hỏi là phê duyệt.",
            "Bound experience, evidence, learning needs and dates without treating an inquiry as approval.",
            "经历证据学习需要与日期范围准确，不把询问当批准。",
          ],
          [
            "Dùng 曾/协助/不仅…还/愿意/尚未 theo thời gian và vai trò, giữ giọng lịch sự.",
            "Use 曾/协助/不仅…还/愿意/尚未 according to time and role in a courteous register.",
            "曾协助不仅还愿意尚未符合时间角色，书信语气礼貌。",
          ],
        ),
        task(
          "speaking",
          [
            "Giải thích với bạn muốn viết quá kinh nghiệm: giữ đóng góp cụ thể, phân biệt thái độ và chứng cứ, nói cách hỏi lịch chưa chốt.",
            "Explain to a peer wanting to exaggerate experience how to retain specific contributions, distinguish attitude from evidence and ask about dates.",
            "向想夸大经历的同伴解释，保留具体贡献，区分态度证据并询问未定日期。",
          ],
          "写协助不是说你没有能力，而是把真实贡献讲清楚。你曾登记读者，还整理常见问题，这两项有表格和清单，值得写出来。其他人负责现场安排，就不能改成你独立组织全部活动。愿意阅读和培训是未来态度，不等于已经掌握每件展品；给样稿让负责人具体查看更合适。时间也一样，六周确认就写六周，另两周可能考试就说明并询问。提问不代表换班已批准，回复也没有保证录用。这样双方知道下一步，不会合作后才发现承诺做不到。",
          [
            "Nêu đóng góp thật, việc còn thiếu và hành động tiếp theo thay vì tự phủ nhận năng lực.",
            "Give genuine contributions, gaps and next actions without denying all ability.",
            "真实贡献缺口与下一步齐全，不把限制作全盘否定。",
          ],
          [
            "Tách quá khứ/ý định và trách nhiệm, nhấn giới hạn với giọng hợp tác.",
            "Separate past experience, intention and responsibility, stressing limits cooperatively.",
            "区分经历意向职责，合作语气强调边界。",
          ],
        ),
      ],
      review: [
        [
          "Che bài và sửa lời ‘tôi độc lập tổ chức’ theo trách nhiệm thật; nêu hai điều hồ sơ chưa chứng minh.",
          "Hide the text and correct the independent-organization claim; recall two things the records do not establish.",
          "遮住课文按职责修正独立组织，说出记录未证明的两点。",
        ],
        [
          "Viết ba câu tách đã làm/sẵn sàng học/chưa chốt lịch; dùng 不仅…还 thêm hai đóng góp cùng phạm vi.",
          "Write separate experience, willingness and availability sentences; add two bounded contributions with 不仅…还.",
          "分写经历愿意学习与未定日期，用不仅还增加同一范围两项贡献。",
        ],
      ],
    },
    {
      title: [
        "Ngôn ngữ hình ảnh và góc nhìn",
        "Imagery and point of view",
        "比喻与观看的角度",
      ],
      text: "回乡时，阿宁走进改造后的车站。旧木窗换成电子屏，门口有新雨棚，候车椅也多了。母亲年轻时常在这里送家人出门，阿宁小时候跟着她数墙上旧钟的声音。钟已移到展柜，旁边放着一张老照片。她在随笔里写，车站仿佛换了一种说话方式，旧钟像一张被留下的照片。\n\n朋友读后说，这两句太抽象，车站又不会说话。阿宁解释，电子屏和广播把信息送得更快，过去人们常到木窗前问工作人员。她把传递消息的方式比作说话，不是说建筑真的有声音；旧钟仍在那里，却主要让人回想过去，所以与照片相比。比喻需要连接看得见的细节，不能只靠漂亮词。\n\n她还写了两个观察：一位年轻乘客很快找到站台，一位老人几次回头寻找旧入口。母亲提醒，两人不能代表所有年龄的人。阿宁没写年轻人都喜欢新站、老人都不喜欢，而是保留动作，让读者看到同一地方的不同用法，也说明还没问他们的感受。\n\n初稿结尾是旧车站已经死了。朋友认为这很有力量，母亲却说，这句话抹掉了仍在这里等人的关系，也忽略雨天不用淋湿的便利。阿宁把它改成，改造并非抹去所有相遇，而是改变相遇的方式。这也不是宣布变化全都好；她仍然觉得没有木窗前的停留，告别变得有些匆忙。\n\n最后，她把自己的回忆、眼前观察和母亲的话分开放在随笔里。结尾没有替每位乘客决定感受，而是写母亲仍在出口等她，两人到雨棚下坐了一会儿。读者可以从这个小动作理解仍在的关系，也可以不同意她对匆忙的判断。阿宁明白，有细节的比喻能让经验被看见，但叙述者的角度不是所有人的答案。",
      translation: [
        "Về quê, A Ninh bước vào ga đã cải tạo. Cửa sổ gỗ cũ thành màn hình điện tử, trước cửa có mái che mới và thêm ghế chờ. Khi trẻ, mẹ thường tiễn người nhà tại đây; hồi nhỏ cô theo mẹ đếm tiếng đồng hồ cũ trên tường. Lần này đồng hồ đã chuyển vào tủ trưng bày, cạnh một ảnh cũ. Trong tùy bút, cô viết nhà ga như đổi cách nói chuyện, chiếc đồng hồ cũ giống một bức ảnh được giữ lại.\n\nBạn đọc thấy trừu tượng vì ga không thể nói. A Ninh giải thích màn hình và loa truyền thông tin nhanh hơn, trước kia người ta đến cửa gỗ hỏi nhân viên. Cô so cách truyền tin với lời nói, không khẳng định tòa nhà thực sự có tiếng người. Đồng hồ vẫn ở đó nhưng chủ yếu gợi nhớ quá khứ, nên được so với ảnh. Hình ảnh so sánh cần nối với chi tiết nhìn thấy được, không chỉ dựa vào từ đẹp.\n\nCô ghi hai quan sát: người khách trẻ tìm sân ga nhanh, một người già nhiều lần nhìn lại để tìm lối cũ. Mẹ nhắc hai người không đại diện mọi người cùng tuổi. Cô giữ hai đoạn hành động, không viết người trẻ đều thích ga mới còn người già đều không thích. Chúng cho thấy cùng nơi được sử dụng khác nhau, và cô vẫn chưa hỏi cảm nhận của hai người.\n\nKết ban đầu là ga cũ đã chết. Bạn thấy mạnh mẽ, mẹ thấy câu ấy xóa các mối quan hệ vẫn đang chờ đón người ở ga và bỏ qua tiện ích không ướt khi mưa. Cô sửa rằng cải tạo không xóa mọi cuộc gặp mà thay đổi cách gặp. Câu mới cũng không tuyên bố mọi thay đổi đều tốt; cô vẫn thấy thiếu lúc dừng trước cửa gỗ thì lời chia tay vội hơn.\n\nCô đặt riêng ký ức, quan sát trước mắt và lời mẹ. Kết không quyết thay cảm giác của từng khách: mẹ vẫn đợi ở lối ra, hai người ngồi dưới mái che một lát. Người đọc có thể hiểu quan hệ còn lại từ hành động nhỏ, hoặc không đồng ý đánh giá vội vã của cô. So sánh có chi tiết làm trải nghiệm hiện rõ, nhưng góc người kể không phải đáp án của mọi người.",
        "Returning home, A Ning enters the renovated station. Electronic screens replace wooden windows, a new canopy shelters the entrance, and more seats are available. Her mother used to see relatives off there; as a child A Ning counted the old wall clock's sounds beside her. The clock now sits in a display case next to an old photograph. Her essay says the station seems to have changed its way of speaking and the clock resembles a retained photograph.\n\nA friend calls the phrases abstract because stations cannot speak. A Ning explains that screens and announcements convey information faster, while people once asked staff at the wooden window. Speaking is an analogy for transmitting information, not a claim that buildings literally talk. The retained clock now mainly evokes the past, like a photograph. Imagery needs observable details rather than attractive words alone.\n\nShe records a young passenger finding a platform quickly and an older passenger repeatedly looking back for the former entrance. Her mother cautions that two people cannot represent entire age groups. A Ning keeps their actions instead of asserting universal young approval and older disapproval, and notes that she has not asked either passenger about feelings.\n\nHer initial ending declares the old station dead. Her friend finds it powerful; her mother says it erases relationships still involving waiting for people and ignores the benefit of staying dry. A Ning revises it: renovation changes encounters rather than erasing them all. This does not declare every change good; she still finds farewells hurried without the pause at the wooden window.\n\nMemory, present observation and her mother's words stay distinct. The ending shows her mother waiting at the exit and sitting with her under the canopy, without assigning feelings to everyone. Readers may recognize enduring relationships yet dispute her judgment of haste. Detailed imagery communicates experience, but one narrator's perspective is not everyone's answer.",
      ],
      objectives: [
        [
          "Giải thích 仿佛/像 bằng chi tiết văn bản, phân biệt nghĩa hình ảnh với khẳng định theo nghĩa đen.",
          "Explain 仿佛/像 through textual detail and distinguish imagery from literal claims.",
          "用文中细节解释仿佛像，区分比喻意义与字面断言。",
        ],
        [
          "Dùng 并非…而是 sửa cách nhìn quá tuyệt đối, giữ quan sát và cảm xúc có nguồn.",
          "Use 并非…而是 to revise an absolute frame while retaining attributed observation and feeling.",
          "用并非而是修正绝对框架，保留有来源的观察与感受。",
        ],
      ],
      points: [
        point(
          ["Hình ảnh có điểm tựa", "Grounded imagery", "比喻有细节支撑"],
          [
            "仿佛/像 gợi quan hệ tương tự: ga ‘nói’ qua việc truyền tin, đồng hồ gợi ký ức như ảnh. Chỉ rõ đặc điểm được nối, không kéo mọi thuộc tính của hình ảnh sang vật được tả. 仿佛 là góc nhìn của người viết trong câu này, không bằng chứng mọi người nghe cùng một giọng.",
            "仿佛/像 suggests a similarity: the station speaks through information delivery and the clock evokes memory like a photograph. Identify the linked feature without transferring every property. Here 仿佛 frames the writer's perception, not evidence that every passenger hears an identical voice.",
            "仿佛像建立相似关系，车站通过传消息像说话，旧钟通过唤起记忆像照片。说明连接的特点，不把比喻对象所有性质都搬过来。本句仿佛呈现作者观看角度，不证明所有乘客都听到同一声音。",
          ],
          [
            [
              "车站仿佛换了一种说话方式。",
              "Chēzhàn fǎngfú huàn le yì zhǒng shuōhuà fāngshì.",
              "Nhà ga như đổi sang một cách nói chuyện khác.",
              "The station seems to have changed its way of speaking.",
              "",
            ],
            [
              "旧钟像一张被留下的照片。",
              "Jiù zhōng xiàng yì zhāng bèi liúxià de zhàopiàn.",
              "Đồng hồ cũ giống một bức ảnh được giữ lại.",
              "The old clock resembles a photograph that was kept.",
              "",
            ],
          ],
        ),
        point(
          [
            "Sửa khung nhìn nhưng giữ sắc thái",
            "Revise a frame without erasing nuance",
            "修正框架保留层次",
          ],
          [
            "并非A而是B bác bỏ mô tả A và đưa B chính xác hơn, ở đây không phải mọi cuộc gặp mất đi mà cách gặp đổi. Nó chưa khẳng định thay đổi đều tốt. 仍然 giữ cảm giác còn lại; chuyển từ hai hành động quan sát sang mọi người thích/ghét sẽ vượt chứng cứ của tùy bút.",
            "并非A而是B rejects frame A and offers a more accurate B: encounters have changed rather than all disappeared. This does not assert universal benefit. 仍然 retains a remaining feeling. Moving from two observed actions to everyone's preferences exceeds the essay's evidence.",
            "并非A而是B否定A的描述并提出更准确B，本例不是所有相遇消失，而是方式改变，不自动说变化全好。仍然保留尚有的感受。由两个动作推出所有人喜欢或讨厌，会超出随笔的观察证据。",
          ],
          [
            [
              "改造并非抹去所有相遇，而是改变相遇方式。",
              "Gǎizào bìngfēi mǒqù suǒyǒu xiāngyù, érshì gǎibiàn xiāngyù fāngshì.",
              "Cải tạo không xóa mọi cuộc gặp, mà thay cách gặp.",
              "Renovation changes encounters rather than erasing them all.",
              "",
            ],
            [
              "她仍然觉得告别有些匆忙。",
              "Tā réngrán juéde gàobié yǒuxiē cōngmáng.",
              "Cô vẫn cảm thấy chia tay hơi vội.",
              "She still feels the farewell is somewhat hurried.",
              "",
            ],
          ],
        ),
      ],
      vocabulary: vocab(
        "雨棚|yǔpéng|mái che mưa|canopy|遮挡雨水的顶棚;候车|hòuchē|đợi xe|wait for transport|等待乘车;展柜|zhǎnguì|tủ trưng bày|display case|展示物品的柜子;随笔|suíbǐ|tùy bút|reflective essay|记录观察感想的文章;仿佛|fǎngfú|dường như|as if|表示相似或感受;传递|chuándì|truyền đi|convey|把信息等送给别人;比喻|bǐyù|so sánh hình ảnh|metaphor or simile|用相似事物说明特点;站台|zhàntái|sân ga|platform|上下车的区域;入口|rùkǒu|lối vào|entrance|进入的地方;抹去|mǒqù|xóa đi|erase|使原有东西消失;相遇|xiāngyù|gặp nhau|encounter|人在某处碰面;停留|tíngliú|dừng lại|linger|暂时不离开;告别|gàobié|chia tay|farewell|离开前与人道别;匆忙|cōngmáng|vội vã|hurried|时间紧而行动急",
      ),
      questions: [
        choice(
          "‘车站换了说话方式’主要连接哪种细节？",
          [
            "电子屏广播与过去窗口问询的信息方式",
            "建筑真的会用人的嘴说话",
            "所有乘客的想法完全相同",
          ],
          "电子屏广播与过去窗口问询的信息方式",
          "比喻建立在传递消息的具体变化，不是把建筑当真人。",
        ),
        choice(
          "旧钟为什么与照片相比？",
          [
            "都能让人回想过去",
            "都能证明全部乘客反对改造",
            "旧钟已经从车站完全消失",
          ],
          "都能让人回想过去",
          "钟在展柜里仍可见，作为记忆对象与照片有相似功能。",
        ),
        choice(
          "两位乘客的动作能支持什么？",
          [
            "这两人在使用空间时有不同表现",
            "所有年轻人都喜欢新站",
            "所有老人都不喜欢新站",
          ],
          "这两人在使用空间时有不同表现",
          "观察限于两个人，作者也还没有问他们的感受。",
        ),
        choice(
          "母亲对‘旧车站已经死了’提出哪项具体反例？",
          [
            "仍有人在此等家人且雨棚带来便利",
            "已经没人能在车站相遇",
            "车站所有设施从未变化",
          ],
          "仍有人在此等家人且雨棚带来便利",
          "原结尾抹去还存在的关系，也忽略可以看见的实际改善。",
        ),
        choice(
          "改为‘并非抹去所有相遇’以后，作者是否认为变化全好？",
          [
            "没有，她仍觉得告别有些匆忙",
            "是，她说每个人都毫无遗憾",
            "没有，她否认雨棚任何用途",
          ],
          "没有，她仍觉得告别有些匆忙",
          "修正绝对框架不取消具体感受，也不否认设施便利。",
        ),
        choice(
          "结尾两人在雨棚下坐一会儿有什么作用？",
          [
            "用动作呈现仍在的关系",
            "强制读者同意所有判断",
            "证明两位乘客的年龄偏好",
          ],
          "用动作呈现仍在的关系",
          "小动作与相遇关系呼应，读者仍可不同意匆忙的判断。",
        ),
        typing(
          "用课文中与‘而是’配合的两字填空：改造____抹去所有相遇，而是改变相遇方式。",
          "并非",
          "并非而是修正否定的框架，提出更有细节的描述。",
        ),
      ],
      pronunciation: [
        pron(
          "车站仿佛换了一种说话方式。",
          "Chēzhàn fǎngfú huàn le yì zhǒng shuōhuà fāngshì.",
          [
            "Nhấn 仿佛 vừa đủ để người nghe nhận đây là hình ảnh; 一种 nói yì zhǒng vì 一 đứng trước thanh ba, giữ hai âm tiết liền nhau.",
            "Give 仿佛 enough weight to mark imagery. Pronounce 一种 as yì zhǒng before third-tone zhǒng, keeping the two syllables together.",
            "仿佛有适度重音，表示比喻；一种读yì zhǒng，因为一后接三声种，两音节成组。",
          ],
        ),
        pron(
          "并非抹去相遇，而是改变方式。",
          "Bìngfēi mǒqù xiāngyù, érshì gǎibiàn fāngshì.",
          [
            "Đọc 并非…而是 thành một cặp, ngắt nhẹ ở dấu phẩy; nhấn 改变方式 để mô tả mới nghe rõ, không chỉ nhấn phủ định.",
            "Keep 并非…而是 paired, pausing lightly at the comma; emphasize 改变方式 so the replacement description is audible beyond the denial.",
            "并非与而是成对，逗号轻停，改变方式读清并有重音，不只强调否定而吞掉新描述。",
          ],
        ),
      ],
      tasks: [
        task(
          "writing",
          [
            "Viết đoạn tùy bút về ga: hai chi tiết mới, giải thích một hình ảnh, giới hạn hai hành động quan sát và kết bằng hành động giữ sắc thái.",
            "Write a station reflection with two changed details, a grounded image, bounded observations and an action-based nuanced ending.",
            "写车站随笔，含两项新细节、一个有依据比喻、有范围观察和保留层次的动作结尾。",
          ],
          "木窗换成电子屏，入口多了雨棚。车站仿佛换了说话方式，因为过去问工作人员，如今看屏幕听广播；这不是说建筑真的说话。旧钟在展柜中像被留下的照片，让我回想母亲送人的日子。我看见一人很快找到站台，另一人寻找旧入口，未问感受，不能代表所有年龄群。改造并非抹去全部相遇，而是改变方式；雨天便利是真实的，我仍觉得告别匆忙。最后母亲在出口等我，我们坐到雨棚下，关系仍在，感受却不必完全相同。",
          [
            "Hình ảnh có chi tiết, quan sát đúng phạm vi, giữ tiện ích lẫn cảm xúc.",
            "Ground the image, bound observations and retain benefit alongside feeling.",
            "比喻有细节，观察有范围，便利与感受都保留。",
          ],
          [
            "Dùng 仿佛/并非…而是/仍然 đúng quan hệ, kết bằng hành động thay lời khẳng định mọi người.",
            "Use 仿佛/并非…而是/仍然 accurately and end with action instead of a universal claim.",
            "仿佛并非而是仍然关系准确，用动作而非全体断言结尾。",
          ],
        ),
        task(
          "speaking",
          [
            "Giải thích cho bạn thích kết ‘ga cũ đã chết’ vì sao sửa câu đó mà vẫn giữ nỗi tiếc, dẫn chi tiết và giới hạn góc nhìn.",
            "Explain to a peer favoring the dead-station ending why you revise it while retaining regret, using details and perspective limits.",
            "向喜欢旧站已死结尾的朋友解释为何修改又保留遗憾，给细节和角度边界。",
          ],
          "旧车站已经死了听起来有力量，可它抹掉了仍在这里等人的关系。雨棚让母亲不必淋雨，这个便利不能忽略。我会说改造并非抹去所有相遇，而是改变相遇方式，仍然保留木窗前停留少了、告别有些匆忙的感觉。电子屏和广播是新说话方式的细节，旧钟像照片连接过去，不是建筑真的说话。两位乘客的动作也只属于他们，没问感受就不能替所有年龄下结论。用母亲在出口等我、一起坐下的动作结束，读者能看见关系，也可以不同意我的判断。",
          [
            "Cho lý do sửa, chi tiết hình ảnh và phạm vi, không xóa mọi cảm xúc.",
            "Give revision reasons, image details and limits without erasing feeling.",
            "修改理由比喻细节与边界齐全，不抹去感受。",
          ],
          [
            "Tách lời mạnh ban đầu khỏi cách diễn đạt mới, giữ nhịp kể bình tĩnh và rõ đối lập.",
            "Separate the initial strong wording from the revision with calm narrative pacing and clear contrast.",
            "区分原强烈说法与修改，叙述平静，对照清楚。",
          ],
        ),
      ],
      review: [
        [
          "Che bài, nêu hai chi tiết nối ga với ‘nói chuyện’ và giải thích vì sao hai hành động chưa là ý thích của cả nhóm tuổi.",
          "Hide the text, recall two details behind speaking and explain why two actions do not establish age-group preferences.",
          "遮课文回忆说话比喻的两细节，解释两动作为何不能证明整个年龄群偏好。",
        ],
        [
          "Viết một hình ảnh có điểm tựa ở nơi quen thuộc, rồi dùng 并非…而是 sửa một mô tả quá tuyệt đối mà giữ cảm xúc.",
          "Write grounded imagery for a familiar place, then revise an absolute frame with 并非…而是 while retaining feeling.",
          "为熟悉地方写有细节比喻，再用并非而是修正绝对框架并保留感受。",
        ],
      ],
    },
    {
      title: [
        "Lời hẹn chưa chốt: hỏi lại mà không quy ý",
        "Unconfirmed plans: clarify without assigning motives",
        "约定未定：澄清而不猜动机",
      ],
      text: "星期二，林越邀请陈雯周六去看展览。陈雯回复，这周有点忙，周日再看看吧。林越以为只是把约会推迟一天，便告诉同行朋友周日有三个人参加，还准备预订门票。星期四，陈雯说周日也未必能去。林越有些失望，问她既然答应了，为什么又改变？\n\n陈雯解释，周六要赶报告，周日能否出门还不知道。再看看表达稍后考虑，不是已经确认；她也没有想拒绝以后所有邀请。但她承认只说忙，没有说明何时回复，容易让对方一直等。林越承认自己没有核对，就把可能参加转述成确定参加。\n\n两人没有争论谁的表达永远正确，而是把问题拆开。陈雯说，目前周日尚未确认，我会在周五下午六点前回复；到时没有确认，你就按我不参加安排。林越问，是否需要替你保留一张票？陈雯说不用，不能为了我的不确定让大家先付钱，其他人可以照常订。\n\n星期四晚，报告提前完成，可陈雯又得知周日需要陪家人办事，结束时间仍不清楚。她没有因为一项障碍消失就承诺整天有空，而是说明报告已完成、家庭安排还待确认。林越说，谢谢说明，若最终不能来，也可以另找一个双方都确认的时间聊聊。\n\n周五五点，陈雯明确回复，这次不能参加，不用等我；下周三晚上八点可以通话十分钟，你方便吗？林越确认这个时间。最终约定只包括周三通话，不等于下次展览已经订好。林越也修改了群里的信息。两人发现，礼貌保留空间不必变成无限等待，明确边界也不必被理解为不珍惜朋友。",
      translation: [
        "Thứ Ba, Lâm Việt rủ Trần Văn đi xem triển lãm vào thứ Bảy. Trần trả lời rằng tuần này hơi bận, Chủ nhật tính tiếp nhé. Lâm hiểu là chỉ dời cuộc hẹn một ngày, nên nói với người bạn cùng đi rằng Chủ nhật sẽ có ba người tham gia, rồi chuẩn bị đặt vé. Đến thứ Năm, Trần nói chưa chắc Chủ nhật đi được. Lâm hơi thất vọng, hỏi đã đồng ý rồi sao lại thay đổi.\n\nTrần giải thích rằng thứ Bảy phải chạy cho xong báo cáo, còn Chủ nhật có ra ngoài được hay không thì chưa biết. ‘Tính tiếp’ thể hiện sẽ cân nhắc sau, chưa phải xác nhận tham gia; cô cũng không định từ chối mọi lời mời về sau. Tuy vậy, cô nhận chỉ nói bận mà không nêu lúc trả lời khiến người kia dễ chờ mãi. Lâm nhận mình chưa hỏi lại đã thuật khả năng tham gia thành việc chắc chắn.\n\nHai người không tranh luận cách nói của ai luôn đúng mà tách từng vấn đề. Trần nói Chủ nhật hiện chưa chốt; trước sáu giờ chiều thứ Sáu cô sẽ trả lời, nếu lúc đó chưa xác nhận thì cứ sắp xếp như cô không đi. Lâm hỏi có cần giữ một vé không. Trần nói không cần, không nên để mọi người trả tiền trước vì sự chưa chắc của mình; những người khác cứ đặt như bình thường.\n\nTối thứ Năm, báo cáo xong sớm, nhưng Trần biết Chủ nhật cần đi giải quyết việc cùng gia đình, chưa rõ giờ kết thúc. Cô không hứa rảnh cả ngày chỉ vì một trở ngại đã hết; cô nói rõ báo cáo đã xong còn việc gia đình đang chờ xác nhận. Lâm cảm ơn và nói nếu cuối cùng không tới thì cũng có thể chọn một giờ khác mà cả hai đã chốt để trò chuyện.\n\nNăm giờ thứ Sáu, Trần trả lời rõ lần này không tham gia, không cần chờ; cô có thể gọi mười phút lúc tám giờ tối thứ Tư tuần sau và hỏi Lâm có tiện không. Lâm xác nhận giờ đó. Hẹn cuối chỉ gồm cuộc gọi thứ Tư, chưa phải đã đặt xong buổi triển lãm sau. Lâm sửa thông tin trong nhóm. Hai người thấy giữ khoảng trống lịch sự không nhất thiết thành chờ vô hạn, và nêu ranh giới rõ cũng không nhất thiết là không quý bạn.",
        "On Tuesday, Lin Yue invites Chen Wen to an exhibition on Saturday. Chen replies that she is rather busy this week and suggests seeing how things stand on Sunday. Lin interprets this as simply postponing their outing by a day. He tells the other friend that three people will attend on Sunday and prepares to reserve tickets. On Thursday, Chen says she may not be able to go on Sunday either. Disappointed, Lin asks why she has changed after agreeing.\n\nChen explains that she must finish a report on Saturday and does not yet know whether she can go out on Sunday. Her words express later consideration, not confirmed attendance, nor an intention to reject every future invitation. She acknowledges that merely saying she is busy, without a reply time, can leave someone waiting. Lin acknowledges that he reported possible attendance as definite without checking.\n\nRather than arguing whose wording is always right, they separate the issues. Chen says Sunday remains unconfirmed and she will reply before six on Friday; without confirmation then, Lin should plan on her absence. He asks whether to hold a ticket. She declines: others should not pay in advance because of her uncertainty and may book as usual.\n\nThe report finishes early on Thursday evening, but Chen learns that she must accompany family on Sunday, with an unclear finishing time. Removing one obstacle does not justify promising a completely free day. She states what is settled and what is still pending. Lin thanks her and suggests another mutually confirmed time to talk if she cannot attend.\n\nAt five on Friday, Chen clearly declines this outing and offers a ten-minute call at eight next Wednesday evening. Lin confirms. Their agreement covers only that call, not a future exhibition reservation. Lin also corrects the group message. Polite flexibility need not create endless waiting, and clear limits need not mean failing to value a friendship.",
      ],
      objectives: [
        [
          "Tách lời cân nhắc, lời từ chối lần này và cam kết có thời điểm rõ.",
          "Distinguish consideration, declining this occasion and a timed commitment.",
          "区分考虑、拒绝本次与有明确时间的承诺。",
        ],
        [
          "Hỏi lại phạm vi rồi sửa lời thuật, không đoán động cơ của bạn.",
          "Check the scope and correct a report without guessing a friend's motives.",
          "核对范围再修正转述，不替朋友猜动机。",
        ],
      ],
      points: [
        point(
          [
            "再看看 chưa là xác nhận",
            "再看看 does not itself confirm",
            "再看看不等于确认",
          ],
          [
            "再看看 ở tình huống này để lại quyết định cho sau; 未必 chỉ khả năng chưa chắc, không tự là lời từ chối vĩnh viễn. Hỏi thời điểm phản hồi và việc đã chốt thay vì tự suy từ một câu sang động cơ hay toàn bộ quan hệ.",
            "In this exchange 再看看 leaves the decision for later; 未必 marks uncertainty rather than a permanent rejection. Ask when a reply will come and what is confirmed instead of inferring motives or the whole relationship from one phrase.",
            "本次对话中再看看把决定留到以后，未必表示不确定，并非永远拒绝。应核对回复时间与已确认内容，不能只凭一句话推断动机或整个关系。",
          ],
          [
            [
              "周日再看看，尚未确认。",
              "Zhōurì zài kànkan, shàngwèi quèrèn.",
              "Chủ nhật tính tiếp, hiện chưa xác nhận.",
              "We will consider Sunday later; it is not confirmed.",
              "尚未确认",
            ],
            [
              "这次不能去，不等于以后都不去。",
              "Zhè cì bù néng qù, bù děngyú yǐhòu dōu bù qù.",
              "Lần này không đi được không có nghĩa về sau đều không đi.",
              "Being unable to go this time does not mean never going later.",
              "本次范围",
            ],
          ],
        ),
        point(
          [
            "Hạn phản hồi và phương án khi chưa chốt",
            "A reply deadline and a plan for no confirmation",
            "回复期限与未确认安排",
          ],
          [
            "Dùng 在…前 nêu hạn rõ và 到时…就… cho phương án lúc chưa xác nhận. Một trở ngại biến mất chưa đủ chứng minh mọi điều kiện đã đạt; nêu riêng phần đã biết và phần còn chờ rồi mới cam kết việc mình thực sự kiểm soát.",
            "Use 在…前 for a clear deadline and 到时…就… for the plan without confirmation. One removed obstacle does not settle every condition; state known and pending parts separately before committing to something you can actually control.",
            "在……前说明期限，到时……就……说明未确认时怎样安排。一个障碍消失不等于条件全部满足，应分开已知与待定事项，再承诺自己能确定的内容。",
          ],
          [
            [
              "我会在周五六点前回复。",
              "Wǒ huì zài Zhōuwǔ liù diǎn qián huífù.",
              "Tôi sẽ trả lời trước sáu giờ thứ Sáu.",
              "I will reply before six on Friday.",
              "明确期限",
            ],
            [
              "到时没有确认，你就按我不参加安排。",
              "Dàoshí méiyǒu quèrèn, nǐ jiù àn wǒ bù cānjiā ānpái.",
              "Đến lúc đó chưa xác nhận thì cứ sắp xếp như tôi không tham gia.",
              "Without confirmation then, plan on my absence.",
              "未确认方案",
            ],
          ],
        ),
      ],
      vocabulary: vocab(
        "再看看|zài kànkan|cân nhắc lại sau|consider later|以后再考虑;推迟|tuīchí|dời lại|postpone|往后移;承诺|chéngnuò|cam kết|commitment|答应承担;意向|yìxiàng|ý định|intention|初步想法;误会|wùhuì|hiểu lầm|misunderstanding|理解有偏差;保留|bǎoliú|giữ lại|reserve or retain|留下;未必|wèibì|chưa chắc|not necessarily|不一定;截止|jiézhǐ|kết thúc ở hạn|close at a deadline|到期限为止;回复|huífù|trả lời|reply|作出回答;核对|héduì|đối chiếu kiểm tra|check against details|比较确认;障碍|zhàng'ài|trở ngại|obstacle|阻碍条件;照常|zhàocháng|như bình thường|as usual|按平常方式;通话|tōnghuà|nói chuyện qua điện thoại|phone call|通过电话交谈;珍惜|zhēnxī|trân trọng|value or cherish|重视爱惜",
      ),
      questions: [
        choice(
          "林越最初把什么说成已经确定？",
          ["陈雯周日参加", "报告周四完成", "周三通话十分钟"],
          "陈雯周日参加",
          "周日再看看尚未确认，他却把可能参加说成确定参加。",
        ),
        choice(
          "陈雯承认自己原回复有什么不足？",
          ["没说明何时明确回复", "已经承诺三人票价", "拒绝了以后全部邀请"],
          "没说明何时明确回复",
          "她承认只说忙，没有回复时间，容易让对方一直等。",
        ),
        choice(
          "周五六点仍无确认时，林越应该怎样安排？",
          ["按陈雯不参加安排", "替她付钱保留门票", "把等待延长到下周三"],
          "按陈雯不参加安排",
          "这就是双方明确的未确认方案，不是要求无限等待。",
        ),
        choice(
          "为什么报告完成后仍不能说周日整天有空？",
          [
            "家庭安排的结束时间还不清楚",
            "陈雯没有写过报告",
            "林越已经取消所有展览",
          ],
          "家庭安排的结束时间还不清楚",
          "一项障碍消失不能证明其他条件都满足。",
        ),
        choice(
          "最终双方确认的约定范围是什么？",
          ["下周三八点通话十分钟", "以后每周一起看展览", "本周日三个人已订票"],
          "下周三八点通话十分钟",
          "只有通话的日期时间和长度获得确认，不扩成下一次展览。",
        ),
        choice(
          "哪种理解最符合结尾？",
          [
            "清楚说边界可以同时珍惜朋友",
            "所有含蓄表达都是故意欺骗",
            "没确认也应无限期替朋友等待",
          ],
          "清楚说边界可以同时珍惜朋友",
          "文章讨论这次误会的修复，没有把词语等同于普遍动机。",
        ),
        typing(
          "用课文表示‘不一定’的两字填空：周日也____能去。",
          "未必",
          "未必保留不确定，不能直接改写成已确认或永远拒绝。",
        ),
      ],
      pronunciation: [
        pron(
          "周日也未必能去，周五前再确认。",
          "Zhōurì yě wèibì néng qù, Zhōuwǔ qián zài quèrèn.",
          [
            "Ngắt nhẹ giữa khả năng và hạn chốt, đọc rõ 未必 để không nghe thành lời đồng ý; giữ hai mốc ngày tách biệt.",
            "Pause between uncertainty and the confirmation deadline; make 未必 audible and keep Sunday distinct from Friday.",
            "不确定与确认期限之间轻停，未必读清，周日与周五的时间边界不混在一起。",
          ],
        ),
        pron(
          "报告已完成，家庭安排还待确认。",
          "Bàogào yǐ wánchéng, jiātíng ānpái hái dài quèrèn.",
          [
            "Đọc 已完成 và 还待确认 thành hai nhóm đối chiếu; nhấn 还 vừa đủ để người nghe nhận phần chưa chốt vẫn còn.",
            "Group 已完成 and 还待确认 separately; give 还 enough stress to preserve the remaining unresolved condition.",
            "已完成与还待确认分成两组，还有适度重音，表明仍有条件未定，不因前半句而吞掉后半句。",
          ],
        ),
      ],
      tasks: [
        task(
          "writing",
          [
            "Viết tin sửa thông báo nhóm: Chủ nhật chưa chốt, hạn trả lời, phương án khi chưa xác nhận và phạm vi cuộc gọi thứ Tư.",
            "Write a corrected group message covering unconfirmed Sunday attendance, the reply deadline, its fallback and the Wednesday call's scope.",
            "写群消息修正，说明周日未定、回复期限、无确认安排与周三通话范围。",
          ],
          "大家好，我之前说陈雯周日会参加，这个转述不准确。她原来只说再看看，并没有确认，我没有核对就把可能说成确定。她会在周五六点前回复，到时若没有确认，我们就按她不参加安排，不替她付钱保留门票，其他人照常预订。报告虽已完成，家庭安排结束时间仍未知，所以不能据此说周日整天有空。后来她明确这次不能来，已另约下周三八点通话十分钟。这只确认一次通话，并不是以后展览都已安排好。抱歉让大家误会。",
          [
            "Nêu sửa lời thuật, hạn và phương án chính xác; không biến cuộc gọi thành hẹn triển lãm.",
            "Correct the report, deadline and fallback accurately without expanding the call into an exhibition plan.",
            "转述期限和方案准确，不把通话扩大为看展安排。",
          ],
          [
            "Dùng 未必/若…就…/虽…仍… theo điều kiện thực, tách việc đã biết và việc chờ.",
            "Use 未必/若…就…/虽…仍… for the real conditions, separating settled and pending details.",
            "未必若就虽仍符合实际条件，已知与待定分开。",
          ],
        ),
        task(
          "speaking",
          [
            "Giải thích nhẹ nhàng với bạn vì sao hỏi lại cần thiết, nhận phần thiếu rõ của mình rồi đưa một cam kết có phạm vi.",
            "Explain gently why clarification matters, acknowledge your own unclear part and offer a commitment with explicit scope.",
            "温和解释为何需要核对，承认自己表达不足，再提出有范围的承诺。",
          ],
          "你邀请我时，我说周日再看看，只想表示稍后考虑，并没有确认，也不是不珍惜朋友。不过我只说忙，没有给回复时间，这确实让你难安排。我应该说明周五六点前会回复，到时没确认，你就按我不参加安排，不必留票。报告完成也不能代表整天有空，因为家庭安排还未确定。这次我确实不能去，抱歉让你等。我下周三晚上八点能通话十分钟，你方便吗？这次我们先把时间和范围核对好，以后看展再另约，不把一项确认扩成所有事情都答应。",
          [
            "Nhận trách nhiệm về phần mơ hồ, nêu giới hạn, phương án và cuộc gọi; không trách động cơ của bạn.",
            "Acknowledge your ambiguity, limits, fallback and call without blaming the friend's motives.",
            "承认表达不清，边界方案通话齐全，不责怪对方动机。",
          ],
          [
            "Nhịp nói bình tĩnh; đọc rõ phủ định, mốc phản hồi và thời lượng để người nghe dễ xác nhận.",
            "Keep a calm pace with audible negatives, reply timing and duration that the listener can confirm.",
            "语速平静，否定回复时间与时长清楚，便于对方核对。",
          ],
        ),
      ],
      review: [
        [
          "Che bài và phân loại ba lời: 再看看, 这次不能去, 周三八点通话十分钟; lời nào đã được xác nhận?",
          "Hide the text and classify 再看看, 这次不能去 and the Wednesday ten-minute call; which was confirmed?",
          "遮课文区分再看看、这次不能去、周三八点通话十分钟，哪项获确认？",
        ],
        [
          "Đổi một tin chưa rõ thành tin có hạn phản hồi, phương án khi chưa chốt và phạm vi cam kết; không tự thêm động cơ.",
          "Rewrite an unclear message with a reply deadline, no-confirmation fallback and commitment scope without inventing motives.",
          "把含糊消息改为有回复期限、未确认方案和承诺范围，不补写动机。",
        ],
      ],
    },
    {
      title: [
        "Bài tổng hợp: đề xuất, phản biện và sửa phạm vi",
        "Capstone: proposal, objection and revised scope",
        "综合任务：建议、异议与范围修订",
      ],
      text: "读书小组有十二位学员，计划办四十分钟成果展。六人交了作品，其中四人愿意公开分享，两人尚未确认；另外六人还没交。周明据此说，大家已经准备好上台。方宁提醒，交作品、同意公开和准备上台是三件事，现有记录不能把十二人都包括进来。\n\n方案甲要求每人现场讲六分钟，单是十二人的发言就要七十二分钟，超过总时长。方案乙安排三十分钟展示已获同意的文字或录音，再用十分钟讨论；但录音作品只有三份，不能保证每个人的口语都得到练习。方宁把时间与形式限制同时写进比较表，没有只保留支持自己方案的信息。\n\n周明提出，成果展固然要尊重选择，但如果总能用文字代替，怕开口的人可能一直不说。方宁认为这个异议有道理，却不能因此把公开表演当成唯一练习。她建议另外约自愿的小组口语活动。至于成果展，则先交流作品，不把它说成对全班说话能力的完整检查。\n\n小组选择先试方案乙，只使用四位已同意者的作品，不替另外两人决定；尚未交作品的人仍可旁听。主持人说明试行目的和限制，并保留周明的担忧，约定以后讨论口语活动怎样设计。是否改变下次形式，要看现场理解、讨论机会和参与者反馈，不只数展示了多少作品。\n\n活动后九人留下，六人交了反馈：四人觉得比较表帮助理解，两人仍不清楚文字与录音怎样选。方宁不能把六份意见说成九人的共同感受，便补写选择说明。最终记录叫部分作品交流试行，既写时间安排的改善，也写未解决的口语练习。一个有边界的决定，比声称所有目标已经完成更便于继续修改。",
      translation: [
        "Nhóm đọc có mười hai học viên và định tổ chức một buổi giới thiệu kết quả dài bốn mươi phút. Sáu người nộp sản phẩm: bốn người đồng ý chia sẻ công khai, hai người chưa xác nhận; sáu người khác chưa nộp. Châu Minh dựa vào đó nói mọi người đã sẵn sàng lên sân khấu. Phương Ninh nhắc nộp sản phẩm, đồng ý công khai và sẵn sàng trình bày là ba việc khác nhau; hồ sơ hiện có chưa thể bao gồm cả mười hai người.\n\nPhương án A yêu cầu mỗi người nói trực tiếp sáu phút; riêng mười hai lượt đã cần bảy mươi hai phút, vượt tổng thời lượng. Phương án B dùng ba mươi phút trưng bày bài viết hoặc ghi âm đã được đồng ý, rồi mười phút thảo luận. Tuy nhiên, chỉ có ba bài ghi âm nên không thể bảo đảm mọi người được luyện nói. Phương viết cả giới hạn thời gian lẫn hình thức vào bảng so sánh, không chỉ giữ thông tin có lợi cho phương án mình thích.\n\nChâu nói buổi giới thiệu đương nhiên phải tôn trọng lựa chọn, nhưng nếu lúc nào cũng được thay bằng bài viết thì người ngại nói có thể mãi không mở lời. Phương thấy phản biện có lý, song không thể vì thế xem biểu diễn công khai là cách luyện duy nhất. Cô đề xuất hẹn một hoạt động nói nhóm nhỏ tự nguyện khác. Riêng buổi giới thiệu thì trước hết trao đổi sản phẩm, chưa gọi đó là kiểm tra trọn vẹn khả năng nói của cả lớp.\n\nNhóm chọn thử phương án B, chỉ dùng sản phẩm của bốn người đã đồng ý, không quyết định thay hai người còn lại; người chưa nộp vẫn được dự nghe. Người dẫn nêu mục đích, giới hạn và giữ lại nỗi lo của Châu, hẹn thảo luận cách thiết kế hoạt động nói. Lần sau có đổi hình thức hay không phải xem sự hiểu tại chỗ, cơ hội thảo luận và phản hồi của người dự, không chỉ đếm số sản phẩm trưng bày.\n\nSau buổi, chín người ở lại, sáu người gửi phản hồi: bốn thấy bảng so sánh giúp hiểu, hai vẫn chưa rõ cách chọn bài viết hay ghi âm. Phương không thể gọi sáu ý kiến là cảm nhận chung của chín người nên bổ sung hướng dẫn lựa chọn. Hồ sơ cuối tên là thử trao đổi một phần sản phẩm, ghi cả cải thiện về thời gian và việc luyện nói chưa giải quyết. Quyết định có ranh giới giúp tiếp tục sửa dễ hơn tuyên bố mọi mục tiêu đã hoàn thành.",
        "A reading group of twelve learners plans a forty-minute showcase. Six submit work: four agree to public sharing and two have not confirmed; the other six have submitted nothing. Zhou Ming takes this to mean everyone is ready for the stage. Fang Ning points out that submitting, consenting to publication and being ready to present are different matters. The record cannot include all twelve.\n\nPlan A asks each learner to speak live for six minutes. Twelve turns alone would take seventy-two minutes, exceeding the total. Plan B assigns thirty minutes to consenting learners' written or recorded work and ten to discussion. Only three recordings exist, however, so it cannot guarantee speaking practice for everyone. Fang puts both timing and format limitations in the comparison rather than keeping only favorable evidence.\n\nZhou agrees that choice matters but worries that always permitting writing instead may leave reluctant speakers silent indefinitely. Fang recognizes a reasonable objection without treating public performance as the only practice. She proposes a separate voluntary small-group speaking activity. The showcase itself would first exchange work, rather than claim a complete assessment of the class's speaking ability.\n\nThey trial Plan B using only the four consenting learners' work and leave the other two's decision open. Non-submitters may listen. The host explains the trial's purpose and limits, retains Zhou's concern and promises discussion of speaking-activity design. Future formats should depend on understanding, discussion opportunities and participant feedback, not just the number of displayed pieces.\n\nNine people remain afterward and six submit feedback: four find the comparison helpful and two still do not understand how to choose writing or recording. Fang cannot report six replies as the shared feelings of all nine. She adds choice instructions. The record names a partial-work exchange trial and retains both improved timing and unresolved speaking practice. A bounded decision makes revision easier than claiming every objective has been met.",
      ],
      objectives: [
        [
          "So sánh phương án theo thời gian, đồng ý công khai và kỹ năng thực sự được luyện.",
          "Compare plans by timing, sharing consent and the skills actually practiced.",
          "按时间、公开同意与实际练习技能比较方案。",
        ],
        [
          "Giữ phản biện có lý trong quyết định thử rồi sửa bằng phản hồi đúng phạm vi.",
          "Retain a reasonable objection in a trial decision and revise using bounded feedback.",
          "试行决定保留合理异议，并根据有范围反馈修订。",
        ],
      ],
      points: [
        point(
          [
            "固然…但…: thừa nhận rồi giới hạn",
            "固然…但…: concede before qualifying",
            "固然但：承认再限定",
          ],
          [
            "固然 thừa nhận một điểm hợp lý, 但 đưa giới hạn hoặc mối lo còn lại; không tự phủ nhận vế đầu. Trước khi phản hồi, thuật lại đúng nỗi lo của người khác rồi phân biệt mục tiêu chung và cách làm mà họ đề xuất.",
            "固然 concedes a valid point and 但 introduces a remaining limit or concern without automatically denying the concession. Report the objection fairly before separating the shared aim from the particular method proposed.",
            "固然承认合理点，但引出仍有的限制或担忧，并非自动否定前半句。回应前应准确转述对方异议，再区分共同目标与其建议的具体方法。",
          ],
          [
            [
              "展示固然要尊重选择，但口语练习也不能忽略。",
              "Zhǎnshì gùrán yào zūnzhòng xuǎnzé, dàn kǒuyǔ liànxí yě bù néng hūlüè.",
              "Giới thiệu đương nhiên phải tôn trọng lựa chọn, nhưng cũng không thể bỏ qua luyện nói.",
              "A showcase should indeed respect choice, but speaking practice cannot be ignored.",
              "承认与限制",
            ],
            [
              "异议固然有道理，但公开表演不是唯一练习。",
              "Yìyì gùrán yǒu dàolǐ, dàn gōngkāi biǎoyǎn bú shì wéiyī liànxí.",
              "Phản biện quả có lý, nhưng biểu diễn công khai không phải cách luyện duy nhất.",
              "The objection has merit, but public performance is not the only practice.",
              "目标与方法",
            ],
          ],
        ),
        point(
          [
            "至于…则…: chia phạm vi quyết định",
            "至于…则…: separate decision scopes",
            "至于则：分开决定范围",
          ],
          [
            "至于 đưa một chủ đề riêng lên trước, 则 nêu cách xử lý phần đó trong đối chiếu. Tách buổi trưng bày khỏi hoạt động luyện nói tương lai và tách phản hồi thu được khỏi cảm nhận chưa biết; không dùng tên hoạt động để chứng minh mọi kỹ năng.",
            "至于 introduces a separate topic and 则 states its treatment in the contrast. Separate the showcase from future speaking practice and collected feedback from unknown feelings; an activity name does not establish every skill.",
            "至于把另一话题提前，则说明这一部分的处理，形成对照。应分开成果展与以后口语活动、已收反馈与未知感受，不能用活动名称证明所有技能都得到练习。",
          ],
          [
            [
              "至于成果展，则先交流已获同意的作品。",
              "Zhìyú chéngguǒzhǎn, zé xiān jiāoliú yǐ huò tóngyì de zuòpǐn.",
              "Riêng buổi giới thiệu thì trước hết trao đổi sản phẩm đã được đồng ý.",
              "As for the showcase, first exchange work approved for sharing.",
              "当前范围",
            ],
            [
              "至于口语活动，则另议形式与时间。",
              "Zhìyú kǒuyǔ huódòng, zé lìng yì xíngshì yǔ shíjiān.",
              "Riêng hoạt động nói thì bàn riêng hình thức và thời gian.",
              "As for speaking practice, discuss its format and timing separately.",
              "未来待定",
            ],
          ],
        ),
      ],
      vocabulary: vocab(
        "成果|chéngguǒ|kết quả đạt được|outcome|取得的结果;尚未|shàngwèi|vẫn chưa|not yet|目前还没有;公开|gōngkāi|công khai|public|向他人开放;同意|tóngyì|đồng ý|consent or agree|表示赞成;方案|fāng'àn|phương án|plan|具体办法;时长|shícháng|thời lượng|duration|持续时间;固然|gùrán|đành rằng, quả là|admittedly|先承认一点;异议|yìyì|ý kiến phản đối|objection|不同意见;至于|zhìyú|về phần|as for|另提出话题;旁听|pángtīng|dự nghe|attend as a listener|听而不主讲;试行|shìxíng|thử áp dụng|trial implementation|先试着实行;反馈|fǎnkuì|phản hồi|feedback|返回的意见;修订|xiūdìng|sửa bản|revise|检查后修改;边界|biānjiè|ranh giới phạm vi|boundary|适用范围的界限",
      ),
      questions: [
        choice(
          "为什么六份作品不能证明十二人都准备好上台？",
          [
            "提交、公开同意与上台准备不同",
            "交作品的人全部拒绝交流",
            "成果展已经改成十二小时",
          ],
          "提交、公开同意与上台准备不同",
          "只有六人提交，其中四人同意分享；三种状态不能互相替代。",
        ),
        choice(
          "方案甲最明确的时间问题是什么？",
          [
            "发言已需七十二分钟，超过四十分钟",
            "十二人发言只要十二分钟",
            "讨论十分钟使总时长变成六分钟",
          ],
          "发言已需七十二分钟，超过四十分钟",
          "十二乘六等于七十二，尚未加入任何讨论。",
        ),
        choice(
          "周明对方案乙的合理担忧是什么？",
          [
            "用文字替代可能让怕开口者一直不说",
            "所有录音都未经任何同意",
            "没有人可以用文字表达意见",
          ],
          "用文字替代可能让怕开口者一直不说",
          "担忧指口语练习缺口，不等于公开表演是唯一解决办法。",
        ),
        choice(
          "小组试行时会使用哪些作品？",
          [
            "四位已同意者的作品",
            "六位提交者的全部作品",
            "十二人尚未写出的作品",
          ],
          "四位已同意者的作品",
          "两位尚未确认的学员不能被代替决定，旁听也不等于同意公开。",
        ),
        choice(
          "选择方案乙是否已经解决全班的口语练习？",
          [
            "没有，还要另议活动形式",
            "已经，每人都现场说了六分钟",
            "已经，六份反馈就是口语成绩",
          ],
          "没有，还要另议活动形式",
          "记录保留尚未解决的问题，不用试行名称或反馈代替技能证据。",
        ),
        choice(
          "两人不清楚作品形式如何选择后，方宁怎样处理？",
          [
            "补写说明且不扩大六份反馈的范围",
            "删除两份意见再称全体满意",
            "把九人留下说成九人全部交反馈",
          ],
          "补写说明且不扩大六份反馈的范围",
          "六人反馈、九人留下是不同范围；修订回应实际疑问。",
        ),
        typing(
          "用课文承认合理点、与‘但’配合的两字填空：异议____有道理，但公开表演不是唯一练习。",
          "固然",
          "固然先承认异议有道理，但引出方法仍有其他可能。",
        ),
      ],
      pronunciation: [
        pron(
          "异议固然有道理，但方法还可商量。",
          "Yìyì gùrán yǒu dàolǐ, dàn fāngfǎ hái kě shāngliang.",
          [
            "Ngắt nhẹ trước 但, đọc rõ phần thừa nhận lẫn phần còn bàn; không tăng giọng như đang phủ nhận mọi ý kiến của người kia.",
            "Pause lightly before 但 and retain both the concession and open method; avoid a sharp rise that sounds like dismissing the whole objection.",
            "但前轻停，承认与可商量部分都读清，不用突然抬高声音造成全部否定对方的感觉。",
          ],
        ),
        pron(
          "至于口语活动，则另议形式与时间。",
          "Zhìyú kǒuyǔ huódòng, zé lìng yì xíngshì yǔ shíjiān.",
          [
            "Đọc 至于口语活动 thành nhóm chủ đề rồi ngắt; nhấn 另议 để hoạt động tương lai không nghe như đã hoàn thành trong buổi giới thiệu.",
            "Group 至于口语活动 as the topic, pause, then stress 另议 so future practice is not heard as already completed in the showcase.",
            "至于口语活动成组后轻停，另议有重音，明确未来待议，不让听者误以为已在成果展完成。",
          ],
        ),
      ],
      tasks: [
        task(
          "writing",
          [
            "Viết ghi chép quyết định: phân biệt ba trạng thái học viên, so sánh thời gian, giữ phản biện, giới hạn thử và sửa theo phản hồi.",
            "Write a decision record distinguishing learner states, comparing timing, retaining the objection, bounding the trial and revising from feedback.",
            "写决定记录，分三种状态、比时间、留异议、定试行边界并按反馈修订。",
          ],
          "小组有十二人，六人交作品，四人同意公开，两人未定，提交不能等于准备上台。甲方案每人六分钟，十二人已需七十二分钟，超过四十分钟。乙方案用三十分钟展示、十分钟讨论，虽能控制时间，仍不能保证全班练口语。周明担心文字替代让怕说的人一直不说，这个异议保留。我们先用四位已同意者的作品试行，至于口语活动，则另议。事后九人留下、六人反馈，两人不清楚形式选择，需补说明，不称全体满意，也不说所有目标已经完成。",
          [
            "So sánh và phạm vi số người đúng, giữ phản biện và vấn đề nói chưa giải quyết.",
            "Keep the comparison and participant counts accurate while retaining the objection and unresolved speaking need.",
            "比较人数范围准确，保留异议与未解决的口语问题。",
          ],
          [
            "Dùng 至于…则… tách việc đang làm khỏi việc chờ; kết bằng sửa cụ thể thay khẩu hiệu thành công.",
            "Use 至于…则… to separate current and pending work; end with a specific revision rather than a success slogan.",
            "用至于则分当前与待议，结尾写具体修订而非成功口号。",
          ],
        ),
        task(
          "speaking",
          [
            "Trình bày phương án thử với người ủng hộ nói trước cả lớp: thừa nhận mục tiêu, giải thích giới hạn và mời bàn hoạt động nói riêng.",
            "Present the trial to someone favoring whole-class speaking: concede the goal, explain limits and invite separate speaking-activity design.",
            "向主张全班公开发言者介绍试行，承认目标，解释限制，并邀请另议口语活动。",
          ],
          "你担心怕开口的人只选文字，这个异议固然有道理，但不能因此说公开表演是唯一练习。十二人各讲六分钟已经要七十二分钟，超过四十分钟；目前也只有四人同意公开，不能替两位未确认者决定。我们先试三十分钟作品交流和十分钟讨论，不把它叫全班口语检查。至于自愿的小组口语活动，则一起另议形式与时间。反馈还要看理解与讨论机会，不能只数作品。九人留下不等于九人都反馈，已经提出的形式选择疑问要补说明，未解决的口语问题也要继续保留。",
          [
            "Phản hồi công bằng, giữ giới hạn thời gian và đồng ý, mở bước tiếp theo mà chưa hứa đã giải quyết.",
            "Respond fairly, retain timing and consent limits and open a next step without claiming resolution.",
            "公平回应，保留时间同意限制，提出下一步而不说问题已解决。",
          ],
          [
            "Đọc số và 固然…但… rõ, ngắt khi chuyển sang hoạt động tương lai để dễ theo dõi.",
            "Make counts and 固然…但… clear; pause when moving to the future activity.",
            "人数与固然但清楚，转向未来活动时停顿，便于跟随论证。",
          ],
        ),
      ],
      review: [
        [
          "Che bài, tính thời lượng phương án A và nêu vì sao nộp bài chưa chứng minh đã đồng ý công khai hay đủ kỹ năng nói.",
          "Hide the text, calculate Plan A's duration and explain why submission establishes neither sharing consent nor speaking proficiency.",
          "遮课文算甲时长，说明提交为何不能证明公开同意或口语能力。",
        ],
        [
          "Tạo bảng hai phương án ở nhóm của bạn: điều đã biết, thiếu gì, phản biện nào giữ lại, khi nào và theo dấu hiệu nào sẽ sửa.",
          "Create a two-plan comparison for your group: known facts, gaps, retained objections and when and on what evidence to revise.",
          "为小组做两方案表，列已知缺口保留异议以及何时根据什么证据修订。",
        ],
      ],
    },
  ] satisfies Draft[]
).map(make);
