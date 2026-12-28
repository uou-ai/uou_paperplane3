// 결시신고. 학생은 신고와 진행 상황, 교직원은 자기 차례의 신고, 관리자는 모든 단계를 본다.
import { $, E, say, pop } from './ui.js';
import * as store from './store.js';
import { can, chain } from './people.js';
const { P, R, C, U, ST, DW, PR, RO, SG, dt, today, gap, md, path, timing, isLate, seed, slots, now, state, follow, LATE, BOTH, TYPES, skips, sits } = globalThis.RULES, RL = globalThis.RULES;
let ctx, S = {};
export const init = c => { ctx = c; };
const blank = who => { const d = seed().draft; return who === 'k1' ? d : { ...d, why: '', doc: '' }; }; // 첫 학생(발표용 계정)은 예시를 채워 둔다
export const enter = p => { S = { sel: 0, lp: '', q: 'todo', draft: p.role === 'stu' ? blank(p.who) : null, why: '' }; };
// 시간표에서 수업 하나를 눌렀을 때: 다음에 오는 그 요일로, 그 과목만 고른 신고를 시작한다.
export function start(c, wd) { const me = ctx.me; if (!S.q) enter(me); const d = dt(today()); d.setDate(d.getDate() + ((wd + 7 - d.getDay()) % 7 || 7)); const day = RL.iso(d); S.draft = { ...blank(''), type: '결석', from: day, to: day, off: ST[me.who].cl.filter(x => x !== c && slots(x, day, day).length) }; }

const LAW = 'https://rule.ulsan.ac.kr/lmxsrv/law/lawFullContent.do?SEQ=';
const LAWS = [['학사운영 규정 제35조', '결석·결시신고의 사유, 증빙, 승인 절차', LAW + '121&SEQ_HISTORY=3538#c035000000'], ['학칙 제33조', '시험을 볼 수 없으면 시험 시작 전에 신고', LAW + '19&SEQ_HISTORY=3525#c033000000'], ['학사운영 규정 제34조', '수업시간의 3분의 1을 넘게 빠지면 시험을 볼 수 없음', LAW + '121&SEQ_HISTORY=3538#c034000000']];
const laws = () => `<section class="laws"><h3>규정 근거</h3><ul>${LAWS.map(([n, d, u]) => `<li><a href="${u}" target="_blank" rel="noopener">${n}</a><span>${d}</span></li>`).join('')}</ul></section>`;

const unit = me => me.role === 'admin' ? '' : me.unit;
const isMine = (a, me) => me.role === 'admin' ? !a.hold && !!now(a) : RL.mine(a, me.role, me.prof, unit(me), me.sign);
const toMark = (a, me) => follow(a).filter(c => me.role === 'admin' || me.role === 'prof' && C[c.c].p === me.prof);
// 볼 수 있는 신고: 학생은 자기 것, 교수는 담당 과목, 학사관리팀은 조기취업, 그 밖의 직원은 자기 학과(단과대학) 학생
const sees = (a, me) => me.role === 'admin' || (me.role === 'stu' ? a.who === me.who : me.role === 'prof' ? a.cs.some(c => C[c.c].p === me.prof) : me.role === 'acad' ? path(a).includes('acad') : RL.under(a.who, me.role, me.unit));
export const count = me => { const l = store.load().apps; return me.role === 'stu' ? l.filter(a => a.who === me.who && (a.hold || RL.unread([a], me.who).length || RL.told([a], me.who).length)).length : l.filter(a => isMine(a, me) || toMark(a, me).length).length; };
// 아직 확인하지 않은 알림. 학생에게는 반려·보완 요청·최종 승인·시험 안내, 승인자에게는 자기 차례가 된 신고(새것부터). 어느 메뉴에 있든 화면 맨 위에 보여 준다.
export const news = me => me.role === 'stu' ? (RL.unread(store.load().apps, me.who).length ? ['반려', '신고가 반려되었습니다. 화면 위 알림에서 사유를 확인하세요'] : ['새 소식', '신고에 새 소식이 있습니다. 화면 위 알림에서 확인하세요']) : ['할 일', '처리할 신고가 들어왔습니다. 화면 위 알림에서 확인하세요'];
export const unread = me => { const s = store.load().apps; return me.role === 'stu' ? [...RL.unread(s, me.who), ...RL.told(s, me.who)] : me.role === 'admin' ? [] : [...RL.asks(s, me.role, me.prof, unit(me), me.sign), ...(me.role === 'prof' ? RL.marks(s, me.prof) : [])].sort((x, y) => y.a.id - x.a.id); };
const notice = (a, cls, name, title, text) => `<section class="notice ${cls}" aria-label="${name} 알림"><div><b>${title}</b><p>${text}</p></div><button type="button" data-notice="${a.id}">확인하기</button></section>`;
export const banner = me => { const l = unread(me), max = 3;
  if (me.role === 'stu') return l.map(({ a, l }) => /(^| )반려$/.test(l.x) ? notice(a, '', '반려', `${a.id}번 ${a.type} 신고: ${E(l.x)}되었습니다`, `${E(l.w)}, ${md(l.t)} · 사유: ${E(l.y)}`) : notice(a, 'ask', '신고 소식', `${a.id}번 ${a.type} 신고: ${l.x === '학장 결재' ? '최종 승인되었습니다' : /요청$/.test(l.x) ? '보완 요청을 받았습니다' : E(l.x) + '가 왔습니다'}`, `${E(l.w)}, ${md(l.t)}${l.y ? ' · 사유: ' + E(l.y) : ''}`)).join('');
  return l.slice(0, max).map(({ a, l, cs, mk }) => mk ? notice(a, 'ask', '시험 안내', `${E(ST[a.who].n)} 학생의 결시가 최종 승인되었습니다`, `${a.id}번 · ${cs.map(c => E(C[c.c].n)).join(', ')} · 별도 시험이나 과제를 정해 주세요`) : notice(a, 'ask', '승인 요청', `${E(ST[a.who].n)} 학생의 ${a.type} 신고: ${state(a)}입니다`, `${a.id}번, ${md(l.t)} ${E(l.w)} ${E(l.x)}${cs.length ? ' · ' + cs.map(c => E(C[c.c].n)).join(', ') : ''} · ${E(R[a.r].short)}`)).join('') + (l.length > max ? `<p class="more s">알림이 ${l.length - max}건 더 있습니다. 「결석결시신고」의 내 차례에서 볼 수 있습니다.</p>` : ''); };

