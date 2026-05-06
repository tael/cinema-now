import { create } from 'zustand';
import type { Movie, MovieDetail } from '../types/movie';
import { fetchNowShowing } from '../data/sources/lotte';
import { fetchReviewsByTitle } from '../data/sources/daum';
import { getCached, setCached, TTL_MS } from '../data/cache';

type View = { type: 'grid' } | { type: 'detail'; movieId: string };
type Status = 'idle' | 'loading' | 'success' | 'error';

interface MovieState {
  view: View;

  movies: Movie[];
  moviesStatus: Status;
  moviesIsStale: boolean;
  moviesFetchedAt: number | null;

  details: Record<string, MovieDetail>;
  detailStatus: Record<string, Status>;

  loadMovies: () => Promise<void>;
  loadDetail: (movieId: string) => Promise<void>;
  goDetail: (movieId: string) => void;
  goBack: () => void;
}

const CACHE_KEY_MOVIES = 'movies:nowShowing';
const cacheKeyDetail = (id: string) => `detail:${id}`;

export const useMovieStore = create<MovieState>((set, get) => ({
  view: { type: 'grid' },

  movies: [],
  moviesStatus: 'idle',
  moviesIsStale: false,
  moviesFetchedAt: null,

  details: {},
  detailStatus: {},

  async loadMovies() {
    if (get().moviesStatus === 'loading') return;
    set({ moviesStatus: 'loading' });

    // 1) 캐시 즉시 hydrate (있으면)
    const cached = await getCached<Movie[]>(CACHE_KEY_MOVIES);
    if (cached.value && cached.value.length > 0) {
      set({
        movies: cached.value,
        moviesStatus: 'success',
        moviesIsStale: cached.isStale,
        moviesFetchedAt: cached.fetchedAt,
      });
      // 캐시가 신선하면 굳이 다시 안 가져옴
      if (!cached.isStale) return;
    }

    // 2) 네트워크에서 fresh fetch
    try {
      const fresh = await fetchNowShowing();
      if (fresh.length === 0) {
        // fetch 자체는 성공인데 데이터가 0이면, 캐시가 있다면 그대로 두고 종료
        if (cached.value && cached.value.length > 0) {
          set({
            moviesStatus: 'success',
            moviesIsStale: true,
          });
        } else {
          set({ moviesStatus: 'success', movies: [], moviesIsStale: false });
        }
        return;
      }
      await setCached(CACHE_KEY_MOVIES, fresh);
      set({
        movies: fresh,
        moviesStatus: 'success',
        moviesIsStale: false,
        moviesFetchedAt: Date.now(),
      });
    } catch {
      // 캐시 fallback
      if (cached.value && cached.value.length > 0) {
        set({ moviesStatus: 'success', moviesIsStale: true });
      } else {
        set({ moviesStatus: 'error' });
      }
    }
  },

  async loadDetail(movieId) {
    const status = get().detailStatus[movieId];
    if (status === 'loading') return;
    set((s) => ({ detailStatus: { ...s.detailStatus, [movieId]: 'loading' } }));

    const movie = get().movies.find((m) => m.id === movieId);
    if (!movie) {
      set((s) => ({ detailStatus: { ...s.detailStatus, [movieId]: 'error' } }));
      return;
    }

    // 1) 캐시
    const cached = await getCached<MovieDetail>(cacheKeyDetail(movieId));
    if (cached.value) {
      set((s) => ({
        details: { ...s.details, [movieId]: { ...cached.value!, isStale: cached.isStale } },
        detailStatus: { ...s.detailStatus, [movieId]: 'success' },
      }));
      if (!cached.isStale) return;
    }

    // 2) 네트워크 fetch
    try {
      const result = await fetchReviewsByTitle(movie.titleKr);
      const detail: MovieDetail = {
        movie,
        score: result.score,
        reviews: result.reviews,
        isStale: false,
        fetchedAt: Date.now(),
      };
      await setCached(cacheKeyDetail(movieId), detail);
      set((s) => ({
        details: { ...s.details, [movieId]: detail },
        detailStatus: { ...s.detailStatus, [movieId]: 'success' },
      }));
    } catch {
      if (cached.value) {
        set((s) => ({ detailStatus: { ...s.detailStatus, [movieId]: 'success' } }));
      } else {
        // 평·후기 없는 빈 결과로 처리 (앱 죽지 않음)
        set((s) => ({
          details: {
            ...s.details,
            [movieId]: {
              movie,
              score: { average: null, breakdown: [] },
              reviews: [],
              isStale: false,
              fetchedAt: Date.now(),
            },
          },
          detailStatus: { ...s.detailStatus, [movieId]: 'success' },
        }));
      }
    }
  },

  goDetail(movieId) {
    set({ view: { type: 'detail', movieId } });
    void get().loadDetail(movieId);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }
  },

  goBack() {
    set({ view: { type: 'grid' } });
  },
}));

export const STORE_TTL_MS = TTL_MS;
