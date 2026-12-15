// Firebase Cloud Messaging Service Worker for AM PM NEWS MEDIA
importScripts('https://www.gstatic.com/firebasejs/11.0.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/11.0.0/firebase-messaging-compat.js');

self.addEventListener('push', function (event) {
  if (!event.data) return;
  try {
    const payload = event.data.json();
    const notificationTitle = payload.notification?.title || payload.data?.title || 'AM PM NEWS MEDIA — Breaking News';
    const notificationOptions = {
      body: payload.notification?.body || payload.data?.body || 'Tap to read the latest update.',
      icon: '/pwa-192x192.png',
      badge: '/pwa-192x192.png',
      data: {
        url: payload.data?.articleId ? `/?article=${encodeURIComponent(payload.data.articleId)}` : '/',
      },
      tag: payload.data?.articleId || 'ampm-breaking-news',
      renotify: true,
    };
    event.waitUntil(self.registration.showNotification(notificationTitle, notificationOptions));
  } catch (e) {
    const text = event.data.text();
    event.waitUntil(
      self.registration.showNotification('AM PM NEWS MEDIA', {
        body: text,
        icon: '/pwa-192x192.png',
      })
    );
  }
});

self.addEventListener('notificationclick', function (event) {
  event.notification.close();
  const targetUrl = (event.notification.data && event.notification.data.url) || '/';
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (clientList) {
      for (const client of clientList) {
        if ('focus' in client) {
          client.navigate(targetUrl);
          return client.focus();
        }
      }
      if (clients.openWindow) {
        return clients.openWindow(targetUrl);
      }
    })
  );
});
