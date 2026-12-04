/**
 * 內建離線圖片放大檢視器 (原生級雙指縮放 + 放大拖曳不跳圖) & PDF.js 翻頁閱讀器
 */
(function () {
  // ===== 圖片放大檢視器 =====
  let lbImages = [];
  let lbIndex = 0;
  let lbScale = 1;
  let lbTx = 0;
  let lbTy = 0;
  let lbRotated = false;

  // 手勢追蹤狀態
  let isDragging = false;
  let isPinching = false;
  let wasMultiTouch = false;
  let startX = 0;
  let startY = 0;
  let startTx = 0;
  let startTy = 0;
  let pinchStartDist = 0;
  let pinchStartScale = 1;
  let lastTapTime = 0;

  function applyLightboxTransform(animate = false) {
    const img = document.getElementById('lightbox-img');
    const modal = document.getElementById('lightbox-modal');
    const zoomBtn = document.getElementById('lightbox-zoom-btn');
    const rotBtn = document.getElementById('lightbox-rotate-btn');
    if (!img) return;
    if (modal) modal.classList.toggle('is-rotated', lbRotated);
    img.style.transition = animate ? 'transform 0.22s ease' : 'none';
    const rot = lbRotated ? ' rotate(90deg)' : '';
    img.style.transform = `translate3d(${lbTx}px, ${lbTy}px, 0) scale(${lbScale})${rot}`;
    img.style.cursor = lbScale > 1 ? 'grab' : 'zoom-in';
    if (zoomBtn) {
      zoomBtn.textContent = lbScale > 1.05 ? '還原 1×' : '放大';
    }
    if (rotBtn) {
      rotBtn.textContent = lbRotated ? '⟳ 轉直' : '⟳ 轉橫';
    }
  }

  function toggleLightboxRotate() {
    lbRotated = !lbRotated;
    lbScale = 1;
    lbTx = 0;
    lbTy = 0;
    applyLightboxTransform(true);
  }

  function resetZoom(animate = true) {
    lbScale = 1;
    lbTx = 0;
    lbTy = 0;
    applyLightboxTransform(animate);
  }

  function clampPan() {
    const stage = document.getElementById('lightbox-stage');
    const img = document.getElementById('lightbox-img');
    if (!stage || !img || lbScale <= 1) {
      lbTx = 0;
      lbTy = 0;
      return;
    }
    const visW = lbRotated ? img.clientHeight : img.clientWidth;
    const visH = lbRotated ? img.clientWidth : img.clientHeight;
    const maxX = Math.max(0, (visW * lbScale - stage.clientWidth) / 2 + 40);
    const maxY = Math.max(0, (visH * lbScale - stage.clientHeight) / 2 + 40);
    lbTx = Math.max(-maxX, Math.min(maxX, lbTx));
    lbTy = Math.max(-maxY, Math.min(maxY, lbTy));
  }

  function openLightbox(objectUrls, startIndex = 0) {
    if (!objectUrls || objectUrls.length === 0) return;
    lbImages = objectUrls;
    lbIndex = Math.max(0, Math.min(startIndex, lbImages.length - 1));
    lbScale = 1;
    lbTx = 0;
    lbTy = 0;
    lbRotated = false;

    const modal = document.getElementById('lightbox-modal');
    modal.classList.remove('hidden', 'is-rotated');
    renderLightbox();
  }

  function closeLightbox() {
    lbRotated = false;
    const modal = document.getElementById('lightbox-modal');
    modal.classList.add('hidden');
    modal.classList.remove('is-rotated');
  }

  function renderLightbox() {
    const img = document.getElementById('lightbox-img');
    const counter = document.getElementById('lightbox-counter');
    const prevBtn = document.getElementById('lightbox-prev');
    const nextBtn = document.getElementById('lightbox-next');
    const prevBar = document.getElementById('lightbox-prev-bar');
    const nextBar = document.getElementById('lightbox-next-bar');

    img.src = lbImages[lbIndex];
    resetZoom(false);
    counter.textContent = `${lbIndex + 1} / ${lbImages.length}`;

    const hasMulti = lbImages.length > 1;
    if (prevBtn) prevBtn.style.visibility = hasMulti ? 'visible' : 'hidden';
    if (nextBtn) nextBtn.style.visibility = hasMulti ? 'visible' : 'hidden';
    if (prevBar) prevBar.style.display = hasMulti ? 'inline-flex' : 'none';
    if (nextBar) nextBar.style.display = hasMulti ? 'inline-flex' : 'none';
  }

  function stepLightbox(delta) {
    if (lbImages.length <= 1) return;
    lbIndex = (lbIndex + delta + lbImages.length) % lbImages.length;
    renderLightbox();
  }

  function toggleLightboxZoom() {
    if (lbScale > 1.05) {
      resetZoom(true);
    } else {
      lbScale = 2.2;
      lbTx = 0;
      lbTy = 0;
      applyLightboxTransform(true);
    }
  }

  function getTouchDist(t1, t2) {
    const dx = t1.clientX - t2.clientX;
    const dy = t1.clientY - t2.clientY;
    return Math.hypot(dx, dy);
  }

  // ===== PDF.js 離線翻頁閱讀器 =====
  let pdfDoc = null;
  let pdfDocIsCached = false;
  let pdfPageNum = 1;
  let pdfScale = 1.0;
  let pdfRendering = false;
  let pdfPendingRender = false;
  let pdfLoadSeq = 0;
  let pdfBlobUrl = '';
  const pdfDocCache = new Map(); // 同次瀏覽記憶已開過的 PDF（重開 0 秒秒開！）

  function updatePdfControlsUI() {
    const zoomBtn = document.getElementById('pdf-zoom-reset');
    if (zoomBtn) {
      zoomBtn.textContent = `${Math.round(pdfScale * 100)}%`;
    }
    const pageInput = document.getElementById('pdf-page-input');
    const pageTotal = document.getElementById('pdf-page-total');
    const prevBtn = document.getElementById('pdf-prev');
    const nextBtn = document.getElementById('pdf-next');
    const total = pdfDoc ? pdfDoc.numPages : 1;
    if (pageInput) {
      pageInput.value = String(pdfPageNum);
      pageInput.max = String(total);
    }
    if (pageTotal) pageTotal.textContent = `/ ${total}`;
    if (prevBtn) prevBtn.disabled = !pdfDoc || pdfPageNum <= 1;
    if (nextBtn) nextBtn.disabled = !pdfDoc || pdfPageNum >= total;
  }

  function stepPdfPage(delta) {
    if (!pdfDoc) return;
    const next = Math.max(1, Math.min(pdfDoc.numPages, pdfPageNum + delta));
    if (next !== pdfPageNum) {
      pdfPageNum = next;
      const stage = document.getElementById('pdf-stage');
      if (stage) stage.scrollTop = 0;
      renderPdfPage();
    }
  }

  function jumpToPdfPage(targetPage) {
    if (!pdfDoc) return;
    const n = parseInt(targetPage, 10);
    if (!Number.isFinite(n)) {
      updatePdfControlsUI();
      return;
    }
    const clamped = Math.max(1, Math.min(pdfDoc.numPages, n));
    pdfPageNum = clamped;
    const stage = document.getElementById('pdf-stage');
    if (stage) stage.scrollTop = 0;
    renderPdfPage();
  }

  async function openPdfViewer(source, title = 'PDF 文件') {
    const modal = document.getElementById('pdf-modal');
    const titleEl = document.getElementById('pdf-title');
    const statusEl = document.getElementById('pdf-status');
    const canvas = document.getElementById('pdf-canvas');
    const openExternalBtn = document.getElementById('pdf-open-external');

    const isBlob = source instanceof Blob;
    const streamUrl = !isBlob && source && source.url ? source.url : '';
    const externalUrl = !isBlob && source && source.externalUrl ? source.externalUrl : '';

    if (pdfBlobUrl) {
      URL.revokeObjectURL(pdfBlobUrl);
      pdfBlobUrl = '';
    }
    if (isBlob) {
      pdfBlobUrl = URL.createObjectURL(source);
      openExternalBtn.href = pdfBlobUrl;
      openExternalBtn.download = title.endsWith('.pdf') ? title : `${title}.pdf`;
      openExternalBtn.textContent = '下載';
      openExternalBtn.removeAttribute('target');
    } else {
      openExternalBtn.href = externalUrl || streamUrl || '#';
      openExternalBtn.removeAttribute('download');
      openExternalBtn.textContent = '雲端';
      openExternalBtn.target = '_blank';
      openExternalBtn.rel = 'noopener';
    }

    const mySeq = ++pdfLoadSeq;
    titleEl.textContent = title;
    statusEl.textContent = '正在連接 PDF...';
    statusEl.classList.remove('hidden');
    canvas.classList.add('hidden');
    modal.classList.remove('hidden');

    if (!window.pdfjsLib) {
      statusEl.innerHTML = 'PDF 檢視元件尚未載入，請點擊右上角按鈕檢視。';
      return;
    }

    try {
      window.pdfjsLib.GlobalWorkerOptions.workerSrc =
        'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';

      const cacheKey = streamUrl || '';
      let loadedDoc = null;
      let isCachedDoc = false;
      if (cacheKey && pdfDocCache.has(cacheKey)) {
        loadedDoc = pdfDocCache.get(cacheKey);
        isCachedDoc = true;
      } else {
        let loadingTask;
        if (isBlob) {
          const arrayBuffer = await source.arrayBuffer();
          loadingTask = window.pdfjsLib.getDocument({ data: arrayBuffer });
        } else if (streamUrl) {
          // 1MB 分塊 + Range 串流：大幅減少來回次數，並顯示即時載入 %
          loadingTask = window.pdfjsLib.getDocument({
            url: streamUrl,
            rangeChunkSize: 1048576,
            disableAutoFetch: true,
            disableStream: false
          });
        } else {
          throw new Error('缺少 PDF 來源');
        }
        loadingTask.onProgress = (p) => {
          if (mySeq !== pdfLoadSeq) return;
          if (p && p.total > 0) {
            const pct = Math.min(99, Math.round((p.loaded / p.total) * 100));
            statusEl.textContent = `正在載入 PDF ${pct}%...`;
          }
        };
        loadedDoc = await loadingTask.promise;
        if (mySeq !== pdfLoadSeq) {
          loadedDoc.destroy().catch(() => {});
          return false;
        }
        if (cacheKey) {
          if (pdfDocCache.size >= 3) {
            const oldestKey = pdfDocCache.keys().next().value;
            const oldestDoc = pdfDocCache.get(oldestKey);
            pdfDocCache.delete(oldestKey);
            if (oldestDoc && oldestDoc !== loadedDoc) {
              oldestDoc.destroy().catch(() => {});
            }
          }
          pdfDocCache.set(cacheKey, loadedDoc);
          isCachedDoc = true;
        }
      }

      if (mySeq !== pdfLoadSeq) return false;
      pdfDoc = loadedDoc;
      pdfDocIsCached = isCachedDoc;
      pdfPageNum = 1;
      pdfScale = 1.0;
      statusEl.classList.add('hidden');
      canvas.classList.remove('hidden');
      updatePdfControlsUI();
      await renderPdfPage();
      return true;
    } catch (err) {
      if (mySeq !== pdfLoadSeq) return false;
      console.error('PDF 渲染失敗:', err);
      statusEl.textContent = '無法在頁內預覽此 PDF，請點右上角按鈕於雲端檢視。';
      throw err;
    }
  }

  async function renderPdfPage() {
    if (!pdfDoc) return;
    if (pdfRendering) {
      pdfPendingRender = true;
      return;
    }
    pdfRendering = true;
    try {
      const page = await pdfDoc.getPage(pdfPageNum);
      const canvas = document.getElementById('pdf-canvas');
      const ctx = canvas.getContext('2d');
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75);

      const containerWidth = Math.max(300, Math.min(window.innerWidth - 20, 920));
      const baseViewport = page.getViewport({ scale: 1 });
      const fitScale = (containerWidth / baseViewport.width) * pdfScale;
      const viewport = page.getViewport({ scale: fitScale * dpr });

      canvas.width = viewport.width;
      canvas.height = viewport.height;
      canvas.style.width = `${Math.round(viewport.width / dpr)}px`;
      canvas.style.height = `${Math.round(viewport.height / dpr)}px`;

      await page.render({ canvasContext: ctx, viewport }).promise;
      updatePdfControlsUI();

      // 背景預抓下一頁資料，翻頁更瞬開
      if (pdfDoc && pdfPageNum < pdfDoc.numPages) {
        pdfDoc.getPage(pdfPageNum + 1).catch(() => {});
      }
    } finally {
      pdfRendering = false;
      if (pdfPendingRender && pdfDoc) {
        pdfPendingRender = false;
        renderPdfPage();
      }
    }
  }

  function closePdfViewer() {
    pdfLoadSeq++;
    pdfPendingRender = false;
    const modal = document.getElementById('pdf-modal');
    modal.classList.add('hidden');
    if (pdfDoc && !pdfDocIsCached) {
      pdfDoc.destroy().catch(() => {});
    }
    pdfDoc = null;
    pdfDocIsCached = false;
    if (pdfBlobUrl) {
      URL.revokeObjectURL(pdfBlobUrl);
      pdfBlobUrl = '';
    }
  }

  function initViewerEvents() {
    const lbCloseBtn = document.getElementById('lightbox-close');
    if (lbCloseBtn) {
      let lastCloseTs = 0;
      const triggerClose = (e) => {
        if (e) {
          e.preventDefault();
          e.stopPropagation();
        }
        const now = Date.now();
        if (now - lastCloseTs < 300) return;
        lastCloseTs = now;
        closeLightbox();
      };
      lbCloseBtn.addEventListener('click', triggerClose);
      lbCloseBtn.addEventListener('touchend', triggerClose, { passive: false });
    }
    document.getElementById('lightbox-prev')?.addEventListener('click', () => stepLightbox(-1));
    document.getElementById('lightbox-next')?.addEventListener('click', () => stepLightbox(1));
    document.getElementById('lightbox-prev-bar')?.addEventListener('click', () => stepLightbox(-1));
    document.getElementById('lightbox-next-bar')?.addEventListener('click', () => stepLightbox(1));
    document.getElementById('lightbox-zoom-btn')?.addEventListener('click', toggleLightboxZoom);
    document.getElementById('lightbox-rotate-btn')?.addEventListener('click', toggleLightboxRotate);

    // 電腦版雙擊放大/還原
    document.getElementById('lightbox-img')?.addEventListener('dblclick', (e) => {
      e.preventDefault();
      toggleLightboxZoom();
    });

    // 原生級觸控手勢：雙指捏合縮放 + 放大後單指拖曳看細節（絕不誤跳圖！）
    const lbStage = document.getElementById('lightbox-stage');
    if (lbStage) {
      lbStage.addEventListener('touchstart', (e) => {
        if (e.touches.length >= 2) {
          isPinching = true;
          wasMultiTouch = true;
          isDragging = false;
          pinchStartDist = getTouchDist(e.touches[0], e.touches[1]);
          pinchStartScale = lbScale;
        } else if (e.touches.length === 1) {
          isPinching = false;
          wasMultiTouch = false;
          isDragging = true;
          startX = e.touches[0].clientX;
          startY = e.touches[0].clientY;
          startTx = lbTx;
          startTy = lbTy;
        }
      }, { passive: true });

      lbStage.addEventListener('touchmove', (e) => {
        if (isPinching && e.touches.length >= 2) {
          e.preventDefault();
          const dist = getTouchDist(e.touches[0], e.touches[1]);
          if (pinchStartDist > 0) {
            lbScale = Math.max(1, Math.min(4, pinchStartScale * (dist / pinchStartDist)));
            clampPan();
            applyLightboxTransform(false);
          }
        } else if (isDragging && e.touches.length === 1 && lbScale > 1.05) {
          // 放大狀態下：單指只負責平滑拖曳看細節
          e.preventDefault();
          lbTx = startTx + (e.touches[0].clientX - startX);
          lbTy = startTy + (e.touches[0].clientY - startY);
          clampPan();
          applyLightboxTransform(false);
        }
      }, { passive: false });

      lbStage.addEventListener('touchend', (e) => {
        if (isPinching) {
          if (e.touches.length < 2) {
            isPinching = false;
            if (lbScale < 1.08) resetZoom(true);
          }
          return;
        }

        if (!isDragging) return;
        isDragging = false;

        const touch = e.changedTouches[0];
        const dx = touch.clientX - startX;
        const dy = touch.clientY - startY;

        // 雙擊放大 / 還原（僅限幾乎沒移動的輕觸）
        if (!wasMultiTouch && Math.abs(dx) < 12 && Math.abs(dy) < 12) {
          const now = Date.now();
          if (now - lastTapTime < 280) {
            toggleLightboxZoom();
            lastTapTime = 0;
          } else {
            lastTapTime = now;
          }
          return;
        }

        // 只有在「未放大 (1x)」且「沒有雙指操作」且「明確水平滑動」時才換圖
        if (
          !wasMultiTouch &&
          lbScale <= 1.05 &&
          Math.abs(dx) > 75 &&
          Math.abs(dx) > Math.abs(dy) * 1.8
        ) {
          stepLightbox(dx > 0 ? -1 : 1);
        }
      }, { passive: true });

      // 電腦版滑鼠按住拖曳看放大細節 + 滾輪平滑縮放
      let mouseDragging = false;
      let mStartX = 0;
      let mStartY = 0;
      let mStartTx = 0;
      let mStartTy = 0;

      lbStage.addEventListener('mousedown', (e) => {
        if (e.button !== 0 || lbScale <= 1.05) return;
        if (e.target && e.target.closest('button')) return;
        e.preventDefault();
        mouseDragging = true;
        mStartX = e.clientX;
        mStartY = e.clientY;
        mStartTx = lbTx;
        mStartTy = lbTy;
        const img = document.getElementById('lightbox-img');
        if (img) img.style.cursor = 'grabbing';
      });

      window.addEventListener('mousemove', (e) => {
        if (!mouseDragging) return;
        e.preventDefault();
        lbTx = mStartTx + (e.clientX - mStartX);
        lbTy = mStartTy + (e.clientY - mStartY);
        clampPan();
        applyLightboxTransform(false);
      });

      const endMouseDrag = () => {
        if (!mouseDragging) return;
        mouseDragging = false;
        const img = document.getElementById('lightbox-img');
        if (img) img.style.cursor = lbScale > 1.05 ? 'grab' : 'zoom-in';
      };
      window.addEventListener('mouseup', endMouseDrag);
      window.addEventListener('blur', endMouseDrag);

      lbStage.addEventListener('wheel', (e) => {
        if (document.getElementById('lightbox-modal')?.classList.contains('hidden')) return;
        e.preventDefault();
        const factor = e.deltaY < 0 ? 1.16 : 0.86;
        lbScale = Math.max(1, Math.min(4, lbScale * factor));
        if (lbScale <= 1.04) {
          resetZoom(false);
        } else {
          clampPan();
          applyLightboxTransform(false);
        }
      }, { passive: false });
    }

    // PDF 控制（底部翻頁、跳轉指定頁、縮放 % 與一鍵回 100%、左右滑翻頁）
    document.getElementById('pdf-close')?.addEventListener('click', closePdfViewer);
    document.getElementById('pdf-prev')?.addEventListener('click', () => stepPdfPage(-1));
    document.getElementById('pdf-next')?.addEventListener('click', () => stepPdfPage(1));
    document.getElementById('pdf-zoom-in')?.addEventListener('click', () => {
      pdfScale = Math.min(2.5, Math.round((pdfScale + 0.25) * 100) / 100);
      updatePdfControlsUI();
      renderPdfPage();
    });
    document.getElementById('pdf-zoom-out')?.addEventListener('click', () => {
      pdfScale = Math.max(0.75, Math.round((pdfScale - 0.25) * 100) / 100);
      updatePdfControlsUI();
      renderPdfPage();
    });
    document.getElementById('pdf-zoom-reset')?.addEventListener('click', () => {
      if (pdfScale !== 1.0) {
        pdfScale = 1.0;
        updatePdfControlsUI();
        renderPdfPage();
      }
    });

    const jumpForm = document.getElementById('pdf-jump-form');
    const pageInput = document.getElementById('pdf-page-input');
    jumpForm?.addEventListener('submit', (e) => {
      e.preventDefault();
      if (pageInput) {
        jumpToPdfPage(pageInput.value);
        pageInput.blur();
      }
    });
    pageInput?.addEventListener('change', () => jumpToPdfPage(pageInput.value));
    pageInput?.addEventListener('focus', () => pageInput.select());

    // PDF 區域左右滑動切換上下頁（僅於 100% 以下未放大時觸發，放大後拖曳看字不誤翻頁）
    const pdfStage = document.getElementById('pdf-stage');
    if (pdfStage) {
      let pStartX = 0;
      let pStartY = 0;
      let pMulti = false;
      pdfStage.addEventListener('touchstart', (e) => {
        if (e.touches.length > 1) {
          pMulti = true;
          return;
        }
        pMulti = false;
        pStartX = e.touches[0].clientX;
        pStartY = e.touches[0].clientY;
      }, { passive: true });
      pdfStage.addEventListener('touchend', (e) => {
        if (pMulti || pdfScale > 1.05 || !pdfDoc || pStartX <= 48) return;
        const touch = e.changedTouches[0];
        const dx = touch.clientX - pStartX;
        const dy = touch.clientY - pStartY;
        if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.6) {
          stepPdfPage(dx > 0 ? -1 : 1);
        }
      }, { passive: true });
    }

    document.addEventListener('keydown', (e) => {
      if (!document.getElementById('lightbox-modal')?.classList.contains('hidden')) {
        if (e.key === 'Escape') closeLightbox();
        if (e.key === 'ArrowLeft') stepLightbox(-1);
        if (e.key === 'ArrowRight') stepLightbox(1);
      } else if (!document.getElementById('pdf-modal')?.classList.contains('hidden')) {
        if (e.key === 'Escape') closePdfViewer();
        if (document.activeElement !== document.getElementById('pdf-page-input')) {
          if (e.key === 'ArrowLeft') stepPdfPage(-1);
          if (e.key === 'ArrowRight') stepPdfPage(1);
        }
      }
    });
  }

  window.MediaViewer = {
    initViewerEvents,
    openLightbox,
    closeLightbox,
    openPdfViewer,
    closePdfViewer
  };
})();
