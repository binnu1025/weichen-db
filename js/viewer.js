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
    const zoomBtn = document.getElementById('lightbox-zoom-btn');
    if (!img) return;
    img.style.transition = animate ? 'transform 0.2s ease' : 'none';
    img.style.transform = `translate3d(${lbTx}px, ${lbTy}px, 0) scale(${lbScale})`;
    img.style.cursor = lbScale > 1 ? 'grab' : 'zoom-in';
    if (zoomBtn) {
      zoomBtn.textContent = lbScale > 1.05 ? '還原 1×' : '放大檢視';
    }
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
    const maxX = Math.max(0, (img.clientWidth * lbScale - stage.clientWidth) / 2 + 40);
    const maxY = Math.max(0, (img.clientHeight * lbScale - stage.clientHeight) / 2 + 40);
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

    const modal = document.getElementById('lightbox-modal');
    modal.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
    renderLightbox();
  }

  function closeLightbox() {
    const modal = document.getElementById('lightbox-modal');
    modal.classList.add('hidden');
    document.body.style.overflow = '';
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
  let pdfPageNum = 1;
  let pdfScale = 1.25;
  let pdfRendering = false;
  let pdfBlobUrl = '';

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
      openExternalBtn.removeAttribute('target');
    } else {
      openExternalBtn.href = externalUrl || streamUrl || '#';
      openExternalBtn.removeAttribute('download');
      openExternalBtn.target = '_blank';
      openExternalBtn.rel = 'noopener';
    }

    titleEl.textContent = title;
    statusEl.textContent = '正在串流載入 PDF...';
    statusEl.classList.remove('hidden');
    canvas.classList.add('hidden');
    modal.classList.remove('hidden');
    document.body.style.overflow = 'hidden';

    if (!window.pdfjsLib) {
      statusEl.innerHTML = 'PDF 檢視元件尚未載入，請點擊右上角按鈕檢視。';
      return;
    }

    try {
      window.pdfjsLib.GlobalWorkerOptions.workerSrc =
        'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';

      if (isBlob) {
        const arrayBuffer = await source.arrayBuffer();
        pdfDoc = await window.pdfjsLib.getDocument({ data: arrayBuffer }).promise;
      } else if (streamUrl) {
        // 支援任意大小 PDF 的 HTTP Range 邊下邊看串流（100MB 也能 1 秒開第一頁！）
        pdfDoc = await window.pdfjsLib.getDocument({
          url: streamUrl,
          rangeChunkSize: 262144,
          disableAutoFetch: true,
          disableStream: false
        }).promise;
      } else {
        throw new Error('缺少 PDF 來源');
      }
      pdfPageNum = 1;
      pdfScale = window.innerWidth < 640 ? 1.0 : 1.3;
      statusEl.classList.add('hidden');
      canvas.classList.remove('hidden');
      await renderPdfPage();
      return true;
    } catch (err) {
      console.error('PDF 渲染失敗:', err);
      statusEl.textContent = '無法在頁內預覽此 PDF，請點右上角按鈕於雲端檢視。';
      throw err;
    }
  }

  async function renderPdfPage() {
    if (!pdfDoc || pdfRendering) return;
    pdfRendering = true;
    try {
      const page = await pdfDoc.getPage(pdfPageNum);
      const canvas = document.getElementById('pdf-canvas');
      const ctx = canvas.getContext('2d');
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      const containerWidth = Math.max(300, Math.min(window.innerWidth - 32, 920));
      const baseViewport = page.getViewport({ scale: 1 });
      const fitScale = (containerWidth / baseViewport.width) * pdfScale;
      const viewport = page.getViewport({ scale: fitScale * dpr });

      canvas.width = viewport.width;
      canvas.height = viewport.height;
      canvas.style.width = `${Math.round(viewport.width / dpr)}px`;
      canvas.style.height = `${Math.round(viewport.height / dpr)}px`;

      await page.render({ canvasContext: ctx, viewport }).promise;
      document.getElementById('pdf-page-info').textContent = `${pdfPageNum} / ${pdfDoc.numPages}`;
    } finally {
      pdfRendering = false;
    }
  }

  function closePdfViewer() {
    const modal = document.getElementById('pdf-modal');
    modal.classList.add('hidden');
    document.body.style.overflow = '';
    pdfDoc = null;
  }

  function initViewerEvents() {
    document.getElementById('lightbox-close')?.addEventListener('click', closeLightbox);
    document.getElementById('lightbox-prev')?.addEventListener('click', () => stepLightbox(-1));
    document.getElementById('lightbox-next')?.addEventListener('click', () => stepLightbox(1));
    document.getElementById('lightbox-prev-bar')?.addEventListener('click', () => stepLightbox(-1));
    document.getElementById('lightbox-next-bar')?.addEventListener('click', () => stepLightbox(1));
    document.getElementById('lightbox-zoom-btn')?.addEventListener('click', toggleLightboxZoom);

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
    }

    // PDF 控制
    document.getElementById('pdf-close')?.addEventListener('click', closePdfViewer);
    document.getElementById('pdf-prev')?.addEventListener('click', () => {
      if (pdfDoc && pdfPageNum > 1) {
        pdfPageNum--;
        renderPdfPage();
      }
    });
    document.getElementById('pdf-next')?.addEventListener('click', () => {
      if (pdfDoc && pdfPageNum < pdfDoc.numPages) {
        pdfPageNum++;
        renderPdfPage();
      }
    });
    document.getElementById('pdf-zoom-in')?.addEventListener('click', () => {
      pdfScale = Math.min(2.4, pdfScale + 0.25);
      renderPdfPage();
    });
    document.getElementById('pdf-zoom-out')?.addEventListener('click', () => {
      pdfScale = Math.max(0.75, pdfScale - 0.25);
      renderPdfPage();
    });

    document.addEventListener('keydown', (e) => {
      if (!document.getElementById('lightbox-modal')?.classList.contains('hidden')) {
        if (e.key === 'Escape') closeLightbox();
        if (e.key === 'ArrowLeft') stepLightbox(-1);
        if (e.key === 'ArrowRight') stepLightbox(1);
      } else if (!document.getElementById('pdf-modal')?.classList.contains('hidden')) {
        if (e.key === 'Escape') closePdfViewer();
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
