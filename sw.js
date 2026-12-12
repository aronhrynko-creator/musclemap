// Картинки один раз с сети, дальше с телефона: в зале без интернета всё работает. Код всегда берём свежий, если есть связь.
const C = 'mm-3';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET') return; const put = r => { if (r.ok || r.type === 'opaque') { const c = r.clone(); caches.open(C).then(x => x.put(e.request, c)); } return r; };
  if (u.origin === location.origin && u.pathname.includes('/img/')) e.respondWith(caches.match(e.request).then(h => h || fetch(e.request).then(put)));
  else if (u.origin === location.origin || /fonts\.g|telegram\.org/.test(u.host)) e.respondWith(fetch(e.request).then(put).catch(() => caches.match(e.request, { ignoreSearch: u.origin === location.origin }).then(h => h || Response.error())));
});
