// Do not persist private navigations, API responses or reading-cover requests.
const CACHE="lectio-next-v11";
const ASSETS=["/offline.html","/manifest.webmanifest","/favicon.png","/favicon-light.png","/favicon-dark.png","/icon-192.png","/icon-512.png","/icon-maskable-512.png","/apple-touch-icon.png","/melior-logo-luminous.svg","/melior-icon-luminous.svg"];
const STATIC=new Set(ASSETS);
self.addEventListener("install",event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.add("/offline.html").then(()=>Promise.allSettled(ASSETS.filter(a=>a!=="/offline.html").map(a=>cache.add(a))))).then(()=>self.skipWaiting())));
self.addEventListener("activate",event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith("lectio-next-")&&key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",event=>{
 const r=event.request,u=new URL(r.url);
 if(r.method!=="GET"||u.origin!==self.location.origin)return;
 if(r.mode==="navigate"){
  event.respondWith(fetch(r,{cache:"no-store"}).catch(async()=>await caches.match("/offline.html")||Response.error()));
  return;
 }
 if(!STATIC.has(u.pathname)&&!u.pathname.startsWith("/_next/static/"))return;
 event.respondWith(fetch(r).then(response=>{
  const policy=response.headers.get("Cache-Control")||"";
  if(response.ok&&response.type!=="opaque"&&!/no-store|private/i.test(policy)){
   const copy=response.clone();event.waitUntil(caches.open(CACHE).then(cache=>cache.put(r,copy)));
  }
  return response;
 }).catch(async()=>await caches.match(r)||Response.error()));
});
self.addEventListener("push",event=>{
 let data={};try{data=event.data?.json()||{}}catch{}
 const title=typeof data.title==="string"?data.title.slice(0,100):"Melior";
 const body=typeof data.body==="string"?data.body.slice(0,160):"";

 event.waitUntil(self.registration.showNotification(title,{body,icon:"/icon-192.png?v=9",badge:"/favicon-dark.png",tag:typeof data.tag==="string"?data.tag.slice(0,100):"lectio-reminder"}));
});
self.addEventListener("notificationclick",event=>{
 event.notification.close();
 event.waitUntil((async()=>{const windows=await self.clients.matchAll({type:"window",includeUncontrolled:true});for(const client of windows){if(new URL(client.url).origin===self.location.origin)return client.focus()}return self.clients.openWindow("/")})());
});
