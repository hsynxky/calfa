// Calfa paneli: kabuk dosyalarını önbellekte tutar, veriler her zaman ağdan gelir.
const V = 'calfa-v4';
const SHELL = ['/panel.html', '/assets/dash.css', '/assets/panel.css', '/assets/panel.js', '/assets/order-excel.js', '/assets/weekly-business-report.js', '/assets/panel-weekly-business.js', '/assets/config.js', '/assets/favicon.svg'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(V).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== V).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return; // Supabase ve diğer istekler önbelleğe girmez
  e.respondWith(fetch(e.request).then((r) => { if (r.ok && SHELL.includes(u.pathname)) { const cp = r.clone(); caches.open(V).then((c) => c.put(u.pathname, cp)); } return r; }).catch(() => caches.match(u.pathname)));
});

// Anlık bildirim: Calfa sunucusu 5 dakikada bir yeni soru ve uyarıları gönderir.
self.addEventListener('push', (e) => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (_) { d = { body: e.data && e.data.text() }; }
  e.waitUntil(self.registration.showNotification(d.title || 'Calfa', { body: d.body || '', tag: d.tag || 'calfa', renotify: !!d.tag, icon: '/assets/app-icon-192.png', badge: '/assets/app-icon-192.png', data: { url: d.url || '/panel.html' } }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || '/panel.html', self.location.origin).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((cs) => {
    const c = cs.find((x) => new URL(x.url).pathname === '/panel.html');
    if (c) { c.navigate(url).catch(() => {}); return c.focus(); }
    return self.clients.openWindow(url);
  }));
});
