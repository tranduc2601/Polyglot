import React, { Fragment } from "react";
import type { PhoneticAnnotation } from "../../../packages/contracts/learning-unit.js";
import {
  useChineseScriptVariant,
  toTraditionalText,
  formatWithScriptVariant,
  type ChineseScriptVariant,
} from "./chinese-script-variants.js";
import { parseDialogueLine, SpeakerBadge } from "./dialogue-speech.js";

export function PhoneticText({
  text,
  annotations,
  show,
  legacy,
  scriptVariant: forcedVariant,
}: {
  text: string;
  annotations?: PhoneticAnnotation[];
  show: boolean;
  legacy?: string;
  scriptVariant?: ChineseScriptVariant;
}) {
  const [storedVariant] = useChineseScriptVariant();
  const variant = forcedVariant || storedVariant;

  const dialogue = parseDialogueLine(text);
  if (dialogue) {
    const offset = text.indexOf(dialogue.text);
    const adjustedAnnotations = annotations
      ?.map((a) => ({
        ...a,
        startOffset: Math.max(0, a.startOffset - offset),
        endOffset: Math.max(0, a.endOffset - offset),
      }))
      .filter((a) => a.endOffset > 0);

    return (
      <div className="dialogue-turn-row">
        <SpeakerBadge speaker={dialogue.speaker} />
        <span className="dialogue-turn-text">
          <PhoneticText
            text={dialogue.text}
            annotations={adjustedAnnotations}
            show={show}
            legacy={legacy}
            scriptVariant={variant}
          />
        </span>
      </div>
    );
  }

  const renderTextSegment = (str: string) => {
    if (!str) return "";
    if (variant === "simplified") return str;
    if (variant === "traditional") return toTraditionalText(str);
    return formatWithScriptVariant(str, "both");
  };

  const renderWordRuby = (word: string) => {
    if (!word) return "";
    if (variant === "simplified") return word;
    if (variant === "traditional") return toTraditionalText(word);
    const trad = toTraditionalText(word);
    if (trad === word) return word;
    return (
      <>
        {word}
        <small className="phonetic-trad-ruby">({trad})</small>
      </>
    );
  };

  if (!show) return <>{renderTextSegment(text)}</>;
  if (!annotations?.length)
    return (
      <>
        {renderTextSegment(text)}
        {legacy && <small className="phonetic-legacy">{legacy}</small>}
      </>
    );
  let end = 0;
  const parts = annotations.map((annotation, i) => {
    const prefix = text.slice(end, annotation.startOffset);
    const word = text.slice(annotation.startOffset, annotation.endOffset);
    end = annotation.endOffset;
    const value =
      annotation.notation === "ipa"
        ? `/${annotation.value}/`
        : annotation.value;
    return (
      <Fragment key={i}>
        {renderTextSegment(prefix)}
        <ruby className="phonetic-word">
          {renderWordRuby(word)}
          <rp> (</rp>
          <rt lang={annotation.notation === "pinyin" ? "zh-Latn" : "en-fonipa"}>
            {value}
          </rt>
          <rp>) </rp>
        </ruby>
      </Fragment>
    );
  });
  return (
    <>
      {parts}
      {renderTextSegment(text.slice(end))}
    </>
  );
}
