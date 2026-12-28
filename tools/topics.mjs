// 뜻으로 찾기에 쓸 자료를 만든다. npm run topics
// 1) 과목과 비교과 이름을 학교 AI의 임베딩 모델로 숫자로 바꿔 private/에 둔다(이미 바꾼 이름은 다시 보내지 않는다).
// 2) 자주 찾을 주제는 미리 찾아 data/topics.json에 둔다. GitHub 주소에서는 이 결과를 보여 준다.
import fs from 'node:fs';
import { embed } from '../server/ai.mjs';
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
const TOPICS = { '배터리·이차전지': '배터리와 이차전지 소재, 전지 회사에서 일하기', '반도체': '반도체 소자와 공정, 반도체 회사에서 일하기', '인공지능·데이터': '인공지능, 머신러닝, 파이썬, 빅데이터 분석', '자동차·모빌리티': '자동차 구조와 설계, 현대자동차 같은 자동차 회사에서 일하기', '조선·해양': '선박 설계와 해양 구조물, 조선소에서 일하기', '로봇·자동화': '로봇, 자동제어, 스마트공장 자동화', '친환경 에너지': '수소와 신재생에너지, 탄소중립', '바이오·의약': '생명과학, 신약과 바이오 의약품 개발', '식품·영양': '식품 가공과 영양 관리, 급식', '돌봄·복지': '사회복지, 아동과 노인 돌봄', '디자인·콘텐츠': '시각디자인, 영상과 콘텐츠 만들기', '마케팅·유통': '마케팅, 브랜드, 유통과 광고', '회계·금융': '회계, 세무, 은행과 금융 투자', '공무원·공공기관': '공무원 시험과 공공기관, 공기업 취업', '글쓰기·발표': '글쓰기와 발표 능력 키우기', '자기소개서·면접': '자기소개서 쓰기와 면접 준비', '토익·영어회화': '토익 점수와 영어 회화', '창업': '창업 아이디어와 사업 계획' };
const out = []; for (const [k, q] of Object.entries(TOPICS)) out.push({ k, ...shape(await search(q, 6)) });
fs.writeFileSync(new URL('topics.json', DATA), JSON.stringify({ made: S.made, list: out })); console.log('주제', out.length, fs.statSync(new URL('topics.json', DATA)).size + '바이트');
