// 통계 화면에 쓰는 가상 신고 사례. 사람도 신고도 모두 지어낸 것이고, 승인함이나 저장된 신고에는 섞이지 않는다.
// 실제 신고와 같은 규칙(rules.js의 submit·act·mark)으로 한 학기를 처음부터 끝까지 돌려서 만든다. 그래서 규칙에 어긋나는 신고는 나올 수 없다.
// 같은 씨앗(SEED)이면 언제 어디서 열어도 같은 사례가 나온다. 건수와 비율은 아래 표(PLAN)에서 정한 것이며 실제 학교 통계가 아니다.
const RL = globalThis.RULES, { C, U, ST, dt, iso, slots, now, follow, BOTH } = RL;
const SEED = 20260901;
export const FROM = '2026-09-01', END = '2026-12-24';
// 연습용으로 정한 시험 주간과 수업이 없는 날
export const EXAMS = [['중간', '2026-10-19', '2026-10-23'], ['기말', '2026-12-14', '2026-12-18']];
const OFF = ['2026-09-24', '2026-09-25', '2026-10-05', '2026-10-09'], LAST = '2026-12-11';

// n: 건수, lead: 시작일(after면 끝난 날)에서 며칠 뒤에 신고하는지, len: 며칠 동안인지, hold: 보완 요청 비율, no: 전체 반려 비율, part: 일부 과목 반려 비율
// g: 신고하는 학생 묶음(없으면 모두), when: 'mid'·'final'은 시험 주간, [처음, 끝]은 그 사이
const PLAN = [
  { r: '8', type: '결석', n: 8, g: 'job', when: ['2026-10-26', '2026-11-27'], till: LAST, lead: [-7, 3], hold: .3, no: .12, why: ['입사 예정', '신입사원 교육'], doc: '재직증명서(예시).pdf' },
  { r: '8', type: BOTH, n: 3, g: 'job', when: ['2026-11-30', '2026-12-09'], till: '2026-12-18', lead: [-7, -1], hold: .3, no: 0, why: ['입사 예정'], doc: '재직증명서(예시).pdf' },
  { r: '2', type: BOTH, n: 6, g: 'army', when: ['2026-11-23', '2026-12-09'], till: '2026-12-18', lead: [-14, -4], hold: .1, no: 0, why: ['입영 예정'], doc: '입영통지서(예시).pdf' },
  { r: '5', type: '결석', n: 48, len: [1, 3], after: 1, lead: [0, 4], hold: .2, no: .03, part: .3, why: ['병원 진료', '입원 치료', '통원 치료'], doc: '진료확인서(예시).pdf' },
  { r: '5', type: '결시', n: 8, when: 'mid', lead: [-3, 2], hold: .2, no: .1, part: .3, why: ['입원 치료', '응급실 진료'], doc: '진료확인서(예시).pdf' },
  { r: '5', type: '결시', n: 10, when: 'final', lead: [-3, 2], hold: .2, no: .1, part: .3, why: ['입원 치료', '응급실 진료'], doc: '진료확인서(예시).pdf' },
  { r: '5', type: BOTH, n: 6, when: 'mid', back: [2, 5], after: 1, lead: [-3, 1], hold: .3, no: .05, why: ['입원 치료'], doc: '입원확인서(예시).pdf' },
  { r: '5', type: BOTH, n: 7, when: 'final', back: [2, 5], after: 1, lead: [-3, 1], hold: .3, no: .05, why: ['입원 치료'], doc: '입원확인서(예시).pdf' },
  { r: '1', type: '결석', n: 24, g: 'army', len: [1, 2], lead: [-10, -2], hold: .1, no: 0, why: ['예비군 훈련', '병역판정검사'], doc: '소집통지서(예시).pdf' },
  { r: '1', type: '결시', n: 9, g: 'army', when: 'mid', lead: [-9, -2], hold: .1, no: 0, why: ['예비군 훈련'], doc: '소집통지서(예시).pdf' },
  { r: '3', type: '결석', n: 30, g: 'rest', len: [1, 1], lead: [0, 3], hold: .02, no: 0, why: [''], doc: '' },
  { r: '4', type: '결석', n: 15, len: [2, 5], lead: [0, 5], hold: .15, no: .02, why: ['가족 장례', '본인 결혼'], doc: '확인서(예시).pdf' },
  { r: '4', type: '결시', n: 6, when: 'final', lead: [-2, 3], hold: .15, no: 0, why: ['가족 장례'], doc: '확인서(예시).pdf' },
  { r: '6', type: '결석', n: 13, len: [1, 3], lead: [-9, -2], hold: .15, no: .04, why: ['지역 행사 지원', '공공기관 공모전 참가'], doc: '협조 공문(예시).pdf' },
  { r: '7', type: '결석', n: 26, trip: 1, len: [1, 1], lead: [-10, -4], hold: .05, no: .02, why: ['산업체 견학', '현장 실습'], doc: '참가 확인서(예시).pdf' },
  { r: '9', type: '결석', n: 11, g: 'sport', len: [2, 4], lead: [-12, -3], hold: .1, no: 0, why: ['전국 대회 출전'], doc: '출전 확인서(예시).pdf' },
  { r: '9b', type: '결석', n: 10, g: 'sport', len: [1, 2], lead: [-8, -1], hold: .15, no: 0, why: ['합숙 훈련'], doc: '훈련 확인서(예시).pdf' },
  { r: '10', type: '결석', n: 26, len: [1, 2], lead: [-7, 2], hold: .22, no: .12, part: .7, why: ['채용 면접', '동아리 공연', '학회 참석'], doc: '관련 확인서(예시).pdf' },
  { r: '10', type: '결시', n: 9, when: 'mid', lead: [-6, 1], hold: .2, no: .2, part: .25, why: ['채용 면접'], doc: '관련 확인서(예시).pdf' },
];
const ASK = ['증빙서류의 날짜가 보이지 않습니다', '신고한 기간과 서류의 기간이 다릅니다', '서류가 흐려 다시 올려 주세요', '발급 기관 확인이 필요합니다'];
const NO = ['증빙으로 사유를 확인할 수 없습니다', '부득이한 사유로 보기 어렵습니다', '신고한 기간이 서류와 맞지 않습니다'];
const LATE = ['치료를 받느라 시험 전에 신고하지 못했습니다', '갑자기 생긴 일이라 미리 신고하지 못했습니다'];

