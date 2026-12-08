import React, { useEffect, useId, useState } from "react";
import { AppIcon } from "./app-icons.js";

function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(() =>
    typeof window !== "undefined" && typeof window.matchMedia === "function"
      ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
      : false,
  );
  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function")
      return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = () => setReduced(mq.matches);
    onChange();
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  return reduced;
}

export interface PhonemeGuideStep {
  tongue: string;
  lips: string;
  airflow: string;
}

export interface PhonemeDef {
  id: string;
  label: string;
  name: { vi: string; en: string; zh: string };
  ipa: string;
  examples: string;
  tongueCoords: { x: number; y: number };
  tonguePath: string;
  airflowPath: string;
  airflowType: "friction" | "plosive" | "nasal" | "lateral" | "gliding";
  voiced: boolean;
  steps: {
    vi: PhonemeGuideStep;
    en: PhonemeGuideStep;
    zh: PhonemeGuideStep;
  };
}

const CHINESE_PHONEMES: PhonemeDef[] = [
  {
    id: "zh_ch_sh_r",
    label: "zh / ch / sh / r",
    name: {
      vi: "Âm quặt lưỡi (Retroflex)",
      en: "Retroflex Consonants",
      zh: "舌尖后音（翘舌音）",
    },
    ipa: "/ʈʂ, ʈʂʰ, ʂ, ʐ/",
    examples: "zhī (知), chī (吃), shī (诗), rì (日)",
    tongueCoords: { x: 148, y: 104 },
    tonguePath:
      "M 115 165 C 122 155, 134 140, 144 116 C 148 106, 152 102, 148 104 C 142 108, 138 126, 132 145 C 124 165, 118 175, 115 165 Z",
    airflowPath: "M 220 260 Q 185 180 148 104 Q 118 112 75 130",
    airflowType: "friction",
    voiced: false,
    steps: {
      vi: {
        tongue:
          "Đầu lưỡi cong lên chạm hoặc tiếp cận phần trước ngạc cứng (phía sau chân răng hàm trên). Không để thân lưỡi chạm vòm miệng.",
        lips: "Môi mở tự nhiên, hơi mở rộng sang hai bên, không bĩu môi.",
        airflow:
          "Luồng hơi ép qua khe hẹp giữa đầu lưỡi và ngạc cứng. 'zh' tắc xát không bật hơi, 'ch' bật hơi mạnh mẽ, 'sh' xát thanh thoát, 'r' rung dây thanh rõ rệt.",
      },
      en: {
        tongue:
          "Curl tongue tip upward toward the hard palate right behind the alveolar ridge. Keep tongue body low.",
        lips: "Lips naturally relaxed and slightly spread, not protruding.",
        airflow:
          "Air compresses and escapes through the narrow gap. 'zh' unaspirated affricate, 'ch' strongly aspirated, 'sh' voiceless fricative, 'r' voiced retroflex.",
      },
      zh: {
        tongue:
          "舌尖上翘，抵住或接近硬腭前部（上齿龈后方），舌体中部自然下凹。",
        lips: "双唇自然微张，略向两侧舒展，切忌撅唇。",
        airflow:
          "气流从舌尖与硬腭形成的狭缝中挤出。zh为不送气塞擦音，ch为强送气塞擦音，sh为清擦音，r为浊擦音（声带振动）。",
      },
    },
  },
  {
    id: "j_q_x",
    label: "j / q / x",
    name: {
      vi: "Âm mặt lưỡi (Alveolo-palatal)",
      en: "Alveolo-Palatal Consonants",
      zh: "舌面前音（团音）",
    },
    ipa: "/tɕ, tɕʰ, ɕ/",
    examples: "jī (鸡), qī (七), xī (西)",
    tongueCoords: { x: 165, y: 94 },
    tonguePath:
      "M 112 162 C 120 160, 135 130, 162 96 C 168 92, 165 96, 160 102 C 145 125, 128 155, 112 162 Z",
    airflowPath: "M 220 260 Q 190 160 165 94 Q 125 110 75 130",
    airflowType: "friction",
    voiced: false,
    steps: {
      vi: {
        tongue:
          "Đầu lưỡi hạ thấp áp sát mặt sau răng cửa dưới; mặt trước lưỡi nâng cao ép phẳng sát ngạc cứng.",
        lips: "Môi mở dẹt kéo sang hai khóe miệng như đang mỉm cười.",
        airflow:
          "Luồng hơi ép lướt qua rãnh hẹp giữa mặt lưỡi và ngạc cứng. 'j' không bật hơi, 'q' bật hơi sắc bén dứt khoát, 'x' xát êm dịu.",
      },
      en: {
        tongue:
          "Rest tongue tip firmly against the back of lower incisors; arch the front of the tongue high against the hard palate.",
        lips: "Spread lips laterally into a smiling position.",
        airflow:
          "Air streams through the broad flat constriction between tongue blade and palate. 'j' unaspirated, 'q' sharp aspiration, 'x' voiceless fricative.",
      },
      zh: {
        tongue:
          "舌尖下垂，紧贴下齿背；舌面前部隆起，尽量紧贴硬腭前部。",
        lips: "双唇向两颊微收展开，呈微笑扁平状。",
        airflow:
          "气流通过舌面与硬腭构成的宽平缝隙。j不送气，q爆发强气流，x为清细擦音。",
      },
    },
  },
  {
    id: "z_c_s",
    label: "z / c / s",
    name: {
      vi: "Âm đầu lưỡi trước (Dental Sibilant)",
      en: "Dental Sibilants",
      zh: "舌尖前音（平舌音）",
    },
    ipa: "/ts, tsʰ, s/",
    examples: "zī (资), cī (疵), sī (思)",
    tongueCoords: { x: 122, y: 114 },
    tonguePath:
      "M 112 162 C 116 150, 120 128, 122 114 C 123 110, 120 114, 118 122 C 114 138, 112 152, 112 162 Z",
    airflowPath: "M 220 260 Q 180 180 122 114 Q 100 118 75 130",
    airflowType: "friction",
    voiced: false,
    steps: {
      vi: {
        tongue:
          "Đầu lưỡi duỗi thẳng đặt sát mặt sau chân răng cửa trên, không uốn cong lưỡi.",
        lips: "Hai hàm răng khép hờ, môi mở dẹt tự nhiên.",
        airflow:
          "Luồng hơi ma sát sắc bén qua khe răng cửa. 'z' tắc xát nhẹ không bật hơi, 'c' bật luồng hơi mạnh mẽ, 's' xát êm.",
      },
      en: {
        tongue:
          "Keep tongue flat and straight, positioning the tip lightly behind the upper front teeth.",
        lips: "Teeth slightly parted, lips spread.",
        airflow:
          "Sharp jet of air frictioning through teeth incisors. 'z' unaspirated affricate, 'c' strongly aspirated, 's' voiceless hiss.",
      },
      zh: {
        tongue: "舌尖平伸，轻轻抵住或靠近上齿背，舌体保持水平。",
        lips: "上下门齿留有微缝，双唇呈扁平状。",
        airflow:
          "气流从舌尖与上齿背的狭缝中穿透摩擦。z不送气，c强劲送气，s为清亮擦音。",
      },
    },
  },
  {
    id: "g_k_h",
    label: "g / k / h",
    name: {
      vi: "Âm gốc lưỡi (Velar)",
      en: "Velar Consonants",
      zh: "舌根音",
    },
    ipa: "/k, kʰ, x/",
    examples: "gē (哥), kē (科), hē (喝)",
    tongueCoords: { x: 212, y: 116 },
    tonguePath:
      "M 112 162 C 120 162, 160 160, 205 120 C 214 112, 210 118, 200 135 C 160 170, 125 168, 112 162 Z",
    airflowPath: "M 220 260 Q 215 150 205 120 Q 160 120 75 130",
    airflowType: "plosive",
    voiced: false,
    steps: {
      vi: {
        tongue:
          "Đầu lưỡi hạ tự nhiên dưới sàn miệng; gốc lưỡi nâng cao chạm vào ngạc mềm (vùng lưỡi gà).",
        lips: "Miệng mở tự nhiên theo độ mở của nguyên âm sau.",
        airflow:
          "Khí bị nén lại sau gốc lưỡi rồi bật mở đột ngột. 'g' bật nhẹ không hơi, 'k' bật hơi cực mạnh từ sâu cổ họng, 'h' xát nhẹ ở ngạc mềm.",
      },
      en: {
        tongue:
          "Rest tongue tip low in mouth; raise the tongue back (dorsum) firmly against the soft palate (velum).",
        lips: "Open naturally in harmony with following vowel.",
        airflow:
          "Air builds pressure behind the velar closure and bursts open. 'g' unaspirated plosive, 'k' aspirated, 'h' velar fricative.",
      },
      zh: {
        tongue:
          "舌尖自然下垂，舌根后缩并隆起，抵住或靠近软腭。",
        lips: "口腔随元音自然张开半合。",
        airflow:
          "气流在软腭处受阻后迸裂成声。g清塞音不送气，k清塞音强送气，h为舌根清擦音。",
      },
    },
  },
  {
    id: "b_p_m_f",
    label: "b / p / m / f",
    name: {
      vi: "Âm môi & Môi-răng (Labial)",
      en: "Bilabial & Labiodental",
      zh: "双唇与唇齿音",
    },
    ipa: "/p, pʰ, m, f/",
    examples: "bā (八), pā (趴), mā (妈), fā (发)",
    tongueCoords: { x: 82, y: 130 },
    tonguePath:
      "M 112 162 C 130 165, 170 165, 195 160 C 190 165, 150 170, 112 162 Z",
    airflowPath: "M 220 260 Q 180 180 110 135 Q 90 130 70 130",
    airflowType: "plosive",
    voiced: false,
    steps: {
      vi: {
        tongue:
          "Lưỡi thả lỏng tự nhiên ở đáy miệng; hai môi ngậm kín ('b, p, m') hoặc răng trên chạm môi dưới ('f').",
        lips: "Môi bật mở dứt khoát khi nhả âm để giải phóng luồng khí nén.",
        airflow:
          "'b' bật nhẹ không có luồng hơi, 'p' bật hơi mạnh mẽ, 'm' thoát hơi qua khoang mũi (âm mũi), 'f' ma sát qua kẽ môi răng.",
      },
      en: {
        tongue:
          "Tongue lies relaxed in mouth floor; lips seal firmly ('b, p, m') or upper teeth touch lower lip ('f').",
        lips: "Lips release rapidly to allow explosive acoustic burst.",
        airflow:
          "'b' unaspirated bilabial stop, 'p' aspirated plosive, 'm' nasal airflow, 'f' labiodental fricative.",
      },
      zh: {
        tongue: "舌体在口腔底部自然平放，不参与主要阻气动作。",
        lips: "双唇紧闭阻碍气流（b/p/m）或上门齿轻触下唇内缘（f）。",
        airflow:
          "b不送气塞音，p强力送气塞音，m气流穿鼻腔为鼻音，f气流穿齿唇缝为摩擦音。",
      },
    },
  },
];

