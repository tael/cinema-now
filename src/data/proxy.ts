/**
 * CORS 우회 fetch.
 * 무료 프록시 3계를 순차 시도. 모두 실패하면 throw.
 *
 * 호출 측은 throw를 잡아서 IndexedDB 캐시 fallback으로 자연스럽게 분기한다.
 *
 * 주의: 무료 프록시는 수명·rate limit 한계가 있다.
 * 프로덕션 정확성보다는 "끊기면 캐시" 전략으로 운영.
 */

export type ProxyBuilder = (target: string) => string;

export const DEFAULT_PROXIES: ProxyBuilder[] = [
  (target) => `https://corsproxy.io/?url=${encodeURIComponent(target)}`,
  (target) => `https://api.allorigins.win/raw?url=${encodeURIComponent(target)}`,
  (target) => `https://proxy.cors.sh/${target}`,
];

export interface ProxyResult {
  html: string;
  viaProxyIndex: number;
}

export interface FetchWithProxyOptions {
  proxies?: ProxyBuilder[];
  signal?: AbortSignal;
  /** 각 프록시 시도의 timeout (ms). 기본 12000. */
  timeoutMs?: number;
}

export class AllProxiesFailedError extends Error {
  readonly attempts: { proxyIndex: number; reason: string }[];
  constructor(attempts: { proxyIndex: number; reason: string }[]) {
    super(`All ${attempts.length} proxy attempts failed`);
    this.name = 'AllProxiesFailedError';
    this.attempts = attempts;
  }
}

export async function fetchWithProxy(
  targetUrl: string,
  options: FetchWithProxyOptions = {},
): Promise<ProxyResult> {
  const proxies = options.proxies ?? DEFAULT_PROXIES;
  const timeoutMs = options.timeoutMs ?? 12000;
  const attempts: { proxyIndex: number; reason: string }[] = [];

  for (let i = 0; i < proxies.length; i += 1) {
    const buildUrl = proxies[i];
    if (!buildUrl) continue;
    const proxiedUrl = buildUrl(targetUrl);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    const composed = composeSignal(options.signal, controller.signal);

    try {
      const res = await fetch(proxiedUrl, { signal: composed });
      if (!res.ok) {
        attempts.push({ proxyIndex: i, reason: `HTTP ${res.status}` });
        continue;
      }
      const html = await res.text();
      if (!html || html.length < 64) {
        attempts.push({ proxyIndex: i, reason: 'empty body' });
        continue;
      }
      return { html, viaProxyIndex: i };
    } catch (err) {
      const reason = err instanceof Error ? err.message : String(err);
      attempts.push({ proxyIndex: i, reason });
    } finally {
      clearTimeout(timer);
    }
  }

  throw new AllProxiesFailedError(attempts);
}

/** 두 AbortSignal 중 어느 쪽이든 abort 되면 합쳐진 신호도 abort 된다. */
function composeSignal(...signals: (AbortSignal | undefined)[]): AbortSignal {
  const controller = new AbortController();
  for (const s of signals) {
    if (!s) continue;
    if (s.aborted) {
      controller.abort();
      return controller.signal;
    }
    s.addEventListener('abort', () => controller.abort(), { once: true });
  }
  return controller.signal;
}
