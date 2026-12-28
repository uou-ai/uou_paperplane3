// 결석·결시 신고의 규칙(학사운영 규정 제35조, 학칙 제33조). 화면과 시험(test/)이 함께 쓴다.
// 아래 C·COL·U·ST는 지어낸 학과와 학생이고, 신고 통계의 가상 사례와 시험(test/)에만 쓴다(demo).
// 로그인하는 학생과 과목은 학교 자료로 만든 js/roster.js에서 읽어 더한다.
globalThis.RULES=(()=>{
// 확인 중인 규칙. 답을 받으면 여기만 바꾼다. 신고기한: 마지막 날부터 며칠 안(null=제한 없음), 학부장반려: 학부(과)장이 반려할 수 있는지
// 결시사후신고: 결시는 시험 시작 전 신고가 원칙(학칙 제33조 제3항). true=늦어도 이유를 받고 '사후 신고'로 표시, false=받지 않음
const P={신고기한:null,학부장반려:true,결시사후신고:true};
// 학부(과)장·학장은 학생 소속 기준. 학사운영 규정 제35조. ex: 결시 신고 가능, must: 반드시 승인, max: 기간 한도(일)
const R={
1:{n:'병사 관계(예비군·병역판정검사 등)',short:'병사 관계',ex:1,must:1,doc:'소집통지서 등',tip:'증빙서류에 적힌 시간만 인정합니다.'},
2:{n:'군입대',short:'군입대',ex:1,must:1,doc:'입영통지서',tip:'학기의 3분의 2 이상 출석하고 중간시험을 마친 뒤 입대하는 경우입니다. 별도 시험은 생략할 수 있습니다.'},
3:{n:'생리',short:'생리',ex:0,must:1,max:1,doc:'',tip:'월 1일, 학기당 4일까지이며 시험 기간에는 쓸 수 없습니다.'},
4:{n:'본인 결혼, 가족 사망',short:'경조사',ex:1,must:0,max:7,doc:'청첩장·사망확인서 등',tip:'1주일까지 인정합니다.'},
5:{n:'질병·부상',short:'질병·부상',ex:1,must:0,doc:'진료확인서 등',tip:'학기 총 수업시간의 3분의 1 미만까지 인정할 수 있습니다. 병명은 적지 않아도 됩니다.'},
6:{n:'공공기관 요청 행사',short:'공공기관 행사',ex:1,must:0,doc:'협조 공문',tip:'학생지원처장이 인정한 기간입니다.'},
7:{n:'현장견학·실습·답사',short:'견학·실습',ex:1,must:0,doc:'참가 확인서',tip:'학부장이 인정한 기간입니다.'},
8:{n:'조기취업(졸업예정자)',short:'조기취업',ex:1,must:0,doc:'재직증명서 등',tip:'한 학기만 인정합니다. 결석은 학사관리팀 확인을 먼저 받습니다.'},
9:{n:'체육특기자 대회·국가대표 훈련',short:'체육특기자',ex:1,must:1,doc:'출전·소집 확인서',tip:'학기 총 수업시간의 2분의 1까지 인정합니다. 인정되는 대회인지 확인이 필요합니다.'},
'9b':{n:'체육특기자 일반 훈련',short:'체육 훈련',ex:0,must:1,doc:'훈련 확인서',tip:'결시 사유로는 쓸 수 없습니다. 비육성종목은 국가대표 소집 훈련만 인정합니다.'},
10:{n:'기타(면접·동아리 행사 등)',short:'기타',ex:1,must:0,doc:'관련 확인서',tip:'담당교수가 부득이하다고 인정한 기간만 해당합니다.'}};
const C={a:{n:'열역학(01)',p:'한바다',w:[[1,'2교시'],[1,'3교시']]},b:{n:'유체역학(02)',p:'윤슬빛',w:[[1,'5교시'],[3,'5교시']]},c:{n:'기계요소설계(01)',p:'서가온',w:[[2,'3교시'],[4,'3교시']]},d:{n:'전산기계제도(03)',p:'한바다',w:[[3,'2교시'],[3,'3교시']]},e:{n:'공학윤리(05)',p:'문다솜',w:[[5,'4교시']]},
f:{n:'마케팅원론(01)',p:'남다온',w:[[1,'3교시'],[3,'3교시']]},g:{n:'재무관리(02)',p:'류가람',w:[[2,'5교시'],[4,'5교시']]},i:{n:'조직행동론(01)',p:'남다온',w:[[5,'2교시']]},j:{n:'지방자치론(01)',p:'은가비',w:[[2,'2교시'],[5,'2교시']]},k:{n:'정책분석평가론(01)',p:'고운결',w:[[4,'4교시']]},l:{n:'재무행정론(01)',p:'고운결',w:[[1,'4교시'],[3,'4교시']]},
o:{n:'제어공학(01)',p:'한울찬',w:[[1,'2교시'],[3,'2교시']]},q:{n:'전기기기(01)',p:'이든솔',w:[[2,'4교시'],[4,'4교시']]},r:{n:'마이크로프로세서(02)',p:'이든솔',w:[[1,'6교시'],[5,'3교시']]},
t:{n:'운영체제(01)',p:'나린빛',w:[[1,'3교시'],[3,'3교시']]},u:{n:'알고리즘(01)',p:'도담온',w:[[2,'2교시'],[4,'2교시']]},v:{n:'데이터베이스(02)',p:'도담온',w:[[1,'5교시'],[5,'5교시']]},
w:{n:'반응공학(01)',p:'새론별',w:[[1,'4교시'],[3,'4교시']]},x:{n:'기기분석(01)',p:'예그린',w:[[2,'3교시'],[4,'3교시']]},z:{n:'고분자공학(02)',p:'예그린',w:[[1,'7교시'],[5,'4교시']]}};
// 단과대학(COL) 아래에 학과(U)가 있다. 학과마다 학생, 교수, 학과사무실, 학과장이 모두 있어야 신고가 끝까지 간다(test/에서 확인).
const COL={eng:'가상공과대학',biz:'가상경영공공대학'},U={me:{n:'기계공학과',col:'eng'},ee:{n:'전기전자공학과',col:'eng'},cs:{n:'컴퓨터공학과',col:'eng'},ch:{n:'화학공학과',col:'eng'},ba:{n:'경영학과',col:'biz'},pa:{n:'행정학과',col:'biz'}};
const EN=['a','b','c','d','e'],ST={h:{n:'김하늘',no:'20990001',y:3,u:'me',m:'기계공학',cl:EN},m:{n:'이마루',no:'20990002',y:4,u:'me',m:'기계공학',cl:EN},s:{n:'박새봄',no:'20990003',y:3,u:'me',m:'기계공학',cl:EN},n:{n:'정노을',no:'20990004',y:2,u:'ba',m:'경영학',cl:['f','g','i']},y:{n:'한여울',no:'20990005',y:3,u:'pa',m:'행정학',cl:['j','k','l']},
e:{n:'오하람',no:'20990006',y:3,u:'ee',m:'전기전자공학',cl:['o','q','r']},c:{n:'서나래',no:'20990007',y:3,u:'cs',m:'컴퓨터공학',cl:['t','u','v']},g:{n:'강다온',no:'20990008',y:3,u:'ch',m:'화학공학',cl:['w','x','z']}},DW='일월화수목금토';
// 학과마다 더한 연습용 학생. 과목은 그 학과 학생과 같고, 학년은 YEARS 차례대로 붙인다. 이름은 모두 지어낸 것이다.
const YEARS=[1,1,2,2,2,3,3,3,4,4],MORE={me:'강솔비 고단우 권나루 김보슬 남시내 노아람 류새한 문여름 박겨울 배한결',ee:'백가을 변이슬 서도담 성마음 손빛나 송하제 신아롬 심누리 안다빛 양솔잎',cs:'엄하얀 여울비 오로운 우찬솔 원새얀 유다온 윤달빛 이룸솔 임보람 장하루',
ch:'전푸름 정가온 조은솔 주라온 진해솔 차미르 채운별 최나봄 추아라 하늘솔',ba:'허다솔 현보름 홍시원 황단풍 곽한별 구슬아 기새론 길벗솔 도한솔 라하늬',pa:'마로솔 맹초롱 명아름 모란빛 민들샘 방새벽 봉나래 사랑솔 설하나 소리울'};
for(const o of Object.values(U))o.demo=1;
let last=20990008;for(const [u,l] of Object.entries(MORE)){const {m,cl}=Object.values(ST).find(s=>s.u===u);l.split(' ').forEach((n,i)=>{ST[u+(i+1)]={n,no:String(++last),y:YEARS[i],u,m,cl}})}
{const X=globalThis.ROSTER;if(X){Object.assign(C,X.C);Object.assign(COL,X.COL);Object.assign(U,X.U);Object.assign(ST,X.ST)}}
const PR=[...new Set(Object.values(C).map(c=>c.p))];
const RO={stu:'학생',acad:'학사관리팀',prof:'담당교수',office:'학과사무실',chair:'학부(과)장',dean:'단과대학'},SG=['담당','팀(실)장','부학장','학장'];
// 오늘 날짜. on(날짜, 일)은 그 날짜에 한 것처럼 일을 처리한다(가상 사례와 시험에만 쓴다).
let clock='';const on=(day,fn)=>{const was=clock;clock=day;try{return fn()}finally{clock=was}};
const dt=s=>{const[y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)},iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`,today=()=>clock||iso(new Date()),gap=(a,b)=>Math.round((dt(b)-dt(a))/864e5),md=s=>{const d=dt(s);return`${d.getMonth()+1}. ${d.getDate()}.`};
// 신고 종류. '결석+결시'는 두 규칙을 모두 따른다. skips: 결석이 들어 있음, sits: 결시가 들어 있음
const BOTH='결석+결시',TYPES=['결석','결시',BOTH],skips=a=>a.type!=='결시',sits=a=>a.type!=='결석';
const path=a=>[...(skips(a)&&a.r==='8'?['acad']:[]),'prof','office','chair','dean'];
const L=(t,w,x,y)=>({t,w,x,y});
const nextMon=()=>{const d=dt(today());d.setDate(d.getDate()+((8-d.getDay())%7||7));return iso(d)};
// 과목별 첫 시험일과 신고일을 비교한다. 시험 시각은 모르므로 당일 신고는 승인자가 확인한다.
// 결석+결시는 기간 중 어느 날이 시험인지 모르므로 마지막 수업일을 시험일로 본다(last).
const exam=(id,f,t,last)=>{for(let i=0,n=Math.min(gap(f,t),6);i<=n;i++){const d=dt(last?t:f);d.setDate(d.getDate()+(last?-i:i));if(C[id].w.some(w=>w[0]===d.getDay()))return iso(d)}};
const timing=a=>{if(!sits(a)||!a.from||!a.to||a.from>a.to)return null;const x=a.cs.map(c=>({c:c.c,d:exam(c.c,a.from,a.to,a.type===BOTH)})).filter(v=>v.d),late=x.filter(v=>v.d<a.at),day=x.filter(v=>v.d===a.at),nm=l=>l.map(v=>`${C[v.c].n} ${md(v.d)}`).join(', ');return late.length?{k:'late',t:'사후 신고',m:nm(late)}:day.length?{k:'day',t:'시험 당일 신고',m:nm(day)}:x.length?{k:'pre',t:'시험 전에 신고',m:''}:null};
const isLate=a=>timing(a)?.k==='late';
// 처음 상태. 신고는 하나도 없다. draft는 신고서의 첫 입력값이다.
const seed=()=>({next:101,draft:{type:'결시',r:'5',from:nextMon(),to:nextMon(),why:'입원 예정',late:'',doc:'입원확인서(예시).pdf',off:[]},apps:[]});
const slots=(id,f,t)=>{const o=[];if(!f||!t||f>t)return o;const n=Math.min(gap(f,t),6);for(const w of C[id].w)for(let i=0;i<=n;i++){const d=dt(f);d.setDate(d.getDate()+i);if(d.getDay()===w[0]){o.push(w);break}}return o};
// 이 과목 수업이 있는 가장 가까운 날(내일부터). 신고서에서 과목을 눌러 날짜를 맞출 때 쓴다.
const nextOn=id=>{const d=dt(today());do d.setDate(d.getDate()+1);while(!C[id].w.some(w=>w[0]===d.getDay()));return iso(d)},days=id=>[...new Set(C[id].w.map(w=>DW[w[0]]))].join('·');
const now=a=>a.dead||a.st>=path(a).length?null:path(a)[a.st];
const state=a=>a.dead?'반려':a.hold?'보완 요청':now(a)?RO[now(a)]+(now(a)==='dean'?' '+SG[a.sg]:'')+' 차례':'승인 완료';

// 학과사무실·학부(과)장은 자기 학과, 단과대학은 자기 단과대학 학생의 신고만 처리한다. unit을 비우면 소속을 가리지 않는다(관리자).
// 단과대학 결재는 sign으로 나눈다. staff: 부학장까지, top: 학장만, 비우면 모두(관리자).
const under=(who,r,unit)=>!unit||(r==='dean'?U[ST[who].u].col:ST[who].u)===unit;
const mine=(a,r,prof,unit,sign)=>!a.hold&&now(a)===r&&(r!=='dean'||!sign||(sign==='top')===(a.sg===SG.length-1))&&(r==='prof'?a.cs.some(c=>c.s==='wait'&&C[c.c].p===prof):r==='acad'||under(a.who,r,unit));
const follow=a=>!now(a)&&!a.dead&&sits(a)?a.cs.filter(c=>c.s==='ok'&&!c.mk):[];
const LATE='시험 전에 신고하지 못한 이유를 적어 주세요.',filed=(d,apps)=>apps.find(a=>a.id===d.edit)?.at||today();
// 생리 결석은 월 1일(제35조 제1항 제3호). 같은 달에 이미 낸 신고를 찾는다. 반려된 신고와 지금 고치는 신고는 세지 않는다.
const monthly=(d,apps,who)=>d.type==='결석'&&d.r==='3'&&d.from?apps.find(a=>a.who===who&&a.r==='3'&&!a.dead&&a.id!==d.edit&&a.from.slice(0,7)===d.from.slice(0,7)):undefined;
function check(d,apps,who){const e=[],r=R[d.r],cs=ST[who].cl.filter(c=>slots(c,d.from,d.to).length&&!d.off.includes(c));
if(!d.from||!d.to)e.push('기간을 넣어 주세요.');else if(d.from>d.to)e.push('끝나는 날이 시작하는 날보다 빠릅니다.');else{const n=gap(d.from,d.to)+1;
if(r.max&&n>r.max)e.push(`이 사유는 한 번에 ${r.max}일까지 신고할 수 있습니다.`);
if(d.r==='3'){const p=apps.filter(a=>a.who===who&&a.r==='3'&&!a.dead&&a.id!==d.edit);const m=monthly(d,apps,who);if(m)e.push(`${dt(m.from).getMonth()+1}월에 이미 생리 결석을 신고했습니다(${m.id}번, ${md(m.from)}). 월 1일까지만 신청할 수 있습니다.`);if(p.length>=4)e.push('이번 학기 4일을 모두 썼습니다.')}
if(P.신고기한!=null&&gap(d.to,today())>P.신고기한)e.push(`마지막 날부터 ${P.신고기한}일 안에 신고해야 합니다.`);
if(!cs.length)e.push('신고할 과목이 없습니다. 기간이나 과목 선택을 확인해 주세요.');
const dup=apps.find(a=>a.who===who&&!a.dead&&a.id!==d.edit&&(a.type===d.type||a.type===BOTH||d.type===BOTH)&&a.from<=d.to&&a.to>=d.from&&a.cs.some(c=>c.s!=='no'&&cs.includes(c.c)));if(dup)e.push(`같은 기간과 과목의 신고(${dup.id}번)가 이미 있습니다.`)}
if(sits(d)&&!r.ex)e.push(`${r.short} 사유로는 결시 신고를 할 수 없습니다(제35조 제2항).`);
if(r.doc&&!d.doc)e.push('증빙서류를 붙여 주세요.');const tm=timing({...d,at:filed(d,apps),cs:cs.map(c=>({c}))});if(tm?.k==='late'){if(!P.결시사후신고)e.push('결시는 시험 시작 전에 신고해야 합니다(학칙 제33조 제3항).');else if(!d.late?.trim())e.push(LATE)}return{e,cs,tm}}
const asApp=(d,apps,who)=>({id:'새 신고',who,type:d.type,r:d.r,from:d.from,to:d.to,why:d.why,late:d.late||'',doc:d.doc,at:filed(d,apps),st:0,sg:0,log:[],cs:check(d,apps,who).cs.map(c=>({c,s:'wait'}))});
// 신고를 내거나 보완해서 다시 낸다. 새 신고면 번호를 붙이지 않고 돌려준다.
function submit(d,apps,who){const {e}=check(d,apps,who);if(e.length)throw new Error(e[0]);const n=asApp(d,apps,who);
if(!d.edit){n.log=[L(today(),'학생',isLate(n)?'사후 신고':'신고',isLate(n)?n.late:'')];return n}
const a=apps.find(x=>x.id===d.edit&&x.who===who);if(!a?.hold)throw new Error('보완 요청을 받은 신고만 고칠 수 있습니다');
const same=['type','r','from','to'].every(k=>a[k]===n[k])&&a.cs.map(c=>c.c).sort().join()===n.cs.map(c=>c.c).sort().join();
if(same){a.why=n.why;a.late=n.late;a.doc=n.doc}else Object.assign(a,{...n,id:a.id,at:a.at,log:a.log});
delete a.hold;a.log.push(L(today(),'학생','보완해서 다시 제출',same?'':'신고 내용이 바뀌어 처음부터 승인받습니다'));return a}
// 승인·보완 요청·반려. k: ok, all(단과대학 남은 결재. 직원은 부학장까지), hold, no
function act(a,r,prof,k,cid,y,unit,sign){const w=r==='prof'?prof+' 교수':RO[r],t=today(),rule=R[a.r];y=(y||'').trim();
if(!['ok','all','hold','no'].includes(k)||!mine(a,r,prof,unit,sign))throw new Error('지금 처리할 차례가 아닙니다');
if(r==='dean'&&sign)hear(a,r,prof,unit,sign);// 단과대학 직원이 결재를 시작했으면 남은 직원 결재를 다시 알리지 않는다
const c=r==='prof'?a.cs.find(c=>c.c===cid&&c.s==='wait'&&C[c.c].p===prof):null,nm=c?C[c.c].n+' ':'';
if(r==='prof'&&!c)throw new Error('이미 처리한 과목이거나 담당 과목이 아닙니다');
if(k==='all'&&r!=='dean')throw new Error('지금 처리할 차례가 아닙니다');
if(k==='no'&&(rule.must||r==='office'||r==='chair'&&!P.학부장반려))throw new Error('이 신고는 반려할 수 없습니다. 증빙이 부족하면 보완을 요청하세요');
if((k==='hold'||k==='no')&&!y)throw new Error('사유를 적어 주세요');
let m;
if(k==='hold'){a.hold={w,y};a.log.push(L(t,w,nm+'보완 요청',y));m='학생에게 보완을 요청했습니다'}
else if(k==='no'){a.log.push(L(t,w,nm+'반려',y));if(c){c.s='no';c.t=t}else a.dead=1;m='반려했습니다'}
else if(r==='prof'){c.s='ok';c.t=t;a.log.push(L(t,w,nm+'승인'));m=nm+'승인했습니다'}
else if(r==='dean'){do{a.log.push(L(t,w,SG[a.sg]+' 결재'));a.sg++}while(k==='all'&&a.sg<(sign==='staff'?3:4));if(a.sg===4)a.st++;m=a.sg===4?'최종 승인되었습니다':SG[a.sg]+' 차례로 넘어갔습니다'}
else{a.log.push(L(t,w,r==='office'?'접수':'확인'));a.st++;m='다음 단계로 보냈습니다'}
if(r==='prof'&&!a.hold&&a.cs.every(c=>c.s!=='wait')){if(a.cs.some(c=>c.s==='ok'))a.st++;else a.dead=1}
return m}
// 반려 알림. 처리 기록의 반려 줄을 그대로 쓰고, 학생이 확인하면 그 줄에 seen을 남긴다. 과목 하나만 반려되어도 알린다.
const rejects=a=>a.log.filter(l=>l.w!=='학생'&&/(^| )반려$/.test(l.x));
const unread=(apps,who)=>apps.filter(a=>a.who===who).flatMap(a=>rejects(a).filter(l=>!l.seen).map(l=>({a,l})));
// 그 밖에 학생이 알아야 할 소식: 보완 요청(다시 내기 전까지), 최종 승인, 별도 시험·과제 안내
const tells=a=>a.log.filter(l=>l.w!=='학생'&&(l.x==='학장 결재'||/ (별도 시험|과제물|생략) 안내$/.test(l.x)||a.hold&&l===a.log.at(-1)));
const told=(apps,who)=>apps.filter(a=>a.who===who).flatMap(a=>tells(a).filter(l=>!l.seen).map(l=>({a,l})));
function seen(a,who){if(a?.who!==who)throw new Error('내 신고만 확인할 수 있습니다');for(const l of [...rejects(a),...tells(a)])l.seen=1}
// 승인 요청 알림. 앞 단계가 승인해 차례가 된 신고를 그 단계의 승인자에게 알린다. 확인하면 heard에 그때까지 학생이 낸 횟수를 적어, 보완해서 다시 내면 또 알린다.
const filings=a=>a.log.filter(l=>l.w==='학생').length,desk=(r,prof,sign)=>r==='prof'?prof:r+(sign||'');
// l은 이 차례로 넘긴 기록이다. 교수끼리는 순서가 없으므로 교수에게는 다른 교수의 처리를 빼고 보여 준다.
const asks=(apps,r,prof,unit,sign)=>apps.filter(a=>mine(a,r,prof,unit,sign)&&filings(a)>(a.heard?.[desk(r,prof,sign)]||0)).map(a=>({a,l:a.log.filter(l=>r!=='prof'||!/ 교수$/.test(l.w)).at(-1),cs:r==='prof'?a.cs.filter(c=>c.s==='wait'&&C[c.c].p===prof):[]}));
// 결시가 최종 승인되면 담당교수에게 별도 시험이나 과제를 정하라고 알린다.
const marks=(apps,prof)=>apps.map(a=>({a,l:a.log.at(-1),mk:1,cs:follow(a).filter(c=>C[c.c].p===prof)})).filter(v=>v.cs.length&&!v.a.heard?.['mark '+prof]);
function hear(a,r,prof,unit,sign){const k=a&&r==='prof'&&follow(a).some(c=>C[c.c].p===prof);if(!k&&(!a||!mine(a,r,prof,unit,sign)))throw new Error('내 차례의 신고만 확인할 수 있습니다');a.heard={...a.heard,...(k?{['mark '+prof]:1}:{[desk(r,prof,sign)]:filings(a)})}}
// 결시 승인 뒤 별도 시험·과제 안내
function mark(a,prof,cid,k,day,m){const c=follow(a).find(c=>c.c===cid&&C[c.c].p===prof);if(!c)throw new Error('안내할 과목이 아닙니다');
if(!['별도 시험','과제물',...(a.r==='2'?['생략']:[])].includes(k))throw new Error('방법을 골라 주세요');if(k!=='생략'&&!day)throw new Error('날짜를 골라 주세요');
c.mk={k,d:day||'',m:(m||'').trim()};a.log.push(L(today(),prof+' 교수',C[c.c].n+' '+k+' 안내'))}
return{on,BOTH,TYPES,skips,sits,P,R,C,COL,U,ST,DW,PR,RO,SG,dt,iso,today,gap,md,path,L,exam,timing,isLate,seed,slots,nextOn,days,now,state,mine,follow,LATE,filed,monthly,check,asApp,submit,act,rejects,unread,told,seen,asks,marks,hear,under,mark}})();
