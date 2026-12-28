// 학교 AI(OpenAI 호환 주소)를 부르는 곳. 포트폴리오 설명(explain), 질문을 통계 조건으로 바꾸기(toQuery), 뜻으로 찾기(embed, rerank)에 쓴다.
// 숫자는 모두 이 프로그램이 계산하고 AI는 문장이나 조건만 만든다. 이름, 학번, 직접 적은 할 일과 메모는 보내지 않는다.
import { model, aim } from '../js/match.js';
import { valid } from '../js/ask.js';
const base = () => (process.env.HACKATHON_API_URL || '').trim().replace(/\/+$/, '');
export const ready = () => /^https:\/\/[\w.-]+\.ulsan\.ac\.kr(:\d+)?\//.test(base() + '/') && !!process.env.HACKATHON_API_KEY;
async function call(at, body, wait = 40000) {
  let r; try { r = await fetch(base() + at, { method: 'POST', redirect: 'error', signal: AbortSignal.timeout(wait), headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + process.env.HACKATHON_API_KEY }, body: JSON.stringify(body) }); }
  catch (e) { throw new Error(e.name === 'TimeoutError' ? '학교 AI가 제때 답하지 않았습니다. 다시 눌러 주세요' : '학교 AI에 연결하지 못했습니다'); }
  if (!r.ok) throw new Error(r.status === 429 ? '학교 AI에 요청이 몰렸습니다. 잠시 뒤 다시 눌러 주세요' : '학교 AI 응답 ' + r.status); return r.json();
}
const chat = async (messages, o = {}) => ((await call('/chat/completions', { model: process.env.HACKATHON_MODEL || 'qwen3.8-flash-next', max_tokens: 1500, temperature: .3, messages, ...o })).choices?.[0]?.message?.content || '').replace(/<think>[\s\S]*?<\/think>/g, '').replace(/\*\*/g, '').trim();
export const embed = async list => (await call('/embeddings', { model: 'bge-m3', input: list })).data.sort((a, b) => a.index - b.index).map(d => d.embedding);
export const rerank = async (query, documents) => (await call('/rerank', { model: 'bge-reranker-v2-m3', query, documents })).results.map(r => [r.index, r.relevance_score]);

