/* 연구 미팅, 반복 세미나, 학사일정의 날짜와 시간 계산. 화면은 life.js에 있다. */
import*as M from'./store.js?v=30';
const{S,num,day,now,md,uid}=M;
export const hm=m=>m<60?`${m}분`:`${Math.floor(m/60)}시간${m%60?` ${m%60}분`:''}`;
const min=t=>{const[h,m]=t.split(':').map(Number);return h*60+m},clock=n=>`${String(Math.floor(n/60)%24).padStart(2,'0')}:${String(n%60).padStart(2,'0')}`;
export const KIND={meet:'연구 미팅',seminar:'반복 일정',school:'학사일정',paper:'논문 투고'};
export const mon=n=>n-(new Date(n*864e5).getUTCDay()+6)%7;
/* 걸리는 시간. 끝나는 시각이 없으면 한 시간으로 본다. */
export const span=e=>!lab(e)?0:e.t1&&e.t2&&e.t2>e.t1?min(e.t2)-min(e.t1):60;
export const time=e=>e.t1?`${e.t1}${e.t2?`~${e.t2}`:''}`:'';
/* 좁은 칸에서는 앞의 학년도를 뺀다 */
export const brief=t=>t.replace(/^20\d\d학년도 (?=1학기)/,'');
export const range=(d,end)=>end&&end!==d?`${md(d)} ~ ${md(end)}`:md(d);
/* a일부터 b일까지(날짜 번호) 열리는 일정. 반복은 한 번씩 펼치고, 쉬는 주는 skip으로 표시한다. */
export function occ(a,b,f=()=>true){const o=[];for(const e of S.D.events){if(!e.d||!f(e))continue;const s=num(e.d),len=e.end?Math.max(num(e.end)-s,0):0;
    if(!e.rep){if(s<=b&&s+len>=a)o.push({e,d:e.d,end:e.end||'',skip:false});continue}
    const z=e.until?Math.min(num(e.until),b):b,W=e.order?.length?turns(e,b):null;for(let n=s<a?s+Math.ceil((a-s)/e.rep)*e.rep:s;n<=z;n+=e.rep){const d=day(n);o.push({e,d,end:'',skip:e.skip.includes(d)||offs().has(d),who:W?.get(d)||'',me:!!W&&!!e.mine&&W.get(d)===e.mine,est:!!W&&d>e.at})}}
  return o.sort((x,y)=>x.d<y.d?-1:x.d>y.d?1:(x.e.t1||'')<(y.e.t1||'')?-1:1)}
/* 돌아가며 발표하는 일정의 순서. 기준일(at)에 내가 발표하고, 쉬는 주가 있으면 뒤 순서가 한 번씩 밀린다. */
function turns(e,b){const of=offs(),L=[],m=new Map(),N=e.order.length,z=Math.max(b,num(e.at||e.d)+84);for(let n=num(e.d);n<=z;n+=e.rep){const d=day(n);if(!e.skip.includes(d)&&!of.has(d))L.push(d)}
  const a=L.findIndex(d=>d>=(e.at||e.d)),i=Math.max(e.order.indexOf(e.mine),0);if(a>=0)L.forEach((d,k)=>m.set(d,e.order[(((i+k-a)%N)+N)%N]));return m}
export const mine=(e,n=370)=>{const t=num(now());return occ(t,t+n,x=>x===e).filter(x=>x.me&&!x.skip)};
/* 화면에 보일 이름 */
export const name=x=>x.e.title+(x.skip?' (쉼)':x.me?', 내 발표':x.who?` (${x.who})`:'');
/* 내 발표가 4주 안으로 들어오면 자료 준비를 만들고, 순서가 밀리면 같이 옮긴다. 바꾼 것이 있으면 true */
export function turnPrep(D){let ch=false;for(const e of D.events)if(e.order?.length&&+e.prep){const x=mine(e)[0],T=D.tasks.filter(t=>t.ev===e.id);if(!x)continue;let t=T.find(t=>!t.done)||T.find(t=>t.done&&t.turn>=now());
    if(t){if(t.turn!==x.d){t.turn=x.d;if(!t.done)t.date=prepDay(x.d);ch=true}}
    else if(num(x.d)-num(now())<=28&&!T.some(t=>t.turn===x.d)){D.tasks.push({id:`tp-${e.id}-${x.d}`,title:`${e.title} 발표 자료 준비`,date:prepDay(x.d),area:'논문',co:'',note:'',goal:'',min:+e.prep,done:false,ev:e.id,turn:x.d});ch=true}}
  return ch}
