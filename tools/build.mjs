// 개인별 기록(private/)을 화면에서 쓰는 묶음 자료(data/)로 만든다. npm run build
// 내보내는 숫자는 모두 5명 이상을 묶은 것이다. 이름, 학번, 바꾼 번호는 내보내지 않는다. 로그인에 쓰는 샘플 학생의 기록은 통계에서 뺀다.
import fs from 'node:fs';
import { clubs, grads, samples, KINDS, GROUPS, group, sub, clean, named, capstone, renamed, major as isMajor } from './people.mjs';
import { FIELDS, field, firm } from './fields.mjs';
import { hid } from './clubs.mjs';
import { count, rank, picks, score } from '../js/match.js';
import { STUDENTS, write } from './roster.mjs';
const MIN = 5, OUT = new URL('../data/', import.meta.url), save = (f, v) => { fs.writeFileSync(new URL(f, OUT), JSON.stringify(v)); return fs.statSync(new URL(f, OUT)).size; };
const tally = (l, f) => { const o = new Map(); for (const x of l) { const k = f(x); if (k != null && k !== '') o.set(k, (o.get(k) || 0) + 1); } return [...o].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)); };
const uniq = (l, f = x => x) => new Set(l.map(f)).size, by = (l, f) => { const o = new Map(); for (const x of l) { const k = f(x); o.has(k) ? o.get(k).push(x) : o.set(k, [x]); } return o; };
const pct = (a, b) => b ? Math.round(a / b * 100) : 0, r1 = v => Math.round(v * 10) / 10, shown = v => v >= MIN ? v : null, enough = l => uniq(l, v => v.h) >= MIN ? l.length : null; // enough: 참석 횟수는 서로 다른 사람이 5명 이상일 때만 낸다(세 명이 두 번씩 간 6번은 숨긴다)
// 5명 미만인 칸은 합쳐서 '그 밖'으로 낸다. 합쳐도 5명이 안 되면 다음으로 적은 칸까지 합쳐, 전체에서 빼서 알아낼 수 없게 한다.
const fold = l => { const o = [...l]; let rest = 0; while (o.length && (o.at(-1)[1] < MIN || rest && rest < MIN)) rest += o.pop()[1]; return { l: o, rest: rest && rest < MIN ? null : rest }; };

/* 1. 자료 읽기 */
const mine = samples(), own = new Set(mine.map(s => hid(s.hag)));
const P = clubs().filter(p => p.rows.length).map(p => ({ ...p, g: group(p.name), s: sub(p.name), title: clean(p.name), y: p.from.slice(0, 4), m: p.from.slice(0, 6) })); // 연도는 시작한 날짜로 센다. 자료의 연도(yy) 칸은 겨울방학을 넣는 해가 들쭉날쭉하다(2025에는 1~2월이 두 번 들어 있고 2022에는 없다)
const V = P.flatMap(p => p.rows.map(r => ({ h: r[0], col: r[1], dept: r[2], y: p.y, m: p.m, d: p.from, g: p.g, s: p.s })));
const past = by(V, v => v.h), all = grads().filter(g => !own.has(g.h));
for (const g of all) { g.v = (past.get(g.h) || []).map(v => ({ ...v, t: g.when(v.m) })); g.co = firm(g.co); g.f = field(g.co); g.full = !g.moved && g.reg.length >= 7; }
const years = [...new Set(V.map(v => v.y))].sort(), G5 = GROUPS.map((_, i) => i), split = l => G5.map(g => enough(l.filter(v => v.g === g)));
const made = new Date().toLocaleDateString('sv');

