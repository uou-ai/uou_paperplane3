// 저장과 자료를 한 곳에 모은다. 화면은 이 파일의 함수만 부른다.
// 지금은 이 브라우저(localStorage)에 저장한다. 같은 브라우저의 다른 탭에는 바로 반영된다.
// 공용 저장소를 붙일 때는 read/write 두 함수만 바꾸면 된다.
const KEY = 'uou-paperplane3-v1', { seed, ST } = globalThis.RULES;
export const PASSWORD = '1234'; // 연습용 공통 비밀번호. 자료를 지키는 장치가 아니다.

const first = () => { const s = seed(); return { v: 1, apps: s.apps, next: s.next, plans: [], nextPlan: 1 }; };
const good = d => d?.v === 1 && Array.isArray(d.apps) && Array.isArray(d.plans) && d.apps.every(a => ST[a.who] && Array.isArray(a.cs)) && d.plans.every(p => ST[p.who] && Array.isArray(p.items));
let mem = null;
const read = () => { try { const d = JSON.parse(localStorage.getItem(KEY)); if (good(d)) return d; } catch { } return mem || first(); };
const write = d => { mem = d; try { localStorage.setItem(KEY, JSON.stringify(d)); return true; } catch { return false; } };

export const load = () => read();
// 최신 내용을 다시 읽어 고친 뒤 저장한다. fn이 오류를 내면 아무것도 저장하지 않는다.
export function change(fn) { const d = structuredClone(read()), r = fn(d); if (!write(d)) throw new Error('이 브라우저에 저장할 수 없습니다. 비공개 창이면 일반 창에서 열어 주세요'); return r; }
export const reset = () => write(first());
export const watch = fn => addEventListener('storage', e => { if (e.key === KEY || e.key === null) fn(); });
// GitHub에 새 판이 올라왔는지 본다. 탭으로 돌아올 때와 3분마다 확인한다.
export function fresh(fn) {
  if (local) return; let tag = null, done = false;
  const look = async () => { if (done || document.hidden) return; try { const r = await fetch('index.html', { method: 'HEAD', cache: 'no-store' }), t = r.ok && r.headers.get('last-modified'); if (!t) return; if (tag && t !== tag) { done = true; fn(); } else tag = t; } catch { } };
  look(); setInterval(look, 180000); document.addEventListener('visibilitychange', look);
}

// 로그인은 탭마다 따로 둔다. 탭 두 개로 학생과 교수를 함께 띄울 수 있다.
export const session = { get: () => { try { return sessionStorage.getItem(KEY + '-me'); } catch { return null; } }, set: v => { try { v ? sessionStorage.setItem(KEY + '-me', v) : sessionStorage.removeItem(KEY + '-me'); } catch { } } };

// 자료: data/의 파일은 어디서나 같다. 노트북 서버(npm start)로 열면 학교 API와 학교 AI도 쓴다.
const local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
export let server = null;
const json = async (u, o) => { let r; try { r = await fetch(u, o); } catch { throw new Error('연결하지 못했습니다. 잠시 뒤 다시 해 주세요'); } const j = await r.json().catch(() => null); if (!r.ok || !j) throw new Error(j?.error || '자료를 불러오지 못했습니다'); return j; };
const got = new Map(), wait = new Map(), bad = new Map(), later = new Set();
// 파일을 한 번만 받는다. want는 받은 자료를 바로 돌려주고, 아직이면 받은 뒤에 draw를 부른다. 받지 못한 까닭은 fail로 묻는다.
export const get = f => got.has(f) ? Promise.resolve(got.get(f)) : wait.get(f) || wait.set(f, json('data/' + f, { cache: 'no-cache' }).then(v => { got.set(f, v); bad.delete(f); return v; }, e => { bad.set(f, `${e.message}. 새로 고쳐 주세요.`); throw e; }).finally(() => wait.delete(f))).get(f);
export function want(f, draw) { if (got.has(f)) return got.get(f); if (!bad.has(f) && !later.has(f)) { later.add(f); get(f).catch(() => { }).finally(() => { later.delete(f); draw?.(); }); } return null; }
export const fail = start => [...bad].find(([f]) => f.startsWith(start))?.[1] || '';
// 첫 화면에 필요한 자료: 학교 통계와 샘플 학생 기록
export async function open() {
  if (local) try { server = await json('api/info'); } catch { server = null; }
  const [S, P] = await Promise.all([get('school.json'), get('students.json')]); return { ...S, who: Object.fromEntries(P.list.map(p => [p.k, p])) };
}
export const programs = yy => json('api/programs?yy=' + yy);
export const attendance = no => json('api/attendance?no=' + encodeURIComponent(no));
export const post = (what, v) => json('api/' + what, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(v) });
