// 취업길라잡이. 전공 항로(선배가 걸어온 길) → 다음 과목 추천 → 선배 직장(js/firm.js) → 비교과 찾기 → 포트폴리오에 학기별로 저장
// 숫자는 모두 학교 자료를 5명 이상 묶은 것이다(tools/build.mjs). 한 사람의 기록은 로그인한 샘플 학생 것만 쓴다.
import { $, E, N, say, box, bars, josa } from './ui.js';
import * as store from './store.js';
import { can } from './people.js';
import { GC, TERM, termName, heat, pairs, lines } from './charts.js';
import { aim, flight, takeoff, trackName } from './path.js';
import { model, picks, score } from './match.js';
import { search, topics } from './find.js';
import * as firm from './firm.js';
const { ST, U, C, today, md } = globalThis.RULES;
export const NOW = 5; // 샘플 학생은 3학년 2학기(2024-2)에 맞춰 두었다
let ctx, G = {};
export const init = c => { ctx = c; };
export const enter = () => { G = {}; };
const blank = () => ({ id: 0, field: '', co: '', items: [], memo: '' }), snap = () => JSON.stringify(G.W), redraw = () => ctx.draw();
export const dirty = () => !!(ctx?.me?.role === 'stu' && G.W && (G.W.id || G.W.items.length || G.W.field || G.W.co || G.W.memo) && snap() !== G.saved);

/* 자료 고르기 */
export const fileOf = (D, who) => { const s = ST[who]; return D.course.majors.find(x => x.m === s.m) || D.course.majors.find(x => x.whole && x.dept === U[s.u].n); };
export const majorOf = (f, draw) => store.want(`major-${f.id}.json`, draw);
const wait = () => `<p class="empty">${E(store.fail('major-') || '전공 자료를 불러오는 중입니다.')}</p>`;
function start(me, D) {
  if (G.on) return; const own = me.who ? fileOf(D, me.who) : null; G = { on: 1, f: own || D.course.majors.find(m => m.dept === U[me.unit]?.n) || D.course.majors[0], own, W: blank() }; G.saved = snap();
  const mine = me.who ? store.load().plans.filter(p => p.who === me.who).sort((a, b) => a.at < b.at || a.at === b.at && a.id < b.id ? 1 : -1)[0] : null; if (mine) take(mine);
}
function take(p) { G.W = { id: p.id, field: p.field, co: p.co || '', items: p.items.map(i => ({ ...i })), memo: p.memo }; G.saved = snap(); }
export const majorPick = (D, id, cur) => { const cols = [...new Set(D.course.majors.map(m => m.col))]; return `<label class="inl">전공 <select id="${id}">${cols.map(c => `<optgroup label="${E(c)}">${D.course.majors.filter(m => m.col === c).map(m => `<option value="${m.id}" ${m.id === cur ? 'selected' : ''}>${E(m.m)} (${N(m.n)}명)</option>`).join('')}</optgroup>`).join('')}</select></label>`; };
const inPlan = n => G.W?.items.some(i => i.n === n);
const add = (n, k, t) => ctx.me.role !== 'stu' ? '' : `<button type="button" data-add="${E(n)}" data-k="${k}" data-t="${t}" aria-pressed="${inPlan(n)}" aria-label="${E(n)} ${inPlan(n) ? '빼기' : '담기'}">${inPlan(n) ? '담음' : '담기'}</button>`;
const sums = l => Math.round(l.reduce((a, b) => a + b, 0) * 10) / 10;

