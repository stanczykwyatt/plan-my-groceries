// Keeps the list usable when the store has no signal. Tries the network first, so updates show up right away.
const CACHE = 'plan-my-groceries-12';
const FILES = ['./', 'index.html', 'about.html', 'health.html', 'style.css', 'data/deals.json', 'icon.svg', 'photos/basket.jpg', 'photos/bibimbap.jpg', 'photos/bolognese.jpg', 'photos/bowl.jpg', 'photos/bowl2.jpg', 'photos/burger.jpg', 'photos/burger2.jpg', 'photos/chili.jpg', 'photos/curry.jpg', 'photos/curry2.jpg', 'photos/dumplings.jpg', 'photos/eggs.jpg', 'photos/eggs2.jpg', 'photos/enchiladas.jpg', 'photos/friedrice.jpg', 'photos/friedrice2.jpg', 'photos/gnocchi.jpg', 'photos/hummus.jpg', 'photos/katsu.jpg', 'photos/kungpao.jpg', 'photos/lettucewraps.jpg', 'photos/loadedsweet.jpg', 'photos/mash.jpg', 'photos/melt.jpg', 'photos/mideast.jpg', 'photos/nachos.jpg', 'photos/noodles.jpg', 'photos/noodles2.jpg', 'photos/oatmeal.jpg', 'photos/oatmeal2.jpg', 'photos/orzo.jpg', 'photos/padthai.jpg', 'photos/paella.jpg', 'photos/paella2.jpg', 'photos/pancakes.jpg', 'photos/parfait.jpg', 'photos/pasta.jpg', 'photos/pasta2.jpg', 'photos/pasta3.jpg', 'photos/pasta4.jpg', 'photos/pita.jpg', 'photos/pitasandwich.jpg', 'photos/potato.jpg', 'photos/quesadilla.jpg', 'photos/ramen.jpg', 'photos/ricebowl.jpg', 'photos/salad.jpg', 'photos/salad2.jpg', 'photos/salmon.jpg', 'photos/sandwich.jpg', 'photos/sandwich2.jpg', 'photos/schnitzel.jpg', 'photos/scrambled.jpg', 'photos/shakshuka.jpg', 'photos/soup.jpg', 'photos/soup2.jpg', 'photos/stuffedpeppers.jpg', 'photos/tacos.jpg', 'photos/tacos2.jpg', 'photos/teriyaki.jpg', 'photos/tray.jpg', 'photos/tray2.jpg', 'photos/udon.jpg', 'photos/wrap.jpg', 'photos/wrap2.jpg', 'photos/yogurt.jpg', 'photos/yogurt2.jpg', ...['app', 'planner', 'recipes', 'ingredients', 'format', 'places', 'deals', 'store', 'generator', 'dom', 'photos', 'cook', 'share', 'worker', 'nutrition', 'exports', 'crave'].map(f => `js/${f}.js`)];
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