/* 1. 포트폴리오 설명 */
const tn = t => `${Math.floor(t / 2) + 1}학년 ${t % 2 + 1}학기`, pc = v => Math.round(v * 100) + '%';
// 화면이 보낸 값 가운데 자료에 있는 이름만 쓴다. S: 학교 통계, M: 전공 자료, s: 샘플 학생 기록, names: 과목과 비교과 이름(Set)
export function facts({ S, M, s, names, F }, q) {
  if (!S || !M || !s || !Array.isArray(q?.plan)) return null;
  const plan = q.plan.filter(x => Array.isArray(x) && 'ca'.includes(x[1]) && [6, 7].includes(x[2]) && names.has(x[0])).slice(0, 12), m = model(s, M), of = new Map(m.next.map(v => [v.c, v])), cs = plan.filter(x => x[1] === 'c'), as = plan.filter(x => x[1] === 'a'), inPlan = new Set(cs.map(x => x[0]));
  const rest = m.next.filter(v => v.score >= .3 && !inPlan.has(v.c)).slice(0, 3), best = m.best >= 0 ? M.tracks[m.best] : null, J = S.job.who.find(w => w.f === q.field && !/알 수 없/.test(w.f)), done = s.club.filter(c => c[0] === 1).length, A = F && typeof q.co === 'string' && q.co ? aim(F, q.co, M.m, new Set(s.rows.map(r => r[0])), inPlan) : null;
  return { text: [`전공: ${M.m}`, `지금 학기: ${tn(5)}`, `지금까지 들은 과목 ${s.rows.length}개, 참여한 비교과 ${s.club.length}번(취업지원은 ${done}번)`,
    ...(best ? [`들은 과목으로 볼 때 가장 가까운 선배 갈래: 「${best.top[0]?.[0] || '여러 과목을 고르게 듣는'}」 갈래${m.like.length ? `. 이 갈래 선배가 많이 듣는 과목 가운데 이 학생도 들은 것: ${m.like.slice(0, 3).map(x => x.c).join(', ')}` : ''}`] : []),
    `4학년 계획에 넣은 과목: ${cs.slice(0, 6).map(x => `${x[0]}(${tn(x[2])}${of.has(x[0]) ? `, 3학년까지 이 과목을 남겨 둔 선배의 ${pc(of.get(x[0]).base)}가 4학년에 들음` : ''})`).join(' / ') || '없음'}`,
    `4학년 계획에 넣은 비교과: ${as.slice(0, 4).map(x => `${x[0]}(${tn(x[2])})`).join(' / ') || '없음'}`,
    `계획에 없지만 비슷하게 들은 선배가 4학년에 많이 들은 과목: ${rest.map(v => `${v.c}(남겨 둔 선배의 ${pc(v.base)})`).join(' / ') || '없음'}`,
    J ? `가고 싶은 분야: ${J.f}. 이 분야로 간 졸업생은 취업지원 비교과에 평균 ${J.job}번 감${J.away ? `, 장기현장실습을 한 비율 ${J.away}%` : ''}` : '가고 싶은 분야: 아직 고르지 않음',
    ...(A ? [`가고 싶은 회사: ${A.x.c}. ${A.g ? `이 회사로 간 같은 전공 선배가 절반 넘게 들은 과목 ${A.base.length}개 가운데 ${A.did}개를 이미 들었고 ${A.will}개를 계획에 넣음. 아직 남은 과목: ${A.left.slice(0, 3).map(c => c[0]).join(', ') || '없음'}` : '이 회사로 간 같은 전공 선배는 5명이 안 되어 견줄 자료가 없음'}`] : [])].join('\n') };
}
const RULE = `너는 대학생의 다음 학기 준비를 돕는 안내자다. 아래 [계산 결과]만 근거로 학생에게 직접 말하듯 설명한다.
- 한국어 존댓말로 3~4문장, 한 문단. 문장은 짧게 쓴다. 제목, 목록, 굵은 글씨, 이모지, 인사말은 쓰지 않는다.
- 쉬운 말로 쓴다. 과목은 '들었습니다', 비교과는 '참여했습니다', 졸업생은 그 분야로 '갔습니다'라고 쓴다. '진학', '수행', '이수', '궤적', '여정', '경로'라는 말은 쓰지 않는다.
- 지금까지 걸어온 길, 4학년 계획, 더 살펴볼 과목이나 비교과 순서로 쓴다. 계획이 없으면 살펴볼 것을 알려 준다.
- 숫자는 [계산 결과]에 있는 것만 그대로 쓰고 새로 계산하지 않는다. 비율은 두 개까지만 쓰고, 무엇의 비율인지(예: 이 과목을 남겨 둔 선배의 85%가 4학년에 들었습니다) 뜻을 바꾸지 않는다.
- [계산 결과]에 없는 과목, 자격증, 활동, 회사는 말하지 않는다. 과목의 내용이나 쓰임새를 짐작해 설명하지 않는다.
- 선배가 많이 했다는 사실일 뿐이다. 취업에 유리하다, 도움이 된다, 필수다, 중요하다, 핵심이다, 부족하다, 합격한다고 말하지 않는다.`;
// AI 글에 계산에 없는 숫자나 취업을 단정하는 말이 있으면 버리고 한 번 더 받는다.
export function problem(t, f) {
  if (!t || t.length < 40 || t.length > 700) return '길이';
  if (/[\u3040-\u30ff\u4e00-\u9fff]/.test(t)) return '한글 아닌 글자';
  const nums = s => s.match(/\d+(?:\.\d+)?/g) || [], allow = new Set(nums(f.text)), extra = nums(t).filter(n => !allow.has(n)); if (extra.length) return '계산에 없는 숫자 ' + extra.join(',');
  const claim = t.match(/유리|합격|보장|필수적|매우 중요|핵심|부족|선배(?:가|는) 없|취업률|도움이 (?:되|됩|될|된)|(?:꼭|반드시)[^.]{0,20}(?:야 합|야 해|하세요|하십)/); if (claim && !f.text.includes(claim[0])) return '단정 표현 ' + claim[0]; const hard = (t.match(/진학|수행|이수|궤적|여정|경로|…|귀하/g) || []).find(w => !f.text.includes(w)); return hard ? '쓰지 않을 말 ' + hard : ''; // 「유통경로론」처럼 과목 이름에 든 말은 괜찮다
}
export async function explain(f, talk = chat) {
  const m = [{ role: 'system', content: RULE }, { role: 'user', content: '[계산 결과]\n' + f.text }];
  for (let i = 0; i < 3; i++) { const t = await talk(m), p = problem(t, f); if (!p) return t; console.log('AI 글을 버림:', p); m.push({ role: 'assistant', content: t }, { role: 'user', content: `규칙에 어긋났다(${p}). 규칙을 지켜 처음부터 다시 써라.` }); }
  throw new Error('규칙에 맞는 글을 받지 못했습니다. 다시 눌러 주세요');
}

