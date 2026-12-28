// 관리자 「신고 통계」 화면. 숫자는 stats.js가 계산하고 여기서는 그리기만 한다.
import { $, E, N, say, box, table } from './ui.js';
import * as store from './store.js';
import { cases, FROM, END, EXAMS } from './cases.js';
import { MIN, KASE, pick, compute, notes, csv, brief, months, took } from './stats.js';
const { R, C, U, COL, ST, RO, TYPES, BOTH, today, dt, md } = globalThis.RULES;
let ctx; const F = { src: 'demo', unit: '', type: '', r: '', m: '', kase: '' }, KEYS = ['unit', 'type', 'r', 'm', 'kase'];
export const init = c => { ctx = c; };

const full = s => { const d = dt(s); return `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일`; }, day = v => v == null ? '-' : `${N(Math.round(v * 10) / 10)}일`, rate = v => v == null ? '-' : Math.round(v * 100) + '%', share = (a, b) => b ? Math.round(a / b * 100) : 0;
const demo = () => F.src === 'demo', source = () => demo() ? { l: cases(), end: END } : { l: store.load().apps, end: today() };
const filtered = () => KEYS.some(k => F[k]);
const unitName = k => U[k]?.n || COL[k];

/* 그래프 조각 */
const hidden = p => p.hid.kinds ? `<p class="s">신고한 학생이 ${MIN}명 미만인 항목은 합쳐서 숨겼습니다(${p.hid.kinds}개, 모두 ${N(p.hid.n)}건).</p>` : '';
// 가로 막대. l: [{ n: 이름, v: 값, t: 막대 끝 글자, tip: 설명 }], rows: 표로 볼 때의 줄
function hbars(l, { cap, head, rows, after = '', empty = '보여 줄 신고가 없습니다.' }) {
  if (!l.length) return `<p class="empty">${empty}</p>${after}`; const top = Math.max(...l.map(x => x.v), .1);
  return `<ul class="bars">${l.map(x => `<li><div class="bar" tabindex="0" data-tip="${E(x.tip)}"><span class="bn">${E(x.n)}</span><span class="bt"><i style="width:${x.v ? Math.max(1, x.v / top * 100) : 0}%"></i></span><span class="bv">${E(x.t)}</span></div></li>`).join('')}</ul>${after}${table(cap, head, rows)}`;
}
// 묶음(part)을 건수 막대로. 말풍선과 표에는 학생 수와 처리 결과도 함께 준다.
const groups = (p, name, cap, total, max = 99) => { const l = p.list.map(g => ({ g, b: brief(g.l), n: name(g.k) }));
  return hbars(l.slice(0, max).map(({ g, b, n }) => ({ n, v: g.n, t: N(g.n) + '건', tip: `${n}: ${N(g.n)}건(${share(g.n, total)}%), 학생 ${N(g.who)}명, 승인까지 ${day(b.days)}` })), { cap, head: ['이름', '건수', '비율', '학생'], rows: l.map(({ g, n }) => [n, N(g.n), share(g.n, total) + '%', N(g.who) + '명']), after: (l.length > max ? `<p class="s">나머지 ${l.length - max}개는 표에서 볼 수 있습니다.</p>` : '') + hidden(p), empty: `학생이 ${MIN}명 이상 모인 항목이 없습니다.` }); };
