import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  BookOpen,
  Check,
  Cookie,
  Copy,
  Crown,
  DownloadSimple,
  Drop,
  Egg,
  Heart,
  MoonStars,
  PawPrint,
  ShareNetwork,
  Sparkle,
  X,
} from "@phosphor-icons/react";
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
  adoptPet,
  claimPetMission,
  feedPet,
  sharePetMilestone,
  useData,
  type DisplayError,
} from "./api.js";
import { AccessibleModal } from "./accessible-modal.js";
import { Alert, LoadState, PageHeader, ValidatedForm } from "./ui.js";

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
    subtitle: "Hoàn thành bài học, ôn thẻ SRS và đấu trường từ vựng để nhận thức ăn chăm sóc bạn đồng hành.",
    authPrompt: "Đăng nhập để nhận nuôi và lưu tiến trình bạn đồng hành của bạn.",
    signIn: "Đăng nhập",
    register: "Tạo tài khoản",
    adoptHeading: "Chọn bạn đồng hành đầu tiên",
    adoptSubheading: "Mỗi bạn nhận sẵn 2 phần Hạt Sao để khởi đầu hành trình.",
    chooseSpecies: "Chọn loài đồng hành",
    nameLabel: "Tên bạn đồng hành",
    namePlaceholder: "Ví dụ: Sao Mai, Mực Xanh...",
    adoptCta: "Nhận nuôi ngay",
    adopting: "Đang nhận nuôi...",
    hunger: "Độ no",
    mood: "Tâm trạng",
    bondXp: "Gắn kết XP",
    maxStage: "Cấp tối đa",
    foodTray: "Túi thức ăn học tập",
    feed: "Cho ăn",
    emptyBag: "Hết",
    missionsTitle: "Nhiệm vụ nhận thức ăn",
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
        trait: "Yêu thư pháp, hứng khởi cùng Đấu trường từ vựng.",
      },
      celestial_owl: {
        name: "Cú Thiên Văn",
        trait: "Tĩnh lặng, đồng hành bền bỉ qua từng bài học.",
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
    subtitle: "Complete lessons, SRS reviews, and vocabulary sprints to earn food and evolve your study companion.",
    authPrompt: "Sign in to adopt a study companion and keep your mission food inventory synced.",
    signIn: "Sign in",
    register: "Create account",
    adoptHeading: "Adopt your study companion",
    adoptSubheading: "Starts with 2 Star Kibble portions in your bag.",
    chooseSpecies: "Choose species",
    nameLabel: "Companion name",
    namePlaceholder: "e.g. Nova, Inkling...",
    adoptCta: "Adopt companion",
    adopting: "Adopting...",
    hunger: "Hunger",
    mood: "Mood",
    bondXp: "Bond XP",
    maxStage: "Max stage",
    foodTray: "Study food bag",
    feed: "Feed",
    emptyBag: "Empty",
    missionsTitle: "Food missions",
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
    subtitle: "完成课程、记忆卡复习和词汇挑战赢取食粮，陪伴你的学习伙伴共同成长。",
    authPrompt: "登录后即可领养学习伙伴并同步每日任务食粮库存。",
    signIn: "登录",
    register: "注册",
    adoptHeading: "选择你的第一位学习伙伴",
    adoptSubheading: "领养即赠 2 份星辰脆粮开启旅程。",
    chooseSpecies: "选择伙伴形态",
    nameLabel: "伙伴名称",
    namePlaceholder: "例如：星岚、墨羽...",
    adoptCta: "立即领养",
    adopting: "领养中...",
    hunger: "饱腹度",
    mood: "心情值",
    bondXp: "亲密经验",
    maxStage: "已达最高阶",
    foodTray: "学习食粮袋",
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
    shell: "#4c1d95",
    primary: "#7c3aed",
    secondary: "#c084fc",
    highlight: "#f3e8ff",
  },
};

