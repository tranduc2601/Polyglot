import React from "react";
import type { Locale } from "../../../packages/contracts/index.js";

export type LegalPageId = "privacy" | "terms" | "cookies" | "credits";

export const LEGAL_ROUTES: readonly LegalPageId[] = [
  "privacy",
  "terms",
  "cookies",
  "credits",
] as const;

export function isLegalRoute(route: string): route is LegalPageId {
  return (LEGAL_ROUTES as readonly string[]).includes(route);
}

interface LegalSection {
  heading: string;
  paragraphs?: readonly string[];
  bullets?: readonly string[];
}

interface LegalPageDoc {
  title: string;
  subtitle: string;
  sections: readonly LegalSection[];
}

interface LegalBundle {
  backHome: string;
  navLabel: string;
  tabs: Record<LegalPageId, string>;
  pages: Record<LegalPageId, LegalPageDoc>;
}

const LEGAL_COPY: Record<Locale, LegalBundle> = {
  vi: {
    backHome: "Quay lại Trang chủ",
    navLabel: "Điều hướng trang pháp lý và ghi công",
    tabs: {
      privacy: "Quyền riêng tư",
      terms: "Điều khoản",
      cookies: "Cookie & Lưu trữ",
      credits: "Nguồn mở & Ghi công",
    },
    pages: {
      privacy: {
        title: "Chính sách Quyền riêng tư",
        subtitle: "Cách Polyglot xử lý tài khoản, dữ liệu học tập, âm thanh luyện nói và nhà cung cấp hạ tầng.",
        sections: [
          {
            heading: "1. Dữ liệu chúng tôi xử lý",
            bullets: [
              "Thông tin tài khoản cơ bản (email, tên hiển thị, tùy chọn giao diện và ngôn ngữ học) để duy trì phiên đăng nhập và tiến độ học tập.",
              "Dữ liệu học tập: tiến độ bài học, thẻ ôn tập SRS, bài thi thử, ghi chú và bản ghi luyện nói lưu cục bộ trên trình duyệt của bạn.",
              "Cookie máy chủ thiết yếu: polyglot_session (duy trì phiên đăng nhập) và polyglot_device (nhận diện thiết bị tin cậy và bảo vệ phiên).",
            ],
          },
          {
            heading: "2. Lưu trữ trên trình duyệt & Xóa dữ liệu khi đăng xuất",
            bullets: [
              "IndexedDB lưu bản ghi giọng nói cục bộ (polyglot.local-speaking) và hàng đợi ôn tập ngoại tuyến (polyglot-offline-srs).",
              "localStorage lưu bản nháp bài làm, thẻ tự đào, ghi chú tài liệu và tùy chọn giao diện (chế độ sáng/tối, ngôn ngữ hiển thị).",
              "Khi bạn đăng xuất, ứng dụng chủ động xóa cơ sở dữ liệu IndexedDB cục bộ và các khóa localStorage gắn với người dùng để bảo vệ quyền riêng tư trên thiết bị dùng chung.",
            ],
          },
          {
            heading: "3. Bên xử lý dữ liệu phụ (Sub-processors)",
            paragraphs: [
              "Tùy theo tính năng bạn kích hoạt (gia sư AI, chuyển giọng nói, đăng nhập OAuth, tra cứu từ điển hoặc định tuyến mạng), yêu cầu có thể được chuyển tới các nhà cung cấp sau:",
            ],
            bullets: [
              "OpenAI, Groq, Google Gemini: hỗ trợ gia sư ngôn ngữ AI, chấm bài viết và phản hồi học tập.",
              "Azure Speech: tổng hợp giọng nói và đánh giá phát âm khi bật tính năng tương ứng.",
              "Cloudflare: định tuyến mạng, bảo vệ lưu lượng và phân phối tài nguyên tĩnh.",
              "Google OAuth & GitHub OAuth: xác thực đăng nhập một chạm nếu bạn chọn đăng nhập bằng tài khoản bên thứ ba.",
              "Wikipedia: tra cứu tri thức mở và ngữ cảnh từ vựng theo yêu cầu.",
              "Phông chữ web (Be Vietnam Pro & Lora): tự lưu trữ trực tiếp tại máy chủ Polyglot (SIL OFL 1.1), không gửi yêu cầu tải phông chữ hay theo dõi tới bên thứ ba trước khi có sự đồng ý.",
            ],
          },
          {
            heading: "4. Liên hệ vận hành",
            paragraphs: [
              "Nếu bạn cần yêu cầu xuất hoặc xóa dữ liệu tài khoản, vui lòng liên hệ đơn vị vận hành qua email: contact@polyglot.study.",
            ],
          },
        ],
      },
      terms: {
        title: "Điều khoản Sử dụng",
        subtitle: "Phạm vi dịch vụ miễn phí, tuyên bố miễn trừ kỳ thi chuẩn hóa và lưu ý về nội dung do AI tạo ra.",
        sections: [
          {
            heading: "1. Phạm vi dịch vụ miễn phí ($0)",
            paragraphs: [
              "Polyglot là nền tảng tự học ngoại ngữ miễn phí ($0), không thu phí đăng ký, không bán gói trả phí và không xử lý thanh toán thẻ trong phạm vi triển khai hiện tại.",
            ],
          },
          {
            heading: "2. Tuyên bố không liên kết với các kỳ thi chuẩn hóa",
            paragraphs: [
              "Polyglot là công cụ luyện tập độc lập và KHÔNG liên kết, không được tài trợ, không được chứng nhận hay đại diện bởi IELTS, HSK, VSTEP, Cambridge Assessment English hay CPE. Mọi điểm ước lượng chỉ mang tính tham khảo phục vụ tự học.",
            ],
          },
          {
            heading: "3. Tuyên bố miễn trừ độ chính xác của AI",
            paragraphs: [
              "Các giải thích ngữ pháp, gợi ý sửa lỗi, điểm dự báo và phản hồi từ gia sư AI có thể chứa sai sót hoặc thiếu ngữ cảnh. Người học nên đối chiếu lại với tài liệu chính thức và giáo viên chuyên môn trước khi đưa ra quyết định học thuật hoặc thi cử.",
            ],
          },
          {
            heading: "4. Trách nhiệm người dùng & Liên hệ",
            paragraphs: [
              "Bạn cam kết không lạm dụng hệ thống, không gửi nội dung vi phạm pháp luật hoặc dữ liệu nhạy cảm không cần thiết vào khung chat AI. Mọi phản hồi và báo cáo vi phạm xin gửi về contact@polyglot.study.",
            ],
          },
        ],
      },
      cookies: {
        title: "Chính sách Cookie & Lưu trữ Trình duyệt",
        subtitle: "Minh bạch các cookie máy chủ thiết yếu và dữ liệu lưu tại trình duyệt.",
        sections: [
          {
            heading: "1. Cookie máy chủ thiết yếu",
            bullets: [
              "polyglot_session — cookie phiên HttpOnly phục vụ xác thực người dùng đang đăng nhập.",
              "polyglot_device — cookie nhận diện thiết bị nhằm tăng cường bảo mật phiên và hạn chế truy cập trái phép.",
            ],
          },
          {
            heading: "2. Lưu trữ cục bộ (IndexedDB & localStorage)",
            bullets: [
              "IndexedDB polyglot.local-speaking: lưu bản ghi âm luyện nói trên chính thiết bị của bạn.",
              "IndexedDB polyglot-offline-srs: lưu hàng đợi đồng bộ thẻ SRS khi mất kết nối mạng.",
              "localStorage: lưu tùy chọn giao diện (theme, preset, ngôn ngữ hiển thị) và trạng thái học tập cục bộ. Khi đăng xuất, dữ liệu học tập gắn với tài khoản và hai kho IndexedDB trên sẽ được xóa.",
            ],
          },
          {
            heading: "3. Không dùng cookie quảng cáo hay theo dõi phông chữ bên thứ ba",
            paragraphs: [
              "Polyglot không nhúng mạng quảng cáo, không dùng cookie theo dõi hành vi liên trang và tự lưu trữ hoàn toàn phông chữ web (Be Vietnam Pro, Lora) để tránh gửi địa chỉ IP sang dịch vụ phông chữ bên thứ ba. Liên hệ: contact@polyglot.study.",
            ],
          },
        ],
      },
      credits: {
        title: "Nguồn mở, Bộ dữ liệu & Ghi công",
        subtitle: "Tri ân các bộ dữ liệu từ điển, mô hình giọng nói và thư viện mã nguồn mở được sử dụng trong Polyglot.",
        sections: [
          {
            heading: "1. Từ điển, Chữ Hán & Ngữ âm",
            bullets: [
              "CC-CEDICT: Từ điển Hoa-Anh cộng đồng phát hành theo giấy phép Creative Commons Attribution-ShareAlike 4.0 International (CC BY-SA 4.0).",
              "Arphic & HanziWriter: Dữ liệu nét bút và thứ tự nét chữ Hán phục vụ luyện viết tương tác.",
              "OpenCC (Open Chinese Convert): Chuyển đổi chính xác giữa chữ Hán Giản thể và Phồn thể.",
            ],
          },
          {
            heading: "2. Giọng nói & Âm thanh",
            bullets: [
              "Qwen3-TTS, Piper TTS & Montreal Forced Aligner (MFA): Công nghệ tổng hợp giọng nói và căn chỉnh thời gian âm vị (bao gồm các thành phần theo giấy phép CC BY 4.0).",
              "Whisper: Mô hình nhận dạng giọng nói phục vụ luyện nghe nói.",
              "Silero VAD: Phát hiện hoạt động giọng nói (Voice Activity Detection) độ trễ thấp.",
            ],
          },
          {
            heading: "3. Giao diện, Đồ họa 3D & Biểu tượng",
            bullets: [
              "Three.js: Đồ họa WebGL 3D cho không gian học tập và thú cưng đồng hành.",
              "Lenis: Cuộn mượt tương thích cài đặt giảm chuyển động (prefers-reduced-motion).",
              "Phosphor Icons: Bộ biểu tượng sắc nét, thống nhất xuyên suốt giao diện.",
              "Be Vietnam Pro & Lora: Phông chữ web tự lưu trữ theo giấy phép SIL Open Font License 1.1 (SIL OFL 1.1).",
            ],
          },
          {
            heading: "4. Liên hệ bản quyền",
            paragraphs: [
              "Nếu bạn là tác giả hoặc đại diện bản quyền cần bổ sung thông tin ghi công, vui lòng gửi email tới contact@polyglot.study.",
            ],
          },
        ],
      },
    },
  },
  en: {
    backHome: "Back to Home",
    navLabel: "Legal and attribution pages",
    tabs: {
      privacy: "Privacy",
      terms: "Terms",
      cookies: "Cookies & Storage",
      credits: "Open Source & Credits",
    },
    pages: {
      privacy: {
        title: "Privacy Policy",
        subtitle: "How Polyglot handles accounts, learning data, local voice recordings, and infrastructure sub-processors.",
        sections: [
          {
            heading: "1. Data We Process",
            bullets: [
              "Account basics (email, display name, UI and study language preferences) to authenticate your session and sync learning progress.",
              "Study records: lesson completions, SRS review history, mock exam results, personal notes, and browser-local speaking recordings.",
              "Essential server cookies: polyglot_session (authenticated session) and polyglot_device (device continuity and session security).",
            ],
          },
          {
            heading: "2. Browser Storage & Logout Purge",
            bullets: [
              "IndexedDB stores local speaking recordings (polyglot.local-speaking) and the offline SRS sync queue (polyglot-offline-srs).",
              "localStorage stores study drafts, mined cards, vault notes, and UI preferences (theme, preset, locale).",
              "When you log out, Polyglot purges local IndexedDB study databases and user-scoped localStorage keys so shared devices do not retain private recordings or queues.",
            ],
          },
          {
            heading: "3. External Sub-processors",
            paragraphs: [
              "Depending on the features you use (AI tutor, speech synthesis/assessment, OAuth login, dictionary lookups, or edge delivery), requests may be processed by:",
            ],
            bullets: [
              "OpenAI, Groq, Google Gemini: AI tutoring, writing feedback, and language explanations.",
              "Azure Speech: text-to-speech synthesis and pronunciation assessment when enabled.",
              "Cloudflare: edge routing, traffic protection, and static asset delivery.",
              "Google OAuth & GitHub OAuth: third-party sign-in when chosen by the user.",
              "Wikipedia: open encyclopedia lookups for vocabulary context.",
              "Web fonts (Be Vietnam Pro & Lora): self-hosted directly from Polyglot (SIL OFL 1.1) with zero pre-consent third-party font CDN requests or tracking.",
            ],
          },
          {
            heading: "4. Operator Contact",
            paragraphs: [
              "For data access, export, or deletion inquiries, contact the operator at contact@polyglot.study.",
            ],
          },
        ],
      },
      terms: {
        title: "Terms of Use",
        subtitle: "Free ($0) service scope, standardized exam non-affiliation, and AI accuracy disclaimer.",
        sections: [
          {
            heading: "1. Free ($0) Service Scope",
            paragraphs: [
              "Polyglot is provided free of charge ($0) for self-directed language learning. There are no paid subscriptions, billing plans, or in-app payment charges in this deployment.",
            ],
          },
          {
            heading: "2. Exam Non-Affiliation",
            paragraphs: [
              "Polyglot is an independent study platform and is NOT affiliated with, endorsed by, sponsored by, or officially connected to IELTS, HSK, VSTEP, Cambridge Assessment English, or CPE. Estimated readiness scores are for self-study reference only.",
            ],
          },
          {
            heading: "3. AI Accuracy Disclaimer",
            paragraphs: [
              "AI-generated explanations, translations, grammar corrections, and score estimates may contain errors or omissions. Always verify critical academic or exam information against official materials and qualified instructors.",
            ],
          },
          {
            heading: "4. Acceptable Use & Contact",
            paragraphs: [
              "Do not abuse service rate limits, submit unlawful material, or enter sensitive personal credentials into AI prompts. Contact: contact@polyglot.study.",
            ],
          },
        ],
      },
      cookies: {
        title: "Cookies & Browser Storage",
        subtitle: "Transparent inventory of essential server cookies and local browser storage.",
        sections: [
          {
            heading: "1. Essential Server Cookies",
            bullets: [
              "polyglot_session — HttpOnly session cookie required to keep you signed in.",
              "polyglot_device — device identifier cookie used to protect account sessions.",
            ],
          },
          {
            heading: "2. Local Browser Storage (IndexedDB & localStorage)",
            bullets: [
              "IndexedDB polyglot.local-speaking: stores your local microphone recordings on-device.",
              "IndexedDB polyglot-offline-srs: queues spaced-repetition reviews while offline.",
              "localStorage: saves guest UI preferences (theme, preset, locale) and account-scoped study drafts. Logging out clears account-scoped keys and deletes both IndexedDB databases.",
            ],
          },
          {
            heading: "3. No Advertising or Third-Party Font Trackers",
            paragraphs: [
              "Polyglot does not load third-party ad networks, cross-site tracking cookies, or external font CDNs; web fonts (Be Vietnam Pro and Lora) are self-hosted directly from this origin. Questions: contact@polyglot.study.",
            ],
          },
        ],
      },
      credits: {
        title: "Open Source & Attributions",
        subtitle: "Third-party datasets, speech models, and open-source libraries powering Polyglot.",
        sections: [
          {
            heading: "1. Dictionaries, Hanzi & Script Conversion",
            bullets: [
              "CC-CEDICT: Community-maintained Chinese-English dictionary licensed under Creative Commons Attribution-ShareAlike 4.0 International (CC BY-SA 4.0).",
              "Arphic & HanziWriter: Stroke order and glyph path data for interactive Chinese character writing.",
              "OpenCC (Open Chinese Convert): Simplified and Traditional Chinese script conversion.",
            ],
          },
          {
            heading: "2. Speech & Audio Tooling",
            bullets: [
              "Qwen3-TTS, Piper TTS & Montreal Forced Aligner (MFA): Speech synthesis and phoneme alignment tooling (including CC BY 4.0 licensed components).",
              "Whisper: Speech recognition model for listening and speaking practice.",
              "Silero VAD: Low-latency Voice Activity Detection.",
            ],
          },
          {
            heading: "3. Rendering, Motion & Icons",
            bullets: [
              "Three.js: WebGL 3D rendering for the spatial globe and study companion.",
              "Lenis: Smooth scrolling with prefers-reduced-motion respect.",
              "Phosphor Icons: Consistent UI iconography.",
              "Be Vietnam Pro & Lora: Self-hosted web fonts licensed under SIL Open Font License 1.1 (SIL OFL 1.1).",
            ],
          },
          {
            heading: "4. Attribution Contact",
            paragraphs: [
              "For licensing notices or attribution updates, contact contact@polyglot.study.",
            ],
          },
        ],
      },
    },
  },
  zh: {
    backHome: "返回首页",
    navLabel: "法律与开源致谢导航",
    tabs: {
      privacy: "隐私政策",
      terms: "使用条款",
      cookies: "Cookie 与存储",
      credits: "开源与致谢",
    },
    pages: {
      privacy: {
        title: "隐私政策",
        subtitle: "说明 Polyglot 如何处理账户信息、学习记录、本地语音录音以及外部基础设施服务商。",
        sections: [
          {
            heading: "1. 我们处理的数据",
            bullets: [
              "基本账户信息（邮箱、显示名称、界面与学习语言偏好），用于维持登录会话并同步学习进度。",
              "学习数据：课程完成记录、SRS 复习卡片、模拟测试成绩、个人笔记及浏览器本地口语录音。",
              "必要服务器 Cookie：polyglot_session（登录会话认证）与 polyglot_device（设备识别与会话安全防护）。",
            ],
          },
          {
            heading: "2. 浏览器存储与退出登录清理",
            bullets: [
              "IndexedDB 用于在本地保存口语录音（polyglot.local-speaking）和离线 SRS 复习同步队列（polyglot-offline-srs）。",
              "localStorage 用于保存做题草稿、采词卡片、笔记及界面偏好（深浅色主题、显示语言）。",
              "退出登录时，应用会自动清理本地 IndexedDB 数据库以及与账户相关的 localStorage 键值，避免在公用设备上残留私人录音或学习队列。",
            ],
          },
          {
            heading: "3. 外部子处理方（Sub-processors）",
            paragraphs: [
              "根据您使用的功能（AI 导师、语音合成与评测、第三方登录、词典百科查询或网络分发），请求可能会由以下服务商处理：",
            ],
            bullets: [
              "OpenAI、Groq、Google Gemini：提供 AI 语言辅导、写作点评与语法解析。",
              "Azure Speech：在启用相关功能时提供语音合成与发音评估。",
              "Cloudflare：提供网络路由、安全防护与静态资源分发。",
              "Google OAuth 与 GitHub OAuth：当您选择第三方快捷登录时用于身份验证。",
              "Wikipedia：按需提供开放百科词条与词汇背景参考。",
              "网页字体（Be Vietnam Pro 与 Lora）：由 Polyglot 自托管提供（SIL OFL 1.1 许可），零第三方字体 CDN 请求与追踪。",
            ],
          },
          {
            heading: "4. 运营联系方式",
            paragraphs: [
              "如需查询、导出或删除账户数据，请联系运营方邮箱：contact@polyglot.study。",
            ],
          },
        ],
      },
      terms: {
        title: "使用条款",
        subtitle: "免费（$0）服务范围、标准化考试非关联声明及 AI 准确性免责声明。",
        sections: [
          {
            heading: "1. 免费（$0）服务范围",
            paragraphs: [
              "Polyglot 当前以免费（$0）方式提供自学语言练习服务，不包含付费订阅、扣费计划或站内支付流程。",
            ],
          },
          {
            heading: "2. 标准化考试非关联声明",
            paragraphs: [
              "Polyglot 为独立语言学习平台，与 IELTS、HSK、VSTEP、Cambridge Assessment English 及 CPE 官方机构均无任何隶属、授权、赞助或合作关系。所有分数预测仅供自学参考。",
            ],
          },
          {
            heading: "3. AI 准确性免责声明",
            paragraphs: [
              "由 AI 生成的语法解析、翻译、写作批改及分数预估可能存在误差或疏漏。涉及重要学术或考试决策时，请以官方指南和专业教师意见为准。",
            ],
          },
          {
            heading: "4. 合理使用与联系",
            paragraphs: [
              "请勿滥用接口限流、提交违法内容或在 AI 对话中输入敏感个人凭证。联系邮箱：contact@polyglot.study。",
            ],
          },
        ],
      },
      cookies: {
        title: "Cookie 与浏览器存储说明",
        subtitle: "透明列明必要服务器 Cookie 及本地存储用途。",
        sections: [
          {
            heading: "1. 必要服务器 Cookie",
            bullets: [
              "polyglot_session：用于维持用户登录状态的 HttpOnly 会话 Cookie。",
              "polyglot_device：用于设备识别与账户会话安全保护的 Cookie。",
            ],
          },
          {
            heading: "2. 本地存储（IndexedDB 与 localStorage）",
            bullets: [
              "IndexedDB polyglot.local-speaking：在您的设备本地保存口语练习录音。",
              "IndexedDB polyglot-offline-srs：离线状态下暂存间隔重复（SRS）复习队列。",
              "localStorage：保存访客界面偏好（主题、预设、语言）及账户学习草稿；退出登录时将自动清理账户键与上述两个 IndexedDB 数据库。",
            ],
          },
          {
            heading: "3. 无第三方广告与字体追踪",
            paragraphs: [
              "Polyglot 不加载第三方广告网络、跨站追踪 Cookie 或外部字体 CDN；网页字体（Be Vietnam Pro 与 Lora）全部由本站自托管提供。如有疑问请联系 contact@polyglot.study。",
            ],
          },
        ],
      },
      credits: {
        title: "开源软件、语料与致谢",
        subtitle: "感谢支撑 Polyglot 的开源词典、语音模型与前端图形库。",
        sections: [
          {
            heading: "1. 词典、汉字与繁简转换",
            bullets: [
              "CC-CEDICT：社区维护的汉英词典，采用 Creative Commons Attribution-ShareAlike 4.0 International (CC BY-SA 4.0) 许可协议。",
              "Arphic 与 HanziWriter：提供汉字笔顺与矢量笔画数据，支持交互式书写练习。",
              "OpenCC（开放中文转换）：用于简体中文与繁体中文转换。",
            ],
          },
          {
            heading: "2. 语音与音频工具",
            bullets: [
              "Qwen3-TTS、Piper TTS 与 Montreal Forced Aligner (MFA)：用于语音合成与音素时间对齐（包含采用 CC BY 4.0 许可的组件）。",
              "Whisper：用于听说练习的语音识别模型。",
              "Silero VAD：低延迟语音活动检测（Voice Activity Detection）。",
            ],
          },
          {
            heading: "3. 图形渲染、滚动与图标",
            bullets: [
              "Three.js：驱动 3D 地球与学习伙伴 WebGL 场景。",
              "Lenis：尊重系统减少动态效果（prefers-reduced-motion）的平滑滚动库。",
              "Phosphor Icons：统一清晰的界面图标集。",
              "Be Vietnam Pro 与 Lora：自托管网页字体，采用 SIL Open Font License 1.1 (SIL OFL 1.1) 许可协议。",
            ],
          },
          {
            heading: "4. 版权与致谢联系",
            paragraphs: [
              "如需补充署名或反馈许可事宜，请联系 contact@polyglot.study。",
            ],
          },
        ],
      },
    },
  },
};

