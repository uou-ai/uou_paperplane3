// 공개하는 자료 파일, 서버가 개인 기록을 묶는 방법, AI에 보내는 내용, 추천 계산, 말로 묻는 통계를 확인한다.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { summary, cleanPrograms, courses } from '../server/server.mjs';
import { facts, problem, explain, toQuery, choose } from '../server/ai.mjs';
import { model, picks, score, rank, count, aim, firmOf } from '../js/match.js';
import { parse, valid, answer } from '../js/ask.js';
import { field, firm, FIELDS, UNKNOWN, GROUP } from '../tools/fields.mjs';
import { root } from '../tools/firms.mjs';
import { course, person, SAME } from '../tools/people.mjs';
const at = f => new URL('../' + f, import.meta.url), read = f => fs.readFileSync(at(f), 'utf8'), R = f => JSON.parse(read('data/' + f));
const S = R('school.json'), cube = R('cube.json'), P = R('programs.json'), T = R('students.json'), TOPIC = R('topics.json'), MAJOR = S.course.majors.map(m => R(`major-${m.id}.json`)), ALL = fs.readdirSync(at('data')).map(f => 'data/' + f);
const MIN = 5, few = [], ok = (n, where) => { if (n != null && !(n >= MIN)) few.push(`${where} ${n}`); }, could = (p, n, where) => { if (p != null && !(p === 0) && (p + .5) * n / 100 < MIN) few.push(`${where} ${p}% / ${n}명`); }; // 반올림한 비율이 5명 미만을 뜻할 수 있으면 잡는다