const ENGLISH_PHONEMES: PhonemeDef[] = [
  {
    id: "th_dental",
    label: "th /θ, ð/",
    name: {
      vi: "Âm kẹp răng (Interdental Fricative)",
      en: "Interdental Fricative",
      zh: "齿间摩擦音",
    },
    ipa: "/θ/ (think), /ð/ (this)",
    examples: "think, thank, this, mother",
    tongueCoords: { x: 96, y: 134 },
    tonguePath:
      "M 112 162 C 110 150, 102 140, 96 134 C 94 132, 98 132, 104 136 C 110 142, 112 152, 112 162 Z",
    airflowPath: "M 220 260 Q 170 180 100 134 Q 85 134 68 134",
    airflowType: "friction",
    voiced: true,
    steps: {
      vi: {
        tongue:
          "Đặt đầu lưỡi nhô nhẹ ra giữa hai hàm răng cửa trên và dưới. Không cắn chặt làm nghẹt lưỡi.",
        lips: "Môi thả lỏng mở tự nhiên sang hai bên.",
        airflow:
          "Đẩy luồng hơi thoát êm qua kẽ giữa lưỡi và răng cửa. /θ/ là âm vô thanh (không rung họng), /ð/ là âm hữu thanh (rung rõ dây thanh quản).",
      },
      en: {
        tongue:
          "Place tongue tip gently between upper and lower front teeth. Avoid clamping teeth tightly.",
        lips: "Relax lips in a neutral open posture.",
        airflow:
          "Blow air smoothly across the tongue surface. /θ/ voiceless (pure air hiss), /ð/ voiced (throat vibrates).",
      },
      zh: {
        tongue:
          "舌尖轻轻平伸于上下门齿之间，勿用力咬紧舌面。",
        lips: "双唇自然放松，保持微张。",
        airflow:
          "气流平稳掠过舌尖齿隙。/θ/为清齿擦音（声带不振），/ð/为浊齿擦音（声带振动）。",
      },
    },
  },
  {
    id: "sh_postalveolar",
    label: "sh /ʃ, ʒ, tʃ, dʒ/",
    name: {
      vi: "Âm sau chân răng (Postalveolar)",
      en: "Palato-Alveolar Sibilants",
      zh: "后齿龈擦音",
    },
    ipa: "/ʃ/ (ship), /ʒ/ (vision), /tʃ/ (chair)",
    examples: "ship, ocean, vision, chair, joy",
    tongueCoords: { x: 138, y: 110 },
    tonguePath:
      "M 112 162 C 120 152, 130 130, 138 110 C 142 105, 140 112, 134 125 C 125 145, 118 156, 112 162 Z",
    airflowPath: "M 220 260 Q 180 170 138 110 Q 110 115 72 130",
    airflowType: "friction",
    voiced: false,
    steps: {
      vi: {
        tongue:
          "Mặt lưỡi nâng cao áp sát vòm ngạc ngay sau chân răng trên; đầu lưỡi hơi hướng lên nhưng không chạm hẳn.",
        lips: "Môi hơi chu nhẹ tròn về phía trước tạo buồng cộng hưởng (flared lips).",
        airflow:
          "Thổi luồng hơi ma sát qua rãnh rộng trên thân lưỡi. /ʃ/ vô thanh, /ʒ/ hữu thanh, /tʃ/ tắc xát vô thanh.",
      },
      en: {
        tongue:
          "Raise tongue blade toward the roof of the mouth directly behind the alveolar ridge.",
        lips: "Flare and slightly round lips forward.",
        airflow:
          "Stream air through the wide groove across the tongue. /ʃ, tʃ/ voiceless, /ʒ, dʒ/ voiced.",
      },
      zh: {
        tongue:
          "舌叶抬起靠近上齿龈后部硬腭交界处，舌身两侧贴近上臼齿。",
        lips: "双唇略向前突出并撮成喇叭圆状。",
        airflow:
          "宽气流掠过舌叶微槽摩擦而出。/ʃ/清擦音，/ʒ/浊擦音，/tʃ/清塞擦音。",
      },
    },
  },
  {
    id: "r_rhotic",
    label: "r /ɹ/",
    name: {
      vi: "Âm R uốn sâu (Rhotic Approximant)",
      en: "Rhotic Approximant",
      zh: "卷舌通音",
    },
    ipa: "/ɹ/ (red, world)",
    examples: "red, run, world, car",
    tongueCoords: { x: 165, y: 125 },
    tonguePath:
      "M 112 162 C 130 155, 150 145, 165 125 C 168 120, 164 126, 155 138 C 140 155, 122 162, 112 162 Z",
    airflowPath: "M 220 260 Q 195 180 165 125 Q 130 130 75 130",
    airflowType: "gliding",
    voiced: true,
    steps: {
      vi: {
        tongue:
          "Kéo thân lưỡi co về sau khoang miệng (bunched-r), đầu lưỡi cong nhẹ lên nhưng TUYỆT ĐỐI KHÔNG CHẠM vòm miệng.",
        lips: "Môi hơi chu nhẹ hình bán nguyệt.",
        airflow:
          "Dây thanh rung đều liên tục, luồng hơi lướt êm qua khoảng trống rộng trên mặt lưỡi mà không có ma sát xát.",
      },
      en: {
        tongue:
          "Retract tongue body backward into oral cavity; tongue tip floats near palate WITHOUT making contact.",
        lips: "Slight lip rounding to amplify acoustic resonance.",
        airflow:
          "Continuous resonant voiced air gliding freely over the arched tongue with zero friction hiss.",
      },
      zh: {
        tongue:
          "舌体后缩隆起，舌尖上扬悬空，绝不可接触口腔上壁任何部位。",
        lips: "双唇微撮协助共鸣。",
        airflow:
          "声带持续振动，气流从舌面开阔空间平缓流出，无摩擦杂音。",
      },
    },
  },
  {
    id: "l_lateral",
    label: "l /l/",
    name: {
      vi: "Âm L cạnh lưỡi (Alveolar Lateral)",
      en: "Alveolar Lateral Liquid",
      zh: "齿龈边音",
    },
    ipa: "/l/ (light, call)",
    examples: "light, learn, apple, bell",
    tongueCoords: { x: 122, y: 108 },
    tonguePath:
      "M 112 162 C 115 145, 120 120, 122 108 C 124 104, 121 112, 116 128 C 112 142, 112 156, 112 162 Z",
    airflowPath: "M 220 260 Q 180 170 125 140 Q 110 135 75 130",
    airflowType: "lateral",
    voiced: true,
    steps: {
      vi: {
        tongue:
          "Đầu lưỡi ấn chắc vào chân răng cửa hàm trên; hai cạnh bên của thân lưỡi hạ thấp mở rộng.",
        lips: "Môi mở tự nhiên theo nguyên âm đi kèm.",
        airflow:
          "Dây thanh rung; luồng hơi bị đầu lưỡi chặn ở giữa và tự do thoát ra hai bên sườn lưỡi (âm cạnh lưỡi).",
      },
      en: {
        tongue:
          "Firmly anchor tongue tip to the alveolar ridge behind upper front teeth; lower the lateral sides of the tongue.",
        lips: "Relaxed open mouth shape.",
        airflow:
          "Voiced air streams smoothly around both sides of the tongue.",
      },
      zh: {
        tongue:
          "舌尖紧紧抵在上齿龈，舌身两侧自然下垂留出通道。",
        lips: "双唇随伴随元音自然开合。",
        airflow:
          "声带振动，气流受舌尖阻挡后从舌身两侧顺畅流出（边音）。",
      },
    },
  },
  {
    id: "f_v_labiodental",
    label: "f / f /, v / v /",
    name: {
      vi: "Âm môi-răng (Labiodental)",
      en: "Labiodental Fricatives",
      zh: "唇齿摩擦音",
    },
    ipa: "/f/ (fast), /v/ (voice)",
    examples: "fast, food, voice, live",
    tongueCoords: { x: 94, y: 138 },
    tonguePath:
      "M 112 162 C 125 165, 160 165, 190 160 C 185 165, 145 170, 112 162 Z",
    airflowPath: "M 220 260 Q 170 180 100 140 Q 88 138 70 138",
    airflowType: "friction",
    voiced: true,
    steps: {
      vi: {
        tongue:
          "Lưỡi nằm thư giãn ở đáy miệng; cạnh răng cửa trên chạm nhẹ vào phần thịt ướt phía trong môi dưới.",
        lips: "Môi trên hơi nhấc nhẹ, môi dưới áp vào răng trên.",
        airflow:
          "Đẩy luồng hơi thoát ra qua khe răng và môi dưới. /f/ là âm vô thanh, /v/ rung mạnh dây thanh quản.",
      },
      en: {
        tongue:
          "Tongue relaxes neutrally; upper front incisors lightly touch the inner edge of the lower lip.",
        lips: "Upper lip raised slightly away from contact.",
        airflow:
          "Frictional air escapes between teeth and lip. /f/ voiceless, /v/ voiced with throat vibration.",
      },
      zh: {
        tongue: "舌体在口腔底部完全放松。",
        lips: "上门齿轻触下唇内缘湿润处，上唇自然提起。",
        airflow:
          "气流穿透齿唇微狭缝隙擦出。/f/为清擦音，/v/为浊擦音（声带振动）。",
      },
    },
  },
];

