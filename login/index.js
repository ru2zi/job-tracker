/* 취업 준비 관리 앱의 GitHub 로그인 중계 서버.
   GitHub의 토큰 교환 주소는 브라우저에서 부를 수 없고 client secret이 필요하므로 이 서버가 대신 부른다.
   저장하는 것은 GitHub 앱의 client id와 secret뿐이다. 사용자의 토큰과 앱 데이터는 저장하거나 기록하지 않는다. */
import{DurableObject}from'cloudflare:workers';

export class Conf extends DurableObject{
  get(){return this.ctx.storage.get('app')}
  set(v){return this.ctx.storage.put('app',v)}
}
const conf=env=>env.CONF.get(env.CONF.idFromName('app'));
const esc=s=>String(s).replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const page=(title,body,status=200,headers={})=>new Response(`<!DOCTYPE html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${title}</title><style>body{font:16px/1.7 system-ui,sans-serif;max-width:520px;margin:12vh auto;padding:0 20px;color:#1b2333}h1{font-size:24px}button{font:inherit;font-weight:600;padding:10px 18px;border:0;border-radius:6px;background:#2456e6;color:#fff;cursor:pointer}</style><h1>${title}</h1>${body}</html>`,{status,headers:{'content-type':'text/html; charset=utf-8','content-security-policy':"default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'",'referrer-policy':'no-referrer','cache-control':'no-store',...headers}});

export default{async fetch(req,env){
  const u=new URL(req.url),app=new URL(env.APP),origin=app.origin,p=u.pathname;
  const cors={'access-control-allow-origin':origin,'access-control-allow-methods':'GET, POST','access-control-allow-headers':'content-type',vary:'Origin','cache-control':'no-store'};
  const json=(o,status=200)=>Response.json(o,{status,headers:cors});
  if(req.method==='OPTIONS')return new Response(null,{status:204,headers:cors});

  if(p==='/'&&req.method==='GET'){const c=await conf(env).get();return json(c?{ready:true,client_id:c.client_id,slug:c.slug}:{ready:false})}

  /* 처음 한 번: GitHub 앱을 등록한다. 비공개 저장소의 파일 읽기·쓰기 권한만 요청한다. */
  if(p==='/setup'&&req.method==='GET'){
    const state=crypto.randomUUID(),m={name:`${env.OWNER}-job-tracker`,url:env.APP,redirect_url:u.origin+'/setup/done',callback_urls:[env.APP],setup_url:env.APP+'?installed=1',setup_on_update:true,public:false,description:'취업 준비 관리 앱의 로그인과 자료 저장',default_permissions:{contents:'write'},default_events:[]};
    return page('GitHub 로그인 준비',`<p>${esc(env.OWNER)} 계정에 로그인용 GitHub 앱을 등록합니다. 처음 한 번만 하면 됩니다.</p><p>요청하는 권한은 나중에 고를 저장소의 파일 읽기와 쓰기뿐입니다.</p><form method="post" action="${esc(env.GH)}/settings/apps/new?state=${state}"><input type="hidden" name="manifest" value="${esc(JSON.stringify(m))}"><button>GitHub에서 등록하기</button></form>`,200,{'set-cookie':`s=${state}; Path=/setup; HttpOnly; Secure; SameSite=Lax; Max-Age=3600`});
  }
  if(p==='/setup/done'&&req.method==='GET'){
    const s=/(?:^|; )s=([\w-]+)/.exec(req.headers.get('cookie')||'')?.[1],code=u.searchParams.get('code')||'';
    if(!s||s!==u.searchParams.get('state')||!/^[\w-]+$/.test(code))return page('다시 시도하세요','<p>등록을 시작한 브라우저와 다르거나 시간이 지났습니다. <a href="/setup">처음부터 다시 하기</a></p>',400);
    const r=await fetch(`${env.API}/app-manifests/${code}/conversions`,{method:'POST',headers:{accept:'application/vnd.github+json','user-agent':'job-tracker-login'}});
    if(!r.ok)return page('등록하지 못했습니다',`<p>GitHub가 요청을 거절했습니다(${r.status}). <a href="/setup">처음부터 다시 하기</a></p>`,502);
    const a=await r.json();
    if((a.owner?.login||'').toLowerCase()!==env.OWNER.toLowerCase())return page('다른 계정입니다',`<p>${esc(env.OWNER)} 계정으로 GitHub에 로그인한 뒤 다시 하세요.</p>`,403);
    await conf(env).set({client_id:a.client_id,client_secret:a.client_secret,slug:a.slug});/* pem과 webhook secret은 쓰지 않으므로 버린다 */
    return new Response(null,{status:302,headers:{location:env.APP+'?login=1','cache-control':'no-store','set-cookie':'s=; Path=/setup; HttpOnly; Secure; SameSite=Lax; Max-Age=0'}});
  }

  if((p==='/token'||p==='/refresh')&&req.method==='POST'){
    if(req.headers.get('origin')!==origin)return json({error:'forbidden'},403);
    const c=await conf(env).get();if(!c)return json({error:'not_ready'},409);
    let b;try{b=await req.json()}catch{return json({error:'bad_request'},400)}
    const ok=x=>typeof x==='string'&&/^[\w.~-]{10,500}$/.test(x),q=p==='/token'?ok(b.code)&&ok(b.verifier)&&{code:b.code,code_verifier:b.verifier,redirect_uri:env.APP}:ok(b.refresh_token)&&{grant_type:'refresh_token',refresh_token:b.refresh_token};
    if(!q)return json({error:'bad_request'},400);
    const r=await fetch(env.GH+'/login/oauth/access_token',{method:'POST',headers:{accept:'application/json','content-type':'application/json','user-agent':'job-tracker-login'},body:JSON.stringify({client_id:c.client_id,client_secret:c.client_secret,...q})});
    let t={};try{t=await r.json()}catch{}
    if(!t.access_token)return json({error:t.error||'github_'+r.status},r.status>=500?502:400);
    /* 이 서버는 주인 한 사람만 쓴다 */
    if(p==='/token'){const w=await fetch(env.API+'/user',{headers:{authorization:'Bearer '+t.access_token,accept:'application/vnd.github+json','user-agent':'job-tracker-login'}});if(!w.ok)return json({error:'github_'+w.status},502);if(((await w.json()).login||'').toLowerCase()!==env.OWNER.toLowerCase())return json({error:'wrong_account'},403)}
    return json({access_token:t.access_token,expires_in:t.expires_in||0,refresh_token:t.refresh_token||''});
  }
  return json({error:'not_found'},404);
}};
