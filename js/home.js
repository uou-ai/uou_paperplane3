// 학생의 첫 화면. 이번 학기 시간표에서 바로 신고하고, 다음 학기 추천과 신고 소식을 함께 본다.
import { E, N, say } from './ui.js';
import * as store from './store.js';
import { start as report } from './absence.js';
import { majorOf, fileOf, NOW } from './career.js';
import { model, picks } from './match.js';
import { termName } from './charts.js';
import { trackName } from './path.js';
const { C, ST, R, DW, U, state, now, md, days, nextOn } = globalThis.RULES;
let ctx, live = null;
export const init = c => { ctx = c; };
export const enter = () => { live = null; };
const TONE = ['#e3f1ea', '#fdf1d6', '#e4eefb', '#fbe9e1', '#ece6f8', '#e2f3f3', '#f3f0e6', '#f7e6ef'];
const half = s => { const l = [...s], m = Math.ceil(l.length / 2); return l.length < 5 ? E(s) : E(l.slice(0, m).join('')) + '<wbr>' + E(l.slice(m).join('')); }; // 한 줄에 안 들어가면 가운데에서 나눈다
function table(who) {
  const cl = ST[who].cl, rows = 8, cell = {}; cl.forEach((c, i) => { for (const [d, p] of C[c].w) cell[d + '-' + parseInt(p)] = [c, i]; });
  return `<div class="week" role="table" aria-label="이번 학기 시간표"><span></span>${[1, 2, 3, 4, 5].map(d => `<b>${DW[d]}</b>`).join('')}${[...Array(rows)].map((_, i) => `<i>${i + 1}</i>${[1, 2, 3, 4, 5].map(d => { const v = cell[d + '-' + (i + 1)]; return v ? `<button type="button" data-miss="${v[0]}" data-on="${d}" style="background:${TONE[v[1] % 8]}" data-tip="${E(`${C[v[0]].n}, ${C[v[0]].p} 교수. 누르면 이 수업을 빠지는 신고를 시작합니다`)}"><b>${half(C[v[0]].n.replace(/\(\d+\)$/, '').replace(/(?<=.)\(캡스톤디자인\)$/, ''))}</b><small>${E(C[v[0]].p)}</small></button>` : '<span></span>'; }).join('')}`).join('')}</div>`;
}
export function view(me, t, D) {
  const S = ST[me.who], s = D.who[me.who], f = fileOf(D, me.who), M = majorOf(f, () => ctx.draw()), m = M && model(s, M, NOW), l = M ? picks(s, M, f.whole).slice(0, 4) : [], apps = store.load().apps.filter(a => a.who === me.who).reverse(), best = m && m.best >= 0 ? M.tracks[m.best] : null, on = store.server?.student;
  return `<div class="page home"><header class="hello"><h1>${E(S.n)} 학생의 ${termName(NOW)}</h1><p>${E(U[S.u].n)} ${E(S.m)}. 2024년 2학기에 맞춘 화면입니다.</p></header>
<div class="grid dash"><section class="box w7"><h2>이번 학기 시간표</h2><p class="s">빠져야 하는 수업을 누르면 그 날짜로 결석·결시 신고가 시작됩니다. 과목은 실제로 들은 것이고 교수와 요일은 지어낸 것입니다.</p>${table(me.who)}</section>
<div class="w5 pile"><section class="box ahead2"><h2>4학년에는 무엇을 들을까</h2>${!M ? `<p class="empty">${E(store.fail('major-') || '불러오는 중입니다.')}</p>` : `<p>${best ? `들은 과목은 <b>「${E(trackName(best))}」</b> 갈래 선배와 가장 비슷합니다.` : `${E(M.m.replace(' 전체', ''))} 선배의 기록에서 골랐습니다.`}</p><ol class="top3">${l.map(v => `<li><b>${E(v.c)}</b><span class="mt"><i style="width:${Math.round(v.score * 100)}%"></i></span><em>${Math.round(v.score * 100)}%</em></li>`).join('')}</ol><p class="s">이 과목을 남겨 둔 선배 가운데 나와 비슷한 사람이 4학년에 들은 비율(추정)입니다.</p><div class="act"><a class="btn go" href="#career/map">내 항로 보기</a><a class="btn" href="#career/next">추천 이유 보기</a></div>`}</section>
<section class="box"><h2>내 신고</h2>${apps.length ? `<ul class="mini">${apps.slice(0, 4).map(a => `<li><a href="#absence/list"><b>${E(a.type)}, ${E(R[a.r].short)}</b><small>${md(a.from)}</small></a><span class="chip ${a.dead ? 'no' : a.hold ? 'hold' : now(a) ? 'run' : 'ok'}">${state(a)}</span></li>`).join('')}</ul>` : '<p class="empty">낸 신고가 없습니다. 시간표에서 수업을 누르거나 새로 시작하세요.</p>'}<div class="act"><a class="btn" href="#absence/new">새로 신고하기</a></div></section>
<section class="box"><h2>쌓은 기록</h2><p>지금까지 ${s.rows.length}과목을 들었고 비교과에 ${s.club.length}번 갔습니다.</p>${on ? `<div class="act"><button type="button" id="again" ${live?.busy ? 'disabled' : ''}>${live?.busy ? '받는 중입니다' : '학교 API에서 지금 다시 받기'}</button></div>${live?.text ? `<p class="${live.bad ? 'bad' : 's'}" role="status">${E(live.text)}</p>` : ''}` : `<p class="s">학교 수강 자료를 ${E(D.made)}에 받아 정리한 것입니다.</p>`}</section></div></div></div>`;
}
document.addEventListener('click', async e => { const b = e.target.closest('button'), me = ctx?.me; if (!b || me?.role !== 'stu') return;
  if (b.dataset.miss) { report(b.dataset.miss, +b.dataset.on); ctx.go('absence', 'new'); }
  else if (b.id === 'again') { const at = live = { busy: 1 }; ctx.draw(); let v; try { const r = await store.post('student', { who: me.who }), s = ctx.data.who[me.who], a = JSON.stringify([...r.rows, ...r.later].map(x => x[0]).sort()), o = JSON.stringify([...s.rows, ...s.later].map(x => x[0]).sort()); v = { text: `방금 학교 API에서 ${N(r.n)}건을 ${r.ms / 1000}초 만에 받았습니다. ${a === o ? '화면의 기록과 같습니다.' : '화면의 기록과 달라 새 기록으로 바꾸었습니다.'}` }; if (a !== o) Object.assign(s, { rows: r.rows, later: r.later }); } catch (x) { v = { text: x.message, bad: 1 }; } if (live !== at) return; live = v; ctx.draw(); say(v.bad ? '받지 못했습니다' : '학교 API에서 받았습니다'); } });