export function PetVectorArt({
  species,
  stage,
  mood,
  size = 180,
  animatePulse = false,
}: {
  species: PetSpecies;
  stage: PetStage;
  mood: PetMood;
  size?: number;
  animatePulse?: boolean;
}) {
  const palette = SPECIES_ART_THEME[species];
  const eyeScaleY = mood === "sleepy" ? 0.2 : mood === "hungry" ? 0.65 : 1;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 180 180"
      className={animatePulse ? "pet-vector-art is-pulsing" : "pet-vector-art"}
      aria-hidden="true"
    >
      <circle cx="90" cy="92" r="72" fill={palette.shell} fillOpacity="0.28" />
      <circle
        cx="90"
        cy="92"
        r="58"
        stroke={palette.secondary}
        strokeWidth="1.5"
        strokeDasharray={stage === "guardian" ? "none" : "5 6"}
        fill="none"
        opacity="0.7"
      />
      {stage === "guardian" && (
        <ellipse
          cx="90"
          cy="30"
          rx="26"
          ry="7"
          fill="none"
          stroke={palette.highlight}
          strokeWidth="2.5"
        />
      )}
      {stage === "egg" ? (
        <g>
          <ellipse cx="90" cy="96" rx="34" ry="44" fill={palette.highlight} />
          <path
            d="M60 96 Q90 112 120 96"
            fill="none"
            stroke={palette.primary}
            strokeWidth="5"
            strokeLinecap="round"
          />
          <polygon points="90,62 98,74 90,86 82,74" fill={palette.secondary} />
        </g>
      ) : (
        <g>
          {species === "astra_fox" && (
            <>
              <polygon points="56,74 44,34 78,56" fill={palette.secondary} />
              <polygon points="124,74 136,34 102,56" fill={palette.secondary} />
              <path
                d="M118 118 Q154 114 146 78 Q132 94 114 106 Z"
                fill={palette.secondary}
              />
            </>
          )}
          {species === "ink_dragon" && (
            <>
              <path
                d="M68 58 Q58 32 76 42"
                stroke={palette.highlight}
                strokeWidth="5"
                strokeLinecap="round"
                fill="none"
              />
              <path
                d="M112 58 Q122 32 104 42"
                stroke={palette.highlight}
                strokeWidth="5"
                strokeLinecap="round"
                fill="none"
              />
              <circle cx="138" cy="68" r="8" fill={palette.secondary} />
            </>
          )}
          {species === "celestial_owl" && (
            <>
              <polygon points="62,62 46,42 78,52" fill={palette.secondary} />
              <polygon points="118,62 134,42 102,52" fill={palette.secondary} />
              <ellipse cx="48" cy="108" rx="12" ry="24" fill={palette.secondary} />
              <ellipse cx="132" cy="108" rx="12" ry="24" fill={palette.secondary} />
            </>
          )}
          <ellipse cx="90" cy="112" rx="34" ry="32" fill={palette.primary} />
          <ellipse cx="90" cy="116" rx="20" ry="20" fill={palette.highlight} opacity="0.9" />
          <circle cx="90" cy="76" r="28" fill={palette.primary} />
          <g transform={`translate(0, ${74 * (1 - eyeScaleY)}) scale(1, ${eyeScaleY})`}>
            <circle cx="78" cy="74" r="5" fill="#f8fafc" />
            <circle cx="102" cy="74" r="5" fill="#f8fafc" />
          </g>
          {species === "celestial_owl" ? (
            <polygon points="86,80 94,80 90,89" fill={palette.highlight} />
          ) : (
            <path
              d="M84 84 Q90 89 96 84"
              fill="none"
              stroke={palette.highlight}
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          )}
          {stage === "scholar" && (
            <ellipse
              cx="90"
              cy="132"
              rx="46"
              ry="10"
              fill="none"
              stroke={palette.secondary}
              strokeWidth="2.5"
            />
          )}
        </g>
      )}
    </svg>
  );
}

