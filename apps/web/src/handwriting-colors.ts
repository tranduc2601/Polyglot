/**
 * REPAIRED MODULE: handwriting-colors.ts
 * Location: outputs/polyglot-platform/polyglot-workspace/a-forensic-v4/repaired-modules/handwriting-colors.ts
 * Fixes:
 * 1. 100% Guaranteed 6-Digit Hex (/^#[0-9A-Fa-f]{6}$/) even if caller passes unvalidated fallbackHex.
 * 2. Full support for named CSS colors (white, black, transparent, red, etc.).
 * 3. Support for RGB percentage syntax rgb(100%, 0%, 50%) and HSL/HSLA syntax.
 * 4. Robust out-of-range clamping (0..255) and safe alpha normalization.
 */

const HEX_6_REGEX = /^#[0-9A-Fa-f]{6}$/;
const HARD_DEFAULT_FALLBACK = "#0F172A";

const NAMED_COLORS: Record<string, string> = {
  transparent: "#000000",
  black: "#000000",
  white: "#FFFFFF",
  red: "#FF0000",
  green: "#008000",
  blue: "#0000FF",
  yellow: "#FFFF00",
  slate: "#0F172A",
  gray: "#808080",
};

export function hanziWriterColor(value: string): string {
  if (!value || typeof value !== "string") return HARD_DEFAULT_FALLBACK;
  const trimmed = value.trim();

  // If 4-hex (#RGBA) or 8-hex (#RRGGBBAA)
  if (/^#(?:[a-f\d]{4}|[a-f\d]{8})$/i.test(trimmed)) {
    const hex =
      trimmed.length === 5
        ? [...trimmed.slice(1)].map((digit) => digit + digit).join("")
        : trimmed.slice(1);
    const channels = [0, 2, 4].map((index) =>
      parseInt(hex.slice(index, index + 2), 16),
    );
    const alpha = Number((parseInt(hex.slice(6, 8), 16) / 255).toFixed(5));
    return `rgba(${channels.join(", ")}, ${alpha})`;
  }

  // Already safe 6-digit hex or rgba
  return trimmed;
}

export function toSafeSixDigitHex(
  colorStr?: string | null,
  fallbackHex = HARD_DEFAULT_FALLBACK,
): string {
  // 1. Sanitize fallback: Must strictly match 6-digit hex
  const safeFallback =
    typeof fallbackHex === "string" && HEX_6_REGEX.test(fallbackHex.trim())
      ? fallbackHex.trim().toUpperCase()
      : HARD_DEFAULT_FALLBACK;

  // 2. Validate input
  if (!colorStr || typeof colorStr !== "string") {
    return safeFallback;
  }
  const str = colorStr.trim();
  if (!str) return safeFallback;

  // 3. Named color lookup
  const lower = str.toLowerCase();
  if (NAMED_COLORS[lower]) {
    return NAMED_COLORS[lower]!;
  }

  // 4. 8-digit Hex: #RRGGBBAA -> #RRGGBB
  if (/^#[0-9a-fA-F]{8}$/.test(str)) {
    return `#${str.slice(1, 7).toUpperCase()}`;
  }

  // 5. 6-digit Hex: #RRGGBB
  if (/^#[0-9a-fA-F]{6}$/.test(str)) {
    return str.toUpperCase();
  }

  // 6. 4-digit Hex: #RGBA -> #RRGGBB
  if (/^#[0-9a-fA-F]{4}$/.test(str)) {
    const r = str[1],
      g = str[2],
      b = str[3];
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }

  // 7. 3-digit Hex: #RGB -> #RRGGBB
  if (/^#[0-9a-fA-F]{3}$/.test(str)) {
    const r = str[1],
      g = str[2],
      b = str[3];
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }

  // 8. RGB / RGBA Integer format: rgba(255, 0, 128, 0.5)
  const rgbMatch = str.match(
    /^rgba?\s*\(\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)/i,
  );
  if (rgbMatch && rgbMatch[1] && rgbMatch[2] && rgbMatch[3]) {
    const r = Math.min(255, Math.max(0, Math.round(parseFloat(rgbMatch[1]))))
      .toString(16)
      .padStart(2, "0");
    const g = Math.min(255, Math.max(0, Math.round(parseFloat(rgbMatch[2]))))
      .toString(16)
      .padStart(2, "0");
    const b = Math.min(255, Math.max(0, Math.round(parseFloat(rgbMatch[3]))))
      .toString(16)
      .padStart(2, "0");
    return `#${r}${g}${b}`.toUpperCase();
  }

  // 9. RGB Percentage format: rgb(100%, 0%, 50%)
  const percentMatch = str.match(
    /^rgba?\s*\(\s*(-?\d+(?:\.\d+)?)%\s*,\s*(-?\d+(?:\.\d+)?)%\s*,\s*(-?\d+(?:\.\d+)?)%/i,
  );
  if (percentMatch && percentMatch[1] && percentMatch[2] && percentMatch[3]) {
    const r = Math.min(255, Math.max(0, Math.round((parseFloat(percentMatch[1]) / 100) * 255)))
      .toString(16)
      .padStart(2, "0");
    const g = Math.min(255, Math.max(0, Math.round((parseFloat(percentMatch[2]) / 100) * 255)))
      .toString(16)
      .padStart(2, "0");
    const b = Math.min(255, Math.max(0, Math.round((parseFloat(percentMatch[3]) / 100) * 255)))
      .toString(16)
      .padStart(2, "0");
    return `#${r}${g}${b}`.toUpperCase();
  }

  // 10. HSL / HSLA syntax: hsl(0, 100%, 50%)
  const hslMatch = str.match(
    /^hsla?\s*\(\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)%\s*,\s*(-?\d+(?:\.\d+)?)%/i,
  );
  if (hslMatch && hslMatch[1] && hslMatch[2] && hslMatch[3]) {
    if (!hslMatch.slice(1, 4).every(value => Number.isFinite(Number(value)))) return safeFallback;
    const h = (parseFloat(hslMatch[1]) % 360 + 360) % 360;
    const s = Math.min(100, Math.max(0, parseFloat(hslMatch[2]))) / 100;
    const l = Math.min(100, Math.max(0, parseFloat(hslMatch[3]))) / 100;

    const c = (1 - Math.abs(2 * l - 1)) * s;
    const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
    const m = l - c / 2;

    let rPrime = 0,
      gPrime = 0,
      bPrime = 0;
    if (h < 60) {
      rPrime = c;
      gPrime = x;
    } else if (h < 120) {
      rPrime = x;
      gPrime = c;
    } else if (h < 180) {
      gPrime = c;
      bPrime = x;
    } else if (h < 240) {
      gPrime = x;
      bPrime = c;
    } else if (h < 300) {
      rPrime = x;
      bPrime = c;
    } else {
      rPrime = c;
      bPrime = x;
    }

    const r = Math.round((rPrime + m) * 255).toString(16).padStart(2, "0");
    const g = Math.round((gPrime + m) * 255).toString(16).padStart(2, "0");
    const b = Math.round((bPrime + m) * 255).toString(16).padStart(2, "0");
    return `#${r}${g}${b}`.toUpperCase();
  }

  return safeFallback;
}
