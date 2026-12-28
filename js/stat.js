// 통계. 학교 자료를 5명 이상 묶은 숫자(data/school.json, cube.json)를 그래프로 보여 준다. 신고 통계(report.js)는 관리자만 본다.
import { $, E, N, box, bars, table, josa } from './ui.js';
import * as store from './store.js';
import { can } from './people.js';
import { GC, KC, TC, TERM, stack, heat, flow, journey, lines, tree, pairs, curve } from './charts.js';
import { majorPick, majorOf } from './career.js';
import { trackName } from './path.js';
import { parse, answer, EXAMPLES } from './ask.js';
import * as report from './report.js';
import { open as openFirm } from './firm.js';
let ctx, Q = {}; const F = { u: '', col: '', m: '01', on: -1, a: '', b: '', all: 0 };
export const init = c => { ctx = c; report.init(c); };
const redraw = () => ctx.draw(), pc = (a, b) => b ? Math.round(a / b * 100) : 0, sum = l => l.reduce((a, b) => a + (b || 0), 0);
const sect = (t, p, b) => `<section class="sect"><h2>${t}</h2>${p ? `<p>${p}</p>` : ''}${b}</section>`;

/* 말로 물어보기 */
function asker(D) {
  const a = Q.a, on = store.server?.ai;
  return `<section class="asker"><form id="qf"><label for="qq">통계에 물어보기</label><div class="line"><input id="qq" maxlength="80" value="${E(Q.q || '')}" placeholder="예: 2025년 공과대학 학생은 취업지원 비교과에 몇 명 갔어?"><button class="go" ${Q.busy ? 'disabled' : ''}>${Q.busy ? '찾는 중' : '물어보기'}</button></div></form>
<div class="egs">${EXAMPLES.map(x => `<button type="button" data-eg="${E(x)}">${E(x)}</button>`).join('')}</div>${Q.err ? `<p class="bad">${E(Q.err)}</p>` : ''}
${a ? `<div class="ans" role="status"><p class="txt">${E(a.text)}</p>${a.l?.length > 1 ? bars([a.l.slice(0, 12)], 0, { unit: a.unit, cap: a.text, on: a.on, share: false }) : ''}<p class="s">이렇게 알아들었습니다: ${E(a.about)}. ${a.by === 'ai' ? '질문은 학교 AI가 조건으로 바꾸었고, 숫자는 프로그램이 계산했습니다.' : '숫자는 프로그램이 계산했습니다.'} ${E(a.note || '')}</p>${a.co ? `<button type="button" data-goco="${E(a.co)}">선배 직장에서 자세히 보기</button>` : ''}</div>` : on ? '<p class="s">문장으로 물어보면 학교 AI가 조건으로 바꾸고, 숫자는 프로그램이 계산합니다. AI가 숫자를 지어내지 않습니다.</p>' : ''}</section>`;
}
async function askNow(q, own) {
  Q = { q, busy: 1 }; redraw(); const D = ctx.data, me = Q; let r = null, by = 'rule', err = '';
  try { const [cube, F] = await Promise.all(['cube.json', 'firms.json'].map(store.get)), V = { S: D, cube, F, load: id => store.get(`major-${id}.json`) }; const ai = async () => { by = 'ai'; return (await store.post('ask', { q })).query; }; let x = null; if (own && store.server?.ai) try { x = await ai(); } catch (e) { x = parse(q, V); by = 'rule'; if (!x) throw e; } else x = parse(q, V); r = x && await answer(x, V, q); if (r) r.by = by; else err = '무엇을 묻는지 알아듣지 못했습니다. 연도, 학부나 전공, 비교과 종류, 과목이나 회사 이름을 넣어 다시 물어봐 주세요.'; } catch (e) { err = e.message; }
  if (Q !== me) return; Q = { q, a: r, err }; redraw(); $('#qq')?.focus({ preventScroll: true });
}

