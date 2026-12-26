/* 데이터, 저장, 활동 기록, GitHub 동기화 */
export const K='job-tracker-v1';
export const STAGES=[['검토','#98a2b3'],['서류 준비','#d08a1c'],['제출','#1f4fd8'],['필기','#7a55c7'],['면접','#0e8a8a'],['합격','#23784f'],['종료','#98a2b3']];
export const ESS=[['시작 전','#cbd2dc'],['초안','#d08a1c'],['수정 중','#1f4fd8'],['완료','#23784f']];
export const AREAS=['영어','서류','인적성','논문','지원','확인','면접','기타'];
export const LOGS=['메모','공부','면접 후기','시험 후기','문의'];
export const LIBS=['시험','자기소개서','면접','시장','링크','기타'];
export const RES=['학력','경력','연구·과제','논문','수상','자격','어학','교육','프로젝트','활동','기본 사항'];
export const HUES=['#2f6bff','#0fa58c','#f2762e','#8a5cf0','#e8467c','#12a0dc','#d39a06','#43a54a','#c84bbd','#5d6b8a'];
const COLS=['tasks','companies','essays','exps','library','resume','logs','study','postings'];

const mem={};
export const ls={get(k,s='localStorage'){try{return self[s].getItem(k)}catch{return mem[k]??null}},set(k,v,s='localStorage'){try{v===null?self[s].removeItem(k):self[s].setItem(k,v);return true}catch{mem[k]=v;return false}}};
export const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const pad=n=>String(n).padStart(2,'0');
export const iso=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
export const now=()=>iso(new Date());
export const stamp=()=>{const d=new Date();return `${iso(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}`};
export const num=s=>{const[a,b,c]=s.split('-').map(Number);return Date.UTC(a,b-1,c)/864e5};
export const day=n=>new Date(n*864e5).toISOString().slice(0,10);
export const gap=s=>num(s)-num(now());
export const wd=s=>'일월화수목금토'[new Date(num(s)*864e5).getUTCDay()];
export const md=s=>s?`${+s.slice(5,7)}/${+s.slice(8,10)} (${wd(s.slice(0,10))})`:'';
export const left=s=>{const n=gap(s);return n===0?'오늘':n===1?'내일':n>0?`${n}일 남음`:`${-n}일 지남`};

export function norm(d){
  if(!d||typeof d!=='object'||!Array.isArray(d.tasks)||!Array.isArray(d.companies))throw Error('이 앱에서 저장한 데이터 파일이 아닙니다.');
  const o={phases:[],rules:[],...d,v:2};
  for(const k of [...COLS,'phases','rules'])if(!Array.isArray(o[k]))o[k]=[];
  o.companies.forEach(c=>{for(const k of['steps','exps','info'])if(!Array.isArray(c[k]))c[k]=[];c.color||=HUES.find(h=>!o.companies.some(x=>x.color===h))||HUES[o.companies.indexOf(c)%HUES.length]});
  o.essays.forEach(e=>{e.text??='';for(const k of['exps','vers'])if(!Array.isArray(e[k]))e[k]=[]});
  return o;
}
/* a에 없는 것만 b에서 가져온다. 같은 항목의 값이 다르면 a를 남기고, 이력은 고친 횟수(rev)가 많은 쪽을 쓴다. */
export function merge(a,b){
  let n=0;
  for(const k of COLS)for(const x of b[k]){const y=a[k].find(z=>z.id===x.id);if(!y){a[k].push(x);n++}else if((k==='resume'||k==='exps')&&(x.rev||0)>(y.rev||0)){Object.assign(y,x);n++}else for(const p in x)if(y[p]===undefined||(p==='info'&&!y.info.length&&x.info.length)){y[p]=x[p];n++}}
  for(const k of['phases','rules'])if(!a[k].length)a[k]=b[k];
  if(!a.criteria&&b.criteria)a.criteria=b.criteria;
  a.logs.sort((x,y)=>x.at<y.at?1:-1);
  return n;
}