function build() {
  let x = SEED; const rnd = () => { x = (x + 0x6D2B79F5) | 0; let t = Math.imul(x ^ x >>> 15, 1 | x); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const int = (a, b) => a + Math.floor(rnd() * (b - a + 1)), one = l => l[int(0, l.length - 1)], add = (s, n) => { const d = dt(s); d.setDate(d.getDate() + n); return iso(d); };
  const rest = s => OFF.includes(s) || [0, 6].includes(dt(s).getDay()), work = (s, n) => { do { while (rest(s)) s = add(s, 1); if (n-- > 0) s = add(s, 1); else return s; } while (true); };
  const exam = s => EXAMS.some(([, a, b]) => s >= a && s <= b);
  // 학생 묶음. 한 학생이 어울리지 않는 사유를 함께 내지 않게 나눈다.
  const DU = Object.keys(U).filter(u => U[u].demo), all = Object.keys(ST).filter(k => U[ST[k].u].demo), G = { job: all.filter(k => ST[k].y === 4), army: all.filter((_, i) => i % 2), rest: all.filter((_, i) => i % 2 === 0), sport: all.filter((_, i) => i % 5 === 1) };
  // 처리에 걸리는 날(근무일). 과목 담당교수와 학과마다 빠르기가 조금씩 다르다.
  const slow = Object.fromEntries([...new Set(Object.values(C).filter(c => c.u === undefined).map(c => c.p)), ...DU].map((k, i) => [k, [0, 1, 0, 2, 0, 1, 1][i % 7]])), stuck = () => rnd() < .035 ? int(6, 12) : 0;
  const wait = { acad: () => int(0, 2), prof: p => int(0, 2) + (rnd() < .5 ? slow[p] : 0), office: u => int(0, 1) + slow[u] * (rnd() < .3), chair: u => int(0, 2) + slow[u] * (rnd() < .6), staff: () => int(0, 2), top: () => int(1, 3) };
  const trips = Object.fromEntries(DU.map(u => [u, [int(20, 40), int(65, 90)].map(n => work(add(FROM, n), 0))])), apps = [];

  // 신고 한 건을 끝까지(또는 END까지) 처리한다.
  function run(a, d, p) {
    const u = ST[a.who].u, col = U[u].col, end = rnd() < p.no ? one(['prof', 'prof', 'chair']) : '', part = !end && a.cs.length > 1 && rnd() < (p.part || 0) ? one(a.cs).c : '';
    let t = a.at, ask = rnd() < p.hold ? one(p.r === '8' ? ['acad', 'prof', 'office'] : ['prof', 'prof', 'office', 'office', 'chair']) : '';
    const act = (day, ...v) => RL.on(day, () => RL.act(a, ...v));
    // 보완을 요청하고 학생이 다시 낸다. 다시 내지 않은 채 멈추면 false
    const hold = (day, r, prof, cid) => { ask = ''; act(day, r, prof, 'hold', cid, one(ASK), r === 'prof' || r === 'acad' ? '' : u); const back = add(day, int(1, 5)); if (back > END || rnd() < .1) return false; RL.on(back, () => RL.submit({ ...d, edit: a.id }, [a], a.who)); t = back; return true; };
    while (now(a)) {
      const r = now(a);
      if (r === 'prof') {
        const l = a.cs.filter(c => c.s === 'wait').map(c => ({ c: c.c, p: C[c.c].p, day: work(t, wait.prof(C[c.c].p) + stuck()) })).sort((m, n) => m.day < n.day ? -1 : 1); let again = false;
        for (const { c, p: prof, day } of l) {
          if (day > END) return;
          if (ask === 'prof') { if (!hold(day, r, prof, c)) return; again = true; break; }
          if (end === 'prof' || part === c) act(day, r, prof, 'no', c, one(NO)); else act(day, r, prof, 'ok', c);
          t = day;
        }
        if (again) continue;
      } else if (r === 'dean') {
        const a1 = work(t, wait.staff() + stuck()); if (a1 > END) return; act(a1, r, '', 'all', '', '', col, 'staff');
        const a2 = work(a1, wait.top()); if (a2 > END) return; act(a2, r, '', 'ok', '', '', col, 'top'); t = a2;
      } else {
        const day = work(t, wait[r](u) + stuck()); if (day > END) return;
        if (ask === r) { if (!hold(day, r, '', '')) return; continue; }
        act(day, r, '', r === end ? 'no' : 'ok', '', r === end ? one(NO) : '', r === 'acad' ? '' : u); t = day;
      }
    }
    // 결시가 승인되면 담당교수가 별도 시험이나 과제를 정한다.
    const l = follow(a).map(c => ({ c: c.c, day: work(t, int(0, 4)) })).filter(v => v.day <= END && rnd() < .85).sort((m, n) => m.day < n.day ? -1 : 1);
    for (const { c, day } of l) { const k = a.r === '2' && rnd() < .6 ? '생략' : rnd() < .6 ? '별도 시험' : '과제물'; RL.on(day, () => RL.mark(a, C[c].p, c, k, k === '생략' ? '' : work(add(day, int(3, 8)), 0), '')); }
  }

  for (const p of PLAN) for (let i = 0; i < p.n; i++) for (let tries = 0; tries < 300; tries++) {
    const who = one(p.g ? G[p.g] : all), ex = EXAMS[p.when === 'final' ? 1 : 0]; let from, to;
    if (p.when === 'mid' || p.when === 'final') { to = add(ex[1], int(0, 4)); from = p.back ? add(to, -int(...p.back)) : to; if (p.back && rest(from)) continue; }
    else { from = p.trip ? one(trips[ST[who].u]) : p.when ? add(p.when[0], int(0, RL.gap(...p.when))) : add(FROM, int(0, RL.gap(FROM, LAST))); if (rest(from) || !p.till && exam(from)) continue; to = p.till || add(from, int(...p.len) - 1); if (!p.till && (rest(to) || exam(to) || to > LAST)) continue; }
    const at = add(p.after ? to : from, int(...p.lead)); if (at < FROM || at > END) continue;
    // 조기취업과 군입대는 한 번만 하고, 그 뒤로는 다른 신고를 내지 않는다.
    const mine = apps.filter(a => a.who === who), gone = a => a.r === '2' || a.r === '8'; if (mine.some(gone) && (gone(p) || mine.some(a => gone(a) && a.from <= to)) || mine.length >= 8) continue;
    if (!ST[who].cl.some(c => slots(c, from, to).length)) continue;
    const d = { type: p.type, r: p.r, from, to, why: one(p.why), late: one(LATE), doc: p.doc, off: [] }; let a;
    try { a = RL.on(at, () => RL.submit(d, apps, who)); } catch { continue; } // 규칙에 어긋나면(중복, 생리 월 2회 등) 다른 학생과 날짜로 다시 고른다
    if (!RL.isLate(a)) { a.late = d.late = ''; } a.id = apps.length + 1; run(a, d, p); apps.push(a); break;
  }
  return apps.sort((a, b) => a.at < b.at ? -1 : a.at > b.at ? 1 : a.id - b.id).map((a, i) => ({ ...a, id: i + 1 }));
}
let made = null;
export const cases = () => made ??= build();