/* 1. 한눈에 */
function facts(D) {
  const c = D.club, j = D.job, y = Object.fromEntries(c.years.map(v => [v.y, v])), a = y['2023'], b = y['2025'], t = j.test.map(x => ({ k: x.k, same: x.same, a: pc(x.yes.reg, x.yes.n), b: pc(x.no.reg, x.no.n), sure: sure(x) })), f = j.f.l.filter(x => !/알 수 없/.test(x[0]))[0], big = [...D.check.by].filter(x => x.n >= 40).sort((p, q) => (q.a - q.b) - (p.a - p.b))[0];
  return [a && b && `비교과 참석은 2023년 ${N(a.v)}번에서 2025년 ${N(b.v)}번으로 ${b.v < a.v ? '줄었습니다' : '늘었습니다'}. 취업지원은 ${N(a.g[1])}번에서 ${N(b.g[1])}번으로 ${pc(Math.abs(b.g[1] - a.g[1]), a.g[1])}% ${b.g[1] >= a.g[1] ? '늘었습니다' : b.v < a.v && b.g[1] / a.g[1] < b.v / a.v ? '줄어 폭이 더 컸습니다' : '줄었습니다'}.`,
    `${c.last}년 참석의 ${c.curve[2]}%는 많이 간 상위 10% 학생이 채웠습니다. 한 번만 간 학생은 ${N(c.often[0].who)}명입니다.`,
    ai(D.course),
    f && `회사명이 등록된 졸업생 ${N(j.reg)}명이 가장 많이 간 분야는 ${f[0]}(${f[1]}명)입니다.`,
    ...t.filter(x => x.sure).slice(0, 1).map(x => `${x.k.replace(/함$/, '한').replace(/감$/, '간').replace(/들음$/, '들은')} 졸업생은 회사명 등록 비율이 ${x.a}%로, 그렇지 않은 졸업생(${x.b}%)보다 높습니다.${x.same && x.same.d > x.same.e ? ` 같은 전공끼리 견주어도 ${x.same.d}%p 높습니다.` : ''}`),
    big && big.a > big.b && `과목 추천은 ${big.m}에서 가장 효과가 컸습니다. 많이 들은 순서로 고르면 ${big.b}%, 내 기록에 맞춰 고르면 ${big.a}%가 맞았습니다.`].filter(Boolean);
}
const yearBars = l => stack(l.map(y => ({ k: y.y + '년', v: y.g, note: y.note })), ctx.data.groups, GC, { unit: '번', cap: '연도별 비교과 참석 연인원', first: '연도' });
const notes = { 2021: '3월부터', 2026: '7월까지' }, withNote = l => l.map(y => ({ ...y, note: notes[y.y] || '' }));
function college2field(D, on, pick, o = {}) { const L = D.job.col.filter(c => c.l.length), R = [], F2 = []; for (const [i, c] of L.entries()) for (const [f, n] of c.l) { let j = R.findIndex(r => r.k === f); if (j < 0) j = R.push({ k: f, n: 0 }) - 1; R[j].n += n; F2.push([i, j, n]); } const ord = R.map((r, i) => [r, i]).sort((a, b) => (/알 수 없/.test(a[0].k) ? 1 : 0) - (/알 수 없/.test(b[0].k) ? 1 : 0) || b[0].n - a[0].n), at = ord.map(x => x[1]);
  return flow(L.map(c => ({ k: c.n, n: sum(c.l.map(x => x[1])), s: `회사명 등록 ${c.reg}명` })), ord.map(x => x[0]), F2.map(([i, j, n]) => [i, at.indexOf(j), n]), { cap: '단과대학에서 진출 분야로', on, pick, color: i => ['#00804a', '#2a78d6', '#e09a00', '#c2532d', '#7c5cc4', '#1a9e9e', '#6f7a74', '#a5487a'][i] || '#b9c1bd', ...o }); }
export const skyFlow = D => college2field(D, -1, '', { dark: true, w: 640, h: 560, lw: 150, rw: 170, color: () => '#8fd0ae' });
const all = D => `${asker(D)}<section class="note reads"><h2>눈에 띄는 점</h2><ul>${facts(D).map(t => `<li>${E(t)}</li>`).join('')}</ul></section>
<div class="grid dash">${box('비교과 참석은 해마다 어떻게 바뀌었나', yearBars(withNote(D.club.years)), 'w7', `2021년부터 ${N(D.club.programs)}개 프로그램에 ${N(D.club.who)}명이 ${N(D.club.visits)}번 참석했습니다. 시작한 날짜로 나누었습니다.`)}${box('상위 몇 %가 얼마나 채웠나', curve(D.club.curve, { cap: '참석 횟수 누적 비율', text: `상위 10%가 ${D.club.curve[2]}%` }), 'w5', `${D.club.last}년에 많이 간 순서로 세웠습니다. 점선은 모두 똑같이 갔을 때입니다.`)}
${box('어느 단과대학에서 어느 분야로 갔나', college2field(D, F.on, 'co'), 'full', `회사명이 등록된 졸업생을 회사 이름으로 나눈 것입니다. 단과대학을 누르면 그 줄만 볼 수 있습니다. 5명 미만인 줄은 뺐습니다.`)}</div>`;