export const S={D:null,meta:{},sync:{state:'off',msg:''},toast:null,ver:0,saved:true};
const subs=new Set();export const sub=f=>{subs.add(f);return()=>subs.delete(f)};export const bump=()=>{S.ver++;subs.forEach(f=>f(S.ver))};
export function load(){try{S.meta=JSON.parse(ls.get(K+'-sync')||'{}')}catch{}const t=ls.get(K);if(t)try{S.D=norm(JSON.parse(t))}catch{S.D=null}}
let st;export function flush(){clearTimeout(st);if(S.D){S.saved=ls.set(K,JSON.stringify(S.D));ls.set(K+'-sync',JSON.stringify(S.meta))}}
let auto;export function touch(){S.meta.dirty=true;S.D.at=stamp();S.edit=(S.edit||0)+1;clearTimeout(st);st=setTimeout(flush,250);if(S.meta.repo&&tok()){clearTimeout(auto);auto=setTimeout(()=>sync(),30000);if(S.sync.state==='ok')S.sync={state:'wait',msg:'올릴 내용 있음'}}bump()}
let tt;export function toast(msg,undo){S.toast={msg,undo};clearTimeout(tt);tt=setTimeout(()=>{S.toast=null;bump()},6000);bump()}
export const log=(type,text,co='',extra={})=>S.D.logs.unshift({id:uid(),at:stamp(),type,text,co,...extra});
/* 되돌릴 수 있는 변경 */
export function change(fn,{msg,rec}={}){const b=msg?JSON.stringify(S.D):null;fn(S.D);if(rec)log(rec[0],rec[1],rec[2]||'',{auto:true});touch();if(msg)toast(msg,()=>{S.D=norm(JSON.parse(b));S.toast=null;touch()})}
export function replace(d){S.D=norm(d);touch();flush()}

/* GitHub 비공개 저장소 */
export const tok=()=>ls.get(K+'-tok','sessionStorage')||ls.get(K+'-tok')||'';
export function setTok(t,keep){ls.set(K+'-tok',keep?t:null);ls.set(K+'-tok',keep?null:t,'sessionStorage')}
const b64=s=>{let r='';for(const b of new TextEncoder().encode(s))r+=String.fromCharCode(b);return btoa(r)},u64=s=>new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\s/g,'')),c=>c.charCodeAt(0)));
async function gh(path,o={}){let r;try{r=await fetch('https://api.github.com/repos/'+path,{...o,cache:'no-store',headers:{Authorization:'Bearer '+tok(),Accept:'application/vnd.github+json'}})}catch{throw Error('GitHub에 연결할 수 없습니다. 인터넷 연결을 확인하세요.')}
  const x=/^(\d{4}-\d\d-\d\d)/.exec(r.headers.get('github-authentication-token-expiration')||'');if(x)ls.set(K+'-exp',x[1]);
  if(r.status===404&&o.miss)return null;
  if(!r.ok)throw Error({401:'토큰이 맞지 않거나 만료됐습니다. 설정에서 새 토큰을 넣으세요.',403:'토큰 권한이 부족합니다. Contents 읽기·쓰기 권한이 필요합니다.',404:`저장소를 열 수 없습니다. 토큰 화면의 Only select repositories에서 ${S.meta.repo.split('/')[1]}를 골랐는지 확인하세요.`,409:'다른 기기에서 방금 바꿨습니다. 다시 동기화하세요.'}[r.status]||`GitHub 오류 ${r.status}`);return r.json()}
