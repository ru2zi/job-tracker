/* 경험 평가: 가치(판단, 근거, 차별성)와 방향성(직무, 산업)을 각각 1~5점으로 매긴다. */
import{html,useState}from'./preact-htm.js';import*as M from'./store.js?v=22';
export const AX=[
 ['가치','val',[
  ['j','내 판단',['내가 한 일을 확인할 수 없다','주어진 과제를 따라 했다','맡은 부분은 있지만 직접 정한 범위가 분명하지 않다','방법을 직접 골랐고 이유가 있다','문제나 결론을 직접 바꿨고 이유가 기록에 있다']],
  ['p','결과와 근거',['결과가 없거나 아직 확인되지 않았다','말로 된 결과만 있거나 성과가 약하다','결과는 있지만 숫자나 조건이 확인되지 않았다','수상이나 전후 비교가 있고 일부 조건만 남았다','논문이나 공식 순위로 남이 확인할 수 있다']],
  ['u','차별성',['누구나 해 보는 학습 과제','흔한 주제의 대회나 과제','주제는 흔하지만 나만의 이야기가 하나 있다','비슷한 지원자에게서 보기 어렵다','나만 말할 수 있는 상황과 판단이다']]]],
 ['방향성','dir',[
  ['w','직무 연결',['기술과 관계없는 협업·인성 소재','일부 기술만 겹친다','기술은 같지만 하는 일이 다르다','지원 직무의 일과 대부분 겹친다','지원 직무에서 실제로 할 일과 같다']],
  ['i','산업 연결',['제조·에너지와 관계없다','간접적으로만 이어진다','가까운 산업이다','제조·에너지 주제를 다뤘다','제조·에너지 현장이나 기관의 자료를 다뤘다']]]]];
export const TIER=['주력','보조','이력용'];
const TD={주력:'먼저 완성하고 여러 회사에 쓴다',보조:'문항이 맞을 때 꺼낸다',이력용:'이력서에 한 줄로 남기고 3C4P는 만들지 않는다'};
const avg=(r,g)=>{const a=AX[g][2].map(([k])=>r?.[k]||0);return a.every(Boolean)?a.reduce((x,y)=>x+y)/a.length:0};
export const val=x=>avg(x.rate,0),dir=x=>avg(x.rate,1);
const f1=n=>n?n.toFixed(1):'-';
export const Stars=({n})=>html`<span class="st" style=${`--p:${n*20}%`} role="img" aria-label=${n?`5점 만점에 ${f1(n)}점`:'평가 전'}>★★★★★</span>`;
const Sc=({n,l})=>html`<span class="sc">${l&&html`<small>${l}</small>`}<${Stars} n=${n}/><b class="num">${f1(n)}</b></span>`;
export function Rate({x}){const r=x.rate||{},set=(k,v)=>M.change(()=>{x.rate={...x.rate,[k]:v,by:'me'}});
  return html`<div class="rate"><div class="sum"><${Sc} l="가치" n=${val(x)}/><${Sc} l="방향성" n=${dir(x)}/></div>
  ${AX.map(([t,,a])=>html`<section><h2>${t}</h2>${a.map(([k,l,d])=>html`<div class="rr"><b id=${'r-'+k}>${l}</b><div><div class="sb" role="radiogroup" aria-labelledby=${'r-'+k}>${d.map((s,i)=>html`<button role="radio" aria-checked=${r[k]===i+1} aria-label=${`${i+1}점: ${s}`} title=${s} class=${r[k]>i?'on':''} onClick=${()=>set(k,i+1)}>★</button>`)}</div><p>${r[k]?d[r[k]-1]:'별을 눌러 점수를 매기세요'}</p></div></div>`)}</section>`)}
  <section><h2>쓰임</h2><div class="seg" role="group" aria-label="쓰임">${TIER.map(t=>html`<button aria-pressed=${r.t===t} onClick=${()=>set('t',t)}>${t}</button>`)}</div>${r.t&&html`<p class="mute small" style="margin-top:6px">${TD[r.t]}</p>`}
  <label class="wy"><span class="mute small">이유</span><textarea class="in" rows="3" value=${r.why||''} onInput=${e=>set('why',e.target.value)}/></label></section>
  ${r.by==='ai'&&html`<p class="mute small">Claude가 기록을 읽고 매긴 초안입니다. 직접 겪은 본인이 고친 점수가 더 정확합니다.</p>`}</div>`}
export function Rank(){const D=M.S.D,[o,setO]=useState('t'),R=x=>TIER.indexOf(x.rate?.t)+1||9,by={v:(a,b)=>val(b)-val(a)||dir(b)-dir(a),d:(a,b)=>dir(b)-dir(a)||val(b)-val(a)};
  const L=[...D.exps].sort(o==='t'?(a,b)=>R(a)-R(b)||by.v(a,b):by[o]),G=o==='t'?[...TIER,''].map(t=>[t,L.filter(x=>(TIER.includes(x.rate?.t)?x.rate.t:'')===t)]).filter(([,a])=>a.length):[['',L]];
  return html`<div class="page rank"><a class="row mute small" href="#/exp" style="text-decoration:none;margin-bottom:10px">경험으로 돌아가기</a><div class="head"><div><h1>경험 별점 비교</h1><p class="mute">가치는 이야기 자체의 힘, 방향성은 제조·에너지 데이터 직무와 가까운 정도입니다. 방향성이 낮은 경험도 협업·인성 문항에는 쓸 수 있습니다.</p></div>
  <div class="seg" role="group" aria-label="정렬">${[['t','쓰임별'],['v','가치순'],['d','방향성순']].map(([k,l])=>html`<button aria-pressed=${o===k} onClick=${()=>setO(k)}>${l}</button>`)}</div></div>
  ${G.map(([t,a])=>html`<section>${o==='t'&&html`<h2>${t||'평가 전'} ${a.length}건 ${t&&html`<small class="mute">${TD[t]}</small>`}</h2>`}${a.map(x=>html`<a class="rk" key=${x.id} href=${`#/exp/${x.id}/score`}><span class="nm">${x.name}${o!=='t'&&x.rate?.t&&html`<small>${x.rate.t}</small>`}</span><${Sc} l="가치" n=${val(x)}/><${Sc} l="방향성" n=${dir(x)}/><span class="y">${x.rate?.why}</span></a>`)}</section>`)}
  <details class="d34"><summary>점수 기준 보기</summary>${AX.map(([t,,a])=>html`<h2>${t}: ${a.map(z=>z[1]).join(', ')}의 평균</h2>${a.map(([,l,d])=>html`<h3>${l}</h3><ol>${d.map(s=>html`<li>${s}</li>`)}</ol>`)}`)}<p class="mute small">쓰임은 점수만으로 정하지 않습니다. 같은 과제의 이야기가 겹치는지, 협업·실패 문항을 채울 수 있는지도 봅니다.</p></details></div>`}
