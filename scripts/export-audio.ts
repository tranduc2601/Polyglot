import { writeFileSync } from "node:fs";
import { lessons } from "../apps/learning/content.js";

const items = lessons.flatMap((lesson) => [
  {
    id: lesson.id,
    language: lesson.audioLocale.startsWith("zh") ? "zh" : "en",
    text: lesson.text,
  },
  ...lesson.vocabulary.map((word, i) => ({
    id: `${lesson.id}-vocabulary-${i + 1}`,
    language: lesson.audioLocale.startsWith("zh") ? "zh" : "en",
    text: word.term,
  })),
  ...(lesson.unit?.pronunciation ?? []).map((item, i) => ({
    id: `${lesson.id}-pronunciation-${i + 1}`,
    language: lesson.audioLocale.startsWith("zh") ? "zh" : "en",
    text: item.text,
  })),
  ...(lesson.unit?.teachingPoints ?? []).flatMap((point, i) =>
    point.examples.map((example, j) => ({
      id: `${lesson.id}-example-${i + 1}-${j + 1}`,
      language: lesson.audioLocale.startsWith("zh") ? "zh" : "en",
      text: example.text,
    })),
  ),
  ...(lesson.unit?.tasks ?? []).map((task) => ({
    id: `${task.id}-model`,
    language: lesson.audioLocale.startsWith("zh") ? "zh" : "en",
    text: task.model,
  })),
]);
items.push({ id: "zh-tones-ma", language: "zh", text: "妈。麻。马。骂。" });
const unique = [
  ...new Map(
    items.map((item) => [`${item.language}:${item.text}`, item]),
  ).values(),
];
const destination = process.argv[2] ?? "scripts/audio-input.json";
writeFileSync(destination, JSON.stringify(unique, null, 2) + "\n");
console.log(`Exported ${unique.length} audio texts to ${destination}`);