const chip = a => { const s = state(a); return `<span class="chip ${a.dead ? 'no' : a.hold ? 'hold' : now(a) ? 'run' : 'ok'}">${s}</span>`; };
const span = a => `${md(a.from)}${a.to !== a.from ? ' ~ ' + md(a.to) : ''}`;
function track(a) {
  const p = path(a), draft = typeof a.id !== 'number', st = ['신고', ...p.map(x => RO[x]), '결과'], at = draft ? 0 : a.dead ? st.length - 1 : a.st + 1;
  return `<ol class="fly">${st.map((n, i) => `<li class="${i < at || i === at && !now(a) && !draft && !a.dead ? 'on' : ''} ${i === at && (now(a) || draft) ? 'now' : ''} ${a.dead && i === at ? 'no' : ''}" ${i === at ? 'aria-current="step"' : ''}><b>${n}</b><small>${i === 0 ? (draft ? '작성 중' : md(a.at)) : n === RO.prof ? `${a.cs.filter(c => c.s !== 'wait').length}/${a.cs.length}과목 처리` : n === RO.dean ? `결재 ${a.sg}/4` : i === st.length - 1 ? (a.dead ? '반려' : now(a) || draft ? '' : '승인 완료') : i < at ? '마침' : ''}</small></li>`).join('')}</ol>`;
}
function paper(a) {
  const u = ST[a.who], M = s => s ? `<em>${E(s)}</em>` : '', ok = a.from && a.to && a.from <= a.to, n = ok ? gap(a.from, a.to) + 1 : '', ymd = s => s ? (d => `<em>${d.getFullYear()}</em>년 <em>${d.getMonth() + 1}</em>월 <em>${d.getDate()}</em>일`)(dt(s)) : '　　년　월　일';
  const lg = (w, x) => a.log.filter(l => l.w === w && l.x === x).pop(), ac = lg('학사관리팀', '확인'), ch = lg('학부(과)장', '확인'); let rows = '';
  const row = Math.max(6, a.cs.length); for (let i = 0; i < row; i++) { const c = a.cs[i], w = c ? slots(c.c, a.from, a.to) : [], line = k => w[k] ? `<td><em>${DW[w[k][0]]}요일</em></td><td><em>${w[k][1]}</em></td>` : '<td></td><td></td>';
    rows += `<tr>${i ? '' : `<th rowspan="${row * 2}">교과목</th>`}<td rowspan="2" colspan="3">${c ? M(C[c.c].n) : ''}</td>${line(0)}<td rowspan="2">${c ? M(C[c.c].p) : ''}</td><td rowspan="2" class="sg">${c?.s === 'ok' ? `<em>승인 ${md(c.t)}</em>` : c?.s === 'no' ? '<em>반려</em>' : ''}</td></tr><tr>${line(1)}</tr>`; }
  return `<div class="paper"><h2>결석·결시 신고서</h2><p class="c">( ${skips(a) ? '<em>☑</em>' : '□'} 결석, ${sits(a) ? '<em>☑</em>' : '□'} 결시 )</p>
<table><tr><th rowspan="2">인적사항</th><th>학 번</th><td>${M(u.no)}</td><th>성 명</th><td>${M(u.n)}</td><th>학 년</th><td colspan="2">${M(u.y + '학년')}</td></tr><tr><th>학부(과)</th><td>${M(U[u.u].n)}</td><th>전 공</th><td>${M(u.m)}</td><th>전화번호</th><td colspan="2">${M('010-0000-0000')}</td></tr>
<tr><th>기 간</th><td colspan="7">${ymd(a.from)}부터 ${ymd(a.to)}까지 ( ${M(n)} 일간)</td></tr><tr><th>신청사유</th><td colspan="7" class="l">${M(R[a.r].n + (a.why ? ' - ' + a.why : '') + (isLate(a) ? ` (사후 신고${a.late ? ': ' + a.late : ''})` : ''))}</td></tr><tr><th>증빙서류</th><td colspan="7" class="l">${M(a.doc)}</td></tr>
<tr><th></th><th colspan="3">과 목 명(분반)</th><th>요 일</th><th>교 시</th><th>담당교수명</th><th>승 인</th></tr>${rows}</table>
<p class="c">위와 같은 사유로 「학사운영 규정」 제35조(결석 및 결시신고)에 의거<br>신고서를 제출하오니 승인하여 주시기 바랍니다.</p><p class="c">${ymd(a.at)}　신청인 : ${M(u.n)}</p>
<table><tr><th>학사관리팀</th><th>학부(과)장</th><th>처리요지</th>${SG.map(s => `<th>${s}</th>`).join('')}</tr><tr class="sg">
<td>${ac ? `<em>확인<br>${md(ac.t)}</em>` : ''}</td><td>${ch ? `<em>확인<br>${md(ch.t)}</em>` : ''}</td><td>${!now(a) && !a.dead ? `<em>${[skips(a) && '출석 인정', sits(a) && '결시 승인'].filter(Boolean).join('<br>')}</em>` : ''}</td>${SG.map((s, i) => { const l = lg(RO.dean, s + ' 결재'); return `<td>${i < a.sg && l ? `<em>승인<br>${md(l.t)}</em>` : ''}</td>`; }).join('')}</tr></table></div>`;
}
const cards = l => `<div class="cards">${l.map(a => `<button type="button" class="card" data-sel="${a.id}" aria-pressed="${a.id === S.sel}"><span><b>${E(ST[a.who].n)}</b> ${a.type}, ${E(R[a.r].short)}</span>${chip(a)}<small>${a.id}번, ${span(a)}${isLate(a) ? ', 사후 신고' : ''}</small></button>`).join('')}</div>`;
const logs = a => `<h3>처리 기록</h3><ol class="log">${a.log.map(l => `<li><time>${md(l.t)}</time><span><b>${E(l.w)}</b>${l.by ? ` <small>(${E(l.by)}가 대신 처리)</small>` : ''} ${E(l.x)}${l.y ? `<br><small>${E(l.y)}</small>` : ''}</span></li>`).join('')}</ol>`;