/* 2. 비교과 */
function club(D) {
  const C = D.club, B = store.want('cube.json', redraw), ui = B ? Math.max(0, B.units.indexOf(F.u)) : 0, cell = (y, g) => { const r = B?.rows.find(r => r[0] === B.years.indexOf(y) && r[1] === ui && r[2] === g); return r ? r : null; };
  const years = !B || !F.u ? C.years : B.years.filter(Boolean).map(y => ({ y, g: D.groups.map((_, g) => cell(y, g)?.[3] ?? null), who: cell(y, 5)?.[4] })), whos = !B || !F.u ? C.who : cell('', 5)?.[4], u = C.units.find(x => x.n === F.col), months = [...Array(12)].map((_, i) => i + 1 + '월');
  const units = B ? B.units.slice(1) : [], cols = C.units.map(x => x.n), O = v => `<option value="${E(v)}" ${v === F.u ? 'selected' : ''}>${E(v || '학교 전체')}</option>`;
  return `<div class="bar2"><p class="head"><b>${E(F.u || '학교 전체')}</b> 학생 <strong>${N(whos || 0)}명</strong>이 2021년부터 비교과에 참석한 기록입니다.</p><label class="inl">소속 <select id="su">${O('')}<optgroup label="단과대학">${units.filter(x => cols.includes(x)).map(O).join('')}</optgroup><optgroup label="학부">${units.filter(x => !cols.includes(x)).map(O).join('')}</optgroup></select></label></div>
<div class="grid dash">${box('해마다 얼마나 갔나', yearBars(withNote(years)), 'w7', '참석 연인원입니다. 한 사람이 세 번 가면 3번으로 셉니다.')}
${box('무슨 비교과인가', bars([[...C.subs.reduce((m, s) => m.set(s.n, (m.get(s.n) || 0) + s.v), new Map())].sort((a, b) => b[1] - a[1])], C.visits, { unit: '번', cap: '비교과 세부 종류별 참석 연인원', max: 10 }), 'w5', '학교 전체의 세부 종류입니다.')}
${box('단과대학과 학부', `${F.col ? `<p class="crumb"><button type="button" data-col="">모든 단과대학</button> <b>${E(F.col)}</b></p>` : ''}${u ? tree(u.d.map(d => ({ k: d.n, n: d.v, s: `학생 ${N(d.who)}명, 한 사람에 ${Math.round(d.v / d.who * 10) / 10}번` })), { unit: '번', cap: F.col + '의 학부별 참석 연인원', color: () => '#00804a', h: 300 }) : tree(C.units.map(x => ({ k: x.n, n: x.v, s: `학생 ${N(x.who)}명, 한 사람에 ${Math.round(x.v / x.who * 10) / 10}번` })), { unit: '번', cap: '단과대학별 참석 연인원', pick: 'col', color: () => '#00804a', h: 300 })}`, 'full', '넓이가 참석 연인원입니다. 단과대학을 누르면 학부로 나누어 보여 줍니다. 2025년에 단과대학이 바뀌어 예전 이름과 새 이름이 함께 있습니다.')}
${box('언제 많이 가나', heat(C.years.map(y => ({ k: y.y + '년', v: C.cal[y.y].map((v, m) => v == null ? (y.y === '2026' && m > 6 || y.y === '2021' && m < 2 ? '' : null) : v) })), months, { unit: '번', cap: '연도와 달별 참석 연인원', first: '연도', name: 64 }), 'w12', '달마다 시작한 프로그램의 참석 연인원입니다. 3월과 9월, 학기가 시작할 때 몰립니다.')}
${box('종류마다 바쁜 달', heat(D.groups.map((g, i) => ({ k: g, v: C.gm[i].map(v => v == null ? '' : pc(v, sum(C.gm[i]))) })).filter((_, i) => i < 4), months, { unit: '%', cap: '종류별 달 비율', first: '종류', name: 84, label: (r, c, v) => `${r.k}: ${v}%가 ${c}에 몰림` }), 'w12', '종류마다 한 해를 100%로 보았습니다. 창업지원은 인원이 적어 뺐습니다.')}
${box('한 해에 몇 번 갔나', stack(C.often.map(o => ({ k: o.k, v: [o.who] })), ['학생'], ['#00804a'], { unit: '명', cap: '참석 횟수별 학생 수', first: '횟수', h: 190 }), 'w5', `${C.last}년에 한 번이라도 간 학생을 횟수로 나누었습니다.`)}
${box('학년이 오르면 어떤 비교과로 옮겨 가나', lines(D.groups.map((g, i) => ({ k: g, v: C.life.t.map(t => t[i]) })).filter(s => s.v.some(v => v != null)), TERM, GC, { w: 720, h: 250, cap: '학년 학기별 비교과 참여율', first: '학기' }), 'w7', `2021년 이후 입학해 졸업한 ${N(C.life.n)}명 가운데 그 학기에 한 번이라도 간 사람의 비율입니다.`)}
${box('처음 간 비교과 다음에는 어디로 가나', journey(['처음', '두 번째', '세 번째'], [...D.groups, '더 가지 않음'], C.hop.map(h => h.map(([a, b, n]) => [a, b === 'x' ? 5 : b, n])), [...GC, '#b9c1bd'], { cap: '참석 순서별 비교과 종류' }), 'full', '한 사람이 간 순서대로 이었습니다. 5명 미만인 줄은 뺐습니다.')}</div>`;
}

