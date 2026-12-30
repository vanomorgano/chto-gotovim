const CACHE = 'meal-preview-offline-v4';
const ASSETS = [
  './index.html', './style.css', './catalog.js', './prices.js', './app.js', './app.webmanifest',
  './icon-180.png', './icon-192.png', './icon-512.png', './recipe-photos.jpg',
  './recipes-a.jpg', './recipes-b.jpg', './daily-a.jpg', './daily-b.jpg',
  './daily-c.jpg', './daily-d.jpg', './daily-e.jpg',
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(ASSETS)));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys
    .filter(key => key.startsWith('meal-preview-offline-') && key !== CACHE)
    .map(key => caches.delete(key)))));
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || new URL(event.request.url).origin !== self.location.origin) return;
  const shellUrl = new URL('./index.html', self.location).href;
  const knownAsset = ASSETS.some(path => new URL(path, self.location).href === event.request.url);
  if (!knownAsset && event.request.mode !== 'navigate') return;
  event.respondWith(caches.open(CACHE).then(async cache => {
    const cached = await cache.match(event.request.mode === 'navigate' ? shellUrl : event.request);
    return cached || fetch(event.request);
  }));
});
