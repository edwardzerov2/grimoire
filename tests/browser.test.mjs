import {test} from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {createServer} from 'node:http';
import {readFileSync,statSync,mkdirSync,mkdtempSync,rmSync} from 'node:fs';
import {resolve,extname,sep,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {once} from 'node:events';
import {tmpdir} from 'node:os';
import {createServer as createHostedServer} from '../server/server.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const mime={'.html':'text/html','.png':'image/png','.webmanifest':'application/manifest+json','.js':'text/javascript'};
test('responsive layout, navigation, missions, radar, themes and history',async()=>{
 const server=createServer((req,res)=>{
  const file=resolve(root,'./'+new URL(req.url,'http://localhost').pathname.replace(/^\/+/,''),'');
  const target=file===resolve(root)?resolve(root,'index.html'):file;
  if(!target.startsWith(resolve(root)+sep)){res.writeHead(403);return res.end()}
  try{if(!statSync(target).isFile())throw Error();res.writeHead(200,{'Content-Type':mime[extname(target)]||'text/plain'});res.end(readFileSync(target))}catch{res.writeHead(404);res.end()}
 });
 server.listen(0,'127.0.0.1');await once(server,'listening');const base='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({headless:true});
 try{
 for(const width of [320,360,390,768,1280]){
  const page=await browser.newPage({viewport:{width,height:780},deviceScaleFactor:1,isMobile:width<=390,hasTouch:width<=390,reducedMotion:'reduce'});
  let errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base+'/');await page.locator('.hero').waitFor();
  mkdirSync('test-results',{recursive:true});await page.screenshot({path:'test-results/today-'+width+'.png'});
  let metrics=await page.evaluate(()=>({width:document.documentElement.clientWidth,scrollWidth:document.documentElement.scrollWidth,mainWidth:document.querySelector('.main').clientWidth,mainScroll:document.querySelector('.main').scrollWidth}));
  assert(metrics.scrollWidth<=metrics.width+1,JSON.stringify({width,metrics}));assert(metrics.mainScroll<=metrics.mainWidth+1,JSON.stringify({width,metrics}));
  const mobile=width<=900,nav=page.locator(mobile?'#mobileNav':'#desktopNav');
  if(mobile){
   const before=await nav.boundingBox();
   await page.locator('.main').evaluate(e=>e.scrollTop=e.scrollHeight);
   const after=await nav.boundingBox();assert.equal(Math.round(after.y),Math.round(before.y));assert(after.y+after.height<=780.5);
   const overlaps=await nav.locator('button').evaluateAll(bs=>bs.some((b,i)=>i>0&&b.getBoundingClientRect().left<bs[i-1].getBoundingClientRect().right-.5));
   assert(!overlaps);
   await page.locator('.main').evaluate(e=>e.scrollTop=0);
   assert(await page.locator('.day').first().isVisible());
   if(width<=390&&await page.locator('.mission').count()>=2){let visible=await page.locator('.mission').evaluateAll((items,navY)=>items.filter(m=>m.getBoundingClientRect().bottom<=navY).length,before.y);assert(visible>=2,'At least two full missions should fit above mobile navigation');}
  }
  // Choose a past/current weekday so deterministic completion is enabled even on weekends.
  const completion=page.locator('[data-toggle]:enabled').first();
  if(!await completion.count())await page.locator('.day').first().click();
  const check=page.locator('[data-toggle]:enabled').first();await check.click();assert.equal(await page.locator('.mission.done').count(),1);
  await nav.locator('[data-tab=mastery]').click();assert(await page.locator('#toast').isHidden());assert.equal(await page.locator('.attribute').count(),8);assert(await page.locator('.radar-chart').isVisible());await page.screenshot({path:'test-results/mastery-'+width+'.png'});
  await nav.locator('[data-tab=achievements]').click();assert(await page.getByText('Primeira transmutação').isVisible());
  await nav.locator('[data-tab=history]').click();assert.equal(await page.locator('.history-row').count(),1);
  const theme=page.locator(mobile?'.mobile-brand [data-action=theme]':'.top [data-action=theme]');await theme.click();assert.equal(await page.locator('html').getAttribute('data-theme'),'light');
  await nav.locator('[data-tab=missions]').click();
  await page.locator('[data-action=add]').click();
  const missionForm=page.locator('#missionForm');
  await missionForm.locator('[name=name]').fill('Nova missão de teste');
  await missionForm.locator('button[type=submit]').click();
  assert(await page.getByText('Nova missão de teste',{exact:true}).isVisible());
  await page.reload();await nav.locator('[data-tab=missions]').click();assert(await page.getByText('Nova missão de teste',{exact:true}).isVisible());
  assert.deepEqual(errors,[]);await page.close();
 }
 }finally{await browser.close();server.close();await once(server,'close')}
});

test('hosted browser sync across two isolated clients',async()=>{
 const reservation=createServer();reservation.listen(0,'127.0.0.1');await once(reservation,'listening');
 const port=reservation.address().port;reservation.close();await once(reservation,'close');
 const origin='http://127.0.0.1:'+port,password='browser-test-password',dir=mkdtempSync(join(tmpdir(),'grimoire-browser-'));
 const server=createHostedServer({password,origin,database:join(dir,'sync.sqlite')});server.listen(port,'127.0.0.1');await once(server,'listening');
 const browser=await chromium.launch({headless:true});
 try {
  async function login(){
   let page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});let errors=[],navigation=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())});page.on('response',r=>{if(r.url().startsWith(origin)&&r.request().isNavigationRequest())navigation.push([r.status(),new URL(r.url()).pathname])});
   await page.goto(origin);await page.locator('[name=password]').fill(password);await page.getByRole('button',{name:'Entrar'}).click();
   try{await page.locator('.hero').waitFor({timeout:10000})}catch(e){throw new Error('Hosted login did not render: '+JSON.stringify({navigation,errors,body:(await page.locator('body').innerText()).slice(0,800)}),{cause:e})}return {page,errors};
  }
  const first=await login();await first.page.getByText('Servidor conectado · vazio',{exact:true}).waitFor();
  if(!await first.page.locator('[data-toggle]:enabled').count())await first.page.locator('.day').first().click();
  await first.page.locator('[data-toggle]:enabled').first().click();
  await first.page.getByText('Sincronizado · servidor',{exact:true}).waitFor();
  const second=await login();await second.page.getByText('Sincronizado · servidor',{exact:true}).waitFor();
  await second.page.locator('#mobileNav [data-tab=history]').click();
  assert.equal(await second.page.locator('.history-row').count(),1);
  assert.deepEqual(first.errors,[]);assert.deepEqual(second.errors,[]);
 }finally{await browser.close();server.close();await once(server,'close');rmSync(dir,{recursive:true,force:true})}
});
