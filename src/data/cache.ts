import { openDB, type IDBPDatabase } from 'idb';

const DB_NAME = 'cinema-now';
const DB_VERSION = 1;
const STORE = 'kv';

export const TTL_MS = 6 * 60 * 60 * 1000; // 6시간

interface CacheEntry<T> {
  value: T;
  fetchedAt: number;
}

export interface CacheRead<T> {
  value: T | null;
  fetchedAt: number | null;
  isStale: boolean;
}

let dbPromise: Promise<IDBPDatabase> | null = null;

function getDb(): Promise<IDBPDatabase> {
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains(STORE)) {
          db.createObjectStore(STORE);
        }
      },
    });
  }
  return dbPromise;
}

export async function getCached<T>(key: string, ttlMs = TTL_MS): Promise<CacheRead<T>> {
  try {
    const db = await getDb();
    const raw = (await db.get(STORE, key)) as CacheEntry<T> | undefined;
    if (!raw) return { value: null, fetchedAt: null, isStale: false };
    const isStale = Date.now() - raw.fetchedAt >= ttlMs;
    return { value: raw.value, fetchedAt: raw.fetchedAt, isStale };
  } catch {
    return { value: null, fetchedAt: null, isStale: false };
  }
}

export async function setCached<T>(key: string, value: T): Promise<void> {
  try {
    const db = await getDb();
    const entry: CacheEntry<T> = { value, fetchedAt: Date.now() };
    await db.put(STORE, entry, key);
  } catch {
    /* 저장 실패는 조용히 무시 — 다음 fetch 때 다시 시도 */
  }
}

export async function clearCache(): Promise<void> {
  try {
    const db = await getDb();
    await db.clear(STORE);
  } catch {
    /* ignore */
  }
}

/** 테스트용: in-memory 인스턴스 리셋 (실제 DB는 그대로). */
export function __resetDbHandleForTests(): void {
  dbPromise = null;
}
