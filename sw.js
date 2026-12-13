// Caches only the app shell and static build assets. User data lives in IndexedDB and is never cached here.
const CACHE = 'memo-shell-v2';
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(['/', '/index.html', '/manifest.webmanifest'])));
  self.skipWaiting();
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copy));
        return res;
      })
      .catch(() => caches.match(e.request).then((r) => r || caches.match('/index.html')))
  );
});

self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'POST' || !url.pathname.endsWith('/share-target/')) return;
  event.respondWith((async () => {
    try {
      const form = await event.request.formData();
      const files = form.getAll('files').filter(file => file && typeof file.arrayBuffer === 'function' && file.size > 0)
        .map(file => ({ name: file.name || 'shared-file', type: file.type || 'application/octet-stream', size: file.size, blob: file }));
      const payload = {
        title: String(form.get('title') || 'محتوى وارد'),
        text: String(form.get('text') || ''),
        url: String(form.get('url') || ''),
        files,
        createdAt: Date.now()
      };
      const segment = new URL(self.registration.scope).pathname.split('/').filter(Boolean)[0] || 'root';
      const dbName = 'universal-share-inbox-' + segment;
      const db = await new Promise((resolve, reject) => {
        const request = indexedDB.open(dbName, 1);
        request.onupgradeneeded = () => {
          if (!request.result.objectStoreNames.contains('items')) request.result.createObjectStore('items', { keyPath: 'id', autoIncrement: true });
        };
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
      await new Promise((resolve, reject) => {
        const request = db.transaction('items', 'readwrite').objectStore('items').add(payload);
        request.onsuccess = resolve;
        request.onerror = () => reject(request.error);
      });
      return Response.redirect(new URL('./?shared=1', self.registration.scope), 303);
    } catch (error) {
      console.error('Universal share target failed:', error);
      return Response.redirect(new URL('./?share-error=1', self.registration.scope), 303);
    }
  })());
});