/* 쉬는 날: 날짜와 이름 */
export function offs(){const m=new Map();for(const e of S.D.events)if(e.off&&e.d)for(let n=num(e.d),z=num(e.end||e.d);n<=z;n++)m.set(day(n),e.title);return m}
export const lab=e=>e.kind==='meet'||e.kind==='seminar';
export const meets=()=>S.D.events.filter(e=>e.kind==='meet').sort((a,b)=>a.d+a.t1<b.d+b.t1?-1:1);
/* 미팅이 끝났는가. 오늘이면 끝나는 시각으로 본다. */
export const past=e=>e.d<now()||e.d===now()&&!!(e.t2||e.t1)&&(e.t2||e.t1)<=M.stamp().slice(11);
/* 한 주에 연구 일정이 쓰는 시간: 미팅, 세미나와 미팅 자료 준비 */
export const research=w=>occ(w,w+6,lab).filter(x=>!x.skip).reduce((s,x)=>s+span(x.e),0)+S.D.tasks.filter(t=>t.ev&&t.date&&num(t.date)>=w&&num(t.date)<w+7).reduce((s,t)=>s+(+t.min||0),0);
/* 한 주에 시기가 둘 걸치면 날이 더 많이 겹치는 쪽 */
export const phase=w=>{const n=p=>Math.min(num(p.to),w+6)-Math.max(num(p.from),w)+1;return S.D.phases.filter(p=>n(p)>0).sort((a,b)=>n(b)-n(a))[0]};
/* 시기의 주간 시간에서 연구 일정을 뺀, 취업 준비에 쓸 수 있는 시간 */
/* net인 시기는 주간 시간에 연구 일정을 이미 뺀 값이 적혀 있다 */
export function room(w){const p=phase(w),cap=Math.round(Object.values(p?.hours||{}).reduce((a,b)=>a+ +b,0)*60),res=research(w),net=!!p?.net;return{cap,res,net,left:cap?net?cap:Math.max(cap-res,0):0}}
const exam=d=>S.D.tasks.find(t=>t.exam&&!t.done&&t.date===d);
/* 자료를 준비할 날: 전날. 전날이 쉬는 날이거나 시험이면 그 앞으로 당긴다. */
export function prepDay(d){const o=offs(),t=num(now());let n=num(d)-1;while(n>t&&(o.has(day(n))||exam(day(n))))n--;return num(d)<=t?d:day(Math.max(n,t))}
/* 고른 날짜 가까이에 있는 시험, 마감, 학사일정 */
export function around(d,id){const D=S.D,n=num(d),o=[],say=(x,t)=>{const k=num(x)-n;o.push(`${t} ${md(x)}${k===0?', 같은 날':k>0?`, ${k}일 뒤`:`, ${-k}일 전`}`)};
  D.tasks.filter(t=>t.exam&&!t.done&&t.date&&num(t.date)-n>=-1&&num(t.date)-n<=3).forEach(t=>say(t.date,t.title));
  D.companies.filter(c=>c.close&&c.stage!=='종료'&&num(c.close)-n>=0&&num(c.close)-n<=2).forEach(c=>say(c.close,`${c.name} 접수 마감${c.est?'(추정)':''}`));
  D.companies.filter(c=>c.stage!=='종료').forEach(c=>c.steps.filter(s=>s.date&&!s.done&&num(s.date)-n>=0&&num(s.date)-n<=2).forEach(s=>say(s.date,`${c.name} ${s.n}`)));
  occ(n,n+2,e=>e.id!==id&&!lab(e)&&(e.key||e.off)).forEach(x=>num(x.d)<=n&&x.e.off?o.push(`쉬는 날(${x.e.title})입니다`):x.e.key&&say(x.end||x.d,x.e.title));
  return o}