const count = (l, total, cap, unit = '건') => hbars(l.map(x => ({ n: x.k, v: x.n, t: N(x.n) + unit, tip: `${x.k}: ${N(x.n)}${unit}(${share(x.n, total)}%)` })), { cap, head: ['이름', unit === '건' ? '건수' : '과목 수', '비율'], rows: l.map(x => [x.k, N(x.n), share(x.n, total) + '%']) });
// 주별 신고: 종류별로 쌓은 세로 막대
function weekly(T) {
  const l = T.weeks.map(w => ({ ...w, n: TYPES.reduce((a, t) => a + w.v[t], 0) })), top = Math.max(...l.map(w => w.n)), step = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000].find(s => top / s <= 4) || 2000, max = Math.ceil(top / step) * step, H = 170, peak = l.findIndex(w => w.n === top);
  const test = w => demo() && EXAMS.find(([, a]) => a === w.k), on = TYPES.filter(t => l.some(w => w.v[t])), ticks = []; for (let v = 0; v <= max; v += step) ticks.push(v);
  return `<ul class="keys">${on.map(t => `<li><i class="k${TYPES.indexOf(t)}"></i>${t}</li>`).join('')}${l.some(test) ? '<li><i class="kx"></i>연습용 시험 주간</li>' : ''}</ul>
<div class="wk" style="height:${H}px">${ticks.map(v => `<span class="tick" style="bottom:${v / max * H}px"><b>${N(v)}</b></span>`).join('')}<div class="wc">${l.map((w, i) => `<div tabindex="0" class="${test(w) ? 'ex' : ''}" data-tip="${E(`${md(w.k)}부터 한 주: ${w.n}건${w.n ? ` (${TYPES.filter(t => w.v[t]).map(t => `${t} ${w.v[t]}`).join(', ')})` : ''}${test(w) ? `, ${test(w)[0]}시험` : ''}`)}">${i === peak ? `<b>${N(w.n)}건</b>` : ''}${[...TYPES].reverse().filter(t => w.v[t]).map(t => `<i class="k${TYPES.indexOf(t)}" style="height:${w.v[t] / max * H}px"></i>`).join('')}</div>`).join('')}</div></div>
<div class="wx" aria-hidden="true">${l.map((w, i) => `<span>${(i ? l[i - 1].k.slice(0, 7) !== w.k.slice(0, 7) : !l[1] || l[1].k.slice(0, 7) === w.k.slice(0, 7)) ? dt(w.k).getMonth() + 1 + '월' : ''}</span>`).join('')}</div>${table('주별 신고 건수', ['주 시작일', ...TYPES, '합계'], l.map(w => [w.k, ...TYPES.map(t => N(w.v[t])), N(w.n)]))}`;
}
const compare = (p, name, first) => `<div class="scroll"><table class="t"><thead><tr><th>${first}</th><th class="num">신고</th><th class="num">신고한 학생</th><th class="num">승인 비율</th><th class="num">보완 요청</th><th class="num">승인까지(중앙값)</th><th class="num">진행 중</th></tr></thead><tbody>${p.list.map(g => { const b = brief(g.l); return `<tr><th>${E(name(g.k))}</th><td class="num">${N(b.n)}건</td><td class="num">${N(b.who)}명</td><td class="num">${rate(b.rate)}</td><td class="num">${N(b.asked)}건</td><td class="num">${day(b.days)}</td><td class="num">${N(b.open)}건</td></tr>`; }).join('') || `<tr><td colspan="7">학생이 ${MIN}명 이상 모인 항목이 없습니다.</td></tr>`}</tbody></table></div>${hidden(p)}`;

