/**
 * 離線示範資料模組 (Demo Mode)
 * 當 config.js 的 GAS_API_URL 尚未填入時自動啟用，
 * 讓使用者可立刻體驗：產品分類、多圖見證案例、PDF 離線閱讀、搜尋高亮、LINE 分享與管理員新增編輯！
 */
(function () {
  const DEMO_ITEMS = [
    {
      id: 'demo_doublex_case',
      title: 'DOUBLE X 連續補充 3 個月精神改善見證',
      product: 'DOUBLE X 綜合營養片',
      category: '營養保健',
      contentType: '見證案例',
      tags: ['維生素', '蔬果菁華', '上班族', '精神體力', '新人必看'],
      summary:
        '【分享故事】\n工程師小陳長期熬夜加班，下午常覺得精神不濟、外食蔬果攝取嚴重不足。\n\n開始每天早晚補充 DOUBLE X 後：\n1. 第一個月：早上起床比較不賴床，下午開會專注度提升。\n2. 第三個月：整體氣色與體力明顯穩定，也帶動家人一起建立基礎營養習慣。\n\n【分享小技巧】\n可以搭配第二張「五色蔬果植物營養素圖表」說明為什麼一般綜合維他命跟植物菁華不一樣！',
      images: ['demo://img/doublex-1', 'demo://img/doublex-2'],
      pdfUrl: '',
      videoUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
      externalUrl: '',
      featured: true,
      allowShare: true,
      shareToken: 'demoShare001',
      updatedAt: '2026-11-28T09:30:00.000Z'
    },
    {
      id: 'demo_doublex_pdf',
      title: 'DOUBLE X 產品核心優勢與成分速查手冊',
      product: 'DOUBLE X 綜合營養片',
      category: '營養保健',
      contentType: '產品資料',
      tags: ['PDF手冊', '成分表', '基礎營養'],
      summary:
        '內含 12 種維生素、10 種礦物質與 22 種植物蔬果菁華完整說明，適合見客戶前下載離線保存，直接翻頁講解！',
      images: ['demo://img/doublex-2'],
      pdfUrl: 'demo://pdf/doublex-guide',
      videoUrl: '',
      externalUrl: '',
      featured: true,
      allowShare: true,
      shareToken: 'demoShare002',
      updatedAt: '2026-11-25T14:15:00.000Z'
    },
    {
      id: 'demo_probiotics_story',
      title: '益生菌換季調整體質・媽媽群組真實回饋',
      product: '紐崔萊益生菌',
      category: '營養保健',
      contentType: '故事分享',
      tags: ['過敏', '換季', '兒童', '消化道', '媽媽推薦'],
      summary:
        '家裡小朋友每到換季早晚打噴嚏、排便也不太順暢。\n換成紐崔萊益生菌後，因為是細緻粉末、淡淡微甜口感，小朋友每天都會主動提醒要吃，連續吃兩個月後換季狀況順很多！\n\n【貼心提醒】\n每包含 63 億活菌，常溫保存免冷藏，出門旅遊也能隨身攜帶。',
      images: ['demo://img/probiotics-1'],
      pdfUrl: '',
      videoUrl: '',
      externalUrl: '',
      featured: false,
      allowShare: true,
      shareToken: 'demoShare003',
      updatedAt: '2026-11-20T11:00:00.000Z'
    },
    {
      id: 'demo_atmosphere_dm',
      title: '逸新空氣清淨機濾網實測對比照',
      product: '逸新空氣清淨機',
      category: '居家科技',
      contentType: '見證案例',
      tags: ['過敏原', 'PM2.5', '濾網對比', '對比照'],
      summary:
        '使用一年後的 HEPA 濾網與全新濾網實拍對比！\n能過濾小至 0.0024 微米懸浮微粒（比 PM2.5 小 1000 倍），家裡有毛小孩或過敏體質特別有感。',
      images: ['demo://img/air-1', 'demo://img/air-2'],
      pdfUrl: 'demo://pdf/air-spec',
      videoUrl: '',
      externalUrl: '',
      featured: true,
      allowShare: true,
      shareToken: 'demoShare004',
      updatedAt: '2026-11-18T16:40:00.000Z'
    },
    {
      id: 'demo_artistry_story',
      title: '雅芝植萃保濕系列・乾肌 14 天水潤紀錄',
      product: '雅芝植萃保濕系列',
      category: '美容保養',
      contentType: '故事分享',
      tags: ['保濕', '乾肌', '上妝服貼', '保養步驟'],
      summary:
        '換季臉頰容易脫皮卡粉的夥伴分享：精簡成「溫和潔面 → 保濕化妝水濕敷 → 活水凝霜」三步驟，兩週後妝感明顯更服貼透亮。',
      images: ['demo://img/artistry-1'],
      pdfUrl: '',
      videoUrl: '',
      externalUrl: '',
      featured: false,
      allowShare: true,
      shareToken: 'demoShare005',
      updatedAt: '2026-11-15T08:20:00.000Z'
    },
    {
      id: 'demo_business_internal',
      title: '新人啟動 30 天陪跑檢核表（夥伴內部教材）',
      product: '團隊系統培訓',
      category: '事業制度',
      contentType: '常用表單',
      tags: ['新人啟動', '內部教材', '目標規劃'],
      summary:
        '此篇設定為「關閉單篇公開分享」，僅限登入資料庫的夥伴內部查詢使用。\n包含：產品體驗清單、名單盤點步驟、每週學習節奏建議。',
      images: [],
      pdfUrl: 'demo://pdf/starter-guide',
      videoUrl: '',
      externalUrl: '',
      featured: false,
      allowShare: false,
      shareToken: 'demoInternal06',
      updatedAt: '2026-11-10T10:00:00.000Z'
    }
  ];

  // 動態產生高質感示範圖片 Blob（PNG），讓示範模式也能完整測試離線快取、放大檢視與 LINE 分享
  const DEMO_IMAGE_SPECS = {
    'demo://img/doublex-1': {
      bg1: '#0f2942',
      bg2: '#0d9488',
      badge: '見證案例・實拍示意',
      title: 'DOUBLE X 三個月體驗分享',
      lines: ['• 12 種維生素 + 10 種礦物質', '• 22 種五色蔬果植物營養素', '• 上班族外食首選基礎營養']
    },
    'demo://img/doublex-2': {
      bg1: '#065f46',
      bg2: '#10b981',
      badge: '五色蔬果・植物營養素',
      title: '為什麼需要五色植物菁華？',
      lines: ['綠：細胞保護　　紅：循環防護', '黃：視力守護　　紫：抗氧活力', '白：骨骼關節全面補給']
    },
    'demo://img/probiotics-1': {
      bg1: '#0369a1',
      bg2: '#38bdf8',
      badge: '故事分享・消化道好菌',
      title: '紐崔萊益生菌・63億活菌',
      lines: ['• 5 種精選耐酸鹼菌株', '• 免冷藏・隨手包好攜帶', '• 換季調整體質・全家適用']
    },
    'demo://img/air-1': {
      bg1: '#1e293b',
      bg2: '#475569',
      badge: '實測對比・Before / After',
      title: '逸新空氣清淨機濾網對比',
      lines: ['全新潔白濾網 vs. 使用 12 個月', '攔截 0.0024 微米極細微粒', '英國過敏協會全項目認證']
    },
    'demo://img/air-2': {
      bg1: '#0f766e',
      bg2: '#14b8a6',
      badge: '居家科技・三層過濾',
      title: '前置 + HEPA + 活性碳',
      lines: ['• 有效去除異味與甲醛', '• 超靜音睡眠模式不擾眠', '• 手機 App 遠端即時監測']
    },
    'demo://img/artistry-1': {
      bg1: '#9d174d',
      bg2: '#ec4899',
      badge: '雅芝美容・14天水潤',
      title: '植萃活水保濕三步驟',
      lines: ['Step 1 溫和潔顏不緊繃', 'Step 2 保濕露濕敷補水', 'Step 3 活水凝霜鎖水透亮']
    }
  };

  function createDemoImageBlob(key) {
    const spec = DEMO_IMAGE_SPECS[key] || {
      bg1: '#0f2942',
      bg2: '#0d9488',
      badge: '緯宸資料庫',
      title: '示範圖片',
      lines: ['支援離線瀏覽與一鍵分享到 LINE']
    };

    const canvas = document.createElement('canvas');
    canvas.width = 960;
    canvas.height = 640;
    const ctx = canvas.getContext('2d');

    const grad = ctx.createLinearGradient(0, 0, 960, 640);
    grad.addColorStop(0, spec.bg1);
    grad.addColorStop(1, spec.bg2);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 960, 640);

    // 裝飾圓形
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.beginPath();
    ctx.arc(820, 120, 180, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(140, 560, 150, 0, Math.PI * 2);
    ctx.fill();

    // 徽章
    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    ctx.beginPath();
    ctx.roundRect(64, 68, 300, 48, 24);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px "Noto Sans TC", "Microsoft JhengHei", sans-serif';
    ctx.fillText(spec.badge, 92, 100);

    // 主標題
    ctx.font = 'bold 46px "Noto Sans TC", "Microsoft JhengHei", sans-serif';
    ctx.fillText(spec.title, 64, 200);

    // 分隔線
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(64, 230, 96, 6);

    // 條列重點
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.font = '30px "Noto Sans TC", "Microsoft JhengHei", sans-serif';
    spec.lines.forEach((line, i) => {
      ctx.fillText(line, 64, 305 + i * 64);
    });

    // 底部浮水印
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.font = '20px "Noto Sans TC", "Microsoft JhengHei", sans-serif';
    ctx.fillText('緯宸資料庫・示範圖片（正式啟用後將顯示你的 Google Drive 照片）', 64, 590);

    return new Promise((resolve) => {
      canvas.toBlob((blob) => resolve(blob), 'image/png');
    });
  }

  // 動態產生一份合法可被 PDF.js 離線渲染的簡易 PDF 檔案
  function createDemoPdfBlob(key) {
    const titleMap = {
      'demo://pdf/doublex-guide': 'DOUBLE X Product Guide (Demo PDF)',
      'demo://pdf/air-spec': 'Atmosphere Sky Specification (Demo PDF)',
      'demo://pdf/starter-guide': '30-Day Starter Checklist (Demo PDF)'
    };
    const title = titleMap[key] || 'WeiChen Database Demo PDF';

    const stream = [
      'BT',
      '/F1 22 Tf',
      '50 740 Td',
      '(' + title + ') Tj',
      '/F1 13 Tf',
      '0 -40 Td',
      '(This is a built-in offline demo PDF rendered by PDF.js.) Tj',
      '0 -26 Td',
      '(Once connected to Google Sheet & Drive, your real PDF files will display here.) Tj',
      '0 -26 Td',
      '(Supports offline caching, zoom, page navigation, and LINE sharing.) Tj',
      'ET'
    ].join('\n');

    const objects = [
      '1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj',
      '2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj',
      '3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj',
      '4 0 obj << /Length ' + stream.length + ' >> stream\n' + stream + '\nendstream endobj',
      '5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj'
    ];

    let pdf = '%PDF-1.4\n';
    const offsets = [0];
    for (const obj of objects) {
      offsets.push(pdf.length);
      pdf += obj + '\n';
    }
    const xrefPos = pdf.length;
    pdf += 'xref\n0 ' + (objects.length + 1) + '\n';
    pdf += '0000000000 65535 f \n';
    for (let i = 1; i <= objects.length; i++) {
      pdf += String(offsets[i]).padStart(10, '0') + ' 00000 n \n';
    }
    pdf += 'trailer << /Size ' + (objects.length + 1) + ' /Root 1 0 R >>\n';
    pdf += 'startxref\n' + xrefPos + '\n%%EOF';

    return new Blob([pdf], { type: 'application/pdf' });
  }

  window.DemoData = {
    getInitialItems: () => JSON.parse(JSON.stringify(DEMO_ITEMS)),
    createDemoImageBlob,
    createDemoPdfBlob
  };
})();
