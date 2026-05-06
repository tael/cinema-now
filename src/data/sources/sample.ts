import type { Movie, MovieDetail } from '../../types/movie';

/**
 * 데모용 정적 샘플 데이터.
 *
 * 왜 필요한가:
 * - 롯데시네마·다음 영화는 SPA로 렌더링돼 정적 HTML에 데이터가 비어 있음.
 * - CORS 프록시로 받아도 빈 결과 → 사용자가 사이트 가치를 못 봄.
 * - 인터뷰 라운드 1·4 결정(런타임 fetch 고수)을 유지하면서,
 *   fetch가 빈 결과를 반환할 때만 fallback으로 표시.
 *
 * 운영 원칙:
 * - 절대 진짜 데이터를 덮어쓰지 않음. 진짜가 0개일 때만 fallback.
 * - UI에 "데모 데이터" 라벨로 명확히 표기.
 * - 포스터 이미지는 외부(TMDB image CDN, public 도메인) 사용.
 */

export const SAMPLE_MOVIES: Movie[] = [
  {
    id: 'sample-1',
    titleKr: '괴물',
    titleOriginal: 'The Host',
    posterUrl: 'https://image.tmdb.org/t/p/w500/9MZJpyT2WtgFOjoOMvUgbNlzUxv.jpg',
    openingDate: '2026-04-30',
    runtimeMinutes: 119,
    genres: ['드라마', '미스터리'],
    director: '봉준호',
  },
  {
    id: 'sample-2',
    titleKr: '서부 전선 이상 없다',
    titleOriginal: 'All Quiet on the Western Front',
    posterUrl: 'https://image.tmdb.org/t/p/w500/hYqOjJ7Gh1fbqXrxlIao1g8ZehF.jpg',
    openingDate: '2026-04-24',
    runtimeMinutes: 148,
    genres: ['전쟁', '드라마'],
  },
  {
    id: 'sample-3',
    titleKr: '듄: 파트 투',
    titleOriginal: 'Dune: Part Two',
    posterUrl: 'https://image.tmdb.org/t/p/w500/1pdfLvkbY9ohJlCjQH2CZjjYVvJ.jpg',
    openingDate: '2026-04-17',
    runtimeMinutes: 167,
    genres: ['SF', '액션', '드라마'],
    director: '드니 빌뇌브',
  },
  {
    id: 'sample-4',
    titleKr: '추격자',
    titleOriginal: 'The Chaser',
    posterUrl: 'https://image.tmdb.org/t/p/w500/sjZGsUvW4HDQzcJQ3qUDZ8vzE6h.jpg',
    openingDate: '2026-04-10',
    runtimeMinutes: 125,
    genres: ['스릴러', '범죄'],
    director: '나홍진',
  },
  {
    id: 'sample-5',
    titleKr: '시민 케인',
    titleOriginal: 'Citizen Kane',
    posterUrl: 'https://image.tmdb.org/t/p/w500/sav0jxhqiH0bPr2vZFU0Kjt2nZL.jpg',
    openingDate: '2026-04-03',
    runtimeMinutes: 119,
    genres: ['드라마', '미스터리'],
    director: '오슨 웰스',
  },
  {
    id: 'sample-6',
    titleKr: '봄날은 간다',
    titleOriginal: 'One Fine Spring Day',
    posterUrl: 'https://image.tmdb.org/t/p/w500/A8DZqZdwK8r0jJhM0nPbXcfWvEL.jpg',
    openingDate: '2026-03-27',
    runtimeMinutes: 106,
    genres: ['로맨스', '드라마'],
    director: '허진호',
  },
  {
    id: 'sample-7',
    titleKr: '기생충',
    titleOriginal: 'Parasite',
    posterUrl: 'https://image.tmdb.org/t/p/w500/7IiTTgloJzvGI1TAYymCfbfl3vT.jpg',
    openingDate: '2026-03-20',
    runtimeMinutes: 132,
    genres: ['스릴러', '드라마'],
    director: '봉준호',
  },
  {
    id: 'sample-8',
    titleKr: '인터스텔라',
    titleOriginal: 'Interstellar',
    posterUrl: 'https://image.tmdb.org/t/p/w500/gEU2QniE6E77NI6lCU6MxlNBvIx.jpg',
    openingDate: '2026-03-13',
    runtimeMinutes: 169,
    genres: ['SF', '드라마'],
    director: '크리스토퍼 놀란',
  },
  {
    id: 'sample-9',
    titleKr: '윤희에게',
    titleOriginal: 'Moonlit Winter',
    posterUrl: 'https://image.tmdb.org/t/p/w500/iAZSeKAfKW28VAQ8XLR7zJh4F1G.jpg',
    openingDate: '2026-03-06',
    runtimeMinutes: 105,
    genres: ['드라마'],
    director: '임대형',
  },
  {
    id: 'sample-10',
    titleKr: '소공녀',
    titleOriginal: 'Microhabitat',
    posterUrl: 'https://image.tmdb.org/t/p/w500/wRcFMFdNQ5uHfnCfTQwVQy2gJxU.jpg',
    openingDate: '2026-02-27',
    runtimeMinutes: 106,
    genres: ['드라마'],
    director: '전고운',
  },
];

export const SAMPLE_DETAIL_BY_ID: Record<string, Pick<MovieDetail, 'score' | 'reviews'>> = {
  'sample-1': {
    score: { average: 8.4, breakdown: [{ source: 'daum', score: 8.4, count: 1 }] },
    reviews: [
      {
        id: 'sample-r1',
        source: 'daum',
        author: '관람객 A',
        rating: 9,
        text: '한강 다리 밑에서 시작되는 한국 괴수 영화의 정점. 가족극으로도 훌륭하다.',
        sourceUrl: 'https://search.daum.net/search?w=tot&q=괴물+영화',
      },
    ],
  },
  'sample-3': {
    score: { average: 8.7, breakdown: [{ source: 'daum', score: 8.7, count: 1 }] },
    reviews: [
      {
        id: 'sample-r2',
        source: 'daum',
        author: 'sf_fan',
        rating: 9,
        text: '아라키스의 모래폭풍이 IMAX 화면을 가득 채울 때 숨이 막혔다.',
        sourceUrl: 'https://search.daum.net/search?w=tot&q=듄+파트+투',
      },
    ],
  },
  'sample-7': {
    score: { average: 9.1, breakdown: [{ source: 'daum', score: 9.1, count: 1 }] },
    reviews: [
      {
        id: 'sample-r3',
        source: 'daum',
        author: '오스카',
        rating: 10,
        text: '계단의 영화. 위와 아래, 그리고 그 사이에 끼어 살아가는 모두에 대한 이야기.',
        sourceUrl: 'https://search.daum.net/search?w=tot&q=기생충+영화',
      },
    ],
  },
};
