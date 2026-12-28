// UWIN 자료 API. 모든 자료가 같은 주소를 쓰고, 요청코드(reqCode)와 키(apiKey)로 어떤 자료인지 가린다.
// 새 자료를 받으면 .env에 UWIN_<이름>_CODE, UWIN_<이름>_KEY 두 줄을 넣고 callUwin('<이름>', 조건)으로 부른다.
// 주소도 .env의 UWIN_URL에 둔다(안내문의 callData 주소).
export async function callUwin(name, body) {
  const code = process.env[`UWIN_${name}_CODE`], key = process.env[`UWIN_${name}_KEY`];
  const at = process.env.UWIN_URL || ''; if (!/^https:\/\/[\w.-]+\.ulsan\.ac\.kr(:\d+)?\//.test(at)) throw new Error('.env의 UWIN_URL에 울산대 API 주소(https)를 넣어 주세요');
  if (!code || !key) throw new Error(`.env에 UWIN_${name}_CODE와 UWIN_${name}_KEY를 넣어 주세요`);
  let r; try { r = await fetch(at, { method: 'POST', redirect: 'error', signal: AbortSignal.timeout(32000), headers: { 'Content-Type': 'application/json', reqCode: code, apiKey: key }, body: JSON.stringify(body) }); }
  catch (e) { throw new Error(e.name === 'TimeoutError' ? '학교 API가 30초 안에 답하지 않았습니다' : '학교 API에 연결하지 못했습니다. 허용된 인터넷(IP)인지 확인하세요'); }
  if (!r.ok) throw new Error('학교 API 응답 ' + r.status);
  const j = await r.json().catch(() => null); if (!Array.isArray(j?.data)) throw new Error('학교 API 응답에 자료 목록이 없습니다');
  return j.data;
}
