// 학생 수, 가상 신고 사례, 통계 계산을 확인한다.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
(0, eval)(fs.readFileSync(new URL('../js/rules.js', import.meta.url), 'utf8'));
const { ST, U, C, R, TYPES, BOTH, slots, now, state, sits, isLate, dt } = globalThis.RULES;
const { cases, FROM, END } = await import('../js/cases.js');
const S = await import('../js/stats.js');
const L = cases(), F0 = { unit: '', type: '', r: '', m: '', kase: '' };

test('학과마다 학생이 11명 이상이고, 학년이 고루 있고, 학번이 겹치지 않는다', () => {
  for (const u of Object.keys(U)) { const l = Object.values(ST).filter(s => s.u === u); assert.ok(l.length >= 11, u); assert.equal(new Set(l.map(s => s.y)).size, 4, u); assert.equal(new Set(l.map(s => s.m)).size, 1, u); }
  assert.equal(new Set(Object.values(ST).map(s => s.no)).size, Object.keys(ST).length);
  assert.ok(Object.values(ST).every(s => /^2099\d{4}$/.test(s.no)));
});

test('가상 사례는 신고 규칙을 지킨다', () => {
  assert.ok(L.length >= 250, `${L.length}건`);
  const seen = {}, blood = {};
  for (const a of L) {
    assert.ok(ST[a.who] && a.cs.length && a.from <= a.to && a.at >= FROM && a.at <= END, `${a.id}번`);
    for (const c of a.cs) { assert.ok(ST[a.who].cl.includes(c.c)); assert.ok(slots(c.c, a.from, a.to).length, `${a.id}번 ${c.c} 수업이 없는 기간`); }
    if (sits(a)) assert.ok(!['3', '9b'].includes(a.r), `${a.id}번 결시로 낼 수 없는 사유`);
    if (R[a.r].must) assert.ok(!a.dead && a.cs.every(c => c.s !== 'no'), `${a.id}번 반드시 승인할 사유가 반려됨`);
    if (isLate(a)) assert.ok(a.late, `${a.id}번 늦은 까닭이 없음`);
    if (a.r === '3') { const k = a.who + a.from.slice(0, 7); assert.ok(!blood[k], `${a.id}번 생리 월 2회`); blood[k] = 1; assert.ok((blood[a.who] = (blood[a.who] || 0) + 1) <= 4); }
    assert.ok(a.log.every((l, i) => l.t >= a.at && l.t <= END && (!i || l.t >= a.log[i - 1].t)), `${a.id}번 기록 날짜 순서`);
    for (const l of a.log) if (l.w !== '학생') assert.ok(![0, 6].includes(dt(l.t).getDay()), `${a.id}번 주말 처리 ${l.t}`);
    (seen[a.who] ??= []).push(a);
  }
  assert.equal(L.map(a => a.id).join(), L.map((_, i) => i + 1).join());
});

test('가상 사례에 종류, 사유, 처리 결과가 고루 있다', () => {
  for (const t of TYPES) assert.ok(L.some(a => a.type === t), t);
  for (const r of Object.keys(R)) assert.ok(S.students(L.filter(a => a.r === r)) >= 5, R[r].short);
  for (const k of ['승인', '일부 과목 반려', '반려', '진행 중', '학생 보완 중']) assert.ok(L.some(a => S.outcome(a) === k), k);
  for (const x of S.compute(L, END).kase) assert.ok(x.n > 0, `${x.name} 사례가 없음`);
});

test('가상 사례는 늘 같고, 저장된 신고와 승인함에는 섞이지 않는다', async () => {
  const again = await import('../js/cases.js?again'); assert.deepEqual(again.cases(), L);
  assert.deepEqual(globalThis.RULES.seed().apps, []);
  for (const f of ['store', 'absence', 'main', 'people']) assert.doesNotMatch(fs.readFileSync(new URL(`../js/${f}.js`, import.meta.url), 'utf8'), /cases\.js/, f);
  assert.notEqual(globalThis.RULES.today(), ''); assert.throws(() => globalThis.RULES.on('2026-09-01', () => { throw new Error('x'); })); assert.notEqual(globalThis.RULES.today(), '2026-09-01');
});

