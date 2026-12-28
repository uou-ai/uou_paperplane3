// 신고 통계 계산. 화면(report.js)과 시험(test/)이 함께 쓴다. 신고 목록을 받아 숫자만 돌려주고, 이름과 학번은 돌려주지 않는다.
const RL = globalThis.RULES, { R, C, U, COL, ST, RO, SG, TYPES, dt, iso, gap, path, now, timing, isLate, follow, sits } = RL;
export const MIN = 5; // 학생이 이보다 적은 칸은 보여 주지 않는다

/* 신고 한 건을 읽는 법 */
const STAGE = Object.fromEntries(Object.entries(RO).map(([k, v]) => [v, k])), stage = l => / 교수$/.test(l.w) ? 'prof' : STAGE[l.w];
const guide = l => / 안내$/.test(l.x), ask = l => l.w !== '학생' && /보완 요청$/.test(l.x);
export const students = l => new Set(l.map(a => a.who)).size;
export const outcome = a => a.dead ? '반려' : a.hold ? '학생 보완 중' : now(a) ? '진행 중' : a.cs.some(c => c.s === 'no') ? '일부 과목 반려' : '승인';
export const done = a => !a.hold && !now(a);
const passed = a => done(a) && !a.dead;
const lastDay = a => a.log.filter(l => !guide(l)).at(-1).t;
// 신고한 날부터 마지막 결재(또는 반려)까지 며칠
export const took = a => done(a) ? gap(a.at, lastDay(a)) : null;
// 지금 차례에서 며칠째 멈춰 있는지
export const idle = (a, end) => done(a) ? null : Math.max(0, gap(a.log.at(-1).t, end));
// 단계마다 며칠 걸렸는지(학생이 보완하는 날 포함). 내용이 바뀌어 처음부터 다시 시작한 신고는 다시 낸 날부터 센다.
export function legs(a) {
  const p = path(a), i = a.log.findLastIndex(l => l.w === '학생' && /처음부터/.test(l.y || '')), out = []; let at = a.log[Math.max(0, i)].t;
  for (const s of p.slice(0, a.st)) { const e = a.log.slice(i + 1).filter(l => stage(l) === s && !ask(l) && !guide(l)).at(-1); if (!e) break; out.push({ s, d: gap(at, e.t) }); at = e.t; }
  return out;
}

/* 사례. 한 신고가 여러 사례에 들어갈 수 있다. n은 그 학생이 낸 신고 수, end는 기준일 */
export const KASE = {
  both: ['결석과 결시를 함께', a => a.type === RL.BOTH], late: ['시험이 지난 뒤 신고', a => isLate(a)], day: ['시험 당일에 신고', a => timing(a)?.k === 'day'], after: ['결석이 끝난 뒤 신고', a => a.type === '결석' && a.at > a.to],
  must: ['반드시 승인하는 사유', a => !!R[a.r].must], job: ['조기취업', a => a.r === '8'], long: ['일주일 넘는 기간', a => gap(a.from, a.to) >= 7],
  fix: ['보완해서 다시 제출', a => a.log.some(l => l.x === '보완해서 다시 제출')], part: ['일부 과목만 반려', a => outcome(a) === '일부 과목 반려'], no: ['전체 반려', a => !!a.dead],
  slow: ['처리에 2주 넘게 걸림', a => took(a) > 14], stuck: ['일주일 넘게 멈춤', (a, n, end) => idle(a, end) > 7], mark: ['별도 시험·과제 미정', a => follow(a).length > 0], again: ['한 학생이 5번 이상 신고', (a, n) => n >= 5],
};

