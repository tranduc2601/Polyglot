import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID, createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { openDatabase } from "../packages/runtime/database.js";
import { signAssertion } from "../packages/runtime/security.js";
import { createLearningApp } from "../apps/learning/app.js";
import { lessons } from "../apps/learning/content.js";
import { publishFixtureCurriculum } from "./fixtures/curriculum-head.js";

function recordingFixture() {
  const sample = Buffer.alloc(44 + 32000);
  sample.write("RIFF");
  sample.writeUInt32LE(sample.length - 8, 4);
  sample.write("WAVEfmt ", 8);
  sample.writeUInt32LE(16, 16);
  sample.writeUInt16LE(1, 20);
  sample.writeUInt16LE(1, 22);
  sample.writeUInt32LE(16000, 24);
  sample.writeUInt32LE(32000, 28);
  sample.writeUInt16LE(2, 32);
  sample.writeUInt16LE(16, 34);
  sample.write("data", 36);
  sample.writeUInt32LE(32000, 40);
  return sample.toString("base64");
}

test("new EN/ZH placements have ordered four sections, actual local WAVs, four-choice reading and honest skipped speaking results", async () => {
  const db = await openDatabase({ name: `placement-four-${randomUUID()}` });
  const secret = "four-skills-fixture-secret";
  const app = await createLearningApp({
    db,
    secret,
    authorize: async (principal) => principal,
  });
  const principal = {
    userId: randomUUID(),
    sessionId: randomUUID(),
    role: "learner" as const,
  };
  const headers = {
    authorization: `Bearer ${signAssertion(principal, secret)}`,
  };
  try {
    for (const courseId of ["en-everyday", "zh-foundations"]) {
      await publishFixtureCurriculum(
        db,
        courseId,
        lessons.filter((lesson) => lesson.courseId === courseId),
      );
      await app.inject({
        method: "POST",
        url: "/v1/enrollments",
        headers,
        payload: { courseId, goals: [] },
      });
      const issued = await app.inject({
        method: "POST",
        url: "/v1/placement",
        headers,
        payload: { courseId },
      });
      assert.equal(issued.statusCode, 201);
      const attempt = issued.json().data;
      assert.equal(attempt.placement.version, "four-skills-v2");
      assert.deepEqual(
        attempt.placement.sections.map(
          (section: { skill: string }) => section.skill,
        ),
        ["listening", "reading", "writing", "speaking"],
      );
      const listening = attempt.placement.sections[0];
      assert.ok(listening.questionIds.length >= 2);
      assert.equal(listening.availability, "available");
      const audio = attempt.passages.find(
        (passage: { kind?: string }) => passage.kind === "listening",
      );
      assert.equal(
        "text" in audio,
        false,
        "listening must not expose its transcript",
      );
      const wav = await readFile(
        new URL(`../apps/web/public${audio.audio.src}`, import.meta.url),
      );
      assert.equal(wav.toString("ascii", 0, 4), "RIFF");
      assert.equal(
        createHash("sha256").update(wav).digest("hex"),
        audio.audio.sha256,
      );
      assert.ok(
        wav.some((byte, i) => i >= 44 && byte !== 0),
        "actual model WAV has nonzero PCM",
      );
      const reading = attempt.placement.sections[1];
      assert.ok(reading.questionIds.length);
      assert.ok(
        attempt.questions
          .filter((q: { id: string }) => reading.questionIds.includes(q.id))
          .every(
            (q: { type: string; options: string[] }) =>
              q.type === "choice" && q.options.length === 4,
          ),
      );
      assert.ok(
        attempt.questions.every(
          (q: object) => !("answer" in q) && !("feedback" in q),
        ),
      );
      assert.equal(
        attempt.placement.sections[2].handwriting.status,
        "unassessed",
      );
      const speaking = attempt.placement.sections[3];
      assert.equal(speaking.optional, true);
      assert.ok(speaking.skipLabel.vi.includes("Micro"));
      assert.ok(speaking.modelAudio.src.endsWith(".wav"));
      const skip = await app.inject({
        method: "PUT",
        url: `/v1/attempts/${attempt.id}/placement/speaking`,
        headers,
        payload: {
          requestId: randomUUID(),
          action: "skip",
          reason: "no-microphone",
        },
      });
      assert.equal(skip.statusCode, 200);
      assert.equal(skip.json().data.status, "skipped");
      const snapshot = (
        await db.query<{
          content: {
            questions: { id: string; answer: string; skill: string }[];
          };
        }>("SELECT content FROM learning_attempts WHERE id=$1", [attempt.id])
      ).rows[0]!.content;
      const answers = Object.fromEntries(
        snapshot.questions.map((question) => [question.id, question.answer]),
      );
      const result = await app.inject({
        method: "POST",
        url: `/v1/attempts/${attempt.id}/submit`,
        headers,
        payload: { answers },
      });
      assert.equal(result.statusCode, 200);
      const grade = result.json().data;
      assert.equal(grade.skillBreakdown.listening.score, 100);
      assert.equal(grade.skillBreakdown.reading.score, 100);
      assert.equal(grade.skillBreakdown.writing.typing.score, 100);
      assert.equal(grade.skillBreakdown.writing.handwriting.score, null);
      assert.deepEqual(
        [
          grade.skillBreakdown.speaking.status,
          grade.skillBreakdown.speaking.score,
        ],
        ["skipped", null],
      );
      assert.ok(
        !grade.recommendations.some(
          (item: { skill: string }) => item.skill === "speaking",
        ),
        "missing microphone is not weakness",
      );
      const enrollment = (await app.inject({ url: "/v1/enrollments", headers }))
        .json()
        .data.find((row: { courseId: string }) => row.courseId === courseId);
      assert.deepEqual(enrollment.skillProfile.speaking, {
        status: "unassessed",
      });
      assert.equal(enrollment.skillProfile.listening.score, 100);
      const replay = await app.inject({
        method: "POST",
        url: `/v1/attempts/${attempt.id}/submit`,
        headers,
        payload: { answers },
      });
      assert.deepEqual(replay.json().data, grade);
    }
  } finally {
    await app.close();
    await db.close();
  }
});

