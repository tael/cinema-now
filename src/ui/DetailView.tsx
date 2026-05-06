import { useMovieStore } from '../store/movieStore';
import { formatOpening, formatRelativeFrom } from './format';

interface Props {
  movieId: string;
}

export function DetailView({ movieId }: Props) {
  const detail = useMovieStore((s) => s.details[movieId]);
  const status = useMovieStore((s) => s.detailStatus[movieId]);

  if (!detail || status === 'loading') {
    return (
      <section className="state state--loading">
        <p className="eyebrow">상세 불러오는 중</p>
        <h2 className="state__title">평점·후기를 가져오고 있어요</h2>
      </section>
    );
  }

  const { movie, score, reviews, isStale, fetchedAt } = detail;

  return (
    <article className="detail">
      <header className="detail__hero">
        {movie.posterUrl ? (
          <img
            className="detail__poster"
            src={movie.posterUrl}
            alt={`${movie.titleKr} 포스터`}
            referrerPolicy="no-referrer"
          />
        ) : (
          <div className="detail__poster detail__poster--empty">
            <span className="eyebrow">no poster</span>
          </div>
        )}
        <div className="detail__heading">
          <p className="eyebrow">{formatOpening(movie.openingDate) || '개봉일 미정'}</p>
          <h1 className="detail__title">{movie.titleKr}</h1>
          {movie.titleOriginal ? (
            <p className="detail__title-original">{movie.titleOriginal}</p>
          ) : null}
          {movie.sourceUrl ? (
            <a className="detail__source" href={movie.sourceUrl} target="_blank" rel="noreferrer">
              롯데시네마 페이지
            </a>
          ) : null}
        </div>
      </header>

      <section className="detail__score">
        {score.average !== null ? (
          <>
            <p className="eyebrow">다음 영화 평점</p>
            <div className="score-big">
              <span className="score-big__num">{score.average.toFixed(1)}</span>
              <span className="score-big__scale"> / 10</span>
            </div>
          </>
        ) : (
          <>
            <p className="eyebrow">평점</p>
            <p className="detail__empty">아직 평점 없음</p>
          </>
        )}
        {isStale && fetchedAt ? (
          <p className="detail__stale">
            마지막 갱신 {formatRelativeFrom(fetchedAt)} · 캐시 표시 중
          </p>
        ) : null}
      </section>

      <section className="detail__reviews">
        <header className="detail__reviews-head">
          <p className="eyebrow">한줄평</p>
          <h2 className="detail__reviews-title">
            {reviews.length > 0 ? `${reviews.length}개의 후기` : '아직 후기 없음'}
          </h2>
        </header>
        {reviews.length > 0 ? (
          <ul className="reviews">
            {reviews.map((r) => (
              <li key={r.id} className="review">
                <div className="review__head">
                  <span className="review__author">{r.author}</span>
                  {r.rating > 0 ? (
                    <span className="review__rating">{r.rating.toFixed(1)}</span>
                  ) : null}
                </div>
                <p className="review__text">{r.text}</p>
                <a className="review__source" href={r.sourceUrl} target="_blank" rel="noreferrer">
                  출처
                </a>
              </li>
            ))}
          </ul>
        ) : (
          <p className="detail__empty">
            다음 영화에서 평점·후기를 찾지 못했어요. 신규 개봉작이거나 데이터가 아직 쌓이지 않은 영화일 수 있습니다.
          </p>
        )}
      </section>
    </article>
  );
}