export interface LegalPagesProps {
  page: LegalPageId;
  locale: Locale;
}

export function LegalPages({ page, locale }: LegalPagesProps) {
  const bundle = LEGAL_COPY[locale] ?? LEGAL_COPY.en;
  const doc = bundle.pages[page] ?? bundle.pages.privacy;

  return (
    <article className="legal-page-shell" data-testid={`legal-page-${page}`}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
        <a href="#home" className="secondary" style={{ textDecoration: "none" }}>
          {bundle.backHome}
        </a>
        <nav className="legal-page-nav" aria-label={bundle.navLabel}>
          {LEGAL_ROUTES.map((id) => (
            <a
              key={id}
              href={`#${id}`}
              aria-current={id === page ? "page" : undefined}
            >
              {bundle.tabs[id]}
            </a>
          ))}
        </nav>
      </div>
      <div className="legal-page-card">
        <header style={{ display: "grid", gap: "6px" }}>
          <h1 style={{ margin: 0 }}>{doc.title}</h1>
          <p style={{ margin: 0, color: "var(--muted)" }}>{doc.subtitle}</p>
        </header>
        {doc.sections.map((section) => (
          <section key={section.heading} style={{ display: "grid", gap: "8px" }}>
            <h2>{section.heading}</h2>
            {section.paragraphs?.map((para, idx) => (
              <p key={idx}>{para}</p>
            ))}
            {section.bullets && (
              <ul>
                {section.bullets.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>
    </article>
  );
}
