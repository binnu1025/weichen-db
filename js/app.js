/**
 * 緯宸資料庫 - 主應用程式控制器 (app.js)
 */
(function () {
  const state = {
    session: null,
    items: [],
    favorites: new Set(),
    cachedFileKeys: new Set(),
    objectUrlMap: new Map(), // normalizedFileKey -> objectURL

    // 視圖與篩選狀態
    viewMode: 'products', // 'products' | 'all'
    selectedProduct: '',  // 點進某個產品時有值
    productSubTab: '',    // 產品專區內的內容性質分頁
    searchQuery: '',
    selectedCategory: '全部',
    selectedContentType: '',
    onlyFeatured: false,
    onlyFavorites: false,
    onlyOffline: false,

    // 編輯中的圖片清單
    editingImages: [],
    isBatchDownloading: false
  };

  const $ = (id) => document.getElementById(id);

  // ===== 初始化入口 =====
  document.addEventListener('DOMContentLoaded', async () => {
    registerServiceWorker();
    applySiteBranding();
    window.MediaViewer.initViewerEvents();
    bindGlobalEvents();
    updateNetworkStatus();

    // 檢查是否為「單篇免密碼分享連結」 (?share=ID&k=TOKEN)
    const params = new URLSearchParams(window.location.search);
    const shareId = params.get('share');
    const shareKey = params.get('k');
    if (shareId && shareKey) {
      await initPublicShareView(shareId, shareKey);
      return;
    }

    // 檢查本機已保存的登入狀態（本人 Gmail 登入後免重登，離線也能直接進）
    const savedSession = window.API.getSession();
    if (savedSession) {
      state.session = savedSession;
      await enterMainApp();
    } else {
      showAuthView();
    }
  });

  function registerServiceWorker() {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('./sw.js').catch((err) => {
        console.warn('Service Worker 註冊失敗:', err);
      });
    }
  }

  function applySiteBranding() {
    const name = (window.APP_CONFIG && window.APP_CONFIG.SITE_NAME) || '緯宸資料庫';
    const sub = (window.APP_CONFIG && window.APP_CONFIG.SITE_SUBTITLE) || '';
    document.title = name;
    if ($('auth-site-name')) $('auth-site-name').textContent = name;
    if ($('auth-site-subtitle')) $('auth-site-subtitle').textContent = sub;
    if ($('main-site-name')) $('main-site-name').textContent = name;
    if ($('public-site-name')) $('public-site-name').textContent = name;
  }

  // ===== Toast 通知 =====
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

  // ===== 工具函式 =====
  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function highlightText(text, query) {
    const safe = escapeHtml(text);
    const q = (query || '').trim();
    if (!q) return safe;
    const escapedQ = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(`(${escapedQ})`, 'gi');
    return safe.replace(re, '<mark>$1</mark>');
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

  function isItemCachedOffline(item) {
    const mediaUrls = [...(item.images || [])];
    if (item.pdfUrl) mediaUrls.push(item.pdfUrl);
    if (mediaUrls.length === 0) return true; // 純文字或影片連結，文字本身已離線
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
      $('guest-password-input').placeholder = '示範模式：輸入任意字元（如 amway888）';
      return;
    }

    initGoogleSignInButton();
  }

  function initGoogleSignInButton() {
    const container = $('google-signin-container');
    const clientId = (window.APP_CONFIG && window.APP_CONFIG.GOOGLE_CLIENT_ID || '').trim();
    if (!clientId) {
      container.innerHTML =
        '<div class="auth-error">尚未於 <code>config.js</code> 填入 GOOGLE_CLIENT_ID，請先照教學完成設定。</div>';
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
              showToast(`歡迎回來，${state.session.name}！`, 'success');
              await enterMainApp();
            } catch (err) {
              showAuthError(err.message || 'Google 登入失敗');
            }
          }
        });
        container.innerHTML = '';
        window.google.accounts.id.renderButton(container, {
          theme: 'filled_blue',
          size: 'large',
          shape: 'pill',
          text: 'signin_with',
          width: 300
        });
      } else if (retries > 0) {
        setTimeout(() => tryRender(retries - 1), 300);
      } else {
        container.innerHTML = '<p class="auth-hint">離線狀態無法載入 Google 登入按鈕，請連網後登入一次即可永久記住。</p>';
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

    const isAdmin = state.session && state.session.role === 'admin';
    $('btn-add-item').classList.toggle('hidden', !isAdmin);
    $('main-demo-bar').classList.toggle('hidden', !window.API.isDemoMode());

    // 載入我的最愛 & 本機離線快取清單
    const favs = (await window.OfflineDB.getMeta('favorites', [])) || [];
    state.favorites = new Set(favs);
    await refreshCachedKeys();

    // 先立刻從 IndexedDB 載入上次的資料（0 秒秒開，離線可用）
    state.items = await window.OfflineDB.getAllItems();
    const lastSync = await window.OfflineDB.getMeta('lastSync');
    $('sync-time-label').textContent = lastSync ? `同步於 ${formatSyncTime(lastSync)}` : '本機快取';

    populateContentTypeSelects();
    renderAll();

    // 若在線上，背景自動同步最新 Google Sheet 資料
    if (navigator.onLine) {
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
      $('sync-time-label').textContent = `同步於 ${formatSyncTime(res.serverTime)}`;
      await refreshCachedKeys();
      renderAll();
      if (showLoadingToast) showToast(`已同步最新資料（共 ${state.items.length} 筆）`, 'success');
    } catch (err) {
      if (err.code === 'UNAUTHORIZED') {
        window.API.clearSession();
        showToast('登入憑證已過期，請重新登入', 'warn');
        showAuthView();
        return;
      }
      showToast('同步失敗：' + (err.message || '請檢查網路或 API 設定'), 'error');
    } finally {
      syncBtn.disabled = false;
    }
  }

  function populateContentTypeSelects() {
    const types = (window.APP_CONFIG && window.APP_CONFIG.CONTENT_TYPES) || [
      '見證案例', '故事分享', '產品資料', '圖片DM', '影片連結', '常用表單'
    ];
    const filterSel = $('filter-content-type');
    filterSel.innerHTML = '<option value="">全部性質</option>' +
      types.map((t) => `<option value="${escapeHtml(t)}">${escapeHtml(t)}</option>`).join('');

    const editSel = $('edit-content-type');
    editSel.innerHTML = types.map((t) => `<option value="${escapeHtml(t)}">${escapeHtml(t)}</option>`).join('');
  }

  // ===== 3. 篩選與渲染 =====
  function getFilteredItems(ignoreProductSubTab = false) {
    const q = state.searchQuery.trim().toLowerCase();
    return state.items
      .filter((item) => {
        if (state.selectedCategory !== '全部' && item.category !== state.selectedCategory) return false;
        if (state.selectedContentType && item.contentType !== state.selectedContentType) return false;
        if (state.onlyFeatured && !item.featured) return false;
        if (state.onlyFavorites && !state.favorites.has(item.id)) return false;
        if (state.onlyOffline && !isItemCachedOffline(item)) return false;

        if (state.selectedProduct) {
          const pName = item.product || '未分類產品';
          if (pName !== state.selectedProduct) return false;
          if (!ignoreProductSubTab && state.productSubTab && item.contentType !== state.productSubTab) {
            return false;
          }
        }

        if (q) {
          const haystack = [
            item.title,
            item.product,
            item.category,
            item.contentType,
            item.summary,
            ...(item.tags || [])
          ]
            .join(' ')
            .toLowerCase();
          if (!haystack.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (a.featured !== b.featured) return a.featured ? -1 : 1;
        return String(b.updatedAt || '').localeCompare(String(a.updatedAt || ''));
      });
  }

  function renderAll() {
    renderCategoryPills();

    // 若正在搜尋或啟用特定篩選，直接顯示資料卡片方便快速找到結果
    const isSearching = Boolean(state.searchQuery.trim());
    const showProductOverview =
      state.viewMode === 'products' && !state.selectedProduct && !isSearching;

    $('product-banner').classList.toggle('hidden', !state.selectedProduct);

    if (showProductOverview) {
      renderProductsGrid();
    } else {
      if (state.selectedProduct) renderProductBanner();
      renderItemsGrid();
    }
  }

  function renderCategoryPills() {
    const defaultCats = (window.APP_CONFIG && window.APP_CONFIG.DEFAULT_CATEGORIES) || [];
    const itemCats = state.items.map((it) => it.category).filter(Boolean);
    const allCats = ['全部', ...Array.from(new Set([...defaultCats, ...itemCats]))];

    $('category-pills').innerHTML = allCats
      .map(
        (cat) => `
        <button class="pill ${state.selectedCategory === cat ? 'active' : ''}" data-cat="${escapeHtml(cat)}" type="button">
          ${escapeHtml(cat)}
        </button>`
      )
      .join('');

    $('category-pills').querySelectorAll('.pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.selectedCategory = btn.dataset.cat;
        state.selectedProduct = '';
        state.productSubTab = '';
        renderAll();
      });
    });
  }

  function renderProductsGrid() {
    const filtered = getFilteredItems(true);
    $('result-count').textContent = `${filtered.length} 筆資料`;

    const grid = $('products-grid');
    const itemsGrid = $('items-grid');
    const empty = $('empty-state');

    itemsGrid.classList.add('hidden');
    if (filtered.length === 0) {
      grid.classList.add('hidden');
      empty.classList.remove('hidden');
      return;
    }

    empty.classList.add('hidden');
    grid.classList.remove('hidden');

    // 依產品名稱分組
    const map = new Map();
    for (const it of filtered) {
      const pName = (it.product || '').trim() || '其他綜合資料';
      if (!map.has(pName)) {
        map.set(pName, {
          name: pName,
          category: it.category || '',
          items: [],
          photoCount: 0,
          pdfCount: 0,
          videoCount: 0,
          storyCount: 0,
          coverUrl: ''
        });
      }
      const g = map.get(pName);
      g.items.push(it);
      g.photoCount += (it.images || []).length;
      if (it.pdfUrl) g.pdfCount++;
      if (it.videoUrl) g.videoCount++;
      if (it.contentType === '見證案例' || it.contentType === '故事分享') g.storyCount++;
      if (!g.coverUrl && it.images && it.images.length > 0) g.coverUrl = it.images[0];
    }

    const groups = Array.from(map.values()).sort((a, b) => b.items.length - a.items.length);

    grid.innerHTML = groups
      .map(
        (g) => `
      <article class="product-card" data-product="${escapeHtml(g.name)}">
        <div class="product-card-cover" data-lazy-cover="${escapeHtml(g.coverUrl)}">
          <div class="product-card-placeholder">📦</div>
          <div class="cover-badges-top">
            <span class="badge badge-dark">${escapeHtml(g.category)}</span>
            <span class="badge badge-navy">${g.items.length} 筆資料</span>
          </div>
        </div>
        <div class="product-card-body">
          <h3 class="product-card-title">${escapeHtml(g.name)}</h3>
          <div class="product-card-stats">
            ${g.storyCount ? `<span class="stat-chip">💬 ${g.storyCount} 篇案例故事</span>` : ''}
            ${g.photoCount ? `<span class="stat-chip">📷 ${g.photoCount} 張圖</span>` : ''}
            ${g.pdfCount ? `<span class="stat-chip">📄 ${g.pdfCount} 份 PDF</span>` : ''}
            ${g.videoCount ? `<span class="stat-chip">🎬 ${g.videoCount} 部影片</span>` : ''}
          </div>
        </div>
      </article>`
      )
      .join('');

    grid.querySelectorAll('.product-card').forEach((card) => {
      card.addEventListener('click', () => {
        state.selectedProduct = card.dataset.product;
        state.productSubTab = '';
        renderAll();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    });

    hydrateLazyCovers(grid);
  }

  function renderProductBanner() {
    const allInProduct = getFilteredItems(true);
    $('product-banner-title').textContent = state.selectedProduct;
    $('product-banner-meta').textContent = `共 ${allInProduct.length} 筆相關資料・可點下方性質快速篩選`;

    const types = Array.from(new Set(allInProduct.map((it) => it.contentType).filter(Boolean)));
    const tabs = [{ label: `全部 (${allInProduct.length})`, value: '' }].concat(
      types.map((t) => ({
        label: `${t} (${allInProduct.filter((i) => i.contentType === t).length})`,
        value: t
      }))
    );

    $('product-subtabs').innerHTML = tabs
      .map(
        (tab) => `
      <button class="pill ${state.productSubTab === tab.value ? 'active' : ''}" data-subtab="${escapeHtml(tab.value)}" type="button">
        ${escapeHtml(tab.label)}
      </button>`
      )
      .join('');

    $('product-subtabs').querySelectorAll('.pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.productSubTab = btn.dataset.subtab;
        renderAll();
      });
    });
  }

  function renderItemsGrid() {
    const filtered = getFilteredItems(false);
    $('result-count').textContent = `${filtered.length} 筆資料`;

    $('products-grid').classList.add('hidden');
    const grid = $('items-grid');
    const empty = $('empty-state');

    if (filtered.length === 0) {
      grid.classList.add('hidden');
      empty.classList.remove('hidden');
      return;
    }

    empty.classList.add('hidden');
    grid.classList.remove('hidden');

    const q = state.searchQuery.trim();
    grid.innerHTML = filtered
      .map((item) => {
        const imgCount = (item.images || []).length;
        const coverUrl = imgCount > 0 ? item.images[0] : '';
        const cached = isItemCachedOffline(item);
        const isFav = state.favorites.has(item.id);
        const hasMedia = imgCount > 0 || Boolean(item.pdfUrl);

        let emptyIco = '📝';
        let emptyLabel = '文字故事與筆記';
        if (item.pdfUrl) { emptyIco = '📄'; emptyLabel = 'PDF 檔案文件'; }
        else if (item.videoUrl) { emptyIco = '🎬'; emptyLabel = '影音分享連結'; }

        return `
        <article class="item-card" data-id="${escapeHtml(item.id)}">
          <div class="item-cover" data-lazy-cover="${escapeHtml(coverUrl)}" data-action="open">
            <div class="item-cover-empty">
              <span class="big-ico">${emptyIco}</span>
              <span>${emptyLabel}</span>
            </div>
            <div class="cover-badges-top">
              <div>
                ${item.featured ? '<span class="badge badge-amber">⭐ 精選</span>' : ''}
              </div>
              <div>
                ${cached && hasMedia ? '<span class="badge badge-green">✓ 已離線</span>' : ''}
              </div>
            </div>
            <div class="cover-badges-bottom">
              ${imgCount > 0 ? `<span class="badge badge-dark">📷 ${imgCount} 張</span>` : ''}
              ${item.pdfUrl ? '<span class="badge badge-dark">📄 PDF</span>' : ''}
              ${item.videoUrl ? '<span class="badge badge-dark">🎬 影片</span>' : ''}
            </div>
          </div>

          <div class="item-body" data-action="open">
            <div class="item-meta-row">
              ${item.product ? `<span class="badge badge-navy">${highlightText(item.product, q)}</span>` : ''}
              <span class="badge badge-teal">${escapeHtml(item.contentType || '資料')}</span>
              <span class="badge badge-gray">${escapeHtml(item.category || '')}</span>
            </div>
            <h3 class="item-title">${highlightText(item.title, q)}</h3>
            ${item.summary ? `<p class="item-summary">${highlightText(item.summary, q)}</p>` : ''}
            ${
              (item.tags || []).length > 0
                ? `<div class="item-tags">${item.tags
                    .slice(0, 5)
                    .map((t) => `<span class="tag">#${highlightText(t, q)}</span>`)
                    .join('')}</div>`
                : ''
            }
          </div>

          <div class="item-actions">
            <div class="item-actions-left">
              <button class="btn btn-line btn-xs" data-action="share-line" type="button">💬 分享到 LINE</button>
              ${
                item.allowShare
                  ? '<button class="btn btn-line-outline btn-xs" data-action="share-link" type="button" title="分享單篇免密碼連結">🔗 連結</button>'
                  : ''
              }
            </div>
            <div class="item-actions-right">
              ${
                hasMedia
                  ? `<button class="btn btn-outline btn-xs" data-action="cache-item" type="button" title="${cached ? '已離線保存' : '下載離線看'}">${cached ? '✅' : '📥'}</button>`
                  : ''
              }
              <button class="btn btn-outline btn-xs" data-action="fav" type="button" title="加入我的最愛">${isFav ? '❤️' : '🤍'}</button>
            </div>
          </div>
        </article>`;
      })
      .join('');

    grid.querySelectorAll('.item-card').forEach((card) => {
      const item = state.items.find((i) => i.id === card.dataset.id);
      if (!item) return;

      card.querySelectorAll('[data-action="open"]').forEach((el) => {
        el.addEventListener('click', () => openDetailModal(item));
      });
      card.querySelector('[data-action="share-line"]')?.addEventListener('click', (e) => {
        e.stopPropagation();
        window.ShareHelper.shareMediaToLine(item, { onNotify: showToast });
      });
      card.querySelector('[data-action="share-link"]')?.addEventListener('click', (e) => {
        e.stopPropagation();
        window.ShareHelper.sharePublicLinkToLine(item, showToast);
      });
      card.querySelector('[data-action="cache-item"]')?.addEventListener('click', async (e) => {
        e.stopPropagation();
        await cacheSingleItem(item);
        renderAll();
      });
      card.querySelector('[data-action="fav"]')?.addEventListener('click', async (e) => {
        e.stopPropagation();
        await toggleFavorite(item.id);
        renderAll();
      });
    });

    hydrateLazyCovers(grid);
  }

  async function hydrateLazyCovers(container) {
    const nodes = container.querySelectorAll('[data-lazy-cover]');
    for (const node of nodes) {
      const url = node.dataset.lazyCover;
      if (!url) continue;

      const key = window.OfflineDB.normalizeFileKey(url);
      // 若已在快取中或目前在線上，載入封面縮圖
      if (!state.cachedFileKeys.has(key) && !navigator.onLine && !url.startsWith('demo://')) {
        continue;
      }
      resolveMediaObjectUrl(url)
        .then((objUrl) => {
          if (!objUrl || !node.isConnected) return;
          const img = document.createElement('img');
          img.src = objUrl;
          img.alt = '';
          img.loading = 'lazy';
          const placeholder = node.querySelector('.item-cover-empty, .product-card-placeholder');
          if (placeholder) placeholder.replaceWith(img);
        })
        .catch(() => {});
    }
  }

  async function toggleFavorite(id) {
    if (state.favorites.has(id)) {
      state.favorites.delete(id);
      showToast('已從我的最愛移除', 'info', 1800);
    } else {
      state.favorites.add(id);
      showToast('已加入我的最愛 ❤️', 'success', 1800);
    }
    await window.OfflineDB.setMeta('favorites', Array.from(state.favorites));
  }

  // ===== 4. 離線下載（單筆 & 批次）=====
  async function cacheSingleItem(item) {
    const urls = [...(item.images || [])];
    if (item.pdfUrl) urls.push(item.pdfUrl);
    if (urls.length === 0) {
      showToast('此資料的文字內容已自動支援離線查詢', 'info');
      return;
    }

    showToast(`正在下載「${item.title}」的 ${urls.length} 個檔案供離線觀看...`, 'info', 2500);
    let okCount = 0;
    for (const u of urls) {
      try {
        await window.API.fetchFileBlob(u);
        okCount++;
      } catch (err) {
        console.warn('離線下載失敗:', u, err);
      }
    }
    await refreshCachedKeys();
    if (okCount === urls.length) {
      showToast(`✅ 已離線保存「${item.title}」，沒網路也能看與分享！`, 'success');
    } else {
      showToast(`部分檔案下載失敗（成功 ${okCount}/${urls.length}）`, 'warn');
    }
  }

  async function batchDownloadItems(items) {
    if (state.isBatchDownloading) return;
    const allUrls = [];
    for (const it of items) {
      (it.images || []).forEach((u) => allUrls.push(u));
      if (it.pdfUrl) allUrls.push(it.pdfUrl);
    }
    const uniqueUrls = Array.from(new Set(allUrls)).filter(
      (u) => !state.cachedFileKeys.has(window.OfflineDB.normalizeFileKey(u))
    );

    if (uniqueUrls.length === 0) {
      showToast('✅ 清單內的所有圖片與 PDF 都已經離線保存完畢！', 'success');
      return;
    }

    if (!navigator.onLine && !window.API.isDemoMode()) {
      showToast('目前處於離線狀態，請連網後再執行批次下載', 'warn');
      return;
    }

    state.isBatchDownloading = true;
    const box = $('batch-progress');
    const label = $('batch-progress-label');
    const pct = $('batch-progress-pct');
    const bar = $('batch-progress-bar');
    box.classList.remove('hidden');

    let done = 0;
    let failed = 0;
    for (const u of uniqueUrls) {
      label.textContent = `正在離線下載圖片與 PDF (${done + 1} / ${uniqueUrls.length})...`;
      try {
        await window.API.fetchFileBlob(u);
      } catch {
        failed++;
      }
      done++;
      const p = Math.round((done / uniqueUrls.length) * 100);
      pct.textContent = p + '%';
      bar.style.width = p + '%';
    }

    await refreshCachedKeys();
    state.isBatchDownloading = false;
    setTimeout(() => box.classList.add('hidden'), 1200);
    renderAll();

    if (failed === 0) {
      showToast(`✅ 完成！已成功離線保存 ${done} 個檔案`, 'success');
    } else {
      showToast(`離線下載結束（成功 ${done - failed}、失敗 ${failed}）`, 'warn');
    }
  }

  // ===== 5. 資料詳情彈窗 =====
  async function openDetailModal(item) {
    const modal = $('detail-modal');
    const badges = $('detail-badges');
    const body = $('detail-body');
    const footer = $('detail-footer');

    badges.innerHTML = [
      item.product ? `<span class="badge badge-navy">${escapeHtml(item.product)}</span>` : '',
      `<span class="badge badge-teal">${escapeHtml(item.contentType || '資料')}</span>`,
      `<span class="badge badge-gray">${escapeHtml(item.category || '')}</span>`,
      item.featured ? '<span class="badge badge-amber">⭐ 精選</span>' : ''
    ].join('');

    body.innerHTML = buildItemDetailHtml(item, false);

    const isAdmin = state.session && state.session.role === 'admin';
    const hasMedia = (item.images || []).length > 0 || Boolean(item.pdfUrl);
    const cached = isItemCachedOffline(item);

    footer.innerHTML = `
      <div class="item-actions-left">
        ${
          hasMedia
            ? `<button id="detail-cache-btn" class="btn btn-teal-soft btn-sm" type="button">
                 ${cached ? '✅ 已離線保存' : '📥 下載供離線觀看'}
               </button>`
            : ''
        }
        <button id="detail-fav-btn" class="btn btn-outline btn-sm" type="button">
          ${state.favorites.has(item.id) ? '❤️ 已收藏' : '🤍 加入最愛'}
        </button>
      </div>
      <div class="item-actions-right">
        ${
          isAdmin
            ? `<button id="detail-edit-btn" class="btn btn-outline btn-sm" type="button">✏️ 編輯</button>
               <button id="detail-delete-btn" class="btn btn-danger-outline btn-sm" type="button">🗑️ 刪除</button>`
            : ''
        }
      </div>
    `;

    modal.classList.remove('hidden');
    document.body.style.overflow = 'hidden';

    // 綁定詳情內互動事件（多圖載入、PDF、影片、雙模式 LINE 分享）
    await wireItemDetailInteractions(body, item, null);

    $('detail-cache-btn')?.addEventListener('click', async () => {
      await cacheSingleItem(item);
      $('detail-cache-btn').textContent = '✅ 已離線保存';
      renderAll();
    });

    $('detail-fav-btn')?.addEventListener('click', async () => {
      await toggleFavorite(item.id);
      $('detail-fav-btn').textContent = state.favorites.has(item.id) ? '❤️ 已收藏' : '🤍 加入最愛';
      renderAll();
    });

    $('detail-edit-btn')?.addEventListener('click', () => {
      closeDetailModal();
      openEditorModal(item);
    });

    $('detail-delete-btn')?.addEventListener('click', async () => {
      if (!confirm(`確定要永久刪除「${item.title}」嗎？`)) return;
      try {
        await window.API.deleteItem(item.id);
        state.items = state.items.filter((i) => i.id !== item.id);
        closeDetailModal();
        renderAll();
        showToast('已刪除資料', 'success');
      } catch (err) {
        showToast('刪除失敗：' + err.message, 'error');
      }
    });
  }

  function closeDetailModal() {
    $('detail-modal').classList.add('hidden');
    document.body.style.overflow = '';
  }

  function buildItemDetailHtml(item, isPublicView) {
    const imgCount = (item.images || []).length;
    return `
      <h2 class="detail-title">${escapeHtml(item.title)}</h2>

      ${
        imgCount > 0
          ? `<div class="detail-gallery">
               <div class="gallery-main" id="detail-gallery-main">
                 <div class="loading-box" style="color:#cbd5e1">正在載入照片...</div>
               </div>
               ${imgCount > 1 ? '<div class="gallery-thumbs" id="detail-gallery-thumbs"></div>' : ''}
             </div>`
          : ''
      }

      ${
        item.summary
          ? `<div class="detail-story-box">
               <div class="detail-story-head">
                 <span>📝 故事與重點說明</span>
                 <button class="btn btn-outline btn-xs" data-detail-act="copy-text" type="button">📋 複製文案</button>
               </div>
               <p class="detail-story-text">${escapeHtml(item.summary)}</p>
             </div>`
          : ''
      }

      ${
        item.pdfUrl || item.videoUrl || item.externalUrl
          ? `<div class="detail-resources">
               ${item.pdfUrl ? '<button class="btn btn-primary btn-sm" data-detail-act="open-pdf" type="button">📄 開啟 PDF 文件（可離線閱讀）</button>' : ''}
               ${item.videoUrl ? '<button class="btn btn-outline btn-sm" data-detail-act="open-video" type="button">🎬 觀看影片（需連網）</button>' : ''}
               ${item.externalUrl ? `<a class="btn btn-outline btn-sm" href="${escapeHtml(item.externalUrl)}" target="_blank" rel="noopener">🔗 開啟參考網頁</a>` : ''}
             </div>`
          : ''
      }

      ${
        (item.tags || []).length > 0
          ? `<div class="item-tags" style="margin-bottom:16px">
               ${item.tags.map((t) => `<span class="tag">#${escapeHtml(t)}</span>`).join('')}
             </div>`
          : ''
      }

      <div class="detail-share-panel">
        <div class="detail-share-title">💬 一鍵分享到 LINE（免先下載到相簿）</div>
        <div class="detail-share-btns">
          <button class="btn btn-line btn-sm" data-detail-act="share-media" type="button">
            💬 直接分享${imgCount > 0 ? `照片(${imgCount}張)＋文案` : '圖文'}到 LINE
          </button>
          ${
            !isPublicView && item.allowShare
              ? `<button class="btn btn-line-outline btn-sm" data-detail-act="share-link" type="button">
                   🔗 分享「單篇免密碼連結」到 LINE
                 </button>
                 <button class="btn btn-outline btn-sm" data-detail-act="copy-link" type="button">
                   📋 複製單篇連結
                 </button>`
              : !isPublicView
              ? '<span class="badge badge-gray">🔒 此篇未開放單篇公開連結（僅限內部）</span>'
              : ''
          }
        </div>
      </div>
    `;
  }

  async function wireItemDetailInteractions(container, item, publicContext) {
    // 1. 載入多張照片
    const loadedUrls = [];
    if ((item.images || []).length > 0) {
      const mainBox = container.querySelector('#detail-gallery-main');
      const thumbsBox = container.querySelector('#detail-gallery-thumbs');

      for (const u of item.images) {
        try {
          const objUrl = await resolveMediaObjectUrl(u, publicContext);
          if (objUrl) loadedUrls.push(objUrl);
        } catch (err) {
          console.warn('圖片載入失敗:', u, err);
        }
      }

      if (loadedUrls.length > 0 && mainBox) {
        let activeIdx = 0;
        const renderActive = () => {
          mainBox.innerHTML = `<img src="${loadedUrls[activeIdx]}" alt="${escapeHtml(item.title)}" />`;
          if (thumbsBox) {
            thumbsBox.querySelectorAll('.gallery-thumb').forEach((t, idx) => {
              t.classList.toggle('active', idx === activeIdx);
            });
          }
        };
        mainBox.addEventListener('click', () => window.MediaViewer.openLightbox(loadedUrls, activeIdx));
        if (thumbsBox) {
          thumbsBox.innerHTML = loadedUrls
            .map(
              (u, idx) =>
                `<div class="gallery-thumb ${idx === 0 ? 'active' : ''}" data-idx="${idx}"><img src="${u}" alt="" /></div>`
            )
            .join('');
          thumbsBox.querySelectorAll('.gallery-thumb').forEach((t) => {
            t.addEventListener('click', () => {
              activeIdx = Number(t.dataset.idx);
              renderActive();
            });
          });
        }
        renderActive();
      } else if (mainBox) {
        mainBox.innerHTML = '<div class="loading-box" style="color:#cbd5e1">目前離線且照片尚未下載到本機</div>';
      }
    }

    // 2. 複製文案
    container.querySelector('[data-detail-act="copy-text"]')?.addEventListener('click', async () => {
      const text = window.ShareHelper.buildShareText(item);
      await window.ShareHelper.copyText(text);
      showToast('已複製故事與介紹文案！', 'success');
    });

    // 3. 開啟 PDF 離線閱讀器
    container.querySelector('[data-detail-act="open-pdf"]')?.addEventListener('click', async () => {
      try {
        showToast('正在開啟 PDF...', 'info', 1800);
        const rec = await window.API.fetchFileBlob(item.pdfUrl, { publicContext });
        await refreshCachedKeys();
        await window.MediaViewer.openPdfViewer(rec.blob, item.title);
      } catch (err) {
        showToast('無法開啟 PDF：' + err.message, 'error');
      }
    });

    // 4. 開啟影片
    container.querySelector('[data-detail-act="open-video"]')?.addEventListener('click', () => {
      if (!navigator.onLine) {
        showToast('外部影片需要網路連線才能播放，請連網後再開啟', 'warn');
        return;
      }
      window.open(item.videoUrl, '_blank', 'noopener,noreferrer');
    });

    // 5. 雙模式 LINE 分享
    container.querySelector('[data-detail-act="share-media"]')?.addEventListener('click', () => {
      window.ShareHelper.shareMediaToLine(item, { publicContext, onNotify: showToast });
    });
    container.querySelector('[data-detail-act="share-link"]')?.addEventListener('click', () => {
      window.ShareHelper.sharePublicLinkToLine(item, showToast);
    });
    container.querySelector('[data-detail-act="copy-link"]')?.addEventListener('click', () => {
      window.ShareHelper.copyPublicLink(item, showToast);
    });
  }

  // ===== 6. 單篇免密碼公開分享頁 (?share=ID&k=TOKEN) =====
  async function initPublicShareView(id, shareToken) {
    $('auth-view').classList.add('hidden');
    $('main-view').classList.add('hidden');
    $('public-share-view').classList.remove('hidden');

    const box = $('public-share-content');
    try {
      const item = await window.API.getPublicItem(id, shareToken);
      document.title = `${item.title} - ${(window.APP_CONFIG && window.APP_CONFIG.SITE_NAME) || '緯宸資料庫'}`;
      const badgesHtml = `
        <div class="item-meta-row" style="margin-bottom:10px">
          ${item.product ? `<span class="badge badge-navy">${escapeHtml(item.product)}</span>` : ''}
          <span class="badge badge-teal">${escapeHtml(item.contentType || '分享')}</span>
          <span class="badge badge-gray">${escapeHtml(item.category || '')}</span>
        </div>`;
      box.innerHTML = badgesHtml + buildItemDetailHtml(item, true);
      await wireItemDetailInteractions(box, item, { id, shareToken });
    } catch (err) {
      box.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">🔒</div>
          <h3>無法開啟此分享頁面</h3>
          <p>${escapeHtml(err.message || '連結可能已失效或未開放公開分享')}</p>
        </div>`;
    }
  }

  // ===== 7. 管理員新增 / 編輯彈窗（含多圖與 PDF 上傳）=====
  function openEditorModal(item = null) {
    const isEdit = Boolean(item);
    $('editor-modal-title').textContent = isEdit ? '編輯資料' : '新增資料';

    // 更新產品與分類自動完成建議清單
    const products = Array.from(new Set(state.items.map((i) => i.product).filter(Boolean)));
    $('product-datalist').innerHTML = products.map((p) => `<option value="${escapeHtml(p)}"></option>`).join('');

    const defaultCats = (window.APP_CONFIG && window.APP_CONFIG.DEFAULT_CATEGORIES) || [];
    const cats = Array.from(new Set([...defaultCats, ...state.items.map((i) => i.category).filter(Boolean)]));
    $('category-datalist').innerHTML = cats.map((c) => `<option value="${escapeHtml(c)}"></option>`).join('');

    $('edit-id').value = isEdit ? item.id : '';
    $('edit-share-token').value = isEdit ? item.shareToken || '' : '';
    $('edit-title').value = isEdit ? item.title : '';
    $('edit-product').value = isEdit ? item.product || '' : state.selectedProduct || '';
    $('edit-category').value = isEdit
      ? item.category || '營養保健'
      : state.selectedCategory !== '全部'
      ? state.selectedCategory
      : '營養保健';
    $('edit-content-type').value = isEdit ? item.contentType || '見證案例' : '見證案例';
    $('edit-tags').value = isEdit ? (item.tags || []).join(', ') : '';
    $('edit-summary').value = isEdit ? item.summary || '' : '';
    $('edit-pdf-url').value = isEdit ? item.pdfUrl || '' : '';
    $('edit-video-url').value = isEdit ? item.videoUrl || '' : '';
    $('edit-external-url').value = isEdit ? item.externalUrl || '' : '';
    $('edit-featured').checked = isEdit ? Boolean(item.featured) : false;
    $('edit-allow-share').checked = isEdit ? item.allowShare !== false : true;

    state.editingImages = isEdit ? [...(item.images || [])] : [];
    $('edit-images-text').value = state.editingImages.join('\n');
    $('edit-image-upload-status').textContent = '';
    $('edit-pdf-upload-status').textContent = '';
    renderEditingImages();

    $('editor-modal').classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }

  function closeEditorModal() {
    $('editor-modal').classList.add('hidden');
    document.body.style.overflow = '';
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
      <div class="edit-image-chip" data-idx="${idx}" data-preview-url="${escapeHtml(u)}">
        <span>圖 ${idx + 1}</span>
        <button type="button" class="edit-image-remove" data-remove-idx="${idx}" title="移除此圖">✕</button>
      </div>`
      )
      .join('');

    list.querySelectorAll('.edit-image-remove').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.removeIdx);
        state.editingImages.splice(idx, 1);
        $('edit-images-text').value = state.editingImages.join('\n');
        renderEditingImages();
      });
    });

    list.querySelectorAll('.edit-image-chip').forEach((chip) => {
      const url = chip.dataset.previewUrl;
      resolveMediaObjectUrl(url)
        .then((objUrl) => {
          if (!objUrl || !chip.isConnected) return;
          const img = document.createElement('img');
          img.src = objUrl;
          chip.querySelector('span')?.replaceWith(img);
        })
        .catch(() => {});
    });
  }

  // ===== 8. 離線空間管理與帳號彈窗 =====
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
    $('account-role-badge').textContent = s.role === 'admin' ? '🔑 管理員（可新增編輯）' : '👤 夥伴訪客（唯讀）';
    $('account-name').textContent = s.name || '使用者';
    $('account-email').textContent = s.email || '';
    $('account-modal').classList.remove('hidden');
  }

  // ===== 全域事件綁定 =====
  function bindGlobalEvents() {
    window.addEventListener('online', updateNetworkStatus);
    window.addEventListener('offline', updateNetworkStatus);

    // 登入事件
    $('demo-admin-login-btn')?.addEventListener('click', async () => {
      state.session = await window.API.loginWithGoogle('demo');
      showToast('已進入示範管理員模式！', 'success');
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
        showToast('登入成功！', 'success');
        await enterMainApp();
      } catch (err) {
        showAuthError(err.message || '登入失敗');
      } finally {
        btn.disabled = false;
      }
    });

    // 頂部導覽按鈕
    $('btn-sync')?.addEventListener('click', () => syncFromCloud(true));
    $('btn-offline-mgr')?.addEventListener('click', openOfflineModal);
    $('btn-add-item')?.addEventListener('click', () => openEditorModal(null));
    $('btn-account')?.addEventListener('click', openAccountModal);

    $('btn-demo-reset')?.addEventListener('click', async () => {
      await window.OfflineDB.replaceAllItems(window.DemoData.getInitialItems());
      state.items = await window.OfflineDB.getAllItems();
      renderAll();
      showToast('已重設回預設範例資料', 'success');
    });

    // 搜尋與視圖切換
    $('search-input')?.addEventListener('input', (e) => {
      state.searchQuery = e.target.value;
      $('btn-clear-search').classList.toggle('hidden', !state.searchQuery);
      renderAll();
    });
    $('btn-clear-search')?.addEventListener('click', () => {
      state.searchQuery = '';
      $('search-input').value = '';
      $('btn-clear-search').classList.add('hidden');
      renderAll();
    });

    $('tab-mode-products')?.addEventListener('click', () => {
      state.viewMode = 'products';
      state.selectedProduct = '';
      state.productSubTab = '';
      $('tab-mode-products').classList.add('active');
      $('tab-mode-all').classList.remove('active');
      renderAll();
    });
    $('tab-mode-all')?.addEventListener('click', () => {
      state.viewMode = 'all';
      state.selectedProduct = '';
      state.productSubTab = '';
      $('tab-mode-all').classList.add('active');
      $('tab-mode-products').classList.remove('active');
      renderAll();
    });

    $('btn-back-products')?.addEventListener('click', () => {
      state.selectedProduct = '';
      state.productSubTab = '';
      renderAll();
    });

    // 篩選晶片
    $('filter-content-type')?.addEventListener('change', (e) => {
      state.selectedContentType = e.target.value;
      renderAll();
    });
    $('chip-featured')?.addEventListener('click', (e) => {
      state.onlyFeatured = !state.onlyFeatured;
      e.currentTarget.classList.toggle('active', state.onlyFeatured);
      renderAll();
    });
    $('chip-favorites')?.addEventListener('click', (e) => {
      state.onlyFavorites = !state.onlyFavorites;
      e.currentTarget.classList.toggle('active', state.onlyFavorites);
      renderAll();
    });
    $('chip-offline')?.addEventListener('click', (e) => {
      state.onlyOffline = !state.onlyOffline;
      e.currentTarget.classList.toggle('active', state.onlyOffline);
      renderAll();
    });

    $('btn-reset-filters')?.addEventListener('click', () => {
      state.searchQuery = '';
      $('search-input').value = '';
      $('btn-clear-search').classList.add('hidden');
      state.selectedCategory = '全部';
      state.selectedContentType = '';
      $('filter-content-type').value = '';
      state.selectedProduct = '';
      state.productSubTab = '';
      state.onlyFeatured = false;
      state.onlyFavorites = false;
      state.onlyOffline = false;
      $('chip-featured').classList.remove('active');
      $('chip-favorites').classList.remove('active');
      $('chip-offline').classList.remove('active');
      renderAll();
    });

    $('btn-batch-offline')?.addEventListener('click', () => {
      batchDownloadItems(getFilteredItems(false));
    });

    // 詳情彈窗關閉
    $('detail-close')?.addEventListener('click', closeDetailModal);
    $('detail-modal')?.addEventListener('click', (e) => {
      if (e.target === $('detail-modal')) closeDetailModal();
    });

    // 編輯器事件
    $('editor-close')?.addEventListener('click', closeEditorModal);
    $('editor-cancel')?.addEventListener('click', closeEditorModal);
    $('edit-images-text')?.addEventListener('change', (e) => {
      state.editingImages = e.target.value
        .split(/[\r\n,]+/)
        .map((s) => s.trim())
        .filter(Boolean);
      renderEditingImages();
    });

    // 多張照片上傳
    $('edit-image-file-input')?.addEventListener('change', async (e) => {
      const files = Array.from(e.target.files || []);
      if (files.length === 0) return;
      const compress = $('edit-compress-img').checked;
      const status = $('edit-image-upload-status');
      for (let i = 0; i < files.length; i++) {
        status.textContent = `正在上傳照片 (${i + 1}/${files.length})...`;
        try {
          const uploaded = await window.API.uploadFile(files[i], compress);
          state.editingImages.push(uploaded.driveUrl);
          $('edit-images-text').value = state.editingImages.join('\n');
          renderEditingImages();
        } catch (err) {
          showToast(err.message || '圖片上傳失敗', 'error');
        }
      }
      status.textContent = `✅ 已加入 ${files.length} 張照片`;
      e.target.value = '';
    });

    // PDF 上傳
    $('edit-pdf-file-input')?.addEventListener('change', async (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const status = $('edit-pdf-upload-status');
      status.textContent = '正在上傳 PDF 至 Google Drive...';
      try {
        const uploaded = await window.API.uploadFile(file, false);
        $('edit-pdf-url').value = uploaded.driveUrl;
        status.textContent = `✅ 已上傳：${uploaded.fileName}`;
      } catch (err) {
        status.textContent = '';
        showToast(err.message || 'PDF 上傳失敗', 'error');
      }
      e.target.value = '';
    });

    // 儲存表單
    $('editor-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const submitBtn = $('editor-submit');
      submitBtn.disabled = true;
      submitBtn.textContent = '儲存中...';

      const imagesFromText = $('edit-images-text')
        .value.split(/[\r\n,]+/)
        .map((s) => s.trim())
        .filter(Boolean);

      const payload = {
        id: $('edit-id').value.trim(),
        shareToken: $('edit-share-token').value.trim(),
        title: $('edit-title').value.trim(),
        product: $('edit-product').value.trim(),
        category: $('edit-category').value.trim() || '營養保健',
        contentType: $('edit-content-type').value || '見證案例',
        tags: $('edit-tags')
          .value.split(/[,，、]+/)
          .map((s) => s.trim())
          .filter(Boolean),
        summary: $('edit-summary').value.trim(),
        images: imagesFromText,
        pdfUrl: $('edit-pdf-url').value.trim(),
        videoUrl: $('edit-video-url').value.trim(),
        externalUrl: $('edit-external-url').value.trim(),
        featured: $('edit-featured').checked,
        allowShare: $('edit-allow-share').checked
      };

      try {
        const saved = await window.API.saveItem(payload);
        const idx = state.items.findIndex((i) => i.id === saved.id);
        if (idx >= 0) state.items[idx] = saved;
        else state.items.unshift(saved);
        await refreshCachedKeys();
        closeEditorModal();
        renderAll();
        showToast('✅ 已儲存至資料庫！', 'success');
      } catch (err) {
        showToast('儲存失敗：' + err.message, 'error');
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = '💾 儲存到雲端資料庫';
      }
    });

    // 離線管理彈窗
    $('offline-close')?.addEventListener('click', () => $('offline-modal').classList.add('hidden'));
    $('offline-modal')?.addEventListener('click', (e) => {
      if (e.target === $('offline-modal')) $('offline-modal').classList.add('hidden');
    });
    $('btn-offline-sync-now')?.addEventListener('click', async () => {
      $('offline-modal').classList.add('hidden');
      await syncFromCloud(true);
    });
    $('btn-offline-download-all')?.addEventListener('click', async () => {
      $('offline-modal').classList.add('hidden');
      await batchDownloadItems(state.items);
    });
    $('btn-offline-clear')?.addEventListener('click', async () => {
      if (!confirm('確定要清除本機已下載的圖片與 PDF 快取嗎？（文字清單與雲端檔案不會被刪除）')) return;
      await window.OfflineDB.clearAllFiles();
      state.objectUrlMap.forEach((u) => URL.revokeObjectURL(u));
      state.objectUrlMap.clear();
      await refreshCachedKeys();
      $('offline-modal').classList.add('hidden');
      renderAll();
      showToast('已清除離線圖片與 PDF 快取', 'success');
    });

    // 帳號彈窗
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