/* 1. 전공 항로 */
function map(me, D) {
  const M = majorOf(G.f, redraw), head = t => `<div class="bar2"><p class="head">${t}</p>${majorPick(D, 'mj', G.f.id)}</div>`; if (!M) return head('') + wait();
  const s = G.own && G.f === G.own ? D.who[me.who] : null, m = s && model(s, M, NOW), K = M.tracks.length, best = m ? m.best : -1, num = ['', '한', '두', '세', '네'], KN = D.kinds, five = [0, 1, 2, 3, 4];
  let h = head(`<b>${E(M.m)}</b> 졸업생 <strong>${N(M.n)}명</strong>이 걸어온 길입니다. ${K ? `듣는 과목에 따라 ${num[K]} 갈래로 나뉩니다.` : '갈래를 나눌 만큼 인원이 많지 않아 한 줄로 그렸습니다.'}`);
  if (s && best >= 0) h += m.like.length || m.kin[best] >= .6 ? `<p class="lead2">지금까지 들은 과목은 <b>「${E(trackName(M.tracks[best]))}」</b> 갈래와 가장 가깝습니다. ${m.like.length ? `${E(m.like.map(x => x.c).join(', '))}처럼 이 갈래 선배가 많이 듣는 과목을 들었기 때문입니다.` : '다른 갈래 선배가 많이 듣는 과목을 아직 듣지 않았기 때문입니다.'}</p>` : `<p class="lead2">아직 어느 갈래에도 뚜렷하게 가깝지 않습니다. 굳이 고르면 <b>「${E(trackName(M.tracks[best]))}」</b> 갈래와 비슷합니다.</p>`;
  if (K && M.sil < .15) h += '<p class="s">갈래끼리 겹치는 과목이 많은 전공입니다. 참고로만 보세요.</p>';
  h += `<section class="map">${flight(M, { best, me: '지금 여기' })}</section>${firm.landing(M.m, redraw)}`;
  const cum = k => sums(M.load.slice(0, NOW + 1).map(l => l[k])), mine = k => s.rows.filter(r => r[1] === k).length, f = M.job, known = sums(f.l.map(x => x[1])) + (f.rest || 0);
  const cl = D.groups.map((g, i) => ({ k: g, a: s ? s.club.filter(c => c[0] === i).length : 0, b: M.club.avg[i] })).filter((x, i) => i !== 3 && (x.a || x.b >= .3)), top = Math.max(1, ...five.flatMap(k => s ? [mine(k), cum(k)] : [])), topc = Math.max(1, ...cl.flatMap(x => [x.a, x.b]));
  h += `<div class="grid dash">${s ? box('들은 과목 수', pairs(five.map(k => ({ k: KN[k], a: mine(k), b: cum(k) })).filter(r => r.a || r.b >= .5), ['나', '선배 평균'], { unit: '과목', max: top, cap: '이수구분별 과목 수', first: '이수구분' }), 'w4', '3학년 2학기까지 견주었고, 지금 듣는 과목도 넣었습니다.') : box('들은 과목 수', bars([five.map(k => [KN[k], sums(M.load.map(l => l[k]))]).filter(x => x[1]).sort((a, b) => b[1] - a[1])], sums(five.flatMap(k => M.load.map(l => l[k]))), { unit: '과목', cap: '이수구분별 평균 과목 수' }), 'w4', '한 사람이 졸업할 때까지 들은 과목 수의 평균입니다.')}
${s ? box('참여한 비교과', cl.length ? pairs(cl, ['나', '선배 평균'], { unit: '번', max: topc, cap: '비교과 종류별 참여 횟수', first: '종류' }) : '<p class="empty">참여 기록이 없습니다.</p>', 'w4', '선배 평균은 졸업할 때까지의 횟수입니다. 심리지원은 개인 기록에서 뺍니다.') : box('참여한 비교과', bars([D.groups.map((g, i) => [g, M.club.avg[i]]).filter(x => x[1] >= .1).sort((a, b) => b[1] - a[1])], 0, { unit: '번', cap: '비교과 종류별 평균 참여 횟수', share: false }), 'w4', '한 사람이 참여한 횟수의 평균입니다.')}
${box('졸업하고 간 분야', known >= 5 ? bars([f.l, f.rest || 0], known, { cap: '진출 분야별 인원' }) : '<p class="empty">회사명이 등록된 졸업생이 5명이 안 되어 보여 줄 수 없습니다.</p>', 'w4', known >= 5 ? `2024년 2월부터 2025년 2월까지 졸업한 ${N(f.of)}명 가운데 회사명이 등록된 ${N(known)}명입니다.` : '')}</div>`;
  const all = M.items.filter(i => i.k <= 2 && i.p >= 15), l = [...all].sort((a, b) => b.p - a.p).slice(0, G.all ? 70 : 22).sort((a, b) => a.t - b.t || b.p - a.p);
  return h + `<section class="sect"><h2>과목마다 언제 듣나</h2><p>숫자는 그 학기에 들은 선배의 비율(%)입니다.${s ? ' 이름 앞에 초록 점이 있으면 내가 들은 과목입니다.' : ''}</p>${heat(l.map(i => ({ k: i.c, s: KN[i.k] + (i.z ? ', 2024년부터 들은 사람 없음' : ''), dot: m?.had.has(i.c), v: TERM.map((_, t) => (i.b.find(x => x[0] === t) || [, ''])[1]) })), TERM, { unit: '%', top: 100, show: 8, name: 250, cap: '과목별 이수 학기', first: '과목', label: (r, c, v) => `${r.k}: 선배 ${v}%가 ${c.replace('-', '학년 ')}학기에 들음` })}${!G.all && all.length > l.length ? '<button type="button" id="all">과목 더 보기</button>' : ''}</section>`;
}

