'use strict';
// Atomically cache each immutable app shell. Keep the local AI model cache across shell updates.
const CACHE='kuma-photo-v14-person-box1',AI_CACHE='kuma-photo-ai-assets-mediapipe-0.10.21';
const FILES=['./index.html','./style.css?v=14','./app.js?v=14','./scenes.js?v=14','./smart.js?v=14','./framing.js?v=14','./guide-modes.js?v=14','./camera-layout.js?v=14','./manifest.webmanifest','./icon-192.png','./icon-512.png'];
const base=new URL('./',self.location.href),index=new URL('index.html',base).href,assets=new URL('ai-assets/',base).pathname;
const shellURLs=new Set(FILES.map(f=>new URL(f,base).href));
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const c=await caches.open(CACHE);await c.addAll(FILES.map(f=>new Request(new URL(f,base),{cache:'reload'})));
 // Do not activate a partial shell.
 await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 const keys=await caches.keys(),ai=await caches.open(AI_CACHE);
 for(const key of keys.filter(k=>k.startsWith('kuma-photo-')&&k!==CACHE&&k!==AI_CACHE)){
  // Transfer already-downloaded AI files from older releases, so updating the UI need not re-download them.
  const old=await caches.open(key);
  let migrated=true;
  try{for(const req of await old.keys()){
   const u=new URL(req.url);if(u.origin!==base.origin||!u.pathname.startsWith(assets))continue;
   if(await ai.match(req))continue;const res=await old.match(req);
   if(res?.ok)await ai.put(req,res);
  }}catch{migrated=false}
  if(migrated)await caches.delete(key);
 }
 await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url);
 if(e.request.method!=='GET'||u.origin!==base.origin||!u.pathname.startsWith(base.pathname))return;
 if(e.request.mode==='navigate'&&(u.pathname===base.pathname||u.pathname===new URL(index).pathname)){
  e.respondWith((async()=>{const c=await caches.open(CACHE);return await c.match(index)||fetch(e.request)})());return;
 }
 if(u.pathname.startsWith(assets)){
  e.respondWith((async()=>{
   const c=await caches.open(AI_CACHE),hit=await c.match(e.request);if(hit)return hit;
   // Failed cache migration (e.g. storage quota) should not prevent use of previously cached model bytes.
   for(const key of (await caches.keys()).filter(k=>k.startsWith('kuma-photo-')&&k!==CACHE&&k!==AI_CACHE)){
    const old=await (await caches.open(key)).match(e.request);if(old)return old;
   }
   const r=await fetch(e.request);if(r.ok)try{await c.put(e.request,r.clone())}catch{}return r;
  })());return;
 }
 if(shellURLs.has(u.href)){
  e.respondWith((async()=>{const c=await caches.open(CACHE);return await c.match(e.request)||fetch(e.request)})());
 }
});
