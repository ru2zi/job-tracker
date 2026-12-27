/* 이력 입력: 구분마다 필요한 칸만 보여 준다. 저장 형식은 그대로라 예전 이력도 같은 방식으로 고친다.
   [칸, 이름, {ph 예시, list 추천 값, t 종류, o 선택 항목, w 한 줄 전체}] x: 로 시작하는 칸은 추가 항목(ex)의 "이름: 값" 줄에 저장한다. */
import{html,useState}from'./preact-htm.js';import*as M from'./store.js?v=28';
import{I,Dialog,Opts,open,shut,rm,LAB}from'./app.js?v=28';
const D8='2025.08.25',D6='2025.08',O={o:1};
export const FORM={
 학력:[['org','학교'],['title','과정·전공',{ph:'산업공학 학사'}],['x:구분','상태',{t:'sel',list:['재학','졸업','졸업 예정','수료','휴학']}],['grade','학점',{ph:'4.0/4.5'}],['from','입학',{ph:'2019.03'}],['to','졸업',{ph:'2027.08 예정'}],['x:주전공','주전공',O],['x:복수전공','복수전공·부전공',O],['x:영문 교명','영문 교명',O],['no','졸업증명서 번호',O],['desc','연구실, 논문 주제',{t:'area',o:1}]],
 경력:[['org','회사'],['title','직위'],['grade','고용 형태',{list:['정규직','계약직','인턴','전일제','파트타임']}],['x:부서','부서'],['from','입사',{ph:D6}],['to','퇴사',{ph:'재직 중이면 비움'}],['desc','담당 업무와 성과',{t:'area'}],['no','경력증명서 번호',O],['x:증명서 발급일','증명서 발급일',{ph:D8,o:1}]],
 '연구·과제':[['title','과제명',{w:1}],['org','발주 기관'],['grade','역할'],['from','시작',{ph:D6}],['to','종료',{ph:D6}],['desc','맡은 일',{t:'area'}],['x:수행 기관','수행 기관',O],['no','과제 번호',O]],
 논문:[['title','제목',{w:1}],['org','학술지·학회'],['grade','저자 구분',{list:['제1저자','공동 제1저자','교신저자','공동저자']}],['x:저자','저자 전체',{w:1,ph:'논문에 적힌 순서와 표기 그대로'}],['from','게재일 또는 학회 시작',{ph:D8}],['to','학회 종료 (학회만)',{ph:D8}],['no','DOI'],['x:쪽','쪽',{ph:'3814-3819'}],['x:개최지','개최지 (학회만)',O],['x:권·호','권·호 (학술지만)',{ph:'63(23)',o:1}],['x:접수일','접수일',{ph:D8,o:1}],['x:채택일','채택일',{ph:D8,o:1}],['x:발행','발행',O],['x:ISSN','ISSN',O],['x:ISBN','ISBN',O],['x:IEEE Xplore 등재일','IEEE Xplore 등재일',O],['desc','한 줄 설명',{t:'area',o:1}]],
 수상:[['title','대회나 상 이름',{w:1}],['grade','상격',{list:['대상','최우수상','우수상','장려상','특별상']}],['org','수여 기관'],['from','수상일',{ph:D8}],['no','상장 번호'],['x:팀명','팀명과 인원',{ph:'가나다 (4명)'}],['desc','주제와 내가 한 일',{t:'area'}],['x:부문','부문',O],['x:주최','주최',O],['x:주관','주관',O]],
 자격:[['title','자격명'],['org','발급 기관'],['grade','등급',{ph:'없으면 비움'}],['from','취득일',{ph:D8}],['no','자격 번호'],['exp','만료일 (없으면 비움)',{t:'date',o:1}]],
 어학:[['title','시험',{list:['OPIc 영어','TOEIC','TOEIC Speaking','TEPS','TOEFL']}],['grade','점수·등급',{ph:'IH, 850'}],['from','응시일',{ph:D8}],['exp','만료일',{t:'date'}],['no','성적 번호'],['org','주관',O],['x:시험 번호','시험 번호',O],['x:발급일','발급일',{ph:D8,o:1}]],
 교육:[['title','과정명',{w:1}],['org','교육 기관'],['grade','이수 시간',{ph:'630시간, 91일'}],['from','시작',{ph:D8}],['to','종료',{ph:D8}],['no','수료증 번호',O],['x:발급일','발급일',{ph:D8,o:1}],['desc','배운 내용',{t:'area',o:1}]],
 프로젝트:[['title','이름',{w:1}],['org','소속·주관'],['x:기술','기술',{ph:'Python, SQL'}],['from','시작',{ph:D8}],['to','종료',{ph:D8}],['grade','결과',{ph:'본선 진출, 서비스 운영'}],['desc','내가 한 일',{t:'area'}]],
 활동:[['title','단체'],['grade','역할'],['from','시작',{ph:D6}],['to','종료',{ph:D6}],['desc','한 일',{t:'area'}],['org','소속',O]],
 '기본 사항':[['title','항목',{list:['병역','링크','보훈','운전면허']}],['grade','내용']]};
