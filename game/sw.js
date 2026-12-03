/* Pin Crash 서비스 워커: 앱 설치용. 화면(HTML)은 항상 네트워크에서 새로 받고(업데이트 확인과 충돌 없음),
   오프라인일 때만 마지막으로 받은 화면을 보여줘요. 다른 요청은 건드리지 않아요. */
const CACHE = 'pincrash-shell-v1';
self.addEventListener('install', e => { self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(self.clients.claim()); });
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.mode !== 'navigate' || req.method !== 'GET') return;
  e.respondWith((async () => {
    try {
      const res = await fetch(req, { cache: 'no-store' });
      if (res && res.ok) { const c = await caches.open(CACHE); c.put('/', res.clone()); }
      return res;
    } catch (err) {
      const c = await caches.open(CACHE); const hit = await c.match('/');
      return hit || new Response('<meta charset="utf-8"><p style="font-family:sans-serif;padding:24px">오프라인이에요. 인터넷에 연결한 뒤 다시 열어 주세요.</p>', { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
    }
  })());
});
