import React from "react";
import type {
  Locale,
  User,
  ThemeMode,
  PresentationMode,
} from "../../../packages/contracts/index.js";
import {
  Sparkle,
  Compass,
  SpeakerHigh,
  Cube,
  ArrowDown,
  ArrowRight,
  ShieldCheck,
  Lightning,
  Globe,
  DeviceMobile,
  SoundcloudLogo,
  TreeStructure,
} from "@phosphor-icons/react";
import { Auth } from "./auth-form.js";
import { ThemePicker } from "./theme-picker.js";
import { PresentationPicker } from "./presentation-picker.js";
import { SpatialAudioToggle } from "./spatial-audio-toggle.js";
import { SpatialPortalButton } from "./spatial-portal.js";
import { SpatialLanguageHub } from "./spatial-language-hub.js";
import { StudyAssistant } from "./lesson-assistant.js";
import { CinematicScene } from "./cinematic-scene.js";
import { getActiveLenis } from "./smooth-scroll.js";
import { translator } from "./i18n.js";

export interface CinematicLandingProps {
  locale: Locale;
  changeLocale: (l: Locale) => void;
  themeMode: ThemeMode;
  changeTheme: (m: ThemeMode) => void;
  presentationMode: PresentationMode;
  changePresentationMode: (p: PresentationMode) => void;
  pendingPreferences: number;
  onUser: (u: User) => void;
}

