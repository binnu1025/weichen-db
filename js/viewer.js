/**
 * 內建離線圖片放大檢視器 (Lightbox) & PDF.js 翻頁閱讀器
 * 確保 iPhone / Android 在無網路時也能流暢放大看照片與翻閱 PDF
 */
(function () {
  // ===== 圖片放大檢視器 =====
  let lbImages = [];
  let lbIndex = 0;
  let lbZoom = 1;
  let lbTouchStartX = 0;

  function openLightbox(objectUrls, startIndex = 0) {
    if (!objectUrls || objectUrls.length === 0) return;
    lbImages = objectUrls;
    lbIndex = Math.max(0, Math.min(startIndex, lbImages.length - 1));
    lbZoom = 1;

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

    img.src = lbImages[lbIndex];
    img.style.transform = `scale(${lbZoom})`;
    counter.textContent = `${lbIndex + 1} / ${lbImages.length}`;
    prevBtn.style.visibility = lbImages.length > 1 ? 'visible' : 'hidden';
    nextBtn.style.visibility = lbImages.length > 1 ? 'visible' : 'hidden';
  }

  function stepLightbox(delta) {
    if (lbImages.length <= 1) return;
    lbIndex = (lbIndex + delta + lbImages.length) % lbImages.length;
    lbZoom = 1;
    renderLightbox();
  }

  function toggleLightboxZoom() {
    lbZoom = lbZoom === 1 ? 2 : 1;
    const img = document.getElementById('lightbox-img');
    img.style.transform = `scale(${lbZoom})`;
  }

  // ===== PDF.js 離線翻頁閱讀器 =====
  let pdfDoc = null;
  let pdfPageNum = 1;
  let pdfScale = 1.25;
  let pdfRendering = false;
  let pdfBlobUrl = '';

  async function openPdfViewer(blob, title = 'PDF 文件') {
    const modal = document.getElementById('pdf-modal');
    const titleEl = document.getElementById('pdf-title');
    const statusEl = document.getElementById('pdf-status');
    const canvas = document.getElementById('pdf-canvas');
    const openExternalBtn = document.getElementById('pdf-open-external');

    if (pdfBlobUrl) URL.revokeObjectURL(pdfBlobUrl);
    pdfBlobUrl = URL.createObjectURL(blob);
    openExternalBtn.href = pdfBlobUrl;
    openExternalBtn.download = title.endsWith('.pdf') ? title : `${title}.pdf`;

    titleEl.textContent = title;
    statusEl.textContent = '正在載入 PDF...';
    statusEl.classList.remove('hidden');
    canvas.classList.add('hidden');
    modal.classList.remove('hidden');
    document.body.style.overflow = 'hidden';

    if (!window.pdfjsLib) {
      statusEl.innerHTML = 'PDF 檢視元件尚未載入，請點擊右上角「新視窗開啟 / 下載」檢視。';
      return;
    }

    try {
      window.pdfjsLib.GlobalWorkerOptions.workerSrc =
        'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';

      const arrayBuffer = await blob.arrayBuffer();
      pdfDoc = await window.pdfjsLib.getDocument({ data: arrayBuffer }).promise;
      pdfPageNum = 1;
      pdfScale = window.innerWidth < 640 ? 1.0 : 1.3;
      statusEl.classList.add('hidden');
      canvas.classList.remove('hidden');
      await renderPdfPage();
    } catch (err) {
      console.error('PDF 渲染失敗:', err);
      statusEl.textContent = '無法在頁內預覽此 PDF，請點右上角「下載 / 開啟」按鈕檢視。';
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

      // 依視窗寬度自動計算合適縮放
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
    document.getElementById('lightbox-img')?.addEventListener('click', toggleLightboxZoom);

    const lbStage = document.getElementById('lightbox-stage');
    if (lbStage) {
      lbStage.addEventListener('touchstart', (e) => {
        lbTouchStartX = e.touches[0].clientX;
      }, { passive: true });
      lbStage.addEventListener('touchend', (e) => {
        const dx = e.changedTouches[0].clientX - lbTouchStartX;
        if (Math.abs(dx) > 50) stepLightbox(dx > 0 ? -1 : 1);
      }, { passive: true });
    }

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