/* 2. 비교과 */
const often = l => { const n = tally(l, v => v.h).map(x => x[1]), b = [[1, 1], [2, 3], [4, 6], [7, 10], [11, 999]]; return b.map(([lo, hi]) => { const x = n.filter(v => v >= lo && v <= hi); return { k: hi === 999 ? lo + '번 이상' : lo === hi ? lo + '번' : `${lo}~${hi}번`, who: x.length, v: x.reduce((a, c) => a + c, 0) }; }); };
const last = '2025', now = V.filter(v => v.y === last), rankN = tally(now, v => v.h).map(x => x[1]), curve = [...Array(21)].map((_, i) => { const k = Math.round(rankN.length * i / 20); return pct(rankN.slice(0, k).reduce((a, c) => a + c, 0), now.length); });
// 한 사람이 처음, 두 번째, 세 번째로 간 비교과의 종류
const steps = [...past.values()].map(l => [...l].sort((a, b) => a.d < b.d ? -1 : 1).slice(0, 3).map(v => v.g)), hop = i => tally(steps.filter(s => s.length > i), s => s[i] + '-' + (s.length > i + 1 ? s[i + 1] : 'x')).filter(x => x[1] >= MIN).map(([k, n]) => [...k.split('-').map(v => v === 'x' ? 'x' : +v), n]);
const unitOf = l => ({ v: l.length, who: uniq(l, v => v.h), g: split(l), y: Object.fromEntries(years.map(y => [y, enough(l.filter(v => v.y === y))])) });
const units = [...by(V.filter(v => v.col && !/대학원/.test(v.col)), v => v.col)].map(([n, l]) => ({ n, ...unitOf(l), d: [...by(l.filter(v => v.dept), v => v.dept)].map(([d, x]) => ({ n: d, ...unitOf(x) })).filter(d => d.who >= MIN).sort((a, b) => b.v - a.v) })).filter(u => u.who >= MIN).sort((a, b) => b.v - a.v);
const entered = all.filter(g => g.adm >= 2021 && g.full); // 입학부터 졸업까지 비교과 기록이 모두 있는 졸업생
const C = {
  from: P.map(p => p.from).sort()[0], to: P.map(p => p.from).sort().at(-1), programs: P.length, visits: V.length, who: past.size,
  years: years.map(y => { const l = V.filter(v => v.y === y); return { y, p: P.filter(p => p.y === y).length, v: l.length, who: uniq(l, v => v.h), g: split(l) }; }),
  cal: Object.fromEntries(years.map(y => [y, [...Array(12)].map((_, m) => enough(V.filter(v => v.m === y + String(m + 1).padStart(2, '0'))))])),
  gm: G5.map(g => [...Array(12)].map((_, m) => enough(V.filter(v => v.g === g && +v.m.slice(4) === m + 1)))),
  subs: [...by(V, v => v.g + '|' + v.s)].map(([k, l]) => ({ g: +k.split('|')[0], n: k.split('|')[1], v: l.length, who: uniq(l, v => v.h) })).filter(s => s.who >= MIN).sort((a, b) => b.v - a.v),
  units, often: often(now), curve, last, hop: [hop(0), hop(1)],
  life: { n: entered.length, t: [...Array(8)].map((_, t) => G5.map(g => { const l = entered.filter(p => p.v.some(v => v.t === t && v.g === g)); return shown(l.length) && pct(l.length, entered.length); })), avg: [...Array(8)].map((_, t) => r1(entered.reduce((a, p) => a + p.v.filter(v => v.t === t).length, 0) / (entered.length || 1))) },
};