export function CinematicLanding({
  locale,
  changeLocale,
  themeMode,
  changeTheme,
  presentationMode,
  changePresentationMode,
  pendingPreferences,
  onUser,
}: CinematicLandingProps) {
  const t = translator(locale);

  const scrollToChapter = (chapterId: string) => {
    const el = document.getElementById(chapterId);
    if (!el) return;
    const lenis = getActiveLenis();
    if (lenis) {
      lenis.scrollTo(el, { duration: 1.15 });
    } else {
      el.scrollIntoView({ behavior: "smooth" });
    }
  };

  const copy = {
    vi: {
      tagline: "VŨ TRỤ HỌC TẬP KHÔNG GIAN 3D",
      heroTitle: "Học ngôn ngữ trong không gian ba chiều.",
      heroSubtitle:
        "Khám phá Tiếng Việt, Tiếng Anh và Trung văn qua cao độ thanh âm F0, cấu trúc bộ thủ CAD 3D và phương pháp lặp lại thích ứng.",
      ctaExplore: "Du hành không gian",
      ctaLogin: "Bắt đầu ngay",
      scrollPrompt: "Cuộn để khám phá các chiều không gian",
      showcaseBadge: "PHÒNG THÍ NGHIỆM TƯƠNG TÁC 3D",
      showcaseTitle: "Trực Quan Hóa Âm Điệu & Cấu Trúc Ký Tự",
      showcaseDesc:
        "Thao tác trực tiếp với các tinh thể thanh điệu tiếng Việt và giải phẫu mô hình chữ Hán 3 chiều trong thời gian thực.",
      journeyBadge: "LỘ TRÌNH KIẾN TẠO TRI THỨC",
      journeyTitle: "3 Cột Mốc Chinh Phục Ngôn Ngữ",
      journeyDesc:
        "Phương pháp luận kết hợp khoa học thần kinh nhận thức, thị giác không gian và ngữ âm học thực nghiệm.",
      gatewayBadge: "CỔNG GIA NHẬP HỌC VIÊN",
      gatewayTitle: "Sẵn Sàng Cho Trải Nghiệm Mới?",
      gatewayDesc:
        "Đăng nhập hoặc khởi tạo tài khoản cá nhân để lưu giữ chuỗi học tập, bảng xếp hạng và tiến độ trên mọi thiết bị.",
      navExplore: "Khám phá",
      navShowcase: "Tương tác 3D",
      navJourney: "Lộ trình",
      navGateway: "Cổng học viên",
      pillar1Title: "Ngữ Âm Học & 6 Thanh Điệu",
      pillar1Desc:
        "Phân tích cao độ tần số F0 (Hz), luyện thanh chuẩn xác cho tiếng Việt và phát âm ngữ điệu tiếng Anh tự nhiên.",
      pillar1Meta: "6 thanh điệu chuẩn · Nhận diện phát âm AI",
      pillar2Title: "Bộ Thủ & Kiến Trúc Hán Tự 3D",
      pillar2Desc:
        "Tách lớp cấu trúc chữ Hán trong không gian CAD 3 chiều, thấu hiểu quy tắc hội ý và hình thanh trực quan.",
      pillar2Meta: "214 bộ thủ hạt nhân · Mô phỏng CAD 3D",
      pillar3Title: "Thích Ứng Cá Nhân Hóa & Đối Thoại",
      pillar3Desc:
        "Thuật toán lặp lại ngắt quãng (SRS), phòng luyện nói hai người WebRTC và bài kiểm tra thích ứng thời gian thực.",
      pillar3Meta: "SRS thông minh · Phòng thoại đồng đẳng",
    },
    en: {
      tagline: "SPATIAL 3D LANGUAGE ODYSSEY",
      heroTitle: "Master languages in three dimensions.",
      heroSubtitle:
        "Explore Vietnamese, English, and Chinese through F0 acoustic pitch curves, 3D CAD radical decomposition, and adaptive neural spacing.",
      ctaExplore: "Launch Voyage",
      ctaLogin: "Begin Learning",
      scrollPrompt: "Scroll to traverse spatial chapters",
      showcaseBadge: "INTERACTIVE 3D ACOUSTIC LAB",
      showcaseTitle: "Visualize Tones & Character Architecture",
      showcaseDesc:
        "Manipulate Vietnamese tonal crystals and explode Chinese logograms in real-time WebGL space.",
      journeyBadge: "COGNITIVE LEARNING JOURNEY",
      journeyTitle: "Three Pillars of Fluency",
      journeyDesc:
        "Rooted in cognitive neuroscience, spatial tactile memory, and experimental phonetics.",
      gatewayBadge: "LEARNER GATEWAY PORTAL",
      gatewayTitle: "Ready for the Next Dimension?",
      gatewayDesc:
        "Sign in or create your profile to synchronize study streaks, leaderboard rankings, and adaptive progress across devices.",
      navExplore: "Explore",
      navShowcase: "3D Showcase",
      navJourney: "Curriculum",
      navGateway: "Gateway",
      pillar1Title: "Acoustic Phonetics & Tonal Contour",
      pillar1Desc:
        "Track real-time fundamental frequency (F0) curves, pitch inflection, and sentence stress models.",
      pillar1Meta: "6 Tone Contours · Neural Speech Scoring",
      pillar2Title: "3D Spatial Radicals & Ideograms",
      pillar2Desc:
        "Deconstruct multi-component Chinese characters in full CAD depth to anchor associative semantic memory.",
      pillar2Meta: "214 Radicals · Interactive CAD Explode",
      pillar3Title: "Adaptive Spacing & Live Rooms",
      pillar3Desc:
        "Dynamic spaced repetition, peer-to-peer WebRTC speech rooms, and real-time adaptive assessments.",
      pillar3Meta: "Smart SRS Engine · P2P Practice Rooms",
    },
    zh: {
      tagline: "三维空间多语种沉浸学习宇宙",
      heroTitle: "在三维空间中探索语言之美。",
      heroSubtitle:
        "通过越语六声F0声调曲线、中文汉字三维CAD部首拆解及智能自适应路径，开启深度认知体验。",
      ctaExplore: "启程探索",
      ctaLogin: "立即开始",
      scrollPrompt: "向下滚动以穿越空间维度",
      showcaseBadge: "3D交互式语言实验室",
      showcaseTitle: "声调声学与汉字结构三维透视",
      showcaseDesc:
        "实时旋转操控越语声调晶体，以三维CAD爆炸图形式分解汉字构造与音律。",
      journeyBadge: "认知建构之路",
      journeyTitle: "通往精通的三大支柱",
      journeyDesc:
        "融合认知神经科学、空间触觉记忆与实验语音学的前沿教学体系。",
      gatewayBadge: "学员空间跃迁站",
      gatewayTitle: "准备好启程了吗？",
      gatewayDesc:
        "登录或注册您的学习档案，跨设备同步学习连续天数、排行榜排名与自适应进度。",
      navExplore: "探索",
      navShowcase: "3D演示",
      navJourney: "学习路径",
      navGateway: "登录站点",
      pillar1Title: "实验语音学与声调轨迹",
      pillar1Desc:
        "精准追踪基频F0(Hz)声调起伏，掌握越语六大声调及英语重音与语调模式。",
      pillar1Meta: "6大基准声调 · AI语音评测",
      pillar2Title: "三维空间部首与字形结构",
      pillar2Desc:
        "在3D CAD空间中拆解复合汉字部件，建立空间视觉关联与象形意会记忆。",
      pillar2Meta: "214核心部首 · CAD爆炸图拆解",
      pillar3Title: "自适应复习与实时对练",
      pillar3Desc:
        "间隔重复算法(SRS)、WebRTC点对点实时语音室与实时自适应测验系统。",
      pillar3Meta: "智能SRS引擎 · 同伴语音对练",
    },
  }[locale];

  return (
    <div className="cinematic-landing-container">
      {/* Dynamic 4-Chapter 3D WebGL Background Canvas */}
      <CinematicScene variant="home" />

      {/* Floating Spatial Glass Navigation Bar */}
      <header className="cinematic-landing-header">
        <div className="landing-brand">
          <a href="#chapter-explore" className="wordmark">
            polyglot<span>●</span>
          </a>
          <span className="brand-badge">SPATIAL 3D</span>
        </div>

        <nav className="landing-nav-links" aria-label="Landing chapters">
          <button
            type="button"
            className="nav-link-btn"
            onClick={() => scrollToChapter("chapter-explore")}
          >
            {copy.navExplore}
          </button>
          <button
            type="button"
            className="nav-link-btn"
            onClick={() => scrollToChapter("chapter-showcase")}
          >
            {copy.navShowcase}
          </button>
          <button
            type="button"
            className="nav-link-btn"
            onClick={() => scrollToChapter("chapter-journey")}
          >
            {copy.navJourney}
          </button>
          <button
            type="button"
            className="nav-link-btn"
            onClick={() => scrollToChapter("chapter-gateway")}
          >
            {copy.navGateway}
          </button>
        </nav>

        <div className="landing-header-controls header-controls">
          <label className="locale-picker" title="Ngôn ngữ giao diện">
            <span className="picker-label">
              <Globe size={15} weight="bold" />
            </span>
            <select
              aria-label="Ngôn ngữ giao diện"
              value={locale}
              disabled={pendingPreferences > 0}
              onChange={(e) => void changeLocale(e.target.value as Locale)}
            >
              <option value="vi">Tiếng Việt</option>
              <option value="en">English</option>
              <option value="zh">中文</option>
            </select>
          </label>

          <ThemePicker
            locale={locale}
            mode={themeMode}
            onChange={changeTheme}
            disabled={pendingPreferences > 0}
          />

          <PresentationPicker
            locale={locale}
            mode={presentationMode}
            onChange={changePresentationMode}
            disabled={pendingPreferences > 0}
          />

          <SpatialAudioToggle />
        </div>
      </header>

      {/* Chapter 1: Khám Phá (The Multilingual Cosmos) */}
      <section id="chapter-explore" className="scrolly-chapter hero-chapter">
        <div className="hero-content-frame">
          <div className="chapter-badge">
            <Sparkle size={14} weight="fill" />
            <span>{copy.tagline}</span>
          </div>

          <h1 className="hero-title">{copy.heroTitle}</h1>
          <p className="hero-subtitle">{copy.heroSubtitle}</p>

          <div className="language-pills-row">
            <span className="lang-pill">
              <strong>VI</strong> Tiếng Việt · 6 Thanh điệu
            </span>
            <span className="lang-pill">
              <strong>EN</strong> English · Stress & Pitch
            </span>
            <span className="lang-pill">
              <strong>ZH</strong> 中文 · 部首与笔顺
            </span>
          </div>

          <div className="hero-cta-group">
            <button
              type="button"
              className="primary cta-btn"
              onClick={() => scrollToChapter("chapter-showcase")}
            >
              <span>{copy.ctaExplore}</span>
              <ArrowDown size={18} weight="bold" />
            </button>
            <button
              type="button"
              className="secondary cta-btn"
              onClick={() => scrollToChapter("chapter-gateway")}
            >
              <span>{copy.ctaLogin}</span>
              <ArrowRight size={18} weight="bold" />
            </button>
          </div>
        </div>

        <div
          className="scroll-prompt-indicator"
          onClick={() => scrollToChapter("chapter-showcase")}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") scrollToChapter("chapter-showcase");
          }}
        >
          <span>{copy.scrollPrompt}</span>
          <div className="scroll-chevron-bounce">↓</div>
        </div>
      </section>

      {/* Chapter 2: Tương Tác 3D (Interactive Showcase) */}
      <section id="chapter-showcase" className="scrolly-chapter showcase-chapter">
        <div className="chapter-header-box">
          <div className="chapter-badge accent-emerald">
            <Cube size={14} weight="fill" />
            <span>{copy.showcaseBadge}</span>
          </div>
          <h2 className="chapter-title">{copy.showcaseTitle}</h2>
          <p className="chapter-desc">{copy.showcaseDesc}</p>
        </div>

        <div className="showcase-stage-container">
          <SpatialLanguageHub isModal={false} />
        </div>
      </section>

      {/* Chapter 3: Hành Trình (Cognitive Journey Roadmap) */}
      <section id="chapter-journey" className="scrolly-chapter journey-chapter">
        <div className="chapter-header-box">
          <div className="chapter-badge accent-amber">
            <Compass size={14} weight="fill" />
            <span>{copy.journeyBadge}</span>
          </div>
          <h2 className="chapter-title">{copy.journeyTitle}</h2>
          <p className="chapter-desc">{copy.journeyDesc}</p>
        </div>

        <div className="journey-pillars-grid">
          <article className="pillar-card pillar-phonetics">
            <div className="pillar-icon-badge">
              <SpeakerHigh size={24} weight="bold" />
            </div>
            <h3>{copy.pillar1Title}</h3>
            <p>{copy.pillar1Desc}</p>
            <div className="pillar-meta">
              <Lightning size={16} weight="fill" />
              <span>{copy.pillar1Meta}</span>
            </div>
          </article>

          <article className="pillar-card pillar-radicals">
            <div className="pillar-icon-badge">
              <TreeStructure size={24} weight="bold" />
            </div>
            <h3>{copy.pillar2Title}</h3>
            <p>{copy.pillar2Desc}</p>
            <div className="pillar-meta">
              <Cube size={16} weight="fill" />
              <span>{copy.pillar2Meta}</span>
            </div>
          </article>

          <article className="pillar-card pillar-adaptive">
            <div className="pillar-icon-badge">
              <SoundcloudLogo size={24} weight="bold" />
            </div>
            <h3>{copy.pillar3Title}</h3>
            <p>{copy.pillar3Desc}</p>
            <div className="pillar-meta">
              <ShieldCheck size={16} weight="fill" />
              <span>{copy.pillar3Meta}</span>
            </div>
          </article>
        </div>
      </section>

      {/* Chapter 4: Cổng Học Viên (Gateway Auth Station) */}
      <section id="chapter-gateway" className="scrolly-chapter gateway-chapter">
        <div className="chapter-header-box">
          <div className="chapter-badge accent-sky">
            <Sparkle size={14} weight="fill" />
            <span>{copy.gatewayBadge}</span>
          </div>
          <h2 className="chapter-title">{copy.gatewayTitle}</h2>
          <p className="chapter-desc">{copy.gatewayDesc}</p>
        </div>

        <div className="gateway-station-card">
          <Auth locale={locale} onUser={onUser} />
        </div>

        <div className="gateway-assistant-slot">
          <StudyAssistant
            scope={{ kind: "product" }}
            explanation={locale}
            locale={locale}
            publicMode
          />
        </div>

        <footer className="cinematic-landing-footer">
          <div className="footer-line">
            <span>polyglot platform</span>
            <span>·</span>
            <span>Spatial 3D & Minimalist Basic Modes</span>
            <span>·</span>
            <span>English / 中文 / Tiếng Việt</span>
          </div>
        </footer>
      </section>
    </div>
  );
}
