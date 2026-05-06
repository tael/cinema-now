import { useMovieStore } from '../store/movieStore';
import { MovieCard } from './MovieCard';
import { formatRelativeFrom } from './format';

export function GridView() {
  const status = useMovieStore((s) => s.moviesStatus);
  const movies = useMovieStore((s) => s.movies);
  const isStale = useMovieStore((s) => s.moviesIsStale);
  const isSample = useMovieStore((s) => s.moviesIsSample);
  const fetchedAt = useMovieStore((s) => s.moviesFetchedAt);
  const reload = useMovieStore((s) => s.loadMovies);

  if (status === 'loading' && movies.length === 0) {
    return (
      <section className="state state--loading">
        <p className="eyebrow">불러오는 중</p>
        <h2 className="state__title">상영작 가져오는 중…</h2>
      </section>
    );
  }

  if (status === 'error' && movies.length === 0) {
    return (
      <section className="state state--error">
        <p className="eyebrow">연결 끊김</p>
        <h2 className="state__title">데이터를 불러오지 못했어요</h2>
        <p className="state__body">
          잠시 후 다시 시도하거나, 네트워크 상태를 확인해 주세요. 무료 CORS 프록시가
          일시적으로 응답하지 않을 수 있습니다.
        </p>
        <button className="btn" onClick={() => void reload()}>
          다시 시도
        </button>
      </section>
    );
  }

  if (movies.length === 0) {
    return (
      <section className="state">
        <p className="eyebrow">상영작 없음</p>
        <h2 className="state__title">지금 가져올 수 있는 영화가 없어요</h2>
        <p className="state__body">
          데이터 소스의 구조가 바뀌었거나, 잠시 점검 중일 수 있습니다.
        </p>
      </section>
    );
  }

  const sorted = [...movies].sort((a, b) => (a.openingDate < b.openingDate ? 1 : -1));

  return (
    <section className="grid-section">
      <header className="grid-section__head">
        <p className="eyebrow">{isSample ? '데모 데이터' : '현재 상영'}</p>
        <h2 className="grid-section__title">
          {isSample ? `샘플 영화 ${sorted.length}편` : `롯데시네마 기준 ${sorted.length}편`}
        </h2>
        {isSample ? (
          <p className="grid-section__stale">
            롯데시네마·다음 영화는 SPA로 렌더링돼 클라이언트 크롤링으로 데이터를 가져올 수 없어요. 디자인 시연용 샘플 데이터로 표시 중입니다.
          </p>
        ) : isStale && fetchedAt ? (
          <p className="grid-section__stale">
            마지막 갱신 {formatRelativeFrom(fetchedAt)} · 캐시 표시 중
          </p>
        ) : null}
      </header>
      <ul className="grid">
        {sorted.map((m) => (
          <li key={m.id}>
            <MovieCard movie={m} />
          </li>
        ))}
      </ul>
    </section>
  );
}
