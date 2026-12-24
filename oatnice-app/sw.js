// Oatnice offline cache: network first, fall back to cache when offline.
const C='oatnice-v21';
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(['./','./index.html','./manifest.webmanifest','./icon-192.png'])).catch(()=>{}))});
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET')return;
 const u=new URL(e.request.url);
 const ok=u.origin===location.origin||u.href.startsWith('https://www.gstatic.com/firebasejs/')||u.hostname==='fonts.googleapis.com'||u.hostname==='fonts.gstatic.com'||u.href.startsWith('https://cdnjs.cloudflare.com/ajax/libs/xlsx/')||u.href.startsWith('https://cdn.jsdelivr.net/npm/tesseract.js')||u.href.startsWith('https://cdn.jsdelivr.net/npm/@tesseract.js-data/');
 if(!ok)return;
 e.respondWith(fetch(e.request).then(r=>{if(r.ok||r.type==='opaque'){const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp))}return r})
  .catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||(e.request.mode==='navigate'?caches.match('./index.html'):undefined))));
});
