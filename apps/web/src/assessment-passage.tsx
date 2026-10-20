import React from "react";
import type { AssessmentPassage } from "../../../packages/contracts/index.js";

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
        <p className="target-text" lang={passage?.audioLocale}>
          {passage?.text ?? ""}
        </p>
      )}
    </section>
  );
}
