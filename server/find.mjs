// 뜻으로 찾기. 과목과 비교과 이름을 학교 AI의 임베딩 모델(bge-m3)로 숫자로 바꿔 두고(tools/topics.mjs), 질문과 가까운 것을 고른 뒤 재순위 모델로 한 번 더 가린다.
import fs from 'node:fs';
import { choose, embed, rerank, WORK } from './ai.mjs';
const DIR = new URL('../private/', import.meta.url), at = f => new URL(f, DIR); export const DIM = 1024;
let box = null;
export const has = () => fs.existsSync(at('find.json')) && fs.existsSync(at('find.bin'));
export function load() { if (box) return box; const list = JSON.parse(fs.readFileSync(at('find.json'), 'utf8')), b = fs.readFileSync(at('find.bin')), vec = new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); if (vec.length !== list.length * DIM) throw new Error('찾기 자료가 맞지 않습니다. npm run topics를 다시 실행하세요'); return box = { list, vec }; }
export const save = (list, vec) => { fs.writeFileSync(at('find.json'), JSON.stringify(list), { mode: 0o600 }); fs.writeFileSync(at('find.bin'), Buffer.from(vec.buffer), { mode: 0o600 }); box = null; };
export const unit = v => { const z = Math.hypot(...v) || 1; return v.map(a => a / z); };
// 과목(c)과 비교과(p)에서 따로 14개씩 고른 뒤, 대화 모델이 뜻이 맞는 것만 남긴다. 세 모델을 차례로 쓰는 까닭: 임베딩은 빠르지만 글자만 비슷한 것이 섞이고(「떨려요」와 「진동과소음」), 재순위 점수만으로는 짧은 과목 이름을 잘 가리지 못한다.
const logit = p => Math.log(Math.max(p, 1e-7) / (1 - Math.min(p, .999999))), head = s => s.replace(/[\d\s()[\]<>「」'".,:_/-]/g, '').slice(0, 9);
export async function search(q, n = 6) {
  const { list, vec } = load(), v = unit((await embed([q]))[0]), sim = list.map((x, i) => { let s = 0; const o = i * DIM; for (let j = 0; j < DIM; j++) s += v[j] * vec[o + j]; return s; });
  const best = async t => { const c = list.map((x, i) => i).filter(i => list[i].t === t).sort((a, b) => sim[b] - sim[a]).slice(0, 40), r = await rerank(q, c.map(i => list[i].s)), seen = new Set(); return r.map(([i, s]) => ({ x: list[c[i]], s: sim[c[i]] * 20 + logit(s) / 2 })).sort((a, b) => b.s - a.s).filter(({ x }) => { const k = t === 'c' ? x.n : head(x.n); return !seen.has(k) && seen.add(k); }).slice(0, 14); };
  const [c, p] = await Promise.all([best('c'), best('p')]), ok = await choose(q, [...c, ...p].map(v => v.x.s)).catch(() => null), good = (l, at, low) => l.filter((v, i) => ok ? ok.has(at + i) : v.s >= low).slice(0, n); return { c: good(c, 0, 4.5), p: good(p, c.length, 6) };
}
export const shape = r => ({ c: r.c.map(({ x }) => [x.n, x.m]), p: r.p.map(({ x }) => [x.n, x.g, x.y, x.v]) });
// 적은 일(직무)과 뜻이 가까운 과목만 고른다. names: 고를 과목 이름. 대화 모델이 30개씩 보고 고르고, 뜻이 가까운 순서로 늘어놓는다.
export async function related(q, names, top = 90) {
  const { list, vec } = load(), at = new Map(list.map((x, i) => [x.t + x.n, i])), c = names.filter(n => at.has('c' + n)), v = unit((await embed([q]))[0]), sim = n => { let s = 0; const o = at.get('c' + n) * DIM; for (let j = 0; j < DIM; j++) s += v[j] * vec[o + j]; return s; }, sorted = c.map(n => [n, sim(n)]).sort((a, b) => b[1] - a[1]).slice(0, top).map(x => x[0]), parts = []; for (let i = 0; i < sorted.length; i += 30) parts.push(sorted.slice(i, i + 30));
  const ok = await Promise.all(parts.map(l => choose(q, l.map(n => list[at.get('c' + n)].s), undefined, WORK).then(s => l.filter((_, i) => s?.has(i)), () => []))); return ok.flat();
}
