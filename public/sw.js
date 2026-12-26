/* Runs in the background of the phone or computer. A notification arrives empty, and this asks the website what it says. */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('push', e => e.waitUntil((async () => {
  let news = []; try { const r = await fetch('/api/news', { credentials: 'same-origin' }); if (r.ok) news = await r.json(); } catch { /* offline: say something general */ }
  if (!news.length) news = [{ title: 'LiveSkill', body: 'Έχεις κάτι νέο. / You have something new.', url: '/app' }];
  for (const n of news) await self.registration.showNotification(n.title, { body: n.body, icon: '/img/icon-192.png', badge: '/img/badge-96.png', tag: n.id ? `n${n.id}` : 'news', data: { url: n.url } });
})()));
self.addEventListener('notificationclick', e => { e.notification.close(); const url = new URL(e.notification.data?.url || '/app', self.location.origin).href; e.waitUntil((async () => { const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true }); for (const w of all) if ('focus' in w) { await w.focus(); if ('navigate' in w) return w.navigate(url); } return self.clients.openWindow(url); })()); });
