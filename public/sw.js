const CACHE_NAME = 'e-koperasi-cache-v49';
const appUrl = path => new URL(path, self.registration.scope).href;

const STATIC_ASSETS = [
  appUrl(''),
  appUrl('index.html'),
  appUrl('manifest.json'),
  appUrl('icons/e-koperasi-mark.svg'),
  appUrl('icon-192.png'),
  appUrl('icon-512.png'),
  appUrl('icon-192-maskable.png'),
  appUrl('icon-512-maskable.png'),
  appUrl('apple-touch-icon.png')
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(STATIC_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', event => {
  const req = event.request;
  const url = new URL(req.url);

  if (url.hostname.includes('firestore.googleapis.com')) {
    return event.respondWith(fetch(req));
  }

  if (req.mode === 'navigate') {
    return event.respondWith(
      fetch(req).catch(() => caches.match(appUrl('index.html')))
    );
  }

  event.respondWith(
    caches.match(req).then(cacheRes => {
      return (
        cacheRes ||
        fetch(req)
          .then(networkRes => {
            if (networkRes.ok || networkRes.type === 'opaque') {
              caches.open(CACHE_NAME).then(cache => cache.put(req, networkRes.clone()));
            }
            return networkRes;
          })
          .catch(() => {
            if (req.destination === 'image') {
              return caches.match(appUrl('icons/e-koperasi-mark.svg')) || caches.match(appUrl('icon-192.png'));
            }
          })
      );
    })
  );
});

self.addEventListener('message', event => {
  if (event.data?.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});
