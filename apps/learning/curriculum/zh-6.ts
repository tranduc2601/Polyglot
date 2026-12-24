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
  minLength: 180,
  maxLength: 700,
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
  const id = "zh-6-" + String(index + 1).padStart(2, "0");
  return {
    id,
    courseId: "zh-6",
    title: l(draft.title),
    skill: "reading",
    level: 6,
    minutes: 45,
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
      band: "Chinese 6",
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
  id: "zh-6",
  language: "zh",
  title: l([
    "Tiếng Trung 6: giả thuyết, ngoại lệ và diễn giải",
    "Chinese 6: hypotheses, exceptions and interpretation",
    "中文六级：假设、例外与解释",
  ]),
  description: l([
    "Đọc lập luận dài, kiểm tra điều kiện và nguồn, giữ sắc thái khi tổng hợp, phản hồi hoặc sửa cách diễn giải.",
    "Read sustained arguments, examine conditions and sources, and retain nuance when synthesizing, responding or revising an interpretation.",
    "阅读较长论证，检查条件与来源，在综合回应与修正解释时保留层次。",
  ]),
  level: "Chinese 6",
  lessonCount: 10,
  script: "Simplified",
};

export const lessons: ContentLesson[] = (
  [
    {
      title: [
        "Điểm tăng: quan sát hay nguyên nhân?",
        "Higher scores: observation or cause?",
        "分数上升：观察还是原因",
      ],
      text: "图书馆阅读小组试用一套新卡片。十位志愿者在第一周回答十道理解题，平均答对六道；三周后又做一次，平均答对八道。组织者在草稿中写，新卡片使所有学员的阅读能力明显提高。顾言觉得值得高兴，却在发布前问，记录究竟能支持多大的结论？\n\n他们查看原表，发现第二次有两道题换得更简单，另八道与第一次相同。十人这三周都参加讨论，其中六人还在家重读了文章。卡片、讨论、重复题目和个人复习同时发生，没有一项被单独观察。换言之，目前知道的是这十人在两次不同条件的活动中平均答对数增加，不是全部学员的能力已被测清。\n\n组织者说，即使题目有变化，十人中多数觉得卡片方便，总不能把进步完全否定吧。顾言回答，便利感是真实意见，分数增加也应保留；问题在于从同时发生跳到导致。若把这些意见删掉会失去信息，若把它们当成因果证明又会扩大。她建议分开记录使用体验、答题变化与可能解释。\n\n有人提出，下次找不使用卡片的学员比较就行。然而，愿意参加的人可能本来更爱阅读，两组起点未必一致，比较仍有缺口。顾言建议先记录参加前的情况、题目难度与额外复习，再在自愿者中讨论怎样安排较可比的任务。即使比较更细，也要说明没有测到的因素，不保证一次活动就证明原因。\n\n小组把要检验的假设写成，在其他条件较接近时，新卡片可能帮助整理文章线索。下一次使用同样时长和经过核对的不同题目，记录卡片使用、讨论和课外复习，并让报告同时展示不支持假设的结果。如果有人退出，不能只留下成绩提高者，再说所有参加者都进步。\n\n最后草稿改成，十位志愿者的平均答对数从六道升到八道，多数认为卡片方便；由于题目与复习条件同时改变，尚不能把增加全部归因于卡片。原来的好消息没有被抹去，却附上了范围、条件和下一步。顾言说，谨慎不是永远不作判断，而是让观察、假设与证明各有位置，方便后来的人继续检查。",
      translation: [
        "Nhóm đọc ở thư viện thử một bộ thẻ mới. Tuần đầu, mười người tình nguyện trả lời mười câu đọc hiểu, trung bình đúng sáu câu; ba tuần sau làm lần nữa, trung bình đúng tám. Người tổ chức viết trong bản nháp rằng thẻ mới khiến khả năng đọc của mọi học viên tăng rõ rệt. Cố Ngôn thấy đáng mừng nhưng hỏi trước khi công bố: hồ sơ thật sự hỗ trợ được kết luận rộng tới đâu?\n\nKiểm tra bảng gốc, họ thấy lần thứ hai đổi hai câu thành dễ hơn, tám câu còn lại giống lần đầu. Cả mười người đều thảo luận trong ba tuần, sáu người còn đọc lại bài ở nhà. Thẻ, thảo luận, câu hỏi lặp và ôn cá nhân xuất hiện đồng thời, chưa yếu tố nào được quan sát riêng. Nói cách khác, điều đang biết là mười người này tăng số câu đúng trung bình giữa hai hoạt động có điều kiện khác nhau; chưa phải đã đo rõ khả năng của toàn bộ học viên.\n\nNgười tổ chức nói dù câu hỏi có đổi thì đa số trong mười người thấy thẻ tiện, đâu thể phủ nhận hoàn toàn tiến bộ. Cố đáp cảm nhận tiện lợi là ý kiến thật và số câu đúng tăng cũng cần giữ. Vấn đề là bước từ cùng xảy ra sang gây ra. Xóa các ý kiến làm mất thông tin, nhưng dùng chúng làm chứng minh nhân quả lại mở rộng quá mức. Cô đề nghị ghi riêng trải nghiệm sử dụng, thay đổi khi trả lời và các cách giải thích có thể.\n\nMột người đề xuất lần sau so với học viên không dùng thẻ là được. Tuy nhiên, người tự nguyện tham gia có thể vốn thích đọc hơn, điểm xuất phát hai nhóm chưa chắc tương đương nên đối chiếu vẫn có thiếu sót. Cố đề nghị ghi hoàn cảnh trước khi tham gia, độ khó và việc ôn thêm, rồi bàn trong nhóm tình nguyện cách bố trí nhiệm vụ dễ so hơn. Dù đối chiếu chi tiết hơn vẫn cần nêu các yếu tố chưa đo, không bảo đảm một hoạt động đã chứng minh nguyên nhân.\n\nNhóm viết giả thuyết cần kiểm tra: khi những điều kiện khác tương đối gần nhau, thẻ mới có thể giúp sắp xếp manh mối trong bài. Lần tiếp theo dùng cùng thời lượng và những câu khác đã đối chiếu, ghi dùng thẻ, thảo luận, ôn ngoài giờ và đưa vào báo cáo cả kết quả không ủng hộ giả thuyết. Nếu có người rời hoạt động, không thể chỉ giữ người tăng điểm rồi nói mọi người tham gia đều tiến bộ.\n\nBản nháp cuối nêu mười tình nguyện viên tăng trung bình từ sáu lên tám câu đúng, đa số thấy thẻ tiện; vì câu hỏi và điều kiện ôn cùng thay đổi nên chưa thể quy toàn bộ mức tăng cho thẻ. Tin vui vẫn giữ cùng phạm vi, điều kiện và bước tiếp. Cố nói thận trọng không phải mãi không đánh giá, mà để quan sát, giả thuyết và chứng minh ở đúng vị trí để người sau tiếp tục kiểm tra.",
        "A library reading group trials new cards. In week one, ten volunteers answer ten comprehension questions, averaging six correct. Three weeks later they average eight. The organizer drafts a claim that the cards have clearly improved every learner's reading ability. Gu Yan welcomes the news but asks how broad a conclusion the record supports.\n\nChecking the original sheet, they find two second-round questions were made easier and the other eight repeat the first set. All ten joined discussions, and six reread the article at home. Cards, discussion, repeated questions and individual review occurred together, without separate observation of any factor. In other words, these ten increased their average correct count between activities with different conditions; the ability of all learners was not fully measured.\n\nThe organizer argues that even with changed questions, most of the ten found the cards convenient, so progress should not be denied entirely. Gu agrees that convenience opinions and the increased count should remain. The problem is moving from occurring together to causing. Deleting opinions loses information, while treating them as causal proof expands their meaning. She suggests separate records for user experience, answer changes and possible explanations.\n\nSomeone proposes comparison with learners who do not use cards next time. However, volunteers may already enjoy reading more, and the groups may not start alike. Gu proposes documenting starting conditions, question difficulty and additional review, then discussing more comparable tasks with volunteers. Even a closer comparison should name unmeasured factors rather than promise that one activity establishes a cause.\n\nThe group formulates a hypothesis: with other conditions relatively similar, the cards may help organize textual clues. Next time, equal-duration tasks will use checked, different questions. They will record card use, discussion and outside review, including results that do not support the hypothesis. If participants withdraw, retaining only those whose scores rose cannot justify claiming improvement for everyone.\n\nThe final draft reports the ten volunteers' average rising from six to eight and most finding the cards convenient. Because question and review conditions changed together, the whole increase cannot yet be attributed to cards. Good news remains alongside scope, conditions and a next step. Gu explains that caution does not prohibit all judgment; it distinguishes observation, hypothesis and proof for later examination.",
      ],
      objectives: [
        [
          "Tách tăng điểm quan sát được khỏi kết luận về nguyên nhân và toàn bộ kỹ năng.",
          "Separate an observed score increase from claims about its cause and overall ability.",
          "区分分数变化观察与原因、整体能力结论。",
        ],
        [
          "Nêu giả thuyết kiểm tra được, giữ kết quả không thuận lợi và giới hạn đối chiếu.",
          "Formulate a testable hypothesis while retaining unfavorable results and comparison limits.",
          "提出可检查假设，保留不利结果与比较限制。",
        ],
      ],
      points: [
        point(
          [
            "即使…也… giữ giới hạn khi nhượng bộ",
            "即使…也… retains limits while conceding",
            "即使也：让步而保留限制",
          ],
          [
            "即使…也… cho thấy dù chấp nhận một điều, kết luận sau vẫn đứng; không nói điều giả định chắc chắn xảy ra. Thừa nhận điểm tăng và cảm nhận tiện lợi rồi nêu vì sao chúng chưa chứng minh nguyên nhân, thay vì xóa toàn bộ quan sát.",
            "即使…也… keeps a conclusion in place even when a condition is conceded, without asserting that a hypothetical condition occurred. Retain higher counts and convenience reports while explaining why they do not yet prove a cause.",
            "即使也表示接受某条件后结论仍成立，不把假设条件说成已经发生。应保留分数增加与便利意见，再说明它们为何还不能证明原因，而非删除所有观察。",
          ],
          [
            [
              "即使分数增加，也不能只归因于卡片。",
              "Jíshǐ fēnshù zēngjiā, yě bù néng zhǐ guīyīn yú kǎpiàn.",
              "Dù điểm tăng cũng chưa thể chỉ quy cho thẻ.",
              "Even if scores rise, the increase cannot be attributed only to cards.",
              "原因边界",
            ],
            [
              "即使比较更细，也要说明未测的因素。",
              "Jíshǐ bǐjiào gèng xì, yě yào shuōmíng wèi cè de yīnsù.",
              "Dù so sánh kỹ hơn vẫn phải nêu yếu tố chưa đo.",
              "Even a closer comparison must name unmeasured factors.",
              "比较限制",
            ],
          ],
        ),
        point(
          [
            "换言之 diễn lại mà không tăng bằng chứng",
            "换言之 restates without adding evidence",
            "换言之：重述而不增加证据",
          ],
          [
            "换言之 báo rằng đang diễn cùng nội dung theo cách khác; vế sau phải giữ người, điều kiện và mức chắc chắn. Nếu đổi ‘mười người tăng số đúng’ thành ‘mọi người tăng năng lực’ thì đã thêm kết luận, không còn là diễn lại trung thực.",
            "换言之 signals a restatement that must preserve people, conditions and certainty. Replacing ten people's higher correct count with everyone's improved ability adds a claim rather than faithfully rephrasing the observation.",
            "换言之说明用另一说法表达同一内容，后句须保留对象条件与确定程度。把十人答对数增加改成所有人能力提高，就增加结论，不再是忠实重述。",
          ],
          [
            [
              "条件同时改变，换言之，原因尚未分清。",
              "Tiáojiàn tóngshí gǎibiàn, huàn yán zhī, yuányīn shàngwèi fēnqīng.",
              "Các điều kiện cùng đổi; nói cách khác, chưa tách rõ nguyên nhân.",
              "Conditions changed together; in other words, the cause is not yet isolated.",
              "范围保持",
            ],
            [
              "这是待检验的假设，换言之，并非已经证明。",
              "Zhè shì dài jiǎnyàn de jiǎshè, huàn yán zhī, bìngfēi yǐjīng zhèngmíng.",
              "Đây là giả thuyết chờ kiểm tra, tức chưa được chứng minh.",
              "This is a hypothesis awaiting testing, not an established result.",
              "假设状态",
            ],
          ],
        ),
      ],
      vocabulary: vocab(
        "同时|tóngshí|cùng lúc|at the same time|在同一时候;导致|dǎozhì|dẫn tới|cause or lead to|引起结果;因素|yīnsù|yếu tố|factor|影响事情的条件;重复|chóngfù|lặp lại|repeat|再次出现;难度|nándù|độ khó|difficulty|困难程度;比较|bǐjiào|so sánh|compare|看异同;对照|duìzhào|đối chiếu|comparison|相互参照;起点|qǐdiǎn|điểm xuất phát|starting point|开始的状态;假设|jiǎshè|giả thuyết|hypothesis|待检验解释;证据|zhèngjù|bằng chứng|evidence|支持判断的材料;一致|yízhì|nhất quán|consistent|没有差别或冲突;参与|cānyù|tham gia|participate|加入活动;解释|jiěshì|giải thích|explanation|说明含义或原因;倾向|qīngxiàng|xu hướng|tendency|较容易朝某方向;暂时|zànshí|tạm thời|for now|目前一段时间;谨慎|jǐnshèn|thận trọng|cautious|仔细考虑限制",
      ),
      questions: [
        choice(
          "第二次答题与第一次相比，有什么变化？",
          ["两题更简单，八题重复", "十题全新且难度已校准", "十题全部变得更难"],
          "两题更简单，八题重复",
          "题目并非条件完全相同的独立测量，不能直接扩大成能力证明。",
        ),
        choice(
          "目前最直接有记录的变化是什么？",
          [
            "十人平均答对数从六到八",
            "全体学员阅读能力已测清",
            "卡片被证明是唯一原因",
          ],
          "十人平均答对数从六到八",
          "记录给出这十人的答题数变化，不能涵盖未参加者或全部能力。",
        ),
        choice(
          "顾言是否要求删除方便意见和分数增加？",
          [
            "没有，她要求保留并分开解释",
            "是，她否认任何记录存在",
            "没有，她把方便意见当作因果证明",
          ],
          "没有，她要求保留并分开解释",
          "保留观察与体验，同时限制因果推断，不是全盘否定。",
        ),
        choice(
          "只找不用卡片的人比较，仍有什么缺口？",
          [
            "两组起点和阅读倾向可能不同",
            "不用卡片者必定毫无进步",
            "自愿者已经代表所有学员",
          ],
          "两组起点和阅读倾向可能不同",
          "未核对起点和其他条件，不能把组间差别全部归因于卡片。",
        ),
        choice(
          "有人退出后，报告应该避免哪种做法？",
          [
            "只保留提高者再称全体进步",
            "说明退出和缺失结果",
            "保留不支持假设的观察",
          ],
          "只保留提高者再称全体进步",
          "选择性删除会改变参加者范围与结论，缺失也应说明。",
        ),
        choice(
          "最终草稿为什么更便于继续检查？",
          [
            "区分观察、条件、假设和下一步",
            "已经证明所有因素都无关",
            "不再保留任何好消息",
          ],
          "区分观察、条件、假设和下一步",
          "它保留增加与便利，说明不能全部归因，并提出可继续检查的方向。",
        ),
        typing(
          "用课文引出同义重述的三字填空：多个条件同时改变，____，原因尚未分清。",
          "换言之",
          "换言之应保持原对象和确定程度，不能把重述变成更强结论。",
        ),
      ],
      pronunciation: [
        pron(
          "即使分数上升，也不能只归因于卡片。",
          "Jíshǐ fēnshù shàngshēng, yě bù néng zhǐ guīyīn yú kǎpiàn.",
          [
            "Giữ 即使…也… thành cặp, ngắt trước 也; đọc rõ 不能只 để giới hạn nguyên nhân không bị mất khi nêu tin vui.",
            "Keep 即使…也… paired, pause before 也 and make 不能只 audible so the causal limit survives the positive news.",
            "即使与也成对，也前轻停，不能只读清，不因前半句好消息而吞掉归因限制。",
          ],
        ),
        pron(
          "换言之，这是尚待检验的假设。",
          "Huàn yán zhī, zhè shì shàng dài jiǎnyàn de jiǎshè.",
          [
            "Ngắt sau 换言之, nhóm 尚待检验 với 假设; nhấn phần chờ kiểm tra vừa đủ, tránh đọc như kết luận đã chắc.",
            "Pause after 换言之 and group 尚待检验 with 假设, making its pending status audible rather than sounding conclusive.",
            "换言之后轻停，尚待检验与假设成组，待检验有适度重音，不读成已经确定的结论。",
          ],
        ),
      ],
      tasks: [
        task(
          "writing",
          [
            "Viết báo cáo thay bản nháp: giữ số liệu, nêu ít nhất ba yếu tố cùng đổi, giới hạn mẫu và đề xuất kiểm tra tiếp kể cả kết quả không thuận.",
            "Replace the draft with a report retaining counts, at least three concurrent factors, sample limits and a next check including unfavorable results.",
            "改写报告，保留数字，说明至少三项同时因素、样本限制与包含不利结果的下一步。",
          ],
          "十位志愿者三周后平均答对数从六道升到八道，多数认为卡片方便。这些观察值得保留，却不能说所有学员阅读能力已明显提高。第二次两题变简单、八题重复，十人还参加讨论，六人在家重读，多个因素同时改变。即使增加真实，也尚不能全部归因于卡片。我们假设其他条件较接近时，卡片可能帮助整理线索，下次核对题目与时长，记录起点、使用和额外复习。比较组也可能原本更爱阅读，应说明未测因素。退出者与不支持假设的结果不能删掉，只留下提高者会改变范围。换言之，下一步是检查解释，不是先宣布唯一原因已证明。",
          [
            "Số liệu và đối tượng đúng, giữ trải nghiệm, ít nhất ba yếu tố, thiếu dữ liệu và kiểm tra tiếp.",
            "Retain correct counts and people, experience, three factors, missing data and further checking.",
            "数字对象准确，体验三因素缺失信息与后续检查齐全。",
          ],
          [
            "Dùng 即使…也… và 换言之 giữ mức chắc chắn; phân biệt quan sát, giả thuyết và chứng minh.",
            "Use 即使…也… and 换言之 without increasing certainty; distinguish observation, hypothesis and proof.",
            "即使也与换言之不扩大确定程度，观察假设证明分清。",
          ],
        ),
        task(
          "speaking",
          [
            "Phản hồi người muốn công bố thẻ đã làm mọi người giỏi hơn: thừa nhận tin vui, chỉ giới hạn và nêu một hướng so sánh có điều kiện.",
            "Respond to someone claiming cards improved everyone: acknowledge good news, identify limits and propose a qualified comparison.",
            "回应卡片使所有人提高的说法，承认好消息，指出限制，提出有条件比较。",
          ],
          "我也高兴看到平均答对数从六到八，而且多数参加者觉得卡片方便；我不是要把这些意见删掉。不过这里是十位志愿者，两次题目不同，讨论和家里复习也同时发生。即使答对数增加，也不能直接说全部学员能力已测清，更不能只归因于卡片。下次可以比较较相近的任务，但不使用卡片的人起点可能不同，不能只看最后分数。我们要记录原来情况、题目难度和额外复习，保留退出与不支持假设的结果。换言之，把可能帮助整理线索作为待检验解释，比先宣布原因确定更清楚。比较更细仍有未测因素，可以作有限判断，却不能承诺一次就证明全部。",
          [
            "Đáp lại đúng ý, không xóa quan sát; nêu đối tượng, yếu tố cùng đổi, đối chiếu và giới hạn còn lại.",
            "Respond fairly without deleting observations; name people, concurrent factors, comparison and remaining limits.",
            "公平回应并保留观察，对象同时因素比较与剩余限制清楚。",
          ],
          [
            "Đọc số rõ, ngắt trước giới hạn và bước tiếp; không dùng giọng chắc chắn cho giả thuyết.",
            "Make counts audible, pause before limits and next steps, and avoid presenting a hypothesis with certainty.",
            "数字清楚，限制与下一步前停顿，不把假设读成确定事实。",
          ],
        ),
      ],
      review: [
        [
          "Che bài, kể ba yếu tố ngoài thẻ và sửa câu ‘mọi người tăng năng lực’ thành quan sát đúng phạm vi.",
          "Hide the text, recall three non-card factors and replace everyone's improved ability with a scoped observation.",
          "遮课文回忆三项卡片外因素，把全体能力提高改成有范围观察。",
        ],
        [
          "Viết một giả thuyết về cách học của bạn, nêu điều cần đối chiếu và kết quả nào sẽ khiến bạn sửa giải thích.",
          "Formulate a study-method hypothesis, comparison needs and a result that would make you revise it.",
          "写学习方法假设，说明比较需要及什么结果会让你修正解释。",
        ],
      ],
    },
    {
      title: [
        "Đủ để vào danh sách chưa phải đã công bố",
        "Eligibility for a list is not publication",
        "进入名单不等于已经发布",
      ],
      text: "校园社团准备一份旧照片展册，并考虑以后做网页。为分清用途，小组先写本次流程：只有获得本用途同意、写清来源并完成检查，才可进入待发布名单；名单不保证发布日期。另一条写，除非新用途与原同意一致，否则必须重新询问。一个条件满足不等于全部完成。\n\n林青收到甲照片的回复，持有人同意用于本次纸本展册。她认为既然已经同意，把它放到以后网页也没问题。孙河指出，纸本与网页是两种用途，这份回复没有包含后者。把照片缩小或去掉姓名也不会把原同意自动扩大。甲可按纸本流程继续，网页用途则仍需问，不能借助形式变化跳过范围。\n\n乙照片的持有人同意本次用途，但转交者只写朋友提供，原始来源尚未核对，负责人也未完成检查。林青问，有同意总可以先进入名单吧。孙河请她读只有后面的三个并列条件：同意是必要部分，不是独自足够。照片暂留内部整理表，不能把表的名称改成待发布名单，仿佛剩下两项就消失。\n\n临近截止，有人建议为赶进度先公开再补来源。负责人没有把紧急当作新授权，而是允许继续整理未公开材料，待缺项核对后再决定。孙河也提醒，全部三项满足只说明可按流程提交，不说明页面已上线，更不能保证展册按时印好；印刷安排与展示许可是另外的进度，报告应分栏记录。\n\n后来乙的原始来源核实，检查完成，负责人把它加入纸本待发布名单。甲仍未得到网页答复，记录保持网页待询问，而非被删除或写成拒绝。下一次若改用途，需要再看同意范围；不能从没有回复推断永久允许，也不能从等待推断持有人反对所有展示。\n\n最终进度表分为来源、用途同意、检查和实际发布四栏，每一栏都写日期与负责的人。林青把已获全部授权并发布改成，乙已完成纸本入列检查，甲网页用途尚待回复，实际发布时间另定。孙河说，这样保留约定中的差别，避免以后的人把准备阶段当成最后结果。这张表只说明本次社团流程，不自动代表其他场合的全部安排。",
      translation: [
        "Câu lạc bộ trong trường chuẩn bị tập giới thiệu ảnh cũ và cân nhắc làm trang web về sau. Để không trộn các mục đích, nhóm viết quy trình lần này: chỉ khi có đồng ý cho đúng mục đích, ghi rõ nguồn và hoàn tất kiểm tra mới được vào danh sách chờ công bố; danh sách chưa bảo đảm ngày công bố. Điều khác nói trừ khi mục đích mới trùng phạm vi đồng ý cũ, nếu không phải hỏi lại. Đạt một điều kiện chưa có nghĩa đã xong mọi việc.\n\nLâm Thanh nhận trả lời cho ảnh A: người giữ ảnh đồng ý dùng trong tập giấy lần này. Cô nghĩ đã đồng ý thì sau này đưa lên web cũng ổn. Tôn Hà chỉ ra giấy và web là hai mục đích, câu trả lời chưa gồm mục đích sau. Thu nhỏ ảnh hoặc bỏ tên cũng không tự mở rộng sự đồng ý. Ảnh A tiếp tục quy trình giấy, còn dùng trên web vẫn phải hỏi, không nhờ đổi hình thức để bỏ qua phạm vi.\n\nNgười giữ ảnh B đồng ý mục đích lần này, nhưng người chuyển chỉ ghi do bạn cung cấp; nguồn gốc chưa đối chiếu và người phụ trách chưa kiểm tra xong. Lâm hỏi có đồng ý thì chắc được vào danh sách trước. Tôn yêu cầu đọc ba điều kiện song song sau 只有: đồng ý là phần cần thiết, chưa đủ một mình. Ảnh tạm ở bảng sắp xếp nội bộ; không thể đổi tên bảng thành danh sách chờ công bố như thể hai phần thiếu biến mất.\n\nGần hạn, có người đề nghị công khai trước, bổ sung nguồn sau để kịp tiến độ. Người phụ trách không xem sự gấp là quyền mới, chỉ cho tiếp tục sắp xếp tư liệu chưa công khai rồi quyết định sau khi kiểm tra phần thiếu. Tôn nhắc cả ba điều kiện đạt chỉ nói được nộp theo quy trình, chưa nói trang đã lên mạng hay tập giấy chắc in đúng hẹn. Lịch in và phép giới thiệu là các tiến độ khác, báo cáo cần ghi cột riêng.\n\nSau đó, nguồn gốc ảnh B được xác nhận, kiểm tra xong và người phụ trách đưa vào danh sách chờ công bố bản giấy. Ảnh A vẫn chưa có trả lời về web; hồ sơ giữ trạng thái đang chờ hỏi thay vì xóa hay ghi bị từ chối. Lần tới đổi mục đích phải xem lại phạm vi. Chưa trả lời không thể suy thành cho phép mãi, đang chờ cũng không thể suy thành người giữ ảnh phản đối mọi cách giới thiệu.\n\nBảng cuối có bốn cột: nguồn, đồng ý theo mục đích, kiểm tra và công bố thực tế; mỗi cột ghi ngày, người chịu trách nhiệm. Lâm sửa câu đã được toàn quyền và công bố thành B hoàn tất kiểm tra vào danh sách giấy, mục đích web của A còn chờ, thời gian công bố thực tế sẽ định riêng. Tôn nói giữ khác biệt trong thỏa thuận giúp người sau không lẫn chuẩn bị với kết quả cuối; bảng chỉ mô tả quy trình câu lạc bộ lần này.",
        "A campus club prepares an old-photo booklet and considers a later website. To separate uses, it writes a procedure for this project: only with consent for the intended use, a clear source and completed checking may an item enter the pending-publication list. Listing does not guarantee a publication date. Another clause requires a fresh inquiry unless the new use matches the original consent. Meeting one condition does not complete everything.\n\nLin Qing receives approval for Photo A in this paper booklet. She assumes a later website will also be acceptable. Sun He notes that paper and web are different uses and the reply does not cover the latter. Shrinking an image or removing a name does not automatically expand that reply. Paper preparation may continue, while web use still needs an inquiry. Changing format cannot erase scope.\n\nPhoto B's holder agrees to the intended use, but its intermediary labels the source only as a friend's contribution. The original source remains unchecked and the coordinator has not completed review. Lin asks whether consent allows immediate listing. Sun points to the three parallel conditions after 只有: consent is necessary, not sufficient by itself. B stays in an internal preparation table, whose name cannot be changed to a publication list as though the other two requirements disappeared.\n\nNear the deadline, someone suggests publishing first and adding the source later. The coordinator treats urgency as no new authorization, allowing only continued preparation of unpublished material until gaps are checked. Sun adds that satisfying all three permits submission through the procedure, not a claim that the webpage is live or printing guaranteed on time. Printing schedules and display permission need separate report columns.\n\nB's original source is later verified and review completed, so the coordinator lists it for paper publication. A's web reply remains pending, recorded neither as rejection nor deleted. A changed future use requires another scope check. Silence cannot establish permanent permission, and waiting does not establish opposition to every display.\n\nThe final table separates source, use-specific consent, checking and actual publication, with dates and owners. Lin revises a claim of full authorization and publication into a bounded progress report. Preserving distinctions helps later readers separate preparation from final results. The table describes this club procedure, not every arrangement in other settings.",
      ],
      objectives: [
        [
          "Phân biệt điều kiện cần, các phần song song và kết quả ở giai đoạn sau.",
          "Distinguish necessary conditions, parallel requirements and a later-stage outcome.",
          "区分必要条件、并列要求与后续阶段结果。",
        ],
        [
          "Giữ phạm vi mục đích, ngoại lệ và trạng thái chờ trong lời thuật quy trình.",
          "Retain use scope, exceptions and pending status when reporting a procedure.",
          "转述流程保留用途范围、例外与等待状态。",
        ],
      ],
      points: [
        point(
          [
            "只有…才… và điều kiện song song",
            "只有…才… with parallel conditions",
            "只有才与并列条件",
          ],
          [
            "只有…才… nêu điều kiện cần cho việc sau, không nói mỗi điều kiện riêng đã đủ. Đọc trọn phần giữa 只有 và 才, giữ liên kết của ba yêu cầu, rồi phân biệt được nộp vào quy trình với công bố thực tế hay bảo đảm lịch in.",
            "只有…才… marks a necessary condition, not the sufficiency of each part alone. Read the complete span between 只有 and 才, retain all three joined requirements and separate procedural submission from publication or a guaranteed print schedule.",
            "只有才说明后项所需条件，不说每个部分单独足够。应读完整个只有与才之间的范围，保留三项并列要求，再区分提交资格、实际发布与印刷时间保证。",
          ],
          [
            [
              "只有三项都完成，才可提交入列。",
              "Zhǐyǒu sān xiàng dōu wánchéng, cái kě tíjiāo rù liè.",
              "Chỉ khi cả ba phần xong mới được nộp vào danh sách.",
              "Only after all three parts are complete may it be submitted for listing.",
              "并列完整",
            ],
            [
              "有同意还不够，来源与检查也须完成。",
              "Yǒu tóngyì hái bú gòu, láiyuán yǔ jiǎnchá yě xū wánchéng.",
              "Có đồng ý vẫn chưa đủ, nguồn và kiểm tra cũng phải xong.",
              "Consent alone is insufficient; source and checking must also be complete.",
              "必要非单独充分",
            ],
          ],
        ),
        point(
          [
            "除非…否则… không xóa yêu cầu khác",
            "除非…否则… does not erase other requirements",
            "除非否则不取消其他要求",
          ],
          [
            "除非…否则… đặt ngoại lệ cho hành động được nêu: nếu mục đích không trùng thì phải hỏi lại. Mục đích trùng chỉ loại bước hỏi lại theo điều này, không tự hoàn tất nguồn, kiểm tra hay công bố; lời thuật phải giữ đúng hành động mà ngoại lệ chi phối.",
            "除非…否则… sets an exception for the named action: a nonmatching use requires another inquiry. Matching use removes that inquiry under this clause, not source checks, review or publication. Report exactly which action the exception governs.",
            "除非否则为所说行动设置例外，用途不一致就须重新询问。一致只按此条免去再次询问，不自动完成来源检查或发布；转述要保留例外具体支配的行动。",
          ],
          [
            [
              "除非用途一致，否则必须再问。",
              "Chúfēi yòngtú yízhì, fǒuzé bìxū zài wèn.",
              "Trừ khi mục đích trùng, nếu không phải hỏi lại.",
              "Unless the use matches, another inquiry is required.",
              "询问例外",
            ],
            [
              "用途一致，也不等于页面已经上线。",
              "Yòngtú yízhì, yě bù děngyú yèmiàn yǐjīng shàngxiàn.",
              "Mục đích trùng cũng chưa có nghĩa trang đã lên mạng.",
              "Matching use still does not mean the page is live.",
              "状态区别",
            ],
          ],
        ),
      ],
      vocabulary: vocab(
        "用途|yòngtú|mục đích sử dụng|intended use|使用目的;一致|yízhì|trùng khớp|match|相同不冲突;除非|chúfēi|trừ khi|unless|提出例外条件;否则|fǒuzé|nếu không|otherwise|不满足前项时;并列|bìngliè|song song|parallel|各项同列;必要|bìyào|cần thiết|necessary|缺少则不成立;足够|zúgòu|đủ|sufficient|达到所需;原始|yuánshǐ|gốc ban đầu|original|最初的;持有人|chíyǒurén|người đang giữ|holder|拥有或保存的人;授权|shòuquán|cho quyền|authorization|给予某项权限;核实|héshí|xác nhận thực|verify|检查是否准确;截止|jiézhǐ|hạn kết thúc|deadline closure|到时停止;待发布|dài fābù|chờ công bố|pending publication|尚未公开发布;分栏|fēnlán|chia cột|separate columns|按类别列栏;进度|jìndù|tiến độ|progress|进行到的阶段;推断|tuīduàn|suy ra|infer|据材料作判断",
      ),
      questions: [
        choice(
          "甲的原同意明确包含哪种用途？",
          ["本次纸本展册", "以后所有网页", "任何未来用途"],
          "本次纸本展册",
          "原回复只覆盖本次纸本，不能因同意二字就扩成无限用途。",
        ),
        choice(
          "缩小照片或去掉姓名能否自动扩大甲的同意？",
          [
            "不能，形式变化不改原范围",
            "能，只要图片更小",
            "能，只要不写持有人",
          ],
          "不能，形式变化不改原范围",
          "文章明确纸本与网页是不同用途，仍需询问。",
        ),
        choice(
          "乙只有用途同意时，缺少什么？",
          ["来源核对和负责人检查", "十二份口语成绩", "纸本用途的原答复"],
          "来源核对和负责人检查",
          "三个并列条件须完整保留，乙未核对来源且检查未完成。",
        ),
        choice(
          "临近截止时负责人允许做什么？",
          ["继续整理未公开材料", "公开后再补所有条件", "替持有人同意网页用途"],
          "继续整理未公开材料",
          "紧急没有变成新授权，整理与发布状态仍分开。",
        ),
        choice(
          "乙进入纸本待发布名单意味着什么？",
          [
            "完成入列检查，发布时点另定",
            "网页已上线且印刷必按时",
            "以后改变用途都不必问",
          ],
          "完成入列检查，发布时点另定",
          "资格与进度、其他用途并非同一状态。",
        ),
        choice(
          "甲没有网页回复时，最准确的记录是哪项？",
          ["网页用途待询问", "永久允许所有用途", "持有人反对所有展示"],
          "网页用途待询问",
          "待回复不等于授权，也不等于全面拒绝。",
        ),
        typing(
          "用流程中与‘否则’配合的两字填空：____用途一致，否则必须重新询问。",
          "除非",
          "除非设置重新询问这一行动的例外，不把其余要求删除。",
        ),
      ],
      pronunciation: [
        pron(
          "只有来源与检查都完成，才可进入名单。",
          "Zhǐyǒu láiyuán yǔ jiǎnchá dōu wánchéng, cái kě jìnrù míngdān.",
          [
            "Nhóm toàn bộ hai điều kiện trước dấu phẩy, đọc rõ 都 và 才; không ngắt khiến nghe như mỗi phần riêng đã đủ.",
            "Keep both conditions together before the comma and make 都 and 才 clear, without pauses suggesting either part alone is sufficient.",
            "来源与检查都完成在逗号前成组，都和才读清，不用停顿让人误听为任一项单独足够。",
          ],
        ),
        pron(
          "除非用途一致，否则必须重新询问。",
          "Chúfēi yòngtú yízhì, fǒuzé bìxū chóngxīn xúnwèn.",
          [
            "Giữ 除非…否则 thành cặp và ngắt nhẹ ở dấu phẩy; 一致 đọc yízhì vì 一 trước thanh bốn, nhấn hành động hỏi lại.",
            "Keep 除非…否则 paired with a light comma pause. Read 一致 as yízhì before fourth-tone zhì, and make the fresh inquiry audible.",
            "除非否则成对，逗号轻停；一致的一在四声致前读yí，重新询问这一行动读清。",
          ],
        ),
      ],
      tasks: [
        task(
          "writing",
          [
            "Viết báo cáo tiến độ A/B theo bốn cột, giữ ngoại lệ hỏi lại, các điều kiện song song và việc công bố chưa chốt.",
            "Report A/B across the four categories, retaining the inquiry exception, parallel requirements and unresolved publication timing.",
            "写甲乙四栏进度，保留再问例外、并列要求与未定发布时间。",
          ],
          "甲已获本次纸本同意，可按纸本流程继续，但网页尚待回复，缩小照片或去掉名字不扩大原范围。乙最初只有同意，来源与检查都未完成，所以暂留内部整理表，不能称已进入待发布名单。后来来源核实、负责人检查完成，乙进入纸本名单，实际发布时间仍另定。只有各项必要条件都满足，才可按流程提交；除非新用途与原同意一致，否则必须再问。这个例外只涉及重新询问，不自动证明发布或印刷完成。报告分来源、用途同意、检查与实际发布，注明日期责任人；未回复写待询问，不写永久授权或全面拒绝。",
          [
            "Đúng trạng thái A/B và phạm vi, không gộp danh sách với công bố hay in đúng hẹn.",
            "Retain A/B states and scopes without equating listing, publication or on-time printing.",
            "甲乙状态范围准确，不把名单等同发布或按时印刷。",
          ],
          [
            "Dùng 只有…才…/除非…否则… đúng phần bị chi phối; tách thông tin đã xong và đang chờ.",
            "Apply 只有…才…/除非…否则… to their actual scope; separate completed and pending information.",
            "只有才除非否则支配范围准确，完成与等待信息分开。",
          ],
        ),
        task(
          "speaking",
          [
            "Giải thích với người muốn công bố cho kịp hạn vì sao đồng ý một mục đích chưa đủ, vẫn có thể làm bước chuẩn bị nào.",
            "Explain to someone rushing publication why use-specific consent is insufficient alone and which preparation can continue.",
            "向赶期限想公开的人解释为何一项同意还不够，以及仍可继续哪些准备。",
          ],
          "我理解你想赶上截止，可紧急不能让原来的三个条件变成一个。只有本用途同意、来源和检查都满足，才可提交入列；入列也不等于已经上线或印刷保证。甲同意的是本次纸本，网页是另一用途，不能因为缩小或匿名就说范围自动扩大。除非新用途与原同意一致，否则必须重新询问，这个例外并不取消来源和检查。乙后来完成核对才进纸本名单，发布时间另定。我们现在可以整理未公开材料，记录缺项与负责的人，不能先公开再补。等待回复写待询问，别把沉默说成永久允许，也别把它说成反对所有展示。",
          [
            "Giữ tiến độ khả thi, ba điều kiện và ngoại lệ đúng; không biến gấp thành quyền mới.",
            "Retain feasible preparation, all conditions and the scoped exception without treating urgency as new authority.",
            "可继续准备、三条件与例外清楚，不把紧急变为新授权。",
          ],
          [
            "Giọng bình tĩnh, đọc rõ 未/不 và danh sách điều kiện; nhấn tên giai đoạn để tránh lẫn.",
            "Use a calm voice, audible negatives and complete conditions; stress stage names to prevent confusion.",
            "语气平静，未不与条件完整读清，阶段名称有适度重音以免混淆。",
          ],
        ),
      ],
      review: [
        [
          "Che bài, nêu ba điều kiện cần và một điều ngoại lệ không tự chứng minh; giải thích trạng thái chờ khác từ chối.",
          "Hide the text, name the three requirements and something the exception does not establish; distinguish pending from rejected.",
          "遮课文说三条件与例外不能证明的一项，再区分待回复和拒绝。",
        ],
        [
          "Tạo quy trình hư cấu của bạn với 只有…才…/除非…否则…, rồi thử một trường hợp đạt một điều kiện mà chưa hoàn tất.",
          "Draft your own fictional procedure with 只有…才…/除非…否则… and test a case meeting one condition without completion.",
          "自拟只有才与除非否则流程，检查一项满足但整体未完成的情形。",
        ],
      ],
    },
    {
      title: [
        "Hai lá thư và giới hạn của người kể",
        "Two letters and a narrator's limits",
        "两封信与叙述者的边界",
      ],
      text: "林云写返乡随笔时，想以母亲从未盼我回来作为结尾。他记得四月十二日收到一封信，母亲说有空再回，不用为一次聚餐赶车。他把这种平静口吻理解为自己来不来都一样，却没有保留后一句，我知道你最近工作忙。初稿用一句绝对判断替代了信里较复杂的关系。\n\n姑姑整理抽屉时找到另一封五月三日的草稿，开头写阿云，菜凉了也没关系，我会留一盏灯。纸没有装进信封，姑姑也不知道为什么未寄。林云突然想把结尾改成，原来母亲每次都在等我。老师问，这份草稿确实写了等待，可它能证明每次吗？未寄的原因又能由一句话补齐吗？\n\n姑姑说母亲那阵常把想说的话写下又改，似乎怕给孩子压力。前半句是她见过的习惯，后半句是她的解释。林云还找到五月四日的一次电话记录，显示自己拨过电话，没有接通。记录没有说明母亲当时在哪里、是否听到或为什么未接，不能把电话与未寄自动连成一个确定故事。\n\n老师请他分三栏写可核对细节、人物理解和空缺。日期、原句、未封的草稿与电话未通可核对；母亲不盼回家和怕给压力是解释；为何未寄、为何未接仍是空缺。然而，保留空缺并非什么也不能写。他可以呈现自己如何误读，再让另一封信改变读者的判断，不必替母亲宣布所有动机。\n\n返乡当天，母亲把三只碗放在桌上，问他路上累不累，姑姑从厨房端来菜。林云记下这些动作，没有立刻说它们证明过去每次都一样。母亲指着抽屉说有些话写了没寄，林云问是哪一封，她只笑着说先吃饭。这个停顿既没有取消草稿中的等待，也没有把未寄原因彻底解释。\n\n修改后的结尾写，我曾把有空再回读成不在意，后来看到另一封草稿，才发现这个解释太单一。今天三只碗已经摆好，那盏灯的句子还留在纸上，未寄的原因仍未明。林云保留第一人称，却不再把自己的感觉伪装成知道一切。他认为有力量的结尾可以给出具体变化，也可以留下尚未回答的问题，让读者看见关系而非被迫接受一条断言。",
      translation: [
        "Khi viết tùy bút về quê, Lâm Vân định kết bằng câu mẹ chưa từng mong mình trở lại. Anh nhớ lá thư nhận ngày mười hai tháng Tư, mẹ nói rảnh thì về, không cần vội bắt xe chỉ vì một bữa gặp mặt. Anh hiểu giọng bình thản đó là mình tới hay không cũng như nhau, nhưng bỏ câu sau: mẹ biết gần đây con bận việc. Bản nháp dùng một phán đoán tuyệt đối thay cho mối quan hệ phức tạp hơn trong thư.\n\nDọn ngăn kéo, cô anh tìm thấy bản nháp khác đề ngày ba tháng Năm, mở đầu gọi A Vân, đồ ăn nguội cũng không sao, mẹ sẽ để một ngọn đèn. Tờ giấy chưa vào phong bì và cô không biết vì sao chưa gửi. Lâm lập tức muốn sửa kết thành hóa ra lần nào mẹ cũng đợi mình. Thầy hỏi bản nháp quả viết việc đợi nhưng có chứng minh lần nào cũng vậy không, và có thể dùng một câu lấp hết lý do chưa gửi không.\n\nCô nói dạo đó mẹ thường viết điều muốn nói rồi sửa, có vẻ sợ tạo áp lực cho con. Vế đầu là thói quen cô từng thấy, vế sau là cách cô giải thích. Lâm còn thấy ghi chép cuộc gọi ngày bốn tháng Năm: anh đã gọi nhưng không kết nối. Hồ sơ chưa nói mẹ ở đâu, có nghe hay không, vì sao không nhận. Không thể tự nối cuộc gọi với thư chưa gửi thành một câu chuyện chắc chắn.\n\nThầy yêu cầu lập ba cột: chi tiết kiểm tra được, cách hiểu nhân vật và khoảng trống. Ngày, câu gốc, bản nháp chưa bỏ phong bì và cuộc gọi chưa thông kiểm tra được; mẹ không mong con về và sợ tạo áp lực là diễn giải; tại sao chưa gửi, chưa nhận vẫn thiếu. Tuy nhiên, giữ chỗ thiếu không nghĩa là không viết được gì. Anh có thể trình bày mình đọc nhầm thế nào, rồi để lá thư kia đổi cách nhìn của người đọc mà không công bố mọi động cơ thay mẹ.\n\nNgày về quê, mẹ đặt ba bát lên bàn, hỏi anh đi đường có mệt không, cô mang món ăn từ bếp. Anh ghi các hành động đó mà chưa nói chúng chứng minh mọi lần trước đều giống. Mẹ chỉ ngăn kéo, nói có những lời viết rồi không gửi. Anh hỏi lá nào, mẹ cười bảo ăn trước. Khoảng dừng chưa xóa sự chờ đợi trong bản nháp, cũng chưa giải thích hết nguyên nhân chưa gửi.\n\nKết sửa nói anh từng đọc rảnh thì về thành không quan tâm; sau khi thấy bản nháp khác mới nhận cách hiểu quá đơn nhất. Hôm nay ba bát đã đặt, câu về đèn vẫn trên giấy và lý do chưa gửi chưa rõ. Anh giữ ngôi thứ nhất nhưng không biến cảm giác thành biết hết. Kết mạnh có thể nêu thay đổi cụ thể, đồng thời để câu hỏi chưa trả lời giúp người đọc nhìn thấy quan hệ thay vì buộc tin một phán đoán.",
        "While writing about returning home, Lin Yun plans to end by saying his mother never hoped he would return. He remembers a letter received on April twelfth telling him to visit when free, without rushing to travel for one meal. He interprets its calm tone as indifference, omitting the next sentence acknowledging his busy work. An absolute judgment replaces a more complex relationship in the letter.\n\nHis aunt finds another draft dated May third in a drawer. It addresses him by his nickname and says cold food is fine and she will leave a light. The sheet never entered an envelope; the aunt does not know why it was unsent. Lin now wants an ending claiming his mother waited every time. His teacher asks whether this draft proves every occasion or supplies the missing reason for not sending it.\n\nThe aunt says his mother often wrote and revised things then, apparently afraid of pressuring her child. The habit is something she observed; the motive is her interpretation. A May fourth phone record shows Lin called without connecting. It does not establish his mother's location, whether she heard it or why she did not answer. The call and unsent letter cannot automatically become one certain story.\n\nThe teacher requests three columns: verifiable details, character interpretations and gaps. Dates, wording, the unenveloped draft and failed connection are verifiable. Indifference and fear of pressure are interpretations; reasons for not sending or answering remain unknown. However, keeping gaps does not prevent writing. Lin can present his misreading and let the other letter alter the reader's judgment without announcing every motive for his mother.\n\nOn his return, his mother sets three bowls, asks about his journey and his aunt brings food. He records actions without making them proof of every past occasion. His mother mentions words she wrote but never sent, then smiles and says to eat first when asked which letter. The pause erases neither the draft's waiting nor the unresolved cause.\n\nThe revised ending acknowledges his narrow reading, the three bowls today, the light sentence still on paper and the unknown reason. First-person feeling no longer pretends omniscience. A strong ending can show a specific change while leaving a question open, allowing readers to see a relationship rather than accept a forced assertion.",
      ],
      objectives: [
        [
          "Tách câu chữ và hành động ghi được khỏi động cơ được suy đoán hoặc phán đoán ‘mọi lần’.",
          "Separate recorded wording/actions from inferred motives and claims about every occasion.",
          "区分文字动作记录与推测动机、每次断言。",
        ],
        [
          "Sửa người kể ngôi thứ nhất bằng chi tiết đối chiếu, giữ chỗ chưa biết trong kết truyện.",
          "Revise a first-person narrator through contrasting details while preserving unknowns in the ending.",
          "用对照细节修正第一人称，在结尾保留未知。",
        ],
      ],
      points: [
        point(
          [
            "似乎 đánh dấu cách hiểu",
            "似乎 marks an interpretation",
            "似乎标记解释",
          ],
          [
            "似乎 cho thấy một cách nhìn chưa được xác nhận hoàn toàn; tách ‘cô từng thấy mẹ viết rồi sửa’ khỏi ‘có vẻ mẹ sợ gây áp lực’. Giữ chủ thể nói và chi tiết hỗ trợ, không bỏ dấu hạn định khi thuật lại thành động cơ chắc chắn.",
            "似乎 marks an interpretation not fully established. Separate the aunt's observed rewriting habit from her suggestion of fear of pressure. Retain speaker and supporting detail instead of dropping the qualifier in a report of definite motive.",
            "似乎标明尚未完全确认的看法，姑姑见过修改习惯与她解释怕给压力应分开。转述须保留说话人和支持细节，不删除限定词而把解释变成确定动机。",
          ],
          [
            [
              "她常改信，似乎怕给孩子压力。",
              "Tā cháng gǎi xìn, sìhū pà gěi háizi yālì.",
              "Bà thường sửa thư, có vẻ sợ tạo áp lực cho con.",
              "She often revised letters, apparently fearing pressure on her child.",
              "习惯与解释",
            ],
            [
              "电话没有接通，原因仍不清楚。",
              "Diànhuà méiyǒu jiētōng, yuányīn réng bù qīngchu.",
              "Cuộc gọi chưa kết nối, nguyên nhân vẫn chưa rõ.",
              "The call did not connect; its cause remains unclear.",
              "记录边界",
            ],
          ],
        ),
        point(
          [
            "然而 sửa cách hiểu mà không biết hết",
            "然而 revises interpretation without omniscience",
            "然而修正理解而非无所不知",
          ],
          [
            "然而 đưa chi tiết hoặc giới hạn đối lập với suy nghĩ trước đó. Một bản nháp ghi chờ đợi làm yếu câu ‘chưa từng mong về’, nhưng chưa tự chứng minh ‘mọi lần đều đợi’ hay nguyên nhân chưa gửi. Có thể kết bằng hành động hôm nay và câu hỏi mở.",
            "然而 introduces a detail or limit that challenges an earlier view. A waiting draft weakens never hoped for a return but does not establish always waited or why it was unsent. Today's actions and an open question can form an ending.",
            "然而引出与前想法对立的细节或限制。等待草稿使从未盼回来的断言变弱，却不自动证明每次都等或未寄原因；可以用今日动作与未答问题结束。",
          ],
          [
            [
              "我曾以为她不在意，然而草稿写着等待。",
              "Wǒ céng yǐwéi tā bù zàiyì, rán'ér cǎogǎo xiězhe děngdài.",
              "Tôi từng nghĩ bà không quan tâm, nhưng bản nháp viết việc đợi.",
              "I once thought she indifferent, yet the draft expresses waiting.",
              "对照修正",
            ],
            [
              "我看到三只碗，却不知道过去每次是否如此。",
              "Wǒ kàndào sān zhī wǎn, què bù zhīdào guòqù měi cì shìfǒu rúcǐ.",
              "Tôi thấy ba bát nhưng chưa biết mọi lần trước có vậy không.",
              "I see three bowls but do not know whether every past occasion was alike.",
              "当前与过去",
            ],
          ],
        ),
      ],
      vocabulary: vocab(
        "片面|piànmiàn|phiến diện|one-sided|只看一部分;叙述|xùshù|kể lại|narrate|按次序讲述;视角|shìjiǎo|góc nhìn|perspective|观察的角度;草稿|cǎogǎo|bản nháp|draft|未定的初稿;寄出|jìchū|gửi đi|mail out|送去邮寄;揣测|chuǎicè|phỏng đoán|conjecture|估计未明情况;口吻|kǒuwěn|giọng điệu|tone of expression|说话的语气;似乎|sìhū|dường như|seemingly|看起来但未确定;然而|rán'ér|tuy nhiên|however|转入不同方面;推翻|tuīfān|bác bỏ|overturn|否定原判断;细节|xìjié|chi tiết|detail|具体小部分;留白|liúbái|chỗ để ngỏ|open space|有意不说尽的部分;断言|duànyán|khẳng định dứt khoát|assertion|肯定地作判断;迟疑|chíyí|do dự|hesitation|暂不能决定;修改|xiūgǎi|sửa lại|revise|改变原写法;动机|dòngjī|động cơ|motive|促进行动的想法",
      ),
      questions: [
        choice(
          "林云初稿省略哪项使原信更复杂的信息？",
          [
            "母亲知道他最近工作忙",
            "母亲已确认每次都等待",
            "姑姑已经知道未寄原因",
          ],
          "母亲知道他最近工作忙",
          "这句提供另一种理解背景，不能只留平静口吻就说从未盼回。",
        ),
        choice(
          "五月三日草稿最直接支持什么？",
          [
            "这一文本写了等待与留灯",
            "母亲每次都在同一位置等",
            "未寄一定因为电话未接",
          ],
          "这一文本写了等待与留灯",
          "草稿内容可核对，不足以补齐全部次数与动机。",
        ),
        choice(
          "姑姑哪一部分属于解释而非亲见习惯？",
          ["似乎怕给孩子压力", "常把话写下又改", "抽屉中有未封草稿"],
          "似乎怕给孩子压力",
          "似乎标记推测，见过修改习惯不能自动确定这封信的原因。",
        ),
        choice(
          "五月四日电话记录能说明什么？",
          [
            "林云拨过电话但没有接通",
            "母亲听到后故意不接",
            "电话导致五月三日没寄信",
          ],
          "林云拨过电话但没有接通",
          "记录不含所在、听到与未接原因，也不能反向确定前一天动机。",
        ),
        choice(
          "当天三只碗为什么不能证明过去每次都一样？",
          [
            "当前观察不自动覆盖所有过去",
            "碗不存在于实际场景",
            "母亲已经说出全部动机",
          ],
          "当前观察不自动覆盖所有过去",
          "保留今日具体动作，不把一次观察扩大为所有日期。",
        ),
        choice(
          "修改后的结尾怎样保持力量与边界？",
          [
            "用具体变化并保留未寄原因",
            "换成母亲永远只会等待",
            "删掉所有信件和行动",
          ],
          "用具体变化并保留未寄原因",
          "修正片面解释，却不假装人物知道一切。",
        ),
        typing(
          "用课文标记姑姑对动机推测的两字填空：她常改信，____怕给孩子压力。",
          "似乎",
          "似乎保留解释状态，不能省掉后把动机转述为确定事实。",
        ),
      ],
      pronunciation: [
        pron(
          "她常改信，似乎怕给孩子压力。",
          "Tā cháng gǎi xìn, sìhū pà gěi háizi yālì.",
          [
            "Ngắt nhẹ giữa thói quen thấy được và cách giải thích; đọc rõ 似乎, không đọc nhỏ tới mức mất dấu chưa chắc.",
            "Pause between observed habit and interpretation, making 似乎 audible instead of fading away the uncertainty.",
            "观察习惯与解释之间轻停，似乎读清，不读得过轻而让推测听成已知动机。",
          ],
        ),
        pron(
          "然而，未寄的原因仍未明。",
          "Rán'ér, wèi jì de yuányīn réng wèi míng.",
          [
            "Ngắt sau 然而 và giữ 仍未明 thành nhóm; giọng cuối bình tĩnh, không biến câu hỏi mở thành lời kết chắc.",
            "Pause after 然而 and keep 仍未明 grouped; use a calm ending without making the unresolved point sound settled.",
            "然而后轻停，仍未明成组，句末平静，不把保留问题读成已经解决的结论。",
          ],
        ),
      ],
      tasks: [
        task(
          "writing",
          [
            "Viết kết tùy bút ngôi thứ nhất: sửa cách đọc thư ban đầu, đối chiếu bản nháp, giữ giới hạn cuộc gọi và hành động hôm nay, để ngỏ nguyên nhân.",
            "Write a first-person ending revising the first letter's reading, contrasting the draft, bounding the call and today's actions, and leaving the reason open.",
            "写第一人称结尾，修正原信理解，对照草稿，保留电话与今日动作边界，不补齐原因。",
          ],
          "我曾把有空再回听成自己来不来都无所谓，却省去了母亲知道我工作忙的下一句。后来看到五月三日草稿，她写菜凉了也没关系，会留一盏灯，我才承认原来的解释太单一。然而这份未封的纸只记录一次表达，不能让我宣布她每次都等，更不能说明为何没寄。姑姑说她似乎怕给孩子压力，那是解释，不是我掌握的动机。五月四日电话未通，也没有补足她在哪里或为什么未接。今天母亲摆了三只碗，姑姑端来菜；我看见这些动作，却不把它们扩大到每个过去。灯的句子仍在纸上，未寄的原因仍未明，关系可以被看见，问题也可以暂时留下。",
          [
            "Đối chiếu nguyên câu, bản nháp, cuộc gọi và hiện tại; giữ giới hạn động cơ, số lần.",
            "Contrast wording, draft, call and present actions while bounding motives and frequency.",
            "原句草稿电话今日动作有对照，动机次数边界保留。",
          ],
          [
            "Dùng 我曾以为/然而/似乎 đúng góc nhìn; kết cụ thể không thành biết hết.",
            "Use 我曾以为/然而/似乎 with accurate perspective; end concretely without omniscience.",
            "我曾以为然而似乎符合视角，结尾具体不装无所不知。",
          ],
        ),
        task(
          "speaking",
          [
            "Giải thích với bạn muốn kết ‘mẹ lần nào cũng đợi’ vì sao giữ sự chờ trong bản nháp mà vẫn cần kết hạn định.",
            "Explain to a peer favoring she always waited why the draft's waiting should remain within a qualified ending.",
            "向想以母亲每次都等结尾的朋友解释，如何保留草稿等待又保持限定。",
          ],
          "我理解每次都等听起来温暖，但我们只有一封五月三日草稿，不能用它确定每个过去。第一封信也不只是有空再回，还说知道工作忙；省掉后句就容易把平静读成不在意。另一封写留灯，确实让这个绝对解释变弱，然而为什么未寄仍未知。姑姑说似乎怕给压力，是她的解释；电话未通没有说明母亲听没听或为什么没接。今天三只碗和端菜动作值得写，也只属于今天。我们可以让人物承认原读法片面，用灯的句子与桌上的碗结束，同时保留未寄问题。这样既不删除关系，也不把愿意相信的动机当成已经知道的事实。",
          [
            "Giữ ý đối phương công bằng, chi tiết của hai thư và giới hạn của chứng cứ.",
            "Present the peer's aim fairly with both letters' details and evidence limits.",
            "公平回应对方愿望，两信细节与证据限制清楚。",
          ],
          [
            "Nhịp kể rõ, phân biệt lời nhân vật với bình luận của mình và đọc dấu hạn định nghe được.",
            "Use clear narrative pacing, separate quoted views from your comment and keep qualifiers audible.",
            "叙述节奏清楚，人物说法与自己评论分开，限定词听得见。",
          ],
        ),
      ],
      review: [
        [
          "Che bài, xếp bốn thông tin vào chi tiết kiểm tra được, cách hiểu và khoảng trống; giải thích vì sao hai kết tuyệt đối đều quá rộng.",
          "Hide the text, sort four details into record, interpretation and gap, and explain why both absolute endings are too broad.",
          "遮课文把四信息分记录解释空缺，说明两种绝对结尾为何都过宽。",
        ],
        [
          "Viết một kết có hai hành động và một câu chưa biết, rồi kiểm tra mình có biến ‘có vẻ’ thành động cơ chắc chắn không.",
          "Write an ending with two actions and an unknown, then check whether apparently has become a definite motive.",
          "写含两动作一未知的结尾，检查是否把似乎改成确定动机。",
        ],
      ],
    },
    {
      title: [
        "Hướng dẫn thao tác: phiên bản, thứ tự và nghiệm thu",
        "Procedural instructions: version, order and acceptance",
        "操作说明：版本、顺序与验收",
      ],
      text: "声音工作坊让学员用模拟编辑界面整理一段访谈，任务是删去开头杂音，同时保留原始记录。许安桌上有旧纸条，写着调整完成后保存并替换原文件；屏幕旁的新说明却写版本二，先复制，再编辑副本。两份材料看似都说保存，实际对原件的处理不同，同词不等于同流程。\n\n许安问哪份有效，主持人说明本次练习按版本二，旧纸条保留在示例夹中供比较，不再指导操作。新说明列出，复制原件并给副本新名字，在副本中选定删除范围，试听后调整，导出另一份成品，最后比对开头结尾。原件保留；导出不等于内容已检查。\n\n同伴把最后一句完成后保留副本理解为完成删除就可以停止，许安却以为应在比对之后标记完成。两人没有猜谁更熟练，而是请主持人给完成一个明确指向。说明改成，比对开头结尾并记录结果之后，才把本次整理标为完成；若发现缺段，回到副本检查选择范围，不覆盖原件。\n\n许安第一次导出时，界面提示文件已存在。他没有因为急着交作业就直接替换，而是核对目标名字，另存带练习日期的成品。之后试听，发现访谈最后一句少了三个字。文件确实已经生成，但内容尚不完整。许安在记录中分开写复制完成、导出完成、比对发现缺字与待检查范围，没有把绿色成功提示扩成整项任务验收。\n\n回看副本时，他发现选定范围越过了结尾，重新调整再导出，保留旧成品以便比较。第二次比对听到完整末句，记录了检查时间与对应文件名。主持人提醒，记录能说明这次检查的结果，不保证以后随便改变范围仍无问题；其他学员也应按自己的实际文件核对，不直接复制他的完成状态。\n\n最后许安整理出一份给新学员的说明，先写本次采用版本二，再按复制、编辑、试听、导出、比对分段；每段说明操作对象与检查点。遇到同名文件或缺段时，标出返回哪一步。旧纸条没有被悄悄抹去，而是注明已被替代。许安发现清楚的说明不只是把步骤写短，还要让人知道正在改哪一份、何时算完成，以及出错后怎样继续。",
      translation: [
        "Trong buổi thực hành âm thanh, học viên dùng giao diện chỉnh sửa mô phỏng để xử lý một đoạn phỏng vấn: bỏ tiếng ồn đầu đoạn và giữ bản gốc. Trên bàn Hứa An có giấy hướng dẫn cũ, nói sau khi chỉnh xong hãy lưu và thay file gốc. Bản mới cạnh màn hình ghi phiên bản hai, sao chép trước rồi sửa bản sao. Cả hai có vẻ cùng nói lưu, nhưng cách xử lý bản gốc khác nhau; không thể thấy động từ giống rồi xem quy trình như nhau.\n\nHứa hỏi bản nào có hiệu lực. Người dẫn nói bài lần này theo phiên bản hai; giấy cũ giữ trong tập ví dụ để so, không còn dùng hướng dẫn thao tác. Bản mới yêu cầu sao chép gốc và đặt tên mới cho bản sao, chọn phạm vi xóa trong bản sao, nghe thử rồi chỉnh, xuất một bản thành phẩm khác, cuối cùng đối chiếu đầu cuối. Bản gốc luôn giữ; có file xuất cũng chưa tự chứng minh mọi nội dung đã được kiểm tra.\n\nBạn cùng học hiểu câu cuối giữ bản sao sau khi hoàn tất là xóa xong có thể dừng, còn Hứa nghĩ phải sau đối chiếu mới đánh dấu xong. Họ không đoán ai giỏi hơn mà nhờ người dẫn xác định ‘hoàn tất’ trỏ vào đâu. Câu được sửa: đối chiếu đầu cuối và ghi kết quả rồi mới đánh dấu bài này hoàn tất; nếu thiếu đoạn thì quay lại bản sao kiểm tra phạm vi chọn, không ghi đè gốc.\n\nLần xuất đầu, giao diện báo file đã tồn tại. Hứa không thay ngay vì vội nộp, mà kiểm tra tên đích rồi lưu thành phẩm có ngày thực hành. Nghe sau đó, anh thấy câu cuối phỏng vấn mất ba chữ. File đã tạo thật nhưng nội dung chưa đầy đủ. Hồ sơ ghi riêng sao chép xong, xuất xong, đối chiếu thấy thiếu chữ và chờ kiểm tra phạm vi, không mở rộng thông báo thành công màu xanh thành nghiệm thu toàn việc.\n\nXem bản sao, anh thấy phạm vi chọn vượt qua phần kết, nên chỉnh lại và xuất lại, giữ thành phẩm cũ để so. Đối chiếu lần hai nghe đủ câu cuối, ghi giờ kiểm tra và tên file tương ứng. Người dẫn nhắc hồ sơ chỉ nêu kết quả lần kiểm tra này, chưa bảo đảm sau đó tùy đổi phạm vi vẫn ổn. Mỗi người cần kiểm tra file thực của mình, không chép trạng thái hoàn tất của anh.\n\nHướng dẫn cuối cho người mới mở bằng bản hai đang áp dụng, rồi chia sao chép, sửa, nghe, xuất, đối chiếu thành từng đoạn có đối tượng và điểm kiểm tra. Gặp trùng tên hay thiếu đoạn thì chỉ bước quay lại. Giấy cũ không âm thầm xóa mà đánh dấu bị thay thế. Hứa thấy rõ ràng không chỉ là viết bước ngắn mà giúp biết đang sửa bản nào, khi nào xong và lỗi thì tiếp tục ra sao.",
        "In a sound workshop, learners use a simulated editing interface to remove opening noise from an interview while preserving its original record. Xu An has an old note saying to save and replace the original after adjustment. A new version-two sheet instead says to copy first and edit the copy. Both mention saving, but they treat the original differently; shared verbs do not establish an identical procedure.\n\nThe facilitator confirms that this exercise follows version two. The old note remains in a comparison folder rather than guiding operations. The new procedure copies and renames the original, selects a deletion range in the copy, listens before adjustment, exports a separate product and finally compares beginning and ending. The original remains throughout. An exported file alone does not establish that all content was checked.\n\nA peer reads the final instruction to keep the copy after completion as allowing a stop after deletion. Xu expects completion only after comparison. They ask what completion refers to instead of guessing who is more skilled. The instruction now requires comparing both ends and recording the result before marking the exercise complete. A missing section requires checking the selection in the copy without overwriting the original.\n\nThe first export reports an existing filename. Rather than replacing it to meet a deadline, Xu checks the destination and saves a product with the exercise date. Listening reveals three missing characters in the final interview sentence. The file exists, but its content is incomplete. His record separates copying, exporting, discovering the omission and pending range checks rather than extending a green success message into acceptance of the whole task.\n\nHe finds a selection extending past the ending, adjusts it and exports again, keeping the old product for comparison. The second check confirms the complete sentence with time and filename. That result applies to this check, not every future edit; other learners must inspect their own files rather than copy his completion state.\n\nThe final guide names version two, separates copying, editing, listening, exporting and comparison, and identifies each object and checkpoint. It shows where to return after a filename conflict or omission. The old note is marked superseded. Clear instructions identify the file being changed, the completion criterion and recovery, not merely short steps.",
      ],
      objectives: [
        [
          "Giữ phiên bản, đối tượng và thứ tự khi thuật hướng dẫn dài.",
          "Retain version, object and sequence when reporting a long procedure.",
          "转述较长操作说明时保留版本、对象与顺序。",
        ],
        [
          "Tách thao tác đã xong khỏi nghiệm thu và nói bước quay lại khi gặp lỗi.",
          "Separate completed operations from acceptance and identify a recovery step.",
          "区分已完成操作与验收，说明出错后返回步骤。",
        ],
      ],
      points: [
        point(
          [
            "在…之后才… xác định mốc hoàn tất",
            "在…之后才… defines completion timing",
            "在之后才：明确完成指向",
          ],
          [
            "在…之后才… yêu cầu mốc trước đạt rồi mới đánh dấu việc sau. Nêu rõ sau khi xóa, sau khi xuất hay sau khi đối chiếu; nếu chỉ dùng 完成后 mà không nói hoàn thành bước nào, người đọc có thể dừng ở các thời điểm khác nhau.",
            "在…之后才… requires a named preceding stage before the later action. Specify deletion, export or comparison; 完成后 without a referent can let readers stop at different stages and mistake a partial operation for acceptance.",
            "在之后才要求前项达到后再作后项，应说清删除、导出还是比对之后。只写完成后而不指明哪一步，读者可能在不同阶段停止，把局部操作误当验收。",
          ],
          [
            [
              "在比对并记录之后，才标为完成。",
              "Zài bǐduì bìng jìlù zhīhòu, cái biāo wéi wánchéng.",
              "Sau khi đối chiếu và ghi kết quả mới đánh dấu hoàn tất.",
              "Mark complete only after comparison and recording.",
              "完成界定",
            ],
            [
              "导出完成后，还须试听开头结尾。",
              "Dǎochū wánchéng hòu, hái xū shìtīng kāitóu jiéwěi.",
              "Xuất xong vẫn cần nghe đầu cuối.",
              "After export, both ends still require listening.",
              "阶段分开",
            ],
          ],
        ),
        point(
          [
            "若…则… và đường quay lại",
            "若…则… and a recovery path",
            "若则与返回步骤",
          ],
          [
            "若…则… nối điều kiện lỗi với hành động đáp lại, cần nói kiểm tra bản nào và trở về bước nào. Giữ nguyên bản gốc, bản sao và thành phẩm trong lời thuật; thông báo file tồn tại hay xuất thành công chưa tự cho biết nội dung đủ hoặc đúng.",
            "若…则… links an error condition to its response, naming the file and return step. Retain original, copy and product distinctions; file existence or successful export does not itself establish completeness or correctness.",
            "若则连接错误条件与应对动作，应说明检查哪份、返回哪步。转述保留原件副本成品区别，文件存在或导出成功并不自动说明内容完整正确。",
          ],
          [
            [
              "若末句缺字，则返回副本检查范围。",
              "Ruò mò jù quē zì, zé fǎnhuí fùběn jiǎnchá fànwéi.",
              "Nếu câu cuối thiếu chữ thì quay về bản sao kiểm tra phạm vi.",
              "If the final sentence is truncated, check the range in the copy.",
              "错误返回",
            ],
            [
              "若名字相同，则先核对目标，不直接覆盖。",
              "Ruò míngzi xiāngtóng, zé xiān héduì mùbiāo, bù zhíjiē fùgài.",
              "Nếu trùng tên thì kiểm tra đích trước, không ghi đè ngay.",
              "For a duplicate name, check the target before overwriting.",
              "对象边界",
            ],
          ],
        ),
      ],
      vocabulary: vocab(
        "版本|bǎnběn|phiên bản|version|同一材料的不同形式;原件|yuánjiàn|bản gốc|original|最初记录;副本|fùběn|bản sao|copy|复制的一份;覆盖|fùgài|ghi đè|overwrite|用新内容替换;导出|dǎochū|xuất ra|export|另生成输出;试听|shìtīng|nghe thử|listen to check|先听效果;范围|fànwéi|phạm vi|range|起止界限;对象|duìxiàng|đối tượng thao tác|operation object|动作作用的目标;比对|bǐduì|đối chiếu|compare against|逐项核对;验收|yànshōu|nghiệm thu|acceptance check|检查是否达到要求;提示|tíshì|thông báo nhắc|prompt|提供提醒;缺段|quēduàn|thiếu đoạn|missing section|一部分不完整;返回|fǎnhuí|quay lại|return|回到先前位置;对应|duìyìng|tương ứng|correspond|互相配合;替代|tìdài|thay thế|supersede|改用另一份;指向|zhǐxiàng|điều được trỏ tới|referent|具体所指",
      ),
      questions: [
        choice(
          "旧纸条与版本二的主要区别是什么？",
          [
            "是否替换原件以及先复制的要求",
            "是否有保存这个动词",
            "访谈是否必须改成书信",
          ],
          "是否替换原件以及先复制的要求",
          "相同动词不表示相同对象与原件处理，当前练习按版本二。",
        ),
        choice(
          "旧纸条为什么仍留在示例夹中？",
          [
            "供比较并注明已被替代",
            "继续与版本二同时指导操作",
            "证明无需保存任何记录",
          ],
          "供比较并注明已被替代",
          "保留旧材料用于对照，不把它的地位写成当前有效。",
        ),
        choice(
          "说明修订后，什么时候标记完成？",
          [
            "比对开头结尾并记录结果之后",
            "仅删除开头杂音之后",
            "看到绿色导出提示之后",
          ],
          "比对开头结尾并记录结果之后",
          "完成指向被明确为比对和记录，不能由单步提示代替。",
        ),
        choice(
          "出现文件已存在时，许安怎样处理？",
          [
            "核对名字并另存日期成品",
            "直接替换未核对的原件",
            "删除全部记录再开始",
          ],
          "核对名字并另存日期成品",
          "他保留对象边界，没有以赶截止为理由覆盖不明文件。",
        ),
        choice(
          "第一次导出为什么还没有通过整项验收？",
          ["末句少了三个字", "没有生成任何文件", "访谈从未有结尾"],
          "末句少了三个字",
          "生成文件与内容完整是两个状态，试听发现具体缺字。",
        ),
        choice(
          "第二次检查结果能被其他学员直接复制为自己完成吗？",
          [
            "不能，每人应检查对应文件",
            "能，所有文件自动完全相同",
            "能，只要换成许安的姓名",
          ],
          "不能，每人应检查对应文件",
          "结果绑定这次时间与文件，不能覆盖他人实际检查。",
        ),
        typing(
          "用课文表示最后检查是否达要求的两字填空：绿色提示不等于整项任务____。",
          "验收",
          "验收与单步操作完成分开；当前说明要比对开头结尾并记录。",
        ),
      ],
      pronunciation: [
        pron(
          "在比对并记录之后，才标为完成。",
          "Zài bǐduì bìng jìlù zhīhòu, cái biāo wéi wánchéng.",
          [
            "Đọc toàn bộ 比对并记录 thành nhóm trước khi ngắt; nhấn 才 để mốc hoàn tất nghe rõ, không bỏ phần ghi kết quả.",
            "Group 比对并记录 before the pause and stress 才 so the completion boundary remains audible, including recording.",
            "比对并记录在停顿前成组，才有重音，保留记录条件，不让完成听成只做比对。",
          ],
        ),
        pron(
          "若末句缺字，则返回副本检查范围。",
          "Ruò mò jù quē zì, zé fǎnhuí fùběn jiǎnchá fànwéi.",
          [
            "Ngắt giữa điều kiện và cách xử lý; đọc rõ 副本 và 范围 để người nghe biết kiểm tra bản nào, không nghe thành sửa gốc.",
            "Pause between condition and response; make 副本 and 范围 clear so the listener checks the copy rather than the original.",
            "条件与应对之间轻停，副本与范围读清，明确返回对象，不让人误听为修改原件。",
          ],
        ),
      ],
      tasks: [
        task(
          "writing",
          [
            "Viết hướng dẫn bản hai và báo cáo lần xuất đầu: giữ các đối tượng, mốc xong, lỗi cụ thể và bước quay lại.",
            "Write a version-two guide and first-export report retaining file objects, completion criteria, the specific fault and recovery.",
            "写版本二说明及首次导出记录，保留对象、完成标准、具体错误与返回步骤。",
          ],
          "本次模拟练习使用版本二，旧纸条仅留作对照，不能再按它替换原件。先复制并给副本新名字，再在副本选删除范围，试听调整后导出另一成品。导出成功只是一个阶段，在比对开头结尾并记录之后，才标为完成。若文件同名，先核对目标，另存日期成品，不直接覆盖。若末句缺字，则返回副本检查范围。首次导出已生成文件，但末句少三个字，记录为导出完成、验收未过与范围待检查。调整后保留旧成品作比较，第二次听到完整末句，写明时间与文件名。这只说明对应文件的这次检查，不能替其他人的实际结果。",
          [
            "Phiên bản và file phân biệt rõ, lỗi ba chữ và mốc nghiệm thu đúng, đường quay lại cụ thể.",
            "Distinguish version/files, retain the three-character fault and acceptance boundary, and give specific recovery.",
            "版本文件分清，三字缺失与验收界定准确，返回步骤具体。",
          ],
          [
            "Dùng 在…之后才… và 若…则… theo trình tự; báo trạng thái không chỉ nói thành công.",
            "Use 在…之后才… and 若…则… in sequence; report states rather than only success.",
            "在之后才与若则符合顺序，报告具体状态而非只写成功。",
          ],
        ),
        task(
          "speaking",
          [
            "Hướng dẫn bạn thấy file đã xuất nên muốn dừng: giải thích giấy cũ, ba loại file, kiểm tra thiếu chữ và cách tiếp tục.",
            "Guide a peer who wants to stop after export: explain the old note, file types, the omission check and continuation.",
            "向导出后想停止的同伴说明旧纸条、三类文件、缺字检查与怎样继续。",
          ],
          "你看到导出提示，确实说明文件已经生成，但不等于内容完整。这次按版本二，旧纸条只供比较，不能再用保存替换原件的旧要求。原件、副本和成品要分清：保留原件，在副本编辑，另存成品后试听开头结尾。许安首次发现末句少三个字，就把复制、导出和验收状态分开记录。若缺段，则回副本看选择范围，不去覆盖原件；遇同名先核对目标。比对并记录之后才标完成。调整后也写检查时间和对应名字，其他学员还要检查自己的文件。把完成指向说清，既承认你已做完的操作，也能看出哪一步还需要继续。",
          [
            "Thừa nhận đã xuất nhưng giữ kiểm tra nội dung, đối tượng và bước tiếp của bạn.",
            "Acknowledge export while retaining content checks, objects and the peer's next action.",
            "承认已导出，内容检查对象与同伴下一步清楚。",
          ],
          [
            "Đọc 之后才 và phủ định rõ; chia bước thành nhóm để người nghe dễ theo và quay lại.",
            "Keep 之后才 and negatives audible; group steps for following and recovery.",
            "之后才与否定读清，步骤成组便于跟随和返回。",
          ],
        ),
      ],
      review: [
        [
          "Che bài, kể thứ tự thao tác và phân loại lần đầu xuất xong nhưng câu cuối thiếu chữ vào các trạng thái.",
          "Hide the text, recall the sequence and classify the first export with a truncated final sentence by state.",
          "遮课文说顺序，再把首次已导出却缺字分成不同状态。",
        ],
        [
          "Viết một hướng dẫn hư cấu có bản cũ/mới, hai đối tượng và một lỗi; làm rõ 完成后 trỏ vào bước nào.",
          "Draft a fictional old/new procedure with two objects and a fault; specify what 完成后 refers to.",
          "自拟新旧说明、两对象与一错误，写明完成后具体所指步骤。",
        ],
      ],
    },
    {
      title: [
        "Phản hồi công việc: lịch sự nhưng có trách nhiệm rõ",
        "Work replies: politeness with explicit responsibility",
        "工作回复：礼貌与明确责任",
      ],
      text: "校刊小组要在周五中午前整理一篇三节文章。编辑请林静做语言检查，数字由许宁核对；第二版预计周三下午两点发来。林静写了两种回复，一种说请放心，我一定会把文章做好，另一种说你不把版本说清，我就没法负责。朋友问，第一种承诺了哪些事，第二种又把哪些困难变成责备？\n\n第一种语气友好，却没有说明语言与数字的范围、采用版本或时间；做好可能被理解成全部核对。第二种提出版本问题，但把沟通写成对方的过错，也没有给可继续的步骤。林静发现礼貌不等于含糊，明确也不必等于生硬。她先重述编辑要求，再说明自己能承担的工作。\n\n新回复写，收到第二版且在周三两点前确认范围后，我能在周四四点前完成语言检查；数字请由许宁核对，还请告知其确认时间。若版本或到稿时间改变，则先重新确认安排。她又补一句，区分职责并非推掉整项任务，而是避免把语言修改误写成事实已核。编辑同意按这个前提沟通。\n\n周三两点没有收到稿件，五点收到的却是第三版，新增了一段，数字也有变化。林静没有照搬先前承诺，也没有回复你总让人延误。她说明收到的版本、时间与原前提不同，请先确认优先的两节，并把数字改动清单转交许宁。她提出先在周四四点前处理两节，其余周五十点前交，等待编辑选择。\n\n编辑确认先看第一、二节，并接受调整后的语言检查安排，没有替许宁承诺数字已完成。林静在每次交付时注明第三版、所检查节数和仍待核的信息。有人想把邮件标题写全部校对完成，她建议保留语言检查完成的范围，免得接收者把一个人的交付当成全部职责结束。\n\n周五十一点，三节语言检查已交，许宁确认第一、二节数字，第三节还有一项待问。林静汇报时保留这项未定，没有因为接近中午就省掉。编辑决定先处理问题，再另定发布。回看两份旧回复，林静觉得更好的语气来自可核对的信息：谁负责哪部分，按哪个前提与版本，到哪一步需要再问，而不是多加客气词或把所有难题推给别人。",
      translation: [
        "Nhóm tạp chí trường cần xử lý bài ba phần trước trưa thứ Sáu. Biên tập nhờ Lâm Tĩnh kiểm tra ngôn ngữ, Hứa Ninh kiểm tra số liệu; bản hai dự kiến gửi lúc hai giờ chiều thứ Tư. Lâm soạn hai trả lời: cứ yên tâm, tôi nhất định làm bài thật tốt; hoặc anh không nói rõ phiên bản thì tôi không chịu trách nhiệm được. Bạn hỏi câu đầu cam kết việc gì, câu sau biến khó khăn nào thành trách người khác.\n\nCâu đầu thân thiện nhưng không nói phạm vi ngôn ngữ và số liệu, phiên bản, thời gian; làm tốt có thể bị hiểu là kiểm tra hết. Câu sau nêu vấn đề phiên bản nhưng viết giao tiếp thành lỗi đối phương, chưa cho bước tiếp tục. Lâm thấy lịch sự không đồng nghĩa mơ hồ, rõ ràng cũng chưa cần cứng. Cô thuật lại yêu cầu rồi nói phần việc mình có thể đảm nhận.\n\nTrả lời mới nêu nếu nhận bản hai và xác nhận phạm vi trước hai giờ thứ Tư, cô có thể hoàn tất kiểm tra ngôn ngữ trước bốn giờ thứ Năm; số liệu nhờ Hứa kiểm và xin báo lúc xác nhận. Nếu phiên bản hay giờ nhận thay đổi thì xác nhận lại kế hoạch trước. Cô thêm phân biệt trách nhiệm không phải đẩy cả việc đi mà tránh ghi sửa ngôn ngữ thành sự thật đã được kiểm. Biên tập đồng ý giao tiếp theo điều kiện này.\n\nHai giờ thứ Tư chưa có bài, năm giờ lại nhận bản ba, thêm đoạn và thay số liệu. Lâm không chép cam kết trước, cũng không nói anh luôn làm chậm việc. Cô nêu phiên bản, thời gian khác tiền đề ban đầu, hỏi hai phần ưu tiên và chuyển danh sách đổi số cho Hứa. Cô đề xuất xử lý hai phần trước bốn giờ thứ Năm, phần còn lại trước mười giờ thứ Sáu, chờ biên tập chọn.\n\nBiên tập xác nhận xem phần một, hai trước và chấp nhận lịch kiểm ngôn ngữ đã điều chỉnh, chưa cam kết thay Hứa rằng số liệu xong. Mỗi lần giao, Lâm ghi bản ba, phần đã kiểm và thông tin còn chờ. Có người muốn tiêu đề tất cả kiểm tra xong; cô đề nghị giữ phạm vi kiểm tra ngôn ngữ để người nhận không xem việc một người giao là mọi trách nhiệm đã kết thúc.\n\nMười một giờ thứ Sáu, cả ba phần ngôn ngữ đã giao; Hứa xác nhận số liệu phần một, hai, phần ba còn một mục phải hỏi. Lâm giữ phần chưa rõ khi báo cáo, không bỏ vì gần trưa. Biên tập quyết định xử lý câu hỏi trước rồi định ngày công bố riêng. Nhìn hai câu cũ, Lâm thấy giọng tốt đến từ thông tin kiểm được: ai phụ trách gì, theo phiên bản và tiền đề nào, khi nào cần hỏi lại, chứ không chỉ thêm từ khách sáo hay đẩy khó khăn cho người khác.",
        "A campus magazine team needs a three-section article handled before Friday noon. The editor asks Lin Jing to check language and Xu Ning to verify figures. Version two is expected at two on Wednesday. Lin drafts one reassuring reply promising to do the article well and another blaming an unspecified version for her inability to take responsibility. A friend asks what the first actually commits to and what the second turns into accusation.\n\nThe friendly reply omits language/figure scope, version and timing; doing it well could imply checking everything. The other identifies a version problem but assigns blame and offers no next step. Lin sees that politeness need not be vague and clarity need not be harsh. She restates the request and names work she can undertake.\n\nHer revised reply commits to language review by four Thursday if version two and its scope are confirmed by two Wednesday. Figures remain with Xu, whose confirmation time she requests. A changed version or arrival time requires a fresh arrangement. Separating duties is not abandoning the task, but preventing language edits from being reported as verified facts. The editor accepts this premise.\n\nNothing arrives at two Wednesday. At five, version three arrives with an extra paragraph and changed figures. Lin neither repeats the old commitment nor blames a recurring delay. She states the changed premise, requests two priority sections and passes the figure-change list to Xu. She offers those sections by four Thursday and the rest by ten Friday, awaiting the editor's choice.\n\nThe editor selects sections one and two first and accepts the revised language schedule without promising that Xu has finished figures. Every delivery names version three, reviewed sections and pending information. Lin rejects a title claiming all proofreading complete, retaining the language-review scope so one person's delivery does not close everyone's duties.\n\nBy eleven Friday, all three language sections are delivered. Xu confirms figures in sections one and two, with one item still unresolved in the third. Lin keeps it in the report despite the approaching noon deadline. The editor chooses to resolve the issue and set publication separately. Better tone comes from checkable roles, scope, premises, versions and clarification points, not additional courtesy words or shifting every difficulty to someone else.",
      ],
      objectives: [
        [
          "Nêu cam kết có điều kiện, phiên bản, thời hạn và vai trò rõ mà không đổ lỗi.",
          "State a conditional commitment with version, timing and roles without blame.",
          "不责备地说明有前提承诺、版本、期限与职责。",
        ],
        [
          "Cập nhật lời hứa khi tiền đề đổi và giữ việc còn chờ trong báo cáo giao việc.",
          "Update a commitment after changed premises and retain pending work in delivery reports.",
          "前提改变后更新承诺，交付报告保留待办部分。",
        ],
      ],
      points: [
        point(
          [
            "Cam kết có tiền đề rõ",
            "Commitment with an explicit premise",
            "有明确前提的承诺",
          ],
          [
            "Dùng 收到…且…后 để gắn công việc vào phiên bản và giờ nhận cụ thể, rồi nêu 我能… trước hạn nào. Nếu tiền đề đổi thì không chỉ lặp lời hứa cũ; dùng 若…则… nói bước xác nhận lại và hỏi thứ tự ưu tiên thay vì quy lỗi.",
            "Tie work to a specified version and arrival condition with 收到…且…后, then name what 我能… do by a deadline. A changed premise needs 若…则… and renewed prioritization rather than repetition of an old promise or blame.",
            "用收到且后把工作连到具体版本与到稿条件，再说明我能在何时完成哪部分。前提改变不能只重复旧承诺，应以若则说明重新确认与优先选择，避免责备。",
          ],
          [
            [
              "收到第二版且范围确认后，我能按时检查语言。",
              "Shōudào dì èr bǎn qiě fànwéi quèrèn hòu, wǒ néng ànshí jiǎnchá yǔyán.",
              "Nhận bản hai và chốt phạm vi rồi tôi có thể kiểm ngôn ngữ đúng hẹn.",
              "After version two and scope confirmation, I can review language on time.",
              "前提与范围",
            ],
            [
              "若版本改变，则先重新确认时限。",
              "Ruò bǎnběn gǎibiàn, zé xiān chóngxīn quèrèn shíxiàn.",
              "Nếu phiên bản đổi thì xác nhận lại hạn trước.",
              "If the version changes, first reconfirm the deadline.",
              "前提变化",
            ],
          ],
        ),
        point(
          [
            "并非…而是… làm rõ vai trò",
            "并非…而是… clarifies a role",
            "并非而是：澄清职责",
          ],
          [
            "并非…而是… sửa cách hiểu về hành động: phân vai không phải đẩy việc mà giữ chính xác phạm vi kiểm. Cách nói này phải đi kèm việc cụ thể đã nhận và bước tiếp; chỉ dùng phủ định đẹp mà không nhận trách nhiệm vẫn không giúp người nhận lên kế hoạch.",
            "并非…而是… revises an interpretation: dividing roles protects review scope rather than offloading work. Pair it with accepted duties and a next step; a polished denial without concrete responsibility still leaves the recipient unable to plan.",
            "并非而是修正对行动的理解，分职责并非推卸责任而是保留检查范围准确。应同时说明已接任务与下一步，只写好听否定而不承担具体责任仍不能帮助对方安排。",
          ],
          [
            [
              "区分职责并非推卸责任，而是保留核对范围。",
              "Qūfēn zhízé bìngfēi tuīxiè zérèn, érshì bǎoliú héduì fànwéi.",
              "Phân trách nhiệm không phải đẩy việc mà giữ phạm vi kiểm.",
              "Separating duties protects checking scope rather than evading responsibility.",
              "解释行动",
            ],
            [
              "语言检查完成，不等于数字已全部确认。",
              "Yǔyán jiǎnchá wánchéng, bù děngyú shùzì yǐ quánbù quèrèn.",
              "Kiểm ngôn ngữ xong chưa có nghĩa mọi số liệu đã xác nhận.",
              "Completed language review does not establish fully confirmed figures.",
              "交付边界",
            ],
          ],
        ),
      ],
      vocabulary: vocab(
        "语气|yǔqì|giọng điệu|tone|表达的口吻;委婉|wěiwǎn|uyển chuyển|tactful|不生硬地表达;含糊|hánhu|mơ hồ|vague|不够明确;明确|míngquè|rõ ràng|explicit|界定清楚;前提|qiántí|tiền đề|premise|判断或安排的条件;时限|shíxiàn|thời hạn|time limit|完成时间界限;职责|zhízé|trách nhiệm theo vai|duty|应承担的部分;承担|chéngdān|đảm nhận|undertake|接下责任;核对|héduì|kiểm tra đối chiếu|verify against|对照检查;版本|bǎnběn|phiên bản|version|材料不同阶段;交付|jiāofù|bàn giao|deliver|把成果交给对方;延误|yánwù|chậm trễ|delay|未按时进行;转交|zhuǎnjiāo|chuyển cho|pass onward|交给另一人;协商|xiéshāng|bàn thống nhất|negotiate|共同讨论安排;承诺|chéngnuò|cam kết|commitment|答应承担事情;保留|bǎoliú|giữ lại|retain|不删去信息",
      ),
      questions: [
        choice(
          "‘一定把文章做好’主要缺少什么？",
          ["范围、版本与时间", "所有客气词", "明确指责对方的句子"],
          "范围、版本与时间",
          "友好语气不能代替可核对承诺，做好可能被理解成全部核对。",
        ),
        choice(
          "新回复的原前提是哪项？",
          [
            "第二版及范围在周三两点前确认",
            "第三版周五十一点才发来",
            "林静替许宁保证数字无误",
          ],
          "第二版及范围在周三两点前确认",
          "到稿与范围条件连到语言检查期限，改变后要重新协商。",
        ),
        choice(
          "周三实际来稿怎样改变原前提？",
          [
            "五点到第三版且有新增与数字改动",
            "两点准时到没有改动的第二版",
            "许宁已经完成所有数字",
          ],
          "五点到第三版且有新增与数字改动",
          "版本时间内容都变，不能照搬先前条件下的承诺。",
        ),
        choice(
          "调整安排由谁选择优先两节？",
          ["编辑确认第一、二节", "林静默默删除第三节", "许宁宣布文章已经发布"],
          "编辑确认第一、二节",
          "建议等待编辑选择，并非未经确认直接改任务。",
        ),
        choice(
          "周五十一点最准确的交付状态是什么？",
          [
            "三节语言已交，第三节数字还有一项待问",
            "全篇语言数字都已核完",
            "只有第三节语言完成",
          ],
          "三节语言已交，第三节数字还有一项待问",
          "语言交付与数字核对分开，未定项不能被期限抹掉。",
        ),
        choice(
          "结尾怎样理解较好的工作语气？",
          [
            "用明确信息承担职责并留沟通步骤",
            "只增加客气词而不写范围",
            "把延误都写成对方性格问题",
          ],
          "用明确信息承担职责并留沟通步骤",
          "可核对的角色范围前提比空泛友好或责备更便于安排。",
        ),
        typing(
          "用课文表示安排成立条件的两字填空：版本与到稿时间不同于原____，需要重新确认。",
          "前提",
          "前提改变时重新确认，不能让旧承诺自动覆盖新的版本和范围。",
        ),
      ],
      pronunciation: [
        pron(
          "若版本改变，则先重新确认时限。",
          "Ruò bǎnběn gǎibiàn, zé xiān chóngxīn quèrèn shíxiàn.",
          [
            "Ngắt giữa tiền đề đổi và hành động; giữ 先 nghe rõ để xác nhận lại đứng trước lời hứa mới, giọng không trách móc.",
            "Pause between changed premise and action; make 先 audible so reconfirmation precedes a new promise, without an accusing tone.",
            "前提变化与行动之间轻停，先读清，表明重新确认在新承诺之前，不用责备口吻。",
          ],
        ),
        pron(
          "区分职责并非推卸责任，而是保留核对范围。",
          "Qūfēn zhízé bìngfēi tuīxiè zérèn, érshì bǎoliú héduì fànwéi.",
          [
            "Đọc hai vế đối chiếu bình tĩnh; không chỉ nhấn 并非, đọc rõ phạm vi kiểm để phần giải thích có nội dung cụ thể.",
            "Keep the contrast calm, giving the checking scope weight as well as 并非 so the explanation has concrete content.",
            "两边对照语气平静，不只强调并非，还把核对范围读清，让解释有具体责任内容。",
          ],
        ),
      ],
      tasks: [
        task(
          "writing",
          [
            "Viết email bàn giao cuối: phiên bản, phần ngôn ngữ đã xong, số liệu còn chờ và lý do không ghi ‘tất cả đã kiểm’.",
            "Write the final delivery email with version, completed language scope, pending figures and why all checked is inaccurate.",
            "写最终交付邮件，包含版本、语言完成范围、待核数字与不能写全部校对的原因。",
          ],
          "您好，现交第三版三节语言检查，前两节按确认优先顺序先交，其余也已完成。这是语言范围的交付，不等于数字全核。许宁已确认第一、二节，第三节有一项仍待询问，清单一并附上。原安排以周三两点收到第二版并确认范围为前提，实际五点到第三版且有新增与数字变化，因此曾重新确认时限；您接受了两节先处理、其余周五十点前交的调整。区分职责并非推掉任务，而是让接收者知道每部分的状态。建议标题保留第三版语言检查完成，不写全部校对。发布请待问题处理后另定，不能因为接近中午省掉未核项。",
          [
            "Đúng phiên bản, vai trò, lịch được chấp nhận và số liệu còn chờ; không tự cam kết thay người khác.",
            "Retain version, roles, accepted schedule and pending figures without promising for another person.",
            "版本职责接受的安排与待核数字准确，不替别人作承诺。",
          ],
          [
            "Phân trạng thái và tiền đề; dùng cách giải thích lịch sự kèm thông tin, không quy lỗi.",
            "Separate states and premises with informative, tactful explanation rather than blame.",
            "状态前提分开，礼貌解释有具体信息，不归责。",
          ],
        ),
        task(
          "speaking",
          [
            "Đề xuất cách trả lời sau khi nhận bản ba trễ: thừa nhận mục tiêu, hỏi ưu tiên, nêu phạm vi và người kiểm số liệu.",
            "Propose a reply to late version three: acknowledge the goal, ask priority and state scope and the figure checker.",
            "提出收到较晚第三版后的回复，承认目标、询问优先、说明范围与数字负责人。",
          ],
          "我知道我们想在周五中午前整理好文章。现在收到的是周三五点第三版，原先前提却是两点前收到第二版并确认范围，所以需要先更新安排，不是重复原承诺或说你总让人延误。我能先在周四四点前检查两节语言，其余周五十点前交，还请确认是否第一、二节优先。数字变化清单转交许宁，请他说明确认时间，我不替他保证已全部核完。区分职责并非不负责，而是保留每部分的真实状态。交付时写版本、节数和未定项；即使语言已交，也不能把标题写成全部校对完成。若之后又改版本，我们先核对新增范围再确认下一步。",
          [
            "Lời đề xuất đúng tiền đề đổi, hai thời hạn và việc chờ xác nhận; giữ vai trò số liệu.",
            "Keep changed premises, both deadlines and pending confirmation explicit, retaining figure responsibility.",
            "提议前提两期限与待确认清楚，数字职责保留。",
          ],
          [
            "Nói mốc giờ rõ, dùng 还请 và 并非…而是… theo thái độ hợp tác; không hứa thay nhiệm vụ khác.",
            "Make times clear and use 还请/并非…而是… cooperatively without promising other duties.",
            "时间清楚，还请并非而是体现合作，不替其他职责承诺。",
          ],
        ),
      ],
      review: [
        [
          "Che bài, sửa hai câu trả lời đầu bằng một tiền đề, một phạm vi và bước hỏi lại; giữ phần số liệu chưa kiểm.",
          "Hide the text and revise both initial replies with a premise, scope and clarification step, retaining pending figures.",
          "遮课文为两初回复补前提范围与再问步骤，保留未核数字。",
        ],
        [
          "Chọn tình huống hư cấu deadline đổi, nói phần bạn có thể nhận và một điều cần người khác xác nhận trước.",
          "Choose a fictional changed-deadline case, state work you can accept and something another person must confirm.",
          "自拟期限改变情形，说明可接部分与别人须先确认的一项。",
        ],
      ],
    },
    {
      title: [
        "Ba nguồn, ba thời điểm: viết hướng dẫn tham quan",
        "Three sources and times: write a visit guide",
        "三份来源三个时点：写参观说明",
      ],
      text: "展厅讲解训练给新人三份模拟资料：旧导览、留言表与开放通知。旧导览以北口为入口，注明两级台阶；五十份留言中三十份说常从北口进。通知说南口本月新开、无台阶，但周二下午两点至三点检查，暂停进入。陈乔准备写，大家喜欢北口，所以所有访客都从北口走。\n\n同伴先问留言何时收集，发现是六周前，当时南口尚未开放。北口常被使用不等于访客喜欢台阶，也不能说明新入口打开以后仍选北口。五十份留言的对象只是当次回复者，未回复者的需要未知。陈乔把喜欢改成当时常用，并在数字旁保留日期，不混合行为偏好与现在。\n\n另一位新人想反过来写，现在南口总是最好。工作人员提醒，上周六北口拥挤是一次学生团到访的记录，不能代表每天；南口无台阶也不说明每位访客的全部需要都相同。不同入口的开门时段、到达方向和实际安排仍要核对，便利不是唯一标准。\n\n小组把三份资料并排，区分旧路线、过去行为与当前通知。就需要避免台阶的访客而言，南口提供另一选择，但应保留周二检查时间；就五十份留言而言，可以报告当时习惯，不能替全体表达喜好。不论选择哪个入口，都要核对适用日期与开放时段。未知路线标待确认，不随手补上。\n\n一位模拟访客说想在周二两点半来，不便走台阶。陈乔没有直接保证南口可进，也没有让他当然改走北口。她说明通知写该时段暂停进入，建议先向现场人员确认别的可用安排，或讨论三点以后再来；后一个方案也要核对当天实际情况。说明要连到具体需求时间，不只列入口名。\n\n最终导览保留三份材料的时间与对象，写旧导览所述北口有台阶、留言反映六周前使用、南口本月开放及周二检查限制。学生团的拥挤只作一次观察，不作所有日子的保证。陈乔把北口最好或南口最好换成按需求核对选择，并列仍需询问的安排。这样读者能看出每句话从哪来，也能知道哪些部分尚未确认，不会把几个不同范围的来源拼成没有条件的结论。",
      translation: [
        "Buổi tập thuyết minh cho người mới ba tài liệu mô phỏng: hướng dẫn cũ, bảng ý kiến và thông báo mở cửa. Bản cũ lấy cửa bắc làm lối vào, ghi hai bậc; trong năm mươi phản hồi, ba mươi nói thường đi cửa bắc. Thông báo nói cửa nam mới mở tháng này, không bậc, nhưng kiểm tra từ hai đến ba giờ chiều thứ Ba nên tạm ngừng vào. Trần Kiều định viết mọi người thích cửa bắc, vì vậy mọi khách đều đi cửa ấy.\n\nBạn hỏi lúc thu ý kiến và thấy sáu tuần trước, khi cửa nam chưa mở. Cửa bắc được dùng thường xuyên không nghĩa khách thích bậc, cũng chưa nói mở cửa mới rồi họ vẫn chọn bắc. Năm mươi phản hồi chỉ là người đáp lần đó; nhu cầu người chưa đáp chưa rõ. Trần đổi thích thành thường dùng lúc ấy, giữ ngày cạnh số để không trộn hành vi, sở thích và hiện tại.\n\nNgười mới khác muốn đảo thành cửa nam bây giờ luôn tốt nhất. Nhân viên nhắc cửa bắc đông thứ Bảy trước là ghi nhận một đoàn học sinh, chưa đại diện mỗi ngày. Cửa nam không bậc cũng chưa nói mọi khách có mọi nhu cầu giống nhau. Giờ mở, hướng tới và bố trí thực tế từng cửa vẫn cần kiểm; không biến một tiện ích thành tiêu chuẩn duy nhất.\n\nNhóm đặt tài liệu cạnh nhau, tách tuyến cũ, hành vi trước và thông báo hiện tại. Với khách cần tránh bậc, nam thêm lựa chọn nhưng phải giữ giờ kiểm tra thứ Ba. Với năm mươi phản hồi, có thể báo thói quen lúc ấy, không nói thay sở thích toàn bộ khách. Dù chọn cửa nào đều cần đối chiếu ngày áp dụng, giờ mở. Tuyến chưa biết ghi chờ xác nhận, không tự điền cho hướng dẫn trông đủ.\n\nKhách mô phỏng muốn tới hai giờ rưỡi thứ Ba, khó đi bậc. Trần không bảo đảm nam vào được, cũng không bảo đương nhiên chuyển bắc. Cô nêu thông báo tạm ngừng lúc ấy, đề nghị hỏi nhân viên tại chỗ phương án khác hoặc bàn tới sau ba giờ; phương án sau vẫn cần kiểm tra thực tế ngày đó. Hướng dẫn cần gắn nhu cầu và giờ cụ thể, không chỉ liệt kê tên cửa.\n\nBản cuối giữ thời điểm, đối tượng của ba nguồn: bắc có bậc theo hướng dẫn cũ, phản hồi nêu sử dụng sáu tuần trước, nam mới mở và giới hạn kiểm tra thứ Ba. Đông của đoàn học sinh chỉ là một quan sát, chưa bảo đảm mọi ngày. Trần thay cửa bắc hay nam tốt nhất bằng đối chiếu lựa chọn theo nhu cầu, liệt kê phần vẫn cần hỏi. Người đọc thấy câu đến từ đâu, phần nào chưa xác nhận, không ghép nhiều phạm vi thành kết luận vô điều kiện.",
        "Gallery-guide training gives newcomers three simulated documents: an old guide, a feedback sheet and an opening notice. The old guide uses the north entrance with two steps. Thirty of fifty responses report using it often. The notice says a step-free south entrance opened this month, but closes for checking from two to three on Tuesday. Chen Qiao plans to say everyone likes the north entrance and all visitors should use it.\n\nA peer asks when feedback was collected: six weeks earlier, before the south opened. Frequent use does not establish a preference for steps or current choice after another entrance opens. The fifty replies represent those respondents, leaving nonrespondents' needs unknown. Chen replaces liking with use at that time and retains dates rather than blending behavior, preference and the present.\n\nAnother newcomer proposes calling the south always best. Staff note that north-entrance crowding last Saturday records one student group, not every day. Step-free entry also does not make every visitor's needs identical. Opening times, approach directions and arrangements require checking; one benefit is not the sole criterion.\n\nThe group compares old routing, past behavior and current notice. For visitors avoiding steps, the south adds a choice while retaining Tuesday's closure. The fifty replies support a historical habit report, not everyone's preferences. Whichever entrance is selected, its applicable date and hours require checking. Unknown routes stay pending rather than being invented for a complete-looking guide.\n\nA simulated visitor hopes to arrive at two-thirty Tuesday and cannot conveniently use steps. Chen guarantees neither the south nor an automatic north alternative. She states the notice's closure and suggests asking on-site staff about alternatives or discussing arrival after three, still checking actual conditions that day. Guidance must connect entrances to concrete needs and time.\n\nThe final guide retains dates and populations: steps in the old north description, six-week-old use reports, the south's new opening and Tuesday restriction. The student crowd remains one observation, not an all-day guarantee. Conditional, need-based checking replaces a best-entrance slogan, with outstanding inquiries visible. Readers can trace every claim and see uncertainty without merging differently scoped sources into an unconditional conclusion.",
      ],
      objectives: [
        [
          "Đối chiếu thời điểm, đối tượng và loại thông tin của nhiều nguồn, không ghép sai phạm vi.",
          "Compare source dates, populations and information types without merging their scopes.",
          "对照多来源时间对象与信息类型，不混合范围。",
        ],
        [
          "Viết hướng dẫn theo nhu cầu và giờ cụ thể, giữ giới hạn và bước hỏi khi chưa biết.",
          "Write guidance for specific needs/times while retaining limits and an inquiry step.",
          "按具体需求时间写说明，保留限制与未知时询问步骤。",
        ],
      ],
      points: [
        point(
          [
            "就…而言 giữ đối tượng của nhận xét",
            "就…而言 retains a judgment's object",
            "就而言：保留评价对象",
          ],
          [
            "就…而言 đặt rõ đang xét nguồn hay nhóm nào; ‘với người cần tránh bậc’ không tự thành ‘với mọi khách’. Nêu ngày và loại thông tin cùng đối tượng: hành vi dùng cửa trước đây chưa chứng minh sở thích hoặc lựa chọn hiện nay.",
            "就…而言 specifies the source or group considered; visitors avoiding steps is not everyone. Retain date and information type with the object: historical entrance use establishes neither preference nor present choice.",
            "就而言明确考虑哪种来源或哪组人，需避免台阶者不自动变成全体。对象应带时间与信息类型，以前使用入口不能证明偏好或现在选择。",
          ],
          [
            [
              "就需要避免台阶的访客而言，南口是另一选择。",
              "Jiù xūyào bìmiǎn táijiē de fǎngkè ér yán, nánkǒu shì lìng yì xuǎnzé.",
              "Với khách cần tránh bậc, nam là lựa chọn khác.",
              "For visitors needing to avoid steps, the south is another option.",
              "需求范围",
            ],
            [
              "就这五十份留言而言，它们反映当时习惯。",
              "Jiù zhè wǔshí fèn liúyán ér yán, tāmen fǎnyìng dāngshí xíguàn.",
              "Với năm mươi phản hồi này, chúng phản ánh thói quen lúc đó.",
              "These fifty responses reflect habits at that time.",
              "来源范围",
            ],
          ],
        ),
        point(
          [
            "不论…都… áp dụng yêu cầu, không đồng nhất nhu cầu",
            "不论…都… applies a requirement, not identical needs",
            "不论都：共同行动而非相同需求",
          ],
          [
            "不论…都… nói một yêu cầu giữ nguyên giữa các lựa chọn, ở đây là kiểm tra ngày và giờ. Không vì thế nói mọi người nên chọn cùng cửa hay mọi tuyến đã xác nhận; tách quy tắc kiểm tra chung khỏi thông tin riêng và phần đang chờ.",
            "不论…都… keeps a requirement across choices: checking date and hours here. It does not require the same entrance for everyone or certify every route. Separate the shared checking action from specific information and pending parts.",
            "不论都表示不同选择下同一要求仍适用，此处为核对日期时段。不因此说人人走同一入口或所有路线已定，应分开共同行动、具体信息与待确认部分。",
          ],
          [
            [
              "不论选择哪个入口，都要核对开放时段。",
              "Búlùn xuǎnzé nǎge rùkǒu, dōu yào héduì kāifàng shíduàn.",
              "Chọn cửa nào cũng phải đối chiếu giờ mở.",
              "Whichever entrance you choose, check its opening hours.",
              "共同行动",
            ],
            [
              "不论原先怎样习惯，都不能代替当前通知。",
              "Búlùn yuánxiān zěnyàng xíguàn, dōu bù néng dàitì dāngqián tōngzhī.",
              "Dù trước quen ra sao cũng không thay được thông báo hiện tại.",
              "Earlier habits cannot replace the current notice.",
              "时间区别",
            ],
          ],
        ),
      ],
      vocabulary: vocab(
        "导览|dǎolǎn|hướng dẫn tham quan|visitor guide|参观路线说明;入口|rùkǒu|lối vào|entrance|进入的地方;台阶|táijiē|bậc thềm|steps|高低分层的踏步;无台阶|wú táijiē|không có bậc|step-free|没有高低踏步;时段|shíduàn|khoảng giờ|time window|一段时间;暂停|zàntíng|tạm ngừng|suspend temporarily|暂时停止;对象|duìxiàng|nhóm được xét|population considered|所讨论的人或材料;偏好|piānhào|sở thích thiên về|preference|比较喜欢的选择;习惯|xíguàn|thói quen|habit|常见行为方式;拥挤|yōngjǐ|đông chật|crowded|人多空间紧;通知|tōngzhī|thông báo|notice|传达安排的信息;适用|shìyòng|áp dụng phù hợp|applicable|符合使用条件;具体|jùtǐ|cụ thể|specific|明确到实际情况;并排|bìngpái|đặt cạnh nhau|side by side|排列在一起;询问|xúnwèn|hỏi để biết|inquire|向人问情况;追溯|zhuīsù|lần về nguồn|trace back|查到原来源",
      ),
      questions: [
        choice(
          "五十份留言的时间为什么重要？",
          [
            "收集时南口尚未开放",
            "证明南口永远不能开放",
            "已经包含今天所有访客",
          ],
          "收集时南口尚未开放",
          "六周前行为不能自动代表有新选择后的当前偏好。",
        ),
        choice(
          "三十人常用北口最直接支持哪种说法？",
          [
            "这些回复者当时常从北口进",
            "全体访客喜欢台阶",
            "所有访客现在必须走北口",
          ],
          "这些回复者当时常从北口进",
          "来源范围为回复者和当时行为，不是全体偏好或当前命令。",
        ),
        choice(
          "上周六北口拥挤记录的范围是什么？",
          ["一次学生团到访", "所有日期的全部访客", "新南口每小时的容量"],
          "一次学生团到访",
          "单次观察保留具体背景，不能覆盖每天。",
        ),
        choice(
          "周二两点半需要避免台阶的模拟访客应怎样获知安排？",
          [
            "说明南口暂停并先向现场人员询问",
            "保证南口此时照常可进",
            "不问就让他必须改走北口",
          ],
          "说明南口暂停并先向现场人员询问",
          "通知写两点到三点暂停，其他可用安排还需确认。",
        ),
        choice(
          "‘不论选哪个入口都要核对时段’是否要求人人走同一入口？",
          [
            "不要求，它只保留共同检查",
            "要求，所有需要都完全相同",
            "不要求，因为时段无关紧要",
          ],
          "不要求，它只保留共同检查",
          "共同行动与同一种路线选择不是一回事。",
        ),
        choice(
          "最终导览如何处理尚不清楚的路线？",
          [
            "标待询问并保留来源时间对象",
            "为显得完整自行补出路线",
            "删除全部限制写南口总最好",
          ],
          "标待询问并保留来源时间对象",
          "清楚的说明让未知可见，而不是拼成无条件结论。",
        ),
        typing(
          "用课文中与‘就’配合、限定评价范围的两字填空：就这五十份留言____，它们反映当时习惯。",
          "而言",
          "就而言限定当前考虑的对象，不把回复者当成全体。",
        ),
      ],
      pronunciation: [
        pron(
          "就这五十份留言而言，它们反映当时习惯。",
          "Jiù zhè wǔshí fèn liúyán ér yán, tāmen fǎnyìng dāngshí xíguàn.",
          [
            "Nhóm 五十份留言而言 trước khi ngắt; nhấn 当时 vừa đủ để người nghe giữ thời điểm, không tưởng thông tin hiện tại.",
            "Group the source phrase before pausing and give 当时 enough weight to preserve the historical time rather than imply current behavior.",
            "五十份留言而言在停顿前成组，当时有适度重音，保留过去时间，不误听成当前行为。",
          ],
        ),
        pron(
          "不论选择哪个入口，都要核对开放时段。",
          "Búlùn xuǎnzé nǎge rùkǒu, dōu yào héduì kāifàng shíduàn.",
          [
            "Giữ 不论…都… thành cặp; 不 trước thanh bốn 论 đọc bú khi nói liền. Đọc rõ hành động kiểm tra, không biến thành mệnh lệnh chọn cùng cửa.",
            "Pair 不论…都…; in connected speech 不 becomes bú before fourth-tone 论. Keep the checking action clear without implying one entrance for everyone.",
            "不论与都成对，连读时不在四声论前读bú；核对时段行动读清，不把共同行动误读成人人同路。",
          ],
        ),
      ],
      tasks: [
        task(
          "writing",
          [
            "Viết hướng dẫn từ ba nguồn mô phỏng: giữ ngày, đối tượng, bậc, giờ kiểm tra và cách hỏi cho khách hai giờ rưỡi.",
            "Write a guide from the simulated sources retaining dates, people, steps, closure hours and an inquiry path for the two-thirty visitor.",
            "用三模拟来源写导览，保留日期对象台阶检查时段与两点半访客询问办法。",
          ],
          "旧导览以北口进入并写两级台阶，五十份留言中三十份说常用北口；留言收于六周前，当时南口未开，因此只能报告那些回复者的当时习惯，不能说全体喜欢台阶或现在都选北口。通知写南口本月开放且无台阶，周二两点至三点检查暂停。就需避免台阶的访客而言，它是另一选择，但不保证任何时段都可进。不论选择哪个入口，都核对适用日期与开放时间。两点半来访者应先问现场其他安排，或讨论三点以后并核对实际情况，不直接保证南口或当然改北口。上周六拥挤只属一次学生团观察，未知路线标待询问，来源时间对象都保留。",
          [
            "Thông tin ba nguồn, phạm vi lịch sử, thời điểm khách và điều chưa biết chính xác.",
            "Retain all three sources, historical scope, visitor timing and unknowns accurately.",
            "三来源历史范围访客时间与未知准确保留。",
          ],
          [
            "Dùng 就…而言 và 不论…都… đúng phạm vi, tách lựa chọn với yêu cầu kiểm tra.",
            "Use 就…而言/不论…都… within scope, separating choice from the checking requirement.",
            "就而言不论都范围准确，选择与核对要求分开。",
          ],
        ),
        task(
          "speaking",
          [
            "Trả lời khách mô phỏng cần tránh bậc tới thứ Ba hai giờ rưỡi; nêu điều đã biết, phần cần hỏi và vì sao số liệu cũ chưa chọn thay họ.",
            "Reply to the simulated visitor avoiding steps at two-thirty Tuesday: state knowns, inquiries and why old counts cannot choose for them.",
            "回应周二两点半需避台阶的模拟访客，说明已知、待询问及旧数字为何不能代选。",
          ],
          "按这份模拟通知，南口本月新开且没有台阶，但周二下午两点到三点检查暂停，您两点半来不能被直接保证可进。我们先问现场人员有没有其他可用安排，或讨论三点以后到访，仍要核对当天情况，不能因为北口存在就说您当然改走它。旧导览写北口有两级台阶，五十份留言中三十份常用北口，却收在六周前，那时南口未开；习惯不等于偏好，也不代表您的需要。就避免台阶而言，南口增加选择，不论选哪口都看日期时段。学生团拥挤只是一回观察，未知路线我会标待确认，而不为让说明完整随手补出。",
          [
            "Đáp đúng nhu cầu và giờ, giữ thông báo tạm ngừng, bước hỏi và phạm vi ý kiến cũ.",
            "Address the specific need/time with closure, inquiry and the old feedback's scope intact.",
            "需求时间准确，暂停询问与旧意见范围保留。",
          ],
          [
            "Đọc rõ giờ và phủ định, ngắt khi chuyển từ nguồn cũ sang hiện tại; thái độ hỗ trợ mà chưa bảo đảm.",
            "Make times/negatives clear and pause between old and current sources; offer support without unverified guarantees.",
            "时间否定清楚，旧今来源转移时停顿，帮助而不作未确认保证。",
          ],
        ),
      ],
      review: [
        [
          "Che bài, ghép từng nguồn với thời điểm và điều nó chưa chứng minh; nêu hai cách mở rộng phạm vi sai.",
          "Hide the text, match each source to its time and limits, and name two invalid expansions.",
          "遮课文对应各来源时间与未证明内容，说两种范围扩大错误。",
        ],
        [
          "Soạn một hướng dẫn hư cấu từ thông báo mới và phản hồi cũ; giữ mốc ngày, nhu cầu cụ thể và một bước xác nhận.",
          "Draft fictional guidance from a new notice and old feedback, retaining dates, a specific need and a confirmation step.",
          "用新通知旧反馈自拟说明，保留日期具体需求与确认步骤。",
        ],
      ],
    },
    {
      title: [
        "Sửa tiền giả định trong cuộc trò chuyện",
        "Repairing a presupposition in conversation",
        "对话中的预设与澄清",
      ],
      text: "社团排练结束后，负责人对林夏说，你怎么又迟到了？林夏愣了一下。她当天四点到过教室，门上却贴着改到五点的纸条。原通知写四点，她没有收到群里的新消息；等到四点五十分，她为了赶末班车先走。负责人只看见她没参加五点的排练，就把缺席说成迟到。\n\n林夏本想回答，我没有迟到，但想到对方可能只知道最后的安排，便先问，你说的迟到，是指今天五点没到，还是上周那次？负责人说，两次你都没在开始时出现。林夏拿出上周签到记录，说明那天自己按通知准时到场，只是坐在后排。又字带入了此前已经迟到的意思，而这个前提尚未核对。\n\n负责人有些尴尬，说，难道改时间还要一个个通知吗？这句话形式上是问是否需要逐人通知，语气却像已经认定不需要，容易让林夏觉得自己的困难被否定。她没有马上争论通知所有人的制度，而是复述，你担心逐人确认太花时间，对吗？负责人点头，说他以为群消息人人都会看到。\n\n林夏接着说明，我理解时间有限，不过我今天按旧通知到过，后来为赶车离开；如果以后有临时调整，能否在原通知位置也标清？她把时间、行为与建议分开，没有说负责人故意不通知，也没有把自己按旧时间到场等同于参加了排练。负责人承认只发群消息未必够，但仍需了解谁无法及时查看。\n\n旁边的人说，你们不就是谁都不让步吗？林夏请他先听双方已经接受的部分：负责人承认通知方式有缺口，她也接受以后离开前尽量联系。双方不同意的是能否据缺席判断一再迟到，不是所有事都拒绝。负责人补充，下一次先同时更新群消息与门口纸条，收到困难反馈再讨论额外办法。\n\n谈话结束时，负责人改说，今天五点你没参加，我之前不知道你四点来过，上周迟到的说法也不准确。林夏答，谢谢你改正，我下次看到变更会尽早联系。记录没有删去缺席事实，却撤回未经确认的又迟到。双方通过具体询问、复述和更正找到下一步，澄清也没有被当成承认全部指责。",
      translation: [
        "Sau buổi tập của câu lạc bộ, người phụ trách nói với Lâm Hạ: ‘Sao bạn lại đến muộn nữa?’ Lâm khựng lại. Hôm đó cô đã tới phòng lúc bốn giờ, nhưng trên cửa dán giấy đổi sang năm giờ. Thông báo cũ ghi bốn giờ, cô chưa nhận tin mới trong nhóm. Đợi tới bốn giờ năm mươi, cô về để kịp chuyến xe cuối. Người phụ trách chỉ thấy cô không tham gia buổi tập năm giờ nên gọi sự vắng mặt là đi muộn.\n\nLâm định đáp ‘Tôi không đi muộn’, rồi nghĩ có thể người kia chỉ biết lịch sau cùng. Cô hỏi trước: ‘Đi muộn mà bạn nói là hôm nay không có mặt lúc năm giờ hay chuyện tuần trước?’ Anh nói cả hai lần đều không thấy cô khi bắt đầu. Lâm đưa hồ sơ điểm danh tuần trước, giải thích hôm đó tới đúng giờ theo thông báo, chỉ ngồi hàng sau. Chữ ‘lại’ đưa vào ý trước đây đã đi muộn, nhưng tiền đề ấy chưa được đối chiếu.\n\nNgười phụ trách hơi ngượng, nói: ‘Chẳng lẽ đổi giờ còn phải báo từng người sao?’ Hình thức câu hỏi là có cần thông báo riêng, nhưng giọng nói như đã cho rằng không cần, dễ khiến Lâm cảm thấy khó khăn của mình bị phủ nhận. Cô không lập tức tranh luận quy định báo cho mọi người mà diễn lại: ‘Bạn lo xác nhận riêng tốn quá nhiều thời gian, đúng không?’ Anh gật đầu, nói đã nghĩ ai cũng sẽ thấy tin nhóm.\n\nLâm giải thích tiếp: ‘Tôi hiểu thời gian có hạn. Tuy vậy hôm nay tôi tới theo thông báo cũ rồi về để kịp xe. Sau này nếu đổi đột xuất, có thể ghi rõ cả ở chỗ thông báo gốc không?’ Cô tách thời điểm, hành vi và đề nghị; không nói anh cố tình không báo, cũng không coi tới theo giờ cũ là đã tham gia tập. Anh thừa nhận chỉ nhắn nhóm chưa chắc đủ, nhưng vẫn cần biết ai không thể xem kịp.\n\nMột người bên cạnh nói: ‘Chẳng phải hai người đều không chịu nhượng bộ sao?’ Lâm nhờ anh nghe những phần hai bên đã chấp nhận: người phụ trách thừa nhận cách báo có thiếu sót; cô cũng đồng ý lần sau cố liên hệ trước khi rời đi. Bất đồng là có thể từ vắng mặt kết luận liên tục đi muộn hay không, chứ không phải từ chối mọi việc. Người phụ trách nói lần tới cập nhật đồng thời tin nhóm và giấy cửa, nhận phản hồi khó khăn rồi bàn biện pháp thêm.\n\nCuối cuộc nói chuyện, anh sửa thành: ‘Hôm nay năm giờ bạn không tham gia. Trước đó tôi chưa biết bạn đã tới lúc bốn giờ; nói bạn đi muộn tuần trước cũng không chính xác.’ Lâm cảm ơn và nói lần sau thấy đổi lịch sẽ liên hệ sớm. Hồ sơ giữ việc vắng mặt nhưng rút lại ‘lại đi muộn’ chưa xác nhận. Hỏi cụ thể, diễn lại và sửa lời giúp tìm bước tiếp; làm rõ cũng không bị coi là thừa nhận toàn bộ lời trách.",
        "After a club rehearsal, the coordinator asks Lin Xia why she was late again. She is taken aback. She visited the room at four that day, but a notice on its door moved rehearsal to five. The original notice said four; she had not received the new group message. At four fifty she left to catch the last bus. The coordinator saw only her absence from the five o'clock rehearsal and called it lateness.\n\nLin plans to deny being late but realizes he may know only the final schedule. She first asks whether he means her absence at five today or the previous week. He says she was missing at the start both times. Lin produces last week's attendance record: she arrived on time as notified but sat at the back. Again introduces a previous instance of lateness, yet that premise has not been checked.\n\nEmbarrassed, he asks whether a time change really requires telling everyone individually. Formally a question, his tone suggests he already thinks it unnecessary, potentially dismissing Lin's difficulty. Instead of debating a universal notification rule, she restates his concern: does individual confirmation take too much time? He agrees and says he assumed everyone would see the group message.\n\nLin recognizes limited time, explains arriving under the old notice and leaving for the bus, then asks whether future sudden changes could also appear where the original notice was posted. She separates timing, actions and a proposal. She neither alleges deliberate exclusion nor treats arriving at the old time as attending rehearsal. He accepts that group messaging alone may be insufficient but needs to learn who cannot check promptly.\n\nAn onlooker says neither is willing to compromise. Lin asks him to hear what they have accepted: the coordinator acknowledges a gap in notification, and she agrees to try contacting someone before leaving next time. Their disagreement concerns inferring repeated lateness from absence, rather than rejecting everything. He proposes updating the group and door notice together, then discussing additional measures when difficulties are reported.\n\nHe finally corrects his account: she did not attend at five today, he had not known she came at four, and the previous week's lateness claim was inaccurate. Lin thanks him and will contact someone early when she sees a change. Absence remains in the record, but unverified repeated lateness is withdrawn. Specific questions, restatement and correction produce a next step; clarification does not concede every accusation.",
      ],
      objectives: [
        [
          "Nhận ra tiền đề trong 又 và hỏi lại sự kiện trước khi đáp lời trách.",
          "Identify a premise in 又 and clarify the event before responding to a complaint.",
          "识别又带入的前提，回应指责前先澄清事件。",
        ],
        [
          "Diễn lại điều lo ngại và sửa cách kể mà vẫn giữ sự kiện đã xác nhận.",
          "Restate a concern and repair an account while retaining confirmed events.",
          "复述顾虑并修正说法，保留已确认事实。",
        ],
      ],
      points: [
        point(
          [
            "又: sự lặp lại phải có căn cứ",
            "又: repetition needs a basis",
            "又：重复需要依据",
          ],
          [
            "又 thường nêu sự việc lặp lại. Trong lời trách ‘又迟到’, người nói đưa lần muộn trước vào làm tiền đề; hãy hỏi lần nào và đối chiếu trước khi nhận hoặc phủ nhận cả câu. Vắng buổi và đến muộn khác nhau, việc sửa tên sự kiện không xóa việc vắng mặt.",
            "又 often marks recurrence. In a complaint such as 又迟到 it brings earlier lateness into the premise; ask which event and check it before accepting or denying the entire account. Absence differs from lateness, and correcting the event label does not erase absence.",
            "又常表示事情重复。又迟到的指责带入此前迟到的前提，可先问哪次并核对，再接受或否认整句。缺席与迟到不同，改正事件名称不等于删去缺席事实。",
          ],
          [
            [
              "你说我又迟到，是指哪一次？",
              "Nǐ shuō wǒ yòu chídào, shì zhǐ nǎ yí cì?",
              "Bạn nói tôi lại đi muộn, đang chỉ lần nào?",
              "Which occasion do you mean when you say I was late again?",
              "核对前提",
            ],
            [
              "我没有参加五点的排练，但四点来过。",
              "Wǒ méiyǒu cānjiā wǔ diǎn de páiliàn, dàn sì diǎn lái guo.",
              "Tôi không tham gia tập năm giờ nhưng đã tới lúc bốn giờ.",
              "I did not attend rehearsal at five, but I came at four.",
              "区分行为",
            ],
          ],
        ),
        point(
          [
            "难道…吗: câu hỏi tu từ và cách hỏi lại",
            "难道…吗: a rhetorical question and a clarification",
            "难道吗：反问与澄清",
          ],
          [
            "难道…吗 thường là phản vấn, bộc lộ kỳ vọng hoặc ngạc nhiên chứ không chỉ xin thông tin; lực của câu còn tùy giọng và quan hệ. Có thể hỏi ‘你的意思是…对吗？’ để người kia xác nhận mối lo, rồi đưa sự kiện cụ thể thay vì suy luôn rằng họ cố tình trách.",
            "难道…吗 often introduces a rhetorical question expressing expectation or surprise rather than simply requesting information; force depends on tone and relationship. Use 你的意思是…对吗？ to check the concern, then present concrete events without automatically inferring deliberate blame.",
            "难道吗常用于反问，表达预期或惊讶，不只是索取信息；力度还受语气与关系影响。可用你的意思是对吗核对顾虑，再给具体事实，不直接推断对方故意指责。",
          ],
          [
            [
              "难道改时间还要一个个通知吗？",
              "Nándào gǎi shíjiān hái yào yí ge ge tōngzhī ma?",
              "Chẳng lẽ đổi giờ còn phải báo từng người sao?",
              "Does changing the time really require notifying everyone individually?",
              "原话反问",
            ],
            [
              "你的意思是，逐人确认太花时间，对吗？",
              "Nǐ de yìsi shì, zhú rén quèrèn tài huā shíjiān, duì ma?",
              "Ý bạn là xác nhận từng người quá tốn thời gian, đúng không?",
              "Do you mean that confirming with each person takes too much time?",
              "复述核对",
            ],
          ],
        ),
      ],
      vocabulary: vocab(
        "预设|yùshè|tiền giả định|presupposition|话语中预先带入的前提;澄清|chéngqīng|làm rõ|clarify|把不明之处说明清楚;排练|páiliàn|tập diễn|rehearse|演出前练习;负责人|fùzérén|người phụ trách|coordinator|负责安排的人;缺席|quēxí|vắng mặt|absence|没有参加;迟到|chídào|đến muộn|arrive late|晚于开始时间到达;签到|qiāndào|điểm danh|sign in|记录到场;末班车|mòbānchē|chuyến xe cuối|last bus|当天最后一班车;尴尬|gāngà|ngượng ngùng|embarrassed|处境不自在;反问|fǎnwèn|hỏi tu từ|rhetorical question|借问句表达判断;复述|fùshù|diễn lại|restate|把已说内容再表达;顾虑|gùlǜ|điều lo ngại|concern|担心的问题;让步|ràngbù|nhượng bộ|concede|接受部分不同要求;撤回|chèhuí|rút lại|withdraw|收回先前说法;核对|héduì|đối chiếu|check against a record|比较确认是否一致;变更|biàngēng|thay đổi|change|调整原安排",
      ),
      questions: [
        choice(
          "林夏当天做了什么？",
          [
            "四点来过，四点五十分为赶车离开",
            "五点参加后迟到签名",
            "从来没到过教室",
          ],
          "四点来过，四点五十分为赶车离开",
          "旧通知写四点；她到过但未参加改到五点的排练，不能混称迟到。",
        ),
        choice(
          "又迟到的说法额外带入什么？",
          ["此前已有迟到情况", "她已经同意新时间", "群消息一定没发出"],
          "此前已有迟到情况",
          "又带入重复前提，文中此前迟到尚未核对，并被签到记录纠正。",
        ),
        choice(
          "上周记录支持哪个判断？",
          [
            "她按通知准时到场，只坐在后排",
            "她总在五点离开",
            "所有人都没看群消息",
          ],
          "她按通知准时到场，只坐在后排",
          "上周签到只说明她那次的到场，不证明所有人的行为。",
        ),
        choice(
          "林夏为何先复述负责人的顾虑？",
          [
            "核对是否担心逐人确认太费时",
            "承认自己每次都迟到",
            "保证不再提出建议",
          ],
          "核对是否担心逐人确认太费时",
          "复述用对吗给对方确认机会，不等于接受一再迟到的指责。",
        ),
        choice(
          "对旁观者所说谁都不让步，哪项反驳有依据？",
          [
            "双方已经各接受一部分改进",
            "双方在所有问题上意见相同",
            "负责人已经逐人通知过",
          ],
          "双方已经各接受一部分改进",
          "负责人承认通知缺口，林夏接受尽量先联系；仍保留对重复迟到判断的分歧。",
        ),
        choice(
          "最后更正保留了什么？",
          [
            "当天五点未参加，撤回不准确的重复迟到",
            "承认所有指责且删掉到场事实",
            "把未看群消息改成故意拒绝排练",
          ],
          "当天五点未参加，撤回不准确的重复迟到",
          "更正区分事实与标签，保留缺席，撤回未经确认的又迟到。",
        ),
        typing(
          "完成核对句：你的意思是，逐人确认太花时间，___？",
          "对吗",
          "对吗请对方确认你对其顾虑的复述，未把复述说成已确认事实。",
        ),
      ],
      pronunciation: [
        pron(
          "你说我又迟到，是指哪一次？",
          "Nǐ shuō wǒ yòu chídào, shì zhǐ nǎ yí cì?",
          [
            "Dừng nhẹ sau 迟到 rồi hỏi lần nào; 一 đứng trước 次 thanh bốn nên nối lời đọc yí. Nhấn 又 để hỏi tiền đề mà vẫn giữ giọng xin làm rõ.",
            "Pause after 迟到 before asking which occasion; 一 becomes yí before fourth-tone 次. Make 又 audible as the premise being checked while retaining a clarification tone.",
            "迟到后稍停再问哪次，一在四声次前连读yí；又读清以核对前提，保持澄清而非直接争吵的语气。",
          ],
        ),
        pron(
          "你的意思是，逐人确认太花时间，对吗？",
          "Nǐ de yìsi shì, zhú rén quèrèn tài huā shíjiān, duì ma?",
          [
            "Dừng sau 是 và 时间; 意思 có âm si nhẹ, 吗 nhẹ. Để 对吗 thành lời mời xác nhận, không đọc nhanh tới mức giống đã kết luận hộ người kia.",
            "Pause after 是 and 时间; si in 意思 and final 吗 are light. Leave 对吗 as an invitation to confirm rather than rushing into a conclusion on the other person's behalf.",
            "是与时间后停顿，意思的思与句末吗读轻；对吗留出确认意味，不抢读成替对方下结论。",
          ],
        ),
      ],
      tasks: [
        task(
          "writing",
          [
            "Viết lời sửa hồ sơ cuộc nói chuyện: tách hai tuần, vắng mặt với muộn, tiền đề đã rút và bước hai bên nhận. Sau đó đề xuất một câu hỏi làm rõ cho tình huống khác.",
            "Write a corrected conversation record distinguishing the two weeks, absence/lateness, withdrawn premise and accepted steps; then propose a clarification question for another situation.",
            "写对话更正记录，区分两周缺席迟到、撤回前提与双方接受步骤，再为另一情境提出澄清问句。",
          ],
          "今天林夏按旧通知四点到教室，看到五点开始的纸条，四点五十分为赶末班车离开，所以没有参加五点排练，不等于五点以后才到。上周签到显示她按通知准时到场，只坐后排，因此又迟到的前提不准确，应撤回而保留今日缺席。负责人以为群消息人人会看，担心逐人确认费时；林夏通过你的意思是对吗核对顾虑，并建议同时更新门口通知。负责人接受通知方式有缺口，她接受下次尽量先联系，两人并非什么都不让步。另一情境中若被说又忘交材料，我会先问你指哪次和哪个版本，再对照提交记录，不以澄清代替事实核对。",
          [
            "Giữ đúng hai sự kiện, sửa tiền đề mà không xóa vắng mặt; nêu việc hai bên đã nhận.",
            "Keep the two events accurate, repair the premise without erasing absence, and name both accepted steps.",
            "两事件准确，修正前提不删缺席，写双方已接受步骤。",
          ],
          [
            "Dùng một câu hỏi 又 và một câu diễn lại …对吗 đúng mục đích.",
            "Use a 又 clarification and a …对吗 restatement for their proper purposes.",
            "用又核对前提，用对吗复述核对，目的清楚。",
          ],
        ),
        task(
          "speaking",
          [
            "Đóng vai Lâm Hạ: đáp lời 又迟到 bằng sự kiện, hỏi lại điều lo và đề nghị; giữ thái độ bình tĩnh, không nhận toàn bộ lời trách.",
            "Role-play Lin Xia: answer 又迟到 with events, check the concern and propose a step; stay calm without conceding the entire complaint.",
            "扮演林夏，用事实回应又迟到，核对顾虑并建议，平静而不接受整项指责。",
          ],
          "你说我又迟到，是指今天还是上周？我今天四点按旧通知到过，后来看到改为五点的纸条，四点五十分为赶末班车离开，所以确实没参加今天排练，但不是五点以后到场。上周签到可以核对，我按通知准时来了，只坐后排，请先更正重复迟到的说法。你的意思是逐人确认太花时间，对吗？我理解安排很多，也愿意下次离开前尽量联系。能否同时更新群消息和原通知位置，让没及时看群的人看到变化？我们已接受各自可改的部分，仍可讨论额外确认办法；我不是否认今日缺席，只希望把事情说准确。",
          [
            "Giữ thời điểm và hành vi, xin sửa lặp lại không có căn cứ, nêu hai bước cải thiện.",
            "Retain times/actions, request correction of unsupported repetition, and offer both improvement steps.",
            "时间行为准确，请修正无依据重复，提出双方改进步骤。",
          ],
          [
            "Nhấn sự kiện và dùng câu hỏi làm rõ; tránh đọc 对吗 như lời kết tội.",
            "Emphasize events and use clarification questions; avoid delivering 对吗 as an accusation.",
            "事实重音清楚，问句用于澄清，对吗不读成指责。",
          ],
        ),
      ],
      review: [
        [
          "Che bài, nói điều mà 又 thêm vào; giải thích vì sao sửa 又迟到 không xóa việc vắng mặt.",
          "Hide the text, identify what 又 adds, and explain why correcting 又迟到 does not erase absence.",
          "遮课文说又带入什么，解释更正又迟到为何不删缺席。",
        ],
        [
          "Tạo hội thoại hư cấu gồm một lời trách có tiền đề, câu hỏi đối chiếu và lời sửa có bước tiếp theo.",
          "Create a fictional exchange with a premised complaint, a checking question and a correction with a next step.",
          "自拟对话，包括带前提指责、核对问句与有下一步的更正。",
        ],
      ],
    },
    {
      title: [
        "Lời mời, xác nhận và từ chối lịch sự",
        "Invitation, confirmation and a polite refusal",
        "邀请、确认与礼貌拒绝",
      ],
      text: "国际读书小组的张宁与新成员艾拉聊起书店活动。张宁随口说，有空来坐坐，我们常在那儿聊书。艾拉记下周三下午，准备带朋友去。她后来问地址，才发现张宁没有约定日期，周三也只是她从旧活动表推来的。邀请是真诚的，却不等于一次时间地点人数都确认的安排。\n\n张宁听说误会，先说抱歉，我刚才只是欢迎你以后来，没有确认周三。他另发具体邀请：本周三三点到四点在书店二号房讨论散文，请周一六点前告诉我是否参加以及人数。这里是否参加留出了拒绝空间，也让双方知道什么仍待回复，而不是把友好的有空自动读成必须到场。\n\n艾拉回复，恐怕周三三点不方便，我四点以后才空，能否下次参加？张宁差点以为她害怕活动，想到恐怕在这里也能委婉引出不利消息，便问，你是说时间不合适，不是担心活动本身，对吗？艾拉确认还想参加，只是工作到四点。表达的礼貌意味来自情境，不能只照词典里的害怕逐字理解。\n\n一位成员提议为艾拉把活动改到四点半。张宁感谢建议，但其余四人已确认三点，房间只订到四点，不能为了显得热情保证改期。他回答，恐怕这次不方便改，不过下次定时间前可以先问大家。艾拉也说，不妨先照原安排，我可以看你们愿意分享的讨论提纲，不必替我承诺所有人的笔记。\n\n活动后，有人想写不同国家的人怎么接受邀请。艾拉提醒，自己这回理解有误，不代表同国的人都如此；她以前参加的小组通常约得很具体，而张宁这次是在随意聊天。双方习惯、关系和具体话语都可能影响理解，同一个人也会在正式邮件与朋友交谈中用不同表达。与其先给国籍贴标签，不如问清本次安排。\n\n最后，小组保留轻松的欢迎语，同时在活动邀请里列出日期、起止时间、房间、回复期限与待确认事项。收到委婉拒绝时先核对原因，不逼对方解释私人细节，也不把下次再约当成已经约好下一次。艾拉收到大家同意分享的提纲，张宁没有擅自转发私人笔记。尊重既能表现为热情，也能表现为给选择和边界留空间。",
      translation: [
        "Trương Ninh của nhóm đọc quốc tế trò chuyện với thành viên mới Ella về hoạt động ở hiệu sách. Anh tiện miệng nói: ‘Rảnh thì tới ngồi chơi, chúng tôi hay nói chuyện sách ở đó.’ Ella ghi chiều thứ Tư và định đưa bạn tới. Khi hỏi địa chỉ sau đó, cô mới biết anh chưa hẹn ngày; thứ Tư là cô suy từ lịch hoạt động cũ. Lời mời chân thành nhưng chưa phải lịch đã xác nhận đủ thời gian, địa điểm và số người.\n\nBiết hiểu lầm, Trương xin lỗi: ‘Vừa rồi tôi chỉ hoan nghênh bạn tới về sau, chưa xác nhận thứ Tư.’ Anh gửi lời mời cụ thể: thứ Tư tuần này từ ba đến bốn giờ, thảo luận tản văn ở phòng số hai của hiệu sách; vui lòng báo trước sáu giờ thứ Hai có tham gia không và bao nhiêu người. Hỏi có tham gia không dành chỗ để từ chối, giúp hai bên biết phần còn chờ đáp; không tự hiểu câu thân thiện ‘khi rảnh’ thành bắt buộc có mặt.\n\nElla đáp: ‘E là ba giờ thứ Tư không tiện, sau bốn giờ tôi mới rảnh; lần sau tham gia được không?’ Trương suýt tưởng cô sợ hoạt động. Nghĩ rằng ở đây 恐怕 cũng có thể dẫn nhẹ nhàng tới tin bất lợi, anh hỏi: ‘Ý bạn là giờ không phù hợp, không phải lo về chính hoạt động, đúng không?’ Ella xác nhận vẫn muốn tham gia nhưng làm việc tới bốn giờ. Sắc thái lịch sự đến từ ngữ cảnh, không thể chỉ dùng nghĩa “sợ” trong từ điển để dịch từng chữ.\n\nMột thành viên đề nghị đổi sang bốn giờ rưỡi cho Ella. Trương cảm ơn nhưng bốn người khác đã xác nhận ba giờ, phòng chỉ đặt tới bốn giờ; anh không thể lập tức hứa đổi chỉ để tỏ nhiệt tình. Anh đáp: ‘E rằng lần này không tiện đổi, nhưng trước khi định giờ lần sau có thể hỏi mọi người.’ Ella nói cứ theo lịch cũ cũng được, cô có thể xem đề cương thảo luận họ sẵn lòng chia sẻ; không cần thay cô hứa cung cấp toàn bộ ghi chép của mọi người.\n\nSau hoạt động, có người muốn viết về cách người các nước nhận lời mời. Ella nhắc hiểu sai của mình lần này không đại diện cho tất cả người cùng nước. Những nhóm cô từng tham gia thường hẹn rất cụ thể, trong khi Trương lần này đang tán gẫu. Thói quen, quan hệ và câu nói cụ thể đều có thể ảnh hưởng; cùng một người cũng diễn đạt khác trong thư trang trọng và khi nói với bạn. Thay vì gắn nhãn quốc tịch trước, nên hỏi rõ lịch lần này.\n\nCuối cùng nhóm giữ lời chào mời thoải mái, nhưng trong lời mời hoạt động thực tế ghi ngày, giờ đầu/cuối, phòng, hạn đáp và phần chưa xác nhận. Khi nhận từ chối nhẹ nhàng, họ hỏi lại lý do, không ép người kia giải thích chuyện riêng; ‘lần sau hẹn’ cũng chưa có nghĩa đã hẹn xong lần tới. Ella nhận đề cương mọi người đồng ý chia sẻ; Trương không tự chuyển ghi chép riêng. Tôn trọng thể hiện được qua nhiệt tình lẫn dành không gian cho lựa chọn và giới hạn.",
        "Zhang Ning from an international reading group chats with its new member Ella about events at a bookshop. He casually invites her to drop in when free, saying they often discuss books there. Ella notes Wednesday afternoon and plans to bring a friend. Asking for the address later, she learns that Zhang set no date; she inferred Wednesday from an old event schedule. A sincere invitation is not yet an arrangement with confirmed time, place and numbers.\n\nZhang apologizes for the misunderstanding: he was welcoming a future visit, not confirming Wednesday. He sends a specific invitation for an essay discussion this Wednesday from three to four in room two, requesting attendance and numbers by six on Monday. Asking whether she will attend permits refusal and identifies what still awaits a reply. A friendly when you are free does not automatically require attendance.\n\nElla replies that she is afraid three on Wednesday is inconvenient, as she is free only after four; could she join next time? Zhang almost interprets her words as fear of the event, then recalls that 恐怕 can gently introduce unwelcome news here. He checks whether she means unsuitable timing rather than concern about the event itself. She confirms her interest and says work ends at four. Polite force comes from context, not a word-for-word dictionary reading of fear.\n\nA member suggests moving the meeting to four thirty for Ella. Zhang appreciates this, but four others confirmed three and the room is booked only until four. He cannot immediately promise a change just to sound welcoming. He politely declines this time and offers to consult everyone before choosing the next date. Ella suggests keeping the original arrangement and viewing an outline they are willing to share, without promising everyone's notes on her behalf.\n\nAfterward, someone wants to describe how people of different countries accept invitations. Ella cautions that her misunderstanding does not represent everyone from her country. Her former groups usually made explicit appointments; Zhang was chatting casually. Habits, relationships and particular wording can all affect understanding. An individual also uses different expressions in formal mail and friendly conversation. Rather than label nationality first, they should clarify this arrangement.\n\nThe group retains casual welcomes but specifies dates, start/end times, room, reply deadline and pending matters in actual event invitations. They check the reason for a gentle refusal without demanding private explanations or treating next time as a confirmed appointment. Ella receives an outline its owners agreed to share; Zhang does not forward private notes without permission. Respect can mean enthusiasm as well as space for choice and boundaries.",
      ],
      objectives: [
        [
          "Tách lời hoan nghênh khỏi lịch hẹn cụ thể; xác nhận phần còn chờ mà cho phép từ chối.",
          "Distinguish a welcome from a specific appointment and confirm pending details while permitting refusal.",
          "区分欢迎与具体约定，确认待定内容并允许拒绝。",
        ],
        [
          "Hiểu 恐怕 theo ngữ cảnh, đề xuất bằng 不妨 và tránh suy thói quen của một người thành quốc tịch.",
          "Interpret 恐怕 in context, suggest with 不妨, and avoid turning individual habits into national traits.",
          "按情境理解恐怕，用不妨建议，不把个人习惯变成国籍特点。",
        ],
      ],
      points: [
        point(
          [
            "恐怕: dự đoán và giảm lực lời từ chối",
            "恐怕: anticipation and a softened refusal",
            "恐怕：推测与委婉拒绝",
          ],
          [
            "恐怕 có thể nêu điều người nói cho là có khả năng, hoặc làm nhẹ lời báo điều không thuận; ở đây 恐怕不方便 là từ chối lịch, không nói người ấy sợ hoạt động. Lịch sự không xóa nghĩa không tiện và cũng không biến lời ‘lần sau’ thành cuộc hẹn đã xác nhận.",
            "恐怕 can present an anticipated likelihood or soften unwelcome news. Here 恐怕不方便 declines a time rather than expressing fear of the event. Courtesy does not erase the negative meaning, nor does next time become a confirmed appointment.",
            "恐怕可表示推测，也可委婉引出不利消息。这里恐怕不方便拒绝的是时间，不是害怕活动。礼貌不取消不方便的意思，下次再约也不成为已经确认的约定。",
          ],
          [
            [
              "恐怕周三三点不方便，我四点以后才空。",
              "Kǒngpà zhōusān sān diǎn bù fāngbiàn, wǒ sì diǎn yǐhòu cái kòng.",
              "E là ba giờ thứ Tư không tiện, sau bốn giờ tôi mới rảnh.",
              "I'm afraid three on Wednesday is inconvenient; I am free only after four.",
              "礼貌说明限制",
            ],
            [
              "恐怕这次不方便改，不过下次可以先问大家。",
              "Kǒngpà zhè cì bù fāngbiàn gǎi, búguò xià cì kěyǐ xiān wèn dàjiā.",
              "E là lần này không tiện đổi, nhưng lần sau có thể hỏi mọi người trước.",
              "I'm afraid changing this time is inconvenient, but we can consult everyone next time.",
              "拒绝并给后续",
            ],
          ],
        ),
        point(
          [
            "不妨: đề xuất có lựa chọn và giới hạn",
            "不妨: a suggestion with choice and limits",
            "不妨：留有选择的建议",
          ],
          [
            "不妨 nghĩa là có thể thử/cân nhắc làm, thường nhẹ hơn mệnh lệnh. Đề xuất phải giữ giới hạn thực tế: xem đề cương được đồng ý chia sẻ không có nghĩa được lấy mọi ghi chép. Có thể dùng 与其…不如… để so cách làm, nhưng vẫn nêu rõ điều cần xác nhận thay vì ép đồng ý.",
            "不妨 suggests trying or considering an action, usually with less force than a command. Preserve real limits: viewing an agreed outline does not authorize all notes. 与其…不如… can compare approaches, while still identifying confirmations instead of forcing agreement.",
            "不妨表示可以试做或考虑，通常比命令缓和。建议要保留实际边界，看同意分享的提纲不等于取得所有笔记。与其不如可比较办法，仍须说明待确认内容，不强迫同意。",
          ],
          [
            [
              "不妨先照原安排，再讨论下一次时间。",
              "Bùfáng xiān zhào yuán ānpái, zài tǎolùn xià yí cì shíjiān.",
              "Có thể cứ theo lịch cũ trước rồi bàn giờ lần sau.",
              "We could keep the original arrangement first, then discuss the next time.",
              "建议非命令",
            ],
            [
              "与其先贴标签，不如问清本次安排。",
              "Yǔqí xiān tiē biāoqiān, bùrú wènqīng běn cì ānpái.",
              "Thay vì gắn nhãn trước, nên hỏi rõ lịch lần này.",
              "Rather than label first, clarify this arrangement.",
              "比较方法",
            ],
          ],
        ),
      ],
      vocabulary: vocab(
        "随口|suíkǒu|tiện miệng|casually say|没有事先准备地说;约定|yuēdìng|thỏa thuận hẹn|agree on an arrangement|双方确定的安排;起止|qǐzhǐ|bắt đầu và kết thúc|start and end|开始与结束;回复|huífù|trả lời|reply|对消息作回应;期限|qīxiàn|thời hạn|deadline|规定的时间界限;恐怕|kǒngpà|e là|I'm afraid / probably|推测或委婉引出不利消息;委婉|wěiwǎn|nhẹ nhàng gián tiếp|tactful|表达不直接强硬;不妨|bùfáng|có thể thử|might as well / could try|提出可考虑的办法;提纲|tígāng|đề cương|outline|主要内容与结构;擅自|shànzì|tự ý|without authorization|未经同意自行决定;转发|zhuǎnfā|chuyển tiếp|forward|把收到的信息再发出;贴标签|tiē biāoqiān|gắn nhãn|label someone|用固定类别概括对象;国籍|guójí|quốc tịch|nationality|个人所属国家身份;情境|qíngjìng|ngữ cảnh tình huống|context|话语发生的具体场景;边界|biānjiè|giới hạn|boundary|可做与不可做的范围;热情|rèqíng|nhiệt tình|warmth / enthusiasm|积极友好的态度",
      ),
      questions: [
        choice(
          "艾拉最初怎样得到周三这个日期？",
          [
            "从旧活动表推来，并非张宁本次确认",
            "张宁已书面确认周三",
            "其他四人通知她四点半",
          ],
          "从旧活动表推来，并非张宁本次确认",
          "欢迎是真诚的，但原话没有日期；旧表推测不能替代当次确认。",
        ),
        choice(
          "具体邀请要求什么时候回复？",
          ["周一六点前", "周三四点以后", "活动结束后一周"],
          "周一六点前",
          "邀请写本周三三至四点、二号房，并要求周一六点前确认参加与人数。",
        ),
        choice(
          "艾拉说恐怕不方便在此表达什么？",
          [
            "委婉说明时间不合适，仍想参加",
            "害怕散文和全部成员",
            "已经保证下次一定出席",
          ],
          "委婉说明时间不合适，仍想参加",
          "她工作到四点，确认愿意参加；此处不是活动恐惧，也没确认下一次。",
        ),
        choice(
          "张宁为什么没有立即答应四点半？",
          [
            "四人已确认三点，房间只订到四点",
            "艾拉已经永久退出",
            "所有人的私人笔记都不能分享",
          ],
          "四人已确认三点，房间只订到四点",
          "现实安排限制改期，热情不能代替对房间与其他人的确认。",
        ),
        choice(
          "哪种跨文化解释保留了本文的边界？",
          [
            "考察个人经历、关系和本次话语，不概括全国人",
            "凭艾拉一次误会断定同国人都如此",
            "把所有随意聊天都读成正式邮件",
          ],
          "考察个人经历、关系和本次话语，不概括全国人",
          "艾拉提醒个体与情境差异，同一个人在不同关系和媒介中也会改变表达。",
        ),
        choice(
          "艾拉最后获得什么？",
          [
            "大家同意分享的讨论提纲",
            "未经同意的全部私人笔记",
            "已改到四点半的新会议",
          ],
          "大家同意分享的讨论提纲",
          "保留原安排并分享有同意的提纲，没有擅自转发私人笔记。",
        ),
        typing(
          "用本课的温和建议表达补全：___先照原安排，再讨论下一次时间。",
          "不妨",
          "不妨提出可考虑的办法，比强令大家照做留出更多选择。",
        ),
      ],
      pronunciation: [
        pron(
          "恐怕周三三点不方便，我四点以后才空。",
          "Kǒngpà zhōusān sān diǎn bù fāngbiàn, wǒ sì diǎn yǐhòu cái kòng.",
          [
            "Dừng sau 不方便, nhấn 三点 và 四点 để nêu giới hạn giờ. 空 ở đây là có thời gian rảnh nên đọc kòng, không phải kōng nghĩa trống.",
            "Pause after 不方便 and make 三点/四点 distinct. 空 means having free time here and is read kòng, rather than kōng meaning empty.",
            "不方便后停顿，三点四点对比读清；空在此表示有空闲读kòng，不读表示空的kōng。",
          ],
        ),
        pron(
          "不妨先照原安排，再讨论下一次时间。",
          "Bùfáng xiān zhào yuán ānpái, zài tǎolùn xià yí cì shíjiān.",
          [
            "不 đứng trước 妨 thanh hai giữ bù; 一 trước 次 thanh bốn nối lời đọc yí. Ngắt giữa hành động lần này và bàn lần sau, không nuốt 再 thành lịch đã chốt.",
            "不 retains bù before second-tone 妨; 一 becomes yí before fourth-tone 次. Pause between this arrangement and later discussion so 再 does not imply an already agreed next appointment.",
            "不在二声妨前保持bù，一在四声次前连读yí；本次安排与后续讨论间停顿，不把再读成下次已经定好。",
          ],
        ),
      ],
      tasks: [
        task(
          "writing",
          [
            "Viết một lời mời cụ thể mới rồi đáp lời từ chối: nêu lịch, chỗ, hạn đáp, số người; giữ cam kết chỉ về phần bạn kiểm soát, không suy tính cách theo quốc tịch.",
            "Write a new specific invitation and reply to a refusal: include time, place, reply deadline and numbers; commit only within your control without inferring national character.",
            "自拟具体邀请并回应拒绝，列时间地点回复期限人数，只承诺可控制部分，不按国籍推性格。",
          ],
          "欢迎你参加下周五的短篇阅读讨论，时间是下午两点到三点，地点为书店三号房。请周三晚上六点前回复是否参加以及人数，不方便来也可以告诉我，我们不会把没有回复当成已经同意。若你三点以后才有空，恐怕这次不能立即改期，因为其他成员和房间仍按原时段确认；下次选时间前可以先询问。不妨先看大家同意分享的提纲，我会先确认可分享内容，不代替别人答应提供私人笔记。随口的欢迎与具体预约分开，下一次时间还没决定。这一回时间理解不同可以核对个人习惯与话语，不据一次回复概括同国的人。",
          [
            "Lời mời có thông tin thực hiện và lựa chọn từ chối; hồi đáp giữ lịch, quyền chia sẻ và phần chưa chốt.",
            "Include actionable invitation details and a refusal option; preserve scheduling, sharing permission and pending matters in the reply.",
            "邀请有可执行信息与拒绝空间，回应保留时段分享许可及待定项。",
          ],
          [
            "Dùng 恐怕 và 不妨 hợp ngữ cảnh, tách nhiệt tình với hứa thay người khác.",
            "Use 恐怕/不妨 appropriately and distinguish warmth from promises on others' behalf.",
            "恐怕不妨符合情境，热情不变成代他人承诺。",
          ],
        ),
        task(
          "speaking",
          [
            "Đóng vai điều phối trả lời Ella, làm rõ thời điểm và cách chia sẻ; sau đó giải thích vì sao không gắn nhãn theo một lần hiểu lầm.",
            "Role-play the coordinator replying to Ella about timing and sharing, then explain why one misunderstanding does not justify labeling.",
            "扮演协调者回应艾拉时间与分享，再说明为何不能据一次误会贴标签。",
          ],
          "谢谢你告诉我时间不合适，我理解你工作到四点，也听到你还愿意参加。之前说有空来坐坐，是欢迎以后来，并没有确认周三，抱歉让安排不清楚。这次三点到四点二号房已有四人确认，恐怕不能立即改到四点半；下次定时间前我可以先问大家，但现在没有下一次的确定日期。不妨先看成员同意分享的讨论提纲，我会核对许可，不擅自转发私人笔记。你不必说明更多工作细节。此次理解不同与原活动表、说话方式和个人经历有关，不表示同国的人都这样。今后具体邀请会列时间地点和回复期限，给大家确认或拒绝的空间。",
          [
            "Giữ lịch ba–bốn, phòng hai, bốn người đã nhận, chưa hẹn lần sau và chia sẻ có phép.",
            "Retain three-to-four, room two, four confirmations, no next appointment yet and authorized sharing.",
            "三至四点二号房四人确认，下次未定与许可分享准确。",
          ],
          [
            "Đọc lời xin lỗi và từ chối rõ mà nhẹ; ngắt trước chuyển từ lịch hiện tại sang lời đề nghị.",
            "Deliver apology and refusal clearly but gently, pausing before shifting from this schedule to a suggestion.",
            "道歉拒绝清楚而缓和，本次时段转建议前停顿。",
          ],
        ),
      ],
      review: [
        [
          "Che bài, liệt kê phần lời mời ban đầu chưa xác nhận và ý của 恐怕 tại đây.",
          "Hide the text and name the initial invitation's unconfirmed details and the force of 恐怕 here.",
          "遮课文列原邀请未确认项，说明恐怕在此的作用。",
        ],
        [
          "Soạn cùng ý mời ở dạng chat thân mật và thư cụ thể; hỏi lại một chi tiết, không suy từ quốc tịch.",
          "Express the same invitation as a casual chat and a specific letter; clarify a detail without inferring from nationality.",
          "把同一邀请写成随意聊天与具体信件，核对一项而不按国籍推断。",
        ],
      ],
    },
    {
      title: [
        "Đọc tương phản và lời châm biếm nhẹ",
        "Reading contrast and gentle irony",
        "对照与含蓄的反讽",
      ],
      text: "我把祖父留下的旧表送到车站旁的小店。窗上新贴着十分钟取件，红字比店名还大。我赶着回办公室，指着字问，十分钟够吗？老人接过表，看看背面的刻痕，又看我的脸，说，这只今天快不了。我想他大概没看见自己新贴的广告，却没有问，只把手机上的时间又看了一遍。\n\n店里墙上挂着八只钟，只有一只在走，另外七只停在不同的时刻。老人解释，那些是顾客暂时留下的，不能算店里现在的时间。我还是觉得奇怪：卖时间的人竟让这么多时间停着。他没有争辩，让我写联系方式，说明三天后才能确认修好的情况，也可能还要等，不先保证每一只都能修。\n\n回去路上，车站屏幕反复显示再快一点。我刚走过，后面的人就提醒别挡路。我忽然想起祖父等车时总带一本薄书，车没来便翻两页，从不催我跑。当时我嫌他慢，现在连红灯前的几十秒都急着用手机填满。手机里事情排得整齐，我却想不起今天早上究竟尝过什么味道。\n\n第三天我到店，老人说表能走了，但仍建议我先观察。他递来一张旧纸，纸上是祖父写给他的地址，字迹像表背的刻痕。我问，他们认识吗？他说，多年前修过一次，你祖父还在这里等了一会儿。说完他把纸给我，没有讲更多。那一会儿有多长，祖父当时说过什么，我并不知道。\n\n我想请老人拆下十分钟的广告，话到嘴边又停住。他说，新告示只指能快速处理的项目，下面的小字写着；你刚才和三天前一样，只看红字。我凑近才看见那行字，确实没有写所有旧表。广告仍可能让人误会，但我此前认定他自相矛盾，也省去了自己没读完整的部分。窗外一辆车开走了，我没有立刻追。\n\n出门时旧表在掌心轻响，仿佛祖父还在慢慢翻书。这当然不是他的声音，表也没替我找回那一会儿。我给办公室发了条消息，说明晚到十分钟，再走到路口等绿灯。屏幕仍喊再快一点，我却第一次觉得，知道该等多久，也是一种准时。那八只钟并没有一齐转动，店里的老人继续低头做事。",
      translation: [
        "Tôi đem chiếc đồng hồ cũ ông để lại tới tiệm cạnh nhà ga. Cửa sổ mới dán ‘Mười phút lấy hàng’, chữ đỏ còn lớn hơn tên tiệm. Vội về văn phòng, tôi chỉ chữ hỏi mười phút đủ không. Ông lão cầm đồng hồ, nhìn nét khắc mặt sau rồi nhìn mặt tôi, nói chiếc này hôm nay không nhanh được. Tôi nghĩ chắc ông chưa thấy quảng cáo mình mới dán, nhưng không hỏi, chỉ nhìn giờ điện thoại thêm một lần.\n\nTrong tiệm có tám đồng hồ treo tường, chỉ một chiếc đang chạy, bảy chiếc kia dừng ở các giờ khác nhau. Ông giải thích khách tạm để lại chúng, không thể coi đó là giờ hiện tại của tiệm. Tôi vẫn thấy lạ: người bán thời gian lại để bao nhiêu thời gian đứng yên. Ông không tranh luận, bảo tôi ghi cách liên hệ, nói ba ngày sau mới có thể xác nhận tình trạng sửa, có thể còn phải đợi; không hứa trước chiếc nào cũng sửa được.\n\nTrên đường về, màn hình ga liên tục hiện ‘Nhanh thêm chút nữa’. Tôi vừa đi qua thì người sau nhắc đừng chắn đường. Chợt nhớ ông luôn mang một cuốn sách mỏng khi đợi xe; xe chưa đến thì lật hai trang, không giục tôi chạy. Hồi đó tôi chê ông chậm, giờ ngay mấy chục giây trước đèn đỏ tôi cũng vội lấp bằng điện thoại. Việc trên máy xếp gọn, nhưng tôi không nhớ sáng nay đã thật sự nếm vị gì.\n\nNgày thứ ba tới tiệm, ông lão nói đồng hồ chạy được, nhưng vẫn khuyên quan sát thêm. Ông đưa một tờ giấy cũ có địa chỉ ông tôi từng viết cho ông, nét chữ giống nét khắc sau đồng hồ. Tôi hỏi hai người quen nhau không. Ông nói nhiều năm trước từng sửa một lần, ông tôi còn đợi ở đây một lúc. Nói xong ông trao giấy, không kể thêm. Một lúc ấy dài bao lâu và khi đó ông tôi nói gì, tôi không biết.\n\nTôi định nhờ tháo quảng cáo mười phút, nhưng dừng lời ngay ở miệng. Ông nói biển mới chỉ nói các việc xử lý nhanh, dòng chữ nhỏ bên dưới có ghi; tôi vừa rồi cũng như ba ngày trước, chỉ nhìn chữ đỏ. Ghé sát mới thấy dòng ấy thật sự không nói mọi đồng hồ cũ. Quảng cáo vẫn có thể gây hiểu nhầm, nhưng khi kết luận ông tự mâu thuẫn, tôi cũng bỏ phần mình chưa đọc đủ. Ngoài cửa một xe chạy đi, tôi không lập tức đuổi theo.\n\nRa ngoài, đồng hồ cũ khẽ kêu trong lòng bàn tay, như thể ông vẫn chậm rãi lật sách. Đó dĩ nhiên không phải tiếng ông, đồng hồ cũng chưa tìm lại giúp tôi ‘một lúc’ ấy. Tôi nhắn văn phòng báo đến muộn mười phút, rồi tới ngã tư đợi đèn xanh. Màn hình vẫn thúc ‘Nhanh thêm chút nữa’, nhưng lần đầu tôi thấy biết nên đợi bao lâu cũng là một kiểu đúng giờ. Tám đồng hồ chưa cùng chuyển động; ông lão trong tiệm tiếp tục cúi làm việc.",
        "I take my grandfather's old watch to a small shop beside the station. A new window sign promises collection in ten minutes, its red lettering larger than the shop's name. Hurrying back to the office, I ask if ten minutes will suffice. The old man examines an engraving on the back, looks at me, and says this one cannot be quick today. I assume he has missed his own new advertisement, but do not ask, merely checking my phone's time again.\n\nEight clocks hang inside; only one runs, the others stopped at different times. He explains that customers left them temporarily, so they do not show the shop's current time. I still find it odd: a seller of time leaves so much time stopped. Without arguing, he takes my contact details and says he can confirm the repair's condition after three days, perhaps longer. He does not promise every watch can be repaired.\n\nOn my way back, the station screen repeatedly demands a little faster. Someone behind me says not to block the way. I recall my grandfather's thin book: waiting for a bus, he would read a couple of pages without urging me to run. I once disliked his slowness; now I rush to fill even seconds at a red light with my phone. Its tasks are orderly, yet I cannot recall what I actually tasted this morning.\n\nOn the third day, the man says the watch runs but recommends observation. He hands me old paper bearing an address my grandfather wrote for him, in handwriting resembling the engraving. Asked whether they knew each other, he mentions a repair years ago and my grandfather waiting here a while. He gives me the paper without further explanation. I do not know how long that while lasted or what my grandfather said.\n\nI begin to ask him to remove the ten-minute advertisement, then stop. He explains that small print limits it to quickly handled work: today, as three days earlier, I read only the red lettering. Looking closer, I see it does not cover all old watches. The advertisement may still mislead, but my judgment of his contradiction also omitted my incomplete reading. A bus departs outside. I do not immediately chase it.\n\nLeaving, I hear the watch softly in my palm, as if my grandfather were slowly turning pages. It is not his voice, and the watch has not recovered that while for me. I message the office that I will be ten minutes late and wait at the crossing. The screen still demands speed, but knowing how long to wait now seems another kind of punctuality. The eight clocks have not all started; the man continues working.",
      ],
      objectives: [
        [
          "Dẫn chi tiết để giải thích tương phản tốc độ và chờ đợi, tách giọng kể với thực tế.",
          "Use details to interpret the contrast between speed and waiting, separating narrative voice from facts.",
          "引细节解释快与等待的对照，区分叙述声音与事实。",
        ],
        [
          "Đọc 仿佛 như hình ảnh và nhận sửa phán đoán của người kể; giữ phần ký ức chưa biết.",
          "Read 仿佛 as imagery, identify the narrator's revised judgment and retain unknown memories.",
          "把仿佛读作意象，识别叙述者修正判断并保留未知记忆。",
        ],
      ],
      points: [
        point(
          [
            "反讽 nhẹ qua tương phản",
            "Gentle irony through contrast",
            "对照形成含蓄反讽",
          ],
          [
            "Chữ quảng cáo lớn, đồng hồ đứng yên và người kể liên tục xem điện thoại tạo tương phản giữa hứa nhanh và việc chờ. Tác dụng mỉa nhẹ không chỉ hướng vào ông thợ: dòng chữ nhỏ và việc người kể không đọc đủ còn đổi hướng về chính phán đoán vội của mình. Dẫn cả hai phía để tránh diễn thành truyện chỉ chê tiệm.",
            "Large advertising, stopped clocks and repeated phone checks contrast quick promises with waiting. The irony does not target only the repairer: small print and incomplete reading turn it toward the narrator's own hasty judgment. Cite both directions rather than interpret the story solely as a complaint about the shop.",
            "大广告、停钟与反复看手机形成快的承诺与等待的对照。反讽不只针对店主，小字与未读完整又把方向转向叙述者自己的匆忙判断。引用两侧，不把故事只解释成批评店铺。",
          ],
          [
            [
              "卖时间的人竟让这么多时间停着。",
              "Mài shíjiān de rén jìng ràng zhème duō shíjiān tíng zhe.",
              "Người bán thời gian lại để bao nhiêu thời gian đứng yên.",
              "A seller of time leaves so much time stopped.",
              "叙述者的比喻",
            ],
            [
              "广告可能让人误会，我也没有读完整。",
              "Guǎnggào kěnéng ràng rén wùhuì, wǒ yě méiyǒu dú wánzhěng.",
              "Quảng cáo có thể gây hiểu nhầm, tôi cũng chưa đọc đủ.",
              "The advertisement may mislead, and I also did not read it fully.",
              "修正判断",
            ],
          ],
        ),
        point(
          [
            "仿佛: hình ảnh khác sự việc có thật",
            "仿佛: imagery differs from a factual event",
            "仿佛：意象不等于事实",
          ],
          [
            "仿佛 có thể diễn một cảm giác giống như, không tự xác nhận điều đó đang xảy ra. Tiếng đồng hồ gợi ông lật sách nhưng bài nói rõ không phải tiếng ông; giấy địa chỉ xác nhận một lần liên hệ, không cho biết nội dung hay độ dài lần đợi. Khi diễn giải, dùng ‘gợi’, ‘có thể’ và trích chi tiết, không tự viết thêm cuộc trò chuyện.",
            "仿佛 can express an as-if impression without establishing an event. The ticking evokes page turning but is explicitly not the grandfather's voice. The address records a connection, not the conversation or waiting duration. Interpret with suggests or may and textual details rather than inventing a dialogue.",
            "仿佛可写相似感受，不自动确认事件发生。表声引出翻书意象，课文明确不是祖父声音；地址纸证明一次联系，不说明谈话与等待时长。解释用暗示可能及细节，不补造对话。",
          ],
          [
            [
              "旧表轻响，仿佛祖父还在翻书。",
              "Jiù biǎo qīng xiǎng, fǎngfú zǔfù hái zài fān shū.",
              "Đồng hồ cũ khẽ kêu, như thể ông vẫn lật sách.",
              "The old watch ticks softly, as if Grandfather were turning pages.",
              "意象联系",
            ],
            [
              "那一会儿有多长，我并不知道。",
              "Nà yíhuìr yǒu duō cháng, wǒ bìng bù zhīdào.",
              "Một lúc ấy dài bao lâu, tôi không biết.",
              "I do not know how long that while lasted.",
              "保留未知",
            ],
          ],
        ),
      ],
      vocabulary: vocab(
        "刻痕|kèhén|nét khắc|engraving mark|刻下的痕迹;取件|qǔjiàn|lấy món gửi|collect an item|领取送修物品;暂时|zànshí|tạm thời|temporarily|不是永久的时段;争辩|zhēngbiàn|tranh luận|argue|坚持不同说法而辩论;反复|fǎnfù|lặp nhiều lần|repeatedly|多次重复;催|cuī|giục|urge / hurry|要求加快;填满|tiánmǎn|lấp đầy|fill up|填到没有空处;字迹|zìjì|nét chữ|handwriting|写字留下的形态;凑近|còujìn|ghé sát|move closer|靠近以看清;自相矛盾|zìxiāng máodùn|tự mâu thuẫn|contradict oneself|自己的说法相互冲突;掌心|zhǎngxīn|lòng bàn tay|palm|手掌中央;仿佛|fǎngfú|như thể|as if|好像的感觉;准时|zhǔnshí|đúng giờ|punctual|符合约定时间;反讽|fǎnfěng|châm biếm bằng tương phản|irony|借表面与实际反差表达意味;叙述者|xùshùzhě|người kể|narrator|讲述故事的声音;意象|yìxiàng|hình ảnh gợi cảm|literary image|引出感受与联想的形象",
      ),
      questions: [
        choice(
          "店内八只钟实际是什么情况？",
          [
            "一只在走，七只是顾客暂留的停钟",
            "八只都显示现在时间",
            "老人保证三天后八只都修好",
          ],
          "一只在走，七只是顾客暂留的停钟",
          "老人解释停钟来源并未保证全修好；卖时间是叙述者比喻。",
        ),
        choice(
          "哪组细节最支持快与等待的对照？",
          [
            "十分钟红字、停钟、反复看手机与祖父翻书",
            "八只钟证明店主不会修表",
            "地址证明祖父曾要求马上修好",
          ],
          "十分钟红字、停钟、反复看手机与祖父翻书",
          "广告、焦急动作和等待记忆形成对照；后两项把未知或比喻当证明。",
        ),
        choice(
          "叙述者对广告的判断后来怎样改变？",
          [
            "仍可能误导，但自己也只读红字",
            "承认广告保证所有旧表十分钟修好",
            "认定老人根本没有贴过广告",
          ],
          "仍可能误导，但自己也只读红字",
          "小字限快速处理项目，修正没有取消对广告可能误导的评价。",
        ),
        choice(
          "旧纸提供什么信息？",
          [
            "祖父写过地址，与老人多年前有过修表联系",
            "祖父等了十分钟并讲了同一句话",
            "旧表能找回全部祖父的声音",
          ],
          "祖父写过地址，与老人多年前有过修表联系",
          "老人补充曾修过一次；等待时长与谈话内容仍未知。",
        ),
        choice(
          "仿佛祖父还在翻书应怎样理解？",
          [
            "表声引出的联想，并非祖父实际发声",
            "祖父当时就在店里读书",
            "表具有恢复过去对话的功能",
          ],
          "表声引出的联想，并非祖父实际发声",
          "后句明确不是他的声音，意象联系不等于事实或技术功能。",
        ),
        choice(
          "结尾哪些行为最显示叙述者的变化？",
          [
            "说明晚到再等绿灯，不立刻追车",
            "否认晚到并强令八钟一起走",
            "不告知办公室而证明自己准时",
          ],
          "说明晚到再等绿灯，不立刻追车",
          "他承认时间影响并等待；一种准时是意义上的重新理解，不把晚到改成事实上的按时到达。",
        ),
        typing(
          "用表示相似感受的本课词补全：旧表轻响，___祖父还在翻书。",
          "仿佛",
          "仿佛引出如同的意象，不声称祖父实际在场。",
        ),
      ],
      pronunciation: [
        pron(
          "卖时间的人竟让这么多时间停着。",
          "Mài shíjiān de rén jìng ràng zhème duō shíjiān tíng zhe.",
          [
            "Nhấn nhẹ 竟 và 停 để nghe ngạc nhiên của người kể; 着 ở đây đọc nhẹ zhe, không đọc zháo như đạt kết quả. Dừng câu thay vì biến giọng ngạc nhiên thành kết luận người thợ bất tài.",
            "Give 竟 and 停 mild emphasis for the narrator's surprise; 着 is light zhe here, not resultative zháo. End the sentence without turning surprise into a factual judgment of incompetence.",
            "竟与停稍重读表现叙述者惊讶，着在此轻读zhe，不读结果义zháo；句末停顿，不把惊讶读成店主无能的事实。",
          ],
        ),
        pron(
          "旧表轻响，仿佛祖父还在翻书。",
          "Jiù biǎo qīng xiǎng, fǎngfú zǔfù hái zài fān shū.",
          [
            "Ngắt sau 轻响 rồi đọc phần 仿佛 mềm hơn; 仿 và 佛 là fǎng/fú, khác 佛 fó trong Phật giáo. Giữ ranh giới âm để người nghe nhận hình ảnh liên tưởng.",
            "Pause after 轻响, then soften the 仿佛 image. Its syllables are fǎng/fú, unlike fó for 佛 in Buddhist contexts. Keep syllables distinct so the listener hears the imaginative link.",
            "轻响后停顿，仿佛意象部分稍缓；仿佛读fǎngfú，不把佛读成佛教的fó，音节清楚以呈现联想。",
          ],
        ),
      ],
      tasks: [
        task(
          "writing",
          [
            "Viết diễn giải truyện dựa ít nhất ba chi tiết, nêu hai hướng của tương phản và giới hạn ký ức; tránh coi ‘một kiểu đúng giờ’ là phủ nhận việc muộn.",
            "Interpret the story using at least three details, both directions of contrast and the limits of memory; do not treat another kind of punctuality as denying lateness.",
            "用至少三细节解释故事，写对照两方向与记忆限制，不把一种准时读成否认晚到。",
          ],
          "红色十分钟广告与七只停钟先让叙述者觉得卖时间的人矛盾，反复看手机又显出他对快的追求。祖父等车翻书的记忆提供另一节奏，小字则把判断转回叙述者：店主没有承诺所有旧表，他却只读红字。因此广告仍可能误导，同时他也承认没读完整，反讽有两个方向。表声仿佛翻书是联想，旧地址说明过去有联系，却没有记录祖父等待多久或说什么。结尾他告知办公室晚到，再等绿灯，八钟也未同时转动；变化是能承认限制并等待，不是声称晚到等于实际按时。这个解释由细节支持，不能替作者宣布唯一用意或补造祖父的话。",
          [
            "Có ba chi tiết, hai hướng đánh giá, ranh giới ý tượng/ký ức và hành động cuối chính xác.",
            "Include three details, both judgments, imagery/memory limits and accurate final actions.",
            "三细节两方向评价、意象记忆边界与结尾行为准确。",
          ],
          [
            "Diễn giải có căn cứ bằng có thể/gợi, không tự thêm chủ ý tác giả hoặc chuyện quá khứ.",
            "Interpret with supported may/suggests language without inventing authorial intent or past events.",
            "用可能暗示作有据解释，不补造作者意图或过去事件。",
          ],
        ),
        task(
          "speaking",
          [
            "Thảo luận với người đọc cho rằng truyện chỉ chê tiệm: công nhận chi tiết họ thấy rồi thêm phản chứng từ chữ nhỏ và hành vi người kể; nêu phần vẫn chưa biết.",
            "Discuss a reader's claim that the story only criticizes the shop: acknowledge their detail, add counterevidence from small print and the narrator's actions, and retain unknowns.",
            "回应故事只批评店铺的读者，承认其细节，再补小字与叙述者行为的相反线索，保留未知。",
          ],
          "你指出红字十分钟与旧表要等三天的反差，我理解它可能批评广告让人急于相信。但后面的小字说明只指快处理的项目，叙述者承认自己两次只看红字，这使反讽也转向他的匆忙，而非只责备店主。八只钟中一只走、七只停，祖父等车翻书与他反复看手机形成不同节奏。最后他告知办公室晚到，再等绿灯，显示他接受等待，不是证明已经按时。表声仿佛祖父翻书只是意象；旧纸与老人话说明一次联系，等待多长和具体对话都未知。我觉得两个方向共同支持这个读法，也愿意听你指出不同细节，不把自己的解释当成唯一作者用意。",
          [
            "Hồi đáp cách đọc đối phương, thêm chi tiết phản chứng và giữ điều chưa biết.",
            "Address the other reading with counterevidence and retain unknowns.",
            "回应他人读法，补相反细节并保留未知。",
          ],
          [
            "Dừng khi đổi từ công nhận sang bổ sung; phân biệt trích chi tiết với nhận định của mình.",
            "Pause when moving from acknowledgment to additions; distinguish textual details from your interpretation.",
            "承认转补充时停顿，区分课文细节与个人解释。",
          ],
        ),
      ],
      review: [
        [
          "Che bài, kể ba chi tiết tạo tương phản và một chi tiết khiến người kể sửa mình.",
          "Hide the text and recall three contrasts and one detail prompting self-correction.",
          "遮课文回忆三对照细节与一项促使叙述者自我修正的细节。",
        ],
        [
          "Viết đoạn hư cấu dùng 仿佛, sau đó nói rõ phần cảm giác và phần có thể quan sát thật.",
          "Write a fictional paragraph with 仿佛, then distinguish impression from observable events.",
          "自写含仿佛的虚构段落，再区分感觉与可观察事实。",
        ],
      ],
    },
    {
      title: [
        "Bài tổng hợp: thử nghiệm giờ mở và điều kiện",
        "Capstone: a trial schedule and its conditions",
        "综合任务：试行时段与条件",
      ],
      text: "社区阅览室讨论是否延长周五开放时间。现行晚上七点关门。一份网络问卷收到六十份回复，四十二份愿意延到九点；问卷链接只发在两个夜班员工群，附近居民和原来七点前离开的人没有被专门邀请。提案草稿却写，大多数社区居民需要九点关门，应从下周起每天延长。\n\n管理员记录写，上个月四个周五中，两次七点后仍有人询问能否进去，人数分别为五人与八人，另外两次没有记录，不能解释为无人。房间有隔音门，但上次活动有人把门撑开，邻居提出一次噪声意见；意见没有说明每周都吵，也没有证明只要关门就绝不会吵。需求与影响仍待观察。\n\n预算单允许本月增加两个周五，每次七点至八点，条件是两名值班者与清洁安排提前确认。下周只有一名志愿者回复可以，第二人仍待确认。有人说，既然大家想读书，就先开再补人吧。管理员回答，支持阅读不等于人员条件已经满足，即使先试两次，也不能把安全与关门检查留到最后才问。\n\n讨论中，一位邻居说，你们又答应每天开到九点，难道居民意见不重要吗？协调者先问，这个又是指草稿还是此前活动？对方说看到群里转来的草稿，以为已发布。协调者澄清，草稿尚未批准，每天九点也超出问卷与预算范围；同时感谢她提醒传播可能造成误会，撤下未确认版本，保留她对噪声的顾虑。\n\n小组拟出新方案，不直接宣布延长，先确认第二名值班者、清洁与关门检查，再在预算内试两个周五至八点；记录到访、询问、门状态与噪声反馈，并向未填原问卷的人开放意见。没有投诉不自动算没有影响，缺记录标未知。任何人可提不便，但不妨用具体日期时段代替猜测谁反对学习。\n\n对外回复写，目前仍七点关门，试行条件未齐，确认后另发具体日期，不能保证下周开始。每次试行后核对记录，遇人员不足则暂停并通知；月底整理赞成与不便意见，再讨论是否调整，不预设必须延到九点。协调者说，恐怕现在不能答应草稿里的全部安排，但可以把需求、限制与下一步讲清，让选择有可查的依据。",
      translation: [
        "Phòng đọc cộng đồng bàn kéo dài giờ mở thứ Sáu. Hiện phòng đóng lúc bảy giờ tối. Bảng hỏi online nhận sáu mươi phản hồi, bốn mươi hai người muốn tới chín giờ; liên kết chỉ gửi trong hai nhóm nhân viên ca đêm, chưa mời riêng cư dân gần đó hoặc người vốn về trước bảy giờ. Bản nháp đề xuất lại viết đa số cư dân cộng đồng cần đóng chín giờ, nên từ tuần sau kéo dài mỗi ngày.\n\nHồ sơ khác của quản lý ghi bốn thứ Sáu tháng trước có hai lần sau bảy giờ vẫn có người hỏi vào được không, lần lượt năm và tám người; hai lần kia không có ghi nhận, chưa thể hiểu là không ai. Phòng có cửa cách âm, nhưng hoạt động trước có người chèn cửa mở và một hàng xóm góp ý một lần về tiếng ồn. Ý kiến không nói tuần nào cũng ồn, cũng chưa chứng minh chỉ đóng cửa thì tuyệt đối không ồn. Nhu cầu cụ thể và tác động có thể đều còn cần quan sát.\n\nBảng ngân sách cho phép thêm hai thứ Sáu trong tháng này, mỗi lần bảy tới tám giờ, với điều kiện xác nhận trước hai người trực và việc dọn dẹp. Tuần sau mới một tình nguyện viên đáp có thể, người thứ hai còn chờ. Có người nói đã muốn đọc thì mở trước rồi bổ sung người. Quản lý đáp ủng hộ đọc chưa có nghĩa đủ điều kiện nhân lực; dù thử hai lần vẫn không thể để an toàn và kiểm tra lúc đóng tới cuối mới hỏi.\n\nTrong thảo luận, một hàng xóm nói: ‘Các bạn lại hứa ngày nào cũng tới chín giờ; chẳng lẽ ý kiến cư dân không quan trọng?’ Điều phối hỏi chữ ‘lại’ chỉ bản nháp hay hoạt động trước. Bà nói thấy bản nháp chuyển trong nhóm nên tưởng đã công bố. Anh làm rõ nháp chưa duyệt; mỗi ngày chín giờ cũng vượt phạm vi bảng hỏi và ngân sách. Anh cảm ơn nhắc nhở về hiểu lầm do truyền tin, gỡ bản chưa xác nhận và giữ mối lo tiếng ồn của bà.\n\nNhóm lập phương án mới, chưa công bố kéo dài ngay: xác nhận người trực thứ hai, dọn dẹp, kiểm tra cửa rồi thử trong ngân sách hai thứ Sáu tới tám giờ. Họ ghi lượt đến, câu hỏi, tình trạng cửa, phản hồi tiếng ồn và mở góp ý cho người chưa điền bảng hỏi cũ. Không có phàn nàn chưa tự là không ảnh hưởng; thiếu ghi nhận đánh dấu chưa biết. Ai cũng có thể nói điều bất tiện, nhưng nên dùng ngày giờ cụ thể thay vì đoán ai phản đối học tập.\n\nHồi đáp công khai cuối viết hiện vẫn đóng bảy giờ, điều kiện thử chưa đủ; xác nhận rồi thông báo ngày cụ thể, chưa bảo đảm từ tuần sau. Sau mỗi lần thử đối chiếu ghi nhận; thiếu người thì tạm dừng và báo. Cuối tháng tổng hợp ý tán thành và bất tiện rồi bàn điều chỉnh, không định trước nhất thiết tới chín giờ. Điều phối nói e rằng hiện chưa thể nhận toàn bộ lịch trong nháp, nhưng có thể trình bày rõ nhu cầu, giới hạn và bước tiếp để lựa chọn dựa trên sự kiện kiểm tra được.",
        "A community reading room considers extending Friday hours. It currently closes at seven in the evening. An online survey receives sixty replies, forty-two favoring nine. Its link went only to two night-shift employee groups; nearby residents and people who leave before seven were not specifically invited. The proposal draft nevertheless claims most community residents need nine and recommends daily extensions starting next week.\n\nThe manager's separate log covers four Fridays last month. On two, people asked about entering after seven, numbering five and eight; the other two have no records, which does not mean nobody came. The room has a soundproof door, but someone propped it open at a previous event and a neighbor made one noise comment. That neither establishes weekly noise nor proves closing the door will eliminate it. Specific demand and possible effects need observation.\n\nA budget permits two extra Fridays this month, seven to eight each, conditional on confirming two staff members and cleaning beforehand. For next week only one volunteer has replied positively; the second remains unconfirmed. Someone argues that enthusiasm for reading justifies opening first and finding staff later. The manager distinguishes supporting reading from fulfilling staffing conditions. Even two trials cannot defer safety and closing checks until the end.\n\nA neighbor asks why they have again promised daily opening to nine and whether residents' views matter. The coordinator checks whether again refers to the draft or an earlier event. She saw a forwarded draft and thought it published. He clarifies that it is unapproved and exceeds both survey scope and budget. Thanking her for identifying a communication risk, he removes the unconfirmed version while retaining her noise concern.\n\nInstead of announcing extension, the group proposes confirming the second staff member, cleaning and closing checks, then trialing two Fridays until eight within budget. They will log visits, inquiries, door state and noise feedback, inviting people not represented in the original survey. No complaint does not automatically mean no effect, and missing records remain unknown. People may raise inconvenience; specific dates and times are preferable to guessing who opposes learning.\n\nThe final public reply retains seven as the current closing time. Trial conditions are incomplete; dates will be announced after confirmation, without guaranteeing next week. They will review each trial, pause and notify if understaffed, then collect favorable and inconvenient experiences at month's end before discussing changes. Nine is not a predetermined result. The coordinator gently declines the draft's full promises while offering clear needs, limits and next steps grounded in checkable facts.",
      ],
      objectives: [
        [
          "Tổng hợp bảng hỏi, nhật ký, ngân sách và hội thoại mà giữ số, phạm vi, điều kiện và phần chưa biết.",
          "Synthesize survey, log, budget and dialogue while retaining counts, scope, conditions and unknowns.",
          "综合问卷记录预算与对话，保留数量范围条件及未知。",
        ],
        [
          "Sửa đề xuất quá mức, đáp lời trách lịch sự và soạn phương án thử có kiểm tra/dừng/thông báo.",
          "Repair an overextended proposal, respond tactfully to a complaint and design a checked trial with pause/notification steps.",
          "修正过大提案，礼貌回应指责，写有核对暂停通知的试行方案。",
        ],
      ],
      points: [
        point(
          [
            "Chuyển bằng chứng thành kế hoạch có điều kiện",
            "Turning evidence into a conditional plan",
            "从证据到有条件计划",
          ],
          [
            "Số bốn mươi hai trong sáu mươi phản hồi là thông tin về người trả lời, không tự đại diện cả cộng đồng. Khi lập kế hoạch, tách giờ hiện hành, nguồn lực được phép, điều kiện chưa đủ và bước thử; dùng ‘确认后再…’ hoặc ‘若…则…’ để giữ phụ thuộc, không thay bằng lời hứa hoạt động ngay.",
            "Forty-two of sixty replies describes respondents, not automatically the whole community. Separate current hours, authorized resources, unmet conditions and a trial step. 确认后再… or 若…则… preserves dependency rather than replacing it with an immediate operating promise.",
            "六十份回复中四十二份描述回复者，不自动代表全社区。计划须分现行时段、许可资源、未齐条件与试行步骤；用确认后再或若则保留依赖，不换成立即运行的承诺。",
          ],
          [
            [
              "确认两名值班者后，再公布试行日期。",
              "Quèrèn liǎng míng zhíbānzhě hòu, zài gōngbù shìxíng rìqī.",
              "Xác nhận hai người trực rồi mới công bố ngày thử.",
              "Confirm two staff members before announcing trial dates.",
              "先确认后公布",
            ],
            [
              "若人员不足，则暂停并通知。",
              "Ruò rényuán bù zú, zé zàntíng bìng tōngzhī.",
              "Nếu thiếu người thì tạm dừng và thông báo.",
              "If staffing is insufficient, pause and notify.",
              "恢复路径",
            ],
          ],
        ),
        point(
          [
            "Đáp lời trách mà giữ mối lo hợp lệ",
            "Repairing a complaint while retaining a valid concern",
            "修正指责并保留有效顾虑",
          ],
          [
            "Có thể hỏi tiền đề của 又, sửa nhầm bản nháp với công bố mà vẫn cảm ơn cảnh báo về tiếng ồn. 恐怕 làm nhẹ từ chối lời hứa chưa thể đáp ứng; 不妨 đề xuất bước cụ thể. Đừng coi việc lời trách có một phần sai là lý do xóa hết mối lo hoặc không mời người đó góp ý.",
            "Check the premise of 又 and correct draft/publication confusion while retaining the noise warning. 恐怕 softens refusal of an unsupported promise; 不妨 offers a concrete step. An inaccurate part of a complaint does not justify deleting every concern or excluding its speaker from feedback.",
            "可问又的前提，更正草稿与发布混淆，同时保留噪声提醒。恐怕缓和对未能满足承诺的拒绝，不妨提出具体步骤。指责部分不准不是删除全部顾虑或排除提意见者的理由。",
          ],
          [
            [
              "恐怕现在不能答应，但会先核对条件。",
              "Kǒngpà xiànzài bù néng dāying, dàn huì xiān héduì tiáojiàn.",
              "E là hiện chưa thể nhận lời, nhưng sẽ kiểm tra điều kiện trước.",
              "I'm afraid we cannot promise now, but will check conditions first.",
              "拒绝与行动",
            ],
            [
              "不妨先记录具体时段，再讨论影响。",
              "Bùfáng xiān jìlù jùtǐ shíduàn, zài tǎolùn yǐngxiǎng.",
              "Có thể ghi giờ cụ thể trước rồi bàn tác động.",
              "We could log specific times before discussing effects.",
              "建议可核查",
            ],
          ],
        ),
      ],
      vocabulary: vocab(
        "阅览室|yuèlǎnshì|phòng đọc|reading room|供人阅读的房间;延长|yáncháng|kéo dài|extend|增加时间长度;现行|xiànxíng|hiện hành|currently in effect|目前执行的;问卷|wènjuàn|bảng hỏi|questionnaire|收集回答的题表;夜班|yèbān|ca đêm|night shift|夜间工作班次;专门|zhuānmén|riêng cho mục đích|specifically|针对某个目的;隔音|géyīn|cách âm|sound insulation|减少声音传出;撑开|chēngkāi|chèn giữ mở|prop open|用物支住使不关闭;预算|yùsuàn|ngân sách|budget|可用费用与资源计划;值班|zhíbān|trực|be on duty|按安排在岗;清洁|qīngjié|dọn sạch|cleaning|保持干净的工作;试行|shìxíng|thử áp dụng|trial operation|正式决定前先尝试;批准|pīzhǔn|phê duyệt|approve|同意执行;暂停|zàntíng|tạm dừng|pause|暂时停止;投诉|tóusù|phàn nàn chính thức|complaint|提出不满问题;预设|yùshè|đặt trước kết luận|presuppose|提前作为确定前提",
      ),
      questions: [
        choice(
          "问卷能直接说明哪个范围？",
          [
            "六十位回复者中四十二位愿延到九点",
            "全社区多数人要求每天九点",
            "附近所有居民都支持下周开始",
          ],
          "六十位回复者中四十二位愿延到九点",
          "链接仅在两个夜班群，不代表所有居民；回复也没有证明每日或下周可实行。",
        ),
        choice(
          "两个周五没有记录应如何处理？",
          [
            "标未知，不自动认定无人或无影响",
            "填为零人并说明绝不吵",
            "用八人复制填满缺口",
          ],
          "标未知，不自动认定无人或无影响",
          "记录缺失与零观察不同，不可填猜测数据。",
        ),
        choice(
          "预算允许的试行与目前缺口是什么？",
          [
            "两个周五七至八点，第二名值班者仍待确认",
            "每天七至九点，所有人员已齐",
            "每周至四点半，只需一个人",
          ],
          "两个周五七至八点，第二名值班者仍待确认",
          "预算需两名值班者及清洁提前确认；现只有一名回复可参加。",
        ),
        choice(
          "回应邻居的哪种做法符合文中过程？",
          [
            "核对又所指、澄清草稿并保留噪声顾虑",
            "因草稿未批准就删除邻居全部意见",
            "为避免误会立刻承诺每天九点",
          ],
          "核对又所指、澄清草稿并保留噪声顾虑",
          "澄清错误信息与保留有效需求同时发生，未以礼貌扩大承诺。",
        ),
        choice(
          "新方案怎样补充原问卷的不足？",
          [
            "向未填原问卷的人开放意见并记录试行",
            "只保留四十二份赞成回复",
            "把一次噪声意见写成每周都吵",
          ],
          "向未填原问卷的人开放意见并记录试行",
          "方案扩大反馈机会并记录具体情况，仍不自动宣称覆盖全部居民。",
        ),
        choice(
          "对外回复此时应怎样写？",
          [
            "仍七点关门，条件齐后另报日期，缺人暂停通知",
            "保证下周每天九点并事后再找人",
            "月底必须九点，没有投诉就算无人受影响",
          ],
          "仍七点关门，条件齐后另报日期，缺人暂停通知",
          "现行安排与待定试行分开；月底讨论开放结论，未知与暂停路径都保留。",
        ),
        typing(
          "用条件关系补全本课句：若人员不足，___暂停并通知。",
          "则",
          "若…则…把后续行动明确依赖于人员不足这一条件。",
        ),
      ],
      pronunciation: [
        pron(
          "确认两名值班者后，再公布试行日期。",
          "Quèrèn liǎng míng zhíbānzhě hòu, zài gōngbù shìxíng rìqī.",
          [
            "Dừng sau 后 để làm rõ điều kiện trước; nhấn 两名 và 再. Đọc 试行 là shìxíng, 行 ở đây không đọc háng như ngành nghề.",
            "Pause after 后 to make the prerequisite clear, emphasizing 两名 and 再. 试行 is shìxíng; 行 here is not háng as in a trade.",
            "后字后停顿显示先决条件，两名与再读清；试行读shìxíng，行在此不读行业的háng。",
          ],
        ),
        pron(
          "恐怕现在不能答应，但会先核对条件。",
          "Kǒngpà xiànzài bù néng dāying, dàn huì xiān héduì tiáojiàn.",
          [
            "Ngắt sau 答应, nhấn 不能 và 先 để lời nhẹ không làm mất giới hạn. 答应 trong nhận lời đọc dāying với ying nhẹ, khác yìng khi đáp lại trong ứng đáp.",
            "Pause after 答应, retaining emphasis on 不能 and 先 so softening does not erase the limit. 答应 for agreeing is dāying with light ying, rather than yìng in response-related compounds.",
            "答应后停顿，不能与先保留重音，委婉不抹去限制；答应表示同意读dāying，应轻读，区别回应词中的yìng。",
          ],
        ),
      ],
      tasks: [
        task(
          "writing",
          [
            "Viết hồi đáp cộng đồng từ toàn bộ nguồn mô phỏng: sửa nháp, giữ số và điều kiện, lập bước thử/ghi nhận/dừng/thông báo. Cho người chưa có ý kiến cơ hội góp ý, không chốt kết quả trước.",
            "Write a community reply from all simulated sources: repair the draft, retain counts/conditions, and plan trial/logging/pause/notification steps; invite missing voices without predetermining the result.",
            "据全部模拟来源写社区回应，改草稿保留数字条件，列试行记录暂停通知，邀请未反馈者而不预定结果。",
          ],
          "目前阅览室仍七点关门，草稿未经批准，每天九点与下周启动都不能保证。六十份问卷中四十二份支持九点，但只来自两个夜班群，不代表全部居民；上月两次分别五人八人询问，另两次缺记录应标未知。预算仅允许本月两个周五七至八点，需两名值班者及清洁、关门检查先确认，现第二人仍待回复。条件齐后另发日期，记录到访询问门状态和噪声，人员不足则暂停通知。一次投诉不证明每周吵，关门也不保证绝无影响。我们撤下未确认草稿，保留邻居顾虑，邀请未填问卷者反馈，月底同时整理便利与不便，再讨论调整，不预设九点是必然结果。",
          [
            "Số, phạm vi, giờ hiện hành/thử, nhân lực chưa đủ và giới hạn tiếng ồn đúng nguồn.",
            "Keep counts, scope, current/trial hours, unmet staffing and noise limits faithful to sources.",
            "数量范围现行试行时间、未齐人员与噪声限制忠实。",
          ],
          [
            "Có chuỗi xác nhận→thông báo→thử/ghi→dừng nếu thiếu→tổng hợp; lời lịch sự không hứa quá.",
            "Include confirmation→announcement→trial/log→pause if short→synthesis; courtesy does not overpromise.",
            "确认公布试行记录缺人暂停综合链条完整，礼貌不超承诺。",
          ],
        ),
        task(
          "speaking",
          [
            "Đóng vai điều phối đáp hàng xóm: hỏi tiền đề, sửa bản nháp mà giữ mối lo; giải thích giới hạn bằng chứng và phương án có điều kiện, dùng giọng hỗ trợ.",
            "Role-play the coordinator responding to the neighbor: check the premise, correct the draft while retaining the concern, and explain evidence limits and a conditional plan supportively.",
            "扮演协调者回应邻居，核对前提改草稿保留顾虑，支持性说明证据限制与条件方案。",
          ],
          "你说又答应每天九点，是指群里那份草稿吗？谢谢你提醒，它尚未批准，我们会撤下未确认版本，现在仍七点关门，噪声顾虑也会保留。问卷六十份中四十二份愿九点，只在两个夜班群收集，不能说全居民都需要；两次五人八人询问也不代表每周需求，缺记录仍未知。恐怕现在不能答应全部安排。预算只可试两个周五七至八点，两名值班者与清洁关门检查齐后再公布，第二人还未确认。试行记到访门状态与反馈，缺人则暂停通知。不妨用具体时段说明不便，我们也邀请未填问卷的人，月底再讨论，不先保证一定延长或完全无噪声。",
          [
            "Làm rõ lời hứa chưa thật, cảm ơn/giữ mối lo, nêu nguồn và điều kiện cùng bước dừng.",
            "Clarify the unconfirmed promise, acknowledge the concern, and give sources, conditions and a pause step.",
            "澄清未确认承诺，感谢保留顾虑，说明来源条件及暂停步骤。",
          ],
          [
            "Nhấn số/giờ/未 và phân biệt hiện tại với thử; 恐怕 không che phủ định.",
            "Make counts/times/未 clear and separate current hours from trials; 恐怕 must not hide the refusal.",
            "数量时间未字读清，现行试行分开，恐怕不掩盖否定。",
          ],
        ),
      ],
      review: [
        [
          "Che bài, tạo bảng nguồn→điều đã biết→điều chưa chứng minh→hành động tiếp cho bốn nguồn.",
          "Hide the text and map source→knowns→unproven claims→next action for the four sources.",
          "遮课文为四来源列已知未证明与下一行动。",
        ],
        [
          "Dùng một tình huống hư cấu khác để lập kế hoạch có điều kiện, hỏi lại tiền đề và cho đường phản hồi; tự rà điều bạn đang hứa thay người khác.",
          "Use another fictional situation to propose a conditional plan, check a premise and provide feedback; review any promises made on others' behalf.",
          "换虚构情境写条件计划核对前提并留反馈，检查是否代他人承诺。",
        ],
      ],
    },
  ] satisfies Draft[]
).map(make);
