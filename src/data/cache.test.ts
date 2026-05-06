import { describe, it, expect, beforeEach } from 'vitest';
import { getCached, setCached, clearCache, __resetDbHandleForTests, TTL_MS } from './cache';

describe('cache (IndexedDB)', () => {
  beforeEach(async () => {
    __resetDbHandleForTests();
    await clearCache();
  });

  it('없는 키는 null 반환', async () => {
    const r = await getCached<string>('missing');
    expect(r.value).toBeNull();
    expect(r.fetchedAt).toBeNull();
    expect(r.isStale).toBe(false);
  });

  it('저장 후 읽기', async () => {
    await setCached('k1', { hello: 'world' });
    const r = await getCached<{ hello: string }>('k1');
    expect(r.value).toEqual({ hello: 'world' });
    expect(r.fetchedAt).not.toBeNull();
    expect(r.isStale).toBe(false);
  });

  it('TTL 초과 시 isStale=true (값은 유지)', async () => {
    await setCached('k2', 'data');
    const r = await getCached<string>('k2', 0); // 강제로 TTL 0
    expect(r.value).toBe('data');
    expect(r.isStale).toBe(true);
  });

  it('TTL_MS는 6시간', () => {
    expect(TTL_MS).toBe(6 * 60 * 60 * 1000);
  });
});
