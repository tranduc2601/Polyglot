import type { Locale } from "../../../packages/contracts/index.js";
import { THEME_PRESETS, type ThemePreset } from "./theme.js";

const PRESET_METADATA: Record<
  ThemePreset,
  {
    dots: [string, string, string];
    label: Record<Locale, string>;
    sub: Record<Locale, string>;
  }
> = {
  "noir-gold": {
    dots: ["#060608", "#FFFFFF", "#D4AF37"],
    label: { vi: "Đen Trắng · Viền Vàng", en: "Noir & Gold", zh: "黑白曜金" },
    sub: {
      vi: "Mặc định · Tương phản cao",
      en: "Default · High contrast",
      zh: "默认 · 高对比度",
    },
  },
  "obsidian-navy": {
    dots: ["#050811", "#60A5FA", "#E11D48"],
    label: { vi: "Đêm Xanh · Đỏ Thẫm", en: "Obsidian Navy", zh: "黑曜石蓝" },
    sub: { vi: "Chủ đề gốc cổ điển", en: "Classic palette", zh: "经典配色" },
  },
  "emerald-jade": {
    dots: ["#060F0D", "#10B981", "#EAB308"],
    label: { vi: "Ngọc Lục Bảo", en: "Emerald Jade", zh: "翡翠青" },
    sub: { vi: "Êm mắt · Tập trung dài", en: "Calm · Long study", zh: "护眼 · 专注" },
  },
  "sapphire-ivory": {
    dots: ["#090C14", "#2563EB", "#F8FAFC"],
    label: { vi: "Lam Ngọc · Ngà", en: "Sapphire Ivory", zh: "蓝宝石象牙" },
    sub: { vi: "Sáng sạch · Hiện đại", en: "Crisp · Editorial", zh: "清澈 · 现代" },
  },
};

export function ThemePresetPicker({
  locale,
  preset,
  onChange,
}: {
  locale: Locale;
  preset: ThemePreset;
  onChange: (value: ThemePreset) => void;
}) {
  const heading =
    locale === "vi"
      ? "Bảng màu chủ đề"
      : locale === "zh"
        ? "主题配色方案"
        : "Color Theme Preset";
  const loc: Locale = locale === "vi" || locale === "zh" ? locale : "en";

  return (
    <div className="theme-preset-section">
      <span className="theme-preset-label">{heading}</span>
      <div
        className="theme-preset-grid"
        role="radiogroup"
        aria-label={heading}
        data-testid="theme-preset-picker"
      >
        {THEME_PRESETS.map((id) => {
          const meta = PRESET_METADATA[id];
          const active = preset === id;
          return (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={active}
              data-preset={id}
              className={`theme-preset-card ${active ? "active" : ""}`}
              onClick={() => onChange(id)}
            >
              <span className="theme-preset-swatches" aria-hidden="true">
                {meta.dots.map((dot, idx) => (
                  <span
                    key={idx}
                    className="theme-preset-dot"
                    style={{ backgroundColor: dot }}
                  />
                ))}
              </span>
              <span className="theme-preset-meta">
                <strong>{meta.label[loc]}</strong>
                <small>{meta.sub[loc]}</small>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
