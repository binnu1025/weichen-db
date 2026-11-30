/**
 * IndexedDB 離線資料庫引擎
 * 負責儲存：
 * - items: 所有資料庫文字、產品、故事與連結
 * - files: 已離線下載的圖片 / PDF 二進位檔 (Blob)
 * - meta: 同步時間、我的最愛、本機設定
 */
(function () {
  const DB_NAME = 'WeiChenDB';
  const DB_VERSION = 1;
  let dbPromise = null;

  function openDB() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains('items')) {
          db.createObjectStore('items', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('files')) {
          db.createObjectStore('files', { keyPath: 'key' });
        }
        if (!db.objectStoreNames.contains('meta')) {
          db.createObjectStore('meta', { keyPath: 'key' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    return dbPromise;
  }

  async function withStore(storeName, mode, fn) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, mode);
      const store = tx.objectStore(storeName);
      const req = fn(store);
      tx.oncomplete = () => resolve(req ? req.result : undefined);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  }

  // ===== 資料項目 (Items) =====

  async function getAllItems() {
    return (await withStore('items', 'readonly', (s) => s.getAll())) || [];
  }

  async function replaceAllItems(items) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('items', 'readwrite');
      const store = tx.objectStore('items');
      store.clear();
      (items || []).forEach((item) => store.put(item));
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  async function putItem(item) {
    return withStore('items', 'readwrite', (s) => s.put(item));
  }

  async function deleteItem(id) {
    return withStore('items', 'readwrite', (s) => s.delete(id));
  }

  // ===== 離線檔案快取 (Files: Blob) =====

  function normalizeFileKey(urlOrId) {
    const s = String(urlOrId || '').trim();
    if (!s) return '';
    if (s.startsWith('demo://')) return s;
    const patterns = [
      /\/file\/d\/([a-zA-Z0-9_-]{20,})/,
      /[?&]id=([a-zA-Z0-9_-]{20,})/,
      /\/d\/([a-zA-Z0-9_-]{20,})/
    ];
    for (const p of patterns) {
      const m = s.match(p);
      if (m && m[1]) return 'gdrive:' + m[1];
    }
    if (/^[a-zA-Z0-9_-]{20,}$/.test(s)) return 'gdrive:' + s;
    return s;
  }

  async function saveFile(urlOrId, blob, fileName, mimeType) {
    const key = normalizeFileKey(urlOrId);
    if (!key) return;
    const record = {
      key,
      blob,
      fileName: fileName || 'file',
      mimeType: mimeType || blob.type || 'application/octet-stream',
      size: blob.size || 0,
      savedAt: Date.now()
    };
    return withStore('files', 'readwrite', (s) => s.put(record));
  }

  async function getFile(urlOrId) {
    const key = normalizeFileKey(urlOrId);
    if (!key) return null;
    return (await withStore('files', 'readonly', (s) => s.get(key))) || null;
  }

  async function getAllFileKeys() {
    return (await withStore('files', 'readonly', (s) => s.getAllKeys())) || [];
  }

  async function getStorageStats() {
    const files = (await withStore('files', 'readonly', (s) => s.getAll())) || [];
    const totalBytes = files.reduce((sum, f) => sum + (f.size || 0), 0);
    return {
      fileCount: files.length,
      totalBytes
    };
  }

  async function clearAllFiles() {
    return withStore('files', 'readwrite', (s) => s.clear());
  }

  // ===== Meta (同步時間、我的最愛) =====

  async function getMeta(key, defaultValue = null) {
    const rec = await withStore('meta', 'readonly', (s) => s.get(key));
    return rec ? rec.value : defaultValue;
  }

  async function setMeta(key, value) {
    return withStore('meta', 'readwrite', (s) => s.put({ key, value }));
  }

  window.OfflineDB = {
    getAllItems,
    replaceAllItems,
    putItem,
    deleteItem,
    normalizeFileKey,
    saveFile,
    getFile,
    getAllFileKeys,
    getStorageStats,
    clearAllFiles,
    getMeta,
    setMeta
  };
})();