const till=e=>e.t2&&e.t2>e.t1?e.t2:clock(min(e.t1)+60);
export const hit=(v,id)=>v.d&&v.t1?occ(num(v.d),num(v.d),e=>e.id!==id&&lab(e)).find(x=>!x.skip&&x.e.t1&&x.e.t1<till(v)&&v.t1<till(x.e)):null;
export const blank=()=>({kind:'meet',title:'',d:'',end:'',t1:'',t2:'',rep:0,until:'',skip:[],off:false,me:true,key:false,note:'',prep:0,agenda:'',next:'',order:[],mine:'',at:'',grp:''});
/* 일정을 넣거나 고친다. 연구 미팅이면 자료 준비 할 일을 함께 만들고, 날짜가 바뀌면 같이 옮긴다. */
export function put(D,v,e){const was=e?.d,wp=+e?.prep||0;v={...v};if(v.t1&&(!v.t2||v.t2<=v.t1))v.t2=clock(Math.min(min(v.t1)+60,1439));if(!v.t1&&v.t1!==undefined)v.t2='';
  if(e)Object.assign(e,v,{rev:(e.rev||0)+1});else D.events.push(e={id:uid(),...blank(),...v});
  if(e.kind==='meet'){e.prep=Math.max(0,+e.prep||0);const t=D.tasks.find(t=>t.ev===e.id&&!t.done),fin=D.tasks.some(t=>t.ev===e.id&&t.done),name=`${e.title} 자료 준비`;
    if(e.prep&&!past(e)){if(t){t.title=name;if(was!==e.d)t.date=prepDay(e.d);if(wp!==e.prep)t.min=e.prep}else if(!fin||was!==e.d)D.tasks.push({id:uid(),title:name,date:prepDay(e.d),area:'논문',co:'',note:'',goal:'',min:e.prep,done:false,ev:e.id})}
    else if(t&&!e.prep)D.tasks=D.tasks.filter(x=>x!==t)}
  else if(e.order?.length){D.tasks.filter(t=>t.ev===e.id&&!t.done).forEach(t=>{t.min=+e.prep||'';t.title=`${e.title} 발표 자료 준비`});turnPrep(D)}
  return e}
export const drop=(D,e)=>{D.events=D.events.filter(x=>x!==e);D.tasks=D.tasks.filter(t=>t.ev!==e.id||t.done)};
/* 학사일정과 시험, 마감이 가까이 붙은 시기 */
export function crowd(){const D=S.D,t=num(now()),o=[];for(const e of D.events.filter(e=>!lab(e)&&e.me&&!e.off&&(e.key||e.busy)&&num(e.end||e.d)>=t)){const a=num(e.d)-(e.key?7:3),b=num(e.end||e.d)+(e.key?1:3),L=[...D.tasks.filter(x=>x.exam&&!x.done&&x.date).map(x=>[x.date,x.title]),...D.companies.filter(c=>c.close&&c.stage!=='종료').map(c=>[c.close,`${c.name} 접수 마감${c.est?' (추정)':''}`])].filter(([d])=>num(d)>=a&&num(d)<=b);if(e.kind==='paper'&&e.key)for(const s of D.events.filter(s=>s.order?.length))for(const x of mine(s,120))if(num(x.d)>=num(e.d)-2&&num(x.d)<=num(e.d))L.push([x.d,`${s.title} 내 발표`]);if(L.length)o.push({e,L:L.sort((x,y)=>x[0]<y[0]?-1:1)})}
  for(const e of D.events.filter(e=>e.order?.length))for(const x of mine(e,240)){const n=num(x.d),L=D.tasks.filter(t=>t.exam&&!t.done&&t.date&&num(t.date)>=n&&num(t.date)<=n+3).map(t=>[t.date,t.title]);if(L.length)o.push({e:{title:`${e.title} 내 발표${x.est?' (예상)':''}`,d:x.d,end:''},L})}
  return o.sort((a,b)=>a.e.d<b.e.d?-1:1)}
