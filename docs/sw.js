/* Enselm offline shell. Caches only the app's own files so it opens without a connection.
   Network first, so an online visit always gets the current version; the cache is the fallback.
   Notes never pass through here: they live encrypted in IndexedDB. API requests are never cached. */
const CACHE='enselm-shell-v2';
const SHELL=['./','index.html','styles.css','maison.js','core.js','store.js','qr.js','relay.js','app.js','manifest.webmanifest','icon-192.png','icon-512.png','apple-touch-icon.png','fonts/bodoni-moda-variable.ttf','fonts/bodoni-moda-italic-variable.ttf','fonts/manrope-variable.ttf','fonts/ibm-plex-mono-regular.ttf'];
self.addEventListener('install',event=>{
  // A file missing from this edition (the Pages build has no relay.js) must not block installation.
  event.waitUntil(caches.open(CACHE).then(cache=>Promise.allSettled(SHELL.map(path=>cache.add(new Request(path,{cache:'reload'}))))).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',event=>{
  event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('enselm-shell-')&&key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',event=>{
  const request=event.request,url=new URL(request.url);
  if(request.method!=='GET'||url.origin!==self.location.origin||url.pathname.includes('/api/'))return;
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    try{
      const response=await fetch(request);
      if(response.ok&&response.type==='basic')cache.put(request,response.clone());
      return response;
    }catch(err){
      const cached=await cache.match(request,{ignoreSearch:true})||(request.mode==='navigate'?await cache.match('index.html'):undefined);
      if(cached)return cached;
      throw err;
    }
  })());
});
