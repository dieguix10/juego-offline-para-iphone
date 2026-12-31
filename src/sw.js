// Guarda el juego entero en el móvil: responde desde la copia local y busca versiones nuevas por detrás.
const C = 'ares-VERSION', X = 'arestex-FOTOS', F = ['./', './index.html', './manifest.webmanifest', './icon-180.png', './icon-192.png', './icon-512.png'], T = [/*TEX*/];
const put = (n, L, o) => caches.open(n).then(c => Promise.all(L.map(f => (o ? Promise.resolve() : c.match(f)).then(r => r || c.add(new Request(f, { cache: o || 'default' }))))));
self.addEventListener('install', e => e.waitUntil(Promise.all([put(C, F, 'reload'), put(X, T)]).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => /^ares(tex)?-/.test(x) && x !== C && x !== X).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => { if (e.request.method !== 'GET') return; e.respondWith((async () => { const o = { ignoreSearch: true }, c = await caches.open(C), t = await caches.open(X); return await c.match(e.request, o) || await t.match(e.request, o) || (e.request.mode === 'navigate' && await c.match('./index.html')) || fetch(e.request); })()); });
