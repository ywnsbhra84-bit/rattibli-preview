/* رتّبلي — Service Worker: Network-First for live auto-updates + Offline Cache fallback */
const CACHE_NAME = 'rattibli-cache-v2.4.0';

self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('rattibli-cache-') && k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  let url;
  try { url = new URL(req.url); } catch (e) { return; }
  // Only cache same-origin static/app assets (never intercept Supabase API or external links)
  if (url.origin !== self.location.origin) return;
  if (/\.mp4$/i.test(url.pathname)) return;

  const isStatic = /\/(fonts|lib|img|samples)\//.test(url.pathname);
  if (isStatic) {
    event.respondWith(
      caches.match(req).then((cached) => {
        if (cached) return cached;
        return fetch(req).then((res) => {
          if (res && res.ok) {
            const cp = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(req, cp)).catch(() => {});
          }
          return res;
        });
      })
    );
    return;
  }

  // Network-First for HTML / JS / CSS / JSON so every push updates automatically & immediately
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.ok) {
          const cp = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(req, cp)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(req))
  );
});