const STEP = { done: '마침', now: '지금 차례', wait: '기다림', no: '반려', stop: '진행 안 함' };
const hands = a => `<h3>처리하는 사람</h3><ul class="hands">${chain(a).map(v => `<li class="${v.s}"${v.s === 'now' ? ' aria-current="step"' : ''}><span>${E(v.role)}${v.what ? `<small>${E(v.what)}</small>` : ''}</span><b>${E(v.who.name)} <small>${v.who.id}</small></b><i>${a.hold && v.s === 'now' ? '학생 보완 중' : STEP[v.s]}</i></li>`).join('')}</ul>`;
// 지금 차례인 사람. 신고하거나 승인한 뒤 누구에게 넘어갔는지 알려 준다.
const turn = a => a.hold ? '' : [...new Set(chain(a).filter(v => v.s === 'now').map(v => `${v.who.name}(${v.who.id})`))].join(', ');

const chk = (d, me) => RL.check(d, store.load().apps, me.who);
function form(me) {
  const d = S.draft, r = R[d.r], { e, tm } = chk(d, me), av = ST[me.who].cl.filter(c => slots(c, d.from, d.to).length), a = RL.asApp(d, store.load().apps, me.who), mon = RL.monthly(d, store.load().apps, me.who);
  return `<section class="strip"><h2>${d.edit ? d.edit + '번 신고 고치기' : '새 신고'}</h2><p>이 신고가 거쳐 갈 순서입니다.</p>${track(a)}</section><div class="split"><section class="pane">
<fieldset class="duo"><legend>무엇을 신고하나요</legend>${TYPES.map(t => `<label class="pick${t === BOTH ? ' wide' : ''}"><input type="radio" name="ty" data-d="type" value="${t}" ${d.type === t ? 'checked' : ''}>${{ 결석: '결석(수업)', 결시: '결시(시험)', [BOTH]: '결석+결시(수업과 시험 모두)' }[t]}</label>`).join('')}</fieldset>
<label class="f">사유<select id="fr" data-d="r">${Object.entries(R).sort((x, y) => parseInt(x[0]) - parseInt(y[0])).map(([k, v]) => `<option value="${k}" ${k === d.r ? 'selected' : ''}>${E(v.n)}${sits(d) && !v.ex ? ' (결시 불가)' : ''}</option>`).join('')}</select></label>
<div class="note"><b>제35조 안내</b><br>${E(r.tip)}${r.must && (d.type === '결석' || r.ex) ? '<br>요건에 맞으면 반드시 승인되는 사유입니다.' : ''}</div>
${mon ? `<div class="note no" role="alert"><b>${dt(mon.from).getMonth() + 1}월에는 생리 결석을 더 신청할 수 없습니다</b><br>생리 결석은 한 달에 1일까지입니다(학사운영 규정 제35조 제1항 제3호).<br>이미 낸 신고: ${mon.id}번, ${md(mon.from)}, ${state(mon)}<br>다른 달의 날짜나 다른 사유를 골라 주세요.</div>` : ''}
<div class="duo"><label class="f">시작하는 날<input type="date" id="ff" data-d="from" value="${E(d.from)}"></label><label class="f">끝나는 날<input type="date" id="ft" data-d="to" value="${E(d.to)}"></label></div>
<fieldset><legend>${{ 결석: '빠지는 과목', 결시: '시험을 못 보는 과목', [BOTH]: '수업을 빠지고 시험도 못 보는 과목' }[d.type]}</legend>${av.map(c => `<label class="pick"><input type="checkbox" id="c${c}" data-c="${c}" ${d.off.includes(c) ? '' : 'checked'}><span>${E(C[c].n)}<small>${C[c].p} 교수, ${slots(c, d.from, d.to).map(w => DW[w[0]] + ' ' + w[1]).join(', ')}</small></span></label>`).join('') || '<p class="empty">이 기간에는 수업이 없습니다. 아래에서 과목을 누르거나 날짜를 바꿔 주세요.</p>'}${(l => l.length ? `<p class="s">이 날짜에 수업이 없어 <b>신고에 들어가지 않는 과목</b>입니다. 누르면 그 과목 날짜로 바뀝니다.</p>${l.map(c => `<button type="button" class="away" data-day="${c}"><span>${E(C[c].n)}<small>${C[c].p} 교수, ${RL.days(c)}요일 수업</small></span><b>${md(RL.nextOn(c))}로 바꾸기</b></button>`).join('')}` : '')(ST[me.who].cl.filter(c => !av.includes(c)))}</fieldset>
${!sits(d) ? '' : `<div class="note ${tm?.k === 'late' ? 'warn' : ''}"><b>${tm?.k === 'late' ? '사후 신고입니다' : tm?.k === 'day' ? '시험 당일 신고입니다' : '시험 시작 전에 신고하세요'}</b><br>결시는 시험이 시작되기 전에 신고해야 합니다(학칙 제33조 제3항).${tm?.k === 'late' ? `<br>이미 시험일이 지난 과목: ${E(tm.m)}${P.결시사후신고 ? '<br>늦은 이유를 적어 내면 승인하는 분이 보고 판단합니다.' : ''}` : tm?.k === 'day' ? `<br>오늘 시험인 과목: ${E(tm.m)}` : ''}</div>`}
${tm?.k === 'late' && P.결시사후신고 ? `<label class="f">시험 전에 신고하지 못한 이유<input id="fl" data-d="late" maxlength="60" value="${E(d.late)}"></label>` : ''}
<label class="f">자세한 사유(선택)<input id="fw" data-d="why" maxlength="60" value="${E(d.why)}"></label>
<label class="f">증빙서류${r.doc ? `<small> 예: ${E(r.doc)}</small>` : '<small> 없어도 됩니다</small>'}<input type="file" id="fd" accept=".pdf,image/*"></label><p class="s">${d.doc ? '붙인 파일: ' + E(d.doc) : '붙인 파일이 없습니다'}. 시제품은 파일 이름만 기억하고 파일은 저장하지 않습니다.</p>
<div id="errs">${errs(e)}</div><div class="act"><button type="button" class="go" id="send" ${e.length ? 'disabled' : ''}>${d.edit ? '고쳐서 다시 내기' : '신고서 내기'}</button>${d.edit ? '<button type="button" id="cancel">고치기 취소</button>' : ''}</div></section>
<section class="pane doc" id="doc">${paper(a)}</section></div>${laws()}`;
}
const errs = e => e.map(x => `<p class="bad">${E(x)}</p>`).join('');

