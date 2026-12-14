// Service worker: statik dosyaları önbelleğe alır (çevrimdışı açılış)
// ve push bildirimlerini karşılar (Aşama 4'te ayrıntılanacak).
import { precacheAndRoute, cleanupOutdatedCaches, createHandlerBoundToURL } from 'workbox-precaching';
import { NavigationRoute, registerRoute } from 'workbox-routing';
import { clientsClaim } from 'workbox-core';

self.skipWaiting();
clientsClaim();
cleanupOutdatedCaches();
precacheAndRoute(self.__WB_MANIFEST);

// Sayfa gezintilerini önbellekteki index.html ile karşıla (tek sayfa uygulama)
registerRoute(new NavigationRoute(createHandlerBoundToURL('/index.html')));

// ---------- Push bildirimleri ----------
self.addEventListener('push', (event) => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch { data = { body: event.data?.text() }; }
  const title = data.title || 'Neon Sahil';
  const options = {
    body: data.body || '',
    icon: '/icons/icon-192.png',
    badge: '/icons/badge-96.png',
    tag: data.tag,
    renotify: !!data.tag,
    data: { url: data.url || '/' },
  };
  event.waitUntil((async () => {
    await self.registration.showNotification(title, options);
    if (typeof data.badge === 'number' && self.navigator?.setAppBadge) {
      try { await self.navigator.setAppBadge(data.badge); } catch { /* desteklenmiyor */ }
    }
  })());
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const target = new URL(event.notification.data?.url || '/', self.location.origin).href;
  event.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of all) {
      if (new URL(c.url).origin === self.location.origin) {
        await c.focus();
        c.postMessage({ type: 'open-url', url: target });
        return;
      }
    }
    await self.clients.openWindow(target);
  })());
});