test('공개 파일에 학번, 전화번호, 메일, 성명 칸이 없다', () => {
  const pub = [...ALL, ...['js', 'css', 'server', 'tools', 'test'].flatMap(d => fs.readdirSync(at(d)).map(f => `${d}/${f}`)), 'index.html', 'README.md', 'CLAUDE.md', 'package.json', '.env.example'].filter(f => fs.existsSync(at(f)));
  for (const f of pub) { const t = read(f); assert.doesNotMatch(t, /(?<!\d)20[12]\d{5}(?!\d)(?<!20\d\d(0[1-9]|1[0-2])([0-2]\d|3[01]))/, f + ' 학번'); if (f.startsWith('data/') || f === 'js/roster.js') { assert.doesNotMatch(t, /(?<!\d)01\d[-. ]?\d{3,4}[-. ]?\d{4}(?!\d)/, f + ' 전화'); assert.doesNotMatch(t, /[\w.+-]+@[\w-]+\.[\w.]+/, f + ' 메일'); assert.doesNotMatch(t, /"(성명|학번|hagbeon|hag)"/, f + ' 칸'); } }
});
test('공개 파일에 실제 교수, 강사 이름과 키가 없다(이 노트북의 private/에 목록이 있을 때만 확인)', t => {
  const names = fs.existsSync(at('private/names.txt')) ? read('private/names.txt').split('\n').map(s => s.trim()).filter(s => s.length > 2) : null; if (!names) return t.skip('목록 없음');
  const env = fs.existsSync(at('.env')) ? read('.env').split('\n').map(l => l.split('=').slice(1).join('=').trim()).filter(v => v.length > 11) : [], hag = JSON.parse(read('private/samples.json')).map(s => s.hag);
  for (const f of [...ALL, ...['js', 'server', 'tools', 'test'].flatMap(d => fs.readdirSync(at(d)).map(x => `${d}/${x}`)), 'README.md', 'CLAUDE.md', 'index.html'].filter(x => fs.existsSync(at(x)))) { const s = read(f); for (const [i, n] of names.entries()) assert.ok(!new RegExp(`(?<![가-힣])${n}(?![가-힣])`).test(s), `${f}에 이름 ${i + 1}번째 줄`); for (const [i, v] of [...env, ...hag].entries()) assert.ok(!s.includes(v), `${f}에 키나 학번(${i})`); }
});
test('5명 미만인 인원은 공개 파일 어디에도 없다', () => {
  for (const r of cube.rows) ok(r[4], 'cube ' + r.slice(0, 3)); for (const l of Object.values(P.years)) for (const p of l) { ok(p[5], p[0]); for (const [, n] of p[7] || []) ok(n, p[0]); }
  for (const y of S.club.years) { ok(y.who, y.y); y.g.forEach(n => ok(n, y.y)); } for (const s of S.club.subs) ok(s.who, s.n); for (const u of S.club.units) for (const d of [u, ...u.d]) { ok(d.who, d.n); d.g.forEach(n => ok(n, d.n)); }
  for (const c of S.job.col) { ok(c.reg, c.n); c.l.forEach(x => ok(x[1], c.n + x[0])); } for (const [n, v] of [...S.job.cos, ...S.job.f.l]) ok(v, n); for (const w of S.job.who) { ok(w.n, w.f); w.m.forEach(x => ok(x[1], w.f + x[0])); could(w.away, w.n, w.f); } for (const x of S.job.test) for (const s of [x.yes, x.no]) { ok(s.n, x.k); ok(s.reg, x.k); }
  for (const M of MAJOR) {
    ok(M.n, M.m); for (const i of M.items) { could(i.p, M.n, `${M.m} ${i.c}`); i.b.forEach(b => could(b[1], M.n, `${M.m} ${i.c} ${b[0]}학기`)); (i.r || []).forEach(p => assert.ok(p == null || p >= 0 && p <= 100, `${M.m} ${i.c} 갈래`)); }
    for (const t of M.tracks) { ok(t.n, M.m); t.f.l.forEach(x => ok(x[1], M.m + x[0])); } M.lib.forEach(x => could(x[1], M.n, M.m + x[0])); M.job.l.forEach(x => ok(x[1], M.m + x[0])); M.club.any.forEach(p => could(p, M.club.n, M.m + ' 비교과'));
  }
  assert.deepEqual(few, []);
});
test('학생 파일에는 정한 칸만 있고, 심리지원 비교과는 개인 기록에서 뺐다', () => {
  assert.equal(T.list.length, 11); for (const s of T.list) { assert.deepEqual(Object.keys(s).sort(), ['club', 'clubLater', 'k', 'later', 'rows']); assert.ok(s.rows.every(r => r[2] <= 5) && s.later.every(r => r[2] >= 6), s.k); assert.ok([...s.club, ...s.clubLater].every(c => c[0] !== 3), s.k + ' 심리지원'); }
});
test('화면이 읽는 자료가 서로 맞는다', () => {
  assert.equal(MAJOR.length, S.course.majors.length); MAJOR.forEach((M, i) => { const m = S.course.majors[i]; assert.deepEqual([M.m, M.n, M.tracks.length], [m.m, m.n, m.k]); for (const c in M.pair) assert.ok(c in M.base); });
  assert.equal(S.club.years.reduce((a, y) => a + y.v, 0), S.club.visits); assert.equal(S.job.grads.filter(g => g.k >= '202402' && g.k <= '202502').reduce((a, g) => a + g.reg, 0), S.job.reg); assert.equal(S.job.f.l.reduce((a, x) => a + x[1], 0) + S.job.f.rest, S.job.reg); assert.equal(S.job.col.reduce((a, c) => a + c.reg, 0) <= S.job.reg, true);
  assert.equal(TOPIC.list.length, 18); for (const t of TOPIC.list) { assert.ok(t.c.length + t.p.length, t.k); assert.ok(t.c.every(x => x[1].every(([m, p]) => p > 0 && S.course.majors.some(v => v.m === m))), t.k); }
});

