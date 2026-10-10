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
function open() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open("polyglot.local-speaking", 1);
    request.onupgradeneeded = () => {
      const store = request.result.createObjectStore("clips", {
        keyPath: "id",
      });
      store.createIndex("owner", "owner");
      store.createIndex("scope", ["owner", "lessonId", "version", "taskId"]);
    };
    request.onsuccess = () => {
      request.result.onversionchange = () => request.result.close();
      resolve(request.result);
    };
    request.onerror = () => reject(request.error);
  });
}
export async function listLocalRecordings(scope: RecordingScope) {
  const db = await open();
  return new Promise<LocalRecording[]>((resolve, reject) => {
    const tx = db.transaction("clips", "readonly");
    const request = tx
      .objectStore("clips")
      .index("scope")
      .getAll([scope.owner, scope.lessonId, scope.version, scope.taskId]);
    tx.oncomplete = () => {
      db.close();
      resolve(
        (request.result as LocalRecording[]).sort(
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
  const db = await open();
  return new Promise<void>((resolve, reject) => {
    const tx = db.transaction("clips", "readwrite"),
      store = tx.objectStore("clips");
    let failure: Error | null = null;
    const request = store.index("owner").getAll(clip.owner);
    request.onsuccess = () => {
      const bytes = (request.result as LocalRecording[]).reduce(
        (total, item) => total + item.blob.size,
        0,
      );
      if (bytes + clip.blob.size > LOCAL_RECORDING_LIMITS.accountBytes) {
        failure = new RecordingStorageError("QUOTA");
        tx.abort();
      } else store.add(clip);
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
export async function deleteLocalRecording(owner: string, id: string) {
  const db = await open();
  return new Promise<void>((resolve, reject) => {
    const tx = db.transaction("clips", "readwrite"),
      store = tx.objectStore("clips");
    let failure: Error | null = null;
    const request = store.get(id);
    request.onsuccess = () => {
      const clip = request.result as LocalRecording | undefined;
      if (clip && clip.owner !== owner) {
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
