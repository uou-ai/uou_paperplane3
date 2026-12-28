// 이 노트북에서만 열리는 서버. 화면을 보여 주고, 학교 자료 API와 학교 AI를 대신 부른다.
// 키는 .env에만 있고 화면으로 보내지 않는다. 학번과 성명은 여기서 버리고, 5명 이상 묶은 인원만 내보낸다.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { callUwin } from './uwin.mjs';
import { ready, facts, explain, toQuery } from './ai.mjs';
import * as find from './find.mjs';
import { clean, person } from '../tools/people.mjs';
const ROOT = fileURLToPath(new URL('../', import.meta.url)), PORT = +(process.env.PORT || 8791), MIN = 5;
const TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' }, OPEN = /^(index\.html|(js|css|data)\/[\w.-]+)$/;
const has = n => !!(process.env.UWIN_URL && process.env[`UWIN_${n}_CODE`] && process.env[`UWIN_${n}_KEY`]), SAMPLES = path.join(ROOT, 'private/samples.json'), oops = (m, code) => Object.assign(new Error(m), { code });
const cache = new Map(), keep = async (k, fn) => { const c = cache.get(k); if (c && Date.now() - c.t < 6e5) return c.v; const v = await fn(); cache.set(k, { t: Date.now(), v }); return v; };
const files = new Map(), data = f => { const p = path.join(ROOT, 'data', f), t = fs.statSync(p).mtimeMs, c = files.get(f); if (c?.t === t) return c.v; const v = JSON.parse(fs.readFileSync(p, 'utf8')); files.set(f, { t, v }); return v; };

