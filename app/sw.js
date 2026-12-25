/* 엘뮤 캠프 시간표 앱 · 앱 화면 파일만 맡아요 (이 폴더 밖과 서버 요청은 건드리지 않아요). */
const CACHE = 'elmu-camp-app-v2';
const SHELL = ['./', 'index.html', 'admin.html', 'app.js', 'logo.png', 'manifest.webmanifest', 'admin.webmanifest', 'icons/icon-192.png', 'icons/admin-icon-192.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('elmu-camp-app-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || !u.pathname.startsWith(new URL('./', location.href).pathname) || /version\.json$/.test(u.pathname)) return;
  // 새 버전이 바로 보이게 먼저 인터넷에서 받고, 안 되면 저장해 둔 화면을 보여 줘요.
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match(/admin\.html$/.test(u.pathname) ? 'admin.html' : 'index.html'))));
});
