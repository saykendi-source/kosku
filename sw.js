/* KosKu — service worker: tampilan aplikasi tetap bisa dibuka tanpa sinyal. Data dari Google Sheet tidak di-cache di sini. */
const VERSI = 'kosku-v1.0.0';
const SHELL = ['./', 'index.html', 'css/app.css', 'js/core.js', 'js/demo.js', 'js/store.js', 'js/app.js', 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSI).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSI).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.hostname.endsWith('script.google.com') || url.hostname.endsWith('googleusercontent.com')) return;
  if (url.origin === location.origin) {
    // file aplikasi: ambil versi terbaru bila online, pakai cache bila offline
    e.respondWith(fetch(e.request).then((res) => { const copy = res.clone(); caches.open(VERSI).then((c) => c.put(e.request, copy)); return res; }).catch(() => caches.match(e.request).then((r) => r || caches.match('index.html'))));
  } else if (url.hostname.includes('fonts.g')) {
    e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request).then((res) => { const copy = res.clone(); caches.open(VERSI).then((c) => c.put(e.request, copy)); return res; })));
  }
});
