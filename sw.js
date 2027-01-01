const CACHE='grimoire-shell-v3';
const ASSETS=['./','./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png'];
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(ASSETS)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('grimoire-shell-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{
 const r=event.request,u=new URL(r.url);
 if(r.method!=='GET'||u.origin!==self.location.origin||!ASSETS.some(path=>new URL(path,self.registration.scope).pathname===u.pathname))return;
 event.respondWith(fetch(r).then(response=>{if(response.ok){let copy=response.clone();event.waitUntil(caches.open(CACHE).then(cache=>cache.put(r,copy)))}return response}).catch(()=>caches.match(r).then(cached=>cached||caches.match('./')).then(x=>x||Response.error())));
});
