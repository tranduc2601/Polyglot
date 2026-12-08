import type { Locale } from "../../../packages/contracts/index.js";

export const SITE_ORIGIN = "https://polyglot.study";
export const SITE_NAME = "Polyglot";

export interface RouteSeoMeta {
  route: string;
  title: string;
  description: string;
  canonicalUrl: string;
  ogTitle: string;
  ogDescription: string;
  ogLocale: string;
  breadcrumbJsonLd: {
    "@context": "https://schema.org";
    "@type": "BreadcrumbList";
    itemListElement: Array<{
      "@type": "ListItem";
      position: number;
      name: string;
      item: string;
    }>;
  };
}

type CopyTriple = Record<Locale, { title: string; description: string; label: string }>;

const ROUTE_COPY: Record<string, CopyTriple> = {
  home: {
    vi: {
      title: "Polyglot — Học tiếng Anh & tiếng Trung mỗi ngày",
      description:
        "Nền tảng học tiếng Anh, tiếng Trung và đối chiếu tam ngữ với viết chữ Hán từng nét, phát âm AI, luyện thi thử và đấu hạng Elo.",
      label: "Tổng quan",
    },
    en: {
      title: "Polyglot — Learn English & Chinese Every Day",
      description:
        "Adaptive English, Chinese, and trilingual learning studio with Hanzi stroke coaching, AI pronunciation feedback, mock exams, and Elo ranked matches.",
      label: "Overview",
    },
    zh: {
      title: "Polyglot — 每日高效学习英语与中文",
      description:
        "融合汉字笔顺指导、AI 发音反馈、全真模拟考与 Elo 排位竞技的英中越三语智能学习平台。",
      label: "概览",
    },
  },
  courses: {
    vi: {
      title: "Khóa học Anh & Trung · Polyglot",
      description: "Lộ trình tiếng Anh CEFR A1–C2 và tiếng Trung HSK theo trình độ thực tế.",
      label: "Khóa học",
    },
    en: {
      title: "English & Chinese Courses · Polyglot",
      description: "Structured CEFR A1–C2 English and HSK Chinese courses calibrated by placement.",
      label: "Courses",
    },
    zh: {
      title: "英汉分级课程 · Polyglot",
      description: "按 CEFR A1–C2 与 HSK 分级打造的英语和中文系统课程。",
      label: "课程",
    },
  },
  pet: {
    vi: {
      title: "Thú đồng hành · Polyglot",
      description: "Nhận nuôi bạn đồng hành học tập, hoàn thành nhiệm vụ mỗi ngày để kiếm thức ăn và chia sẻ cột mốc.",
      label: "Thú đồng hành",
    },
    en: {
      title: "Companion Sanctuary · Polyglot",
      description: "Adopt a study companion, complete daily and weekly learning missions for food, and share progress milestones.",
      label: "Companion",
    },
    zh: {
      title: "学习伙伴 · Polyglot",
      description: "领养学习伙伴，完成每日与每周任务获取食粮并分享成长里程碑。",
      label: "学习伙伴",
    },
  },
  practice: {
    vi: {
      title: "Luyện tập 1:1 & Thi đấu xếp hạng · Polyglot",
      description: "Ghép cặp luyện giao tiếp văn bản, âm thanh, video an toàn và thi đấu xếp hạng Elo.",
      label: "Luyện cùng nhau",
    },
    en: {
      title: "1:1 Practice & Elo Ranked Matches · Polyglot",
      description: "Safe 1:1 language practice rooms and skill-based Elo ranked quizzes.",
      label: "Practice together",
    },
    zh: {
      title: "1对1练习与 Elo 排位赛 · Polyglot",
      description: "安全可控的 1对1 双语交流室与基于实力匹配的排位对战。",
      label: "结伴练习",
    },
  },
  workshop: {
    vi: {
      title: "Xưởng luyện viết chữ Hán & Trò chơi từ vựng · Polyglot",
      description: "Luyện viết từng nét chữ Hán, gõ Pinyin IME, đối chiếu tam ngữ và đấu trường game từ vựng 4 chế độ.",
      label: "Luyện viết & trò chơi",
    },
    en: {
      title: "Hanzi Writing Studio & Vocabulary Arena · Polyglot",
      description: "Stroke-by-stroke Chinese handwriting, typing drills, trilingual studio, and 4-mode adaptive word games.",
      label: "Writing & games",
    },
    zh: {
      title: "汉字书写工坊与词汇竞技场 · Polyglot",
      description: "逐笔汉字书写、三语对照翻译与 4 模式自适应词汇记忆挑战。",
      label: "书写与游戏",
    },
  },
  library: {
    vi: {
      title: "Thư viện học liệu & Chuyên đề · Polyglot",
      description: "Tra cứu học liệu chuyên sâu 6 lĩnh vực, nghe đọc mẫu và lưu tài liệu học cá nhân.",
      label: "Thư viện",
    },
    en: {
      title: "Smart Topic Vault & Library · Polyglot",
      description: "Explore deep-research multilingual dossiers across 6 domains and save personal study notes.",
      label: "Library",
    },
    zh: {
      title: "专题文献馆与资源库 · Polyglot",
      description: "检索六大专业领域双语及三语文献，支持朗读与个人收藏。",
      label: "资料库",
    },
  },
  rankings: {
    vi: {
      title: "Bảng xếp hạng Elo & Phong độ · Polyglot",
      description: "Theo dõi thứ hạng, điểm Elo, bậc rank và chuỗi thắng minh bạch theo từng ngôn ngữ.",
      label: "Bảng xếp hạng",
    },
    en: {
      title: "Elo Standings & Ranked Insights · Polyglot",
      description: "Language-partitioned Elo ratings, tiers, win streaks, and privacy-first public standings.",
      label: "Rankings",
    },
    zh: {
      title: "Elo 排位榜与战绩洞察 · Polyglot",
      description: "分语种实时查看 Elo 段位、胜率、连胜纪录与隐私保护榜单。",
      label: "排行榜",
    },
  },
  "mock-exams": {
    vi: {
      title: "Ngân hàng đề thi thử chuẩn hóa · Polyglot",
      description: "Luyện đề thi thử IELTS, HSK, VSTEP, Cambridge tính giờ chuẩn với chấm điểm tự động.",
      label: "Đề thi thử",
    },
    en: {
      title: "Standardized Mock Exams · Polyglot",
      description: "Timed IELTS, HSK, VSTEP, and Cambridge mock tests with structured feedback.",
      label: "Mock exams",
    },
    zh: {
      title: "全真模拟考场 · Polyglot",
      description: "覆盖 IELTS、HSK、VSTEP 与剑桥考试的限时模拟训练。",
      label: "模拟考试",
    },
  },
  history: {
    vi: {
      title: "Lịch sử học tập & Trạm sửa lỗi · Polyglot",
      description: "Xem lại bài kiểm tra, bài viết và khắc phục lỗi sai có hệ thống.",
      label: "Lịch sử",
    },
    en: {
      title: "Study History & Mistake Clinic · Polyglot",
      description: "Review graded attempts, writing portfolio, speaking notes, and mistake clinic drills.",
      label: "History",
    },
    zh: {
      title: "学习历史与错题诊所 · Polyglot",
      description: "回看测验成绩、写作档案与错题强化训练。",
      label: "历史记录",
    },
  },
  clinic: {
    vi: {
      title: "Trạm khắc phục lỗi sai · Polyglot",
      description: "Luyện lại các lỗi sai đã ghi nhận theo ngữ cảnh gốc để củng cố trí nhớ.",
      label: "Trạm sửa lỗi",
    },
    en: {
      title: "Mistake Clinic · Polyglot",
      description: "Targeted self-check practice for recorded mistakes with original context.",
      label: "Mistake Clinic",
    },
    zh: {
      title: "错题诊所 · Polyglot",
      description: "结合原题语境开展针对性错题巩固练习。",
      label: "错题诊所",
    },
  },
  settings: {
    vi: {
      title: "Thiết lập tài khoản & Giao diện · Polyglot",
      description: "Tùy chỉnh giao diện Sáng/Tối, chế độ 3D, múi giờ tính chuỗi và ngôn ngữ giải thích.",
      label: "Thiết lập",
    },
    en: {
      title: "Preferences & Appearance · Polyglot",
      description: "Configure appearance theme, Simple/3D experience mode, streak timezone, and UI locale.",
      label: "Settings",
    },
    zh: {
      title: "偏好设置与外观 · Polyglot",
      description: "自定义浅色/深色主题、基础或 3D 模式、连胜时区与界面语言。",
      label: "设置",
    },
  },
};

