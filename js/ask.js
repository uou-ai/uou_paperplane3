// 말로 묻는 통계. 질문을 조건으로 바꾸고(parse), 조건으로 숫자를 계산한다(answer). 화면이 없어도 돌아가 시험에서 함께 쓴다.
// 노트북에서는 직접 적은 질문을 학교 AI가 조건으로 바꾸고, GitHub 주소에서는 여기 규칙만 쓴다. 어느 쪽이든 숫자는 answer가 계산한다.
import { firmOf } from './match.js';
export const EXAMPLES = ['HD현대중공업에 간 선배는 무엇을 준비했어?', '취업지원 비교과는 해마다 어떻게 바뀌었어?', '2025년에 비교과를 가장 많이 간 학부는?', '화학공학 졸업생은 어디로 갔어?', '전기전자공학 선배가 4학년에 많이 듣는 과목은?', '재료공학에서 배터리공학을 들은 선배는 몇 %야?', 'AI 과목을 듣는 졸업생은 늘었어?'];
const nf = v => Number(v).toLocaleString('ko-KR'), flat = s => s.toLowerCase().replace(/[\s·・,?!."'「」]/g, '');
const GROUP = [[/학습|공부|튜터|스터디/, 0], [/취업|채용|면접|자소서|자기소개서/, 1], [/진로/, 2], [/심리|상담|마음/, 3], [/창업/, 4]];
const NICK = { 공대: '공과대학', 경영대: '경영대학', 사과대: '사회과학대학', 인문대: '인문대학', 의대: '의과대학', 간호: '간호학과', 기계과: '기계공학부', 전기과: '전기공학부', 화공과: '화학공학부' };
const SHORT = { 컴공: 'IT융합', 기계과: '기계자동차공학', 기계공학: '기계자동차공학', 화공: '화학공학', 전기과: '전기전자공학', 전자과: '전기전자공학', 전기공학: '전기전자공학', 식영: '식품영양학', 산경: '산업경영공학', 조선과: '조선해양공학', 재료과: '재료공학', 건축과: '건축학', 간호: '간호학' }; // 학생들이 부르는 전공 이름
const WORK = [[/은행|증권|금융|보험|유통/, '유통·금융·서비스'], [/병원|의료|복지/, '의료·복지'], [/조선|해양/, '조선·해양'], [/공공|공기업|공무원|경찰|소방/, '공공·행정'], [/자동차|기계/, '자동차·기계'], [/화학|소재|정유/, '화학·소재'], [/전자|반도체|아이티|it/, '전기·전자·IT'], [/건설|건축|환경/, '건설·환경'], [/학교|교육|연구/, '교육·연구']];
const TOPIC = [[/인공지능|ai|에이아이|데이터/, 'AI·데이터'], [/코딩|프로그래밍|소프트웨어/, '코딩·소프트웨어'], [/창업|벤처/, '창업'], [/친환경|탄소|에너지|기후/, '친환경·에너지'], [/반도체|배터리|이차전지/, '반도체·배터리']]; // 과목 이름으로 나눈 주제(tools/build.mjs)
const CO = { 현대차그룹: '현대자동차그룹', 현대차: '현대자동차', 현대중공업: 'HD현대중공업', 현중: 'HD현대중공업', 현대미포: 'HD현대미포', 에쓰오일: 'S-OIL', 삼성전자: '삼성 계열', 삼성: '삼성 계열' }; // 회사를 줄여 부르는 이름. 5명 이상 간 회사와 계열만 있다(data/firms.json)
const long = l => [...l].sort((a, b) => b.length - a.length), josa = (w, a, b) => { const c = w.charCodeAt(w.length - 1) - 0xac00; return w + (c >= 0 && c <= 11171 && c % 28 ? a : b); };
// 질문에 나온 회사. 「울산대학교」는 학교를 가리키는 말로 더 많이 쓰이므로 취업했다는 말이 바로 이어질 때만 회사로 본다.
function firmIn(t, F) {
  if (!F || !/간|갔|가려|가고|가는|취업|입사|들어가|다니|선배|회사|직장/.test(t)) return ''; const c = long([...F.l, ...F.g].map(x => x.c)).find(n => t.includes(flat(n))) || CO[long(Object.keys(CO)).find(k => t.includes(k))] || '';
  return /^울산대학교$/.test(c) && !/울산대학교(에|로|으로)(간|갔|취업|입사)/.test(t) ? '' : c;
}
export function parse(q, { S, cube, F }) {
  const t = flat(q), since = /부터/.test(t), y = [...new Set((t.match(/20\d\d/g) || []).concat(/재작년|그러께|지지난해/.test(t) ? '2024' : [], /(?<!재)작년|(?<!지)지난해/.test(t) ? '2025' : [], /올해/.test(t) ? '2026' : []))].filter(v => cube.years.includes(v)), g = GROUP.find(([r]) => r.test(t))?.[1] ?? '';
  const u = long(cube.units.filter(Boolean)).find(n => t.includes(flat(n))) || Object.entries(NICK).find(([k]) => t.includes(k))?.[1] || '', short = m => { const n = flat(m.m).replace(/전공$|전체$/, ''), s = n.replace(/학$/, ''); return s.length > 1 ? s : n; }, nick = Object.entries(SHORT).find(([k]) => t.includes(k))?.[1], m = [...S.course.majors].sort((a, b) => short(b).length - short(a).length).find(m => t.includes(short(m))) || S.course.majors.find(m => m.m === nick + '전공');
  const co = firmIn(t, F); if (co) return { k: 'firm', c: co, m: m?.id || '', w: /비교과|프로그램|특강/.test(t) ? 'club' : /과목|수업|수강|강의|들은|들었|듣/.test(t) ? 'course' : '' };
  const f = /분야로?간|쪽으?로|쪽|업계|(으로|로|에|기관)간(선배|사람|졸업생)/.test(t) && !/어디로|어느분야|무슨분야|어떤분야/.test(t) && WORK.find(([r]) => r.test(t))?.[1] || '';
  if (!f && /어디로|어디가|취업처|회사|진출|직장|취업분야|어느분야|무슨분야|어떤분야/.test(t)) return { k: 'job', m: m?.id || '', u: m ? '' : S.job.col.some(c => c.n === u) ? u : '' };
  if (f) return { k: 'field', f };
  if (/과목|수업|수강|강의|들은|들었|듣는|듣나|이수|뭐들|들어/.test(t) && m && !/비교과/.test(t)) { const yy = t.match(/([1-4])학년/), h = t.match(/([12])학기/); return { k: 'course', m: m.id, c: '', t: yy ? (+yy[1] - 1) * 2 + (h ? +h[1] - 1 : 0) : '', wide: !!yy && !h }; }
  if (/과목|수업|강의|수강/.test(t) && !m && !/비교과|프로그램/.test(t)) { const p = TOPIC.find(([r]) => r.test(t))?.[1]; if (p) return { k: 'topic', t: p }; }
  if (!(y.length || u || g !== '' || /비교과|프로그램/.test(t))) return null;
  const by = /해마다|연도별|년도별|추이|변화|바뀌|늘었|줄었|매년/.test(t) || y.length > 1 || since ? 'y' : /어느(학부|대학|학과|단과)|(학부|대학|학과)별|가장많이간(학부|대학|학과|단과)|많이간(학부|대학)|(학부|대학)는\?*$|단과대중|제일많이|가장많이/.test(t) && !u ? 'u' : /종류|무슨비교과|어떤비교과/.test(t) ? 'g' : '';
  return { k: 'club', y: y.length === 1 && by !== 'y' ? y[0] : '', u, g, by, v: /연인원|몇번|횟수|번이나/.test(t) ? 'v' : 'who', col: /단과|대학/.test(t) && !/학부|학과/.test(t) };
}
// AI가 돌려준 조건도 여기서 한 번 더 확인한다. 자료에 없는 값이면 버린다.
export function valid(x, { S, cube, F }) {
  if (!x || typeof x !== 'object') return null; const M = S.course.majors, m = M.find(m => m.id === x.m || m.m === x.m || m.m === x.m + '전공')?.id || '', u = cube.units.includes(x.u) ? x.u : '', y = cube.years.includes(String(x.y || '')) ? String(x.y || '') : '', g = [0, 1, 2, 3, 4].includes(x.g) ? x.g : S.groups.includes(x.g) ? S.groups.indexOf(x.g) : '';
  if (x.k === 'firm') { const v = F && firmOf(F, x.c); return v ? { k: 'firm', c: v.c, m, w: ['club', 'course'].includes(x.w) ? x.w : '' } : null; }
  if (x.k === 'job') return { k: 'job', m, u: m ? '' : S.job.col.some(c => c.n === u) ? u : '' }; if (x.k === 'field' && S.fields.includes(x.f)) return { k: 'field', f: x.f };
  if (x.k === 'topic' && S.course.trend.l.some(v => v.k === x.t)) return { k: 'topic', t: x.t };
  if (x.k === 'course' && m) return { k: 'course', m, c: typeof x.c === 'string' ? x.c : '', t: Number.isInteger(x.t) && x.t >= 0 && x.t < 8 ? x.t : '', wide: !!x.wide };
  if (x.k === 'club') return { k: 'club', y, u, g, by: ['y', 'u', 'g'].includes(x.by) ? x.by : '', v: x.v === 'v' ? 'v' : 'who', col: !!x.col }; return null;
}
const FEW = '5명 미만이라 보여 줄 수 없습니다';
export async function answer(x, { S, cube, F, load }, q = '') {
  if (x.k === 'club') {
    const cell = (y, u, g) => cube.rows.find(r => r[0] === cube.years.indexOf(y) && r[1] === cube.units.indexOf(u) && r[2] === (g === '' ? 5 : g)), val = r => r ? r[x.v === 'v' ? 3 : 4] : null, unit = x.v === 'v' ? '번' : '명', gn = x.g === '' ? '비교과' : S.groups[x.g] + ' 비교과', un = x.u || '학교 전체', yn = x.y ? x.y + '년' : `${cube.years[0]}년부터`;
    const about = [un, x.y ? x.y + '년' : '모든 연도', gn, x.v === 'v' ? '참석 연인원' : '참석한 학생 수'].join(', '), note = x.by === 'y' ? '2021년은 3월부터, 2026년은 7월까지입니다.' : { 2021: '2021년은 3월부터입니다.', 2026: '2026년은 7월까지입니다.' }[x.y] || '';
    if (x.by === 'y') { const l = cube.years.filter(Boolean).map(y => [y + '년', val(cell(y, x.u, x.g))]).filter(v => v[1] != null); if (l.length < 2) return { text: `${un}의 ${gn} 자료는 연도로 나누면 ${FEW}.`, about, unit }; const full = l.filter(v => v[0] !== '2026년'), a = full.at(-2), b = full.at(-1); return { text: `${un} 학생이 ${gn}에 간 ${unit === '번' ? '횟수' : '인원'}은 ${a[0]} ${nf(a[1])}${unit}에서 ${b[0]} ${nf(b[1])}${unit}으로 ${b[1] < a[1] ? '줄었습니다' : b[1] > a[1] ? '늘었습니다' : '같습니다'}.`, l, unit, about: about.replace('모든 연도', '연도별'), note }; }
    if (x.by === 'u') { const cols = S.club.units.map(u => u.n), l = cube.units.filter(u => u && cols.includes(u) === !!x.col).map(u => [u, val(cell(x.y, u, x.g))]).filter(v => v[1]).sort((a, b) => b[1] - a[1]); if (!l.length) return { text: FEW + '.', about, unit }; return { text: `${yn} ${gn}에 가장 많이 간 ${x.col ? '단과대학은' : '학부는'} ${l[0][0]}(${nf(l[0][1])}${unit})이고, 다음은 ${l.slice(1, 3).map(v => `${v[0]}(${nf(v[1])}${unit})`).join(', ')}입니다.`, l, unit, on: l[0][0], about: about.replace(un, x.col ? '단과대학별' : '학부별'), note }; }
    if (x.by === 'g') { const l = S.groups.map((g, i) => [g, val(cell(x.y, x.u, i))]).filter(v => v[1]).sort((a, b) => b[1] - a[1]); if (!l.length) return { text: FEW + '.', about, unit }; return { text: `${yn} ${un} 학생이 가장 많이 간 비교과는 ${l[0][0]}(${nf(l[0][1])}${unit})입니다.`, l, unit, on: l[0][0], about: about.replace(gn, '종류별'), note }; }
    const r = cell(x.y, x.u, x.g); return { text: r ? `${yn} ${un} 학생 ${nf(r[4])}명이 ${gn}에 ${nf(r[3])}번 참석했습니다.` : `${un}의 ${yn} ${gn} 참석자는 ${FEW}.`, about, note };
  }
  if (x.k === 'firm') {
    const v = firmOf(F, x.c), mm = S.course.majors.find(m => m.id === x.m)?.m, g = mm ? v.m.find(g => g.m === mm) : null, a = g || v.all, size = (n, a) => n == null ? `${nf(a)}명 이상` : `${nf(n)}명`, to = `${v.c}${/계열$/.test(v.c) ? '로' : josa(v.c, '으로', '로').slice(v.c.length)}`, note = '회사명이 등록된 2024년 2월~2025년 2월 졸업생만 셉니다.', co = v.c;
    if (mm && !g) return { text: `${to} 간 ${mm} 졸업생은 ${FEW}.`, about: `${v.c}, ${mm}`, note, co };
    if (x.w === 'course') { const h = g || v.m[0], l = h ? [...h.c].sort((p, q) => q[3] - p[3]).slice(0, 10).map(c => [c[0], c[3]]) : []; return l.length ? { text: `${to} 간 ${h.m} 졸업생이 많이 들은 전공 과목은 ${l.slice(0, 3).map(c => `${c[0]}(${c[1]}%)`).join(', ')}입니다.`, l, unit: '%', on: l[0][0], about: `${v.c}, ${h.m}, 들은 전공 과목`, note, co } : { text: `과목으로 나누면 ${FEW}.`, about: v.c, note, co }; }
    if (x.w === 'club') { const top = a.top.length > 0, l = top ? a.top.map(c => [c[0], c[1]]) : a.kind.map(([k, n, p]) => [`${S.groups[k]} ${n}`, p]); return l.length ? { text: `${to} 간 ${mm ? mm + ' ' : ''}졸업생이 많이 간 비교과${top ? '는' : ' 종류는'} ${l.slice(0, 3).map(c => `${c[0]}(${c[1]}%)`).join(', ')}입니다.`, l, unit: '%', on: l[0][0], about: `${v.c}, ${mm || '모든 전공'}, 함께 간 비교과`, note, co } : { text: `같은 비교과에 함께 간 졸업생은 ${FEW}.`, about: v.c, note, co }; }
    const job = a.v.find(w => w[0] === 1)?.[1], l = v.m.map(g => [g.m, g.n ?? g.a]), did = [a.away[0] != null && `${a.away[0]}%가 장기현장실습을 했고`, job != null && `취업지원 비교과에 평균 ${job}번 갔습니다`].filter(Boolean), end = did.length ? ` ${did.join(', ').replace(/했고$/, '했습니다')}.` : '';
    if (g) return { text: `${to} 간 ${mm} 졸업생은 ${size(g.n, g.a)}입니다.${end}`, l: g.kind.map(([k, n, p]) => [`${S.groups[k]} ${n}`, p]), unit: '%', about: `${v.c}, ${mm}, 간 비교과 종류`, note, co };
    return { text: `${to} 간 졸업생은 ${size(v.n, v.a)}입니다.${v.m.length === 1 && v.n && v.n === v.m[0].n ? ` 모두 ${v.m[0].m}입니다.` : v.m.length ? ` ${v.m.slice(0, 3).map(g => `${g.m} ${size(g.n, g.a)}`).join(', ')}${v.m.length > 1 ? ' 순으로 많습니다' : '이 가장 많습니다'}.` : v.u.length ? ` 단과대학으로 묶으면 ${v.u.map(u => `${u[0]} ${size(u[1], u[2])}`).join(', ')}입니다.` : ' 전공마다 5명이 안 되어 나누어 보여 주지 않습니다.'}${end}`, l: v.rest ? [...l, ['다른 전공', v.rest]] : l, unit: '명', about: `${v.c}, 어느 전공에서 갔나`, note, co };
  }
  if (x.k === 'field') { const w = S.job.who.find(w => w.f === x.f), about = `진출 분야, ${x.f}`, note = '회사명이 등록된 2024년 2월~2025년 2월 졸업생만 셉니다.'; return w ? { text: `${x.f} 분야로 간 졸업생은 ${nf(w.n)}명입니다. 취업지원 비교과에 평균 ${w.job}번 갔고${w.away ? `, ${w.away}%가 장기현장실습을 했습니다` : ''}.`, l: w.m, unit: '명', about, note } : { text: `${x.f} 분야로 간 졸업생이 적어 보여 줄 수 없습니다.`, about, note }; }
  if (x.k === 'topic') { const T = S.course.trend, v = T.l.find(v => v.k === x.t), n = T.y.length - 1, go = l => l[0] === l[n] ? `${l[n]}%로 같습니다` : `${l[0]}%에서 ${l[n]}%로 ${Math.abs(l[n] - l[0]) <= 2 ? '거의 같습니다' : l[n] > l[0] ? '늘었습니다' : '줄었습니다'}`; return { text: `${v.k} 과목을 하나라도 들은 졸업생은 ${T.y[0]}년 졸업생과 ${T.y[n]}년 졸업생을 견주면 ${go(v.all)}.${v.own[0] == null || v.own[n] == null ? '' : ` 전공 과목만 세면 ${go(v.own)}.`}`, l: T.y.map((y, i) => [y + '년 졸업', v.all[i]]).filter(r => r[1] != null), unit: '%', about: `졸업 연도별, ${v.k} 과목을 들은 비율`, note: `과목 이름에 든 낱말로 셌습니다(${v.top.slice(0, 3).join(', ')} 등).` }; }
  if (x.k === 'job') {
    const note = '회사명이 등록된 2024년 2월~2025년 2월 졸업생만 셉니다.'; let l, name, rest; if (x.m) { const M = await load(x.m); l = M.job.l; rest = M.job.rest; name = M.m; } else if (x.u) { const c = S.job.col.find(c => c.n === x.u); l = c.l; rest = c.rest; name = c.n; } else { l = S.job.f.l; rest = S.job.f.rest; name = '학교 전체'; }
    const s = l.filter(v => !/알 수 없/.test(v[0])), about = `${name}, 졸업하고 간 분야`; if (!s.length) return { text: `${josa(name, '은', '는')} 분야마다 ${FEW}.`, about, note }; return { text: `${name} 졸업생은 ${s.slice(0, 3).map(v => `${v[0]}(${v[1]}명)`).join(', ')} 분야로 많이 갔습니다.`, l: rest ? [...l, ['그 밖', rest]] : l, unit: '명', on: s[0][0], about, note };
  }
  if (x.k === 'course') {
    const M = await load(x.m), t = flat(q), hit = long(M.items.map(i => i.c)).find(c => flat(c).length > 2 && (x.c ? flat(c) === flat(x.c) : t.includes(flat(c)) && !flat(M.m).startsWith(flat(c)))), i = hit && M.items.find(v => v.c === hit), note = `${M.m} 졸업생 ${nf(M.n)}명의 기록입니다.`;
    if (i) return { text: `${M.m} 졸업생의 ${i.p}%가 ${josa(i.c, '을', '를')} 들었습니다. 주로 ${Math.floor(i.t / 2) + 1}학년 ${i.t % 2 + 1}학기에 듣습니다.`, l: i.b.map(([t, p]) => [`${Math.floor(t / 2) + 1}학년 ${t % 2 + 1}학기`, p]), unit: '%', about: `${M.m}, ${i.c}, 학기별 이수 비율`, note };
    const T = x.t === '' ? null : x.wide ? [x.t, x.t + 1] : [x.t], l = M.items.filter(i => i.k <= 2).map(i => [i.c, T ? Math.max(0, ...i.b.filter(b => T.includes(b[0])).map(b => b[1])) : i.p]).filter(v => v[1]).sort((a, b) => b[1] - a[1]).slice(0, 10), when = T ? (x.wide ? `${x.t / 2 + 1}학년에` : `${Math.floor(x.t / 2) + 1}학년 ${x.t % 2 + 1}학기에`) : '졸업까지';
    return l.length ? { text: `${M.m} 선배가 ${when} 가장 많이 들은 전공 과목은 ${l.slice(0, 3).map(v => `${v[0]}(${v[1]}%)`).join(', ')}입니다.`, l, unit: '%', on: l[0][0], about: `${M.m}, ${when} 들은 전공 과목`, note } : { text: `${FEW}.`, about: M.m, note };
  }
  return null;
}
