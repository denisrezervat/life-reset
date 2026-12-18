// Network-first: online primești mereu ultima versiune, offline merge din cache.
const VERSION = 'lr-v10';
const FILES = ['./', 'index.html', 'css/style.css', 'js/app.js', 'js/logic.js', 'js/content.js', 'js/sounds.js', 'js/tools.js', 'js/workout.js', 'js/rpg.js', 'js/music.js',
  'manifest.webmanifest', 'icons/icon.svg', 'fonts/rajdhani-500.woff2', 'fonts/rajdhani-500-ext.woff2', 'fonts/rajdhani-700.woff2', 'fonts/rajdhani-700-ext.woff2', 'icons/icon-192.png', 'icons/icon-512.png'];

self.addEventListener('install', (e) => e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(
  caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(fetch(e.request).then((r) => {
    if (r.ok && new URL(e.request.url).origin === location.origin) { const c = r.clone(); caches.open(VERSION).then((x) => x.put(e.request, c)); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