/* 3. 수강 */
const ai = K => { const v = K.trend.l.find(v => v.k === 'AI·데이터'), n = K.trend.y.length - 1, [a, b, c, d] = [v.all[0], v.all[n], v.own[0], v.own[n]]; return v.all[n] == null || a == null || b - a < 3 ? '' : `${v.k} 과목을 하나라도 들은 졸업생은 ${K.trend.y[0]}년 ${a}%에서 ${K.trend.y[n]}년 ${b}%로 늘었습니다.${c == null || d == null ? '' : ` 전공 과목만 세면 ${c === d ? `${d}%로 같습니다` : `${c}%에서 ${d}%로 ${Math.abs(d - c) <= 2 ? '거의 같습니다' : d > c ? '늘었습니다' : '줄었습니다'}`}.`}`; };
const trend = K => `<section class="box w7"><div class="bar2"><h3>요즘 졸업생은 무엇을 더 듣나</h3><div class="pickrow" role="group" aria-label="세는 과목"><button type="button" data-own="" aria-pressed="${!F.own}">교양까지</button><button type="button" data-own="1" aria-pressed="${!!F.own}">전공만</button></div></div><p class="s">그 주제의 과목을 하나라도 들은 졸업생의 비율입니다. 과목 이름에 든 낱말로 나누었습니다. ${E(ai(K))}</p>${lines(K.trend.l.map(v => ({ k: v.k, v: F.own ? v.own : v.all })), K.trend.y.map((y, i) => `${y}년 졸업`), GC, { w: 640, h: 270, cap: `졸업 연도별로 들은 주제(${F.own ? '전공만' : '교양까지'})`, first: '졸업' })}</section>`;
function course(D) {
  const K = D.course, f = K.majors.find(m => m.id === F.m) || K.majors[0], M = majorOf(f, redraw), mix = [...K.col];
  return `<p class="head">졸업생 <strong>${N(K.n)}명</strong>이 들은 과목 ${N(K.rows)}건을 모았습니다. 1학년부터 기록이 모두 있는 ${N(K.full)}명은 평균 ${K.avg}과목을 들었습니다.</p>
<div class="grid dash">${box('학기마다 무엇을 듣나', stack(K.load.map((l, t) => ({ k: TERM[t], v: l })), D.kinds, KC, { unit: '과목', cap: '학기별 이수구분 평균 과목 수', first: '학기' }), 'w7', '한 사람의 평균 과목 수입니다. 1학년의 기초와 교양이 3학년부터 전공으로 바뀝니다.')}
${box('단과대학마다 다른 준비', heat(mix.map(c => ({ k: c.n, s: N(c.who) + '명', v: [c.dbl, c.away, c.cap] })), ['복수·부전공', '장기현장실습', '캡스톤디자인'], { unit: '%', top: 100, cap: '단과대학별 이수 비율', first: '단과대학', name: 190 }), 'w5', '한 번이라도 들은 졸업생의 비율(%)입니다. 빈 칸은 5명 미만입니다.')}
${trend(K)}${box('4년 만에 졸업한 사람', bars([K.span.col.map(c => [c.n, c.four])], 0, { unit: '%', cap: '4년 안에 졸업한 비율', share: false }), 'w5', `입학하고 4년 안에 졸업한 비율입니다. 졸업까지 걸린 시간의 가운데 값은 ${K.span.mid}년이고, 군 휴학과 일반 휴학이 들어 있습니다.${K.span.skip?.length ? ` 5년 과정인 ${E(josa(K.span.skip.join(', '), '은', '는'))} 뺐습니다.` : ''}`)}
${box('많이 들은 교양', bars([K.lib.slice(0, 14)], 0, { unit: '%', cap: '교양 이수 비율', share: false }), 'w5', '졸업생 전체에서 들은 사람의 비율입니다.')}
<section class="box w7"><div class="bar2"><h3>전공 안에서 갈라지는 과목</h3>${majorPick(D, 'sm', f.id)}</div>${!M ? '<p class="empty">불러오는 중입니다.</p>' : !M.tracks.length ? `<p class="empty">${E(josa(f.m, '은', '는'))} 갈래를 나눌 만큼 인원이 많지 않습니다. 36명이 넘는 전공을 골라 주세요.</p>` : `<p class="s">비슷하게 들은 선배끼리 자동으로 묶었고, 교육과정이 바뀌어 생긴 차이는 뺐습니다. 막대는 그 갈래, 세로선은 다른 갈래에서 들은 비율입니다.</p>${M.tracks.map((t, j) => `<h4 class="trk"><i style="background:${TC[j]}"></i>${E(trackName(t))} <small>${N(t.n)}명</small></h4><ul class="lean">${t.top.slice(0, 4).map(([c, p, q]) => `<li tabindex="0" data-tip="${E(`${c}: 이 갈래 ${p}%, 다른 갈래 ${q == null ? '5명 미만' : q + '%'}`)}"><span>${E(c)}</span><span class="mt"><i style="width:${p}%;background:${TC[j]}"></i>${q == null ? '' : `<u style="left:${q}%"></u>`}</span><b>${p}%</b></li>`).join('')}</ul>`).join('')}${table(f.m + ' 갈래별 과목', ['갈래', '과목', '이 갈래', '다른 갈래'], M.tracks.flatMap(t => t.top.map(([c, p, q]) => [trackName(t), c, p + '%', q == null ? '5명 미만' : q + '%'])))}`}</section></div>`;
}

