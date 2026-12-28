// 개인별 기록(private/)을 읽어 계산하기 좋은 모양으로 바꾼다. 이 파일이 다루는 자료는 이 노트북 밖으로 나가지 않는다.
import fs from 'node:fs';
const DIR = new URL('../private/', import.meta.url), lines = f => fs.existsSync(new URL(f, DIR)) ? fs.readFileSync(new URL(f, DIR), 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l)) : [];
export const clubs = () => fs.readdirSync(new URL('clubs/', DIR)).filter(f => f.endsWith('.jsonl')).sort().flatMap(f => lines('clubs/' + f));
export const grads = () => lines('grads.jsonl').filter(g => g.rows.length).map(person);
export const samples = () => JSON.parse(fs.readFileSync(new URL('samples.json', DIR), 'utf8')).map(s => ({ ...person({ ...s, adm: s.hag.slice(0, 4), co: '' }), hag: s.hag }));

/* 과목 */
// 회차나 학기만 다른 실습은 한 이름으로 묶는다(장기현장실습I-1, I-2 → 장기현장실습). 같은 과목인데 적는 법만 바뀐 것도 맞춘다:
// 로마 숫자 글자(Ⅱ → II), 소문자 l로 적은 것(디자인ll → 디자인II), 뒤에 붙은 '(캡스톤디자인)'(같은 과목이 2023년쯤부터 이렇게 바뀌었고, 둘 다 들은 사람이 없다).
export const course = n => n.trim().replace(/[Ⅰ-Ⅻ]/g, c => c.normalize('NFKC')).replace(/\s+/g, ' ').replace(/(?<=.)\s?\(캡스톤디자인\)$/, '').replace(/(?<=[가-힣])l{1,3}$/, s => 'I'.repeat(s.length)).replace(/^장기현장실습.*/, '장기현장실습').replace(/^단기현장실습.*/, '단기현장실습').replace(/^(산업체|자율)?현장실습.*/, '현장실습').replace(/^융합캡스톤디자인.*/, '융합캡스톤디자인').replace(/^해외인턴십.*/, '해외인턴십').replace(/^사회봉사.*/, '사회봉사').replace(/^온라인공개강좌.*/, '온라인공개강좌').trim();
// 같은 전공에서 이름만 바뀐 과목. 한쪽에 「및실습」이나 번호 I만 더 붙었고, 같은 학기에 열렸고, 한 해에 두 이름이 함께 쓰이지 않았고, 둘 다 들은 사람이 거의 없다. 요즘 쓰는 이름으로 모은다.
// 자료를 새로 받아 npm run build를 하면 같은 조건으로 다시 찾아(renamed) 이 표에 없는 쌍을 알려 준다.
export const SAME = {
  IT융합전공: { 논리회로및실험: '논리회로', 모바일프로그래밍및실험: '모바일프로그래밍', 시스템프로그래밍및실험: '시스템프로그래밍', 자료구조및실험: '자료구조', 프로그래밍응용및실험: '프로그래밍응용' },
  식품영양학전공: { 식사요법: '식사요법및실습', 식생활관리및실습: '식생활관리', 영양판정및실습: '영양판정' },
  산업경영공학전공: { 경영과학및실습: '경영과학' }, 재료공학전공: { 금속재료I: '금속재료' }, 화학공학전공: { 화공열역학I: '화공열역학' }, 주거환경학전공: { 실내디자인세미나I: '실내디자인세미나' }, 행정학전공: { 행정학원서강독: '행정학원서강독I' },
};
export function renamed(l, min = 5) {
  const M = new Map(), sum = o => Object.values(o).reduce((a, b) => a + b, 0), big = o => Object.entries(o).sort((a, b) => b[1] - a[1])[0][0]; for (const g of l) for (const a of g.all) if (major(a.k)) { const o = M.get(a.c) || { who: new Set(), y: {}, s: {} }, [y, s] = a.raw; o.who.add(g.h); o.y[y] = (o.y[y] || 0) + 1; o.s[s] = (o.s[s] || 0) + 1; M.set(a.c, o); }
  const names = [...M].filter(([, o]) => o.who.size >= min).map(x => x[0]).sort(), out = []; for (const a of names) for (const b of names) {
    if (a.length >= b.length || !b.startsWith(a) || !(/^(및|와|과)(실습|실험|연습)$/.test(b.slice(a.length)) || b.slice(a.length) === 'I' && !/[IVX]$/.test(a))) continue; const A = M.get(a), B = M.get(b), both = [...A.who].filter(h => B.who.has(h)).length, ys = [...new Set([...Object.keys(A.y), ...Object.keys(B.y)])], mix = ys.reduce((q, y) => q + Math.min(A.y[y] || 0, B.y[y] || 0), 0);
    if (big(A.s) === big(B.s) && both <= Math.max(1, Math.min(A.who.size, B.who.size) * .1) && mix <= (sum(A.y) + sum(B.y)) * .05) out.push([a, b]); } return out;
}
export const KINDS = ['전공필수', '전공선택', '복수전공', '기초', '교양', '그 밖'];
export const kind = s => /복수|부전공/.test(s) ? 2 : /전공필수/.test(s) ? 0 : /전공/.test(s) ? 1 : /기초/.test(s) ? 3 : /교양/.test(s) ? 4 : 5;
export const major = k => k <= 2; // 전공으로 치는 이수구분(복수전공 포함)
export const capstone = g => g.all.some(a => /캡스톤/.test(a.raw[4])); // 이름에서 뺀 '(캡스톤디자인)'까지 센다

