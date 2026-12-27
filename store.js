/* 데이터, 저장, 활동 기록, GitHub 동기화 */
export const K='job-tracker-v1';
export const STAGES=[['검토','#98a2b3'],['서류 준비','#d08a1c'],['제출','#1f4fd8'],['필기','#7a55c7'],['면접','#0e8a8a'],['합격','#23784f'],['종료','#98a2b3']];
export const ESS=[['시작 전','#cbd2dc'],['초안','#d08a1c'],['수정 중','#1f4fd8'],['완료','#23784f']];
export const AREAS=['영어','서류','인적성','코딩','논문','지원','확인','면접','기타'];
export const LOGS=['메모','공부','면접 후기','시험 후기','문의'];
export const LIBS=['시험','자기소개서','면접','시장','링크','기타'];
export const RES=['학력','경력','연구·과제','논문','수상','자격','어학','교육','프로젝트','활동','기본 사항'];
export const HUES=['#2f6bff','#0fa58c','#f2762e','#8a5cf0','#e8467c','#12a0dc','#d39a06','#43a54a','#c84bbd','#5d6b8a'];
const COLS=['tasks','companies','essays','exps','library','resume','logs','study','postings','goals','reviews','course','events'];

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
  for(const e of o.events)if(!Array.isArray(e.skip))e.skip=[];
  tidy(o);return o;
}
/* 자료가 끝없이 커지지 않게 정리한다. 직접 쓴 기록, 회사, 경험, 이력, 공부 기록은 지우지 않는다.
   지운 것은 GitHub 저장소의 이전 버전에 남아 있다. */
const KEEP=['상태','추가'];
export function tidy(o){const t=num(now()),old=(s,n)=>!!s&&t-num(s.slice(0,10))>n;let n=0;const f=(k,q)=>{const a=o[k].filter(q);n+=o[k].length-a.length;o[k]=a};
  /* 미팅이 지나면 자료 준비 할 일은 끝난 것으로 둔다 */for(const x of o.tasks)if(x.ev&&!x.done){const e=o.events.find(e=>e.id===x.ev);const d=x.turn||e?.d;if(!e||num(d)<t){x.done=true;x.doneAt=d||day(t)}}
  let c=0;f('logs',l=>!l.auto||KEEP.includes(l.type)||!old(l.at,120)&&++c<=400);/* 자동 기록: 120일, 400건. 상태 변화는 계속 남긴다 */
  f('postings',p=>p.close?!old(p.close,p.st==='added'?60:14):!old(p.at,60));/* 마감 14일 뒤(지원 현황에 넣은 것은 60일 뒤), 마감을 모르면 60일 뒤 */
  for(const e of o.essays){/* 연달아 같은 글은 하나만. 고치기 전·되돌리기 전 버전은 최근 10개, 나머지는 30개. 완료로 표시할 때 남긴 버전은 지우지 않는다 */
    const L=e.vers.length,cut=(q,m)=>{let x=e.vers.filter(q).length-m;e.vers=e.vers.filter(v=>!(q(v)&&x-->0))},au=v=>/ 전$/.test(v.why||'');
    e.vers=e.vers.filter((v,i,a)=>v.why==='완료'||i===a.length-1||v.text!==a[i+1].text);cut(au,10);cut(v=>!au(v)&&v.why!=='완료',30);n+=L-e.vers.length}
  return n}
