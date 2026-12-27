/* 공고 판정: 도우미가 읽어 온 사실을 사용자가 정한 기준과 코드로 비교한다. 모르는 것은 통과시키지 않고 '확인 필요'로 남긴다. */
import{num,now,md}from'./store.js?v=29';
export const DEG=['무관','고졸','전문학사','학사','석사','박사'];
export const blank=()=>({career:'신입',degree:'석사',grad:'',start:'',roles:[],exclude:[],majors:[],english:''});
/* 영문은 낱말 단위로 찾는다. 'AI'가 'maintenance'에 걸리지 않게 한다. */
const has=(s,a)=>a.filter(x=>{if(!x)return false;const t=s.toLowerCase(),k=x.toLowerCase();return/^[a-z0-9 .+#-]+$/.test(k)?new RegExp(`(?<![a-z0-9])${k.replace(/[.+]/g,'\\$&')}(?![a-z0-9])`).test(t):t.includes(k)}),ym=s=>s?`${s.slice(0,4)}년 ${+s.slice(5,7)}월`:'';
export function judge(p,c){const o=[],add=(k,s,t)=>o.push({k,s,t}),text=`${p.role||''} ${p.tasks||''}`;
  if(!p.close)add('마감',p.rolling?'ok':'ask',p.rolling?'상시 채용':'마감일을 확인하지 못함');else if(num(p.close)<num(now()))add('마감','no',`${md(p.close)}에 마감됨`);else add('마감','ok',`${md(p.close)}까지`);
  const need=p.career||'미확인';if(need==='미확인')add('경력','ask','신입 지원 가능 여부를 확인하지 못함');else if(c.career==='신입'&&need==='경력')add('경력','no','경력자만 모집');else add('경력','ok',need==='무관'?'경력 무관':`${need} 지원 가능`);
  const d=DEG.indexOf(p.degree);if(d<0)add('학위','ask','학위 조건을 확인하지 못함');else if(d>DEG.indexOf(c.degree))add('학위','no',`${p.degree} 이상`);else add('학위','ok',p.degree==='무관'?'학력 무관':`${p.degree} 이상`);
  if(p.gradAny)add('졸업','ok','졸업 시기 제한 없음');else if(!p.gradUntil)add('졸업','ask','졸업예정 범위를 확인하지 못함');else if(!c.grad)add('졸업','ask','내 졸업 시기를 기준에 넣어 주세요');else if(p.gradUntil>=c.grad)add('졸업','ok',`${ym(p.gradUntil)} 졸업(예정)까지`);else add('졸업','no',`${ym(p.gradUntil)} 졸업자까지. 나는 ${ym(c.grad)}`);
  if(p.start){if(!c.start)add('입사','ask',`${md(p.start)} 입사. 내 입사 가능일이 정해지지 않음`);else add('입사',p.start>=c.start?'ok':'no',`${md(p.start)} 입사`)}
  const ex=has(p.role||'',c.exclude),hit=has(text,c.roles);if(ex.length)add('직무','no',`제외한 직무: ${ex.join(', ')}`);else if(!c.roles.length)add('직무','ask','관심 직무를 기준에 넣어 주세요');else if(hit.length)add('직무','ok',`${hit.slice(0,4).join(', ')} 업무`);else add('직무','no','관심 직무와 겹치는 업무가 없음');
  if(p.majorAny)add('전공','ok','전공 무관');else if(!p.majors?.length)add('전공','ask','전공 조건을 확인하지 못함');else{const m=has(p.majors.join(' '),c.majors);add('전공',m.length?'ok':'ask',m.length?m.join(', '):`${p.majors.slice(0,4).join(', ')} 전공을 모집`)}
  if(!p.official)add('출처','ask','회사 채용 페이지에서 다시 확인 필요');else add('출처','ok','회사 채용 페이지에서 확인');
  const v=o.some(x=>x.s==='no')?'no':o.some(x=>x.s==='ask')?'ask':'ok';return{v,o}}
const key=s=>(s||'').toLowerCase().replace(/\(주\)|주식회사|[^가-힣a-z0-9]/g,'');
/* 직무 이름에서 고용 형태나 괄호 설명처럼 같은 공고를 다르게 보이게 하는 말을 뺀다 */
const job=s=>key((s||'').replace(/\([^)]*\)|\[[^\]]*\]/g,' ').replace(/\d{4}\s*년|[상하]반기|\d\s*분기|신입사원|신입|경력직?|인턴십?|정규직|계약직|(채용\s*)?전환형|채용|모집|담당자|부문|공개|수시|정기/g,' ')),link=u=>(u||'').replace(/^https?:\/\/(www\.|m\.)?|[#?].*$|\/$/g,'');
/* 공고 하나에 여러 직무가 실리므로 주소만 같다고 합치지 않는다 */
export const same=(a,b)=>{const c=key(a.company)===key(b.company),u=!!a.url&&link(a.url)===link(b.url),x=job(a.role),y=job(b.role);return(c||u)&&(x&&y?x===y:key(a.role)===key(b.role)||c&&u)};
/* 같은 공고 두 건을 하나로. 회사 채용 페이지에서 확인한 쪽을 남기고, 비어 있는 값만 다른 쪽에서 채운다. */
export const join=(a,b)=>{const[x,y]=b.official&&!a.official?[b,a]:a.official&&!b.official?[a,b]:(b.at||'')>=(a.at||'')?[b,a]:[a,b],no=v=>v===undefined||v===''||v===false||v==='미확인'||Array.isArray(v)&&!v.length,o={...x};for(const k in y)if(no(o[k])&&!no(y[k]))o[k]=y[k];return o};
export const mate=(p,cs)=>cs.find(c=>{const a=key(p.company),b=key(c.name);return a&&b&&(a===b||(a.length>3&&b.length>3&&(a.startsWith(b)||b.startsWith(a))))});