const OG_LOCALE_MAP: Record<Locale, string> = {
  vi: "vi_VN",
  en: "en_US",
  zh: "zh_CN",
};

export function buildRouteSeo(
  page: string,
  routeId: string | undefined,
  locale: Locale,
): RouteSeoMeta {
  const normalizedPage = page === "dashboard" || !page ? "home" : page;
  const entry = ROUTE_COPY[normalizedPage] ?? ROUTE_COPY.home!;
  const localized = entry[locale] ?? entry.en;
  const hashRoute = routeId
    ? `${normalizedPage}/${encodeURIComponent(routeId)}`
    : normalizedPage === "home"
      ? ""
      : normalizedPage;
  const canonicalUrl = hashRoute ? `${SITE_ORIGIN}/#${hashRoute}` : `${SITE_ORIGIN}/`;

  const homeLabel = ROUTE_COPY.home![locale].label;
  const items: RouteSeoMeta["breadcrumbJsonLd"]["itemListElement"] = [
    {
      "@type": "ListItem",
      position: 1,
      name: homeLabel,
      item: `${SITE_ORIGIN}/`,
    },
  ];
  if (normalizedPage !== "home") {
    items.push({
      "@type": "ListItem",
      position: 2,
      name: localized.label,
      item: `${SITE_ORIGIN}/#${normalizedPage}`,
    });
  }
  if (routeId) {
    items.push({
      "@type": "ListItem",
      position: items.length + 1,
      name: routeId,
      item: canonicalUrl,
    });
  }

  return {
    route: normalizedPage,
    title: localized.title,
    description: localized.description,
    canonicalUrl,
    ogTitle: localized.title,
    ogDescription: localized.description,
    ogLocale: OG_LOCALE_MAP[locale] ?? "en_US",
    breadcrumbJsonLd: {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: items,
    },
  };
}

