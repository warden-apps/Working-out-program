'use strict';
// Keep this scope independent of other apps published by the same account.
const prefix='ascent-strength-';
const cacheName=prefix+'8';
const assets=['./','./index.html','./style.css','./icons.js','./program.js','./benefits.js','./app.js','./manifest.webmanifest','./mark.svg','./touch.png','./icon-192.png','./icon-512.png','./peak.webp'];
const urls=new Set(assets.map(x=>new URL(x,self.registration.scope).href));
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const cache=await caches.open(cacheName);
  await cache.addAll(assets.map(s=>new Request(new URL(s,self.registration.scope),{cache:'reload'})));
  await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  const old=(await caches.keys()).filter(k=>k.startsWith(prefix)&&k!==cacheName);
  await Promise.all(old.map(k=>caches.delete(k)));
  await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  const url=new URL(e.request.url);
  url.search='';
  if(!urls.has(url.href))return;
  e.respondWith(caches.open(cacheName).then(async c=>(await c.match(url.href))||fetch(e.request)));
});
