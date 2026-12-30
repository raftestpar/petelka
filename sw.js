// Trzyma całą grę w telefonie, więc działa bez internetu. Numer wersji wpisuje build.js.
const WERSJA = 'mythjong-ce7cae12f1', PLIKI = ['./', 'manifest.webmanifest', 'manifest-en.webmanifest', 'ikona-192.png', 'ikona-512.png', 'ikona-pelna-512.png', 'u1.mp3', 'u2.mp3', 'u3.mp3', 'u4.mp3', 'u5.mp3', 'u6.mp3', 'b1.mp3', 'b2.mp3'];
self.addEventListener('install', e => e.waitUntil(caches.open(WERSJA).then(c => c.addAll(PLIKI.map(p => new Request(p, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil((async () => {
  const stare = (await caches.keys()).filter(n => /^(petelka|mythjong)-/.test(n) && n !== WERSJA);
  await Promise.all(stare.map(n => caches.delete(n))); await self.clients.claim();
  // Otwarta gra odświeża się sama (dodatek.html), a wersje sprzed tej zmiany trzeba odświeżyć stąd. Postęp jest już zapisany.
  if (stare.length) for (const c of await self.clients.matchAll({ type: 'window' })) c.navigate(c.url).catch(() => {});
})()));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  const szukaj = e.request.mode === 'navigate' ? './' : e.request;
  e.respondWith(caches.open(WERSJA).then(c => c.match(szukaj)).then(r => r || fetch(e.request)));
});