/* 4. 졸업 뒤 */
// 두 비율의 차이가 우연으로 보기 어려운지(95% 신뢰구간이 0을 지나지 않는지)
function sure(x) { const a = x.yes.reg / x.yes.n, b = x.no.reg / x.no.n, e = 1.96 * Math.sqrt(a * (1 - a) / x.yes.n + b * (1 - b) / x.no.n); return Math.abs(a - b) > e; }
function job(D) {
  const J = D.job, T = J.test.filter(x => x.yes.reg != null && x.no.reg != null), real = J.grads.filter(g => g.k <= '202502');
  return `<p class="head">2024년 2월부터 2025년 2월까지 졸업한 <strong>${N(J.base)}명</strong> 가운데 ${N(J.reg)}명의 회사명이 등록되어 있습니다.</p><div class="note">회사명이 없다고 취업하지 않은 것은 아닙니다. 학교에 회사가 등록된 비율이며 취업률이 아닙니다. 비교과에 한 번이라도 참석한 졸업생만 들어 있고, 2025년 8월 이후 졸업생은 아직 등록되지 않았습니다.</div>
<div class="grid dash">${box('단과대학에서 분야로', college2field(D, F.on, 'co'), 'full', '단과대학을 누르면 그 줄만 볼 수 있습니다. 분야는 회사 이름을 보고 정한 규칙으로 나누었고, 5명 미만인 줄은 뺐습니다.')}
${box('무엇을 한 졸업생의 등록 비율이 높나', pairs(T.map(x => ({ k: x.k, s: x.same ? Math.abs(x.same.d) > x.same.e ? `같은 전공끼리는 ${x.same.d > 0 ? '+' : ''}${x.same.d}%p (오차 ±${x.same.e})` : '같은 전공끼리는 차이가 뚜렷하지 않음' : '', a: pc(x.yes.reg, x.yes.n), b: pc(x.no.reg, x.no.n) })), ['한 사람', '하지 않은 사람'], { cap: '경험별 회사명 등록 비율', max: 70, first: '경험' }), 'w7', '작은 글씨는 전공과 졸업 시기가 같은 사람끼리만 견준 차이와 95% 오차입니다. 함께 나타난다는 뜻이지 원인이라는 뜻은 아닙니다.')}
${box('비교과에 간 횟수와 등록 비율', stack(J.bins.filter(b => b.reg != null).map(b => ({ k: b.k, v: [pc(b.reg, b.n)], note: N(b.n) + '명' })), ['등록 비율'], ['#00804a'], { unit: '%', cap: '비교과 횟수별 등록 비율', first: '횟수', h: 200 }), 'w5')}
<section class="box w7"><h3>분야마다 무엇을 하고 갔나</h3><div class="scroll"><table class="t"><thead><tr><th>분야</th><th class="num">인원</th><th class="num">장기현장실습</th><th class="num">복수·부전공</th><th class="num">취업지원 비교과</th><th class="num">비교과 전체</th></tr></thead><tbody>${J.who.map(w => `<tr><td>${E(w.f)}</td><td class="num">${N(w.n)}명</td><td class="num">${w.away == null ? '5명 미만' : w.away + '%'}</td><td class="num">${w.dbl == null ? '5명 미만' : w.dbl + '%'}</td><td class="num">평균 ${w.job}번</td><td class="num">평균 ${w.v}번</td></tr>`).join('')}</tbody></table></div></section>
${box('5명 이상 간 곳', J.cos.length ? bars([J.cos], 0, { cap: '회사별 인원', share: false, max: 13 }) : '<p class="empty">없습니다.</p>', 'w5', `등록된 회사는 모두 ${N(J.kinds)}곳이고, 대부분 한두 명씩 갔습니다. 5명 미만인 회사는 이름을 보여 주지 않습니다. <a href="#career/job">회사마다 무엇을 준비했는지 보기</a>`)}
${box('졸업 시기별 등록', stack(real.map(g => ({ k: `${g.k.slice(0, 4)}년 ${+g.k.slice(4)}월`, v: [g.reg, g.n - (g.reg || 0)] })), ['회사명 있음', '회사명 없음'], ['#00804a', '#b9c1bd'], { cap: '졸업 시기별 등록 인원', first: '졸업', h: 190 }), 'w12')}</div>`;
}

