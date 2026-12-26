// Trzyma całą grę w telefonie, więc działa bez internetu. Numer wersji wpisuje build.js.
const WERSJA = 'petelka-6ea11a6d42', PLIKI = ['./', 'manifest.webmanifest', 'ikona-192.png', 'ikona-512.png', 'ikona-pelna-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(WERSJA).then(c => c.addAll(PLIKI.map(p => new Request(p, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('petelka-') && n !== WERSJA).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  const szukaj = e.request.mode === 'navigate' ? './' : e.request;
  e.respondWith(caches.open(WERSJA).then(c => c.match(szukaj)).then(r => r || fetch(e.request)));
});
