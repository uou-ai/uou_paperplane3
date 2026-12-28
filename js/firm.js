// 선배 직장. 회사마다 어느 전공에서 몇 명이 갔고, 그 선배들이 무엇을 듣고 어떤 비교과에 갔는지 보여 준다(data/firms.json, tools/firms.mjs).
// 학교 자료에는 회사 이름만 있고 맡은 일(직무)은 없다. 사람에게 직무를 붙이지 않고, 과목을 「하는 일」로 나눈 표(data/roles.json)로 전공마다 다른 점을 보여 준다.
import { $, E, N, PLANE, josa } from './ui.js';
import * as store from './store.js';
import { TC } from './charts.js';
import { aim, firmOf } from './match.js';
const { ST } = globalThis.RULES, short = m => m.replace(/전공$/, ''), who = (n, a) => n == null ? N(a) + '명 이상' : N(n) + '명', half = t => 6 + t % 2; // 1학기 과목은 4학년 1학기, 2학기 과목은 4학년 2학기 계획에 넣는다
const flap = v => `<span class="flap" aria-hidden="true">${[...String(v)].map(d => `<i>${d}</i>`).join('')}</span>`, J = G => G.job ??= { q: '', f: '', role: -1 }, tail = (w, a, b) => josa(w, a, b).slice(w.length);
// 비교과 세부 종류는 학교가 붙인 이름이라 무엇인지 알기 어렵다. 그 종류로 많이 열린 것을 함께 적는다.
const HINT = { 실전준비: '채용설명회, 멘토 프로그램', 역량개발: '면접·자기소개서 특강', 진로설계: '취업캠프, 현장실습 준비', 학습역량향상: '스터디그룹, 글쓰기 특강', 기초학습역량증진: '학습검사, 멘토링', 미래실천역량강화: '공모전, 협업 프로젝트', '학습법 향상': '학습법 세미나', 진로교육: '초청 강연', 진로경험: '학생공헌단, 교류' };
const meter = (n, p, q) => `<span class="mt" tabindex="0" data-tip="${E(`${n}: 이 회사로 간 선배 ${p}%, 같은 전공 다른 졸업생 ${q == null ? '5명 미만' : q + '%'}`)}"><i style="width:${p}%"></i>${q == null ? '' : `<u style="left:${Math.min(99.2, q)}%"></u>`}</span>`;
const row = (n, p, q, hot, end, sub) => `<li><b>${hot ? `<mark>${E(n)}</mark>` : E(n)}${sub ? `<small>${E(sub)}</small>` : ''}</b>${meter(n, p, q)}<strong>${p}%</strong>${end || ''}</li>`;
export const firmsOf = (F, m) => F.l.map(x => ({ x, c: x.m.find(v => v.m === m) })).filter(v => v.c).sort((a, b) => b.c.a - a.c.a || b.x.n - a.x.n);

// 항로 그림 아래에 붙이는 줄: 이 전공 선배가 5명 이상 간 회사
export function landing(m, redraw) {
  const F = store.want('firms.json', redraw), all = F?.by[m]; if (!all) return ''; const l = firmsOf(F, m);
  return `<div class="land"><h3>졸업하고 간 회사</h3>${l.length ? `<ul>${l.map(({ x, c }) => `<li><button type="button" data-land="${E(x.c)}"><b>${E(x.c)}</b><small>${who(c.n, c.a)}</small></button></li>`).join('')}</ul>` : ''}<p class="s">회사명이 등록된 ${N(all[0])}명은 ${N(all[1])}곳으로 갔습니다. ${l.length ? '5명 이상 간 곳만 이름을 보여 줍니다.' : '한 회사에 5명 이상 간 곳이 없어 이름은 보여 주지 않습니다.'} <a href="#career/job">선배 직장 보기</a></p></div>`;
}