export const KINDS=Object.keys(FORM);
const cut=l=>{const i=l.indexOf(':');return i<1||/^https?$/.test(l.slice(0,i).trim())?null:[l.slice(0,i).trim(),l.slice(i+1).trim()]};
/* ex를 이 구분의 칸과 나머지 줄로 나눈다 */
export function split(ex,kind){const know=new Set(FORM[kind].filter(f=>f[0].startsWith('x:')).map(f=>f[0].slice(2))),x={},rest=[];for(const l of(ex||'').split('\n')){const c=cut(l);if(c&&know.has(c[0])&&!(c[0]in x))x[c[0]]=c[1];else if(l.trim())rest.push(l)}return{x,rest:rest.join('\n')}}
/* 다시 합친다. 고치지 않은 줄의 순서와 모양은 그대로 둔다. */
export function join(ex,kind,x,rest){const o=[],used=new Set(),R=rest.split('\n').filter(l=>l.trim()),keep=split(ex,kind);for(const l of(ex||'').split('\n')){const c=cut(l);if(c&&c[0]in keep.x&&!used.has(c[0])){used.add(c[0]);if(x[c[0]]?.trim())o.push(x[c[0]].trim()===c[1]?l:`${c[0]}: ${x[c[0]].trim()}`)}else if(l.trim()&&R[0]===l)o.push(R.shift())}
  for(const f of FORM[kind]){const k=f[0].slice(2);if(f[0].startsWith('x:')&&!used.has(k)&&x[k]?.trim())o.push(`${k}: ${x[k].trim()}`)}return[...o,...R].join('\n')}