/* 3. 전공별 수강 */
const share = (l, n, f) => { const k = l.filter(f).length; return k >= MIN ? pct(k, n) : null; };
// 이수 유형: 전공 과목을 비슷하게 고른 선배끼리 묶는다(구면 k-평균). 같은 자료면 늘 같은 결과가 나온다.
// 과목마다, 그 과목을 주로 듣는 학기를 같은 해에 보낸 선배들의 평균과 견준 차이로 묶는다. 이렇게 하지 않으면 교육과정이 바뀐 해를 앞뒤로 갈라 「예전 졸업생」과 「요즘 졸업생」이 되거나, 휴학한 사람과 하지 않은 사람이 된다.
// 인원이 적은 해는 전체 평균 쪽으로 당긴다. 갈래마다 들은 비율(r)과 두드러진 과목도 이 차이로 정한다.
function tracks(g) {
  if (g.length < 36) return []; const N = g.length, df = new Map(), term = new Map(); for (const p of g) for (const [c, i] of p.list) if (isMajor(i.k)) { df.set(c, (df.get(c) || 0) + 1); if (!term.has(c)) term.set(c, Array(8).fill(0)); term.get(c)[i.t]++; }
  const F = [...df].filter(([, n]) => n >= .1 * N && n <= .85 * N).map(x => x[0]).sort(); if (F.length < 8) return [];
  const on = (p, c) => p.list.has(c) && isMajor(p.list.get(c).k) ? 1 : 0, PULL = 2, year = (p, t) => p.reg[Math.min(t, p.reg.length - 1)].slice(0, 4), peers = c => { const t = term.get(c), at = t.indexOf(Math.max(...t)), m = new Map([...by(g, p => year(p, at))].map(([y, l]) => [y, (l.reduce((a, p) => a + on(p, c), 0) + PULL * df.get(c) / N) / (l.length + PULL)])); return p => on(p, c) - m.get(year(p, at)); };
  const off = F.map(peers), X = g.map(p => { const v = off.map(f => f(p)), z = Math.hypot(...v) || 1; return v.map(a => a / z); }), dot = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };
  let seed = 20261228; const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; }; let best = null;
  for (const k of [2, 3, 4]) {
    let top = null; for (let t = 0; t < 60; t++) {
      let c = [...Array(k)].map(() => X[Math.floor(rnd() * N)]), a = []; for (let i = 0; i < 50; i++) { const b = X.map(v => { let j = 0, s = -9; c.forEach((u, q) => { const d = dot(v, u); if (d > s) { s = d; j = q; } }); return j; }); if (b.join() === a.join()) break; a = b; c = c.map((u, q) => { const w = X.filter((_, j) => a[j] === q); if (!w.length) return X[Math.floor(rnd() * N)]; const s = u.map((_, z) => w.reduce((m, v) => m + v[z], 0)), z = Math.hypot(...s) || 1; return s.map(v => v / z); }); }
      const sc = X.reduce((s, v, j) => s + dot(v, c[a[j]]), 0); if (!top || sc > top.sc) top = { sc, a };
    }
    const size = [...Array(k)].map((_, i) => top.a.filter(a => a === i).length); if (Math.min(...size) < 10) continue;
    const sil = X.reduce((s, v, j) => { const m = size.map((_, i) => { const w = X.filter((_, q) => top.a[q] === i && q !== j); return w.length ? w.reduce((a, u) => a + 1 - dot(v, u), 0) / w.length : 9; }), a = m[top.a[j]], b = Math.min(...m.filter((_, i) => i !== top.a[j])); return s + (b - a) / Math.max(a, b); }, 0) / N;
    if (!best || sil > best.sil + .01) best = { sil, a: top.a, k };
  }
  if (!best) return []; const l = [...Array(best.k)].map((_, i) => g.filter((_, j) => best.a[j] === i)).sort((a, b) => b.length - a.length);
  const avg = (l, f) => l.reduce((a, x) => a + f(x), 0) / l.length;
  return l.map(p => { const rest = g.filter(x => !p.includes(x)), r = F.map((c, i) => ({ c, a: p.filter(x => x.list.has(c)).length, b: rest.filter(x => x.list.has(c)).length, d: avg(p, off[i]) - avg(rest, off[i]) })).filter(v => v.a >= MIN && v.d >= .12 && v.a / p.length - v.b / rest.length >= .12).sort((x, y) => y.d - x.d);
    return { p, sil: best.sil, rate: c => { const f = term.has(c) && peers(c), a = p.filter(x => x.list.has(c)).length; return a < MIN ? null : f ? Math.round(Math.min(1, Math.max(0, df.get(c) / N + avg(p, f))) * 100) : pct(a, p.length); }, top: r.slice(0, 6).map(v => [v.c, pct(v.a, p.length), v.b >= MIN ? pct(v.b, rest.length) : null]) }; });
}
// 추천의 근거(ev)는 전공 과목만 쓴다. 교양까지 넣어도 맞히는 비율이 같고(46.7%와 46.8%), 「교양을 들었으니 이 전공을 들으세요」 같은 설명이 나오지 않는다.
const split4 = g => ({ grad: g.grad, y4: +(g.reg[6] || '0').slice(0, 4), yr: new Map(g.all.filter(a => a.t >= 6 && isMajor(a.k)).map(a => [a.c, +a.raw[0]])), by: g.reg[6] ? g.reg[6].slice(0, 4) + (g.reg[6][4] === '1' ? '02' : '08') : '0', pre: new Set([...g.list].filter(([, i]) => i.t < 6).map(x => x[0])), ev: new Set([...g.list].filter(([, i]) => i.t < 6 && isMajor(i.k)).map(x => x[0])), post: new Set([...g.list].filter(([, i]) => i.t >= 6 && isMajor(i.k)).map(x => x[0])) });
// 없어졌거나 이름이 바뀐 과목은 추천하지 않는다: 4학년이 되는 해(y)와 그 전해에 아무도 듣지 않은 과목을 뺀다.
const alive = (o, y) => { const s = new Set(); for (const p of o) for (const [c, t] of p.yr) if (t === y || t === y - 1) s.add(c); return s; }, NEXT = Math.max(...all.flatMap(g => g.reg.map(r => +r.slice(0, 4))));
const hit = (l, x) => l.filter(c => x.post.has(c)).length;
let left = 0; const files = [], check = [], early = { n: 0, a: 0, b: 0 }; for (const f of fs.readdirSync(OUT)) if (/^major-\d+\.json$/.test(f)) fs.unlinkSync(new URL(f, OUT));
const groups = [...by(all, g => g.major)].filter(([, l]) => l.length >= 10).sort((a, b) => b[1].length - a[1].length || (a[0] < b[0] ? -1 : 1));
// 전공 인원이 10명이 안 되는 샘플 학생은 학부 전체를 묶은 자료를 본다.
for (const d of new Set(mine.filter(s => !groups.some(g => g[0] === s.major)).map(s => s.dept))) { const l = all.filter(g => g.dept === d); if (l.length >= 10) groups.push([d + ' 전체', l]); }
for (const [name, g] of groups) {
  const N = g.length, full = g.filter(p => p.full), last = [...g].sort((a, b) => a.grad < b.grad ? 1 : -1)[0], cnt = new Map(); for (const p of g) for (const [c, i] of p.list) { const o = cnt.get(c) || { n: 0, k: {}, t: {} }; o.n++; o.k[i.k] = (o.k[i.k] || 0) + 1; o.t[i.t] = (o.t[i.t] || 0) + 1; cnt.set(c, o); }
  const T = tracks(full), mode = o => +Object.entries(o).sort((a, b) => b[1] - a[1] || a[0] - b[0])[0][0];
  const pool = full.map(split4), q = count(pool, MIN), now4 = alive(pool, NEXT), gone = Object.keys(q.base).filter(c => !now4.has(c)), round = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, Math.round(v * 100) / 100]));
  const items = [...cnt].filter(([, o]) => o.n >= MIN).map(([c, o]) => ({ c, k: mode(o.k), p: pct(o.n, N), t: mode(o.t), b: Object.entries(o.t).filter(([, n]) => n >= MIN).map(([t, n]) => [+t, pct(n, N)]), ...(T.length ? { r: T.map(t => t.rate(c)) } : {}), ...(gone.includes(c) && mode(o.t) >= 6 ? { z: 1 } : {}) })).sort((a, b) => a.t - b.t || b.p - a.p);
  // 한 사람씩 빼고 다시 계산해, 추천 10과목이 실제로 들은 과목을 얼마나 맞히는지 잰다.
  const guess = (o, x) => { const w = count(o, MIN), ok = alive(o, x.y4), l = rank(w.base, w.pair, x.pre).filter(v => ok.has(v.c)).slice(0, 10).map(v => v.c), pc = tally(o.flatMap(y => [...y.post]), c => c).filter(([c, m]) => m >= MIN && !x.pre.has(c) && ok.has(c)).slice(0, 10).map(v => v[0]); return l.length ? { l, a: hit(l, x) / l.length, b: hit(pc, x) / pc.length, ra: hit(l, x) / x.post.size, rb: hit(pc, x) / x.post.size } : null; };
  let a = 0, b = 0, ra = 0, rb = 0, n = 0; if (full.length >= 20) for (const x of pool) { if (x.post.size < 3) continue; const v = guess(pool.filter(y => y !== x), x); if (v) { a += v.a; b += v.b; ra += v.ra; rb += v.rb; n++; }
    // 더 엄격한 시험: 그 사람이 4학년이 되기 전에 졸업한 선배(20명 이상일 때)만 쓴다. 지금 3학년에게 추천할 때와 같은 조건이다.
    const o = pool.filter(y => y.grad <= x.by), e = o.length >= 20 && guess(o, x); if (e) { early.a += e.a; early.b += e.b; early.n++; } }
  if (n) check.push({ m: name, n, a: pct(a, n), b: pct(b, n), ra: pct(ra, n), rb: pct(rb, n) });
  const jobs = g.filter(p => p.grad >= '202402' && p.grad <= '202502'), reg = jobs.filter(p => p.f), ent = g.filter(p => p.adm >= 2021 && p.full);
  const lib = tally(full.flatMap(p => [...p.list].filter(([, i]) => i.k === 4 && i.t >= 6).map(x => x[0])), c => c).filter(x => x[1] >= MIN).slice(0, 12).map(([c, n]) => [c, pct(n, full.length)]);
  for (const c of gone) { delete q.base[c]; delete q.pair[c]; } left += gone.length;
  const id = String(files.length + 1).padStart(2, '0');
  const v = { m: name, dept: last.dept, col: last.col, n: N, full: full.length, grads: tally(g, p => p.grad.slice(0, 4)).sort().map(([y, n]) => [y, shown(n)]), moved: shown(g.length - full.length),
    items, load: [...Array(8)].map((_, t) => KINDS.map((_, k) => r1(full.reduce((s, p) => s + [...p.list.values()].filter(i => i.t === t && i.k === k).length, 0) / (full.length || 1)))), dbl: share(g, N, p => [...p.list.values()].some(i => i.k === 2)), away: share(g, N, p => p.list.has('장기현장실습')),
    tracks: T.map(t => ({ n: t.p.length, top: t.top, dbl: share(t.p, t.p.length, p => [...p.list.values()].some(i => i.k === 2)), away: share(t.p, t.p.length, p => p.list.has('장기현장실습')), late: pct(t.p.filter(p => p.grad >= '202508').length, t.p.length), f: (x => ({ l: x.l, rest: x.rest }))(fold(tally(t.p.filter(p => p.f), p => p.f))) })), sil: T[0] ? Math.round(T[0].sil * 100) / 100 : null,
    base: round(q.base), pair: Object.fromEntries(Object.entries(q.pair).map(([c, o]) => [c, round(o)])), lib,
    job: { of: jobs.length, reg: shown(reg.length), ...(reg.length >= MIN ? fold(tally(reg, p => p.f)) : { l: [], rest: 0 }) },
    club: { n: g.length, avg: G5.map(k => r1(g.reduce((s, p) => s + p.v.filter(v => v.g === k).length, 0) / N)), any: G5.map(k => share(g, N, p => p.v.some(v => v.g === k))), ent: ent.length >= 10 ? { n: ent.length, t: [...Array(8)].map((_, t) => G5.map(k => share(ent, ent.length, p => p.v.some(v => v.t === t && v.g === k)))) } : null } };
  files.push({ id, m: name, ...(name.endsWith(' 전체') ? { whole: 1 } : {}), dept: v.dept, col: v.col, n: N, k: T.length, avg: r1(g.filter(p => p.full).reduce((s, p) => s + p.list.size, 0) / (full.length || 1)), size: save(`major-${id}.json`, v) });
}