function renderShareCardDataUrl(
  card: PetShareCard,
  locale: Locale,
): string {
  if (typeof document === "undefined") return "";
  const canvas = document.createElement("canvas");
  canvas.width = 880;
  canvas.height = 460;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";

  const copy = COPY[locale];
  const palette = SPECIES_ART_THEME[card.species ?? "astra_fox"];

  const grad = ctx.createLinearGradient(0, 0, 880, 460);
  grad.addColorStop(0, "#0b1224");
  grad.addColorStop(1, palette.shell);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 880, 460);

  ctx.strokeStyle = palette.secondary;
  ctx.lineWidth = 3;
  ctx.strokeRect(24, 24, 832, 412);

  ctx.fillStyle = palette.highlight;
  ctx.font = '700 32px "DM Sans", "PingFang SC", "Microsoft YaHei", system-ui, sans-serif';
  ctx.fillText("Polyglot Platform", 54, 82);

  ctx.fillStyle = "#f8fafc";
  ctx.font = '700 44px "DM Sans", "PingFang SC", "Microsoft YaHei", system-ui, sans-serif';
  const petTitle = card.petName
    ? `${card.petName} · ${card.species ? copy.species[card.species].name : ""}`
    : copy.title;
  ctx.fillText(petTitle, 54, 152);

  ctx.fillStyle = palette.secondary;
  ctx.font = '600 24px "DM Sans", "PingFang SC", "Microsoft YaHei", system-ui, sans-serif';
  const stageText = card.stage ? copy.stages[card.stage] : copy.title;
  ctx.fillText(`${stageText}  |  ${card.shareDay}`, 54, 202);

  ctx.fillStyle = "#e2e8f0";
  ctx.font = '600 28px "DM Sans", "PingFang SC", "Microsoft YaHei", system-ui, sans-serif';
  ctx.fillText(`${copy.bondXp}: ${card.bondXp}`, 54, 290);
  ctx.fillText(`${copy.streakDaysLabel}: ${card.streak}`, 340, 290);
  ctx.fillText(
    `${copy.courseLabel}: ${card.courseLanguage.toUpperCase()}`,
    54,
    348,
  );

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