/* 논문을 낼 학회 후보. 같은 논문은 한 곳에만 낼 수 있어, 한 곳을 정하면 다른 곳의 일정을 숨기고 투고 할 일의 날짜를 맞춘다. */
export function venues(){const m=new Map();for(const e of S.D.events)if(e.kind==='paper'&&e.grp)m.set(e.grp,[...(m.get(e.grp)||[]),e]);return[...m].map(([g,L])=>({g,L:L.sort((a,b)=>a.d<b.d?-1:1),on:L.some(e=>e.me)}))}
export function choose(D,g){for(const e of D.events)if(e.kind==='paper'&&e.grp){const me=!g||e.grp===g;if(e.me!==me){e.me=me;e.rev=(e.rev||0)+1}}const f=g||venues()[0]?.g;for(const t of D.tasks)if(t.alt&&!t.done&&t.alt[f])t.date=t.alt[f]}
/* "1/8 14:00 교수님 미팅"처럼 적은 말에서 시각을 읽는다 */
export function parse(s){let m=s.match(/(\d{1,2}):(\d{2})/),h,n=0;if(m){h=+m[1];n=+m[2]}else if(m=s.match(/(오전|오후)?\s*(\d{1,2})시(?!간)(\s*반|\s*(\d{1,2})분)?/)){h=+m[2];n=m[4]?+m[4]:m[3]?30:0;if(m[1]==='오후'&&h<12)h+=12;if(!m[1]&&h>0&&h<8)h+=12}
  return m&&h<24&&n<60?{t1:`${String(h).padStart(2,'0')}:${String(n).padStart(2,'0')}`,title:s.replace(m[0],' ').replace(/\s+/g,' ').replace(/^\s*(에|부터)\s+/,'').trim()}:{t1:'',title:s}}
/* 도우미에게 주는 요약 */
export function lifeBrief(){const t=num(now()),m=meets(),up=m.filter(e=>!past(e)),old=m.filter(past);return{연구미팅:up.map(e=>({id:e.id,이름:e.title,날짜:e.d,시각:time(e),준비분:e.prep,보여줄것:e.agenda||undefined})),지난미팅:old.slice(-3).map(e=>({id:e.id,날짜:e.d,들은내용:e.next||'적지 않음'})),반복일정:S.D.events.filter(e=>e.rep).map(e=>({id:e.id,이름:e.title,시각:time(e),시작:e.d,간격일:e.rep,내발표:e.order?.length?mine(e,240).map(x=>x.d+(x.est?' (예상)':'')):undefined,쉬는주:e.skip.filter(d=>num(d)>=t)})),논문투고:venues().map(v=>({학회:v.g,상태:venues().every(x=>x.on)?'후보':v.on?'제출할 곳':'제외',일정:v.on?v.L.filter(e=>num(e.end||e.d)>=t).map(e=>`${e.d}${e.end?`~${e.end}`:''} ${e.title}${e.note?` (${e.note})`:''}`):undefined})),학사일정:occ(t,t+240,e=>e.kind==='school'&&e.me).map(x=>`${x.d}${x.end?`~${x.end}`:''} ${x.e.title}${x.e.off?' (쉬는 날)':x.e.key?' (중요 마감)':''}`),주별연구시간:[0,1,2,3].map(k=>{const w=mon(t)+k*7,r=room(w);return`${day(w)} 주 ${hm(r.res)}, 취업 준비에 남는 시간 ${hm(r.left)}`})}}