/* 화면 조각 */
const option = (k, l, all) => `<option value="">${all}</option>${l.map(([v, n]) => `<option value="${E(v)}" ${F[k] === v ? 'selected' : ''}>${E(n)}</option>`).join('')}`;
const chooser = l => `<div class="line picks" role="group" aria-label="통계 조건">
<label class="f">소속<select id="s-unit" data-stat="unit">${option('unit', Object.entries(COL).flatMap(([c, n]) => { const l = Object.entries(U).filter(([, u]) => u.col === c && !!u.demo === demo()); return l.length ? [[c, n + ' 전체'], ...l.map(([k, u]) => [k, u.n])] : []; }), '모든 학과')}</select></label>
<label class="f">신고 종류<select id="s-type" data-stat="type">${option('type', TYPES.map(t => [t, t]), '모든 종류')}</select></label>
<label class="f">사유<select id="s-r" data-stat="r">${option('r', Object.entries(R).sort((a, b) => parseInt(a[0]) - parseInt(b[0])).map(([k, v]) => [k, v.short]), '모든 사유')}</select></label>
<label class="f">신고한 달<select id="s-m" data-stat="m">${option('m', months(l).map(m => [m, `${m.slice(0, 4)}년 ${+m.slice(5)}월`]), '모든 달')}</select></label>
<button type="button" id="statclear" ${filtered() ? '' : 'disabled'}>조건 지우기</button></div>`;
const tile = (n, v, s) => `<div class="tile"><h3>${n}</h3><strong>${v}</strong><p class="s">${s}</p></div>`;
const tiles = T => `<div class="tiles">${tile('신고', N(T.n) + '건', T.who < MIN ? `신고한 학생 ${MIN}명 미만` : `학생 ${N(T.who)}명이 신고`)}${tile('승인 비율', rate(T.all.rate), `끝난 신고 ${N(T.all.done)}건 가운데 ${N(T.all.ok)}건`)}${tile('승인까지 걸린 날', day(T.all.days), '신고부터 학장 결재까지, 중앙값')}${tile('보완 요청을 받은 신고', share(T.all.asked, T.n) + '%', `${N(T.n)}건 가운데 ${N(T.all.asked)}건`)}${tile('시험이 지난 뒤 신고', T.sit ? share(T.late, T.sit) + '%' : '-', T.sit ? `시험을 못 본 신고 ${N(T.sit)}건 가운데 ${N(T.late)}건` : '시험을 못 본 신고 없음')}${tile('진행 중', N(T.all.open) + '건', `일주일 넘게 멈춘 신고 ${N(T.stuck)}건`)}</div>`;
// 사례는 이미 고른 사례와 관계없이, 소속·종류·사유·달 조건 안에서 센다.
const kases = T => `<section class="sect"><h2>사례별로 보기</h2><p class="s">누르면 그 사례만 모아 아래 통계를 다시 계산합니다. 한 신고가 여러 사례에 들어갈 수 있습니다.</p><div class="kases">${T.kase.map(x => `<button type="button" data-kase="${x.k}" aria-pressed="${F.kase === x.k}" ${x.hide || !x.n ? 'disabled' : ''}><span>${x.name}</span><b>${x.hide ? `${MIN}명 미만` : N(x.n) + '건'}</b><small>${x.hide ? '숨김' : !x.n ? '없음' : `전체의 ${share(x.n, T.n)}%${x.days == null ? '' : ', 승인까지 ' + day(x.days)}`}</small></button>`).join('')}</div></section>`;
// 고른 사례에서 처리 기록이 가장 긴 신고 하나를 보기로 든다. 지어낸 사례일 때만 보여 준다.
function example(l) {
  const a = [...l].sort((x, y) => y.log.length - x.log.length || x.id - y.id)[0], u = ST[a.who], t = took(a);
  return `<section class="box full sample"><h3>「${KASE[F.kase][0]}」 사례 하나 따라가기</h3><p class="s">지어낸 신고입니다. ${E(U[u.u].n)} ${u.y}학년, ${E(R[a.r].short)}, ${a.type}, ${md(a.from)}${a.to !== a.from ? ' ~ ' + md(a.to) : ''}, ${a.cs.map(c => E(C[c.c].n)).join(', ')}${t == null ? '. 아직 처리 중입니다.' : `. 끝날 때까지 ${t}일 걸렸습니다.`}</p><ol class="log">${a.log.map(v => `<li><time>${md(v.t)}</time><span><b>${E(v.w)}</b> ${E(v.x)}${v.y ? `<br><small>${E(v.y)}</small>` : ''}</span></li>`).join('')}</ol></section>`;
}
const flow = T => `${box('처리 결과', count(T.outcome, T.n, '처리 결과별 건수'), 'w4', '지금까지의 상태입니다.')}
${box('단계마다 걸린 날', hbars(T.legs.map(x => ({ n: RO[x.s], v: x.avg, t: day(x.avg), tip: `${RO[x.s]}: 평균 ${day(x.avg)}, 중앙값 ${day(x.mid)}, 가장 오래 ${day(x.max)} (${N(x.n)}건)` })), { cap: '단계마다 걸린 날', head: ['단계', '건수', '평균', '중앙값', '가장 오래'], rows: T.legs.map(x => [RO[x.s], N(x.n), day(x.avg), day(x.mid), day(x.max)]), empty: '끝난 단계가 없습니다.' }), 'w4', '앞 단계가 끝난 뒤부터의 평균입니다. 학생이 보완한 날도 들어 있습니다.')}
${box('지금 기다리는 곳', hbars(T.queue.map(x => ({ n: x.k, v: x.n, t: N(x.n) + '건', tip: `${x.k}: ${N(x.n)}건, 가장 오래 기다린 신고 ${x.max}일` })), { cap: '지금 기다리는 곳', head: ['차례', '건수', '가장 오래 기다린 날'], rows: T.queue.map(x => [x.k, N(x.n), x.max + '일']), empty: '기다리는 신고가 없습니다.' }), 'w4', `${full(T.end)} 기준입니다.`)}`;
const waits = T => T.waits.length ? box('오래 기다리는 신고', `<div class="scroll"><table class="t"><thead><tr><th>번호</th><th>학과</th><th>신고한 날</th><th>지금 차례</th><th class="num">멈춘 날</th></tr></thead><tbody>${T.waits.map(w => `<tr><td>${w.id}번</td><td>${E(U[w.unit].n)}</td><td>${md(w.at)}</td><td>${E(w.where)}</td><td class="num">${w.d > 7 ? `<b class="warn">${w.d}일</b>` : w.d + '일'}</td></tr>`).join('')}</tbody></table></div>`, 'full', '오래 멈춘 순서로 10건까지입니다. 일주일이 넘으면 굵게 표시합니다.') : '';

