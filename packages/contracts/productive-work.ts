export interface WritingPractice {
  mode: "typing" | "drawing" | "both";
  drawing?:
    | {
        kind: "guided-hanzi";
        glyphs: {
          index: number;
          character: string;
          expectedStrokes: number;
          correctStrokes: number;
          mistakes: number;
          hints: number;
        }[];
      }
    | { kind: "freehand"; strokes: [number, number][][] };
}

export function isWritingPractice(value: unknown): value is WritingPractice {
  if (!value || typeof value !== "object") return false;
  const candidate = value as WritingPractice;
  if (
    !["typing", "drawing", "both"].includes(candidate.mode) ||
    JSON.stringify(value).length > 32768
  )
    return false;
  if (candidate.drawing === undefined) return true;
  const drawing = candidate.drawing;
  if (!drawing || typeof drawing !== "object") return false;
  const integer = (value: number, max: number) =>
    Number.isInteger(value) && value >= 0 && value <= max;
  if (drawing.kind === "guided-hanzi")
    return (
      Array.isArray(drawing.glyphs) &&
      drawing.glyphs.length <= 64 &&
      drawing.glyphs.every(
        (glyph) =>
          glyph &&
          integer(glyph.index, 63) &&
          typeof glyph.character === "string" &&
          /^\p{Script=Han}$/u.test(glyph.character) &&
          integer(glyph.expectedStrokes, 100) &&
          glyph.expectedStrokes > 0 &&
          integer(glyph.correctStrokes, glyph.expectedStrokes) &&
          integer(glyph.mistakes, 1000000) &&
          integer(glyph.hints, 1000000),
      )
    );
  return (
    drawing.kind === "freehand" &&
    Array.isArray(drawing.strokes) &&
    drawing.strokes.length <= 256 &&
    drawing.strokes.reduce(
      (sum, stroke) => sum + (Array.isArray(stroke) ? stroke.length : 2049),
      0,
    ) <= 2048 &&
    drawing.strokes.every(
      (stroke) =>
        Array.isArray(stroke) &&
        stroke.length > 0 &&
        stroke.length <= 128 &&
        stroke.every(
          (point) =>
            Array.isArray(point) &&
            point.length === 2 &&
            point.every(
              (coordinate) =>
                Number.isFinite(coordinate) &&
                coordinate >= 0 &&
                coordinate <= 1,
            ),
        ),
    )
  );
}

export function writingDrawingComplete(
  practice: WritingPractice,
  model: string,
): boolean {
  const drawing = practice.drawing;
  if (drawing?.kind === "freehand") return drawing.strokes.length > 0;
  const characters = model.match(/\p{Script=Han}/gu) ?? [];
  return (
    drawing?.kind === "guided-hanzi" &&
    characters.length > 0 &&
    drawing.glyphs.length === characters.length &&
    new Set(drawing.glyphs.map((glyph) => glyph.index)).size ===
      characters.length &&
    drawing.glyphs.every(
      (glyph) =>
        glyph.character === characters[glyph.index] &&
        glyph.correctStrokes === glyph.expectedStrokes,
    )
  );
}
export interface ProductiveWork {
  practice?: WritingPractice | null;
  feedback?: WorkFeedback | null;
  id: string;
  lessonId: string;
  lessonVersion: number;
  taskId: string;
  kind: "writing" | "speaking";
  language: string;
  title: Record<string, string>;
  text: string;
  checks: boolean[];
  status: "draft" | "submitted" | "self-reviewed";
  revision: number;
  updatedAt: string;
}
export interface WorkFeedback {
  targetMatch?: {
    percent: number;
    exact: boolean;
    metric: "nfc-grapheme-edit-v1";
  };
  engine: "checks-v1";
  inputRevision: number;
  textHash: string;
  createdAt: string;
  issues: {
    code: string;
    evidence: string;
    replacement?: string;
    message: Record<string, string>;
    practice: Record<string, string>;
  }[];
  observed: { code: string; message: Record<string, string> }[];
  model: string;
  rubric: Record<string, string>[];
  focus: { text: string; pinyin?: string; guide: Record<string, string> }[];
}
export interface SaveProductiveWork {
  practice?: WritingPractice | null;
  requestId: string;
  lessonId: string;
  lessonVersion: number;
  taskId: string;
  expectedRevision: number;
  text: string;
  checks: boolean[];
  action: "save" | "submit" | "self-review";
}
export function productiveLength(text: string, unit: "words" | "characters") {
  text = text.normalize("NFC");
  return unit === "characters"
    ? [
        ...new Intl.Segmenter("und", { granularity: "grapheme" }).segment(text),
      ].filter(({ segment }) => /[\p{L}\p{N}]/u.test(segment)).length
    : (text.match(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu) ?? []).length;
}

export function writingTargetMatch(
  text: string,
  target: string,
): NonNullable<WorkFeedback["targetMatch"]> {
  if (text.length > 2048 || target.length > 1024)
    throw new RangeError("Writing target comparison is too large");
  const segmenter = new Intl.Segmenter("und", { granularity: "grapheme" });
  const graphemes = (value: string) =>
    [...segmenter.segment(value.normalize("NFC"))].map((part) => part.segment);
  const input = graphemes(text),
    expected = graphemes(target);
  let previous = Array.from(
    { length: expected.length + 1 },
    (_, index) => index,
  );
  for (let row = 1; row <= input.length; row++) {
    const current = [row];
    for (let column = 1; column <= expected.length; column++)
      current[column] = Math.min(
        current[column - 1]! + 1,
        previous[column]! + 1,
        previous[column - 1]! +
          (input[row - 1] === expected[column - 1] ? 0 : 1),
      );
    previous = current;
  }
  const distance = previous[expected.length]!,
    length = Math.max(input.length, expected.length);
  return {
    percent: length ? Math.round((1 - distance / length) * 100) : 100,
    exact: distance === 0,
    metric: "nfc-grapheme-edit-v1",
  };
}