export function SagittalVocalTractVisualizer({
  language,
  locale = "vi",
  initialPhonemeId,
  className = "",
}: {
  language: string;
  locale?: "vi" | "en" | "zh";
  initialPhonemeId?: string;
  className?: string;
}) {
  const isChinese = language.startsWith("zh");
  const list = isChinese ? CHINESE_PHONEMES : ENGLISH_PHONEMES;

  const [selectedId, setSelectedId] = useState<string>(() => {
    if (initialPhonemeId && list.some((p) => p.id === initialPhonemeId)) {
      return initialPhonemeId;
    }
    return list[0]!.id;
  });

  const svgUid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const vtGlassBgId = `${svgUid}-vtGlassBg`;
  const vtTissueId = `${svgUid}-vtTissue`;
  const amberGlowId = `${svgUid}-amberGlow`;
  const reducedMotion = useReducedMotion();

  const active = list.find((p) => p.id === selectedId) || list[0]!;
  const currentStep = active.steps[locale] || active.steps.vi;

  return (
    <div
      className={`sagittal-vocal-tract-card ${className}`}
      data-testid="sagittal-vocal-tract-visualizer"
    >
      <div className="vocal-tract-header">
        <div className="vocal-tract-title-group">
          <span className="vocal-tract-badge">
            <span className="vocal-tract-icon">
              <AppIcon name="mic" tone="amber" size={16} />
            </span>
            <span>
              {locale === "vi"
                ? "Sơ đồ mặt cắt khoang miệng & Vị trí đặt lưỡi"
                : locale === "zh"
                  ? "矢状面发音器官剖面图与舌位模拟"
                  : "Interactive Sagittal Vocal Tract Visualizer"}
            </span>
          </span>
          <span className="vocal-tract-mode-pill">
            {isChinese ? "Chinese (Pinyin)" : "English (IPA)"}
          </span>
        </div>
        <p className="vocal-tract-sub">
          {locale === "vi"
            ? "Chấm vàng Warm Amber hiển thị điểm chạm của lưỡi; mũi tên xanh Cyan biểu thị hướng luồng hơi."
            : locale === "zh"
              ? "金色光点标注发音舌位与接触阻气点；青色箭头模拟呼出气流轨迹。"
              : "Warm Amber dot marks tongue touch point; Cyan arrow indicates directional airflow."}
        </p>
      </div>

      {/* Phoneme selector pills */}
      <div className="phoneme-selector-pills" role="tablist">
        {list.map((item) => {
          const isSelected = item.id === active.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              className={`phoneme-pill-btn ${isSelected ? "active" : ""}`}
              onClick={() => setSelectedId(item.id)}
            >
              <strong className="phoneme-pill-label">{item.label}</strong>
              <span className="phoneme-pill-name">
                {item.name[locale] || item.name.vi}
              </span>
            </button>
          );
        })}
      </div>

      <div className="vocal-tract-body-grid">
        {/* Sagittal SVG Section */}
        <div className="vocal-tract-svg-container">
          <svg
            viewBox="0 0 360 300"
            className="vocal-tract-svg"
            aria-label="Sagittal section of human vocal tract"
          >
            <defs>
              {/* Liquid glass gradient */}
              <linearGradient id={vtGlassBgId} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#0F172A" stopOpacity="0.85" />
                <stop offset="100%" stopColor="#1E293B" stopOpacity="0.95" />
              </linearGradient>

              {/* Head tissue contour gradient */}
              <linearGradient id={vtTissueId} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#334155" stopOpacity="0.35" />
                <stop offset="100%" stopColor="#1E293B" stopOpacity="0.65" />
              </linearGradient>

              {/* Glowing Amber for Contact Point */}
              <filter id={amberGlowId} x="-50%" y="-50%" width="200%" height="200%">
                <feGaussianBlur in="SourceGraphic" stdDeviation="4" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>

              {/* Cyan Arrowhead marker (keep stable id="cyanArrow" contract) */}
              <marker
                id="cyanArrow"
                viewBox="0 0 10 10"
                refX="6"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#38BDF8" />
              </marker>
            </defs>

            {/* Background container */}
            <rect
              x="2"
              y="2"
              width="356"
              height="296"
              rx="16"
              fill={`url(#${vtGlassBgId})`}
              stroke="rgba(56, 189, 248, 0.20)"
              strokeWidth="1.5"
            />

            {/* Anatomical Head Tissue Silhouette */}
            <path
              d="M 60 270 C 60 250, 65 210, 70 190 C 72 180, 68 170, 72 160 C 78 152, 95 152, 105 155 C 108 145, 108 130, 95 125 C 80 120, 76 100, 82 90 C 95 70, 130 50, 180 45 C 240 45, 290 75, 295 140 C 300 200, 280 250, 275 270 Z"
              fill={`url(#${vtTissueId})`}
              stroke="rgba(148, 163, 184, 0.25)"
              strokeWidth="1.2"
            />

            {/* Hard Palate & Alveolar Ridge & Velum (Roof of Mouth) */}
            <path
              d="M 108 116 C 114 100, 135 78, 175 78 C 215 78, 235 98, 246 128 C 248 138, 242 144, 238 140 C 232 135, 225 106, 180 94 C 145 94, 122 108, 114 116 Z"
              fill="#475569"
              stroke="#94A3B8"
              strokeWidth="1.5"
            />

            {/* Posterior Pharynx Wall */}
            <path
              d="M 255 130 C 262 160, 260 210, 252 270"
              fill="none"
              stroke="#64748B"
              strokeWidth="2.5"
              strokeDasharray="4 2"
            />

            {/* Upper Teeth & Lower Teeth */}
            <rect
              x="104"
              y="112"
              width="7"
              height="14"
              rx="2"
              fill="#F8FAFC"
              stroke="#94A3B8"
              strokeWidth="1"
            />
            <rect
              x="100"
              y="154"
              width="7"
              height="14"
              rx="2"
              fill="#F8FAFC"
              stroke="#94A3B8"
              strokeWidth="1"
            />

            {/* Lips (Upper & Lower) */}
            <path
              d="M 80 92 C 86 102, 92 110, 104 114 C 98 118, 86 118, 76 108 Z"
              fill="#E11D48"
              opacity="0.75"
            />
            <path
              d="M 72 160 C 85 160, 95 158, 100 156 C 96 166, 88 178, 74 175 Z"
              fill="#E11D48"
              opacity="0.75"
            />

            {/* Vocal Cords (Thanh quản & Dây thanh) */}
            <g transform="translate(230, 250)">
              <rect x="-10" y="0" width="20" height="8" rx="3" fill="#64748B" />
              {active.voiced && (
                <path
                  d="M -12 -4 Q -6 -8, 0 -4 Q 6 0, 12 -4"
                  fill="none"
                  stroke="#F43F5E"
                  strokeWidth="2"
                  filter={`url(#${amberGlowId})`}
                />
              )}
            </g>

            {/* Base Tongue Body (Floor of mouth) */}
            <path
              d="M 108 168 C 118 190, 150 240, 225 248 C 220 220, 190 190, 160 180 C 130 175, 115 168, 108 168 Z"
              fill="#334155"
              opacity="0.5"
            />

            {/* Active Tongue Shape (Dynamic Path) */}
            <path
              d={active.tonguePath}
              fill="rgba(56, 189, 248, 0.28)"
              stroke="#38BDF8"
              strokeWidth="2.5"
              filter="drop-shadow(0px 2px 8px rgba(56, 189, 248, 0.4))"
            />

            {/* Airflow Streamline (Cyan Dashed Arrow) */}
            <path
              d={active.airflowPath}
              fill="none"
              stroke="#38BDF8"
              strokeWidth="2.8"
              strokeDasharray="6 3"
              markerEnd="url(#cyanArrow)"
              filter={`url(#${amberGlowId})`}
            />

            {/* Warm Amber Glowing Contact Point */}
            <g transform={`translate(${active.tongueCoords.x}, ${active.tongueCoords.y})`}>
              <circle
                r="11"
                fill="none"
                stroke="#F43F5E"
                strokeWidth="1.5"
                opacity="0.6"
              >
                {!reducedMotion && (
                  <>
                    <animate
                      attributeName="r"
                      values="8;14;8"
                      dur="1.8s"
                      repeatCount="indefinite"
                    />
                    <animate
                      attributeName="opacity"
                      values="0.8;0.2;0.8"
                      dur="1.8s"
                      repeatCount="indefinite"
                    />
                  </>
                )}
              </circle>
              <circle
                r="6"
                fill="#F43F5E"
                filter={`url(#${amberGlowId})`}
              />
            </g>

            {/* Anatomical Annotations */}
            <text x="110" y="70" fill="#94A3B8" fontSize="10.5" fontWeight="600">
              {locale === "vi" ? "Chân răng / Ngạc cứng" : locale === "zh" ? "齿龈 / 硬腭" : "Alveolar / Hard Palate"}
            </text>
            <text x="238" y="100" fill="#94A3B8" fontSize="10.5" fontWeight="600">
              {locale === "vi" ? "Ngạc mềm (Velum)" : locale === "zh" ? "软腭 (Velum)" : "Soft Palate (Velum)"}
            </text>
            <text x="35" y="138" fill="#F43F5E" fontSize="10.5" fontWeight="600">
              {locale === "vi" ? "Môi (Lips)" : locale === "zh" ? "唇 (Lips)" : "Lips"}
            </text>
            <text x="140" y="210" fill="#38BDF8" fontSize="11" fontWeight="700">
              {locale === "vi" ? "Lưỡi (Tongue)" : locale === "zh" ? "舌体 (Tongue)" : "Tongue"}
            </text>
            <text x="210" y="280" fill={active.voiced ? "#F43F5E" : "#64748B"} fontSize="10" fontWeight="600">
              {active.voiced
                ? locale === "vi"
                  ? "Dây thanh RUNG"
                  : locale === "zh"
                    ? "声带振动 (Voiced)"
                    : "Voiced (Vibrating)"
                : locale === "vi"
                  ? "Dây thanh Vô thanh"
                  : locale === "zh"
                    ? "声带不振 (Voiceless)"
                    : "Voiceless"}
            </text>
          </svg>
        </div>

        {/* 3-Step Practical Articulation Steps */}
        <div className="vocal-tract-steps-card">
          <div className="steps-card-header">
            <span className="steps-phoneme-badge">{active.label}</span>
            <span className="steps-ipa-badge">{active.ipa}</span>
            <span className="steps-examples-text">{locale === "zh" ? "范例: " : (locale === "vi" ? "Ví dụ: " : "Examples: ")}{active.examples}</span>
          </div>

          <ol className="articulation-three-steps-list">
            <li className="step-card-item">
              <div className="step-number-pill">1</div>
              <div className="step-content">
                <strong className="step-label">
                  {locale === "vi"
                    ? "Vị trí lưỡi (Tongue Position)"
                    : locale === "zh"
                      ? "舌位要求 (Tongue)"
                      : "Tongue Position"}
                </strong>
                <p className="step-desc">{currentStep.tongue}</p>
              </div>
            </li>

            <li className="step-card-item">
              <div className="step-number-pill">2</div>
              <div className="step-content">
                <strong className="step-label">
                  {locale === "vi"
                    ? "Độ mở môi & Răng (Lips & Jaw)"
                    : locale === "zh"
                      ? "唇形与齿合 (Lips)"
                      : "Lip Rounding & Jaw"}
                </strong>
                <p className="step-desc">{currentStep.lips}</p>
              </div>
            </li>

            <li className="step-card-item">
              <div className="step-number-pill">3</div>
              <div className="step-content">
                <strong className="step-label">
                  {locale === "vi"
                    ? "Luồng hơi & Dây thanh (Airflow & Voicing)"
                    : locale === "zh"
                      ? "气流与发声 (Airflow)"
                      : "Airflow & Voicing"}
                </strong>
                <p className="step-desc">{currentStep.airflow}</p>
              </div>
            </li>
          </ol>
        </div>
      </div>
    </div>
  );
}