export function view() {
  const { l, end } = source(), scope = pick(l, { ...F, kase: '' }, end), now_ = pick(l, F, end), T = compute(now_, end, l), K = F.kase ? compute(scope, end, l) : T, small = T.who < MIN;
  const cond = [F.unit && unitName(F.unit), F.type, F.r && R[F.r].short, F.m && `${+F.m.slice(5)}월에 낸 신고`, F.kase && KASE[F.kase][0]].filter(Boolean);
  let h = `<p class="fake">${demo() ? `<b>지어낸 사례입니다.</b> ${full(FROM)}부터 ${full(END)}까지 연습용 학생이 낸 것으로 꾸민 신고 ${N(l.length)}건이며, 실제 학교 통계가 아닙니다. 승인할 신고에는 나오지 않습니다.` : `이 브라우저에 저장된 신고 ${N(l.length)}건입니다. 다른 컴퓨터에서 낸 신고는 들어 있지 않습니다.`}</p>
<div class="statbar"><div class="pickrow" role="group" aria-label="자료 고르기"><button type="button" data-src="demo" aria-pressed="${demo()}">가상 사례</button><button type="button" data-src="live" aria-pressed="${!demo()}">이 브라우저의 신고 ${N(store.load().apps.length)}건</button></div><div class="act"><button type="button" id="statcsv" ${T.n && !(small && filtered()) ? '' : 'disabled'}>엑셀 파일로 받기</button><button type="button" id="statprint">인쇄</button></div></div>`;
  if (!l.length) return h + '<div class="empty big"><p>아직 이 브라우저에 신고가 없습니다. 학생 계정으로 신고하면 여기에 바로 쌓입니다. 통계 화면을 먼저 둘러보려면 「가상 사례」를 누르세요.</p></div>';
  h += chooser(l); if (cond.length) h += `<p class="cond">고른 조건: <b>${cond.map(E).join(', ')}</b></p>`;
  if (small && filtered()) return h + `<div class="note"><b>${T.n ? `조건에 맞는 학생이 ${MIN}명 미만입니다` : '조건에 맞는 신고가 없습니다'}</b><br>${T.n ? '누구인지 짐작할 수 있어 통계를 보여 주지 않습니다. ' : ''}조건을 줄여 주세요.</div>${F.kase ? kases(K) : ''}`;
  const say_ = notes(T); h += tiles(T) + (say_.length ? `<section class="note reads"><h2>눈에 띄는 점</h2><ul>${say_.map(s => `<li>${E(s)}</li>`).join('')}</ul></section>` : '') + kases(K);
  h += `<section class="sect"><h2>${F.kase ? `「${KASE[F.kase][0]}」 통계` : '전체 통계'}</h2><div class="grid dash">`;
  if (demo() && F.kase) h += example(now_);
  h += box('주별 신고', weekly(T), 'w8', '신고한 날을 월요일부터 한 주씩 묶었습니다.');
  if (small) return h + flow(T) + waits(T) + `</div></section><div class="note">사유, 학과, 학년, 과목별 통계는 신고한 학생이 ${MIN}명 이상 모이면 나옵니다.</div>`;
  return h + `${box('신고 종류', groups(T.type, k => k, '신고 종류별 건수', T.n), 'w4')}
${flow(T)}
${box('사유', groups(T.reason, k => R[k].short, '사유별 건수', T.n), 'w4')}${box('학과', groups(T.unit, k => U[k].n, '학과별 건수', T.n), 'w4', '학과마다 학생 수가 11~13명으로 조금씩 다릅니다.')}${box('학년', groups(T.year, k => k + '학년', '학년별 건수', T.n), 'w4', '학년마다 학생 수가 다릅니다.')}
${box('과목', groups(T.course, k => C[k].n, '과목별 신고 건수', T.n, 8), 'w8', '한 신고에 과목이 여럿이면 과목마다 셉니다.')}${box('결시 승인 뒤 조치', T.act.length ? count(T.act, T.act.reduce((a, x) => a + x.n, 0), '결시 승인 뒤 조치', '과목') : '<p class="empty">최종 승인된 결시가 없습니다.</p>', 'w4', '담당교수가 정한 별도 시험이나 과제입니다.')}
${box('사유별 비교', compare(T.reason, k => R[k].short, '사유'), 'full')}${box('학과별 비교', compare(T.unit, k => U[k].n, '학과'), 'full')}${waits(T)}</div></section>`;
}