/* 2. 다음 과목 */
const why = v => v.why.length ? `이 과목을 남겨 둔 선배의 ${Math.round(v.base * 100)}%가 4학년에 들었습니다. 나처럼 ${josa(v.why[0].a, '을', '를')} 들은 선배만 보면 ${Math.round(v.why[0].p * 100)}%입니다.` : `이 과목을 남겨 둔 선배의 ${Math.round(v.base * 100)}%가 4학년에 들었습니다.`;
const meter = (a, b, tip) => `<span class="mt" data-tip="${E(tip)}" tabindex="0"><i style="width:${a}%"></i><u style="left:${b}%"></u></span>`;
function next(me, D) {
  const M = majorOf(G.own, redraw); if (!M) return wait(); const s = D.who[me.who], had = new Set(s.rows.map(r => r[0])), l = picks(s, M, G.own.whole), took = new Set(s.later.map(r => r[0])), r = score(l, s.later), lib = M.lib.filter(x => !had.has(x[0])).slice(0, 6), ck = D.check, own = ck.by.find(x => x.m === M.m);
  const book = store.want('programs.json', redraw), u = book ? book.units.indexOf(U[ST[me.who].u].n) : -1, cl = book ? (book.years['2025'] || []).map(p => ({ p, n: (p[7].find(x => x[0] === u) || [])[1] || 0 })).filter(x => x.n && x.p[1] !== 3).sort((a, b) => b.n - a.n).slice(0, 7) : [];
  return `<div class="bar2"><p class="head">4학년에 들을 전공 과목 <strong>${l.length}개</strong>를 골랐습니다. ${E(M.m.replace(' 전체', ''))} 졸업생 가운데 나와 비슷하게 들어 온 선배를 보고 정했습니다.</p><button type="button" id="truth" aria-pressed="${!!G.truth}">${G.truth ? '실제 기록 가리기' : '실제 기록과 맞춰 보기'}</button></div>
${G.truth ? `<div class="truth"><p><b>추천한 ${r.top}과목 가운데 ${r.hit}과목을 실제로 들었습니다.</b> 이 학생은 2026년 2월에 졸업했고 4학년에 전공을 ${r.took}과목 들었습니다. 추천을 만들 때 이 기록은 쓰지 않았습니다.</p><p class="s">졸업생 ${N(ck.n)}명에게 같은 방법을 써 보면 추천한 과목 가운데 평균 ${ck.a}%를 실제로 들었습니다.${own ? ` ${E(M.m)}은 ${own.a}%입니다.` : ''} <a href="#stats/check">확인한 방법 보기</a></p></div>` : ''}
<ol class="rec">${l.map(v => { const a = Math.round(v.score * 100), b = Math.round(v.base * 100), y = took.has(v.c); return `<li class="${G.truth ? (y ? 'hit' : 'miss') : ''}"><div><b>${E(v.c)}</b><small>${D.kinds[v.k]}, 주로 ${termName(v.t)}</small></div>${meter(a, b, `${v.c}: 나와 비슷한 선배 ${a}%(추정), 이 과목을 남겨 둔 선배 전체 ${b}%`)}<strong>${a}%</strong>${G.truth ? `<span class="tag">${y ? '실제로 들음' : '듣지 않음'}</span>` : add(v.c, 'c', v.t)}<p>${E(why(v))}</p></li>`; }).join('')}</ol>
<p class="s">3학년까지 그 과목을 듣지 않고 남겨 둔 선배만 셌습니다. 막대는 그 가운데 나와 비슷한 선배가 4학년에 들은 비율(추정)이고, 세로선은 남겨 둔 선배 전체의 비율입니다. 2024년부터 아무도 듣지 않은 과목은 뺐습니다. 선배가 많이 들었다는 뜻이지 취업을 보장하지 않습니다. 개설 여부와 졸업 요건은 학과에서 확인하세요.</p>
<div class="grid dash more2">${box('우리 학부 학생이 많이 간 비교과', cl.length ? `<ul class="found tall">${cl.map(({ p, n }) => `<li><span><b>${E(p[0])}</b><small>${D.groups[p[1]]}, 2025년 ${+p[4].slice(4)}월</small></span><em>${N(n)}명</em>${add(p[0], 'a', half(p[4]))}</li>`).join('')}</ul>` : `<p class="empty">${book ? '5명 이상 간 비교과가 없습니다.' : '불러오는 중입니다.'}</p>`, 'w7', '4학년이 되는 2025년에 실제로 연 프로그램입니다.')}
${box('4학년에 많이 듣는 교양', lib.length ? `<ul class="found tall">${lib.map(([c, p]) => `<li><span><b>${E(c)}</b></span><em>${p}%</em>${add(c, 'c', 6)}</li>`).join('')}</ul>` : '<p class="empty">5명 이상 들은 교양이 없습니다.</p>', 'w5', `${E(M.m.replace(' 전체', ''))} 선배가 4학년에 들은 비율입니다.`)}</div>`;
}

