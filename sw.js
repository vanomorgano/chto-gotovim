const CACHE_PREFIX = 'chto-gotovim-offline:' + self.registration.scope + ':';
const CACHE = CACHE_PREFIX + 'v7';
const CORE = [
  './index.html', './style.css', './catalog.js', './prices.js', './planner.js', './inventory.js', './price-import.js', './basket.js', './cooking.js', './app.js', './app.webmanifest',
  './icon-180.png', './icon-192.png', './icon-512.png',
];
const OPTIONAL = [
  './recipe-photos.jpg', './recipes-a.jpg', './recipes-b.jpg', './daily-a.jpg', './daily-b.jpg',
  './daily-c.jpg', './daily-d.jpg', './daily-e.jpg',
];
const rootUrl = new URL(self.registration.scope);
const shellUrl = new URL('./index.html', rootUrl).href;
const assetByPath = new Map([...CORE, ...OPTIONAL].map(path => {
  const url = new URL(path, rootUrl);
  return [url.pathname, url.href];
}));

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(CORE.map(path => new Request(new URL(path, rootUrl), {cache:'reload'})));
    await Promise.allSettled(OPTIONAL.map(path => cache.add(path)));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys
      .filter(key => (key.startsWith(CACHE_PREFIX) && key !== CACHE) || key === 'meal-preview-offline-v4')
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== rootUrl.origin) return;
  const navigation = request.mode === 'navigate';
  const isShell = url.pathname === rootUrl.pathname || url.pathname === new URL(shellUrl).pathname;
  const cacheKey = navigation ? (isShell ? shellUrl : null) : assetByPath.get(url.pathname);
  if (!cacheKey) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE).catch(() => null);
    let response;
    try {
      response = await fetch(request, {cache: CORE.some(path => new URL(path, rootUrl).href === cacheKey) ? 'reload' : 'no-cache'});
      if (response.ok) {
        if (cache) await cache.put(cacheKey, response.clone()).catch(() => {});
        return response;
      }
    } catch { /* Offline: fall back to the last successfully cached response. */ }
    const cached = cache ? await cache.match(cacheKey).catch(() => null) : null;
    return cached || response || (navigation
      ? new Response('Нет сети, и приложение ещё не сохранено для автономного режима.', {
        status: 503, headers: {'Content-Type': 'text/plain; charset=utf-8'}
      })
      : Response.error());
  })());
});
