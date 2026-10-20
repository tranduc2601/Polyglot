import assert from "node:assert/strict";
import test from "node:test";
import * as storage from "../apps/web/src/local-recordings.js";
import type { PendingRoomClip } from "../apps/web/src/room-recorder.js";

const base: PendingRoomClip = {
  id: "8ad1418f-b184-454e-a2e8-d7e1b55969c1",
  owner: "8ad1418f-b184-454e-a2e8-d7e1b55969c2",
  roomId: "8ad1418f-b184-454e-a2e8-d7e1b55969c3",
  requestId: "8ad1418f-b184-454e-a2e8-d7e1b55969c4",
  consentRevision: 1,
  kind: "audio",
  blob: new Blob(["audio"], { type: "audio/webm;codecs=opus" }),
  durationSeconds: 1,
  createdAt: "2026-10-21T00:00:00.000Z",
};
test("invalid room recordings reject before opening storage and retain independent lesson limits", async () => {
  assert.equal(typeof storage.saveRoomRecording, "function");
  for (const patch of [
    { owner: "" },
    { roomId: "foreign" },
    { requestId: "" },
    { id: "" },
    { consentRevision: 0 },
    { consentRevision: 1.5 },
    { durationSeconds: 0 },
    { durationSeconds: 120.001 },
    { durationSeconds: NaN },
    { kind: "video" },
    { createdAt: "invalid" },
    { createdAt: "2026-10-21" },
    { blob: new Blob([], { type: "audio/webm" }) },
    { blob: new Blob(["html"], { type: "text/html" }) },
    { blob: new Blob(["bad"], { type: "audio/webm-malicious" }) },
    {
      blob: new Blob([new Uint8Array(32 * 1024 * 1024 + 1)], {
        type: "audio/webm",
      }),
    },
  ]) {
    await assert.rejects(
      storage.saveRoomRecording({ ...base, ...patch } as PendingRoomClip),
      (e: unknown) =>
        e instanceof storage.RecordingStorageError && e.code === "INVALID",
    );
  }
  assert.equal(storage.LOCAL_RECORDING_LIMITS.clipBytes, 3 * 1024 * 1024);
  assert.equal(storage.LOCAL_RECORDING_LIMITS.seconds, 180);
  assert.equal(storage.LOCAL_RECORDING_LIMITS.accountBytes, 50 * 1024 * 1024);
});
test("valid room MIME and exact size duration limits reach cancellable storage without touching IndexedDB", async () => {
  const controller = new AbortController();
  controller.abort(new DOMException("Aborted", "AbortError"));
  for (const clip of [
    base,
    { ...base, blob: new Blob(["ogg"], { type: "audio/ogg;codecs=opus" }) },
    {
      ...base,
      kind: "video" as const,
      durationSeconds: 120,
      blob: new Blob([new Uint8Array(32 * 1024 * 1024)], { type: "video/mp4" }),
    },
  ]) {
    await assert.rejects(
      storage.saveRoomRecording(clip, controller.signal),
      (e: unknown) => e === controller.signal.reason,
    );
  }
});
