import { $, E, N, PLANE, say } from './ui.js';
import * as store from './store.js';
import { PEOPLE, TEAMS, byId } from './people.js';
import * as home from './home.js';
import * as absence from './absence.js';
import * as career from './career.js';
import * as stat from './stat.js';
import * as admin from './admin.js';
const all = () => true, MENU = { home: ['내 학기', home, me => me.role === 'stu'], absence: ['결석결시신고', absence, all], career: ['취업길라잡이', career, all], stats: ['통계', stat, all], admin: ['관리', admin, me => me.role === 'admin'] };
let me = byId(store.session.get()), side = 'stu', team = 0, data = null, fail = '', news = 0;

const first = p => p.role === 'stu' ? 'home' : p.role === 'admin' ? 'stats' : 'absence';
const route = () => { const [m, t] = location.hash.slice(1).split('/'); return { m: me && Object.hasOwn(MENU, m) && MENU[m][2](me) ? m : me ? first(me) : '', t: t || '' }; };
export const go = (m, t = '') => { const h = '#' + m + (t ? '/' + t : ''); if (location.hash === h) draw(); else location.hash = h; };

const card = p => { const n = absence.count(p); return `<li><button type="button" data-in="${p.id}"><b>${E(p.name)}</b><small>${p.id}${n ? ` <em>${p.role === 'stu' ? '소식' : '할 일'} ${n}건</em>` : ''}</small><span>${E(p.desc)}</span></button></li>`; };
// 처음 온 사람이 세 가지 기능을 순서대로 볼 수 있게 계정과 화면을 함께 정해 둔 길
const TOUR = [['20990002', 'home', '결석·결시 신고', '학생 박새봄', '시간표에서 빠질 수업을 누르면 신고서가 채워집니다'], ['20990002', 'career/job', '선배가 간 직장', '학생 박새봄', '회사를 누르면 선배가 들은 과목과 비교과가 나옵니다'], ['admin', 'stats/all', '통계에 물어보기', '관리자', '보기 질문을 누르면 그래프로 답합니다']].filter(t => byId(t[0]));
function login(err = '') {
  document.title = '로그인 - 종이비행기'; const kids = PEOPLE.filter(p => p.role === 'stu'), J = data?.job;
  const who = side === 'stu' ? `<ul>${kids.map(card).join('')}</ul>` : `<div class="pickrow" role="group" aria-label="소속 고르기">${TEAMS.map(([n, l], i) => { const k = l.reduce((a, p) => a + absence.count(p), 0); return `<button type="button" data-team="${i}" aria-pressed="${i === team}">${E(n)}${k ? ` <em>${k}</em>` : ''}</button>`; }).join('')}</div><p class="s">${team < 7 ? '신고가 거쳐 가는 순서입니다.' : ''}</p><ul>${TEAMS[team][1].map(card).join('')}</ul>`;
  $('#app').innerHTML = `<main class="login"><div class="sky"><div class="say"><h1>${PLANE}종이비행기</h1><p>먼저 간 선배의 길을 보고<br>다음 학기를 정합니다</p></div>
<div class="routes">${J ? stat.skyFlow(data) : ''}</div><p class="src">${J ? `울산대학교 졸업생이 단과대학에서 간 분야입니다. 회사명이 등록된 ${N(J.reg)}명을 5명 이상씩 묶었습니다.` : ''}</p></div>
<div class="gate"><h2>로그인</h2><div class="tabs" role="tablist">${[['stu', '학생'], ['staff', '교직원']].map(([k, n]) => `<button type="button" role="tab" aria-selected="${side === k}" data-side="${k}">${n}</button>`).join('')}</div>
<form id="lf"><label class="f">${side === 'stu' ? '학번' : '교번 또는 직번'}<input id="uid" name="uid" autocomplete="off" required placeholder="${side === 'stu' ? '예: 20990001' : '예: P101'}"></label><label class="f">비밀번호<input id="upw" name="upw" type="password" autocomplete="off" required placeholder="연습용 ${store.PASSWORD}"></label><button class="go">로그인</button></form><p class="bad" role="alert" ${err ? '' : 'hidden'}>${E(err)}</p>
<div class="quick tour"><h3>처음이라면 이 순서로 둘러보세요</h3><ul>${TOUR.map((t, i) => `<li><button type="button" data-tour="${i}"><b>${i + 1}. ${t[2]}</b><small>${t[3]}</small><span>${t[4]}</span></button></li>`).join('')}</ul></div>
<div class="quick"><h3>계정을 누르면 바로 들어갑니다</h3>${who}</div>
<p class="s foot">울산대학교 AI 해커톤 8조 시제품이며 학교 공식 사이트가 아닙니다. 사람 이름과 번호, 교수, 시간표는 지어낸 것이고, 수강·비교과·취업 기록은 학교가 해커톤용으로 준 자료입니다. 실제 학번과 UWINS 비밀번호는 넣지 마세요. 신고는 이 브라우저에만 저장되므로 신고와 승인을 같은 브라우저에서 해야 이어집니다.</p></div></main>`;
}
function draw() {
  if (!me) return login();
  const { m, t } = route(), n = absence.count(me), mod = MENU[m][1];
  news = absence.unread(me).length; document.title = (news ? `(${absence.news(me)[0]} ${news}) ` : '') + MENU[m][0] + ' - 종이비행기';
  const at = m + '/' + t, keep = $('#main')?.dataset.at === at ? scrollY : 0, wide = document.body.classList.contains('slim'), open = [...document.querySelectorAll('#main details')].map(d => d.open), same = $('#main')?.dataset.at === at;
  let body; try { body = m !== 'absence' && !data ? `<div class="page"><p class="empty">${E(fail || '자료를 불러오는 중입니다.')}</p></div>` : mod.view(me, t, data); } catch (e) { console.error(e); body = '<div class="page"><p class="empty">화면을 그리지 못했습니다. 새로 고쳐 주세요.</p></div>'; }
  $('#app').innerHTML = `<div class="shell"><nav class="side" aria-label="메뉴"><a class="logo" href="#${first(me)}">${PLANE}<span>종이비행기</span></a>
<ul>${Object.entries(MENU).filter(([, v]) => v[2](me)).map(([k, [nm]]) => `<li><a href="#${k}" ${k === m ? 'aria-current="page"' : ''} title="${nm}"><i>${ICON[k]}</i><span>${nm}</span>${k === 'absence' && n ? `<b aria-label="처리할 일 ${n}건">${n}</b>` : ''}</a></li>`).join('')}</ul>
<div class="who"><p><b>${E(me.name)}</b><br><small>${E(me.desc)}</small></p><button type="button" id="slim" aria-pressed="${wide}"><i>${ICON.slim}</i><span>메뉴 접기</span></button><button type="button" id="out"><i>${ICON.out}</i><span>로그아웃</span></button></div></nav>
<main id="main" data-at="${E(at)}">${absence.banner(me)}${body}<footer>AI 해커톤 8조 시제품이며 학교 공식 사이트가 아닙니다. 사람 이름과 번호, 교수, 시간표, 신고는 지어낸 것이고 수강·비교과·취업 기록은 학교가 준 자료입니다. 신고와 계획은 이 브라우저에만 저장됩니다.</footer></main></div>`;
  if (same) document.querySelectorAll('#main details').forEach((d, i, l) => { if (l.length === open.length && open[i]) d.open = true; }); // 다시 그려도 펼쳐 둔 표는 그대로 둔다
  mod.after?.(me, t, data); scrollTo(0, keep);
}
const I = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICON = { home: I('<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 5v15M15 10v10"/>'), absence: I('<path d="M6 3h9l4 4v14H6zM15 3v4h4M9 12h7M9 16h5"/>'), career: I('<path d="M3 20c4 0 4-7 8-7s3 3 6 0 1-7 4-9M17 4h4v4"/>'), stats: I('<path d="M4 20V4M4 20h16M8 16v-4M12 16V8M16 16v-6"/>'), admin: I('<path d="M4 6h10M18 6h2M4 12h2M10 12h10M4 18h8M16 18h4"/><circle cx="16" cy="6" r="2"/><circle cx="8" cy="12" r="2"/><circle cx="14" cy="18" r="2"/>'), slim: I('<path d="M4 4v16M20 12H9M13 8l-4 4 4 4"/>'), out: I('<path d="M10 4H5v16h5M9 12h11M16 8l4 4-4 4"/>') };