test("speaking command reservations deduplicate across service instances; skip wins over a pending pronunciation callback and weak-skill routing excludes the skip", async () => {
  const db = await openDatabase({ name: `placement-race-${randomUUID()}` });
  const secret = "placement-race-fixture";
  let release!: () => void,
    entered!: () => void,
    calls = 0;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  const started = new Promise<void>((resolve) => {
    entered = resolve;
  });
  const pronunciation = async () => {
    calls++;
    entered();
    await gate;
    return {
      score: 85,
      provider: "fixture-acoustic",
      requiresHumanCalibration: true as const,
    };
  };
  const app = await createLearningApp({
    db,
    secret,
    authorize: async (p) => p,
    placement: { pronunciation },
  });
  const peer = await createLearningApp({
    db,
    secret,
    authorize: async (p) => p,
    placement: { pronunciation },
  });
  const principal = {
    userId: randomUUID(),
    sessionId: randomUUID(),
    role: "learner" as const,
  };
  const headers = {
    authorization: `Bearer ${signAssertion(principal, secret)}`,
  };
  try {
    await publishFixtureCurriculum(
      db,
      "en-everyday",
      lessons.filter((lesson) => lesson.courseId === "en-everyday"),
    );
    await app.inject({
      method: "POST",
      url: "/v1/enrollments",
      headers,
      payload: { courseId: "en-everyday", goals: [] },
    });
    const attempt = (
      await app.inject({
        method: "POST",
        url: "/v1/placement",
        headers,
        payload: { courseId: "en-everyday" },
      })
    ).json().data;
    const url = `/v1/attempts/${attempt.id}/placement/speaking`;
    const payload = {
      requestId: randomUUID(),
      action: "record",
      consent: true,
      wav: recordingFixture(),
    };
    const pending = app
      .inject({ method: "PUT", url, headers, payload })
      .then((response) => response);
    await started;
    assert.equal(
      (await peer.inject({ method: "PUT", url, headers, payload })).statusCode,
      429,
    );
    assert.equal(calls, 1);
    const busy = await app.inject({
      method: "PUT",
      url,
      headers,
      payload: { ...payload, requestId: randomUUID() },
    });
    assert.equal(busy.statusCode, 429);
    const stillPending = (
      await app.inject({
        url: `/v1/attempts/${attempt.id}/placement/evidence`,
        headers,
      })
    ).json().data;
    assert.equal(
      stillPending.speaking.requestId,
      payload.requestId,
      "a rejected extra recording cannot replace the accepted pending evidence",
    );
    const skipped = await peer.inject({
      method: "PUT",
      url,
      headers,
      payload: {
        requestId: randomUUID(),
        action: "skip",
        reason: "no-microphone",
      },
    });
    assert.equal(
      skipped.statusCode,
      200,
      "skip must not queue behind speech processing",
    );
    release();
    const late = await pending;
    assert.equal(late.statusCode, 200);
    assert.equal(late.json().data.reason, "superseded");
    const stored = (
      await app.inject({
        url: `/v1/attempts/${attempt.id}/placement/evidence`,
        headers,
      })
    ).json().data;
    assert.equal(stored.speaking.status, "skipped");
    const hand = await app.inject({
      method: "PUT",
      url: `/v1/attempts/${attempt.id}/placement/handwriting`,
      headers,
      payload: {
        requestId: randomUUID(),
        action: "strokes",
        strokes: [
          [
            [0, 0],
            [0.5, 1],
          ],
        ],
      },
    });
    assert.equal(hand.statusCode, 200);
    assert.equal(hand.json().data.score, null);
    const snapshot = (
      await db.query<{
        content: {
          questions: {
            id: string;
            answer: string;
            skill: string;
            options?: string[];
          }[];
        };
      }>("SELECT content FROM learning_attempts WHERE id=$1", [attempt.id])
    ).rows[0]!.content;
    const answers = Object.fromEntries(
      snapshot.questions.map((question) => [
        question.id,
        question.skill === "listening"
          ? question.options!.find((option) => option !== question.answer)!
          : question.answer,
      ]),
    );
    const grade = (
      await app.inject({
        method: "POST",
        url: `/v1/attempts/${attempt.id}/submit`,
        headers,
        payload: { answers },
      })
    ).json().data;
    assert.equal(grade.skillBreakdown.listening.score, 0);
    assert.equal(grade.skillBreakdown.writing.typing.score, 100);
    assert.equal(grade.skillBreakdown.writing.handwriting.score, null);
    assert.equal(grade.skillBreakdown.speaking.status, "skipped");
    assert.deepEqual(grade.recommendations, [
      { skill: "listening", score: 0, reason: "measured-weakness" },
    ]);
    const plan = (await app.inject({ url: "/v1/study-plan", headers })).json()
      .data;
    assert.deepEqual(
      plan.enrollments[0].placementRecommendations,
      grade.recommendations,
    );
  } finally {
    release();
    await app.close();
    await peer.close();
    await db.close();
  }
});