const say=(state,msg='')=>{S.sync={state,msg};bump()};
let busy=false,remote=null;
export async function sync(force){
  if(busy)return;const R=S.meta.repo;if(!R||!tok())return say('off');busy=true;clearTimeout(auto);say('busy','동기화 중');
  try{
    const info=await gh(R);if(!info.private)throw Error('이 저장소는 공개 상태입니다. 비공개로 바꾸기 전에는 올리지 않습니다.');
    const r=await gh(R+'/contents/data.json',{miss:1});remote=r;
    const done=(sha,clean=true)=>{S.meta={repo:R,sha,dirty:!clean,at:stamp()};flush();say(clean?'ok':'wait')};
    const pull=()=>{S.D=norm(JSON.parse(u64(r.content)));done(r.sha)};
    const push=async()=>{S.D||=norm({tasks:[],companies:[]});const e=S.edit,m=(S.D.logs[0]?.text||'업데이트').slice(0,70);const x=await gh(R+'/contents/data.json',{method:'PUT',body:JSON.stringify({message:m,content:b64(JSON.stringify(S.D,null,1)),...(r?{sha:r.sha}:{})})});done(x.content.sha,S.edit===e)};
    if(!r||force==='push')await push();
    else if(force==='pull'||!S.D)pull();
    else if(force==='merge'||!S.meta.sha){/* 처음 연결할 때와 합치기를 골랐을 때: 더 최근에 고친 쪽을 기준으로 합친다 */const b=norm(JSON.parse(u64(r.content)));if(!force&&(b.at||'')>(S.D.at||'')){merge(b,S.D);S.D=b}else merge(S.D,b);await push()}
    else if(r.sha===S.meta.sha)S.meta.dirty?await push():done(r.sha);
    else if(S.meta.sha&&!S.meta.dirty)pull();
    else say('conflict','이 기기와 저장소의 내용이 다릅니다');
  }catch(e){say('error',e.message)}finally{busy=false}
}
export const owner=/^([\w-]+)\.github\.io$/.exec(location.hostname)?.[1]||'';
export const home=owner?owner+'/job-tracker-data':'';
export const tokenURL=r=>`https://github.com/settings/personal-access-tokens/new?name=job-tracker&description=${encodeURIComponent('취업 준비 관리 동기화')}&target_name=${encodeURIComponent((r||'').split('/')[0])}&expires_in=366&contents=write`;
/* 토큰 화면에서 복사해 온 값인지 확인한다 */
export const isTok=s=>/^(github_pat_\w{30,}|gh[a-z]_\w{30,})$/.test(s);
/* 토큰 만료까지 남은 날. GitHub가 알려 준 날짜, 없으면 연결한 날부터 366일로 본다. */
export const tokLeft=()=>{const e=ls.get(K+'-exp');return tok()&&e?num(e)-num(now()):null};
export const connect=(repo,t,keep)=>{if(repo!==S.meta.repo)S.meta={repo,dirty:!!S.D};if(t)ls.set(K+'-exp',day(num(now())+366));if(t||keep!==!!ls.get(K+'-tok'))setTok(t||tok(),keep);ls.set(K+'-sync',JSON.stringify(S.meta));return sync()};
export const disconnect=()=>{setTok(null,false);ls.set(K+'-tok',null);S.meta={dirty:true};ls.set(K+'-sync',JSON.stringify(S.meta));say('off')};

export const file=(n,t,s)=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([s],{type:t}));a.download=n;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5e3)};
export function ics(D){const q=s=>String(s).replace(/[\\;,]/g,'\\$&').replace(/\n/g,'\\n'),by=x=>new TextEncoder().encode(x).length,fold=s=>by(s)<=75?s:[...s].reduce((a,c)=>{if(by(a.at(-1)+c)>75)a.push(' ');a[a.length-1]+=c;return a},['']).join('\r\n'),d8=n=>day(n).replace(/-/g,''),t=new Date().toISOString().replace(/[-:]|\.\d+/g,'');
  const ev=[...D.tasks.filter(x=>x.date&&!x.done).map(x=>[x.id,x.title,x.date]),...D.companies.filter(c=>c.close&&c.stage!=='종료').map(c=>[c.id,`${c.name} 접수 마감${c.est?' (추정)':''}`,c.close])];
  return['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//job-tracker//KO','CALSCALE:GREGORIAN',...ev.flatMap(([i,s,d])=>['BEGIN:VEVENT',`UID:${i}@job-tracker`,`DTSTAMP:${t}`,`DTSTART;VALUE=DATE:${d8(num(d))}`,`DTEND;VALUE=DATE:${d8(num(d)+1)}`,'SUMMARY:'+q(s),'BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:'+q(s),'TRIGGER:-P1D','END:VALARM','END:VEVENT']),'END:VCALENDAR'].map(fold).join('\r\n')+'\r\n'}
/* 버전 비교: 낱말 단위 LCS */
export function diff(a,b){const x=a.split(/(\s+)/),y=b.split(/(\s+)/),n=x.length,m=y.length;if(n*m>4e6)return[[-1,a],[1,b]];const t=Array.from({length:n+1},()=>new Uint16Array(m+1));for(let i=n-1;i>=0;i--)for(let j=m-1;j>=0;j--)t[i][j]=x[i]===y[j]?t[i+1][j+1]+1:Math.max(t[i+1][j],t[i][j+1]);const o=[],p=(k,s)=>{const l=o.at(-1);l&&l[0]===k?l[1]+=s:o.push([k,s])};let i=0,j=0;while(i<n&&j<m)x[i]===y[j]?(p(0,x[i++]),j++):t[i+1][j]>=t[i][j+1]?p(-1,x[i++]):p(1,y[j++]);while(i<n)p(-1,x[i++]);while(j<m)p(1,y[j++]);return o}