/* 저장소에 올라가는 크기(바이트) */
export const pack=d=>JSON.stringify(d,null,1);
export const size=()=>S.D?new TextEncoder().encode(pack(S.D)).length:0;
/* a에 없는 것만 b에서 가져온다. 같은 항목의 값이 다르면 a를 남기고, 이력은 고친 횟수(rev)가 많은 쪽을 쓴다. */
export function merge(a,b){
  let n=0;
  for(const k of COLS)for(const x of b[k]){const y=a[k].find(z=>z.id===x.id);if(!y){/* 경험은 가져온 목록에서 앞에 있던 경험 바로 뒤에 넣는다 */const q=k==='exps'?a[k].findIndex(z=>z.id===b[k][b[k].indexOf(x)-1]?.id):-1;q<0?a[k].push(x):a[k].splice(q+1,0,x);n++}else if((k==='resume'||k==='exps'||k==='goals'||k==='events')&&(x.rev||0)>(y.rev||0)){Object.assign(y,x);n++}else for(const p in x)if(y[p]===undefined||(p==='info'&&!y.info.length&&x.info.length)){y[p]=x[p];n++}}
  for(const k of['phases','rules'])if(!a[k].length)a[k]=b[k];
  if(!a.criteria&&b.criteria)a.criteria=b.criteria;
  a.logs.sort((x,y)=>x.at<y.at?1:-1);
  return n;
}

export const S={D:null,meta:{},sync:{state:'off',msg:''},toast:null,ver:0,saved:true};
const subs=new Set();export const sub=f=>{subs.add(f);return()=>subs.delete(f)};export const bump=()=>{S.ver++;subs.forEach(f=>f(S.ver))};
export function load(){try{S.meta=JSON.parse(ls.get(K+'-sync')||'{}')}catch{}const t=ls.get(K);if(t)try{S.D=norm(JSON.parse(t))}catch{S.D=null}ver=ls.get(K+'-n')}
/* 여러 탭: 저장할 때마다 번호를 바꾼다. 잠들었던 탭이 옛 내용으로 덮어쓰지 않도록, 쓰기 전에 다른 탭이 저장했는지 보고 먼저 받아들인다. */
let ver=null,un=false;
export function seen(){if(ls.get(K+'-n')===ver)return false;const mine=un?S.D:null;load();if(mine&&S.D&&mine!==S.D){merge(mine,S.D);S.D=mine;S.meta.dirty=true}return true}
let st;export function flush(force){clearTimeout(st);if(!S.D||!un&&force!==true)return;seen();S.saved=ls.set(K,JSON.stringify(S.D));ls.set(K+'-sync',JSON.stringify(S.meta));ver=uid();ls.set(K+'-n',ver);un=false}
let auto;export function touch(){un=true;S.meta.dirty=true;S.D.at=stamp();S.edit=(S.edit||0)+1;clearTimeout(st);st=setTimeout(flush,250);if(S.meta.repo&&tok()){clearTimeout(auto);auto=setTimeout(()=>sync(),30000);if(S.sync.state==='ok')S.sync={state:'wait',msg:'올릴 내용 있음'}}bump()}
let tt;export function toast(msg,undo){S.toast={msg,undo};clearTimeout(tt);tt=setTimeout(()=>{S.toast=null;bump()},6000);bump()}
/* 같은 항목을 10분 안에 거듭 고치면 자동 기록을 새로 쌓지 않고 마지막 것을 고친다 */
export const log=(type,text,co='',extra={})=>{const l=S.D.logs[0],h=x=>x.split(':')[0],w=text.split('에서 ');
  if(extra.auto&&l?.auto&&l.type===type&&l.co===co&&!KEEP.includes(type)&&(l.text===text||text.includes(':')&&h(l.text)===h(text))&&num(stamp().slice(0,10))===num(l.at.slice(0,10))&&new Date(stamp())-new Date(l.at)<6e5){const f=l.text.split('에서 ');l.at=stamp();l.text=w.length===2&&f.length===2?f[0]+'에서 '+w[1]:text/* 처음 값과 마지막 값만 남긴다 */}
  else S.D.logs.unshift({id:uid(),at:stamp(),type,text,co,...extra})};
/* 되돌릴 수 있는 변경 */
export function change(fn,{msg,rec}={}){const b=msg?JSON.stringify(S.D):null;fn(S.D);if(rec)log(rec[0],rec[1],rec[2]||'',{auto:true});touch();if(msg)toast(msg,()=>{S.D=norm(JSON.parse(b));S.toast=null;touch()})}
export function replace(d){S.D=norm(d);touch();flush()}

