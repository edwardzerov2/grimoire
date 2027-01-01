import http from 'node:http';
import {isIPv4} from 'node:net';
import {createHash,createHmac,randomBytes,timingSafeEqual} from 'node:crypto';
import {readFileSync,mkdirSync} from 'node:fs';
import {dirname,resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {DatabaseSync} from 'node:sqlite';

const root=fileURLToPath(new URL('../',import.meta.url));
const categories=new Set(['Rotina','Treino','Trabalho','Estudo','Projeto']);
const attributes=new Set(['GRT','RSN','ING','MOB','ORG','ITR','RES','ERU']);
const idOk=x=>typeof x==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(x)&&!['__proto__','constructor','prototype'].includes(x);
const dateOk=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&!isNaN(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
const timeOk=x=>typeof x==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(x);
const rewardOk=x=>Number.isInteger(x)&&x>=1&&x<=100;
const record=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const nameOk=x=>typeof x==='string'&&x.trim().length>0&&x.length<=65;
const achievementSizes={first:1,ascension:1,magnum:1,discipline:6,scholar:6,inventor:6};
function validAchievement(entry,size){
  return record(entry)&&nameOk(entry.name)&&Array.isArray(entry.targets)&&entry.targets.length===size&&
    entry.targets.every((n,i)=>Number.isSafeInteger(n)&&n>=1&&n<=999999999&&(i===0||n>entry.targets[i-1]));
}
function validAchievements(value){
  return record(value)&&Object.entries(value).every(([id,entry])=>
    Object.hasOwn(achievementSizes,id)&&validAchievement(entry,achievementSizes[id]));
}
export function validState(s){
 if(s?.achievementEdits!==undefined&&!validAchievements(s.achievementEdits))return false;
 if(!record(s)||!Array.isArray(s.missions)||s.missions.length>300||!record(s.logs)||!['dark','light'].includes(s.theme))return false;
 const ids=new Set();
 for(const m of s.missions){
  if(!record(m)||!idOk(m.id)||ids.has(m.id)||!nameOk(m.name)||!categories.has(m.category)||!timeOk(m.start)||!timeOk(m.end)||m.end<=m.start||!rewardOk(m.sp)||!['daily','weekday','sat','once'].includes(m.repeat)||(m.repeat==='once'&&!dateOk(m.date))||(m.attribute!==undefined&&!attributes.has(m.attribute)))return false;
  ids.add(m.id);
 }
 if(Object.keys(s.logs).length>4000)return false;
 for(const [date,entries] of Object.entries(s.logs)){
  if(!dateOk(date)||!record(entries)||Object.keys(entries).length>300)return false;
  for(const [id,e] of Object.entries(entries))if(!idOk(id)||!record(e)||!nameOk(e.name)||!categories.has(e.category)||!rewardOk(e.sp)||(e.attribute!==undefined&&!attributes.has(e.attribute))||!Number.isSafeInteger(e.at)||e.at<0)return false;
 }
 return true;
}
const hash=s=>createHash('sha256').update(s).digest();
const equal=(a,b)=>{let aa=Buffer.from(a),bb=Buffer.from(b);return aa.length===bb.length&&timingSafeEqual(aa,bb)};
function body(req,max=1024*1024){return new Promise((res,rej)=>{let size=0,parts=[],rejected=false;req.on('data',chunk=>{if(rejected)return;size+=chunk.length;if(size>max){rejected=true;rej(Object.assign(new Error('too large'),{status:413}));return}parts.push(chunk)});req.on('end',()=>{if(!rejected)res(Buffer.concat(parts).toString('utf8'))});req.on('error',rej)})}
const loginHtml=(error='')=>`<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#16181c"><title>Grimoire — Entrar</title><style>body{background:#16181c;color:#c8ccd4;font:16px system-ui;display:grid;place-items:center;min-height:100dvh;margin:0;padding:20px;box-sizing:border-box}form{width:min(100%,360px);box-sizing:border-box;background:#1c1e23;border:1px solid #353c3b;border-radius:16px;padding:28px}h1{font:32px Georgia;color:#c0c4cc;margin:0 0 8px}p{color:#959ba7;font-size:14px}label{display:block;font-size:14px;margin-top:25px}input,button{box-sizing:border-box;width:100%;margin-top:8px;border-radius:8px;min-height:48px;padding:10px;font:inherit}input{background:#16181c;color:#c8ccd4;border:1px solid #626a65}button{background:#c0c4cc;color:#16181c;font-weight:bold;border:none;margin-top:18px}strong{color:#e6ae87;font-size:14px}</style><form method="post" action="/login"><h1>☉ Grimoire</h1><p>Seu grimório pessoal · acesso privado</p>${error?'<strong role="alert">'+error+'</strong>':''}<label>Senha do servidor<input name="password" type="password" autocomplete="current-password" required autofocus maxlength="512"></label><button>Entrar</button></form></html>`;
export function createServer({password,origin,database=resolve(root,'data/grimoire.sqlite'),sessionSecret=randomBytes(32),lan=false}){
 if(typeof password!=='string'||password.length<16||password.length>512)throw new Error('GRIMOIRE_PASSWORD deve ter entre 16 e 512 caracteres.');
 let url=new URL(origin);if(url.origin!==origin||!['http:','https:'].includes(url.protocol)||(url.protocol==='http:'&&!['localhost','127.0.0.1','[::1]'].includes(url.hostname)))throw new Error('GRIMOIRE_ORIGIN deve ser HTTPS ou HTTP loopback, sem barra final.');
 mkdirSync(dirname(database),{recursive:true,mode:0o700});let db=new DatabaseSync(database);
 db.exec('PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; CREATE TABLE IF NOT EXISTS user_state (id INTEGER PRIMARY KEY CHECK(id=1), revision INTEGER NOT NULL, state TEXT); INSERT OR IGNORE INTO user_state VALUES(1,0,NULL)');
 const read=db.prepare('SELECT revision,state FROM user_state WHERE id=1'),update=db.prepare('UPDATE user_state SET revision=revision+1,state=? WHERE id=1 AND revision=?');
 const raw=readFileSync(resolve(root,'index.html'),'utf8').replace('<html lang="pt-BR">','<html lang="pt-BR" data-hosted="true">');
 const inline=raw.match(/<script>([\s\S]*?)<\/script>/)[1];const scriptHash=createHash('sha256').update(inline).digest('base64');
 const files=new Map([['/manifest.webmanifest','application/manifest+json'],['/icon-192.png','image/png'],['/icon-512.png','image/png']]);
 function acceptsOrigin(req){
  const supplied=req.headers.origin;
  if(supplied===origin)return true;
  if(!lan||url.protocol!=='http:'||typeof supplied!=='string'||!req.headers.host)return false;
  try{
   const candidate=new URL(supplied);
   if(candidate.protocol!=='http:'||candidate.origin!==supplied||candidate.host!==req.headers.host||
      !isIPv4(candidate.hostname))return false;
   const [first,second]=candidate.hostname.split('.').map(Number);
   return first===10||(first===172&&second>=16&&second<=31)||(first===192&&second===168);
  }catch{return false}
 }
 const cookieName=url.protocol==='https:'?'__Host-grimoire':'grimoire';const cookieFlags='; Path=/; HttpOnly; SameSite=Strict'+(url.protocol==='https:'?'; Secure':'');
 const sign=value=>createHmac('sha256',sessionSecret).update(value).digest('base64url');
 const sessions=new Map();const session=()=>{let now=Date.now();for(const [token,expiry] of sessions)if(expiry<=now)sessions.delete(token);let expiry=now+7*86400000,value=String(expiry)+'.'+randomBytes(24).toString('base64url'),token=value+'.'+sign(value);sessions.set(token,expiry);return token};
 const sessionCookie=req=>(req.headers.cookie||'').split(';').map(x=>x.trim()).find(x=>x.startsWith(cookieName+'='))?.slice(cookieName.length+1);const authenticated=req=>{let value=sessionCookie(req);if(!value||!sessions.has(value))return false;let [expiry,nonce,signature,...extra]=value.split('.');return !extra.length&&/^\d+$/.test(expiry)&&Number(expiry)>Date.now()&&typeof nonce==='string'&&typeof signature==='string'&&equal(signature,sign(expiry+'.'+nonce))};
 const attempts=new Map();
 const send=(res,code,data,type='application/json; charset=utf-8',headers={})=>{res.writeHead(code,{'Content-Type':type,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'same-origin','X-Frame-Options':'DENY','Content-Security-Policy':"default-src 'none'; script-src 'sha256-"+scriptHash+"'; style-src 'unsafe-inline'; img-src 'self'; manifest-src 'self'; connect-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'",...headers});res.end(typeof data==='string'||Buffer.isBuffer(data)?data:JSON.stringify(data))};
 const redirect=(res,path,headers={})=>send(res,303,'','text/plain; charset=utf-8',{Location:path,...headers});
 let server=http.createServer(async(req,res)=>{
  try{
   const path=new URL(req.url,'http://local').pathname;
   if(req.method==='GET'&&path==='/health')return send(res,200,{status:'ok'});
   if(req.method==='GET'&&files.has(path))return send(res,200,readFileSync(resolve(root,path.slice(1))),files.get(path));
   if(req.method==='GET'&&path==='/login')return send(res,200,loginHtml(),'text/html; charset=utf-8');
   if(['POST','PUT'].includes(req.method)&&!acceptsOrigin(req))return send(res,403,{error:'origin'});
   if(req.method==='POST'&&path==='/login'){
    if(!String(req.headers['content-type']).startsWith('application/x-www-form-urlencoded'))return send(res,415,{error:'content type'});
    let ip=req.socket.remoteAddress||'unknown',now=Date.now(),attempt=attempts.get(ip);
    if(!attempt||attempt.until<now)attempt={count:0,until:now+10*60*1000};
    if(attempt.count>=12)return send(res,429,loginHtml('Muitas tentativas. Aguarde alguns minutos.'),'text/html; charset=utf-8');
    let params=new URLSearchParams(await body(req,4096)),candidate=params.get('password')||'';
    if(!timingSafeEqual(hash(candidate),hash(password))){attempt.count++;attempts.set(ip,attempt);return send(res,401,loginHtml('Senha incorreta.'),'text/html; charset=utf-8')}
    attempts.delete(ip);return redirect(res,'/',{'Set-Cookie':cookieName+'='+session()+cookieFlags+'; Max-Age=604800'});
   }
   if(req.method==='POST'&&path==='/logout'){sessions.delete(sessionCookie(req));return send(res,204,'','text/plain',{'Set-Cookie':cookieName+'='+cookieFlags+'; Max-Age=0'})}
   if(path==='/api/state'){
    if(!authenticated(req))return send(res,401,{error:'authentication required'});
    if(req.method==='GET'){let r=read.get();return send(res,200,{revision:r.revision,state:r.state?JSON.parse(r.state):null})}
    if(req.method==='PUT'){
     if(!String(req.headers['content-type']).startsWith('application/json'))return send(res,415,{error:'content type'});
     let input;try{input=JSON.parse(await body(req))}catch(e){return send(res,e.status||400,{error:'invalid body'})}
     if(!record(input)||!Number.isSafeInteger(input.revision)||input.revision<0||!validState(input.state))return send(res,400,{error:'invalid state'});
     let result=update.run(JSON.stringify(input.state),input.revision);
     if(result.changes!==1)return send(res,409,{error:'revision conflict',revision:read.get().revision});
     return send(res,200,{revision:input.revision+1});
    }
    return send(res,405,{error:'method'});
   }
   if(req.method==='GET'&&(path==='/'||path==='/index.html'))return authenticated(req)?send(res,200,raw,'text/html; charset=utf-8'):redirect(res,'/login');
   return send(res,404,{error:'not found'});
  }catch(e){return send(res,e.status||500,{error:e.status===413?'body too large':'server error'})}
 });
 server.requestTimeout=15000;server.headersTimeout=10000;server.on('close',()=>db.close());return server;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 let server=createServer({password:process.env.GRIMOIRE_PASSWORD,lan:process.env.GRIMOIRE_LAN==='1',origin:process.env.GRIMOIRE_ORIGIN||'http://127.0.0.1:8080',database:process.env.GRIMOIRE_DB||resolve(root,'data/grimoire.sqlite')});
 server.listen(Number(process.env.PORT||8080),process.env.HOST||'127.0.0.1',()=>console.log('Grimoire listening on port '+server.address().port));
 for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>server.close(()=>process.exit(0)));
}
