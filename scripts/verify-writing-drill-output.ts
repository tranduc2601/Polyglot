import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import { lessons, publicLesson, type ContentLesson } from '../apps/learning/content.js';
const metadata = new URL('../apps/learning/writing-character-index.json', import.meta.url);
const index = JSON.parse(await readFile(metadata, 'utf8')) as { sourceRevision: string; characters: Record<string, object>; words: Record<string, object> };
const vault = JSON.parse(await readFile(new URL('../data/vault/lessons.json', import.meta.url), 'utf8')) as { lessons: ContentLesson[] };
const gaps: string[] = [];
let glyphTargets = 0, wordTargets = 0;
for (const source of [...lessons, ...vault.lessons]) {
  const lesson = publicLesson(source);
  assert.ok(lesson.keyWordsForWriting?.length);
  assert.ok(Array.isArray(lesson.targetCharacters));
  wordTargets += lesson.keyWordsForWriting.length;
  for (const target of lesson.targetCharacters) {
    glyphTargets++;
    if (!target.pinyin || !target.meaning.en || !target.strokeCount) gaps.push(`${lesson.id}:${target.character}`);
  }
}
console.log(JSON.stringify({ canonicalLessons: lessons.length, vaultSourceLessons: vault.lessons.length, dictionaryCharacters: Object.keys(index.characters).length,
  wordContexts: Object.keys(index.words).length, indexFileBytes: (await stat(metadata)).size, sourceRevision: index.sourceRevision, wordTargets, glyphTargets, gaps }, null, 2));
assert.deepEqual(gaps, []);