let asked = ''; export const open = c => { asked = c; }; // 통계에서 회사를 눌러 넘어올 때
export function firm(me, D, G, redraw, add, M, pick) {
  const F = store.want('firms.json', redraw), R = store.want('roles.json', redraw); if (!F || !R) return `<p class="empty">${E(store.fail('firms') || store.fail('roles') || '직장 자료를 불러오는 중입니다.')}</p>`;
  const j = J(G); if (asked) { Object.assign(j, { co: asked, q: '', f: '', scope: '', typed: null }); asked = ''; }
  const m = G.f.m, col = F.col[m] || '', of = { m: x => x.m.find(v => v.m === m), u: x => { const u = x.u.find(v => v[0] === col); return u && { n: u[1], a: u[2] }; }, all: x => x }, name = { m, u: col, all: '학교 전체' };
  const list = k => F.l.map(x => ({ x, v: of[k](x) })).filter(y => y.v).sort((a, b) => b.v.a - a.v.a || b.x.n - a.x.n), L = { m: list('m'), u: list('u'), all: list('all') }, scope = j.q || j.f ? 'all' : L[j.scope]?.length ? j.scope : L.m.length ? 'm' : L.u.length > 1 ? 'u' : 'all', sum = scope === 'all' ? [F.reg, F.kinds] : F.by[name[scope]];
  const q = j.q.trim().toLowerCase(), show = L[scope].filter(({ x }) => (!q || x.c.toLowerCase().includes(q)) && (!j.f || x.f === j.f)), fam = scope !== 'all' || j.f ? [] : q ? F.g.filter(x => x.c.toLowerCase().includes(q) || new RegExp(x.re, 'i').test(q)) : F.g, first = scope === 'all' && !q && !j.f ? [...show].sort((a, b) => b.x.m.length - a.x.m.length || b.x.n - a.x.n) : show, cur = firmOf(F, j.co) || first[0]?.x || fam[0], cut = scope === 'all' && !j.more && show.length > 24 ? show.slice(0, 24) : show;
  const fields = [...new Set(F.l.map(x => x.f))].map(f => [f, F.l.filter(x => x.f === f).length]).sort((a, b) => /알 수 없/.test(a[0]) - /알 수 없/.test(b[0]) || b[1] - a[1]), gate = (x, v) => `<li><button type="button" data-firm="${E(x.c)}" aria-pressed="${x === cur}"><b>${E(x.c)}</b><small>${E(x.f)}</small>${flap(v.a)}<em>${v.n == null ? '명 이상' : '명'}</em></button></li>`;
  return `<div class="bar2"><p class="head">${sum ? `<b>${E(name[scope])}</b> 졸업생 <strong>${N(sum[0])}명</strong>이 회사 ${N(sum[1])}곳으로 갔습니다.` : `<b>${E(name[scope])}</b> 졸업생이 간 회사입니다.`}</p>${pick}</div>
<div class="bar2 seek"><div class="pickrow" role="group" aria-label="누가 간 회사인지 고르기">${Object.keys(L).filter(k => k === 'all' || name[k] && L[k].length).map(k => `<button type="button" data-scope="${k}" aria-pressed="${k === scope}">${E(name[k])} <small>${L[k].length}곳</small></button>`).join('')}</div><form id="fqf" class="line"><label class="f"><span class="hide">회사 이름</span><input id="fq" value="${E(j.q)}" placeholder="회사 이름 찾기" autocomplete="off"></label><button>찾기</button></form></div>
<section class="gates"><header><h2>${PLANE}선배가 도착한 곳</h2><p>${scope === 'all' ? `5명 이상 간 회사는 ${F.l.length}곳입니다.` : `이 가운데 5명 이상 간 회사는 ${L[scope].length}곳입니다.`} 회사를 누르면 선배들이 무엇을 준비했는지 나옵니다.</p></header>${scope === 'all' ? `<div class="pickrow" role="group" aria-label="분야 고르기"><button type="button" data-ff="" aria-pressed="${!j.f}">모든 분야</button>${fields.map(([f, n]) => `<button type="button" data-ff="${E(f)}" aria-pressed="${f === j.f}">${E(f)} ${n}</button>`).join('')}</div>` : ''}
${show.length ? `<ul class="${show.length < 4 ? 'few' : ''}">${cut.map(({ x, v }) => gate(x, v)).join('')}</ul>${cut.length < show.length ? `<button type="button" id="fmore">${show.length - cut.length}곳 더 보기</button>` : ''}` : `<p class="none">${q ? `「${E(j.q)}」${tail(j.q, '은', '는')} 5명 이상 간 회사 목록에 없습니다. 5명이 안 되면 누구인지 짐작될 수 있어 이름과 인원을 보여 주지 않습니다.${fam.length ? ' 대신 계열사를 묶어서 볼 수 있습니다.' : ''}` : '이 분야에는 5명 이상 간 회사가 없습니다.'}</p>`}
${fam.length ? `<h3>계열사를 묶어 보기</h3><ul class="${fam.length < 4 ? 'few' : ''}">${fam.map(x => gate(x, x)).join('')}</ul>` : ''}</section>
${cur ? detail(cur, me, D, G, F, R, j, add, M) : ''}
<p class="s">2024년 2월부터 2025년 2월까지 졸업하고 학교에 회사명이 등록된 ${N(F.reg)}명의 기록입니다. 취업률이 아닙니다. 인원이 적은 곳은 우연히 많아 보일 수 있고, 그 과목을 듣거나 비교과에 가서 취업했다는 뜻은 아닙니다. 과목을 하는 일로 나눈 표는 학교 AI가 과목 이름을 보고 만들었습니다.</p>`;
}

