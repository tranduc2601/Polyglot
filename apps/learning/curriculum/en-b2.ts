import type { Course } from "../../../packages/contracts/index.js";
import type { ContentLesson, ContentQuestion } from "../content-types.js";
export const course: Course = {
  id: "en-b2",
  language: "en",
  title: { vi: "Tiếng Anh B2", en: "English B2", zh: "英语B2" },
  description: {
    vi: "Đánh giá chứng cứ, lập luận có phản biện và đổi văn phong theo người nhận.",
    en: "Evaluate evidence, develop arguments with counterarguments and adapt register to the audience.",
    zh: "评估证据，发展回应反对意见的论证，并按受众调整语域。",
  },
  level: "B2",
  lessonCount: 12,
  script: "Latin",
};
const l = (vi: string, en: string, zh: string) => ({ vi, en, zh });
const v = (term: string, vi: string, en: string, zh: string) => ({
  term,
  meaning: l(vi, en, zh),
});
const ex = (text: string, vi: string, zh: string) => ({
  text,
  translation: l(vi, text, zh),
});
const c = (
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
const t = (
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
type Unit = NonNullable<ContentLesson["unit"]>;
type Draft = Omit<
  ContentLesson,
  | "id"
  | "courseId"
  | "level"
  | "position"
  | "version"
  | "audioLocale"
  | "unit"
  | "questions"
> & {
  translation: [string, string];
  questions: Omit<ContentQuestion, "id">[];
  unit: Omit<Unit, "band" | "readingTranslation" | "sources">;
};
const task = (
  kind: "writing" | "speaking",
  prompt: ReturnType<typeof l>,
  model: string,
  rubric: ReturnType<typeof l>[],
): Unit["tasks"][number] => ({
  id: "",
  kind,
  prompt,
  model,
  minLength: kind === "writing" ? 140 : 100,
  maxLength: kind === "writing" ? 220 : 170,
  lengthUnit: "words",
  rubric,
});
const rotateChoices = (question: Omit<ContentQuestion, "id">) => {
  if (!question.options) return question;
  const offset =
    [...question.prompt].reduce((sum, char) => sum + char.charCodeAt(0), 0) %
    question.options.length;
  return {
    ...question,
    options: [
      ...question.options.slice(offset),
      ...question.options.slice(0, offset),
    ],
  };
};
function lesson(position: number, draft: Draft): ContentLesson {
  const id = `en-b2-${String(position).padStart(2, "0")}`;
  const { translation, questions, unit, ...body } = draft;
  return {
    ...body,
    id,
    courseId: "en-b2",
    position,
    level: 4,
    version: 1,
    audioLocale: "en-US",
    questions: questions.map((question, index) => ({
      ...rotateChoices(question),
      id: `${id}-q${index + 1}`,
    })),
    unit: {
      ...unit,
      band: "B2",
      readingTranslation: l(translation[0], body.text, translation[1]),
      tasks: unit.tasks.map((item) => ({ ...item, id: `${id}-${item.kind}` })),
      sources: [
        {
          title:
            "Council of Europe: CEFR Companion volume (2020), sustained argument, mediation and interaction; authoring reference",
          url: "https://rm.coe.int/common-european-framework-of-reference-for-languages-learning-teaching/16809ea0d4",
        },
      ],
    },
  };
}
export const lessons: ContentLesson[] = [
  lesson(1, {
    title: l(
      "Thử nghiệm và điều đã thay đổi",
      "The trial and what has changed",
      "试行与发生的变化",
    ),
    skill: "reading",
    minutes: 35,
    text: `For the past six weeks, Westbridge Library has been testing a booking system for its small study rooms. Previously, rooms were offered on a first-come basis. Students often arrived early and waited in the corridor, while people working evening shifts found that every room was occupied by the time they reached the building. Staff had been discussing alternatives for months before the trial began.

Under the new system, users can reserve one hour online or ask a librarian to book it for them. The library has added signs explaining that online access is not compulsory. During the first week, staff received several complaints from visitors who had assumed that bookings required a smartphone. After the signs were changed, those particular complaints became less frequent, although staff have not counted every informal conversation.

Room use has increased compared with the previous month, but the figures do not tell the whole story. The number of available rooms stayed the same, while the opening hours were extended on two evenings. Some of the increase may therefore reflect extra opening time rather than the booking system itself. Meanwhile, librarians have been spending more time helping people who are unfamiliar with the process.

At yesterday's review meeting, the manager asked whether the trial had solved the waiting problem or simply moved part of it to the desk. A student representative said that predictable access had made it easier to plan group work. A regular visitor, however, said she missed being able to choose a room spontaneously. Neither experience should be dismissed just because the overall numbers look encouraging.

The team has decided to continue for another fortnight while keeping a short record of help requests and unused reservations. By the next review, they hope to have a clearer picture of who benefits, who needs support and whether the additional staff time is manageable. The trial has changed how rooms are accessed; it has not yet established the fairest long-term arrangement.`,
    translation: [
      "Trong sáu tuần qua, thư viện Westbridge thử hệ thống đặt phòng học nhỏ. Trước đây, ai đến trước được dùng trước. Sinh viên thường đến sớm chờ ngoài hành lang, còn người làm ca tối thấy mọi phòng đã có người khi đến. Nhân viên đã bàn phương án thay thế nhiều tháng trước thử nghiệm. Theo hệ thống mới, khách đặt một giờ trực tuyến hoặc nhờ thủ thư đặt giúp. Thư viện thêm biển giải thích không bắt buộc truy cập mạng. Tuần đầu có vài phàn nàn từ người tưởng phải có điện thoại thông minh. Sau khi sửa biển, phàn nàn kiểu này ít hơn, nhưng nhân viên chưa đếm tất cả trao đổi không chính thức. Mức dùng phòng tăng so với tháng trước nhưng số liệu không kể toàn bộ chuyện: số phòng giữ nguyên còn giờ mở kéo dài vào hai tối. Một phần tăng có thể do giờ thêm thay vì hệ thống đặt. Trong khi đó, thủ thư mất thêm thời gian giúp người chưa quen. Ở cuộc họp hôm qua, quản lý hỏi thử nghiệm đã giải quyết chờ đợi hay chỉ chuyển một phần sang quầy. Đại diện sinh viên nói khả năng đặt chắc giúp lên kế hoạch nhóm. Khách thường xuyên lại nhớ việc tự chọn phòng bất chợt. Không nên bỏ qua trải nghiệm nào chỉ vì tổng số trông tốt. Nhóm quyết định tiếp tục hai tuần và ghi ngắn yêu cầu giúp đỡ cùng đặt chỗ không dùng. Đến lần đánh giá tới, họ muốn rõ hơn ai hưởng lợi, ai cần hỗ trợ và thời gian nhân viên thêm có chịu được không. Thử nghiệm đã thay đổi cách tiếp cận phòng, chưa xác lập cách sắp xếp lâu dài công bằng nhất.",
      "过去六周，韦斯特布里奇图书馆一直在测试小自习室预约制度。以前先到先用，学生常提前到达，在走廊等候；上晚班的人到馆时却发现所有房间已有人使用。试行开始前，工作人员已讨论替代办法数月。新制度允许用户网上预约一小时，也可请馆员代订。图书馆加了标识，说明网上操作不是必须的。第一周，一些访客抱怨，因为他们以为预约必须有智能手机。标识修改后，这类抱怨减少了，但工作人员没有统计每次非正式谈话。房间使用量较上月上升，不过数字并未反映全部情况：房间数没变，两个晚上的开放时间却延长了。因此部分增长可能来自更多开放时间，而非预约制度本身。同时，馆员花更多时间帮助不熟悉流程的人。昨天的检查会上，主管问试行是否解决了等待问题，还是把部分等待转移到了服务台。学生代表说，可预测的使用机会方便小组安排任务；一位常客却说，她怀念随时选择房间的自由。不能因为总体数字令人鼓舞就忽视任何一种体验。团队决定再试两周，并简要记录求助和未使用的预约。下次评估前，他们希望更清楚地了解谁受益、谁需支持，以及额外工作人员时间是否可承受。试行改变了房间使用方式，却尚未确定最公平的长期安排。",
    ],
    explanation: l(
      "Phân biệt kết quả hiện tại hoàn thành với hoạt động kéo dài ở dạng tiếp diễn. Khi đánh giá thay đổi, liên kết mốc thời gian và xem biến nào khác cũng đã đổi; không tự suy ra quan hệ nhân quả.",
      "Distinguish present-perfect results from ongoing activities in the continuous form. When evaluating change, connect timelines and consider other changing variables before making a causal claim.",
      "区分现在完成时的结果与完成进行时的持续活动。评估变化时连接时间线，并考虑其他变化因素，不直接推断因果。",
    ),
    vocabulary: [
      v(
        "first-come basis",
        "nguyên tắc đến trước",
        "an arrangement giving priority to earlier arrivals",
        "先到先用原则",
      ),
      v("occupied", "đang có người dùng", "already in use", "已被占用的"),
      v("compulsory", "bắt buộc", "required rather than optional", "强制的"),
      v(
        "informal",
        "không chính thức",
        "not following a formal procedure",
        "非正式的",
      ),
      v("extended", "được kéo dài", "made longer", "延长的"),
      v("reflect", "phản ánh", "show or be connected to", "反映"),
      v("predictable", "dự đoán được", "possible to plan around", "可预测的"),
      v("spontaneously", "tự phát", "without advance planning", "自发地"),
      v(
        "dismissed",
        "bị gạt bỏ",
        "rejected without proper consideration",
        "被忽视的",
      ),
      v("fortnight", "hai tuần", "a period of two weeks", "两周"),
      v(
        "unused reservations",
        "đặt chỗ không dùng",
        "bookings not taken up",
        "未使用的预约",
      ),
      v(
        "manageable",
        "có thể quản lý",
        "possible to handle with available resources",
        "可应付的",
      ),
    ],
    questions: [
      c(
        "Why did the old system disadvantage some evening workers?",
        [
          "Rooms were already occupied when they arrived.",
          "They had to reserve a room before starting their shifts.",
          "They needed staff permission that daytime users did not require.",
        ],
        "Rooms were already occupied when they arrived.",
        "Arrival time, rather than a stated rule against workers, limited access.",
      ),
      c(
        "Which misconception did the signs address?",
        [
          "A smartphone was compulsory for booking.",
          "Librarian-assisted bookings had priority over online ones.",
          "Bookings were restricted to visitors who came every week.",
        ],
        "A smartphone was compulsory for booking.",
        "Librarians can book on a visitor's behalf, so online access is optional.",
      ),
      c(
        "Why is higher room use not proof of the booking system's effect?",
        [
          "Opening hours also increased.",
          "The library added more rooms.",
          "The fall in recorded complaints measured every visitor experience.",
        ],
        "Opening hours also increased.",
        "Another changing factor could explain part of the increase.",
      ),
      c(
        "Which sentence emphasises a continuing activity?",
        [
          "Staff have been helping unfamiliar users.",
          "Staff helped one user yesterday.",
          "Staff had closed the desk before the trial.",
        ],
        "Staff have been helping unfamiliar users.",
        "Present perfect continuous highlights the ongoing use of staff time.",
      ),
      c(
        "What concern does the manager raise?",
        [
          "Waiting may have shifted partly to the service desk.",
          "Predictability for students may outweigh every other access concern.",
          "Additional desk support may be temporary and therefore need no review.",
        ],
        "Waiting may have shifted partly to the service desk.",
        "The question tests whether the apparent improvement creates another bottleneck.",
      ),
      c(
        "Which conclusion matches the final paragraph?",
        [
          "The trial changed access but needs more evidence for a long-term choice.",
          "Higher overall use is enough to establish fairness for different users.",
          "The loss of spontaneous access is enough to settle the long-term choice.",
        ],
        "The trial changed access but needs more evidence for a long-term choice.",
        "The team distinguishes observed change from a settled judgement about fairness.",
      ),
      t(
        "Complete an ongoing activity: Librarians ___ more time helping users since the trial began. (spend; present perfect continuous)",
        "have been spending",
        "Have been + -ing emphasises continuing activity over the trial period.",
      ),
    ],
    unit: {
      objectives: [
        l(
          "Mô tả thay đổi bằng các dạng thì và thể khác nhau.",
          "Describe change using contrasting tense and aspect forms.",
          "用不同的时态和体描述变化。",
        ),
        l(
          "Đánh giá kết quả trong bối cảnh các yếu tố cùng đổi.",
          "Evaluate outcomes in the context of other changing factors.",
          "在其他因素变化的背景下评估结果。",
        ),
      ],
      teachingPoints: [
        {
          title: l(
            "Kết quả và quá trình còn tiếp",
            "Results and continuing processes",
            "结果与持续过程",
          ),
          explanation: l(
            "Have/has + phân từ nhấn thành quả; have/has been + -ing nhấn hoạt động, khoảng kéo dài hoặc công sức. Chọn theo thông điệp chứ không chỉ theo since.",
            "Have/has + participle highlights a result; have/has been + -ing foregrounds activity, duration or effort. Choose according to the message, not since alone.",
            "have/has加分词突出结果；完成进行时突出活动、持续时间或投入。根据信息重点选择，不只看since。",
          ),
          examples: [
            ex(
              "The library has changed its signs.",
              "Thư viện đã đổi biển hướng dẫn.",
              "图书馆已经修改标识。",
            ),
            ex(
              "Staff have been explaining the process to visitors.",
              "Nhân viên đã liên tục giải thích quy trình cho khách.",
              "工作人员一直在向访客解释流程。",
            ),
          ],
        },
        {
          title: l(
            "Trình tự để đánh giá bằng chứng",
            "Timelines for evaluating evidence",
            "用时间线评估证据",
          ),
          explanation: l(
            "Past perfect đánh dấu nền trước một mốc quá khứ; các cách nói may reflect và compared with giới hạn kết luận vào điều quan sát.",
            "Past perfect marks background before a past point; may reflect and compared with keep conclusions tied to observed comparisons.",
            "过去完成时标出某过去时间之前的背景；may reflect和compared with让结论限定于观察所得。",
          ),
          examples: [
            ex(
              "Staff had been discussing alternatives before the trial started.",
              "Nhân viên đã bàn phương án trước khi thử nghiệm bắt đầu.",
              "试行前，工作人员已讨论过替代方案。",
            ),
            ex(
              "The increase may reflect longer opening hours.",
              "Mức tăng có thể phản ánh giờ mở dài hơn.",
              "增长可能反映开放时间延长。",
            ),
          ],
        },
      ],
      pronunciation: [
        {
          text: "It has changed access; it has not yet proved fairness.",
          guide: l(
            "Nhấn CHANGED và đối lập NOT YET PROVED; dùng hai nhóm nhịp để tách quan sát khỏi kết luận.",
            "Stress CHANGED and contrast NOT YET PROVED; two rhythm groups distinguish observation from conclusion.",
            "重读CHANGED并对比NOT YET PROVED，用两个节奏组区分观察与结论。",
          ),
        },
      ],
      tasks: [
        task(
          "writing",
          l(
            "Viết 140–220 từ báo cáo một thử nghiệm hư cấu ở trường/nơi làm: nền trước đó, kết quả, hoạt động đang kéo dài, yếu tố gây nhiễu và dữ liệu cần thêm.",
            "Write a 140–220-word report on an imagined school or work trial: give earlier background, results, continuing activity, a competing explanation and evidence still needed.",
            "用140–220词报告一个虚构的学校或工作试行，包括先前背景、结果、持续活动、竞争性解释及仍需的证据。",
          ),
          "Our college has been testing an online appointment system for student support for five weeks. Before the trial, staff had been recording bookings on paper, and students sometimes arrived for appointments that had already been changed. The new system has reduced those particular misunderstandings and has made available times easier to see. However, staff have been spending additional time helping students who are unfamiliar with the website. The number of completed appointments has increased, but the college also opened the office for one extra afternoon. We cannot therefore attribute the entire increase to online booking. Two students have said they prefer asking at the desk, while others value being able to book from home. I recommend continuing the trial for another month while recording help requests, unused appointments and total opening hours. We should also keep a desk-booking option. The changes appear useful, but their long-term value depends on access for different students and the time needed to support them.",
          [
            l(
              "Đối chiếu kết quả với hoạt động kéo dài bằng thì phù hợp.",
              "Suitable forms distinguish results from continuing work.",
              "用合适形式区分结果与持续工作。",
            ),
            l(
              "Có giải thích cạnh tranh và giới hạn kết luận.",
              "A competing explanation limits the conclusion.",
              "竞争性解释对结论作出限制。",
            ),
            l(
              "Đề xuất dữ liệu và bước tiếp phù hợp mục tiêu.",
              "Further evidence and next steps match the evaluation aim.",
              "后续证据和步骤符合评估目标。",
            ),
          ],
        ),
        task(
          "speaking",
          l(
            "Nói 100–170 từ trong cuộc họp đánh giá một thay đổi: tóm tắt tiến độ, đối chiếu hai trải nghiệm và đưa đề xuất tạm thời.",
            "Speak for 100–170 words at a review meeting: summarise progress, contrast two experiences and offer a provisional recommendation.",
            "用100–170词在评估会上汇报进展，对比两种体验，并提出暂时性建议。",
          ),
          "The library has been testing room bookings for six weeks, and it has already made access more predictable for some students. Staff had been hearing complaints about waiting long before the trial, so a change was needed. Nevertheless, we should not treat higher room use as proof that the new system is fairer. Opening hours have also increased, and librarians have been spending more time helping unfamiliar users. Some visitors appreciate planning ahead, while others miss choosing a room spontaneously. I suggest continuing for two more weeks, keeping desk bookings available and recording the support time. That would give us a better basis for deciding whether the benefits justify the extra work.",
          [
            l(
              "Quan sát, trải nghiệm và suy luận được phân biệt.",
              "Observations, experiences and inferences are distinguished.",
              "区分观察、体验和推论。",
            ),
            l(
              "Đề xuất tạm thời có lý do và tiêu chí kiểm tra.",
              "The provisional recommendation has a reason and a check.",
              "暂时建议有理由和核查标准。",
            ),
            l(
              "Nhấn đối lập và nói rõ yếu tố gây nhiễu.",
              "Contrastive stress makes the competing explanation clear.",
              "对比重音使竞争解释清楚。",
            ),
          ],
        ),
      ],
      review: [
        l(
          "Tôi đã chọn thể theo kết quả hay theo quá trình?",
          "Did I choose aspect to show a result or a process?",
          "我是否按结果或过程选择了体？",
        ),
        l(
          "Tôi có bỏ qua một yếu tố cũng đang thay đổi?",
          "Have I overlooked another factor that is changing too?",
          "我是否忽略了也在变化的因素？",
        ),
      ],
    },
  }),
  lesson(2, {
    title: l(
      "Giả định để tìm phương án tốt hơn",
      "Imagining a better tool library",
      "设想更好的工具借用站",
    ),
    skill: "reading",
    minutes: 35,
    text: `The volunteers at a tool library want to reach residents who live beyond walking distance. Members currently collect drills, gardening tools and sewing machines from a room behind the community hall. The service is useful for people nearby, but those without a car often borrow less than they would like. A proposed delivery service has therefore attracted interest as well as concern.

At the planning meeting, Sara imagines a shared van. If the library owned one, volunteers could deliver larger items and collect them again. However, the purchase price is only part of the cost. They would also need somewhere to park it, people willing to drive and a reliable maintenance arrangement. If those responsibilities fell on just two volunteers, the service might not last.

Another member, Malik, suggests a partnership with a bicycle delivery group. If the two organisations worked together, they could test deliveries without buying a vehicle. The limitation is size: some tools would be too heavy. Malik argues that a partial service could still be worth trying if its boundaries were explained clearly.

The group then reflects on a failed trial from the previous winter. They had offered Saturday collections but announced them only in an online chat. Very few people came. If they had spoken directly to residents, they might have discovered that Saturday morning was an inconvenient time. Sara adds that they would have learned more if they had recorded reasons for non-participation instead of assuming there was no demand.

No option is perfect, and imaginary advantages should not hide real constraints. The volunteers choose a four-week bicycle partnership trial, limited to smaller tools. They will invite feedback by phone as well as online and keep a record of requests they cannot meet. If the trial reveals strong demand for larger items, they will reconsider the van with better information about costs and volunteer capacity.`,
    translation: [
      "Tình nguyện viên ở thư viện dụng cụ muốn phục vụ người ở xa hơn khoảng đi bộ. Thành viên hiện lấy máy khoan, đồ làm vườn và máy may ở phòng sau hội trường. Dịch vụ hữu ích cho người gần, nhưng người không có ô tô thường mượn ít hơn mong muốn. Vì thế đề xuất giao hàng vừa thu hút vừa gây lo. Sara hình dung xe tải nhỏ dùng chung. Nếu thư viện có xe, tình nguyện viên có thể giao rồi lấy lại món lớn. Nhưng giá mua chỉ là một phần: cần chỗ đỗ, người lái và bảo trì đáng tin. Nếu chỉ hai tình nguyện viên gánh trách nhiệm thì dịch vụ có thể không bền. Malik đề nghị hợp tác nhóm giao hàng bằng xe đạp. Nếu cùng làm, hai tổ chức thử giao mà không mua xe. Giới hạn là kích cỡ: vài dụng cụ quá nặng. Anh nghĩ dịch vụ một phần vẫn đáng thử nếu nói rõ phạm vi. Nhóm xem lại thử nghiệm thất bại mùa đông trước. Họ mở lượt lấy đồ thứ Bảy nhưng chỉ báo trong chat; rất ít người đến. Nếu đã nói trực tiếp với cư dân, họ có thể đã biết sáng thứ Bảy bất tiện. Sara thêm rằng nếu ghi lý do không tham gia thay vì cho là không có nhu cầu, họ đã học được nhiều hơn. Không phương án nào hoàn hảo; lợi thế tưởng tượng không nên che giới hạn thật. Nhóm chọn thử bốn tuần cùng xe đạp, chỉ đồ nhỏ. Họ nhận phản hồi qua điện thoại lẫn mạng và ghi yêu cầu không đáp ứng. Nếu thấy nhu cầu lớn cho món to, họ xem lại xe tải với thông tin tốt hơn về chi phí và năng lực tình nguyện.",
      "工具借用站的志愿者想服务住得超出步行距离的居民。成员目前在社区大厅后面的房间领取电钻、园艺工具和缝纫机。住得近的人很方便，但没有车的人常常借得比想要的少。因此，配送提议既引起兴趣，也带来担忧。萨拉设想一辆共用面包车：如果借用站拥有车辆，志愿者就能运送大型工具并回收。不过，购车价格只是部分成本，还需要停车处、愿意驾驶的人和可靠维护。如果这些责任只落在两位志愿者身上，服务可能不能持续。马利克建议与自行车配送团体合作。如果两家组织合作，就能不购车先测试配送。限制在于尺寸，有些工具太重。但他认为，只要说明服务边界，部分配送仍值得试。大家随后反思去年冬天失败的试行。他们提供周六领取服务，却只在网上群聊公布，几乎没人来。如果直接询问居民，可能会发现周六上午不方便。萨拉补充，若记录不参加的原因，而不是假定没有需求，他们本可以了解更多。方案都不完美，想象中的优点不应遮住实际限制。志愿者选择四周自行车合作试行，只配送小工具。他们将通过电话和网络征求意见，并记录无法满足的请求。如果试行显示大型物品需求很强，他们会根据更清楚的成本和志愿者能力重新考虑车辆。",
    ],
    explanation: l(
      "Điều kiện loại hai nêu giả định hiện tại/tương lai, không nhất thiết không thể; loại ba suy xét quá khứ đã khác. Could/might làm rõ khả năng thay vì bảo đảm; đánh giá giả định bằng giới hạn thực tế.",
      "Second conditional explores a hypothetical present or future, not necessarily an impossibility. Third conditional revisits an unreal past. Could/might express possibility rather than certainty; test assumptions against real constraints.",
      "第二条件句探讨假设的现在或将来，不一定是不可能；第三条件句反思未发生的过去。could/might表达可能而非保证，要用实际限制检验假设。",
    ),
    vocabulary: [
      v("beyond", "vượt quá", "farther than a limit", "超出"),
      v(
        "partnership",
        "quan hệ hợp tác",
        "an arrangement to work together",
        "合作关系",
      ),
      v(
        "maintenance",
        "bảo trì",
        "work keeping equipment in good condition",
        "维护",
      ),
      v("reliable", "đáng tin", "able to be depended on", "可靠的"),
      v("partial", "một phần", "covering only part of something", "部分的"),
      v(
        "boundaries",
        "ranh giới phạm vi",
        "limits of what a service includes",
        "范围边界",
      ),
      v(
        "non-participation",
        "không tham gia",
        "the decision or inability not to join",
        "不参与",
      ),
      v("demand", "nhu cầu", "the amount of interest in a service", "需求"),
      v(
        "constraints",
        "giới hạn",
        "conditions that restrict choices",
        "限制条件",
      ),
      v(
        "capacity",
        "năng lực đáp ứng",
        "the ability to handle work or requests",
        "承载能力",
      ),
      v(
        "reconsider",
        "xem xét lại",
        "think about a decision again",
        "重新考虑",
      ),
      v(
        "assumptions",
        "giả định",
        "beliefs accepted without full evidence",
        "假设",
      ),
    ],
    questions: [
      c(
        "Which residents is the delivery proposal meant to help?",
        [
          "Those far away without easy transport",
          "Residents who can visit easily but want shorter borrowing periods",
          "Residents who mainly need advice rather than transport",
        ],
        "Those far away without easy transport",
        "Distance and lack of a car limit present access.",
      ),
      c(
        "Why is the van's purchase price an incomplete cost picture?",
        [
          "Parking, drivers and maintenance are also needed.",
          "The purchase price covers the main costs of running deliveries.",
          "Volunteers offering to drive make maintenance costs less relevant.",
        ],
        "Parking, drivers and maintenance are also needed.",
        "An imagined benefit must be weighed against ongoing responsibilities.",
      ),
      c(
        "What limitation does the bicycle partnership have?",
        [
          "It cannot carry some heavy tools.",
          "It would require a separate online-only booking system.",
          "It would require drivers to be available throughout the week.",
        ],
        "It cannot carry some heavy tools.",
        "Malik acknowledges size and weight restrictions.",
      ),
      c(
        "Choose a hypothetical present condition.",
        [
          "If we owned a van, we could deliver larger tools.",
          "If we had owned a van, we could have delivered larger tools.",
          "If we buy a van, we will deliver larger tools.",
        ],
        "If we owned a van, we could deliver larger tools.",
        "Past-form owned and could explore a present hypothetical arrangement.",
      ),
      c(
        "What lesson can be drawn from the winter trial?",
        [
          "Low attendance alone did not establish low demand.",
          "Saturday attendance provides a complete picture of local demand.",
          "Changing the reminder method would resolve the timing issue.",
        ],
        "Low attendance alone did not establish low demand.",
        "Unexamined scheduling and communication may explain non-participation.",
      ),
      c(
        "Which past alternative preserves uncertainty?",
        [
          "If they had asked residents, they might have learned more.",
          "If they asked residents now, they might learn more.",
          "When they asked residents, they learned everything they needed.",
        ],
        "If they had asked residents, they might have learned more.",
        "Might have states a possible benefit rather than an assured outcome.",
      ),
      t(
        "Complete the unreal past condition: If we ___ the reasons, we might have understood the low attendance. (record)",
        "had recorded",
        "Use had + participle in the past counterfactual condition.",
      ),
    ],
    unit: {
      objectives: [
        l(
          "So sánh phương án giả định và giới hạn của chúng.",
          "Compare hypothetical options and their constraints.",
          "比较假设方案及其限制。",
        ),
        l(
          "Rút kinh nghiệm từ quyết định quá khứ mà không giả chắc kết quả.",
          "Learn from past choices without claiming a counterfactual certainty.",
          "从过去选择中学习，不把反事实结果说成确定。",
        ),
      ],
      teachingPoints: [
        {
          title: l(
            "Giả định hiện tại và tương lai",
            "Hypothetical present and future",
            "假设的现在与将来",
          ),
          explanation: l(
            "If + dạng quá khứ đi với would/could/might + động từ. Quá khứ ở đây tạo khoảng cách giả định, không chỉ thời gian đã qua.",
            "If + past form combines with would/could/might + base verb. Here the past form creates hypothetical distance rather than simply past time.",
            "if加过去形式与would/could/might加动词原形搭配；这里的过去形式表示假设距离，不只是过去时间。",
          ),
          examples: [
            ex(
              "If we owned a van, we could reach more residents.",
              "Nếu có xe, chúng tôi có thể phục vụ thêm cư dân.",
              "如果有面包车，我们就能服务更多居民。",
            ),
            ex(
              "If only two people drove, the service might become fragile.",
              "Nếu chỉ hai người lái, dịch vụ có thể dễ bị gián đoạn.",
              "如果只有两人驾驶，服务可能变得不稳定。",
            ),
          ],
        },
        {
          title: l(
            "Quá khứ khác và kết quả có thể",
            "Alternative pasts and possible results",
            "不同的过去与可能结果",
          ),
          explanation: l(
            "If + had + phân từ đi với would/could/might have + phân từ. Chọn might khi bằng chứng không đủ bảo đảm kết quả.",
            "If + had + participle combines with would/could/might have + participle. Choose might when evidence cannot guarantee the imagined result.",
            "if加had和分词与would/could/might have加分词搭配；证据无法保证想象结果时使用might。",
          ),
          examples: [
            ex(
              "If we had phoned residents, we might have chosen a better time.",
              "Nếu đã gọi cư dân, chúng tôi có thể đã chọn giờ tốt hơn.",
              "如果给居民打过电话，我们可能会选更合适的时间。",
            ),
            ex(
              "We could have tested demand if we had recorded unanswered requests.",
              "Chúng tôi đã có thể kiểm tra nhu cầu nếu ghi yêu cầu chưa đáp ứng.",
              "如果记录了未满足的请求，我们本可以测试需求。",
            ),
          ],
        },
      ],
      pronunciation: [
        {
          text: "If we had asked, we might have understood.",
          guide: l(
            "Nhấn ASKED và UNDERSTOOD; đọc had và have nhẹ nhưng không bỏ chúng vì chúng giữ mốc quá khứ giả định.",
            "Stress ASKED and UNDERSTOOD; reduce had and have without deleting them because they carry the unreal-past structure.",
            "重读ASKED和UNDERSTOOD，had和have可弱读但不能省掉，它们体现过去反事实结构。",
          ),
        },
      ],
      tasks: [
        task(
          "writing",
          l(
            "Viết 140–220 từ so sánh hai cách mở rộng dịch vụ hư cấu: giả định, hai giới hạn, bài học phản thực từ quá khứ và thử nghiệm đề xuất có tiêu chí.",
            "Write 140–220 words comparing two imagined service expansions: examine assumptions, two constraints, a past counterfactual lesson and a proposed test with criteria.",
            "用140–220词比较两种虚构服务扩展办法，分析假设、两个限制、一个过去反事实教训及有标准的试行。",
          ),
          "A delivery service could make our tool library more accessible, but buying a van is not the only way forward. If we owned one, we could carry larger equipment, although maintenance and volunteer availability would become continuing responsibilities. If we partnered with the bicycle group, we could test demand at a lower initial commitment. That option would exclude heavy items, so the limits would need to be clear. The winter collection trial offers a useful warning. If we had spoken to residents before choosing Saturday mornings, we might have selected a more convenient time. Low attendance did not prove that nobody wanted the service. I recommend a four-week bicycle trial with phone and online feedback. We should record completed deliveries, requests we cannot meet and volunteer time. If larger-item requests are frequent, we can examine a van using that evidence. The purpose is to learn which needs we can meet reliably, rather than promise universal delivery from the beginning.",
          [
            l(
              "Hai phương án được so theo giả định và giới hạn.",
              "Both options are compared through assumptions and constraints.",
              "按假设与限制比较两种方案。",
            ),
            l(
              "Phản thực quá khứ không khẳng định kết quả chắc chắn.",
              "The past counterfactual does not claim a guaranteed result.",
              "过去反事实不宣称确定结果。",
            ),
            l(
              "Thử nghiệm có thời hạn và bằng chứng cần thu.",
              "The trial has a duration and evidence to collect.",
              "试行有期限和需收集的证据。",
            ),
          ],
        ),
        task(
          "speaking",
          l(
            "Nói 100–170 từ trong cuộc họp: bảo vệ một phương án nhưng nhận giới hạn, rồi nêu bài học nếu lần trước làm khác.",
            "In 100–170 words, defend an option while acknowledging a limit, then explain what a different past choice might have taught us.",
            "用100–170词在会上支持一个方案并承认限制，再说明若过去选择不同可能获得什么教训。",
          ),
          "I would start with the bicycle partnership rather than buy a van immediately. If the groups worked together, we could learn about demand without taking on parking and maintenance from the start. Some heavier tools would still be excluded, and we should say that clearly. I also think we need to change how we invite feedback. If we had called residents before the winter trial, we might have understood why Saturday collections attracted so few people. We cannot assume that the same schedule suits everyone. Let's test the partnership for a month, record requests we cannot fulfil and then decide whether a larger service is justified. That would make the next decision less dependent on guesses.",
          [
            l(
              "Lập trường kèm giới hạn thực tế.",
              "The preferred option includes a realistic limitation.",
              "偏好方案包含实际限制。",
            ),
            l(
              "Dùng loại hai và ba đúng điểm nhìn.",
              "Second and third conditionals match their viewpoints.",
              "第二、第三条件句符合各自视角。",
            ),
            l(
              "Kết thúc bằng đề xuất kiểm chứng giả định.",
              "The ending proposes a way to test an assumption.",
              "结尾提出检验假设的办法。",
            ),
          ],
        ),
      ],
      review: [
        l(
          "Dạng quá khứ có đang nói thời gian hay khoảng cách giả định?",
          "Does the past form express time or hypothetical distance here?",
          "此处过去形式表达时间还是假设距离？",
        ),
        l(
          "Tôi có khẳng định chắc điều không thể quan sát trong quá khứ khác?",
          "Am I claiming certainty about an unobserved alternative past?",
          "我是否对无法观察的另一种过去作了确定断言？",
        ),
      ],
    },
  }),
  lesson(3, {
    title: l(
      "Khi nhãn trưng bày chưa kể đủ",
      "When a museum label is incomplete",
      "博物馆标签尚未说全时",
    ),
    skill: "reading",
    minutes: 35,
    text: `A local museum is revising the labels beside several objects in its craft collection. For years, one wooden box was described as a gift from a travelling merchant in the early twentieth century. The label sounded definite, although the museum's records contained only a brief note written decades after the box arrived. No letter from the merchant had been preserved.

A volunteer researcher, Lena, has found a photograph showing a similar box in a family workshop. The photograph is dated earlier than the museum's donation note. She has also interviewed a descendant who believes that the box was made by her grandfather. The interview offers useful context, but it does not by itself establish that the photographed box and the museum object are the same.

The museum team wants to make the uncertainty visible. Instead of saying that the box was definitely donated by the merchant, a draft label says it is believed to have entered the collection through him. Another sentence explains that the maker has not been identified with confidence. Lena worries that this wording may still give too much weight to a weak donation record, while the family account sounds like an optional addition.

At a meeting, the curator distinguishes three claims: who made the box, how it reached the museum and who once owned it. Evidence for one claim does not automatically settle the others. The team agrees to place the photograph and the family's account beside the object, clearly naming their sources and limits. Visitors will be invited to compare the accounts rather than accept a single polished story.

The revised display will not resolve every question, and it should not pretend to do so. However, uncertainty need not make the object less interesting. It can show how historical knowledge is built, challenged and revised when additional evidence becomes available. A careful label is not simply shorter than a report; it is a public choice about what to state, what to attribute and what to leave open.`,
    translation: [
      "Một bảo tàng địa phương sửa nhãn cạnh các đồ vật trong bộ sưu tập thủ công. Nhiều năm, hộp gỗ được mô tả là quà của thương nhân du hành đầu thế kỷ hai mươi. Nhãn nghe chắc chắn dù hồ sơ chỉ có ghi chú ngắn viết nhiều thập kỷ sau khi hộp đến; không còn thư của thương nhân. Nghiên cứu viên tình nguyện Lena tìm được ảnh có hộp tương tự trong xưởng gia đình, chụp trước ghi chú tặng. Cô cũng phỏng vấn hậu duệ tin rằng ông mình làm hộp. Lời kể hữu ích nhưng không tự xác định hộp trong ảnh và đồ bảo tàng là một. Nhóm muốn thể hiện sự chưa chắc. Thay vì khẳng định thương nhân đã tặng, nhãn dự thảo nói người ta tin hộp vào bộ sưu tập qua ông. Câu khác cho biết chưa xác định chắc người làm. Lena lo cách này vẫn đặt nặng ghi chú yếu, trong khi lời gia đình giống phần phụ. Người phụ trách phân biệt ba điều: ai làm, hộp đến bảo tàng thế nào, ai từng sở hữu. Bằng chứng cho một điều không tự giải quyết hai điều còn lại. Nhóm đồng ý trưng ảnh và lời gia đình cạnh vật, nêu rõ nguồn và giới hạn. Khách được mời so sánh các bản kể thay vì nhận một chuyện trau chuốt. Trưng bày mới không giải đáp mọi câu hỏi và không nên giả như có. Nhưng điều chưa chắc không nhất thiết làm vật kém thú vị: nó cho thấy kiến thức lịch sử được xây, chất vấn và sửa khi thêm bằng chứng. Nhãn cẩn trọng không chỉ ngắn hơn báo cáo; đó là lựa chọn công khai về điều khẳng định, điều cần gắn nguồn và điều để mở.",
      "一家本地博物馆正在修改工艺品藏品的标签。多年来，一个木盒被描述为二十世纪初一位旅行商人赠送的礼物。标签语气肯定，但档案只有木盒入馆数十年后写下的简短记录，没有保存商人的信。志愿研究者莉娜发现一张家庭作坊照片，里面有相似木盒，日期早于捐赠记录。她还采访了一位后代，对方相信木盒由祖父制作。访谈提供背景，却无法单独证明照片里的木盒就是馆藏物件。团队希望让不确定性可见。新标签不再肯定说商人捐赠，而说木盒‘被认为经由他进入收藏’；另一句说明制作者尚未被可靠识别。莉娜担心这种写法仍让薄弱记录占过大分量，而家族叙述像可有可无的补充。会上，策展人区分三个问题：谁制作、如何入馆、谁曾拥有。一个问题的证据不会自动解决其他问题。团队同意把照片和家族叙述放在物件旁，明确标明来源与局限，邀请访客比较不同叙述，而不是接受唯一流畅故事。新展示不会解决全部疑问，也不应假装能解决。不过，不确定性不一定使物件失去趣味，反而可展示历史知识如何随新证据建立、受到质疑和修改。谨慎的标签不只是缩短的报告，更是面向公众决定哪些可直接陈述、哪些需注明来源、哪些应保留开放。",
    ],
    explanation: l(
      "Bị động với động từ thuật lại như is believed/reported cho biết phát biểu được gắn nguồn, không biến nó thành sự thật. To have + phân từ chỉ sự kiện trước phát biểu hiện tại. Phân biệt các loại bằng chứng và điều mỗi nguồn thực sự hỗ trợ.",
      "Reporting passives such as is believed/reported attribute claims rather than make them true. To have + participle places the claimed event earlier. Distinguish evidence types and the specific claim each supports.",
      "is believed/reported等转述被动只归属说法，不使其自动成为事实。to have加分词表示被谈论事件更早发生。区分证据类型及各自支持的具体主张。",
    ),
    vocabulary: [
      v("collection", "bộ sưu tập", "a group of preserved objects", "藏品集合"),
      v("merchant", "thương nhân", "a person trading goods", "商人"),
      v("preserved", "được lưu giữ", "kept from loss or damage", "保存的"),
      v("descendant", "hậu duệ", "a later member of a family line", "后代"),
      v("establish", "xác lập", "show convincingly with evidence", "确立"),
      v("identified", "được xác định", "recognised or named", "已识别的"),
      v(
        "curator",
        "người phụ trách trưng bày",
        "a person responsible for a museum collection",
        "策展人",
      ),
      v(
        "attribute",
        "gắn nguồn",
        "state who a claim or work comes from",
        "注明来源",
      ),
      v(
        "accounts",
        "bản kể",
        "descriptions of events from a viewpoint",
        "叙述",
      ),
      v(
        "polished",
        "trau chuốt",
        "made smooth and convincing in presentation",
        "润色的",
      ),
      v(
        "revised",
        "được sửa lại",
        "changed after further consideration",
        "修订的",
      ),
      v(
        "confidence",
        "độ chắc chắn",
        "a justified degree of certainty",
        "把握程度",
      ),
    ],
    questions: [
      c(
        "Why was the original label too definite?",
        [
          "Its record was brief, late and unsupported by a preserved letter.",
          "The family interview dated the donation more precisely than the record.",
          "The photograph identified the museum object without further comparison.",
        ],
        "Its record was brief, late and unsupported by a preserved letter.",
        "The certainty of the label exceeded the stated documentary evidence.",
      ),
      c(
        "What can the interview establish on its own?",
        [
          "A descendant's belief and family context",
          "A verified link between the photograph and the displayed box",
          "The collection record's account of the transfer",
        ],
        "A descendant's belief and family context",
        "The text explicitly limits what the interview can prove.",
      ),
      c(
        "What does Lena question about the draft?",
        [
          "It may still privilege a weak donation record.",
          "It gives the interview more authority than the donation record.",
          "It treats an approximate production date as the exact transfer date.",
        ],
        "It may still privilege a weak donation record.",
        "Attribution alone does not resolve how much weight each account receives.",
      ),
      c(
        "Which sentence reports a current belief about a completed earlier event?",
        [
          "The box is believed to have entered the collection through him.",
          "The box was reported to be entering the collection at the time.",
          "The box is expected to enter the collection next year.",
        ],
        "The box is believed to have entered the collection through him.",
        "Is believed attributes the claim; to have entered places the event earlier.",
      ),
      c(
        "Why distinguish making, transfer and ownership?",
        [
          "Evidence about one does not automatically prove the others.",
          "Identifying the maker would establish how the museum acquired it.",
          "The donation record is enough to settle the maker's identity.",
        ],
        "Evidence about one does not automatically prove the others.",
        "The curator separates claims so the relevant evidence can be assessed.",
      ),
      c(
        "What is the revised display trying to achieve?",
        [
          "Allow informed comparison with visible uncertainty",
          "Resolve the disagreement by preferring the earlier published account",
          "Replace the donation record with the descendant's account",
        ],
        "Allow informed comparison with visible uncertainty",
        "Sources and limits are made visible rather than hidden behind one story.",
      ),
      t(
        "Complete the reporting passive: The maker ___ with confidence. (not / identify; present perfect passive)",
        "has not been identified",
        "Has not been + participle describes an identification not established up to now.",
      ),
    ],
    unit: {
      objectives: [
        l(
          "Thuật lại phát biểu với nguồn và mức chắc chắn phù hợp.",
          "Report claims with suitable attribution and certainty.",
          "以合适来源和确定程度转述主张。",
        ),
        l(
          "So sánh bằng chứng mà không nhập các câu hỏi khác nhau.",
          "Compare evidence without merging different questions.",
          "比较证据而不混同不同问题。",
        ),
      ],
      teachingPoints: [
        {
          title: l("Bị động thuật lại", "Reporting passives", "转述被动"),
          explanation: l(
            "It is believed that... hoặc subject is believed to... tạo khoảng cách với phát biểu. Không dùng hình thức này để che thiếu nguồn.",
            "It is believed that... or subject is believed to... creates distance from a claim. Do not use the form to hide an absent source.",
            "it is believed that或主语加is believed to与主张保持距离；不能借结构隐去缺失来源。",
          ),
          examples: [
            ex(
              "The box is believed to have arrived through a merchant.",
              "Người ta tin hộp đến qua một thương nhân.",
              "木盒被认为经由一位商人入馆。",
            ),
            ex(
              "It is reported that the label was written much later.",
              "Theo báo cáo, nhãn được viết muộn hơn nhiều.",
              "据报告，标签是在很久以后写的。",
            ),
          ],
        },
        {
          title: l(
            "Bằng chứng cho đúng câu hỏi",
            "Evidence for the right question",
            "针对正确问题的证据",
          ),
          explanation: l(
            "May suggest chỉ dấu hiệu; does not establish giới hạn. Tách ai làm, ai sở hữu và quá trình chuyển giao trước khi tổng hợp.",
            "May suggest signals an indication; does not establish limits it. Separate maker, ownership and transfer before drawing a combined conclusion.",
            "may suggest表示迹象，does not establish限制结论；先区分制作者、所有者和转移过程，再综合判断。",
          ),
          examples: [
            ex(
              "The photograph may suggest a family connection, but it does not establish ownership.",
              "Ảnh có thể gợi liên hệ gia đình nhưng không xác lập sở hữu.",
              "照片可能提示家族联系，但不能确立所有权。",
            ),
            ex(
              "According to the descendant, her grandfather made a similar box.",
              "Theo hậu duệ, ông cô làm một hộp tương tự.",
              "据那位后代说，她祖父做过相似木盒。",
            ),
          ],
        },
      ],
      pronunciation: [
        {
          text: "It is believed to have arrived earlier, but that has not been established.",
          guide: l(
            "Nhấn BELIEVED đối lập NOT ESTABLISHED; nối to have nhẹ, không làm người nghe nhầm suy đoán thành xác nhận.",
            "Contrast BELIEVED with NOT ESTABLISHED; link to have lightly while keeping the uncertainty audible.",
            "对比重读BELIEVED和NOT ESTABLISHED，to have轻连读，同时让不确定性清楚可听。",
          ),
        },
      ],
      tasks: [
        task(
          "writing",
          l(
            "Viết nhãn/bản ghi 140–220 từ cho đồ vật hư cấu có hai nguồn khác nhau: gắn nguồn, phân biệt điều biết và chưa biết, tránh khẳng định một nguồn chứng minh tất cả.",
            "Write a 140–220-word label or note for an imagined object with two differing sources: attribute them, separate known and unknown details and avoid treating one source as proof of everything.",
            "为有两个不同来源的虚构物件写140–220词标签或说明，注明来源，区分已知与未知，不把一种来源当成全部证明。",
          ),
          "This wooden box entered the museum collection before the first surviving catalogue was written. A later note describes it as a gift from a travelling merchant, but no original letter has been found. The box is therefore believed to have reached the museum through him, rather than being confirmed as his personal donation. A family photograph shows a similar object in a workshop at an earlier date. According to a descendant, her grandfather made boxes of this design. The photograph supports a possible family connection, although it does not establish that this is the same box or identify its owners. Visitors can view both sources beside the object. The museum is continuing to investigate the maker, the route into the collection and earlier ownership as separate questions. This display presents the available evidence and its limits. It does not offer a final history, and the account may be revised if additional records become available.",
          [
            l(
              "Hai nguồn được gắn tên và giới hạn.",
              "Both sources are attributed and their limits explained.",
              "注明两个来源并解释局限。",
            ),
            l(
              "Bị động thuật lại phân biệt niềm tin với xác nhận.",
              "Reporting passives distinguish belief from confirmation.",
              "转述被动区分信念与确认。",
            ),
            l(
              "Kết luận không vượt điều nguồn hỗ trợ.",
              "Conclusions do not exceed what the sources support.",
              "结论不超出来源所支持的范围。",
            ),
          ],
        ),
        task(
          "speaking",
          l(
            "Nói 100–170 từ giải thích vì sao phải sửa một nhãn chắc chắn quá mức; nêu hai nguồn, ba câu hỏi và cách trưng bày công bằng hơn.",
            "In 100–170 words, explain why an overconfident label needs revision: discuss two sources, distinct questions and a fairer presentation.",
            "用100–170词解释为何要修改过度肯定的标签，讨论两个来源、不同问题和更公平的呈现。",
          ),
          "I support revising the label because its certainty is stronger than the surviving evidence. The donation note was written decades later, while the family photograph suggests another connection without proving the object's identity. We should not simply replace one definite story with another. Who made the box, who owned it and how it reached the museum are separate questions. The new display could present the photograph and the note together, naming their dates and limits. A reporting phrase such as is believed to have arrived would be appropriate only if we explain whose belief it represents. Making uncertainty visible can help visitors understand the investigation rather than leave them with a misleadingly complete story.",
          [
            l(
              "Phân biệt ít nhất hai phát biểu cần bằng chứng riêng.",
              "At least two claims requiring separate evidence are distinguished.",
              "区分至少两项需要不同证据的主张。",
            ),
            l(
              "Đề xuất trình bày nguồn một cách công bằng.",
              "The proposed presentation treats sources fairly.",
              "建议的呈现方式公平对待来源。",
            ),
            l(
              "Ngữ điệu và từ giới hạn giữ mức chắc chắn phù hợp.",
              "Intonation and limiting language preserve appropriate certainty.",
              "语调和限定表达保持恰当确定程度。",
            ),
          ],
        ),
      ],
      review: [
        l(
          "Phát biểu bị động của tôi đang gắn nguồn nào?",
          "Which source does my reporting passive attribute the claim to?",
          "我的转述被动把主张归于哪个来源？",
        ),
        l(
          "Tôi có suy từ người làm sang sở hữu khi chưa đủ bằng chứng?",
          "Have I inferred ownership from making without enough evidence?",
          "我是否证据不足就从制作推断所有权？",
        ),
      ],
    },
  }),
  lesson(4, {
    title: l(
      "Tìm tệp mất mà không đổ lỗi",
      "The missing presentation file",
      "失踪的演示文件",
    ),
    skill: "reading",
    minutes: 35,
    text: `An hour before a client presentation, Noor opened the project folder and found that the final slide file was missing. Several earlier drafts remained, but none contained the corrected prices and photographs. Her first thought was that someone had deleted the file while tidying the folder. It was a possible explanation, not yet a fact.

The team collected the information they could check. Printed handouts contained the corrected prices, so a suitable version must have existed when those pages were produced that morning. An email sent at ten included a link, but the link now opened an empty location. That suggested that the file might have been moved or renamed. It did not identify who had done it, and the shared account could not distinguish individual users.

One colleague remembered working offline on a laptop the previous evening. She might have saved the changes locally rather than in the shared folder. Another had renamed several files to make their titles clearer. He could have changed the presentation's location accidentally, but he could not remember doing so. Noor resisted the temptation to treat the most confident speaker as the most reliable witness.

They searched the local laptop and found a version with the right photographs but old prices. It could not have been the source of the morning's handouts, because those showed the corrections. A recent backup contained the missing final version under a new title. The team restored it and checked the slides against the handouts before the meeting began.

The immediate problem was solved, but the exact sequence remained uncertain. Rather than announce that one person must have caused it, Noor recorded what was known and what was only inferred. The team agreed to stop using a shared editing account and to keep clearer version names. A convincing explanation can guide a search; it should not become an accusation until the evidence supports that stronger claim.`,
    translation: [
      "Một giờ trước buổi trình bày với khách hàng, Noor mở thư mục và thấy tệp slide cuối mất. Những bản cũ vẫn còn nhưng không có giá và ảnh đã sửa. Cô nghĩ có thể ai đã xóa khi dọn thư mục; đó mới là khả năng, chưa phải sự thật. Nhóm thu thông tin kiểm tra được. Tài liệu in có giá đã sửa, nên lúc in buổi sáng chắc phải có một bản phù hợp. Email lúc mười giờ có liên kết nhưng giờ mở vị trí trống. Điều này gợi tệp có thể đã bị chuyển hoặc đổi tên, không cho biết ai làm; tài khoản chung không phân biệt người dùng. Một đồng nghiệp nhớ làm ngoại tuyến trên laptop tối trước. Cô có thể lưu sửa tại máy thay vì thư mục chung. Người khác đổi tên vài tệp cho rõ; anh có thể vô tình chuyển nơi trình bày nhưng không nhớ. Noor tránh xem người nói tự tin nhất là nhân chứng đáng tin nhất. Họ tìm laptop và thấy ảnh đúng nhưng giá cũ. Bản này không thể là nguồn tài liệu sáng vì bản in có sửa giá. Bản sao lưu gần đây có bản cuối mất dưới tên mới. Nhóm khôi phục và đối chiếu trước cuộc họp. Sự cố đã giải quyết nhưng trình tự chính xác còn chưa chắc. Thay vì tuyên bố một người chắc chắn gây ra, Noor ghi điều biết và điều chỉ suy luận. Nhóm thống nhất không dùng chung tài khoản chỉnh sửa và đặt tên phiên bản rõ hơn. Giải thích thuyết phục có thể dẫn tìm kiếm; không nên thành buộc tội khi bằng chứng chưa hỗ trợ phát biểu mạnh đó.",
      "客户演示前一小时，努尔打开项目文件夹，发现最终幻灯片文件不见了。早期草稿还在，却没有修改后的价格和照片。她首先想到有人整理文件夹时删了文件，但这只是可能解释，还不是事实。团队收集可核查信息。打印讲义有修正价格，因此早晨打印时必定存在合适版本。十点邮件包含链接，如今却打开空位置，说明文件可能被移动或改名，但无法识别是谁操作，共用账号也分不清个人。一位同事记得前一晚在笔记本电脑上离线工作，可能把修改保存在本地。另一位给若干文件改了更清晰的名字，可能误改演示文件位置，却不记得是否做过。努尔没有把最自信的说话者当成最可靠证人。他们在本地电脑找到照片正确、价格却旧的版本。它不可能是早晨讲义来源，因为讲义已有更正。近期备份里有失踪的最终版本，只是名字变了。团队恢复文件，开会前与讲义逐项核对。眼前问题解决了，准确过程仍不确定。努尔没有宣称某个人一定造成问题，而记录已知事实与推论。团队同意停止共用编辑账号，并采用更清楚的版本名。有说服力的解释可指导搜索，但证据支持更强主张之前，不应变成指控。",
    ],
    explanation: l(
      "Must have + phân từ diễn đạt suy luận quá khứ chắc từ bằng chứng; might/could have nêu khả năng; cannot have loại trừ. Mức chắc phải theo bằng chứng, không theo tự tin của người nói.",
      "Must have + participle gives a strong past inference; might/could have offers a possibility; cannot have excludes one. The evidence, not the speaker's confidence, should determine the strength.",
      "must have加分词表达强的过去推论，might/could have表示可能，cannot have排除可能。强度应由证据决定，而非说话者自信。",
    ),
    vocabulary: [
      v("drafts", "bản nháp", "unfinished versions of a document", "草稿"),
      v("corrected", "đã sửa đúng", "changed to remove an error", "已更正的"),
      v(
        "handouts",
        "tài liệu phát tay",
        "printed material given to an audience",
        "讲义",
      ),
      v("renamed", "đã đổi tên", "given a different name", "重新命名的"),
      v(
        "shared account",
        "tài khoản chung",
        "a login used by several people",
        "共用账号",
      ),
      v("accidentally", "vô tình", "without intending the result", "意外地"),
      v(
        "witness",
        "người chứng kiến",
        "someone describing what they observed",
        "见证者",
      ),
      v("backup", "bản sao lưu", "a saved copy for recovery", "备份"),
      v(
        "restored",
        "đã khôi phục",
        "brought back to an earlier available state",
        "恢复的",
      ),
      v("sequence", "trình tự", "the order in which events happened", "顺序"),
      v(
        "inferred",
        "được suy luận",
        "concluded from evidence rather than directly observed",
        "推断的",
      ),
      v(
        "accusation",
        "lời buộc tội",
        "a claim that someone caused wrongdoing",
        "指控",
      ),
    ],
    questions: [
      c(
        "What do the corrected handouts strongly support?",
        [
          "A suitable version existed when they were printed.",
          "Noor must have printed them from the laptop copy.",
          "The shared link must have contained the final version all evening.",
        ],
        "A suitable version existed when they were printed.",
        "The handouts support the existence of corrected content, not the identity of an editor.",
      ),
      c(
        "Why is the empty link insufficient to identify a person?",
        [
          "It shows a changed location without a unique user record.",
          "A missing file distinguishes deletion from renaming.",
          "The time of the change is enough to identify who made it.",
        ],
        "It shows a changed location without a unique user record.",
        "A shared account and empty location cannot attribute an action confidently.",
      ),
      c(
        "Why could the laptop version not be the handout source?",
        [
          "Its prices were still old.",
          "It had photographs.",
          "It was stored offline.",
        ],
        "Its prices were still old.",
        "The content mismatch, not offline storage alone, excludes that version.",
      ),
      c(
        "Which claim is appropriately tentative?",
        [
          "Someone might have renamed the file.",
          "The colleague who noticed the problem must have caused it.",
          "The printed handouts identify who changed the shared link.",
        ],
        "Someone might have renamed the file.",
        "Might have matches a plausible explanation that has not been proved.",
      ),
      c(
        "What did the backup establish?",
        [
          "The final version was recoverable under a different title.",
          "The exact identity of the person who changed it",
          "That the original link had never been changed",
        ],
        "The final version was recoverable under a different title.",
        "Recovery solved availability without fully reconstructing the sequence.",
      ),
      c(
        "What is Noor's main reasoning principle?",
        [
          "Separate checked facts from inferences before assigning responsibility.",
          "Select the most likely account before checking competing explanations.",
          "Treat a recoverable file as proof of who changed its location.",
        ],
        "Separate checked facts from inferences before assigning responsibility.",
        "Possible explanations help investigation but need stronger evidence for accusation.",
      ),
      t(
        "Complete a negative past deduction: The old-price version ___ the source of the corrected handouts. (cannot / be)",
        "cannot have been",
        "Cannot have been excludes a past possibility contradicted by the content.",
      ),
    ],
    unit: {
      objectives: [
        l(
          "Dùng tình thái suy luận quá khứ theo độ mạnh bằng chứng.",
          "Use past deduction modals according to evidence strength.",
          "按证据强度使用过去推断情态表达。",
        ),
        l(
          "Giải thích vì sao một khả năng bị loại mà không quy lỗi vô căn cứ.",
          "Explain why a possibility is excluded without unsupported blame.",
          "解释排除某种可能的理由，不作无据归责。",
        ),
      ],
      teachingPoints: [
        {
          title: l(
            "Thang mức chắc chắn",
            "A scale of certainty",
            "确定程度的层次",
          ),
          explanation: l(
            "Must have chỉ suy luận mạnh, không phải nghĩa vụ quá khứ. Might/could have giữ khả năng mở; cannot have cần bằng chứng mâu thuẫn.",
            "Must have expresses a strong inference, not a past obligation. Might/could have keeps an option open; cannot have needs contradictory evidence.",
            "must have表示强推断，不是过去义务；might/could have保留可能，cannot have需要反证。",
          ),
          examples: [
            ex(
              "A corrected version must have existed when the handouts were printed.",
              "Chắc phải có bản đã sửa lúc tài liệu được in.",
              "打印讲义时一定存在修正版本。",
            ),
            ex(
              "She might have saved the file on her laptop.",
              "Cô ấy có thể đã lưu tệp trên laptop.",
              "她可能把文件存在了电脑本地。",
            ),
          ],
        },
        {
          title: l(
            "Suy luận có căn cứ và giới hạn",
            "Evidence-linked inference and limits",
            "与证据相连的推论及限制",
          ),
          explanation: l(
            "Nêu because để gắn suy luận với dấu hiệu. Phân biệt xác định phiên bản với xác định người thao tác.",
            "Use because to connect an inference to its basis. Identifying a version is different from identifying an actor.",
            "用because把推论与依据连接；识别版本不同于识别操作者。",
          ),
          examples: [
            ex(
              "It cannot have been the old draft because the prices are different.",
              "Không thể là bản cũ vì giá khác.",
              "不可能是旧稿，因为价格不同。",
            ),
            ex(
              "The file was recovered, but the person who moved it has not been identified.",
              "Tệp đã khôi phục nhưng chưa xác định người chuyển.",
              "文件恢复了，但移动它的人尚未确定。",
            ),
          ],
        },
      ],
      pronunciation: [
        {
          text: "It might have been moved; it cannot have been that draft.",
          guide: l(
            "Nhấn MIGHT và CANNOT cùng MOVED/DRAFT; giữ have nhẹ nhưng phát đủ để người nghe nhận suy luận quá khứ.",
            "Stress MIGHT and CANNOT alongside MOVED/DRAFT; keep have light but audible to mark past deduction.",
            "重读MIGHT、CANNOT及MOVED、DRAFT；have弱读但保留，标明过去推断。",
          ),
        },
      ],
      tasks: [
        task(
          "writing",
          l(
            "Viết bản ghi 140–220 từ về sự cố hư cấu: hai điều kiểm tra được, hai khả năng, một loại trừ có lý do và hành động phòng ngừa; không gán lỗi người chưa xác định.",
            "Write a 140–220-word incident note: give two checked facts, two possibilities, one reasoned exclusion and a preventive action; do not blame an unidentified person.",
            "写140–220词虚构事件记录，包含两个核实事实、两种可能、一个有理由的排除及预防行动，不归责尚未确认的人。",
          ),
          "The final presentation was unavailable in the shared folder at eleven this morning. Printed handouts contained the corrected prices, so an updated version must have existed earlier. The link in the ten o'clock email now opens an empty location. The file might have been moved during folder organisation, or the title could have been changed without updating the link. The laptop draft cannot have been the source of the handouts because it still contained the old prices. A backup provided the final version under a different name, and we checked its content before using it. This establishes recovery, but it does not identify who changed the location. The shared account prevents a confident attribution. We should record this limitation rather than turn a possible explanation into an accusation. For future work, I recommend individual editing accounts, a final-version folder and a short check of presentation links before client meetings. These steps respond to the observed weakness without depending on an unproved story.",
          [
            l(
              "Dữ kiện và suy luận tách rõ, có lý do cho loại trừ.",
              "Facts and inferences are separated with a reasoned exclusion.",
              "区分事实与推论，排除有理由。",
            ),
            l(
              "Tình thái phù hợp bằng chứng và thời điểm quá khứ.",
              "Modal strength and past forms match the evidence.",
              "情态强度与过去形式符合证据。",
            ),
            l(
              "Hành động phòng ngừa xử lý điểm yếu đã quan sát.",
              "Prevention addresses the observed weakness.",
              "预防行动针对已观察到的弱点。",
            ),
          ],
        ),
        task(
          "speaking",
          l(
            "Nói 100–170 từ trong cuộc họp sự cố: nêu điều chắc, điều có thể và điều không thể; đưa bước tiếp mà không gây buộc tội.",
            "In 100–170 words, brief a team after an incident: distinguish what is strong, possible and excluded; propose a next step without accusation.",
            "用100–170词汇报事件，区分有力推断、可能情况和已排除情况，并不带指控地提出下一步。",
          ),
          "We have recovered the final slides, so the client meeting can go ahead. The corrected handouts show that an updated version must have existed this morning. It might have been moved or renamed afterwards, but the empty link does not tell us who did that. The laptop copy cannot have been the printed source because its prices were still old. I would avoid naming a responsible person until we have better evidence. What we can do now is check the recovered file against the handouts and confirm every link. Afterwards, we should use individual accounts and clearer version names. That responds to the process problem rather than relying on a guess about someone's actions.",
          [
            l(
              "Ba mức kết luận được phân biệt.",
              "Three levels of conclusion are distinguished.",
              "区分三个结论层次。",
            ),
            l(
              "Lý do được truyền rõ, không dựa vào người nói tự tin.",
              "The reasoning is explicit rather than based on confidence.",
              "理由明确，不依赖说话者自信。",
            ),
            l(
              "Giọng văn trung lập và kết thúc bằng bước khả thi.",
              "Neutral tone leads to a feasible next action.",
              "语气中立，结尾提出可行行动。",
            ),
          ],
        ),
      ],
      review: [
        l(
          "Must have đang là suy luận hay tôi đã nhầm thành nghĩa vụ?",
          "Is must have a deduction here, or have I confused it with obligation?",
          "这里must have是推断，还是我误当成义务？",
        ),
        l(
          "Bằng chứng có thực sự xác định người, hay chỉ xác định tệp?",
          "Does the evidence identify a person or only a file?",
          "证据识别的是人，还是仅仅文件？",
        ),
      ],
    },
  }),
  lesson(5, {
    title: l(
      "Tham gia không chỉ là bật micro",
      "Participation beyond an open microphone",
      "参与不只是打开麦克风",
    ),
    skill: "reading",
    minutes: 35,
    text: `When a college moved a discussion seminar online, the tutor assumed that participation would become easier. Students could join from different places, and the platform allowed everyone to speak without travelling to campus. Although the arrangement removed one barrier, it introduced others that were less immediately visible.

Several students shared accommodation and could not find a quiet room. One used a phone with an unreliable connection, while another found rapid spoken exchanges difficult to follow. A student who rarely spoke during the live session submitted thoughtful comments afterwards. Her silence had initially been interpreted as lack of preparation, even though her written work suggested the opposite.

Having read the students' feedback, the tutor changed the session design. Questions were shared in advance so that participants could prepare examples. A short written response was allowed before the live discussion, and contributions in the chat were treated as part of the conversation rather than as secondary remarks. Students were still expected to engage with other people's ideas; the changes did not turn the seminar into a collection of unrelated messages.

Some participants preferred the original format because it felt spontaneous. Others worried that prepared responses might sound rehearsed. The tutor acknowledged those concerns but distinguished preparation from memorisation. Whereas a memorised answer may avoid responding to a new point, a prepared example can help a speaker explain a view more clearly. The aim was to create several ways into the same discussion, not to remove the need for interaction.

By the end of the month, more students had contributed, though counting messages alone did not show the quality of engagement. The tutor therefore reviewed whether contributions referred to previous ideas, asked meaningful questions or developed an argument. Despite the extra planning, she considered the approach worth continuing. Access was not simply permission to enter a call; it was the ability to participate in a way that others could recognise and respond to.`,
    translation: [
      "Khi một trường chuyển seminar thảo luận lên mạng, giảng viên nghĩ tham gia sẽ dễ hơn: sinh viên vào từ nhiều nơi và nói mà không phải đến trường. Dù bỏ được một rào cản, cách này tạo rào cản khác ít thấy ngay. Vài sinh viên ở chung, không tìm được phòng yên. Một người dùng điện thoại mạng kém, người khác khó theo trao đổi nói nhanh. Một sinh viên hiếm nói trong buổi trực tiếp lại nộp ý kiến sâu sau đó. Ban đầu sự im lặng bị hiểu là chưa chuẩn bị, dù bài viết gợi ngược lại. Sau khi đọc phản hồi, giảng viên đổi thiết kế: chia sẻ câu hỏi trước để chuẩn bị ví dụ, cho gửi đáp án ngắn trước buổi trực tiếp và xem chat là phần cuộc nói chuyện chứ không ý kiến phụ. Sinh viên vẫn phải tương tác với ý tưởng khác; không biến seminar thành tin rời. Một số thích cách cũ vì tự phát; người khác lo câu chuẩn bị sẽ như học thuộc. Giảng viên thừa nhận nhưng phân biệt chuẩn bị với thuộc lòng. Câu học thuộc có thể tránh đáp điểm mới, còn ví dụ chuẩn bị giúp giải thích rõ. Mục tiêu là nhiều lối vào cùng thảo luận, không bỏ tương tác. Cuối tháng có thêm người góp, nhưng đếm tin không cho chất lượng. Vì vậy cô xem ý kiến có nhắc ý trước, hỏi có nghĩa hoặc phát triển lập luận không. Dù lập kế hoạch thêm, cô thấy đáng tiếp tục. Tiếp cận không chỉ là được vào cuộc gọi, mà là có thể tham gia theo cách người khác nhận và phản hồi.",
      "学院把讨论课搬到网上时，老师以为参与会更容易。学生可从不同地方加入，无需到校就能发言。虽然去掉了一个障碍，却引入了不容易立刻发现的其他障碍。几位学生合住，找不到安静房间；一位用网络不稳定的手机，另一位难以跟上快速口头交流。一位直播中很少发言的学生，课后却提交了有深度的评论。她的沉默起初被当作没准备，书面作业却显示相反情况。读完反馈，老师改变了设计：提前发问题让学生准备例子，允许直播前简短书面回应，并把聊天区贡献当成讨论的一部分，不是次要备注。学生仍须回应他人的想法，讨论课并没有变成互不相关的消息集合。有些人喜欢原来的自发方式，也有人担心预先准备的回答像背诵。老师承认这些顾虑，但区分准备与死记。背下的回答可能避开新观点，准备过的例子则能帮助清楚说明看法。目标是进入同一讨论的多种途径，而不是取消互动。月底更多学生参与了，但消息数量无法体现投入质量。因此，老师检查发言是否联系先前观点、提出有意义问题或发展论证。尽管需要更多规划，她仍认为值得继续。无障碍参与不只是获准进入通话，而是能以他人识别并回应的方式真正参与。",
    ],
    explanation: l(
      "Dùng mệnh đề nhượng bộ để giữ hai sự thật cùng lúc. Whereas đối chiếu, although/ even though nối mệnh đề, despite đi với danh từ hoặc -ing. Mệnh đề phân từ phải có chủ thể rõ và cùng chủ ngữ với mệnh đề chính.",
      "Use concessive clauses to hold two truths together. Whereas contrasts; although/even though take clauses; despite takes a noun or -ing. A participial clause needs a clear subject shared with the main clause.",
      "让步从句同时保留两个事实。whereas对比，although/even though接从句，despite接名词或-ing。分词从句的行为主体应清楚，并与主句一致。",
    ),
    vocabulary: [
      v(
        "barrier",
        "rào cản",
        "something preventing access or progress",
        "障碍",
      ),
      v(
        "accommodation",
        "chỗ ở",
        "a place where someone lives or stays",
        "住宿",
      ),
      v(
        "unreliable",
        "không ổn định",
        "not consistently dependable",
        "不可靠的",
      ),
      v(
        "interpreted",
        "được diễn giải",
        "understood in a particular way",
        "被理解为",
      ),
      v("secondary", "thứ yếu", "less central than something else", "次要的"),
      v(
        "engage",
        "tương tác có ý nghĩa",
        "respond actively to ideas or people",
        "投入互动",
      ),
      v("spontaneous", "tự phát", "not planned in detail beforehand", "自发的"),
      v("rehearsed", "được tập trước", "practised in advance", "预演的"),
      v(
        "memorisation",
        "học thuộc",
        "learning exact words by repetition",
        "记忆背诵",
      ),
      v(
        "whereas",
        "trong khi đối lập",
        "a linker contrasting two situations",
        "而",
      ),
      v(
        "contributions",
        "đóng góp",
        "ideas or actions added to a shared activity",
        "贡献",
      ),
      v(
        "engagement",
        "mức tham gia sâu",
        "meaningful involvement in an activity",
        "投入程度",
      ),
    ],
    questions: [
      c(
        "What initial assumption did the tutor make?",
        [
          "Joining remotely would make participation easier.",
          "More spoken contributions would automatically mean deeper engagement.",
          "Students needed cameras switched on to contribute thoughtfully.",
        ],
        "Joining remotely would make participation easier.",
        "The tutor initially focused on removing travel as a barrier.",
      ),
      c(
        "What challenges the interpretation of one student's silence?",
        [
          "Her thoughtful written comments",
          "The number of times her microphone was switched off",
          "The fact that the class was available remotely",
        ],
        "Her thoughtful written comments",
        "A different form of contribution suggests preparation despite silence.",
      ),
      c(
        "Why does the passage distinguish preparation from memorisation?",
        [
          "Prepared examples can still support genuine response.",
          "Prepared contributions can be evaluated only through their length.",
          "Spontaneous answers are a more reliable measure of understanding.",
        ],
        "Prepared examples can still support genuine response.",
        "The relevant distinction is responsiveness to others, not whether any preparation occurred.",
      ),
      c(
        "Who read the feedback in 'Having read the feedback, the tutor changed the design'?",
        ["The tutor", "The platform", "Only the silent student"],
        "The tutor",
        "The participial clause shares its subject with the main clause.",
      ),
      c(
        "Which wording is grammatically suitable for concession?",
        [
          "Despite the extra planning, the approach was continued.",
          "Despite the approach required planning, it continued.",
          "Although the extra planning, the approach continued.",
        ],
        "Despite the extra planning, the approach was continued.",
        "Despite takes a noun phrase here; although needs a clause.",
      ),
      c(
        "Which measure goes beyond counting messages?",
        [
          "Checking whether a contribution develops an earlier idea",
          "Comparing the total length of messages",
          "Counting how many students switch on a microphone",
        ],
        "Checking whether a contribution develops an earlier idea",
        "This examines meaningful engagement rather than volume or visible equipment.",
      ),
      t(
        "Complete the contrast: Some students prefer spontaneity, ___ preparation time. (others / value; use whereas)",
        "whereas others value",
        "Whereas introduces a contrasting clause with others as its subject.",
      ),
    ],
    unit: {
      objectives: [
        l(
          "Trình bày tương phản và nhượng bộ mà không đơn giản hóa vấn đề.",
          "Express contrast and concession without oversimplifying an issue.",
          "表达对比与让步，不把问题过度简化。",
        ),
        l(
          "Đánh giá chất lượng tương tác thay vì chỉ số bề ngoài.",
          "Evaluate interaction quality rather than visible activity alone.",
          "评估互动质量，而非只看表面活动。",
        ),
      ],
      teachingPoints: [
        {
          title: l(
            "Mệnh đề và cụm nhượng bộ",
            "Concessive clauses and phrases",
            "让步从句与短语",
          ),
          explanation: l(
            "Although/even though theo sau bằng chủ ngữ + động từ. Despite/in spite of theo danh từ hoặc -ing, không tự theo một câu đầy đủ.",
            "Although/even though are followed by subject + verb. Despite/in spite of take a noun or -ing, not a full clause directly.",
            "although/even though后接主语和动词；despite/in spite of接名词或-ing，不能直接接完整句。",
          ),
          examples: [
            ex(
              "Although more students joined, participation was uneven.",
              "Dù thêm sinh viên tham gia, sự đóng góp chưa đều.",
              "虽然更多学生加入，参与仍不均衡。",
            ),
            ex(
              "Despite joining the call, some students could not contribute easily.",
              "Dù đã vào cuộc gọi, vài sinh viên khó đóng góp.",
              "尽管加入了通话，一些学生仍难以贡献。",
            ),
          ],
        },
        {
          title: l(
            "Rút gọn có chủ thể và đối chiếu đúng",
            "Clear reduced clauses and contrasts",
            "明确的缩略从句与对比",
          ),
          explanation: l(
            "Having + phân từ nêu hành động trước của chủ ngữ chính. Whereas giữ hai lập trường đối chiếu, không ngụ ý cái nào tự đúng.",
            "Having + participle gives an earlier action by the main subject. Whereas contrasts positions without automatically proving one right.",
            "having加分词说明主句主体更早的动作；whereas对比立场，不自动证明某方正确。",
          ),
          examples: [
            ex(
              "Having reviewed the comments, the tutor changed the format.",
              "Sau khi xem ý kiến, giảng viên đổi hình thức.",
              "老师查看评论后改变了形式。",
            ),
            ex(
              "Some prefer spontaneous discussion, whereas others value preparation time.",
              "Một số thích trao đổi tự phát, còn người khác coi trọng thời gian chuẩn bị.",
              "有些人偏好自发讨论，而另一些人重视准备时间。",
            ),
          ],
        },
      ],
      pronunciation: [
        {
          text: "Although access improved, engagement still varied.",
          guide: l(
            "Ngắt sau improved; nhấn ACCESS đối chiếu ENGAGEMENT và STILL để không biến hai khái niệm thành một.",
            "Pause after improved; contrast ACCESS with ENGAGEMENT and stress STILL to keep the concepts distinct.",
            "improved后停顿，对比重读ACCESS与ENGAGEMENT，并强调STILL以区分概念。",
          ),
        },
      ],
      tasks: [
        task(
          "writing",
          l(
            "Viết 140–220 từ đánh giá hình thức thảo luận hư cấu: hai lợi ích/giới hạn đối chiếu, quan điểm người khác, thay đổi đề xuất và cách kiểm tra tương tác.",
            "Write a 140–220-word evaluation of an imagined discussion format: contrast benefits and barriers, represent another view, propose a change and define a quality check.",
            "用140–220词评估虚构讨论形式，对比好处与障碍，呈现另一观点，提出修改并定义质量检查。",
          ),
          "Moving our seminar online has removed travel time, although it has not made contribution equally easy for everyone. Students who share rooms may struggle to speak, whereas those with quiet spaces can join the rapid exchanges more comfortably. One student submitted a thoughtful response after remaining silent during the call. That suggests we should not equate silence with lack of preparation. Having reviewed the comments, I would share questions in advance and accept short written contributions before the live meeting. These should become starting points for interaction, not substitutes for responding to others. Some students value spontaneity and may worry that preparation makes discussion mechanical. Their concern is reasonable, but prepared examples do not have to be memorised speeches. We could preserve an open question period alongside the planned material. Despite the additional organisation, this approach seems worth a four-week trial. We should assess whether contributions develop earlier points and invite meaningful replies, rather than simply count messages or microphone time.",
          [
            l(
              "Có đối chiếu và nhượng bộ đúng cấu trúc.",
              "Contrast and concession use suitable structures.",
              "对比与让步结构合适。",
            ),
            l(
              "Quan điểm khác được trình bày công bằng và đáp lại.",
              "Another view is represented fairly and answered.",
              "公平呈现并回应另一观点。",
            ),
            l(
              "Tiêu chí đo phù hợp chất lượng tương tác.",
              "The check measures meaningful interaction.",
              "检查标准衡量有意义互动。",
            ),
          ],
        ),
        task(
          "speaking",
          l(
            "Nói 100–170 từ thuyết phục nhóm thử cách tham gia linh hoạt; nhượng bộ một lo ngại và giải thích chuẩn bị khác học thuộc.",
            "In 100–170 words, persuade a group to try flexible participation; concede a concern and distinguish preparation from memorisation.",
            "用100–170词说服小组尝试灵活参与，承认一个担忧，并区分准备与背诵。",
          ),
          "I think we should offer more than one way into the discussion. Although the online session is easier to join, some students cannot speak freely from shared accommodation. A short written response beforehand could help them contribute. I understand the worry that preparation might make the conversation rehearsed. However, having an example ready is different from memorising an answer that ignores everyone else. We should still expect participants to refer to previous points and ask questions. Whereas microphone time tells us who spoke longest, those connections tell us more about engagement. Let's test the changes for a month and review the quality of responses, not just the number of messages.",
          [
            l(
              "Thừa nhận lo ngại trước khi phản hồi.",
              "A concern is acknowledged before the response.",
              "先承认担忧再回应。",
            ),
            l(
              "Hai khái niệm được phân biệt bằng ví dụ hoặc giải thích.",
              "The two concepts are distinguished with explanation.",
              "通过解释区分两个概念。",
            ),
            l(
              "Kết luận mời nhóm thử và xem lại kết quả.",
              "The conclusion invites a trial and review.",
              "结论邀请试行并评估。",
            ),
          ],
        ),
      ],
      review: [
        l(
          "Despite đang đi với cụm hay tôi đã đặt một câu đầy đủ sau nó?",
          "Does despite take a phrase, or have I put a full clause after it?",
          "despite后是短语，还是误接了完整从句？",
        ),
        l(
          "Mệnh đề phân từ có chủ ngữ thực hiện hành động rõ không?",
          "Does my participial clause have a clear actor shared with the main clause?",
          "分词从句是否有与主句一致的明确行为主体？",
        ),
      ],
    },
  }),
  lesson(6, {
    title: l(
      "Khi tiêu đề đi xa hơn khảo sát",
      "When a headline outruns its evidence",
      "标题超出证据时",
    ),
    skill: "reading",
    minutes: 35,
    text: `A small design company tried allowing employees to finish at three on Fridays. After a month, an internal newsletter announced, "Shorter Fridays make everyone more productive." The headline was attractive, but the survey behind it supported a narrower statement. Of the sixty employees invited to respond, thirty-eight completed the questionnaire. Twenty-nine of those respondents said they felt more focused during the week.

The questionnaire asked about feelings of focus, not completed work or its quality. It also did not ask whether people had been working later on other days. Some employees may have gained a useful incentive to plan, while others may simply have moved their hours. Without that information, a rise in perceived focus cannot establish a rise in overall productivity.

The people who did not respond matter too. A project coordinator suggests that staff working on urgent deadlines may have been less able to complete the survey. If so, the results could underrepresent those who found the trial difficult. On the other hand, assuming that every non-respondent disliked the arrangement would be equally unjustified. Their views are unknown, not automatically negative.

At a team meeting, the editor accepts the criticism and revises the headline. The new version says that most survey respondents reported improved focus during the trial. It is less dramatic, but it identifies who answered and what they actually reported. The article also mentions the missing responses and the absence of a direct work-output measure.

Employees disagree about whether the trial should continue. One argues that a promising experience is enough to justify another month. Another wants clearer evidence before a permanent change. They agree to a second trial with a brief record of working hours and completed tasks, alongside comments about stress and teamwork. The aim is not to dismiss positive experience. It is to express that experience at the strength the evidence supports and then ask what would make the decision more reliable.`,
    translation: [
      "Một công ty thiết kế nhỏ thử cho nhân viên nghỉ lúc ba giờ thứ Sáu. Sau một tháng, bản tin nội bộ viết ‘Thứ Sáu ngắn hơn khiến mọi người năng suất hơn’. Tiêu đề hấp dẫn nhưng khảo sát chỉ hỗ trợ phát biểu hẹp hơn. Sáu mươi người được mời, ba mươi tám trả lời, trong đó hai mươi chín nói thấy tập trung hơn trong tuần. Câu hỏi hỏi cảm giác tập trung, không hỏi lượng hay chất lượng công việc; cũng không hỏi họ có làm muộn hơn ngày khác không. Một số có thể có động lực lập kế hoạch, người khác chỉ chuyển giờ. Thiếu dữ liệu ấy, tăng cảm giác tập trung không xác lập năng suất tổng tăng. Người không trả lời cũng quan trọng. Điều phối viên gợi ý người có hạn gấp có thể ít thời gian làm khảo sát; nếu vậy kết quả có thể thiếu nhóm thấy thử nghiệm khó. Nhưng cho rằng mọi người không trả lời đều không thích cũng vô căn cứ: ý kiến họ chưa biết, không tự tiêu cực. Trong họp, biên tập viên nhận phê bình và đổi tiêu đề: đa số người trả lời báo cáo tập trung tốt hơn trong thử nghiệm. Ít kịch tính nhưng xác định ai trả lời và họ nói gì. Bài cũng nêu phản hồi thiếu và không có đo đầu ra trực tiếp. Nhân viên khác ý về tiếp tục: một người nghĩ trải nghiệm hứa hẹn đủ để thử thêm tháng; người khác muốn bằng chứng rõ trước đổi lâu dài. Họ thống nhất thử lần hai, ghi ngắn giờ làm và việc hoàn thành cùng ý kiến căng thẳng, làm nhóm. Mục tiêu không bác trải nghiệm tốt mà diễn đạt đúng độ mạnh bằng chứng và hỏi điều gì làm quyết định đáng tin hơn.",
      "一家小型设计公司试行周五三点下班。一个月后，内部通讯写道：‘缩短周五让所有人更高效。’标题吸引人，但背后的调查只支持更窄的陈述。六十位员工受邀，三十八位完成问卷，其中二十九位说一周内感觉更专注。问卷问的是专注感，不是完成工作量或质量，也没问其他日子是否加班。有些人可能更有动力规划，也有人只是转移了工时。缺少这些信息，感到更专注不能证明总体生产率提高。未回复的人也重要。一位项目协调员认为，赶紧急截止日期的员工可能更没空填表。如果如此，结果可能低估觉得试行困难的人。但假定所有未回复者都反对同样不合理。他们的意见是未知，不是自动负面。会议上，编辑接受批评，修改为‘大多数调查回复者报告在试行期间更专注’。它不那么戏剧化，却说明了谁回答以及报告了什么。文章也提到缺失回复，以及没有直接工作产出指标。员工对是否继续意见不同：一人认为积极体验足以支持再试一个月；另一人要求永久改变前取得更清晰证据。他们同意第二次试行，简要记录工时和已完成任务，并收集压力与团队合作意见。目的不是否定积极体验，而是按证据支持的强度表达，再询问怎样让决定更可靠。",
    ],
    explanation: l(
      "Hedging không chỉ làm câu yếu đi mà làm mức khẳng định đúng: appears, may, suggests, among respondents. Phân biệt cảm nhận với kết quả đo, mẫu với toàn thể và tương quan với nhân quả.",
      "Hedging calibrates a claim rather than merely weakening it: appears, may, suggests, among respondents. Distinguish perception from measured output, a sample from everyone, and association from causation.",
      "限定语不是单纯弱化，而是校准主张：appears、may、suggests、among respondents。区分感受与测量产出、样本与全体、关联与因果。",
    ),
    vocabulary: [
      v(
        "internal newsletter",
        "bản tin nội bộ",
        "a regular publication within an organisation",
        "内部通讯",
      ),
      v(
        "respondents",
        "người trả lời",
        "people who answered a survey",
        "回复者",
      ),
      v(
        "questionnaire",
        "bảng hỏi",
        "a set of questions collecting information",
        "问卷",
      ),
      v(
        "perceived",
        "được cảm nhận",
        "experienced or understood subjectively",
        "感知的",
      ),
      v(
        "productivity",
        "năng suất",
        "the amount or value of output relative to resources",
        "生产率",
      ),
      v("incentive", "động lực", "something encouraging action", "激励"),
      v(
        "underrepresent",
        "phản ánh thiếu",
        "include too little of a group or view",
        "代表不足",
      ),
      v(
        "unjustified",
        "không có căn cứ đủ",
        "not supported by sufficient reasons",
        "无充分依据的",
      ),
      v("narrower", "hẹp hơn", "more limited in scope", "范围较窄的"),
      v(
        "work-output measure",
        "thước đo đầu ra",
        "a measure of completed work",
        "工作产出指标",
      ),
      v(
        "promising",
        "có triển vọng",
        "showing potential for a good result",
        "有希望的",
      ),
      v(
        "reliable",
        "đáng tin cậy",
        "supported consistently enough to depend on",
        "可靠的",
      ),
    ],
    questions: [
      c(
        "What did twenty-nine respondents report?",
        [
          "Feeling more focused",
          "A verified increase in all employees' output",
          "Completing more work within a verified shorter schedule",
        ],
        "Feeling more focused",
        "The questionnaire measured self-reported focus, not universal output.",
      ),
      c(
        "Why is the original headline too broad?",
        [
          "It expands a partial self-report into a claim about everyone and productivity.",
          "It excludes a measured productivity result that was already available.",
          "It focuses on perceptions rather than making a sufficiently strong causal claim.",
        ],
        "It expands a partial self-report into a claim about everyone and productivity.",
        "Both the population and the outcome are overstated.",
      ),
      c(
        "What is known about non-respondents' views?",
        [
          "They are unknown.",
          "Their silence suggests that their experience was mainly negative.",
          "Their silence can be treated as agreement with the majority.",
        ],
        "They are unknown.",
        "Possible response bias does not justify inventing the absent views.",
      ),
      c(
        "Which claim best matches the survey?",
        [
          "Most respondents reported improved focus during the trial.",
          "The trial proved that all staff completed more work.",
          "The missing responses outweigh the positive reports from respondents.",
        ],
        "Most respondents reported improved focus during the trial.",
        "The statement keeps the population, measure and time period explicit.",
      ),
      c(
        "Why record hours in the second trial?",
        [
          "To see whether work was shifted to other days",
          "To replace the need for feedback about focus and workload",
          "To treat unchanged hours as sufficient proof of improved productivity",
        ],
        "To see whether work was shifted to other days",
        "The first survey did not test a possible alternative explanation.",
      ),
      c(
        "What do the two opposing employees nevertheless agree on?",
        [
          "A second trial with clearer evidence",
          "A permanent policy based mainly on the respondent majority",
          "A second trial limited to employees who gave positive feedback",
        ],
        "A second trial with clearer evidence",
        "They find a limited next step despite disagreement about how much evidence is enough.",
      ),
      t(
        "Narrow the claim by completing: Most ___ reported improved focus during the trial. (survey / respondent; plural)",
        "survey respondents",
        "This phrase identifies the sampled group instead of claiming everyone.",
      ),
    ],
    unit: {
      objectives: [
        l(
          "Điều chỉnh độ mạnh phát biểu theo nguồn và phép đo.",
          "Calibrate claims to their source and measurement.",
          "按来源与测量校准主张强度。",
        ),
        l(
          "Giải thích một giới hạn mẫu và đề xuất dữ liệu kiểm tra.",
          "Explain a sample limitation and propose a useful check.",
          "解释样本局限并提出有用核查。",
        ),
      ],
      teachingPoints: [
        {
          title: l(
            "Hedging có nội dung cụ thể",
            "Specific, informative hedging",
            "具体而有信息的限定语",
          ),
          explanation: l(
            "Dùng may cho khả năng, suggests cho dấu hiệu và in this sample cho phạm vi. Đừng thêm perhaps vào phát biểu vẫn nói mọi người hoặc chứng minh nhân quả.",
            "Use may for possibility, suggests for an indication and in this sample for scope. Adding perhaps does not fix a claim that still generalises to everyone or proves causation.",
            "may表示可能，suggests表示迹象，in this sample限定范围。加perhaps不能纠正仍泛指所有人或宣称因果的句子。",
          ),
          examples: [
            ex(
              "The results suggest improved focus among respondents.",
              "Kết quả gợi mức tập trung tốt hơn ở người trả lời.",
              "结果提示回复者专注感改善。",
            ),
            ex(
              "Some of the change may reflect hours moved to other days.",
              "Một phần thay đổi có thể do giờ làm chuyển ngày khác.",
              "部分变化可能来自工时转移到其他天。",
            ),
          ],
        },
        {
          title: l(
            "Nguồn, mẫu và phép đo",
            "Source, sample and measure",
            "来源、样本与测量",
          ),
          explanation: l(
            "Reported focus và measured output không thay thế nhau. Nêu số người trả lời cùng người được mời; nói missing views là chưa biết.",
            "Reported focus and measured output are not interchangeable. Give respondents as well as invitees; treat missing views as unknown.",
            "报告的专注感和测量的产出不能互换；说明回复人数与邀请人数，把缺失意见视为未知。",
          ),
          examples: [
            ex(
              "Thirty-eight of sixty invited employees answered.",
              "Ba mươi tám trong sáu mươi nhân viên được mời đã trả lời.",
              "六十位受邀员工中三十八位回复。",
            ),
            ex(
              "The survey did not measure completed work directly.",
              "Khảo sát không đo trực tiếp công việc hoàn thành.",
              "调查没有直接测量完成工作。",
            ),
          ],
        },
      ],
      pronunciation: [
        {
          text: "Most respondents reported improved focus, not measured productivity.",
          guide: l(
            "Nhấn RESPONDENTS và FOCUS, rồi đối lập NOT MEASURED PRODUCTIVITY; tránh giọng chắc hơn nội dung hedging.",
            "Stress RESPONDENTS and FOCUS, then contrast NOT MEASURED PRODUCTIVITY; do not sound more certain than the qualified content.",
            "重读RESPONDENTS和FOCUS，再对比NOT MEASURED PRODUCTIVITY；语气不要比限定内容更确定。",
          ),
        },
      ],
      tasks: [
        task(
          "writing",
          l(
            "Viết phân tích 140–220 từ về tiêu đề khảo sát hư cấu: sửa phát biểu quá mạnh, giải thích mẫu/phép đo, hai khả năng khác và cách thu thêm bằng chứng.",
            "Write a 140–220-word analysis of an imagined survey headline: revise its overclaim, explain sample and measure, discuss two alternatives and propose further evidence.",
            "用140–220词分析虚构调查标题，修正夸大、解释样本和测量、讨论两种替代解释并提出后续证据。",
          ),
          "The headline claiming that shorter Fridays make everyone more productive goes beyond the survey. Thirty-eight of sixty employees answered, and twenty-nine reported feeling more focused. That is a promising response within the sample, but focus was self-reported and completed work was not measured. Some people may have planned their week more carefully because of the earlier finish. Others could have shifted hours to different days, which the questionnaire did not examine. We should also avoid assuming that non-respondents disliked the change; their views are unknown. A better headline would say that most respondents reported improved focus during the trial. I would support another month of testing before a permanent decision. The next review should compare working hours and completed tasks, while still collecting comments about stress and teamwork. This would preserve the value of employees' experience without treating it as proof of an outcome the first survey did not actually measure.",
          [
            l(
              "Tiêu đề sửa đúng cả nhóm và phép đo.",
              "The revised headline fixes both population and measure.",
              "修订标题纠正群体与测量。",
            ),
            l(
              "Hai giải thích khác và phản hồi thiếu được xử lý công bằng.",
              "Two alternatives and missing responses are treated fairly.",
              "公平处理两种替代解释和缺失回复。",
            ),
            l(
              "Dữ liệu đề xuất có thể kiểm tra điều còn chưa biết.",
              "Proposed evidence can test what remains unknown.",
              "所提证据能检验未知内容。",
            ),
          ],
        ),
        task(
          "speaking",
          l(
            "Nói 100–170 từ phản hồi đồng nghiệp muốn giữ tiêu đề mạnh: thừa nhận kết quả tích cực, giải thích hai giới hạn và đề nghị câu chính xác hơn.",
            "In 100–170 words, respond to a colleague defending the strong headline: acknowledge the positive result, explain two limits and offer a more accurate sentence.",
            "用100–170词回应维护强标题的同事，承认积极结果，解释两个限制并提供更准确表达。",
          ),
          "I agree that the response is encouraging, and we should not hide that from readers. However, the survey tells us about reported focus among thirty-eight respondents, not measured productivity for all sixty employees. We also do not know whether some people worked later on other days. Those limits do not mean the trial failed; they mean our conclusion should be narrower. I would write that most survey respondents reported improved focus during the trial. We can then explain the missing responses and propose a second review with working hours and completed tasks. That version is less dramatic, but it will make our recommendation more credible and help colleagues understand what has actually been learned.",
          [
            l(
              "Tôn trọng kết quả tích cực mà không phóng đại.",
              "The positive result is acknowledged without exaggeration.",
              "承认积极结果而不夸大。",
            ),
            l(
              "Giới hạn được giải thích bằng thông tin cụ thể.",
              "Limits are explained with concrete information.",
              "用具体信息解释限制。",
            ),
            l(
              "Câu thay thế và đề xuất giúp giải quyết bất đồng.",
              "A replacement claim and proposal help resolve the disagreement.",
              "替代表达和建议有助解决分歧。",
            ),
          ],
        ),
      ],
      review: [
        l(
          "Từ perhaps có đang che một phát biểu vẫn quá rộng không?",
          "Is perhaps hiding a claim that remains too broad?",
          "perhaps是否掩盖了仍过宽的主张？",
        ),
        l(
          "Tôi đã giữ riêng cảm nhận và đầu ra thực tế?",
          "Have I kept perception separate from actual output?",
          "我是否区分了感受和实际产出？",
        ),
      ],
    },
  }),
  lesson(7, {
    title: l(
      "Trả phí hay mở cửa cho mọi người?",
      "Should the makerspace charge?",
      "创客空间该收费吗？",
    ),
    skill: "reading",
    minutes: 35,
    text: `The Riverside makerspace has offered free access to shared worktables and simple equipment for two years. Its committee is now considering a small monthly membership fee. Supporters argue that regular income would make it easier to replace worn tools and organise introductory sessions. Opponents fear that a fee would change a welcoming public resource into a club for those who can afford it.

In an open letter, volunteer Mina supports the proposal but rejects the idea that payment automatically proves commitment. She argues that reliable funding matters because broken equipment and cancelled sessions also exclude people. A service that is nominally free but often unavailable may not offer meaningful access. Nevertheless, that argument does not remove the financial barrier faced by some residents.

The strongest objection, in Mina's view, is not that all fees are wrong. It is that a flat charge asks very different households to make the same financial contribution. She proposes a standard fee alongside supported memberships and a free introductory day each month. People should be able to request support privately, without having to explain their situation to a room full of volunteers.

A committee member raises a further concern: supported memberships still need funding, and an introductory day may increase demand without increasing income. Mina accepts that the proposal requires a budget rather than goodwill alone. She suggests a limited trial with an explicit review of maintenance costs, participation and unmet requests. The committee should also ask people who stopped visiting, since their absence may reveal barriers that current members do not see.

The letter does not claim that the compromise will satisfy everyone. Its purpose is to connect a principle of broad access with a workable method of keeping the space open. A persuasive argument needs more than benefits for its preferred option. It should address the strongest relevant objection, acknowledge a remaining cost and explain what evidence would justify continuing or changing the plan.`,
    translation: [
      "Không gian chế tác Riverside cung cấp bàn chung và thiết bị đơn giản miễn phí hai năm. Ban quản lý cân nhắc phí thành viên tháng nhỏ. Người ủng hộ cho rằng thu đều giúp thay đồ mòn và tổ chức nhập môn; người phản đối sợ tài nguyên chào đón công chúng thành câu lạc bộ chỉ người đủ tiền. Trong thư công khai, Mina ủng hộ đề xuất nhưng bác việc trả tiền tự chứng tỏ cam kết. Cô nói tài trợ ổn định quan trọng vì thiết bị hỏng, buổi bị hủy cũng loại người. Dịch vụ danh nghĩa miễn phí mà hay không dùng được không tạo tiếp cận thật. Tuy vậy, lý do này không xóa rào cản tài chính của một số cư dân. Cô nghĩ phản đối mạnh nhất không phải mọi phí đều sai, mà phí đồng loạt bắt hộ khác nhau góp cùng số. Cô đề xuất phí chuẩn kèm hỗ trợ thành viên và một ngày nhập môn miễn phí mỗi tháng. Mọi người nên xin hỗ trợ riêng, không kể hoàn cảnh trước phòng tình nguyện viên. Thành viên ban nêu lo nữa: hỗ trợ vẫn cần tiền và ngày nhập môn có thể tăng nhu cầu không tăng thu. Mina nhận cần ngân sách, không chỉ thiện chí. Cô đề nghị thử có hạn với xem rõ phí bảo trì, mức tham gia và yêu cầu thiếu. Ban cũng hỏi người đã ngừng đến, vì sự vắng mặt có thể lộ rào cản người hiện tại không thấy. Thư không hứa dung hòa ai cũng hài lòng. Mục tiêu nối nguyên tắc tiếp cận rộng với cách khả thi giữ không gian mở. Lập luận thuyết phục cần hơn lợi ích phương án mình thích: đáp phản đối liên quan mạnh nhất, nhận chi phí còn và nói bằng chứng để tiếp tục hoặc đổi.",
      "河畔创客空间两年来免费提供共用工作台和简单设备。委员会正考虑收取少量月费。支持者认为稳定收入方便更换磨损工具和举办入门活动；反对者担心公共资源变成只有付得起钱的人才能加入的俱乐部。志愿者米娜在公开信中支持提议，却拒绝‘付款自动证明投入’的说法。她认为可靠资金很重要，因为设备坏了、活动取消也会排除人。名义免费却常不可用的服务未必提供真正便利。但这并未消除某些居民的经济障碍。她觉得最有力的反对意见不是所有费用都错，而是统一金额要求处境不同的家庭承担同样财务贡献。她建议标准费用配合资助会员，并每月设置免费入门日。申请支持应私下进行，不必在一屋子志愿者面前解释处境。一位委员提出，资助会员仍需资金，入门日可能增加需求而不增加收入。米娜承认方案需要预算，不仅是善意。她建议有限试行，明确检查维护成本、参与及未满足请求，也询问已停止来访的人，因为他们的缺席可能揭示现有成员没看到的障碍。信没有声称折中能让所有人满意，而是把广泛开放原则与保持空间运营的可行办法连接。有说服力的论证不只列自己方案好处，还要回应最强相关异议、承认剩余成本，并说明什么证据支持继续或修改。",
    ],
    explanation: l(
      "Lập luận B2 cần luận điểm, lý do, phản biện tốt nhất, nhượng bộ và đáp trả phù hợp. Phân biệt nguyên tắc với cơ chế; không phản bác phiên bản yếu của ý kiến khác hoặc hứa giải pháp không có chi phí.",
      "A B2 argument needs a position, reasons, the strongest counterargument, concession and a relevant response. Separate a principle from its mechanism; avoid attacking a weak version of another view or pretending a solution has no cost.",
      "B2论证需要立场、理由、最强反对意见、让步与针对性回应。区分原则和机制，避免反驳弱化版观点或假装方案没有成本。",
    ),
    vocabulary: [
      v(
        "membership fee",
        "phí thành viên",
        "a regular payment for access to a group or service",
        "会员费",
      ),
      v("worn", "mòn do sử dụng", "damaged by repeated use", "磨损的"),
      v(
        "nominally",
        "trên danh nghĩa",
        "in name or stated terms rather than practical effect",
        "名义上",
      ),
      v(
        "financial barrier",
        "rào cản tài chính",
        "a cost making participation difficult",
        "经济障碍",
      ),
      v(
        "flat charge",
        "phí đồng loạt",
        "the same amount charged to everyone",
        "统一收费",
      ),
      v(
        "supported memberships",
        "tư cách thành viên được hỗ trợ",
        "memberships funded or reduced for those needing help",
        "资助会员",
      ),
      v("privately", "riêng tư", "without public disclosure", "私下地"),
      v("goodwill", "thiện chí", "a willingness to help", "善意"),
      v(
        "maintenance costs",
        "chi phí bảo trì",
        "expenses needed to keep equipment usable",
        "维护费用",
      ),
      v(
        "unmet requests",
        "yêu cầu chưa đáp ứng",
        "needs a service has not fulfilled",
        "未满足的请求",
      ),
      v("workable", "khả thi", "capable of functioning in practice", "可行的"),
      v("objection", "ý phản đối", "a reason against a proposal", "异议"),
    ],
    questions: [
      c(
        "Why does Mina support some regular funding?",
        [
          "Unreliable equipment and cancelled sessions also restrict access.",
          "Regular payments would identify the most committed users.",
          "Keeping access free matters less than increasing attendance.",
        ],
        "Unreliable equipment and cancelled sessions also restrict access.",
        "Her reason is practical availability, not a claim about moral worth.",
      ),
      c(
        "Which objection does she treat as strongest?",
        [
          "A flat fee affects households with different resources.",
          "Introductory visitors may use more equipment than regular members.",
          "The same fee gives every household an equal practical opportunity.",
        ],
        "A flat fee affects households with different resources.",
        "She addresses unequal capacity to pay rather than dismissing all charging.",
      ),
      c(
        "Why should support requests be private?",
        [
          "To avoid making people disclose circumstances publicly",
          "To keep the number of supported memberships out of planning",
          "To let volunteers decide eligibility without agreed criteria",
        ],
        "To avoid making people disclose circumstances publicly",
        "The proposal protects dignity while recognising a practical need.",
      ),
      c(
        "What cost remains under the compromise?",
        [
          "Supported memberships and additional demand still need resources.",
          "Private support requests reduce the total cost of equipment repairs.",
          "Supported members can cover the shortfall by attending less often.",
        ],
        "Supported memberships and additional demand still need resources.",
        "Mina acknowledges that support and introduction require funding.",
      ),
      c(
        "Which response avoids a weak counterargument?",
        [
          "A fee may fund repairs, but ability to pay varies and needs support.",
          "Maintenance costs make access objections less relevant to the decision.",
          "A fee proves commitment, so supported members should have fewer privileges.",
        ],
        "A fee may fund repairs, but ability to pay varies and needs support.",
        "It engages real reasons on both sides instead of inventing an extreme view.",
      ),
      c(
        "Why ask former visitors for feedback?",
        [
          "Current attendance may hide reasons people left.",
          "Their past attendance makes their preferences representative of all residents.",
          "Former visitors can establish the current cost of running every session.",
        ],
        "Current attendance may hide reasons people left.",
        "Absent users may reveal barriers missed by a survey of current participants.",
      ),
      t(
        "Complete a concessive response: ___, supported memberships still require funding. (Despite / benefits)",
        "Despite these benefits",
        "A despite + noun phrase acknowledges the advantage before a remaining limitation.",
      ),
    ],
    unit: {
      objectives: [
        l(
          "Xây dựng lập luận và đáp phản biện mạnh có liên quan.",
          "Build an argument and answer a strong relevant counterargument.",
          "构建立论并回应有力相关反对意见。",
        ),
        l(
          "Nối nguyên tắc công bằng với cơ chế có nguồn lực.",
          "Connect a fairness principle to a resourced mechanism.",
          "把公平原则与有资源支撑的机制连接。",
        ),
      ],
      teachingPoints: [
        {
          title: l(
            "Nhượng bộ và đáp phản biện",
            "Concession and counterargument",
            "让步与反驳",
          ),
          explanation: l(
            "Một nhượng bộ thừa nhận điểm đúng của phía khác. Đáp lại phải giải quyết điểm đó, không thay sang vấn đề dễ hơn.",
            "A concession acknowledges a valid part of another view. The response should address that point rather than change to an easier issue.",
            "让步承认另一观点的有效部分，回应应处理该点，而不是转向更容易的问题。",
          ),
          examples: [
            ex(
              "A fee could fund repairs. Nevertheless, households do not have equal resources.",
              "Phí có thể giúp sửa đồ. Dù vậy, các hộ không có nguồn lực như nhau.",
              "费用可资助维修，但各家庭资源并不相同。",
            ),
            ex(
              "Although support improves access, it still needs a budget.",
              "Dù hỗ trợ tăng tiếp cận, nó vẫn cần ngân sách.",
              "虽然支持改善便利性，仍然需要预算。",
            ),
          ],
        },
        {
          title: l(
            "Nguyên tắc, cơ chế và tiêu chí",
            "Principle, mechanism and criterion",
            "原则、机制与标准",
          ),
          explanation: l(
            "Tách điều mong muốn khỏi cách thực hiện và điều dùng để đánh giá. Hãy nêu cả chi phí còn lại và điều kiện phải đổi kế hoạch.",
            "Separate the desired principle, implementation mechanism and evaluation criterion. Include remaining costs and a condition for changing the plan.",
            "区分希望实现的原则、执行机制与评估标准，说明剩余成本和修改计划的条件。",
          ),
          examples: [
            ex(
              "Broad access is the aim; supported memberships are one mechanism.",
              "Tiếp cận rộng là mục tiêu; hỗ trợ thành viên là một cơ chế.",
              "广泛开放是目标，资助会员是一种机制。",
            ),
            ex(
              "We should reconsider if unmet requests increase during the trial.",
              "Nên xem lại nếu yêu cầu chưa đáp ứng tăng trong thử nghiệm.",
              "如果试行中未满足请求增加，就应重新考虑。",
            ),
          ],
        },
      ],
      pronunciation: [
        {
          text: "The fee may solve one problem, but it can create another.",
          guide: l(
            "Nhấn ONE PROBLEM đối lập ANOTHER; dừng trước but để người nghe nhận phản biện thay vì đổi chủ đề.",
            "Contrast ONE PROBLEM with ANOTHER; pause before but so the counterpoint is clear rather than sounding like a topic change.",
            "对比重读ONE PROBLEM和ANOTHER，but前停顿，让反方观点清楚。",
          ),
        },
      ],
      tasks: [
        task(
          "writing",
          l(
            "Viết 140–220 từ lập luận về một dịch vụ chung có tính phí: quan điểm, hai lý do, phản đối mạnh nhất, nhượng bộ, cơ chế và tiêu chí xem lại.",
            "Write a 140–220-word argument about charging for a shared service: include your position, two reasons, the strongest objection, a concession, a mechanism and a review criterion.",
            "用140–220词论证共同服务收费，包含立场、两个理由、最强异议、让步、机制及复核标准。",
          ),
          "I support a limited membership-fee trial for the makerspace, provided that access support is funded from the start. Reliable income would help replace worn tools and keep introductory sessions available. A nominally free service that often cancels activities is not fully accessible either. However, the strongest objection is that a flat fee affects households with very different resources. We should not answer that concern by claiming payment proves commitment. I propose a standard fee, private applications for supported membership and one free introductory day each month. This would reduce the barrier without pretending that support costs nothing. The committee must calculate the required budget and avoid relying on two volunteers to handle every extra request. During a three-month trial, it should record maintenance costs, participation and unmet needs, including feedback from people who stopped visiting. If exclusion grows or the support budget proves insufficient, the fee structure should be changed. The goal is a reliable service that remains broadly usable, not simply higher income.",
          [
            l(
              "Phản biện được trình bày theo phiên bản mạnh, công bằng.",
              "The counterargument is strong and fairly represented.",
              "呈现有力且公平的反对意见。",
            ),
            l(
              "Nhượng bộ dẫn tới cơ chế phù hợp chứ không lảng tránh.",
              "The concession leads to a relevant mechanism rather than avoidance.",
              "让步导向相关机制，不回避问题。",
            ),
            l(
              "Chi phí và tiêu chí thay đổi kế hoạch rõ.",
              "Costs and a criterion for changing the plan are explicit.",
              "成本和修改标准明确。",
            ),
          ],
        ),
        task(
          "speaking",
          l(
            "Nói 100–170 từ đáp người phản đối phí: thừa nhận điểm họ đúng, bảo vệ quan điểm của bạn và nêu chi phí còn lại cùng cách đánh giá.",
            "In 100–170 words, respond to an opponent of the fee: acknowledge a valid point, defend your view and name a remaining cost and evaluation check.",
            "用100–170词回应收费反对者，承认有效观点、维护自身立场，并说明剩余成本和评估办法。",
          ),
          "You are right that a flat fee can make access harder for some households. I would not support the proposal without a private support option. At the same time, free access does not help much if broken equipment keeps sessions from running. Regular funding could improve that reliability. My preference is a limited trial with supported memberships and a free introductory day. I accept that these measures still need a budget, so we should calculate that before starting. We also need to hear from people who stop coming, not only current members. If the trial increases unmet needs, we should change the structure rather than defend it simply because it raises money.",
          [
            l(
              "Thừa nhận điểm đúng và phản hồi đúng điểm đó.",
              "A valid point is acknowledged and answered directly.",
              "承认有效意见并直接回应。",
            ),
            l(
              "Lập luận có lợi ích, giới hạn và kiểm tra.",
              "The argument includes a benefit, limit and evaluation check.",
              "论证包括好处、限制和评估。",
            ),
            l(
              "Ngữ điệu tôn trọng bất đồng.",
              "Intonation respects disagreement.",
              "语调尊重分歧。",
            ),
          ],
        ),
      ],
      review: [
        l(
          "Tôi đang phản bác ý thật hay phiên bản yếu do tôi tạo?",
          "Am I answering the actual objection or a weak version I invented?",
          "我是在回应真实异议，还是自己制造的弱化版本？",
        ),
        l(
          "Cơ chế hỗ trợ có nguồn lực hay chỉ có thiện chí?",
          "Does the support mechanism have resources or only goodwill?",
          "支持机制有资源，还是只有善意？",
        ),
      ],
    },
  }),
  lesson(8, {
    title: l(
      "Thương lượng mà không làm mất quan hệ",
      "Negotiating without losing the relationship",
      "协商而不破坏关系",
    ),
    skill: "reading",
    minutes: 35,
    text: `A small training company has reserved a hotel meeting room for a weekend workshop. Two weeks before the event, the hotel sends a revised estimate because the group has requested additional microphones and an earlier access time. The organiser, Eva, needs to stay within an agreed budget, but she also wants the session to run smoothly.

In a message to her colleague, she writes, "The extra charge is bigger than we expected. We need to know what is essential before we push back." The informal wording is useful inside the team, where both people understand the background. Sending the same message to the hotel would be less effective because it does not explain a request or show which parts are negotiable.

Eva therefore writes a more measured email. She thanks the coordinator for the updated estimate and asks for the microphone charge to be separated from the early-access charge. She explains that two microphones are essential for the planned discussion, whereas access before nine would mainly give the trainers more preparation time. If earlier access cannot be included, they could arrive at the normal time and prepare some materials in advance.

The coordinator replies that the microphones require a technician who is not normally present that early. A reduction is possible if the workshop uses the equipment from nine thirty rather than nine. Eva checks with the trainers before accepting. She does not promise a schedule change on their behalf, and she avoids presenting the hotel's operational constraint as unreasonable behaviour.

The final agreement keeps two microphones, moves their use thirty minutes later and removes early access. Eva summarises each point in writing, including the revised total and the arrival time. Both sides have made a concession without pretending that every request could be met. Negotiation worked because the participants separated essential needs from preferences, asked about the other side's constraints and confirmed the exact agreement instead of relying on a polite but vague "that should be fine".`,
    translation: [
      "Một công ty đào tạo nhỏ đặt phòng họp khách sạn cho workshop cuối tuần. Hai tuần trước, khách sạn gửi dự toán sửa vì nhóm yêu cầu thêm micro và vào sớm. Eva cần trong ngân sách đã thống nhất nhưng cũng muốn buổi chạy tốt. Với đồng nghiệp, cô viết khoản thêm lớn hơn dự kiến, cần biết điều thiết yếu trước khi phản đối. Cách thân mật hữu ích nội bộ vì cả hai biết nền; gửi như vậy cho khách sạn kém hiệu quả vì không nói rõ yêu cầu hay phần thương lượng. Eva viết email cân nhắc hơn: cảm ơn dự toán, xin tách phí micro khỏi phí vào sớm. Cô giải thích hai micro thiết yếu cho thảo luận, còn vào trước chín giờ chủ yếu để giảng viên chuẩn bị lâu hơn. Nếu không gồm vào sớm, họ đến giờ thường và chuẩn bị một số tài liệu trước. Điều phối viên trả lời micro cần kỹ thuật viên không thường có sớm. Có thể giảm phí nếu dùng thiết bị từ chín giờ ba mươi thay vì chín. Eva hỏi giảng viên trước khi nhận; không hứa đổi thay họ và không xem giới hạn vận hành là cư xử vô lý. Thỏa thuận cuối giữ hai micro, dùng muộn ba mươi phút, bỏ vào sớm. Eva tóm từng điểm bằng văn bản gồm tổng tiền mới và giờ đến. Hai bên đều nhượng bộ, không giả mọi yêu cầu đều được. Thương lượng thành công vì tách nhu cầu thiết yếu với sở thích, hỏi giới hạn phía kia và xác nhận đúng thỏa thuận thay vì lời lịch sự nhưng mơ hồ ‘chắc ổn’.",
      "一家小培训公司为周末活动预订了酒店会议室。活动前两周，因团队要求额外麦克风和提前入场，酒店发来更新估价。组织者伊娃要控制在已定预算内，也希望活动顺利。她给同事写道：额外收费比预计高，需要先明确哪些必需，再提出异议。内部双方了解背景，这种非正式说法有用；直接发给酒店却不够有效，因为没有清楚请求，也未说明可协商部分。于是她写了更审慎邮件，感谢更新估价，请把麦克风费用与提前入场费用分开。她解释，两支麦克风对讨论是必需的，而九点前入场主要让讲师多准备。如果不能包含提前入场，可按正常时间到达并预先准备部分材料。协调员回答，麦克风需要技术人员，而此人通常不会那么早在场。如果设备从九点半而非九点使用，可以减少收费。伊娃先向讲师确认再接受，没有代表他们承诺改时间，也没有把酒店的运作限制说成不合理行为。最终协议保留两支麦克风，晚三十分钟使用，取消提前入场。伊娃逐项书面确认，包括新总价与到达时间。双方都有让步，没有假装所有请求都能满足。成功来自区分必需与偏好、询问对方限制，并准确确认约定，而不是依赖礼貌却模糊的‘应该没问题’。",
    ],
    explanation: l(
      "Register phụ thuộc người nhận và quan hệ. Khi thương lượng, dùng điều kiện và yêu cầu cân nhắc, tách needs/preferences, kiểm tra quyền cam kết và ghi rõ thỏa thuận; lịch sự không có nghĩa mơ hồ.",
      "Register depends on audience and relationship. In negotiation, use conditional and measured requests, separate needs from preferences, check authority to commit and record the agreement; politeness need not be vague.",
      "语域取决于读者和关系。协商时使用有条件、审慎的请求，区分需要与偏好，确认承诺权限并记录协议；礼貌不应等于模糊。",
    ),
    vocabulary: [
      v(
        "revised estimate",
        "dự toán sửa",
        "an updated prediction of charges",
        "修订估价",
      ),
      v(
        "essential",
        "thiết yếu",
        "necessary rather than merely preferred",
        "必需的",
      ),
      v(
        "push back",
        "nêu phản đối",
        "challenge a proposal or condition",
        "提出异议",
      ),
      v(
        "negotiable",
        "có thể thương lượng",
        "open to discussion and change",
        "可协商的",
      ),
      v(
        "measured",
        "cân nhắc",
        "careful and controlled in expression",
        "审慎的",
      ),
      v(
        "coordinator",
        "điều phối viên",
        "a person arranging details among participants",
        "协调员",
      ),
      v(
        "technician",
        "kỹ thuật viên",
        "a person supporting technical equipment",
        "技术人员",
      ),
      v(
        "on their behalf",
        "thay mặt họ",
        "acting for another person or group",
        "代表他们",
      ),
      v(
        "operational constraint",
        "giới hạn vận hành",
        "a practical limit in providing a service",
        "运作限制",
      ),
      v(
        "concession",
        "nhượng bộ",
        "a part of a demand given up in agreement",
        "让步",
      ),
      v(
        "preferences",
        "điều thích hơn",
        "choices wanted but not strictly necessary",
        "偏好",
      ),
      v("vague", "mơ hồ", "not exact enough to guide action", "模糊的"),
    ],
    questions: [
      c(
        "Why is the internal message unsuitable as the hotel request?",
        [
          "It assumes background and does not specify negotiable changes.",
          "Its informal wording makes a specific equipment request unnecessary.",
          "Its expression of concern amounts to acceptance of the revised quote.",
        ],
        "It assumes background and does not specify negotiable changes.",
        "Audience and communicative purpose determine the appropriate wording.",
      ),
      c(
        "Which need is presented as essential?",
        [
          "Two microphones for discussion",
          "Entry before nine for extra preparation",
          "A room different from the reserved one",
        ],
        "Two microphones for discussion",
        "Eva distinguishes equipment needed for the discussion from a useful preference.",
      ),
      c(
        "Why can later microphone use reduce the charge?",
        [
          "It changes the technician's unusually early requirement.",
          "It guarantees that setup time will be identical to the original schedule.",
          "It removes the equipment charge as well as the early technician requirement.",
        ],
        "It changes the technician's unusually early requirement.",
        "The coordinator links cost to staff availability, not arbitrary unwillingness.",
      ),
      c(
        "Why does Eva check with trainers before accepting?",
        [
          "She cannot assume authority to change their schedule.",
          "The lower charge makes their training priorities less relevant.",
          "Agreeing a hotel quote gives her authority over the trainers' start time.",
        ],
        "She cannot assume authority to change their schedule.",
        "The proposed concession affects people whose agreement is needed.",
      ),
      c(
        "Which request best fits measured negotiation?",
        [
          "Would you be able to separate the two charges so we can review our priorities?",
          "We would appreciate the original total, since the extra services are necessary.",
          "Could you reduce the total and we will review the details afterwards?",
        ],
        "Would you be able to separate the two charges so we can review our priorities?",
        "It explains a practical purpose while asking clearly and respectfully.",
      ),
      c(
        "What must the final written summary contain?",
        [
          "Equipment, revised timing, total and arrival details",
          "The preferred price and a general assurance that equipment will be available",
          "The earlier estimate without noting the revised setup conditions",
        ],
        "Equipment, revised timing, total and arrival details",
        "Confirmation records actionable terms, not merely positive tone.",
      ),
      t(
        "Complete the measured request: ___ separate the microphone and early-access charges? (Would / able)",
        "Would you be able to",
        "Would you be able to + base verb makes a clear, measured request.",
      ),
    ],
    unit: {
      objectives: [
        l(
          "Điều chỉnh giọng văn theo người nhận và mục đích.",
          "Adjust register to audience and purpose.",
          "按读者和目的调整语域。",
        ),
        l(
          "Thương lượng điều kiện, nhượng bộ và xác nhận chính xác.",
          "Negotiate conditions and concessions, then confirm precisely.",
          "协商条件和让步，再准确确认。",
        ),
      ],
      teachingPoints: [
        {
          title: l(
            "Cùng nội dung, khác người nhận",
            "The same concern, different audiences",
            "同一问题，不同读者",
          ),
          explanation: l(
            "Tin nội bộ có thể ngắn và dựa vào nền chung. Yêu cầu đối tác cần nền vừa đủ, lý do và hành động rõ; tránh biến cảm xúc thành buộc tội.",
            "Internal messages can be brief and rely on shared background. A partner request needs enough context, a reason and a clear action; do not turn frustration into accusation.",
            "内部消息可简短并依赖共同背景，对外请求需要适量背景、理由和清楚行动；别把挫折变成指责。",
          ),
          examples: [
            ex(
              "We need to know what is essential before we push back.",
              "Cần biết điều thiết yếu trước khi phản đối.",
              "提出异议前要知道哪些是必需的。",
            ),
            ex(
              "Could you separate the charges so that we can review the options?",
              "Bà có thể tách phí để chúng tôi xem các phương án không?",
              "能否分开费用，让我们评估选项？",
            ),
          ],
        },
        {
          title: l(
            "Nhượng bộ có điều kiện và xác nhận",
            "Conditional concessions and confirmation",
            "有条件的让步与确认",
          ),
          explanation: l(
            "If... we could diễn đạt lựa chọn, subject to confirmation giữ quyền quyết định đúng người. Cuối cùng ghi điều đã chốt và điều chưa chốt.",
            "If... we could presents an option; subject to confirmation preserves the right person's authority. Finally record settled and unsettled terms.",
            "if...we could表达选择，subject to confirmation保留相应人的决定权；最后记录已定与未定条款。",
          ),
          examples: [
            ex(
              "If early access cannot be included, we could prepare materials in advance.",
              "Nếu không gồm vào sớm, chúng tôi có thể chuẩn bị tài liệu trước.",
              "若不能含提前入场，我们可预先准备材料。",
            ),
            ex(
              "We can accept the later start, subject to the trainers' confirmation.",
              "Chúng tôi có thể nhận bắt đầu muộn hơn, tùy xác nhận của giảng viên.",
              "我们可接受晚些开始，但需讲师确认。",
            ),
          ],
        },
      ],
      pronunciation: [
        {
          text: "The microphones are essential; early access is a preference.",
          guide: l(
            "Nhấn ESSENTIAL đối chiếu PREFERENCE; dùng nhịp chắc, bình tĩnh thay vì giọng xin lỗi hoặc đối đầu.",
            "Contrast ESSENTIAL with PREFERENCE; use steady, calm rhythm rather than apologetic or confrontational delivery.",
            "对比重读ESSENTIAL和PREFERENCE，节奏平稳，不卑弱也不对抗。",
          ),
        },
      ],
      tasks: [
        task(
          "writing",
          l(
            "Viết email 140–220 từ thương lượng dự toán hư cấu: nhu cầu thiết yếu, sở thích có thể nhượng, câu hỏi về giới hạn đối tác, đề xuất có điều kiện và xác nhận cần nhận.",
            "Write a 140–220-word email negotiating an imagined estimate: identify an essential need, a preference you can concede, the partner's constraint, a conditional option and confirmation needed.",
            "写140–220词邮件协商虚构估价，列必需、可让步偏好、对方限制、有条件选择和所需确认。",
          ),
          "Dear Ms Grant, thank you for the updated estimate for our Saturday workshop. We appreciate the support your team has offered. The revised total is above our agreed budget, so could you separate the microphone charge from the early-access charge? Two microphones are essential for the discussion, whereas entering before nine would mainly give us additional preparation time. If early access cannot be included, we could arrive at the standard time and prepare the handouts beforehand. You mentioned that a technician is needed for the equipment. Would a nine-thirty start reduce that cost, and would the microphones still be available for the whole discussion? I would need to confirm the timing with our trainers before accepting a change. Please send the revised total and arrival instructions for that option. Once the trainers have agreed, I will summarise the equipment, access time and final charge in writing. Thank you for helping us find an arrangement that meets both teams' practical needs.",
          [
            l(
              "Thiết yếu và sở thích được phân biệt.",
              "Essential needs and negotiable preferences are distinguished.",
              "区分必需和可协商偏好。",
            ),
            l(
              "Yêu cầu cụ thể, lịch sự và xét giới hạn đối tác.",
              "Requests are precise, respectful and responsive to the partner's constraint.",
              "请求具体、尊重，并考虑对方限制。",
            ),
            l(
              "Không cam kết thay người khác; đủ điều cần xác nhận.",
              "Authority limits and required confirmations are explicit.",
              "权限限制和需要确认内容明确。",
            ),
          ],
        ),
        task(
          "speaking",
          l(
            "Nói 100–170 từ trong cuộc thương lượng: tóm ưu tiên hai bên, nhượng một điều, giữ một điều và hỏi để chốt thỏa thuận.",
            "In 100–170 words, negotiate aloud: summarise both sides' priorities, concede one point, preserve one need and ask a confirmation question.",
            "用100–170词口头协商，概述双方优先事项，让步一点、保留一项需要并提问确认。",
          ),
          "I understand that the early technician time is part of the extra charge. Our essential need is two microphones for the discussion; the earlier room access is more flexible. We could prepare the materials beforehand and arrive at nine, provided that the microphones are ready by nine thirty. I would need to check that start time with the trainers, so I cannot confirm it on their behalf today. Could you send the revised total for this option and explain whether technician support remains available during the session? Once we have the trainers' agreement, I will confirm the equipment, timing and charge in one email. That should give both sides a clear record rather than a general understanding.",
          [
            l(
              "Nhượng bộ đi cùng điều kiện cụ thể.",
              "The concession includes a specific condition.",
              "让步包含具体条件。",
            ),
            l(
              "Giữ quan hệ bằng cách nêu nhu cầu và giới hạn trung lập.",
              "Needs and constraints are expressed neutrally to preserve the relationship.",
              "中立表达需要和限制，保持关系。",
            ),
            l(
              "Câu hỏi cuối đủ cụ thể để chốt tiếp.",
              "The final question is specific enough for the next agreement step.",
              "最后问题具体，便于下一步确认。",
            ),
          ],
        ),
      ],
      review: [
        l(
          "Tôi đã chuyển cảm xúc nội bộ thành yêu cầu đối tác rõ chưa?",
          "Have I turned internal frustration into a clear partner request?",
          "我是否把内部不满转为明确对外请求？",
        ),
        l(
          "Ai cần đồng ý trước khi tôi cam kết?",
          "Whose agreement is needed before I commit?",
          "承诺前需要谁同意？",
        ),
      ],
    },
  }),
  lesson(9, {
    title: l(
      "Hai nguồn về cùng một thị trấn",
      "Two accounts of the same town",
      "同一小镇的两种叙述",
    ),
    skill: "reading",
    minutes: 35,
    text: `Source A is a visitor guide produced by the Harbour Town tourism office. It describes a recently renovated waterfront as a lively place with cafés, a level walking path and improved lighting. The guide reports that foot traffic increased during the summer opening weekend. It recommends the area to families and presents the renovation as evidence of the town's investment in public space.

Source B is a short report from a local access group. Its volunteers interviewed twelve residents who use walking aids or wheelchairs and visited the waterfront at different times. They welcome the level path and lighting, but several interviewees describe difficulty reaching it from nearby bus stops. Two entrances involve steep slopes, and temporary café signs sometimes narrow the remaining accessible route. The report calls for a joined-up access review rather than rejecting the renovation entirely.

These sources do not necessarily contradict each other. A waterfront can attract more visitors and still be difficult for some people to reach. Their purposes and methods are different: the guide promotes the area and gives a broad impression, while the access report examines a particular group's experiences in more detail. Neither should be treated as a complete account of every resident or visitor.

A student preparing a summary first writes that the renovation has been both successful and unsuccessful. Her teacher asks what each word means in that sentence. The student revises it to separate popularity, path design and the route from transport. She attributes each claim and keeps the access group's small interview sample visible. She also notes that opening-weekend foot traffic may not represent everyday use.

The revised summary suggests that the renovation improved some features while leaving gaps in the wider journey. It does not decide that one source is dishonest simply because it emphasises different information. A useful comparison identifies agreement, differences in focus and evidence that is still missing. In this case, repeated access checks and visitor counts beyond the launch weekend would help test whether the improvements work consistently for different users.`,
    translation: [
      "Nguồn A là hướng dẫn của văn phòng du lịch Harbour Town. Nó mô tả bờ nước mới sửa là nơi sôi động, có quán, lối đi phẳng và đèn tốt hơn; nói lượng người đi bộ tăng cuối tuần mở cửa mùa hè, khuyên gia đình tới và xem sửa là đầu tư không gian công cộng. Nguồn B là báo cáo ngắn của nhóm tiếp cận địa phương. Tình nguyện viên phỏng vấn mười hai cư dân dùng dụng cụ hỗ trợ đi hoặc xe lăn và thăm nhiều giờ. Họ hoan nghênh lối phẳng và đèn nhưng vài người khó đến từ trạm xe buýt. Hai cửa có dốc cao; biển quán tạm đôi khi làm hẹp lối tiếp cận còn lại. Nhóm yêu cầu xem toàn hành trình, không bác hoàn toàn sửa. Hai nguồn không nhất thiết mâu thuẫn: bờ nước có thể hút người hơn mà vẫn khó đến cho một số. Mục đích, cách làm khác: hướng dẫn quảng bá và ấn tượng rộng, báo cáo xét trải nghiệm nhóm cụ thể chi tiết hơn. Không nguồn nào kể trọn mọi người. Sinh viên tóm ban đầu rằng cải tạo vừa thành công vừa thất bại. Giáo viên hỏi mỗi từ nghĩa gì. Cô sửa để tách phổ biến, thiết kế lối và đường từ giao thông; gắn nguồn từng phát biểu, giữ rõ mẫu phỏng vấn nhỏ và lưu ý cuối tuần ra mắt có thể không đại diện thường ngày. Bản sửa gợi cải thiện một số phần nhưng còn khoảng trống cả hành trình; không kết luận nguồn nào gian dối chỉ vì nhấn thông tin khác. So sánh hữu ích xác định đồng ý, khác trọng tâm và bằng chứng thiếu. Kiểm tra tiếp cận lặp và đếm khách ngoài cuối tuần mở sẽ giúp xét cải thiện có ổn định với nhiều người không.",
      "来源A是港湾镇旅游办公室的游客指南。它把新修滨水区描述为有咖啡馆、平坦步道和更好照明的热闹地方，报告夏季开放周末人流增加，推荐家庭到访，并把改造作为投资公共空间的例子。来源B是本地无障碍团体的短报告。志愿者采访十二位使用助行器或轮椅的居民，并在不同时段实地查看。他们欢迎平路和照明，但几位受访者说从附近公交站到达仍困难。两个入口有陡坡，临时咖啡馆招牌有时缩窄剩余无障碍路线。报告要求连贯检查整个行程，并非全面反对改造。两者未必矛盾：滨水区可吸引更多访客，同时仍让某些人难以到达。目的与方法不同，指南宣传并提供整体印象，报告深入研究特定群体。两者都不是所有居民和游客的完整描述。一位学生最初总结为改造既成功又失败。老师问这些词具体指什么。她改为区分受欢迎程度、步道设计和从交通点到达的路线，逐项归属来源，保留小样本限制，并指出开放周末人流未必代表日常使用。新摘要认为部分设施改善，但整体旅程仍有缺口；不会因侧重点不同就认定某来源不诚实。有用比较指出共识、焦点差异和缺失证据。重复无障碍检查及非开放周末人流统计，可进一步检验改善对不同用户是否稳定有效。",
    ],
    explanation: l(
      "Tóm tắt nguồn bằng từ của mình, gắn mỗi phát biểu với nguồn. Khác mục đích không tự là mâu thuẫn; so tiêu chí, mẫu và thời điểm trước. Một tổng hợp giữ được đồng ý và khác biệt, không chỉ chia nguồn thành tốt/xấu.",
      "Summarise in your own words and attribute each claim. Different purposes do not automatically create contradiction; compare criteria, samples and time periods first. Synthesis preserves agreement and differences instead of labelling one source good and another bad.",
      "用自己的话总结并归属每项主张。目的不同不自动产生矛盾，先比较标准、样本与时间。综合保留共识和差异，而不简单给来源贴好坏标签。",
    ),
    vocabulary: [
      v(
        "waterfront",
        "khu ven mặt nước",
        "an area beside a river or harbour",
        "滨水区",
      ),
      v("renovated", "đã cải tạo", "improved or repaired", "翻修的"),
      v(
        "foot traffic",
        "lượng người đi bộ",
        "the number or flow of pedestrians",
        "行人流量",
      ),
      v(
        "walking aids",
        "dụng cụ hỗ trợ đi",
        "devices helping people walk",
        "助行器",
      ),
      v(
        "interviewees",
        "người được phỏng vấn",
        "people answering interview questions",
        "受访者",
      ),
      v("steep slopes", "dốc cao", "surfaces rising sharply", "陡坡"),
      v(
        "accessible route",
        "lối tiếp cận phù hợp",
        "a route usable by people with relevant access needs",
        "无障碍路线",
      ),
      v(
        "joined-up",
        "liên kết toàn bộ",
        "coordinated across connected parts",
        "连贯统筹的",
      ),
      v(
        "contradict",
        "mâu thuẫn",
        "make claims that cannot both be true in the same sense",
        "相矛盾",
      ),
      v(
        "attribute",
        "gắn nguồn",
        "identify where a statement comes from",
        "归属来源",
      ),
      v("represent", "đại diện", "reflect a wider situation", "代表"),
      v(
        "synthesis",
        "tổng hợp",
        "a combined account relating different sources",
        "综合",
      ),
    ],
    questions: [
      c(
        "What does Source A mainly emphasise?",
        [
          "The area's appeal and launch-weekend popularity",
          "A detailed study of twelve access journeys",
          "Daily access patterns among residents with mobility needs",
        ],
        "The area's appeal and launch-weekend popularity",
        "Its promotional purpose focuses on attractions and launch foot traffic.",
      ),
      c(
        "What limitation does Source B identify?",
        [
          "Reaching the path from transport can still be difficult.",
          "The level waterfront path is the main barrier identified.",
          "The launch-weekend crowd caused the steep entrances.",
        ],
        "Reaching the path from transport can still be difficult.",
        "It welcomes some features while identifying gaps in the wider journey.",
      ),
      c(
        "Why can both accounts be partly true?",
        [
          "Popularity and access for specific users are different criteria.",
          "The interview sample provides the same evidence as the visitor count.",
          "The two sources assess the same criterion over the same period.",
        ],
        "Popularity and access for specific users are different criteria.",
        "They assess distinct aspects of the same area.",
      ),
      c(
        "What weakens the student's first summary?",
        [
          "Success and failure are not defined by specific criteria.",
          "It gives too much detail about the sources' sampling methods.",
          "It treats increased popularity as an irrelevant observation.",
        ],
        "Success and failure are not defined by specific criteria.",
        "The broad labels hide what improved and what remains difficult.",
      ),
      c(
        "Which attribution is most accurate?",
        [
          "The access group reported difficulties among some interviewees.",
          "All residents said the area was inaccessible.",
          "The tourism office established sustained growth in everyday use.",
        ],
        "The access group reported difficulties among some interviewees.",
        "It preserves source, sample and qualified scope.",
      ),
      c(
        "What further evidence would strengthen the comparison?",
        [
          "Repeated access checks and counts beyond the opening weekend",
          "A larger launch-weekend count without further route checks",
          "More promotional descriptions from the same weekend",
        ],
        "Repeated access checks and counts beyond the opening weekend",
        "These checks address consistency and the limited sampling periods.",
      ),
      t(
        "Complete the source comparison: The accounts differ in focus, but they do not ___ contradict each other. (necessary; adverb)",
        "necessarily",
        "Necessarily avoids assuming that different emphasis means incompatible claims.",
      ),
    ],
    unit: {
      objectives: [
        l(
          "Tổng hợp hai nguồn theo đồng ý, khác biệt và giới hạn.",
          "Synthesise two sources through agreement, differences and limits.",
          "按共识、差异和局限综合两个来源。",
        ),
        l(
          "Phân biệt mâu thuẫn thật với tiêu chí hoặc trọng tâm khác.",
          "Distinguish contradiction from different criteria or focus.",
          "区分真正矛盾与不同标准或焦点。",
        ),
      ],
      teachingPoints: [
        {
          title: l(
            "Gắn nguồn và diễn đạt lại",
            "Attribution and paraphrase",
            "归属与改述",
          ),
          explanation: l(
            "The guide reports / the group found giữ người đưa phát biểu. Đổi cách diễn đạt nhưng không đổi nhóm, lượng hoặc mức chắc.",
            "The guide reports / the group found keeps the claim's source visible. Change wording without changing population, amount or certainty.",
            "the guide reports或the group found保留主张来源；改措辞但不改群体、数量或确定性。",
          ),
          examples: [
            ex(
              "The guide reports increased foot traffic during the opening weekend.",
              "Hướng dẫn báo lượng người tăng trong cuối tuần mở.",
              "指南报告开放周末行人增加。",
            ),
            ex(
              "Some interviewees described difficulty reaching the path.",
              "Một số người phỏng vấn mô tả khó đến lối đi.",
              "一些受访者描述到达步道的困难。",
            ),
          ],
        },
        {
          title: l(
            "Tổng hợp không xóa khác biệt",
            "Synthesis without erasing differences",
            "综合但不抹去差异",
          ),
          explanation: l(
            "Both... but/while... giữ điểm chung và khác. Kiểm tra cùng đối tượng, thời điểm và tiêu chí trước khi dùng contradict.",
            "Both... but/while... preserves shared and distinct points. Check population, period and criterion before claiming contradiction.",
            "both...but/while保留共同点和区别；声称矛盾前检查群体、时间和标准是否一致。",
          ),
          examples: [
            ex(
              "Both sources welcome some improvements, while the access report identifies wider-route gaps.",
              "Cả hai hoan nghênh vài cải thiện, còn báo cáo tiếp cận chỉ khoảng trống toàn tuyến.",
              "两者都肯定部分改善，而无障碍报告指出整体路线缺口。",
            ),
            ex(
              "A popular destination is not necessarily accessible to every user.",
              "Điểm đến phổ biến không nhất thiết thuận tiếp cận với mọi người.",
              "受欢迎的目的地不一定适合所有人通行。",
            ),
          ],
        },
      ],
      pronunciation: [
        {
          text: "Both sources recognise improvements, but they assess different things.",
          guide: l(
            "Nhấn BOTH và DIFFERENT THINGS; ngắt trước but để điểm chung không bị mất trong khác biệt.",
            "Stress BOTH and DIFFERENT THINGS; pause before but so the shared point remains audible.",
            "重读BOTH和DIFFERENT THINGS，but前停顿，保留共识的可听性。",
          ),
        },
      ],
      tasks: [
        task(
          "writing",
          l(
            "Viết tổng hợp 140–220 từ từ hai nguồn trong bài: diễn đạt lại, gắn nguồn, một đồng ý, một khác tiêu chí và hai giới hạn; không thêm số liệu không có.",
            "Write a 140–220-word synthesis of the two sources: paraphrase and attribute, identify agreement and a difference in criteria, and explain two limits without inventing data.",
            "用140–220词综合文中两个来源，改述并归属，指出共识、标准差异和两个局限，不编造数据。",
          ),
          "The tourism guide and the access report describe different aspects of the renovated waterfront. The guide highlights cafés, lighting and a level path, and reports higher foot traffic during the opening weekend. The access group also welcomes the path and lighting, but some of its twelve interviewees found the journey from bus stops difficult. Steep entrances and temporary signs affected the route. These accounts do not necessarily contradict each other: popularity is different from continuous access for particular users. The guide's launch-weekend figure may not represent everyday use, while the interview sample cannot describe every resident's experience. A fair summary is that some features have improved, but the wider journey still has gaps. I would avoid reducing this to success versus failure without stating the criterion. Repeated route checks and visitor counts at ordinary times would help test consistency. Further interviews with different users could also show whether the access problems are isolated or persistent.",
          [
            l(
              "Mỗi phát biểu quan trọng được gắn đúng nguồn.",
              "Key claims are attributed to the correct source.",
              "关键主张归于正确来源。",
            ),
            l(
              "Tổng hợp giữ chung, khác và giới hạn mẫu/thời gian.",
              "Agreement, differences and sample/time limits are preserved.",
              "保留共识、差异及样本和时间限制。",
            ),
            l(
              "Không tạo mâu thuẫn hoặc dữ liệu mới ngoài nguồn.",
              "No contradiction or new data is invented.",
              "不编造矛盾或新数据。",
            ),
          ],
        ),
        task(
          "speaking",
          l(
            "Nói 100–170 từ cho bạn chưa đọc hai nguồn: nêu mỗi nguồn nói gì, giải thích chúng có thể cùng đúng và hỏi cần chứng cứ gì tiếp.",
            "In 100–170 words, brief someone who has not read the sources: explain each account, show how both may be true and identify evidence needed next.",
            "用100–170词向未读来源的人介绍两种叙述，说明为何可同时成立，并指出下一步证据。",
          ),
          "The visitor guide presents the waterfront as lively and points to increased foot traffic at the launch. The access group focuses on twelve residents using walking aids or wheelchairs. It welcomes the level path but reports difficulty getting there from bus stops. I don't think we should call one account true and the other false simply because their emphasis differs. A place can be popular and still be difficult to reach for some users. We also need to remember that one figure comes from a special weekend and the interviews cover a small group. I would ask for repeated route checks and counts at ordinary times before making a broad judgement about the renovation.",
          [
            l(
              "Người nghe hiểu mục đích khác của hai nguồn.",
              "The listener understands the sources' different purposes.",
              "听者理解两个来源的不同目的。",
            ),
            l(
              "Giải thích cùng đúng bằng tiêu chí cụ thể.",
              "Compatible claims are explained through specific criteria.",
              "用具体标准解释主张可兼容。",
            ),
            l(
              "Nói rõ giới hạn và kiểm tra tiếp theo.",
              "Limits and a next check are stated clearly.",
              "清楚说明限制和后续检查。",
            ),
          ],
        ),
      ],
      review: [
        l(
          "Tôi đã giữ nhóm người và thời điểm của mỗi nguồn?",
          "Have I preserved each source's population and time period?",
          "我是否保留每个来源的群体与时间？",
        ),
        l(
          "Khác trọng tâm có thực sự khiến hai phát biểu không thể cùng đúng?",
          "Does different focus make the claims genuinely incompatible?",
          "不同重点是否真的使主张无法同时成立？",
        ),
      ],
    },
  }),
  lesson(10, {
    title: l(
      "Đọc số liệu và mẫu số",
      "Reading the figures and the denominator",
      "读懂数据与分母",
    ),
    skill: "reading",
    minutes: 35,
    text: `The facilities team at Alder House wanted to find out whether a recent energy-saving campaign had worked. In April, the building used 1,200 kilowatt-hours of electricity. In May, it used 900. A draft newsletter described the fall as a twenty-five per cent improvement in efficiency and thanked room users for switching off lights. The total had certainly fallen, but the proposed explanation needed checking.

The booking records showed another change. There had been 400 booked room-hours in April and only 240 in May, when several regular groups were away. Dividing total electricity by booked hours produced three kilowatt-hours per booked hour in April and 3.75 in May. On that measure, consumption had risen by twenty-five per cent. This did not mean the campaign had made users wasteful. It showed that a lower total and a higher ratio can occur together when the denominator falls faster.

The building's meter also covered entrance lighting, a refrigerator and equipment that operated between bookings. A booked room-hour was therefore not a direct measurement of all activity or of one room's electricity. May was warmer, and the reception desk had closed earlier on several days. These differences could affect use independently of the campaign. Neither the total nor the ratio, taken alone, established what caused the change.

At a staff meeting, the caretaker suggested publishing both figures with their definitions. A volunteer worried that this would confuse readers. The team agreed that a short explanation was better than a simple success claim which might later need correcting. They would say that overall consumption had fallen, while use per booked hour had increased, and that the months were not fully comparable.

For the next review, they planned to record opening hours, weather conditions and the periods when major equipment ran. They also proposed comparing several months rather than choosing one convenient pair. The campaign might still be useful, but its effect needed a fairer comparison. The purpose of the figures was to guide a decision, not merely to produce an impressive headline.`,
    translation: [
      "Nhóm quản lý cơ sở tại Alder House muốn biết chiến dịch tiết kiệm năng lượng gần đây có hiệu quả không. Tháng Tư, tòa nhà dùng 1.200 kilowatt-giờ điện; tháng Năm dùng 900. Bản tin dự thảo gọi mức giảm là hiệu suất cải thiện 25% và cảm ơn người dùng phòng vì tắt đèn. Tổng lượng chắc chắn giảm, nhưng lời giải thích cần kiểm tra. Hồ sơ đặt phòng cho thấy thay đổi khác: tháng Tư có 400 giờ phòng được đặt, tháng Năm chỉ 240 vì vài nhóm thường xuyên đi vắng. Chia tổng điện cho giờ đặt được 3 kilowatt-giờ mỗi giờ đặt tháng Tư và 3,75 tháng Năm. Theo thước đo này, tiêu thụ tăng 25%. Không có nghĩa chiến dịch khiến người dùng lãng phí; tổng thấp hơn và tỷ số cao hơn có thể cùng xảy ra khi mẫu số giảm nhanh hơn. Công tơ còn tính đèn lối vào, tủ lạnh và thiết bị chạy giữa các lượt đặt. Một giờ phòng được đặt vì vậy không đo trực tiếp mọi hoạt động hay điện của một phòng. Tháng Năm ấm hơn, quầy lễ tân đóng sớm vài ngày; chúng có thể ảnh hưởng độc lập với chiến dịch. Tổng hay tỷ số riêng lẻ đều chưa xác định nguyên nhân thay đổi. Tại họp, người trông nhà đề nghị công bố cả hai số với định nghĩa. Một tình nguyện viên lo làm người đọc rối. Nhóm nhất trí giải thích ngắn tốt hơn tuyên bố thành công đơn giản có thể phải sửa. Họ sẽ nói tổng tiêu thụ giảm, còn lượng mỗi giờ đặt tăng, và hai tháng không hoàn toàn so sánh được. Lần tới họ ghi giờ mở, thời tiết và thời gian thiết bị lớn hoạt động, đồng thời so nhiều tháng thay vì chọn một cặp thuận tiện. Chiến dịch có thể vẫn hữu ích nhưng tác động cần so công bằng hơn. Số liệu nhằm hướng dẫn quyết định, không chỉ tạo tiêu đề ấn tượng.",
      "奥尔德楼设施团队想知道近期节能活动是否有效。四月大楼用了1,200千瓦时电，五月用了900。通讯草稿把下降描述为效率提高百分之二十五，并感谢使用者关灯。总量确实下降，但这个解释需要核查。预约记录还显示另一变化：四月有400个已预约房间小时，五月只有240，因为几个常来小组外出。总电量除以预约小时，四月为每小时3千瓦时，五月为3.75。按这一指标，用量增长百分之二十五。这不表示活动使用户浪费，而说明分母下降更快时，较低总量和较高比值可以同时出现。大楼电表也覆盖入口照明、冰箱和预约间隙运行的设备。因此已预约房间小时不是对全部活动或单间用电的直接测量。五月更暖，接待处有几天提前关闭，这些变化可能独立影响用电。总量或比值单独都不能确定变化原因。会上管理员建议同时公布两组数据及定义。一名志愿者担心读者困惑，团队却同意简短说明比以后可能要纠正的简单成功宣告更好。他们会说总用电下降，每预约小时用电上升，而且两个月不能完全直接比较。下次评估将记录开放时间、天气和主要设备运行时段，并比较数月而非挑选方便的一对。活动可能仍有益，但其效果需要更公平的比较。数据用于指导决定，而不只是制造醒目的标题。",
    ],
    explanation: l(
      "Đọc tổng, tỷ lệ và mẫu số riêng biệt. Phần trăm giảm không tự chứng minh hiệu suất tốt hơn. Giữ đơn vị, giai đoạn và giới hạn đo lường trong cách diễn đạt; giải thích hai chỉ số khác chiều mà không ép chọn một số duy nhất.",
      "Read totals, ratios and denominators separately. A percentage fall does not itself establish better efficiency. Preserve units, periods and measurement limits, and explain opposing indicators without selecting only the convenient one.",
      "分别理解总量、比值与分母。百分比下降本身不能证明效率提高。表述保留单位、时期和测量局限，解释方向不同的指标，不只选择方便的数据。",
    ),
    vocabulary: [
      v(
        "facilities team",
        "nhóm quản lý cơ sở",
        "staff responsible for a building's operation",
        "设施管理团队",
      ),
      v(
        "kilowatt-hour",
        "kilowatt-giờ",
        "a unit of electrical energy",
        "千瓦时",
      ),
      v(
        "efficiency",
        "hiệu suất",
        "output or benefit in relation to resources used",
        "效率",
      ),
      v("consumption", "lượng tiêu thụ", "the amount used", "消耗量"),
      v(
        "denominator",
        "mẫu số",
        "the quantity by which another is divided",
        "分母",
      ),
      v(
        "ratio",
        "tỷ số",
        "a relationship obtained by comparing quantities",
        "比值",
      ),
      v(
        "booked room-hours",
        "giờ phòng được đặt",
        "the total hours reserved across rooms",
        "已预约房间小时",
      ),
      v("meter", "công tơ", "a device measuring use", "计量表"),
      v(
        "independently",
        "độc lập",
        "without depending on another factor",
        "独立地",
      ),
      v(
        "comparable",
        "có thể so sánh",
        "similar enough for a fair comparison",
        "可比较的",
      ),
      v(
        "convenient pair",
        "cặp thuận tiện",
        "two examples chosen because they suit a claim",
        "方便选取的一对",
      ),
      v(
        "establish",
        "xác lập",
        "provide sufficient grounds for a conclusion",
        "确立",
      ),
    ],
    questions: [
      c(
        "What can the electricity totals establish directly?",
        [
          "Less electricity was used in May than in April.",
          "Users became twenty-five per cent more efficient.",
          "Switching off lights caused the entire decrease.",
        ],
        "Less electricity was used in May than in April.",
        "The totals establish the direction of measured use, not its cause or efficiency.",
      ),
      c(
        "Why did electricity per booked hour rise?",
        [
          "Booked hours fell proportionally more than electricity use.",
          "Electricity use rose while booked hours stayed constant.",
          "Both quantities fell by the same percentage.",
        ],
        "Booked hours fell proportionally more than electricity use.",
        "Hours fell forty per cent, whereas total electricity fell twenty-five per cent.",
      ),
      c(
        "Which comparison preserves the correct units?",
        [
          "Use rose from 3 to 3.75 kilowatt-hours per booked hour.",
          "Booked hours rose from 900 to 1,200 kilowatt-hours.",
          "The building used 240 kilowatt-hours per room in May.",
        ],
        "Use rose from 3 to 3.75 kilowatt-hours per booked hour.",
        "The ratio divides building electricity by booked room-hours; it is not the raw total.",
      ),
      c(
        "Why is the ratio an imperfect measure of room efficiency?",
        [
          "The meter includes equipment operating outside booked hours.",
          "A kilowatt-hour measures energy rather than money.",
          "The team recorded bookings in hours rather than minutes.",
        ],
        "The meter includes equipment operating outside booked hours.",
        "The numerator covers activity not represented by booked room-hours.",
      ),
      c(
        "Which newsletter sentence is best supported?",
        [
          "Total use fell, but the months differed in activity and conditions.",
          "The campaign reduced each room's electricity use by a quarter.",
          "The higher ratio shows that the campaign should be abandoned.",
        ],
        "Total use fell, but the months differed in activity and conditions.",
        "It reports the measured fall and retains comparison limits.",
      ),
      c(
        "What is the main purpose of collecting more contextual records?",
        [
          "To make later comparisons fairer and examine possible explanations",
          "To ensure that the next headline reports another decrease",
          "To replace electricity measurements with opinions about the campaign",
        ],
        "To make later comparisons fairer and examine possible explanations",
        "Opening hours, weather and equipment activity may account for differences.",
      ),
      t(
        "Complete with an accurate comparative phrase: Booked hours fell ___ electricity use, so the ratio increased. (fast)",
        "faster than",
        "Faster than compares the proportional falls here; it does not claim that energy use increased in total.",
      ),
    ],
    unit: {
      objectives: [
        l(
          "Mô tả tổng, tỷ số và thay đổi phần trăm với đơn vị đúng.",
          "Describe totals, ratios and percentage changes with accurate units.",
          "用正确单位描述总量、比值与百分比变化。",
        ),
        l(
          "Giải thích giới hạn của một suy luận dựa trên số liệu.",
          "Explain the limits of an inference drawn from figures.",
          "解释从数据推论的局限。",
        ),
      ],
      teachingPoints: [
        {
          title: l(
            "Tổng và số tính trên mỗi đơn vị",
            "Totals and per-unit figures",
            "总量与每单位数值",
          ),
          explanation: l(
            "Per chỉ mẫu số. From...to cho giá trị đầu cuối; by cho lượng hoặc phần trăm thay đổi. Kiểm tra lượng so trước khi gọi tăng là tốt hay xấu.",
            "Per identifies the denominator. From...to gives starting and ending values; by gives the amount or percentage change. Check the quantity before treating an increase as good or bad.",
            "per说明分母；from...to表示起止值，by表示变化量或百分比。先检查比较的数量，再判断上升好坏。",
          ),
          examples: [
            ex(
              "Total use fell from 1,200 to 900 kilowatt-hours, a decrease of twenty-five per cent.",
              "Tổng dùng giảm từ 1.200 xuống 900 kilowatt-giờ, tức giảm 25%.",
              "总用量从1,200降至900千瓦时，下降百分之二十五。",
            ),
            ex(
              "Use per booked hour rose by twenty-five per cent, from 3 to 3.75.",
              "Lượng mỗi giờ đặt tăng 25%, từ 3 lên 3,75.",
              "每预约小时用量从3升到3.75，增长百分之二十五。",
            ),
          ],
        },
        {
          title: l(
            "Mô tả bằng chứng mà chưa khẳng định nguyên nhân",
            "Reporting evidence without settling causation",
            "报告证据而不确定因果",
          ),
          explanation: l(
            "Although/while nối các kết quả khác chiều. May reflect và cannot establish giữ nguyên giới hạn; giải thích yếu tố cụ thể thay vì chỉ nói số liệu phức tạp.",
            "Although/while connects differently moving results. May reflect and cannot establish retain limits; name the relevant factor rather than merely calling figures complicated.",
            "although或while连接不同方向的结果。may reflect和cannot establish保留局限，并具体指出因素，而不只说数据复杂。",
          ),
          examples: [
            ex(
              "Although the total fell, the per-hour figure increased.",
              "Mặc dù tổng giảm, số tính mỗi giờ tăng.",
              "虽然总量下降，每小时数值却上升。",
            ),
            ex(
              "The fall may reflect reduced activity as well as the campaign.",
              "Mức giảm có thể phản ánh hoạt động ít đi cùng với chiến dịch.",
              "下降可能反映活动减少以及节能活动。",
            ),
          ],
        },
      ],
      pronunciation: [
        {
          text: "The total fell by twenty-five per cent, while the per-hour figure rose.",
          guide: l(
            "Nhấn TOTAL, FELL và ROSE để rõ hai chỉ số; đọc per-hour thành nhóm từ, ngắt sau per cent.",
            "Stress TOTAL, FELL and ROSE to distinguish the indicators; group per-hour together and pause after per cent.",
            "重读TOTAL、FELL和ROSE区分指标；per-hour连成一组，在per cent后停顿。",
          ),
        },
      ],
      tasks: [
        task(
          "writing",
          l(
            "Viết bản tin 140–220 từ cho người dùng Alder House: báo cả hai chỉ số, giải thích mẫu số, hai giới hạn và đề nghị kiểm tra tiếp; không tuyên bố chiến dịch gây toàn bộ mức giảm.",
            "Write a 140–220-word newsletter for Alder House users: report both indicators, explain the denominator, identify two limits and propose a next check without attributing the whole fall to the campaign.",
            "为奥尔德楼使用者写140–220词通讯，报告两个指标、解释分母、指出两个局限及后续检查，不把全部下降归因于活动。",
          ),
          "Electricity use at Alder House fell from 1,200 kilowatt-hours in April to 900 in May, a reduction of twenty-five per cent. However, booked room-hours fell from 400 to 240. Electricity per booked hour therefore rose from 3 to 3.75 kilowatt-hours. The total and the ratio describe different things: the ratio can increase when the number of booked hours falls more quickly. This does not show that users became more wasteful. The meter includes entrance lighting and equipment running between bookings, so booked hours do not represent all electricity-using activity. May was also warmer, and reception sometimes closed earlier. We cannot yet say how much of the fall resulted from the campaign. For the next review, we will record opening hours and major equipment use, alongside weather and bookings. Comparing several months should provide a fairer basis for a decision. Please continue switching off unnecessary lights while we examine the results more carefully.",
          [
            l(
              "Hai chỉ số, đơn vị và mức thay đổi được báo đúng.",
              "Both indicators, units and changes are reported accurately.",
              "准确报告两个指标、单位与变化。",
            ),
            l(
              "Giải thích mẫu số và ít nhất hai giới hạn cụ thể.",
              "The denominator and at least two specific limits are explained.",
              "解释分母及至少两个具体局限。",
            ),
            l(
              "Kết luận thận trọng gắn với kiểm tra khả thi.",
              "A cautious conclusion connects to a feasible next check.",
              "审慎结论联系可行的后续检查。",
            ),
          ],
        ),
        task(
          "speaking",
          l(
            "Nói 100–170 từ cho người bảo hai chỉ số mâu thuẫn: giải thích chúng cùng đúng ra sao bằng số, rồi nói chưa thể kết luận điều gì.",
            "In 100–170 words, respond to someone who says the indicators contradict each other: use the numbers to explain compatibility and state what cannot yet be concluded.",
            "用100–170词回应认为两指标矛盾的人，用数字解释它们为何兼容，并说明尚不能得出的结论。",
          ),
          "Both figures can be correct. The building used less electricity in May: 900 kilowatt-hours instead of 1,200. But booked hours dropped even more, from 400 to 240. When we divide electricity by those hours, the result rises from 3 to 3.75. That ratio does not measure one room's efficiency directly because the meter includes lights and equipment running outside bookings. Weather and opening times changed too. I would therefore report the lower total without claiming that the campaign caused all of it. We need several comparable periods and better records of building activity. Which measure would best help us decide what to change next?",
          [
            l(
              "Dùng số để giải thích sự tương thích của chỉ số.",
              "Numbers explain why the indicators are compatible.",
              "用数字解释指标为何兼容。",
            ),
            l(
              "Người nghe hiểu giới hạn đo lường và nguyên nhân.",
              "The listener understands measurement and causal limits.",
              "听者理解测量和因果局限。",
            ),
            l(
              "Kết thúc bằng câu hỏi gắn mục đích quyết định.",
              "A closing question connects the figures to a decision.",
              "结尾问题把数据与决定联系起来。",
            ),
          ],
        ),
      ],
      review: [
        l(
          "Tôi đã phân biệt giảm tổng với hiệu suất tốt hơn?",
          "Have I distinguished a lower total from better efficiency?",
          "我是否区分总量下降与效率提高？",
        ),
        l(
          "Mẫu số và các điều kiện so sánh đã được nói rõ?",
          "Have I made the denominator and comparison conditions clear?",
          "我是否说明分母与比较条件？",
        ),
      ],
    },
  }),
  lesson(11, {
    title: l(
      "Đề xuất có thể xem xét",
      "A proposal that can be assessed",
      "可评估的提案",
    ),
    skill: "reading",
    minutes: 35,
    text: `Proposal to the student services committee: a limited evening study pilot

Purpose and evidence. This proposal seeks permission to test a quiet study space after the main library closes at six. Some students cannot study easily at home because of shared rooms, caring responsibilities or unreliable internet. In a voluntary survey, 58 of 210 respondents requested later access. This indicates an interest among respondents, but it does not establish demand across the whole college. A trial would provide more useful evidence before a permanent commitment.

Options considered. Extending the entire library would offer familiar facilities, but would require additional desk and security cover across a large building. Renovating an empty storeroom would create a dedicated space, although its ventilation and electrical needs have not been assessed. A third option is to use Seminar Room Four, which already has twenty seats and internet access. Its availability on Tuesday and Thursday evenings makes this the most practical starting point, subject to confirmation from the timetable team.

Recommended arrangement. A six-week pilot would keep the room open until half past seven on those evenings. One staff member would supervise access for an additional ninety minutes each time: three extra staff-hours per week. We request authorization to schedule this cover, use existing furniture and display clear access information. Students could sign in at the desk rather than needing a separate online booking account.

Risks and responsibilities. The facilities manager would confirm safe occupancy and arrange any change to cleaning times before the pilot began. The recommendation depends on staff cover being agreed; it should not become an unpaid extension of someone's working day. Noise and access concerns would be reported through a short desk log. If the room were needed for teaching, students would receive advance notice rather than arrive to find it closed.

Evaluation and decision. Student services would review attendance, recurring access difficulties and staff workload after three weeks and at the end. Brief feedback would include people who tried to attend but could not. A successful pilot would demonstrate useful access at a manageable workload, rather than simply a high headcount. The committee is asked to approve the limited trial subject to these checks, not to guarantee a permanent evening service.`,
    translation: [
      "Đề xuất gửi hội đồng dịch vụ sinh viên: thử nghiệm học buổi tối có giới hạn. Mục đích và bằng chứng: xin phép thử không gian yên tĩnh sau khi thư viện chính đóng lúc sáu giờ. Một số sinh viên khó học ở nhà vì phòng chung, trách nhiệm chăm sóc hoặc mạng không ổn định. Khảo sát tự nguyện có 58 trong 210 người trả lời muốn mở muộn hơn; nó cho thấy quan tâm của nhóm trả lời, chưa xác lập nhu cầu toàn trường. Thử nghiệm giúp có chứng cứ hơn trước cam kết lâu dài. Phương án: mở cả thư viện đem tiện nghi quen nhưng cần thêm người quầy và bảo vệ tòa lớn. Sửa kho trống tạo chỗ riêng nhưng chưa đánh giá thông gió và điện. Phương án ba dùng phòng seminar Bốn sẵn hai mươi ghế và mạng, trống tối thứ Ba và thứ Năm: điểm bắt đầu thực tế nhất, chờ bộ phận thời khóa biểu xác nhận. Sắp xếp đề nghị: sáu tuần mở đến bảy giờ rưỡi hai tối ấy. Một nhân viên giám sát thêm chín mươi phút mỗi lần, tức ba giờ nhân viên thêm mỗi tuần. Xin phép xếp người, dùng bàn ghế sẵn và niêm yết thông tin rõ. Sinh viên ký tên tại quầy, không cần tài khoản đặt mạng riêng. Rủi ro và trách nhiệm: quản lý cơ sở xác nhận số người an toàn và đổi giờ dọn nếu cần trước khi bắt đầu. Đề nghị phụ thuộc đồng ý bố trí nhân viên, không thành kéo dài ngày làm không lương. Ghi ngắn vấn đề tiếng ồn và tiếp cận tại quầy. Nếu phòng cần dạy, báo trước thay vì để sinh viên đến mới thấy đóng. Đánh giá: dịch vụ sinh viên xét người đến, khó tiếp cận lặp lại và tải nhân viên sau ba tuần và cuối kỳ. Lấy ý kiến cả người thử đến mà không được. Thành công là tiếp cận hữu ích với tải chịu được, không chỉ đếm đông. Xin hội đồng duyệt thử có giới hạn tùy các kiểm tra này, không bảo đảm dịch vụ tối vĩnh viễn.",
      "致学生服务委员会的提案：有限晚间学习试点。目的与证据：请求批准在主图书馆六点关闭后试设安静学习空间。一些学生因合住、照护责任或网络不可靠而难以在家学习。自愿调查中，210名回答者有58人希望延长开放；这表明回答者中的兴趣，却不确定全校需求。试点能在长期承诺前提供更有用证据。考虑的方案：延长整个图书馆开放可提供熟悉设施，但大楼需要额外服务台和安保人员。改造空储藏室可建专用空间，但通风与电力需求尚未评估。第三方案是使用已有二十个座位和网络的第四研讨室。它周二、周四晚可用，是最实用的起点，仍须课表团队确认。建议安排：六周试点在这两晚开放到七点半，每次一名员工额外监督九十分钟，即每周增加三个人员小时。请求批准安排人员、使用现有家具及张贴清楚信息。学生可在服务台签到，不必另建网上预约账户。风险与责任：设施主管须在开始前确认安全容纳人数和清洁时间调整。建议以同意安排员工为条件，不应成为无薪延长工作日。噪声和使用困难记入简短日志；若教学需要房间，应提前通知学生，而不让人到了才发现关闭。评估与决定：学生服务部门在三周及结束时检查到访、反复使用困难与员工工作量。简短反馈也包括想来却未能来的人。成功试点应以可承担工作量提供有用机会，而非只有高人数。请求委员会在这些检查条件下批准有限试点，不保证永久晚间服务。",
    ],
    explanation: l(
      "Một đề xuất chính thức giúp người quyết định đánh giá và chấp thuận hành động cụ thể. Tách nhu cầu, chứng cứ, phương án, nguồn lực, điều kiện và tiêu chí đánh giá. Văn phong lịch sự không thay cho chi tiết hoặc giải thích vì sao chọn phương án.",
      "A formal proposal enables a decision-maker to assess and authorize a specific action. Separate need, evidence, options, resources, conditions and evaluation criteria. Polite register does not replace concrete detail or reasons for the recommendation.",
      "正式提案帮助决策者评估并批准具体行动。区分需求、证据、方案、资源、条件与评估标准。礼貌语域不能代替细节或推荐理由。",
    ),
    vocabulary: [
      v(
        "seek permission",
        "xin phép",
        "request authorization to act",
        "请求许可",
      ),
      v(
        "caring responsibilities",
        "trách nhiệm chăm sóc",
        "duties supporting someone who needs care",
        "照护责任",
      ),
      v(
        "voluntary survey",
        "khảo sát tự nguyện",
        "a survey people choose to answer",
        "自愿调查",
      ),
      v(
        "permanent commitment",
        "cam kết lâu dài",
        "an ongoing obligation rather than a trial",
        "长期承诺",
      ),
      v(
        "staff cover",
        "bố trí người trực",
        "staff availability for required duties",
        "人员值守安排",
      ),
      v(
        "dedicated space",
        "không gian riêng cho mục đích",
        "a place assigned to a particular use",
        "专用空间",
      ),
      v(
        "ventilation",
        "thông gió",
        "the supply and movement of fresh air",
        "通风",
      ),
      v(
        "subject to",
        "tùy thuộc điều kiện",
        "dependent on a stated condition",
        "以某条件为前提",
      ),
      v("authorize", "cho phép thực hiện", "give formal permission", "授权"),
      v(
        "occupancy",
        "số người sử dụng cùng lúc",
        "the number of people using a space",
        "使用人数",
      ),
      v("recurring", "lặp lại", "happening repeatedly", "反复的"),
      v(
        "headcount",
        "số người đếm được",
        "the number of people present",
        "人数",
      ),
    ],
    questions: [
      c(
        "What does the survey justify most directly?",
        [
          "Investigating demand through a limited trial",
          "Assuming that most students need evening access",
          "Committing immediately to a permanent service",
        ],
        "Investigating demand through a limited trial",
        "The voluntary respondent group shows interest but cannot establish college-wide demand.",
      ),
      c(
        "Why is Seminar Room Four recommended over the other options?",
        [
          "It has existing facilities and suitable provisional availability.",
          "Its long-term staffing has already been guaranteed.",
          "It would provide every facility offered by the full library.",
        ],
        "It has existing facilities and suitable provisional availability.",
        "Existing seats and internet make it a practical trial; timetable and staffing checks remain.",
      ),
      c(
        "How much extra supervision does the proposal require each week?",
        ["Three staff-hours", "Ninety staff-minutes", "Six staff-hours"],
        "Three staff-hours",
        "Two evenings at ninety minutes each total 180 minutes, or three hours.",
      ),
      c(
        "Which condition is essential before the pilot begins?",
        [
          "Staff cover must be agreed and facilities checks completed.",
          "Every surveyed student must promise to attend.",
          "The committee must guarantee permanent opening.",
        ],
        "Staff cover must be agreed and facilities checks completed.",
        "The trial is conditional on practical responsibilities being resolved.",
      ),
      c(
        "Why include feedback from people who could not attend?",
        [
          "Attendance counts alone may hide barriers to access.",
          "Their views can replace all records of actual room use.",
          "They must be included in the number of people present.",
        ],
        "Attendance counts alone may hide barriers to access.",
        "Non-attendance may reflect access difficulties rather than lack of interest.",
      ),
      c(
        "Which closing request matches the proposal's scope?",
        [
          "Approve a six-week trial subject to the stated checks.",
          "Guarantee an evening study service throughout the year.",
          "Authorize renovation before the room options are assessed.",
        ],
        "Approve a six-week trial subject to the stated checks.",
        "A precise request preserves the limited commitment and conditions.",
      ),
      t(
        "Complete the formal condition: The pilot will proceed ___ confirmation of staff cover. (two-word phrase)",
        "subject to",
        "Subject to makes authorization dependent on the named condition.",
      ),
    ],
    unit: {
      objectives: [
        l(
          "Tổ chức đề xuất chính thức có phương án và yêu cầu quyết định rõ.",
          "Organise a formal proposal with options and a clear decision request.",
          "组织有方案比较和明确决定请求的正式提案。",
        ),
        l(
          "Biện minh khuyến nghị bằng nguồn lực, điều kiện và đánh giá.",
          "Justify a recommendation through resources, conditions and evaluation.",
          "用资源、条件与评估说明推荐理由。",
        ),
      ],
      teachingPoints: [
        {
          title: l(
            "Cấu trúc giúp ra quyết định",
            "Structure for a decision",
            "便于决定的结构",
          ),
          explanation: l(
            "Đề xuất nêu nhu cầu rồi so phương án trước khuyến nghị. Tiêu đề và liên kết làm rõ người phải làm gì, bao giờ và theo tiêu chí nào.",
            "A proposal states the need, compares options and then recommends. Headings and connections show who must do what, when and against which criteria.",
            "提案先说明需求、比较方案再推荐。标题和连接明确谁何时做什么，并按哪些标准评估。",
          ),
          examples: [
            ex(
              "Of the three options, the existing seminar room is the most practical for a limited trial.",
              "Trong ba phương án, phòng seminar sẵn là thực tế nhất cho thử có giới hạn.",
              "三个方案中，现有研讨室最适合有限试点。",
            ),
            ex(
              "Student services would review access difficulties after three weeks.",
              "Dịch vụ sinh viên sẽ xét khó tiếp cận sau ba tuần.",
              "学生服务部门将在三周后检查使用困难。",
            ),
          ],
        },
        {
          title: l(
            "Yêu cầu chính thức có điều kiện",
            "Formal conditional requests",
            "有条件的正式请求",
          ),
          explanation: l(
            "We request authorization to và is asked to approve rõ quyết định. Subject to và depends on giữ điều kiện; would nêu sắp xếp đề xuất chưa được duyệt.",
            "We request authorization to and is asked to approve make the decision explicit. Subject to and depends on preserve conditions; would presents an arrangement that has not yet been approved.",
            "we request authorization to和is asked to approve明确决定。subject to和depends on保留条件；would表示尚未批准的安排。",
          ),
          examples: [
            ex(
              "We request authorization to schedule three additional staff-hours per week.",
              "Chúng tôi xin phép xếp thêm ba giờ nhân viên mỗi tuần.",
              "我们请求批准每周安排额外三个人员小时。",
            ),
            ex(
              "The trial would proceed subject to confirmation of room availability.",
              "Thử nghiệm sẽ tiến hành tùy xác nhận phòng có thể dùng.",
              "试点将在确认房间可用的条件下开展。",
            ),
          ],
        },
      ],
      pronunciation: [
        {
          text: "We request approval for a limited trial, subject to staff cover being agreed.",
          guide: l(
            "Nhấn APPROVAL và LIMITED TRIAL; ngắt trước subject to rồi đọc điều kiện rõ, không để nhỏ giọng như ghi chú phụ.",
            "Stress APPROVAL and LIMITED TRIAL; pause before subject to and make the condition fully audible rather than an aside.",
            "重读APPROVAL和LIMITED TRIAL，在subject to前停顿，清楚读出条件，不把它当低声附注。",
          ),
        },
      ],
      tasks: [
        task(
          "writing",
          l(
            "Viết đề xuất 140–220 từ cho hội đồng về một thử nghiệm học tối thay thế: so hai phương án, chọn một, nêu người phụ trách, thời hạn, nguồn lực, rủi ro và đánh giá. Số liệu mới phải được gọi rõ là giả định, không là kết quả khảo sát.",
            "Write a 140–220-word proposal to the committee for an alternative evening study trial. Compare two options, recommend one, and specify ownership, timing, resources, a risk and evaluation. Label any new figures as assumptions, not survey findings.",
            "为委员会写140–220词替代晚间学习试点提案，比较两个方案、推荐一个，并说明负责人、时间、资源、风险与评估。新增数字须明确是假设而非调查结果。",
          ),
          "I propose a four-week Wednesday study pilot in Seminar Room Four, subject to timetable and staffing confirmation. Extending the full library would provide more facilities, but would require cover across a larger building. Using an existing seminar room offers a smaller commitment while we investigate demand. The proposed arrangement assumes one supervisor for ninety extra minutes each week; this is a planning assumption, not an approved staffing allocation. Student services would manage sign-in and publish access information before the trial. The facilities manager would confirm safe occupancy and agree cleaning times. A possible risk is that students expect printing or borrowing services that the room cannot provide. The notice should therefore explain the facilities and limits clearly. Attendance, access difficulties and staff workload would be reviewed after two weeks and at the end, with feedback also invited from unsuccessful visitors. I request approval for this limited pilot once the practical checks are complete, rather than authorization for a permanent service.",
          [
            l(
              "So phương án và đưa yêu cầu duyệt cụ thể.",
              "Options are compared and a specific approval is requested.",
              "比较方案并提出具体批准请求。",
            ),
            l(
              "Người, thời gian, nguồn lực và điều kiện nhất quán.",
              "Ownership, timing, resources and conditions are consistent.",
              "负责人、时间、资源与条件一致。",
            ),
            l(
              "Rủi ro, đánh giá và giả định được nêu rõ.",
              "Risks, evaluation and assumptions are explicit.",
              "明确风险、评估与假设。",
            ),
          ],
        ),
        task(
          "speaking",
          l(
            "Nói 100–170 từ bảo vệ thử nghiệm trước hội đồng lo nhân sự: thừa nhận lo ngại, giải thích lựa chọn nhỏ, điều kiện phải có và cách quyết định tiếp.",
            "In 100–170 words, defend the trial to a committee concerned about staffing: acknowledge the concern, explain the limited choice, state essential conditions and describe the later decision.",
            "用100–170词向担心人员安排的委员会说明试点，承认顾虑、解释有限选择、必要条件及后续决定方式。",
          ),
          "I understand the concern about extra staff time. That is why I recommend a limited room trial rather than opening the whole library. The original arrangement would need three additional staff-hours each week, and it should proceed only if that cover is agreed. We should not assume that an existing employee can stay without a change to their schedule. The room already has seats and internet, but availability and occupancy still need confirmation. At the midpoint, we would compare attendance, access problems and workload. High attendance alone would not justify continuation if the arrangement was unmanageable. I am asking for a conditional trial, followed by an evidence-based decision about whether to continue or revise it.",
          [
            l(
              "Đáp trực tiếp lo ngại nhân sự thay vì bỏ qua.",
              "The staffing concern is addressed directly.",
              "直接回应人员顾虑。",
            ),
            l(
              "Lý do chọn thử nhỏ và điều kiện được giải thích.",
              "The limited choice and its conditions are explained.",
              "解释有限选择及其条件。",
            ),
            l(
              "Tiêu chí đánh giá vượt số người tham dự.",
              "Evaluation goes beyond attendance alone.",
              "评估超越单纯人数。",
            ),
          ],
        ),
      ],
      review: [
        l(
          "Người duyệt có biết chính xác tôi đang xin điều gì?",
          "Does the reviewer know exactly what I am requesting?",
          "审阅者是否知道我具体请求什么？",
        ),
        l(
          "Điều kiện, người phụ trách và cách đánh giá có rõ?",
          "Are conditions, responsibilities and evaluation clear?",
          "条件、责任与评估是否明确？",
        ),
      ],
    },
  }),
  lesson(12, {
    title: l(
      "Từ bằng chứng đến quyết định chung",
      "From evidence to a shared decision",
      "从证据到共同决定",
    ),
    skill: "reading",
    minutes: 40,
    text: `Eastfield Skills Centre is deciding how to run its next digital skills course. The first four-session course attracted thirty registrations. Twenty-two people attended at least once, and twelve attended every session. The coordinator's report called the course popular but noted that completion was limited. Eighteen people answered a feedback form, most of them previous attendees. Several valued patient explanations; others asked for more flexible times. The reasons for the eight complete non-attenders were not known.

A volunteer team could provide six hours a week for the next course, including preparation. One proposal was to move everything online, avoiding room arrangements and travel. A second was to offer one evening group and one Saturday group, each lasting ninety minutes, with three further hours reserved for shared preparation. Participants could choose either group. This would fit the stated volunteer limit, but would still require room confirmation and might not suit every shift pattern.

At the planning meeting, an employer representative favoured online sessions because workers could join from home. A learner replied that access to a phone did not necessarily mean reliable internet or a quiet place to practise. Another warned against treating twelve full attenders as proof that everyone else lacked motivation. The coordinator accepted both points and asked the team to distinguish registration, attendance, completion and learning, rather than using one as a substitute for another.

The group developed a conditional recommendation for a small mixed-time pilot. Sign-up would be available by phone as well as online. Before invitations were sent, volunteers would agree responsibilities and ask prospective learners about access and timing. The review would examine participation patterns, remaining barriers and preparation workload. Learners would also demonstrate a practical task, such as creating and finding a folder, because attendance alone did not show what they could do.

The final committee note explained the evidence, considered the online alternative and stated conditions for the pilot. The public invitation used shorter sentences and clear booking instructions. Neither promised guaranteed improvement. By adapting register while preserving the limits, the team could seek approval and invite participation honestly. Their aim was a workable decision that could be revised, not a confident story built from incomplete figures.`,
    translation: [
      "Trung tâm kỹ năng Eastfield quyết định cách mở khóa kỹ năng số tiếp theo. Khóa đầu bốn buổi có ba mươi đăng ký; hai mươi hai người đến ít nhất một lần, mười hai đến đủ. Báo cáo điều phối gọi khóa được quan tâm nhưng ghi hoàn thành còn hạn chế. Mười tám người trả lời phiếu, đa số từng tham dự; vài người đánh giá cao giải thích kiên nhẫn, người khác muốn giờ linh hoạt. Chưa biết lý do tám người không đến lần nào. Nhóm tình nguyện có sáu giờ mỗi tuần gồm chuẩn bị. Một đề nghị chuyển hết lên mạng để tránh xếp phòng và đi lại. Đề nghị hai mở một nhóm buổi tối và một nhóm thứ Bảy, mỗi nhóm chín mươi phút, thêm ba giờ chuẩn bị chung; người học chọn nhóm. Cách này trong giới hạn giờ nhưng vẫn cần xác nhận phòng và có thể không hợp mọi lịch ca. Ở họp, đại diện nhà tuyển dụng ủng hộ mạng vì người lao động học từ nhà. Người học đáp có điện thoại chưa chắc có mạng ổn hoặc chỗ yên tĩnh. Người khác nhắc không xem mười hai người đến đủ là chứng minh số còn lại thiếu động lực. Điều phối chấp nhận và yêu cầu phân biệt đăng ký, tham dự, hoàn thành, học được, không dùng một thay cho khác. Nhóm xây khuyến nghị có điều kiện thử nhỏ nhiều khung giờ. Đăng ký bằng điện thoại cũng như trực tuyến. Trước gửi lời mời, tình nguyện viên thống nhất trách nhiệm và hỏi người học tiềm năng về tiếp cận, giờ. Đánh giá xem mẫu tham gia, rào cản còn và tải chuẩn bị. Người học còn làm thao tác như tạo và tìm thư mục vì có mặt chưa chứng minh làm được gì. Bản trình hội đồng giải thích chứng cứ, xem phương án mạng và nêu điều kiện. Lời mời công chúng dùng câu ngắn, chỉ dẫn đặt rõ. Không bản nào hứa chắc cải thiện. Đổi văn phong mà giữ giới hạn giúp xin duyệt và mời tham gia trung thực. Mục tiêu là quyết định làm được, có thể sửa, không phải chuyện tự tin từ số liệu chưa đủ.",
      "伊斯特菲尔德技能中心正在决定下一期数字技能课程的形式。首次四节课有三十人报名，二十二人至少来过一次，十二人全程参加。协调员报告称课程受关注，但完成有限。十八人回答反馈表，多数曾来上课。几人赞扬耐心解释，另一些希望时间更灵活。八名完全未到者的原因不明。志愿团队下期每周可投入六小时，包括备课。方案一全部在线，免去安排教室和出行。方案二开一个晚间组与一个周六组，各九十分钟，另留三小时共同备课，学员可选一组。这符合所述时间上限，但仍须确认教室，也可能不适合每一种轮班。会上雇主代表赞成线上，因为员工可在家加入；学员回应，有手机不一定有可靠网络或安静练习空间。另一人提醒，不能把十二人全勤视为其余人缺乏动力的证明。协调员接受两点，要求区分报名、出席、完成与学习，而不用一个代替另一个。团队形成小规模多时段试点的有条件建议，可电话或网上报名。发邀请前，志愿者须商定责任并向潜在学员询问使用条件和时间。评估将检查参与模式、剩余障碍及备课工作量。学员还要展示创建并找到文件夹等实际任务，因为出席不能单独说明能力。最终委员会说明解释证据、考虑全在线替代方案并列试点条件。公众邀请用较短句和清楚报名步骤，两者都不保证提高。调整语域却保留局限，团队能诚实地申请批准和邀请参与。目标是可修订的可行决定，而非用不完整数字讲一个自信故事。",
    ],
    explanation: l(
      "Bài tổng hợp yêu cầu chọn và tổ chức chứng cứ, xử lý phản biện, thương lượng giới hạn rồi đổi văn phong theo người nghe. Giữ khác biệt giữa tham dự và năng lực; một quyết định có điều kiện vẫn có thể rõ ràng và thuyết phục.",
      "This capstone requires selecting and organising evidence, addressing a counterargument, negotiating limits and adapting register to the audience. Preserve the distinction between attendance and ability; a conditional decision can still be clear and persuasive.",
      "综合任务要求选择并组织证据、回应反对意见、协商限制及按受众调整语域。保留出席与能力的区别；有条件决定仍可清晰、有说服力。",
    ),
    vocabulary: [
      v("registration", "đăng ký", "a recorded request to join", "报名"),
      v("completion", "hoàn thành", "finishing all required parts", "完成"),
      v(
        "attendee",
        "người tham dự",
        "someone who takes part in a session",
        "参与者",
      ),
      v(
        "prospective learner",
        "người học tiềm năng",
        "a person considering joining",
        "潜在学员",
      ),
      v(
        "shift pattern",
        "lịch ca",
        "the arrangement of work shifts",
        "轮班安排",
      ),
      v("motivation", "động lực", "reasons or willingness to act", "动力"),
      v(
        "substitute",
        "thứ thay thế",
        "something used in place of another",
        "替代物",
      ),
      v(
        "conditional recommendation",
        "khuyến nghị có điều kiện",
        "a recommendation depending on named requirements",
        "有条件建议",
      ),
      v(
        "participation pattern",
        "mẫu hình tham gia",
        "how participation varies across people or times",
        "参与模式",
      ),
      v("barrier", "rào cản", "a factor making access difficult", "障碍"),
      v(
        "register",
        "văn phong theo bối cảnh",
        "language choices suited to audience and purpose",
        "语域",
      ),
      v(
        "revise",
        "sửa theo đánh giá",
        "change after reviewing information",
        "修订",
      ),
    ],
    questions: [
      c(
        "Which claim is supported by the first course's records?",
        [
          "Twelve of the thirty registered people attended every session.",
          "Twelve people demonstrated all the digital skills taught.",
          "The eighteen respondents represented all thirty registrants equally.",
        ],
        "Twelve of the thirty registered people attended every session.",
        "The records show attendance, not demonstrated learning or a representative feedback sample.",
      ),
      c(
        "What remains unknown about the eight complete non-attenders?",
        [
          "Their reasons for not attending",
          "Whether they had registered",
          "Whether they attended every session",
        ],
        "Their reasons for not attending",
        "Thirty registered and twenty-two attended at least once; the absence reasons were not recorded.",
      ),
      c(
        "Why does phone ownership not settle the online-access question?",
        [
          "Reliable internet and a suitable practice space are separate needs.",
          "Owning a phone means a learner prefers Saturday classes.",
          "Online sessions always require a desktop computer.",
        ],
        "Reliable internet and a suitable practice space are separate needs.",
        "The learner identifies conditions that are not guaranteed by owning a device.",
      ),
      c(
        "How does the mixed-time proposal fit the six-hour limit?",
        [
          "Three hours of sessions plus three hours of shared preparation",
          "Six hours of sessions with preparation counted separately",
          "Ninety minutes of sessions plus six hours of preparation",
        ],
        "Three hours of sessions plus three hours of shared preparation",
        "Two ninety-minute groups total three hours; preparation uses the remaining three.",
      ),
      c(
        "Why include a practical demonstration in the review?",
        [
          "Attendance alone does not establish what learners can do.",
          "A completed demonstration proves that every absent learner would succeed.",
          "Demonstrations remove the need to examine participation barriers.",
        ],
        "Attendance alone does not establish what learners can do.",
        "The review needs evidence of practical learning alongside access and workload.",
      ),
      c(
        "What should change between the committee note and public invitation?",
        [
          "Sentence style and level of detail, while evidence limits remain",
          "The certainty of the promised outcome, to attract more learners",
          "The stated staffing limit, to make the plan seem more generous",
        ],
        "Sentence style and level of detail, while evidence limits remain",
        "Register changes with audience; factual constraints and uncertainty must remain consistent.",
      ),
      t(
        "Complete the capstone principle: Attendance should not be used ___ demonstrated learning. (four-word phrase)",
        "as a substitute for",
        "As a substitute for explains why one measure cannot stand in for a different outcome.",
      ),
    ],
    unit: {
      objectives: [
        l(
          "Tổng hợp chứng cứ và phản biện thành quyết định khả thi.",
          "Synthesise evidence and counterarguments into a workable decision.",
          "综合证据和反对意见，形成可行决定。",
        ),
        l(
          "Đổi văn phong theo người nhận mà giữ sự chính xác.",
          "Adapt register to the recipient while preserving accuracy.",
          "按接收者调整语域，同时保持准确。",
        ),
      ],
      teachingPoints: [
        {
          title: l(
            "Lập luận tích hợp theo tiêu chí",
            "Integrated reasoning through criteria",
            "按标准综合论证",
          ),
          explanation: l(
            "Khuyến nghị nối nhu cầu, chứng cứ, phản biện, nguồn lực và kiểm tra. Đừng để lập luận chỉ cộng nhiều liên từ: mỗi đoạn phải tiến gần quyết định và làm rõ điểm chưa biết.",
            "A recommendation connects need, evidence, objection, resources and review. More linking words alone do not create an argument: each paragraph should advance the decision and identify what remains unknown.",
            "推荐联系需求、证据、异议、资源与评估。连接词多不等于有论证；每段应推进决定并指出未知之处。",
          ),
          examples: [
            ex(
              "Although online sessions reduce travel, they may leave internet barriers unresolved.",
              "Mặc dù học mạng giảm đi lại, nó có thể chưa giải quyết rào cản mạng.",
              "虽然线上课减少出行，却可能没有解决网络障碍。",
            ),
            ex(
              "I recommend the pilot provided that rooms and volunteer responsibilities are confirmed.",
              "Tôi đề nghị thử với điều kiện xác nhận phòng và trách nhiệm tình nguyện viên.",
              "我建议试点，条件是确认教室及志愿者责任。",
            ),
          ],
        },
        {
          title: l(
            "Hai người nhận, cùng giới hạn",
            "Two audiences, consistent limits",
            "两类受众，一致限制",
          ),
          explanation: l(
            "Bản hội đồng dùng lý do, phương án và điều kiện; lời mời dùng chỉ dẫn trực tiếp dễ hiểu. Không đổi may thành will chỉ để thuyết phục; cách diễn đạt đơn giản vẫn giữ phạm vi thử.",
            "A committee note foregrounds reasons, options and conditions; an invitation uses direct, clear instructions. Do not turn may into will merely to persuade; simple wording can preserve the trial's scope.",
            "委员会说明突出理由、选项与条件；邀请使用直接清楚的指引。不能为说服而把may改为will，简单表达仍须保留试点范围。",
          ),
          examples: [
            ex(
              "The committee is asked to approve a limited pilot subject to room confirmation.",
              "Xin hội đồng duyệt thử có giới hạn tùy xác nhận phòng.",
              "请委员会在确认教室的条件下批准有限试点。",
            ),
            ex(
              "Choose the evening or Saturday group; please phone us if online sign-up is difficult.",
              "Chọn nhóm tối hoặc thứ Bảy; hãy gọi nếu đăng ký mạng khó.",
              "选择晚间组或周六组；如网上报名困难，请致电。",
            ),
          ],
        },
      ],
      pronunciation: [
        {
          text: "Attendance tells us who came; it does not tell us what they learned.",
          guide: l(
            "Chia hai nhóm ý, nhấn WHO CAME và WHAT THEY LEARNED; giữ does not rõ để không đánh đồng hai tiêu chí.",
            "Use two thought groups and stress WHO CAME and WHAT THEY LEARNED; keep does not clear to distinguish the criteria.",
            "分两个意群，重读WHO CAME与WHAT THEY LEARNED，清楚说出does not以区分标准。",
          ),
        },
      ],
      tasks: [
        task(
          "writing",
          l(
            "Viết 140–220 từ gồm bản khuyến nghị ngắn cho hội đồng rồi lời mời 2–3 câu cho người học. Dùng ít nhất hai số liệu, đáp phản biện mạng, giữ giới hạn sáu giờ, điều kiện và tiêu chí đánh giá. Hai phần phải nhất quán nhưng khác văn phong.",
            "Write 140–220 words comprising a short committee recommendation followed by a two- or three-sentence learner invitation. Use at least two figures, address the online argument, retain the six-hour limit, conditions and review criteria. Keep both parts consistent while adapting register.",
            "用140–220词先写委员会简短建议，再写两三句学员邀请。用至少两个数据，回应线上方案，保留六小时上限、条件及评估标准。两部分内容一致而语域不同。",
          ),
          "Committee recommendation: I recommend a limited mixed-time pilot, subject to room and volunteer confirmation. Thirty people registered for the previous course, but only twelve attended every session. The eighteen feedback responses suggest interest in flexible times without explaining every absence. Moving online would reduce travel, yet phone ownership does not guarantee reliable internet or a quiet workspace. Two ninety-minute groups would use three volunteer hours, leaving three for shared preparation within the weekly limit. Before launching, we should ask prospective learners about timing and access, confirm responsibilities, and provide telephone sign-up. The review should consider participation barriers, preparation workload and a practical demonstration, rather than treating attendance as proof of learning. The arrangement can be revised if those checks reveal unmet needs. Learner invitation: We are planning an evening group and a Saturday group for a short digital skills pilot. Choose the time that suits you, and please phone the centre if online sign-up is difficult. We will confirm room details before the course begins.",
          [
            l(
              "Số liệu, phản biện, giới hạn và quyết định nối thành lập luận.",
              "Figures, objection, limits and decision form a connected argument.",
              "数据、异议、限制与决定形成连贯论证。",
            ),
            l(
              "Hai phần khác văn phong nhưng cùng thông tin và điều kiện.",
              "The parts adapt register while retaining consistent facts and conditions.",
              "两部分调整语域但事实和条件一致。",
            ),
            l(
              "Đánh giá phân biệt tham gia với học được.",
              "Evaluation distinguishes participation from demonstrated learning.",
              "评估区分参与与实际学习。",
            ),
          ],
        ),
        task(
          "speaking",
          l(
            "Nói 100–170 từ tại họp: bảo vệ lựa chọn trước ý kiến nên chỉ học mạng, dùng chứng cứ có giới hạn, thừa nhận đánh đổi và mời câu hỏi phản biện về tiêu chí.",
            "In 100–170 words at the meeting, defend your choice against the online-only option. Use qualified evidence, acknowledge a trade-off and invite a critical question about evaluation criteria.",
            "在会议上用100–170词回应全线上选项并说明选择，使用有局限的证据、承认取舍，并邀请针对评估标准的质疑。",
          ),
          "I agree that online sessions would reduce travel and room arrangements. However, having a phone does not guarantee reliable internet or somewhere quiet to practise. The previous course had thirty registrations and twelve full attenders, but we do not know every reason for absence. I favour a small evening-and-Saturday pilot with telephone sign-up, provided that rooms and volunteer roles are confirmed. Two groups would leave three of the six weekly hours for preparation. The trade-off is that fixed times may still exclude some shift workers. We should review access barriers and workload, and ask learners to demonstrate a practical task. What evidence would persuade you that this arrangement should be continued, revised or replaced?",
          [
            l(
              "Phản biện được công nhận rồi đáp bằng lý do và chứng cứ.",
              "The counterargument is acknowledged and answered with reasons and evidence.",
              "承认并以理由和证据回应反对意见。",
            ),
            l(
              "Nêu đánh đổi thật và giữ điều kiện khả thi.",
              "A real trade-off and practical conditions are retained.",
              "保留真实取舍与可行条件。",
            ),
            l(
              "Câu hỏi cuối giúp nhóm đánh giá quyết định.",
              "The closing question helps the group evaluate the decision.",
              "结尾问题帮助小组评估决定。",
            ),
          ],
        ),
      ],
      review: [
        l(
          "Mỗi con số đang đo đăng ký, có mặt hay năng lực?",
          "Does each figure measure registration, attendance or ability?",
          "每个数字测量的是报名、出席还是能力？",
        ),
        l(
          "Khi đổi người nghe, tôi có giữ giới hạn và điều kiện?",
          "When changing audience, have I preserved limits and conditions?",
          "改变受众时，我是否保留局限与条件？",
        ),
      ],
    },
  }),
];