/* 회사 이름으로 분야 나누기 */
test('회사 이름으로 분야를 나누고, 모르는 회사는 짐작하지 않는다', () => {
  for (const [co, f] of [['(주)풍산', '화학·소재'], ['울산대학교병원', '의료·복지'], ['울산공업학원울산대학교병원', '의료·복지'], ['울산대학교', '교육·연구'], ['가나어린이집', '교육·연구'], ['HD현대중공업(주)', '조선·해양'], ['현대자동차', '자동차·기계'], ['다라푸드', '유통·금융·서비스'], ['마바군청', '공공·행정'], ['삼성전자', '전기·전자·IT'], ['가나다라마', UNKNOWN]]) { assert.equal(field(co), f, co); assert.ok(FIELDS.includes(f)); }
  for (const co of ['', null, '미상', '취업-미상', '기업명 미상', '(주)']) assert.equal(field(co), null, String(co)); assert.equal(firm('(주) 현대중공업'), firm('HD현대중공업')); assert.equal(firm('삼성E&amp;A'), '삼성E&A');
});

/* 서버가 학교 API 응답을 줄이는 방법 */
test('비교과 출석 자료는 이름과 학번을 버리고 인원만 남긴다', () => {
  const l = [...Array(12)].map((_, i) => ({ 학번: '2099' + i, 성명: '가나다', 대학명: '가대학', 학부명: i < 7 ? '가학부' : i < 10 ? '나학부' : '다학부', 학년: '3', 상태구분: '출석' })), s = summary(l);
  assert.doesNotMatch(JSON.stringify(s), /가나다|2099/); assert.deepEqual(s.학부, { list: [['가학부', 7]], rest: 5 }); assert.equal(summary(l.slice(0, 4)).small, true); assert.equal(summary(l.slice(0, 4)).n, null);
});
test('비교과 목록은 정한 칸만 내보내고, 이름에 든 연락처를 지운다', () => { const p = cleanPrograms([{ 신청번호: '1', 성명: 'x', 프로그램명: '취업지원 - 역량개발 특강 문의 010-1234-5678 a.b@c.kr' }])[0]; assert.ok(!('성명' in p)); assert.doesNotMatch(p.프로그램명, /1234|@/); });
test('수강과목 응답에서는 과목 이름, 이수구분, 학기만 남긴다', () => {
  const row = (y, h, n, k = '전공필수') => ({ 년도: y, 학기: h, 과목코드: 'X1', 이수구분: k, 과목명: n, 성명: '가나다', 학번: '20990001', 회사명: '비밀' }), raw = ['2021', '2022', '2023', '2024'].flatMap((y, i) => ['1', '2'].map(h => row(y, h, `과목${i * 2 + +h}`))), s = courses([...raw, row('2022', '3', '계절과목', '교양선택')], '2021');
  assert.doesNotMatch(JSON.stringify(s), /가나다|2099|비밀|X1/); assert.equal(s.n, 9); assert.deepEqual(s.rows.map(r => r[2]).sort(), [0, 1, 2, 2, 3, 4, 5]); assert.deepEqual(s.later.map(r => r[0]), ['과목7', '과목8']); assert.deepEqual(s.rows.find(r => r[0] === '계절과목'), ['계절과목', 4, 2]);
});

/* 추천 */
const UNIT = {}; vm.runInThisContext(read('js/roster.js')); for (const s of Object.values(globalThis.ROSTER.ST)) UNIT[s.m] = globalThis.ROSTER.U[s.u].n; // 전공 → 학부
test('추천은 듣지 않은 과목만, 비율이 높은 순서로 준다', () => {
  for (const s of T.list) { const mine = S.check.mine[T.list.indexOf(s)], i = S.course.majors.findIndex(m => m.m === mine.m || m.whole && UNIT[mine.m] === m.dept), M = MAJOR[i], r = model(s, M), l = picks(s, M, S.course.majors[i].whole), had = new Set(s.rows.map(x => x[0])); assert.ok(r.next.length, s.k); assert.ok(r.next.every(v => !had.has(v.c) && v.score > 0 && v.score < 1 && v.t >= 6)); assert.ok(r.next.every((v, i) => !i || r.next[i - 1].score >= v.score)); if (r.kin.length) assert.ok(Math.abs(r.kin.reduce((a, b) => a + b, 0) - 1) < 1e-9); const x = score(l, s.later); assert.deepEqual([x.top, x.hit, x.took], [mine.top, mine.hit, mine.took], s.k); }
});
test('이미 들은 과목이 많이 겹칠수록 비율이 올라가고, 근거 과목을 함께 준다', () => {
  const people = [...Array(40)].map((_, i) => ({ pre: new Set(i < 20 ? ['가', '나'] : ['다']), post: new Set(i < 16 || i > 37 ? ['라'] : ['마']) })), { base, pair } = count(people), up = rank(base, pair, new Set(['가', '나'])).find(v => v.c === '라'), down = rank(base, pair, new Set(['다'])).find(v => v.c === '라');
  assert.equal(base.라, 18 / 40); assert.ok(up.score > base.라 && up.why[0].p > base.라); assert.ok((down?.score ?? 0) <= base.라); assert.deepEqual(count(people.slice(0, 4)).base, {}); // 5명이 안 되면 세지 않는다
});
test('추천이 얼마나 맞는지 잰 값이 자료에 있고, 많이 들은 순서로 고른 것보다 낫다', () => { const c = S.check; assert.ok(c.n > 1000 && c.a > c.b && c.ra > c.rb); assert.equal(c.mine.length, 11); });

