import { MEDIA_LIMITS } from "../../../packages/contracts/media-consent.js";
import type { PendingRoomClip } from "./room-recorder.js";

export const LOCAL_RECORDING_LIMITS = {
  clipBytes: 3 * 1024 * 1024,
  accountBytes: 50 * 1024 * 1024,
  seconds: 180,
} as const;
export interface RecordingScope {
  owner: string;
  lessonId: string;
  version: number;
  taskId: string;
}
export interface LocalRecording extends RecordingScope {
  practiceMode?: "free" | "sample";
  sampleIndex?: number;
  id: string;
  blob: Blob;
  durationSeconds: number;
  createdAt: string;
}
export class RecordingStorageError extends Error {
  constructor(public code: "QUOTA" | "INVALID" | "OWNER") {
    super(code);
  }
}
function open(signal?: AbortSignal) {
  return new Promise<IDBDatabase>((resolve, reject) => {
    if (signal?.aborted) return reject(signal.reason);
    let abandoned = false;
    const request = indexedDB.open("polyglot.local-speaking", 2);
    const finish = () => {
      clearTimeout(timer);
      signal?.removeEventListener("abort", cancel);
    };
    const cancel = () => {
      abandoned = true;
      finish();
      reject(signal?.reason ?? new Error("Local storage unavailable"));
    };
    const timer = setTimeout(cancel, 5000);
    signal?.addEventListener("abort", cancel, { once: true });
    request.onupgradeneeded = () => {
      if (abandoned) {
        request.transaction?.abort();
        return;
      }
      if (!request.result.objectStoreNames.contains("clips")) {
        const store = request.result.createObjectStore("clips", {
          keyPath: "id",
        });
        store.createIndex("owner", "owner");
        store.createIndex("scope", ["owner", "lessonId", "version", "taskId"]);
      }
      const rooms = request.result.createObjectStore("room-clips", {
        keyPath: "id",
      });
      rooms.createIndex("owner", "owner");
      rooms.createIndex("scope", ["owner", "roomId", "createdAt", "id"]);
    };
    request.onsuccess = () => {
      finish();
      if (abandoned) {
        request.result.close();
        return;
      }
      request.result.onversionchange = () => request.result.close();
      resolve(request.result);
    };
    request.onerror = () => {
      finish();
      reject(request.error);
    };
  });
}
export async function listLocalRecordings(scope: RecordingScope) {
  return list<LocalRecording>("clips", [
    scope.owner,
    scope.lessonId,
    scope.version,
    scope.taskId,
  ]);
}
export async function listRoomRecordings(
  owner: string,
  roomId: string,
  before?: Pick<PendingRoomClip, "createdAt" | "id">,
) {
  const db = await open();
  return new Promise<PendingRoomClip[]>((resolve, reject) => {
    const tx = db.transaction("room-clips", "readonly"),
      result: PendingRoomClip[] = [];
    const range = IDBKeyRange.bound(
      [owner, roomId],
      before
        ? [owner, roomId, before.createdAt, before.id]
        : [owner, roomId, []],
      false,
      !!before,
    );
    const request = tx
      .objectStore("room-clips")
      .index("scope")
      .openCursor(range, "prev");
    request.onsuccess = () => {
      const cursor = request.result;
      if (cursor) {
        result.push(cursor.value as PendingRoomClip);
        if (result.length < 20) cursor.continue();
      }
    };
    tx.oncomplete = () => {
      db.close();
      resolve(result);
    };
    tx.onabort = () => {
      db.close();
      reject(tx.error);
    };
  });
}
async function list<T extends { createdAt: string; id: string }>(
  store: string,
  scope: IDBValidKey,
) {
  const db = await open();
  return new Promise<T[]>((resolve, reject) => {
    const tx = db.transaction(store, "readonly");
    const request = tx.objectStore(store).index("scope").getAll(scope);
    tx.oncomplete = () => {
      db.close();
      resolve(
        (request.result as T[]).sort(
          (a, b) =>
            b.createdAt.localeCompare(a.createdAt) || b.id.localeCompare(a.id),
        ),
      );
    };
    tx.onabort = () => {
      db.close();
      reject(tx.error);
    };
  });
}
export async function saveLocalRecording(clip: LocalRecording) {
  if (
    !clip.owner ||
    !clip.lessonId ||
    !clip.taskId ||
    !Number.isSafeInteger(clip.version) ||
    clip.version < 1 ||
    !(clip.blob instanceof Blob) ||
    clip.blob.size === 0 ||
    clip.blob.size > LOCAL_RECORDING_LIMITS.clipBytes ||
    !Number.isFinite(clip.durationSeconds) ||
    clip.durationSeconds <= 0 ||
    clip.durationSeconds > LOCAL_RECORDING_LIMITS.seconds + 2 ||
    !/^audio\/(webm|ogg|mp4)/.test(clip.blob.type)
  )
    throw new RecordingStorageError("INVALID");
  return insert("clips", clip);
}
export async function saveRoomRecording(
  clip: PendingRoomClip,
  signal?: AbortSignal,
) {
  const uuid =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (
    !clip ||
    ![clip.id, clip.owner, clip.roomId, clip.requestId].every(
      (value) => typeof value === "string" && uuid.test(value),
    ) ||
    !Number.isSafeInteger(clip.consentRevision) ||
    clip.consentRevision < 1 ||
    !["audio", "video"].includes(clip.kind) ||
    !(clip.blob instanceof Blob) ||
    clip.blob.size <= 0 ||
    clip.blob.size > MEDIA_LIMITS.recordingBytes ||
    !new RegExp(`^${clip.kind}/(?:webm|ogg|mp4)(?:;|$)`, "i").test(
      clip.blob.type,
    ) ||
    !Number.isFinite(clip.durationSeconds) ||
    clip.durationSeconds <= 0 ||
    clip.durationSeconds > MEDIA_LIMITS.recordingSeconds ||
    typeof clip.createdAt !== "string" ||
    !Number.isFinite(Date.parse(clip.createdAt)) ||
    new Date(clip.createdAt).toISOString() !== clip.createdAt
  )
    throw new RecordingStorageError("INVALID");
  return insert("room-clips", clip, signal);
}
async function insert(
  target: string,
  clip: LocalRecording | PendingRoomClip,
  signal?: AbortSignal,
) {
  const db = await open(signal);
  return new Promise<void>((resolve, reject) => {
    const tx = db.transaction(["clips", "room-clips"], "readwrite");
    let failure: Error | null = null;
    let bytes = clip.blob.size,
      pending = 2;
    for (const name of ["clips", "room-clips"]) {
      const request = tx
        .objectStore(name)
        .index("owner")
        .openCursor(IDBKeyRange.only(clip.owner));
      request.onsuccess = () => {
        const cursor = request.result;
        if (cursor) {
          bytes += (cursor.value as LocalRecording | PendingRoomClip).blob.size;
          if (bytes > LOCAL_RECORDING_LIMITS.accountBytes) {
            failure = new RecordingStorageError("QUOTA");
            tx.abort();
          } else cursor.continue();
        } else if (--pending === 0) tx.objectStore(target).add(clip);
      };
    }
    const cancel = () => {
      try {
        tx.abort();
      } catch {}
    };
    signal?.addEventListener("abort", cancel, { once: true });
    if (signal?.aborted) cancel();
    tx.oncomplete = () => {
      signal?.removeEventListener("abort", cancel);
      db.close();
      resolve();
    };
    tx.onabort = () => {
      signal?.removeEventListener("abort", cancel);
      db.close();
      reject(failure ?? (signal?.aborted ? signal.reason : tx.error));
    };
  });
}
export async function deleteLocalRecording(owner: string, id: string) {
  return remove("clips", owner, id);
}
export async function deleteRoomRecording(
  owner: string,
  roomId: string,
  id: string,
) {
  return remove("room-clips", owner, id, roomId);
}
async function remove(
  target: string,
  owner: string,
  id: string,
  roomId?: string,
) {
  const db = await open();
  return new Promise<void>((resolve, reject) => {
    const tx = db.transaction(target, "readwrite"),
      store = tx.objectStore(target);
    let failure: Error | null = null;
    const request = store.get(id);
    request.onsuccess = () => {
      const clip = request.result as
        (LocalRecording & Partial<PendingRoomClip>) | undefined;
      if (
        clip &&
        (clip.owner !== owner ||
          (roomId !== undefined && clip.roomId !== roomId))
      ) {
        failure = new RecordingStorageError("OWNER");
        tx.abort();
      } else if (clip) store.delete(id);
    };
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onabort = () => {
      db.close();
      reject(failure ?? tx.error);
    };
  });
}
