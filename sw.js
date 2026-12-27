const CACHE_NAME = 'pocketsvg-pwa-v6';
const APP_SHELL = ['./', './index.html', './manifest.json', './icon-180.png', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE_NAME)
      .then(c => c.addAll(APP_SHELL.map(u => new Request(u, {cache:'reload'}))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys.filter(k => k.startsWith('pocketsvg-') && k !== CACHE_NAME).map(k => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  if(e.request.method !== 'GET') return;
  if(new URL(e.request.url).origin !== self.location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const isPage = e.request.mode === 'navigate';
    if(!isPage){
      const cached = await cache.match(e.request);
      if(cached) return cached;
    }
    try{
      const res = await fetch(e.request);
      if(res.ok && res.type === 'basic'){
        await cache.put(e.request, res.clone());
        if(isPage) await cache.put('./index.html', res.clone());
      }
      return res;
    }catch(_){
      if(isPage){
        return (await cache.match(e.request)) || (await cache.match('./index.html')) || Response.error();
      }
      return Response.error();
    }
  })());
});