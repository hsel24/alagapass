/* global VERSION, FILES */
// scripts/build-web-shell.cjs supplies the version and SHA-256 integrity map.
const prefix = 'alagapass-shell-';
const name = prefix + VERSION;

self.addEventListener('install', event => {
  // One atomic batch. A missing file, redirect or mismatched build fails installation.
  const requests = Object.entries(FILES).map(([path, integrity]) => new Request(
    new URL(path, self.location.origin), {
      credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-cache', redirect: 'error', integrity,
    },
  ));
  event.waitUntil(caches.open(name).then(cache => cache.addAll(requests)));
});

// Let open tabs finish on their original build before retiring its files.
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith(prefix) && key !== name).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

async function navigate(request) {
  try {
    return await fetch(request);
  } catch {
    return await caches.match('/', { cacheName: name }) || new Response(
      'AlagaPass is offline. Reconnect and reload to restore the app.', {
        status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' },
      },
    );
  }
}

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || request.headers.has('authorization') ||
      request.headers.has('apikey') || request.headers.has('range')) return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Navigation responses and their query strings are never written to Cache Storage.
  if (request.mode === 'navigate') {
    if (/^\/(?:index\.html|login|radar|pet\/[\w-]+|record\/new)?\/?$/.test(url.pathname)) {
      event.respondWith(navigate(request));
    }
    return;
  }
  if (url.search || url.pathname === '/' || !Object.hasOwn(FILES, url.pathname)) return;
  event.respondWith(caches.match(url.pathname, { cacheName: name }).then(hit => hit || fetch(request)));
});
