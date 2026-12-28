// 뜻으로 찾기에 쓸 자료를 만든다. npm run topics
// 1) 과목과 비교과 이름을 학교 AI의 임베딩 모델로 숫자로 바꿔 private/에 둔다(이미 바꾼 이름은 다시 보내지 않는다).
// 2) 자주 찾을 주제는 미리 찾아 data/topics.json에 둔다. GitHub 주소에서는 이 결과를 보여 준다.
// 3) 회사에서 하는 일(직무)마다 가까운 전공 과목을 골라 data/roles.json에 둔다. 사람에게 직무를 붙이는 것이 아니라 과목을 나누는 표다.
//    이 표는 npm run topics -- roles로 따로 만든다(물을 때마다 몇 과목이 달라지므로 필요할 때만). 다 만든 뒤에는 npm run firms를 다시 한다.
import fs from 'node:fs';
import { embed, sort } from '../server/ai.mjs';
import { DIM, has, load, save, search, shape, unit } from '../server/find.mjs';
const DATA = new URL('../data/', import.meta.url), read = f => JSON.parse(fs.readFileSync(new URL(f, DATA), 'utf8')), S = read('school.json'), B = read('programs.json');
const C = new Map(), P = new Map();
for (const f of S.course.majors) { if (f.whole) continue; for (const i of read(`major-${f.id}.json`).items) { if (i.k > 3 || i.z || i.c === '이름 없음') continue; const o = C.get(i.c) || []; o.push([f.m, i.p, f.n]); C.set(i.c, o); } }
for (const [y, l] of Object.entries(B.years)) for (const p of l) { const o = P.get(p[0]) || { g: p[1], s: p[2], y, v: 0 }; if (y > o.y) o.y = y; o.v += p[5]; P.set(p[0], o); }
const list = [...[...C].map(([n, m]) => { const top = m.sort((a, b) => b[1] * b[2] - a[1] * a[2]).slice(0, 2).map(([a, p]) => [a, p]); return { t: 'c', n, m: top, s: `${n} (${top.map(x => x[0]).join(', ')} 과목)` }; }), ...[...P].map(([n, o]) => ({ t: 'p', n, g: o.g, y: o.y, v: o.v, s: `${n} (${S.groups[o.g]} 비교과)` }))];
const old = new Map(); if (has()) { const o = load(); o.list.forEach((x, i) => old.set(x.s, o.vec.subarray(i * DIM, (i + 1) * DIM))); }
const vec = new Float32Array(list.length * DIM), need = []; list.forEach((x, i) => { const v = old.get(x.s); v ? vec.set(v, i * DIM) : need.push(i); });
const jobs = []; for (let i = 0; i < need.length; i += 64) jobs.push(need.slice(i, i + 64)); let done = 0;
await Promise.all([...Array(4)].map(async () => { while (jobs.length) { const l = jobs.shift(), e = await embed(l.map(i => list[i].s)); l.forEach((i, j) => vec.set(unit(e[j]), i * DIM)); done += l.length; } }));
save(list, vec); console.log(`과목 ${C.size}, 비교과 ${P.size}, 새로 바꾼 이름 ${done}`);
if (!process.argv.includes('roles')) {
  const TOPICS = { '배터리·이차전지': '배터리와 이차전지 소재, 전지 회사에서 일하기', '반도체': '반도체 소자와 공정, 반도체 회사에서 일하기', '인공지능·데이터': '인공지능, 머신러닝, 파이썬, 빅데이터 분석', '자동차·모빌리티': '자동차 구조와 설계, 현대자동차 같은 자동차 회사에서 일하기', '조선·해양': '선박 설계와 해양 구조물, 조선소에서 일하기', '로봇·자동화': '로봇, 자동제어, 스마트공장 자동화', '친환경 에너지': '수소와 신재생에너지, 탄소중립', '바이오·의약': '생명과학, 신약과 바이오 의약품 개발', '식품·영양': '식품 가공과 영양 관리, 급식', '돌봄·복지': '사회복지, 아동과 노인 돌봄', '디자인·콘텐츠': '시각디자인, 영상과 콘텐츠 만들기', '마케팅·유통': '마케팅, 브랜드, 유통과 광고', '회계·금융': '회계, 세무, 은행과 금융 투자', '공무원·공공기관': '공무원 시험과 공공기관, 공기업 취업', '글쓰기·발표': '글쓰기와 발표 능력 키우기', '자기소개서·면접': '자기소개서 쓰기와 면접 준비', '토익·영어회화': '토익 점수와 영어 회화', '창업': '창업 아이디어와 사업 계획' };
  const out = []; for (const [k, q] of Object.entries(TOPICS)) out.push({ k, ...shape(await search(q, 6)) });
  fs.writeFileSync(new URL('topics.json', DATA), JSON.stringify({ made: S.made, list: out })); console.log('주제', out.length, fs.statSync(new URL('topics.json', DATA)).size + '바이트'); process.exit();
}
const ROLES = {
  '설계': '기계, 선박, 건물, 제품을 설계하고 도면을 그리는 일', '생산·공정': '공장에서 제품을 만들고 생산 계획과 제조 공정을 관리하는 일', '품질·안전': '제품과 식품의 품질과 위생을 검사하고 산업 안전을 관리하는 일',
  '전기·제어': '전력 설비와 전기 기기를 다루고 자동 제어를 하는 일', '연구·분석': '실험실에서 물질을 분석하고 새 소재나 제품을 연구하는 일', 'IT·데이터': '프로그램을 만들고 서버와 데이터를 다루는 일',
  '급식·영양': '급식소를 운영하고 식단과 영양을 관리하는 일', '간호·임상': '병원에서 환자를 간호하는 일', '영업·마케팅': '상품을 알리고 고객과 거래처에 파는 일', '회계·재무': '회사의 장부를 정리하고 세금과 자금을 관리하는 일',
  '인사·법무': '직원을 뽑고 노무와 계약, 법률 문제를 다루는 일', '교육·돌봄': '아이나 학생을 가르치고 돌보는 일', '치안·수사': '범죄를 예방하고 수사하는 일', '디자인': '화면이나 인쇄물, 공간을 디자인하는 일',
};
// 과목 이름과 그 과목을 여는 전공을 함께 보여 주고 40개씩 나눠 묻는다. 일과 과목의 순서를 바꿔 두 번 묻고, 답이 같은 과목만 쓴다.
const roles = Object.entries(ROLES).map(([k, q]) => ({ k, q, c: [] })), own = [...new Set(S.course.majors.filter(f => !f.whole).flatMap(f => read(`major-${f.id}.json`).items.filter(i => i.k <= 2).map(i => i.c)))].sort(), said = [new Map(), new Map()], todo = []; let bad = 0;
for (const [turn, l] of [own, [...own].sort((a, b) => [...a].reverse().join('') < [...b].reverse().join('') ? -1 : 1)].entries()) for (let i = 0; i < l.length; i += 40) todo.push([turn, l.slice(i, i + 40)]);
await Promise.all([...Array(8)].map(async () => { while (todo.length) { const [turn, l] = todo.shift(), r = turn ? [...roles].reverse() : roles; let v = null; for (let i = 0; i < 3 && !v; i++) v = await sort(r, l.map(c => `${c} (${(C.get(c) || []).slice(0, 2).map(x => x[0].replace(/전공$/, '')).join(', ')})`)).catch(() => null); if (!v) { bad += l.length; continue; } l.forEach((c, i) => said[turn].set(c, r[v[i]]?.k || '')); } }));
if (bad) throw new Error(`과목 ${bad}개를 나누지 못했습니다. 다시 실행하세요`); for (const c of own) if (said[0].get(c) && said[0].get(c) === said[1].get(c)) roles.find(r => r.k === said[0].get(c)).c.push(c);
fs.writeFileSync(new URL('roles.json', DATA), JSON.stringify({ made: S.made, list: roles })); console.log(`과목 ${own.length}개 가운데 두 번 다 같은 답 ${own.filter(c => said[0].get(c) === said[1].get(c)).length}개:`, roles.map(r => `${r.k} ${r.c.length}`).join(', '));
