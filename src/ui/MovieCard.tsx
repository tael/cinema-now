import type { Movie } from '../types/movie';
import { useMovieStore } from '../store/movieStore';
import { formatOpening } from './format';

interface Props {
  movie: Movie;
}

export function MovieCard({ movie }: Props) {
  const goDetail = useMovieStore((s) => s.goDetail);
  const opening = formatOpening(movie.openingDate);

  return (
    <button className="card" onClick={() => goDetail(movie.id)}>
      <div className="card__poster">
        {movie.posterUrl ? (
          <img
            src={movie.posterUrl}
            alt={`${movie.titleKr} 포스터`}
            loading="lazy"
            referrerPolicy="no-referrer"
          />
        ) : (
          <div className="card__poster-empty">
            <span className="eyebrow">no poster</span>
          </div>
        )}
      </div>
      <div className="card__body">
        <h3 className="card__title">{movie.titleKr}</h3>
        <p className="card__meta">
          {opening || '개봉일 미정'}
          {movie.runtimeMinutes ? ` · ${movie.runtimeMinutes}분` : ''}
        </p>
      </div>
    </button>
  );
}
