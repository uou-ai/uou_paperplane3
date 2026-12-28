// 4학년에 들을 과목을 고르는 계산. 자료를 만드는 도구(tools/build.mjs)와 화면이 같은 식을 쓴다.
// 쓰는 숫자는 전공별로 묶은 것뿐이다. 과목 c를 4학년에 들은 비율(base)과, 과목 a를 이미 들은 선배가 c를 들은 비율(pair).
const cap = p => Math.min(.98, Math.max(.01, p)), logit = p => Math.log(cap(p) / (1 - cap(p)));
export const TOP = 8, PULL = .35; // 가장 많이 달라지는 과목 8개까지만 보고, 서로 겹치는 몫을 줄인다

// base: { 과목: 비율 }, pair: { 과목: { 이미 들은 과목: 비율 } }, had: 이미 들은 과목(Set)
export function rank(base, pair, had) {
  return Object.entries(base).filter(([c]) => !had.has(c)).map(([c, b]) => {
    const why = Object.entries(pair[c] || {}).filter(([a]) => had.has(a)).map(([a, p]) => ({ a, p, d: logit(p) - logit(b) })).sort((x, y) => Math.abs(y.d) - Math.abs(x.d)).slice(0, TOP);
    const z = logit(b) + PULL * why.reduce((s, w) => s + w.d, 0);
    return { c, base: b, score: 1 / (1 + Math.exp(-z)), why: why.filter(w => w.d > 0).slice(0, 3) };
  }).sort((x, y) => y.score - x.score || (x.c < y.c ? -1 : 1));
}

// 선배 기록에서 base와 pair를 센다. people: [{ pre: Set, post: Set, ev: 근거로 쓸 과목 Set }]. min: 이보다 적은 인원은 쓰지 않는다.
export function count(people, min = 5) {
  const cand = {}, base = {}, pair = {}; for (const p of people) for (const c of p.post) cand[c] = (cand[c] || 0) + 1;
  const names = [...new Set(people.flatMap(p => [...(p.ev || p.pre)]))];
  for (const [c, n] of Object.entries(cand)) {
    if (n < min) continue; const open = people.filter(p => !p.pre.has(c)); if (open.length < min) continue;
    const b = n / open.length; base[c] = b; pair[c] = {};
    for (const a of names) {
      if (a === c) continue; const had = open.filter(p => p.pre.has(a)); if (had.length < min || open.length - had.length < min) continue;
      const hit = had.filter(p => p.post.has(c)).length; if (hit < min) continue;
      const p = (hit + b * 4) / (had.length + 4); if (Math.abs(p - b) >= .03) pair[c][a] = p;
    }
  }
  return { base, pair };
}

// 어느 이수 유형에 가까운지. tracks: [{ rate: { 과목: 비율 } }] 이미 들은 과목이 유형마다 얼마나 흔한지로 가린다.
export function near(tracks, had, seen) {
  if (!tracks.length) return []; const s = tracks.map(t => seen.reduce((a, c) => a + Math.log(had.has(c) ? cap(t.rate[c] ?? .02) : 1 - cap(t.rate[c] ?? .02)), 0)), m = Math.max(...s), e = s.map(v => Math.exp((v - m) * .5)), z = e.reduce((a, b) => a + b, 0);
  return e.map(v => v / z);
}

// 학생 한 명의 기록(data/students.json)과 전공 자료(data/major-*.json)로 지금 위치와 다음 과목을 정한다. at은 지금 학기(5 = 3학년 2학기)다.
export function model(s, M, at = 5) {
  const had = new Set(s.rows.map(r => r[0])), info = new Map(M.items.map(i => [i.c, i]));
  const when = c => { const b = (info.get(c)?.b || []).filter(x => x[0] > at).sort((x, y) => y[1] - x[1] || x[0] - y[0]); return b.length ? b[0][0] : at + 1; };
  const next = rank(M.base, M.pair, had).map(v => ({ ...v, t: when(v.c), k: info.get(v.c)?.k ?? 1 }));
  // 갈래를 가르는 과목: 갈래마다 들은 비율이 15%포인트 넘게 다르고, 지금 학기까지 주로 듣는 전공 과목
  const seen = M.tracks.length ? apart(M).filter(i => i.t <= at) : [], kin = near(M.tracks.map((_, j) => ({ rate: Object.fromEntries(seen.map(i => [i.c, (i.r[j] ?? 2) / 100])) })), had, seen.map(i => i.c)), best = kin.length ? kin.indexOf(Math.max(...kin)) : -1;
  const like = best < 0 ? [] : seen.filter(i => had.has(i.c)).map(i => ({ c: i.c, d: (i.r[best] ?? 0) - Math.max(...i.r.filter((_, j) => j !== best).map(v => v ?? 0)), p: i.r[best] })).filter(x => x.d >= 10).sort((a, b) => b.d - a.d).slice(0, 4);
  return { had, info, next, kin, best, like };
}
// 화면에 보여 줄 추천. 비율이 12%가 안 되는 과목은 빼고, 전공 자료가 없어 학부 전체로 볼 때(whole)는 근거가 있는 과목만 남긴다.
export const picks = (s, M, whole, at = 5) => model(s, M, at).next.filter(v => v.score >= .12 && (!whole || v.why.length)).slice(0, 10);
export const wide = i => Math.max(...i.r.map(v => v ?? 0)) - Math.min(...i.r.map(v => v ?? 0));
export const apart = M => M.items.filter(i => i.k <= 2 && i.r && wide(i) >= 15);
// 추천한 과목(앞에서 n개)이 나중에 실제로 들은 전공 과목과 얼마나 맞는지
export const score = (next, later, n = 10) => { const took = new Set(later.filter(r => r[1] <= 2).map(r => r[0])), top = next.slice(0, n), hit = top.filter(v => took.has(v.c)); return { top: top.length, hit: hit.length, took: took.size }; };
// 갈래 이름은 그 갈래에서 가장 두드러진 과목으로 부른다.
export const trackName = t => t.top.length ? (t.top[0][0].length > 13 ? t.top[0][0].slice(0, 12) + '…' : t.top[0][0]) : '여러 과목을 고르게';
// 목표로 정한 회사(data/firms.json)로 간 같은 전공 선배와 내 기록을 견준다. base: 그 선배들이 절반 넘게 들은 과목, did: 그 가운데 들은 수, will: 계획에 넣은 수, left: 남은 과목
export const firmOf = (F, c) => F.l.find(x => x.c === c) || F.g.find(x => x.c === c);
export function aim(F, c, m, had, on) { const x = firmOf(F, c), g = x?.m.find(v => v.m === m); if (!x) return null; if (!g) return { x }; const base = g.c.filter(c => c[3] >= 50), rest = base.filter(c => !had.has(c[0])); return { x, g, base, did: base.length - rest.length, will: rest.filter(c => on.has(c[0])).length, left: rest.filter(c => !on.has(c[0])).sort((a, b) => b[3] - a[3]) }; }
