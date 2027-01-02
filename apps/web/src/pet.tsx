import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { ArrowRightIcon as ArrowRight } from "@phosphor-icons/react/dist/icons/ArrowRight";
import { BookOpenIcon as BookOpen } from "@phosphor-icons/react/dist/icons/BookOpen";
import { CheckIcon as Check } from "@phosphor-icons/react/dist/icons/Check";
import { CookieIcon as Cookie } from "@phosphor-icons/react/dist/icons/Cookie";
import { CopyIcon as Copy } from "@phosphor-icons/react/dist/icons/Copy";
import { CrownIcon as Crown } from "@phosphor-icons/react/dist/icons/Crown";
import { DownloadSimpleIcon as DownloadSimple } from "@phosphor-icons/react/dist/icons/DownloadSimple";
import { DropIcon as Drop } from "@phosphor-icons/react/dist/icons/Drop";
import { EggIcon as Egg } from "@phosphor-icons/react/dist/icons/Egg";
import { FireIcon as Fire } from "@phosphor-icons/react/dist/icons/Fire";
import { HeartIcon as Heart } from "@phosphor-icons/react/dist/icons/Heart";
import { MoonStarsIcon as MoonStars } from "@phosphor-icons/react/dist/icons/MoonStars";
import { PawPrintIcon as PawPrint } from "@phosphor-icons/react/dist/icons/PawPrint";
import { PlayIcon as Play } from "@phosphor-icons/react/dist/icons/Play";
import { PlusIcon as Plus } from "@phosphor-icons/react/dist/icons/Plus";
import { ShareNetworkIcon as ShareNetwork } from "@phosphor-icons/react/dist/icons/ShareNetwork";
import { SparkleIcon as Sparkle } from "@phosphor-icons/react/dist/icons/Sparkle";
import { WarningCircleIcon as WarningCircle } from "@phosphor-icons/react/dist/icons/WarningCircle";
import { XIcon as X } from "@phosphor-icons/react/dist/icons/X";
import type { Locale } from "../../../packages/contracts/index.js";
import {
  FOOD_CATALOG,
  FOOD_KINDS,
  PET_SPECIES,
  type FoodKind,
  type MissionCadence,
  type PetMood,
  type PetShareCard,
  type PetSnapshot,
  type PetSpecies,
  type PetStage,
} from "../../../packages/contracts/pet.js";
import { useApp } from "./context.js";
import {
  adoptAdditionalPet,
  adoptPet,
  claimPetMission,
  feedPet,
  getStudyAnalytics,
  sharePetMilestone,
  streakFreeze,
  switchActivePet,
  useData,
  type DisplayError,
} from "./api.js";
import { computeAchievements } from "../../../packages/contracts/achievements.js";
import { AccessibleModal } from "./accessible-modal.js";
import { AppErrorBoundary } from "./error-boundary.js";
import { Alert, LoadState, PageHeader, ValidatedForm } from "./ui.js";
import { Pet2DStage } from "./pet-2d-stage.js";
import {
  getEvolutionVisualMeta,
  getPetAssetPaths,
  PET_SPECIES_VISUAL,
  resolvePetVisualMode,
  type PetVisualMode,
} from "./pet-assets.js";
import {
  PET_EVOLUTION_TIERS,
  computeEvolutionTier,
} from "./pet-evolution.js";

export interface ContinuousFeedDriverOptions {
  step: (kind: string) => Promise<boolean>;
  schedule: (fn: () => void, ms: number) => number;
  cancel: (id: number) => void;
  getAvailableCount: (kind: string) => number;
  intervalMs?: number;
  onStop?: () => void;
}

export interface ContinuousFeedDriver {
  start: (kind: string) => void;
  stop: () => void;
  isActive: () => boolean;
}

export function createContinuousFeedDriver(
  opts: ContinuousFeedDriverOptions,
): ContinuousFeedDriver {
  const intervalMs = Math.max(120, opts.intervalMs ?? 240);
  let active = false;
  let inFlight = false;
  let timerId: number | null = null;
  let activeKind: string | null = null;

  const clearTimer = () => {
    if (timerId !== null) {
      opts.cancel(timerId);
      timerId = null;
    }
  };

  const stop = () => {
    const wasActive = active;
    active = false;
    activeKind = null;
    clearTimer();
    if (wasActive) opts.onStop?.();
  };

  const tick = () => {
    if (!active || inFlight || !activeKind) return;
    const kind = activeKind;
    if (opts.getAvailableCount(kind) < 1) {
      stop();
      return;
    }
    inFlight = true;
    void opts
      .step(kind)
      .then((ok) => {
        inFlight = false;
        if (!active || activeKind !== kind || !ok || opts.getAvailableCount(kind) < 1) {
          stop();
          return;
        }
        clearTimer();
        timerId = opts.schedule(() => {
          timerId = null;
          tick();
        }, intervalMs);
      })
      .catch(() => {
        inFlight = false;
        stop();
      });
  };

  return {
    start: (kind: string) => {
      if (active && activeKind === kind) return;
      if (inFlight) return;
      if (opts.getAvailableCount(kind) < 1) return;
      active = true;
      activeKind = kind;
      clearTimer();
      tick();
    },
    stop,
    isActive: () => active,
  };
}

const PetCompanion3D = lazy(() =>
  import("./pet-companion-3d.js").then((m) => ({ default: m.PetCompanion3D })),
);

const COPY: Record<
  Locale,
  {
    title: string;
    subtitle: string;
    authPrompt: string;
    signIn: string;
    register: string;
    adoptHeading: string;
    adoptSubheading: string;
    chooseSpecies: string;
    nameLabel: string;
    namePlaceholder: string;
    adoptCta: string;
    adopting: string;
    hunger: string;
    mood: string;
    bondXp: string;
    maxStage: string;
    foodTray: string;
    feed: string;
    emptyBag: string;
    missionsTitle: string;
    daily: string;
    weekly: string;
    claim: string;
    claimed: string;
    inProgress: string;
    shareCta: string;
    sharing: string;
    shareModalTitle: string;
    shareModalDesc: string;
    downloadPng: string;
    copySummary: string;
    nativeShare: string;
    copiedNotice: string;
    shareCredited: string;
    shareAlreadyRecorded: string;
    species: Record<PetSpecies, { name: string; trait: string }>;
    stages: Record<PetStage, string>;
    moods: Record<PetMood, string>;
    streakDaysLabel: string;
    courseLabel: string;
    closeModal: string;
  }