/* 4. 진출 */
const base = all.filter(g => g.grad >= '202402' && g.grad <= '202502'), known = base.filter(g => g.f), ratio = l => ({ n: l.length, reg: l.length >= MIN ? l.filter(g => g.f).length : null });
const has = c => g => g.list.has(c), dbl = g => [...g.list.values()].some(i => i.k === 2), job = n => g => g.v.filter(v => v.g === 1).length >= n;
const TEST = [['장기현장실습을 함', has('장기현장실습')], ['복수·부전공을 함', dbl], ['취업지원 비교과에 3번 이상 감', job(3)], ['비교과에 모두 10번 이상 감', g => g.v.length >= 10], ['캡스톤디자인을 들음', capstone]];
// 전공과 졸업 시기가 같은 사람끼리 견준 등록 비율 차이(%p)와 95% 오차. 맨틀-헨젤 방법으로 무리마다 낸 차이를 인원에 맞춰 더한다.
// 「공대생이 현장실습을 많이 하고 회사도 많이 등록된다」처럼 전공 때문에 생기는 차이를 뺀 값이다.
const paired = f => { const S = new Map(); for (const g of base) { const k = g.major + g.grad, o = S.get(k) || [0, 0, 0, 0]; o[(f(g) ? 0 : 2) + (g.f ? 0 : 1)]++; S.set(k, o); }
  let d = 0, w = 0, v = 0; for (const [a, b, c, e] of S.values()) { const p = a + b, q = c + e, n = p + q; if (!p || !q) continue; d += (a * q - c * p) / n; w += p * q / n; v += (a * b * q ** 3 + c * e * p ** 3) / (p * q * n * n); } return { d: Math.round(d / w * 100), e: Math.round(1.96 * Math.sqrt(v) / w * 100) }; };
