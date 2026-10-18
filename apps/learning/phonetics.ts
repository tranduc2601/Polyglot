import { createHash } from "node:crypto";
import {
  phoneticSpans,
  type LearningUnit,
} from "../../packages/contracts/learning-unit.js";

export const phoneticSourceRevision = (text: string) =>
  `sha256:${createHash("sha256").update(text.normalize("NFC")).digest("hex")}`;

export function validPhoneticAnnotations(
  unit: LearningUnit,
  audioLocale: string,
): boolean {
  return unit.pronunciation.every((item) => {
    if (item.annotations === undefined) return true;
    const notation = audioLocale.startsWith("zh")
      ? "pinyin"
      : audioLocale.startsWith("en")
        ? "ipa"
        : null;
    if (!notation || item.text !== item.text.normalize("NFC")) return false;
    const spans = phoneticSpans(item.text, notation);
    if (!spans.length || spans.length !== item.annotations.length) return false;
    const revision = phoneticSourceRevision(item.text);
    return item.annotations.every(
      (annotation, i) =>
        annotation.startOffset === spans[i]!.startOffset &&
        annotation.endOffset === spans[i]!.endOffset &&
        annotation.notation === notation &&
        annotation.sourceRevision === revision &&
        annotation.value.length > 0 &&
        annotation.value.length <= 160 &&
        annotation.value === annotation.value.trim().normalize("NFC") &&
        !/[\p{Cc}\p{Cf}]/u.test(annotation.value),
    );
  });
}