/* 3. 선배 직장 */
const job = (me, D) => firm.firm(me, D, G, redraw, add, G.own && majorOf(G.own, redraw), majorPick(D, 'mj', G.f.id));

/* 3-1. 비교과 찾기 */
const half = m => +m.slice(4) >= 9 || +m.slice(4) <= 2 ? 7 : 6;
function club(me, D) {
  const B = store.want('programs.json', redraw); if (!B) return `<p class="empty">${E(store.fail('programs') || '비교과를 불러오는 중입니다.')}</p>`;
  const F = G.club ??= { u: me.who ? U[ST[me.who].u].n : U[me.unit]?.n || '', y: '2025', g: '', q: '' }, u = F.u ? B.units.indexOf(F.u) : -1, of = p => u < 0 ? p[5] : (p[7].find(x => x[0] === u) || [])[1] || 0, q = F.q.trim().toLowerCase();
  const l = (F.y ? B.years[F.y].map(p => [p, F.y]) : Object.entries(B.years).flatMap(([y, l]) => l.map(p => [p, y]))).filter(([p]) => (F.g === '' || p[1] === +F.g) && of(p) && (!q || (p[0] + p[2]).toLowerCase().includes(q))).sort((a, b) => of(b[0]) - of(a[0])), top = l[0] ? of(l[0][0]) : 1, sum = l.reduce((a, [p]) => a + of(p), 0), show = l.slice(0, G.more ? 80 : 14);
  const opt = (v, n, on) => `<option value="${E(v)}" ${String(v) === String(on) ? 'selected' : ''}>${E(n)}</option>`, by = D.groups.map((g, i) => [g, l.filter(([p]) => p[1] === i).reduce((a, [p]) => a + of(p), 0)]).filter(x => x[1]).sort((a, b) => b[1] - a[1]), months = [...Array(12)].map((_, m) => l.filter(([p]) => +p[4].slice(4) === m + 1).reduce((a, [p]) => a + of(p), 0));
  return `${topics(D, G, redraw, add)}<h2 class="gap">조건으로 찾기</h2><div class="line picks"><label class="f">학부<select id="cu">${opt('', '모든 학부', F.u)}${B.units.map(x => opt(x, x, F.u)).join('')}</select></label><label class="f">연도<select id="cy">${opt('', '모든 연도', F.y)}${Object.keys(B.years).sort().reverse().map(y => opt(y, y + '년', F.y)).join('')}</select></label><label class="f">종류<select id="cg">${opt('', '모든 종류', F.g)}${D.groups.map((g, i) => opt(i, g, F.g)).join('')}</select></label><form id="cqf" class="line"><label class="f">이름에 들어 있는 말<input id="cq" value="${E(F.q)}" placeholder="예: 반도체, 토익, 면접"></label><button>찾기</button></form></div>
<p class="head"><b>${E(F.u || '모든 학부')}</b> 학생이 ${F.y ? F.y + '년에' : Object.keys(B.years)[0] + '년부터'} 간 비교과 <strong>${N(l.length)}개</strong>, 참석 연인원 ${N(sum)}명</p>
${l.length ? `<div class="grid dash"><section class="box w8"><h3>많이 간 프로그램</h3><ul class="found tall">${show.map(([p, y]) => `<li><span><b>${E(p[0])}</b><small>${E(p[2].startsWith(D.groups[p[1]]) ? p[2] : `${D.groups[p[1]]}, ${p[2]}`)}, ${y}년 ${+p[4].slice(4)}월${p[6] > 1 ? `, ${p[6]}번 열림` : ''}</small><span class="pb"><i style="width:${Math.max(1, of(p) / top * 100)}%;background:${GC[p[1]]}"></i></span></span><em>${N(of(p))}명</em>${add(p[0], 'a', half(p[4]))}</li>`).join('')}</ul>${l.length > show.length && !G.more ? '<button type="button" id="more">더 보기</button>' : ''}</section>
<div class="w4 pile">${box('무엇을 하러 갔나', bars([by], sum, { cap: '종류별 참석 연인원' }), '', '한 사람이 여러 번 가면 여러 번 셉니다.')}${box('언제 갔나', lines([{ k: '', v: months }], [...Array(12)].map((_, i) => i + 1 + '월'), ['#00804a'], { w: 430, h: 210, unit: '명', cap: '달마다 참석 연인원', end: false }), '', '여러 번 연 프로그램은 처음 연 달로 셌습니다.')}</div></div>` : '<p class="empty">이 조건에 맞는 비교과가 없습니다.</p>'}
<p class="s">학교 비교과 자료를 ${E(D.made)}에 정리했습니다. 참석자가 5명 미만인 프로그램과 학부는 뺐습니다. 올해도 열리는지는 학교에 확인하세요.</p>`;
}