/* 5. 전공 견주기 */
function duel(D) {
  const L = D.course.majors, own = ctx.me.who ? L.find(m => m.m === globalThis.RULES.ST[ctx.me.who].m) : L.find(m => m.dept === globalThis.RULES.U[ctx.me.unit]?.n); F.a ||= (own || L[0]).id; F.b ||= L.find(m => m.id !== F.a).id;
  const [a, b] = [F.a, F.b].map(id => L.find(m => m.id === id) || L[0]), A = majorOf(a, redraw), B = majorOf(b, redraw), pick = (id, cur, t) => majorPick(D, id, cur).replace('>전공 <', `>${t} <`);
  const head = `<div class="bar2 vs"><div class="act">${pick('da', a.id, '첫 번째 전공')}${pick('db', b.id, '두 번째 전공')}<button type="button" id="swap">자리 바꾸기</button></div></div>`; if (!A || !B) return head + `<p class="empty">${E(store.fail('major-') || '불러오는 중입니다.')}</p>`;
  const two = [A.m, B.m], col = ['#00804a', '#7c5cc4'], pr = (rows, o) => pairs(rows, two, { ca: col[0], cb: col[1], ...o }), n1 = v => Math.round(v * 10) / 10, all = (M, k) => n1(M.load.reduce((s, l) => s + l[k], 0)), major = M => M.load.map(l => n1(l[0] + l[1] + l[2]));
  const reg = M => sum(M.job.l.map(x => x[1])) + (M.job.rest || 0), ra = reg(A), rb = reg(B), fld = D.fields.map(f => { const v = (M, r) => { const x = M.job.l.find(x => x[0] === f); return x && r >= 5 ? pc(x[1], r) : null; }; return { k: f, a: v(A, ra), b: v(B, rb) }; }).filter(x => x.a != null || x.b != null).sort((p, q) => /알 수 없/.test(p.k) - /알 수 없/.test(q.k) || (q.a || 0) + (q.b || 0) - (p.a || 0) - (p.b || 0));
  const ia = new Map(A.items.map(i => [i.c, i])), both = B.items.filter(i => i.k <= 3 && ia.has(i.c) && ia.get(i.c).k <= 3).map(i => ({ k: i.c, a: ia.get(i.c).p, b: i.p, s: D.kinds[ia.get(i.c).k] })).filter(x => Math.min(x.a, x.b) >= 10).sort((p, q) => Math.min(q.a, q.b) - Math.min(p.a, p.b)).slice(0, 14);
  const did = [['장기현장실습', A.away, B.away], ['복수·부전공', A.dbl, B.dbl], ...D.groups.slice(0, 4).map((g, i) => [g + ' 비교과', A.club.any[i], B.club.any[i]])].map(([k, x, y]) => ({ k, a: x, b: y })).filter(x => x.a != null || x.b != null), gap = did.filter(x => x.a != null && x.b != null && !/^심리/.test(x.k)).sort((p, q) => Math.abs(q.a - q.b) - Math.abs(p.a - p.b))[0];
  return head + `<p class="head">${E(A.m)} 졸업생 <b>${N(A.n)}명</b>과 ${E(B.m)} 졸업생 <b>${N(B.n)}명</b>의 기록입니다.${gap && Math.abs(gap.a - gap.b) >= 5 ? ` 취업 준비 가운데 가장 크게 다른 것은 ${E(gap.k)} 비율입니다(${gap.a}%와 ${gap.b}%).` : ''}</p>
<div class="grid dash">${box('학기마다 전공을 몇 과목 듣나', lines([{ k: A.m.replace(/전공$/, ''), v: major(A) }, { k: B.m.replace(/전공$/, ''), v: major(B) }], TERM, col, { w: 720, h: 370, unit: '과목', cap: '학기별 평균 전공 과목 수', first: '학기' }), 'w7', '한 사람의 평균입니다. 복수·부전공 과목도 넣었습니다.')}
${box('무엇을 한 사람이 많나', pr(did, { cap: '경험한 졸업생 비율', first: '경험' }), 'w5', '한 번이라도 한 졸업생의 비율입니다.')}
${box('졸업하고 간 분야', ra >= 5 || rb >= 5 ? pr(fld, { cap: '분야별 비율', first: '분야', max: Math.max(40, ...fld.flatMap(x => [x.a || 0, x.b || 0])) }) : '<p class="empty">회사명이 등록된 졸업생이 5명이 안 됩니다.</p>', 'w7', `회사명이 등록된 ${N(ra)}명과 ${N(rb)}명을 100%로 보았습니다. 5명 미만인 분야는 비율을 보여 주지 않습니다.`)}
${box('과목을 어떻게 나누어 듣나', pr(D.kinds.slice(0, 5).map((k, i) => ({ k, a: all(A, i), b: all(B, i) })).filter(x => x.a || x.b), { unit: '과목', cap: '이수구분별 평균 과목 수', first: '이수구분', max: Math.max(...[0, 1, 2, 3, 4].flatMap(i => [all(A, i), all(B, i)])) }), 'w5', '졸업할 때까지 들은 과목 수의 평균입니다.')}
${box('두 전공이 함께 듣는 과목', both.length ? pr(both, { cap: '두 전공이 함께 듣는 과목', first: '과목' }) : '<p class="empty">두 전공에서 모두 10% 넘게 들은 전공·기초 과목이 없습니다.</p>', 'full wide2', '두 전공 졸업생이 모두 10% 넘게 들은 전공·기초 과목입니다. 복수전공이나 융합 과목을 정할 때 볼 수 있습니다.')}</div>`;
}