function detail(a, me) {
  const rule = R[a.r], my = isMine(a, me), tm = timing(a), stu = me.role === 'stu', r = me.role === 'admin' ? now(a) : me.role;
  let h = `<section class="strip"><h2>${E(ST[a.who].n)}, ${a.type} 신고 ${chip(a)}</h2><p>${a.id}번, ${E(rule.n)}${a.why ? ' - ' + E(a.why) : ''}, ${span(a)}, 증빙 ${E(a.doc || '없음')}</p>${track(a)}</section><div class="split"><section class="pane">`;
  if (a.hold) h += `<div class="note warn"><b>${E(a.hold.w)}의 보완 요청</b><br>${E(a.hold.y)}</div>${stu ? `<div class="act"><button type="button" class="go" data-edit="${a.id}">신고 고치기</button></div>` : ''}`;
  if (stu) { const no = RL.rejects(a); if (no.length) h += `<div class="note no"><b>${a.dead ? '반려된 신고입니다' : '반려된 과목이 있습니다'}</b>${no.map(l => `<br>${E(l.w)}, ${E(l.x)}: ${E(l.y)}`).join('')}<br>${a.dead ? '사유를 확인하고, 필요하면 「신고하기」에서 새로 신고해 주세요.' : '나머지 과목은 그대로 진행됩니다.'}</div>`; }
  if (tm && tm.k !== 'pre') h += `<div class="note warn"><b>${tm.t}</b> (${md(a.at)} 신고)<br>${tm.k === 'late' ? '시험일이 지난 과목' : '신고한 날이 시험일인 과목'}: ${E(tm.m)}${tm.k === 'late' ? `<br>늦은 이유: ${E(a.late || '적지 않음')}` : ''}${stu ? '' : `<br>결시는 시험 시작 전 신고가 원칙입니다(학칙 제33조 제3항). ${tm.k === 'late' ? '늦은 이유를 보고 판단해 주세요.' : '시험 시작 전에 냈는지 확인해 주세요.'}`}</div>`;
  if (stu) h += a.cs.filter(c => sits(a) && c.s === 'ok' && !now(a) && !a.dead).map(c => `<div class="co"><b>${E(C[c.c].n)}</b><p>${c.mk ? `${E(c.mk.k)} ${c.mk.d ? md(c.mk.d) : ''} ${E(c.mk.m)}` : '담당교수가 별도 시험이나 과제를 정하고 있습니다.'}</p></div>`).join('');
  else {
    if (my) h += `<div class="note"><b>제35조 확인</b><br>${rule.must ? '요건에 맞으면 <b>반드시 승인</b>해야 하는 사유입니다. 증빙이 부족하면 보완을 요청하세요.' : '사정을 보고 판단하는 사유입니다.'}<br>${E(rule.tip)}</div>${me.role === 'admin' ? `<p class="s">관리자가 <b>${RO[r]}</b> 단계를 대신 처리합니다. 처리 기록에 남습니다.</p>` : ''}<label class="f">보완·반려 사유<input id="why" maxlength="80" value="${E(S.why)}" placeholder="보완을 요청하거나 반려할 때 꼭 적습니다"></label>`;
    const btn = (t, c = '') => `<div class="act"><button type="button" class="go" data-act="ok" data-cid="${c}">${t}</button><button type="button" data-act="hold" data-cid="${c}">보완 요청</button>${rule.must || r === 'office' || r === 'chair' && !P.학부장반려 ? '' : `<button type="button" class="danger" data-act="no" data-cid="${c}">반려</button>`}</div>`;
    if (me.role === 'prof' || me.role === 'admin') for (const c of a.cs.filter(c => me.role === 'admin' || C[c.c].p === me.prof)) {
      const mk = toMark(a, me).includes(c); if (me.role === 'admin' && !(my && r === 'prof') && !mk && !c.mk) continue;
      h += `<div class="co"><b>${E(C[c.c].n)}</b> <small>${C[c.c].p} 교수${c.s === 'ok' ? ', 승인함' : c.s === 'no' ? ', 반려함' : my && r === 'prof' ? '' : ', 아직 차례가 아님'}</small>${c.s === 'wait' && my && r === 'prof' ? btn('이 과목 승인', c.c) : ''}`;
      if (mk) h += `<p>${a.r === '2' ? '군입대는 별도 시험을 생략할 수 있습니다.' : '최종 승인되었습니다. 규정에 따라 별도 시험이나 과제를 정해 주세요.'}</p><div class="duo"><label class="f">방법<select id="mk${c.c}"><option>별도 시험</option><option>과제물</option>${a.r === '2' ? '<option>생략</option>' : ''}</select></label><label class="f">날짜<input type="date" id="md${c.c}"></label></div><label class="f">안내<input id="mm${c.c}" maxlength="60" placeholder="예: 14시, 공학관 201호"></label><div class="act"><button type="button" class="go" data-mk="${c.c}">학생에게 알리기</button></div>`;
      else if (c.mk) h += `<p>${E(c.mk.k)} ${c.mk.d ? md(c.mk.d) : ''} ${E(c.mk.m)}</p>`; h += '</div>';
    }
    if (my && r !== 'prof') h += r === 'dean' ? `<p>다음 결재: <b>${SG[a.sg]}</b></p>${btn(SG[a.sg] + ' 결재')}${me.sign === 'top' ? '' : `<div class="act"><button type="button" data-act="all" data-cid="">${me.sign === 'staff' ? '부학장까지' : '남은 결재'} 한 번에(시연용)</button></div>`}` : btn(r === 'office' ? '접수하고 학부(과)장에게 보내기' : '확인하고 다음으로 보내기');
    if (!my && !toMark(a, me).length) h += `<p class="s">지금은 ${state(a)} 상태입니다. 처리할 일이 없습니다.</p>`;
  }
  return h + hands(a) + logs(a) + `</section><section class="pane doc">${paper(a)}</section></div>`;
}
const LH = ['담당교수', '교과목', '학번', '학년', '이름', '기간', '구분', '사유', '상태'];
const led = me => store.load().apps.filter(a => !a.dead && sees(a, me)).flatMap(a => a.cs.filter(c => c.s === 'ok').map(c => [C[c.c].p, C[c.c].n, ST[a.who].no, ST[a.who].y, ST[a.who].n, a.from + (a.to !== a.from ? ' ~ ' + a.to : ''), a.type + (isLate(a) ? '(사후)' : ''), R[a.r].short, now(a) ? '진행 중' : '승인 완료'])).filter(r => !S.lp || r[0] === S.lp).sort((a, b) => a[5] < b[5] ? 1 : -1);
const ledger = me => `<p>교수가 승인하면 자동으로 쌓입니다. 사유는 종류만 적고 병명은 싣지 않습니다.</p><div class="act"><label class="inl">담당교수 <select id="lp"><option value="">모두</option>${PR.map(p => `<option ${p === S.lp ? 'selected' : ''}>${p}</option>`).join('')}</select></label><button type="button" id="copy">엑셀에 붙여 넣게 복사</button></div><div class="scroll"><table class="t"><thead><tr>${LH.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>${led(me).map(l => `<tr>${l.map(x => `<td>${E(x)}</td>`).join('')}</tr>`).join('') || '<tr><td colspan="9">승인된 과목이 없습니다.</td></tr>'}</tbody></table></div>`;
// 단계별 현황판: 어느 단계에 몇 건이 멈춰 있는지
const board = (l, me) => { const k = ['acad', 'prof', 'office', 'chair', 'dean'], g = { hold: l.filter(a => a.hold), done: l.filter(a => !a.hold && !now(a)) }; for (const x of k) g[x] = l.filter(a => !a.hold && now(a) === x); return `<div class="board">${[...k.map(x => [RO[x], g[x]]), ['학생 보완 중', g.hold], ['끝난 신고', g.done]].map(([n, x]) => `<div><h3>${n} <b>${x.length}</b></h3>${x.map(a => `<button type="button" data-sel="${a.id}" aria-pressed="${a.id === S.sel}">${E(ST[a.who].n)}<small>${a.type}, ${E(R[a.r].short)}</small></button>`).join('')}</div>`).join('')}</div>`; };