function upsertMeta(attr: "name" | "property", key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

export function applyRouteSeo(
  page: string,
  routeId: string | undefined,
  locale: Locale,
): RouteSeoMeta {
  const meta = buildRouteSeo(page, routeId, locale);
  if (typeof document === "undefined" || !document.head) return meta;

  document.title = meta.title;
  upsertMeta("name", "description", meta.description);
  upsertMeta("property", "og:title", meta.ogTitle);
  upsertMeta("property", "og:description", meta.ogDescription);
  upsertMeta("property", "og:url", meta.canonicalUrl);
  upsertMeta("property", "og:locale", meta.ogLocale);
  upsertMeta("name", "twitter:title", meta.ogTitle);
  upsertMeta("name", "twitter:description", meta.ogDescription);

  let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!canonical) {
    canonical = document.createElement("link");
    canonical.setAttribute("rel", "canonical");
    document.head.appendChild(canonical);
  }
  canonical.setAttribute("href", meta.canonicalUrl);

  let ld = document.getElementById("polyglot-route-breadcrumb") as HTMLScriptElement | null;
  if (!ld) {
    ld = document.createElement("script");
    ld.id = "polyglot-route-breadcrumb";
    ld.type = "application/ld+json";
    document.head.appendChild(ld);
  }
  ld.textContent = JSON.stringify(meta.breadcrumbJsonLd);
  return meta;
}