/* 6. 추천 확인 */
function check(D) {
  const K = D.check, some = K.by.filter(x => x.a < 100), l = F.all ? some : some.slice(0, 21), same = K.by.filter(x => x.a >= 100).map(x => x.m);
  return `<p class="head">추천한 과목 가운데 <strong>${K.a}%</strong>를 졸업생이 실제로 들었습니다. 많이 들은 순서로만 고르면 ${K.b}%입니다.</p>
<ol class="steps"><li><b>한 사람을 뺍니다</b><p>졸업생 한 명의 기록을 빼고 나머지 선배 기록만 남깁니다.</p></li><li><b>3학년까지로 추천합니다</b><p>그 사람이 3학년까지 들은 과목만 보고 4학년 전공 과목 10개를 고릅니다.</p></li><li><b>실제 기록과 맞춥니다</b><p>4학년에 정말 들은 과목이 몇 개인지 셉니다. 졸업생 ${N(K.n)}명에게 되풀이했습니다.</p></li></ol>
<div class="grid dash">${box('전공마다 얼마나 맞았나', pairs(l.map(x => ({ k: x.m, s: x.n + '명', a: x.a, b: x.b })), ['내 기록에 맞춘 추천', '많이 들은 순서'], { cap: '전공별 추천 적중률', first: '전공' }), 'w7', `추천한 과목 가운데 실제로 들은 비율입니다. 두 방법 모두 이제 듣는 사람이 없는 과목은 빼고 골랐습니다.${same.length ? ` ${same.join(', ')}은 정해진 교육과정을 모두 함께 들어 두 방법 모두 100%라서 뺐습니다.` : ''}`, some.length > 21 ? `<button type="button" id="every">${F.all ? '인원이 많은 전공만 보기' : `나머지 ${some.length - 21}개 전공도 보기`}</button>` : '')}
<div class="w5 pile">${box('빠뜨리지 않았나', pairs([{ k: '4학년 전공 과목', a: K.ra, b: K.rb }], ['내 기록에 맞춘 추천', '많이 들은 순서'], { cap: '들은 과목 가운데 추천에 있던 비율', first: '구분' }), '', '실제로 들은 4학년 과목 가운데 추천 목록에 있던 비율입니다.')}
${box('지금 3학년이라면', pairs([{ k: '먼저 졸업한 선배 기록만 쓸 때', a: K.early.a, b: K.early.b }], ['내 기록에 맞춘 추천', '많이 들은 순서'], { cap: '먼저 졸업한 선배만 쓴 적중률', first: '구분' }), '', `위 ${K.a}%는 늦게 졸업한 사람의 기록까지 쓴 결과입니다. 4학년이 되기 전에 졸업한 선배 기록만 쓰면 이만큼 낮아집니다. 졸업생 ${N(K.early.n)}명으로 쟀습니다.`)}
<section class="box"><h3>샘플 학생으로 확인</h3><p class="s">로그인하는 학생 11명은 이 통계에서 뺐습니다. 11명의 결과를 빠짐없이 적었습니다.</p><div class="scroll"><table class="t"><thead><tr><th>전공</th><th class="num">추천한 과목</th><th class="num">4학년에 들은 전공</th><th class="num">겹친 과목</th></tr></thead><tbody>${K.mine.map(x => `<tr><td>${E(x.m)}</td><td class="num">${x.top}개</td><td class="num">${x.took}개</td><td class="num"><b>${x.hit}개</b></td></tr>`).join('')}</tbody></table></div></section>
<section class="box"><h3>한계</h3><p>2025년까지 듣던 과목이 그 뒤에 없어졌다면 추천에 섞일 수 있습니다. 졸업생이 20명이 안 되는 전공은 확인하지 못했습니다.</p></section></div></div>`;
}

