import { fetchWithProxy } from '../proxy';
import type { AggregateScore, Review } from '../../types/movie';

/**
 * 다음 영화에서 평점·후기를 가져온다.
 *
 * 현실:
 * - 다음 영화 평점 시스템은 2023년 이후 사실상 동결.
 * - 신규 평점·리뷰가 거의 안 올라온다.
 * - 따라서 빈 결과가 정상 케이스이고, 그것을 EmptyState로 자연 처리한다.
 *
 * 파서는 통합검색(search.daum.net) 결과 페이지에서
 *   - 영화 평점 박스(rate/score)
 *   - 한줄평·관람평 리스트
 * 셀렉터를 차례로 시도한다.
 */

export interface DaumFetchResult {
  score: AggregateScore;
  reviews: Review[];
  /** 디버그: 검색에 사용한 최종 URL. */
  searchedUrl: string;
}

const EMPTY_RESULT = (searchedUrl: string): DaumFetchResult => ({
  score: { average: null, breakdown: [] },
  reviews: [],
  searchedUrl,
});

export async function fetchReviewsByTitle(
  titleKr: string,
  signal?: AbortSignal,
): Promise<DaumFetchResult> {
  const trimmed = titleKr.trim();
  const searchedUrl = buildSearchUrl(trimmed);
  if (!trimmed) return EMPTY_RESULT(searchedUrl);

  try {
    const { html } = await fetchWithProxy(searchedUrl, { signal });
    return parseDaumSearch(html, searchedUrl);
  } catch {
    return EMPTY_RESULT(searchedUrl);
  }
}

export function buildSearchUrl(titleKr: string): string {
  const q = encodeURIComponent(`${titleKr} 영화`);
  return `https://search.daum.net/search?w=tot&q=${q}`;
}

export function parseDaumSearch(html: string, searchedUrl: string): DaumFetchResult {
  const doc = new DOMParser().parseFromString(html, 'text/html');

  const score = extractScore(doc);
  const reviews = extractReviews(doc, searchedUrl);

  return { score, reviews, searchedUrl };
}

function extractScore(doc: Document): AggregateScore {
  const candidates = ['.rate em', '.rating em', '.movie_summary .rate', '[data-tiara-action-name*="평점"] em'];
  for (const sel of candidates) {
    const el = doc.querySelector(sel);
    const text = (el?.textContent ?? '').trim();
    const num = Number(text);
    if (Number.isFinite(num) && num > 0 && num <= 10) {
      return {
        average: num,
        breakdown: [{ source: 'daum', score: num, count: 1 }],
      };
    }
  }
  return { average: null, breakdown: [] };
}

function extractReviews(doc: Document, baseUrl: string): Review[] {
  const candidates = [
    '.list_review li',
    '.review_list li',
    '.commentList li',
    '[data-tiara-action-name*="한줄평"] li',
  ];
  for (const sel of candidates) {
    const nodes = Array.from(doc.querySelectorAll(sel));
    if (nodes.length === 0) continue;
    const reviews: Review[] = [];
    for (let i = 0; i < nodes.length; i += 1) {
      const r = nodeToReview(nodes[i], i, baseUrl);
      if (r) reviews.push(r);
    }
    if (reviews.length > 0) return reviews;
  }
  return [];
}

function nodeToReview(node: Element, idx: number, baseUrl: string): Review | null {
  const text =
    node.querySelector('.tit_review, .review_text, .comment_text, p, .desc')?.textContent?.trim() ?? '';
  if (!text) return null;
  const ratingText =
    node.querySelector('.rate, .score, em.num')?.textContent?.trim() ?? '';
  const rating = Number(ratingText);
  const author = node.querySelector('.name, .author, .nickname')?.textContent?.trim() ?? '익명';
  return {
    id: `daum-${idx}`,
    source: 'daum',
    author,
    rating: Number.isFinite(rating) && rating > 0 && rating <= 10 ? rating : 0,
    text,
    sourceUrl: baseUrl,
  };
}