function enter(p, to) { me = p; store.session.set(p.id); for (const [, m] of Object.values(MENU)) m.enter?.(p); if (to) go(...to.split('/')); else go(first(p)); scrollTo(0, 0); }
document.addEventListener('submit', e => { if (e.target.id !== 'lf') return; e.preventDefault(); const p = byId($('#uid').value), ok = $('#upw').value === store.PASSWORD, id = $('#uid').value;
  if (!p || !ok) { login(!p ? '없는 번호입니다. 아래 계정에서 골라 주세요.' : '비밀번호가 다릅니다. 연습용 비밀번호를 확인해 주세요.'); $('#uid').value = id; $(p ? '#upw' : '#uid').focus(); return; }
  if ((p.role === 'stu') !== (side === 'stu')) { login(p.role === 'stu' ? '학생 번호입니다. 「학생」에서 로그인해 주세요.' : '교직원 번호입니다. 「교직원」에서 로그인해 주세요.'); return; } enter(p); });
document.addEventListener('click', e => { const b = e.target.closest('button,a'); if (!b) return;
  if (b.dataset.side) { side = b.dataset.side; login(); $(`[data-side=${side}]`).focus(); } else if (b.dataset.team) { team = +b.dataset.team; const y = scrollY; login(); scrollTo(0, y); $(`[data-team="${team}"]`).focus({ preventScroll: true }); } else if (b.dataset.tour) { const t = TOUR[+b.dataset.tour]; enter(byId(t[0]), t[1]); } else if (b.dataset.in) enter(byId(b.dataset.in));
  else if (b.id === 'out') { if (career.dirty?.() && !confirm('저장하지 않은 계획이 있습니다. 로그아웃할까요?')) return; me = null; store.session.set(null); history.replaceState(null, '', location.pathname + location.search); login(); scrollTo(0, 0); }
  else if (b.id === 'slim') { document.body.classList.toggle('slim'); b.setAttribute('aria-pressed', document.body.classList.contains('slim')); } });
const ctx = { get me() { return me; }, get data() { return data; }, get tab() { return route().t; }, get menu() { return route().m; }, draw, go, say };
for (const [, m] of Object.values(MENU)) m.init(ctx);
addEventListener('hashchange', () => { draw(); scrollTo(0, 0); }); store.watch(() => { if (!me) return; const was = news; draw(); if (news > was) say(absence.news(me)[1]); });
store.fresh(() => { const b = document.createElement('div'); b.id = 'fresh'; b.setAttribute('role', 'status'); b.innerHTML = '<span>새 화면이 올라왔습니다. 새로고침해야 신고와 승인이 이어집니다.</span><button type="button">새로고침</button>'; b.querySelector('button').onclick = () => location.reload(); document.body.prepend(b); });
for (const w of [820, 1179]) matchMedia(`(max-width:${w}px)`).addEventListener('change', () => { if (me) draw(); }); // 배치가 바뀌는 폭을 지나면 그래프를 다시 그린다
addEventListener('beforeunload', e => { if (career.dirty?.()) e.preventDefault(); });
draw(); store.open().then(d => { data = d; }, e => { fail = '자료를 불러오지 못했습니다. ' + e.message; }).then(draw);
