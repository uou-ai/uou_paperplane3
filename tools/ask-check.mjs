// 말로 묻는 통계가 질문을 얼마나 바르게 알아듣는지 잰다. 규칙(js/ask.js)과 학교 AI를 같은 질문 39개로 견준다. npm run ask-check
import fs from 'node:fs';
import { parse, valid } from '../js/ask.js';
import { ready, toQuery } from '../server/ai.mjs';
const R = f => JSON.parse(fs.readFileSync(new URL('../data/' + f, import.meta.url), 'utf8')), D = { S: R('school.json'), cube: R('cube.json'), F: R('firms.json') }, Q = JSON.parse(fs.readFileSync(new URL('../test/ask.cases.json', import.meta.url), 'utf8'));
const id = n => D.S.course.majors.find(m => m.m === n)?.id, flat = s => String(s || '').replace(/\s/g, '');
// 적어 둔 칸이 모두 같고, 적지 않은 연도·소속·종류·견주는 방법은 비어 있어야 맞은 것으로 센다.
const same = (x, w) => { if (!w) return !x; if (!x || x.k !== w.k) return false; const keys = { club: ['y', 'u', 'g', 'by'], course: ['m', 't'], job: ['m', 'u'], field: ['f'], topic: ['t'], firm: ['c', 'm', 'w'] }[w.k]; return keys.every(k => String(x[k] ?? '') === String((k === 'm' ? id(w.m) : w[k]) ?? '')) && (w.v ? x.v === w.v : true) && (w.col ? !!x.col : true) && (w.c ? flat(x.c) === flat(w.c) || x.c === '' : true) && (w.wide ? !!x.wide : true); };
let a = 0, b = 0; const ai = ready() ? await Promise.all(Q.map(async ([q], i) => { await new Promise(r => setTimeout(r, i * 120)); return toQuery(q, D).catch(e => ({ k: e.message })); })) : [];
for (const [i, [q, w]] of Q.entries()) { const r = parse(q, D), x = same(r, w), y = ai.length ? same(ai[i], w) : null; a += x; b += !!y; if (!x || y === false) console.log(x ? '○' : '×', y == null ? '-' : y ? '○' : '×', q, '\n     규칙', JSON.stringify(r), '\n     AI  ', JSON.stringify(ai[i] ?? null)); }
console.log(`규칙 ${a}/${Q.length}, 학교 AI ${ai.length ? b : '-'}/${Q.length}`);
