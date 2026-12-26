import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash, createHmac, randomUUID } from "node:crypto";
import { openDatabase } from "../packages/runtime/database.js";
import { createIdentityApp } from "../apps/identity/app.js";
import { createIdentityRepository } from "../apps/identity/repository.js";
import { createLearningApp } from "../apps/learning/app.js";
import { lessons } from "../apps/learning/content.js";
import { createCommunityApp } from "../apps/community/app.js";
import { createTutorApp } from "../apps/tutor/app.js";
import { createGatewayApp } from "../apps/gateway/app.js";
import { publishFixtureCurriculum } from "./fixtures/curriculum-head.js";

const ORIGIN = "http://localhost:5173";
const TEST_SECRET = "prod03a-privacy-secret-32chars-ok!";

function extractSessionCookie(setCookieHeader: string | string[] | undefined): string {
  const list = Array.isArray(setCookieHeader) ? setCookieHeader : setCookieHeader ? [setCookieHeader] : [];
  for (const item of list) {
    const match = item.match(/polyglot_session=([^;]+)/);
    if (match?.[1]) return `polyglot_session=${match[1]}`;
  }
  return "";
}

async function setupFourServiceStack(prefix: string) {
  const idDb = await openDatabase({ name: `${prefix}-identity` });
  const learnDb = await openDatabase({ name: `${prefix}-learning` });
  const commDb = await openDatabase({ name: `${prefix}-community` });
  const tutorDb = await openDatabase({ name: `${prefix}-tutor` });

  const idApp = await createIdentityApp({ db: idDb, secret: TEST_SECRET });
  const idUrl = await idApp.listen({ port: 0, host: "127.0.0.1" });

  const learnApp = await createLearningApp({
    db: learnDb,
    secret: TEST_SECRET,
    services: { identity: idUrl },
    courseCheckpoints: { enabled: true },
  });
  await publishFixtureCurriculum(
    learnDb,
    "en-everyday",
    lessons.filter((l) => l.courseId === "en-everyday"),
  );
  const learnUrl = await learnApp.listen({ port: 0, host: "127.0.0.1" });

  const commApp = await createCommunityApp({
    db: commDb,
    secret: TEST_SECRET,
    services: { identity: idUrl },
  });
  const commUrl = await commApp.listen({ port: 0, host: "127.0.0.1" });

  const tutorApp = await createTutorApp({
    db: tutorDb,
    secret: TEST_SECRET,
    services: { identity: idUrl, learning: learnUrl, community: commUrl },
  });
  const tutorUrl = await tutorApp.listen({ port: 0, host: "127.0.0.1" });

  const gateway = createGatewayApp({
    services: {
      identity: idUrl,
      learning: learnUrl,
      community: commUrl,
      tutor: tutorUrl,
    },
    secret: TEST_SECRET,
    origin: ORIGIN,
  });

  return {
    dbs: { idDb, learnDb, commDb, tutorDb },
    apps: { idApp, learnApp, commApp, tutorApp, gateway },
    urls: { idUrl, learnUrl, commUrl, tutorUrl },
    async close() {
      await gateway.close();
      await tutorApp.close();
      await commApp.close();
      await learnApp.close();
      await idApp.close();
      await tutorDb.close();
      await commDb.close();
      await learnDb.close();
      await idDb.close();
    },
  };
}

