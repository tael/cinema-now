import { create } from 'zustand';
import type { Movie, MovieDetail } from '../types/movie';
import { fetchNowShowing } from '../data/sources/lotte';
import { fetchReviewsByTitle } from '../data/sources/daum';
import { SAMPLE_MOVIES, SAMPLE_DETAIL_BY_ID } from '../data/sources/sample';
import { getCached, setCached, TTL_MS } from '../data/cache';

type View = { type: 'grid' } | { type: 'detail'; movieId: string };
type Status = 'idle' | 'loading' | 'success' | 'error';

interface MovieState {
  view: View;

  movies: Movie[];
  moviesStatus: Status;
  moviesIsStale: boolean;
  moviesIsSample: boolean;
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

function isSampleId(id: string): boolean {
  return id.startsWith('sample-');
}

export const useMovieStore = create<MovieState>((set, get) => ({
  view: { type: 'grid' },

  movies: [],
  moviesStatus: 'idle',
  moviesIsStale: false,
  moviesIsSample: false,
  moviesFetchedAt: null,

  details: {},
  detailStatus: {},

  async loadMovies() {
    if (get().moviesStatus === 'loading') return;
    set({ moviesStatus: 'loading' });

    // 1) 캐시 즉시 hydrate (있으면)
    const cached = await getCached<Movie[]>(CACHE_KEY_MOVIES);
    if (cached.value && cached.value.length > 0) {
      const cachedIsSample = cached.value.every((m) => isSampleId(m.id));
      set({
        movies: cached.value,
        moviesStatus: 'success',
        moviesIsStale: cached.isStale,
        moviesIsSample: cachedIsSample,
        moviesFetchedAt: cached.fetchedAt,
      });
      if (!cached.isStale) return;
    }

    // 2) 네트워크에서 fresh fetch
    try {
      const fresh = await fetchNowShowing();
      if (fresh.length > 0) {
        await setCached(CACHE_KEY_MOVIES, fresh);
        set({
          movies: fresh,
          moviesStatus: 'success',
          moviesIsStale: false,
          moviesIsSample: false,
          moviesFetchedAt: Date.now(),
        });
        return;
      }
      // fetch는 성공했지만 0개 (SPA 등의 이유) → fallback
      fallbackToSample(set, get);
    } catch {
      // 네트워크/프록시 실패 → 캐시가 있으면 stale로 표시, 없으면 sample fallback
      if (cached.value && cached.value.length > 0) {
        set({ moviesStatus: 'success', moviesIsStale: true });
      } else {
        fallbackToSample(set, get);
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

    // 샘플 데이터 분기 — 네트워크 안 가고 즉시 응답
    if (isSampleId(movieId)) {
      const sampleDetail = SAMPLE_DETAIL_BY_ID[movieId] ?? {
        score: { average: null, breakdown: [] },
        reviews: [],
      };
      set((s) => ({
        details: {
          ...s.details,
          [movieId]: { movie, ...sampleDetail, isStale: false, fetchedAt: Date.now() },
        },
        detailStatus: { ...s.detailStatus, [movieId]: 'success' },
      }));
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

function fallbackToSample(
  set: (partial: Partial<MovieState>) => void,
  get: () => MovieState,
) {
  // 이미 진짜 데이터를 가지고 있으면 절대 덮어쓰지 않음
  const current = get().movies;
  const hasReal = current.length > 0 && !current.every((m) => isSampleId(m.id));
  if (hasReal) {
    set({ moviesStatus: 'success' });
    return;
  }
  set({
    movies: SAMPLE_MOVIES,
    moviesStatus: 'success',
    moviesIsStale: false,
    moviesIsSample: true,
    moviesFetchedAt: Date.now(),
  });
}

export const STORE_TTL_MS = TTL_MS;