/* GitHub 비공개 저장소 */
export const tok=()=>ls.get(K+'-tok','sessionStorage')||ls.get(K+'-tok')||'';
/* GitHub 로그인. 접근 토큰은 8시간짜리이고 갱신 토큰으로 자동으로 새로 받는다. */
import{AUTH as SRV,REPO}from'./config.js?v=30';
export const AUTH=SRV,GHWEB='https://github.com';
const AK=K+'-auth',where=()=>ls.get(AK,'sessionStorage')?'sessionStorage':'localStorage';
export const auth=()=>{try{return JSON.parse(ls.get(AK,where()))}catch{return null}};
const setAuth=(o,keep)=>{ls.set(AK,null);ls.set(AK,null,'sessionStorage');if(o)ls.set(AK,JSON.stringify(o),keep?'localStorage':'sessionStorage')};
const srv=async(p,b)=>{let r;try{r=await fetch(AUTH+p,{cache:'no-store',...(b?{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(b)}:{})})}catch{throw Error('로그인 서버에 연결할 수 없습니다. 인터넷 연결을 확인하세요.')}let j={};try{j=await r.json()}catch{}if(!r.ok)throw Object.assign(Error(j.error==='wrong_account'?'이 앱의 주인 계정이 아닙니다. 다른 GitHub 계정으로 로그인했는지 확인하세요.':`로그인하지 못했습니다. 다시 시도하세요. (${j.error||r.status})`),{code:j.error,st:r.status});return j};
const keepAuth=(j,keep,slug)=>{setTok(j.access_token,keep);setAuth({t:j.access_token,r:j.refresh_token||'',exp:j.expires_in?Date.now()+j.expires_in*1e3:0,slug},keep)};
/* 만료가 가까우면 새로 받는다. 갱신 토큰은 한 번만 쓸 수 있으므로 여러 탭이 동시에 쓰지 않게 잠근다. */
const zz=n=>new Promise(r=>setTimeout(r,n));
async function fresh(force){const a=auth();if(!a)return;if(a.dead)throw Error('GitHub 로그인이 끝났습니다. 다시 로그인하세요.');if(!a.r||!force&&(!a.exp||a.exp-Date.now()>3e5))return;
  const go=async()=>{const b=auth();if(!b||b.t!==a.t)return;const keep=where()==='localStorage';try{keepAuth(await srv('/refresh',{refresh_token:b.r}),keep,b.slug)}catch(e){if(e.st===400){/* 다른 탭이 방금 갱신했는데 저장소 반영이 늦은 경우 */await zz(500);if(auth()?.t!==b.t)return;setAuth({...b,dead:true},keep);throw Error('GitHub 로그인이 끝났습니다. 다시 로그인하세요.')}throw e}};
  if(!navigator.locks)return go();if(await navigator.locks.request(AK,{ifAvailable:true},l=>l&&go().then(()=>true)))return;return navigator.locks.request(AK,()=>zz(150).then(go))}
const b64u=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''),rnd=()=>b64u(crypto.getRandomValues(new Uint8Array(32)));
export async function login(keep=true){if(S.sync.state!=='busy')say('busy','GitHub로 이동하는 중');try{const c=await srv('/');flush();ls.set(AK+'-keep',keep?'1':'0','sessionStorage');if(!c.ready){location.href=AUTH+'/setup';return}
  const v=rnd(),state=rnd();ls.set(AK+'-go',JSON.stringify({v,state,slug:c.slug,hash:location.hash}),'sessionStorage');
  location.href=GHWEB+'/login/oauth/authorize?'+new URLSearchParams({client_id:c.client_id,redirect_uri:location.origin+location.pathname,state,scope:'offline_access',code_challenge:b64u(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(v))),code_challenge_method:'S256',allow_signup:'false'})}catch(e){say('error',e.message)}}
export const installURL=()=>`${GHWEB}/apps/${auth()?.slug||''}/installations/new`;
/* 다른 기기 연결: 연결된 기기가 보여 주는 QR의 주소. 토큰은 # 뒤에 있어 서버로 전송되지 않고, 열자마자 주소에서 지운다.
   저장소는 주소에서 받지 않고 늘 내 저장소(home)만 쓴다. 남이 만든 주소로 내 자료가 다른 저장소에 올라가지 않게 하기 위해서다. */
