// Offline support. VERSION and FILES are filled in by tools/build.mjs; run it after changing anything in docs/app/.
const VERSION = 'fccb115ca7b0';
const FILES = ["./","fonts/GeistVF.woff","icons/icon-192.png","icons/icon-512.png","index.html","js/agent.js","js/app.js","js/background.js","js/classifier.js","js/content.js","js/db.js","js/engine.js","js/express.js","js/lesson.js","js/model.js","js/neural.js","js/pages.js","js/recorder-worklet.js","js/seed.js","js/speak.js","js/ui.js","js/voice.js","manifest.webmanifest","styles.css","theme.js"];
const CACHE = `samvaad-${VERSION}`;

self.addEventListener('install', e => e.waitUntil(
  caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('samvaad-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url), scope = new URL(self.registration.scope);
  if (e.request.method !== 'GET' || url.origin !== location.origin || !url.pathname.startsWith(scope.pathname)) return;
  const key = e.request.mode === 'navigate' ? './' : e.request;
  e.respondWith(caches.open(CACHE).then(c => c.match(key, { ignoreSearch: true })).then(hit => hit ?? fetch(e.request)));
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL(e.notification.data ?? './', self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then(async ws => { const w = ws[0]; if (!w) return self.clients.openWindow(url); await w.navigate(url); return w.focus(); }));
});
