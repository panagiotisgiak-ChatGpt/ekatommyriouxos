'use strict';
// Bump both this version and the release documentation on every deployment.
const VERSION='1.2.0';
const scope=new URL(self.registration.scope);
const PREFIX='millionaire-831-'+scope.pathname+'-';
const CACHE=PREFIX+VERSION;
const FILES=['./index.html','./pwa.js','./manifest.webmanifest','./icon-192.png','./icon-512.png','./icon-maskable-512.png'];
const indexURL=new URL('./index.html',scope).href;
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES.map(f=>new Request(new URL(f,scope),{cache:'reload'}))))));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const key of await caches.keys())if(key.startsWith(PREFIX)&&key!==CACHE)await caches.delete(key);
  await self.clients.claim();
})()));
self.addEventListener('message',e=>{if(e.data?.type==='SKIP_WAITING')e.waitUntil(self.skipWaiting());});
self.addEventListener('fetch',e=>{
  const req=e.request,u=new URL(req.url);
  if(req.method!=='GET'||u.origin!==scope.origin||!u.href.startsWith(scope.href))return;
  const file=FILES.map(f=>new URL(f,scope)).find(x=>x.pathname===u.pathname);
  const entry=req.mode==='navigate'&&(u.pathname===scope.pathname||u.pathname===new URL(indexURL).pathname);
  if(!file&&!entry)return;
  e.respondWith((async()=>{
    const c=await caches.open(CACHE),key=entry?indexURL:file.href;
    const saved=await c.match(key);
    return saved||fetch(req);
  })());
});
