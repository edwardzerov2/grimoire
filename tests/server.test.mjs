import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {once} from 'node:events';
import {createServer,validState} from '../server/server.mjs';
const origin='http://127.0.0.1:10201',password='test-password-no-real-secret';
const state={theme:'dark',missions:[{id:'demo',name:'Exemplo',category:'Estudo',start:'12:00',end:'13:00',sp:10,repeat:'daily',attribute:'ERU'}],logs:{}};
test('validation rejects malformed or duplicate records',()=>{
 assert(validState(state));assert(!validState({...state,missions:[...state.missions,...state.missions]}));
 assert(!validState({...state,missions:[{...state.missions[0],sp:101}]}));
 assert(!validState({...state,logs:{'2026-02-31':{}}}));
 assert(!validState({...state,missions:[{...state.missions[0],id:'__proto__'}]}));
});
test('authenticated persistence, origin validation, concurrent updates, logout and restart',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'grimoire-test-')),database=join(dir,'state.sqlite');let server;
 async function start(){server=createServer({password,origin,database});server.listen(0,'127.0.0.1');await once(server,'listening');return 'http://127.0.0.1:'+server.address().port}
 async function stop(){if(server?.listening){server.close();await once(server,'close')}}
 const login=async(base)=>{let r=await fetch(base+'/login',{method:'POST',headers:{Origin:origin,'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({password}),redirect:'manual'});assert.equal(r.status,303);let cookie=r.headers.get('set-cookie');assert(cookie.includes('HttpOnly'));assert(cookie.includes('SameSite=Strict'));return cookie.split(';')[0]};
 const get=(base,cookie)=>fetch(base+'/api/state',{headers:{Cookie:cookie}});
 const put=(base,cookie,revision,state,from=origin)=>fetch(base+'/api/state',{method:'PUT',headers:{Cookie:cookie,Origin:from,'Content-Type':'application/json'},body:JSON.stringify({revision,state})});
 try{
 let base=await start();assert.equal((await fetch(base+'/health')).status,200);assert.equal((await fetch(base+'/api/state')).status,401);assert.equal((await fetch(base+'/',{redirect:'manual'})).status,303);assert.equal((await fetch(base+'/server/server.mjs')).status,404);
 const cookie=await login(base),other=await login(base);let page=await fetch(base+'/',{headers:{Cookie:cookie}});assert((await page.text()).includes('data-hosted="true"'));assert(page.headers.get('content-security-policy').includes("script-src 'sha256-"));
 assert.deepEqual(await (await get(base,cookie)).json(),{revision:0,state:null});
 assert.equal((await put(base,cookie,0,state,'https://bad.example')).status,403);
 assert.equal((await put(base,cookie,0,{...state,theme:'invalid'})).status,400);
 const results=await Promise.all([put(base,cookie,0,state),put(base,other,0,state)]);assert.deepEqual(results.map(r=>r.status).sort(),[200,409]);
 assert.deepEqual(await (await get(base,cookie)).json(),{revision:1,state});
 let logout=await fetch(base+'/logout',{method:'POST',headers:{Cookie:cookie,Origin:origin}});assert.equal(logout.status,204);assert(logout.headers.get('set-cookie').includes('Max-Age=0'));assert.equal((await get(base,cookie)).status,401);
 await stop();base=await start();assert.equal((await get(base,cookie)).status,401);const next=await login(base);assert.deepEqual(await (await get(base,next)).json(),{revision:1,state});
 }finally{await stop();rmSync(dir,{recursive:true,force:true})}
});

test('LAN login accepts matching private HTTP hosts only when enabled',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'grimoire-lan-'));
 const server=createServer({password,origin,database:join(dir,'lan.sqlite'),lan:true});
 server.listen(0,'127.0.0.1');
 await once(server,'listening');
 const address='http://127.0.0.1:'+server.address().port+'/login';
 async function login(host,from){
  const {request}=await import('node:http');
  return new Promise((resolve,reject)=>{
   const body=new URLSearchParams({password}).toString();
   const req=request(address,{method:'POST',headers:{Host:host,Origin:from,'Content-Type':'application/x-www-form-urlencoded','Content-Length':Buffer.byteLength(body)}},res=>{
    res.resume();
    res.on('end',()=>resolve(res.statusCode));
   });
   req.on('error',reject);
   req.end(body);
  });
 }
 try{
  assert.equal(await login('192.168.1.20:10299','http://192.168.1.20:10299'),303);
  assert.equal(await login('192.168.1.20:10299','http://192.168.1.21:10299'),403);
  assert.equal(await login('203.0.113.5:10299','http://203.0.113.5:10299'),403);
 }finally{
  server.close();
  await once(server,'close');
  rmSync(dir,{recursive:true,force:true});
 }
});
