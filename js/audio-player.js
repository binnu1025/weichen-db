/**
 * 緯宸錄音庫 - Podcast 級背景懸浮播放器 (audio-player.js)
 * 支援：
 * - 邊聽邊滑其他文章不斷線（持久化底部迷你播放條）
 * - Android 背景播放 & 鎖屏／藍牙耳機控制 (Media Session API)
 * - 倒退 15 秒 / 快進 15 秒 / 倍速 (1×, 1.25×, 1.5×, 2×)
 * - 自動記住每支錄音播放斷點（下次打開接續播）
 * - 時間軸秒跳 (seekToSeconds)
 * - 離線 IndexedDB Blob 播放（無網路照樣順暢聽）
 */
(function () {
  const PROGRESS_KEY = 'weichen_audio_progress_v1';
  const SPEED_KEY = 'weichen_audio_speed_v1';
  const SPEEDS = [1, 1.25, 1.5, 2];

  const audio = new Audio();
  audio.preload = 'metadata';

  let currentTrack = null; // { key, url, title, subtitle, itemId, publicContext, playlist, playlistIdx }
  let currentBlobUrl = '';
  let lastSavedSec = 0;
  let isLoadingTrack = false;
  let loadingPct = 0;

  const PLAY_SVG = '<svg viewBox="0 0 24 24" class="svg-ico"><polygon points="6 4 20 12 6 20 6 4"/></svg>';
  const PAUSE_SVG = '<svg viewBox="0 0 24 24" class="svg-ico"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>';
  const CARD_PLAY_SVG = '<svg viewBox="0 0 24 24"><polygon points="6 4 20 12 6 20 6 4"/></svg>';
  const CARD_PAUSE_SVG = '<svg viewBox="0 0 24 24"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>';

  const $ = (id) => document.getElementById(id);

  function loadProgressMap() {
    try {
      return JSON.parse(localStorage.getItem(PROGRESS_KEY) || '{}') || {};
    } catch {
      return {};
    }
  }

  function saveTrackProgress(key, seconds) {
    if (!key || !Number.isFinite(seconds)) return;
    const map = loadProgressMap();
    map[key] = Math.floor(seconds);
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(map));
  }

  function getTrackProgress(key) {
    const map = loadProgressMap();
    return Number(map[key] || 0);
  }

  function formatTime(sec) {
    if (!Number.isFinite(sec) || sec < 0) return '00:00';
    const s = Math.floor(sec);
    const hrs = Math.floor(s / 3600);
    const mins = Math.floor((s % 3600) / 60);
    const rem = s % 60;
    const mm = String(mins).padStart(2, '0');
    const ss = String(rem).padStart(2, '0');
    return hrs > 0 ? `${hrs}:${mm}:${ss}` : `${mm}:${ss}`;
  }

  function updateMediaSession() {
    if (!('mediaSession' in navigator) || !currentTrack) return;
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: currentTrack.title || '緯宸錄音庫',
        artist: currentTrack.subtitle || '緯宸資料庫',
        album: '緯宸錄音庫',
        artwork: [
          { src: './icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: './icons/icon-512.png', sizes: '512x512', type: 'image/png' }
        ]
      });
      navigator.mediaSession.setActionHandler('play', () => audio.play().catch(() => {}));
      navigator.mediaSession.setActionHandler('pause', () => audio.pause());
      navigator.mediaSession.setActionHandler('seekbackward', () => skip(-15));
      navigator.mediaSession.setActionHandler('seekforward', () => skip(15));
      navigator.mediaSession.setActionHandler('seekto', (details) => {
        if (details && Number.isFinite(details.seekTime)) {
          audio.currentTime = details.seekTime;
        }
      });
    } catch {}
  }

  function syncTrackCards() {
    document.querySelectorAll('[data-audio-key]').forEach((card) => {
      const key = card.dataset.audioKey;
      const itemId = card.dataset.audioItemId || '';
      const isCurrent = Boolean(
        currentTrack && (currentTrack.key === key || (itemId && currentTrack.itemId === itemId))
      );
      const isPlayingNow = isCurrent && !audio.paused && !isLoadingTrack;
      card.classList.toggle('is-playing', isPlayingNow);

      const btn = card.querySelector('.audio-track-play, .podcast-play-btn');
      if (btn) {
        btn.innerHTML = isPlayingNow ? CARD_PAUSE_SVG : CARD_PLAY_SVG;
        btn.setAttribute('aria-label', isPlayingNow ? '暫停錄音' : '播放錄音');
      }

      const sub = card.querySelector('.audio-track-sub');
      if (sub) {
        if (isCurrent && isLoadingTrack) {
          sub.textContent = loadingPct > 0 ? `正在載入錄音 ${loadingPct}%...` : '正在連接錄音...';
        } else if (isPlayingNow) {
          sub.textContent = '正在播放中 · 點擊暫停';
        } else if (isCurrent && audio.currentTime > 2) {
          sub.textContent = `已暫停於 ${formatTime(audio.currentTime)} · 點擊繼續播放`;
        } else if (sub.dataset.defaultSub) {
          sub.textContent = sub.dataset.defaultSub;
        }
      }
    });
  }

  function updateUI() {
    const bar = $('audio-mini-player');
    syncTrackCards();
    if (!bar) return;
    if (!currentTrack) {
      bar.classList.add('hidden');
      document.body.classList.remove('has-mini-player');
      return;
    }

    bar.classList.remove('hidden');
    document.body.classList.add('has-mini-player');

    const titleEl = $('amp-title');
    const timeEl = $('amp-time');
    const playBtn = $('amp-play-btn');
    const speedBtn = $('amp-speed-btn');
    const range = $('amp-seek');

    if (titleEl) titleEl.textContent = currentTrack.title;
    if (timeEl) {
      timeEl.textContent = isLoadingTrack
        ? (loadingPct > 0 ? `正在載入錄音 ${loadingPct}%...` : '正在連接錄音...')
        : `${formatTime(audio.currentTime)} / ${formatTime(audio.duration || 0)}`;
    }
    if (range) {
      const pct = audio.duration ? Math.min(1000, Math.round((audio.currentTime / audio.duration) * 1000)) : 0;
      range.value = pct;
    }
    if (playBtn) {
      playBtn.innerHTML = audio.paused ? PLAY_SVG : PAUSE_SVG;
      playBtn.setAttribute('aria-label', audio.paused ? '播放' : '暫停');
    }
    if (speedBtn) {
      speedBtn.textContent = `${audio.playbackRate}×`;
    }
  }

  function getDirectStreamCandidates(url) {
    const driveId = window.API && window.API.extractDriveId ? window.API.extractDriveId(url) : '';
    if (driveId) {
      return [
        `https://drive.usercontent.google.com/download?id=${driveId}&export=download&confirm=t`,
        `https://docs.google.com/uc?export=open&id=${driveId}`
      ];
    }
    return [url];
  }

  async function tryAttachAndPlay(srcUrl, resumeSec, isExplicitSeek, onNotify) {
    return new Promise((resolve, reject) => {
      let settled = false;
      const timer = setTimeout(() => {
        if (settled) return;
        settled = true;
        cleanup();
        reject(new Error('串流連線逾時'));
      }, 12000);
      const cleanup = () => {
        clearTimeout(timer);
        audio.removeEventListener('canplay', onCanPlay);
        audio.removeEventListener('loadedmetadata', onMeta);
        audio.removeEventListener('error', onErr);
      };
      const onMeta = () => {
        if (resumeSec > 2 && (!audio.duration || resumeSec < audio.duration - 3)) {
          try {
            audio.currentTime = resumeSec;
          } catch {}
        }
      };
      const onCanPlay = () => {
        if (settled) return;
        settled = true;
        cleanup();
        audio.play().then(resolve).catch(resolve);
      };
      const onErr = () => {
        if (settled) return;
        settled = true;
        cleanup();
        reject(new Error('串流來源無法播放'));
      };

      audio.addEventListener('loadedmetadata', onMeta, { once: true });
      audio.addEventListener('canplay', onCanPlay, { once: true });
      audio.addEventListener('error', onErr, { once: true });

      const savedRate = Number(localStorage.getItem(SPEED_KEY) || 1);
      audio.src = srcUrl;
      audio.playbackRate = SPEEDS.includes(savedRate) ? savedRate : 1;
      audio.load();
      // 同步觸發 play() 以保留手機瀏覽器的使用者點擊手勢權限
      audio.play().catch(() => {});
    });
  }

  async function playTrack({ url, title, subtitle = '', itemId = '', publicContext = null, startAt = null, playlist = null, playlistIdx = 0, onNotify = () => {} }) {
    const key = window.OfflineDB.normalizeFileKey(url);
    if (!key) return;

    // 若已經在播同一支錄音
    if (currentTrack && currentTrack.key === key && audio.src) {
      if (Number.isFinite(startAt)) {
        audio.currentTime = Math.max(0, startAt);
      }
      if (audio.paused) {
        audio.play().catch(() => {});
      } else if (!Number.isFinite(startAt)) {
        audio.pause();
      }
      updateUI();
      return;
    }

    // 切換新曲目前先立即暫停舊音檔，避免舊音檔 timeupdate 覆寫新曲目進度
    if (currentTrack && currentTrack.key !== key) {
      if (Number.isFinite(audio.currentTime) && audio.currentTime > 2) {
        saveTrackProgress(currentTrack.key, audio.currentTime);
      }
      audio.pause();
    }

    currentTrack = { key, url, title: title || '語音錄音', subtitle, itemId, publicContext, playlist, playlistIdx, onNotify };
    isLoadingTrack = true;
    loadingPct = 0;
    updateUI();

    const resumeSec = Number.isFinite(startAt) ? startAt : getTrackProgress(key);
    const isExplicitSeek = Number.isFinite(startAt);

    // 1. 最優先：若已設定 Google Drive API Key，直接走 Google 官方原生 HTTP Range 串流（點了 ~1 秒秒播、邊下邊播、零手機空間負擔！）
    const apiKey = (window.APP_CONFIG && window.APP_CONFIG.GOOGLE_DRIVE_API_KEY || '').trim();
    const driveId = window.API && window.API.extractDriveId ? window.API.extractDriveId(url) : '';
    if (apiKey && driveId) {
      const nativeStreamUrl = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(driveId)}?alt=media&key=${encodeURIComponent(apiKey)}`;
      try {
        if (currentBlobUrl) {
          URL.revokeObjectURL(currentBlobUrl);
          currentBlobUrl = '';
        }
        await tryAttachAndPlay(nativeStreamUrl, resumeSec, isExplicitSeek, onNotify);
        if (!currentTrack || currentTrack.key !== key) return;
        isLoadingTrack = false;
        loadingPct = 100;
        updateMediaSession();
        updateUI();
        return;
      } catch (streamErr) {
        if (!currentTrack || currentTrack.key !== key) return;
        console.warn('Drive API 原生串流失敗，自動改用分塊備援:', streamErr);
      }
    }

    // 2. 備援：透過分段並行引擎讀取（不佔手機離線空間，播完即釋放，100% 支援關螢幕背景播放！）
    try {
      const rec = await window.API.fetchLargeFileChunked(url, {
        publicContext,
        saveToCache: false,
        onProgress: (pct) => {
          if (!currentTrack || currentTrack.key !== key) return;
          loadingPct = pct;
          updateUI();
        }
      });
      if (!currentTrack || currentTrack.key !== key) return; // 使用者已切換其他錄音
      if (currentBlobUrl) URL.revokeObjectURL(currentBlobUrl);
      currentBlobUrl = URL.createObjectURL(rec.blob);
      await tryAttachAndPlay(currentBlobUrl, resumeSec, isExplicitSeek, onNotify);
      if (!currentTrack || currentTrack.key !== key) return;
      isLoadingTrack = false;
      loadingPct = 100;
      updateMediaSession();
      updateUI();
    } catch (err) {
      if (!currentTrack || currentTrack.key !== key) return;
      isLoadingTrack = false;
      loadingPct = 0;
      console.warn('錄音播放失敗:', err);
      onNotify('無法載入錄音：' + (err.message || '請點右側「雲端開啟」播放'), 'warn', 4000);
      stop();
    }
  }

  function skip(deltaSec) {
    if (!audio.src) return;
    const next = Math.max(0, Math.min(audio.duration || Infinity, audio.currentTime + deltaSec));
    audio.currentTime = next;
    updateUI();
  }

  function seekToSeconds(seconds, fallbackTrack = null, onNotify = () => {}) {
    if (currentTrack && audio.src && (!fallbackTrack || currentTrack.itemId === fallbackTrack.itemId)) {
      audio.currentTime = Math.max(0, seconds);
      if (audio.paused) audio.play().catch(() => {});
      updateUI();
      onNotify(`已跳轉至 ${formatTime(seconds)}`, 'success', 1500);
      return;
    }
    if (fallbackTrack) {
      playTrack({ ...fallbackTrack, startAt: seconds, onNotify });
    }
  }

  function cycleSpeed() {
    const idx = SPEEDS.indexOf(audio.playbackRate);
    const next = SPEEDS[(idx + 1) % SPEEDS.length];
    audio.playbackRate = next;
    localStorage.setItem(SPEED_KEY, String(next));
    updateUI();
  }

  function togglePlay() {
    if (!audio.src) return;
    if (audio.paused) audio.play().catch(() => {});
    else audio.pause();
    updateUI();
  }

  function stop() {
    audio.pause();
    audio.removeAttribute('src');
    if (currentBlobUrl) {
      URL.revokeObjectURL(currentBlobUrl);
      currentBlobUrl = '';
    }
    currentTrack = null;
    updateUI();
  }

  function initPlayerEvents() {
    audio.addEventListener('timeupdate', () => {
      updateUI();
      if (currentTrack && Math.abs(audio.currentTime - lastSavedSec) >= 3) {
        lastSavedSec = audio.currentTime;
        saveTrackProgress(currentTrack.key, audio.currentTime);
      }
    });
    audio.addEventListener('play', updateUI);
    audio.addEventListener('pause', () => {
      if (currentTrack) saveTrackProgress(currentTrack.key, audio.currentTime);
      updateUI();
    });
    audio.addEventListener('ended', () => {
      if (currentTrack) {
        saveTrackProgress(currentTrack.key, 0);
        // 若同篇文章有多段錄音，自動無縫連播下一段！
        if (
          Array.isArray(currentTrack.playlist) &&
          currentTrack.playlistIdx + 1 < currentTrack.playlist.length
        ) {
          const nextIdx = currentTrack.playlistIdx + 1;
          const nextEntry = currentTrack.playlist[nextIdx];
          playTrack({
            url: nextEntry.url,
            title: nextEntry.title,
            subtitle: currentTrack.subtitle,
            itemId: currentTrack.itemId,
            publicContext: currentTrack.publicContext,
            playlist: currentTrack.playlist,
            playlistIdx: nextIdx,
            onNotify: currentTrack.onNotify
          });
          return;
        }
      }
      updateUI();
    });

    $('amp-play-btn')?.addEventListener('click', togglePlay);
    $('amp-back-15')?.addEventListener('click', () => skip(-15));
    $('amp-fwd-15')?.addEventListener('click', () => skip(15));
    $('amp-speed-btn')?.addEventListener('click', cycleSpeed);
    $('amp-close-btn')?.addEventListener('click', stop);
    $('amp-seek')?.addEventListener('input', (e) => {
      if (!audio.duration) return;
      const pct = Number(e.target.value) / 1000;
      audio.currentTime = pct * audio.duration;
      updateUI();
    });
  }

  function getCurrentTime(itemId = '') {
    if (!currentTrack || !audio.src) return -1;
    if (itemId && currentTrack.itemId !== itemId) return -1;
    return Number.isFinite(audio.currentTime) ? Math.floor(audio.currentTime) : -1;
  }

  function isCurrentItem(itemId) {
    return Boolean(itemId && currentTrack && currentTrack.itemId === itemId && audio.src);
  }

  window.AudioPlayer = {
    initPlayerEvents,
    playTrack,
    seekToSeconds,
    togglePlay,
    skip,
    stop,
    syncTrackCards,
    formatTime,
    getTrackProgress,
    getCurrentTime,
    isCurrentItem
  };
})();
