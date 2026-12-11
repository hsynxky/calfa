// Calfa paneli: kabuk dosyalarını önbellekte tutar, veriler her zaman ağdan gelir.
const V = 'calfa-v2';
const SHELL = ['/panel.html', '/assets/dash.css', '/assets/panel.css', '/assets/panel.js', '/assets/config.js', '/assets/favicon.svg'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(V).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== V).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return; // Supabase ve diğer istekler önbelleğe girmez
  e.respondWith(fetch(e.request).then((r) => { if (r.ok && SHELL.includes(u.pathname)) { const cp = r.clone(); caches.open(V).then((c) => c.put(u.pathname, cp)); } return r; }).catch(() => caches.match(u.pathname)));
});