test("a recording queued behind another account cannot overwrite its owner's later skip", async () => {
  const db = await openDatabase({
    name: `placement-queued-skip-${randomUUID()}`,
  });
  const secret = "fixture-queued-skip-key";
  let release!: () => void,
    entered!: () => void,
    queued!: () => void,
    calls = 0;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  const started = new Promise<void>((resolve) => {
    entered = resolve;
  });
  const received = new Promise<void>((resolve) => {
    queued = resolve;
  });
  const queuedId = randomUUID();
  const app = await createLearningApp({
    db,
    secret,
    authorize: async (p) => p,
    placement: {
      pronunciation: async () => {
        calls++;
        entered();
        await gate;
        return {
          score: 85,
          provider: "fixture-acoustic",
          requiresHumanCalibration: true,
        };
      },
    },
  });
  app.addHook("preHandler", async (request) => {
    if ((request.body as { requestId?: string })?.requestId === queuedId)
      queued();
  });
  const actors = [0, 1].map(() => ({
    authorization: `Bearer ${signAssertion({ userId: randomUUID(), sessionId: randomUUID(), role: "learner" }, secret)}`,
  }));
  try {
    await publishFixtureCurriculum(
      db,
      "en-everyday",
      lessons.filter((item) => item.courseId === "en-everyday"),
    );
    const urls: string[] = [];
    for (const headers of actors) {
      await app.inject({
        method: "POST",
        url: "/v1/enrollments",
        headers,
        payload: { courseId: "en-everyday", goals: [] },
      });
      const attempt = await app.inject({
        method: "POST",
        url: "/v1/placement",
        headers,
        payload: { courseId: "en-everyday" },
      });
      assert.equal(attempt.statusCode, 201);
      urls.push(`/v1/attempts/${attempt.json().data.id}/placement/speaking`);
    }
    const record = (requestId: string) => ({
      requestId,
      action: "record",
      consent: true,
      wav: recordingFixture(),
    });
    const first = app
      .inject({
        method: "PUT",
        url: urls[0]!,
        headers: actors[0],
        payload: record(randomUUID()),
      })
      .then((value) => value);
    await started;
    const second = app
      .inject({
        method: "PUT",
        url: urls[1]!,
        headers: actors[1],
        payload: record(queuedId),
      })
      .then((value) => value);
    await received;
    await new Promise<void>((resolve) => setImmediate(resolve));
    const skipped = await app.inject({
      method: "PUT",
      url: urls[1]!,
      headers: actors[1],
      payload: {
        requestId: randomUUID(),
        action: "skip",
        reason: "no-microphone",
      },
    });
    assert.equal(skipped.statusCode, 200);
    release();
    assert.equal((await first).statusCode, 200);
    const late = await second;
    assert.equal(late.statusCode, 200);
    assert.equal(late.json().data.reason, "superseded");
    const saved = await app.inject({
      url: urls[1]!.replace("/speaking", "/evidence"),
      headers: actors[1],
    });
    assert.equal(saved.json().data.speaking.status, "skipped");
    assert.equal(saved.json().data.speaking.score, null);
    assert.equal(
      calls,
      1,
      "superseded queued recording does not consume provider work",
    );
    await db.query(
      "UPDATE learning_placement_evidence_commands SET result=NULL,lease_until=clock_timestamp()-interval '1 second' WHERE request_id=$1",
      [queuedId],
    );
    const recovered = await app.inject({
      method: "PUT",
      url: urls[1]!,
      headers: actors[1],
      payload: record(queuedId),
    });
    assert.equal(recovered.statusCode, 200);
    assert.equal(
      recovered.json().data.reason,
      "superseded",
      "lease recovery cannot revive an older command after skip",
    );
    assert.equal(calls, 1);
  } finally {
    release();
    await app.close();
    await db.close();
  }
});