export const pairURL=()=>tok()&&!auth()&&S.meta.repo===home?location.origin+location.pathname+'#pair='+tok()+'.'+(ls.get(K+'-exp')||''):'';
/* GitHub에서 돌아왔을 때. 처리했으면 true */
export async function back(){const pr=/^#pair=(\w+)\.?([\d-]*)$/.exec(location.hash);if(pr){history.replaceState(null,'',location.pathname+'#/home');if(!home||!isTok(pr[1])){toast('연결 주소가 올바르지 않습니다');return false}
    if(auth())return false;const was=tok(),e0=ls.get(K+'-exp');await connect(home,pr[1],true);if(S.sync.state==='error'&&was){setTok(was,true);ls.set(K+'-exp',e0);await sync();return true}/* 못 쓰는 토큰이면 원래 연결을 되살린다 */if(/^\d{4}-\d\d-\d\d$/.test(pr[2]))ls.set(K+'-exp',pr[2]);toast(S.sync.state==='ok'?'이 기기를 연결했습니다. 이제 링크만 열면 됩니다':S.sync.msg||'연결을 확인하세요');return true}
  const q=new URLSearchParams(location.search);if(!AUTH)return false;const clean=h=>{history.replaceState(null,'',location.pathname+(h||location.hash));dispatchEvent(new Event('hashchange'))};
  if(q.get('login')){clean('#/settings');await login(ls.get(AK+'-keep','sessionStorage')!=='0');return true}
  if(q.get('installed')){clean('#/settings');return false}
  if(!q.get('code')&&!q.get('error')||!q.get('state'))return false;
  let g=null;try{g=JSON.parse(ls.get(AK+'-go','sessionStorage'))}catch{}ls.set(AK+'-go',null,'sessionStorage');clean(g?.hash||'#/settings');
  if(!g||g.state!==q.get('state')){say('error','로그인을 시작한 화면과 달라 멈췄습니다. 다시 로그인하세요.');return true}
  if(q.get('error')){say('off');toast('GitHub 로그인을 취소했습니다');return true}
  say('busy','로그인하는 중');try{const j=await srv('/token',{code:q.get('code'),verifier:g.v});ls.set(K+'-exp',null);keepAuth(j,ls.get(AK+'-keep','sessionStorage')!=='0',g.slug);if(!S.meta.repo)S.meta={repo:home,dirty:!!S.D};ls.set(K+'-sync',JSON.stringify(S.meta))}catch(e){say('error',e.message);return true}
  await sync();if(S.sync.state==='ok')toast('GitHub로 로그인했습니다. 이제 자동으로 저장됩니다');else if(S.sync.install)location.href=installURL();/* 처음에는 사용할 저장소를 고르는 화면으로 이어 간다 */return true}
export function setTok(t,keep){ls.set(K+'-tok',keep?t:null);ls.set(K+'-tok',keep?null:t,'sessionStorage')}
const b64=s=>{let r='';for(const b of new TextEncoder().encode(s))r+=String.fromCharCode(b);return btoa(r)},u64=s=>new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\s/g,'')),c=>c.charCodeAt(0)));
async function gh(path,o={},again){await fresh(again);let r;try{r=await fetch('https://api.github.com/repos/'+path,{...o,cache:'no-store',headers:{Authorization:'Bearer '+tok(),Accept:o.raw?'application/vnd.github.raw+json':'application/vnd.github+json'}})}catch{throw Error('GitHub에 연결할 수 없습니다. 인터넷 연결을 확인하세요.')}
  const x=/^(\d{4}-\d\d-\d\d)/.exec(r.headers.get('github-authentication-token-expiration')||'');if(x)ls.set(K+'-exp',x[1]);
  if(r.status===404&&o.miss)return null;
  if(r.status===401&&auth()?.r&&!again)return gh(path,o,true);
  if(r.status===404&&auth())throw Object.assign(Error(`${S.meta.repo.split('/')[1]} 저장소를 쓸 수 있게 허용해야 합니다.`),{install:true});
  if(!r.ok)throw Error({401:'토큰이 맞지 않거나 만료됐습니다. 설정에서 새 토큰을 넣으세요.',403:'토큰 권한이 부족합니다. Contents 읽기·쓰기 권한이 필요합니다.',404:`저장소를 열 수 없습니다. 토큰 화면의 Only select repositories에서 ${S.meta.repo.split('/')[1]}를 골랐는지 확인하세요.`,409:'다른 기기에서 방금 바꿨습니다. 다시 동기화하세요.'}[r.status]||`GitHub 오류 ${r.status}`);return o.raw?r.text():r.json()}
