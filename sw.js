/* 앱 파일을 기기에 저장해 두 번째부터 바로 열고, 인터넷이 없어도 연다.
   개인 자료는 여기에 저장하지 않는다. 버전이 붙은 파일은 저장한 것을 먼저 쓰고, 첫 페이지는 새 버전이 있는지 먼저 확인한다. */
const V=28,C='jt-app-'+V,Q='?v='+V;
const FILES=['./','preact-htm.js','icon.svg','icon-192.png','app.webmanifest','style.css'+Q,...['app','icons','store','config','ai','assistant','intake','fit','rate','size','more','plan','cal','life','resume','qr'].map(n=>n+'.js'+Q)];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('jt-app-')&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==location.origin||!u.href.startsWith(self.registration.scope)||u.searchParams.has('check'))return;
  if(r.mode==='navigate')return e.respondWith((async()=>{const c=await caches.open(C),old=await c.match('./');const net=fetch(r).then(x=>{if(x.ok)c.put('./',x.clone());return x});if(!old)return net;
    /* 1.2초 안에 답이 없으면 저장한 화면으로 먼저 연다 */return Promise.race([net.catch(()=>old),new Promise(s=>setTimeout(()=>s(old),1200))])})());
  e.respondWith(caches.open(C).then(async c=>{const hit=await c.match(r);if(hit)return hit;const x=await fetch(r);if(x.ok)c.put(r,x.clone());return x}))});
