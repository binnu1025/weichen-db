/**
 * 緯宸資料庫 - 系統設定檔
 */
window.APP_CONFIG = {
  APP_VERSION: 'v3.1.2',
  SITE_NAME: '緯宸資料庫',
  SITE_SUBTITLE: '產品資料・421故事・錄音庫',

  // Google Apps Script 網頁應用程式網址（結尾為 /exec）
  GAS_API_URL: 'https://script.google.com/macros/s/AKfycbzIkZTVzuER5eF4UnJFmNqpt2uvU9Wc_hWnsYymz1q8-3rTucYxJXEmKbe7blrCVrdM/exec',

  // Google 一鍵登入用的 OAuth 2.0 用戶端 ID（用於管理員 Gmail 登入）
  GOOGLE_CLIENT_ID: '35037211215-9tut24q9ehob385144g4rvl28gl2mc2k.apps.googleusercontent.com',

  // 預設大分類（建立資料時可複選；Google Sheet 新增其他分類也會自動顯示）
  DEFAULT_CATEGORIES: [
    '營養保健（紐崔萊）',
    '居家科技',
    '美容保養（雅芝）',
    '家潔用品',
    '品牌與事業故事',
    '語音課程 / 錄音庫',
    '團隊工具與活動'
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

  // 圖片上傳自動壓縮設定（省手機流量與離線空間）
  IMAGE_COMPRESS: {
    maxDimension: 1600,
    quality: 0.82
  },

  // 單檔上傳大小上限（MB）
  MAX_UPLOAD_MB: 15
};