const say=(state,msg='')=>{S.sync={state,msg};bump()};
let busy=false,remote=null;
export async function sync(force){
  if(busy)return;seen();const R=S.meta.repo;if(!R||!tok())return say('off');busy=true;clearTimeout(auto);say('busy','동기화 중');
  try{
    const info=await gh(R);if(!info.private)throw Error('이 저장소는 공개 상태입니다. 비공개로 바꾸기 전에는 올리지 않습니다.');
    const r=await gh(R+'/contents/data.json',{miss:1});remote=r;
    const done=(sha,clean=true)=>{const other=seen();S.meta={repo:R,sha,dirty:!clean||other,at:stamp()};flush(true);say(clean?'ok':'wait')};
    const text=r&&(r.content?u64(r.content):await gh(R+'/contents/data.json',{raw:1}));/* 1MB가 넘으면 본문이 비어 오므로 원문으로 다시 받는다 */
    const pull=()=>{if(seen()&&S.meta.dirty)return say('wait','올릴 내용 있음');S.D=norm(JSON.parse(text));un=false;done(r.sha)};
    /* 저장 시각만 다르고 내용이 같으면 올리지 않는다 */const same=()=>{try{const a=JSON.parse(text);return JSON.stringify({...a,at:0})===JSON.stringify({...S.D,at:0})}catch{return false}};
    const push=async()=>{S.D||=norm({tasks:[],companies:[]});if(r&&same())return done(r.sha);const e=S.edit,m=(S.D.logs[0]?.text||'업데이트').slice(0,70);const x=await gh(R+'/contents/data.json',{method:'PUT',body:JSON.stringify({message:m,content:b64(pack(S.D)),...(r?{sha:r.sha}:{})})});done(x.content.sha,S.edit===e)};
    if(!r||force==='push')await push();
    else if(force==='pull'||!S.D)pull();
    else if(force==='merge'||!S.meta.sha){/* 처음 연결할 때와 합치기를 골랐을 때: 더 최근에 고친 쪽을 기준으로 합친다 */const b=norm(JSON.parse(text));if(!force&&(b.at||'')>(S.D.at||'')){merge(b,S.D);S.D=b}else merge(S.D,b);await push()}
    else if(r.sha===S.meta.sha)S.meta.dirty?await push():done(r.sha);
    else if(S.meta.sha&&!S.meta.dirty)pull();
    else say('conflict','이 기기와 저장소의 내용이 다릅니다');
  }catch(e){say('error',e.message);if(e.install)S.sync.install=true}finally{busy=false}
}
export const owner=/^([\w-]+)\.github\.io$/.exec(location.hostname)?.[1]||'';
export const home=REPO||(owner?owner+'/job-tracker-data':'');
export const tokenURL=r=>`https://github.com/settings/personal-access-tokens/new?name=job-tracker&description=${encodeURIComponent('취업 준비 관리 동기화')}&target_name=${encodeURIComponent((r||'').split('/')[0])}&expires_in=365&contents=write`;
/* 토큰 화면에서 복사해 온 값인지 확인한다 */
export const isTok=s=>/^(github_pat_\w{30,}|gh[a-z]_\w{30,})$/.test(s);
/* 토큰 만료까지 남은 날. GitHub가 알려 준 날짜, 없으면 연결한 날부터 365일로 본다. */
export const tokLeft=()=>{const e=ls.get(K+'-exp');return tok()&&!auth()&&e?num(e)-num(now()):null};
export const connect=(repo,t,keep)=>{if(repo!==S.meta.repo)S.meta={repo,dirty:!!S.D};if(t){setAuth(null);ls.set(K+'-exp',day(num(now())+365))}if(t||keep!==!!ls.get(K+'-tok'))setTok(t||tok(),keep);ls.set(K+'-sync',JSON.stringify(S.meta));return sync()};
export const disconnect=()=>{setAuth(null);setTok(null,false);ls.set(K+'-tok',null);S.meta={dirty:true};ls.set(K+'-sync',JSON.stringify(S.meta));say('off')};

