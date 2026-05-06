export interface Movie {
  /** 안정 식별자. 롯데 영화 코드(예: '20084') 또는 제목+개봉일 해시. */
  id: string;
  titleKr: string;
  titleOriginal?: string;
  posterUrl: string;
  /** ISO 8601 (YYYY-MM-DD). 알 수 없으면 빈 문자열. */
  openingDate: string;
  runtimeMinutes?: number;
  genres: string[];
  summary?: string;
  director?: string;
  cast?: string[];
  /** 출처별 상세 페이지 URL (롯데). */
  sourceUrl?: string;
}

export interface Review {
  id: string;
  source: 'daum';
  author: string;
  /** 0-10 스케일. 출처가 5점 만점이면 환산. */
  rating: number;
  text: string;
  postedAt?: string;
  sourceUrl: string;
}

export interface AggregateScore {
  /** 0-10 스케일. 데이터 없으면 null. */
  average: number | null;
  breakdown: { source: 'daum'; score: number; count: number }[];
}

export interface MovieDetail {
  movie: Movie;
  score: AggregateScore;
  reviews: Review[];
  /** 캐시 fallback이면 true. */
  isStale: boolean;
  /** 마지막 갱신 시각 (epoch ms). */
  fetchedAt: number;
}