/* 학교 AI. 실제 AI를 부르지 않고 대답을 흉내 내어 확인한다. */
const k1 = T.list[0], M1 = MAJOR.find(m => m.m === S.check.mine[0].m), names = new Set([...M1.items.map(i => i.c), ...Object.keys(M1.base)]), c1 = Object.keys(M1.base).find(c => !k1.rows.some(r => r[0] === c)), F1 = S.job.who[0].f;
test('AI에는 계산 결과만 보내고, 자료에 없는 이름과 직접 적은 내용은 보내지 않는다', () => {
  const f = facts({ S, M: M1, s: k1, names }, { field: F1, plan: [[c1, 'c', 6], ['내 비밀 계획', 'o', 6], ['자료에 없는 과목', 'c', 6], [c1, 'c', 99]], name: '김하늘', memo: '비밀 메모' });
  assert.match(f.text, new RegExp(c1.replace(/[()]/g, '\\$&'))); assert.doesNotMatch(f.text, /김하늘|비밀|자료에 없는|2099|k1/); assert.match(f.text, new RegExp(F1)); for (const q of [null, {}, { plan: 'x' }]) assert.equal(facts({ S, M: M1, s: k1, names }, q), null); assert.match(facts({ S, M: M1, s: k1, names }, { field: '__proto__', plan: [] }).text, /아직 고르지 않음/);
});
test('AI 글에 계산에 없는 숫자나 단정하는 말이 있으면 버리고 다시 받는다', async () => {
  const f = facts({ S, M: M1, s: k1, names }, { field: F1, plan: [[c1, 'c', 6]] }), good = `지금까지 들은 과목과 비교과를 바탕으로 4학년 계획을 살펴보았습니다. 4학년 1학기에 ${c1} 과목을 들을 계획입니다.`;
  assert.equal(problem(good, f), ''); assert.match(problem(good + ' 합격 확률은 98.7%입니다.', f), /숫자|단정/); assert.match(problem(good + ' 취업에 유리합니다.', f), /단정/); assert.match(problem(good + ' 이 분야로 진학하세요.', f), /쓰지 않을 말/); assert.match(problem('짧은 글', f), /길이/); assert.match(problem(good + ' 頑張', f), /한글/); assert.equal(problem(good + ' 유통경로론도 있습니다.', { text: f.text + ' 유통경로론' }), '');
  let n = 0; assert.equal(await explain(f, async () => n++ ? good : good + ' 취업에 유리합니다.'), good); await assert.rejects(explain(f, async () => good + ' 취업에 유리합니다.'), /규칙에 맞는/);
});
test('AI가 고른 통계 조건과 번호도 자료에 있는 값일 때만 쓴다', async () => {
  const D = { S, cube, F: R('firms.json') }, say = v => async () => v; assert.deepEqual(await toQuery('q', D, say('```json\n{"k":"club","y":"2025","by":"u","g":"취업지원"}\n```')), { k: 'club', y: '2025', u: '', g: 1, by: 'u', v: 'who', col: false });
  for (const t of ['모르겠습니다', '{"k":"none"}', '{"k":"field","f":"없는 분야"}', '{"k":"course","m":"없는 전공"}', '{깨진']) assert.equal(await toQuery('q', D, say(t)), null, t); assert.equal(await toQuery('q', D, say('{"k":"firm","c":"없는 회사"}')), null); assert.equal((await toQuery('q', D, say('{"k":"firm","c":"현대자동차","w":"club"}'))).w, 'club'); assert.equal((await toQuery('q', D, say('{"k":"club","y":"1999","u":"없는 학부"}'))).y, '');
  assert.deepEqual([...await choose('q', ['a', 'b', 'c'], say('답: [1, 3]'))], [0, 2]); assert.equal((await choose('q', ['a'], say('[]'))).size, 0); assert.equal(await choose('q', ['a'], say('없음')), null);
});

