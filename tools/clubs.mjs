// 학교 비교과 참석 기록을 연도별로 받아 이 노트북의 private/clubs/에만 둔다(깃허브에 올리지 않음). 키가 있는 노트북에서: npm run clubs [연도...]
// 성명은 받는 즉시 버리고, 학번은 이 노트북에만 있는 열쇠(private/salt)로 바꾼 번호로만 남긴다. 그래야 같은 사람을 겹쳐 세지 않고 자료끼리 이을 수 있다.
// 학교 API는 짧은 시간에 여러 번 부르면 429로 막는다. 한 번에 하나씩 간격을 두고 부르고, 멈췄다 다시 돌리면 이어서 받는다.
import fs from 'node:fs';
import crypto from 'node:crypto';
import { callUwin } from '../server/uwin.mjs';
const DIR = new URL('../private/clubs/', import.meta.url), SALT = new URL('../private/salt', import.meta.url), wait = ms => new Promise(r => setTimeout(r, ms)), T = v => String(v ?? '').trim();
fs.mkdirSync(DIR, { recursive: true });
if (!fs.existsSync(SALT)) fs.writeFileSync(SALT, crypto.randomBytes(32).toString('hex'), { mode: 0o600 });
const salt = fs.readFileSync(SALT, 'utf8').trim();
export const hid = no => crypto.createHmac('sha256', salt).update(T(no)).digest('hex').slice(0, 14);
export const title = s => T(s).replace(/01\d[-. ]?\d{3,4}[-. ]?\d{4}|[\w.+-]+@[\w-]+\.[\w.]+/g, '').replace(/\s+/g, ' ').trim();
let gap = 450;
async function call(name, body) { for (let i = 0; ; i++) try { return await callUwin(name, body); } catch (e) { if (i >= 6 || !/429|30초|연결하지|50\d/.test(e.message)) throw e; if (/429/.test(e.message)) gap = Math.min(1500, gap + 100); await wait(6000 * (i + 1)); } }
if (process.argv[1]?.endsWith('clubs.mjs')) for (const yy of process.argv.slice(2).length ? process.argv.slice(2) : ['2025', '2024', '2026', '2023', '2022', '2021']) {
  const f = new URL(yy + '.jsonl', DIR), got = new Set(fs.existsSync(f) ? fs.readFileSync(f, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l).no) : []);
  const l = (await call('PARTICIPANT', { yy })).filter(r => !/^[\s-]*test$/i.test(title(r.프로그램명))); let i = 0;
  for (const r of l) { i++; const no = T(r.신청번호); if (got.has(no)) continue;
    let rows = []; if (+r.출석학생수 > 0) { await wait(gap); rows = (await call('ATTENDANCE', { sincheongNo: no })).map(a => [hid(a.학번), T(a.대학명), T(a.학부명), T(a.소속명), T(a.학년), T(a.학적상태), T(a.상태구분)]); }
    fs.appendFileSync(f, JSON.stringify({ no, yy, term: T(r.학기), code: T(r.프로그램코드), comp: T(r.역량구분), idx: T(r.지표), name: title(r.프로그램명), edu: T(r.교육시간), act: T(r.활동시간), from: T(r.시작일자), to: T(r.종료일자), apply: +r.신청학생수 || 0, ok: +r.승인학생수 || 0, att: +r.출석학생수 || 0, rows }) + '\n');
    if (i % 50 === 0) console.log(yy, i + '/' + l.length, '간격', gap); }
  console.log(yy, '끝', l.length);
}
