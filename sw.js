// service worker แบบเบา ๆ เพื่อให้ติดตั้งเป็นแอปได้ ไม่เก็บแคชใด ๆ
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });
self.addEventListener('fetch', function () {});