test("PROD-03A Test 1: DELETE /api/v1/me erases 4-DB PII, enforces auth/password, and preserves ADR-0006 immutable rows", async () => {
  const stack = await setupFourServiceStack("erasure");
  try {
    const { gateway, learnApp, commApp, tutorApp } = stack.apps;
    const { idDb, learnDb, commDb, tutorDb } = stack.dbs;

    const regVictim = await gateway.inject({
      method: "POST",
      url: "/api/v1/auth/register",
      headers: { origin: ORIGIN },
      payload: {
        name: "Victim User",
        email: "victim-erasure@example.invalid",
        password: "VictimPassword123!",
        dateOfBirth: "1998-05-14",
      },
    });
    assert.equal(regVictim.statusCode, 201);
    const victimCookie = extractSessionCookie(regVictim.headers["set-cookie"]);
    const victimId = (regVictim.json() as { data: { user: { id: string } } }).data.user.id;

    const regPeer = await gateway.inject({
      method: "POST",
      url: "/api/v1/auth/register",
      headers: { origin: ORIGIN },
      payload: {
        name: "Peer User",
        email: "peer-erasure@example.invalid",
        password: "PeerPassword123!",
        dateOfBirth: "1997-04-12",
      },
    });
    assert.equal(regPeer.statusCode, 201);
    const peerCookie = extractSessionCookie(regPeer.headers["set-cookie"]);
    const peerId = (regPeer.json() as { data: { user: { id: string } } }).data.user.id;

    const fbRes = await gateway.inject({
      method: "POST",
      url: "/api/v1/feedback",
      headers: { origin: ORIGIN, cookie: victimCookie },
      payload: {
        requestId: randomUUID(),
        category: "suggestion",
        message: "Please keep my personal feedback private and deletable.",
      },
    });
    assert.equal(fbRes.statusCode, 201);

    await idDb.query(
      "INSERT INTO oauth_accounts(id,user_id,provider,provider_subject,access_token_enc) VALUES($1,$2,'google',$3,'enc-tok')",
      [randomUUID(), victimId, `sub-${victimId}`],
    );

    const enrollRes = await gateway.inject({
      method: "POST",
      url: "/api/v1/enrollments",
      headers: { origin: ORIGIN, cookie: victimCookie },
      payload: { courseId: "en-everyday", goals: [] },
    });
    assert.equal(enrollRes.statusCode, 201);

    const noteRes = await gateway.inject({
      method: "PUT",
      url: "/api/v1/notes",
      headers: { origin: ORIGIN, cookie: victimCookie },
      payload: { targetKind: "general", targetId: "note-1", content: "Private study note" },
    });
    assert.equal(noteRes.statusCode, 200);

    await learnDb.query(
      "INSERT INTO learning_srs_cards(user_id,item_id,course_id,lesson_id,card,due_at,last_reviewed_at,state) VALUES($1,'item-1','en-everyday','en-introductions',$2::jsonb,now(),now(),'learning')",
      [victimId, JSON.stringify({ term: "hello", language: "en", meaning: { vi: "xin chao" } })],
    );

    const releaseRow = (
      await learnDb.query<{ id: string }>(
        "SELECT release_id AS id FROM curriculum_heads WHERE course_id='en-everyday'",
      )
    ).rows[0]!;
    const cpAttemptId = randomUUID();
    await learnDb.query(
      `INSERT INTO learning_attempts(id,user_id,course_id,lesson_id,language,mode,scope,checkpoint_release_id,content,expires_at,submitted_at)
       VALUES($1,$2,'en-everyday',NULL,'en','exam','course-checkpoint',$3,$4::jsonb,now()+interval '1 hour',now())`,
      [
        cpAttemptId,
        victimId,
        releaseRow.id,
        JSON.stringify({ kind: "course-checkpoint", form: { releaseId: releaseRow.id, courseId: "en-everyday" }, questions: [] }),
      ],
    );
    await learnDb.query(
      "INSERT INTO learning_results(attempt_id,user_id,result) VALUES($1,$2,$3::jsonb)",
      [cpAttemptId, victimId, JSON.stringify({ score: 95, passed: true })],
    );
    await learnDb.query(
      "INSERT INTO course_access_grants(user_id,target_course_id,source_course_id,source_attempt_id,source_kind,policy_revision) VALUES($1,'en-everyday','en-everyday',$2,'checkpoint','policy-v1') ON CONFLICT DO NOTHING",
      [victimId, cpAttemptId],
    );

    const prefRes = await gateway.inject({
      method: "PUT",
      url: "/api/v1/rankings/preferences",
      headers: { origin: ORIGIN, cookie: victimCookie },
      payload: { optIn: true, displayName: "Victim Real Name", displayMode: "named" },
    });
    assert.equal(prefRes.statusCode, 200);

    const blockRes = await gateway.inject({
      method: "POST",
      url: "/api/v1/blocks",
      headers: { origin: ORIGIN, cookie: victimCookie },
      payload: { targetId: peerId },
    });
    assert.equal(blockRes.statusCode, 200);

    const normalMatchId = randomUUID();
    const holdMatchId = randomUUID();
    await commDb.query(
      "INSERT INTO matches(id,user_a,user_b,mode,language,state,questions,deadline) VALUES($1,$2,$3,'ranked','en','finished','[]'::jsonb,now())",
      [normalMatchId, victimId, peerId],
    );
    await commDb.query(
      "INSERT INTO room_messages(id,match_id,user_id,client_id,text) VALUES($1,$2,$3,'c1','secret chat text')",
      [randomUUID(), normalMatchId, victimId],
    );
    await commDb.query(
      "INSERT INTO ranked_results(match_id,user_id,language,ruleset,score,points) VALUES($1,$2,'en','foundation-v1',90,3)",
      [normalMatchId, victimId],
    );
    await commDb.query(
      "INSERT INTO ranking_standings(language,ruleset,user_id,points,matches) VALUES('en','foundation-v1',$1,3,1)",
      [victimId],
    );
    await commDb.query(
      "INSERT INTO matches(id,user_a,user_b,mode,language,state,questions,deadline) VALUES($1,$2,$3,'practice','en','finished','[]'::jsonb,now())",
      [holdMatchId, victimId, peerId],
    );
    await commDb.query(
      "INSERT INTO match_safety_events(match_id,actor,reason,snapshot) VALUES($1,$2,'report',$3::jsonb)",
      [holdMatchId, victimId, JSON.stringify({ match: { userA: victimId, userB: peerId }, events: [] })],
    );

    const chatRes = await gateway.inject({
      method: "POST",
      url: "/api/v1/tutor/chat",
      headers: { origin: ORIGIN, cookie: victimCookie },
      payload: {
        requestId: randomUUID(),
        scope: { kind: "product" },
        question: "How do I change the interface language?",
        locale: "en",
      },
    });
    assert.equal(chatRes.statusCode, 200);

    await tutorDb.query(
      "INSERT INTO saved_resources(id,user_id,resource_id,metadata,content) VALUES($1,$2,'res-1','{}'::jsonb,'Saved guide content')",
      [randomUUID(), victimId],
    );
    await tutorDb.query(
      "INSERT INTO tutor_history(id,user_id,lesson_id,lesson_version,question,response) VALUES($1,$2,'en-l1',1,'q','{}'::jsonb)",
      [randomUUID(), victimId],
    );

    const wrongPwdRes = await gateway.inject({
      method: "DELETE",
      url: "/api/v1/me",
      headers: { origin: ORIGIN, cookie: victimCookie },
      payload: { currentPassword: "WrongPassword999!" },
    });
    assert.ok(wrongPwdRes.statusCode === 401 || wrongPwdRes.statusCode === 403);

    const crossUserBodyRes = await gateway.inject({
      method: "DELETE",
      url: "/api/v1/me",
      headers: { origin: ORIGIN, cookie: peerCookie },
      payload: { currentPassword: "PeerPassword123!", userId: victimId },
    });
    assert.equal(crossUserBodyRes.statusCode, 400);

    const directNoKey = await learnApp.inject({
      method: "DELETE",
      url: `/v1/internal/users/${victimId}`,
    });
    assert.equal(directNoKey.statusCode, 403);

    const directWrongCaller = await commApp.inject({
      method: "DELETE",
      url: `/v1/internal/users/${victimId}`,
      headers: { "x-internal-key": TEST_SECRET, "x-service-name": "rogue" },
    });
    assert.equal(directWrongCaller.statusCode, 403);

    const directTutorNoCaller = await tutorApp.inject({
      method: "DELETE",
      url: `/v1/internal/users/${victimId}`,
      headers: { "x-internal-key": TEST_SECRET },
    });
    assert.equal(directTutorNoCaller.statusCode, 403);

    const gatewayInternalProbe = await gateway.inject({
      method: "DELETE",
      url: `/api/v1/internal/users/${victimId}`,
      headers: { origin: ORIGIN, cookie: peerCookie },
    });
    assert.equal(gatewayInternalProbe.statusCode, 403);

    const stillActive = await gateway.inject({
      method: "GET",
      url: "/api/v1/me",
      headers: { cookie: victimCookie },
    });
    assert.equal(stillActive.statusCode, 200);

    const eraseRes = await gateway.inject({
      method: "DELETE",
      url: "/api/v1/me",
      headers: { origin: ORIGIN, cookie: victimCookie },
      payload: { currentPassword: "VictimPassword123!" },
    });
    assert.equal(eraseRes.statusCode, 200);
    assert.equal((eraseRes.json() as { data: { erased: boolean; status: string } }).data.erased, true);
    assert.equal((eraseRes.json() as { data: { erased: boolean; status: string } }).data.status, "deleted");
    assert.match(String(eraseRes.headers["set-cookie"]), /polyglot_session=;\s*Path=\/.*Max-Age=0/);

    const afterMe = await gateway.inject({
      method: "GET",
      url: "/api/v1/me",
      headers: { cookie: victimCookie },
    });
    assert.equal(afterMe.statusCode, 401);

    const afterLogin = await gateway.inject({
      method: "POST",
      url: "/api/v1/auth/login",
      headers: { origin: ORIGIN },
      payload: { email: "victim-erasure@example.invalid", password: "VictimPassword123!" },
    });
    assert.equal(afterLogin.statusCode, 401);

    const userRow = (
      await idDb.query<{ email: string; name: string; date_of_birth: string | null; status: string }>(
        "SELECT email,name,date_of_birth,status FROM users WHERE id=$1",
        [victimId],
      )
    ).rows[0]!;
    assert.equal(userRow.status, "deleted");
    assert.equal(userRow.email, `deleted-${victimId}@redacted.invalid`);
    assert.equal(userRow.name, "Deleted User");
    assert.equal(userRow.date_of_birth, null);

    assert.equal((await idDb.query("SELECT 1 FROM sessions WHERE user_id=$1", [victimId])).rows.length, 0);
    assert.equal((await idDb.query("SELECT 1 FROM oauth_accounts WHERE user_id=$1", [victimId])).rows.length, 0);
    assert.equal((await idDb.query("SELECT 1 FROM product_feedback WHERE user_id=$1", [victimId])).rows.length, 0);
    const auditRows = (
      await idDb.query<{ action: string }>("SELECT action FROM account_audit WHERE target=$1 AND action='account_erased'", [victimId])
    ).rows;
    assert.equal(auditRows.length, 1);

    assert.equal((await learnDb.query("SELECT 1 FROM learning_notes WHERE user_id=$1", [victimId])).rows.length, 0);
    assert.equal((await learnDb.query("SELECT 1 FROM learning_srs_cards WHERE user_id=$1", [victimId])).rows.length, 0);
    assert.equal((await learnDb.query("SELECT 1 FROM enrollments WHERE user_id=$1", [victimId])).rows.length, 0);
    assert.equal((await learnDb.query("SELECT 1 FROM learning_results WHERE attempt_id=$1", [cpAttemptId])).rows.length, 1);
    assert.equal((await learnDb.query("SELECT 1 FROM course_access_grants WHERE user_id=$1", [victimId])).rows.length, 1);

    assert.equal((await commDb.query("SELECT 1 FROM ranking_preferences WHERE user_id=$1", [victimId])).rows.length, 0);
    assert.equal((await commDb.query("SELECT 1 FROM blocks WHERE user_id=$1 OR target_id=$1", [victimId])).rows.length, 0);
    const normMatch = (await commDb.query<{ user_a: string }>("SELECT user_a FROM matches WHERE id=$1", [normalMatchId])).rows[0]!;
    assert.notEqual(normMatch.user_a, victimId);
    const normMsg = (await commDb.query<{ user_id: string; text: string }>("SELECT user_id,text FROM room_messages WHERE match_id=$1", [normalMatchId])).rows[0]!;
    assert.equal(normMsg.user_id, normMatch.user_a);
    assert.equal(normMsg.text, "");
    const normStanding = (await commDb.query<{ user_id: string }>("SELECT user_id FROM ranking_standings WHERE user_id=$1", [normMatch.user_a])).rows;
    assert.equal(normStanding.length, 1);
    const holdEvent = (await commDb.query("SELECT 1 FROM match_safety_events WHERE match_id=$1", [holdMatchId])).rows;
    assert.equal(holdEvent.length, 1);

    assert.equal((await tutorDb.query("SELECT 1 FROM saved_resources WHERE user_id=$1", [victimId])).rows.length, 0);
    assert.equal((await tutorDb.query("SELECT 1 FROM assistant_threads WHERE user_id=$1", [victimId])).rows.length, 0);
    assert.equal((await tutorDb.query("SELECT 1 FROM assistant_messages WHERE user_id=$1", [victimId])).rows.length, 0);
    assert.equal((await tutorDb.query("SELECT 1 FROM tutor_history WHERE user_id=$1", [victimId])).rows.length, 0);
  } finally {
    await stack.close();
  }
});

