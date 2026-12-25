// Studio Manager notifications (Paperless Studio). This file only shows notifications and opens the order when one
// is tapped. It does not store pages or change how the website loads (there is no "fetch" handler).
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = { body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.title || 'Paperless Studio', {
    body: d.body || 'Something new in Studio Manager.',
    tag: d.tag || undefined,
    renotify: !!d.tag,
    icon: '/admin-icon-192.png',
    badge: '/admin-icon-192.png',
    data: { url: d.url || '/admin' },
  }));
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const path = (e.notification.data && e.notification.data.url) || '/admin';
  const url = new URL(path.startsWith('/admin') ? path : '/admin', self.location.origin).href;
  e.waitUntil((async () => {
    const open = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of open) {
      if (new URL(c.url).pathname.startsWith('/admin')) {
        await c.focus();
        if ('navigate' in c) await c.navigate(url).catch(() => {});
        return;
      }
    }
    await self.clients.openWindow(url);
  })());
});

// The phone sometimes renews its notification address: save the new one (the admin session cookie goes with it).
self.addEventListener('pushsubscriptionchange', (e) => {
  e.waitUntil((async () => {
    const r = await fetch('/api/admin/push', { credentials: 'same-origin' });
    if (!r.ok) return;
    const { publicKey } = await r.json();
    const key = Uint8Array.from(atob(publicKey.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((publicKey.length + 3) % 4)), (c) => c.charCodeAt(0));
    const sub = await self.registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
    await fetch('/api/admin/push/subscribe', { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...sub.toJSON(), label: 'renewed' }) });
  })());
});