test('주제별 비율은 전공만 센 값이 교양까지 센 값을 넘지 않고, 4년 졸업 비율에는 5년 과정이 없다', () => {
  const T = S.course.trend, P = S.course.span; assert.ok(T.y.length >= 3 && T.l.length >= 5);
  for (const v of T.l) for (const i of T.y.keys()) { assert.ok(v.all[i] == null || v.all[i] >= 1 && v.all[i] <= 100, v.k); if (v.own[i] != null) assert.ok(v.own[i] <= v.all[i], v.k); }
  assert.ok(P.skip.includes('건축학전공')); assert.ok(P.n < S.course.full); for (const c of P.col) assert.ok(c.who >= 30 && c.four >= 1 && c.four <= 100, c.n);
});

/* 말로 묻는 통계 */
const D = { S, cube, F: R('firms.json'), load: async id => MAJOR[S.course.majors.findIndex(m => m.id === id)] }, CASES = JSON.parse(read('test/ask.cases.json'));
test('적어 둔 질문 39개를 규칙만으로 모두 알아듣고, 답에 빈 값이 없다', async () => {
  const id = n => S.course.majors.find(m => m.m === n)?.id;
  for (const [q, w] of CASES) { const x = parse(q, D); if (!w) { assert.equal(x, null, q); continue; } assert.equal(x?.k, w.k, q); for (const k of { club: ['y', 'u', 'g', 'by'], course: ['m', 't'], job: ['m', 'u'], field: ['f'], topic: ['t'], firm: ['c', 'm', 'w'] }[w.k]) assert.equal(String(x[k] ?? ''), String((k === 'm' ? id(w.m) : w[k]) ?? ''), `${q} ${k}`); assert.deepEqual(valid(x, D) && valid(x, D).k, x.k); const a = await answer(x, D, q); assert.ok(a?.text, q); assert.doesNotMatch(JSON.stringify(a), /undefined|NaN|null/, q); }
});
test('답에 나온 숫자가 통계 자료의 숫자와 같다', async () => {
  const y = S.club.years.find(v => v.y === '2025'), a = await answer({ k: 'club', y: '2025', u: '', g: '', by: '', v: 'who' }, D); assert.match(a.text, new RegExp(y.who.toLocaleString('ko-KR') + '명')); assert.match(a.text, new RegExp(y.v.toLocaleString('ko-KR') + '번'));
  const m = MAJOR[4], i = m.items.find(x => x.k <= 2), b = await answer({ k: 'course', m: m && S.course.majors[4].id, c: i.c, t: '' }, D); assert.match(b.text, new RegExp(`${i.p}%`)); const w = S.job.who[0], f = await answer({ k: 'field', f: w.f }, D); assert.match(f.text, new RegExp(`${w.n}명`));
});