test("local recognition compares words without pretending to assess pronunciation; missing model audio stays unassessed", async () => {
  const db = await openDatabase({ name: `placement-asr-${randomUUID()}` });
  const secret = "placement-recognition-fixture";
  const app = await createLearningApp({
    db,
    secret,
    authorize: async (p) => p,
    placement: {
      publicRoot: "not-a-real-public-root",
      speech: async () => ({
        transcript: "Hello. I am a student. My name is Lan.",
        engine: "fixture-asr",
        durationSeconds: 1,
      }),
    },
  });
  const headers = {
    authorization: `Bearer ${signAssertion({ userId: randomUUID(), sessionId: randomUUID(), role: "learner" }, secret)}`,
  };
  try {
    await publishFixtureCurriculum(
      db,
      "en-everyday",
      lessons.filter((lesson) => lesson.courseId === "en-everyday"),
    );
    await app.inject({
      method: "POST",
      url: "/v1/enrollments",
      headers,
      payload: { courseId: "en-everyday", goals: [] },
    });
    const attempt = (
      await app.inject({
        method: "POST",
        url: "/v1/placement",
        headers,
        payload: { courseId: "en-everyday" },
      })
    ).json().data;
    assert.equal(attempt.placement.sections[0].availability, "unavailable");
    const recorded = await app.inject({
      method: "PUT",
      url: `/v1/attempts/${attempt.id}/placement/speaking`,
      headers,
      payload: {
        requestId: randomUUID(),
        action: "record",
        consent: true,
        wav: recordingFixture(),
      },
    });
    assert.equal(recorded.statusCode, 200);
    const evidence = recorded.json().data;
    assert.equal(evidence.comparison.matched, evidence.comparison.total);
    assert.equal(evidence.reason, "recognition-only");
    assert.equal(evidence.score, null);
    const snapshot = (
      await db.query<{
        content: { questions: { id: string; answer: string }[] };
      }>("SELECT content FROM learning_attempts WHERE id=$1", [attempt.id])
    ).rows[0]!.content;
    const grade = (
      await app.inject({
        method: "POST",
        url: `/v1/attempts/${attempt.id}/submit`,
        headers,
        payload: {
          answers: Object.fromEntries(
            snapshot.questions.map((question) => [
              question.id,
              question.answer,
            ]),
          ),
        },
      })
    ).json().data;
    assert.equal(grade.skillBreakdown.listening.score, null);
    assert.equal(grade.skillBreakdown.listening.status, "unassessed");
    assert.equal(grade.skillBreakdown.speaking.score, null);
    assert.equal(grade.skillBreakdown.speaking.status, "unassessed");
    assert.deepEqual(grade.recommendations, []);
  } finally {
    await app.close();
    await db.close();
  }
});

