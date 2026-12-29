// 다른 파일의 도구를 쓰면서 가져오기(import)를 빠뜨리면 그 화면만 열리지 않는다(2026-12-28 통계 수강 탭). 화면을 열지 않고도 잡는다.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
const dir = new URL('../js/', import.meta.url), files = fs.readdirSync(dir).filter(f => f.endsWith('.js')), src = Object.fromEntries(files.map(f => [f, fs.readFileSync(new URL(f, dir), 'utf8')])), SHARED = ['ui', 'charts'];
const named = s => [...s.matchAll(/import\s*\{([^}]*)\}\s*from\s*'\.\/([\w-]+)\.js'/g)].flatMap(m => m[1].split(',').map(x => x.trim().split(/\s+as\s+/).pop()).filter(Boolean).map(n => [n, m[2]]));
export const missing = (f, s, shared) => { const has = new Set(named(s).map(([n]) => n)), out = []; if (SHARED.includes(f.replace('.js', ''))) return out;
  for (const n of shared) { if (has.has(n)) continue; const q = n.replace(/\$/g, '\\$');
    if (!new RegExp(`(?<![.\\w$])${q}\\(`).test(s)) continue; // 쓰지 않는다
    if (new RegExp(`(?:const|let|var|function)\\s+${q}(?![\\w$])|[,(]\\s*${q}\\s*(?:=|,|\\))|[{,]\\s*${q}\\s*[},:]|(?<![.\\w$])${q}\\s*=>`).test(s)) continue; // 이 파일에서 따로 만들었다
    out.push(f + ': ' + n); } return out; };
const shared = new Set(files.flatMap(f => named(src[f]).filter(([, from]) => SHARED.includes(from)).map(([n]) => n)));
test('함께 쓰는 도구(ui.js, charts.js)는 가져온 파일에서만 쓴다', () => { assert.ok(shared.size > 10); assert.deepEqual(files.flatMap(f => missing(f, src[f], shared)), []); });
test('가져오기를 빠뜨리면 잡는다', () => { assert.deepEqual(missing('x.js', "import { $ } from './ui.js';\nconst a = v => `${josa(v, '은', '는')}`;", new Set(['$', 'josa'])), ['x.js: josa']); assert.deepEqual(missing('x.js', "const b = 1, josa = (w, a, b) => w + a; josa('가', '은', '는');", new Set(['josa'])), []); });
