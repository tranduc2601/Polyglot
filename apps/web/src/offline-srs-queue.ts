import type { SrsCard, SrsDeck, SrsReview } from "../../../packages/contracts/srs.js";
import { computeRetrievability } from "../../../packages/contracts/fsrs-engine.js";

const DB_NAME = "polyglot-offline-srs";
const STORE_NAME = "kv";
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const memoryStore = new Map<string, string>();

async function kvGet(key: string): Promise<string | null> {
  if (typeof indexedDB === "undefined") {
    return memoryStore.get(key) ?? null;
  }
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains(STORE_NAME)) {
          req.result.createObjectStore(STORE_NAME);
        }
      };
      req.onerror = () => resolve(memoryStore.get(key) ?? null);
      req.onsuccess = () => {
        const db = req.result;
        const tx = db.transaction(STORE_NAME, "readonly");
        const getReq = tx.objectStore(STORE_NAME).get(key);
        getReq.onsuccess = () => {
          db.close();
          resolve(typeof getReq.result === "string" ? getReq.result : null);
        };
        getReq.onerror = () => {
          db.close();
          resolve(memoryStore.get(key) ?? null);
        };
      };
    } catch {
      resolve(memoryStore.get(key) ?? null);
    }
  });
}

async function kvSet(key: string, value: string): Promise<void> {
  memoryStore.set(key, value);
  if (typeof indexedDB === "undefined") return;
  await new Promise<void>((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains(STORE_NAME)) {
          req.result.createObjectStore(STORE_NAME);
        }
      };
      req.onerror = () => resolve();
      req.onsuccess = () => {
        const db = req.result;
        const tx = db.transaction(STORE_NAME, "readwrite");
        tx.objectStore(STORE_NAME).put(value, key);
        tx.oncomplete = () => {
          db.close();
          resolve();
        };
        tx.onerror = () => {
          db.close();
          resolve();
        };
      };
    } catch {
      resolve();
    }
  });
}

const deckKey = (userId: string) => `deck:${userId}`;
const queueKey = (userId: string) => `queue:${userId}`;

export async function cacheSrsDeck(userId: string, deck: SrsDeck): Promise<void> {
  await kvSet(deckKey(userId), JSON.stringify(deck));
}

export async function readCachedSrsDeck(userId: string): Promise<SrsDeck | null> {
  const raw = await kvGet(deckKey(userId));
  if (!raw) return null;
  try {
    return JSON.parse(raw) as SrsDeck;
  } catch {
    return null;
  }
}

export async function readOfflineSrsQueue(userId: string): Promise<SrsReview[]> {
  const raw = await kvGet(queueKey(userId));
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SrsReview[]) : [];
  } catch {
    return [];
  }
}

export async function enqueueOfflineSrsReview(userId: string, review: SrsReview): Promise<SrsReview[]> {
  if (!UUID_RE.test(review.requestId)) {
    throw new Error(`INVALID_REQUEST_ID: Expected UUID, got ${review.requestId}`);
  }
  const current = await readOfflineSrsQueue(userId);
  if (current.some((item) => item.requestId === review.requestId)) {
    return current;
  }
  const next = [...current, review];
  await kvSet(queueKey(userId), JSON.stringify(next));
  return next;
}

export interface OfflineSyncResult {
  synced: number;
  conflicts: number;
  remaining: number;
  stoppedEarly?: boolean;
  retryAfterMs?: number;
}

export async function flushOfflineSrsQueue(
  userId: string,
  submitFn: (
    review: SrsReview,
  ) => Promise<{ status: number; code?: string; retryAfterMs?: number }>,
): Promise<OfflineSyncResult> {
  const current = await readOfflineSrsQueue(userId);
  const keep: SrsReview[] = [];
  let synced = 0;
  let conflicts = 0;
  let stoppedEarly = false;
  let retryAfterMs: number | undefined;

  for (let i = 0; i < current.length; i++) {
    const item = current[i]!;
    try {
      const res = await submitFn(item);
      if (res.status >= 200 && res.status < 300) {
        synced += 1;
      } else if (res.status === 409) {
        conflicts += 1;
      } else if (res.status === 0 || res.status === 429 || res.status >= 500) {
        keep.push(...current.slice(i));
        stoppedEarly = true;
        if (typeof res.retryAfterMs === "number" && Number.isFinite(res.retryAfterMs)) {
          retryAfterMs = res.retryAfterMs;
        }
        break;
      } else {
        keep.push(item);
      }
    } catch {
      keep.push(...current.slice(i));
      stoppedEarly = true;
      break;
    }
  }

  await kvSet(queueKey(userId), JSON.stringify(keep));
  return {
    synced,
    conflicts,
    remaining: keep.length,
    ...(stoppedEarly ? { stoppedEarly: true } : {}),
    ...(retryAfterMs !== undefined ? { retryAfterMs } : {}),
  };
}

/**
 * Selects a focused ~3-minute micro-session (~8-10 cards):
 * prioritizes due/overdue cards sorted by lowest estimated retrievability first,
 * followed by at most 2 new unseen cards.
 */
export function selectMicroSessionCards(
  deck: SrsDeck,
  targetMinutes = 3,
  now = new Date(),
): SrsCard[] {
  const maxCards = Math.min(12, Math.max(4, Math.round(targetMinutes * 3)));
  const due: { card: SrsCard; r: number }[] = [];
  const unseen: SrsCard[] = [];

  for (const card of deck.items) {
    if (card.reviewCount === 0) {
      unseen.push(card);
    } else {
      const dueMs = Date.parse(card.dueAt);
      const elapsedDays = Math.max(0, (now.getTime() - dueMs) / 86_400_000 + Math.max(0.5, card.intervalDays));
      const r = computeRetrievability(elapsedDays, Math.max(0.5, card.stability));
      due.push({ card, r });
    }
  }

  due.sort((a, b) => a.r - b.r || a.card.dueAt.localeCompare(b.card.dueAt));
  const pickedDue = due.slice(0, maxCards).map((d) => d.card);
  const newQuota = Math.min(2, Math.max(0, maxCards - pickedDue.length));
  return [...pickedDue, ...unseen.slice(0, newQuota)];
}