test("PROD-03A Test 2: GET /api/v1/me/export aggregates all 4 DBs with backward-compatible fields and no LIMIT 200 truncation", async () => {
  const stack = await setupFourServiceStack("export");
  try {
    const { gateway } = stack.apps;
    const { learnDb, commDb, tutorDb } = stack.dbs;

    const reg = await gateway.inject({
      method: "POST",
      url: "/api/v1/auth/register",
      headers: { origin: ORIGIN },
      payload: {
        name: "Export User",
        email: "export-user@example.invalid",
        password: "ExportPassword123!",
        dateOfBirth: "1999-09-09",
      },
    });
    assert.equal(reg.statusCode, 201);
    const cookie = extractSessionCookie(reg.headers["set-cookie"]);
    const userId = (reg.json() as { data: { user: { id: string } } }).data.user.id;

    await gateway.inject({
      method: "POST",
      url: "/api/v1/feedback",
      headers: { origin: ORIGIN, cookie },
      payload: {
        requestId: randomUUID(),
        category: "other",
        message: "Export test feedback record for verification.",
      },
    });
    await gateway.inject({
      method: "POST",
      url: "/api/v1/enrollments",
      headers: { origin: ORIGIN, cookie },
      payload: { courseId: "en-everyday", goals: [] },
    });

    for (let i = 0; i < 205; i++) {
      await learnDb.query(
        "INSERT INTO learning_notes(user_id,target_kind,target_id,content) VALUES($1,'general',$2,$3)",
        [userId, `note-${i}`, `Content ${i}`],
      );
    }

    await gateway.inject({
      method: "PUT",
      url: "/api/v1/rankings/preferences",
      headers: { origin: ORIGIN, cookie },
      payload: { optIn: true, displayName: "ExportDisplay", displayMode: "named" },
    });
    const blockedId = randomUUID();
    await commDb.query("INSERT INTO blocks(user_id,target_id) VALUES($1,$2)", [userId, blockedId]);

    const exportChatRes = await gateway.inject({
      method: "POST",
      url: "/api/v1/tutor/chat",
      headers: { origin: ORIGIN, cookie },
      payload: {
        requestId: randomUUID(),
        scope: { kind: "product" },
        question: "How do I change the interface language?",
        locale: "en",
      },
    });
    assert.equal(exportChatRes.statusCode, 200);
    await tutorDb.query(
      "INSERT INTO saved_resources(id,user_id,resource_id,metadata,content) VALUES($1,$2,'res-export','{}'::jsonb,'Exported guide')",
      [randomUUID(), userId],
    );

    const exportRes = await gateway.inject({
      method: "GET",
      url: "/api/v1/me/export",
      headers: { cookie },
    });
    assert.equal(exportRes.statusCode, 200);
    const data = (exportRes.json() as { data: Record<string, unknown> }).data;

    assert.equal(data.userId, userId);
    assert.equal(data.truncated, false);
    assert.ok(Array.isArray(data.enrollments));
    assert.equal((data.enrollments as unknown[]).length, 1);
    assert.ok(Array.isArray(data.history));
    assert.ok(Array.isArray(data.notes));
    assert.equal((data.notes as unknown[]).length, 205);
    assert.ok(Array.isArray(data.srsCards));
    assert.ok("pet" in data);

    const identity = data.identity as {
      profile: Record<string, unknown>;
      sessions: Array<Record<string, unknown>>;
      oauthAccounts: Array<Record<string, unknown>>;
      feedback: Array<Record<string, unknown>>;
    };
    assert.equal(identity.profile.email, "export-user@example.invalid");
    assert.equal("password_hash" in identity.profile, false);
    assert.equal("passwordHash" in identity.profile, false);
    assert.ok(identity.sessions.length >= 1);
    assert.equal("token_hash" in identity.sessions[0]!, false);
    assert.equal(identity.feedback.length, 1);

    const community = data.community as {
      rankingPreference: { displayName: string };
      blocks: Array<{ targetId: string }>;
      reportsAuthored: unknown[];
    };
    assert.equal(community.rankingPreference.displayName, "ExportDisplay");
    assert.equal(community.blocks.length, 1);
    assert.equal(community.blocks[0]!.targetId, blockedId);
    assert.ok(Array.isArray(community.reportsAuthored));

    const tutor = data.tutor as {
      threads: unknown[];
      messages: unknown[];
      history: unknown[];
      savedResources: Array<{ resourceId: string }>;
    };
    assert.ok(tutor.threads.length >= 1);
    assert.ok(tutor.messages.length >= 1);
    assert.ok(Array.isArray(tutor.history));
    assert.equal(tutor.savedResources.length, 1);
    assert.equal(tutor.savedResources[0]!.resourceId, "res-export");
  } finally {
    await stack.close();
  }
});

