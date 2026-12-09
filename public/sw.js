// MEMO offline shell v10: refresh stale app-shell caches without touching user data.
const BASE = '/brain-';
const CACHE = 'memo-shell-v11';
const SHELL = [`${BASE}/`, `${BASE}/index.html`, `${BASE}/manifest.json`, `${BASE}/manifest.webmanifest`, `${BASE}/icons/icon.svg`];
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    try { await cache.addAll(SHELL); } catch (error) { console.warn('MEMO shell precache skipped:', error); }
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith('memo-shell-') && key !== CACHE).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});
self.addEventListener('message', event => { if (event.data === 'SKIP_WAITING') self.skipWaiting(); });
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).then(response => {
      if (response.ok) { const copy = response.clone(); void caches.open(CACHE).then(cache => cache.put(request, copy)); }
      return response;
    }).catch(() => caches.match(request).then(cached => cached || caches.match(`${BASE}/index.html`))));
    return;
  }
  event.respondWith(fetch(request).then(response => {
    if (response.ok) { const copy = response.clone(); void caches.open(CACHE).then(cache => cache.put(request, copy)); }
    return response;
  }).catch(() => caches.match(request).then(cached => cached || new Response('MEMO resource unavailable offline', {status:503,headers:{'Content-Type':'text/plain;charset=utf-8'}}))));
});