/* 4. 포트폴리오 */
const KIND = { c: '과목', a: '비교과', o: '직접 적음' };
function sheet(W, who, D, M, edit) {
  const s = D.who[who], S = ST[who], J = D.job.who.find(x => x.f === W.field), same = W.field && M.job.l.find(x => x[0] === W.field), mv = (i, t) => edit ? `<select data-mv="${i}" aria-label="학기 옮기기">${[6, 7].map(x => `<option value="${x}" ${x === t ? 'selected' : ''}>${TERM[x]}</option>`).join('')}</select><button type="button" data-del="${i}" aria-label="빼기">빼기</button>` : '';
  const plan = W.items.map((v, i) => ({ ...v, i })), cnt = k => W.items.filter(i => k.includes(i.k)).length;
  return `<section class="dest"><div class="me"><p>${E(S.n)}, ${E(S.m)} ${S.y}학년</p><h2 class="co-name">${E(W.co || W.field || (edit ? '어디로 갈까요?' : '분야를 아직 고르지 않음'))}</h2>${W.co ? `<p class="s">${E(firm.goal(W.co, S.m, s.rows, W.items, redraw))}</p>` : ''}${J ? `<p class="s">이 분야로 간 졸업생 ${N(J.n)}명은 취업지원 비교과에 평균 ${J.job}번 갔고${J.away ? `, ${J.away}%가 장기현장실습을 했습니다` : ', 장기현장실습을 한 사람은 5명이 안 됩니다'}.${same ? ` 그 가운데 ${E(M.m)} 졸업생은 ${same[1]}명입니다.` : ''}</p>` : ''}${edit ? `<label class="goalpick">가고 싶은 분야 <select id="fld"><option value="">골라 주세요</option>${D.fields.filter(f => !/알 수 없/.test(f)).map(f => `<option ${f === W.field ? 'selected' : ''}>${E(f)}</option>`).join('')}</select></label><p class="goalpick">${W.co ? `<button type="button" data-goal="${E(W.co)}">목표 회사 지우기</button>` : '<a class="btn" href="#career/job">선배 직장에서 목표 회사 고르기</a>'}</p>` : ''}</div>
<dl class="sum"><div><dt>들은 과목</dt><dd>${s.rows.length}</dd></div><div><dt>참여한 비교과</dt><dd>${s.club.length}</dd></div><div><dt>계획한 과목</dt><dd>${cnt('c')}</dd></div><div><dt>계획한 활동</dt><dd>${cnt('ao')}</dd></div></dl></section>
<div class="terms">${TERM.map((_, t) => { const r = s.rows.filter(x => x[2] === t), mj = r.filter(x => x[1] <= 2), ot = r.filter(x => x[1] > 2), cl = s.club.filter(c => (c[3] ?? 0) === t), p = plan.filter(x => x.t === t), gone = t <= NOW; return `<section class="${gone ? 'gone' : 'soon'} ${t === NOW ? 'nowt' : ''}"><h3>${termName(t)}${t === NOW ? ' <small>지금</small>' : ''}</h3>${mj.length ? `<h4>전공 ${mj.length}과목</h4><p class="cl">${mj.map(x => E(x[0])).join(', ')}</p>` : ''}${ot.length ? `<details><summary>교양·기초 ${ot.length}과목</summary><p class="s">${ot.map(x => E(x[0])).join(', ')}</p></details>` : ''}${cl.length ? `<details><summary>비교과 ${cl.length}번</summary><p class="s">${cl.map(c => E(c[2])).join('<br>')}</p></details>` : ''}${p.length ? `<ul>${p.map(x => `<li class="plan"><b>${E(x.n)}</b><small>${KIND[x.k]}</small>${mv(x.i, t)}</li>`).join('')}</ul>` : ''}${!r.length && !cl.length && !p.length ? `<p class="s">${gone ? '기록이 없습니다.' : '아직 계획이 없습니다.'}</p>` : ''}</section>`; }).join('')}</div>`;
}
const says = p => p?.comments?.length ? `<section class="says"><h3>교수 의견</h3><ul>${p.comments.map(c => `<li><b>${E(c.w)}</b> <small>${md(c.t)}</small><p>${E(c.x)}</p></li>`).join('')}</ul></section>` : '';
function port(me, D) {
  const M = majorOf(G.own, redraw); if (!M) return wait(); const W = G.W, mine = store.load().plans.filter(p => p.who === me.who), d = dirty(), cur = mine.find(p => p.id === W.id);
  return `${mine.length > 1 || mine.length && !W.id ? `<div class="saved"><h3>저장한 계획</h3>${mine.map(p => `<button type="button" data-plan="${p.id}" aria-pressed="${p.id === W.id}"><b>${E(p.co || p.field || '분야 미정')}</b><small>${md(p.at)} 저장${p.comments.length ? `, 의견 ${p.comments.length}` : ''}</small></button>`).join('')}</div>` : ''}
<div class="act top-act"><button type="button" class="go" id="save" ${d ? '' : 'disabled'}>${W.id ? '바뀐 내용 저장' : '포트폴리오 저장'}</button><span class="s">${d ? '저장하지 않은 내용이 있습니다.' : cur ? md(cur.at) + ' 저장했습니다.' : '과목이나 비교과를 담으면 저장할 수 있습니다.'}</span>${W.items.length ? '' : '<button type="button" id="fill">추천 과목 5개 담기</button>'}<a class="btn" href="#career/next">추천에서 더 담기</a><button type="button" id="print">인쇄</button>${W.id ? '<button type="button" id="new">새 계획</button><button type="button" class="danger" id="del">이 계획 지우기</button>' : ''}</div>${sheet(W, me.who, D, M, true)}${aiBox(me)}${says(cur)}
<div class="split even"><section class="pane"><h3>직접 적어 넣기</h3><form id="ownf" class="line"><label class="f">할 일<input id="own" maxlength="40" required placeholder="예: 전공 스터디 만들기"></label><label class="f">학기<select id="ownt">${[6, 7].map(t => `<option value="${t}">${TERM[t]}</option>`).join('')}</select></label><button>넣기</button></form></section><section class="pane"><label class="f">메모<textarea id="memo" maxlength="400" rows="4" placeholder="이 분야를 고른 이유나 궁금한 점을 적어 두세요.">${E(W.memo)}</textarea></label></section></div>`;
}
// AI 설명. 계획이 바뀌면 전에 받은 글은 숨긴다. 전공, 분야, 담은 과목과 비교과 이름만 보낸다. 이미 들은 과목은 서버가 자료에서 찾는다.
const aiAsk = me => ({ id: G.own.id, who: me.who, field: G.W.field, co: G.W.co, plan: G.W.items.filter(i => i.k !== 'o').map(i => [i.n, i.k, i.t]) });
function aiBox(me) {
  const a = G.ai?.k === JSON.stringify(aiAsk(me)) ? G.ai : {}, on = store.server?.ai;
  return `<section class="aibox"><h3>AI 설명</h3>${a.text ? `<p class="txt">${E(a.text)}</p><p class="s">비율은 프로그램이 계산했고 문장은 학교 AI가 썼습니다. 틀릴 수 있으니 과목은 학과에서 확인하세요.</p>` : on ? `<p>지금까지 들은 과목과 계획을 학교 AI가 글로 설명합니다.</p><div class="act"><button type="button" class="go" id="askai" ${a.busy ? 'disabled' : ''}>${a.busy ? 'AI가 쓰고 있습니다' : a.err ? '다시 받기' : 'AI 설명 받기'}</button><span class="s">${a.err ? E(a.err) : '전공, 분야, 회사, 과목 이름, 비율만 보냅니다. 이름과 학번, 직접 적은 내용은 보내지 않습니다.'}</span></div>` : '<p class="s">학교 AI 키가 있는 노트북에서 실행하면 이 계획을 AI가 글로 설명해 줍니다. 이 주소에서는 키를 쓸 수 없어 보여 주지 않습니다.</p>'}</section>`;
}
async function askAi(me) { const v = aiAsk(me), k = JSON.stringify(v), g = G; g.ai = { k, busy: 1 }; ctx.draw(); let a; try { a = { k, text: (await store.post('explain', v)).text }; } catch (x) { a = { k, err: x.message }; } if (g !== G || G.ai?.k !== k) return; G.ai = a; if (ctx.tab === 'port') ctx.draw(); say(a.text ? 'AI 설명을 받았습니다' : a.err); }

