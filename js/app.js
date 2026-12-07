/**
 * 緯宸資料庫 - 主應用程式控制器 (3+1 精品健康生活圖文牆 × 三層樹狀分類 × 手機極致編輯)
 */
(function () {
  // 統一精緻線條 SVG 圖示庫
  const ICONS = {
    chevron: '<svg viewBox="0 0 24 24" class="svg-ico-xs"><polyline points="9 18 15 12 9 6"/></svg>',
    share: '<svg viewBox="0 0 24 24" class="svg-ico-xs"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>',
    link: '<svg viewBox="0 0 24 24" class="svg-ico-xs"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>',
    heart: '<svg viewBox="0 0 24 24" class="svg-ico-xs"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>',
    lineBubble: '<svg viewBox="0 0 48 48" class="line-bubble-svg" aria-hidden="true"><path fill="#06C755" d="M24 5C12.4 5 3 12.6 3 22c0 8.4 7.5 15.5 17.6 16.8.7.1 1.6.5 1.8 1.1.2.6.1 1.5.1 2.1 0 0-.2 1.5-.3 1.8-.1.5-.4 2.1 1.8 1.1 2.2-.9 11.9-7 16.2-12C43.4 29.4 45 25.9 45 22 45 12.6 35.6 5 24 5z"/><text x="24" y="26.4" text-anchor="middle" fill="#ffffff" font-family="Arial, Helvetica, sans-serif" font-weight="900" font-size="13.2" letter-spacing="0.2">LINE</text></svg>',
    download: '<svg viewBox="0 0 24 24" class="svg-ico-xs"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>',
    check: '<svg viewBox="0 0 24 24" class="svg-ico-xs"><polyline points="20 6 9 17 4 12"/></svg>',
    edit: '<svg viewBox="0 0 24 24" class="svg-ico-xs"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>',
    trash: '<svg viewBox="0 0 24 24" class="svg-ico-xs"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/></svg>',
    image: '<svg viewBox="0 0 24 24" class="svg-ico-xs"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>',
    file: '<svg viewBox="0 0 24 24" class="svg-ico-xs"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>',
    video: '<svg viewBox="0 0 24 24" class="svg-ico-xs"><polygon points="5 3 19 12 5 21 5 3"/></svg>',
    mic: '<svg viewBox="0 0 24 24" class="svg-ico-xs"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/></svg>',
    star: '<svg viewBox="0 0 24 24" class="svg-ico-xs"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>',
    copy: '<svg viewBox="0 0 24 24" class="svg-ico-xs"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>',
    lock: '<svg viewBox="0 0 24 24" class="svg-ico-xs"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>'
  };

  const state = {
    session: null,
    items: [],
    favorites: new Set(),
    cachedFileKeys: new Set(),
    objectUrlMap: new Map(),

    // 雙主頻道與篩選狀態
    activeChannel: 'stories',  // 'stories' (圖文故事牆) | 'audio' (語音錄音庫)
    quickMode: 'all',          // 'all' | 'featured' | 'favorites' | 'offline' | ''
    selectedCategory: '',      // '' = 全部大類
    selectedProduct: '',       // '' = 全部子產品/主題
    selectedContentType: '',   // '' = 全部內容性質
    expandedCategories: new Set(),
    searchQuery: '',

    editingImages: [],
    editingVideos: [],
    editingAudios: [],
    isBatchDownloading: false,
    packMode: false,
    packSelectedIds: []
  };

  const $ = (id) => document.getElementById(id);

  // ===== 初始化 =====
  document.addEventListener('DOMContentLoaded', async () => {
    registerServiceWorker();
    applySiteBranding();
    window.MediaViewer.initViewerEvents();
    window.AudioPlayer?.initPlayerEvents();
    bindGlobalEvents();
    updateNetworkStatus();

    const params = new URLSearchParams(window.location.search);
    if (params.get('pack') === '1' && params.get('items')) {
      await initPublicPackView(params.get('items'), params.get('t') || '');
      return;
    }
    const shareId = params.get('share');
    const shareKey = params.get('k');
    if (shareId && shareKey) {
      await initPublicShareView(shareId, shareKey);
      return;
    }

    const savedSession = window.API.getSession();
    if (savedSession) {
      state.session = savedSession;
      await enterMainApp();
    } else {
      showAuthView();
    }
  });

  function registerServiceWorker() {
    if (!('serviceWorker' in navigator)) return;
    let refreshing = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (refreshing) return;
      refreshing = true;
      window.location.reload();
    });

    const promptUpdate = (worker) => {
      const banner = $('pwa-update-banner');
      const btn = $('btn-pwa-reload');
      if (!banner || !btn || !worker) return;
      banner.classList.remove('hidden');
      btn.onclick = () => {
        btn.disabled = true;
        btn.textContent = '更新中...';
        worker.postMessage({ type: 'SKIP_WAITING' });
      };
    };

    navigator.serviceWorker
      .register('./sw.js')
      .then((reg) => {
        if (reg.waiting) promptUpdate(reg.waiting);
        reg.addEventListener('updatefound', () => {
          const newWorker = reg.installing;
          if (!newWorker) return;
          newWorker.addEventListener('statechange', () => {
            if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
              promptUpdate(newWorker);
            }
          });
        });
      })
      .catch((err) => {
        console.warn('Service Worker 註冊失敗:', err);
      });
  }

  function applySiteBranding() {
    const name = (window.APP_CONFIG && window.APP_CONFIG.SITE_NAME) || '緯宸資料庫';
    const sub = (window.APP_CONFIG && window.APP_CONFIG.SITE_SUBTITLE) || '';
    const ver = (window.APP_CONFIG && window.APP_CONFIG.APP_VERSION) || 'v2.4.0';
    document.title = name;
    if ($('auth-site-name')) $('auth-site-name').textContent = name;
    if ($('auth-site-subtitle')) $('auth-site-subtitle').textContent = sub;
    if ($('main-site-name')) $('main-site-name').textContent = name;
    if ($('public-site-name')) $('public-site-name').textContent = name;
    document.querySelectorAll('[data-app-version]').forEach((el) => {
      el.textContent = ver;
    });
  }

  function showToast(message, type = 'info', duration = 3200) {
    const container = $('toast-container');
    if (!container) return;
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.textContent = message;
    container.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transition = 'opacity 0.25s';
      setTimeout(() => el.remove(), 260);
    }, duration);
  }

  function showConfirmDialog({ title = '確認操作', message = '', confirmText = '確定' } = {}) {
    return new Promise((resolve) => {
      const modal = $('confirm-modal');
      $('confirm-title').textContent = title;
      $('confirm-message').textContent = message;
      $('confirm-ok-btn').textContent = confirmText;
      modal.classList.remove('hidden');

      const cleanup = (result) => {
        modal.classList.add('hidden');
        $('confirm-ok-btn').removeEventListener('click', onOk);
        $('confirm-cancel-btn').removeEventListener('click', onCancel);
        modal.removeEventListener('click', onBackdrop);
        resolve(result);
      };
      const onOk = () => cleanup(true);
      const onCancel = () => cleanup(false);
      const onBackdrop = (e) => { if (e.target === modal) cleanup(false); };

      $('confirm-ok-btn').addEventListener('click', onOk);
      $('confirm-cancel-btn').addEventListener('click', onCancel);
      modal.addEventListener('click', onBackdrop);
    });
  }

  function getFastDriveImageUrl(urlOrId, width = 1400) {
    const driveId = window.API.extractDriveId(urlOrId);
    if (!driveId) return '';
    return `https://lh3.googleusercontent.com/d/${driveId}=w${width}`;
  }

  function getItemVideos(item) {
    if (!item) return [];
    if (Array.isArray(item.videos) && item.videos.length > 0) {
      return item.videos.map((s) => String(s || '').trim()).filter(Boolean);
    }
    return String(item.videoUrl || '')
      .split(/[\r\n,]+/)
      .map((s) => s.trim())
      .filter(Boolean);
  }

  function getItemAudios(item) {
    if (!item) return [];
    if (Array.isArray(item.audios) && item.audios.length > 0) {
      return item.audios.map((s) => String(s || '').trim()).filter(Boolean);
    }
    return String(item.audioUrl || '')
      .split(/[\r\n,]+/)
      .map((s) => s.trim())
      .filter(Boolean);
  }

  function isAudioItem(item) {
    if (!item) return false;
    if (getItemAudios(item).length > 0) return true;
    const types = splitMulti(item.contentType);
    const cats = splitMulti(item.category);
    return types.includes('錄音檔') || cats.includes('語音課程 / 錄音庫');
  }

  function getItemCoverTheme(item) {
    const raw = String((item && item.product) || '').trim();
    if (raw.startsWith('theme:')) return raw.slice(6);
    if (item && ((item.category || '').includes('故事') || (item.contentType || '').includes('故事'))) {
      return 'champagne';
    }
    return 'forest';
  }

  function renderStoryWithTimestamps(summary, hasAudio) {
    const safe = escapeHtml(summary);
    if (!hasAudio) return safe;
    // 自動將 05:30 或 1:12:45 轉換成可點擊跳轉的金色時間膠囊
    return safe.replace(/\b(?:(\d{1,2}):)?(\d{1,2}):(\d{2})\b/g, (match, h, m, s) => {
      const totalSec = (h ? Number(h) * 3600 : 0) + Number(m) * 60 + Number(s);
      return `<button type="button" class="timestamp-pill" data-seek-sec="${totalSec}">⏱ ${match}</button>`;
    });
  }

  function extractYouTubeId(url) {
    const s = String(url || '').trim();
    if (!s) return '';
    const patterns = [
      /(?:youtube\.com\/watch\?.*v=|youtu\.be\/|youtube\.com\/shorts\/|youtube\.com\/embed\/)([a-zA-Z0-9_-]{11})/
    ];
    for (const p of patterns) {
      const m = s.match(p);
      if (m && m[1]) return m[1];
    }
    return '';
  }

  function updateNetworkStatus() {
    const badge = $('network-badge');
    if (!badge) return;
    if (navigator.onLine) {
      badge.textContent = '線上';
      badge.className = 'status-dot online';
    } else {
      badge.textContent = '離線模式';
      badge.className = 'status-dot offline';
    }
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function splitMulti(val) {
    if (Array.isArray(val)) {
      return val.map((s) => String(s || '').trim()).filter(Boolean);
    }
    return String(val || '')
      .split(/[,，、\r\n]+/)
      .map((s) => s.trim())
      .filter(Boolean);
  }

  function highlightText(text, query) {
    const safe = escapeHtml(text);
    const q = (query || '').trim();
    if (!q) return safe;
    const escapedQ = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return safe.replace(new RegExp(`(${escapedQ})`, 'gi'), '<mark>$1</mark>');
  }

  function formatBytes(bytes) {
    if (!bytes) return '0 MB';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(0) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  }

  function formatSyncTime(iso) {
    if (!iso) return '尚未同步';
    try {
      const d = new Date(iso);
      return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    } catch {
      return '已同步';
    }
  }

  function isAdmin() {
    return Boolean(state.session && state.session.role === 'admin');
  }

  function isOwner() {
    return Boolean(state.session && state.session.isOwner);
  }

  function isItemCachedOffline(item) {
    const mediaUrls = [...(item.images || [])];
    if (item.pdfUrl) mediaUrls.push(item.pdfUrl);
    if (mediaUrls.length === 0) return true;
    return mediaUrls.every((u) => state.cachedFileKeys.has(window.OfflineDB.normalizeFileKey(u)));
  }

  async function refreshCachedKeys() {
    const keys = await window.OfflineDB.getAllFileKeys();
    state.cachedFileKeys = new Set(keys);
    const badge = $('offline-count-badge');
    if (badge) {
      if (keys.length > 0) {
        badge.textContent = keys.length;
        badge.classList.remove('hidden');
      } else {
        badge.classList.add('hidden');
      }
    }
  }

  async function resolveMediaObjectUrl(urlOrId, publicContext = null) {
    const key = window.OfflineDB.normalizeFileKey(urlOrId);
    if (!key) return '';
    if (state.objectUrlMap.has(key)) return state.objectUrlMap.get(key);

    const rec = await window.API.fetchFileBlob(urlOrId, { publicContext });
    const objUrl = URL.createObjectURL(rec.blob);
    state.objectUrlMap.set(key, objUrl);
    state.cachedFileKeys.add(key);
    return objUrl;
  }

  // ===== 1. 登入畫面 =====
  function showAuthView() {
    $('auth-view').classList.remove('hidden');
    $('main-view').classList.add('hidden');
    $('public-share-view').classList.add('hidden');

    const demo = window.API.isDemoMode();
    $('demo-mode-banner').classList.toggle('hidden', !demo);
    $('demo-admin-login-btn').classList.toggle('hidden', !demo);

    if (demo) {
      $('google-signin-container').innerHTML = '';
      $('guest-password-input').placeholder = '示範模式：輸入任意密碼（如 amway888）';
      return;
    }
    initGoogleSignInButton();
  }

  function initGoogleSignInButton() {
    const container = $('google-signin-container');
    const clientId = ((window.APP_CONFIG && window.APP_CONFIG.GOOGLE_CLIENT_ID) || '').trim();
    if (!clientId) {
      container.innerHTML =
        '<div class="auth-error">尚未於 <code>config.js</code> 填入 GOOGLE_CLIENT_ID。</div>';
      return;
    }

    const tryRender = (retries = 15) => {
      if (window.google && window.google.accounts && window.google.accounts.id) {
        window.google.accounts.id.initialize({
          client_id: clientId,
          callback: async (response) => {
            showAuthError('');
            try {
              showToast('正在驗證 Google 帳號...', 'info');
              state.session = await window.API.loginWithGoogle(response.credential);
              showToast(`歡迎回來，${state.session.name}`, 'success');
              await enterMainApp();
            } catch (err) {
              showAuthError(err.message || 'Google 登入失敗');
            }
          }
        });
        container.innerHTML = '';
        window.google.accounts.id.renderButton(container, {
          theme: 'outline',
          size: 'large',
          shape: 'pill',
          text: 'signin_with',
          width: 300
        });
      } else if (retries > 0) {
        setTimeout(() => tryRender(retries - 1), 300);
      } else {
        container.innerHTML = '<p class="auth-hint">離線狀態無法載入 Google 登入按鈕，連網登入一次後即永久記住。</p>';
      }
    };
    tryRender();
  }

  function showAuthError(msg) {
    const el = $('auth-error');
    if (!msg) {
      el.classList.add('hidden');
      el.textContent = '';
    } else {
      el.textContent = msg;
      el.classList.remove('hidden');
    }
  }

  // ===== 2. 進入主系統 =====
  async function enterMainApp() {
    $('auth-view').classList.add('hidden');
    $('public-share-view').classList.add('hidden');
    $('main-view').classList.remove('hidden');

    const admin = isAdmin();
    $('btn-add-item').classList.toggle('hidden', !admin);
    $('fab-add-item').classList.toggle('hidden', !admin);
    $('btn-empty-add').classList.toggle('hidden', !admin);
    $('main-demo-bar').classList.toggle('hidden', !window.API.isDemoMode());
    applyMobileLayoutPreference();

    const favs = (await window.OfflineDB.getMeta('favorites', [])) || [];
    state.favorites = new Set(favs);
    const hiddenCats = (await window.OfflineDB.getMeta('hiddenCategories', [])) || [];
    state.hiddenCategories = new Set(hiddenCats);
    await refreshCachedKeys();

    state.items = await window.OfflineDB.getAllItems();
    const lastSync = await window.OfflineDB.getMeta('lastSync');
    $('sync-time-label').textContent = lastSync ? `同步於 ${formatSyncTime(lastSync)}` : '本機快取';

    // 預設展開有資料的大分類
    state.items.forEach((it) => {
      if (it.category) state.expandedCategories.add(it.category);
    });

    renderAll();

    if (navigator.onLine) {
      // 若為舊版登入憑證尚未帶 isOwner，背景自動更新權限資訊免重登
      if (state.session && typeof state.session.isOwner === 'undefined') {
        state.session = await window.API.refreshSessionInfo();
      }
      await syncFromCloud(state.items.length === 0);
    }
  }

  async function syncFromCloud(showLoadingToast = true) {
    if (!navigator.onLine && !window.API.isDemoMode()) {
      showToast('目前處於離線狀態，顯示本機已同步資料', 'warn');
      return;
    }
    const syncBtn = $('btn-sync');
    syncBtn.disabled = true;
    if (showLoadingToast) showToast('正在同步最新資料庫...', 'info', 2000);
    try {
      const res = await window.API.syncItems();
      state.items = res.items || [];
      if (Array.isArray(res.hiddenCategories)) {
        state.hiddenCategories = new Set(res.hiddenCategories);
      }
      $('sync-time-label').textContent = `同步於 ${formatSyncTime(res.serverTime)}`;
      state.items.forEach((it) => {
        if (it.category) state.expandedCategories.add(it.category);
      });
      await refreshCachedKeys();
      renderAll();
      if (showLoadingToast) showToast(`已同步最新資料（共 ${state.items.length} 篇）`, 'success');
    } catch (err) {
      if (err.code === 'UNAUTHORIZED') {
        window.API.clearSession();
        showToast('登入憑證已過期，請重新登入', 'warn');
        showAuthView();
        return;
      }
      showToast('同步失敗：' + (err.message || '請檢查網路'), 'error');
    } finally {
      syncBtn.disabled = false;
    }
  }

  function getChannelItems() {
    return state.items.filter((it) =>
      state.activeChannel === 'audio' ? isAudioItem(it) : !isAudioItem(it)
    );
  }

  // ===== 3. 動態建構分類目錄（依目前主頻道顯示專屬分類與複選計數） =====
  function buildCategoryTree() {
    const hidden = state.hiddenCategories || new Set();
    const defaultCats = (
      state.activeChannel === 'audio'
        ? (window.APP_CONFIG && window.APP_CONFIG.AUDIO_CATEGORIES) || []
        : (window.APP_CONFIG && window.APP_CONFIG.DEFAULT_CATEGORIES) || []
    ).filter((cat) => !hidden.has(cat));
    const treeMap = new Map();

    defaultCats.forEach((cat) => {
      treeMap.set(cat, { name: cat, count: 0 });
    });

    for (const item of getChannelItems()) {
      const cats = splitMulti(item.category);
      const effective = cats.length > 0 ? cats : ['其他分類'];
      effective.forEach((cat) => {
        if (!treeMap.has(cat)) {
          treeMap.set(cat, { name: cat, count: 0 });
        }
        treeMap.get(cat).count++;
      });
    }

    return Array.from(treeMap.values());
  }

  function getFilteredItems() {
    const q = state.searchQuery.trim().toLowerCase();
    return getChannelItems()
      .filter((item) => {
        if (state.quickMode === 'featured' && !item.featured) return false;
        if (state.quickMode === 'favorites' && !state.favorites.has(item.id)) return false;
        if (state.quickMode === 'offline' && !isItemCachedOffline(item)) return false;

        if (state.selectedCategory) {
          const itemCats = splitMulti(item.category);
          const effective = itemCats.length > 0 ? itemCats : ['其他分類'];
          if (!effective.includes(state.selectedCategory)) return false;
        }
        if (state.selectedContentType) {
          const itemTypes = splitMulti(item.contentType);
          if (!itemTypes.includes(state.selectedContentType)) return false;
        }

        if (q) {
          const hay = [
            item.title,
            item.category,
            item.contentType,
            item.summary,
            ...(item.tags || [])
          ]
            .join(' ')
            .toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (a.featured !== b.featured) return a.featured ? -1 : 1;
        if (state.activeChannel === 'audio' && state.audioSort === 'date') {
          const da = (String(a.title || '').match(/^(\d{6,8})/) || [])[1] || '';
          const db = (String(b.title || '').match(/^(\d{6,8})/) || [])[1] || '';
          if (da !== db) return db.localeCompare(da);
          return String(b.title || '').localeCompare(String(a.title || ''));
        }
        return String(b.updatedAt || '').localeCompare(String(a.updatedAt || ''));
      });
  }

  function renderAll() {
    renderTreeSidebar();
    renderMobileCategoryPills();
    renderBreadcrumb();
    renderContentTypePills();
    renderStoryWall();
  }

  function renderTreeSidebar() {
    // 雙主頻道計數與切換狀態
    const storyItems = state.items.filter((i) => !isAudioItem(i));
    const audioItems = state.items.filter((i) => isAudioItem(i));
    if ($('count-channel-stories')) $('count-channel-stories').textContent = storyItems.length;
    if ($('count-channel-audio')) $('count-channel-audio').textContent = audioItems.length;
    document.querySelectorAll('.channel-tab').forEach((tab) => {
      tab.classList.toggle('active', tab.dataset.channel === state.activeChannel);
    });

    // 錄音區隱藏單/雙欄切換、打包合集、已離線保存，並縮短搜尋框提示避免截斷
    const isAudio = state.activeChannel === 'audio';
    const sortBtn = $('btn-audio-sort');
    if (sortBtn) {
      sortBtn.classList.toggle('hidden', !isAudio);
      sortBtn.textContent = state.audioSort === 'date' ? '↕ 日期' : '↕ 最新';
    }
    $('btn-layout-toggle')?.classList.toggle('hidden', isAudio);
    $('btn-pack-mode')?.classList.toggle('hidden', isAudio);
    if (isAudio && state.packMode) togglePackMode(true);
    document.querySelector('.tree-quick-btn[data-quick="offline"]')?.classList.toggle('hidden', isAudio);
    if (isAudio && state.quickMode === 'offline') state.quickMode = 'all';
    if ($('search-input')) {
      $('search-input').placeholder = isAudio
        ? '搜尋錄音標題、講者、標籤...'
        : '搜尋產品、421故事、心得、標籤...';
    }

    // 快捷計數（依目前主頻道計算）
    const curPool = getChannelItems();
    $('count-quick-all').textContent = curPool.length;
    $('count-quick-featured').textContent = curPool.filter((i) => i.featured).length;
    $('count-quick-favorites').textContent = curPool.filter((i) => state.favorites.has(i.id)).length;
    $('count-quick-offline').textContent = curPool.filter((i) => isItemCachedOffline(i)).length;

    document.querySelectorAll('.tree-quick-btn').forEach((btn) => {
      const isAct = !state.selectedCategory && !state.selectedProduct && state.quickMode === btn.dataset.quick;
      btn.classList.toggle('active', isAct);
    });

    const tree = buildCategoryTree();
    const nav = $('tree-nav-container');
    const admin = isAdmin();

    nav.innerHTML = tree
      .map((cat) => {
        const isCatActive = state.selectedCategory === cat.name;
        const canDel = admin && cat.name !== '其他分類';
        return `
        <div class="tree-group" data-tree-cat="${escapeHtml(cat.name)}">
          <div class="tree-parent-row ${isCatActive ? 'active' : ''}">
            <button type="button" class="tree-parent-btn" style="padding-left:11px" data-select-cat="${escapeHtml(cat.name)}">
              <span class="tree-label-ellipsis">${escapeHtml(cat.name)}</span>
              <span class="tree-count">${cat.count}</span>
            </button>
            ${
              canDel
                ? `<button type="button" class="tree-del-cat-btn" data-del-cat="${escapeHtml(cat.name)}" data-del-count="${cat.count}" title="刪除此分類" aria-label="刪除分類 ${escapeHtml(cat.name)}">✕</button>`
                : ''
            }
          </div>
        </div>`;
      })
      .join('');

    nav.querySelectorAll('.tree-parent-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const cat = btn.dataset.selectCat;
        state.quickMode = '';
        state.selectedCategory = cat;
        state.selectedProduct = '';
        closeTreeDrawer();
        renderAll();
      });
    });

    nav.querySelectorAll('.tree-del-cat-btn').forEach((btn) => {
      btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        const catName = btn.dataset.delCat;
        const cnt = Number(btn.dataset.delCount || 0);
        const msg =
          cnt > 0
            ? `分類「${catName}」目前有 ${cnt} 筆資料，刪除後會自動移除這些資料上的「${catName}」分類標籤（資料本身不會被刪除）。確定刪除嗎？`
            : `確定要從分類目錄中刪除「${catName}」嗎？`;
        const ok = await showConfirmDialog({
          title: '刪除分類',
          message: msg,
          confirmText: '確定刪除'
        });
        if (!ok) return;
        try {
          showToast(`正在刪除分類「${catName}」...`, 'info', 2000);
          const res = await window.API.deleteCategory(catName);
          if (Array.isArray(res.hiddenCategories)) {
            state.hiddenCategories = new Set(res.hiddenCategories);
          } else {
            state.hiddenCategories = state.hiddenCategories || new Set();
            state.hiddenCategories.add(catName);
          }
          // 同步更新本機 state.items 與 IndexedDB
          state.items = state.items.map((it) => {
            const list = splitMulti(it.category);
            if (!list.includes(catName)) return it;
            return { ...it, category: list.filter((c) => c !== catName).join(', ') };
          });
          await window.OfflineDB.replaceAllItems(state.items);
          if (state.selectedCategory === catName) {
            state.selectedCategory = '';
            state.quickMode = 'all';
          }
          renderAll();
          showToast(`已刪除分類「${catName}」`, 'success');
        } catch (err) {
          showToast('刪除分類失敗：' + (err.message || '請檢查網路'), 'error');
        }
      });
    });
  }

  function renderMobileCategoryPills() {
    const tree = buildCategoryTree();
    const wrap = $('mobile-cat-pills');
    const items = [{ name: '全部', value: '' }].concat(
      tree.map((c) => ({ name: c.name, value: c.name }))
    );

    wrap.innerHTML = items
      .map(
        (c) => `
      <button type="button" class="pill ${state.selectedCategory === c.value ? 'active' : ''}" data-mcat="${escapeHtml(c.value)}">
        ${escapeHtml(c.name)}
      </button>`
      )
      .join('');

    wrap.querySelectorAll('.pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        const val = btn.dataset.mcat;
        if (!val) {
          state.quickMode = 'all';
          state.selectedCategory = '';
          state.selectedProduct = '';
        } else {
          state.quickMode = '';
          state.selectedCategory = val;
          state.selectedProduct = '';
          state.expandedCategories.add(val);
        }
        renderAll();
      });
    });
  }

  function renderBreadcrumb() {
    const bar = $('breadcrumb-bar');
    const el = $('breadcrumb-path');
    const parts = [];
    const isAudio = state.activeChannel === 'audio';
    const sortBtn = $('btn-audio-sort');
    if (sortBtn) {
      sortBtn.classList.toggle('hidden', !isAudio);
      sortBtn.textContent = state.audioSort === 'date' ? '↕ 日期' : '↕ 最新';
    }

    const isAtRootAll = !isAudio && !state.selectedCategory && !state.selectedProduct && state.quickMode === 'all';
    if (bar) bar.classList.toggle('hidden', isAtRootAll);
    if (isAtRootAll) {
      el.innerHTML = '';
      return;
    }

    if (isAudio) {
      parts.push('<button type="button" class="crumb-btn" data-crumb="root">語音錄音庫</button>');
      if (state.selectedCategory) {
        parts.push('<span class="crumb-sep">/</span>');
        parts.push(`<span class="crumb-current">${escapeHtml(state.selectedCategory)}</span>`);
      } else if (state.quickMode && state.quickMode !== 'all') {
        const quickLabels = { featured: '精選必聽', favorites: '我的最愛', offline: '已離線保存' };
        parts.push('<span class="crumb-sep">/</span>');
        parts.push(`<span class="crumb-current">${quickLabels[state.quickMode] || ''}</span>`);
      }
      el.innerHTML = parts.join('');
      el.querySelector('[data-crumb="root"]')?.addEventListener('click', () => {
        state.quickMode = 'all';
        state.selectedCategory = '';
        renderAll();
      });
      return;
    }

    if (!state.selectedCategory && !state.selectedProduct) {
      const quickLabels = {
        all: '全部精選內容',
        featured: '精選必看',
        favorites: '我的最愛',
        offline: '已離線保存'
      };
      parts.push(`<span class="crumb-current">${quickLabels[state.quickMode] || '全部精選內容'}</span>`);
    } else {
      parts.push('<button type="button" class="crumb-btn" data-crumb="root">全部</button>');
      parts.push('<span class="crumb-sep">/</span>');
      if (state.selectedProduct) {
        parts.push(
          `<button type="button" class="crumb-btn" data-crumb="cat">${escapeHtml(state.selectedCategory)}</button>`
        );
        parts.push('<span class="crumb-sep">/</span>');
        parts.push(`<span class="crumb-current">${escapeHtml(state.selectedProduct)}</span>`);
      } else {
        parts.push(`<span class="crumb-current">${escapeHtml(state.selectedCategory)}</span>`);
      }
    }

    el.innerHTML = parts.join('');
    el.querySelector('[data-crumb="root"]')?.addEventListener('click', () => {
      state.quickMode = 'all';
      state.selectedCategory = '';
      state.selectedProduct = '';
      renderAll();
    });
    el.querySelector('[data-crumb="cat"]')?.addEventListener('click', () => {
      state.selectedProduct = '';
      renderAll();
    });
  }

  function renderContentTypePills() {
    const wrap = $('content-type-pills');
    // 語音錄音庫本身就是錄音，不需多佔一排「內容性質」膠囊，省出更多空間給錄音清單
    if (state.activeChannel === 'audio') {
      wrap.innerHTML = '';
      wrap.classList.add('hidden');
      return;
    }
    wrap.classList.remove('hidden');
    const defaultTypes = ((window.APP_CONFIG && window.APP_CONFIG.CONTENT_TYPES) || []).filter((t) => t !== '錄音檔');
    const usedTypes = getChannelItems().flatMap((i) => splitMulti(i.contentType)).filter((t) => t !== '錄音檔');
    const allTypes = Array.from(new Set([...defaultTypes, ...usedTypes]));
    wrap.innerHTML =
      `<button type="button" class="pill pill-gold ${!state.selectedContentType ? 'active' : ''}" data-ctype="">全部性質</button>` +
      allTypes
        .map(
          (t) => `
        <button type="button" class="pill pill-gold ${state.selectedContentType === t ? 'active' : ''}" data-ctype="${escapeHtml(t)}">
          ${escapeHtml(t)}
        </button>`
        )
        .join('');

    wrap.querySelectorAll('.pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.selectedContentType = btn.dataset.ctype;
        renderAll();
      });
    });
  }

  // ===== 4. 渲染 3+1 精品社群圖文牆 =====
  function renderStoryWall() {
    const filtered = getFilteredItems();
    $('result-count').textContent = `${filtered.length} 篇`;

    const grid = $('items-grid');
    const empty = $('empty-state');

    if (filtered.length === 0) {
      grid.innerHTML = '';
      grid.classList.add('hidden');
      empty.classList.remove('hidden');
      return;
    }

    empty.classList.add('hidden');
    grid.classList.remove('hidden');

    // 語音錄音庫：改用極簡緊湊 Podcast 條列式版面（手機一屏看 6~7 集，點 ▶ 原地開播！）
    if (state.activeChannel === 'audio') {
      grid.classList.add('podcast-list-mode');
      grid.classList.remove('mobile-two-col');
      renderPodcastList(grid, filtered);
      return;
    }

    grid.classList.remove('podcast-list-mode');
    applyMobileLayoutPreference();

    const q = state.searchQuery.trim();
    const admin = isAdmin();

    grid.innerHTML = filtered
      .map((item) => {
        const imgCount = (item.images || []).length;
        const pdfCoverUrl =
          imgCount === 0 && item.pdfUrl && window.API.extractDriveId(item.pdfUrl)
            ? item.pdfUrl
            : '';
        const coverUrl = imgCount > 0 ? item.images[0] : pdfCoverUrl;
        const isPdfCover = Boolean(pdfCoverUrl);
        const cached = isItemCachedOffline(item);
        const isFav = state.favorites.has(item.id);
        const hasMedia = imgCount > 0 || Boolean(item.pdfUrl);

        // 無照片時套用使用者選擇的 6 款標準雜誌封面背板
        const themeId = getItemCoverTheme(item);
        const quoteExcerpt =
          (item.summary || '').replace(/\s+/g, ' ').trim() || item.title;
        const firstCat = splitMulti(item.category)[0] || '緯宸資料庫';

        const coverPlaceholderHtml = `
          <div class="editorial-quote-cover theme-${escapeHtml(themeId)}">
            <div class="editorial-quote-mark">“</div>
            <div class="editorial-quote-excerpt">${escapeHtml(quoteExcerpt)}</div>
            <div class="editorial-quote-foot">${escapeHtml(firstCat)}</div>
          </div>`;

        const packIdx = state.packSelectedIds.indexOf(item.id);
        const isPackSelected = state.packMode && packIdx >= 0;
        const isPackDisabled = state.packMode && !item.allowShare;

        return `
        <article class="story-card ${state.packMode ? 'pack-selectable' : ''} ${isPackSelected ? 'pack-selected' : ''} ${isPackDisabled ? 'pack-disabled' : ''}" data-id="${escapeHtml(item.id)}">
          <div class="story-cover" data-lazy-cover="${escapeHtml(coverUrl)}" ${isPdfCover ? 'data-pdf-cover="1"' : ''} data-action="open">
            ${coverPlaceholderHtml}
            ${
              state.packMode && item.allowShare
                ? `<div class="pack-check-badge">${isPackSelected ? packIdx + 1 : ''}</div>`
                : ''
            }
            <div class="cover-overlay-top">
              <div>
                ${!state.packMode && item.featured ? `<span class="badge badge-gold">${ICONS.star} 精選</span>` : ''}
              </div>
              <div>
                ${cached && hasMedia ? `<span class="badge badge-offline">${ICONS.check} 可離線</span>` : ''}
              </div>
            </div>
            <div class="cover-overlay-bottom">
              ${imgCount > 0 ? `<span class="badge badge-glass">${ICONS.image} ${imgCount}</span>` : ''}
              ${item.pdfUrl ? `<span class="badge badge-glass">${ICONS.file} PDF</span>` : ''}
              ${(() => {
                const vc = getItemVideos(item).length;
                return vc > 0 ? `<span class="badge badge-glass">${ICONS.video} ${vc > 1 ? vc : '影片'}</span>` : '';
              })()}
              ${(() => {
                const ac = getItemAudios(item).length;
                return ac > 0 ? `<span class="badge badge-glass">${ICONS.mic} ${ac > 1 ? ac : '錄音'}</span>` : '';
              })()}
            </div>
          </div>

          <div class="story-body" data-action="open">
            <div class="story-kicker">
              ${splitMulti(item.category)
                .slice(0, 2)
                .map((c) => `<span class="badge badge-forest">${highlightText(c, q)}</span>`)
                .join('')}
              ${splitMulti(item.contentType)
                .slice(0, 2)
                .map((t) => `<span class="badge badge-sage">${escapeHtml(t)}</span>`)
                .join('')}
            </div>
            <h3 class="story-title">${highlightText(item.title, q)}</h3>
            ${item.summary ? `<p class="story-excerpt">${highlightText(item.summary, q)}</p>` : ''}
            ${
              (item.tags || []).length > 0
                ? `<div class="story-tags">${item.tags
                    .slice(0, 4)
                    .map((t) => `<span class="tag">#${highlightText(t, q)}</span>`)
                    .join('')}</div>`
                : ''
            }
          </div>

          <div class="story-actions">
            <div class="actions-left">
              ${
                item.allowShare
                  ? `<button class="btn btn-line-outline btn-xs" data-action="share-link" type="button" title="分享單篇免密碼連結">${ICONS.link}<span>連結</span></button>`
                  : ''
              }
            </div>
            <div class="actions-right">
              ${
                admin
                  ? `<button class="mini-ico-btn" data-action="edit" type="button" title="快速編輯">${ICONS.edit}</button>`
                  : ''
              }
              <button class="mini-ico-btn ${isFav ? 'active-fav' : ''}" data-action="fav" type="button" title="我的最愛">${ICONS.heart}</button>
            </div>
          </div>
        </article>`;
      })
      .join('');

    grid.querySelectorAll('.story-card').forEach((card) => {
      const item = state.items.find((i) => i.id === card.dataset.id);
      if (!item) return;

      card.querySelectorAll('[data-action="open"]').forEach((el) => {
        el.addEventListener('click', () => {
          if (state.packMode) {
            togglePackSelect(item);
            return;
          }
          openDetailModal(item);
        });
      });
      card.querySelector('[data-action="share-line"]')?.addEventListener('click', (e) => {
        e.stopPropagation();
        window.ShareHelper.shareMediaToLine(item, { onNotify: showToast });
      });
      card.querySelector('[data-action="share-link"]')?.addEventListener('click', (e) => {
        e.stopPropagation();
        window.ShareHelper.sharePublicLinkToLine(item, showToast);
      });
      card.querySelector('[data-action="edit"]')?.addEventListener('click', (e) => {
        e.stopPropagation();
        openEditorModal(item);
      });
      card.querySelector('[data-action="fav"]')?.addEventListener('click', async (e) => {
        e.stopPropagation();
        await toggleFavorite(item.id);
        renderAll();
      });
    });

    hydrateLazyCovers(grid);
  }

  // ===== 4b. 語音錄音庫：極簡 Podcast 條列式渲染 =====
  function renderPodcastList(grid, items) {
    const q = state.searchQuery.trim();
    const admin = isAdmin();

    grid.innerHTML = items
      .map((item) => {
        const audios = getItemAudios(item);
        const firstKey = audios[0] ? window.OfflineDB.normalizeFileKey(audios[0]) : '';
        const resumeSec = firstKey && window.AudioPlayer ? window.AudioPlayer.getTrackProgress(firstKey) : 0;
        const cats = splitMulti(item.category).filter((c) => c !== '語音課程 / 錄音庫');
        const catLabel = cats[0] || '語音課程';
        const tagsStr = (item.tags || []).slice(0, 3).map((t) => `#${t}`).join(' ');
        const isFav = state.favorites.has(item.id);
        const packIdx = state.packSelectedIds.indexOf(item.id);
        const isPackSelected = state.packMode && packIdx >= 0;

        const hasNotes = Boolean((item.summary || '').trim());

        return `
        <article class="podcast-row ${isPackSelected ? 'pack-selected' : ''}" data-id="${escapeHtml(item.id)}" data-audio-key="${escapeHtml(firstKey)}" data-audio-item-id="${escapeHtml(item.id)}">
          ${
            state.packMode && item.allowShare
              ? `<button type="button" class="podcast-play-btn" data-action="pack-pick">${isPackSelected ? packIdx + 1 : '＋'}</button>`
              : `<button type="button" class="podcast-play-btn" data-action="quick-play" aria-label="播放錄音">
                   <svg viewBox="0 0 24 24"><polygon points="6 4 20 12 6 20 6 4"/></svg>
                 </button>`
          }
          <div class="podcast-main" data-action="open">
            <div class="podcast-title-line">
              <span class="podcast-title">${highlightText(item.title, q)}</span>
            </div>
            <div class="podcast-meta-line">
              <span class="podcast-cat-dot">${escapeHtml(catLabel)}</span>
              ${audios.length > 1 ? `<span class="podcast-segs">${audios.length} 段</span>` : ''}
              ${hasNotes ? `<span class="podcast-note-badge">📝 筆記</span>` : ''}
              ${resumeSec > 3 ? `<span class="podcast-resume-badge">上次 ${window.AudioPlayer.formatTime(resumeSec)}</span>` : ''}
            </div>
          </div>
          <div class="podcast-actions">
            ${
              item.allowShare
                ? `<button class="podcast-ico-btn" data-action="share-link" type="button" title="複製錄音分享連結">${ICONS.link}</button>`
                : ''
            }
            <button class="podcast-ico-btn ${isFav ? 'active-fav' : ''}" data-action="fav" type="button" title="我的最愛">${ICONS.heart}</button>
          </div>
        </article>`;
      })
      .join('');

    grid.querySelectorAll('.podcast-row').forEach((row) => {
      const item = state.items.find((i) => i.id === row.dataset.id);
      if (!item) return;

      row.querySelector('[data-action="quick-play"]')?.addEventListener('click', (e) => {
        e.stopPropagation();
        if (window.AudioPlayer?.isCurrentItem && window.AudioPlayer.isCurrentItem(item.id)) {
          window.AudioPlayer.togglePlay();
          return;
        }
        const audios = getItemAudios(item);
        if (audios.length === 0) {
          openDetailModal(item);
          return;
        }
        const playlist = audios.map((u, idx) => ({
          url: u,
          title: audios.length > 1 ? `錄音 ${idx + 1} · ${item.title}` : item.title
        }));
        window.AudioPlayer?.playTrack({
          url: playlist[0].url,
          title: playlist[0].title,
          subtitle: splitMulti(item.category)[0] || '緯宸錄音庫',
          itemId: item.id,
          playlist,
          playlistIdx: 0,
          onNotify: showToast
        });
      });

      row.querySelector('[data-action="pack-pick"]')?.addEventListener('click', (e) => {
        e.stopPropagation();
        togglePackSelect(item);
      });

      row.querySelector('[data-action="open"]')?.addEventListener('click', () => {
        if (state.packMode) {
          togglePackSelect(item);
          return;
        }
        openDetailModal(item);
      });

      row.querySelector('[data-action="share-link"]')?.addEventListener('click', (e) => {
        e.stopPropagation();
        window.ShareHelper.sharePublicLinkToLine(item, showToast);
      });

      row.querySelector('[data-action="edit"]')?.addEventListener('click', (e) => {
        e.stopPropagation();
        openEditorModal(item);
      });

      row.querySelector('[data-action="fav"]')?.addEventListener('click', async (e) => {
        e.stopPropagation();
        await toggleFavorite(item.id);
        renderAll();
      });
    });

    window.AudioPlayer?.syncTrackCards();
  }

  async function hydrateLazyCovers(container) {
    const nodes = container.querySelectorAll('[data-lazy-cover]');
    for (const node of nodes) {
      const url = node.dataset.lazyCover;
      if (!url) continue;
      const isPdfCover = node.dataset.pdfCover === '1';
      const key = window.OfflineDB.normalizeFileKey(url);
      const isCached = state.cachedFileKeys.has(key);

      if (isPdfCover) {
        // PDF 自動抓取 Google Drive 第一頁高畫質縮圖當封面（無需手動截圖！）
        if (!navigator.onLine) continue;
        const pdfThumb = getFastDriveImageUrl(url, 900);
        if (pdfThumb) {
          const img = document.createElement('img');
          img.src = pdfThumb;
          img.alt = '';
          img.loading = 'lazy';
          img.onload = () => {
            if (!node.isConnected) return;
            const quote = node.querySelector('.editorial-quote-cover');
            if (quote) quote.replaceWith(img);
          };
        }
        continue;
      }

      if (!isCached && !navigator.onLine && !url.startsWith('demo://')) continue;

      const mountImg = (src, fallbackFn) => {
        if (!src || !node.isConnected) return;
        const img = document.createElement('img');
        img.src = src;
        img.alt = '';
        img.loading = 'lazy';
        if (fallbackFn) img.onerror = fallbackFn;
        const quote = node.querySelector('.editorial-quote-cover');
        if (quote) quote.replaceWith(img);
      };

      // 若已在離線快取中或為 Demo 圖，直接讀本機 Blob（0ms）
      if (isCached || url.startsWith('demo://')) {
        resolveMediaObjectUrl(url).then((objUrl) => mountImg(objUrl)).catch(() => {});
      } else {
        // 未快取但在線上：優先走 Google 圖片 CDN 極速顯示，失敗再退回 Apps Script 代理
        const fastCdn = getFastDriveImageUrl(url, 900);
        if (fastCdn) {
          mountImg(fastCdn, () => {
            resolveMediaObjectUrl(url)
              .then((objUrl) => {
                const existing = node.querySelector('img');
                if (existing && objUrl) existing.src = objUrl;
              })
              .catch(() => {});
          });
        } else {
          resolveMediaObjectUrl(url).then((objUrl) => mountImg(objUrl)).catch(() => {});
        }
      }
    }
  }

  async function toggleFavorite(id) {
    if (state.favorites.has(id)) {
      state.favorites.delete(id);
      showToast('已從我的最愛移除', 'info', 1800);
    } else {
      state.favorites.add(id);
      showToast('已加入我的最愛', 'success', 1800);
    }
    await window.OfflineDB.setMeta('favorites', Array.from(state.favorites));
  }

  // ===== 5. 離線下載 =====
  async function cacheSingleItem(item) {
    const urls = [...(item.images || [])];
    if (item.pdfUrl) urls.push(item.pdfUrl);
    if (urls.length === 0) {
      showToast('文字內容已自動支援離線查詢', 'info');
      return;
    }

    showToast(`正在下載「${item.title}」的 ${urls.length} 個檔案...`, 'info', 2200);
    let ok = 0;
    for (const u of urls) {
      try {
        if (u === item.pdfUrl) {
          const gd = window.API.extractDriveId(u);
          const apiKey = (window.APP_CONFIG && window.APP_CONFIG.GOOGLE_DRIVE_API_KEY || '').trim();
          const key = window.OfflineDB.normalizeFileKey(u);
          if (gd && apiKey) {
            const res = await fetch(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(gd)}?alt=media&key=${encodeURIComponent(apiKey)}`);
            if (res.ok) {
              const blob = await res.blob();
              await window.OfflineDB.saveFile(u, blob, `${item.title}.pdf`, 'application/pdf');
              ok++;
              continue;
            }
          }
          await window.API.fetchLargeFileChunked(u, { saveToCache: true });
          ok++;
        } else {
          await window.API.fetchFileBlob(u);
          ok++;
        }
      } catch {}
    }
    await refreshCachedKeys();
    if (ok === urls.length) {
      showToast('已離線保存，無網路也能觀看與分享', 'success');
      return true;
    }
    showToast(`部分檔案下載失敗（成功 ${ok}/${urls.length}）`, 'warn');
    return false;
  }

  // ===== 手機單欄 / 雙欄切換 & 智慧搜尋建議 =====
  const LAYOUT_KEY = 'weichen_mobile_layout_v1';
  const RECENT_SEARCH_KEY = 'weichen_recent_searches_v1';
  const DRAFT_KEY = 'weichen_editor_draft_v1';

  function applyMobileLayoutPreference() {
    const mode = localStorage.getItem(LAYOUT_KEY) || '1';
    const grid = $('items-grid');
    const svg = $('layout-toggle-svg');
    const isTwo = mode === '2';
    if (grid) grid.classList.toggle('mobile-two-col', isTwo);
    if (svg) {
      // 雙欄時顯示「切回單欄」圖示；單欄時顯示「切成雙欄小紅書」圖示
      svg.innerHTML = isTwo
        ? '<rect x="4" y="4" width="16" height="7" rx="1.5"/><rect x="4" y="13" width="16" height="7" rx="1.5"/>'
        : '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/>';
    }
  }

  function getRecentSearches() {
    try {
      const arr = JSON.parse(localStorage.getItem(RECENT_SEARCH_KEY) || '[]');
      return Array.isArray(arr) ? arr : [];
    } catch {
      return [];
    }
  }

  function recordRecentSearch(term) {
    const t = String(term || '').trim();
    if (t.length < 1) return;
    const list = getRecentSearches().filter((x) => x !== t);
    list.unshift(t);
    localStorage.setItem(RECENT_SEARCH_KEY, JSON.stringify(list.slice(0, 6)));
  }

  function renderSearchSuggestPanel() {
    const panel = $('search-suggest-panel');
    if (!panel) return;
    const recents = getRecentSearches();

    // 統計資料庫熱門標籤（若標籤少，補上熱門產品名）
    const freq = new Map();
    state.items.forEach((it) => {
      (it.tags || []).forEach((t) => freq.set(t, (freq.get(t) || 0) + 2));
      if (it.product && !String(it.product).startsWith('theme:')) {
        freq.set(it.product, (freq.get(it.product) || 0) + 1);
      }
    });
    const hotTerms = Array.from(freq.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([k]) => k);

    if (recents.length === 0 && hotTerms.length === 0) {
      panel.classList.add('hidden');
      return;
    }

    panel.innerHTML = `
      ${
        recents.length > 0
          ? `<div>
               <div class="suggest-group-head">
                 <span>最近搜尋</span>
                 <button type="button" class="btn-link" id="btn-clear-recent">清除</button>
               </div>
               <div class="suggest-chips">
                 ${recents.map((t) => `<button type="button" class="suggest-chip" data-suggest="${escapeHtml(t)}">${escapeHtml(t)}</button>`).join('')}
               </div>
             </div>`
          : ''
      }
      ${
        hotTerms.length > 0
          ? `<div>
               <div class="suggest-group-head"><span>熱門關鍵字與標籤</span></div>
               <div class="suggest-chips">
                 ${hotTerms.map((t) => `<button type="button" class="suggest-chip hot" data-suggest="${escapeHtml(t)}">#${escapeHtml(t)}</button>`).join('')}
               </div>
             </div>`
          : ''
      }`;

    panel.classList.remove('hidden');

    panel.querySelector('#btn-clear-recent')?.addEventListener('click', (e) => {
      e.stopPropagation();
      localStorage.removeItem(RECENT_SEARCH_KEY);
      renderSearchSuggestPanel();
    });
    panel.querySelectorAll('[data-suggest]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const val = btn.dataset.suggest;
        state.searchQuery = val;
        $('search-input').value = val;
        $('btn-clear-search').classList.remove('hidden');
        recordRecentSearch(val);
        panel.classList.add('hidden');
        renderStoryWall();
      });
    });
  }

  function saveEditorDraft() {
    if (editingTargetItem) return; // 編輯既有資料不覆蓋新文章草稿
    const draft = {
      editorMode: state.editorMode || 'story',
      title: $('edit-title').value,
      product: 'theme:' + ($('edit-cover-theme')?.value || 'forest'),
      category: $('edit-category').value,
      contentType: $('edit-content-type').value,
      tags: $('edit-tags').value,
      summary: $('edit-summary').value,
      images: state.editingImages,
      pdfUrl: $('edit-pdf-url').value,
      videos: state.editingVideos,
      videoUrl: state.editingVideos[0] || '',
      audios: state.editingAudios,
      audioUrl: state.editingAudios[0] || '',
      externalUrl: $('edit-external-url').value,
      featured: $('edit-featured').checked,
      allowShare: $('edit-allow-share').checked,
      savedAt: Date.now()
    };
    const hasMeaningfulContent =
      draft.title.trim() || draft.summary.trim() || (draft.images && draft.images.length > 0);
    if (hasMeaningfulContent) {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    }
  }

  function loadEditorDraft() {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function clearEditorDraft() {
    localStorage.removeItem(DRAFT_KEY);
  }

  function togglePackMode(forceOff = false) {
    state.packMode = forceOff ? false : !state.packMode;
    if (!state.packMode) {
      state.packSelectedIds = [];
      if ($('pack-title-input')) $('pack-title-input').value = '';
    }
    $('btn-pack-mode')?.classList.toggle('active-mode', state.packMode);
    $('pack-bar')?.classList.toggle('hidden', !state.packMode);
    if (isAdmin()) {
      $('fab-add-item')?.classList.toggle('hidden', state.packMode);
    }
    updatePackBarUI();
    renderStoryWall();
  }

  function togglePackSelect(item) {
    if (!item.allowShare) {
      showToast('此篇未開啟「允許公開分享」，無法加入外部合集', 'warn', 2000);
      return;
    }
    const idx = state.packSelectedIds.indexOf(item.id);
    if (idx >= 0) state.packSelectedIds.splice(idx, 1);
    else state.packSelectedIds.push(item.id);
    updatePackBarUI();
    renderStoryWall();
  }

  function updatePackBarUI() {
    const count = state.packSelectedIds.length;
    if ($('pack-count-label')) {
      $('pack-count-label').textContent =
        count > 0 ? `已選 ${count} 篇（依序呈現於合集）` : '已選 0 篇（點擊卡片即可勾選）';
    }
    if ($('btn-pack-share-line')) $('btn-pack-share-line').disabled = count === 0;
    if ($('btn-pack-copy')) $('btn-pack-copy').disabled = count === 0;
  }

  // ===== 6. 詳情彈窗 =====
  async function openDetailModal(item) {
    const badges = $('detail-badges');
    const body = $('detail-body');
    const footer = $('detail-footer');

    badges.innerHTML = [
      ...splitMulti(item.category).map((c) => `<span class="badge badge-forest">${escapeHtml(c)}</span>`),
      ...splitMulti(item.contentType).map((t) => `<span class="badge badge-sage">${escapeHtml(t)}</span>`)
    ].join('');

    body.innerHTML = buildItemDetailHtml(item, false);

    const isAudio = isAudioItem(item);
    const hasMedia = !isAudio && ((item.images || []).length > 0 || Boolean(item.pdfUrl));
    const cached = isItemCachedOffline(item);

    footer.classList.toggle('audio-detail-footer', isAudio);
    footer.innerHTML = isAudio
      ? `
        <button id="detail-fav-btn" class="btn btn-outline btn-xs detail-foot-btn" type="button">
          ${ICONS.heart}<span>${state.favorites.has(item.id) ? '已收藏' : '收藏'}</span>
        </button>
        ${
          isAdmin()
            ? `<button id="detail-feature-btn" class="btn ${item.featured ? 'btn-gold' : 'btn-outline'} btn-xs detail-foot-btn" type="button">${ICONS.star}<span>${item.featured ? '已精選' : '精選'}</span></button>
               <button id="detail-edit-btn" class="btn btn-outline btn-xs detail-foot-btn" type="button">${ICONS.edit}<span>編輯</span></button>
               <button id="detail-delete-btn" class="btn btn-danger-outline btn-xs detail-foot-btn" type="button">${ICONS.trash}<span>刪除</span></button>`
            : ''
        }`
      : `
      <div class="actions-left">
        ${
          hasMedia
            ? `<button id="detail-cache-btn" class="btn btn-sage btn-sm" type="button">
                 ${cached ? ICONS.check + '<span>已離線保存</span>' : ICONS.download + '<span>下載離線看</span>'}
               </button>`
            : ''
        }
        <button id="detail-fav-btn" class="btn btn-outline btn-sm" type="button">
          ${ICONS.heart}<span>${state.favorites.has(item.id) ? '已收藏' : '加入最愛'}</span>
        </button>
      </div>
      <div class="actions-right">
        ${
          isAdmin()
            ? `<button id="detail-feature-btn" class="btn ${item.featured ? 'btn-gold' : 'btn-outline'} btn-sm" type="button">${ICONS.star}<span>${item.featured ? '已精選' : '設精選'}</span></button>
               <button id="detail-edit-btn" class="btn btn-outline btn-sm" type="button">${ICONS.edit}<span>編輯</span></button>
               <button id="detail-delete-btn" class="btn btn-danger-outline btn-sm" type="button">${ICONS.trash}<span>刪除</span></button>`
            : ''
        }
      </div>`;

    $('detail-modal').classList.remove('hidden');
    lockBodyScroll();
    pushModalHistory('detail');

    // 先綁定底部按鈕事件（避免圖片載入中按鈕無反應，也避免快速切換文章時舊文章監聽器誤綁到新文章！）
    const cacheBtn = $('detail-cache-btn');
    cacheBtn?.addEventListener('click', async () => {
      cacheBtn.disabled = true;
      const allOk = await cacheSingleItem(item);
      if (cacheBtn.isConnected) {
        cacheBtn.disabled = false;
        if (allOk) cacheBtn.innerHTML = ICONS.check + '<span>已離線保存</span>';
      }
      renderAll();
    });
    const favBtn = $('detail-fav-btn');
    favBtn?.addEventListener('click', async () => {
      await toggleFavorite(item.id);
      if (favBtn.isConnected) {
        favBtn.innerHTML = `${ICONS.heart}<span>${state.favorites.has(item.id) ? '已收藏' : (isAudio ? '收藏' : '加入最愛')}</span>`;
      }
      renderAll();
    });
    const featBtn = $('detail-feature-btn');
    featBtn?.addEventListener('click', async () => {
      featBtn.disabled = true;
      try {
        const updated = await window.API.saveItem({ ...item, featured: !item.featured });
        item.featured = updated.featured;
        const idx = state.items.findIndex((i) => i.id === updated.id);
        if (idx >= 0) state.items[idx] = updated;
        if (featBtn.isConnected) {
          featBtn.className = isAudio
            ? `btn ${item.featured ? 'btn-gold' : 'btn-outline'} btn-xs detail-foot-btn`
            : `btn ${item.featured ? 'btn-gold' : 'btn-outline'} btn-sm`;
          featBtn.innerHTML = `${ICONS.star}<span>${item.featured ? '已精選' : (isAudio ? '精選' : '設精選')}</span>`;
        }
        renderAll();
        showToast(item.featured ? '已設為精選必看並置頂' : '已取消精選置頂', 'success', 1800);
      } catch (err) {
        showToast('更新失敗：' + err.message, 'error');
      } finally {
        if (featBtn.isConnected) featBtn.disabled = false;
      }
    });
    $('detail-edit-btn')?.addEventListener('click', () => {
      closeDetailModal(true);
      openEditorModal(item, { skipHistoryPush: true });
    });
    $('detail-delete-btn')?.addEventListener('click', async () => {
      await confirmAndDeleteItem(item);
    });

    await wireItemDetailInteractions(body, item, null);
  }

  async function confirmAndDeleteItem(item) {
    const ok = await showConfirmDialog({
      title: '刪除資料',
      message: `確定要刪除「${item.title}」嗎？刪除後將從 Google Sheet 移除，無法復原。`,
      confirmText: '確定刪除'
    });
    if (!ok) return;
    try {
      showToast('正在刪除...', 'info', 1800);
      await window.API.deleteItem(item.id);
      state.items = state.items.filter((i) => i.id !== item.id);
      closeDetailModal();
      closeEditorModal();
      renderAll();
      showToast('已刪除資料', 'success');
    } catch (err) {
      showToast('刪除失敗：' + err.message, 'error');
    }
  }

  // ===== iOS Safari 防滑動卡死鎖定 + 左側邊緣右滑回上一頁手勢 =====
  let savedScrollY = 0;
  let bodyLockActive = false;
  let modalHistoryDepth = 0;
  let ignoreNextPopstate = false;

  function lockBodyScroll() {
    if (bodyLockActive) return;
    savedScrollY = window.scrollY || window.pageYOffset || 0;
    document.body.classList.add('scroll-locked');
    document.body.style.top = `-${savedScrollY}px`;
    bodyLockActive = true;
  }

  function unlockBodyScroll() {
    const anyOpen =
      !$('detail-modal')?.classList.contains('hidden') ||
      !$('editor-modal')?.classList.contains('hidden') ||
      !$('lightbox-modal')?.classList.contains('hidden') ||
      !$('pdf-modal')?.classList.contains('hidden') ||
      $('tree-sidebar')?.classList.contains('open');
    if (anyOpen || !bodyLockActive) return;
    document.body.classList.remove('scroll-locked');
    document.body.style.top = '';
    bodyLockActive = false;
    window.scrollTo(0, savedScrollY);
  }

  function pushModalHistory(tag) {
    try {
      window.history.pushState({ weichenModal: tag }, '');
      modalHistoryDepth++;
    } catch {}
  }

  function popModalHistoryIfNeeded() {
    if (modalHistoryDepth > 0) {
      modalHistoryDepth--;
      try {
        if (window.history.state && window.history.state.weichenModal) {
          ignoreNextPopstate = true;
          window.history.back();
        }
      } catch {}
    }
  }

  function attachEdgeSwipeBack(modalEl, onClose) {
    if (!modalEl) return;
    const dialog = modalEl.querySelector('.modal-dialog');
    if (!dialog) return;

    let tracking = false;
    let decidedHorizontal = false;
    let startX = 0;
    let startY = 0;
    let lastX = 0;
    let startTime = 0;

    modalEl.addEventListener('touchstart', (e) => {
      if (modalEl.classList.contains('hidden')) return;
      if (e.touches.length !== 1) return;
      const target = e.target;
      if (target && (target.closest('input, textarea, select, .gallery-thumbs'))) return;
      const x = e.touches[0].clientX;
      // 左手從螢幕左側邊緣（48px 內）起滑即觸發「回上一頁」手勢
      if (x > 48) return;
      tracking = true;
      decidedHorizontal = false;
      startX = x;
      lastX = x;
      startY = e.touches[0].clientY;
      startTime = Date.now();
    }, { passive: true });

    modalEl.addEventListener('touchmove', (e) => {
      if (!tracking || e.touches.length !== 1) return;
      const curX = e.touches[0].clientX;
      const curY = e.touches[0].clientY;
      const dx = curX - startX;
      const dy = curY - startY;

      if (!decidedHorizontal) {
        if (Math.abs(dy) > 14 && Math.abs(dy) >= Math.abs(dx)) {
          tracking = false;
          return;
        }
        if (dx > 12 && dx > Math.abs(dy) * 1.25) {
          decidedHorizontal = true;
          dialog.style.transition = 'none';
        }
      }

      if (decidedHorizontal) {
        e.preventDefault();
        lastX = curX;
        const clampedDx = Math.max(0, dx);
        dialog.style.transform = `translate3d(${clampedDx}px, 0, 0)`;
        const ratio = Math.max(0.15, 1 - clampedDx / (window.innerWidth * 1.1));
        modalEl.style.backgroundColor = `rgba(20, 26, 23, ${(0.52 * ratio).toFixed(2)})`;
      }
    }, { passive: false });

    const snapBack = () => {
      dialog.style.transition = 'transform 0.2s cubic-bezier(0.22, 1, 0.36, 1)';
      dialog.style.transform = 'translate3d(0, 0, 0)';
      modalEl.style.backgroundColor = '';
      setTimeout(() => {
        dialog.style.transition = '';
        dialog.style.transform = '';
      }, 210);
    };

    const finishSwipe = () => {
      if (!tracking) return;
      tracking = false;
      if (!decidedHorizontal) return;
      decidedHorizontal = false;

      const dx = lastX - startX;
      const elapsed = Math.max(1, Date.now() - startTime);
      const velocity = dx / elapsed;

      if (dx > 72 || (dx > 36 && velocity > 0.35)) {
        dialog.style.transition = 'transform 0.18s ease-out';
        dialog.style.transform = 'translate3d(100%, 0, 0)';
        modalEl.style.backgroundColor = 'rgba(20, 26, 23, 0)';
        setTimeout(() => {
          dialog.style.transition = '';
          dialog.style.transform = '';
          modalEl.style.backgroundColor = '';
          onClose();
        }, 175);
      } else {
        snapBack();
      }
    };

    modalEl.addEventListener('touchend', finishSwipe, { passive: true });
    modalEl.addEventListener('touchcancel', () => {
      if (!tracking) return;
      tracking = false;
      if (decidedHorizontal) {
        decidedHorizontal = false;
        snapBack();
      }
    }, { passive: true });
  }

  // 剛上傳影片的本機即時預覽 Blob URL（免等 Drive 縮圖轉檔，上傳完 0 秒可預覽）
  const localVideoPreviewMap = new Map();

  // ===== 分享前挑選照片與影片（可自由勾選要傳哪幾張照片、哪幾支影片到 LINE） =====
  function openSharePicker(item, publicContext = null) {
    const images = item.images || [];
    const videos = getItemVideos(item);
    if (images.length === 0 && videos.length === 0) return;
    document.getElementById('share-picker-modal')?.remove();

    const selectedImgs = new Set(images.map((_, i) => i));
    const selectedVids = new Set(videos.map((_, i) => i));
    const hasBoth = images.length > 0 && videos.length > 0;
    const apiKey = (window.APP_CONFIG && window.APP_CONFIG.GOOGLE_DRIVE_API_KEY || '').trim();

    const wrap = document.createElement('div');
    wrap.id = 'share-picker-modal';
    wrap.className = 'share-picker-backdrop';
    wrap.innerHTML = `
      <div class="share-picker-sheet" role="dialog" aria-modal="true">
        <div class="share-picker-head">
          <div>
            <div class="share-picker-title">選擇要分享的${hasBoth ? '照片與影片' : videos.length > 0 ? '影片' : '照片'}</div>
            <div class="share-picker-sub">點縮圖即可勾選 / 取消，只傳送你選中的項目</div>
          </div>
          <button type="button" class="icon-btn" data-sp="close" aria-label="關閉">✕</button>
        </div>
        <div class="share-picker-tools">
          <button type="button" class="btn btn-outline btn-xs" data-sp="all">全選</button>
          <button type="button" class="btn btn-outline btn-xs" data-sp="none">全不選</button>
          ${hasBoth ? '<button type="button" class="btn btn-outline btn-xs" data-sp="only-img">只選照片</button><button type="button" class="btn btn-outline btn-xs" data-sp="only-vid">只選影片</button>' : ''}
        </div>
        <div class="share-picker-scroll">
          ${
            images.length > 0
              ? `${hasBoth ? `<div class="share-picker-sec-label">📷 照片（${images.length} 張）</div>` : ''}
                 <div class="share-picker-grid">
                   ${images
                     .map(
                       (u, i) => `
                     <button type="button" class="share-pick-cell is-on" data-pick-img="${i}">
                       <img src="${escapeHtml(getFastDriveImageUrl(u, 400) || '')}" alt="" loading="lazy" data-raw="${escapeHtml(u)}" />
                       <span class="share-pick-check">✓</span>
                       <span class="share-pick-num">${i + 1}</span>
                     </button>`
                     )
                     .join('')}
                 </div>`
              : ''
          }
          ${
            videos.length > 0
              ? `<div class="share-picker-sec-label">🎬 影片（${videos.length} 支）</div>
                 <div class="share-picker-grid">
                   ${videos
                     .map((vUrl, i) => {
                       const yt = extractYouTubeId(vUrl);
                       const gd = !yt ? window.API.extractDriveId(vUrl) : '';
                       const thumb = yt
                         ? `https://i.ytimg.com/vi/${escapeHtml(yt)}/hqdefault.jpg`
                         : gd
                         ? `https://lh3.googleusercontent.com/d/${escapeHtml(gd)}=w400`
                         : '';
                       const streamFallback = gd && apiKey
                         ? `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(gd)}?alt=media&key=${encodeURIComponent(apiKey)}`
                         : '';
                       return `
                       <button type="button" class="share-pick-cell share-pick-vid is-on" data-pick-vid="${i}">
                         ${
                           thumb
                             ? `<img src="${thumb}" alt="" loading="lazy" data-vid-fallback="${escapeHtml(streamFallback)}" />`
                             : '<div class="share-vid-placeholder">🎬</div>'
                         }
                         <span class="share-pick-play">▶</span>
                         <span class="share-pick-check">✓</span>
                         <span class="share-pick-num">影片 ${i + 1}</span>
                       </button>`;
                     })
                     .join('')}
                 </div>`
              : ''
          }
        </div>
        <div class="share-picker-foot">
          <button type="button" class="btn btn-line btn-block" data-sp="go">${ICONS.share}<span></span></button>
        </div>
      </div>`;
    document.body.appendChild(wrap);

    // 照片縮圖快取/備援
    wrap.querySelectorAll('img[data-raw]').forEach((img) => {
      const raw = img.dataset.raw;
      const key = window.OfflineDB.normalizeFileKey(raw);
      const useLocal = !img.getAttribute('src') || state.cachedFileKeys.has(key) || raw.startsWith('demo://');
      const fallback = () =>
        resolveMediaObjectUrl(raw, publicContext).then((u) => { if (u) img.src = u; }).catch(() => {});
      if (useLocal) fallback();
      else img.onerror = fallback;
    });

    // 影片縮圖若 Drive 還在轉檔，退回原生 <video> 首幀
    wrap.querySelectorAll('img[data-vid-fallback]').forEach((img) => {
      img.onerror = () => {
        const stream = img.dataset.vidFallback;
        if (stream) {
          const v = document.createElement('video');
          v.src = stream + '#t=0.5';
          v.muted = true;
          v.playsInline = true;
          v.preload = 'metadata';
          img.replaceWith(v);
        } else {
          const ph = document.createElement('div');
          ph.className = 'share-vid-placeholder';
          ph.textContent = '🎬';
          img.replaceWith(ph);
        }
      };
    });

    const goBtn = wrap.querySelector('[data-sp="go"]');
    const refresh = () => {
      wrap.querySelectorAll('[data-pick-img]').forEach((cell) => {
        cell.classList.toggle('is-on', selectedImgs.has(Number(cell.dataset.pickImg)));
      });
      wrap.querySelectorAll('[data-pick-vid]').forEach((cell) => {
        cell.classList.toggle('is-on', selectedVids.has(Number(cell.dataset.pickVid)));
      });
      const ic = selectedImgs.size;
      const vc = selectedVids.size;
      let label = '請至少勾選 1 個項目';
      if (ic > 0 && vc > 0) label = `分享 ${ic} 張照片＋${vc} 支影片到 LINE`;
      else if (ic > 0) label = `分享 ${ic} 張照片到 LINE`;
      else if (vc > 0) label = `分享 ${vc} 支影片到 LINE`;
      goBtn.querySelector('span').textContent = label;
      goBtn.disabled = ic + vc === 0;
    };
    const close = () => wrap.remove();

    wrap.addEventListener('click', (e) => {
      if (e.target === wrap) close();
    });
    wrap.querySelector('[data-sp="close"]').addEventListener('click', close);
    wrap.querySelector('[data-sp="all"]').addEventListener('click', () => {
      images.forEach((_, i) => selectedImgs.add(i));
      videos.forEach((_, i) => selectedVids.add(i));
      refresh();
    });
    wrap.querySelector('[data-sp="none"]').addEventListener('click', () => {
      selectedImgs.clear();
      selectedVids.clear();
      refresh();
    });
    wrap.querySelector('[data-sp="only-img"]')?.addEventListener('click', () => {
      images.forEach((_, i) => selectedImgs.add(i));
      selectedVids.clear();
      refresh();
    });
    wrap.querySelector('[data-sp="only-vid"]')?.addEventListener('click', () => {
      selectedImgs.clear();
      videos.forEach((_, i) => selectedVids.add(i));
      refresh();
    });
    wrap.querySelectorAll('[data-pick-img]').forEach((cell) => {
      cell.addEventListener('click', () => {
        const i = Number(cell.dataset.pickImg);
        if (selectedImgs.has(i)) selectedImgs.delete(i);
        else selectedImgs.add(i);
        refresh();
      });
    });
    wrap.querySelectorAll('[data-pick-vid]').forEach((cell) => {
      cell.addEventListener('click', () => {
        const i = Number(cell.dataset.pickVid);
        if (selectedVids.has(i)) selectedVids.delete(i);
        else selectedVids.add(i);
        refresh();
      });
    });
    goBtn.addEventListener('click', () => {
      if (selectedImgs.size + selectedVids.size === 0) return;
      const pickedImgs = images.filter((_, i) => selectedImgs.has(i));
      const pickedVids = videos.filter((_, i) => selectedVids.has(i));
      close();
      window.ShareHelper.shareMediaToLine(item, {
        publicContext,
        onNotify: showToast,
        selectedUrls: pickedImgs,
        selectedVideos: pickedVids
      });
    });

    refresh();
  }

  function closeDetailModal(fromPopState = false) {
    const modal = $('detail-modal');
    if (modal.classList.contains('hidden')) return;
    // 關閉詳情頁時立刻停止所有影片與 iframe 播放，避免背景殘留聲音
    modal.querySelectorAll('video').forEach((v) => {
      try {
        v.pause();
        v.removeAttribute('src');
        v.load();
      } catch {}
    });
    modal.querySelectorAll('iframe').forEach((f) => {
      try {
        f.src = 'about:blank';
        f.remove();
      } catch {}
    });
    modal.classList.add('hidden');
    unlockBodyScroll();
    if (!fromPopState) popModalHistoryIfNeeded();
  }

  function buildVideoPosterHtml(url, title) {
    const yt = extractYouTubeId(url);
    const gd = !yt ? window.API.extractDriveId(url) : '';
    const thumbSrc = yt
      ? `https://i.ytimg.com/vi/${escapeHtml(yt)}/hqdefault.jpg`
      : gd
      ? `https://lh3.googleusercontent.com/d/${escapeHtml(gd)}=w960`
      : '';

    if (!yt && !gd) {
      return `<div class="video-offline-note"><a class="btn btn-outline btn-sm" href="${escapeHtml(url)}" target="_blank" rel="noopener">開啟外部影片連結</a></div>`;
    }

    return `
      <div class="video-poster" data-play-video-url="${escapeHtml(url)}">
        ${thumbSrc ? `<img src="${thumbSrc}" alt="${escapeHtml(title)}" loading="lazy" onerror="this.style.display='none'" />` : ''}
        <div class="video-play-overlay">
          <div class="video-play-circle">
            <svg viewBox="0 0 24 24"><polygon points="6 4 20 12 6 20 6 4"/></svg>
          </div>
          <span class="video-play-hint">點擊播放${yt ? ' YouTube ' : ' '}影片</span>
        </div>
      </div>
      ${
        gd
          ? `<a class="video-fallback-link" href="${escapeHtml(url)}" target="_blank" rel="noopener">於 Google Drive 全螢幕開啟（載入最穩定）</a>`
          : ''
      }`;
  }

  function mountVideoIframeInto(stageEl, url, title, forceIframe = false) {
    if (!stageEl) return;
    if (!navigator.onLine) {
      stageEl.innerHTML = '<div class="video-offline-note">目前處於離線狀態，連網後即可於頁內直接播放影片</div>';
      return;
    }
    const yt = extractYouTubeId(url);
    const gd = !yt ? window.API.extractDriveId(url) : '';
    const apiKey = (window.APP_CONFIG && window.APP_CONFIG.GOOGLE_DRIVE_API_KEY || '').trim();

    // Google Drive 影片：有 API Key 時優先用原生 HTML5 <video> 邊下邊播（明亮清晰、直式影片不壓扁、告別手機黑屏 iframe！）
    if (gd && apiKey && !forceIframe) {
      const streamUrl = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(gd)}?alt=media&key=${encodeURIComponent(apiKey)}`;
      const posterUrl = `https://lh3.googleusercontent.com/d/${encodeURIComponent(gd)}=w960`;
      stageEl.innerHTML = `
        <div class="native-video-wrap">
          <video class="native-video-player" controls autoplay playsinline preload="metadata" poster="${posterUrl}" src="${streamUrl}"></video>
        </div>
        <a class="video-fallback-link" href="${escapeHtml(url)}" target="_blank" rel="noopener">於 Google Drive 全螢幕開啟</a>`;
      const vid = stageEl.querySelector('video');
      if (vid) {
        vid.addEventListener('error', () => {
          mountVideoIframeInto(stageEl, url, title, true);
        }, { once: true });
      }
      return;
    }

    const src = yt
      ? `https://www.youtube.com/embed/${escapeHtml(yt)}?rel=0&autoplay=1`
      : gd
      ? `https://drive.google.com/file/d/${escapeHtml(gd)}/preview`
      : '';
    if (!src) {
      stageEl.innerHTML = `<div class="video-offline-note"><a class="btn btn-outline btn-sm" href="${escapeHtml(url)}" target="_blank" rel="noopener">開啟外部影片連結</a></div>`;
      return;
    }

    stageEl.innerHTML = `
      <div class="video-aspect">
        <div class="video-loading-overlay">
          <div class="spinner-ring"></div>
          <span>正在緩衝載入影片...</span>
        </div>
        <iframe src="${src}" title="${escapeHtml(title)}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen></iframe>
      </div>
      ${
        gd
          ? `<a class="video-fallback-link" href="${escapeHtml(url)}" target="_blank" rel="noopener">若手機載入較慢，點此改於 Google Drive 全螢幕開啟</a>`
          : ''
      }`;

    const iframe = stageEl.querySelector('iframe');
    const loader = stageEl.querySelector('.video-loading-overlay');
    if (iframe && loader) {
      iframe.addEventListener('load', () => loader.remove(), { once: true });
      setTimeout(() => loader.remove(), 6000);
    }
  }

  function buildItemDetailHtml(item, isPublicView, options = {}) {
    const { hideFooterCard = false } = options;
    const isAudio = isAudioItem(item);
    const imgCount = isAudio ? 0 : (item.images || []).length;
    const videos = isAudio ? [] : getItemVideos(item);
    const audios = getItemAudios(item);
    const canEditMemo = !isPublicView && isAdmin();

    return `
      <div class="detail-title-row">
        <h2 class="detail-title">${escapeHtml(item.title)}</h2>
        ${
          isAudio && !isPublicView && item.allowShare
            ? `<button class="mini-ico-btn detail-link-ico" data-detail-act="share-link" type="button" title="分享錄音連結">${ICONS.link}</button>`
            : ''
        }
      </div>

      ${
        imgCount > 0
          ? `<div class="detail-gallery">
               <div class="gallery-main" id="detail-gallery-main">
                 <div class="skel" style="width:100%;height:100%;border-radius:0"></div>
               </div>
               ${imgCount > 1 && imgCount <= 12 ? '<div class="gallery-dots" id="detail-gallery-dots"></div>' : ''}
               ${imgCount > 1 ? '<div class="gallery-thumbs" id="detail-gallery-thumbs"></div>' : ''}
             </div>`
          : ''
      }

      ${
        audios.length > 0
          ? `<div class="detail-audio-box" id="detail-audio-box">
               ${audios
                 .map((aUrl, idx) => {
                   const key = window.OfflineDB.normalizeFileKey(aUrl);
                   const resumeSec = window.AudioPlayer ? window.AudioPlayer.getTrackProgress(key) : 0;
                   const subText =
                     resumeSec > 3
                       ? `上次聽到 ${window.AudioPlayer.formatTime(resumeSec)} · 點擊接續背景播放`
                       : '支援背景播放・倍速・鎖屏控制';
                   return `
                   <div class="audio-track-card" data-audio-key="${escapeHtml(key)}">
                     <div class="audio-track-left" data-play-audio-idx="${idx}">
                       <button type="button" class="audio-track-play" aria-label="播放錄音">
                         <svg viewBox="0 0 24 24"><polygon points="6 4 20 12 6 20 6 4"/></svg>
                       </button>
                       <div class="audio-track-info">
                         <div class="audio-track-title">${audios.length > 1 ? `第 ${idx + 1} 段錄音` : '點擊播放錄音'}</div>
                         <div class="audio-track-sub" data-default-sub="${escapeHtml(subText)}">${subText}</div>
                       </div>
                     </div>
                     <a class="audio-track-ext-ico" href="${escapeHtml(aUrl)}" target="_blank" rel="noopener" title="於 Google Drive 雲端開啟" aria-label="於 Google Drive 雲端開啟">
                       <svg viewBox="0 0 24 24" class="svg-ico-sm"><path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z"/></svg>
                     </a>
                   </div>`;
                 })
                 .join('')}
             </div>`
          : ''
      }

      ${
        videos.length > 0
          ? `<div class="detail-video-box" id="detail-video-box">
               ${
                 videos.length > 1
                   ? `<div class="video-tab-bar" id="detail-video-tabs">
                        ${videos
                          .map(
                            (_, idx) =>
                              `<button type="button" class="video-tab-btn ${idx === 0 ? 'active' : ''}" data-video-tab="${idx}">影片 ${idx + 1}</button>`
                          )
                          .join('')}
                      </div>`
                   : ''
               }
               <div id="detail-video-stage">
                 ${
                   navigator.onLine
                     ? buildVideoPosterHtml(videos[0], item.title)
                     : '<div class="video-offline-note">目前處於離線狀態，連網後即可於頁內直接播放影片</div>'
                 }
               </div>
             </div>`
          : ''
      }

      ${
        isAudio
          ? `<div class="detail-story-box detail-memo-box" id="detail-memo-box">
               <div class="detail-story-head">
                 <span>📝 重點備忘錄${item.summary ? '（點時間可秒跳）' : ''}</span>
                 <div class="memo-head-actions">
                   ${item.summary ? `<button class="btn btn-outline btn-xs" data-detail-act="copy-memo" type="button">${ICONS.copy}<span>複製重點</span></button>` : ''}
                   ${canEditMemo ? `<button class="btn btn-sage btn-xs" data-detail-act="toggle-memo-edit" type="button">${item.summary ? '編輯筆記' : '＋ 寫重點'}</button>` : ''}
                 </div>
               </div>
               <div id="audio-memo-view">
                 ${
                   item.summary
                     ? `<p class="detail-story-text">${renderStoryWithTimestamps(item.summary, true)}</p>`
                     : `<p class="memo-empty-hint">${canEditMemo ? '點右上角「＋ 寫重點」，邊聽錄音邊記錄金句，支援一鍵插入時間點秒跳！' : '這堂錄音尚未填寫重點備忘錄。'}</p>`
                 }
               </div>
               ${
                 canEditMemo
                   ? `<div id="audio-memo-editor" class="audio-memo-editor hidden">
                        <div class="memo-toolbar">
                          <button type="button" class="btn btn-gold-soft btn-xs" data-detail-act="insert-audio-time">⏱ 插入目前時間</button>
                          <span class="memo-tip">存檔後點時間即可秒跳</span>
                        </div>
                        <textarea id="audio-memo-textarea" class="textarea memo-textarea" rows="5" placeholder="記錄核心重點、老師金句或行動筆記...">${escapeHtml(item.summary || '')}</textarea>
                        <div class="memo-editor-actions">
                          <button type="button" class="btn btn-ghost btn-xs" data-detail-act="cancel-memo">取消</button>
                          <button type="button" class="btn btn-primary btn-xs" data-detail-act="save-memo">儲存備忘錄</button>
                        </div>
                      </div>`
                   : ''
               }
             </div>`
          : item.summary
          ? `<div class="detail-story-box">
               <div class="detail-story-head">
                 <span>故事與重點說明</span>
                 <button class="btn btn-outline btn-xs" data-detail-act="copy-text" type="button">${ICONS.copy}<span>複製文案</span></button>
               </div>
               <p class="detail-story-text">${renderStoryWithTimestamps(item.summary, false)}</p>
             </div>`
          : ''
      }

      ${
        item.pdfUrl || item.externalUrl
          ? `<div class="detail-resources">
               ${item.pdfUrl ? `<button class="btn btn-primary btn-sm" data-detail-act="open-pdf" type="button">${ICONS.file}<span>開啟 PDF 文件（可離線）</span></button>` : ''}
               ${item.externalUrl ? `<a class="btn btn-outline btn-sm" href="${escapeHtml(item.externalUrl)}" target="_blank" rel="noopener">${ICONS.link}<span>開啟參考網頁</span></a>` : ''}
             </div>`
          : ''
      }

      ${
        (item.tags || []).length > 0
          ? `<div class="story-tags" style="margin-bottom:16px">
               ${item.tags.map((t) => `<span class="tag">#${escapeHtml(t)}</span>`).join('')}
             </div>`
          : ''
      }

      ${
        !isAudio
          ? `<div class="detail-share-panel">
               <div class="detail-share-title">分享這篇資料</div>
               <div class="detail-share-hint">發送圖片／影片時會自動複製文字，在 LINE 送出後直接「貼上」即可帶入文案</div>
               <div class="detail-share-btns">
                 <button class="btn btn-line btn-sm" data-detail-act="share-media" type="button">
                   ${ICONS.share}<span>${
                     imgCount > 0 && videos.length > 0
                       ? `發送照片(${imgCount})／影片(${videos.length})`
                       : imgCount > 0
                       ? `發送圖片到 LINE (${imgCount}張)`
                       : videos.length > 0
                       ? `發送影片到 LINE (${videos.length}支)`
                       : '發送文字到 LINE'
                   }</span>
                 </button>
                 ${
                   !isPublicView && item.allowShare
                     ? `<button class="btn btn-line-outline btn-sm" data-detail-act="share-link" type="button">${ICONS.link}<span>分享整篇圖文網頁</span></button>
                        <button class="btn btn-outline btn-sm" data-detail-act="copy-link" type="button">${ICONS.copy}<span>複製網址</span></button>`
                     : !isPublicView
                     ? `<span class="badge badge-muted">${ICONS.lock} 此篇僅限內部檢視</span>`
                     : ''
                 }
               </div>
             </div>`
          : ''
      }

      ${
        isPublicView && !hideFooterCard
          ? `<div class="public-footer-card">
               <img src="./icons/icon-192.png" alt="" class="public-footer-icon" />
               <div>
                 <div class="public-footer-title">緯宸精選分享</div>
                 <div class="public-footer-desc">想了解更多使用細節或真實體驗，歡迎直接回覆 LINE 聊聊！</div>
               </div>
             </div>`
          : ''
      }
    `;
  }

  async function wireItemDetailInteractions(container, item, publicContext) {
    const images = item.images || [];
    if (images.length > 0) {
      const mainBox = container.querySelector('#detail-gallery-main');
      const thumbsBox = container.querySelector('#detail-gallery-thumbs');
      const dotsBox = container.querySelector('#detail-gallery-dots');
      const resolvedUrls = new Array(images.length).fill('');
      let activeIdx = 0;

      const stepGallery = (delta) => {
        if (images.length <= 1) return;
        activeIdx = (activeIdx + delta + images.length) % images.length;
        renderActive();
      };

      // 立即決定每張圖的最快來源（優先本機快取 -> Google 圖片 CDN 極速直載 -> Apps Script 備援）
      const prepareSingleImage = async (rawUrl) => {
        const key = window.OfflineDB.normalizeFileKey(rawUrl);
        if (state.objectUrlMap.has(key)) {
          return state.objectUrlMap.get(key);
        }
        if (state.cachedFileKeys.has(key) || rawUrl.startsWith('demo://')) {
          return await resolveMediaObjectUrl(rawUrl, publicContext);
        }
        if (navigator.onLine) {
          const fastCdn = getFastDriveImageUrl(rawUrl, 1400);
          if (fastCdn) return fastCdn;
        }
        return await resolveMediaObjectUrl(rawUrl, publicContext);
      };

      const renderActive = () => {
        if (!mainBox) return;
        const src = resolvedUrls[activeIdx];
        if (!src) {
          mainBox.innerHTML = '<div class="skel" style="width:100%;height:100%;border-radius:0"></div>';
          return;
        }
        const img = document.createElement('img');
        img.src = src;
        img.alt = item.title;
        img.onerror = async () => {
          if (!src.startsWith('blob:')) {
            try {
              const fallbackUrl = await resolveMediaObjectUrl(images[activeIdx], publicContext);
              if (fallbackUrl) {
                resolvedUrls[activeIdx] = fallbackUrl;
                img.src = fallbackUrl;
              }
            } catch {}
          }
        };
        mainBox.innerHTML = '';
        mainBox.appendChild(img);

        if (images.length > 1) {
          const counter = document.createElement('span');
          counter.className = 'gallery-counter-pill';
          counter.textContent = `${activeIdx + 1} / ${images.length}`;
          mainBox.appendChild(counter);

          const prevBtn = document.createElement('button');
          prevBtn.type = 'button';
          prevBtn.className = 'gallery-arrow prev';
          prevBtn.setAttribute('aria-label', '上一張');
          prevBtn.textContent = '‹';
          prevBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            stepGallery(-1);
          });

          const nextBtn = document.createElement('button');
          nextBtn.type = 'button';
          nextBtn.className = 'gallery-arrow next';
          nextBtn.setAttribute('aria-label', '下一張');
          nextBtn.textContent = '›';
          nextBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            stepGallery(1);
          });

          mainBox.appendChild(prevBtn);
          mainBox.appendChild(nextBtn);
        }

        if (thumbsBox) {
          thumbsBox.querySelectorAll('.gallery-thumb').forEach((t, i) => {
            t.classList.toggle('active', i === activeIdx);
          });
        }
        if (dotsBox) {
          dotsBox.querySelectorAll('.gallery-dot').forEach((d, i) => {
            d.classList.toggle('active', i === activeIdx);
          });
        }
      };

      if (mainBox) {
        let touchStartX = 0;
        let touchStartY = 0;
        let multiTouch = false;
        let didSwipe = false;
        mainBox.addEventListener('touchstart', (e) => {
          if (e.touches.length > 1) {
            multiTouch = true;
            return;
          }
          multiTouch = false;
          touchStartX = e.touches[0].clientX;
          touchStartY = e.touches[0].clientY;
          didSwipe = false;
        }, { passive: true });
        mainBox.addEventListener('touchend', (e) => {
          // 保留左側 48px 給「左滑回上一頁」，略過多指縮放，且僅在明確水平滑動時換圖
          if (multiTouch || touchStartX <= 48) return;
          const dx = e.changedTouches[0].clientX - touchStartX;
          const dy = e.changedTouches[0].clientY - touchStartY;
          if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) {
            didSwipe = true;
            stepGallery(dx > 0 ? -1 : 1);
          }
        }, { passive: true });

        mainBox.addEventListener('click', () => {
          if (didSwipe) {
            didSwipe = false;
            return;
          }
          const ready = resolvedUrls.filter(Boolean);
          if (ready.length > 0) {
            const mappedIdx = Math.max(0, ready.indexOf(resolvedUrls[activeIdx]));
            window.MediaViewer.openLightbox(ready, mappedIdx);
          }
        });
      }

      if (dotsBox) {
        dotsBox.innerHTML = images
          .map((_, idx) => `<span class="gallery-dot ${idx === 0 ? 'active' : ''}"></span>`)
          .join('');
      }

      if (thumbsBox) {
        thumbsBox.innerHTML = images
          .map((_, idx) => `<div class="gallery-thumb ${idx === 0 ? 'active' : ''}" data-idx="${idx}"></div>`)
          .join('');
        thumbsBox.querySelectorAll('.gallery-thumb').forEach((t) => {
          t.addEventListener('click', () => {
            activeIdx = Number(t.dataset.idx);
            renderActive();
          });
        });
      }

      // 並行載入所有圖片，第 1 張就緒立刻顯示（不再讓使用者傻等 8 張全部跑完！）
      await Promise.allSettled(
        images.map(async (rawUrl, idx) => {
          try {
            const src = await prepareSingleImage(rawUrl, idx);
            if (!src) return;
            resolvedUrls[idx] = src;
            if (idx === activeIdx) renderActive();
            if (thumbsBox) {
              const slot = thumbsBox.querySelector(`.gallery-thumb[data-idx="${idx}"]`);
              if (slot) {
                const tImg = document.createElement('img');
                tImg.src = src;
                tImg.alt = '';
                tImg.loading = 'lazy';
                tImg.onerror = async () => {
                  if (!src.startsWith('blob:')) {
                    try {
                      const fb = await resolveMediaObjectUrl(rawUrl, publicContext);
                      if (fb) {
                        resolvedUrls[idx] = fb;
                        tImg.src = fb;
                      }
                    } catch {}
                  }
                };
                slot.innerHTML = '';
                slot.appendChild(tImg);
              }
            }
          } catch {}
        })
      );

      if (!resolvedUrls.some(Boolean) && mainBox) {
        mainBox.innerHTML = '<div class="loading-box" style="color:#cbd5e1">目前離線且照片尚未下載到本機</div>';
      }
    }

    // 影片封面點擊播放 & 多支影片頁籤切換
    const videos = getItemVideos(item);
    const videoTabs = container.querySelector('#detail-video-tabs');
    const videoStage = container.querySelector('#detail-video-stage');
    const bindPosterPlay = () => {
      const poster = videoStage?.querySelector('[data-play-video-url]');
      if (poster) {
        poster.addEventListener('click', () => {
          mountVideoIframeInto(videoStage, poster.dataset.playVideoUrl, item.title);
        });
      }
    };
    bindPosterPlay();

    if (videoTabs && videoStage && videos.length > 1) {
      videoTabs.querySelectorAll('[data-video-tab]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.dataset.videoTab);
          const url = videos[idx];
          if (!url) return;
          videoTabs.querySelectorAll('[data-video-tab]').forEach((b) => b.classList.toggle('active', b === btn));
          if (!navigator.onLine) {
            videoStage.innerHTML = '<div class="video-offline-note">目前處於離線狀態，連網後即可於頁內直接播放影片</div>';
            return;
          }
          videoStage.innerHTML = buildVideoPosterHtml(url, item.title);
          bindPosterPlay();
        });
      });
    }

    // 錄音播放卡片 & 內文時間軸秒跳（多段自動連播）
    const audios = getItemAudios(item);
    if (audios.length > 0 && window.AudioPlayer) {
      window.AudioPlayer.syncTrackCards();
      const playlist = audios.map((u, i) => ({
        url: u,
        title: audios.length > 1 ? `錄音 ${i + 1} · ${item.title}` : item.title
      }));
      container.querySelectorAll('[data-play-audio-idx]').forEach((el) => {
        el.addEventListener('click', () => {
          const idx = Number(el.dataset.playAudioIdx);
          const entry = playlist[idx];
          if (!entry) return;
          window.AudioPlayer.playTrack({
            url: entry.url,
            title: entry.title,
            subtitle: splitMulti(item.category)[0] || '緯宸錄音庫',
            itemId: item.id,
            publicContext,
            playlist,
            playlistIdx: idx,
            onNotify: showToast
          });
        });
      });

      const bindTimestamps = (scopeEl) => {
        scopeEl?.querySelectorAll('[data-seek-sec]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const sec = Number(btn.dataset.seekSec);
            window.AudioPlayer.seekToSeconds(
              sec,
              {
                url: audios[0],
                title: item.title,
                subtitle: splitMulti(item.category)[0] || '緯宸錄音庫',
                itemId: item.id,
                publicContext,
                playlist,
                playlistIdx: 0
              },
              showToast
            );
          });
        });
      };
      bindTimestamps(container);

      // 錄音頁內「聽課重點備忘錄」互動（免跳頁直接寫筆記、一鍵插時間點、一鍵複製）
      const memoView = container.querySelector('#audio-memo-view');
      const memoEditor = container.querySelector('#audio-memo-editor');
      const memoTextarea = container.querySelector('#audio-memo-textarea');
      const toggleMemoBtn = container.querySelector('[data-detail-act="toggle-memo-edit"]');

      const setMemoEditing = (editing) => {
        if (!memoView || !memoEditor) return;
        memoView.classList.toggle('hidden', editing);
        memoEditor.classList.toggle('hidden', !editing);
        if (toggleMemoBtn) {
          toggleMemoBtn.textContent = editing ? '收起編輯' : (item.summary ? '編輯筆記' : '＋ 寫重點');
        }
        if (editing && memoTextarea) {
          memoTextarea.focus();
          memoTextarea.setSelectionRange(memoTextarea.value.length, memoTextarea.value.length);
        }
      };

      toggleMemoBtn?.addEventListener('click', () => {
        const isEditingNow = memoEditor && !memoEditor.classList.contains('hidden');
        setMemoEditing(!isEditingNow);
      });

      container.querySelector('[data-detail-act="cancel-memo"]')?.addEventListener('click', () => {
        if (memoTextarea) memoTextarea.value = item.summary || '';
        setMemoEditing(false);
      });

      container.querySelector('[data-detail-act="insert-audio-time"]')?.addEventListener('click', () => {
        if (!memoTextarea) return;
        const sec = window.AudioPlayer?.getCurrentTime ? window.AudioPlayer.getCurrentTime(item.id) : -1;
        const stamp = sec >= 0 ? `[${window.AudioPlayer.formatTime(sec)}] ` : '[00:00] ';
        const start = memoTextarea.selectionStart ?? memoTextarea.value.length;
        const end = memoTextarea.selectionEnd ?? memoTextarea.value.length;
        const needNewline = start > 0 && memoTextarea.value[start - 1] !== '\n' ? '\n' : '';
        const insertStr = needNewline + stamp;
        memoTextarea.value = memoTextarea.value.slice(0, start) + insertStr + memoTextarea.value.slice(end);
        memoTextarea.focus();
        const pos = start + insertStr.length;
        memoTextarea.setSelectionRange(pos, pos);
        if (sec < 0) {
          showToast('尚未開始播放此錄音，已先插入 [00:00]', 'info', 2000);
        }
      });

      container.querySelector('[data-detail-act="save-memo"]')?.addEventListener('click', async () => {
        if (!memoTextarea) return;
        const saveBtn = container.querySelector('[data-detail-act="save-memo"]');
        const nextText = memoTextarea.value.trim();
        if (saveBtn) {
          saveBtn.disabled = true;
          saveBtn.textContent = '儲存中...';
        }
        try {
          const updated = await window.API.saveItem({ ...item, summary: nextText });
          item.summary = updated.summary || nextText;
          const idx = state.items.findIndex((i) => i.id === updated.id);
          if (idx >= 0) state.items[idx] = updated;
          if (memoView) {
            memoView.innerHTML = item.summary
              ? `<p class="detail-story-text">${renderStoryWithTimestamps(item.summary, true)}</p>`
              : `<p class="memo-empty-hint">點右上角「＋ 寫重點」，邊聽錄音邊記錄金句，支援一鍵插入時間點秒跳！</p>`;
            bindTimestamps(memoView);
          }
          setMemoEditing(false);
          renderAll();
          showToast('已儲存重點備忘錄', 'success', 1800);
        } catch (err) {
          showToast('儲存失敗：' + err.message, 'error');
        } finally {
          if (saveBtn) {
            saveBtn.disabled = false;
            saveBtn.textContent = '儲存備忘錄';
          }
        }
      });

      container.querySelector('[data-detail-act="copy-memo"]')?.addEventListener('click', async () => {
        const text = `${item.title}\n\n${item.summary || ''}`.trim();
        await window.ShareHelper.copyText(text);
        showToast('已複製重點備忘錄', 'success', 1800);
      });
    }

    container.querySelector('[data-detail-act="copy-text"]')?.addEventListener('click', async () => {
      await window.ShareHelper.copyText(window.ShareHelper.buildShareText(item));
      showToast('已複製故事與介紹文案', 'success');
    });
    container.querySelector('[data-detail-act="open-pdf"]')?.addEventListener('click', async () => {
      const pdfUrl = item.pdfUrl;
      const key = window.OfflineDB.normalizeFileKey(pdfUrl);
      const gd = window.API.extractDriveId(pdfUrl);
      const apiKey = (window.APP_CONFIG && window.APP_CONFIG.GOOGLE_DRIVE_API_KEY || '').trim();

      // 1. 若手機已有離線快取，直接秒開
      try {
        const cachedRec = key ? await window.OfflineDB.getFile(key) : null;
        if (cachedRec && cachedRec.blob) {
          await window.MediaViewer.openPdfViewer(cachedRec.blob, item.title);
          return;
        }
      } catch {}

      if (!navigator.onLine) {
        showToast('目前離線且此 PDF 尚未下載到本機', 'warn');
        return;
      }

      // 2. 優先用 Google Drive API 原生 Range 串流（不管 50MB、200MB 都能 1 秒開第一頁！）
      if (gd && apiKey) {
        const streamUrl = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(gd)}?alt=media&key=${encodeURIComponent(apiKey)}`;
        try {
          await window.MediaViewer.openPdfViewer({ url: streamUrl, externalUrl: pdfUrl }, item.title);
          return;
        } catch (streamErr) {
          console.warn('PDF 原生串流失敗，改用分段引擎備援:', streamErr);
        }
      }

      // 3. 備援：無大小限制分段下載引擎
      try {
        showToast('正在載入大型 PDF（無大小上限）...', 'info', 2500);
        const rec = await window.API.fetchLargeFileChunked(pdfUrl, {
          publicContext,
          saveToCache: false
        });
        await window.MediaViewer.openPdfViewer(rec.blob, item.title);
      } catch (err) {
        window.MediaViewer.closePdfViewer();
        showToast('改以 Google Drive 雲端開啟 PDF', 'info', 2000);
        window.open(pdfUrl, '_blank', 'noopener,noreferrer');
      }
    });
    container.querySelector('[data-detail-act="open-video"]')?.addEventListener('click', () => {
      if (!navigator.onLine) {
        showToast('外部影片需要網路連線才能播放', 'warn');
        return;
      }
      window.open(item.videoUrl, '_blank', 'noopener,noreferrer');
    });
    container.querySelector('[data-detail-act="share-media"]')?.addEventListener('click', () => {
      const totalMedia = (item.images || []).length + getItemVideos(item).length;
      if (totalMedia > 1) {
        openSharePicker(item, publicContext);
        return;
      }
      window.ShareHelper.shareMediaToLine(item, { publicContext, onNotify: showToast });
    });
    container.querySelector('[data-detail-act="share-link"]')?.addEventListener('click', () => {
      window.ShareHelper.sharePublicLinkToLine(item, showToast);
    });
    container.querySelector('[data-detail-act="copy-link"]')?.addEventListener('click', () => {
      window.ShareHelper.copyPublicLink(item, showToast);
    });
  }

  // ===== 7. 單篇免密碼公開分享頁 =====
  async function initPublicShareView(id, shareToken) {
    $('auth-view').classList.add('hidden');
    $('main-view').classList.add('hidden');
    $('public-share-view').classList.remove('hidden');

    const box = $('public-share-content');
    try {
      const item = await window.API.getPublicItem(id, shareToken);
      document.title = `${item.title} - ${(window.APP_CONFIG && window.APP_CONFIG.SITE_NAME) || '緯宸資料庫'}`;
      const cleanProd = item.product && !String(item.product).startsWith('theme:') ? item.product : '';
      const badgesHtml = `
        <div class="story-kicker" style="margin-bottom:10px">
          ${cleanProd ? `<span class="badge badge-forest">${escapeHtml(cleanProd)}</span>` : ''}
          ${splitMulti(item.category).map((c) => `<span class="badge badge-forest">${escapeHtml(c)}</span>`).join('')}
          <span class="badge badge-sage">${escapeHtml(item.contentType || '分享')}</span>
        </div>`;
      box.innerHTML = badgesHtml + buildItemDetailHtml(item, true);
      await wireItemDetailInteractions(box, item, { id, shareToken });
    } catch (err) {
      box.innerHTML = `
        <div class="empty-state">
          <h3>無法開啟此分享頁面</h3>
          <p>${escapeHtml(err.message || '連結可能已失效或未開放公開分享')}</p>
        </div>`;
    }
  }

  // ===== 7b. 多篇免密碼公開合集頁 (?pack=1&t=...&items=id1:k1,id2:k2) =====
  async function initPublicPackView(itemsParam, customTitle) {
    $('auth-view').classList.add('hidden');
    $('main-view').classList.add('hidden');
    $('public-share-view').classList.remove('hidden');

    const box = $('public-share-content');
    const pairs = String(itemsParam || '')
      .split(',')
      .map((p) => {
        const [id, k] = p.split(':');
        return id && k ? { id: id.trim(), k: k.trim() } : null;
      })
      .filter(Boolean);

    if (pairs.length === 0) {
      box.innerHTML = '<div class="empty-state"><h3>合集連結不完整</h3><p>請確認分享網址是否完整。</p></div>';
      return;
    }

    const results = await Promise.allSettled(
      pairs.map((p) => window.API.getPublicItem(p.id, p.k).then((item) => ({ item, ctx: { id: p.id, shareToken: p.k } })))
    );
    const loaded = results.filter((r) => r.status === 'fulfilled' && r.value).map((r) => r.value);

    if (loaded.length === 0) {
      box.innerHTML = '<div class="empty-state"><h3>無法開啟此合集</h3><p>合集內的文章可能已失效或關閉公開分享。</p></div>';
      return;
    }

    const packTitle = (customTitle || '').trim() || `緯宸精選合集`;
    document.title = `${packTitle} - ${(window.APP_CONFIG && window.APP_CONFIG.SITE_NAME) || '緯宸資料庫'}`;

    box.innerHTML = `
      <div class="pack-public-header">
        <h1 class="pack-public-title">${escapeHtml(packTitle)}</h1>
        <p class="pack-public-sub">為你精選 ${loaded.length} 篇分享故事與產品資料</p>
        ${
          loaded.length > 1
            ? `<div class="pack-toc-pills">
                 ${loaded
                   .map(
                     (entry, idx) => {
                       const cp = entry.item.product && !String(entry.item.product).startsWith('theme:') ? entry.item.product : '';
                       return `<button type="button" class="pill" data-scroll-article="pack-art-${idx}">${idx + 1}. ${escapeHtml(cp || entry.item.title)}</button>`;
                     }
                   )
                   .join('')}
               </div>`
            : ''
        }
      </div>
      <div id="pack-articles-list">
        ${loaded
          .map(
            (entry, idx) => `
          <section id="pack-art-${idx}" class="pack-article-card">
            <div class="pack-article-num">精選 ${idx + 1} / ${loaded.length}</div>
            <div class="story-kicker" style="margin-bottom:8px">
              ${entry.item.product && !String(entry.item.product).startsWith('theme:') ? `<span class="badge badge-forest">${escapeHtml(entry.item.product)}</span>` : ''}
              <span class="badge badge-sage">${escapeHtml(entry.item.contentType || '分享')}</span>
            </div>
            ${buildItemDetailHtml(entry.item, true, { hideFooterCard: true })}
          </section>`
          )
          .join('')}
      </div>
      <div class="public-footer-card">
        <img src="./icons/icon-192.png" alt="" class="public-footer-icon" />
        <div>
          <div class="public-footer-title">緯宸精選分享</div>
          <div class="public-footer-desc">想了解更多使用細節或真實體驗，歡迎直接回覆 LINE 聊聊！</div>
        </div>
      </div>`;

    box.querySelectorAll('[data-scroll-article]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = document.getElementById(btn.dataset.scrollArticle);
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });

    await Promise.allSettled(
      loaded.map((entry, idx) => {
        const sec = document.getElementById(`pack-art-${idx}`);
        return sec ? wireItemDetailInteractions(sec, entry.item, entry.ctx) : Promise.resolve();
      })
    );
  }

  // ===== 8. 手機極致友善：全螢幕 App 式編輯器 =====
  let editingTargetItem = null;

  function openEditorModal(item = null, options = {}) {
    const { skipHistoryPush = false } = options;
    editingTargetItem = item;
    const isEdit = Boolean(item);
    const editorMode = isEdit
      ? (isAudioItem(item) ? 'audio' : 'story')
      : (state.activeChannel === 'audio' ? 'audio' : 'story');
    state.editorMode = editorMode;
    const isAudioMode = editorMode === 'audio';

    $('editor-modal-title').textContent = isAudioMode
      ? (isEdit ? '編輯語音錄音' : '新增語音錄音')
      : (isEdit ? '編輯圖文故事' : '新增圖文故事');

    // 依圖文 / 錄音分流顯示對應表單欄位，互不干擾（分類共用！）
    $('editor-type-field')?.classList.toggle('hidden', isAudioMode);
    $('editor-cover-theme-wrap')?.classList.toggle('hidden', isAudioMode);
    $('editor-photo-box')?.classList.toggle('hidden', isAudioMode);
    $('editor-video-box')?.classList.toggle('hidden', isAudioMode);
    $('editor-audio-box')?.classList.toggle('hidden', !isAudioMode);
    $('editor-text-helper-bar')?.classList.toggle('hidden', isAudioMode);

    if ($('editor-summary-label')) {
      $('editor-summary-label').textContent = isAudioMode ? '重點備忘錄（選填）' : '421故事 / 重點說明';
    }
    if ($('editor-summary-hint')) {
      $('editor-summary-hint').textContent = isAudioMode ? '可輸入如 14:25 自動產生秒跳按鈕' : '支援離線搜尋與分享文案';
    }
    if ($('edit-title')) {
      $('edit-title').placeholder = isAudioMode
        ? '例：20261116_群雁空間續約・鍾老師分享'
        : '例：易潔劑洗茶杯・一泡就亮分享';
    }
    if ($('edit-summary')) {
      $('edit-summary').placeholder = isAudioMode
        ? '記錄這堂課的核心重點、金句或時間點筆記（例如 [14:25] 安麗的本質）...'
        : '在這裡輕鬆輸入你的 421 故事、使用心得或產品亮點...';
    }

    const rawDraft = !isEdit ? loadEditorDraft() : null;
    const draft = rawDraft && (!rawDraft.editorMode || rawDraft.editorMode === editorMode) ? rawDraft : null;
    const src = isEdit ? item : draft;
    $('editor-draft-banner')?.classList.toggle('hidden', !draft);

    const defaultCat =
      (src && src.category) ||
      state.selectedCategory ||
      (isAudioMode
        ? '產品課程'
        : (window.APP_CONFIG && window.APP_CONFIG.DEFAULT_CATEGORIES && window.APP_CONFIG.DEFAULT_CATEGORIES[0]) || '營養保健（紐崔萊）');
    const defaultType = isAudioMode
      ? '錄音檔'
      : ((src && src.contentType) || state.selectedContentType || '421故事');

    $('edit-id').value = isEdit ? item.id : '';
    $('edit-share-token').value = isEdit ? item.shareToken || '' : '';
    $('edit-title').value = (src && src.title) || '';
    $('edit-category').value = defaultCat;
    $('edit-content-type').value = defaultType;
    $('edit-cover-theme').value = src ? getItemCoverTheme(src) : 'forest';
    $('edit-tags').value = isEdit
      ? (item.tags || []).join(', ')
      : (draft && draft.tags) || '';
    $('edit-summary').value = (src && src.summary) || '';
    $('edit-pdf-url').value = (src && src.pdfUrl) || '';
    $('edit-video-url').value = '';
    $('edit-audio-url').value = '';
    $('edit-external-url').value = (src && src.externalUrl) || '';
    $('edit-featured').checked = src ? Boolean(src.featured) : false;
    $('edit-allow-share').checked = src ? src.allowShare !== false : true;

    // 若原本就有 PDF / 參考網頁連結，自動展開附加檔案折疊區
    $('editor-media-fold').open = Boolean(src && (src.pdfUrl || src.externalUrl));

    $('editor-danger-zone').classList.toggle('hidden', !isEdit);

    state.editingImages = src && Array.isArray(src.images) ? [...src.images] : [];
    state.editingVideos = src ? getItemVideos(src) : [];
    state.editingAudios = src ? getItemAudios(src) : [];
    $('edit-images-text').value = state.editingImages.join('\n');
    $('edit-image-upload-status').textContent = '';
    $('edit-video-upload-status').textContent = '';
    $('edit-audio-upload-status').textContent = '';
    $('edit-pdf-upload-status').textContent = '';
    $('image-upload-progress')?.classList.add('hidden');
    $('video-upload-progress')?.classList.add('hidden');
    $('audio-upload-progress')?.classList.add('hidden');
    $('pdf-upload-progress')?.classList.add('hidden');

    renderEditorCategoryChips();
    renderEditorTypeChips();
    renderEditorCoverThemes();
    renderEditorTagChips();
    renderEditingImages();
    renderEditingVideos();
    renderEditingAudios();

    $('editor-modal').classList.remove('hidden');
    lockBodyScroll();
    if (!skipHistoryPush) pushModalHistory('editor');
  }

  function closeEditorModal(fromPopState = false) {
    if ($('editor-modal').classList.contains('hidden')) return;
    $('editor-modal').classList.add('hidden');
    unlockBodyScroll();
    editingTargetItem = null;
    if (!fromPopState) popModalHistoryIfNeeded();
  }

  function renderEditorCategoryChips() {
    const hidden = state.hiddenCategories || new Set();
    const storyCats = ((window.APP_CONFIG && window.APP_CONFIG.DEFAULT_CATEGORIES) || []).filter((c) => !hidden.has(c));
    const audioCats = ((window.APP_CONFIG && window.APP_CONFIG.AUDIO_CATEGORIES) || []).filter((c) => !hidden.has(c));
    const existingCats = state.items.flatMap((i) => splitMulti(i.category));
    const ordered =
      state.editorMode === 'audio'
        ? [...audioCats, ...storyCats, ...existingCats]
        : [...storyCats, ...audioCats, ...existingCats];
    const cats = Array.from(new Set(ordered));
    const selected = splitMulti($('edit-category').value);

    const wrap = $('editor-category-chips');
    wrap.innerHTML = cats
      .map(
        (c) => `<button type="button" class="pick-chip ${selected.includes(c) ? 'active' : ''}" data-pick-cat="${escapeHtml(c)}">${escapeHtml(c)}</button>`
      )
      .join('');

    wrap.querySelectorAll('.pick-chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        const val = btn.dataset.pickCat;
        const list = splitMulti($('edit-category').value);
        const idx = list.indexOf(val);
        if (idx >= 0) list.splice(idx, 1);
        else list.push(val);
        $('edit-category').value = list.join(', ');
        renderEditorCategoryChips();
        saveEditorDraft();
      });
    });
  }

  function renderEditorCoverThemes() {
    const grid = $('editor-cover-theme-grid');
    if (!grid) return;
    const themes = (window.APP_CONFIG && window.APP_CONFIG.TEXT_COVER_THEMES) || [
      { id: 'forest', name: '植萃森林' },
      { id: 'champagne', name: '香檳暖棕' },
      { id: 'midnight', name: '午夜深藍' },
      { id: 'editorial', name: '珍珠極簡' },
      { id: 'burgundy', name: '暮光酒紅' },
      { id: 'slate', name: '莫蘭迪霧灰' }
    ];
    const current = $('edit-cover-theme')?.value || 'forest';
    grid.innerHTML = themes
      .map(
        (t) =>
          `<button type="button" class="theme-swatch-btn sw-${escapeHtml(t.id)} ${current === t.id ? 'active' : ''}" data-pick-theme="${escapeHtml(t.id)}">${escapeHtml(t.name)}</button>`
      )
      .join('');

    grid.querySelectorAll('[data-pick-theme]').forEach((btn) => {
      btn.addEventListener('click', () => {
        $('edit-cover-theme').value = btn.dataset.pickTheme;
        renderEditorCoverThemes();
        saveEditorDraft();
      });
    });
  }

  function renderEditorTypeChips() {
    const defaultTypes = ((window.APP_CONFIG && window.APP_CONFIG.CONTENT_TYPES) || []).filter(
      (t) => state.editorMode === 'audio' || t !== '錄音檔'
    );
    const selected = splitMulti($('edit-content-type').value);
    const allTypes = Array.from(new Set([...defaultTypes, ...selected])).filter(
      (t) => state.editorMode === 'audio' || t !== '錄音檔'
    );
    const wrap = $('editor-type-chips');

    wrap.innerHTML = allTypes
      .map(
        (t) => `<button type="button" class="pick-chip ${selected.includes(t) ? 'active' : ''}" data-pick-type="${escapeHtml(t)}">${escapeHtml(t)}</button>`
      )
      .join('');

    wrap.querySelectorAll('.pick-chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        const val = btn.dataset.pickType;
        const list = splitMulti($('edit-content-type').value);
        const idx = list.indexOf(val);
        if (idx >= 0) list.splice(idx, 1);
        else list.push(val);
        $('edit-content-type').value = list.join(', ');
        renderEditorTypeChips();
        saveEditorDraft();
      });
    });
  }

  function renderEditorTagChips() {
    const wrap = $('editor-tag-chips');
    if (!wrap) return;
    const freq = new Map();
    state.items.forEach((it) => {
      (it.tags || []).forEach((t) => freq.set(t, (freq.get(t) || 0) + 1));
    });
    const topTags = Array.from(freq.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 12)
      .map(([k]) => k);

    if (topTags.length === 0) {
      wrap.innerHTML = '';
      return;
    }

    const selected = splitMulti($('edit-tags').value);
    wrap.innerHTML = topTags
      .map(
        (t) => `<button type="button" class="pick-chip ${selected.includes(t) ? 'active' : ''}" data-pick-tag="${escapeHtml(t)}">#${escapeHtml(t)}</button>`
      )
      .join('');

    wrap.querySelectorAll('.pick-chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        const val = btn.dataset.pickTag;
        const list = splitMulti($('edit-tags').value);
        const idx = list.indexOf(val);
        if (idx >= 0) list.splice(idx, 1);
        else list.push(val);
        $('edit-tags').value = list.join(', ');
        renderEditorTagChips();
        saveEditorDraft();
      });
    });
  }

  function renderEditingImages() {
    const list = $('edit-image-preview-list');
    if (state.editingImages.length === 0) {
      list.innerHTML = '';
      return;
    }
    list.innerHTML = state.editingImages
      .map(
        (u, idx) => `
      <div class="edit-image-chip ${idx === 0 ? 'is-cover' : ''}" data-idx="${idx}" data-preview-url="${escapeHtml(u)}">
        <span>圖 ${idx + 1}</span>
        ${
          state.editingImages.length > 1
            ? `<div class="edit-image-order">
                 ${idx > 0 ? `<button type="button" class="edit-order-btn" data-move-idx="${idx}" data-move-dir="-1" title="往前移">‹</button>` : ''}
                 ${idx < state.editingImages.length - 1 ? `<button type="button" class="edit-order-btn" data-move-idx="${idx}" data-move-dir="1" title="往後移">›</button>` : ''}
               </div>`
            : ''
        }
        <button type="button" class="edit-image-remove" data-remove-idx="${idx}" title="移除此圖">✕</button>
        ${
          idx === 0
            ? '<span class="edit-cover-tag active">封面圖</span>'
            : `<button type="button" class="edit-cover-tag pick" data-set-cover="${idx}">設為封面</button>`
        }
      </div>`
      )
      .join('');

    list.querySelectorAll('[data-move-idx]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const idx = Number(btn.dataset.moveIdx);
        const dir = Number(btn.dataset.moveDir);
        const target = idx + dir;
        if (target >= 0 && target < state.editingImages.length) {
          const tmp = state.editingImages[idx];
          state.editingImages[idx] = state.editingImages[target];
          state.editingImages[target] = tmp;
          $('edit-images-text').value = state.editingImages.join('\n');
          renderEditingImages();
          saveEditorDraft();
        }
      });
    });

    list.querySelectorAll('.edit-image-remove').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        state.editingImages.splice(Number(btn.dataset.removeIdx), 1);
        $('edit-images-text').value = state.editingImages.join('\n');
        renderEditingImages();
        saveEditorDraft();
      });
    });

    list.querySelectorAll('[data-set-cover]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const idx = Number(btn.dataset.setCover);
        if (idx > 0 && idx < state.editingImages.length) {
          const [picked] = state.editingImages.splice(idx, 1);
          state.editingImages.unshift(picked);
          $('edit-images-text').value = state.editingImages.join('\n');
          renderEditingImages();
          saveEditorDraft();
          showToast('已設為封面圖', 'success', 1600);
        }
      });
    });

    list.querySelectorAll('.edit-image-chip').forEach((chip) => {
      const rawUrl = chip.dataset.previewUrl;
      const fastCdn = getFastDriveImageUrl(rawUrl, 400);
      const mount = (src, onErr) => {
        if (!src || !chip.isConnected) return;
        const img = document.createElement('img');
        img.src = src;
        if (onErr) img.onerror = onErr;
        chip.querySelector('span:not(.edit-cover-tag)')?.replaceWith(img);
      };
      const key = window.OfflineDB.normalizeFileKey(rawUrl);
      if (state.cachedFileKeys.has(key) || rawUrl.startsWith('demo://')) {
        resolveMediaObjectUrl(rawUrl).then((u) => mount(u)).catch(() => {});
      } else if (fastCdn) {
        mount(fastCdn, () => {
          resolveMediaObjectUrl(rawUrl)
            .then((u) => {
              const im = chip.querySelector('img');
              if (im && u) im.src = u;
            })
            .catch(() => {});
        });
      } else {
        resolveMediaObjectUrl(rawUrl).then((u) => mount(u)).catch(() => {});
      }
    });
  }

  function renderEditingVideos() {
    const list = $('edit-video-list');
    if (!list) return;
    if (state.editingVideos.length === 0) {
      list.innerHTML = '';
      return;
    }
    const apiKey = (window.APP_CONFIG && window.APP_CONFIG.GOOGLE_DRIVE_API_KEY || '').trim();
    list.innerHTML = state.editingVideos
      .map((u, idx) => {
        const yt = extractYouTubeId(u);
        const gd = !yt ? window.API.extractDriveId(u) : '';
        const localUrl = localVideoPreviewMap.get(u) || '';
        const streamUrl = localUrl || (gd && apiKey ? `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(gd)}?alt=media&key=${encodeURIComponent(apiKey)}` : '');
        const thumbSrc = yt
          ? `https://i.ytimg.com/vi/${escapeHtml(yt)}/hqdefault.jpg`
          : gd
          ? `https://lh3.googleusercontent.com/d/${escapeHtml(gd)}=w320`
          : '';
        const sourceLabel = yt ? 'YouTube 影片' : gd ? 'Google Drive 影片' : u;
        return `
        <div class="edit-video-card" data-vcard-idx="${idx}">
          <div class="edit-video-row">
            <div class="edit-video-meta">
              <button type="button" class="edit-video-thumb" data-vpreview-idx="${idx}" title="點擊預覽播放">
                ${
                  localUrl
                    ? `<video src="${escapeHtml(localUrl)}#t=0.2" muted playsinline preload="metadata"></video>`
                    : thumbSrc
                    ? `<img src="${thumbSrc}" alt="" loading="lazy" data-vthumb-stream="${escapeHtml(streamUrl)}" />`
                    : '<span>🎬</span>'
                }
                <span class="edit-video-thumb-play">▶</span>
              </button>
              <div class="edit-video-text">
                <span class="edit-video-badge">影片 ${idx + 1}</span>
                <span class="edit-video-label" title="${escapeHtml(u)}">${escapeHtml(sourceLabel)}</span>
              </div>
            </div>
            <div class="edit-video-ctrls">
              <button type="button" class="btn btn-outline btn-xs" data-vpreview-idx="${idx}" title="預覽影片">預覽</button>
              ${idx > 0 ? `<button type="button" class="edit-order-btn" data-vmove-idx="${idx}" data-vmove-dir="-1" title="往前移">‹</button>` : ''}
              ${idx < state.editingVideos.length - 1 ? `<button type="button" class="edit-order-btn" data-vmove-idx="${idx}" data-vmove-dir="1" title="往後移">›</button>` : ''}
              <button type="button" class="edit-order-btn" data-vremove-idx="${idx}" title="移除此影片">✕</button>
            </div>
          </div>
          <div class="edit-video-preview-slot hidden" data-vslot-idx="${idx}"></div>
        </div>`;
      })
      .join('');

    // 若新上傳的 Drive 縮圖尚未轉檔好，自動用原生 <video> 首幀補上縮圖
    list.querySelectorAll('img[data-vthumb-stream]').forEach((img) => {
      img.onerror = () => {
        const stream = img.dataset.vthumbStream;
        if (stream) {
          const v = document.createElement('video');
          v.src = stream + '#t=0.5';
          v.muted = true;
          v.playsInline = true;
          v.preload = 'metadata';
          img.replaceWith(v);
        } else {
          img.replaceWith(Object.assign(document.createElement('span'), { textContent: '🎬' }));
        }
      };
    });

    // 點「預覽」或點縮圖即可在編輯器內直接展開播放驗證影片！
    list.querySelectorAll('[data-vpreview-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.vpreviewIdx);
        const slot = list.querySelector(`[data-vslot-idx="${idx}"]`);
        if (!slot) return;
        const isOpen = !slot.classList.contains('hidden');
        if (isOpen) {
          slot.querySelectorAll('video').forEach((v) => { try { v.pause(); } catch {} });
          slot.innerHTML = '';
          slot.classList.add('hidden');
          return;
        }
        const u = state.editingVideos[idx];
        const yt = extractYouTubeId(u);
        const gd = !yt ? window.API.extractDriveId(u) : '';
        const localUrl = localVideoPreviewMap.get(u) || '';
        slot.classList.remove('hidden');
        if (localUrl) {
          slot.innerHTML = `<video class="edit-inline-video" controls autoplay playsinline src="${escapeHtml(localUrl)}"></video>`;
        } else if (gd && apiKey) {
          const sUrl = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(gd)}?alt=media&key=${encodeURIComponent(apiKey)}`;
          slot.innerHTML = `<video class="edit-inline-video" controls autoplay playsinline src="${sUrl}"></video>`;
        } else if (yt) {
          slot.innerHTML = `<div class="video-aspect"><iframe src="https://www.youtube.com/embed/${escapeHtml(yt)}?rel=0&autoplay=1" allow="autoplay; fullscreen" allowfullscreen></iframe></div>`;
        } else if (gd) {
          slot.innerHTML = `<div class="video-aspect"><iframe src="https://drive.google.com/file/d/${escapeHtml(gd)}/preview" allow="autoplay; fullscreen" allowfullscreen></iframe></div>`;
        } else {
          slot.innerHTML = `<a class="btn btn-outline btn-xs" href="${escapeHtml(u)}" target="_blank" rel="noopener">開啟影片連結</a>`;
        }
      });
    });

    list.querySelectorAll('[data-vmove-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.vmoveIdx);
        const target = idx + Number(btn.dataset.vmoveDir);
        if (target >= 0 && target < state.editingVideos.length) {
          const tmp = state.editingVideos[idx];
          state.editingVideos[idx] = state.editingVideos[target];
          state.editingVideos[target] = tmp;
          renderEditingVideos();
          saveEditorDraft();
        }
      });
    });

    list.querySelectorAll('[data-vremove-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.editingVideos.splice(Number(btn.dataset.vremoveIdx), 1);
        renderEditingVideos();
        saveEditorDraft();
      });
    });
  }

  function renderEditingAudios() {
    const list = $('edit-audio-list');
    if (!list) return;
    if (state.editingAudios.length === 0) {
      list.innerHTML = '';
      return;
    }
    list.innerHTML = state.editingAudios
      .map((u, idx) => {
        const isDrive = Boolean(window.API.extractDriveId(u));
        const label = isDrive ? 'Google Drive 錄音檔' : u;
        return `
        <div class="edit-video-row">
          <div class="edit-video-meta">
            <span class="edit-video-badge">錄音 ${idx + 1}</span>
            <span class="edit-video-label" title="${escapeHtml(u)}">${escapeHtml(label)}</span>
          </div>
          <div class="edit-video-ctrls">
            ${idx > 0 ? `<button type="button" class="edit-order-btn" data-amove-idx="${idx}" data-amove-dir="-1" title="往前移">‹</button>` : ''}
            ${idx < state.editingAudios.length - 1 ? `<button type="button" class="edit-order-btn" data-amove-idx="${idx}" data-amove-dir="1" title="往後移">›</button>` : ''}
            <button type="button" class="edit-order-btn" data-aremove-idx="${idx}" title="移除此錄音">✕</button>
          </div>
        </div>`;
      })
      .join('');

    list.querySelectorAll('[data-amove-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.amoveIdx);
        const target = idx + Number(btn.dataset.amoveDir);
        if (target >= 0 && target < state.editingAudios.length) {
          const tmp = state.editingAudios[idx];
          state.editingAudios[idx] = state.editingAudios[target];
          state.editingAudios[target] = tmp;
          renderEditingAudios();
          saveEditorDraft();
        }
      });
    });

    list.querySelectorAll('[data-aremove-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.editingAudios.splice(Number(btn.dataset.aremoveIdx), 1);
        renderEditingAudios();
        saveEditorDraft();
      });
    });
  }

  function setUploadProgress(prefix, show, text = '', pct = 0) {
    const box = $(`${prefix}-upload-progress`);
    const label = $(`${prefix}-upload-progress-text`);
    const pctEl = $(`${prefix}-upload-progress-pct`);
    const bar = $(`${prefix}-upload-progress-bar`);
    if (!box) return;
    box.classList.toggle('hidden', !show);
    if (show) {
      if (label) label.textContent = text;
      if (pctEl) pctEl.textContent = `${pct}%`;
      if (bar) bar.style.width = `${pct}%`;
    }
  }

  function openLargeVideoModal(file) {
    const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
    const title = ($('edit-title')?.value || '').trim() || '未命名資料';
    $('large-video-desc').textContent =
      `這支影片「${file.name}」大小為 ${sizeMb} MB（超過網頁直傳 22 MB 上限）。點步驟 1A 會自動在「緯宸依潔資料庫 / 影片 / ${title}」建好專屬資料夾並直接開啟，上傳完複製連結貼在下面即可！`;
    $('large-video-url-input').value = '';
    $('large-video-modal').classList.remove('hidden');
  }

  function closeLargeVideoModal() {
    $('large-video-modal').classList.add('hidden');
  }

  // ===== 9. 樹狀抽屜與彈窗 =====
  function openTreeDrawer() {
    $('tree-sidebar').classList.add('open');
    $('tree-backdrop').classList.remove('hidden');
    lockBodyScroll();
  }

  function closeTreeDrawer() {
    $('tree-sidebar').classList.remove('open');
    $('tree-backdrop').classList.add('hidden');
    unlockBodyScroll();
  }

  async function openOfflineModal() {
    const stats = await window.OfflineDB.getStorageStats();
    const lastSync = await window.OfflineDB.getMeta('lastSync');
    $('stat-items-count').textContent = state.items.length;
    $('stat-files-count').textContent = stats.fileCount;
    $('stat-storage-size').textContent = formatBytes(stats.totalBytes);
    $('offline-last-sync').textContent = formatSyncTime(lastSync);
    $('offline-modal').classList.remove('hidden');
  }

  function openAccountModal() {
    const s = state.session || {};
    $('account-role-badge').textContent = s.isOwner
      ? '資料庫擁有者（最高權限）'
      : s.role === 'admin'
      ? '編輯者（可新增編輯）'
      : '檢視者（僅瀏覽）';
    $('account-name').textContent = s.name || '使用者';
    $('account-email').textContent = s.email || '';
    $('btn-open-whitelist')?.classList.toggle('hidden', !isOwner());
    $('btn-organize-files')?.classList.toggle('hidden', !isOwner());
    $('account-modal').classList.remove('hidden');
  }

  // ===== 擁有者專用：Gmail 白名單管理 =====
  async function openWhitelistModal() {
    if (!isOwner()) {
      showToast('僅限資料庫擁有者可管理白名單', 'warn');
      return;
    }
    if (!navigator.onLine && !window.API.isDemoMode()) {
      showToast('請先連網再管理白名單', 'warn');
      return;
    }
    $('account-modal').classList.add('hidden');
    $('whitelist-modal').classList.remove('hidden');
    $('whitelist-list').innerHTML = '<div class="loading-box" style="padding:16px">正在讀取名單...</div>';

    try {
      const data = await window.API.getWhitelist();
      renderWhitelistData(data);
    } catch (err) {
      $('whitelist-list').innerHTML = `<div class="auth-error">${escapeHtml(err.message || '讀取失敗，請確認 Apps Script 已更新至最新版本')}</div>`;
    }
  }

  function renderWhitelistData(data) {
    const owner = (data.ownerEmail || '').toLowerCase();
    const admins = (data.admins || []).filter(Boolean);
    const viewers = (data.viewers || []).filter(Boolean);
    if (typeof data.viewPassword === 'string' && $('whitelist-pw-input')) {
      $('whitelist-pw-input').value = data.viewPassword;
    }

    const rows = [];
    admins.forEach((email) => {
      rows.push({ email, isOwnerRow: email.toLowerCase() === owner, role: 'admin' });
    });
    viewers.forEach((email) => {
      if (!admins.includes(email)) {
        rows.push({ email, isOwnerRow: false, role: 'guest' });
      }
    });

    const listEl = $('whitelist-list');
    if (rows.length === 0) {
      listEl.innerHTML = '<div class="loading-box" style="padding:12px">目前沒有白名單資料</div>';
      return;
    }

    listEl.innerHTML = rows
      .map(
        (r) => `
      <div class="whitelist-row">
        <div class="whitelist-row-info">
          <div class="whitelist-email">${escapeHtml(r.email)}</div>
          <div>
            ${
              r.isOwnerRow
                ? '<span class="badge badge-gold">擁有者（不可移除）</span>'
                : r.role === 'admin'
                ? '<span class="badge badge-forest">編輯者・可新增編輯</span>'
                : '<span class="badge badge-sage">檢視者・僅瀏覽</span>'
            }
          </div>
        </div>
        ${
          !r.isOwnerRow
            ? `<div class="whitelist-row-actions">
                 <select class="wl-role-select" data-wl-role-select="${escapeHtml(r.email)}" aria-label="切換權限">
                   <option value="guest" ${r.role !== 'admin' ? 'selected' : ''}>檢視者</option>
                   <option value="admin" ${r.role === 'admin' ? 'selected' : ''}>編輯者</option>
                 </select>
                 <button type="button" class="btn btn-danger-outline btn-xs" data-wl-remove="${escapeHtml(r.email)}">移除</button>
               </div>`
            : ''
        }
      </div>`
      )
      .join('');

    listEl.querySelectorAll('[data-wl-role-select]').forEach((sel) => {
      sel.addEventListener('change', async () => {
        const targetEmail = sel.dataset.wlRoleSelect;
        const newRole = sel.value === 'admin' ? 'admin' : 'guest';
        const prevRole = newRole === 'admin' ? 'guest' : 'admin';
        sel.disabled = true;
        try {
          const updated = await window.API.addWhitelistEmail(targetEmail, newRole);
          renderWhitelistData(updated);
          showToast(`已將 ${targetEmail} 權限改為「${newRole === 'admin' ? '編輯者' : '檢視者'}」`, 'success');
        } catch (err) {
          sel.value = prevRole;
          sel.disabled = false;
          showToast('變更權限失敗：' + err.message, 'error');
        }
      });
    });

    listEl.querySelectorAll('[data-wl-remove]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const targetEmail = btn.dataset.wlRemove;
        const ok = await showConfirmDialog({
          title: '移除白名單',
          message: `確定要移除「${targetEmail}」的 Gmail 登入權限嗎？`,
          confirmText: '確定移除'
        });
        if (!ok) return;
        btn.disabled = true;
        try {
          const updated = await window.API.removeWhitelistEmail(targetEmail);
          renderWhitelistData(updated);
          showToast(`已移除 ${targetEmail}`, 'success');
        } catch (err) {
          btn.disabled = false;
          showToast('移除失敗：' + err.message, 'error');
        }
      });
    });
  }

  // ===== 全域事件綁定 =====
  function bindGlobalEvents() {
    window.addEventListener('online', updateNetworkStatus);
    window.addEventListener('offline', updateNetworkStatus);

    // 登入事件
    $('demo-admin-login-btn')?.addEventListener('click', async () => {
      state.session = await window.API.loginWithGoogle('demo');
      showToast('已進入示範管理員模式', 'success');
      await enterMainApp();
    });

    $('password-login-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      showAuthError('');
      const pw = $('guest-password-input').value;
      const btn = $('password-login-btn');
      btn.disabled = true;
      try {
        state.session = await window.API.loginWithPassword(pw);
        showToast('登入成功', 'success');
        await enterMainApp();
      } catch (err) {
        showAuthError(err.message || '登入失敗');
      } finally {
        btn.disabled = false;
      }
    });

    // 頂部與懸浮按鈕
    $('btn-sync')?.addEventListener('click', () => syncFromCloud(true));
    $('btn-force-update')?.addEventListener('click', async () => {
      if (!navigator.onLine) {
        showToast('目前處於離線狀態，請連網後再更新', 'warn');
        return;
      }
      const btn = $('btn-force-update');
      btn.disabled = true;
      btn.textContent = '正在更新至最新版...';
      try {
        if ('serviceWorker' in navigator) {
          const regs = await navigator.serviceWorker.getRegistrations();
          await Promise.all(regs.map((r) => r.unregister()));
        }
        if ('caches' in window) {
          const keys = await caches.keys();
          await Promise.all(keys.map((k) => caches.delete(k)));
        }
        const url = new URL(window.location.href);
        url.searchParams.set('_u', Date.now());
        window.location.replace(url.toString());
      } catch {
        window.location.reload();
      }
    });
    $('btn-open-whitelist')?.addEventListener('click', openWhitelistModal);
    $('btn-organize-files')?.addEventListener('click', async () => {
      if (!isOwner()) return;
      const btn = $('btn-organize-files');
      btn.disabled = true;
      btn.textContent = '正在自動歸類雲端照片與影片...';
      try {
        const res = await window.API.organizeExistingFiles();
        showToast(
          `歸類完成！已將 ${res.movedCount} 個檔案整理至「${res.rootName || '緯宸依潔資料庫'}」（共 ${res.folderCount} 個專屬資料夾）`,
          'success',
          4500
        );
      } catch (err) {
        showToast('歸類失敗：' + (err.message || '請稍後再試'), 'error');
      } finally {
        btn.disabled = false;
        btn.textContent = '一鍵歸類舊照片與影片至「緯宸依潔資料庫」';
      }
    });
    $('whitelist-close')?.addEventListener('click', () => $('whitelist-modal').classList.add('hidden'));
    $('whitelist-modal')?.addEventListener('click', (e) => {
      if (e.target === $('whitelist-modal')) $('whitelist-modal').classList.add('hidden');
    });
    $('whitelist-add-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = $('whitelist-email-input').value.trim().toLowerCase();
      const roleRadio = document.querySelector('input[name="wl-role"]:checked');
      const role = roleRadio ? roleRadio.value : 'admin';
      const btn = $('btn-whitelist-add');
      btn.disabled = true;
      btn.textContent = '加入中...';
      try {
        const updated = await window.API.addWhitelistEmail(email, role);
        $('whitelist-email-input').value = '';
        renderWhitelistData(updated);
        showToast(`已將 ${email} 加入白名單`, 'success');
      } catch (err) {
        showToast(err.message || '加入失敗', 'error');
      } finally {
        btn.disabled = false;
        btn.textContent = '＋ 加入白名單';
      }
    });
    $('whitelist-pw-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const newPw = $('whitelist-pw-input').value.trim();
      const btn = $('btn-whitelist-pw-save');
      btn.disabled = true;
      try {
        await window.API.updateViewPassword(newPw);
        showToast('已更新夥伴通用瀏覽密碼', 'success');
      } catch (err) {
        showToast(err.message || '更新失敗', 'error');
      } finally {
        btn.disabled = false;
      }
    });
    $('btn-open-offline-from-account')?.addEventListener('click', () => {
      $('account-modal').classList.add('hidden');
      openOfflineModal();
    });
    $('btn-add-item')?.addEventListener('click', () => openEditorModal(null));
    $('fab-add-item')?.addEventListener('click', () => openEditorModal(null));
    $('btn-empty-add')?.addEventListener('click', () => openEditorModal(null));
    $('btn-account')?.addEventListener('click', openAccountModal);

    // 手機樹狀目錄抽屜
    $('btn-toggle-tree')?.addEventListener('click', openTreeDrawer);
    $('btn-close-tree')?.addEventListener('click', closeTreeDrawer);
    $('tree-backdrop')?.addEventListener('click', closeTreeDrawer);

    // 雙主頻道切換（圖文故事牆 ⇄ 語音錄音庫）
    document.querySelectorAll('.channel-tab').forEach((tab) => {
      tab.addEventListener('click', () => {
        const nextCh = tab.dataset.channel;
        if (nextCh === state.activeChannel) {
          closeTreeDrawer();
          return;
        }
        state.activeChannel = nextCh;
        state.quickMode = 'all';
        state.selectedCategory = '';
        state.selectedContentType = '';
        closeTreeDrawer();
        renderAll();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    });

    // 側欄快捷視圖
    document.querySelectorAll('.tree-quick-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.quickMode = btn.dataset.quick;
        state.selectedCategory = '';
        state.selectedProduct = '';
        closeTreeDrawer();
        renderAll();
      });
    });

    // 搜尋與智慧建議面板
    $('search-input')?.addEventListener('focus', () => {
      if (!$('search-input').value.trim()) renderSearchSuggestPanel();
    });
    $('search-input')?.addEventListener('input', (e) => {
      state.searchQuery = e.target.value;
      $('btn-clear-search').classList.toggle('hidden', !state.searchQuery);
      if (state.searchQuery.trim()) $('search-suggest-panel')?.classList.add('hidden');
      else renderSearchSuggestPanel();
      renderStoryWall();
    });
    $('search-input')?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && state.searchQuery.trim()) {
        recordRecentSearch(state.searchQuery.trim());
        $('search-suggest-panel')?.classList.add('hidden');
      }
    });
    document.addEventListener('click', (e) => {
      const panel = $('search-suggest-panel');
      if (!panel || panel.classList.contains('hidden')) return;
      if (!panel.contains(e.target) && e.target !== $('search-input')) {
        panel.classList.add('hidden');
      }
    });
    $('btn-clear-search')?.addEventListener('click', () => {
      state.searchQuery = '';
      $('search-input').value = '';
      $('btn-clear-search').classList.add('hidden');
      renderStoryWall();
    });

    // 手機單欄雜誌 / 雙欄小紅書切換
    $('btn-layout-toggle')?.addEventListener('click', () => {
      const cur = localStorage.getItem(LAYOUT_KEY) || '1';
      const next = cur === '1' ? '2' : '1';
      localStorage.setItem(LAYOUT_KEY, next);
      applyMobileLayoutPreference();
      showToast(next === '2' ? '已切換為雙欄小紅書瀏覽' : '已切換為單欄雜誌大圖', 'info', 1600);
    });

    // 多篇打包分享合集模式
    $('btn-pack-mode')?.addEventListener('click', () => togglePackMode());
    $('btn-audio-sort')?.addEventListener('click', () => {
      state.audioSort = state.audioSort === 'date' ? 'latest' : 'date';
      renderAll();
      showToast(state.audioSort === 'date' ? '已切換為「依檔名日期排序」' : '已切換為「最新上傳排序」', 'info', 1600);
    });
    $('btn-pack-cancel')?.addEventListener('click', () => togglePackMode(true));
    $('btn-pack-share-line')?.addEventListener('click', () => {
      const picked = state.packSelectedIds
        .map((id) => state.items.find((i) => i.id === id))
        .filter(Boolean);
      const customTitle = $('pack-title-input')?.value || '';
      window.ShareHelper.sharePackToLine(picked, customTitle, showToast);
    });
    $('btn-pack-copy')?.addEventListener('click', () => {
      const picked = state.packSelectedIds
        .map((id) => state.items.find((i) => i.id === id))
        .filter(Boolean);
      const customTitle = $('pack-title-input')?.value || '';
      window.ShareHelper.copyPackLink(picked, customTitle, showToast);
    });

    $('btn-reset-filters')?.addEventListener('click', () => {
      state.quickMode = 'all';
      state.selectedCategory = '';
      state.selectedProduct = '';
      state.selectedContentType = '';
      state.searchQuery = '';
      $('search-input').value = '';
      $('btn-clear-search').classList.add('hidden');
      renderAll();
    });

    $('btn-demo-reset')?.addEventListener('click', async () => {
      await window.OfflineDB.replaceAllItems(window.DemoData.getInitialItems());
      state.items = await window.OfflineDB.getAllItems();
      renderAll();
      showToast('已重設回預設範例資料', 'success');
    });

    // 詳情關閉 + 左側邊緣右滑回上一頁 + 系統返回鍵支援
    $('detail-close')?.addEventListener('click', () => closeDetailModal());
    $('detail-modal')?.addEventListener('click', (e) => {
      if (e.target === $('detail-modal')) closeDetailModal();
    });
    attachEdgeSwipeBack($('detail-modal'), () => closeDetailModal());
    attachEdgeSwipeBack($('editor-modal'), () => closeEditorModal());
    attachEdgeSwipeBack($('account-modal'), () => $('account-modal')?.classList.add('hidden'));
    attachEdgeSwipeBack($('offline-modal'), () => $('offline-modal')?.classList.add('hidden'));
    attachEdgeSwipeBack($('whitelist-modal'), () => $('whitelist-modal')?.classList.add('hidden'));
    window.addEventListener('popstate', () => {
      if (ignoreNextPopstate) {
        ignoreNextPopstate = false;
        return;
      }
      if (modalHistoryDepth > 0) modalHistoryDepth--;
      // 依最上層覆蓋層優先關閉，避免按下返回鍵時關掉底下的文章而把大圖/PDF 留在畫面上
      if (!$('lightbox-modal')?.classList.contains('hidden')) {
        window.MediaViewer?.closeLightbox();
        if (!$('detail-modal')?.classList.contains('hidden')) pushModalHistory('detail');
        return;
      }
      if (!$('pdf-modal')?.classList.contains('hidden')) {
        window.MediaViewer?.closePdfViewer();
        if (!$('detail-modal')?.classList.contains('hidden')) pushModalHistory('detail');
        return;
      }
      if (!$('large-video-modal')?.classList.contains('hidden')) {
        closeLargeVideoModal();
        if (!$('editor-modal')?.classList.contains('hidden')) pushModalHistory('editor');
        return;
      }
      if (!$('editor-modal')?.classList.contains('hidden')) {
        closeEditorModal(true);
      } else if (!$('detail-modal')?.classList.contains('hidden')) {
        closeDetailModal(true);
      }
    });

    // 編輯器事件 + 自動草稿暫存
    $('editor-cancel')?.addEventListener('click', () => closeEditorModal());
    $('editor-form')?.addEventListener('input', saveEditorDraft);
    $('editor-form')?.addEventListener('change', saveEditorDraft);
    $('btn-clear-draft')?.addEventListener('click', () => {
      clearEditorDraft();
      openEditorModal(null, { skipHistoryPush: true });
      showToast('已清除草稿', 'info', 1600);
    });
    $('editor-delete-btn')?.addEventListener('click', async () => {
      if (editingTargetItem) await confirmAndDeleteItem(editingTargetItem);
    });
    $('edit-category')?.addEventListener('input', renderEditorCategoryChips);
    $('edit-tags')?.addEventListener('input', renderEditorTagChips);

    // 故事快捷段落插入按鈕
    document.querySelectorAll('.helper-chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        const ta = $('edit-summary');
        const snippet = btn.dataset.insert.replace(/\\n/g, '\n');
        const start = ta.selectionStart ?? ta.value.length;
        const end = ta.selectionEnd ?? ta.value.length;
        ta.value = ta.value.slice(0, start) + snippet + ta.value.slice(end);
        ta.focus();
        const pos = start + snippet.length;
        ta.setSelectionRange(pos, pos);
      });
    });

    $('edit-images-text')?.addEventListener('change', (e) => {
      state.editingImages = e.target.value
        .split(/[\r\n,]+/)
        .map((s) => s.trim())
        .filter(Boolean);
      renderEditingImages();
    });

    $('edit-image-file-input')?.addEventListener('change', async (e) => {
      const files = Array.from(e.target.files || []);
      if (files.length === 0) return;
      const compress = $('edit-compress-img').checked;
      const status = $('edit-image-upload-status');
      status.textContent = '';
      let okCount = 0;

      const folderName = ($('edit-title')?.value || '').trim();
      const categoryName = ($('edit-category')?.value || '').trim();
      for (let i = 0; i < files.length; i++) {
        try {
          const uploaded = await window.API.uploadFile(
            files[i],
            compress,
            (pct, phase) => {
              const overall = Math.round(((i + pct / 100) / files.length) * 100);
              const phaseText = phase === 'processing' ? '雲端寫入中' : '上傳中';
              setUploadProgress(
                'image',
                true,
                `第 ${i + 1} / ${files.length} 張（${phaseText}）`,
                overall
              );
            },
            { categoryName, folderName, mediaType: 'image' }
          );
          state.editingImages.push(uploaded.driveUrl);
          $('edit-images-text').value = state.editingImages.join('\n');
          renderEditingImages();
          saveEditorDraft();
          okCount++;
        } catch (err) {
          showToast(err.message || '圖片上傳失敗', 'error');
        }
      }
      setUploadProgress('image', true, `已完成上傳 ${okCount} 張照片`, 100);
      setTimeout(() => setUploadProgress('image', false), 1400);
      status.textContent = okCount > 0 ? `已加入 ${okCount} 張照片（已歸檔至專屬資料夾）` : '';
      e.target.value = '';
    });

    // 多支影片直接上傳（大檔自動走擁有者 5TB 預授權直傳＋真實進度條，不互相覆蓋！）
    $('edit-video-file-input')?.addEventListener('change', async (e) => {
      const files = Array.from(e.target.files || []);
      if (files.length === 0) return;
      e.target.value = '';

      const folderName = ($('edit-title')?.value || '').trim();
      const categoryName = ($('edit-category')?.value || '').trim();
      const status = $('edit-video-upload-status');
      status.textContent = '';
      let okCount = 0;

      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
        setUploadProgress('video', true, `準備上傳第 ${i + 1}/${files.length} 支影片 (${sizeMb} MB)...`, 3);
        try {
          const uploaded = await window.API.uploadFile(
            file,
            false,
            (pct, phase) => {
              const overall = Math.round(((i + pct / 100) / files.length) * 100);
              const msg =
                phase === 'processing'
                  ? `第 ${i + 1}/${files.length} 支完成傳輸，設定權限中...`
                  : `正在直傳第 ${i + 1}/${files.length} 支影片 (${sizeMb} MB)...`;
              setUploadProgress('video', true, msg, overall);
            },
            { categoryName, folderName, mediaType: 'video' }
          );
          try {
            localVideoPreviewMap.set(uploaded.driveUrl, URL.createObjectURL(file));
          } catch {}
          state.editingVideos.push(uploaded.driveUrl);
          renderEditingVideos();
          saveEditorDraft();
          okCount++;
        } catch (err) {
          setUploadProgress('video', false);
          if (err && err.code === 'FILE_TOO_LARGE') {
            openLargeVideoModal(file);
          } else {
            showToast(`「${file.name}」上傳失敗：` + (err.message || '請稍後再試'), 'error');
          }
        }
      }

      if (okCount > 0) {
        setUploadProgress('video', true, `已完成上傳 ${okCount} 支影片！`, 100);
        setTimeout(() => setUploadProgress('video', false), 1500);
        status.textContent = `已新增 ${okCount} 支影片（全部歸檔進緯宸依潔資料庫/影片）`;
        showToast(`已成功上傳 ${okCount} 支影片`, 'success');
      }
    });

    // 手動貼連結加入多影片清單
    $('btn-add-video-url')?.addEventListener('click', () => {
      const url = $('edit-video-url').value.trim();
      if (!url) {
        showToast('請先貼上 YouTube 或 Google Drive 影片連結', 'warn', 1800);
        return;
      }
      state.editingVideos.push(url);
      $('edit-video-url').value = '';
      renderEditingVideos();
      saveEditorDraft();
      showToast('已加入影片清單', 'success', 1600);
    });

    // 多支錄音檔直接上傳（直傳 5TB 緯宸依潔資料庫/錄音 + 真實進度條）
    $('edit-audio-file-input')?.addEventListener('change', async (e) => {
      const files = Array.from(e.target.files || []);
      if (files.length === 0) return;
      e.target.value = '';

      const folderName = ($('edit-title')?.value || '').trim();
      const categoryName = ($('edit-category')?.value || '').trim();
      const status = $('edit-audio-upload-status');
      status.textContent = '';
      let okCount = 0;

      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
        setUploadProgress('audio', true, `準備上傳第 ${i + 1}/${files.length} 支錄音 (${sizeMb} MB)...`, 3);
        try {
          const uploaded = await window.API.uploadFile(
            file,
            false,
            (pct, phase) => {
              const overall = Math.round(((i + pct / 100) / files.length) * 100);
              const msg =
                phase === 'processing'
                  ? `第 ${i + 1}/${files.length} 支完成傳輸，歸檔中...`
                  : `正在直傳第 ${i + 1}/${files.length} 支錄音 (${sizeMb} MB)...`;
              setUploadProgress('audio', true, msg, overall);
            },
            { categoryName, folderName, mediaType: 'audio' }
          );
          state.editingAudios.push(uploaded.driveUrl);
          renderEditingAudios();
          saveEditorDraft();
          okCount++;
        } catch (err) {
          setUploadProgress('audio', false);
          showToast(`「${file.name}」上傳失敗：` + (err.message || '請稍後再試'), 'error');
        }
      }

      if (okCount > 0) {
        setUploadProgress('audio', true, `已完成上傳 ${okCount} 支錄音！`, 100);
        setTimeout(() => setUploadProgress('audio', false), 1500);
        status.textContent = `已新增 ${okCount} 支錄音（歸檔進緯宸依潔資料庫/錄音）`;
        showToast(`已成功上傳 ${okCount} 支錄音`, 'success');
      }
    });

    $('btn-add-audio-url')?.addEventListener('click', () => {
      const url = $('edit-audio-url').value.trim();
      if (!url) {
        showToast('請先貼上 Google Drive 錄音檔連結', 'warn', 1800);
        return;
      }
      state.editingAudios.push(url);
      $('edit-audio-url').value = '';
      renderEditingAudios();
      saveEditorDraft();
      showToast('已加入錄音清單', 'success', 1600);
    });

    // 大影片引導視窗事件：點步驟 1A 自動在「緯宸依潔資料庫/影片」建好同名資料夾並直接開啟！
    $('btn-large-video-open-folder')?.addEventListener('click', async () => {
      const btn = $('btn-large-video-open-folder');
      const folderName = ($('edit-title')?.value || '').trim();
      btn.disabled = true;
      btn.textContent = '正在建立專屬資料夾...';
      // 先同步開啟分頁，避免 iOS Safari 擋掉非同步彈窗
      const newWin = window.open('about:blank', '_blank');
      try {
        const res = await window.API.ensureItemFolder(folderName, 'video');
        showToast(`已開啟資料夾：${res.folderPath || res.folderName}`, 'success', 3000);
        if (newWin && !newWin.closed) {
          newWin.location.href = res.folderUrl;
        } else {
          window.location.href = res.folderUrl;
        }
      } catch (err) {
        if (newWin && !newWin.closed) newWin.close();
        showToast('建立資料夾失敗：' + (err.message || '請確認 Apps Script 已更新'), 'error');
      } finally {
        btn.disabled = false;
        btn.textContent = '步驟 1A：自動建立專屬資料夾並開啟上傳';
      }
    });
    $('large-video-close')?.addEventListener('click', closeLargeVideoModal);
    $('large-video-modal')?.addEventListener('click', (e) => {
      if (e.target === $('large-video-modal')) closeLargeVideoModal();
    });
    $('btn-large-video-paste')?.addEventListener('click', async () => {
      try {
        const text = await navigator.clipboard.readText();
        if (text && text.trim()) {
          $('large-video-url-input').value = text.trim();
          showToast('已從剪貼簿貼上連結', 'success', 1600);
        } else {
          showToast('剪貼簿目前沒有連結', 'warn', 1600);
        }
      } catch {
        showToast('請長按上方輸入框直接貼上連結', 'info', 2000);
      }
    });
    $('btn-large-video-apply')?.addEventListener('click', () => {
      const url = $('large-video-url-input').value.trim();
      if (!url) {
        showToast('請先貼上 Google Drive 或 YouTube 連結', 'warn');
        return;
      }
      state.editingVideos.push(url);
      renderEditingVideos();
      $('edit-video-upload-status').textContent = '已加入雲端影片清單（頁內可直接播放）';
      saveEditorDraft();
      closeLargeVideoModal();
      showToast('已加入影片清單！', 'success');
    });

    $('edit-pdf-file-input')?.addEventListener('change', async (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const status = $('edit-pdf-upload-status');
      status.textContent = '';
      setUploadProgress('pdf', true, '正在上傳 PDF...', 5);
      try {
        const folderName = ($('edit-title')?.value || '').trim();
        const categoryName = ($('edit-category')?.value || '').trim();
        const uploaded = await window.API.uploadFile(
          file,
          false,
          (pct, phase) => {
            const msg = phase === 'processing' ? 'Google Drive 寫入中...' : '正在上傳 PDF...';
            setUploadProgress('pdf', true, msg, pct);
          },
          { categoryName, folderName, mediaType: 'pdf' }
        );
        $('edit-pdf-url').value = uploaded.driveUrl;
        saveEditorDraft();
        setUploadProgress('pdf', true, 'PDF 上傳完成！', 100);
        setTimeout(() => setUploadProgress('pdf', false), 1400);
        status.textContent = `已上傳：${uploaded.fileName}`;
      } catch (err) {
        setUploadProgress('pdf', false);
        status.textContent = '';
        showToast(err.message || 'PDF 上傳失敗', 'error');
      }
      e.target.value = '';
    });

    $('editor-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const submitBtn = $('editor-submit-top');
      submitBtn.disabled = true;
      submitBtn.textContent = '儲存中...';

      const imagesFromText = $('edit-images-text')
        .value.split(/[\r\n,]+/)
        .map((s) => s.trim())
        .filter(Boolean);

      // 若輸入框還有尚未按「加入」的影片/錄音連結，儲存時貼心自動納入清單
      const pendingVideoUrl = $('edit-video-url').value.trim();
      const finalVideos = [...state.editingVideos];
      if (pendingVideoUrl && !finalVideos.includes(pendingVideoUrl)) {
        finalVideos.push(pendingVideoUrl);
      }
      const pendingAudioUrl = $('edit-audio-url').value.trim();
      const finalAudios = [...state.editingAudios];
      if (pendingAudioUrl && !finalAudios.includes(pendingAudioUrl)) {
        finalAudios.push(pendingAudioUrl);
      }

      const chosenTheme = $('edit-cover-theme')?.value || 'forest';

      const payload = {
        id: $('edit-id').value.trim(),
        shareToken: $('edit-share-token').value.trim(),
        title: $('edit-title').value.trim(),
        product: 'theme:' + chosenTheme,
        category: splitMulti($('edit-category').value).join(', ') || (state.activeChannel === 'audio' ? '產品課程' : '營養保健（紐崔萊）'),
        contentType: splitMulti($('edit-content-type').value).join(', ') || '421故事',
        tags: splitMulti($('edit-tags').value),
        summary: $('edit-summary').value.trim(),
        images: imagesFromText,
        pdfUrl: $('edit-pdf-url').value.trim(),
        videoUrl: finalVideos[0] || '',
        videos: finalVideos,
        audioUrl: finalAudios[0] || '',
        audios: finalAudios,
        externalUrl: $('edit-external-url').value.trim(),
        featured: $('edit-featured').checked,
        allowShare: $('edit-allow-share').checked
      };

      try {
        const saved = await window.API.saveItem(payload);
        if (!editingTargetItem) clearEditorDraft();
        const idx = state.items.findIndex((i) => i.id === saved.id);
        if (idx >= 0) state.items[idx] = saved;
        else state.items.unshift(saved);
        if (saved.category) state.expandedCategories.add(saved.category);
        await refreshCachedKeys();
        closeEditorModal();
        renderAll();
        showToast('已儲存至雲端資料庫', 'success');
      } catch (err) {
        showToast('儲存失敗：' + err.message, 'error');
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = '儲存';
      }
    });

    // 離線與帳號彈窗
    $('offline-close')?.addEventListener('click', () => $('offline-modal').classList.add('hidden'));
    $('offline-modal')?.addEventListener('click', (e) => {
      if (e.target === $('offline-modal')) $('offline-modal').classList.add('hidden');
    });
    $('btn-offline-sync-now')?.addEventListener('click', async () => {
      $('offline-modal').classList.add('hidden');
      await syncFromCloud(true);
    });
    $('btn-offline-clear')?.addEventListener('click', async () => {
      const ok = await showConfirmDialog({
        title: '清除離線快取',
        message: '確定要清除本機已下載的圖片與 PDF 快取嗎？（雲端 Google Sheet 與檔案不會被刪除）',
        confirmText: '確定清除'
      });
      if (!ok) return;
      await window.OfflineDB.clearAllFiles();
      state.objectUrlMap.forEach((u) => URL.revokeObjectURL(u));
      state.objectUrlMap.clear();
      await refreshCachedKeys();
      $('offline-modal').classList.add('hidden');
      renderAll();
      showToast('已清除離線快取', 'success');
    });

    $('account-close')?.addEventListener('click', () => $('account-modal').classList.add('hidden'));
    $('account-modal')?.addEventListener('click', (e) => {
      if (e.target === $('account-modal')) $('account-modal').classList.add('hidden');
    });
    $('btn-logout')?.addEventListener('click', () => {
      window.API.clearSession();
      state.session = null;
      $('account-modal').classList.add('hidden');
      showAuthView();
      showToast('已登出此裝置', 'info');
    });
  }
})();