> = {
  vi: {
    title: "Thú đồng hành",
    subtitle: "Học bài, nhận thức ăn, nâng cấp thú đồng hành.",
    authPrompt: "Đăng nhập để nhận nuôi và lưu tiến trình bạn đồng hành của bạn.",
    signIn: "Đăng nhập",
    register: "Tạo tài khoản",
    adoptHeading: "Chọn bạn đồng hành đầu tiên",
    adoptSubheading: "Nhận sẵn 2 Hạt Sao khởi đầu.",
    chooseSpecies: "Chọn loài đồng hành",
    nameLabel: "Tên bạn đồng hành",
    namePlaceholder: "Ví dụ: Sao Mai, Mực Xanh...",
    adoptCta: "Nhận nuôi ngay",
    adopting: "Đang nhận nuôi...",
    hunger: "Độ no",
    mood: "Tâm trạng",
    bondXp: "XP",
    maxStage: "Tối đa",
    foodTray: "Thức ăn",
    feed: "Cho ăn",
    emptyBag: "Hết",
    missionsTitle: "Nhiệm vụ",
    daily: "Hằng ngày",
    weekly: "Hằng tuần",
    claim: "Nhận quà",
    claimed: "Đã nhận",
    inProgress: "Đang tiến hành",
    shareCta: "Chia sẻ cột mốc",
    sharing: "Đang tạo thẻ...",
    shareModalTitle: "Thẻ cột mốc học tập",
    shareModalDesc: "Thẻ chỉ chứa tiến trình học tập, không lộ email hay mã định danh cá nhân.",
    downloadPng: "Tải ảnh PNG",
    copySummary: "Sao chép tóm tắt",
    nativeShare: "Chia sẻ",
    copiedNotice: "Đã sao chép thông điệp cột mốc.",
    shareCredited: "Đã ghi nhận nhiệm vụ chia sẻ hôm nay.",
    shareAlreadyRecorded: "Cột mốc hôm nay đã được lưu trước đó.",
    species: {
      astra_fox: {
        name: "Cáo Tinh Tú",
        trait: "Nhanh nhẹn, thích ôn thẻ SRS hằng ngày.",
      },
      ink_dragon: {
        name: "Rồng Mặc Ngọc",
        trait: "Yêu thư pháp, thích luyện viết mỗi ngày.",
      },
      celestial_owl: {
        name: "Cú Thiên Văn",
        trait: "Tĩnh lặng, đồng hành bền bỉ qua từng bài học.",
      },
      dark_emperor_dragon: {
        name: "Hắc Đế Long",
        trait: "Uy nghi với vảy hắc diện thạch và ánh mắt đỏ thẫm.",
      },
    },
    stages: {
      egg: "Trứng tinh tú",
      hatchling: "Non trẻ",
      scholar: "Học giả",
      guardian: "Hộ vệ",
    },
    moods: {
      thriving: "Rạng rỡ",
      content: "An vui",
      hungry: "Đang đói",
      sleepy: "Ngủ yên",
    },
    streakDaysLabel: "Chuỗi ngày",
    courseLabel: "Ngôn ngữ",
    closeModal: "Đóng",
  },
  en: {
    title: "Companion Sanctuary",
    subtitle: "Study to earn food and evolve your companion.",
    authPrompt: "Sign in to adopt a study companion and keep your mission food inventory synced.",
    signIn: "Sign in",
    register: "Create account",
    adoptHeading: "Adopt your study companion",
    adoptSubheading: "Starts with 2 Star Kibble portions.",
    chooseSpecies: "Choose species",
    nameLabel: "Companion name",
    namePlaceholder: "e.g. Nova, Inkling...",
    adoptCta: "Adopt companion",
    adopting: "Adopting...",
    hunger: "Hunger",
    mood: "Mood",
    bondXp: "XP",
    maxStage: "Max",
    foodTray: "Food",
    feed: "Feed",
    emptyBag: "Empty",
    missionsTitle: "Missions",
    daily: "Daily",
    weekly: "Weekly",
    claim: "Claim",
    claimed: "Claimed",
    inProgress: "In progress",
    shareCta: "Share milestone",
    sharing: "Creating card...",
    shareModalTitle: "Study Milestone Card",
    shareModalDesc: "Privacy-safe milestone snapshot with zero email or account identifiers.",
    downloadPng: "Download PNG",
    copySummary: "Copy summary",
    nativeShare: "Share",
    copiedNotice: "Milestone summary copied.",
    shareCredited: "Daily share mission credited.",
    shareAlreadyRecorded: "Today's milestone card was already saved.",
    species: {
      astra_fox: {
        name: "Astra Fox",
        trait: "Alert stargazer energized by daily SRS card reviews.",
      },
      ink_dragon: {
        name: "Ink Dragon",
        trait: "Calligraphy keeper thriving on writing & vocab sprints.",
      },
      celestial_owl: {
        name: "Celestial Owl",
        trait: "Quiet archivist growing through steady lesson passes.",
      },
      dark_emperor_dragon: {
        name: "Dark Emperor Dragon",
        trait: "Obsidian-scaled sovereign awakened by unbroken study discipline.",
      },
    },
    stages: {
      egg: "Star Egg",
      hatchling: "Hatchling",
      scholar: "Scholar",
      guardian: "Guardian",
    },
    moods: {
      thriving: "Thriving",
      content: "Content",
      hungry: "Hungry",
      sleepy: "Sleepy",
    },
    streakDaysLabel: "Streak",
    courseLabel: "Language",
    closeModal: "Close",
  },
  zh: {
    title: "学习伙伴",
    subtitle: "学习赢取食粮，陪伴伙伴成长。",
    authPrompt: "登录后即可领养学习伙伴并同步每日任务食粮库存。",
    signIn: "登录",
    register: "注册",
    adoptHeading: "选择你的第一位学习伙伴",
    adoptSubheading: "领养即赠 2 份星辰脆粮。",
    chooseSpecies: "选择伙伴形态",
    nameLabel: "伙伴名称",
    namePlaceholder: "例如：星岚、墨羽...",
    adoptCta: "立即领养",
    adopting: "领养中...",
    hunger: "饱腹度",
    mood: "心情",
    bondXp: "XP",
    maxStage: "满级",
    foodTray: "食粮",
    feed: "喂食",
    emptyBag: "已空",
    missionsTitle: "食粮任务",
    daily: "每日任务",
    weekly: "每周任务",
    claim: "领取",
    claimed: "已领取",
    inProgress: "进行中",
    shareCta: "分享里程碑",
    sharing: "生成卡片中...",
    shareModalTitle: "学习里程碑卡片",
    shareModalDesc: "卡片仅展示学习成果，不包含任何邮箱或个人账号信息。",
    downloadPng: "下载 PNG",
    copySummary: "复制摘要",
    nativeShare: "系统分享",
    copiedNotice: "已复制里程碑摘要。",
    shareCredited: "已记录今日分享任务进度。",
    shareAlreadyRecorded: "今日里程碑卡片已保存。",
    species: {
      astra_fox: {
        name: "星轨灵狐",
        trait: "敏捷灵动，喜欢每日记忆卡复习的节奏。",
      },
      ink_dragon: {
        name: "墨玉游龙",
        trait: "热爱书画，在词汇竞技挑战中神采奕奕。",
      },
      celestial_owl: {
        name: "星穹夜枭",
        trait: "沉稳博学，伴随每节通关课程稳步进阶。",
      },
      dark_emperor_dragon: {
        name: "暗黑帝龙",
        trait: "黑曜龙鳞与赤瞳威仪，以连续学习契约唤醒守护之力。",
      },
    },
    stages: {
      egg: "星卵",
      hatchling: "幼年期",
      scholar: "学者期",
      guardian: "守护神",
    },
    moods: {
      thriving: "精力充沛",
      content: "愉悦",
      hungry: "略微饥饿",
      sleepy: "安睡中",
    },
    streakDaysLabel: "连续学习",
    courseLabel: "学习语种",
    closeModal: "关闭",
  },
};

export type PetMissionAction =
  | { kind: "route"; route: string; label: string }
  | { kind: "share"; label: string };

const MISSION_ACTION_TABLE: Record<
  string,
  { kind: "route"; route: string; labels: Record<Locale, string> } | { kind: "share"; labels: Record<Locale, string> }
> = {
  daily_lesson_or_review: {
    kind: "route",
    route: "courses",
    labels: { vi: "Học ngay", en: "Start lesson", zh: "去学习" },
  },
  daily_writing_sprint: {
    kind: "route",
    route: "workshop",
    labels: { vi: "Vào đấu trường", en: "Open Arena", zh: "进入竞技场" },
  },
  daily_study_share: {
    kind: "share",
    labels: { vi: "Chia sẻ ngay", en: "Share now", zh: "立即分享" },
  },
  weekly_five_lessons: {
    kind: "route",
    route: "courses",
    labels: { vi: "Học tiếp", en: "Continue", zh: "继续学习" },
  },
  weekly_three_day_streak: {
    kind: "route",
    route: "srs",
    labels: { vi: "Ôn thẻ ngay", en: "Review cards", zh: "立即复习" },
  },
  weekly_share_two: {
    kind: "share",
    labels: { vi: "Chia sẻ ngay", en: "Share now", zh: "立即分享" },
  },
};

export function resolveMissionAction(missionId: string, locale: Locale): PetMissionAction {
  const entry = MISSION_ACTION_TABLE[missionId];
  if (!entry) {
    return {
      kind: "route",
      route: "courses",
      label: locale === "vi" ? "Thực hiện" : locale === "zh" ? "前往完成" : "Go now",
    };
  }
  return entry.kind === "share"
    ? { kind: "share", label: entry.labels[locale] }
    : { kind: "route", route: entry.route, label: entry.labels[locale] };
}

const SPECIES_ART_THEME: Record<
  PetSpecies,
  { shell: string; primary: string; secondary: string; highlight: string }
> = {
  astra_fox: {
    shell: "#1e3a8a",
    primary: "#2563eb",
    secondary: "#38bdf8",
    highlight: "#e0f2fe",
  },
  ink_dragon: {
    shell: "#115e59",
    primary: "#0d9488",
    secondary: "#34d399",
    highlight: "#d1fae5",
  },
  celestial_owl: {
    shell: "#1e2959",
    primary: "#3b5ccc",
    secondary: "#8aa0ff",
    highlight: "#e8eefc",
  },
  dark_emperor_dragon: {
    shell: "#140d18",
    primary: "#9f1239",
    secondary: "#f43f5e",
    highlight: "#ffe4e6",
  },
};

function PetVectorArt({
  species,
  stage,
  mood,
  size = 180,
  animatePulse = false,
  evolutionTier,
  interactive = false,
  visualMode = "2d",
}: {
  species: PetSpecies;
  stage: PetStage;
  mood: PetMood;
  size?: number;
  animatePulse?: boolean;
  evolutionTier?: number;
  interactive?: boolean;
  visualMode?: PetVisualMode;
}) {
  if (visualMode === "3d") {
    const assets = getPetAssetPaths("3d", species, stage);
    const vis = PET_SPECIES_VISUAL[species];
    const tierMeta = getEvolutionVisualMeta(evolutionTier ?? 0);
    const compact = size <= 130;
    return (
      <div
        className={`pet-storybook-2d is-mood-${mood} is-stage-${stage} ${animatePulse ? "is-pulsing" : ""} ${interactive ? "is-interactive" : ""} ${compact ? "is-compact" : ""} ${tierMeta.mythic ? "is-mythic" : ""}`}
        style={{
          width: size,
          height: size,
          ["--pet-aura" as string]: vis.aura,
          ["--pet-ring" as string]: vis.ring,
          ["--pet-rim" as string]: vis.rim,
          ["--pet-glow" as string]: vis.glow,
          ["--pet-mote" as string]: vis.mote,
          ["--pet-aura-opacity" as string]: String(tierMeta.auraOpacity),
        }}
        data-pet-species={species}
        data-pet-stage={stage}
        data-pet-mood={mood}
        data-pet-visual-mode="3d"
      >
        <div className="pet-storybook-aura" aria-hidden="true" />
        {!compact && <div className="pet-storybook-pedestal" aria-hidden="true" />}
        <div className="pet-storybook-sprite-wrap">
          <picture>
            <source srcSet={assets.webp} type="image/webp" />
            <img
              className="pet-storybook-sprite"
              src={assets.png}
              alt=""
              aria-hidden="true"
              width={size}
              height={size}
              loading="eager"
              decoding="async"
              draggable={false}
            />
          </picture>
        </div>
      </div>
    );
  }
  return (
    <Pet2DStage
      species={species}
      stage={stage}
      mood={mood}
      size={size}
      animatePulse={animatePulse}
      evolutionTier={evolutionTier}
      interactive={interactive}
    />
  );
}

function roundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function loadSharePetImage(src: string): Promise<HTMLImageElement | null> {
  if (typeof Image === "undefined") return Promise.resolve(null);
  return new Promise((resolve) => {
    const img = new Image();
    const timer = window.setTimeout(() => resolve(null), 2500);
    img.onload = () => {
      window.clearTimeout(timer);
      resolve(img);
    };
    img.onerror = () => {
      window.clearTimeout(timer);
      resolve(null);
    };
    img.src = src;
  });
}

async function renderShareCardDataUrl(
  card: PetShareCard,
  locale: Locale,
): Promise<string> {
  if (typeof document === "undefined") return "";
  const canvas = document.createElement("canvas");
  canvas.width = 920;
  canvas.height = 480;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";

  const copy = COPY[locale];
  const species = card.species ?? "astra_fox";
  const stage = card.stage ?? "egg";
  const palette = SPECIES_ART_THEME[species];

  const grad = ctx.createLinearGradient(0, 0, 920, 480);
  grad.addColorStop(0, "#080c17");
  grad.addColorStop(0.58, "#0f172a");
  grad.addColorStop(1, palette.shell);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 920, 480);

  // Subtle observatory aura glow on right emblem area
  const aura = ctx.createRadialGradient(736, 240, 20, 736, 240, 185);
  aura.addColorStop(0, palette.secondary + "44");
  aura.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = aura;
  ctx.fillRect(460, 24, 436, 432);

  // Refined double frame
  ctx.strokeStyle = palette.secondary + "66";
  ctx.lineWidth = 2;
  ctx.strokeRect(24, 24, 872, 432);
  ctx.strokeStyle = "rgba(232, 203, 133, 0.38)";
  ctx.lineWidth = 1;
  ctx.strokeRect(32, 32, 856, 416);

  // Draw real approved 3D studio portrait inside rounded-square medallion (fallback to painted emblem if offline)
  const assetPaths = getPetAssetPaths("3d", species, stage);
  const loadedPet = await loadSharePetImage(assetPaths.png);
  if (loadedPet) {
    const boxX = 622;
    const boxY = 126;
    const boxSize = 228;
    ctx.save();
    roundedRectPath(ctx, boxX, boxY, boxSize, boxSize, 28);
    ctx.clip();
    ctx.drawImage(loadedPet, boxX, boxY, boxSize, boxSize);
    ctx.restore();

    ctx.save();
    roundedRectPath(ctx, boxX, boxY, boxSize, boxSize, 28);
    ctx.strokeStyle = "rgba(232, 203, 133, 0.72)";
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.restore();
  } else {
    ctx.save();
    ctx.translate(736, 240);
    ctx.strokeStyle = "rgba(232, 203, 133, 0.65)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 96, 30, -0.32, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = palette.secondary;
    ctx.beginPath();
    ctx.ellipse(0, 0, 88, 26, 0.34, 0, Math.PI * 2);
    ctx.stroke();
    const eggGrad = ctx.createLinearGradient(-25, -55, 25, 65);
    eggGrad.addColorStop(0, palette.highlight);
    eggGrad.addColorStop(0.55, palette.primary);
    eggGrad.addColorStop(1, palette.shell);
    ctx.fillStyle = eggGrad;
    ctx.beginPath();
    ctx.ellipse(0, 0, 46, 60, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#E8CB85";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-42, 4);
    ctx.quadraticCurveTo(0, 20, 42, -2);
    ctx.stroke();
    ctx.restore();
  }

  ctx.fillStyle = palette.highlight;
  ctx.font = '700 18px "Be Vietnam Pro", "PingFang SC", system-ui, sans-serif';
  const sanctuaryEyebrow =
    locale === "vi"
      ? "THÁNH ĐƯỜNG POLYGLOT"
      : locale === "zh"
        ? "POLYGLOT 灵宠圣殿"
        : "POLYGLOT SANCTUARY";
  ctx.fillText(sanctuaryEyebrow, 58, 78);

  ctx.fillStyle = "#f8fafc";
  ctx.font = '700 42px "Lora", "Be Vietnam Pro", "PingFang SC", Georgia, serif';
  const petTitle = card.petName
    ? `${card.petName} · ${card.species ? copy.species[card.species].name : ""}`
    : copy.title;
  ctx.fillText(petTitle, 58, 146);

  ctx.fillStyle = palette.secondary;
  ctx.font = '600 22px "Be Vietnam Pro", "PingFang SC", system-ui, sans-serif';
  const stageText = card.stage ? copy.stages[card.stage] : copy.title;
  ctx.fillText(`${stageText}  •  ${card.shareDay}`, 58, 194);

  const statItems = [
    { label: copy.bondXp, value: String(card.bondXp), x: 58 },
    { label: copy.streakDaysLabel, value: String(card.streak), x: 256 },
    { label: copy.courseLabel, value: card.courseLanguage.toUpperCase(), x: 432 },
  ];
  for (const s of statItems) {
    ctx.fillStyle = "rgba(255,255,255,0.06)";
    ctx.fillRect(s.x, 260, 168, 96);
    ctx.strokeStyle = "rgba(255,255,255,0.12)";
    ctx.lineWidth = 1;
    ctx.strokeRect(s.x, 260, 168, 96);
    ctx.fillStyle = "#94a3b8";
    ctx.font = '600 15px "Be Vietnam Pro", system-ui, sans-serif';
    ctx.fillText(s.label, s.x + 18, 294);
    ctx.fillStyle = "#f8fafc";
    ctx.font = '700 28px "Be Vietnam Pro", system-ui, sans-serif';
    ctx.fillText(s.value, s.x + 18, 336);
  }

  return canvas.toDataURL("image/png");
}

function FoodIcon({ kind }: { kind: FoodKind }) {
  if (kind === "star_kibble") return <Cookie size={18} weight="duotone" />;
  if (kind === "ink_biscuit") return <Sparkle size={18} weight="duotone" />;
  return <Drop size={18} weight="duotone" />;
}

function StageIcon({ stage }: { stage: PetStage }) {
  if (stage === "egg") return <Egg size={16} weight="duotone" />;
  if (stage === "hatchling") return <PawPrint size={16} weight="duotone" />;
  if (stage === "scholar") return <BookOpen size={16} weight="duotone" />;
  return <Crown size={16} weight="duotone" />;
}

function MoodIcon({ mood }: { mood: PetMood }) {
  if (mood === "sleepy") return <MoonStars size={16} weight="duotone" />;
  if (mood === "thriving") return <Sparkle size={16} weight="duotone" />;
  return <Heart size={16} weight="duotone" />;
}

