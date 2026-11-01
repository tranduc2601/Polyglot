import { useEffect, useState } from "react";
import type { Locale } from "../../../packages/contracts/index.js";
import type { WritingPractice } from "../../../packages/contracts/productive-work.js";
import { Handwriting } from "./handwriting.js";
import { FreehandPad } from "./freehand-pad.js";
import { writingCopy } from "./writing-copy.js";

export function WritingPad({
  practice,
  onChange,
  model,
  language,
  userId,
  scope,
  locale,
  disabled,
}: {
  practice: WritingPractice;
  onChange: (practice: WritingPractice) => void;
  model: string;
  language: string;
  userId: string;
  scope: string;
  locale: Locale;
  disabled: boolean;
}) {
  const c = writingCopy(locale);
  const [activated, setActivated] = useState(practice.mode !== "typing"),
    [index, setIndex] = useState(0);
  useEffect(() => {
    if (practice.mode !== "typing") setActivated(true);
  }, [practice.mode]);
  if (!activated && practice.mode === "typing") return null;
  const characters = model.match(/\p{Script=Han}/gu) ?? [];
  return (
    <div
      className="writing-pad-container"
      hidden={practice.mode === "typing"}
      inert={disabled}
      style={{ width: "100%", minWidth: 0 }}
    >
      {language === "zh" ? (
        <>
          {characters.length > 1 && (
            <div
              className="character-picker-row"
              style={{
                display: "flex",
                justifyContent: "center",
                alignItems: "center",
                marginBottom: "12px",
                width: "100%",
                minWidth: 0,
              }}
            >
              <label
                className="picker-control"
                style={{ maxWidth: "100%", flexWrap: "wrap" }}
              >
                <span className="picker-label">{c.character}:</span>
                <select
                  value={index}
                  onChange={(event) => setIndex(Number(event.target.value))}
                  style={{ minWidth: 0, maxWidth: "100%" }}
                >
                  {characters.map((character, position) => (
                    <option value={position} key={position}>
                      {position + 1}. {character}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          )}
          {characters[index] && (
            <Handwriting
              key={`${scope}:${index}`}
              character={characters[index]!}
              userId={userId}
              locale={locale}
              practiceScope={`${scope}:${index}`}
              onComplete={(result) => {
                const previous =
                  practice.drawing?.kind === "guided-hanzi"
                    ? practice.drawing.glyphs
                    : [];
                onChange({
                  ...practice,
                  drawing: {
                    kind: "guided-hanzi",
                    glyphs: [
                      ...previous.filter((glyph) => glyph.index !== index),
                      {
                        index,
                        character: result.character,
                        expectedStrokes: result.expectedStrokes,
                        correctStrokes: result.expectedStrokes,
                        mistakes: result.mistakes,
                        hints: result.hints,
                      },
                    ].sort((a, b) => a.index - b.index),
                  },
                });
              }}
            />
          )}
        </>
      ) : (
        <FreehandPad
          locale={locale}
          disabled={disabled}
          strokes={
            practice.drawing?.kind === "freehand"
              ? practice.drawing.strokes
              : []
          }
          onChange={(strokes) =>
            onChange({ ...practice, drawing: { kind: "freehand", strokes } })
          }
        />
      )}
    </div>
  );
}
