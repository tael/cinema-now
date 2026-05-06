import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { fetchWithProxy, AllProxiesFailedError, type ProxyBuilder } from './proxy';

const proxies: ProxyBuilder[] = [
  (t) => `https://p1/?u=${encodeURIComponent(t)}`,
  (t) => `https://p2/?u=${encodeURIComponent(t)}`,
  (t) => `https://p3/?u=${encodeURIComponent(t)}`,
];

describe('fetchWithProxy', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn());
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('첫 번째 프록시가 성공하면 그것을 반환한다', async () => {
    const html = '<html>'.padEnd(200, 'a');
    vi.mocked(fetch).mockResolvedValueOnce(
      new Response(html, { status: 200 }),
    );
    const result = await fetchWithProxy('https://target', { proxies });
    expect(result.viaProxyIndex).toBe(0);
    expect(result.html).toBe(html);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('첫 번째 실패 시 두 번째로 폴백한다', async () => {
    const goodHtml = '<html>'.padEnd(200, 'a');
    vi.mocked(fetch)
      .mockResolvedValueOnce(new Response('', { status: 500 }))
      .mockResolvedValueOnce(new Response(goodHtml, { status: 200 }));
    const result = await fetchWithProxy('https://target', { proxies });
    expect(result.viaProxyIndex).toBe(1);
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it('네트워크 예외도 폴백 트리거', async () => {
    const goodHtml = '<html>'.padEnd(200, 'a');
    vi.mocked(fetch)
      .mockRejectedValueOnce(new Error('network down'))
      .mockResolvedValueOnce(new Response(goodHtml, { status: 200 }));
    const result = await fetchWithProxy('https://target', { proxies });
    expect(result.viaProxyIndex).toBe(1);
  });

  it('빈 본문(64자 미만)은 실패로 간주한다', async () => {
    const goodHtml = '<html>'.padEnd(200, 'a');
    vi.mocked(fetch)
      .mockResolvedValueOnce(new Response('tiny', { status: 200 }))
      .mockResolvedValueOnce(new Response(goodHtml, { status: 200 }));
    const result = await fetchWithProxy('https://target', { proxies });
    expect(result.viaProxyIndex).toBe(1);
  });

  it('모든 프록시 실패 시 AllProxiesFailedError', async () => {
    vi.mocked(fetch)
      .mockResolvedValueOnce(new Response('', { status: 500 }))
      .mockResolvedValueOnce(new Response('', { status: 500 }))
      .mockResolvedValueOnce(new Response('', { status: 500 }));
    await expect(fetchWithProxy('https://target', { proxies })).rejects.toBeInstanceOf(
      AllProxiesFailedError,
    );
  });
});
