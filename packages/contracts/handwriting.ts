export type Point = [number, number];
export type Strokes = Point[][];
export const templates: Record<string, Strokes> = {
  人: [
    [
      [52, 18],
      [45, 45],
      [32, 65],
      [20, 80],
    ],
    [
      [49, 42],
      [60, 62],
      [78, 80],
    ],
  ],
  口: [
    [
      [25, 22],
      [25, 80],
    ],
    [
      [25, 22],
      [77, 22],
      [77, 80],
    ],
    [
      [25, 80],
      [77, 80],
    ],
  ],
  日: [
    [
      [25, 18],
      [25, 82],
    ],
    [
      [25, 18],
      [76, 18],
      [76, 82],
    ],
    [
      [25, 50],
      [76, 50],
    ],
    [
      [25, 82],
      [76, 82],
    ],
  ],
};
function resample(stroke: Point[], count = 24): Point[] {
  if (!stroke.length) return [];
  const distances = [0];
  for (let i = 1; i < stroke.length; i++)
    distances.push(
      distances[i - 1]! +
        Math.hypot(
          stroke[i]![0] - stroke[i - 1]![0],
          stroke[i]![1] - stroke[i - 1]![1],
        ),
    );
  const total = distances.at(-1)!;
  if (!total) return Array.from({ length: count }, () => stroke[0]!);
  return Array.from({ length: count }, (_, i) => {
    const target = (i / (count - 1)) * total;
    let n = 1;
    while (n < distances.length - 1 && distances[n]! < target) n++;
    const ratio =
        (target - distances[n - 1]!) / (distances[n]! - distances[n - 1]! || 1),
      a = stroke[n - 1]!,
      b = stroke[n]!;
    return [a[0] + (b[0] - a[0]) * ratio, a[1] + (b[1] - a[1]) * ratio];
  });
}
export function gradeStrokes(character: string, strokes: Strokes) {
  const model = templates[character];
  if (!model) throw new Error("Unknown template");
  let distance = 0;
  for (let s = 0; s < model.length; s++) {
    const a = resample(model[s]!),
      b = resample(strokes[s] ?? []);
    distance += b.length
      ? a.reduce(
          (sum, p, i) => sum + Math.hypot(p[0] - b[i]![0], p[1] - b[i]![1]),
          0,
        ) / a.length
      : 100;
  }
  const geometry = Math.max(0, 100 - (distance / model.length) * 2);
  const countPenalty = Math.abs(model.length - strokes.length) * 15;
  return {
    score: Math.round(Math.max(0, geometry - countPenalty)),
    expectedStrokes: model.length,
    actualStrokes: strokes.length,
    rubric: "template-geometry-v1",
    assisted: true,
    certifiedRecognition: false,
  };
}
