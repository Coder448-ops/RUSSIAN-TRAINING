/* Raqamlar PWA Service Worker — works at '/' and '/RUSSIAN-TRAINING/' (GitHub Pages) */
const SHELL_CACHE = 'rnt-shell-v3';
const RUNTIME_CACHE = 'rnt-runtime-v3';

function getBasePath() {
  try {
    const p = new URL(self.registration.scope).pathname;
    return p.endsWith('/') ? p : p + '/';
  } catch {
    return '/';
  }
}

const CORE_REL_PATHS = [
  '',
  'index.html',
  'manifest.webmanifest',
  'favicon.svg',
  'apple-touch-icon.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-192.png',
  'icons/icon-maskable-512.png',
];

function extractBundleUrls(html) {
  const urls = new Set();
  const re = /(?:src|href)=["']([^"']*\/assets\/[^"']+)["']/g;
  let match;
  while ((match = re.exec(html)) !== null) {
    urls.add(match[1]);
  }
  return Array.from(urls);
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const base = getBasePath();
      const cache = await caches.open(SHELL_CACHE);
      await cache.addAll(CORE_REL_PATHS.map((p) => base + p));
      try {
        const indexUrl = base + 'index.html';
        const res = await fetch(indexUrl, { cache: 'no-cache' });
        if (res.ok) {
          const html = await res.clone().text();
          await cache.put(indexUrl, res.clone());
          await cache.put(base, res);
          const bundles = extractBundleUrls(html);
          if (bundles.length) {
            await Promise.allSettled(bundles.map((u) => cache.add(u)));
          }
        }
      } catch {
        /* offline during install — core assets already cached */
      }
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((k) => k !== SHELL_CACHE && k !== RUNTIME_CACHE)
          .map((k) => caches.delete(k)),
      );
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

async function buildRangeResponse(rangeHeader, fullResponse) {
  const buf = await fullResponse.arrayBuffer();
  const total = buf.byteLength;
  const m = /^bytes=(\d+)-(\d+)?$/i.exec(rangeHeader.trim());
  if (!m) return fullResponse;
  const start = Number(m[1]);
  const end = m[2] ? Math.min(Number(m[2]), total - 1) : total - 1;
  if (start >= total || start > end) {
    return new Response(null, {
      status: 416,
      headers: { 'Content-Range': `bytes */${total}` },
    });
  }
  const sliced = buf.slice(start, end + 1);
  return new Response(sliced, {
    status: 206,
    statusText: 'Partial Content',
    headers: {
      'Content-Type': fullResponse.headers.get('Content-Type') || 'audio/mpeg',
      'Content-Length': String(sliced.byteLength),
      'Content-Range': `bytes ${start}-${end}/${total}`,
      'Accept-Ranges': 'bytes',
    },
  });
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  const sameOrigin = url.origin === self.location.origin;
  const isGoogleFont =
    url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';

  if (!sameOrigin && !isGoogleFont) return;

  const base = getBasePath();
  const indexUrl = base + 'index.html';

  // 1. SPA navigation: network-first, fallback to cached index.html (offline & GitHub Pages deep links).
  if (request.mode === 'navigate') {
    event.respondWith(
      (async () => {
        try {
          const fresh = await fetch(request);
          if (fresh && fresh.status === 200) {
            const cache = await caches.open(SHELL_CACHE);
            cache.put(indexUrl, fresh.clone());
            return fresh;
          }
          // GitHub Pages returns 404 for client-side routes like /RUSSIAN-TRAINING/learn;
          // serve the cached SPA shell with 200 OK!
          const cache = await caches.open(SHELL_CACHE);
          return (await cache.match(indexUrl)) || (await cache.match(base)) || fresh;
        } catch {
          const cache = await caches.open(SHELL_CACHE);
          return (await cache.match(indexUrl)) || (await cache.match(base)) || Response.error();
        }
      })(),
    );
    return;
  }

  // 2. Audio MP3s: handle Range requests safely for Safari/mobile <audio>, cache full 200 responses.
  if (sameOrigin && url.pathname.startsWith(base + 'audio/')) {
    const rangeHeader = request.headers.get('range');
    if (rangeHeader) {
      event.respondWith(
        (async () => {
          const cache = await caches.open(RUNTIME_CACHE);
          const cached = await cache.match(url.pathname);
          if (cached) {
            return buildRangeResponse(rangeHeader, cached);
          }
          try {
            const net = await fetch(request);
            fetch(url.pathname)
              .then((full) => {
                if (full.ok && full.status === 200) cache.put(url.pathname, full);
              })
              .catch(() => {});
            return net;
          } catch {
            return Response.error();
          }
        })(),
      );
      return;
    }

    event.respondWith(
      (async () => {
        const cache = await caches.open(RUNTIME_CACHE);
        const cached = await cache.match(url.pathname);
        if (cached) return cached;
        const fresh = await fetch(request);
        if (fresh.ok && fresh.status === 200) {
          cache.put(url.pathname, fresh.clone());
        }
        return fresh;
      })(),
    );
    return;
  }

  // 3. Built bundles, icons, manifest, and Google Fonts: cache-first + background refresh.
  event.respondWith(
    (async () => {
      const shell = await caches.open(SHELL_CACHE);
      const fromShell = await shell.match(request);
      if (fromShell) return fromShell;

      const runtime = await caches.open(RUNTIME_CACHE);
      const fromRuntime = await runtime.match(request);
      if (fromRuntime) return fromRuntime;

      try {
        const fresh = await fetch(request);
        if (fresh && fresh.status === 200) {
          runtime.put(request, fresh.clone());
        }
        return fresh;
      } catch {
        return Response.error();
      }
    })(),
  );
});
