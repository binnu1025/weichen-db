/**
 * 緯宸資料庫 - 系統設定檔
 */
window.APP_CONFIG = {
  APP_VERSION: 'v3.3.2',
  SITE_NAME: '緯宸資料庫',
  SITE_SUBTITLE: '產品資料・421故事・錄音庫',

  // Google Apps Script 網頁應用程式網址（結尾為 /exec）
  GAS_API_URL: 'https://script.google.com/macros/s/AKfycbzIkZTVzuER5eF4UnJFmNqpt2uvU9Wc_hWnsYymz1q8-3rTucYxJXEmKbe7blrCVrdM/exec',

  // Google 一鍵登入用的 OAuth 2.0 用戶端 ID（用於管理員 Gmail 登入）
  GOOGLE_CLIENT_ID: '35037211215-9tut24q9ehob385144g4rvl28gl2mc2k.apps.googleusercontent.com',

  // Google Drive API 金鑰（用於錄音檔 1 秒邊下邊播原生串流，已鎖定網域安全使用）
  GOOGLE_DRIVE_API_KEY: 'AIzaSyC5BSShMDC13DsDGFvCaUOdGMxacvVUVhg',

  // 圖文故事區大分類（建立資料時可複選）
  DEFAULT_CATEGORIES: [
    '營養保健（紐崔萊）',
    '居家科技',
    '美容保養（雅芝）',
    '家潔用品',
    '品牌與事業故事',
    '團隊工具與活動'
  ],

  // 語音錄音庫專屬大分類（也會相容原有的產品分類）
  AUDIO_CATEGORIES: [
    '產品課程',
    'OPP與制度',
    '成功思維',
    '領導培訓',
    '團隊會議',
    '營養保健（紐崔萊）',
    '居家科技',
    '美容保養（雅芝）',
    '家潔用品',
    '品牌與事業故事'
  ],

  // 內容性質選項（建立資料時可複選）
  CONTENT_TYPES: [
    '421故事',
    '人物／品牌故事',
    '錄音檔',
    '產品資料',
    '實驗對比',
    '圖片DM',
    '影片連結',
    'PDF手冊'
  ],

  // 純文字文章標準封面背板模板（無照片時顯示）
  TEXT_COVER_THEMES: [
    { id: 'forest', name: '植萃森林' },
    { id: 'champagne', name: '香檳暖棕' },
    { id: 'midnight', name: '午夜深藍' },
    { id: 'editorial', name: '珍珠極簡' },
    { id: 'burgundy', name: '暮光酒紅' },
    { id: 'slate', name: '莫蘭迪霧灰' }
  ],

  // 圖片上傳自動壓縮設定（省手機流量與離線空間）
  IMAGE_COMPRESS: {
    maxDimension: 1600,
    quality: 0.82
  },

  // 單檔上傳大小上限（MB）
  MAX_UPLOAD_MB: 15
};
