import { test, expect, type Page } from "@playwright/test";

test.skip(!process.env.UNIT_FIXTURE, "Native IndexedDB isolated fixture");
const owner = "8ad1418f-b184-454e-a2e8-d7e1b55969c2";
const roomId = "8ad1418f-b184-454e-a2e8-d7e1b55969c3";
const modulePath =
  "/@fs/D:/Desktop/t-i-2/outputs/polyglot-platform/apps/web/src/local-recordings.ts";
async function blank(page: Page) {
  await page.route("**/__storage_test__", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: "<!doctype html><title>Storage fixture</title>",
    }),
  );
  await page.goto("/__storage_test__");
}
test("native IndexedDB upgrade preserves old lesson bytes and isolates explicit room saves", async ({
  page,
}) => {
  await blank(page);
  const result = await page.evaluate(
    async ({ owner, roomId, modulePath }) => {
      const lesson = {
        id: "old-lesson",
        owner,
        lessonId: "lesson",
        version: 1,
        taskId: "speak",
        blob: new Blob(["original lesson bytes"], { type: "audio/webm" }),
        durationSeconds: 2,
        createdAt: "2026-10-21T00:00:00.000Z",
      };
      await new Promise<void>((resolve, reject) => {
        const req = indexedDB.open("polyglot.local-speaking", 1);
        req.onupgradeneeded = () => {
          const s = req.result.createObjectStore("clips", { keyPath: "id" });
          s.createIndex("owner", "owner");
          s.createIndex("scope", ["owner", "lessonId", "version", "taskId"]);
          req.transaction!.objectStore("clips").add(lesson);
        };
        req.onerror = () => reject(req.error);
        req.onsuccess = () => {
          req.result.close();
          resolve();
        };
      });
      const store = await import(/* @vite-ignore */ modulePath);
      const clip = {
        id: crypto.randomUUID(),
        owner,
        roomId,
        requestId: crypto.randomUUID(),
        consentRevision: 1,
        kind: "audio",
        blob: new Blob(["room bytes"], { type: "audio/webm;codecs=opus" }),
        durationSeconds: 1,
        createdAt: "2026-10-21T00:00:00.000Z",
      };
      await store.saveRoomRecording(clip);
      const old = await store.listLocalRecordings(lesson);
      const saved = await store.listRoomRecordings(owner, roomId);
      const foreign = await store.listRoomRecordings(
        crypto.randomUUID(),
        roomId,
      );
      const otherRoom = await store.listRoomRecordings(
        owner,
        crypto.randomUUID(),
      );
      const errors = [];
      for (const action of [
        () =>
          store.saveRoomRecording({
            ...clip,
            blob: new Blob(["overwrite"], { type: "audio/webm" }),
          }),
        () => store.deleteRoomRecording(crypto.randomUUID(), roomId, clip.id),
        () => store.deleteRoomRecording(owner, crypto.randomUUID(), clip.id),
      ]) {
        try {
          await action();
          errors.push("unexpected success");
        } catch (e: any) {
          errors.push(typeof e.code === "string" ? e.code : e.name);
        }
      }
      const aborted = new AbortController();
      aborted.abort(new DOMException("Aborted", "AbortError"));
      try {
        await store.saveRoomRecording(
          { ...clip, id: crypto.randomUUID() },
          aborted.signal,
        );
        errors.push("unexpected success");
      } catch (e: any) {
        errors.push(e.name);
      }
      const bytes = await saved[0].blob.text();
      await store.deleteRoomRecording(owner, roomId, clip.id);
      return {
        oldBytes: await old[0].blob.text(),
        oldCount: old.length,
        roomBytes: bytes,
        foreign: foreign.length,
        otherRoom: otherRoom.length,
        errors,
        afterDelete: (await store.listRoomRecordings(owner, roomId)).length,
      };
    },
    { owner, roomId, modulePath },
  );
  expect(result).toEqual({
    oldBytes: "original lesson bytes",
    oldCount: 1,
    roomBytes: "room bytes",
    foreign: 0,
    otherRoom: 0,
    errors: ["ConstraintError", "OWNER", "OWNER", "AbortError"],
    afterDelete: 0,
  });
});

