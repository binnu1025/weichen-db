/**
 * 雙模式 LINE 分享模組
 * - 模式 A：直接把「圖片(單張/多張)或 PDF」+「故事文案」透過手機原生分享送到 LINE（免下載相簿）
 * - 模式 B：產生「單篇免密碼閱讀網址」，一鍵帶入 LINE 分享給朋友/客戶
 */
(function () {
  function getCleanProduct(item) {
    const p = String((item && item.product) || '').trim();
    return p.startsWith('theme:') ? '' : p;
  }

  function isAudioShare(item) {
    if (!item) return false;
    if (Array.isArray(item.audios) && item.audios.length > 0) return true;
    if (item.audioUrl) return true;
    return String(item.contentType || '').includes('錄音檔') || String(item.category || '').includes('語音課程');
  }

  function getPrimaryCategory(item) {
    const cats = String((item && item.category) || '')
      .split(/[,，、\r\n]+/)
      .map((s) => s.trim())
      .filter((s) => s && s !== '語音課程 / 錄音庫');
    return cats[0] || '';
  }

  function buildDisplayTitle(item) {
    const audio = isAudioShare(item);
    const cat = getPrimaryCategory(item);
    const prod = getCleanProduct(item);
    if (audio) {
      return cat ? `🎙️【${cat}】${item.title}` : `🎙️ ${item.title}`;
    }
    if (prod) return `✨【${prod}】${item.title}`;
    if (cat) return `✨【${cat}】${item.title}`;
    return `✨ ${item.title}`;
  }

  function buildShareText(item, overrideVideos = null) {
    const parts = [buildDisplayTitle(item)];

    if (item.summary) parts.push('\n' + item.summary.trim());
    const videos = Array.isArray(overrideVideos)
      ? overrideVideos
      : Array.isArray(item.videos) && item.videos.length > 0
      ? item.videos
      : item.videoUrl ? [item.videoUrl] : [];
    if (videos.length === 1) {
      parts.push('\n🎬 影片連結：' + videos[0]);
    } else if (videos.length > 1) {
      parts.push('\n🎬 影片連結：\n' + videos.map((v, i) => `${i + 1}. ${v}`).join('\n'));
    }
    if (item.externalUrl) parts.push('\n🔗 參考連結：' + item.externalUrl);
    return parts.join('\n');
  }

  function buildPublicShareUrl(item) {
    if (!item || !item.allowShare || !item.shareToken) return '';
    const base = window.location.origin + window.location.pathname;
    return `${base}?share=${encodeURIComponent(item.id)}&k=${encodeURIComponent(item.shareToken)}`;
  }

  async function copyText(text) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch {
      // fallback below
    }
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      return true;
    } catch {
      return false;
    }
  }

  function openLineTextShare(text) {
    const url = 'https://line.me/R/share?text=' + encodeURIComponent(text);
    window.open(url, '_blank', 'noopener,noreferrer');
  }

  /**
   * 模式 A：直接分享「圖片 / PDF + 故事文案」到 LINE（免下載到相簿）
   */
  async function shareMediaToLine(item, options = {}) {
    const { publicContext = null, onNotify = () => {} } = options;
    const hasExplicitImages = Array.isArray(options.selectedUrls);
    const hasExplicitVideos = Array.isArray(options.selectedVideos);

    const mediaUrls = hasExplicitImages
      ? [...options.selectedUrls]
      : [...(item.images || [])];
    const videoUrls = hasExplicitVideos
      ? [...options.selectedVideos]
      : (Array.isArray(item.videos) && item.videos.length > 0
          ? [...item.videos]
          : item.videoUrl ? [item.videoUrl] : []);

    if (!hasExplicitImages && !hasExplicitVideos && mediaUrls.length === 0 && videoUrls.length === 0 && item.pdfUrl) {
      mediaUrls.push(item.pdfUrl);
    }

    const shareText = buildShareText(item, hasExplicitVideos ? videoUrls : null);

    // 先順手把文案複製到剪貼簿（因為部分手機 LINE 收圖片/影片時不會同時貼上長文字）
    const copied = await copyText(shareText);

    // 若無照片、影片與 PDF，直接用 LINE 分享文字與連結
    if (mediaUrls.length === 0 && videoUrls.length === 0) {
      if (navigator.share) {
        try {
          await navigator.share({ title: item.title, text: shareText });
          return;
        } catch (err) {
          if (err && err.name === 'AbortError') return;
        }
      }
      openLineTextShare(shareText);
      onNotify('已開啟 LINE 分享文字（並複製到剪貼簿）', 'success');
      return;
    }

    // 準備檔案物件 (File[])：包含所選照片與 Google Drive 影片
    const prepLabel =
      mediaUrls.length > 0 && videoUrls.length > 0
        ? `正在準備 ${mediaUrls.length} 張照片與 ${videoUrls.length} 支影片分享給 LINE...`
        : videoUrls.length > 0
        ? `正在準備 ${videoUrls.length} 支影片分享給 LINE...`
        : '正在準備照片/檔案分享給 LINE...';
    onNotify(prepLabel, 'info', 3000);

    const files = [];
    const cleanProd = getCleanProduct(item);

    for (let i = 0; i < mediaUrls.length; i++) {
      try {
        const rec = await window.API.fetchFileBlob(mediaUrls[i], { publicContext });
        const ext = (rec.mimeType || '').includes('pdf')
          ? 'pdf'
          : (rec.mimeType || '').includes('png')
          ? 'png'
          : 'jpg';
        const safeName = (rec.fileName && rec.fileName.includes('.'))
          ? rec.fileName
          : `${cleanProd || item.title}_${i + 1}.${ext}`.replace(/[\\/:*?"<>|]/g, '_');
        files.push(new File([rec.blob], safeName, { type: rec.mimeType || 'image/jpeg' }));
      } catch (err) {
        console.warn('準備分享照片失敗:', err);
      }
    }

    const apiKey = (window.APP_CONFIG && window.APP_CONFIG.GOOGLE_DRIVE_API_KEY || '').trim();
    for (let i = 0; i < videoUrls.length; i++) {
      const vUrl = videoUrls[i];
      const gd = window.API && window.API.extractDriveId ? window.API.extractDriveId(vUrl) : '';
      if (!gd || !apiKey) continue; // YouTube 連結維持在文案中分享
      try {
        const res = await fetch(
          `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(gd)}?alt=media&key=${encodeURIComponent(apiKey)}`
        );
        if (!res.ok) continue;
        const blob = await res.blob();
        const mime = blob.type && blob.type.startsWith('video/') ? blob.type : 'video/mp4';
        const ext = mime.includes('quicktime') ? 'mov' : mime.includes('webm') ? 'webm' : 'mp4';
        const safeName = `${cleanProd || item.title}_影片${i + 1}.${ext}`.replace(/[\\/:*?"<>|]/g, '_');
        files.push(new File([blob], safeName, { type: mime }));
      } catch (err) {
        console.warn('準備分享影片檔案失敗，將保留連結分享:', err);
      }
    }

    // 呼叫手機原生分享（可一次帶入所選照片與影片直接選 LINE！）
    if (files.length > 0 && navigator.canShare && navigator.canShare({ files })) {
      try {
        if (copied) {
          onNotify('已複製文案！請在選單點「LINE」送出，貼上即可帶入故事', 'success');
        }
        await navigator.share({
          title: item.title,
          text: shareText,
          files
        });
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') return;
        console.warn('navigator.share(files) 失敗，改用文字分享:', err);
      }
    }

    // 電腦版或不支援檔案分享的瀏覽器降級處理
    if (item.allowShare && item.shareToken) {
      const publicUrl = buildPublicShareUrl(item);
      const fallbackText = `${shareText}\n\n👉 完整圖文與照片連結：\n${publicUrl}`;
      await copyText(fallbackText);
      openLineTextShare(fallbackText);
      onNotify('此裝置瀏覽器不支援直接傳圖，已改為開啟 LINE 分享文案＋圖文連結！', 'info');
    } else {
      openLineTextShare(shareText);
      onNotify('此裝置不支援直接傳圖，已開啟 LINE 分享文字（文案已複製）', 'info');
    }
  }

  /**
   * 模式 B：分享「單篇免密碼閱讀連結」到 LINE
   */
  async function sharePublicLinkToLine(item, onNotify = () => {}) {
    if (!item.allowShare || !item.shareToken) {
      onNotify('此筆資料未開啟「允許單篇公開分享」', 'warn');
      return;
    }
    const url = buildPublicShareUrl(item);
    const titleLine = buildDisplayTitle(item);
    const isAudio = isAudioShare(item);
    const inviteLine = isAudio
      ? '🎧 點連結直接線上收聽（支援關螢幕背景播放・倍速・重點筆記）：'
      : '📖 點這裡看完整圖文故事與照片：';
    const text = `${titleLine}\n${inviteLine}\n${url}`;
    await copyText(url);

    if (navigator.share) {
      try {
        await navigator.share({ title: titleLine, text: `${titleLine}\n${inviteLine}`, url });
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') return;
      }
    }
    openLineTextShare(text);
    onNotify('已複製單篇免密碼連結並開啟 LINE 分享！', 'success');
  }

  async function copyPublicLink(item, onNotify = () => {}) {
    if (!item.allowShare || !item.shareToken) {
      onNotify('此筆資料未開啟「允許單篇公開分享」', 'warn');
      return;
    }
    const url = buildPublicShareUrl(item);
    await copyText(url);
    onNotify('已複製「單篇免密碼分享連結」，直接貼到 LINE 就能給朋友看！', 'success');
  }

  /**
   * 模式 C：多篇打包成「免密碼分享合集網址」
   */
  function buildPackShareUrl(items, customTitle = '') {
    const valid = (items || []).filter((it) => it && it.allowShare && it.shareToken);
    if (valid.length === 0) return '';
    const base = window.location.origin + window.location.pathname;
    const pairs = valid.map((it) => `${it.id}:${it.shareToken}`).join(',');
    const params = new URLSearchParams();
    params.set('pack', '1');
    if (customTitle && customTitle.trim()) params.set('t', customTitle.trim());
    params.set('items', pairs);
    return `${base}?${params.toString()}`;
  }

  async function sharePackToLine(items, customTitle = '', onNotify = () => {}) {
    const url = buildPackShareUrl(items, customTitle);
    if (!url) {
      onNotify('請至少選擇 1 篇允許公開分享的資料', 'warn');
      return;
    }
    const title = (customTitle || '').trim() || `緯宸精選分享（共 ${items.length} 篇）`;
    const listPreview = items
      .slice(0, 5)
      .map((it, idx) => `${idx + 1}. ${it.title}`)
      .join('\n');
    const text = `【${title}】\n${listPreview}\n\n點這裡一次看完整故事與照片：\n${url}`;
    await copyText(url);

    if (navigator.share) {
      try {
        await navigator.share({ title, text: `【${title}】\n${listPreview}`, url });
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') return;
      }
    }
    openLineTextShare(text);
    onNotify('已複製合集連結並開啟 LINE 分享！', 'success');
  }

  async function copyPackLink(items, customTitle = '', onNotify = () => {}) {
    const url = buildPackShareUrl(items, customTitle);
    if (!url) {
      onNotify('請至少選擇 1 篇允許公開分享的資料', 'warn');
      return;
    }
    await copyText(url);
    onNotify(`已複製「${items.length} 篇精選合集連結」，直接貼到 LINE 就能分享！`, 'success');
  }

  window.ShareHelper = {
    buildShareText,
    buildPublicShareUrl,
    copyText,
    shareMediaToLine,
    sharePublicLinkToLine,
    copyPublicLink,
    buildPackShareUrl,
    sharePackToLine,
    copyPackLink
  };
})();
