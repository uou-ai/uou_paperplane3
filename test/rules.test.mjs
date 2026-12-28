import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
for (const f of ['roster', 'rules']) vm.runInThisContext(fs.readFileSync(new URL(`../js/${f}.js`, import.meta.url), 'utf8')); // 화면과 같은 차례로 읽는다
const { submit, act, now, state, seed, ST, C, follow, mark, mine, today, iso, dt } = RULES;
const next = wd => { const d = dt(today()); d.setDate(d.getDate() + ((wd + 7 - d.getDay()) % 7 || 7)); return iso(d); };
const draft = o => ({ type: '결시', r: '5', from: next(1), to: next(1), why: '', late: '', doc: '확인서.pdf', off: [], ...o });
const make = (o, who = 'h') => Object.assign(submit(draft(o), [], who), { id: 1 });

test('교수 전원 → 학과사무실 → 학부장 → 단과대학 4단계를 차례로 거친다', () => {
  const a = make({}); assert.equal(now(a), 'prof'); assert.equal(a.cs.length, 2);
  assert.throws(() => act(a, 'office', '', 'ok', '', '', 'me'), /차례/);
  act(a, 'prof', '한바다', 'ok', 'a'); assert.equal(now(a), 'prof'); act(a, 'prof', '윤슬빛', 'ok', 'b'); assert.equal(now(a), 'office');
  act(a, 'office', '', 'ok', '', '', 'me'); act(a, 'chair', '', 'ok', '', '', 'me'); for (let i = 0; i < 4; i++) { assert.equal(a.sg, i); act(a, 'dean', '', 'ok', '', '', 'eng'); }
  assert.equal(state(a), '승인 완료'); assert.equal(follow(a).length, 2); mark(a, '한바다', 'a', '별도 시험', next(3), '14시'); assert.equal(follow(a).length, 1);
});
test('단과대학 직원은 부학장까지, 학장은 마지막 결재만 한다', () => {
  const a = make({}), dean = (k, sign, unit = 'eng') => act(a, 'dean', '', k, '', '', unit, sign);
  act(a, 'prof', '한바다', 'ok', 'a'); act(a, 'prof', '윤슬빛', 'ok', 'b'); act(a, 'office', '', 'ok', '', '', 'me'); act(a, 'chair', '', 'ok', '', '', 'me');
  assert.equal(state(a), '단과대학 담당 차례'); assert.throws(() => dean('ok', 'top'), /차례/);
  dean('all', 'staff'); assert.equal(a.sg, 3); assert.equal(state(a), '단과대학 학장 차례');
  assert.throws(() => dean('ok', 'staff'), /차례/); assert.throws(() => dean('ok', 'top', 'biz'), /차례/);
  dean('ok', 'top'); assert.equal(state(a), '승인 완료');
});
test('다른 학부의 직원과 담당이 아닌 교수는 처리할 수 없다', () => {
  const a = make({}, 'n'); assert.deepEqual(a.cs.map(c => c.c), ['f']); assert.throws(() => act(a, 'prof', '한바다', 'ok', 'f')); act(a, 'prof', '남다온', 'ok', 'f');
  assert.equal(mine(a, 'office', '', 'me'), false); assert.throws(() => act(a, 'office', '', 'ok', '', '', 'me')); act(a, 'office', '', 'ok', '', '', 'ba'); assert.equal(now(a), 'chair');
});
test('조기취업 결석은 학사관리팀이 먼저 확인한다', () => assert.equal(now(make({ type: '결석', r: '8' })), 'acad'));
test('반드시 승인할 사유는 반려할 수 없고, 보완을 요청하면 학생이 고쳐 다시 낸다', () => {
  const a = make({ r: '1' }); assert.throws(() => act(a, 'prof', '한바다', 'no', 'a', '사유'), /반려할 수 없/); assert.throws(() => act(a, 'prof', '한바다', 'hold', 'a', ' '), /사유/);
  act(a, 'prof', '한바다', 'hold', 'a', '통지서가 흐립니다'); assert.equal(state(a), '보완 요청'); submit({ ...draft({ r: '1' }), edit: 1 }, [a], 'h'); assert.equal(now(a), 'prof');
});
test('생리 결석은 결시로 낼 수 없고, 증빙과 사후 신고 이유를 확인한다', () => {
  assert.throws(() => make({ r: '3' }), /결시 신고를 할 수 없/); assert.throws(() => make({ doc: '' }), /증빙/); assert.throws(() => make({ from: '2026-12-14', to: '2026-12-14' }), /이유/);
});
test('생리 결석은 같은 달에 두 번 신청할 수 없다', () => {
  const day = (from, o) => draft({ type: '결석', r: '3', doc: '', from, to: from, ...o }), a = Object.assign(submit(day('2026-11-02'), [], 'h'), { id: 1 });
  assert.throws(() => submit(day('2026-11-30'), [a], 'h'), /11월에 이미 .*1번.*월 1일까지만/); assert.equal(RULES.monthly(day('2026-11-30'), [a], 'h'), a);
  assert.doesNotThrow(() => submit(day('2026-12-01'), [a], 'h')); assert.doesNotThrow(() => submit(day('2027-11-01'), [a], 'h'));
  assert.doesNotThrow(() => submit(day('2026-11-30'), [a], 'm')); assert.doesNotThrow(() => submit(day('2026-11-30', { r: '5', doc: '확인서.pdf' }), [a], 'h'));
  a.hold = { w: '한바다 교수', y: '확인' }; assert.throws(() => submit(day('2026-11-30'), [a], 'h'), /이미/); assert.doesNotThrow(() => submit(day('2026-11-30', { edit: 1 }), [a], 'h'));
  a.dead = 1; assert.doesNotThrow(() => submit(day('2026-11-03'), [a], 'h'));
});
test('반려되면 신고한 학생에게만 알리고, 확인하면 사라진다', () => {
  const { unread, seen } = RULES, a = make({}); assert.equal(unread([a], 'h').length, 0);
  act(a, 'prof', '한바다', 'no', 'a', '증빙 날짜가 다릅니다'); assert.equal(a.dead, undefined);
  assert.deepEqual(unread([a], 'h').map(x => [x.l.x, x.l.y]), [['열역학(01) 반려', '증빙 날짜가 다릅니다']]); assert.equal(unread([a], 'm').length, 0);
  assert.throws(() => seen(a, 'm'), /내 신고/); seen(a, 'h'); assert.equal(unread([a], 'h').length, 0);
  act(a, 'prof', '윤슬빛', 'ok', 'b'); act(a, 'office', '', 'ok', '', '', 'me'); assert.equal(unread([a], 'h').length, 0);
  act(a, 'chair', '', 'no', '', '사유가 맞지 않습니다', 'me'); assert.equal(state(a), '반려'); assert.deepEqual(unread([a], 'h').map(x => x.l.w), ['학부(과)장']);
});
test('보완 요청과 승인은 반려 알림을 만들지 않는다', () => { const a = make({}); act(a, 'prof', '윤슬빛', 'ok', 'b'); act(a, 'prof', '한바다', 'hold', 'a', '반려'); assert.equal(RULES.unread([a], 'h').length, 0); });
test('신고를 내면 담당교수에게만 승인 요청을 알리고, 확인하거나 처리하면 사라진다', () => {
  const { asks, hear } = RULES, a = make({}), n = p => asks([a], 'prof', p).length;
  assert.deepEqual(['한바다', '윤슬빛', '서가온'].map(n), [1, 1, 0]); assert.deepEqual(asks([a], 'prof', '한바다')[0].cs.map(c => c.c), ['a']);
  assert.throws(() => hear(a, 'prof', '서가온'), /내 차례/); hear(a, 'prof', '한바다'); assert.deepEqual(['한바다', '윤슬빛'].map(n), [0, 1]);
  act(a, 'prof', '윤슬빛', 'ok', 'b'); assert.equal(n('윤슬빛'), 0);
});
test('보완해서 다시 내면 승인 요청을 또 알리고, 내용이 바뀌어도 마찬가지다', () => {
  const { asks, hear } = RULES, a = make({}), n = () => asks([a], 'prof', '한바다').length;
  for (const o of [{}, { why: '검사' }, { from: next(3), to: next(3) }]) { hear(a, 'prof', '한바다'); assert.equal(n(), 0); act(a, 'prof', '한바다', 'hold', a.cs.find(c => C[c.c].p === '한바다').c, '확인서가 흐립니다'); assert.equal(n(), 0); submit({ ...draft(o), edit: 1 }, [a], 'h'); assert.equal(n(), 1); }
});
test('조기취업 결석은 학사관리팀이 확인한 뒤 교수에게 알린다', () => { const a = make({ type: '결석', r: '8' }); const n = (r, p) => RULES.asks([a], r, p).length; assert.deepEqual([n('acad'), n('prof', '한바다')], [1, 0]); act(a, 'acad', '', 'ok'); assert.deepEqual([n('acad'), n('prof', '한바다')], [0, 1]); });
test('앞 단계가 승인하면 다음 승인자에게만 알린다', () => {
  const a = make({}), who = { 학과: ['office', '', 'me'], 학부장: ['chair', '', 'me'], 직원: ['dean', '', 'eng', 'staff'], 학장: ['dean', '', 'eng', 'top'] };
  const on = () => Object.keys(who).filter(k => RULES.asks([a], ...who[k]).length).join(), ok = (k, how = 'ok') => { const [r, p, u, s] = who[k]; act(a, r, p, how, '', '', u, s); };
  act(a, 'prof', '한바다', 'ok', 'a'); assert.equal(on(), ''); act(a, 'prof', '윤슬빛', 'ok', 'b'); assert.equal(on(), '학과'); assert.equal(RULES.asks([a], 'office', '', 'ba').length, 0);
  ok('학과'); assert.equal(on(), '학부장'); assert.equal(RULES.asks([a], ...who.학부장)[0].l.w, '학과사무실'); ok('학부장'); assert.equal(on(), '직원');
  ok('직원'); assert.equal(on(), ''); ok('직원'); ok('직원'); assert.equal(on(), '학장'); ok('학장'); assert.equal(on(), ''); assert.equal(state(a), '승인 완료');
});
test('중간 단계가 보완을 요청하면 학생이 다시 낸 뒤 그 단계에 또 알린다', () => {
  const a = make({}), n = () => RULES.asks([a], 'chair', '', 'me').length; act(a, 'prof', '한바다', 'ok', 'a'); act(a, 'prof', '윤슬빛', 'ok', 'b'); act(a, 'office', '', 'ok', '', '', 'me');
  RULES.hear(a, 'chair', '', 'me'); assert.equal(n(), 0); act(a, 'chair', '', 'hold', '', '확인서가 흐립니다', 'me'); assert.equal(n(), 0); submit({ ...draft({}), edit: 1 }, [a], 'h'); assert.equal(n(), 1);
});
test('결석+결시는 결석 규칙과 결시 규칙을 모두 따른다', () => {
  const type = '결석+결시', num = a => Object.assign(a, { id: 1 });
  assert.equal(now(make({ type, r: '8' })), 'acad'); assert.throws(() => make({ type, r: '3', doc: '' }), /결시 신고를 할 수 없/); assert.throws(() => make({ type, doc: '' }), /증빙/);
  assert.throws(() => make({ type, from: '2026-12-14', to: '2026-12-14' }), /이유/); assert.equal(RULES.isLate(make({ type, from: '2026-12-14', to: '2026-12-14', late: '입원' })), true);
  for (const [x, y] of [[type, '결석'], [type, '결시'], ['결석', type], ['결시', type], [type, type]]) assert.throws(() => submit(draft({ type: y }), [make({ type: x })], 'h'), /이미 있습니다/, x + y);
  assert.doesNotThrow(() => submit(draft({ type: '결시' }), [make({ type: '결석' })], 'h'));
  const a = num(make({ type })); act(a, 'prof', '한바다', 'ok', 'a'); act(a, 'prof', '윤슬빛', 'ok', 'b'); act(a, 'office', '', 'ok', '', '', 'me'); act(a, 'chair', '', 'ok', '', '', 'me'); act(a, 'dean', '', 'all', '', '', 'eng');
  assert.equal(state(a), '승인 완료'); assert.equal(follow(a).length, 2);
});
test('결석+결시는 지난 수업일이 있어도 남은 수업일이 있으면 사후 신고로 보지 않는다', () => {
  const at = '2026-12-10', a = { type: '결석+결시', from: '2026-12-07', to: '2026-12-14', at, cs: [{ c: 'a' }] };
  assert.equal(RULES.timing(a).k, 'pre'); assert.equal(RULES.timing({ ...a, type: '결시' }).k, 'late'); assert.equal(RULES.timing({ ...a, to: '2026-12-09' }).k, 'late');
});
test('처음에는 신고가 하나도 없다', () => assert.deepEqual(seed().apps, []));
const { PEOPLE, TEAMS, chain, byId } = await import('../js/people.js');
const MINE = Object.entries(ROSTER.ST); // 로그인할 수 있는 학생(학교가 준 샘플 11명의 과목). 나머지는 통계에 쓰는 가상 학생이다.
test('계정 번호와 이름이 겹치지 않고, 교직원은 모두 로그인 화면에 나온다', () => {
  assert.equal(new Set(PEOPLE.map(p => p.id)).size, PEOPLE.length); assert.equal(new Set(PEOPLE.map(p => p.name)).size, PEOPLE.length);
  assert.deepEqual([...new Set(TEAMS.flatMap(t => t[1]).map(p => p.id))].sort(), PEOPLE.filter(p => p.role !== 'stu').map(p => p.id).sort());
  assert.deepEqual(PEOPLE.filter(p => p.role === 'stu').map(p => p.who), MINE.map(x => x[0])); assert.equal(MINE.length, 11); assert.ok(MINE.every(([, s]) => /^2099\d{4}$/.test(s.no)));
});
test('모든 학생은 어느 요일에 신고해도 과목이 있고, 있는 계정만으로 알림을 받아 끝까지 승인된다', () => {
  let runs = 0;
  for (const [who] of MINE) for (const type of RULES.TYPES) for (const r of ['5', '8']) for (let wd = 1; wd <= 5; wd++) {
    if (!ST[who].cl.some(c => RULES.slots(c, next(wd), next(wd)).length)) { runs++; continue; } // 그 요일에 수업이 없는 학생
    const a = make({ type, r, from: next(wd), to: next(wd) }, who); let guard = 0; assert.ok(a.cs.length, who + wd);
    while (now(a)) {
      assert.ok(++guard < 20); const turn = chain(a).filter(v => v.s === 'now'); assert.ok(turn.length, `${who} ${state(a)}`);
      const p = turn[0].who; assert.ok(p && byId(p.id), `${who} ${state(a)} 계정 없음`); assert.equal(RULES.asks([a], p.role, p.prof, p.unit, p.sign).length, guard && a.heard?.['deanstaff'] && p.sign === 'staff' ? 0 : 1, `${p.name} 알림`);
      const others = PEOPLE.filter(o => o.role !== 'stu' && o.role !== 'admin' && !turn.some(v => v.who.id === o.id)); for (const o of others) assert.equal(mine(a, o.role, o.prof, o.unit, o.sign), false, `${o.name} 차례 아님`);
      act(a, p.role, p.prof, 'ok', p.role === 'prof' ? a.cs.find(c => c.s === 'wait' && C[c.c].p === p.prof).c : '', '', p.unit, p.sign);
    }
    assert.equal(state(a), '승인 완료'); assert.ok(chain(a).every(v => v.s === 'done')); assert.ok(RULES.told([a], who).some(v => v.l.x === '학장 결재'));
    for (const c of follow(a)) { const p = C[c.c].p; assert.equal(RULES.marks([a], p).length, 1); } runs++;
  }
  assert.equal(runs, MINE.length * 30);
});
test('학생은 보완 요청, 최종 승인, 시험 안내를 알림으로 받고 확인하면 사라진다', () => {
  const a = make({}), told = () => RULES.told([a], 'h').map(v => v.l.x), see = () => RULES.seen(a, 'h');
  act(a, 'prof', '한바다', 'hold', 'a', '흐립니다'); assert.deepEqual(told(), ['열역학(01) 보완 요청']); submit({ ...draft({}), edit: 1 }, [a], 'h'); assert.deepEqual(told(), []);
  act(a, 'prof', '한바다', 'ok', 'a'); act(a, 'prof', '윤슬빛', 'ok', 'b'); act(a, 'office', '', 'ok', '', '', 'me'); act(a, 'chair', '', 'ok', '', '', 'me'); act(a, 'dean', '', 'all', '', '', 'eng', 'staff'); assert.deepEqual(told(), []);
  act(a, 'dean', '', 'ok', '', '', 'eng', 'top'); assert.deepEqual(told(), ['학장 결재']); see(); assert.deepEqual(told(), []);
  mark(a, '한바다', 'a', '별도 시험', next(3), '14시'); assert.deepEqual(told(), ['열역학(01) 별도 시험 안내']); assert.deepEqual(['한바다', '윤슬빛'].map(p => RULES.marks([a], p).length), [0, 1]);
  RULES.hear(a, 'prof', '윤슬빛'); assert.equal(RULES.marks([a], '윤슬빛').length, 0); assert.equal(follow(a).length, 1);
});
test('반려되면 그 뒤 단계는 진행하지 않는 것으로 보인다', () => {
  const [who, s] = MINE[0], a = make({ from: RULES.nextOn(s.cl[0]), to: RULES.nextOn(s.cl[0]) }, who), n = a.cs.length; for (const c of a.cs) act(a, 'prof', C[c.c].p, 'ok', c.c);
  act(a, 'office', '', 'ok', '', '', s.u); act(a, 'chair', '', 'no', '', '사유', s.u); assert.deepEqual(chain(a).map(v => v.s), [...Array(n).fill('done'), 'done', 'no', 'stop', 'stop']); assert.equal(state(a), '반려');
});
test('모든 과목은 누르면 그 과목 수업이 있는 날로 맞춰지고, 신고하면 담당교수에게 간다', () => {
  for (const [who, s] of MINE) for (const c of s.cl) { const day = RULES.nextOn(c); assert.ok(day > today()); const a = make({ from: day, to: day }, who); assert.ok(a.cs.some(x => x.c === c)); assert.equal(RULES.asks([a], 'prof', C[c].p).length, 1, C[c].p); }
});
test('학생 한 명의 시간표에는 겹치는 교시가 없고, 교수도 같은 시간에 두 과목을 맡지 않는다', () => {
  const free = (l, w) => { const seen = new Set(); for (const c of l) for (const [d, p] of C[c].w) { const k = d + p; assert.ok(!seen.has(k), `${w} ${C[c].n} ${k}`); seen.add(k); } };
  for (const [, s] of MINE) free(s.cl, s.n); for (const p of new Set(Object.values(ROSTER.C).map(c => c.p))) free(Object.keys(ROSTER.C).filter(k => C[k].p === p), p);
});
test('화면의 사람 이름은 모두 지어낸 것이고, 실제 자료로 만든 학생은 통계용 가상 학생과 섞이지 않는다', () => {
  assert.ok(Object.keys(ST).length > MINE.length); for (const [k, s] of MINE) assert.ok(s.u in ROSTER.U && s.cl.every(c => c in ROSTER.C), k);
});
