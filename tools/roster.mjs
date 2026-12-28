// 샘플 학생의 이번 학기(2024-2) 과목으로 js/roster.js를 만든다. npm run build가 함께 부른다.
// 과목과 소속은 학교 자료이고, 학생 이름과 학번, 교수, 교직원, 요일과 교시는 지어낸 것이다. 학교 자료에 교수와 시간표가 없기 때문이다.
import fs from 'node:fs';
import { samples, kind } from './people.mjs';
export const NOW = '2024-2';
// samples.json에 적힌 순서와 같다.
export const STUDENTS = [['k1', '김하늘', 'mat'], ['k2', '박새봄', 'chm'], ['k3', '강다온', 'liv'], ['k4', '오하람', 'liv'], ['k5', '이마루', 'mat'], ['k6', '한여울', 'bio'], ['k7', '윤새론', 'bio'], ['k8', '서나래', 'itc'], ['k9', '정노을', 'mgt'], ['k10', '문가람', 'mus'], ['k11', '신아라', 'mus']].map(([k, n, u], i) => ({ k, n, u, no: String(20990001 + i) }));
export const COL = { eng_: '공과대학', mgt_: '경영대학', liv_: '생활과학대학', sci_: '과학기술융합대학', art_: '예술대학' };
export const UNIT = { mat: ['첨단소재공학부', 'eng_'], chm: ['화학공학부', 'eng_'], itc: ['IT융합학부', 'eng_'], mgt: ['경영학부', 'mgt_'], liv: ['생활과학부', 'liv_'], bio: ['생명과학부', 'sci_'], mus: ['음악학부', 'art_'] };
const PROF = { mat: ['노을찬', '단비슬', '해온빛'], chm: ['솔찬별', '여름결', '빛가람'], itc: ['물결찬', '별하온', '시나온'], mgt: ['가람별', '누리결', '다온찬'], liv: ['라온별', '마음결', '봄들찬', '하랑빛'], bio: ['산들빛', '새벽찬', '숲그린'], mus: ['가락빛', '소리결', '울림찬', '선율빛'], '': ['글벗찬', '말글빛', '슬기온', '아침결', '이음빛'] };
export const STAFF = { chair: { mat: '한결찬', chm: '큰솔빛', itc: '너른빛', mgt: '높새찬', liv: '포근빛', bio: '푸르온', mus: '노래찬' }, office: { mat: '고은비', chm: '다솜빛', itc: '나래온', mgt: '보드온', liv: '꽃가람', bio: '잎새빛', mus: '가온비' }, staff: { eng_: '도하늬', mgt_: '라온솔', liv_: '모아빛', sci_: '바른빛', art_: '사랑빛' }, top: { eng_: '해밀찬', mgt_: '가온결', liv_: '누리찬', sci_: '두루빛', art_: '미르찬' } };

export function roster() {
  const list = samples().map((s, i) => ({ ...STUDENTS[i], major: s.major, now: s.all.filter(a => a.raw[0] + '-' + a.raw[1] === NOW).map(a => ({ n: a.raw[4], lib: kind(a.raw[3]) === 4 })) }));
  const C = {}, id = new Map(), busy = {}, turn = {}; let n = 0;
  for (const s of list) for (const c of s.now) { const u = c.lib ? '' : s.u, key = u + '|' + c.n; if (!id.has(key)) { const k = 'r' + ++n, l = PROF[u]; turn[u] ??= 0; id.set(key, k); C[k] = { n: c.n + '(01)', p: l[turn[u]++ % l.length], u, w: [] }; } }
  // 요일과 교시. 같은 학생의 과목과 같은 교수의 과목이 겹치지 않게 차례로 넣는다. 한 과목은 다른 요일 이틀에 한 번씩이고, 자리가 모자라면 하루만 연다.
  const who = k => list.filter(s => s.now.some(c => id.get((c.lib ? '' : s.u) + '|' + c.n) === k)), slot = []; for (const p of [2, 3, 5, 6, 4, 7, 1, 8]) for (const d of [1, 2, 3, 4, 5]) slot.push([d, p]);
  let at = 0; for (const [k, c] of Object.entries(C)) { const keys = [...who(k).map(s => s.k), c.p], free = ([d, p]) => keys.every(x => !busy[x + d + p]); for (let t = 0; t < 2; t++) for (let i = 0; i < slot.length; i++) { const v = slot[(at + i) % slot.length]; if (!free(v) || c.w.some(w => w[0] === v[0])) continue; c.w.push(v); for (const x of keys) busy[x + v[0] + v[1]] = 1; at += i + 7; break; } c.w.sort((a, b) => a[0] - b[0]); c.w = c.w.map(([d, p]) => [d, p + '교시']); }
  const ST = Object.fromEntries(list.map(s => [s.k, { n: s.n, no: s.no, y: 3, u: s.u, m: s.major, cl: s.now.map(c => id.get((c.lib ? '' : s.u) + '|' + c.n)), real: 1 }]));
  return { term: NOW, C, COL, U: Object.fromEntries(Object.entries(UNIT).map(([k, [n, col]]) => [k, { n, col }])), ST, STAFF };
}
export function write() {
  const r = roster(), f = new URL('../js/roster.js', import.meta.url);
  fs.writeFileSync(f, `// tools/roster.mjs가 만든 파일이다. 직접 고치지 않는다.\n// 과목 이름과 소속은 학교가 준 샘플 학생 자료이고, 사람 이름, 학번, 교수, 교직원, 요일과 교시는 지어낸 것이다.\nglobalThis.ROSTER=${JSON.stringify(r)};\n`);
  return r;
}
if (process.argv[1]?.endsWith('roster.mjs')) { const r = write(); console.log('과목', Object.keys(r.C).length, '학생', Object.keys(r.ST).length); }