const J = {
  grads: tally(all, g => g.grad).sort((a, b) => a[0] < b[0] ? -1 : 1).map(([k, n]) => ({ k, n: shown(n), reg: (r => r >= MIN ? r : null)(all.filter(g => g.grad === k && g.f).length) })).filter(x => x.n), base: base.length, reg: known.length,
  f: fold(tally(known, g => g.f)), col: [...by(known, g => g.col)].map(([n, l]) => ({ n, reg: l.length, of: base.filter(g => g.col === n).length, ...fold(tally(l, g => g.f)) })).filter(c => c.reg >= MIN).sort((a, b) => b.reg - a.reg),
  cos: tally(known, g => g.co).filter(x => x[1] >= MIN), kinds: uniq(known, g => g.co),
  test: TEST.map(([k, f]) => ({ k, yes: ratio(base.filter(f)), no: ratio(base.filter(g => !f(g))), same: paired(f) })), bins: [[0, 2], [3, 5], [6, 10], [11, 20], [21, 999]].map(([lo, hi]) => ({ k: hi === 999 ? lo + '번 이상' : `${Math.max(1, lo)}~${hi}번`, ...ratio(base.filter(g => g.v.length >= lo && g.v.length <= hi)) })),
  who: FIELDS.map(f => { const l = known.filter(g => g.f === f); return l.length < 10 ? null : { f, n: l.length, away: share(l, l.length, has('장기현장실습')), dbl: share(l, l.length, dbl), job: r1(l.reduce((a, g) => a + g.v.filter(v => v.g === 1).length, 0) / l.length), v: r1(l.reduce((a, g) => a + g.v.length, 0) / l.length), m: fold(tally(l, g => g.major)).l.slice(0, 5) }; }).filter(Boolean),
};
const lib = tally(all.flatMap(g => [...g.list].filter(([, i]) => i.k === 4).map(x => x[0])), c => c).filter(x => x[1] >= MIN), whole = all.filter(g => g.full);
const K = { n: all.length, full: whole.length, lib: lib.slice(0, 60).map(([c, n]) => [c, pct(n, all.length)]), courses: uniq(all.flatMap(g => g.all.map(a => a.c))), rows: all.reduce((a, g) => a + g.all.length, 0), avg: r1(whole.reduce((a, g) => a + g.list.size, 0) / whole.length),
  load: [...Array(8)].map((_, t) => KINDS.map((_, k) => r1(whole.reduce((s, p) => s + [...p.list.values()].filter(i => i.t === t && i.k === k).length, 0) / whole.length))),
  col: [...by(all, g => g.col)].filter(([, l]) => l.length >= 10).map(([n, l]) => ({ n, who: l.length, dbl: share(l, l.length, dbl), away: share(l, l.length, has('장기현장실습')), cap: share(l, l.length, capstone), mix: KINDS.map((_, k) => r1(l.reduce((s, p) => s + [...p.list.values()].filter(i => i.k === k).length, 0) / l.length)) })).sort((a, b) => b.who - a.who) };
