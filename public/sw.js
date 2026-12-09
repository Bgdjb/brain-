// MEMO offline shell v9. Never return HTML as a missing JavaScript/CSS asset.
const BASE = '/brain-';
const CACHE = 'memo-shell-v9';
const SHELL = [`${BASE}/`, `${BASE}/index.html`, `${BASE}/manifest.json`, `${BASE}/manifest.webmanifest`, `${BASE}/icons/icon.svg`];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(SHELL)));
  self.skipWaiting();
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('memo-shell-') && key !== CACHE).map(key => caches.delete(key)))));
  self.clients.claim();
});
self.addEventListener('message', event => { if (event.data === 'SKIP_WAITING') self.skipWaiting(); });
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).then(response => {
      if (response.ok) { const copy=response.clone(); void caches.open(CACHE).then(cache=>cache.put(request,copy)); }
      return response;
    }).catch(() => caches.match(request).then(cached => cached || caches.match(`${BASE}/index.html`))));
    return;
  }
  event.respondWith(fetch(request).then(response => {
    if (response.ok) { const copy=response.clone(); void caches.open(CACHE).then(cache=>cache.put(request,copy)); }
    return response;
  }).catch(() => caches.match(request).then(cached => cached || new Response('MEMO resource unavailable offline', {status:503,headers:{'Content-Type':'text/plain;charset=utf-8'}}))));
});