const TABS = me => [['all', '한눈에'], ['club', '비교과'], ['course', '수강'], ['job', '졸업 뒤'], ['duel', '전공 견주기'], ['check', '추천 확인'], ...(can(me, '신고 통계') ? [['absence', '결석·결시 신고']] : [])];
export function view(me, t, D) {
  const tabs = TABS(me); if (!tabs.some(x => x[0] === t)) t = 'all';
  return `<div class="page"><header class="top"><h1>통계</h1><nav class="tabs" aria-label="통계 화면">${tabs.map(([k, n]) => `<a href="#stats/${k}" ${k === t ? 'aria-current="page"' : ''}>${n}</a>`).join('')}</nav></header>${{ all, club, course, job, duel, check, absence: () => report.view() }[t](D)}${t === 'absence' ? '' : `<p class="s src">학교가 준 비교과 자료(${D.club.from.slice(0, 4)}년 ${+D.club.from.slice(4, 6)}월~${D.club.to.slice(0, 4)}년 ${+D.club.to.slice(4, 6)}월)와 비교과에 참석한 졸업생의 수강 자료를 ${E(D.made)}에 묶었습니다. 5명 미만인 칸은 보여 주지 않습니다.</p>`}</div>`;
}
document.addEventListener('click', e => { const b = e.target.closest('button,[data-co]'); if (!b || !ctx?.me || !ctx.data) return; const d = b.dataset; if (d.goco) { openFirm(d.goco); location.hash = 'career/job'; return; }
  if (d.eg) askNow(d.eg); else if (b.id === 'every') { F.all = !F.all; redraw(); } else if (b.id === 'swap') { [F.a, F.b] = [F.b, F.a]; redraw(); } else if ('col' in d) { F.col = d.col; redraw(); } else if ('own' in d) { F.own = d.own; redraw(); } else if (d.co) { F.on = F.on === +d.co ? -1 : +d.co; redraw(); } });
document.addEventListener('keydown', e => { const b = e.target.closest?.('g[data-co]'); if (b && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); F.on = F.on === +b.dataset.co ? -1 : +b.dataset.co; redraw(); } });
document.addEventListener('change', e => { const x = e.target; if (!ctx?.me) return; if (x.id === 'su') F.u = x.value; else if (x.id === 'sm') F.m = x.value; else if (x.id === 'da') F.a = x.value; else if (x.id === 'db') F.b = x.value; else return; redraw(); $('#' + x.id)?.focus({ preventScroll: true }); });
document.addEventListener('submit', e => { if (e.target.id !== 'qf') return; e.preventDefault(); const q = $('#qq').value.trim(); if (q) askNow(q, 1); });
