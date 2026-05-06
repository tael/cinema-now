# cinema-now TRD (v0.1)

## 1. 아키텍처 개요

```
[사용자 브라우저 (모바일)]
        |
        | (1) GitHub Pages에서 정적 자산(html/js/css) 받음
        v
[React SPA — cinema-now]
        |
        |--> (2) IndexedDB cache 조회 (있으면 즉시 hydrate)
        |
        |--> (3) fetchWithProxy(target)
        |        |
        |        |-- [P1: corsproxy.io] ─ 실패 시 ─┐
        |        |-- [P2: allorigins.win] ─ 실패 시 ─┐
        |        '-- [P3: proxy.cors.sh] ─ 실패 시 ─> AllProxiesFailedError
        |
        |--> (4) DOMParser로 HTML 파싱
        |        |-- LotteParser: 현재 상영작 → Movie[]
        |        '-- DaumParser: 평점 + 한줄평 → AggregateScore + Review[]
        |
        |--> (5) IndexedDB cache 갱신 (TTL=6h)
        |
        v
[UI 렌더링: GridView ↔ DetailView]
```

원격 서버·DB·중간 백엔드 없음. 빌드타임 prefetch 없음.
GitHub Actions는 정적 산출만 만들어 GitHub Pages에 올린다.

## 2. 데이터 흐름

### 2.1 그리드 진입

1. `App` 마운트 → `loadMovies()` 호출.
2. `getCached('movies:nowShowing')` 즉시 조회.
3. 캐시 신선(<6h) → 표시 후 종료.
4. 캐시 stale 또는 없음 → 캐시값 일단 표시 + `fetchNowShowing()` 호출.
5. fetch 성공 → 새 데이터로 교체 + `setCached`.
6. fetch 실패 → stale 캐시 유지 + Stale 인디케이터.

### 2.2 상세 진입

1. 카드 탭 → `goDetail(id)` → `view = {type:'detail', movieId}` + `loadDetail(id)`.
2. 동일 캐시 흐름. 키는 `detail:{id}`.
3. fetch는 `fetchReviewsByTitle(movie.titleKr)`.
4. 실패 시 빈 평점·빈 후기 객체로 정상화 (앱 죽지 않음).

## 3. 컴포넌트 트리

```
App
├── SiteHeader
│   └── (grid) 브랜드 / (detail) 뒤로가기
└── main
    ├── GridView  (view.type === 'grid')
    │   ├── 상태 분기: loading / error / empty / 정상
    │   └── ul.grid
    │       └── MovieCard × N
    └── DetailView (view.type === 'detail')
        ├── 히어로 (포스터 + 제목 + 개봉일 + 출처 링크)
        ├── 평점 블록 (또는 "아직 평점 없음")
        └── 한줄평 리스트 (또는 빈 안내)
```

## 4. 모듈 명세

### 4.1 `src/data/proxy.ts`

```ts
fetchWithProxy(targetUrl, { proxies?, signal?, timeoutMs? = 12000 })
  → Promise<{ html: string; viaProxyIndex: number }>
  throws AllProxiesFailedError
```

- `DEFAULT_PROXIES`: 3개 (corsproxy.io, allorigins.win, cors.sh).
- 각 시도마다 AbortController + timeout.
- HTTP !ok / 빈 본문(<64자) / 예외 → 다음 프록시 시도.
- 모두 실패 시 attempts 배열을 담은 에러 throw.

### 4.2 `src/data/cache.ts`

- IndexedDB 'cinema-now' (v1), object store 'kv'.
- `getCached<T>(key, ttlMs?)` → `{ value, fetchedAt, isStale }`.
- 만료 데이터도 보관해서 폴백 가능.
- `setCached<T>(key, value)` → fetchedAt = now.
- 테스트용 `__resetDbHandleForTests()` export (실 DB는 그대로).

### 4.3 `src/data/sources/lotte.ts`

- `fetchNowShowing(signal?)` → `Movie[]`.
- 파싱 전략 (순서대로 시도):
  1. 임베디드 JSON (`<script>` 안 `MovieList = [...]`).
  2. 카드 마크업 (`li[data-movie-id]`, `li.movie`, `div.movie-card`, `article.movie`).
- 모든 시도 실패 → 빈 배열 (앱 안 죽음).
- 추출 필드: id, titleKr, posterUrl, openingDate(YYYY-MM-DD), sourceUrl(있으면).

### 4.4 `src/data/sources/daum.ts`

