/* Offline-cache för Ordet i örat — bumpa CACHE när något i listan ändras. */
var CACHE = 'kotten-ordetiorat-v4';
var ASSETS = [
  './',
  'index.html',
  'larare.html',
  'app.js',
  'kotten-figur.js',
  'kotten/hej.svg',
  'kotten/vantar.svg',
  'kotten/granskar.svg',
  'kotten/godkand.svg',
  'kotten/jublar.svg',
  'kotten/gillar.svg',
  'kotten/forsok.svg',
  'kotten/sover.svg',
  'sma-ljud.js',
  'manifest.webmanifest',
  'icon-180.png',
  'icon-512.png',
  'delningsbild.png',
  'ljud/lines.js',
  'ljud/rosten.js',
  'ljud/ordetiorat-01.mp3',
  'ljud/ordetiorat-02.mp3',
  'ljud/ordetiorat-03.mp3',
  'ljud/ordetiorat-04.mp3',
  'ljud/ordetiorat-05.mp3',
  'ljud/ordetiorat-06.mp3',
  'ljud/ordetiorat-07.mp3',
  'ljud/ordetiorat-08.mp3',
  'ljud/ordetiorat-09.mp3',
  'ljud/ordetiorat-10.mp3',
  'ljud/ordetiorat-11.mp3',
  'ljud/ordetiorat-12.mp3',
  'ljud/ordetiorat-13.mp3',
  'ljud/ordetiorat-14.mp3',
  'ljud/ordetiorat-15.mp3',
  'ljud/ordetiorat-16.mp3'
];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(ASSETS); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (nycklar) {
    return Promise.all(nycklar.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  /* bara appens egna filer – Skolappars kodsnutt och allt annat utifrån går direkt till nätet */
  if (new URL(e.request.url).origin !== self.location.origin) return;
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then(function (svar) {
      return svar || fetch(e.request).then(function (r) {
        if (r && r.ok && r.type === 'basic') {
          var kopia = r.clone();
          caches.open(CACHE).then(function (c) { c.put(e.request, kopia); });
        }
        return r;
      }).catch(function () { return caches.match('index.html'); });
    })
  );
});
