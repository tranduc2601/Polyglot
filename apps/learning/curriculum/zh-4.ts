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
  examples: examples.map(([text, pinyin, vi, en, zh]) => ({
    text,
    pinyin,
    translation: { vi, en, zh },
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
  minLength: 100,
  maxLength: 400,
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
  const id = "zh-4-" + String(index + 1).padStart(2, "0");
  return {
    id,
    courseId: "zh-4",
    title: l(draft.title),
    skill: "reading",
    level: 4,
    minutes: 35,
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
      band: "Chinese 4",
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
  id: "zh-4",
  language: "zh",
  title: l([
    "Tiếng Trung 4: kể rõ và giải thích lựa chọn",
    "Chinese 4: clear narration and explained choices",
    "中文四级：清楚叙述与说明选择",
  ]),
  description: l([
    "Dùng câu nối, mốc thời gian và so sánh để giải thích tình huống đời sống có nhiều điều kiện.",
    "Use clause links, timelines and comparisons to explain everyday situations with multiple constraints.",
    "用连接、时间线和比较说明具有多种条件的生活情境。",
  ]),
  level: "Chinese 4",
  lessonCount: 10,
  script: "Simplified",
};

export const lessons: ContentLesson[] = (
  [
    {
      title: [
        "Nguyên nhân được biết và điều chưa giải thích",
        "Known causes and unexplained details",
        "已知原因与未明情况",
      ],
      text: "社区图书馆贴出通知，由于二楼的窗户需要维修，下周一到周三暂时关闭二楼，借还书服务移到一楼。林月看到消息后告诉安：图书馆要关三天，我们去别的地方吧。安重新读了一遍，发现通知只说关闭二楼，并没有说全馆停止服务。他们决定给工作人员打电话确认。工作人员解释，一楼仍按原时间开放，但是可用座位减少了，所以建议需要长时间阅读的人提前安排。林问：是不是维修以后座位会增加？工作人员说，维修是为了防止漏雨，是否增加座位还没有决定，不能从这份通知得出那个结论。安把确认的信息写给读书小组：二楼暂时关闭，一楼可以借还书，座位较少；如果需要安静讨论，我们另找地点。小组里有人担心所有活动都被取消了，林补充说，本周的活动不受影响，下周的具体安排要等负责人通知。她保留了原通知的日期和电话号码，提醒大家不要只转发标题。两人后来发现，问清范围比急着猜原因更有帮助。",
      translation: [
        "Thư viện cộng đồng dán thông báo: do cửa sổ tầng hai cần sửa, từ thứ hai đến thứ tư tuần sau tầng hai tạm đóng, dịch vụ mượn trả chuyển xuống tầng một. Lâm đọc rồi nói với An rằng thư viện sẽ đóng ba ngày và nên đi nơi khác. An đọc lại, thấy chỉ tầng hai đóng, không phải toàn thư viện dừng phục vụ. Họ gọi xác nhận. Nhân viên giải thích tầng một vẫn mở giờ cũ nhưng ít ghế hơn, nên người đọc lâu cần sắp xếp trước. Lâm hỏi sửa xong có tăng ghế không; nhân viên nói mục đích là tránh dột, việc tăng ghế chưa quyết định nên không thể suy từ thông báo. An gửi nhóm thông tin đã xác nhận: tầng hai tạm đóng, tầng một vẫn mượn trả được, ghế ít; cần thảo luận yên tĩnh thì tìm nơi khác. Có người lo mọi hoạt động hủy, Lâm bổ sung tuần này không ảnh hưởng, lịch tuần sau phải chờ phụ trách. Cô giữ ngày thông báo, số điện thoại và nhắc không chỉ chuyển tiếp tiêu đề. Sau đó cả hai nhận ra hỏi rõ phạm vi có ích hơn vội đoán nguyên nhân.",
        "The community library posts a notice: because the second-floor windows need repairs, that floor will close from Monday to Wednesday next week, with borrowing and returns moved downstairs. After reading it, Lin tells An that the library will close for three days and suggests going elsewhere. An rereads the notice: it closes only the second floor, not the whole library. They call for confirmation. The staff member explains that downstairs will keep its normal opening hours but have fewer usable seats, so people planning lengthy reading should arrange alternatives in advance. Lin asks whether repairs will add seats. The staff member says the purpose is preventing leaks; extra seating is undecided and cannot be inferred from this notice. An sends the group the confirmed scope: temporary upstairs closure, downstairs borrowing and returns, and fewer seats; quiet discussion may need another venue. When someone fears every activity is cancelled, Lin explains that this week's activities are unaffected and next week's arrangements await the organizer's notice. She keeps the notice date and contact number, reminding others not to forward only its headline. They find that clarifying scope helps more than guessing causes.",
      ],
      objectives: [
        [
          "Tách nguyên nhân được nêu, phạm vi ảnh hưởng và suy đoán chưa có căn cứ.",
          "Separate stated causes, affected scope and unsupported inference.",
          "区分所述原因、影响范围与无依据推断。",
        ],
        [
          "Viết lại thông báo không làm mất giới hạn hoặc thời gian.",
          "Relay a notice without losing limits or dates.",
          "转述通知时保留范围与时间限制。",
        ],
      ],
      points: [
        point(
          [
            "由于… nên kết quả có phạm vi",
            "由于 and a scoped consequence",
            "由于与有范围的结果",
          ],
          [
            "由于 thường xuất hiện trong giải thích/thông báo mang sắc thái văn bản: 由于窗户维修，二楼关闭. Vế sau có thể dùng 所以 hoặc không khi quan hệ rõ. Nguyên nhân không cho phép tự mở rộng kết quả thành toàn bộ thư viện đóng. Nêu đầy đủ chủ thể, ngày và dịch vụ còn hoạt động.",
            "由于 often occurs in written explanations or notices: window repairs cause an upstairs closure. 所以 may appear in the consequence or be omitted when the link is clear. A stated cause does not authorize expanding the result to a total closure. Preserve the subject, dates and surviving services.",
            "由于常用于书面说明或通知，结果分句可带所以，也可在关系明确时省略。说明窗户维修导致二楼关闭，不允许扩大为全馆关闭。转述应保留对象、日期及继续提供的服务。",
          ],
          [
            [
              "由于窗户维修，二楼暂时关闭。",
              "Yóuyú chuānghu wéixiū, èr lóu zànshí guānbì.",
              "Do sửa cửa sổ, tầng hai tạm đóng.",
              "Upstairs temporarily closes because of window repairs.",
              "原因对应二楼而非全馆。",
            ],
            [
              "座位减少了，所以要提前安排。",
              "Zuòwèi jiǎnshǎo le, suǒyǐ yào tíqián ānpái.",
              "Ghế giảm nên cần sắp xếp trước.",
              "Fewer seats mean planning ahead is needed.",
              "只说明座位变化的后续安排。",
            ],
          ],
        ),
        point(
          [
            "Phủ định điều thông báo không nói",
            "State what the notice does not establish",
            "说明通知未能证明的内容",
          ],
          [
            "并没有说 nhấn rằng nguồn chưa đưa ra thông tin đó, không khẳng định điều ngược lại chắc chắn đúng. 不能得出…结论 giới hạn suy luận theo chứng cứ. 暂时 chỉ thời gian tạm, 仍 chỉ sự tiếp tục; bỏ chúng dễ đổi nghĩa từ thay đổi hạn chế thành đình chỉ toàn bộ.",
            "并没有说 stresses that the source did not make a claim, without proving its opposite. 不能得出…结论 limits inference to the evidence. 暂时 marks temporary duration and 仍 continuing service; deleting them can turn a limited change into an apparent total suspension.",
            "并没有说强调来源未陈述某事，不证明相反结论必定正确。不能得出结论限制推断。暂时说明非永久，仍说明继续；省掉这些词可能把有限变化误传为全面停止。",
          ],
          [
            [
              "通知并没有说全馆关闭。",
              "Tōngzhī bìng méiyǒu shuō quán guǎn guānbì.",
              "Thông báo không hề nói toàn thư viện đóng.",
              "The notice did not say the entire library closes.",
              "否定被错误添加的内容。",
            ],
            [
              "不能得出座位会增加的结论。",
              "Bù néng dé chū zuòwèi huì zēngjiā de jiélùn.",
              "Không thể kết luận ghế sẽ tăng.",
              "Extra seating cannot be concluded from this.",
              "证据范围不足，不是断言永不增加。",
            ],
          ],
        ),
      ],
      vocabulary: vocab(
        "由于|yóuyú|do bởi|owing to|引出原因;维修|wéixiū|sửa chữa|repair|检查修理设备;暂时|zànshí|tạm thời|temporarily|有限时间内;关闭|guānbì|đóng|close|停止开放;借还|jiè huán|mượn trả|borrowing and returns|借出与归还;仍|réng|vẫn|still|情况继续;减少|jiǎnshǎo|giảm|decrease|数量变少;漏雨|lòu yǔ|dột mưa|leak rainwater|雨水进入内部;得出|dé chū|rút ra|derive|经过思考获得;结论|jiélùn|kết luận|conclusion|分析后的判断;范围|fànwéi|phạm vi|scope|涉及界限;负责人|fùzérén|người phụ trách|person in charge|承担管理职责者;转发|zhuǎnfā|chuyển tiếp|forward|再次发送他人信息;标题|biāotí|tiêu đề|headline|文章的题目",
      ),
      questions: [
        choice(
          "下周一到周三什么暂时关闭？",
          ["二楼", "全馆", "一楼借还服务"],
          "二楼",
          "通知限定二楼，不能仅看标题扩大范围。",
        ),
        choice(
          "为什么建议长时间阅读的人提前安排？",
          ["可用座位减少", "所有书已经卖出", "每天开放时间增加"],
          "可用座位减少",
          "一楼仍开，但座位较少；不是服务完全停止。",
        ),
        choice(
          "关于增加座位，哪种转述准确？",
          ["还没决定，通知不能证明", "已经决定一定增加", "维修等于永远不增加"],
          "还没决定，通知不能证明",
          "未决定不同于已经确定，也不同于永远否定。",
        ),
        choice(
          "哪句保留了时间和范围限制？",
          ["二楼下周暂时关闭。", "图书馆永远关闭。", "所有活动已经取消。"],
          "二楼下周暂时关闭。",
          "暂时与二楼保留有限变化。",
        ),
        choice(
          "‘并没有说全馆关闭’一定证明全馆永不关闭吗？",
          [
            "不能，只说明这次来源没说",
            "能，证明所有未来情况",
            "能，因为并等于永久",
          ],
          "不能，只说明这次来源没说",
          "没有来源陈述不能推出无限时间的相反事实。",
        ),
        choice(
          "选择与原因相符的结果。",
          [
            "由于漏雨，需要修窗户。",
            "由于漏雨，座位必定增加。",
            "由于漏雨，所有活动永不举行。",
          ],
          "由于漏雨，需要修窗户。",
          "原文维修为防漏，不支持扩大推论。",
        ),
        typing(
          "补全：___窗户需要维修，二楼暂时关闭。输入书面原因连接词。",
          "由于",
          "由于引出维修原因，结果限定二楼暂时关闭。",
        ),
      ],
      pronunciation: [
        pron(
          "由于维修；仍按原时间开放",
          "yóuyú wéixiū; réng àn yuán shíjiān kāifàng",
          [
            "Đọc 由于维修 thành nhóm nguyên nhân rồi dừng trước kết quả. Giữ réng có đuôi ng, khác rén; không thêm âm g rời.",
            "Group 由于维修 as the cause, then pause before the result. Keep final ng in réng distinct from n without adding a separate g.",
            "由于维修作为原因组，结果前短停；仍的ng与n区分，不另加g音。",
          ],
        ),
        pron("暂时关闭；并没有说", "zànshí guānbì; bìng méiyǒu shuō", [
          "Nhấn vừa đủ 暂时 và 并没有 để giới hạn thông tin; không vì nhấn mà đổi thanh từ điển. Phân biệt n trong zàn và ng trong bìng.",
          "Give 暂时 and 并没有 enough prominence to preserve limits without replacing lexical tones with emphasis. Contrast zàn's n with bìng's ng.",
          "暂时与并没有适度突出以保留限制，不用重音代替声调；区分暂的n和并的ng。",
        ]),
      ],
      tasks: [
        task(
          "writing",
          [
            "Viết lời chuyển tiếp thông báo sửa chữa với nguyên nhân, giới hạn, dịch vụ còn mở, điều chưa biết và nguồn xác nhận.",
            "Relay a repair notice with cause, limits, continuing service, an unknown and its confirmation source.",
            "转述维修通知，保留原因范围、继续服务、未知事项及确认来源。",
          ],
          "由于二楼窗户需要维修，下周一到周三二楼暂时关闭。工作人员已确认，一楼仍按原时间提供借还书服务，不过座位减少，需要长时间阅读的同学请提前安排。通知并没有说全馆关闭，也不能据此判断维修以后会增加座位。本周活动不受影响，下周讨论地点等负责人通知。转发时请保留原通知日期与电话，有疑问先核实。",
          [
            "Giữ đủ năm loại thông tin, không mở rộng phạm vi hoặc tự đoán.",
            "Preserve all five information types without expanding scope or guessing.",
            "五类信息齐全，不扩大范围或自行猜测。",
          ],
          [
            "Dùng 由于/仍/暂时/并没有 đúng quan hệ và giới hạn.",
            "Use 由于/仍/暂时/并没有 for accurate links and limits.",
            "由于仍暂时并没有的关系与限制准确。",
          ],
        ),
        task(
          "speaking",
          [
            "Sửa lời bạn nói ‘thư viện đóng hết’ mà vẫn tôn trọng, giải thích thông tin chắc và phần cần hỏi.",
            "Respectfully correct a total-closure claim and explain confirmed and unresolved details.",
            "礼貌纠正全馆关闭的说法，说明已确认与待询问部分。",
          ],
          "我重新看了通知，关闭的是二楼，不是整个图书馆。由于窗户维修，下周一到周三二楼暂时不能用，一楼仍能借还书。我给工作人员打过电话，座位确实减少了，所以讨论可能要换地方。不过增加座位还没决定，也不能说所有活动取消。本周安排照常，下周我们等负责人消息，好吗？",
          [
            "Sửa thông tin bằng nguồn và phạm vi, có bước phối hợp cụ thể.",
            "Repair the claim using a source and scope, with a cooperative next step.",
            "用来源和范围纠正，有具体合作步骤。",
          ],
          [
            "Dừng theo nguyên nhân/kết quả, phân biệt chưa quyết định với chắc chắn không.",
            "Pause by cause/result and distinguish undecided from definitely no.",
            "按因果分组停顿，区分未决定与确定否定。",
          ],
        ),
      ],
      review: [
        [
          "Nhớ lại ba từ giới hạn mà bỏ chúng sẽ đổi nghĩa thông báo.",
          "Recall three limiting words whose omission changes the notice.",
          "回忆三个省掉会改变通知意义的限制词。",
        ],
        [
          "Đổi đối tượng từ tầng hai sang một quầy rồi chuyển tiếp lại có nguồn.",
          "Change upstairs to a service counter and relay the scoped notice with attribution.",
          "把二楼换为一个服务台，重新有来源地转述。",
        ],
      ],
    },
    {
      title: [
        "Đã có điều kiện này thì bước nào hợp lý?",
        "What follows from an accepted premise?",
        "既有条件下的合理安排",
      ],
      text: "安报名参加周末的摄影课，开课前收到老师的信息：原来约在公园见面，但是周六早上可能有大雨，请大家星期五晚上再看通知。林月说，既然预报有雨，不如现在就取消，免得白跑一趟。安觉得，预报只是可能下雨，还不能当成最终安排。他问老师是否有室内活动。老师回复，已经借到一间教室，可以练习观察光线和整理照片；公园实拍仍取决于天气。既然室内场地已经确认，大家可以保留上课时间，只在地点上作调整。林仍担心公交车不方便，安建议先查两条路线，不急着把交通困难当成无法参加。星期五晚上，老师正式通知课程在教室开始，下午如果天气转好，再决定是否去公园。安整理书包时发现相机电池没充满，便先充电，也把旧照片存到电脑上。林问他为什么还带雨衣。他说，既然有可能出门，准备雨衣比临时找商店更稳妥。两人约定，如果公交临时改变路线，就互相发消息，但不要求对方必须跟自己的车次走。周六他们准时到达，在室内学完了上午的内容。",
      translation: [
        "An đăng ký lớp chụp ảnh cuối tuần. Trước buổi học, cô nhắn rằng ban đầu hẹn ở công viên nhưng sáng thứ bảy có thể mưa to, mọi người cần xem thông báo tối thứ sáu. Lâm nói đã dự báo mưa thì nên hủy ngay để khỏi đi vô ích. An thấy dự báo chỉ nói khả năng, chưa phải lịch cuối, nên hỏi có hoạt động trong nhà không. Cô đã mượn được lớp để quan sát ánh sáng, sắp xếp ảnh; thực hành công viên còn tùy thời tiết. Vì phòng đã xác nhận, có thể giữ giờ học, chỉ đổi chỗ. Lâm lo xe buýt không tiện; An đề nghị tra hai tuyến trước thay vì coi khó đi là không thể tham gia. Tối thứ sáu cô chốt bắt đầu trong lớp, chiều trời khá hơn thì mới quyết định công viên. An thấy pin máy ảnh chưa đầy nên sạc và sao ảnh cũ vào máy tính. Lâm hỏi vì sao còn mang áo mưa; An nói có khả năng ra ngoài thì chuẩn bị trước ổn hơn tìm cửa hàng lúc đó. Họ hẹn nếu xe đổi tuyến sẽ nhắn nhau, không bắt bạn phải cùng chuyến. Thứ bảy cả hai đến đúng giờ và học xong phần sáng trong nhà.",
        "An signs up for a weekend photography course. Before it begins, the teacher writes that the original meeting was in the park, but heavy Saturday-morning rain is possible, so everyone should check Friday evening's notice. Lin suggests cancelling now since rain is forecast, avoiding a wasted trip. An notes that a possibility is not the final arrangement and asks about indoor activities. The teacher has secured a classroom for observing light and organizing photos; park practice still depends on weather. Since an indoor venue is confirmed, participants can retain the class time and adjust the location. Lin worries about inconvenient buses. An proposes checking two routes rather than assuming a travel difficulty makes attendance impossible. On Friday evening the teacher officially sets a classroom start, leaving afternoon park work subject to improved weather. Packing, An finds the camera battery partly charged, charges it and backs up old photos. Asked why he still takes a raincoat, he explains that an outdoor trip remains possible, so advance preparation is safer than searching for a shop later. They agree to message each other about route changes without requiring identical buses. Both arrive punctually and complete the morning indoors.",
      ],
      objectives: [
        [
          "Dùng 既然…就… cho tiền đề đã chấp nhận, không biến dự đoán thành sự kiện.",
          "Use 既然…就… for an accepted premise without turning a forecast into fact.",
          "用既然就连接认可前提，不把预测变成事实。",
        ],
        [
          "Giữ phần kế hoạch đã xác nhận và điều chỉnh phần còn phụ thuộc điều kiện.",
          "Keep confirmed parts of a plan while revising conditional parts.",
          "保留已确认安排，调整仍有条件的部分。",
        ],
      ],
      points: [
        point(
          ["既然 so với 如果", "既然 versus 如果", "既然与如果"],
          [
            "既然 A，就 B coi A là tiền đề người nói chấp nhận cho bước B; 如果 A，就 B chỉ nêu giả định. ‘既然教室已确认，就保留时间’ dùng sự kiện đã biết. Nếu chỉ có dự báo khả năng, diễn đạt ‘既然有可能下雨’ phải giữ 可能, không nói mưa đã chắc chắn.",
            "既然 A，就 B treats A as an accepted premise for B; 如果 A，就 B merely supposes A. A confirmed classroom supports keeping the class time. If the premise is only a forecast, keep 可能 in 既然有可能下雨 rather than asserting rain is certain.",
            "既然把A作为说话者认可的前提，再提出B；如果只是提出假设。已确认教室可支持保留时间。前提只有降雨可能时，应保留可能，不把预测说成已确定下雨。",
          ],
          [
            [
              "既然教室已经确认，就保留上课时间。",
              "Jìrán jiàoshì yǐjīng quèrèn, jiù bǎoliú shàngkè shíjiān.",
              "Đã xác nhận phòng thì giữ giờ học.",
              "Since the room is confirmed, keep the class time.",
              "前提是已核实的事实。",
            ],
            [
              "如果天气转好，再决定去不去公园。",
              "Rúguǒ tiānqì zhuǎn hǎo, zài juédìng qù bu qù gōngyuán.",
              "Nếu trời khá hơn thì mới quyết định đi công viên.",
              "If weather improves, then decide about the park.",
              "尚未发生的条件，不当已知事实。",
            ],
          ],
        ),
        point(
          [
            "Đề nghị và tránh lãng phí",
            "Suggestions and avoiding wasted effort",
            "建议与避免白跑",
          ],
          [
            "不如 thường đưa lựa chọn người nói đánh giá tốt hơn, không tự là mệnh lệnh. 免得 nêu kết quả muốn tránh; 白跑一趟 là đi một chuyến không đạt mục đích, không phải đi bộ màu trắng. 取决于 xác định điều đang phụ thuộc, giúp bảo lưu giờ mà chưa cố định hoạt động ngoài trời.",
            "不如 suggests an option judged preferable, not automatically a command. 免得 introduces an unwanted outcome; 白跑一趟 is a wasted trip, not a literal color expression. 取决于 identifies what depends on a condition, allowing time to stay fixed while outdoor activity remains open.",
            "不如提出认为较好的选择，不自动是命令。免得说明希望避免的结果；白跑一趟表示此行未达目的。取决于指出依赖的条件，可保留时间而不固定户外活动。",
          ],
          [
            [
              "不如先查两条路线，免得白跑。",
              "Bùrú xiān chá liǎng tiáo lùxiàn, miǎnde bái pǎo.",
              "Nên tra hai tuyến trước để khỏi đi vô ích.",
              "Check two routes first to avoid a wasted trip.",
              "建议带有可执行准备。",
            ],
            [
              "公园实拍取决于天气。",
              "Gōngyuán shípāi qǔjué yú tiānqì.",
              "Chụp thực tế công viên tùy thời tiết.",
              "Park photography depends on the weather.",
              "只限制相关活动，不取消全部课程。",
            ],
          ],
        ),
      ],
      vocabulary: vocab(
        "既然|jìrán|đã vậy thì|since given that|把情况作为认可前提;不如|bùrú|chi bằng|might as well|提出较好选择;免得|miǎnde|để khỏi|lest to avoid|避免某结果;白跑|bái pǎo|đi vô ích|make a wasted trip|出行未达目的;摄影|shèyǐng|nhiếp ảnh|photography|拍摄照片;光线|guāngxiàn|ánh sáng|light|照明的状况;实拍|shípāi|chụp thực tế|on-site photography|现场拍摄;取决于|qǔjué yú|phụ thuộc|depend on|受某条件决定;保留|bǎoliú|giữ lại|retain|继续保持;调整|tiáozhěng|điều chỉnh|adjust|改变安排使合适;稳妥|wěntuǒ|ổn thỏa|prudent reliable|安排周全可信;充电|chōng diàn|sạc điện|charge|补充电能;雨衣|yǔyī|áo mưa|raincoat|防雨衣物;车次|chēcì|chuyến xe|service departure|具体班次",
      ),
      questions: [
        choice(
          "为什么保留上课时间？",
          ["室内场地已确认", "雨肯定不会下", "公园已经完全修好"],
          "室内场地已确认",
          "确认教室使上午可照常进行，不依赖雨停。",
        ),
        choice(
          "下午公园实拍是否已经确定？",
          ["没有，仍看天气", "确定必须去", "确定永久取消"],
          "没有，仍看天气",
          "教师只在天气转好后再决定，不能把分支当事实。",
        ),
        choice(
          "两人的公交约定是什么？",
          ["变化时联系，不强制同车", "必须任何时候同车", "不再查看任何路线"],
          "变化时联系，不强制同车",
          "协调信息不等于要求他人完全跟随自己的班次。",
        ),
        choice(
          "哪句以已认可事实为前提？",
          [
            "既然教室确认了，就保留时间。",
            "如果教室还没确认，就等消息。",
            "也许教室明天才能确认。",
          ],
          "既然教室确认了，就保留时间。",
          "既然将确认作为前提，另两句是条件或可能。",
        ),
        choice(
          "‘不如先查路线’主要是什么功能？",
          ["提出较好选择", "报告已经到达", "宣布唯一合法规定"],
          "提出较好选择",
          "不如常建议，并非已发生结果或强制法规。",
        ),
        choice(
          "‘公园实拍取决于天气’意味着什么？",
          ["户外活动有条件", "全部课程必定取消", "电池与天气完全相同"],
          "户外活动有条件",
          "依赖只适用于实拍安排，不应扩大到整个课程。",
        ),
        typing(
          "补全：___室内场地已经确认，我们就保留时间。输入认可前提的连接词。",
          "既然",
          "既然表已接受前提，区别于假设性如果。",
        ),
      ],
      pronunciation: [
        pron("既然已经确认", "jìrán yǐjīng quèrèn", [
          "Chia 既然 / 已经确认 thành hai nhóm, giữ âm rán lên và rèn xuống rõ; đừng đọc tên chữ j như tiếng Anh.",
          "Group 既然 and 已经确认, keeping rising rán distinct from falling rèn rather than using an English j sound.",
          "既然与已经确认分组，然二声认四声清楚，不按其他语言字母音读j。",
        ]),
        pron("免得白跑一趟", "miǎnde bái pǎo yī tàng", [
          "de nhẹ trong 免得. 一 ghi yī, trước tàng thanh bốn khi nối thường nghe yí; nhấn ý ‘đi vô ích’, không cần đọc từng chữ cùng lực.",
          "de is light in 免得. Citation yī before fourth-tone tàng commonly becomes yí in connected speech; emphasize wasted effort without equal stress on every character.",
          "免得的de轻读，一趟标本调yī tàng，连读四声前一常读yí；突出白跑的意义，不必逐字等重。",
        ]),
      ],
      tasks: [
        task(
          "writing",
          [
            "Viết kế hoạch giữ phần đã xác nhận và hai nhánh thời tiết, kèm chuẩn bị và cách báo thay đổi.",
            "Write a plan retaining confirmed parts and two weather branches, with preparation and update arrangements.",
            "写计划，保留已确认部分、两个天气分支、准备及变化通知。",
          ],
          "既然教室已经借到，我们就保留星期六的上课时间，上午在室内观察光线、整理照片。公园实拍还取决于天气，如果下午转好，再由老师决定；如果继续下雨，就完成室内练习。出发前先看星期五的正式通知，查两条公交路线，免得白跑。相机提前充电，旧照片留副本。公交若临时改线，互相发消息，但不强制同一班车。",
          [
            "Kế hoạch phân biệt xác nhận, điều kiện và chuẩn bị thực tế.",
            "Separate confirmation, conditions and practical preparation.",
            "区分已确认、条件与实际准备。",
          ],
          [
            "Dùng 既然 cho tiền đề biết và 如果 cho nhánh chưa xảy ra.",
            "Use 既然 for an accepted premise and 如果 for an unrealized branch.",
            "既然对应已认可前提，如果对应未发生分支。",
          ],
        ),
        task(
          "speaking",
          [
            "Giải thích vì sao chưa hủy lớp, hỏi bạn về giao thông và đề nghị chuẩn bị.",
            "Explain why class need not be cancelled, ask about transport and suggest preparation.",
            "说明尚不必取消，询问同伴交通并提出准备建议。",
          ],
          "预报只是说可能有雨，不是已经确定取消。既然老师确认了教室，我们可以保留时间，先在室内学。下午去不去公园还取决于天气，我们等正式通知。你担心公交的话，不如先查两条路线，我也帮你看。相机先充好电，带雨衣更稳妥。有变化互相联系，不过你不用必须跟我同一班车。",
          [
            "Có lý do, mức chắc chắn, hỗ trợ và tôn trọng lựa chọn bạn.",
            "Include reasons, calibrated certainty, support and respect for the partner's choice.",
            "有理由、适当确定程度、帮助及尊重选择。",
          ],
          [
            "Phân biệt 不如 khuyên lựa chọn với yêu cầu bắt buộc.",
            "Distinguish a 不如 suggestion from a mandatory requirement.",
            "区分不如建议与必须要求。",
          ],
        ),
      ],
      review: [
        [
          "Đổi tiền đề ‘đã có phòng’ thành ‘chưa biết có phòng’, chọn lại 既然/如果.",
          "Change confirmed room to unconfirmed room and reselect 既然/如果.",
          "把已确认场地改为未知，重新选择既然或如果。",
        ],
        [
          "Nhớ hai việc chuẩn bị trước và một điều còn phụ thuộc.",
          "Recall two preparations and one unresolved dependency.",
          "回忆两项提前准备和一个依赖条件。",
        ],
      ],
    },
    {
      title: [
        "Kể theo thời gian và cập nhật hiểu biết",
        "Narrating time and changing understanding",
        "时间叙述与认识更新",
      ],
      text: "林月第一次独自去外地参加培训，出发前把车票、地址和联系人都存好了。她以为到站后只要走十分钟就能到学校，所以没有再查公交。火车准时到达，她按照旧邮件里的地图往前走，后来才发现地图显示的是以前的校区，新培训楼已经搬到河对岸。她先给联系人打电话，但对方正在上课，没有马上接。林没有继续朝不确定的方向走，而是在车站附近找了一个能坐下的地方，重新查看最近的邮件。邮件下方有更新地址，可是她之前只看了开头。过了一会儿，联系人回电，解释可以坐三站公交，在桥边下车，再步行五分钟。林到达时迟了二十分钟，向老师简短说明原因，并问休息时能否补看刚才的材料。老师说可以，也提醒她下午有小组任务，最好先了解分工。当天晚上，林没有简单说自己‘运气不好’，而是把过程写下来：旧地图导致路线判断错误，新地址其实已经收到，只是没有读完整。她给自己定了一个小习惯，出发前检查最新信息和到达后的交通，同时保留电话号码。这次经历让她知道，后来发现的新信息应该更新原来的判断，而不是只为最初的选择找理由。",
      translation: [
        "Lần đầu Lâm tự đi xa dự tập huấn, cô lưu vé, địa chỉ và người liên hệ. Cô nghĩ xuống tàu chỉ đi bộ mười phút đến trường nên không tra xe buýt nữa. Tàu đến đúng giờ; đi theo bản đồ trong email cũ, sau đó cô mới phát hiện đó là cơ sở trước, tòa tập huấn đã chuyển qua bên kia sông. Cô gọi người phụ trách nhưng họ đang dạy nên chưa nghe. Thay vì đi tiếp hướng chưa chắc, Lâm ngồi gần ga và xem email mới. Địa chỉ cập nhật ở cuối thư, trước đây cô chỉ xem phần đầu. Một lúc sau người liên hệ gọi lại: đi ba trạm buýt, xuống cạnh cầu, đi bộ năm phút. Lâm đến muộn hai mươi phút, giải thích ngắn và xin xem tài liệu bỏ lỡ lúc nghỉ. Cô giáo đồng ý, nhắc chiều làm nhóm nên nắm phân công. Tối đó Lâm không chỉ nói mình xui mà ghi quá trình: bản đồ cũ làm đánh giá tuyến sai; địa chỉ mới thật ra đã nhận nhưng chưa đọc hết. Cô đặt thói quen xem thông tin mới nhất, phương tiện sau khi đến và giữ số liên hệ trước đi. Trải nghiệm dạy rằng thông tin tìm ra sau cần cập nhật nhận định ban đầu, không chỉ biện hộ cho lựa chọn lúc đầu.",
        "Before travelling alone for training for the first time, Lin saves her ticket, address and contact details. Assuming the school is only a ten-minute walk from the station, she does not check buses. The train arrives punctually, but after following a map in an old email she discovers that it shows the former campus: the new training building has moved across the river. She phones the contact, who is teaching and cannot answer immediately. Rather than keep walking in an uncertain direction, Lin finds a seat near the station and rereads recent emails. An updated address appears at the bottom; previously she had read only the beginning. The contact calls back with directions: three bus stops, alight by the bridge, then walk five minutes. Lin arrives twenty minutes late, briefly explains and requests access to missed materials during the break. The teacher agrees and advises learning the afternoon group roles. That evening Lin records the process rather than calling herself unlucky: an old map led to the wrong route judgment, while an unread part of an email already contained the correction. She adopts a pre-departure check of current information, onward transport and contact numbers. Later discoveries should update an initial judgment, not merely supply excuses for it.",
      ],
      objectives: [
        [
          "Dùng 以为/后来才发现 nêu hiểu biết ban đầu và thay đổi sau.",
          "Use 以为/后来才发现 for initial belief and later correction.",
          "用以为后来才发现说明最初看法和后续修正。",
        ],
        [
          "Kể sự cố theo mốc, phân biệt lời giải thích với biện hộ.",
          "Narrate an incident by stages and distinguish explanation from excuse.",
          "按阶段叙述事件，区分解释与辩解。",
        ],
      ],
      points: [
        point(
          [
            "Kỳ vọng và phát hiện muộn",
            "Initial expectation and later discovery",
            "原有判断与后来发现",
          ],
          [
            "以为 giới thiệu cách người nói đã nghĩ, thường dẫn tới thông tin khác sau đó nhưng không tự chứng minh mọi 以为 đều sai. 后来 là về sau trong chuỗi; 才强调 phát hiện chỉ ở mốc ấy, muộn hơn kỳ vọng. 用新信息 sửa nhận định cụ thể, không kể như đã biết từ đầu.",
            "以为 introduces a prior belief, often followed by different information, but does not make every belief automatically false. 后来 means later in the sequence; 才 highlights that discovery happened only then, later than expected. Update the specific judgment rather than narrating as if it were known from the start.",
            "以为介绍原来的判断，常接后来不同的信息，但不能说所有以为都必错。后来表示过程之后，才强调到那时才发现。新信息应修正具体判断，不把后来认识说成从开始就知道。",
          ],
          [
            [
              "我以为学校离车站很近。",
              "Wǒ yǐwéi xuéxiào lí chēzhàn hěn jìn.",
              "Tôi tưởng trường gần ga.",
              "I thought the school was close to the station.",
              "介绍当时理解，不是已核实事实。",
            ],
            [
              "后来才发现地址已经更新了。",
              "Hòulái cái fāxiàn dìzhǐ yǐjīng gēngxīn le.",
              "Sau đó mới biết địa chỉ đã cập nhật.",
              "Only later did I discover the address had changed.",
              "发现时间晚于信息本身更新。",
            ],
          ],
        ),
        point(
          [
            "Thứ tự và nguyên nhân riêng biệt",
            "Sequence versus cause",
            "先后与因果分开",
          ],
          [
            "出发前/到达时/过了一会儿/当天晚上 dựng thời gian. Một việc sau việc khác chưa tự là nguyên nhân. 导致 cần có quan hệ cụ thể: bản đồ cũ dẫn đánh giá sai, không phải vì tàu đúng giờ nên cô đi sai. 只是补充 giới hạn như ‘đã nhận thư, chỉ là chưa đọc hết’.",
            "出发前/到达时/过了一会儿/当天晚上 build the timeline. Following an event does not itself establish causation. 导致 needs a specific link: the old map led to a wrong route judgment, not punctual rail causing it. 只是 adds a limitation, such as receiving an email but not reading it fully.",
            "时间表达建立顺序，先后不自动构成因果。导致需要具体关系，旧地图导致路线判断错误，不是火车准时导致走错。只是补充限制，如已收邮件只是没读完整。",
          ],
          [
            [
              "旧地图导致路线判断错误。",
              "Jiù dìtú dǎozhì lùxiàn pànduàn cuòwù.",
              "Bản đồ cũ làm nhận định tuyến sai.",
              "The old map led to an incorrect route judgment.",
              "原因与判断之间有可解释联系。",
            ],
            [
              "地址已经收到，只是没有读完整。",
              "Dìzhǐ yǐjīng shōu dào, zhǐshì méiyǒu dú wánzhěng.",
              "Đã nhận địa chỉ, chỉ chưa đọc hết.",
              "The address was received, but not read fully.",
              "限定问题在阅读，不说来源没发送。",
            ],
          ],
        ),
      ],
      vocabulary: vocab(
        "培训|péixùn|tập huấn|training|有组织学习;联系人|liánxìrén|người liên hệ|contact person|负责联系的人;校区|xiàoqū|cơ sở trường|campus|学校的区域;河对岸|hé duì'àn|bên kia sông|opposite riverbank|河的另一侧;更新|gēngxīn|cập nhật|update|使信息成为最新;回电|huí diàn|gọi lại|call back|回复来电;步行|bùxíng|đi bộ|walk|徒步移动;简短|jiǎnduǎn|ngắn gọn|brief|长度不长;补看|bǔ kàn|xem bù|catch up on viewing|补充未看内容;分工|fēngōng|phân công|division of work|分配职责;运气|yùnqi|may rủi|luck|偶然有利不利因素;导致|dǎozhì|dẫn đến|lead to|造成结果;判断|pànduàn|nhận định|judgment|分析作出看法;理由|lǐyóu|lý do|reason|说明依据",
      ),
      questions: [
        choice(
          "林最初为什么没有查公交？",
          ["以为只需走十分钟", "认为所有公交停运", "联系人已来车站接她"],
          "以为只需走十分钟",
          "这是最初假设，不是已核实新校区路线。",
        ),
        choice(
          "新地址在哪里？",
          ["最近邮件下方", "旧地图里从未改动", "只有老师记忆里"],
          "最近邮件下方",
          "地址已收到，只是先前没读完整。",
        ),
        choice(
          "她没有接到电话后怎样做？",
          ["停下重查邮件", "继续朝不确定方向走", "直接放弃整次培训"],
          "停下重查邮件",
          "她找座位查看更新，保留求助渠道。",
        ),
        choice(
          "‘后来才发现’重点是什么？",
          ["发现发生在较晚阶段", "出发前已完全知道", "地址从未存在"],
          "发现发生在较晚阶段",
          "才把发现限制到后来的时点。",
        ),
        choice(
          "哪句区分了收到与读完？",
          [
            "已收到，只是没读完整。",
            "没读完，所以肯定没收到。",
            "已收到，所以必定读完了。",
          ],
          "已收到，只是没读完整。",
          "接收信息与理解全文是两步。",
        ),
        choice(
          "哪个因果有课文依据？",
          ["旧地图影响路线判断", "火车准时造成下雨", "电话未接证明没有培训"],
          "旧地图影响路线判断",
          "原文具体说明旧校区地图误导路线。",
        ),
        typing(
          "补全：我___学校离车站很近，后来才发现地址不同。输入表示先前想法的词。",
          "以为",
          "以为引出先前理解，随后新证据修正它。",
        ),
      ],
      pronunciation: [
        pron("后来才发现；当天晚上", "hòulái cái fāxiàn; dāngtiān wǎnshang", [
          "Dừng theo mốc kể, không làm người nghe tưởng ‘后来’ là nguyên nhân. Shang trong 晚上 thường nhẹ; 当天 ở đây dāngtiān.",
          "Pause at narrative stages without making later sound like a causal claim. Shang in 晚上 is commonly light; 当天 here is dāngtiān.",
          "按时间阶段停顿，后来不读成因果关系；晚上的shang通常轻读，当天读dāngtiān。",
        ]),
        pron("只是没有读完整", "zhǐshì méiyǒu dú wánzhěng", [
          "Giữ nhịp đối chiếu ‘đã nhận / chỉ chưa đọc hết’, nhấn giới hạn 只是. Không tăng âm lượng thay cho thanh điệu trong wánzhěng.",
          "Keep the contrast between received and not fully read, giving 只是 limiting prominence. Loudness does not replace tones in wánzhěng.",
          "保留已收到与未读完整的对比，适度突出只是；完整的声调不以音量代替。",
        ]),
      ],
      tasks: [
        task(
          "writing",
          [
            "Kể sự cố đi lại theo ít nhất bốn mốc, điều tưởng ban đầu, thông tin sửa và thói quen mới.",
            "Narrate a travel incident with four stages, initial belief, correction and a new habit.",
            "按至少四个阶段写出行事件，包含原判断、新信息及改进习惯。",
          ],
          "出发前我把地址和车票存好了，以为从车站步行十分钟就到，因此没有查公交。到达以后照旧地图走，后来才发现培训楼已搬到河对岸。联系人暂时没接电话，我先停下来查最新邮件，找到了更新地址。对方回电后，我坐三站公交，再走五分钟。迟到时简短说明并补看材料。问题不是没收到地址，只是没有读完整，以后出发前检查最新路线。",
          [
            "Có chuỗi sự kiện và cập nhật nhận định, không đổ lỗi vô căn cứ.",
            "Show the sequence and revised understanding without unsupported blame.",
            "过程与认识更新清楚，不无依据归责。",
          ],
          [
            "Dùng 以为/后来才 và mốc thời gian, quan hệ 导致 chỉ khi có căn cứ.",
            "Use 以为/后来才 and time markers, reserving 导致 for justified links.",
            "以为后来才与时间表达合适，导致有依据。",
          ],
        ),
        task(
          "speaking",
          [
            "Giải thích ngắn sự cố cho người hướng dẫn rồi xin cách bổ sung phần lỡ.",
            "Brief the instructor on an incident and request a way to catch up.",
            "简短向指导者说明事件，并请求补充错过内容。",
          ],
          "对不起，我迟到了二十分钟。出发前以为学校就在车站附近，按照旧地图走，后来才发现校区已经搬了。最新邮件里其实有新地址，只是我没读完整。我停下来确认，再坐公交过来，没有继续乱找。休息时能不能补看刚才的材料？下午有小组任务，也请告诉我分工。以后我会检查最新地址和到站后的交通。",
          [
            "Giải thích chịu trách nhiệm, xin bổ sung cụ thể và hướng cải thiện.",
            "Give an accountable explanation, a specific catch-up request and improvement.",
            "说明负责任，补充请求与改进具体。",
          ],
          [
            "Phân biệt nguyên nhân với thứ tự, không nêu giả thuyết như sự kiện.",
            "Distinguish cause from sequence and avoid presenting guesses as facts.",
            "区分因果先后，不把猜测说成事实。",
          ],
        ),
      ],
      review: [
        [
          "Nhớ bản đồ cũ, thư mới và phát hiện sau theo đúng thứ tự.",
          "Recall the old map, new email and later discovery in order.",
          "按顺序回忆旧图、新邮件与后来发现。",
        ],
        [
          "Đổi kể từ ‘tôi đã biết hết’ thành cách nhìn tại từng thời điểm.",
          "Retell using what was known at each stage rather than hindsight.",
          "按各时点已知内容重述，不用事后全知视角。",
        ],
      ],
    },
    {
      title: [
        "So sánh phương án theo tiêu chí",
        "Compare options by explicit criteria",
        "按明确标准比较方案",
      ],
      text: "安准备换一个住处，找到两个价格差不多的房间。第一个离学校近，走路只要八分钟，但房间朝着大路，晚上可能有车声；第二个离学校远，坐公交要半小时，却有独立书桌和较安静的院子。林月说，与其每天花时间坐车，不如选近的。安回答，通勤时间重要，不过自己晚上常需要录音练习，不能只比较距离。他们把每月房租、交通费、安静程度和可用空间分别列出来，没有直接给每项同样的分数。安说，他愿意多花一点交通时间换安静，但如果末班公交太早，就会影响晚课。房东允许他们晚上再看一次房间，近处的车声比白天明显，远处的院子也有人聊天，并非完全没有声音。安进一步问能否关窗、有没有固定休息时间，也查了末班车。结果发现远处公交在晚课结束后还有两班，交通费使总支出略高，但仍在预算内。他暂时倾向远处的房间，决定读完合同再付款。林承认，自己最看重省时，而安更看重练习环境，同样的两间房不一定适合所有人。两人约好，比较时先说明目的，再说哪个选择更合适。",
      translation: [
        "An muốn đổi chỗ ở, tìm hai phòng giá gần nhau. Phòng thứ nhất cách trường tám phút đi bộ nhưng nhìn ra đường lớn, tối có thể có tiếng xe; phòng hai đi buýt nửa giờ, có bàn riêng và sân khá yên. Lâm nói thay vì mất giờ đi xe hằng ngày thì nên chọn gần. An thấy thời gian quan trọng nhưng tối hay luyện thu âm nên không chỉ so khoảng cách. Họ liệt kê tiền thuê, đi lại, độ yên, không gian, không mặc định chấm mọi tiêu chí bằng trọng số như nhau. An chấp nhận thêm thời gian để yên, nhưng xe cuối quá sớm sẽ ảnh hưởng lớp tối. Chủ cho xem lại buổi tối: phòng gần ồn xe rõ hơn ban ngày, sân phòng xa cũng có người nói, không hoàn toàn im. An hỏi đóng cửa sổ, giờ nghỉ cố định, tra chuyến cuối. Sau lớp tối vẫn còn hai chuyến, tổng chi vì vé buýt cao hơn chút nhưng trong ngân sách. Anh tạm nghiêng về phòng xa, đọc hết hợp đồng trước trả tiền. Lâm nhận ra mình ưu tiên tiết kiệm giờ, An ưu tiên môi trường luyện; cùng hai phòng không nhất thiết hợp mọi người. Họ hẹn khi so phải nêu mục tiêu rồi mới kết luận chọn hợp.",
        "An is seeking new accommodation and finds two similarly priced rooms. The first is an eight-minute walk from school but faces a main road, possibly noisy at night. The second is a half-hour bus journey away, with its own desk and a relatively quiet courtyard. Lin suggests choosing nearby rather than spending time commuting. An values time but frequently records practice at night, so distance cannot be the sole criterion. They list rent, travel costs, quietness and usable space without automatically giving every item equal weight. An accepts extra travel for quietness, provided the last bus does not conflict with evening class. Viewing both at night reveals stronger traffic noise nearby and conversation in the distant courtyard; neither is completely silent. He asks about closing windows and rest-hour rules and checks late buses. Two run after class. Travel makes the farther room slightly costlier overall, yet affordable. He provisionally prefers it but will read the contract before paying. Lin acknowledges different priorities: saving time for her, a practice environment for An. Identical options need not suit everyone. They agree to state the purpose before recommending the more suitable choice.",
      ],
      objectives: [
        [
          "So sánh có mốc, tiêu chí và ưu tiên cá nhân rõ.",
          "Compare with clear baselines, criteria and personal priorities.",
          "比较时明确基准、标准与个人优先考虑。",
        ],
        [
          "Dùng 与其…不如… đưa lựa chọn nhưng giữ mức chắc chắn phù hợp.",
          "Use 与其…不如… to recommend while preserving uncertainty.",
          "用与其不如建议选择，同时保留适当确定程度。",
        ],
      ],
      points: [
        point(
          ["Thà A hơn B", "与其…不如… preference", "与其不如的取舍"],
          [
            "与其 A，不如 B đặt A làm phương án kém hơn theo người nói, B là đề nghị. Hai vế phải so những phương án liên quan, không ghép sự kiện ngẫu nhiên. 与其花时间坐车，不如住近一点 dựa ưu tiên tiết kiệm giờ; người cần yên tĩnh có thể đánh giá khác. Cấu trúc không chứng minh B tốt nhất cho mọi người.",
            "与其 A，不如 B presents A as less preferable and recommends B. Compare relevant alternatives rather than unrelated events. Preferring proximity to commuting reflects a time-saving priority; a quietness priority may reverse the judgment. The construction does not establish the best choice for everyone.",
            "与其A不如B将A视为较差选择，建议B，两项应相关。与其坐车不如住近依据省时优先，重视安静者可不同判断；句式不证明B适合所有人。",
          ],
          [
            [
              "与其每天坐车，不如住近一点。",
              "Yǔqí měi tiān zuò chē, bùrú zhù jìn yīdiǎn.",
              "Thay vì đi xe hằng ngày, nên ở gần hơn.",
              "Rather than commute daily, live closer.",
              "说明以省时为优先的建议。",
            ],
            [
              "与其急着付款，不如先读完合同。",
              "Yǔqí jí zhe fùkuǎn, bùrú xiān dú wán hétong.",
              "Thay vì vội trả, nên đọc xong hợp đồng trước.",
              "Read the contract before rushing to pay.",
              "比较两种处理顺序，重视核查。",
            ],
          ],
        ),
        point(
          [
            "较/略/倾向 không là tuyệt đối",
            "Qualify comparative judgments",
            "较略与倾向的限制",
          ],
          [
            "较安静 chỉ tương đối yên theo mốc ngữ cảnh, khác 完全无声. 略高 mô tả chênh nhỏ, cần nói tổng支出 hay租金 để tránh đổi đối tượng. 倾向表示 lựa chọn chưa chốt, còn điều kiện kiểm tra hợp đồng. ‘更合适’ cần thêm 对谁/为了什么 khi các ưu tiên khác nhau.",
            "较安静 is relatively quiet against a contextual baseline, not silent. 略高 is a small difference; identify total expense versus rent to avoid shifting the measure. 倾向 is provisional, here awaiting contract review. 更合适 should specify for whom and for what when priorities differ.",
            "较安静是相对比较，不等于无声。略高说明小幅差别，要明确比较总支出还是租金。倾向表示尚未最终决定，本课仍待读合同；优先考虑不同，更合适应说明对谁为哪项目标。",
          ],
          [
            [
              "总支出略高，但仍在预算内。",
              "Zǒng zhīchū lüè gāo, dàn réng zài yùsuàn nèi.",
              "Tổng chi hơi cao hơn nhưng vẫn trong ngân sách.",
              "Total expense is slightly higher but within budget.",
              "比较总额，不只房租。",
            ],
            [
              "我暂时倾向较安静的房间。",
              "Wǒ zànshí qīngxiàng jiào ānjìng de fángjiān.",
              "Tạm tôi nghiêng về phòng yên hơn.",
              "I provisionally prefer the quieter room.",
              "保留选择尚未确定的程度。",
            ],
          ],
        ),
      ],
      vocabulary: vocab(
        "住处|zhùchù|chỗ ở|accommodation|居住地点;通勤|tōngqín|đi lại đi học làm|commute|住所工作学习点间往返;独立|dúlì|riêng biệt|independent separate|不与其他部分混用;标准|biāozhǔn|tiêu chí|criterion|判断依据;程度|chéngdù|mức độ|degree|情况达到的水平;空间|kōngjiān|không gian|space|可利用的范围;末班|mòbān|chuyến cuối|last service|最后班次;并非|bìngfēi|không hẳn là|is not|强调否定判断;略|lüè|hơi chút|slightly|小幅度;支出|zhīchū|chi tiêu|expense|花费金额;预算|yùsuàn|ngân sách|budget|预先计划的金额;倾向|qīngxiàng|nghiêng về|incline prefer|较偏向某选择;合同|hétong|hợp đồng|contract|双方约定文件;取舍|qǔshě|cân nhắc chọn bỏ|trade-off|选择保留与放弃",
      ),
      questions: [
        choice(
          "安为什么不能只比较距离？",
          ["晚上常录音练习", "完全没有预算限制", "两间房都没有门"],
          "晚上常录音练习",
          "练习环境也是他的目的，因此距离不是唯一标准。",
        ),
        choice(
          "晚上再看后发现什么？",
          ["两处都并非完全无声", "远处院子绝无声音", "近处车声比白天更少"],
          "两处都并非完全无声",
          "近处车声更明显，远处也有人聊天。",
        ),
        choice(
          "安最终已经付款了吗？",
          ["没有，还要读合同", "付了两间房全部租金", "完全取消所有选择"],
          "没有，还要读合同",
          "倾向不是最终签约付款。",
        ),
        choice(
          "哪句体现先核查后支付的取舍？",
          [
            "与其急着付款，不如先读合同。",
            "既然读过标题，就不必看合同。",
            "总支出略高，所以没有任何预算。",
          ],
          "与其急着付款，不如先读合同。",
          "与其不如比较两种处理选择，偏向检查。",
        ),
        choice(
          "‘较安静’等于什么？",
          ["相对更安静", "任何时候完全无声", "租金一定较低"],
          "相对更安静",
          "程度受比较基准限制，不等于绝对或其他指标。",
        ),
        choice(
          "不同优先考虑能导致什么？",
          ["同样房间有不同合适判断", "所有人必须同选", "比较标准从此不需要"],
          "同样房间有不同合适判断",
          "安与林目的不同，权衡结果可以不同。",
        ),
        typing(
          "补全：与其急着付款，___先读完合同。输入引出更好选择的词。",
          "不如",
          "与其不如提出两个相关选择中的偏好。",
        ),
      ],
      pronunciation: [
        pron("与其；不如；取舍", "yǔqí; bùrú; qǔshě", [
          "Đọc 与其 và 不如 theo hai vế đối chiếu, dừng ngắn ở giữa. 取舍 ghi qǔshě, nối hai thanh ba thường nghe qúshě; giữ dấu bản điệu khi ghi.",
          "Separate the contrasted options with a short pause. 取舍 has citation qǔshě and commonly connected qúshě under third-tone sandhi.",
          "两种选择间短停；取舍标本调qǔshě，三声连读通常为qúshě。",
        ]),
        pron("略高；预算内", "lüè gāo; yùsuàn nèi", [
          "lüè giữ ü sau l và không thêm âm giữa lüè/gāo. Đọc rõ ngân sách và mức ‘hơi’, vì người nghe phải phân biệt hơi cao với quá mức.",
          "Keep ü in lüè after l without inserting a syllable. Make budget and slightly clear, since a small increase differs from exceeding the limit.",
          "略的lüè保留ü，不另插音节；略与预算界限读清楚，小幅增加不同于超预算。",
        ]),
      ],
      tasks: [
        task(
          "writing",
          [
            "Đề xuất phòng theo hai ưu tiên, ba tiêu chí, hạn chế quan sát và bước trước trả tiền.",
            "Recommend a room using two priorities, three criteria, observational limits and a pre-payment step.",
            "按两项优先考虑、三个标准、观察限制及付款前步骤推荐住房。",
          ],
          "两间房租差不多，近处省通勤时间，远处有书桌和较安静的环境。我的主要目标是晚上录音练习，所以不能只比较距离。晚上看过以后，发现近处车声较明显，远处也有人聊天，并非无声。远处末班车晚课后还有两班，总支出略高但在预算内。我暂时倾向远处，不过先读合同再付款。与其说某间适合所有人，不如先说明各自目的。",
          [
            "Tiêu chí liên hệ mục đích và nguồn quan sát, còn giới hạn kiểm tra.",
            "Connect criteria to goals and observations, preserving pending checks.",
            "标准对应目的和观察，保留待核查限制。",
          ],
          [
            "Dùng 与其不如/较/略/倾向 chính xác, không đổi tương đối thành tuyệt đối.",
            "Use 与其不如/较/略/倾向 accurately without turning relative claims absolute.",
            "取舍与程度词准确，不把相对说成绝对。",
          ],
        ),
        task(
          "speaking",
          [
            "Thảo luận với bạn có ưu tiên khác, giải thích lựa chọn mà không ép đồng ý.",
            "Discuss a choice with a partner whose priorities differ without demanding agreement.",
            "与优先考虑不同的同伴讨论，解释选择而不强求一致。",
          ],
          "你最看重省时，选近处有道理。我晚上需要录音，更重视安静和书桌，所以暂时倾向远处。虽然每天多坐车，但晚课后仍有公交，费用也在预算内。不过院子不是完全无声，我还要看合同。与其直接说哪间最好，不如说明对谁更合适。你如果没有晚间练习，可能仍会选近的，我们可以有不同结果。",
          [
            "Công nhận mục đích bạn, đưa tiêu chí của mình và chấp nhận khác lựa chọn.",
            "Acknowledge the partner's goal, explain yours and allow different choices.",
            "认可同伴目标，说明自己标准并允许不同选择。",
          ],
          [
            "So sánh có mốc và nguồn, không gán ưu tiên mình cho mọi người.",
            "State baselines and evidence without imposing personal priorities on everyone.",
            "比较有基准来源，不把个人优先强加所有人。",
          ],
        ),
      ],
      review: [
        [
          "Đổi ưu tiên từ yên tĩnh sang chi phí rồi cập nhật đề xuất có lý.",
          "Change the priority from quietness to cost and revise the recommendation.",
          "把优先从安静改为费用，合理更新建议。",
        ],
        [
          "Nhớ khác nhau giữa 租金 và 总支出 khi so phòng.",
          "Recall why rent and total expense are different measures.",
          "回忆租金与总支出为何不是同一指标。",
        ],
      ],
    },
    {
      title: [
        "Sửa cách hiểu mà không phủ nhận toàn bộ",
        "Repair an interpretation without denying everything",
        "纠正理解而非全面否定",
      ],
      text: "读书小组开始使用新的报名表，有人发现表上必须填写联系电话，就说活动不再欢迎没有手机的人。负责报名的王解释，填写号码是为了临时通知地点变化，并不是要求每个人都拥有手机，可以留下自己能联系到的家人号码。林月提醒他，如果表格只写‘手机号码’，别人产生这种理解也不奇怪，不能只怪参加者没看懂。王重新检查，发现说明确实太短，便把项目改成‘联系电话’，并注明没有合适号码的人可以到服务台登记纸质通知方式。安问，这样是不是不用再填其他信息？王说不是，姓名和参加日期仍然需要，改变的是联系方式，不是取消全部登记。小组又讨论是否公开名单，有人觉得公开可以方便找朋友，林说报名号码不能因为这个理由就展示给所有人。负责人决定只公布活动人数，不公布个人联系方式，想认识其他参加者的人可以在现场自愿交流。王写出修改说明，先承认旧表容易造成误解，再解释新的选择。他没有简单说‘大家都想错了’，而是请两位第一次报名的人试填，看看是否还有不清楚的地方。结果一位读者不知道服务台在哪，他们又补上了楼层和开放时间。",
      translation: [
        "Nhóm đọc dùng mẫu đăng ký mới, có người thấy phải điền số điện thoại nên cho rằng hoạt động không còn chào đón người không có điện thoại. Vương phụ trách giải thích số dùng báo đổi địa điểm tạm, không bắt mỗi người sở hữu điện thoại; có thể để số người thân liên hệ được. Lâm nhắc nếu mẫu chỉ ghi ‘số di động’ thì hiểu vậy không lạ, không thể chỉ trách người tham gia. Vương kiểm tra thấy hướng dẫn quá ngắn, đổi thành ‘điện thoại liên hệ’, thêm người không có số phù hợp có thể đăng ký nhận thông báo giấy ở quầy. An hỏi vậy bỏ các thông tin khác không; Vương nói tên và ngày tham gia vẫn cần, chỉ đổi cách liên lạc chứ không hủy đăng ký. Nhóm bàn công khai danh sách để tìm bạn, Lâm nói lý do ấy không cho phép hiển thị số mọi người. Phụ trách quyết định chỉ công bố số người, không thông tin cá nhân; muốn kết bạn thì tự nguyện trao đổi tại chỗ. Vương thừa nhận mẫu cũ dễ hiểu sai trước khi giải thích lựa chọn mới, không bảo mọi người nghĩ sai mà nhờ hai người đăng ký lần đầu thử. Một người chưa biết quầy ở đâu, nhóm thêm tầng và giờ mở.",
        "The reading group adopts a new registration form. Seeing a required telephone field, someone concludes that people without mobile phones are no longer welcome. Registration organizer Wang explains that a number is for last-minute location updates, not a requirement to own a phone; a reachable family contact is acceptable. Lin observes that a field labelled mobile number naturally encourages that interpretation, so participants should not bear all the blame. Wang checks the brief instructions, changes the field to contact telephone, and adds a service-desk option for registering to receive paper notices. An asks whether other information is no longer needed. Wang clarifies that names and attendance dates remain required: the change concerns communication methods, not the entire registration process. The group considers publishing names to help people find friends. Lin notes that this does not justify displaying contact numbers. The organizer chooses to publish participant counts only, leaving voluntary introductions to the event itself. Wang's revision notice first acknowledges the old wording's ambiguity, then explains the choices. Instead of saying everybody misunderstood, he asks two first-time registrants to try the form. When one cannot locate the desk, the group adds its floor and opening hours.",
      ],
      objectives: [
        [
          "Dùng 并不是…而是… để sửa trọng tâm diễn giải.",
          "Use 并不是…而是… to repair an interpretation's focus.",
          "用并不是而是纠正理解焦点。",
        ],
        [
          "Thừa nhận phần diễn đạt gây hiểu nhầm rồi cung cấp lựa chọn cụ thể.",
          "Acknowledge confusing wording and offer specific alternatives.",
          "承认表达造成的误解并提供具体选择。",
        ],
      ],
      points: [
        point(
          [
            "Không phải A mà là B",
            "不是…而是… contrastive repair",
            "不是而是的纠正",
          ],
          [
            "并不是 A，而是 B phủ định cách hiểu A, thay bằng giải thích B. A và B phải cùng trả lời một vấn đề, như mục đích lấy số: không bắt sở hữu di động mà để báo thay đổi. Không dùng cách này để xóa mọi thông tin cũ: tên/ngày vẫn cần. 并 làm phủ định rõ hơn, không tự mang nghĩa giận dữ.",
            "并不是 A，而是 B rejects interpretation A and replaces it with B on the same issue: the number serves updates, not compulsory ownership. It does not erase all previous requirements; names and dates remain. 并 strengthens the denial without automatically expressing anger.",
            "并不是A而是B否定一种理解，改用同一问题的解释，如号码是为通知而非强制有手机。它不取消所有旧要求，姓名日期仍要填。并加强否定，不自动表达生气。",
          ],
          [
            [
              "并不是要求有手机，而是需要联系方式。",
              "Bìng bù shì yāoqiú yǒu shǒujī, érshì xūyào liánxì fāngshì.",
              "Không bắt có di động mà cần cách liên lạc.",
              "It requires a contact method, not owning a mobile.",
              "纠正同一目的的误解。",
            ],
            [
              "改变的是联系方式，不是全部登记。",
              "Gǎibiàn de shì liánxì fāngshì, bù shì quánbù dēngjì.",
              "Đổi cách liên lạc, không bỏ toàn bộ đăng ký.",
              "The contact method changes, not all registration.",
              "明确变更范围。",
            ],
          ],
        ),
        point(
          [
            "Nếu…thì sự hiểu đó cũng có lý",
            "Acknowledge a reasonable interpretation",
            "承认理解来源",
          ],
          [
            "如果只写手机号码，产生误解也不奇怪 nêu điều khiến hiểu nhầm có thể lý giải, không nói mọi hiểu nhầm đúng. 确实 thừa nhận quan sát đã kiểm tra; 仍 bảo lưu yêu cầu tiếp tục. 先承认…再解释… sắp việc sửa thông tin theo cách người nghe hiểu, thay vì quy lỗi chung.",
            "If the form says mobile number, confusion is understandable without making every interpretation correct. 确实 acknowledges a checked observation; 仍 preserves continuing requirements. 先承认…再解释… orders repair so the listener can understand rather than receive generalized blame.",
            "只写手机号码时产生误解可理解，不等于每种理解都正确。确实承认已核查情况，仍保留继续要求。先承认再解释让纠正易理解，而非笼统归责。",
          ],
          [
            [
              "说明确实太短，姓名仍然要填。",
              "Shuōmíng quèshí tài duǎn, xìngmíng réngrán yào tián.",
              "Hướng dẫn thật sự quá ngắn, vẫn phải điền tên.",
              "The instructions are too brief, but names remain required.",
              "承认缺点同时保留要求。",
            ],
            [
              "先承认旧表不清楚，再解释新选择。",
              "Xiān chéngrèn jiù biǎo bù qīngchu, zài jiěshì xīn xuǎnzé.",
              "Nhận mẫu cũ chưa rõ trước, rồi giải thích lựa chọn mới.",
              "Acknowledge the unclear old form before explaining alternatives.",
              "安排负责的澄清步骤。",
            ],
          ],
        ),
      ],
      vocabulary: vocab(
        "登记|dēngjì|đăng ký ghi nhận|register record|记录有关信息;联系电话|liánxì diànhuà|điện thoại liên hệ|contact telephone|可联系到人的号码;拥有|yōngyǒu|sở hữu|own|具有某物;注明|zhùmíng|ghi rõ|specify|写清有关事项;纸质|zhǐzhì|bằng giấy|paper-based|使用纸张的;误解|wùjiě|hiểu nhầm|misunderstanding|理解与原意不同;公开|gōngkāi|công khai|make public|向大家展示;展示|zhǎnshì|hiển thị|display|呈现给人看;自愿|zìyuàn|tự nguyện|voluntary|出于本人意愿;承认|chéngrèn|thừa nhận|acknowledge|认可已有事实;试填|shì tián|thử điền|trial form completion|尝试填写;确实|quèshí|thật sự|indeed|肯定核实情况;仍然|réngrán|vẫn|still|情况继续;楼层|lóucéng|tầng|floor|建筑层数位置",
      ),
      questions: [
        choice(
          "为什么需要联系电话？",
          ["通知临时地点变化", "证明所有人都有手机", "公开给所有陌生人"],
          "通知临时地点变化",
          "用途是联系，不是所有权证明或公开许可。",
        ),
        choice(
          "没有合适号码的人怎么办？",
          ["服务台登记纸质通知", "永远不能参加", "必须先买最新手机"],
          "服务台登记纸质通知",
          "修改说明提供非手机方式。",
        ),
        choice(
          "最后为什么再补楼层和时间？",
          ["试填者找不到服务台", "所有活动被取消", "没有人需要纸质通知"],
          "试填者找不到服务台",
          "实际试用发现新障碍，从而补充具体信息。",
        ),
        choice(
          "哪句正确替换联系方式目的的误解？",
          [
            "并不是要求有手机，而是需要联系方法。",
            "不需要任何登记，也不需要姓名。",
            "公开人数，就是公开所有号码。",
          ],
          "并不是要求有手机，而是需要联系方法。",
          "不是而是围绕同一问题作纠正，不扩大范围。",
        ),
        choice(
          "承认旧表太短会取消姓名要求吗？",
          ["不会，姓名仍需要", "会，所有信息都取消", "会，所有规则永久失效"],
          "不会，姓名仍需要",
          "一个问题的承认不等于取消其他要求。",
        ),
        choice(
          "哪种澄清更符合文章？",
          [
            "承认易误解再说明选择",
            "只说参加者全都错了",
            "不检查表格但责怪读者",
          ],
          "承认易误解再说明选择",
          "负责地检查表达和试用，不一概归责。",
        ),
        typing(
          "补全：并不是要求有手机，___需要联系方式。输入替换解释的连接词。",
          "而是",
          "不是而是把错误理解替换成实际目的。",
        ),
      ],
      pronunciation: [
        pron("并不是；而是", "bìng bù shì; érshì", [
          "Đọc A/B hai vế rõ, không giọng trách người. 不 trước shì thanh bốn thường thành bú khi nối, dù ghi bù bản điệu.",
          "Keep the two interpretations distinct without an accusatory delivery. 不 before fourth-tone shì commonly becomes bú in connected speech, despite citation bù.",
          "两种理解分清，不用指责语气；不是标bù shì，连读不在四声前常为bú。",
        ]),
        pron("联系方式；纸质通知", "liánxì fāngshì; zhǐzhì tōngzhī", [
          "纸/质 có cùng nhóm âm đầu nhưng thanh ba/bốn khác; giữ rõ để không trôi thành một âm. Dừng sau cách liên lạc trước chỉ dẫn giấy.",
          "纸 and 质 share an initial group but differ in tone; preserve both syllables. Pause between the contact method and paper-notice instructions.",
          "纸质两音声母组相同但三四声不同，保留音节；联系方式与纸质指示间短停。",
        ]),
      ],
      tasks: [
        task(
          "writing",
          [
            "Viết sửa thông báo gây hiểu nhầm, thừa nhận điểm thiếu, giải thích mục đích và lựa chọn không di động.",
            "Correct a confusing notice by acknowledging the gap, explaining the purpose and giving a non-mobile alternative.",
            "纠正易误解通知，承认缺项、说明目的及非手机选择。",
          ],
          "旧报名表只写手机号码，确实容易让人以为没有手机就不能参加，我们为说明不清楚作出修改。并不是要求每个人拥有手机，而是需要临时通知变化。可以留自己能联系到的家人号码，没有合适号码的人也能在一楼服务台登记纸质通知。姓名与日期仍要填，个人号码不公开。请先看楼层和开放时间，有疑问告诉工作人员，我们会继续改进。",
          [
            "Đủ mục đích, thay thế và yêu cầu còn giữ; không trách chung.",
            "Include purpose, alternatives and retained requirements without generalized blame.",
            "目的替代与保留要求完整，不笼统归责。",
          ],
          [
            "Dùng 并不是而是 và 仍明确范围, không mâu thuẫn lựa chọn.",
            "Use 并不是而是 and 仍 for scope without contradictory alternatives.",
            "否定替换与仍的范围清楚，选择不矛盾。",
          ],
        ),
        task(
          "speaking",
          [
            "Trả lời người lo không có di động sẽ bị loại và hướng dẫn cách đăng ký.",
            "Respond to someone fearing exclusion without a phone and guide registration.",
            "回应无手机者担忧，并具体指导登记。",
          ],
          "你看到手机号码这一项会这样想，我理解，旧说明确实太短。活动并不是只欢迎有手机的人，而是需要一个通知办法。你可以留能联系到的家人电话，也可以到一楼服务台登记纸质通知，开放时间写在这里。姓名和日期仍要填，但号码不会公开。我们请新参加者试填，也欢迎你说哪里还不清楚。",
          [
            "Công nhận lo ngại và cung cấp bước tiếp đủ rõ để làm.",
            "Acknowledge the concern and give actionable next steps.",
            "认可担忧，下一步足够具体可执行。",
          ],
          [
            "Giữ phủ định mục đích và phạm vi yêu cầu khác biệt, nói tôn trọng.",
            "Distinguish corrected purpose from remaining requirements and speak respectfully.",
            "区分纠正目的与保留要求，表达尊重。",
          ],
        ),
      ],
      review: [
        [
          "Nhớ lại ba phần không đổi sau sửa mẫu.",
          "Recall three aspects retained after the form revision.",
          "回忆修改后仍保留的三项内容。",
        ],
        [
          "Đổi hiểu nhầm về di động thành hiểu nhầm về thời gian rồi viết sửa có giới hạn.",
          "Replace the phone misunderstanding with a time misunderstanding and repair it within scope.",
          "把手机误解换为时间误解，有限度地澄清。",
        ],
      ],
    },
    {
      title: [
        "Hai việc đồng thời hay từng bước?",
        "Two simultaneous tasks or ordered steps?",
        "同时进行还是分步处理",
      ],
      text: "林月在餐厅做短期兼职，第一天负责接电话和记录预约。她一边听客人说话，一边在电脑上查空位，觉得这样可以省时间。客人说想订星期五晚上六点半的四人桌，林却把日期记成星期四。幸好同事在结束前请她重复确认，客人马上纠正了。经理没有要求她从此只能做一件事，而是说，熟悉的简单任务可以同时做，重要信息必须先听清，再输入，最后读回给客人确认。下午电话较多，林先在纸上记人数、日期和时间，再查座位；查不到时说明需要稍等，而不假装已经确认。安来接她下班，看到她正在一边整理桌面一边和同事聊天，问这是不是也容易出错。林说，两种事情对注意力的要求不一样，聊天内容不涉及预约，整理结束还会检查；不能把一次错误变成任何同时活动都危险的结论。她把当天的方法写进笔记：接电话时先问清关键项，同一信息重复确认，不确定就停下来查。第二天经理让她带新同事练习，她没有说‘越快越好’，而是先示范完整流程，再逐渐加快。她发现，能否同时做要看任务难度和后果，省下几秒不值得换来错误预约。",
      translation: [
        "Lâm làm thêm ngắn hạn ở nhà hàng, ngày đầu nhận điện thoại và ghi đặt bàn. Cô vừa nghe khách vừa tra ghế trống trên máy để tiết kiệm giờ. Khách đặt bàn bốn người tối thứ sáu 6:30, cô ghi nhầm thứ năm. May đồng nghiệp nhờ nhắc lại trước khi kết thúc, khách sửa ngay. Quản lý không cấm từ đó chỉ làm một việc; việc đơn giản quen có thể cùng làm, nhưng thông tin quan trọng phải nghe rõ trước, nhập sau, cuối đọc lại xác nhận. Chiều nhiều cuộc gọi, Lâm ghi số người, ngày, giờ lên giấy trước khi tra; chưa thấy ghế thì xin chờ chứ không giả vờ đã xác nhận. An đón tan ca, thấy cô vừa dọn bàn vừa trò chuyện, hỏi cũng dễ sai không. Cô nói hai việc cần mức chú ý khác, chuyện không liên quan đặt bàn và dọn xong vẫn kiểm tra; không được biến một lỗi thành mọi hoạt động đồng thời đều nguy hiểm. Cô ghi cách làm: hỏi rõ mục chính, xác nhận cùng thông tin, chưa chắc dừng tra. Ngày sau quản lý nhờ hướng dẫn người mới; cô không nói càng nhanh càng tốt mà làm mẫu đủ quy trình rồi tăng nhịp. Khả năng cùng làm tùy độ khó và hậu quả, tiết kiệm vài giây không đáng đổi đặt sai.",
        "Lin starts short-term restaurant work, taking calls and booking reservations. On her first day she listens while checking availability on the computer, hoping to save time. A customer requests a table for four at 6:30 on Friday, but Lin records Thursday. Fortunately a colleague asks her to read the details back, and the customer corrects them before the call ends. The manager does not prohibit all simultaneous work. Familiar simple tasks may overlap, but critical details should be heard clearly, entered, then read back for confirmation. During the busy afternoon Lin records party size, date and time on paper before checking tables; when availability is unclear, she asks the caller to wait rather than pretending it is confirmed. An collects her after work and wonders whether chatting while tidying is also risky. She explains that attention demands differ, the conversation is unrelated to bookings and tidying will be checked afterward. One error does not prove all simultaneous activities unsafe. Her notes specify asking for key details, reconfirming the same information and pausing to check uncertainty. Asked to train a newcomer the next day, she demonstrates the entire process before gradually increasing speed. Task difficulty and consequences determine whether overlap is sensible; a few seconds saved do not justify a wrong reservation.",
      ],
      objectives: [
        [
          "Dùng 一边…一边… cho hành động đồng thời, 先…再… cho quy trình.",
          "Use 一边…一边… for overlap and 先…再… for a sequence.",
          "用一边一边说同时，用先再说步骤。",
        ],
        [
          "Giải thích quy trình kiểm tra theo hậu quả, không khái quát từ một lỗi.",
          "Explain consequence-based checks without generalizing from one error.",
          "按后果说明核查流程，不从一次错误全面概括。",
        ],
      ],
      points: [
        point(
          [
            "Đồng thời có cùng chủ thể",
            "Simultaneous actions with one actor",
            "同一主体的同时动作",
          ],
          [
            "一边 A，一边 B biểu đạt một chủ thể làm hai hành động đồng thời trong mẫu này. ‘Vừa nghe vừa tra’ khác ‘nghe rồi tra’ theo 先再. Câu mô tả đồng thời không tự đánh giá cách ấy hiệu quả hoặc an toàn. Khi nhiều chủ thể, nên nêu rõ ai làm việc nào thay vì bỏ chủ ngữ làm người nghe lẫn.",
            "一边 A，一边 B here describes one actor doing two actions together, unlike listening then checking with 先再. Simultaneity alone does not mean efficiency or safety. For different actors, state who does what rather than omitting subjects ambiguously.",
            "本课一边A一边B说明同一人同时做两个动作，区别于先听再查。句式不自动评价同时做有效安全；多人时明确谁做什么，避免省主语产生混淆。",
          ],
          [
            [
              "她一边听电话，一边查空位。",
              "Tā yībiān tīng diànhuà, yībiān chá kōngwèi.",
              "Cô vừa nghe điện thoại vừa tra chỗ.",
              "She listens to the caller while checking seats.",
              "两动作在时间上重合。",
            ],
            [
              "她先听清，再输入信息。",
              "Tā xiān tīng qīng, zài shūrù xìnxī.",
              "Cô nghe rõ trước rồi nhập thông tin.",
              "She hears clearly before entering information.",
              "改为先后步骤。",
            ],
          ],
        ),
        point(
          [
            "Đừng làm thông tin chưa chắc thành xác nhận",
            "Do not pretend uncertainty is confirmation",
            "未确定不当确认",
          ],
          [
            "还没确认 báo chưa đạt trạng thái xác nhận, 不假装… đưa cách xử lý trung thực. 不能把一次错误变成… giới hạn suy rộng, không phủ nhận lỗi đã xảy ra. 要看… phụ thuộc tiêu chí như độ khó/hậu quả; không có kết luận ‘càng nhanh luôn càng tốt’.",
            "还没确认 reports confirmation not yet reached; 不假装… gives an honest response. 不能把一次错误变成… limits extrapolation without denying the error. 要看… makes evaluation depend on difficulty and consequences, not an always-faster-is-better claim.",
            "还没确认说明确认未完成，不假装表示如实处理。不能把一次错误变成普遍结论限制推论，不否认错误。要看指出判断依赖难度与后果，不能一概越快越好。",
          ],
          [
            [
              "还没确认，请稍等，我再查一下。",
              "Hái méi quèrèn, qǐng shāo děng, wǒ zài chá yīxià.",
              "Chưa xác nhận, xin chờ tôi tra lại.",
              "It is not confirmed; please wait while I recheck.",
              "说明状态并给出下一步。",
            ],
            [
              "能否同时做，要看任务难度。",
              "Néng fǒu tóngshí zuò, yào kàn rènwu nándù.",
              "Có làm cùng được không tùy độ khó việc.",
              "Whether tasks can overlap depends on difficulty.",
              "以具体条件限制判断。",
            ],
          ],
        ),
      ],
      vocabulary: vocab(
        "兼职|jiānzhí|làm thêm|part-time work|非主要的工作;预约|yùyuē|đặt hẹn|reservation|提前安排时间位置;空位|kōngwèi|chỗ trống|available seat|尚未占用的位置;重复|chóngfù|lặp lại|repeat|再次做或说;输入|shūrù|nhập|enter input|把信息录入;读回|dú huí|đọc lại cho xác nhận|read back|把记录内容读给对方;稍等|shāo děng|chờ chút|wait a moment|短暂等待;假装|jiǎzhuāng|giả vờ|pretend|表现与实际不同;注意力|zhùyìlì|sự chú ý|attention|集中意识的能力;关键项|guānjiànxiàng|mục then chốt|key field|重要的信息项;逐渐|zhújiàn|dần dần|gradually|一步步变化;难度|nándù|độ khó|difficulty|完成的困难程度;后果|hòuguǒ|hậu quả|consequence|事情产生的结果;流程|liúchéng|quy trình|procedure|处理的步骤",
      ),
      questions: [
        choice(
          "林把哪个信息记错了？",
          ["星期五记成星期四", "四人记成四十人", "六点半记成早上六点"],
          "星期五记成星期四",
          "日期错误由读回确认及时发现。",
        ),
        choice(
          "错误怎样被发现？",
          ["结束前读回给客人", "月底看账单", "客人到错误日期才发现"],
          "结束前读回给客人",
          "同事提醒确认，客户在电话中纠正。",
        ),
        choice(
          "经理对同时做事的看法是什么？",
          ["看任务，关键项分步核查", "任何同时活动都禁止", "越快越好不需核查"],
          "看任务，关键项分步核查",
          "区分熟悉简单活动与关键预约内容。",
        ),
        choice(
          "哪句只表示时间重合，不保证效果？",
          ["一边听，一边查。", "先听，再查。", "查完以后再听。"],
          "一边听，一边查。",
          "一边一边说明同时，另两句为先后。",
        ),
        choice(
          "不确定空位时怎样说符合原文？",
          [
            "还没确认，请稍等。",
            "已经确认，虽然我没查。",
            "肯定有位，请不要问日期。",
          ],
          "还没确认，请稍等。",
          "如实说明未确认并提供核查步骤。",
        ),
        choice(
          "从一次错误能合理得出什么？",
          [
            "这种流程需要改进",
            "所有同时活动永远危险",
            "所有餐厅员工都不用培训",
          ],
          "这种流程需要改进",
          "可以修正具体流程，不能无限推广到所有任务或人。",
        ),
        typing(
          "补全：她一边接电话，___查空位。输入重复的同时标记。",
          "一边",
          "一边一边表示同一主体的两项同时动作。",
        ),
      ],
      pronunciation: [
        pron("一边听，一边查", "yībiān tīng, yībiān chá", [
          "Pinyin ghi yībiān; 一 trước thanh một biān khi nối thường yì. Giữ nhịp song song để người nghe nhận hai hành động, không đọc thành hai bước sau trước.",
          "Citation yībiān commonly becomes yìbiān before first-tone biān in connected speech. Use parallel grouping to signal overlap rather than a sequential list.",
          "一边标本调yībiān，连读一在一声前常为yì；平行分组表示同时，不读成先后清单。",
        ]),
        pron(
          "先听清，再输入，最后读回",
          "xiān tīng qīng, zài shūrù, zuìhòu dú huí",
          [
            "Dừng ngắn sau từng bước và giữ 先/再/最后 rõ. Khi đọc giờ hẹn, tách ngày với giờ để tránh bỏ mất mốc.",
            "Pause between stages and keep 先/再/最后 audible. Separate day and time when reading a reservation so neither detail disappears.",
            "步骤间短停，先再最后清楚；读预约时分清日期与时间，避免漏项。",
          ],
        ),
      ],
      tasks: [
        task(
          "writing",
          [
            "Soạn quy trình nhận đặt bàn phân biệt việc có thể đồng thời và thông tin cần nghe-nhập-đọc lại.",
            "Write a reservation procedure distinguishing safe overlap from listen-enter-read-back details.",
            "写预约流程，区分可同时做的事与需听输入读回的关键项。",
          ],
          "接预约电话时，先问清人数、日期和时间，再把信息输入电脑，最后读回给客人确认。不要一边听关键项一边急着查空位，以免把日期记错。查不到时说明还没确认，请客人稍等，而不是假装有位。熟悉的简单任务可以同时做，但要看难度与后果。带新人时先示范完整流程，再逐渐加快，不能只要求越快越好。",
          [
            "Quy trình thực hiện được, có xử lý chưa chắc và kiểm tra lỗi.",
            "Make the procedure actionable with uncertainty handling and error checks.",
            "流程可执行，有未确定处理与核错。",
          ],
          [
            "Phân biệt 一边一边 và 先再, tránh kết luận toàn thể từ một lỗi.",
            "Distinguish overlap from sequence and avoid universal inference from one error.",
            "区分同时先后，不从一次错误推全面结论。",
          ],
        ),
        task(
          "speaking",
          [
            "Hướng dẫn người mới nhận một cuộc gọi đặt bàn và kiểm tra lại ngày giờ.",
            "Guide a newcomer through a booking call and reconfirm the date and time.",
            "指导新人接预约电话，并核对日期时间。",
          ],
          "我们先听清，不用急着同时查座位。客人说星期五晚上六点半，四个人，请把这三项记下，再输入。输入后读回：您要订星期五六点半的四人桌，对吗？如果还没查到空位，就请对方稍等。熟练以后有些简单动作可以一起做，但关键内容仍要确认。省几秒不值得换来错误预约，我先示范，你再试一次。",
          [
            "Làm mẫu đầy đủ bước và có câu xác nhận thực tế.",
            "Model the full sequence with a realistic confirmation question.",
            "步骤示范完整，有实际确认问句。",
          ],
          [
            "Đọc ngày giờ rõ, dùng trạng thái 还没 thay vì nhận định chắc chưa kiểm tra.",
            "Make date/time clear and use 还没 for unverified status.",
            "日期时间清楚，未核实用还没而非确定判断。",
          ],
        ),
      ],
      review: [
        [
          "Nhớ ba mục đặt bàn và ba bước kiểm tra không nhìn mẫu.",
          "Recall three booking fields and three checks without the model.",
          "不看范例回忆三项预约信息与三步检查。",
        ],
        [
          "So sánh hai việc có thể vừa làm và hai việc cần thứ tự, nói điều kiện.",
          "Compare an overlap pair with an ordered pair and state the conditions.",
          "比较可同时与需分步两组任务，说明条件。",
        ],
      ],
    },
    {
      title: [
        "Diễn đạt xu hướng mà chưa khẳng định nguyên nhân",
        "Describe trends without asserting causes",
        "描述趋势而不直接断言原因",
      ],
      text: "安开始记录自己的中文练习，每周选一段相似长度的录音，先听一遍，再回答三个问题。第一个星期他只答对一个，第三个星期答对两个，第五个星期三个都答对了。他高兴地告诉林月，自己听得越来越好了，只要每天多听，就一定能听懂所有内容。林提醒他，这几段是熟悉的生活话题，不能等同于所有中文；答案增加说明这类任务进步了，不一定证明每项听力都提高。安觉得有道理，另找一段陌生话题，发现能听清声音，却不懂几个关键词。他把记录改为‘生活话题理解有所改善，陌生主题仍需词汇帮助’。两人又讨论练习时间，林说越着急越容易漏信息，所以要留出检查时间。安发现自己晚上太累时，即使多听几遍也不一定答得更好，便把新任务放到精神较好的时候，晚间只做简短复习。他没有因此认定晚上练习对每个人都无用，而是说明自己的情况。下个月，他准备保留相似任务观察变化，再加入不同话题，比较哪些能力转移了、哪些还没转移。林说，趋势可以鼓励人，但记录条件比只写一个高分更能帮助选择下一步。",
      translation: [
        "An ghi việc luyện Trung, mỗi tuần chọn một đoạn ghi âm độ dài tương tự, nghe một lượt và trả lời ba câu. Tuần đầu đúng một, tuần ba đúng hai, tuần năm đúng cả ba. Anh vui nói nghe ngày càng tốt, cứ nghe nhiều mỗi ngày chắc sẽ hiểu mọi nội dung. Lâm nhắc các đoạn là chủ đề đời sống quen, không đại diện toàn bộ Trung; tăng đáp án đúng cho thấy loại nhiệm vụ này tiến bộ, chưa chứng minh mọi mặt nghe tăng. An tìm đoạn chủ đề lạ, thấy nghe rõ âm nhưng không hiểu vài từ khóa, nên sửa nhật ký: hiểu đời sống cải thiện, chủ đề lạ vẫn cần từ vựng. Bàn thời gian luyện, Lâm nói càng vội càng bỏ thông tin, cần giờ kiểm tra. An thấy tối quá mệt, nghe thêm chưa chắc tốt hơn, nên để nhiệm vụ mới lúc tỉnh, tối chỉ ôn ngắn. Anh không kết luận tối vô ích cho mọi người, chỉ nêu tình trạng mình. Tháng tới anh giữ nhiệm vụ tương tự để quan sát thay đổi, thêm chủ đề khác xem kỹ năng nào chuyển được. Lâm nói xu hướng khích lệ, nhưng ghi điều kiện giúp chọn bước tiếp hơn chỉ một điểm cao.",
        "An begins tracking Chinese practice. Each week he chooses a recording of comparable length, listens once and answers three questions. He gets one right in week one, two in week three and all three in week five. Excited, he declares his listening increasingly strong and says more daily listening must eventually make all content understandable. Lin points out that the recordings cover familiar everyday topics, not all Chinese. More correct answers show progress on that task type, not necessarily every aspect of listening. An tries an unfamiliar topic: sounds are audible, but several key words are unknown. He revises the note to improving everyday comprehension with continuing vocabulary needs for unfamiliar themes. Discussing timing, Lin says greater haste can mean more missed information, so checks need time. An notices that extra repetitions when tired at night do not necessarily improve his answers. He moves new tasks to more alert periods and keeps evening review brief. He describes his own pattern without claiming evening practice useless for everyone. Next month he will preserve comparable tasks while adding topics to see which abilities transfer. Lin says trends encourage, but recorded conditions support next-step choices better than one high score.",
      ],
      objectives: [
        [
          "Mô tả thay đổi theo thời gian bằng 越来越 và quan hệ 越…越….",
          "Describe change over time with 越来越 and linked degrees with 越…越….",
          "用越来越说时间变化，用越越说程度关联。",
        ],
        [
          "Giới hạn kết luận theo loại nhiệm vụ và điều kiện quan sát.",
          "Limit conclusions by task type and observed conditions.",
          "按任务类型和观察条件限制结论。",
        ],
      ],
      points: [
        point(
          [
            "Xu hướng và hai mức liên hệ",
            "Trends versus linked degrees",
            "越来越与越越",
          ],
          [
            "越来越 + tính từ/khả năng thường nêu biến đổi theo thời gian: 听得越来越好. 越 A 越 B liên hệ hai mức: 越着急越容易漏信息. Câu sau không tự là thí nghiệm chứng minh nguyên nhân; cần giới hạn ai, việc gì và điều kiện. Không dùng 越来越 thay cả hai vế của quan hệ.",
            "越来越 plus a quality often marks development over time. 越 A 越 B links degrees, such as more haste and more omissions. That wording is not by itself an experiment proving causality; specify whose task and conditions. 越来越 does not replace both halves of a linked-degree construction.",
            "越来越通常说明随时间变化，越A越B联系两种程度。越着急越漏信息不是句式本身证明的实验因果，应限定对象任务条件。越来越不能代替越越的两个分句。",
          ],
          [
            [
              "生活话题听得越来越好了。",
              "Shēnghuó huàtí tīng de yuè lái yuè hǎo le.",
              "Nghe chủ đề đời sống ngày càng tốt.",
              "Everyday-topic listening is improving.",
              "限定提高的任务范围。",
            ],
            [
              "越着急，越容易漏信息。",
              "Yuè zháojí, yuè róngyì lòu xìnxī.",
              "Càng vội càng dễ bỏ thông tin.",
              "More haste makes missing information easier.",
              "描述本情境的程度关系。",
            ],
          ],
        ),
        point(
          [
            "有所 và 不一定",
            "Some improvement and non-necessity",
            "有所与不一定",
          ],
          [
            "有所改善 diễn đạt đã cải thiện nhưng không nói cải thiện toàn bộ hoặc hoàn hảo. 不一定 phủ định ‘chắc chắn’, khác 一定不 phủ định chắc chắn xảy ra. 熟悉任务有进步 chưa đủ để khẳng định chuyển sang mọi chủ đề. 仍需 nêu hỗ trợ còn cần, không xóa phần thành công.",
            "有所改善 claims some improvement without total or perfect mastery. 不一定 rejects certainty, unlike 一定不 meaning definitely not. Familiar-task gains do not prove transfer to every topic. 仍需 identifies continuing support needs without erasing success.",
            "有所改善表示一定程度改进，不说全部或完美。不一定否定必然，一定不则断言不发生。熟悉任务进步不足以证明适用于所有话题；仍需说明继续需要的支持，不否认成功。",
          ],
          [
            [
              "答案增加，不一定说明全部能力提高。",
              "Dá'àn zēngjiā, bù yīdìng shuōmíng quánbù nénglì tígāo.",
              "Đáp án tăng chưa chắc mọi khả năng tăng.",
              "More correct answers do not necessarily show all abilities improved.",
              "保留解释范围。",
            ],
            [
              "理解有所改善，仍需词汇帮助。",
              "Lǐjiě yǒu suǒ gǎishàn, réng xū cíhuì bāngzhù.",
              "Hiểu có cải thiện, vẫn cần từ vựng hỗ trợ.",
              "Understanding has improved but still needs vocabulary support.",
              "同时报告进步与需求。",
            ],
          ],
        ),
      ],
      vocabulary: vocab(
        "记录|jìlù|ghi lại|record|保存变化信息;相似|xiāngsì|tương tự|similar|部分特征接近;陌生|mòshēng|xa lạ|unfamiliar|不熟悉;关键词|guānjiàncí|từ khóa|key word|理解的重要词;趋势|qūshì|xu hướng|trend|变化的方向;有所|yǒu suǒ|có phần|to some extent|在一定范围有;改善|gǎishàn|cải thiện|improve|使情况更好;漏|lòu|bỏ sót|miss omit|没有注意到;精神|jīngshén|tinh thần tỉnh táo|alertness spirit|注意精力状况;简短|jiǎnduǎn|ngắn|brief|篇幅不长;转移|zhuǎnyí|chuyển sang|transfer|从一处用于另一处;条件|tiáojiàn|điều kiện|condition|影响事情的因素;鼓励|gǔlì|khích lệ|encourage|增强行动信心;能力|nénglì|khả năng|ability|完成任务的本领",
      ),
      questions: [
        choice(
          "三次记录的正确数怎样变化？",
          ["一、二、三", "三、二、一", "每次都是三个"],
          "一、二、三",
          "相似生活任务的回答逐步改善。",
        ),
        choice(
          "陌生录音的困难是什么？",
          ["听清声音却不懂关键词", "根本没有任何声音", "所有题目已经看过答案"],
          "听清声音却不懂关键词",
          "辨听与词义理解不是相同能力。",
        ),
        choice(
          "安怎样调整晚上练习？",
          [
            "新任务换到较清醒时，晚上短复习",
            "宣布所有人晚上都不能练",
            "只增加疲劳时的次数",
          ],
          "新任务换到较清醒时，晚上短复习",
          "他根据自己状态调整而非普遍禁令。",
        ),
        choice(
          "哪句说明随时间变化？",
          ["生活话题听得越来越好。", "越着急越容易漏。", "昨天已经把书还了。"],
          "生活话题听得越来越好。",
          "越来越描述逐渐变化，越越为程度联系。",
        ),
        choice(
          "‘不一定提高’等于‘一定不提高’吗？",
          [
            "不等，前者只否定必然",
            "相等，都证明没有提高",
            "相等，都表示全部提高",
          ],
          "不等，前者只否定必然",
          "否定作用范围不同。",
        ),
        choice(
          "哪种记录更支持选下一步？",
          [
            "分数、题型与条件都记",
            "只记最高分且说全部会了",
            "删除陌生话题的困难",
          ],
          "分数、题型与条件都记",
          "范围条件帮助判断转移与支持需求。",
        ),
        typing(
          "补全：生活话题理解___改善，陌生话题仍需帮助。输入表示部分程度的词。",
          "有所",
          "有所保留进步幅度限制，未宣称完全掌握。",
        ),
      ],
      pronunciation: [
        pron(
          "越来越好；越着急越容易漏",
          "yuè lái yuè hǎo; yuè zháojí yuè róngyì lòu",
          [
            "Đọc 越来越 như một nhóm xu hướng; với 越…越… làm rõ hai vế để người nghe nhận quan hệ. 急 ở đây jí, 着急 đọc zháojí.",
            "Group 越来越 as a trend phrase; keep the two linked 越 clauses distinct. 着急 is zháojí here, not particle zhe.",
            "越来越连成趋势组，越越两分句分清；着急读zháojí，不是助词zhe。",
          ],
        ),
        pron("不一定；一定不", "bù yīdìng; yīdìng bù", [
          "Nhấn ranh giới nghĩa khác nhau, giữ thứ tự từ. Ghi 一 yī theo bản điệu; khi nối trước dìng thường nghe yí, 不 có biến điệu tùy âm kế tiếp.",
          "Make the different word order audible. 一 is citation yī and commonly yí before dìng in connected speech; 不 sandhi depends on the following tone.",
          "两种词序读清，意义不同；一标yī，四声定前连读常yí，“不”的变调取决于后面音节。",
        ]),
      ],
      tasks: [
        task(
          "writing",
          [
            "Viết bản theo dõi học có xu hướng, loại nhiệm vụ, khó khăn còn lại và kế hoạch kiểm tra chuyển kỹ năng.",
            "Write a learning record with trend, task type, remaining difficulty and a transfer check.",
            "写学习记录，包含趋势、任务类型、余下困难及能力转移核查。",
          ],
          "五周内，相似长度的生活录音答对数从一个变成三个，这类理解有所改善。但陌生话题仍有关键词不懂，不能说所有听力都提高了。我发现越着急越容易漏信息，晚上太累时多听也不一定更好。因此新任务放在清醒时，晚间简短复习。下月保留相似任务，同时加入不同主题，记录条件与错误，看看哪些能力已经转移。",
          [
            "Xu hướng có phạm vi, ghi điều kiện và thử tiếp chứ không báo thành thạo.",
            "Scope the trend, record conditions and propose checks without claiming mastery.",
            "趋势有范围，记录条件并提出核查，不宣称掌握。",
          ],
          [
            "Phân biệt 越来越/越越 và 不一定/一定不.",
            "Distinguish the two 越 patterns and the scope of 不一定 versus 一定不.",
            "区分两种越结构及不同否定范围。",
          ],
        ),
        task(
          "speaking",
          [
            "Báo tiến bộ cho bạn, đưa một minh chứng và một giới hạn, hỏi hỗ trợ chủ đề lạ.",
            "Report progress with evidence and a limitation, then ask for unfamiliar-topic support.",
            "用证据和限制报告进步，并请求陌生话题帮助。",
          ],
          "我这几周生活话题听得越来越好了，相似录音三个问题从答对一个进步到三个。不过这不一定说明所有内容都能听懂，换成陌生主题时，我仍不懂几个关键词。越着急越容易漏，我打算留时间检查。你能帮我选一个新主题吗？我们先解释关键词，再做题，记录哪些困难消失了，哪些还需要练，不只比较最高分。",
          [
            "Đưa chứng cứ có mốc, giới hạn và yêu cầu hỗ trợ cụ thể.",
            "Give dated evidence, a limit and a specific support request.",
            "有时间证据、限制与具体帮助请求。",
          ],
          [
            "Không đổi tiến bộ một loại nhiệm vụ thành mọi khả năng; ngắt theo đối chiếu.",
            "Avoid turning task-specific improvement into universal ability; pause by contrast.",
            "不把任务进步变为全能力，按对比停顿。",
          ],
        ),
      ],
      review: [
        [
          "Nhớ khác biệt 不一定 và 一定不 rồi viết hai câu khác nghĩa.",
          "Recall the negation scopes and write two contrasting meanings.",
          "回忆否定范围，写两句不同含义。",
        ],
        [
          "Chuyển xu hướng điểm thành câu có loại nhiệm vụ và điều kiện.",
          "Turn a score trend into a statement with task type and conditions.",
          "把分数趋势写成有任务类型与条件的陈述。",
        ],
      ],
    },
    {
      title: [
        "Thêm lợi ích nhưng không hứa quá mức",
        "Add benefits without overpromising",
        "补充优点而不过度承诺",
      ],
      text: "社区中心准备办一个周末修理小课堂，教居民检查自行车的小问题。王写宣传说明时说，参加者不但能学会换车胎，而且以后任何故障都能自己解决。负责课程的老师请他改一下，说明这次只教基础检查和更换外胎，复杂的问题仍要找专业人员，不能把两个小时的练习写成全部技术掌握。林月建议突出实际安排：课堂不但有示范，而且每组有练习时间，甚至可以带自己的车来检查适不适合练习。不过工具数量有限，需要提前报名；如果车有复杂损坏，老师会说明为什么不在本课处理。安问，说明能不能写‘一定省很多钱’。老师说，是否省钱取决于以后遇到什么问题，这次无法保证金额，可以说了解小问题有助于判断下一步。王修改后，把学习范围、工具限制、报名方法和不处理的情况都写清楚，不再只列好处。开课当天，一位居民以为电动车也能修，王没有责怪他，而是指出课程对象是普通自行车，并给他相关服务台的信息。课后，小组收集参加者意见，有人认为示范很清楚，也有人觉得练习时间短。王保留了两种意见，写下一次可以增加练习时间的建议，没有把少数赞扬当成所有人的满意。",
      translation: [
        "Trung tâm cộng đồng tổ chức lớp sửa xe cuối tuần, dạy kiểm tra vấn đề nhỏ ở xe đạp. Vương viết quảng bá rằng người dự không chỉ biết thay lốp mà sau này tự giải quyết mọi hỏng hóc. Thầy yêu cầu sửa: hai giờ chỉ dạy kiểm tra cơ bản và thay lốp ngoài, lỗi phức tạp vẫn cần chuyên môn, không thành nắm hết kỹ thuật. Lâm gợi ý lợi ích thật: không chỉ có làm mẫu mà mỗi nhóm có giờ thực hành, thậm chí mang xe mình xem có phù hợp luyện không. Tuy nhiên dụng cụ ít nên đăng ký trước; hỏng phức tạp thầy giải thích vì sao ngoài phạm vi. An hỏi có viết chắc tiết kiệm nhiều tiền không; thầy nói tùy vấn đề sau này, không bảo đảm số tiền, chỉ nói hiểu lỗi nhỏ giúp chọn bước tiếp. Vương sửa đủ phạm vi, giới hạn dụng cụ, cách đăng ký và trường hợp không xử lý, không chỉ kể lợi. Ngày học một cư dân tưởng sửa xe điện được; Vương không trách mà chỉ rõ đối tượng xe đạp thường, đưa thông tin quầy liên quan. Sau học có người khen mẫu rõ, có người thấy thực hành ngắn. Vương giữ cả hai ý và đề nghị tăng giờ luyện, không coi ít lời khen là mọi người hài lòng.",
        "The community center plans a weekend bicycle-repair class teaching residents to inspect small problems. Wang's advertisement claims participants will not only learn to change a tire but solve any future fault themselves. The teacher requests a revision: the two-hour class covers basic inspection and replacing an outer tire, while complex faults still need professional help. Practice is not complete technical mastery. Lin proposes genuine benefits: demonstrations, group practice time and even bringing one's own bike to check whether it is suitable for the exercise. Tools are limited, however, so advance registration is needed. Complex damage will be explained as outside the lesson. An asks whether they can promise substantial savings. The teacher says savings depend on future problems and no amount can be guaranteed; recognizing small issues may instead help choose the next action. Wang revises the learning scope, tool limits, sign-up method and excluded cases, rather than listing benefits alone. When a resident arrives expecting electric-bike repairs, he explains the ordinary-bicycle scope without blame and supplies relevant service information. Feedback includes clear demonstrations and insufficient practice time. Wang retains both views and recommends more practice next time, not treating a few compliments as universal satisfaction.",
      ],
      objectives: [
        [
          "Dùng 不但…而且… và 甚至 thêm ý có cùng phạm vi.",
          "Use 不但…而且… and 甚至 to add claims within one scope.",
          "用不但而且甚至添加同一范围内的信息。",
        ],
        [
          "Giới thiệu ưu điểm đi cùng điều kiện và kết quả chưa bảo đảm.",
          "Present benefits with conditions and unguaranteed outcomes.",
          "介绍优点时保留条件与未保证结果。",
        ],
      ],
      points: [
        point(
          [
            "Bổ sung và tăng mức",
            "Addition and stronger emphasis",
            "补充与递进",
          ],
          [
            "不但 A，而且 B cộng hai ý liên quan; 甚至 C đưa ý tăng mức người nghe có thể ít ngờ. Các ý phải có căn cứ, không dùng cấu trúc tăng cấp để biến thực hành hai giờ thành mọi kỹ thuật. Chủ ngữ giống nhau thường đặt trước 不但; khi khác, nêu rõ chủ thể từng vế.",
            "不但 A，而且 B adds related information; 甚至 C introduces a stronger or less expected point. Claims still require support: escalation cannot transform two hours into all technical skills. With one subject it often precedes 不但; with different actors make each explicit.",
            "不但而且补充相关内容，甚至引出程度更高或较意外的一点。递进句仍需依据，不能把两小时变为掌握全部技术。同主语常放不但前，不同主体应分别说清。",
          ],
          [
            [
              "课堂不但有示范，而且有练习时间。",
              "Kètáng bùdàn yǒu shìfàn, érqiě yǒu liànxí shíjiān.",
              "Lớp vừa làm mẫu vừa có giờ luyện.",
              "The class offers both demonstrations and practice.",
              "两项安排都有依据。",
            ],
            [
              "甚至可以带自己的车来检查。",
              "Shènzhì kěyǐ dài zìjǐ de chē lái jiǎnchá.",
              "Thậm chí mang xe mình đến kiểm tra.",
              "Participants can even bring their own bike for inspection.",
              "补充较特别选择，不保证所有车可修。",
            ],
          ],
        ),
        point(
          [
            "Phạm vi khác với bảo đảm",
            "Scope differs from a guarantee",
            "范围不等于保证",
          ],
          [
            "有助于说明 hỗ trợ một mục tiêu, không bảo đảm chắc chắn đạt. 仍要/无法保证 giữ phần cần hỗ trợ và chưa biết. 少数赞扬 không đồng nghĩa 所有人满意; Nêu cả phản hồi tích cực và khó khăn phản ánh thật hơn lời quảng bá. Ưu điểm phải xét theo dụng cụ và đối tượng khóa học.",
            "有助于 states support for a goal rather than guaranteed attainment. 仍要/无法保证 preserve remaining help needs and uncertainty. A few compliments do not equal universal satisfaction; mixed feedback is more faithful than promotional certainty. Benefits operate within tool and audience limits.",
            "有助于表示支持目标，不保证必达。仍要与无法保证保留求助需要和未知。少数赞扬不等于所有人满意，混合反馈比宣传式确定更准确。优点受工具与课程对象限制。",
          ],
          [
            [
              "了解小问题有助于选择下一步。",
              "Liǎojiě xiǎo wèntí yǒu zhù yú xuǎnzé xià yī bù.",
              "Hiểu lỗi nhỏ giúp chọn bước tiếp.",
              "Understanding small issues helps choose the next action.",
              "帮助不等于保证所有故障解决。",
            ],
            [
              "复杂故障仍要找专业人员。",
              "Fùzá gùzhàng réng yào zhǎo zhuānyè rényuán.",
              "Lỗi phức tạp vẫn tìm người chuyên.",
              "Complex faults still need a professional.",
              "限定课程能力范围。",
            ],
          ],
        ),
      ],
      vocabulary: vocab(
        "居民|jūmín|cư dân|resident|居住本地的人;修理|xiūlǐ|sửa|repair|处理物品损坏;车胎|chētāi|lốp xe|tire|车轮外部环状部件;外胎|wàitāi|lốp ngoài|outer tire|外层轮胎;故障|gùzhàng|hỏng hóc|fault|设备工作异常;专业人员|zhuānyè rényuán|người chuyên môn|professional|具相关技能知识者;宣传|xuānchuán|quảng bá|promotion|传播活动信息;示范|shìfàn|làm mẫu|demonstration|展示正确方法;工具|gōngjù|dụng cụ|tool|用于操作的物品;有限|yǒuxiàn|hữu hạn|limited|数量范围有界限;甚至|shènzhì|thậm chí|even|递进到较特别一点;保证|bǎozhèng|bảo đảm|guarantee|承诺确定结果;有助于|yǒu zhù yú|giúp ích|help contribute to|对目标提供帮助;反馈|fǎnkuì|phản hồi|feedback|对过程结果的意见",
      ),
      questions: [
        choice(
          "课堂明确教什么？",
          ["基础检查与换外胎", "所有车辆全部故障", "电动车所有电路维修"],
          "基础检查与换外胎",
          "老师限制两小时课程范围，复杂故障另找专业。",
        ),
        choice(
          "为什么需要提前报名？",
          ["工具数量有限", "没有任何练习", "每人一定节省相同金额"],
          "工具数量有限",
          "工具是组织条件，省钱金额没有保证。",
        ),
        choice(
          "王怎样处理不同课后意见？",
          ["保留赞扬和时间不足意见", "只写所有人都满意", "删除所有改进建议"],
          "保留赞扬和时间不足意见",
          "忠实记录混合反馈，建议增加实践时间。",
        ),
        choice(
          "哪个递进句有实际安排支持？",
          [
            "不但有示范，而且有练习。",
            "不但两小时，而且掌握全部维修。",
            "不但修自行车，而且保证所有车永不坏。",
          ],
          "不但有示范，而且有练习。",
          "连接结构不创造证据，需对应实际范围。",
        ),
        choice(
          "‘有助于选择’是否保证选择一定正确？",
          ["不保证，只说有帮助", "保证任何情况下全正确", "表示从来没有帮助"],
          "不保证，只说有帮助",
          "支持目标不同于充分保证。",
        ),
        choice(
          "少数赞扬能支持哪个说法？",
          ["部分参加者评价积极", "所有人都满意", "没有任何时间问题"],
          "部分参加者评价积极",
          "数量范围不能被扩大到全部。",
        ),
        typing(
          "补全：课堂不但有示范，___有练习时间。输入补充连接词。",
          "而且",
          "不但而且连接两个有依据的课程安排。",
        ),
      ],
      pronunciation: [
        pron("不但有示范，而且有练习", "bùdàn yǒu shìfàn, érqiě yǒu liànxí", [
          "Đọc hai ưu điểm với nhịp tương ứng, dừng trước 而且. 不 trước dàn thanh bốn thường nghe bú; giữ Pinyin bản điệu trong ví dụ.",
          "Give the two benefits parallel phrasing and pause before 而且. 不 before fourth-tone dàn commonly sounds bú, while examples retain citation spelling.",
          "两优点平行分组，而且前短停；不在四声但前连读常为bú，例句保留本调。",
        ]),
        pron("甚至；无法保证", "shènzhì; wúfǎ bǎozhèng", [
          "Nhấn 甚至 để thêm ý, sau đó rõ phần 无法保证 để không che giới hạn. -n trong shèn khác -ng trong zhèng.",
          "Highlight the added point with 甚至, then keep 无法保证 audible so limits survive. Contrast shèn's n with zhèng's ng.",
          "突出甚至递进，但无法保证要清楚，不能盖过限制；区分甚的n与证的ng。",
        ]),
      ],
      tasks: [
        task(
          "writing",
          [
            "Viết giới thiệu hoạt động có hai lợi ích thật, một lựa chọn tăng mức, điều kiện và hai điều không bảo đảm.",
            "Introduce an activity with two real benefits, a further option, conditions and two unguaranteed outcomes.",
            "介绍活动，包含两个实际优点、一项递进选择、条件及两项未保证结果。",
          ],
          "周末自行车课堂不但有老师示范，而且每组有练习时间，甚至可以带自己的车来检查是否适合练习。本课只教基础检查和换外胎，复杂故障仍要找专业人员，不能保证以后所有问题自己解决。工具有限，请提前报名。了解小问题有助于判断下一步，但无法保证节省固定金额。课后我们会收集不同意见，改进练习时间。",
          [
            "Lợi ích, phạm vi và giới hạn đều đủ rõ; không quảng bá thành chuyên gia.",
            "Make benefits, scope and limits clear without advertising expertise.",
            "优点范围限制清楚，不宣传为专业掌握。",
          ],
          [
            "Dùng 不但而且/甚至/有助于 đúng mức, không lấn điều kiện.",
            "Use additive and helpfulness expressions without overruling conditions.",
            "递进帮助表达适度，不覆盖条件。",
          ],
        ),
        task(
          "speaking",
          [
            "Giải thích hoạt động cho người muốn sửa mọi xe, tôn trọng và gợi ý nguồn hỗ trợ phù hợp.",
            "Explain the class to someone expecting all vehicle repairs and offer suitable support respectfully.",
            "向希望修所有车的人解释课程，并尊重地建议合适帮助。",
          ],
          "这个课堂不但有示范，而且能实际练习，不过对象是普通自行车，范围是基础检查和更换外胎。你的电动车问题可能需要专业服务，我们这里不能保证处理，我可以给你服务台信息。即使听到别人赞扬，也不等于每个人或每种车都适合。我们希望把能做和不能做都说清楚，免得你白跑，也欢迎你告诉我们说明哪里不够明白。",
          [
            "Nêu giới hạn và hỗ trợ đúng, không trách kỳ vọng người hỏi.",
            "Give limits and relevant help without blaming the questioner's expectation.",
            "限制与帮助合适，不责怪提问者期待。",
          ],
          [
            "Thêm ưu điểm nhưng giữ vế chuyển ý rõ, không nói khả năng như cam kết.",
            "Add benefits with clear contrasts without turning possibility into commitment.",
            "补优点但转折清楚，不把可能当承诺。",
          ],
        ),
      ],
      review: [
        [
          "Nhớ ba điều quảng bá không được tự hứa trong bài.",
          "Recall three promotional claims the passage does not authorize.",
          "回忆三项文章不允许自动承诺的宣传内容。",
        ],
        [
          "Đổi lời khen của một người thành câu báo có phạm vi.",
          "Turn one person's compliment into a properly scoped report.",
          "把一个人的赞扬改为有范围的报告。",
        ],
      ],
    },
    {
      title: [
        "Đủ điều kiện được hồi đáp, chưa chắc được chấp thuận",
        "A sufficient condition for a reply, not approval",
        "获得回复的条件不等于获批",
      ],
      text: "安想为学习小组申请使用社区教室，在申请说明里看到：只要材料齐全，服务台就会在三个工作日内回复；只有活动内容符合场地要求，才可能获得批准。他把两句话读成‘材料交齐就一定能用教室’，准备提前告诉所有人地点已经确定。林月请他再看一遍，回复和批准不是同一件事，材料完整只是进入处理流程的条件。两人到服务台询问，工作人员说还要考虑教室是否空闲、人数是否合适，以及活动会不会影响其他使用者，不能只看表格有没有填完。安问，如果先申请小房间是不是更容易通过。工作人员说，可以按实际人数选择，但不能为了通过就少写人数，信息必须真实。林建议先写预计十二人，并注明报名仍在进行，如果人数增加会重新确认。服务台收到完整材料后，第二个工作日发来回复，要求他们补充结束时间和整理安排，并没有立即批准。安没有把回复当作失败，而是补清信息；第三天工作人员确认房间可用，给出具体时间。小组这时才发布确定地点，也保留了需要调整时的联系方式。安把经验写在笔记里：读规则要看条件作用在哪个结果上，不要把‘有回复’替换成‘一定批准’。",
      translation: [
        "An xin nhóm dùng phòng cộng đồng, đọc hướng dẫn: chỉ cần đủ tài liệu, quầy sẽ trả lời trong ba ngày làm việc; chỉ khi nội dung phù hợp yêu cầu địa điểm mới có khả năng chấp thuận. Anh hiểu thành nộp đủ chắc được dùng, định báo mọi người địa điểm đã chốt. Lâm nhắc hồi đáp và phê duyệt khác nhau, hồ sơ đủ chỉ là điều kiện vào xử lý. Họ hỏi quầy: còn xét phòng trống, số người phù hợp, ảnh hưởng người khác, không chỉ điền mẫu xong. An hỏi xin phòng nhỏ dễ hơn không; nhân viên nói chọn theo số thực tế, không được khai ít để qua, thông tin phải thật. Lâm đề nghị dự kiến mười hai người, ghi đang đăng ký và sẽ xác nhận lại nếu tăng. Quầy nhận hồ sơ đủ, ngày làm việc thứ hai hồi đáp yêu cầu thêm giờ kết thúc, cách dọn, chưa duyệt ngay. An không coi trả lời đó là thất bại, bổ sung; ngày thứ ba nhân viên chốt phòng và giờ. Lúc này nhóm mới công bố địa điểm, giữ cách liên lạc nếu cần điều chỉnh. An ghi khi đọc quy tắc phải xem điều kiện dẫn đến kết quả nào, không thay ‘có hồi đáp’ bằng ‘chắc phê duyệt’.",
        "An applies to use a community classroom for his study group. The instructions say that complete materials bring a reply within three working days, while only an activity meeting venue requirements may receive approval. He reads this as complete papers guaranteeing room use and nearly announces a confirmed venue. Lin asks him to reread: a reply and approval are different outcomes, and completeness starts processing rather than settling acceptance. At the desk, staff explain that room availability, suitable numbers and effects on other users also matter. An asks whether applying for a small room would help. The answer is to choose for actual numbers, never understate attendance to obtain approval; information must be truthful. Lin proposes an estimate of twelve, noting that registration continues and any increase will be reconfirmed. On the second working day the desk replies to the complete application, requesting the finishing time and cleanup arrangements instead of immediate approval. An supplies them rather than treating the reply as failure. On day three the staff confirm a room and specific hours. Only then does the group publish the venue, preserving contact details for adjustments. An records the lesson: identify which outcome a condition governs, rather than replacing a promised response with guaranteed approval.",
      ],
      objectives: [
        [
          "Phân biệt 只要…就… với 只有…才… và kết quả mà điều kiện chi phối.",
          "Distinguish 只要…就… from 只有…才… and identify each governed outcome.",
          "区分只要就与只有才，明确条件作用的结果。",
        ],
        [
          "Đọc quy tắc mà không thay hồi đáp bằng phê duyệt.",
          "Read a procedure without substituting approval for a response.",
          "读流程时不把回复替换成批准。",
        ],
      ],
      points: [
        point(
          [
            "Điều kiện đủ trong phạm vi được nói",
            "Sufficiency for the stated result",
            "所述结果的充分条件",
          ],
          [
            "只要 A，就 B nói A đủ cho B trong quy tắc/ngữ cảnh, không đủ cho mọi kết quả gần đó. 材料齐全→三日内回复 không kéo theo批准. Ba工作日 không nhất thiết ba ngày lịch; chỉ cần đọc đúng từ và hỏi giờ tính nếu ảnh hưởng lịch, không tự áp dụng quy định toàn quốc.",
            "只要 A，就 B presents A as sufficient for B within the stated rule, not every nearby outcome. Complete materials lead to a response, not automatic approval. Three working days need not mean three calendar days; preserve the term and ask if timing matters, without inventing a national rule.",
            "只要A就B把A作为本规则中B的充分条件，不支持所有相近结果。材料齐全带来回复，不直接带来批准。工作日不同于自然日，应保留原词并按需要确认，不自创全国规定。",
          ],
          [
            [
              "只要材料齐全，就会收到回复。",
              "Zhǐyào cáiliào qíquán, jiù huì shōu dào huífù.",
              "Chỉ cần đủ hồ sơ sẽ nhận trả lời.",
              "Complete materials bring a response.",
              "结果是回复而非批准。",
            ],
            [
              "只要人数变化，就重新确认。",
              "Zhǐyào rénshù biànhuà, jiù chóngxīn quèrèn.",
              "Cứ số người đổi thì xác nhận lại.",
              "A change in numbers triggers reconfirmation.",
              "限定触发的处理行动。",
            ],
          ],
        ),
        point(
          [
            "Điều kiện cần và 可能",
            "Necessity and possibility",
            "必要条件与可能",
          ],
          [
            "只有 A，才可能 B nói không có A thì không có cơ hội B; đủ A vẫn có thể còn điều kiện khác. 可能 không bị 才 xóa đi. 符合内容要求 chưa loại kiểm tra phòng trống,人数,影响. Nhận yêu cầu bổ sung cũng không tự là拒绝; phải xem loại回复.",
            "只有 A，才可能 B says A is necessary for a chance of B; meeting it may leave other conditions. 才 does not cancel 可能. Suitable content leaves availability, numbers and effects to check. A request for further detail is not automatically refusal; read the reply type.",
            "只有A才可能B说明A是获得B可能性的必要条件，满足A仍可有别的条件。才不取消可能。内容符合仍需查空闲人数影响；补充要求不自动是拒绝，应看回复内容。",
          ],
          [
            [
              "只有内容符合要求，才可能获批。",
              "Zhǐyǒu nèiróng fúhé yāoqiú, cái kěnéng huò pī.",
              "Chỉ khi nội dung phù hợp mới có thể duyệt.",
              "Suitable content is necessary for possible approval.",
              "必要但未保证最终结果。",
            ],
            [
              "要求补充信息，不等于拒绝。",
              "Yāoqiú bǔchōng xìnxī, bù děngyú jùjué.",
              "Yêu cầu thêm thông tin không bằng từ chối.",
              "Requesting details does not equal refusal.",
              "不把一类回复扩大为失败。",
            ],
          ],
        ),
      ],
      vocabulary: vocab(
        "申请|shēnqǐng|xin đăng ký|apply|提出使用或参加请求;材料齐全|cáiliào qíquán|đủ hồ sơ|complete materials|所需资料都有;工作日|gōngzuòrì|ngày làm việc|working day|按机构安排工作的日子;回复|huífù|hồi đáp|response|对请求答复;批准|pīzhǔn|phê duyệt|approve|正式同意请求;符合|fúhé|phù hợp|meet conform|与要求一致;使用者|shǐyòngzhě|người dùng|user|使用场地者;预计|yùjì|dự kiến|estimate expect|预先估计;真实|zhēnshí|thật|truthful|符合实际;补充|bǔchōng|bổ sung|supplement|增加缺少内容;整理安排|zhěnglǐ ānpái|kế hoạch dọn|cleanup arrangements|收拾后的计划;拒绝|jùjué|từ chối|refuse|不同意请求;流程|liúchéng|quy trình|process|办理步骤;作用|zuòyòng|tác động vai trò|function effect|产生影响",
      ),
      questions: [
        choice(
          "材料齐全明确保证哪项？",
          ["三工作日内回复", "立即批准", "永久不限人数使用"],
          "三工作日内回复",
          "规则指定结果是回复，不能偷换为批准。",
        ),
        choice(
          "第二工作日的回复是什么？",
          ["要求补结束时间和整理安排", "已经无条件批准", "所有申请永久拒绝"],
          "要求补结束时间和整理安排",
          "需补信息，既不是立即批准，也不直接失败。",
        ),
        choice(
          "小组何时公布确定地点？",
          ["得到具体时间的确认后", "安第一次读表时", "收到补充要求以前"],
          "得到具体时间的确认后",
          "发布需要最终确认，而非申请或初步回复。",
        ),
        choice(
          "只要与只有在本课主要区别？",
          [
            "前者足够触发结果，后者必要限制",
            "两个都保证任何结果",
            "两个只表示过去时间",
          ],
          "前者足够触发结果，后者必要限制",
          "看条件对哪个结果起作用，不只记字。",
        ),
        choice(
          "‘才可能获批’是否已经批准？",
          ["没有，仍是可能", "是，才取消可能", "是，所有房间永久空闲"],
          "没有，仍是可能",
          "可能保留不确定，必要条件不自动充分。",
        ),
        choice(
          "人数仍在变化，怎样填更准确？",
          ["真实预计并注明再确认", "为了通过故意写少", "直接写永远不变"],
          "真实预计并注明再确认",
          "估计要真实、保留变化状态。",
        ),
        typing(
          "补全：___材料齐全，就会收到回复。输入充分条件连接词。",
          "只要",
          "只要引出足以触发指定回复的条件。",
        ),
      ],
      pronunciation: [
        pron("只要；只有；才可能", "zhǐyào; zhǐyǒu; cái kěnéng", [
          "Giữ yào/yǒu khác thanh và âm cuối; 只有 khi nối hai thanh ba thường nghe zhíyǒu. Nhấn 可能 đủ rõ để không nghe thành đã duyệt.",
          "Distinguish yào from yǒu; 只有 commonly has third-tone sandhi. Keep 可能 audible so the phrase is not heard as completed approval.",
          "要与有读音清楚，只有三声连读常变前音；可能要听清，不变成已经获批。",
        ]),
        pron("三个工作日内回复", "sān ge gōngzuòrì nèi huífù", [
          "ge thường nhẹ trong nhóm số. Đọc 工作日 và 回复 như đơn vị ý, không mất 工作 làm ba ngày lịch.",
          "ge is commonly light in the number phrase. Preserve 工作日 and 回复 as meaning groups so working days do not become calendar days.",
          "个通常轻读，工作日与回复按意义组保留，不能漏工作造成自然日误解。",
        ]),
      ],
      tasks: [
        task(
          "writing",
          [
            "Chuyển tiếp quy tắc xin phòng: điều kiện hồi đáp, điều kiện cần, tình trạng hồ sơ và mốc công bố.",
            "Relay room rules with response condition, necessary criteria, application status and publication timing.",
            "转述申请规则，包含回复条件、必要要求、材料状态及公布时间。",
          ],
          "只要申请材料齐全，服务台就会在三个工作日内回复，但这不等于批准。只有活动内容符合要求，才可能获批，还要确认空闲、人数和对其他人的影响。我们预计十二人，报名仍在进行，人数变化会重新确认。第二天收到补充结束时间与整理安排的要求，已如实补上。得到具体房间与时段确认后，才向小组公布确定地点。",
          [
            "Đủ loại kết quả, tình trạng và nguồn; không bảo đảm chưa có.",
            "Distinguish outcome types, status and source without unsupported guarantees.",
            "结果类型状态来源齐全，不保证未得结果。",
          ],
          [
            "Dùng 只要就/只有才可能 và 不等于 đúng mức.",
            "Use the sufficient/necessary patterns and 不等于 accurately.",
            "充分必要条件及不等于的作用准确。",
          ],
        ),
        task(
          "speaking",
          [
            "Giải thích cho bạn vì sao nhận thư chưa đồng nghĩa được phòng và đề nghị bước tiếp.",
            "Explain why a response is not room approval and propose the next action.",
            "解释收到回复不等于获批，提出下一步。",
          ],
          "我们有回复了，但还没批准。说明只保证材料齐全后三个工作日内回复，不保证一定能用房间。这次要求补充结束时间和整理安排，我们先写清楚。活动符合要求只是必要条件，场地空闲和人数也要检查。人数预计十二，如果增加要再确认。等具体时间确认以后，我们再通知所有人，不让大家按未确定地点出发。",
          [
            "Giải thích rõ kết quả và bước tiếp tránh người khác đi nhầm.",
            "Clarify the outcome and next step to prevent travel on an unconfirmed plan.",
            "结果与下一步清楚，避免按未确认计划出行。",
          ],
          [
            "Không nuốt từ 可能/还没, phân biệt thời hạn trả lời và giờ sử dụng.",
            "Keep 可能/还没 audible and distinguish response timing from room-use time.",
            "可能还没清楚，区分回复期限与使用时段。",
          ],
        ),
      ],
      review: [
        [
          "Nhớ điều kiện tác động hồi đáp và điều kiện tác động phê duyệt.",
          "Recall which condition governs response and which governs approval.",
          "回忆条件分别作用于回复还是批准。",
        ],
        [
          "Viết một ví dụ 只有 đúng nhưng chưa đủ cho kết quả.",
          "Write a necessary condition that still leaves further requirements.",
          "写一个必要但未充分的条件例子。",
        ],
      ],
    },
    {
      title: [
        "Tổng hợp: giải thích quá trình và quyết định bước tiếp",
        "Capstone: explain the process and next decision",
        "综合：说明过程与下一步判断",
      ],
      text: "学习小组准备做一次街区观察，看看新来居民怎样找到市场、诊所和公交站。开始时安以为只要画一张地图就够了，林月却提出先了解使用者的实际困难。他们请三位自愿参加的人走同一路线，并说明不需要公开姓名，也不记录私人住址。一位读者看得懂地图，却不知道诊所入口在侧面；另一位觉得字太小；第三位主要依靠路牌，认为地图上的旧店名会误导。由于发现的问题不同，小组没有把它们合并成‘所有人都看不懂’。他们一边核对地点名称，一边记录需要修改的项目，重要位置则先现场确认，再写进说明。与其增加很多装饰，不如把入口、字体和更新日期做清楚。修改后，原来的三位参加者再次试走，找入口的时间减少了，但这并不证明其他居民都能顺利使用。林建议把结论写成‘本次三人试用有所改善’，再邀请不同年龄和阅读习惯的人试用。安承认，后来才知道问题不只是地图有没有，而是信息是否适合实际任务。小组汇报时既列出进步，也保留旧名称尚需再次核实的部分，并提出每月检查一次日期。大家觉得，负责的说明不但要给方向，而且要告诉读者哪些内容最新、哪里可以反馈。",
      translation: [
        "Nhóm học khảo sát khu phố xem cư dân mới tìm chợ, phòng khám, trạm buýt thế nào. Ban đầu An nghĩ vẽ một bản đồ là đủ, Lâm đề nghị hiểu khó khăn thực. Họ nhờ ba người tự nguyện đi cùng tuyến, nói không cần công khai tên hay ghi địa chỉ nhà riêng. Một người hiểu bản đồ nhưng không biết cửa phòng khám bên hông; người khác thấy chữ nhỏ; người thứ ba dựa bảng đường, cho rằng tên cửa hàng cũ gây lạc. Do vấn đề khác nhau, nhóm không gộp thành mọi người không hiểu. Họ vừa đối chiếu tên nơi vừa ghi mục sửa; vị trí quan trọng xác nhận tại chỗ trước đưa vào hướng dẫn. Thay vì nhiều trang trí, nên rõ cửa, chữ, ngày cập nhật. Sau sửa ba người thử lại, giờ tìm cửa giảm nhưng chưa chứng minh cư dân khác đều dùng thuận lợi. Lâm đề nghị kết luận ‘ba người thử lần này có cải thiện’, mời người tuổi, cách đọc khác thử. An nhận ra sau đó vấn đề không chỉ có bản đồ mà thông tin hợp nhiệm vụ không. Báo cáo liệt kê tiến bộ, giữ tên cũ còn cần xác minh, đề nghị kiểm ngày mỗi tháng. Nhóm thấy hướng dẫn có trách nhiệm không chỉ chỉ hướng mà nói nội dung nào mới, chỗ góp ý.",
        "The study group plans a neighborhood observation of how newcomers find the market, clinic and bus stop. An initially assumes one map will suffice, while Lin proposes learning users' actual difficulties first. Three volunteers follow the same route, with no public names or private addresses recorded. One understands the map but misses the clinic's side entrance; another finds the lettering too small; a third relies mainly on signs and says an old shop name misleads. Because the problems differ, the group does not compress them into everyone being unable to understand. They check place names while recording revisions, verifying important locations on site before including them. Clear entrances, readable type and an update date take priority over extra decoration. The same three volunteers retry the revised map, finding entrances faster, yet this does not establish success for other residents. Lin proposes a conclusion limited to improvement in this three-person trial, then testing with different ages and reading habits. An acknowledges that he only later understood the issue: information must fit a real task, not merely exist as a map. The report retains progress and unresolved names requiring rechecking, proposing monthly date checks. A responsible guide provides directions, freshness information and a feedback channel.",
      ],
      objectives: [
        [
          "Tích hợp kể, nguyên nhân, đồng thời, ưu tiên và kết luận có phạm vi.",
          "Integrate narration, causes, overlap, priorities and scoped conclusions.",
          "综合叙述因果同时取舍及有限结论。",
        ],
        [
          "Đưa cải tiến có liên hệ trực tiếp khó khăn người sử dụng.",
          "Propose improvements directly related to user difficulties.",
          "按使用者困难提出对应改进。",
        ],
      ],
      points: [
        point(
          [
            "Từ quan sát đến sửa cụ thể",
            "From observation to specific revision",
            "从观察到具体修改",
          ],
          [
            "由于问题不同，不把结论合成 tất cả không hiểu: nguyên nhân chỉ cho hành động giữ riêng khác biệt. 一边核对一边记录 thể hiện việc song song, còn 先确认再写 nói thứ tự kiểm chứng. 与其装饰不如做清楚 nêu ưu tiên hợp mục đích; không phủ định mọi giá trị thẩm mỹ ngoài ngữ cảnh.",
            "Different difficulties justify retaining distinctions, not declaring universal failure. 一边核对一边记录 describes overlap, while 先确认再写 orders verification. 与其装饰不如做清楚 prioritizes usability for this task without denying all value of appearance in other contexts.",
            "问题不同，应保留差异，不概括成全部失败。一边核对一边记录表示同时，先确认再写表示验证顺序。与其装饰不如清楚按此任务排优先，不否认其他场景审美价值。",
          ],
          [
            [
              "由于困难不同，我们分别记录。",
              "Yóuyú kùnnan bùtóng, wǒmen fēnbié jìlù.",
              "Do khó khăn khác, ghi riêng từng loại.",
              "Different difficulties are recorded separately.",
              "原因对应保留差异的处理。",
            ],
            [
              "与其多加装饰，不如写清入口。",
              "Yǔqí duō jiā zhuāngshì, bùrú xiě qīng rùkǒu.",
              "Thay vì thêm trang trí, rõ lối vào hơn.",
              "Clarify entrances rather than add decoration.",
              "选择服务实际找路目的。",
            ],
          ],
        ),
        point(
          [
            "Từ 本次三人 đến thử khác",
            "From this three-person trial to another test",
            "本次三人与下一轮",
          ],
          [
            "本次/三人/有所改善 nêu thời điểm, người và mức tiến bộ, không tự chứng minh mọi đối tượng. 后来才知道 chỉ phát hiện sau, không sửa lịch sử thành ngay đầu biết hết. 不但方向而且更新信息 bổ sung hai trách nhiệm; có反馈渠道 chưa chứng minh ai cũng sẽ phản hồi.",
            "本次/三人/有所改善 limit occasion, participants and improvement rather than prove all-user success. 后来才知道 marks later learning, not hindsight omniscience. Directions and freshness add two responsibilities; offering feedback does not guarantee everyone responds.",
            "本次三人有所改善限定次数对象与程度，不证明全部成功。后来才知道表示后续认识，不改写成开始全知。方向与更新信息是两项责任，有反馈途径不等于人人会反馈。",
          ],
          [
            [
              "本次三人试用有所改善。",
              "Běn cì sān rén shìyòng yǒu suǒ gǎishàn.",
              "Lần thử ba người này có cải thiện.",
              "This three-person trial showed some improvement.",
              "结论保留样本和次数范围。",
            ],
            [
              "后来才知道信息要适合任务。",
              "Hòulái cái zhīdào xìnxī yào shìhé rènwu.",
              "Sau mới hiểu thông tin phải hợp việc.",
              "Only later did I understand information must fit the task.",
              "更新认识，不声称一直知道。",
            ],
          ],
        ),
      ],
      vocabulary: vocab(
        "街区|jiēqū|khu phố|neighborhood block|城市的一片区域;观察|guānchá|quan sát|observe|仔细查看情况;自愿|zìyuàn|tự nguyện|voluntary|出于本人意愿;私人|sīrén|riêng tư|private|个人而非公开的;侧面|cèmiàn|bên hông|side|旁侧方向;路牌|lùpái|biển đường|street sign|指示道路的牌;误导|wùdǎo|dẫn sai|mislead|使人作错误判断;合并|hébìng|gộp|combine|放在一起处理;字体|zìtǐ|kiểu cỡ chữ|lettering typeface|文字呈现形式;装饰|zhuāngshì|trang trí|decoration|增添外观元素;顺利|shùnlì|thuận lợi|smoothly|过程没有明显阻碍;阅读习惯|yuèdú xíguàn|thói quen đọc|reading habit|经常使用的读法;最新|zuìxīn|mới nhất|latest|时间上最近的;反馈渠道|fǎnkuì qúdào|kênh góp ý|feedback channel|传达意见的途径",
      ),
      questions: [
        choice(
          "三位参加者是否有完全一样的问题？",
          [
            "没有，入口字体旧名不同",
            "有，全部不会读任何字",
            "有，全部只缺一张地图",
          ],
          "没有，入口字体旧名不同",
          "实际困难不同，不能合为全面理解失败。",
        ),
        choice(
          "修改后能确定什么？",
          [
            "这三人的找入口表现改善",
            "所有居民永远不会迷路",
            "所有旧名称已完全核实",
          ],
          "这三人的找入口表现改善",
          "试用范围三人，仍有未核实名称。",
        ),
        choice(
          "下一轮为什么邀请不同读者？",
          [
            "检查不同习惯与年龄的使用",
            "让原来数据自动消失",
            "证明装饰一定没用",
          ],
          "检查不同习惯与年龄的使用",
          "新对象补充范围，不自动产生结论。",
        ),
        choice(
          "哪句给出相应改进优先？",
          [
            "与其多装饰，不如写清入口。",
            "由于三人不同，所有地图都取消。",
            "既然有地图，就一定没人迷路。",
          ],
          "与其多装饰，不如写清入口。",
          "入口问题直接对应可操作修改。",
        ),
        choice(
          "保留‘本次三人’的作用是什么？",
          ["限制结论范围", "保证所有未来结果", "取消真实改善"],
          "限制结论范围",
          "限定不抹掉进步，也不扩大样本。",
        ),
        choice(
          "文章中的同时与先后怎样分？",
          [
            "核对记录同时，确认入文先后",
            "全部动作必须同时",
            "先后和同时完全相同",
          ],
          "核对记录同时，确认入文先后",
          "一边一边与先再分别表示不同时间关系。",
        ),
        typing(
          "补全：地图不但要给方向，___要说明更新信息。输入补充连接词。",
          "而且",
          "不但而且补充相关责任，范围以本次任务为准。",
        ),
      ],
      pronunciation: [
        pron("本次三人试用有所改善", "běn cì sān rén shìyòng yǒu suǒ gǎishàn", [
          "Đọc các giới hạn 本次/三人 đủ rõ rồi nêu kết quả; không đọc phạm vi như chữ phụ bị nuốt. Giữ 改善 hai âm tách biệt.",
          "Make 本次 and 三人 audible before the outcome rather than swallowing scope words. Keep 改善's syllables distinct.",
          "本次三人在结果前读清，不吞范围词；改善两个音节分清。",
        ]),
        pron(
          "先确认，再写；一边核对，一边记录",
          "xiān quèrèn, zài xiě; yībiān héduì, yībiān jìlù",
          [
            "Dùng nhịp bước cho 先再, nhịp song song cho 一边一边. 一 thường biến yì trước biān, ví dụ vẫn ghi bản điệu.",
            "Use staged rhythm for 先再 and parallel rhythm for 一边一边. 一 commonly becomes yì before biān; examples retain citation spelling.",
            "先再读步骤节奏，一边一边读平行节奏；一在边前常变yì，例句仍标本调。",
          ],
        ),
      ],
      tasks: [
        task(
          "writing",
          [
            "Báo cáo một thử hướng dẫn đường: đối tượng, khó khăn khác nhau, sửa trực tiếp, kết quả giới hạn và lần thử tiếp.",
            "Report a wayfinding trial with participants, differing problems, direct revisions, bounded outcomes and the next trial.",
            "汇报指路试用，含对象不同困难、对应修改、有限结果及下一轮。",
          ],
          "本次请三位自愿参加者走同一路线，不公开姓名或私人地址。困难分别是诊所入口、字体和旧店名，所以没有概括成所有人都看不懂。我们一边核对一边记录，重要位置先确认再入文。与其增装饰，不如写清入口和更新日期。修改后这三人找入口更快，属于本次有所改善；其他人是否适用还需试用，下次邀请不同读者，并继续核实旧名。",
          [
            "Quy trình đối ứng vấn đề, kết luận giới hạn và bước tiếp rõ.",
            "Connect changes to problems with scoped conclusions and clear next steps.",
            "修改对应问题，结论有限，下一步明确。",
          ],
          [
            "Tích hợp hai quan hệ thời gian và 与其不如, giữ 本次/三人.",
            "Integrate both time relations and preference while retaining trial scope.",
            "综合同时先后取舍，保留本次三人范围。",
          ],
        ),
        task(
          "speaking",
          [
            "Trình bày điều học sau thử, công nhận giả định ban đầu sai và mời câu hỏi.",
            "Present what changed after a trial, acknowledge the initial assumption and invite questions.",
            "说明试用后的认识变化，承认最初假设并邀请提问。",
          ],
          "开始我以为画一张地图就够，后来才知道信息必须适合具体找路任务。三个人的困难不同，我们分别改了入口、字体和旧名称，而不是说大家都不懂。修改后原来三人更快找到入口，但不能证明所有居民都顺利。下次会请不同年龄和习惯的人试用，也保留尚未核实的名字。负责的说明不但给方向，而且让读者知道信息日期和反馈渠道。你们想先确认哪项？",
          [
            "Có nhận thức mới, bằng chứng cụ thể, giới hạn và tương tác.",
            "Include changed understanding, specific evidence, limits and interaction.",
            "认识变化证据限制与互动齐全。",
          ],
          [
            "Nói liên kết có ý nghĩa, không chất đống mẫu câu hoặc nâng chắc chắn.",
            "Use meaningful links without stacking patterns or inflating certainty.",
            "连接服务意义，不堆句式或提高确定程度。",
          ],
        ),
      ],
      review: [
        [
          "Che bài, nhớ ba khó khăn và sửa tương ứng.",
          "Hide the reading and recall three problems with their revisions.",
          "遮住课文回忆三种困难和对应修改。",
        ],
        [
          "Đổi mẫu thử thành người khác, xác định phần kết luận cần kiểm tra lại.",
          "Change trial participants and identify which conclusions need rechecking.",
          "更换试用对象，指出需重新核查的结论。",
        ],
      ],
    },
  ] satisfies Draft[]
).map(make);
