/* Tiempos: cache isolated by application scope and release.
   A new release waits until the learner confirms the update. */
const PREFIX = 'tiempos-' + encodeURIComponent(self.registration.scope) + '-';
const V = PREFIX + 'v3.14.6-fluid-navigation-back-popup-training';
const FILES = ['./', 'index.html', 'vocabulary-extra.js', 'verbs-extra.js', 'manifest.webmanifest', 'icon.svg', 'logo.svg', 'icon-192.png', 'icon-512.png', 'icon-180.png', 'icon-maskable-512.png'];
const URLS = new Set(FILES.map(f => new URL(f, self.registration.scope).href));

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(V)
      .then(cache => cache.addAll(FILES.map(file => new Request(new URL(file, self.registration.scope), { cache: 'reload' }))))
  );
});

self.addEventListener('message', event => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    event.waitUntil(self.skipWaiting());
  }
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key.startsWith(PREFIX) && key !== V).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== location.origin || !url.href.startsWith(self.registration.scope)) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      caches.open(V).then(async cache => {
        const indexUrl = new URL('index.html', self.registration.scope).href;
        const cached = await cache.match(indexUrl);
        if (cached) return cached;
        const response = await fetch(request);
        if (response.ok) await cache.put(indexUrl, response.clone());
        return response;
      }).catch(() => Response.error())
    );
    return;
  }

  url.search = '';
  url.hash = '';
  if (!URLS.has(url.href)) return;
  event.respondWith(caches.open(V).then(async cache => (await cache.match(url.href)) || fetch(request)));
});