/* 비교과 */
const PROGRAM = ['신청번호', '년도', '학기', '프로그램명', '교육시간', '시작일자', '종료일자', '신청학생수', '승인학생수', '출석학생수'];
export const cleanPrograms = l => l.map(r => ({ ...Object.fromEntries(PROGRAM.map(k => [k, String(r[k] ?? '').trim()])), 프로그램명: clean(String(r.프로그램명 ?? '').trim()) }));
// 개인별 줄을 인원으로만 바꾼다. 5명 미만은 '그 밖'으로 합치고, 그 합도 5명 미만이면 다음으로 적은 칸까지 합친다.
export function summary(l) {
  const by = k => { const t = {}; let rest = 0; for (const r of l) { const v = String(r[k] ?? '').trim(); if (v) t[v] = (t[v] || 0) + 1; else rest++; }
    const o = Object.entries(t).sort((a, b) => b[1] - a[1]); while (o.length && (o.at(-1)[1] < MIN || (rest && rest < MIN))) rest += o.pop()[1]; return { list: o, rest }; };
  return l.length < MIN ? { n: null, small: true } : { n: l.length, 대학: by('대학명'), 학부: by('학부명'), 학년: by('학년'), 상태: by('상태구분') };
}
/* 수강과목. 샘플 학생 한 명의 기록을 학교 API에서 바로 받아 과목 이름, 이수구분, 학기만 남긴다. */
export const courses = (raw, adm, major = '') => { const g = person({ adm, col: '', dept: '', major, grad: '', co: '', rows: raw.map(r => [r.년도, r.학기, r.과목코드, r.이수구분, r.과목명].map(v => String(v ?? '').trim())) }), l = [...g.list].map(([c, o]) => [c, o.k, o.t]); return { n: raw.length, rows: l.filter(r => r[2] < 6), later: l.filter(r => r[2] >= 6) }; };
async function student({ who }) {
  const i = /^k(\d+)$/.exec(who || '')?.[1] - 1, s = fs.existsSync(SAMPLES) && JSON.parse(fs.readFileSync(SAMPLES, 'utf8'))[i]; if (!s) throw oops('샘플 학생이 아닙니다', 400); if (!has('COURSE')) throw oops('수강과목 API 키가 없습니다', 503);
  const t = Date.now(), raw = await callUwin('COURSE', { hagbeon: s.hag }); if (!raw.length) throw oops('학교 API가 이 학생의 기록을 주지 않았습니다', 502); return { ms: Date.now() - t, ...courses(raw, s.hag.slice(0, 4), s.major) };
}
/* 학교 AI */
const clubNames = () => { const F = data('firms.json'); return [...F.l, ...F.g].flatMap(x => [x.all, ...x.m]).flatMap(a => a.top.map(t => t[0])).concat(Object.values(F.club).flatMap(l => l.map(t => t[0]))); }; // 「선배 직장」에서 담을 수 있는 비교과 이름
const names = M => new Set([...M.items.map(i => i.c), ...Object.keys(M.base), ...M.lib.map(x => x[0]), ...Object.values(data('programs.json').years).flatMap(l => l.map(p => p[0])), ...(fs.existsSync(path.join(ROOT, 'data/topics.json')) ? data('topics.json').list.flatMap(t => t.c.map(x => x[0])) : []), ...(find.has() ? find.load().list.map(x => x.n) : []), ...clubNames()]);
const text = q => { const s = typeof q?.q === 'string' ? q.q.replace(/\s+/g, ' ').trim() : ''; if (s.length < 2 || s.length > 80) throw oops('질문을 2~80자로 적어 주세요', 400); return s; };
const said = new Map(), once = async (k, fn) => { if (said.has(k)) return said.get(k); const v = await fn(); if (said.size > 300) said.clear(); said.set(k, v); return v; };
const ai = {
  explain: q => { let f; try { const S = data('school.json'), s = data('students.json').list.find(x => x.k === q.who), m = S.course.majors.find(x => x.id === q.id), M = m && data(`major-${m.id}.json`); f = s && M && facts({ S, M, s, names: names(M), F: data('firms.json') }, q); } catch { } if (!f) throw oops('계획을 읽지 못했습니다. 새로 고친 뒤 다시 눌러 주세요', 400); return once(f.text, async () => ({ text: await explain(f) })); },
  ask: q => { const s = text(q), D = { S: data('school.json'), cube: data('cube.json'), F: data('firms.json') }; return once('q' + s, async () => { const x = await toQuery(s, D); if (!x) throw oops('이 통계로는 답할 수 없는 질문입니다. 연도, 학부나 전공, 비교과나 과목을 넣어 다시 물어봐 주세요.', 422); return { query: x }; }); },
  work: q => { const s = text(q), F = data('firms.json'), x = [...F.l, ...F.g].find(x => x.c === q.c); if (!x) throw oops('없는 회사입니다', 400); if (!find.has()) throw oops('찾기 자료가 없습니다. npm run topics를 먼저 실행하세요', 503); return once('w' + x.c + s, async () => ({ c: await find.related(s, [...new Set(x.m.flatMap(m => m.c.map(c => c[0])))]) })); },
  find: q => { const s = text(q); if (!find.has()) throw oops('찾기 자료가 없습니다. npm run topics를 먼저 실행하세요', 503); return once('f' + s, async () => find.shape(await find.search(s))); },
};
let busy = 0; const post = { student, ...Object.fromEntries(Object.entries(ai).map(([k, f]) => [k, async q => { if (!ready()) throw oops('학교 AI 키가 없습니다', 503); for (let i = 0; busy >= 4; i++) { if (i > 40) throw oops('요청이 많습니다. 잠시 뒤 다시 눌러 주세요', 503); await new Promise(r => setTimeout(r, 200)); } busy++; try { return await f(q); } finally { busy--; } }])) };
const get = {
  info: () => ({ programs: has('PARTICIPANT'), attendance: has('ATTENDANCE'), student: has('COURSE') && fs.existsSync(SAMPLES), ai: ready(), find: ready() && find.has() }),
  programs: q => { const yy = q.get('yy') || ''; if (!/^20\d\d$/.test(yy)) throw oops('연도를 네 자리로 적어 주세요', 400); return keep('p' + yy, async () => cleanPrograms(await callUwin('PARTICIPANT', { yy }))); },
  attendance: q => { const no = q.get('no') || ''; if (!/^\d{8}$/.test(no)) throw oops('신청번호는 숫자 8자리입니다', 400); return keep('a' + no, async () => summary(await callUwin('ATTENDANCE', { sincheongNo: no }))); },
};
// JSON 요청만 받아 다른 사이트의 화면이 몰래 부르지 못하게 한다.
async function body(q) { if (!/^application\/json/.test(q.headers['content-type'] || '')) throw oops('잘못된 요청입니다', 405); let b = ''; for await (const c of q) { b += c; if (b.length > 20000) throw oops('요청이 너무 큽니다', 413); } let v; try { v = JSON.parse(b); } catch { } if (!v || typeof v !== 'object') throw oops('잘못된 요청입니다', 400); return v; }
export const app = http.createServer(async (q, r) => {
  const send = (c, b, t = 'application/json') => { r.writeHead(c, { 'Content-Type': t + '; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' }); r.end(b); };
  try {
    if (!/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(q.headers.host || '') || !['GET', 'HEAD', 'POST'].includes(q.method)) return send(403, '{"error":"이 노트북에서만 열 수 있습니다"}');
    const u = new URL(q.url, 'http://localhost'), p = decodeURIComponent(u.pathname).slice(1) || 'index.html', at = p.startsWith('api/') && p.slice(4), one = (l, ...a) => Object.hasOwn(l, at) ? Promise.resolve(l[at](...a)).then(v => send(200, JSON.stringify(v))) : send(404, '{"error":"없는 주소입니다"}');
    if (q.method === 'POST') return at ? await one(post, await body(q)) : send(403, '{"error":"없는 주소입니다"}'); if (at) return await one(get, u.searchParams);
    if (!OPEN.test(p) || !fs.existsSync(path.join(ROOT, p))) return send(404, '없는 화면입니다', 'text/plain');
    send(200, fs.readFileSync(path.join(ROOT, p)), TYPE[path.extname(p)] || 'application/octet-stream');
  } catch (e) { if (typeof e.code !== 'number') console.log('오류:', e.message); send(typeof e.code === 'number' ? e.code : 502, JSON.stringify({ error: e.message })); }
});
if (process.argv[1] === fileURLToPath(import.meta.url)) { const i = get.info(), on = v => v ? '연결' : '키 없음'; app.listen(PORT, '127.0.0.1', () => console.log(`종이비행기 3: http://localhost:${PORT}  (비교과 API ${on(i.programs && i.attendance)}, 수강과목 API ${on(i.student)}, 학교 AI ${on(i.ai)}, 뜻으로 찾기 ${i.find ? '준비됨' : '자료 없음'})`)); }
