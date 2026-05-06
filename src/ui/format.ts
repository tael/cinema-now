/** 'YYYY-MM-DD' → 'M.D' (한국어 짧은 표기). 비면 빈 문자열. */
export function formatOpening(iso: string): string {
  if (!iso) return '';
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return iso;
  const month = Number(m[2]);
  const day = Number(m[3]);
  return `${month}.${day} 개봉`;
}

/** 캐시 fetchedAt(epoch ms)을 'X시간 전' 같은 상대 표기로. */
export function formatRelativeFrom(fetchedAt: number, now = Date.now()): string {
  const diff = Math.max(0, now - fetchedAt);
  const min = Math.floor(diff / 60000);
  if (min < 1) return '방금 전';
  if (min < 60) return `${min}분 전`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}시간 전`;
  const day = Math.floor(hr / 24);
  return `${day}일 전`;
}
