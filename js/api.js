/**
 * 雲端 API 串接與離線檔案代理層
 * - 自動判斷「正式模式 (Google Apps Script)」或「離線示範模式 (Demo Mode)」
 * - 圖片與 PDF 讀取一律優先查 IndexedDB，未快取時才連網下載並自動存入離線空間
 */
(function () {
  const SESSION_KEY = 'weichen_session_v1';

  function isDemoMode() {
    return !(window.APP_CONFIG && window.APP_CONFIG.GAS_API_URL && window.APP_CONFIG.GAS_API_URL.trim());
  }

  function getSession() {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (parsed.exp && Date.now() > parsed.exp) {
        localStorage.removeItem(SESSION_KEY);
        return null;
      }
      return parsed;
    } catch {
      return null;
    }
  }

  function saveSession(session) {
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  }

  function clearSession() {
    localStorage.removeItem(SESSION_KEY);
  }

  function extractDriveId(input) {
    const s = String(input || '').trim();
    if (!s || s.startsWith('demo://')) return '';
    if (/^[a-zA-Z0-9_-]{20,}$/.test(s)) return s;
    const patterns = [
      /\/file\/d\/([a-zA-Z0-9_-]{20,})/,
      /[?&]id=([a-zA-Z0-9_-]{20,})/,
      /\/d\/([a-zA-Z0-9_-]{20,})/
    ];
    for (const p of patterns) {
      const m = s.match(p);
      if (m && m[1]) return m[1];
    }
    return '';
  }

  function base64ToBlob(base64, mimeType) {
    const binStr = atob(base64);
    const len = binStr.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = binStr.charCodeAt(i);
    }
    return new Blob([bytes], { type: mimeType || 'application/octet-stream' });
  }

  function blobToBase64(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const result = String(reader.result || '');
        const idx = result.indexOf(',');
        resolve(idx >= 0 ? result.slice(idx + 1) : result);
      };
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(blob);
    });
  }

  async function postGAS(payload) {
    const url = window.APP_CONFIG.GAS_API_URL.trim();
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload),
      redirect: 'follow'
    });
    if (!res.ok) {
      throw new Error('伺服器連線失敗 (HTTP ' + res.status + ')');
    }
    const data = await res.json();
    if (!data.ok) {
      const err = new Error(data.error || '操作失敗');
      err.code = data.code || '';
      throw err;
    }
    return data;
  }

  // 改用 fetch（避免 XHR upload.onprogress 觸發 GAS 不支援的 CORS OPTIONS 預檢）並搭配平滑進度回報
  async function postGASWithProgress(payload, onProgress) {
    let pct = 12;
    let timer = null;
    if (typeof onProgress === 'function') {
      onProgress(pct, 'uploading');
      timer = setInterval(() => {
        if (pct < 86) {
          pct = Math.min(86, pct + Math.max(2, Math.round((88 - pct) * 0.18)));
          onProgress(pct, pct >= 75 ? 'processing' : 'uploading');
        }
      }, 350);
    }
    try {
      const data = await postGAS(payload);
      if (typeof onProgress === 'function') onProgress(100, 'done');
      return data;
    } finally {
      if (timer) clearInterval(timer);
    }
  }

  // ===== 登入認證 =====

  async function loginWithGoogle(idToken) {
    if (isDemoMode()) {
      const session = {
        token: 'demo_admin_token',
        role: 'admin',
        isOwner: true,
        email: 'demo-admin@gmail.com',
        name: '緯宸（示範擁有者）',
        exp: Date.now() + 365 * 24 * 60 * 60 * 1000
      };
      saveSession(session);
      return session;
    }
    const data = await postGAS({ action: 'authGoogle', idToken });
    const session = {
      token: data.token,
      role: data.role,
      isOwner: Boolean(data.isOwner),
      email: data.email,
      name: data.name,
      picture: data.picture || '',
      exp: data.exp
    };
    saveSession(session);
    return session;
  }

  async function refreshSessionInfo() {
    const session = getSession();
    if (!session || isDemoMode() || !navigator.onLine) return session;
    try {
      const data = await postGAS({ action: 'verifySession', token: session.token });
      const updated = {
        ...session,
        role: data.role || session.role,
        isOwner: Boolean(data.isOwner),
        email: data.email || session.email || '',
        name: data.name || session.name || ''
      };
      saveSession(updated);
      return updated;
    } catch {
      return session;
    }
  }

  // ===== 擁有者專用：白名單與瀏覽密碼管理 =====

  async function getWhitelist() {
    if (isDemoMode()) {
      return {
        ownerEmail: 'demo-admin@gmail.com',
        admins: ['demo-admin@gmail.com', 'partner-editor@gmail.com'],
        viewers: ['friend-viewer@gmail.com'],
        viewPassword: 'amway888'
      };
    }
    const session = getSession();
    if (!session) throw new Error('尚未登入');
    return await postGAS({ action: 'getWhitelist', token: session.token });
  }

  async function addWhitelistEmail(email, role = 'admin') {
    if (isDemoMode()) {
      return { ok: true, ownerEmail: 'demo-admin@gmail.com', admins: ['demo-admin@gmail.com', email], viewers: [] };
    }
    const session = getSession();
    if (!session) throw new Error('尚未登入');
    return await postGAS({ action: 'addWhitelistEmail', token: session.token, email, role });
  }

  async function removeWhitelistEmail(email) {
    if (isDemoMode()) {
      return { ok: true, ownerEmail: 'demo-admin@gmail.com', admins: ['demo-admin@gmail.com'], viewers: [] };
    }
    const session = getSession();
    if (!session) throw new Error('尚未登入');
    return await postGAS({ action: 'removeWhitelistEmail', token: session.token, email });
  }

  async function updateViewPassword(password) {
    if (isDemoMode()) {
      return { ok: true, viewPassword: password };
    }
    const session = getSession();
    if (!session) throw new Error('尚未登入');
    return await postGAS({ action: 'updateViewPassword', token: session.token, password });
  }

  async function organizeExistingFiles() {
    if (isDemoMode()) {
      return { ok: true, movedCount: 3, folderCount: 2, rootName: '緯宸依潔資料庫', rootUrl: '' };
    }
    const session = getSession();
    if (!session) throw new Error('尚未登入');
    return await postGAS({ action: 'organizeExistingFiles', token: session.token });
  }

  async function loginWithPassword(password) {
    if (isDemoMode()) {
      if (!password || password.trim().length < 2) {
        throw new Error('請輸入任意示範密碼（例如 amway888）');
      }
      const session = {
        token: 'demo_guest_token',
        role: 'guest',
        email: '',
        name: '夥伴訪客（示範）',
        exp: Date.now() + 90 * 24 * 60 * 60 * 1000
      };
      saveSession(session);
      return session;
    }
    const data = await postGAS({ action: 'authPassword', password });
    const session = {
      token: data.token,
      role: data.role,
      email: '',
      name: data.name || '夥伴訪客',
      exp: data.exp
    };
    saveSession(session);
    return session;
  }

  // ===== 資料庫清單 & CRUD =====

  async function syncItems() {
    if (isDemoMode()) {
      let existing = await window.OfflineDB.getAllItems();
      if (!existing || existing.length === 0) {
        existing = window.DemoData.getInitialItems();
        await window.OfflineDB.replaceAllItems(existing);
      }
      const now = new Date().toISOString();
      await window.OfflineDB.setMeta('lastSync', now);
      return { items: existing, serverTime: now };
    }

    const session = getSession();
    if (!session) throw new Error('尚未登入');
    const data = await postGAS({ action: 'listItems', token: session.token });
    await window.OfflineDB.replaceAllItems(data.items || []);
    if (Array.isArray(data.hiddenCategories)) {
      await window.OfflineDB.setMeta('hiddenCategories', data.hiddenCategories);
    }
    await window.OfflineDB.setMeta('lastSync', data.serverTime || new Date().toISOString());
    return data;
  }

  async function saveItem(item) {
    if (isDemoMode()) {
      const now = new Date().toISOString();
      const saved = {
        ...item,
        id: item.id || 'demo_' + Date.now(),
        shareToken: item.shareToken || 'demo_' + Math.random().toString(36).slice(2, 10),
        updatedAt: now
      };
      await window.OfflineDB.putItem(saved);
      return saved;
    }

    const session = getSession();
    if (!session || session.role !== 'admin') throw new Error('需要管理員權限');
    const data = await postGAS({ action: 'saveItem', token: session.token, item });
    await window.OfflineDB.putItem(data.item);
    return data.item;
  }

  async function deleteItem(id) {
    if (isDemoMode()) {
      await window.OfflineDB.deleteItem(id);
      return;
    }

    const session = getSession();
    if (!session || session.role !== 'admin') throw new Error('需要管理員權限');
    await postGAS({ action: 'deleteItem', token: session.token, id });
    await window.OfflineDB.deleteItem(id);
  }

  async function deleteCategory(category) {
    const clean = String(category || '').trim();
    if (!clean) throw new Error('缺少分類名稱');
    if (isDemoMode()) {
      const hidden = (await window.OfflineDB.getMeta('hiddenCategories', [])) || [];
      if (!hidden.includes(clean)) hidden.push(clean);
      await window.OfflineDB.setMeta('hiddenCategories', hidden);
      return { ok: true, category: clean, hiddenCategories: hidden, updatedCount: 0 };
    }
    const session = getSession();
    if (!session || session.role !== 'admin') throw new Error('需要管理員權限');
    const data = await postGAS({ action: 'deleteCategory', token: session.token, category: clean });
    if (Array.isArray(data.hiddenCategories)) {
      await window.OfflineDB.setMeta('hiddenCategories', data.hiddenCategories);
    }
    return data;
  }

  // ===== 圖片壓縮與檔案上傳 =====

  async function compressImageIfNeeded(file, enableCompress = true) {
    if (!enableCompress || !file.type.startsWith('image/') || file.type === 'image/gif') {
      return file;
    }
    const cfg = (window.APP_CONFIG && window.APP_CONFIG.IMAGE_COMPRESS) || { maxDimension: 1600, quality: 0.82 };
    return new Promise((resolve) => {
      const img = new Image();
      const objUrl = URL.createObjectURL(file);
      img.onload = () => {
        URL.revokeObjectURL(objUrl);
        let { width, height } = img;
        const maxDim = cfg.maxDimension || 1600;
        if (width <= maxDim && height <= maxDim && file.size < 450 * 1024) {
          resolve(file);
          return;
        }
        if (width > height && width > maxDim) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        } else if (height >= width && height > maxDim) {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        canvas.toBlob(
          (blob) => {
            if (!blob) {
              resolve(file);
              return;
            }
            const newName = file.name.replace(/\.[^.]+$/, '') + '.jpg';
            resolve(new File([blob], newName, { type: 'image/jpeg' }));
          },
          'image/jpeg',
          cfg.quality || 0.82
        );
      };
      img.onerror = () => {
        URL.revokeObjectURL(objUrl);
        resolve(file);
      };
      img.src = objUrl;
    });
  }

  async function ensureItemFolder(folderName, mediaType = 'video') {
    if (isDemoMode()) {
      return {
        ok: true,
        folderName: folderName || '未命名資料',
        folderPath: `緯宸依潔資料庫/影片/${folderName || '未命名資料'}`,
        folderUrl: 'https://drive.google.com/drive/my-drive'
      };
    }
    const session = getSession();
    if (!session || session.role !== 'admin') throw new Error('需要管理員權限');
    return await postGAS({
      action: 'ensureItemFolder',
      token: session.token,
      folderName: String(folderName || '').trim(),
      mediaType
    });
  }

  // 透過擁有者預授權的 Google Drive Resumable Upload URI 直傳大檔（不限 22MB、全進擁有者 5TB、真實進度條）
  async function uploadDirectToOwnerDrive(file, onProgress, folderMeta = {}) {
    const session = getSession();
    if (!session || session.role !== 'admin') throw new Error('需要管理員權限');

    const mimeType = file.type || 'application/octet-stream';
    const mediaType =
      folderMeta.mediaType ||
      (mimeType.startsWith('video/')
        ? 'video'
        : mimeType.startsWith('audio/')
        ? 'audio'
        : mimeType === 'application/pdf'
        ? 'pdf'
        : 'image');

    if (typeof onProgress === 'function') onProgress(3, 'preparing');

    // 步驟 1：向 Apps Script 申請一條綁定到擁有者 5TB 專屬資料夾的一次性直傳通道
    const init = await postGAS({
      action: 'initResumableUpload',
      token: session.token,
      fileName: file.name,
      mimeType,
      categoryName: String(folderMeta.categoryName || '').trim(),
      folderName: String(folderMeta.folderName || '').trim(),
      mediaType,
      origin: window.location.origin
    });

    // 步驟 2：瀏覽器直接 PUT 原始檔案到 Google Drive（100% 真實位元組進度條）
    const uploadedId = await new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('PUT', init.uploadUrl, true);
      xhr.setRequestHeader('Content-Type', mimeType);

      if (xhr.upload && typeof onProgress === 'function') {
        xhr.upload.onprogress = (e) => {
          if (e.lengthComputable && e.total > 0) {
            const pct = Math.min(94, Math.max(5, Math.round((e.loaded / e.total) * 89) + 5));
            onProgress(pct, 'uploading');
          }
        };
        xhr.upload.onload = () => onProgress(96, 'processing');
      }

      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          try {
            const body = JSON.parse(xhr.responseText);
            if (body && body.id) {
              resolve(body.id);
              return;
            }
          } catch {}
        }
        reject(new Error('雲端直傳未完成 (HTTP ' + xhr.status + ')'));
      };
      xhr.onerror = () => reject(new Error('直傳通道連線失敗'));
      xhr.ontimeout = () => reject(new Error('大檔上傳逾時，請確認網路穩定後再試'));
      xhr.timeout = 0; // 大影片不設短逾時
      xhr.send(file);
    });

    // 步驟 3：由 Apps Script 開啟檔案檢視權限並回傳網址
    const finalized = await postGAS({
      action: 'finalizeUploadedFile',
      token: session.token,
      fileId: uploadedId
    });
    if (typeof onProgress === 'function') onProgress(100, 'done');
    return {
      ...finalized,
      folderName: init.folderName,
      folderPath: init.folderPath
    };
  }

  async function uploadFile(file, enableImageCompress = true, onProgress = null, folderMeta = {}) {
    const isVideo = file.type.startsWith('video/');
    const isAudio = file.type.startsWith('audio/');
    if (typeof onProgress === 'function') onProgress(2, 'preparing');
    const processed = await compressImageIfNeeded(file, enableImageCompress);

    if (isDemoMode()) {
      if (typeof onProgress === 'function') onProgress(60, 'uploading');
      const demoKey = 'demo://upload/' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
      await window.OfflineDB.saveFile(demoKey, processed, processed.name, processed.type);
      if (typeof onProgress === 'function') onProgress(100, 'done');
      return {
        fileId: demoKey,
        driveUrl: demoKey,
        fileName: processed.name,
        mimeType: processed.type
      };
    }

    const session = getSession();
    if (!session || session.role !== 'admin') throw new Error('需要管理員權限');

    // 影片檔、錄音檔或大於 12MB 的檔案：自動啟用「擁有者 5TB 預授權直傳」（無上限＋真實進度條）
    if (isVideo || isAudio || processed.size > 12 * 1024 * 1024) {
      try {
        const directRes = await uploadDirectToOwnerDrive(processed, onProgress, folderMeta);
        if (!isVideo && processed.size <= 20 * 1024 * 1024) {
          await window.OfflineDB.saveFile(directRes.driveUrl, processed, directRes.fileName, directRes.mimeType);
        }
        return directRes;
      } catch (directErr) {
        if (processed.size > 20 * 1024 * 1024) {
          const err = new Error(directErr.message || '大檔直傳失敗');
          err.code = 'FILE_TOO_LARGE';
          throw err;
        }
      }
    }

    const base64 = await blobToBase64(processed);
    const data = await postGASWithProgress(
      {
        action: 'uploadFile',
        token: session.token,
        fileName: processed.name,
        mimeType: processed.type || 'application/octet-stream',
        categoryName: String(folderMeta.categoryName || '').trim(),
        folderName: String(folderMeta.folderName || '').trim(),
        mediaType:
          folderMeta.mediaType ||
          (isVideo ? 'video' : isAudio ? 'audio' : processed.type === 'application/pdf' ? 'pdf' : 'image'),
        base64
      },
      onProgress
    );

    if (!isVideo && processed.size <= 20 * 1024 * 1024) {
      await window.OfflineDB.saveFile(data.driveUrl, processed, data.fileName, data.mimeType);
    }
    return data;
  }

  // ===== 離線優先檔案讀取（圖片 & PDF）=====

  async function fetchFileBlob(urlOrId, options = {}) {
    const { forceNetwork = false, publicContext = null, saveToCache = true } = options;

    // 1. 先查本機 IndexedDB
    if (!forceNetwork) {
      const cached = await window.OfflineDB.getFile(urlOrId);
      if (cached && cached.blob) {
        return cached;
      }
    }

    // 2. Demo 內建資源
    if (String(urlOrId).startsWith('demo://img/')) {
      const blob = await window.DemoData.createDemoImageBlob(urlOrId);
      const fileName = urlOrId.split('/').pop() + '.png';
      if (saveToCache) await window.OfflineDB.saveFile(urlOrId, blob, fileName, 'image/png');
      return { blob, fileName, mimeType: 'image/png', size: blob.size };
    }
    if (String(urlOrId).startsWith('demo://pdf/')) {
      const blob = window.DemoData.createDemoPdfBlob(urlOrId);
      const fileName = urlOrId.split('/').pop() + '.pdf';
      if (saveToCache) await window.OfflineDB.saveFile(urlOrId, blob, fileName, 'application/pdf');
      return { blob, fileName, mimeType: 'application/pdf', size: blob.size };
    }

    if (!navigator.onLine) {
      throw new Error('目前處於離線狀態，此檔案尚未下載到本機');
    }

    // 3. Google Drive 檔案透過 GAS 代理讀取（突破 CORS）
    const driveId = extractDriveId(urlOrId);
    if (driveId && !isDemoMode()) {
      let data;
      if (publicContext) {
        data = await postGAS({
          action: 'getPublicFile',
          id: publicContext.id,
          shareToken: publicContext.shareToken,
          fileId: driveId
        });
      } else {
        const session = getSession();
        if (!session) throw new Error('尚未登入');
        data = await postGAS({
          action: 'getFile',
          token: session.token,
          fileId: driveId
        });
      }
      const blob = base64ToBlob(data.base64, data.mimeType);
      if (saveToCache) {
        await window.OfflineDB.saveFile(urlOrId, blob, data.fileName, data.mimeType);
      }
      return { blob, fileName: data.fileName, mimeType: data.mimeType, size: blob.size };
    }

    // 4. 一般外部公開圖片/PDF URL
    const res = await fetch(urlOrId, { mode: 'cors' });
    if (!res.ok) throw new Error('無法下載檔案 (HTTP ' + res.status + ')');
    const blob = await res.blob();
    const fileName = urlOrId.split('/').pop().split('?')[0] || 'file';
    if (saveToCache) {
      await window.OfflineDB.saveFile(urlOrId, blob, fileName, blob.type);
    }
    return { blob, fileName, mimeType: blob.type, size: blob.size };
  }

  // 突破 25MB 限制：透過 Drive API 分段並行下載（支援任意大小錄音並存入離線快取！）
  async function fetchLargeFileChunked(urlOrId, options = {}) {
    const { publicContext = null, onProgress = null, saveToCache = true } = options;

    // 1. 先查本機離線快取
    const cached = await window.OfflineDB.getFile(urlOrId);
    if (cached && cached.blob) {
      if (typeof onProgress === 'function') onProgress(100);
      return cached;
    }

    if (!navigator.onLine) {
      throw new Error('目前處於離線狀態，此錄音尚未下載到本機');
    }

    const driveId = extractDriveId(urlOrId);
    if (!driveId || isDemoMode()) {
      return await fetchFileBlob(urlOrId, { publicContext, saveToCache });
    }

    const session = getSession();
    if (!publicContext && !session) throw new Error('尚未登入');

    // 取得檔案總大小與類型
    const meta = await postGAS(
      publicContext
        ? { action: 'getPublicFileMeta', id: publicContext.id, shareToken: publicContext.shareToken, fileId: driveId }
        : { action: 'getFileMeta', token: session.token, fileId: driveId }
    );

    const totalSize = Number(meta.size || 0);
    if (!totalSize) throw new Error('無法讀取檔案大小');

    // 15MB 以內一次抓完最快
    if (totalSize <= 15 * 1024 * 1024) {
      if (typeof onProgress === 'function') onProgress(30);
      const rec = await fetchFileBlob(urlOrId, { publicContext, saveToCache });
      if (typeof onProgress === 'function') onProgress(100);
      return rec;
    }

    // 超過 15MB：切成每段 6MB，3 條並發高速下載（完全不受 25MB 限制！）
    const CHUNK_SIZE = 6 * 1024 * 1024;
    const chunksSpec = [];
    for (let start = 0; start < totalSize; start += CHUNK_SIZE) {
      const end = Math.min(totalSize - 1, start + CHUNK_SIZE - 1);
      chunksSpec.push({ idx: chunksSpec.length, start, end });
    }

    const results = new Array(chunksSpec.length);
    let completed = 0;
    let cursor = 0;

    const worker = async () => {
      while (cursor < chunksSpec.length) {
        const job = chunksSpec[cursor++];
        const res = await postGAS(
          publicContext
            ? {
                action: 'getPublicFileChunk',
                id: publicContext.id,
                shareToken: publicContext.shareToken,
                fileId: driveId,
                start: job.start,
                end: job.end
              }
            : {
                action: 'getFileChunk',
                token: session.token,
                fileId: driveId,
                start: job.start,
                end: job.end
              }
        );
        const binStr = atob(res.base64);
        const bytes = new Uint8Array(binStr.length);
        for (let i = 0; i < binStr.length; i++) bytes[i] = binStr.charCodeAt(i);
        results[job.idx] = bytes;
        completed++;
        if (typeof onProgress === 'function') {
          onProgress(Math.min(99, Math.round((completed / chunksSpec.length) * 100)));
        }
      }
    };

    const concurrency = Math.min(3, chunksSpec.length);
    await Promise.all(Array.from({ length: concurrency }, () => worker()));

    const blob = new Blob(results, { type: meta.mimeType || 'audio/mpeg' });
    if (saveToCache) {
      try {
        await window.OfflineDB.saveFile(urlOrId, blob, meta.fileName, meta.mimeType);
      } catch (e) {
        console.warn('大檔寫入離線快取略過（空間不足）:', e);
      }
    }
    if (typeof onProgress === 'function') onProgress(100);
    return { blob, fileName: meta.fileName, mimeType: meta.mimeType, size: blob.size };
  }

  // ===== 單篇免密碼公開分享讀取 =====

  async function getPublicItem(id, shareToken) {
    if (isDemoMode()) {
      let items = await window.OfflineDB.getAllItems();
      if (!items || items.length === 0) items = window.DemoData.getInitialItems();
      const found = items.find((it) => it.id === id && it.allowShare && it.shareToken === shareToken);
      if (!found) throw new Error('此分享頁面不存在或已關閉公開分享');
      return found;
    }

    const data = await postGAS({ action: 'getPublicItem', id, shareToken });
    return data.item;
  }

  window.API = {
    isDemoMode,
    getSession,
    saveSession,
    clearSession,
    extractDriveId,
    loginWithGoogle,
    loginWithPassword,
    refreshSessionInfo,
    getWhitelist,
    addWhitelistEmail,
    removeWhitelistEmail,
    updateViewPassword,
    organizeExistingFiles,
    syncItems,
    saveItem,
    deleteItem,
    deleteCategory,
    ensureItemFolder,
    uploadFile,
    fetchFileBlob,
    fetchLargeFileChunked,
    getPublicItem
  };
})();
