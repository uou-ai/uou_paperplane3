// 비교과 참석 기록(private/clubs/)에 나온 졸업생의 수강과목과 회사명을 받아 이 노트북의 private/grads.jsonl에만 둔다(깃허브에 올리지 않음).
// 성명은 받는 즉시 버리고 학번은 바꾼 번호로만 남긴다. 화면에는 tools/build.mjs가 5명 이상으로 묶은 인원만 내보낸다.
// 키가 있는 노트북에서: npm run grads. 비교과 받기(npm run clubs)와 함께 돌려도 되고, 멈췄다 다시 돌리면 이어서 받는다.
import fs from 'node:fs';
import { callUwin } from '../server/uwin.mjs';
import { hid } from './clubs.mjs';
const DIR = new URL('../private/clubs/', import.meta.url), OUT = new URL('../private/grads.jsonl', import.meta.url), T = v => String(v ?? '').trim(), wait = ms => new Promise(r => setTimeout(r, ms));
// 바꾼 번호를 학번으로 되돌리는 표는 메모리에만 둔다.
const back = new Map(); for (let y = 2005; y <= 2026; y++) for (let i = 0; i < 10000; i++) { const n = y + String(i).padStart(4, '0'); back.set(hid(n), n); }
const done = new Set(fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l).h) : []);
const size = {}, todo = new Map(), last = new Map(); // last: 마지막으로 비교과에 간 해. 이 API는 2024년 2월 이후 졸업생만 주므로 최근에 활동한 사람부터 부른다
function look() { for (const f of fs.readdirSync(DIR).filter(f => f.endsWith('.jsonl'))) { const s = fs.readFileSync(new URL(f, DIR), 'utf8').split('\n').filter(Boolean); for (const l of s.slice(size[f] || 0)) for (const r of JSON.parse(l).rows) { if ((last.get(r[0]) || '') < f.slice(0, 4)) last.set(r[0], f.slice(0, 4)); if (r[5] === '졸업' && !/대학원/.test(r[1]) && !done.has(r[0]) && back.has(r[0])) todo.set(r[0], r); } size[f] = s.length; } }
let gap = 420, slow = 0, n = 0, co = 0;
look(); console.log('처음 할 일', todo.size, '이미 받은 사람', done.size);
for (let idle = 0; idle < 40;) {
  if (n % 40 === 0) look();
  const next = [...todo.keys()].sort((a, b) => last.get(a) !== last.get(b) ? (last.get(a) < last.get(b) ? 1 : -1) : back.get(a) < back.get(b) ? 1 : -1)[0]; if (!next) { idle++; await wait(15000); look(); continue; } idle = 0;
  let l; try { l = await callUwin('COURSE', { hagbeon: back.get(next) }); } catch (e) { slow++; if (/429/.test(e.message)) gap = Math.min(1200, gap + 20); await wait(4000); continue; }
  const r = todo.get(next); todo.delete(next); done.add(next); n++;
  const c = T(l.find(x => T(x.회사명))?.회사명); if (c) co++;
  fs.appendFileSync(OUT, JSON.stringify({ h: next, adm: back.get(next).slice(0, 4), col: T(l[0]?.대학) || r[1], dept: T(l[0]?.학부) || r[2], major: T(l[0]?.소속) || r[3], grad: T(l[0]?.졸업일자).slice(0, 6), co: c, rows: l.map(x => [T(x.년도), T(x.학기), T(x.과목코드), T(x.이수구분), T(x.과목명)]) }) + '\n');
  if (n % 100 === 0) console.log(n + '명', '회사 있음', co, '남은 사람', todo.size, '간격', gap, '늦춤', slow);
  await wait(gap);
}
console.log('끝', n, '회사 있음', co);
