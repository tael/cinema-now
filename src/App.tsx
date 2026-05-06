import { useEffect } from 'react';
import { useMovieStore } from './store/movieStore';
import { GridView } from './ui/GridView';
import { DetailView } from './ui/DetailView';
import { SiteHeader } from './ui/SiteHeader';

export default function App() {
  const view = useMovieStore((s) => s.view);
  const loadMovies = useMovieStore((s) => s.loadMovies);

  useEffect(() => {
    void loadMovies();
  }, [loadMovies]);

  return (
    <div className="app-shell">
      <SiteHeader />
      <main className="container">
        {view.type === 'grid' ? <GridView /> : <DetailView movieId={view.movieId} />}
      </main>
      <footer className="site-footer container">
        <p className="eyebrow">cinema-now · 데이터: 롯데시네마 + 다음 영화</p>
      </footer>
    </div>
  );
}