// 몇 번째 정규학기인지로 학년을 센다(휴학한 해는 건너뜀). 0 = 1학년 1학기, 7 = 4학년 2학기와 그 뒤.
// 학기 코드는 1·2가 정규학기이고, 3·5는 그해 1학기 뒤, 4·6은 2학기 뒤에 붙인다. 편입생(인정학점이 있고 정규학기가 5개 이하)은 3학년부터 센다.
export function person(g) {
  const reg = [...new Set(g.rows.filter(r => r[0] !== '0000' && (r[1] === '1' || r[1] === '2')).map(r => r[0] + r[1]))].sort(), moved = reg.length <= 5 && g.rows.some(r => r[0] === '0000');
  const at = r => { const key = r[0] + ('135'.includes(r[1]) ? '1' : '2'); return Math.min(7, Math.max(0, reg.filter(v => v <= key).length - 1) + (moved ? 4 : 0)); };
  const same = SAME[g.major] || {}, list = new Map(), all = []; for (const r of g.rows) { if (r[0] === '0000' || /인정학점/.test(r[4])) continue; const n = course(r[4]), c = same[n] || n, k = kind(r[3]), t = at(r); all.push({ c, k, t, raw: r }); const o = list.get(c); if (!o || o.t > t) list.set(c, { k, t }); }
  // 달(yyyymm)을 학기로 바꾼다. 비교과를 몇 학년 때 했는지 셀 때 쓴다. 3~8월은 1학기, 9~2월은 2학기로 본다.
  const when = ym => { const y = +ym.slice(0, 4), m = +ym.slice(4, 6), key = m >= 9 ? y + '2' : m <= 2 ? y - 1 + '2' : y + '1', i = reg.filter(v => v <= key).length - 1; return i < 0 ? null : Math.min(7, i + (moved ? 4 : 0)); };
  return { h: g.h, adm: +g.adm, col: g.col, dept: g.dept, major: g.major, grad: g.grad, co: g.co === '미상' ? '' : g.co, reg, moved, list, all, when };
}

/* 셈 */
export const tally = (l, f) => { const o = new Map(); for (const x of l) { const k = f(x); if (k != null && k !== '') o.set(k, (o.get(k) || 0) + 1); } return [...o].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)); };
export const uniq = (l, f = x => x) => new Set(l.map(f)).size, by = (l, f) => { const o = new Map(); for (const x of l) { const k = f(x); o.has(k) ? o.get(k).push(x) : o.set(k, [x]); } return o; };
export const pct = (a, b) => b ? Math.round(a / b * 100) : 0, r1 = v => Math.round(v * 10) / 10;

/* 비교과 */
export const GROUPS = ['학습역량', '취업지원', '진로지원', '심리지원', '창업지원'];
const parts = s => s.match(/^([가-힣]+)\s-\s(학습법 향상|[가-힣]+)\s*(?:<[^>]*>)?\s*(.*)$/) || [, '', '', s];
export const group = s => Math.max(0, ['학습', '취업', '진로', '심리', '창업'].findIndex(k => parts(s)[1].startsWith(k)));
export const sub = s => parts(s)[2] || '그 밖';
// 이름에서 종류와 '(2025-1학기)' 같은 머리말, 사람 이름을 뺀다. '(간호학과, 홍길동)' → '(간호학과)', '홍길동 교수' → '교수'
// 규칙으로 못 거르는 이름은 눈으로 찾아 private/names.txt에 한 줄씩 적어 두면 함께 뺀다. 이름 목록이므로 GitHub에 올리지 않는다.
const NAMES = fs.existsSync(new URL('names.txt', DIR)) ? fs.readFileSync(new URL('names.txt', DIR), 'utf8').split('\n').map(s => s.trim()).filter(Boolean) : [];
export const named = s => NAMES.filter(n => new RegExp(`(?<![가-힣])${n}(?![가-힣])|${n} ?(교수|님)`).test(s));
const drop = NAMES.length ? new RegExp(`(?<![가-힣])(${NAMES.join('|')})(?![가-힣])(\\s?(총장님?|교수님?|사원|책임매니저|본부장|대표|강사))?`, 'g') : null;
export const clean = s => { let t = parts(s)[3].replace(/\(?\s*(?:T\.?|☎|연락처\s*:?)?\s*\b0\d{1,2}[-.)\s]?\d{3,4}[-.\s]?\d{4}\b\s*\)?/g, ' ').replace(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, ' ').replace(/^(?:\(*\s*20\d\d-?\s?[^)]{0,14}\)+\s*)+/, '')
  .replace(/\(([^(),]*),\s*[가-힣]{2,4}(?:\s*,\s*[가-힣]{2,4})*\s*(?:교수님?|선생님?)?\)/g, '($1)')
  .replace(/(학과|학부|전공)[가-힣]{2,4}(교수)님?(?=\)|$)/g, '$1')
  .replace(/(^|[\s(\[:_/,-])[가-힣]{2,4}\s?(교수|강사|대표|작가|박사|소장|원장|아나운서|변호사|회계사|노무사|감독|기자)(님)?(?=[\s)\]_,:'"”’\/]|$)/g, (m, a, b, c, i, all) => /(대학교|기술원)\s?교수$/.test(all.slice(0, i + m.length)) ? m : a + b);
  if (drop) t = t.replace(drop, '');
  t = t.replace(/[(\[][\s,/]*[)\]]/g, '').replace(/[\s,/]+([)\]])/g, '$1').replace(/([(\[])[\s,/]+/g, '$1').replace(/[\s,_/-]+$/, '').trim();
  return t.replace(/^(.+?) - (.+)$/, (m, a, x) => { const b = x.replace(/^20\d\d-(?:\d|여름|겨울)[^\s)]*\s+/, ''); return b.includes(a) ? b : a.includes(b) ? a : a + ' - ' + b; }).replace(/\s+/g, ' ').replace(/[\s_-]+$/, '').trim() || '이름 없음'; };
