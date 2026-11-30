/**
 * 緯宸資料庫 - 系統設定檔
 *
 * 【首次部署只需修改下方兩個欄位】：
 * 1. GAS_API_URL：填入 Google Apps Script 部署後的「網頁應用程式網址」
 * 2. GOOGLE_CLIENT_ID：填入 Google Cloud Console 申請的「OAuth 用戶端 ID」
 *
 * ※ 若 GAS_API_URL 留空，網站會自動進入「離線示範模式」，
 *    方便你在尚未設定 Google Sheet 前先預覽所有功能！
 */
window.APP_CONFIG = {
  // 網站顯示名稱
  SITE_NAME: '緯宸資料庫',
  SITE_SUBTITLE: '產品資料・見證案例・故事分享',

  // Google Apps Script 網頁應用程式網址（結尾為 /exec）
  GAS_API_URL: 'https://script.google.com/macros/s/AKfycbzIkZTVzuER5eF4UnJFmNqpt2uvU9Wc_hWnsYymz1q8-3rTucYxJXEmKbe7blrCVrdM/exec',

  // Google 一鍵登入用的 OAuth 2.0 用戶端 ID（用於管理員 Gmail 登入）
  GOOGLE_CLIENT_ID: '35037211215-9tut24q9ehob385144g4rvl28gl2mc2k.apps.googleusercontent.com',

  // 預設分類（Google Sheet 中若新增其他分類，前端也會自動抓出來顯示）
  DEFAULT_CATEGORIES: [
    '營養保健',
    '美容保養',
    '居家科技',
    '事業制度',
    '活動照片',
    '常用表單'
  ],

  // 內容性質選項
  CONTENT_TYPES: [
    '見證案例',
    '故事分享',
    '產品資料',
    '圖片DM',
    '影片連結',
    '常用表單'
  ],

  // 圖片上傳自動壓縮設定（避免檔案過大佔用手機離線空間與上傳時間）
  IMAGE_COMPRESS: {
    maxDimension: 1600, // 最長邊像素
    quality: 0.82       // JPEG 壓縮品質 (0~1)
  },

  // 單檔上傳大小上限（MB）
  MAX_UPLOAD_MB: 15
};
