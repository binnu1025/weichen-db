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

  let currentTrack = null; // { key, url, title, subtitle, itemId, publicContext }
  let currentBlobUrl = '';
  let lastSavedSec = 0;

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

  function updateUI() {
    const bar = $('audio-mini-player');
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
      timeEl.textContent = `${formatTime(audio.currentTime)} / ${formatTime(audio.duration || 0)}`;
    }
    if (range) {
      const pct = audio.duration ? Math.min(1000, Math.round((audio.currentTime / audio.duration) * 1000)) : 0;
      range.value = pct;
    }
    if (playBtn) {
      playBtn.innerHTML = audio.paused
        ? '<svg viewBox="0 0 24 24" class="svg-ico"><polygon points="6 4 20 12 6 20 6 4"/></svg>'
        : '<svg viewBox="0 0 24 24" class="svg-ico"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>';
      playBtn.setAttribute('aria-label', audio.paused ? '播放' : '暫停');
    }
    if (speedBtn) {
      speedBtn.textContent = `${audio.playbackRate}×`;
    }
  }

  async function playTrack({ url, title, subtitle = '', itemId = '', publicContext = null, startAt = null, onNotify = () => {} }) {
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

    currentTrack = { key, url, title: title || '語音錄音', subtitle, itemId, publicContext };
    updateUI();
    onNotify('正在載入錄音檔（載完即支援離線與背景播放）...', 'info', 2400);

    try {
      const rec = await window.API.fetchFileBlob(url, { publicContext, saveToCache: true });
      if (currentBlobUrl) URL.revokeObjectURL(currentBlobUrl);
      currentBlobUrl = URL.createObjectURL(rec.blob);
      audio.src = currentBlobUrl;

      const savedRate = Number(localStorage.getItem(SPEED_KEY) || 1);
      audio.playbackRate = SPEEDS.includes(savedRate) ? savedRate : 1;

      const resumeSec = Number.isFinite(startAt) ? startAt : getTrackProgress(key);

      await new Promise((resolve) => {
        const onReady = () => {
          audio.removeEventListener('loadedmetadata', onReady);
          if (resumeSec > 2 && (!audio.duration || resumeSec < audio.duration - 3)) {
            audio.currentTime = resumeSec;
            if (!Number.isFinite(startAt)) {
              onNotify(`已從上次進度 ${formatTime(resumeSec)} 接續播放`, 'success', 2000);
            }
          }
          resolve();
        };
        audio.addEventListener('loadedmetadata', onReady, { once: true });
        audio.load();
      });

      await audio.play();
      updateMediaSession();
      updateUI();
    } catch (err) {
      console.warn('原生錄音播放失敗:', err);
      onNotify(
        '錄音檔超過 25MB 或無法直接載入，請點擊錄音旁的「雲端開啟」播放',
        'warn',
        4000
      );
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
      if (currentTrack) saveTrackProgress(currentTrack.key, 0);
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

  window.AudioPlayer = {
    initPlayerEvents,
    playTrack,
    seekToSeconds,
    togglePlay,
    skip,
    stop,
    formatTime,
    getTrackProgress
  };
})();