// 졸업 연도마다 어떤 주제의 과목을 들었나. 과목 이름에 든 낱말로 나눈다(데이터통신·데이터베이스는 AI·데이터로 세지 않는다). 교양에서 늘었는지 전공에서 늘었는지 가리려고 둘로 센다.
const TOPIC = [['코딩·소프트웨어', /프로그래밍|소프트웨어|코딩/], ['AI·데이터', /인공지능|(?<![A-Za-z])AI(?![A-Za-z])|머신러닝|기계학습|딥러닝|데이터(?!통신|베이스)/], ['창업', /창업|벤처|기업가/], ['친환경·에너지', /저탄소|친환경|탄소|그린|기후|ESG|신재생|지속가능/i], ['반도체·배터리', /반도체|배터리|이차전지|연료전지/]];
const gy = tally(whole, g => g.grad.slice(0, 4)).filter(x => x[1] >= 100).map(x => x[0]).sort(), inY = gy.map(y => whole.filter(g => g.grad.startsWith(y)));
K.trend = { y: gy, n: inY.map(l => l.length), l: TOPIC.map(([k, re]) => ({ k, all: inY.map(l => share(l, l.length, g => [...g.list.keys()].some(c => re.test(c)))), own: inY.map(l => share(l, l.length, g => [...g.list].some(([c, i]) => isMajor(i.k) && re.test(c)))), top: tally(whole.flatMap(g => [...g.list.keys()].filter(c => re.test(c))), c => c).filter(x => x[1] >= MIN).slice(0, 4).map(x => x[0]) })) };
// 입학해서 졸업까지 걸린 해. 2월 졸업은 그해까지, 8월 졸업은 반년을 더한다. 절반 넘게 정규학기를 10번 이상 다닌 전공은 5년 과정이므로 뺀다.
const span = g => +g.grad.slice(0, 4) + (g.grad.slice(4) === '08' ? .5 : 0) - g.adm, mid = l => l.map(span).sort((a, b) => a - b)[l.length >> 1];
const five = [...by(whole, g => g.major)].filter(([, l]) => l.length >= MIN && l.filter(g => g.reg.length >= 10).length > l.length / 2).map(x => x[0]).sort(), done4 = whole.filter(g => !five.includes(g.major));
K.span = { n: done4.length, mid: mid(done4), four: share(done4, done4.length, g => span(g) <= 4), skip: five, col: [...by(done4, g => g.col)].filter(([, l]) => l.length >= 30).map(([n, l]) => ({ n, who: l.length, four: share(l, l.length, g => span(g) <= 4), mid: mid(l) })).filter(c => c.four != null).sort((a, b) => b.four - a.four) };
const sum = (k, l = check) => pct(l.reduce((a, c) => a + c[k] * c.n / 100, 0), l.reduce((a, c) => a + c.n, 0));

