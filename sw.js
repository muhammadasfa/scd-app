// service worker: ติดตั้งเป็นแอป + รับแจ้งเตือน (Web Push)
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });
self.addEventListener('fetch', function () {});

self.addEventListener('push', function (event) {
  var data = {};
  try { data = event.data ? event.data.json() : {}; }
  catch (e) { data = { title: 'สภานักเรียน', body: event.data ? event.data.text() : '' }; }
  var tasks = [
    self.registration.showNotification(data.title || 'สภานักเรียน', {
      body: data.body || '',
      icon: '/icon-192.png',
      badge: '/favicon.png',
      data: { url: data.url || '/' }
    })
  ];
  if (self.navigator && self.navigator.setAppBadge) {
    tasks.push(self.navigator.setAppBadge(1).catch(function () {}));
  }
  event.waitUntil(Promise.all(tasks));
});

self.addEventListener('notificationclick', function (event) {
  event.notification.close();
  var url = (event.notification.data && event.notification.data.url) || '/';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (list) {
      for (var i = 0; i < list.length; i++) {
        if ('focus' in list[i]) {
          var c = list[i];
          return c.focus().then(function (w) {
            try { if (w && w.navigate) return w.navigate(url); } catch (e) {}
          });
        }
      }
      return self.clients.openWindow(url);
    })
  );
});