test("PROD-03A Test 3: auth_limits.key uses keyed HMAC-SHA256 instead of unsalted SHA-256 while preserving cooldowns", async () => {
  const db = await openDatabase({ name: "auth-limits-hmac" });
  const hmacSecret = "keyed-hmac-secret-for-auth-limits-32";
  try {
    const repo = await createIdentityRepository(db, {
      registerMaxPerWindow: 2,
      authLimitSecret: hmacSecret,
    });
    const ip = "198.51.100.42";
    const email = "hmac-check@example.invalid";
    await repo.register({ name: "HMAC User", email, password: "CorrectPassword123!", dateOfBirth: "1995-03-15" }, ip);
    await assert.rejects(() => repo.login({ email, password: "WrongPassword123!" }, ip));

    const storedKeys = (
      await db.query<{ key: string }>("SELECT key FROM auth_limits")
    ).rows.map((r) => r.key);

    const unsaltedIpEmail = createHash("sha256").update(`${ip}:${email}`).digest("hex");
    const unsaltedEmail = createHash("sha256").update(`email:${email}`).digest("hex");
    const unsaltedReg = createHash("sha256").update(`register-ip:${ip}`).digest("hex");
    assert.ok(!storedKeys.includes(unsaltedIpEmail));
    assert.ok(!storedKeys.includes(unsaltedEmail));
    assert.ok(!storedKeys.includes(unsaltedReg));

    const keyedIpEmail = createHmac("sha256", hmacSecret).update(`${ip}:${email}`).digest("hex");
    const keyedEmail = createHmac("sha256", hmacSecret).update(`email:${email}`).digest("hex");
    const keyedReg = createHmac("sha256", hmacSecret).update(`register-ip:${ip}`).digest("hex");
    assert.ok(storedKeys.includes(keyedIpEmail));
    assert.ok(storedKeys.includes(keyedEmail));
    assert.ok(storedKeys.includes(keyedReg));

    await repo.register({ name: "Second", email: "second-hmac@example.invalid", password: "CorrectPassword123!", dateOfBirth: "1995-03-15" }, ip);
    await assert.rejects(
      () => repo.register({ name: "Third", email: "third-hmac@example.invalid", password: "CorrectPassword123!", dateOfBirth: "1995-03-15" }, ip),
      (err: unknown) => (err as { code?: string }).code === "REGISTER_COOLDOWN",
    );
  } finally {
    await db.close();
  }
});

