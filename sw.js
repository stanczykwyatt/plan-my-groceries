// Keeps the list usable when the store has no signal. Tries the network first, so updates show up right away.
const CACHE = 'plan-my-groceries-1';
const FILES = ['./', 'index.html', 'about.html', 'style.css', 'icon.svg', 'fonts/archivo.woff2', 'photos/basket.jpg', 'photos/bowl.jpg', 'photos/burger.jpg', 'photos/chili.jpg', 'photos/curry.jpg', 'photos/eggs.jpg', 'photos/friedrice.jpg', 'photos/noodles.jpg', 'photos/oatmeal.jpg', 'photos/pancakes.jpg', 'photos/pasta.jpg', 'photos/potato.jpg', 'photos/quesadilla.jpg', 'photos/salad.jpg', 'photos/salmon.jpg', 'photos/sandwich.jpg', 'photos/soup.jpg', 'photos/tacos.jpg', 'photos/tray.jpg', 'photos/wrap.jpg', 'photos/yogurt.jpg', ...['app', 'planner', 'recipes', 'ingredients', 'format', 'area', 'store', 'generator', 'dom'].map(f => `js/${f}.js`)];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('plan-my-groceries-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const saved = await caches.match(e.request, { ignoreSearch: true });
    const fresh = fetch(e.request).then(async r => {
      if (r.ok) await (await caches.open(CACHE)).put(e.request, r.clone());
      return r;
    });
    if (!saved) return fresh;
    e.waitUntil(fresh.catch(() => {}));
    // One bar of signal is worse than none, so stop waiting after two seconds.
    return Promise.race([fresh, new Promise(ok => setTimeout(ok, 2000, saved))]).catch(() => saved);
  })());
});
