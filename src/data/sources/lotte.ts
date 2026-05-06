import { fetchWithProxy } from '../proxy';
import type { Movie } from '../../types/movie';

/**
 * 롯데시네마 현재 상영작 페이지 fetch + 파싱.
 *
 * 현실적 한계:
 * - 롯데시네마 메인 상영작 페이지는 SPA(ASP.NET) 라 DOMParser 만으로
 *   완전한 데이터를 못 뽑을 가능성이 있다.
 * - DOM 구조가 자주 바뀐다.
 * - 따라서 파서는 "알려진 셀렉터를 차례로 시도하고, 못 찾으면 빈 배열"
 *   원칙으로 동작한다. 앱이 죽지 않게 하는 것이 1순위.
 *
 * 향후 v0.2에서 파서 견고화 또는 다른 소스 추가 검토.
 */

const LOTTE_NOW_SHOWING = 'https://www.lottecinema.co.kr/NLCHS/Movie';

export async function fetchNowShowing(signal?: AbortSignal): Promise<Movie[]> {
  try {
    const { html } = await fetchWithProxy(LOTTE_NOW_SHOWING, { signal });
    return parseLotteNowShowing(html);
  } catch {
    return [];
  }
}

export function parseLotteNowShowing(html: string): Movie[] {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const movies: Movie[] = [];

  // 시도 1: 페이지에 임베딩된 JSON 데이터 (ASP.NET 사이트 패턴)
  const jsonFromScript = extractJsonFromScript(doc);
  if (jsonFromScript.length > 0) return jsonFromScript;

  // 시도 2: 일반적인 카드 마크업 셀렉터 후보들
  const candidates = [
    'li[data-movie-id]',
    'li.movie',
    'div.movie-card',
    'article.movie',
  ];
  for (const selector of candidates) {
    const nodes = Array.from(doc.querySelectorAll(selector));
    if (nodes.length === 0) continue;
    for (const node of nodes) {
      const movie = parseLotteCardNode(node as Element);
      if (movie) movies.push(movie);
    }
    if (movies.length > 0) return movies;
  }

  return movies;
}

function extractJsonFromScript(doc: Document): Movie[] {
  const scripts = Array.from(doc.querySelectorAll('script'));
  for (const script of scripts) {
    const text = script.textContent ?? '';
    const match = text.match(/MovieList\s*[:=]\s*(\[[\s\S]+?\])/);
    if (!match) continue;
    try {
      const parsed = JSON.parse(match[1]) as unknown[];
      const out: Movie[] = [];
      for (const raw of parsed) {
        const m = normalizeLotteRecord(raw);
        if (m) out.push(m);
      }
      if (out.length > 0) return out;
    } catch {
      continue;
    }
  }
  return [];
}

function normalizeLotteRecord(raw: unknown): Movie | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const id = pickString(r, ['movieCd', 'MovieCode', 'RepresentationMovieCode', 'id']);
  const titleKr = pickString(r, ['movieNm', 'MovieNameKR', 'title', 'MovieName']);
  const posterUrl = pickString(r, ['posterUrl', 'PosterURL', 'poster']);
  const openingDate = pickString(r, ['openDt', 'OpenDate', 'ReleaseDate']);
  if (!id || !titleKr) return null;
  return {
    id,
    titleKr,
    posterUrl: posterUrl || '',
    openingDate: normalizeDate(openingDate),
    genres: [],
    sourceUrl: `https://www.lottecinema.co.kr/NLCHS/Movie/MovieDetailView?movie=${encodeURIComponent(id)}`,
  };
}

function parseLotteCardNode(node: Element): Movie | null {
  const id = node.getAttribute('data-movie-id') ?? hashFromTitle(textOf(node, '.title, .movie-title, h3'));
  const titleKr = textOf(node, '.title, .movie-title, h3');
  const posterUrl = (node.querySelector('img') as HTMLImageElement | null)?.src ?? '';
  const openingDate = textOf(node, '.opening-date, .release-date, time');
  if (!titleKr) return null;
  return {
    id: id || hashFromTitle(titleKr),
    titleKr,
    posterUrl,
    openingDate: normalizeDate(openingDate),
    genres: [],
  };
}

function textOf(root: Element, selector: string): string {
  const el = root.querySelector(selector);
  return (el?.textContent ?? '').trim();
}

function pickString(rec: Record<string, unknown>, keys: string[]): string {
  for (const k of keys) {
    const v = rec[k];
    if (typeof v === 'string' && v.trim()) return v.trim();
    if (typeof v === 'number') return String(v);
  }
  return '';
}

function normalizeDate(input: string): string {
  if (!input) return '';
  const compact = input.replace(/[./]/g, '-').replace(/[^0-9-]/g, '');
  const m = compact.match(/(\d{4})-?(\d{2})-?(\d{2})/);
  if (!m) return '';
  return `${m[1]}-${m[2]}-${m[3]}`;
}

function hashFromTitle(title: string): string {
  let h = 0;
  for (let i = 0; i < title.length; i += 1) {
    h = (h * 31 + title.charCodeAt(i)) | 0;
  }
  return `t-${(h >>> 0).toString(36)}`;
}