/* 5. 학생 포트폴리오(교원) */
const seesPlan = (p, me) => me.role === 'admin' || (me.role === 'chair' ? ST[p.who].u === me.unit : ST[p.who].cl.some(c => C[c].p === me.prof));
function folio(me, D) {
  const l = store.load().plans.filter(p => D.who[p.who] && seesPlan(p, me)), p = l.find(x => x.id === G.look) || l[0];
  if (!p) return `<div class="empty big"><p>저장된 포트폴리오가 없습니다. ${me.role === 'prof' ? '담당 과목을 듣는' : me.role === 'chair' ? '소속' : ''} 학생이 저장하면 여기에 보입니다.</p></div>`;
  const M = majorOf(fileOf(D, p.who), redraw); if (!M) return wait();
  return `<div class="saved">${l.map(x => `<button type="button" data-look="${x.id}" aria-pressed="${x === p}"><b>${E(ST[x.who].n)}</b> ${E(ST[x.who].m)}<small>${E(x.co || x.field || '분야 미정')}, ${md(x.at)} 저장</small></button>`).join('')}</div>${sheet(p, p.who, D, M, false)}${p.memo ? `<section class="says"><h3>학생 메모</h3><p>${E(p.memo)}</p></section>` : ''}${says(p)}<form id="cf" data-id="${p.id}"><label class="f">의견 남기기<input id="ct" maxlength="200" required placeholder="학생 포트폴리오에 함께 보입니다"></label><button class="go">의견 남기기</button></form>`;
}

