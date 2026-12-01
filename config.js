/**
 * 緯宸資料庫 - 系統設定檔
 */
window.APP_CONFIG = {
  APP_VERSION: 'v2.5.1',
  SITE_NAME: '緯宸資料庫',
  SITE_SUBTITLE: '產品資料・見證案例・故事分享',

  // Google Apps Script 網頁應用程式網址（結尾為 /exec）
  GAS_API_URL: 'https://script.google.com/macros/s/AKfycbzIkZTVzuER5eF4UnJFmNqpt2uvU9Wc_hWnsYymz1q8-3rTucYxJXEmKbe7blrCVrdM/exec',

  // Google 一鍵登入用的 OAuth 2.0 用戶端 ID（用於管理員 Gmail 登入）
  GOOGLE_CLIENT_ID: '35037211215-9tut24q9ehob385144g4rvl28gl2mc2k.apps.googleusercontent.com',

  // 預設第一層大分類（Google Sheet 中若新增其他分類，樹狀圖也會自動納入）
  DEFAULT_CATEGORIES: [
    '營養保健（紐崔萊）',
    '居家科技',
    '美容保養（雅姿）',
    '家潔用品',
    '品牌與事業故事',
    '團隊工具與活動'
  ],

  // 預設第二層推薦子分類（協助手機快速點選；實際樹狀圖會自動合併 Google Sheet 內所有產品/主題）
  SUGGESTED_PRODUCTS: {
    '營養保健（紐崔萊）': ['DOUBLE X 綜合營養片', '紐崔萊益生菌', '優質蛋白素', '深海鮭魚油'],
    '居家科技': ['益之源淨水器', '逸新空氣清淨機', '皇后鍋'],
    '美容保養（雅姿）': ['植萃保濕系列', '逆齡抗老系列', '個人清潔護理'],
    '家潔用品': ['濃縮洗碟精', 'SA8 洗衣精', 'LOC 多用途清潔劑'],
    '品牌與事業故事': ['創辦人故事', '安麗企業文化', '事業制度與商機', '夥伴成長見證'],
    '團隊工具與活動': ['活動花絮照片', '新人啟動手冊', '常用表單']
  },

  // 橫向「內容性質」切片選項
  CONTENT_TYPES: [
    '使用心得',
    '見證案例',
    '人物／品牌故事',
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
