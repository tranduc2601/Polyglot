import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { openDatabase } from "../packages/runtime/database.js";
import { createLearningRepository } from "../apps/learning/repository.js";
import { lessons } from "../apps/learning/content.js";
import { publishFixtureCurriculum } from "./fixtures/curriculum-head.js";

test("checkpoint migration: preserve legacy records and enforce owned, immutable checkpoint state in real embedded SQL", async (t) => {
  const { migrateCourseCheckpoints } =
    await import("../apps/learning/checkpoint-migration.js");
  const db = await openDatabase({ name: "checkpoint-migration-source" });
  try {
    await createLearningRepository(db);
    const units = lessons.filter((l) => l.courseId === "en-everyday");
    const releaseId = await publishFixtureCurriculum(db, "en-everyday", units);
    const owner = randomUUID(),
      other = randomUUID(),
      legacy = randomUUID();
    await db.query(
      "INSERT INTO enrollments(id,user_id,course_id,language,release_id) VALUES($1,$2,'en-everyday','en',$3)",
      [randomUUID(), owner, releaseId],
    );
    await db.query(
      "INSERT INTO learning_attempts(id,user_id,course_id,lesson_id,language,mode,content,expires_at) VALUES($1,$2,'en-everyday','placement-en-everyday','en','placement',$3,now()+interval '1 minute')",
      [legacy, owner, JSON.stringify(units[0])],
    );
    const before = await db.query(
      "SELECT version,checksum FROM schema_migrations ORDER BY version",
    );
    const legacyBefore = (
      await db.query("SELECT * FROM learning_attempts WHERE id=$1", [legacy])
    ).rows[0]!;
    await migrateCourseCheckpoints(db);
    await t.test(
      "legacy migration checksums, attempts and prior access survive; rerunning cannot grandfather new enrollments",
      async () => {
        const after = await db.query(
          "SELECT version,checksum FROM schema_migrations WHERE version<>'learning-010' ORDER BY version",
        );
        assert.deepEqual(after.rows, before.rows);
        const kept = (
          await db.query("SELECT * FROM learning_attempts WHERE id=$1", [
            legacy,
          ])
        ).rows[0]!;
        for (const [key, value] of Object.entries(legacyBefore))
          assert.deepEqual(kept[key], value, key);
        assert.equal(kept.scope, "placement");
        const grants = await db.query(
          "SELECT target_course_id,source_kind FROM course_access_grants WHERE user_id=$1",
          [owner],
        );
        assert.deepEqual(grants.rows, [
          { target_course_id: "en-everyday", source_kind: "legacy" },
        ]);
        await db.query(
          "INSERT INTO enrollments(id,user_id,course_id,language,release_id) VALUES($1,$2,'en-everyday','en',$3)",
          [randomUUID(), other, releaseId],
        );
        await migrateCourseCheckpoints(db);
        assert.equal(
          (
            await db.query(
              "SELECT 1 FROM course_access_grants WHERE user_id=$1",
              [other],
            )
          ).rows.length,
          0,
        );
      },
    );
    await t.test(
      "legacy placement writers keep working after the additive scope migration",
      async () => {
        const id = randomUUID();
        await db.query(
          "INSERT INTO learning_attempts(id,user_id,course_id,lesson_id,language,mode,content,expires_at) VALUES($1,$2,'en-everyday','placement-en-everyday','en','placement',$3,now()+interval '1 minute')",
          [id, owner, JSON.stringify(units[0])],
        );
        assert.equal(
          (
            await db.query("SELECT scope FROM learning_attempts WHERE id=$1", [
              id,
            ])
          ).rows[0]!.scope,
          "placement",
        );
      },
    );
    const snapshot = {
      kind: "course-checkpoint",
      form: { releaseId, courseId: "en-everyday" },
    };
    const insert = (
      id: string,
      userId = owner,
      changes: {
        scope?: string;
        lessonId?: string | null;
        releaseId?: string | null;
        content?: unknown;
      } = {},
    ) =>
      db.query(
        "INSERT INTO learning_attempts(id,user_id,course_id,lesson_id,language,mode,content,expires_at,scope,checkpoint_release_id) VALUES($1,$2,'en-everyday',$3,'en','exam',$4,now()-interval '1 second',$5,$6)",
        [
          id,
          userId,
          changes.lessonId ?? null,
          JSON.stringify(changes.content ?? snapshot),
          changes.scope ?? "course-checkpoint",
          changes.releaseId === undefined ? releaseId : changes.releaseId,
        ],
      );
    const checkpoint = randomUUID();
    await t.test(
      "checkpoint answers cannot claim a saved revision without a server acceptance timestamp",
      async () => {
        await assert.rejects(
          db.query(
            "INSERT INTO learning_attempts(id,user_id,course_id,lesson_id,language,mode,content,expires_at,scope,checkpoint_release_id,saved_answers,answer_revision) VALUES($1,$2,'en-everyday',NULL,'en','exam',$3,now()+interval '1 minute','course-checkpoint',$4,$5,1)",
            [
              randomUUID(),
              randomUUID(),
              JSON.stringify(snapshot),
              releaseId,
              JSON.stringify({ question: "answer" }),
            ],
          ),
        );
      },
    );
    await t.test(
      "checkpoint has a real release and null lesson; malformed scopes and receipt ownership fail closed",
      async () => {
        await insert(checkpoint);
        assert.equal(
          (
            await db.query(
              "SELECT lesson_id FROM learning_attempts WHERE id=$1",
              [checkpoint],
            )
          ).rows[0]!.lesson_id,
          null,
        );
        await assert.rejects(
          insert(randomUUID(), other, { lessonId: "fake-checkpoint" }),
        );
        await assert.rejects(insert(randomUUID(), other, { releaseId: null }));
        await assert.rejects(
          insert(randomUUID(), other, {
            content: { kind: "course-checkpoint" },
          }),
        );
        await assert.rejects(
          insert(randomUUID(), other, { content: { form: snapshot.form } }),
        );
        await assert.rejects(insert(randomUUID(), other, { scope: "lesson" }));
        await assert.rejects(
          db.query(
            "INSERT INTO checkpoint_issue_receipts(user_id,request_id,payload_hash,attempt_id) VALUES($1,$2,$3,$4)",
            [other, randomUUID(), "a".repeat(64), checkpoint],
          ),
        );
      },
    );
    await t.test(
      "expired but unsettled checkpoint still occupies its unique slot; cancellation frees it",
      async () => {
        await assert.rejects(insert(randomUUID()));
        await db.query(
          "UPDATE learning_attempts SET cancelled_at=now() WHERE id=$1",
          [checkpoint],
        );
        const next = randomUUID();
        await insert(next);
        await assert.rejects(
          db.query(
            "UPDATE learning_attempts SET expires_at=now()+interval '1 day' WHERE id=$1",
            [next],
          ),
        );
        await assert.rejects(
          db.query("UPDATE learning_attempts SET content='{}' WHERE id=$1", [
            next,
          ]),
        );
        await db.query(
          "UPDATE learning_attempts SET cancelled_at=now() WHERE id=$1",
          [next],
        );
      },
    );
    await t.test(
      "course grants are unique and immutable without rewriting prior access",
      async () => {
        await db.query(
          "INSERT INTO course_access_grants(user_id,target_course_id,source_course_id,source_attempt_id,source_kind,policy_revision) VALUES($1,'en-a1','en-everyday',$2,'checkpoint','course-progression-v1')",
          [owner, checkpoint],
        );
        await assert.rejects(
          db.query(
            "INSERT INTO course_access_grants(user_id,target_course_id,source_course_id,source_attempt_id,source_kind,policy_revision) VALUES($1,'en-a1','en-everyday',$2,'checkpoint','course-progression-v1')",
            [owner, checkpoint],
          ),
        );
        await assert.rejects(
          db.query(
            "UPDATE course_access_grants SET policy_revision='changed' WHERE user_id=$1",
            [owner],
          ),
        );
        await assert.rejects(
          db.query("DELETE FROM course_access_grants WHERE user_id=$1", [
            owner,
          ]),
        );
        assert.equal(
          (
            await db.query(
              "SELECT 1 FROM course_access_grants WHERE user_id=$1",
              [owner],
            )
          ).rows.length,
          2,
        );
      },
    );
    await t.test(
      "owned issue receipts cannot be overwritten, deleted or reused for a different attempt",
      async () => {
        const requestId = randomUUID();
        await db.query(
          "INSERT INTO checkpoint_issue_receipts(user_id,request_id,payload_hash,attempt_id) VALUES($1,$2,$3,$4)",
          [owner, requestId, "a".repeat(64), checkpoint],
        );
        await assert.rejects(
          db.query(
            "INSERT INTO checkpoint_issue_receipts(user_id,request_id,payload_hash,attempt_id) VALUES($1,$2,$3,$4)",
            [owner, requestId, "b".repeat(64), checkpoint],
          ),
        );
        await assert.rejects(
          db.query(
            "UPDATE checkpoint_issue_receipts SET payload_hash=$2 WHERE user_id=$1",
            [owner, "b".repeat(64)],
          ),
        );
        await assert.rejects(
          db.query("DELETE FROM checkpoint_issue_receipts WHERE user_id=$1", [
            owner,
          ]),
        );
      },
    );
    await t.test(
      "skill evidence binds owner/course/release and survives later attempts without mutable updates",
      async () => {
        const write = (userId: string, courseId = "en-everyday") =>
          db.query(
            "INSERT INTO checkpoint_skill_evidence(attempt_id,user_id,course_id,release_id,bank_revision,blueprint_revision,policy_revision,assisted,skills) VALUES($1,$2,$3,$4,'items-1','source-pairs-1','course-readiness-v1',false,$5)",
            [
              checkpoint,
              userId,
              courseId,
              releaseId,
              JSON.stringify({
                reading: { status: "assessed", score: 80 },
                speaking: { status: "unassessed" },
              }),
            ],
          );
        await assert.rejects(write(other));
        await assert.rejects(write(owner, "en-a1"));
        await write(owner);
        await assert.rejects(
          db.query(
            "UPDATE checkpoint_skill_evidence SET assisted=true WHERE attempt_id=$1",
            [checkpoint],
          ),
        );
        await assert.rejects(
          db.query(
            "DELETE FROM checkpoint_skill_evidence WHERE attempt_id=$1",
            [checkpoint],
          ),
        );
        const evidence = (
          await db.query<{ assisted: boolean; skills: unknown }>(
            "SELECT assisted,skills FROM checkpoint_skill_evidence WHERE attempt_id=$1",
            [checkpoint],
          )
        ).rows[0]!;
        assert.equal(evidence.assisted, false);
        assert.deepEqual(evidence.skills, {
          reading: { status: "assessed", score: 80 },
          speaking: { status: "unassessed" },
        });
      },
    );
  } finally {
    await db.close();
  }
});