test("native simultaneous lesson and room writes share one transactional account quota", async ({
  page,
}) => {
  await blank(page);
  const result = await page.evaluate(
    async ({ owner, roomId, modulePath }) => {
      const store = await import(/* @vite-ignore */ modulePath);
      const lesson = {
        id: "",
        owner,
        lessonId: "lesson",
        version: 1,
        taskId: "speak",
        blob: new Blob([new Uint8Array(3 * 1024 * 1024)], {
          type: "audio/webm",
        }),
        durationSeconds: 180,
        createdAt: "2026-10-21T00:00:00.000Z",
      };
      for (let i = 0; i < 6; i++)
        await store.saveLocalRecording({ ...lesson, id: `seed-${i}` });
      const clip = {
        id: crypto.randomUUID(),
        owner,
        roomId,
        requestId: crypto.randomUUID(),
        consentRevision: 1,
        kind: "video",
        blob: new Blob([new Uint8Array(32 * 1024 * 1024)], {
          type: "video/webm",
        }),
        durationSeconds: 120,
        createdAt: lesson.createdAt,
      };
      const outcomes = await Promise.allSettled([
        store.saveRoomRecording(clip),
        store.saveLocalRecording({ ...lesson, id: "racing-lesson" }),
      ]);
      const rooms = await store.listRoomRecordings(owner, roomId);
      const lessons = await store.listLocalRecordings(lesson);
      const bytes = [...rooms, ...lessons].reduce(
        (n, item) => n + item.blob.size,
        0,
      );
      const foreign = crypto.randomUUID();
      await store.saveRoomRecording({
        ...clip,
        id: crypto.randomUUID(),
        owner: foreign,
      });
      if (rooms.length) await store.deleteRoomRecording(owner, roomId, clip.id);
      else await store.deleteLocalRecording(owner, "racing-lesson");
      await store.saveRoomRecording({ ...clip, id: crypto.randomUUID() });
      return {
        successes: outcomes.filter((x) => x.status === "fulfilled").length,
        failures: outcomes
          .filter((x) => x.status === "rejected")
          .map((x: any) => x.reason.code),
        bytes,
        foreign: (await store.listRoomRecordings(foreign, roomId)).length,
        recovered: (await store.listRoomRecordings(owner, roomId)).length,
      };
    },
    { owner, roomId, modulePath },
  );
  expect(result.successes).toBe(1);
  expect(result.failures).toEqual(["QUOTA"]);
  expect(result.bytes).toBeLessThanOrEqual(50 * 1024 * 1024);
  expect(result.foreign).toBe(1);
  expect(result.recovered).toBe(1);
});

test("native blocked upgrade can be aborted without saving late bytes or deleting old clips", async ({
  page,
}) => {
  await blank(page);
  const result = await page.evaluate(
    async ({ owner, roomId, modulePath }) => {
      const old = await new Promise<IDBDatabase>((resolve, reject) => {
        const req = indexedDB.open("polyglot.local-speaking", 1);
        req.onupgradeneeded = () => {
          const s = req.result.createObjectStore("clips", { keyPath: "id" });
          s.createIndex("owner", "owner");
          s.createIndex("scope", ["owner", "lessonId", "version", "taskId"]);
          req
            .transaction!.objectStore("clips")
            .add({
              id: "blocked-old",
              owner,
              lessonId: "old",
              version: 1,
              taskId: "old",
              blob: new Blob(["blocked old bytes"], { type: "audio/webm" }),
              durationSeconds: 1,
              createdAt: "2026-10-21T00:00:00.000Z",
            });
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
      const store = await import(/* @vite-ignore */ modulePath);
      const controller = new AbortController();
      old.onversionchange = () =>
        controller.abort(new DOMException("Aborted", "AbortError"));
      let error = "";
      try {
        await store.saveRoomRecording(
          {
            id: crypto.randomUUID(),
            owner,
            roomId,
            requestId: crypto.randomUUID(),
            consentRevision: 1,
            kind: "audio",
            blob: new Blob(["late"], { type: "audio/webm" }),
            durationSeconds: 1,
            createdAt: "2026-10-21T00:00:00.000Z",
          },
          controller.signal,
        );
      } catch (e: any) {
        error = e.name;
      }
      old.close();
      return {
        error,
        clips: (await store.listRoomRecordings(owner, roomId)).length,
        oldBytes: await (
          await store.listLocalRecordings({
            owner,
            lessonId: "old",
            version: 1,
            taskId: "old",
          })
        )[0].blob.text(),
      };
    },
    { owner, roomId, modulePath },
  );
  expect(result).toEqual({
    error: "AbortError",
    clips: 0,
    oldBytes: "blocked old bytes",
  });
});

test("native room history pages20 newest records without crossing room or duplicating ties", async ({
  page,
}) => {
  await blank(page);
  const result = await page.evaluate(
    async ({ owner, roomId, modulePath }) => {
      const store = await import(/* @vite-ignore */ modulePath);
      const clip = {
        owner,
        roomId,
        requestId: crypto.randomUUID(),
        consentRevision: 1,
        kind: "audio",
        blob: new Blob(["tiny"], { type: "audio/webm" }),
        durationSeconds: 1,
        createdAt: "2026-10-21T00:00:00.000Z",
      };
      const ids = [];
      for (let i = 0; i < 21; i++) {
        const id = `00000000-0000-4000-8000-${String(i).padStart(12, "0")}`;
        ids.push(id);
        await store.saveRoomRecording({ ...clip, id });
      }
      await store.saveRoomRecording({
        ...clip,
        id: crypto.randomUUID(),
        roomId: crypto.randomUUID(),
      });
      const a = await store.listRoomRecordings(owner, roomId);
      const b = await store.listRoomRecordings(owner, roomId, a.at(-1));
      return {
        first: a.length,
        second: b.length,
        actual: [...a, ...b].map((x) => x.id),
        expected: ids.sort().reverse(),
      };
    },
    { owner, roomId, modulePath },
  );
  expect(result.first).toBe(20);
  expect(result.second).toBe(1);
  expect(result.actual).toEqual(result.expected);
});
