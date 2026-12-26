import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { openDatabase } from "../packages/runtime/database.js";
import { signAssertion } from "../packages/runtime/security.js";
import { createLearningApp } from "../apps/learning/app.js";
import { PET_SPECIES } from "../packages/contracts/pet.js";

const secret = "pet-adopt-modal-test-secret-32chars!!";

function authHeaderFor(userId: string) {
  return {
    authorization: `Bearer ${signAssertion(
      {
        userId,
        sessionId: randomUUID(),
        role: "learner",
        ianaTimezone: "Asia/Ho_Chi_Minh",
        timezoneRevision: 1,
      },
      secret,
    )}`,
  };
}

test("multi-pet adoption supports full 4/4 collection at egg stage, rejects duplicates/invalid names/locked state", async () => {
  const db = await openDatabase({ name: `pet-adopt-${randomUUID().slice(0, 8)}` });
  const app = await createLearningApp({
    db,
    secret,
    authorize: async (p) => p,
  });

  try {
    const userId = randomUUID();
    const headers = authHeaderFor(userId);

    const first = await app.inject({
      method: "POST",
      url: "/v1/pet/adopt",
      headers,
      payload: { species: "ink_dragon", petName: "Mực" },
    });
    assert.equal(first.statusCode, 200);
    assert.deepEqual(first.json().data.ownedSpecies, ["ink_dragon"]);
    assert.equal(first.json().data.availableSpecies.length, 3);
    assert.equal(first.json().data.rosterBonusMultiplier, 1);
    assert.equal(first.json().data.pet.stage, "egg");
    assert.equal(first.json().data.pet.bondXp, 0);

    const blankName = await app.inject({
      method: "POST",
      url: "/v1/pet/collection/adopt",
      headers,
      payload: { species: "astra_fox", petName: "   " },
    });
    assert.equal(blankName.statusCode, 400);

    const ctrlName = await app.inject({
      method: "POST",
      url: "/v1/pet/collection/adopt",
      headers,
      payload: { species: "astra_fox", petName: "Bad\u0007Name" },
    });
    assert.equal(ctrlName.statusCode, 400);

    for (const [sp, name, expectedMultiplier] of [
      ["astra_fox", "Sao Mai", 1.2],
      ["celestial_owl", "Nguyệt", 1.4],
      ["dark_emperor_dragon", "Hắc Đế", 1.6],
    ] as const) {
      const res = await app.inject({
        method: "POST",
        url: "/v1/pet/collection/adopt",
        headers,
        payload: { species: sp, petName: name, setActive: true },
      });
      assert.equal(res.statusCode, 200, res.body);
      const data = res.json().data;
      assert.equal(data.pet.species, sp);
      assert.equal(data.pet.petName, name);
      assert.equal(data.pet.stage, "egg");
      assert.equal(data.pet.bondXp, 0);
      assert.equal(data.rosterBonusMultiplier, expectedMultiplier);
      assert.equal(data.inventory.star_kibble, 2, "must not duplicate starter food");
    }

    const fullSnap = (await app.inject({ method: "GET", url: "/v1/pet", headers })).json().data;
    assert.equal(fullSnap.pets.length, PET_SPECIES.length);
    assert.equal(fullSnap.rosterBonusMultiplier, 1.6);
    assert.deepEqual(fullSnap.availableSpecies, []);

    // Roster cap: duplicate species rejected with 409, unknown species with 400
    const dup = await app.inject({
      method: "POST",
      url: "/v1/pet/collection/adopt",
      headers,
      payload: { species: "astra_fox", petName: "Fox 2" },
    });
    assert.equal(dup.statusCode, 409);
    assert.equal(dup.json().error.code, "PET_SPECIES_ALREADY_OWNED");

    const unknown = await app.inject({
      method: "POST",
      url: "/v1/pet/collection/adopt",
      headers,
      payload: { species: "phoenix", petName: "Fire" },
    });
    assert.equal(unknown.statusCode, 400);

    // Separate user with locked active pet cannot adopt a second species (423 PET_LOCKED)
    const lockedUser = randomUUID();
    const lockedHeaders = authHeaderFor(lockedUser);
    await app.inject({
      method: "POST",
      url: "/v1/pet/adopt",
      headers: lockedHeaders,
      payload: { species: "astra_fox", petName: "Sleepy" },
    });
    const fiveDaysAgo = new Date(Date.now() - 120 * 3_600_000).toISOString();
    await db.query(
      `UPDATE learner_pet_collection
       SET hunger = 10, affinity = 40, vitals_at = $2, last_active_at = $2
       WHERE user_id = $1 AND is_active = TRUE`,
      [lockedUser, fiveDaysAgo],
    );
    const blocked = await app.inject({
      method: "POST",
      url: "/v1/pet/collection/adopt",
      headers: lockedHeaders,
      payload: { species: "ink_dragon", petName: "Blocked" },
    });
    assert.equal(blocked.statusCode, 423);
    assert.equal(blocked.json().error.code, "PET_LOCKED");
  } finally {
    await app.close();
    await db.close();
  }
});