const tabsOf = me => me.role === 'stu' ? [['new', '신고하기'], ['list', '내 신고와 진행']] : [['todo', me.role === 'admin' ? '모든 단계' : '승인할 신고'], ...(can(me, '관리대장') ? [['ledger', '관리대장']] : [])];
export function view(me, t) {
  if (!S.q) enter(me); const tabs = tabsOf(me); if (!tabs.some(x => x[0] === t)) t = tabs[0][0];
  const all = store.load().apps.filter(a => sees(a, me)), todo = [...all.filter(a => isMine(a, me)), ...all.filter(a => !isMine(a, me) && toMark(a, me).length)], rest = all.filter(a => !todo.includes(a)); let b = '';
  if (t === 'new') b = form(me);
  else if (t === 'ledger') b = ledger(me);
  else { const l = me.role === 'stu' ? [...all].reverse() : [...todo, ...rest]; if (!l.some(a => a.id === S.sel)) S.sel = l[0]?.id; const a = l.find(a => a.id === S.sel);
    b = me.role === 'stu' ? (l.length ? cards(l) : '<p class="empty">아직 낸 신고가 없습니다. 「신고하기」에서 시작하세요.</p>') : me.role === 'admin' ? board(all, me) : `<h3>내 차례 ${todo.length}건</h3>${todo.length ? cards(todo) : `<div class="note"><b>기다리는 신고가 없습니다</b><br>학생이 냈는데 안 보이면 두 가지를 확인해 주세요.<br>1. ${me.role === 'prof' ? `신고한 날짜에 내 수업이 있는지: ${Object.keys(C).filter(c => C[c].p === me.prof).map(c => `${E(C[c].n)} ${RL.days(c)}요일`).join(', ')}` : '학생의 신고 화면 「처리하는 사람」에서 지금 누구 차례인지'}<br>2. 학생이 신고한 곳과 같은 컴퓨터, 같은 브라우저, 같은 주소인지: ${E(location.host)}</div>`}${rest.length ? `<details ${rest.includes(a) ? 'open' : ''}><summary>다른 신고 ${rest.length}건</summary>${cards(rest)}</details>` : ''}`;
    if (a) b += detail(a, me); b += laws(); }
  return `<div class="page"><header class="top"><h1>결석·결시 신고</h1><nav class="tabs" aria-label="결석결시신고 화면">${tabs.map(([k, n]) => `<a href="#absence/${k}" ${k === t ? 'aria-current="page"' : ''}>${n}${k === 'todo' && todo.length ? ` ${todo.length}` : ''}</a>`).join('')}</nav></header>${b}</div>`;
}
// 처리한 뒤 결과를 알림창으로 보여 준다. fn은 [제목, 줄, 줄…]을 돌려준다.
const DONE = { acad: '확인되었습니다', prof: '승인되었습니다', office: '접수되었습니다', chair: '확인되었습니다', dean: '결재되었습니다' };
const about = a => `${a.id}번, ${ST[a.who].n} 학생의 ${a.type} 신고 (${span(a)})`;
const attempt = fn => { try { const [t, ...l] = store.change(fn); ctx.draw(); pop(t, l); return true; } catch (e) { say(e.message); return false; } };
document.addEventListener('click', e => {
  const b = e.target.closest('button'), me = ctx?.me; if (!b || !me) return; const d = b.dataset;
  if (d.sel) { S.sel = +d.sel; S.why = ''; ctx.draw(); }
  else if (d.notice) { const id = +d.notice, stu = me.role === 'stu'; try { store.change(s => { const a = s.apps.find(a => a.id === id); stu ? RL.seen(a, me.who) : RL.hear(a, me.role, me.prof, unit(me), me.sign); }); } catch (x) { say(x.message); } S.sel = id; S.why = ''; ctx.go('absence', stu ? 'list' : 'todo'); }
  else if (d.act) { const y = ($('#why')?.value || '').trim(); if ((d.act === 'hold' || d.act === 'no') && !y) { say('사유를 적어 주세요'); $('#why')?.focus(); return; }
    if (attempt(s => { const a = s.apps.find(x => x.id === S.sel); if (!a) throw new Error('신고를 찾을 수 없습니다'); const ad = me.role === 'admin', r = ad ? now(a) : me.role, n = a.log.length, m = RL.act(a, r, ad && r === 'prof' ? C[d.cid].p : me.prof, d.act, d.cid, y, unit(me), me.sign); if (ad) for (const l of a.log.slice(n)) l.by = '관리자'; const t = turn(a); return [d.act === 'hold' ? '보완을 요청했습니다' : d.act === 'no' ? '반려되었습니다' : now(a) ? DONE[r] : '최종 승인되었습니다', about(a), r === 'dean' && now(a) ? m : r === 'prof' ? C[d.cid].n : '', t ? `지금 차례: ${t}` : a.hold ? '학생이 고쳐서 다시 내면 알려 드립니다.' : '학생에게 알렸습니다.']; })) S.why = ''; }
  else if (d.mk) { const c = d.mk, k = $('#mk' + c).value, day = $('#md' + c).value, m = $('#mm' + c).value; attempt(s => { const a = s.apps.find(x => x.id === S.sel), n = a.log.length; RL.mark(a, me.role === 'admin' ? C[c].p : me.prof, c, k, day, m); if (me.role === 'admin') a.log[n].by = '관리자'; return ['학생에게 알렸습니다', about(a), `${C[c].n} ${k}${day ? ' ' + md(day) : ''}`]; }); }
  else if (d.day) { const f = S.draft; f.from = f.to = RL.nextOn(d.day); f.off = f.off.filter(c => c !== d.day); ctx.draw(); $('#ff')?.focus({ preventScroll: true }); }
  else if (d.edit) { const a = store.load().apps.find(x => x.id === +d.edit); S.draft = { edit: a.id, type: a.type, r: a.r, from: a.from, to: a.to, why: a.why, late: a.late || '', doc: a.doc, off: ST[a.who].cl.filter(c => slots(c, a.from, a.to).length && !a.cs.some(x => x.c === c)) }; ctx.go('absence', 'new'); }
  else if (b.id === 'cancel') { S.draft = blank(me.who); ctx.go('absence', 'list'); }
  else if (b.id === 'send') { let id; try { store.change(s => { const a = RL.submit(S.draft, s.apps, me.who); if (!S.draft.edit) { a.id = s.next++; s.apps.push(a); } id = a.id; }); } catch (x) { return say(x.message); } const again = S.draft.edit, a = store.load().apps.find(a => a.id === id); S.sel = id; S.draft = { ...blank(''), why: '', doc: '' }; ctx.go('absence', 'list'); pop(again ? '다시 신청되었습니다' : '신청되었습니다', [about(a), '과목: ' + a.cs.map(c => C[c.c].n).join(', '), `지금 차례: ${turn(a)}`]); }
  else if (b.id === 'copy') { const t = [LH, ...led(me)].map(r => r.map(x => /^[=+\-@]/.test(x) ? "'" + x : x).join('\t')).join('\n'); Promise.resolve().then(() => navigator.clipboard.writeText(t)).then(() => say('복사했습니다. 엑셀에 붙여 넣으세요'), () => say('이 브라우저에서는 복사할 수 없습니다')); }
});
document.addEventListener('change', e => { const x = e.target, d = S.draft; if (!ctx?.me) return;
  if (x.id === 'lp') { S.lp = x.value; ctx.draw(); return; } if (!d || !$('#send')) return;
  if (x.dataset.d) { d[x.dataset.d] = x.value; if (x.dataset.d === 'from' && (!d.to || d.to < x.value)) d.to = x.value; if (x.dataset.d === 'why' || x.dataset.d === 'late') return; } else if (x.dataset.c) d.off = x.checked ? d.off.filter(c => c !== x.dataset.c) : [...d.off, x.dataset.c]; else if (x.id === 'fd') d.doc = x.files[0]?.name || d.doc; else return;
  const id = x.id, nm = x.name, v = x.value; ctx.draw(); (id ? $('#' + id) : $(`[name=${nm}][value="${v}"]`))?.focus({ preventScroll: true }); });
document.addEventListener('input', e => { const x = e.target; if (x.id === 'why') S.why = x.value; if (x.id !== 'fw' && x.id !== 'fl') return; S.draft[x.dataset.d] = x.value; const me = ctx.me, { e: er } = chk(S.draft, me); $('#doc').innerHTML = paper(RL.asApp(S.draft, store.load().apps, me.who)); $('#errs').innerHTML = errs(er); $('#send').disabled = !!er.length; });
