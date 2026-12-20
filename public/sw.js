const CACHE="lectio-next-v10";
self.addEventListener("install",event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(["/","/manifest.webmanifest","/favicon.png","/favicon-light.png","/favicon-dark.png","/icon-192.png?v=9","/icon-512.png?v=9","/icon-maskable-512.png?v=9","/apple-touch-icon.png?v=9","/melior-logo-luminous.svg","/melior-icon-luminous.svg"])).then(()=>self.skipWaiting())));
self.addEventListener("activate",event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith("lectio-next-")&&key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",event=>{const r=event.request,u=new URL(r.url);if(r.method!=="GET")return;if(u.origin===self.location.origin&&(r.mode==="navigate"||u.pathname.startsWith("/_next/static/")||(u.pathname.startsWith("/icon")||u.pathname.startsWith("/favicon"))||u.pathname==="/apple-touch-icon.png"||u.pathname==="/manifest.webmanifest"||u.pathname==="/melior-logo-luminous.svg"||u.pathname==="/melior-icon-luminous.svg"||u.pathname==="/melior-logo-complete.png"||u.pathname==="/melior-icon.png"||u.pathname==="/melior-logo-complete-dark.png"||u.pathname==="/melior-icon-dark.png"||(u.pathname==="/_next/image"&&["/melior-logo-complete.png","/melior-icon.png","/melior-logo-complete-dark.png","/melior-icon-dark.png"].includes(u.searchParams.get("url"))))){event.respondWith(fetch(r).then(response=>{if(response.ok){const copy=response.clone();event.waitUntil(caches.open(CACHE).then(cache=>cache.put(r,copy)))}return response}).catch(async()=>await caches.match(r)||(r.mode==="navigate"?await caches.match("/"):null)||Response.error()))}else if(u.hostname==="covers.openlibrary.org"){event.respondWith(caches.match(r).then(hit=>hit||fetch(r).then(response=>{if(response.ok){const copy=response.clone();event.waitUntil(caches.open(CACHE).then(cache=>cache.put(r,copy)))}return response}).catch(()=>Response.error())))}})

self.addEventListener("push",event=>{
 let data={};try{data=event.data?.json()||{}}catch{}
 const title=typeof data.title==="string"?data.title.slice(0,100):"Melior";
 const body=typeof data.body==="string"?data.body.slice(0,160):"";
 const actions=[{action:"snooze",title:"En 1 h"},{action:"skip",title:"Hoy no"}];
 event.waitUntil(self.registration.showNotification(title,{body,icon:"/icon-192.png?v=9",badge:"/favicon-dark.png",tag:typeof data.tag==="string"?data.tag.slice(0,100):"lectio-reminder",data:{actionUrls:data.actionUrls||null},actions}));
});
self.addEventListener("notificationclick",event=>{
 event.notification.close();
 const urls=event.notification.data?.actionUrls;
 if((event.action==="snooze"||event.action==="skip")&&urls&&urls[event.action]){
  event.waitUntil(fetch(urls[event.action],{method:"POST"}).catch(()=>{}));
  return;
 }
 event.waitUntil((async()=>{const windows=await self.clients.matchAll({type:"window",includeUncontrolled:true});for(const client of windows){if(new URL(client.url).origin===self.location.origin)return client.focus()}return self.clients.openWindow("/")})());
});
