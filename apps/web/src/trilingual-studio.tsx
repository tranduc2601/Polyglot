import React, { useId, useState } from "react";

type Language = "en" | "zh" | "vi";
type Locale = Language;

interface ContrastiveCard {
  provenance: string;
  topic: string;
  sentences: {
    en: string;
    zh: string;
    vi: string;
  };
  note: {
    en: string;
    zh: string;
    vi: string;
  };
}

const languages: Language[] = ["en", "zh", "vi"];
const names = { en: "English", zh: "中文", vi: "Tiếng Việt" };

const cards: ContrastiveCard[] = [
  {
    provenance: "[PROVENANCE: AI-SYNTHESIZED]",
    topic: "Airport & Customs",
    sentences: {
      en: "Good morning! May I see your passport and booking reference, please?",
      zh: "早上好！请出示您的护照和电子客票预订码。",
      vi: "Chào buổi sáng! Xin vui lòng cho tôi xem hộ chiếu và mã đặt chỗ của bạn.",
    },
    note: {
      en: "The English request is a question; the Chinese example uses 请 to make a polite request.",
      zh: "英语例句用疑问句提出请求；中文例句用“请”表示礼貌。",
      vi: "Câu tiếng Anh dùng câu hỏi để đề nghị; câu tiếng Trung dùng ‘请’ để thể hiện sự lịch sự.",
    },
  },
  {
    provenance: "[PROVENANCE: AI-SYNTHESIZED]",
    topic: "Airport & Customs",
    sentences: {
      en: "Here you go. Could I please have a window seat near the front of the aircraft?",
      zh: "给您。请问可以帮我安排一个靠前排的靠窗座位吗？",
      vi: "Của bạn đây. Bạn có thể xếp cho tôi một ghế cạnh cửa sổ ở phía trước được không?",
    },
    note: {
      en: "Compare ‘a window seat near the front’ with ‘一个靠前排的靠窗座位’ and the modifiers around 座位.",
      zh: "对比 ‘a window seat near the front’ 与“一个靠前排的靠窗座位”，观察“座位”的修饰语。",
      vi: "So sánh ‘a window seat near the front’ với ‘一个靠前排的靠窗座位’ và vị trí từ bổ nghĩa cho ‘座位’.",
    },
  },
  {
    provenance: "[PROVENANCE: AI-SYNTHESIZED]",
    topic: "Airport & Customs",
    sentences: {
      en: "Do you have any liquids exceeding one hundred milliliters or any undeclared goods in your carry-on baggage?",
      zh: "您的随身行李中是否有超过一百毫升的液体或任何未申报的物品？",
      vi: "Trong hành lý xách tay của bạn có chất lỏng nào vượt quá một trăm mililít hoặc hàng hóa chưa khai báo không?",
    },
    note: {
      en: "Notice locative topicalization: Chinese places '您的随身行李中' at the head as a locative topic; English places 'in your carry-on baggage' at the end. Vietnamese flexibly places the prepositional phrase upfront.",
      zh: "对比方位状语前置：中文将‘您的随身行李中’作为方位话题置于句首；英语将‘in your carry-on baggage’置于句尾；越南语采用前置介词短语‘Trong hành lý xách tay của bạn’。",
      vi: "So sánh vị trí định vị nơi chốn: tiếng Trung đưa '您的随身行李中' lên đầu câu làm khởi ngữ chỉ nơi chốn; tiếng Anh đặt 'in your carry-on baggage' ở cuối câu; tiếng Việt linh hoạt đưa trạng ngữ 'Trong hành lý xách tay của bạn' lên trước.",
    },
  },
  {
    provenance: "[PROVENANCE: AI-SYNTHESIZED]",
    topic: "Airport & Customs",
    sentences: {
      en: "Excuse me, I would like to book a one-way ticket on the express train to Shanghai for tomorrow morning.",
      zh: "劳驾，我想预订一张明天上午前往上海的高铁单程车票。",
      vi: "Xin lỗi, tôi muốn đặt một vé một chiều đi tàu cao tốc đến Thượng Hải vào sáng mai.",
    },
    note: {
      en: "Head-noun modification order: Chinese places time and directional modifiers ('明天上午前往上海的') before the head noun '车票'; English and Vietnamese place modifiers after the head noun ('a one-way ticket ... to Shanghai', 'vé một chiều ... đến Thượng Hải').",
      zh: "定语修饰语顺序：中文将时间与目的地修饰语‘明天上午前往上海的’置于中心词‘车票’之前；英语与越南语则将其置于中心词之后。",
      vi: "Trật tự định ngữ: tiếng Trung đặt các thành phần chỉ thời gian và điểm đến '明天上午前往上海的' trước danh từ trung tâm '车票'; tiếng Anh và tiếng Việt đặt các thành phần bổ nghĩa này sau danh từ trung tâm.",
    },
  },
  {
    provenance: "[PROVENANCE: AI-SYNTHESIZED]",
    topic: "Airport & Customs",
    sentences: {
      en: "Is there a first-class seat available with an electrical power outlet and extra legroom?",
      zh: "请问还有配备电源插座和额外腿部空间的一等座车票吗？",
      vi: "Xin hỏi còn ghế hạng nhất có trang bị ổ cắm điện và chỗ để chân rộng rãi không?",
    },
    note: {
      en: "Relative attribution: Chinese uses the attributive marker '配备...的' preceding '一等座'; English uses a prepositional post-modifier ('with ...'); Vietnamese uses a verbal clause ('có trang bị ...') following the head noun.",
      zh: "修饰结构对比：中文使用‘配备...的’前置修饰‘一等座’；英语使用介词短语‘with...’后置修饰；越南语使用动词短语‘có trang bị...’紧随中心词。",
      vi: "Cấu trúc bổ nghĩa: tiếng Trung dùng kết cấu '配备...的' đứng trước '一等座'; tiếng Anh dùng cụm giới từ 'with...' đứng sau; tiếng Việt dùng cụm vị ngữ 'có trang bị...' đứng sau danh từ.",
    },
  },
  {
    provenance: "[PROVENANCE: AI-SYNTHESIZED]",
    topic: "B2B Trade & Negotiation",
    sentences: {
      en: "Having reviewed your product catalog, we are particularly interested in your Model X-200 optical sensors.",
      zh: "在仔细查阅贵司的产品目录后，我们对贵司生产的X-200型光学传感器产生浓厚兴趣。",
      vi: "Sau khi xem kỹ danh mục sản phẩm của quý công ty, chúng tôi đặc biệt quan tâm đến cảm biến quang học mẫu X-200.",
    },
    note: {
      en: "Participial clause vs prepositional framework: English uses a perfect participial clause ('Having reviewed...'); Chinese employs the circumposition '在...后'; Vietnamese uses 'Sau khi...' with a finite clause.",
      zh: "分词短语与框式介词：英语使用完成分词短语‘Having reviewed...’；中文使用‘在...后’框式介词表示动作完成；越南语使用‘Sau khi...’引出时间从句。",
      vi: "Mệnh đề phân từ và cụm liên từ: tiếng Anh dùng phân từ hoàn thành 'Having reviewed...'; tiếng Trung dùng cấu trúc khung '在...后'; tiếng Việt dùng liên từ thời gian 'Sau khi...' kết hợp cụm vị ngữ.",
    },
  },
  {
    provenance: "[PROVENANCE: AI-SYNTHESIZED]",
    topic: "B2B Trade & Negotiation",
    sentences: {
      en: "Could you kindly provide us with the comprehensive technical datasheet and the minimum order quantity for this quarter?",
      zh: "恳请贵司提供完整的技术参数表以及本季度的最低起订量。",
      vi: "Kính đề nghị quý công ty cung cấp bảng thông số kỹ thuật đầy đủ và số lượng đặt hàng tối thiểu cho quý này.",
    },
    note: {
      en: "Honorific registers in formal business writing: English uses polite modal questions ('Could you kindly provide...'); Chinese uses deferential honorifics ('恳请贵司提供...'); Vietnamese employs official administrative register ('Kính đề nghị quý công ty cung cấp...').",
      zh: "公文敬语表达：英语使用情态疑问句（‘Could you kindly...’）；中文使用庄重祈使动词与敬称（‘恳请贵司...’）；越南语使用正式商务公文词汇（‘Kính đề nghị quý công ty...’）。",
      vi: "Sắc thái kính ngữ trong thư tín thương mại: tiếng Anh dùng câu hỏi tình thái lịch sự ('Could you kindly...'); tiếng Trung dùng động từ thỉnh cầu trang trọng ('恳请贵司...'); tiếng Việt dùng nghi thức hành chính lịch thiệp ('Kính đề nghị quý công ty...').",
    },
  },
  {
    provenance: "[PROVENANCE: AI-SYNTHESIZED]",
    topic: "B2B Trade & Negotiation",
    sentences: {
      en: "We would like to negotiate the unit price based on FOB shipping terms and net thirty payment conditions.",
      zh: "我们希望根据FOB离岸价格条款及三十天账期付款条件协商产品单价。",
      vi: "Chúng tôi mong muốn đàm phán đơn giá dựa trên điều kiện giao hàng FOB và điều khoản thanh toán trong ba mươi ngày.",
    },
    note: {
      en: "Predicate placement relative to basis adverbials: Chinese places the basis phrase '根据...条件' before the verb '协商'; English and Vietnamese place the main verb ('negotiate', 'đàm phán') before the adverbial phrase ('based on', 'dựa trên').",
      zh: "状语与谓语顺序：中文将依据状语‘根据...条件’置于谓语动词‘协商’之前；英语与越南语将主谓动词（‘negotiate’ / ‘đàm phán’）置于依据短语之前。",
      vi: "Vị trí trạng ngữ căn cứ: tiếng Trung đặt trạng ngữ '根据...条件' trước động từ vị ngữ '协商'; tiếng Anh và tiếng Việt đặt động từ chính ('negotiate', 'đàm phán') trước cụm căn cứ ('based on', 'dựa trên').",
    },
  },
  {
    provenance: "[PROVENANCE: AI-SYNTHESIZED]",
    topic: "Medical Consultation & Emergencies",
    sentences: {
      en: "I have had a persistent sore throat and a slight fever since yesterday afternoon.",
      zh: "我从昨天下午开始一直喉咙痛，并且伴有轻微发烧。",
      vi: "Tôi bị đau họng dai dẳng và sốt nhẹ từ chiều hôm qua.",
    },
    note: {
      en: "Aspectual continuity: English requires the present perfect ('have had ... since'); Chinese expresses continuous state with '从...开始一直'; Vietnamese uses the temporal preposition 'từ... đến nay' or simply 'từ chiều hôm qua' with adverse experience marker 'bị'.",
      zh: "时态与体貌延续：英语使用现在完成时（‘have had ... since’）；中文使用‘从...开始一直’体现状态持续；越南语使用时间介词‘từ...’搭配表遭受/患病的体貌标记‘bị’。",
      vi: "Thời thể và chỉ dấu tiếp diễn: tiếng Anh dùng hiện tại hoàn thành ('have had ... since'); tiếng Trung dùng '从...开始一直'; tiếng Việt dùng giới từ thời gian 'từ chiều hôm qua' cùng từ chỉ trải nghiệm bất lợi 'bị đau họng'.",
    },
  },
  {
    provenance: "[PROVENANCE: AI-SYNTHESIZED]",
    topic: "Medical Consultation & Emergencies",
    sentences: {
      en: "Could you recommend a non-drowsy painkiller and explain the recommended dosage for adults?",
      zh: "您能推荐一种不嗜睡的止痛药并说明成年人的建议服用剂量吗？",
      vi: "Dược sĩ có thể gợi ý thuốc giảm đau không gây buồn ngủ và giải thích liều dùng khuyến nghị cho người lớn không?",
    },
    note: {
      en: "Compound adjective nominalization: English 'non-drowsy' is a hyphenated compound adjective; Chinese expands it into a negative relative clause '不嗜睡的'; Vietnamese uses an adjectival post-modifier 'không gây buồn ngủ'.",
      zh: "复合词转换：英语复合词‘non-drowsy’在中文中转换为否定定语‘不嗜睡的’并前置修饰‘止痛药’；越南语采用后置短语‘không gây buồn ngủ’修饰‘thuốc giảm đau’。",
      vi: "Chuyển hóa tính từ ghép: tính từ ghép 'non-drowsy' trong tiếng Trung chuyển thành cụm định ngữ phủ định '不嗜睡的' đứng trước danh từ; tiếng Việt dùng cụm miêu tả 'không gây buồn ngủ' đứng sau danh từ.",
    },
  },
  {
    provenance: "[PROVENANCE: AI-SYNTHESIZED]",
    topic: "Medical Consultation & Emergencies",
    sentences: {
      en: "Please let the doctor know if you have any adverse allergic reactions to penicillin or other antibiotics.",
      zh: "如果您对青霉素或其他抗生素有任何不良过敏反应，请务必告知医生。",
      vi: "Xin vui lòng báo cho bác sĩ biết nếu bạn có bất kỳ phản ứng dị ứng tiêu cực nào với penicillin hoặc các loại kháng sinh khác.",
    },
    note: {
      en: "Clause ordering in professional advice: English commonly starts with the imperative request ('Please let the doctor know if...'); Chinese prefers conditional protasis upfront ('如果您...，请...'); Vietnamese naturally admits both conventions.",
      zh: "主从句语序习惯：英语偏好将祈使主句前置（‘Please let... if...’）；中文偏好将条件假设从句前置（‘如果您...，请...’）；越南语口语与书面语均兼容两种顺序。",
      vi: "Trật tự mệnh đề lời khuyên y tế: tiếng Anh thường đặt mệnh đề yêu cầu chính ở đầu ('Please let... if...'); tiếng Trung chuộng đặt mệnh đề giả thiết điều kiện ở đầu ('如果您...，请...'); tiếng Việt linh hoạt thể hiện cả hai cấu trúc.",
    },
  },
  {
    provenance: "[PROVENANCE: AI-SYNTHESIZED]",
    topic: "Software Engineering & System Design",
    sentences: {
      en: "To handle high concurrent traffic spikes, we deploy an API gateway in front of independent microservices.",
      zh: "为了应对高并发流量突增，我们在独立的微服务集群前端部署了API网关。",
      vi: "Để xử lý lưu lượng truy cập tăng vọt đồng thời cao, chúng tôi triển khai một API gateway phía trước các microservice độc lập.",
    },
    note: {
      en: "Purpose marker syntax: English uses infinitive 'To handle...'; Chinese uses '为了应对...'; Vietnamese uses 'Để xử lý...'. Technical loan words ('API gateway', 'microservices') are commonly retained in Vietnamese software discourse.",
      zh: "目的状语表达：英语使用不定式‘To handle...’；中文使用‘为了应对...’；越南语使用‘Để xử lý...’。在越南语技术交流中，微服务与网关等术语经常直接借用英语。",
      vi: "Cú pháp trạng ngữ chỉ mục đích: tiếng Anh dùng 'To handle...'; tiếng Trung dùng '为了应对...'; tiếng Việt dùng 'Để xử lý...'. Các thuật ngữ công nghệ ('API gateway', 'microservice') được giữ nguyên hoặc kết hợp linh hoạt trong tiếng Việt kỹ thuật.",
    },
  },
  {
    provenance: "[PROVENANCE: AI-SYNTHESIZED]",
    topic: "Software Engineering & System Design",
    sentences: {
      en: "A distributed Redis cache reduces database read latency and prevents connection pool exhaustion.",
      zh: "分布式Redis缓存层显著降低了数据库读取延迟并避免了连接池耗尽。",
      vi: "Bộ nhớ đệm Redis phân tán giúp giảm độ trễ đọc của cơ sở dữ liệu và ngăn ngừa cạn kiệt pool kết nối.",
    },
    note: {
      en: "Transitive coordination vs beneficial modal: English directly coordinates verbs ('reduces ... and prevents ...'); Chinese coordinates verb-object phrases ('降低了...并避免了...'); Vietnamese idiomatically introduces the beneficial verb 'giúp' (helps) before reduction.",
      zh: "动词并列与使役助动词：英语直接并列及物动词（‘reduces ... and prevents ...’）；中文并列宾语短语（‘降低了...并避免了...’）；越南语在技术说明中惯用‘giúp’（帮助/giúp giảm）使语句自然流利。",
      vi: "Phối hợp động từ và trợ từ hỗ trợ: tiếng Anh phối hợp trực tiếp hai ngoại động từ ('reduces... and prevents...'); tiếng Trung dùng '降低了...并避免了...'; tiếng Việt bổ sung trợ động từ 'giúp' ('giúp giảm...') để diễn đạt tự nhiên trong văn phong kỹ thuật.",
    },
  },
  {
    provenance: "[PROVENANCE: AI-SYNTHESIZED]",
    topic: "Software Engineering & System Design",
    sentences: {
      en: "During our daily standup meeting, the team agreed to reassign two critical user stories to resolve the blocking defect.",
      zh: "在每日站立会议上，团队一致同意重新分配两个关键用户故事以解决阻碍性缺陷。",
      vi: "Trong buổi họp đứng hàng ngày, nhóm đã thống nhất phân công lại hai user story quan trọng nhằm khắc phục lỗi gây tắc nghẽn.",
    },
    note: {
      en: "Adverbial framing and purpose infinitives: English uses 'During...' and 'to resolve...'; Chinese uses preposition frame '在...上' and purposive connective '以解决'; Vietnamese uses preposition 'Trong...' and purposive connective 'nhằm khắc phục'.",
      zh: "介词框式与目的连词：英语使用‘During...’与不定式‘to resolve...’；中文使用‘在...上’与书面目的连词‘以解决’；越南语使用‘Trong...’与目的连词‘nhằm khắc phục’。",
      vi: "Khung giới từ bối cảnh và liên từ mục đích: tiếng Anh dùng 'During...' và 'to resolve...'; tiếng Trung dùng kết cấu khung '在...上' và liên từ '以解决'; tiếng Việt dùng 'Trong...' và liên từ mục đích 'nhằm khắc phục'.",
    },
  },
  {
    provenance: "[PROVENANCE: AI-SYNTHESIZED]",
    topic: "Autonomous Systems",
    sentences: {
      en: "Researchers at the university are developing cutting-edge autonomous systems to optimize logistical efficiency.",
      zh: "大学的研究人员正在开发前沿的自主系统，以优化物流效率。",
      vi: "Các nhà nghiên cứu tại trường đại học đang phát triển các hệ thống tự hành tiên tiến nhằm tối ưu hóa hiệu quả logistics.",
    },
    note: {
      en: "Compare ‘researchers at the university’ with 大学的研究人员: the modifier is placed differently.",
      zh: "对比 ‘researchers at the university’ 与“大学的研究人员”：修饰语的位置不同。",
      vi: "So sánh ‘researchers at the university’ với ‘大学的研究人员’: vị trí phần bổ nghĩa khác nhau.",
    },
  },
  {
    provenance: "[PROVENANCE: AI-SYNTHESIZED]",
    topic: "Global Ecology",
    sentences: {
      en: "Governments around the world must take decisive measures to mitigate the severe consequences of global climate change.",
      zh: "世界各国政府必须采取果断措施，以缓解全球气候变化带来的严重后果。",
      vi: "Chính phủ các nước trên thế giới phải áp dụng các biện pháp quyết liệt nhằm giảm thiểu những hậu quả nghiêm trọng của biến đổi khí hậu toàn cầu.",
    },
    note: {
      en: "Compare ‘consequences of climate change’ with 气候变化带来的后果. Both describe the relationship in a different order.",
      zh: "对比 ‘consequences of climate change’ 与“气候变化带来的后果”：两者表达关系的顺序不同。",
      vi: "So sánh ‘consequences of climate change’ với ‘气候变化带来的后果’: hai cách diễn đạt cùng quan hệ theo thứ tự khác nhau.",
    },
  },
];