/* 2. 질문을 통계 조건으로 */
const schema = ({ S, cube, F }) => `질문을 통계 조건(JSON)으로 바꾼다. JSON 하나만 출력하고 다른 글은 쓰지 않는다. 답이나 숫자를 지어내지 않는다.
k는 일곱 가지다.
"club" 비교과 참석: {"k":"club","y":"연도 또는 빈칸","u":"소속 또는 빈칸","g":"종류 또는 빈칸","by":"빈칸, y(해마다 견줌), u(학부끼리 견줌), g(종류끼리 견줌) 가운데 하나","v":"who(사람 수) 또는 v(참석 횟수)","col":단과대학끼리 견주면 true}
"course" 전공 과목 수강: {"k":"course","m":"전공","c":"과목 이름 또는 빈칸","t":학기 번호(1학년 1학기 0, 1학년 2학기 1, …, 4학년 2학기 7) 또는 "","wide":학년 전체를 물으면 true이고 이때 t는 그 학년 1학기 번호(4학년이면 6)}
"job" 졸업하고 간 분야: {"k":"job","m":"전공 또는 빈칸","u":"단과대학 또는 빈칸"}
"field" 어떤 분야로 간 졸업생이 준비한 것: {"k":"field","f":"분야"}
"topic" 어떤 주제의 과목을 듣는 졸업생이 얼마나 되는지, 늘었는지(전공을 정하지 않은 질문): {"k":"topic","t":"주제"}
"firm" 아래 회사 목록에 있는 회사로 간 졸업생: {"k":"firm","c":"회사","m":"전공 또는 빈칸","w":"빈칸(어느 전공에서 몇 명이 갔고 무엇을 준비했는지), club(어떤 비교과에 갔는지), course(어떤 과목을 들었는지) 가운데 하나"}
"none" 위의 여섯으로 답할 수 없는 질문: {"k":"none"}
연도: ${cube.years.filter(Boolean).join(', ')} (올해는 2026, 작년은 2025)
종류: ${S.groups.join(', ')}
분야: ${S.fields.filter(f => !/알 수 없/.test(f)).join(', ')}
주제: ${S.course.trend.l.map(v => v.k).join(', ')}
회사: ${[...F.l, ...F.g].map(x => x.c).join(', ')} (삼성전자나 삼성은 삼성 계열)
소속: ${cube.units.filter(Boolean).join(', ')}
전공: ${S.course.majors.map(m => m.m).join(', ')}
이름은 위 목록에 있는 그대로 쓴다. 줄임말은 가장 가까운 이름으로 바꾼다.`;
export async function toQuery(q, D, talk = m => chat(m, { temperature: 0, max_tokens: 900 })) {
  const t = await talk([{ role: 'system', content: schema(D) }, { role: 'user', content: String(q).slice(0, 80) }]), j = t.match(/\{[\s\S]*\}/)?.[0]; let x = null; try { x = JSON.parse(j); } catch { } return valid(x, D);
}

/* 3. 뜻으로 찾은 목록에서 맞는 것만 남기기 */
const KEEP = '대학생이 적은 말과 목록을 보고, 그 학생에게 보여 줄 만한 항목의 번호만 고른다. 뜻이 맞는 것만 고르고, 글자만 비슷하거나 관계가 먼 것은 뺀다.';
// 회사에서 맡을 일과 이어지는 과목을 고를 때는 더 엄격하게 본다.
export const WORK = '회사에서 하는 일과 대학 과목 목록을 보고, 그 일을 하는 사람이 직접 쓰는 지식을 배우는 과목의 번호만 고른다. 관계가 조금 있는 정도면 고르지 않는다. 개론, 세미나, 특강, 기초 실험, 캡스톤디자인, 현장실습처럼 이름이 넓은 과목은 이름에 그 일이 분명히 드러날 때만 고른다.';
export async function choose(q, list, talk = m => chat(m, { temperature: 0, max_tokens: 700 }), rule = KEEP) {
  const t = await talk([{ role: 'system', content: rule + ' 답은 [1,4,7]처럼 번호 배열 하나만 쓴다. 맞는 것이 없으면 []라고 쓴다.' }, { role: 'user', content: `${rule === WORK ? '하는 일' : '학생이 적은 말'}: ${String(q).slice(0, 80)}\n목록:\n${list.map((s, i) => `${i + 1}. ${s}`).join('\n')}` }]), j = t.match(/\[[\d,\s]*\]/g)?.at(-1); return j ? new Set(JSON.parse(j).map(v => v - 1)) : null;
}
// 과목마다 가장 가까운 일 하나를 고른다. roles: [{ k, q }], list: '과목 (전공)' → 과목마다 일 번호(없으면 -1). 형식이 어긋나면 null
export async function sort(roles, list, talk = m => chat(m, { temperature: 0, max_tokens: 2400 })) {
  const t = await talk([{ role: 'system', content: `대학 과목을 회사에서 하는 일과 잇는다. 과목마다, 그 과목에서 배운 지식을 날마다 직접 쓰는 일 하나의 번호를 고른다. 여러 일에 두루 쓰이거나 관계가 조금 있는 정도면 0을 쓴다. 세미나, 특강, 개론, 일반 과학, 수학, 캡스톤디자인, 현장실습, 어학, 문학, 역사는 0이다.\n일:\n${roles.map((r, i) => `${i + 1}. ${r.k}: ${r.q}`).join('\n')}\n답은 과목마다 한 줄씩 「과목번호: 일번호」로만 쓴다. 예) 3: 4` }, { role: 'user', content: list.map((s, i) => `${i + 1}. ${s}`).join('\n') }]);
  const o = list.map(() => null); for (const m of t.matchAll(/^\s*(\d+)\s*[:：]\s*(\d*)/gm)) if (o[m[1] - 1] === null) o[m[1] - 1] = +m[2] >= 1 && +m[2] <= roles.length ? m[2] - 1 : -1;
  return o.filter(v => v !== null).length >= list.length * .95 ? o.map(v => v ?? -1) : null;
}
