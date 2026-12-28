// 로그인 계정. 이름과 번호는 모두 지어낸 것이다. 학생과 과목은 학교 자료로 만든 js/roster.js(ROSTER)에서 읽는다.
// role은 rules.js의 승인 단계 이름과 같다. sign은 단과대학 안에서 맡은 결재(staff: 부학장까지, top: 학장).
const { C, ST, RO, now, path } = globalThis.RULES, { U, COL, STAFF, ...X } = globalThis.ROSTER;
const units = Object.keys(U), cols = Object.keys(COL), PROF = [...new Map(Object.values(X.C).map(c => [c.p, c.u]))]; // 교수 이름, 학부(교양은 빈칸)
const list = (ks, no, f) => ks.map((k, i) => ({ id: no[0] + (+no.slice(1) + i), unit: k, ...f(k) }));
export const PEOPLE = [
  ...Object.entries(X.ST).map(([k, s]) => ({ id: s.no, name: s.n, role: 'stu', who: k, unit: s.u, kind: '학생', desc: `${s.m} ${s.y}학년` })),
  ...PROF.map(([p, u], i) => ({ id: 'P' + (101 + i), name: p, role: 'prof', prof: p, unit: u, kind: '교원', desc: Object.values(X.C).filter(c => c.p === p).map(c => c.n.replace(/\(\d+\)$/, '')).join(', ') })),
  ...list(units, 'P201', u => ({ name: STAFF.chair[u], role: 'chair', kind: '교원', desc: `학부장, ${U[u].n}` })),
  ...list(cols, 'P301', c => ({ name: STAFF.top[c], role: 'dean', sign: 'top', kind: '교원', desc: `학장, ${COL[c]}` })),
  ...list(units, 'S101', u => ({ name: STAFF.office[u], role: 'office', kind: '직원', desc: `학과사무실, ${U[u].n}` })),
  ...list(cols, 'S201', c => ({ name: STAFF.staff[c], role: 'dean', sign: 'staff', kind: '직원', desc: `단과대학 팀장, ${COL[c]}` })),
  { id: 'S301', name: '마루한', role: 'acad', unit: '', kind: '직원', desc: '학사관리팀, 조기취업 확인' },
  { id: 'admin', name: '관리자', role: 'admin', unit: '', kind: '관리자', desc: '모든 화면과 모든 단계' },
];
// 로그인 화면의 묶음. 학부마다 신고가 거쳐 가는 순서로 보여 준다.
const of = (role, unit) => PEOPLE.filter(p => p.role === role && p.unit === unit), dean = c => ['staff', 'top'].map(s => of('dean', c).find(p => p.sign === s));
export const TEAMS = [...units.map(k => [U[k].n, [...of('prof', k), ...of('office', k), ...of('chair', k), ...dean(U[k].col)]]), ['교양 과목 교수', of('prof', '')], ['학사관리팀과 관리자', PEOPLE.filter(p => p.role === 'acad' || p.role === 'admin')]];
// 이 신고를 처리하는 사람을 순서대로. s: done(마침), now(지금 차례), wait(기다림), no(반려), stop(반려되어 진행 안 함)
export function chain(a) {
  const u = ST[a.who].u, at = now(a) ? a.st : a.dead ? -1 : 9, p = path(a), st = i => a.dead ? (i < a.st ? 'done' : i === a.st ? 'no' : 'stop') : i < at ? 'done' : i === at ? 'now' : 'wait';
  return p.flatMap((r, i) => r === 'prof' ? a.cs.map(c => ({ role: RO.prof, who: PEOPLE.find(x => x.prof === C[c.c].p), what: C[c.c].n, s: c.s === 'ok' ? 'done' : c.s === 'no' ? 'no' : st(i) }))
    : r === 'dean' ? [['staff', '부학장까지', 0, 3], ['top', '학장', 3, 4]].map(([g, what, lo, hi]) => ({ role: RO.dean, what, who: of('dean', U[u].col).find(x => x.sign === g), s: st(i) !== 'now' && st(i) !== 'no' ? st(i) : a.sg >= hi ? 'done' : a.sg >= lo ? st(i) : a.dead ? 'stop' : 'wait' }))
      : [{ role: RO[r], what: '', who: r === 'acad' ? PEOPLE.find(x => x.role === 'acad') : of(r, u)[0], s: st(i) }]);
}
export const byId = id => PEOPLE.find(p => p.id.toLowerCase() === String(id || '').trim().toLowerCase());
// 화면별 권한. 관리 화면의 권한표도 이 값으로 그린다.
const ALL = ['stu', 'prof', 'office', 'chair', 'dean', 'acad', 'admin'];
export const CAN = {
  '결석·결시 신고하기': ['stu'], '신고 승인': ALL.slice(1), 관리대장: ['office', 'admin'], '모든 단계 대신 처리': ['admin'],
  '전공 항로와 비교과 찾기': ALL, '다음 과목 추천': ['stu'], '포트폴리오 저장': ['stu'], '학생 포트폴리오 보기': ['prof', 'chair', 'admin'], '포트폴리오 의견': ['prof', 'chair', 'admin'], '비교과·수강·졸업 통계': ALL, '신고 통계': ['admin'], '자료 연결 상태': ['admin'],
};
export const can = (u, what) => CAN[what].includes(u.role);