test("configured acoustic evidence is server-owned and explicitly uncalibrated; client scores and invalid handwriting are rejected", async () => {
  const db = await openDatabase({ name: `placement-acoustic-${randomUUID()}` });
  const secret = "placement-acoustic-fixture";
  const app = await createLearningApp({
    db,
    secret,
    authorize: async (p) => p,
    placement: {
      pronunciation: async (input) => {
        assert.equal(input.locale, "en-US");
        assert.equal(input.reference, "Hello. I am a student. My name is Lan.");
        return {
          score: 86,
          provider: "fixture-acoustic",
          requiresHumanCalibration: true,
        };
      },
    },
  });
  const headers = {
    authorization: `Bearer ${signAssertion({ userId: randomUUID(), sessionId: randomUUID(), role: "learner" }, secret)}`,
  };
  try {
    await publishFixtureCurriculum(
      db,
      "en-everyday",
      lessons.filter((lesson) => lesson.courseId === "en-everyday"),
    );
    await app.inject({
      method: "POST",
      url: "/v1/enrollments",
      headers,
      payload: { courseId: "en-everyday", goals: [] },
    });
    const attempt = (
      await app.inject({
        method: "POST",
        url: "/v1/placement",
        headers,
        payload: { courseId: "en-everyday" },
      })
    ).json().data;
    const url = `/v1/attempts/${attempt.id}/placement/speaking`;
    const payload = {
      requestId: randomUUID(),
      action: "record",
      consent: true,
      wav: recordingFixture(),
    };
    assert.equal(
      (
        await app.inject({
          method: "PUT",
          url,
          headers,
          payload: { ...payload, score: 100 },
        })
      ).statusCode,
      400,
    );
    assert.equal(
      (
        await app.inject({
          method: "PUT",
          url: `/v1/attempts/${attempt.id}/placement/handwriting`,
          headers,
          payload: {
            requestId: randomUUID(),
            action: "strokes",
            strokes: [[[2, 0]]],
          },
        })
      ).statusCode,
      400,
    );
    const recorded = await app.inject({ method: "PUT", url, headers, payload });
    assert.equal(recorded.statusCode, 200);
    assert.equal(recorded.json().data.score, 86);
    assert.equal(recorded.json().data.requiresHumanCalibration, true);
    const snapshot = (
      await db.query<{
        content: { questions: { id: string; answer: string }[] };
      }>("SELECT content FROM learning_attempts WHERE id=$1", [attempt.id])
    ).rows[0]!.content;
    const grade = (
      await app.inject({
        method: "POST",
        url: `/v1/attempts/${attempt.id}/submit`,
        headers,
        payload: {
          answers: Object.fromEntries(
            snapshot.questions.map((question) => [
              question.id,
              question.answer,
            ]),
          ),
        },
      })
    ).json().data;
    assert.equal(grade.skillBreakdown.speaking.status, "assessed");
    assert.equal(grade.skillBreakdown.speaking.score, 86);
    assert.equal(grade.skillBreakdown.speaking.requiresHumanCalibration, true);
    assert.equal(
      (
        await app.inject({
          method: "PUT",
          url,
          headers,
          payload: {
            requestId: randomUUID(),
            action: "skip",
            reason: "declined",
          },
        })
      ).statusCode,
      409,
    );
  } finally {
    await app.close();
    await db.close();
  }
});