const copy = {
  vi: {
    title: "Luyện dịch đối chiếu tam ngữ",
    intro: "Chọn ngôn ngữ cần dịch, viết bản của bạn rồi mở câu mẫu để đối chiếu. Có thể có nhiều cách dịch đúng.",
    target: "Ngôn ngữ cần dịch",
    draft: "Bản dịch của bạn",
    show: "Xem câu mẫu",
    hide: "Ẩn câu mẫu",
    next: "Câu tiếp theo",
    previous: "Câu trước",
    note: "Gợi ý đối chiếu ngữ pháp",
    topic: "Chủ đề",
    provenance: "Câu mẫu do AI tạo; chưa được thẩm định độc lập.",
  },
  en: {
    title: "Trilingual contrastive studio",
    intro: "Choose a target language, write your translation, then reveal a reference. More than one translation can be valid.",
    target: "Translate into",
    draft: "Your translation",
    show: "Show reference",
    hide: "Hide reference",
    next: "Next sentence",
    previous: "Previous sentence",
    note: "Compare the grammatical structure",
    topic: "Topic",
    provenance: "AI-generated examples; not independently reviewed.",
  },
  zh: {
    title: "三语对照翻译练习",
    intro: "选择目标语言，写出译文，再查看参考句。正确译法可能不止一种。",
    target: "目标语言",
    draft: "你的译文",
    show: "显示参考句",
    hide: "隐藏参考句",
    next: "下一句",
    previous: "上一句",
    note: "对比语法句式",
    topic: "主题",
    provenance: "例句由 AI 生成，尚未经独立审核。",
  },
};