/* 누르기와 고르기 */
const again = id => { ctx.draw(); id && $(id)?.focus({ preventScroll: true }); };
const mine = () => ctx?.me?.role === 'admin';
document.addEventListener('change', e => { const k = e.target.dataset?.stat; if (!k || !mine()) return; F[k] = e.target.value; again('#' + e.target.id); });
document.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || !mine()) return;
  if (b.dataset.src) { F.src = b.dataset.src; for (const k of KEYS) F[k] = ''; again(`[data-src=${F.src}]`); }
  else if (b.dataset.kase) { F.kase = F.kase === b.dataset.kase ? '' : b.dataset.kase; again(`[data-kase=${b.dataset.kase}]`); }
  else if (b.id === 'statclear') { for (const k of KEYS) F[k] = ''; again('#s-unit'); }
  else if (b.id === 'statprint') print();
  else if (b.id === 'statcsv') { const { l, end } = source(), T = compute(pick(l, F, end), end, l), a = document.createElement('a');
    const about = [['자료', demo() ? '지어낸 사례(실제 학교 통계가 아님)' : '이 브라우저에 저장된 신고'], ['기준일', end], ['소속', F.unit ? unitName(F.unit) : '모두'], ['신고 종류', F.type || '모두'], ['사유', F.r ? R[F.r].short : '모두'], ['신고한 달', F.m || '모두'], ['사례', F.kase ? KASE[F.kase][0] : '모두']];
    a.href = URL.createObjectURL(new Blob(['\ufeff' + csv(T, about)], { type: 'text/csv;charset=utf-8' })); a.download = `신고통계_${demo() ? '가상사례_' : ''}${end}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); say('통계 파일을 만들었습니다'); } });