export function PetCompanionPage({
  initialSnapshot,
}: {
  initialSnapshot?: PetSnapshot;
} = {}) {
  const {
    locale,
    user,
    go,
    revision,
    presentationMode,
    activeCourseLanguage,
    streakDays,
  } = useApp();
  const petNameId = useId();
  const extraPetNameId = useId();
  const copy = COPY[locale];
  const petVisualMode = resolvePetVisualMode(presentationMode);
  const snapshotReq = useData<PetSnapshot>(user ? "/pet" : "", revision);

  const [overrideSnapshot, setOverrideSnapshot] = useState<PetSnapshot | null>(null);
  const snapshot = overrideSnapshot ?? snapshotReq.data ?? initialSnapshot ?? null;
  const snapshotRef = useRef<PetSnapshot | null>(snapshot);
  snapshotRef.current = snapshot;

  useEffect(() => {
    setOverrideSnapshot(null);
  }, [snapshotReq.data]);

  const [selectedSpecies, setSelectedSpecies] = useState<PetSpecies>("astra_fox");
  const [petName, setPetName] = useState("");
  const [cadenceTab, setCadenceTab] = useState<MissionCadence>("daily");
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [actionError, setActionError] = useState<DisplayError>("");
  const [feedPulse, setFeedPulse] = useState(0);
  const [lastFedKind, setLastFedKind] = useState<FoodKind | null>(null);
  const [holdingFoodKind, setHoldingFoodKind] = useState<FoodKind | null>(null);
  const [webglFallback, setWebglFallback] = useState(false);
  const [previewTier, setPreviewTier] = useState<number | null>(null);
  const [petReaction, setPetReaction] = useState<string | null>(null);
  const [feedNotice, setFeedNotice] = useState("");
  const [freezeState, setFreezeState] = useState<{ availableCount: number; activeToday?: boolean }>({ availableCount: 0 });
  const [freezing, setFreezing] = useState(false);
  const [adoptModalOpen, setAdoptModalOpen] = useState(false);
  const [extraSpecies, setExtraSpecies] = useState<PetSpecies>("dark_emperor_dragon");
  const [extraName, setExtraName] = useState("");
  const [adoptError, setAdoptError] = useState<DisplayError>("");
  const holdDriverRef = useRef<ContinuousFeedDriver | null>(null);
  const pointerFedRef = useRef(false);
  const holdSessionCountRef = useRef(0);

  useEffect(() => {
    const stopHold = () => {
      holdDriverRef.current?.stop();
      setHoldingFoodKind(null);
    };
    window.addEventListener("blur", stopHold);
    return () => {
      window.removeEventListener("blur", stopHold);
      holdDriverRef.current?.stop();
    };
  }, []);

  useEffect(() => {
    if (!user) return;
    const ac = new AbortController();
    getStudyAnalytics("30d", ac.signal)
      .then((res) => {
        if (!ac.signal.aborted) {
          setFreezeState({
            availableCount: res.freezeAvailable ?? 0,
            activeToday: Boolean(res.lastFreezeDay && res.lastFreezeDay === res.serverTime.slice(0, 10)),
          });
        }
      })
      .catch(() => {});
    return () => ac.abort();
  }, [user?.id, revision]);

  useEffect(() => {
    const claimable = (snapshot?.missions ?? []).filter((m) => m.claimable && !m.claimedAt).length;
    const hungry =
      snapshot?.pet &&
      (snapshot.pet.hunger < 35 ||
        snapshot.pet.warningLevel !== "none" ||
        snapshot.pet.lockState?.isLocked)
        ? 1
        : 0;
    const attention = claimable + hungry;
    try {
      (window as unknown as { __polyglotPetAttention?: number }).__polyglotPetAttention = attention;
      window.dispatchEvent(new CustomEvent("polyglot:pet-attention", { detail: { count: attention } }));
    } catch {}
  }, [snapshot?.missions, snapshot?.pet?.hunger, snapshot?.pet?.warningLevel, snapshot?.pet?.lockState?.isLocked]);

  const [shareState, setShareState] = useState<{
    card: PetShareCard;
    credited: boolean;
    dataUrl: string;
  } | null>(null);
  const [copiedNotice, setCopiedNotice] = useState("");

  const handleContextLost = useCallback(() => {
    setWebglFallback(true);
  }, []);

  const visibleMissions = useMemo(() => {
    const list = snapshot?.missions ?? [];
    return list.filter((m) => m.cadence === cadenceTab);
  }, [snapshot?.missions, cadenceTab]);

  const activeTierSpec = useMemo(() => {
    if (!snapshot?.pet) return PET_EVOLUTION_TIERS[0]!;
    return computeEvolutionTier(snapshot.pet.bondXp, snapshot.pet.stage);
  }, [snapshot?.pet?.bondXp, snapshot?.pet?.stage]);

  const displayedTierSpec = useMemo(() => {
    if (previewTier !== null) {
      return PET_EVOLUTION_TIERS[previewTier] ?? activeTierSpec;
    }
    return activeTierSpec;
  }, [previewTier, activeTierSpec]);

  if (!user) {
    return (
      <section className="pet-page">
        <PageHeader title={copy.title} description={copy.subtitle} />
        <div className="pet-stage-card" data-liquid-glass="slab">
          <p>{copy.authPrompt}</p>
          <div className="row wrap">
            <button type="button" className="primary" onClick={() => go("login")}>
              {copy.signIn}
            </button>
            <button type="button" onClick={() => go("register")}>
              {copy.register}
            </button>
          </div>
        </div>
      </section>
    );
  }

  const handleAdopt = async () => {
    if (busyAction) return;
    setActionError("");
    setBusyAction("adopt");
    try {
      const next = await adoptPet({
        species: selectedSpecies,
        petName: petName.trim(),
      });
      setOverrideSnapshot(next);
    } catch (err) {
      setActionError(err as DisplayError);
    } finally {
      setBusyAction(null);
    }
  };

  const handleAdoptAdditional = async () => {
    const trimmed = extraName.trim();
    if (
      busyAction ||
      !snapshot ||
      snapshot.pet?.lockState?.isLocked ||
      !snapshot.availableSpecies?.includes(extraSpecies) ||
      !trimmed
    ) {
      return;
    }
    setAdoptError("");
    setActionError("");
    setBusyAction("adopt-extra");
    try {
      const next = await adoptAdditionalPet({
        species: extraSpecies,
        petName: trimmed,
        setActive: true,
      });
      setOverrideSnapshot(next);
      setPreviewTier(null);
      setExtraName("");
      setAdoptModalOpen(false);
    } catch (err) {
      setAdoptError(err as DisplayError);
    } finally {
      setBusyAction(null);
    }
  };

  const handleSwitchPet = async (species: PetSpecies) => {
    if (busyAction || snapshot?.pet?.species === species) return;
    setActionError("");
    setBusyAction(`switch:${species}`);
    try {
      const next = await switchActivePet({ species });
      setOverrideSnapshot(next);
      setPreviewTier(null);
    } catch (err) {
      setActionError(err as DisplayError);
    } finally {
      setBusyAction(null);
    }
  };

  const feedSingleStep = async (foodKind: FoodKind, accumulate: boolean): Promise<boolean> => {
    const latest = snapshotRef.current;
    if (!latest || (latest.inventory?.[foodKind] ?? 0) < 1 || latest.pet?.lockState?.isLocked) {
      return false;
    }
    setActionError("");
    setBusyAction(`feed:${foodKind}`);
    try {
      const nextSnapshot = await feedPet({
        foodKind,
        requestId: crypto.randomUUID(),
      });
      snapshotRef.current = nextSnapshot;
      setOverrideSnapshot(nextSnapshot);
      setLastFedKind(foodKind);
      setFeedPulse((n) => n + 1);
      const fedCount = accumulate ? (holdSessionCountRef.current += 1) : 1;
      const spec = FOOD_CATALOG[foodKind];
      const foodLabel = spec.label[locale];
      const hungerGain = spec.hungerDelta * fedCount;
      const xpGain = spec.bondXpDelta * fedCount;
      setFeedNotice(
        locale === "vi"
          ? `Đã cho ăn ${foodLabel}${fedCount > 1 ? ` ×${fedCount}` : ""}: +${hungerGain} độ no, +${xpGain} XP.`
          : locale === "zh"
            ? `已喂食 ${foodLabel}${fedCount > 1 ? ` ×${fedCount}` : ""}：+${hungerGain} 饱腹度，+${xpGain} XP。`
            : `Fed ${foodLabel}${fedCount > 1 ? ` ×${fedCount}` : ""}: +${hungerGain} hunger, +${xpGain} XP.`,
      );
      return true;
    } catch (err) {
      setActionError(err as DisplayError);
      return false;
    } finally {
      setBusyAction(null);
    }
  };

  const stopContinuousFeed = () => {
    holdDriverRef.current?.stop();
    setHoldingFoodKind(null);
  };

  const startContinuousFeed = (foodKind: FoodKind) => {
    if (busyAction && !holdingFoodKind) return;
    const latest = snapshotRef.current;
    if (!latest || (latest.inventory?.[foodKind] ?? 0) < 1 || latest.pet?.lockState?.isLocked) {
      return;
    }
    holdDriverRef.current?.stop();
    holdSessionCountRef.current = 0;
    setHoldingFoodKind(foodKind);
    const driver = createContinuousFeedDriver({
      step: (kind) => feedSingleStep(kind as FoodKind, true),
      schedule: (fn, ms) => window.setTimeout(fn, ms),
      cancel: (id) => window.clearTimeout(id),
      getAvailableCount: (kind) => {
        const cur = snapshotRef.current;
        if (!cur || cur.pet?.lockState?.isLocked) return 0;
        return cur.inventory?.[kind as FoodKind] ?? 0;
      },
      intervalMs: 240,
      onStop: () => setHoldingFoodKind(null),
    });
    holdDriverRef.current = driver;
    driver.start(foodKind);
  };

  const handleFeed = async (foodKind: FoodKind, count = 1) => {
    if (count === 1 && pointerFedRef.current) {
      pointerFedRef.current = false;
      return;
    }
    if (busyAction) return;
    holdSessionCountRef.current = 0;
    const loops = Math.min(3, Math.max(1, count));
    for (let i = 0; i < loops; i++) {
      const ok = await feedSingleStep(foodKind, loops > 1);
      if (!ok) break;
    }
  };

  const handleUseStreakFreeze = async () => {
    if (freezing || freezeState.availableCount < 1 || freezeState.activeToday) return;
    setFreezing(true);
    setActionError("");
    try {
      const res = await streakFreeze("use");
      setFreezeState({ availableCount: res.availableCount, activeToday: res.activeToday });
    } catch (err) {
      setActionError(err as DisplayError);
    } finally {
      setFreezing(false);
    }
  };

  const triggerPetInteraction = (reactionLabel: string) => {
    setFeedPulse((n) => n + 1);
    setPetReaction(reactionLabel);
  };

  const handleClaim = async (missionId: string, periodKey: string) => {
    if (busyAction) return;
    setActionError("");
    setBusyAction(`claim:${missionId}`);
    try {
      const next = await claimPetMission({
        missionId,
        periodKey,
        requestId: crypto.randomUUID(),
      });
      setOverrideSnapshot(next);
    } catch (err) {
      setActionError(err as DisplayError);
    } finally {
      setBusyAction(null);
    }
  };

  const handleShare = async () => {
    if (busyAction) return;
    setActionError("");
    setCopiedNotice("");
    setBusyAction("share");
    try {
      const res = await sharePetMilestone({
        courseLanguage: activeCourseLanguage || "en",
        streakDays: streakDays ?? 0,
      });
      setOverrideSnapshot(res.snapshot);
      const dataUrl = await renderShareCardDataUrl(res.shareCard, locale);
      setShareState({ card: res.shareCard, credited: res.credited, dataUrl });
    } catch (err) {
      setActionError(err as DisplayError);
    } finally {
      setBusyAction(null);
    }
  };

  const handleCopySummary = async () => {
    if (!shareState) return;
    const card = shareState.card;
    const text = [
      card.petName ? `${card.petName} (${card.species ?? ""})` : copy.title,
      `${copy.bondXp}: ${card.bondXp}`,
      `${copy.streakDaysLabel}: ${card.streak}`,
      `${copy.courseLabel}: ${card.courseLanguage.toUpperCase()}`,
    ].join(" | ");
    try {
      await navigator.clipboard?.writeText(text);
      setCopiedNotice(copy.copiedNotice);
    } catch {
      setCopiedNotice(text);
    }
  };

  const handleNativeShare = async () => {
    if (!shareState || typeof navigator === "undefined" || !("share" in navigator)) {
      await handleCopySummary();
      return;
    }
    const card = shareState.card;
    try {
      await navigator.share({
        title: copy.shareModalTitle,
        text: `${card.petName ?? copy.title} — ${copy.bondXp} ${card.bondXp} | ${copy.streakDaysLabel} ${card.streak}`,
      });
    } catch {
      await handleCopySummary();
    }
  };

  return (
    <section className="pet-page">
      <PageHeader title={copy.title} description={copy.subtitle} />
      <LoadState loading={snapshotReq.loading && !snapshot} error={snapshotReq.error} />
      <Alert>{actionError}</Alert>

      {snapshot && !snapshot.adopted && (
        <div className="pet-adopt-panel">
          <div className="pet-adopt-header">
            <h2>{copy.adoptHeading}</h2>
            <p className="muted">{copy.adoptSubheading}</p>
          </div>
          <ValidatedForm onSubmit={handleAdopt}>
            <div
              className="pet-species-grid"
              role="radiogroup"
              aria-label={copy.chooseSpecies}
            >
              {PET_SPECIES.map((sp) => {
                const active = selectedSpecies === sp;
                return (
                  <button
                    key={sp}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    data-species={sp}
                    className={`pet-species-option ${active ? "is-selected" : ""}`}
                    onClick={() => setSelectedSpecies(sp)}
                  >
                    <PetVectorArt
                      species={sp}
                      stage="hatchling"
                      mood="thriving"
                      size={96}
                      visualMode={petVisualMode}
                    />
                    <div className="pet-species-meta">
                      <strong>{copy.species[sp].name}</strong>
                      <span>{copy.species[sp].trait}</span>
                    </div>
                    {active && (
                      <span className="pet-selected-mark" aria-hidden="true">
                        <Check size={16} weight="bold" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="pet-adopt-form-row">
              <label className="pet-name-field" htmlFor={petNameId}>
                <span>{copy.nameLabel}</span>
                <input
                  id={petNameId}
                  name="petName"
                  type="text"
                  required
                  minLength={1}
                  maxLength={32}
                  value={petName}
                  onChange={(e) => setPetName(e.target.value)}
                  placeholder={copy.namePlaceholder}
                />
              </label>
              <button
                type="submit"
                className="primary"
                disabled={busyAction === "adopt"}
              >
                <PawPrint size={18} weight="fill" />
                <span>{busyAction === "adopt" ? copy.adopting : copy.adoptCta}</span>
              </button>
            </div>
          </ValidatedForm>
        </div>
      )}

      {snapshot?.adopted && snapshot.pet && (
        <>
          {((snapshot.pets && snapshot.pets.length > 0) ||
            (snapshot.availableSpecies && snapshot.availableSpecies.length > 0)) && (
            <div
              className="pet-roster-strip"
              role="region"
              aria-label={locale === "vi" ? "Bộ sưu tập thú đồng hành" : locale === "zh" ? "学习伙伴切换栏" : "Companion Collection"}
              data-testid="pet-roster-strip"
            >
              {(snapshot.pets ?? [snapshot.pet]).map((item) => {
                const isCurrent = item.species === snapshot.pet!.species;
                const hasWarn = item.warningLevel !== "none";
                return (
                  <button
                    key={item.id ?? item.species}
                    type="button"
                    className={`pet-roster-chip ${isCurrent ? "is-active" : ""} ${hasWarn ? `is-warn-${item.warningLevel}` : ""}`}
                    aria-pressed={isCurrent}
                    disabled={busyAction !== null}
                    onClick={() => void handleSwitchPet(item.species)}
                    data-testid={`pet-switch-${item.species}`}
                  >
                    <span className="pet-roster-name">{item.petName}</span>
                    <span className="pet-roster-species">{copy.species[item.species].name}</span>
                    {hasWarn && (
                      <WarningCircle
                        size={14}
                        weight="fill"
                        className="pet-roster-warn-icon"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                );
              })}
              <button
                type="button"
                className={`pet-roster-add-btn ${(snapshot.availableSpecies?.length ?? 0) === 0 ? "is-complete" : ""}`}
                data-testid="pet-adopt-more-btn"
                aria-label={locale === "vi" ? "Nhận thêm thú đồng hành" : locale === "zh" ? "领养新伙伴" : "Adopt another companion"}
                title={locale === "vi" ? "Nhận thêm thú đồng hành" : locale === "zh" ? "领养新伙伴" : "Adopt another companion"}
                onClick={() => {
                  setAdoptError("");
                  setExtraName("");
                  const firstAvail = snapshot.availableSpecies?.[0];
                  if (firstAvail) setExtraSpecies(firstAvail);
                  setAdoptModalOpen(true);
                }}
              >
                <Plus size={18} weight="bold" aria-hidden="true" />
              </button>
            </div>
          )}

          {snapshot.pet.warningLevel !== "none" && !snapshot.pet.lockState?.isLocked && (
            <div
              className={`pet-warning-banner is-${snapshot.pet.warningLevel}`}
              role="status"
              data-testid="pet-warning-banner"
            >
              <WarningCircle size={18} weight="fill" aria-hidden="true" />
              <span>
                {snapshot.pet.warningLevel === "critical"
                  ? locale === "vi"
                    ? "Bạn đồng hành đang buồn ngủ và nhớ bạn. Cho ăn hoặc học 1 bài để bạn ấy tỉnh táo nhé!"
                    : locale === "zh"
                      ? "学习伙伴有些犯困想你了，喂点食粮或完成一节课就能恢复活力！"
                      : "Your companion is getting sleepy and misses you. Feed or study a lesson to keep them energized!"
                  : locale === "vi"
                    ? "Nhắc nhẹ: Độ no hoặc gắn kết đang giảm nhẹ. Cho ăn hoặc học 1 bài để giữ phong độ nhé."
                    : locale === "zh"
                      ? "贴心提醒：饱腹或亲密度略有下降，喂食或学习即可恢复元气。"
                      : "Gentle nudge: Hunger or affinity dipped a little. Feed or study today to stay thriving."}
              </span>
            </div>
          )}

          {snapshot.pet.lockState?.isLocked && (
            <div
              className="pet-lock-recovery-card"
              role="region"
              aria-label={locale === "vi" ? "Đánh thức bạn đồng hành đang ngủ đông" : locale === "zh" ? "唤醒休眠中的学习伙伴" : "Wake Hibernating Companion"}
              data-testid="pet-lock-recovery-card"
            >
              <div className="pet-lock-head">
                <span className="pet-lock-badge">
                  <MoonStars size={16} weight="fill" aria-hidden="true" />
                  <strong>
                    {locale === "vi"
                      ? "Thú đồng hành đang ngủ đông nghỉ ngơi"
                      : locale === "zh"
                        ? "学习伙伴正在休眠小憩"
                        : "Companion Resting in Hibernation"}
                  </strong>
                </span>
                <span className="pet-lock-timer" data-testid="pet-lock-remaining">
                  {locale === "vi"
                    ? `Học ${snapshot.pet.lockState.recoveryStreakTarget} ngày để đánh thức bạn ấy nhé`
                    : locale === "zh"
                      ? `连续学习 ${snapshot.pet.lockState.recoveryStreakTarget} 天即可唤醒它`
                      : `Study ${snapshot.pet.lockState.recoveryStreakTarget} days to wake them up`}
                </span>
              </div>
              <div className="pet-lock-streak-row">
                <span>
                  <Fire size={15} weight="fill" aria-hidden="true" />
                  {locale === "vi"
                    ? `Tiến độ đánh thức: ${snapshot.pet.lockState.recoveryStreakDays} / ${snapshot.pet.lockState.recoveryStreakTarget} ngày học liên tiếp`
                    : locale === "zh"
                      ? `唤醒进度：${snapshot.pet.lockState.recoveryStreakDays} / ${snapshot.pet.lockState.recoveryStreakTarget} 天连续学习`
                      : `Wake-up progress: ${snapshot.pet.lockState.recoveryStreakDays} / ${snapshot.pet.lockState.recoveryStreakTarget} consecutive days`}
                </span>
              </div>
              <progress
                className="polyglot-boot-progress"
                value={snapshot.pet.lockState.recoveryStreakDays}
                max={snapshot.pet.lockState.recoveryStreakTarget}
                aria-label="3-day hibernation wake-up progress"
              />
              <button
                type="button"
                className="primary pet-lock-cta"
                onClick={() => go("courses")}
                data-testid="pet-lock-study-cta"
              >
                <span>
                  {locale === "vi"
                    ? "Học bài hôm nay để đánh thức"
                    : locale === "zh"
                      ? "开始今日学习唤醒伙伴"
                      : "Study Today to Wake Up"}
                </span>
                <ArrowRight size={16} weight="bold" aria-hidden="true" />
              </button>
            </div>
          )}

          <div className="pet-stage-card pet-sanctuary-stage">
            <div className="pet-visual-col">
              <div className="pet-visual-frame">
                {presentationMode === "cinematic" && !webglFallback ? (
                  <AppErrorBoundary locale={locale} resetKey={snapshot.pet.species} inline label="pet-3d">
                    <Suspense
                      fallback={
                        <PetVectorArt
                          species={snapshot.pet.species}
                          stage={displayedTierSpec.baseStage}
                          mood={snapshot.pet.mood}
                          evolutionTier={displayedTierSpec.tierIndex}
                          size={268}
                          animatePulse={feedPulse > 0}
                          interactive
                          visualMode={petVisualMode}
                        />
                      }
                    >
                      <PetCompanion3D
                        species={snapshot.pet.species}
                        stage={displayedTierSpec.baseStage}
                        mood={snapshot.pet.mood}
                        evolutionTier={displayedTierSpec.tierIndex}
                        feedPulse={feedPulse}
                        lastFedKind={lastFedKind}
                        locale={locale}
                        ariaLabel={`${snapshot.pet.petName} — ${copy.species[snapshot.pet.species].name}`}
                        onContextLost={handleContextLost}
                      />
                    </Suspense>
                  </AppErrorBoundary>
                ) : (
                  <PetVectorArt
                    species={snapshot.pet.species}
                    stage={displayedTierSpec.baseStage}
                    mood={snapshot.pet.mood}
                    evolutionTier={displayedTierSpec.tierIndex}
                    size={276}
                    animatePulse={feedPulse > 0}
                    interactive
                    visualMode={petVisualMode}
                  />
                )}
                {presentationMode === "cinematic" && webglFallback && (
                  <button
                    type="button"
                    className="pet-btn-compact"
                    onClick={() => setWebglFallback(false)}
                    data-testid="pet-retry-3d-btn"
                  >
                    {locale === "vi" ? "Thử lại 3D" : locale === "zh" ? "重试 3D" : "Retry 3D"}
                  </button>
                )}
                {(presentationMode !== "cinematic" || webglFallback) && (
                  <div className="pet-2d-interactive-bar" role="toolbar" aria-label={snapshot.pet.petName}>
                    <button
                      type="button"
                      className="pet-3d-action-btn"
                      aria-label={locale === "vi" ? "Vuốt ve" : locale === "zh" ? "抚摸" : "Pet"}
                      title={locale === "vi" ? "Vuốt ve" : locale === "zh" ? "抚摸" : "Pet"}
                      onClick={() => triggerPetInteraction(locale === "vi" ? "♥ Rất thích được vuốt ve!" : locale === "zh" ? "♥ 很喜欢你的抚摸！" : "♥ Loves head pats!")}
                    >
                      <Heart size={18} weight="duotone" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      className="pet-3d-action-btn"
                      aria-label={locale === "vi" ? "Cổ vũ" : locale === "zh" ? "加油" : "Cheer"}
                      title={locale === "vi" ? "Cổ vũ" : locale === "zh" ? "加油" : "Cheer"}
                      onClick={() => triggerPetInteraction(locale === "vi" ? "★ Đầy năng lượng!" : locale === "zh" ? "★ 充满干劲！" : "★ Feeling pumped!")}
                    >
                      <Sparkle size={18} weight="duotone" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      className="pet-3d-action-btn"
                      aria-label={locale === "vi" ? "Chơi đùa" : locale === "zh" ? "玩耍" : "Play"}
                      title={locale === "vi" ? "Chơi đùa" : locale === "zh" ? "玩耍" : "Play"}
                      onClick={() => triggerPetInteraction(locale === "vi" ? "♪ Vui đùa cùng bạn!" : locale === "zh" ? "♪ 开心玩耍中！" : "♪ Playful sparkles!")}
                    >
                      <Play size={18} weight="fill" aria-hidden="true" />
                    </button>
                  </div>
                )}
                {petReaction && (
                  <div role="status" className="badge" data-testid="pet-reaction-pill" style={{ marginTop: "6px" }}>
                    {petReaction}
                  </div>
                )}
              </div>
              <div className="pet-stage-pills" aria-live="polite">
                <span className="badge" data-testid="pet-evolution-badge" title={displayedTierSpec.labels[locale]}>
                  <StageIcon stage={displayedTierSpec.baseStage} />
                  <span>
                    {locale === "vi"
                      ? `Cấp ${displayedTierSpec.tierNumber}`
                      : locale === "zh"
                        ? `${displayedTierSpec.tierNumber}级`
                        : `Lv ${displayedTierSpec.tierNumber}`}
                  </span>
                </span>
                {previewTier !== null && previewTier > activeTierSpec.tierIndex && (
                  <button
                    type="button"
                    className="badge"
                    data-testid="pet-locked-preview-banner"
                    onClick={() => setPreviewTier(null)}
                  >
                    {locale === "vi" ? `Xem trước cấp ${displayedTierSpec.tierNumber} (Khóa)` : locale === "zh" ? `预览第 ${displayedTierSpec.tierNumber} 阶（未解锁）` : `Previewing Locked Tier ${displayedTierSpec.tierNumber}`} ×
                  </button>
                )}
                <span className="badge">
                  <MoodIcon mood={snapshot.pet.mood} />
                  <span>{copy.moods[snapshot.pet.mood]}</span>
                </span>
                {typeof snapshot.rosterBonusMultiplier === "number" && (
                  <span
                    className="badge"
                    data-testid="pet-roster-bonus-badge"
                    title={
                      locale === "vi"
                        ? "Thưởng đội hình: nhân quà nhiệm vụ, XP và chia sẻ 40% độ no cho bạn đang nghỉ"
                        : locale === "zh"
                          ? "伙伴队列加成：任务食粮与经验倍率，喂食时休息伙伴共享 40% 营养"
                          : "Roster Bonus: scales mission food & XP rewards and shares 40% feeding nutrition with resting pets"
                    }
                  >
                    <Sparkle size={14} weight="fill" aria-hidden="true" />
                    <span>
                      {locale === "vi"
                        ? `Thưởng đội hình ×${snapshot.rosterBonusMultiplier.toFixed(1)}`
                        : locale === "zh"
                          ? `队列加成 ×${snapshot.rosterBonusMultiplier.toFixed(1)}`
                          : `Roster ×${snapshot.rosterBonusMultiplier.toFixed(1)}`}
                    </span>
                  </span>
                )}
              </div>
              {/* 9-Tier Evolution Ladder (shows progression up to 4,500 XP Mythic Avatar) */}
              <div className="pet-evolution-ladder" role="group" aria-label={locale === "vi" ? "Lộ trình 9 cấp tiến hóa" : locale === "zh" ? "九阶进化路线" : "9-Tier Evolution Roadmap"}>
                {PET_EVOLUTION_TIERS.map((tierSpec) => {
                  const unlocked = snapshot.pet!.bondXp >= tierSpec.minXp || tierSpec.tierIndex <= activeTierSpec.tierIndex;
                  const active = displayedTierSpec.tierIndex === tierSpec.tierIndex;
                  return (
                    <button
                      key={tierSpec.tierIndex}
                      type="button"
                      className={`pet-evo-node ${active ? "is-active" : unlocked ? "is-unlocked" : "is-locked"}`}
                      onClick={() => setPreviewTier(tierSpec.tierIndex === activeTierSpec.tierIndex ? null : tierSpec.tierIndex)}
                      aria-label={`${tierSpec.labels[locale]} (${tierSpec.minXp} XP)${unlocked ? "" : " — preview"}`}
                      title={`${tierSpec.labels[locale]} (${tierSpec.minXp} XP)`}
                    >
                      <span>{tierSpec.tierNumber}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pet-controls-col">
              <div className="pet-identity-row">
                <div>
                  <h2>{snapshot.pet.petName}</h2>
                  <p className="muted">
                    {copy.species[snapshot.pet.species].name}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={busyAction === "share"}
                  onClick={handleShare}
                  data-testid="pet-share-btn"
                  aria-label={busyAction === "share" ? copy.sharing : copy.shareCta}
                  title={busyAction === "share" ? copy.sharing : copy.shareCta}
                >
                  <ShareNetwork size={18} weight="bold" aria-hidden="true" />
                </button>
              </div>

              <div className="pet-vitals-bars">
                <div className="pet-vital-row">
                  <div className="pet-vital-labels">
                    <span>{copy.hunger}</span>
                    <strong>{snapshot.pet.hunger}%</strong>
                  </div>
                  <div
                    className="pet-progress-track"
                    role="progressbar"
                    aria-label={copy.hunger}
                    aria-valuenow={snapshot.pet.hunger}
                    aria-valuemin={0}
                    aria-valuemax={100}
                  >
                    <div
                      className="pet-progress-fill is-hunger"
                      style={{ width: `${snapshot.pet.hunger}%` }}
                    />
                  </div>
                </div>

                <div className="pet-vital-row">
                  <div className="pet-vital-labels">
                    <span>{copy.mood}</span>
                    <strong>{snapshot.pet.moodScore}%</strong>
                  </div>
                  <div
                    className="pet-progress-track"
                    role="progressbar"
                    aria-label={copy.mood}
                    aria-valuenow={snapshot.pet.moodScore}
                    aria-valuemin={0}
                    aria-valuemax={100}
                  >
                    <div
                      className="pet-progress-fill is-mood"
                      style={{ width: `${snapshot.pet.moodScore}%` }}
                    />
                  </div>
                </div>

                <div className="pet-vital-row">
                  <div className="pet-vital-labels">
                    <span>{locale === "vi" ? "Gắn kết" : locale === "zh" ? "亲密度" : "Affinity"}</span>
                    <strong data-testid="pet-affinity-value">{snapshot.pet.affinity ?? 85}%</strong>
                  </div>
                  <div
                    className="pet-progress-track"
                    role="progressbar"
                    aria-label={locale === "vi" ? "Gắn kết" : locale === "zh" ? "亲密度" : "Affinity"}
                    aria-valuenow={snapshot.pet.affinity ?? 85}
                    aria-valuemin={0}
                    aria-valuemax={100}
                  >
                    <div
                      className={`pet-progress-fill is-affinity ${snapshot.pet.warningLevel !== "none" ? `is-warn-${snapshot.pet.warningLevel}` : ""}`}
                      style={{ width: `${snapshot.pet.affinity ?? 85}%` }}
                    />
                  </div>
                </div>

                <div className="pet-vital-row">
                  <div className="pet-vital-labels">
                    <span>{copy.bondXp}</span>
                    <strong>
                      {activeTierSpec.nextTierXp
                        ? `${snapshot.pet.bondXp} / ${activeTierSpec.nextTierXp} XP (${activeTierSpec.tierNumber}/9)`
                        : `${snapshot.pet.bondXp} XP · ${copy.maxStage}`}
                    </strong>
                  </div>
                  <div
                    className="pet-progress-track"
                    role="progressbar"
                    aria-label={copy.bondXp}
                    aria-valuenow={snapshot.pet.bondXp}
                    aria-valuemin={0}
                    aria-valuemax={activeTierSpec.nextTierXp ?? Math.max(snapshot.pet.bondXp, 1)}
                  >
                    <div
                      className="pet-progress-fill is-bond"
                      style={{
                        width: `${
                          activeTierSpec.nextTierXp
                            ? Math.min(100, Math.round((snapshot.pet.bondXp / activeTierSpec.nextTierXp) * 100))
                            : 100
                        }%`,
                      }}
                    />
                  </div>
                </div>
              </div>

              <div className="pet-food-section">
                <h3>{copy.foodTray}</h3>
                <div className="pet-food-tray">
                  {FOOD_KINDS.map((kind) => {
                    const spec = FOOD_CATALOG[kind];
                    const qty = snapshot.inventory[kind] ?? 0;
                    const busy = busyAction === `feed:${kind}`;
                    const holding = holdingFoodKind === kind;
                    const disabled =
                      qty < 1 ||
                      (busyAction !== null && !holding) ||
                      Boolean(snapshot.pet?.lockState?.isLocked);
                    return (
                      <button
                        key={kind}
                        type="button"
                        className={`pet-food-btn ${holding ? "is-holding" : ""}`}
                        disabled={disabled}
                        onPointerDown={(e) => {
                          if (e.button !== 0 || disabled) return;
                          pointerFedRef.current = true;
                          startContinuousFeed(kind);
                        }}
                        onPointerUp={stopContinuousFeed}
                        onPointerLeave={stopContinuousFeed}
                        onPointerCancel={stopContinuousFeed}
                        onClick={() => handleFeed(kind)}
                        data-testid={`feed-${kind}`}
                      >
                        <div className="pet-food-top">
                          <FoodIcon kind={kind} />
                          <span className="pet-food-qty">×{qty}</span>
                        </div>
                        <strong>{spec.label[locale]}</strong>
                        <span className="pet-food-stats">
                          +{spec.hungerDelta} · +{spec.bondXpDelta} XP
                        </span>
                        <span
                          className={`pet-food-action ${qty > 0 ? "is-available" : "is-empty"}`}
                        >
                          {busy ? "..." : qty > 0 ? copy.feed : copy.emptyBag}
                        </span>
                      </button>
                    );
                  })}
                </div>
                {feedNotice && (
                  <p
                    className="pet-feed-feedback"
                    role="status"
                    aria-live="polite"
                    data-testid="pet-feed-feedback"
                  >
                    {feedNotice}
                  </p>
                )}
                <div className="pet-food-extras-row">
                  {FOOD_KINDS.filter((k) => (snapshot.inventory[k] ?? 0) >= 3).map((k) => (
                    <button
                      key={`x3-${k}`}
                      type="button"
                      data-testid={`feed-${k}-x3`}
                      className="mini-pill"
                      disabled={
                        busyAction !== null ||
                        Boolean(snapshot.pet?.lockState?.isLocked)
                      }
                      onClick={() => void handleFeed(k, 3)}
                    >
                      ×3 {FOOD_CATALOG[k].label[locale]}
                    </button>
                  ))}
                  <div
                    className="pet-streak-shield-row"
                    data-testid="pet-streak-shield-card"
                  >
                    <span>
                      {locale === "vi"
                        ? `Khiên giữ chuỗi: ${freezeState.availableCount}`
                        : locale === "zh"
                          ? `连胜保护盾：${freezeState.availableCount}`
                          : `Streak Shields: ${freezeState.availableCount}`}
                    </span>
                    <button
                      type="button"
                      data-testid="pet-streak-freeze-btn"
                      className="mini-pill"
                      disabled={freezing || freezeState.availableCount < 1 || freezeState.activeToday}
                      onClick={() => void handleUseStreakFreeze()}
                    >
                      {freezeState.activeToday
                        ? locale === "vi" ? "Đã bảo vệ hôm nay" : locale === "zh" ? "今日已保护" : "Active today"
                        : locale === "vi" ? "Dùng khiên" : locale === "zh" ? "启用保护" : "Protect Streak"}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <section className="pet-missions-section">
            <div className="pet-missions-header">
              <h2>{copy.missionsTitle}</h2>
              <div className="pet-cadence-tabs" role="tablist">
                {(["daily", "weekly"] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    role="tab"
                    aria-selected={cadenceTab === tab}
                    className={`pet-cadence-tab ${cadenceTab === tab ? "is-active" : ""}`}
                    onClick={() => setCadenceTab(tab)}
                  >
                    {copy[tab]}
                  </button>
                ))}
              </div>
            </div>

            <div className="pet-missions-grid">
              {visibleMissions.map((mission) => {
                const pct = Math.min(
                  100,
                  Math.round((mission.progress / Math.max(mission.target, 1)) * 100),
                );
                const claiming = busyAction === `claim:${mission.id}`;
                return (
                  <article
                    key={mission.id}
                    className="pet-mission-card"
                    data-liquid-glass="card"
                  >
                    <div className="pet-mission-head">
                      <h3>{mission.title[locale]}</h3>
                      <span className="pet-mission-counter">
                        {Math.min(mission.progress, mission.target)}/{mission.target}
                      </span>
                    </div>
                    <p className="muted">{mission.description[locale]}</p>

                    <div className="pet-progress-track">
                      <div className="pet-progress-fill is-bond" style={{ width: `${pct}%` }} />
                    </div>

                    <div className="pet-mission-footer">
                      <div className="pet-mission-rewards">
                        {mission.rewards.map((r) => (
                          <span key={r.foodKind} className="badge">
                            <FoodIcon kind={r.foodKind} />
                            <span>
                              +{r.quantity} {FOOD_CATALOG[r.foodKind].label[locale]}
                            </span>
                          </span>
                        ))}
                      </div>

                      {mission.claimedAt ? (
                        <span className="pet-claimed-badge">
                          <Check size={14} weight="bold" />
                          <span>{copy.claimed}</span>
                        </span>
                      ) : mission.claimable ? (
                        <button
                          type="button"
                          className="primary pet-btn-compact"
                          disabled={
                        busyAction !== null ||
                        Boolean(snapshot.pet?.lockState?.isLocked)
                      }
                          onClick={() => handleClaim(mission.id, mission.periodKey)}
                          data-testid={`claim-${mission.id}`}
                        >
                          {claiming ? "..." : copy.claim}
                        </button>
                      ) : (
                        (() => {
                          const action = resolveMissionAction(mission.id, locale);
                          return (
                            <button
                              type="button"
                              className="pet-mission-action-btn pet-btn-compact"
                              disabled={busyAction !== null}
                              onClick={() =>
                                action.kind === "share"
                                  ? void handleShare()
                                  : go(action.route)
                              }
                              data-testid={`mission-action-${mission.id}`}
                            >
                              <span>{action.label}</span>
                              {action.kind === "share" ? (
                                <ShareNetwork size={13} weight="bold" aria-hidden="true" />
                              ) : (
                                <ArrowRight size={13} weight="bold" aria-hidden="true" />
                              )}
                            </button>
                          );
                        })()
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

          <section className="card pet-achievements-strip" data-testid="pet-achievements-strip" style={{ display: "grid", gap: "10px" }}>
            <h2 style={{ margin: 0, fontSize: "1.05rem" }}>
              {locale === "vi" ? "Huy hiệu thành tích" : locale === "zh" ? "学习成就徽章" : "Achievement Badges"}
            </h2>
            <div className="pet-achievements-grid" data-testid="pet-achievements-grid">
              {computeAchievements({
                completedLessons: snapshot.pet.stage === "guardian" ? 10 : snapshot.pet.stage === "scholar" ? 5 : snapshot.pet.stage === "hatchling" ? 2 : 0,
                studySessions: snapshot.missions.filter((m) => m.claimedAt).length,
                streak: streakDays ?? 0,
                miniQuizPasses: 0,
                petBondXp: snapshot.pet.bondXp,
              }).map((ach) => (
                <div
                  key={ach.id}
                  className="pet-achievement-row"
                  style={{ opacity: ach.unlocked ? 1 : 0.65 }}
                >
                  <strong>{ach.unlocked ? "★ " : ""}{ach.title[locale]}</strong>
                  <small className="muted">{ach.description[locale]}</small>
                  <small>{ach.progress}/{ach.target}</small>
                </div>
              ))}
            </div>
          </section>
        </>
      )}

      <AccessibleModal
        open={adoptModalOpen}
        onClose={() => setAdoptModalOpen(false)}
        label={locale === "vi" ? "Nhận thêm thú đồng hành" : locale === "zh" ? "领养新伙伴" : "Adopt Another Companion"}
        modal3d={presentationMode === "cinematic"}
        dialogClassName="modal-panel pet-adopt-modal-panel"
        dataTestId="pet-adopt-more-modal"
      >
        {(() => {
          const ownedPets = snapshot?.pets ?? (snapshot?.pet ? [snapshot.pet] : []);
          const ownedBySpecies = new Map(ownedPets.map((p) => [p.species, p]));
          const available = snapshot?.availableSpecies ?? [];
          const activeLocked = Boolean(snapshot?.pet?.lockState?.isLocked);
          const allOwned = available.length === 0;
          const canAdopt = !allOwned && !activeLocked;
          const ownedLabel = locale === "vi" ? "Đã sở hữu" : locale === "zh" ? "已拥有" : "Owned";
          const availLabel = locale === "vi" ? "Có thể nhận" : locale === "zh" ? "可领养" : "Available";
          const lockedLabel = locale === "vi" ? "Ngủ đông" : locale === "zh" ? "休眠中" : "Hibernating";
          const lockHint =
            locale === "vi"
              ? "Học 3 ngày liên tiếp để đánh thức"
              : locale === "zh"
                ? "连续学习3天即可唤醒"
                : "Study 3 days to wake up";
          const submitLabel = locale === "vi" ? "Nhận nuôi" : locale === "zh" ? "领养" : "Adopt";
          return (
            <div className="pet-share-modal-body pet-adopt-modal-body">
              <div className="pet-share-modal-header">
                <div className="pet-adopt-modal-title-group">
                  <h3>
                    {locale === "vi" ? "Nhận thêm thú đồng hành" : locale === "zh" ? "领养新伙伴" : "Adopt Another Companion"}
                  </h3>
                  <span className="pet-adopt-count-pill" data-testid="adopt-collection-count">
                    {ownedBySpecies.size}/{PET_SPECIES.length}
                  </span>
                </div>
                <button
                  type="button"
                  className="pet-modal-close"
                  aria-label={copy.closeModal}
                  title={copy.closeModal}
                  onClick={() => setAdoptModalOpen(false)}
                >
                  <X size={18} weight="bold" aria-hidden="true" />
                </button>
              </div>

              <p className="pet-adopt-shared-food-hint" data-testid="pet-adopt-shared-food-hint">
                {locale === "vi"
                  ? "Kho thức ăn dùng chung cho mọi thú cưng."
                  : locale === "zh"
                    ? "所有宠物共享同一食物库存。"
                    : "Pet food is shared across all companions."}
              </p>

              {allOwned && (
                <div className="pet-adopt-status-note is-complete" role="status" data-testid="adopt-all-owned-note">
                  <Check size={16} weight="bold" aria-hidden="true" />
                  <span>
                    {locale === "vi"
                      ? `Bạn đã sưu tầm đủ ${PET_SPECIES.length}/${PET_SPECIES.length} loài linh thú.`
                      : locale === "zh"
                        ? `你已收集全部 ${PET_SPECIES.length}/${PET_SPECIES.length} 种灵兽伙伴。`
                        : `You have collected all ${PET_SPECIES.length}/${PET_SPECIES.length} companion species.`}
                  </span>
                </div>
              )}

              {!allOwned && activeLocked && (
                <div className="pet-adopt-status-note is-locked" role="status" data-testid="adopt-locked-note">
                  <MoonStars size={16} weight="fill" aria-hidden="true" />
                  <span>
                    {locale === "vi"
                      ? "Thú đồng hành hiện tại đang ngủ đông nghỉ ngơi — học 3 ngày để đánh thức bạn ấy trước khi đón thêm bạn mới nhé."
                      : locale === "zh"
                        ? "当前伙伴正在休眠小憩，连续学习3天唤醒后即可领养新伙伴。"
                        : "Your active companion is resting in hibernation — study 3 days to wake them up before adopting another."}
                  </span>
                </div>
              )}

              <Alert>{adoptError}</Alert>

              <ValidatedForm onSubmit={handleAdoptAdditional}>
                <div
                  className="pet-species-grid pet-adopt-modal-grid"
                  role="radiogroup"
                  aria-label={copy.chooseSpecies}
                >
                  {PET_SPECIES.map((sp) => {
                    const ownedPet = ownedBySpecies.get(sp);
                    const isOwned = Boolean(ownedPet);
                    const isBlocked = !isOwned && activeLocked;
                    const selectable = !isOwned && !activeLocked;
                    const active = selectable && extraSpecies === sp;
                    const portrait = getPetAssetPaths(petVisualMode, sp, "hatchling");
                    return (
                      <button
                        key={sp}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        aria-disabled={!selectable}
                        disabled={!selectable}
                        data-species={sp}
                        className={`pet-species-option pet-adopt-card ${active ? "is-selected" : ""} ${isOwned ? "is-owned" : ""} ${isBlocked ? "is-locked" : ""}`}
                        onClick={() => {
                          if (selectable) setExtraSpecies(sp);
                        }}
                        data-testid={`adopt-extra-species-${sp}`}
                      >
                        <span
                          className={`pet-adopt-badge ${isOwned ? "is-owned" : isBlocked ? "is-locked" : "is-available"}`}
                          data-testid={`adopt-status-${sp}`}
                        >
                          {isOwned ? (
                            <Check size={12} weight="bold" aria-hidden="true" />
                          ) : isBlocked ? (
                            <MoonStars size={12} weight="fill" aria-hidden="true" />
                          ) : (
                            <Sparkle size={12} weight="fill" aria-hidden="true" />
                          )}
                          <span>{isOwned ? ownedLabel : isBlocked ? lockedLabel : availLabel}</span>
                        </span>
                        <div className="pet-adopt-portrait">
                          <picture>
                            <source srcSet={portrait.webp} type="image/webp" />
                            <img
                              src={portrait.png}
                              alt={copy.species[sp].name}
                              loading="lazy"
                              width={88}
                              height={88}
                            />
                          </picture>
                        </div>
                        <div className="pet-species-meta">
                          <strong>{copy.species[sp].name}</strong>
                          <span>
                            {isOwned && ownedPet
                              ? ownedPet.petName
                              : isBlocked
                                ? lockHint
                                : copy.species[sp].trait}
                          </span>
                        </div>
                        {active && (
                          <span className="pet-selected-mark" aria-hidden="true">
                            <Check size={14} weight="bold" />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {canAdopt && (
                  <div className="pet-adopt-form-row">
                    <label className="pet-name-field" htmlFor={extraPetNameId}>
                      <span>{copy.nameLabel}</span>
                      <input
                        id={extraPetNameId}
                        name="extraPetName"
                        type="text"
                        required
                        minLength={1}
                        maxLength={32}
                        value={extraName}
                        onChange={(e) => setExtraName(e.target.value)}
                        placeholder={copy.namePlaceholder}
                        data-testid="adopt-extra-name-input"
                      />
                    </label>
                    <button
                      type="submit"
                      className="primary"
                      disabled={busyAction === "adopt-extra" || !extraName.trim()}
                      data-testid="adopt-extra-submit-btn"
                    >
                      <PawPrint size={18} weight="fill" aria-hidden="true" />
                      <span>{busyAction === "adopt-extra" ? copy.adopting : submitLabel}</span>
                    </button>
                  </div>
                )}
              </ValidatedForm>
            </div>
          );
        })()}
      </AccessibleModal>

      <AccessibleModal
        open={Boolean(shareState)}
        onClose={() => setShareState(null)}
        label={copy.shareModalTitle}
        modal3d={presentationMode === "cinematic"}
        dataTestId="pet-share-modal"
      >
        {shareState && (
          <div className="pet-share-modal-body">
            <div className="pet-share-modal-header">
              <h3>{copy.shareModalTitle}</h3>
              <button
                type="button"
                className="pet-modal-close"
                aria-label={copy.closeModal}
                title={copy.closeModal}
                onClick={() => setShareState(null)}
              >
                <X size={18} weight="bold" aria-hidden="true" />
              </button>
            </div>
            <p className="muted">
              {shareState.credited ? copy.shareCredited : copy.shareAlreadyRecorded}{" "}
              {copy.shareModalDesc}
            </p>
            {shareState.dataUrl && (
              <img
                src={shareState.dataUrl}
                alt={copy.shareModalTitle}
                className="pet-share-preview"
              />
            )}
            {copiedNotice && <p className="pet-share-notice">{copiedNotice}</p>}
            <div className="row wrap">
              {shareState.dataUrl && (
                <a
                  href={shareState.dataUrl}
                  download={`polyglot-milestone-${shareState.card.shareDay}.png`}
                  className="primary pet-action-link"
                >
                  <DownloadSimple size={16} weight="bold" />
                  <span>{copy.downloadPng}</span>
                </a>
              )}
              <button
                type="button"
                onClick={handleNativeShare}
              >
                <ShareNetwork size={16} weight="bold" />
                <span>{copy.nativeShare}</span>
              </button>
              <button
                type="button"
                onClick={handleCopySummary}
              >
                <Copy size={16} weight="bold" />
                <span>{copy.copySummary}</span>
              </button>
            </div>
          </div>
        )}
      </AccessibleModal>
    </section>
  );
}
