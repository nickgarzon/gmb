// Saves the full trainer on the device. Change VERSION with each release so that devices get the new files.
const VERSION = 'table-ready-3';
const FILES = ['./', 'index.html', 'css/app.css', 'css/games.css', 'fonts/besley.woff2', 'fonts/hanken.woff2', 'manifest.webmanifest', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png',
  ...['strategy-data', 'core', 'players', 'games', 'bac', 'craps', 'store', 'ui', 'content', 'charts', 'run', 'table', 'blackjack', 'live', 'bac-content', 'bac-table', 'craps-content', 'craps-table', 'app'].map(f => `js/${f}.js`)];
self.addEventListener('install', e => e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('table-ready-') && k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(VERSION).then(c => c.match(e.request, { ignoreSearch: true })).then(hit => hit || fetch(e.request).catch(err => { if (e.request.mode === 'navigate') return caches.match('index.html'); throw err; })));
});
