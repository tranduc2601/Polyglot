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

export interface LegalSection {
  heading: string;
  paragraphs?: readonly string[];
  bullets?: readonly string[];
}

export interface LegalPageDoc {
  title: string;
  subtitle: string;
  sections: readonly LegalSection[];
}

export interface LegalBundle {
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
        subtitle: "Minh bạch cách Polyglot thu thập, lưu trữ cục bộ, bảo vệ và xóa dữ liệu học tập của bạn.",
        sections: [
          {
            heading: "1. Các nhóm dữ liệu chúng tôi xử lý",
            bullets: [
              "Thông tin tài khoản cơ bản (email, tên hiển thị, ngày sinh tự khai báo, ngôn ngữ giao diện và khóa học) để xác thực phiên và đồng bộ tiến độ.",
              "Dữ liệu học tập: tiến độ bài học, thẻ ôn tập SRS, kết quả bài thi thử, ghi chú cá nhân và bản ghi luyện nói lưu cục bộ trên trình duyệt của bạn.",
              "Cookie máy chủ thiết yếu: polyglot_session (duy trì phiên đăng nhập HttpOnly) và polyglot_device (nhận diện thiết bị tin cậy và bảo vệ phiên).",
            ],
          },
          {
            heading: "2. Cơ sở pháp lý và sự đồng ý",
            paragraphs: [
              "Chúng tôi chỉ xử lý dữ liệu cần thiết để vận hành tính năng học tập bạn yêu cầu, duy trì an toàn tài khoản và thực hiện nghĩa vụ tuân thủ pháp luật. Khi tạo tài khoản hoặc bật tính năng tự chọn như chấm phát âm giọng nói hay bảng xếp hạng công khai, bạn chủ động cấp quyền xử lý tương ứng và có thể thu hồi bất kỳ lúc nào.",
            ],
          },
          {
            heading: "3. Lưu trữ cục bộ trên trình duyệt & Xóa dữ liệu khi đăng xuất",
            bullets: [
              "IndexedDB lưu bản ghi giọng nói cục bộ (polyglot.local-speaking) và hàng đợi ôn tập ngoại tuyến (polyglot-offline-srs).",
              "localStorage lưu bản nháp bài làm, thẻ tự đào, ghi chú tài liệu, tùy chọn giao diện (sáng/tối, ngôn ngữ hiển thị) và dấu mốc ẩn danh cục bộ (polyglot.auth.notebook-visit.v1, polyglot.cookie-notice.v1).",
              "Khi bạn đăng xuất, ứng dụng chủ động xóa hai cơ sở dữ liệu IndexedDB cục bộ nêu trên và mọi khóa localStorage gắn với tài khoản người dùng để bảo vệ quyền riêng tư trên thiết bị dùng chung.",
            ],
          },
          {
            heading: "4. Bên xử lý dữ liệu phụ (Sub-processors) & Phông chữ tự lưu trữ",
            paragraphs: [
              "Tùy theo tính năng bạn chủ động sử dụng (gia sư AI, tổng hợp/chấm phát âm, đăng nhập OAuth, tra cứu từ điển hoặc định tuyến biên), yêu cầu có thể đi qua các nhà cung cấp hạ tầng sau:",
            ],
            bullets: [
              "OpenAI, Groq, Google Gemini: hỗ trợ gia sư ngôn ngữ AI, chấm bài viết và giải thích ngữ pháp.",
              "Azure Speech: tổng hợp giọng nói và đánh giá phát âm khi bạn kích hoạt tính năng tương ứng.",
              "Cloudflare: định tuyến mạng, bảo vệ lưu lượng chống tấn công và phân phối tài nguyên tĩnh.",
              "Google OAuth & GitHub OAuth: xác thực đăng nhập một chạm nếu bạn chọn đăng nhập bằng tài khoản bên thứ ba.",
              "Wikipedia: tra cứu tri thức mở và ngữ cảnh từ vựng theo yêu cầu.",
              "Phông chữ web (Be Vietnam Pro & Lora): tự lưu trữ trực tiếp trên máy chủ Polyglot theo giấy phép SIL OFL 1.1, không gửi yêu cầu tải phông chữ hay địa chỉ IP sang CDN bên thứ ba.",
            ],
          },
          {
            heading: "5. Quyền riêng tư của người học nhỏ tuổi",
            paragraphs: [
              "Người dùng từ 13 đến 120 tuổi có thể tự đăng ký tài khoản để học các bài tự học, ôn tập SRS và tra cứu thư viện. Để bảo vệ an toàn cộng đồng, phòng luyện tập trực tiếp 1:1 chỉ mở cho tài khoản từ 16 tuổi trở lên; ngày sinh được tự khai báo khi đăng ký.",
            ],
          },
          {
            heading: "6. Biện pháp bảo mật kỹ thuật",
            bullets: [
              "Mã hóa đường truyền TLS, mật khẩu băm an toàn trên máy chủ và cookie phiên gắn cờ HttpOnly cùng kiểm tra Origin/CSRF.",
              "Tự động che lọc dữ liệu nhạy cảm (token, khóa API, địa chỉ IP, số tài khoản ngân hàng) trước khi chuyển ngữ cảnh học tập sang dịch vụ AI bên ngoài.",
              "Hỗ trợ xác thực hai lớp (TOTP) cho quản trị viên và giới hạn tốc độ truy cập chống lạm dụng.",
            ],
          },
          {
            heading: "7. Thời hạn lưu trữ dữ liệu",
            paragraphs: [
              "Dữ liệu tài khoản và tiến độ học tập được lưu trữ trong thời gian tài khoản còn hoạt động để đảm bảo lộ trình ôn tập FSRS-5 liên tục. Nhật ký kỹ thuật ngắn hạn được xoay vòng định kỳ; bản ghi giọng nói cục bộ nằm hoàn toàn trên trình duyệt của bạn cho tới khi bạn xóa hoặc đăng xuất.",
            ],
          },
          {
            heading: "8. Quyền của bạn đối với dữ liệu cá nhân",
            bullets: [
              "Truy cập và chỉnh sửa thông tin hồ sơ, tùy chọn ngôn ngữ hoặc ngày sinh ngay trong phần Thiết lập.",
              "Xóa vĩnh viễn tài khoản và toàn bộ dữ liệu học tập gắn với tài khoản trực tiếp tại mục Vùng nguy hiểm trong Thiết lập hoặc qua email yêu cầu.",
              "Yêu cầu xuất bản sao dữ liệu học tập hoặc giải đáp thắc mắc quyền riêng tư bất kỳ lúc nào.",
            ],
          },
          {
            heading: "9. Chuyển giao dữ liệu quốc tế và hạ tầng lưu trữ",
            paragraphs: [
              "Khi bạn bật các tính năng sử dụng nhà cung cấp AI, giọng nói hoặc mạng phân phối toàn cầu nêu tại Mục 4, dữ liệu yêu cầu có thể được xử lý tại trung tâm dữ liệu ngoài quốc gia cư trú của bạn với các biện pháp bảo vệ đường truyền và giảm thiểu dữ liệu nhạy cảm.",
            ],
          },
          {
            heading: "10. Cập nhật chính sách & Liên hệ vận hành",
            paragraphs: [
              "Khi có thay đổi đáng kể về cách xử lý dữ liệu, chúng tôi sẽ cập nhật tài liệu này và hiển thị thông báo rõ ràng trên ứng dụng. Mọi yêu cầu về quyền riêng tư, xuất hoặc xóa dữ liệu xin gửi về: contact@polyglot.study.",
            ],
          },
        ],
      },
      terms: {
        title: "Điều khoản Sử dụng",
        subtitle: "Quy định phạm vi dịch vụ miễn phí ($0), điều kiện độ tuổi, trách nhiệm tài khoản, tuyên bố kỳ thi và giới hạn trách nhiệm.",
        sections: [
          {
            heading: "1. Phạm vi dịch vụ miễn phí ($0) & Không thu phí",
            paragraphs: [
              "Polyglot là nền tảng tự học ngoại ngữ miễn phí ($0) trong phạm vi triển khai hiện tại. Hệ thống không yêu cầu thẻ tín dụng, không bán gói thuê bao trả phí và không phát sinh khoản thu tự động nào đối với người học.",
            ],
          },
          {
            heading: "2. Điều kiện tham gia & Yêu cầu độ tuổi",
            paragraphs: [
              "Bạn cần nằm trong độ tuổi từ 13 đến 120 để đăng ký tài khoản cá nhân và sử dụng không gian tự học. Tính năng ghép cặp luyện tập cộng đồng 1:1 chỉ dành cho người học từ 16 tuổi trở lên. Bằng việc tạo tài khoản, bạn xác nhận thông tin ngày sinh khai báo là trung thực.",
            ],
          },
          {
            heading: "3. Bảo mật tài khoản & Trách nhiệm thiết bị",
            paragraphs: [
              "Bạn chịu trách nhiệm giữ bí mật mật khẩu, bảo vệ thiết bị đăng nhập và đăng xuất sau khi sử dụng máy tính công cộng. Vui lòng thông báo ngay cho đơn vị vận hành nếu phát hiện truy cập trái phép vào tài khoản của bạn.",
            ],
          },
          {
            heading: "4. Nền tảng tự học độc lập & Không liên kết kỳ thi chuẩn hóa",
            paragraphs: [
              "Polyglot là công cụ luyện tập độc lập và KHÔNG liên kết, không được tài trợ, không được chứng nhận hay đại diện bởi IELTS, HSK, VSTEP, Cambridge Assessment English hay CPE. Mọi thang điểm ước lượng hoặc mức độ sẵn sàng chỉ mang tính tham khảo cho mục đích tự học.",
            ],
          },
          {
            heading: "5. Miễn trừ độ chính xác của Gia sư AI & Chấm điểm tự động",
            paragraphs: [
              "Các giải thích ngữ pháp, bản dịch, góp ý sửa bài viết, điểm dự báo và đánh giá phát âm tự động từ AI có thể chứa sai sót hoặc thiếu ngữ cảnh thực tế. Người học cần đối chiếu lại với tài liệu chính thống và giáo viên có chuyên môn trước khi đưa ra quyết định học thuật hay thi cử.",
            ],
          },
          {
            heading: "6. Quy tắc sử dụng hợp lệ & Ứng xử cộng đồng 1:1",
            bullets: [
              "Không khai thác lỗ hổng, vượt giới hạn tốc độ (rate limit), quét dữ liệu tự động trái phép hoặc gây gián đoạn hạ tầng dịch vụ.",
              "Trong phòng luyện tập 1:1, tôn trọng đối tác học tập, không quấy rối, phát ngôn thù ghét, spam hay chia sẻ nội dung vi phạm pháp luật.",
              "Không nhập mật khẩu, thông tin thẻ ngân hàng hoặc dữ liệu bí mật không liên quan vào khung chat AI.",
            ],
          },
          {
            heading: "7. Quyền sở hữu trí tuệ & Ghi công mã nguồn mở",
            paragraphs: [
              "Mã nguồn giao diện, cấu trúc bài giảng biên soạn và nhận diện thương hiệu thuộc đơn vị vận hành Polyglot, trừ các bộ từ điển, phông chữ và thư viện mã nguồn mở được sử dụng theo giấy phép tương ứng (CC BY-SA 4.0, CC BY 4.0, SIL OFL 1.1, MIT, Apache-2.0) như công bố tại trang Nguồn mở & Ghi công.",
            ],
          },
          {
            heading: "8. Nội dung người dùng & Bản ghi âm cục bộ",
            paragraphs: [
              "Bạn giữ quyền đối với ghi chú, câu trả lời và bản ghi luyện nói của mình. Bản ghi âm thanh luyện tập được lưu cục bộ trên trình duyệt trừ khi bạn chủ động nhấn gửi để chấm phát âm; bạn cam kết nội dung bạn gửi đi là hợp pháp và không xâm phạm quyền của bên thứ ba.",
            ],
          },
          {
            heading: "9. Khả năng hoạt động, Thay đổi & Chấm dứt dịch vụ",
            paragraphs: [
              "Vì dịch vụ được vận hành miễn phí ($0), chúng tôi có thể bảo trì, nâng cấp, điều chỉnh hoặc tạm ngừng một phần tính năng để đảm bảo an toàn và ổn định hệ thống. Tài khoản vi phạm nghiêm trọng Quy tắc sử dụng có thể bị hạn chế phòng cộng đồng hoặc khóa truy cập.",
            ],
          },
          {
            heading: "10. Miễn trừ bảo đảm & Giới hạn trách nhiệm",
            paragraphs: [
              "Polyglot được cung cấp theo nguyên trạng ('as is') mà không kèm theo bảo đảm tuyệt đối về việc không gián đoạn hay đạt kết quả thi cụ thể. Trong phạm vi pháp luật cho phép, đơn vị vận hành không chịu trách nhiệm đối với thiệt hại gián tiếp phát sinh từ việc phụ thuộc hoàn toàn vào gợi ý tự động.",
            ],
          },
          {
            heading: "11. Thay đổi Điều khoản & Thông báo",
            paragraphs: [
              "Chúng tôi có thể cập nhật Điều khoản Sử dụng định kỳ để phản ánh thay đổi về tính năng hoặc yêu cầu pháp lý. Bản cập nhật có hiệu lực kể từ thời điểm đăng tải công khai tại trang này; việc tiếp tục sử dụng dịch vụ sau khi cập nhật đồng nghĩa bạn chấp nhận phiên bản mới.",
            ],
          },
          {
            heading: "12. Liên hệ & Thông báo pháp lý",
            paragraphs: [
              "Mọi câu hỏi về điều khoản, báo cáo vi phạm cộng đồng, yêu cầu bản quyền hoặc thông báo pháp lý vui lòng gửi về email vận hành chính thức: contact@polyglot.study.",
            ],
          },
        ],
      },
      cookies: {
        title: "Chính sách Cookie & Lưu trữ Trình duyệt",
        subtitle: "Danh mục đầy đủ các cookie máy chủ thiết yếu, kho lưu trữ cục bộ và cam kết không theo dõi quảng cáo.",
        sections: [
          {
            heading: "1. Cookie máy chủ thiết yếu",
            bullets: [
              "polyglot_session — cookie phiên HttpOnly cần thiết để duy trì trạng thái đăng nhập an toàn.",
              "polyglot_device — cookie nhận diện thiết bị nhằm bảo vệ phiên đăng nhập và hạn chế truy cập bất thường.",
            ],
          },
          {
            heading: "2. Cơ sở dữ liệu học tập cục bộ (IndexedDB)",
            bullets: [
              "polyglot.local-speaking: lưu bản ghi âm luyện nói trên chính thiết bị của bạn.",
              "polyglot-offline-srs: lưu hàng đợi đồng bộ thẻ ôn tập FSRS-5 khi thiết bị tạm mất kết nối mạng.",
            ],
          },
          {
            heading: "3. Danh mục localStorage & Dấu mốc ẩn danh",
            bullets: [
              "Tùy chọn giao diện khách: chế độ sáng/tối, bộ màu giao diện, ngôn ngữ hiển thị và chế độ Cơ bản/3D.",
              "polyglot.auth.notebook-visit.v1 — dấu mốc cục bộ ẩn danh (không chứa email/PII) giúp bìa sổ di động mở đúng trang quen thuộc cho người dùng quay lại.",
              "polyglot.cookie-notice.v1 — ghi nhớ lựa chọn đóng thông báo lưu trữ trình duyệt của bạn.",
              "Bản nháp bài học, thẻ tự đào và ghi chú gắn với tài khoản sẽ bị xóa sạch cùng hai kho IndexedDB khi bạn đăng xuất.",
            ],
          },
          {
            heading: "4. Không quảng cáo, không theo dõi chéo & tự lưu trữ phông chữ",
            paragraphs: [
              "Polyglot không nhúng mạng quảng cáo, không đặt cookie theo dõi hành vi liên trang và tự lưu trữ hoàn toàn phông chữ web (Be Vietnam Pro, Lora theo giấy phép SIL OFL 1.1) ngay tại máy chủ gốc để tránh rò rỉ địa chỉ IP sang dịch vụ phông chữ bên thứ ba.",
            ],
          },
          {
            heading: "5. Quyền kiểm soát của trình duyệt",
            paragraphs: [
              "Bạn có thể xóa cookie hoặc dữ liệu trang web bất kỳ lúc nào trong cài đặt trình duyệt. Lưu ý rằng việc chặn cookie thiết yếu (polyglot_session, polyglot_device) sẽ khiến bạn không thể duy trì phiên đăng nhập, nhưng chế độ trải nghiệm khách vẫn hoạt động bình thường.",
            ],
          },
          {
            heading: "6. Liên hệ",
            paragraphs: [
              "Nếu bạn có câu hỏi về cookie hoặc dữ liệu lưu tại trình duyệt, vui lòng liên hệ: contact@polyglot.study.",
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
        subtitle: "How Polyglot collects, stores locally, protects, and deletes your account and learning data.",
        sections: [
          {
            heading: "1. Data Categories We Process",
            bullets: [
              "Account basics (email, display name, self-declared date of birth, UI and study language preferences) to authenticate your session and sync progress.",
              "Study records: lesson completions, SRS review history, mock exam results, personal notes, and browser-local speaking recordings.",
              "Essential server cookies: polyglot_session (HttpOnly authenticated session) and polyglot_device (device continuity and session security).",
            ],
          },
          {
            heading: "2. Legal Basis and Consent",
            paragraphs: [
              "We process only the minimum data necessary to deliver the learning features you request, secure accounts against abuse, and meet legal obligations. Optional capabilities such as pronunciation grading or public rankings require your explicit opt-in and can be turned off at any time.",
            ],
          },
          {
            heading: "3. Browser-Local Storage & Logout Purge",
            bullets: [
              "IndexedDB stores local speaking recordings (polyglot.local-speaking) and the offline SRS sync queue (polyglot-offline-srs).",
              "localStorage stores study drafts, mined cards, vault notes, guest UI preferences (theme, preset, locale), and anonymous local state markers (polyglot.auth.notebook-visit.v1, polyglot.cookie-notice.v1).",
              "When you sign out, Polyglot actively deletes both local IndexedDB study databases and account-scoped localStorage keys so shared devices do not retain private recordings or study drafts.",
            ],
          },
          {
            heading: "4. External Sub-Processors & Self-Hosted Web Fonts",
            paragraphs: [
              "Depending on the features you choose to invoke (AI tutor, speech synthesis/assessment, OAuth sign-in, dictionary lookups, or edge routing), requests may be processed by:",
            ],
            bullets: [
              "OpenAI, Groq, Google Gemini: AI language tutoring, writing feedback, and grammar explanations.",
              "Azure Speech: text-to-speech synthesis and pronunciation assessment when enabled.",
              "Cloudflare: edge routing, traffic protection, and static asset delivery.",
              "Google OAuth & GitHub OAuth: optional third-party sign-in when chosen by the user.",
              "Wikipedia: on-demand open encyclopedia lookups for vocabulary context.",
              "Web fonts (Be Vietnam Pro & Lora): self-hosted directly from Polyglot under SIL OFL 1.1 with zero third-party font CDN requests or tracking.",
            ],
          },
          {
            heading: "5. Minors' Privacy & Age Gates",
            paragraphs: [
              "Learners aged 13 to 120 may register for self-study courses, SRS reviews, and the Learning Vault. For community safety, live 1:1 practice rooms are restricted to learners aged 16 and older based on self-declared date of birth.",
            ],
          },
          {
            heading: "6. Security Controls",
            bullets: [
              "TLS transport encryption, salted password hashing on the server, HttpOnly session cookies, and Origin/CSRF validation.",
              "Automated PII redaction of secrets, tokens, IP addresses, and bank account identifiers before study prompts are sent to external AI providers.",
              "Optional TOTP two-factor authentication for administrators and automated rate limiting.",
            ],
          },
          {
            heading: "7. Data Retention",
            paragraphs: [
              "Account and learning progress records remain stored while your account is active so FSRS-5 spaced repetition stays accurate. Operational logs rotate on short schedules, and local speaking recordings stay strictly on your device until you clear them or sign out.",
            ],
          },
          {
            heading: "8. Your Privacy Rights",
            bullets: [
              "Review and update profile details, language preferences, or date of birth directly in Settings.",
              "Permanently erase your account and associated learning records from the Danger Zone in Settings or by email request.",
              "Request data access, export, or privacy assistance at any time.",
            ],
          },
          {
            heading: "9. International Transfers & Hosting",
            paragraphs: [
              "When you activate features backed by the global AI, speech, or edge providers listed in Section 4, request payloads may be processed in data centers outside your country of residence under encrypted transport and strict data minimization.",
            ],
          },
          {
            heading: "10. Policy Updates & Operator Contact",
            paragraphs: [
              "Material privacy updates will be published on this page with clear notice in the app. For data access, export, or deletion inquiries, contact: contact@polyglot.study.",
            ],
          },
        ],
      },
      terms: {
        title: "Terms of Use",
        subtitle: "Free ($0) service scope, age eligibility, account responsibilities, exam non-affiliation, and liability terms.",
        sections: [
          {
            heading: "1. Free ($0) Service Scope & No Billing",
            paragraphs: [
              "Polyglot is provided free of charge ($0) for self-directed language learning in this deployment. There are no paid subscriptions, recurring billing plans, or payment card charges.",
            ],
          },
          {
            heading: "2. Eligibility & Age Requirements",
            paragraphs: [
              "You must be between 13 and 120 years old to register an account for self-study features. Participation in 1:1 live community practice rooms requires you to be at least 16 years old. By registering, you confirm your declared date of birth is accurate.",
            ],
          },
          {
            heading: "3. Account Security & Device Responsibility",
            paragraphs: [
              "You are responsible for maintaining the confidentiality of your password, safeguarding your signed-in devices, and signing out on shared computers. Notify the operator promptly if you suspect unauthorized access to your account.",
            ],
          },
          {
            heading: "4. Independent Study Platform & Exam Non-Affiliation",
            paragraphs: [
              "Polyglot is an independent study platform and is NOT affiliated with, endorsed by, sponsored by, or officially connected to IELTS, HSK, VSTEP, Cambridge Assessment English, or CPE. Estimated readiness scores are for self-study reference only.",
            ],
          },
          {
            heading: "5. AI Tutor & Automated Grading Accuracy Disclaimer",
            paragraphs: [
              "AI-generated explanations, translations, grammar corrections, pronunciation assessments, and readiness estimates may contain errors or omissions. Always verify critical academic or exam decisions against official guides and qualified instructors.",
            ],
          },
          {
            heading: "6. Acceptable Use & Community 1:1 Conduct",
            bullets: [
              "Do not bypass rate limits, probe infrastructure, scrape content automatically, or disrupt service availability.",
              "In 1:1 community practice rooms, treat fellow learners respectfully; harassment, hate speech, spam, and unlawful content are strictly prohibited.",
              "Do not submit passwords, financial credentials, or unnecessary sensitive personal secrets into AI chat prompts.",
            ],
          },
          {
            heading: "7. Intellectual Property & Open-Source Attributions",
            paragraphs: [
              "Application code, original instructional layouts, and brand assets belong to the Polyglot operator, while third-party dictionaries, speech models, fonts, and open-source libraries remain governed by their respective licenses (CC BY-SA 4.0, CC BY 4.0, SIL OFL 1.1, MIT, Apache-2.0) documented on the Open Source & Credits page.",
            ],
          },
          {
            heading: "8. User Content & Local Recordings Responsibility",
            paragraphs: [
              "You retain ownership of your study notes, written responses, and voice recordings. Speaking recordings stay locally on your browser unless you explicitly submit an attempt for pronunciation grading, and you warrant that submitted content does not infringe third-party rights.",
            ],
          },
          {
            heading: "9. Service Availability, Modifications & Termination",
            paragraphs: [
              "Because Polyglot is offered free of charge ($0), features may be updated, maintained, or modified to preserve reliability and safety. Accounts that seriously violate Acceptable Use or Community Conduct rules may receive community restrictions or be suspended.",
            ],
          },
          {
            heading: "10. Limitation of Liability & Disclaimer of Warranties",
            paragraphs: [
              "Polyglot is provided on an 'as is' and 'as available' basis without warranties of uninterrupted operation or guaranteed exam outcomes. To the fullest extent permitted by law, the operator is not liable for indirect or consequential damages arising from reliance on automated study tools.",
            ],
          },
          {
            heading: "11. Changes to These Terms & Notice",
            paragraphs: [
              "We may revise these Terms periodically to reflect product updates or legal requirements. Revised terms take effect upon publication on this page; continued use of Polyglot after notice constitutes acceptance of the updated Terms.",
            ],
          },
          {
            heading: "12. Contact & Governing Notices",
            paragraphs: [
              "For questions about these Terms, community reports, licensing notices, or formal inquiries, contact the operator at contact@polyglot.study.",
            ],
          },
        ],
      },
      cookies: {
        title: "Cookies & Browser Storage",
        subtitle: "Complete inventory of essential server cookies, browser-local storage, and our zero-tracking commitment.",
        sections: [
          {
            heading: "1. Essential Server Cookies",
            bullets: [
              "polyglot_session — HttpOnly session cookie required to keep your account authenticated.",
              "polyglot_device — device continuity cookie used to protect account sessions.",
            ],
          },
          {
            heading: "2. Local IndexedDB Learning Databases",
            bullets: [
              "polyglot.local-speaking: stores your local microphone recordings on-device.",
              "polyglot-offline-srs: queues spaced-repetition reviews while offline.",
            ],
          },
          {
            heading: "3. LocalStorage Inventory & Anonymous Markers",
            bullets: [
              "Guest UI preferences: theme mode, theme preset, display locale, and Basic/Cinematic3D presentation mode.",
              "polyglot.auth.notebook-visit.v1 — anonymous local marker (zero PII/email) allowing the mobile notebook cover to remember returning visits.",
              "polyglot.cookie-notice.v1 — remembers your dismissal of the browser storage notice.",
              "Account-scoped drafts, mined cards, and vault notes are cleared along with both IndexedDB databases whenever you sign out.",
            ],
          },
          {
            heading: "4. Zero Advertising, Cross-Site Trackers, or External Font CDNs",
            paragraphs: [
              "Polyglot loads zero third-party ad networks, zero cross-site tracking cookies, and zero external font CDNs; web fonts (Be Vietnam Pro and Lora, licensed under SIL OFL 1.1) are self-hosted directly from this origin.",
            ],
          },
          {
            heading: "5. Browser Controls",
            paragraphs: [
              "You can inspect or clear cookies and site storage at any time via your browser settings. Blocking essential cookies (polyglot_session, polyglot_device) prevents signed-in sessions, while guest exploration remains available.",
            ],
          },
          {
            heading: "6. Contact",
            paragraphs: [
              "Questions about cookies or client-side storage can be sent to contact@polyglot.study.",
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
        subtitle: "详细说明 Polyglot 如何处理账户信息、本地浏览器存储、数据保护以及用户删除权。",
        sections: [
          {
            heading: "1. 我们处理的数据类别",
            bullets: [
              "基本账户信息（邮箱、显示名称、自行申报的出生日期、界面与学习语言偏好），用于登录认证与同步进度。",
              "学习数据：课程完成记录、SRS 复习卡片、模拟测试成绩、个人笔记及浏览器本地口语录音。",
              "必要服务器 Cookie：polyglot_session（HttpOnly 登录会话认证）与 polyglot_device（设备识别与会话安全防护）。",
            ],
          },
          {
            heading: "2. 处理依据与用户同意",
            paragraphs: [
              "我们仅在提供您所请求的学习功能、保障账户安全及履行法定义务所必需的范围内处理数据。发音评测、公开排行榜等可选功能均由您主动开启，并可随时撤回授权。",
            ],
          },
          {
            heading: "3. 浏览器本地存储与退出登录清理",
            bullets: [
              "IndexedDB 用于在本地保存口语录音（polyglot.local-speaking）与离线 SRS 复习同步队列（polyglot-offline-srs）。",
              "localStorage 用于保存做题草稿、采词卡片、笔记、访客界面偏好（主题、预设、语言）以及匿名本地标记（polyglot.auth.notebook-visit.v1、polyglot.cookie-notice.v1）。",
              "退出登录时，应用会自动清理上述两个本地 IndexedDB 数据库及与账户关联的 localStorage 键值，避免在公用设备上残留私人录音或学习记录。",
            ],
          },
          {
            heading: "4. 外部子处理方与自托管网页字体",
            paragraphs: [
              "根据您主动使用的功能（AI 导师、语音合成与评测、第三方登录、百科查询或边缘分发），请求可能由以下基础设施服务商处理：",
            ],
            bullets: [
              "OpenAI、Groq、Google Gemini：提供 AI 语言辅导、写作点评与语法解析。",
              "Azure Speech：在启用相关功能时提供语音合成与发音评估。",
              "Cloudflare：提供网络路由、安全防护与静态资源分发。",
              "Google OAuth 与 GitHub OAuth：当您选择第三方快捷登录时用于身份验证。",
              "Wikipedia：按需提供开放百科词条与词汇背景参考。",
              "网页字体（Be Vietnam Pro 与 Lora）：由 Polyglot 按 SIL OFL 1.1 许可自托管提供，零第三方字体 CDN 请求与追踪。",
            ],
          },
          {
            heading: "5. 未成年人隐私与年龄分层保护",
            paragraphs: [
              "13 至 120 岁用户可注册账户使用自学课程、SRS 复习与学习资料库。为保障社区互动安全，1:1 实时口语练习房仅向年满 16 岁的注册用户开放（依据注册时自行申报的出生日期）。",
            ],
          },
          {
            heading: "6. 安全防护措施",
            bullets: [
              "全程采用 TLS 传输加密、服务端加盐密码哈希、HttpOnly 会话 Cookie 以及 Origin/CSRF 校验。",
              "在向外部 AI 服务发送学习文本前自动脱敏敏感信息（密钥、令牌、IP 地址与银行账号）。",
              "支持管理员 TOTP 两步验证与接口速率限制防护。",
            ],
          },
          {
            heading: "7. 数据保存期限",
            paragraphs: [
              "在您的账户处于活跃状态期间，系统将保留账户与学习进度以维持 FSRS-5 间隔复习连续性。运行日志按短周期轮换，本地口语录音仅保存在您的浏览器设备内，直至您主动清理或退出登录。",
            ],
          },
          {
            heading: "8. 您的隐私权利",
            bullets: [
              "在「设置」页面随时查看或更新个人资料、语言偏好及出生日期。",
              "通过「设置」中的危险操作区直接永久删除账户及关联学习数据，或通过邮件申请删除。",
              "随时联系我们申请数据访问、导出或隐私答疑。",
            ],
          },
          {
            heading: "9. 跨境传输与托管",
            paragraphs: [
              "当您主动调用第 4 节所列全球 AI、语音或边缘分发能力时，相应请求可能在您所在司法辖区以外的数据中心经加密传输并在最小化数据原则下完成处理。",
            ],
          },
          {
            heading: "10. 政策更新与运营联系",
            paragraphs: [
              "若本政策发生重大调整，我们将在本页面更新并于应用内清晰提示。如需访问、导出或删除账户数据，请联系：contact@polyglot.study。",
            ],
          },
        ],
      },
      terms: {
        title: "使用条款",
        subtitle: "涵盖免费（$0）服务范围、年龄要求、账户责任、考试非关联声明、社区准则及责任限制。",
        sections: [
          {
            heading: "1. 免费（$0）服务范围与零收费说明",
            paragraphs: [
              "Polyglot 在当前部署范围内完全免费（$0）提供自主外语学习服务，不包含任何付费订阅、扣费计划或站内支付收费项目。",
            ],
          },
          {
            heading: "2. 使用资格与年龄要求",
            paragraphs: [
              "注册个人自学账户须年满 13 周岁（13–120 岁）；参与 1:1 社区实时练习房间须年满 16 周岁。注册账户即表示您承诺所填写的出生日期真实有效。",
            ],
          },
          {
            heading: "3. 账户安全与设备责任",
            paragraphs: [
              "您须妥善保管登录密码与受信任设备，在公用电脑使用完毕后及时退出登录。若发现账户存在未经授权的访问，请第一时间通知运营方。",
            ],
          },
          {
            heading: "4. 独立学习平台与标准化考试非关联声明",
            paragraphs: [
              "Polyglot 为独立语言学习平台，与 IELTS、HSK、VSTEP、Cambridge Assessment English 及 CPE 官方机构均无任何隶属、授权、赞助或合作关系。所有分数预测与备考评估仅供自学参考。",
            ],
          },
          {
            heading: "5. AI 导师与自动评分准确性免责声明",
            paragraphs: [
              "由 AI 生成的语法解析、翻译、写作批改、发音评估及分数预估可能存在误差或语境疏漏。涉及重要学术或考试决策时，请以官方教材与专业教师指导为准。",
            ],
          },
          {
            heading: "6. 合理使用与 1:1 社区行为准则",
            bullets: [
              "禁止绕过接口限流、探测系统漏洞、自动化恶意抓取或干扰平台正常运行。",
              "在 1:1 社区练习中请尊重学习伙伴，严禁骚扰、仇恨言论、垃圾信息或违法违规内容。",
              "请勿在 AI 对话中输入密码、银行卡号或其他非必要敏感隐私信息。",
            ],
          },
          {
            heading: "7. 知识产权与开源致谢",
            paragraphs: [
              "除「开源与致谢」页面列明的第三方词典、语音模型、字体与开源库依各自许可协议（CC BY-SA 4.0、CC BY 4.0、SIL OFL 1.1、MIT、Apache-2.0）授权外，平台界面代码与原创教学编排归 Polyglot 运营方所有。",
            ],
          },
          {
            heading: "8. 用户内容与本地录音责任",
            paragraphs: [
              "您保留对个人笔记、作答记录与本地语音录音的权利。口语录音默认仅保存在您的本地浏览器，除非您主动提交发音评测；您承诺提交的内容合法且不侵犯第三方权益。",
            ],
          },
          {
            heading: "9. 服务可用性、变更与终止",
            paragraphs: [
              "鉴于本平台免费（$0）运营，我们可能因维护、安全加固或功能迭代调整或暂停部分服务。严重违反合理使用或社区准则的账户可能被限制社区互动或停用。",
            ],
          },
          {
            heading: "10. 免责声明与责任限制",
            paragraphs: [
              "Polyglot 按「现状」及「可用」状态提供，不承诺服务绝对不中断或保证特定考试成绩。在适用法律允许的最大范围内，运营方不对因依赖自动学习工具产生的间接损失承担责任。",
            ],
          },
          {
            heading: "11. 条款修订与通知",
            paragraphs: [
              "我们可能会随产品升级或合规要求修订本条款。修订版本自本页面发布之日起生效；若您在更新后继续使用服务，即视为接受更新后的条款。",
            ],
          },
          {
            heading: "12. 联系方式与法律通知",
            paragraphs: [
              "关于本条款的疑问、社区违规举报、版权署名或正式法律通知，请联系运营邮箱：contact@polyglot.study。",
            ],
          },
        ],
      },
      cookies: {
        title: "Cookie 与浏览器存储说明",
        subtitle: "完整列明必要服务器 Cookie、本地浏览器存储项以及零广告追踪承诺。",
        sections: [
          {
            heading: "1. 必要服务器 Cookie",
            bullets: [
              "polyglot_session：用于维持用户登录状态的 HttpOnly 会话 Cookie。",
              "polyglot_device：用于设备识别与账户会话安全保护的 Cookie。",
            ],
          },
          {
            heading: "2. 本地 IndexedDB 学习数据库",
            bullets: [
              "polyglot.local-speaking：在您的设备本地保存口语练习录音。",
              "polyglot-offline-srs：在离线状态下暂存间隔重复（SRS）复习队列。",
            ],
          },
          {
            heading: "3. localStorage 清单与匿名标记",
            bullets: [
              "访客界面偏好：深浅色主题、主题配色、界面语言及基础/3D 展示模式。",
              "polyglot.auth.notebook-visit.v1：匿名本地标记（不含邮箱或个人身份信息），用于移动端手账封面识别回访状态。",
              "polyglot.cookie-notice.v1：记录您已确认浏览器存储提示的状态。",
              "与账户关联的做题草稿、采词卡片和笔记将在您退出登录时随上述两个 IndexedDB 数据库一并清除。",
            ],
          },
          {
            heading: "4. 零广告、零跨站追踪与自托管字体",
            paragraphs: [
              "Polyglot 不接入第三方广告网络，不使用跨站追踪 Cookie，也不请求外部字体 CDN；网页字体（Be Vietnam Pro 与 Lora，SIL OFL 1.1 许可）均由本站自托管提供。",
            ],
          },
          {
            heading: "5. 浏览器管理控制",
            paragraphs: [
              "您可随时通过浏览器设置查看或清除 Cookie 与站点存储。若禁用必要 Cookie（polyglot_session、polyglot_device），账户登录状态将无法保持，但免登录访客体验仍可正常浏览。",
            ],
          },
          {
            heading: "6. 联系方式",
            paragraphs: [
              "如对 Cookie 或浏览器本地存储有任何疑问，请联系：contact@polyglot.study。",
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

export function getLegalBundle(locale: Locale): LegalBundle {
  return LEGAL_COPY[locale] ?? LEGAL_COPY.en;
}

export function getLegalDocument(page: LegalPageId, locale: Locale): LegalPageDoc {
  const bundle = getLegalBundle(locale);
  return bundle.pages[page] ?? bundle.pages.privacy;
}

export interface LegalPagesProps {
  page: LegalPageId;
  locale: Locale;
}

export function LegalPages({ page, locale }: LegalPagesProps) {
  const bundle = getLegalBundle(locale);
  const doc = getLegalDocument(page, locale);

  return (
    <article className="legal-page-shell" data-testid={`legal-page-${page}`}>
      <div className="legal-page-topbar">
        <a href="#home" className="legal-page-back">
          <span aria-hidden="true">←</span>
          <span>{bundle.backHome}</span>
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
        <header className="legal-page-header">
          <h1>{doc.title}</h1>
          <p className="legal-page-subtitle">{doc.subtitle}</p>
        </header>
        {doc.sections.map((section) => (
          <section key={section.heading} className="legal-page-section">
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
