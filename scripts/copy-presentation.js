// 발표자료(docs/presentation.html)를 빌드 산출(dist/)에 함께 배포한다.
// 결과물 URL: https://<user>.github.io/cinema-now/presentation.html
import { copyFileSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, '..');
const src = resolve(root, 'docs/presentation.html');
const dst = resolve(root, 'dist/presentation.html');

if (!existsSync(src)) {
  console.warn('[copy-presentation] docs/presentation.html 없음 — 건너뜀');
  process.exit(0);
}
copyFileSync(src, dst);
console.log('[copy-presentation] dist/presentation.html 생성됨');