export function TonePitchContourVisualizer({
  language,
  locale = "vi",
  className = "",
}: {
  language: string;
  locale?: "vi" | "en" | "zh";
  className?: string;
}) {
  const isChinese = language.startsWith("zh");
  const [selectedTone, setSelectedTone] = useState<number | "all">("all");
  const toneUid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const toneGridBgId = `${toneUid}-toneGridBg`;
  const toneGlowId = `${toneUid}-toneGlow`;

  if (!isChinese) {
    // English Intonation Pitch Contour
    return (
      <div
        className={`tone-pitch-contour-card ${className}`}
        data-testid="tone-pitch-contour-visualizer"
      >
        <div className="vocal-tract-header">
          <div className="vocal-tract-title-group">
            <span className="vocal-tract-badge">
              <span className="vocal-tract-icon">
                <AppIcon name="sparkles" tone="cyan" size={16} />
              </span>
              <span>
                {locale === "vi"
                  ? "Biểu đồ ngữ điệu & Trọng âm Tiếng Anh"
                  : locale === "zh"
                    ? "英语语调与重音曲线图"
                    : "English Sentence Intonation & Stress Contour"}
              </span>
            </span>
            <span className="vocal-tract-mode-pill">Intonation Patterns</span>
          </div>
          <p className="vocal-tract-sub">
            {locale === "vi"
              ? "Quan sát độ uốn cao độ (Pitch Accent) để thể hiện ngữ nghĩa tự nhiên."
              : locale === "zh"
                ? "观察句调起伏（升调、降调、降升调）以获得地道自然的母语感。"
                : "Observe pitch contours (Falling, Rising, Fall-Rise) for natural English cadence."}
          </p>
        </div>

        <div className="english-intonation-grid">
          <div className="intonation-item-card">
            <div className="intonation-badge falling">
              <span>↘</span>
              <strong>
                {locale === "vi" ? "Giáng điệu (Falling)" : locale === "zh" ? "降调 ↘" : "Falling ↘"}
              </strong>
            </div>
            <p className="intonation-usage">
              {locale === "vi"
                ? "Dùng cho câu khẳng định, mệnh lệnh và câu hỏi Wh- (Where, What, How)."
                : locale === "zh"
                  ? "陈述句、祈使句及特殊疑问句（Wh-questions）。"
                  : "Statements, commands, and Wh-questions."}
            </p>
            <code className="intonation-example">
              "Where do you <strong>live</strong>? ↘"
            </code>
          </div>

          <div className="intonation-item-card">
            <div className="intonation-badge rising">
              <span>↗</span>
              <strong>
                {locale === "vi" ? "Thăng điệu (Rising)" : locale === "zh" ? "升调 ↗" : "Rising ↗"}
              </strong>
            </div>
            <p className="intonation-usage">
              {locale === "vi"
                ? "Dùng cho câu hỏi Yes/No, câu hỏi xác nhận hoặc danh sách chưa kết thúc."
                : locale === "zh"
                  ? "一般疑问句（Yes/No）、确认疑问或未完列举。"
                  : "Yes/No questions, checking, and incomplete listings."}
            </p>
            <code className="intonation-example">
              "Are you ready to <strong>go</strong>? ↗"
            </code>
          </div>

          <div className="intonation-item-card">
            <div className="intonation-badge fall-rise">
              <span>↘↗</span>
              <strong>
                {locale === "vi" ? "Lượn sóng (Fall-Rise)" : locale === "zh" ? "降升调 ↘↗" : "Fall-Rise ↘↗"}
              </strong>
            </div>
            <p className="intonation-usage">
              {locale === "vi"
                ? "Thể hiện sự do dự, nghi ngờ, lời từ chối lịch sự hoặc nhắc khéo."
                : locale === "zh"
                  ? "表达犹豫不决、委婉拒绝、怀疑或礼貌提醒。"
                  : "Hesitation, reservation, polite correction, or doubt."}
            </p>
            <code className="intonation-example">
              "I thought she <strong>knew</strong>... ↘↗"
            </code>
          </div>
        </div>
      </div>
    );
  }

  // Chinese 4 Tones Chao's 5-level pitch grid
  const tones = [
    {
      num: 1,
      name: { vi: "Thanh 1 (Âm Bình)", en: "Tone 1 (High-Level)", zh: "第一声（阴平 55）" },
      pitch: "55",
      color: "#38BDF8",
      example: "mā (妈 - mẹ)",
      path: "M 50 40 L 330 40",
      desc: {
        vi: "Cao độ giữ nguyên mức 5 cao nhất, ngân đều, vang và phẳng như nốt nhạc.",
        en: "Maintains high level 5 continuously, steady, flat, and prolonged.",
        zh: "高平调55，音高始终稳定在最高5度，平稳悠长。",
      },
    },
    {
      num: 2,
      name: { vi: "Thanh 2 (Dương Bình)", en: "Tone 2 (Rising)", zh: "第二声（阳平 35）" },
      pitch: "35",
      color: "#10B981",
      example: "má (麻 - cây gai)",
      path: "M 50 120 L 330 40",
      desc: {
        vi: "Bắt đầu ở mức trung 3 và vút thẳng lên mức cao 5, như dấu sắc hỏi 'Hả?'.",
        en: "Starts at mid pitch 3 and rises smoothly to high pitch 5.",
        zh: "中升调35，从中音3度急速平滑升至最高5度，似疑问语势。",
      },
    },
    {
      num: 3,
      name: { vi: "Thanh 3 (Thượng Thanh)", en: "Tone 3 (Low Dipping)", zh: "第三声（上声 214）" },
      pitch: "214",
      color: "#F43F5E",
      example: "mǎ (马 - con ngựa)",
      path: "M 50 160 C 130 190, 180 200, 200 200 C 250 200, 290 120, 330 80",
      desc: {
        vi: "Khởi đầu ở mức 2, hạ trầm xuống đáy 1 rồi uốn vút lên mức 4 (khi đọc nhanh chỉ lấy nửa thanh 3: 211).",
        en: "Dips from mid-low 2 down to bottom 1, then curves up to mid-high 4.",
        zh: "降升调214，从2度降至最低1度再昂头升至4度，连读常变调为半上211。",
      },
    },
    {
      num: 4,
      name: { vi: "Thanh 4 (Khứ Thanh)", en: "Tone 4 (High Falling)", zh: "第四声（去声 51）" },
      pitch: "51",
      color: "#EF4444",
      example: "mà (骂 - mắng mỏ)",
      path: "M 50 40 L 330 200",
      desc: {
        vi: "Đổ dốc cực nhanh từ đỉnh 5 xuống đáy 1, phát âm dứt khoát, ngắn gọn, mạnh mẽ.",
        en: "Plummets steeply from peak 5 down to baseline 1, sharp and decisive.",
        zh: "全降调51，从最高5度急剧下坠至底限1度，短促有力、坚决果断。",
      },
    },
  ];

  return (
    <div
      className={`tone-pitch-contour-card ${className}`}
      data-testid="tone-pitch-contour-visualizer"
    >
      <div className="vocal-tract-header">
        <div className="vocal-tract-title-group">
          <span className="vocal-tract-badge">
            <span className="vocal-tract-icon">
              <AppIcon name="sparkles" tone="cyan" size={16} />
            </span>
            <span>
              {locale === "vi"
                ? "Biểu đồ đường cong 4 Thanh điệu Tiếng Trung (Ngũ độ chế)"
                : locale === "zh"
                  ? "现代汉语四声五度调类走向图"
                  : "Chinese 4 Tones Pitch Contour (Chao's 5-Level Grid)"}
            </span>
          </span>
          <span className="vocal-tract-mode-pill">五度标记法 (1–5)</span>
        </div>
        <p className="vocal-tract-sub">
          {locale === "vi"
            ? "Mô phỏng chính xác độ cao và hướng đi của 4 thanh điệu trên thang 5 nấc chuẩn ngữ âm học."
            : locale === "zh"
              ? "基于赵元任五度制声调系统，直观呈现一二三四声的高低曲折走向。"
              : "Standard phonetic 5-level pitch grid accurately illustrating tone heights and trajectories."}
        </p>
      </div>

      {/* Tone button filters */}
      <div className="tone-selector-pills" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={selectedTone === "all"}
          className={`tone-filter-btn ${selectedTone === "all" ? "active" : ""}`}
          onClick={() => setSelectedTone("all")}
        >
          {locale === "vi" ? "Tất cả 4 thanh" : locale === "zh" ? "全四声合显" : "All 4 Tones"}
        </button>
        {tones.map((t) => (
          <button
            key={t.num}
            type="button"
            role="tab"
            aria-selected={selectedTone === t.num}
            className={`tone-filter-btn tone-${t.num} ${selectedTone === t.num ? "active" : ""}`}
            onClick={() => setSelectedTone(t.num)}
          >
            {t.name[locale] || t.name.vi}
          </button>
        ))}
      </div>

      <div className="tone-contour-body-grid">
        {/* SVG Chao 5-Level Pitch Grid */}
        <div className="tone-pitch-svg-container">
          <svg
            viewBox="0 0 424 240"
            className="tone-pitch-svg"
            aria-label="5-level pitch grid for Chinese tones"
          >
            <defs>
              <linearGradient id={toneGridBgId} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#0F172A" stopOpacity="0.85" />
                <stop offset="100%" stopColor="#1E293B" stopOpacity="0.95" />
              </linearGradient>

              <filter id={toneGlowId} x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur in="SourceGraphic" stdDeviation="3" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {/* Background container */}
            <rect
              x="2"
              y="2"
              width="420"
              height="236"
              rx="14"
              fill={`url(#${toneGridBgId})`}
              stroke="rgba(56, 189, 248, 0.20)"
              strokeWidth="1.5"
            />

            {/* 5-Level Horizontal Reference Grid Lines */}
            {[
              { level: 5, y: 40, label: "5 (Cao / High)" },
              { level: 4, y: 80, label: "4 (Nửa cao / Half-high)" },
              { level: 3, y: 120, label: "3 (Vừa / Mid)" },
              { level: 2, y: 160, label: "2 (Nửa thấp / Half-low)" },
              { level: 1, y: 200, label: "1 (Trầm / Low)" },
            ].map((grid) => (
              <g key={grid.level}>
                <line
                  x1="45"
                  y1={grid.y}
                  x2="340"
                  y2={grid.y}
                  stroke="rgba(148, 163, 184, 0.20)"
                  strokeWidth="1"
                  strokeDasharray="4 3"
                />
                <text
                  x="20"
                  y={grid.y + 4}
                  fill="#94A3B8"
                  fontSize="12"
                  fontWeight="700"
                  textAnchor="middle"
                >
                  {grid.level}
                </text>
              </g>
            ))}

            {/* Vertical Axis separator */}
            <line
              x1="45"
              y1="30"
              x2="45"
              y2="210"
              stroke="#64748B"
              strokeWidth="2"
            />

            {/* Trajectory Curves for Tones */}
            {tones.map((t) => {
              const isVisible = selectedTone === "all" || selectedTone === t.num;
              if (!isVisible) return null;

              return (
                <g key={t.num}>
                  {/* Outer glow aura */}
                  <path
                    d={t.path}
                    fill="none"
                    stroke={t.color}
                    strokeWidth="7"
                    opacity="0.30"
                    strokeLinecap="round"
                    filter={`url(#${toneGlowId})`}
                  />
                  {/* Crisp Center Line */}
                  <path
                    d={t.path}
                    fill="none"
                    stroke={t.color}
                    strokeWidth="3.2"
                    strokeLinecap="round"
                  />
                  {/* Endpoint label indicator */}
                  <text
                    x={348}
                    y={
                      t.num === 1
                        ? 34
                        : t.num === 2
                          ? 52
                          : t.num === 3
                            ? 86
                            : 204
                    }
                    fill={t.color}
                    fontSize="11"
                    fontWeight="800"
                  >
                    T{t.num} ({t.pitch})
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Tone Details & Explanations Card */}
        <div className="tone-details-card">
          {tones.map((t) => {
            const isHighlighted = selectedTone === "all" || selectedTone === t.num;
            return (
              <div
                key={t.num}
                className={`tone-guide-item ${isHighlighted ? "active" : "dimmed"}`}
                style={{ borderColor: isHighlighted ? t.color : "transparent" }}
              >
                <div className="tone-item-header">
                  <span
                    className="tone-num-badge"
                    style={{ background: t.color, color: "#0F172A" }}
                  >
                    {t.num}
                  </span>
                  <strong className="tone-name-text" style={{ color: t.color }}>
                    {t.name[locale] || t.name.vi}
                  </strong>
                  <span className="tone-example-pill">{t.example}</span>
                </div>
                <p className="tone-desc-text">{t.desc[locale] || t.desc.vi}</p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