- `fetchReviewsByTitle(titleKr, signal?)` → `{ score, reviews, searchedUrl }`.
- 검색 URL: `search.daum.net/search?w=tot&q=<title>+영화`.
- 평점 셀렉터 후보: `.rate em`, `.rating em`, `.movie_summary .rate`, `[data-tiara-action-name*="평점"] em`.
- 한줄평 셀렉터 후보: `.list_review li`, `.review_list li`, `.commentList li`, `[data-tiara-action-name*="한줄평"] li`.
- 평점은 0-10 범위만 인정. 그 외는 null.

### 4.5 `src/store/movieStore.ts`

zustand store.

```ts
view:        { type: 'grid' } | { type: 'detail', movieId }
movies:      Movie[]
moviesStatus: 'idle'|'loading'|'success'|'error'
moviesIsStale: boolean
moviesFetchedAt: number | null
details:     Record<id, MovieDetail>
detailStatus: Record<id, Status>

loadMovies()        // 그리드 로딩 + 캐시 흐름
loadDetail(id)      // 상세 로딩 + 캐시 흐름
goDetail(id)        // view 전환 + loadDetail 트리거 + 스크롤 top
goBack()            // view → grid
```

## 5. IndexedDB 스키마

| key | value type | TTL | 비고 |
|-----|-----------|-----|------|
| `movies:nowShowing` | `Movie[]` | 6h | 메인 그리드 |
| `detail:{movieId}` | `MovieDetail` | 6h | 영화별 상세 |

CacheEntry 래퍼: `{ value: T, fetchedAt: epochMs }`.

## 6. CORS 프록시 폴백 전략

1. 1차 corsproxy.io — 빠르고 안정적이지만 가끔 rate limit.
2. 2차 allorigins.win — 응답 포맷이 raw 모드에서 안전.
3. 3차 proxy.cors.sh — 최후 수단.
4. 모두 실패 → caller가 `AllProxiesFailedError` 잡고 캐시 fallback.

각 시도 timeout 12초. 빈 본문(64자 미만)도 실패로 간주.

## 7. 빌드 & 배포 파이프라인

### 로컬

```
pnpm install
pnpm run dev          # 개발 서버
pnpm run typecheck    # tsc --noEmit
pnpm run test         # vitest run
pnpm run build        # tsc -b && vite build → dist/
pnpm run preview      # 로컬에서 dist 확인
```

### CI/CD (`.github/workflows/deploy.yml`)

`main` 브랜치 push 시:

1. checkout
2. pnpm setup (v9) + node 20 + pnpm cache
3. `pnpm install --frozen-lockfile`
4. `pnpm run typecheck`
5. `pnpm run test`
6. `pnpm run build`
7. `actions/upload-pages-artifact` (path=dist)
8. `actions/deploy-pages` → `https://tael.github.io/cinema-now/`

권한: `contents: read`, `pages: write`, `id-token: write`.
동시 실행 정책: `concurrency: { group: pages, cancel-in-progress: false }`.

### Vite 설정

- `base: './'` — GitHub Pages 서브경로(`/cinema-now/`)에서 상대경로로 동작.
- `build.target: es2020`.
- `vitest.environment: 'happy-dom'`, setupFiles에 `fake-indexeddb/auto`.

## 8. 테스트 전략

| 레이어 | 도구 | 커버 |
|--------|------|------|
| 파서 단위 | Vitest + 픽스처 HTML | lotte.test.ts, daum.test.ts |
| 프록시 폴백 | Vitest + fetch mock | proxy.test.ts |
| 캐시 | Vitest + fake-indexeddb | cache.test.ts |
| UI | (v0.2에 RTL 도입 예정) | — |

## 9. 폴더 구조

```
cinema-now/
├── .github/workflows/deploy.yml
├── docs/
│   ├── PRD.md
│   ├── TRD.md
│   └── presentation.html
├── public/
├── src/
│   ├── App.tsx
│   ├── main.tsx
│   ├── index.css
│   ├── test-setup.ts
│   ├── styles/{tokens.css, base.css, components.css}
│   ├── types/movie.ts
│   ├── data/
│   │   ├── proxy.ts (+ proxy.test.ts)
│   │   ├── cache.ts (+ cache.test.ts)
│   │   └── sources/{lotte.ts, daum.ts} (+ tests)
│   ├── store/movieStore.ts
│   └── ui/{SiteHeader, GridView, MovieCard, DetailView, format}.tsx
├── index.html
├── package.json (pnpm)
├── vite.config.ts
├── tsconfig*.json
├── eslint.config.js
└── .gitignore
```