test("a provider finishing after the server deadline cannot attach a speaking score to the expired attempt", async () => {
  const db = await openDatabase({ name: `placement-late-${randomUUID()}` });
  const secret = "placement-late-fixture";
  let release!: () => void, entered!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  const started = new Promise<void>((resolve) => {
    entered = resolve;
  });
  const app = await createLearningApp({
    db,
    secret,
    authorize: async (p) => p,
    placement: {
      pronunciation: async () => {
        entered();
        await gate;
        return {
          score: 99,
          provider: "fixture-acoustic",
          requiresHumanCalibration: true,
        };
      },
    },
  });
  const headers = {
    authorization: `Bearer ${signAssertion({ userId: randomUUID(), sessionId: randomUUID(), role: "learner" }, secret)}`,
  };
  try {
    await publishFixtureCurriculum(
      db,
      "en-everyday",
      lessons.filter((lesson) => lesson.courseId === "en-everyday"),
    );
    await app.inject({
      method: "POST",
      url: "/v1/enrollments",
      headers,
      payload: { courseId: "en-everyday", goals: [] },
    });
    const attempt = (
      await app.inject({
        method: "POST",
        url: "/v1/placement",
        headers,
        payload: { courseId: "en-everyday" },
      })
    ).json().data;
    const pending = app
      .inject({
        method: "PUT",
        url: `/v1/attempts/${attempt.id}/placement/speaking`,
        headers,
        payload: {
          requestId: randomUUID(),
          action: "record",
          consent: true,
          wav: recordingFixture(),
        },
      })
      .then((response) => response);
    await started;
    await db.query(
      "UPDATE learning_attempts SET expires_at=clock_timestamp()-interval '1 second' WHERE id=$1",
      [attempt.id],
    );
    release();
    assert.equal((await pending).statusCode, 409);
    const evidence = (
      await app.inject({
        url: `/v1/attempts/${attempt.id}/placement/evidence`,
        headers,
      })
    ).json().data;
    assert.equal(evidence.speaking.score, null);
    const finalized = await app.inject({
      method: "POST",
      url: `/v1/attempts/${attempt.id}/finish`,
      headers,
      payload: {},
    });
    assert.equal(finalized.statusCode, 200);
    assert.equal(
      finalized.json().data.skillBreakdown.speaking.status,
      "unassessed",
    );
    assert.equal(finalized.json().data.skillBreakdown.speaking.score, null);
  } finally {
    release();
    await app.close();
    await db.close();
  }
});