/* 선배 직장 */
const F = R('firms.json'), ROLE = R('roles.json'), every = [...F.l, ...F.g];
test('회사는 5명 이상 간 곳만 있고, 묶은 인원과 비율에서도 5명 미만이 드러나지 않는다', () => {
  const share = (p, n, a, where) => { if (p != null) n == null ? could(p + 4.5, a + 4, where) : could(p, n, where); }, start = few.length; // 흐린 인원은 a~a+4명이고 비율은 10% 단위다
  for (const x of every) {
    if (x.n != null) { ok(x.n, x.c); assert.equal(x.a, x.n, x.c); } else assert.equal(x.a % 5, 0, x.c); if (x.rest != null) ok(x.rest, x.c + ' 다른 전공');
    const known = x.m.reduce((a, g) => a + (g.n ?? 0), 0), hid = x.m.filter(g => g.n == null); if (x.n != null && x.rest == null && x.n !== known) assert.ok(hid.length, `${x.c} 나머지 ${x.n - known}명이 계산된다`);
    for (const g of x.m) { ok(g.a, x.c + g.m); if (g.n == null) assert.equal(g.a % 5, 0, x.c + g.m); assert.ok(g.of >= MIN, x.c + g.m); const w = `${x.c} ${g.m}`; for (const c of g.c) { share(c[3], g.n, g.a, `${w} ${c[0]}`); share(c[4], g.of, 0, `${w} ${c[0]} 다른`); } for (const v of [g.away, g.dbl, ...g.kind.map(k => k.slice(2)), ...g.top.map(k => k.slice(1))]) { share(v[0], g.n, g.a, w); share(v[1], g.of, 0, w + ' 다른'); } if (g.n == null) for (const c of g.c) assert.equal(c[3] % 10, 0, `${w} ${c[0]} 비율로 인원이 짐작된다`); }
    for (const v of [x.all.away, x.all.dbl, ...x.all.kind.map(k => k.slice(2)), ...x.all.top.map(k => k.slice(1))]) share(v[0], x.n, x.a, x.c + ' 전체'); for (const u of x.u) ok(u[2], x.c + u[0]);
  }
  for (const g of F.g) assert.equal(g.n, null, g.c); assert.deepEqual(few.slice(start), []); assert.equal(F.reg, S.job.reg); assert.equal(F.of, S.job.base); assert.ok(F.l.length >= 40);
});
test('선배 직장에는 심리지원과 상담이 없다', () => {
  const names = every.flatMap(x => [x.all, ...x.m].flatMap(a => [...a.top.map(t => t[0]), ...a.kind.map(k => k[1])])); for (const n of names) assert.doesNotMatch(n, /심리|(개인|집단|학습)\s?상담|마음/, n); for (const x of every) for (const a of [x.all, ...x.m]) for (const v of [...a.v, ...a.kind]) assert.notEqual(v[0], 3, x.c);
  for (const l of Object.values(F.club)) for (const [n] of l) assert.doesNotMatch(n, /심리|(개인|집단|학습)\s?상담|마음/, n);
});
test('하는 일로 나눈 과목은 실제로 있는 과목이고 한 과목이 두 가지 일에 들지 않는다', () => {
  const all = new Set(MAJOR.flatMap(M => M.items.map(i => i.c)).concat(every.flatMap(x => x.m.flatMap(g => g.c.map(c => c[0]))))), l = ROLE.list.flatMap(r => r.c); assert.equal(new Set(l).size, l.length); assert.ok(ROLE.list.length >= 10); assert.ok(l.filter(c => all.has(c)).length > l.length * .5); for (const x of F.l) for (const g of x.m) for (const w of g.w) assert.ok(ROLE.list[w[0]], x.c);
});
test('해마다 여는 비교과를 한 이름으로 묶는다', () => { for (const [a, b] of [['2023-1학기 도란도란 스터디그룹 사전신청', '도란도란 스터디그룹'], ['2022학년도 2학기 도란도란 스터디그룹', '도란도란 스터디그룹']]) assert.equal(root(a), b); });
test('목표 회사와 견준 과목 수가 선배 기록과 맞고, 회사가 없으면 아무것도 만들지 않는다', () => {
  const x = F.l.find(v => v.m.some(g => g.n)), g = x.m.find(v => v.n), base = g.c.filter(c => c[3] >= 50), had = new Set(base.slice(0, 3).map(c => c[0])), on = new Set(base.slice(3, 4).map(c => c[0])), a = aim(F, x.c, g.m, had, on);
  assert.equal(a.base.length, base.length); assert.equal(a.did, had.size); assert.equal(a.will, on.size); assert.equal(a.left.length, base.length - had.size - on.size); assert.equal(aim(F, '없는 회사', g.m, had, on), null); assert.equal(aim(F, x.c, '없는 전공', had, on).g, undefined); assert.equal(firmOf(F, F.g[0].c), F.g[0]);
});
test('계열 이름 규칙이 병원과 이름만 비슷한 회사를 넣지 않는다', () => { const hit = c => GROUP.find(g => new RegExp(g[1] ?? g.re, 'i').test(c)); assert.ok(hit('삼성전자')); assert.ok(!hit('삼성서울병원')); assert.ok(!hit('현대백화점그룹')); assert.ok(!hit('현대이엔티')); });

