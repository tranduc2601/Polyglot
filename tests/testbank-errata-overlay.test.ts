import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import {
  mkdtempSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { buildTestbankErrata } from "../scripts/build-testbank-errata.mjs";
import {
  applyTestbankErrata,
  createTestbankStore,
} from "../apps/learning/testbank-store.js";
import { openDatabase } from "../packages/runtime/database.js";
import { createService, authorizeRequests } from "../packages/runtime/http.js";
import { signAssertion } from "../packages/runtime/security.js";
import { registerTestbankRoutes } from "../apps/learning/testbank.js";

const sha = (v: string) => createHash("sha256").update(v, "utf8").digest("hex");

test("testbank errata overlay patches missing rationales by sourceHash and filters partial forms by default", async () => {
  const root = mkdtempSync(join(tmpdir(), "tb-errata-"));
  const testbankRoot = join(root, "testbank");
  const formsDir = join(testbankRoot, "forms");
  const overlayPath = join(root, "errata", "overlay.json");
  mkdirSync(formsDir, { recursive: true });

  const db = await openDatabase({ name: `errata-db-${randomUUID()}` });
  const app = createService("learning", db);
  const secret = "testbank-errata-secret-32characters!!";
  authorizeRequests(app, secret, async (p) => p);

  try {
    const idClean = "testbank-" + "1".repeat(24);
    const idNeedRationale = "testbank-" + "2".repeat(24);
    const idPartial = "testbank-" + "3".repeat(24);
    const rev1 = "a".repeat(64);
    const rev2 = "b".repeat(64);
    const rev3 = "c".repeat(64);

    const makeForm = (
      id: string,
      revision: string,
      status: "ready" | "partial",
      issues: { code: string; question?: string; line?: number }[],
      rationale: string | null,
    ) => ({
      id,
      revision,
      title: `Fixture ${id.slice(-4)}`,
      language: "en" as const,
      level: "B2",
      status,
      durationSeconds: 1800,
      timingBasis: "practice-policy-v1" as const,
      sourcePath: `testbank-${id.slice(-4)}-20-tests.md`,
      sourceHash: sha(`src-${id}`),
      sourceStartLine: 1,
      sourceEndLine: 40,
      provenance: {
        kind: "AI-SYNTHESIZED" as const,
        independentlyCalibrated: false as const,
        compilerVersion: "testbank-v1",
      },
      passages: [{ id: `${id}-p1`, kind: "reading" as const, text: "Sample text." }],
      questions:
        status === "partial"
          ? []
          : [
              {
                id: `${id}-q1`,
                sourceNumber: "1",
                prompt: "Pick alpha.",
                options: [
                  { id: "A", text: "alpha" },
                  { id: "B", text: "beta" },
                ],
                skill: "reading" as const,
                correctOption: "A",
                rationale,
              },
            ],
      subjectiveTasks: [],
      solutionMarkdown: "### Solution\nOption A matches Sample text directly.\n",
      issues,
    });

    const f1 = makeForm(idClean, rev1, "ready", [], "Explicit rationale.");
    const f2 = makeForm(
      idNeedRationale,
      rev2,
      "ready",
      [{ code: "RATIONALE_NOT_AUTHORED", question: "1", line: 12 }],
      null,
    );
    const f3 = makeForm(
      idPartial,
      rev3,
      "partial",
      [{ code: "NO_COMPLETE_OBJECTIVE_ITEMS", line: 5 }],
      null,
    );

    const writeForm = (form: ReturnType<typeof makeForm>) => {
      const raw = JSON.stringify(form);
      writeFileSync(join(formsDir, `${form.id}.${form.revision}.json`), raw, "utf8");
      return {
        id: form.id,
        revision: form.revision,
        title: form.title,
        language: form.language,
        level: form.level,
        status: form.status,
        durationSeconds: form.durationSeconds,
        timingBasis: form.timingBasis,
        sourcePath: form.sourcePath,
        sourceHash: form.sourceHash,
        sourceStartLine: form.sourceStartLine,
        sourceEndLine: form.sourceEndLine,
        questionCount: form.questions.length,
        subjectiveTaskCount: form.subjectiveTasks.length,
        passageKinds: ["reading"],
        issues: form.issues,
        provenance: form.provenance,
        contentSha256: sha(raw),
      };
    };

    const indexObj = {
      schemaVersion: 1,
      revision: sha("idx"),
      sources: [
        { sourcePath: f1.sourcePath },
        { sourcePath: f2.sourcePath },
        { sourcePath: f3.sourcePath },
      ],
      forms: [writeForm(f1), writeForm(f2), writeForm(f3)],
    };
    const indexRawBefore = JSON.stringify(indexObj);
    writeFileSync(join(testbankRoot, "index.json"), indexRawBefore, "utf8");

    const overlay = await buildTestbankErrata({
      testbankRoot,
      outputPath: overlayPath,
    });
    assert.equal(overlay.schemaVersion, 1);
    assert.equal(overlay.stats.totalForms, 3);
    assert.ok(overlay.entries[idNeedRationale]);
    assert.ok(overlay.entries[idPartial]);
    assert.equal(overlay.entries[idPartial]!.suppressByDefault, true);

    // Original compiled testbank files must remain unmodified
    assert.equal(readFileSync(join(testbankRoot, "index.json"), "utf8"), indexRawBefore);

    const store = createTestbankStore({ root: testbankRoot, errataPath: overlayPath });
    await registerTestbankRoutes(app, db, secret, { root: testbankRoot, errataPath: overlayPath });

    // Default excludes partial NO_COMPLETE_OBJECTIVE_ITEMS forms
    const defaultPage = await store.search({});
    assert.equal(defaultPage.total, 2);
    assert.equal(
      defaultPage.items.some((item) => item.id === idPartial),
      false,
    );

    const withPartialPage = await store.search({ includePartial: true });
    assert.equal(withPartialPage.total, 3);

    const patched = await store.get(idNeedRationale, rev2);
    assert.equal(patched.questions[0]!.correctOption, "A");
    assert.ok(
      typeof patched.questions[0]!.rationale === "string" &&
        patched.questions[0]!.rationale.trim().length > 0,
    );

    // Fail-closed: mismatched sourceHash stops overlay from applying
    const mismatched = applyTestbankErrata(
      { ...f2, sourceHash: sha("mutated-source") },
      overlay,
    );
    assert.equal(mismatched.questions[0]!.rationale, null);

    // HTTP includePartial filter
    const headers = {
      authorization: `Bearer ${signAssertion({ userId: randomUUID(), role: "learner", sessionId: randomUUID() }, secret)}`,
    };
    const httpDefault = await app.inject({
      method: "GET",
      url: "/v1/mock-exams",
      headers,
    });
    assert.equal(httpDefault.statusCode, 200);
    assert.equal(httpDefault.json().data.total, 2);

    const httpInclude = await app.inject({
      method: "GET",
      url: "/v1/mock-exams?includePartial=true",
      headers,
    });
    assert.equal(httpInclude.statusCode, 200);
    assert.equal(httpInclude.json().data.total, 3);
  } finally {
    await app.close();
    await db.close();
    rmSync(root, { recursive: true, force: true });
  }
});