test("placement speaking evidence rejects owner spoofing, missing consent and malformed WAV, and allows explicit no-provider submission without fake score", async () => {
  const db = await openDatabase({ name: `placement-evidence-${randomUUID()}` });
  const secret = "four-skills-evidence-test";
  const app = await createLearningApp({
    db,
    secret,
    authorize: async (principal) => principal,
  });
  const owner = {
    userId: randomUUID(),
    sessionId: randomUUID(),
    role: "learner" as const,
  };
  const headers = { authorization: `Bearer ${signAssertion(owner, secret)}` };
  try {
    await publishFixtureCurriculum(
      db,
      "en-everyday",
      lessons.filter((lesson) => lesson.courseId === "en-everyday"),
    );
    await app.inject({
      method: "POST",
      url: "/v1/enrollments",
      headers,
      payload: { courseId: "en-everyday", goals: [] },
    });
    const attempt = (
      await app.inject({
        method: "POST",
        url: "/v1/placement",
        headers,
        payload: { courseId: "en-everyday" },
      })
    ).json().data;
    const url = `/v1/attempts/${attempt.id}/placement/speaking`;
    const foreign = {
      authorization: `Bearer ${signAssertion({ ...owner, userId: randomUUID() }, secret)}`,
    };
    assert.equal(
      (
        await app.inject({
          method: "PUT",
          url,
          headers: foreign,
          payload: {
            requestId: randomUUID(),
            action: "skip",
            reason: "no-microphone",
          },
        })
      ).statusCode,
      404,
    );
    assert.equal(
      (
        await app.inject({
          method: "PUT",
          url,
          headers,
          payload: { requestId: randomUUID(), action: "record", wav: "bad" },
        })
      ).statusCode,
      400,
    );
    assert.equal(
      (
        await app.inject({
          method: "PUT",
          url,
          headers,
          payload: {
            requestId: randomUUID(),
            action: "record",
            consent: true,
            wav: "bad",
          },
        })
      ).statusCode,
      400,
    );
    const sample = Buffer.alloc(44 + 32000);
    sample.write("RIFF");
    sample.writeUInt32LE(sample.length - 8, 4);
    sample.write("WAVEfmt ", 8);
    sample.writeUInt32LE(16, 16);
    sample.writeUInt16LE(1, 20);
    sample.writeUInt16LE(1, 22);
    sample.writeUInt32LE(16000, 24);
    sample.writeUInt32LE(32000, 28);
    sample.writeUInt16LE(2, 32);
    sample.writeUInt16LE(16, 34);
    sample.write("data", 36);
    sample.writeUInt32LE(32000, 40);
    const payload = {
      requestId: randomUUID(),
      action: "record",
      consent: true,
      wav: sample.toString("base64"),
    };
    const recorded = await app.inject({ method: "PUT", url, headers, payload });
    assert.equal(recorded.statusCode, 200);
    assert.equal(recorded.json().data.score, null);
    assert.equal(
      recorded.json().data.reason,
      "assessment-provider-unavailable",
    );
    const replay = await app.inject({ method: "PUT", url, headers, payload });
    assert.deepEqual(replay.json().data, recorded.json().data);
    const changed = await app.inject({
      method: "PUT",
      url,
      headers,
      payload: {
        requestId: payload.requestId,
        action: "skip",
        reason: "declined",
      },
    });
    assert.equal(changed.statusCode, 409);
    const persisted = await db.query<{ evidence: object }>(
      "SELECT evidence FROM learning_placement_evidence WHERE attempt_id=$1",
      [attempt.id],
    );
    assert.ok(!JSON.stringify(persisted.rows).includes(payload.wav));
  } finally {
    await app.close();
    await db.close();
  }
});
