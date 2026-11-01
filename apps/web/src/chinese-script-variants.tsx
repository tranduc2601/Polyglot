import { S2T_FULL_MAP, T2S_FULL_MAP, S2T_WORDS } from "./chinese-script-maps.js";
import React, { useEffect, useState } from "react";

export type ChineseScriptVariant = "simplified" | "traditional" | "both";

const STORAGE_KEY = "polyglot.chinese-script-variant";
const VARIANT_EVENT = "polyglot:chinese-script-variant-change";

// High-frequency Simplified -> Traditional character mapping table
const S2T_MAP: Record<string, string> = {
  学: "學",
  习: "習",
  爱: "愛",
  语: "語",
  汉: "漢",
  读: "讀",
  写: "寫",
  听: "聽",
  说: "說",
  话: "話",
  见: "見",
  进: "進",
  来: "來",
  开: "開",
  关: "關",
  发: "發",
  现: "現",
  会: "會",
  问: "問",
  题: "題",
  认: "認",
  识: "識",
  买: "買",
  卖: "賣",
  选: "選",
  择: "擇",
  记: "記",
  练: "練",
  复: "複",
  给: "給",
  带: "帶",
  变: "變",
  动: "動",
  运: "運",
  办: "辦",
  导: "導",
  请: "請",
  谢: "謝",
  觉: "覺",
  帮: "幫",
  助: "助",
  换: "換",
  飞: "飛",
  转: "轉",
  传: "傳",
  离: "離",
  结: "結",
  束: "束",
  考: "考",
  试: "試",
  评: "評",
  估: "估",
  创: "創",
  造: "造",
  设: "設",
  计: "計",
  算: "算",
  统: "統",
  查: "查",
  检: "檢",
  验: "驗",
  观: "觀",
  测: "測",
  证: "證",
  国: "國",
  门: "門",
  书: "書",
  报: "報",
  纸: "紙",
  笔: "筆",
  字: "字",
  车: "車",
  间: "間",
  时: "時",
  机: "機",
  电: "電",
  脑: "腦",
  网: "網",
  线: "線",
  声: "聲",
  音: "音",
  频: "頻",
  视: "視",
  影: "影",
  东: "東",
  西: "西",
  南: "南",
  北: "北",
  边: "邊",
  点: "點",
  头: "頭",
  面: "面",
  体: "體",
  质: "質",
  量: "量",
  态: "態",
  气: "氣",
  风: "風",
  云: "雲",
  雨: "雨",
  阴: "陰",
  阳: "陽",
  钱: "錢",
  银: "銀",
  币: "幣",
  价: "價",
  格: "格",
  市: "市",
  场: "場",
  商: "商",
  店: "店",
  楼: "樓",
  馆: "館",
  医: "醫",
  院: "院",
  药: "藥",
  病: "病",
  痛: "痛",
  疗: "療",
  术: "術",
  科: "科",
  专: "專",
  业: "業",
  经: "經",
  济: "濟",
  权: "權",
  利: "利",
  务: "務",
  律: "律",
  规: "規",
  则: "則",
  标: "標",
  准: "準",
  法: "法",
  政: "政",
  策: "策",
  府: "府",
  企: "企",
  团: "團",
  队: "隊",
  资: "資",
  料: "料",
  库: "庫",
  环: "環",
  境: "境",
  界: "界",
  类: "類",
  种: "種",
  样: "樣",
  极: "極",
  端: "端",
  历: "歷",
  史: "史",
  陆: "陸",
  简: "簡",
  繁: "繁",
  难: "難",
  易: "易",
  优: "優",
  劣: "劣",
  强: "強",
  长: "長",
  短: "短",
  远: "遠",
  近: "近",
  广: "廣",
  狭: "狹",
  独: "獨",
  特: "特",
  杂: "雜",
  细: "細",
  粗: "粗",
  轻: "輕",
  重: "重",
  这: "這",
  那: "那",
  哪: "哪",
  谁: "誰",
  么: "麼",
  们: "們",
  个: "個",
  些: "些",
  几: "幾",
  两: "兩",
  双: "雙",
  只: "隻",
  与: "與",
  及: "及",
  并: "並",
  从: "從",
  向: "向",
  后: "後",
  没: "沒",
  无: "無",
  还: "還",
  却: "卻",
  应: "應",
  该: "該",
  当: "當",
  然: "然",
  总: "總",
  是: "是",
  常: "常",
  已: "已",
  为: "為",
  对: "對",
  让: "讓",
  被: "被",
  把: "把",
  著: "著",
  过: "過",
  贝: "貝",
  齿: "齒",
  角: "角",
  金: "金",
  马: "馬",
  鸟: "鳥",
  食: "食",
  讠: "訁",
  钅: "釒",
  饣: "飠",
  纟: "糹",
  页: "頁",
  鱼: "魚",
  齐: "齊",
  龙: "龍",
  韦: "韋",
  麦: "麥",
};

// Invert for Traditional -> Simplified lookup
const T2S_MAP: Record<string, string> = {};
for (const [s, t] of Object.entries(S2T_MAP)) {
  T2S_MAP[t] = s;
}

export function toTraditionalChar(char: string): string {
  return S2T_MAP[char] || S2T_FULL_MAP[char] || char;
}

export function toSimplifiedChar(char: string): string {
  return T2S_MAP[char] || T2S_FULL_MAP[char] || char;
}

export function toTraditionalText(text: string): string {
  return convertText(text, S2T_WORDS, toTraditionalChar);
}

export function toSimplifiedText(text: string): string {
  return convertText(text, T2S_WORDS, toSimplifiedChar);
}