test('합계가 서로 맞고, 직접 센 값과 같다', () => {
  const T = S.compute(L, END), sum = l => l.reduce((a, x) => a + x.n, 0);
  assert.equal(T.n, L.length); assert.equal(T.who, new Set(L.map(a => a.who)).size); assert.equal(sum(T.outcome), T.n);
  assert.equal(T.all.open, L.filter(a => now(a) || a.hold).length); assert.equal(sum(T.queue), T.all.open); assert.equal(T.all.done + T.all.open, T.n);
  assert.equal(T.all.ok, L.filter(a => state(a) === '승인 완료').length);
  assert.equal(T.weeks.reduce((a, w) => a + TYPES.reduce((b, t) => b + w.v[t], 0), 0), T.n);
  for (const p of [T.type, T.reason, T.unit, T.col, T.year]) assert.equal(sum(p.list) + p.hid.n, T.n);
  assert.equal(T.late, L.filter(isLate).length);
  // 단계별 날을 더하면 신고한 날부터 끝난 날까지와 같다(처음부터 다시 시작한 신고는 뺀다).
  for (const a of L) if (S.outcome(a) === '승인' && !a.log.some(l => /처음부터/.test(l.y || ''))) assert.equal(S.legs(a).reduce((n, x) => n + x.d, 0), S.took(a), `${a.id}번`);
});

test('조건을 고르면 그 신고만 센다', () => {
  assert.equal(S.pick(L, F0, END).length, L.length);
  assert.ok(S.pick(L, { ...F0, unit: 'me' }, END).every(a => ST[a.who].u === 'me'));
  assert.equal(S.pick(L, { ...F0, unit: 'eng' }, END).length + S.pick(L, { ...F0, unit: 'biz' }, END).length, L.length);
  assert.ok(S.pick(L, { ...F0, type: BOTH, m: '2026-10' }, END).every(a => a.type === BOTH && a.at.startsWith('2026-10')));
  // 단추에 적힌 건수와 눌렀을 때 나오는 건수가 같다.
  for (const x of S.compute(L, END).kase) assert.equal(S.pick(L, { ...F0, kase: x.k }, END).length, x.n, x.name);
});

test('학생이 5명 미만인 칸은 숨기고, 빼서 알아낼 수도 없다', () => {
  for (const unit of ['', ...Object.keys(U)]) for (const m of ['', ...S.months(L)]) {
    const T = S.compute(S.pick(L, { ...F0, unit, m }, END), END, L);
    for (const p of [T.type, T.reason, T.unit, T.year, T.course]) { assert.ok(p.list.every(g => g.who >= S.MIN)); assert.ok(!(p.hid.kinds === 1 && p.list.length), '숨긴 항목이 하나뿐'); }
    for (const x of T.kase) assert.ok(x.n === 0 || x.who >= S.MIN || x.hide);
  }
});

test('신고가 없거나 적어도 멈추지 않고, 파일에는 이름과 학번이 없다', () => {
  for (const l of [[], L.slice(0, 1), L.slice(0, 7), L]) { const T = S.compute(l, END, L); assert.ok(Array.isArray(S.notes(T))); const f = S.csv(T, [['자료', '=1+1']]); assert.doesNotMatch(f, /NaN|undefined|null|Infinity/); assert.match(f, /'=1\+1/); assert.doesNotMatch(f, /2099\d{4}/); for (const s of Object.values(ST)) assert.ok(!f.includes(s.n), s.n); }
});

test('나누어 둔 js 파일은 모두 index.html에 적혀 있다', () => {
  const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  for (const f of fs.readdirSync(new URL('../js/', import.meta.url))) assert.ok(html.includes(`'${f.replace('.js', '')}'`) || html.includes(`js/${f}`), f);
});
test('이름을 만들어 붙이는 색(k0, k1…)도 스타일 파일에 모두 있다', () => {
  const css = fs.readFileSync(new URL('../css/app.css', import.meta.url), 'utf8');
  for (const k of [...TYPES.keys(), 'x']) assert.match(css, new RegExp(`\\.k${k}\\{background:#`), `주별 신고 그림의 색 k${k}`);
});
