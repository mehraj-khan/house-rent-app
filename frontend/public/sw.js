self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (event) => {
  const { request } = event;

  // صرف GET ریکوئسٹس ہینڈل کریں (POST/PUT/DELETE کو نہ چھیڑیں)
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // بیک اینڈ APIs، بیرونی لنکس (Cloudinary/Maps) اور Vite dev فائلز کو بالکل نہ روکیں
  if (
    url.origin !== self.location.origin ||
    url.pathname.startsWith('/api') ||
    url.pathname.startsWith('/@') ||
    url.pathname.startsWith('/src/') ||
    url.pathname.startsWith('/node_modules/')
  ) {
    return;
  }

  event.respondWith(
    fetch(request).catch(async () => {
      const cached = await caches.match(request);
      if (cached) return cached;
      return new Response('Offline - Please check your internet connection.', {
        status: 503,
        headers: { 'Content-Type': 'text/plain' },
      });
    })
  );
});