const T2S_WORDS: Record<string, string> = Object.fromEntries(
  Object.entries(S2T_WORDS).map(([simplified, traditional]) => [traditional, simplified]),
);

function convertText(text: string, words: Record<string, string>, convert: (char: string) => string): string {
  const chars = [...text];
  let result = "";
  for (let i = 0; i < chars.length;) {
    let matched = false;
    for (let length = Math.min(4, chars.length - i); length >= 2; length--) {
      const word = chars.slice(i, i + length).join("");
      if (words[word]) {
        result += words[word];
        i += length;
        matched = true;
        break;
      }
    }
    if (!matched) result += convert(chars[i++]!);
  }
  return result;
}

export function formatWithScriptVariant(
  text: string,
  variant: ChineseScriptVariant,
): string {
  if (!text) return "";
  if (variant === "simplified") return toSimplifiedText(text);
  if (variant === "traditional") return toTraditionalText(text);
  // variant === "both"
  const trad = toTraditionalText(text);
  const simp = toSimplifiedText(text);
  if (trad === simp) return simp;
  return `${simp} (${trad})`;
}

export function getStoredChineseScriptVariant(): ChineseScriptVariant {
  if (typeof window === "undefined") return "simplified";
  try {
    const val = localStorage.getItem(STORAGE_KEY);
    if (val === "traditional" || val === "both" || val === "simplified") {
      return val;
    }
  } catch {}
  return "simplified";
}

export function setStoredChineseScriptVariant(
  variant: ChineseScriptVariant,
): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY, variant);
    window.dispatchEvent(
      new CustomEvent(VARIANT_EVENT, { detail: { variant } }),
    );
  } catch {}
}

export function useChineseScriptVariant(): [
  ChineseScriptVariant,
  (next: ChineseScriptVariant) => void,
] {
  const [variant, setVariant] = useState<ChineseScriptVariant>(
    getStoredChineseScriptVariant,
  );

  useEffect(() => {
    function handleStorage(e: StorageEvent) {
      if (e.key === STORAGE_KEY && e.newValue) {
        if (
          e.newValue === "simplified" ||
          e.newValue === "traditional" ||
          e.newValue === "both"
        ) {
          setVariant(e.newValue);
        }
      }
    }
    function handleCustom(e: Event) {
      const customEvent = e as CustomEvent<{ variant: ChineseScriptVariant }>;
      if (customEvent.detail?.variant) {
        setVariant(customEvent.detail.variant);
      }
    }

    window.addEventListener("storage", handleStorage);
    window.addEventListener(VARIANT_EVENT, handleCustom);
    return () => {
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener(VARIANT_EVENT, handleCustom);
    };
  }, []);

  const update = (next: ChineseScriptVariant) => {
    setVariant(next);
    setStoredChineseScriptVariant(next);
  };

  return [variant, update];
}

export function ChineseScriptVariantSwitch({
  locale = "vi",
  className = "",
}: {
  locale?: "vi" | "en" | "zh";
  className?: string;
}) {
  const [variant, setVariant] = useChineseScriptVariant();

  const labels = {
    vi: {
      simplified: "Giản thể",
      traditional: "Phồn thể",
      both: "Giản/Phồn",
      title: "Biến thể chữ Hán:",
      simplifiedTitle: "Tiếng Trung Giản thể (Simplified Chinese)",
      traditionalTitle: "Tiếng Trung Phồn thể (Traditional Chinese)",
      bothTitle: "Hiển thị song song Giản thể và Phồn thể (Dual Display)"
    },
    en: {
      simplified: "Simplified",
      traditional: "Traditional",
      both: "Dual (简/繁)",
      title: "Hanzi Script:",
      simplifiedTitle: "Simplified Chinese Script",
      traditionalTitle: "Traditional Chinese Script",
      bothTitle: "Side-by-side Dual Script Display (Simplified / Traditional)"
    },
    zh: {
      simplified: "简体",
      traditional: "繁體",
      both: "简/繁并列",
      title: "字形显示：",
      simplifiedTitle: "简体字形显示",
      traditionalTitle: "繁體字形显示",
      bothTitle: "简体与繁体字形并列对照显示"
    },
  }[locale];

  return (
    <div
      className={`chinese-script-variant-switch ${className}`}
      role="group"
      aria-label={labels.title}
      data-testid="chinese-script-variant-switch"
      style={{ flexWrap: "wrap", minWidth: 0, maxWidth: "100%" }}
    >
      <span className="script-switch-label">{labels.title}</span>
      <div className="script-switch-pill-deck" style={{ flexWrap: "wrap", minWidth: 0, maxWidth: "100%", boxSizing: "border-box" }}>
        <button
          type="button"
          className={`script-pill-btn ${variant === "simplified" ? "active" : ""}`}
          style={{ minWidth: "max-content" }}
          onClick={() => setVariant("simplified")}
          title={labels.simplifiedTitle}
        >
          <span>{labels.simplified}</span>
        </button>
        <button
          type="button"
          className={`script-pill-btn ${variant === "traditional" ? "active" : ""}`}
          style={{ minWidth: "max-content" }}
          onClick={() => setVariant("traditional")}
          title={labels.traditionalTitle}
        >
          <span>{labels.traditional}</span>
        </button>
        <button
          type="button"
          className={`script-pill-btn ${variant === "both" ? "active" : ""}`}
          style={{ minWidth: "max-content" }}
          onClick={() => setVariant("both")}
          title={labels.bothTitle}
        >
          <span>{labels.both}</span>
        </button>
      </div>
    </div>
  );
}
