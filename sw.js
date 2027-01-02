const CACHE_PREFIX = 'chto-gotovim-offline:' + self.registration.scope + ':';
const CACHE = CACHE_PREFIX + 'v8';
const CORE = [
  './food-labels.js', './photo-reference.js', './estimate.js', './inference.js', './photo.js',
  './index.html', './style.css', './catalog.js', './prices.js', './planner.js', './inventory.js', './price-import.js', './basket.js', './cooking.js', './app.js', './app.webmanifest',
  './icon-180.png', './icon-192.png', './icon-512.png',
];
const OPTIONAL = [
  './recipe-photos.jpg', './recipes-a.jpg', './recipes-b.jpg', './daily-a.jpg', './daily-b.jpg',
  './daily-c.jpg', './daily-d.jpg', './daily-e.jpg',
];
const rootUrl = new URL(self.registration.scope);
const shellUrl = new URL('./index.html', rootUrl).href;
// The recognition engine is optional. Never cache user-selected files.
const modelHashes = {
  "ort.wasm.min.mjs": "6ef726f355b791129f7ddf3f62e7877a16b9b777abe87004b8ab306e6b9cf265",
  "food.onnx": "f59ed824b5981c2e3b637db147a574fdffa962827ee03387106988eb43f41bbe",
  "ort-wasm-simd-threaded.wasm": "71aef04959c5c1b6de461b6538e2058e306610034a85aad2742d0c7fd4533fe4",
  "ort-wasm-simd-threaded.mjs": "30dd851d9c00622940500f71ddd2ff8820c5cb65270816080175b958705385a8"
};
const modelAssets = new Map(Object.entries(modelHashes).map(([file,hash])=>[new URL("./model/"+file,rootUrl).href,hash]));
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
  if(modelAssets.has(url.href) && !request.headers?.has('range')) {
    event.respondWith((async()=>{
      const cache=await caches.open(CACHE).catch(()=>null);
      const hit=await cache?.match(url.href).catch(()=>null);
      if(hit)return hit;
      const response=await fetch(request,{cache:"reload"});
      if(response.status===200 && !response.redirected && !/text\/html/i.test(response.headers.get('content-type')||'')){
        const bytes=await response.clone().arrayBuffer();
        const digest=await crypto.subtle.digest('SHA-256',bytes);
        const hex=[...new Uint8Array(digest)].map(b=>b.toString(16).padStart(2,'0')).join('');
        if(hex!==modelAssets.get(url.href))return Response.error();
        const mime=url.href.endsWith('.mjs')?'text/javascript':'application/octet-stream';
        await cache?.put(url.href,new Response(bytes,{headers:{'Content-Type':mime}})).catch(()=>{});
      }
      return response;
    })());
    return;
  }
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
