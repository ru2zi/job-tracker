/* 화면 구역의 너비 조절과, 내용에 맞춰 늘어나는 입력 칸 */
import{html,useEffect,useLayoutEffect,useRef}from'./preact-htm.js';import{ls}from'./store.js?v=30';
const K='jt-w',R=document.documentElement;
/* 이름: [이름표, 기본, 최소, 최대, 오른쪽에 붙은 구역인지] */
const W={side:['메뉴',216,64,340],list:['목록',260,170,480],ref:['참고 칸',300,220,560,true],ai:['AI 도우미',400,320,760,true]};
let w={};try{w=JSON.parse(ls.get(K))||{}}catch{}
const put=(k,v)=>{v?R.style.setProperty('--w-'+k,v+'px'):R.style.removeProperty('--w-'+k);if(k==='side')R.classList.toggle('slim',!!v&&v<150)};
for(const k in W)if(Number.isFinite(w[k]))put(k,Math.min(Math.max(w[k],W[k][2]),W[k][3]));
const save=(k,v)=>{v?w[k]=v:delete w[k];put(k,v);ls.set(K,Object.keys(w).length?JSON.stringify(w):null)};
/* 메뉴는 64px(아이콘만) 또는 170px 이상으로 둔다 */
const fit=(k,v)=>{const[, ,a,b]=W[k];v=Math.round(Math.min(Math.max(v,a),b));return k==='side'&&v<170?v<118?64:170:v};
export function Grip({k}){const[l,d,a,b,right]=W[k],el=useRef(),
  now=()=>{const g=el.current,p=g.parentElement.getBoundingClientRect(),r=g.getBoundingClientRect(),x=r.left+r.width/2;return right?p.right-x:x-p.left},
  aria=v=>el.current?.setAttribute('aria-valuenow',Math.round(v));useEffect(()=>aria(w[k]||d));
  const down=e=>{if(e.button)return;e.preventDefault();const g=el.current,s=now(),x=e.clientX;let v=null;g.setPointerCapture(e.pointerId);R.classList.add('sizing');
    const mv=e=>{v=fit(k,s+(e.clientX-x)*(right?-1:1));put(k,v);aria(v)},up=()=>{R.classList.remove('sizing');g.removeEventListener('pointermove',mv);g.removeEventListener('lostpointercapture',up);if(v)save(k,v)};
    g.addEventListener('pointermove',mv);g.addEventListener('lostpointercapture',up)};
  const kd=e=>{const s=(e.shiftKey?64:16)*(right?-1:1),v={ArrowRight:s,ArrowLeft:-s}[e.key];if(v){e.preventDefault();const c=w[k]||d;let n=fit(k,c+v);if(k==='side'&&n===c)n=c===64?170:64;save(k,n);aria(n)}else if(e.key==='Enter'||e.key==='Home'){e.preventDefault();save(k,0);aria(d)}};
  return html`<div class=${'grip g-'+k} ref=${el} role="separator" tabindex="0" aria-orientation="vertical" aria-label=${l+' 너비'} aria-valuemin=${a} aria-valuemax=${b} title="끌어서 너비 조절, 두 번 누르면 처음 크기" onPointerDown=${down} onDblClick=${()=>{save(k,0);aria(d)}} onKeyDown=${kd}/>`}
/* 글의 실제 높이를 재서 맞춘다. 칸의 너비가 바뀌어도 다시 잰다. */
export function Auto(p){const el=useRef(),fit=()=>{const t=el.current;if(!t||!t.clientWidth)return;const v=t.closest('.view,.ee'),y=v?.scrollTop;t.style.height='0';t.style.height=t.scrollHeight+(t.offsetHeight-t.clientHeight)+'px';if(v&&v.scrollTop!==y)v.scrollTop=y};
  useLayoutEffect(fit);useEffect(()=>{let x=0;const o=new ResizeObserver(([e])=>{const n=Math.round(e.contentRect.width);if(n!==x){x=n;fit()}});o.observe(el.current);/* 글꼴이 나중에 바뀌면 줄 수가 달라지므로 다시 잰다 */document.fonts?.ready.then(fit);document.fonts?.addEventListener?.('loadingdone',fit);return()=>{o.disconnect();document.fonts?.removeEventListener?.('loadingdone',fit)}},[]);
  return html`<textarea rows="1" ...${p} ref=${el}/>`}
/* 가운데 구역이 좁으면 목록과 내용을 한 번에 하나씩 보여 준다. 경계를 넘을 때만 다시 그린다. */
let vw=innerWidth;const small=()=>innerWidth<=860||vw<640;
export const narrow=small;
export const watch=(el,on)=>{const o=new ResizeObserver(([e])=>{const a=small();vw=e.contentRect.width;if(a!==small())on()});o.observe(el);return()=>o.disconnect()};
