/* Offline support: keeps the app's own files on the device so it opens without internet.
   Your records are never cached here; they live in the browser database on this device. */
const CACHE='mlm-v3';
const SHELL=['./','index.html','localdb.js','astrology.js','manifest.webmanifest','icon.svg','icon-192.png','icon-512.png',
 'https://cdn.jsdelivr.net/npm/astronomy-engine@2.1.19/astronomy.browser.min.js'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>Promise.all(SHELL.map(u=>c.add(u).catch(()=>{})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);
 if(r.method!=='GET')return;
 const own=u.origin===location.origin,lib=u.href.startsWith('https://cdn.jsdelivr.net/npm/astronomy-engine');
 if(!own&&!lib)return; /* everything else (e.g. the one-time move from the old online version) goes straight to the network */
 /* app files: try the network first so updates arrive, fall back to the saved copy when offline */
 e.respondWith(fetch(r).then(res=>{if(res.ok){const cp=res.clone();caches.open(CACHE).then(c=>c.put(r,cp))}return res})
  .catch(()=>caches.match(r,{ignoreSearch:true}).then(m=>m||(r.mode==='navigate'?caches.match('index.html'):undefined))))});
