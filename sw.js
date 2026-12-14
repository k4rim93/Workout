/* rebuild trigger: v57 */
/* Kikz Training offline-first service worker. */
const CACHE='kikz-training-v57';
const CORE_ASSETS=[
  './','./index.html','./styles.css?v=57','./app.js?v=57','./data.js?v=57','./i18n.js?v=57','./m2art1.js?v=57','./m2art2.js?v=57',
  './manifest.webmanifest?v=57','./day1.png','./day2.png','./day3.png','./day4.png',
  './kikz-home-clean.jpg?v=57','./icons/icon-192.png?v=57','./icons/icon-512.png?v=57'
];
self.addEventListener('install',event=>event.waitUntil((async()=>{const cache=await caches.open(CACHE);await cache.addAll(CORE_ASSETS);await self.skipWaiting();})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{const keys=await caches.keys();await Promise.all(keys.filter(key=>key.startsWith('kikz-training-')&&key!==CACHE).map(key=>caches.delete(key)));await self.clients.claim();})()));
self.addEventListener('message',event=>{if(event.data&&event.data.type==='SKIP_WAITING')event.waitUntil(self.skipWaiting());});
self.addEventListener('fetch',event=>{
  const request=event.request;
  if(request.method!=='GET')return;
  const url=new URL(request.url);
  if(url.origin!==self.location.origin)return;
  if(request.mode==='navigate'){
    event.respondWith((async()=>{
      try{
        const fresh=await fetch(request,{cache:'no-store'});
        if(fresh&&fresh.ok){const cache=await caches.open(CACHE);cache.put('./index.html',fresh.clone()).catch(()=>{});}
        return fresh;
      }catch(error){
        return (await caches.match('./index.html',{ignoreSearch:true}))||(await caches.match('./',{ignoreSearch:true}))||new Response('',{status:504,statusText:'Offline'});
      }
    })());
    return;
  }
  event.respondWith((async()=>{
    const cached=await caches.match(request);
    if(cached)return cached;
    try{
      const response=await fetch(request);
      if(response&&response.ok){const cache=await caches.open(CACHE);await cache.put(request,response.clone());}
      return response;
    }catch(error){
      return new Response('',{status:504,statusText:'Offline'});
    }
  })());
});