const tabsOf = me => me.role === 'stu' ? [['map', '내 항로'], ['next', '다음 과목'], ['job', '선배 직장'], ['club', '과목·비교과 찾기'], ['port', '내 포트폴리오']] : [['map', '전공 항로'], ['job', '선배 직장'], ['club', '과목·비교과 찾기'], ...(can(me, '학생 포트폴리오 보기') ? [['folio', '학생 포트폴리오']] : [])];
export function view(me, t, D) {
  start(me, D); const tabs = tabsOf(me), n = G.W.items.length; if (!tabs.some(x => x[0] === t)) t = tabs[0][0];
  return `<div class="page"><header class="top"><h1>취업길라잡이</h1><nav class="tabs" aria-label="취업길라잡이 화면">${tabs.map(([k, x]) => `<a href="#career/${k}" ${k === t ? 'aria-current="page"' : ''}>${x}${k === 'port' && n ? ` ${n}` : ''}</a>`).join('')}</nav></header>${{ map, next, job, port, folio, club }[t](me, D)}</div>`;
}
export const after = (me, t, D) => { if ((t || 'map') !== 'map' || !D || !document.querySelector('.flight .here')) return; aim(); if (!G.flown) { G.flown = 1; takeoff(); } };
const put = (n, k, t) => { const i = G.W.items.findIndex(x => x.n === n); if (i >= 0) G.W.items.splice(i, 1); else G.W.items.push({ n: n.slice(0, 120), k, t }); return i < 0; };
document.addEventListener('click', e => {
  const b = e.target.closest('button'), me = ctx?.me, D = ctx?.data; if (!b || !me || !D || !G.on) return; const d = b.dataset, W = G.W, stu = me.role === 'stu';
  if ('goal' in d && stu) { const on = W.co !== d.goal, f = store.want('firms.json')?.l.find(x => x.c === d.goal)?.f; W.co = on ? d.goal : ''; if (on && f && !/알 수 없/.test(f)) W.field = f; say(on ? '포트폴리오의 목표 회사로 정했습니다' : '목표 회사를 지웠습니다'); }
  else if (d.land) { G.job = { q: '', f: '', role: -1, scope: 'm', co: d.land }; return ctx.go('career', 'job'); }
  else if (firm.act(b, G)) { const k = ['firm', 'scope', 'ff', 'role'].find(k => k in d); ctx.draw(); if (k) document.querySelector(`[data-${k}="${CSS.escape(d[k])}"]`)?.focus({ preventScroll: true }); if (k === 'firm') firm.reveal(); return; }
  else if (d.add && stu) say(put(d.add, d.k, +d.t) ? '포트폴리오에 담았습니다' : '포트폴리오에서 뺐습니다');
  else if (b.id === 'all') G.all = 1; else if (b.id === 'more') G.more = 1; else if (b.id === 'truth') G.truth = !G.truth;
  else if (b.id === 'fill' && stu) { const M = majorOf(G.own); if (!M) return; for (const v of picks(D.who[me.who], M, G.own.whole).slice(0, 5)) if (!inPlan(v.c)) put(v.c, 'c', v.t); }
  else if ('del' in d) W.items.splice(+d.del, 1);
  else if (d.plan) { if (+d.plan === W.id && !dirty()) return; if (dirty() && !confirm('저장하지 않은 내용이 있습니다. 다른 계획을 열까요?')) return; const p = store.load().plans.find(x => x.id === +d.plan); if (p) take(p); }
  else if (d.look) G.look = +d.look;
  else if (b.id === 'new') { if (dirty() && !confirm('저장하지 않은 내용이 있습니다. 새 계획을 만들까요?')) return; G.W = blank(); G.saved = snap(); }
  else if (b.id === 'save') { try { W.id = store.change(s => { const v = { ...structuredClone(W), who: me.who, at: today() }, old = s.plans.find(p => p.id === W.id && p.who === me.who); if (old) return Object.assign(old, v, { id: old.id }).id; v.id = s.nextPlan++; v.comments = []; s.plans.push(v); return v.id; }); G.saved = snap(); say('포트폴리오를 저장했습니다'); } catch (x) { return say(x.message); } }
  else if (b.id === 'del') { if (!confirm('이 계획을 지울까요? 되돌릴 수 없습니다.')) return; store.change(s => { s.plans = s.plans.filter(p => !(p.id === W.id && p.who === me.who)); }); G = {}; }
  else if (b.id === 'askai' && stu) return void askAi(me);
  else if (b.id === 'print') return print();
  else if (d.topic) { G.topic = G.topic === d.topic ? '' : d.topic; G.found = null; }
  else return; ctx.draw();
});
document.addEventListener('change', e => { const x = e.target, W = G.W, D = ctx?.data; if (!ctx?.me || !G.on) return;
  if (x.id === 'mj') { G.f = D.course.majors.find(m => m.id === x.value); G.all = 0; if (G.job) G.job = { ...G.job, scope: '', co: '', q: '', f: '', typed: null }; } else if (x.id === 'fld') W.field = x.value; else if (['cu', 'cy', 'cg'].includes(x.id)) { G.club[{ cu: 'u', cy: 'y', cg: 'g' }[x.id]] = x.value; G.more = 0; } else if (x.dataset.mv) W.items[+x.dataset.mv].t = +x.value; else return; const id = x.id; ctx.draw(); if (id) $('#' + id)?.focus({ preventScroll: true }); });