export function TrilingualStudio({ locale }: { locale: Locale }) {
  const targetLangId = useId();
  const draftTextareaId = useId();
  const [index, setIndex] = useState(0);
  const [target, setTarget] = useState<Language>("en");
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [revealed, setRevealed] = useState(false);
  const c = copy[locale], card = cards[index]!, draftKey = `${index}:${target}`;

  function changeCard(next: number) {
    setIndex(next);
    setRevealed(false);
  }

  return (
    <section className="card" data-testid="trilingual-studio" style={{ minWidth: 0, display: "grid", gap: 12, overflowWrap: "anywhere" }}>
      <h2>{c.title}</h2>
      <p>{c.intro}</p>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center" }}>
        <label htmlFor={targetLangId}>{c.target} <select id={targetLangId} name="trilingualTargetLanguage" value={target} onChange={event => { setTarget(event.target.value as Language); setRevealed(false); }}>
          {languages.map(language => <option key={language} value={language}>{names[language]}</option>)}
        </select></label>
        <span style={{ fontSize: "0.875rem", color: "var(--muted, #64748b)" }}>
          {c.topic}: <strong>{card.topic}</strong> ({index + 1}/{cards.length})
        </span>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 15rem), 1fr))", gap: 12, minWidth: 0 }}>
        {languages.map(language => (
          <section key={language} lang={language} style={{ minWidth: 0 }}>
            <h3>{names[language]}</h3>
            {language === target && !revealed ? <p>—</p> : <p>{card.sentences[language]}</p>}
          </section>
        ))}
      </div>
      <label htmlFor={draftTextareaId}>{c.draft}<textarea id={draftTextareaId} name="trilingualDraft" value={drafts[draftKey] ?? ""} maxLength={2000} onChange={event => { const value = event.target.value; setDrafts(previous => ({ ...previous, [draftKey]: value })); }} rows={3} style={{ width: "100%", boxSizing: "border-box" }} /></label>
      <div className="action-row">
        <button type="button" aria-expanded={revealed} onClick={() => setRevealed(!revealed)}>{revealed ? c.hide : c.show}</button>
        <button type="button" disabled={index === 0} onClick={() => changeCard(index - 1)}>{c.previous}</button>
        <button type="button" disabled={index === cards.length - 1} onClick={() => changeCard(index + 1)}>{c.next}</button>
      </div>
      {revealed && <p><strong>{c.note}:</strong> {card.note[locale]}</p>}
    </section>
  );
}