function detail(x, me, D, G, F, R, j, add, M) {
  const s = me.role === 'stu' && D.who[me.who], stu = !!s, had = stu ? new Set(s.rows.map(r => r[0])) : null, my = stu ? ST[me.who].m : '', gone = new Set((M?.items || []).filter(i => i.z).map(i => i.c)), color = new Map(x.m.map((g, i) => [g.m, TC[i % TC.length]])), L = [...x.m].sort((a, b) => (b.m === my) - (a.m === my)), T = j.typed?.co === x.c ? j.typed : null, typed = T?.c && new Set(T.c), role = typed ? -1 : j.role, want = typed || (R.list[role] ? new Set(R.list[role].c) : null), word = typed ? T.q : R.list[role]?.k || '', one = L.length === 1, no = stu ? '' : ' no';
  const people = one && x.n && x.n === L[0].n ? `선배 ${N(x.n)}명이 모두 ${L[0].m}입니다.` : `선배 ${who(x.n, x.a)}. ${L.length ? L.map(g => `${short(g.m)} ${who(g.n, g.a)}`).join(', ') + (x.rest ? `, 다른 전공 ${N(x.rest)}명` : '') : x.u.length ? `단과대학으로 묶으면 ${x.u.map(u => `${u[0]} ${who(u[1], u[2])}`).join(', ')}` : '여러 전공에서 조금씩 갔습니다'}`;
  const top = `<header class="firm" id="firm"><div><h2 class="co-name">${E(x.c)}</h2><p>${/알 수 없/.test(x.f) ? '' : `${E(x.f)}. `}${E(people)}</p></div>${stu && x.n ? `<button type="button" class="${G.W.co === x.c ? '' : 'go'}" data-goal="${E(x.c)}" aria-pressed="${G.W.co === x.c}">${G.W.co === x.c ? '목표로 정함' : '이 회사를 목표로 정하기'}</button>` : ''}</header>`;
  /* 나와 견주기 */
  const A = stu ? aim(F, x.c, my, had, new Set(G.W.items.map(i => i.n))) : null, left = A?.g ? A.base.filter(c => !had.has(c[0]) && !gone.has(c[0])).sort((a, b) => b[3] - a[3]) : [];
  const mine = !stu ? '' : A?.g ? `<section class="note mine2"><p><b>이 회사로 간 우리 전공 선배가 절반 넘게 들은 과목 ${A.base.length}개 가운데 ${A.did}개를 나도 들었습니다.</b> ${left.length ? `아직 듣지 않은 과목은 ${left.length}개입니다.` : ''}</p>${left.length ? `<ul>${left.slice(0, 8).map(c => `<li>${E(c[0])} <small>${c[3]}%</small>${add(c[0], 'c', half(c[2]))}</li>`).join('')}</ul>` : ''}</section>` : `<p class="note">${E(my)}에서 이 회사로 간 선배는 5명이 안 되어 따로 보여 주지 않습니다. ${L.length ? '아래는 다른 전공 선배의 기록입니다.' : ''}</p>`;
  /* 하는 일마다 가까운 과목을 평균 몇 과목 들었나 */
  const val = (g, i, k = 1) => g.w.find(w => w[0] === i)?.[k] ?? null, rows = [...new Set(L.flatMap(g => g.w.map(w => w[0])))].map(i => ({ i, k: R.list[i].k, top: Math.max(...L.map(g => val(g, i) || 0)) })).filter(r => r.top >= .9).sort((a, b) => b.top - a.top).slice(0, 6), count = i => R.list[i].c.filter(c => had.has(c)).length, max = Math.max(...rows.map(r => r.top), ...(stu ? rows.map(r => count(r.i)) : []), 1);
  const cols = [...L.map(g => ({ h: one ? '이 회사로 간 선배' : short(g.m), n: who(g.n, g.a), c: color.get(g.m), v: i => val(g, i) })), ...(one ? [{ h: '같은 전공 다른 졸업생', n: N(L[0].of) + '명', c: '#9aa39e', v: i => val(L[0], i, 2) }] : []), ...(stu ? [{ h: '나', n: '지금까지', c: '#1a1a1a', v: count }] : [])];
  const grid = !rows.length ? '' : `<section class="works"><h3>${one ? '어떤 일과 가까운 과목을 들었나' : '같은 회사, 전공마다 다른 준비'}</h3><p class="s">학교 자료에는 회사 이름만 있고 맡은 일(직무)은 없습니다. 대신 선배들이 들은 전공 과목을 하는 일로 나눠, 한 사람이 평균 몇 과목 들었는지 셌습니다. 하는 일을 누르면 아래에 그 일과 가까운 과목만 나옵니다.</p>
<div class="scroll"><table class="wtb"><thead><tr><th>하는 일</th>${cols.map(c => `<th><i style="background:${c.c}"></i>${E(c.h)} <small>${c.n}</small></th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr class="${r.i === role ? 'on' : ''}"><th><button type="button" data-role="${r.i}" aria-pressed="${r.i === role}">${E(r.k)}</button></th>${cols.map(c => { const v = c.v(r.i); return `<td>${v ? `<i style="width:calc((100% - 44px)*${(v / max).toFixed(3)});background:${c.c}"></i><b>${v}</b>` : `<small>${v === 0 ? '없음' : '거의 없음'}</small>`}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div>
${store.server?.ai ? `<form id="wf" class="line"><label class="f">하고 싶은 일을 직접 적기<input id="wq" maxlength="80" value="${E(T?.q || '')}" placeholder="예: 자율주행 부품을 시험하는 일" autocomplete="off"></label><button class="go" ${T?.busy ? 'disabled' : ''}>${T?.busy ? '찾는 중' : '가까운 과목 찾기'}</button></form>${T?.err ? `<p class="bad">${E(T.err)}</p>` : ''}` : ''}</section>`;
  /* 현장실습과 비교과 */
  const does = a => [['장기현장실습', ...a.away], ['복수·부전공', ...a.dbl], ...a.kind.map(([k, n, ...v]) => [`${D.groups[k]} ${n}`, ...v, HINT[n]])].filter(r => r[1] != null).map(([n, p, q, hot, sub]) => row(n, p, q, hot, '', sub)).join('');
  const often = a => { const l = a.v.filter(v => v[0] < 2 && v[1] != null && v[2] != null).sort((p, q) => q[0] - p[0]); return l.length ? `<p class="s">한 사람이 간 횟수 평균: ${l.map(([k, p, q]) => `${D.groups[k]} ${p}번(다른 졸업생 ${q}번)`).join(', ')}</p>` : ''; };
  const act = a => { const l = does(a), v = often(a); return `<h4>현장실습과 비교과</h4>${l ? `<ul class="cs no">${l}</ul>` : v ? '' : '<p class="s">5명 이상이 함께 한 활동이 없습니다.</p>'}${v}`; }, club = a => `<h4>여럿이 함께 간 비교과</h4><ul class="cs${no}">${a.top.map(([n, p, q, hot]) => row(n, p, q, hot, stu ? add(n, 'a', 6) : '')).join('')}</ul>`;
  const wider = m => F.club[m] ? `<h4>취업한 ${E(short(m))} 선배가 많이 간 비교과</h4><p class="s">이 회사 선배만으로는 5명이 함께 간 비교과가 없어, 회사명이 등록된 ${E(m)} 졸업생 ${N(F.by[m][0])}명으로 넓혔습니다.</p><ul class="cs nomt${no}">${F.club[m].slice(0, 5).map(([n, p]) => `<li><b>${E(n)}</b><strong>${p}%</strong>${stu ? add(n, 'a', 6) : ''}</li>`).join('')}</ul>` : '';
  const crew = g => { const l = want ? g.c.filter(c => want.has(c[0])).sort((a, b) => b[3] - a[3]) : g.c, cap = want || j.long ? 60 : one ? 12 : 7; return `<section class="crew" style="--c:${color.get(g.m)}"><h3>${E(g.m)} <b>${who(g.n, g.a)}</b>${g.m === my ? ' <span class="chip">내 전공</span>' : ''}</h3><div class="half"><div><h4>${want ? `「${E(word)}」${tail(word, '과', '와')} 가까운 과목` : '들은 전공 과목'}</h4>${l.length ? `<ul class="cs${no}">${l.slice(0, cap).map(([n, , t, p, q, hot]) => row(n, p, q, hot, !stu ? '' : had.has(n) ? '<span class="tag">들음</span>' : gone.has(n) ? '<small>지금은 없음</small>' : add(n, 'c', half(t)))).join('')}</ul>${l.length > cap ? '<button type="button" id="flong">과목 더 보기</button>' : ''}` : `<p class="empty">${want ? '이 일과 가까운 과목을 5명 이상이 함께 듣지 않았습니다.' : '5명 이상이 함께 들은 전공 과목이 없습니다.'}</p>`}</div><div>${act(g)}${g.top.length ? club(g) : one ? wider(g.m) : ''}</div></div></section>`; };
  const all = one || !does(x.all) && !x.all.top.length ? '' : `<section class="crew every"><h3>${L.length ? '전공을 모두 합쳐 보면' : '선배들이 함께 한 일'} <b>${who(x.n, x.a)}</b></h3><div class="half"><div>${act(x.all)}</div><div>${x.all.top.length ? club(x.all) : '<h4>여럿이 함께 간 비교과</h4><p class="s">같은 비교과에 5명 이상이 함께 간 기록은 없습니다.</p>'}</div></div></section>`;
  return `${top}${mine}${grid}${L.length || all ? '<p class="s key2">막대는 이 회사로 간 선배의 비율이고, 검은 눈금은 같은 전공 다른 졸업생의 비율입니다. <mark>노란 칠</mark>은 눈에 띄게 많은 것입니다.</p>' : ''}${all}${L.length ? `<div class="crews ${one ? 'one' : ''}">${L.map(crew).join('')}</div>` : '<p class="empty">전공마다 5명이 안 되어 들은 과목은 보여 주지 않습니다.</p>'}`;
}

// 포트폴리오에 적는 한 줄: 목표로 정한 회사로 간 같은 전공 선배와 내 기록을 견준다
export function goal(co, m, rows, plan, redraw) {
  const F = store.want('firms.json', redraw), a = F && aim(F, co, m, new Set(rows.map(r => r[0])), new Set(plan.map(i => i.n))); if (!a) return ''; if (!a.g) return `선배 ${N(a.x.n)}명이 간 회사입니다. ${m}에서 간 선배는 5명이 안 됩니다.`;
  return `이 회사로 간 ${m} 선배 ${who(a.g.n, a.g.a)}이 절반 넘게 들은 과목 ${a.base.length}개 가운데 ${a.did}개를 들었고 ${a.will}개를 계획에 넣었습니다.${a.left.length ? ` 남은 과목은 ${a.left.slice(0, 4).map(c => c[0]).join(', ')}${a.left.length > 4 ? ' 등' : ''}입니다.` : ''}`;
}

/* 누르기와 적기. 처리했으면 true. 취업길라잡이(js/career.js)가 부른다 */
export function act(b, G) {
  const d = b.dataset, j = J(G);
  if ('firm' in d) { j.co = d.firm; j.typed = null; j.long = 0; } else if (d.scope) { j.scope = d.scope; j.q = j.f = j.co = ''; j.typed = null; } else if ('ff' in d) { j.f = d.ff; j.scope = 'all'; j.co = ''; } else if (d.role) { j.role = +d.role === j.role && !j.typed ? -1 : +d.role; j.typed = null; } else if (b.id === 'fmore') j.more = 1; else if (b.id === 'flong') j.long = 1; else return false;
  return true;
}
// 회사를 고른 뒤 설명이 화면 아래로 밀려 있으면 보이게 올린다
export const reveal = () => { const h = $('#firm'); if (h && h.getBoundingClientRect().top > innerHeight * .72) h.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth', block: 'start' }); };
export function find(q, G) { const j = J(G); j.q = q.trim(); j.f = j.co = ''; j.typed = null; if (!j.q) j.scope = ''; }
export async function work(q, G, redraw) {
  const j = J(G), co = $('#firm h2')?.textContent || '', at = j.typed = { q, co, busy: 1 }; j.role = -1; redraw(); let v; try { v = { q, co, c: (await store.post('work', { q, c: co })).c }; if (!v.c.length) v = { q, co, err: '이 회사로 간 선배들이 들은 과목 가운데 뜻이 가까운 것이 없습니다. 다른 말로 적어 보세요.' }; } catch (e) { v = { q, co, err: e.message }; }
  if (j.typed !== at) return; j.typed = v; redraw();
}
