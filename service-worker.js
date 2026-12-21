const CACHE_NAME = 'gajiku-cache-v1';
const ASSETS_TO_CACHE = [
'./',
'./index.html',
'./style.css',
'./app.js',
'./manifest.json',
'./icon.png'
];
// Pasang Service Worker & simpan fail teras ke cache
self.addEventListener('install', (event) => {
event.waitUntil(
caches.open(CACHE_NAME).then((cache) => {
return cache.addAll(ASSETS_TO_CACHE).catch((err) => {
console.warn('Sebahagian fail tidak dapat di-cache semasa install:', err);
});
})
);
self.skipWaiting();
});
// Bersihkan cache versi lama apabila diaktifkan
self.addEventListener('activate', (event) => {
event.waitUntil(
caches.keys().then((cacheNames) => {
return Promise.all(
cacheNames
.filter((name) => name !== CACHE_NAME)
.map((name) => caches.delete(name))
);
})
);
self.clients.claim();
});
// Strategi Cache First dengan fallback ke rangkaian
self.addEventListener('fetch', (event) => {
if (event.request.method !== 'GET') return;
event.respondWith(
caches.match(event.request).then((cachedResponse) => {
if (cachedResponse) {
return cachedResponse;
}
return fetch(event.request)
.then((networkResponse) => {
if (!networkResponse || networkResponse.status !== 200 || !event.request.url.startsWith(self.location.origin)) {
return networkResponse;
}
const responseClone = networkResponse.clone();
caches.open(CACHE_NAME).then((cache) => {
cache.put(event.request, responseClone);
});
return networkResponse;
})
.catch(() => caches.match('./index.html'));
})
);
});