export function PetCompanionPage() {
  const {
    locale,
    user,
    go,
    revision,
    presentationMode,
    activeCourseLanguage,
    streakDays,
  } = useApp();
  const copy = COPY[locale];
  const snapshotReq = useData<PetSnapshot>(user ? "/pet" : "", revision);

  const [overrideSnapshot, setOverrideSnapshot] = useState<PetSnapshot | null>(null);
  const snapshot = overrideSnapshot ?? snapshotReq.data;

  useEffect(() => {
    setOverrideSnapshot(null);
  }, [snapshotReq.data]);

  const [selectedSpecies, setSelectedSpecies] = useState<PetSpecies>("astra_fox");
  const [petName, setPetName] = useState("");
  const [cadenceTab, setCadenceTab] = useState<MissionCadence>("daily");
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [actionError, setActionError] = useState<DisplayError>("");
  const [feedPulse, setFeedPulse] = useState(0);
  const [webglFallback, setWebglFallback] = useState(false);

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

  const handleFeed = async (foodKind: FoodKind) => {
    if (busyAction) return;
    setActionError("");
    setBusyAction(`feed:${foodKind}`);
    try {
      const next = await feedPet({
        foodKind,
        requestId: crypto.randomUUID(),
      });
      setOverrideSnapshot(next);
      setFeedPulse((n) => n + 1);
    } catch (err) {
      setActionError(err as DisplayError);
    } finally {
      setBusyAction(null);
    }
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
      const dataUrl = renderShareCardDataUrl(res.shareCard, locale);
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
        <div className="pet-stage-card pet-adopt-panel" data-liquid-glass="slab">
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
                    className={`pet-species-option ${active ? "is-selected" : ""}`}
                    onClick={() => setSelectedSpecies(sp)}
                  >
                    <PetVectorArt species={sp} stage="hatchling" mood="thriving" size={96} />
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
              <label className="pet-name-field">
                <span>{copy.nameLabel}</span>
                <input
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
          <div className="pet-stage-card pet-sanctuary-stage" data-liquid-glass="slab">
            <div className="pet-visual-col">
              <div className="pet-visual-frame">
                {presentationMode === "cinematic" && !webglFallback ? (
                  <Suspense
                    fallback={
                      <PetVectorArt
                        species={snapshot.pet.species}
                        stage={snapshot.pet.stage}
                        mood={snapshot.pet.mood}
                        size={196}
                        animatePulse={feedPulse > 0}
                      />
                    }
                  >
                    <PetCompanion3D
                      species={snapshot.pet.species}
                      stage={snapshot.pet.stage}
                      mood={snapshot.pet.mood}
                      feedPulse={feedPulse}
                      ariaLabel={`${snapshot.pet.petName} — ${copy.species[snapshot.pet.species].name}`}
                      onContextLost={handleContextLost}
                    />
                  </Suspense>
                ) : (
                  <PetVectorArt
                    species={snapshot.pet.species}
                    stage={snapshot.pet.stage}
                    mood={snapshot.pet.mood}
                    size={196}
                    animatePulse={feedPulse > 0}
                  />
                )}
              </div>
              <div className="pet-stage-pills">
                <span className="badge">
                  <StageIcon stage={snapshot.pet.stage} />
                  <span>{copy.stages[snapshot.pet.stage]}</span>
                </span>
                <span className="badge">
                  <MoodIcon mood={snapshot.pet.mood} />
                  <span>{copy.moods[snapshot.pet.mood]}</span>
                </span>
              </div>
            </div>

            <div className="pet-controls-col">
              <div className="pet-identity-row">
                <div>
                  <h2>{snapshot.pet.petName}</h2>
                  <p className="muted">
                    {copy.species[snapshot.pet.species].name} · {copy.species[snapshot.pet.species].trait}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={busyAction === "share"}
                  onClick={handleShare}
                  data-testid="pet-share-btn"
                >
                  <ShareNetwork size={18} weight="bold" />
                  <span>{busyAction === "share" ? copy.sharing : copy.shareCta}</span>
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
                    <span>{copy.bondXp}</span>
                    <strong>
                      {snapshot.pet.nextStageXp
                        ? `${snapshot.pet.bondXp} / ${snapshot.pet.nextStageXp}`
                        : `${snapshot.pet.bondXp} · ${copy.maxStage}`}
                    </strong>
                  </div>
                  <div
                    className="pet-progress-track"
                    role="progressbar"
                    aria-label={copy.bondXp}
                    aria-valuenow={snapshot.pet.bondXp}
                    aria-valuemin={0}
                    aria-valuemax={snapshot.pet.nextStageXp ?? Math.max(snapshot.pet.bondXp, 1)}
                  >
                    <div
                      className="pet-progress-fill is-bond"
                      style={{
                        width: `${
                          snapshot.pet.nextStageXp
                            ? Math.min(100, Math.round((snapshot.pet.bondXp / snapshot.pet.nextStageXp) * 100))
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
                    return (
                      <button
                        key={kind}
                        type="button"
                        className="pet-food-btn"
                        disabled={qty < 1 || busyAction !== null}
                        onClick={() => handleFeed(kind)}
                        data-testid={`feed-${kind}`}
                      >
                        <div className="pet-food-top">
                          <FoodIcon kind={kind} />
                          <span className="pet-food-qty">×{qty}</span>
                        </div>
                        <strong>{spec.label[locale]}</strong>
                        <span className="pet-food-stats">
                          +{spec.hungerDelta} {copy.hunger} · +{spec.bondXpDelta} XP
                        </span>
                        <span className="pet-food-action">
                          {busy ? "..." : qty > 0 ? copy.feed : copy.emptyBag}
                        </span>
                      </button>
                    );
                  })}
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
                      ) : (
                        <button
                          type="button"
                          className="primary pet-btn-compact"
                          disabled={!mission.claimable || busyAction !== null}
                          onClick={() => handleClaim(mission.id, mission.periodKey)}
                          data-testid={`claim-${mission.id}`}
                        >
                          {claiming
                            ? "..."
                            : mission.claimable
                              ? copy.claim
                              : copy.inProgress}
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        </>
      )}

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
                onClick={() => setShareState(null)}
              >
                <X size={18} weight="bold" />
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
            <div className="pet-share-facts">
              <span>{shareState.card.petName ?? copy.title}</span>
              <span>
                {copy.bondXp}: {shareState.card.bondXp}
              </span>
              <span>
                {copy.streakDaysLabel}: {shareState.card.streak}
              </span>
              <span>{shareState.card.shareDay}</span>
            </div>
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
