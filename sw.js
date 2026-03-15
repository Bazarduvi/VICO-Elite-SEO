// Elite Web SEO DUVI — Service Worker
// Cache name: bump version to force update
const CACHE_NAME = 'elite-seo-v2';

// Files to cache on install (adjust path if repo subfolder)
const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icon.png'
];

// ── INSTALL: pre-cache core assets ──
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(CORE_ASSETS).catch(() => {}))
      .then(() => self.skipWaiting())
  );
});

// ── ACTIVATE: remove old caches ──
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys
          .filter(key => key !== CACHE_NAME)
          .map(key => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

// ── FETCH: cache-first for same-origin, network-first for API calls ──
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);

  // Always go network for API calls (Groq, Gemini, Reddit, etc.)
  const isAPICall = [
    'api.groq.com',
    'generativelanguage.googleapis.com',
    'reddit.com',
    'allorigins.win',
    'coingecko.com',
    'alternative.me',
    'hacker-news.firebaseio.com',
    'stooq.com',
    'firebase'
  ].some(domain => url.hostname.includes(domain));

  if (isAPICall || event.request.method !== 'GET') return;

  // Cache-first for everything else (app shell)
  event.respondWith(
    caches.match(event.request).then(cached => {
      if (cached) return cached;
      return fetch(event.request).then(response => {
        // Only cache valid same-origin responses
        if (
          response.ok &&
          (url.origin === self.location.origin ||
           url.href.startsWith('https://fonts.googleapis.com') ||
           url.href.startsWith('https://fonts.gstatic.com'))
        ) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone));
        }
        return response;
      }).catch(() => cached || new Response('Offline', { status: 503 }));
    })
  );
});

// ── MESSAGE: force update from app ──
self.addEventListener('message', event => {
  if (event.data === 'skipWaiting') self.skipWaiting();
});
