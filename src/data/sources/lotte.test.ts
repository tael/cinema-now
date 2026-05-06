import { describe, it, expect } from 'vitest';
import { parseLotteNowShowing } from './lotte';

describe('parseLotteNowShowing', () => {
  it('빈 HTML이면 빈 배열', () => {
    expect(parseLotteNowShowing('')).toEqual([]);
    expect(parseLotteNowShowing('<html></html>')).toEqual([]);
  });

  it('알 수 없는 구조면 빈 배열 (앱 죽지 않음)', () => {
    const html = '<html><body><div>some other layout</div></body></html>';
    expect(parseLotteNowShowing(html)).toEqual([]);
  });

  it('카드 마크업에서 제목·포스터·개봉일 추출', () => {
    const html = `
      <html><body>
        <ul>
          <li data-movie-id="20084">
            <img src="https://cdn.lotte/posters/20084.jpg" alt="poster"/>
            <h3 class="title">샘플 영화 A</h3>
            <time class="opening-date">2026.05.01</time>
          </li>
          <li data-movie-id="20100">
            <img src="https://cdn.lotte/posters/20100.jpg"/>
            <h3 class="title">샘플 영화 B</h3>
            <time class="opening-date">2026/04/24</time>
          </li>
        </ul>
      </body></html>
    `;
    const result = parseLotteNowShowing(html);
    expect(result.length).toBe(2);
    expect(result[0].id).toBe('20084');
    expect(result[0].titleKr).toBe('샘플 영화 A');
    expect(result[0].openingDate).toBe('2026-05-01');
    expect(result[1].openingDate).toBe('2026-04-24');
  });

  it('임베디드 JSON(MovieList) 패턴 추출', () => {
    const html = `
      <html><body>
        <script>
          var MovieList = [
            {"movieCd":"20200","movieNm":"임베드 영화","posterUrl":"https://x/a.jpg","openDt":"20260510"},
            {"movieCd":"20201","movieNm":"임베드 영화 2","posterUrl":"https://x/b.jpg","openDt":"20260512"}
          ];
        </script>
      </body></html>
    `;
    const result = parseLotteNowShowing(html);
    expect(result.length).toBe(2);
    expect(result[0].id).toBe('20200');
    expect(result[0].titleKr).toBe('임베드 영화');
    expect(result[0].openingDate).toBe('2026-05-10');
  });

  it('제목이 비어 있으면 그 카드는 무시', () => {
    const html = `
      <html><body>
        <li data-movie-id="x"><img/></li>
      </body></html>
    `;
    expect(parseLotteNowShowing(html)).toEqual([]);
  });
});
