import { useMovieStore } from '../store/movieStore';

export function SiteHeader() {
  const view = useMovieStore((s) => s.view);
  const goBack = useMovieStore((s) => s.goBack);
  const isDetail = view.type === 'detail';

  return (
    <header className="site-header">
      <div className="container site-header__inner">
        {isDetail ? (
          <button className="site-header__back" onClick={goBack} aria-label="뒤로 가기">
            <span aria-hidden>‹</span>
            <span>목록</span>
          </button>
        ) : (
          <div className="site-header__brand">
            <span className="eyebrow">cinema · now</span>
            <h1 className="site-header__title">이번 주, 극장</h1>
          </div>
        )}
      </div>
    </header>
  );
}