/* 4-1. 말로 묻는 통계(js/ask.js)에 쓰는 표: 연도 × 소속 × 종류마다 [참석 연인원, 학생 수] */
const CU = ['', ...units.flatMap(u => [u.n, ...u.d.map(d => d.n)])].filter((v, i, a) => a.indexOf(v) === i), cube = [];
for (const [yi, y] of [...years, ''].entries()) for (const [ui, u] of CU.entries()) { const l = V.filter(v => (!y || v.y === y) && (!u || v.col === u || v.dept === u)); for (const g of [...G5, 5]) { const x = g === 5 ? l : l.filter(v => v.g === g), w = uniq(x, v => v.h); if (w >= MIN) cube.push([yi, ui, g, x.length, w]); } }

/* 5. 저장 */
const S = { made, min: MIN, groups: GROUPS, kinds: KINDS, fields: FIELDS, club: C, course: { ...K, majors: files }, job: J, check: { n: check.reduce((a, c) => a + c.n, 0), a: sum('a'), b: sum('b'), ra: sum('ra'), rb: sum('rb'), early: { n: early.n, a: pct(early.a, early.n), b: pct(early.b, early.n) }, by: check.sort((a, b) => b.n - a.n) } };
console.log('school.json', save('school.json', S), 'cube.json', save('cube.json', { years: [...years, ''], units: CU, rows: cube }));
// 비교과 목록. 같은 학기에 같은 이름으로 여러 번 연 것은 하나로 합친다. 심리검사처럼 학과마다 연 것도 이름에서 학과를 뺀다.
const D = [...new Set(units.flatMap(u => u.d.map(d => d.n)))], book = {}; for (const y of years) {
  const m = new Map(); for (const p of P.filter(p => p.y === y)) { const n = p.title, k = [p.term, p.g, p.s, n].join('|'), o = m.get(k) || { n, g: p.g, s: p.s, t: p.term, m: p.m, p: 0, x: 0, h: new Set(), u: {} }; o.p += p.rows.length; o.x++; if (p.m < o.m) o.m = p.m; for (const r of p.rows) { const d = o.u[r[2]] ??= { n: 0, h: new Set() }; d.n++; d.h.add(r[0]); o.h.add(r[0]); } m.set(k, o); }
  book[y] = [...m.values()].filter(o => o.h.size >= MIN).map(o => [o.n, o.g, o.s, o.t, o.m, o.p, o.x, Object.entries(o.u).filter(([d, v]) => v.h.size >= MIN && D.includes(d)).sort((a, b) => b[1].n - a[1].n).map(([d, v]) => [D.indexOf(d), v.n])]).sort((a, b) => b[5] - a[5]);
}
console.log('programs.json', save('programs.json', { made, min: MIN, groups: GROUPS, units: D, years: book }), Object.values(book).map(l => l.length).join(' '));
// 로그인에 쓰는 샘플 학생. 이름과 학번은 지어낸 것으로 바꾸었다(tools/roster.mjs). 심리지원 비교과는 개인 기록에서 뺀다.
const open = new Set(P.filter(p => uniq(p.rows, r => r[0]) >= MIN && p.g !== 3).map(p => p.no)), people = mine.map((s, i) => { const h = hid(s.hag), l = P.filter(p => open.has(p.no) && p.rows.some(r => r[0] === h)).sort((a, b) => a.from < b.from ? -1 : 1).map(p => [p.g, p.s, p.title, s.when(p.m), p.m]), rows = [...s.list].map(([c, o]) => [c, o.k, o.t]);
  return { k: STUDENTS[i].k, rows: rows.filter(r => r[2] < 6), later: rows.filter(r => r[2] >= 6), club: l.filter(c => c[4] < '202503'), clubLater: l.filter(c => c[4] >= '202503') }; });
