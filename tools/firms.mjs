// 졸업생이 간 직장을 회사 → 전공으로 나누고, 그 선배들이 들은 과목과 비교과를 잇는다(data/firms.json, 화면은 js/firm.js).
// 학교 자료에는 회사 이름만 있고 맡은 일(직무)은 없다. 같은 회사라도 전공에 따라 준비가 달라서 전공별로 나눈다. 5명 이상 간 회사와 전공만 낸다.
// npm run build에 들어 있다. 이 파일만 고쳤을 때는 npm run firms로 몇 초 만에 다시 만든다.
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { clubs, grads, samples, group, sub, clean, major as isMajor, tally, uniq, by, pct, r1 } from './people.mjs';
import { field, firm, GROUP } from './fields.mjs';
import { hid } from './clubs.mjs';
const MIN = 5, FROM = '202402', TO = '202502', KIN = [0, 1, 2, 4]; // 심리지원(3)은 여럿을 묶어도 직장 화면에는 넣지 않는다
// 전체에서 빼면 5명 미만이 드러나는 칸은 정확한 인원 대신 「15명 이상」처럼 5명 단위로 낸다: [이름, 인원 또는 null, 이상]
const cells = (l, f) => { const t = tally(l, f), big = t.filter(x => x[1] >= MIN), rest = l.length - big.reduce((a, x) => a + x[1], 0), safe = !rest || rest >= MIN; return { l: big.map(([k, n]) => [k, safe ? n : null, safe ? n : n - n % MIN]), rest: rest >= MIN ? rest : null }; };
// 견주는 비율이 q일 때 n명 가운데 k명 이상이 우연히 나올 확률. 5%보다 작고 15%포인트 넘게 많을 때만 「눈에 띄게 많다」(1)고 표시한다.
export const chance = (k, n, q) => { let s = 0; for (let i = k; i <= n; i++) { let c = 1; for (let j = 0; j < i; j++) c = c * (n - j) / (j + 1); s += c * q ** i * (1 - q) ** (n - i); } return s; };
const many = (k, n, q) => k >= MIN && k / n - q >= .15 && chance(k, n, Math.min(.999, q)) < .05 ? 1 : 0;
// 견줄 사람들은 [몫, 같은 전공 같은 때의 다른 졸업생] 묶음이다. 여러 전공이 섞인 회사는 전공 구성을 똑같이 맞춰 견준다. 그래야 공대생이 많아서 생긴 차이를 회사의 차이로 보지 않는다.
const expect = (o, f) => { let k = 0, s = 0, w = 0; for (const [n, x] of o) if (x.length >= MIN) { const c = x.reduce((a, g) => a + (+f(g)), 0); k += x.filter(g => +f(g) > 0).length; s += n * c / x.length; w += n; } return [k, w ? s / w : NaN]; };
// 하는 일마다 가까운 과목(data/roles.json, 학교 AI가 과목 이름을 보고 나눈 표). 한 사람이 평균 몇 과목 들었는지 센다.
const WORKS = (f => fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')).list.map(r => new Set(r.c)) : [])(new URL('../data/roles.json', import.meta.url));
// 해마다 여는 같은 비교과를 한 이름으로 묶는다. 연도, 학기, 회차, 「사전신청」을 뺀다: '2022학년도 2학기 도란도란 스터디그룹 - 도란도란 스터디그룹 (일반)' → '도란도란 스터디그룹'
export const root = n => n.split(' - ')[0].replace(/^(?:\[[^\]]*\]\s*)+(?=\S)/, '').replace(/(?<!\d)20\d\d\s*(?:학년도|년도|년)?[-\s]*(?:(?:[12]|여름|겨울|동계|하계)\s*학기|상반기|하반기|[12](?=[\s\]]))?\s*/g, '').replace(/\s*\((?:일반|[^()]*그룹|\d박 ?\d일|온라인|비대면|대면|\d차)[^()]*\)\s*$/, '').replace(/\s*(?:사전\s?신청|참여\s?신청|신청|모집|\(클\))$/, '').replace(/^['‘]([^'’]+)['’]/, '$1').replace(/^[\s:,_-]+|[\s:,_-]+$/g, '') || n;
// [이 회사로 간 사람의 비율, 견줄 비율, 눈에 띄게 많은가]. 5명 미만이면 null
const two = (l, o, f) => { const a = l.filter(f).length, [k, q] = expect(o, f); return [a >= MIN ? pct(a, l.length) : null, k >= MIN ? Math.round(q * 100) : null, q >= 0 ? many(a, l.length, q) : 0]; };
// 평균은 그 일(비교과)을 실제로 한 사람이 5명 이상일 때만 낸다. 다섯 명 가운데 한 사람의 부전공 기록이 평균으로 비치지 않게 한다.
const avg = (o, f) => { const [k, q] = expect(o, f); return k >= MIN ? r1(q) : null; };
// 비교과에 간 비율: 세부 종류(kind)와 이름(top). 심리지원은 빼고, 5명 이상이 함께 간 것만 낸다.
const clubbed = (l, o) => { const rate = (f, cap, name) => { const have = k => g => g.v.some(v => v.g !== 3 && f(v) === k); return tally(l.flatMap(g => [...new Set(g.v.filter(v => v.g !== 3).map(f))]), x => x).filter(x => x[1] >= MIN && !/심리|(개인|집단|학습)\s?상담|마음/.test(x[0])).slice(0, cap).map(([k]) => [...name(k), ...two(l, o, have(k))]); }; return { kind: rate(v => v.g + '|' + v.s, 6, k => [+k.split('|')[0], k.split('|')[1]]), top: rate(v => v.r ??= root(v.n), 6, k => [k]) }; };
// 과목 밖에서 한 일: 장기현장실습, 복수·부전공, 비교과 평균 횟수와 비율
const act = (l, o) => ({ away: two(l, o, g => g.list.has('장기현장실습')), dbl: two(l, o, g => [...g.list.values()].some(i => i.k === 2)), v: KIN.map(k => { const f = g => g.v.filter(v => v.g === k).length; return [k, avg([[1, l]], f), avg(o, f)]; }), ...clubbed(l, o) });
// l: 이 회사로 간 한 전공의 졸업생, o: 같은 전공, 같은 때 졸업생 가운데 이 회사로 가지 않은 사람
function crew(l, x) {
  const o = [[l.length, x]], mode = (c, f) => tally(l.filter(g => g.list.has(c)), g => f(g.list.get(c)))[0][0], near = r => g => [...g.list].filter(([c, i]) => isMajor(i.k) && r.has(c)).length;
  const c = [...new Set(l.flatMap(g => [...g.list].filter(([, i]) => isMajor(i.k)).map(x => x[0])))].filter(c => c !== '장기현장실습' && l.filter(g => g.list.has(c)).length >= MIN).map(c => [c, mode(c, i => i.k), mode(c, i => i.t), ...two(l, o, g => g.list.has(c))]).sort((a, b) => b[5] - a[5] || (b[3] - (b[4] ?? 0)) - (a[3] - (a[4] ?? 0)) || b[3] - a[3] || (a[0] < b[0] ? -1 : 1));
  return { of: x.length, w: WORKS.map((r, i) => [i, avg([[1, l]], near(r)), avg(o, near(r))]).filter(x => x[1] >= .5).sort((a, b) => b[1] - a[1]).slice(0, 6), c, ...act(l, o) };
}
// 인원을 「10명 이상」으로 가린 칸은 비율에서 인원이 거꾸로 계산되지 않게 10% 단위로 낸다
const blur = v => { const r = p => p == null || p === 100 ? p : Math.min(90, Math.max(10, Math.round(p / 10) * 10)); for (const c of v.c || []) c[3] = r(c[3]); for (const k of ['away', 'dbl']) v[k][0] = r(v[k][0]); for (const x of v.kind) x[2] = r(x[2]); for (const x of v.top) x[1] = r(x[1]); return v; };
// known: 회사명이 등록된 졸업생, base: 같은 때 졸업한 모두, files: 전공 자료 목록(번호를 찾는 데 쓴다)
export function firms(known, base, files) {
  const id = new Map(files.map(f => [f.m, f.id])), peer = by(base, g => g.major), five = n => n - n % MIN;
  // 회사 한 곳. wide는 계열처럼 회사별 숫자와 겹치는 묶음이라 인원을 모두 5명 단위로 낸다(빼서 다른 회사의 인원을 알아내지 못하게).
  const one = (c, l, f, wide) => {
    const m = cells(l, g => g.major), seen = (n, a) => wide ? [null, five(a)] : [n, a], here = new Set(l), other = k => peer.get(k).filter(g => !here.has(g)), all = act(l, [...by(l, g => g.major)].map(([k, x]) => [x.length, other(k)]));
    return { c, f, n: wide ? null : l.length, a: wide ? five(l.length) : l.length, m: m.l.map(([k, n0, a0]) => { const x = l.filter(g => g.major === k), [n, a] = seen(n0, a0), v = crew(x, other(k)); return { m: k, id: id.get(k) || '', n, a, ...(n == null ? blur(v) : v) }; }), rest: wide ? null : m.rest, u: cells(l, g => g.col).l.map(([k, n, a]) => [k, ...seen(n, a)]), all: wide ? blur(all) : all };
  };
  return { from: FROM, to: TO, reg: known.length, kinds: uniq(known, g => g.co), of: base.length,
    l: [...by(known, g => g.co)].filter(([, l]) => l.length >= MIN).sort((a, b) => b[1].length - a[1].length || (a[0] < b[0] ? -1 : 1)).map(([c, l]) => one(c, l, l[0].f)),
    g: GROUP.map(([c, r]) => [c, known.filter(g => r.test(g.co))]).filter(([, l]) => l.length >= MIN).map(([c, l]) => ({ re: GROUP.find(x => x[0] === c)[1].source, ...one(c, l, '계열사를 묶음', true) })), // re: 「삼성전자」를 찾아도 「삼성 계열」이 나오게 한다
    col: Object.fromEntries([...by(base, g => g.major)].map(([m, l]) => [m, tally(l, g => g.col)[0][0]])), // 전공이 그때 속했던 단과대학. 2025년부터 이름이 바뀐 곳이 있다
    club: Object.fromEntries([...by(known, g => g.major)].filter(([, l]) => l.length >= 10).map(([m, l]) => [m, clubbed(l, []).top]).filter(x => x[1].length).map(([m, t]) => [m, t.map(x => x.slice(0, 2))])), // 회사명이 등록된 그 전공 선배가 많이 간 비교과
    by: Object.fromEntries([...by(known, g => g.major), ...by(known, g => g.col)].filter(([, l]) => l.length >= MIN).map(([k, l]) => [k, [l.length, uniq(l, g => g.co)]])) };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const DATA = new URL('../data/', import.meta.url), own = new Set(samples().map(s => hid(s.hag))), base = grads().filter(g => !own.has(g.h) && g.grad >= FROM && g.grad <= TO), want = new Set(base.map(g => g.h)), past = new Map();
  for (const p of clubs()) { let v; for (const r of p.rows) if (want.has(r[0])) { v ??= { g: group(p.name), s: sub(p.name), n: clean(p.name) }; past.has(r[0]) ? past.get(r[0]).push(v) : past.set(r[0], [v]); } }
  for (const g of base) { g.v = past.get(g.h) || []; g.co = firm(g.co); g.f = field(g.co); }
  const v = firms(base.filter(g => g.f), base, JSON.parse(fs.readFileSync(new URL('school.json', DATA), 'utf8')).course.majors); fs.writeFileSync(new URL('firms.json', DATA), JSON.stringify(v)); console.log('회사', v.l.length, '/', v.kinds, '졸업생', v.reg, '/', base.length, fs.statSync(new URL('firms.json', DATA)).size + '바이트');
}
