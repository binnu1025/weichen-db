const CACHE_NAME = 'weichen-db-v3.7.2';
const APP_SHELL = [
  './',
  './index.html',
  './config.js',
  './manifest.json',
  './css/style.css',
  './js/db.js',
  './js/demo-data.js',
  './js/api.js',
  './js/share.js',
  './js/viewer.js',
  './js/audio-player.js',
  './js/app.js',
  './icons/icon-192.png',
  './icons/icon-512.png'
];

// 外部靜態函式庫（PDF.js），快取起來確保離線也能開啟 PDF
const EXTERNAL_ASSETS = [
  'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      await cache.addAll(APP_SHELL);
      // 外部資源若離線安裝失敗不阻擋主程式安裝
      await Promise.allSettled(
        EXTERNAL_ASSETS.map((url) =>
          fetch(url, { mode: 'cors' })
            .then((res) => (res.ok ? cache.put(url, res) : null))
            .catch(() => null)
        )
      );
    }).then(() => self.skipWaiting())
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  // Google Apps Script API 與 Google 登入腳本不走快取
  if (
    url.hostname.includes('script.google.com') ||
    url.hostname.includes('script.googleusercontent.com') ||
    url.hostname.includes('accounts.google.com')
  ) {
    return;
  }

  // 頁面導覽（含 ?share=...）優先連網，離線時回傳 index.html
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const clone = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put('./index.html', clone));
          }
          return res;
        })
        .catch(() => caches.match('./index.html', { ignoreSearch: true }))
    );
    return;
  }

  // 同源靜態資源：網路優先（有網路永遠抓最新版，離線時自動忽略 ?v= 版本參數退回快取）；PDF.js 快取優先
  const isSameOrigin = url.origin === self.location.origin;
  const isPdfJs = url.hostname.includes('cdnjs.cloudflare.com') && url.pathname.includes('pdf.js');

  if (isSameOrigin) {
    event.respondWith(
      fetch(req, { cache: 'no-cache' })
        .then((res) => {
          if (res && res.ok) {
            const clone = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(req, clone));
          }
          return res;
        })
        .catch(() => caches.match(req, { ignoreSearch: true }))
    );
    return;
  }

  if (isPdfJs) {
    event.respondWith(
      caches.match(req).then((cached) => {
        if (cached) return cached;
        return fetch(req).then((res) => {
          if (res && res.ok) {
            const clone = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(req, clone));
          }
          return res;
        });
      })
    );
  }
});
