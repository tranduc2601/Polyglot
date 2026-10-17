import type { LearningUnit } from "../../packages/contracts/learning-unit.js";
import type { WritingPractice } from "../../packages/contracts/productive-work.js";
import { AppError } from "../../packages/runtime/security.js";

export function validateWritingPractice(
  task: LearningUnit["tasks"][number],
  language: string,
  practice: WritingPractice | null,
  submitting: boolean,
) {
  if (
    task.kind !== "writing" ||
    !task.practiceTier ||
    task.practiceTier === "paragraph"
  )
    throw new AppError(
      422,
      "WORK_PRACTICE_INVALID",
      "Bài tập này không hỗ trợ dữ liệu nét vẽ.",
    );
  if (Buffer.byteLength(JSON.stringify(practice), "utf8") > 32768)
    throw new AppError(
      422,
      "WORK_DRAWING_LIMIT",
      "Bản vẽ quá lớn. Hãy giảm số nét hoặc điểm.",
    );
  if (!practice) return;
  const drawing = practice.drawing;
  let complete = false;
  if (drawing?.kind === "guided-hanzi") {
    const characters = task.model.match(/\p{Script=Han}/gu) ?? [];
    if (
      language !== "zh" ||
      new Set(drawing.glyphs.map((glyph) => glyph.index)).size !==
        drawing.glyphs.length ||
      drawing.glyphs.some(
        (glyph) =>
          characters[glyph.index] !== glyph.character ||
          glyph.correctStrokes > glyph.expectedStrokes,
      )
    )
      throw new AppError(
        422,
        "WORK_PRACTICE_INVALID",
        "Nét vẽ không khớp mẫu của nhiệm vụ.",
      );
    complete =
      characters.length > 0 &&
      drawing.glyphs.length === characters.length &&
      drawing.glyphs.every(
        (glyph) => glyph.correctStrokes === glyph.expectedStrokes,
      );
  } else if (drawing?.kind === "freehand") {
    if (language === "zh")
      throw new AppError(
        422,
        "WORK_PRACTICE_INVALID",
        "Bài chữ Hán cần đúng kiểu luyện nét.",
      );
    if (drawing.strokes.reduce((sum, stroke) => sum + stroke.length, 0) > 2048)
      throw new AppError(
        422,
        "WORK_DRAWING_LIMIT",
        "Bản vẽ quá lớn. Hãy giảm số nét hoặc điểm.",
      );
    complete = drawing.strokes.length > 0;
  }
  if (submitting && practice.mode !== "typing" && !complete)
    throw new AppError(
      422,
      "WORK_DRAWING_INCOMPLETE",
      "Hãy hoàn thành phần viết tay trước khi nộp.",
    );
}
