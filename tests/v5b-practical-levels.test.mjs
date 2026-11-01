import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID, createHash } from 'node:crypto';
import { readFile, mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openDatabase } from '../packages/runtime/database.js';
import { signAssertion } from '../packages/runtime/security.js';
import { createLegacyLearningApp } from './fixtures/legacy-curriculum.js';
import { installVaultLessons } from '../apps/learning/vault-lessons.js';
import { parsePackagedUnits } from '../scripts/compile-vault-lessons.mjs';
import { buildVault } from '../scripts/build-tailieu-vault-index.mjs';

test('source-attributed optional practical excerpts install in the five targeted courses', async () => {
  const bytes = await readFile(new URL('../../../TaiLieu/master-packaged-practical-cycle-foundations.md', import.meta.url));
  const hash = createHash('sha256').update(bytes).digest('hex');
  const units = parsePackagedUnits(bytes.toString('utf8'), 'master-packaged-practical-cycle-foundations.md', hash);
  assert.deepEqual(units.map(unit => unit.courseId), ['en-a1', 'en-b1', 'zh-1', 'zh-2', 'zh-5']);
  const db = await openDatabase({ name: `v5b-levels-${randomUUID()}` });
  const secret = 'test';
  const app = await createLegacyLearningApp({ db, secret, authorize: async principal => principal });
  const principal = { userId: randomUUID(), sessionId: randomUUID(), role: 'learner' };
  const headers = { authorization: `Bearer ${signAssertion(principal, secret)}` };
  try {
    assert.equal(await installVaultLessons(db, units), 5);
    for (const unit of units) {
      const response = await app.inject({ url: `/v1/courses/${unit.courseId}/supplemental-lessons`, headers });
      assert.equal(response.statusCode, 200, unit.courseId);
      const item = response.json().data.items.find(entry => entry.id === unit.id);
      assert.ok(item, unit.courseId);
      assert.equal(item.optional, true);
      assert.equal(item.sourceResourceId, unit.vaultSource.resourceId);
      assert.ok(unit.questions.length >= 3);
    }
  } finally { await app.close(); await db.close(); }
});

test('each practical excerpt is indexed and linked to its exact source document', async () => {
  const root = await mkdtemp(join(tmpdir(), 'v5b-practical-levels-'));
  try {
    const source = await readFile(new URL('../../../TaiLieu/master-packaged-practical-cycle-foundations.md', import.meta.url));
    const input = join(root, 'input'), output = join(root, 'output');
    await mkdir(input);
    await writeFile(join(input, 'master-packaged-practical-cycle-foundations.md'), source);
    const catalog = await buildVault({ sourceRoot: input, outputRoot: output });
    const { lessons } = JSON.parse(await readFile(join(output, 'lessons.json'), 'utf8'));
    assert.equal(lessons.length, 5);
    assert.deepEqual(catalog.warnings, []);
    for (const lesson of lessons) {
      const resource = catalog.items.find(item => item.id === lesson.vaultSource.resourceId);
      assert.ok(resource);
      assert.equal(resource.sourceHash, lesson.vaultSource.sourceHash);
    }
  } finally { await rm(root, { recursive: true, force: true }); }
});
