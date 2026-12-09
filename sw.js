// Anjuman Madina Arabic School — Royal Sapphire PWA Service Worker (v2)
const CACHE_NAME = 'anjuman-madina-sapphire-v2';

const APP_SHELL_FILES = [
  './',
  './index.html',
  './manifest.json',
  './css/theme.css',
  './css/print.css',
  './js/config.js',
  './js/lang.js',
  './js/storage.js',
  './js/security.js',
  './js/sync.js',
  './js/dashboard.js',
  './js/attendance.js',
  './js/master.js',
  './js/history.js',
  './js/app.js',
  './icons/icon-192.png',
  './icons/icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL_FILES)));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.map((k) => (k !== CACHE_NAME ? caches.delete(k) : null))))
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.hostname.includes('script.google.com') || url.hostname.includes('script.googleusercontent.com')) return;
  const isSame = url.origin === self.location.origin;
  const isCDN = url.hostname.includes('cdn.tailwindcss.com') || url.hostname.includes('fonts.googleapis.com') || url.hostname.includes('fonts.gstatic.com');
  if (!isSame && !isCDN) return;

  event.respondWith(
    fetch(req)
      .then((resp) => {
        if (resp && (resp.status === 200 || resp.type === 'opaque')) {
          const clone = resp.clone();
          caches.open(CACHE_NAME).then((c) => c.put(req, clone));
        }
        return resp;
      })
      .catch(() => caches.match(req))
  );
});
