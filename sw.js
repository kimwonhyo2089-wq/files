const CACHE_NAME='daangn-biz-v1';
const ASSETS=['./','./index.html','./app.js','./manifest.json','./icons/icon-192.svg','./icons/icon-512.svg'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE_NAME).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n!==CACHE_NAME).map(n=>caches.delete(n)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.hostname==='generativelanguage.googleapis.com')return;
  e.respondWith(caches.match(e.request).then(h=>h||fetch(e.request).then(r=>{
    if(r&&(r.status===200||r.type==='opaque')){const c=r.clone();caches.open(CACHE_NAME).then(x=>x.put(e.request,c))}
    return r}).catch(()=>caches.match('./index.html'))));
});
