import React from "react";
import type { AssessmentPassage } from "../../../packages/contracts/index.js";

export function readingParagraphs(text: string) {
  return text.replace(/\r\n?/g, "\n")
    .replace(/\s+(?=[\p{L}][\p{L}\p{M}'’-]{0,24}(?: [\p{L}][\p{L}\p{M}'’-]{0,20})?[:：]\s*\S)/gu, "\n")
    .split(/\n+/).map(line => line.trim()).filter(Boolean);
}

export function AssessmentPassageView({
  passage,
  readingLabel,
  listeningLabel,
}: {
  passage?: AssessmentPassage;
  readingLabel: string;
  listeningLabel: string;
}) {
  const listening = passage?.kind === "listening";
  const label = listening ? listeningLabel : readingLabel;
  return (
    <section className="card assessment-reading" aria-label={label}>
      <h2>{label}</h2>
      {listening ? (
        <audio
          key={passage.audio.sha256}
          controls
          preload="none"
          src={passage.audio.src}
          aria-label={label}
        />
      ) : (
        <div className="assessment-passage-body" lang={passage?.audioLocale}>
          {readingParagraphs(passage?.text ?? "").map((line, index) =>
            <p className="target-text" key={index}>{line}</p>)}
        </div>
      )}
    </section>
  );
}