test("PROD-03A Test 4: prune-expired-records.mjs dry-run and apply cover retention tables cleanly on PGlite", async () => {
  const { RETENTION_POLICIES, runRetentionPrune } = await import("../scripts/prune-expired-records.mjs");
  const stack = await setupFourServiceStack("prune");
  try {
    const { idDb, learnDb, commDb, tutorDb } = stack.dbs;
    const uid = randomUUID();
    const peer = randomUUID();

    await idDb.query(
      "INSERT INTO users(id,name,email,password_hash) VALUES($1,'Prune User','prune@example.invalid','hash')",
      [uid],
    );
    await idDb.query(
      "INSERT INTO oauth_states(state_hash,provider,nonce,code_verifier_enc,redirect_uri,expires_at) VALUES('old-state','google','n','enc','http://localhost/cb',now()-interval '2 days')",
    );
    await idDb.query(
      "INSERT INTO api_idempotency_keys(user_id,scope,idempotency_key,request_hash,status_code,response_body,expires_at) VALUES($1,'POST:/v1/feedback','k1','h1',201,'{}'::jsonb,now()-interval '2 days')",
      [uid],
    );
    await idDb.query(
      "INSERT INTO product_feedback(id,user_id,request_id,input_hash,category,message,created_at) VALUES($1,$2,$3,'h','bug','Old feedback message over retention window.',now()-interval '400 days')",
      [randomUUID(), uid, randomUUID()],
    );

    await learnDb.query(
      "INSERT INTO learning_work_commands(user_id,request_id,payload_hash,result,created_at) VALUES($1,$2,'h','{}'::jsonb,now()-interval '45 days')",
      [uid, randomUUID()],
    );

    const oldNormalMatch = randomUUID();
    const oldHoldMatch = randomUUID();
    await commDb.query(
      "INSERT INTO matches(id,user_a,user_b,mode,language,state,questions,deadline) VALUES($1,$2,$3,'practice','en','finished','[]'::jsonb,now()-interval '100 days')",
      [oldNormalMatch, uid, peer],
    );
    await commDb.query(
      "INSERT INTO room_messages(id,match_id,user_id,client_id,text,created_at) VALUES($1,$2,$3,'m1','expired msg',now()-interval '100 days')",
      [randomUUID(), oldNormalMatch, uid],
    );
    await commDb.query(
      "INSERT INTO matches(id,user_a,user_b,mode,language,state,questions,deadline) VALUES($1,$2,$3,'practice','en','finished','[]'::jsonb,now()-interval '100 days')",
      [oldHoldMatch, uid, peer],
    );
    await commDb.query(
      "INSERT INTO match_safety_events(match_id,actor,reason,snapshot) VALUES($1,$2,'report','{}'::jsonb)",
      [oldHoldMatch, uid],
    );
    await commDb.query(
      "INSERT INTO room_messages(id,match_id,user_id,client_id,text,created_at) VALUES($1,$2,$3,'m2','held msg',now()-interval '100 days')",
      [randomUUID(), oldHoldMatch, uid],
    );
    await commDb.query(
      "INSERT INTO cancellations(user_id,created_at) VALUES($1,now()-interval '45 days')",
      [uid],
    );
    await commDb.query(
      "INSERT INTO purged_chat_usage(user_id,created_at) VALUES($1,now()-interval '45 days')",
      [uid],
    );

    await tutorDb.query(
      "INSERT INTO tutor_help_rate(user_id,bucket,count) VALUES($1,now()-interval '45 days',3)",
      [uid],
    );
    await tutorDb.query(
      "INSERT INTO assistant_daily_requests(user_id,day,count) VALUES($1,(current_date-interval '120 days')::date,5)",
      [uid],
    );

    assert.ok(RETENTION_POLICIES.identity.some((p: { name: string }) => p.name === "expired_oauth_states"));
    assert.ok(RETENTION_POLICIES.identity.some((p: { name: string }) => p.name === "expired_idempotency_keys"));
    assert.ok(RETENTION_POLICIES.tutor.some((p: { name: string }) => p.name === "old_tutor_help_rate"));

    const dryReport = await runRetentionPrune({
      apply: false,
      clients: { identity: idDb, learning: learnDb, community: commDb, tutor: tutorDb },
    });
    assert.equal(dryReport.apply, false);

    const findEntry = (service: string, policy: string) =>
      dryReport.summary.find((s: { service: string; policy?: string }) => s.service === service && s.policy === policy);

    assert.equal(findEntry("identity", "expired_oauth_states")?.candidates, 1);
    assert.equal(findEntry("identity", "expired_oauth_states")?.deleted, 0);
    assert.equal(findEntry("identity", "expired_idempotency_keys")?.candidates, 1);
    assert.equal(findEntry("identity", "old_product_feedback")?.candidates, 1);
    assert.equal(findEntry("learning", "old_work_commands")?.candidates, 1);
    assert.equal(findEntry("community", "old_cancellations")?.candidates, 1);
    assert.equal(findEntry("community", "old_purged_chat_usage")?.candidates, 1);
    assert.equal(findEntry("community", "old_room_messages")?.candidates, 1);
    assert.equal(findEntry("tutor", "old_tutor_help_rate")?.candidates, 1);
    assert.equal(findEntry("tutor", "old_assistant_daily_requests")?.candidates, 1);

    const applyReport = await runRetentionPrune({
      apply: true,
      clients: { identity: idDb, learning: learnDb, community: commDb, tutor: tutorDb },
    });
    assert.equal(applyReport.apply, true);
    assert.equal((await commDb.query("SELECT 1 FROM room_messages WHERE match_id=$1", [oldNormalMatch])).rows.length, 0);
    assert.equal((await commDb.query("SELECT 1 FROM room_messages WHERE match_id=$1", [oldHoldMatch])).rows.length, 1);
    assert.equal((await idDb.query("SELECT 1 FROM oauth_states WHERE state_hash='old-state'")).rows.length, 0);
  } finally {
    await stack.close();
  }
});