/* 화면에 함께 쓰는 학생 */
test('통계에 쓰는 가상 신고에는 실제 자료로 만든 학생 11명이 섞이지 않는다', async () => {
  for (const f of ['roster', 'rules']) vm.runInThisContext(read(`js/${f}.js`)); const { cases } = await import('../js/cases.js'), mine = new Set(Object.keys(globalThis.ROSTER.ST)); assert.equal(mine.size, 11); assert.ok(cases().length > 200); assert.ok(cases().every(a => !mine.has(a.who)));
});
test('같은 과목인데 적는 법만 바뀐 이름을 하나로 맞춘다', () => {
  for (const [a, b] of [['생명과학트랙세미나I(캡스톤디자인)', '생명과학트랙세미나I'], ['기초일어실습Ⅱ', '기초일어실습II'], ['실험적디자인ll', '실험적디자인II'], ['실용적디자인l(캡스톤디자인) ', '실용적디자인I'], ['장기현장실습I-2', '장기현장실습'], ['캡스톤디자인(심화설계)', '캡스톤디자인(심화설계)'], ['캡스톤디자인', '캡스톤디자인'], ['(캡스톤디자인)', '(캡스톤디자인)']]) assert.equal(course(a), b);
  const all = [...R('students.json').list.flatMap(p => [...p.rows, ...p.later]).map(r => r[0]), ...R('school.json').course.majors.flatMap(f => R(`major-${f.id}.json`).items.map(i => i.c))]; for (const c of all) assert.equal(course(c), c);
});
test('이름만 바뀐 과목은 전공 안에서 하나로 모으고, 이제 듣는 사람이 없는 과목은 추천하지 않는다', () => {
  for (const [m, o] of Object.entries(SAME)) { const f = S.course.majors.find(x => x.m === m); assert.ok(f, m); for (const [a, b] of Object.entries(o)) { assert.ok(!(b in o), a); assert.equal(course(a), a); const M = MAJOR[S.course.majors.indexOf(f)], all = M.items.map(i => i.c); assert.ok(all.includes(b) && !all.includes(a), `${m} ${a}`); } }
  const g = person({ h: 'x', adm: '2020', col: '', dept: '', major: '식품영양학전공', grad: '202402', co: '', rows: [['2020', '1', 'A', '전공선택', '식품학'], ['2020', '2', 'B', '전공선택', '영양판정및실습'], ['2021', '2', 'C', '전공선택', '영양판정']] }); assert.deepEqual([...g.list], [['식품학', { k: 1, t: 0 }], ['영양판정', { k: 1, t: 1 }]]);
  let z = 0; for (const M of MAJOR) for (const i of M.items) if (i.z) { z++; assert.ok(i.t >= 6 && !(i.c in M.base), `${M.m} ${i.c}`); } assert.ok(z > 20);
});
test('추천을 먼저 졸업한 선배만으로 잰 값도 자료에 있다', () => { const e = R('school.json').check.early; assert.ok(e.n >= 500); for (const v of [e.a, e.b]) assert.ok(v > 0 && v <= 100); assert.ok(e.a >= e.b); });