console.log('students.json', save('students.json', { made, list: people }), people.map(p => p.rows.length + '+' + p.later.length + '/' + p.club.length + '+' + p.clubLater.length).join(' '));
write();
// 추천을 샘플 학생의 실제 4학년 기록과 맞춰 본 결과도 통계에 넣는다.
const read = f => JSON.parse(fs.readFileSync(new URL(f, OUT), 'utf8'));
S.check.mine = people.map((p, i) => { const s = mine[i], f = files.find(x => x.m === s.major) || files.find(x => x.whole && x.dept === s.dept), M = f && read(`major-${f.id}.json`); if (!M) return null; return { m: s.major, ...score(picks(p, M, f.whole), p.later) }; }).filter(Boolean);
save('school.json', S);
for (const f of fs.readdirSync(OUT)) if (named(fs.readFileSync(new URL(f, OUT), 'utf8')).length) throw new Error(f + '에 사람 이름이 남았습니다');
for (const [m, l] of by(all, g => g.major)) for (const [a, b] of renamed(l)) console.log(`${m}의 「${a}」와 「${b}」는 이름만 바뀐 과목으로 보입니다. tools/people.mjs의 SAME에 넣을지 확인하세요.`);
console.log('추천에서 뺀 없어진 과목', left);
console.log('졸업생', all.length, '전공', files.length, '회사', known.length, '/', base.length, '추천', S.check.a, S.check.b, S.check.ra, S.check.rb);