document.addEventListener('input', e => { if (e.target.id === 'memo' && G.W) { G.W.memo = e.target.value; const s = $('#save'); if (s) s.disabled = !dirty(); } });
document.addEventListener('submit', e => { const f = e.target, me = ctx?.me; if (!me || !G.on || !['ownf', 'cqf', 'cf', 'tf', 'fqf', 'wf'].includes(f.id)) return; e.preventDefault();
  if (f.id === 'ownf') { const n = $('#own').value.trim(); if (!n) return; if (!inPlan(n)) put(n, 'o', +$('#ownt').value); ctx.draw(); $('#own')?.focus({ preventScroll: true }); }
  else if (f.id === 'cqf') { G.club.q = $('#cq').value; G.more = 0; ctx.draw(); $('#cq')?.focus({ preventScroll: true }); }
  else if (f.id === 'fqf') { firm.find($('#fq').value, G); ctx.draw(); $('#fq')?.focus({ preventScroll: true }); }
  else if (f.id === 'wf') { const q = $('#wq').value.trim(); if (q) firm.work(q, G, redraw); }
  else if (f.id === 'tf') { const q = $('#tq').value.trim(); if (q) search(q, G, redraw); }
  else { const x = $('#ct').value.trim(); if (!x) return; try { store.change(s => { const p = s.plans.find(p => p.id === +f.dataset.id); if (!p) throw new Error('학생이 지운 포트폴리오입니다'); p.comments.push({ w: me.name + (me.role === 'admin' ? '' : ' 교수'), t: today(), x }); }); } catch (y) { return say(y.message); } ctx.draw(); say('의견을 남겼습니다'); } });