const day8=s=>{s=(s||'').trim();const m=/^(\d{4})[-./ ]?(\d{2})(?:[-./ ]?(\d{2}))?$/.exec(s);return m&&+m[2]>=1&&+m[2]<=12?[m[1],m[2],m[3]].filter(Boolean).join('.'):s};
const EMPTY={title:'',org:'',grade:'',no:'',from:'',to:'',desc:'',ex:'',exp:'',url:'',check:''};
function ResForm({r,kind:k0}){const[v,set]=useState(()=>{const kind=FORM[r?.kind]?r.kind:FORM[k0]?k0:r?'활동':'',s=kind?split(r?.ex,kind):{x:{},rest:''};return{...EMPTY,...r,kind,x:s.x,rest:s.rest}}),[more,setMore]=useState(false),has=useOpen(v),K=v.kind;
  const pick=k=>{/* 구분을 바꿔도 적은 값은 버리지 않는다 */const ex=K?join('',K,v.x,v.rest):'',s=split(ex,k);set({...v,kind:k,x:s.x,rest:s.rest})};
  const get=f=>f.startsWith('x:')?v.x[f.slice(2)]||'':v[f]||'',put=(f,z)=>f.startsWith('x:')?set({...v,x:{...v.x,[f.slice(2)]:z}}):set({...v,[f]:z});
  const F=([f,l,o={}])=>{const p={id:'r-'+f.replace(/[^\w가-힣]/g,'-'),class:'in',value:get(f),placeholder:o.ph,required:f==='title',onInput:e=>put(f,e.target.value)},li=o.list&&o.t!=='sel'&&p.id+'-l';return html`<label class=${'fld'+(o.w||o.t==='area'?' full':'')} key=${f}><span>${l}</span>${o.t==='area'?html`<textarea rows="3" ...${p}/>`:o.t==='sel'?html`<select ...${p}><${Opts} of=${['',...new Set([...o.list,...(get(f)?[get(f)]:[])])]}/></select>`:html`<input type=${o.t||'text'} ...${p} list=${li||undefined} autocomplete="off"/>${li&&html`<datalist id=${li}>${o.list.map(x=>html`<option value=${x}/>`)}</datalist>`}`}</label>`};
  let body=null;if(K){const S=FORM[K],known=new Set(S.map(f=>f[0])),L=LAB[K]||[],extra=['org','grade','no','from','to','exp','desc'].filter(f=>!known.has(f)&&v[f]).map(f=>[f,({org:L[1],grade:L[2],no:L[3],from:L[4],to:L[5],exp:'만료일',desc:'설명'})[f],f==='desc'?{t:'area'}:f==='exp'?{t:'date'}:{}]);
    const main=S.filter(f=>!f[2]?.o||has.has(f[0])),opt=S.filter(f=>f[2]?.o&&!has.has(f[0])),restOpen=K==='기본 사항'||has.has('rest');
    const Rest=()=>html`<label class="fld full" key="rest"><span>${K==='기본 사항'?'여러 개일 때 (한 줄에 하나씩, 이름: 값)':'그 밖의 항목 (한 줄에 하나씩, 이름: 값)'}</span><textarea id="r-rest" class="in" rows="3" value=${v.rest} onInput=${e=>set({...v,rest:e.target.value})}/></label>`;
    body=html`<div class="form">${main.map(F)}${extra.map(F)}${restOpen&&Rest()}${F(['url','증빙이나 원문 주소',{t:'url',w:1}])}${F(['check','제출 전에 확인할 것',{w:1}])}${more&&opt.map(F)}${more&&!restOpen&&Rest()}</div>${(opt.length>0||!restOpen)&&html`<button type="button" class="btn bare moreb" aria-expanded=${more} onClick=${()=>setMore(!more)}>${more?'선택 항목 접기':`선택 항목 더 적기${opt.length?`: ${opt.slice(0,3).map(f=>f[1].replace(/ \(.*/,'')).join(', ')}${opt.length>3?' 등':''}`:''}`}</button>`}`}
  const save=e=>{e.preventDefault();if(!K)return;const{x,rest,...o}=v;for(const k in EMPTY)o[k]=String(o[k]??'').trim();o.ex=join(r?.kind===K?r.ex:'',K,x,rest);if(!(r&&o.from===r.from))o.from=day8(o.from);if(!(r&&o.to===r.to))o.to=day8(o.to);M.change(D=>{r?Object.assign(r,o,{rev:(r.rev||0)+1}):D.resume.push({...o,id:M.uid(),rev:1})},{rec:['이력',`${o.title} ${r?'수정':'추가'}`]});shut()};
  return html`<${Dialog} label=${r?'이력 수정':'이력 추가'}><form onSubmit=${save}><div class="row between" style="margin-bottom:12px"><h2>${r?'이력 수정':'이력 추가'}</h2><button type="button" class="ib" aria-label="닫기" onClick=${shut}><${I} n="x"/></button></div>
  <div class="rk11" role="group" aria-label="구분">${KINDS.map(k=>html`<button type="button" class="opt" aria-pressed=${K===k} onClick=${()=>pick(k)}>${k}</button>`)}</div>${K?body:html`<p class="mute" style="margin:18px 0 4px">어떤 이력인지 고르면 필요한 칸이 나옵니다.</p>`}
  <div class="row between" style="margin-top:20px"><div>${r&&html`<button type="button" class="btn bare danger" onClick=${()=>{shut();rm('resume',r,r.title)}}>삭제</button>`}</div><div class="row"><button type="button" class="btn" onClick=${shut}>취소</button><button class="btn main" disabled=${!K}>${r?'저장':'추가'}</button></div></div></form><//>`}
/* 값이 있던 선택 항목은 펼쳐 둔다. 지우는 동안 칸이 사라지지 않게 처음 상태를 기억한다. */
function useOpen(v){const[s]=useState(()=>new Set());for(const k of['org','grade','no','from','to','exp','desc'])if(v[k])s.add(k);for(const k in v.x)if(v.x[k])s.add('x:'+k);if(v.rest)s.add('rest');return s}
export const editRes=(r,kind)=>open(html`<${ResForm} r=${r} kind=${kind} key=${r?.id||'new'}/>`);