/* 묶기 */
export const mean = l => l.length ? l.reduce((a, b) => a + b, 0) / l.length : null;
export const median = l => { if (!l.length) return null; const s = [...l].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
// 이름표(key)로 묶는다. 학생이 5명 미만인 묶음은 합쳐서 숨기고, 합쳐도 5명 미만이면 다음으로 적은 묶음까지 합친다.
// 그래야 전체에서 보이는 칸을 빼서 숨긴 칸을 알아내지 못한다.
export function part(apps, key, order) {
  const m = new Map(); for (const a of apps) for (const k of new Set([key(a)].flat())) { if (!m.has(k)) m.set(k, []); m.get(k).push(a); }
  const all = [...m].map(([k, l]) => ({ k, l, n: l.length, who: students(l) })), hid = all.filter(g => g.who < MIN), list = all.filter(g => g.who >= MIN).sort((a, b) => b.who - a.who);
  while (hid.length && list.length && students(hid.flatMap(g => g.l)) < MIN) hid.push(list.pop());
  // 숨긴 묶음이 하나뿐이면 전체에서 빼서 알 수 있으므로 하나를 더 숨긴다.
  if (hid.length === 1 && list.length) hid.push(list.pop());
  list.sort(order ? (a, b) => order.indexOf(a.k) - order.indexOf(b.k) : (a, b) => b.n - a.n || (a.k < b.k ? -1 : 1));
  return { list, hid: { kinds: hid.length, n: new Set(hid.flatMap(g => g.l)).size } };
}
// 묶음 하나의 요약. 사유별·학과별 표에 쓴다.
export function brief(l) {
  const end = l.filter(done), ok = l.filter(passed), d = ok.map(took);
  return { n: l.length, who: students(l), done: end.length, ok: ok.length, rate: end.length ? ok.length / end.length : null, asked: l.filter(a => a.log.some(ask)).length, days: median(d), avg: mean(d), open: l.length - end.length };
}

// f: { unit: 단과대학이나 학과, type, r: 사유, m: 신고한 달(2026-09), kase }. 비운 것은 가리지 않는다.
export function pick(apps, f, end) {
  const n = {}; for (const a of apps) n[a.who] = (n[a.who] || 0) + 1;
  return apps.filter(a => (!f.unit || ST[a.who].u === f.unit || U[ST[a.who].u].col === f.unit) && (!f.type || a.type === f.type) && (!f.r || a.r === f.r) && (!f.m || a.at.startsWith(f.m)) && (!f.kase || KASE[f.kase][1](a, n[a.who], end)));
}
const monday = s => { const d = dt(s); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return iso(d); };
export const months = apps => [...new Set(apps.map(a => a.at.slice(0, 7)))].sort();

// base: 고르기 전 전체(사례 수를 셀 때 한 학생의 신고 수를 알려고 쓴다)
export function compute(apps, end, base = apps) {
  const T = { n: apps.length, who: students(apps), end }, open = apps.filter(a => !done(a)), sit = apps.filter(sits), ended = apps.filter(done), times = {}, cnt = {};
  for (const a of base) cnt[a.who] = (cnt[a.who] || 0) + 1;
  T.all = brief(apps); T.sit = sit.length; T.late = sit.filter(isLate).length; T.stuck = open.filter(a => idle(a, end) > 7).length;
  T.outcome = ['승인', '일부 과목 반려', '반려', '진행 중', '학생 보완 중'].map(k => ({ k, n: apps.filter(a => outcome(a) === k).length })).filter(x => x.n);
  T.type = part(apps, a => a.type, TYPES); T.reason = part(apps, a => a.r); T.unit = part(apps, a => ST[a.who].u); T.col = part(apps, a => U[ST[a.who].u].col);
  T.year = part(apps, a => ST[a.who].y, [1, 2, 3, 4]); T.course = part(apps, a => a.cs.map(c => c.c));
  // 주별 신고. 신고가 없는 주도 0으로 넣는다. 한 해를 넘게 모이면 마지막 26주만 그린다.
  const wk = {}; for (const a of apps) { const w = wk[monday(a.at)] ??= Object.fromEntries(TYPES.map(t => [t, 0])); w[a.type]++; }
  T.weeks = []; const ks = Object.keys(wk).sort(); if (ks.length) for (let d = dt(ks[0]); iso(d) <= ks.at(-1); d.setDate(d.getDate() + 7)) T.weeks.push({ k: iso(d), v: wk[iso(d)] || Object.fromEntries(TYPES.map(t => [t, 0])) }); T.weeks = T.weeks.slice(-26);
  for (const a of apps) for (const { s, d } of legs(a)) (times[s] ??= []).push(d);
  T.legs = ['acad', 'prof', 'office', 'chair', 'dean'].filter(s => times[s]).map(s => ({ s, n: times[s].length, avg: mean(times[s]), mid: median(times[s]), max: Math.max(...times[s]) }));
  // 지금 멈춰 있는 곳. 단과대학은 직원과 학장을 나눈다.
  const where = a => a.hold ? '학생 보완' : now(a) === 'dean' ? (a.sg === SG.length - 1 ? '단과대학 학장' : '단과대학 직원') : RO[now(a)], q = {}; for (const a of open) (q[where(a)] ??= []).push(idle(a, end));
  T.queue = ['학사관리팀', '담당교수', '학과사무실', '학부(과)장', '단과대학 직원', '단과대학 학장', '학생 보완'].filter(k => q[k]).map(k => ({ k, n: q[k].length, max: Math.max(...q[k]) }));
  T.waits = open.map(a => ({ id: a.id, unit: ST[a.who].u, where: where(a), at: a.at, d: idle(a, end) })).sort((a, b) => b.d - a.d || a.id - b.id).slice(0, 10);
  // 결시가 승인된 과목에 어떤 조치를 했는지(과목 수)
  const act = {}; for (const a of apps) if (sits(a) && passed(a)) for (const c of a.cs) if (c.s === 'ok') { const k = c.mk?.k || '아직 정하지 않음'; act[k] = (act[k] || 0) + 1; } T.act = ['별도 시험', '과제물', '생략', '아직 정하지 않음'].filter(k => act[k]).map(k => ({ k, n: act[k] }));
  T.asked = (() => { const m = {}; for (const a of apps) for (const l of a.log) if (ask(l)) { const s = stage(l); m[s] = (m[s] || 0) + 1; } return Object.entries(m).map(([k, n]) => ({ k: RO[k], n })).sort((a, b) => b.n - a.n); })();
  const fixed = apps.filter(a => passed(a) && a.log.some(ask)), plain = apps.filter(a => passed(a) && !a.log.some(ask)); T.fix = { with: median(fixed.map(took)), without: median(plain.map(took)), n: fixed.length };
  T.kase = Object.entries(KASE).map(([k, [n, f]]) => { const l = apps.filter(a => f(a, cnt[a.who], end)), b = brief(l); return { k, name: n, n: l.length, who: b.who, days: b.days, hide: l.length > 0 && b.who < MIN }; });
  return T;
}

// 숫자에서 바로 읽히는 것만 문장으로 적는다. 까닭은 짐작해서 쓰지 않는다.
export function notes(T) {
  const o = [], p = (a, b) => Math.round(a / b * 100), day = v => `${Number.isInteger(v) ? v : v.toFixed(1)}일`;
  const top = T.reason.list[0]; if (top && T.reason.list.length > 1) o.push(`가장 많은 사유는 ${R[top.k].short}입니다. ${top.n}건으로 전체의 ${p(top.n, T.n)}%입니다.`);
  if (T.weeks.length > 3) { const w = T.weeks.map(x => ({ k: x.k, n: TYPES.reduce((a, t) => a + x.v[t], 0) })).sort((a, b) => b.n - a.n)[0], d = dt(w.k); o.push(`신고가 가장 몰린 주는 ${d.getMonth() + 1}월 ${d.getDate()}일에 시작한 주로, ${w.n}건이었습니다.`); }
  const slow = [...T.legs].filter(x => x.n >= MIN).sort((a, b) => b.avg - a.avg)[0]; if (slow && T.legs.length > 1) o.push(`가장 오래 걸린 단계는 ${RO[slow.s]}입니다. 평균 ${day(Math.round(slow.avg * 10) / 10)} 걸렸습니다.`);
  if (T.fix.n >= MIN && T.fix.with != null && T.fix.without != null && T.fix.with > T.fix.without) o.push(`보완 요청을 받은 신고는 승인까지 ${day(T.fix.with)}, 받지 않은 신고는 ${day(T.fix.without)} 걸렸습니다(중앙값).`);
  if (T.sit >= MIN && T.late) o.push(`시험을 못 본 신고 ${T.sit}건 가운데 ${T.late}건(${p(T.late, T.sit)}%)은 시험이 지난 뒤에 냈습니다.`);
  if (T.stuck) o.push(`일주일 넘게 멈춰 있는 신고가 ${T.stuck}건 있습니다.`);
  return o;
}

// 엑셀에서 여는 표(CSV). 화면에 보이는 것과 같은 숫자만 담고, 숨긴 칸은 '5명 미만'으로 적는다.
export function csv(T, about) {
  const q = v => { let s = String(v ?? ''); if (/^[=+\-@\t]/.test(s)) s = "'" + s; return /[",\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s; }, r1 = v => v == null ? '' : Math.round(v * 10) / 10, pc = v => v == null ? '' : Math.round(v * 100) + '%', rows = [['종이비행기 신고 통계'], ...about, []];
  const add = (t, head, l) => { rows.push([t], head, ...l, []); }, hid = (p, w) => p.hid.kinds ? [['5명 미만이라 숨긴 항목', p.hid.n, ...Array(w).fill('')]] : [];
  add('요약', ['항목', '값'], [['신고', T.n], ['신고한 학생', T.who < MIN ? '5명 미만' : T.who], ['끝난 신고의 승인 비율', pc(T.all.rate)], ['승인까지 걸린 날(중앙값)', r1(T.all.days)], ['보완 요청을 받은 신고', T.all.asked], ['시험을 못 본 신고', T.sit], ['그중 시험이 지난 뒤 신고', T.late], ['진행 중인 신고', T.all.open], ['일주일 넘게 멈춘 신고', T.stuck]]);
  add('결과', ['결과', '건수'], T.outcome.map(x => [x.k, x.n]));
  add('주별 신고', ['주 시작일', ...TYPES], T.weeks.map(x => [x.k, ...TYPES.map(t => x.v[t])]));
  add('단계별 걸린 날', ['단계', '건수', '평균', '중앙값', '가장 오래'], T.legs.map(x => [RO[x.s], x.n, r1(x.avg), r1(x.mid), x.max]));
  add('지금 기다리는 곳', ['차례', '건수', '가장 오래 기다린 날'], T.queue.map(x => [x.k, x.n, x.max]));
  add('결시 승인 뒤 조치', ['조치', '과목 수'], T.act.map(x => [x.k, x.n]));
  if (T.who >= MIN) {
    const wide = (t, p, name) => add(t, ['이름', '건수', '학생', '승인 비율', '보완 요청', '승인까지 걸린 날(중앙값)', '진행 중'], [...p.list.map(g => { const b = brief(g.l); return [name(g.k), b.n, b.who, pc(b.rate), b.asked, r1(b.days), b.open]; }), ...hid(p, 5)]);
    wide('신고 종류별', T.type, k => k); wide('사유별', T.reason, k => R[k].short); wide('학과별', T.unit, k => U[k].n); wide('단과대학별', T.col, k => COL[k]); wide('학년별', T.year, k => k + '학년'); wide('과목별', T.course, k => C[k].n);
    add('사례별', ['사례', '건수', '승인까지 걸린 날(중앙값)'], T.kase.map(x => x.hide ? [x.name, '5명 미만', ''] : [x.name, x.n, r1(x.days)]));
  }
  return rows.map(r => r.map(q).join(',')).join('\r\n');
}
