import { describe, it, expect } from 'vitest';
import { parseDaumSearch, buildSearchUrl } from './daum';

describe('buildSearchUrl', () => {
  it('영화 키워드를 붙이고 URL 인코딩한다', () => {
    const url = buildSearchUrl('파묘');
    expect(url).toContain('https://search.daum.net/search');
    expect(url).toContain(encodeURIComponent('파묘 영화'));
  });
});

describe('parseDaumSearch', () => {
  it('빈 HTML이면 score=null, reviews 빈 배열', () => {
    const r = parseDaumSearch('', 'https://x');
    expect(r.score.average).toBeNull();
    expect(r.reviews).toEqual([]);
  });

  it('평점 박스 추출', () => {
    const html = `
      <html><body>
        <div class="movie_summary">
          <div class="rate"><em>8.4</em></div>
        </div>
      </body></html>
    `;
    const r = parseDaumSearch(html, 'https://x');
    expect(r.score.average).toBe(8.4);
    expect(r.score.breakdown[0].source).toBe('daum');
  });

  it('범위 밖 평점은 무시', () => {
    const html = `
      <html><body>
        <div class="rate"><em>15</em></div>
      </body></html>
    `;
    const r = parseDaumSearch(html, 'https://x');
    expect(r.score.average).toBeNull();
  });

  it('한줄평 리스트 추출', () => {
    const html = `
      <html><body>
        <ul class="list_review">
          <li>
            <span class="name">감자깍는사람</span>
            <span class="rate">9</span>
            <p class="tit_review">서스펜스가 끝까지 살아있다</p>
          </li>
          <li>
            <span class="name">popcorn</span>
            <span class="rate">7</span>
            <p class="tit_review">중반은 늘어지지만 결말이 좋다</p>
          </li>
        </ul>
      </body></html>
    `;
    const r = parseDaumSearch(html, 'https://x');
    expect(r.reviews.length).toBe(2);
    expect(r.reviews[0].author).toBe('감자깍는사람');
    expect(r.reviews[0].rating).toBe(9);
    expect(r.reviews[0].text).toContain('서스펜스');
  });
});
