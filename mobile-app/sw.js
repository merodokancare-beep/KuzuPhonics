// ==============================================================================
// KUZU PHONICS OFFLINE-FIRST SERVICE WORKER (MOD-03)
// Supports Android Chrome/APK & Apple iOS Safari/Capacitor Offline Execution
// Network-First with Offline Cache Fallback (Never serves stale UI when online)
// ==============================================================================

const CACHE_NAME = 'kuzu-phonics-diet-v13.0';
const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './css/styles.css',
  './js/offlineStore.js',
  './js/api.js',
  './js/app.js',
  './js/monitoringUI.js',
  './assets/kuzu_mascot.jpg',
  './assets/calendars/nursery_calendar_2027.jpg',
  './assets/calendars/lkg_calendar_2027.jpg',
  './assets/calendars/ukg_calendar_2027.jpg'
];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS))
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  // Bypass service worker interception for media / video range requests so browser buffers video natively without Cache API 206 errors
  if (event.request.headers.get('range') || event.request.url.includes('/videos/') || event.request.url.endsWith('.mp4') || event.request.url.endsWith('.webm')) {
    return;
  }

  // Always Network-First so latest HTML/JS/CSS and API data are served when online,
  // with automatic Offline Cache Fallback when in remote mountain offline mode.
  event.respondWith(
    fetch(event.request, { cache: 'no-store' })
      .then((response) => {
        if (response && response.status === 200) {
          const cloned = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, cloned));
        }
        return response;
      })
      .catch(() => caches.match(event.request))
  );
});
