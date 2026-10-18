import { Fragment } from "react";
import type { PhoneticAnnotation } from "../../../packages/contracts/learning-unit.js";

export function PhoneticText({
  text,
  annotations,
  show,
  legacy,
}: {
  text: string;
  annotations?: PhoneticAnnotation[];
  show: boolean;
  legacy?: string;
}) {
  if (!show) return <>{text}</>;
  if (!annotations?.length)
    return (
      <>
        {text}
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
        {prefix}
        <ruby className="phonetic-word">
          {word}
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
      {text.slice(end)}
    </>
  );
}