export const file=(n,t,s)=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([s],{type:t}));a.download=n;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5e3)};
export function ics(D,name=e=>e.title){const q=s=>String(s).replace(/[\\;,]/g,'\\$&').replace(/\n/g,'\\n'),by=x=>new TextEncoder().encode(x).length,fold=s=>by(s)<=75?s:[...s].reduce((a,c)=>{if(by(a.at(-1)+c)>75)a.push(' ');a[a.length-1]+=c;return a},['']).join('\r\n'),d8=n=>day(n).replace(/-/g,''),t=new Date().toISOString().replace(/[-:]|\.\d+/g,'');
  const T=(d,h)=>`${d.replace(/-/g,'')}T${h.replace(':','')}00`,a=num(now()),life=D.events.filter(e=>e.d&&e.me!==false).flatMap(e=>{if(!e.rep)return[[e.id,e.title,e.d,e]];const o=[],z=Math.min(e.until?num(e.until):1e9,a+180);for(let n=num(e.d);n<=z;n+=e.rep)if(n>=a&&!e.skip.includes(day(n)))o.push([`${e.id}-${day(n)}`,name(e,day(n)),day(n),e]);return o});
  const ev=[...life,...D.tasks.filter(x=>x.date&&!x.done).map(x=>[x.id,x.title,x.date]),...D.companies.filter(c=>c.close&&c.stage!=='종료').map(c=>[c.id,`${c.name} 접수 마감${c.est?' (추정)':''}`,c.close])];
  return['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//job-tracker//KO','CALSCALE:GREGORIAN',...ev.flatMap(([i,s,d,e])=>['BEGIN:VEVENT',`UID:${i}@job-tracker`,`DTSTAMP:${t}`,...(e?.t1?[`DTSTART:${T(d,e.t1)}`,`DTEND:${T(d,e.t2||e.t1)}`]:[`DTSTART;VALUE=DATE:${d8(num(d))}`,`DTEND;VALUE=DATE:${d8(num(e?.end||d)+1)}`]),'SUMMARY:'+q(s),'BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:'+q(s),'TRIGGER:-P1D','END:VALARM','END:VEVENT']),'END:VCALENDAR'].map(fold).join('\r\n')+'\r\n'}
/* 버전 비교: 낱말 단위 LCS */
export function diff(a,b){const x=a.split(/(\s+)/),y=b.split(/(\s+)/),n=x.length,m=y.length;if(n*m>4e6)return[[-1,a],[1,b]];const t=Array.from({length:n+1},()=>new Uint16Array(m+1));for(let i=n-1;i>=0;i--)for(let j=m-1;j>=0;j--)t[i][j]=x[i]===y[j]?t[i+1][j+1]+1:Math.max(t[i+1][j],t[i][j+1]);const o=[],p=(k,s)=>{const l=o.at(-1);l&&l[0]===k?l[1]+=s:o.push([k,s])};let i=0,j=0;while(i<n&&j<m)x[i]===y[j]?(p(0,x[i++]),j++):t[i+1][j]>=t[i][j+1]?p(-1,x[i++]):p(1,y[j++]);while(i<n)p(-1,x[i++]);while(j<m)p(1,y[j++]);return o}
