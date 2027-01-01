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
    dots: ["#202226", "#8B95A5", "#F5F2EB"],
    label: { vi: "Giấy Ấm · Than Chì", en: "Warm Paper & Carbon", zh: "黑曜宝石" },
    sub: {
      vi: "Mặc định · Dịu mắt chuẩn AA",
      en: "Default · Calm contrast",
      zh: "默认 · 均衡对比",
    },
  },
  "obsidian-navy": {
    dots: ["#161314", "#9E3B2B", "#F5F0E8"],
    label: { vi: "Đỏ Son · Giấy Dó", en: "Crimson Washi", zh: "朱砂墨夜" },
    sub: { vi: "Đỏ son · Giấy dó ấm", en: "Crimson & warm paper", zh: "朱砂绯红" },
  },
  "emerald-jade": {
    dots: ["#131715", "#2E6A54", "#EFF3EF"],
    label: { vi: "Xanh Ngọc Bích", en: "Jade Ink", zh: "墨玉苍翠" },
    sub: { vi: "Êm mắt · Tập trung dài", en: "Calm · Deep study", zh: "护眼 · 专注" },
  },
  "sapphire-ivory": {
    dots: ["#16141B", "#594B9E", "#F2F0F5"],
    label: { vi: "Tím Chàm · Sứ Trắng", en: "Astral Plum", zh: "蓝宝石象牙" },
    sub: { vi: "Tím chàm · Hiện đại", en: "Plum · Porcelain", zh: "清澈 · 现代" },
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
